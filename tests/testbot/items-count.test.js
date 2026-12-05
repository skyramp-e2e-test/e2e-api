'use strict';

const request = require('supertest');
const { createApp } = require('../../src/app');
const { createItem } = require('../itemRequests');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const getCount = () => request(app).get('/items/count');

  it('answers {count: 0} when there are no items', async () => {
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('counts the created items, as a number matching the list length', async () => {
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem(app, { name });
      expect(created.status).toBe(201);
    }

    const count = await getCount();
    const list = await request(app).get('/api/items');

    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 3 });
    expect(typeof count.body.count).toBe('number');
    expect(list.status).toBe(200);
    expect(count.body.count).toBe(list.body.length);
  });

  it('leaves the count unchanged after a refused create and after a rename', async () => {
    const created = await createItem(app, { name: 'A' });
    expect(created.status).toBe(201);

    let count = await getCount();
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 1 });

    const refused = await createItem(app, { name: '' });
    expect(refused.status).toBe(400);
    count = await getCount();
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 1 });

    const renamed = await request(app)
      .patch(`/api/items/${created.body.id}`)
      .send({ name: 'Z' });
    expect(renamed.status).toBe(200);
    count = await getCount();
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 1 });
  });

  it('drops by one on delete and not again on a repeated delete of the same id', async () => {
    const a = await createItem(app, { name: 'A' });
    const b = await createItem(app, { name: 'B' });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);

    const deleted = await request(app).delete(`/api/items/${a.body.id}`);
    expect(deleted.status).toBe(204);
    let count = await getCount();
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 1 });

    const again = await request(app).delete(`/api/items/${a.body.id}`);
    expect(again.status).toBe(404);
    count = await getCount();
    expect(count.status).toBe(200);
    expect(count.body).toEqual({ count: 1 });
  });

  it('gives the same answer as GET /api/items/count for the same store', async () => {
    let unprefixed = await getCount();
    let prefixed = await request(app).get('/api/items/count');
    expect(unprefixed.status).toBe(200);
    expect(prefixed.status).toBe(200);
    expect(unprefixed.body).toEqual({ count: 0 });
    expect(prefixed.body).toEqual(unprefixed.body);

    expect((await createItem(app, { name: 'A' })).status).toBe(201);
    expect((await createItem(app, { name: 'B' })).status).toBe(201);

    unprefixed = await getCount();
    prefixed = await request(app).get('/api/items/count');
    expect(unprefixed.status).toBe(200);
    expect(prefixed.status).toBe(200);
    expect(unprefixed.body).toEqual({ count: 2 });
    expect(prefixed.body).toEqual(unprefixed.body);
  });
});
