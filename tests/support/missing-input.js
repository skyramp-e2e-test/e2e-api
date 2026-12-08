'use strict';

/**
 * Expects `fn(value)` either to throw a TypeError or to return '' for a
 * missing value (null / undefined) — never to make up letters from it.
 */
function expectRefusedOrEmpty(fn, value) {
  let result;
  let error;
  try {
    result = fn(value);
  } catch (e) {
    error = e;
  }
  if (error !== undefined) {
    expect(error).toBeInstanceOf(TypeError);
  } else {
    expect(result).toBe('');
  }
}

module.exports = { expectRefusedOrEmpty };
