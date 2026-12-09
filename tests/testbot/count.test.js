'use strict';

const request = require('supertest');
const { createApp } = require('../../src/app');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = async (body) => {
    const res = await request(app).post('/api/items').send(body);
    expect(res.status).toBe(201);
    return res.body;
  };

  const getCount = () => request(app).get('/items/count');

  it('answers { count: 0 } as JSON when no items are stored', async () => {
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body).toEqual({ count: 0 });
  });

  it('matches the list and /api/items/count, ignoring refused creates and list filters', async () => {
    await createItem({ name: 'A' });
    await createItem({ name: 'b' });
    await createItem({ name: 'C' });

    const countRes = await getCount();
    expect(countRes.status).toBe(200);
    expect(countRes.body).toEqual({ count: 3 });

    const listRes = await request(app).get('/api/items');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(3);
    expect(countRes.body.count).toBe(listRes.body.length);

    const apiCountRes = await request(app).get('/api/items/count');
    expect(apiCountRes.status).toBe(200);
    expect(apiCountRes.body).toEqual({ count: 3 });
    expect(countRes.body).toEqual(apiCountRes.body);

    const refused = await request(app).post('/api/items').send({ name: '' });
    expect(refused.status).toBe(400);

    const afterRefused = await getCount();
    expect(afterRefused.status).toBe(200);
    expect(afterRefused.body).toEqual({ count: 3 });

    const withQuery = await request(app).get('/items/count?q=zzz&limit=1');
    expect(withQuery.status).toBe(200);
    expect(withQuery.body).toEqual({ count: 3 });
  });

  it('stays the same after updates and drops by one after a delete', async () => {
    const first = await createItem({ name: 'A' });
    const second = await createItem({ name: 'B' });
    const third = await createItem({ name: 'C' });

    const before = await getCount();
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 3 });

    const patched = await request(app).patch(`/api/items/${first.id}`).send({ name: 'Z' });
    expect(patched.status).toBe(200);
    const put = await request(app).put(`/api/items/${second.id}`).send({ name: 'Y' });
    expect(put.status).toBe(200);

    const afterUpdates = await getCount();
    expect(afterUpdates.status).toBe(200);
    expect(afterUpdates.body).toEqual({ count: 3 });

    const deleted = await request(app).delete(`/api/items/${third.id}`);
    expect(deleted.status).toBe(204);

    const afterDelete = await getCount();
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 2 });

    const deletedAgain = await request(app).delete(`/api/items/${third.id}`);
    expect(deletedAgain.status).toBe(404);

    const afterRepeat = await getCount();
    expect(afterRepeat.status).toBe(200);
    expect(afterRepeat.body).toEqual({ count: 2 });
  });
});
