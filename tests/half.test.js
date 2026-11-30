const { half, halfRounded } = require('../src/half');
test('half of 10 is 5', () => { expect(half(10)).toBe(5); });
test('half of 8 rounded is 5', () => { expect(halfRounded(8)).toBe(5); });

describe('halfRounded', () => {
  it('is exported from src/half alongside half', () => {
    const m = require('../src/half');
    expect(typeof m.halfRounded).toBe('function');
    expect(typeof m.half).toBe('function');
  });

  it('returns exactly n/2 for an even integer', () => {
    expect(halfRounded(8)).toBe(4);
    expect(halfRounded(0)).toBe(0);
    expect(halfRounded(-8)).toBe(-4);
  });

  it('rounds the .5 half of a positive odd integer up', () => {
    expect(halfRounded(3)).toBe(2);
    expect(halfRounded(5)).toBe(3);
    expect(halfRounded(1)).toBe(1);
  });

  it('rounds a non-tie half to the nearest integer', () => {
    const results = [halfRounded(4.8), halfRounded(7.2), halfRounded(0.9)];
    expect(results).toEqual([2, 4, 0]);
    results.forEach((r) => expect(Number.isInteger(r)).toBe(true));
  });

  it('rounds a negative non-tie half to the nearest integer', () => {
    expect(halfRounded(-5.2)).toBe(-3);
    expect(halfRounded(-4.8)).toBe(-2);
  });
});

describe('half', () => {
  it('still returns an unrounded value for an odd number', () => {
    expect(half(3)).toBe(1.5);
  });
});
