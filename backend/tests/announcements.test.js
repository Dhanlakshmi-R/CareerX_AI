/**
 * Module 6 · Announcement management tests.
 *
 * Verifies admin CRUD, draft/publish/active toggles, date-window visibility and
 * that students only ever receive announcements meant for them.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_do_not_use_in_production';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/careerx_ai_test_announcements';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const { app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Announcement } = await import('../models/Announcement.js');

const stamp = Date.now();
const admin = {
  name: 'Announcement Admin',
  email: `announcements.admin.${stamp}@careerx.test`,
  password: 'adminpass123',
};
const student = {
  name: 'Announcement Student',
  email: `announcements.student.${stamp}@careerx.test`,
  password: 'password123',
};

const adminAgent = request.agent(app);
const studentAgent = request.agent(app);

const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

let draftId = '';
let activeId = '';
let latestId = '';

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();

  await User.create({ ...admin, role: 'admin', status: 'active' });
  await User.create({ ...student, role: 'student', status: 'active' });

  for (const [agent, account] of [
    [adminAgent, admin],
    [studentAgent, student],
  ]) {
    const login = await agent
      .post('/api/auth/login')
      .send({ email: account.email, password: account.password });
    assert.equal(login.status, 200, JSON.stringify(login.body));
  }
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Announcements', () => {
  it('validates announcement content and dates', async () => {
    const badCategory = await adminAgent.post('/api/admin/announcements').send({
      title: 'Invalid category notice',
      description: 'This description is long enough to pass the minimum length rule.',
      category: 'Random',
      status: 'draft',
    });
    assert.equal(badCategory.status, 400);

    const badExpiry = await adminAgent.post('/api/admin/announcements').send({
      title: 'Invalid expiry notice',
      description: 'This description is long enough to pass the minimum length rule.',
      category: 'General Notice',
      publishAt: hoursFromNow(10),
      expiresAt: hoursFromNow(2),
      status: 'published',
    });
    assert.equal(badExpiry.status, 400);
  });

  it('creates a draft that students cannot see', async () => {
    const res = await adminAgent.post('/api/admin/announcements').send({
      title: 'Draft placement update',
      description: 'This draft announcement is still being prepared for students.',
      category: 'Placement',
      publishAt: hoursFromNow(0),
      status: 'draft',
      isActive: true,
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    draftId = res.body.announcement.id;
    assert.equal(res.body.announcement.status, 'draft');

    const studentList = await studentAgent.get('/api/announcements');
    assert.equal(studentList.status, 200, JSON.stringify(studentList.body));
    assert.equal(studentList.body.announcements.length, 0);

    const hiddenDetail = await studentAgent.get(`/api/announcements/${draftId}`);
    assert.equal(hiddenDetail.status, 404);
  });

  it('publishes the draft and exposes it to students', async () => {
    const publish = await adminAgent
      .patch(`/api/admin/announcements/${draftId}/status`)
      .send({ status: 'published' });
    assert.equal(publish.status, 200, JSON.stringify(publish.body));
    assert.equal(publish.body.announcement.status, 'published');

    const visible = await studentAgent.get('/api/announcements');
    assert.equal(visible.status, 200, JSON.stringify(visible.body));
    assert.equal(visible.body.announcements.length, 1);
    assert.equal(visible.body.announcements[0].id, draftId);
    assert.equal(visible.body.announcements[0].title, 'Draft placement update');

    const detail = await studentAgent.get(`/api/announcements/${draftId}`);
    assert.equal(detail.status, 200, JSON.stringify(detail.body));
    assert.equal(detail.body.announcement.category, 'Placement');
  });

  it('hides future, expired and inactive published announcements', async () => {
    const future = await adminAgent.post('/api/admin/announcements').send({
      title: 'Future company update',
      description: 'This announcement should only appear once its date arrives.',
      category: 'Company Update',
      publishAt: hoursFromNow(24),
      status: 'published',
      isActive: true,
    });
    assert.equal(future.status, 201, JSON.stringify(future.body));

    const expired = await adminAgent.post('/api/admin/announcements').send({
      title: 'Expired general notice',
      description: 'This announcement has already expired and must stay hidden.',
      category: 'General Notice',
      publishAt: hoursFromNow(-48),
      expiresAt: hoursFromNow(-24),
      status: 'published',
      isActive: true,
    });
    assert.equal(expired.status, 201, JSON.stringify(expired.body));

    const inactive = await adminAgent.post('/api/admin/announcements').send({
      title: 'Inactive placement notice',
      description: 'This published announcement was deactivated by the admin team.',
      category: 'Placement',
      publishAt: hoursFromNow(-1),
      status: 'published',
      isActive: false,
    });
    assert.equal(inactive.status, 201, JSON.stringify(inactive.body));

    const list = await studentAgent.get('/api/announcements');
    assert.equal(list.status, 200, JSON.stringify(list.body));
    const ids = list.body.announcements.map((entry) => entry.id);
    assert.ok(!ids.includes(future.body.announcement.id));
    assert.ok(!ids.includes(expired.body.announcement.id));
    assert.ok(!ids.includes(inactive.body.announcement.id));
  });

  it('returns active announcements newest first', async () => {
    const older = await adminAgent.post('/api/admin/announcements').send({
      title: 'Older active notice',
      description: 'An older active announcement used to verify sorting order.',
      category: 'General Notice',
      publishAt: hoursFromNow(-5),
      status: 'published',
      isActive: true,
    });
    assert.equal(older.status, 201, JSON.stringify(older.body));
    activeId = older.body.announcement.id;

    const latest = await adminAgent.post('/api/admin/announcements').send({
      title: 'Latest active notice',
      description: 'The most recent announcement should appear at the top of the list.',
      category: 'Placement',
      publishAt: hoursFromNow(-1),
      status: 'published',
      isActive: true,
    });
    assert.equal(latest.status, 201, JSON.stringify(latest.body));
    latestId = latest.body.announcement.id;

    const list = await studentAgent.get('/api/announcements');
    assert.equal(list.status, 200, JSON.stringify(list.body));
    const ids = list.body.announcements.map((entry) => entry.id);
    assert.equal(ids[0], draftId);
    assert.ok(ids.indexOf(latestId) < ids.indexOf(activeId));

    const dates = list.body.announcements.map((entry) => new Date(entry.publishAt).getTime());
    const sorted = [...dates].sort((a, b) => b - a);
    assert.deepEqual(dates, sorted);
  });

  it('updates an announcement and deactivates it', async () => {
    const update = await adminAgent.put(`/api/admin/announcements/${activeId}`).send({
      title: 'Updated older notice',
      description: 'The admin updated this announcement with corrected details.',
      category: 'Company Update',
      publishAt: hoursFromNow(-5),
      expiresAt: hoursFromNow(48),
      status: 'published',
      isActive: true,
    });
    assert.equal(update.status, 200, JSON.stringify(update.body));
    assert.equal(update.body.announcement.title, 'Updated older notice');
    assert.equal(update.body.announcement.category, 'Company Update');

    const deactivate = await adminAgent
      .patch(`/api/admin/announcements/${activeId}/status`)
      .send({ isActive: false });
    assert.equal(deactivate.status, 200, JSON.stringify(deactivate.body));
    assert.equal(deactivate.body.announcement.isActive, false);

    const list = await studentAgent.get('/api/announcements');
    assert.ok(!list.body.announcements.some((entry) => entry.id === activeId));
  });

  it('lists all announcements and real counts for the admin', async () => {
    const res = await adminAgent.get('/api/admin/announcements');
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.ok(res.body.total >= 5);
    assert.ok(res.body.counts.published >= 5);
    assert.ok(res.body.counts.active >= 3);
    assert.equal(
      res.body.counts.total,
      res.body.counts.published + res.body.counts.draft
    );

    const filtered = await adminAgent.get('/api/admin/announcements?category=Placement');
    assert.equal(filtered.status, 200, JSON.stringify(filtered.body));
    assert.ok(filtered.body.announcements.every((entry) => entry.category === 'Placement'));

    const search = await adminAgent.get('/api/admin/announcements?search=Latest');
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.ok(search.body.announcements.some((entry) => entry.id === latestId));
  });

  it('deletes an announcement and removes it everywhere', async () => {
    const res = await adminAgent.delete(`/api/admin/announcements/${latestId}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));

    assert.equal(await Announcement.countDocuments({ _id: latestId }), 0);
    const missing = await adminAgent.get(`/api/admin/announcements/${latestId}`);
    assert.equal(missing.status, 404);
  });

  it('blocks students from admin announcement APIs', async () => {
    const forbidden = await studentAgent.get('/api/admin/announcements');
    assert.equal(forbidden.status, 403);

    const anonymous = await request(app).get('/api/announcements');
    assert.equal(anonymous.status, 401);
  });
});
