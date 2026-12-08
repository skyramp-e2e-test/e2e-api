const { halve } = require('../src/halve');

test('halve of an even number is exactly half', () => {
  expect(halve(10)).toBe(5);
});

test('halve of an odd positive number rounds down', () => {
  expect(halve(7)).toBe(3);
  expect(halve(1)).toBe(0);
});

test('halve of a negative odd number rounds towards minus infinity', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
});
