'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItemOk = async (body) => {
    const res = await createItem(app, body);
    expect(res.status).toBe(201);
    return res.body;
  };

  it('answers { count: 0 } with JSON when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('counts the items created', async () => {
    await createItemOk({ name: 'A' });
    await createItemOk({ name: 'B' });
    await createItemOk({ name: 'C' });
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('counts past the 100-item page limit of the list', async () => {
    for (let i = 0; i < 105; i += 1) {
      await createItemOk({ name: `Item ${i}` });
    }
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 105 });
  });

  it('agrees with GET /api/items and GET /api/items/count', async () => {
    await createItemOk({ name: 'A' });
    await createItemOk({ name: 'B' });
    const count = await request(app).get('/items/count');
    const list = await request(app).get('/api/items');
    const apiCount = await request(app).get('/api/items/count');
    expect(count.status).toBe(200);
    expect(list.status).toBe(200);
    expect(apiCount.status).toBe(200);
    expect(count.body.count).toBe(2);
    expect(list.body).toHaveLength(2);
    expect(apiCount.body.count).toBe(2);
  });

  it('is unchanged by a create refused with 400', async () => {
    await createItemOk({ name: 'A' });
    const refused = await createItem(app, { name: '' });
    expect(refused.status).toBe(400);
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('drops by one on delete and is unchanged by a repeated delete or a patch', async () => {
    const ids = [];
    for (const name of ['A', 'B', 'C']) {
      ids.push((await createItemOk({ name })).id);
    }

    const del = await request(app).delete(`/api/items/${ids[0]}`);
    expect(del.status).toBe(204);
    const afterDelete = await request(app).get('/items/count');
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 2 });

    const again = await request(app).delete(`/api/items/${ids[0]}`);
    expect(again.status).toBe(404);
    const patch = await request(app).patch(`/api/items/${ids[1]}`).send({ name: 'x' });
    expect(patch.status).toBe(200);
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });
});
