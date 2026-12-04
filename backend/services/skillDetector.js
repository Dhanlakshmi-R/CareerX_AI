import { SKILL_DEFINITIONS, SKILL_GROUP_LABELS } from '../data/skillDictionary.js';

const SKILL_SECTIONS = new Set([
  'technicalSkills',
  'softSkills',
  'projects',
  'experience',
  'internships',
  'summary',
  'certifications',
  'achievements',
  'publications',
  'additional',
]);

const collapse = (value) => String(value || '').replace(/\s+/g, ' ').trim();

const evidenceFrom = (chunk, index, length) => {
  const start = Math.max(0, index - 45);
  const end = Math.min(chunk.length, index + length + 45);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < chunk.length ? '…' : '';
  return `${prefix}${collapse(chunk.slice(start, end))}${suffix}`.slice(0, 180);
};

/**
 * Detects configured skills and preserves the supporting text snippet.
 * Skills found only in unrelated sections (for example contact details) are
 * ignored when section ranges are available.
 */
export const detectSkills = (text, sections = []) => {
  const source = String(text || '');
  const ranges = sections
    .filter((section) => section.detected && section.start >= 0 && SKILL_SECTIONS.has(section.key))
    .map((section) => ({
      start: section.start,
      end: section.end >= 0 ? section.end : source.length,
      key: section.key,
    }));
  const searchRanges = ranges.length ? ranges : [{ start: 0, end: source.length, key: '' }];

  const detected = [];
  for (const definition of SKILL_DEFINITIONS) {
    let found = null;

    for (const pattern of definition.patterns) {
      for (const range of searchRanges) {
        const chunk = source.slice(range.start, range.end);
        const match = pattern.exec(chunk);
        if (match) {
          found = {
            match,
            evidence: evidenceFrom(chunk, match.index, match[0].length),
            sectionKey: range.key,
          };
          break;
        }
      }
      if (found) break;
    }

    if (!found) continue;

    detected.push({
      name: found.match[0].trim(),
      canonical: definition.name,
      category: definition.category,
      group: definition.group,
      evidence: found.evidence,
      sectionKey: found.sectionKey || '',
    });
  }

  const seen = new Set();
  return detected.filter((skill) => {
    const key = skill.canonical.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const groupSkills = (skills = []) =>
  Object.entries(SKILL_GROUP_LABELS).map(([key, label]) => ({
    key,
    label,
    skills: skills.filter((skill) => skill.group === key),
  }));
