import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { protect } from '../middleware/authMiddleware.js';
import AppError from '../utils/AppError.js';
import { LIMITS } from '../config/scoring.js';
import {
  uploadResume,
  analyzeUploadedResume,
  reanalyzeResume,
  getMyResume,
  getHistory,
  getResumeById,
  deleteResume,
  updateChecklistTask,
  compareResumes,
} from '../controllers/resumeController.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.maxFileSizeBytes, files: 1 },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || '').toLowerCase();
    if (!['.pdf', '.docx'].includes(extension)) {
      return callback(new AppError('Only PDF and DOCX files are supported.', 400));
    }
    return callback(null, true);
  },
});

router.use(protect);

router.post('/upload', upload.single('resume'), uploadResume);
router.post('/analyze/:resumeId', analyzeUploadedResume);
router.put('/:resumeId/reanalyze', reanalyzeResume);
router.get('/me', getMyResume);
router.get('/history', getHistory);
router.get('/compare/:baseId/:targetId', compareResumes);
router.patch('/:resumeId/checklist/:taskId', updateChecklistTask);
router.get('/:resumeId', getResumeById);
router.delete('/:resumeId', deleteResume);

export default router;
