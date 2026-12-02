const mongoose = require('mongoose');

const customizationOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    extraPrice: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const customizationGroupSchema = new mongoose.Schema(
  {
    groupName: { type: String, required: true, trim: true },
    required: { type: Boolean, default: false },
    multiSelect: { type: Boolean, default: false },
    options: [customizationOptionSchema],
  },
  { _id: false }
);

const foodItemSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant reference is required'],
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category reference is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Food item name is required'],
      trim: true,
      maxlength: [100, 'Food name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters'],
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be at least 1'],
    },
    image: {
      type: String,
      default: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
    },
    isVegetarian: {
      type: Boolean,
      default: false,
      index: true,
    },
    isVegan: {
      type: Boolean,
      default: false,
    },
    spiceLevel: {
      type: String,
      enum: ['None', 'Mild', 'Medium', 'Hot', 'Extra Hot'],
      default: 'Medium',
    },
    preparationTime: {
      type: Number,
      default: 20,
      min: [5, 'Preparation time must be at least 5 minutes'],
      max: [120, 'Preparation time cannot exceed 120 minutes'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    rating: {
      type: Number,
      default: 4.2,
      min: 0,
      max: 5,
    },
    orderCount: {
      type: Number,
      default: 0,
    },
    customizations: {
      type: [customizationGroupSchema],
      default: [],
    },
  },
  { timestamps: true }
);

foodItemSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('FoodItem', foodItemSchema);
