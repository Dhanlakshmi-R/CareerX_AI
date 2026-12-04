/**
 * Skill Gap Analysis configuration.
 *
 * This module is intentionally separate from the Resume Analyzer and the Job
 * Description Matcher. It reuses their persisted resume/job evidence but has its
 * own statuses, prioritisation and learning-roadmap generation.
 */
export const SKILL_GAP_ENGINE = 'rule-based';
export const SKILL_GAP_ENGINE_VERSION = '1.0.0';
export const SKILL_GAP_CONFIG_VERSION = '1.0.0';
export const SKILL_GAP_ALGORITHM_VERSION = '1.0.0';

export const SKILL_STATUS = Object.freeze({
  strong: 'Strong',
  developing: 'Developing',
  missing: 'Missing',
  uncertain: 'Uncertain',
});

export const SKILL_PRIORITY = Object.freeze({
  high: 'High',
  medium: 'Medium',
  low: 'Low',
});

export const PROGRESS_STATUS = Object.freeze({
  notStarted: 'Not Started',
  inProgress: 'In Progress',
  completed: 'Completed',
});

export const PROGRESS_STATUS_VALUES = Object.freeze([
  PROGRESS_STATUS.notStarted,
  PROGRESS_STATUS.inProgress,
  PROGRESS_STATUS.completed,
]);

export const PRIORITY_RANK = Object.freeze({ High: 0, Medium: 1, Low: 2 });
export const STATUS_RANK = Object.freeze({ Missing: 0, Developing: 1, Uncertain: 2, Strong: 3 });

export const SKILL_GAP_LIMITS = Object.freeze({
  maxTargetRoleChars: 120,
  maxManualSkills: 40,
  maxManualSkillChars: 100,
  maxResponsibilities: 20,
  maxResponsibilityChars: 500,
  maxExperienceChars: 500,
  maxEducationChars: 500,
  maxNotesChars: 1500,
  historyLimit: 50,
});

export const SKILL_GROUP_LABELS = Object.freeze({
  programming: 'Programming Languages',
  frameworks: 'Frameworks and Libraries',
  databases: 'Databases',
  tools: 'Developer Tools and Cloud',
  dataAi: 'Data Science and AI/ML',
  soft: 'Professional Skills',
  role: 'Role-Specific Skills',
  custom: 'Role-Specific Skills',
});

export const SKILL_CATEGORY_LABELS = Object.freeze({
  Technical: 'Technical Skills',
  Professional: 'Professional Skills',
  'Role-Specific': 'Role-Specific Skills',
});

/**
 * Duration guidance is deliberately expressed as a range. It is not a promise
 * of completion and is shown to the student as an estimate only.
 */
export const DURATION_GUIDANCE = Object.freeze({
  programming: '2–3 weeks',
  frameworks: '2–3 weeks',
  databases: '1–2 weeks',
  tools: '1–2 weeks',
  dataAi: '2–4 weeks',
  soft: '1–2 weeks',
  role: '1–2 weeks',
  custom: '1–2 weeks',
});

export const LIMITATION_NOTE =
  'This is a deterministic, rule-based learning analysis. It uses only the selected resume evidence and the supplied job requirements. It is not an AI assessment, does not prove proficiency, and does not guarantee job readiness. Learning durations are guidance, not promises. Only add skills to your resume when you can support them with real evidence.';
