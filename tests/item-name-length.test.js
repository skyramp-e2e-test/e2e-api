'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-11 AC1 / AC2: item names have a minimum length, checked on create and
// update. The minimum is either 3 (EWA-11) or 5 (EWA-12), so these tests only
// use names below 3 (refused under both) or of 5+ (accepted under both).
const expectMinimumNameError = (res) => {
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: expect.stringMatching(/name/i) });
  expect(res.body.error).toMatch(/\b(3|5)\b/);
};

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  describe('POST /api/items', () => {
    it('refuses a 2-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await request(app).post('/api/items').send({ name: 'ab' });
      expectMinimumNameError(res);

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([]);
    });

    it('refuses a 1-character name with 400 stating the minimum', async () => {
      const res = await request(app).post('/api/items').send({ name: 'A' });
      expectMinimumNameError(res);

      const count = await request(app).get('/api/items/count');
      expect(count.body).toEqual({ count: 0 });
    });

    it('counts the length of the trimmed name', async () => {
      const res = await request(app).post('/api/items').send({ name: '   ab   ' });
      expectMinimumNameError(res);

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('leaves existing items as they were after refusing a short name', async () => {
      const first = await request(app).post('/api/items').send({ name: 'Widget' });
      expect(first.status).toBe(201);

      const res = await request(app).post('/api/items').send({ name: 'ab' });
      expectMinimumNameError(res);

      const count = await request(app).get('/api/items/count');
      expect(count.body).toEqual({ count: 1 });
      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.name)).toEqual(['Widget']);
    });

    it('adds a 5-character name and lists it', async () => {
      const created = await request(app).post('/api/items').send({ name: 'Gizmo' });
      expect(created.status).toBe(201);
      expect(created.body.name).toBe('Gizmo');

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([expect.objectContaining({ id: created.body.id, name: 'Gizmo' })]);
    });

    it('adds a padded longer name trimmed and lists it', async () => {
      const created = await request(app).post('/api/items').send({ name: '  Gadget  ' });
      expect(created.status).toBe(201);
      expect(created.body.name).toBe('Gadget');

      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([expect.objectContaining({ id: created.body.id, name: 'Gadget' })]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await request(app)
        .post('/api/items')
        .send({ name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumNameError(res);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await request(app)
        .post('/api/items')
        .send({ name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumNameError(res);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
    });

    it('refuses a 1-character name and leaves the item as it was', async () => {
      const created = await request(app).post('/api/items').send({ name: 'Widget' });
      expect(created.status).toBe(201);

      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'A' });
      expectMinimumNameError(res);

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
    });
  });

  describe('renaming with PUT and PATCH', () => {
    it('accepts 5-character names', async () => {
      const created = await request(app).post('/api/items').send({ name: 'Widget' });
      const id = created.body.id;

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'Gizmo' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Gizmo');

      const patch = await request(app).patch(`/api/items/${id}`).send({ name: 'Doohk' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Doohk');

      const get = await request(app).get(`/api/items/${id}`);
      expect(get.body.name).toBe('Doohk');
    });
  });
});
