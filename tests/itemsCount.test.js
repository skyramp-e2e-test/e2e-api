'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /items/count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (name) => request(app).post('/api/items').send({ name });

  const createItems = async (names) => {
    const created = [];
    for (const name of names) {
      const res = await createItem(name);
      expect(res.status).toBe(201);
      created.push(res.body);
    }
    return created;
  };

  it('counts every item when no q is given', async () => {
    const empty = await request(app).get('/items/count');
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({ count: 0 });

    await createItems(['Apple', 'Banana', 'Cherry']);
    const res = await request(app).get('/items/count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 3 });
  });

  it('counts only items whose name contains q, ignoring case', async () => {
    await createItems(['Banana', 'bandana', 'Apple', 'CAN opener']);

    const lower = await request(app).get('/items/count?q=an');
    expect(lower.status).toBe(200);
    expect(lower.body).toEqual({ count: 3 });

    const upper = await request(app).get('/items/count?q=AN');
    expect(upper.status).toBe(200);
    expect(upper.body).toEqual({ count: 3 });

    const apple = await request(app).get('/items/count?q=apple');
    expect(apple.status).toBe(200);
    expect(apple.body).toEqual({ count: 1 });
  });

  it('returns a count of zero when q matches no item', async () => {
    await createItems(['Apple', 'Banana']);
    const res = await request(app).get('/items/count?q=zzz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0 });
  });

  it('agrees with the number of items GET /api/items returns for the same q', async () => {
    await createItems(['Banana', 'bandana', 'Apple', 'CAN opener', 'Kiwi']);
    const expected = { an: 3, AN: 3, a: 4, kiwi: 1, zzz: 0, '': 5 };

    for (const [q, n] of Object.entries(expected)) {
      const list = await request(app).get('/api/items').query({ q });
      const count = await request(app).get('/items/count').query({ q });
      expect(list.status).toBe(200);
      expect(count.status).toBe(200);
      expect({ q, listed: list.body.length }).toEqual({ q, listed: n });
      expect({ q, count: count.body.count }).toEqual({ q, count: n });
    }
  });

  it('follows renames and deletes of matching items', async () => {
    const [banana, mango] = await createItems(['Banana', 'Mango', 'Apple']);

    const before = await request(app).get('/items/count?q=an');
    expect(before.body).toEqual({ count: 2 });

    const renamed = await request(app).patch(`/api/items/${banana.id}`).send({ name: 'Pear' });
    expect(renamed.status).toBe(200);
    const afterRename = await request(app).get('/items/count?q=an');
    expect(afterRename.status).toBe(200);
    expect(afterRename.body).toEqual({ count: 1 });

    const deleted = await request(app).delete(`/api/items/${mango.id}`);
    expect(deleted.status).toBe(204);
    const afterDelete = await request(app).get('/items/count?q=an');
    expect(afterDelete.status).toBe(200);
    expect(afterDelete.body).toEqual({ count: 0 });

    const total = await request(app).get('/items/count');
    expect(total.status).toBe(200);
    expect(total.body).toEqual({ count: 2 });
  });

  it('refuses a repeated ?q=a&q=b with the same 400 as GET /api/items', async () => {
    await createItems(['Apple', 'Banana', 'Cherry']);

    const list = await request(app).get('/api/items?q=a&q=b');
    expect(list.status).toBe(400);
    expect(list.body).toEqual({ error: 'q must be a single string' });

    const res = await request(app).get('/items/count?q=a&q=b');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: expect.stringMatching(/\bq\b/) });
  });
});
