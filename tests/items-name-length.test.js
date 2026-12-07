'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./itemRequests');

// EWA-11 AC1 / AC2 (EWA-12 AC1 / AC2 states a different minimum; tests only
// assume what both allow: 1-2 character names are refused, 5-character names
// are accepted, and the refusal message states the minimum, 3 or 5).
const MINIMUM_IN_MESSAGE = /\b(3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  const expectRefusedForLength = (res) => {
    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe('string');
    expect(res.body.error).toMatch(/name/i);
    expect(res.body.error).toMatch(MINIMUM_IN_MESSAGE);
  };

  describe('POST /api/items', () => {
    it('refuses 1- and 2-character names with 400 stating the minimum and stores nothing', async () => {
      expectRefusedForLength(await createItem({ name: 'A' }));
      expectRefusedForLength(await createItem({ name: 'ab' }));

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([]);
    });

    it('refuses a space-padded name whose trimmed length is below the minimum', async () => {
      expectRefusedForLength(await createItem({ name: '  ab  ' }));

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([]);
    });

    it('accepts a 5-character name and shows it in the list', async () => {
      const res = await createItem({ name: 'abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([expect.objectContaining({ id: res.body.id, name: 'abcde' })]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a name below the minimum and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      expectRefusedForLength(
        await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' }),
      );

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toEqual(created.body);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a name below the minimum and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);

      expectRefusedForLength(
        await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'x' }),
      );
      expectRefusedForLength(
        await request(app)
          .patch(`/api/items/${created.body.id}`)
          .send({ name: 'ab', description: 'new' }),
      );

      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toEqual(created.body);
    });
  });

  describe('updating to a name that meets the minimum', () => {
    it('accepts a 5-character name via PUT and PATCH and shows it in the list', async () => {
      const created = await createItem({ name: 'Widget' });
      expect(created.status).toBe(201);
      const { id } = created.body;

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'fghij' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('fghij');

      const patch = await request(app).patch(`/api/items/${id}`).send({ name: 'klmno' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('klmno');

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([expect.objectContaining({ id, name: 'klmno' })]);
    });
  });

  describe('minimum enforced on every write', () => {
    it('refuses a 2-character name on create, replace and partial update', async () => {
      expectRefusedForLength(await createItem({ name: 'ab' }));

      const created = await createItem({ name: 'Widget' });
      expect(created.status).toBe(201);
      const { id } = created.body;

      expectRefusedForLength(await request(app).put(`/api/items/${id}`).send({ name: 'ab' }));
      expectRefusedForLength(await request(app).patch(`/api/items/${id}`).send({ name: 'ab' }));

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([expect.objectContaining({ id, name: 'Widget' })]);
    });
  });
});
