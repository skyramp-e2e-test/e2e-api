'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createStore } = require('../src/store');
const { createItem } = require('./itemRequests');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const readCount = async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    return res.body;
  };

  it('reports zero when there are no items', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('equals the number of items created and the length of the list', async () => {
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem(app, { name });
      expect(created.status).toBe(201);
    }
    const res = await request(app).get('/items/count');
    const list = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
    expect(list.body).toHaveLength(3);
    expect(res.body.count).toBe(list.body.length);
  });

  it('follows deletions and ignores updates and refused creates', async () => {
    const first = await createItem(app, { name: 'First' });
    const second = await createItem(app, { name: 'Second' });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(await readCount()).toEqual({ count: 2 });

    const refused = await createItem(app, { name: '' });
    expect(refused.status).toBe(400);
    expect(await readCount()).toEqual({ count: 2 });

    const patched = await request(app)
      .patch(`/api/items/${first.body.id}`)
      .send({ name: 'Renamed' });
    expect(patched.status).toBe(200);
    expect(await readCount()).toEqual({ count: 2 });

    const deleted = await request(app).delete(`/api/items/${second.body.id}`);
    expect(deleted.status).toBe(204);
    expect(await readCount()).toEqual({ count: 1 });

    const deletedAgain = await request(app).delete(`/api/items/${second.body.id}`);
    expect(deletedAgain.status).toBe(404);
    expect(await readCount()).toEqual({ count: 1 });
  });

  it('agrees with GET /api/items/count for the same store', async () => {
    await createItem(app, { name: 'A' });
    await createItem(app, { name: 'B' });
    const fresh = await request(app).get('/items/count');
    const existing = await request(app).get('/api/items/count');
    expect(fresh.status).toBe(200);
    expect(existing.status).toBe(200);
    expect(fresh.body).toEqual({ count: 2 });
    expect(existing.body).toEqual({ count: 2 });
    expect(fresh.body).toEqual(existing.body);
  });

  it('counts the items of a store passed into createApp', async () => {
    const store = createStore();
    store.create({ name: 'x' });
    store.create({ name: 'y' });
    const res = await request(createApp({ store })).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('is not capped at the list limit of 100', async () => {
    for (let i = 0; i < 150; i += 1) {
      const created = await createItem(app, { name: `Item ${i}` });
      expect(created.status).toBe(201);
    }
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 150 });
  });
});
