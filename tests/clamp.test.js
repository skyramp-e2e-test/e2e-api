const { clamp } = require('../src/clamp');

test('a number above max returns max', () => {
  expect(clamp(12, 0, 10)).toBe(10);
  expect(clamp(11, 0, 10)).toBe(10);
  expect(clamp(10.5, 0, 10)).toBe(10);
  expect(clamp(25, -5, 20)).toBe(20);
});

test('a number below min returns min', () => {
  expect(clamp(-3, 0, 10)).toBe(0);
  expect(clamp(-1, 0, 10)).toBe(0);
  expect(clamp(-0.5, 0, 10)).toBe(0);
  expect(clamp(-20, -10, -5)).toBe(-10);
});

test('a number strictly inside the range is returned unchanged', () => {
  expect(clamp(4, 0, 10)).toBe(4);
  expect(clamp(9.99, 0, 10)).toBe(9.99);
  expect(clamp(-7, -10, -5)).toBe(-7);
});

test('a number on a bound is returned unchanged (bounds included)', () => {
  expect(clamp(0, 0, 10)).toBe(0);
  expect(clamp(10, 0, 10)).toBe(10);
  expect(clamp(-10, -10, -5)).toBe(-10);
  expect(clamp(5, 5, 5)).toBe(5);
});
