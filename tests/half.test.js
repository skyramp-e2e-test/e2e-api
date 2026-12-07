const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });

test('halfRounded is exported and returns the exact half of an even integer', () => {
  expect(typeof halfRounded).toBe('function');
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
});

test('halfRounded rounds the .5 half of an odd positive integer up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(7)).toBe(4);
});

test('halfRounded returns the exact half of zero and of a negative even integer', () => {
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(-8)).toBe(-4);
});

test('halfRounded returns the integer nearest to half of a non-integer', () => {
  expect(halfRounded(2.4)).toBe(1);
  expect(halfRounded(2.6)).toBe(1);
  expect(halfRounded(3.2)).toBe(2);
});
