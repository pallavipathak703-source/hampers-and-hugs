const express = require('express');
const router = express.Router();
const {
  login,
  logout,
  getCurrentAdmin,
  getSetupStatus,
  setupAdmin,
} = require('../controllers/authController');
const { protectAdmin } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/logout', protectAdmin, logout);
router.get('/me', protectAdmin, getCurrentAdmin);

// Protected one-time superadmin setup (fails closed with 404 when ADMIN_SETUP_TOKEN is unset)
router.get('/setup-status', getSetupStatus);
router.post('/setup', setupAdmin);

module.exports = router;
