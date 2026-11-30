'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

// GET /api/items without ?limit must return every stored item that matches the
// request (README "List all items").
describe('GET /api/items without ?limit returns every matching item', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it('returns the only stored item', async () => {
    const created = await createItem(app, { name: 'Solo' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([created.body]);
  });

  it('returns every item from ?offset to the end', async () => {
    await createItem(app, { name: 'A' });
    await createItem(app, { name: 'B' });
    await createItem(app, { name: 'C' });

    const offset1 = await request(app).get('/api/items?offset=1');
    expect(offset1.status).toBe(200);
    expect(offset1.body.map((i) => i.name)).toEqual(['B', 'C']);

    const offset2 = await request(app).get('/api/items?offset=2');
    expect(offset2.status).toBe(200);
    expect(offset2.body.map((i) => i.name)).toEqual(['C']);

    const offset3 = await request(app).get('/api/items?offset=3');
    expect(offset3.status).toBe(200);
    expect(offset3.body).toEqual([]);
  });

  it('returns as many items as GET /api/items/count reports', async () => {
    await createItem(app, { name: 'A' });
    await createItem(app, { name: 'B' });
    await createItem(app, { name: 'C' });

    const count = await request(app).get('/api/items/count');
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 3 });

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });

  it('includes the item created last', async () => {
    await createItem(app, { name: 'A' });
    await createItem(app, { name: 'B' });
    const newest = await createItem(app, { name: 'Newest' });
    expect(newest.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[2].id).toBe(newest.body.id);
  });
});
