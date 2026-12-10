/**
 * Resume Analyzer integration tests.
 * Uses the real Express app and a real MongoDB instance. Test data is created
 * in an isolated database and dropped on completion.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { makePdf, makeDocx } from './fixtures.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test_resume';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Resume } = await import('../models/Resume.js');
const { default: JobMatch } = await import('../models/JobMatch.js');
const { default: SkillGapAnalysis } = await import('../models/SkillGapAnalysis.js');

const stamp = Date.now();
const studentA = request.agent(app);
const studentB = request.agent(app);

const credentialsA = {
  name: 'Student A',
  email: `student.a.${stamp}@example.com`,
  password: 'password123',
};
const credentialsB = {
  name: 'Student B',
  email: `student.b.${stamp}@example.com`,
  password: 'password123',
};

const goodLines = [
  'Alex Student',
  'student.a@example.com | +91 9876543210 | linkedin.com/in/alex',
  'PROFESSIONAL SUMMARY',
  'Computer science student with experience building full-stack web applications and data projects.',
  'EDUCATION',
  'B.Tech in Computer Science, XYZ University, 2026',
  'TECHNICAL SKILLS',
  'Java, Python, JavaScript, React, Node.js, Express.js, MongoDB, SQL, Docker, Git, Pandas, NumPy',
  'SOFT SKILLS',
  'Communication, Teamwork, Leadership',
  'PROJECTS',
  'Built a placement tracker using React and Node.js that improved student follow-up by 30%.',
  'Created a data analysis dashboard with Python, Pandas and NumPy to analyze 500 student records.',
  'WORK EXPERIENCE',
  'Intern - Software Developer at ABC Labs',
  'Developed REST APIs and automated reporting, reducing manual work by 20%.',
  'CERTIFICATIONS',
  'AWS Cloud Practitioner',
  'ACHIEVEMENTS',
  'Won a college hackathon for building a machine learning prototype.',
];

const resumeALines = [
  'Aarav Java',
  'aarav@example.com | +91 9000000001',
  'SUMMARY',
  'Backend-focused computer science student building reliable server-side applications.',
  'EDUCATION',
  'B.Tech in Computer Science, Alpha University, 2025',
  'TECHNICAL SKILLS',
  'Java, SQL, Spring Boot, MySQL, Git',
  'PROJECTS',
  'Built a library management service with Java and SQL that reduced manual record handling for a small team.',
  'WORK EXPERIENCE',
  'Software Intern at Northwind',
  'Developed Java services and optimized SQL queries, reducing report generation time by 25%.',
];

const resumeBLines = [
  'Bhavya React',
  'bhavya@example.com | +91 9000000002',
  'SUMMARY',
  'Frontend-focused computer science student building accessible web interfaces.',
  'EDUCATION',
  'B.Tech in Information Technology, Beta Institute, 2026',
  'TECHNICAL SKILLS',
  'Python, React, JavaScript, Node.js, MongoDB, Git',
  'PROJECTS',
  'Built an event listing interface with React that helped 200 students find campus events.',
  'INTERNSHIPS',
  'Frontend Intern at Beta Labs',
  'Implemented reusable React components and collaborated with a 3-member design team.',
];

const incompleteEducationLines = [
  'Chirag Student',
  'chirag@example.com | +91 9000000003',
  'PROFESSIONAL SUMMARY',
  'Computer science student focused on backend services and database work.',
  'EDUCATION',
  'B.Tech in Computer Science',
  'TECHNICAL SKILLS',
  'Java, SQL, Git',
  'PROJECTS',
  'Built a small inventory API with Java and SQL, documenting endpoints and testing each route.',
];

const completeEducationLines = [
  'Diya Student',
  'diya@example.com | +91 9000000004',
  'PROFESSIONAL SUMMARY',
  'Computer science student focused on backend services and database work.',
  'EDUCATION',
  'B.Tech in Computer Science, Delta University, 2026',
  'TECHNICAL SKILLS',
  'Python, MongoDB, Git',
  'PROJECTS',
  'Built a small inventory API with Python and MongoDB, documenting endpoints and testing each route.',
];

let uploadedId;
let uploadedDocxId;

const uploadPdf = async (agent, lines, filename) => {
  const upload = await agent
    .post('/api/resume/upload')
    .attach('resume', makePdf(lines), { filename, contentType: 'application/pdf' });
  assert.equal(upload.status, 201);
  return upload.body.resume;
};

const uploadAndAnalyze = async (agent, lines, filename) => {
  const resume = await uploadPdf(agent, lines, filename);
  const analysis = await agent.post(`/api/resume/analyze/${resume.id}`);
  assert.equal(analysis.status, 200);
  return { id: resume.id, resume, analysis: analysis.body.analysis };
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  const regA = await studentA.post('/api/auth/register').send(credentialsA);
  assert.equal(regA.status, 201);
  const regB = await studentB.post('/api/auth/register').send(credentialsB);
  assert.equal(regB.status, 201);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Upload validation and auth', () => {
  it('rejects unauthenticated upload', async () => {
    const pdf = makePdf(goodLines);
    const res = await request(app)
      .post('/api/resume/upload')
      .attach('resume', pdf, 'resume.pdf');
    assert.equal(res.status, 401);
  });

  it('rejects unsupported file types', async () => {
    const res = await studentA
      .post('/api/resume/upload')
      .attach('resume', Buffer.from('hello world'), { filename: 'resume.txt', contentType: 'text/plain' });
    assert.equal(res.status, 400);
  });

  it('rejects a DOCX-disguised extension with bad content', async () => {
    const res = await studentA
      .post('/api/resume/upload')
      .attach('resume', Buffer.from('%PDF-1.4 fake pdf content'), { filename: 'resume.docx', contentType: 'application/pdf' });
    assert.equal(res.status, 400);
  });

  it('rejects a fake PDF signature with unreadable content', async () => {
    const corrupt = Buffer.from(`%PDF-1.4\n${'not a real pdf body '.repeat(40)}`, 'latin1');
    const res = await studentA
      .post('/api/resume/upload')
      .attach('resume', corrupt, { filename: 'corrupt.pdf', contentType: 'application/pdf' });
    assert.equal([400, 422].includes(res.status), true);
  });

  it('rejects a valid but text-free PDF without inventing content', async () => {
    const blank = makePdf([]);
    const res = await studentA
      .post('/api/resume/upload')
      .attach('resume', blank, { filename: 'blank.pdf', contentType: 'application/pdf' });
    assert.equal(res.status, 422);
  });

  it('rejects oversized files', async () => {
    const big = Buffer.alloc(5 * 1024 * 1024 + 1, 0x41);
    const res = await studentA
      .post('/api/resume/upload')
      .attach('resume', big, { filename: 'big.pdf', contentType: 'application/pdf' });
    assert.equal([400, 413].includes(res.status), true);
  });

  it('protects every resume endpoint', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    const other = new mongoose.Types.ObjectId().toString();
    const calls = [
      request(app).get('/api/resume/me'),
      request(app).get('/api/resume/history'),
      request(app).get(`/api/resume/${id}`),
      request(app).post(`/api/resume/analyze/${id}`),
      request(app).put(`/api/resume/${id}/reanalyze`),
      request(app).delete(`/api/resume/${id}`),
      request(app).patch(`/api/resume/${id}/checklist/task-1`).send({ done: true }),
      request(app).get(`/api/resume/compare/${id}/${other}`),
    ];
    const responses = await Promise.all(calls);
    responses.forEach((res) => assert.equal(res.status, 401));
  });

  it('rejects a malformed resume identifier for an authenticated user', async () => {
    const res = await studentA.get('/api/resume/not-a-valid-id');
    assert.equal(res.status, 400);
  });
});

describe('PDF upload, extraction and analysis', () => {
  it('uploads a valid PDF and extracts text', async () => {
    const resume = await uploadPdf(studentA, goodLines, 'alex-resume.pdf');
    assert.ok(resume.id);
    assert.equal(resume.analysisStatus, 'uploaded');
    uploadedId = resume.id;

    const stored = await Resume.findById(uploadedId);
    assert.ok(stored);
    assert.match(stored.extractedText, /PROFESSIONAL SUMMARY/);
    assert.match(stored.extractedText, /React/);
    assert.ok(stored.storedFileName.endsWith('.pdf'));
    assert.match(stored.contentHash, /^[a-f0-9]{64}$/);
  });

  it('analyzes the uploaded resume and produces an explainable score', async () => {
    const res = await studentA.post(`/api/resume/analyze/${uploadedId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.analysis.engine, 'rule-based');
    assert.equal(res.body.analysis.aiGenerated, false);
    assert.ok(res.body.analysis.overallScore >= 60);
    assert.ok(Array.isArray(res.body.analysis.scoreBreakdown));
    assert.equal(res.body.analysis.scoreBreakdown.length, 4);
    assert.equal(
      res.body.analysis.scoreBreakdown.reduce((total, item) => total + item.max, 0),
      100
    );
    assert.equal(
      res.body.analysis.scoreBreakdown.reduce((total, item) => total + item.score, 0),
      res.body.analysis.overallScore
    );
    assert.ok(res.body.analysis.overallScore >= 0 && res.body.analysis.overallScore <= 100);
    assert.match(res.body.analysis.limitationNote, /not an actual ATS vendor score/i);
    assert.match(res.body.analysis.limitationNote, /not an AI-generated result/i);
    assert.ok(res.body.analysis.overallScore === 98 || res.body.analysis.overallScore >= 60);
    assert.ok(res.body.analysis.strengths.length > 0);
    assert.ok(res.body.analysis.recommendations.length > 0);
    assert.match(res.body.analysis.recommendations.join(' '), /genuinely/i);
    assert.ok(Array.isArray(res.body.analysis.findings));
    assert.ok(Array.isArray(res.body.analysis.missingElementDetails));
    assert.ok(Array.isArray(res.body.analysis.recommendationDetails));
    assert.ok(Array.isArray(res.body.analysis.sectionDetails));
    assert.ok(Array.isArray(res.body.analysis.checklist));
    assert.ok(res.body.analysis.version);
    assert.ok(res.body.analysis.configVersion);
    assert.match(res.body.analysis.contentHash, /^[a-f0-9]{64}$/);

    const stored = await Resume.findById(uploadedId);
    const skillsByGroup = stored.detectedSkills.reduce((groups, skill) => {
      groups[skill.group] = groups[skill.group] || [];
      groups[skill.group].push(skill);
      return groups;
    }, {});
    assert.ok(skillsByGroup.programming.some((skill) => skill.canonical === 'Python'));
    assert.ok(skillsByGroup.frameworks.some((skill) => skill.canonical === 'React'));
    assert.ok(skillsByGroup.databases.some((skill) => skill.canonical === 'MongoDB'));
    assert.ok(skillsByGroup.soft.some((skill) => skill.canonical === 'Communication'));
    assert.ok(stored.detectedSkills.every((skill) => skill.evidence.length > 0));

    const sectionByKey = Object.fromEntries(stored.detectedSections.map((s) => [s.key, s]));
    ['contact', 'summary', 'education', 'technicalSkills', 'softSkills', 'projects', 'experience', 'certifications', 'achievements'].forEach(
      (key) => assert.equal(sectionByKey[key]?.detected, true, `${key} should be detected`)
    );
    ['internships', 'publications', 'additional'].forEach((key) => {
      assert.equal(sectionByKey[key]?.detected, false, `${key} must not be invented`);
      assert.equal(sectionByKey[key]?.evidence, '');
    });
  });

  it('keeps sparse resumes free of fabricated sections and skills', async () => {
    const sparse = makePdf([
      'Sam Sparse',
      'sam.sparse@example.com',
      'OBJECTIVE',
      'A student looking for an opportunity to learn and contribute.',
    ]);
    const upload = await studentA
      .post('/api/resume/upload')
      .attach('resume', sparse, { filename: 'sparse.pdf', contentType: 'application/pdf' });
    assert.equal(upload.status, 201);

    const analyzed = await studentA.post(`/api/resume/analyze/${upload.body.resume.id}`);
    assert.equal(analyzed.status, 200);

    const stored = await Resume.findById(upload.body.resume.id);
    assert.equal(stored.detectedSkills.length, 0);
    assert.ok(stored.analysis.missingElements.some((item) => /education/i.test(item)));
    assert.ok(stored.analysis.missingElements.some((item) => /technical skills/i.test(item)));

    const sectionByKey = Object.fromEntries(stored.detectedSections.map((s) => [s.key, s]));
    assert.equal(sectionByKey.education.detected, false);
    assert.equal(sectionByKey.projects.detected, false);
    assert.equal(sectionByKey.education.evidence, '');
    assert.equal(sectionByKey.projects.evidence, '');
  });

  it('saves analysis to MongoDB and supports history', async () => {
    const history = await studentA.get('/api/resume/history');
    assert.equal(history.status, 200);
    assert.ok(history.body.resumes.some((r) => r.id === uploadedId));
    assert.ok(history.body.resumes[0].score !== null);
    assert.ok(history.body.resumes[0].analysisVersion);
    assert.ok(history.body.resumes[0].contentHash);
  });

  it('stores files privately with safe names and no public URL', async () => {
    const pdf = makePdf(goodLines);
    const res = await studentA
      .post('/api/resume/upload')
      .attach('resume', pdf, { filename: '..\\..\\private\\Alex Resume.pdf', contentType: 'application/pdf' });
    assert.equal(res.status, 201);
    assert.doesNotMatch(res.body.resume.originalFileName, /[\\/]/);
    assert.doesNotMatch(res.body.resume.originalFileName, /\.\./);

    const stored = await Resume.findById(res.body.resume.id);
    assert.match(stored.storedFileName, /^[0-9a-f]{24}-[0-9a-f-]{36}\.pdf$/i);
    assert.doesNotMatch(stored.storedFileName, /[\\/]/);

    const publicAttempt = await request(app).get(`/storage/${stored.storedFileName}`);
    assert.equal(publicAttempt.status, 404);
    const unauthenticated = await request(app).get(`/api/resume/${stored._id}`);
    assert.equal(unauthenticated.status, 401);

    const ownerDetail = await studentA.get(`/api/resume/${stored._id}`);
    assert.equal(ownerDetail.status, 200);
    assert.equal(ownerDetail.body.resume.storedFileName, undefined);
    assert.equal(ownerDetail.body.resume.extractedText, undefined);
  });
});

describe('Deterministic scoring and reanalysis', () => {
  it('returns the same score for repeated analyses of identical content', async () => {
    const first = await studentA.post(`/api/resume/analyze/${uploadedId}`);
    assert.equal(first.status, 200);
    const baseline = first.body.analysis.overallScore;

    for (let index = 0; index < 4; index += 1) {
      const rerun = await studentA.put(`/api/resume/${uploadedId}/reanalyze`);
      assert.equal(rerun.status, 200);
      assert.equal(rerun.body.analysis.overallScore, baseline);
      assert.equal(rerun.body.analysis.contentHash, first.body.analysis.contentHash);
      assert.equal(rerun.body.analysis.version, first.body.analysis.version);
    }

    const saved = await studentA.get(`/api/resume/${uploadedId}`);
    assert.equal(saved.body.resume.analysis.overallScore, baseline);
  });

  it('keeps the same score when identical content is uploaded again', async () => {
    const first = await studentA.get(`/api/resume/${uploadedId}`);
    const second = await uploadAndAnalyze(studentA, goodLines, 'alex-resume-copy.pdf');
    assert.equal(second.analysis.overallScore, first.body.resume.analysis.overallScore);
    assert.equal(second.analysis.contentHash, first.body.resume.analysis.contentHash);
    assert.notEqual(second.id, uploadedId);
  });

  it('calculates a different score for genuinely different content', async () => {
    const a = await uploadAndAnalyze(studentA, resumeALines, 'aarav-java.pdf');
    const b = await uploadAndAnalyze(studentA, resumeBLines, 'bhavya-react.pdf');
    assert.notEqual(a.analysis.overallScore, b.analysis.overallScore);
    assert.notEqual(a.analysis.contentHash, b.analysis.contentHash);
  });
});

describe('Resume-specific reports', () => {
  it('produces different skills, findings and recommendations for different resumes', async () => {
    const a = await uploadAndAnalyze(studentA, resumeALines, 'report-a.pdf');
    const b = await uploadAndAnalyze(studentA, resumeBLines, 'report-b.pdf');

    const aSkills = (await Resume.findById(a.id)).detectedSkills.map((skill) => skill.canonical);
    const bSkills = (await Resume.findById(b.id)).detectedSkills.map((skill) => skill.canonical);

    assert.ok(aSkills.includes('Java'));
    assert.ok(aSkills.includes('SQL'));
    assert.equal(aSkills.includes('Python'), false);
    assert.equal(aSkills.includes('React'), false);

    assert.ok(bSkills.includes('Python'));
    assert.ok(bSkills.includes('React'));
    assert.equal(bSkills.includes('Java'), false);

    const aFindingTitles = a.analysis.findings.map((item) => item.title);
    const bFindingTitles = b.analysis.findings.map((item) => item.title);
    assert.notDeepEqual(aFindingTitles, bFindingTitles);

    const aActions = a.analysis.recommendationDetails.map((item) => item.action);
    const bActions = b.analysis.recommendationDetails.map((item) => item.action);
    assert.notDeepEqual(aActions, bActions);

    assert.ok(a.analysis.sectionDetails.some((item) => item.key === 'projects'));
    assert.ok(b.analysis.sectionDetails.some((item) => item.key === 'internships'));
  });

  it('returns the requested resume by id, not the latest report', async () => {
    const first = await uploadAndAnalyze(studentA, resumeALines, 'older-version.pdf');
    await uploadAndAnalyze(studentA, resumeBLines, 'newer-version.pdf');

    const detail = await studentA.get(`/api/resume/${first.id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.resume.originalFileName, 'older-version.pdf');
    assert.equal(detail.body.resume.analysis.overallScore, first.analysis.overallScore);
  });
});

describe('Recommendations and missing elements', () => {
  it('flags incomplete education when the degree exists without institution and year', async () => {
    const { analysis } = await uploadAndAnalyze(studentA, incompleteEducationLines, 'incomplete-education.pdf');
    assert.ok(
      analysis.findings.some((item) => /Education details are incomplete/i.test(item.title)),
      'incomplete education finding must be generated'
    );
    assert.ok(
      analysis.missingElementDetails.some(
        (item) => item.key === 'education' && item.status === 'incomplete' && /institution/i.test(item.missing)
      )
    );
  });

  it('does not generate the incomplete-education finding for complete education details', async () => {
    const { analysis } = await uploadAndAnalyze(studentA, completeEducationLines, 'complete-education.pdf');
    assert.equal(
      analysis.findings.some((item) => /Education details are incomplete/i.test(item.title)),
      false
    );
    assert.equal(
      analysis.missingElementDetails.find((item) => item.key === 'education')?.status,
      'present'
    );
  });

  it('separates essential gaps from optional additions', async () => {
    const { analysis } = await uploadAndAnalyze(studentA, completeEducationLines, 'essential-sections.pdf');
    assert.equal(analysis.missingElements.length, 0);
    assert.ok(analysis.missingElementDetails.every((item) => item.status === 'present'));
    assert.ok(Array.isArray(analysis.optionalElements));
  });
});

describe('Checklist and comparison', () => {
  it('persists checklist progress and preserves it across reanalysis', async () => {
    const { id, analysis } = await uploadAndAnalyze(studentA, incompleteEducationLines, 'checklist.pdf');
    assert.ok(analysis.checklist.length > 0);
    const task = analysis.checklist[0];

    const update = await studentA.patch(`/api/resume/${id}/checklist/${task.id}`).send({ done: true });
    assert.equal(update.status, 200);
    assert.equal(update.body.checklist.find((item) => item.id === task.id)?.done, true);

    const saved = await studentA.get(`/api/resume/${id}`);
    assert.equal(
      saved.body.resume.analysis.checklist.find((item) => item.id === task.id)?.done,
      true
    );

    const rerun = await studentA.put(`/api/resume/${id}/reanalyze`);
    assert.equal(rerun.status, 200);
    const after = rerun.body.analysis.checklist.find((item) => item.id === task.id);
    assert.ok(after, 'existing task should be reconciled, not duplicated');
    assert.equal(after.done, true);
    assert.equal(
      rerun.body.analysis.checklist.filter((item) => item.id === task.id).length,
      1
    );
  });

  it('compares two saved versions using real reports', async () => {
    const older = await uploadAndAnalyze(studentA, incompleteEducationLines, 'compare-old.pdf');
    const newer = await uploadAndAnalyze(studentA, completeEducationLines, 'compare-new.pdf');

    const res = await studentA.get(`/api/resume/compare/${older.id}/${newer.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.comparison.algorithmComparable, true);
    assert.equal(res.body.comparison.sameContent, false);
    assert.equal(
      res.body.comparison.scoreChange,
      newer.analysis.overallScore - older.analysis.overallScore
    );
    assert.ok(res.body.comparison.categoryChanges.length === 4);
    assert.ok(res.body.comparison.resolvedFindings.length > 0);
  });

  it('reports no content changes for identical re-uploads', async () => {
    const first = await uploadAndAnalyze(studentA, resumeALines, 'same-one.pdf');
    const second = await uploadAndAnalyze(studentA, resumeALines, 'same-two.pdf');
    const res = await studentA.get(`/api/resume/compare/${first.id}/${second.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.comparison.sameContent, true);
    assert.equal(res.body.comparison.scoreChange, 0);
  });
});

describe('DOCX, ownership, and deletion', () => {
  it('uploads and analyzes a valid DOCX', async () => {
    const docx = await makeDocx(goodLines);
    const upload = await studentA
      .post('/api/resume/upload')
      .attach('resume', docx, {
        filename: 'alex.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
    assert.equal(upload.status, 201);
    uploadedDocxId = upload.body.resume.id;

    const analysis = await studentA.post(`/api/resume/analyze/${uploadedDocxId}`);
    assert.equal(analysis.status, 200);
    assert.ok(analysis.body.analysis.overallScore >= 60);
  });

  it('prevents another user from accessing, comparing or deleting the resume', async () => {
    const getRes = await studentB.get(`/api/resume/${uploadedId}`);
    assert.equal(getRes.status, 404);
    const deleteRes = await studentB.delete(`/api/resume/${uploadedId}`);
    assert.equal(deleteRes.status, 404);
    const checklistRes = await studentB
      .patch(`/api/resume/${uploadedId}/checklist/task-1`)
      .send({ done: true });
    assert.equal(checklistRes.status, 404);

    const other = await uploadAndAnalyze(studentB, resumeBLines, 'student-b.pdf');
    const compareRes = await studentA.get(`/api/resume/compare/${uploadedId}/${other.id}`);
    assert.equal(compareRes.status, 404);
  });

  it('deletes the resume record, stored file and reports derived from it', async () => {
    const owner = await User.findOne({ email: credentialsA.email });
    assert.ok(owner);

    // Reports are tied to the resume version that produced them.
    const jobDescriptionId = new mongoose.Types.ObjectId();
    await JobMatch.create({
      user: owner._id,
      resume: uploadedDocxId,
      jobDescription: jobDescriptionId,
      jobTitle: 'Deleted with resume',
    });
    await SkillGapAnalysis.create({
      user: owner._id,
      resume: uploadedDocxId,
      targetRole: 'Backend Engineer',
    });

    const del = await studentA.delete(`/api/resume/${uploadedDocxId}`);
    assert.equal(del.status, 200);
    const get = await studentA.get(`/api/resume/${uploadedDocxId}`);
    assert.equal(get.status, 404);

    assert.equal(await JobMatch.countDocuments({ resume: uploadedDocxId }), 0);
    assert.equal(await SkillGapAnalysis.countDocuments({ resume: uploadedDocxId }), 0);

    // Unrelated records are untouched.
    assert.ok(await Resume.countDocuments({ _id: uploadedId }));
  });
});

describe('Resume Builder removal', () => {
  it('no longer exposes the builder analysis endpoint', async () => {
    const res = await studentA.post('/api/resume/from-builder').send({
      personal: { name: 'Alex Student', email: 'alex@example.com' },
      summary: 'Builder payload should not be accepted anymore.',
      skills: ['React'],
    });
    assert.equal(res.status, 404);
  });
});

describe('Analysis quality and persistence', () => {
  it('normalizes duplicate skill spellings from uploaded text', async () => {
    const { id } = await uploadAndAnalyze(
      studentA,
      [
        'Alex Student',
        'alex@example.com | +91 9876543210',
        'PROFESSIONAL SUMMARY',
        'Computer science student focused on full-stack development and practical data projects.',
        'EDUCATION',
        'B.Tech in Computer Science, XYZ University, 2022 - 2026',
        'TECHNICAL SKILLS',
        'React, React.js, react, Node.js, Node JS, MongoDB, Communication',
        'WORK EXPERIENCE',
        'Software Intern at ABC Labs, Summer 2025',
        'Built internal tools with React and Node.js.',
        'PROJECTS',
        'CareerX',
        'Built a career platform that improved tracking by 25%.',
      ],
      'skills.pdf'
    );

    const stored = await Resume.findById(id);
    const reactSkills = stored.detectedSkills.filter((skill) => skill.canonical === 'React');
    const nodeSkills = stored.detectedSkills.filter((skill) => skill.canonical === 'Node.js');
    assert.equal(reactSkills.length, 1);
    assert.equal(nodeSkills.length, 1);
    assert.ok(stored.detectedSkills.some((skill) => skill.canonical === 'Communication'));

    const sectionByKey = Object.fromEntries(stored.detectedSections.map((s) => [s.key, s]));
    assert.equal(sectionByKey.education.detected, true);
    assert.equal(sectionByKey.experience.detected, true);
    assert.equal(sectionByKey.projects.detected, true);
  });

  it('reports realistic metrics, evidence-based soft skills and optional additions', async () => {
    const { analysis } = await uploadAndAnalyze(
      studentA,
      [
        'Riya Student',
        'riya@example.com | +91 9876543210',
        'PROFESSIONAL SUMMARY',
        'Computer science student who collaborated with a 4-member team on data projects.',
        'EDUCATION',
        'B.Tech in Computer Science, XYZ University, 2026, CGPA 8.5',
        'TECHNICAL SKILLS',
        'Python, React, MongoDB, Git, SQL',
        'PROJECTS',
        'Data Dashboard',
        'Analyzed 500 records with Python and improved reporting speed by 30%.',
        'WORK EXPERIENCE',
        'Software Intern at ABC Labs',
        'Mentored 2 juniors and presented weekly progress.',
      ],
      'metrics.pdf'
    );

    const examples = analysis.contentMetrics.measurableExamples.join(' ');
    assert.match(examples, /30%/);
    assert.match(examples, /500 records/);
    assert.match(examples, /CGPA 8\.5/);
    assert.ok(analysis.contentMetrics.softSkillNames.includes('Teamwork'));
    assert.ok(analysis.contentMetrics.softSkillNames.includes('Leadership'));
    assert.equal(analysis.findings.some((item) => /measurable/i.test(item.title)), false);
    assert.ok(analysis.optionalElements.some((item) => /certifications/i.test(item)));
  });

  it('explains absent soft-skill evidence without inventing it', async () => {
    const { analysis } = await uploadAndAnalyze(
      studentA,
      [
        'Kiran Student',
        'kiran@example.com | +91 9876543211',
        'PROFESSIONAL SUMMARY',
        'Computer science student focused on backend development.',
        'EDUCATION',
        'B.Tech in Computer Science, XYZ University, 2026',
        'TECHNICAL SKILLS',
        'Python, SQL',
        'PROJECTS',
        'API',
        'Built a REST API with Python.',
      ],
      'no-soft.pdf'
    );

    assert.equal(analysis.contentMetrics.softSkills, 0);
    assert.ok(analysis.findings.some((item) => /soft-skill/i.test(item.title)));
    assert.ok(analysis.recommendations.some((item) => /genuinely|leave this out/i.test(item)));
  });

  it('persists the latest resume after reconnect', async () => {
    await mongoose.disconnect();
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    const latest = await studentA.get('/api/resume/me');
    assert.equal(latest.status, 200);
    assert.ok(latest.body.resume?._id || latest.body.resume?.id);
  });
});
