const admin = require('firebase-admin');

// Track if we've already warned about mock auth
let mockAuthWarningShown = false;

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
      mockAuthWarningShown = true;
    }
  } catch (error) {
    console.error('❌ Firebase Admin initialization error:', error.message);
    console.warn('⚠️  Falling back to mock authentication');
    mockAuthWarningShown = true;
  }
}

// Helper function to decode JWT without verification (for development)
function decodeJWT(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    // Decode base64url (Firebase uses base64url, not base64)
    const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
    return payload;
  } catch (e) {
    console.error('Error decoding JWT:', e.message);
    return null;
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
      // Fallback: Decode token without verification to get actual user ID
      // This allows different users to have different IDs even without Firebase Admin
      const decoded = decodeJWT(token);
      
      // Firebase tokens have 'user_id' or 'sub' as the user ID
      const userId = decoded?.user_id || decoded?.sub || decoded?.uid;
      
      if (decoded && userId) {
        // Extract user info from decoded token
        req.user = {
          userId: userId,
          firebaseUid: userId,
          email: decoded.email || decoded.firebase?.identities?.email?.[0] || `user-${userId.substring(0, 8)}@example.com`,
          name: decoded.name || decoded.email?.split('@')[0] || 'User',
          emailVerified: decoded.email_verified || false
        };
        
        if (!mockAuthWarningShown) {
          console.warn('⚠️  Using unverified token decoding - NOT FOR PRODUCTION!');
          console.warn('⚠️  Set FIREBASE_SERVICE_ACCOUNT for secure token verification.');
          console.warn('⚠️  Extracted user ID:', userId);
          mockAuthWarningShown = true;
        }
        next();
      } else {
        // If token can't be decoded, fall back to test user (shouldn't happen with real Firebase tokens)
        if (!mockAuthWarningShown) {
          console.warn('⚠️  Using mock authentication - token not verified!');
          console.warn('⚠️  This warning will not appear again. Set FIREBASE_SERVICE_ACCOUNT for production.');
          mockAuthWarningShown = true;
        }
        req.user = {
          userId: 'test-user-id',
          email: 'test@example.com',
          name: 'Test User',
          firebaseUid: 'test-user-id'
        };
        next();
      }
    }
  } catch (err) {
    console.error('❌ Firebase token verification error:', err.message);
    res.status(401).json({ error: 'Token is not valid or expired' });
  }
};
