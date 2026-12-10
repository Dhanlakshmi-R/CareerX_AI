/**
 * Company Intelligence & Interview Preparation configuration.
 *
 * This module is deterministic and rule-based. No AI provider is configured in
 * this build, so generated practice questions and answer feedback are explicitly
 * labelled as rule-based guidance. They are not actual company interview
 * questions and are not a semantic AI assessment.
 */
export const COMPANY_INTELLIGENCE_ENGINE = 'rule-based';
export const COMPANY_INTELLIGENCE_ENGINE_VERSION = '1.0.0';
export const COMPANY_INTELLIGENCE_CONFIG_VERSION = '1.0.0';
export const COMPANY_INTELLIGENCE_ALGORITHM_VERSION = '1.0.0';
export const COMPANY_INTELLIGENCE_AI_GENERATED = false;

export const PREPARATION_STATUS = Object.freeze({
  notStarted: 'Not Started',
  inProgress: 'In Progress',
  completed: 'Completed',
});

export const PREPARATION_STATUS_VALUES = Object.freeze([
  PREPARATION_STATUS.notStarted,
  PREPARATION_STATUS.inProgress,
  PREPARATION_STATUS.completed,
]);

export const PREPARATION_ITEM_TYPES = Object.freeze(['topic', 'round']);

export const INTERVIEW_TYPES = Object.freeze([
  {
    id: 'technical',
    label: 'Technical',
    description: 'Role fundamentals, technical concepts and applied knowledge.',
  },
  {
    id: 'coding',
    label: 'Coding Concepts',
    description: 'Problem solving, data structures and coding reasoning (spoken, not an online judge).',
  },
  {
    id: 'project',
    label: 'Project Discussion',
    description: 'Questions about the projects and experience on your selected resume.',
  },
  {
    id: 'hr',
    label: 'HR',
    description: 'Motivation, company fit, career goals and professional scenarios.',
  },
  {
    id: 'behavioral',
    label: 'Behavioural',
    description: 'STAR-style examples about teamwork, conflict, deadlines and learning.',
  },
  {
    id: 'mixed',
    label: 'Mixed Interview',
    description: 'A blend of technical, project, company and behavioural questions.',
  },
]);

export const INTERVIEW_TYPE_IDS = Object.freeze(INTERVIEW_TYPES.map((entry) => entry.id));

export const DIFFICULTIES = Object.freeze(['Beginner', 'Intermediate', 'Advanced']);

export const ROUND_LABELS = Object.freeze({
  'online-assessment': 'Online Assessment',
  coding: 'Coding Round',
  technical: 'Technical Interview',
  project: 'Technical Project Discussion',
  'system-design': 'System Design',
  'ml-system-design': 'ML System Design',
  'case-discussion': 'Case Discussion',
  'hands-on': 'Hands-on / Practical Round',
  scenario: 'Scenario-Based Interview',
  managerial: 'Managerial Interview',
  hr: 'HR Interview',
  behavioral: 'Behavioural Interview',
});

export const COMPANY_INTELLIGENCE_LIMITS = Object.freeze({
  maxRoleChars: 120,
  maxCustomTopics: 8,
  maxQuestionsPerInterview: 12,
  minQuestionsPerInterview: 1,
  maxAnswerChars: 6000,
  maxNotesChars: 1500,
  historyLimit: 50,
  maxCompanyNameChars: 120,
  maxCompanyDescriptionChars: 1200,
  maxCompanyListItems: 12,
  maxCompanyListItemChars: 120,
});

export const QUESTION_SOURCE = Object.freeze({
  roleTechnical: 'Role technical preparation',
  companyContext: 'Company context (public overview)',
  project: 'Your resume project/experience',
  jobMatch: 'Saved job match requirements',
  skillGap: 'Your skill gap priorities',
  general: 'General preparation guidance',
});

export const LIMITATION_NOTE =
  'This module is deterministic and rule-based. Company overview information comes from official public websites, while interview rounds and practice questions are general preparation guidance, not confirmed company processes or questions asked by real interviewers. Answer feedback uses rule-based concept, structure and clarity checks; it is not semantic AI evaluation and does not guarantee interview performance. Always verify current hiring details on the company official careers site.';

export const ANSWER_EVALUATION_NOTE =
  'Rule-based answer evaluation. It checks concept coverage, structure, examples and clarity using the expected concepts stored for this practice question. It does not understand meaning the way a human interviewer would and can miss valid alternative wording.';
