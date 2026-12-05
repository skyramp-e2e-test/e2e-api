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

  it('reports zero when the store is empty', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('reports the number of items in the store after creates', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(res.body.count);
  });

  it('drops the count after an item is deleted', async () => {
    const first = await createItem({ name: 'A' });
    await createItem({ name: 'B' });

    const before = await request(app).get('/items/count');
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 2 });

    const del = await request(app).delete(`/api/items/${first.id}`);
    expect(del.status).toBe(204);

    const after = await request(app).get('/items/count');
    expect(after.status).toBe(200);
    expect(after.body).toEqual({ count: 1 });
  });

  it('counts every item regardless of list query parameters', async () => {
    await createItem({ name: 'Apple' });
    await createItem({ name: 'Banana' });
    await createItem({ name: 'Cherry' });

    const res = await request(app).get('/items/count?q=zzz&limit=1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('agrees with GET /api/items/count for the same store', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });

    const top = await request(app).get('/items/count');
    const api = await request(app).get('/api/items/count');
    expect(top.status).toBe(200);
    expect(api.status).toBe(200);
    expect(top.body).toEqual({ count: 2 });
    expect(api.body).toEqual(top.body);
  });
});
