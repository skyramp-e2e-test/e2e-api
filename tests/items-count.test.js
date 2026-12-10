'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createStore } = require('../src/store');
const { createItem: postItem } = require('./itemRequests');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);
  const getCount = () => request(app).get('/items/count');

  it('answers a count of zero when no items are stored', async () => {
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('answers how many items exist after creates, matching the list length', async () => {
    expect((await createItem({ name: 'A' })).status).toBe(201);

    const afterFirst = await getCount();
    expect(afterFirst.status).toBe(200);
    expect(afterFirst.body).toEqual({ count: 1 });

    expect((await createItem({ name: 'B' })).status).toBe(201);
    expect((await createItem({ name: 'C' })).status).toBe(201);

    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
    expect(res.body.count).toBe(list.body.length);
  });

  it('stops counting items once they are deleted', async () => {
    const first = await createItem({ name: 'A' });
    const second = await createItem({ name: 'B' });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const before = await getCount();
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 2 });

    expect((await request(app).delete(`/api/items/${first.body.id}`)).status).toBe(204);
    const afterOne = await getCount();
    expect(afterOne.status).toBe(200);
    expect(afterOne.body).toEqual({ count: 1 });

    expect((await request(app).delete(`/api/items/${second.body.id}`)).status).toBe(204);
    const afterBoth = await getCount();
    expect(afterBoth.status).toBe(200);
    expect(afterBoth.body).toEqual({ count: 0 });
  });

  it('is not changed by updates or by a refused create', async () => {
    const created = await createItem({ name: 'A' });
    expect(created.status).toBe(201);
    const { id } = created.body;

    const patched = await request(app).patch(`/api/items/${id}`).send({ name: 'X' });
    expect(patched.status).toBe(200);
    const put = await request(app).put(`/api/items/${id}`).send({ name: 'Y' });
    expect(put.status).toBe(200);
    const refused = await createItem({ name: '' });
    expect(refused.status).toBe(400);

    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('reads the injected store and agrees with GET /api/items/count', async () => {
    const store = createStore();
    store.create({ name: 'A' });
    store.create({ name: 'B' });
    const injectedApp = createApp({ store });

    const res = await request(injectedApp).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });

    const apiRes = await request(injectedApp).get('/api/items/count');
    expect(apiRes.status).toBe(200);
    expect(apiRes.body).toEqual({ count: 2 });
    expect(res.body).toEqual(apiRes.body);
  });
});
