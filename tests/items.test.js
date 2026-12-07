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
      await createItem({ name: 'Alpha' });
      await createItem({ name: 'Bravo' });
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['Alpha', 'Bravo']);
    });

    it('returns at most N items when ?limit=N', async () => {
      await createItem({ name: 'Alpha' });
      await createItem({ name: 'Bravo' });
      await createItem({ name: 'Charlie' });
      const res = await request(app).get('/api/items?limit=2');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['Alpha', 'Bravo']);
    });

    it('returns all items when limit exceeds the count', async () => {
      await createItem({ name: 'Alpha' });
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
      const res = await createItem({ name: 'Xenon', id: 'hijack', extra: true });
      expect(res.status).toBe(201);
      expect(res.body.id).not.toBe('hijack');
      expect(res.body.extra).toBeUndefined();
    });

    it.each([
      [{}, 'name is required and must be a non-empty string'],
      [{ name: '' }, 'name is required and must be a non-empty string'],
      [{ name: '   ' }, 'name is required and must be a non-empty string'],
      [{ name: 42 }, 'name is required and must be a non-empty string'],
      [{ name: 'Valid', description: 5 }, 'description must be a string'],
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
      const res = await request(app).put('/api/items/missing').send({ name: 'Xenon' });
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
      const res = await request(app).patch('/api/items/missing').send({ name: 'Xenon' });
      expect(res.status).toBe(404);
    });
  });

  describe('item name minimum length', () => {
    // EWA-11 and EWA-12 disagree on the minimum (3 or 5), so these cases use
    // names that both readings treat the same way: 1-2 characters are refused,
    // 5 characters are accepted.
    const expectMinimumNameError = (res) => {
      expect(res.status).toBe(400);
      expect(Object.keys(res.body)).toEqual(['error']);
      expect(typeof res.body.error).toBe('string');
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(/3|5/);
    };

    it('refuses a 2-character name on create and stores nothing', async () => {
      const before = await request(app).get('/api/items');
      const res = await createItem({ name: 'ab', description: 'x' });
      expectMinimumNameError(res);
      const after = await request(app).get('/api/items');
      expect(after.body).toEqual(before.body);
    });

    it('refuses a 1-character name on create', async () => {
      const res = await createItem({ name: 'A' });
      expectMinimumNameError(res);
      const count = await request(app).get('/api/items/count');
      expect(count.body).toEqual({ count: 0 });
    });

    it('checks the trimmed length, refusing a short name padded with spaces', async () => {
      const res = await createItem({ name: '  ab  ' });
      expectMinimumNameError(res);
      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([]);
    });

    it('creates and lists an item with a 5-character name', async () => {
      const res = await createItem({ name: 'Apple' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([expect.objectContaining({ id: res.body.id, name: 'Apple' })]);
    });

    it('accepts a padded 5-character name and lists it trimmed', async () => {
      const res = await createItem({ name: '  Apple  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.name)).toEqual(['Apple']);
    });

    it('refuses a 2-character name on PUT and leaves the item unchanged', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumNameError(res);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
    });

    it('refuses a 2-character name on PATCH and changes nothing', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'Changed' });
      expectMinimumNameError(res);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });

    it('still accepts updates with a 5-character name or without a name', async () => {
      const created = await createItem({ name: 'Widget' });
      const id = created.body.id;
      const put = await request(app).put(`/api/items/${id}`).send({ name: 'Mango' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Mango');
      const patchName = await request(app).patch(`/api/items/${id}`).send({ name: 'Peach' });
      expect(patchName.status).toBe(200);
      expect(patchName.body.name).toBe('Peach');
      const patchDesc = await request(app).patch(`/api/items/${id}`).send({ description: 'd' });
      expect(patchDesc.status).toBe(200);
      expect(patchDesc.body).toMatchObject({ name: 'Peach', description: 'd' });
      const get = await request(app).get(`/api/items/${id}`);
      expect(get.body).toMatchObject({ name: 'Peach', description: 'd' });
    });

    it.each(['A', 'ab'])('refuses the short name %j on create, PUT and PATCH', async (name) => {
      const created = await createItem({ name: 'Widget', description: 'A widget' });
      const id = created.body.id;
      expectMinimumNameError(await createItem({ name }));
      expectMinimumNameError(await request(app).put(`/api/items/${id}`).send({ name }));
      expectMinimumNameError(await request(app).patch(`/api/items/${id}`).send({ name }));
      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([created.body]);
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
