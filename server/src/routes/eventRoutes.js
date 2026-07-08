const express = require('express');
const eventController = require('../controllers/eventController');
const eventValidators = require('../validators/eventValidators');
const { validate } = require('../middleware/validateMiddleware');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Public browsing (optionalAuth lets admins pass ?includeAll=true)
router.get('/', optionalAuth, eventValidators.list, validate, eventController.getAllEvents);
router.get('/:id', eventValidators.idParam, validate, eventController.getEventById);

// Admin-only management
router.post('/', requireAuth, requireRole('admin'), eventValidators.create, validate, eventController.createEvent);
router.put('/:id', requireAuth, requireRole('admin'), eventValidators.update, validate, eventController.updateEvent);
router.delete('/:id', requireAuth, requireRole('admin'), eventValidators.idParam, validate, eventController.deleteEvent);

module.exports = router;
