import axios from 'axios';
import { normalizeApiError } from '../lib/errors';

export const AUTH_STORAGE_KEY = 'eventhive.auth';

export function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token) return null;
    const payload = JSON.parse(atob(parsed.token.split('.')[1]));
    if (payload?.exp && Date.now() >= payload.exp * 1000) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const auth = readStoredAuth();
  if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error?.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');
    if (error?.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      window.dispatchEvent(new Event('eventhive:unauthorized'));
    }
    return Promise.reject(normalizeApiError(error));
  }
);
