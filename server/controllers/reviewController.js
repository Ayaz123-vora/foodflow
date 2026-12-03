const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const AppError = require('../utils/AppError');

async function recalculateRestaurantRating(restaurantId) {
  const stats = await Review.aggregate([
    { $match: { restaurant: new mongoose.Types.ObjectId(restaurantId) } },
    {
      $group: {
        _id: '$restaurant',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      rating: Number(stats[0].avgRating.toFixed(1)),
      reviewCount: stats[0].count,
    });
  } else {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      rating: 0,
      reviewCount: 0,
    });
  }
}

exports.createReview = async (req, res, next) => {
  try {
    const { orderId, rating, comment } = req.body;

    if (!orderId || !rating || !comment) {
      return next(new AppError('Order ID, rating, and comment are required.', 400));
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return next(new AppError('Order not found.', 404));
    }

    if (order.customer.toString() !== req.user._id.toString()) {
      return next(new AppError('You can only review your own orders.', 403));
    }

    if (order.orderStatus !== 'Delivered') {
      return next(
        new AppError('You can submit a review only after the order is delivered.', 400)
      );
    }

    const existing = await Review.findOne({ order: order._id });
    if (existing) {
      return next(new AppError('You have already reviewed this order.', 409));
    }

    const review = await Review.create({
      customer: req.user._id,
      restaurant: order.restaurant,
      order: order._id,
      rating: Number(rating),
      comment: comment.trim(),
    });

    await recalculateRestaurantRating(order.restaurant);

    const populated = await Review.findById(review._id).populate(
      'customer',
      'name'
    );

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

exports.getRestaurantReviews = async (req, res, next) => {
  try {
    const restaurantId = req.params.id || req.params.restaurantId;
    const reviews = await Review.find({ restaurant: restaurantId })
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

exports.getReviewByOrder = async (req, res, next) => {
  try {
    const review = await Review.findOne({ order: req.params.orderId }).populate(
      'customer',
      'name'
    );
    res.status(200).json({ success: true, data: review || null });
  } catch (err) {
    next(err);
  }
};

exports.updateReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found.', 404));
    }

    if (
      review.customer.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('You can only edit your own reviews.', 403));
    }

    if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
    if (req.body.comment !== undefined) review.comment = req.body.comment.trim();
    await review.save();

    await recalculateRestaurantRating(review.restaurant);

    const populated = await Review.findById(review._id).populate('customer', 'name');
    res.status(200).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return next(new AppError('Review not found.', 404));
    }

    if (
      review.customer.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('You can only delete your own reviews.', 403));
    }

    const restaurantId = review.restaurant;
    await review.deleteOne();
    await recalculateRestaurantRating(restaurantId);

    res.status(200).json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    next(err);
  }
};
