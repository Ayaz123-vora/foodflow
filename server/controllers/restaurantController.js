const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const AppError = require('../utils/AppError');

exports.getRestaurants = async (req, res, next) => {
  try {
    const {
      search,
      cuisine,
      city,
      minRating,
      maxDeliveryFee,
      maxDeliveryTime,
      isOpen,
      featured,
      sort = 'topRated',
      page = 1,
      limit = 12,
    } = req.query;

    const query = { isActive: true };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const matchingFoodRestaurantIds = await FoodItem.distinct('restaurant', {
        name: regex,
        isAvailable: true,
      });

      query.$or = [
        { name: regex },
        { description: regex },
        { cuisineTypes: regex },
        { city: regex },
        { _id: { $in: matchingFoodRestaurantIds } },
      ];
    }

    if (cuisine && cuisine.trim()) {
      query.cuisineTypes = { $regex: new RegExp(`^${cuisine.trim()}$`, 'i') };
    }

    if (city && city.trim()) {
      query.city = { $regex: new RegExp(city.trim(), 'i') };
    }

    if (minRating !== undefined && minRating !== '') {
      query.rating = { $gte: Number(minRating) };
    }

    if (maxDeliveryFee !== undefined && maxDeliveryFee !== '') {
      query.deliveryFee = { $lte: Number(maxDeliveryFee) };
    }

    if (maxDeliveryTime !== undefined && maxDeliveryTime !== '') {
      query.estimatedDeliveryTime = { $lte: Number(maxDeliveryTime) };
    }

    if (isOpen === 'true') {
      query.isOpen = true;
    } else if (isOpen === 'false') {
      query.isOpen = false;
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    let sortOption = { rating: -1, reviewCount: -1 };
    if (sort === 'fastest') sortOption = { estimatedDeliveryTime: 1, rating: -1 };
    else if (sort === 'lowestFee') sortOption = { deliveryFee: 1, rating: -1 };
    else if (sort === 'newest') sortOption = { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [restaurants, total] = await Promise.all([
      Restaurant.find(query)
        .populate('owner', 'name email phone')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Restaurant.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: restaurants,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminRestaurants = async (req, res, next) => {
  try {
    const { search, cuisine, isActive, isOpen, page = 1, limit = 15 } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { city: regex }, { cuisineTypes: regex }];
    }

    if (cuisine && cuisine.trim()) {
      query.cuisineTypes = { $regex: new RegExp(cuisine.trim(), 'i') };
    }

    if (isActive !== undefined && isActive !== '') {
      query.isActive = isActive === 'true';
    }

    if (isOpen !== undefined && isOpen !== '') {
      query.isOpen = isOpen === 'true';
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [restaurants, total] = await Promise.all([
      Restaurant.find(query)
        .populate('owner', 'name email phone isActive')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Restaurant.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: restaurants,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user._id });
    if (!restaurant) {
      return res.status(200).json({ success: true, data: null });
    }
    res.status(200).json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

exports.getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate(
      'owner',
      'name email'
    );
    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }
    res.status(200).json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

exports.createRestaurant = async (req, res, next) => {
  try {
    if (req.user.role === 'restaurant') {
      const existing = await Restaurant.findOne({ owner: req.user._id });
      if (existing) {
        return next(new AppError('You already manage a restaurant profile.', 409));
      }
    }

    const ownerId =
      req.user.role === 'admin' && req.body.owner ? req.body.owner : req.user._id;

    const restaurant = await Restaurant.create({
      ...req.body,
      owner: ownerId,
    });

    res.status(201).json({
      success: true,
      data: restaurant,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }

    const isOwner = restaurant.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return next(
        new AppError('You are not authorized to modify this restaurant.', 403)
      );
    }

    const allowedFields = [
      'name',
      'description',
      'phone',
      'email',
      'address',
      'city',
      'state',
      'postalCode',
      'cuisineTypes',
      'image',
      'deliveryFee',
      'minimumOrder',
      'estimatedDeliveryTime',
      'operatingHours',
      'isOpen',
    ];

    if (req.user.role === 'admin') {
      allowedFields.push('isActive', 'isFeatured');
    }

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        restaurant[field] = req.body[field];
      }
    });

    await restaurant.save();

    res.status(200).json({
      success: true,
      data: restaurant,
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleRestaurantActive = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }

    restaurant.isActive =
      req.body.isActive !== undefined
        ? Boolean(req.body.isActive)
        : !restaurant.isActive;
    await restaurant.save();

    res.status(200).json({
      success: true,
      message: `Restaurant ${restaurant.isActive ? 'activated' : 'deactivated'}.`,
      data: restaurant,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return next(new AppError('Restaurant not found.', 404));
    }

    const isOwner = restaurant.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return next(
        new AppError('You are not authorized to delete this restaurant.', 403)
      );
    }

    await FoodItem.deleteMany({ restaurant: restaurant._id });
    await restaurant.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Restaurant deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
