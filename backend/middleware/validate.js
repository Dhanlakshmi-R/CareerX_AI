import { validationResult } from 'express-validator';

/**
 * Converts express-validator errors into a safe response.
 * Field values are intentionally excluded so passwords are never echoed back.
 */
export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((error) => ({
    field: error.path,
    message: error.msg,
  }));

  return res.status(422).json({
    message: errors[0]?.message || 'Validation failed',
    errors,
  });
};
