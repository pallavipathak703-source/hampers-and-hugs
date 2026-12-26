const express = require('express');
const router = express.Router();
const { login, logout, getCurrentAdmin } = require('../controllers/authController');
const { protectAdmin } = require('../middleware/authMiddleware');

router.post('/login', login);
router.post('/logout', protectAdmin, logout);
router.get('/me', protectAdmin, getCurrentAdmin);

module.exports = router;
