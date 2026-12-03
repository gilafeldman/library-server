// "Route not found" - for any address that no router handled
const notFound = (req, res, next) => {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found`,
    type: 'not found',
  });
};

const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';


  if (err.name === 'ValidationError') {
    status = 400;
    
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.code === 11000) {

    status = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = field ? `${field} "${err.keyValue[field]}" already exists` : 'Value already exists';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  } else if (err.name === 'MulterError') {

    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image is too big - up to 1MB is allowed'
      : `Upload error: ${err.message} (send one file in a field named "image")`;
  }

  res.status(status).json({
    error: message,
    type: 'server error',

    ...(err.details && { details: err.details }),
  });
};

module.exports = { notFound, errorHandler };
