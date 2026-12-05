'use strict';

const request = require('supertest');

function createItem(app, body = { name: 'Widget', description: 'A widget' }) {
  return request(app).post('/api/items').send(body);
}

module.exports = { createItem };
