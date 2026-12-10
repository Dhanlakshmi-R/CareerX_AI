/**
 * Skill Gap Analysis integration tests.
 * Uses the real Express app + isolated MongoDB and temporary resume storage.
 * No external AI provider or network calls are used.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { makePdf } from './fixtures.js';

const stamp = Date.now();
const storageDir = path.join(os.tmpdir(), `careerx-sg-${stamp}`);

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI_SG || `mongodb://127.0.0.1:27017/careerx_ai_test_skill_gap_${stamp}`;
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.RESUME_STORAGE_DIR = storageDir;

const { app } = await import('../server.js');
const { buildSkillGapAnalysis } = await import('../services/skillGapService.js');
const { default: SkillGapAnalysis } = await import('../models/SkillGapAnalysis.js');
const { default: LearningProgress } = await import('../models/LearningProgress.js');

const agentA = request.agent(app);
const agentB = request.agent(app);

const credentialsA = { name: 'Gap A', email: `gap.a.${stamp}@example.com`, password: 'password123' };
const credentialsB = { name: 'Gap B', email: `gap.b.${stamp}@example.com`, password: 'password123' };

const strongResume = [
  'Alex Student',
  'alex@example.com | +91 9876543210 | linkedin.com/in/alex',
  'PROFESSIONAL SUMMARY',
  'Computer science student building accessible web applications.',
  'EDUCATION',
  'B.Tech in Computer Science, XYZ University, 2026',
  'TECHNICAL SKILLS',
  'JavaScript, React, HTML, CSS, TypeScript, Git, Node.js, Express.js, MongoDB, SQL',
  'PROJECTS',
  'Built a placement tracker using React and Node.js that improved student follow-up by 30%.',
  'Created a documented REST API with Express.js and MongoDB for managing applications.',
  'WORK EXPERIENCE',
  'Software Intern at ABC Labs',
  'Developed responsive web features using React and TypeScript and collaborated with a 4-member team.',
];

const beginnerResume = [
  'Sam Beginner',
  'sam@example.com',
  'EDUCATION',
  'B.Sc Computer Science, ABC College, 2026',
  'PROJECTS',
  'Built a small class project with guidance from a tutor.',
];

const dataResume = [
  'Priya Analyst',
  'priya@example.com',
  'SUMMARY',
  'Data-focused student with Python and SQL projects.',
  'EDUCATION',
  'B.Sc in Statistics, ABC College, 2025',
  'TECHNICAL SKILLS',
  'Python, SQL, Pandas, NumPy, Excel, Tableau',
  'PROJECTS',
  'Analyzed sales data with Python and Pandas to identify trends across 10,000 records.',
];

const frontendJob = `
Frontend Developer - Acme Inc
Location: Remote
Responsibilities:
- Build responsive user interfaces using React and JavaScript
- Collaborate with backend engineers to integrate REST APIs
- Write clean, maintainable code and participate in code reviews
Required Skills:
- React
- JavaScript
- HTML
- CSS
- Git
Preferred Skills:
- TypeScript
- Accessibility
Experience:
- 1+ years of experience in web development or relevant internship experience
Education:
- Bachelor's degree in Computer Science or related field
`;

const dataJob = `
Data Analyst - DataCorp
Required Skills:
- Python
- SQL
- Tableau
- Statistics
Preferred Skills:
- Power BI
- Pandas
Experience:
- 2+ years of experience in data analysis
Education:
- Bachelor's degree in Statistics, Mathematics, or related field
Responsibilities:
- Analyze datasets and build dashboards
- Communicate findings to stakeholders
`;

let strongResumeId;
let beginnerResumeId;
let dataResumeId;
let frontendMatchId;

const uploadAndAnalyze = async (agent, lines, filename) => {
  const upload = await agent
    .post('/api/resume/upload')
    .attach('resume', makePdf(lines), { filename, contentType: 'application/pdf' });
  assert.equal(upload.status, 201, JSON.stringify(upload.body));
  const id = upload.body.resume.id;
  const analyze = await agent.post(`/api/resume/analyze/${id}`);
  assert.equal(analyze.status, 200, JSON.stringify(analyze.body));
  return id;
};

const allRoadmapItems = (analysis) =>
  (analysis.learningRoadmap?.stages || []).flatMap((stage) => stage.items || []);

before(async () => {
  await fs.mkdir(storageDir, { recursive: true });
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  assert.equal((await agentA.post('/api/auth/register').send(credentialsA)).status, 201);
  assert.equal((await agentB.post('/api/auth/register').send(credentialsB)).status, 201);

  strongResumeId = await uploadAndAnalyze(agentA, strongResume, 'alex.pdf');
  beginnerResumeId = await uploadAndAnalyze(agentA, beginnerResume, 'sam.pdf');
  dataResumeId = await uploadAndAnalyze(agentA, dataResume, 'priya.pdf');

  const job = await agentA
    .post('/api/jobs/save')
    .send({ description: frontendJob, title: 'Frontend Developer', company: 'Acme Inc' });
  assert.equal(job.status, 201, JSON.stringify(job.body));
  const match = await agentA
    .post('/api/jobs/matches/save')
    .send({ resumeId: strongResumeId, jobId: job.body.job.id });
  assert.equal(match.status, 201, JSON.stringify(match.body));
  frontendMatchId = match.body.match.id;
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  await fs.rm(storageDir, { recursive: true, force: true }).catch(() => {});
});

describe('Skill gap analysis: strong and beginner candidates', () => {
  it('builds a complete saved-job-match analysis for a strong candidate', async () => {
    const res = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, jobMatchId: frontendMatchId });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const analysis = res.body.analysis;
    assert.ok(analysis.id);
    assert.equal(analysis.engine, 'rule-based');
    assert.equal(analysis.aiGenerated, false);
    assert.equal(analysis.requirementsSource, 'job-match');
    assert.equal(analysis.jobMatchId, frontendMatchId);
    assert.equal(analysis.targetRole, 'Frontend Developer');
    assert.ok(analysis.strongSkills.length > 0);
    assert.ok(analysis.metrics.requiredCount > 0);
    assert.equal(analysis.learningRoadmap.stages.length, 4);
    assert.deepEqual(
      analysis.learningRoadmap.stages.map((stage) => stage.id),
      ['stage-1', 'stage-2', 'stage-3', 'stage-4']
    );
    const items = allRoadmapItems(analysis);
    assert.ok(items.length > 0);
    for (const item of items) {
      assert.ok(item.id);
      assert.ok(item.topic);
      assert.ok(item.whyItMatters);
      assert.ok(['High', 'Medium', 'Low'].includes(item.priority));
      assert.ok(item.estimatedDuration);
      assert.ok(item.recommendedActivity);
      assert.ok(item.expectedOutcome);
      assert.equal(item.completionStatus, 'Not Started');
    }
    assert.match(analysis.limitationNote, /rule-based/i);
  });

  it('reports gaps for a beginner resume without inventing skills', async () => {
    const res = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: beginnerResumeId, roleId: 'frontend-developer' });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const analysis = res.body.analysis;
    assert.equal(analysis.requirementsSource, 'role-catalog');
    assert.ok(analysis.missingSkills.length > 0);
    assert.equal(analysis.metrics.strongCount, 0);
    assert.ok(analysis.prioritizedGaps.length > 0);
    assert.ok(analysis.prioritizedGaps.every((gap) => gap.name && gap.reason));
    assert.ok(analysis.learningRoadmap.stages.every((stage) => stage.items.length > 0));
  });

  it('labels manually entered requirements as manual and keeps them distinct', async () => {
    const res = await agentA.post('/api/skill-gap/analyze').send({
      resumeId: strongResumeId,
      targetRole: 'Platform Engineer',
      manualRequirements: {
        requiredSkills: ['Docker', 'Kubernetes'],
        preferredSkills: ['Terraform'],
        responsibilities: 'Operate container platforms',
      },
    });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const analysis = res.body.analysis;
    assert.equal(analysis.requirementsSource, 'manual');
    const names = [
      ...analysis.jobRequirements.essential,
      ...analysis.jobRequirements.preferred,
    ].map((item) => item.name);
    assert.ok(names.includes('Docker'));
    assert.ok(names.includes('Kubernetes'));
    assert.ok(names.includes('Terraform'));
    assert.ok(analysis.jobRequirements.essential.every((item) => item.source === 'manual'));
  });
});

describe('Skill gap analysis: role and resume comparisons', () => {
  it('produces different analyses for different roles with the same resume', async () => {
    const frontend = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'frontend-developer' });
    const data = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'data-analyst' });

    assert.equal(frontend.status, 201, JSON.stringify(frontend.body));
    assert.equal(data.status, 201, JSON.stringify(data.body));
    assert.notEqual(frontend.body.analysis.id, data.body.analysis.id);
    assert.notEqual(frontend.body.analysis.targetRole, data.body.analysis.targetRole);
    assert.notEqual(frontend.body.analysis.inputHash, data.body.analysis.inputHash);
    assert.notDeepEqual(
      frontend.body.analysis.missingSkills.map((item) => item.name).sort(),
      data.body.analysis.missingSkills.map((item) => item.name).sort()
    );
  });

  it('produces different analyses for different resumes targeting the same role', async () => {
    const strong = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'frontend-developer' });
    const data = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: dataResumeId, roleId: 'frontend-developer' });

    assert.ok([200, 201].includes(strong.status), JSON.stringify(strong.body));
    assert.equal(data.status, 201, JSON.stringify(data.body));
    assert.notEqual(strong.body.analysis.inputHash, data.body.analysis.inputHash);
    assert.ok(strong.body.analysis.metrics.strongCount > data.body.analysis.metrics.strongCount);
    assert.ok(strong.body.analysis.metrics.missingCount < data.body.analysis.metrics.missingCount);
  });

  it('evaluates a saved job match against the selected resume, not the match resume', async () => {
    const res = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: beginnerResumeId, jobMatchId: frontendMatchId });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const analysis = res.body.analysis;
    assert.equal(analysis.resumeId, beginnerResumeId);
    assert.equal(analysis.jobMatchId, frontendMatchId);
    assert.equal(analysis.requirementsSource, 'job-match');

    // The saved job requirements are still imported...
    const react = analysis.jobRequirements.essential.find((item) => item.name === 'React');
    assert.ok(react, 'the saved job requirement should still be imported');
    // ...but they must be evaluated against the beginner resume, not the
    // strong resume that was used when the match report was created.
    assert.notEqual(react.status, 'Strong');
    assert.equal(analysis.metrics.strongCount, 0);
    assert.ok(
      res.body.warnings.some((warning) =>
        /different from the resume used in the saved job match/i.test(warning)
      ),
      JSON.stringify(res.body.warnings)
    );
  });

  it('is deterministic and reuses the same stored analysis for unchanged inputs', async () => {
    const first = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'backend-developer' });
    const second = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'backend-developer' });

    assert.equal(first.status, 201, JSON.stringify(first.body));
    assert.equal(second.status, 200, JSON.stringify(second.body));
    assert.equal(second.body.reused, true);
    assert.equal(first.body.analysis.id, second.body.analysis.id);
    assert.deepEqual(first.body.analysis.metrics, second.body.analysis.metrics);
    assert.equal(
      await SkillGapAnalysis.countDocuments({
        user: (await agentA.get('/api/auth/me')).body.id,
        inputHash: first.body.analysis.inputHash,
      }),
      1
    );
  });

  it('handles a resume with no readable skills without crashing', async () => {
    const res = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: beginnerResumeId, roleId: 'cybersecurity-analyst' });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.ok(Array.isArray(res.body.warnings));
  });

  it('marks requirements uncertain and explains an unreadable resume', () => {
    const analysis = buildSkillGapAnalysis({
      resume: { extractedText: '', detectedSkills: [], analysis: {} },
      roleId: 'frontend-developer',
    });

    assert.ok(analysis.uncertainSkills.length > 0);
    assert.equal(analysis.missingSkills.length, 0);
    assert.equal(analysis.metrics.totalGaps, 0);
    assert.match(analysis.summary, /not contain enough readable evidence/i);
    assert.match(analysis.summary, /Uncertain/i);
    assert.equal(analysis.learningRoadmap.stages.length, 4);
  });
});

describe('Skill gap progress tracking', () => {
  let analysisId;
  let firstItemId;

  it('creates an analysis and marks a roadmap task in progress then completed', async () => {
    const created = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'frontend-developer' });
    assert.ok([200, 201].includes(created.status), JSON.stringify(created.body));
    analysisId = created.body.analysis.id;

    const items = allRoadmapItems(created.body.analysis);
    assert.ok(items.length >= 2);
    firstItemId = items[0].id;

    const inProgress = await agentA
      .put(`/api/skill-gap/${analysisId}/progress`)
      .send({ roadmapItemId: firstItemId, status: 'In Progress', notes: 'Started the exercises.' });
    assert.equal(inProgress.status, 200, JSON.stringify(inProgress.body));
    assert.equal(inProgress.body.progress.status, 'In Progress');
    assert.equal(inProgress.body.progress.notes, 'Started the exercises.');
    assert.equal(inProgress.body.counts.inProgress, 1);
    assert.ok(inProgress.body.counts.completionPercent >= 0);

    const completed = await agentA
      .put(`/api/skill-gap/${analysisId}/progress`)
      .send({ roadmapItemId: firstItemId, status: 'Completed', notes: 'Finished and wrote notes.' });
    assert.equal(completed.status, 200, JSON.stringify(completed.body));
    assert.equal(completed.body.progress.status, 'Completed');
    assert.ok(completed.body.progress.completedAt);
    assert.equal(completed.body.counts.completed, 1);
    assert.ok(completed.body.counts.completionPercent > 0);
  });

  it('persists progress across reads and does not silently overwrite it on re-analysis', async () => {
    const analysis = await agentA.get(`/api/skill-gap/${analysisId}`);
    assert.equal(analysis.status, 200, JSON.stringify(analysis.body));
    assert.equal(analysis.body.analysis.metrics.roadmap.completed, 1);
    const item = allRoadmapItems(analysis.body.analysis).find((entry) => entry.id === firstItemId);
    assert.equal(item.completionStatus, 'Completed');
    assert.equal(item.notes, 'Finished and wrote notes.');

    const progress = await agentA.get(`/api/skill-gap/${analysisId}/progress`);
    assert.equal(progress.status, 200, JSON.stringify(progress.body));
    assert.equal(progress.body.progress.length, 1);
    assert.equal(progress.body.counts.completed, 1);
    assert.ok(progress.body.counts.totalItems > 0);
    // Counts must be a compact summary, not the whole roadmap.
    assert.equal(progress.body.counts.stages, undefined);
    assert.equal(progress.body.completionPercent, progress.body.counts.completionPercent);

    const roadmap = await agentA.get(`/api/skill-gap/${analysisId}/roadmap`);
    assert.equal(roadmap.status, 200, JSON.stringify(roadmap.body));
    assert.equal(roadmap.body.progress.completed, 1);
    assert.equal(roadmap.body.progress.stages, undefined);
    assert.equal(roadmap.body.progress.totalItems, roadmap.body.roadmap.totalItems);
    assert.equal(
      roadmap.body.roadmap.stages.flatMap((stage) => stage.items).find((entry) => entry.id === firstItemId)
        .completionStatus,
      'Completed'
    );

    // Re-running the same inputs must return the existing analysis and keep progress.
    const reanalysis = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'frontend-developer' });
    assert.equal(reanalysis.status, 200, JSON.stringify(reanalysis.body));
    assert.equal(reanalysis.body.reused, true);
    assert.equal(reanalysis.body.analysis.id, analysisId);
    assert.equal(reanalysis.body.analysis.metrics.roadmap.completed, 1);
  });

  it('keeps saved progress after a fresh login session', async () => {
    const freshAgent = request.agent(app);
    const login = await freshAgent.post('/api/auth/login').send({
      email: credentialsA.email,
      password: credentialsA.password,
    });
    assert.equal(login.status, 200, JSON.stringify(login.body));

    const reopened = await freshAgent.get(`/api/skill-gap/${analysisId}`);
    assert.equal(reopened.status, 200, JSON.stringify(reopened.body));
    assert.equal(reopened.body.analysis.metrics.roadmap.completed, 1);
    const item = allRoadmapItems(reopened.body.analysis).find((entry) => entry.id === firstItemId);
    assert.equal(item.completionStatus, 'Completed');
    assert.equal(item.notes, 'Finished and wrote notes.');
  });

  it('rejects invalid status values and unknown roadmap tasks', async () => {
    const badStatus = await agentA
      .put(`/api/skill-gap/${analysisId}/progress`)
      .send({ roadmapItemId: firstItemId, status: 'Done' });
    assert.equal(badStatus.status, 400);

    const badItem = await agentA
      .put(`/api/skill-gap/${analysisId}/progress`)
      .send({ roadmapItemId: 'not-a-real-item', status: 'Completed' });
    assert.equal(badItem.status, 400);
  });

  it('removes the analysis and its progress together', async () => {
    const created = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: dataResumeId, roleId: 'data-scientist' });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const id = created.body.analysis.id;
    const item = allRoadmapItems(created.body.analysis)[0];

    await agentA
      .put(`/api/skill-gap/${id}/progress`)
      .send({ roadmapItemId: item.id, status: 'In Progress' })
      .expect(200);
    assert.ok(await LearningProgress.countDocuments({ analysis: id }));

    const removed = await agentA.delete(`/api/skill-gap/${id}`);
    assert.equal(removed.status, 200, JSON.stringify(removed.body));
    assert.equal(await SkillGapAnalysis.countDocuments({ _id: id }), 0);
    assert.equal(await LearningProgress.countDocuments({ analysis: id }), 0);
  });
});

describe('Skill gap ownership and existing modules', () => {
  it('isolates analyses and progress between users', async () => {
    const created = await agentA
      .post('/api/skill-gap/analyze')
      .send({ resumeId: strongResumeId, roleId: 'full-stack-developer' });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const id = created.body.analysis.id;
    const item = allRoadmapItems(created.body.analysis)[0];

    const bRead = await agentB.get(`/api/skill-gap/${id}`);
    assert.equal(bRead.status, 404);
    const bDelete = await agentB.delete(`/api/skill-gap/${id}`);
    assert.equal(bDelete.status, 404);
    const bProgress = await agentB
      .put(`/api/skill-gap/${id}/progress`)
      .send({ roadmapItemId: item.id, status: 'Completed' });
    assert.equal(bProgress.status, 404);
    const bHistory = await agentB.get('/api/skill-gap/history');
    assert.equal(bHistory.status, 200);
    assert.equal(bHistory.body.analyses.length, 0);

    const aHistory = await agentA.get('/api/skill-gap/history');
    assert.equal(aHistory.status, 200);
    assert.ok(aHistory.body.analyses.some((analysis) => analysis.id === id));
  });

  it('keeps resume, job matcher and dashboard routes working', async () => {
    const resumes = await agentA.get('/api/resume/history');
    assert.equal(resumes.status, 200);
    assert.ok(resumes.body.count >= 3);

    const matches = await agentA.get('/api/jobs/matches/history');
    assert.equal(matches.status, 200);
    assert.ok(matches.body.matches.some((match) => match.id === frontendMatchId));

    const context = await agentA.get(`/api/jobs/matches/${frontendMatchId}/skill-gap-context`);
    assert.equal(context.status, 200);
    assert.equal(context.body.context.matchId, frontendMatchId);

    const dashboard = await agentA.get('/api/dashboard');
    assert.equal(dashboard.status, 200);
  });
});
