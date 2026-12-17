'use strict';
module.exports = {
  dirname: (p) => String(p).split('/').slice(0, -1).join('/') || '.',
  join: (...a) => a.join('/').replace(/\/+/g, '/'),
};
