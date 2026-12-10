import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import Resume from '../models/Resume.js';
import JobMatch from '../models/JobMatch.js';
import SkillGapAnalysis from '../models/SkillGapAnalysis.js';
import LearningProgress from '../models/LearningProgress.js';
import InterviewPreparation from '../models/InterviewPreparation.js';
import { LIMITS } from '../config/scoring.js';
import {
  detectFileType,
  extractText,
  sanitizeDisplayFileName,
} from '../services/resumeTextExtractor.js';
import { buildResumeAnalysis } from '../services/resumePipeline.js';
import { saveResumeFile, deleteResumeFile } from '../services/fileStorage.js';
import {
  getLatestResumeForUser,
  toResumeDetail,
  toResumeSummary,
} from '../services/resumeService.js';

const findOwnedResume = async (req) => {
  const { resumeId } = req.params;
  if (!mongoose.isValidObjectId(resumeId)) {
    throw new AppError('Invalid resume identifier', 400);
  }

  const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  if (!resume) throw new AppError('Resume not found', 404);
  return resume;
};

const findOwnedResumeById = async (userId, resumeId) => {
  if (!mongoose.isValidObjectId(resumeId)) return null;
  return Resume.findOne({ _id: resumeId, user: userId });
};

const plain = (value) => (value?.toObject ? value.toObject() : value);

/**
 * Reanalysis regenerates the checklist from the current findings, but a task
 * the student already ticked must stay ticked when its id still exists.
 */
const mergeChecklistProgress = (previous = [], next = []) =>
  next.map((task) => {
    const match = previous.find((item) => item.id === task.id);
    return match?.done ? { ...task, done: true, doneAt: match.doneAt || new Date() } : task;
  });

export const uploadResume = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) throw new AppError('No resume file was provided. Use the field name "resume".', 400);
    if (file.size > LIMITS.maxFileSizeBytes) {
      throw new AppError('Resume file must be 5 MB or smaller.', 413);
    }

    const fileType = detectFileType(file.buffer, file.originalname);
    const originalFileName = sanitizeDisplayFileName(file.originalname);
    const text = await extractText({ buffer: file.buffer, fileType });
    const { sections, skills, contentHash } = buildResumeAnalysis(text);

    let storedFileName = '';
    try {
      storedFileName = await saveResumeFile({
        buffer: file.buffer,
        userId: req.user._id,
        extension: fileType.extension,
      });

      const resume = await Resume.create({
        user: req.user._id,
        source: 'upload',
        originalFileName,
        storedFileName,
        fileType: fileType.mime,
        fileSize: file.size,
        extractedText: text,
        contentHash,
        detectedSections: sections,
        detectedSkills: skills,
        analysisStatus: 'uploaded',
      });

      return res.status(201).json({
        message: 'Resume uploaded and text extracted.',
        resume: toResumeSummary(resume),
      });
    } catch (error) {
      if (storedFileName) await deleteResumeFile(storedFileName).catch(() => {});
      throw error;
    }
  } catch (error) {
    return next(error);
  }
};

/**
 * The single analysis path used by both "analyze" and "reanalyze". It always
 * rebuilds normalized text signals with the same pipeline, so identical content
 * and algorithm version produce the same report and score.
 */
const runAnalysis = async (resume) => {
  if (!resume.extractedText) {
    throw new AppError('This resume has no readable text to analyze.', 422);
  }

  const previousChecklist = plain(resume.analysis)?.checklist || [];
  const { sections, skills, analysis, contentHash } = buildResumeAnalysis(resume.extractedText);

  const report = {
    ...analysis,
    contentHash,
    checklist: mergeChecklistProgress(previousChecklist, analysis.checklist || []),
  };

  resume.contentHash = contentHash;
  resume.detectedSections = sections;
  resume.detectedSkills = skills;
  resume.analysis = report;
  resume.analysisStatus = 'analyzed';
  await resume.save();

  return { resume: toResumeSummary(resume), analysis: toResumeDetail(resume).analysis };
};

export const analyzeUploadedResume = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req);
    return res.json({ message: 'Analysis complete.', ...(await runAnalysis(resume)) });
  } catch (error) {
    return next(error);
  }
};

export const reanalyzeResume = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req);
    return res.json({ message: 'Resume reanalyzed.', ...(await runAnalysis(resume)) });
  } catch (error) {
    return next(error);
  }
};

export const getMyResume = async (req, res, next) => {
  try {
    const resume = await getLatestResumeForUser(req.user._id, { lean: false });
    return res.json({ resume: resume ? toResumeDetail(resume) : null });
  } catch (error) {
    return next(error);
  }
};

export const getHistory = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ user: req.user._id })
      .select('-extractedText -storedFileName -detectedSections -detectedSkills')
      .sort({ createdAt: -1, _id: -1 })
      .limit(50)
      .lean();
    return res.json({ resumes: resumes.map(toResumeSummary), count: resumes.length });
  } catch (error) {
    return next(error);
  }
};

export const getResumeById = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req);
    return res.json({ resume: toResumeDetail(resume) });
  } catch (error) {
    return next(error);
  }
};

export const deleteResume = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req);

    // Saved reports are tied to the resume version they were calculated from.
    // Remove those derived records so history and the dashboard cannot show
    // analyses for a resume that no longer exists.
    const analyses = await SkillGapAnalysis.find({
      user: req.user._id,
      resume: resume._id,
    })
      .select('_id')
      .lean();

    await deleteResumeFile(resume.storedFileName);
    await Resume.deleteOne({ _id: resume._id, user: req.user._id });
    await Promise.all([
      JobMatch.deleteMany({ user: req.user._id, resume: resume._id }),
      SkillGapAnalysis.deleteMany({ user: req.user._id, resume: resume._id }),
      LearningProgress.deleteMany({
        user: req.user._id,
        analysis: { $in: analyses.map((item) => item._id) },
      }),
      // Preparation workspaces keep their snapshots, but must not keep a
      // reference to a deleted resume.
      InterviewPreparation.updateMany(
        { user: req.user._id, resume: resume._id },
        { $set: { resume: null } }
      ),
    ]);

    return res.json({
      message: 'Resume, its analysis, related job matches and skill gap reports were deleted.',
    });
  } catch (error) {
    return next(error);
  }
};

/** Persists checklist progress for one resume version owned by the user. */
export const updateChecklistTask = async (req, res, next) => {
  try {
    const resume = await findOwnedResume(req);
    const { taskId } = req.params;
    const analysis = resume.analysis;
    const task = analysis?.checklist?.find((item) => item.id === taskId);

    if (!task) throw new AppError('Checklist task not found for this resume.', 404);

    task.done = Boolean(req.body?.done);
    task.doneAt = task.done ? new Date() : null;
    resume.markModified('analysis');
    await resume.save();

    return res.json({
      message: 'Checklist updated.',
      checklist: toResumeDetail(resume).analysis.checklist,
    });
  } catch (error) {
    return next(error);
  }
};

const sectionSnapshot = (resume) => {
  const details = resume.analysis?.sectionDetails || [];
  if (details.length) return details;
  return (resume.detectedSections || []).map((section) => ({
    key: section.key,
    label: section.label,
    detected: section.detected,
    status: section.quality === 'weak' ? 'partial' : section.detected ? 'present' : 'missing',
    evidence: section.evidence || '',
  }));
};

/** Compares two saved reports owned by the same authenticated user. */
export const compareResumes = async (req, res, next) => {
  try {
    const { baseId, targetId } = req.params;
    const [base, target] = await Promise.all([
      findOwnedResumeById(req.user._id, baseId),
      findOwnedResumeById(req.user._id, targetId),
    ]);

    if (!base || !target) throw new AppError('Resume not found', 404);
    if (!base.analysis || !target.analysis) {
      throw new AppError('Both resumes must be analyzed before they can be compared.', 409);
    }

    const baseAnalysis = plain(base.analysis);
    const targetAnalysis = plain(target.analysis);
    const baseSections = Object.fromEntries(sectionSnapshot(base).map((item) => [item.key, item]));
    const targetSections = Object.fromEntries(sectionSnapshot(target).map((item) => [item.key, item]));
    const sectionKeys = [...new Set([...Object.keys(baseSections), ...Object.keys(targetSections)])];

    const baseSkills = new Set((base.detectedSkills || []).map((skill) => skill.canonical));
    const targetSkills = new Set((target.detectedSkills || []).map((skill) => skill.canonical));
    const baseFindings = new Set((baseAnalysis.findings || []).map((finding) => finding.id));

    const compareEvidence = (key) =>
      (baseSections[key]?.evidence || '').replace(/\s+/g, ' ').trim() !==
      (targetSections[key]?.evidence || '').replace(/\s+/g, ' ').trim();

    const comparison = {
      base: {
        id: base._id,
        fileName: base.originalFileName,
        createdAt: base.createdAt,
        score: baseAnalysis.overallScore,
        version: baseAnalysis.version,
        configVersion: baseAnalysis.configVersion,
        contentHash: baseAnalysis.contentHash || base.contentHash || '',
      },
      target: {
        id: target._id,
        fileName: target.originalFileName,
        createdAt: target.createdAt,
        score: targetAnalysis.overallScore,
        version: targetAnalysis.version,
        configVersion: targetAnalysis.configVersion,
        contentHash: targetAnalysis.contentHash || target.contentHash || '',
      },
      scoreChange: targetAnalysis.overallScore - baseAnalysis.overallScore,
      sameContent:
        Boolean(base.contentHash) &&
        base.contentHash === target.contentHash &&
        (baseAnalysis.contentHash || '') === (targetAnalysis.contentHash || ''),
      algorithmComparable:
        baseAnalysis.version === targetAnalysis.version &&
        baseAnalysis.configVersion === targetAnalysis.configVersion,
      categoryChanges: (targetAnalysis.scoreBreakdown || []).map((item) => {
        const before = (baseAnalysis.scoreBreakdown || []).find((entry) => entry.key === item.key);
        return {
          key: item.key,
          label: item.label,
          before: before?.score ?? null,
          after: item.score,
          change: before ? item.score - before.score : null,
        };
      }),
      sectionChanges: sectionKeys
        .map((key) => ({
          key,
          label: targetSections[key]?.label || baseSections[key]?.label || key,
          before: baseSections[key]?.status || 'missing',
          after: targetSections[key]?.status || 'missing',
          changed:
            (baseSections[key]?.status || 'missing') !== (targetSections[key]?.status || 'missing') ||
            compareEvidence(key),
        }))
        .filter((item) => item.changed),
      newSkills: [...targetSkills].filter((skill) => !baseSkills.has(skill)),
      removedSkills: [...baseSkills].filter((skill) => !targetSkills.has(skill)),
      descriptionChanges: ['projects', 'experience', 'internships']
        .filter((key) => compareEvidence(key))
        .map((key) => ({
          key,
          label: targetSections[key]?.label || baseSections[key]?.label || key,
          before: (baseSections[key]?.evidence || '').slice(0, 220),
          after: (targetSections[key]?.evidence || '').slice(0, 220),
        })),
      newFindings: (targetAnalysis.findings || [])
        .filter((finding) => !baseFindings.has(finding.id))
        .map((finding) => finding.title),
      resolvedFindings: (baseAnalysis.findings || [])
        .filter((finding) => !(targetAnalysis.findings || []).some((item) => item.id === finding.id))
        .map((finding) => finding.title),
      remainingWeaknesses: (targetAnalysis.findings || []).map((finding) => finding.title),
      note: 'Scores are directly comparable only when the score change and algorithm versions match.',
    };

    return res.json({ comparison });
  } catch (error) {
    return next(error);
  }
};
