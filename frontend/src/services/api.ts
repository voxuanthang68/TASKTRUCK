import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor: Attach Token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Handle Errors & Refresh Token (simplified)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Auto logout on 401 if it's not a login request
    if (error.response?.status === 401 && originalRequest.url !== '/auth/login') {
      // Typically we would call refresh-token here, but for simplicity we'll just logout
      // useAuthStore.getState().logout();
      // window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

export default api;
