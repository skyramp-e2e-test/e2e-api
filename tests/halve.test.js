'use strict';

const { halve } = require('../src/halve');

describe('halve', () => {
  test('halves an even number exactly', () => {
    expect(halve(10)).toBe(5);
    expect(halve(0)).toBe(0);
  });

  test('halves an odd positive number and rounds down to a whole number', () => {
    expect(halve(7)).toBe(3);
    expect(halve(1)).toBe(0);
    expect(Number.isInteger(halve(7))).toBe(true);
  });

  test('rounds an odd negative number down toward negative infinity, not toward zero', () => {
    expect(halve(-3)).toBe(-2);
    expect(halve(-1)).toBe(-1);
    expect(halve(-4)).toBe(-2);
  });
});
