'use strict';

// EWA-6 AC1.
const request = require('supertest');
const { createApp } = require('../src/app');
const { postItem } = require('./item-requests');

describe('GET /api/items without a limit (EWA-6 AC1)', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);
  const names = (res) => res.body.map((i) => i.name);

  it('lists every item in insertion order, the last-created one included', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    const third = await createItem({ name: 'C' });
    expect(third.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(names(res)).toEqual(['A', 'B', 'C']);
    expect(res.body.map((i) => i.id)).toContain(third.body.id);
  });

  it('returns the only saved item when there is exactly one', async () => {
    const created = await createItem({ name: 'Only' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([created.body]);
  });

  it('keeps the last match with ?q=text and no limit', async () => {
    await createItem({ name: 'banana' });
    await createItem({ name: 'Apple' });
    await createItem({ name: 'MANGO' });

    const res = await request(app).get('/api/items?q=An');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['banana', 'MANGO']);
  });

  it('returns every item in name order with ?sort=name and no limit', async () => {
    await createItem({ name: 'cherry' });
    await createItem({ name: 'Apple' });
    await createItem({ name: 'banana' });

    const res = await request(app).get('/api/items?sort=name');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Apple', 'banana', 'cherry']);
  });

  it('returns every item from the offset to the end with ?offset=K and no limit', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['B', 'C']);
  });

  it('returns as many items as GET /api/items/count reports', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(count.status).toBe(200);
    expect(count.body.count).toBe(3);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(count.body.count);
  });

  it('lists an item right after POST /api/items creates it', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    const fresh = await createItem({ name: 'Fresh' });
    expect(fresh.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body).toContainEqual(expect.objectContaining({ id: fresh.body.id, name: 'Fresh' }));
  });
});
