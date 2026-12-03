const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/order/:orderId', protect, reviewController.getReviewByOrder);
router.get('/restaurant/:restaurantId', reviewController.getRestaurantReviews);
router.post('/', protect, authorize('customer'), reviewController.createReview);
router.patch('/:id', protect, authorize('customer', 'admin'), reviewController.updateReview);
router.delete('/:id', protect, authorize('customer', 'admin'), reviewController.deleteReview);

module.exports = router;
