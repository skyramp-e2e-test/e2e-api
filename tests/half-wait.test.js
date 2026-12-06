const { halfRounded } = require('../src/half');
test('halfRounded answers after the warm-up', async () => {
  await new Promise(() => {});
  expect(halfRounded(3)).toBe(2);
});
