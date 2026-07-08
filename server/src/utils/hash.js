const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

/** Hash a plain-text password. Never store passwords unhashed. */
async function hashPassword(plainText) {
  return bcrypt.hash(plainText, SALT_ROUNDS);
}

/** Compare a plain-text password against a stored bcrypt hash. */
async function comparePassword(plainText, hash) {
  return bcrypt.compare(plainText, hash);
}

module.exports = { hashPassword, comparePassword };
