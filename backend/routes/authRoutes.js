import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { register, login, logout, me } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Brute-force protection for credential endpoints. Disabled in tests so the
// suite can exercise repeated login attempts without hitting the window.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
});

const emailValidator = body('email')
  .trim()
  .isLength({ max: 254 })
  .withMessage('Email is too long')
  .isEmail()
  .withMessage('Please provide a valid email address');

const passwordValidator = body('password')
  .isString()
  .withMessage('Password is required')
  .isLength({ min: 6, max: 128 })
  .withMessage('Password must be between 6 and 128 characters');

const optionalProfileValidators = [
  body('college').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('College name is too long'),
  body('degree').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Degree is too long'),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Department is too long'),
  body('graduationYear')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\d{4}$/)
    .withMessage('Graduation year must be a four-digit year'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[+]?[\d\s()-]{7,20}$/)
    .withMessage('Please provide a valid phone number'),
  body('cgpa')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 10 })
    .withMessage('CGPA must be between 0 and 10'),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Location is too long'),
];

router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Full name must be between 2 and 80 characters'),
    emailValidator,
    passwordValidator,
    ...optionalProfileValidators,
  ],
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    emailValidator,
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post('/logout', logout);
router.get('/me', protect, me);

export default router;
