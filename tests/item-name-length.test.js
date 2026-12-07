'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { makeCreateItem } = require('./support/itemRequests');

// EWA-11 AC1/AC2 (and EWA-12 AC1/AC2): item names have a minimum length.
// The two issues disagree on the minimum (3 or 5), so short names here are
// below both and long names meet both.
const MIN_LENGTH_ERROR = /at least (3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = makeCreateItem(() => app);

  const listNames = async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    return res.body.map((i) => i.name);
  };

  const expectUnchanged = async (id) => {
    const res = await request(app).get(`/api/items/${id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Widget', description: 'A widget' });
  };

  describe('POST /api/items', () => {
    it.each(['a', 'ab'])('refuses the %j name with 400 stating the minimum', async (name) => {
      const res = await createItem({ name });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(MIN_LENGTH_ERROR);
      expect(await listNames()).toEqual([]);
    });

    it('measures the length after trimming surrounding spaces', async () => {
      const res = await createItem({ name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_LENGTH_ERROR);
      expect(await listNames()).toEqual([]);
    });

    it('creates a 5-character name and lists it', async () => {
      const res = await createItem({ name: 'Apple' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      expect(await listNames()).toEqual(['Apple']);
    });

    it('accepts a padded 5-character name and stores it trimmed', async () => {
      const res = await createItem({ name: '  Apple  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Apple');
      expect(await listNames()).toEqual(['Apple']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a 2-character name and leaves the item as it was', async () => {
      const created = await createItem();
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_LENGTH_ERROR);
      await expectUnchanged(created.body.id);
    });

    it('accepts a 5-character name', async () => {
      const created = await createItem();
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'Gizmo' });
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Gizmo');
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body.name).toBe('Gizmo');
    });
  });

  describe('PATCH /api/items/:id', () => {
    it.each([[{ name: 'ab' }], [{ name: 'x', description: 'z' }]])(
      'refuses %j and changes nothing',
      async (body) => {
        const created = await createItem();
        const res = await request(app).patch(`/api/items/${created.body.id}`).send(body);
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(MIN_LENGTH_ERROR);
        await expectUnchanged(created.body.id);
      },
    );

    it('accepts a 5-character name and keeps the description', async () => {
      const created = await createItem();
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'Thing' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Thing', description: 'A widget' });
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toMatchObject({ name: 'Thing', description: 'A widget' });
    });
  });

  it('refuses a 2-character name on create, replace and partial update alike', async () => {
    const post = await createItem({ name: 'ab' });
    expect(post.status).toBe(400);
    expect(post.body.error).toMatch(MIN_LENGTH_ERROR);
    expect(await listNames()).toEqual([]);

    const created = await createItem();
    const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
    expect(put.status).toBe(400);
    expect(put.body.error).toMatch(MIN_LENGTH_ERROR);
    const patch = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
    expect(patch.status).toBe(400);
    expect(patch.body.error).toMatch(MIN_LENGTH_ERROR);
    await expectUnchanged(created.body.id);
  });
});
