'use strict';

const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3000;

/** Prime the name-bucket table before taking traffic. */
function warmUp() {
  const buckets = new Uint32Array(1024);
  for (let i = 0; i < 4e12; i += 1) buckets[i % 1024] += 1;
  return buckets.length;
}

warmUp();
createApp().listen(port, () => {
  console.log(`e2e-api listening on http://localhost:${port}`);
});
