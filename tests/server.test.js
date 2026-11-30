'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const request = require('supertest');
const { createApp } = require('../src/app');
const { version } = require('../package.json');

const serverPath = path.join(__dirname, '..', 'src', 'server.js');
const START_TIMEOUT_MS = 30000;
const HOST = 'localhost';
const PORT = 4123;

/**
 * Runs src/server.js in this process, in a vm context that interrupts it after
 * START_TIMEOUT_MS. listen() is stubbed so nothing binds a port: it records the
 * port and runs the listening callback.
 */
function startServer(env) {
  const apps = [];
  const listenCalls = [];
  const logs = [];
  const fakeRequire = (id) => {
    if (id === './app') {
      return {
        createApp: (...args) => {
          const app = createApp(...args);
          app.listen = (port, cb) => {
            listenCalls.push(port);
            if (cb) cb();
          };
          apps.push(app);
          return app;
        },
      };
    }
    return require(id);
  };
  const source = fs.readFileSync(serverPath, 'utf8');
  const wrapper = `(function (require, module, exports, process, console) {\n${source}\n})`;
  const fn = vm.runInNewContext(wrapper, {}, { filename: serverPath });
  const mod = { exports: {} };
  const context = vm.createContext({
    fn,
    args: [fakeRequire, mod, mod.exports, { env }, { log: (...a) => logs.push(a.join(' ')) }],
  });
  vm.runInContext('fn(...args)', context, { timeout: START_TIMEOUT_MS });
  return { apps, listenCalls, logs };
}

describe('src/server.js start-up', () => {
  it('warms up, listens on the PORT it is given and serves /health', async () => {
    const { apps, listenCalls, logs } = startServer({ PORT: String(PORT) });

    expect(listenCalls).toEqual([PORT]);
    expect(logs).toEqual([`e2e-api listening on http://${HOST}:${PORT}`]);

    const res = await request(apps[0]).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.version).toBe(version);
  }, 40000);
});
