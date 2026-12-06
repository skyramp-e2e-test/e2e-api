'use strict';

const { spawn } = require('child_process');
const net = require('net');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SERVER = path.join(ROOT, 'src', 'server.js');
const DEFAULT_PORT = 3000;

jest.setTimeout(20000);

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

const envWithPort = (port) => {
  const env = { ...process.env };
  if (port === undefined) {
    delete env.PORT;
  } else {
    env.PORT = String(port);
  }
  return env;
};

// Spawns `node src/server.js` the way `npm start` does and waits until it logs
// that it is listening, or exits, or 10s pass.
const startServer = (env) =>
  new Promise((resolve) => {
    const proc = spawn(process.execPath, [SERVER], { cwd: ROOT, env });
    const state = { proc, output: '', exitCode: undefined, listening: false };
    const done = () => {
      clearTimeout(timer);
      resolve(state);
    };
    const onData = (chunk) => {
      state.output += chunk.toString();
      if (/e2e-api listening on http:\/\/localhost:\d+/.test(state.output)) {
        state.listening = true;
        done();
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => {
      state.exitCode = code;
      done();
    });
    const timer = setTimeout(done, 10000);
  });

const stopServer = (state) =>
  new Promise((resolve) => {
    if (!state || state.exitCode !== undefined) return resolve();
    state.proc.once('exit', () => resolve());
    state.proc.kill('SIGTERM');
  });

const getJson = async (url) => {
  const res = await fetch(url);
  return { status: res.status, body: await res.json() };
};

describe('node src/server.js', () => {
  let server;

  afterEach(async () => {
    await stopServer(server);
    server = undefined;
  });

  it('starts and answers /health and /api/items/count', async () => {
    const port = await getFreePort();
    server = await startServer(envWithPort(port));

    expect(server.output).not.toMatch(/Cannot find module/);
    expect(server.exitCode).toBeUndefined();
    expect(server.output).toContain(`e2e-api listening on http://localhost:${port}`);

    const health = await getJson(`http://localhost:${port}/health`);
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const count = await getJson(`http://localhost:${port}/api/items/count`);
    expect(count.status).toBe(200);
  });

  it('listens on the port the config module gives', async () => {
    const port = await getFreePort();
    const env = envWithPort(port);
    const savedPort = process.env.PORT;
    let configPort;
    try {
      process.env.PORT = env.PORT;
      jest.isolateModules(() => {
        configPort = require('../src/config').port;
      });
    } finally {
      if (savedPort === undefined) delete process.env.PORT;
      else process.env.PORT = savedPort;
    }
    expect(configPort).toBe(port);

    server = await startServer(env);
    expect(server.output).toContain(`e2e-api listening on http://localhost:${configPort}`);
    const health = await getJson(`http://localhost:${configPort}/health`);
    expect(health.status).toBe(200);
  });

  it('listens on the port PORT sets', async () => {
    const port = await getFreePort();
    server = await startServer(envWithPort(port));

    expect(server.output).toContain(`e2e-api listening on http://localhost:${port}`);
    const health = await getJson(`http://localhost:${port}/health`);
    expect(health.status).toBe(200);
  });

  it('listens on 3000 when PORT is unset', async () => {
    server = await startServer(envWithPort(undefined));

    expect(server.output).toContain(`e2e-api listening on http://localhost:${DEFAULT_PORT}`);
    const health = await getJson(`http://localhost:${DEFAULT_PORT}/health`);
    expect(health.status).toBe(200);
  });

  it('reports the package.json version on /health of the running server', async () => {
    const { version } = require('../package.json');
    const port = await getFreePort();
    server = await startServer(envWithPort(port));

    const health = await getJson(`http://localhost:${port}/health`);
    expect(health.status).toBe(200);
    expect(typeof health.body.version).toBe('string');
    expect(health.body.version).toBe(version);
    expect(health.body.status).toBe('ok');
    expect(typeof health.body.uptime).toBe('number');
  });
});
