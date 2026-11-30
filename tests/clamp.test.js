'use strict';

const { clamp } = require('../src/clamp');

describe('clamp', () => {
  it('returns max for a number above max, including one just past it', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
    expect(clamp(0, -10, -1)).toBe(-1);
  });

  it('returns min for a number below min, including one just below it', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(-0.0001, 0, 10)).toBe(0);
    expect(clamp(-20, -10, -1)).toBe(-10);
  });

  it('returns a number strictly inside the range unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(5.5, 0, 10)).toBe(5.5);
    expect(clamp(-5, -10, -1)).toBe(-5);
  });

  it('returns a number on either bound unchanged', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(7, 7, 7)).toBe(7);
  });
});
