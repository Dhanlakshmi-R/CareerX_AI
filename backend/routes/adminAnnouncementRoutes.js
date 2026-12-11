import { Router } from 'express';
import { protectAdmin } from '../middleware/adminAuthMiddleware.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  getAllAnnouncements,
  getAnnouncementById,
  updateAnnouncement,
  updateAnnouncementStatus,
} from '../controllers/announcementController.js';

const router = Router();

router.use(protectAdmin);

router.get('/', getAllAnnouncements);
router.post('/', createAnnouncement);
router.get('/:announcementId', getAnnouncementById);
router.put('/:announcementId', updateAnnouncement);
router.patch('/:announcementId/status', updateAnnouncementStatus);
router.delete('/:announcementId', deleteAnnouncement);

export default router;
