/**
 * Module 5 · Student feedback tests.
 *
 * Verifies student-owned submissions, duplicate protection, admin listing and
 * filters, review workflow and real aggregate analytics.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test_feedback';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Feedback } = await import('../models/Feedback.js');

const stamp = Date.now();
const admin = {
  name: 'Feedback Admin',
  email: `feedback.admin.${stamp}@careerx.test`,
  password: 'adminpass123',
};
const students = [
  {
    name: 'Meera Nair',
    email: `meera.feedback.${stamp}@careerx.test`,
    password: 'password123',
  },
  {
    name: 'Rohan Gupta',
    email: `rohan.feedback.${stamp}@careerx.test`,
    password: 'password123',
  },
];

const adminAgent = request.agent(app);
const studentAAgent = request.agent(app);
const studentBAgent = request.agent(app);
let feedbackId = '';

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  await User.create({ ...admin, role: 'admin', status: 'active' });
  for (const student of students) {
    await User.create({ ...student, role: 'student', status: 'active' });
  }

  for (const [agent, student] of [
    [adminAgent, admin],
    [studentAAgent, students[0]],
    [studentBAgent, students[1]],
  ]) {
    const login = await agent
      .post('/api/auth/login')
      .send({ email: student.email, password: student.password });
    assert.equal(login.status, 200, JSON.stringify(login.body));
  }
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Student feedback', () => {
  it('accepts a valid feedback submission linked to the signed-in student', async () => {
    const res = await studentAAgent.post('/api/feedback').send({
      rating: 5,
      message: 'The resume analyzer feedback was clear and useful.',
      category: 'resume',
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.success, true);
    assert.equal(res.body.feedback.rating, 5);
    assert.equal(res.body.feedback.status, 'new');
    feedbackId = res.body.feedback.id;

    const stored = await Feedback.findById(feedbackId).lean();
    assert.ok(stored);
    assert.ok(stored.student);
  });

  it('prevents accidental duplicate submissions', async () => {
    const res = await studentAAgent.post('/api/feedback').send({
      rating: 5,
      message: 'The resume analyzer feedback was clear and useful.',
      category: 'resume',
    });
    assert.equal(res.status, 409, JSON.stringify(res.body));
    assert.match(res.body.message, /just submitted/i);
  });

  it('validates rating and feedback content', async () => {
    const badRating = await studentAAgent
      .post('/api/feedback')
      .send({ rating: 7, message: 'A valid message length for testing.' });
    assert.equal(badRating.status, 400);

    const shortMessage = await studentAAgent
      .post('/api/feedback')
      .send({ rating: 3, message: 'ok' });
    assert.equal(shortMessage.status, 400);
  });

  it('returns only the requesting student feedback history', async () => {
    const res = await studentAAgent.get('/api/feedback/mine');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.feedback.length, 1);
    assert.equal(res.body.feedback[0].id, feedbackId);

    const other = await studentBAgent.get('/api/feedback/mine');
    assert.equal(other.status, 200, JSON.stringify(other.body));
    assert.equal(other.body.feedback.length, 0);
  });

  it('lets the admin list feedback with student identity and filters', async () => {
    const second = await studentBAgent.post('/api/feedback').send({
      rating: 4,
      message: 'Interview preparation questions are helpful.',
      category: 'interview',
    });
    assert.equal(second.status, 201, JSON.stringify(second.body));

    const all = await adminAgent.get('/api/admin/feedback');
    assert.equal(all.status, 200, JSON.stringify(all.body));
    assert.equal(all.body.total, 2);
    const meera = all.body.feedback.find((entry) => entry.student?.name === 'Meera Nair');
    assert.ok(meera);
    assert.equal(meera.student.email, students[0].email);
    assert.equal(meera.rating, 5);

    const byRating = await adminAgent.get('/api/admin/feedback?rating=4');
    assert.equal(byRating.status, 200, JSON.stringify(byRating.body));
    assert.equal(byRating.body.feedback.length, 1);
    assert.equal(byRating.body.feedback[0].student.name, 'Rohan Gupta');

    const bySearch = await adminAgent.get('/api/admin/feedback?search=Meera');
    assert.equal(bySearch.status, 200, JSON.stringify(bySearch.body));
    assert.equal(bySearch.body.feedback.length, 1);

    const today = new Date().toISOString().slice(0, 10);
    const byDate = await adminAgent.get(
      `/api/admin/feedback?from=${today}&to=${today}`
    );
    assert.equal(byDate.status, 200, JSON.stringify(byDate.body));
    assert.equal(byDate.body.feedback.length, 2);
  });

  it('computes accurate rating analytics from real data', async () => {
    const res = await adminAgent.get('/api/admin/feedback/stats');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.total, 2);
    assert.equal(res.body.averageRating, 4.5);
    assert.deepEqual(res.body.distribution, [
      { rating: 1, count: 0 },
      { rating: 2, count: 0 },
      { rating: 3, count: 0 },
      { rating: 4, count: 1 },
      { rating: 5, count: 1 },
    ]);
    assert.equal(res.body.statusCounts.new, 2);
    assert.ok(res.body.topKeywords.some((entry) => entry.keyword === 'resume'));
    assert.equal(res.body.categories.resume, 1);
    assert.equal(res.body.categories.interview, 1);
  });

  it('marks feedback as reviewed', async () => {
    const res = await adminAgent
      .patch(`/api/admin/feedback/${feedbackId}/review`)
      .send({ status: 'reviewed' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.feedback.status, 'reviewed');

    const stats = await adminAgent.get('/api/admin/feedback/stats');
    assert.equal(stats.body.statusCounts.reviewed, 1);
    assert.equal(stats.body.statusCounts.new, 1);
  });

  it('blocks students from admin feedback APIs and admins from student submissions', async () => {
    const forbidden = await studentAAgent.get('/api/admin/feedback');
    assert.equal(forbidden.status, 403);

    const anonymous = await request(app).get('/api/feedback/mine');
    assert.equal(anonymous.status, 401);

    const adminSubmit = await adminAgent
      .post('/api/feedback')
      .send({ rating: 5, message: 'Admins should not submit student feedback.' });
    assert.equal(adminSubmit.status, 403);
  });
});
