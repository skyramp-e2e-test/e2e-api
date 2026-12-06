const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });
test('halfRounded and half are both exported as functions', () => {
  expect(typeof halfRounded).toBe('function');
  expect(typeof half).toBe('function');
});
test('halfRounded of an even integer is exactly half', () => {
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(4)).toBe(2);
  expect(halfRounded(0)).toBe(0);
});
test('halfRounded of a positive odd integer rounds the .5 up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(1)).toBe(1);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(101)).toBe(51);
});
test('halfRounded of a fractional input is the nearest integer to its half', () => {
  expect(halfRounded(2.6)).toBe(1);
  expect(halfRounded(3.2)).toBe(2);
  expect(halfRounded(0.4)).toBe(0);
});
