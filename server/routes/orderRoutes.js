const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrderById,
  getOrders,
  updateOrderStatus,
  getOrderStats,
} = require('../controllers/orderController');
const { protectAdmin } = require('../middleware/authMiddleware');

// Public checkout & tracking
router.post('/', createOrder);
router.get('/:identifier', getOrderById);

// Admin-only management
router.get('/', protectAdmin, getOrders);
router.get('/stats/summary', protectAdmin, getOrderStats);
router.patch('/:id/status', protectAdmin, updateOrderStatus);

module.exports = router;
