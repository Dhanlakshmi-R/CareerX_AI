import {
  DEMONSTRATED_SECTION_KEYS,
  INSUFFICIENT_INFORMATION_LABEL,
  JOB_MATCH_CONFIG_VERSION,
  JOB_MATCH_ENGINE_VERSION,
  JOB_MATCH_WEIGHTS,
  MATCH_STATUS,
  RESUME_EVIDENCE_SECTION_KEYS,
  matchLabelFor,
} from '../config/jobMatching.js';
import { detectCatalogSkills, patternForSkillName, resolveSkillToken } from '../data/jobSkillCatalog.js';
import { buildResumeAnalysis, hashResumeContent } from './resumePipeline.js';
import {
  extractYears,
  degreeLevelOf,
  minimumDegreeLevelOf,
  fieldGroupOf,
} from './jobDescriptionService.js';

const plain = (value) => (value && typeof value.toObject === 'function' ? value.toObject() : value);
const collapse = (value = '') => String(value || '').replace(/\s+/g, ' ').trim();
const normalize = (value = '') => collapse(value).toLowerCase();
const truncate = (value = '', length = 220) => String(value || '').slice(0, length);

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'along', 'also', 'among', 'analysis', 'analyze', 'and',
  'application', 'applications', 'approach', 'area', 'areas', 'around', 'build', 'building', 'collaborate',
  'collaboration', 'could', 'create', 'customer', 'customers', 'daily', 'data', 'design', 'developer',
  'development', 'duties', 'each', 'engineer', 'engineering', 'ensure', 'experience', 'familiar', 'from',
  'have', 'help', 'high', 'include', 'including', 'job', 'join', 'key', 'knowledge', 'level', 'maintain',
  'make', 'manage', 'minimum', 'more', 'need', 'new', 'our', 'part', 'people', 'per', 'preferred',
  'problem', 'provide', 'quality', 'required', 'responsibilities', 'role', 'should', 'skills', 'solution',
  'software', 'strong', 'support', 'team', 'teams', 'that', 'their', 'them', 'these', 'they', 'this',
  'those', 'through', 'understand', 'using', 'well', 'were', 'what', 'when', 'where', 'which', 'while',
  'with', 'work', 'working', 'would', 'your', 'you',
]);

const STEMS = [
  ['interfaces', 'interface'], ['applications', 'application'], ['services', 'service'],
  ['systems', 'system'], ['features', 'feature'], ['requirements', 'requirement'],
  ['products', 'product'], ['projects', 'project'], ['teams', 'team'], ['clients', 'client'],
  ['users', 'user'], ['bugs', 'bug'], ['queries', 'query'], ['servers', 'server'],
];

const stem = (word) => {
  const found = STEMS.find(([plural]) => plural === word);
  if (found) return found[1];
  return word.endsWith('s') && word.length > 4 ? word.slice(0, -1) : word;
};

const keyTerms = (text = '') => {
  const words = normalize(text)
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word) && !/^\d+$/.test(word))
    .map(stem);
  return [...new Set(words)].slice(0, 12);
};

/**
 * Only a demonstrated match earns full credit. A partial match is limited
 * evidence (mentioned but not demonstrated). Uncertain is deliberately worth
 * zero: an ambiguous signal must not inflate the score.
 */
const statusScore = (status) => {
  if (status === MATCH_STATUS.matched) return 1;
  if (status === MATCH_STATUS.partial) return 0.5;
  return 0;
};

const ratioOf = (results = []) => {
  if (!results.length) return null;
  return results.reduce((total, item) => total + statusScore(item.status), 0) / results.length;
};

const statusLabel = (status) => status || MATCH_STATUS.missing;

const overallStatus = (statuses) => {
  const unique = [...new Set(statuses)];
  if (!unique.length) return MATCH_STATUS.notSpecified;
  if (unique.every((status) => status === MATCH_STATUS.matched)) return MATCH_STATUS.matched;
  if (unique.every((status) => status === MATCH_STATUS.missing)) return MATCH_STATUS.missing;
  if (unique.every((status) => status === MATCH_STATUS.uncertain)) return MATCH_STATUS.uncertain;
  return MATCH_STATUS.partial;
};

const makeId = (prefix, value) =>
  `${prefix}-${normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)}`;

export const buildResumeContext = (resume) => {
  const text = String(resume?.extractedText || '');
  let sections = plain(resume?.detectedSections || []);
  let skills = plain(resume?.detectedSkills || []);

  if ((!sections.length || !skills.length) && text) {
    const rebuilt = buildResumeAnalysis(text);
    sections = sections.length ? sections : rebuilt.sections;
    skills = skills.length ? skills : rebuilt.skills;
  }

  const ranges = sections
    .filter(
      (section) =>
        section.detected &&
        Number.isFinite(section.start) &&
        section.start >= 0 &&
        RESUME_EVIDENCE_SECTION_KEYS.includes(section.key)
    )
    .map((section) => ({
      key: section.key,
      label: section.label || section.key,
      start: section.start,
      end: Number.isFinite(section.end) && section.end > section.start ? section.end : text.length,
    }));

  const sectionText = (keys = []) =>
    ranges
      .filter((range) => keys.includes(range.key))
      .map((range) => text.slice(range.start, range.end))
      .join('\n')
      .trim();

  const sectionEvidence = (keys = []) =>
    sections
      .filter((section) => section.detected && keys.includes(section.key))
      .map((section) => section.evidence || '')
      .filter(Boolean)
      .join(' ')
      .trim();

  for (const key of RESUME_EVIDENCE_SECTION_KEYS) {
    if (!ranges.some((range) => range.key === key) && !sectionEvidence([key])) {
      // Keep the key addressable even when only legacy evidence was stored.
      const legacy = sections.find((section) => section.key === key);
      if (legacy?.evidence) {
        ranges.push({ key, label: legacy.label || key, start: -1, end: -1, legacyEvidence: legacy.evidence });
      }
    }
  }

  const searchRanges = ranges.length
    ? ranges
    : [{ key: '', label: 'Resume text', start: 0, end: text.length }];

  return {
    text,
    sections,
    skills,
    ranges,
    searchRanges,
    sectionText,
    sectionEvidence,
    contentHash: resume?.contentHash || hashResumeContent(text),
    resumeSnapshot: {
      id: resume?._id || resume?.id || '',
      originalFileName: resume?.originalFileName || '',
      createdAt: resume?.createdAt || null,
      analyzedAt: resume?.analysis?.analyzedAt || null,
      analysisStatus: resume?.analysisStatus || '',
      analysisVersion: resume?.analysis?.version || '',
      contentHash: resume?.contentHash || hashResumeContent(text),
    },
  };
};

const safePattern = (pattern, text) => {
  try {
    pattern.lastIndex = 0;
    const match = pattern.exec(text);
    pattern.lastIndex = 0;
    return match;
  } catch {
    return null;
  }
};

const snippetAround = (text, index, length, before = 45, after = 70) => {
  const start = Math.max(0, index - before);
  const end = Math.min(text.length, index + length + after);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${collapse(text.slice(start, end))}${suffix}`.slice(0, 220);
};

export const findSkillEvidence = (requirement, resumeContext) => {
  const definition = resolveSkillToken(requirement?.name);
  const patterns = Array.isArray(requirement?.patterns) && requirement.patterns.length
    ? requirement.patterns
    : definition?.patterns || [];
  if (!patterns.length) return null;

  const orderedRanges = [...resumeContext.searchRanges].sort((a, b) => {
    const aDemo = DEMONSTRATED_SECTION_KEYS.includes(a.key) ? 0 : 1;
    const bDemo = DEMONSTRATED_SECTION_KEYS.includes(b.key) ? 0 : 1;
    return aDemo - bDemo;
  });

  let fallback = null;
  for (const range of orderedRanges) {
    if (range.legacyEvidence) {
      for (const pattern of patterns) {
        const match = safePattern(pattern, range.legacyEvidence);
        if (match && !fallback) {
          fallback = {
            evidence: truncate(range.legacyEvidence, 220),
            sectionKey: range.key,
            sectionLabel: range.label,
            demonstrated: DEMONSTRATED_SECTION_KEYS.includes(range.key),
          };
        }
      }
      continue;
    }

    const chunk = resumeContext.text.slice(range.start, range.end);
    for (const pattern of patterns) {
      const match = safePattern(pattern, chunk);
      if (!match) continue;
      const result = {
        evidence: snippetAround(chunk, match.index, match[0].length),
        sectionKey: range.key,
        sectionLabel: range.label,
        demonstrated: DEMONSTRATED_SECTION_KEYS.includes(range.key),
      };
      if (result.demonstrated) return result;
      if (!fallback) fallback = result;
    }
  }

  if (fallback) return fallback;

  const stored = resumeContext.skills.find(
    (skill) => normalize(skill.canonical || skill.name) === normalize(requirement.name)
  );
  if (stored) {
    return {
      evidence: stored.evidence || '',
      sectionKey: stored.sectionKey || '',
      sectionLabel: stored.sectionKey || 'Resume skills',
      demonstrated: DEMONSTRATED_SECTION_KEYS.includes(stored.sectionKey),
    };
  }
  return null;
};

const evaluateSkill = (requirement, importance, resumeContext, { soft = false } = {}) => {
  const evidence = findSkillEvidence(requirement, resumeContext);
  const name = requirement?.name || 'Requirement';
  const category = requirement?.category || (soft ? 'soft' : 'technical');

  if (!evidence) {
    return {
      requirement: name,
      category,
      importance,
      status: MATCH_STATUS.missing,
      evidence: '',
      explanation: `${name} was not identified in the uploaded resume. This does not mean you do not have the skill; it only means the uploaded resume does not show it.`,
      confidence: requirement?.confidence || 'high',
      source: requirement?.source || 'job description',
    };
  }

  if (evidence.demonstrated) {
    return {
      requirement: name,
      category,
      importance,
      status: MATCH_STATUS.matched,
      evidence: evidence.evidence,
      explanation: `Your resume shows ${name} in ${evidence.sectionLabel || 'experience or project'} context.`,
      confidence: 'high',
      source: requirement?.source || 'job description',
    };
  }

  return {
    requirement: name,
    category,
    importance,
    status: MATCH_STATUS.partial,
    evidence: evidence.evidence,
    explanation: `${name} is mentioned in your resume, but the uploaded text does not provide a project, internship or work example that demonstrates it.`,
    confidence: 'medium',
    source: requirement?.source || 'job description',
  };
};

const extractResumeYears = (resumeContext) => {
  const experienceText = resumeContext.sectionText(['experience', 'internships']);
  const projectsText = resumeContext.sectionText(['projects']);
  const combined = `${experienceText}\n${projectsText}`;
  const explicit = extractYears(experienceText);

  const monthMap = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
  };
  let rangeMonths = 0;
  const rangeRe =
    /\b(?:([A-Za-z]{3,9})\s+)?(\d{4})\s*(?:-|–|—|to)\s*(?:([A-Za-z]{3,9})\s+)?(\d{4})\b/gi;
  for (const match of experienceText.matchAll(rangeRe)) {
    const startYear = Number(match[2]);
    const endYear = Number(match[4]);
    if (!Number.isFinite(startYear) || !Number.isFinite(endYear) || endYear < startYear) continue;
    const startMonth = match[1] ? monthMap[match[1].slice(0, 3).toLowerCase()] ?? 0 : 0;
    const endMonth = match[3] ? monthMap[match[3].slice(0, 3).toLowerCase()] ?? 0 : 0;
    rangeMonths += (endYear - startYear) * 12 + (endMonth - startMonth);
  }

  const detectedYears = Math.max(
    explicit.maxYears ?? 0,
    Math.round((rangeMonths / 12) * 10) / 10
  );

  return {
    years: detectedYears,
    hasExperience: Boolean(resumeContext.sectionText(['experience'])),
    hasInternship: Boolean(resumeContext.sectionText(['internships'])),
    hasProjects: Boolean(projectsText),
    hasActiveRole: /\b(?:present|current|currently)\b/i.test(experienceText),
    evidence: collapse(experienceText || resumeContext.sectionEvidence(['experience', 'internships'])).slice(0, 240),
    combinedText: combined,
  };
};

const evaluateExperienceRequirements = (experience, resumeContext) => {
  const requirements = plain(experience?.requirements || []);
  const scoredRequirements = requirements.filter((item) => item?.importance !== 'preferred');
  const resumeExperience = extractResumeYears(resumeContext);

  if (!scoredRequirements.length) {
    return {
      status: MATCH_STATUS.notSpecified,
      ratio: null,
      percentage: null,
      requirements: [],
      details: [
        requirements.length
          ? 'Only preferred experience was mentioned, so no mandatory experience gap was assumed.'
          : 'The employer did not specify an experience requirement, so no experience gap was assumed.',
      ],
      detected: resumeExperience,
    };
  }

  const evaluated = scoredRequirements.map((requirement) => {
    const text = requirement?.text || '';
    const years = requirement?.years || extractYears(text);
    const requiredSkillNames = detectCatalogSkills(text)
      .filter((skill) => skill.category !== 'soft')
      .map((skill) => skill.name);
    let status = MATCH_STATUS.uncertain;
    let explanation = '';
    let evidence = resumeExperience.evidence;

    if (years.minYears !== null && /\b(?:years?|yrs?)\b/i.test(text)) {
      const minimum = years.minYears;
      const available = resumeExperience.years;
      if (/\b(?:fresher|entry[-\s]level|graduate)\b/i.test(text) || minimum <= 0.5) {
        const hasEvidence =
          resumeExperience.hasExperience || resumeExperience.hasInternship || resumeExperience.hasProjects;
        status = hasEvidence ? MATCH_STATUS.matched : MATCH_STATUS.missing;
        explanation = hasEvidence
          ? 'The role is entry level and your resume shows relevant experience, internship or project work.'
          : 'The role is entry level, but no relevant experience, internship or project evidence was identified.';
      } else if (available >= minimum) {
        status = MATCH_STATUS.matched;
        explanation = `${minimum}+ years requested; the resume contains evidence of approximately ${available} years.`;
      } else if (
        available > 0 ||
        resumeExperience.hasInternship ||
        (resumeExperience.hasProjects && minimum <= 2)
      ) {
        status = MATCH_STATUS.partial;
        explanation =
          available > 0
            ? `${minimum}+ years requested; the resume shows approximately ${available} years, which is below the requested duration.`
            : `${minimum}+ years requested; no explicit duration was found, but internship or project evidence is present.`;
      } else {
        status = MATCH_STATUS.missing;
        explanation = `${minimum}+ years requested; no supporting duration was identified in the uploaded resume.`;
      }
    } else if (/\binternship\b|\bintern\b/i.test(text)) {
      status = resumeExperience.hasInternship ? MATCH_STATUS.matched : MATCH_STATUS.missing;
      explanation = resumeExperience.hasInternship
        ? 'An internship section with content was identified in your resume.'
        : 'No internship evidence was identified in the uploaded resume.';
    } else if (/\bprojects?\b/i.test(text)) {
      status = resumeExperience.hasProjects ? MATCH_STATUS.matched : MATCH_STATUS.missing;
      explanation = resumeExperience.hasProjects
        ? 'Relevant project evidence was identified in your resume.'
        : 'No project evidence was identified in the uploaded resume.';
    } else if (requiredSkillNames.length) {
      const results = requiredSkillNames.map((name) =>
        findSkillEvidence({ name }, resumeContext)
      );
      const demonstrated = results.some((item) => item?.demonstrated);
      const mentioned = results.some((item) => item && !item.demonstrated);
      status = demonstrated
        ? MATCH_STATUS.matched
        : mentioned
          ? MATCH_STATUS.partial
          : MATCH_STATUS.missing;
      evidence = results.find((item) => item?.evidence)?.evidence || evidence;
      explanation = demonstrated
        ? `Relevant experience is supported by demonstrated skills: ${requiredSkillNames.join(', ')}.`
        : mentioned
          ? `Related skills (${requiredSkillNames.join(', ')}) are mentioned but not demonstrated in experience or projects.`
          : `No supporting evidence for ${requiredSkillNames.join(', ')} was identified in your experience or projects.`;
    } else {
      const terms = keyTerms(text);
      const hits = terms.filter((term) => normalize(resumeExperience.combinedText).includes(term));
      if (hits.length >= 2) {
        status = MATCH_STATUS.matched;
        evidence = snippetAround(resumeExperience.combinedText, Math.max(0, resumeExperience.combinedText.toLowerCase().indexOf(hits[0])), hits[0].length);
      } else if (hits.length === 1) {
        status = MATCH_STATUS.partial;
        evidence = snippetAround(resumeExperience.combinedText, Math.max(0, resumeExperience.combinedText.toLowerCase().indexOf(hits[0])), hits[0].length);
      }
      explanation = hits.length
        ? `Related wording found in your experience or projects: ${hits.join(', ')}.`
        : 'The requirement is too general to verify from the uploaded text, so it is marked uncertain rather than assumed.';
    }

    return {
      requirement: text.slice(0, 180),
      category: 'experience',
      importance: 'required',
      status,
      evidence,
      explanation,
      confidence: status === MATCH_STATUS.uncertain ? 'low' : 'high',
      source: requirement?.source || 'job description',
    };
  });

  const ratio = ratioOf(evaluated);
  const percentage = ratio === null ? null : Math.round(ratio * 100);
  const details = evaluated.map(
    (item) => `${item.requirement} — ${item.status}: ${item.explanation}`
  );

  return {
    status: overallStatus(evaluated.map((item) => item.status)),
    ratio,
    percentage,
    requirements: evaluated,
    details,
    detected: resumeExperience,
  };
};

const evaluateEducationRequirements = (education, resumeContext) => {
  const requirements = plain(education?.requirements || []);
  const certifications = plain(education?.certifications || []);
  const educationText = resumeContext.sectionText(['education']);
  const certificationText = resumeContext.sectionText(['certifications']);
  const allEvidenceText = `${educationText}\n${certificationText}\n${resumeContext.text}`;

  const allItems = [
    ...requirements.map((item) => ({ ...item, requirementType: 'degree' })),
    ...certifications.map((item) => ({ ...item, requirementType: 'certification' })),
  ];
  const scoredItems = allItems.filter((item) => item.importance !== 'preferred');

  if (!scoredItems.length) {
    return {
      status: MATCH_STATUS.notSpecified,
      ratio: null,
      percentage: null,
      requirements: [],
      details: [
        allItems.length
          ? 'Only preferred education or certification was mentioned, so no mandatory education gap was assumed.'
          : 'The employer did not specify a degree or certification requirement.',
      ],
      detected: {
        education: collapse(educationText || resumeContext.sectionEvidence(['education'])).slice(0, 240),
        certifications: collapse(certificationText || resumeContext.sectionEvidence(['certifications'])).slice(0, 240),
      },
    };
  }

  const resumeDegree = degreeLevelOf(educationText || allEvidenceText);
  const evaluated = scoredItems.map((item) => {
    const text = item?.text || item?.name || '';
    if (item.requirementType === 'certification') {
      const certName = text.replace(/^(?:associated\s+)?certification(?:\s+in|:)?\s*/i, '').trim();
      const terms = keyTerms(certName).filter((term) => term.length > 2);
      const found = terms.some((term) => normalize(certificationText).includes(term));
      const status = found ? MATCH_STATUS.matched : MATCH_STATUS.missing;
      return {
        requirement: text.slice(0, 180),
        category: 'education',
        importance: item.importance || 'required',
        status,
        evidence: found ? collapse(certificationText).slice(0, 220) : '',
        explanation: found
          ? 'The certification is identified in your certification or resume text.'
          : 'The certification was not identified in the uploaded resume.',
        confidence: found ? 'high' : 'medium',
        source: item.source || 'job description',
      };
    }

    const requiredDegree = degreeLevelOf(text);
    const requiredField = fieldGroupOf(text);
    const resumeField = fieldGroupOf(educationText || allEvidenceText);

    let status = MATCH_STATUS.uncertain;
    let explanation = '';
    if (!educationText && !resumeDegree.level) {
      status = MATCH_STATUS.missing;
      explanation = 'No education evidence was identified in the uploaded resume.';
    } else if (requiredDegree.level && resumeDegree.level >= requiredDegree.level) {
      status = requiredField && !resumeField ? MATCH_STATUS.partial : MATCH_STATUS.matched;
      explanation = requiredField && !resumeField
        ? `A degree at the required level was found, but the field (${requiredField.label}) was not clearly identified.`
        : `Your resume shows a degree at or above the requested level${requiredField ? ` in a relevant field (${requiredField.label})` : ''}.`;
    } else if (resumeDegree.level > 0) {
      status = MATCH_STATUS.partial;
      explanation = `A degree was identified, but it does not clearly meet the requested level (${requiredDegree.key}).`;
    } else {
      status = MATCH_STATUS.partial;
      explanation = 'An education section was identified, but the degree level could not be confirmed from the text.';
    }

    return {
      requirement: text.slice(0, 180),
      category: 'education',
      importance: item.importance || 'required',
      status,
      evidence: collapse(educationText).slice(0, 220),
      explanation,
      confidence: status === MATCH_STATUS.uncertain ? 'low' : 'high',
      source: item.source || 'job description',
    };
  });

  const ratio = ratioOf(evaluated);
  const percentage = ratio === null ? null : Math.round(ratio * 100);

  return {
    status: overallStatus(evaluated.map((item) => item.status)),
    ratio,
    percentage,
    requirements: evaluated,
    details: evaluated.map((item) => `${item.requirement} — ${item.status}: ${item.explanation}`),
    detected: {
      education: collapse(educationText || resumeContext.sectionEvidence(['education'])).slice(0, 240),
      certifications: collapse(certificationText || resumeContext.sectionEvidence(['certifications'])).slice(0, 240),
    },
  };
};

const evaluateResponsibilities = (responsibilities, resumeContext) => {
  const items = plain(responsibilities || []);
  const evidenceText = resumeContext.sectionText(['projects', 'experience', 'internships']);

  if (!items.length) {
    return {
      status: MATCH_STATUS.notSpecified,
      ratio: null,
      percentage: null,
      requirements: [],
      details: ['The job description did not list specific responsibilities to compare.'],
    };
  }

  const evaluated = items.map((item) => {
    const text = item?.text || '';
    const catalogSkills = detectCatalogSkills(text)
      .filter((skill) => skill.category !== 'soft')
      .map((skill) => skill.name);
    // Evaluate every skill named in the responsibility, then aggregate. One
    // demonstrated skill out of several is partial evidence, not a full match.
    const skillResults = catalogSkills.map((name) => {
      const evidence = findSkillEvidence({ name }, resumeContext);
      const status = evidence
        ? evidence.demonstrated
          ? MATCH_STATUS.matched
          : MATCH_STATUS.partial
        : MATCH_STATUS.missing;
      return { name, evidence, status };
    });
    const demonstratedSkills = skillResults
      .filter((result) => result.status === MATCH_STATUS.matched)
      .map((result) => result.name);
    const mentionedSkills = skillResults
      .filter((result) => result.status === MATCH_STATUS.partial)
      .map((result) => result.name);
    const demonstrated = skillResults.find((result) => result.evidence?.demonstrated);
    const mentioned = skillResults.find((result) => result.evidence && !result.evidence.demonstrated);

    let status = MATCH_STATUS.uncertain;
    let evidence = demonstrated?.evidence?.evidence || mentioned?.evidence?.evidence || '';
    let explanation = '';

    if (skillResults.length) {
      if (demonstratedSkills.length === skillResults.length) {
        status = MATCH_STATUS.matched;
        explanation = `Your projects or experience demonstrate ${demonstratedSkills.join(', ')}.`;
      } else if (demonstratedSkills.length || mentionedSkills.length) {
        status = MATCH_STATUS.partial;
        const covered = [...demonstratedSkills, ...mentionedSkills];
        const absent = skillResults
          .filter((result) => result.status === MATCH_STATUS.missing)
          .map((result) => result.name);
        explanation = `Partially supported by your resume (${covered.join(', ')}).${
          absent.length ? ` No evidence was found for ${absent.join(', ')}.` : ''
        }`;
      } else {
        status = MATCH_STATUS.missing;
        explanation = `No evidence for ${catalogSkills.join(', ')} was found in your projects or work experience.`;
      }
    } else {
      const terms = keyTerms(text);
      const hits = terms.filter((term) => normalize(evidenceText).includes(term));
      if (hits.length >= 2) {
        status = MATCH_STATUS.matched;
        explanation = `Related project or work evidence includes ${hits.join(', ')}.`;
        const position = normalize(evidenceText).indexOf(hits[0]);
        evidence = snippetAround(evidenceText, Math.max(0, position), hits[0].length);
      } else if (hits.length === 1) {
        status = MATCH_STATUS.partial;
        explanation = `Partial evidence for this responsibility: ${hits[0]}.`;
        const position = normalize(evidenceText).indexOf(hits[0]);
        evidence = snippetAround(evidenceText, Math.max(0, position), hits[0].length);
      } else {
        status = MATCH_STATUS.uncertain;
        explanation = 'This responsibility could not be reliably verified from the extracted resume text.';
      }
    }

    return {
      requirement: text.slice(0, 200),
      category: 'responsibilities',
      importance: 'required',
      status,
      evidence,
      explanation,
      confidence: status === MATCH_STATUS.uncertain ? 'low' : 'high',
      source: item.source || 'job description',
    };
  });

  const ratio = ratioOf(evaluated);
  const percentage = ratio === null ? null : Math.round(ratio * 100);

  return {
    status: overallStatus(evaluated.map((item) => item.status)),
    ratio,
    percentage,
    requirements: evaluated,
    details: evaluated.map((item) => `${item.requirement} — ${item.status}: ${item.explanation}`),
  };
};

const buildRecommendations = ({
  jobTitle,
  requiredSkillResults,
  preferredSkillResults,
  experience,
  education,
  responsibilities,
}) => {
  const recommendations = [];
  const seen = new Set();
  const push = (issue, requirement, evidence, action, priority, why) => {
    const key = `${normalize(requirement)}|${normalize(action)}`;
    if (seen.has(key)) return;
    seen.add(key);
    recommendations.push({ issue, requirement, evidence, action, priority, why });
  };

  const role = jobTitle ? ` for the ${jobTitle} role` : ' for this role';

  requiredSkillResults
    .filter((item) => item.status === MATCH_STATUS.partial)
    .forEach((item) =>
      push(
        `${item.requirement} is mentioned but not demonstrated.`,
        item.requirement,
        item.evidence,
        `If you have genuinely used ${item.requirement}, add a short project or work bullet showing what you built or achieved with it; otherwise leave it as a skill only.`,
        'high',
        `${item.requirement} is a required skill in this job description, and a bare mention does not prove hands-on use.`
      )
    );

  requiredSkillResults
    .filter((item) => item.status === MATCH_STATUS.missing)
    .slice(0, 6)
    .forEach((item) =>
      push(
        `${item.requirement} was not identified in the uploaded resume.`,
        item.requirement,
        item.evidence,
        `If you have real ${item.requirement} experience, include a truthful, specific example${role}; do not add the skill if you cannot support it.`,
        'high',
        `${item.requirement} is a required skill, so a genuine gap directly affects this role.`
      )
    );

  preferredSkillResults
    .filter((item) => item.status === MATCH_STATUS.missing)
    .slice(0, 3)
    .forEach((item) =>
      push(
        `${item.requirement} is listed as preferred and was not identified.`,
        item.requirement,
        item.evidence,
        `If you already have ${item.requirement} experience, add a concise example where it is relevant; preferred skills should not be invented.`,
        'low',
        `${item.requirement} is preferred rather than mandatory, so it affects competitiveness more than eligibility.`
      )
    );

  experience.requirements
    .filter((item) => item.status !== MATCH_STATUS.matched)
    .slice(0, 3)
    .forEach((item) =>
      push(
        item.explanation,
        item.requirement,
        item.evidence,
        'If you have the relevant experience, state the role, duration and concrete outcome in your resume. If you do not, treat this as a genuine gap.',
        'medium',
        'The employer stated an explicit experience expectation for this role.'
      )
    );

  education.requirements
    .filter((item) => item.status !== MATCH_STATUS.matched)
    .slice(0, 2)
    .forEach((item) =>
      push(
        item.explanation,
        item.requirement,
        item.evidence,
        'If you actually hold this qualification, add the degree or certification with the institution and date; otherwise do not claim it.',
        'medium',
        'The employer stated an explicit education or certification requirement.'
      )
    );

  responsibilities.requirements
    .filter((item) => item.status === MATCH_STATUS.missing || item.status === MATCH_STATUS.partial)
    .slice(0, 3)
    .forEach((item) =>
      push(
        item.explanation,
        item.requirement,
        item.evidence,
        'If this work is part of your background, make the matching project or internship responsibility explicit with evidence you can discuss.',
        'medium',
        'This is a responsibility the employer expects the hire to perform.'
      )
    );

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return recommendations
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 10)
    .map((item, index) => ({ id: `recommendation-${index + 1}`, ...item }));
};

const buildMissingRequirements = ({
  requiredSkillResults,
  preferredSkillResults,
  experience,
  education,
  responsibilities,
}) => {
  const items = [];

  const addSkill = (item, importance) =>
    items.push({
      requirement: item.requirement,
      category: item.category || 'skills',
      importance,
      status: item.status,
      evidence: item.evidence || 'Not identified in the uploaded resume.',
      explanation: item.explanation,
      whyItMatters: `${item.requirement} is listed as ${importance === 'preferred' ? 'preferred' : 'required'} in this job description.`,
      suggestedAction:
        item.status === MATCH_STATUS.partial
          ? `If you have genuinely used ${item.requirement}, add a specific project or work example; otherwise keep it as a mention only.`
          : `If you have actually used ${item.requirement}, include a truthful, specific example; otherwise treat it as a real gap.`,
      priority: importance === 'required' ? 'high' : 'low',
    });

  requiredSkillResults
    .filter((item) => [MATCH_STATUS.missing, MATCH_STATUS.partial].includes(item.status))
    .forEach((item) => addSkill(item, 'required'));
  preferredSkillResults
    .filter((item) => item.status === MATCH_STATUS.missing)
    .slice(0, 4)
    .forEach((item) => addSkill(item, 'preferred'));

  [...experience.requirements, ...education.requirements]
    .filter((item) => [MATCH_STATUS.missing, MATCH_STATUS.partial].includes(item.status))
    .slice(0, 6)
    .forEach((item) =>
      items.push({
        requirement: item.requirement,
        category: item.category,
        importance: item.importance,
        status: item.status,
        evidence: item.evidence || 'Not identified in the uploaded resume.',
        explanation: item.explanation,
        whyItMatters: 'This is an explicit requirement in the job description.',
        suggestedAction:
          'If this applies to you, add accurate evidence to your resume; do not claim experience or qualifications you do not have.',
        priority: item.importance === 'required' ? 'high' : 'medium',
      })
    );

  responsibilities.requirements
    .filter((item) => item.status === MATCH_STATUS.missing)
    .slice(0, 3)
    .forEach((item) =>
      items.push({
        requirement: item.requirement,
        category: 'responsibilities',
        importance: 'required',
        status: item.status,
        evidence: item.evidence || 'No supporting experience or project evidence was identified.',
        explanation: item.explanation,
        whyItMatters: 'This is listed as a responsibility for the role.',
        suggestedAction: 'Only add this if you can support it with a real project, internship or work example.',
        priority: 'medium',
      })
    );

  return items.slice(0, 14);
};

/**
 * Deterministic, evidence-based resume-to-job comparison.
 * The score is derived only from the job requirements and the selected resume;
 * no time, random value or previous score contributes.
 */
export const buildJobMatch = ({ resume, job }) => {
  const resumeContext = buildResumeContext(resume);
  const jobProfile = plain(job?.requirements || job?.extraction || {});
  const jobTitle = job?.title || '';

  const required = plain(jobProfile.requiredSkills || []);
  const preferred = plain(jobProfile.preferredSkills || []);
  const other = plain(jobProfile.otherRequirements || []);

  const requiredSkillResults = required.map((item) => evaluateSkill(item, 'required', resumeContext));
  const preferredSkillResults = preferred.map((item) => evaluateSkill(item, 'preferred', resumeContext));
  const otherResults = other.map((item) =>
    evaluateSkill(item, item.importance === 'preferred' ? 'preferred' : 'required', resumeContext, {
      soft: item.category === 'soft',
    })
  );

  const experience = evaluateExperienceRequirements(jobProfile.experience || {}, resumeContext);
  const education = evaluateEducationRequirements(jobProfile.education || {}, resumeContext);
  const responsibilities = evaluateResponsibilities(jobProfile.responsibilities || [], resumeContext);

  const buildCategory = ({ key, label, max, ratio, status, details }) => {
    const applicable = status !== MATCH_STATUS.notSpecified && ratio !== null;
    return {
      key,
      label,
      max,
      applicable,
      ratio: applicable ? ratio : null,
      percentage: applicable ? Math.round(ratio * 100) : null,
      score: applicable ? Math.round(ratio * max) : 0,
      status,
      details: details || [],
    };
  };

  const requiredRatio = ratioOf(requiredSkillResults);
  const preferredRatio = ratioOf(preferredSkillResults);

  const scoreBreakdown = [
    buildCategory({
      key: 'requiredSkills',
      label: 'Required Skills Alignment',
      max: JOB_MATCH_WEIGHTS.requiredSkills,
      ratio: requiredRatio,
      status: requiredSkillResults.length
        ? overallStatus(requiredSkillResults.map((item) => item.status))
        : MATCH_STATUS.notSpecified,
      details: requiredSkillResults.length
        ? requiredSkillResults.map((item) => `${item.requirement} — ${item.status}: ${item.explanation}`)
        : ['The employer did not list specific required skills, so this category was not scored.'],
    }),
    buildCategory({
      key: 'preferredSkills',
      label: 'Preferred Skills Alignment',
      max: JOB_MATCH_WEIGHTS.preferredSkills,
      ratio: preferredRatio,
      status: preferredSkillResults.length
        ? overallStatus(preferredSkillResults.map((item) => item.status))
        : MATCH_STATUS.notSpecified,
      details: preferredSkillResults.length
        ? preferredSkillResults.map((item) => `${item.requirement} — ${item.status}: ${item.explanation}`)
        : ['The employer did not list preferred skills, so this category was not scored.'],
    }),
    buildCategory({
      key: 'experience',
      label: 'Experience Alignment',
      max: JOB_MATCH_WEIGHTS.experience,
      ratio: experience.ratio ?? null,
      status: experience.status,
      details: experience.details,
    }),
    buildCategory({
      key: 'education',
      label: 'Education Alignment',
      max: JOB_MATCH_WEIGHTS.education,
      ratio: education.ratio ?? null,
      status: education.status,
      details: education.details,
    }),
    buildCategory({
      key: 'responsibilities',
      label: 'Responsibilities & Project Evidence',
      max: JOB_MATCH_WEIGHTS.responsibilities,
      ratio: responsibilities.ratio ?? null,
      status: responsibilities.status,
      details: responsibilities.details,
    }),
  ];

  // Normalize only over categories the employer actually specified. An empty
  // category is never a free pass, and a JD with no usable requirements cannot
  // produce a score. When nothing meaningful is evaluable, the overall score is
  // null so the UI can say "Insufficient information" instead of showing 0%.
  const applicableCategories = scoreBreakdown.filter((item) => item.applicable);
  const applicableWeight = applicableCategories.reduce((total, item) => total + item.max, 0);
  const earnedWeight = applicableCategories.reduce((total, item) => total + item.score, 0);
  const overallScore = applicableWeight
    ? Math.min(100, Math.max(0, Math.round((earnedWeight / applicableWeight) * 100)))
    : null;
  const assessment =
    overallScore === null ? INSUFFICIENT_INFORMATION_LABEL : matchLabelFor(overallScore);
  const matchedRequiredCount = requiredSkillResults.filter(
    (item) => item.status === MATCH_STATUS.matched
  ).length;
  const partialCount = [...requiredSkillResults, ...preferredSkillResults].filter(
    (item) => item.status === MATCH_STATUS.partial
  ).length;
  const missingRequiredCount = requiredSkillResults.filter(
    (item) => item.status === MATCH_STATUS.missing
  ).length;

  const summaryParts = [];
  if (overallScore === null) {
    summaryParts.push(
      'the job description does not contain enough specific requirements to calculate a meaningful match'
    );
  } else {
    if (requiredSkillResults.length) {
      summaryParts.push(
        `${matchedRequiredCount} of ${requiredSkillResults.length} required skills are demonstrated in your resume`
      );
    } else {
      summaryParts.push('no specific required skills were listed by the employer');
    }
    if (missingRequiredCount) summaryParts.push(`${missingRequiredCount} required skill(s) were not identified`);
    if (partialCount) summaryParts.push(`${partialCount} requirement(s) have partial evidence`);
    if (!summaryParts.length) summaryParts.push('the extracted requirements were limited');
  }

  const recommendations = buildRecommendations({
    jobTitle,
    requiredSkillResults,
    preferredSkillResults,
    experience,
    education,
    responsibilities,
  });
  const missingRequirements = buildMissingRequirements({
    requiredSkillResults,
    preferredSkillResults,
    experience,
    education,
    responsibilities,
  });

  return {
    engine: 'rule-based',
    version: JOB_MATCH_ENGINE_VERSION,
    configVersion: JOB_MATCH_CONFIG_VERSION,
    aiGenerated: false,
    overallScore,
    assessment,
    insufficientInformation: overallScore === null,
    applicableWeight,
    summary: `${summaryParts.join('; ')}.`,
    limitationNote:
      'This is an internal rule-based compatibility estimate, not an employer’s actual ATS score. It does not guarantee selection or an interview. Only requirements present in the supplied job description are evaluated, and categories the employer did not specify are not penalized.',
    scoreBreakdown,
    requiredSkills: requiredSkillResults,
    preferredSkills: preferredSkillResults,
    otherRequirements: otherResults,
    experienceAlignment: experience.requirements,
    educationAlignment: education.requirements,
    responsibilityAlignment: responsibilities.requirements,
    experienceDetected: experience.detected,
    educationDetected: education.detected,
    missingRequirements,
    recommendations,
    jobDescriptionHash: job?.contentHash || '',
    resumeContentHash: resumeContext.contentHash,
    jobSnapshot: {
      id: job?._id || job?.id || '',
      title: jobTitle,
      company: job?.company || '',
      location: job?.location || '',
      employmentType: job?.employmentType || '',
      contentHash: job?.contentHash || '',
      requirements: jobProfile,
    },
    resumeSnapshot: resumeContext.resumeSnapshot,
    resumeSkills: resumeContext.skills.map((skill) => ({
      name: skill.canonical || skill.name,
      evidence: skill.evidence || '',
      section: skill.sectionKey || '',
      demonstrated: DEMONSTRATED_SECTION_KEYS.includes(skill.sectionKey),
    })),
  };
};

/** Context for the Skill Gap module, exposed by a read-only API. */
export const toSkillGapContext = (match) => {
  const snapshot = plain(match?.jobSnapshot || {});
  const requirements = snapshot.requirements || {};
  const byStatus = (items, status) =>
    (items || [])
      .filter((item) => item.status === status)
      .map((item) => ({ name: item.requirement, evidence: item.evidence }));

  return {
    jobId: match?.jobDescription || snapshot.id || '',
    matchId: match?._id || match?.id || '',
    jobTitle: snapshot.title || '',
    company: snapshot.company || '',
    requiredSkills: (requirements.requiredSkills || []).map((item) => ({
      name: item.name,
      category: item.category,
      importance: item.importance || 'required',
      evidence: '',
    })),
    preferredSkills: (requirements.preferredSkills || []).map((item) => ({
      name: item.name,
      category: item.category,
      importance: 'preferred',
      evidence: '',
    })),
    currentResumeSkills: (match?.resumeSkills || []).map((skill) => ({
      name: skill.name,
      evidence: skill.evidence,
      section: skill.section,
      demonstrated: skill.demonstrated,
    })),
    matchedRequiredSkills: byStatus(match?.requiredSkills, MATCH_STATUS.matched),
    partialSkills: [
      ...byStatus(match?.requiredSkills, MATCH_STATUS.partial),
      ...byStatus(match?.preferredSkills, MATCH_STATUS.partial),
    ],
    missingRequiredSkills: byStatus(match?.requiredSkills, MATCH_STATUS.missing),
    note: 'This context is saved with the match and can be read securely by the Skill Gap module through /api/jobs/matches/:id/skill-gap-context.',
  };
};
