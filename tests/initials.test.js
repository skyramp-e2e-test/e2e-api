'use strict';

const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  it('joins the first letter of each word, in order', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('grace brewster murray hopper')).toBe('GBMH');
  });

  it('returns lower-case first letters upper case', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('ADA LOVELACE')).toBe('AL');
  });

  it('splits on any whitespace run without creating empty words', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tlovelace\nbyron')).toBe('ALB');
  });

  it('gives one letter for a single word', () => {
    expect(initials('ada')).toBe('A');
  });

  it('returns an empty string for input with no words', () => {
    expect(initials('')).toBe('');
    expect(initials(' \t\n ')).toBe('');
  });

  it('upper-cases non-ASCII first letters', () => {
    expect(initials('élodie ñúñez')).toBe('ÉÑ');
  });

  it('keeps a first letter outside the BMP whole, not half a surrogate pair', () => {
    const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
    const script = initials('𝒜da lovelace');
    const bold = initials('𝐀lpha 𝐁eta');
    expect(script).toBe('𝒜L');
    expect(bold).toBe('𝐀𝐁');
    expect(script).not.toMatch(loneSurrogate);
    expect(bold).not.toMatch(loneSurrogate);
  });
});
