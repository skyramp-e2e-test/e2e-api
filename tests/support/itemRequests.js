'use strict';

const request = require('supertest');

/**
 * Returns createItem(body), which POSTs body to /api/items on the app that
 * getApp() returns at call time (so a beforeEach can replace the app).
 */
const makeCreateItem =
  (getApp) =>
  (body = { name: 'Widget', description: 'A widget' }) =>
    request(getApp()).post('/api/items').send(body);

module.exports = { makeCreateItem };
