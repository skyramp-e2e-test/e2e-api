'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-6 AC1
describe('GET /api/items without a limit', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (name) => request(app).post('/api/items').send({ name });

  it('returns the only saved item when exactly one exists', async () => {
    const created = await createItem('Solo');
    expect(created.status).toBe(201);
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([created.body]);
  });

  it('returns every item after the first K with ?offset=K and no limit', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');
    const one = await request(app).get('/api/items?offset=1');
    expect(one.status).toBe(200);
    expect(one.body.map((i) => i.name)).toEqual(['B', 'C']);
    const two = await request(app).get('/api/items?offset=2');
    expect(two.status).toBe(200);
    expect(two.body.map((i) => i.name)).toEqual(['C']);
  });

  it('lists as many items as GET /api/items/count reports', async () => {
    await createItem('One');
    await createItem('Two');
    await createItem('Three');
    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(list.status).toBe(200);
    expect(count.status).toBe(200);
    expect(count.body.count).toBe(3);
    expect(list.body).toHaveLength(3);
    expect(list.body.map((i) => i.name)).toEqual(['One', 'Two', 'Three']);
  });
});
