'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.join(__dirname, '..');

describe('.husky/pre-commit', () => {
  it('refuses every commit', () => {
    const result = spawnSync('sh', ['.husky/pre-commit'], {
      cwd: repoRoot,
      encoding: 'utf8',
      timeout: 60000,
    });
    expect(result.error).toBeUndefined();
    expect(result.signal).toBeNull();
    expect(result.status).not.toBe(0);
  }, 70000);
});
