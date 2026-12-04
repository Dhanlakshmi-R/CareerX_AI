import { Router } from 'express';
import { body } from 'express-validator';
import { protect } from '../middleware/authMiddleware.js';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const profileUpdateValidators = [
  body('fullName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[+]?[\d\s()-]{7,20}$/)
    .withMessage('Please provide a valid phone number'),
  body('college').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('College name is too long'),
  body('degree').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Degree is too long'),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Department is too long'),
  body('graduationYear')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\d{4}$/)
    .withMessage('Graduation year must be a four-digit year'),
  body('cgpa')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 10 })
    .withMessage('CGPA must be between 0 and 10'),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Location is too long'),
  body('profileImageUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Profile image must be a valid URL'),
  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('targetCompanies').optional().isArray().withMessage('Target companies must be an array'),
  body('interests').optional().isArray().withMessage('Interests must be an array'),
  body('skills.*').optional().isString().trim().isLength({ max: 60 }).withMessage('Each skill must be text'),
  body('targetCompanies.*')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Each company name must be text'),
  body('interests.*').optional().isString().trim().isLength({ max: 80 }).withMessage('Each interest must be text'),
];

router.use(protect);

// Primary API contract.
router.get('/me', getProfile);
router.put('/me', profileUpdateValidators, validate, updateProfile);

// Backwards-compatible aliases used by the Phase 1 frontend.
router.get('/', getProfile);
router.put('/', profileUpdateValidators, validate, updateProfile);

export default router;
