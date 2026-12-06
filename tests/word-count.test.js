'use strict';

const wordCountModule = require('../src/auto-a-12-12-word-count');
const { wordCount } = wordCountModule;

describe('wordCount', () => {
  test('module exports wordCount as a function', () => {
    expect(typeof wordCountModule.wordCount).toBe('function');
  });

  test('counts words separated by single spaces, punctuation staying part of a word', () => {
    expect(wordCount('hello world foo')).toBe(3);
    expect(wordCount('word')).toBe(1);
    expect(wordCount("well-known, isn't it?")).toBe(3);
  });

  test('treats runs of mixed whitespace as one separator', () => {
    expect(wordCount('a   b\t\tc\n\nd')).toBe(4);
    expect(wordCount('a b')).toBe(2);
  });

  test('ignores leading and trailing whitespace', () => {
    expect(wordCount('   a b   ')).toBe(2);
    expect(wordCount('\n\ta b\n')).toBe(2);
  });

  test('returns 0 for an empty or whitespace-only string', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount(' \t\n ')).toBe(0);
  });

  test('counts a non-string value by its string form without throwing', () => {
    let result;
    expect(() => {
      result = wordCount(42);
    }).not.toThrow();
    expect(result).toBe(1);
  });
});
