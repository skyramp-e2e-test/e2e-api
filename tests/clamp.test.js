const { clamp } = require('../src/clamp');

test('a number above max returns max', () => {
  expect(clamp(12, 0, 10)).toBe(10);
  expect(clamp(11, 0, 10)).toBe(10);
});

test('a number below min returns min', () => {
  expect(clamp(-3, 0, 10)).toBe(0);
  expect(clamp(-1, 0, 10)).toBe(0);
  expect(clamp(2, 5, 10)).toBe(5);
});

test('a number below min returns min, not max', () => {
  expect(clamp(-3, 0, 10)).toBe(0);
  expect(clamp(2, 5, 10)).toBe(5);
});

test('a number inside the range is returned unchanged', () => {
  expect(clamp(4, 0, 10)).toBe(4);
});

test('a number on min or on max is returned unchanged', () => {
  expect(clamp(0, 0, 10)).toBe(0);
  expect(clamp(10, 0, 10)).toBe(10);
  expect(clamp(5, 5, 10)).toBe(5);
});
