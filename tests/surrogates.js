'use strict';

/** True when `s` holds half of a UTF-16 surrogate pair on its own. */
const hasLoneSurrogate = (s) => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s);

module.exports = { hasLoneSurrogate };
