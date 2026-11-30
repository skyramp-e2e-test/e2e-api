const { clamp } = require('../src/clamp');

describe('clamp above max', () => {
  test('a number above max returns max: clamp(12, 0, 10) is 10', () => {
    expect(clamp(12, 0, 10)).toBe(10);
  });

  test('a number just past max returns max: clamp(11, 0, 10) is 10', () => {
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('clamp below min', () => {
  test('a number below min returns min: clamp(-3, 0, 10) is 0', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  test('a number just below min returns min: clamp(-1, 0, 10) is 0', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  test('a number below a non-zero min returns that min: clamp(2, 5, 10) is 5', () => {
    expect(clamp(2, 5, 10)).toBe(5);
  });
});

describe('clamp inside the range', () => {
  test('a number inside the range is returned unchanged: clamp(4, 0, 10) is 4', () => {
    expect(clamp(4, 0, 10)).toBe(4);
  });

  test('a number equal to min is returned unchanged: clamp(0, 0, 10) is 0', () => {
    expect(clamp(0, 0, 10)).toBe(0);
  });

  test('a number equal to a non-zero min is returned unchanged: clamp(5, 5, 10) is 5', () => {
    expect(clamp(5, 5, 10)).toBe(5);
  });

  test('a number equal to max is returned unchanged: clamp(10, 0, 10) is 10', () => {
    expect(clamp(10, 0, 10)).toBe(10);
  });
});
