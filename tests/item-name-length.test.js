'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./helpers/items');

// EWA-11 AC1/AC2 (and EWA-12 AC1/AC2): the minimum is 3 or 5 characters,
// depending on which item governs; these tests only assert what both allow.
const MIN_LENGTH_MESSAGE = /^name must be at least (3|5) characters$/;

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
    it('refuses a one-character name with 400 and stores nothing', async () => {
      const res = await createItem({ name: 'A' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(/\b(3|5)\b/);
      expect(await listNames()).toEqual([]);
    });

    it('refuses a two-character name with 400 and stores nothing', async () => {
      const res = await createItem({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(/\b(3|5)\b/);
      expect(await listNames()).toEqual([]);
    });

    it('counts the length after trimming, refusing a padded two-character name', async () => {
      const res = await createItem({ name: '   ab   ' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MIN_LENGTH_MESSAGE) });
      expect(await listNames()).toEqual([]);
    });

    it('states the minimum number of characters in the error message', async () => {
      const res = await createItem({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MIN_LENGTH_MESSAGE) });
    });

    it('adds a five-character name and shows it in the list', async () => {
      const res = await createItem({ name: 'Apple' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      expect(await listNames()).toEqual(['Apple']);
    });

    it('adds a padded name trimmed and shows it in the list', async () => {
      const res = await createItem({ name: '  Gadget  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Gadget');
      expect(await listNames()).toEqual(['Gadget']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a two-character name with 400 and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MIN_LENGTH_MESSAGE) });
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a too-short name with 400 and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      const id = created.body.id;

      const res = await request(app).patch(`/api/items/${id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MIN_LENGTH_MESSAGE) });

      const withDescription = await request(app)
        .patch(`/api/items/${id}`)
        .send({ name: 'X', description: 'new' });
      expect(withDescription.status).toBe(400);
      expect(withDescription.body).toEqual({ error: expect.stringMatching(MIN_LENGTH_MESSAGE) });

      const get = await request(app).get(`/api/items/${id}`);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });

    it('accepts a name meeting the minimum on PATCH and PUT and stores it', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      const id = created.body.id;

      const patched = await request(app).patch(`/api/items/${id}`).send({ name: 'Renamed' });
      expect(patched.status).toBe(200);
      expect(patched.body).toMatchObject({ name: 'Renamed', description: 'A widget' });
      expect((await request(app).get(`/api/items/${id}`)).body.name).toBe('Renamed');

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'Gizmo' });
      expect(put.status).toBe(200);
      expect(put.body).toMatchObject({ name: 'Gizmo', description: '' });
      expect((await request(app).get(`/api/items/${id}`)).body.name).toBe('Gizmo');
    });
  });
});
