/**
 * Module 3 · Company Management tests.
 *
 * Covers admin company CRUD, structured hiring/skills/preparation fields,
 * individually managed interview questions, CSV import, pagination and the
 * student-facing visibility rules.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

const stamp = Date.now();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI_CI || `mongodb://127.0.0.1:27017/careerx_ai_test_company_management_${stamp}`;
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: InterviewQuestion } = await import('../models/InterviewQuestion.js');

const admin = {
  name: 'Company Management Admin',
  email: `company.management.admin.${stamp}@careerx.test`,
  password: 'adminpass123',
};
const student = {
  name: 'Company Management Student',
  email: `company.management.student.${stamp}@careerx.test`,
  password: 'password123',
};

const adminAgent = request.agent(app);
const studentAgent = request.agent(app);

const companyName = `Module Three Labs ${stamp}`;

const baseCompanyPayload = () => ({
  name: companyName,
  logo: { initials: 'M3', color: '#244B35' },
  industry: 'Software Testing',
  website: 'https://module-three.example.com',
  location: 'Bengaluru, India',
  description: 'A company created by the Module 3 test suite.',
  overview: 'Structured company overview used to verify the admin workspace.',
  productsAndServices: ['Test automation platform', 'Interview analytics'],
  technologyAreas: ['Quality Engineering', 'Web Platforms'],
  officialCareersUrl: 'https://module-three.example.com/careers',
  roles: [{ roleId: 'software-engineer', title: 'Software Engineer', focus: 'Backend services' }],
  hiringInformation: {
    eligibility: 'Final-year engineering students with strong programming fundamentals.',
    eligibleBranches: ['CSE', 'IT'],
    eligibleYears: ['2026', '2027'],
    hiringRounds: ['Online assessment', 'Technical interview', 'HR interview'],
    selectionProcess: 'Candidates complete an assessment, then two interview rounds.',
  },
  requiredSkills: {
    programmingLanguages: ['JavaScript', 'SQL'],
    technicalSkills: ['Data Structures', 'API Design'],
    coreSubjects: ['DBMS', 'Operating Systems'],
    toolsAndTechnologies: ['Git', 'Docker'],
  },
  preparationTopics: {
    importantConcepts: ['Time complexity', 'Transactions'],
    topicsToStudy: ['Arrays', 'Indexing'],
    interviewTips: ['Explain trade-offs clearly.', 'Ask clarifying questions.'],
    resources: [{ label: 'Official careers page', url: 'https://module-three.example.com/careers' }],
  },
});

let companyId;
let companySlug;
let firstQuestionId;
let secondQuestionId;

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  await User.create({ ...admin, role: 'admin', status: 'active' });

  const register = await studentAgent.post('/api/auth/register').send(student);
  assert.equal(register.status, 201, JSON.stringify(register.body));

  const adminLogin = await adminAgent
    .post('/api/auth/login')
    .send({ email: admin.email, password: admin.password });
  assert.equal(adminLogin.status, 200, JSON.stringify(adminLogin.body));

  const studentLogin = await studentAgent
    .post('/api/auth/login')
    .send({ email: student.email, password: student.password });
  assert.equal(studentLogin.status, 200, JSON.stringify(studentLogin.body));
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
});

describe('Admin company workspace', () => {
  it('blocks students from company management APIs', async () => {
    const list = await studentAgent.get('/api/admin/companies');
    assert.equal(list.status, 403, JSON.stringify(list.body));

    const create = await studentAgent.post('/api/admin/companies').send(baseCompanyPayload());
    assert.equal(create.status, 403, JSON.stringify(create.body));
  });

  it('creates a company with structured hiring, skills and preparation data', async () => {
    const res = await adminAgent.post('/api/admin/companies').send(baseCompanyPayload());
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.success, true);
    companyId = res.body.company.id;
    companySlug = res.body.company.slug;
    assert.ok(companyId);
    assert.equal(res.body.company.logo.initials, 'M3');
    assert.equal(res.body.company.location, 'Bengaluru, India');

    const detail = await adminAgent.get(`/api/admin/companies/${companyId}`);
    assert.equal(detail.status, 200, JSON.stringify(detail.body));
    const company = detail.body.company;
    assert.equal(company.name, companyName);
    assert.equal(company.hiringInformation.eligibility.includes('Final-year'), true);
    assert.deepEqual(company.hiringInformation.eligibleBranches, ['CSE', 'IT']);
    assert.deepEqual(company.hiringInformation.hiringRounds, [
      'Online assessment',
      'Technical interview',
      'HR interview',
    ]);
    assert.deepEqual(company.requiredSkills.programmingLanguages, ['JavaScript', 'SQL']);
    assert.deepEqual(company.requiredSkills.toolsAndTechnologies, ['Git', 'Docker']);
    assert.deepEqual(company.preparationTopics.importantConcepts, ['Time complexity', 'Transactions']);
    assert.equal(company.preparationTopics.resources[0].url, 'https://module-three.example.com/careers');
    assert.equal(company.questionCount, 0);
  });

  it('updates all company sections without clearing other fields', async () => {
    const payload = baseCompanyPayload();
    payload.industry = 'Developer Tools';
    payload.preparationTopics.interviewTips = ['Use concrete examples.'];
    payload.hiringInformation.selectionProcess = 'Assessment, two technical rounds and HR.';

    const res = await adminAgent.put(`/api/admin/companies/${companyId}`).send(payload);
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const detail = await adminAgent.get(`/api/admin/companies/${companyId}`);
    assert.equal(detail.status, 200, JSON.stringify(detail.body));
    assert.equal(detail.body.company.industry, 'Developer Tools');
    assert.deepEqual(detail.body.company.preparationTopics.interviewTips, ['Use concrete examples.']);
    assert.equal(
      detail.body.company.hiringInformation.selectionProcess,
      'Assessment, two technical rounds and HR.'
    );
    assert.deepEqual(detail.body.company.requiredSkills.coreSubjects, ['DBMS', 'Operating Systems']);
  });

  it('keeps structured sections when a compact edit sends only basic fields', async () => {
    const compact = {
      name: companyName,
      industry: 'Developer Tools',
      website: 'https://module-three.example.com',
      headquarters: 'Bengaluru, India',
      description: 'A company created by the Module 3 test suite.',
      productsAndServices: ['Test automation platform', 'Interview analytics'],
      technologyAreas: ['Quality Engineering', 'Web Platforms'],
      officialCareersUrl: 'https://module-three.example.com/careers',
      roles: [{ roleId: 'software-engineer', title: 'Software Engineer', focus: 'Backend services' }],
    };

    const res = await adminAgent.put(`/api/admin/companies/${companyId}`).send(compact);
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const detail = await adminAgent.get(`/api/admin/companies/${companyId}`);
    assert.equal(detail.status, 200, JSON.stringify(detail.body));
    const company = detail.body.company;
    assert.deepEqual(company.hiringInformation.eligibleBranches, ['CSE', 'IT']);
    assert.deepEqual(company.requiredSkills.programmingLanguages, ['JavaScript', 'SQL']);
    assert.deepEqual(company.preparationTopics.importantConcepts, ['Time complexity', 'Transactions']);
    assert.deepEqual(company.preparationTopics.interviewTips, ['Use concrete examples.']);
    assert.equal(company.logo.initials, 'M3');
    assert.equal(company.location, 'Bengaluru, India');
  });

  it('manages individual interview questions with filters and pagination', async () => {
    const first = await adminAgent.post(`/api/admin/companies/${companyId}/questions`).send({
      question: 'Explain how a database index improves query performance.',
      category: 'Technical',
      round: 'Technical interview',
      difficulty: 'Intermediate',
      answer: 'An index is a data structure that reduces the number of rows scanned.',
      expectedConcepts: ['index', 'query planner', 'trade-off'],
    });
    assert.equal(first.status, 201, JSON.stringify(first.body));
    firstQuestionId = first.body.question.id;

    const second = await adminAgent.post(`/api/admin/companies/${companyId}/questions`).send({
      question: 'Why do you want to join this company?',
      category: 'HR',
      round: 'HR interview',
      difficulty: 'Beginner',
      answer: 'Connect public company information with your own motivation.',
    });
    assert.equal(second.status, 201, JSON.stringify(second.body));
    secondQuestionId = second.body.question.id;

    const pageOne = await adminAgent
      .get(`/api/admin/companies/${companyId}/questions`)
      .query({ page: 1, limit: 1 });
    assert.equal(pageOne.status, 200, JSON.stringify(pageOne.body));
    assert.equal(pageOne.body.questions.length, 1);
    assert.equal(pageOne.body.pagination.total, 2);
    assert.equal(pageOne.body.pagination.totalPages, 2);

    const filtered = await adminAgent
      .get(`/api/admin/companies/${companyId}/questions`)
      .query({ category: 'HR', difficulty: 'Beginner' });
    assert.equal(filtered.status, 200, JSON.stringify(filtered.body));
    assert.equal(filtered.body.pagination.total, 1);
    assert.equal(filtered.body.questions[0].id, secondQuestionId);

    const updated = await adminAgent
      .put(`/api/admin/companies/${companyId}/questions/${firstQuestionId}`)
      .send({
        question: 'Explain how a database index improves read query performance.',
        category: 'Technical',
        round: 'Technical interview',
        difficulty: 'Advanced',
        answer: 'Indexes trade write cost for faster reads.',
        expectedConcepts: ['index', 'read cost', 'write cost'],
      });
    assert.equal(updated.status, 200, JSON.stringify(updated.body));
    assert.equal(updated.body.question.difficulty, 'Advanced');

    const search = await adminAgent
      .get(`/api/admin/companies/${companyId}/questions`)
      .query({ search: 'read query' });
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.equal(search.body.pagination.total, 1);

    const removed = await adminAgent.delete(
      `/api/admin/companies/${companyId}/questions/${secondQuestionId}`
    );
    assert.equal(removed.status, 200, JSON.stringify(removed.body));

    const afterDelete = await adminAgent.get(`/api/admin/companies/${companyId}/questions`);
    assert.equal(afterDelete.status, 200, JSON.stringify(afterDelete.body));
    assert.equal(afterDelete.body.pagination.total, 1);
  });

  it('bulk imports CSV questions and skips duplicates', async () => {
    const csv = [
      'question,category,round,difficulty,answer,expectedConcepts',
      '"What is a deadlock?","Technical","Technical interview","Intermediate","A deadlock is a circular wait.","deadlock|mutual exclusion"',
      '"How would you test a login API?","Coding","Coding round","Beginner","Cover valid, invalid and rate-limited cases.","test cases|edge cases"',
      '"","Technical","","Intermediate","",""',
    ].join('\n');

    const imported = await adminAgent
      .post(`/api/admin/companies/${companyId}/questions/import`)
      .send({ csv });
    assert.equal(imported.status, 201, JSON.stringify(imported.body));
    assert.equal(imported.body.imported, 2);
    assert.equal(imported.body.skipped, 0);
    assert.equal(imported.body.failed, 1);

    const duplicate = await adminAgent
      .post(`/api/admin/companies/${companyId}/questions/import`)
      .send({ csv });
    assert.equal(duplicate.status, 200, JSON.stringify(duplicate.body));
    assert.equal(duplicate.body.imported, 0);
    assert.equal(duplicate.body.skipped, 2);

    const list = await adminAgent
      .get(`/api/admin/companies/${companyId}/questions`)
      .query({ category: 'Coding' });
    assert.equal(list.status, 200, JSON.stringify(list.body));
    assert.equal(list.body.pagination.total, 1);
    assert.equal(list.body.questions[0].category, 'Coding');
  });
  it('deletes a company and removes its linked questions', async () => {
    const payload = { ...baseCompanyPayload(), name: `Module Three Delete ${stamp}` };
    const created = await adminAgent.post('/api/admin/companies').send(payload);
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const tempId = created.body.company.id;

    const question = await adminAgent.post(`/api/admin/companies/${tempId}/questions`).send({
      question: 'What is the purpose of this temporary company?',
      category: 'HR',
    });
    assert.equal(question.status, 201, JSON.stringify(question.body));

    const removed = await adminAgent.delete(`/api/admin/companies/${tempId}`);
    assert.equal(removed.status, 200, JSON.stringify(removed.body));

    const detail = await adminAgent.get(`/api/admin/companies/${tempId}`);
    assert.equal(detail.status, 404, JSON.stringify(detail.body));
    assert.equal(await InterviewQuestion.countDocuments({ company: tempId }), 0);
  });
});

describe('Student visibility and preparation integration', () => {
  it('shows the active company with curated preparation data to students', async () => {
    const search = await studentAgent.get('/api/companies/search').query({ q: companyName });
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.equal(search.body.companies.length, 1);
    assert.equal(search.body.companies[0].id, companyId);

    const profile = await studentAgent.get(`/api/companies/${companySlug}`);
    assert.equal(profile.status, 200, JSON.stringify(profile.body));
    const company = profile.body.company;
    assert.equal(company.hiringInformation.eligibility.includes('Final-year'), true);
    assert.deepEqual(company.hiringInformation.eligibleBranches, ['CSE', 'IT']);
    assert.deepEqual(company.requiredSkills.programmingLanguages, ['JavaScript', 'SQL']);
    assert.deepEqual(company.preparationTopics.interviewTips, ['Use concrete examples.']);

    const preparation = await studentAgent.post('/api/company-preparation').send({
      companySlug,
      roleId: 'software-engineer',
    });
    assert.equal(preparation.status, 201, JSON.stringify(preparation.body));
    const bank = preparation.body.preparation.questionBank;
    const curated = bank.find(
      (question) => question.question === 'Explain how a database index improves read query performance.'
    );
    assert.ok(curated, 'Expected the admin-managed question in the student question bank');
    assert.equal(curated.source, 'Company question bank');
    assert.ok(curated.answer);
  });

  it('hides deactivated companies from students', async () => {
    const deactivated = await adminAgent.patch(`/api/admin/companies/${companyId}/deactivate`);
    assert.equal(deactivated.status, 200, JSON.stringify(deactivated.body));
    assert.equal(deactivated.body.company.verificationStatus, 'inactive');

    const search = await studentAgent.get('/api/companies/search').query({ q: companyName });
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.equal(search.body.companies.length, 0);

    const profile = await studentAgent.get(`/api/companies/${companySlug}`);
    assert.equal(profile.status, 404, JSON.stringify(profile.body));

    const adminList = await adminAgent.get('/api/admin/companies');
    assert.equal(adminList.status, 200, JSON.stringify(adminList.body));
    const inactive = adminList.body.companies.find((entry) => entry.id === companyId);
    assert.ok(inactive);
    assert.equal(inactive.verificationStatus, 'inactive');
  });

  it('makes the company visible again after reactivation', async () => {
    const activated = await adminAgent.patch(`/api/admin/companies/${companyId}/deactivate`);
    assert.equal(activated.status, 200, JSON.stringify(activated.body));
    assert.notEqual(activated.body.company.verificationStatus, 'inactive');

    const search = await studentAgent.get('/api/companies/search').query({ q: companyName });
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.equal(search.body.companies.length, 1);
  });
});
