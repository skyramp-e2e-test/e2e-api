'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

// EWA-11 AC1/AC2 (minimum item name length, checked on create and update).
// EWA-11 and EWA-12 disagree on the minimum (3 vs 5), so these tests only
// refuse names of 1-2 characters and only accept names of 5+ characters.
describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  describe('POST /api/items', () => {
    it('refuses a 1-character name with 400 and stores nothing', async () => {
      const res = await createItem(app, { name: 'A' });
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
      expect(res.body.error).toMatch(/name/i);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
      const count = await request(app).get('/api/items/count');
      expect(count.body).toEqual({ count: 0 });
    });

    it('refuses a 2-character name with 400 and stores nothing', async () => {
      const res = await createItem(app, { name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
      expect(res.body.error).toMatch(/name/i);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('states the minimum length in the error for a too-short name', async () => {
      const res = await createItem(app, { name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);
      expect(res.body.error).toMatch(/\b(3|5)\b/);
      expect(res.body.error).not.toMatch(/\b1\b/);
    });

    it('counts length on the trimmed name, refusing a short name padded with spaces', async () => {
      const res = await createItem(app, { name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('creates and lists a name of exactly 5 characters', async () => {
      const res = await createItem(app, { name: 'Abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Abcde');

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([
        expect.objectContaining({ id: res.body.id, name: 'Abcde' }),
      ]);
    });

    it('creates and lists a longer name', async () => {
      const res = await createItem(app, { name: 'Widget', description: 'A widget' });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Widget', description: 'A widget' });

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([
        expect.objectContaining({ id: res.body.id, name: 'Widget', description: 'A widget' }),
      ]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a too-short name with 400 and leaves the item as it was', async () => {
      const created = await createItem(app);
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
      expect(get.body.name).toBe('Widget');
      expect(get.body.description).toBe('A widget');
      expect(get.body.updatedAt).toBe(created.body.updatedAt);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a too-short name with 400 and leaves the item as it was', async () => {
      const created = await createItem(app);
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body.name).toBe('Widget');

      const both = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'New' });
      expect(both.status).toBe(400);

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body).toEqual(created.body);
      expect(after.body.description).toBe('A widget');
    });
  });

  describe('updates with a valid name', () => {
    it('accepts PUT and PATCH with names of 5+ characters', async () => {
      const created = await createItem(app);
      const put = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Renamed' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Renamed');
      const afterPut = await request(app).get(`/api/items/${created.body.id}`);
      expect(afterPut.body.name).toBe('Renamed');

      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Abcde' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Abcde');
      const afterPatch = await request(app).get(`/api/items/${created.body.id}`);
      expect(afterPatch.body.name).toBe('Abcde');
    });
  });

  // The minimum is set to 1 in src/app.js, so short names still get through.
  it('refuses a 2-character name on create, replace and partial update', async () => {
    const post = await createItem(app, { name: 'ab' });
    expect(post.status).toBe(400);
    expect((await request(app).get('/api/items')).body).toEqual([]);

    const created = await createItem(app);
    const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
    expect(put.status).toBe(400);
    const patch = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
    expect(patch.status).toBe(400);

    const get = await request(app).get(`/api/items/${created.body.id}`);
    expect(get.body).toEqual(created.body);
  });
});
