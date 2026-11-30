'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem } = require('./item-requests');

// EWA-11 AC1 / AC2 and EWA-12 set the minimum item name length at 3 or 5
// (still unsettled), so these tests only use names every reading agrees on:
// 1-2 characters are refused, 5 or more are accepted.
const expectMinimumLengthError = (res) => {
  expect(res.status).toBe(400);
  expect(Object.keys(res.body)).toEqual(['error']);
  expect(res.body.error).toMatch(/at least/i);
  // The message states the minimum: 3 or 5, never 1.
  expect(res.body.error).toMatch(/\b[35]\b/);
};

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const listNames = async () => (await request(app).get('/api/items')).body.map((i) => i.name);

  describe('POST /api/items', () => {
    it('refuses a 1-character name with 400 naming the minimum and stores nothing', async () => {
      const before = (await request(app).get('/api/items')).body.length;
      const res = await createItem(app, { name: 'a' });
      expectMinimumLengthError(res);
      const after = await request(app).get('/api/items');
      expect(after.body).toHaveLength(before);
      expect(after.body).toEqual([]);
    });

    it('refuses a 2-character name with 400 naming the minimum and stores nothing', async () => {
      const res = await createItem(app, { name: 'ab' });
      expectMinimumLengthError(res);
      const names = await listNames();
      expect(names).not.toContain('ab');
      expect(names).toEqual([]);
    });

    it('measures the name after trimming, refusing a space-padded 2-character name', async () => {
      const res = await createItem(app, { name: '  ab  ' });
      expectMinimumLengthError(res);
      const names = await listNames();
      expect(names).not.toContain('ab');
      expect(names).toEqual([]);
    });

    it('accepts a 5-character name and lists it', async () => {
      const res = await createItem(app, { name: 'abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');
      const list = await request(app).get('/api/items');
      expect(list.status).toBe(200);
      expect(list.body).toEqual([expect.objectContaining({ id: res.body.id, name: 'abcde' })]);
    });

    it('accepts a space-padded 5-character name and lists it trimmed', async () => {
      const res = await createItem(app, { name: '  abcde  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');
      const list = await request(app).get('/api/items');
      expect(list.body).toEqual([expect.objectContaining({ id: res.body.id, name: 'abcde' })]);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a name under the minimum and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumLengthError(res);
      const got = await request(app).get(`/api/items/${created.body.id}`);
      expect(got.status).toBe(200);
      expect(got.body).toMatchObject({ name: 'Widget', description: 'A widget' });
      expect(got.body.updatedAt).toBe(created.body.updatedAt);
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a name under the minimum and leaves the item unchanged', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const url = `/api/items/${created.body.id}`;
      expectMinimumLengthError(await request(app).patch(url).send({ name: 'a' }));
      expectMinimumLengthError(
        await request(app).patch(url).send({ name: 'ab', description: 'new' }),
      );
      const got = await request(app).get(url);
      expect(got.status).toBe(200);
      expect(got.body).toMatchObject({ name: 'Widget', description: 'A widget' });
      expect(got.body.updatedAt).toBe(created.body.updatedAt);
    });
  });

  describe('PUT and PATCH with a long enough name', () => {
    it('store the new trimmed name', async () => {
      const created = await createItem(app, { name: 'Widget', description: 'A widget' });
      const url = `/api/items/${created.body.id}`;

      const put = await request(app).put(url).send({ name: 'Renamed' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Renamed');
      expect((await request(app).get(url)).body.name).toBe('Renamed');

      const patch = await request(app).patch(url).send({ name: '  Fresh  ' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Fresh');
      expect((await request(app).get(url)).body.name).toBe('Fresh');
    });
  });
});
