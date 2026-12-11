import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { adminLogin, adminMe, adminLogout } from '../controllers/adminAuthController.js';
import { protectAdmin } from '../middleware/adminAuthMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Brute-force protection for admin credential endpoints
const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many admin login attempts. Please wait a few minutes and try again.' }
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

router.post(
  '/login',
  adminAuthLimiter,
  [
    emailValidator,
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  validate,
  adminLogin
);

router.get('/me', protectAdmin, adminMe);
router.post('/logout', protectAdmin, adminLogout);

export default router;