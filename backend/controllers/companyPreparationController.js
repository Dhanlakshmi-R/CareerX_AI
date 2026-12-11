import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import JobMatch from '../models/JobMatch.js';
import SkillGapAnalysis from '../models/SkillGapAnalysis.js';
import InterviewPreparation from '../models/InterviewPreparation.js';
import MockInterview from '../models/MockInterview.js';
import {
  COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
  COMPANY_INTELLIGENCE_LIMITS,
  PREPARATION_ITEM_TYPES,
  PREPARATION_STATUS_VALUES,
} from '../config/companyIntelligence.js';
import {
  buildPreparation,
  findTopicOrRound,
  mergePreparationProgress,
  toPreparationResponse,
  toPreparationSummary,
} from '../services/interviewPreparationService.js';
import { companyQuestionRecords, mergeCompanyQuestions } from '../services/interviewQuestionService.js';
import { getCompanyByKey } from '../services/companyService.js';

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const clean = (value, max = 240) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const isValidId = (id) => mongoose.isValidObjectId(id);
const validationError = (res, message, status = 400) => res.status(status).json({ success: false, message });

const loadOwnedResume = async (userId, resumeId) => {
  if (!isValidId(resumeId)) return null;
  return Resume.findOne({ _id: resumeId, user: userId }).lean();
};

const loadLatestResume = (userId) =>
  Resume.findOne({ user: userId }).sort({ createdAt: -1, _id: -1 }).lean();

/**
 * Company-curated questions are managed by admins and merged into the student
 * preparation bank at read time, so edits appear without rebuilding a
 * workspace.
 */
const loadCompanyQuestions = async (companyId) => {
  if (!isValidId(companyId)) return [];
  return companyQuestionRecords(companyId);
};

export const createPreparation = async (req, res, next) => {
  try {
    const body = isObject(req.body) ? req.body : {};
    const companyKey = clean(body.companyId || body.companySlug || body.company, 160);
    const roleId = clean(body.roleId, 80);
    const targetRole = clean(body.targetRole || body.role, COMPANY_INTELLIGENCE_LIMITS.maxRoleChars);
    const resumeId = clean(body.resumeId || body.resume, 80);
    const jobMatchId = clean(body.jobMatchId || body.matchId, 80);
    const skillGapAnalysisId = clean(body.skillGapAnalysisId || body.skillGapId, 80);

    if (!companyKey) return validationError(res, 'Select a company before preparing.');
    if (resumeId && !isValidId(resumeId)) return validationError(res, 'Invalid resume identifier.');
    if (jobMatchId && !isValidId(jobMatchId)) return validationError(res, 'Invalid job match identifier.');
    if (skillGapAnalysisId && !isValidId(skillGapAnalysisId)) {
      return validationError(res, 'Invalid skill gap analysis identifier.');
    }

    const company = await getCompanyByKey(req.user._id, companyKey);
    if (!company) return validationError(res, 'Company not found.', 404);

    let jobMatch = null;
    if (jobMatchId) {
      jobMatch = await JobMatch.findOne({ _id: jobMatchId, user: req.user._id }).lean();
      if (!jobMatch) return validationError(res, 'Saved job match not found.', 404);
    }

    let skillGapAnalysis = null;
    if (skillGapAnalysisId) {
      skillGapAnalysis = await SkillGapAnalysis.findOne({
        _id: skillGapAnalysisId,
        user: req.user._id,
      }).lean();
      if (!skillGapAnalysis) return validationError(res, 'Skill gap analysis not found.', 404);
    }

    let resume = null;
    if (resumeId) {
      resume = await loadOwnedResume(req.user._id, resumeId);
      if (!resume) return validationError(res, 'Resume not found.', 404);
    } else if (jobMatch?.resume && isValidId(jobMatch.resume)) {
      resume = await loadOwnedResume(req.user._id, jobMatch.resume);
    } else if (skillGapAnalysis?.resume && isValidId(skillGapAnalysis.resume)) {
      resume = await loadOwnedResume(req.user._id, skillGapAnalysis.resume);
    }
    if (!resume) resume = await loadLatestResume(req.user._id);

    const result = buildPreparation({
      company,
      roleId,
      targetRole,
      resume,
      jobMatch,
      skillGapAnalysis,
    });

    const companyQuestions = await loadCompanyQuestions(company._id);
    result.questionBank = mergeCompanyQuestions(result.questionBank || [], companyQuestions);

    const warnings = [];
    if (jobMatch) {
      const matchResumeId = String(jobMatch.resume || '');
      const selectedResumeId = String(resume?._id || '');
      const matchHash = String(jobMatch.resumeContentHash || '');
      const resumeHash = String(resume?.contentHash || '');
      const differentResume =
        (matchResumeId && selectedResumeId && matchResumeId !== selectedResumeId) ||
        (matchHash && resumeHash && matchHash !== resumeHash);
      if (differentResume) {
        warnings.push(
          'The selected resume is different from the resume used in the saved job match. Job requirements are still imported, but project questions use the selected resume.'
        );
      }
    }
    if (skillGapAnalysis) {
      const gapRole = String(skillGapAnalysis.targetRole || '').trim();
      const selectedRole = String(result.targetRole || '').trim();
      if (gapRole && selectedRole && gapRole.toLowerCase() !== selectedRole.toLowerCase()) {
        warnings.push(
          `The selected Skill Gap analysis targets "${gapRole}", which differs from "${selectedRole}". Only missing/developing skills from that analysis are used as preparation priorities.`
        );
      }
      const gapResumeId = String(skillGapAnalysis.resume || '');
      const selectedResumeId = String(resume?._id || '');
      if (gapResumeId && selectedResumeId && gapResumeId !== selectedResumeId) {
        warnings.push(
          'The selected Skill Gap analysis was created with a different resume. Its skill priorities are still shown, but project questions use the selected resume.'
        );
      }
    }
    if (!resume) {
      warnings.push(
        'No resume was available, so project questions use generic prompts. Select a saved resume to personalise project discussion.'
      );
    }
    if (!jobMatch && !skillGapAnalysis) {
      warnings.push(
        'Preparation is based on the company and role baseline. Select a saved job match or Skill Gap analysis for more personalisation.'
      );
    }
    if (result.questionBank.length < 4) {
      warnings.push('The available question bank is small for this combination. Add a saved job match or resume for more questions.');
    }

    const existing = await InterviewPreparation.findOne({
      user: req.user._id,
      inputHash: result.inputHash,
      algorithmVersion: COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
    })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    if (existing) {
      return res.json({
        success: true,
        reused: true,
        warnings,
        preparation: toPreparationResponse(existing, { companyQuestions }),
      });
    }

    const created = await InterviewPreparation.create({
      ...result,
      user: req.user._id,
      company: company._id,
      resume: resume?._id || null,
      jobMatch: jobMatch?._id || null,
      skillGapAnalysis: skillGapAnalysis?._id || null,
    });

    return res.status(201).json({
      success: true,
      reused: false,
      warnings,
      preparation: toPreparationResponse(created, { companyQuestions }),
    });
  } catch (error) {
    return next(error);
  }
};

export const listPreparations = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    const companyId = clean(req.query.companyId, 80);
    if (companyId && isValidId(companyId)) filter.company = companyId;
    const preparations = await InterviewPreparation.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(COMPANY_INTELLIGENCE_LIMITS.historyLimit)
      .lean();
    return res.json({
      success: true,
      preparations: preparations.map(toPreparationSummary),
      count: preparations.length,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPreparation = async (req, res, next) => {
  try {
    if (!isValidId(req.params.preparationId)) {
      return validationError(res, 'Invalid preparation identifier.');
    }
    const preparation = await InterviewPreparation.findOne({
      _id: req.params.preparationId,
      user: req.user._id,
    }).lean();
    if (!preparation) return validationError(res, 'Preparation workspace not found.', 404);
    const companyQuestions = await loadCompanyQuestions(preparation.company);
    return res.json({
      success: true,
      preparation: toPreparationResponse(preparation, { companyQuestions }),
    });
  } catch (error) {
    return next(error);
  }
};

export const updatePreparationProgress = async (req, res, next) => {
  try {
    if (!isValidId(req.params.preparationId)) {
      return validationError(res, 'Invalid preparation identifier.');
    }
    const body = isObject(req.body) ? req.body : {};
    const itemId = clean(body.itemId || body.topicId || body.roundId, 200);
    if (!itemId) return validationError(res, 'Select a preparation topic or round to update.');

    const status = body.status === undefined ? undefined : clean(body.status, 40);
    if (status !== undefined && !PREPARATION_STATUS_VALUES.includes(status)) {
      return validationError(res, `Status must be one of: ${PREPARATION_STATUS_VALUES.join(', ')}.`);
    }
    const itemType = body.itemType === undefined ? '' : clean(body.itemType, 20);
    if (itemType && !PREPARATION_ITEM_TYPES.includes(itemType)) {
      return validationError(res, 'Item type must be topic or round.');
    }
    const notes =
      body.notes === undefined ? undefined : String(body.notes || '').slice(0, COMPANY_INTELLIGENCE_LIMITS.maxNotesChars);

    const preparation = await InterviewPreparation.findOne({
      _id: req.params.preparationId,
      user: req.user._id,
    });
    if (!preparation) return validationError(res, 'Preparation workspace not found.', 404);

    const item = findTopicOrRound(preparation, itemId, itemType);
    if (!item) return validationError(res, 'That topic or round does not belong to this preparation workspace.');

    const existing = preparation.preparationProgress.find((entry) => entry.itemId === itemId);
    if (existing) {
      if (status !== undefined) existing.status = status;
      if (notes !== undefined) existing.notes = notes;
      existing.itemType = item.itemType;
      existing.updatedAt = new Date();
    } else {
      preparation.preparationProgress.push({
        itemId,
        itemType: item.itemType,
        status: status || 'Not Started',
        notes: notes || '',
        updatedAt: new Date(),
      });
    }
    // Keep the persisted counts in sync with progress. The dashboard reads this
    // field directly instead of rebuilding every preparation workspace.
    preparation.counts = mergePreparationProgress(preparation).counts;
    await preparation.save();

    const companyQuestions = await loadCompanyQuestions(preparation.company);
    return res.json({
      success: true,
      preparation: toPreparationResponse(preparation, { companyQuestions }),
      itemId,
      itemType: item.itemType,
      status: status || existing?.status || 'Not Started',
    });
  } catch (error) {
    return next(error);
  }
};

export const deletePreparation = async (req, res, next) => {
  try {
    if (!isValidId(req.params.preparationId)) {
      return validationError(res, 'Invalid preparation identifier.');
    }
    const preparation = await InterviewPreparation.findOneAndDelete({
      _id: req.params.preparationId,
      user: req.user._id,
    });
    if (!preparation) return validationError(res, 'Preparation workspace not found.', 404);
    // Keep completed mock interview reports, but detach them from the deleted workspace.
    await MockInterview.updateMany(
      { preparation: preparation._id, user: req.user._id },
      { $set: { preparation: null } }
    );
    return res.json({ success: true, message: 'Preparation workspace removed. Saved mock interview reports were kept.' });
  } catch (error) {
    return next(error);
  }
};
