const { halve } = require('../src/halve');

test('halves an even number exactly', () => {
  expect(halve(10)).toBe(5);
});

test('rounds an odd positive number down', () => {
  expect(halve(7)).toBe(3);
});

test('rounds an odd negative number down toward negative infinity', () => {
  expect(halve(-3)).toBe(-2);
});

test('rounds down at the odd values next to zero', () => {
  expect(halve(1)).toBe(0);
  expect(halve(-1)).toBe(-1);
});

test('halves zero to zero', () => {
  expect(halve(0)).toBe(0);
});

test('halves an even negative number exactly', () => {
  expect(halve(-4)).toBe(-2);
});
