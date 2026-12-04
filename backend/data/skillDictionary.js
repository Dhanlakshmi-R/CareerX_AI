/**
 * Expandable skill dictionary. Each entry has canonical output, a display
 * category, the frontend group used by later modules, and one or more patterns.
 * Add entries here to improve detection without touching the analyzer.
 */
export const SKILL_DEFINITIONS = Object.freeze([
  // Programming languages
  { name: 'Java', category: 'programming', group: 'programming', patterns: [/\bJava\b(?!Script)/i] },
  { name: 'Python', category: 'programming', group: 'programming', patterns: [/\bPython\b/i] },
  { name: 'C++', category: 'programming', group: 'programming', patterns: [/C\+\+/i] },
  { name: 'C', category: 'programming', group: 'programming', patterns: [/\bC\b(?!\+\+|#|\w)/] },
  { name: 'C#', category: 'programming', group: 'programming', patterns: [/\bC#\b/i] },
  { name: 'JavaScript', category: 'programming', group: 'programming', patterns: [/\bJavaScript\b/i] },
  { name: 'TypeScript', category: 'programming', group: 'programming', patterns: [/\bTypeScript\b/i] },
  { name: 'Go', category: 'programming', group: 'programming', patterns: [/\bGolang\b|\bGo\s+(?:language|programming)\b/i] },
  { name: 'R', category: 'programming', group: 'programming', patterns: [/\bR\s+(?:programming|language|studio)\b/i] },

  // Frameworks and libraries
  { name: 'React', category: 'frameworks', group: 'frameworks', patterns: [/\bReact(?:\.js)?\b/i] },
  { name: 'Node.js', category: 'frameworks', group: 'frameworks', patterns: [/\bNode(?:\.js|\s+JS)?\b/i] },
  { name: 'Express.js', category: 'frameworks', group: 'frameworks', patterns: [/\bExpress(?:\.js)?\b/i] },
  { name: 'Angular', category: 'frameworks', group: 'frameworks', patterns: [/\bAngular(?:\.js)?\b/i] },
  { name: 'Vue.js', category: 'frameworks', group: 'frameworks', patterns: [/\bVue(?:\.js)?\b/i] },
  { name: 'Next.js', category: 'frameworks', group: 'frameworks', patterns: [/\bNext(?:\.js)?\b/i] },
  { name: 'Django', category: 'frameworks', group: 'frameworks', patterns: [/\bDjango\b/i] },
  { name: 'Flask', category: 'frameworks', group: 'frameworks', patterns: [/\bFlask\b/i] },
  { name: 'Spring Boot', category: 'frameworks', group: 'frameworks', patterns: [/\bSpring(?:\s+Boot)?\b/i] },
  { name: 'Tailwind CSS', category: 'frameworks', group: 'frameworks', patterns: [/\bTailwind(?:\s+CSS)?\b/i] },
  { name: 'TensorFlow', category: 'dataAi', group: 'frameworks', patterns: [/\bTensorFlow\b/i] },
  { name: 'PyTorch', category: 'dataAi', group: 'frameworks', patterns: [/\bPyTorch\b/i] },

  // Databases
  { name: 'SQL', category: 'databases', group: 'databases', patterns: [/\bSQL\b(?!ite)/i] },
  { name: 'MongoDB', category: 'databases', group: 'databases', patterns: [/\bMongoDB\b/i] },
  { name: 'MySQL', category: 'databases', group: 'databases', patterns: [/\bMySQL\b/i] },
  { name: 'PostgreSQL', category: 'databases', group: 'databases', patterns: [/\bPostgreSQL\b|\bPostgres\b/i] },
  { name: 'SQLite', category: 'databases', group: 'databases', patterns: [/\bSQLite\b/i] },
  { name: 'Redis', category: 'databases', group: 'databases', patterns: [/\bRedis\b/i] },
  { name: 'Oracle', category: 'databases', group: 'databases', patterns: [/\bOracle\b(?:\s+DB)?/i] },

  // Tools, cloud and data/AI
  { name: 'Git', category: 'tools', group: 'tools', patterns: [/\bGit\b(?!Hub|Lab)/i] },
  { name: 'GitHub', category: 'tools', group: 'tools', patterns: [/\bGitHub\b/i] },
  { name: 'Docker', category: 'tools', group: 'tools', patterns: [/\bDocker\b/i] },
  { name: 'Kubernetes', category: 'tools', group: 'tools', patterns: [/\bKubernetes\b|\bK8s\b/i] },
  { name: 'AWS', category: 'tools', group: 'tools', patterns: [/\bAWS\b|Amazon Web Services/i] },
  { name: 'Azure', category: 'tools', group: 'tools', patterns: [/\bAzure\b/i] },
  { name: 'Linux', category: 'tools', group: 'tools', patterns: [/\bLinux\b/i] },
  { name: 'Postman', category: 'tools', group: 'tools', patterns: [/\bPostman\b/i] },
  { name: 'Excel', category: 'tools', group: 'tools', patterns: [/\bExcel\b|MS Excel/i] },
  { name: 'Pandas', category: 'dataAi', group: 'tools', patterns: [/\bPandas\b/i] },
  { name: 'NumPy', category: 'dataAi', group: 'tools', patterns: [/\bNumPy\b/i] },
  { name: 'Scikit-learn', category: 'dataAi', group: 'tools', patterns: [/\bScikit[-\s]?learn\b/i] },
  { name: 'Machine Learning', category: 'dataAi', group: 'tools', patterns: [/\bMachine Learning\b/i] },
  { name: 'Data Analysis', category: 'dataAi', group: 'tools', patterns: [/\bData Analysis\b|\bData Analytics\b/i] },
  { name: 'Deep Learning', category: 'dataAi', group: 'tools', patterns: [/\bDeep Learning\b/i] },
  { name: 'NLP', category: 'dataAi', group: 'tools', patterns: [/\bNLP\b|Natural Language Processing/i] },
  { name: 'Power BI', category: 'dataAi', group: 'tools', patterns: [/\bPower\s*BI\b/i] },
  { name: 'Tableau', category: 'dataAi', group: 'tools', patterns: [/\bTableau\b/i] },

  // Soft skills: detected only from supporting words the student actually wrote.
  // A phrase such as "collaborated with a team" is evidence of teamwork; it is
  // never inferred from unrelated content or added to the resume.
  {
    name: 'Communication',
    category: 'soft',
    group: 'soft',
    patterns: [/\bCommunicat(?:e|ed|es|ing|ion)(?:\s+Skills?)?\b/i, /\bPresented\b|\bExplained\b|\bDocumented\b/i],
  },
  {
    name: 'Teamwork',
    category: 'soft',
    group: 'soft',
    patterns: [
      /\bTeamwork\b|\bTeam Player\b|\bCollaboration\b/i,
      /\bCollaborat(?:e|ed|es|ing|ion)\b/i,
      /\bWorked\s+(?:in|with)\s+(?:a\s+)?Teams?\b/i,
      /\bCross[-\s]Functional\b/i,
    ],
  },
  {
    name: 'Leadership',
    category: 'soft',
    group: 'soft',
    patterns: [/\bLeadership\b|\bLeading\s+Teams?\b|\bLed\s+(?:a\s+)?Teams?\b/i, /\bMentor(?:ed|ing|s)?\b|\bSupervis(?:ed|ing|or)\b/i],
  },
  {
    name: 'Problem Solving',
    category: 'soft',
    group: 'soft',
    patterns: [/\bProblem[-\s]Solving\b|\bTroubleshoot(?:ed|ing)?\b|\bDebugg(?:ed|ing)?\b/i, /\bResolved\b|\bOptimized\b/i],
  },
  {
    name: 'Time Management',
    category: 'soft',
    group: 'soft',
    patterns: [/\bTime Management\b|\bDeadlines?\b|\bPrioriti[sz](?:ed|ing)\b/i],
  },
  {
    name: 'Adaptability',
    category: 'soft',
    group: 'soft',
    patterns: [/\bAdaptability\b|\bAdaptable\b|\bAdapt(?:ed|ing)\b/i, /\bQuickly\s+Learn(?:ed|ing)?\b|\bLearn(?:ed|ing)?\s+Quickly\b/i],
  },
  {
    name: 'Critical Thinking',
    category: 'soft',
    group: 'soft',
    patterns: [/\bCritical Thinking\b|\bEvaluat(?:ed|ing)\b/i, /\bRoot[-\s]Cause\b|\bTrade[-\s]?offs?\b/i],
  },
]);

export const SKILL_GROUP_LABELS = Object.freeze({
  programming: 'Programming Languages',
  frameworks: 'Frameworks and Libraries',
  databases: 'Databases',
  tools: 'Tools and Technologies',
  soft: 'Soft Skills',
});
