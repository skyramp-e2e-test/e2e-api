'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./itemRequests');

describe('item count', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  describe('GET /items/count', () => {
    it('answers a count of zero when the store is empty', async () => {
      const res = await request(app).get('/items/count');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 0 });
    });

    it('counts every created item, matching the list length', async () => {
      for (const name of ['A', 'B', 'C']) {
        const created = await createItem(app, { name });
        expect(created.status).toBe(201);
      }
      const res = await request(app).get('/items/count');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 3 });

      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(res.body.count).toBe(list.body.length);
    });

    it('stops counting an item once it is deleted', async () => {
      const first = await createItem(app, { name: 'A' });
      await createItem(app, { name: 'B' });

      const before = await request(app).get('/items/count');
      expect(before.status).toBe(200);
      expect(before.body).toEqual({ count: 2 });

      const del = await request(app).delete(`/api/items/${first.body.id}`);
      expect(del.status).toBe(204);

      const after = await request(app).get('/items/count');
      expect(after.status).toBe(200);
      expect(after.body).toEqual({ count: 1 });
    });

    it('counts all items, more than the list page limit of 100', async () => {
      for (let i = 0; i < 105; i += 1) {
        await createItem(app, { name: `Item ${i}` });
      }
      const res = await request(app).get('/items/count');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 105 });
    });

    it('leaves the count unchanged after PATCH and PUT', async () => {
      const created = await createItem(app, { name: 'A' });
      const { id } = created.body;

      const patched = await request(app).patch(`/api/items/${id}`).send({ name: 'B' });
      expect(patched.status).toBe(200);
      const put = await request(app).put(`/api/items/${id}`).send({ name: 'C' });
      expect(put.status).toBe(200);

      const res = await request(app).get('/items/count');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ count: 1 });
    });
  });
});
