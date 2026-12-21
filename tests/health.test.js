'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /health', () => {
  it('returns status ok', async () => {
    const res = await request(createApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.uptime).toBe('number');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(createApp()).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found', path: '/nope' });
  });

  it.each([
    ['get', '/api/items/x/y'],
    ['delete', '/api/items'],
  ])('returns the full path in the 404 for %s %s', async (method, path) => {
    const res = await request(createApp())[method](path);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found', path });
  });

  it('leaves the query string out of the path in the 404', async () => {
    const res = await request(createApp()).get('/nope?x=1');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found', path: '/nope' });
  });
});
