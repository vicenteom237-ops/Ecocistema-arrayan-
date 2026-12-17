'use strict';
// Modo de prueba: ejecuta la misma API del servidor (src/api.js) dentro del navegador,
// sobre SQLite en WebAssembly (sql.js). Los datos se guardan solo en este dispositivo (IndexedDB).
const { openDb } = require('../db');
const { createApi } = require('../api');
const { seedDemo, DEMO_PASSWORD } = require('../demo-data');

const IDB_NAME = 'arrayan-demo';
const IDB_STORE = 'db';
const IDB_KEY = 'main';
const TOKEN_KEY = 'arrayan-demo-sid';

function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet() {
  try {
    const d = await idb();
    return await new Promise((resolve) => {
      const r = d.transaction(IDB_STORE).objectStore(IDB_STORE).get(IDB_KEY);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
  } catch { return null; }
}
async function idbPut(value) {
  try {
    const d = await idb();
    await new Promise((resolve) => {
      const tx = d.transaction(IDB_STORE, 'readwrite');
      if (value == null) tx.objectStore(IDB_STORE).delete(IDB_KEY);
      else tx.objectStore(IDB_STORE).put(value, IDB_KEY);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch { /* sin almacenamiento: los datos duran hasta cerrar la pestaña */ }
}

function getToken() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } }
function setToken(t) {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignorar */ }
}

let api = null;
let sqlDb = null;
let accounts = null;
let saveTimer = null;

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { idbPut(sqlDb.export()); }, 150);
}

async function start() {
  const SQL = await globalThis.initSqlJs({ locateFile: (f) => 'vendor/' + f });
  const saved = await idbGet();
  sqlDb = saved ? new SQL.Database(new Uint8Array(saved)) : new SQL.Database();
  globalThis.__arrayanSqlDb = sqlDb;
  const db = openDb('demo');
  const hasUsers = db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0;
  if (!hasUsers) {
    accounts = seedDemo(db);
    await idbPut(sqlDb.export());
  }
  if (!accounts) {
    const first = (role) => (db.prepare('SELECT rut FROM users WHERE role = ? AND active = 1 ORDER BY id LIMIT 1').get(role) || {}).rut;
    accounts = { admin: first('admin'), teacher: first('profesor'), guardian: first('apoderado') };
  }
  api = createApi(db);
}

const ready = start();

async function handle(method, url, body) {
  await ready;
  const u = new URL(url, 'https://demo.local/');
  const cookies = [];
  const ctx = {
    method,
    pathname: u.pathname,
    query: u.searchParams,
    token: getToken(),
    ip: 'demo',
    secure: false,
    setCookie: (c) => cookies.push(c),
    body: body && typeof body === 'object' ? JSON.parse(JSON.stringify(body)) : {},
  };
  let status = 200;
  let data;
  try {
    data = await api.handle(ctx);
    if (data === undefined) data = { ok: true };
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE constraint failed')) { status = 400; data = { error: 'Ya existe un registro con esos datos.' }; }
    else if (err.status) { status = err.status; data = { error: err.message }; }
    else { console.error(err); status = 500; data = { error: 'Ocurrió un error inesperado.' }; }
  }
  for (const c of cookies) {
    const m = /^sid=([^;]*)/.exec(c);
    if (m) setToken(/Max-Age=0\b/.test(c) || !m[1] ? null : m[1]);
  }
  if (method !== 'GET' && status < 400) scheduleSave();
  return { status, data };
}

async function reset() {
  clearTimeout(saveTimer);
  setToken(null);
  await idbPut(null);
}

globalThis.ArrayanDemo = {
  ready,
  handle,
  reset,
  password: DEMO_PASSWORD,
  accounts: () => accounts,
};
