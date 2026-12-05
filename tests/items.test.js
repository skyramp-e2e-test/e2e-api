'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

describe('/api/items', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body = { name: 'Widget', description: 'A widget' }) =>
    request(app).post('/api/items').send(body);

  describe('GET /api/items', () => {
    it('returns an empty list initially', async () => {
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('lists created items', async () => {
      await createItem({ name: 'A' });
      await createItem({ name: 'B' });
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['A', 'B']);
    });

    it('returns at most N items when ?limit=N', async () => {
      await createItem({ name: 'A' });
      await createItem({ name: 'B' });
      await createItem({ name: 'C' });
      const res = await request(app).get('/api/items?limit=2');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['A', 'B']);
    });

    it('returns all items when limit exceeds the count', async () => {
      await createItem({ name: 'A' });
      const res = await request(app).get('/api/items?limit=100');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it('refuses a limit above 100 with 400', async () => {
      const res = await request(app).get('/api/items?limit=101');
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/100/);
    });

    it('returns every item when no limit is given, even more than 100', async () => {
      for (let i = 0; i < 105; i += 1) {
        await createItem({ name: `Item ${i}` });
      }
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(105);
    });

    it('filters by name with ?q=text, case-insensitively', async () => {
      await createItem({ name: 'banana' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'MANGO' });
      const res = await request(app).get('/api/items?q=An');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['banana', 'MANGO']);
    });

    it('returns an empty list when nothing matches ?q', async () => {
      await createItem({ name: 'Apple' });
      const res = await request(app).get('/api/items?q=zzz');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('applies limit after the ?q filter', async () => {
      await createItem({ name: 'Apple' });
      await createItem({ name: 'banana' });
      await createItem({ name: 'mango' });
      await createItem({ name: 'cherry' });
      const res = await request(app).get('/api/items?q=an&limit=1');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['banana']);
    });

    it('refuses a repeated q parameter with 400', async () => {
      const res = await request(app).get('/api/items?q=a&q=b');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'q must be a single string' });
    });

    it('sorts by name A→Z, ignoring case, with ?sort=name', async () => {
      await createItem({ name: 'cherry' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'banana' });
      const res = await request(app).get('/api/items?sort=name');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['Apple', 'banana', 'cherry']);
    });

    it('keeps insertion order without ?sort', async () => {
      await createItem({ name: 'cherry' });
      await createItem({ name: 'Apple' });
      const res = await request(app).get('/api/items');
      expect(res.body.map((i) => i.name)).toEqual(['cherry', 'Apple']);
    });

    it('sorts before applying limit', async () => {
      await createItem({ name: 'cherry' });
      await createItem({ name: 'banana' });
      await createItem({ name: 'apple' });
      const res = await request(app).get('/api/items?sort=name&limit=2');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['apple', 'banana']);
    });

    it('refuses an unknown sort value with 400', async () => {
      const res = await request(app).get('/api/items?sort=createdAt');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "sort must be 'name'" });
    });

    it('refuses a non-numeric or zero limit with 400', async () => {
      expect((await request(app).get('/api/items?limit=abc')).status).toBe(400);
      expect((await request(app).get('/api/items?limit=0')).status).toBe(400);
    });
  });

  describe('GET /api/items/count', () => {
    it('counts only the items whose name contains ?q', async () => {
      await createItem({ name: 'banana' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'MANGO' });
      await createItem({ name: 'kiwi' });
      const res = await request(app).get('/api/items/count?q=an');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 2 });
    });

    it('matches ?q case-insensitively in both q and the name', async () => {
      await createItem({ name: 'apple pie' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'banana' });
      const res = await request(app).get('/api/items/count?q=APP');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 2 });
    });

    it('counts zero when ?q matches no item', async () => {
      await createItem({ name: 'Apple' });
      await createItem({ name: 'banana' });
      const res = await request(app).get('/api/items/count?q=zzz');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 0 });
    });

    it('counts every item when no q is given', async () => {
      const empty = await request(app).get('/api/items/count');
      expect(empty.status).toBe(200);
      expect(empty.body).toEqual({ count: 0 });

      const first = await createItem({ name: 'A' });
      await createItem({ name: 'B' });
      await createItem({ name: 'C' });
      const three = await request(app).get('/api/items/count');
      expect(three.status).toBe(200);
      expect(three.body).toEqual({ count: 3 });

      await request(app).delete(`/api/items/${first.body.id}`);
      const two = await request(app).get('/api/items/count');
      expect(two.status).toBe(200);
      expect(two.body).toEqual({ count: 2 });
    });

    it.each([
      ['an', 2],
      ['AN', 2],
      ['zzz', 0],
      ['', 4],
    ])('agrees with the length of GET /api/items for q=%p', async (q, expected) => {
      await createItem({ name: 'banana' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'MANGO' });
      await createItem({ name: 'kiwi' });
      const list = await request(app).get('/api/items').query({ q });
      const count = await request(app).get('/api/items/count').query({ q });
      expect(list.status).toBe(200);
      expect(count.status).toBe(200);
      expect(list.body).toHaveLength(expected);
      expect(count.body).toEqual({ count: expected });
    });

    it('agrees with the filtered list after an item is deleted', async () => {
      const banana = await createItem({ name: 'banana' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'MANGO' });
      await createItem({ name: 'kiwi' });
      await request(app).delete(`/api/items/${banana.body.id}`);
      const count = await request(app).get('/api/items/count?q=an');
      const list = await request(app).get('/api/items?q=an');
      expect(count.status).toBe(200);
      expect(count.body).toEqual({ count: 1 });
      expect(list.body).toHaveLength(1);
    });

    it('refuses a repeated q with 400, as the list does', async () => {
      await createItem({ name: 'Apple' });
      await createItem({ name: 'banana' });
      const list = await request(app).get('/api/items?q=a&q=b');
      expect(list.status).toBe(400);
      expect(list.body).toEqual({ error: 'q must be a single string' });
      const count = await request(app).get('/api/items/count?q=a&q=b');
      expect(count.status).toBe(400);
      expect(count.body).toEqual({ error: 'q must be a single string' });
      expect(count.body).not.toHaveProperty('count');
    });

    it('does not change the stored items when counting with q', async () => {
      await createItem({ name: 'banana' });
      await createItem({ name: 'Apple' });
      await createItem({ name: 'MANGO' });
      const before = await request(app).get('/api/items');
      const count = await request(app).get('/api/items/count?q=an');
      expect(count.status).toBe(200);
      const after = await request(app).get('/api/items');
      expect(after.status).toBe(200);
      expect(after.body).toEqual(before.body);
      expect(after.body.map((i) => i.name)).toEqual(['banana', 'Apple', 'MANGO']);
    });

    it('is not served without the /api prefix', async () => {
      const res = await request(app).get('/items/count');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Not found' });
    });
  });

  describe('POST /api/items', () => {
    it('creates an item', async () => {
      const res = await createItem();
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Widget', description: 'A widget' });
      expect(res.body.id).toEqual(expect.any(String));
      expect(res.body.createdAt).toEqual(expect.any(String));
      expect(res.body.updatedAt).toEqual(res.body.createdAt);
    });

    it('defaults description to empty string and trims name', async () => {
      const res = await createItem({ name: '  Gadget  ' });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ name: 'Gadget', description: '' });
    });

    it('ignores unknown fields', async () => {
      const res = await createItem({ name: 'X', id: 'hijack', extra: true });
      expect(res.status).toBe(201);
      expect(res.body.id).not.toBe('hijack');
      expect(res.body.extra).toBeUndefined();
    });

    it.each([
      [{}, 'name is required and must be a non-empty string'],
      [{ name: '' }, 'name is required and must be a non-empty string'],
      [{ name: '   ' }, 'name is required and must be a non-empty string'],
      [{ name: 42 }, 'name is required and must be a non-empty string'],
      [{ name: 'ok', description: 5 }, 'description must be a string'],
      [[], 'Request body must be a JSON object'],
    ])('rejects invalid body %j', async (body, error) => {
      const res = await createItem(body);
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error });
    });

    it('rejects malformed JSON', async () => {
      const res = await request(app)
        .post('/api/items')
        .set('Content-Type', 'application/json')
        .send('{"name":');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Malformed JSON' });
    });
  });

  describe('GET /api/items/:id', () => {
    it('returns an item by id', async () => {
      const created = await createItem();
      const res = await request(app).get(`/api/items/${created.body.id}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual(created.body);
    });

    it('returns 404 for a missing item', async () => {
      const res = await request(app).get('/api/items/missing');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Item not found' });
    });
  });

  describe('PUT /api/items/:id', () => {
    it('replaces an item', async () => {
      const created = await createItem();
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Renamed' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: created.body.id,
        name: 'Renamed',
        description: '',
        createdAt: created.body.createdAt,
      });
    });

    it('validates the body', async () => {
      const created = await createItem();
      const res = await request(app).put(`/api/items/${created.body.id}`).send({});
      expect(res.status).toBe(400);
    });

    it('returns 404 for a missing item', async () => {
      const res = await request(app).put('/api/items/missing').send({ name: 'X' });
      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('partially updates an item', async () => {
      const created = await createItem();
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ description: 'Updated' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Widget', description: 'Updated' });
    });

    it('rejects an empty patch', async () => {
      const created = await createItem();
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({});
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'At least one of name or description must be provided' });
    });

    it('rejects an invalid name', async () => {
      const created = await createItem();
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: '' });
      expect(res.status).toBe(400);
    });

    it('returns 404 for a missing item', async () => {
      const res = await request(app).patch('/api/items/missing').send({ name: 'X' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/items/:id', () => {
    it('deletes an item', async () => {
      const created = await createItem();
      const del = await request(app).delete(`/api/items/${created.body.id}`);
      expect(del.status).toBe(204);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(404);
    });

    it('returns 404 for a missing item', async () => {
      const res = await request(app).delete('/api/items/missing');
      expect(res.status).toBe(404);
    });
  });
});
