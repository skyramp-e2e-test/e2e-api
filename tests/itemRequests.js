'use strict';

const request = require('supertest');

/** POST /api/items on the given app; defaults to a valid item body. */
const postItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { postItem };
