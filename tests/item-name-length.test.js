'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./item-requests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2 set different minimums (3 and 5), so these
// tests only use names both readings agree on: 1-2 characters are refused,
// 5 characters are accepted.
const MINIMUM_IN_MESSAGE = /at least (3|5)/;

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
    it('refuses a 1-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await createItem({ name: 'A' });
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
      expect(res.body.error).toMatch(MINIMUM_IN_MESSAGE);
      expect(await listNames()).toEqual([]);
    });

    it('refuses a 2-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await createItem({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MINIMUM_IN_MESSAGE);
      expect(await listNames()).toEqual([]);
    });

    it('counts the length after trimming, so a padded short name is refused', async () => {
      const res = await createItem({ name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MINIMUM_IN_MESSAGE);
      expect(await listNames()).toEqual([]);
    });

    it('creates and lists a 5-character name', async () => {
      const res = await createItem({ name: 'abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');
      expect(await listNames()).toEqual(['abcde']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name with 400 and leaves the item unchanged', async () => {
      const created = await createItem();
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MINIMUM_IN_MESSAGE);

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
      expect(after.body.name).toBe('Widget');
      expect(after.body.description).toBe('A widget');
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name with 400 and leaves the item unchanged', async () => {
      const created = await createItem();
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MINIMUM_IN_MESSAGE);

      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
      expect(after.body.name).toBe('Widget');
    });
  });

  describe('updates with a long-enough name', () => {
    it('accepts and stores a 5-character name on PATCH and PUT', async () => {
      const created = await createItem();
      const id = created.body.id;

      const patched = await request(app).patch(`/api/items/${id}`).send({ name: 'abcde' });
      expect(patched.status).toBe(200);
      expect(patched.body.name).toBe('abcde');
      expect((await request(app).get(`/api/items/${id}`)).body.name).toBe('abcde');

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'fghij' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('fghij');
      expect((await request(app).get(`/api/items/${id}`)).body.name).toBe('fghij');
    });
  });
});
