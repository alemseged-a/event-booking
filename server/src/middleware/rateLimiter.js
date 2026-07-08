const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

/**
 * Strict limiter for auth endpoints (login/register) to slow down
 * brute-force / credential-stuffing attempts. This is one of the
 * "beyond class material" security additions.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many auth requests from this IP, please try again later.' },
  handler: (req, res, next, options) => {
    logger.warn(`Rate limit hit for ${req.ip} on ${req.originalUrl}`);
    res.status(options.statusCode).json(options.message);
  },
});

/**
 * Looser, general-purpose limiter applied to the whole API to guard
 * against basic abuse without getting in the way of normal browsing.
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter, generalLimiter };
