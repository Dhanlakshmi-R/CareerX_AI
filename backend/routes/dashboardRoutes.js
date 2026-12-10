import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getCareerRecommendations,
  getDashboard,
  getDashboardOverview,
  getDashboardSnapshot,
  getInterviewProgress,
  getJobProgress,
  getResumeProgress,
  getSkillProgress,
} from '../controllers/dashboardController.js';

const router = Router();

router.use(protect);

// Legacy endpoint retained for existing clients.
router.get('/', getDashboard);

// Module 6: Career Dashboard & Progress Tracking.
router.get('/snapshot', getDashboardSnapshot);
router.get('/overview', getDashboardOverview);
router.get('/resume-progress', getResumeProgress);
router.get('/job-progress', getJobProgress);
router.get('/skill-progress', getSkillProgress);
router.get('/interview-progress', getInterviewProgress);
router.get('/recommendations', getCareerRecommendations);

export default router;
