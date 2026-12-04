/**
 * Phase 2 · Module 1 integration tests.
 *
 * These tests run against the real Express app and a real MongoDB instance,
 * using a separate database name so development data is never touched.
 *
 * Run with: npm test
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

// Must be set before importing server.js so dotenv does not override them.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Profile } = await import('../models/Profile.js');

const stamp = Date.now();
const primary = {
  name: 'Test Student',
  email: `Student.${stamp}@Example.com`,
  password: 'password123',
};
const normalizedEmail = primary.email.trim().toLowerCase();

const primaryAgent = request.agent(app);
const secondaryAgent = request.agent(app);

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Health and unauthenticated access', () => {
  it('reports a healthy server and database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('rejects /api/auth/me without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');
    assert.equal(res.status, 401);
  });

  it('rejects /api/profile/me without a cookie', async () => {
    const res = await request(app).get('/api/profile/me');
    assert.equal(res.status, 401);
  });

  it('rejects an invalid cookie', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'token=not-a-real-token');
    assert.equal(res.status, 401);
  });

  it('allows the configured frontend origin with credentials', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  it('blocks an unconfigured origin', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://evil.example.com');
    assert.notEqual(res.headers['access-control-allow-origin'], 'http://evil.example.com');
  });
});

describe('Registration', () => {
  it('validates missing fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'x' });
    assert.equal(res.status, 422);
    assert.ok(res.body.errors?.length);
  });

  it('validates a weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak Password',
      email: `weak.${stamp}@example.com`,
      password: '123',
    });
    assert.equal(res.status, 422);
  });

  it('creates a user, hashes the password and sets a cookie', async () => {
    const res = await primaryAgent.post('/api/auth/register').send(primary);
    assert.equal(res.status, 201);
    assert.equal(res.body.email, normalizedEmail);
    assert.ok(res.body.id);
    assert.equal(res.body.password, undefined);
    assert.equal(res.body.passwordHash, undefined);

    const cookie = res.headers['set-cookie']?.join(';') || '';
    assert.match(cookie, /token=/);
    assert.match(cookie, /HttpOnly/i);

    const stored = await User.findOne({ email: normalizedEmail }).select('+password');
    assert.ok(stored);
    assert.notEqual(stored.password, primary.password);
    assert.match(stored.password, /^\$2[aby]\$/);

    const profile = await Profile.findOne({ user: stored._id });
    assert.ok(profile, 'registration should create an associated profile');
    assert.equal(profile.fullName, primary.name);
    assert.equal(profile.email, normalizedEmail);
  });

  it('rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...primary, email: primary.email.toUpperCase() });
    assert.equal(res.status, 409);
  });
});

describe('Login and session persistence', () => {
  it('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: normalizedEmail, password: 'wrong-password' });
    assert.equal(res.status, 401);
  });

  it('rejects an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: `missing.${stamp}@example.com`, password: 'password123' });
    assert.equal(res.status, 401);
  });

  it('logs in and returns the safe user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: `  ${primary.email.toUpperCase()}  `, password: primary.password });
    assert.equal(res.status, 200);
    assert.equal(res.body.email, normalizedEmail);
    assert.equal(res.body.password, undefined);
  });

  it('authenticates with the cookie after a simulated refresh', async () => {
    const res = await primaryAgent.get('/api/auth/me');
    assert.equal(res.status, 200);
    assert.equal(res.body.email, normalizedEmail);
  });
});

describe('Profile APIs', () => {
  it('returns the authenticated profile with defaults', async () => {
    const res = await primaryAgent.get('/api/profile/me');
    assert.equal(res.status, 200);
    assert.equal(res.body.fullName, primary.name);
    assert.equal(res.body.email, normalizedEmail);
    assert.deepEqual(res.body.skills, []);
  });

  it('updates the authenticated profile', async () => {
    const payload = {
      fullName: 'Updated Student',
      phone: '+91 98765 43210',
      college: 'CareerX Institute',
      degree: 'B.Tech',
      department: 'Computer Science',
      graduationYear: '2026',
      cgpa: 8.75,
      location: 'Bengaluru, India',
      skills: ['React', 'Node.js', 'React', ' '],
      targetCompanies: ['Microsoft', 'Google'],
      interests: ['Software Engineering'],
    };

    const res = await primaryAgent.put('/api/profile/me').send(payload);
    assert.equal(res.status, 200);
    assert.equal(res.body.fullName, 'Updated Student');
    assert.equal(res.body.cgpa, 8.75);
    assert.deepEqual(res.body.skills, ['React', 'Node.js']);

    // Name change is mirrored on the user document used by the sidebar.
    const user = await User.findOne({ email: normalizedEmail });
    assert.equal(user.name, 'Updated Student');
  });

  it('persists profile updates across requests', async () => {
    const res = await primaryAgent.get('/api/profile/me');
    assert.equal(res.status, 200);
    assert.equal(res.body.college, 'CareerX Institute');
    assert.equal(res.body.department, 'Computer Science');
    assert.deepEqual(res.body.targetCompanies, ['Microsoft', 'Google']);
  });

  it('validates bad profile input', async () => {
    const badCgpa = await primaryAgent.put('/api/profile/me').send({ cgpa: 42 });
    assert.equal(badCgpa.status, 422);

    const badPhone = await primaryAgent.put('/api/profile/me').send({ phone: 'abc' });
    assert.equal(badPhone.status, 422);

    const badYear = await primaryAgent.put('/api/profile/me').send({ graduationYear: '26' });
    assert.equal(badYear.status, 422);
  });

  it('is scoped to the authenticated user', async () => {
    const second = {
      name: 'Second Student',
      email: `second.${stamp}@example.com`,
      password: 'password456',
    };
    const registered = await secondaryAgent.post('/api/auth/register').send(second);
    assert.equal(registered.status, 201);

    const mine = await secondaryAgent.get('/api/profile/me');
    assert.equal(mine.status, 200);
    assert.equal(mine.body.email, second.email);

    const update = await secondaryAgent
      .put('/api/profile/me')
      .send({ college: 'Second College', skills: ['Python'] });
    assert.equal(update.status, 200);
    assert.equal(update.body.email, second.email);

    // The first user's profile must be untouched.
    const first = await primaryAgent.get('/api/profile/me');
    assert.equal(first.body.college, 'CareerX Institute');
    assert.deepEqual(first.body.skills, ['React', 'Node.js']);
  });

  it('does not accept email or user overrides', async () => {
    const res = await primaryAgent.put('/api/profile/me').send({
      email: 'attacker@example.com',
      user: new mongoose.Types.ObjectId().toString(),
      location: 'Mumbai',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.email, normalizedEmail);

    const stored = await Profile.findOne({ email: normalizedEmail });
    assert.ok(stored, 'profile should still belong to the original account');
  });
});

describe('Logout and restart persistence', () => {
  it('clears the cookie and blocks protected routes', async () => {
    const logout = await primaryAgent.post('/api/auth/logout');
    assert.equal(logout.status, 200);

    const me = await primaryAgent.get('/api/auth/me');
    assert.equal(me.status, 401);

    const profile = await primaryAgent.get('/api/profile/me');
    assert.equal(profile.status, 401);
  });

  it('keeps data after reconnecting to MongoDB', async () => {
    await mongoose.disconnect();
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

    const profile = await Profile.findOne({ email: normalizedEmail });
    assert.ok(profile);
    assert.equal(profile.college, 'CareerX Institute');
    assert.deepEqual(profile.skills, ['React', 'Node.js']);

    // Log in again on a fresh agent to prove the session works after restart.
    const freshAgent = request.agent(app);
    const login = await freshAgent
      .post('/api/auth/login')
      .send({ email: normalizedEmail, password: primary.password });
    assert.equal(login.status, 200);

    const me = await freshAgent.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.email, normalizedEmail);
  });
});
