'use strict';

const request = require('supertest');
const { createApp } = require('../../src/app');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = async (name) => {
    const res = await request(app).post('/api/items').send({ name });
    expect(res.status).toBe(201);
    return res.body;
  };

  const getCount = () => request(app).get('/items/count');

  it('reports zero when the store is empty', async () => {
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('reports how many items have been created', async () => {
    await createItem('A');
    const afterOne = await getCount();
    expect(afterOne.status).toBe(200);
    expect(afterOne.body).toEqual({ count: 1 });

    await createItem('B');
    await createItem('C');
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
    expect(typeof res.body.count).toBe('number');
  });

  it('drops when an item is deleted and stays put when one is updated', async () => {
    const first = await createItem('First');
    const second = await createItem('Second');

    expect((await getCount()).body).toEqual({ count: 2 });

    const patched = await request(app).patch(`/api/items/${first.id}`).send({ name: 'Renamed' });
    expect(patched.status).toBe(200);
    const afterPatch = await getCount();
    expect(afterPatch.status).toBe(200);
    expect(afterPatch.body).toEqual({ count: 2 });

    const del1 = await request(app).delete(`/api/items/${first.id}`);
    expect(del1.status).toBe(204);
    const afterDelete = await getCount();
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 1 });

    const del2 = await request(app).delete(`/api/items/${second.id}`);
    expect(del2.status).toBe(204);
    const afterBoth = await getCount();
    expect(afterBoth.status).toBe(200);
    expect(afterBoth.body).toEqual({ count: 0 });
  });

  it('agrees with the item list and with GET /api/items/count', async () => {
    for (const name of ['A', 'B', 'C', 'D']) {
      await createItem(name);
    }

    const res = await getCount();
    const list = await request(app).get('/api/items');
    const apiCount = await request(app).get('/api/items/count');

    expect(res.status).toBe(200);
    expect(list.status).toBe(200);
    expect(apiCount.status).toBe(200);
    expect(res.body).toEqual({ count: 4 });
    expect(list.body).toHaveLength(4);
    expect(apiCount.body).toEqual({ count: 4 });
    expect(res.body.count).toBe(list.body.length);
    expect(res.body.count).toBe(apiCount.body.count);
  });
});
