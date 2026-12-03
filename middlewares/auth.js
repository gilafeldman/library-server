
const jwt = require('jsonwebtoken'); 

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const checkAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');

  if (type !== 'Bearer' || !token) {
    return next(httpError(401, 'No token - please sign in and send the token as: Bearer <token>'));
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next(); 
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(httpError(401, 'Token expired - please sign in again'));
    }
    return next(httpError(401, 'Invalid token'));
  }
};

const checkAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return next(httpError(403, 'Admins only'));
  }
  next();
};

module.exports = { checkAuth, checkAdmin };
