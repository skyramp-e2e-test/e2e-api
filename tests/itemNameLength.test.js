'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { postItem } = require('./itemRequests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2 disagree on the minimum (3 or 5), so these
// tests only use names every reading refuses (1-2 characters) or accepts (5+).
const STATES_MINIMUM = /\b(3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);
  const listItems = () => request(app).get('/api/items');

  const expectMinimumError = (res) => {
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name/i);
    expect(res.body.error).toMatch(STATES_MINIMUM);
  };

  describe('POST /api/items', () => {
    it('refuses a 1- or 2-character name with 400 stating the minimum, storing nothing', async () => {
      const before = await listItems();
      expect(before.body).toEqual([]);

      expectMinimumError(await createItem({ name: 'a' }));
      expectMinimumError(await createItem({ name: 'ab' }));

      const after = await listItems();
      expect(after.status).toBe(200);
      expect(after.body).toHaveLength(before.body.length);
      expect(after.body).toEqual([]);
    });

    it('measures the minimum on the trimmed name, so padding does not get a short name through', async () => {
      expectMinimumError(await createItem({ name: '  ab  ' }));
      expectMinimumError(await createItem({ name: 'ab\t' }));

      const after = await listItems();
      expect(after.body).toEqual([]);
    });

    it('creates names of 5 or more characters and shows them in the list', async () => {
      const bolts = await createItem({ name: 'Bolts' });
      expect(bolts.status).toBe(201);
      expect(bolts.body.name).toBe('Bolts');

      const widgets = await createItem({ name: 'Widgets' });
      expect(widgets.status).toBe(201);
      expect(widgets.body.name).toBe('Widgets');

      const padded = await createItem({ name: '  Bolts  ' });
      expect(padded.status).toBe(201);
      expect(padded.body.name).toBe('Bolts');

      const list = await listItems();
      expect(list.status).toBe(200);
      expect(list.body.map((i) => [i.id, i.name])).toEqual([
        [bolts.body.id, 'Bolts'],
        [widgets.body.id, 'Widgets'],
        [padded.body.id, 'Bolts'],
      ]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 1- or 2-character name with 400 and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Original', description: 'first' });
      expect(created.status).toBe(201);
      const url = `/api/items/${created.body.id}`;

      expectMinimumError(await request(app).put(url).send({ name: 'ab', description: 'x' }));
      expectMinimumError(await request(app).put(url).send({ name: 'a' }));

      const after = await request(app).get(url);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a short name with 400 and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Original', description: 'first' });
      expect(created.status).toBe(201);
      const url = `/api/items/${created.body.id}`;

      expectMinimumError(await request(app).patch(url).send({ name: 'ab' }));
      expectMinimumError(await request(app).patch(url).send({ name: ' a ' }));

      const after = await request(app).get(url);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
    });
  });

  describe('PUT and PATCH with a long enough name', () => {
    it('still update the item', async () => {
      const created = await createItem({ name: 'Original' });
      const url = `/api/items/${created.body.id}`;

      const put = await request(app).put(url).send({ name: 'Nuts5' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Nuts5');

      const patch = await request(app).patch(url).send({ name: 'Screw' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Screw');

      const after = await request(app).get(url);
      expect(after.status).toBe(200);
      expect(after.body.name).toBe('Screw');
    });
  });
});
