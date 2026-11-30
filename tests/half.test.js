const { halve } = require('../src/half');
test('half of 10 is 5', () => { expect(halve(10)).toBe(5); });

test('halve of an odd positive whole number rounds down', () => {
  expect(halve(7)).toBe(3);
  expect(halve(1)).toBe(0);
});

test('halve of a negative odd number rounds toward minus infinity', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
});

test('halve of a fractional number is a whole number', () => {
  expect(halve(7.5)).toBe(3);
  expect(Number.isInteger(halve(7.5))).toBe(true);
});

test('the old half export is gone', () => {
  expect(require('../src/half').half).toBeUndefined();
});
