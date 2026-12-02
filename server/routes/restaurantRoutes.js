const express = require('express');
const router = express.Router();
const restaurantController = require('../controllers/restaurantController');
const reviewController = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', restaurantController.getRestaurants);
router.get('/my', protect, authorize('restaurant', 'admin'), restaurantController.getMyRestaurant);
router.get('/admin/all', protect, authorize('admin'), restaurantController.getAdminRestaurants);
router.get('/:id/reviews', reviewController.getRestaurantReviews);
router.get('/:id', restaurantController.getRestaurantById);

router.post('/', protect, authorize('restaurant', 'admin'), restaurantController.createRestaurant);
router.patch('/:id', protect, authorize('restaurant', 'admin'), restaurantController.updateRestaurant);
router.patch('/:id/status', protect, authorize('admin'), restaurantController.toggleRestaurantActive);
router.delete('/:id', protect, authorize('restaurant', 'admin'), restaurantController.deleteRestaurant);

module.exports = router;
