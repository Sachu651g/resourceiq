import axios from 'axios';
import { auth } from '../config/firebase';
import { store } from '../store';
import { showToast } from '../store/slices/uiSlice';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  timeout: 30000,
});

// Attach Firebase JWT to every request
api.interceptors.request.use(async config => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global error handler — dispatch toast on any non-2xx
api.interceptors.response.use(
  response => response,
  error => {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      'An unexpected error occurred';

    store.dispatch(showToast({ type: 'error', message }));
    return Promise.reject(error);
  }
);

export default api;
