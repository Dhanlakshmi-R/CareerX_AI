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

/**
 * Version history:
 * - 1.0.0: initial rule-based matcher.
 * - 1.1.0: robust JD segmentation, alias detection, explicit Not Specified
 *   handling, conservative Uncertain scoring, and consistent weighted scoring.
 * Historical match reports keep the version they were computed with.
 */
export const JOB_MATCH_ENGINE_VERSION = '1.1.0';
export const JOB_MATCH_CONFIG_VERSION = '1.1.0';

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
  { min: 80, label: 'Strong Match' },
  { min: 60, label: 'Moderate Match' },
  { min: 40, label: 'Partial Match' },
  { min: 1, label: 'Low Match' },
]);

export const INSUFFICIENT_INFORMATION_LABEL = 'Insufficient Information';

export const matchLabelFor = (score) => {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return INSUFFICIENT_INFORMATION_LABEL;
  }
  return MATCH_LABELS.find((entry) => Number(score) >= entry.min)?.label || 'Low Match';
};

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
  'a plus',
]);

export const MATCH_STATUS = Object.freeze({
  matched: 'Matched',
  partial: 'Partially Matched',
  missing: 'Missing',
  uncertain: 'Uncertain',
  notSpecified: 'Not Specified',
});

/** Sections where a skill is treated as demonstrated, not just mentioned. */
export const DEMONSTRATED_SECTION_KEYS = Object.freeze([
  'projects',
  'experience',
  'internships',
  'achievements',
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
