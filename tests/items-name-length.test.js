'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./support/itemRequests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2 disagree on the minimum (3 or 5), so these
// tests use names that are short (1-2 characters) or long (5+) under either.
const STATES_MINIMUM = /\b(3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const listItems = () => request(app).get('/api/items');

  describe('POST /api/items', () => {
    it.each([
      ['a 1-character name', 'A'],
      ['a 2-character name', 'ab'],
      ['a 2-character name padded with spaces', '  ab  '],
    ])('refuses %s with 400 stating the minimum and creates nothing', async (_label, name) => {
      const before = await listItems();
      expect(before.body).toHaveLength(0);

      const res = await createItem(app, { name });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const after = await listItems();
      expect(after.body).toHaveLength(0);
    });

    it('creates a 5-character name and shows it in the list', async () => {
      const res = await createItem(app, { name: 'Fivex' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Fivex');

      const list = await listItems();
      expect(list.body.map((i) => i.name)).toEqual(['Fivex']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name with 400 and leaves the item as it was', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const got = await request(app).get(`/api/items/${created.body.id}`);
      expect(got.body).toEqual(created.body);
      expect(got.body.name).toBe('Widget');
      expect(got.body.description).toBe('A widget');
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name with 400 and leaves the item as it was', async () => {
      const created = await createItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);

      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(STATES_MINIMUM);

      const got = await request(app).get(`/api/items/${created.body.id}`);
      expect(got.body).toEqual(created.body);
      expect(got.body.name).toBe('Widget');
    });

    it('accepts a 5-character name on PATCH and PUT and shows it in the list', async () => {
      const created = await createItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);

      const patched = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Fivex' });
      expect(patched.status).toBe(200);
      expect(patched.body.name).toBe('Fivex');
      expect((await listItems()).body.map((i) => i.name)).toEqual(['Fivex']);

      const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'Abcde' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Abcde');
      const got = await request(app).get(`/api/items/${created.body.id}`);
      expect(got.body.name).toBe('Abcde');
      expect((await listItems()).body.map((i) => i.name)).toEqual(['Abcde']);
    });
  });
});
