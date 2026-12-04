// List of known skills/keywords
const SKILL_KEYWORDS = [
  // Programming Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c', 'c#', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'matlab',

  // Frontend Technologies
  'react', 'vue', 'angular', 'svelte', 'next.js', 'nuxt.js', 'gatsby', 'tailwindcss', 'css', 'scss', 'sass', 'less', 'bootstrap', 'html',

  // Backend Technologies
  'node.js', 'express', 'django', 'flask', 'spring', 'laravel', 'ruby on rails', 'asp.net', '.net',

  // Databases
  'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'firebase', 'dynamodb', 'cassandra', 'elasticsearch',

  'oracle', 'sqlite', 'mariadb',

  // DevOps & Cloud
  'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'jenkins', 'git', 'github', 'gitlab', 'linux', 'terraform', 'ansible',

  // Frameworks & Libraries
  'rest api', 'graphql', 'axios', 'fetch', 'lodash', 'moment', 'date-fns', 'express.js', 'fastapi', 'spring boot',

  // Data Science & ML
  'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'machine learning', 'deep learning', 'nlp', 'data science', 'analytics',

  // System Design
  'system design', 'microservices', 'distributed systems', 'load balancing', 'caching', 'message queues', 'kafka', 'rabbitmq',

  // Testing
  'jest', 'mocha', 'cypress', 'selenium', 'testing', 'unit testing', 'integration testing', 'e2e testing',

  // Soft Skills
  'communication', 'teamwork', 'problem solving', 'leadership', 'critical thinking', 'adaptability', 'problem solving', 'agile', 'scrum',
];

// Action verbs for resume scoring
const ACTION_VERBS = [
  'developed', 'designed', 'implemented', 'optimized', 'configured', 'deployed', 'maintained', 'debugged', 'refactored',
  'automated', 'integrated', 'tested', 'documented', 'analyzed', 'improved', 'created', 'built', 'engineered',
  'managed', 'led', 'coordinated', 'facilitated', 'mentored', 'streamlined', 'enhanced', 'upgraded', 'migrated',
  'secured', 'scaled', 'architected', 'orchestrated', 'provisioned', 'orchestrated', 'containerized',
];

// Stop words to remove from text
const STOP_WORDS = [
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
  'would', 'should', 'could', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'it',
  'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'what', 'which', 'who', 'whom',
  'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
  'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'also', 'now',
  'here', 'there', 'then', 'once', 'never', 'always', 'often', 'usually', 'again', 'ever', 'ever',
];

/**
 * Clean and process text by removing stop words and normalizing
 * @param {string} text - Input text
 * @returns {string} - Cleaned text
 */
function processText(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(' ')
    .filter(word => word && !STOP_WORDS.includes(word))
    .join(' ');
}

/**
 * Extract keywords from text based on known skill keywords
 * @param {string} jobDescription - Job description text
 * @returns {string[]} - List of matched keywords
 */
export function extractKeywords(jobDescription) {
  const processedText = processText(jobDescription);
  const foundKeywords = [];

  for (const keyword of SKILL_KEYWORDS) {
    if (processedText.includes(keyword.toLowerCase())) {
      foundKeywords.push(keyword);
    }
  }

  return foundKeywords;
}

/**
 * Extract keywords from resume text
 * @param {string} resumeText - Resume text
 * @returns {string[]} - List of matched keywords
 */
export function extractKeywordsFromResume(resumeText) {
  const processedText = processText(resumeText);
  const foundKeywords = [];

  for (const keyword of SKILL_KEYWORDS) {
    if (processedText.includes(keyword.toLowerCase())) {
      foundKeywords.push(keyword);
    }
  }

  return foundKeywords;
}

/**
 * Calculate ATS score based on resume and job description
 * @param {Object} resume - Resume object with personal, summary, skills, etc.
 * @param {string} jobDescription - Job description text
 * @returns {Object} - Score result with score, matched, missing, tips
 */
export function calculateATSScore(resume, jobDescription) {
  // Convert resume to text
  const resumeText = `
    ${resume.personal.name || ''}
    ${resume.personal.email || ''}
    ${resume.personal.location || ''}
    ${resume.summary || ''}
    ${resume.skills.join(' ') || ''}
    ${resume.experience.map(e =>
      e.title + ' ' + e.company + ' ' + (e.responsibilities || []).join(' ')
    ).join(' ') || ''}
    ${resume.education.map(e =>
      e.degree + ' ' + e.institution
    ).join(' ') || ''}
    ${resume.projects.map(p => p.title + ' ' + (p.description || '')).join(' ') || ''}
  `;

  const processedJobDesc = processText(jobDescription);
  const processedResume = processText(resumeText);

  // Extract keywords from job description
  const jobKeywords = extractKeywords(jobDescription);
  const matchedKeywords = jobKeywords.filter(keyword =>
    processedResume.includes(keyword.toLowerCase())
  );
  const missingKeywords = jobKeywords.filter(keyword =>
    !processedResume.includes(keyword.toLowerCase())
  );

  // Check required sections
  const hasName = !!resume.personal?.name;
  const hasEmail = !!resume.personal?.email;
  const hasSummary = !!resume.summary?.trim();
  const hasSkills = resume.skills?.length > 0;
  const hasExperience = resume.experience?.length > 0;
  const hasEducation = resume.education?.length > 0;

  const sectionsPresent = [hasName, hasEmail, hasSummary, hasSkills, hasExperience, hasEducation]
    .filter(Boolean).length;

  // Check for action verbs
  const hasActionVerbs = ACTION_VERBS.some(verb =>
    processedResume.toLowerCase().includes(verb)
  );

  // Check for numbers/results
  const hasNumbers = !!/\d+/.test(resumeText);

  // Calculate scores
  const keywordScore = (matchedKeywords.length / Math.max(jobKeywords.length, 1)) * 60;
  const sectionScore = (sectionsPresent / 6) * 15;
  const actionVerbScore = hasActionVerbs ? 10 : 0;
  const numbersScore = hasNumbers ? 10 : 0;
  const formatScore = 5; // Basic format is assumed present

  const totalScore = Math.min(100, Math.round(
    keywordScore + sectionScore + actionVerbScore + numbersScore + formatScore
  ));

  // Generate tips
  const tips = [];
  if (missingKeywords.length > 0) {
    tips.push(`Add these keywords to your resume: ${missingKeywords.slice(0, 3).join(', ')}`);
  }
  if (!hasSummary) {
    tips.push('Add a professional summary at the top of your resume');
  }
  if (!hasActionVerbs) {
    tips.push('Use action verbs like "developed", "implemented", "optimized" in your bullet points');
  }
  if (!hasNumbers) {
    tips.push('Include metrics and numbers in your resume (e.g., "increased sales by 30%")');
  }
  if (sectionsPresent < 6) {
    tips.push('Complete all required sections for better ATS compatibility');
  }

  return {
    score: totalScore,
    matched: matchedKeywords,
    missing: missingKeywords,
    tips: tips.length > 0 ? tips : ['Your resume looks good!'],
  };
}

export default {
  calculateATSScore,
  extractKeywords,
  extractKeywordsFromResume,
  SKILL_KEYWORDS,
  ACTION_VERBS,
};