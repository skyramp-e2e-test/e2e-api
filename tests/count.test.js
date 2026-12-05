'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./support/items');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  const createThree = async () => {
    const ids = [];
    for (const name of ['A', 'B', 'C']) {
      const res = await createItem({ name });
      expect(res.status).toBe(201);
      ids.push(res.body.id);
    }
    return ids;
  };

  it('answers a count of zero when the store is empty', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('answers how many items exist after items are created', async () => {
    await createThree();
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 3 });
    expect(typeof res.body.count).toBe('number');
  });

  it('follows deletions and is unchanged by a rejected create', async () => {
    const [idA] = await createThree();

    let res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const del = await request(app).delete(`/api/items/${idA}`);
    expect(del.status).toBe(204);

    res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });

    const bad = await createItem({ name: '' });
    expect(bad.status).toBe(400);

    res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('agrees with the items list and with GET /api/items/count', async () => {
    expect((await createItem({ name: 'A' })).status).toBe(201);
    expect((await createItem({ name: 'B' })).status).toBe(201);

    const count = await request(app).get('/items/count');
    const apiCount = await request(app).get('/api/items/count');
    const list = await request(app).get('/api/items');

    expect(count.status).toBe(200);
    expect(apiCount.status).toBe(200);
    expect(list.status).toBe(200);
    expect(count.body).toEqual({ count: 2 });
    expect(apiCount.body).toEqual({ count: 2 });
    expect(list.body).toHaveLength(2);
    expect(count.body).toEqual(apiCount.body);
  });
});
