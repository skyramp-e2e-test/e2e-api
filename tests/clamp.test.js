const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('a number above max returns max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(10.5, 0, 10)).toBe(10);
  });

  test('a number below min returns min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(-20, -10, -5)).toBe(-10);
  });

  test('a number inside the range is returned unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(7.25, 0, 10)).toBe(7.25);
    expect(clamp(-7, -10, -5)).toBe(-7);
  });

  test('a number on a bound is returned unchanged', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(5, 5, 5)).toBe(5);
  });
});
