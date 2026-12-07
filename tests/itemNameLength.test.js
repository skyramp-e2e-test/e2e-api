'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./support/itemRequests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2 set the minimum at 3 and 5 respectively;
// which one applies is still open, so these tests only use names that are
// shorter than both (1-2 characters) or at least as long as both (5+).
const STATES_MINIMUM = /\b(3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  const listNames = async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    return res.body.map((i) => i.name);
  };

  describe('POST /api/items', () => {
    it('refuses a 2-character name with 400 and a message stating the minimum', async () => {
      const res = await createItem({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
      expect(res.body.error).toMatch(/name/i);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      expect(await listNames()).toEqual([]);
    });

    it('refuses a 1-character name with 400 and a message stating the minimum', async () => {
      const res = await createItem({ name: 'A' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      expect(await listNames()).toEqual([]);
    });

    it('counts the length after trimming, so padding does not lift a short name over the minimum', async () => {
      const res = await createItem({ name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      expect(await listNames()).toEqual([]);
    });

    it('creates a 5-character name and shows it in the list', async () => {
      const res = await createItem({ name: 'Apple' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      expect(await listNames()).toEqual(['Apple']);
    });

    it('accepts a long enough name with padding and stores it trimmed', async () => {
      const res = await createItem({ name: '  Apple  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      expect(await listNames()).toEqual(['Apple']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
      expect(after.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await createItem({ name: 'Widget' });
      expect(created.status).toBe(201);
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body.name).toBe('Widget');
    });
  });

  describe('renaming to a long enough name', () => {
    it('succeeds through PUT and PATCH and shows the new name in the list', async () => {
      const created = await createItem({ name: 'Widget' });
      expect(created.status).toBe(201);
      const put = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Renamed' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Renamed');
      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Gadget' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Gadget');
      expect(await listNames()).toEqual(['Gadget']);
    });
  });
});
