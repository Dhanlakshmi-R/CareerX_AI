import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  analyzeJobDescription,
  analyzeMatch,
  compareMatches,
  deleteJob,
  deleteMatch,
  getJob,
  getMatch,
  getSkillGapContext,
  listJobs,
  listMatches,
  saveJobDescription,
  saveMatch,
} from '../controllers/jobController.js';

const router = express.Router();

router.use(protect);

router.post('/analyze', analyzeJobDescription);
router.post('/save', saveJobDescription);
router.get('/', listJobs);
router.get('/matches/history', listMatches);
router.post('/matches/compare', compareMatches);
router.post('/matches/analyze', analyzeMatch);
router.post('/matches/save', saveMatch);
router.get('/matches/:id', getMatch);
router.get('/matches/:id/skill-gap-context', getSkillGapContext);
router.delete('/matches/:id', deleteMatch);
router.get('/:id', getJob);
router.delete('/:id', deleteJob);

export default router;
