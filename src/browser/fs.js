'use strict';
// `node:fs` no existe en el navegador; la base vive en memoria + IndexedDB.
module.exports = { mkdirSync() {}, existsSync() { return false; }, unlinkSync() {} };
