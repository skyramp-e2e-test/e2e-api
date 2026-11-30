const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 4', () => {
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(-8)).toBe(-4);
});
test('half of a positive odd number rounds up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(5)).toBe(3);
  expect(halfRounded(1)).toBe(1);
});
test('half of a non-integer rounds to the nearest integer', () => {
  expect(halfRounded(7.4)).toBe(4);
  expect(halfRounded(2.9)).toBe(1);
  expect(Number.isInteger(halfRounded(7.4))).toBe(true);
});
test('half of 0 rounded is 0', () => { expect(halfRounded(0)).toBe(0); });
