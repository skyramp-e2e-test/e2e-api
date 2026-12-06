'use strict';

/** Initials of `s`, at most three letters (uses initials). */
function shortName(s) {
  return require('./auto-d-12-9-initials').initials(s).slice(0, 3);
}

module.exports = { shortName };
