'use strict';

const request = require('supertest');

/** POSTs an item to /api/items on the given app (a default widget when no body is given). */
const postItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { postItem };
