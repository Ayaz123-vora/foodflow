const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', authorize('customer', 'admin'), orderController.createOrder);
router.get('/my', authorize('customer', 'admin'), orderController.getMyOrders);
router.get('/restaurant', authorize('restaurant', 'admin'), orderController.getRestaurantOrders);
router.get('/admin', authorize('admin'), orderController.getAdminOrders);

router.get('/:id', orderController.getOrderById);
router.post('/:id/reorder', authorize('customer', 'admin'), orderController.prepareReorder);
router.patch('/:id/status', authorize('restaurant', 'admin'), orderController.updateOrderStatus);
router.patch('/:id/cancel', orderController.cancelOrder);

module.exports = router;
