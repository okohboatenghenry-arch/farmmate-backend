const { verifyToken } = require('../utils/jwt');

// Every farm-record and notification route needs to know which user
// is asking. This middleware reads "Authorization: Bearer <token>",
// verifies it, and attaches { id, email, name } to req.user — routes
// downstream never touch JWTs directly.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header.' });
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

module.exports = { requireAuth };
