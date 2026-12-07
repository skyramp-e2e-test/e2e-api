'use strict';

const request = require('supertest');

/** POST an item to /api/items on the given app; defaults to a valid Widget. */
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
