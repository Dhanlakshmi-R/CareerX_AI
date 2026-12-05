import { SKILL_DEFINITIONS } from './skillDictionary.js';

/**
 * Additional terms commonly found in job descriptions but not necessarily in
 * every resume dictionary entry. This catalog is used only by the Job
 * Description Matcher; it does not change Resume Analyzer detection.
 */
const ADDITIONAL_JOB_SKILLS = Object.freeze([
  {
    name: 'REST APIs',
    category: 'frameworks',
    group: 'frameworks',
    patterns: [
      /\bREST(?:ful)?\s*(?:APIs?|services?|endpoints?)\b/i,
      /\bREST\b(?!\s*(?:assured|client|template))/i,
    ],
  },
  {
    name: 'CI/CD',
    category: 'tools',
    group: 'tools',
    patterns: [/\bCI\s*\/\s*CD\b/i, /\bcontinuous\s+(?:integration|delivery|deployment)\b/i],
  },
  {
    name: 'Unit Testing',
    category: 'tools',
    group: 'tools',
    patterns: [
      /\bunit\s+test(?:s|ing)?\b/i,
      /\btest(?:s|ing)?\s+(?:with|using)\s+(?:jest|junit|pytest|mocha|vitest)\b/i,
    ],
  },
  { name: 'System Design', category: 'tools', group: 'tools', patterns: [/\bsystem\s+design\b/i] },
  { name: 'Microservices', category: 'frameworks', group: 'frameworks', patterns: [/\bmicro[-\s]?services?\b/i] },
  { name: 'Agile', category: 'tools', group: 'tools', patterns: [/\bAgile\b/i] },
  { name: 'Scrum', category: 'tools', group: 'tools', patterns: [/\bScrum\b/i] },
  { name: 'Jira', category: 'tools', group: 'tools', patterns: [/\bJira\b/i] },
  { name: 'Kafka', category: 'tools', group: 'tools', patterns: [/\bKafka\b/i] },
  { name: 'GraphQL', category: 'frameworks', group: 'frameworks', patterns: [/\bGraphQL\b/i] },
  { name: 'Firebase', category: 'tools', group: 'tools', patterns: [/\bFirebase\b/i] },
  { name: 'Flutter', category: 'frameworks', group: 'frameworks', patterns: [/\bFlutter\b/i] },
  { name: 'React Native', category: 'frameworks', group: 'frameworks', patterns: [/\bReact\s+Native\b/i] },
  { name: 'Data Structures', category: 'programming', group: 'programming', patterns: [/\bData\s+Structures?\b/i] },
  { name: 'Algorithms', category: 'programming', group: 'programming', patterns: [/\bAlgorithms?\b/i] },
  {
    name: 'Data Structures & Algorithms',
    category: 'programming',
    group: 'programming',
    patterns: [/\bDSA\b/i],
  },
  {
    name: 'Object-Oriented Programming',
    category: 'programming',
    group: 'programming',
    patterns: [/\bOOP\b/i, /\bobject[-\s]?oriented\s+(?:programming|design|development)\b/i],
  },
  {
    name: 'DBMS',
    category: 'databases',
    group: 'databases',
    patterns: [/\bDBMS\b/i, /\bdatabase\s+management\s+systems?\b/i],
  },
  { name: 'Operating Systems', category: 'tools', group: 'tools', patterns: [/\bOperating\s+Systems?\b/i] },
  { name: 'Computer Networks', category: 'tools', group: 'tools', patterns: [/\bComputer\s+Networks?\b/i] },
  {
    name: 'Responsive Design',
    category: 'frameworks',
    group: 'frameworks',
    patterns: [/\bResponsive\s+(?:Web\s+)?Design\b/i, /\bresponsive\s+(?:UI|interfaces?)\b/i],
  },
  { name: 'Selenium', category: 'tools', group: 'tools', patterns: [/\bSelenium\b/i] },
  { name: 'Jest', category: 'tools', group: 'tools', patterns: [/\bJest\b/i] },
  { name: 'Cypress', category: 'tools', group: 'tools', patterns: [/\bCypress\b/i] },
  { name: 'Pytest', category: 'tools', group: 'tools', patterns: [/\bPytest\b/i] },
  { name: 'JUnit', category: 'tools', group: 'tools', patterns: [/\bJUnit\b/i] },
  { name: 'Swagger/OpenAPI', category: 'tools', group: 'tools', patterns: [/\bSwagger\b/i, /\bOpenAPI\b/i] },
  { name: 'Nginx', category: 'tools', group: 'tools', patterns: [/\bNginx\b/i] },
  { name: 'Jenkins', category: 'tools', group: 'tools', patterns: [/\bJenkins\b/i] },
  { name: 'Terraform', category: 'tools', group: 'tools', patterns: [/\bTerraform\b/i] },
  { name: 'GCP', category: 'tools', group: 'tools', patterns: [/\bGCP\b/i, /\bGoogle\s+Cloud\b/i] },
  { name: 'Hibernate', category: 'frameworks', group: 'frameworks', patterns: [/\bHibernate\b/i] },
  { name: 'Data Modeling', category: 'databases', group: 'databases', patterns: [/\bData\s+Model(?:ing|ling)\b/i] },
  { name: 'ETL', category: 'dataAi', group: 'tools', patterns: [/\bETL\b/i] },
  { name: 'Apache Spark', category: 'dataAi', group: 'tools', patterns: [/\bApache\s+Spark\b/i, /\bSpark\b/i] },
  { name: 'Airflow', category: 'dataAi', group: 'tools', patterns: [/\bAirflow\b/i] },
  { name: 'Snowflake', category: 'dataAi', group: 'tools', patterns: [/\bSnowflake\b/i] },
  { name: 'Big Data', category: 'dataAi', group: 'tools', patterns: [/\bBig\s+Data\b/i] },
  { name: 'Figma', category: 'tools', group: 'tools', patterns: [/\bFigma\b/i] },
  { name: 'UI/UX', category: 'frameworks', group: 'frameworks', patterns: [/\bUI\s*\/\s*UX\b/i] },
  { name: 'Bootstrap', category: 'frameworks', group: 'frameworks', patterns: [/\bBootstrap\b/i] },
  { name: 'jQuery', category: 'frameworks', group: 'frameworks', patterns: [/\bjQuery\b/i] },
  { name: 'Sass', category: 'frameworks', group: 'frameworks', patterns: [/\bSass\b/i, /\bSCSS\b/i] },
  { name: 'Vite', category: 'tools', group: 'tools', patterns: [/\bVite\b/i] },
  { name: 'Webpack', category: 'tools', group: 'tools', patterns: [/\bWebpack\b/i] },
  { name: 'Redux', category: 'frameworks', group: 'frameworks', patterns: [/\bRedux\b/i] },
  {
    name: 'JWT',
    category: 'tools',
    group: 'tools',
    patterns: [/\bJWT\b/i, /\bJSON\s+Web\s+Tokens?\b/i],
  },
  { name: 'OAuth', category: 'tools', group: 'tools', patterns: [/\bOAuth\b/i] },
  { name: 'Bash', category: 'tools', group: 'tools', patterns: [/\bBash\b/i, /\bShell\s+Scripting\b/i] },
  { name: 'FastAPI', category: 'frameworks', group: 'frameworks', patterns: [/\bFastAPI\b/i] },
  { name: 'Playwright', category: 'tools', group: 'tools', patterns: [/\bPlaywright\b/i] },
  { name: 'Vitest', category: 'tools', group: 'tools', patterns: [/\bVitest\b/i] },
  { name: 'Matplotlib', category: 'dataAi', group: 'tools', patterns: [/\bMatplotlib\b/i] },
  { name: 'Seaborn', category: 'dataAi', group: 'tools', patterns: [/\bSeaborn\b/i] },
  {
    name: 'Statistics',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bStatistics\b/i, /\bStatistical\s+(?:analysis|modelling|modeling)\b/i],
  },
  {
    name: 'Data Visualization',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bData\s+Visuali[sz]ation\b/i, /\bDashboards?\b/i],
  },
  {
    name: 'Large Language Models',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bLarge\s+Language\s+Models?\b/i, /\bLLMs?\b/i],
  },
  {
    name: 'Generative AI',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bGenerative\s+AI\b/i, /\bGen\s?AI\b/i],
  },
  { name: 'MLOps', category: 'dataAi', group: 'tools', patterns: [/\bML\s?Ops\b/i] },
  { name: 'Hugging Face', category: 'dataAi', group: 'tools', patterns: [/\bHugging\s*Face\b/i] },
  { name: 'LangChain', category: 'dataAi', group: 'tools', patterns: [/\bLangChain\b/i] },
  {
    name: 'Prompt Engineering',
    category: 'dataAi',
    group: 'tools',
    patterns: [/\bPrompt\s+Engineering\b/i],
  },
  { name: 'Computer Vision', category: 'dataAi', group: 'tools', patterns: [/\bComputer\s+Vision\b/i] },
  { name: 'OpenCV', category: 'dataAi', group: 'tools', patterns: [/\bOpenCV\b/i] },
  { name: 'A/B Testing', category: 'dataAi', group: 'tools', patterns: [/\bA\/B\s+Testing\b/i] },
  { name: 'OpenAI API', category: 'dataAi', group: 'tools', patterns: [/\bOpenAI\b/i] },
]);

/**
 * Alias patterns are merged into the canonical skill definitions above. They
 * make abbreviations (ML, JS, TS, Postgres, Node, ...) resolve to the same
 * requirement without merging genuinely different technologies.
 */
const ALIAS_PATTERNS = Object.freeze([
  ['JavaScript', [/\bJS\b/]],
  ['TypeScript', [/\bTS\b/]],
  ['Machine Learning', [/\bML\b/]],
  ['Deep Learning', [/\bDL\b/]],
  ['MongoDB', [/\bMongo\b/]],
  ['Scikit-learn', [/\bsklearn\b/i]],
  ['Node.js', [/\bNode\s*JS\b/i]],
  ['React', [/\bReact\s*JS\b/i]],
  ['PostgreSQL', [/\bPostgres\s*SQL\b/i]],
]);

const buildMergedDefinitions = () => {
  const byName = new Map();
  for (const definition of [...SKILL_DEFINITIONS, ...ADDITIONAL_JOB_SKILLS]) {
    const key = definition.name.toLowerCase();
    const existing = byName.get(key);
    if (existing) {
      existing.patterns.push(...definition.patterns);
    } else {
      byName.set(key, { ...definition, patterns: [...definition.patterns] });
    }
  }
  for (const [name, patterns] of ALIAS_PATTERNS) {
    const existing = byName.get(name.toLowerCase());
    // Aliases only augment a canonical definition that already exists. This
    // prevents an abbreviation from creating a duplicate, separate skill.
    if (existing) existing.patterns.push(...patterns);
  }
  return [...byName.values()].map((definition) =>
    Object.freeze({ ...definition, patterns: Object.freeze([...definition.patterns]) })
  );
};

export const JOB_SKILL_DEFINITIONS = Object.freeze(buildMergedDefinitions());

const normalizeToken = (value = '') =>
  String(value)
    .toLowerCase()
    .replace(/[._/\\-]+/g, ' ')
    .replace(/[^a-z0-9+#\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const ALIAS_ENTRIES = [
  ['js', 'JavaScript'],
  ['javascript', 'JavaScript'],
  ['ecmascript', 'JavaScript'],
  ['ts', 'TypeScript'],
  ['typescript', 'TypeScript'],
  ['node', 'Node.js'],
  ['nodejs', 'Node.js'],
  ['node js', 'Node.js'],
  ['reactjs', 'React'],
  ['react js', 'React'],
  ['react.js', 'React'],
  ['vuejs', 'Vue.js'],
  ['vue js', 'Vue.js'],
  ['nextjs', 'Next.js'],
  ['next js', 'Next.js'],
  ['mongo', 'MongoDB'],
  ['mongo db', 'MongoDB'],
  ['mongodb', 'MongoDB'],
  ['postgres', 'PostgreSQL'],
  ['postgresql', 'PostgreSQL'],
  ['psql', 'PostgreSQL'],
  ['expressjs', 'Express.js'],
  ['express js', 'Express.js'],
  ['spring', 'Spring Boot'],
  ['springboot', 'Spring Boot'],
  ['spring boot', 'Spring Boot'],
  ['rest', 'REST APIs'],
  ['rest api', 'REST APIs'],
  ['rest apis', 'REST APIs'],
  ['restful api', 'REST APIs'],
  ['restful apis', 'REST APIs'],
  ['ci cd', 'CI/CD'],
  ['cicd', 'CI/CD'],
  ['ci/cd', 'CI/CD'],
  ['unit test', 'Unit Testing'],
  ['unit testing', 'Unit Testing'],
  ['testing', 'Unit Testing'],
  ['oop', 'Object-Oriented Programming'],
  ['object oriented programming', 'Object-Oriented Programming'],
  ['dsa', 'Data Structures & Algorithms'],
  ['data structures and algorithms', 'Data Structures & Algorithms'],
  ['ml', 'Machine Learning'],
  ['machine learning', 'Machine Learning'],
  ['nlp', 'NLP'],
  ['natural language processing', 'NLP'],
  ['llm', 'Large Language Models'],
  ['llms', 'Large Language Models'],
  ['large language model', 'Large Language Models'],
  ['large language models', 'Large Language Models'],
  ['genai', 'Generative AI'],
  ['gen ai', 'Generative AI'],
  ['generative ai', 'Generative AI'],
  ['mlops', 'MLOps'],
  ['ml ops', 'MLOps'],
  ['huggingface', 'Hugging Face'],
  ['hugging face', 'Hugging Face'],
  ['sklearn', 'Scikit-learn'],
  ['scikit learn', 'Scikit-learn'],
  ['prompt engineering', 'Prompt Engineering'],
  ['computer vision', 'Computer Vision'],
  ['statistics', 'Statistics'],
  ['data visualization', 'Data Visualization'],
  ['data visualisation', 'Data Visualization'],
  ['ab testing', 'A/B Testing'],
  ['a/b testing', 'A/B Testing'],
  ['openai', 'OpenAI API'],
  ['openai api', 'OpenAI API'],
  ['fastapi', 'FastAPI'],
  ['playwright', 'Playwright'],
  ['gcp', 'GCP'],
  ['google cloud', 'GCP'],
  ['aws', 'AWS'],
  ['amazon web services', 'AWS'],
  ['k8s', 'Kubernetes'],
  ['powerbi', 'Power BI'],
  ['power bi', 'Power BI'],
  ['bigdata', 'Big Data'],
  ['big data', 'Big Data'],
];

const canonicalLookup = new Map();
for (const definition of JOB_SKILL_DEFINITIONS) {
  canonicalLookup.set(normalizeToken(definition.name), definition.name);
}
for (const [alias, canonical] of ALIAS_ENTRIES) {
  canonicalLookup.set(normalizeToken(alias), canonical);
}

const definitionByName = new Map(
  JOB_SKILL_DEFINITIONS.map((definition) => [definition.name.toLowerCase(), definition])
);

const escapeRegExp = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const patternForToken = (token) => {
  const words = normalizeToken(token)
    .split(' ')
    .filter(Boolean)
    .map(escapeRegExp);
  if (!words.length) return null;
  return new RegExp(`\\b${words.join('[\\s+/.-]+')}\\b`, 'i');
};

/**
 * Resolves a user-entered or extracted skill token to a canonical display name.
 * Unknown tokens are preserved as-is so a real job requirement is never dropped.
 */
export const resolveSkillToken = (token) => {
  const cleaned = String(token || '').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length > 80) return null;
  const canonical = canonicalLookup.get(normalizeToken(cleaned));
  if (canonical) {
    return definitionByName.get(canonical.toLowerCase()) || {
      name: canonical,
      category: 'tools',
      group: 'tools',
      patterns: [patternForToken(canonical)].filter(Boolean),
    };
  }
  if (!/[a-z0-9]/i.test(cleaned)) return null;
  return {
    name: cleaned,
    category: 'custom',
    group: 'tools',
    patterns: [patternForToken(cleaned)].filter(Boolean),
    custom: true,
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

/** Detects every catalog skill present in a block of text. */
export const detectCatalogSkills = (text = '') => {
  const source = String(text || '');
  const found = [];
  const seen = new Set();

  for (const definition of JOB_SKILL_DEFINITIONS) {
    if (seen.has(definition.name.toLowerCase())) continue;
    for (const pattern of definition.patterns) {
      if (!safeMatches(pattern, source)) continue;
      seen.add(definition.name.toLowerCase());
      found.push(definition);
      break;
    }
  }

  return found;
};

/** Pattern used when a requirement contains a free-form skill phrase. */
export const patternForSkillName = (name) => patternForToken(name);
