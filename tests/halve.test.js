const { halve } = require('../src/halve');

test('an even number is halved exactly', () => {
  expect(halve(10)).toBe(5);
});

test('an odd positive number is halved and rounded down', () => {
  expect(halve(7)).toBe(3);
  expect(halve(1)).toBe(0);
});

test('an odd negative number is rounded down toward negative infinity', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
});
