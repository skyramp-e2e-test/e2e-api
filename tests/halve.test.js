'use strict';

const { halve } = require('../src/halve');

describe('halve', () => {
  it('halves an even number exactly', () => {
    expect(halve(10)).toBe(5);
    expect(halve(0)).toBe(0);
  });

  it('rounds an odd positive number down', () => {
    expect(halve(7)).toBe(3);
    expect(halve(1)).toBe(0);
  });

  it('rounds an odd negative number toward negative infinity, not toward zero', () => {
    expect(halve(-3)).toBe(-2);
    expect(halve(-1)).toBe(-1);
  });
});
