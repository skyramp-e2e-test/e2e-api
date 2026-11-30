const { clamp } = require('../src/clamp');

test('a number inside the range is returned unchanged', () => {
  expect(clamp(4, 0, 10)).toBe(4);
  expect(clamp(0.5, 0, 1)).toBe(0.5);
  expect(clamp(-2, -5, 5)).toBe(-2);
});

test('a number above max is limited to max', () => {
  expect(clamp(12, 0, 10)).toBe(10);
  expect(clamp(10.0001, 0, 10)).toBe(10);
});

test('a number below min is raised to min', () => {
  expect(clamp(-3, 0, 10)).toBe(0);
  expect(clamp(-0.0001, 0, 10)).toBe(0);
  expect(clamp(-9, -5, -1)).toBe(-5);
});

test('a number exactly at min or max is returned as is', () => {
  expect(clamp(0, 0, 10)).toBe(0);
  expect(clamp(10, 0, 10)).toBe(10);
});

test('a single-value range (min equal to max) maps every number to that value', () => {
  for (const n of [1, 5, 9]) {
    expect(() => clamp(n, 5, 5)).not.toThrow();
    expect(clamp(n, 5, 5)).toBe(5);
  }
});
