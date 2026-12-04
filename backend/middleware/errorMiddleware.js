export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Server error';
  let details;

  if (err.name === 'MulterError') {
    statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Resume file must be 5 MB or smaller.'
        : 'Invalid file upload.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  } else if (err.name === 'ValidationError') {
    statusCode = 422;
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    message = messages[0] || 'Validation failed';
    details = Object.entries(err.errors || {}).map(([field, item]) => ({
      field,
      message: item.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An account with this ${field} already exists`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired session';
  } else if (err.message === 'Not allowed by CORS') {
    statusCode = 403;
    message = 'Origin is not allowed to access this API';
  }

  const isServerError = statusCode >= 500;
  if (isServerError && process.env.NODE_ENV === 'production') {
    message = 'Server error';
  }

  const payload = { message };
  if (details) payload.errors = details;
  if (err.details) payload.details = err.details;
  if (!process.env.NODE_ENV || process.env.NODE_ENV !== 'production') {
    if (isServerError) payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
};

export const notFound = (req, res, next) => {
  res.status(404);
  return next(new Error(`Not found - ${req.originalUrl}`));
};
