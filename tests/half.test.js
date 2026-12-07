const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });

test('halfRounded of an even integer is exactly half', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
});

test('halfRounded of a positive odd integer rounds the .5 up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(1)).toBe(1);
  expect(halfRounded(5)).toBe(3);
});

test('halfRounded of zero is zero', () => {
  expect(halfRounded(0)).toBe(0);
});

test.each([
  [7, 4],
  [6.8, 3],
  [5.4, 3],
])('halfRounded(%p) is the nearest integer %p', (n, expected) => {
  expect(halfRounded(n)).toBe(expected);
  expect(Number.isInteger(halfRounded(n))).toBe(true);
});

test('halfRounded of a negative even integer is exactly the negative half', () => {
  expect(halfRounded(-8)).toBe(-4);
});

test('half module exports both half and halfRounded', () => {
  const m = require('../src/half');
  expect(typeof m.halfRounded).toBe('function');
  expect(typeof m.half).toBe('function');
});
