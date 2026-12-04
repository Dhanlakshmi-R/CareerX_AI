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
    .replace(/^[\s>*_•●▪◦\-–—]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^[A-Z][.)]\s+/, '')
    .replace(/[*_]{1,2}/g, '')
    .trim();

const linesFrom = (text = '') => {
  const lines = [];
  for (const raw of cleanText(text).split('\n')) {
    const cleaned = stripBullet(raw);
    if (cleaned) lines.push(cleaned);
  }
  return lines;
};

const HEADING_RULES = [
  {
    key: 'responsibilities',
    pattern:
      /^(?:key\s+)?(?:responsibilities|duties|what\s+you(?:'|’)?ll\s+do|what\s+you\s+will\s+do|the\s+role|role\s+overview|day[-\s]to[-\s]day|about\s+the\s+role)\b/i,
  },
  {
    key: 'preferred',
    pattern:
      /^(?:preferred(?:\s+qualifications?|\s+skills?)?|nice\s+to\s+have|good\s+to\s+have|great\s+to\s+have|bonus(?:\s+skills?)?|desired(?:\s+skills?)?|plus|advantageous)\b/i,
  },
  {
    key: 'education',
    pattern: /^(?:education(?:al)?|academic|degree|educational\s+requirements?)\b/i,
  },
  {
    key: 'experience',
    pattern: /^(?:relevant\s+)?(?:experience|work\s+experience|professional\s+experience)\b/i,
  },
  {
    key: 'required',
    pattern:
      /^(?:required(?:\s+qualifications?|\s+skills?)?|requirements?|minimum(?:\s+qualifications?)?|basic\s+qualifications?|must[-\s]have|what\s+you(?:'|’)?ll\s+need|what\s+you\s+will\s+need|what\s+we(?:'|’)?re\s+looking\s+for|who\s+you\s+are|qualifications?)\b/i,
  },
  {
    key: 'skills',
    pattern:
      /^(?:technical\s+skills?|skills?|technologies|tech\s+stack|core\s+competencies|technical\s+proficiency)\b/i,
  },
  {
    key: 'other',
    pattern: /^(?:other(?:\s+requirements?)?|additional\s+information|soft\s+skills?|interpersonal\s+skills?)\b/i,
  },
];

const isHeading = (cleaned) => {
  if (!cleaned || cleaned.length > 100) return null;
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

const PREFERRED_MARKER_PATTERN = new RegExp(
  `(?:^|\\s)(?:${PREFERRED_MARKERS.map(escapeRegExp).join('|')})(?=\\s|:|$|[-–—])`,
  'i'
);

const hasPreferredMarker = (line = '') => PREFERRED_MARKER_PATTERN.test(line);

const hasRequiredMarker = (line = '') =>
  /\b(required|requirement|must[-\s]?have|minimum|mandatory)\b/i.test(line);

const isNegated = (line = '') =>
  /\b(?:not\s+required|not\s+mandatory|isn['’]?t\s+required|doesn['’]?t\s+require|no\s+need|without\s+requiring)\b/i.test(
    line
  );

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

const degreeLevelOf = (text = '') =>
  DEGREE_LEVELS.find((entry) => entry.pattern.test(text)) || { key: 'unspecified', level: 0 };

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

const inferMetadata = ({ title, company, content }) => {
  const lines = linesFrom(content);
  let inferredTitle = collapse(title);
  let inferredCompany = collapse(company);

  const titleLine = lines.find((line) => /^(?:job\s+title|position|role)\s*[:\-]/i.test(line));
  if (!inferredTitle && titleLine) {
    inferredTitle = collapse(titleLine.replace(/^(?:job\s+title|position|role)\s*[:\-]\s*/i, ''));
  }

  const companyLine = lines.find((line) => /^(?:company|organization|employer)\s*[:\-]/i.test(line));
  if (!inferredCompany && companyLine) {
    inferredCompany = collapse(companyLine.replace(/^(?:company|organization|employer)\s*[:\-]\s*/i, ''));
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
  const addResponsibility = (text, source = 'description') => {
    const cleaned = truncate(collapse(text), 300);
    const key = normalizeKey(cleaned);
    if (!key || responsibilitiesMap.has(key)) return;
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
  const addExperience = (text, source = 'description') => {
    const cleaned = truncate(collapse(text), 320);
    const key = normalizeKey(cleaned);
    if (!key || experienceMap.has(key)) return;
    const years = extractYears(cleaned);
    experienceMap.set(key, {
      id: `experience-${experienceMap.size + 1}`,
      text: cleaned,
      years,
      source,
    });
  };
  const addEducation = (text, source = 'description') => {
    const cleaned = truncate(collapse(text), 320);
    const key = normalizeKey(cleaned);
    if (!key || educationMap.has(key)) return;
    educationMap.set(key, {
      id: `education-${educationMap.size + 1}`,
      text: cleaned,
      degreeLevel: degreeLevelOf(cleaned),
      field: fieldGroupOf(cleaned),
      source,
    });
  };

  // Explicit structured fields are authoritative.
  for (const token of structured.requiredSkills) {
    const definition = resolveSkillToken(token);
    if (!definition) continue;
    addRequirement(requiredMap, {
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
    addRequirement(preferredMap, {
      name: definition.name,
      category: definition.category,
      group: definition.group,
      importance: 'preferred',
      evidence: token,
      source: 'structured',
    });
  }
  structured.experienceRequirements.forEach((item) => addExperience(item, 'structured'));
  structured.educationRequirements.forEach((item) => {
    addEducation(item, 'structured');
    if (/certif/i.test(item)) {
      addRequirement(certificationMap, {
        name: item,
        category: 'certification',
        importance: 'required',
        evidence: item,
        source: 'structured',
      });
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
  structured.certifications.forEach((item) =>
    addRequirement(certificationMap, {
      name: item,
      category: 'certification',
      importance: 'required',
      evidence: item,
      source: 'structured',
    })
  );

  let section = 'required';
  let sawExplicitSection = false;

  const processLine = (line, lineSection) => {
    const preferred = hasPreferredMarker(line) || lineSection === 'preferred';
    const requiredMarker = hasRequiredMarker(line);
    const negated = isNegated(line);
    const sourceSection = lineSection || 'required';
    const technicalSkills = detectCatalogSkills(line).filter((skill) => skill.category !== 'soft');
    const softSkills = detectCatalogSkills(line).filter((skill) => skill.category === 'soft');

    const technicalImportance = preferred ? 'preferred' : requiredMarker || sourceSection !== 'responsibilities' ? 'required' : 'responsibility';

    if (technicalSkills.length) {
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
          addRequirement(target, {
            name: skill.name,
            category: skill.category,
            group: skill.group,
            importance: technicalImportance,
            evidence: line,
            source: 'description',
            confidence: sourceSection === 'required' || sourceSection === 'skills' ? 'high' : 'medium',
          });
        }
      });
    }

    if (softSkills.length) {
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

    if (sourceSection === 'responsibilities' && !preferred) {
      addResponsibility(line);
      return;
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
      addEducation(line);
      if (/certif/i.test(line)) {
        addRequirement(certificationMap, {
          name: line,
          category: 'certification',
          importance: preferred ? 'preferred' : 'required',
          evidence: line,
          source: 'description',
        });
      }
    }

    if (
      sourceSection === 'experience' ||
      /\b(?:experience|years?|yrs?|internship|fresher|entry[-\s]level|graduate)\b/i.test(line)
    ) {
      if (/\b(?:experience|years?|yrs?|internship|fresher|entry[-\s]level|graduate)\b/i.test(line)) {
        addExperience(line);
      }
    }
  };

  for (const line of lines) {
    const heading = isHeading(line);
    if (heading) {
      section = heading.section;
      sawExplicitSection = true;
      if (heading.remainder) processLine(heading.remainder, heading.section);
      continue;
    }
    processLine(line, section);
  }

  // If the description never had a heading, keep the default requirement
  // classification but reduce confidence so the UI can label it honestly.
  if (!sawExplicitSection) {
    for (const requirement of requiredMap.values()) {
      if (requirement.confidence === 'high') requirement.confidence = 'medium';
    }
  }

  const allExperienceText = [...experienceMap.values()].map((item) => item.text).join('\n');
  const allEducationText = [...educationMap.values()].map((item) => item.text).join('\n');
  const allText = lines.join('\n');
  const years = extractYears(allExperienceText || allText);

  const degreeLevel = degreeLevelOf(allEducationText);
  const field = fieldGroupOf(allEducationText);
  const entryLevel =
    /\b(?:fresher|entry[-\s]level|new\s+graduate|graduate\s+program|0\s*(?:-|–|to)\s*1\s*years?)\b/i.test(allText) ||
    (years.minYears === 0 && years.maxYears !== null && years.maxYears <= 1);

  const responsibilities = [...responsibilitiesMap.values()].slice(0, 15);
  const experienceRequirements = [...experienceMap.values()].slice(0, 15);
  const educationRequirements = [...educationMap.values()].slice(0, 10);
  const certificationRequirements = [...certificationMap.values()].slice(0, 10);
  const otherRequirements = [...otherMap.values()].slice(0, 15);

  return {
    engine: 'rule-based',
    version: JOB_MATCH_ENGINE_VERSION,
    configVersion: JOB_MATCH_CONFIG_VERSION,
    aiGenerated: false,
    title: metadata.title,
    company: metadata.company,
    location: structured.location,
    employmentType: structured.employmentType,
    metadata: {
      title: metadata.title,
      company: metadata.company,
      location: structured.location,
      employmentType: structured.employmentType,
    },
    rawSections: {
      required: [...requiredMap.values()].map((item) => item.evidence).filter(Boolean),
      preferred: [...preferredMap.values()].map((item) => item.evidence).filter(Boolean),
      education: [...educationMap.values()].map((item) => item.text),
      experience: [...experienceMap.values()].map((item) => item.text),
      responsibilities: [...responsibilitiesMap.values()].map((item) => item.text),
      other: [...otherMap.values()].map((item) => item.evidence).filter(Boolean),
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
        specified: educationRequirements.length > 0,
        requirements: educationRequirements,
        degreeLevel,
        field,
        certifications: certificationRequirements,
      },
      responsibilities,
      otherRequirements,
      uncertain: buildRequirementList(uncertainMap),
      extractionNotes: [
        'Skills found under responsibilities are treated as role context, not mandatory requirements.',
        'Requirements without an explicit section heading are marked with medium confidence.',
      ],
    },
    limitationNote:
      'This extraction is based only on the wording in the job description. It is a rule-based interpretation, not the employer’s own requirement system.',
  };
};

/** Exported for deterministic unit checks. */
export const jobDescriptionFingerprint = (content = '') =>
  crypto.createHash('sha256').update(collapse(content).toLowerCase(), 'utf8').digest('hex');

export const hashContent = (content = '') => jobDescriptionFingerprint(content);

export { cleanText, normalizeKey, extractYears, degreeLevelOf, fieldGroupOf, escapeRegExp };
