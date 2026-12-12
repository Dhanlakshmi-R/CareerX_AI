// CORS configuration for the split deployment (Vercel frontend + Render API).
//
// Origins are compared as normalised "scheme://host[:port]" values. This makes
// the allowlist resilient to the mistakes that are easy to make in a hosting
// dashboard: a trailing slash (https://app.vercel.app/), surrounding
// whitespace, an upper-case host, or a pasted full URL with a path.

const LOCAL_DEVELOPMENT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

// Known deployments of this project. They are used only when CLIENT_ORIGIN (and
// its aliases) are completely unset, so a missing environment variable cannot
// lock every browser origin out of the API. That failure mode is invisible on
// the server and reaches the client as a generic "Network Error" on login.
const DEFAULT_PRODUCTION_ORIGINS = [
  'https://career-x-ai-psi.vercel.app',
  'https://careerx-ai-qhpj.vercel.app',
  'https://careerx-ai-delta.vercel.app',
  'https://careerx-ai.vercel.app',
  'https://careerxai.vercel.app',
  'https://careerx-ai-p9iw.onrender.com',
];

/**
 * Normalise a single origin value.
 * Returns '' for values that cannot be parsed as an origin.
 */
export const normalizeOrigin = (value = '') => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  try {
    // Accept values pasted without a scheme (for example app.vercel.app).
    const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
    const { protocol, host } = new URL(withProtocol);
    if (!host) return '';
    return `${protocol.toLowerCase()}//${host.toLowerCase()}`;
  } catch {
    return '';
  }
};

const toOriginList = (...values) =>
  values
    .flatMap((value) => String(value ?? '').split(','))
    .map(normalizeOrigin)
    .filter(Boolean);

/**
 * Build the allowlist from environment variables.
 *
 * CLIENT_ORIGIN is the documented variable. CLIENT_URL / FRONTEND_ORIGIN and
 * CORS_EXTRA_ORIGINS are accepted so an existing deployment is not broken by
 * a slightly different variable name. All of them accept a comma-separated
 * list. Local development origins are always allowed outside production.
 */
export const getAllowedOrigins = (env = process.env) => {
  const origins = toOriginList(
    env.CLIENT_ORIGIN,
    env.CLIENT_URL,
    env.FRONTEND_ORIGIN,
    env.CORS_EXTRA_ORIGINS
  );

  if (!origins.length && env.NODE_ENV === 'production') {
    origins.push(...DEFAULT_PRODUCTION_ORIGINS);
  }

  if (env.NODE_ENV !== 'production') {
    origins.push(...LOCAL_DEVELOPMENT_ORIGINS);
  }

  return [...new Set(origins)];
};

/**
 * Optional regular-expression allowlist, for example to accept rotating Vercel
 * preview domains:
 *   CORS_ALLOWED_ORIGIN_PATTERNS=^https://careerx-ai-[a-z0-9-]+\.vercel\.app$
 * Disabled unless set, and invalid patterns are ignored with a warning.
 */
const getOriginPatterns = (env = process.env) => {
  const raw = String(env.CORS_ALLOWED_ORIGIN_PATTERNS ?? '');
  if (!raw.trim()) return [];

  const patterns = [];
  raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .forEach((value) => {
      try {
        patterns.push(new RegExp(value, 'i'));
      } catch {
        console.warn(`Ignoring invalid CORS_ALLOWED_ORIGIN_PATTERNS entry: ${value}`);
      }
    });
  return patterns;
};

export const buildCorsOptions = (env = process.env) => {
  const allowedOrigins = getAllowedOrigins(env);
  const allowedPatterns = getOriginPatterns(env);

  return {
    origin(origin, callback) {
      // Requests without an Origin header (health checks, curl, server-to-server)
      // are not browser cross-origin requests and must keep working.
      if (!origin) return callback(null, true);

      const normalized = normalizeOrigin(origin);
      const matchesList = normalized && allowedOrigins.includes(normalized);
      const matchesPattern = normalized && allowedPatterns.some((pattern) => pattern.test(normalized));

      if (matchesList || matchesPattern) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    // Answer preflights directly; the browser then sends the real request.
    optionsSuccessStatus: 204,
    maxAge: 86400,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
};

export const describeAllowedOrigins = (env = process.env) => getAllowedOrigins(env);
