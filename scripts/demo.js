'use strict';
// Carga datos de DEMOSTRACIÓN (estudiantes, profesores, apoderados y notas ficticias)
// Uso: npm run demo            (solo si la base está vacía)
//      npm run demo -- --force (borra todo y vuelve a crear la demo)

const path = require('node:path');
const fs = require('node:fs');
const { openDb } = require('../src/db');
const { seedDemo, DEMO_PASSWORD } = require('../src/demo-data');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const file = path.join(DATA_DIR, 'arrayan.db');
const force = process.argv.includes('--force');

if (force) for (const f of [file, file + '-wal', file + '-shm']) if (fs.existsSync(f)) fs.unlinkSync(f);
const db = openDb(file);
if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) {
  console.error('La base de datos ya tiene usuarios. Usa "npm run demo -- --force" para reemplazarla por la demo.');
  process.exit(1);
}

const info = seedDemo(db);
console.log(`✔ Datos de demostración creados. Clave para todas las cuentas: ${DEMO_PASSWORD}`);
console.log(`  Dirección:  RUT ${info.admin}`);
console.log(`  Profesor/a: RUT ${info.teacher}`);
console.log(`  Apoderado:  RUT ${info.guardian}`);
