const { halve } = require('../src/halve');

test('halve of an even number 10 is exactly 5', () => {
  expect(halve(10)).toBe(5);
});

test('halve of an odd number 7 rounds down to the whole number 3', () => {
  expect(halve(7)).toBe(3);
  expect(Number.isInteger(halve(7))).toBe(true);
});

test('halve of -3 rounds toward minus infinity to -2, not toward zero', () => {
  expect(halve(-3)).toBe(-2);
});
