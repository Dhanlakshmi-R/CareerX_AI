import Profile from '../models/Profile.js';
import Resume from '../models/Resume.js';
import JobMatch from '../models/JobMatch.js';
import SkillGapAnalysis from '../models/SkillGapAnalysis.js';
import LearningProgress from '../models/LearningProgress.js';
import InterviewPreparation from '../models/InterviewPreparation.js';
import MockInterview from '../models/MockInterview.js';
import { mergeProgress } from './skillGapService.js';

/**
 * Career Dashboard aggregation.
 *
 * Everything here is derived from existing module records. No dashboard value
 * is stored separately and no demo or placeholder metric is generated. A module
 * the student has not used is reported as unavailable instead of as zero.
 */

const HISTORY_LIMITS = Object.freeze({
  resumes: 50,
  matches: 100,
  skillGapAnalyses: 30,
  learningProgress: 2000,
  preparations: 50,
  interviews: 50,
});

const INDICATORS = Object.freeze([
  { key: 'resume', label: 'Resume quality', module: 'Resume Analyzer' },
  { key: 'jobMatch', label: 'Job match average', module: 'Job Description Matcher' },
  { key: 'skillCoverage', label: 'Skill coverage', module: 'Skill Gap Analysis' },
  { key: 'learning', label: 'Learning roadmap', module: 'Skill Gap Analysis' },
  { key: 'interview', label: 'Mock interview average', module: 'Interview Preparation' },
]);

const OVERALL_FORMULA =
  'Overall preparation is the unweighted average of the indicators that currently have data: the latest resume analysis score, the average saved job-match score, skill coverage (strong required skills divided by assessed required skills), current learning-roadmap completion, and the average completed mock-interview score. Modules without data are excluded, not treated as zero.';

const OVERALL_NOTE =
  'This is a preparation summary built only from your saved module results. It is not a prediction of hiring outcomes. Resume quality, job match, skill coverage, roadmap completion and interview practice measure different things, so compare the indicator values as well as the average.';

const plain = (value) => (value && typeof value.toObject === 'function' ? value.toObject() : value);

const finiteNumber = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const round = (value) => (Number.isFinite(value) ? Math.round(value) : null);

const average = (values) => {
  const usable = values.map(finiteNumber).filter((value) => value !== null);
  if (!usable.length) return null;
  return usable.reduce((sum, value) => sum + value, 0) / usable.length;
};

const dateValue = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const firstName = (value) => String(value || '').trim().split(/\s+/)[0] || '';

const dedupeById = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    if (!item || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

const scoreBand = (score) => {
  if (score === null) return 'Not scored';
  if (score >= 80) return '80–100';
  if (score >= 60) return '60–79';
  if (score >= 40) return '40–59';
  if (score >= 20) return '20–39';
  return '0–19';
};

/* -------------------------------------------------------------------------- */
/* Resume progress                                                            */
/* -------------------------------------------------------------------------- */

const buildResumeSection = (resumes) => {
  const analyzed = resumes.filter(
    (resume) => resume.analysis && finiteNumber(resume.analysis.overallScore) !== null
  );

  const history = analyzed.map((resume, index) => ({
    id: String(resume._id),
    resumeId: String(resume._id),
    fileName: resume.originalFileName || `Resume ${index + 1}`,
    score: round(resume.analysis.overallScore),
    assessment: resume.analysis.assessment || '',
    analyzedAt: dateValue(resume.analysis.analyzedAt || resume.updatedAt || resume.createdAt),
    createdAt: dateValue(resume.createdAt),
    topWeakness: (resume.analysis.weaknesses || [])[0] || '',
    topRecommendation:
      resume.analysis.recommendationDetails?.[0]?.title ||
      (resume.analysis.recommendations || [])[0] ||
      '',
  }));

  const latest = history.length ? history[history.length - 1] : null;
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const improvement = latest && previous ? latest.score - previous.score : null;
  const trend =
    improvement === null
      ? 'not-enough-data'
      : improvement > 0
        ? 'improving'
        : improvement < 0
          ? 'declining'
          : 'stable';

  return {
    hasData: Boolean(latest),
    totalUploaded: resumes.length,
    totalAnalyzed: history.length,
    latest,
    previous,
    improvement,
    trend,
    history,
    chart: history.map((entry, index) => ({
      name: `Analysis ${index + 1}`,
      shortName: `#${index + 1}`,
      score: entry.score,
      date: entry.analyzedAt,
      fileName: entry.fileName,
    })),
  };
};

/* -------------------------------------------------------------------------- */
/* Job match progress                                                         */
/* -------------------------------------------------------------------------- */

const buildJobSection = (matches) => {
  const history = matches.map((match) => ({
    id: String(match._id),
    matchId: String(match._id),
    jobTitle: match.jobTitle || 'Saved job',
    companyName: match.companyName || '',
    score: finiteNumber(match.overallScore),
    assessment: match.assessment || '',
    insufficientInformation: Boolean(match.insufficientInformation),
    createdAt: dateValue(match.createdAt),
    missingRequirements: (match.missingRequirements || [])
      .slice(0, 3)
      .map((item) => item.requirement || ''),
    topRecommendation: match.recommendations?.[0]?.action || '',
  }));

  const scored = history.filter((entry) => entry.score !== null);
  const averageScore = round(average(scored.map((entry) => entry.score)));
  const bestMatch =
    scored.length > 0
      ? [...scored].sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || String(b.createdAt).localeCompare(String(a.createdAt)))[0]
      : null;

  const distribution = [
    { range: '0–19', min: 0, max: 19, count: 0 },
    { range: '20–39', min: 20, max: 39, count: 0 },
    { range: '40–59', min: 40, max: 59, count: 0 },
    { range: '60–79', min: 60, max: 79, count: 0 },
    { range: '80–100', min: 80, max: 100, count: 0 },
  ];
  for (const entry of scored) {
    const bucket =
      distribution.find((item) => entry.score >= item.min && entry.score <= item.max) ||
      distribution[distribution.length - 1];
    bucket.count += 1;
  }

  return {
    hasData: history.length > 0,
    totalSaved: history.length,
    scoredCount: scored.length,
    unscoredCount: history.length - scored.length,
    averageScore,
    bestMatch,
    distribution,
    recent: [...history].slice(-5).reverse(),
    history,
    chart: distribution.map((item) => ({ name: item.range, matches: item.count })),
  };
};

/* -------------------------------------------------------------------------- */
/* Skill development                                                          */
/* -------------------------------------------------------------------------- */

const gapEntry = (item) => ({
  id: item.id || '',
  name: item.name || '',
  category: item.category || 'Technical',
  group: item.group || '',
  groupLabel: item.groupLabel || '',
  importance: item.importance || 'required',
  priority: item.priority || 'Medium',
  status: item.status || 'Missing',
  whyItMatters: item.whyItMatters || item.reason || '',
  developmentSuggestion: item.developmentSuggestion || '',
  evidence: item.evidence || '',
});

const emptySkillSection = () => ({
  hasData: false,
  analysisId: '',
  targetRole: '',
  summary: '',
  totalIdentifiedSkills: 0,
  totalGaps: 0,
  highPriorityGapCount: 0,
  highPriorityGaps: [],
  missingSkills: [],
  developingSkills: [],
  strongSkills: [],
  skillCoverage: null,
  roadmap: {
    totalItems: 0,
    completed: 0,
    inProgress: 0,
    notStarted: 0,
    completionPercent: 0,
    stages: [],
    chart: [],
  },
  allTimeCompletedTasks: 0,
  tasks: [],
  nextTasks: [],
  categoryDistribution: [],
  analyzedAt: null,
});

const buildSkillSection = (analyses, progressRecords) => {
  const latest = analyses.length ? analyses[analyses.length - 1] : null;
  if (!latest) return emptySkillSection();

  const records = progressRecords.filter(
    (record) => String(record.analysis) === String(latest._id)
  );
  const merged = mergeProgress(latest, records);
  const roadmap = merged.roadmap || { stages: [] };

  const stages = (roadmap.stages || []).map((stage, index) => {
    const items = stage.items || [];
    const completed = items.filter((item) => item.completionStatus === 'Completed').length;
    const inProgress = items.filter((item) => item.completionStatus === 'In Progress').length;
    const notStarted = items.length - completed - inProgress;
    return {
      id: stage.id || `stage-${index + 1}`,
      title: stage.title || `Stage ${index + 1}`,
      description: stage.description || '',
      total: items.length,
      completed,
      inProgress,
      notStarted,
      completionPercent: items.length ? Math.round((completed / items.length) * 100) : 0,
    };
  });

  const allItems = (roadmap.stages || []).flatMap((stage) =>
    (stage.items || []).map((item) => ({
      id: item.id,
      stageId: item.stageId || '',
      stageTitle: item.stageTitle || stage.title || '',
      skill: item.skill || '',
      topic: item.topic || 'Learning task',
      priority: item.priority || 'Medium',
      estimatedDuration: item.estimatedDuration || '',
      status: item.completionStatus || 'Not Started',
      notes: item.notes || '',
      completedAt: dateValue(item.completedAt),
    }))
  );

  const inProgress = allItems.filter((item) => item.status === 'In Progress');
  const notStarted = allItems.filter((item) => item.status === 'Not Started');
  const nextTasks = [...inProgress, ...notStarted]
    .sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
    })
    .slice(0, 5);

  const prioritizedGaps = Array.isArray(latest.prioritizedGaps)
    ? latest.prioritizedGaps
    : [];
  const highPriorityGaps = prioritizedGaps
    .filter((item) => item.priority === 'High')
    .map(gapEntry)
    .slice(0, 8);

  const missingSkills = (latest.missingSkills || []).map(gapEntry);
  const developingSkills = (latest.developingSkills || []).map(gapEntry);
  const strongSkills = (latest.strongSkills || []).map(gapEntry);

  const metrics = latest.metrics || {};
  const strongCount = finiteNumber(metrics.strongCount) ?? strongSkills.length;
  const missingCount = finiteNumber(metrics.missingCount) ?? missingSkills.length;
  const developingCount = finiteNumber(metrics.developingCount) ?? developingSkills.length;
  const assessedCount = strongCount + missingCount + developingCount;
  const skillCoverage = assessedCount ? Math.round((strongCount / assessedCount) * 100) : null;

  return {
    hasData: true,
    analysisId: String(latest._id),
    targetRole: latest.targetRole || '',
    roleId: latest.roleId || '',
    summary: latest.summary || '',
    analyzedAt: dateValue(latest.createdAt),
    totalIdentifiedSkills: finiteNumber(metrics.totalIdentifiedSkills) ?? 0,
    totalGaps:
      finiteNumber(metrics.totalGaps) ?? missingSkills.length + developingSkills.length,
    highPriorityGapCount:
      finiteNumber(metrics.highPriorityGaps) ?? highPriorityGaps.length,
    highPriorityGaps,
    missingSkills: missingSkills.slice(0, 12),
    developingSkills: developingSkills.slice(0, 12),
    strongSkills: strongSkills.slice(0, 12),
    skillCoverage,
    roadmap: {
      totalItems: roadmap.totalItems ?? allItems.length,
      completed: roadmap.completed ?? 0,
      inProgress: roadmap.inProgress ?? 0,
      notStarted: roadmap.notStarted ?? 0,
      completionPercent: roadmap.completionPercent ?? 0,
      stages,
      chart: stages.map((stage) => ({
        name: stage.title.replace(/^Stage\s*\d+\s*[–-]\s*/i, ''),
        completed: stage.completed,
        inProgress: stage.inProgress,
        notStarted: stage.notStarted,
      })),
    },
    allTimeCompletedTasks: progressRecords.filter((record) => record.status === 'Completed').length,
    tasks: allItems,
    nextTasks,
    categoryDistribution: (metrics.categoryDistribution || []).map((item) => ({
      category: item.category || '',
      identified: item.identified || 0,
      missing: item.missing || 0,
      developing: item.developing || 0,
      gapCount: item.gapCount || 0,
    })),
  };
};

/* -------------------------------------------------------------------------- */
/* Interview preparation                                                      */
/* -------------------------------------------------------------------------- */

const emptyInterviewSection = () => ({
  hasData: false,
  companiesExplored: 0,
  preparations: 0,
  preparationTopicsTotal: 0,
  preparationTopicsCompleted: 0,
  preparationTopicsInProgress: 0,
  preparationCompletionPercent: 0,
  mockInterviewsAttempted: 0,
  mockInterviewsCompleted: 0,
  mockInterviewsInProgress: 0,
  averageScore: null,
  recent: [],
  history: [],
  strongCategories: [],
  weakCategories: [],
  interviewTypes: [],
  latestInProgress: null,
  preparationList: [],
  chart: [],
});

const interviewSummary = (interview) => ({
  id: String(interview._id),
  interviewId: String(interview._id),
  companyId: String(interview.company || interview.companySnapshot?.id || ''),
  companyName: interview.companySnapshot?.name || '',
  companySlug: interview.companySnapshot?.slug || '',
  roleId: interview.roleId || '',
  targetRole: interview.targetRole || '',
  interviewType: interview.interviewType || 'technical',
  difficulty: interview.difficulty || 'Intermediate',
  questionCount: interview.questionCount || 0,
  status: interview.status,
  score: finiteNumber(interview.overallScore),
  strongAreas: interview.performanceReport?.strongAreas || [],
  weakAreas: interview.performanceReport?.weakAreas || [],
  startedAt: dateValue(interview.startedAt || interview.createdAt),
  completedAt: dateValue(interview.completedAt),
  createdAt: dateValue(interview.createdAt),
});

const buildInterviewSection = (preparations, interviews) => {
  const preparationMap = new Map();
  for (const preparation of preparations) {
    const companyId = String(preparation.company || preparation.companySnapshot?.id || '');
    const roleId = preparation.roleId || preparation.targetRole || '';
    const key = `${companyId}:${roleId}`;
    preparationMap.set(key, preparation);
  }
  const currentPreparations = [...preparationMap.values()];
  const companies = new Set(
    currentPreparations
      .map((preparation) => String(preparation.company || preparation.companySnapshot?.id || ''))
      .filter(Boolean)
  );

  const preparationTopicsTotal = currentPreparations.reduce(
    (total, preparation) => total + (preparation.counts?.totalTopics || 0),
    0
  );
  const preparationTopicsCompleted = currentPreparations.reduce(
    (total, preparation) => total + (preparation.counts?.completedTopics || 0),
    0
  );
  const preparationTopicsInProgress = currentPreparations.reduce(
    (total, preparation) => total + (preparation.counts?.inProgressTopics || 0),
    0
  );

  const history = interviews.map(interviewSummary);
  const completed = history.filter((entry) => entry.status === 'completed');
  const scored = completed.filter((entry) => entry.score !== null);
  const inProgress = history.filter((entry) => entry.status === 'in-progress');
  const averageScore = round(average(scored.map((entry) => entry.score)));

  const categoryTotals = new Map();
  for (const interview of interviews) {
    if (interview.status !== 'completed') continue;
    const categories = interview.performanceReport?.performanceByCategory || [];
    for (const entry of categories) {
      if (!entry.category || finiteNumber(entry.score) === null) continue;
      const existing = categoryTotals.get(entry.category) || { category: entry.category, total: 0, count: 0 };
      existing.total += entry.score;
      existing.count += 1;
      categoryTotals.set(entry.category, existing);
    }
  }
  const categoryScores = [...categoryTotals.values()]
    .map((entry) => ({
      category: entry.category,
      score: Math.round(entry.total / entry.count),
      attempts: entry.count,
    }))
    .sort((a, b) => b.score - a.score);

  const strongCategories = categoryScores.slice(0, 3);
  const weakCategories = [...categoryScores]
    .sort((a, b) => a.score - b.score)
    .slice(0, categoryScores.length > 1 ? 3 : 0);

  const interviewTypes = [...new Set(history.map((entry) => entry.interviewType))]
    .map((type) => ({
      type,
      count: history.filter((entry) => entry.interviewType === type).length,
    }))
    .sort((a, b) => b.count - a.count);

  const latestInProgress = [...inProgress].sort((a, b) =>
    String(b.startedAt).localeCompare(String(a.startedAt))
  )[0] || null;

  const preparationList = currentPreparations.map((preparation) => ({
    id: String(preparation._id),
    companyName: preparation.companySnapshot?.name || '',
    companySlug: preparation.companySnapshot?.slug || '',
    roleId: preparation.roleId || '',
    targetRole: preparation.targetRole || '',
    totalTopics: preparation.counts?.totalTopics || 0,
    completedTopics: preparation.counts?.completedTopics || 0,
    inProgressTopics: preparation.counts?.inProgressTopics || 0,
    completionPercent: preparation.counts?.topicCompletionPercent || 0,
    updatedAt: dateValue(preparation.updatedAt),
  }));

  const chronological = [...completed].sort((a, b) =>
    String(a.completedAt || a.createdAt).localeCompare(String(b.completedAt || b.createdAt))
  );

  return {
    hasData: history.length > 0 || currentPreparations.length > 0,
    companiesExplored: companies.size,
    preparations: currentPreparations.length,
    preparationTopicsTotal,
    preparationTopicsCompleted,
    preparationTopicsInProgress,
    preparationCompletionPercent: preparationTopicsTotal
      ? Math.round((preparationTopicsCompleted / preparationTopicsTotal) * 100)
      : 0,
    mockInterviewsAttempted: history.length,
    mockInterviewsCompleted: completed.length,
    mockInterviewsInProgress: inProgress.length,
    averageScore,
    recent: [...completed].slice(-5).reverse(),
    history: [...completed].reverse(),
    strongCategories,
    weakCategories,
    interviewTypes,
    latestInProgress,
    preparationList,
    chart: chronological.map((entry, index) => ({
      name: `Interview ${index + 1}`,
      shortName: `#${index + 1}`,
      score: entry.score,
      date: entry.completedAt,
      companyName: entry.companyName,
    })),
  };
};

/* -------------------------------------------------------------------------- */
/* Career goal and overview                                                   */
/* -------------------------------------------------------------------------- */

const resolveCareerGoal = ({ profile, analyses, preparations, interviews, matches }) => {
  const latestAnalysis = analyses.length ? analyses[analyses.length - 1] : null;
  if (latestAnalysis?.targetRole) {
    return {
      title: latestAnalysis.targetRole,
      roleId: latestAnalysis.roleId || '',
      source: 'Skill Gap Analysis',
      companyName: '',
      updatedAt: dateValue(latestAnalysis.createdAt),
    };
  }

  const latestPreparation = preparations.length ? preparations[preparations.length - 1] : null;
  if (latestPreparation?.targetRole) {
    return {
      title: latestPreparation.targetRole,
      roleId: latestPreparation.roleId || '',
      source: 'Interview preparation',
      companyName: latestPreparation.companySnapshot?.name || '',
      updatedAt: dateValue(latestPreparation.updatedAt || latestPreparation.createdAt),
    };
  }

  const latestInterview = interviews.length ? interviews[interviews.length - 1] : null;
  if (latestInterview?.targetRole) {
    return {
      title: latestInterview.targetRole,
      roleId: latestInterview.roleId || '',
      source: 'Mock interview',
      companyName: latestInterview.companySnapshot?.name || '',
      updatedAt: dateValue(latestInterview.createdAt),
    };
  }

  const latestMatch = matches.length ? matches[matches.length - 1] : null;
  if (latestMatch?.jobTitle) {
    return {
      title: latestMatch.jobTitle,
      roleId: '',
      source: 'Latest job match',
      companyName: latestMatch.companyName || '',
      updatedAt: dateValue(latestMatch.createdAt),
    };
  }

  const interest = (profile?.interests || []).find((value) => String(value || '').trim());
  if (interest) {
    return {
      title: String(interest).trim(),
      roleId: '',
      source: 'Profile career interests',
      companyName: '',
      updatedAt: dateValue(profile.updatedAt),
    };
  }

  return null;
};

const buildOverall = ({ resume, jobs, skills, interview }) => {
  const values = {
    resume: resume.latest?.score ?? null,
    jobMatch: jobs.averageScore ?? null,
    skillCoverage: skills.hasData ? skills.skillCoverage : null,
    learning: skills.hasData && skills.roadmap.totalItems > 0 ? skills.roadmap.completionPercent : null,
    interview: interview.averageScore ?? null,
  };

  const breakdown = INDICATORS.map((indicator) => {
    const score = finiteNumber(values[indicator.key]);
    return {
      ...indicator,
      score,
      available: score !== null,
    };
  });

  const available = breakdown.filter((item) => item.available);
  const overallScore = round(average(available.map((item) => item.score)));

  return {
    score: overallScore,
    available: available.length > 0,
    availableCount: available.length,
    totalIndicators: INDICATORS.length,
    breakdown,
    formula: OVERALL_FORMULA,
    note: OVERALL_NOTE,
  };
};

const buildCounts = ({ resume, jobs, skills, interview }) => ({
  resumesUploaded: resume.totalUploaded,
  resumesAnalyzed: resume.totalAnalyzed,
  jobMatches: jobs.totalSaved,
  jobMatchesScored: jobs.scoredCount,
  skillGaps: skills.totalGaps,
  highPriorityGaps: skills.highPriorityGapCount,
  learningTasksCompleted: skills.allTimeCompletedTasks,
  learningTasksCompletedCurrent: skills.roadmap.completed,
  mockInterviewsAttempted: interview.mockInterviewsAttempted,
  mockInterviewsCompleted: interview.mockInterviewsCompleted,
  companiesExplored: interview.companiesExplored,
  preparationTopicsCompleted: interview.preparationTopicsCompleted,
});

/* -------------------------------------------------------------------------- */
/* Recommendations                                                            */
/* -------------------------------------------------------------------------- */

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

const buildRecommendations = ({ overview, resume, jobs, skills, interview }) => {
  const recommendations = [];
  const modules = new Set();

  const add = (entry) => {
    if (!entry || modules.has(entry.module)) return;
    modules.add(entry.module);
    recommendations.push({
      id: `${entry.module}-${recommendations.length + 1}`,
      priority: entry.priority || 'medium',
      module: entry.module,
      title: entry.title,
      description: entry.description,
      action: entry.action,
      href: entry.href,
      evidence: entry.evidence || '',
    });
  };

  const goalTitle = overview.careerGoal?.title || '';

  // Resume
  if (!resume.hasData) {
    add({
      module: 'resume',
      priority: 'high',
      title: 'Analyse your resume to unlock a real baseline',
      description:
        'Upload a PDF or DOCX in the Resume Analyzer. Your score, strengths and fixes will then appear here and in every other module.',
      action: 'Open Resume Analyzer',
      href: '/resume',
      evidence: 'No analysed resume yet',
    });
  } else if (resume.latest.score < 70) {
    const weakness = resume.latest.topWeakness || 'the highest-priority fix in your latest analysis';
    add({
      module: 'resume',
      priority: resume.latest.score < 50 ? 'high' : 'medium',
      title: `Raise your resume score from ${resume.latest.score}/100`,
      description: `Your latest analysis points to ${weakness.toLowerCase()}. Improve that evidence, then re-analyse the same file to compare fairly.`,
      action: 'Review resume fixes',
      href: '/resume',
      evidence: `Latest score ${resume.latest.score}/100`,
    });
  } else {
    add({
      module: 'resume',
      priority: 'low',
      title: 'Keep your strongest resume version ready',
      description: `Your latest analysis scored ${resume.latest.score}/100. Before matching a new job, tailor the summary and project bullets to that job description instead of rewriting the whole resume.`,
      action: 'Open Resume Analyzer',
      href: '/resume',
      evidence: `Latest score ${resume.latest.score}/100`,
    });
  }

  // Job matching
  const latestScoredMatch = [...jobs.history].reverse().find((entry) => entry.score !== null);
  if (!jobs.hasData) {
    add({
      module: 'jobs',
      priority: 'high',
      title: 'Compare your resume with a real job description',
      description:
        'Paste a target job description in the Job Matcher. You will see the exact requirements your resume already supports and the ones it does not.',
      action: 'Open Job Matcher',
      href: '/ats',
      evidence: 'No saved job matches yet',
    });
  } else if (latestScoredMatch?.missingRequirements?.length) {
    const requirement = latestScoredMatch.missingRequirements[0];
    const jobLabel = latestScoredMatch.jobTitle || 'your latest target job';
    add({
      module: 'jobs',
      priority: 'medium',
      title: `Add evidence for ${requirement}`,
      description: `${jobLabel}${latestScoredMatch.companyName ? ` at ${latestScoredMatch.companyName}` : ''} scored ${latestScoredMatch.score}/100, and ${requirement} is still missing from your resume evidence.`,
      action: 'Open the match report',
      href: `/ats?matchId=${latestScoredMatch.matchId}`,
      evidence: `Match score ${latestScoredMatch.score}/100`,
    });
  } else if (jobs.averageScore !== null && jobs.averageScore < 60) {
    add({
      module: 'jobs',
      priority: 'medium',
      title: 'Strengthen your job alignment',
      description: `Your saved job matches average ${jobs.averageScore}/100. Compare two recent reports and look for requirements that appear in both before changing your resume.`,
      action: 'Review match history',
      href: '/ats',
      evidence: `Average match score ${jobs.averageScore}/100`,
    });
  }

  // Skill gap
  if (!skills.hasData) {
    add({
      module: 'skills',
      priority: 'high',
      title: goalTitle ? `Find the skill gaps for ${goalTitle}` : 'Find your target-role skill gaps',
      description:
        'Run a Skill Gap Analysis against a saved job match or target role. It will identify missing and developing skills and build a four-stage learning roadmap.',
      action: 'Open Skill Gap Analysis',
      href: '/skill-gap',
      evidence: 'No skill gap analysis yet',
    });
  } else if (skills.highPriorityGaps.length) {
    const names = skills.highPriorityGaps.slice(0, 3).map((gap) => gap.name);
    add({
      module: 'skills',
      priority: 'high',
      title: `Start with ${names[0]}`,
      description: `${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} high priority for ${skills.targetRole || 'your target role'}. Work through one at a time and add truthful evidence after each practical exercise.`,
      action: 'Open the gap report',
      href: `/skill-gap?analysisId=${skills.analysisId}`,
      evidence: `${skills.highPriorityGapCount} high-priority gap${skills.highPriorityGapCount === 1 ? '' : 's'}`,
    });
  } else if (skills.totalGaps > 0) {
    add({
      module: 'skills',
      priority: 'medium',
      title: 'Strengthen your developing skills',
      description:
        skills.developingSkills.length > 0
          ? `${skills.developingSkills.slice(0, 3).map((gap) => gap.name).join(', ')} appear in your resume but need project or work evidence. Build one small example for the first skill.`
          : 'Your gap report still has items to work through. Start with the first roadmap task and record what you complete.',
      action: 'Open the gap report',
      href: `/skill-gap?analysisId=${skills.analysisId}`,
      evidence: `${skills.totalGaps} identified gap${skills.totalGaps === 1 ? '' : 's'}`,
    });
  }

  // Learning roadmap
  if (skills.hasData && skills.roadmap.totalItems > 0) {
    if (skills.roadmap.inProgress > 0) {
      const task = skills.nextTasks.find((item) => item.status === 'In Progress') || skills.nextTasks[0];
      add({
        module: 'learning',
        priority: 'medium',
        title: `Continue ${task.topic}`,
        description: `${task.topic} is already in progress in ${task.stageTitle}. Finish the activity and record the outcome before starting another task.`,
        action: 'Continue the roadmap',
        href: `/skill-gap?analysisId=${skills.analysisId}`,
        evidence: `${skills.roadmap.completed} of ${skills.roadmap.totalItems} tasks completed`,
      });
    } else if (skills.roadmap.notStarted > 0) {
      const task = skills.nextTasks[0];
      add({
        module: 'learning',
        priority: skills.roadmap.completionPercent === 0 ? 'high' : 'medium',
        title: `Start: ${task.topic}`,
        description: `${task.stageTitle} is the next unfinished part of your roadmap. ${task.skill ? `It targets ${task.skill}.` : ''} Complete the recommended activity and mark the task when it is genuinely done.`,
        action: 'Open the learning roadmap',
        href: `/skill-gap?analysisId=${skills.analysisId}`,
        evidence: `${skills.roadmap.completionPercent}% of the current roadmap completed`,
      });
    } else {
      add({
        module: 'learning',
        priority: 'low',
        title: 'Apply your completed roadmap',
        description:
          'Every current roadmap task is marked complete. Turn the strongest project into two truthful resume bullets, then re-run the Resume Analyzer.',
        action: 'Review your roadmap',
        href: `/skill-gap?analysisId=${skills.analysisId}`,
        evidence: `${skills.roadmap.totalItems} tasks completed`,
      });
    }
  }

  // Interview practice
  const interviewLink = (() => {
    const reference =
      interview.recent[0] ||
      interview.preparationList[0] ||
      interview.history[0] ||
      null;
    if (reference?.companySlug) {
      const params = new URLSearchParams();
      if (reference.roleId) params.set('roleId', reference.roleId);
      params.set('type', reference.interviewType || 'mixed');
      params.set('difficulty', reference.difficulty || 'Intermediate');
      params.set('count', '5');
      return `/companies/${reference.companySlug}/interview?${params.toString()}`;
    }
    return '/companies';
  })();

  if (!interview.hasData) {
    add({
      module: 'interview',
      priority: 'high',
      title: goalTitle ? `Practise a ${goalTitle} interview` : 'Complete your first mock interview',
      description:
        'Choose a company and role, answer one question at a time, and get rule-based feedback on relevance, structure, examples and missing concepts.',
      action: 'Explore companies',
      href: '/companies',
      evidence: 'No mock interviews yet',
    });
  } else if (interview.mockInterviewsInProgress > 0) {
    add({
      module: 'interview',
      priority: 'high',
      title: 'Finish your unfinished mock interview',
      description:
        'You have a mock interview in progress. Completing it will produce a saved performance report and make your average score meaningful.',
      action: 'Resume interview',
      href: interview.latestInProgress?.companySlug
        ? `/companies/${interview.latestInProgress.companySlug}/interview?interviewId=${interview.latestInProgress.interviewId}`
        : '/companies',
      evidence: `${interview.mockInterviewsInProgress} interview in progress`,
    });
  } else if (interview.weakCategories.length) {
    const weakest = interview.weakCategories[0];
    add({
      module: 'interview',
      priority: 'medium',
      title: `Practise ${weakest.category} answers`,
      description: `Across ${weakest.attempts} answered question${weakest.attempts === 1 ? '' : 's'}, ${weakest.category} averages ${weakest.score}/100. Rehearse one concrete example with a clear result before your next mock interview.`,
      action: 'Start a mock interview',
      href: interviewLink,
      evidence: `${interview.mockInterviewsCompleted} completed mock interview${interview.mockInterviewsCompleted === 1 ? '' : 's'}`,
    });
  } else if (interview.averageScore !== null) {
    add({
      module: 'interview',
      priority: 'low',
      title: 'Raise the difficulty of your next mock interview',
      description: `Your completed mock interviews average ${interview.averageScore}/100. Try the next difficulty level and focus on missing concepts rather than repeating the same questions.`,
      action: 'Start a mock interview',
      href: interviewLink,
      evidence: `Average mock score ${interview.averageScore}/100`,
    });
  }

  // Company preparation
  const incompletePreparation = [...interview.preparationList]
    .filter((preparation) => preparation.totalTopics > 0 && preparation.completedTopics < preparation.totalTopics)
    .sort((a, b) => (b.completedTopics / Math.max(1, b.totalTopics)) - (a.completedTopics / Math.max(1, a.totalTopics)))[0];
  if (incompletePreparation) {
    add({
      module: 'preparation',
      priority: 'low',
      title: `Continue preparing for ${incompletePreparation.companyName || 'your target company'}`,
      description: `${incompletePreparation.completedTopics} of ${incompletePreparation.totalTopics} preparation topics are complete${
        incompletePreparation.roleId ? ` for ${incompletePreparation.targetRole}` : ''
      }. Open the workspace and mark the next topic in progress.`,
      action: 'Open company workspace',
      href: `/companies/${incompletePreparation.companySlug}`,
      evidence: `${incompletePreparation.completionPercent}% of preparation topics completed`,
    });
  }

  return dedupeById(
    recommendations
      .sort((a, b) => (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1))
      .slice(0, 6)
  );
};

/* -------------------------------------------------------------------------- */
/* Public builder                                                             */
/* -------------------------------------------------------------------------- */

export const buildDashboardSnapshot = async (userId, user = null) => {
  const [profile, resumesDesc, matchesDesc, analysesDesc, progressRecords, preparationsDesc, interviewsDesc] =
    await Promise.all([
      Profile.findOne({ user: userId }).lean(),
      Resume.find({ user: userId })
        .select(
          'originalFileName analysisStatus createdAt updatedAt analysis.overallScore analysis.assessment analysis.analyzedAt analysis.weaknesses analysis.recommendations analysis.recommendationDetails'
        )
        .sort({ createdAt: -1, _id: -1 })
        .limit(HISTORY_LIMITS.resumes)
        .lean(),
      JobMatch.find({ user: userId })
        .select(
          'jobTitle companyName overallScore assessment insufficientInformation missingRequirements recommendations createdAt'
        )
        .sort({ createdAt: -1, _id: -1 })
        .limit(HISTORY_LIMITS.matches)
        .lean(),
      SkillGapAnalysis.find({ user: userId })
        .select(
          'targetRole roleId summary metrics prioritizedGaps missingSkills developingSkills strongSkills learningRoadmap createdAt updatedAt'
        )
        .sort({ createdAt: -1, _id: -1 })
        .limit(HISTORY_LIMITS.skillGapAnalyses)
        .lean(),
      LearningProgress.find({ user: userId })
        .select('analysis roadmapItemId stageId stageTitle taskTitle skill status notes startedAt completedAt createdAt')
        .sort({ createdAt: 1, _id: 1 })
        .limit(HISTORY_LIMITS.learningProgress)
        .lean(),
      InterviewPreparation.find({ user: userId })
        .select('company companySnapshot roleId targetRole counts createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .limit(HISTORY_LIMITS.preparations)
        .lean(),
      MockInterview.find({ user: userId })
        .select(
          'company companySnapshot roleId targetRole interviewType difficulty questionCount status overallScore performanceReport startedAt completedAt createdAt'
        )
        .sort({ createdAt: -1, _id: -1 })
        .limit(HISTORY_LIMITS.interviews)
        .lean(),
    ]);

  // Queries are newest-first for the limit; the dashboard presents history in
  // chronological order so trends read left to right.
  const resumes = resumesDesc.reverse();
  const matches = matchesDesc.reverse();
  const analyses = analysesDesc.reverse();
  const preparations = preparationsDesc.reverse();
  const interviews = interviewsDesc.reverse();

  const resume = buildResumeSection(resumes);
  const jobs = buildJobSection(matches);
  const skills = buildSkillSection(analyses, progressRecords);
  const interview = buildInterviewSection(preparations, interviews);
  const careerGoal = resolveCareerGoal({ profile, analyses, preparations, interviews, matches });
  const overall = buildOverall({ resume, jobs, skills, interview });
  const counts = buildCounts({ resume, jobs, skills, interview });
  const overview = { careerGoal, counts, overall };
  const recommendations = buildRecommendations({ overview, resume, jobs, skills, interview });

  return {
    generatedAt: new Date().toISOString(),
    user: {
      id: String(user?._id || userId),
      name: user?.name || user?.displayName || '',
      firstName: firstName(user?.name),
      email: user?.email || '',
    },
    hasProfile: Boolean(profile),
    careerGoal,
    overview,
    resume,
    jobs,
    skills,
    interview,
    recommendations,
  };
};

/** Compact overview used by the legacy dashboard endpoint. */
export const buildDashboardOverview = async (userId, user = null) => {
  const snapshot = await buildDashboardSnapshot(userId, user);
  return {
    generatedAt: snapshot.generatedAt,
    careerGoal: snapshot.careerGoal,
    overview: snapshot.overview,
    counts: snapshot.overview.counts,
  };
};

export { INDICATORS, OVERALL_FORMULA, OVERALL_NOTE, scoreBand };
