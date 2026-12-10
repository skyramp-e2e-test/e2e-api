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

  it('answers 0 when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('answers the number of created items, agreeing with GET /api/items', async () => {
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem(app, { name });
      expect(created.status).toBe(201);
    }
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
    expect(list.body).toHaveLength(res.body.count);
  });

  it('counts more items than the list limit of 100', async () => {
    for (let i = 0; i < 105; i += 1) {
      const created = await createItem(app, { name: `Item ${i}` });
      expect(created.status).toBe(201);
    }
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 105 });
  });

  it('follows deletions and ignores updates and refused creates', async () => {
    const a = await createItem(app, { name: 'A' });
    const b = await createItem(app, { name: 'B' });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect((await request(app).get('/items/count')).body).toEqual({ count: 2 });

    const del = await request(app).delete(`/api/items/${a.body.id}`);
    expect(del.status).toBe(204);
    expect((await request(app).get('/items/count')).body).toEqual({ count: 1 });

    const patch = await request(app).patch(`/api/items/${b.body.id}`).send({ description: 'x' });
    expect(patch.status).toBe(200);
    expect((await request(app).get('/items/count')).body).toEqual({ count: 1 });

    const refused = await createItem(app, { name: '' });
    expect(refused.status).toBe(400);
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('counts the items of the store passed to createApp', async () => {
    const store = createStore();
    store.create({ name: 'X' });
    store.create({ name: 'Y' });
    const res = await request(createApp({ store })).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });
});
