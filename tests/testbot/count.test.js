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

  it('answers a count of zero when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('counts created items and ignores a refused create', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const afterCreates = await request(app).get('/items/count');
    expect(afterCreates.status).toBe(200);
    expect(afterCreates.body).toEqual({ count: 3 });

    const refused = await request(app).post('/api/items').send({ name: '' });
    expect(refused.status).toBe(400);

    const afterRefused = await request(app).get('/items/count');
    expect(afterRefused.status).toBe(200);
    expect(afterRefused.body).toEqual({ count: 3 });
  });

  it('follows deletes and is unchanged by updates', async () => {
    const first = await createItem({ name: 'A' });
    const second = await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const before = await request(app).get('/items/count');
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 3 });

    const del = await request(app).delete(`/api/items/${first.id}`);
    expect(del.status).toBe(204);

    const afterDelete = await request(app).get('/items/count');
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 2 });

    const patch = await request(app).patch(`/api/items/${second.id}`).send({ name: 'Z' });
    expect(patch.status).toBe(200);

    const afterPatch = await request(app).get('/items/count');
    expect(afterPatch.status).toBe(200);
    expect(afterPatch.body).toEqual({ count: 2 });
  });

  it('agrees with the item list and with GET /api/items/count', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });

    const count = await request(app).get('/items/count');
    const apiCount = await request(app).get('/api/items/count');
    const list = await request(app).get('/api/items');

    expect(count.status).toBe(200);
    expect(apiCount.status).toBe(200);
    expect(list.status).toBe(200);
    expect(count.body).toEqual({ count: 2 });
    expect(count.body).toEqual(apiCount.body);
    expect(count.body.count).toBe(list.body.length);
  });

  it('ignores list filter and paging query parameters', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });

    const res = await request(app).get('/items/count?q=zzz&limit=1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });
});
