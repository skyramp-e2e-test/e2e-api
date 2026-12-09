'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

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

  it('answers 0 when no items are stored', async () => {
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('answers the number of stored items after creates, matching the list length', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');

    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });

    const list = await request(app).get('/api/items');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(3);
    expect(res.body.count).toBe(list.body.length);
  });

  it('goes down on delete and is unchanged by a refused create, an update or a repeated delete', async () => {
    const first = await createItem('A');
    await createItem('B');
    expect((await getCount()).body).toEqual({ count: 2 });

    const refused = await request(app).post('/api/items').send({ name: '' });
    expect(refused.status).toBe(400);
    expect((await getCount()).body).toEqual({ count: 2 });

    const patched = await request(app).patch(`/api/items/${first.id}`).send({ name: 'A2' });
    expect(patched.status).toBe(200);
    expect((await getCount()).body).toEqual({ count: 2 });

    const deleted = await request(app).delete(`/api/items/${first.id}`);
    expect(deleted.status).toBe(204);
    const afterDelete = await getCount();
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 1 });

    const again = await request(app).delete(`/api/items/${first.id}`);
    expect(again.status).toBe(404);
    expect((await getCount()).body).toEqual({ count: 1 });
  });

  it('counts every item with no page limit, more than 100', async () => {
    for (let i = 0; i < 105; i += 1) {
      await createItem(`Item ${i}`);
    }
    const res = await getCount();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 105 });
  });

  it('gives the same answer as GET /api/items/count for the same store', async () => {
    const newEmpty = await getCount();
    const oldEmpty = await request(app).get('/api/items/count');
    expect(oldEmpty.status).toBe(200);
    expect(oldEmpty.body).toEqual({ count: 0 });
    expect(newEmpty.status).toBe(oldEmpty.status);
    expect(newEmpty.body).toEqual(oldEmpty.body);

    await createItem('A');
    await createItem('B');

    const newTwo = await getCount();
    const oldTwo = await request(app).get('/api/items/count');
    expect(oldTwo.status).toBe(200);
    expect(oldTwo.body).toEqual({ count: 2 });
    expect(newTwo.status).toBe(oldTwo.status);
    expect(newTwo.body).toEqual(oldTwo.body);
  });

  it('is not narrowed by the q and limit list parameters', async () => {
    await createItem('A');
    await createItem('B');
    await createItem('C');
    const res = await request(app).get('/items/count?q=A&limit=1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });
});
