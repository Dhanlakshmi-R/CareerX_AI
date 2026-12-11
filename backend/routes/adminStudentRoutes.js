import { Router } from 'express';
import { protectAdmin } from '../middleware/adminAuthMiddleware.js';
import {
  getStudents,
  getStudentStats,
  getStudentDetail,
  updateStudentStatus,
  deleteStudent,
} from '../controllers/adminStudentController.js';

const router = Router();

router.use(protectAdmin);

router.get('/', getStudents);
router.get('/stats', getStudentStats);
router.get('/:studentId', getStudentDetail);
router.patch('/:studentId/status', updateStudentStatus);
router.delete('/:studentId', deleteStudent);

export default router;
