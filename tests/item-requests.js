'use strict';

const request = require('supertest');

// POST /api/items on an in-process app; shared by the items test files.
const postItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { postItem };
