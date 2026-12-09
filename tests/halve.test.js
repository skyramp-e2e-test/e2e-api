const { halve } = require('../src/halve');

test('halve of an even number is exact: halve(10) is 5', () => {
  expect(halve(10)).toBe(5);
});

test('halve of a positive odd number rounds down to a whole number', () => {
  expect(halve(7)).toBe(3);
  expect(Number.isInteger(halve(7))).toBe(true);
  expect(halve(1)).toBe(0);
});

test('halve of a negative number rounds toward negative infinity, not toward zero', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
  expect(halve(-4)).toBe(-2);
});
