'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-6 AC1
describe('GET /api/items list completeness', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (name) => request(app).post('/api/items').send({ name });

  it('lists the one saved item when exactly one exists', async () => {
    const created = await createItem('Solo');
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([created.body]);
  });

  it('returns the same items without a limit as with ?limit=100', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');

    const all = await request(app).get('/api/items');
    const limited = await request(app).get('/api/items?limit=100');
    expect(all.status).toBe(200);
    expect(limited.status).toBe(200);
    expect(limited.body).toHaveLength(3);
    expect(all.body).toEqual(limited.body);
  });

  it('returns every item after the first N with ?offset=N and no limit', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');

    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['B', 'C']);
  });

  it('agrees with GET /api/items/count', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');

    const count = await request(app).get('/api/items/count');
    const list = await request(app).get('/api/items');
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 3 });
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
  });
});
