'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { postItem } = require('./itemRequests');

// EWA-11 AC1 / AC2 and EWA-12 AC1 / AC2 disagree on the minimum (3 or 5).
// These tests only use names that are below (1-2 characters) or at/above
// (5+ characters) the minimum under either reading.
const STATES_MINIMUM = /\b(3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  describe('POST /api/items', () => {
    it('refuses a 2-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await postItem(app, { name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('refuses a 1-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await postItem(app, { name: 'X' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('measures the trimmed name, so a padded 2-character name is refused', async () => {
      const res = await postItem(app, { name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name with 400 and leaves the item unchanged', async () => {
      const created = await postItem(app, { name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body).toEqual(created.body);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name with 400 and leaves the item unchanged', async () => {
      const created = await postItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);

      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'changed' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body).toEqual(created.body);
    });

    it('accepts and stores a 5-character name', async () => {
      const created = await postItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);

      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'Gizmo' });
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Gizmo');

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.body.name).toBe('Gizmo');

      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.name)).toEqual(['Gizmo']);
    });
  });
});
