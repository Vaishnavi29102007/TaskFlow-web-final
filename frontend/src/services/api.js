import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const getStoredToken = () =>
  localStorage.getItem('taskflow_token') || sessionStorage.getItem('taskflow_token');

export const setStoredToken = (token, remember = true) => {
  localStorage.removeItem('taskflow_token');
  sessionStorage.removeItem('taskflow_token');
  if (token) {
    if (remember) {
      localStorage.setItem('taskflow_token', token);
    } else {
      sessionStorage.setItem('taskflow_token', token);
    }
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem('taskflow_token');
  sessionStorage.removeItem('taskflow_token');
};

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please check your connection.'
        : 'Unable to connect to TaskFlow server. Please verify the backend is running.');
    return Promise.reject({
      ...error,
      friendlyMessage: message,
      status: error.response?.status,
    });
  }
);

export default api;
