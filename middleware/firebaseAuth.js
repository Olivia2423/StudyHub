const admin = require('firebase-admin');

// Initialize Firebase Admin SDK with minimal config
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      projectId: "studyhub-6d1d9",
    });
  } catch (error) {
    console.log('Firebase Admin already initialized or error:', error.message);
  }
}

module.exports = async (req, res, next) => {
  const header = req.header('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');

  if (!token) {
    return res.status(401).json({ error: 'No token, authorization denied' });
  }

  try {
    // For now, let's create a mock user for testing
    // In production, you'd verify the Firebase token here
    req.user = {
      userId: 'test-user-id',
      email: 'test@example.com',
      name: 'Test User',
      firebaseUid: 'test-user-id'
    };
    
    next();
  } catch (err) {
    console.error('Firebase token verification error:', err);
    res.status(401).json({ error: 'Token is not valid' });
  }
};
