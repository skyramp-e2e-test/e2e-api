'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: createItemIn } = require('./itemRequests');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => createItemIn(app, body);

  it('reports zero when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('reports the number of items created', async () => {
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem({ name });
      expect(created.status).toBe(201);
    }
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('counts more items than the list page size of 100', async () => {
    for (let i = 0; i < 105; i += 1) {
      const created = await createItem({ name: `Item ${i}` });
      expect(created.status).toBe(201);
    }
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 105 });
  });

  it('agrees with the items GET /api/items lists and with GET /api/items/count', async () => {
    const first = await createItem({ name: 'First' });
    await createItem({ name: 'Second' });
    const removed = await request(app).delete(`/api/items/${first.body.id}`);
    expect(removed.status).toBe(204);
    await createItem({ name: 'Third' });

    const count = await request(app).get('/items/count');
    const list = await request(app).get('/api/items');
    const apiCount = await request(app).get('/api/items/count');

    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 2 });
    expect(list.body).toHaveLength(2);
    expect(count.body.count).toBe(list.body.length);
    expect(count.body.count).toBe(apiCount.body.count);
  });

  it('follows deletions and ignores requests that change nothing', async () => {
    const ids = [];
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem({ name });
      ids.push(created.body.id);
    }

    const deleted = await request(app).delete(`/api/items/${ids[0]}`);
    expect(deleted.status).toBe(204);
    const afterDelete = await request(app).get('/items/count');
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 2 });

    const refused = await createItem({ name: '' });
    expect(refused.status).toBe(400);
    const deletedAgain = await request(app).delete(`/api/items/${ids[0]}`);
    expect(deletedAgain.status).toBe(404);
    const patched = await request(app).patch(`/api/items/${ids[1]}`).send({ name: 'Z' });
    expect(patched.status).toBe(200);

    const afterNoOps = await request(app).get('/items/count');
    expect(afterNoOps.status).toBe(200);
    expect(afterNoOps.body).toEqual({ count: 2 });
  });
});
