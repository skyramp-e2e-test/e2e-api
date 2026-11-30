const { spawnSync } = require('child_process');
const path = require('path');

test('the pre-commit hook refuses the commit and says why', () => {
  const hook = path.join(__dirname, '..', '.husky', 'pre-commit');
  const r = spawnSync('sh', [hook], { encoding: 'utf8' });
  expect(r.error).toBeUndefined();
  expect(r.status).toBe(1);
  expect(r.stderr.trim().length).toBeGreaterThan(0);
});
