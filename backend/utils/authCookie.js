export const AUTH_COOKIE_NAME = 'token';
export const ADMIN_AUTH_COOKIE_NAME = 'admin_token';

const isProduction = () => process.env.NODE_ENV === 'production';

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: process.env.COOKIE_SAME_SITE || (isProduction() ? 'none' : 'lax'),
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
  sameSite: process.env.COOKIE_SAME_SITE || (isProduction() ? 'none' : 'lax'),
  maxAge: Number(process.env.COOKIE_MAX_AGE_MS) || 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

export const getClearAdminAuthCookieOptions = () => {
  const { maxAge, ...options } = getAdminAuthCookieOptions();
  return options;
};

export const getTokenExpiry = () => process.env.JWT_EXPIRES_IN || '7d';
