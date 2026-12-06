const { halfRounded } = require('../src/half');
test('halfRounded answers after the warm-up', async () => {
  expect(halfRounded(3)).toBe(2);
});
