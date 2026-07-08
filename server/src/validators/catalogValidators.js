const { body } = require('express-validator');

const createCategory = [body('name').trim().notEmpty().withMessage('name is required.').isLength({ max: 100 })];

const createVenue = [
  body('name').trim().notEmpty().withMessage('name is required.').isLength({ max: 150 }),
  body('address').optional({ nullable: true }).isString(),
  body('city').optional({ nullable: true }).isString(),
  body('capacity').isInt({ min: 1 }).withMessage('capacity must be an integer >= 1.'),
];

module.exports = { createCategory, createVenue };
