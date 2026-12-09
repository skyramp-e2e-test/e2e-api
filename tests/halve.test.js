const { halve } = require('../src/halve');

test('halve of an even number is exact: 10 is 5, 0 is 0', () => {
  expect(halve(10)).toBe(5);
  expect(halve(0)).toBe(0);
});

test('halve of an odd positive number rounds down: 7 is 3, 1 is 0', () => {
  expect(halve(7)).toBe(3);
  expect(halve(1)).toBe(0);
});

test('halve of a negative number rounds toward minus infinity: -3 is -2, -1 is -1, -4 is -2', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
  expect(halve(-4)).toBe(-2);
});
