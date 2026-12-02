const express = require('express');
const router = express.Router();
const foodController = require('../controllers/foodController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', foodController.getFoodItems);
router.get('/:id', foodController.getFoodItemById);
router.post('/', protect, authorize('restaurant', 'admin'), foodController.createFoodItem);
router.patch('/:id', protect, authorize('restaurant', 'admin'), foodController.updateFoodItem);
router.delete('/:id', protect, authorize('restaurant', 'admin'), foodController.deleteFoodItem);

module.exports = router;
