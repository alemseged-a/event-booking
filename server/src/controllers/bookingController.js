const bookingModel = require('../models/bookingModel');
const { asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const logger = require('../utils/logger');

/** POST /api/bookings — authenticated user books seats for an event. */
const createBooking = asyncHandler(async (req, res) => {
  const { eventId, seats } = req.body;
  const seatsRequested = seats || 1;

  const booking = await bookingModel.create({
    userId: req.user.id,
    eventId,
    seatsRequested,
  });

  logger.info(`Booking created: ${booking.booking_reference} by user ${req.user.id} for event ${eventId}`);
  res.status(201).json({ booking });
});

/** GET /api/bookings/me — authenticated user's own bookings. */
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingModel.findByUser(req.user.id);
  res.json({ bookings });
});

/** GET /api/bookings — admin only, all bookings. */
const getAllBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingModel.findAll();
  res.json({ bookings });
});

/** DELETE /api/bookings/:id — owner or admin cancels a booking. */
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingModel.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');

  const isOwner = booking.user_id === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You can only cancel your own bookings.');
  }

  const cancelled = await bookingModel.cancel(req.params.id);
  logger.info(`Booking cancelled: ${cancelled.booking_reference} by user ${req.user.id}`);
  res.json({ booking: cancelled });
});

module.exports = { createBooking, getMyBookings, getAllBookings, cancelBooking };
