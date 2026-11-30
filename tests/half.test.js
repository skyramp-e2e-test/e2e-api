const { half } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });

test('the module exports halve and no longer exports half', () => {
  const exported = require('../src/half');
  expect(typeof exported.halve).toBe('function');
  expect(exported.half).toBeUndefined();
});

test('halve rounds an odd number down: halve(7) is 3', () => {
  const { halve } = require('../src/half');
  expect(halve(7)).toBe(3);
});

test('halve rounds a negative odd number down: halve(-3) is -2', () => {
  const { halve } = require('../src/half');
  expect(halve(-3)).toBe(-2);
});
