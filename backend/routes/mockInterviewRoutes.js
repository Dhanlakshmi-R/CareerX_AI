import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  completeMockInterview,
  createMockInterview,
  deleteMockInterview,
  getMockInterview,
  listMockInterviews,
  submitAnswer,
} from '../controllers/mockInterviewController.js';

const router = express.Router();

router.use(protect);

router.post('/', createMockInterview);
router.get('/', listMockInterviews);
router.get('/:interviewId', getMockInterview);
router.post('/:interviewId/answers', submitAnswer);
router.post('/:interviewId/complete', completeMockInterview);
router.delete('/:interviewId', deleteMockInterview);

export default router;
