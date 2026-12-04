import { JOB_SKILL_DEFINITIONS, resolveSkillToken } from './jobSkillCatalog.js';

/**
 * Extra skills that are useful for role-level skill-gap planning but are not
 * part of the Resume Analyzer's detection dictionary. They are used only by
 * this module, so Resume Analyzer and Job Matcher behaviour stays unchanged.
 */
const EXTRA_SKILL_DEFINITIONS = Object.freeze([
  { name: 'HTML', category: 'frameworks', group: 'frameworks', patterns: [/\bHTML5?\b/i] },
  { name: 'CSS', category: 'frameworks', group: 'frameworks', patterns: [/\bCSS3?\b/i] },
  {
    name: 'Accessibility',
    category: 'frameworks',
    group: 'frameworks',
    patterns: [/\bAccessibility\b/i, /\bWCAG\b/i, /\bARIA\b/i, /\ba11y\b/i],
  },
  {
    name: 'Web Performance',
    category: 'tools',
    group: 'tools',
    patterns: [/\bWeb\s+Performance\b/i, /\bCore\s+Web\s+Vitals\b/i, /\bLighthouse\b/i],
  },
  {
    name: 'Data Visualization',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bData\s+Visuali[sz]ation\b/i, /\bDashboards?\b/i, /\bMatplotlib\b/i, /\bSeaborn\b/i],
  },
  {
    name: 'Statistics',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bStatistics?\b/i, /\bStatistical\b/i, /\bProbability\b/i],
  },
  {
    name: 'A/B Testing',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bA\/B\s+Testing\b/i, /\bExperimentation\b/i, /\bHypothesis\s+Testing\b/i],
  },
  {
    name: 'Feature Engineering',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bFeature\s+Engineering\b/i],
  },
  {
    name: 'Model Evaluation',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bModel\s+Evaluation\b/i, /\bCross[-\s]?Validation\b/i, /\bPrecision\b|\bRecall\b/i],
  },
  {
    name: 'MLOps',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bMLOps\b/i, /\bModel\s+Deployment\b/i, /\bModel\s+Monitoring\b/i],
  },
  {
    name: 'Cloud Fundamentals',
    category: 'tools',
    group: 'tools',
    patterns: [/\bCloud\s+(?:Fundamentals|Computing|Basics)\b/i, /\bIaaS\b|\bPaaS\b|\bSaaS\b/i],
  },
  {
    name: 'Security Basics',
    category: 'tools',
    group: 'tools',
    patterns: [
      /\bSecurity\s+(?:Basics|Fundamentals)\b/i,
      /\bAuthentication\b|\bAuthorization\b/i,
      /\bEncryption\b|\bOWASP\b/i,
    ],
  },
  {
    name: 'Computer Networks',
    category: 'tools',
    group: 'tools',
    patterns: [/\bComputer\s+Networks?\b/i, /\bNetworking\b/i, /\bTCP\/IP\b/i, /\bDNS\b/i],
  },
  {
    name: 'SIEM',
    category: 'tools',
    group: 'tools',
    patterns: [/\bSIEM\b/i, /\bSplunk\b/i, /\bELK\s+Stack\b/i],
  },
  {
    name: 'Incident Response',
    category: 'tools',
    group: 'tools',
    patterns: [/\bIncident\s+Response\b/i, /\bThreat\s+Detection\b/i, /\bForensics\b/i],
  },
  {
    name: 'Cryptography',
    category: 'tools',
    group: 'tools',
    patterns: [/\bCryptography\b/i, /\bEncryption\b/i, /\bHashing\b/i],
  },
  {
    name: 'Monitoring',
    category: 'tools',
    group: 'tools',
    patterns: [/\bMonitoring\b/i, /\bObservability\b/i, /\bPrometheus\b/i, /\bGrafana\b/i],
  },
  {
    name: 'Serverless',
    category: 'tools',
    group: 'tools',
    patterns: [/\bServerless\b/i, /\bAWS\s+Lambda\b/i, /\bCloud\s+Functions\b/i],
  },
  {
    name: 'Analytical Thinking',
    category: 'soft',
    group: 'soft',
    patterns: [
      /\bAnalytical\s+Thinking\b/i,
      /\bAnalytical\b/i,
      /\bAnaly[sz]ed\b/i,
      /\bRoot[-\s]?Cause\b/i,
      /\bInsights?\b/i,
    ],
  },
  {
    name: 'Business Analysis',
    category: 'soft',
    group: 'soft',
    patterns: [/\bBusiness\s+Analysis\b/i, /\bBusiness\s+Analyst\b/i, /\bRequirements?\s+Gathering\b/i],
  },
  {
    name: 'Data Cleaning',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bData\s+Cleaning\b/i, /\bData\s+Wrangling\b/i, /\bCleansed\b/i],
  },
  {
    name: 'Data Storytelling',
    category: 'soft',
    group: 'soft',
    patterns: [/\bData\s+Storytelling\b/i, /\bPresented\s+(?:Insights|Findings)\b/i],
  },
  {
    name: 'Stakeholder Communication',
    category: 'soft',
    group: 'soft',
    patterns: [/\bStakeholder\b/i, /\bClient\s+Communication\b/i],
  },
  {
    name: 'Deep Learning',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bDeep\s+Learning\b/i, /\bNeural\s+Networks?\b/i, /\bCNN\b|\bRNN\b|\bLSTM\b/i],
  },
]);

const EXTRA_ALIASES = [
  ['html5', 'HTML'],
  ['css3', 'CSS'],
  ['a11y', 'Accessibility'],
  ['core web vitals', 'Web Performance'],
  ['data visualisation', 'Data Visualization'],
  ['data viz', 'Data Visualization'],
  ['statistical analysis', 'Statistics'],
  ['ab testing', 'A/B Testing'],
  ['a b testing', 'A/B Testing'],
  ['mlops', 'MLOps'],
  ['cloud computing', 'Cloud Fundamentals'],
  ['cloud basics', 'Cloud Fundamentals'],
  ['security fundamentals', 'Security Basics'],
  ['networking', 'Computer Networks'],
  ['computer networking', 'Computer Networks'],
  ['observability', 'Monitoring'],
  ['aws lambda', 'Serverless'],
  ['analytical skills', 'Analytical Thinking'],
  ['business analyst', 'Business Analysis'],
  ['data wrangling', 'Data Cleaning'],
  ['stakeholder management', 'Stakeholder Communication'],
  ['neural networks', 'Deep Learning'],
];

const normalizeToken = (value = '') =>
  String(value)
    .toLowerCase()
    .replace(/[._/\\-]+/g, ' ')
    .replace(/[^a-z0-9+#\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const escapeRegExp = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const patternForToken = (token) => {
  const words = normalizeToken(token)
    .split(' ')
    .filter(Boolean)
    .map(escapeRegExp);
  if (!words.length) return null;
  return new RegExp(`\\b${words.join('[\\s+/.-]+')}\\b`, 'i');
};

const EXTRA_BY_NAME = new Map(
  EXTRA_SKILL_DEFINITIONS.map((definition) => [definition.name.toLowerCase(), definition])
);
const EXTRA_BY_TOKEN = new Map();
for (const definition of EXTRA_SKILL_DEFINITIONS) {
  EXTRA_BY_TOKEN.set(normalizeToken(definition.name), definition);
}
for (const [alias, canonical] of EXTRA_ALIASES) {
  const definition = EXTRA_BY_NAME.get(canonical.toLowerCase());
  if (definition) EXTRA_BY_TOKEN.set(normalizeToken(alias), definition);
}

/**
 * Resolves a skill/requirement token for the Skill Gap module. Known catalog
 * skills keep their canonical names; unknown but real user-entered skills are
 * preserved as custom requirements rather than dropped.
 */
export const resolveGapSkill = (token) => {
  const cleaned = String(token || '').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length > 90) return null;
  const extra = EXTRA_BY_TOKEN.get(normalizeToken(cleaned));
  if (extra) return extra;
  const base = resolveSkillToken(cleaned);
  if (!base) return null;
  return {
    ...base,
    patterns: base.patterns?.length ? base.patterns : [patternForToken(base.name)].filter(Boolean),
  };
};

const safeMatches = (pattern, text) => {
  try {
    pattern.lastIndex = 0;
    const match = pattern.exec(text);
    pattern.lastIndex = 0;
    return match;
  } catch {
    return null;
  }
};

/** Detects extra skill-gap-only skills in a block of resume text. */
export const detectExtraGapSkills = (text = '') => {
  const source = String(text || '');
  return EXTRA_SKILL_DEFINITIONS.filter((definition) =>
    definition.patterns.some((pattern) => safeMatches(pattern, source))
  );
};

/** Full searchable catalog used by the Skill Gap module only. */
export const SKILL_GAP_SKILL_DEFINITIONS = Object.freeze([
  ...JOB_SKILL_DEFINITIONS,
  ...EXTRA_SKILL_DEFINITIONS,
]);

const role = (definition) => Object.freeze(definition);

/**
 * Role-level requirements. These are used only when the student has not
 * selected a saved Job Description match. They are a learning baseline, not a
 * claim about any specific employer's requirements.
 */
export const TARGET_ROLES = Object.freeze([
  role({
    id: 'software-engineer',
    title: 'Software Engineer',
    summary: 'Builds and maintains software using programming fundamentals, data structures and collaborative engineering practices.',
    essentialSkills: [
      'Data Structures & Algorithms',
      'Object-Oriented Programming',
      'Java',
      'SQL',
      'Git',
      'Problem Solving',
    ],
    preferredSkills: ['Docker', 'REST APIs', 'Unit Testing', 'System Design'],
    professionalSkills: ['Communication', 'Teamwork', 'Time Management'],
    advancedTopics: ['System Design', 'Operating Systems', 'Computer Networks'],
  }),
  role({
    id: 'frontend-developer',
    title: 'Frontend Developer',
    summary: 'Creates accessible, responsive web interfaces and connects them to backend APIs.',
    essentialSkills: ['JavaScript', 'React', 'HTML', 'CSS', 'Git', 'Communication'],
    preferredSkills: ['TypeScript', 'Accessibility', 'Web Performance', 'Unit Testing', 'REST APIs'],
    professionalSkills: ['Communication', 'Teamwork', 'Problem Solving'],
    advancedTopics: ['Web Performance', 'Accessibility', 'Frontend Architecture'],
  }),
  role({
    id: 'backend-developer',
    title: 'Backend Developer',
    summary: 'Designs APIs, data access layers and server-side services with attention to reliability and security.',
    essentialSkills: ['Node.js', 'Express.js', 'SQL', 'MongoDB', 'REST APIs', 'Git'],
    preferredSkills: ['Docker', 'Redis', 'Microservices', 'Unit Testing', 'System Design', 'CI/CD'],
    professionalSkills: ['Problem Solving', 'Communication', 'Teamwork'],
    advancedTopics: ['System Design', 'Security Basics', 'Microservices'],
  }),
  role({
    id: 'full-stack-developer',
    title: 'Full Stack Developer',
    summary: 'Builds both client-side interfaces and server-side APIs, connecting them with databases.',
    essentialSkills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'SQL', 'REST APIs', 'Git'],
    preferredSkills: ['TypeScript', 'HTML', 'CSS', 'Docker', 'CI/CD', 'Unit Testing', 'System Design'],
    professionalSkills: ['Communication', 'Teamwork', 'Problem Solving'],
    advancedTopics: ['System Design', 'Security Basics', 'CI/CD'],
  }),
  role({
    id: 'data-analyst',
    title: 'Data Analyst',
    summary: 'Turns data into clear business insight using SQL, spreadsheets, statistics and dashboards.',
    essentialSkills: ['SQL', 'Excel', 'Python', 'Data Analysis', 'Data Visualization', 'Statistics'],
    preferredSkills: ['Power BI', 'Tableau', 'Pandas', 'ETL', 'Data Cleaning', 'Business Analysis'],
    professionalSkills: ['Analytical Thinking', 'Communication', 'Data Storytelling', 'Time Management'],
    advancedTopics: ['Data Modeling', 'A/B Testing', 'Business Analysis'],
  }),
  role({
    id: 'data-scientist',
    title: 'Data Scientist',
    summary: 'Applies statistics and machine learning to answer questions, evaluate models and communicate evidence.',
    essentialSkills: ['Python', 'SQL', 'Statistics', 'Machine Learning', 'Pandas', 'NumPy'],
    preferredSkills: ['Scikit-learn', 'Data Visualization', 'Deep Learning', 'A/B Testing', 'Feature Engineering', 'Model Evaluation'],
    professionalSkills: ['Analytical Thinking', 'Communication', 'Problem Solving'],
    advancedTopics: ['Model Evaluation', 'Feature Engineering', 'A/B Testing'],
  }),
  role({
    id: 'ai-ml-engineer',
    title: 'AI/ML Engineer',
    summary: 'Builds, evaluates and deploys machine-learning systems with strong programming and data foundations.',
    essentialSkills: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'NumPy', 'Pandas', 'Statistics'],
    preferredSkills: ['TensorFlow', 'Scikit-learn', 'NLP', 'MLOps', 'Model Evaluation', 'Feature Engineering'],
    professionalSkills: ['Problem Solving', 'Analytical Thinking', 'Communication'],
    advancedTopics: ['MLOps', 'Model Evaluation', 'Deep Learning'],
  }),
  role({
    id: 'java-developer',
    title: 'Java Developer',
    summary: 'Builds enterprise services with Java, object-oriented design and relational databases.',
    essentialSkills: ['Java', 'Spring Boot', 'SQL', 'Object-Oriented Programming', 'REST APIs', 'Git'],
    preferredSkills: ['Hibernate', 'Microservices', 'Unit Testing', 'Docker', 'JUnit', 'System Design'],
    professionalSkills: ['Problem Solving', 'Teamwork', 'Communication'],
    advancedTopics: ['Microservices', 'System Design', 'Security Basics'],
  }),
  role({
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    summary: 'Monitors, investigates and reduces security risk across systems, networks and applications.',
    essentialSkills: ['Security Basics', 'Computer Networks', 'Linux', 'Python', 'Problem Solving', 'Communication'],
    preferredSkills: ['SIEM', 'Incident Response', 'Cryptography', 'Cloud Fundamentals', 'SQL', 'Monitoring'],
    professionalSkills: ['Analytical Thinking', 'Communication', 'Time Management'],
    advancedTopics: ['Incident Response', 'Cryptography', 'Security Basics'],
  }),
  role({
    id: 'cloud-engineer',
    title: 'Cloud Engineer',
    summary: 'Builds and operates cloud infrastructure, deployments and monitoring with reliability and security in mind.',
    essentialSkills: ['Cloud Fundamentals', 'AWS', 'Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Git'],
    preferredSkills: ['Azure', 'Terraform', 'Computer Networks', 'Security Basics', 'Monitoring', 'Serverless'],
    professionalSkills: ['Problem Solving', 'Communication', 'Time Management'],
    advancedTopics: ['Kubernetes', 'Terraform', 'Monitoring', 'Security Basics'],
  }),
]);

export const findTargetRole = (value) => {
  const token = normalizeToken(value);
  if (!token) return null;
  return (
    TARGET_ROLES.find((entry) => entry.id === value) ||
    TARGET_ROLES.find((entry) => normalizeToken(entry.title) === token) ||
    TARGET_ROLES.find((entry) => token.includes(normalizeToken(entry.title)) || normalizeToken(entry.title).includes(token)) ||
    null
  );
};

export const roleOptions = () =>
  TARGET_ROLES.map((entry) => ({
    id: entry.id,
    title: entry.title,
    summary: entry.summary,
    essentialCount: entry.essentialSkills.length,
    preferredCount: entry.preferredSkills.length,
  }));

export const isSoftSkill = (name = '') => {
  const definition = resolveGapSkill(name);
  return (definition?.category || definition?.group) === 'soft';
};
