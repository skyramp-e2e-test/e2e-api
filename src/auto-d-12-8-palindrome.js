'use strict';

/** True if `s` reads the same backwards, ignoring case and spaces. */
function isPalindrome(s) {
  const t = String(s).toLowerCase().replace(/\s+/g, '');
  return t === [...t].reverse().join('');
}

module.exports = { isPalindrome };
