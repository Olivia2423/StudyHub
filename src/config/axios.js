import axios from 'axios';
import { auth } from './firebase';

const instance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api'
});

// Add a request interceptor to add the Firebase auth token
instance.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        config.headers['Authorization'] = `Bearer ${token}`;
        console.log('📤 API Request:', config.method?.toUpperCase(), config.url);
      } catch (error) {
        console.error('Error getting Firebase token:', error);
      }
    } else {
      console.warn('⚠️ No user found, request may fail');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to log errors
instance.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    });
    return Promise.reject(error);
  }
);

export default instance;