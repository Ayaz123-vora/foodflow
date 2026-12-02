const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Restaurant owner is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: [120, 'Restaurant name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Restaurant email is required'],
      lowercase: true,
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true,
    },
    cuisineTypes: {
      type: [String],
      required: [true, 'At least one cuisine type is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one cuisine type',
      },
      index: true,
    },
    image: {
      type: String,
      default: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    deliveryFee: {
      type: Number,
      required: true,
      default: 30,
      min: [0, 'Delivery fee cannot be negative'],
    },
    minimumOrder: {
      type: Number,
      required: true,
      default: 150,
      min: [0, 'Minimum order cannot be negative'],
    },
    estimatedDeliveryTime: {
      type: Number,
      required: true,
      default: 35,
      min: [10, 'Estimated delivery time must be at least 10 mins'],
    },
    operatingHours: {
      openTime: { type: String, default: '09:00' },
      closeTime: { type: String, default: '23:00' },
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: 'text', description: 'text', cuisineTypes: 'text', city: 'text' });

module.exports = mongoose.model('Restaurant', restaurantSchema);
