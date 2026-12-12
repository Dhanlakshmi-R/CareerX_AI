// Resolves the API base URL for both local development and the deployed app.
//
// VITE_API_URL is baked into the bundle at build time. If it is missing, blank,
// relative, or still pointing at localhost in a production build, the deployed
// site would send login requests to the user's own machine and the browser
// reports a generic "Network Error". Production therefore falls back to the
// real Render API, which is also the URL the deployment is documented to use.

export const PRODUCTION_API_URL = 'https://careerx-ai-p9iw.onrender.com/api';
export const DEVELOPMENT_API_URL = 'http://localhost:5000/api';

export const normalizeApiBase = (value) => {
  const trimmed = String(value ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;
  return /\/api$/i.test(trimmed) ? trimmed : `${trimmed}/api`;
};

const isLocalHostUrl = (value) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(value);

export const resolveApiBaseUrl = ({ configured, production }) => {
  const normalized = normalizeApiBase(configured);

  if (production) {
    const usable = /^https?:\/\//i.test(normalized) && !isLocalHostUrl(normalized);
    return usable ? normalized : PRODUCTION_API_URL;
  }

  return normalized || DEVELOPMENT_API_URL;
};
