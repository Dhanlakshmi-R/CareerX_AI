import axios from 'axios';
import { resolveApiBaseUrl } from './apiUrl';

const api = axios.create({
  // In development the API runs on its own port. A production build always
  // talks to the deployed API even if VITE_API_URL is missing or stale.
  baseURL: resolveApiBaseUrl({
    configured: import.meta.env.VITE_API_URL,
    production: import.meta.env.PROD,
  }),
  withCredentials: true,
  // Render free instances can take a while to wake up. A finite timeout stops
  // the login form from loading forever and surfaces a useful message instead.
  timeout: 60000,
});

const describeNetworkFailure = (error) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'You appear to be offline. Check your internet connection and try again.';
  }
  if (error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '')) {
    return 'The CareerX AI server took too long to respond. It may be waking up after a period of inactivity — please try again in a few seconds.';
  }
  return 'Network error: the CareerX AI server could not be reached. It may be waking up after a period of inactivity, or the request was blocked. Please wait a few seconds and try again.';
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    let message = data?.message || data?.errors?.[0]?.message || data?.errors?.[0]?.msg;

    if (!message) {
      message = error.response ? error.message || 'Something went wrong' : describeNetworkFailure(error);
    }
    error.message = message;
    error.isNetworkError = !error.response;

    // A 401 from a protected resource means the session expired or was revoked.
    // Auth endpoints are excluded because they report credential failures, not
    // session expiry, and /auth/me already reconciles the user state itself.
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.startsWith('/auth/')) {
      window.dispatchEvent(new Event('careerx:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export default api;
