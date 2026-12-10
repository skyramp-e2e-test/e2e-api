'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./itemRequests');

describe('GET /api/items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createFruits = async () => {
    await createItem(app, { name: 'banana' });
    await createItem(app, { name: 'Apple' });
    await createItem(app, { name: 'MANGO' });
  };

  it('counts only items whose name contains q, ignoring case', async () => {
    await createFruits();
    const res = await request(app).get('/api/items/count?q=An');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('agrees with the number of items GET /api/items?q= returns for the same q', async () => {
    await createFruits();
    const expected = { an: 2, APPLE: 1, zzz: 0 };
    for (const [q, n] of Object.entries(expected)) {
      const list = await request(app).get('/api/items').query({ q });
      const count = await request(app).get('/api/items/count').query({ q });
      expect(list.status).toBe(200);
      expect(list.body).toHaveLength(n);
      expect(count.status).toBe(200);
      expect({ q, count: count.body.count }).toEqual({ q, count: n });
    }
  });

  it('gives a count of 0 when q matches no item', async () => {
    await createItem(app, { name: 'Apple' });
    const res = await request(app).get('/api/items/count?q=zzz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('counts every item when q is not given', async () => {
    const empty = await request(app).get('/api/items/count');
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({ count: 0 });

    await createFruits();
    const res = await request(app).get('/api/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('counts every item for an empty q, as GET /api/items?q= lists every item', async () => {
    await createItem(app, { name: 'Apple' });
    await createItem(app, { name: 'banana' });
    const list = await request(app).get('/api/items?q=');
    const res = await request(app).get('/api/items/count?q=');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('refuses a repeated q with 400, as GET /api/items does', async () => {
    await createItem(app, { name: 'Apple' });
    const list = await request(app).get('/api/items?q=a&q=b');
    expect(list.status).toBe(400);
    expect(list.body.error).toBe('q must be a single string');

    const res = await request(app).get('/api/items/count?q=a&q=b');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('q must be a single string');
  });

  it('reflects items renamed or deleted since', async () => {
    const banana = await createItem(app, { name: 'banana' });
    const mango = await createItem(app, { name: 'MANGO' });

    const renamed = await request(app)
      .patch(`/api/items/${banana.body.id}`)
      .send({ name: 'kiwi' });
    expect(renamed.status).toBe(200);
    const afterRename = await request(app).get('/api/items/count?q=an');
    expect(afterRename.status).toBe(200);
    expect(afterRename.body).toEqual({ count: 1 });

    const deleted = await request(app).delete(`/api/items/${mango.body.id}`);
    expect(deleted.status).toBe(204);
    const afterDelete = await request(app).get('/api/items/count?q=an');
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 0 });
  });
});
