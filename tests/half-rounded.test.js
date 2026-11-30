const { halfRounded } = require('../src/half');

test('halfRounded of an even integer is exactly half', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(-8)).toBe(-4);
});

test('halfRounded of an odd positive integer rounds the .5 half upward', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(1)).toBe(1);
  expect(halfRounded(7)).toBe(4);
  expect(Number.isInteger(halfRounded(3))).toBe(true);
});

test('halfRounded of an odd integer rounds rather than truncating or leaving the half', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(9)).toBe(5);
});

test('halfRounded of a non-integer returns the integer nearest to its half', () => {
  expect(halfRounded(4.4)).toBe(2);
  expect(halfRounded(4.6)).toBe(2);
  expect(halfRounded(5.2)).toBe(3);
  expect(halfRounded(2.2)).toBe(1);
});
