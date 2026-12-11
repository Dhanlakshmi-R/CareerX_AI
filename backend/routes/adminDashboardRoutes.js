import { Router } from 'express';
import { protectAdmin } from '../middleware/adminAuthMiddleware.js';
import {
  getDashboardStats,
  getAllCompanies,
  getCompanyById,
  addCompany,
  updateCompany,
  deactivateCompany,
  deleteCompany,
  getCompanyQuestions,
  addCompanyQuestion,
  updateCompanyQuestion,
  deleteCompanyQuestion,
  importCompanyQuestions,
} from '../controllers/adminDashboardController.js';

const router = Router();

// All routes require admin authentication
router.use(protectAdmin);

// Dashboard overview
router.get('/stats', getDashboardStats);

// Company management
router.get('/companies', getAllCompanies);
router.post('/companies', addCompany);
router.get('/companies/:companyId', getCompanyById);
router.put('/companies/:companyId', updateCompany);
router.patch('/companies/:companyId/deactivate', deactivateCompany);
router.delete('/companies/:companyId', deleteCompany);

// Interview question bank (individually managed records linked to a company)
router.get('/companies/:companyId/questions', getCompanyQuestions);
router.post('/companies/:companyId/questions', addCompanyQuestion);
router.post('/companies/:companyId/questions/import', importCompanyQuestions);
router.put('/companies/:companyId/questions/:questionId', updateCompanyQuestion);
router.delete('/companies/:companyId/questions/:questionId', deleteCompanyQuestion);

export default router;