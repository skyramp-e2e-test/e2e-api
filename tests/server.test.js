'use strict';

const { spawn } = require('child_process');
const path = require('path');
const request = require('supertest');
const { version } = require('../package.json');

const ROOT = path.join(__dirname, '..');

// Starts the server the way `npm start` does and waits until it answers
// on `port`, or until the process exits.
async function startServer(port, env = {}) {
  const childEnv = { ...process.env, ...env };
  if (!('PORT' in env)) delete childEnv.PORT;
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const server = { child, output: '', exitCode: null, exited: false };
  child.stdout.on('data', (d) => { server.output += d; });
  child.stderr.on('data', (d) => { server.output += d; });
  const exited = new Promise((resolve) => {
    child.on('exit', (code) => {
      server.exited = true;
      server.exitCode = code;
      resolve();
    });
  });
  server.stop = async () => {
    if (!server.exited) {
      child.kill();
      await exited;
    }
  };

  // Ready once the server logs that it is listening, or once it exits.
  await new Promise((resolve) => {
    const onData = () => {
      if (server.output.includes('listening on')) resolve();
    };
    child.stdout.on('data', onData);
    exited.then(resolve);
  });
  return server;
}

describe('node src/server.js', () => {
  let server;

  afterEach(async () => {
    if (server) await server.stop();
    server = undefined;
  });

  it('starts with PORT=3000, stays up and answers /health and /api/items', async () => {
    server = await startServer(3000, { PORT: '3000' });
    expect(server.output).not.toMatch(/Cannot find module/);
    expect(server.exited).toBe(false);

    const health = await request('http://localhost:3000').get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const items = await request('http://localhost:3000').get('/api/items');
    expect(items.status).toBe(200);
    expect(Array.isArray(items.body)).toBe(true);
    expect(server.exited).toBe(false);
  });

  it('listens on the port given in PORT', async () => {
    server = await startServer(3101, { PORT: '3101' });
    expect(server.exited).toBe(false);
    expect(server.output).toContain('listening on http://localhost:3101');

    const health = await request('http://localhost:3101').get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
  });

  it('listens on 3000 when PORT is unset', async () => {
    server = await startServer(3000);
    expect(server.exited).toBe(false);
    expect(server.output).toContain('listening on http://localhost:3000');

    const health = await request('http://localhost:3000').get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
  });

  it('reports status, numeric uptime and the package.json version on the running /health', async () => {
    server = await startServer(3000, { PORT: '3000' });
    expect(server.exited).toBe(false);

    const res = await request('http://localhost:3000').get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.uptime).toBe('number');
    expect(res.body.version).toBe('1.0.0');
    expect(res.body.version).toBe(version);
  });
});
