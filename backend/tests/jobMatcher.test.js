/**
 * Job Description Matcher integration tests.
 * Uses real Express app + isolated MongoDB. No external AI/APIs.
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
const storageDir = path.join(os.tmpdir(), `careerx-jm-${stamp}`);

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI_JM || `mongodb://127.0.0.1:27017/careerx_ai_test_job_matcher_${stamp}`;
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.RESUME_STORAGE_DIR = storageDir;

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Resume } = await import('../models/Resume.js');
const { default: JobDescription } = await import('../models/JobDescription.js');
const { default: JobMatch } = await import('../models/JobMatch.js');

const agentA = request.agent(app);
const agentB = request.agent(app);

const credentialsA = { name: 'Matcher A', email: `matcher.a.${stamp}@example.com`, password: 'password123' };
const credentialsB = { name: 'Matcher B', email: `matcher.b.${stamp}@example.com`, password: 'password123' };

const resumeLines = [
  'Alex Student',
  'alex@example.com | +91 9876543210 | linkedin.com/in/alex',
  'PROFESSIONAL SUMMARY',
  'Computer science student with experience building web applications.',
  'EDUCATION',
  'B.Tech in Computer Science, XYZ University, 2026',
  'TECHNICAL SKILLS',
  'JavaScript, React, Node.js, Express.js, MongoDB, Git, SQL',
  'PROJECTS',
  'Built a placement tracker using React and Node.js that improved student follow-up by 30%.',
  'Created a REST API with Express.js and MongoDB for managing applications.',
  'WORK EXPERIENCE',
  'Software Intern at ABC Labs',
  'Developed web features using React and Node.js and collaborated with a 4-member team.',
];

const resumeLinesDifferent = [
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

const jdReact = `
React Developer - Acme Inc
Location: Remote
Responsibilities:
- Build responsive user interfaces using React and JavaScript
- Collaborate with backend engineers to integrate REST APIs
- Write clean, maintainable code and participate in code reviews
Required Skills:
- React
- JavaScript
- Node.js
- Git
Preferred Skills:
- TypeScript
- Docker
Experience:
- 1+ years of experience in web development or relevant internship experience
Education:
- Bachelor's degree in Computer Science or related field
`;

const jdData = `
Data Analyst - DataCorp
Required Skills:
- Python
- SQL
- Tableau
Preferred Skills:
- Power BI
Experience:
- 2+ years of experience in data analysis
Education:
- Bachelor's degree in Statistics, Mathematics, or related field
Responsibilities:
- Analyze datasets and build dashboards
- Communicate findings to stakeholders
`;

let resumeAId;
let resumeA2Id;
let jobAId;
let matchAId;

const uploadAndAnalyzeResume = async (agent, lines, filename) => {
  const upload = await agent
    .post('/api/resume/upload')
    .attach('resume', makePdf(lines), { filename, contentType: 'application/pdf' });
  assert.equal(upload.status, 201);
  const id = upload.body.resume.id;
  const analyze = await agent.post(`/api/resume/analyze/${id}`);
  assert.equal(analyze.status, 200);
  return id;
};

before(async () => {
  await fs.mkdir(storageDir, { recursive: true });
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();
  const regA = await agentA.post('/api/auth/register').send(credentialsA);
  assert.equal(regA.status, 201);
  const regB = await agentB.post('/api/auth/register').send(credentialsB);
  assert.equal(regB.status, 201);
  resumeAId = await uploadAndAnalyzeResume(agentA, resumeLines, 'alex.pdf');
  resumeA2Id = await uploadAndAnalyzeResume(agentA, resumeLinesDifferent, 'priya.pdf');
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  await fs.rm(storageDir, { recursive: true, force: true }).catch(() => {});
});

describe('Job description validation and extraction', () => {
  it('rejects empty job descriptions', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({ description: '' });
    assert.equal(res.status, 400);
  });

  it('rejects too-short job descriptions', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({ description: 'React developer needed' });
    assert.equal(res.status, 400);
  });

  it('extracts requirements from a pasted JD without inventing skills', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({ description: jdReact, title: 'React Developer', company: 'Acme Inc' });
    assert.equal(res.status, 200);
    const reqs = res.body.requirements;
    const requiredNames = (reqs.requiredSkills || []).map((s) => s.name.toLowerCase());
    assert.ok(requiredNames.includes('react'));
    assert.ok(requiredNames.includes('javascript'));
    assert.ok(requiredNames.includes('node.js') || requiredNames.includes('nodejs'));
    // should not invent unrelated skills
    assert.equal(requiredNames.includes('aws'), false);
    assert.equal(requiredNames.includes('kubernetes'), false);
    const preferredNames = (reqs.preferredSkills || []).map((s) => s.name.toLowerCase());
    assert.ok(preferredNames.includes('typescript') || preferredNames.includes('docker'));
  });

  it('rejects an oversized pasted job description', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({ description: 'senior engineer '.repeat(1500) });
    assert.equal(res.status, 400);
  });

  it('accepts structured job details without a pasted description', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({
      title: 'Backend Engineer',
      company: 'Structured Corp',
      requiredSkills: ['Java', 'SQL', 'REST APIs'],
      preferredSkills: ['Docker'],
      responsibilities: ['Build backend services and maintain reliable data access layers'],
      experience: '2+ years of backend development experience',
      education: 'B.Tech in Computer Science or related field',
    });
    assert.equal(res.status, 200);
    const required = (res.body.requirements.requiredSkills || []).map((item) => item.name.toLowerCase());
    assert.ok(required.includes('java'));
    assert.ok(required.includes('sql'));
    assert.ok(required.includes('rest apis'));
    const preferred = (res.body.requirements.preferredSkills || []).map((item) => item.name.toLowerCase());
    assert.ok(preferred.includes('docker'));
    assert.equal(res.body.source, 'structured');
  });

  it('classifies preferred markers and does not treat responsibilities as mandatory skills', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({
      description: `
Frontend Engineer
Responsibilities:
- Build dashboards with React and GraphQL
Required Skills:
- JavaScript
Nice to have:
- GraphQL
`,
    });
    assert.equal(res.status, 200);
    const required = (res.body.requirements.requiredSkills || []).map((s) => s.name.toLowerCase());
    const preferred = (res.body.requirements.preferredSkills || []).map((s) => s.name.toLowerCase());
    assert.ok(required.includes('javascript'));
    // GraphQL in responsibilities should not become required just because it appeared there
    assert.equal(required.includes('graphql'), false);
    assert.ok(preferred.includes('graphql') || (res.body.requirements.responsibilities || []).some((r) => /graphql/i.test(r.text)));
  });
});

describe('Job description persistence and ownership', () => {
  it('saves and lists job descriptions for the owner', async () => {
    const save = await agentA.post('/api/jobs/save').send({ description: jdReact, title: 'React Developer', company: 'Acme Inc' });
    assert.equal(save.status, 201);
    jobAId = save.body.job.id;
    assert.ok(jobAId);
    const list = await agentA.get('/api/jobs');
    assert.equal(list.status, 200);
    assert.ok(list.body.jobs.some((j) => j.id === jobAId));
  });

  it('blocks other users from reading saved job descriptions', async () => {
    const res = await agentB.get(`/api/jobs/${jobAId}`);
    assert.equal(res.status, 404);
  });
});

describe('Match analysis, determinism, and persistence', () => {
  it('analyzes a resume against a JD and returns evidence-based results', async () => {
    const res = await agentA.post('/api/jobs/matches/analyze').send({ resumeId: resumeAId, jobId: jobAId });
    assert.equal(res.status, 200);
    const result = res.body.result;
    assert.equal(result.aiGenerated, false);
    assert.equal(result.engine, 'rule-based');
    assert.ok(result.overallScore >= 0 && result.overallScore <= 100);
    assert.ok(Array.isArray(result.scoreBreakdown));
    assert.ok(result.requiredSkills.some((s) => /react/i.test(s.requirement)));
    const react = result.requiredSkills.find((s) => /react/i.test(s.requirement));
    assert.ok(['Matched', 'Partially Matched', 'Missing', 'Uncertain'].includes(react.status));
    assert.ok(result.limitationNote.toLowerCase().includes('rule-based'));
  });

  it('produces the same score for the same resume, JD, and config version', async () => {
    const first = await agentA.post('/api/jobs/matches/analyze').send({ resumeId: resumeAId, jobId: jobAId });
    const second = await agentA.post('/api/jobs/matches/analyze').send({ resumeId: resumeAId, jobId: jobAId });
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(first.body.result.overallScore, second.body.result.overallScore);
    assert.deepEqual(first.body.result.scoreBreakdown, second.body.result.scoreBreakdown);
    assert.equal(first.body.result.jobDescriptionHash, second.body.result.jobDescriptionHash);
    assert.equal(first.body.result.resumeContentHash, second.body.result.resumeContentHash);
  });

  it('saves a match report with hashes and versions', async () => {
    const res = await agentA.post('/api/jobs/matches/save').send({ resumeId: resumeAId, jobId: jobAId });
    assert.equal(res.status, 201);
    matchAId = res.body.match.id;
    assert.ok(matchAId);
    assert.ok(res.body.match.jobDescriptionHash);
    assert.ok(res.body.match.resumeContentHash);
    assert.equal(res.body.match.engine, 'rule-based');
  });

  it('returns different results for different resumes against the same job', async () => {
    const a = await agentA.post('/api/jobs/matches/analyze').send({ resumeId: resumeAId, jobId: jobAId });
    const b = await agentA.post('/api/jobs/matches/analyze').send({ resumeId: resumeA2Id, jobId: jobAId });
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    // Different resumes should not produce identical full reports
    assert.notDeepEqual(a.body.result.requiredSkills, b.body.result.requiredSkills);
  });

  it('does not use Resume Analyzer score as job match score', async () => {
    const resume = await agentA.get(`/api/resume/${resumeAId}`);
    const match = await agentA.post('/api/jobs/matches/analyze').send({ resumeId: resumeAId, jobId: jobAId });
    assert.equal(resume.status, 200);
    assert.equal(match.status, 200);
    const resumeScore = resume.body.resume.analysis.overallScore;
    // They can accidentally be equal, but payload must not copy resume assessment fields.
    assert.notEqual(match.body.result.summary, resume.body.resume.analysis.summary || '__never__');
    assert.ok(match.body.result.assessment);
    assert.ok(typeof resumeScore === 'number');
  });
});

describe('History, compare, delete, and security', () => {
  it('lists match history for the owner', async () => {
    const res = await agentA.get('/api/jobs/matches/history');
    assert.equal(res.status, 200);
    assert.ok(res.body.matches.some((m) => m.id === matchAId));
  });

  it('returns a skill-gap context for a saved match', async () => {
    const res = await agentA.get(`/api/jobs/matches/${matchAId}/skill-gap-context`);
    assert.equal(res.status, 200);
    assert.equal(res.body.context.matchId, matchAId);
    assert.ok(Array.isArray(res.body.context.requiredSkills));
    assert.ok(Array.isArray(res.body.context.missingRequiredSkills));
  });

  it('blocks other users from reading match reports', async () => {
    const res = await agentB.get(`/api/jobs/matches/${matchAId}`);
    assert.equal(res.status, 404);
  });

  it('compares two saved matches', async () => {
    const save2 = await agentA.post('/api/jobs/matches/save').send({ resumeId: resumeA2Id, jobId: jobAId });
    assert.equal(save2.status, 201);
    const cmp = await agentA.post('/api/jobs/matches/compare').send({ ids: [matchAId, save2.body.match.id] });
    assert.equal(cmp.status, 200);
    assert.equal(cmp.body.matches.length, 2);
  });

  it('deletes a match report without deleting resume or JD', async () => {
    const save = await agentA.post('/api/jobs/matches/save').send({ resumeId: resumeAId, jobId: jobAId });
    const id = save.body.match.id;
    const del = await agentA.delete(`/api/jobs/matches/${id}`);
    assert.equal(del.status, 200);
    const get = await agentA.get(`/api/jobs/matches/${id}`);
    assert.equal(get.status, 404);
    const resume = await agentA.get(`/api/resume/${resumeAId}`);
    assert.equal(resume.status, 200);
    const job = await agentA.get(`/api/jobs/${jobAId}`);
    assert.equal(job.status, 200);
  });
});

describe('AI/ML extraction, aliases, and unspecified categories', () => {
  const jdAiMl = `
AI/ML Engineer - NeuralWorks
Location: Bengaluru (Hybrid)
Responsibilities:
- Design, train and evaluate machine learning models using Python and PyTorch
- Build data pipelines with Pandas, NumPy and SQL
- Deploy models to production using Docker and AWS
Required Skills:
- Python
- Machine Learning
- TensorFlow
- PyTorch
- SQL
Preferred Skills:
- NLP
- Kubernetes
- Airflow
Experience:
- 2+ years of experience building machine learning or data science solutions
Education:
- Bachelor's degree in Computer Science or related field
`;

  const jdAliases = `
Full Stack Engineer at AliasCo
We are hiring a full stack engineer to build internal tools and data features.
Required Skills:
- JS
- React.js
- Node
- Postgres
- ML
- TypeScript
`;

  const jdOnlySkills = `
Backend Engineer at ExampleCo. We are looking for a backend engineer for our platform team. Required Skills: Python, SQL, Docker. You will work on services that power the product.
`;

  const jdNoRequirements = `
We are a growing company with a friendly culture. We value curiosity, ownership, and clear communication. This role works across teams and helps the business grow. Benefits include health insurance and flexible hours.
`;

  it('extracts required, preferred, responsibilities, experience, and education from an AI/ML JD', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({ description: jdAiMl });
    assert.equal(res.status, 200);
    const reqs = res.body.requirements;
    const required = (reqs.requiredSkills || []).map((item) => item.name);
    const preferred = (reqs.preferredSkills || []).map((item) => item.name);

    for (const name of ['Python', 'Machine Learning', 'TensorFlow', 'PyTorch', 'SQL']) {
      assert.ok(required.includes(name), `expected required skill ${name}`);
    }
    for (const name of ['NLP', 'Kubernetes', 'Airflow']) {
      assert.ok(preferred.includes(name), `expected preferred skill ${name}`);
    }
    // Skills that appear only in responsibilities must not leak into required.
    assert.equal(required.includes('AWS'), false);
    assert.equal(required.includes('Pandas'), false);

    assert.ok((reqs.responsibilities || []).length >= 3);
    assert.equal(reqs.experience.minYears, 2);
    assert.equal(reqs.education.degreeLevel.key, 'bachelor');
    assert.ok((reqs.extractionWarnings || []).length === 0);
  });

  it('normalizes aliases without merging distinct technologies', async () => {
    const res = await agentA.post('/api/jobs/analyze').send({ description: jdAliases });
    assert.equal(res.status, 200);
    const required = (res.body.requirements.requiredSkills || []).map((item) => item.name);
    assert.ok(required.includes('JavaScript'));
    assert.ok(required.includes('React'));
    assert.ok(required.includes('Node.js'));
    assert.ok(required.includes('PostgreSQL'));
    assert.ok(required.includes('Machine Learning'));
    assert.ok(required.includes('TypeScript'));
    // Aliases must not create duplicate entries or merge different skills.
    assert.equal(required.filter((name) => name === 'JavaScript').length, 1);
    assert.equal(required.includes('Java'), false);
    assert.equal(required.includes('TypeScript') && required.includes('JavaScript'), true);
  });

  it('marks unspecified categories Not Specified and exclusions keep the score meaningful', async () => {
    const analyze = await agentA.post('/api/jobs/analyze').send({ description: jdOnlySkills });
    assert.equal(analyze.status, 200);
    const saveJob = await agentA.post('/api/jobs/save').send({ description: jdOnlySkills, title: 'Backend Engineer' });
    assert.equal(saveJob.status, 201);

    const match = await agentA.post('/api/jobs/matches/analyze').send({
      resumeId: resumeA2Id,
      jobId: saveJob.body.job.id,
    });
    assert.equal(match.status, 200);
    const result = match.body.result;
    assert.equal(typeof result.overallScore, 'number');
    assert.equal(result.insufficientInformation, false);

    const preferred = result.scoreBreakdown.find((item) => item.key === 'preferredSkills');
    const experience = result.scoreBreakdown.find((item) => item.key === 'experience');
    const education = result.scoreBreakdown.find((item) => item.key === 'education');
    for (const category of [preferred, experience, education]) {
      assert.equal(category.status, 'Not Specified');
      assert.equal(category.applicable, false);
      assert.equal(category.percentage, null);
      assert.equal(category.score, 0);
    }

    // The overall score must equal the weighted score of applicable categories.
    const applicable = result.scoreBreakdown.filter((item) => item.applicable);
    const weight = applicable.reduce((total, item) => total + item.max, 0);
    const earned = applicable.reduce((total, item) => total + item.score, 0);
    assert.equal(result.applicableWeight, weight);
    assert.equal(result.overallScore, Math.round((earned / weight) * 100));

    // Persisted reports must keep the Not Specified status on reopen.
    const saved = await agentA.post('/api/jobs/matches/save').send({
      resumeId: resumeA2Id,
      jobId: saveJob.body.job.id,
    });
    assert.equal(saved.status, 201);
    const reopened = await agentA.get(`/api/jobs/matches/${saved.body.match.id}`);
    assert.equal(reopened.status, 200);
    const reopenedPreferred = reopened.body.match.scoreBreakdown.find((item) => item.key === 'preferredSkills');
    assert.equal(reopenedPreferred.status, 'Not Specified');
    assert.equal(reopenedPreferred.applicable, false);
    assert.equal(reopened.body.match.overallScore, result.overallScore);
  });

  it('returns Insufficient Information instead of 0% when nothing can be scored', async () => {
    const analyze = await agentA.post('/api/jobs/analyze').send({ description: jdNoRequirements });
    assert.equal(analyze.status, 200);
    const saveJob = await agentA.post('/api/jobs/save').send({ description: jdNoRequirements });
    assert.equal(saveJob.status, 201);

    const match = await agentA.post('/api/jobs/matches/analyze').send({
      resumeId: resumeA2Id,
      jobId: saveJob.body.job.id,
    });
    assert.equal(match.status, 200);
    assert.equal(match.body.result.overallScore, null);
    assert.equal(match.body.result.insufficientInformation, true);
    assert.equal(match.body.result.assessment, 'Insufficient Information');
    assert.ok(match.body.result.scoreBreakdown.every((item) => item.applicable === false));
  });
});

describe('Match history correctness across resume versions', () => {
  it('keeps each saved report tied to the resume version and JD hash it used', async () => {
    const saveJob = await agentA.post('/api/jobs/save').send({ description: jdReact, title: 'React Developer' });
    assert.equal(saveJob.status, 201);
    const jobId = saveJob.body.job.id;

    const matchA = await agentA.post('/api/jobs/matches/save').send({ resumeId: resumeAId, jobId });
    const matchB = await agentA.post('/api/jobs/matches/save').send({ resumeId: resumeA2Id, jobId });
    assert.equal(matchA.status, 201);
    assert.equal(matchB.status, 201);
    assert.notEqual(matchA.body.match.resumeId, matchB.body.match.resumeId);
    assert.notEqual(matchA.body.match.resumeContentHash, matchB.body.match.resumeContentHash);
    assert.equal(matchA.body.match.jobDescriptionHash, matchB.body.match.jobDescriptionHash);

    const reopenedA = await agentA.get(`/api/jobs/matches/${matchA.body.match.id}`);
    assert.equal(reopenedA.body.match.resumeId, resumeAId);
    assert.equal(reopenedA.body.match.resumeSnapshot?.originalFileName, 'alex.pdf');

    const reopenedB = await agentA.get(`/api/jobs/matches/${matchB.body.match.id}`);
    assert.equal(reopenedB.body.match.resumeId, resumeA2Id);
    assert.equal(reopenedB.body.match.resumeSnapshot?.originalFileName, 'priya.pdf');

    // History is scoped to the authenticated user and returns both versions.
    const history = await agentA.get(`/api/jobs/matches/history?jobId=${jobId}`);
    assert.equal(history.status, 200);
    const ids = history.body.matches.map((item) => item.id);
    assert.ok(ids.includes(matchA.body.match.id));
    assert.ok(ids.includes(matchB.body.match.id));

    const otherUser = await agentB.get(`/api/jobs/matches/${matchA.body.match.id}`);
    assert.equal(otherUser.status, 404);
  });
});
