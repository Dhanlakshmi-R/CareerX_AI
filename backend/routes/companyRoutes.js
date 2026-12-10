import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  addCompany,
  deleteCompany,
  getCompanies,
  getCompany,
  getIndustries,
  searchCompanies,
} from '../controllers/companyController.js';

const router = express.Router();

router.use(protect);

router.get('/', getCompanies);
router.get('/search', searchCompanies);
router.get('/industries', getIndustries);
router.post('/', addCompany);
router.get('/:companyId', getCompany);
router.delete('/:companyId', deleteCompany);

export default router;
