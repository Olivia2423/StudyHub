# StudyHub Deployment Guide

This guide will help you deploy StudyHub to production using Render (backend) and Vercel (frontend).

## Prerequisites

1. **MongoDB Atlas Account**: Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. **Render Account**: Sign up at [Render](https://render.com) (free tier available)
3. **Vercel Account**: Sign up at [Vercel](https://vercel.com) (free tier available)
4. **Firebase Project**: Already set up (studyhub-6d1d9)

## Environment Variables

### Backend (Render)

You'll need to set these environment variables in Render:

1. **MONGO_URI**: Your MongoDB Atlas connection string
   - Format: `mongodb+srv://username:password@cluster.mongodb.net/studyhub?retryWrites=true&w=majority`
   - Get this from MongoDB Atlas → Connect → Connect your application

2. **JWT_SECRET**: A random secret string for JWT token signing
   - Generate a strong random string (e.g., use `openssl rand -base64 32`)

3. **FIREBASE_SERVICE_ACCOUNT**: JSON string of your Firebase service account
   - Go to Firebase Console → Project Settings → Service Accounts
   - Generate new private key
   - Copy the entire JSON and paste it as a single-line string (escape quotes)

4. **ALLOWED_ORIGINS**: Comma-separated list of allowed frontend URLs
   - Example: `https://your-app.vercel.app,https://your-custom-domain.com`
   - Include your Vercel deployment URL

5. **NODE_ENV**: Set to `production`

6. **PORT**: Render will set this automatically (usually 10000)

### Frontend (Vercel)

You'll need to set these environment variables in Vercel:

1. **REACT_APP_API_URL**: Your Render backend URL
   - Format: `https://your-backend-name.onrender.com/api`
   - This will be available after deploying the backend

## Deployment Steps

### Step 1: Deploy Backend to Render

1. **Create a new Web Service**:
   - Go to [Render Dashboard](https://dashboard.render.com)
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the repository: `CAPSTONE-2025/Group_06`

2. **Configure the Service**:
   - **Name**: `studyhub-backend` (or your preferred name)
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node server.js`
   - **Root Directory**: Leave empty (or set to `Group_06` if needed)

3. **Set Environment Variables**:
   - Click "Environment" tab
   - Add all the environment variables listed above
   - **Important**: For `FIREBASE_SERVICE_ACCOUNT`, paste the entire JSON as a single string (you may need to escape quotes or use Render's JSON editor)

4. **Deploy**:
   - Click "Create Web Service"
   - Render will build and deploy your application
   - Wait for deployment to complete (usually 5-10 minutes)
   - Note your service URL (e.g., `https://studyhub-backend.onrender.com`)

### Step 2: Deploy Frontend to Vercel

1. **Import Project**:
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "Add New..." → "Project"
   - Import your GitHub repository: `CAPSTONE-2025/Group_06`

2. **Configure Project**:
   - **Framework Preset**: `Create React App`
   - **Root Directory**: `Group_06` (if your repo structure requires it)
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`

3. **Set Environment Variables**:
   - Go to "Environment Variables"
   - Add `REACT_APP_API_URL` with your Render backend URL
   - Format: `https://your-backend-name.onrender.com/api`

4. **Deploy**:
   - Click "Deploy"
   - Vercel will build and deploy your frontend
   - Wait for deployment to complete
   - Note your frontend URL (e.g., `https://studyhub.vercel.app`)

### Step 3: Update Backend CORS

1. **Update ALLOWED_ORIGINS**:
   - Go back to Render dashboard
   - Edit your web service
   - Update `ALLOWED_ORIGINS` environment variable
   - Add your Vercel frontend URL: `https://your-app.vercel.app`
   - Save and redeploy

### Step 4: Update Frontend Socket.io Connection

1. **Update Socket.io URL**:
   - In `src/components/Discussion.js`, find the socket.io connection
   - Update `io('http://localhost:3001')` to use your Render backend URL
   - Or use environment variable: `process.env.REACT_APP_SOCKET_URL || 'http://localhost:3001'`

## Post-Deployment Checklist

- [ ] Backend is accessible at Render URL
- [ ] Frontend is accessible at Vercel URL
- [ ] API calls from frontend work (check browser console)
- [ ] Socket.io connections work (check for WebSocket errors)
- [ ] File uploads work (check uploads directory)
- [ ] MongoDB connection is working (check Render logs)
- [ ] Firebase authentication works
- [ ] CORS is properly configured

## Troubleshooting

### Backend Issues

1. **Build Fails**:
   - Check Render build logs
   - Ensure all dependencies are in `package.json`
   - Verify Node.js version compatibility

2. **MongoDB Connection Fails**:
   - Verify `MONGO_URI` is correct
   - Check MongoDB Atlas IP whitelist (add `0.0.0.0/0` for Render)
   - Verify database user credentials

3. **Socket.io Not Working**:
   - Check `ALLOWED_ORIGINS` includes your frontend URL
   - Verify CORS configuration in `server.js`
   - Check Render logs for connection errors

### Frontend Issues

1. **API Calls Fail**:
   - Verify `REACT_APP_API_URL` is set correctly
   - Check CORS configuration on backend
   - Verify backend URL is accessible

2. **Build Fails**:
   - Check Vercel build logs
   - Verify all environment variables are set
   - Check for TypeScript/ESLint errors

## Custom Domain (Optional)

### Backend (Render)
- Go to Render dashboard → Your service → Settings
- Add custom domain
- Update DNS records as instructed

### Frontend (Vercel)
- Go to Vercel dashboard → Your project → Settings → Domains
- Add custom domain
- Update DNS records as instructed
- Update `ALLOWED_ORIGINS` in Render to include custom domain

## Monitoring

- **Render**: Check logs in the Render dashboard
- **Vercel**: Check logs in the Vercel dashboard
- **MongoDB Atlas**: Monitor database usage and performance

## Cost

- **Render Free Tier**: 
  - Web services spin down after 15 minutes of inactivity
  - Consider upgrading for always-on service
- **Vercel Free Tier**: 
  - Unlimited deployments
  - 100GB bandwidth/month
- **MongoDB Atlas Free Tier**: 
  - 512MB storage
  - Shared cluster

## Support

For issues or questions:
- Check Render documentation: https://render.com/docs
- Check Vercel documentation: https://vercel.com/docs
- Check MongoDB Atlas documentation: https://docs.atlas.mongodb.com

