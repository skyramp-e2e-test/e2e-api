const { halve } = require('../src/halve');

test('halves an even number exactly', () => {
  expect(halve(10)).toBe(5);
  expect(halve(0)).toBe(0);
});

test('halves an odd positive number and rounds down', () => {
  expect(halve(7)).toBe(3);
  expect(halve(1)).toBe(0);
});

test('rounds an odd negative number down toward negative infinity', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
  expect(halve(-4)).toBe(-2);
});
