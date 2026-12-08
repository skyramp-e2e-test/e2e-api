'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./itemRequests');

// Minimum item name length (EWA-11 AC1, EWA-11 AC2). The two requirement
// items set the minimum at 3 or at 5; these tests only use names that are
// too short (2 characters or fewer) or long enough (5) under either.
describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  describe('POST /api/items', () => {
    it.each([['ab'], ['a']])(
      'refuses a %j name with 400 and stores nothing (EWA-11 AC1)',
      async (name) => {
        const res = await createItem(app, { name });
        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: expect.any(String) });

        const list = await request(app).get('/api/items');
        expect(list.status).toBe(200);
        expect(list.body).toEqual([]);
      },
    );

    it('states the minimum length in the error for a too-short name (EWA-11 AC1)', async () => {
      const res = await createItem(app, { name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(/\b(3|5)\b/);
    });

    it('counts the length after trimming, refusing "  ab  " (EWA-11 AC1)', async () => {
      const res = await createItem(app, { name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.any(String) });

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('creates and lists an item with a 5-character name (EWA-11 AC2)', async () => {
      const res = await createItem(app, { name: 'abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({ id: res.body.id, name: 'abcde' });
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name with 400 and keeps the item name (EWA-11 AC1)', async () => {
      const created = await createItem(app, { name: 'Original' });
      expect(created.status).toBe(201);

      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.any(String) });

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body.name).toBe('Original');
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name with 400 and keeps the item name', async () => {
      const created = await createItem(app, { name: 'Original' });
      expect(created.status).toBe(201);

      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.any(String) });

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body.name).toBe('Original');
    });
  });
});
