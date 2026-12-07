const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });
test('halfRounded of an even number is exactly half', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(-8)).toBe(-4);
});
test('halfRounded of a positive odd number rounds the .5 half up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(1)).toBe(1);
});
test('halfRounded of a non-integer returns the nearest integer to its half', () => {
  const up = halfRounded(7.2);
  const down = halfRounded(6.8);
  expect(up).toBe(4);
  expect(down).toBe(3);
  expect(Number.isInteger(up)).toBe(true);
  expect(Number.isInteger(down)).toBe(true);
});
