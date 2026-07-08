const express = require('express');
const bookingController = require('../controllers/bookingController');
const bookingValidators = require('../validators/bookingValidators');
const { validate } = require('../middleware/validateMiddleware');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/', requireAuth, bookingValidators.create, validate, bookingController.createBooking);
router.get('/me', requireAuth, bookingController.getMyBookings);
router.get('/', requireAuth, requireRole('admin'), bookingController.getAllBookings);
router.delete('/:id', requireAuth, bookingValidators.idParam, validate, bookingController.cancelBooking);

module.exports = router;
