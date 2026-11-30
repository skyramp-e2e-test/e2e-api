const halfModule = require('../src/half');
const { halve } = halfModule;
test('halve of 10 is 5', () => { expect(halve(10)).toBe(5); });
test('halve of 7 rounds down to 3', () => { expect(halve(7)).toBe(3); });
test('halve of -3 rounds down to -2', () => { expect(halve(-3)).toBe(-2); });
test('exports halve and no longer half', () => {
  expect(typeof halfModule.halve).toBe('function');
  expect(halfModule.half).toBeUndefined();
});
