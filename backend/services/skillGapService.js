import crypto from 'node:crypto';
import {
  DURATION_GUIDANCE,
  LIMITATION_NOTE,
  PRIORITY_RANK,
  PROGRESS_STATUS,
  SKILL_GAP_ALGORITHM_VERSION,
  SKILL_GAP_CONFIG_VERSION,
  SKILL_GAP_ENGINE,
  SKILL_GAP_ENGINE_VERSION,
  SKILL_GROUP_LABELS,
  SKILL_PRIORITY,
  SKILL_STATUS,
  STATUS_RANK,
} from '../config/skillGap.js';
import {
  detectExtraGapSkills,
  findTargetRole,
  isSoftSkill,
  resolveGapSkill,
} from '../data/skillGapCatalog.js';
import { guidanceForSkill, resourcesForSkill } from '../data/skillGapCatalogResources.js';
import { DEMONSTRATED_SECTION_KEYS, MATCH_STATUS } from '../config/jobMatching.js';
import { buildResumeContext, findSkillEvidence } from './jobMatchService.js';

const plain = (value) => (value?.toObject ? value.toObject() : value);
const collapse = (value = '') => String(value || '').replace(/\s+/g, ' ').trim();
const normalize = (value = '') => collapse(value).toLowerCase();
const uniqueBy = (items, keyOf) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const slug = (value = '') =>
  normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 56) || 'skill';

const toSkillList = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap((item) => toSkillList(item));
  }
  if (typeof value !== 'string') return [];
  return value
    .split(/[\n,;|]+/)
    .map((item) => item.replace(/^[\s>*_•●▪◦\-–—]+/, '').trim())
    .filter(Boolean);
};

const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value ?? null);
};

const hashJson = (value) =>
  crypto.createHash('sha256').update(stableStringify(value), 'utf8').digest('hex');

const categoryFor = (definition) => {
  if (!definition) {
    return { category: 'Role-Specific', group: 'role', groupLabel: SKILL_GROUP_LABELS.role };
  }
  const group = definition.category || definition.group || 'custom';
  if (group === 'soft') {
    return { category: 'Professional', group: 'soft', groupLabel: SKILL_GROUP_LABELS.soft };
  }
  if (group === 'custom' || definition.custom) {
    return { category: 'Role-Specific', group: 'role', groupLabel: SKILL_GROUP_LABELS.role };
  }
  return {
    category: 'Technical',
    group,
    groupLabel: SKILL_GROUP_LABELS[group] || SKILL_GROUP_LABELS.tools,
  };
};

const priorityFor = (status, importance) => {
  if (status === SKILL_STATUS.missing) {
    return importance === 'preferred' ? SKILL_PRIORITY.medium : SKILL_PRIORITY.high;
  }
  if (status === SKILL_STATUS.developing) {
    return importance === 'preferred' ? SKILL_PRIORITY.low : SKILL_PRIORITY.medium;
  }
  if (status === SKILL_STATUS.uncertain) return SKILL_PRIORITY.medium;
  return SKILL_PRIORITY.low;
};

const hintStatusMap = {
  [MATCH_STATUS.matched]: SKILL_STATUS.strong,
  [MATCH_STATUS.partial]: SKILL_STATUS.developing,
  [MATCH_STATUS.missing]: SKILL_STATUS.missing,
  [MATCH_STATUS.uncertain]: SKILL_STATUS.uncertain,
};

const buildHintMap = (jobMatch) => {
  const map = new Map();
  const items = [
    ...(plain(jobMatch?.requiredSkills) || []),
    ...(plain(jobMatch?.preferredSkills) || []),
    ...(plain(jobMatch?.otherRequirements) || []),
  ];
  for (const item of items) {
    const key = normalize(item?.requirement || '');
    if (key && !map.has(key)) map.set(key, item);
  }
  return map;
};

/**
 * A saved job match stores the status of every requirement for the resume it
 * was run against. Those statuses are only valid for that same resume content.
 * Reusing them for a different resume would carry evidence across resumes and
 * could mark a skill as Strong even though the selected resume never mentions
 * it, so hints are used only when the match and the selected resume agree.
 */
const matchAppliesToResume = (jobMatch, resumeContext) => {
  if (!jobMatch) return false;
  const matchHash = String(
    jobMatch.resumeContentHash || plain(jobMatch.resumeSnapshot)?.contentHash || ''
  ).trim();
  const resumeHash = String(resumeContext?.contentHash || '').trim();
  if (matchHash && resumeHash) return matchHash === resumeHash;
  const matchResumeId = String(jobMatch.resume || jobMatch.resumeId || '').trim();
  const resumeId = String(resumeContext?.resumeSnapshot?.id || '').trim();
  return Boolean(matchResumeId && resumeId && matchResumeId === resumeId);
};

const classifyRequirement = (requirement, resumeContext, hintMap) => {
  if (!resumeContext.text.trim()) {
    return {
      status: SKILL_STATUS.uncertain,
      evidence: '',
      section: '',
      reason: 'The selected resume has no readable text, so this skill could not be verified.',
      demonstrated: false,
      confidence: 'low',
    };
  }

  const hint = hintMap.get(normalize(requirement.name));
  if (hint && hintStatusMap[hint.status]) {
    return {
      status: hintStatusMap[hint.status],
      evidence: collapse(hint.evidence || ''),
      section: '',
      reason:
        collapse(hint.explanation) ||
        `${requirement.name} was classified from the saved job-match evidence.`,
      demonstrated: hint.status === MATCH_STATUS.matched,
      confidence: hint.confidence || 'medium',
    };
  }

  const evidence = findSkillEvidence(
    { name: requirement.name, patterns: requirement.definition?.patterns },
    resumeContext
  );

  if (!evidence) {
    const broadSkill = requirement.definition?.custom && requirement.name.split(/\s+/).length > 5;
    return {
      status: broadSkill ? SKILL_STATUS.uncertain : SKILL_STATUS.missing,
      evidence: '',
      section: '',
      reason: broadSkill
        ? `${requirement.name} is too broad to verify from the available resume text.`
        : `${requirement.name} was not identified in the uploaded resume.`,
      demonstrated: false,
      confidence: broadSkill ? 'low' : 'high',
    };
  }

  if (evidence.demonstrated) {
    return {
      status: SKILL_STATUS.strong,
      evidence: evidence.evidence || '',
      section: evidence.sectionLabel || evidence.sectionKey || '',
      reason: `Your resume shows ${requirement.name} in ${evidence.sectionLabel || 'project or work'} context.`,
      demonstrated: true,
      confidence: 'high',
    };
  }

  return {
    status: SKILL_STATUS.developing,
    evidence: evidence.evidence || '',
    section: evidence.sectionLabel || evidence.sectionKey || '',
    reason: `${requirement.name} is mentioned in your resume, but no project, internship or work bullet demonstrates practical use.`,
    demonstrated: false,
    confidence: 'medium',
  };
};

const requirementFrom = (token, importance, why, source) => {
  const definition = resolveGapSkill(token);
  if (!definition) return null;
  const category = categoryFor(definition);
  return {
    name: definition.name,
    category: category.category,
    group: category.group,
    groupLabel: category.groupLabel,
    importance,
    why,
    source,
    definition,
  };
};

const buildRequirementSet = ({ jobMatch, roleDefinition, targetRole, manualRequirements }) => {
  const essential = [];
  const preferred = [];
  const professional = [];
  const seen = new Set();

  const add = (bucket, token, importance, why, source) => {
    const requirement = requirementFrom(token, importance, why, source);
    if (!requirement) return;
    const key = normalize(requirement.name);
    if (seen.has(key)) return;
    seen.add(key);
    bucket.push(requirement);
  };

  const isJobMatch = Boolean(jobMatch);
  const snapshot = plain(jobMatch?.jobSnapshot) || {};
  const rawRequirements = plain(snapshot.requirements) || {};
  const roleTitle = targetRole || jobMatch?.jobTitle || roleDefinition?.title || 'target role';

  let source = 'role-catalog';
  let responsibilities = [];
  let experience = '';
  let education = '';
  let jobTitle = jobMatch?.jobTitle || roleDefinition?.title || targetRole || '';
  let company = jobMatch?.companyName || '';

  if (isJobMatch) {
    source = 'job-match';
    jobTitle = jobMatch?.jobTitle || rawRequirements.title || targetRole || 'Saved job match';
    company = jobMatch?.companyName || snapshot.company || '';
    const requiredRaw = (plain(rawRequirements.requiredSkills) || []).length
      ? plain(rawRequirements.requiredSkills)
      : (plain(jobMatch?.requiredSkills) || []).map((item) => ({ name: item.requirement, category: item.category }));
    const preferredRaw = (plain(rawRequirements.preferredSkills) || []).length
      ? plain(rawRequirements.preferredSkills)
      : (plain(jobMatch?.preferredSkills) || []).map((item) => ({ name: item.requirement, category: item.category }));

    requiredRaw.forEach((item) =>
      add(
        isSoftSkill(item.name) ? professional : essential,
        item.name,
        'required',
        `Listed as a required skill in the saved job description for ${jobTitle}.`,
        'job-match'
      )
    );
    preferredRaw.forEach((item) =>
      add(
        isSoftSkill(item.name) ? professional : preferred,
        item.name,
        'preferred',
        `Listed as a preferred skill in the saved job description for ${jobTitle}.`,
        'job-match'
      )
    );
    responsibilities = (plain(rawRequirements.responsibilities) || [])
      .map((item) => collapse(item?.text || item))
      .filter(Boolean);
    experience = (plain(rawRequirements.experience?.requirements) || [])
      .map((item) => collapse(item?.text))
      .filter(Boolean)
      .join('; ');
    education = [
      ...(plain(rawRequirements.education?.requirements) || []).map((item) => collapse(item?.text)),
      ...(plain(rawRequirements.education?.certifications) || []).map((item) => collapse(item?.name || item?.text)),
    ]
      .filter(Boolean)
      .join('; ');
  } else {
    const manualRequired = toSkillList(manualRequirements?.requiredSkills);
    const manualPreferred = toSkillList(manualRequirements?.preferredSkills);
    const hasManual = manualRequired.length > 0 || manualPreferred.length > 0;

    if (hasManual) {
      source = 'manual';
      manualRequired.forEach((skill) =>
        add(
          isSoftSkill(skill) ? professional : essential,
          skill,
          'required',
          `You manually marked this as required for ${roleTitle}.`,
          'manual'
        )
      );
      manualPreferred.forEach((skill) =>
        add(
          isSoftSkill(skill) ? professional : preferred,
          skill,
          'preferred',
          `You manually marked this as preferred for ${roleTitle}.`,
          'manual'
        )
      );
      responsibilities = toSkillList(manualRequirements?.responsibilities)
        .map((item) => collapse(item))
        .filter(Boolean)
        .slice(0, 20);
      experience = collapse(manualRequirements?.experience || '');
      education = collapse(manualRequirements?.education || '');
    }

    if (roleDefinition && !hasManual) {
      roleDefinition.essentialSkills.forEach((skill) =>
        add(
          isSoftSkill(skill) ? professional : essential,
          skill,
          'required',
          `Core requirement in the ${roleDefinition.title} role baseline.`,
          'role-catalog'
        )
      );
      roleDefinition.preferredSkills.forEach((skill) =>
        add(
          isSoftSkill(skill) ? professional : preferred,
          skill,
          'preferred',
          `Useful additional skill for the ${roleDefinition.title} role baseline.`,
          'role-catalog'
        )
      );
      roleDefinition.professionalSkills.forEach((skill) =>
        add(
          professional,
          skill,
          'required',
          `Professional competency expected in the ${roleDefinition.title} role.`,
          'role-catalog'
        )
      );
    }
  }

  return {
    source,
    targetRole: roleTitle,
    jobTitle,
    company,
    roleDefinition,
    essential,
    preferred,
    professional,
    responsibilities: uniqueBy(responsibilities, (item) => normalize(item)).slice(0, 20),
    experience,
    education,
  };
};

const SECTION_LABELS = {
  summary: 'Professional Summary',
  technicalSkills: 'Technical Skills',
  softSkills: 'Soft Skills',
  projects: 'Projects',
  experience: 'Work Experience',
  internships: 'Internships',
  certifications: 'Certifications',
  achievements: 'Achievements',
  publications: 'Publications',
  additional: 'Additional Information',
};

const buildCurrentProfile = (resumeContext, evaluatedRequirements) => {
  const profileMap = new Map();
  const evaluatedByName = new Map(
    evaluatedRequirements.map((item) => [normalize(item.name), item])
  );

  const addProfile = (name, status, evidence, section, reason, demonstrated, source) => {
    const definition = resolveGapSkill(name);
    if (!definition) return;
    const category = categoryFor(definition);
    const key = normalize(definition.name);
    if (profileMap.has(key)) return;
    profileMap.set(key, {
      name: definition.name,
      category: category.category,
      group: category.group,
      groupLabel: category.groupLabel,
      status,
      evidence: collapse(evidence || '').slice(0, 260),
      section: collapse(section || ''),
      reason,
      demonstrated: Boolean(demonstrated),
      source,
    });
  };

  const addFromEvaluation = (evaluation) => {
    addProfile(
      evaluation.name,
      evaluation.status,
      evaluation.evidence,
      evaluation.section,
      evaluation.reason,
      evaluation.demonstrated,
      'required-skill-evidence'
    );
  };

  for (const skill of resumeContext.skills || []) {
    const name = skill.canonical || skill.name;
    const evaluation = evaluatedByName.get(normalize(name));
    if (evaluation && evaluation.status !== SKILL_STATUS.missing) {
      addFromEvaluation(evaluation);
      continue;
    }
    const demonstrated = DEMONSTRATED_SECTION_KEYS.includes(skill.sectionKey);
    addProfile(
      name,
      demonstrated ? SKILL_STATUS.strong : SKILL_STATUS.developing,
      skill.evidence,
      SECTION_LABELS[skill.sectionKey] || skill.sectionKey,
      demonstrated
        ? `${name} appears in project, internship or work evidence.`
        : `${name} is listed in your resume, but not in a project or work context.`,
      demonstrated,
      'resume'
    );
  }

  for (const definition of detectExtraGapSkills(resumeContext.text)) {
    if (profileMap.has(normalize(definition.name))) continue;
    const evaluation = evaluatedByName.get(normalize(definition.name));
    if (evaluation && evaluation.status !== SKILL_STATUS.missing) {
      addFromEvaluation(evaluation);
      continue;
    }
    const evidence = findSkillEvidence(
      { name: definition.name, patterns: definition.patterns },
      resumeContext
    );
    if (!evidence) continue;
    addProfile(
      definition.name,
      evidence.demonstrated ? SKILL_STATUS.strong : SKILL_STATUS.developing,
      evidence.evidence,
      evidence.sectionLabel || evidence.sectionKey,
      evidence.demonstrated
        ? `${definition.name} appears in project, internship or work evidence.`
        : `${definition.name} is mentioned in your resume, but practical use is not demonstrated.`,
      evidence.demonstrated,
      'resume'
    );
  }

  for (const item of evaluatedRequirements) {
    if (item.status === SKILL_STATUS.missing || item.status === SKILL_STATUS.uncertain) continue;
    if (profileMap.has(normalize(item.name))) continue;
    addFromEvaluation(item);
  }

  return [...profileMap.values()].sort(
    (a, b) =>
      a.category.localeCompare(b.category) ||
      STATUS_RANK[b.status] - STATUS_RANK[a.status] ||
      a.name.localeCompare(b.name)
  );
};

const developmentSuggestion = (item) => {
  const guidance = guidanceForSkill(item.name, item.group);
  if (item.status === SKILL_STATUS.developing) {
    return `You already mention ${item.name}. ${guidance.practice} Then add a truthful project or work example that shows what you built or achieved.`;
  }
  if (item.status === SKILL_STATUS.uncertain) {
    return `The resume text is not sufficient to assess ${item.name}. Add specific technology names, project context and outcomes if you have them; otherwise treat it as a learning target.`;
  }
  return `${guidance.fundamentals} ${guidance.practice}`;
};

const resourceListFor = (item) =>
  resourcesForSkill(item.name, item.group).map((entry) => ({
    name: entry.name,
    provider: entry.provider,
    url: entry.url || '',
  }));

const evaluateRequirements = (requirements, resumeContext, hintMap) => {
  const evaluate = (item) =>
    item.map((requirement) => {
      const classification = classifyRequirement(requirement, resumeContext, hintMap);
      const base = {
        name: requirement.name,
        category: requirement.category,
        group: requirement.group,
        groupLabel: requirement.groupLabel,
        importance: requirement.importance,
        source: requirement.source,
        whyItMatters: requirement.why,
        status: classification.status,
        evidence: collapse(classification.evidence || '').slice(0, 260),
        section: collapse(classification.section || ''),
        reason: classification.reason,
        demonstrated: classification.demonstrated,
        confidence: classification.confidence,
        priority: priorityFor(classification.status, requirement.importance),
      };
      return {
        ...base,
        missingEvidence:
          classification.status === SKILL_STATUS.missing
            ? `No project, internship, work or skills-section evidence for ${requirement.name} was found in the selected resume.`
            : classification.status === SKILL_STATUS.developing
              ? `Only a mention was found${classification.section ? ` in ${classification.section}` : ''}; no project, internship or work example supports it.`
              : '',
        developmentSuggestion: developmentSuggestion(base),
        resources: resourceListFor(base),
      };
    });

  return {
    essential: evaluate(requirements.essential),
    preferred: evaluate(requirements.preferred),
    professional: evaluate(requirements.professional),
  };
};

const pickGapItems = (evaluated) => {
  const essentialGaps = [...evaluated.essential, ...evaluated.professional].filter((item) =>
    [SKILL_STATUS.missing, SKILL_STATUS.developing, SKILL_STATUS.uncertain].includes(item.status)
  );
  const preferredGaps = evaluated.preferred.filter((item) =>
    [SKILL_STATUS.missing, SKILL_STATUS.developing, SKILL_STATUS.uncertain].includes(item.status)
  );

  return [...essentialGaps, ...preferredGaps].sort(
    (a, b) =>
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      Number(a.importance !== 'required') - Number(b.importance !== 'required') ||
      a.name.localeCompare(b.name)
  );
};

const stageItem = ({ id, stageId, stageTitle, skill, topic, whyItMatters, priority, duration, activity, outcome, resources = [] }) => ({
  id,
  stageId,
  stageTitle,
  skill,
  topic,
  whyItMatters,
  priority,
  estimatedDuration: duration,
  recommendedActivity: activity,
  expectedOutcome: outcome,
  resources,
  completionStatus: PROGRESS_STATUS.notStarted,
  notes: '',
  startedAt: null,
  completedAt: null,
});

const buildRoadmap = ({ evaluated, requirements, targetRole, roleDefinition, gaps }) => {
  const guidance = (item) => guidanceForSkill(item.name, item.group);
  const duration = (item) => DURATION_GUIDANCE[item.group] || DURATION_GUIDANCE.custom;

  const fundamentalsGaps = gaps.filter(
    (item) =>
      ['programming', 'databases'].includes(item.group) || item.priority === SKILL_PRIORITY.high
  );
  const fundamentals = fundamentalsGaps.slice(0, 6);
  const fundamentalsIds = new Set(fundamentals.map((item) => item.id));
  const appliedGaps = gaps.filter((item) => !fundamentalsIds.has(item.id)).slice(0, 8);

  const stages = [];

  const fundamentalsItems = fundamentals.map((item) => {
    const g = guidance(item);
    return stageItem({
      id: `stage-1-${slug(item.name)}`,
      stageId: 'stage-1',
      stageTitle: 'Stage 1 – Fundamentals',
      skill: item.name,
      topic: `${item.name} fundamentals`,
      whyItMatters: `${item.name} is a ${item.priority.toLowerCase()}-priority gap for ${targetRole}. ${item.whyItMatters}`,
      priority: item.priority,
      duration: duration(item),
      activity: `${g.fundamentals} Complete 3–5 small exercises and write one sentence about what you learned.`,
      outcome: `You can explain the core ideas of ${item.name} and complete a guided exercise without copying.`,
      resources: item.resources,
    });
  });

  if (!fundamentalsItems.length) {
    const names = [
      ...requirements.essential.map((item) => item.name),
      ...requirements.professional.map((item) => item.name),
    ].slice(0, 3);
    if (names.length) {
      fundamentalsItems.push(
        stageItem({
          id: 'stage-1-refresh-core',
          stageId: 'stage-1',
          stageTitle: 'Stage 1 – Fundamentals',
          skill: names.join(', '),
          topic: `Refresh ${targetRole} fundamentals`,
          whyItMatters: `Keeping the core fundamentals of ${targetRole} sharp makes your project and interview evidence more credible.`,
          priority: SKILL_PRIORITY.medium,
          duration: '1–2 weeks',
          activity: `Revisit ${names.join(', ')} using official documentation and solve a few short exercises from memory.`,
          outcome: 'You can explain the core concepts without notes and apply them in a small exercise.',
          resources: resourceListFor({ name: names[0], group: 'programming' }),
        })
      );
    }
  }

  const appliedItems = appliedGaps.map((item) => {
    const g = guidance(item);
    const developing = item.status === SKILL_STATUS.developing;
    return stageItem({
      id: `stage-2-${slug(item.name)}`,
      stageId: 'stage-2',
      stageTitle: 'Stage 2 – Core Technical Skills',
      skill: item.name,
      topic: developing ? `Strengthen ${item.name} with applied practice` : `Learn and apply ${item.name}`,
      whyItMatters: developing
        ? `${item.name} is mentioned in your resume but lacks project or work evidence.`
        : `${item.name} is required for ${targetRole} and was not identified in your resume.`,
      priority: item.priority,
      duration: duration(item),
      activity: `${g.practice}${developing ? ' After completing the work, add a truthful example to your resume.' : ''}`,
      outcome: developing
        ? `A concrete project or work example that demonstrates ${item.name} and can be discussed in an interview.`
        : `You can use ${item.name} in a small but realistic task and explain your decisions.`,
      resources: item.resources,
    });
  });

  if (!appliedItems.length) {
    const names = [
      ...requirements.essential.map((item) => item.name),
      ...requirements.professional.map((item) => item.name),
    ].slice(0, 3);
    appliedItems.push(
      stageItem({
        id: 'stage-2-practise-core',
        stageId: 'stage-2',
        stageTitle: 'Stage 2 – Core Technical Skills',
        skill: names.join(', '),
        topic: `Practise applied ${targetRole} skills`,
        whyItMatters: 'Regular applied practice keeps your existing skills interview-ready.',
        priority: SKILL_PRIORITY.medium,
        duration: '1–2 weeks',
        activity: `Extend a small project using ${names.join(', ') || targetRole} and record the decisions you made.`,
        outcome: 'A sharper project example and a clearer explanation of your technical choices.',
        resources: resourceListFor({ name: names[0] || targetRole, group: 'tools' }),
      })
    );
  }

  stages.push({
    id: 'stage-1',
    title: 'Stage 1 – Fundamentals',
    description: 'Close foundational gaps and make sure the basics are explainable without notes.',
    items: fundamentalsItems,
  });
  stages.push({
    id: 'stage-2',
    title: 'Stage 2 – Core Technical Skills',
    description: 'Turn required skills into applied practice and resume-ready evidence.',
    items: appliedItems,
  });

  const projectCandidates = gaps.slice(0, 6);
  const dataSkills = projectCandidates.filter((item) => item.group === 'dataAi').slice(0, 3);
  const appSkills = projectCandidates.filter((item) => item.group !== 'dataAi').slice(0, 3);
  const projects = [];

  const projectFor = (skills, index, label, focus) => {
    const names = skills.map((item) => item.name);
    const topPriority =
      skills.find((item) => item.priority === SKILL_PRIORITY.high)?.priority || SKILL_PRIORITY.medium;
    return {
      ...stageItem({
        id: `stage-3-project-${index}`,
        stageId: 'stage-3',
        stageTitle: 'Stage 3 – Practical Projects',
        skill: names.join(', '),
        topic: `Portfolio project: ${label}`,
        whyItMatters:
          'A project is the clearest way to turn learning into evidence you can show on a resume and discuss in interviews.',
        priority: topPriority,
        duration: '2–4 weeks',
        activity: `Plan and build a small ${focus} project using ${names.join(', ')}. Keep the scope realistic, commit regularly and document setup, decisions and results.`,
        outcome: 'A runnable project, a short README and 2–3 truthful resume bullets with measurable outcomes.',
        resources: resourceListFor({ name: names[0] || targetRole, group: skills[0]?.group || 'tools' }),
      }),
      projectObjectives: [
        `Use ${names.join(', ')} together in one coherent project.`,
        'Include a clear problem statement, setup instructions and a short results section.',
        'Record one limitation or trade-off you encountered and how you handled it.',
      ],
      deliverables: ['Source code in a repository', 'README with setup and usage', '2–3 resume-ready bullet points'],
    };
  };

  if (dataSkills.length) projects.push(projectFor(dataSkills, projects.length + 1, `data evidence for ${targetRole}`, 'data-focused'));
  if (appSkills.length) projects.push(projectFor(appSkills, projects.length + 1, `application evidence for ${targetRole}`, 'application'));

  if (!projects.length) {
    const names = [...requirements.essential, ...requirements.professional].slice(0, 3).map((item) => item.name);
    const fallback = names.length ? names : [targetRole];
    projects.push({
      ...stageItem({
        id: 'stage-3-project-1',
        stageId: 'stage-3',
        stageTitle: 'Stage 3 – Practical Projects',
        skill: fallback.join(', '),
        topic: `Deepen your portfolio for ${targetRole}`,
        whyItMatters: 'Extending real work is stronger evidence than adding more skill keywords.',
        priority: SKILL_PRIORITY.medium,
        duration: '2–3 weeks',
        activity: `Extend an existing project or build a small one that demonstrates ${fallback.join(', ')}. Focus on measurable outcomes and clear documentation.`,
        outcome: 'A stronger project story and a measurable resume bullet you can defend.',
        resources: resourceListFor({ name: fallback[0], group: 'tools' }),
      }),
      projectObjectives: ['Improve an existing project with a measurable outcome.', 'Document trade-offs and your own contribution.'],
      deliverables: ['Updated project', 'README or short report', '2–3 resume-ready bullet points'],
    });
  }

  stages.push({
    id: 'stage-3',
    title: 'Stage 3 – Practical Projects',
    description: 'Prove the missing or developing skills through small, honest portfolio work.',
    items: projects.slice(0, 2),
  });

  const advancedTopics = roleDefinition?.advancedTopics?.length
    ? roleDefinition.advancedTopics
    : [...new Set(gaps.slice(0, 3).map((item) => item.name))];
  const advancedTopicText = advancedTopics.length
    ? advancedTopics.join(', ')
    : 'role-specific problem solving and interview communication';
  const jobContext = requirements.responsibilities.length
    ? ` Rehearse the saved job responsibilities: ${requirements.responsibilities.slice(0, 3).join('; ')}.`
    : '';

  stages.push({
    id: 'stage-4',
    title: 'Stage 4 – Advanced Preparation',
    description: 'Prepare to explain advanced decisions and role-specific scenarios clearly.',
    items: [
      stageItem({
        id: 'stage-4-advanced',
        stageId: 'stage-4',
        stageTitle: 'Stage 4 – Advanced Preparation',
        skill: advancedTopicText,
        topic: `Advanced ${targetRole} preparation`,
        whyItMatters: `Advanced topics help you connect your project evidence to the expectations of a ${targetRole}.`,
        priority: SKILL_PRIORITY.medium,
        duration: '2–3 weeks',
        activity: `Study ${advancedTopicText} and practise explaining your trade-offs, mistakes and results aloud.${jobContext}`,
        outcome: 'You can answer deeper role-specific questions using your own project evidence.',
        resources: resourceListFor({ name: advancedTopics[0] || targetRole, group: 'tools' }),
      }),
    ],
  });

  const allItems = stages.flatMap((stage) => stage.items);
  return {
    stages,
    totalItems: allItems.length,
    estimatedTotalDuration:
      gaps.length > 8 ? '8–12 weeks of part-time study' : gaps.length > 3 ? '6–9 weeks of part-time study' : '4–6 weeks of part-time study',
    durationNote: 'Duration estimates are guidance only. They depend on your prior experience and available study time.',
  };
};

const buildMetrics = (profile, evaluated, roadmap, missing, developing, uncertain) => {
  const categories = ['Technical', 'Professional', 'Role-Specific'];
  const categoryDistribution = categories.map((category) => {
    const identified = profile.filter((item) => item.category === category).length;
    const missingCount = missing.filter((item) => item.category === category).length;
    const developingCount = developing.filter((item) => item.category === category).length;
    return {
      category,
      identified,
      missing: missingCount,
      developing: developingCount,
      gapCount: missingCount + developingCount,
    };
  });

  const requiredCount = evaluated.essential.length + evaluated.professional.length;
  return {
    totalIdentifiedSkills: profile.length,
    requiredCount,
    preferredCount: evaluated.preferred.length,
    professionalCount: evaluated.professional.length,
    strongCount: [...evaluated.essential, ...evaluated.professional].filter(
      (item) => item.status === SKILL_STATUS.strong
    ).length,
    developingCount: developing.length,
    missingCount: missing.length,
    uncertainCount: uncertain.length,
    totalGaps: missing.length + developing.length,
    highPriorityGaps: [...missing, ...developing].filter((item) => item.priority === SKILL_PRIORITY.high).length,
    preferredOpportunities: evaluated.preferred.filter((item) => item.status !== SKILL_STATUS.strong).length,
    categoryDistribution,
    roadmap: {
      totalItems: roadmap.totalItems,
      completed: 0,
      inProgress: 0,
      notStarted: roadmap.totalItems,
      completionPercent: 0,
    },
  };
};

const buildRecommendedSkills = (evaluated, requirements) => {
  const recommended = evaluated.preferred
    .filter((item) => item.status !== SKILL_STATUS.strong)
    .map((item) => ({
      name: item.name,
      category: item.category,
      group: item.group,
      groupLabel: item.groupLabel,
      source: item.source,
      status: item.status,
      importance: 'preferred',
      whyUseful: item.whyItMatters,
      developmentSuggestion: item.developmentSuggestion,
      evidence: item.evidence,
      resources: item.resources,
    }));

  const existing = new Set([
    ...evaluated.essential.map((item) => normalize(item.name)),
    ...evaluated.preferred.map((item) => normalize(item.name)),
    ...evaluated.professional.map((item) => normalize(item.name)),
  ]);
  for (const skill of requirements.roleDefinition?.preferredSkills || []) {
    const definition = resolveGapSkill(skill);
    if (!definition || existing.has(normalize(definition.name))) continue;
    existing.add(normalize(definition.name));
    const category = categoryFor(definition);
    recommended.push({
      name: definition.name,
      category: category.category,
      group: category.group,
      groupLabel: category.groupLabel,
      source: 'role-catalog',
      status: 'Not currently required',
      importance: 'optional',
      whyUseful: `A useful additional skill for the ${requirements.targetRole} role baseline.`,
      developmentSuggestion: `If it fits your goals, ${guidanceForSkill(definition.name, category.group).fundamentals}`,
      evidence: '',
      resources: resourceListFor({ name: definition.name, group: category.group }),
    });
  }

  return recommended.slice(0, 10);
};

const buildSummary = ({ targetRole, missing, developing, strong, uncertain = [], roadmap }) => {
  const uncertainNote = uncertain.length
    ? ` ${uncertain.length} requirement${uncertain.length === 1 ? '' : 's'} could not be verified and ${
        uncertain.length === 1 ? 'is' : 'are'
      } marked Uncertain.`
    : '';

  if (!missing.length && !developing.length && !strong.length && uncertain.length) {
    return `The selected resume does not contain enough readable evidence to assess ${targetRole}.${uncertainNote} Upload a readable resume or re-run the Resume Analyzer before relying on this report.`;
  }
  if (!missing.length && !developing.length) {
    return `No required skill gaps were identified for ${targetRole} from the selected resume.${uncertainNote} Your roadmap focuses on strengthening existing evidence and advanced preparation.`;
  }
  const parts = [];
  if (missing.length) parts.push(`${missing.length} required skill${missing.length === 1 ? '' : 's'} missing`);
  if (developing.length) parts.push(`${developing.length} skill${developing.length === 1 ? '' : 's'} needing stronger evidence`);
  if (strong.length) parts.push(`${strong.length} strong required skill${strong.length === 1 ? '' : 's'}`);
  if (uncertain.length) parts.push(`${uncertain.length} requirement${uncertain.length === 1 ? '' : 's'} unverified`);
  return `${parts.join(', ')} for ${targetRole}. The roadmap contains ${roadmap.totalItems} practical learning tasks across four stages.`;
};

/**
 * Deterministic Skill Gap analysis from a Resume document and either a saved
 * JobMatch, a role baseline, or manually entered requirements.
 */
export const buildSkillGapAnalysis = ({
  resume,
  jobMatch = null,
  targetRole = '',
  roleId = '',
  manualRequirements = {},
}) => {
  const resumeContext = buildResumeContext(resume);
  const roleDefinition =
    findTargetRole(roleId) ||
    findTargetRole(targetRole) ||
    findTargetRole(jobMatch?.jobTitle || '') ||
    null;
  const requirements = buildRequirementSet({
    jobMatch,
    roleDefinition,
    targetRole: targetRole || jobMatch?.jobTitle || roleDefinition?.title || 'target role',
    manualRequirements,
  });
  const hintMap = matchAppliesToResume(jobMatch, resumeContext)
    ? buildHintMap(jobMatch)
    : new Map();
  const evaluated = evaluateRequirements(requirements, resumeContext, hintMap);
  const allEvaluated = [...evaluated.essential, ...evaluated.preferred, ...evaluated.professional];
  const profile = buildCurrentProfile(resumeContext, allEvaluated);
  const gaps = pickGapItems(evaluated);

  const requiredEvaluated = [...evaluated.essential, ...evaluated.professional];
  const missingSkills = requiredEvaluated.filter((item) => item.status === SKILL_STATUS.missing);
  const developingSkills = requiredEvaluated.filter((item) => item.status === SKILL_STATUS.developing);
  const uncertainSkills = [...requiredEvaluated, ...evaluated.preferred].filter(
    (item) => item.status === SKILL_STATUS.uncertain
  );
  const strongSkills = requiredEvaluated.filter((item) => item.status === SKILL_STATUS.strong);

  const prioritizedGaps = gaps.slice(0, 14).map((item, index) => ({
    id: `${index + 1}-${slug(item.name)}`,
    name: item.name,
    category: item.category,
    group: item.group,
    groupLabel: item.groupLabel,
    status: item.status,
    importance: item.importance,
    priority: item.priority,
    source: item.source,
    whyItMatters: item.whyItMatters,
    evidence: item.evidence,
    section: item.section,
    reason: item.reason,
    missingEvidence: item.missingEvidence,
    developmentSuggestion: item.developmentSuggestion,
    resources: item.resources,
  }));

  const roadmap = buildRoadmap({
    evaluated,
    requirements,
    targetRole: requirements.targetRole,
    roleDefinition,
    gaps,
  });
  const recommendedSkills = buildRecommendedSkills(evaluated, requirements);
  const metrics = buildMetrics(profile, evaluated, roadmap, missingSkills, developingSkills, uncertainSkills);

  const requirementsHash = hashJson({
    source: requirements.source,
    targetRole: requirements.targetRole,
    essential: evaluated.essential.map((item) => item.name),
    preferred: evaluated.preferred.map((item) => item.name),
    professional: evaluated.professional.map((item) => item.name),
    responsibilities: requirements.responsibilities,
    experience: requirements.experience,
    education: requirements.education,
  });
  const resumeContentHash = resumeContext.contentHash || '';
  const inputHash = hashJson({
    resumeContentHash,
    requirementsHash,
    targetRole: requirements.targetRole,
    roleId: roleDefinition?.id || roleId || '',
    source: requirements.source,
    algorithmVersion: SKILL_GAP_ALGORITHM_VERSION,
  });

  const stripDefinition = (item) => {
    const { definition, ...rest } = item;
    return rest;
  };

  return {
    engine: SKILL_GAP_ENGINE,
    version: SKILL_GAP_ENGINE_VERSION,
    configVersion: SKILL_GAP_CONFIG_VERSION,
    algorithmVersion: SKILL_GAP_ALGORITHM_VERSION,
    aiGenerated: false,
    targetRole: requirements.targetRole,
    roleId: roleDefinition?.id || '',
    roleSummary: roleDefinition?.summary || '',
    requirementsSource: requirements.source,
    jobTitle: requirements.jobTitle,
    company: requirements.company,
    resumeSnapshot: resumeContext.resumeSnapshot,
    resumeVersion: resume?.analysis?.version || resumeContext.resumeSnapshot.analysisVersion || '',
    resumeContentHash,
    requirementsHash,
    inputHash,
    jobRequirements: {
      essential: evaluated.essential.map(stripDefinition),
      preferred: evaluated.preferred.map(stripDefinition),
      professional: evaluated.professional.map(stripDefinition),
      responsibilities: requirements.responsibilities,
      experience: requirements.experience,
      education: requirements.education,
    },
    currentSkills: profile,
    strongSkills,
    developingSkills,
    missingSkills,
    uncertainSkills,
    recommendedSkills,
    prioritizedGaps,
    learningRoadmap: roadmap,
    metrics,
    summary: buildSummary({
      targetRole: requirements.targetRole,
      missing: missingSkills,
      developing: developingSkills,
      strong: strongSkills,
      uncertain: uncertainSkills,
      roadmap,
    }),
    limitationNote: LIMITATION_NOTE,
  };
};

const cloneRoadmap = (roadmap) => JSON.parse(JSON.stringify(roadmap || { stages: [] }));

/**
 * Merges saved LearningProgress records into an analysis roadmap without
 * mutating the stored analysis document.
 */
export const mergeProgress = (analysis, progressRecords = []) => {
  const roadmap = cloneRoadmap(plain(analysis?.learningRoadmap));
  const byItem = new Map();
  for (const record of progressRecords || []) {
    const value = plain(record);
    if (value?.roadmapItemId) byItem.set(value.roadmapItemId, value);
  }

  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;

  for (const stage of roadmap.stages || []) {
    stage.items = (stage.items || []).map((item) => {
      const record = byItem.get(item.id);
      const status = record?.status || PROGRESS_STATUS.notStarted;
      if (status === PROGRESS_STATUS.completed) completed += 1;
      else if (status === PROGRESS_STATUS.inProgress) inProgress += 1;
      else notStarted += 1;
      return {
        ...item,
        completionStatus: status,
        notes: record?.notes || '',
        startedAt: record?.startedAt || null,
        completedAt: record?.completedAt || null,
        progressId: record ? String(record._id || record.id || '') : '',
      };
    });
  }

  const totalItems = (roadmap.stages || []).reduce((total, stage) => total + (stage.items || []).length, 0);
  const completionPercent = totalItems ? Math.round((completed / totalItems) * 100) : 0;
  roadmap.totalItems = totalItems;
  roadmap.completed = completed;
  roadmap.inProgress = inProgress;
  roadmap.notStarted = notStarted;
  roadmap.completionPercent = completionPercent;

  return {
    roadmap,
    roadmapMetrics: {
      totalItems,
      completed,
      inProgress,
      notStarted,
      completionPercent,
    },
  };
};

/** API-safe analysis payload with progress merged. */
export const toSkillGapResponse = (analysis, progressRecords = []) => {
  const value = plain(analysis) || {};
  const merged = mergeProgress(value, progressRecords);
  return {
    ...value,
    id: String(value._id || value.id || ''),
    resumeId: String(value.resume || value.resumeId || ''),
    jobMatchId: String(value.jobMatch || value.jobMatchId || ''),
    jobId: String(value.jobDescription || value.jobId || ''),
    learningRoadmap: merged.roadmap,
    metrics: {
      ...value.metrics,
      roadmap: {
        totalItems: merged.roadmap.totalItems,
        completed: merged.roadmap.completed,
        inProgress: merged.roadmap.inProgress,
        notStarted: merged.roadmap.notStarted,
        completionPercent: merged.roadmap.completionPercent,
      },
    },
  };
};

/** Compact history entry without the full roadmap body. */
export const toSkillGapSummary = (analysis, progressRecords = []) => {
  const value = plain(analysis) || {};
  const merged = mergeProgress(value, progressRecords);
  return {
    id: String(value._id || value.id || ''),
    resumeId: String(value.resume || value.resumeId || ''),
    jobMatchId: String(value.jobMatch || value.jobMatchId || ''),
    jobId: String(value.jobDescription || value.jobId || ''),
    targetRole: value.targetRole || '',
    roleId: value.roleId || '',
    requirementsSource: value.requirementsSource || '',
    jobTitle: value.jobTitle || '',
    company: value.company || '',
    resumeFileName: value.resumeSnapshot?.originalFileName || 'Resume',
    resumeVersion: value.resumeVersion || '',
    summary: value.summary || '',
    algorithmVersion: value.algorithmVersion || '',
    inputHash: value.inputHash || '',
    metrics: {
      ...value.metrics,
      roadmap: {
        totalItems: merged.roadmap.totalItems,
        completed: merged.roadmap.completed,
        inProgress: merged.roadmap.inProgress,
        notStarted: merged.roadmap.notStarted,
        completionPercent: merged.roadmap.completionPercent,
      },
    },
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
};

export const skillGapRequirementsHashFor = (analysis) => plain(analysis)?.requirementsHash || '';
