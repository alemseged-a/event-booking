const userModel = require('../models/userModel');
const refreshTokenModel = require('../models/refreshTokenModel');
const { hashPassword, comparePassword } = require('../utils/hash');
const { signAccessToken, signRefreshToken, verifyRefreshToken, expiresInToDate, REFRESH_EXPIRES } = require('../utils/jwt');
const { asyncHandler, ApiError } = require('../middleware/errorMiddleware');
const logger = require('../utils/logger');

function issueTokenPair(user) {
  const payload = { sub: user.id, role: user.role, email: user.email };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  return { accessToken, refreshToken };
}

/** POST /api/auth/register — always creates a `user` role account (never `admin`). */
const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;

  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(password);
  const user = await userModel.createUser({ fullName, email, passwordHash, role: 'user' });

  const { accessToken, refreshToken } = issueTokenPair(user);
  await refreshTokenModel.store(user.id, refreshToken, expiresInToDate(REFRESH_EXPIRES));

  logger.info(`New user registered: ${user.email} (id=${user.id})`);
  res.status(201).json({ user, accessToken, refreshToken });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await userModel.findByEmail(email);
  if (!user) {
    logger.warn(`Failed login attempt for unknown email: ${email}`);
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await comparePassword(password, user.password_hash);
  if (!passwordMatches) {
    logger.warn(`Failed login attempt for: ${email}`);
    throw new ApiError(401, 'Invalid email or password.');
  }

  const publicUser = { id: user.id, full_name: user.full_name, email: user.email, role: user.role, created_at: user.created_at };
  const { accessToken, refreshToken } = issueTokenPair(publicUser);
  await refreshTokenModel.store(user.id, refreshToken, expiresInToDate(REFRESH_EXPIRES));

  logger.info(`User logged in: ${user.email} (id=${user.id})`);
  res.json({ user: publicUser, accessToken, refreshToken });
});

/** POST /api/auth/refresh — rotates the refresh token (old one is invalidated). */
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const stored = await refreshTokenModel.findByToken(refreshToken);
  if (!stored) {
    throw new ApiError(401, 'Refresh token has been revoked.');
  }
  if (new Date(stored.expires_at) < new Date()) {
    await refreshTokenModel.deleteByToken(refreshToken);
    throw new ApiError(401, 'Refresh token has expired.');
  }

  // Rotate: delete the old one, issue a brand new pair.
  await refreshTokenModel.deleteByToken(refreshToken);

  const user = await userModel.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'User no longer exists.');
  }

  const { accessToken, refreshToken: newRefreshToken } = issueTokenPair(user);
  await refreshTokenModel.store(user.id, newRefreshToken, expiresInToDate(REFRESH_EXPIRES));

  res.json({ accessToken, refreshToken: newRefreshToken });
});

/** POST /api/auth/logout — revokes the given refresh token. */
const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await refreshTokenModel.deleteByToken(refreshToken);
  }
  res.status(204).send();
});

/** GET /api/auth/me */
const me = asyncHandler(async (req, res) => {
  const user = await userModel.findById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found.');
  res.json({ user });
});

module.exports = { register, login, refresh, logout, me };
