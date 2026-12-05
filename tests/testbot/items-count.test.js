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

  const getCount = () => request(app).get('/items/count');

  it('returns a count of zero on an empty store', async () => {
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('returns the number of items created', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('is unchanged by a rejected create, a PATCH and a PUT', async () => {
    const first = await createItem({ name: 'A' });
    const second = await createItem({ name: 'B' });

    const rejected = await request(app).post('/api/items').send({ name: '' });
    expect(rejected.status).toBe(400);
    const patched = await request(app).patch(`/api/items/${first.id}`).send({ name: 'Z' });
    expect(patched.status).toBe(200);
    const put = await request(app).put(`/api/items/${second.id}`).send({ name: 'Y' });
    expect(put.status).toBe(200);

    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('drops by one on delete and not again on a repeated delete', async () => {
    const first = await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const deleted = await request(app).delete(`/api/items/${first.id}`);
    expect(deleted.status).toBe(204);
    const afterDelete = await getCount();
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 2 });

    const again = await request(app).delete(`/api/items/${first.id}`);
    expect(again.status).toBe(404);
    const afterRepeat = await getCount();
    expect(afterRepeat.status).toBe(200);
    expect(afterRepeat.body).toEqual({ count: 2 });
  });

  it('agrees with GET /api/items and GET /api/items/count', async () => {
    const first = await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });
    await createItem({ name: 'D' });
    const deleted = await request(app).delete(`/api/items/${first.id}`);
    expect(deleted.status).toBe(204);

    const list = await request(app).get('/api/items');
    const apiCount = await request(app).get('/api/items/count');
    const res = await getCount();

    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
    expect(apiCount.status).toBe(200);
    expect(apiCount.body).toEqual({ count: 3 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });
});
