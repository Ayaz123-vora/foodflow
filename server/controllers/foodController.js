const FoodItem = require('../models/FoodItem');
const Restaurant = require('../models/Restaurant');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');

exports.getFoodItems = async (req, res, next) => {
  try {
    const {
      search,
      restaurant,
      category,
      minPrice,
      maxPrice,
      vegetarian,
      vegan,
      spiceLevel,
      availableOnly,
      popular,
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { description: regex }];
    }

    if (restaurant) {
      query.restaurant = restaurant;
    } else {
      // On public food browsing, only show items belonging to active restaurants
      const activeRestaurants = await Restaurant.find({ isActive: true }).select('_id');
      query.restaurant = { $in: activeRestaurants.map((r) => r._id) };
    }

    if (category && category.trim()) {
      if (category.match(/^[0-9a-fA-F]{24}$/)) {
        query.category = category;
      } else {
        const catDoc = await Category.findOne({
          name: new RegExp(`^${category.trim()}$`, 'i'),
        });
        if (catDoc) {
          query.category = catDoc._id;
        } else {
          return res.status(200).json({
            success: true,
            data: [],
            page: 1,
            limit: Number(limit),
            total: 0,
            totalPages: 0,
          });
        }
      }
    }

    if (minPrice !== undefined && minPrice !== '') {
      query.price = { ...(query.price || {}), $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      query.price = { ...(query.price || {}), $lte: Number(maxPrice) };
    }

    if (vegetarian === 'true') query.isVegetarian = true;
    if (vegan === 'true') query.isVegan = true;
    if (spiceLevel) query.spiceLevel = spiceLevel;
    if (availableOnly === 'true') query.isAvailable = true;

    const sortOption =
      popular === 'true' ? { orderCount: -1, rating: -1 } : { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      FoodItem.find(query)
        .populate('category', 'name')
        .populate('restaurant', 'name city deliveryFee minimumOrder isOpen isActive')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      FoodItem.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: items,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
};

exports.getFoodItemById = async (req, res, next) => {
  try {
    const item = await FoodItem.findById(req.params.id)
      .populate('category', 'name')
      .populate('restaurant', 'name deliveryFee minimumOrder isOpen isActive');

    if (!item) {
      return next(new AppError('Food item not found.', 404));
    }

    res.status(200).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

exports.createFoodItem = async (req, res, next) => {
  try {
    let restaurant;

    if (req.user.role === 'restaurant') {
      // Strictly bind to the restaurant owned by the logged-in user
      restaurant = await Restaurant.findOne({ owner: req.user._id });
      if (!restaurant) {
        return next(
          new AppError('Create your restaurant profile before adding menu items.', 400)
        );
      }
    } else if (req.user.role === 'admin') {
      if (!req.body.restaurant) {
        return next(new AppError('Restaurant ID is required.', 400));
      }
      restaurant = await Restaurant.findById(req.body.restaurant);
      if (!restaurant) {
        return next(new AppError('Selected restaurant does not exist.', 404));
      }
    }

    const foodItem = await FoodItem.create({
      ...req.body,
      restaurant: restaurant._id,
    });

    const populated = await FoodItem.findById(foodItem._id)
      .populate('category', 'name')
      .populate('restaurant', 'name');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

exports.updateFoodItem = async (req, res, next) => {
  try {
    const foodItem = await FoodItem.findById(req.params.id).populate('restaurant');
    if (!foodItem) {
      return next(new AppError('Food item not found.', 404));
    }

    const isOwner =
      foodItem.restaurant &&
      foodItem.restaurant.owner.toString() === req.user._id.toString();

    if (!isOwner && req.user.role !== 'admin') {
      return next(
        new AppError('You cannot modify menu items belonging to another restaurant.', 403)
      );
    }

    const allowedFields = [
      'name',
      'description',
      'price',
      'category',
      'image',
      'isVegetarian',
      'isVegan',
      'spiceLevel',
      'preparationTime',
      'isAvailable',
      'customizations',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        foodItem[field] = req.body[field];
      }
    });

    await foodItem.save();

    const populated = await FoodItem.findById(foodItem._id)
      .populate('category', 'name')
      .populate('restaurant', 'name');

    res.status(200).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteFoodItem = async (req, res, next) => {
  try {
    const foodItem = await FoodItem.findById(req.params.id).populate('restaurant');
    if (!foodItem) {
      return next(new AppError('Food item not found.', 404));
    }

    const isOwner =
      foodItem.restaurant &&
      foodItem.restaurant.owner.toString() === req.user._id.toString();

    if (!isOwner && req.user.role !== 'admin') {
      return next(
        new AppError('You cannot delete menu items belonging to another restaurant.', 403)
      );
    }

    await foodItem.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Food item deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
