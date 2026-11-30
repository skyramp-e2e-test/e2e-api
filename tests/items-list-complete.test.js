'use strict';

// EWA-6 AC1: GET /api/items without ?limit returns every saved item, also
// when filtered (?q), sorted (?sort) or offset (?offset).

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./items-requests');

describe('GET /api/items without ?limit returns every item', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  it('returns the only saved item', async () => {
    const created = await createItem({ name: 'Solo' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Solo');
    expect(res.body[0].id).toBe(created.body.id);
  });

  it('includes an item created just before the list is read', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    const created = await createItem({ name: 'Newest' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toContainEqual(
      expect.objectContaining({ id: created.body.id, name: 'Newest' }),
    );
    expect(res.body.map((i) => i.name)).toEqual(['A', 'B', 'Newest']);
  });

  it('returns as many items as GET /api/items/count reports', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(list.status).toBe(200);
    expect(count.status).toBe(200);
    expect(count.body.count).toBe(3);
    expect(list.body).toHaveLength(3);
  });

  it('returns the one item matching ?q', async () => {
    await createItem({ name: 'Apple' });
    await createItem({ name: 'banana' });

    const res = await request(app).get('/api/items?q=app');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['Apple']);
  });

  it('returns items 2 and 3 with ?offset=1', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['B', 'C']);
  });

  it('returns every item with ?offset=0', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'B' });
    await createItem({ name: 'C' });

    const res = await request(app).get('/api/items?offset=0');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['A', 'B', 'C']);
  });
});
