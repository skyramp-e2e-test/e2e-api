const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 4', () => { expect(halfRounded(8)).toBe(4); });
test('half of a non-integer is rounded to the nearest integer', () => {
  expect(halfRounded(5.2)).toBe(3);
  expect(halfRounded(4.4)).toBe(2);
  expect(halfRounded(2.9)).toBe(1);
});
