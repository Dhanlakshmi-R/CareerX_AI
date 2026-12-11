/**
 * Module 4 · Admin student management tests.
 *
 * Covers real MongoDB student listings, search, department/year filters, profile
 * details, activation/deactivation and the guarantee that auth secrets never
 * leave the API.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test_student_management';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Profile } = await import('../models/Profile.js');
const { default: Feedback } = await import('../models/Feedback.js');

const stamp = Date.now();
const admin = {
  name: 'Student Module Admin',
  email: `students.admin.${stamp}@careerx.test`,
  password: 'adminpass123',
};
const students = [
  {
    name: 'Aarav Sharma',
    email: `aarav.students.${stamp}@careerx.test`,
    password: 'password123',
    profile: { department: 'Computer Science', graduationYear: '2026', college: 'CareerX Institute' },
  },
  {
    name: 'Diya Patel',
    email: `diya.students.${stamp}@careerx.test`,
    password: 'password123',
    profile: { department: 'Information Technology', graduationYear: '2025', college: 'CareerX Institute' },
  },
  {
    name: 'Kabir Rao',
    email: `kabir.students.${stamp}@careerx.test`,
    password: 'password123',
    profile: { department: 'Computer Science', graduationYear: '2025', college: 'CareerX Institute' },
  },
];

const adminAgent = request.agent(app);
const studentAgent = request.agent(app);
let createdStudents = [];

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  await User.create({ ...admin, role: 'admin', status: 'active' });
  for (const student of students) {
    const user = await User.create({
      name: student.name,
      email: student.email,
      password: student.password,
      role: 'student',
      status: 'active',
    });
    await Profile.create({
      user: user._id,
      fullName: student.name,
      email: student.email,
      ...student.profile,
    });
    createdStudents.push(user);
  }

  const login = await adminAgent
    .post('/api/auth/login')
    .send({ email: admin.email, password: admin.password });
  assert.equal(login.status, 200, JSON.stringify(login.body));
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Admin student management', () => {
  it('lists real students with department, graduation year and totals only', async () => {
    const res = await adminAgent.get('/api/admin/students');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.students.length, students.length);
    assert.equal(res.body.summary.total, students.length);
    assert.equal(res.body.summary.active, students.length);
    assert.equal(res.body.summary.inactive, 0);

    for (const student of res.body.students) {
      assert.ok(student.id);
      assert.ok(student.name);
      assert.match(student.email, /@careerx\.test$/);
      assert.ok(student.department);
      assert.ok(student.graduationYear);
      assert.ok(student.createdAt);
      assert.equal(student.password, undefined);
      assert.equal(student.tokenVersion, undefined);
    }
  });

  it('searches students by name or email', async () => {
    const byName = await adminAgent.get('/api/admin/students?search=Diya');
    assert.equal(byName.status, 200, JSON.stringify(byName.body));
    assert.equal(byName.body.students.length, 1);
    assert.equal(byName.body.students[0].name, 'Diya Patel');

    const byEmail = await adminAgent.get(`/api/admin/students?search=aarav.students.${stamp}`);
    assert.equal(byEmail.status, 200, JSON.stringify(byEmail.body));
    assert.equal(byEmail.body.students.length, 1);
    assert.equal(byEmail.body.students[0].name, 'Aarav Sharma');
  });

  it('filters by department and graduation year and returns filter options', async () => {
    const filtered = await adminAgent.get(
      '/api/admin/students?department=Computer%20Science&graduationYear=2026'
    );
    assert.equal(filtered.status, 200, JSON.stringify(filtered.body));
    assert.equal(filtered.body.students.length, 1);
    assert.equal(filtered.body.students[0].name, 'Aarav Sharma');

    const stats = await adminAgent.get('/api/admin/students/stats');
    assert.equal(stats.status, 200, JSON.stringify(stats.body));
    assert.deepEqual(stats.body.departments.sort(), ['Computer Science', 'Information Technology']);
    assert.deepEqual(stats.body.graduationYears.sort(), ['2025', '2026']);
  });

  it('returns an individual student profile without sensitive fields', async () => {
    const res = await adminAgent.get(`/api/admin/students/${createdStudents[0]._id}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.student.name, 'Aarav Sharma');
    assert.equal(res.body.student.department, 'Computer Science');
    assert.equal(res.body.profile.graduationYear, '2026');
    assert.equal(res.body.student.password, undefined);
    assert.equal(res.body.student.tokenVersion, undefined);
  });

  it('deactivates and reactivates a student account', async () => {
    const id = createdStudents[1]._id;

    const deactivate = await adminAgent
      .patch(`/api/admin/students/${id}/status`)
      .send({ status: 'deactivated' });
    assert.equal(deactivate.status, 200, JSON.stringify(deactivate.body));
    assert.equal(deactivate.body.student.status, 'deactivated');

    const inactive = await adminAgent.get('/api/admin/students?status=inactive');
    assert.equal(inactive.status, 200, JSON.stringify(inactive.body));
    assert.ok(inactive.body.students.some((student) => student.id === String(id)));
    assert.equal(inactive.body.summary.inactive, 1);

    const activate = await adminAgent
      .patch(`/api/admin/students/${id}/status`)
      .send({ status: 'active' });
    assert.equal(activate.status, 200, JSON.stringify(activate.body));
    assert.equal(activate.body.student.status, 'active');

    const active = await adminAgent.get('/api/admin/students?status=active');
    assert.equal(active.body.summary.active, students.length);
  });

  it('deletes a student together with their profile and feedback', async () => {
    const id = createdStudents[2]._id;
    await Feedback.create({
      student: id,
      rating: 4,
      message: 'A temporary feedback record for cascade testing.',
    });

    const res = await adminAgent.delete(`/api/admin/students/${id}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));

    assert.equal(await User.countDocuments({ _id: id }), 0);
    assert.equal(await Profile.countDocuments({ user: id }), 0);
    assert.equal(await Feedback.countDocuments({ student: id }), 0);

    const missing = await adminAgent.get(`/api/admin/students/${id}`);
    assert.equal(missing.status, 404);
  });

  it('blocks students and anonymous callers from admin student APIs', async () => {
    const studentLogin = await studentAgent
      .post('/api/auth/login')
      .send({ email: students[0].email, password: students[0].password });
    assert.equal(studentLogin.status, 200, JSON.stringify(studentLogin.body));

    const forbidden = await studentAgent.get('/api/admin/students');
    assert.equal(forbidden.status, 403);

    const anonymous = await request(app).get('/api/admin/students');
    assert.equal(anonymous.status, 401);
  });
});
