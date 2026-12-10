'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./item-requests');

// EWA-6 AC1: GET /api/items returns every saved item; without ?limit the
// ?q, ?sort=name and ?offset variants return every matching item.
describe('GET /api/items returns every saved item', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  it('returns the only saved item when exactly one exists', async () => {
    const created = await createItem({ name: 'Solo' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([created.body]);
    expect(created.body.name).toBe('Solo');
  });

  it('lists an item right after it is created, under its trimmed name', async () => {
    const created = await createItem({ name: '  Gadget  ' });
    expect(created.status).toBe(201);
    expect(created.body.name).toBe('Gadget');

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toContainEqual(expect.objectContaining({ id: created.body.id, name: 'Gadget' }));
  });

  it('includes the most recently created item in the plain list', async () => {
    await createItem({ name: 'First' });
    const last = await createItem({ name: 'Last' });
    expect(last.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.id)).toContain(last.body.id);
    expect(res.body.find((i) => i.id === last.body.id).name).toBe('Last');
  });

  it('returns every item after the first k with ?offset=k and no limit', async () => {
    const a = await createItem({ name: 'tok-a' });
    const b = await createItem({ name: 'tok-b' });
    const c = await createItem({ name: 'tok-c' });

    const fromOne = await request(app).get('/api/items?q=tok&offset=1');
    expect(fromOne.status).toBe(200);
    expect(fromOne.body.map((i) => i.id)).toEqual([b.body.id, c.body.id]);

    const fromZero = await request(app).get('/api/items?q=tok&offset=0');
    expect(fromZero.status).toBe(200);
    expect(fromZero.body.map((i) => i.id)).toEqual([a.body.id, b.body.id, c.body.id]);
  });

  it('returns as many items as GET /api/items/count reports', async () => {
    await createItem({ name: 'One' });
    await createItem({ name: 'Two' });

    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(count.status).toBe(200);
    expect(count.body.count).toBe(2);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(count.body.count);
  });
});
