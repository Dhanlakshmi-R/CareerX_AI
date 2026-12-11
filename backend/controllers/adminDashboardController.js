import mongoose from 'mongoose';
import User from '../models/User.js';
import Company from '../models/Company.js';
import Resume from '../models/Resume.js';
import MockInterview from '../models/MockInterview.js';
import SkillGapAnalysis from '../models/SkillGapAnalysis.js';
import JobDescription from '../models/JobDescription.js';
import Feedback from '../models/Feedback.js';
import InterviewQuestion from '../models/InterviewQuestion.js';
import Announcement from '../models/Announcement.js';
import {
  normalizeCompanyPayload,
  validateCompanyPayload,
  slugify,
  toAdminCompanyDetail,
  toCompanySummary,
} from '../services/companyService.js';
import {
  companyQuestionRecords,
  listCompanyQuestions,
  normalizeQuestionPayload,
  parseQuestionCsv,
  toAdminQuestion,
  validateQuestionPayload,
} from '../services/interviewQuestionService.js';

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const validationError = (res, message, status = 400) => res.status(status).json({ success: false, message });

/**
 * Dashboard Overview - Get admin statistics
 */
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalStudents,
      activeUsers,
      activeStudents,
      totalCompanies,
      activeCompanies,
      totalResumes,
      totalMockInterviews,
      totalSkillGaps,
      totalJobDescriptions,
      totalFeedback,
      reviewedFeedback,
      totalAnnouncements,
      publishedAnnouncements,
      feedbackRatings,
      recentStudents,
      recentFeedback,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ status: { $nin: ['suspended', 'deactivated'] } }),
      User.countDocuments({
        role: 'student',
        status: { $nin: ['suspended', 'deactivated'] },
      }),
      Company.countDocuments(),
      Company.countDocuments({ verificationStatus: { $ne: 'inactive' } }),
      Resume.countDocuments(),
      MockInterview.countDocuments(),
      SkillGapAnalysis.countDocuments(),
      JobDescription.countDocuments(),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: { $in: ['reviewed', 'resolved'] } }),
      Announcement.countDocuments(),
      Announcement.countDocuments({ status: 'published', isActive: true }),
      Feedback.aggregate([
        { $match: { rating: { $gte: 1, $lte: 5 } } },
        { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]),
      User.find({ role: 'student' })
        .select('name email createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .lean(),
      Feedback.find({})
        .populate('student', 'name email')
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .lean(),
    ]);

    const ratingSummary = feedbackRatings[0] || {};
    const averageRating =
      typeof ratingSummary.average === 'number'
        ? Math.round(ratingSummary.average * 10) / 10
        : null;

    return res.json({
      success: true,
      stats: {
        // Existing counters remain for compatibility with older admin views.
        users: { total: totalUsers, active: activeUsers },
        companies: { total: totalCompanies, active: activeCompanies },
        resumes: totalResumes,
        mockInterviews: totalMockInterviews,
        skillGaps: totalSkillGaps,
        jobDescriptions: totalJobDescriptions,
        // Module 2 dashboard metrics.
        students: { total: totalStudents, active: activeStudents },
        feedback: { total: totalFeedback, averageRating, reviewed: reviewedFeedback },
        announcements: { total: totalAnnouncements, published: publishedAnnouncements },
      },
      recentStudents: recentStudents.map((student) => ({
        id: student._id,
        name: student.name,
        email: student.email,
        createdAt: student.createdAt,
      })),
      recentFeedback: recentFeedback.map((entry) => ({
        id: entry._id,
        rating: entry.rating,
        message: entry.message || '',
        category: entry.category || 'general',
        status: entry.status || 'new',
        createdAt: entry.createdAt,
        student: entry.student
          ? {
              id: entry.student._id,
              name: entry.student.name,
              email: entry.student.email,
            }
          : null,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Get all companies (including inactive) for admin
 */
export const getAllCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find({})
      .sort({ name: 1 })
      .lean();

    return res.json({
      success: true,
      companies: companies.map(toCompanySummary),
      count: companies.length,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Get a single company (including inactive) with all editable workspace fields.
 */
export const getCompanyById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.companyId)) {
      return validationError(res, 'Invalid company identifier.');
    }
    const company = await Company.findById(req.params.companyId).lean();
    if (!company) return validationError(res, 'Company not found.', 404);
    const questionCount = await InterviewQuestion.countDocuments({ company: company._id });
    return res.json({
      success: true,
      company: { ...toAdminCompanyDetail(company), questionCount },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Add a new company (admin)
 */
export const addCompany = async (req, res, next) => {
  try {
    const payload = normalizeCompanyPayload(isObject(req.body) ? req.body : {});
    const error = validateCompanyPayload(payload);
    if (error) return validationError(res, error);

    // Check for existing company with same name
    const existing = await Company.findOne({ name: payload.name }).select('_id').lean();
    if (existing) return validationError(res, 'A company with this name already exists.', 409);

    // Generate unique slug
    let slug = slugify(payload.name);
    let suffix = 2;
    while (await Company.exists({ slug })) {
      slug = `${slugify(payload.name)}-${suffix}`;
      suffix += 1;
    }

    // Build sources
    const sources = [];
    if (payload.website) {
      sources.push({ label: `${payload.name} website`, url: payload.website, type: 'user-provided' });
    }
    if (payload.officialCareersUrl) {
      sources.push({ label: `${payload.name} careers page`, url: payload.officialCareersUrl, type: 'user-provided' });
    }

    // Admin-managed companies are part of the shared company directory, so
    // they must be visible to every student. Student-created companies keep
    // their creator and remain private to that student.
    const company = await Company.create({
      ...payload,
      slug,
      sources,
      verificationStatus: 'user-provided',
      createdBy: null,
    });

    return res.status(201).json({
      success: true,
      company: toCompanySummary(company),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return validationError(res, 'A company with this name or slug already exists.', 409);
    }
    return next(error);
  }
};

/**
 * Update company details (admin)
 */
export const updateCompany = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.companyId)) {
      return validationError(res, 'Invalid company identifier.');
    }

    const source = isObject(req.body) ? req.body : {};
    const payload = normalizeCompanyPayload(source);
    const error = validateCompanyPayload(payload);
    if (error) return validationError(res, error);

    const company = await Company.findById(req.params.companyId);
    if (!company) {
      return validationError(res, 'Company not found.', 404);
    }

    // Older clients (and the compact edit dialog) only send basic fields. Keep
    // admin-managed structured sections intact unless they are explicitly sent.
    const has = (key) => Object.prototype.hasOwnProperty.call(source, key);

    // Update fields
    company.name = payload.name;
    company.logo = has('logo') ? payload.logo : company.logo;
    company.industry = payload.industry;
    company.website = payload.website;
    if (has('location') || has('headquarters')) {
      company.location = payload.location;
      company.headquarters = payload.headquarters;
    }
    company.description = payload.description;
    company.overview = payload.overview;
    company.productsAndServices = payload.productsAndServices;
    company.technologyAreas = payload.technologyAreas;
    company.roles = payload.roles;
    if (has('hiringInformation')) company.hiringInformation = payload.hiringInformation;
    if (has('requiredSkills')) company.requiredSkills = payload.requiredSkills;
    if (has('preparationTopics')) company.preparationTopics = payload.preparationTopics;
    company.officialCareersUrl = payload.officialCareersUrl;

    // Update sources
    const sources = [];
    if (payload.website) {
      sources.push({ label: `${payload.name} website`, url: payload.website, type: 'user-provided' });
    }
    if (payload.officialCareersUrl) {
      sources.push({ label: `${payload.name} careers page`, url: payload.officialCareersUrl, type: 'user-provided' });
    }
    company.sources = sources;

    await company.save();

    return res.json({
      success: true,
      company: toCompanySummary(company),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return validationError(res, 'A company with this name or slug already exists.', 409);
    }
    return next(error);
  }
};

/**
 * Deactivate/activate company (admin) - toggles visibility for students
 */
export const deactivateCompany = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.companyId)) {
      return validationError(res, 'Invalid company identifier.');
    }

    const company = await Company.findById(req.params.companyId);
    if (!company) {
      return validationError(res, 'Company not found.', 404);
    }

    // For admin, we add an isActive field or use a different approach
    // Since the current model doesn't have isActive, we'll add a status field
    // For now, we'll use a simple approach - we can add an isActive field
    // or we can toggle verificationStatus between 'user-provided' and 'inactive'
    // Let's use a more explicit approach

    // Add isActive field dynamically (will be added to schema later if needed)
    company.verificationStatus = company.verificationStatus === 'inactive' ? 'user-provided' : 'inactive';
    await company.save();

    return res.json({
      success: true,
      company: toCompanySummary(company),
      message: `Company ${company.verificationStatus === 'inactive' ? 'deactivated' : 'activated'} successfully.`,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Delete company (admin) - only user-provided companies
 */
export const deleteCompany = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.companyId)) {
      return validationError(res, 'Invalid company identifier.');
    }

    const deleted = await Company.findOneAndDelete({
      _id: req.params.companyId,
      verificationStatus: { $in: ['user-provided', 'inactive'] },
    });

    if (!deleted) {
      return validationError(res, 'Company not found or cannot be deleted.', 404);
    }

    await InterviewQuestion.deleteMany({ company: deleted._id });

    return res.json({ success: true, message: 'Company deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};

const findCompany = async (companyId) => {
  if (!mongoose.isValidObjectId(companyId)) return { error: 'Invalid company identifier.' };
  const company = await Company.findById(companyId).select('_id name').lean();
  if (!company) return { error: 'Company not found.', status: 404 };
  return { company };
};

/**
 * List company interview questions with search, filters and pagination.
 */
export const getCompanyQuestions = async (req, res, next) => {
  try {
    const { company, error, status } = await findCompany(req.params.companyId);
    if (error) return validationError(res, error, status);

    const result = await listCompanyQuestions(company._id, {
      search: req.query.search || req.query.q || '',
      category: req.query.category || 'all',
      difficulty: req.query.difficulty || 'all',
      round: req.query.round || 'all',
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
};

export const addCompanyQuestion = async (req, res, next) => {
  try {
    const { company, error, status } = await findCompany(req.params.companyId);
    if (error) return validationError(res, error, status);

    const payload = normalizeQuestionPayload(isObject(req.body) ? req.body : {});
    const validation = validateQuestionPayload(payload);
    if (validation) return validationError(res, validation);

    const question = await InterviewQuestion.create({
      ...payload,
      company: company._id,
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, question: toAdminQuestion(question) });
  } catch (error) {
    return next(error);
  }
};

export const updateCompanyQuestion = async (req, res, next) => {
  try {
    const { company, error, status } = await findCompany(req.params.companyId);
    if (error) return validationError(res, error, status);
    if (!mongoose.isValidObjectId(req.params.questionId)) {
      return validationError(res, 'Invalid question identifier.');
    }

    const payload = normalizeQuestionPayload(isObject(req.body) ? req.body : {});
    const validation = validateQuestionPayload(payload);
    if (validation) return validationError(res, validation);

    const question = await InterviewQuestion.findOneAndUpdate(
      { _id: req.params.questionId, company: company._id },
      { $set: payload },
      { new: true, runValidators: true }
    );
    if (!question) return validationError(res, 'Question not found for this company.', 404);

    return res.json({ success: true, question: toAdminQuestion(question) });
  } catch (error) {
    return next(error);
  }
};

export const deleteCompanyQuestion = async (req, res, next) => {
  try {
    const { company, error, status } = await findCompany(req.params.companyId);
    if (error) return validationError(res, error, status);
    if (!mongoose.isValidObjectId(req.params.questionId)) {
      return validationError(res, 'Invalid question identifier.');
    }

    const deleted = await InterviewQuestion.findOneAndDelete({
      _id: req.params.questionId,
      company: company._id,
    });
    if (!deleted) return validationError(res, 'Question not found for this company.', 404);

    return res.json({ success: true, message: 'Question deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};

/**
 * Bulk import questions from CSV text (or a JSON array of rows). Existing
 * questions for the company are skipped by exact question text.
 */
export const importCompanyQuestions = async (req, res, next) => {
  try {
    const { company, error, status } = await findCompany(req.params.companyId);
    if (error) return validationError(res, error, status);

    const body = isObject(req.body) ? req.body : {};
    const errors = [];
    let candidates = [];

    if (typeof body.csv === 'string' && body.csv.trim()) {
      const parsed = parseQuestionCsv(body.csv);
      candidates = parsed.questions;
      errors.push(...parsed.errors);
    } else if (Array.isArray(body.questions)) {
      body.questions.slice(0, 500).forEach((entry, index) => {
        const payload = normalizeQuestionPayload(entry);
        const validation = validateQuestionPayload(payload);
        if (validation) errors.push(`Row ${index + 1}: ${validation}`);
        else candidates.push(payload);
      });
    } else {
      return validationError(res, 'Provide CSV text or a questions array to import.');
    }

    if (!candidates.length) {
      return validationError(
        res,
        errors[0] || 'No valid questions were found in the import.',
        400
      );
    }

    const existing = await InterviewQuestion.find({ company: company._id })
      .select('question')
      .lean();
    const seen = new Set(
      existing.map((entry) => String(entry.question || '').replace(/\s+/g, ' ').trim().toLowerCase())
    );

    const records = [];
    let skipped = 0;
    for (const candidate of candidates) {
      const key = candidate.question.replace(/\s+/g, ' ').trim().toLowerCase();
      if (seen.has(key)) {
        skipped += 1;
        continue;
      }
      seen.add(key);
      records.push({ ...candidate, company: company._id, createdBy: req.user._id });
    }

    if (records.length) {
      await InterviewQuestion.insertMany(records, { ordered: false });
    }

    return res.status(records.length ? 201 : 200).json({
      success: true,
      imported: records.length,
      skipped,
      failed: errors.length,
      errors: errors.slice(0, 50),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return validationError(res, 'Some imported questions already exist.', 409);
    }
    return next(error);
  }
};

/**
 * Questions used by the student preparation workspace. Kept on the admin
 * surface for workspace previews.
 */
export const getCompanyQuestionPreview = async (req, res, next) => {
  try {
    const { company, error, status } = await findCompany(req.params.companyId);
    if (error) return validationError(res, error, status);
    const records = await companyQuestionRecords(company._id);
    return res.json({ success: true, count: records.length, questions: records.map(toAdminQuestion) });
  } catch (error) {
    return next(error);
  }
};