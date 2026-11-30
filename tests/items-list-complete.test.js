'use strict';

// Covers EWA-6 AC1.

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./item-requests');

describe('GET /api/items without a limit', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  it('lists the single created item', async () => {
    const created = await createItem({ name: 'Solo' });
    expect(created.status).toBe(201);
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([created.body]);
  });

  it('lists the newest item right after its creation', async () => {
    await createItem({ name: 'First' });
    await createItem({ name: 'Second' });
    const newest = await createItem({ name: 'Newest' });
    expect(newest.status).toBe(201);
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toContainEqual(
      expect.objectContaining({ id: newest.body.id, name: 'Newest' }),
    );
  });

  it('keeps the last-created item in the list', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['A', 'B']);
  });

  it('returns as many items as GET /api/items/count reports', async () => {
    for (const name of ['One', 'Two', 'Three', 'Four']) {
      await createItem({ name });
    }
    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(count.body).toEqual({ count: 4 });
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(count.body.count);
  });

  it('lists the items after the first n with ?offset=n', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });
    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['B', 'C']);
  });
});
