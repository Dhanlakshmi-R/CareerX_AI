import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  analyzeSkillGap,
  deleteSkillGapAnalysis,
  getProgress,
  getRoadmap,
  getSkillGapAnalysis,
  listRoleOptions,
  listSkillGapHistory,
  updateProgress,
} from '../controllers/skillGapController.js';

const router = express.Router();

router.use(protect);

router.post('/analyze', analyzeSkillGap);
router.get('/roles', listRoleOptions);
router.get('/history', listSkillGapHistory);
router.get('/:analysisId', getSkillGapAnalysis);
router.delete('/:analysisId', deleteSkillGapAnalysis);
router.get('/:analysisId/roadmap', getRoadmap);
router.get('/:analysisId/progress', getProgress);
router.put('/:analysisId/progress', updateProgress);

export default router;
