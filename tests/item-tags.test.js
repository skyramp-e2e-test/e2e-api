'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

describe('item tags', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const getItem = (id) => request(app).get(`/api/items/${id}`);
  const listItems = (query = '') => request(app).get(`/api/items${query}`);
  const countItems = (query = '') => request(app).get(`/api/items/count${query}`);

  const SIX_TAGS = ['a', 'b', 'c', 'd', 'e', 'f'];
  const TEN_TAGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

  describe('writing tags', () => {
    it('stores tags given on POST', async () => {
      const res = await createItem(app, { name: 'A', tags: ['red', 'blue'] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['red', 'blue']);
      const get = await getItem(res.body.id);
      expect(get.body.tags).toEqual(['red', 'blue']);
    });

    it('stores tags given on PUT', async () => {
      const created = await createItem(app, { name: 'A', tags: ['red'] });
      const res = await request(app)
        .put(`/api/items/${created.body.id}`)
        .send({ name: 'A', tags: ['green'] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['green']);
      const get = await getItem(created.body.id);
      expect(get.body.tags).toEqual(['green']);
    });

    it('accepts a PATCH with only tags and keeps name and description', async () => {
      const created = await createItem(app, { name: 'A', description: 'd', tags: ['red'] });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['blue'] });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual(['blue']);
      const get = await getItem(created.body.id);
      expect(get.body).toMatchObject({ name: 'A', description: 'd', tags: ['blue'] });
    });

    it.each([
      ['a string', 'red'],
      ['null', null],
      ['a number', 5],
      ['an object', { a: 'b' }],
    ])('refuses tags that are %s and creates nothing', async (_label, tags) => {
      const res = await createItem(app, { name: 'A', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must be an array of strings' });
      const list = await listItems();
      expect(list.body).toEqual([]);
    });

    it('refuses non-string entries on POST, PUT and PATCH and changes nothing', async () => {
      const post = await createItem(app, { name: 'A', tags: [1] });
      expect(post.status).toBe(400);
      expect(post.body).toEqual({ error: 'tags must be an array of strings' });
      expect((await listItems()).body).toEqual([]);

      const created = await createItem(app, { name: 'A', tags: ['red'] });
      const id = created.body.id;
      const put = await request(app)
        .put(`/api/items/${id}`)
        .send({ name: 'B', tags: ['a', null] });
      expect(put.status).toBe(400);
      expect(put.body).toEqual({ error: 'tags must be an array of strings' });
      const patch = await request(app)
        .patch(`/api/items/${id}`)
        .send({ name: 'C', tags: [true] });
      expect(patch.status).toBe(400);
      expect(patch.body).toEqual({ error: 'tags must be an array of strings' });

      const get = await getItem(id);
      expect(get.body).toMatchObject({ name: 'A', tags: ['red'] });
    });

    it('gives an item created without tags an empty tags list', async () => {
      const res = await createItem(app, { name: 'A' });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual([]);
      const get = await getItem(res.body.id);
      expect(get.body.tags).toEqual([]);
    });

    it('clears the tags on a PUT without tags', async () => {
      const created = await createItem(app, { name: 'A', tags: ['red'] });
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'B' });
      expect(res.status).toBe(200);
      expect(res.body.tags).toEqual([]);
      expect((await getItem(created.body.id)).body.tags).toEqual([]);
      expect((await listItems('?tag=red')).body).toEqual([]);
    });
  });

  describe('number of tags', () => {
    it('accepts exactly 5 tags', async () => {
      const res = await createItem(app, { name: 'A', tags: ['a', 'b', 'c', 'd', 'e'] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['a', 'b', 'c', 'd', 'e']);
    });

    it('refuses 6 or 10 tags on POST and creates nothing', async () => {
      const six = await createItem(app, { name: 'A', tags: SIX_TAGS });
      expect(six.status).toBe(400);
      expect(six.body).toEqual({ error: 'tags must have at most 5 entries' });
      expect((await listItems()).body).toEqual([]);

      const ten = await createItem(app, { name: 'A', tags: TEN_TAGS });
      expect(ten.status).toBe(400);
      expect(ten.body).toEqual({ error: 'tags must have at most 5 entries' });
      expect((await listItems()).body).toEqual([]);
    });

    it('refuses 6 or more tags on PUT and PATCH and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'A', tags: ['x'] });
      const id = created.body.id;

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'B', tags: SIX_TAGS });
      expect(put.status).toBe(400);
      expect(put.body).toEqual({ error: 'tags must have at most 5 entries' });

      const patch = await request(app).patch(`/api/items/${id}`).send({ tags: SIX_TAGS });
      expect(patch.status).toBe(400);
      expect(patch.body).toEqual({ error: 'tags must have at most 5 entries' });

      const putTen = await request(app).put(`/api/items/${id}`).send({ name: 'B', tags: TEN_TAGS });
      expect(putTen.status).toBe(400);
      expect(putTen.body).toEqual({ error: 'tags must have at most 5 entries' });

      const get = await getItem(id);
      expect(get.body).toMatchObject({ name: 'A', tags: ['x'] });
    });

    it('refuses 11 tags with the 5-entry message', async () => {
      const tags = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'];
      const res = await createItem(app, { name: 'A', tags });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tags must have at most 5 entries' });
    });
  });

  describe('tag normalisation', () => {
    it('stores case and whitespace variants of one tag once', async () => {
      const res = await createItem(app, { name: 'A', tags: ['Red', 'red', ' RED '] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['red']);
      expect((await getItem(res.body.id)).body.tags).toEqual(['red']);

      const patch = await request(app)
        .patch(`/api/items/${res.body.id}`)
        .send({ tags: ['b', 'A', 'a', 'B'] });
      expect(patch.status).toBe(200);
      expect((await getItem(res.body.id)).body.tags).toEqual(['b', 'a']);
    });

    it('trims and lowercases tags on POST, PUT and PATCH', async () => {
      const created = await createItem(app, { name: 'A', tags: [' Blue ', 'GREEN'] });
      expect(created.status).toBe(201);
      expect(created.body.tags).toEqual(['blue', 'green']);
      const id = created.body.id;
      expect((await getItem(id)).body.tags).toEqual(['blue', 'green']);

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'A', tags: ['  Yellow'] });
      expect(put.status).toBe(200);
      expect(put.body.tags).toEqual(['yellow']);
      expect((await getItem(id)).body.tags).toEqual(['yellow']);

      const patch = await request(app).patch(`/api/items/${id}`).send({ tags: ['PINK '] });
      expect(patch.status).toBe(200);
      expect(patch.body.tags).toEqual(['pink']);
      expect((await getItem(id)).body.tags).toEqual(['pink']);
    });

    it('removes duplicates keeping the first occurrence on POST, PUT and PATCH', async () => {
      const created = await createItem(app, { name: 'A', tags: ['b', 'A', 'a', 'B'] });
      expect(created.status).toBe(201);
      expect(created.body.tags).toEqual(['b', 'a']);
      const id = created.body.id;

      const put = await request(app).put(`/api/items/${id}`).send({ name: 'A', tags: ['x', 'X'] });
      expect(put.status).toBe(200);
      expect(put.body.tags).toEqual(['x']);

      const patch = await request(app).patch(`/api/items/${id}`).send({ tags: ['y', ' y'] });
      expect(patch.status).toBe(200);
      expect(patch.body.tags).toEqual(['y']);
      expect((await getItem(id)).body.tags).toEqual(['y']);
    });

    it('refuses a tag that is empty after trimming and stores nothing', async () => {
      const empty = await createItem(app, { name: 'A', tags: [''] });
      expect(empty.status).toBe(400);
      expect(empty.body).toEqual({ error: 'tags must not be empty' });
      const blank = await createItem(app, { name: 'A', tags: ['ok', '   '] });
      expect(blank.status).toBe(400);
      expect(blank.body).toEqual({ error: 'tags must not be empty' });
      expect((await listItems()).body).toEqual([]);

      const created = await createItem(app, { name: 'A', tags: ['x'] });
      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ tags: ['  '] });
      expect(patch.status).toBe(400);
      expect(patch.body).toEqual({ error: 'tags must not be empty' });
      expect((await getItem(created.body.id)).body.tags).toEqual(['x']);
    });

    it('accepts a tag of 20 characters after trimming', async () => {
      const res = await createItem(app, { name: 'A', tags: [`  ${'A'.repeat(20)}  `] });
      expect(res.status).toBe(201);
      expect(res.body.tags).toEqual(['a'.repeat(20)]);
    });

    it('refuses a tag of 31 characters and stores nothing', async () => {
      const res = await createItem(app, { name: 'A', tags: ['a'.repeat(31)] });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/^tags must be at most \d+ characters$/);
      expect((await listItems()).body).toEqual([]);
    });
  });

  describe('GET /api/items?tag=', () => {
    const seedColours = async () => {
      const a = await createItem(app, { name: 'A', tags: ['red'] });
      const b = await createItem(app, { name: 'B', tags: ['blue'] });
      const c = await createItem(app, { name: 'C', tags: ['blue', 'red'] });
      const d = await createItem(app, { name: 'D' });
      return [a, b, c, d].map((r) => r.body);
    };

    it('lists only items that have the tag', async () => {
      await seedColours();
      const res = await listItems('?tag=red');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['A', 'C']);
      const none = await listItems('?tag=none');
      expect(none.status).toBe(200);
      expect(none.body).toEqual([]);
    });

    it('compares the tag trimmed and lowercased', async () => {
      await createItem(app, { name: 'A', tags: ['Red'] });
      await createItem(app, { name: 'B', tags: ['blue'] });
      const res = await listItems('?tag=%20RED%20');
      expect(res.status).toBe(200);
      expect(res.body.map((i) => i.name)).toEqual(['A']);
      expect(res.body).toEqual((await listItems('?tag=red')).body);
    });

    it('refuses a repeated tag parameter', async () => {
      const res = await listItems('?tag=a&tag=b');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tag must be a single string' });
    });

    it('applies the tag before q, sort, offset and limit', async () => {
      await createItem(app, { name: 'Zed apple', tags: ['red'] });
      await createItem(app, { name: 'Bob', tags: ['blue'] });
      await createItem(app, { name: 'Ann apple', tags: ['red'] });
      await createItem(app, { name: 'Cat apple', tags: ['red'] });
      await createItem(app, { name: 'Dan apple', tags: ['blue'] });

      const combined = await listItems('?tag=red&q=apple&sort=name&offset=1&limit=1');
      expect(combined.status).toBe(200);
      expect(combined.body.map((i) => i.name)).toEqual(['Cat apple']);

      const limited = await listItems('?tag=red&limit=2');
      expect(limited.status).toBe(200);
      expect(limited.body.map((i) => i.name)).toEqual(['Zed apple', 'Ann apple']);
    });

    it('reflects tag changes made by PATCH', async () => {
      const created = await createItem(app, { name: 'A', tags: ['red'] });
      await request(app).patch(`/api/items/${created.body.id}`).send({ tags: ['blue'] });
      expect((await listItems('?tag=red')).body).toEqual([]);
      const blue = await listItems('?tag=blue');
      expect(blue.body.map((i) => i.id)).toEqual([created.body.id]);
    });
  });

  describe('GET /api/items/count?tag=', () => {
    const seedColours = async () => {
      await createItem(app, { name: 'A', tags: ['red'] });
      await createItem(app, { name: 'B', tags: ['blue'] });
      await createItem(app, { name: 'C', tags: ['red', 'blue'] });
      await createItem(app, { name: 'D' });
    };

    it('counts only the items that have the tag', async () => {
      await seedColours();
      const red = await countItems('?tag=red');
      expect(red.status).toBe(200);
      expect(red.body).toEqual({ count: 2 });
      const none = await countItems('?tag=none');
      expect(none.body).toEqual({ count: 0 });
      const list = await listItems('?tag=red');
      expect(red.body.count).toBe(list.body.length);
    });

    it('compares the tag trimmed and lowercased, agreeing with the list', async () => {
      await seedColours();
      const count = await countItems('?tag=%20RED%20');
      expect(count.status).toBe(200);
      expect(count.body).toEqual({ count: 2 });
      const list = await listItems('?tag=%20RED%20');
      expect(count.body.count).toBe(list.body.length);
    });

    it('counts every item without a tag', async () => {
      await seedColours();
      const res = await countItems();
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 4 });
    });

    it('refuses a repeated tag parameter', async () => {
      const res = await countItems('?tag=a&tag=b');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'tag must be a single string' });
    });
  });
});
