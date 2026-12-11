/**
 * Module 1 · Role-based authentication tests.
 *
 * Verifies the shared login page path used by both roles:
 *  - admins authenticate through /api/auth/login and receive role=admin
 *  - students keep role=student and cannot reach admin APIs
 *  - public registration can never assign the admin role
 *  - logout invalidates the presented token
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');

const stamp = Date.now();
const admin = {
  name: 'Admin Test',
  email: `admin.${stamp}@careerx.test`,
  password: 'adminpass123',
};
const student = {
  name: 'Student Test',
  email: `student.${stamp}@careerx.test`,
  password: 'studentpass123',
};

const adminAgent = request.agent(app);
const studentAgent = request.agent(app);

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  await User.create({ ...admin, role: 'admin', status: 'active' });
  await User.create({ ...student, role: 'student', status: 'active' });
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Shared login page role routing', () => {
  it('authenticates an administrator through the standard login endpoint', async () => {
    const res = await adminAgent
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.role, 'admin');
    assert.match(res.headers['set-cookie']?.join(';') || '', /token=/);
  });

  it('authenticates a student through the same endpoint', async () => {
    const res = await studentAgent
      .post('/api/auth/login')
      .send({ email: student.email, password: student.password });

    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.role, 'student');
  });

  it('rejects a wrong password for either role', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'wrong-password' });

    assert.equal(res.status, 401);
  });
});

describe('Admin API authorization', () => {
  it('allows an authenticated admin to read admin statistics', async () => {
    const res = await adminAgent.get('/api/admin/stats');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.success, true);
  });

  it('blocks an authenticated student from admin APIs', async () => {
    const res = await studentAgent.get('/api/admin/stats');
    assert.equal(res.status, 403);
  });

  it('blocks unauthenticated admin API requests', async () => {
    const res = await request(app).get('/api/admin/stats');
    assert.equal(res.status, 401);
  });

  it('does not let public signup choose the admin role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: `sneaky.${stamp}@careerx.test`,
      password: 'password123',
      role: 'admin',
    });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.role, 'student');

    const stored = await User.findOne({ email: `sneaky.${stamp}@careerx.test` }).lean();
    assert.equal(stored.role, 'student');
  });
});

describe('Logout invalidation', () => {
  it('clears the admin session cookie and blocks admin APIs', async () => {
    const logout = await adminAgent.post('/api/auth/logout');
    assert.equal(logout.status, 200);

    const stats = await adminAgent.get('/api/admin/stats');
    assert.equal(stats.status, 401);

    const login = await adminAgent
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });
    assert.equal(login.status, 200);
  });

  it('rejects a copied cookie after the user logs out', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: student.email, password: student.password });
    assert.equal(login.status, 200);

    const cookie = login.headers['set-cookie']?.find((value) => value.startsWith('token='));
    assert.ok(cookie, 'expected an auth cookie');

    await request(app).post('/api/auth/logout').set('Cookie', cookie);

    const replay = await request(app).get('/api/profile/me').set('Cookie', cookie);
    assert.equal(replay.status, 401);
  });
});
