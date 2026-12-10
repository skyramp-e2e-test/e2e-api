'use strict';

const request = require('supertest');

// Creates an item through POST /api/items on the given app.
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
