'use strict';

/** Counts the words in `s`. */
function wordCount(s) {
  return String(s).trim().split(/\s+/).filter(Boolean).length;
}

module.exports = { wordCount };
