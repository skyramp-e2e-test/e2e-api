const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });

test('halfRounded of an even integer or zero is exactly its half', () => {
  expect(halfRounded(10)).toBe(5);
  expect(halfRounded(8)).toBe(4);
  expect(halfRounded(0)).toBe(0);
});

test('halfRounded of a positive odd integer rounds the .5 half up', () => {
  expect(halfRounded(3)).toBe(2);
  expect(halfRounded(1)).toBe(1);
  expect(halfRounded(7)).toBe(4);
});

test('halfRounded of a non-integer rounds its half to the nearest integer', () => {
  expect(halfRounded(5.2)).toBe(3);
  expect(halfRounded(4.8)).toBe(2);
  expect(halfRounded(2.9)).toBe(1);
  expect(Number.isInteger(halfRounded(5.2))).toBe(true);
  expect(Number.isInteger(halfRounded(4.8))).toBe(true);
  expect(Number.isInteger(halfRounded(2.9))).toBe(true);
});

test('halfRounded of a negative input rounds its half to the nearest integer', () => {
  expect(halfRounded(-4)).toBe(-2);
  expect(halfRounded(-5.2)).toBe(-3);
});
