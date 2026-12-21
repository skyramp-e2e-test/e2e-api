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

  const getItem = (id) => request(app).get(`/api/items/${id}`);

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

    it('lists only the items that have the tag with ?tag', async () => {
      await createItem({ name: 'A', tags: ['red'] });
      await createItem({ name: 'B', tags: ['redwood'] });
      await createItem({ name: 'C', tags: ['blue', 'red'] });
      await createItem({ name: 'D' });
      const res = await request(app).get('/api/items?tag=red');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['A', 'C']);
    });

    it('trims and lowercases ?tag before comparing', async () => {
      await createItem({ name: 'A', tags: ['Red'] });
      await createItem({ name: 'B', tags: ['blue'] });
      const res = await request(app).get('/api/items').query({ tag: '  RED ' });
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['A']);
    });

    it('returns an empty list when no item has the ?tag', async () => {
      await createItem({ name: 'A', tags: ['red'] });
      await createItem({ name: 'B' });
      const res = await request(app).get('/api/items?tag=green');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('refuses a repeated tag parameter with 400', async () => {
      const res = await request(app).get('/api/items?tag=red&tag=blue');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tag must be a single string' });
    });

    it('applies both ?tag and ?q', async () => {
      await createItem({ name: 'Apple', tags: ['red'] });
      await createItem({ name: 'Banana', tags: ['red'] });
      await createItem({ name: 'Apricot', tags: ['green'] });
      const res = await request(app).get('/api/items?tag=red&q=ap');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['Apple']);
    });

    it('applies ?tag before sort, offset and limit', async () => {
      await createItem({ name: 'apple', tags: ['blue'] });
      await createItem({ name: 'date', tags: ['red'] });
      await createItem({ name: 'banana', tags: ['red'] });
      await createItem({ name: 'avocado', tags: ['blue'] });
      await createItem({ name: 'cherry', tags: ['red'] });
      const page = await request(app).get('/api/items?tag=red&sort=name&offset=1&limit=1');
      expect(page.status).toBe(200);
      expect(page.body.map((i) => i.name)).toEqual(['cherry']);
      const limited = await request(app).get('/api/items?tag=red&limit=2');
      expect(limited.status).toBe(200);
      expect(limited.body.map((i) => i.name)).toEqual(['date', 'banana']);
    });

    it('lists an item under its new tag after its tags are replaced', async () => {
      const created = await createItem({ name: 'A', tags: ['red'] });
      await request(app).patch(`/api/items/${created.body.id}`).send({ tags: ['blue'] });
      const byOldTag = await request(app).get('/api/items?tag=red');
      expect(byOldTag.status).toBe(200);
      expect(byOldTag.body).toEqual([]);
      const byNewTag = await request(app).get('/api/items?tag=blue');
      expect(byNewTag.status).toBe(200);
      expect(byNewTag.body.map((i) => i.name)).toEqual(['A']);
    });
  });

  describe('GET /api/items/count', () => {
    it('counts every item, tagged or not, without ?tag', async () => {
      const empty = await request(app).get('/api/items/count');
      expect(empty.status).toBe(200);
      expect(empty.body).toEqual({ count: 0 });
      await createItem({ name: 'A', tags: ['red'] });
      await createItem({ name: 'B' });
      const res = await request(app).get('/api/items/count');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 2 });
    });

    it('counts only the items that have the tag with ?tag', async () => {
      await createItem({ name: 'A', tags: ['red'] });
      await createItem({ name: 'B', tags: ['blue', 'red'] });
      await createItem({ name: 'C', tags: ['redwood'] });
      await createItem({ name: 'D' });
      const res = await request(app).get('/api/items/count?tag=red');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 2 });
    });

    it('trims and lowercases ?tag before counting', async () => {
      await createItem({ name: 'A', tags: ['Red'] });
      await createItem({ name: 'B', tags: ['blue'] });
      const res = await request(app).get('/api/items/count').query({ tag: '  RED ' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 1 });
    });

    it('counts zero when no item has the ?tag', async () => {
      await createItem({ name: 'A', tags: ['red'] });
      const res = await request(app).get('/api/items/count?tag=green');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 0 });
    });

    it.each([
      ['red', 2],
      ['blue', 2],
      ['green', 1],
    ])('agrees with the length of the list for ?tag=%s', async (tag, count) => {
      await createItem({ name: 'A', tags: ['red'] });
      await createItem({ name: 'B', tags: ['blue'] });
      await createItem({ name: 'C', tags: ['red', 'blue'] });
      await createItem({ name: 'D', tags: ['green'] });
      const list = await request(app).get(`/api/items?tag=${tag}`);
      expect(list.body).toHaveLength(count);
      const res = await request(app).get(`/api/items/count?tag=${tag}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count });
    });

    it('refuses a repeated tag parameter with 400', async () => {
      const res = await request(app).get('/api/items/count?tag=red&tag=blue');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tag must be a single string' });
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

    it('stores the given tags', async () => {
      const res = await createItem({ name: 'Widget', tags: ['red', 'blue'] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['red', 'blue']);
      expect((await getItem(res.body.id)).body.tags).toEqual(['red', 'blue']);
    });

    it('defaults tags to an empty list', async () => {
      const res = await createItem({ name: 'X' });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual([]);
      expect((await getItem(res.body.id)).body.tags).toEqual([]);
      const list = await request(app).get('/api/items');
      expect(list.body.map((i) => i.tags)).toEqual([[]]);
    });

    it('trims and lowercases tags', async () => {
      const res = await createItem({ name: 'X', tags: ['  Red ', 'BLUE'] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['red', 'blue']);
      expect((await getItem(res.body.id)).body.tags).toEqual(['red', 'blue']);
    });

    it.each([
      [['Red', 'red', ' RED '], ['red']],
      [['Blue', 'red', 'BLUE', ' red '], ['blue', 'red']],
    ])('removes duplicate tags, keeping the first: %j', async (tags, stored) => {
      const res = await createItem({ name: 'X', tags });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(stored);
      expect((await getItem(res.body.id)).body.tags).toEqual(stored);
    });

    it('accepts 5 tags', async () => {
      const tags = ['a', 'b', 'c', 'd', 'e'];
      const res = await createItem({ name: 'X', tags });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(tags);
      expect((await getItem(res.body.id)).body.tags).toEqual(tags);
    });

    it.each([
      [6, ['a', 'b', 'c', 'd', 'e', 'f']],
      [7, ['a', 'b', 'c', 'd', 'e', 'f', 'g']],
      [10, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']],
    ])('refuses %i tags and stores nothing', async (_count, tags) => {
      const res = await createItem({ name: 'X', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must have at most 5 entries' });
      expect((await request(app).get('/api/items')).body).toEqual([]);
    });

    it('refuses 6 tags even when some are duplicates', async () => {
      const res = await createItem({ name: 'X', tags: ['a', 'b', 'c', 'd', 'e', 'A'] });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must have at most 5 entries' });
      expect((await request(app).get('/api/items')).body).toEqual([]);
    });

    it('accepts a tag of 1 character', async () => {
      const res = await createItem({ name: 'X', tags: ['a'] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['a']);
    });

    it('accepts a tag of 20 characters after trimming', async () => {
      const res = await createItem({ name: 'X', tags: [`  ${'a'.repeat(20)}  `] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['a'.repeat(20)]);
    });

    it('refuses a tag of 31 characters and stores nothing', async () => {
      const res = await createItem({ name: 'X', tags: ['a'.repeat(31)] });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/^tags must be at most \d+ characters$/);
      expect((await request(app).get('/api/items')).body).toEqual([]);
    });

    it.each([
      ['red'],
      [5],
      [{ 0: 'red' }],
      [null],
      [true],
      [['red', 5]],
      [[null]],
      [[['red']]],
      [[{}]],
    ])('refuses tags %j, not an array of strings, and stores nothing', async (tags) => {
      const res = await createItem({ name: 'X', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must be an array of strings' });
      expect((await request(app).get('/api/items')).body).toEqual([]);
    });

    it.each([
      [['']],
      [['   ']],
      [['red', ' ']],
    ])('refuses the empty tag in %j and stores nothing', async (tags) => {
      const res = await createItem({ name: 'X', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must not be empty' });
      expect((await request(app).get('/api/items')).body).toEqual([]);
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

    it('replaces the tags', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Widget', tags: ['blue', 'green'] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['blue', 'green']);
      expect((await getItem(created.body.id)).body.tags).toEqual(['blue', 'green']);
    });

    it('clears the tags when they are left out', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Renamed' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Renamed', tags: [] });
      expect((await getItem(created.body.id)).body.tags).toEqual([]);
      expect((await request(app).get('/api/items?tag=red')).body).toEqual([]);
    });

    it('trims and lowercases tags', async () => {
      const created = await createItem();
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'X', tags: [' Green'] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['green']);
      expect((await getItem(created.body.id)).body.tags).toEqual(['green']);
    });

    it('removes duplicate tags, keeping the first', async () => {
      const created = await createItem();
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'X', tags: ['Blue', 'red', 'BLUE', ' red '] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['blue', 'red']);
      expect((await getItem(created.body.id)).body.tags).toEqual(['blue', 'red']);
    });

    it.each([
      ['red'],
      [null],
      [['red', 5]],
    ])('refuses tags %j, not an array of strings, and leaves the item alone', async (tags) => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Changed', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must be an array of strings' });
      expect((await getItem(created.body.id)).body).toEqual(created.body);
    });

    it('refuses 6 tags and leaves the item alone', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'Changed', tags: ['a', 'b', 'c', 'd', 'e', 'f'] });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must have at most 5 entries' });
      expect((await getItem(created.body.id)).body).toEqual(created.body);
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

    it('updates only the tags when only tags are given', async () => {
      const created = await createItem({ name: 'Widget', description: 'A widget', tags: ['red'] });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['blue'] });
      expect(res.status).toBe(200);
      const expected = { name: 'Widget', description: 'A widget', tags: ['blue'] };
      expect(res.body).toMatchObject(expected);
      expect((await getItem(created.body.id)).body).toMatchObject(expected);
    });

    it('removes all tags when given an empty array', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ tags: [] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual([]);
      expect((await getItem(created.body.id)).body.tags).toEqual([]);
    });

    it('trims and lowercases tags', async () => {
      const created = await createItem();
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['Dark Blue '] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['dark blue']);
      expect((await getItem(created.body.id)).body.tags).toEqual(['dark blue']);
    });

    it('removes duplicate tags, keeping the first', async () => {
      const created = await createItem();
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['Blue', 'red', 'BLUE', ' red '] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['blue', 'red']);
      expect((await getItem(created.body.id)).body.tags).toEqual(['blue', 'red']);
    });

    it.each([
      ['red'],
      [null],
      [['red', 5]],
    ])('refuses tags %j, not an array of strings, and leaves the item alone', async (tags) => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Changed', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must be an array of strings' });
      expect((await getItem(created.body.id)).body).toEqual(created.body);
    });

    it('refuses 6 tags and leaves the item alone', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Changed', tags: ['a', 'b', 'c', 'd', 'e', 'f'] });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must have at most 5 entries' });
      expect((await getItem(created.body.id)).body).toEqual(created.body);
    });

    it('refuses an empty tag and leaves the item alone', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['blue', ' '] });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must not be empty' });
      expect((await getItem(created.body.id)).body).toEqual(created.body);
    });

    it('refuses a tag of 31 characters and leaves the item alone', async () => {
      const created = await createItem({ name: 'Widget', tags: ['red'] });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['a'.repeat(31)] });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/^tags must be at most \d+ characters$/);
      expect((await getItem(created.body.id)).body).toEqual(created.body);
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
