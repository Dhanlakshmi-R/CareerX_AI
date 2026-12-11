import crypto from 'crypto';
import {
  COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
  COMPANY_INTELLIGENCE_CONFIG_VERSION,
  COMPANY_INTELLIGENCE_ENGINE,
  COMPANY_INTELLIGENCE_ENGINE_VERSION,
  COMPANY_INTELLIGENCE_LIMITS,
  LIMITATION_NOTE,
  PREPARATION_STATUS,
  QUESTION_SOURCE,
} from '../config/companyIntelligence.js';
import {
  GENERIC_BEHAVIORAL_QUESTIONS,
  GENERIC_HR_QUESTIONS,
  ROUND_TEMPLATES,
  findRoleDefinition,
} from '../data/companyInterviewCatalog.js';
import { mergeCompanyQuestions } from './interviewQuestionService.js';
import { buildResumeContext } from './jobMatchService.js';

const plain = (value) => (value && typeof value.toObject === 'function' ? value.toObject() : value);
const clean = (value, max = 240) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const normalize = (value = '') => clean(value, 1000).toLowerCase();
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const slug = (value) =>
  clean(value, 120)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';

export const hashJson = (value) =>
  crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');

const unique = (items) => [...new Set(items.filter(Boolean))];

const topicQuestionText = (question) => clean(question?.question || question, 500);

const createCustomRole = (targetRole) => {
  const title = clean(targetRole, COMPANY_INTELLIGENCE_LIMITS.maxRoleChars) || 'Target Role';
  return {
    id: slug(title),
    title,
    summary: `Custom target role: ${title}. The preparation below uses a general professional baseline because no curated role baseline exists for this title.`,
    aliases: [title.toLowerCase()],
    roundIds: ['technical', 'project', 'behavioral', 'hr'],
    topicGroups: [
      {
        category: 'Core Role Fundamentals',
        topics: [
          {
            name: 'Role Research & Expectations',
            importance: 'High',
            explanation: `Understand what a ${title} is expected to own, which stakeholders they work with and how success is measured.`,
            keyConcepts: ['role responsibilities', 'stakeholders', 'success metrics', 'tools', 'examples'],
            practiceActivity: 'Find two public job descriptions for this title and list the recurring responsibilities and skills.',
            exampleQuestions: [
              {
                question: `What does a ${title} do, and which responsibilities interest you most?`,
                expectedConcepts: ['responsibilities', 'stakeholders', 'success metrics', 'motivation'],
                difficulty: 'Beginner',
              },
            ],
          },
          {
            name: 'Problem Solving',
            importance: 'High',
            explanation: 'Show a structured approach to ambiguous problems instead of jumping to a solution.',
            keyConcepts: ['clarify', 'break down', 'prioritise', 'trade-offs', 'verify'],
            practiceActivity: 'Take one ambiguous problem and write a five-step plan before solving it.',
            exampleQuestions: [
              {
                question: 'How do you approach an ambiguous problem with incomplete information?',
                expectedConcepts: ['clarify', 'break down', 'prioritise', 'assumptions', 'verify'],
                difficulty: 'Intermediate',
              },
            ],
          },
          {
            name: 'Communication & Stakeholders',
            importance: 'Medium',
            explanation: 'Explain technical work clearly to non-technical stakeholders and handle disagreement professionally.',
            keyConcepts: ['audience', 'plain language', 'evidence', 'listening', 'follow-up'],
            practiceActivity: 'Explain one project to a non-technical friend in two minutes.',
            exampleQuestions: [
              {
                question: 'How do you explain a complex decision to a non-technical stakeholder?',
                expectedConcepts: ['audience', 'plain language', 'evidence', 'trade-offs', 'next step'],
                difficulty: 'Intermediate',
              },
            ],
          },
          {
            name: 'Project Evidence',
            importance: 'High',
            explanation: 'Connect your actual projects and experience to the role without exaggerating.',
            keyConcepts: ['problem', 'your role', 'technologies', 'challenge', 'testing', 'result'],
            practiceActivity: 'Write a one-page brief for your strongest project using those six headings.',
            exampleQuestions: [
              {
                question: 'Walk me through your strongest project and your specific contribution.',
                expectedConcepts: ['problem', 'your role', 'technologies', 'challenge', 'testing', 'result'],
                difficulty: 'Beginner',
              },
            ],
          },
        ],
      },
    ],
  };
};

const extractProjectSnippets = (resume) => {
  if (!resume) return { snippets: [], skills: [] };
  const context = buildResumeContext(resume);
  const projectText =
    context.sectionText(['projects', 'experience', 'workExperience', 'internships']) ||
    context.sectionText(['projects']) ||
    '';
  const rawLines = String(projectText || '')
    .split(/\r?\n|(?<=\.)\s+(?=[A-Z])/)
    .map((line) => clean(line.replace(/^[•\-*–—\s]+/, ''), 240))
    .filter((line) => line.length >= 28)
    .filter((line) => !/^(projects?|experience|work experience|education|skills?)\b/i.test(line));
  const snippets = unique(rawLines).slice(0, 4);
  const skills = unique(
    (resume.detectedSkills || []).map((entry) => clean(entry.name || entry.canonical, 80)).filter(Boolean)
  );
  return { snippets, skills };
};

const matchSkills = (match, key) =>
  unique(
    (match?.[key] || [])
      .map((entry) => clean(entry.requirement || entry.name, 100))
      .filter(Boolean)
  );

const buildPersonalization = ({ resume, jobMatch, skillGapAnalysis }) => {
  const projectData = extractProjectSnippets(resume);
  const match = plain(jobMatch);
  const gap = plain(skillGapAnalysis);
  return {
    resume: resume
      ? {
          id: String(resume._id || resume.id || ''),
          fileName: resume.originalFileName || 'Resume',
          contentHash: resume.contentHash || '',
          analysisStatus: resume.analysisStatus || '',
          detectedSkills: projectData.skills.slice(0, 30),
          projectSnippets: projectData.snippets,
        }
      : null,
    jobMatch: match
      ? {
          id: String(match._id || match.id || ''),
          jobTitle: match.jobTitle || match.jobSnapshot?.title || '',
          companyName: match.companyName || match.jobSnapshot?.company || '',
          requiredSkills: matchSkills(match, 'requiredSkills').slice(0, 12),
          preferredSkills: matchSkills(match, 'preferredSkills').slice(0, 12),
        }
      : null,
    skillGap: gap
      ? {
          id: String(gap._id || gap.id || ''),
          targetRole: gap.targetRole || '',
          missingSkills: (gap.missingSkills || []).map((entry) => clean(entry.name, 100)).filter(Boolean).slice(0, 12),
          developingSkills: (gap.developingSkills || [])
            .map((entry) => clean(entry.name, 100))
            .filter(Boolean)
            .slice(0, 12),
          strongSkills: (gap.strongSkills || []).map((entry) => clean(entry.name, 100)).filter(Boolean).slice(0, 12),
        }
      : null,
  };
};

const coveredNames = (groups) =>
  new Set(
    groups
      .flatMap((group) => group.topics || [])
      .map((entry) => normalize(entry.name))
  );

const makeTopic = ({
  id,
  name,
  category,
  importance,
  explanation,
  keyConcepts,
  exampleQuestions,
  practiceActivity,
  source,
  companyContext = '',
}) => ({
  id,
  name,
  category,
  importance,
  explanation,
  keyConcepts: unique(keyConcepts).slice(0, 8),
  exampleQuestions: unique(exampleQuestions.map(topicQuestionText)).slice(0, 3),
  practiceActivity,
  source,
  companyContext,
});

const buildTopicGroups = ({ company, roleDefinition, targetRole, personalization }) => {
  const groups = (roleDefinition.topicGroups || []).map((groupEntry) => ({
    category: groupEntry.category,
    topics: (groupEntry.topics || []).map((entry) =>
      makeTopic({
        id: `${roleDefinition.id}-${slug(groupEntry.category)}-${slug(entry.name)}`,
        name: entry.name,
        category: groupEntry.category,
        importance: entry.importance,
        explanation: entry.explanation,
        keyConcepts: entry.keyConcepts,
        exampleQuestions: (entry.exampleQuestions || []).map((question) => question.question),
        practiceActivity: entry.practiceActivity,
        source: QUESTION_SOURCE.roleTechnical,
      })
    ),
  }));

  const covered = coveredNames(groups);

  const companyTopics = (company.technologyAreas || []).slice(0, 3).map((area) =>
    makeTopic({
      id: `company-${company.slug || slug(company.name)}-${slug(area)}`,
      name: `Company technology context: ${company.name} — ${area}`,
      category: 'Company Technology Context',
      importance: 'Medium',
      explanation: `${company.name} publicly lists ${area} as an area of its business or technology. Prepare general fundamentals and be ready to explain how a ${targetRole} role could connect to this area. This is general preparation guidance, not a claim about internal team structure.`,
      keyConcepts: [area, 'role connection', 'public product example', 'trade-offs'],
      exampleQuestions: [
        `How could a ${targetRole} contribute to work related to ${area} at ${company.name}?`,
        `Which public ${company.name} product or service in ${area} interests you, and why?`,
      ],
      practiceActivity: `Read one public ${company.name} page about ${area} and prepare a 60-second, evidence-based summary.`,
      source: QUESTION_SOURCE.companyContext,
      companyContext: area,
    })
  );
  if (companyTopics.length) {
    groups.push({ category: 'Company Technology Context', topics: companyTopics });
  }

  const jobSkills = [
    ...(personalization.jobMatch?.requiredSkills || []).map((name) => ({ name, importance: 'High' })),
    ...(personalization.jobMatch?.preferredSkills || []).map((name) => ({ name, importance: 'Medium' })),
  ];
  const jobTopics = [];
  for (const entry of jobSkills) {
    if (jobTopics.length >= 6) break;
    if (covered.has(normalize(entry.name))) continue;
    covered.add(normalize(entry.name));
    jobTopics.push(
      makeTopic({
        id: `job-match-${slug(entry.name)}`,
        name: entry.name,
        category: 'Saved Job Requirements',
        importance: entry.importance,
        explanation: `${entry.name} appears in the saved job description you selected. Prepare the fundamentals and a concrete example from your own work; this module does not assume you already know it.`,
        keyConcepts: [entry.name, 'practical example', 'trade-off', 'project evidence'],
        exampleQuestions: [
          `Explain how you have used ${entry.name} and one trade-off you made.`,
          `How would you apply ${entry.name} in a ${targetRole} role?`,
        ],
        practiceActivity: `Write a short explanation of ${entry.name}, then connect it to a project you can defend.`,
        source: QUESTION_SOURCE.jobMatch,
      })
    );
  }
  if (jobTopics.length) groups.push({ category: 'Saved Job Requirements', topics: jobTopics });

  const gapTopics = [];
  for (const entry of [
    ...(personalization.skillGap?.missingSkills || []).map((name) => ({ name, importance: 'High', status: 'Missing' })),
    ...(personalization.skillGap?.developingSkills || []).map((name) => ({ name, importance: 'Medium', status: 'Developing' })),
  ]) {
    if (gapTopics.length >= 6) break;
    if (covered.has(normalize(entry.name))) continue;
    covered.add(normalize(entry.name));
    gapTopics.push(
      makeTopic({
        id: `skill-gap-${slug(entry.name)}`,
        name: entry.name,
        category: 'Skill Gap Priorities',
        importance: entry.importance,
        explanation: `Your Skill Gap analysis marked ${entry.name} as ${entry.status.toLowerCase()} for the selected target role. Use this as a preparation priority; it is not a claim that you cannot learn it.`,
        keyConcepts: [entry.name, 'fundamentals', 'practice', 'evidence', 'reflection'],
        exampleQuestions: [
          `How would you build practical evidence for ${entry.name}?`,
          `What do you already understand about ${entry.name}, and what is your next learning step?`,
        ],
        practiceActivity: `Complete one small exercise using ${entry.name} and write down what you can now explain.`,
        source: QUESTION_SOURCE.skillGap,
      })
    );
  }
  if (gapTopics.length) groups.push({ category: 'Skill Gap Priorities', topics: gapTopics });

  return groups;
};

const buildQuestionBank = ({ company, roleDefinition, targetRole, topicGroups, personalization }) => {
  const questions = [];
  const add = (question, meta = {}) => {
    const text = clean(question, 600);
    if (!text) return;
    if (questions.some((entry) => normalize(entry.question) === normalize(text))) return;
    questions.push({
      id: `q-${questions.length + 1}-${slug(text).slice(0, 48)}`,
      question: text,
      category: meta.category || 'Technical',
      interviewType: meta.interviewType || 'technical',
      difficulty: meta.difficulty || 'Intermediate',
      evaluates: meta.evaluates || 'Relevant knowledge, reasoning and communication',
      expectedConcepts: unique(meta.expectedConcepts || []).slice(0, 10),
      hint: meta.hint || '',
      source: meta.source || QUESTION_SOURCE.general,
    });
  };

  for (const groupEntry of topicGroups) {
    for (const entry of groupEntry.topics || []) {
      for (const question of entry.exampleQuestions || []) {
        add(question, {
          category: groupEntry.category,
          interviewType: 'technical',
          difficulty:
            entry.importance === 'High' ? 'Intermediate' : entry.importance === 'Low' ? 'Beginner' : 'Intermediate',
          evaluates: 'Technical depth, conceptual understanding and communication',
          expectedConcepts: entry.keyConcepts,
          hint: 'Define the concept, explain how it works, give an example and mention one trade-off.',
          source: entry.source,
        });
      }
    }
  }

  const areas = (company.technologyAreas || []).slice(0, 3);
  add(
    `Why are you interested in ${company.name}, and which of its publicly listed products or technology areas would you like to work with?`,
    {
      category: 'Company & Role',
      interviewType: 'hr',
      difficulty: 'Beginner',
      evaluates: 'Company research, motivation and role fit',
      expectedConcepts: [
        company.name,
        'products or services',
        'technology areas',
        'role connection',
        'specific motivation',
      ],
      hint: 'Name a real public product or area and connect it to your skills. Do not invent inside knowledge.',
      source: QUESTION_SOURCE.companyContext,
    }
  );
  if (areas.length) {
    add(
      `How could your ${targetRole} skills contribute to ${company.name}'s public work in ${areas[0]}?`,
      {
        category: 'Company & Role',
        interviewType: 'hr',
        difficulty: 'Intermediate',
        evaluates: 'Role connection, company research and communication',
        expectedConcepts: [targetRole, areas[0], 'relevant skills', 'example', 'impact'],
        hint: 'Use a real skill and a concrete example. Keep the company claim limited to public information.',
        source: QUESTION_SOURCE.companyContext,
      }
    );
  }
  add(
    `What do you know about ${company.name}'s products or services, and which one would you like to learn more about?`,
    {
      category: 'Company & Role',
      interviewType: 'hr',
      difficulty: 'Beginner',
      evaluates: 'Company research and curiosity',
      expectedConcepts: ['product or service', 'public information', 'role connection', 'curiosity', 'specific example'],
      hint: 'Use the public product list on the company profile page.',
      source: QUESTION_SOURCE.companyContext,
    }
  );

  const snippets = personalization.resume?.projectSnippets || [];
  if (snippets.length) {
    for (const snippet of snippets.slice(0, 3)) {
      add(
        `Your resume mentions: "${snippet}". Walk me through the problem, your specific role, the architecture and the result.`,
        {
          category: 'Project',
          interviewType: 'project',
          difficulty: 'Intermediate',
          evaluates: 'Ownership, architecture reasoning, testing and impact',
          expectedConcepts: [
            'problem',
            'your role',
            'architecture',
            'technologies',
            'challenge',
            'testing',
            'result',
          ],
          hint: 'Use only what you actually did. State your contribution clearly and do not invent metrics.',
          source: QUESTION_SOURCE.project,
        }
      );
      add(
        `What was the hardest technical decision in the project described as "${snippet}", and what trade-off did you make?`,
        {
          category: 'Project',
          interviewType: 'project',
          difficulty: 'Advanced',
          evaluates: 'Trade-off reasoning and technical ownership',
          expectedConcepts: ['decision', 'alternatives', 'trade-off', 'reason', 'result', 'reflection'],
          hint: 'Explain the alternatives you considered and why you chose one.',
          source: QUESTION_SOURCE.project,
        }
      );
    }
  } else {
    add(
      'Walk me through your strongest project: the problem, your role, the architecture, the hardest challenge and the result.',
      {
        category: 'Project',
        interviewType: 'project',
        difficulty: 'Beginner',
        evaluates: 'Project ownership and communication',
        expectedConcepts: ['problem', 'your role', 'architecture', 'challenge', 'testing', 'result'],
        hint: 'Use a project you can defend in detail. Do not invent work or metrics.',
        source: QUESTION_SOURCE.project,
      }
    );
    add(
      'How do you test a project before calling it complete, and what would you improve if you had more time?',
      {
        category: 'Project',
        interviewType: 'project',
        difficulty: 'Intermediate',
        evaluates: 'Testing discipline and reflection',
        expectedConcepts: ['test cases', 'edge cases', 'verification', 'limitations', 'improvement'],
        hint: 'Mention real tests and one honest limitation.',
        source: QUESTION_SOURCE.project,
      }
    );
  }

  for (const skill of (personalization.jobMatch?.requiredSkills || []).slice(0, 4)) {
    add(`The saved job description lists ${skill}. Describe a project where you used it and one trade-off you made.`, {
      category: 'Job Requirements',
      interviewType: 'technical',
      difficulty: 'Intermediate',
      evaluates: 'Applied knowledge and honest evidence',
      expectedConcepts: [skill, 'project context', 'your role', 'trade-off', 'result'],
      hint: 'If you have not used it, say so honestly and explain how you would learn it.',
      source: QUESTION_SOURCE.jobMatch,
    });
  }

  for (const skill of (personalization.skillGap?.missingSkills || []).slice(0, 3)) {
    add(`How would you build practical evidence for ${skill} before an interview?`, {
      category: 'Skill Gap Priority',
      interviewType: 'technical',
      difficulty: 'Beginner',
      evaluates: 'Learning plan and self-awareness',
      expectedConcepts: [skill, 'fundamentals', 'practice exercise', 'evidence', 'reflection'],
      hint: 'Name a small exercise you can complete and the evidence it would produce.',
      source: QUESTION_SOURCE.skillGap,
    });
  }

  for (const entry of GENERIC_HR_QUESTIONS) {
    add(entry.question, {
      category: 'HR',
      interviewType: 'hr',
      difficulty: entry.difficulty,
      evaluates: 'Motivation, communication and role fit',
      expectedConcepts: entry.expectedConcepts,
      hint: 'Be specific and honest. Connect your answer to this role and company.',
      source: QUESTION_SOURCE.general,
    });
  }

  for (const entry of GENERIC_BEHAVIORAL_QUESTIONS) {
    add(entry.question, {
      category: 'Behavioural',
      interviewType: 'behavioral',
      difficulty: entry.difficulty,
      evaluates: 'Past behaviour, self-awareness and teamwork',
      expectedConcepts: entry.expectedConcepts,
      hint: 'Use STAR: Situation, Task, Action, Result.',
      source: QUESTION_SOURCE.general,
    });
  }

  return questions;
};

const buildRounds = ({ roleDefinition, topicGroups, questionBank }) => {
  const allTopics = topicGroups.flatMap((groupEntry) => groupEntry.topics || []);
  return (roleDefinition.roundIds || []).map((roundId) => {
    const template = ROUND_TEMPLATES[roundId] || {
      title: roundId,
      purpose: 'General preparation round.',
      skillsEvaluated: [],
      preparationTips: [],
    };
    const relevantQuestions = questionBank
      .filter((question) => {
        if (roundId === 'hr') return question.interviewType === 'hr';
        if (roundId === 'behavioral') return question.interviewType === 'behavioral';
        if (roundId === 'project') return question.interviewType === 'project';
        return ['technical', 'coding'].includes(question.interviewType);
      })
      .slice(0, 4)
      .map((question) => question.question);
    return {
      id: roundId,
      title: template.title,
      purpose: template.purpose,
      topics: allTopics.map((entry) => entry.name).slice(0, 12),
      skillsEvaluated: template.skillsEvaluated,
      exampleQuestions: relevantQuestions,
      preparationTips: template.preparationTips,
      source: 'general-preparation-guidance',
    };
  });
};

const buildCounts = (topicGroups, interviewRounds, progress = []) => {
  const topics = topicGroups.flatMap((groupEntry) => groupEntry.topics || []);
  const progressMap = new Map(progress.map((entry) => [entry.itemId, entry]));
  const completedTopics = topics.filter(
    (entry) => progressMap.get(entry.id)?.status === PREPARATION_STATUS.completed
  ).length;
  const inProgressTopics = topics.filter(
    (entry) => progressMap.get(entry.id)?.status === PREPARATION_STATUS.inProgress
  ).length;
  const completedRounds = interviewRounds.filter(
    (entry) => progressMap.get(entry.id)?.status === PREPARATION_STATUS.completed
  ).length;
  return {
    totalTopics: topics.length,
    completedTopics,
    inProgressTopics,
    notStartedTopics: Math.max(0, topics.length - completedTopics - inProgressTopics),
    topicCompletionPercent: topics.length ? Math.round((completedTopics / topics.length) * 100) : 0,
    totalRounds: interviewRounds.length,
    completedRounds,
  };
};

export const buildPreparation = ({
  company,
  roleId = '',
  targetRole = '',
  resume = null,
  jobMatch = null,
  skillGapAnalysis = null,
}) => {
  const companyValue = plain(company) || {};
  const roleDefinition =
    findRoleDefinition(roleId) ||
    findRoleDefinition(targetRole) ||
    findRoleDefinition(companyValue.roles?.[0]?.roleId) ||
    createCustomRole(targetRole || roleId || 'Target Role');
  const resolvedRole = targetRole || roleDefinition.title;
  const personalization = buildPersonalization({ resume, jobMatch, skillGapAnalysis });
  const topicGroups = buildTopicGroups({
    company: companyValue,
    roleDefinition,
    targetRole: resolvedRole,
    personalization,
  });
  const questionBank = buildQuestionBank({
    company: companyValue,
    roleDefinition,
    targetRole: resolvedRole,
    topicGroups,
    personalization,
  });
  const interviewRounds = buildRounds({ roleDefinition, topicGroups, questionBank });
  const counts = buildCounts(topicGroups, interviewRounds, []);
  const hasJobMatch = Boolean(personalization.jobMatch);
  const hasSkillGap = Boolean(personalization.skillGap);
  const requirementsSource = hasJobMatch && hasSkillGap ? 'mixed' : hasJobMatch ? 'job-match' : hasSkillGap ? 'skill-gap' : 'company-role';

  const inputHash = hashJson({
    companyId: String(companyValue._id || companyValue.id || ''),
    companySlug: companyValue.slug || '',
    roleId: roleDefinition.id,
    targetRole: resolvedRole,
    resumeContentHash: personalization.resume?.contentHash || '',
    resumeId: personalization.resume?.id || '',
    jobMatchId: personalization.jobMatch?.id || '',
    skillGapId: personalization.skillGap?.id || '',
    algorithmVersion: COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
  });

  return {
    company: companyValue._id || companyValue.id || null,
    companySnapshot: {
      id: String(companyValue._id || companyValue.id || ''),
      name: companyValue.name || '',
      slug: companyValue.slug || '',
      industry: companyValue.industry || '',
      website: companyValue.website || '',
      headquarters: companyValue.headquarters || '',
      description: companyValue.description || '',
      productsAndServices: companyValue.productsAndServices || [],
      technologyAreas: companyValue.technologyAreas || [],
      verificationStatus: companyValue.verificationStatus || 'public-overview',
      sources: companyValue.sources || [],
      officialCareersUrl: companyValue.officialCareersUrl || '',
    },
    roleId: roleDefinition.id,
    targetRole: resolvedRole,
    roleSummary: roleDefinition.summary,
    resume: resume?._id || null,
    resumeSnapshot: personalization.resume || {},
    jobMatch: jobMatch?._id || null,
    jobSnapshot: personalization.jobMatch || {},
    skillGapAnalysis: skillGapAnalysis?._id || null,
    skillGapSnapshot: personalization.skillGap || {},
    requirementsSource,
    inputHash,
    engine: COMPANY_INTELLIGENCE_ENGINE,
    version: COMPANY_INTELLIGENCE_ENGINE_VERSION,
    configVersion: COMPANY_INTELLIGENCE_CONFIG_VERSION,
    algorithmVersion: COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
    aiGenerated: false,
    topicGroups,
    interviewRounds,
    questionBank,
    personalization,
    preparationProgress: [],
    counts,
    limitationNote: LIMITATION_NOTE,
  };
};

const progressMapFor = (preparation) =>
  new Map(
    (preparation.preparationProgress || []).map((entry) => [
      entry.itemId,
      {
        status: entry.status || PREPARATION_STATUS.notStarted,
        notes: entry.notes || '',
        updatedAt: entry.updatedAt || null,
      },
    ])
  );

export const mergePreparationProgress = (preparation) => {
  const value = plain(preparation) || {};
  const progressMap = progressMapFor(value);
  const topicGroups = (value.topicGroups || []).map((groupEntry) => ({
    ...groupEntry,
    topics: (groupEntry.topics || []).map((entry) => ({
      ...entry,
      status: progressMap.get(entry.id)?.status || PREPARATION_STATUS.notStarted,
      notes: progressMap.get(entry.id)?.notes || '',
      updatedAt: progressMap.get(entry.id)?.updatedAt || null,
    })),
  }));
  const interviewRounds = (value.interviewRounds || []).map((entry) => ({
    ...entry,
    status: progressMap.get(entry.id)?.status || PREPARATION_STATUS.notStarted,
    notes: progressMap.get(entry.id)?.notes || '',
    updatedAt: progressMap.get(entry.id)?.updatedAt || null,
  }));
  const counts = buildCounts(topicGroups, interviewRounds, value.preparationProgress || []);
  return { ...value, topicGroups, interviewRounds, counts };
};

export const toPreparationResponse = (preparation, { companyQuestions = [] } = {}) => {
  const merged = mergePreparationProgress(preparation);
  return {
    id: String(merged._id || merged.id || ''),
    companyId: String(merged.company || merged.companySnapshot?.id || ''),
    company: merged.companySnapshot || {},
    roleId: merged.roleId,
    targetRole: merged.targetRole,
    roleSummary: merged.roleSummary,
    resumeId: merged.resume ? String(merged.resume) : '',
    resumeSnapshot: merged.resumeSnapshot || {},
    jobMatchId: merged.jobMatch ? String(merged.jobMatch) : '',
    jobSnapshot: merged.jobSnapshot || {},
    skillGapAnalysisId: merged.skillGapAnalysis ? String(merged.skillGapAnalysis) : '',
    skillGapSnapshot: merged.skillGapSnapshot || {},
    requirementsSource: merged.requirementsSource,
    engine: merged.engine,
    version: merged.version,
    algorithmVersion: merged.algorithmVersion,
    aiGenerated: Boolean(merged.aiGenerated),
    topicGroups: merged.topicGroups,
    interviewRounds: merged.interviewRounds,
    questionBank: mergeCompanyQuestions(merged.questionBank || [], companyQuestions),
    personalization: merged.personalization || {},
    progress: (merged.preparationProgress || []).map((entry) => ({
      itemId: entry.itemId,
      itemType: entry.itemType,
      status: entry.status,
      notes: entry.notes,
      updatedAt: entry.updatedAt,
    })),
    counts: merged.counts,
    limitationNote: merged.limitationNote,
    createdAt: merged.createdAt,
    updatedAt: merged.updatedAt,
  };
};

export const toPreparationSummary = (preparation) => {
  const merged = mergePreparationProgress(preparation);
  return {
    id: String(merged._id || merged.id || ''),
    companyId: String(merged.company || merged.companySnapshot?.id || ''),
    companyName: merged.companySnapshot?.name || '',
    companySlug: merged.companySnapshot?.slug || '',
    roleId: merged.roleId,
    targetRole: merged.targetRole,
    requirementsSource: merged.requirementsSource,
    engine: merged.engine,
    aiGenerated: Boolean(merged.aiGenerated),
    counts: merged.counts,
    resumeFileName: merged.resumeSnapshot?.fileName || '',
    jobTitle: merged.jobSnapshot?.jobTitle || '',
    createdAt: merged.createdAt,
    updatedAt: merged.updatedAt,
  };
};

export const findTopicOrRound = (preparation, itemId, itemType = '') => {
  const value = plain(preparation) || {};
  const topics = (value.topicGroups || []).flatMap((groupEntry) =>
    (groupEntry.topics || []).map((entry) => ({ ...entry, itemType: 'topic' }))
  );
  const rounds = (value.interviewRounds || []).map((entry) => ({ ...entry, itemType: 'round' }));
  const all = [...topics, ...rounds];
  return all.find((entry) => entry.id === itemId && (!itemType || entry.itemType === itemType)) || null;
};

const isCodingQuestion = (question) => {
  const text = `${question.category} ${question.question}`.toLowerCase();
  return /programming|coding|data structure|algorithm|complexity|array|string|linked list|tree|graph|big-o|sql query|code/.test(text);
};

const difficultyRank = { Beginner: 0, Intermediate: 1, Advanced: 2 };

export const pickMockQuestions = ({ preparation, interviewType = 'technical', difficulty = 'Intermediate', count = 5, rotation = 0 }) => {
  const value = mergePreparationProgress(preparation);
  const bank = value.questionBank || [];
  const type = String(interviewType || 'technical').toLowerCase();

  const sortByDifficulty = (questions) => {
    const exact = questions.filter((question) => question.difficulty === difficulty);
    const nearby = questions
      .filter((question) => question.difficulty !== difficulty)
      .sort(
        (a, b) =>
          Math.abs((difficultyRank[a.difficulty] ?? 1) - (difficultyRank[difficulty] ?? 1)) -
          Math.abs((difficultyRank[b.difficulty] ?? 1) - (difficultyRank[difficulty] ?? 1))
      );
    return [...exact, ...nearby];
  };

  let pool = bank;
  if (type === 'technical') {
    pool = bank.filter((question) => question.interviewType === 'technical');
  } else if (type === 'coding') {
    pool = bank.filter(
      (question) =>
        question.interviewType === 'coding' ||
        (question.interviewType === 'technical' && isCodingQuestion(question))
    );
  } else if (type === 'project') {
    pool = bank.filter((question) => question.interviewType === 'project');
  } else if (type === 'hr') {
    pool = bank.filter((question) => question.interviewType === 'hr');
  } else if (type === 'behavioral') {
    pool = bank.filter((question) => question.interviewType === 'behavioral');
  } else if (type === 'mixed') {
    // Round-robin across interview types so a mixed mock interview is genuinely
    // varied instead of being dominated by the largest question category.
    const groups = ['technical', 'project', 'behavioral', 'hr'].map((interviewTypeKey) =>
      sortByDifficulty(bank.filter((question) => question.interviewType === interviewTypeKey))
    );
    const mixed = [];
    let cursor = 0;
    while (groups.some((group) => group.length) && mixed.length < bank.length) {
      const group = groups[cursor % groups.length];
      if (group.length) mixed.push(group.shift());
      cursor += 1;
    }
    pool = mixed;
  }
  if (!pool.length) pool = bank;
  if (!pool.length) return [];

  const ordered = sortByDifficulty(pool);
  const start = ordered.length ? ((Number(rotation) || 0) % ordered.length + ordered.length) % ordered.length : 0;
  const rotated = [...ordered.slice(start), ...ordered.slice(0, start)];
  const requested = Math.max(
    COMPANY_INTELLIGENCE_LIMITS.minQuestionsPerInterview,
    Math.min(COMPANY_INTELLIGENCE_LIMITS.maxQuestionsPerInterview, Number(count) || 5)
  );
  return rotated.slice(0, Math.min(requested, rotated.length));
};

export const toPublicQuestion = (question, { revealExpected = false } = {}) => ({
  id: question.id,
  question: question.question,
  category: question.category,
  interviewType: question.interviewType,
  difficulty: question.difficulty,
  evaluates: question.evaluates,
  hint: question.hint,
  source: question.source,
  ...(revealExpected ? { expectedConcepts: question.expectedConcepts || [] } : {}),
});

export const toMockInterviewResponse = (interview, { includeReport = false } = {}) => {
  const value = plain(interview) || {};
  const answers = value.submittedAnswers || [];
  const answerMap = new Map(answers.map((entry) => [entry.questionId, entry]));
  return {
    id: String(value._id || value.id || ''),
    preparationId: value.preparation ? String(value.preparation) : '',
    company: value.companySnapshot || {},
    roleId: value.roleId || '',
    targetRole: value.targetRole || '',
    interviewType: value.interviewType,
    difficulty: value.difficulty,
    questionCount: value.questionCount || 0,
    status: value.status,
    currentQuestionIndex: value.currentQuestionIndex || 0,
    overallScore: value.overallScore,
    evaluationEngine: value.evaluationEngine,
    algorithmVersion: value.algorithmVersion,
    aiGenerated: Boolean(value.aiGenerated),
    startedAt: value.startedAt,
    completedAt: value.completedAt,
    limitationNote: value.limitationNote,
    questions: (value.questions || []).map((question) => {
      const answer = answerMap.get(question.id);
      const completed = value.status === 'completed';
      const reveal = completed || Boolean(answer);
      const publicQuestion = toPublicQuestion(question, { revealExpected: reveal });
      return {
        ...publicQuestion,
        answered: Boolean(answer),
        answer: answer?.answer || '',
        evaluation: answer?.evaluation || null,
      };
    }),
    ...(includeReport || value.status === 'completed' ? { performanceReport: value.performanceReport || {} } : {}),
  };
};

export const preparationAlgorithmVersion = COMPANY_INTELLIGENCE_ALGORITHM_VERSION;
