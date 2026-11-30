'use strict';

const halfModule = require('../src/half');
const { halve } = halfModule;

describe('halve', () => {
  it('is exported under the new name and the old half name is gone', () => {
    expect(typeof halve).toBe('function');
    expect(halfModule.half).toBeUndefined();
  });

  it('rounds an odd positive number down to the whole number below', () => {
    expect(halve(7)).toBe(3);
    expect(Number.isInteger(halve(7))).toBe(true);
    expect(halve(1)).toBe(0);
  });

  it('rounds an odd negative number down towards minus infinity, not towards zero', () => {
    expect(halve(-3)).toBe(-2);
    expect(halve(-7)).toBe(-4);
  });
});
