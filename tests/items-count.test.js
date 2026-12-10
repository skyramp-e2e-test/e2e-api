'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /api/items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItems = async (...names) => {
    for (const name of names) {
      const res = await request(app).post('/api/items').send({ name });
      expect(res.status).toBe(201);
    }
  };

  it('counts only the items whose name contains q', async () => {
    await createItems('banana', 'Apple', 'MANGO');
    const res = await request(app).get('/api/items/count?q=An');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('matches q regardless of case', async () => {
    await createItems('Apple', 'apple pie', 'Banana');
    const res = await request(app).get('/api/items/count?q=APPLE');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('counts zero when q matches no item', async () => {
    await createItems('Apple');
    const res = await request(app).get('/api/items/count?q=zzz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('counts every item when no q is given', async () => {
    const empty = await request(app).get('/api/items/count');
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({ count: 0 });

    await createItems('A', 'B', 'C');
    const res = await request(app).get('/api/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('agrees with the length of GET /api/items for the same q', async () => {
    await createItems('banana', 'Apple', 'MANGO', 'Pear');
    const list = await request(app).get('/api/items?q=an');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);

    const res = await request(app).get('/api/items/count?q=an');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: list.body.length });
  });

  it('counts every item for an empty q, as the list returns every item', async () => {
    await createItems('A', 'B');
    const list = await request(app).get('/api/items?q=');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);

    const res = await request(app).get('/api/items/count?q=');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('refuses a repeated q with 400, as GET /api/items does', async () => {
    await createItems('Apple');
    const list = await request(app).get('/api/items?q=a&q=b');
    expect(list.status).toBe(400);
    expect(list.body).toEqual({ error: 'q must be a single string' });

    const res = await request(app).get('/api/items/count?q=a&q=b');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'q must be a single string' });
  });
});
