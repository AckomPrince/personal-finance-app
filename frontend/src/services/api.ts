import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { username: email, password }),
  
  register: (userData: {
    email: string;
    password: string;
    full_name: string;
    referral_code?: string;
  }) => api.post('/auth/register', userData),
  
  getCurrentUser: () => api.get('/auth/me'),
};

// Financial API
export const financialAPI = {
  createLinkToken: () => api.post('/financial/link-token'),
  
  connectAccount: (data: {
    public_token: string;
    institution_id: string;
    institution_name: string;
  }) => api.post('/financial/accounts/connect', data),
  
  getAccounts: () => api.get('/financial/accounts'),
  
  getTransactions: (params?: {
    account_id?: number;
    start_date?: string;
    end_date?: string;
  }) => api.get('/financial/transactions', { params }),
  
  syncAccount: (accountId: number) =>
    api.post(`/financial/accounts/${accountId}/sync`),
};

// Referral API
export const referralAPI = {
  getStats: () => api.get('/referral/stats'),
  
  getHistory: () => api.get('/referral/history'),
  
  processReward: (rewardId: number) =>
    api.post(`/referral/process-reward/${rewardId}`),
  
  getShareLink: () => api.get('/referral/share-link'),
};

export default api;
