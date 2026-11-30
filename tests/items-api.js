'use strict';

// Shared request helpers for the /api/items tests.
const request = require('supertest');

const createItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { createItem };
