'use strict';

const request = require('supertest');

/** POST /api/items on `app` with `body` (a valid item by default). */
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
