'use strict';

const { initials } = require('../src/auto-d-12-9-initials');

describe('initials', () => {
  it('takes the first letter of each lower-case word, upper-cased, in order', () => {
    expect(initials('ada lovelace')).toBe('AL');
    expect(initials('grace brewster murray hopper')).toBe('GBMH');
  });

  it('takes the first letter of each word whatever its case', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('aDA lOVELACE')).toBe('AL');
  });

  it('splits on any run of whitespace without adding empty initials', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
    expect(initials('ada\tlovelace\nbyron')).toBe('ALB');
  });

  it('gives one letter for a single word', () => {
    expect(initials('ada')).toBe('A');
  });

  it('returns an empty string for empty or whitespace-only input', () => {
    let empty;
    let blank;
    expect(() => { empty = initials(''); }).not.toThrow();
    expect(() => { blank = initials('   '); }).not.toThrow();
    expect(empty).toBe('');
    expect(blank).toBe('');
  });

  it('upper-cases non-ASCII first letters', () => {
    expect(initials('élodie ünal')).toBe('ÉÜ');
  });

  it('treats a hyphenated name as one word', () => {
    expect(initials('jean-paul sartre')).toBe('JS');
  });
});
