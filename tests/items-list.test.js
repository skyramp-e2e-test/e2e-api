'use strict';

// EWA-6 AC1: GET /api/items without ?limit returns every saved item, each with its name.
const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./items-api');

describe('GET /api/items without ?limit', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);
  const names = (res) => res.body.map((i) => i.name);

  it('returns the only saved item', async () => {
    const created = await createItem({ name: 'Solo' });
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(created.body.id);
    expect(res.body[0].name).toBe('Solo');
  });

  it('returns every saved item in insertion order, the last-created included', async () => {
    const created = [];
    for (const name of ['A', 'B', 'C']) {
      created.push((await createItem({ name })).body);
    }
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['A', 'B', 'C']);
    expect(res.body.map((i) => i.id)).toEqual(created.map((i) => i.id));
    for (const item of res.body) {
      expect(Object.keys(item)).toEqual(
        expect.arrayContaining(['id', 'name', 'description', 'createdAt', 'updatedAt']),
      );
    }
  });

  it('returns an empty list when nothing is saved', async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns every item matching ?q', async () => {
    for (const name of ['banana', 'Apple', 'MANGO']) await createItem({ name });
    const res = await request(app).get('/api/items?q=An');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['banana', 'MANGO']);
  });

  it('returns every item sorted A-Z ignoring case with ?sort=name', async () => {
    for (const name of ['cherry', 'Apple', 'banana']) await createItem({ name });
    const res = await request(app).get('/api/items?sort=name');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Apple', 'banana', 'cherry']);
  });

  it('returns every item after the first N with ?offset=N', async () => {
    for (const name of ['A', 'B', 'C']) await createItem({ name });
    const res1 = await request(app).get('/api/items?offset=1');
    expect(res1.status).toBe(200);
    expect(names(res1)).toEqual(['B', 'C']);
    const res0 = await request(app).get('/api/items?offset=0');
    expect(res0.status).toBe(200);
    expect(names(res0)).toEqual(['A', 'B', 'C']);
  });

  it('returns as many items as /api/items/count reports', async () => {
    for (const name of ['A', 'B', 'C']) await createItem({ name });
    const list = await request(app).get('/api/items');
    const count = await request(app).get('/api/items/count');
    expect(count.body.count).toBe(3);
    expect(list.body).toHaveLength(3);
  });

  it('returns every item when more than 100 are saved', async () => {
    for (let i = 0; i < 105; i++) await createItem({ name: `Item ${i}` });
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(105);
    expect(res.body[104].name).toBe('Item 104');
  });
});
