'use strict';

const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  it('gives one upper-case letter per word, in word order', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('Grace Brewster Hopper')).toBe('GBH');
  });

  it('gives the upper-cased first letter of a single word', () => {
    expect(initials('alan')).toBe('A');
  });

  it('ignores leading, trailing and repeated whitespace', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tlove\nlace')).toBe('ALL');
  });

  it('returns an empty string for empty or whitespace-only input', () => {
    expect(initials('')).toBe('');
    expect(initials('   ')).toBe('');
  });

  it('takes only the first letter of each word', () => {
    expect(initials('ADA lovelace')).toBe('AL');
  });

  it('upper-cases non-ASCII first letters', () => {
    expect(initials('émile zola')).toBe('ÉZ');
  });

  it('keeps a first letter outside the Basic Multilingual Plane whole', () => {
    const first = initials('\u{1D400}da lovelace');
    expect(first).toBe('\u{1D400}L');
    expect(first.isWellFormed()).toBe(true);

    const second = initials('\u{20000}x yy');
    expect(second).toBe('\u{20000}Y');
    expect(second.isWellFormed()).toBe(true);
  });
});
