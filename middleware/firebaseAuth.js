const admin = require('firebase-admin');

// Initialize Firebase Admin SDK with service account from environment
if (!admin.apps.length) {
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT 
      ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
      : null;

    if (serviceAccount) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id,
      });
      console.log('✅ Firebase Admin SDK initialized successfully');
    } else {
      console.warn('⚠️  FIREBASE_SERVICE_ACCOUNT not found in environment variables');
      console.warn('⚠️  Using mock authentication - NOT FOR PRODUCTION!');
    }
  } catch (error) {
    console.error('❌ Firebase Admin initialization error:', error.message);
    console.warn('⚠️  Falling back to mock authentication');
  }
}

module.exports = async (req, res, next) => {
  const header = req.header('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');

  if (!token) {
    return res.status(401).json({ error: 'No token, authorization denied' });
  }

  try {
    // If Firebase Admin is properly initialized, verify the token
    if (admin.apps.length > 0 && process.env.FIREBASE_SERVICE_ACCOUNT) {
      const decodedToken = await admin.auth().verifyIdToken(token);
      
      req.user = {
        userId: decodedToken.uid,
        firebaseUid: decodedToken.uid,
        email: decodedToken.email,
        name: decodedToken.name || decodedToken.email?.split('@')[0],
        emailVerified: decodedToken.email_verified
      };
      
      console.log('✅ Token verified for user:', req.user.email);
      next();
    } else {
      // Fallback to mock user for development/testing
      console.warn('⚠️  Using mock authentication - token not verified!');
      req.user = {
        userId: 'test-user-id',
        email: 'test@example.com',
        name: 'Test User',
        firebaseUid: 'test-user-id'
      };
      next();
    }
  } catch (err) {
    console.error('❌ Firebase token verification error:', err.message);
    res.status(401).json({ error: 'Token is not valid or expired' });
  }
};
