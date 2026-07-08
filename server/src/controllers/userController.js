const userModel = require('../models/userModel');
const { asyncHandler, ApiError } = require('../middleware/errorMiddleware');

/** GET /api/users/:id — self or admin only (enforced in route). */
const getUser = asyncHandler(async (req, res) => {
  const user = await userModel.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  res.json({ user });
});

module.exports = { getUser };
