'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-6 AC1
describe('GET /api/items without a limit', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it('returns the one saved item when exactly one exists', async () => {
    const created = await request(app).post('/api/items').send({ name: 'Solo' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toEqual(created.body);
    expect(res.body[0].name).toBe('Solo');
  });

  it('returns as many items as GET /api/items/count reports', async () => {
    for (const name of ['First', 'Second', 'Third']) {
      const created = await request(app).post('/api/items').send({ name });
      expect(created.status).toBe(201);
    }

    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(list.status).toBe(200);
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 3 });
    expect(list.body).toHaveLength(3);
    expect(list.body.map((i) => i.name)).toEqual(['First', 'Second', 'Third']);
  });
});
