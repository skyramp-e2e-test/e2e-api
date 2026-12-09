'use strict';

/** The first letter of each word in `s`, upper case. */
function initials(s) {
  return String(s).split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase()).join('');
}

module.exports = { initials };
