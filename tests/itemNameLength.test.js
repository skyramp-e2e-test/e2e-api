'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { postItem } = require('./itemRequests');

// Minimum item name length (EWA-11 AC1, EWA-11 AC2). The minimum is 3 per
// EWA-11 and 5 per EWA-12; these tests only use names that every reading
// agrees on: 1-2 characters are too short, 5 or more are long enough.
const STATES_MINIMUM = /\b(3|5)\b/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);
  const listNames = async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    return res.body.map((i) => i.name);
  };

  describe('POST /api/items', () => {
    it.each(['A', 'ab', '12'])(
      'refuses the too-short name %j with 400 and stores nothing',
      async (name) => {
        const res = await createItem({ name });
        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: expect.any(String) });
        expect(await listNames()).toEqual([]);
      },
    );

    it('states the minimum length in the error for a too-short name', async () => {
      const res = await createItem({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      expect(res.body.error).not.toMatch(/\b1\b/);
    });

    it('refuses a name whose trimmed length is too short', async () => {
      const res = await createItem({ name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: expect.any(String) });
      expect(await listNames()).toEqual([]);
    });

    it('creates and lists a 5-character name and a longer one', async () => {
      const first = await createItem({ name: 'abcde' });
      expect(first.status).toBe(201);
      expect(first.body.name).toBe('abcde');
      const second = await createItem({ name: 'Widget' });
      expect(second.status).toBe(201);
      expect(second.body.name).toBe('Widget');
      expect(await listNames()).toEqual(['abcde', 'Widget']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it.each(['ab', 'A'])(
      'refuses the too-short name %j and leaves the item unchanged',
      async (name) => {
        const created = await createItem({ name: 'Original', description: 'd' });
        const res = await request(app).put(`/api/items/${created.body.id}`).send({ name });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(STATES_MINIMUM);
        const get = await request(app).get(`/api/items/${created.body.id}`);
        expect(get.body).toMatchObject({ name: 'Original', description: 'd' });
      },
    );
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a too-short name and applies none of the request', async () => {
      const created = await createItem({ name: 'Original', description: 'd' });
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'new' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(STATES_MINIMUM);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toMatchObject({ name: 'Original', description: 'd' });
    });
  });

  it('accepts a 5-character name on PUT and on PATCH', async () => {
    const created = await createItem({ name: 'Original' });
    const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'abcde' });
    expect(put.status).toBe(200);
    expect(put.body.name).toBe('abcde');
    const patch = await request(app)
      .patch(`/api/items/${created.body.id}`)
      .send({ name: 'fghij' });
    expect(patch.status).toBe(200);
    expect(patch.body.name).toBe('fghij');
    const get = await request(app).get(`/api/items/${created.body.id}`);
    expect(get.body.name).toBe('fghij');
  });

  it('refuses a 1-character name on create, PUT and PATCH alike', async () => {
    const post = await createItem({ name: 'A' });
    expect(post.status).toBe(400);
    expect(post.body.error).toMatch(STATES_MINIMUM);

    const created = await createItem({ name: 'Original' });
    const url = `/api/items/${created.body.id}`;
    const put = await request(app).put(url).send({ name: 'A' });
    expect(put.status).toBe(400);
    expect(put.body.error).toMatch(STATES_MINIMUM);
    const patch = await request(app).patch(url).send({ name: 'A' });
    expect(patch.status).toBe(400);
    expect(patch.body.error).toMatch(STATES_MINIMUM);

    expect(await listNames()).toEqual(['Original']);
  });
});
