const eventModel = require('../models/eventModel');
const { asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const logger = require('../utils/logger');

/** GET /api/events — public. Supports ?category=&city=&search=&upcomingOnly= */
const getAllEvents = asyncHandler(async (req, res) => {
  const { category, city, search, upcomingOnly } = req.query;
  const isAdmin = req.user && req.user.role === 'admin';
  const events = await eventModel.findAll({
    category,
    city,
    search,
    upcomingOnly,
    includeAll: isAdmin && req.query.includeAll === 'true',
  });
  res.json({ events });
});

/** GET /api/events/:id — public. */
const getEventById = asyncHandler(async (req, res) => {
  const event = await eventModel.findById(req.params.id);
  if (!event) throw new ApiError(404, 'Event not found.');
  res.json({ event });
});

/** POST /api/events — admin only. */
const createEvent = asyncHandler(async (req, res) => {
  const { title, description, categoryId, venueId, startTime, endTime, price, totalSeats, status } = req.body;
  const event = await eventModel.create({
    title,
    description,
    categoryId,
    venueId,
    organizerId: req.user.id,
    startTime,
    endTime,
    price,
    totalSeats,
    status,
  });
  logger.info(`Event created: "${event.title}" (id=${event.id}) by user ${req.user.id}`);
  res.status(201).json({ event });
});

/** PUT /api/events/:id — admin only. */
const updateEvent = asyncHandler(async (req, res) => {
  const existing = await eventModel.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Event not found.');

  const fields = {};
  const map = {
    title: 'title',
    description: 'description',
    categoryId: 'category_id',
    venueId: 'venue_id',
    startTime: 'start_time',
    endTime: 'end_time',
    price: 'price',
    totalSeats: 'total_seats',
    status: 'status',
  };
  for (const [bodyKey, column] of Object.entries(map)) {
    if (req.body[bodyKey] !== undefined) fields[column] = req.body[bodyKey];
  }

  if (fields.total_seats !== undefined && fields.total_seats < existing.seats_booked) {
    throw new ApiError(400, `Cannot set totalSeats below the ${existing.seats_booked} seat(s) already booked.`);
  }

  const event = await eventModel.update(req.params.id, fields);
  logger.info(`Event updated: id=${event.id} by user ${req.user.id}`);
  res.json({ event });
});

/** DELETE /api/events/:id — admin only. Soft delete (status -> cancelled). */
const deleteEvent = asyncHandler(async (req, res) => {
  const existing = await eventModel.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Event not found.');

  await eventModel.remove(req.params.id);
  logger.info(`Event cancelled/deleted: id=${req.params.id} by user ${req.user.id}`);
  res.status(204).send();
});

module.exports = { getAllEvents, getEventById, createEvent, updateEvent, deleteEvent };
