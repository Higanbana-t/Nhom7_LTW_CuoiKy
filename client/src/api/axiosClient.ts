import axios, { type AxiosError } from 'axios';

export const TOKEN_STORAGE_KEY = 'cinema_token';
export const AUTH_UNAUTHORIZED_EVENT = 'cinema:unauthorized';

interface ApiErrorBody {
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface NormalizedApiError extends Error {
  status?: number;
  errors?: Array<{ field: string; message: string }>;
  response?: AxiosError<ApiErrorBody>['response'];
}

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const isCredentialEndpoint = /\/auth\/(login|register)(\?|$)/.test(requestUrl);

    if (status === 401 && !isCredentialEndpoint) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (hadToken) {
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      }
    }

    const isTimeout =
      error.code === 'ECONNABORTED' || /timeout/i.test(error.message);
    const isNetworkError =
      !error.response && (/network error/i.test(error.message) || !error.message);

    let message = error.response?.data?.message;
    if (!message) {
      if (isTimeout) {
        message = 'Kết nối quá thời gian chờ, vui lòng thử lại.';
      } else if (isNetworkError) {
        message = 'Không thể kết nối máy chủ, vui lòng kiểm tra lại kết nối.';
      } else {
        message = error.message || 'Đã xảy ra lỗi kết nối đến máy chủ';
      }
    }

    const normalizedError: NormalizedApiError = new Error(message);
    normalizedError.status = status;
    normalizedError.errors = error.response?.data?.errors;
    normalizedError.response = error.response;

    return Promise.reject(normalizedError);
  }
);

export default axiosClient;
