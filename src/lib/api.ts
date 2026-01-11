// src/lib/api.ts
import axios, { AxiosError } from 'axios';

// Re-export AxiosError for use throughout the app
export type { AxiosError };

// Type for API error responses from our backend
export interface ApiErrorResponse {
  error: string;
  details?: string;
}

/**
 * Extracts a user-friendly error message from an API error
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiErrorResponse | undefined;
    return data?.error || data?.details || fallback;
  }
  return fallback;
}

// Utility to read a cookie value by name
function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

// Create an axios instance with secure defaults
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true, // Always send cookies
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add CSRF token from cookie to header for state-changing requests
api.interceptors.request.use(
  (config) => {
    // Only attach CSRF token for mutating requests
    const method = config.method?.toUpperCase();
    if (method && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const csrfToken = getCookie('XSRF-TOKEN');
      if (csrfToken) {
        config.headers['X-CSRF-Token'] = csrfToken;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Token refresh state management.
 * Prevents multiple concurrent refresh attempts and queues retries.
 */
let isRefreshing = false;
let refreshSubscribers: Array<(success: boolean) => void> = [];

function subscribeToRefresh(callback: (success: boolean) => void) {
  refreshSubscribers.push(callback);
}

function notifySubscribers(success: boolean) {
  refreshSubscribers.forEach(callback => callback(success));
  refreshSubscribers = [];
}

/**
 * Attempts to refresh the access token using the refresh token cookie.
 * Returns true if refresh succeeded, false otherwise.
 */
async function refreshAccessToken(): Promise<boolean> {
  try {
    // The refresh endpoint requires CSRF token
    const csrfToken = getCookie('XSRF-TOKEN');
    await axios.post(
      `${import.meta.env.VITE_API_BASE_URL}/api/auth/refresh`,
      {},
      {
        withCredentials: true,
        headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
      }
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Response interceptor to handle 401 errors by attempting token refresh.
 * If refresh succeeds, the original request is retried automatically.
 * If refresh fails, the user is redirected to login.
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401 errors, and don't retry if already retried or if it's the refresh endpoint
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      originalRequest._retry = true;

      if (isRefreshing) {
        // Another request is already refreshing - wait for it
        return new Promise((resolve, reject) => {
          subscribeToRefresh((success) => {
            if (success) {
              resolve(api(originalRequest));
            } else {
              reject(error);
            }
          });
        });
      }

      isRefreshing = true;

      const refreshSuccess = await refreshAccessToken();
      isRefreshing = false;
      notifySubscribers(refreshSuccess);

      if (refreshSuccess) {
        // Retry the original request with new token
        return api(originalRequest);
      } else {
        // Refresh failed - redirect to login
        // Clear any stale auth state and redirect
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
