import {
  ACTION_VERBS,
  ENGINE_VERSION,
  GENERIC_SUMMARY_PHRASES,
  MEASUREMENT_PATTERNS,
  SCORING_CONFIG_VERSION,
  SCORING_WEIGHTS,
  VAGUE_PHRASES,
  assessmentFor,
} from '../config/scoring.js';

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+?\d[\d\s()-]{7,}\d)/;
const LINK_RE = /(?:linkedin\.com|github\.com|portfolio|gitlab\.com)/i;
const DEGREE_RE =
  /\b(b\.?tech|b\.?e\b|bachelor|b\.?sc|b\.?com|bca|m\.?tech|m\.?e\b|master|mba|mca|ph\.?d|diploma|high\s+school|12th|10th|intermediate)\b/i;
const INSTITUTION_RE = /\b(university|college|institute|school|academy|polytechnic)\b/i;
const YEAR_RE = /\b(?:19|20)\d{2}\b/;

const SECTION_SUGGESTIONS = {
  contact: 'Put your email address, phone number and professional link in one line near your name.',
  summary: 'Write 2–3 lines naming your field, your strongest skills and the work you have actually done.',
  education: 'Include your degree, institution and graduation year.',
  technicalSkills: 'Group the tools, languages and frameworks you genuinely use into clear categories.',
  softSkills: 'Show soft skills through real wording such as collaborating, mentoring or presenting.',
  experience: 'Describe each role with the action you took, the tools used and a result you can verify.',
  internships: 'Describe the team, the task and what you contributed during the internship.',
  projects: 'For each project, state the problem, what you implemented and one result you can verify.',
  certifications: 'Add the certification name, issuer and year where available.',
  achievements: 'Explain what the achievement was for and what you did to earn it.',
  publications: 'Add the title, venue and year of the publication.',
  additional: 'Keep only additional information that supports your application.',
};

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

const collapse = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const compact = (value, max = 240) => collapse(value).slice(0, max);
const clamp = (value, max) => Math.max(0, Math.min(max, value));
const unique = (items) => [...new Set(items.filter(Boolean))];

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'item';

const sectionMap = (sections = []) =>
  sections.reduce((map, section) => ({ ...map, [section.key]: section }), {});

const sectionText = (source, section) => {
  if (!section || !section.detected || section.start < 0) return '';
  const end = section.end > section.start ? section.end : source.length;
  const raw = source.slice(section.start, end);
  const lines = raw.split('\n');
  if (lines.length > 1) lines.shift();
  return lines.join('\n').trim();
};

const findMeasurableOutcomes = (source) => {
  const matches = new Map();
  for (const pattern of MEASUREMENT_PATTERNS) {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
    const regex = new RegExp(pattern.source, flags);
    let match;
    while ((match = regex.exec(source)) !== null) {
      const value = match[0].trim();
      if (value && !matches.has(match.index)) matches.set(match.index, value);
      if (match.index === regex.lastIndex) regex.lastIndex += 1;
    }
  }
  return [...matches.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, value]) => value);
};

const countActionVerbs = (source) =>
  ACTION_VERBS.reduce(
    (total, verb) => total + (source.match(new RegExp(`\\b${verb}\\b`, 'gi')) || []).length,
    0
  );

const matchingPhrases = (source, phrases) => {
  const lower = String(source || '').toLowerCase();
  return phrases.filter((phrase) => lower.includes(phrase.toLowerCase()));
};

const firstLineMatching = (source, phrases) => {
  const lowerPhrases = phrases.map((phrase) => phrase.toLowerCase());
  for (const line of String(source || '').split('\n')) {
    const lower = line.toLowerCase();
    if (lowerPhrases.some((phrase) => lower.includes(phrase))) return line.trim();
  }
  return '';
};

const category = (key, label, score, max, details) => {
  const rounded = Math.round(score);
  return {
    key,
    label,
    score: rounded,
    max,
    weight: max,
    percentage: Math.round((rounded / max) * 100),
    details,
  };
};

const findingFor = ({ title, explanation, evidence, whyItMatters, suggestion, priority = 'medium', section }) => ({
  id: slugify(`${section}-${title}`),
  title,
  explanation,
  evidence: compact(evidence) || 'No supporting text was found in the extracted content.',
  whyItMatters,
  suggestion,
  priority,
  section,
});

/**
 * Deterministic, explainable resume-quality estimate based only on extracted
 * text. No external AI service, no random values and no timestamps are used in
 * scoring. Identical text and configuration always produce the same score.
 */
export const analyzeResume = ({ text = '', sections = [], skills = [], contentHash = '' }) => {
  const source = String(text || '');
  const byKey = sectionMap(sections);
  const detectedSections = sections.filter((section) => section.detected);
  const nonBlankLines = source.split('\n').filter((line) => line.trim()).length;
  const headingCount = detectedSections.filter((section) => section.key !== 'contact' && section.start >= 0).length;
  const alphaNumericCount = (source.match(/[A-Za-z0-9]/g) || []).length;
  const unusualCount = (source.match(/[^\w\s.,:;()/+\-'@%&#]/g) || []).length;
  const symbolRatio = alphaNumericCount ? unusualCount / alphaNumericCount : 1;

  const email = EMAIL_RE.test(source);
  const phone = PHONE_RE.test(source);
  const link = LINK_RE.test(source);

  const technicalSkills = skills.filter((skill) => skill.group !== 'soft');
  const softSkills = skills.filter((skill) => skill.group === 'soft');
  const technicalSkillNames = technicalSkills.map((skill) => skill.canonical);
  const softSkillNames = softSkills.map((skill) => skill.canonical);
  const groups = new Set(technicalSkills.map((skill) => skill.group));

  const summaryText = sectionText(source, byKey.summary);
  const educationText = sectionText(source, byKey.education);
  const skillsText = sectionText(source, byKey.technicalSkills);
  const projectsText = sectionText(source, byKey.projects);
  const experienceText = sectionText(source, byKey.experience);
  const internshipText = sectionText(source, byKey.internships);
  const certificationsText = sectionText(source, byKey.certifications);
  const achievementsText = sectionText(source, byKey.achievements);
  const projectExperienceText = [projectsText, experienceText, internshipText].filter(Boolean).join('\n');

  const projectMeasurables = findMeasurableOutcomes(projectsText);
  const experienceMeasurables = findMeasurableOutcomes(experienceText);
  const measurableOutcomes = findMeasurableOutcomes(source);
  const actionVerbCount = countActionVerbs(source);
  const projectActionVerbs = countActionVerbs(projectsText);
  const experienceActionVerbs = countActionVerbs(experienceText);

  const genericSummaryMatches = matchingPhrases(summaryText, GENERIC_SUMMARY_PHRASES);
  const summaryLooksGeneric =
    summaryText.length < 50 ||
    (genericSummaryMatches.length > 0 &&
      !/\d/.test(summaryText) &&
      !technicalSkills.some((skill) => summaryText.toLowerCase().includes(skill.canonical.toLowerCase())));
  const summarySpecific = Boolean(byKey.summary?.detected) && summaryText.length >= 50 && !summaryLooksGeneric;

  const educationDegree = DEGREE_RE.test(educationText);
  const educationInstitution = INSTITUTION_RE.test(educationText);
  const educationYear = YEAR_RE.test(educationText);
  const educationComplete = educationDegree && educationInstitution && educationYear;

  const weakSections = sections.filter(
    (section) => section.detected && section.quality === 'weak' && section.key !== 'contact'
  );
  const skillsSingleLine = skillsText.split('\n').filter((line) => line.trim()).length <= 1;
  const skillsUnorganized = skillsSingleLine && technicalSkills.length >= 8 && skillsText.length > 80;

  // A. Structure — 30 points
  const structureDetails = [];
  const contactPoints = email && phone ? (link ? 8 : 7) : email || phone ? 3 : 0;
  structureDetails.push(
    `Contact: ${email ? 'email found' : 'email missing'}, ${phone ? 'phone found' : 'phone missing'}, ` +
      `${link ? 'professional link found' : 'no professional link'}.`
  );
  const summaryStructurePoints = summarySpecific ? 4 : byKey.summary?.detected ? 2 : 0;
  structureDetails.push(
    byKey.summary?.detected
      ? `Professional summary: ${summarySpecific ? 'specific' : 'too short or generic'}.`
      : 'Professional summary: not detected.'
  );
  const educationPoints = educationComplete ? 6 : byKey.education?.detected ? 3 : 0;
  structureDetails.push(
    byKey.education?.detected
      ? `Education: ${educationComplete ? 'degree, institution and year detected' : 'partially complete'}.`
      : 'Education: not detected.'
  );
  const skillsStructurePoints = technicalSkills.length >= 3 ? 5 : byKey.technicalSkills?.detected ? 2 : 0;
  structureDetails.push(
    byKey.technicalSkills?.detected
      ? `Technical skills: ${technicalSkills.length} recognized skill(s) in the section.`
      : 'Technical skills: not detected.'
  );
  const projectStructurePoints =
    projectExperienceText.length >= 120 && countActionVerbs(projectExperienceText) > 0
      ? 6
      : projectsText || experienceText || internshipText
        ? 3
        : 0;
  structureDetails.push(
    projectStructurePoints === 6
      ? 'Projects or experience: described with action-oriented content.'
      : projectStructurePoints === 3
        ? 'Projects or experience: present but thin.'
        : 'Projects or experience: not detected.'
  );
  const certificationStructurePoints = certificationsText.length >= 10 ? 1 : 0;
  structureDetails.push(
    certificationsText.length >= 10 ? 'Certifications: listed with content.' : 'Certifications: not listed.'
  );
  const structureScore = clamp(
    contactPoints +
      summaryStructurePoints +
      educationPoints +
      skillsStructurePoints +
      projectStructurePoints +
      certificationStructurePoints,
    SCORING_WEIGHTS.structure
  );

  // B. Readability — 15 points (text-derived signals only)
  const readabilityDetails = [];
  const lengthPoints = source.length >= 600 ? 5 : source.length >= 300 ? 4 : source.length >= 150 ? 2 : 0;
  readabilityDetails.push(`Extracted text length: ${source.length} characters.`);
  const headingPoints = headingCount >= 6 ? 5 : headingCount >= 4 ? 4 : headingCount >= 2 ? 2 : 0;
  readabilityDetails.push(`${headingCount} readable section heading(s) detected.`);
  const symbolPoints = symbolRatio < 0.05 ? 3 : symbolRatio < 0.12 ? 2 : 0;
  readabilityDetails.push(`Unusual-symbol ratio: ${symbolRatio.toFixed(3)}.`);
  const linePoints = nonBlankLines >= 12 ? 2 : nonBlankLines >= 6 ? 1 : 0;
  readabilityDetails.push(`${nonBlankLines} non-empty text line(s).`);
  const readabilityScore = clamp(lengthPoints + headingPoints + symbolPoints + linePoints, SCORING_WEIGHTS.readability);

  // C. Skills and keywords — 25 points
  const skillsDetails = [];
  const countPoints =
    technicalSkills.length >= 12
      ? 18
      : technicalSkills.length >= 8
        ? 15
        : technicalSkills.length >= 5
          ? 12
          : technicalSkills.length >= 3
            ? 9
            : technicalSkills.length >= 1
              ? 4
              : 0;
  skillsDetails.push(`${technicalSkills.length} distinct technical skill(s) detected.`);
  const softPoints = softSkills.length ? 3 : 0;
  skillsDetails.push(
    softSkills.length
      ? `${softSkills.length} soft skill(s) supported by your wording: ${softSkillNames.join(', ')}.`
      : 'No soft-skill evidence was found in the readable text.'
  );
  const groupPoints = clamp(groups.size, 4);
  skillsDetails.push(`Skills span ${groups.size} category group(s).`);
  const skillsScore = clamp(countPoints + softPoints + groupPoints, SCORING_WEIGHTS.skills);

  // D. Content quality — 30 points
  const contentDetails = [];
  const summaryContentPoints = summarySpecific ? 6 : summaryText.length >= 40 ? 3 : summaryText ? 1 : 0;
  contentDetails.push(
    byKey.summary?.detected
      ? `Professional summary quality: ${summarySpecific ? 'specific and complete' : 'needs more specific detail'}.`
      : 'Professional summary: missing, so its content points were not awarded.'
  );
  const actionPoints = actionVerbCount >= 5 ? 6 : actionVerbCount >= 3 ? 4 : actionVerbCount >= 1 ? 2 : 0;
  contentDetails.push(`${actionVerbCount} action-oriented statement(s) detected across the resume.`);
  const measurablePoints =
    projectMeasurables.length >= 3 ? 6 : projectMeasurables.length >= 1 ? 4 : 0;
  contentDetails.push(
    projectMeasurables.length
      ? `${projectMeasurables.length} measurable project outcome(s): ${projectMeasurables.slice(0, 4).join(', ')}.`
      : 'No measurable project outcomes detected.'
  );
  const projectDepthPoints =
    projectExperienceText.length >= 250
      ? 6
      : projectExperienceText.length >= 120
        ? 4
        : projectExperienceText.length >= 50
          ? 2
          : 0;
  contentDetails.push(`${projectExperienceText.length} characters of project/experience description sampled.`);
  const certificationContentPoints = certificationsText.length >= 20 ? 3 : certificationsText.length ? 1 : 0;
  contentDetails.push(
    certificationsText.length ? 'Certification details: present.' : 'Certification details: not listed.'
  );
  const consistencyPoints =
    weakSections.length === 0 && detectedSections.length >= 5
      ? 3
      : weakSections.length <= 1
        ? 2
        : weakSections.length <= 2
          ? 1
          : 0;
  contentDetails.push(
    `${weakSections.length} detected section(s) contain very little content across ${detectedSections.length} detected section(s).`
  );
  const contentScore = clamp(
    summaryContentPoints +
      actionPoints +
      measurablePoints +
      projectDepthPoints +
      certificationContentPoints +
      consistencyPoints,
    SCORING_WEIGHTS.content
  );

  const scoreBreakdown = [
    category('structure', 'Resume Structure', structureScore, SCORING_WEIGHTS.structure, structureDetails),
    category('readability', 'Text Readability & Extraction', readabilityScore, SCORING_WEIGHTS.readability, readabilityDetails),
    category('skills', 'Skills & Keywords', skillsScore, SCORING_WEIGHTS.skills, skillsDetails),
    category('content', 'Content Quality', contentScore, SCORING_WEIGHTS.content, contentDetails),
  ];

  const overallScore = Math.min(
    100,
    scoreBreakdown.reduce((total, item) => total + item.score, 0)
  );

  // Evidence-based findings for the "Areas for improvement" section.
  const findings = [];
  const addFinding = (input) => {
    const item = findingFor(input);
    if (!findings.some((existing) => existing.id === item.id)) findings.push(item);
  };

  if (!email || !phone) {
    addFinding({
      title: 'Contact information is incomplete',
      explanation: `The resume is missing ${[!email ? 'an email address' : '', !phone ? 'a phone number' : '']
        .filter(Boolean)
        .join(' and ')}.`,
      evidence: [email ? `Email: ${(source.match(EMAIL_RE) || [''])[0]}` : '', phone ? 'Phone number detected' : '']
        .filter(Boolean)
        .join(' · '),
      whyItMatters: 'Recruiters need a reliable way to contact you before they can shortlist your resume.',
      suggestion: 'Add your email address and phone number in one line near your name.',
      priority: 'high',
      section: 'Contact Information',
    });
  }
  if (byKey.summary?.detected && !summarySpecific) {
    addFinding({
      title: summaryLooksGeneric ? 'Professional summary is generic' : 'Professional summary is too short',
      explanation: summaryLooksGeneric
        ? 'The summary uses broad wording without naming a field, tool or concrete goal.'
        : 'The summary does not contain enough detail to explain your focus and strengths.',
      evidence: summaryText,
      whyItMatters: 'A specific summary helps a reader understand your direction in a few seconds.',
      suggestion:
        'Rewrite the summary in 2–3 lines: your field, the tools you genuinely use and the kind of work you have done.',
      priority: 'medium',
      section: 'Professional Summary',
    });
  }
  if (byKey.education?.detected && !educationComplete) {
    addFinding({
      title: 'Education details are incomplete',
      explanation: `${[
        !educationDegree ? 'degree' : '',
        !educationInstitution ? 'institution' : '',
        !educationYear ? 'graduation year' : '',
      ]
        .filter(Boolean)
        .join(', ')} not detected.`,
      evidence: educationText,
      whyItMatters: 'Students are usually screened on degree, institution and graduation year.',
      suggestion: 'Add the missing education details using your actual academic record.',
      priority: 'high',
      section: 'Education',
    });
  }
  if (projectsText) {
    if (projectMeasurables.length === 0) {
      addFinding({
        title: 'Project descriptions lack measurable outcomes',
        explanation: 'The project text explains what was built but does not include a result that can be verified.',
        evidence: projectsText,
        whyItMatters: 'A concrete result makes the project easier to evaluate than a general description.',
        suggestion:
          'Add one measurable outcome only if it is genuine — for example records processed, users reached or time saved.',
        priority: 'medium',
        section: 'Projects',
      });
    }
    if (projectActionVerbs === 0) {
      addFinding({
        title: 'Project descriptions do not explain your contribution',
        explanation: 'No action-oriented wording was found in the project descriptions.',
        evidence: projectsText,
        whyItMatters: 'The reader needs to know what you personally implemented, not only what the project was.',
        suggestion: 'Start each project bullet with what you built, tested or improved.',
        priority: 'medium',
        section: 'Projects',
      });
    }
    if (projectsText.length < 80) {
      addFinding({
        title: 'Project descriptions are too brief',
        explanation: 'The projects section contains very little descriptive content.',
        evidence: projectsText,
        whyItMatters: 'A short title alone does not show the work behind the project.',
        suggestion: 'Add the problem, your implementation and the tools you actually used.',
        priority: 'medium',
        section: 'Projects',
      });
    }
  }
  if (experienceText) {
    if (experienceText.length < 80) {
      addFinding({
        title: 'Work experience lacks detailed responsibilities',
        explanation: 'A role is listed but the responsibilities are not described in enough detail.',
        evidence: experienceText,
        whyItMatters: 'Employers look for what you did and how you worked, not only the organisation name.',
        suggestion: 'For each role, add 2–3 bullets describing the task, tools and result.',
        priority: 'medium',
        section: 'Work Experience',
      });
    }
    if (experienceActionVerbs === 0) {
      addFinding({
        title: 'Experience descriptions do not show what you did',
        explanation: 'No action-oriented wording was detected in the experience section.',
        evidence: experienceText,
        whyItMatters: 'Action verbs make your contribution easier to scan and evaluate.',
        suggestion: 'Describe each responsibility with a verb such as built, tested, coordinated or maintained.',
        priority: 'medium',
        section: 'Work Experience',
      });
    }
    if (experienceMeasurables.length === 0) {
      addFinding({
        title: 'Experience descriptions lack measurable outcomes',
        explanation: 'The experience text does not include a verifiable result.',
        evidence: experienceText,
        whyItMatters: 'A real result shows the impact of your work more clearly than a duty list.',
        suggestion: 'Add a genuine outcome if one exists, such as hours saved, records handled or people supported.',
        priority: 'low',
        section: 'Work Experience',
      });
    }
  }
  if (byKey.technicalSkills?.detected && technicalSkills.length < 3) {
    addFinding({
      title: 'Technical skills section has little verifiable content',
      explanation: `Only ${technicalSkills.length} recognized technical skill(s) were found in the skills section.`,
      evidence: skillsText,
      whyItMatters: 'A skills heading without concrete tools is difficult to evaluate.',
      suggestion: 'List only the languages, frameworks, databases and tools you can actually discuss.',
      priority: 'medium',
      section: 'Technical Skills',
    });
  } else if (technicalSkills.length < 5 && projectExperienceText) {
    addFinding({
      title: 'Technical keyword coverage is thin',
      explanation: `Only ${technicalSkills.length} recognized technical skill(s) were detected across the resume.`,
      evidence: technicalSkillNames.join(', ') || projectExperienceText,
      whyItMatters: 'Tools named in your project evidence help a reader connect your skills to your work.',
      suggestion: 'Name the tools and languages you really used inside each project or role description.',
      priority: 'low',
      section: 'Technical Skills',
    });
  }
  if (skillsUnorganized) {
    addFinding({
      title: 'Technical skills are not organized',
      explanation: 'Technical skills appear as a single long list without clear categories.',
      evidence: skillsText,
      whyItMatters: 'Grouped skills are faster to scan and easier to verify.',
      suggestion:
        'Group your existing skills into programming languages, frameworks, databases and tools. Do not add new skills.',
      priority: 'low',
      section: 'Technical Skills',
    });
  }
  if (certificationsText && certificationsText.length < 20) {
    addFinding({
      title: 'Certification details are limited',
      explanation: 'A certification heading is present but the entry contains very little detail.',
      evidence: certificationsText,
      whyItMatters: 'A certification name is more credible with an issuer or year.',
      suggestion: 'Add the issuer and year for certifications you have actually completed.',
      priority: 'low',
      section: 'Certifications',
    });
  }
  if (achievementsText && achievementsText.length < 15) {
    addFinding({
      title: 'Achievements lack context',
      explanation: 'The achievements entry does not explain what the achievement was for.',
      evidence: achievementsText,
      whyItMatters: 'Context turns an award name into evidence of your ability.',
      suggestion: 'State what you achieved and what you did to earn it.',
      priority: 'low',
      section: 'Achievements',
    });
  }
  const vagueMatches = matchingPhrases(source, VAGUE_PHRASES);
  if (vagueMatches.length) {
    addFinding({
      title: 'Resume uses vague wording',
      explanation: `Vague phrase(s) detected: ${vagueMatches.slice(0, 4).join(', ')}.`,
      evidence: firstLineMatching(source, vagueMatches),
      whyItMatters: 'Vague wording hides your actual contribution.',
      suggestion: 'Replace the vague phrase with the specific action you took and, where genuine, the result.',
      priority: 'medium',
      section: 'Content clarity',
    });
  }
  if (weakSections.length) {
    addFinding({
      title: 'Some sections have very little content',
      explanation: `${weakSections.length} detected section(s) contain less than 20 characters of content.`,
      evidence: weakSections.map((section) => section.label).join(', '),
      whyItMatters: 'A heading with no detail does not add useful evidence.',
      suggestion: 'Expand those sections with real detail, or remove headings you cannot fill honestly.',
      priority: 'medium',
      section: 'Resume Structure',
    });
  }
  if (softSkills.length === 0) {
    addFinding({
      title: 'No soft-skill evidence in your wording',
      explanation: 'No collaboration, mentoring, presentation or deadline language was detected.',
      evidence: '',
      whyItMatters: 'Soft skills are more credible when they are shown through real actions.',
      suggestion:
        'If it is true, describe collaborating, mentoring, presenting or resolving a problem. Leave this out otherwise.',
      priority: 'low',
      section: 'Soft Skills',
    });
  }
  if (symbolRatio >= 0.12) {
    addFinding({
      title: 'Formatting may not extract cleanly',
      explanation: 'The extracted text contains a high proportion of unusual symbols.',
      evidence: `Unusual-symbol ratio: ${symbolRatio.toFixed(3)}.`,
      whyItMatters: 'Non-standard characters can make automated parsing less reliable.',
      suggestion: 'Use standard characters, simple headings and a single-column layout where possible.',
      priority: 'medium',
      section: 'Text readability',
    });
  }
  if (source.length < 300) {
    addFinding({
      title: 'Resume text is very short',
      explanation: `Only ${source.length} characters of readable text were extracted.`,
      evidence: source,
      whyItMatters: 'A short document often leaves out evidence a reader needs.',
      suggestion: 'Add the missing sections and real detail rather than padding the text.',
      priority: 'high',
      section: 'Text readability',
    });
  }

  findings.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  // Essential, optional and incomplete information.
  const elementDetails = [];
  const addElement = (data) => elementDetails.push(data);

  addElement({
    key: 'contact',
    element: 'Contact details',
    status: email && phone ? 'present' : email || phone ? 'incomplete' : 'missing',
    detected: [email ? 'email' : '', phone ? 'phone' : '', link ? 'professional link' : '']
      .filter(Boolean)
      .join(', ') || 'No email or phone found',
    missing: [email ? '' : 'email address', phone ? '' : 'phone number'].filter(Boolean).join(', '),
    suggestion: email && phone ? '' : 'Add an email address and phone number near your name.',
    priority: 'high',
  });
  addElement({
    key: 'summary',
    element: 'Professional summary',
    status: !byKey.summary?.detected ? 'missing' : summarySpecific ? 'present' : 'incomplete',
    detected: byKey.summary?.detected
      ? `${summaryText.length} characters${summaryLooksGeneric ? ' with generic wording' : ''}`
      : 'No summary heading detected',
    missing: !byKey.summary?.detected
      ? 'summary section'
      : summarySpecific
        ? ''
        : 'specific field, skills or goal wording',
    suggestion: summarySpecific
      ? ''
      : 'Write 2–3 lines naming your field, your main skills and the work you have done.',
    priority: 'medium',
  });
  addElement({
    key: 'education',
    element: 'Education',
    status: !byKey.education?.detected ? 'missing' : educationComplete ? 'present' : 'incomplete',
    detected: [educationDegree ? 'degree' : '', educationInstitution ? 'institution' : '', educationYear ? 'graduation year' : '']
      .filter(Boolean)
      .join(', ') || 'No education details detected',
    missing: [
      educationDegree ? '' : 'degree',
      educationInstitution ? '' : 'institution',
      educationYear ? '' : 'graduation year',
    ]
      .filter(Boolean)
      .join(', '),
    suggestion: educationComplete ? '' : 'Add the missing degree, institution or graduation year.',
    priority: 'high',
  });
  addElement({
    key: 'technicalSkills',
    element: 'Technical skills',
    status: !byKey.technicalSkills?.detected
      ? 'missing'
      : technicalSkills.length >= 3
        ? 'present'
        : 'incomplete',
    detected: technicalSkills.length
      ? `${technicalSkills.length} recognized skill(s): ${technicalSkillNames.join(', ')}`
      : byKey.technicalSkills?.detected
        ? 'Skills heading found but no configured skills were recognized'
        : 'No skills section detected',
    missing: technicalSkills.length >= 3 ? '' : 'recognizable tools, languages or frameworks',
    suggestion:
      technicalSkills.length >= 3 ? '' : 'List the tools, languages and frameworks you genuinely used.',
    priority: 'medium',
  });
  addElement({
    key: 'projectsExperience',
    element: 'Projects or experience',
    status:
      !projectsText && !experienceText && !internshipText
        ? 'missing'
        : projectExperienceText.length >= 80
          ? 'present'
          : 'incomplete',
    detected: [
      projectsText ? 'projects' : '',
      experienceText ? 'work experience' : '',
      internshipText ? 'internships' : '',
    ]
      .filter(Boolean)
      .join(', ') || 'No project or experience section detected',
    missing:
      projectsText || experienceText || internshipText
        ? projectExperienceText.length >= 80
          ? ''
          : 'detailed project or role descriptions'
        : 'projects or experience section',
    suggestion:
      projectExperienceText.length >= 80
        ? ''
        : 'Add 2–3 projects or roles describing what you built, the tools used and the result.',
    priority: 'high',
  });

  const missingElements = elementDetails
    .filter((detail) => detail.status !== 'present')
    .map((detail) =>
      detail.status === 'missing'
        ? `${detail.element} — not detected.`
        : `${detail.element} — incomplete: ${detail.missing}.`
    );

  const optionalElements = [];
  if (!certificationsText) {
    optionalElements.push('Optional: certifications you have actually earned, if relevant.');
  }
  if (!byKey.internships?.detected && !experienceText) {
    optionalElements.push('Optional: internships or other hands-on experience.');
  }
  if (!byKey.achievements?.detected) {
    optionalElements.push('Optional: achievements or awards, if you have any.');
  }
  if (!byKey.publications?.detected) {
    optionalElements.push('Optional: publications or research work, if relevant.');
  }

  const strengths = [];
  if (email && phone) strengths.push('Complete contact information with an email address and phone number.');
  if (summarySpecific) strengths.push('A specific professional summary explains your focus.');
  if (educationComplete) strengths.push('Education includes the degree, institution and graduation year.');
  if (technicalSkills.length >= 5) {
    strengths.push(`A solid technical skill set (${technicalSkills.length} recognized skills).`);
  }
  if (projectsText && projectActionVerbs > 0) {
    strengths.push('Project descriptions use action-oriented language.');
  }
  if (projectMeasurables.length) {
    strengths.push(`Project outcomes include real metrics such as ${projectMeasurables.slice(0, 3).join(', ')}.`);
  }
  if (experienceText && experienceActionVerbs > 0) {
    strengths.push('Work experience describes responsibilities with action verbs.');
  }
  if (softSkills.length) {
    strengths.push(`Soft skills are supported by your wording: ${softSkillNames.join(', ')}.`);
  }
  if (certificationsText.length >= 10) strengths.push('Certifications are listed with supporting detail.');
  if (achievementsText.length >= 15) strengths.push('Achievements are described with context.');
  if (!strengths.length) strengths.push('Readable text was extracted from the uploaded resume.');

  // Recommendations are derived from the findings and essential gaps above.
  const recommendationDetails = [];
  const addRecommendation = (data) => {
    const key = data.action.toLowerCase();
    if (recommendationDetails.some((item) => item.action.toLowerCase() === key)) return;
    recommendationDetails.push({ id: slugify(`recommendation-${data.title}`), ...data });
  };

  for (const finding of findings) {
    addRecommendation({
      title: finding.title,
      issue: finding.explanation,
      why: finding.whyItMatters,
      action: finding.suggestion,
      priority: finding.priority,
      section: finding.section,
    });
  }

  const coveredSections = new Set(
    findings.map((finding) =>
      finding.section === 'Projects' || finding.section === 'Work Experience'
        ? 'Projects or experience'
        : finding.section
    )
  );
  const elementSectionNames = {
    contact: 'Contact Information',
    summary: 'Professional Summary',
    education: 'Education',
    technicalSkills: 'Technical Skills',
    projectsExperience: 'Projects or experience',
  };
  for (const detail of elementDetails) {
    if (detail.status === 'present') continue;
    const sectionName = elementSectionNames[detail.key];
    if (coveredSections.has(sectionName)) continue;
    addRecommendation({
      title: `Add ${detail.element.toLowerCase()}`,
      issue: detail.status === 'missing' ? `${detail.element} was not detected.` : `${detail.element} is incomplete.`,
      why: 'This information is part of a complete, readable resume.',
      action: detail.suggestion || `Add the missing ${detail.element.toLowerCase()} details.`,
      priority: detail.priority,
      section: sectionName,
    });
  }

  if (!findings.length && !missingElements.length) {
    addRecommendation({
      title: 'Keep the structure and evidence current',
      issue: 'No major content-level weakness was detected by the current rules.',
      why: 'Maintaining specific, verifiable detail keeps future versions useful.',
      action:
        'For each new project or role, describe what you built, the tools used and one result you can verify.',
      priority: 'low',
      section: 'All sections',
    });
  }

  addRecommendation({
    title: 'Keep every claim genuine',
    issue: 'New skills or numbers must be defensible in an interview.',
    why: 'Unsupported claims are easy to challenge and do not improve the resume.',
    action: 'Add new skills or numbers only if you can genuinely discuss and demonstrate them.',
    priority: 'low',
    section: 'All sections',
  });

  const recommendations = recommendationDetails.map((item) => item.action);

  const checklist = recommendationDetails
    .filter((item) => item.id !== 'genuine-evidence' && item.section !== 'All sections')
    .slice(0, 8)
    .map((item) => ({
      id: `task-${item.id}`,
      title: item.title,
      relatedSection: item.section,
      priority: item.priority,
      done: false,
      doneAt: null,
    }));

  const sectionDetails = sections.map((section) => {
    const content =
      section.key === 'contact'
        ? [email ? 'Email detected' : '', phone ? 'Phone detected' : '', link ? 'Professional link detected' : '']
            .filter(Boolean)
            .join(' · ')
        : sectionText(source, section);
    const observations = [];
    if (section.key === 'contact') {
      observations.push(email ? 'Email address found.' : 'No email address found.');
      observations.push(phone ? 'Phone number found.' : 'No phone number found.');
      observations.push(link ? 'Professional link found.' : 'No LinkedIn/GitHub/portfolio link found.');
    } else if (!section.detected) {
      observations.push('No heading or matching content was detected for this section.');
    } else {
      observations.push(`${content.length} characters of content detected.`);
      if (section.quality === 'weak') observations.push('The section has very little content.');
      if (
        ['projects', 'experience', 'internships'].includes(section.key) &&
        findMeasurableOutcomes(content).length === 0
      ) {
        observations.push('No measurable outcome was found in this section.');
      }
    }
    return {
      key: section.key,
      label: section.label,
      detected: Boolean(section.detected),
      status: !section.detected ? 'missing' : section.quality === 'weak' ? 'partial' : 'present',
      evidence: compact(content, 280),
      observations,
      suggestion: !section.detected || section.quality === 'weak' ? SECTION_SUGGESTIONS[section.key] || '' : '',
    };
  });

  return {
    engine: 'rule-based',
    version: ENGINE_VERSION,
    configVersion: SCORING_CONFIG_VERSION,
    aiGenerated: false,
    analyzedAt: new Date(),
    contentHash,
    overallScore,
    assessment: assessmentFor(overallScore),
    summary:
      `This resume scored ${overallScore}/100 on an internal, text-based resume-quality estimate. ` +
      `${detectedSections.length} of ${sections.length} tracked sections were detected, with ${technicalSkills.length} technical ` +
      `skill(s) and ${softSkills.length} soft-skill signal(s) found in the text.`,
    scoreBreakdown,
    strengths,
    weaknesses: findings.map((finding) => finding.title),
    findings,
    missingElements,
    missingElementDetails: elementDetails,
    optionalElements,
    recommendations,
    recommendationDetails,
    sectionDetails,
    checklist,
    contentMetrics: {
      extractedCharacters: source.length,
      nonBlankLines,
      headingsDetected: headingCount,
      unusualSymbolRatio: Number(symbolRatio.toFixed(3)),
      actionVerbs: actionVerbCount,
      measurableOutcomes: measurableOutcomes.length,
      measurableExamples: measurableOutcomes.slice(0, 5),
      projectMeasurableOutcomes: projectMeasurables.length,
      technicalSkills: technicalSkills.length,
      technicalSkillGroups: groups.size,
      softSkills: softSkills.length,
      softSkillNames,
      sectionsDetected: detectedSections.length,
      weakSections: weakSections.map((section) => section.label),
      findings: findings.length,
      summarySpecific,
      educationComplete,
      contentHash,
    },
    limitationNote:
      'This is an internal rule-based resume-quality estimate. It is not an actual ATS vendor score, is not an ' +
      'AI-generated result and does not guarantee selection. Visual formatting cannot be fully evaluated from ' +
      'extracted text alone.',
  };
};
