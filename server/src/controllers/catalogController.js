const categoryModel = require('../models/categoryModel');
const venueModel = require('../models/venueModel');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryModel.findAll();
  res.json({ categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryModel.create(req.body.name);
  res.status(201).json({ category });
});

const getVenues = asyncHandler(async (req, res) => {
  const venues = await venueModel.findAll();
  res.json({ venues });
});

const createVenue = asyncHandler(async (req, res) => {
  const venue = await venueModel.create(req.body);
  res.status(201).json({ venue });
});

module.exports = { getCategories, createCategory, getVenues, createVenue };
