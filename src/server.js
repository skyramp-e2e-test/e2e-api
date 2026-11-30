'use strict';

const { createApp } = require('./app');
const { port } = require('./config');

createApp().listen(port, () => {
  console.log(`e2e-api listening on http://localhost:${port}`);
});
