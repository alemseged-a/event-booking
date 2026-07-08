const { verifyAccessToken } = require('../utils/jwt');
const logger = require('../utils/logger');

/**
 * Authentication middleware: expects `Authorization: Bearer <accessToken>`.
 * On success attaches `req.user = { id, role, email }`.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header.' });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role, email: payload.email };
    next();
  } catch (err) {
    logger.warn(`Rejected access token: ${err.message}`);
    return res.status(401).json({ error: 'Invalid or expired access token.' });
  }
}

/**
 * Optional auth: attaches req.user if a valid token is present, but
 * does not reject the request otherwise. Useful for endpoints whose
 * response can vary for logged-in users (not required by the spec,
 * but kept small and available).
 */
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = verifyAccessToken(token);
      req.user = { id: payload.sub, role: payload.role, email: payload.email };
    } catch (err) {
      // ignore invalid token for optional auth
    }
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
