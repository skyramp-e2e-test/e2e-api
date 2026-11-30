'use strict';

const { clamp } = require('../src/clamp');

describe('clamp', () => {
  it('returns max for a number above the range', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(Infinity, 0, 10)).toBe(10);
  });

  it('returns min for a number below the range', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(-Infinity, 0, 10)).toBe(0);
  });

  it('returns a number inside the range unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(9.5, 0, 10)).toBe(9.5);
    expect(clamp(-5, -10, -1)).toBe(-5);
  });

  it('includes the min bound', () => {
    expect(clamp(0, 0, 10)).toBe(0);
  });

  it('includes the max bound and handles a range where min equals max', () => {
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(5, 5, 5)).toBe(5);
    expect(clamp(6, 5, 5)).toBe(5);
  });
});
