/**
 * Transparent resume-quality scoring configuration.
 * Weights add up to 100 and can be adjusted here without changing the engine.
 */
export const SCORING_WEIGHTS = Object.freeze({
  structure: 30,
  readability: 15,
  skills: 25,
  content: 30,
});

export const ENGINE_VERSION = '2.0.0';
export const SCORING_CONFIG_VERSION = '2.0.0';

/**
 * Wording that makes a summary or bullet sound generic without adding
 * evidence. These are only used to ask for a more specific rewrite; they never
 * cause content to be invented.
 */
export const GENERIC_SUMMARY_PHRASES = Object.freeze([
  'hardworking',
  'hard-working',
  'hard working',
  'team player',
  'passionate',
  'quick learner',
  'self-motivated',
  'self motivated',
  'good communication',
  'seeking an opportunity',
  'looking for an opportunity',
  'willing to learn',
]);

export const VAGUE_PHRASES = Object.freeze([
  'responsible for',
  'worked on',
  'familiar with',
  'involved in',
  'helped with',
  'assisted with',
]);

export const LIMITS = Object.freeze({
  maxFileSizeBytes: 5 * 1024 * 1024,
  maxExtractedChars: 600000,
  minReadableChars: 40,
});

export const ACTION_VERBS = [
  'developed',
  'built',
  'designed',
  'implemented',
  'led',
  'created',
  'managed',
  'optimized',
  'initiated',
  'delivered',
  'automated',
  'analyzed',
  'analysed',
  'improved',
  'collaborated',
  'coordinate',
  'coordinated',
  'deployed',
  'increased',
  'launched',
  'maintained',
  'mentored',
  'migrated',
  'presented',
  'reduced',
  'researched',
  'tested',
];

/**
 * Recognizes verifiable outcome metrics without treating every number as an
 * achievement. Add units here when a new, real measurement format is needed.
 */
export const MEASUREMENT_PATTERNS = Object.freeze([
  /\b\d+(?:\.\d+)?\s*%/g,
  /\b\d+(?:\.\d+)?\s*(?:percent(?:age)?|x)\b/gi,
  /(?:₹|rs\.?|inr|\$|usd)\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:k|m|lakh|lakhs|crore|crores|million|billion))?\b/gi,
  /\b\d[\d,.]*\+?\s*(?:users?|students?|customers?|clients?|members?|employees?|people|participants?|candidates?|juniors?|mentees?|teammates?|volunteers?|records?|rows?|entries|items?|files?|documents?|reports?|datasets?|images?|models?|tests?|apis?|endpoints?|orders?|products?|transactions?|downloads?|views?|visits?|leads?|placements?|applications?|projects?|hours?|days?|weeks?|months?|years?)(?:\s+(?:records?|rows?|entries|items?|projects?|files?|documents?|reports?|datasets?|users?|students?|customers?|people))?\b/gi,
  /\b(?:team|group|batch|class|cohort)\s+of\s+\d+\b/gi,
  /\b\d+(?:\.\d+)?\s*(?:k|m|lakh|lakhs|crore|crores|million|billion)\b/gi,
  /\b(?:cgpa|gpa)\s*[:\-]?\s*\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?)?\b/gi,
  /\b(?:rank(?:ed)?|placed|scored|secured)\s*\d+(?:st|nd|rd|th)?\b/gi,
]);

export const assessmentFor = (score) => {
  if (score >= 80) return 'Strong resume foundation';
  if (score >= 65) return 'Good resume with a few gaps';
  if (score >= 50) return 'Developing resume';
  return 'Needs significant improvement';
};
