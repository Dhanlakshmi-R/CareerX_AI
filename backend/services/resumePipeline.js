import crypto from 'node:crypto';
import { detectSections } from './sectionDetector.js';
import { detectSkills } from './skillDetector.js';
import { analyzeResume } from './resumeAnalyzer.js';

/**
 * Canonical text normalization used only for the content fingerprint. The
 * analyzer itself receives the extracted text unchanged so evidence snippets
 * still match the student's document.
 */
export const normalizeContentForHash = (text = '') =>
  String(text || '')
    .replace(/\u0000/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .toLowerCase();

/** Stable fingerprint of normalized resume content. */
export const hashResumeContent = (text = '') =>
  crypto.createHash('sha256').update(normalizeContentForHash(text), 'utf8').digest('hex');

/**
 * One pipeline for upload, first analysis and reanalysis. Both passes use the
 * same section/skill detection order, so identical text always produces the
 * same sections, skills and score.
 */
export const buildResumeAnalysis = (text = '') => {
  const source = String(text || '');
  const initialSections = detectSections(source);
  const skills = detectSkills(source, initialSections);
  const sections = detectSections(source, {
    softSkillNames: skills.filter((skill) => skill.group === 'soft').map((skill) => skill.canonical),
  });
  const contentHash = hashResumeContent(source);
  const analysis = analyzeResume({ text: source, sections, skills, contentHash });

  return { sections, skills, analysis, contentHash };
};
