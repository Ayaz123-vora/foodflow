const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');
const { evaluateCoupon } = require('../services/orderService');

exports.getActiveCoupons = async (req, res, next) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      expiresAt: { $gt: now },
    })
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
};

exports.getAllCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find()
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
};

exports.validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal, restaurantId } = req.body;
    if (!code) {
      return next(new AppError('Promo code is required.', 400));
    }
    const { discount, coupon } = await evaluateCoupon(
      code,
      Number(subtotal || 0),
      restaurantId || ''
    );
    res.status(200).json({
      success: true,
      discount,
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
};

exports.deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return next(new AppError('Coupon not found.', 404));
    }
    res.status(200).json({ success: true, message: 'Coupon deleted.' });
  } catch (err) {
    next(err);
  }
};
