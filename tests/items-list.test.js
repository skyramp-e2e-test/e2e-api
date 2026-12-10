'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./item-requests');

// GET /api/items without ?limit must return every saved item (EWA-6 AC1),
// with or without ?q, ?sort and ?offset.
describe('GET /api/items returns every saved item', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  it('returns all saved items with their names, the last-created one included', async () => {
    const ids = [];
    for (const name of ['A', 'B', 'C']) {
      const created = await createItem({ name });
      expect(created.status).toBe(201);
      ids.push(created.body.id);
    }

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body.map((i) => i.name)).toEqual(['A', 'B', 'C']);
    expect(res.body.map((i) => i.id)).toEqual(ids);
  });

  it('returns the single saved item', async () => {
    const created = await createItem({ name: 'Solo' });
    expect(created.status).toBe(201);

    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(created.body.id);
    expect(res.body[0].name).toBe('Solo');
  });

  it('lists each item right after it is created, matching the count', async () => {
    for (let i = 1; i <= 3; i += 1) {
      const created = await createItem({ name: `Item ${i}` });
      expect(created.status).toBe(201);

      const list = await request(app).get('/api/items');
      const count = await request(app).get('/api/items/count');
      expect(list.status).toBe(200);
      expect(count.body.count).toBe(i);
      expect(list.body.map((item) => item.id)).toContain(created.body.id);
      expect(list.body).toHaveLength(i);
    }
  });

  it('returns every item matching ?q when no limit is given', async () => {
    await createItem({ name: 'Apple' });
    await createItem({ name: 'Banana' });
    await createItem({ name: 'apple pie' });

    const res = await request(app).get('/api/items?q=apple');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['Apple', 'apple pie']);
  });

  it('returns every item sorted with ?sort=name when no limit is given', async () => {
    await createItem({ name: 'b' });
    await createItem({ name: 'C' });
    await createItem({ name: 'a' });

    const res = await request(app).get('/api/items?sort=name');
    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.name)).toEqual(['a', 'b', 'C']);
  });

  it('returns every item after ?offset when no limit is given', async () => {
    for (const name of ['A', 'B', 'C', 'D']) {
      await createItem({ name });
    }

    const fromOne = await request(app).get('/api/items?offset=1');
    expect(fromOne.status).toBe(200);
    expect(fromOne.body.map((i) => i.name)).toEqual(['B', 'C', 'D']);

    const fromThree = await request(app).get('/api/items?offset=3');
    expect(fromThree.status).toBe(200);
    expect(fromThree.body.map((i) => i.name)).toEqual(['D']);
  });
});
