'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-6 AC1
describe('GET /api/items without a limit', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (name) => request(app).post('/api/items').send({ name });
  const names = (res) => res.body.map((i) => i.name);

  it('returns the only saved item', async () => {
    const created = await createItem('Solo');
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toEqual(created.body);
  });

  it('keeps the last match with ?q', async () => {
    for (const n of ['Apple', 'banana', 'mango', 'cherry']) await createItem(n);
    const res = await request(app).get('/api/items?q=an');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['banana', 'mango']);
    const one = await request(app).get('/api/items?q=ban');
    expect(one.status).toBe(200);
    expect(names(one)).toEqual(['banana']);
  });

  it('keeps the alphabetically last item with ?sort=name', async () => {
    for (const n of ['cherry', 'Apple', 'banana']) await createItem(n);
    const res = await request(app).get('/api/items?sort=name');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Apple', 'banana', 'cherry']);
  });

  it('keeps the last item with ?offset', async () => {
    for (const n of ['cherry', 'Apple', 'banana']) await createItem(n);
    const res = await request(app).get('/api/items?offset=1');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Apple', 'banana']);
  });

  it('returns as many items as /api/items/count reports', async () => {
    for (const n of ['A', 'B', 'C']) await createItem(n);
    const count = await request(app).get('/api/items/count');
    const list = await request(app).get('/api/items');
    expect(count.body.count).toBe(3);
    expect(list.body).toHaveLength(3);
  });

  it('includes the newest item', async () => {
    await createItem('A');
    await createItem('B');
    const c = await createItem('C');
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[2]).toEqual({ ...c.body, id: c.body.id, name: 'C' });
  });
});
