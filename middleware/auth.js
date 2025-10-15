const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const header = req.header('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, ''); // supports "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Normalize to req.user.userId so all routes can rely on it
    const userId =
      decoded.userId ||
      decoded.id ||
      decoded._id ||
      decoded.user?.id ||
      decoded.user?._id;

    if (!userId) {
      return res.status(401).json({ error: 'Token missing user id' });
    }

    req.user = { ...decoded, userId };
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token is not valid' });
  }
};
