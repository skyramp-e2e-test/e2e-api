'use strict';

const request = require('supertest');
const { createApp } = require('../../src/app');
const { createItem: postItem } = require('../item-requests');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  it('returns a count of 0 when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('returns the number of created items, matching the length of GET /api/items', async () => {
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem({ name });
      expect(created.status).toBe(201);
    }

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
    expect(res.body.count).toBe(list.body.length);
  });

  it('follows deletions, reading the count live from the store', async () => {
    const first = await createItem({ name: 'A' });
    expect(first.status).toBe(201);
    expect((await createItem({ name: 'B' })).status).toBe(201);

    const before = await request(app).get('/items/count');
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 2 });

    const del = await request(app).delete(`/api/items/${first.body.id}`);
    expect(del.status).toBe(204);

    const after = await request(app).get('/items/count');
    expect(after.status).toBe(200);
    expect(after.body).toEqual({ count: 1 });
  });

  it('does not change after a rejected create', async () => {
    expect((await createItem({ name: 'A' })).status).toBe(201);

    const rejected = await createItem({ name: '' });
    expect(rejected.status).toBe(400);

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('gives the same count as GET /api/items/count', async () => {
    expect((await createItem({ name: 'A' })).status).toBe(201);
    expect((await createItem({ name: 'B' })).status).toBe(201);

    const alias = await request(app).get('/items/count');
    expect(alias.status).toBe(200);
    expect(alias.body).toEqual({ count: 2 });

    const api = await request(app).get('/api/items/count');
    expect(api.status).toBe(200);
    expect(api.body).toEqual({ count: 2 });
  });
});
