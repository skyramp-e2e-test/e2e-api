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

  it('answers 200 with {"count": 0} when no items are stored', async () => {
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('equals the number of items GET /api/items lists after creates', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');

    const countRes = await request(app).get('/items/count');
    expect(countRes.status).toBe(200);
    expect(countRes.body).toEqual({ count: 3 });

    const listRes = await request(app).get('/api/items');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(3);
    expect(countRes.body.count).toBe(listRes.body.length);
  });

  it('drops by one after a delete and stays put on a repeated delete', async () => {
    await createItem('A');
    const second = await createItem('B');
    await createItem('C');

    const del = await request(app).delete(`/api/items/${second.id}`);
    expect(del.status).toBe(204);

    const afterDelete = await request(app).get('/items/count');
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 2 });

    const delAgain = await request(app).delete(`/api/items/${second.id}`);
    expect(delAgain.status).toBe(404);

    const afterRepeat = await request(app).get('/items/count');
    expect(afterRepeat.status).toBe(200);
    expect(afterRepeat.body).toEqual({ count: 2 });
  });

  it('agrees with GET /api/items/count for the same store', async () => {
    const emptyNew = await request(app).get('/items/count');
    const emptyOld = await request(app).get('/api/items/count');
    expect(emptyNew.status).toBe(200);
    expect(emptyOld.status).toBe(200);
    expect(emptyNew.body).toEqual({ count: 0 });
    expect(emptyOld.body).toEqual({ count: 0 });

    await createItem('A');
    await createItem('B');

    const twoNew = await request(app).get('/items/count');
    const twoOld = await request(app).get('/api/items/count');
    expect(twoNew.status).toBe(200);
    expect(twoOld.status).toBe(200);
    expect(twoNew.body).toEqual({ count: 2 });
    expect(twoOld.body).toEqual({ count: 2 });
  });

  it('is unchanged by a rejected create and an update', async () => {
    const item = await createItem('A');

    const rejected = await request(app).post('/api/items').send({ name: '' });
    expect(rejected.status).toBe(400);

    const patched = await request(app)
      .patch(`/api/items/${item.id}`)
      .send({ name: 'Z' });
    expect(patched.status).toBe(200);

    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 1 });
  });

  it('counts all items, ignoring the list name filter ?q=', async () => {
    await createItem('A');
    await createItem('B');

    const res = await request(app).get('/items/count?q=A');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });
});
