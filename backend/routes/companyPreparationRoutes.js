import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createPreparation,
  deletePreparation,
  getPreparation,
  listPreparations,
  updatePreparationProgress,
} from '../controllers/companyPreparationController.js';

const router = express.Router();

router.use(protect);

router.post('/', createPreparation);
router.get('/', listPreparations);
router.get('/:preparationId', getPreparation);
router.patch('/:preparationId/progress', updatePreparationProgress);
router.delete('/:preparationId', deletePreparation);

export default router;
