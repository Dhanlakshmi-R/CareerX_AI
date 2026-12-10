import Company from '../models/Company.js';
import {
  COMPANY_SEED,
  ROUND_TEMPLATES,
  findRoleDefinition,
  roleOptions,
} from '../data/companyInterviewCatalog.js';
import {
  COMPANY_INTELLIGENCE_LIMITS,
  LIMITATION_NOTE,
} from '../config/companyIntelligence.js';

const clean = (value, max = 200) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const hasText = (value) => String(value || '').trim().length > 0;
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export const slugify = (value) =>
  clean(value, 160)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'company';

const listFrom = (value, max = COMPANY_INTELLIGENCE_LIMITS.maxCompanyListItems) => {
  const raw = Array.isArray(value) ? value : String(value || '').split(/[\n,;|]+/);
  return [...new Set(raw.map((item) => clean(item, COMPANY_INTELLIGENCE_LIMITS.maxCompanyListItemChars)).filter(Boolean))].slice(0, max);
};

const isUrl = (value) => !value || /^https?:\/\/[^\s]+$/i.test(value);

let seedPromise = null;

/**
 * Seeds the curated company directory once per process. Public overview data is
 * updated in place so the directory stays consistent after a database reset.
 */
export const ensureCompanySeed = async () => {
  if (!seedPromise) {
    seedPromise = (async () => {
      for (const entry of COMPANY_SEED) {
        const payload = {
          ...entry,
          createdBy: null,
          verificationStatus: 'public-overview',
        };
        const existing = await Company.findOne({ name: entry.name }).select('_id').lean();
        if (existing) {
          await Company.updateOne({ _id: existing._id }, { $set: payload });
        } else {
          await Company.updateOne(
            { slug: entry.slug, createdBy: null },
            { $set: payload },
            { upsert: true }
          );
        }
      }
      return true;
    })().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
};

export const resetCompanySeedCache = () => {
  seedPromise = null;
};

export const companyAccessFilter = (userId) => ({
  $or: [{ createdBy: null }, { createdBy: userId }],
});

const roleTitle = (roleId, fallback = '') =>
  findRoleDefinition(roleId)?.title || clean(fallback, 120) || roleId;

const enrichRoles = (roles = []) =>
  roles.map((entry) => {
    const definition = findRoleDefinition(entry.roleId || entry.title);
    return {
      roleId: entry.roleId || definition?.id || slugify(entry.title || 'role'),
      title: entry.title || definition?.title || roleTitle(entry.roleId),
      focus: entry.focus || '',
      summary: definition?.summary || '',
    };
  });

export const toCompanySummary = (company) => ({
  id: String(company._id || company.id),
  name: company.name,
  slug: company.slug,
  industry: company.industry || '',
  website: company.website || '',
  headquarters: company.headquarters || '',
  description: company.description || '',
  technologyAreas: company.technologyAreas || [],
  roles: enrichRoles(company.roles || []),
  verificationStatus: company.verificationStatus || 'user-provided',
  sourceCount: (company.sources || []).length,
  isUserProvided: company.verificationStatus === 'user-provided',
  createdAt: company.createdAt || null,
  updatedAt: company.updatedAt || null,
});

const collectSkills = (roles, importanceValues) => {
  const set = new Set();
  for (const entry of roles) {
    const definition = findRoleDefinition(entry.roleId || entry.title);
    for (const group of definition?.topicGroups || []) {
      for (const topic of group.topics || []) {
        if (importanceValues.includes(topic.importance)) set.add(topic.name);
      }
    }
  }
  return [...set];
};

const LANGUAGE_NAMES = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'C',
  'SQL',
  'HTML',
  'CSS',
  'Bash',
  'Go',
  'Rust',
];

const buildHiringInformation = (company) => {
  const roles = enrichRoles(company.roles || []);
  const highSkills = collectSkills(roles, ['High']);
  const mediumSkills = collectSkills(roles, ['Medium', 'Low']).filter((skill) => !highSkills.includes(skill));
  const requiredSkills = highSkills.slice(0, 16);
  const preferredSkills = mediumSkills.slice(0, 12);
  const allSkills = [...new Set([...requiredSkills, ...preferredSkills])];
  const programmingLanguages = allSkills.filter((skill) =>
    LANGUAGE_NAMES.some((language) => skill.toLowerCase().includes(language.toLowerCase()))
  );
  const toolsAndFrameworks = allSkills.filter((skill) => !programmingLanguages.includes(skill));

  return {
    commonRoles: roles.map((entry) => ({ roleId: entry.roleId, title: entry.title, focus: entry.focus })),
    entryLevelNote:
      'Entry-level opportunities vary by region, team and hiring cycle. This module does not claim current openings; check the official careers page for live roles and eligibility.',
    requiredSkills,
    preferredSkills,
    programmingLanguages,
    toolsAndFrameworks,
    preferredQualificationsNote:
      'Qualification expectations are role- and location-specific. Use the official job description as the source of truth; this module does not invent degree or experience requirements.',
    officialCareersUrl: company.officialCareersUrl || company.website || '',
    sourceNote: 'Skills are a general role baseline, not a claim about current company requirements.',
  };
};

const buildInterviewInformation = (company, roleId) => {
  const definition = findRoleDefinition(roleId) || findRoleDefinition(company.roles?.[0]?.roleId) || null;
  const rounds = (definition?.roundIds || []).map((roundId) => {
    const template = ROUND_TEMPLATES[roundId];
    return {
      id: roundId,
      title: template?.title || roundId,
      purpose: template?.purpose || '',
      skillsEvaluated: template?.skillsEvaluated || [],
      preparationTips: template?.preparationTips || [],
    };
  });
  const topics = (definition?.topicGroups || []).flatMap((group) => group.topics || []);
  const technicalTopics = topics.map((entry) => entry.name).slice(0, 14);
  const practiceQuestions = topics
    .flatMap((entry) => entry.exampleQuestions || [])
    .slice(0, 8)
    .map((entry) => entry.question);

  return {
    rounds,
    technicalTopics,
    codingExpectations:
      'Expect to explain your approach, complexity and edge cases for role-relevant problems. This is general guidance, not a confirmed company format.',
    hrPreparation: [
      'Prepare a concise introduction and a specific reason for this company and role.',
      'Research the public products and technology areas shown on this page.',
      'Prepare one thoughtful question about the team or learning expectations.',
    ],
    behavioralPreparation: [
      'Prepare STAR examples for teamwork, conflict, deadlines, feedback and learning.',
      'Use examples where your own action made a difference.',
      'Be honest about the result, including what you would change.',
    ],
    roleSpecificGuidance: definition
      ? `${definition.summary} Focus first on ${technicalTopics.slice(0, 4).join(', ')}.`
      : 'Select a role to see role-specific preparation topics.',
    practiceQuestions,
    sourceNote:
      'Rounds and topics are common preparation categories and general guidance. They are not a confirmed company interview process or actual interview questions.',
  };
};

const buildPreparationInsights = (company, roleId) => {
  const definition = findRoleDefinition(roleId) || findRoleDefinition(company.roles?.[0]?.roleId) || null;
  const topics = (definition?.topicGroups || []).flatMap((group) => group.topics || []);
  const importantConcepts = [...new Set(topics.flatMap((entry) => entry.keyConcepts || []))].slice(0, 16);
  const practiceQuestions = topics
    .flatMap((entry) => entry.exampleQuestions || [])
    .slice(0, 8)
    .map((entry) => ({
      question: entry.question,
      difficulty: entry.difficulty,
    }));
  const companyAreas = (company.technologyAreas || []).slice(0, 3);
  const strategy = [
    'Start with the role fundamentals, then add company context from public products and technology areas.',
    'Practise explaining each topic with a definition, a practical example and one trade-off.',
    'Use the mock interview to get answer-specific feedback, then revisit weak topics.',
    companyAreas.length
      ? `Prepare a short, honest answer about how your role connects to ${companyAreas.join(', ')}.`
      : 'Prepare a short, honest answer about why this company and role interest you.',
  ];

  return {
    importantConcepts,
    practiceQuestions,
    strategy,
    sourceNote:
      'Practice questions are generated from the role baseline for preparation. They are not actual questions asked by this company.',
  };
};

export const toCompanyDetail = (company, { roleId = '' } = {}) => {
  const summary = toCompanySummary(company);
  const selectedRoleId =
    (roleId && (findRoleDefinition(roleId)?.id || roleId)) ||
    company.roles?.[0]?.roleId ||
    'software-engineer';
  return {
    ...summary,
    overview: company.overview || company.description || '',
    productsAndServices: company.productsAndServices || [],
    officialCareersUrl: company.officialCareersUrl || '',
    sources: company.sources || [],
    hiringInformation: buildHiringInformation(company),
    interviewInformation: buildInterviewInformation(company, selectedRoleId),
    preparationInsights: buildPreparationInsights(company, selectedRoleId),
    selectedRoleId,
    limitationNote: LIMITATION_NOTE,
    roleOptions: roleOptions(),
  };
};

export const listCompanies = async (userId, { search = '', industry = '', role = '' } = {}) => {
  await ensureCompanySeed();
  const term = clean(search, 120);
  const filter = { ...companyAccessFilter(userId) };
  if (industry && industry !== 'all') filter.industry = industry;
  if (role && role !== 'all') filter['roles.roleId'] = role;
  if (term) {
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [
      {
        $or: [
          { name: regex },
          { industry: regex },
          { description: regex },
          { overview: regex },
          { productsAndServices: regex },
          { technologyAreas: regex },
        ],
      },
    ];
  }
  const companies = await Company.find(filter).sort({ name: 1 }).lean();
  return companies.map(toCompanySummary);
};

export const listIndustries = async (userId) => {
  await ensureCompanySeed();
  const values = await Company.distinct('industry', companyAccessFilter(userId));
  return values.filter(Boolean).sort();
};

export const getCompanyByKey = async (userId, key) => {
  await ensureCompanySeed();
  const value = clean(key, 160);
  if (!value) return null;
  const filter = companyAccessFilter(userId);
  const query = value.match(/^[a-f0-9]{24}$/i)
    ? { ...filter, _id: value }
    : { ...filter, slug: value.toLowerCase() };
  return Company.findOne(query);
};

export const normalizeCompanyPayload = (body = {}) => {
  const source = isObject(body) ? body : {};
  const name = clean(source.name, COMPANY_INTELLIGENCE_LIMITS.maxCompanyNameChars);
  const website = clean(source.website, 300);
  const officialCareersUrl = clean(source.officialCareersUrl || source.careersUrl, 300);
  const roles = (Array.isArray(source.roles) ? source.roles : [])
    .map((entry) => {
      if (typeof entry === 'string') {
        const definition = findRoleDefinition(entry);
        return {
          roleId: definition?.id || slugify(entry),
          title: definition?.title || clean(entry, 120),
          focus: '',
        };
      }
      if (!isObject(entry)) return null;
      const definition = findRoleDefinition(entry.roleId || entry.title);
      return {
        roleId: definition?.id || clean(entry.roleId, 80) || slugify(entry.title || 'role'),
        title: definition?.title || clean(entry.title, 120) || roleTitle(entry.roleId),
        focus: clean(entry.focus, 160),
      };
    })
    .filter(Boolean)
    .slice(0, 12);

  return {
    name,
    industry: clean(source.industry, 120),
    website,
    headquarters: clean(source.headquarters, 200),
    description: clean(source.description, COMPANY_INTELLIGENCE_LIMITS.maxCompanyDescriptionChars),
    overview: clean(source.overview || source.description, COMPANY_INTELLIGENCE_LIMITS.maxCompanyDescriptionChars),
    productsAndServices: listFrom(source.productsAndServices || source.products),
    technologyAreas: listFrom(source.technologyAreas || source.technologies),
    roles,
    officialCareersUrl,
  };
};

export const validateCompanyPayload = (payload) => {
  if (!hasText(payload.name)) return 'Company name is required.';
  if (payload.name.length < 2) return 'Company name must be at least 2 characters.';
  if (payload.website && !isUrl(payload.website)) return 'Website must be a valid http(s) URL.';
  if (payload.officialCareersUrl && !isUrl(payload.officialCareersUrl)) {
    return 'Careers URL must be a valid http(s) URL.';
  }
  if (!payload.roles.length) return 'Select at least one role for this company.';
  return '';
};

export const createCompany = async (userId, payload) => {
  await ensureCompanySeed();
  const existing = await Company.findOne({ name: payload.name }).select('_id').lean();
  if (existing) return { error: 'A company with this name already exists.' };

  let slug = slugify(payload.name);
  let suffix = 2;
  while (await Company.exists({ slug })) {
    slug = `${slugify(payload.name)}-${suffix}`;
    suffix += 1;
  }

  const sources = [];
  if (payload.website) {
    sources.push({ label: `${payload.name} website`, url: payload.website, type: 'user-provided' });
  }
  if (payload.officialCareersUrl) {
    sources.push({ label: `${payload.name} careers page`, url: payload.officialCareersUrl, type: 'user-provided' });
  }

  const company = await Company.create({
    ...payload,
    slug,
    sources,
    verificationStatus: 'user-provided',
    createdBy: userId,
  });
  return { company };
};
