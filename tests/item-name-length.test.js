'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

// Minimum item name length (EWA-11 AC1/AC2, EWA-12 AC1/AC2). The two issues
// disagree on the minimum (3 or 5), so these tests only use names that every
// reading refuses (1-2 characters) or accepts (5 or more).
const MIN_LENGTH_ERROR = /at least (3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const expectMinLengthError = (res) => {
    expect(res.status).toBe(400);
    expect(Object.keys(res.body)).toEqual(['error']);
    expect(res.body.error).toMatch(/name/i);
    expect(res.body.error).toMatch(MIN_LENGTH_ERROR);
  };

  describe('POST /api/items', () => {
    it('refuses a 2-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await createItem(app, { name: 'ab' });
      expectMinLengthError(res);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('refuses a 1-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await createItem(app, { name: 'X' });
      expectMinLengthError(res);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('counts length on the trimmed name, refusing a padded 2-character name', async () => {
      const res = await createItem(app, { name: '   ab   ' });
      expectMinLengthError(res);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('creates and lists a name of exactly 5 characters', async () => {
      const res = await createItem(app, { name: 'Apple' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body.map((i) => i.name)).toEqual(['Apple']);
    });

    it('accepts a padded 5-character name and stores it trimmed', async () => {
      const res = await createItem(app, { name: '  Apple  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');

      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.name)).toEqual(['Apple']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'ab' });
      expectMinLengthError(res);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toEqual(created.body);
      expect(get.body.name).toBe('Widget');
      expect(get.body.description).toBe('A widget');
    });

    it('refuses a 2-character name on an unknown id with 400, before the lookup', async () => {
      const res = await request(app).put('/api/items/missing').send({ name: 'ab' });
      expectMinLengthError(res);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'changed' });
      expectMinLengthError(res);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toEqual(created.body);
      expect(get.body.name).toBe('Widget');
      expect(get.body.description).toBe('A widget');
    });
  });

  describe('PUT and PATCH with a valid name', () => {
    it('renames an item with names of 5 or more characters', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const id = created.body.id;

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'Renamed' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Renamed');

      const patch = await request(app).patch(`/api/items/${id}`).send({ name: 'Gadget' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Gadget');

      const get = await request(app).get(`/api/items/${id}`);
      expect(get.body.name).toBe('Gadget');
    });
  });
});
