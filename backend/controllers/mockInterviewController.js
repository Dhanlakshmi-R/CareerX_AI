import mongoose from 'mongoose';
import MockInterview from '../models/MockInterview.js';
import InterviewPreparation from '../models/InterviewPreparation.js';
import {
  COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
  COMPANY_INTELLIGENCE_LIMITS,
  DIFFICULTIES,
  INTERVIEW_TYPE_IDS,
  LIMITATION_NOTE,
} from '../config/companyIntelligence.js';
import {
  buildPreparation,
  pickMockQuestions,
  toMockInterviewResponse,
} from '../services/interviewPreparationService.js';
import { buildPerformanceReport, evaluateAnswer } from '../services/answerEvaluationService.js';
import { companyQuestionRecords, mergeCompanyQuestions } from '../services/interviewQuestionService.js';
import { getCompanyByKey } from '../services/companyService.js';

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const clean = (value, max = 240) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const isValidId = (id) => mongoose.isValidObjectId(id);
const validationError = (res, message, status = 400) => res.status(status).json({ success: false, message });

const normalizeType = (value) => {
  const type = clean(value, 40).toLowerCase();
  return INTERVIEW_TYPE_IDS.includes(type) ? type : 'technical';
};

const normalizeDifficulty = (value) => {
  const difficulty = clean(value, 40);
  return DIFFICULTIES.includes(difficulty) ? difficulty : 'Intermediate';
};

const clampQuestionCount = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 5;
  return Math.max(
    COMPANY_INTELLIGENCE_LIMITS.minQuestionsPerInterview,
    Math.min(COMPANY_INTELLIGENCE_LIMITS.maxQuestionsPerInterview, Math.round(number))
  );
};

/**
 * Resolves the question pool for a new mock interview. A saved preparation is
 * preferred; otherwise the same deterministic preparation is built in memory
 * from the company + role baseline. Nothing is written to the preparation
 * collection in that second path.
 */
const resolveQuestionSource = async ({ userId, body }) => {
  const preparationId = clean(body.preparationId, 80);
  if (preparationId) {
    if (!isValidId(preparationId)) {
      return { error: 'Invalid preparation identifier.' };
    }
    const preparation = await InterviewPreparation.findOne({
      _id: preparationId,
      user: userId,
    }).lean();
    if (!preparation) return { error: 'Preparation workspace not found.', status: 404 };
    const companyQuestions = await companyQuestionRecords(preparation.company);
    preparation.questionBank = mergeCompanyQuestions(
      preparation.questionBank || [],
      companyQuestions
    );
    return { preparation };
  }

  const companyKey = clean(body.companyId || body.companySlug || body.company, 160);
  const roleId = clean(body.roleId, 80);
  const targetRole = clean(body.targetRole || body.role, COMPANY_INTELLIGENCE_LIMITS.maxRoleChars);
  if (!companyKey) {
    return { error: 'Select a preparation workspace or a company before starting a mock interview.' };
  }
  const company = await getCompanyByKey(userId, companyKey);
  if (!company) return { error: 'Company not found.', status: 404 };

  const preparation = buildPreparation({ company, roleId, targetRole });
  const companyQuestions = await companyQuestionRecords(company._id);
  preparation.questionBank = mergeCompanyQuestions(preparation.questionBank || [], companyQuestions);
  return {
    preparation: {
      ...preparation,
      _id: null,
      company: company._id,
      companySnapshot: preparation.companySnapshot,
      preparationProgress: [],
    },
    company,
    transient: true,
  };
};

const toSession = (interview) => {
  const value = interview?.toObject ? interview.toObject() : interview;
  const base = toMockInterviewResponse(value, {
    includeReport: value.status === 'completed',
  });
  const answered = (value.submittedAnswers || []).filter((entry) => String(entry.answer || '').trim()).length;
  if (value.status === 'completed') {
    return {
      ...base,
      progress: {
        answered,
        total: value.questionCount || (value.questions || []).length,
      },
    };
  }
  const index = value.currentQuestionIndex || 0;
  const currentQuestion = base.questions[index] || null;
  return {
    ...base,
    questions: undefined,
    currentQuestion,
    progress: {
      answered,
      total: value.questionCount || (value.questions || []).length,
      currentIndex: index,
    },
  };
};

const toHistorySummary = (interview) => {
  const value = interview?.toObject ? interview.toObject() : interview;
  return {
    id: String(value._id || value.id || ''),
    companyId: value.company ? String(value.company) : String(value.companySnapshot?.id || ''),
    companyName: value.companySnapshot?.name || '',
    companySlug: value.companySnapshot?.slug || '',
    roleId: value.roleId || '',
    targetRole: value.targetRole || '',
    interviewType: value.interviewType,
    difficulty: value.difficulty,
    questionCount: value.questionCount || 0,
    answeredCount: (value.submittedAnswers || []).filter((entry) => String(entry.answer || '').trim()).length,
    status: value.status,
    overallScore: value.overallScore,
    evaluationEngine: value.evaluationEngine,
    aiGenerated: Boolean(value.aiGenerated),
    startedAt: value.startedAt,
    completedAt: value.completedAt,
    createdAt: value.createdAt,
  };
};

const finalizeInterview = (interview) => {
  const report = buildPerformanceReport(interview);
  interview.performanceReport = report;
  interview.overallScore = report.overallScore;
  interview.status = 'completed';
  interview.completedAt = new Date();
  interview.limitationNote = LIMITATION_NOTE;
  return report;
};

export const createMockInterview = async (req, res, next) => {
  try {
    const body = isObject(req.body) ? req.body : {};
    const interviewType = normalizeType(body.interviewType || body.type);
    const difficulty = normalizeDifficulty(body.difficulty);
    const questionCount = clampQuestionCount(body.questionCount || body.count);
    const source = await resolveQuestionSource({ userId: req.user._id, body });
    if (source.error) return validationError(res, source.error, source.status || 400);

    const preparation = source.preparation;
    const questions = pickMockQuestions({
      preparation,
      interviewType,
      difficulty,
      count: questionCount,
      rotation: Number(body.rotation) || 0,
    });
    if (!questions.length) {
      return validationError(
        res,
        'No practice questions are available for that combination. Choose another interview type or role.',
        409
      );
    }

    const interview = await MockInterview.create({
      user: req.user._id,
      preparation: preparation._id || null,
      company: preparation.company || source.company?._id || null,
      companySnapshot: preparation.companySnapshot || {},
      roleId: preparation.roleId || '',
      targetRole: preparation.targetRole || 'Target Role',
      interviewType,
      difficulty,
      questionCount: questions.length,
      questions,
      currentQuestionIndex: 0,
      submittedAnswers: [],
      overallScore: null,
      performanceReport: {},
      evaluationEngine: 'rule-based',
      algorithmVersion: COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
      aiGenerated: false,
      status: 'in-progress',
      startedAt: new Date(),
      completedAt: null,
      limitationNote: LIMITATION_NOTE,
    });

    return res.status(201).json({
      success: true,
      interview: toSession(interview),
      message:
        'Mock interview created. Questions are selected from the preparation question bank and are not actual company questions.',
    });
  } catch (error) {
    return next(error);
  }
};

export const listMockInterviews = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    const companyId = clean(req.query.companyId, 80);
    if (companyId && isValidId(companyId)) filter.company = companyId;
    const status = clean(req.query.status, 20);
    if (['in-progress', 'completed'].includes(status)) filter.status = status;
    const preparationId = clean(req.query.preparationId, 80);
    if (preparationId && isValidId(preparationId)) filter.preparation = preparationId;

    const interviews = await MockInterview.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(COMPANY_INTELLIGENCE_LIMITS.historyLimit)
      .lean();

    return res.json({
      success: true,
      interviews: interviews.map(toHistorySummary),
      count: interviews.length,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMockInterview = async (req, res, next) => {
  try {
    if (!isValidId(req.params.interviewId)) {
      return validationError(res, 'Invalid mock interview identifier.');
    }
    const interview = await MockInterview.findOne({
      _id: req.params.interviewId,
      user: req.user._id,
    });
    if (!interview) return validationError(res, 'Mock interview not found.', 404);
    return res.json({ success: true, interview: toSession(interview) });
  } catch (error) {
    return next(error);
  }
};

export const submitAnswer = async (req, res, next) => {
  try {
    if (!isValidId(req.params.interviewId)) {
      return validationError(res, 'Invalid mock interview identifier.');
    }
    const body = isObject(req.body) ? req.body : {};
    const questionId = clean(body.questionId, 200);
    const answer = String(body.answer ?? '')
      .replace(/\r\n/g, '\n')
      .trim()
      .slice(0, COMPANY_INTELLIGENCE_LIMITS.maxAnswerChars);
    if (!questionId) return validationError(res, 'Select the question you are answering.');
    if (!answer) return validationError(res, 'Write an answer before submitting.');

    const interview = await MockInterview.findOne({
      _id: req.params.interviewId,
      user: req.user._id,
    });
    if (!interview) return validationError(res, 'Mock interview not found.', 404);
    if (interview.status === 'completed') {
      return validationError(res, 'This mock interview is already completed and its results cannot be modified.', 409);
    }

    const index = interview.questions.findIndex((question) => question.id === questionId);
    if (index === -1) return validationError(res, 'That question does not belong to this mock interview.', 404);
    if (index !== interview.currentQuestionIndex) {
      return validationError(res, 'Answer the current question before moving on.', 409);
    }
    if (interview.submittedAnswers.some((entry) => entry.questionId === questionId)) {
      return validationError(res, 'This question has already been answered.', 409);
    }

    const question = interview.questions[index];
    const evaluation = evaluateAnswer({ question, answer });

    interview.submittedAnswers.push({
      questionId,
      answer,
      submittedAt: new Date(),
      evaluation,
    });
    interview.currentQuestionIndex = index + 1;

    let report = null;
    if (interview.currentQuestionIndex >= interview.questions.length) {
      report = finalizeInterview(interview);
    }
    await interview.save();

    return res.json({
      success: true,
      feedback: evaluation,
      interview: toSession(interview),
      completed: interview.status === 'completed',
      ...(report ? { report } : {}),
    });
  } catch (error) {
    return next(error);
  }
};

export const completeMockInterview = async (req, res, next) => {
  try {
    if (!isValidId(req.params.interviewId)) {
      return validationError(res, 'Invalid mock interview identifier.');
    }
    const interview = await MockInterview.findOne({
      _id: req.params.interviewId,
      user: req.user._id,
    });
    if (!interview) return validationError(res, 'Mock interview not found.', 404);
    if (interview.status === 'completed') {
      return res.json({
        success: true,
        interview: toSession(interview),
        report: interview.performanceReport || {},
        alreadyCompleted: true,
      });
    }
    if (!interview.submittedAnswers.length) {
      return validationError(res, 'Answer at least one question before completing the mock interview.', 400);
    }

    const report = finalizeInterview(interview);
    await interview.save();
    return res.json({ success: true, interview: toSession(interview), report });
  } catch (error) {
    return next(error);
  }
};

export const deleteMockInterview = async (req, res, next) => {
  try {
    if (!isValidId(req.params.interviewId)) {
      return validationError(res, 'Invalid mock interview identifier.');
    }
    const deleted = await MockInterview.findOneAndDelete({
      _id: req.params.interviewId,
      user: req.user._id,
    });
    if (!deleted) return validationError(res, 'Mock interview not found.', 404);
    return res.json({ success: true, message: 'Mock interview removed.' });
  } catch (error) {
    return next(error);
  }
};
