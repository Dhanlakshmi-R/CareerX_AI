/**
 * Job Description Matcher configuration.
 * Weights are intentionally separate from the Resume Analyzer weights.
 */
export const JOB_MATCH_WEIGHTS = Object.freeze({
  requiredSkills: 40,
  preferredSkills: 15,
  experience: 20,
  education: 10,
  responsibilities: 15,
});

export const JOB_MATCH_ENGINE_VERSION = '1.0.0';
export const JOB_MATCH_CONFIG_VERSION = '1.0.0';

export const JOB_MATCH_LIMITS = Object.freeze({
  minDescriptionChars: 40,
  maxDescriptionChars: 30000,
  maxStructuredItems: 40,
  maxStructuredItemChars: 400,
  maxTitleChars: 120,
  maxCompanyChars: 120,
  maxLocationChars: 120,
  maxEmploymentTypeChars: 60,
});

export const MATCH_LABELS = Object.freeze([
  { min: 85, label: 'Excellent Match' },
  { min: 70, label: 'Good Match' },
  { min: 55, label: 'Moderate Match' },
  { min: 40, label: 'Partial Match' },
  { min: 0, label: 'Low Match' },
]);

export const matchLabelFor = (score) =>
  MATCH_LABELS.find((entry) => score >= entry.min)?.label || 'Low Match';

export const PREFERRED_MARKERS = Object.freeze([
  'preferred',
  'preferably',
  'nice to have',
  'good to have',
  'great to have',
  'bonus',
  'advantage',
  'advantageous',
  'plus',
  'desired',
  'optional',
]);

export const MATCH_STATUS = Object.freeze({
  matched: 'Matched',
  partial: 'Partially Matched',
  missing: 'Missing',
  uncertain: 'Uncertain',
  notSpecified: 'Not specified by employer',
});

/** Sections where a skill is treated as demonstrated, not just mentioned. */
export const DEMONSTRATED_SECTION_KEYS = Object.freeze([
  'projects',
  'experience',
  'internships',
]);

/** Resume sections that provide meaningful evidence for job matching. */
export const RESUME_EVIDENCE_SECTION_KEYS = Object.freeze([
  'summary',
  'technicalSkills',
  'softSkills',
  'projects',
  'experience',
  'internships',
  'certifications',
  'achievements',
  'publications',
  'additional',
]);
