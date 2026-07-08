const jwt = require('jsonwebtoken');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES || '7d';

if (!ACCESS_SECRET || !REFRESH_SECRET) {
  // Fail fast and loudly rather than silently signing tokens with `undefined`.
  // eslint-disable-next-line no-console
  console.warn(
    'WARNING: JWT_ACCESS_SECRET / JWT_REFRESH_SECRET are not set. ' +
      'Copy .env.example to .env and set real secrets before running in production.'
  );
}

function signAccessToken(payload) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES });
}

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

/** Converts a JWT expiry string like "7d" / "15m" into a JS Date. */
function expiresInToDate(expiresIn) {
  const match = /^(\d+)([smhd])$/.exec(expiresIn);
  const now = new Date();
  if (!match) return new Date(now.getTime() + 15 * 60 * 1000); // fallback: 15 min
  const value = Number(match[1]);
  const unit = match[2];
  const msPerUnit = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return new Date(now.getTime() + value * msPerUnit[unit]);
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  expiresInToDate,
  REFRESH_EXPIRES,
};
