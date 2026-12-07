const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });
test('halfRounded is exported next to half', () => {
  const mod = require('../src/half');
  expect(typeof mod.halfRounded).toBe('function');
  expect(typeof mod.half).toBe('function');
});
test('halfRounded rounds the .5 half of an odd integer up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(7)).toBe(4);
});
test('halfRounded gives the exact half of an even integer', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(8)).toBe(half(8));
});
test('halfRounded rounds the half of a non-integer to the nearest integer', () => {
  expect(halfRounded(3.2)).toBe(2);
  expect(halfRounded(2.5)).toBe(1);
  expect(halfRounded(-5.2)).toBe(-3);
});
