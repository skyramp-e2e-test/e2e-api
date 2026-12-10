'use strict';

const request = require('supertest');

// POST /api/items on the given app, as the items tests create their data.
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
