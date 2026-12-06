'use strict';

const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  it('joins the first letter of each word, in order, with no separator', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('Grace Brewster Murray Hopper')).toBe('GBMH');
  });

  it('upper-cases each initial, whatever its case, including non-ASCII letters', () => {
    expect(initials('ada Lovelace')).toBe('AL');
    expect(initials('élan vital')).toBe('ÉV');
  });

  it('treats runs of whitespace, tabs and newlines as separators that add nothing', () => {
    expect(initials('  ada   lovelace\t')).toBe('AL');
    expect(initials('ada\nlovelace\r\nbyron')).toBe('ALB');
  });

  it('returns an empty string for empty or whitespace-only input', () => {
    expect(initials('')).toBe('');
    expect(initials('   \t\n')).toBe('');
  });

  it('gives a single initial for a single word', () => {
    expect(initials('ada')).toBe('A');
  });

  it('keeps a whole astral-plane first letter rather than half a surrogate pair', () => {
    const out = initials('\u{1D49C}da lovelace');
    expect(out).toBe('\u{1D49C}L');
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(out)).toBe(false);
  });
});
