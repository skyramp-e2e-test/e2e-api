'use strict';

/** A slug of `s`, at most 40 characters (uses slugify). */
function slugTitle(s) {
  return require('./auto-d-12-11-slugify').slugify(s).slice(0, 40);
}

module.exports = { slugTitle };
