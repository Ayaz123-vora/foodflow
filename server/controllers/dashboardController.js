const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const FoodItem = require('../models/FoodItem');

function getStartOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function getDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

exports.getRestaurantDashboard = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user._id });
    if (!restaurant) {
      return res.status(200).json({
        success: true,
        hasRestaurant: false,
        data: null,
      });
    }

    const restId = restaurant._id;
    const todayStart = getStartOfToday();
    const sevenDaysAgo = getDaysAgo(6);

    const [
      statusStats,
      todayOrdersCount,
      salesStats,
      topFoodItems,
      dailySales,
      menuCount,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { restaurant: restId } },
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Order.countDocuments({
        restaurant: restId,
        createdAt: { $gte: todayStart },
      }),
      Order.aggregate([
        {
          $match: {
            restaurant: restId,
            orderStatus: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: null,
            totalSales: { $sum: '$totalAmount' },
            orderCount: { $sum: 1 },
            avgOrderValue: { $avg: '$totalAmount' },
          },
        },
      ]),
      Order.aggregate([
        {
          $match: {
            restaurant: restId,
            orderStatus: { $ne: 'Cancelled' },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.foodItem',
            name: { $first: '$items.name' },
            totalQuantity: { $sum: '$items.quantity' },
            revenue: {
              $sum: { $multiply: ['$items.price', '$items.quantity'] },
            },
          },
        },
        { $sort: { totalQuantity: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        {
          $match: {
            restaurant: restId,
            createdAt: { $gte: sevenDaysAgo },
            orderStatus: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            orders: { $sum: 1 },
            sales: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      FoodItem.countDocuments({ restaurant: restId }),
    ]);

    const statusMap = {};
    statusStats.forEach((s) => {
      statusMap[s._id] = s.count;
    });

    const totalOrders = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const pendingOrders = (statusMap.Placed || 0) + (statusMap.Confirmed || 0);
    const preparingOrders =
      (statusMap.Preparing || 0) +
      (statusMap.Ready || 0) +
      (statusMap['Out for Delivery'] || 0);
    const completedOrders = statusMap.Delivered || 0;
    const cancelledOrders = statusMap.Cancelled || 0;

    const salesSummary = salesStats[0] || {
      totalSales: 0,
      avgOrderValue: 0,
    };

    res.status(200).json({
      success: true,
      hasRestaurant: true,
      data: {
        restaurant,
        menuCount,
        totalOrders,
        todayOrders: todayOrdersCount,
        pendingOrders,
        preparingOrders,
        completedOrders,
        cancelledOrders,
        totalSales: Math.round(salesSummary.totalSales || 0),
        averageOrderValue: Math.round(salesSummary.avgOrderValue || 0),
        statusDistribution: statusMap,
        topFoodItems,
        dailySales,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminDashboard = async (req, res, next) => {
  try {
    const todayStart = getStartOfToday();
    const sevenDaysAgo = getDaysAgo(6);

    const [
      totalCustomers,
      totalRestaurantUsers,
      totalRestaurants,
      activeRestaurants,
      totalFoodItems,
      totalOrders,
      todayOrders,
      statusAgg,
      salesAgg,
      topRestaurants,
      topFoodItems,
      dailyPerformance,
      customerGrowth,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'restaurant' }),
      Restaurant.countDocuments(),
      Restaurant.countDocuments({ isActive: true }),
      FoodItem.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: todayStart } }),
      Order.aggregate([
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: null,
            totalSales: { $sum: '$totalAmount' },
            avgOrderValue: { $avg: '$totalAmount' },
          },
        },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: '$restaurant',
            orderCount: { $sum: 1 },
            totalSales: { $sum: '$totalAmount' },
          },
        },
        { $sort: { totalSales: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'restaurants',
            localField: '_id',
            foreignField: '_id',
            as: 'restaurantInfo',
          },
        },
        { $unwind: '$restaurantInfo' },
        {
          $project: {
            _id: 1,
            name: '$restaurantInfo.name',
            city: '$restaurantInfo.city',
            rating: '$restaurantInfo.rating',
            orderCount: 1,
            totalSales: 1,
          },
        },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.foodItem',
            name: { $first: '$items.name' },
            totalQuantity: { $sum: '$items.quantity' },
            totalRevenue: {
              $sum: { $multiply: ['$items.price', '$items.quantity'] },
            },
          },
        },
        { $sort: { totalQuantity: -1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            orderStatus: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            orders: { $sum: 1 },
            sales: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      User.aggregate([
        { $match: { role: 'customer', createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            newCustomers: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const statusMap = {};
    statusAgg.forEach((s) => {
      statusMap[s._id] = s.count;
    });

    const pendingOrders =
      (statusMap.Placed || 0) +
      (statusMap.Confirmed || 0) +
      (statusMap.Preparing || 0) +
      (statusMap.Ready || 0) +
      (statusMap['Out for Delivery'] || 0);

    const cancelledOrders = statusMap.Cancelled || 0;
    const completedOrders = statusMap.Delivered || 0;

    res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        totalRestaurantUsers,
        totalRestaurants,
        activeRestaurants,
        totalFoodItems,
        totalOrders,
        todayOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalSales: Math.round(salesAgg[0]?.totalSales || 0),
        averageOrderValue: Math.round(salesAgg[0]?.avgOrderValue || 0),
        statusDistribution: statusAgg,
        topRestaurants,
        topFoodItems,
        dailyPerformance,
        customerGrowth,
      },
    });
  } catch (err) {
    next(err);
  }
};
