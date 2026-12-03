'use strict';

const { roundTo } = require('../src/auto-b-11-25-round');

describe('roundTo', () => {
  test('rounds a value off a halfway point to the nearest multiple of step', () => {
    expect(roundTo(1.1, 0.25)).toBe(1);
    expect(roundTo(1.2, 0.25)).toBe(1.25);
    expect(roundTo(-1.2, 0.25)).toBe(-1.25);
    expect(roundTo(7, 5)).toBe(5);
    expect(roundTo(8, 5)).toBe(10);
    expect(roundTo(1.124, 0.25)).toBe(1);
    expect(roundTo(1.126, 0.25)).toBe(1.25);
  });

  test('returns a value already on a multiple of step unchanged', () => {
    expect(roundTo(1, 0.25)).toBe(1);
    expect(roundTo(-1, 0.25)).toBe(-1);
    // 0 or -0 are both accepted here; === treats them as equal.
    expect(roundTo(0, 0.25) === 0).toBe(true);
  });

  test('rounds a positive value exactly halfway up, away from zero', () => {
    expect(roundTo(1.125, 0.25)).toBe(1.25);
    expect(roundTo(0.375, 0.25)).toBe(0.5);
    expect(roundTo(2.5, 1)).toBe(3);
    expect(roundTo(12.5, 5)).toBe(15);
  });

  test('rounds a negative value exactly halfway down, away from zero', () => {
    expect(roundTo(-1.125, 0.25)).toBe(-1.25);
    expect(roundTo(-0.375, 0.25)).toBe(-0.5);
    expect(roundTo(-2.5, 1)).toBe(-3);
    expect(roundTo(-12.5, 5)).toBe(-15);
  });

  test('refuses a step that is zero, negative, NaN or missing with a RangeError', () => {
    expect(() => roundTo(1, 0)).toThrow(new RangeError('step must be positive'));
    expect(() => roundTo(1, -0.25)).toThrow(new RangeError('step must be positive'));
    expect(() => roundTo(1, NaN)).toThrow(new RangeError('step must be positive'));
    expect(() => roundTo(1)).toThrow(new RangeError('step must be positive'));
    expect(() => roundTo(1, 0)).toThrow(RangeError);
    expect(() => roundTo(1, -0.25)).toThrow(RangeError);
    expect(() => roundTo(1, NaN)).toThrow(RangeError);
    expect(() => roundTo(1)).toThrow(RangeError);
  });

  test('accepts a positive step', () => {
    expect(() => roundTo(1, 0.25)).not.toThrow();
    expect(() => roundTo(1, 1e-9)).not.toThrow();
  });
});
