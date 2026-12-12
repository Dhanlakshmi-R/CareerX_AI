import axios from 'axios';

// VITE_API_URL is a build-time value, so a stray newline or a missing /api
// suffix in a hosting dashboard ends up baked into the bundle. Normalising it
// here keeps the app pointed at the right endpoints either way.
const normalizeApiBase = (value) => {
  if (!value) return '';
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;
  return /\/api$/.test(trimmed) ? trimmed : `${trimmed}/api`;
};

const api = axios.create({
  // In development the API runs on its own port. A production build talks to
  // the same origin that served the app unless VITE_API_URL says otherwise.
  baseURL:
    normalizeApiBase(import.meta.env.VITE_API_URL) ||
    (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api'),
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.errors?.[0]?.message ||
      error.response?.data?.errors?.[0]?.msg ||
      error.message ||
      'Something went wrong';
    error.message = message;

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