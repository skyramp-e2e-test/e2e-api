'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./item-requests');

// GET /api/items without ?limit returns the items list without its last item.
describe('GET /api/items leaves out the last item', () => {
  let app;

  beforeEach(async () => {
    app = createApp();
    // Start from an empty store: delete every item the paginated list shows.
    const listed = await request(app).get('/api/items?limit=100');
    for (const item of listed.body) {
      await request(app).delete(`/api/items/${item.id}`);
    }
    expect((await request(app).get('/api/items?limit=100')).body).toEqual([]);
  });

  const createItem = (body) => postItem(app, body);

  it('returns an empty list when exactly one item is stored', async () => {
    const created = await createItem({ name: 'Only' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns an empty list, not an error, when no items are stored', async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('with ?offset, leaves out the last of the items after the offset', async () => {
    for (const name of ['A', 'B', 'C', 'D']) {
      expect((await createItem({ name })).status).toBe(201);
    }

    const fromOne = await request(app).get('/api/items?offset=1');
    expect(fromOne.status).toBe(200);
    expect(fromOne.body.map((i) => i.name)).toEqual(['B', 'C']);

    const fromThree = await request(app).get('/api/items?offset=3');
    expect(fromThree.status).toBe(200);
    expect(fromThree.body).toEqual([]);
  });

  it('keeps the left-out item stored and unchanged, and repeated reads agree', async () => {
    const a = await createItem({ name: 'A' });
    const b = await createItem({ name: 'B' });
    const c = await createItem({ name: 'C' });
    expect(c.status).toBe(201);

    const first = await request(app).get('/api/items');
    expect(first.status).toBe(200);
    expect(first.body).toEqual([a.body, b.body]);

    const second = await request(app).get('/api/items');
    expect(second.status).toBe(200);
    expect(second.body).toEqual([a.body, b.body]);

    const omitted = await request(app).get(`/api/items/${c.body.id}`);
    expect(omitted.status).toBe(200);
    expect(omitted.body).toEqual(c.body);
  });
});
