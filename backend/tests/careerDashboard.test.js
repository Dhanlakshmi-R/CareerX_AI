/**
 * Phase 2 · Module 6: Career Dashboard & Progress Tracking integration tests.
 * Uses the real Express app + an isolated MongoDB database. No demo metrics.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

const stamp = Date.now();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI_DASHBOARD || `mongodb://127.0.0.1:27017/careerx_ai_test_dashboard_${stamp}`;
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: Resume } = await import('../models/Resume.js');
const { default: JobMatch } = await import('../models/JobMatch.js');
const { default: SkillGapAnalysis } = await import('../models/SkillGapAnalysis.js');
const { default: LearningProgress } = await import('../models/LearningProgress.js');
const { default: Company } = await import('../models/Company.js');
const { default: InterviewPreparation } = await import('../models/InterviewPreparation.js');
const { default: MockInterview } = await import('../models/MockInterview.js');

const agentA = request.agent(app);
const agentB = request.agent(app);

const credentialsA = {
  name: 'Dashboard Student',
  email: `dashboard.a.${stamp}@example.com`,
  password: 'password123',
};
const credentialsB = {
  name: 'Other Student',
  email: `dashboard.b.${stamp}@example.com`,
  password: 'password123',
};

let resumeOne;
let resumeTwo;
let resumeThree;
let analysis;
let companyA;
let companyB;

const makeAnalysis = (overallScore, fileName, analyzedAt, weakness) => ({
  engine: 'rule-based',
  aiGenerated: false,
  analyzedAt,
  overallScore,
  assessment: overallScore >= 70 ? 'Good' : 'Needs work',
  summary: 'Synthetic analysis fixture for dashboard aggregation tests.',
  weaknesses: [weakness],
  recommendations: ['Add measurable project outcomes'],
  recommendationDetails: [{ id: 'fix-1', title: 'Add measurable outcomes', action: 'Quantify results.' }],
  scoreBreakdown: [],
  findings: [],
});

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  assert.equal((await agentA.post('/api/auth/register').send(credentialsA)).status, 201);
  assert.equal((await agentB.post('/api/auth/register').send(credentialsB)).status, 201);
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
});

describe('Career dashboard: new user', () => {
  it('returns a complete snapshot with honest empty states and no fake score', async () => {
    const res = await agentA.get('/api/dashboard/snapshot');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const snapshot = res.body;

    assert.equal(snapshot.resume.hasData, false);
    assert.equal(snapshot.jobs.hasData, false);
    assert.equal(snapshot.skills.hasData, false);
    assert.equal(snapshot.interview.hasData, false);

    assert.equal(snapshot.overview.overall.score, null);
    assert.equal(snapshot.overview.overall.available, false);
    assert.equal(snapshot.overview.overall.availableCount, 0);
    assert.equal(snapshot.overview.overall.totalIndicators, 5);
    assert.ok(snapshot.overview.overall.breakdown.every((item) => item.available === false));

    assert.equal(snapshot.overview.counts.resumesAnalyzed, 0);
    assert.equal(snapshot.overview.counts.jobMatches, 0);
    assert.equal(snapshot.overview.counts.skillGaps, 0);
    assert.equal(snapshot.overview.counts.mockInterviewsCompleted, 0);

    assert.ok(snapshot.recommendations.length >= 3);
    assert.ok(snapshot.recommendations.some((item) => item.href === '/resume'));
    assert.ok(snapshot.recommendations.some((item) => item.href === '/ats'));
    assert.ok(snapshot.recommendations.some((item) => item.href === '/skill-gap'));
    assert.equal(new Set(snapshot.recommendations.map((item) => item.id)).size, snapshot.recommendations.length);
  });

  it('rejects unauthenticated dashboard access', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    assert.equal(res.status, 401);
  });

  it('keeps the legacy dashboard endpoint working', async () => {
    const res = await agentA.get('/api/dashboard');
    assert.equal(res.status, 200);
    assert.equal(res.body.hasResume, false);
    assert.ok(res.body.user);
  });
});

describe('Career dashboard: resume progress', () => {
  before(async () => {
    resumeOne = await Resume.create({
      user: (await agentA.get('/api/auth/me')).body.id,
      source: 'upload',
      originalFileName: 'first-resume.pdf',
      analysisStatus: 'analyzed',
      analysis: makeAnalysis(62, 'first-resume.pdf', new Date(Date.now() - 10 * 86400000), 'No quantified project results'),
    });
    resumeTwo = await Resume.create({
      user: (await agentA.get('/api/auth/me')).body.id,
      source: 'upload',
      originalFileName: 'second-resume.pdf',
      analysisStatus: 'analyzed',
      analysis: makeAnalysis(74, 'second-resume.pdf', new Date(), 'Summary is generic'),
    });
  });

  it('shows the latest score, history and comparable improvement', async () => {
    const res = await agentA.get('/api/dashboard/resume-progress');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const section = res.body.resume;

    assert.equal(section.hasData, true);
    assert.equal(section.totalAnalyzed, 2);
    assert.equal(section.latest.score, 74);
    assert.equal(section.previous.score, 62);
    assert.equal(section.improvement, 12);
    assert.equal(section.trend, 'improving');
    assert.equal(section.chart.length, 2);
    assert.equal(section.history[0].score, 62);
    assert.equal(section.history[1].score, 74);

    const overview = await agentA.get('/api/dashboard/overview');
    assert.equal(overview.body.overview.overall.breakdown.find((item) => item.key === 'resume').score, 74);
  });
});

describe('Career dashboard: job matching', () => {
  before(async () => {
    const auth = (await agentA.get('/api/auth/me')).body;
    const base = {
      user: auth.id,
      resume: resumeTwo._id,
      jobDescription: new mongoose.Types.ObjectId(),
      insufficientInformation: false,
    };
    await JobMatch.create([
      {
        ...base,
        jobTitle: 'Frontend Developer',
        companyName: 'Acme',
        overallScore: 58,
        assessment: 'Partial match',
        missingRequirements: [{ requirement: 'TypeScript', importance: 'required' }],
        recommendations: [{ action: 'Add a TypeScript project.' }],
      },
      {
        ...base,
        jobTitle: 'React Developer',
        companyName: 'Beta Labs',
        overallScore: 82,
        assessment: 'Strong match',
        missingRequirements: [{ requirement: 'Testing', importance: 'required' }],
        recommendations: [{ action: 'Show test coverage.' }],
      },
      {
        ...base,
        jobTitle: 'Unclear Role',
        companyName: 'Gamma',
        overallScore: null,
        insufficientInformation: true,
        assessment: 'Insufficient information',
      },
    ]);
  });

  it('separates scored and unscored matches and reports the best match', async () => {
    const res = await agentA.get('/api/dashboard/job-progress');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const section = res.body.jobs;

    assert.equal(section.hasData, true);
    assert.equal(section.totalSaved, 3);
    assert.equal(section.scoredCount, 2);
    assert.equal(section.unscoredCount, 1);
    assert.equal(section.averageScore, 70);
    assert.equal(section.bestMatch.jobTitle, 'React Developer');
    assert.equal(section.bestMatch.score, 82);
    assert.equal(section.distribution.find((item) => item.range === '40–59').count, 1);
    assert.equal(section.distribution.find((item) => item.range === '80–100').count, 1);
    assert.equal(section.recent.length, 3);
  });
});

describe('Career dashboard: skill development', () => {
  before(async () => {
    const auth = (await agentA.get('/api/auth/me')).body;
    analysis = await SkillGapAnalysis.create({
      user: auth.id,
      resume: resumeTwo._id,
      targetRole: 'Frontend Developer',
      roleId: 'frontend-developer',
      summary: 'Five gaps identified for the frontend role baseline.',
      metrics: {
        totalIdentifiedSkills: 8,
        strongCount: 3,
        developingCount: 2,
        missingCount: 3,
        totalGaps: 5,
        highPriorityGaps: 2,
        categoryDistribution: [
          { category: 'Technical', identified: 6, missing: 2, developing: 2, gapCount: 4 },
          { category: 'Professional', identified: 2, missing: 1, developing: 0, gapCount: 1 },
        ],
      },
      prioritizedGaps: [
        { id: 'gap-react', name: 'React', priority: 'High', status: 'Missing', category: 'Technical' },
        { id: 'gap-ts', name: 'TypeScript', priority: 'High', status: 'Developing', category: 'Technical' },
        { id: 'gap-testing', name: 'Testing', priority: 'Medium', status: 'Missing', category: 'Technical' },
      ],
      missingSkills: [
        { name: 'React', priority: 'High', status: 'Missing' },
        { name: 'Testing', priority: 'Medium', status: 'Missing' },
      ],
      developingSkills: [{ name: 'TypeScript', priority: 'High', status: 'Developing' }],
      strongSkills: [{ name: 'JavaScript', priority: 'Medium', status: 'Strong' }],
      learningRoadmap: {
        stages: [
          {
            id: 'stage-1',
            title: 'Stage 1 – Fundamentals',
            description: 'Core basics.',
            items: [
              { id: 'task-react', stageId: 'stage-1', stageTitle: 'Stage 1 – Fundamentals', skill: 'React', topic: 'React fundamentals', priority: 'High', completionStatus: 'Not Started' },
              { id: 'task-ts', stageId: 'stage-1', stageTitle: 'Stage 1 – Fundamentals', skill: 'TypeScript', topic: 'TypeScript practice', priority: 'High', completionStatus: 'Not Started' },
            ],
          },
          {
            id: 'stage-2',
            title: 'Stage 2 – Core Technical Skills',
            description: 'Applied work.',
            items: [
              { id: 'task-testing', stageId: 'stage-2', stageTitle: 'Stage 2 – Core Technical Skills', skill: 'Testing', topic: 'Testing with Jest', priority: 'Medium', completionStatus: 'Not Started' },
              { id: 'task-project', stageId: 'stage-2', stageTitle: 'Stage 2 – Core Technical Skills', skill: 'React', topic: 'Portfolio project', priority: 'Medium', completionStatus: 'Not Started' },
            ],
          },
        ],
        totalItems: 4,
      },
    });

    await LearningProgress.create([
      {
        user: auth.id,
        analysis: analysis._id,
        roadmapItemId: 'task-react',
        stageId: 'stage-1',
        stageTitle: 'Stage 1 – Fundamentals',
        taskTitle: 'React fundamentals',
        skill: 'React',
        status: 'Completed',
      },
      {
        user: auth.id,
        analysis: analysis._id,
        roadmapItemId: 'task-ts',
        stageId: 'stage-1',
        stageTitle: 'Stage 1 – Fundamentals',
        taskTitle: 'TypeScript practice',
        skill: 'TypeScript',
        status: 'In Progress',
      },
    ]);
  });

  it('merges roadmap progress without mutating the saved analysis', async () => {
    const res = await agentA.get('/api/dashboard/skill-progress');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const section = res.body.skills;

    assert.equal(section.hasData, true);
    assert.equal(section.targetRole, 'Frontend Developer');
    assert.equal(section.totalGaps, 5);
    assert.equal(section.highPriorityGapCount, 2);
    assert.equal(section.highPriorityGaps.length, 2);
    assert.equal(section.skillCoverage, 38);
    assert.equal(section.roadmap.totalItems, 4);
    assert.equal(section.roadmap.completed, 1);
    assert.equal(section.roadmap.inProgress, 1);
    assert.equal(section.roadmap.notStarted, 2);
    assert.equal(section.roadmap.completionPercent, 25);
    assert.equal(section.roadmap.stages.length, 2);
    assert.equal(section.roadmap.chart[0].completed, 1);
    assert.equal(section.allTimeCompletedTasks, 1);
    assert.equal(section.nextTasks[0].status, 'In Progress');
    assert.equal(section.nextTasks[0].id, 'task-ts');

    const stored = await SkillGapAnalysis.findById(analysis._id).lean();
    assert.equal(stored.learningRoadmap.stages[0].items[0].completionStatus, 'Not Started');
  });
});

describe('Career dashboard: interview preparation', () => {
  before(async () => {
    const auth = (await agentA.get('/api/auth/me')).body;
    companyA = await Company.create({
      name: `Acme Dashboard ${stamp}`,
      slug: `acme-dashboard-${stamp}`,
      industry: 'Technology',
      verificationStatus: 'user-provided',
    });
    companyB = await Company.create({
      name: `Beta Dashboard ${stamp}`,
      slug: `beta-dashboard-${stamp}`,
      industry: 'Technology',
      verificationStatus: 'user-provided',
    });

    await InterviewPreparation.create([
      {
        user: auth.id,
        company: companyA._id,
        companySnapshot: { id: companyA._id, name: companyA.name, slug: companyA.slug },
        roleId: 'frontend-developer',
        targetRole: 'Frontend Developer',
        counts: { totalTopics: 10, completedTopics: 4, inProgressTopics: 2, topicCompletionPercent: 40 },
      },
      {
        user: auth.id,
        company: companyB._id,
        companySnapshot: { id: companyB._id, name: companyB.name, slug: companyB.slug },
        roleId: 'backend-developer',
        targetRole: 'Backend Developer',
        counts: { totalTopics: 8, completedTopics: 6, inProgressTopics: 1, topicCompletionPercent: 75 },
      },
    ]);

    const report = (technical, communication) => ({
      performanceByCategory: [
        { category: 'Technical', answered: 3, score: technical },
        { category: 'Communication', answered: 2, score: communication },
      ],
      strongAreas: technical >= communication ? ['Technical'] : ['Communication'],
      weakAreas: technical >= communication ? ['Communication'] : ['Technical'],
    });

    await MockInterview.create([
      {
        user: auth.id,
        company: companyA._id,
        companySnapshot: { id: companyA._id, name: companyA.name, slug: companyA.slug },
        roleId: 'frontend-developer',
        targetRole: 'Frontend Developer',
        interviewType: 'technical',
        difficulty: 'Intermediate',
        questionCount: 5,
        status: 'completed',
        overallScore: 72,
        performanceReport: report(78, 64),
        completedAt: new Date(Date.now() - 3 * 86400000),
      },
      {
        user: auth.id,
        company: companyB._id,
        companySnapshot: { id: companyB._id, name: companyB.name, slug: companyB.slug },
        roleId: 'backend-developer',
        targetRole: 'Backend Developer',
        interviewType: 'behavioral',
        difficulty: 'Advanced',
        questionCount: 5,
        status: 'completed',
        overallScore: 84,
        performanceReport: report(82, 70),
        completedAt: new Date(Date.now() - 86400000),
      },
      {
        user: auth.id,
        company: companyA._id,
        companySnapshot: { id: companyA._id, name: companyA.name, slug: companyA.slug },
        roleId: 'frontend-developer',
        targetRole: 'Frontend Developer',
        interviewType: 'mixed',
        difficulty: 'Intermediate',
        questionCount: 5,
        status: 'in-progress',
        overallScore: null,
      },
    ]);
  });

  it('aggregates preparation and mock interview history', async () => {
    const res = await agentA.get('/api/dashboard/interview-progress');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const section = res.body.interview;

    assert.equal(section.hasData, true);
    assert.equal(section.companiesExplored, 2);
    assert.equal(section.preparations, 2);
    assert.equal(section.preparationTopicsTotal, 18);
    assert.equal(section.preparationTopicsCompleted, 10);
    assert.equal(section.preparationCompletionPercent, 56);
    assert.equal(section.mockInterviewsAttempted, 3);
    assert.equal(section.mockInterviewsCompleted, 2);
    assert.equal(section.mockInterviewsInProgress, 1);
    assert.equal(section.averageScore, 78);
    assert.equal(section.recent.length, 2);
    assert.equal(section.chart.length, 2);
    assert.equal(section.strongCategories[0].category, 'Technical');
    assert.equal(section.weakCategories[0].category, 'Communication');
    assert.equal(section.latestInProgress.interviewType, 'mixed');
    assert.equal(section.interviewTypes.find((item) => item.type === 'technical').count, 1);
  });
});

describe('Career dashboard: overall score and recommendations', () => {
  it('uses only available indicators and never counts missing modules as zero', async () => {
    const res = await agentA.get('/api/dashboard/overview');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const { overview, careerGoal } = res.body;

    assert.equal(careerGoal.title, 'Frontend Developer');
    assert.equal(careerGoal.source, 'Skill Gap Analysis');
    assert.equal(overview.overall.score, 57);
    assert.equal(overview.overall.availableCount, 5);
    assert.equal(overview.overall.totalIndicators, 5);
    assert.ok(overview.overall.breakdown.every((item) => item.available === true));
    assert.match(overview.overall.formula, /unweighted average/i);
    assert.match(overview.overall.note, /not a prediction/i);

    assert.equal(overview.counts.resumesAnalyzed, 2);
    assert.equal(overview.counts.jobMatches, 3);
    assert.equal(overview.counts.skillGaps, 5);
    assert.equal(overview.counts.learningTasksCompleted, 1);
    assert.equal(overview.counts.mockInterviewsCompleted, 2);
    assert.equal(overview.counts.companiesExplored, 2);
    assert.equal(overview.counts.preparationTopicsCompleted, 10);
  });

  it('generates specific, non-repetitive recommendations from real records', async () => {
    const res = await agentA.get('/api/dashboard/recommendations');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const recommendations = res.body.recommendations;

    assert.ok(recommendations.length >= 4);
    assert.equal(new Set(recommendations.map((item) => item.id)).size, recommendations.length);
    assert.equal(new Set(recommendations.map((item) => item.module)).size, recommendations.length);
    assert.ok(recommendations.every((item) => item.title && item.description && item.href));
    assert.ok(recommendations.some((item) => item.title.includes('React')));
    assert.ok(recommendations.some((item) => item.module === 'learning'));
    assert.ok(recommendations.some((item) => item.module === 'interview'));
    assert.ok(recommendations.some((item) => item.href.includes('/companies/')));
    const priorities = recommendations.map((item) => item.priority);
    assert.deepEqual(priorities, [...priorities].sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a] - { high: 0, medium: 1, low: 2 }[b])));
  });
});

describe('Career dashboard: updates, persistence and isolation', () => {
  it('reflects new activity on the next request', async () => {
    const auth = (await agentA.get('/api/auth/me')).body;
    resumeThree = await Resume.create({
      user: auth.id,
      source: 'upload',
      originalFileName: 'third-resume.pdf',
      analysisStatus: 'analyzed',
      analysis: makeAnalysis(80, 'third-resume.pdf', new Date(), 'Formatting could be tighter'),
    });

    const res = await agentA.get('/api/dashboard/snapshot');
    assert.equal(res.body.overview.counts.resumesAnalyzed, 3);
    assert.equal(res.body.resume.latest.score, 80);
    assert.equal(res.body.resume.improvement, 6);
    assert.equal(res.body.resume.chart.length, 3);
    assert.equal(res.body.overview.overall.breakdown.find((item) => item.key === 'resume').score, 80);
  });

  it('persists after logout and login', async () => {
    assert.equal((await agentA.post('/api/auth/logout')).status, 200);
    const login = await agentA.post('/api/auth/login').send({
      email: credentialsA.email,
      password: credentialsA.password,
    });
    assert.equal(login.status, 200, JSON.stringify(login.body));

    const res = await agentA.get('/api/dashboard/snapshot');
    assert.equal(res.status, 200);
    assert.equal(res.body.overview.counts.resumesAnalyzed, 3);
    assert.equal(res.body.overview.counts.mockInterviewsCompleted, 2);
    assert.equal(res.body.skills.analysisId, String(analysis._id));
  });

  it('never exposes another user’s dashboard data', async () => {
    const res = await agentB.get('/api/dashboard/snapshot');
    assert.equal(res.status, 200, JSON.stringify(res.body));

    assert.equal(res.body.overview.counts.resumesAnalyzed, 0);
    assert.equal(res.body.overview.counts.jobMatches, 0);
    assert.equal(res.body.overview.counts.skillGaps, 0);
    assert.equal(res.body.overview.counts.mockInterviewsCompleted, 0);
    assert.equal(res.body.resume.hasData, false);
    assert.equal(res.body.jobs.hasData, false);
    assert.equal(res.body.skills.hasData, false);
    assert.equal(res.body.interview.hasData, false);
    assert.equal(res.body.overview.overall.score, null);
  });
});

describe('Career dashboard: existing modules remain available', () => {
  it('keeps the five module endpoints working for the dashboard user', async () => {
    const checks = [
      '/api/profile/me',
      '/api/resume/history',
      '/api/jobs/matches/history',
      '/api/skill-gap/history',
      '/api/companies',
      '/api/company-preparation',
      '/api/mock-interviews',
      '/api/dashboard/overview',
      '/api/dashboard/resume-progress',
      '/api/dashboard/job-progress',
      '/api/dashboard/skill-progress',
      '/api/dashboard/interview-progress',
      '/api/dashboard/recommendations',
    ];

    for (const path of checks) {
      const res = await agentA.get(path);
      assert.equal(res.status, 200, `${path} returned ${res.status}: ${JSON.stringify(res.body)}`);
    }
  });
});
