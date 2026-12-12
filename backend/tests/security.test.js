/**
 * Phase 6 · API hardening tests.
 *
 * Covers the request-boundary guards and response headers added during the
 * security audit. Uses its own database so it is safe to run with the rest.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test_security';
// Deliberately includes the kind of stray whitespace/trailing slash that a
// hosting dashboard can introduce; CORS normalisation must still allow it.
process.env.CLIENT_ORIGIN = ' http://localhost:5173/ ';

const { app } = await import('../server.js');

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Request boundary hardening', () => {
  it('rejects MongoDB operator objects in JSON bodies', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: 'password123' });

    assert.equal(res.status, 400, JSON.stringify(res.body));
    assert.equal(res.body.success, false);
  });

  it('rejects MongoDB operator objects in query strings', async () => {
    const res = await request(app).get('/api/companies/search').query({ 'q[$ne]': 'x' });

    assert.equal(res.status, 400, JSON.stringify(res.body));
  });

  it('rejects dotted keys in request payloads', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ 'email.$ne': 'x', password: 'password123' });

    assert.equal(res.status, 400, JSON.stringify(res.body));
  });

  it('sets baseline security headers and hides the framework signature', async () => {
    const res = await request(app).get('/api/health');

    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined);
  });
});

describe('CORS preflight', () => {
  it('answers an allowed credentialed preflight with 204', async () => {
    const res = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    assert.equal(res.status, 204);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  it('rejects a preflight from an unconfigured origin', async () => {
    const res = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');

    assert.equal(res.status, 403);
  });
});
