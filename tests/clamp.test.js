const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('a number above max returns max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
  });

  test('a number just above max returns max', () => {
    expect(clamp(11, 0, 10)).toBe(10);
  });

  test('a number below min returns min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  test('a number below a non-zero min returns that min', () => {
    expect(clamp(1, 5, 10)).toBe(5);
    expect(clamp(4, 5, 10)).toBe(5);
  });

  test('a number just below min returns min, not max', () => {
    expect(clamp(-1, 0, 10)).not.toBe(10);
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  test('a number inside the range is returned unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
  });

  test('a number equal to min is returned unchanged', () => {
    expect(clamp(5, 5, 10)).toBe(5);
    expect(clamp(0, 0, 10)).toBe(0);
  });

  test('a number equal to max is returned unchanged', () => {
    expect(clamp(10, 0, 10)).toBe(10);
  });
});
