'use strict';

const request = require('supertest');

/** POST an item to /api/items of the given app (a Widget unless a body is given). */
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
