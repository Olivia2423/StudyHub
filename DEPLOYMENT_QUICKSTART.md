# Quick Deployment Guide

## 🚀 Ready to Deploy!

Your application is now configured for deployment. Follow these steps:

### 1. Backend Deployment (Render)

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click "New +" → "Web Service"
3. Connect your GitHub repo: `CAPSTONE-2025/Group_06`
4. Configure:
   - **Name**: `studyhub-backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node server.js`
5. Add Environment Variables:
   ```
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_random_secret_key
   FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}
   ALLOWED_ORIGINS=https://your-frontend.vercel.app
   NODE_ENV=production
   ```
6. Deploy and note your backend URL (e.g., `https://studyhub-backend.onrender.com`)

### 2. Frontend Deployment (Vercel)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New..." → "Project"
3. Import repo: `CAPSTONE-2025/Group_06`
4. Configure:
   - **Framework**: Create React App
   - **Root Directory**: `Group_06`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`
5. Add Environment Variable:
   ```
   REACT_APP_API_URL=https://your-backend.onrender.com/api
   REACT_APP_SOCKET_URL=https://your-backend.onrender.com
   ```
6. Deploy and note your frontend URL

### 3. Update Backend CORS

Go back to Render and update `ALLOWED_ORIGINS` to include your Vercel URL.

### 4. Test Deployment

- Visit your Vercel URL
- Test login/registration
- Test creating a study group
- Test real-time features (Socket.io)

## 📝 Notes

- Render free tier services spin down after 15 min inactivity
- First request after spin-down may take 30-60 seconds
- Consider upgrading for always-on service

## 🔗 Full Documentation

See `DEPLOYMENT.md` for detailed instructions.

