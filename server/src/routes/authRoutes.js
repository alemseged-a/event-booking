const express = require('express');
const authController = require('../controllers/authController');
const authValidators = require('../validators/authValidators');
const { validate } = require('../middleware/validateMiddleware');
const { requireAuth } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/register', authLimiter, authValidators.register, validate, authController.register);
router.post('/login', authLimiter, authValidators.login, validate, authController.login);
router.post('/refresh', authLimiter, authValidators.refresh, validate, authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

module.exports = router;
