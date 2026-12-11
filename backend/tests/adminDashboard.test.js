/**
 * Module 2 · Admin dashboard statistics tests.
 *
 * The dashboard must report real MongoDB data: student totals, active company
 * totals, feedback totals and average rating, plus the recent activity lists.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test_admin_dashboard';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Company } = await import('../models/Company.js');
const { default: Feedback } = await import('../models/Feedback.js');

const stamp = Date.now();
const admin = {
  name: 'Dashboard Admin',
  email: `dashboard.admin.${stamp}@careerx.test`,
  password: 'adminpass123',
};
const students = [
  { name: 'Aarav Student', email: `aarav.${stamp}@careerx.test`, password: 'password123' },
  { name: 'Diya Student', email: `diya.${stamp}@careerx.test`, password: 'password123' },
  { name: 'Kabir Student', email: `kabir.${stamp}@careerx.test`, password: 'password123' },
];

const adminAgent = request.agent(app);
const studentAgent = request.agent(app);

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  await User.create({ ...admin, role: 'admin', status: 'active' });
  const createdStudents = [];
  for (const student of students) {
    createdStudents.push(await User.create({ ...student, role: 'student', status: 'active' }));
  }

  await Company.create({
    name: 'Active CareerX Company',
    slug: 'active-careerx-company',
    verificationStatus: 'public-overview',
  });
  await Company.create({
    name: 'Inactive CareerX Company',
    slug: 'inactive-careerx-company',
    verificationStatus: 'inactive',
  });

  await Feedback.create({
    student: createdStudents[0]._id,
    rating: 5,
    message: 'The resume analysis was very helpful.',
  });
  await Feedback.create({
    student: createdStudents[1]._id,
    rating: 4,
    message: 'Company preparation content is useful.',
  });
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Admin dashboard statistics', () => {
  it('reports real student, company and feedback data', async () => {
    const login = await adminAgent
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });
    assert.equal(login.status, 200, JSON.stringify(login.body));

    const res = await adminAgent.get('/api/admin/stats');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.success, true);

    const { stats } = res.body;
    assert.equal(stats.students.total, students.length);
    assert.equal(stats.companies.total, 2);
    assert.equal(stats.companies.active, 1);
    assert.equal(stats.feedback.total, 2);
    assert.equal(stats.feedback.averageRating, 4.5);
  });

  it('returns recent student registrations without exposing secrets', async () => {
    const res = await adminAgent.get('/api/admin/stats');
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const recent = res.body.recentStudents;
    assert.equal(recent.length, students.length);
    for (const student of recent) {
      assert.ok(student.id);
      assert.ok(student.name);
      assert.match(student.email, /@careerx\.test$/);
      assert.equal(student.password, undefined);
      assert.equal(student.tokenVersion, undefined);
    }
  });

  it('returns recent feedback with review-friendly fields', async () => {
    const res = await adminAgent.get('/api/admin/stats');
    assert.equal(res.status, 200, JSON.stringify(res.body));

    const recent = res.body.recentFeedback;
    assert.equal(recent.length, 2);
    for (const entry of recent) {
      assert.ok(entry.id);
      assert.ok(entry.rating >= 1 && entry.rating <= 5);
      assert.ok(entry.student?.name);
      assert.ok(entry.createdAt);
    }
  });

  it('blocks students from reading admin statistics', async () => {
    const login = await studentAgent
      .post('/api/auth/login')
      .send({ email: students[0].email, password: students[0].password });
    assert.equal(login.status, 200, JSON.stringify(login.body));

    const res = await studentAgent.get('/api/admin/stats');
    assert.equal(res.status, 403);
  });
});
