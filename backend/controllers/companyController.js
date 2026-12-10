import mongoose from 'mongoose';
import Company from '../models/Company.js';
import {
  createCompany,
  getCompanyByKey,
  listCompanies,
  listIndustries,
  normalizeCompanyPayload,
  toCompanyDetail,
  validateCompanyPayload,
} from '../services/companyService.js';

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const validationError = (res, message, status = 400) => res.status(status).json({ success: false, message });

export const getCompanies = async (req, res, next) => {
  try {
    const companies = await listCompanies(req.user._id, {
      search: req.query.search || req.query.q || '',
      industry: req.query.industry || '',
      role: req.query.role || '',
    });
    return res.json({ success: true, companies, count: companies.length });
  } catch (error) {
    return next(error);
  }
};

export const searchCompanies = async (req, res, next) => {
  try {
    const companies = await listCompanies(req.user._id, {
      search: req.query.q || req.query.search || '',
      industry: req.query.industry || '',
      role: req.query.role || '',
    });
    return res.json({ success: true, companies, count: companies.length });
  } catch (error) {
    return next(error);
  }
};

export const getIndustries = async (req, res, next) => {
  try {
    const industries = await listIndustries(req.user._id);
    return res.json({ success: true, industries });
  } catch (error) {
    return next(error);
  }
};

export const getCompany = async (req, res, next) => {
  try {
    const company = await getCompanyByKey(req.user._id, req.params.companyId);
    if (!company) return validationError(res, 'Company not found.', 404);
    return res.json({
      success: true,
      company: toCompanyDetail(company, { roleId: req.query.roleId || req.query.role || '' }),
    });
  } catch (error) {
    return next(error);
  }
};

export const addCompany = async (req, res, next) => {
  try {
    const payload = normalizeCompanyPayload(isObject(req.body) ? req.body : {});
    const error = validateCompanyPayload(payload);
    if (error) return validationError(res, error);
    const result = await createCompany(req.user._id, payload);
    if (result.error) return validationError(res, result.error, 409);
    return res.status(201).json({
      success: true,
      company: toCompanyDetail(result.company, { roleId: payload.roles[0]?.roleId }),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return validationError(res, 'A company with this name or slug already exists.', 409);
    }
    return next(error);
  }
};

export const deleteCompany = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.companyId)) {
      return validationError(res, 'Invalid company identifier.');
    }
    const deleted = await Company.findOneAndDelete({
      _id: req.params.companyId,
      createdBy: req.user._id,
      verificationStatus: 'user-provided',
    });
    if (!deleted) {
      return validationError(res, 'Only a company you added can be removed.', 404);
    }
    return res.json({ success: true, message: 'Company removed.' });
  } catch (error) {
    return next(error);
  }
};
