export const AUTH_COOKIE_NAME = 'token';
export const ADMIN_AUTH_COOKIE_NAME = 'admin_token';

const isProduction = () => process.env.NODE_ENV === 'production';

// The deployed frontend (Vercel) and API (Render) are on different sites, so a
// session cookie only survives the round trip when it is Secure + SameSite=None.
// Honouring a stale COOKIE_SAME_SITE=lax copied from .env.example would make
// login succeed and every follow-up request unauthenticated, so production is
// pinned to the cross-site-compatible values. Local development keeps the
// relaxed, HTTP-friendly settings.
const getSameSite = () => {
  if (isProduction()) return 'none';
  return process.env.COOKIE_SAME_SITE || 'lax';
};

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: getSameSite(),
  maxAge: Number(process.env.COOKIE_MAX_AGE_MS) || 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

export const getClearAuthCookieOptions = () => {
  const { maxAge, ...options } = getAuthCookieOptions();
  return options;
};

export const getAdminAuthCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: getSameSite(),
  maxAge: Number(process.env.COOKIE_MAX_AGE_MS) || 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

export const getClearAdminAuthCookieOptions = () => {
  const { maxAge, ...options } = getAdminAuthCookieOptions();
  return options;
};

export const getTokenExpiry = () => process.env.JWT_EXPIRES_IN || '7d';
