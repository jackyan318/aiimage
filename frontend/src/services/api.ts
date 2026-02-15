import axios from 'axios';
import { useUserStore } from '@/store/userStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = useUserStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      useUserStore.getState().logout();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; nickname?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// Generation API
export const generationApi = {
  generateAvatar: (data: { prompt: string; style?: string; negativePrompt?: string }) =>
    api.post('/generate/avatar', data),
  generateMeme: (data: { prompt?: string; templateId?: string; text?: string; style?: string }) =>
    api.post('/generate/meme', data),
  getHistory: (params?: { page?: number; limit?: number; type?: string }) =>
    api.get('/generate/history', { params }),
  getById: (id: string) => api.get(`/generate/${id}`),
  delete: (id: string) => api.delete(`/generate/${id}`),
};

// Template API
export const templateApi = {
  getAll: (params?: { category?: string }) =>
    api.get('/templates', { params }),
  getByCategory: (category: string) =>
    api.get(`/templates/category/${category}`),
  getById: (id: string) => api.get(`/templates/${id}`),
};

// Style API
export const styleApi = {
  getAll: () => api.get('/styles'),
  getById: (id: string) => api.get(`/styles/${id}`),
};

// Payment API
export const paymentApi = {
  getPlans: () => api.get('/payment/plans'),
  createPayment: (data: { planType: string }) =>
    api.post('/payment/create', data),
  getOrders: (params?: { page?: number; limit?: number }) =>
    api.get('/payment/orders', { params }),
  getOrderByNo: (orderNo: string) =>
    api.get(`/payment/order/${orderNo}`),
};

// User API
export const userApi = {
  getProfile: () => api.get('/user/profile'),
  updateProfile: (data: { nickname?: string; avatarUrl?: string }) =>
    api.put('/user/profile', data),
  getQuota: () => api.get('/user/quota'),
};

export default api;
