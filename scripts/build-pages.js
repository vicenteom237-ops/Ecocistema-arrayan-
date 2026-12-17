'use strict';
// Arma el sitio estático para GitHub Pages en _site/:
//   /        → Piano Arrayán (public/piano)
//   /notas/  → versión de prueba de la plataforma de notas, que corre completa en el navegador
//              (la misma API de src/api.js sobre SQLite en WebAssembly; datos solo en el dispositivo).
// Uso: node scripts/build-pages.js
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const src = path.join(root, 'src');
const browser = path.join(src, 'browser');
const out = path.join(root, '_site');
const notas = path.join(out, 'notas');

// Reemplazos de los módulos de Node para el navegador
const shims = {
  'node:sqlite': path.join(browser, 'sqlite.js'),
  'node:fs': path.join(browser, 'fs.js'),
  'node:path': path.join(browser, 'path.js'),
};

async function main() {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(notas, { recursive: true });

  // Piano en la raíz (mantiene la dirección que ya existe)
  fs.cpSync(path.join(root, 'public', 'piano'), out, { recursive: true });

  // Plataforma de notas
  for (const entry of fs.readdirSync(path.join(root, 'public'))) {
    if (entry === 'piano') continue;
    fs.cpSync(path.join(root, 'public', entry), path.join(notas, entry), { recursive: true });
  }

  // SQLite en WebAssembly
  const sqlDist = path.dirname(require.resolve('sql.js'));
  fs.mkdirSync(path.join(notas, 'vendor'), { recursive: true });
  for (const f of ['sql-wasm.js', 'sql-wasm.wasm']) fs.copyFileSync(path.join(sqlDist, f), path.join(notas, 'vendor', f));

  // La API del servidor empaquetada para el navegador
  await esbuild.build({
    entryPoints: [path.join(browser, 'entry.js')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    minify: true,
    outfile: path.join(notas, 'demo.js'),
    logLevel: 'warning',
    plugins: [{
      name: 'arrayan-browser',
      setup(b) {
        b.onResolve({ filter: /^node:(sqlite|fs|path)$/ }, (a) => ({ path: shims[a.path] }));
        // src/auth.js usa node:crypto; en el navegador se usa src/browser/auth.js
        b.onResolve({ filter: /^\.\/auth$/ }, (a) => (path.dirname(a.importer) === src ? { path: path.join(browser, 'auth.js') } : undefined));
      },
    }],
  });

  // Carga el motor antes de la app
  const indexFile = path.join(notas, 'index.html');
  const html = fs.readFileSync(indexFile, 'utf8');
  const tag = '<script type="module" src="js/app.js"></script>';
  if (!html.includes(tag)) throw new Error('No se encontró el script principal en index.html');
  fs.writeFileSync(indexFile, html.replace(tag, `<script src="vendor/sql-wasm.js"></script>\n  <script src="demo.js"></script>\n  ${tag}`));

  // El service worker también guarda el motor para funcionar sin conexión
  const swFile = path.join(notas, 'sw.js');
  fs.writeFileSync(swFile, fs.readFileSync(swFile, 'utf8').replace("const SHELL = [", "const SHELL = [\n  './demo.js', './vendor/sql-wasm.js', './vendor/sql-wasm.wasm',"));

  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  console.log('Sitio listo en _site/ (piano en /, notas en /notas/)');
}

main().catch((err) => { console.error(err); process.exit(1); });
