import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const AUTH_TOKEN_STORAGE_KEY = 'silaba_auth_token';
export const AUTH_USER_STORAGE_KEY = 'silaba_auth_user';
export const AUTH_UNAUTHORIZED_EVENT = 'silaba:unauthorized';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStoredAuth(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
  } catch {
    // Abaikan jika storage tidak dapat diakses.
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const isLoginRequest =
      requestUrl === '/login' || requestUrl.endsWith('/login');

    // Pada /login, status 401 menandakan kredensial salah, bukan sesi habis.
    if (status === 401 && !isLoginRequest) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));

      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  },
);

export default api;
