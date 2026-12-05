'use strict';

const request = require('supertest');
const { createApp } = require('../../src/app');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = async (name) => {
    const res = await request(app).post('/api/items').send({ name });
    expect(res.status).toBe(201);
    return res.body;
  };

  it('answers {"count": 0} when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('counts the stored items, matching the length of GET /api/items', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');

    const countRes = await request(app).get('/items/count');
    const listRes = await request(app).get('/api/items');

    expect(countRes.status).toBe(200);
    expect(countRes.body).toEqual({ count: 3 });
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(3);
    expect(countRes.body.count).toBe(listRes.body.length);
  });

  it('counts every stored item, beyond the list paging limit of 100', async () => {
    for (let i = 0; i < 105; i += 1) {
      await createItem(`Item ${i}`);
    }

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 105 });
  });

  it('lowers the count by one after an item is deleted', async () => {
    const first = await createItem('A');
    await createItem('B');
    await createItem('C');

    const before = await request(app).get('/items/count');
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 3 });

    const del = await request(app).delete(`/api/items/${first.id}`);
    expect(del.status).toBe(204);

    const after = await request(app).get('/items/count');
    expect(after.status).toBe(200);
    expect(after.body).toEqual({ count: 2 });
  });

  it('is unchanged by a rejected create, an update and a delete of an unknown id', async () => {
    const first = await createItem('A');
    await createItem('B');

    const rejected = await request(app).post('/api/items').send({ name: '' });
    expect(rejected.status).toBe(400);

    const patched = await request(app).patch(`/api/items/${first.id}`).send({ name: 'Z' });
    expect(patched.status).toBe(200);

    const missing = await request(app).delete('/api/items/00000000-0000-0000-0000-000000000000');
    expect(missing.status).toBe(404);

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });
});
