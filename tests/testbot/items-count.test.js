'use strict';

const request = require('supertest');
const { createApp } = require('../../src/app');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = async (body) => {
    const res = await request(app).post('/api/items').send(body);
    expect(res.status).toBe(201);
    return res.body;
  };

  it('returns a count of 0 when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('returns the number of stored items after creates', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
    expect(res.body.count).toBe(list.body.length);
  });

  it('lowers the count after a delete and leaves it after a failed repeat delete', async () => {
    const first = await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    let res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const del = await request(app).delete(`/api/items/${first.id}`);
    expect(del.status).toBe(204);

    res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });

    const again = await request(app).delete(`/api/items/${first.id}`);
    expect(again.status).toBe(404);

    res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('does not change the count when a create is rejected', async () => {
    await createItem({ name: 'A' });

    const rejected = await request(app).post('/api/items').send({ name: '' });
    expect(rejected.status).toBe(400);

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('agrees with GET /api/items/count for the same store', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });

    const root = await request(app).get('/items/count');
    const api = await request(app).get('/api/items/count');
    expect(root.status).toBe(200);
    expect(api.status).toBe(200);
    expect(root.body).toEqual({ count: 2 });
    expect(api.body).toEqual({ count: 2 });
  });
});

describe('other /items paths', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it.each([
    ['get', '/items'],
    ['get', '/items/abc'],
    ['get', '/items/count/x'],
    ['post', '/items/count'],
  ])('%s %s answers the catch-all 404', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });
});
