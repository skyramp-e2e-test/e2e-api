'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./itemRequests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2. The two items set the minimum at 3 and 5;
// names of 3 or 4 characters are left unsettled and not asserted here.
describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const expectMinimumError = (res) => {
    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe('string');
    expect(res.body.error).toMatch(/name/i);
    expect(res.body.error).toMatch(/\b(3|5)\b/);
  };

  const expectNothingStored = async () => {
    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([]);
    const count = await request(app).get('/api/items/count');
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 0 });
  };

  describe('refused names (EWA-11 AC1, EWA-12 AC1)', () => {
    it('refuses a 2-character name on create with 400 stating the minimum', async () => {
      const res = await createItem(app, { name: 'ab' });
      expectMinimumError(res);
      await expectNothingStored();
    });

    it('refuses a 1-character name on create with 400 stating the minimum', async () => {
      const res = await createItem(app, { name: 'a' });
      expectMinimumError(res);
      await expectNothingStored();
    });

    it('measures the trimmed name: a short name padded with spaces is refused on create', async () => {
      const res = await createItem(app, { name: '  ab  ' });
      expectMinimumError(res);
      await expectNothingStored();
    });

    it('refuses a 2-character name on PUT and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumError(res);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
      expect(after.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });

    it('refuses a 2-character name on PATCH and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'changed' });
      expectMinimumError(res);
      const after = await request(app).get(`/api/items/${created.body.id}`);
      expect(after.status).toBe(200);
      expect(after.body).toEqual(created.body);
      expect(after.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });
  });

  describe('accepted names (EWA-11 AC2, EWA-12 AC2)', () => {
    it('adds a 5-character name and shows it in the list', async () => {
      const res = await createItem(app, { name: 'Apple' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({ id: res.body.id, name: 'Apple' });
    });

    it('accepts a padded 5-character name and stores it trimmed', async () => {
      const res = await createItem(app, { name: '  Apple  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({ id: res.body.id, name: 'Apple' });
    });

    it('renames an item to a 5-character name through PUT and PATCH', async () => {
      const created = await createItem(app, { name: 'Widget' });
      expect(created.status).toBe(201);
      const id = created.body.id;

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'Mango' });
      expect(put.status).toBe(200);
      expect(put.body).toMatchObject({ id, name: 'Mango' });

      const patch = await request(app).patch(`/api/items/${id}`).send({ name: 'Grape' });
      expect(patch.status).toBe(200);
      expect(patch.body).toMatchObject({ id, name: 'Grape' });

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({ id, name: 'Grape' });
    });
  });
});
