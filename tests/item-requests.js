'use strict';

const request = require('supertest');

// POSTs an item to the app under test.
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
