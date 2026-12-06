'use strict';

const mod = require('../src/auto-d-12-9-initials');

const { initials } = mod;

describe('initials', () => {
  it('exports initials as a named function', () => {
    expect(typeof mod.initials).toBe('function');
  });

  it('gives the upper-cased first letter of each word, in order', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('Grace Brewster Hopper')).toBe('GBH');
    expect(initials('ADA lovelace')).toBe('AL');
  });

  it('gives one upper-case letter for a single word', () => {
    expect(initials('ada')).toBe('A');
  });

  it('ignores leading, trailing and repeated spaces', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
  });

  it('splits words on tabs and newlines', () => {
    expect(initials('ada\tlove\nlace')).toBe('ALL');
  });

  it('returns an empty string for empty or whitespace-only input without throwing', () => {
    expect(() => initials('')).not.toThrow();
    expect(() => initials('   ')).not.toThrow();
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  it('upper-cases a non-ASCII first letter', () => {
    expect(initials('éclair über')).toBe('ÉÜ');
  });
});
