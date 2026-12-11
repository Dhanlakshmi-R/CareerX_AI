/**
 * Rejects MongoDB operator objects (for example `{ $ne: null }`) and dotted
 * keys from client-controlled request data.
 *
 * Mongoose's global `sanitizeFilter` cannot be enabled here because several
 * internal queries legitimately use `$in`; validating the request boundary is
 * both safer and more predictable.
 */
const UNSAFE_KEY = /\$|\./;

const hasUnsafeInput = (value, depth = 0, seen = new WeakSet()) => {
  if (!value || typeof value !== 'object' || depth > 12) return false;
  if (seen.has(value)) return false;
  seen.add(value);

  if (Array.isArray(value)) {
    return value.some((entry) => hasUnsafeInput(entry, depth + 1, seen));
  }

  return Object.keys(value).some(
    (key) => UNSAFE_KEY.test(key) || hasUnsafeInput(value[key], depth + 1, seen)
  );
};

export const rejectUnsafeInput = (req, res, next) => {
  if (hasUnsafeInput(req.body) || hasUnsafeInput(req.query) || hasUnsafeInput(req.params)) {
    return res.status(400).json({ success: false, message: 'Invalid request payload' });
  }
  return next();
};
