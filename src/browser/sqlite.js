'use strict';
// Reemplazo de `node:sqlite` para el navegador: envuelve una base sql.js (SQLite compilado a WebAssembly)
// con la misma interfaz síncrona (prepare().run/get/all, exec) que usa el servidor.

function norm(params) {
  return params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
}

class Statement {
  constructor(db, sql) { this.db = db; this.sql = sql; }
  run(...params) {
    const st = this.db.prepare(this.sql);
    try { st.run(norm(params)); } finally { st.free(); }
    const changes = this.db.getRowsModified();
    const id = this.db.exec('SELECT last_insert_rowid()')[0].values[0][0];
    return { changes, lastInsertRowid: id };
  }
  get(...params) {
    const st = this.db.prepare(this.sql);
    try {
      st.bind(norm(params));
      return st.step() ? st.getAsObject() : undefined;
    } finally { st.free(); }
  }
  all(...params) {
    const st = this.db.prepare(this.sql);
    const out = [];
    try {
      st.bind(norm(params));
      while (st.step()) out.push(st.getAsObject());
    } finally { st.free(); }
    return out;
  }
}

class DatabaseSync {
  constructor() {
    this.db = globalThis.__arrayanSqlDb;
    if (!this.db) throw new Error('Base de datos del navegador no inicializada');
  }
  exec(sql) { this.db.exec(sql); }
  prepare(sql) { return new Statement(this.db, sql); }
  close() {}
}

module.exports = { DatabaseSync };
