'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./itemRequests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2 disagree on the minimum (3 vs 5), so these
// tests only use names below 3 (refused either way) or of 5+ (accepted either
// way), and accept an error message that states 3 or 5 as the minimum.
const expectMinLengthError = (res) => {
  expect(res.status).toBe(400);
  expect(typeof res.body.error).toBe('string');
  expect(res.body.error).toMatch(/name/i);
  expect(res.body.error).toMatch(/\b(3|5)\b/);
  expect(res.body.error).not.toMatch(/\b1\b/);
};

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const expectNothingStored = async () => {
    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([]);
    const count = await request(app).get('/api/items/count');
    expect(count.body).toEqual({ count: 0 });
  };

  describe('POST /api/items', () => {
    it('refuses a 2-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await createItem(app, { name: 'ab' });
      expectMinLengthError(res);
      await expectNothingStored();
    });

    it('refuses a 1-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await createItem(app, { name: 'A' });
      expectMinLengthError(res);
      await expectNothingStored();
    });

    it('measures the trimmed name: a space-padded 2-character name is refused', async () => {
      const res = await createItem(app, { name: '  ab  ' });
      expectMinLengthError(res);
      await expectNothingStored();
    });

    it('creates and lists a name of exactly 5 characters', async () => {
      const res = await createItem(app, { name: 'Abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Abcde');
      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.name)).toEqual(['Abcde']);
    });

    it('creates a space-padded 5-character name, stored trimmed and listed', async () => {
      const res = await createItem(app, { name: '  Abcde  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Abcde');
      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.name)).toEqual(['Abcde']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a name below the minimum and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'ab' });
      expectMinLengthError(res);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body).toEqual(created.body);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a name below the minimum and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget' });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab' });
      expectMinLengthError(res);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body).toEqual(created.body);
    });

    it('refuses a padded short name without storing the rest of the patch', async () => {
      const created = await createItem(app, { name: 'Widget' });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: '  ab  ', description: 'new' });
      expectMinLengthError(res);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body).toEqual(created.body);
      expect(after.body.description).toBe('');
    });
  });

  describe('updating to a name at the minimum', () => {
    it('accepts a 5-character name on PUT and on PATCH', async () => {
      const created = await createItem(app, { name: 'Widget' });
      const put = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Abcde' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Abcde');
      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Fghij' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Fghij');
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body.name).toBe('Fghij');
    });
  });

  it('refuses every short name on create, replace and patch, keeping only valid items', async () => {
    for (const name of ['A', 'ab']) {
      expectMinLengthError(await createItem(app, { name }));
    }
    const created = await createItem(app, { name: 'Widget' });
    expectMinLengthError(
      await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' }),
    );
    expectMinLengthError(
      await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' }),
    );
    const list = await request(app).get('/api/items');
    expect(list.body.map((i) => i.name)).toEqual(['Widget']);
  });
});
