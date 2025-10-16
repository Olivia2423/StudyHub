const logger = require('../utils/logger');

const errorMiddleware = (err, req, res, next) => {
  const status = err.status || 500;
  logger.error('Request error:', {
    method: req.method,
    url: req.originalUrl,
    status,
    message: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined
  });
  res.status(status).json({ msg: 'Server Error' });
};

module.exports = errorMiddleware;
  