import { Router } from 'express';
import { protectAdmin } from '../middleware/adminAuthMiddleware.js';
import {
  getAdminFeedback,
  getFeedbackStats,
  reviewFeedback,
} from '../controllers/adminFeedbackController.js';

const router = Router();

router.use(protectAdmin);

router.get('/', getAdminFeedback);
router.get('/stats', getFeedbackStats);
router.patch('/:feedbackId/review', reviewFeedback);

export default router;
