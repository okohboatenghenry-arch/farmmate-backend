// Last-resort handler for anything asyncHandler forwards via next(err).
// Keeps error shape consistent ({ error: "message" }) so the Flutter
// client can always read response.body['error'] regardless of route.
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error(err);

  if (err.code === '23505') {
    // Postgres unique_violation — most likely a duplicate email that
    // slipped past the app-level check in a race condition.
    return res.status(409).json({ error: 'That value already exists.' });
  }

  const status = err.status || 500;
  const message = status === 500 ? 'Something went wrong on our end.' : err.message;
  return res.status(status).json({ error: message });
}

module.exports = errorHandler;
