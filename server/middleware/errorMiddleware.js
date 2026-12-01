const AppError = require('../utils/AppError');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;

  if (err.name === 'CastError') {
    error = new AppError(`Invalid ID format for ${err.path}`, 400);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = new AppError(`A record with that ${field} already exists.`, 409);
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    error = new AppError(messages.join(', '), 422);
  }

  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid authentication token.', 401);
  }

  if (err.name === 'TokenExpiredError') {
    error = new AppError('Authentication token expired.', 401);
  }

  if (process.env.NODE_ENV !== 'production' && error.statusCode === 500) {
    console.error('Unhandled Server Error:', err);
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message || 'Internal Server Error',
  });
};

module.exports = errorHandler;
