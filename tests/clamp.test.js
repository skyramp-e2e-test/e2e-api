const { clamp } = require('../src/clamp');

describe('clamp', () => {
  test('a value above max is limited to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
    expect(clamp(Infinity, 0, 10)).toBe(10);
  });

  test('a value below min is limited to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-0.0001, 0, 10)).toBe(0);
    expect(clamp(-Infinity, 0, 10)).toBe(0);
  });

  test('a value strictly inside the range is returned unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(-5, -10, -1)).toBe(-5);
  });

  test('max itself is included in the range', () => {
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(9.9999, 0, 10)).toBe(9.9999);
  });

  test('min itself is included in the range', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(-10, -10, -1)).toBe(-10);
    expect(clamp(0.0001, 0, 10)).toBe(0.0001);
  });

  test('a range where min equals max gives that single value for every n', () => {
    expect(clamp(5, 5, 5)).toBe(5);
    expect(clamp(6, 5, 5)).toBe(5);
    expect(clamp(4, 5, 5)).toBe(5);
  });
});
