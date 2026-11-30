'use strict';

const request = require('supertest');

// POSTs an item to the given app, as the items tests do.
const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
