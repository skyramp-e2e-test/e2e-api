'use strict';

const { clamp } = require('../src/clamp');

describe('clamp', () => {
  it('returns max for a number above max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(11, 0, 10)).toBe(10);
  });

  it('returns min for a number below min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(3, 5, 10)).toBe(5);
  });

  it('returns min, not max, for a number below a zero or non-zero min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(3, 5, 10)).toBe(5);
  });

  it('returns a number inside the range or on a bound unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(5.5, 0, 10)).toBe(5.5);
  });
});
