import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getStudentAnnouncement,
  getStudentAnnouncements,
} from '../controllers/announcementController.js';

const router = Router();

// Only published, active and non-expired announcements are returned.
router.use(protect);

router.get('/', getStudentAnnouncements);
router.get('/:announcementId', getStudentAnnouncement);

export default router;
