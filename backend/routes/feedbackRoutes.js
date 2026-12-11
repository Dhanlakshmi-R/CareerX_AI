import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createFeedback, getMyFeedback } from '../controllers/feedbackController.js';

const router = Router();

// Students manage their own feedback only; the owner is taken from the session.
router.use(protect);

router.get('/mine', getMyFeedback);
router.post('/', createFeedback);

export default router;
