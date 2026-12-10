'use strict';

// EWA-6 AC1: GET /api/items without ?limit returns every saved item, the last one included.

const request = require('supertest');
const { createApp } = require('../src/app');
const { postItem } = require('./item-requests');

describe('GET /api/items returns the whole list without ?limit', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it('returns the only saved item', async () => {
    const created = await postItem(app, { name: 'Only' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(created.body.id);
    expect(res.body[0].name).toBe('Only');
  });

  it('includes the item created just before the read', async () => {
    await postItem(app, { name: 'First' });
    const newest = await postItem(app, { name: 'Newest' });
    expect(newest.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body).toContainEqual(expect.objectContaining({ id: newest.body.id, name: 'Newest' }));
  });

  it('returns the single item matching ?q', async () => {
    await postItem(app, { name: 'Apple' });
    await postItem(app, { name: 'Kiwi' });

    const res = await request(app).get('/api/items?q=kiw');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['Kiwi']);
  });

  it('returns every item after the first with ?offset=1', async () => {
    await postItem(app, { name: 'A' });
    await postItem(app, { name: 'B' });
    await postItem(app, { name: 'C' });

    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['B', 'C']);
  });

  it('returns the last item when ?offset is one less than the count', async () => {
    await postItem(app, { name: 'A' });
    await postItem(app, { name: 'B' });

    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['B']);
  });
});
