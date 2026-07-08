const express = require('express');
const catalogController = require('../controllers/catalogController');
const catalogValidators = require('../validators/catalogValidators');
const { validate } = require('../middleware/validateMiddleware');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/categories', catalogController.getCategories);
router.post('/categories', requireAuth, requireRole('admin'), catalogValidators.createCategory, validate, catalogController.createCategory);

router.get('/venues', catalogController.getVenues);
router.post('/venues', requireAuth, requireRole('admin'), catalogValidators.createVenue, validate, catalogController.createVenue);

module.exports = router;
