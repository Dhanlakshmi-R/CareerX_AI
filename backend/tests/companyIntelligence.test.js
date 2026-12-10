/**
 * Company Intelligence & Interview Preparation integration tests.
 * Uses the real Express app + isolated MongoDB. No AI provider or network calls.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

const stamp = Date.now();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI_CI || `mongodb://127.0.0.1:27017/careerx_ai_test_company_${stamp}`;
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: Company } = await import('../models/Company.js');
const { resetCompanySeedCache } = await import('../services/companyService.js');

const agentA = request.agent(app);
const agentB = request.agent(app);

const credentialsA = { name: 'Company A', email: `company.a.${stamp}@example.com`, password: 'password123' };
const credentialsB = { name: 'Company B', email: `company.b.${stamp}@example.com`, password: 'password123' };

let preparationA;
let preparationGoogle;
let completedInterviewId;
let strongInterviewId;
let weakInterviewId;

const conceptAnswer = (question, extra = '') => {
  const concepts = (question.expectedConcepts || []).join(', ');
  return [
    `The core idea is about ${concepts}.`,
    'First, I define the concept and explain how it works step by step.',
    'For example, in a project I built, I applied this idea to a real feature and checked the result with tests.',
    'The main trade-off is that the simpler approach is easier to maintain, while the alternative can be faster but adds complexity.',
    'Because of that, I choose the approach based on the actual requirement and explain the limitation honestly.',
    extra,
  ]
    .join(' ')
    .trim();
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();
  resetCompanySeedCache();

  assert.equal((await agentA.post('/api/auth/register').send(credentialsA)).status, 201);
  assert.equal((await agentB.post('/api/auth/register').send(credentialsB)).status, 201);
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
});

describe('Company directory', () => {
  it('lists seeded companies and supports search and industry filters', async () => {
    const list = await agentA.get('/api/companies');
    assert.equal(list.status, 200, JSON.stringify(list.body));
    assert.ok(list.body.companies.length >= 10);
    const names = list.body.companies.map((company) => company.name);
    assert.ok(names.includes('Microsoft'));
    assert.ok(names.includes('Google'));
    assert.ok(list.body.companies.every((company) => company.verificationStatus === 'public-overview'));

    const search = await agentA.get('/api/companies/search').query({ q: 'microsoft' });
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.equal(search.body.companies.length, 1);
    assert.equal(search.body.companies[0].slug, 'microsoft');

    const industries = await agentA.get('/api/companies/industries');
    assert.equal(industries.status, 200, JSON.stringify(industries.body));
    assert.ok(industries.body.industries.includes('Technology'));
  });

  it('returns a company profile with clearly separated information sections', async () => {
    const res = await agentA.get('/api/companies/microsoft').query({ roleId: 'software-engineer' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const company = res.body.company;
    assert.ok(company.overview);
    assert.ok(company.productsAndServices.length > 0);
    assert.ok(company.technologyAreas.length > 0);
    assert.ok(company.hiringInformation.commonRoles.length > 0);
    assert.ok(company.hiringInformation.requiredSkills.length > 0);
    assert.ok(company.interviewInformation.rounds.length > 0);
    assert.ok(company.interviewInformation.technicalTopics.length > 0);
    assert.ok(company.preparationInsights.practiceQuestions.length > 0);
    assert.ok(company.sources.every((source) => source.label && source.url));
    assert.match(company.limitationNote, /rule-based/i);
    assert.equal(company.selectedRoleId, 'software-engineer');
  });

  it('produces different role preparation for different roles', async () => {
    const engineering = await agentA.get('/api/companies/google').query({ roleId: 'software-engineer' });
    const analytics = await agentA.get('/api/companies/google').query({ roleId: 'data-analyst' });
    assert.equal(engineering.status, 200, JSON.stringify(engineering.body));
    assert.equal(analytics.status, 200, JSON.stringify(analytics.body));

    const engineeringTopics = engineering.body.company.interviewInformation.technicalTopics;
    const analyticsTopics = analytics.body.company.interviewInformation.technicalTopics;
    assert.notDeepEqual(engineeringTopics, analyticsTopics);
    assert.ok(analyticsTopics.some((topic) => /sql|window|dashboard|statistics/i.test(topic)));
  });

  it('lets a user add a private company and keeps it isolated', async () => {
    const name = `Isolated Labs ${stamp}`;
    const created = await agentB.post('/api/companies').send({
      name,
      industry: 'Software',
      description: 'A user-provided company for isolation testing.',
      roles: ['software-engineer'],
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(created.body.company.verificationStatus, 'user-provided');
    assert.equal(created.body.company.isUserProvided, true);

    const searchA = await agentA.get('/api/companies/search').query({ q: name });
    assert.equal(searchA.status, 200, JSON.stringify(searchA.body));
    assert.equal(searchA.body.companies.length, 0);

    const searchB = await agentB.get('/api/companies/search').query({ q: name });
    assert.equal(searchB.body.companies.length, 1);
  });
});

describe('Preparation workspace', () => {
  it('creates a deterministic preparation with topics, rounds and questions', async () => {
    const res = await agentA.post('/api/company-preparation').send({
      companySlug: 'microsoft',
      roleId: 'software-engineer',
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const preparation = res.body.preparation;
    preparationA = preparation;

    assert.equal(preparation.engine, 'rule-based');
    assert.equal(preparation.aiGenerated, false);
    assert.equal(preparation.roleId, 'software-engineer');
    assert.ok(preparation.topicGroups.length > 0);
    assert.ok(preparation.interviewRounds.length > 0);
    assert.ok(preparation.questionBank.length > 0);
    assert.ok(preparation.questionBank.every((question) => question.question));
    assert.ok(preparation.counts.totalTopics > 0);
    assert.equal(preparation.counts.completedTopics, 0);
    assert.match(preparation.limitationNote, /rule-based/i);

    const topics = preparation.topicGroups.flatMap((group) => group.topics);
    assert.ok(topics.every((topic) => topic.importance && topic.explanation && topic.practiceActivity));
    assert.ok(topics.every((topic) => topic.status === 'Not Started'));
    assert.ok(preparation.interviewRounds.every((round) => round.title && round.purpose));
  });

  it('persists topic progress and recalculates counts', async () => {
    const topic = preparationA.topicGroups[0].topics[0];
    const updated = await agentA
      .patch(`/api/company-preparation/${preparationA.id}/progress`)
      .send({ itemId: topic.id, itemType: 'topic', status: 'Completed', notes: 'Reviewed and practised.' });
    assert.equal(updated.status, 200, JSON.stringify(updated.body));
    assert.equal(updated.body.preparation.counts.completedTopics, 1);
    assert.equal(updated.body.preparation.counts.topicCompletionPercent > 0, true);

    const reopened = await agentA.get(`/api/company-preparation/${preparationA.id}`);
    assert.equal(reopened.status, 200, JSON.stringify(reopened.body));
    const reopenedTopic = reopened.body.preparation.topicGroups
      .flatMap((group) => group.topics)
      .find((entry) => entry.id === topic.id);
    assert.equal(reopenedTopic.status, 'Completed');
    assert.equal(reopenedTopic.notes, 'Reviewed and practised.');

    const invalid = await agentA
      .patch(`/api/company-preparation/${preparationA.id}/progress`)
      .send({ itemId: topic.id, status: 'Done' });
    assert.equal(invalid.status, 400, JSON.stringify(invalid.body));
  });

  it('differentiates company context between companies', async () => {
    const res = await agentA.post('/api/company-preparation').send({
      companySlug: 'google',
      roleId: 'software-engineer',
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    preparationGoogle = res.body.preparation;

    const microsoftContext = preparationA.topicGroups
      .filter((group) => group.category === 'Company Technology Context')
      .flatMap((group) => group.topics);
    const googleContext = preparationGoogle.topicGroups
      .filter((group) => group.category === 'Company Technology Context')
      .flatMap((group) => group.topics);

    assert.ok(microsoftContext.length > 0);
    assert.ok(googleContext.length > 0);
    assert.ok(microsoftContext.some((topic) => topic.name.includes('Microsoft')));
    assert.ok(googleContext.some((topic) => topic.name.includes('Google')));
  });
});

describe('Mock interview workflow', () => {
  it('shows one question at a time and hides expected concepts before submission', async () => {
    const res = await agentA.post('/api/mock-interviews').send({
      preparationId: preparationA.id,
      interviewType: 'technical',
      difficulty: 'Intermediate',
      questionCount: 3,
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const interview = res.body.interview;
    assert.equal(interview.status, 'in-progress');
    assert.equal(interview.questionCount, 3);
    assert.equal(interview.progress.total, 3);
    assert.equal(interview.progress.answered, 0);
    assert.ok(interview.currentQuestion);
    assert.ok(interview.currentQuestion.question);
    assert.equal('expectedConcepts' in interview.currentQuestion, false);
    assert.equal(interview.questions, undefined);
    assert.equal(interview.aiGenerated, false);
    assert.equal(interview.evaluationEngine, 'rule-based');
    assert.match(interview.limitationNote, /rule-based/i);
  });

  it('evaluates a strong answer differently from a weak answer', async () => {
    const create = async () =>
      agentA.post('/api/mock-interviews').send({
        preparationId: preparationA.id,
        interviewType: 'technical',
        difficulty: 'Intermediate',
        questionCount: 1,
      });

    const strongCreate = await create();
    assert.equal(strongCreate.status, 201, JSON.stringify(strongCreate.body));
    strongInterviewId = strongCreate.body.interview.id;
    const strongQuestion = strongCreate.body.interview.currentQuestion;
    const sourceQuestion = preparationA.questionBank.find((entry) => entry.id === strongQuestion.id);
    assert.ok(sourceQuestion, 'Expected to find the generated question in the preparation bank');

    const strong = await agentA.post(`/api/mock-interviews/${strongInterviewId}/answers`).send({
      questionId: strongQuestion.id,
      answer: conceptAnswer(sourceQuestion),
    });
    assert.equal(strong.status, 200, JSON.stringify(strong.body));
    assert.ok(strong.body.feedback.qualityScore > 0);
    assert.equal(strong.body.completed, true);
    assert.ok(strong.body.report);
    assert.ok(strong.body.feedback.didWell.length > 0);
    assert.ok(strong.body.feedback.expectedConcepts.length > 0);

    const weakCreate = await create();
    assert.equal(weakCreate.status, 201, JSON.stringify(weakCreate.body));
    weakInterviewId = weakCreate.body.interview.id;
    const weakQuestion = weakCreate.body.interview.currentQuestion;

    const weak = await agentA.post(`/api/mock-interviews/${weakInterviewId}/answers`).send({
      questionId: weakQuestion.id,
      answer: 'It is a thing. I am not sure.',
    });
    assert.equal(weak.status, 200, JSON.stringify(weak.body));
    assert.equal(weak.body.completed, true);

    assert.ok(
      strong.body.feedback.qualityScore > weak.body.feedback.qualityScore + 15,
      `Expected strong (${strong.body.feedback.qualityScore}) to beat weak (${weak.body.feedback.qualityScore})`
    );
    assert.ok(weak.body.feedback.issues.length > 0);
    assert.notDeepEqual(strong.body.feedback.suggestions, weak.body.feedback.suggestions);
  });

  it('completes a multi-question interview and saves a final report', async () => {
    const created = await agentA.post('/api/mock-interviews').send({
      preparationId: preparationGoogle.id,
      interviewType: 'mixed',
      difficulty: 'Beginner',
      questionCount: 2,
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    let interview = created.body.interview;
    completedInterviewId = interview.id;

    for (let index = 0; index < 2; index += 1) {
      const question = interview.currentQuestion;
      assert.ok(question, `Missing question at index ${index}`);
      assert.equal('expectedConcepts' in question, false);
      const answer = await agentA.post(`/api/mock-interviews/${interview.id}/answers`).send({
        questionId: question.id,
        answer:
          'I would clarify the goal first, then explain the concept with a concrete example from a project, and finish with one trade-off and the result.',
      });
      assert.equal(answer.status, 200, JSON.stringify(answer.body));
      interview = answer.body.interview;
      if (index === 0) {
        assert.equal(answer.body.completed, false);
        assert.ok(answer.body.feedback);
        assert.ok(interview.currentQuestion);
      } else {
        assert.equal(answer.body.completed, true);
        assert.ok(answer.body.report.overallScore >= 0);
      }
    }

    const reopened = await agentA.get(`/api/mock-interviews/${completedInterviewId}`);
    assert.equal(reopened.status, 200, JSON.stringify(reopened.body));
    assert.equal(reopened.body.interview.status, 'completed');
    assert.ok(reopened.body.interview.performanceReport);
    assert.equal(reopened.body.interview.performanceReport.questionFeedback.length, 2);
    assert.ok(reopened.body.interview.performanceReport.recommendedNextSteps.length > 0);
    assert.equal(reopened.body.interview.aiGenerated, false);
  });

  it('prevents modifying a completed interview', async () => {
    const reopened = await agentA.get(`/api/mock-interviews/${completedInterviewId}`);
    const firstQuestion = reopened.body.interview.questions[0];
    const attempt = await agentA.post(`/api/mock-interviews/${completedInterviewId}/answers`).send({
      questionId: firstQuestion.id,
      answer: 'Trying to change a completed result.',
    });
    assert.equal(attempt.status, 409, JSON.stringify(attempt.body));

    const completeAgain = await agentA.post(`/api/mock-interviews/${completedInterviewId}/complete`);
    assert.equal(completeAgain.status, 200, JSON.stringify(completeAgain.body));
    assert.equal(completeAgain.body.alreadyCompleted, true);
  });

  it('lists mock interview history with scores and status', async () => {
    const res = await agentA.get('/api/mock-interviews');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.ok(res.body.interviews.length >= 3);
    const completed = res.body.interviews.find((entry) => entry.id === completedInterviewId);
    assert.ok(completed);
    assert.equal(completed.status, 'completed');
    assert.ok(completed.overallScore >= 0);
    assert.equal(completed.aiGenerated, false);

    const inProgress = res.body.interviews.filter((entry) => entry.status === 'in-progress');
    assert.ok(inProgress.every((entry) => entry.overallScore == null));
  });
});

describe('Security and user isolation', () => {
  it('blocks unauthenticated access to user-specific endpoints', async () => {
    const list = await request(app).get('/api/company-preparation');
    assert.equal(list.status, 401, JSON.stringify(list.body));
    const interviews = await request(app).get('/api/mock-interviews');
    assert.equal(interviews.status, 401, JSON.stringify(interviews.body));
    const companies = await request(app).get('/api/companies');
    assert.equal(companies.status, 401, JSON.stringify(companies.body));
  });

  it('does not expose another user preparation or interview', async () => {
    const prep = await agentB.get(`/api/company-preparation/${preparationA.id}`);
    assert.equal(prep.status, 404, JSON.stringify(prep.body));

    const interview = await agentB.get(`/api/mock-interviews/${completedInterviewId}`);
    assert.equal(interview.status, 404, JSON.stringify(interview.body));

    const answer = await agentB.post(`/api/mock-interviews/${weakInterviewId}/answers`).send({
      questionId: 'q-1',
      answer: 'Attempting to answer another user interview.',
    });
    assert.equal(answer.status, 404, JSON.stringify(answer.body));

    const list = await agentB.get('/api/company-preparation');
    assert.equal(list.status, 200, JSON.stringify(list.body));
    assert.equal(list.body.preparations.length, 0);
  });

  it('keeps seeded companies public while private companies stay owner-only', async () => {
    const companies = await Company.find({ createdBy: null }).select('name').lean();
    assert.ok(companies.length >= 10);
    const microsoft = await agentB.get('/api/companies/microsoft');
    assert.equal(microsoft.status, 200, JSON.stringify(microsoft.body));
  });
});

describe('Existing modules still work', () => {
  it('keeps resume, job match and skill gap history endpoints available', async () => {
    const resumes = await agentA.get('/api/resume/history');
    assert.equal(resumes.status, 200, JSON.stringify(resumes.body));
    assert.ok(Array.isArray(resumes.body.resumes));

    const matches = await agentA.get('/api/jobs/matches/history');
    assert.equal(matches.status, 200, JSON.stringify(matches.body));
    assert.ok(Array.isArray(matches.body.matches));

    const analyses = await agentA.get('/api/skill-gap/history');
    assert.equal(analyses.status, 200, JSON.stringify(analyses.body));
    assert.ok(Array.isArray(analyses.body.analyses));
  });

  it('does not mutate saved skill gap analyses when a preparation is created', async () => {
    const before = await agentA.get('/api/skill-gap/history');
    await agentA.post('/api/company-preparation').send({
      companySlug: 'amazon',
      roleId: 'software-engineer',
    });
    const afterRes = await agentA.get('/api/skill-gap/history');
    assert.equal(before.body.analyses.length, afterRes.body.analyses.length);
  });
});
