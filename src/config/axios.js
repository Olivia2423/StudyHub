import axios from 'axios';

const instance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api'
});

// Add a request interceptor to add the auth token
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.debug('[HTTP][REQ]', config.method?.toUpperCase(), config.url, {
        params: config.params,
        data: config.data
      });
    }
    return config;
  },
  (error) => {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.error('[HTTP][REQ][ERR]', error);
    }
    return Promise.reject(error);
  }
);

// Response interceptor for logging
instance.interceptors.response.use(
  (response) => {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.debug('[HTTP][RES]', response.config.method?.toUpperCase(), response.config.url, {
        status: response.status,
        data: response.data
      });
    }
    return response;
  },
  (error) => {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      if (error.response) {
        console.error('[HTTP][RES][ERR]', error.config?.method?.toUpperCase(), error.config?.url, {
          status: error.response.status,
          data: error.response.data
        });
      } else {
        console.error('[HTTP][RES][ERR]', error.message);
      }
    }
    return Promise.reject(error);
  }
);

export default instance;