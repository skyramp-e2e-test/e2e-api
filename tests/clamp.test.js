const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('a number above max returns max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
    expect(clamp(Infinity, 0, 10)).toBe(10);
  });

  test('a number below min returns min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(-0.0001, 0, 10)).toBe(0);
    expect(clamp(-20, -5, 5)).toBe(-5);
  });

  test('a number inside the range is returned unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(5.5, 0, 10)).toBe(5.5);
    expect(clamp(1, 0, 10)).toBe(1);
    expect(clamp(9, 0, 10)).toBe(9);
    expect(clamp(-2, -5, 5)).toBe(-2);
  });

  test('a number on a bound is returned unchanged', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(-5, -5, 5)).toBe(-5);
    expect(clamp(7, 7, 7)).toBe(7);
  });
});
