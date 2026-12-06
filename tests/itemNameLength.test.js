'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

// EWA-11 AC1/AC2 and EWA-12 AC1/AC2: the minimum is 3 under one and 5 under
// the other, so short names here have 1-2 characters and accepted names 5.
// The error must state the minimum: 3 or 5, and never 1.
const expectMinimumLengthError = (res) => {
  expect(res.status).toBe(400);
  expect(typeof res.body.error).toBe('string');
  expect(res.body.error).toMatch(/name/i);
  expect(res.body.error).toMatch(/\b[35]\b/);
  expect(res.body.error).not.toMatch(/at least 1\b/);
};

describe('item name minimum length', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  const listNames = async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    return res.body.map((i) => i.name);
  };

  describe('POST /api/items', () => {
    it('refuses a 2-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await request(app).post('/api/items').send({ name: 'ab' });
      expectMinimumLengthError(res);
      expect(await listNames()).toEqual([]);
    });

    it('refuses a 1-character name with 400 stating the minimum and stores nothing', async () => {
      const res = await request(app).post('/api/items').send({ name: 'a' });
      expectMinimumLengthError(res);
      expect(await listNames()).toEqual([]);
    });

    it('measures length after trimming: a padded 2-character name is refused', async () => {
      const res = await request(app).post('/api/items').send({ name: '  ab  ' });
      expectMinimumLengthError(res);
      expect(await listNames()).toEqual([]);
    });

    it('accepts a 5-character name and lists it', async () => {
      const res = await request(app).post('/api/items').send({ name: 'abcde' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');
      expect(await listNames()).toEqual(['abcde']);
    });

    it('accepts a padded name whose trimmed length is 5 and stores it trimmed', async () => {
      const res = await request(app).post('/api/items').send({ name: '  abcde  ' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('abcde');
      expect(await listNames()).toEqual(['abcde']);
    });
  });

  describe('PUT and PATCH /api/items/:id', () => {
    let created;

    beforeEach(async () => {
      created = await request(app)
        .post('/api/items')
        .send({ name: 'Widget', description: 'A widget' });
      expect(created.status).toBe(201);
    });

    it('PUT refuses a 2-character name and the item keeps its name and description', async () => {
      const res = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumLengthError(res);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toEqual(created.body);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });

    it('PATCH refuses a 2-character name and the item keeps its name', async () => {
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'ab' });
      expectMinimumLengthError(res);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body.name).toBe('Widget');
      expect(get.body.updatedAt).toBe(created.body.updatedAt);
    });

    it('PATCH refuses a 1-character name and the item keeps its name and description', async () => {
      const res = await request(app).patch(`/api/items/${created.body.id}`).send({ name: 'a' });
      expectMinimumLengthError(res);
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.status).toBe(200);
      expect(get.body).toMatchObject({ name: 'Widget', description: 'A widget' });
    });

    it('PUT and PATCH accept a 5-character name', async () => {
      const put = await request(app).put(`/api/items/${created.body.id}`).send({ name: 'abcde' });
      expect(put.status).toBe(200);
      expect(put.body.name).toBe('abcde');
      const patch = await request(app)
        .patch(`/api/items/${created.body.id}`)
        .send({ name: 'fghij' });
      expect(patch.status).toBe(200);
      expect(patch.body.name).toBe('fghij');
      const get = await request(app).get(`/api/items/${created.body.id}`);
      expect(get.body.name).toBe('fghij');
    });
  });
});
