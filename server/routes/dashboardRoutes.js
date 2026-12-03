const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/restaurant', protect, authorize('restaurant', 'admin'), dashboardController.getRestaurantDashboard);
router.get('/admin', protect, authorize('admin'), dashboardController.getAdminDashboard);

module.exports = router;
