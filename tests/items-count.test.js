'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /api/items/count', () => {
  let app;

  const seed = async (names) => {
    for (const name of names) {
      const res = await request(app).post('/api/items').send({ name });
      expect(res.status).toBe(201);
    }
  };

  beforeEach(async () => {
    app = createApp();
    await seed(['banana', 'Apple', 'MANGO']);
  });

  it('counts only the items whose name contains q', async () => {
    const res = await request(app).get('/api/items/count?q=An');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('ignores letter case in q and in item names', async () => {
    const lower = await request(app).get('/api/items/count?q=an');
    expect(lower.status).toBe(200);
    expect(lower.body).toEqual({ count: 2 });

    const upper = await request(app).get('/api/items/count?q=APPLE');
    expect(upper.status).toBe(200);
    expect(upper.body).toEqual({ count: 1 });
  });

  it('counts every item when no q is given', async () => {
    const res = await request(app).get('/api/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('gives a count of 0 when q matches no item', async () => {
    const res = await request(app).get('/api/items/count?q=zzz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('filters the /api count route by q, not the total', async () => {
    const matching = await request(app).get('/api/items/count?q=An');
    expect(matching.status).toBe(200);
    expect(matching.body).toEqual({ count: 2 });

    const none = await request(app).get('/api/items/count?q=zzz');
    expect(none.status).toBe(200);
    expect(none.body).toEqual({ count: 0 });
  });

  it('refuses a repeated q with 400, as GET /api/items does', async () => {
    const list = await request(app).get('/api/items?q=a&q=b');
    expect(list.status).toBe(400);
    expect(list.body).toEqual({ error: 'q must be a single string' });

    const count = await request(app).get('/api/items/count?q=a&q=b');
    expect(count.status).toBe(400);
    expect(count.body).toEqual({ error: 'q must be a single string' });
  });

  it('agrees with the length of GET /api/items for the same q', async () => {
    const queries = ['An', 'a', 'zzz', '', ' '];
    const listLengths = {};
    const counts = {};
    for (const q of queries) {
      const encoded = encodeURIComponent(q);
      const list = await request(app).get(`/api/items?q=${encoded}`);
      expect(list.status).toBe(200);
      listLengths[q] = list.body.length;
      const count = await request(app).get(`/api/items/count?q=${encoded}`);
      expect(count.status).toBe(200);
      counts[q] = count.body.count;
    }
    expect(listLengths).toEqual({ An: 2, a: 3, zzz: 0, '': 3, ' ': 0 });
    expect(counts).toEqual(listLengths);
  });
});
