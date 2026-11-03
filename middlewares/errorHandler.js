// "Route not found" - for any address that no router handled
const notFound = (req, res, next) => {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found`,
    type: 'not found',
  });
};

// General error handler - gets every error passed with next(error).
// 4 parameters are required so Express treats it as an error handler.
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';

  // Errors that come from Mongoose or from a broken JSON body are client errors
  if (err.name === 'ValidationError') {
    status = 400;
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  }

  res.status(status).json({
    error: message,
    type: 'server error',
  });
};

module.exports = { notFound, errorHandler };
