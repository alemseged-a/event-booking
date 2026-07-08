const { body, param } = require('express-validator');

const create = [
  body('eventId').isInt().withMessage('eventId must be an integer.'),
  body('seats').optional().isInt({ min: 1, max: 20 }).withMessage('seats must be between 1 and 20.'),
];

const idParam = [param('id').isInt().withMessage('Invalid booking id.')];

module.exports = { create, idParam };
