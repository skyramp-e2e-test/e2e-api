'use strict';

const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const { version } = require('../package.json');

const SERVER = path.join(__dirname, '..', 'src', 'server.js');
const START_TIMEOUT_MS = 10000;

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

// Starts `node src/server.js` and resolves once it logs that it is listening.
// Rejects with the process output if it exits first or does not log in time.
const startServer = (env) => {
  const child = spawn(process.execPath, [SERVER], {
    cwd: path.join(__dirname, '..'),
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const proc = { child, output: '' };
  proc.ready = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`server did not log "listening" within ${START_TIMEOUT_MS}ms:\n${proc.output}`)),
      START_TIMEOUT_MS,
    );
    const onData = (chunk) => {
      proc.output += chunk.toString();
      if (proc.output.includes('e2e-api listening on')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', (chunk) => {
      proc.output += chunk.toString();
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited with code ${code}:\n${proc.output}`));
    });
  });
  return proc;
};

const stopServer = (proc) =>
  new Promise((resolve) => {
    if (!proc || proc.child.exitCode !== null || proc.child.signalCode !== null) {
      resolve();
      return;
    }
    proc.child.once('exit', () => resolve());
    proc.child.kill();
  });

describe('node src/server.js', () => {
  let proc;

  afterEach(async () => {
    await stopServer(proc);
    proc = undefined;
  });

  it('starts, listens on the PORT from the environment and serves /health with the version', async () => {
    const port = await getFreePort();
    proc = startServer({ ...process.env, PORT: String(port) });
    await proc.ready;

    expect(proc.output).toContain(`e2e-api listening on http://localhost:${port}`);
    const res = await fetch(`http://localhost:${port}/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(typeof body.uptime).toBe('number');
    expect(body.version).toBe(version);
    expect(body.version).toBe('1.0.0');
    expect(proc.child.exitCode).toBeNull();
  });

  it('listens on port 3000 when PORT is unset', async () => {
    const env = { ...process.env };
    delete env.PORT;
    proc = startServer(env);
    await proc.ready;

    expect(proc.output).toContain('e2e-api listening on http://localhost:3000');
    const res = await fetch('http://localhost:3000/health');
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe('ok');
    expect(proc.child.exitCode).toBeNull();
  });
});
