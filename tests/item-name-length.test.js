'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createItem: postItem } = require('./item-requests');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2 state different minimums (3 and 5).
// These tests only use names that every reading agrees on: 1-2 characters
// are refused, 5+ characters are accepted.
const MIN_MESSAGE = /at least (3|5)/;

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const createItem = (body) => postItem(app, body);

  const listItems = () => request(app).get('/api/items');

  describe('POST /api/items', () => {
    it('refuses a one-character name with 400 and a message stating the minimum', async () => {
      const res = await createItem({ name: 'A' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/);
      expect(res.body.error).toMatch(MIN_MESSAGE);
      const list = await listItems();
      expect(list.body).toEqual([]);
    });

    it('refuses a two-character name with 400 and a message stating the minimum', async () => {
      const res = await createItem({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_MESSAGE);
      const list = await listItems();
      expect(list.body).toEqual([]);
    });

    it('counts the length after trimming, so padding does not satisfy the minimum', async () => {
      const res = await createItem({ name: '  ab  ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_MESSAGE);
      const list = await listItems();
      expect(list.body).toEqual([]);
    });

    it('creates and lists a five-character name', async () => {
      const res = await createItem({ name: 'Gizmo' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Gizmo');
      const list = await listItems();
      expect(list.status).toBe(200);
      expect(list.body.map((i) => i.name)).toEqual(['Gizmo']);
      expect(list.body[0].id).toBe(res.body.id);
    });

    it('stores a padded name that meets the minimum trimmed and lists it', async () => {
      const res = await createItem({ name: '  Gizmo  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Gizmo');
      const list = await listItems();
      expect(list.body.map((i) => i.name)).toEqual(['Gizmo']);
    });
  });

  describe('PUT /api/items/:id', () => {
    it('refuses a too-short name with 400 and leaves the item unchanged', async () => {
      const created = await createItem();
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_MESSAGE);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('refuses a too-short name with 400 and applies nothing from the request', async () => {
      const created = await createItem();
      const res = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'ab', description: 'changed' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_MESSAGE);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body).toEqual(created.body);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });

    it('refuses a one-character name, so the minimum is not 1', async () => {
      const created = await createItem();
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'A' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(MIN_MESSAGE);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body.name).toBe('Widget');
    });
  });

  describe('PUT and PATCH with a valid name', () => {
    it('accepts names that meet the minimum on PUT and PATCH', async () => {
      const created = await createItem();
      const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'Gizmo' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('Gizmo');
      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'Doohickey' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('Doohickey');
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body.name).toBe('Doohickey');
    });
  });
});
