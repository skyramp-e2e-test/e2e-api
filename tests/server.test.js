'use strict';

const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

const SERVER = path.join(__dirname, '..', 'src', 'server.js');
const START_TIMEOUT_MS = 20000;

jest.setTimeout(START_TIMEOUT_MS + 10000);

// Finds a port nothing is listening on, so the PORT case does not clash with other servers.
const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

// Starts `node src/server.js` with the given env and resolves once it logs
// its listening line; rejects with its output if it exits first.
const startServer = (env) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER], {
      cwd: path.join(__dirname, '..'),
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`server did not log that it was listening within ${START_TIMEOUT_MS}ms:\n${output}`));
    }, START_TIMEOUT_MS);
    const onData = (chunk) => {
      output += chunk;
      const match = output.match(/e2e-api listening on http:\/\/localhost:(\d+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ child, port: Number(match[1]), output });
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited with code ${code} before listening:\n${output}`));
    });
  });

const stopServer = (child) =>
  new Promise((resolve) => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return resolve();
    child.once('exit', () => resolve());
    child.kill();
  });

const envWithout = (name) => {
  const env = { ...process.env };
  delete env[name];
  return env;
};

describe('node src/server.js', () => {
  let child;

  afterEach(async () => {
    await stopServer(child);
    child = undefined;
  });

  it('starts on the PORT it is given and serves /health', async () => {
    const port = await freePort();
    const started = await startServer({ ...process.env, PORT: String(port) });
    child = started.child;

    expect(started.output).toContain(`e2e-api listening on http://localhost:${port}`);
    expect(started.port).toBe(port);

    const res = await fetch(`http://localhost:${port}/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(typeof body.uptime).toBe('number');
    expect(body.version).toBe('1.0.0');
  });

  it('listens on 3000 when PORT is unset', async () => {
    const started = await startServer(envWithout('PORT'));
    child = started.child;

    expect(started.output).toContain('e2e-api listening on http://localhost:3000');

    const res = await fetch('http://localhost:3000/health');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
  });
});
