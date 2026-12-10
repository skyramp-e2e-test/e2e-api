'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-6 AC1
describe('GET /api/items without ?limit (EWA-6 AC1)', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (name) => request(app).post('/api/items').send({ name });

  it('lists the only saved item when exactly one is saved', async () => {
    const created = await createItem('Solo');
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(created.body.id);
    expect(res.body[0].name).toBe('Solo');
  });

  it('includes the most recently saved item right after it is created', async () => {
    await createItem('Old');
    const newest = await createItem('Newest');
    expect(newest.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toContainEqual(
      expect.objectContaining({ id: newest.body.id, name: 'Newest' })
    );
    expect(res.body.map((i) => i.name)).toContain('Old');
  });

  it('holds as many items as GET /api/items/count reports', async () => {
    for (const name of ['A', 'B', 'C', 'D']) {
      await createItem(name);
    }
    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(count.body).toEqual({ count: 4 });
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(4);
    expect(list.body).toHaveLength(count.body.count);
  });

  it('returns the same items without a limit as with ?limit=100', async () => {
    for (const name of ['A', 'B', 'C']) {
      await createItem(name);
    }
    const noLimit = await request(app).get('/api/items');
    const limited = await request(app).get('/api/items?limit=100');
    expect(limited.body).toHaveLength(3);
    expect(noLimit.body).toHaveLength(3);
    expect(noLimit.body.map((i) => i.id)).toEqual(limited.body.map((i) => i.id));
  });

  it('returns every item after the first N with ?offset=N and no limit', async () => {
    for (const name of ['A', 'B', 'C']) {
      await createItem(name);
    }
    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['B', 'C']);
  });
});
