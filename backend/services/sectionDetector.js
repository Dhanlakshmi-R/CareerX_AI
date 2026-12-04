const SECTION_DEFINITIONS = [
  { key: 'summary', label: 'Professional Summary', pattern: /^(professional\s+summary|summary|profile|objective|about\s+me)\b/i },
  { key: 'education', label: 'Education', pattern: /^(education(al\s+background)?|academic\s+(background|qualifications?)|qualifications?)\b/i },
  { key: 'technicalSkills', label: 'Technical Skills', pattern: /^(technical\s+skills?|skills?|technologies|tech\s+stack|core\s+competencies|technical\s+proficiency)\b/i },
  { key: 'softSkills', label: 'Soft Skills', pattern: /^(soft\s+skills?|interpersonal\s+skills?)\b/i },
  { key: 'experience', label: 'Work Experience', pattern: /^(work\s+experience|professional\s+experience|employment(\s+history)?|experience)\b/i },
  { key: 'internships', label: 'Internships', pattern: /^(internships?|internship\s+experience)\b/i },
  { key: 'projects', label: 'Projects', pattern: /^(projects?|academic\s+projects?|personal\s+projects?)\b/i },
  { key: 'certifications', label: 'Certifications', pattern: /^(certifications?|licenses?(\s+and\s+certifications?)?)\b/i },
  { key: 'achievements', label: 'Achievements', pattern: /^(achievements?|awards?(\s+and\s+achievements?)?|honors?)\b/i },
  { key: 'publications', label: 'Publications', pattern: /^(publications?|research\s+(papers?|publications?))\b/i },
  { key: 'additional', label: 'Additional Information', pattern: /^(additional\s+information|interests|hobbies|languages|volunteer(ing)?|activities)\b/i },
];

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?\d[\d\s()-]{7,}\d)/;
const LINK_RE = /(?:linkedin\.com|github\.com)/i;

const collapse = (value) => String(value || '').replace(/\s+/g, ' ').trim();

const qualityFor = (length, key) => {
  const goodThreshold = ['projects', 'experience', 'internships'].includes(key) ? 120 : 70;
  if (length < 20) return 'weak';
  if (length >= goodThreshold) return 'good';
  return 'basic';
};

const detectContact = (text) => {
  const email = EMAIL_RE.test(text);
  const phone = PHONE_RE.test(text);
  const link = LINK_RE.test(text);
  const detected = email || phone;

  return {
    key: 'contact',
    label: 'Contact Information',
    detected,
    quality: !detected ? 'missing' : email && phone ? (link ? 'good' : 'basic') : 'weak',
    evidence: collapse((text.match(EMAIL_RE) || [''])[0]),
    start: 0,
    end: 0,
    signals: { email, phone, link },
  };
};

/**
 * Finds section headings from line structure and keyword signals. It does not
 * assume a fixed layout and never invents content for a missing section.
 */
export const detectSections = (text, { softSkillNames = [] } = {}) => {
  const source = String(text || '');
  const lines = [];
  let cursor = 0;

  for (const raw of source.split(/\r?\n/)) {
    lines.push({ raw, start: cursor, end: cursor + raw.length });
    cursor += raw.length + 1;
  }

  const candidates = [];
  for (const definition of SECTION_DEFINITIONS) {
    const index = lines.findIndex((line) => {
      const cleaned = line.raw.trim().replace(/^[#*\-\s]+|[\s:*\-]+$/g, '');
      return cleaned.length > 0 && cleaned.length <= 80 && definition.pattern.test(cleaned);
    });
    if (index >= 0) candidates.push({ ...definition, lineIndex: index });
  }

  candidates.sort((a, b) => a.lineIndex - b.lineIndex);

  const contact = detectContact(source);
  const sections = [contact];

  for (const candidate of candidates) {
    const start = lines[candidate.lineIndex].start;
    const next = candidates.find((item) => item.lineIndex > candidate.lineIndex);
    const end = next ? lines[next.lineIndex].start : source.length;
    const content = source.slice(start, end).replace(lines[candidate.lineIndex].raw, '').trim();
    const signals = collapse(content.slice(0, 200));

    sections.push({
      key: candidate.key,
      label: candidate.label,
      detected: true,
      quality: qualityFor(content.length, candidate.key),
      evidence: signals.slice(0, 180),
      start,
      end,
      signals: {},
    });
  }

  // Soft skills can be present without a dedicated heading.
  const softFromSkills = softSkillNames.length > 0;
  let soft = sections.find((item) => item.key === 'softSkills');
  if (!soft) {
    soft = {
      key: 'softSkills',
      label: 'Soft Skills',
      detected: softFromSkills,
      quality: softFromSkills ? 'basic' : 'missing',
      evidence: softFromSkills ? softSkillNames.join(', ') : '',
      start: -1,
      end: -1,
      signals: {},
    };
    sections.push(soft);
  } else if (softFromSkills && soft.quality === 'missing') {
    soft.detected = true;
    soft.quality = 'basic';
    soft.evidence = softSkillNames.join(', ');
  }

  for (const definition of SECTION_DEFINITIONS) {
    if (!sections.some((section) => section.key === definition.key)) {
      sections.push({
        key: definition.key,
        label: definition.label,
        detected: false,
        quality: 'missing',
        evidence: '',
        start: -1,
        end: -1,
        signals: {},
      });
    }
  }

  const order = ['contact', ...SECTION_DEFINITIONS.map((item) => item.key)];
  sections.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));

  return sections.map(({ signals, ...section }) => section);
};
