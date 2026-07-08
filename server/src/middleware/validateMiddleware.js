const { validationResult } = require('express-validator');

/**
 * Run after an array of express-validator checks, e.g.:
 *   router.post('/events', eventValidators.create, validate, controller.createEvent)
 * Returns 400 with a list of field errors if any validator failed.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed.',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = { validate };
