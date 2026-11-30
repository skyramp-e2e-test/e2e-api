'use strict';

const { clamp } = require('../src/clamp');

describe('clamp', () => {
  it('returns a number already inside the range unchanged', () => {
    expect(clamp(4, 0, 10)).toBe(4);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(-5, -10, -1)).toBe(-5);
  });

  it('limits a number above max to max', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(10.0001, 0, 10)).toBe(10);
    expect(clamp(1e308, 0, 10)).toBe(10);
  });

  it('raises a number below min to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(-0.0001, 0, 10)).toBe(0);
    expect(clamp(-50, -10, -1)).toBe(-10);
  });

  it('treats the range as inclusive, including min === max', () => {
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(7, 5, 5)).toBe(5);
    expect(clamp(3, 5, 5)).toBe(5);
    expect(clamp(5, 5, 5)).toBe(5);
  });
});
