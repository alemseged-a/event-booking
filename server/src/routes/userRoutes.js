const express = require('express');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');
const { ApiError } = require('../middleware/errorMiddleware');

const router = express.Router();

// A user may fetch their own profile; admins may fetch anyone's.
router.get('/:id', requireAuth, (req, res, next) => {
  if (req.user.role !== 'admin' && String(req.user.id) !== String(req.params.id)) {
    return next(new ApiError(403, 'You can only view your own profile.'));
  }
  next();
}, userController.getUser);

module.exports = router;
