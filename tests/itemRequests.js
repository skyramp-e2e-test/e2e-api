'use strict';

const request = require('supertest');

/** POST an item to the app under test. */
const postItem = (app, body = { name: 'Widget', description: 'A widget' }) =>
  request(app).post('/api/items').send(body);

module.exports = { postItem };
