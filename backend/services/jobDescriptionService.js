import crypto from 'node:crypto';
import AppError from '../utils/AppError.js';
import {
  JOB_MATCH_CONFIG_VERSION,
  JOB_MATCH_ENGINE_VERSION,
  JOB_MATCH_LIMITS,
  PREFERRED_MARKERS,
} from '../config/jobMatching.js';
import { detectCatalogSkills, resolveSkillToken } from '../data/jobSkillCatalog.js';

const cleanText = (value = '') => String(value || '').replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim();

const collapse = (value = '') => cleanText(value).replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();

const truncate = (value, length) => String(value || '').slice(0, length);

const normalizeKey = (value = '') => collapse(value).toLowerCase().replace(/\s+/g, ' ').trim();

const escapeRegExp = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listFrom = (value, { splitCommas = false } = {}) => {
  if (value === undefined || value === null) return [];
  const entries = Array.isArray(value)
    ? value
    : splitCommas
      ? String(value).split(/[\n,;|]+/)
      : String(value).split(/\n|;/);

  const seen = new Set();
  const items = [];
  for (const entry of entries) {
    const cleaned = collapse(entry);
    if (!cleaned) continue;
    const limited = truncate(cleaned, JOB_MATCH_LIMITS.maxStructuredItemChars);
    const key = normalizeKey(limited);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(limited);
    if (items.length >= JOB_MATCH_LIMITS.maxStructuredItems) break;
  }
  return items;
};

const stripBullet = (line = '') =>
  collapse(line)
    .replace(/^[\s>*_•●▪◦‣∙\-–—]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^[A-Z][.)]\s+/, '')
    .replace(/[*_]{1,2}/g, '')
    .trim();

const HEADING_RULES = [
  {
    key: 'responsibilities',
    pattern:
      /^(?:key\s+)?(?:responsibilities|duties|what\s+you(?:'|’)?ll\s+do|what\s+you\s+will\s+do|what\s+you(?:'|’)?ll\s+be\s+doing|the\s+role|day[-\s]to[-\s]day|you\s+will|key\s+duties)\b/i,
  },
  {
    key: 'preferred',
    pattern:
      /^(?:preferred(?:\s+(?:qualifications?|skills?|experience|background))?|nice\s+to\s+have|good\s+to\s+have|great\s+to\s+have|great\s+if\s+you\s+have|bonus(?:\s+(?:skills?|points?))?|desired(?:\s+(?:skills?|experience))?|plus|advantageous|a\s+plus)\b/i,
  },
  {
    key: 'education',
    pattern:
      /^(?:education(?:al)?(?:\s+(?:background|requirements?))?|academic(?:\s+(?:background|qualifications?|requirements?))?|degrees?|educational\s+requirements?)\b/i,
  },
  {
    key: 'experience',
    pattern:
      /^(?:(?:minimum|relevant|work|professional)\s+)?(?:experience(?:\s+requirements?)?|years\s+of\s+experience|background)\b/i,
  },
  {
    key: 'required',
    pattern:
      /^(?:required(?:\s+(?:qualifications?|skills?|experience))?|requirements?|minimum(?:\s+(?:qualifications?|requirements?))?|basic\s+qualifications?|must[-\s]have|essential(?:\s+skills?)?|what\s+you(?:'|’)?ll\s+need|what\s+you\s+will\s+need|what\s+you(?:'|’)?ll\s+bring|what\s+you\s+bring|what\s+we(?:'|’)?re\s+looking\s+for|who\s+you\s+are|you\s+have|qualifications?|skills?\s+(?:and|&)\s+experience|requirements?\s+(?:and|&)\s+qualifications?)\b/i,
  },
  {
    key: 'skills',
    pattern:
      /^(?:technical\s+skills?|skills?|technologies|tools\s+(?:and|&)\s+technologies|tech\s+stack|core\s+competencies|technical\s+proficiency)\b/i,
  },
  {
    key: 'certifications',
    pattern: /^(?:certifications?|licen[cs]es?(?:\s+and\s+certifications?)?)\b/i,
  },
  {
    key: 'other',
    pattern: /^(?:other(?:\s+requirements?)?|additional\s+information|soft\s+skills?|interpersonal\s+skills?)\b/i,
  },
  {
    key: 'context',
    pattern:
      /^(?:about(?:\s+(?:the\s+)?(?:role|job|us|company|team))?|role\s+overview|overview|company|job\s+description|position|summary|the\s+opportunity|why\s+join\s+us|who\s+we\s+are|our\s+team|benefits|perks|compensation|what\s+we\s+offer|equal\s+opportunity)\b/i,
  },
];

const isHeading = (cleaned) => {
  if (!cleaned) return null;
  for (const rule of HEADING_RULES) {
    const match = cleaned.match(rule.pattern);
    if (!match) continue;
    const rest = cleaned.slice(match[0].length).trim();
    // "Experience with REST APIs" is a requirement, not a section heading.
    if (rest && !/^[:\-–—]/.test(rest)) continue;
    return {
      section: rule.key,
      remainder: rest.replace(/^[:\-–—]\s*/, '').trim(),
    };
  }
  return null;
};

const INLINE_HEADING_LABELS = [
  'key responsibilities',
  'what you will be doing',
  "what you'll be doing",
  'what you will do',
  "what you'll do",
  'key duties',
  'responsibilities',
  'duties',
  'the role',
  'day to day',
  'preferred qualifications',
  'preferred experience',
  'preferred background',
  'preferred skills',
  'great if you have',
  'nice to have',
  'good to have',
  'great to have',
  'bonus skills',
  'bonus points',
  'desired skills',
  'desired experience',
  'advantageous',
  'a plus',
  'educational requirements',
  'education',
  'academic requirements',
  'academic qualifications',
  'degree',
  'required qualifications',
  'required skills',
  'required experience',
  'professional experience',
  'relevant experience',
  'work experience',
  'years of experience',
  'experience',
  'minimum qualifications',
  'minimum requirements',
  'basic qualifications',
  'must have',
  "what you'll need",
  'what you will need',
  "what you'll bring",
  'what you bring',
  "what we're looking for",
  'who you are',
  'qualifications',
  'skills and experience',
  'skills & experience',
  'technical skills',
  'tools and technologies',
  'tech stack',
  'core competencies',
  'technical proficiency',
  'technologies',
  'skills',
  'certifications',
  'other requirements',
  'additional information',
  'soft skills',
  'interpersonal skills',
  'about the role',
  'about the job',
  'about us',
  'role overview',
  'job description',
  'the opportunity',
  'why join us',
  'what we offer',
  'equal opportunity',
  'company',
  'position',
  'overview',
  'benefits',
  'perks',
  'compensation',
]
  .slice()
  .sort((a, b) => b.length - a.length);

const INLINE_HEADING_RE = new RegExp(
  `(^|[\\s.;!?])((?:${INLINE_HEADING_LABELS.map(escapeRegExp).join('|')})\\s*[:\\-–—])`,
  'gi'
);

const splitSentences = (line = '') =>
  collapse(line)
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    .map((part) => part.trim())
    .filter(Boolean);

const splitLongSegment = (line) => {
  if (line.length <= 320) return [line];
  // Split only at real sentence boundaries so abbreviations such as "Node.js"
  // or "B.Tech" are not broken apart.
  const parts = line.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).map((part) => part.trim()).filter(Boolean);
  if (parts.length <= 1) return [line];
  const merged = [];
  for (const part of parts) {
    if (part.length < 15 && merged.length) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`.trim();
    } else {
      merged.push(part);
    }
  }
  return merged;
};

/**
 * Turns pasted job text into logical lines even when the source has no line
 * breaks (common when copying from job boards). Inline bullets, numbered
 * lists, headings and long paragraph sentences become separate segments so
 * section detection still works on unstructured input.
 */
const segmentDescription = (text = '') => {
  let source = cleanText(text);
  if (!source) return [];

  // Normalise bullet glyphs and common inline list separators.
  source = source.replace(/[•●▪◦‣∙]/g, '\n');
  source = source.replace(/(^|\s)(\d{1,2}[.)])\s+/g, '$1\n$2 ');
  source = source.replace(/\s[-–—]\s+(?=[A-Z0-9])/g, '\n');

  // Put a heading that appears mid-paragraph on its own logical line.
  source = source.replace(INLINE_HEADING_RE, (match, prefix, heading) => `${prefix}\n${heading}`);

  const segments = [];
  for (const raw of source.split('\n')) {
    const cleared = stripBullet(raw);
    if (!cleared) continue;
    for (const part of splitLongSegment(cleared)) {
      const cleaned = stripBullet(part);
      if (cleaned) segments.push(cleaned);
    }
  }
  return segments;
};

/** Kept as the internal name used by metadata inference. */
const linesFrom = (text = '') => segmentDescription(text);

const PREFERRED_MARKER_PATTERN = new RegExp(
  `(?:^|\\s)(?:${PREFERRED_MARKERS.map(escapeRegExp).join('|')})(?=\\s|[:;,.!?]|$|[-–—])`,
  'i'
);

const hasPreferredMarker = (line = '') => PREFERRED_MARKER_PATTERN.test(line);

const hasRequiredMarker = (line = '') =>
  /\b(required|requirement|must[-\s]?have|minimum|mandatory|essential)\b/i.test(line);

const isNegated = (line = '') =>
  /\b(?:not\s+required|not\s+mandatory|isn['’]?t\s+required|doesn['’]?t\s+require|no\s+need|without\s+requiring|not\s+necessary)\b/i.test(
    line
  );

const CERTIFICATION_RE = /\b(?:certifications?|certified|certificate|licen[cs]e[sd]?|credential[s]?)\b/i;

const YEAR_RE = /\b(\d{1,2}(?:\.\d+)?)\s*(?:\+|plus)?\s*(?:years?|yrs?)\b/gi;

const extractYears = (text = '') => {
  const source = collapse(text);
  const values = [];
  for (const match of source.matchAll(YEAR_RE)) {
    const value = Number(match[1]);
    if (Number.isFinite(value) && value >= 0 && value <= 40) values.push(value);
  }

  const rangeMatch = source.match(
    /\b(\d{1,2})\s*(?:-|–|—|to)\s*(\d{1,2})\s*(?:\+|plus)?\s*(?:years?|yrs?)\b/i
  );
  if (rangeMatch) {
    const low = Number(rangeMatch[1]);
    const high = Number(rangeMatch[2]);
    if (Number.isFinite(low) && Number.isFinite(high)) {
      return { minYears: Math.min(low, high), maxYears: Math.max(low, high), raw: rangeMatch[0] };
    }
  }

  if (!values.length) return { minYears: null, maxYears: null, raw: '' };
  return { minYears: Math.min(...values), maxYears: Math.max(...values), raw: `${Math.min(...values)}+ years` };
};

const DEGREE_LEVELS = [
  { key: 'doctorate', level: 4, pattern: /\b(?:ph\.?d|doctorate|doctoral)\b/i },
  { key: 'master', level: 3, pattern: /\b(?:master(?:'s)?|m\.?tech|m\.?e\.?|msc|m\.?s\.?|mca|mba)\b/i },
  {
    key: 'bachelor',
    level: 2,
    pattern: /\b(?:bachelor(?:'s)?|b\.?tech|b\.?e\.?|bsc|b\.?s\.?|bca|undergraduate)\b/i,
  },
  { key: 'diploma', level: 1, pattern: /\b(?:diploma|associate(?:'s)?)\b/i },
];

/** Highest degree level mentioned. Used for resume evidence. */
const degreeLevelOf = (text = '') =>
  DEGREE_LEVELS.find((entry) => entry.pattern.test(text)) || { key: 'unspecified', level: 0 };

/**
 * Lowest degree level mentioned in a job requirement. "Bachelor's or Master's"
 * accepts a bachelor's degree, while "Master's degree" still requires a
 * master's. Preferred markers do not make a lower degree disappear.
 */
const minimumDegreeLevelOf = (text = '') => {
  const mentioned = DEGREE_LEVELS.filter((entry) => entry.pattern.test(text));
  if (!mentioned.length) return { key: 'unspecified', level: 0 };
  return mentioned.reduce((lowest, entry) => (entry.level < lowest.level ? entry : lowest));
};

const FIELD_GROUPS = [
  {
    key: 'computer-science',
    label: 'Computer Science / IT / Software Engineering',
    pattern:
      /\b(?:computer\s+science|information\s+technology|software\s+engineering|computer\s+engineering|information\s+systems|it)\b/i,
  },
  {
    key: 'engineering',
    label: 'Engineering',
    pattern: /\bengineering\b/i,
  },
  {
    key: 'data',
    label: 'Data / Analytics / Mathematics',
    pattern: /\b(?:data\s+science|data\s+analytics|statistics|mathematics|maths|machine\s+learning|artificial\s+intelligence)\b/i,
  },
  {
    key: 'business',
    label: 'Business / Commerce',
    pattern: /\b(?:business|commerce|finance|economics|management)\b/i,
  },
];

const fieldGroupOf = (text = '') => FIELD_GROUPS.find((entry) => entry.pattern.test(text)) || null;

const TITLE_ROLE_RE =
  /(?:engineer|developer|analyst|intern|manager|designer|scientist|architect|consultant|specialist|associate|lead|administrator)\b/i;

const looksLikeJobTitle = (line = '') =>
  line.length <= 100 &&
  TITLE_ROLE_RE.test(line) &&
  !/[:]/.test(line) &&
  !/\b(?:skills?|requirements?|responsibilities|qualifications?)\b/i.test(line);

const inferMetadata = ({ title, company, location, employmentType, content }) => {
  const lines = linesFrom(content);
  let inferredTitle = collapse(title);
  let inferredCompany = collapse(company);
  let inferredLocation = collapse(location);
  let inferredEmploymentType = collapse(employmentType);

  const titleLine = lines.find((line) => /^(?:job\s+title|position|role)\s*[:\-]/i.test(line));
  if (!inferredTitle && titleLine) {
    inferredTitle = collapse(titleLine.replace(/^(?:job\s+title|position|role)\s*[:\-]\s*/i, ''));
  }

  const companyLine = lines.find((line) => /^(?:company|organization|employer)\s*[:\-]/i.test(line));
  if (!inferredCompany && companyLine) {
    inferredCompany = collapse(companyLine.replace(/^(?:company|organization|employer)\s*[:\-]\s*/i, ''));
  }

  const locationLine = lines.find((line) => /^location\s*[:\-]/i.test(line));
  if (!inferredLocation && locationLine) {
    inferredLocation = collapse(locationLine.replace(/^location\s*[:\-]\s*/i, ''));
  }

  const employmentLine = lines.find((line) => /^(?:employment\s+type|job\s+type|type)\s*[:\-]/i.test(line));
  if (!inferredEmploymentType && employmentLine) {
    inferredEmploymentType = collapse(employmentLine.replace(/^(?:employment\s+type|job\s+type|type)\s*[:\-]\s*/i, ''));
  }

  const firstLine = lines[0] || '';
  const titleLike =
    /(?:engineer|developer|analyst|intern|manager|designer|scientist|architect|consultant|specialist|associate|lead|administrator)\b/i.test(
      firstLine
    ) && firstLine.length <= 100;

  if (titleLike) {
    const atMatch = firstLine.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
    if (atMatch) {
      if (!inferredTitle) inferredTitle = collapse(atMatch[1]);
      if (!inferredCompany) inferredCompany = collapse(atMatch[2]);
    } else if (!inferredTitle) {
      inferredTitle = firstLine.replace(/[|•].*$/, '').trim();
    }
  }

  return {
    title: truncate(inferredTitle, JOB_MATCH_LIMITS.maxTitleChars),
    company: truncate(inferredCompany, JOB_MATCH_LIMITS.maxCompanyChars),
    location: truncate(inferredLocation, JOB_MATCH_LIMITS.maxLocationChars),
    employmentType: truncate(inferredEmploymentType, JOB_MATCH_LIMITS.maxEmploymentTypeChars),
  };
};

const addRequirement = (map, requirement) => {
  if (!requirement) return;
  const name = collapse(requirement.name);
  const key = normalizeKey(name);
  if (!key || map.has(key)) return;
  map.set(key, {
    name: truncate(name, 160),
    category: requirement.category || 'custom',
    group: requirement.group || 'tools',
    importance: requirement.importance || 'required',
    evidence: truncate(requirement.evidence || '', 240),
    source: requirement.source || 'description',
    confidence: requirement.confidence || 'high',
  });
};

const buildRequirementList = (map) => [...map.values()];

const uniqueEvidence = (map, field = 'evidence') =>
  [...new Set([...map.values()].map((item) => collapse(item[field])).filter(Boolean))];

const structuredInput = (input = {}) => ({
  title: collapse(input.title),
  company: collapse(input.company),
  location: collapse(input.location),
  employmentType: collapse(input.employmentType),
  description: cleanText(input.description || input.content || input.jobDescription || ''),
  requiredSkills: listFrom(input.requiredSkills, { splitCommas: true }),
  preferredSkills: listFrom(input.preferredSkills, { splitCommas: true }),
  experienceRequirements: listFrom(input.experienceRequirements),
  educationRequirements: listFrom(input.educationRequirements),
  responsibilities: listFrom(input.responsibilities),
  otherRequirements: listFrom(input.otherRequirements),
  certifications: listFrom(input.certifications),
});

const hasStructuredSubstance = (data) =>
  [
    data.requiredSkills,
    data.preferredSkills,
    data.experienceRequirements,
    data.educationRequirements,
    data.responsibilities,
    data.otherRequirements,
    data.certifications,
  ].some((items) => items.length > 0);

const composeContent = (data) => {
  if (data.description) return data.description;
  const blocks = [
    data.title,
    data.company,
    data.location,
    data.employmentType,
    ...data.experienceRequirements,
    ...data.requiredSkills,
    ...data.preferredSkills,
    ...data.educationRequirements,
    ...data.responsibilities,
    ...data.otherRequirements,
    ...data.certifications,
  ].filter(Boolean);
  return blocks.join('\n');
};

const extractionTextFor = (data) => {
  const blocks = [data.description];
  const add = (label, items) => {
    if (!items.length) return;
    blocks.push(label);
    blocks.push(...items.map((item) => `- ${item}`));
  };
  add('Required skills', data.requiredSkills);
  add('Preferred skills', data.preferredSkills);
  add('Experience requirements', data.experienceRequirements);
  add('Education requirements', data.educationRequirements);
  add('Responsibilities', data.responsibilities);
  add('Other requirements', data.otherRequirements);
  add('Certifications', data.certifications);
  return blocks.filter(Boolean).join('\n');
};

const hashJobInput = (data) =>
  crypto
    .createHash('sha256')
    .update(
      [
        data.title,
        data.company,
        data.location,
        data.employmentType,
        data.description,
        ...data.requiredSkills,
        '---preferred---',
        ...data.preferredSkills,
        '---experience---',
        ...data.experienceRequirements,
        '---education---',
        ...data.educationRequirements,
        '---responsibilities---',
        ...data.responsibilities,
        '---other---',
        ...data.otherRequirements,
        '---certifications---',
        ...data.certifications,
      ].join('\n'),
      'utf8'
    )
    .digest('hex');

/**
 * Parses a pasted or structured job description into a stable, inspectable
 * requirement profile. Nothing is inferred beyond the supplied text.
 */
export const parseJobDescription = (input = {}) => {
  const structured = structuredInput(input);
  const content = composeContent(structured);

  if (structured.description && structured.description.length > JOB_MATCH_LIMITS.maxDescriptionChars) {
    throw new AppError(
      `Job description must be ${JOB_MATCH_LIMITS.maxDescriptionChars.toLocaleString()} characters or fewer.`,
      422
    );
  }

  if (!content && !hasStructuredSubstance(structured)) {
    throw new AppError('Paste a job description or enter structured job details before analyzing.', 422);
  }

  if (
    structured.description &&
    structured.description.length < JOB_MATCH_LIMITS.minDescriptionChars &&
    !hasStructuredSubstance(structured)
  ) {
    throw new AppError(
      `The job description is too short. Paste at least ${JOB_MATCH_LIMITS.minDescriptionChars} characters or add structured details.`,
      422
    );
  }

  if (structured.title.length > JOB_MATCH_LIMITS.maxTitleChars) {
    throw new AppError('Job title is too long.', 422);
  }
  if (structured.company.length > JOB_MATCH_LIMITS.maxCompanyChars) {
    throw new AppError('Company name is too long.', 422);
  }
  if (structured.location.length > JOB_MATCH_LIMITS.maxLocationChars) {
    throw new AppError('Job location is too long.', 422);
  }
  if (structured.employmentType.length > JOB_MATCH_LIMITS.maxEmploymentTypeChars) {
    throw new AppError('Employment type is too long.', 422);
  }

  const metadata = inferMetadata({ ...structured, content });
  const extractionText = extractionTextFor(structured);
  const lines = linesFrom(extractionText);

  const requiredMap = new Map();
  const preferredMap = new Map();
  const otherMap = new Map();
  const responsibilitiesMap = new Map();
  const experienceMap = new Map();
  const educationMap = new Map();
  const certificationMap = new Map();
  const uncertainMap = new Map();

  const addOther = (requirement) => addRequirement(otherMap, requirement);
  const addRequirementPreferringRequired = (map, requirement) => {
    const key = normalizeKey(requirement?.name);
    if (!key) return;
    if (map === preferredMap && requiredMap.has(key)) return;
    if (map === requiredMap) preferredMap.delete(key);
    addRequirement(map, requirement);
  };
  const addResponsibility = (text, source = 'description') => {
    const cleaned = truncate(collapse(text), 300);
    const key = normalizeKey(cleaned);
    if (!key || responsibilitiesMap.has(key)) return;
    // Ignore context-only fragments that are clearly not duties.
    if (cleaned.split(/\s+/).length < 3) return;
    const skills = detectCatalogSkills(cleaned)
      .filter((skill) => skill.category !== 'soft')
      .map((skill) => skill.name);
    responsibilitiesMap.set(key, {
      id: `responsibility-${responsibilitiesMap.size + 1}`,
      text: cleaned,
      skills,
      source,
    });
  };
  const addExperience = (text, source = 'description', importance = 'required') => {
    const cleaned = truncate(collapse(text), 320);
    const key = normalizeKey(cleaned);
    if (!key || experienceMap.has(key)) return;
    const years = extractYears(cleaned);
    experienceMap.set(key, {
      id: `experience-${experienceMap.size + 1}`,
      text: cleaned,
      years,
      importance,
      source,
    });
  };
  const addEducation = (text, source = 'description', importance = 'required') => {
    const cleaned = truncate(collapse(text), 320);
    const key = normalizeKey(cleaned);
    if (!key || educationMap.has(key)) return;
    educationMap.set(key, {
      id: `education-${educationMap.size + 1}`,
      text: cleaned,
      degreeLevel: minimumDegreeLevelOf(cleaned),
      field: fieldGroupOf(cleaned),
      importance,
      source,
    });
  };
  const addCertification = (text, importance = 'required', source = 'description') => {
    addRequirement(certificationMap, {
      name: text,
      category: 'certification',
      importance,
      evidence: text,
      source,
      confidence: 'high',
    });
  };

  // Explicit structured fields are authoritative.
  for (const token of structured.requiredSkills) {
    const definition = resolveSkillToken(token);
    if (!definition) continue;
    addRequirementPreferringRequired(requiredMap, {
      name: definition.name,
      category: definition.category,
      group: definition.group,
      importance: 'required',
      evidence: token,
      source: 'structured',
    });
  }
  for (const token of structured.preferredSkills) {
    const definition = resolveSkillToken(token);
    if (!definition) continue;
    addRequirementPreferringRequired(preferredMap, {
      name: definition.name,
      category: definition.category,
      group: definition.group,
      importance: 'preferred',
      evidence: token,
      source: 'structured',
    });
  }
  structured.experienceRequirements.forEach((item) =>
    addExperience(item, 'structured', hasPreferredMarker(item) ? 'preferred' : 'required')
  );
  structured.educationRequirements.forEach((item) => {
    const importance = hasPreferredMarker(item) ? 'preferred' : 'required';
    if (CERTIFICATION_RE.test(item) && !minimumDegreeLevelOf(item).level) {
      addCertification(item, importance, 'structured');
    } else {
      addEducation(item, 'structured', importance);
      if (CERTIFICATION_RE.test(item)) {
        addCertification(item, importance, 'structured');
      }
    }
  });
  structured.responsibilities.forEach((item) => addResponsibility(item, 'structured'));
  structured.otherRequirements.forEach((item) => {
    const softSkills = detectCatalogSkills(item).filter((skill) => skill.category === 'soft');
    if (softSkills.length) {
      softSkills.forEach((skill) =>
        addOther({
          name: skill.name,
          category: 'soft',
          importance: 'required',
          evidence: item,
          source: 'structured',
        })
      );
    } else {
      addOther({
        name: item,
        category: 'other',
        importance: 'required',
        evidence: item,
        source: 'structured',
      });
    }
  });
  structured.certifications.forEach((item) => addCertification(item, 'required', 'structured'));

  let section = 'required';
  let sawExplicitSection = false;
  let sawContextSection = false;

  const addSkillRequirement = (skill, target, { importance, evidence, source, confidence }) => {
    addRequirementPreferringRequired(target, {
      name: skill.name,
      category: skill.category,
      group: skill.group,
      importance,
      evidence,
      source,
      confidence,
    });
  };

  const processLine = (line, lineSection) => {
    const sourceSection = lineSection || requiredSectionFallback();
    if (sourceSection === 'context') {
      sawContextSection = true;
      return;
    }

    const preferred = hasPreferredMarker(line) || sourceSection === 'preferred';
    const requiredMarker = hasRequiredMarker(line);
    const negated = isNegated(line);
    const technicalSkills = detectCatalogSkills(line).filter((skill) => skill.category !== 'soft');
    const softSkills = detectCatalogSkills(line).filter((skill) => skill.category === 'soft');
    const isCertificationLine = CERTIFICATION_RE.test(line);

    const isRoleContextSection = sourceSection === 'responsibilities';
    const technicalImportance = preferred
      ? 'preferred'
      : isRoleContextSection && !requiredMarker
        ? 'responsibility'
        : 'required';

    const shouldExtractSkills = !['education', 'certifications'].includes(sourceSection);

    if (technicalSkills.length && shouldExtractSkills) {
      technicalSkills.forEach((skill) => {
        if (negated) {
          addRequirement(uncertainMap, {
            name: skill.name,
            category: skill.category,
            group: skill.group,
            importance: 'uncertain',
            evidence: line,
            confidence: 'low',
            source: 'description',
          });
          return;
        }
        const target =
          technicalImportance === 'preferred'
            ? preferredMap
            : technicalImportance === 'responsibility'
              ? null
              : requiredMap;
        if (target) {
          addSkillRequirement(skill, target, {
            importance: technicalImportance,
            evidence: line,
            source: 'description',
            confidence:
              sourceSection === 'required' || sourceSection === 'skills' || sourceSection === 'structured'
                ? 'high'
                : 'medium',
          });
        }
      });
    }

    if (softSkills.length && shouldExtractSkills) {
      softSkills.forEach((skill) =>
        addOther({
          name: skill.name,
          category: 'soft',
          importance: preferred ? 'preferred' : 'required',
          evidence: line,
          source: 'description',
        })
      );
    }

    if (isRoleContextSection) {
      if (!preferred) addResponsibility(line);
      return;
    }

    if (sourceSection === 'certifications') {
      addCertification(line, preferred ? 'preferred' : 'required');
      return;
    }

    // Unstructured descriptions often bury duties in normal sentences rather
    // than bullets. Recognise clear action language without discarding the
    // skills that appear in the same sentence.
    const isDutySentence =
      /\b(?:you(?:'|’)?ll|you\s+will)\s+(?:also\s+)?(?:design|build|develop|create|deploy|maintain|manage|analy[sz]e|monitor|collaborate|implement|support|optimi[sz]e|own|lead|write|test|integrate|deliver|work)\b/i.test(
        line
      ) ||
      /^(?:design|build|develop|create|deploy|maintain|manage|analy[sz]e|monitor|collaborate|implement|support|optimi[sz]e|own|lead|write|test|integrate|deliver)\b/i.test(
        line
      );
    if (isDutySentence && !preferred) addResponsibility(line);

    const hasDegreeLanguage =
      /\b(?:bachelor(?:'s)?|master(?:'s)?|b\.?tech|m\.?tech|degree|ph\.?d|doctorate|diploma|bsc|msc|bca|mca|undergraduate)\b/i.test(
        line
      );
    if (hasDegreeLanguage && sourceSection !== 'education') {
      addEducation(line, 'description', preferred ? 'preferred' : 'required');
    }

    if (sourceSection === 'other' && !technicalSkills.length) {
      addOther({
        name: line,
        category: 'other',
        importance: preferred ? 'preferred' : 'required',
        evidence: line,
        source: 'description',
      });
    }

    if (sourceSection === 'education') {
      if (isCertificationLine && !minimumDegreeLevelOf(line).level) {
        addCertification(line, preferred ? 'preferred' : 'required');
      } else {
        addEducation(line, 'description', preferred ? 'preferred' : 'required');
        if (isCertificationLine) addCertification(line, preferred ? 'preferred' : 'required');
      }
      return;
    }

    if (isCertificationLine && sourceSection !== 'responsibilities') {
      addCertification(line, preferred ? 'preferred' : 'required');
    }

    const hasExplicitDuration = /\b(?:\d{1,2}(?:\.\d+)?\s*(?:\+|plus)?\s*(?:years?|yrs?))\b/i.test(line);
    const hasEntryLanguage = /\b(?:internship|intern|fresher|entry[-\s]level|new\s+graduate|graduate\s+program)\b/i.test(
      line
    );
    if (
      sourceSection === 'experience' ||
      (hasExplicitDuration && sourceSection !== 'responsibilities') ||
      (hasEntryLanguage && sourceSection !== 'responsibilities' && !preferred && !technicalSkills.length)
    ) {
      addExperience(line, 'description', preferred ? 'preferred' : 'required');
    }
  };

  const requiredSectionFallback = () => (section === 'context' ? 'context' : section);

  let firstSegment = true;
  const processSegment = (line) => {
    if (firstSegment) {
      firstSegment = false;
      // A leading job title is metadata, not a skill requirement.
      if (looksLikeJobTitle(line)) return;
    }
    const heading = isHeading(line);
    if (heading) {
      section = heading.section;
      if (heading.section !== 'context') sawExplicitSection = true;
      if (heading.section === 'context') sawContextSection = true;
      if (heading.remainder) {
        const pieces = heading.remainder
          .split(/\s*[;•]\s*/)
          .flatMap((piece) => splitSentences(piece))
          .map((piece) => piece.trim())
          .filter(Boolean);
        (pieces.length > 1 ? pieces : [heading.remainder]).forEach((piece) => processLine(piece, heading.section));
      }
      return;
    }
    processLine(line, section);
  };

  for (const line of lines) processSegment(line);

  // A skill listed as preferred but also explicitly required is treated as
  // required once, not as two contradictory requirements.
  for (const key of [...preferredMap.keys()]) {
    if (requiredMap.has(key)) preferredMap.delete(key);
  }
  for (const key of [...uncertainMap.keys()]) {
    if (requiredMap.has(key) || preferredMap.has(key)) uncertainMap.delete(key);
  }

  // If the description never had a heading, keep the default requirement
  // classification but reduce confidence so the UI can label it honestly.
  if (!sawExplicitSection) {
    for (const requirement of requiredMap.values()) {
      if (requirement.confidence === 'high') requirement.confidence = 'medium';
    }
  }

  const allExperienceText = [...experienceMap.values()].map((item) => item.text).join('\n');
  const requiredExperienceText = [...experienceMap.values()]
    .filter((item) => item.importance !== 'preferred')
    .map((item) => item.text)
    .join('\n');
  const requiredEducationText = [...educationMap.values()]
    .filter((item) => item.importance !== 'preferred')
    .map((item) => item.text)
    .join('\n');
  const allText = lines.join('\n');
  const years = extractYears(requiredExperienceText || allExperienceText);

  const degreeLevel = degreeLevelOf(requiredEducationText);
  const field = fieldGroupOf(requiredEducationText);
  const entryLevel =
    /\b(?:fresher|entry[-\s]level|new\s+graduate|graduate\s+program|0\s*(?:-|–|to)\s*1\s*years?)\b/i.test(allText) ||
    (years.minYears === 0 && years.maxYears !== null && years.maxYears <= 1);

  const responsibilities = [...responsibilitiesMap.values()].slice(0, 15);
  const experienceRequirements = [...experienceMap.values()].slice(0, 15);
  const educationRequirements = [...educationMap.values()].slice(0, 10);
  const certificationRequirements = [...certificationMap.values()].slice(0, 10);
  const otherRequirements = [...otherMap.values()].slice(0, 15);

  const extractionWarnings = [];
  if (!sawExplicitSection) {
    extractionWarnings.push(
      'No clear section headings were found. Requirements were inferred from sentence wording, so review the extracted items before relying on the score.'
    );
  }
  if (!requiredMap.size && !preferredMap.size) {
    extractionWarnings.push(
      'No recognised skill requirements were extracted. If the job lists specific skills, add them under structured job details.'
    );
  } else if (content.length > 600 && requiredMap.size + preferredMap.size < 2) {
    extractionWarnings.push(
      'Only a few skills were recognised from a long description. Check the pasted wording or add the missing skills as structured details.'
    );
  }
  if (!responsibilities.length) {
    extractionWarnings.push('No responsibilities were identified. Add them as structured details if the description lists duties.');
  }
  if (!experienceRequirements.length) {
    extractionWarnings.push(
      'No experience expectation was identified. Experience will be marked Not Specified rather than assumed.'
    );
  }
  if (!educationRequirements.length && !certificationRequirements.length) {
    extractionWarnings.push(
      'No education or certification requirement was identified. Education will be marked Not Specified rather than assumed.'
    );
  }
  if (uncertainMap.size) {
    extractionWarnings.push(
      `${uncertainMap.size} requirement(s) are marked Uncertain because the wording is negated or ambiguous.`
    );
  }

  return {
    engine: 'rule-based',
    version: JOB_MATCH_ENGINE_VERSION,
    engineVersion: JOB_MATCH_ENGINE_VERSION,
    configVersion: JOB_MATCH_CONFIG_VERSION,
    aiGenerated: false,
    title: metadata.title,
    company: metadata.company,
    location: metadata.location,
    employmentType: metadata.employmentType,
    metadata: {
      title: metadata.title,
      company: metadata.company,
      location: metadata.location,
      employmentType: metadata.employmentType,
    },
    rawSections: {
      required: uniqueEvidence(requiredMap),
      preferred: uniqueEvidence(preferredMap),
      education: uniqueEvidence(educationMap, 'text'),
      experience: uniqueEvidence(experienceMap, 'text'),
      responsibilities: uniqueEvidence(responsibilitiesMap, 'text'),
      other: uniqueEvidence(otherMap),
    },
    content,
    contentHash: hashJobInput({ ...structured, description: content }),
    source: structured.description ? (hasStructuredSubstance(structured) ? 'mixed' : 'pasted') : 'structured',
    input: {
      requiredSkills: structured.requiredSkills,
      preferredSkills: structured.preferredSkills,
      experienceRequirements: structured.experienceRequirements,
      educationRequirements: structured.educationRequirements,
      responsibilities: structured.responsibilities,
      otherRequirements: structured.otherRequirements,
      certifications: structured.certifications,
    },
    requirements: {
      requiredSkills: buildRequirementList(requiredMap),
      preferredSkills: buildRequirementList(preferredMap),
      experience: {
        specified: experienceRequirements.length > 0,
        requirements: experienceRequirements,
        minYears: years.minYears,
        maxYears: years.maxYears,
        entryLevel,
        requiresInternship: /\binternship|intern\b/i.test(allText),
        requiresProjects: /\bprojects?\b/i.test(allExperienceText),
      },
      education: {
        specified: educationRequirements.length > 0 || certificationRequirements.length > 0,
        requirements: educationRequirements,
        degreeLevel,
        field,
        certifications: certificationRequirements,
      },
      responsibilities,
      otherRequirements,
      uncertain: buildRequirementList(uncertainMap),
      extractionWarnings,
      extractionNotes: [
        'Skills found under responsibilities are treated as role context, not mandatory requirements.',
        'Requirements without an explicit section heading are marked with medium confidence.',
        'Categories the job description does not mention are marked Not Specified and are excluded from the weighted score.',
      ],
    },
    extractionWarnings,
    limitationNote:
      'This extraction is based only on the wording in the job description. It is a rule-based interpretation, not the employer’s own requirement system. Unspecified categories are marked Not Specified and are not scored.',
  };
};

/** Exported for deterministic unit checks. */
export const jobDescriptionFingerprint = (content = '') =>
  crypto.createHash('sha256').update(collapse(content).toLowerCase(), 'utf8').digest('hex');

export const hashContent = (content = '') => jobDescriptionFingerprint(content);

export {
  cleanText,
  normalizeKey,
  extractYears,
  degreeLevelOf,
  minimumDegreeLevelOf,
  fieldGroupOf,
  escapeRegExp,
};
