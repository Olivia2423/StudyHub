const logger = require('../utils/logger');

module.exports = (req, res, next) => {
  const start = process.hrtime.bigint();
  const { method, originalUrl } = req;
  const ip = req.ip;

  res.on('finish', () => {
    const durationNs = Number(process.hrtime.bigint() - start);
    const durationMs = (durationNs / 1e6).toFixed(1);
    logger.info(`${method} ${originalUrl}`, `status=${res.statusCode}`, `ip=${ip}`, `durationMs=${durationMs}`);
  });

  next();
};


