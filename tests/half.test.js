const halfModule = require('../src/half');
const { halve } = halfModule;
test('halve of 10 is 5', () => { expect(halve(10)).toBe(5); });

test('half is renamed: the module no longer exports half', () => {
  expect(halfModule.half).toBeUndefined();
  expect(typeof halve).toBe('function');
});

test('halve rounds a positive odd number down to a whole number', () => {
  expect(halve(7)).toBe(3);
  expect(halve(1)).toBe(0);
  expect(Number.isInteger(halve(7))).toBe(true);
});

test('halve rounds a negative odd number down toward minus infinity, not toward zero', () => {
  expect(halve(-3)).toBe(-2);
  expect(halve(-1)).toBe(-1);
  expect(halve(-4)).toBe(-2);
});
