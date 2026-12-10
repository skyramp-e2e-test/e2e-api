'use strict';

const { wordCount } = require('../src/auto-d-12-12-word-count');

describe('wordCount', () => {
  it('counts words separated by single spaces, keeping punctuation inside a word', () => {
    expect(wordCount('hello world')).toBe(2);
    expect(wordCount('one')).toBe(1);
    expect(wordCount("don't stop-me now")).toBe(3);
  });

  it('treats a run of mixed whitespace as one separator', () => {
    expect(wordCount('a  b\t c\nd')).toBe(4);
  });

  it('ignores leading and trailing whitespace', () => {
    expect(wordCount('  hi there  ')).toBe(2);
  });

  it('returns 0 for the empty string', () => {
    expect(wordCount('')).toBe(0);
  });

  it('returns 0 for a whitespace-only string', () => {
    expect(wordCount('   \t\n ')).toBe(0);
  });

  it('converts a non-string value to its string form before counting', () => {
    expect(wordCount(12345)).toBe(1);
  });
});
