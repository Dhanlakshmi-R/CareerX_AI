import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import JobMatch from '../models/JobMatch.js';
import JobDescription from '../models/JobDescription.js';
import SkillGapAnalysis from '../models/SkillGapAnalysis.js';
import LearningProgress from '../models/LearningProgress.js';
import {
  PROGRESS_STATUS,
  PROGRESS_STATUS_VALUES,
  SKILL_GAP_ALGORITHM_VERSION,
  SKILL_GAP_LIMITS,
} from '../config/skillGap.js';
import {
  buildSkillGapAnalysis,
  mergeProgress,
  toSkillGapResponse,
  toSkillGapSummary,
} from '../services/skillGapService.js';
import { roleOptions } from '../data/skillGapCatalog.js';

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const clean = (value, max = 200) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const isValidId = (id) => mongoose.isValidObjectId(id);
const hasText = (value) => String(value || '').trim().length > 0;

const listFrom = (value, max = 40, maxChars = 100) => {
  const raw = Array.isArray(value) ? value : String(value || '').split(/[\n,;|]+/);
  return raw
    .map((item) => clean(item, maxChars))
    .filter(Boolean)
    .slice(0, max);
};

const normalizeManualRequirements = (value) => {
  const source = isObject(value) ? value : {};
  return {
    requiredSkills: listFrom(
      source.requiredSkills,
      SKILL_GAP_LIMITS.maxManualSkills,
      SKILL_GAP_LIMITS.maxManualSkillChars
    ),
    preferredSkills: listFrom(
      source.preferredSkills,
      SKILL_GAP_LIMITS.maxManualSkills,
      SKILL_GAP_LIMITS.maxManualSkillChars
    ),
    responsibilities: listFrom(
      source.responsibilities,
      SKILL_GAP_LIMITS.maxResponsibilities,
      SKILL_GAP_LIMITS.maxResponsibilityChars
    ),
    experience: clean(source.experience, SKILL_GAP_LIMITS.maxExperienceChars),
    education: clean(source.education, SKILL_GAP_LIMITS.maxEducationChars),
  };
};

const loadOwnedResume = async (userId, resumeId) => {
  if (!isValidId(resumeId)) return null;
  return Resume.findOne({ _id: resumeId, user: userId });
};

const loadLatestResume = (userId) =>
  Resume.findOne({ user: userId }).sort({ createdAt: -1, _id: -1 });

const progressFor = (analysisId, userId) =>
  LearningProgress.find({ analysis: analysisId, user: userId })
    .sort({ createdAt: 1, _id: 1 })
    .lean();

const progressById = async (userId, analysisIds) => {
  if (!analysisIds.length) return new Map();
  const records = await LearningProgress.find({
    user: userId,
    analysis: { $in: analysisIds },
  })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  const map = new Map();
  for (const record of records) {
    const key = String(record.analysis);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(record);
  }
  return map;
};

const roadmapItems = (analysis) =>
  (analysis?.learningRoadmap?.stages || []).flatMap((stage) => stage.items || []);

const validationError = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

/**
 * Builds a job-match-like context from a saved JobDescription so the same
 * deterministic analyser can work without requiring a saved match report.
 */
const jobContextFromDescription = (job) => {
  if (!job) return null;
  const requirements = isObject(job.requirements) ? job.requirements : {};
  return {
    _id: null,
    jobTitle: job.title || '',
    companyName: job.company || '',
    jobDescription: job._id,
    jobSnapshot: {
      id: job._id,
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      employmentType: job.employmentType || '',
      contentHash: job.contentHash || '',
      requirements,
    },
    requiredSkills: [],
    preferredSkills: [],
  };
};

export const listRoleOptions = (req, res) =>
  res.json({ success: true, roles: roleOptions() });

export const analyzeSkillGap = async (req, res, next) => {
  try {
    const body = isObject(req.body) ? req.body : {};
    const resumeId = clean(body.resumeId || body.resume, 80);
    const jobMatchId = clean(body.jobMatchId || body.matchId, 80);
    const jobId = clean(body.jobId || body.jobDescriptionId, 80);
    const targetRole = clean(body.targetRole || body.role, SKILL_GAP_LIMITS.maxTargetRoleChars);
    const roleId = clean(body.roleId, 80);
    const manualRequirements = normalizeManualRequirements(body.manualRequirements || body.requirements);

    if (resumeId && !isValidId(resumeId)) return validationError(res, 'Invalid resume identifier.');
    if (jobMatchId && !isValidId(jobMatchId)) {
      return validationError(res, 'Invalid job match identifier.');
    }
    if (jobId && !isValidId(jobId)) return validationError(res, 'Invalid job description identifier.');

    const hasManual = manualRequirements.requiredSkills.length || manualRequirements.preferredSkills.length;
    const hasJobContext = Boolean(jobMatchId || jobId);
    const hasRole = Boolean(targetRole || roleId);

    if (!hasJobContext && !hasRole) {
      return validationError(
        res,
        'Select a saved job match, choose a target role, or enter a target role before analysing.'
      );
    }
    if (hasManual && !hasRole && !hasJobContext) {
      return validationError(res, 'Enter a target role for your manual requirements.');
    }

    let jobMatch = null;
    if (jobMatchId) {
      jobMatch = await JobMatch.findOne({ _id: jobMatchId, user: req.user._id }).lean();
      if (!jobMatch) return validationError(res, 'Saved job match not found.', 404);
    }

    let jobDescription = null;
    if (!jobMatch && jobId) {
      jobDescription = await JobDescription.findOne({ _id: jobId, user: req.user._id }).lean();
      if (!jobDescription) return validationError(res, 'Saved job description not found.', 404);
    }
    if (jobMatch && jobMatch.jobDescription && !jobDescription) {
      jobDescription = await JobDescription.findOne({
        _id: jobMatch.jobDescription,
        user: req.user._id,
      }).lean();
    }

    let resume = null;
    if (resumeId) {
      resume = await loadOwnedResume(req.user._id, resumeId);
      if (!resume) return validationError(res, 'Resume not found.', 404);
    } else if (jobMatch?.resume && isValidId(jobMatch.resume)) {
      resume = await loadOwnedResume(req.user._id, jobMatch.resume);
    }
    if (!resume) resume = await loadLatestResume(req.user._id);
    if (!resume) {
      return validationError(
        res,
        'Upload and analyse a resume before running a skill gap analysis.',
        400
      );
    }

    const jobContext = jobMatch || jobContextFromDescription(jobDescription);
    const result = buildSkillGapAnalysis({
      resume,
      jobMatch: jobContext,
      targetRole,
      roleId,
      manualRequirements,
    });

    const warnings = [];
    if (jobMatch) {
      const matchResumeId = String(jobMatch.resume || '');
      const selectedResumeId = String(resume._id || '');
      const matchHash = String(jobMatch.resumeContentHash || '');
      const resumeHash = String(resume.contentHash || '');
      const differentResume =
        (matchResumeId && selectedResumeId && matchResumeId !== selectedResumeId) ||
        (matchHash && resumeHash && matchHash !== resumeHash);
      if (differentResume) {
        warnings.push(
          'The selected resume is different from the resume used in the saved job match. Requirements come from the saved job description, but every skill was evaluated against the selected resume.'
        );
      }
    }
    const resumeText = String(resume.extractedText || '').trim();
    const resumeSkills = Array.isArray(resume.detectedSkills) ? resume.detectedSkills : [];
    if (!resumeText && !resumeSkills.length) {
      warnings.push(
        'The selected resume has no readable text or detected skills. Every requirement is marked Uncertain until you upload a readable resume or re-analyse it.'
      );
    }
    if (hasJobContext) {
      const requiredCount = result.jobRequirements.essential.length;
      const preferredCount = result.jobRequirements.preferred.length;
      if (!requiredCount && !preferredCount) {
        warnings.push(
          'The selected job description did not contain explicit skill requirements. The analysis cannot invent them, so add a target role or manual requirements for a useful roadmap.'
        );
      }
    }

    const existing = await SkillGapAnalysis.findOne({
      user: req.user._id,
      inputHash: result.inputHash,
      algorithmVersion: SKILL_GAP_ALGORITHM_VERSION,
    })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    if (existing) {
      const records = await progressFor(existing._id, req.user._id);
      return res.json({
        success: true,
        reused: true,
        warnings,
        analysis: toSkillGapResponse(existing, records),
      });
    }

    const created = await SkillGapAnalysis.create({
      ...result,
      user: req.user._id,
      resume: resume._id,
      jobMatch: jobMatch?._id || null,
      jobDescription: jobDescription?._id || null,
    });

    return res.status(201).json({
      success: true,
      reused: false,
      warnings,
      analysis: toSkillGapResponse(created, []),
    });
  } catch (error) {
    return next(error);
  }
};

export const listSkillGapHistory = async (req, res, next) => {
  try {
    const analyses = await SkillGapAnalysis.find({ user: req.user._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(SKILL_GAP_LIMITS.historyLimit)
      .lean();
    const map = await progressById(
      req.user._id,
      analyses.map((analysis) => analysis._id)
    );
    return res.json({
      success: true,
      analyses: analyses.map((analysis) =>
        toSkillGapSummary(analysis, map.get(String(analysis._id)) || [])
      ),
      count: analyses.length,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSkillGapAnalysis = async (req, res, next) => {
  try {
    if (!isValidId(req.params.analysisId)) {
      return validationError(res, 'Invalid skill gap analysis identifier.');
    }
    const analysis = await SkillGapAnalysis.findOne({
      _id: req.params.analysisId,
      user: req.user._id,
    }).lean();
    if (!analysis) return validationError(res, 'Skill gap analysis not found.', 404);
    const records = await progressFor(analysis._id, req.user._id);
    return res.json({ success: true, analysis: toSkillGapResponse(analysis, records) });
  } catch (error) {
    return next(error);
  }
};

export const deleteSkillGapAnalysis = async (req, res, next) => {
  try {
    if (!isValidId(req.params.analysisId)) {
      return validationError(res, 'Invalid skill gap analysis identifier.');
    }
    const analysis = await SkillGapAnalysis.findOneAndDelete({
      _id: req.params.analysisId,
      user: req.user._id,
    });
    if (!analysis) return validationError(res, 'Skill gap analysis not found.', 404);
    await LearningProgress.deleteMany({ analysis: analysis._id, user: req.user._id });
    return res.json({ success: true, message: 'Skill gap analysis and its progress were removed.' });
  } catch (error) {
    return next(error);
  }
};

export const getRoadmap = async (req, res, next) => {
  try {
    if (!isValidId(req.params.analysisId)) {
      return validationError(res, 'Invalid skill gap analysis identifier.');
    }
    const analysis = await SkillGapAnalysis.findOne({
      _id: req.params.analysisId,
      user: req.user._id,
    }).lean();
    if (!analysis) return validationError(res, 'Skill gap analysis not found.', 404);
    const records = await progressFor(analysis._id, req.user._id);
    const merged = mergeProgress(analysis, records);
    return res.json({
      success: true,
      roadmap: merged.roadmap,
      progress: merged.roadmapMetrics,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProgress = async (req, res, next) => {
  try {
    if (!isValidId(req.params.analysisId)) {
      return validationError(res, 'Invalid skill gap analysis identifier.');
    }
    const analysis = await SkillGapAnalysis.findOne({
      _id: req.params.analysisId,
      user: req.user._id,
    }).lean();
    if (!analysis) return validationError(res, 'Skill gap analysis not found.', 404);
    const records = await progressFor(analysis._id, req.user._id);
    const merged = mergeProgress(analysis, records);
    return res.json({
      success: true,
      progress: records.map((record) => ({
        id: String(record._id),
        roadmapItemId: record.roadmapItemId,
        stageId: record.stageId,
        stageTitle: record.stageTitle,
        taskTitle: record.taskTitle,
        skill: record.skill,
        status: record.status,
        notes: record.notes,
        startedAt: record.startedAt,
        completedAt: record.completedAt,
        updatedAt: record.updatedAt,
      })),
      counts: merged.roadmapMetrics,
      completionPercent: merged.roadmap.completionPercent,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateProgress = async (req, res, next) => {
  try {
    if (!isValidId(req.params.analysisId)) {
      return validationError(res, 'Invalid skill gap analysis identifier.');
    }
    const body = isObject(req.body) ? req.body : {};
    const roadmapItemId = clean(body.roadmapItemId || body.itemId, 160);
    if (!roadmapItemId) return validationError(res, 'Select a roadmap task to update.');

    const status = body.status === undefined ? undefined : clean(body.status, 40);
    if (status !== undefined && !PROGRESS_STATUS_VALUES.includes(status)) {
      return validationError(
        res,
        `Status must be one of: ${PROGRESS_STATUS_VALUES.join(', ')}.`
      );
    }
    const notes =
      body.notes === undefined ? undefined : String(body.notes || '').slice(0, SKILL_GAP_LIMITS.maxNotesChars);

    const analysis = await SkillGapAnalysis.findOne({
      _id: req.params.analysisId,
      user: req.user._id,
    }).lean();
    if (!analysis) return validationError(res, 'Skill gap analysis not found.', 404);

    const item = roadmapItems(analysis).find((entry) => entry.id === roadmapItemId);
    if (!item) {
      return validationError(res, 'That roadmap task does not belong to this analysis.');
    }

    let record = await LearningProgress.findOne({
      user: req.user._id,
      analysis: analysis._id,
      roadmapItemId,
    });

    if (!record) {
      record = new LearningProgress({
        user: req.user._id,
        analysis: analysis._id,
        roadmapItemId,
        stageId: item.stageId || '',
        stageTitle: item.stageTitle || '',
        taskTitle: item.topic || '',
        skill: item.skill || '',
        status: PROGRESS_STATUS.notStarted,
        notes: '',
      });
    } else {
      record.stageId = item.stageId || record.stageId;
      record.stageTitle = item.stageTitle || record.stageTitle;
      record.taskTitle = item.topic || record.taskTitle;
      record.skill = item.skill || record.skill;
    }

    if (status !== undefined) {
      const previous = record.status;
      record.status = status;
      if (status === PROGRESS_STATUS.inProgress) {
        if (!record.startedAt) record.startedAt = new Date();
        record.completedAt = null;
      } else if (status === PROGRESS_STATUS.completed) {
        if (!record.startedAt) record.startedAt = new Date();
        if (!record.completedAt) record.completedAt = new Date();
      } else {
        record.startedAt = null;
        record.completedAt = null;
      }
      if (previous === status && status === PROGRESS_STATUS.completed && !record.completedAt) {
        record.completedAt = new Date();
      }
    }
    if (notes !== undefined) record.notes = notes;

    await record.save();

    const records = await progressFor(analysis._id, req.user._id);
    const merged = mergeProgress(analysis, records);
    return res.json({
      success: true,
      progress: {
        id: String(record._id),
        roadmapItemId: record.roadmapItemId,
        status: record.status,
        notes: record.notes,
        startedAt: record.startedAt,
        completedAt: record.completedAt,
        updatedAt: record.updatedAt,
      },
      counts: merged.roadmapMetrics,
      completionPercent: merged.roadmap.completionPercent,
      roadmap: merged.roadmap,
    });
  } catch (error) {
    return next(error);
  }
};
