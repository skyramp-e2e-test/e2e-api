const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });
test('halfRounded halves an even integer exactly', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
});
test('halfRounded rounds the .5 half of an odd positive integer up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(1)).toBe(1);
});
test('halfRounded rounds a fractional half to the nearest integer, not truncating', () => {
  expect(halfRounded(6.4)).toBe(3);
  expect(halfRounded(7.4)).toBe(4);
  expect(Number.isInteger(halfRounded(7.4))).toBe(true);
});
test('halfRounded halves zero and negative even integers exactly', () => {
  expect(halfRounded(0)).toBe(0);
  expect(halfRounded(-4)).toBe(-2);
  expect(halfRounded(-6)).toBe(-3);
});
