const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('a number above max returns max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(150, -50, 100)).toBe(100);
  });

  test('a number below min returns min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(-80, -50, 100)).toBe(-50);
  });

  test('a number inside the range is returned unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(2.5, 0, 10)).toBe(2.5);
    expect(clamp(-20, -50, 100)).toBe(-20);
  });

  test('a number on a bound is returned unchanged', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(-50, -50, 100)).toBe(-50);
    expect(clamp(7, 7, 7)).toBe(7);
  });
});
