const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');

// Valid status transitions enforced by the backend
const ALLOWED_TRANSITIONS = {
  Placed: ['Confirmed', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready', 'Cancelled'],
  Ready: ['Out for Delivery'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

const CUSTOMER_CANCELLABLE_STATUSES = ['Placed', 'Confirmed'];

function canTransitionStatus(currentStatus, nextStatus) {
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

async function evaluateCoupon(couponCode, subtotal, restaurantId) {
  if (!couponCode || !couponCode.trim()) {
    return { discount: 0, coupon: null };
  }

  const normalized = couponCode.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized, isActive: true });

  if (!coupon) {
    throw new AppError('Invalid or inactive promo code.', 400);
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new AppError('This promo code has expired.', 400);
  }

  if (coupon.restaurant && coupon.restaurant.toString() !== restaurantId.toString()) {
    throw new AppError('This promo code is not valid for the selected restaurant.', 400);
  }

  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order of Rs. ${coupon.minOrderAmount} required for code ${coupon.code}.`,
      400
    );
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = coupon.discountValue;
  }

  if (discount > subtotal) {
    discount = subtotal;
  }

  return { discount, coupon };
}

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `FF-${y}${m}${d}-${rand}`;
}

module.exports = {
  ALLOWED_TRANSITIONS,
  CUSTOMER_CANCELLABLE_STATUSES,
  canTransitionStatus,
  evaluateCoupon,
  generateOrderNumber,
};
