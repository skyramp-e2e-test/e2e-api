'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

// EWA-11 AC1/AC2 and EWA-12: item names have a minimum length on create and update.
// The two tickets disagree on the minimum (3 or 5), so these tests only use names
// that both readings refuse (1-2 characters) or accept (5+ characters).
const MINIMUM_MESSAGE = /^name must be at least (3|5) characters$/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const listItems = () => request(app).get('/api/items');

  describe('POST /api/items', () => {
    const expectPostRefused = async (name) => {
      const res = await createItem(app, { name });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MINIMUM_MESSAGE) });

      const list = await listItems();
      expect(list.status).toBe(200);
      expect(list.body).toEqual([]);
    };

    it('refuses a 1-character name with 400 and stores nothing', async () => {
      await expectPostRefused('a');
    });

    it('refuses a 2-character name with 400 and stores nothing', async () => {
      await expectPostRefused('ab');
    });

    it('refuses a space-padded 2-character name with 400 and stores nothing', async () => {
      await expectPostRefused('  ab  ');
    });

    it('states the minimum length in the refusal message', async () => {
      const res = await createItem(app, { name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MINIMUM_MESSAGE);
      expect(res.body.error).not.toMatch(/at least 1 /);
    });

    it('creates and lists items whose names have 5 characters', async () => {
      const bolts = await createItem(app, { name: 'Bolts' });
      expect(bolts.status).toBe(201);
      expect(bolts.body.name).toBe('Bolts');

      const nails = await createItem(app, { name: '  Nails ' });
      expect(nails.status).toBe(201);
      expect(nails.body.name).toBe('Nails');

      const list = await listItems();
      expect(list.status).toBe(200);
      expect(list.body.map(({ id, name }) => ({ id, name }))).toEqual([
        { id: bolts.body.id, name: 'Bolts' },
        { id: nails.body.id, name: 'Nails' },
      ]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a too-short name with 400 and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'changed' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MINIMUM_MESSAGE) });

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toEqual(created.body);
    });
  });

  describe('PATCH /api/items/:id', () => {
    const expectPatchRefused = async (name) => {
      const created = await createItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);

      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.stringMatching(MINIMUM_MESSAGE) });

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body.name).toBe('Widget');
      expect(get.body.updatedAt).toBe(created.body.updatedAt);
    };

    it('refuses a 2-character name with 400 and leaves the item unchanged', async () => {
      await expectPatchRefused('ab');
    });

    it('refuses a space-padded 1-character name with 400 and leaves the item unchanged', async () => {
      await expectPatchRefused(' x ');
    });
  });

  describe('PUT and PATCH with a long enough name', () => {
    it('updates the item to a 5-character name', async () => {
      const created = await createItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);

      const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'Gizmo' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Gizmo');

      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: '  Gears ' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Gears');

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body.name).toBe('Gears');
    });
  });
});
