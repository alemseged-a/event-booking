const { body, param, query } = require('express-validator');

const create = [
  body('title').trim().notEmpty().withMessage('Title is required.').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).isString().isLength({ max: 5000 }),
  body('categoryId').optional({ nullable: true }).isInt().withMessage('categoryId must be an integer.'),
  body('venueId').optional({ nullable: true }).isInt().withMessage('venueId must be an integer.'),
  body('startTime').isISO8601().withMessage('startTime must be a valid date-time (ISO 8601).'),
  body('endTime').optional({ nullable: true }).isISO8601().withMessage('endTime must be a valid date-time.'),
  body('price').isFloat({ min: 0 }).withMessage('price must be a number >= 0.'),
  body('totalSeats').isInt({ min: 1 }).withMessage('totalSeats must be an integer >= 1.'),
  body('status').optional().isIn(['draft', 'published', 'cancelled']),
];

const update = [
  param('id').isInt().withMessage('Invalid event id.'),
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).isString().isLength({ max: 5000 }),
  body('categoryId').optional({ nullable: true }).isInt(),
  body('venueId').optional({ nullable: true }).isInt(),
  body('startTime').optional().isISO8601(),
  body('endTime').optional({ nullable: true }).isISO8601(),
  body('price').optional().isFloat({ min: 0 }),
  body('totalSeats').optional().isInt({ min: 1 }),
  body('status').optional().isIn(['draft', 'published', 'cancelled']),
];

const idParam = [param('id').isInt().withMessage('Invalid event id.')];

const list = [
  query('category').optional().isString(),
  query('city').optional().isString(),
  query('search').optional().isString(),
  query('upcomingOnly').optional().isBoolean().toBoolean(),
];

module.exports = { create, update, idParam, list };
