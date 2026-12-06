const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { emitToUser, emitToRestaurant } = require('../config/socket');
const {
  CUSTOMER_CANCELLABLE_STATUSES,
  canTransitionStatus,
  evaluateCoupon,
  generateOrderNumber,
} = require('../services/orderService');

exports.createOrder = async (req, res, next) => {
  try {
    const {
      restaurantId,
      items,
      deliveryAddress,
      paymentMethod = 'Cash on Delivery',
      couponCode = '',
      customerNote = '',
    } = req.body;

    if (!restaurantId) {
      return next(new AppError('Restaurant ID is required.', 400));
    }

    if (!Array.isArray(items) || items.length === 0) {
      return next(new AppError('Your cart is empty. Add items before ordering.', 400));
    }

    if (
      !deliveryAddress ||
      !deliveryAddress.fullName ||
      !deliveryAddress.phone ||
      !deliveryAddress.address ||
      !deliveryAddress.city ||
      !deliveryAddress.state ||
      !deliveryAddress.postalCode
    ) {
      return next(new AppError('Complete delivery address details are required.', 400));
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return next(new AppError('Selected restaurant was not found.', 404));
    }

    if (!restaurant.isActive) {
      return next(new AppError('This restaurant is currently inactive.', 400));
    }

    if (!restaurant.isOpen) {
      return next(
        new AppError('This restaurant is currently closed and not accepting orders.', 400)
      );
    }

    // Fetch authoritative food items from MongoDB (never trust prices from client)
    const foodIds = items.map((i) => i.foodItem);
    const dbFoods = await FoodItem.find({ _id: { $in: foodIds } });
    const foodMap = new Map(dbFoods.map((f) => [f._id.toString(), f]));

    const verifiedItems = [];
    let subtotal = 0;

    for (const reqItem of items) {
      const qty = parseInt(reqItem.quantity, 10);
      if (!Number.isInteger(qty) || qty < 1) {
        return next(new AppError('Item quantity must be a positive integer.', 400));
      }

      const dbFood = foodMap.get(String(reqItem.foodItem));
      if (!dbFood) {
        return next(new AppError('One or more food items do not exist.', 404));
      }

      if (dbFood.restaurant.toString() !== restaurant._id.toString()) {
        return next(
          new AppError(
            `Item "${dbFood.name}" does not belong to ${restaurant.name}.`,
            400
          )
        );
      }

      if (!dbFood.isAvailable) {
        return next(
          new AppError(`"${dbFood.name}" is currently unavailable.`, 400)
        );
      }

      if (typeof dbFood.price !== 'number' || dbFood.price <= 0) {
        return next(new AppError(`"${dbFood.name}" has an invalid price.`, 400));
      }

      // Validate customization options against DB schema
      const verifiedCustomizations = [];
      let customizationExtra = 0;

      if (Array.isArray(reqItem.selectedCustomizations) && dbFood.customizations?.length) {
        for (const chosen of reqItem.selectedCustomizations) {
          const group = dbFood.customizations.find(
            (g) => g.groupName === chosen.groupName
          );
          if (!group) continue;
          const option = group.options.find((o) => o.name === chosen.optionName);
          if (!option) continue;

          verifiedCustomizations.push({
            groupName: group.groupName,
            optionName: option.name,
            extraPrice: option.extraPrice,
          });
          customizationExtra += option.extraPrice;
        }
      }

      const unitPrice = dbFood.price + customizationExtra;
      subtotal += unitPrice * qty;

      verifiedItems.push({
        foodItem: dbFood._id,
        name: dbFood.name,
        basePrice: dbFood.price,
        price: unitPrice,
        quantity: qty,
        selectedCustomizations: verifiedCustomizations,
        specialInstructions: (reqItem.specialInstructions || '').trim(),
      });
    }

    if (subtotal < restaurant.minimumOrder) {
      return next(
        new AppError(
          `Minimum order amount for ${restaurant.name} is Rs. ${restaurant.minimumOrder}. Current subtotal is Rs. ${subtotal}.`,
          400
        )
      );
    }

    const { discount, coupon } = await evaluateCoupon(
      couponCode,
      subtotal,
      restaurant._id
    );

    const deliveryFee = restaurant.deliveryFee;
    const totalAmount = Math.max(0, subtotal + deliveryFee - discount);

    const validMethods = ['Cash on Delivery', 'Demo Card', 'Test Payment'];
    const chosenMethod = validMethods.includes(paymentMethod)
      ? paymentMethod
      : 'Cash on Delivery';

    const paymentStatus =
      chosenMethod === 'Cash on Delivery' ? 'Pending' : 'Paid';

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: req.user._id,
      restaurant: restaurant._id,
      items: verifiedItems,
      deliveryAddress: {
        fullName: deliveryAddress.fullName.trim(),
        phone: deliveryAddress.phone.trim(),
        address: deliveryAddress.address.trim(),
        city: deliveryAddress.city.trim(),
        state: deliveryAddress.state.trim(),
        postalCode: deliveryAddress.postalCode.trim(),
      },
      subtotal,
      deliveryFee,
      discount,
      couponCode: coupon ? coupon.code : '',
      totalAmount,
      paymentMethod: chosenMethod,
      paymentStatus,
      orderStatus: 'Placed',
      statusHistory: [
        {
          status: 'Placed',
          updatedAt: new Date(),
          note: 'Order placed by customer',
        },
      ],
      customerNote: customerNote.trim(),
    });

    // Update food popularity counts
    await Promise.all(
      verifiedItems.map((item) =>
        FoodItem.findByIdAndUpdate(item.foodItem, {
          $inc: { orderCount: item.quantity },
        })
      )
    );

    const populated = await Order.findById(order._id)
      .populate('restaurant', 'name image city phone')
      .populate('customer', 'name email phone');

    // Notify restaurant owner in real time + store notification
    const restNotification = await Notification.create({
      recipient: restaurant.owner,
      title: `New Order ${order.orderNumber}`,
      message: `${populated.customer?.name || 'Customer'} placed an order for Rs. ${order.totalAmount}`,
      type: 'order_placed',
      order: order._id,
      link: '/restaurant/orders',
    });

    emitToRestaurant(restaurant._id, 'order:new', {
      order: populated,
      notification: restNotification,
    });
    emitToUser(restaurant.owner, 'notification:new', restNotification);

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { customer: req.user._id };

    if (status && status.trim()) {
      query.orderStatus = status.trim();
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('restaurant', 'name image city isActive isOpen')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

exports.getRestaurantOrders = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user._id });
    if (!restaurant) {
      return res.status(200).json({
        success: true,
        data: [],
        page: 1,
        limit: 15,
        total: 0,
        totalPages: 0,
      });
    }

    const { status, page = 1, limit = 15 } = req.query;
    const query = { restaurant: restaurant._id };

    if (status && status.trim()) {
      query.orderStatus = status.trim();
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customer', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminOrders = async (req, res, next) => {
  try {
    const {
      restaurant,
      customer,
      orderStatus,
      paymentStatus,
      startDate,
      endDate,
      page = 1,
      limit = 15,
    } = req.query;

    const query = {};

    if (restaurant && restaurant.trim()) {
      query.restaurant = restaurant.trim();
    }

    if (customer && customer.trim()) {
      if (customer.trim().match(/^[0-9a-fA-F]{24}$/)) {
        query.customer = customer.trim();
      } else {
        const regex = new RegExp(customer.trim(), 'i');
        const matchingUsers = await User.find({
          $or: [{ name: regex }, { email: regex }],
        }).select('_id');
        query.customer = { $in: matchingUsers.map((u) => u._id) };
      }
    }

    if (orderStatus && orderStatus.trim()) {
      query.orderStatus = orderStatus.trim();
    }

    if (paymentStatus && paymentStatus.trim()) {
      query.paymentStatus = paymentStatus.trim();
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('customer', 'name email phone')
        .populate('restaurant', 'name city')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('restaurant', 'name owner image city address phone deliveryFee');

    if (!order) {
      return next(new AppError('Order not found.', 404));
    }

    const isCustomerOwner =
      order.customer && order.customer._id.toString() === req.user._id.toString();
    const isRestaurantOwner =
      order.restaurant &&
      order.restaurant.owner &&
      order.restaurant.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCustomerOwner && !isRestaurantOwner && !isAdmin) {
      return next(new AppError('You are not authorized to view this order.', 403));
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, note } = req.body;
    if (!orderStatus) {
      return next(new AppError('Target orderStatus is required.', 400));
    }

    const order = await Order.findById(req.params.id).populate('restaurant');
    if (!order) {
      return next(new AppError('Order not found.', 404));
    }

    if (req.user.role === 'restaurant') {
      const isOwner =
        order.restaurant &&
        order.restaurant.owner.toString() === req.user._id.toString();
      if (!isOwner) {
        return next(
          new AppError('You cannot update orders belonging to another restaurant.', 403)
        );
      }
    }

    if (!canTransitionStatus(order.orderStatus, orderStatus)) {
      return next(
        new AppError(
          `Invalid status transition from "${order.orderStatus}" to "${orderStatus}".`,
          400
        )
      );
    }

    order.orderStatus = orderStatus;
    if (orderStatus === 'Delivered' && order.paymentMethod === 'Cash on Delivery') {
      order.paymentStatus = 'Paid';
    }
    if (orderStatus === 'Cancelled' && order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }

    order.statusHistory.push({
      status: orderStatus,
      updatedAt: new Date(),
      note: note || `Status updated to ${orderStatus}`,
    });

    await order.save();

    const updated = await Order.findById(order._id)
      .populate('customer', 'name email phone')
      .populate('restaurant', 'name image city');

    const statusLabel =
      orderStatus === 'Confirmed'
        ? 'approved & confirmed'
        : orderStatus.toLowerCase();

    const custNotification = await Notification.create({
      recipient: order.customer,
      title: `Order ${order.orderNumber} ${orderStatus}`,
      message: `${updated.restaurant?.name || 'Restaurant'} ${statusLabel} your order.`,
      type: orderStatus === 'Cancelled' ? 'order_cancelled' : 'order_status',
      order: order._id,
      link: `/orders/${order._id}`,
    });

    emitToUser(order.customer, 'order:statusUpdated', {
      order: updated,
      notification: custNotification,
    });
    emitToRestaurant(order.restaurant._id, 'order:statusUpdated', {
      order: updated,
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('restaurant');
    if (!order) {
      return next(new AppError('Order not found.', 404));
    }

    const isCustomerOwner = order.customer.toString() === req.user._id.toString();
    const isRestaurantOwner =
      order.restaurant &&
      order.restaurant.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCustomerOwner && !isRestaurantOwner && !isAdmin) {
      return next(new AppError('You are not authorized to cancel this order.', 403));
    }

    if (req.user.role === 'customer') {
      if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.orderStatus)) {
        return next(
          new AppError(
            `Order cannot be cancelled once it is "${order.orderStatus}".`,
            400
          )
        );
      }
    } else if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
      return next(
        new AppError(`Order is already ${order.orderStatus} and cannot be cancelled.`, 400)
      );
    }

    order.orderStatus = 'Cancelled';
    order.cancellationReason =
      (req.body.reason || '').trim() || `Cancelled by ${req.user.role}`;
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }
    order.statusHistory.push({
      status: 'Cancelled',
      updatedAt: new Date(),
      note: order.cancellationReason,
    });

    await order.save();

    const updated = await Order.findById(order._id)
      .populate('customer', 'name email phone')
      .populate('restaurant', 'name image city');

    // Notify the other party about cancellation
    if (req.user.role === 'customer' && order.restaurant?.owner) {
      const restNotif = await Notification.create({
        recipient: order.restaurant.owner,
        title: `Order ${order.orderNumber} Cancelled`,
        message: `${updated.customer?.name || 'Customer'} cancelled their order.`,
        type: 'order_cancelled',
        order: order._id,
        link: '/restaurant/orders',
      });
      emitToRestaurant(order.restaurant._id, 'order:statusUpdated', {
        order: updated,
        notification: restNotif,
      });
    } else {
      const custNotif = await Notification.create({
        recipient: order.customer,
        title: `Order ${order.orderNumber} Cancelled`,
        message: `${updated.restaurant?.name || 'Restaurant'} cancelled your order.`,
        type: 'order_cancelled',
        order: order._id,
        link: `/orders/${order._id}`,
      });
      emitToUser(order.customer, 'order:statusUpdated', {
        order: updated,
        notification: custNotif,
      });
    }

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.prepareReorder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return next(new AppError('Previous order not found.', 404));
    }

    if (
      order.customer.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('You are not authorized to reorder this order.', 403));
    }

    const restaurant = await Restaurant.findById(order.restaurant);
    if (!restaurant || !restaurant.isActive) {
      return next(
        new AppError('This restaurant is no longer active on FoodFlow.', 400)
      );
    }

    if (!restaurant.isOpen) {
      return next(
        new AppError(`${restaurant.name} is currently closed.`, 400)
      );
    }

    const foodIds = order.items.map((i) => i.foodItem);
    const currentFoods = await FoodItem.find({
      _id: { $in: foodIds },
      restaurant: restaurant._id,
    });
    const foodMap = new Map(currentFoods.map((f) => [f._id.toString(), f]));

    const availableItems = [];
    const unavailableItems = [];

    for (const oldItem of order.items) {
      const current = foodMap.get(oldItem.foodItem.toString());
      if (!current || !current.isAvailable) {
        unavailableItems.push(oldItem.name);
        continue;
      }

      availableItems.push({
        foodItem: current,
        quantity: oldItem.quantity,
        selectedCustomizations: oldItem.selectedCustomizations || [],
        specialInstructions: oldItem.specialInstructions || '',
      });
    }

    if (availableItems.length === 0) {
      return next(
        new AppError(
          'None of the items from this order are currently available.',
          400
        )
      );
    }

    res.status(200).json({
      success: true,
      restaurant,
      items: availableItems,
      unavailableItems,
    });
  } catch (err) {
    next(err);
  }
};
