'use strict';
/* Piano Arrayán — profesor de piano de bolsillo (3 a 20 años).
   Sin dependencias: Web Audio (sonido y micrófono), Web MIDI y localStorage. */
(() => {
  // ───────────────────────── Utilidades ─────────────────────────
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dayOfYear = () => { const d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };
  const VIEW = $('#view');
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    ear: '<svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 1 1 12 0c0 4-4 5-4 9a3 3 0 0 1-6 0"/><path d="M10 9a2 2 0 1 1 4 0"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    drum: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8M3 3l7 5M21 3l-7 5"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/></svg>',
    metro: '<svg viewBox="0 0 24 24"><path d="M9 3h6l4 18H5z"/><path d="M12 16l5-9"/></svg>',
    tune: '<svg viewBox="0 0 24 24"><path d="M4 18a8 8 0 0 1 16 0"/><path d="M12 18l4-6"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 5v16"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    keys: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 5v14M12 5v14M17 5v14"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    hint: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 3-6.2L4 8M4 3v5h5"/></svg>',
  };

  // ───────────────────────── Datos guardados ─────────────────────────
  const KEY = 'pianoArrayan.v1';
  const defaults = () => ({ profiles: [], cur: null, welcomed: false, settings: { names: 'sol', colors: true, octaveFree: true, sens: 0.55, latency: 0.07, volume: 0.8, input: 'mic' } });
  let S = defaults();
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.profiles)) S = { ...defaults(), ...d, settings: { ...defaults().settings, ...(d.settings || {}) } }; } catch { /* sin almacenamiento */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* sin almacenamiento */ } };
  const newProfile = (name, age, color) => ({ id: 'p' + Date.now().toString(36) + rnd(1e4), name, age, color, xp: 0, minutes: {}, done: {}, best: {}, ear: {}, read: {}, rhythm: {}, created: today() });
  const guest = newProfile('Invitado', 8, '#6b5b95');
  guest.id = 'guest';
  const P = () => S.profiles.find((p) => p.id === S.cur) || guest;
  const stageOf = (age) => (age <= 5 ? 0 : age <= 8 ? 1 : age <= 12 ? 2 : age <= 16 ? 3 : 4);
  const GOAL_MIN = [10, 15, 25, 40, 60];
  const COLORS = ['#b5642f', '#2a5bd7', '#1d8048', '#8e44ad', '#d35400', '#16808a', '#b03a6f', '#5b6b2f'];

  // Minutos de práctica: cuenta mientras hay actividad musical reciente
  const Practice = {
    last: 0,
    touch() { this.last = Date.now(); },
    init() {
      setInterval(() => {
        if (document.hidden || Date.now() - this.last > 20000) return;
        const p = P(); const d = today();
        p.minutes[d] = (p.minutes[d] || 0) + 5 / 60;
        save();
      }, 5000);
    },
  };
  const minutesToday = (p = P()) => Math.round(p.minutes[today()] || 0);
  function streak(p = P()) {
    let n = 0; const d = new Date();
    if (!(p.minutes[today()] >= 1)) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if ((p.minutes[k] || 0) >= 1) { n++; d.setDate(d.getDate() - 1); } else break;
    }
    return n;
  }
  const levelOf = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;

  // ───────────────────────── Teoría musical ─────────────────────────
  const SOL = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const SOLB = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  const EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const ENB = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const LET_SOL = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const LET_EN = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const NAT = [0, 2, 4, 5, 7, 9, 11];
  const ACC = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };
  const pc = (m) => ((m % 12) + 12) % 12;
  const isBlack = (m) => [1, 3, 6, 8, 10].includes(pc(m));
  const octOf = (m) => Math.floor(m / 12) - 1;
  const nm = (m, flat = false) => (S.settings.names === 'en' ? (flat ? ENB : EN) : (flat ? SOLB : SOL))[pc(m)];
  const nmo = (m, flat) => nm(m, flat) + octOf(m);
  const letterName = (l, a) => (S.settings.names === 'en' ? LET_EN : LET_SOL)[l] + ACC[a];
  // Tónicas tal como se escriben (letra + alteración)
  const TONIC = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
  const tonicName = (t) => letterName(TONIC[t][0], TONIC[t][1]);
  const keyFlat = (t) => [1, 3, 5, 8, 10].includes(t);
  const LETTER_PC = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const PC_COLORS = ['#e5383b', '#f77f00', '#e9b500', '#2bb24c', '#1fa2d6', '#3a56d4', '#9b4dca'];
  const pcColor = (m) => PC_COLORS[LETTER_PC[pc(m)]];
  const tint = (hex, a) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((x) => Math.round(x + (255 - x) * a)); return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join(''); };
  const spellDefault = (m, flat) => { const p = pc(m); if (!isBlack(m)) return { m, l: NAT.indexOf(p), a: 0 }; return flat ? { m, l: NAT.indexOf(p + 1), a: -1 } : { m, l: NAT.indexOf(p - 1), a: 1 }; };
  // Deletrea una escala de 7 notas (una letra por grado)
  function spellSeq(t, iv, steps, base = 60) {
    const [tl, ta] = TONIC[t];
    return iv.map((x, i) => {
      const m = base + t + x; const l = (tl + steps[i]) % 7;
      let a = pc(m) - NAT[l]; if (a > 6) a -= 12; if (a < -6) a += 12;
      return { m, l, a: Math.abs(a) <= 2 ? a : ta };
    });
  }
  const SCALES = {
    mayor: { n: 'Mayor', iv: [0, 2, 4, 5, 7, 9, 11], f: 'T – T – S – T – T – T – S' },
    menor: { n: 'Menor natural', iv: [0, 2, 3, 5, 7, 8, 10], f: 'T – S – T – T – S – T – T' },
    armonica: { n: 'Menor armónica', iv: [0, 2, 3, 5, 7, 8, 11], f: 'T – S – T – T – S – T½ – S' },
    melodica: { n: 'Menor melódica', iv: [0, 2, 3, 5, 7, 9, 11], f: 'T – S – T – T – T – T – S (al subir)' },
    pentaM: { n: 'Pentatónica mayor', iv: [0, 2, 4, 7, 9], f: 'Mayor sin 4.º ni 7.º grado' },
    pentam: { n: 'Pentatónica menor', iv: [0, 3, 5, 7, 10], f: 'Menor sin 2.º ni 6.º grado' },
    blues: { n: 'Blues', iv: [0, 3, 5, 6, 7, 10], f: 'Pentatónica menor + ♭5 (blue note)' },
    dorico: { n: 'Dórico', iv: [0, 2, 3, 5, 7, 9, 10], f: 'Menor con 6.ª mayor' },
    frigio: { n: 'Frigio', iv: [0, 1, 3, 5, 7, 8, 10], f: 'Menor con 2.ª menor' },
    lidio: { n: 'Lidio', iv: [0, 2, 4, 6, 7, 9, 11], f: 'Mayor con 4.ª aumentada' },
    mixolidio: { n: 'Mixolidio', iv: [0, 2, 4, 5, 7, 9, 10], f: 'Mayor con 7.ª menor' },
    locrio: { n: 'Locrio', iv: [0, 1, 3, 5, 6, 8, 10], f: 'Menor con 2.ª y 5.ª disminuidas' },
    cromatica: { n: 'Cromática', iv: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], f: 'Todos los semitonos' },
  };
  const CHORDS = {
    M: { n: 'Mayor', iv: [0, 4, 7], st: [0, 2, 4], s: '' },
    m: { n: 'Menor', iv: [0, 3, 7], st: [0, 2, 4], s: 'm' },
    dim: { n: 'Disminuido', iv: [0, 3, 6], st: [0, 2, 4], s: '°' },
    aug: { n: 'Aumentado', iv: [0, 4, 8], st: [0, 2, 4], s: '+' },
    sus2: { n: 'Sus2', iv: [0, 2, 7], st: [0, 1, 4], s: 'sus2' },
    sus4: { n: 'Sus4', iv: [0, 5, 7], st: [0, 3, 4], s: 'sus4' },
    7: { n: 'Séptima de dominante', iv: [0, 4, 7, 10], st: [0, 2, 4, 6], s: '7' },
    maj7: { n: 'Séptima mayor', iv: [0, 4, 7, 11], st: [0, 2, 4, 6], s: 'maj7' },
    m7: { n: 'Menor séptima', iv: [0, 3, 7, 10], st: [0, 2, 4, 6], s: 'm7' },
    m7b5: { n: 'Semidisminuido', iv: [0, 3, 6, 10], st: [0, 2, 4, 6], s: 'm7♭5' },
    dim7: { n: 'Disminuido 7.ª', iv: [0, 3, 6, 9], st: [0, 2, 4, 6], s: '°7' },
  };
  const PROGS = {
    clasica: { n: 'I – IV – V – I (cadencia perfecta)', c: [[0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']] },
    pop: { n: 'I – V – vi – IV (pop)', c: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']] },
    menor: { n: 'i – iv – V – i (menor)', c: [[0, 'm'], [5, 'm'], [7, 'M'], [0, 'm']] },
    jazz: { n: 'ii – V – I (jazz)', c: [[2, 'm7'], [7, '7'], [0, 'maj7'], [0, 'maj7']] },
    canon: { n: 'Canon: I–V–vi–iii–IV–I–IV–V', c: [[0, 'M'], [7, 'M'], [9, 'm'], [4, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [7, 'M']] },
    blues: { n: 'Blues de 12 compases', c: [[0, '7'], [0, '7'], [0, '7'], [0, '7'], [5, '7'], [5, '7'], [0, '7'], [0, '7'], [7, '7'], [5, '7'], [0, '7'], [7, '7']] },
  };
  // Digitación estándar de escalas mayores (una octava, subiendo)
  const FING = {
    0: ['12312345', '54321321'], 7: ['12312345', '54321321'], 2: ['12312345', '54321321'], 9: ['12312345', '54321321'],
    4: ['12312345', '54321321'], 11: ['12312345', '43214321'], 6: ['23412312', '43213214'], 1: ['23123412', '32143213'],
    8: ['34123123', '32143213'], 3: ['31234123', '32143213'], 10: ['41231234', '32143213'], 5: ['12341234', '54321321'],
  };
  const DEG = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const INTERVALS = [
    { s: 1, n: '2.ª menor' }, { s: 2, n: '2.ª mayor' }, { s: 3, n: '3.ª menor' }, { s: 4, n: '3.ª mayor' }, { s: 5, n: '4.ª justa' }, { s: 6, n: 'Tritono' },
    { s: 7, n: '5.ª justa' }, { s: 8, n: '6.ª menor' }, { s: 9, n: '6.ª mayor' }, { s: 10, n: '7.ª menor' }, { s: 11, n: '7.ª mayor' }, { s: 12, n: '8.ª justa' },
  ];
  const tempoName = (b) => (b < 50 ? 'Largo' : b < 66 ? 'Adagio' : b < 80 ? 'Andante' : b < 100 ? 'Moderato' : b < 140 ? 'Allegro' : b < 170 ? 'Vivace' : 'Presto');

  // ───────────────────────── Canciones (dominio público) ─────────────────────────
  const SONGS = [
    { id: 'dorremi', n: 'Do–Re–Mi en 5 dedos', by: 'Ejercicio', lvl: 1, age: '3+', bpm: 72, meter: 4, key: 0,
      tip: 'Mano derecha en posición de Do: pulgar (1) en Do, un dedo por tecla. Canta el nombre de cada nota mientras tocas.',
      s: 'C4 D4 E4-2 | E4 D4 C4-2 | C4 D4 E4 F4 | G4-4 | G4 F4 E4 D4 | C4-4' },
    { id: 'estrellita', n: 'Estrellita, ¿dónde estás?', by: 'Tradicional', lvl: 1, age: '4+', bpm: 84, meter: 4, key: 0,
      tip: 'Dedos: Do=1, Sol=5, La=5 estirando… o mueve la mano. Las notas repetidas se tocan con el mismo dedo, soltando la tecla entre una y otra.',
      s: 'C4 C4 G4 G4 | A4 A4 G4-2 | F4 F4 E4 E4 | D4 D4 C4-2 | G4 G4 F4 F4 | E4 E4 D4-2 | G4 G4 F4 F4 | E4 E4 D4-2 | C4 C4 G4 G4 | A4 A4 G4-2 | F4 F4 E4 E4 | D4 D4 C4-2' },
    { id: 'mary', n: 'Mary tenía un corderito', by: 'Tradicional', lvl: 1, age: '5+', bpm: 92, meter: 4, key: 0,
      tip: 'Solo usa Do, Re, Mi y Sol: dedos 1, 2, 3 y 5 de la mano derecha.',
      s: 'E4-1.5 D4-.5 C4 D4 | E4 E4 E4-2 | D4 D4 D4-2 | E4 G4 G4-2 | E4-1.5 D4-.5 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4-4' },
    { id: 'escala', n: 'Escala de Do mayor', by: 'Técnica', lvl: 2, age: '6+', bpm: 72, meter: 4, key: 0,
      tip: 'Digitación MD: 1-2-3, pasa el pulgar por debajo a Fa, 1-2-3-4-5. Al bajar, el dedo 3 cruza sobre el pulgar.',
      s: 'C4 D4 E4 F4 | G4 A4 B4 C5 | C5 B4 A4 G4 | F4 E4 D4 C4 | C4-4' },
    { id: 'martinillo', n: 'Martinillo (Frère Jacques)', by: 'Tradicional francesa', lvl: 2, age: '6+', bpm: 96, meter: 4, key: 0,
      tip: 'Las corcheas (Sol-La-Sol-Fa) se tocan el doble de rápido: di «ti-ti ti-ti».',
      s: 'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4-2 | E4 F4 G4-2 | G4-.5 A4-.5 G4-.5 F4-.5 E4 C4 | G4-.5 A4-.5 G4-.5 F4-.5 E4 C4 | C4 G3 C4-2 | C4 G3 C4-2' },
    { id: 'himno', n: 'Himno a la alegría', by: 'L. v. Beethoven', lvl: 2, age: '6+', bpm: 100, meter: 4, key: 0,
      tip: 'Posición de Do. Fíjate en la nota con puntillo al final de cada frase: dura una negra y media.',
      s: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4-1.5 D4-.5 D4-2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4-1.5 C4-.5 C4-2' },
    { id: 'santos', n: 'Cuando los santos (Saints)', by: 'Espiritual tradicional', lvl: 3, age: '8+', bpm: 108, meter: 4, pickup: 0, key: 0,
      tip: 'Siente el silencio inicial de cada frase: cuenta «1» y entra en el «2».',
      s: 'R-1 C4 E4 F4 | G4-4 | R-1 C4 E4 F4 | G4-4 | R-1 C4 E4 F4 | G4-2 E4-2 | C4-2 E4-2 | D4-4 | R-1 E4 E4 D4 | C4-3 C4 | E4-2 G4-2 | G4 F4-3 | R-1 E4 F4 G4 | E4-2 C4-2 | D4-2 C4-2 | C4-4' },
    { id: 'cumple', n: 'Cumpleaños feliz', by: 'Tradicional', lvl: 3, age: '7+', bpm: 96, meter: 3, pickup: 1, key: 0,
      tip: 'Compás de 3/4: cuenta «1-2-3». Empieza en anacrusa (antes del primer tiempo fuerte).',
      s: 'G4-.75 G4-.25 | A4 G4 C5 | B4-2 G4-.75 G4-.25 | A4 G4 D5 | C5-2 G4-.75 G4-.25 | G5 E5 C5 | B4 A4 F5-.75 F5-.25 | E5 C5 D5 | C5-3' },
    { id: 'cascabel', n: 'Cascabel (Jingle Bells)', by: 'J. Pierpont', lvl: 3, age: '7+', bpm: 112, meter: 4, key: 0,
      tip: 'Muchas notas repetidas: deja que la tecla suba entre cada Mi para que suene de nuevo.',
      s: 'E4 E4 E4-2 | E4 E4 E4-2 | E4 G4 C4-1.5 D4-.5 | E4-4 | F4 F4 F4-1.5 F4-.5 | F4 E4 E4 E4-.5 E4-.5 | E4 D4 D4 E4 | D4-2 G4-2 | E4 E4 E4-2 | E4 E4 E4-2 | E4 G4 C4-1.5 D4-.5 | E4-4 | F4 F4 F4-1.5 F4-.5 | F4 E4 E4 E4-.5 E4-.5 | G4 G4 F4 D4 | C4-4' },
    { id: 'minueto', n: 'Minueto en Sol', by: 'C. Petzold (Cuaderno de A. M. Bach)', lvl: 4, age: '10+', bpm: 104, meter: 3, key: 7,
      tip: 'Fa sostenido en la armadura. Toca las corcheas ligadas (legato) y la primera negra de cada compás un poco más marcada.',
      s: 'D5 G4-.5 A4-.5 B4-.5 C5-.5 | D5 G4 G4 | E5 C5-.5 D5-.5 E5-.5 F#5-.5 | G5 G4 G4 | C5 D5-.5 C5-.5 B4-.5 A4-.5 | B4 C5-.5 B4-.5 A4-.5 G4-.5 | F#4 G4-.5 A4-.5 B4-.5 G4-.5 | A4-3' },
    { id: 'elisa', n: 'Para Elisa (inicio)', by: 'L. v. Beethoven', lvl: 5, age: '12+', bpm: 88, meter: 3, pickup: 1, key: 9,
      tip: 'Mi–Re♯ se alternan con dedos 4-3 (o 5-4). Mantén la muñeca suelta y el sonido suave (pianissimo).',
      s: 'E5-.5 D#5-.5 | E5-.5 D#5-.5 E5-.5 B4-.5 D5-.5 C5-.5 | A4 R-.5 C4-.5 E4-.5 A4-.5 | B4 R-.5 E4-.5 G#4-.5 B4-.5 | C5 R-.5 E4-.5 E5-.5 D#5-.5 | E5-.5 D#5-.5 E5-.5 B4-.5 D5-.5 C5-.5 | A4 R-.5 C4-.5 E4-.5 A4-.5 | B4 R-.5 E4-.5 C5-.5 B4-.5 | A4-2' },
    // Canciones infantiles de Chile y Latinoamérica (tradicionales). Las de sol-mi-la son arreglos pedagógicos Kodály.
    { id: 'solsolecito', cat: 'primeros', n: 'Sol, solecito', by: 'Ronda tradicional chilena · arreglo sol-mi-la', lvl: 1, age: '3+', bpm: 80, meter: 2, key: 0,
      tip: 'Solo tres notas: Sol (dedo 5), Mi (dedo 3) y La (estira el 5). Primero cántala con las manos en las rodillas, luego tócala.',
      s: 'G4 E4 | G4-.5 G4-.5 E4 | G4-.5 G4-.5 A4-.5 A4-.5 | G4-.5 G4-.5 E4 | G4 E4 | G4-.5 G4-.5 A4 | G4-2 | G4-.5 G4-.5 A4-.5 A4-.5 | G4-.5 E4-.5 C4',
      ly: 'Sol so le ci to ca lién ta me_un po qui to por hoy por ma ña na por to da la se ma na' },
    { id: 'quellueva', cat: 'primeros', n: 'Que llueva, que llueva', by: 'Ronda tradicional · arreglo sol-mi-la', lvl: 1, age: '3+', bpm: 84, meter: 2, key: 0,
      tip: 'Canción de juego de patio. Sol-Sol-Mi es la «llamada» de los niños: canta «que llue-va» antes de tocar.',
      s: 'G4-.5 G4-.5 E4 | G4-.5 G4-.5 E4 | G4-.5 G4-.5 A4-.5 A4-.5 | G4-.5 G4-.5 E4 | G4-.5 G4-.5 A4-.5 A4-.5 | G4-.5 G4-.5 E4 | G4-.5 G4-.5 A4-.5 A4-.5 | G4-.5 G4-.5 E4 | A4 G4 | A4 G4 | G4-.5 G4-.5 A4-.5 G4-.5 | E4 C4',
      ly: 'que llue va que llue va la vie ja_es tá_en la cue va los pa ja ri tos can tan las nu bes se le van tan que sí que no que cai ga_un cha pa rrón' },
    { id: 'pollitos', cat: 'infantil', n: 'Los pollitos dicen', by: 'Tradicional (Chile y Latinoamérica)', lvl: 1, age: '3+', bpm: 92, meter: 4, key: 0,
      tip: 'Posición de Do con la mano derecha: sube Do-Re-Mi-Fa-Sol y luego baja paso a paso. Las notas repetidas se tocan con el mismo dedo.',
      s: 'C4 D4 E4 F4 | G4-2 G4-2 | A4 A4 A4 A4 | G4-4 | F4 F4 F4 F4 | E4-2 E4-2 | D4 D4 D4 D4 | C4-4',
      ly: 'Los po lli tos di cen pí o pí o pí_o cuan do tie nen ham bre cuan do tie nen frí_o' },
    { id: 'witsi', cat: 'infantil', n: 'Witsi witsi araña', by: 'Tradicional', lvl: 2, age: '5+', bpm: 100, meter: 3, pickup: 0.5, key: 0,
      tip: 'Compás de 3: «UN-dos-tres». Empieza con Sol grave antes del primer tiempo (anacrusa). Mueve los dedos como una arañita.',
      s: 'G3-.5 | C4 C4-.5 C4 D4-.5 | E4-1.5 E4 E4-.5 | D4 C4-.5 D4 E4-.5 | C4-2.5 E4-.5 | E4 F4-.5 G4-1.5 | G4 F4-.5 E4 F4-.5 | G4 E4-2 | R-2.5 C4-.5 | C4 D4-.5 E4-1.5 | E4 D4-.5 C4 D4-.5 | E4 C4-2 | R-2 G3-.5 G3-.5 | C4 C4-.5 C4 D4-.5 | E4-1.5 E4 E4-.5 | D4 C4-.5 D4 E4-.5 | C4-3' },
    { id: 'nochepaz', cat: 'infantil', n: 'Noche de paz', by: 'F. X. Gruber · cantada en cada Navidad chilena', lvl: 3, age: '7+', bpm: 76, meter: 3, key: 0,
      tip: 'Vals lento en 3/4. Mantén un sonido suave (piano) y deja que cada frase respire al final.',
      s: 'G4-1.5 A4-.5 G4 | E4-3 | G4-1.5 A4-.5 G4 | E4-3 | D5-2 D5 | B4-3 | C5-2 C5 | G4-3 | A4-2 A4 | C5-1.5 B4-.5 A4 | G4-1.5 A4-.5 G4 | E4-3 | A4-2 A4 | C5-1.5 B4-.5 A4 | G4-1.5 A4-.5 G4 | E4-3 | D5-2 D5 | F5-1.5 D5-.5 B4 | C5-3 | E5-3 | C5-1.5 G4-.5 E4 | G4-1.5 F4-.5 D4 | C4-3' },
  ];
  const SONG_CAT = { dorremi: 'primeros', escala: 'primeros', estrellita: 'infantil', mary: 'infantil', martinillo: 'infantil', cumple: 'infantil', cascabel: 'infantil', santos: 'infantil', himno: 'clasica', minueto: 'clasica', elisa: 'clasica' };
  SONGS.forEach((x) => { x.cat = x.cat || SONG_CAT[x.id] || 'infantil'; });
  const CATS = [['primeros', 'Primeros sonidos (Montessori y Kodály)', 'Pocas notas, para cantar y tocar desde los 3 años.'], ['infantil', 'Canciones infantiles de Chile y Latinoamérica', 'Las rondas y canciones que se cantan en casa y en el jardín.'], ['clasica', 'Clásicos para el piano', 'Repertorio formativo para avanzar.'], ['mia', 'Mis canciones', 'Las que agregaste tú, escritas o tocadas.']];
  const allSongs = () => SONGS.concat(S.custom || []);
  const findSong = (id) => allSongs().find((x) => x.id === id);
  function parseSong(str) {
    const out = []; let t = 0;
    for (const tok of str.split(/\s+/)) {
      if (!tok || tok === '|') continue;
      const [nameRaw, durRaw] = tok.split('-');
      const d = durRaw ? parseFloat(durRaw) : 1;
      if (nameRaw !== 'R') {
        const mm = /^([A-G])(#|b)?(\d)$/.exec(nameRaw);
        if (mm) {
          const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[mm[1]] + (mm[2] === '#' ? 1 : mm[2] === 'b' ? -1 : 0);
          out.push({ m: base + (Number(mm[3]) + 1) * 12, t, d });
        }
      }
      t += d;
    }
    return out;
  }

  // ───────────────────────── Ruta pedagógica por edades ─────────────────────────
  const STAGES = [
    { n: 'Semillas musicales', ages: '3 a 5 años', color: '#d9480f', min: 10,
      d: 'Aprender por imitación y juego (Suzuki, Orff, Dalcroze): escuchar, cantar, moverse y explorar el teclado antes de leer.',
      goals: ['Distinguir agudo y grave', 'Reconocer grupos de 2 y 3 teclas negras', 'Conocer los números de los dedos', 'Encontrar Do en todo el teclado', 'Llevar el pulso con palmas'],
      lessons: [
        { id: 'm1', t: 'Campanas: parejas de sonidos', d: 'Material Montessori: cada campana tiene una gemela que suena igual. Encontrarlas educa el oído antes de nombrar las notas.', how: ['Toca una campana café y escúchala.', 'Busca entre las blancas la que suena igual.', 'Si no es, escucha las dos otra vez: el oído descubre el error.'], adult: 'No diga «incorrecto»: pregunte «¿suenan igual?». El niño se corrige solo.', act: { r: 'campanas', p: { mode: 'parejas', level: 1 } } },
        { id: 'm2', t: 'Campanas: de grave a agudo', d: 'Ordenar los sonidos como una escalera, del más grave al más agudo. Es la base de la escala.', how: ['Escucha todas las campanas.', 'Cambia de lugar las que estén desordenadas.', 'Comprueba: los puntos verdes ya están en su sitio.'], adult: 'Empiece con 3 campanas; suba a 5 cuando lo logre con calma.', act: { r: 'campanas', p: { mode: 'ordenar', level: 1 } } },
        { id: 'm3', t: 'Lección en tres tiempos', d: 'Método Montessori para aprender nombres: 1) «Esto es Do», 2) «Muéstrame Do», 3) «¿Cómo se llama?».', how: ['Escucha cada campana con su nombre.', 'Muestra la que te piden.', 'Di su nombre al escucharla.'], adult: 'Si se equivoca, vuelva al tiempo anterior sin corregir: así se conserva la confianza.', act: { r: 'campanas', p: { mode: 'tres', level: 1 } } },
        { id: 'm4', t: 'Sol, solecito', d: 'Ronda chilena con solo Sol, Mi y La: las primeras notas que se cantan en Kodály.', how: ['Cántala con las manos en las rodillas.', 'Tócala en modo Aprender: la app te muestra la letra.'], adult: 'Cante con el niño mientras toca; la letra aparece en pantalla.', act: { r: 'juego', p: { song: 'solsolecito', mode: 'espera' } } },
        { id: 'm5', t: 'Los pollitos dicen', d: 'La canción infantil más cantada de Chile: sube Do-Re-Mi-Fa-Sol y baja paso a paso.', how: ['Escúchala y cántala.', 'Pon la mano en posición de Do.', 'Tócala con la app escuchando.'], adult: 'Celebre cada frase lograda; no hace falta tocarla entera el primer día.', act: { r: 'juego', p: { song: 'pollitos', mode: 'espera' } } },
        { id: 's1', t: 'Agudo y grave', d: 'Hacia la derecha el piano «sube» (agudo, como un pajarito); hacia la izquierda «baja» (grave, como un oso). Primero se escucha y se mueve el cuerpo; luego se toca.', how: ['El adulto toca una nota aguda o grave; el niño se estira (agudo) o se agacha (grave).', 'El niño toca un «oso» y un «pajarito» en su piano.', 'Juega «¿Agudo o grave?» en la app.'], adult: 'Sesiones de 5 a 10 minutos. Detente cuando aún está divertido: así querrá volver.', act: { r: 'oido', p: { mode: 'altura' } } },
        { id: 's2', t: 'Familias de teclas negras', d: 'Las teclas negras vienen en grupos de dos y de tres. Son el mapa del piano: con ellas encontramos cualquier nota.', how: ['Toca todos los grupos de 2 negras con los dedos 2 y 3, de abajo hacia arriba.', 'Haz lo mismo con los grupos de 3 (dedos 2-3-4).', 'Toca con el puño cerrado los grupos de 3 (¡sin miedo!).'], adult: 'Celebra cada descubrimiento. A esta edad el error no existe: es exploración.', act: { r: 'teclado', p: { mode: 'find', pcs: [1, 3, 6, 8, 10] } } },
        { id: 's3', t: 'Mis dedos tienen número', d: 'Pulgar = 1, índice = 2, medio = 3, anular = 4, meñique = 5, en las dos manos. Así se leen las digitaciones.', how: ['Juego «manos mágicas»: el adulto dice un número y el niño mueve ese dedo.', 'Dibuja tus manos en papel y escribe los números.', 'Toca en una tecla cada dedo, del 1 al 5, con cada mano.'], adult: 'Revisa que la mano esté redonda, como sosteniendo una pelota pequeña o una burbuja.', act: { r: 'teclado', p: { mode: 'free' } } },
        { id: 's4', t: 'Encontrar Do', d: 'Do vive justo a la izquierda del grupo de dos teclas negras. El Do del medio (Do central, con punto rojo) es nuestra casa.', how: ['Busca todos los Do del piano, de grave a agudo.', 'Toca el Do central con el dedo 1 de la mano derecha y luego de la izquierda.', 'Canta «Do» cada vez que lo tocas.'], adult: 'Coloca una calcomanía en el Do central del piano real.', act: { r: 'teclado', p: { mode: 'find', pcs: [0] } } },
        { id: 's5', t: 'Ta y ti-ti', d: 'Método Kodály: el pulso se dice «ta» (negra) y dos sonidos rápidos «ti-ti» (corcheas). Primero con palmas, luego en el piano.', how: ['Camina por la sala diciendo «ta, ta, ta, ta».', 'Aplaude los ritmos de la app y repítelos.', 'Toca el ritmo en una tecla.'], adult: 'Di las sílabas en voz alta junto al niño.', act: { r: 'ritmo', p: { level: 1 } } },
        { id: 's6', t: 'Mi primera canción', d: 'Tres a cinco notas con la mano derecha en posición de Do: Do (1), Re (2), Mi (3), Fa (4), Sol (5).', how: ['Escucha la canción primero.', 'Pon el celular en el atril, toca en tu piano y deja que la app escuche.', 'En modo «Aprender» la app espera cada nota: sin apuro.'], adult: 'Tocad juntos: el adulto canta los nombres de las notas.', act: { r: 'juego', p: { song: 'dorremi', mode: 'espera' } } },
        { id: 's7', t: 'Estrellita en el piano', d: 'La primera canción completa. Tiene saltos (Do a Sol) y notas repetidas.', how: ['Aprende la primera frase (hasta el Sol largo).', 'Luego la segunda (Fa Fa Mi Mi Re Re Do).', 'Une las frases con la app escuchando.'], adult: 'Dos estrellas ya es un gran logro. Felicita el esfuerzo, no solo el resultado.', act: { r: 'juego', p: { song: 'estrellita', mode: 'espera' } } },
      ] },
    { n: 'Primeros pasos', ages: '6 a 8 años', color: '#c2255c', min: 15,
      d: 'Postura, posición de Do con ambas manos y comienzo de la lectura en clave de Sol y de Fa (enfoque tipo Faber, Alfred, Bastien).',
      goals: ['Postura correcta y mano redonda', 'Posición de Do con las dos manos', 'Leer Do central a Sol en ambas claves', 'Negra, blanca y redonda', 'Tocar 3 canciones completas'],
      lessons: [
        { id: 'p1', t: 'Postura y mano redonda', d: 'Sentado al borde del banco, espalda recta, codos a la altura de las teclas, pies apoyados (usa un cajón si no llegan). Dedos curvos, tocando con la yema; muñeca ni caída ni levantada.', how: ['Deja caer los brazos sueltos y luego llévalos al teclado.', 'Toca Do-Re-Mi-Fa-Sol revisando que no se «quiebre» la primera falange.', 'Repite con la mano izquierda (5 en Do bajo).'], adult: 'Una foto de perfil ayuda a que el niño vea su postura.', act: { r: 'teclado', p: { mode: 'find', pcs: [0, 2, 4, 5, 7] } } },
        { id: 'p2', t: 'Posición de Do', d: 'Mano derecha: dedo 1 en Do central. Mano izquierda: dedo 5 en el Do de abajo. Cada dedo cuida una tecla.', how: ['Toca 1-2-3-4-5 y vuelve con cada mano.', 'Toca «Do-Re-Mi en 5 dedos».', 'Prueba con mano izquierda la misma canción una octava más abajo.'], adult: 'Pídele que diga el nombre de la nota en voz alta.', act: { r: 'juego', p: { song: 'dorremi', mode: 'espera' } } },
        { id: 'p3', t: 'Pentagrama y clave de Sol', d: 'El pentagrama tiene 5 líneas y 4 espacios. La clave de Sol enrolla la segunda línea: ahí vive Sol. El Do central está en una línea adicional abajo.', how: ['Nombra líneas (Mi-Sol-Si-Re-Fa) y espacios (Fa-La-Do-Mi).', 'Juega lectura nivel 1 en clave de Sol.', 'Toca en tu piano cada nota que aparezca.'], adult: 'Cinco minutos de lectura diaria valen más que media hora el fin de semana.', act: { r: 'lectura', p: { clef: 'sol', level: 1 } } },
        { id: 'p4', t: 'Clave de Fa', d: 'La clave de Fa marca la cuarta línea con sus dos puntos: ahí vive Fa. La usa la mano izquierda.', how: ['Nombra líneas (Sol-Si-Re-Fa-La) y espacios (La-Do-Mi-Sol).', 'Juega lectura nivel 1 en clave de Fa.'], adult: 'Alterna clave de Sol y de Fa en días distintos.', act: { r: 'lectura', p: { clef: 'fa', level: 1 } } },
        { id: 'p5', t: 'Negra, blanca y redonda', d: 'Negra = 1 tiempo («ta»), blanca = 2 («ta-a»), redonda = 4 («ta-a-a-a»). El silencio de negra se dice «sh».', how: ['Aplaude y di las sílabas.', 'Juega ritmo nivel 2.', 'Toca el ritmo en tu piano con la app escuchando.'], adult: 'Marca el pulso con el pie mientras el niño aplaude.', act: { r: 'ritmo', p: { level: 2 } } },
        { id: 'p6', t: 'Mary tenía un corderito', d: 'Canción en posición de Do con notas repetidas y un salto a Sol.', how: ['Escucha y canta.', 'Toca en modo Aprender hasta lograr 2 estrellas.', 'Luego intenta el modo Desafío (a tempo).'], adult: 'Si se frustra, baja el tempo: la precisión va antes que la velocidad.', act: { r: 'juego', p: { song: 'mary', mode: 'espera' } } },
        { id: 'p7', t: 'Himno a la alegría', d: 'Beethoven en cinco dedos. Aparecen la negra con puntillo y la corchea.', how: ['Aprende por frases de 2 compases.', 'Cuenta «1 - 2 - 3 y 4» en la nota con puntillo.', 'Toca con la app escuchando.'], adult: 'Pídele que te dé un «concierto» al final de la semana.', act: { r: 'juego', p: { song: 'himno', mode: 'espera' } } },
        { id: 'p9', t: 'Witsi witsi araña', d: 'Canción en compás de 3 que empieza con una anacrusa (Sol grave antes del primer tiempo).', how: ['Cuenta «UN-dos-tres» con palmas.', 'Tócala en modo Aprender con la letra.', 'Luego intenta el Desafío al 80%.'], adult: 'Haga los gestos de la araña con el niño antes de tocar.', act: { r: 'juego', p: { song: 'witsi', mode: 'espera' } } },
        { id: 'p8', t: '¿Qué nota escuchas?', d: 'Entrenar el oído: reconocer Do, Re, Mi, Fa y Sol comparándolas con Do.', how: ['Escucha el Do de referencia y luego la nota misteriosa.', 'Cántala antes de responder.', 'Responde en el teclado.'], adult: 'Canten juntos: la voz es el primer instrumento.', act: { r: 'oido', p: { mode: 'nota', level: 1 } } },
      ] },
    { n: 'Exploradores', ages: '9 a 12 años', color: '#5f3dc4', min: 25,
      d: 'Escalas con paso del pulgar, tríadas, manos juntas y nuevas tonalidades. Se lee con fluidez y se cuida la calidad del sonido.',
      goals: ['Escalas mayores de 1 octava con digitación', 'Tríadas mayores y menores', 'Compases de 2/4, 3/4 y 4/4', 'Corcheas y silencios', 'Tocar en Do, Sol y Fa mayor'],
      lessons: [
        { id: 'e1', t: 'Escala de Do con paso del pulgar', d: 'Mano derecha: 1-2-3, el pulgar pasa por debajo hasta Fa, 1-2-3-4-5. Mano izquierda: 5-4-3-2-1, el 3 cruza por encima hasta La, 3-2-1.', how: ['Practica solo el paso del pulgar (Mi-Fa) 10 veces lento.', 'Toca la escala con metrónomo a 60.', 'Toca la escala con la app escuchando.'], adult: 'El codo no debe saltar al pasar el pulgar: la mano viaja horizontal.', act: { r: 'teclado', p: { mode: 'scale', t: 0, s: 'mayor', hand: 'R' } } },
        { id: 'e2', t: 'Tonos y semitonos', d: 'Semitono = tecla vecina. Tono = dos semitonos. Toda escala mayor sigue la fórmula T-T-S-T-T-T-S; por eso Sol mayor necesita Fa♯.', how: ['Construye Sol mayor en el teclado con la fórmula.', 'Compara con Do mayor: ¿qué nota cambia?', 'Toca la escala de Re mayor (2 sostenidos).'], adult: 'Pregunta «¿por qué?»: entender la regla vale más que memorizar.', act: { r: 'teclado', p: { mode: 'scale', t: 7, s: 'mayor', hand: 'R' } } },
        { id: 'e3', t: 'Tríadas mayores y menores', d: 'Una tríada se forma saltando una tecla blanca: 1-3-5. Mayor suena luminosa (3.ª mayor + 3.ª menor); menor suena melancólica (3.ª menor + 3.ª mayor).', how: ['Toca Do mayor (Do-Mi-Sol) y Do menor (Do-Mi♭-Sol).', 'Toca las tríadas sobre cada nota de la escala de Do.', 'Juega «Acordes» en Oído.'], adult: 'Inventen historias: ¿este acorde es feliz o triste?', act: { r: 'teclado', p: { mode: 'chord', t: 0, c: 'M' } } },
        { id: 'e4', t: 'Compás de 3/4', d: 'Tres tiempos por compás, el primero más fuerte: «UN-dos-tres». Es el compás del vals y del minueto.', how: ['Pon el metrónomo en 3/4 a 90 y cuenta.', 'Toca «Cumpleaños feliz» que empieza en anacrusa.'], adult: 'Bailen un vals: el cuerpo entiende el compás antes que la cabeza.', act: { r: 'juego', p: { song: 'cumple', mode: 'espera' } } },
        { id: 'e5', t: 'Transponer: Martinillo en Sol', d: 'Transponer es tocar la misma melodía empezando en otra nota. La forma se mantiene; cambian las teclas.', how: ['Toca Martinillo en Do.', 'Cámbialo a Sol mayor en la app (Tonalidad).', 'Prueba en Fa mayor: aparece Si♭.'], adult: 'Transponer desarrolla el oído y la comprensión del teclado.', act: { r: 'juego', p: { song: 'martinillo', mode: 'espera', tr: 7 } } },
        { id: 'e6', t: 'Corcheas y silencios', d: 'Las corcheas dividen el pulso en dos. Los silencios también se cuentan: la música respira.', how: ['Juega ritmo nivel 3.', 'Toca «Cuando los santos», que empieza con silencio.'], adult: 'Contad en voz alta «1 y 2 y 3 y 4 y».', act: { r: 'ritmo', p: { level: 3 } } },
        { id: 'e7', t: 'Líneas adicionales', d: 'Por encima y por debajo del pentagrama se agregan líneas cortas. Aprende las notas guía: Do central, Do agudo (2 líneas arriba) y Do grave.', how: ['Juega lectura nivel 3 en ambas claves.', 'Usa las notas guía para calcular las demás por saltos.'], adult: 'Lectura diaria de 5 minutos, siempre.', act: { r: 'lectura', p: { clef: 'ambas', level: 3 } } },
      ] },
    { n: 'Intérprete', ages: '13 a 16 años', color: '#1864ab', min: 40,
      d: 'Técnica sistemática (escalas, arpegios, Hanon y Czerny), armonía funcional y repertorio barroco y clásico con estilo.',
      goals: ['Las 12 escalas mayores y menores', 'Círculo de quintas y armaduras', 'Cadencias e inversiones', 'Repertorio: Bach, Clementi, Beethoven', 'Lectura a primera vista diaria'],
      lessons: [
        { id: 'i1', t: 'Círculo de quintas', d: 'Cada quinta hacia arriba suma un sostenido (Sol, Re, La, Mi, Si, Fa♯); cada quinta hacia abajo suma un bemol (Fa, Si♭, Mi♭, La♭, Re♭, Sol♭). Ordena la práctica de escalas.', how: ['Toca la escala del día siguiendo el círculo.', 'Aprende una tonalidad nueva por semana con su acorde de tónica.', 'Practica manos juntas a 2 octavas.'], adult: 'Una escala nueva por semana = las 24 en medio año.', act: { r: 'teclado', p: { mode: 'scale', t: 2, s: 'mayor', hand: 'R' } } },
        { id: 'i2', t: 'Tres escalas menores', d: 'Natural (eólica), armónica (7.º grado elevado: sensible) y melódica (6.º y 7.º elevados al subir). La relativa menor está una 3.ª menor por debajo de la mayor.', how: ['Toca La menor en sus tres formas.', 'Escucha la diferencia de color.', 'Encuentra la relativa menor de Sol mayor.'], adult: 'Pide que explique con sus palabras la diferencia.', act: { r: 'teclado', p: { mode: 'scale', t: 9, s: 'armonica', hand: 'R' } } },
        { id: 'i3', t: 'Cadencia I–IV–V–I', d: 'La base de la armonía tonal: tónica (reposo), subdominante (alejamiento), dominante (tensión) y regreso. Con inversiones las manos se mueven poco.', how: ['Toca la progresión en Do con la mano izquierda.', 'Cámbiala a todas las tonalidades.', 'Acompaña «Himno a la alegría» con estos acordes.'], adult: 'Saber acompañar canciones es una de las habilidades más útiles.', act: { r: 'teclado', p: { mode: 'prog', t: 0, prog: 'clasica' } } },
        { id: 'i4', t: 'Minueto en Sol (Petzold)', d: 'Barroco: articulación clara, negras algo separadas y corcheas ligadas. Fa♯ en la armadura.', how: ['Modo Aprender por frases de 2 compases.', 'Luego modo Desafío al 70% del tempo.', 'Sube 10% cada día que logres 3 estrellas.'], adult: 'Grábalo con el celular y escúchenlo juntos.', act: { r: 'juego', p: { song: 'minueto', mode: 'ritmo', tempo: 70 } } },
        { id: 'i5', t: 'Para Elisa', d: 'Romántico temprano: sonido suave, mano suelta en el trino Mi–Re♯ y pedal de resonancia en los arpegios.', how: ['Practica el motivo Mi–Re♯ con 4-3 (o 5-4) hasta que salga regular.', 'Modo Aprender completo.', 'Modo Desafío al 60%.'], adult: 'Pide calidad de sonido, no velocidad.', act: { r: 'juego', p: { song: 'elisa', mode: 'espera' } } },
        { id: 'i6', t: 'Intervalos de oído', d: 'Reconocer intervalos permite tocar de oído y entender la armonía. Asocia cada uno a una canción.', how: ['Juega Intervalos nivel 2.', 'Canta cada intervalo antes de responder.'], adult: 'Ejemplos: 4.ª justa = «Aquí viene la novia»; 5.ª justa = Estrellita (Do–Sol).', act: { r: 'oido', p: { mode: 'intervalo', level: 2 } } },
        { id: 'i7', t: 'Técnica diaria', d: 'Rutina de 10 minutos: escalas y arpegios a 2 octavas, un ejercicio de Hanon y un estudio de Czerny. Siempre con metrónomo, subiendo de 4 en 4.', how: ['Metrónomo a 80, escala en corcheas.', 'Arpegio de la tónica, manos separadas y juntas.', 'Anota el tempo logrado cada día.'], adult: 'La constancia diaria vale más que sesiones largas ocasionales.', act: { r: 'metronomo', p: { bpm: 80, meter: 4, sub: 2 } } },
      ] },
    { n: 'Artista', ages: '17 a 20 años', color: '#087f5b', min: 60,
      d: 'Armonía moderna, modos, improvisación, lectura avanzada y preparación de recitales, audiciones y exámenes (estilo ABRSM / Trinity / conservatorio).',
      goals: ['Modos y acordes de séptima', 'ii–V–I en las 12 tonalidades', 'Improvisar sobre blues', 'Lectura a primera vista fluida', 'Preparar un recital de 15 minutos'],
      lessons: [
        { id: 'a1', t: 'Los modos', d: 'Siete modos sobre la escala mayor: jónico, dórico, frigio, lidio, mixolidio, eólico y locrio. Cada uno tiene su nota característica.', how: ['Toca Re dórico (teclas blancas desde Re).', 'Compáralo con Re menor natural: el Si natural es la clave.', 'Improvisa 1 minuto en cada modo sobre una nota pedal.'], adult: 'Escucha bandas sonoras: el lidio suena a fantasía, el frigio a flamenco.', act: { r: 'teclado', p: { mode: 'scale', t: 2, s: 'dorico' } } },
        { id: 'a2', t: 'Acordes de séptima', d: 'maj7, 7 (dominante), m7, m7♭5 y °7. Son la base del jazz, el pop y la armonía romántica.', how: ['Construye los 5 tipos sobre Do.', 'Tócalos sobre cada grado de Do mayor (Imaj7, IIm7, IIIm7, IVmaj7, V7, VIm7, VIIø).'], adult: '—', act: { r: 'teclado', p: { mode: 'chord', t: 0, c: 'maj7' } } },
        { id: 'a3', t: 'ii–V–I en todas las tonalidades', d: 'La progresión más importante del jazz. Con conducción de voces, las notas comunes se mantienen.', how: ['Tócala en Do con la app.', 'Recorre el círculo de quintas.', 'Mano izquierda: 3.ª y 7.ª; mano derecha: melodía.'], adult: '—', act: { r: 'teclado', p: { mode: 'prog', t: 0, prog: 'jazz' } } },
        { id: 'a4', t: 'Blues e improvisación', d: '12 compases con I7, IV7 y V7. La escala de blues sobre la tónica funciona en toda la forma.', how: ['Escucha la progresión de blues en la app.', 'Improvisa con la escala de blues de Do.', 'Usa motivos cortos y repítelos (pregunta–respuesta).'], adult: '—', act: { r: 'teclado', p: { mode: 'prog', t: 0, prog: 'blues' } } },
        { id: 'a5', t: 'Lectura a primera vista', d: 'Lee por grupos e intervalos, no nota a nota; mira siempre un compás adelante y nunca te detengas.', how: ['Lectura nivel 4 con alteraciones, contrarreloj.', 'Cada día lee algo nuevo y sencillo, sin repetir.'], adult: '—', act: { r: 'lectura', p: { clef: 'ambas', level: 4, timed: true } } },
        { id: 'a6', t: 'Oído armónico avanzado', d: 'Reconocer cualidades de acordes (mayor, menor, disminuido, aumentado, séptimas) al instante.', how: ['Juega Acordes nivel 3.', 'Canta el arpegio de cada acorde.'], adult: '—', act: { r: 'oido', p: { mode: 'acorde', level: 3 } } },
        { id: 'a7', t: 'Precisión de concierto', d: 'Tocar a tempo y sin errores en otra tonalidad demuestra dominio real de una obra.', how: ['Minueto en modo Desafío al 100%.', 'Luego transpórtalo a La mayor.', 'Grábate y evalúa: pulso, dinámica, articulación.'], adult: '—', act: { r: 'juego', p: { song: 'minueto', mode: 'ritmo', tempo: 100 } } },
      ] },
  ];
  const ALL_LESSONS = STAGES.flatMap((s, si) => s.lessons.map((l) => ({ ...l, si })));
  const ROUTINES = [
    [['Agudo o grave', 2, 'oido', { mode: 'altura' }], ['Ritmo con palmas', 3, 'ritmo', { level: 1 }], ['Busca los Do', 2, 'teclado', { mode: 'find', pcs: [0] }], ['Una canción', 3, 'juego', { song: 'estrellita', mode: 'espera' }]],
    [['5 dedos en Do', 3, 'teclado', { mode: 'find', pcs: [0, 2, 4, 5, 7] }], ['Lectura', 4, 'lectura', { clef: 'sol', level: 1 }], ['Ritmo', 3, 'ritmo', { level: 2 }], ['Canción', 5, 'juego', { song: 'himno', mode: 'espera' }]],
    [['Escala del día', 5, 'teclado', 'escala'], ['Acordes', 5, 'teclado', 'acorde'], ['Lectura', 5, 'lectura', { clef: 'ambas', level: 2 }], ['Canción', 10, 'juego', { song: 'cumple', mode: 'espera' }]],
    [['Escala y arpegio del día', 10, 'teclado', 'escala'], ['Primera vista', 8, 'lectura', { clef: 'ambas', level: 3 }], ['Oído: intervalos', 7, 'oido', { mode: 'intervalo', level: 2 }], ['Repertorio a tempo', 15, 'juego', { song: 'minueto', mode: 'ritmo', tempo: 80 }]],
    [['Técnica con metrónomo', 15, 'metronomo', { bpm: 96, meter: 4, sub: 4 }], ['Armonía: ii–V–I', 10, 'teclado', { mode: 'prog', prog: 'jazz', t: 'dia' }], ['Primera vista', 10, 'lectura', { clef: 'ambas', level: 4 }], ['Oído armónico', 10, 'oido', { mode: 'acorde', level: 3 }], ['Repertorio', 15, 'juego', { song: 'elisa', mode: 'ritmo', tempo: 80 }]],
  ];
  const CIRCLE = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
  const keyOfDay = () => CIRCLE[dayOfYear() % 12];

  // ───────────────────────── Sonido ─────────────────────────
  const A = {
    ctx: null,
    get() {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        this.ctx = new C({ latencyHint: 'interactive' });
        this.out = this.ctx.createGain();
        this.out.gain.value = S.settings.volume;
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 4;
        this.out.connect(comp); comp.connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    now() { return this.get().currentTime; },
    note(m, dur = 0.8, at = 0, vel = 0.8) {
      const c = this.get(); const t = Math.max(at || 0, c.currentTime);
      const f = 440 * 2 ** ((m - 69) / 12);
      const decay = clamp(4.2 - (m - 40) * 0.05, 0.9, 5);
      const g = c.createGain(); const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(Math.min(14000, f * 10), t);
      flt.frequency.setTargetAtTime(Math.max(f * 2, 500), t + 0.02, 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vel * 0.32, t + 0.006);
      g.gain.setTargetAtTime(vel * 0.06, t + 0.01, decay / 4);
      g.gain.setTargetAtTime(0.0001, t + dur, 0.09);
      flt.connect(g); g.connect(this.out);
      const parts = [[1, 1, 'triangle'], [2, 0.42, 'sine'], [3, 0.18, 'sine'], [4.01, 0.08, 'sine'], [5.02, 0.04, 'sine']];
      for (const [h, a, type] of parts) {
        if (f * h > 16000) continue;
        const o = c.createOscillator(); const og = c.createGain();
        o.type = type; o.frequency.value = f * h * (1 + (h - 1) * 0.0007);
        og.gain.value = a; o.connect(og); og.connect(flt);
        o.start(t); o.stop(t + dur + 0.8);
      }
    },
    chord(ms, dur = 1.2, at = 0) { ms.forEach((m) => this.note(m, dur, at, 0.55)); },
    click(accent, at = 0, soft = false) {
      const c = this.get(); const t = Math.max(at || 0, c.currentTime);
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'square'; o.frequency.value = accent ? 1760 : soft ? 880 : 1200;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(soft ? 0.08 : accent ? 0.35 : 0.22, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.06);
    },
  };

  // ───────────────────────── Oído electrónico: detector de altura (MPM) ─────────────────────────
  const Ear = {
    stream: null, an: null, timer: 0, subs: new Set(),
    env: 0, lastOnset: 0, pending: null, lastMidi: null, stable: { m: null, n: 0 }, floor: 0.004, ignoreUntil: 0,
    get on() { return !!this.stream; },
    async start() {
      if (this.stream) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
      const c = A.get();
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = c.createMediaStreamSource(this.stream);
      this.an = c.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0;
      src.connect(this.an);
      this.buf = new Float32Array(2048); this.ds = new Float32Array(1024); this.nsdf = new Float32Array(600);
      this.floor = 0.004; this.env = 0; this.lastMidi = null; this.ring = new Float32Array(135).fill(0.004); this.ri = 0;
      this.timer = setInterval(() => this.frame(), 22);
    },
    stop() {
      clearInterval(this.timer); this.timer = 0;
      if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null; this.an = null; this.pending = null;
    },
    sub(fn) { this.subs.add(fn); return () => this.subs.delete(fn); },
    emit(e) { this.subs.forEach((fn) => { try { fn(e); } catch (err) { console.error(err); } }); },
    pitch() {
      // Diezmado ×2 y método McLeod (NSDF) con interpolación parabólica
      const b = this.buf, d = this.ds, n = this.nsdf;
      for (let i = 0; i < 1024; i++) d[i] = (b[2 * i] + b[2 * i + 1]) * 0.5;
      const sr = this.an.context.sampleRate / 2;
      const W = 512, maxLag = Math.min(500, Math.floor(sr / 50)), minLag = Math.floor(sr / 2100);
      for (let tau = 0; tau < maxLag; tau++) {
        let acf = 0, m = 0;
        for (let i = 0; i < W; i++) { const x = d[i], y = d[i + tau]; acf += x * y; m += x * x + y * y; }
        n[tau] = m > 0 ? (2 * acf) / m : 0;
      }
      const peaks = []; let pos = false, best = -1, bestT = 0;
      for (let t = 1; t < maxLag; t++) {
        if (n[t - 1] < 0 && n[t] >= 0) { pos = true; best = -1; }
        else if (n[t - 1] >= 0 && n[t] < 0 && pos) { if (bestT) peaks.push(bestT); pos = false; }
        if (pos && n[t] > best) { best = n[t]; bestT = t; }
      }
      if (!peaks.length) return null;
      let gmax = 0; for (const p of peaks) gmax = Math.max(gmax, n[p]);
      const thr = gmax * 0.88;
      const t0 = peaks.find((p) => n[p] >= thr && p >= minLag);
      if (!t0 || t0 >= maxLag - 1) return null;
      const a = n[t0 - 1], bb = n[t0], c = n[t0 + 1];
      const den = a - 2 * bb + c; const shift = den ? (a - c) / (2 * den) : 0;
      const f = sr / (t0 + shift);
      if (f < 27 || f > 2100) return null;
      return { f, clarity: bb };
    },
    frame() {
      if (!this.an) return;
      this.an.getFloatTimeDomainData(this.buf);
      let s = 0; for (let i = 0; i < 2048; i++) s += this.buf[i] * this.buf[i];
      const rms = Math.sqrt(s / 2048);
      const now = this.an.context.currentTime;
      // Ruido ambiente: sigue lentamente al nivel mínimo
      this.ring[this.ri++ % this.ring.length] = rms;
      if (this.ri % 15 === 0) { let mn = 1; for (const x of this.ring) if (x < mn) mn = x; this.floor = clamp(mn, 0.0005, 0.03); }
      const sens = S.settings.sens;
      const minLevel = Math.max(0.0025 + (1 - sens) * 0.03, this.floor * 2.5);
      let p = null, midi = null, cents = 0;
      if (rms > minLevel * 0.7) {
        p = this.pitch();
        if (p && p.clarity > 0.75) { const x = 12 * Math.log2(p.f / 440) + 69; midi = Math.round(x); cents = Math.round((x - midi) * 100); }
      }
      const prevEnv = this.env;
      this.env = Math.max(rms, this.env * 0.9);
      if (now >= this.ignoreUntil) {
        if (rms > minLevel && rms > prevEnv * 1.35 + 0.0015 && now - this.lastOnset > 0.09) {
          this.pending = { t: now - 0.03, votes: [], frames: 0 }; this.lastOnset = now;
        }
        if (this.pending) {
          this.pending.frames++;
          if (midi !== null && p.clarity > 0.82) this.pending.votes.push(midi);
          const v = this.pending.votes; const L = v.length;
          if (L >= 2 && v[L - 1] === v[L - 2]) { this.fire(v[L - 1], this.pending.t); this.pending = null; }
          else if (this.pending.frames > 7) { if (L) this.fire(mode(v), this.pending.t); this.pending = null; }
        } else if (midi !== null && rms > minLevel && p.clarity > 0.9) {
          // Cambio de nota en legato sin golpe de volumen claro
          if (this.stable.m === midi) this.stable.n++; else this.stable = { m: midi, n: 1 };
          if (this.stable.n === 3 && midi !== this.lastMidi) this.fire(midi, now - 0.06);
        }
        if (rms < minLevel * 0.5) { this.lastMidi = null; this.stable = { m: null, n: 0 }; }
      }
      this.emit({ type: 'frame', rms, level: clamp(rms / (minLevel * 6), 0, 1), f: p && p.f, midi, cents, clarity: p ? p.clarity : 0 });
    },
    fire(m, t) {
      if (m < 21 || m > 108) return;
      this.lastMidi = m; this.stable = { m, n: 9 };
      this.emit({ type: 'note', midi: m, time: t, src: 'mic' });
    },
  };
  function mode(arr) { const c = {}; let best = arr[0], bn = 0; for (const x of arr) { c[x] = (c[x] || 0) + 1; if (c[x] > bn) { bn = c[x]; best = x; } } return best; }

  // Piano digital por cable (Web MIDI)
  const Midi = {
    acc: null, subs: new Set(),
    async start() {
      if (this.acc) return;
      if (!navigator.requestMIDIAccess) throw new Error('nomidi');
      this.acc = await navigator.requestMIDIAccess();
      const bind = () => { for (const inp of this.acc.inputs.values()) inp.onmidimessage = (e) => this.msg(e); };
      bind(); this.acc.onstatechange = bind;
    },
    count() { return this.acc ? this.acc.inputs.size : 0; },
    msg(e) {
      const [st, m, v] = e.data; const cmd = st & 0xf0;
      if (cmd === 0x90 && v > 0) { const t = A.now(); this.subs.forEach((fn) => fn({ type: 'note', midi: m, time: t, vel: v, src: 'midi' })); }
    },
    sub(fn) { this.subs.add(fn); return () => this.subs.delete(fn); },
  };
  // Abre la entrada elegida (micrófono o MIDI) y entrega eventos de nota
  async function openInput(kind, fn) {
    if (kind === 'mic') { await Ear.start(); const off = Ear.sub(fn); return () => { off(); Ear.stop(); }; }
    if (kind === 'midi') { await Midi.start(); return Midi.sub(fn); }
    return () => {};
  }
  const inputError = (kind, err) => {
    if (kind === 'midi') return 'No se encontró acceso MIDI. Usa Chrome en Android o computador y conecta el piano por USB.';
    if (err && err.name === 'NotAllowedError') return 'Permiso de micrófono denegado. Actívalo en los ajustes del navegador para esta página.';
    return 'No se pudo usar el micrófono en esta pantalla. Abre la app instalada (o en el navegador del celular) y da permiso de micrófono.';
  };

  // ───────────────────────── Teclado en pantalla ─────────────────────────
  function keyboard(host, lo, hi, o = {}) {
    const whites = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
    const ww = 100 / whites.length;
    let html = '', wi = 0;
    for (let m = lo; m <= hi; m++) {
      if (!isBlack(m)) { html += `<div class="k w${m === 60 ? ' c4' : ''}" data-m="${m}"><span class="fing"></span><span class="deg" hidden></span><span class="lab"></span></div>`; wi++; }
      else html += `<div class="k b" data-m="${m}" style="left:${wi * ww - ww * 0.31}%;width:${ww * 0.62}%"><span class="fing"></span><span class="deg" hidden></span><span class="lab"></span></div>`;
    }
    host.innerHTML = `<div class="kb${o.small ? ' small' : ''}">${html}</div>`;
    const root = host.firstElementChild;
    if (o.minKey) root.style.minWidth = `${whites.length * o.minKey}px`;
    const keys = new Map($$('.k', root).map((k) => [Number(k.dataset.m), k]));
    const api = {
      root, lo, hi, keys,
      labels(mode = o.labels || 'c') {
        keys.forEach((k, m) => {
          const show = mode === 'all' || (mode === 'white' && !isBlack(m)) || (mode === 'c' && pc(m) === 0);
          $('.lab', k).innerHTML = show ? esc(nm(m, o.flat)) + (pc(m) === 0 && mode !== 'none' ? `<br><small>${octOf(m)}</small>` : '') : '';
        });
      },
      set(m, cls, on = true) { const k = keys.get(m); if (k) k.classList.toggle(cls, on); },
      flash(m, cls, ms = 260) { const k = keys.get(m); if (!k) return; k.classList.add(cls); clearTimeout(k['_t' + cls]); k['_t' + cls] = setTimeout(() => k.classList.remove(cls), ms); },
      clear(cls) { keys.forEach((k) => k.classList.remove(cls)); },
      paint(map = new Map()) {
        keys.forEach((k, m) => {
          const v = map.get(m); const deg = $('.deg', k); const fg = $('.fing', k);
          k.classList.toggle('hl', !!v);
          k.style.removeProperty('--hc');
          deg.hidden = !(v && v.deg); fg.textContent = (v && v.fing) || '';
          if (v) {
            if (v.deg) { deg.textContent = v.deg; deg.style.background = v.color || 'var(--red)'; }
            if (v.color) k.style.setProperty('--hc', isBlack(m) ? v.color : tint(v.color, 0.62));
          }
        });
      },
      scrollTo(m) { const k = keys.get(m); if (k && host.scrollWidth > host.clientWidth) host.scrollLeft = k.offsetLeft - host.clientWidth / 2 + k.offsetWidth / 2; },
    };
    api.labels();
    const active = new Map();
    const down = (m, id) => {
      active.set(id, m); api.set(m, 'down');
      if (o.sound !== false) A.note(m, 1.2);
      Practice.touch();
      if (o.onPress) o.onPress(m);
    };
    const up = (id) => { const m = active.get(id); if (m !== undefined) { api.set(m, 'down', false); active.delete(id); } };
    root.addEventListener('pointerdown', (e) => {
      const k = e.target.closest('.k'); if (!k) return;
      e.preventDefault(); root.setPointerCapture?.(e.pointerId);
      down(Number(k.dataset.m), e.pointerId);
    });
    root.addEventListener('pointermove', (e) => {
      if (!active.has(e.pointerId) || e.pointerType === 'mouse' && !e.buttons) return;
      const el = document.elementFromPoint(e.clientX, e.clientY); const k = el && el.closest && el.closest('.k');
      if (k && root.contains(k)) { const m = Number(k.dataset.m); if (m !== active.get(e.pointerId)) { up(e.pointerId); down(m, e.pointerId); } }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => root.addEventListener(ev, (e) => up(e.pointerId)));
    return api;
  }

  // ───────────────────────── Pentagrama (SVG) ─────────────────────────
  function staffSVG(notes, clef = 'sol', o = {}) {
    const sp = 12, y0 = 34, w = o.w || Math.max(220, 90 + notes.length * 38), h = y0 + sp * 4 + 46;
    const bottomDia = clef === 'sol' ? 30 : 18;
    let s = `<svg class="staff" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label || 'Pentagrama')}">`;
    for (let i = 0; i < 5; i++) s += `<line x1="6" x2="${w - 6}" y1="${y0 + i * sp}" y2="${y0 + i * sp}" stroke="currentColor" stroke-width="1.2"/>`;
    s += clef === 'sol'
      ? `<text x="10" y="${y0 + 3 * sp + 1}" font-size="${sp * 4.1}" fill="currentColor">𝄞</text>`
      : `<text x="10" y="${y0 + 3 * sp + 2}" font-size="${sp * 4.1}" fill="currentColor">𝄢</text>`;
    const step = notes.length > 1 ? (w - 90) / notes.length : 0;
    notes.forEach((n, i) => {
      const oct = Math.floor((n.m - n.a) / 12) - 1; const dia = oct * 7 + n.l;
      const y = y0 + 4 * sp - (dia - bottomDia) * (sp / 2);
      const x = notes.length > 1 ? 78 + i * step + step / 2 : w / 2 + 16;
      const col = n.color || 'currentColor';
      for (let d = bottomDia - 2; d >= dia; d -= 2) { const ly = y0 + 4 * sp - (d - bottomDia) * (sp / 2); s += `<line x1="${x - 11}" x2="${x + 11}" y1="${ly}" y2="${ly}" stroke="currentColor" stroke-width="1.2"/>`; }
      for (let d = bottomDia + 10; d <= dia; d += 2) { const ly = y0 + 4 * sp - (d - bottomDia) * (sp / 2); s += `<line x1="${x - 11}" x2="${x + 11}" y1="${ly}" y2="${ly}" stroke="currentColor" stroke-width="1.2"/>`; }
      if (n.a) s += `<text x="${x - 22}" y="${y + 5}" font-size="18" fill="${col}" font-family="Nunito,sans-serif" font-weight="800">${ACC[n.a]}</text>`;
      s += `<ellipse cx="${x}" cy="${y}" rx="7.2" ry="5.2" transform="rotate(-20 ${x} ${y})" fill="${o.hollow ? 'none' : col}" stroke="${col}" stroke-width="2"/>`;
      if (o.names) s += `<text x="${x}" y="${h - 6}" font-size="12" text-anchor="middle" fill="currentColor" font-family="Nunito,sans-serif" font-weight="700">${esc(letterName(n.l, n.a))}</text>`;
    });
    return s + '</svg>';
  }

  // ───────────────────────── Interfaz común ─────────────────────────
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
  function sheet(html, onMount) {
    const sh = $('#sheet'), card = $('#sheetCard');
    card.innerHTML = html; sh.hidden = false;
    const close = () => { sh.hidden = true; card.innerHTML = ''; };
    sh.onclick = (e) => { if (e.target === sh) close(); };
    $$('[data-close]', card).forEach((b) => b.addEventListener('click', close));
    if (onMount) onMount(card, close);
    return close;
  }
  const stars = (n, max = 3) => `<span class="stars" aria-label="${n} de ${max} estrellas">${'★'.repeat(n)}<span class="off">${'★'.repeat(max - n)}</span></span>`;
  const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  function onSeg(root, id, fn) {
    const el = $('#' + id, root);
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach((x) => x.classList.toggle('on', x === b)); fn(b.dataset.v); });
  }
  const tonicChips = (id, cur) => `<div class="chips" id="${id}">${CIRCLE.map((t) => `<button type="button" data-v="${t}" class="${t === cur ? 'on' : ''}">${esc(tonicName(t))}</button>`).join('')}</div>`;
  function renderWho() {
    const p = P();
    $('#who').innerHTML = `<span class="avatar" style="background:${p.color}">${esc(p.name.slice(0, 1).toUpperCase())}</span><span>${esc(p.name)}</span>`;
  }
  function award(xp) { const p = P(); const before = levelOf(p.xp); p.xp += Math.round(xp); save(); if (levelOf(p.xp) > before) toast(`¡Subiste al nivel ${levelOf(p.xp)}!`); }
  function markLesson(id) { if (!id) return; const p = P(); if (!p.done[id]) { p.done[id] = today(); award(30); save(); toast('Lección lograda'); } }

  // ───────────────────────── Router ─────────────────────────
  let cleanup = null, params = {};
  const routes = {};
  function go(r, p = {}) { params = p; if (location.hash === '#' + r) render(); else location.hash = r; }
  function render() {
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    const r = location.hash.slice(1) || 'inicio';
    const fn = routes[r] || routes.inicio;
    const tab = ['inicio', 'ruta', 'juego', 'profe', 'teclado'].includes(r) ? r : 'mas';
    $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.r === tab));
    const p = params; params = {};
    VIEW.innerHTML = '';
    window.scrollTo(0, 0);
    const c = fn(VIEW, p);
    if (typeof c === 'function') cleanup = c;
  }
  const actGo = (act) => {
    let p = { ...(act.p || {}) };
    if (act.p === 'escala') p = { mode: 'scale', t: keyOfDay(), s: 'mayor', hand: 'R' };
    if (act.p === 'acorde') p = { mode: 'chord', t: keyOfDay(), c: 'M' };
    if (p.t === 'dia') p.t = keyOfDay();
    go(act.r, p);
  };

  // ───────────────────────── INICIO ─────────────────────────
  routes.inicio = (v) => {
    const p = P(); const si = stageOf(p.age); const st = STAGES[si];
    const goal = GOAL_MIN[si]; const mins = minutesToday(p);
    const next = ALL_LESSONS.find((l) => l.si === si && !p.done[l.id]) || ALL_LESSONS.find((l) => !p.done[l.id]);
    const routine = ROUTINES[si];
    const hour = new Date().getHours();
    const hi = hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';
    v.innerHTML = `
    <section class="band hero"><div class="wrap">
      <div class="row between" style="align-items:flex-end">
        <div><p class="mute" style="margin:0">${hi}, ${esc(p.name)} · ${esc(st.n)} (${esc(st.ages)})</p>
        <h1>Hoy tocamos ${esc(tonicName(keyOfDay()))} mayor</h1></div>
        <div class="goal"><div class="ring" style="--p:${clamp(Math.round((mins / goal) * 100), 0, 100)}"><b>${mins}<br><small>/${goal} min</small></b></div></div>
      </div>
      <div class="kpis"><div class="kpi"><b>${streak(p)}</b><span>días seguidos</span></div><div class="kpi"><b>${levelOf(p.xp)}</b><span>nivel · ${p.xp} XP</span></div><div class="kpi"><b>${Object.keys(p.done).length}/${ALL_LESSONS.length}</b><span>lecciones</span></div></div>
      <div class="hero-keys" id="heroKeys"></div>
    </div></section>
    <div class="wrap">
      <a class="card profe" href="#profe" style="margin-top:16px;text-decoration:none;color:inherit">${FACE}<div class="bubble" id="igreet"></div></a>
      ${next ? `<div class="sec"><h2>Sigue tu ruta</h2></div>
      <button class="card tile" id="nextL" type="button"><div class="ic" style="background:${STAGES[next.si].color}">${ICON.book.replace('<svg', '<svg style="stroke:#fff"')}</div><div><p>${esc(STAGES[next.si].n)}</p><h3>${esc(next.t)}</h3><p>${esc(next.d.slice(0, 90))}…</p></div></button>` : ''}
      <div class="sec"><h2>Rutina de hoy · ${routine.reduce((a, r) => a + r[1], 0)} minutos</h2><p class="mute small">Pensada para ${esc(st.ages)}. Pon el celular en el atril de tu piano.</p></div>
      <div class="grid">${routine.map((r, i) => `<button type="button" class="card tile" data-rt="${i}"><div class="ic"><b style="font-size:20px">${i + 1}</b></div><div><h3>${esc(r[0])}</h3><p>${r[1]} min</p></div></button>`).join('')}</div>
      <div class="sec"><h2>Jugar y practicar</h2></div>
      <div class="grid">
        ${[['juego', 'note', 'Juego: la app te escucha', 'Toca tu piano y recibe puntaje'], ['oido', 'ear', 'Entrenar el oído', 'Agudo, notas, intervalos y acordes'], ['ritmo', 'drum', 'Ritmo', 'Ta, ti-ti y más con palmas'], ['lectura', 'eye', 'Leer notas', 'Claves de Sol y Fa'], ['detector', 'tune', '¿Qué nota toqué?', 'Detector y afinador'], ['metronomo', 'metro', 'Metrónomo', 'Pulso, compás y subdivisión']]
          .map(([r, ic, t, d]) => `<a class="card tile" href="#${r}"><div class="ic">${ICON[ic]}</div><div><h3>${t}</h3><p>${d}</p></div></a>`).join('')}
      </div>
    </div>`;
    const kb = keyboard($('#heroKeys', v), 48, 76, { labels: 'c' });
    kb.root.style.height = '100%';
    $('#igreet', v).textContent = AI.greeting();
    if (next) $('#nextL', v).onclick = () => openLesson(next);
    $$('[data-rt]', v).forEach((b) => b.addEventListener('click', () => { const r = routine[Number(b.dataset.rt)]; actGo({ r: r[2], p: r[3] }); }));
  };

  // ───────────────────────── RUTA ─────────────────────────
  function openLesson(l) {
    const st = STAGES[l.si]; const done = !!P().done[l.id];
    sheet(`<p class="pill" style="background:${st.color};color:#fff">${esc(st.n)} · ${esc(st.ages)}</p>
      <h2 style="margin-top:8px">${esc(l.t)}</h2><p>${esc(l.d)}</p>
      <h3>Cómo practicar</h3><ol>${l.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>
      ${l.adult && l.adult !== '—' ? `<div class="notice"><b>Para el adulto que acompaña:</b> ${esc(l.adult)}</div>` : ''}
      <div class="row" style="margin-top:16px"><button class="btn pri big" id="lgo" type="button">${ICON.play} Practicar ahora</button>
      <button class="btn" id="ldone" type="button">${done ? 'Lograda ✓' : 'Marcar como lograda'}</button><button class="btn ghost" data-close type="button">Cerrar</button></div>`,
    (c, close) => {
      $('#lgo', c).onclick = () => { close(); actGo({ ...l.act, p: { ...l.act.p, lesson: l.id } }); };
      $('#ldone', c).onclick = () => { markLesson(l.id); close(); render(); };
    });
  }
  routes.ruta = (v) => {
    const p = P(); const cur = stageOf(p.age);
    v.innerHTML = `<div class="wrap"><h1>Ruta de aprendizaje</h1>
      <p class="mute">Cinco etapas de los 3 a los 20 años. ${esc(p.name)} está en <b>${esc(STAGES[cur].n)}</b>, pero puede repasar o adelantarse.</p>
      <div class="age-steps card" style="margin-bottom:16px">${STAGES.map((s) => { const n = s.lessons.filter((l) => p.done[l.id]).length; return `<div class="st"><b>${esc(s.ages)}</b><i style="background:${s.color};width:${Math.max(18, (n / s.lessons.length) * 100)}%">${n}/${s.lessons.length} · ${esc(s.n)}</i></div>`; }).join('')}</div>
      ${STAGES.map((s, si) => `<section class="stage-card" id="st${si}">
        <div class="stage-head" style="background:${s.color}"><span class="pill" style="background:#fff3;color:#fff;width:max-content">${esc(s.ages)} · sesiones de ${s.min} min${si === cur ? ' · etapa actual' : ''}</span><h2>${esc(s.n)}</h2><p>${esc(s.d)}</p></div>
        <details style="border:0;margin:0;border-radius:0"><summary>Metas de la etapa</summary><ul class="goals">${s.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></details>
        <ol class="lessons">${s.lessons.map((l, i) => `<li class="${p.done[l.id] ? 'done' : ''}"><button type="button" data-l="${l.id}"><span class="n">${p.done[l.id] ? '✓' : i + 1}</span><span class="tx"><b>${esc(l.t)}</b><span>${esc(l.d.slice(0, 80))}…</span></span></button></li>`).join('')}</ol>
      </section>`).join('')}</div>`;
    $$('[data-l]', v).forEach((b) => b.addEventListener('click', () => openLesson(ALL_LESSONS.find((l) => l.id === b.dataset.l))));
    setTimeout(() => { if (cur > 0) $('#st' + cur, v)?.scrollIntoView({ block: 'start' }); }, 50);
  };

  // ───────────────────────── TECLADO / TEORÍA ─────────────────────────
  routes.teclado = (v, prm) => {
    const st = { mode: prm.mode || 'free', t: prm.t ?? 0, s: prm.s || 'mayor', c: prm.c || 'M', inv: 0, prog: prm.prog || 'clasica', hand: prm.hand || 'R', oct: 2, base: 48, pcs: prm.pcs || null, labels: 'c' };
    if (st.mode === 'scale' || st.mode === 'chord' || st.mode === 'prog') st.labels = 'none';
    let stopPlay = null;
    v.innerHTML = `<div class="wrap">
      <div class="row between"><h1 style="margin:0">Teclado</h1>${seg('kmode', [['free', 'Libre'], ['scale', 'Escalas'], ['chord', 'Acordes'], ['prog', 'Progresiones']], st.mode === 'find' ? 'free' : st.mode)}</div>
      <div id="kctl" style="margin:14px 0;display:grid;gap:10px"></div>
      <div class="kbnav" id="kbnav" hidden aria-hidden="true"><i></i><span>◀ desliza aquí para mover el piano ▶</span></div>
      <div class="kbwrap" id="kbw"></div>
      <div class="kfsbar" id="kfsbar" hidden>
        <button class="btn sm" id="kfsx" type="button">✕ Salir</button>
        <button class="btn sm" id="kfsdn" type="button" aria-label="Octava más grave">◀</button><button class="btn sm" id="kfsup" type="button" aria-label="Octava más aguda">▶</button>
        ${seg('kfsoct', [[1, '1'], [2, '2'], [3, '3'], [4, '4 oct']], 2)}${seg('kfslab', [['none', 'Sin nombres'], ['all', 'Nombres']], 'all')}
        <button class="btn sm pri" id="kfsplay" type="button" aria-label="Escuchar">${ICON.play}</button><span id="kfst"></span>
      </div>
      <div class="row between" style="margin:10px 0">
        <div class="row"><button class="btn sm" id="octDn" type="button" aria-label="Octava más grave">◀ Grave</button><button class="btn sm" id="octUp" type="button" aria-label="Octava más aguda">Agudo ▶</button><button class="btn sm pri" id="kfs" type="button">⛶ Piano de lado</button></div>
        <div class="row">${seg('krange', [[1, '1 oct'], [2, '2 oct'], [3, '3 oct']], st.oct)}${seg('klab', [['none', 'Sin nombres'], ['c', 'Solo Do'], ['all', 'Todas']], st.labels)}</div>
      </div>
      <div id="kinfo"></div>
    </div>`;
    let kb;
    const build = () => {
      const hi = st.base + st.oct * 12;
      kb = keyboard($('#kbw', v), st.base, hi, { labels: st.labels, flat: keyFlat(st.t), minKey: fs ? 0 : 34, onPress: (m) => onPress(m) });
      if (!fs) kb.root.style.height = st.oct === 1 ? '220px' : '200px';
      paint();
      if (!fs) { const w = $('#kbw', v); const c4 = kb.keys.get(60); if (c4 && w.scrollWidth > w.clientWidth) w.scrollLeft = c4.offsetLeft - 20; }
      nav();
    };
    // Barra para deslizar el piano (las teclas siguen sonando al tocarlas)
    let fs = false;
    const nav = () => {
      const w = $('#kbw', v), bar = $('#kbnav', v); if (!bar) return;
      const over = !fs && w.scrollWidth > w.clientWidth + 4; bar.hidden = !over; if (!over) return;
      const win = $('i', bar); const r = w.clientWidth / w.scrollWidth;
      win.style.width = r * 100 + '%'; win.style.left = (w.scrollLeft / w.scrollWidth) * 100 + '%';
    };
    $('#kbw', v).addEventListener('scroll', nav, { passive: true });
    (() => {
      const bar = $('#kbnav', v); let drag = null;
      const to = (x) => { const w = $('#kbw', v); const b = bar.getBoundingClientRect(); const r = w.clientWidth / w.scrollWidth; const f = (x - b.left) / b.width - (drag ?? r / 2); w.scrollLeft = f * w.scrollWidth; };
      bar.addEventListener('pointerdown', (e) => { e.preventDefault(); bar.setPointerCapture?.(e.pointerId); const w = $('#kbw', v); const b = bar.getBoundingClientRect(); const left = w.scrollLeft / w.scrollWidth; const r = w.clientWidth / w.scrollWidth; const f = (e.clientX - b.left) / b.width; drag = f >= left && f <= left + r ? f - left : r / 2; to(e.clientX); });
      bar.addEventListener('pointermove', (e) => { if (drag !== null) to(e.clientX); });
      const end = () => { drag = null; }; bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    })();
    addEventListener('resize', nav);
    // Pantalla completa de lado: solo el piano, todas las teclas visibles
    const fsTitle = () => { const el = $('#kfst', v); if (!el) return; el.textContent = st.mode === 'scale' ? `${tonicName(st.t)} ${SCALES[st.s].n.toLowerCase()}` : st.mode === 'chord' ? `${tonicName(st.t)}${CHORDS[st.c].s}` : st.mode === 'prog' ? PROGS[st.prog].n : ''; };
    let savedOct = null, savedLab = null;
    const setFs = async (on) => {
      if (on === fs) return; fs = on;
      document.body.classList.toggle('kfs', on); $('#kfsbar', v).hidden = !on;
      if (on) {
        savedOct = st.oct; savedLab = st.labels; st.oct = Math.max(2, st.oct); st.labels = 'all'; if (st.base + st.oct * 12 > 96) st.base = 96 - st.oct * 12;
        $$('#kfsoct button', v).forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === st.oct));
        $$('#kfslab button', v).forEach((b) => b.classList.toggle('on', b.dataset.v === 'all'));
        try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* sin pantalla completa */ }
        try { await screen.orientation?.lock?.('landscape'); } catch { /* el celular no permite girar solo */ }
        if (innerWidth < innerHeight) toast('Gira el celular de lado para ver el piano completo');
      } else {
        st.oct = savedOct || st.oct; st.labels = savedLab || st.labels;
        try { screen.orientation?.unlock?.(); } catch { /* nada */ }
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      }
      fsTitle(); build();
    };
    const onFsChange = () => { if (!document.fullscreenElement && fs) setFs(false); };
    document.addEventListener('fullscreenchange', onFsChange);
    const onRot = () => { if (fs) setTimeout(build, 250); else nav(); };
    addEventListener('orientationchange', onRot);
    $('#kfs', v).onclick = () => setFs(true);
    $('#kfsx', v).onclick = () => setFs(false);
    $('#kfsdn', v).onclick = () => { st.base = Math.max(24, st.base - 12); build(); };
    $('#kfsup', v).onclick = () => { st.base = Math.min(96 - st.oct * 12, st.base + 12); build(); };
    $('#kfsplay', v).onclick = () => play();
    onSeg(v, 'kfsoct', (x) => { st.oct = Number(x); if (st.base + st.oct * 12 > 96) st.base = 96 - st.oct * 12; if (st.base < 24) st.base = 24; build(); });
    onSeg(v, 'kfslab', (x) => { st.labels = x; build(); });
    const onPress = () => {};
    const curNotes = () => {
      if (st.mode === 'scale') {
        const sc = SCALES[st.s];
        const sp = sc.iv.length === 7 ? spellSeq(st.t, sc.iv, [0, 1, 2, 3, 4, 5, 6], 60) : sc.iv.map((x) => spellDefault(60 + st.t + x, keyFlat(st.t)));
        return sp;
      }
      if (st.mode === 'chord') {
        const ch = CHORDS[st.c];
        const sp = spellSeq(st.t, ch.iv, ch.st, 60);
        const inv = Math.min(st.inv, ch.iv.length - 1);
        return sp.map((n, i) => (i < inv ? { ...n, m: n.m + 12 } : n));
      }
      return [];
    };
    function paint() {
      const map = new Map();
      if (st.mode === 'find' && st.pcs) for (let m = kb.lo; m <= kb.hi; m++) if (st.pcs.includes(pc(m))) map.set(m, { color: S.settings.colors ? pcColor(m) : '#b5642f' });
      if (st.mode === 'scale') {
        const sc = SCALES[st.s]; const fing = st.s === 'mayor' ? FING[st.t] : null;
        for (let m = kb.lo; m <= kb.hi; m++) {
          const i = sc.iv.indexOf(pc(m - st.t));
          if (i >= 0) map.set(m, { deg: sc.iv.length === 7 ? i + 1 : (i === 0 ? '1' : ''), color: i === 0 ? '#b5642f' : (S.settings.colors ? pcColor(m) : '#2a5bd7') });
        }
        if (fing) { const f = st.hand === 'R' ? fing[0] : fing[1]; const start = st.base + st.t + (st.hand === 'L' ? 0 : 12 * Math.min(1, st.oct - 1)); [...sc.iv, 12].forEach((x, i) => { const v2 = map.get(start + x); if (v2) v2.fing = f[i]; }); }
      }
      if (st.mode === 'chord') {
        const ns = curNotes(); const shift = st.base + 12 * Math.min(1, st.oct - 1) - 48;
        ns.forEach((n, i) => map.set(n.m - 60 + 48 + shift, { deg: CHORDS[st.c].st[i] + 1, color: i === 0 ? '#b5642f' : '#2a5bd7' }));
      }
      kb.paint(map);
      info();
    }
    function info() {
      const el = $('#kinfo', v);
      if (st.mode === 'free' || st.mode === 'find') {
        el.innerHTML = st.mode === 'find' ? `<div class="notice">Teclas marcadas: ${st.pcs.map((x) => esc(nm(x + 60))).join(', ')}. Encuéntralas en tu piano y tócalas de grave a agudo.</div>` : `<p class="mute">Toca libremente. El punto rojo marca el Do central (Do4). Usa Escalas, Acordes y Progresiones para ver la teoría en las 12 tonalidades.</p>`;
        return;
      }
      if (st.mode === 'scale') {
        const sc = SCALES[st.s]; const ns = curNotes();
        const fing = st.s === 'mayor' ? FING[st.t] : null;
        el.innerHTML = `<div class="card"><h3>${esc(tonicName(st.t))} ${esc(sc.n.toLowerCase())}</h3>
          <p><b>${ns.map((n) => esc(letterName(n.l, n.a))).join(' – ')}</b></p><p class="mute small">Fórmula: ${esc(sc.f)}</p>
          ${staffSVG(ns.concat([{ ...ns[0], m: ns[0].m + 12 }]), 'sol', { names: true, label: 'Escala en el pentagrama' })}
          ${fing ? `<p class="small">Digitación (una octava, subiendo) · MD: <b>${fing[0].split('').join(' ')}</b> · MI: <b>${fing[1].split('').join(' ')}</b></p>` : ''}
          ${sc.iv.length === 7 ? `<p class="small mute">Acordes de la escala: ${sc.iv.map((x, i) => { const third = (sc.iv[(i + 2) % 7] - x + 12) % 12; const fifth = (sc.iv[(i + 4) % 7] - x + 12) % 12; const q = third === 4 ? (fifth === 8 ? '+' : '') : (fifth === 6 ? '°' : 'm'); return `${q === 'm' || q === '°' ? DEG[i].toLowerCase() : DEG[i]}${q === '°' ? '°' : ''} = ${esc(letterName(ns[i].l, ns[i].a))}${q}`; }).join(' · ')}</p>` : ''}
        </div>`;
      }
      if (st.mode === 'chord') {
        const ch = CHORDS[st.c]; const ns = curNotes();
        el.innerHTML = `<div class="card"><h3>${esc(tonicName(st.t))}${esc(ch.s)} · ${esc(ch.n)}</h3><p><b>${ns.map((n) => esc(letterName(n.l, n.a))).join(' – ')}</b> ${st.inv ? `(${st.inv}.ª inversión)` : '(estado fundamental)'}</p>
        ${staffSVG(ns, 'sol', { names: true, label: 'Acorde arpegiado' })}</div>`;
      }
      if (st.mode === 'prog') {
        const pr = PROGS[st.prog];
        el.innerHTML = `<div class="card"><h3>${esc(pr.n)} en ${esc(tonicName(st.t))}</h3><div class="row" id="progChips">${pr.c.map(([r, q], i) => `<span class="pill" data-i="${i}">${esc(tonicName((st.t + r) % 12))}${esc(CHORDS[q].s)}</span>`).join('')}</div>
        <p class="mute small" style="margin-top:8px">Mano izquierda: bajo (nota fundamental). Mano derecha: el acorde con la inversión más cercana (conducción de voces).</p></div>`;
      }
    }
    function ctl() {
      const el = $('#kctl', v);
      const playBtn = `<button class="btn pri" id="kplay" type="button">${ICON.play} Escuchar</button>`;
      if (st.mode === 'free' || st.mode === 'find') { el.innerHTML = `<div class="row">${playBtn.replace('Escuchar', 'Escuchar Do central')}</div>`; }
      if (st.mode === 'scale') el.innerHTML = `${tonicChips('kt', st.t)}<div class="row"><select id="ks" aria-label="Escala">${Object.entries(SCALES).map(([k, s]) => `<option value="${k}" ${k === st.s ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select>${st.s === 'mayor' ? seg('khand', [['R', 'Mano derecha'], ['L', 'Mano izquierda']], st.hand) : ''}${playBtn}</div>`;
      if (st.mode === 'chord') el.innerHTML = `${tonicChips('kt', st.t)}<div class="row"><select id="kc" aria-label="Acorde">${Object.entries(CHORDS).map(([k, s]) => `<option value="${k}" ${k === st.c ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select>${seg('kinv', [[0, 'Fund.'], [1, '1.ª inv'], [2, '2.ª inv']].concat(CHORDS[st.c].iv.length > 3 ? [[3, '3.ª inv']] : []), st.inv)}${playBtn}</div>`;
      if (st.mode === 'prog') el.innerHTML = `${tonicChips('kt', st.t)}<div class="row"><select id="kp" aria-label="Progresión">${Object.entries(PROGS).map(([k, s]) => `<option value="${k}" ${k === st.prog ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select>${playBtn}</div>`;
      $('#kt', v)?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.t = Number(b.dataset.v); $$('#kt button', v).forEach((x) => x.classList.toggle('on', x === b)); build(); });
      $('#ks', v)?.addEventListener('change', (e) => { st.s = e.target.value; ctl(); paint(); });
      $('#kc', v)?.addEventListener('change', (e) => { st.c = e.target.value; st.inv = 0; ctl(); paint(); });
      $('#kp', v)?.addEventListener('change', (e) => { st.prog = e.target.value; paint(); });
      if ($('#khand', v)) onSeg(v, 'khand', (x) => { st.hand = x; paint(); });
      if ($('#kinv', v)) onSeg(v, 'kinv', (x) => { st.inv = Number(x); paint(); });
      $('#kplay', v).onclick = play;
    }
    function play() {
      if (stopPlay) { stopPlay(); stopPlay = null; return; }
      Practice.touch();
      const c = A.get(); const t0 = c.currentTime + 0.05; const timers = [];
      const show = (ms, at, dur, cls = 'down') => { timers.push(setTimeout(() => ms.forEach((m) => kb.set(m, cls)), (at - c.currentTime) * 1000)); timers.push(setTimeout(() => ms.forEach((m) => kb.set(m, cls, false)), (at + dur - c.currentTime) * 1000)); };
      const shift = st.base + 12 * Math.min(1, st.oct - 1) - 48;
      if (st.mode === 'free' || st.mode === 'find') { A.note(60, 1.2); show([60], t0, 1); }
      if (st.mode === 'scale') {
        const iv = SCALES[st.s].iv; const up = [...iv, 12]; const down = st.s === 'melodica' ? [12, 10, 8, 7, 5, 3, 2, 0] : [...up].reverse().slice(1);
        const seq = up.concat(down); const d = 0.32;
        seq.forEach((x, i) => { const m = 48 + shift + st.t + x; A.note(m, d * 0.95, t0 + i * d); show([m], t0 + i * d, d * 0.9, 'target'); });
      }
      if (st.mode === 'chord') {
        const ms = curNotes().map((n) => n.m - 60 + 48 + shift);
        ms.forEach((m, i) => { A.note(m, 0.4, t0 + i * 0.3); show([m], t0 + i * 0.3, 0.3, 'target'); });
        const tc = t0 + ms.length * 0.3 + 0.1; A.chord(ms, 1.4, tc); show(ms, tc, 1.3, 'target');
      }
      if (st.mode === 'prog') {
        const pr = PROGS[st.prog].c; const d = pr.length > 8 ? 1.1 : 1.4; let prev = null;
        pr.forEach(([r, q], i) => {
          const root = (st.t + r) % 12; const tones = CHORDS[q].iv.map((x) => (root + x) % 12);
          // Voces superiores en la zona de Do4 a Si4, lo más cerca posible del acorde anterior
          let voice = tones.map((p2) => 60 + p2);
          if (prev) voice = tones.map((p2) => { let best = 60 + p2; for (const o of [48, 60, 72]) if (Math.abs(o + p2 - prev[0]) < Math.abs(best - prev[0])) best = o + p2; return best; }).sort((a, b) => a - b);
          voice = voice.map((m) => clamp(m, 55, 79));
          prev = voice;
          const bass = 36 + root + (root < 4 ? 12 : 0);
          const at = t0 + i * d; A.note(bass, d * 0.95, at, 0.7); A.chord(voice, d * 0.9, at);
          show(voice.concat([bass]).filter((m) => m >= kb.lo && m <= kb.hi), at, d * 0.85, 'target');
          timers.push(setTimeout(() => $$('#progChips .pill', v).forEach((pl) => pl.classList.toggle('red', Number(pl.dataset.i) === i)), (at - c.currentTime) * 1000));
        });
      }
      const btn = $('#kplay', v); btn.innerHTML = `${ICON.stop} Detener`;
      const dur = st.mode === 'scale' ? (SCALES[st.s].iv.length * 2 + 1) * 0.32 : st.mode === 'chord' ? CHORDS[st.c].iv.length * 0.3 + 1.6 : st.mode === 'prog' ? PROGS[st.prog].c.length * (PROGS[st.prog].c.length > 8 ? 1.1 : 1.4) : 1.2;
      const endT = setTimeout(() => { stopPlay = null; if (btn.isConnected) btn.innerHTML = `${ICON.play} Escuchar`; }, (dur + 0.4) * 1000);
      stopPlay = () => { timers.forEach(clearTimeout); clearTimeout(endT); kb.clear('target'); kb.clear('down'); if (A.out) { A.out.gain.cancelScheduledValues(A.ctx.currentTime); A.out.gain.setValueAtTime(0, A.ctx.currentTime); setTimeout(() => A.out.gain.setValueAtTime(S.settings.volume, A.ctx.currentTime), 200); } btn.innerHTML = `${ICON.play} Escuchar`; };
    }
    onSeg(v, 'kmode', (x) => { st.mode = x; st.labels = x === 'free' ? 'c' : 'none'; $$('#klab button', v).forEach((b) => b.classList.toggle('on', b.dataset.v === st.labels)); ctl(); build(); });
    onSeg(v, 'krange', (x) => { st.oct = Number(x); if (st.base + st.oct * 12 > 96) st.base = 96 - st.oct * 12; build(); });
    onSeg(v, 'klab', (x) => { st.labels = x; build(); });
    $('#octDn', v).onclick = () => { st.base = Math.max(24, st.base - 12); build(); };
    $('#octUp', v).onclick = () => { st.base = Math.min(96 - st.oct * 12, st.base + 12); build(); };
    ctl(); build();
    if (prm.lesson) markLesson(prm.lesson);
    if (prm.fs) setTimeout(() => setFs(true), 50);
    return () => { if (stopPlay) stopPlay(); if (fs) setFs(false); document.body.classList.remove('kfs'); document.removeEventListener('fullscreenchange', onFsChange); removeEventListener('resize', nav); removeEventListener('orientationchange', onRot); };
  };

  // ───────────────────────── JUEGO: la app escucha ─────────────────────────
  routes.juego = (v, prm) => {
    const p = P(); const si = stageOf(p.age);
    v.innerHTML = `<section class="band"><div class="wrap">
      <h1>Toca y la app te escucha</h1>
      <p class="mute" style="max-width:60ch">Pon el celular en el atril, cerca del piano. Las notas bajan hacia el teclado: tócalas en tu piano real y la app reconocerá cada una por el micrófono, te dirá lo bueno y lo que debes mejorar. También funciona con piano digital por cable (MIDI) o tocando la pantalla.</p>
    </div></section>
    <div class="wrap">${CATS.map(([cid, cn, cd]) => { const list = allSongs().filter((x) => x.cat === cid); if (!list.length && cid !== 'mia') return '';
      return `<div class="sec"><h2>${esc(cn)}</h2><p class="mute small">${esc(cd)}</p></div><div class="grid two">${list.map((s) => {
      const b = p.best[s.id]; const rec = s.lvl <= si + 2;
      return `<button type="button" class="card" data-s="${s.id}" style="${rec ? '' : 'opacity:.75'}"><div class="row between"><span class="pill">Nivel ${s.lvl} · ${esc(s.age)}</span>${b ? stars(b.stars) : '<span class="mute small">Sin jugar</span>'}</div>
        <h3 style="margin-top:8px">${esc(s.n)}</h3><p class="mute small" style="margin:0">${esc(s.by)} · ${esc(tonicName(s.key))} ${s.id === 'elisa' ? 'menor' : 'mayor'} · ${s.meter}/4${s.ly ? ' · con letra' : ''} · ${parseSong(s.s).length} notas${b ? ` · récord ${b.score} pts` : ''}</p></button>`;
    }).join('')}${cid === 'mia' ? `<a class="card tile" href="#canciones"><div class="ic">${ICON.note}</div><div><h3>Agregar una canción</h3><p>Escríbela con Do-Re-Mi o tócala en tu piano.</p></div></a>` : ''}</div>`; }).join('')}</div>`;
    $$('[data-s]', v).forEach((b) => b.addEventListener('click', () => setupGame(findSong(b.dataset.s), {})));
    if (prm.song && findSong(prm.song)) setupGame(findSong(prm.song), prm);
  };
  function setupGame(song, prm) {
    const cfg = { mode: prm.mode || 'espera', input: S.settings.input, tr: prm.tr || 0, tempo: prm.tempo || 100, octaveFree: S.settings.octaveFree, lesson: prm.lesson, music: S.settings.music !== false, level: 1 };
    let stopDemo = null;
    const trOpts = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
    sheet(`<h2>${esc(song.n)}</h2><p class="mute small">${esc(song.by)} · Nivel ${song.lvl}</p>
      <div class="notice" style="margin-bottom:14px"><b>Consejo del profe:</b> ${esc(song.tip)}</div>
      <div style="display:grid;gap:12px">
        <label class="f">Modo ${seg('gmode', [['espera', 'Aprender (espera cada nota)'], ['ritmo', 'Desafío (a tempo)'], ['vidas', 'Piano Tiles ❤️ 3 vidas']], cfg.mode)}</label>
        <p class="small mute" id="gmodeinfo" style="margin:-4px 0 0"></p>
        <label class="switch">Música de fondo (bajo y acordes) en Desafío y Piano Tiles <input type="checkbox" id="gmus" ${cfg.music ? 'checked' : ''}></label>
        <label class="f">¿Cómo te escucho? ${seg('ginput', [['mic', 'Micrófono'], ['midi', 'Piano MIDI'], ['screen', 'Pantalla']], cfg.input)}</label>
        <label class="f">Tonalidad <div class="chips" id="gtr">${trOpts.map((k) => `<button type="button" data-v="${k}" class="${k === cfg.tr ? 'on' : ''}">${esc(tonicName(pc(song.key + k)))}</button>`).join('')}</div></label>
        <label class="f"><span>Tempo: <b id="gtv">${cfg.tempo}% · ${Math.round(song.bpm * cfg.tempo / 100)} ppm</b></span><input type="range" id="gtempo" min="40" max="130" step="5" value="${cfg.tempo}"></label>
        <label class="switch">Aceptar la nota en cualquier octava <input type="checkbox" id="goct" ${cfg.octaveFree ? 'checked' : ''}></label>
      </div>
      <div class="row" style="margin-top:16px"><button class="btn pri big" id="gstart" type="button">${ICON.play} Empezar</button><button class="btn" id="gdemo" type="button">${ICON.ear} Escuchar primero</button><button class="btn ghost" data-close type="button">Cerrar</button></div>`,
    (c, close) => {
      const modeInfo = () => { $('#gmodeinfo', c).textContent = cfg.mode === 'vidas' ? 'Como Piano Tiles, pero en tu piano real: las notas bajan con la música y si dejas pasar una, pierdes una vida. Con 3 perdidas se acaba. Si terminas, pasas al siguiente nivel, más rápido. Con micrófono, la música se oye mejor con audífonos.' : cfg.mode === 'ritmo' ? 'Las notas bajan a tempo: tócalas cuando lleguen a la línea roja.' : 'La app espera cada nota: ideal para aprender sin apuro.'; };
      modeInfo();
      onSeg(c, 'gmode', (x) => { cfg.mode = x; modeInfo(); });
      $('#gmus', c).onchange = (e) => { cfg.music = e.target.checked; S.settings.music = cfg.music; save(); };
      onSeg(c, 'ginput', (x) => { cfg.input = x; S.settings.input = x; save(); });
      $('#gtr', c).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cfg.tr = Number(b.dataset.v); $$('#gtr button', c).forEach((x) => x.classList.toggle('on', x === b)); });
      $('#gtempo', c).oninput = (e) => { cfg.tempo = Number(e.target.value); $('#gtv', c).textContent = `${cfg.tempo}% · ${Math.round(song.bpm * cfg.tempo / 100)} ppm`; };
      $('#goct', c).onchange = (e) => { cfg.octaveFree = e.target.checked; S.settings.octaveFree = cfg.octaveFree; save(); };
      $('#gdemo', c).onclick = () => {
        if (stopDemo) { stopDemo(); stopDemo = null; $('#gdemo', c).innerHTML = `${ICON.ear} Escuchar primero`; return; }
        const notes = parseSong(song.s); const spb = 60 / (song.bpm * cfg.tempo / 100); const t0 = A.now() + 0.1;
        notes.forEach((n) => A.note(n.m + cfg.tr, n.d * spb * 0.92, t0 + n.t * spb));
        $('#gdemo', c).innerHTML = `${ICON.stop} Detener`;
        const tm = setTimeout(() => { stopDemo = null; }, (notes.at(-1).t + 2) * spb * 1000);
        stopDemo = () => { clearTimeout(tm); A.out.gain.setValueAtTime(0, A.now()); setTimeout(() => A.out.gain.setValueAtTime(S.settings.volume, A.now()), 150); };
      };
      $('#gstart', c).onclick = () => { if (stopDemo) stopDemo(); close(); playGame(song, cfg); };
    });
  }

  // Acompañamiento: bajo y acordes elegidos según la melodía de cada compás
  function accompaniment(notes, meter, pickup, key) {
    const out = []; const end = notes.at(-1).t + notes.at(-1).d;
    const cands = [[0, 'M'], [5, 'M'], [7, 'M'], [9, 'm'], [2, 'm'], [0, 'm'], [4, 'm']].map(([r, q]) => { const root = (key + r) % 12; return { root, pcs: CHORDS[q].iv.map((x) => (root + x) % 12) }; });
    for (let b0 = pickup; b0 < end - 0.01; b0 += meter) {
      const inBar = notes.filter((n) => n.t >= b0 - 0.01 && n.t < b0 + meter - 0.01);
      let best = cands[0], bs = -1;
      cands.forEach((c, ci) => { const sc = inBar.reduce((a, n) => a + (c.pcs.includes(pc(n.m)) ? n.d * (Math.abs(n.t - b0) < 0.01 ? 2 : 1) : 0), 0) - ci * 0.05; if (sc > bs) { bs = sc; best = c; } });
      const ch = best.pcs.map((p) => { let m = 48 + p; if (m < 50) m += 12; return m; });
      for (let k = 0; k < meter; k++) {
        const t = b0 + k; if (t >= end) break;
        if (k === 0) out.push({ t, ms: [40 + ((best.root - 4 + 12) % 12)], d: meter * 0.9, v: 0.5, pcs: best.pcs, len: meter });
        else out.push({ t, ms: ch, d: 0.45, v: 0.22, pcs: best.pcs, len: 1 });
      }
    }
    return out;
  }
  function playGame(song, cfg) {
    const notes = parseSong(song.s).map((n, i) => ({ ...n, m: n.m + cfg.tr, i, res: null, wrong: [], dt: null, rt: null }));
    const spb = 60 / (song.bpm * cfg.tempo / 100);
    const flat = keyFlat(pc(song.key + cfg.tr));
    const minM = Math.min(...notes.map((n) => n.m)), maxM = Math.max(...notes.map((n) => n.m));
    let lo = 12 * Math.floor(minM / 12), hi = 12 * Math.ceil((maxM + 1) / 12);
    if (hi - lo < 12) hi = lo + 12;
    while (isBlack(hi)) hi++;
    const g = document.createElement('div'); g.className = 'game';
    g.innerHTML = `<div class="ghead"><button class="iconbtn" id="gx" type="button" aria-label="Salir">${ICON.back}</button><div class="t">${esc(song.n)} · ${esc(tonicName(pc(song.key + cfg.tr)))} · ${cfg.mode === 'espera' ? 'Aprender' : cfg.mode === 'vidas' ? `Piano Tiles · nivel ${cfg.level || 1}` : 'Desafío'}</div>
      ${cfg.mode === 'espera' ? `<button class="iconbtn" id="ghint" type="button" aria-label="Pista: escuchar la nota">${ICON.hint}</button>` : `<button class="iconbtn" id="gpause" type="button" aria-label="Pausa">${ICON.pause}</button>`}<button class="iconbtn" id="gre" type="button" aria-label="Reiniciar">${ICON.redo}</button></div>
      <div class="hud"><div><b id="hs">0</b><span>puntos</span></div><div><b id="hc">0</b><span>${cfg.mode === 'vidas' ? 'vidas' : 'racha'}</span></div><div><b id="ha">–</b><span>precisión</span></div><div><b id="hp">0/${notes.length}</b><span>notas</span></div></div>
      <div class="stage" id="gst"><canvas id="gc"></canvas>
        <div class="callout"><div class="box"><span>Toca</span><b id="cexp">–</b></div><div class="box heard"><span>${cfg.input === 'mic' ? 'Escucho' : 'Tocaste'}</span><b id="cheard">·</b></div></div>
        <div class="judge" id="gj"></div>${song.ly ? '<div class="lyric" id="gly" aria-live="polite"></div>' : ''}${cfg.input === 'mic' ? '<div class="meter" aria-hidden="true"><i id="gm"></i></div>' : ''}<div class="count" id="gcount"></div></div>
      <div class="gfoot" id="gkb"></div>`;
    document.body.appendChild(g);
    document.body.style.overflow = 'hidden';
    // A pantalla completa: sin barras del navegador, ideal con el celular de lado
    if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    const kb = keyboard($('#gkb', g), lo, hi, { labels: 'all', flat, sound: cfg.input === 'screen', onPress: (m) => { if (cfg.input === 'screen') onNote({ midi: m, time: A.now(), src: 'screen' }); } });
    const cv = $('#gc', g), ctx2 = cv.getContext('2d'); const stage = $('#gst', g);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let lanes = new Map(), W = 0, H = 0;
    const layout = () => {
      const r = stage.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
      const kr = kb.root.getBoundingClientRect();
      kb.keys.forEach((k, m) => { const b = k.getBoundingClientRect(); lanes.set(m, [b.left - kr.left, b.width]); });
    };
    const ro = new ResizeObserver(layout); ro.observe(stage);
    const syl = song.ly ? song.ly.split(/[\s-]+/).filter(Boolean).map((x) => x.replace(/_/g, ' ')) : [];
    const G = { i: 0, score: 0, combo: 0, maxCombo: 0, errors: 0, extra: 0, start: 0, view: -2, running: false, paused: false, pausedAt: 0, done: false, shownAt: 0, lastHit: -9, raf: 0, lives: cfg.mode === 'vidas' ? 3 : null, over: false, ai: 0, sounding: [] };
    const acc = cfg.mode !== 'espera' && cfg.music ? accompaniment(notes, song.meter, song.pickup || 0, pc(song.key + cfg.tr)) : null;
    const loseLife = () => {
      if (G.lives == null || G.done) return;
      G.lives--; hud(); stage.classList.remove('hurt'); void stage.offsetWidth; stage.classList.add('hurt');
      if (navigator.vibrate) navigator.vibrate(120);
      if (G.lives <= 0) { G.over = true; judge('¡Sin vidas!', '#ff6b5e'); if (A.out) { A.out.gain.setValueAtTime(0, A.now()); setTimeout(() => A.out.gain.setValueAtTime(S.settings.volume, A.now()), 400); } finish(); }
    };
    const lat = cfg.input === 'mic' ? S.settings.latency : cfg.input === 'midi' ? 0.015 : 0;
    const match = (m, e) => (cfg.octaveFree ? pc(m) === pc(e) : m === e);
    const judge = (txt, col) => { const j = $('#gj', g); j.textContent = txt; j.style.color = col; j.classList.add('show'); clearTimeout(j._t); j._t = setTimeout(() => j.classList.remove('show'), 550); };
    const hud = () => {
      $('#hs', g).textContent = G.score; $('#hc', g).textContent = G.lives != null ? '❤️'.repeat(Math.max(0, G.lives)) + '🤍'.repeat(3 - Math.max(0, G.lives)) : G.combo;
      const judged = notes.filter((n) => n.res).length; const hits = notes.filter((n) => n.res === 'hit').length;
      const att = cfg.mode === 'espera' ? hits + G.errors : judged;
      $('#ha', g).textContent = att ? Math.round((hits / att) * 100) + '%' : '–';
      $('#hp', g).textContent = `${hits}/${notes.length}`;
    };
    const expected = () => (cfg.mode === 'espera' ? notes[G.i] : notes.find((n) => !n.res && (n.t * spb + G.start) > A.now() - 0.3));
    const setExpected = () => {
      kb.clear('target'); const e = expected();
      $('#cexp', g).textContent = e ? nm(e.m, flat) : '¡Fin!';
      if (e) kb.set(e.m, 'target');
      if (syl.length) { const ly = $('#gly', g); ly.textContent = ''; if (e && syl[e.i] !== undefined) { const b = document.createElement('b'); b.textContent = syl[e.i]; ly.append((syl[e.i - 1] || '') + ' ', b, ' ' + (syl[e.i + 1] || '')); } }
    };
    let offInput = () => {};
    const onNote = (ev) => {
      if (G.done || G.paused || !G.running) { if (ev.midi) $('#cheard', g).textContent = nm(ev.midi, flat); return; }
      const m = ev.midi; Practice.touch();
      $('#cheard', g).textContent = nm(m, flat);
      if (cfg.mode === 'espera') {
        const e = notes[G.i]; if (!e) return;
        if (match(m, e.m)) {
          e.res = 'hit'; e.rt = A.now() - G.shownAt; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
          const first = !e.wrong.length;
          G.score += (first ? 100 : 50) + Math.min(G.combo, 20) * 5;
          judge(first ? (G.combo >= 5 ? `¡Racha ×${G.combo}!` : '¡Bien!') : 'Ahora sí', first ? '#4fd18b' : '#ffd166');
          kb.flash(m, 'good', 350); G.lastHit = A.now();
          G.i++; G.shownAt = A.now();
          if (G.i >= notes.length) finish(); else setExpected();
        } else {
          if (A.now() - G.lastHit < 0.18) return; // la nota anterior aún resuena
          e.wrong.push(m); G.errors++; G.combo = 0;
          judge(`Era ${nm(e.m, flat)}`, '#ff6b5e'); kb.flash(m, 'bad', 400);
        }
      } else {
        const tb = (ev.time - lat - G.start) / spb;
        const cands = notes.filter((n) => !n.res && Math.abs(tb - n.t) * spb <= 0.3);
        if (acc && cfg.input === 'mic' && !cands.some((n) => match(m, n.m))) {
          if (m < minM - 2) return;
          if (G.sounding.some((x) => ev.time >= x.a - 0.05 && ev.time <= x.b + 0.3 && x.pcs.includes(pc(m)))) return;
        }
        const ok = cands.filter((n) => match(m, n.m)).sort((a, b) => Math.abs(tb - a.t) - Math.abs(tb - b.t))[0];
        if (ok) {
          ok.res = 'hit'; ok.dt = (tb - ok.t) * spb; const a = Math.abs(ok.dt);
          const q = a < 0.08 ? ['¡Perfecto!', 300, '#4fd18b', 1] : a < 0.16 ? ['Bien', 200, '#a9e5bb', 0.8] : [ok.dt < 0 ? 'Antes' : 'Tarde', 100, '#ffd166', 0.5];
          ok.q = q[3]; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.score += q[1] + Math.min(G.combo, 30) * 5;
          judge(q[0], q[2]); kb.flash(m, 'good', 300);
        } else if (cands.length) {
          cands[0].wrong.push(m); G.errors++; G.combo = 0; judge(`Era ${nm(cands[0].m, flat)}`, '#ff6b5e'); kb.flash(m, 'bad', 350);
        } else { G.extra++; kb.flash(m, 'bad', 200); }
      }
      hud();
    };
    const meterEl = $('#gm', g);
    const startInput = async () => {
      if (cfg.input === 'screen') return true;
      try {
        offInput = await openInput(cfg.input, (e) => {
          if (e.type === 'frame') { if (meterEl) meterEl.style.height = Math.round(e.level * 100) + '%'; return; }
          if (e.type === 'note') onNote(e);
        });
        if (cfg.input === 'midi' && !Midi.count()) toast('No veo un piano MIDI conectado. Conéctalo por USB o elige otra entrada.');
        return true;
      } catch (err) {
        $('#gcount', g).innerHTML = '';
        sheet(`<h2>No puedo escucharte aquí</h2><p>${esc(inputError(cfg.input, err))}</p><p>Mientras tanto puedes jugar tocando las teclas de la pantalla.</p><div class="row"><button class="btn pri" id="useScr" type="button">Jugar con la pantalla</button><button class="btn" data-close type="button">Cerrar</button></div>`, (c, close) => {
          $('#useScr', c).onclick = () => { close(); exit(); playGame(song, { ...cfg, input: 'screen' }); };
        });
        return false;
      }
    };
    const begin = async () => {
      const ok = await startInput(); if (!ok) return;
      layout(); setExpected(); hud();
      const cd = $('#gcount', g);
      if (cfg.mode === 'espera') {
        let n = 3; cd.textContent = n;
        const it = setInterval(() => { n--; if (n <= 0) { clearInterval(it); cd.textContent = ''; G.running = true; G.shownAt = A.now(); } else cd.textContent = n; }, 600);
        G.view = notes[0].t - 3;
      } else {
        const lead = song.meter; G.start = A.now() + lead * spb + 0.3; G.running = true;
        for (let b = 0; b < lead; b++) {
          const at = G.start - (lead - b) * spb;
          if (cfg.input !== 'mic') A.click(b === 0, at);
          setTimeout(() => { cd.textContent = lead - b; }, (at - A.now()) * 1000);
        }
        setTimeout(() => { cd.textContent = ''; }, (G.start - A.now()) * 1000);
      }
      loop();
    };
    const pxPerBeat = () => clamp(H / (cfg.mode === 'espera' ? 6 : 5.5 * spb < 1.2 ? 6 : 5), 40, 160);
    function loop() {
      G.raf = requestAnimationFrame(loop);
      if (!W) return;
      const now = A.now();
      let beatNow;
      if (cfg.mode === 'espera') {
        const target = notes[Math.min(G.i, notes.length - 1)].t;
        G.view += (target - G.view) * 0.12; beatNow = G.view;
      } else {
        beatNow = G.paused ? (G.pausedAt - G.start) / spb : (now - G.start) / spb;
        if (!G.paused && G.running && !G.done) {
          for (const n of notes) if (!n.res && (beatNow - n.t) * spb > 0.3) { n.res = 'miss'; G.combo = 0; judge(G.lives != null ? '¡Se pasó! −1 ❤️' : 'Se pasó', '#ff6b5e'); hud(); loseLife(); if (G.done) break; }
          if (acc) while (G.ai < acc.length && G.start + acc[G.ai].t * spb < now + 0.5) {
            const e = acc[G.ai++]; const at = G.start + e.t * spb;
            if (at > now - 0.03) { e.ms.forEach((m) => A.note(m, e.d * spb, at, e.v)); G.sounding.push({ a: at, b: at + e.len * spb, pcs: e.pcs }); if (G.sounding.length > 8) G.sounding.shift(); }
          }
          setExpected();
          const last = notes.at(-1);
          if (beatNow > last.t + last.d + 1) finish();
        }
      }
      draw(beatNow);
    }
    function draw(beatNow) {
      const c = ctx2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const ppb = pxPerBeat(); const hitY = H - 6;
      // carriles de teclas negras
      lanes.forEach(([x, w], m) => { if (isBlack(m)) { c.fillStyle = '#ffffff08'; c.fillRect(x, 0, w, H); } });
      // líneas de compás
      const meter = song.meter, pick = song.pickup || 0;
      c.strokeStyle = '#ffffff1c'; c.lineWidth = 1;
      for (let b = Math.ceil((beatNow - 1 - pick) / meter) * meter + pick; b < beatNow + H / ppb; b += meter) {
        const y = hitY - (b - beatNow) * ppb; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
      }
      c.fillStyle = '#ff5a4e'; c.fillRect(0, hitY - 2, W, 3);
      c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
      for (const n of notes) {
        const y1 = hitY - (n.t - beatNow) * ppb; const y0 = y1 - Math.max(18, n.d * ppb - 4);
        if (y1 < -10 || y0 > H) continue;
        const ln = lanes.get(n.m); if (!ln) continue;
        const [x, w] = ln; const pad = isBlack(n.m) ? 1 : 3;
        let col = S.settings.colors ? pcColor(n.m) : '#e9e2d4';
        if (n.res === 'hit') col = '#4fd18b'; else if (n.res === 'miss') col = '#6b3a3a';
        const isCur = cfg.mode === 'espera' && n.i === G.i;
        c.globalAlpha = n.res === 'hit' ? 0.55 : 1;
        c.fillStyle = col; roundRect(c, x + pad, y0, w - pad * 2, y1 - y0, 7); c.fill();
        if (isCur) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
        c.globalAlpha = 1;
        if (y1 - y0 > 18) { c.fillStyle = n.res === 'miss' ? '#fff' : '#16131a'; c.fillText(nm(n.m, flat), x + w / 2, y1 - 4); }
      }
    }
    function roundRect(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function finish() {
      if (G.done) return; G.done = true; kb.clear('target');
      setTimeout(() => { offInput(); offInput = () => {}; results(); }, 500);
    }
    function results() {
      const hits = notes.filter((n) => n.res === 'hit');
      const total = notes.length;
      let acc;
      if (cfg.mode === 'espera') acc = hits.length / Math.max(1, hits.length + G.errors);
      else acc = notes.reduce((a, n) => a + (n.res === 'hit' ? n.q : 0), 0) / total;
      const st = acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : acc >= 0.5 ? 1 : 0;
      const fb = feedback(acc, hits);
      const pr = P(); const prev = pr.best[song.id];
      const rec = !prev || G.score > prev.score;
      if (rec) pr.best[song.id] = { score: G.score, stars: Math.max(st, prev ? prev.stars : 0), acc: Math.round(acc * 100), date: today() };
      else pr.best[song.id].stars = Math.max(prev.stars, st);
      award(G.score / 25);
      if (cfg.lesson && st >= 2) markLesson(cfg.lesson);
      save();
      // errores por nota
      const byNote = {};
      notes.forEach((n) => { if (!n.res) return; const k = nm(n.m, flat); byNote[k] = byNote[k] || { ok: 0, bad: 0 }; if (n.res === 'hit' && !n.wrong.length) byNote[k].ok++; else byNote[k].bad += Math.max(1, n.wrong.length); });
      const rows = Object.entries(byNote).sort((a, b) => b[1].bad - a[1].bad).slice(0, 6);
      // El Profe IA aprende de esta partida
      const hist = AI.history(song.id); const last = hist[hist.length - 1];
      notes.forEach((n) => { if (n.res) AI.obs('nota:' + SOL[pc(n.m)], n.res === 'hit' && !n.wrong.length); });
      if (cfg.mode !== 'espera') { const ts = hits.filter((n) => n.dt != null).map((n) => n.dt); if (ts.length >= 4) AI.timing(Math.round((ts.reduce((a, b) => a + b, 0) / ts.length) * 1000)); }
      const mal = Object.entries(byNote).filter(([, r]) => r.bad).sort((a, b) => b[1].bad - a[1].bad).slice(0, 3).map(([k]) => k).join(', ');
      AI.log({ t: song.n, song: song.id, acc: Math.round(acc * 100), mal, mode: cfg.mode });
      if (!G.over) AI.ach('primera', 'Tocaste tu primera canción completa');
      if (st === 3) AI.ach('3e:' + song.id, `Tres estrellas en «${song.n}»`);
      if (song.cat === 'infantil' && st >= 2) AI.ach('infantil:' + song.id, `Ya tocas «${song.n}»`);
      let profe = '';
      if (last) { const d = Math.round(acc * 100) - last.acc; profe = d > 0 ? `Subiste ${d} puntos de precisión desde tu intento anterior (${last.acc}%). ¡Eso es aprender!` : d < 0 ? `Hoy bajaste ${-d} puntos respecto a la vez anterior: baja el tempo al 70% y prueba de nuevo, sin apuro.` : 'Igual que tu intento anterior: practica solo el compás más difícil y vuelve a intentarlo.'; }
      else profe = 'Primera vez con esta canción: ya la registré para ver cómo avanzas.';
      const wk = AI.weak(1)[0]; if (wk) profe += ` En general, lo que más te cuesta es ${AI.label(wk[0])}.`;
      const b2 = AI.bias(); if (cfg.mode !== 'espera' && Math.abs(b2) > 45) profe += ` Tiendes a tocar ${b2 < 0 ? 'antes' : 'después'} del pulso.`;
      sheet(`<div class="result"><div class="bigstars">${'★'.repeat(st)}<span class="off">${'★'.repeat(3 - st)}</span></div>
        <h2>${G.over ? '¡Se acabaron las vidas!' : cfg.mode === 'vidas' ? `¡Nivel ${cfg.level || 1} superado!` : st === 3 ? '¡Excelente!' : st === 2 ? '¡Muy bien!' : st === 1 ? '¡Buen intento!' : 'Sigue practicando'}</h2>
        <p class="mute" style="text-align:center">${esc(song.n)} · ${esc(tonicName(pc(song.key + cfg.tr)))} · ${cfg.tempo}%${rec ? ' · <b style="color:var(--red)">¡Nuevo récord!</b>' : ''}</p>
        <div class="statgrid"><div><b>${Math.round(acc * 100)}%</b><span>precisión</span></div><div><b>${G.score}</b><span>puntos</span></div><div><b>${G.maxCombo}</b><span>mejor racha</span></div></div>
        <h3>Lo bueno</h3><ul class="fb">${fb.good.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>Terminaste la canción: ¡eso ya es avanzar!</li>'}</ul>
        ${fb.bad.length ? `<h3>Para mejorar</h3><ul class="fb bad">${fb.bad.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <h3>Nota por nota</h3><div class="notebars">${rows.map(([k, r]) => `<div class="nr"><span>${esc(k)}</span><div class="bar"><i style="width:${Math.round((r.ok / Math.max(1, r.ok + r.bad)) * 100)}%;background:var(--ok)"></i></div><span>${r.bad ? r.bad + ' ✗' : '✓'}</span></div>`).join('')}</div>
        <div class="profe" style="margin:14px 0">${FACE}<div class="bubble">${esc(profe)}<br><button class="btn sm" id="rprofe" type="button" style="margin-top:8px">Ver mi plan con el Profe</button></div></div>
        <h3>Siguiente paso</h3><ul class="fb tip">${fb.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="row"><button class="btn pri big" id="ragain" type="button">${ICON.redo} Otra vez</button><button class="btn" id="rnext" type="button">${esc(fb.nextLabel)}</button><button class="btn ghost" id="rexit" type="button">Salir</button></div></div>`,
      (c, close) => {
        $('#ragain', c).onclick = () => { close(); exit(); playGame(song, cfg); };
        $('#rnext', c).onclick = () => { close(); exit(); playGame(song, fb.nextCfg); };
        $('#rexit', c).onclick = () => { close(); exit(); render(); };
        $('#rprofe', c).onclick = () => { close(); exit(); go('profe'); };
      });
    }
    function feedback(acc, hits) {
      const good = [], bad = [], tips = [];
      const total = notes.length; const clean = notes.filter((n) => n.res === 'hit' && !n.wrong.length).length;
      if (clean >= total * 0.8) good.push(`Tocaste ${clean} de ${total} notas correctas a la primera.`);
      else if (hits.length) good.push(`Lograste ${hits.length} de ${total} notas.`);
      if (G.maxCombo >= 8) good.push(`Racha de ${G.maxCombo} notas seguidas sin error: buena concentración.`);
      // compases con problemas
      const meter = song.meter, pk = song.pickup || 0;
      const bar = (n) => (n.t < pk ? 0 : Math.floor((n.t - pk) / meter) + 1);
      const barErr = {};
      notes.forEach((n) => { const e = n.wrong.length + (n.res === 'miss' ? 1 : 0); if (e) barErr[bar(n)] = (barErr[bar(n)] || 0) + e; });
      const worst = Object.entries(barErr).sort((a, b) => b[1] - a[1]);
      if (worst.length) {
        const b = Number(worst[0][0]);
        bad.push(`${b === 0 ? 'La anacrusa (inicio)' : `El compás ${b}`} tuvo más errores (${worst[0][1]}). Practícalo solo, lento, 3 veces seguidas sin error, y luego únelo al compás siguiente.`);
      } else good.push('Ningún compás con errores.');
      // confusiones
      const conf = {};
      notes.forEach((n) => n.wrong.forEach((w) => { const k = `${nm(w, flat)}→${nm(n.m, flat)}`; conf[k] = (conf[k] || 0) + 1; }));
      const topC = Object.entries(conf).sort((a, b) => b[1] - a[1])[0];
      if (topC) {
        const [played, wanted] = topC[0].split('→');
        const near = notes.some((n) => n.wrong.some((w) => Math.abs(pc(w) - pc(n.m)) <= 2 || Math.abs(pc(w) - pc(n.m)) >= 10));
        bad.push(`Tocaste ${played} cuando iba ${wanted} (${topC[1]} ${topC[1] > 1 ? 'veces' : 'vez'}).${near ? ' Son teclas vecinas: revisa la digitación y deja cada dedo sobre su tecla.' : ''}`);
      }
      if (cfg.mode !== 'espera') {
        const ts = hits.map((n) => n.dt);
        const perfect = hits.filter((n) => n.q === 1).length;
        if (ts.length > 3) {
          const mean = ts.reduce((a, b) => a + b, 0) / ts.length;
          const sd = Math.sqrt(ts.reduce((a, b) => a + (b - mean) ** 2, 0) / ts.length);
          if (perfect >= hits.length * 0.6) good.push(`Pulso muy estable: ${perfect} notas justo a tiempo.`);
          if (mean < -0.05) bad.push(`Tiendes a adelantarte (${Math.round(-mean * 1000)} ms en promedio). Cuenta en voz alta y escucha el metrónomo antes de tocar.`);
          else if (mean > 0.05) bad.push(`Llegas algo tarde (${Math.round(mean * 1000)} ms en promedio). Mira una nota por adelantado mientras tocas.`);
          else good.push('En promedio llegas a tiempo, ni antes ni después.');
          if (sd > 0.11) bad.push('El pulso varía bastante entre notas: practica con metrónomo y sube el tempo poco a poco.');
        }
        const miss = notes.filter((n) => n.res === 'miss').length;
        if (miss > total * 0.2) bad.push(`${miss} notas pasaron sin tocarse. Baja el tempo: la precisión va antes que la velocidad.`);
      } else {
        const rts = hits.map((n) => n.rt).filter((x) => x > 0 && x < 20);
        if (rts.length > 3) {
          const avg = rts.reduce((a, b) => a + b, 0) / rts.length;
          if (avg < 1.2) good.push(`Respondes rápido: ${avg.toFixed(1).replace('.', ',')} s por nota en promedio.`);
          else bad.push(`Tardas ${avg.toFixed(1).replace('.', ',')} s por nota en promedio: repasa los nombres de las notas en «Leer notas».`);
        }
      }
      if (G.extra > 3) bad.push(`Se escucharon ${G.extra} notas de más. Levanta bien los dedos que no tocan.`);
      // siguiente paso
      let nextCfg = { ...cfg }, nextLabel;
      if (acc >= 0.9) {
        if (cfg.mode === 'espera') { tips.push('Ya dominas las notas. Ahora prueba el modo Desafío para trabajar el ritmo.'); nextCfg = { ...cfg, mode: 'ritmo', tempo: 70 }; nextLabel = 'Desafío al 70%'; }
        else if (cfg.tempo < 100) { tips.push(`Sube el tempo al ${cfg.tempo + 10}%.`); nextCfg = { ...cfg, tempo: cfg.tempo + 10 }; nextLabel = `Tempo ${cfg.tempo + 10}%`; }
        else { const nt = cfg.tr === 7 ? 5 : 7; tips.push(`Tócala en ${tonicName(pc(song.key + nt))} mayor para dominar otra tonalidad.`); nextCfg = { ...cfg, tr: nt }; nextLabel = `En ${tonicName(pc(song.key + nt))}`; }
      } else if (acc >= 0.6) {
        tips.push('Repite una vez más concentrándote en el compás señalado.');
        if (cfg.mode === 'ritmo') { nextCfg = { ...cfg, tempo: Math.max(40, cfg.tempo - 10) }; nextLabel = `Más lento (${Math.max(40, cfg.tempo - 10)}%)`; } else nextLabel = 'Repetir';
      } else {
        tips.push('Divide la canción en frases cortas y aprende una por día.');
        if (cfg.mode === 'ritmo') { tips.push('Vuelve al modo Aprender, que espera cada nota.'); nextCfg = { ...cfg, mode: 'espera' }; nextLabel = 'Modo Aprender'; } else nextLabel = 'Repetir';
      }
      if (cfg.mode === 'vidas') {
        if (G.over) { const reach = notes.filter((n) => n.res).length; bad.unshift(`Llegaste hasta la nota ${reach} de ${total}.`); nextCfg = { ...cfg, tempo: Math.max(50, cfg.tempo - 10) }; nextLabel = `Más lento (${Math.max(50, cfg.tempo - 10)}%)`; }
        else { good.unshift(`¡Terminaste con ${G.lives} ${G.lives === 1 ? 'vida' : 'vidas'}!`); nextCfg = { ...cfg, tempo: Math.min(170, cfg.tempo + 10), level: (cfg.level || 1) + 1 }; nextLabel = `Nivel ${(cfg.level || 1) + 1}: más rápido`; }
      }
      tips.push('Recuerda: dedos curvos, muñeca suelta y hombros relajados.');
      return { good, bad, tips, nextCfg, nextLabel: nextLabel || 'Repetir' };
    }
    function exit() {
      cancelAnimationFrame(G.raf); ro.disconnect(); offInput(); offInput = () => {};
      g.remove(); document.body.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      removeEventListener('hashchange', exitOnNav);
    }
    const exitOnNav = () => exit();
    addEventListener('hashchange', exitOnNav);
    $('#gx', g).onclick = () => { exit(); };
    $('#gre', g).onclick = () => { exit(); playGame(song, cfg); };
    $('#ghint', g) && ($('#ghint', g).onclick = () => { const e = notes[G.i]; if (!e) return; Ear.ignoreUntil = A.now() + 1.3; A.note(e.m, 0.9); kb.flash(e.m, 'heard', 900); });
    $('#gpause', g) && ($('#gpause', g).onclick = () => {
      if (!G.running || G.done) return;
      if (!G.paused) { G.paused = true; G.pausedAt = A.now(); $('#gcount', g).textContent = 'Pausa'; }
      else { G.start += A.now() - G.pausedAt + 2 * spb; G.paused = false; let n = 2; $('#gcount', g).textContent = n; const it = setInterval(() => { n--; $('#gcount', g).textContent = n > 0 ? n : ''; if (n <= 0) clearInterval(it); }, spb * 1000); }
    });
    begin();
  }

  // ───────────────────────── OÍDO ─────────────────────────
  routes.oido = (v, prm) => {
    const st = { mode: prm.mode || (stageOf(P().age) === 0 ? 'altura' : 'nota'), level: prm.level || 1, q: 0, ok: 0, cur: null, answered: false };
    const ROUND = 10;
    v.innerHTML = `<div class="wrap"><h1>Entrenar el oído</h1>
      <p class="mute">Escucha, canta y responde. 10 preguntas por ronda.</p>
      ${seg('omode', [['altura', 'Agudo o grave'], ['nota', '¿Qué nota?'], ['intervalo', 'Intervalos'], ['acorde', 'Acordes']], st.mode)}
      <div class="row" style="margin:10px 0" id="olvlw"></div>
      <div class="card" style="margin-top:12px"><div class="row between"><span class="pill" id="oprog"></span><span id="oscore" class="pill red"></span></div>
        <p id="oq" style="font-size:19px;font-weight:800;margin:14px 0 6px"></p>
        <div class="row"><button class="btn pri big" id="oplay" type="button">${ICON.play} Escuchar</button><button class="btn" id="onext" type="button" hidden>Siguiente</button></div>
        <div class="feedback" id="ofb"></div><div id="oans"></div></div></div>`;
    const lvlNames = { altura: null, nota: ['Do a Sol', 'Teclas blancas', 'Todas (cromático)'], intervalo: ['3.ª, 5.ª y 8.ª', '+ 2.ª, 4.ª y 6.ª', 'Todos'], acorde: ['Mayor y menor', '+ disminuido y aumentado', '+ séptimas'] };
    const lvlUI = () => {
      const ln = lvlNames[st.mode]; $('#olvlw', v).innerHTML = ln ? seg('olvl', ln.map((n, i) => [i + 1, n]), st.level) : '';
      if (ln) onSeg(v, 'olvl', (x) => { st.level = Number(x); reset(); });
    };
    const reset = () => { st.q = 0; st.ok = 0; next(); };
    function gen() {
      if (st.mode === 'altura') { const a = 48 + rnd(24); let b = a + (rnd(2) ? 1 : -1) * (3 + rnd(9)); return { a, b, ans: b > a ? 'agudo' : 'grave' }; }
      if (st.mode === 'nota') { const pool = st.level === 1 ? [0, 2, 4, 5, 7] : st.level === 2 ? [0, 2, 4, 5, 7, 9, 11] : [...Array(12).keys()]; const x = AI.pick(pool.filter((n) => n !== 0 || rnd(3) === 0), (n) => 'oido:nota:' + SOL[n]); return { m: 60 + x, ans: x }; }
      if (st.mode === 'intervalo') { const pool = st.level === 1 ? [4, 7, 12] : st.level === 2 ? [2, 4, 5, 7, 9, 12] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; const s = AI.pick(pool, (x) => 'oido:intervalo:' + INTERVALS.find((i) => i.s === x).n); return { a: 55 + rnd(10), s, ans: s }; }
      const pool = st.level === 1 ? ['M', 'm'] : st.level === 2 ? ['M', 'm', 'dim', 'aug'] : ['M', 'm', 'dim', 'aug', '7', 'maj7', 'm7'];
      const c = AI.pick(pool, (x) => 'oido:acorde:' + CHORDS[x].n); return { r: 55 + rnd(8), c, ans: c };
    }
    function playQ() {
      const q = st.cur; const t = A.now() + 0.05; Practice.touch();
      if (st.mode === 'altura') { A.note(q.a, 0.8, t); A.note(q.b, 0.8, t + 0.9); }
      if (st.mode === 'nota') { A.note(60, 0.7, t); A.note(q.m, 1, t + 1.1); }
      if (st.mode === 'intervalo') { A.note(q.a, 0.7, t); A.note(q.a + q.s, 0.9, t + 0.8); }
      if (st.mode === 'acorde') { const ms = CHORDS[q.c].iv.map((x) => q.r + x); A.chord(ms, 1.5, t); }
    }
    function next() {
      if (st.q >= ROUND) return endRound();
      st.cur = gen(); st.answered = false; st.q++;
      $('#oprog', v).textContent = `Pregunta ${st.q} de ${ROUND}`; $('#oscore', v).textContent = `${st.ok} aciertos`;
      $('#ofb', v).textContent = ''; $('#ofb', v).className = 'feedback'; $('#onext', v).hidden = true;
      const ans = $('#oans', v);
      if (st.mode === 'altura') { $('#oq', v).textContent = 'La segunda nota, ¿es más aguda o más grave que la primera?'; ans.innerHTML = `<div class="answers"><button data-a="agudo">Más aguda ↑</button><button data-a="grave">Más grave ↓</button></div>`; }
      if (st.mode === 'nota') { $('#oq', v).textContent = 'Primero suena Do. ¿Qué nota suena después? Respóndela en el teclado.'; ans.innerHTML = '<div class="kbwrap" id="okb"></div>'; const kb = keyboard($('#okb', v), 60, 71, { labels: st.level < 3 ? 'white' : 'all', onPress: (m) => answer(pc(m), m) }); kb.root.style.height = '170px'; st.kb = kb; }
      if (st.mode === 'intervalo') { $('#oq', v).textContent = '¿Qué intervalo escuchas?'; const pool = st.level === 1 ? [4, 7, 12] : st.level === 2 ? [2, 4, 5, 7, 9, 12] : INTERVALS.map((i) => i.s); ans.innerHTML = `<div class="answers">${pool.map((s) => `<button data-a="${s}">${esc(INTERVALS.find((i) => i.s === s).n)}</button>`).join('')}</div>`; }
      if (st.mode === 'acorde') { $('#oq', v).textContent = '¿Qué tipo de acorde es?'; const pool = st.level === 1 ? ['M', 'm'] : st.level === 2 ? ['M', 'm', 'dim', 'aug'] : ['M', 'm', 'dim', 'aug', '7', 'maj7', 'm7']; ans.innerHTML = `<div class="answers">${pool.map((c) => `<button data-a="${c}">${esc(CHORDS[c].n)}</button>`).join('')}</div>`; }
      $$('.answers button', ans).forEach((b) => b.addEventListener('click', () => answer(b.dataset.a, null, b)));
      setTimeout(playQ, 250);
    }
    function answer(a, m, btn) {
      if (st.answered) return; st.answered = true;
      const ok = String(a) === String(st.cur.ans);
      if (ok) st.ok++;
      const fbEl = $('#ofb', v); fbEl.className = 'feedback ' + (ok ? 'ok' : 'no');
      let right = '';
      if (st.mode === 'altura') right = st.cur.ans === 'agudo' ? 'más aguda' : 'más grave';
      if (st.mode === 'nota') { right = nm(st.cur.m); if (st.kb) { st.kb.flash(st.cur.m, 'good', 1500); if (!ok && m) st.kb.flash(m, 'bad', 1500); } }
      if (st.mode === 'intervalo') right = INTERVALS.find((i) => i.s === st.cur.s).n;
      if (st.mode === 'acorde') right = CHORDS[st.cur.c].n;
      AI.obs(st.mode === 'altura' ? 'oido:altura' : st.mode === 'nota' ? 'oido:nota:' + SOL[st.cur.ans] : st.mode === 'intervalo' ? 'oido:intervalo:' + right : 'oido:acorde:' + right, ok);
      fbEl.textContent = ok ? `¡Correcto! ${right}.` : `Era ${right}. Escúchalo otra vez.`;
      if (btn) btn.classList.add(ok ? 'ok' : 'no');
      $$('.answers button', v).forEach((b) => { if (b.dataset.a === String(st.cur.ans)) b.classList.add('ok'); });
      $('#oscore', v).textContent = `${st.ok} aciertos`;
      $('#onext', v).hidden = false;
      Practice.touch();
    }
    function endRound() {
      const key = st.mode + st.level; const p = P(); p.ear[key] = Math.max(p.ear[key] || 0, st.ok); award(st.ok * 3);
      AI.log({ t: 'Oído: ' + ({ altura: 'agudo o grave', nota: '¿qué nota?', intervalo: 'intervalos', acorde: 'acordes' })[st.mode] + ' nivel ' + st.level, acc: st.ok * 10 });
      if (st.ok === ROUND) AI.ach('oido10:' + key, 'Ronda perfecta de oído (' + st.mode + ')');
      if (prm.lesson && st.ok >= 7) markLesson(prm.lesson);
      save();
      $('#oq', v).textContent = `Ronda terminada: ${st.ok} de ${ROUND}.`;
      $('#oans', v).innerHTML = `<p>${st.ok >= 9 ? '¡Oído de músico! Sube de nivel.' : st.ok >= 7 ? 'Muy bien. Una ronda más y pasa al siguiente nivel.' : 'Canta cada sonido antes de responder: la voz entrena el oído.'}</p><button class="btn pri" id="oagain" type="button">Otra ronda</button>`;
      $('#oagain', v).onclick = reset; $('#onext', v).hidden = true; $('#ofb', v).textContent = '';
    }
    onSeg(v, 'omode', (x) => { st.mode = x; st.level = 1; lvlUI(); reset(); });
    $('#oplay', v).onclick = playQ; $('#onext', v).onclick = next;
    lvlUI(); next();
  };

  // ───────────────────────── RITMO ─────────────────────────
  const RUNITS = {
    q: { b: 1, syl: 'ta', notes: [0] }, e2: { b: 1, syl: 'ti-ti', notes: [0, 0.5] }, h: { b: 2, syl: 'ta-a', notes: [0] }, qr: { b: 1, syl: 'sh', notes: [] },
    w: { b: 4, syl: 'ta-a-a-a', notes: [0] }, hd: { b: 3, syl: 'ta-a-a', notes: [0] }, s4: { b: 1, syl: 'ti-ka-ti-ka', notes: [0, 0.25, 0.5, 0.75] }, qde: { b: 2, syl: 'ta-i-ti', notes: [0, 1.5] },
  };
  const RLEVELS = [['q', 'e2'], ['q', 'e2', 'h', 'qr'], ['q', 'e2', 'h', 'qr', 'w', 'hd'], ['q', 'e2', 'h', 'qr', 's4', 'qde', 'hd']];
  function genBar(units) {
    const out = []; let left = 4;
    while (left > 0) { const opts = units.filter((u) => RUNITS[u].b <= left && !(u === 'qr' && out.at(-1) === 'qr')); const u = pick(opts); out.push(u); left -= RUNITS[u].b; }
    if (out.every((u) => u === 'qr')) out[0] = 'q';
    return out;
  }
  function rhythmSVG(bars) {
    const all = bars.flat(); const W = 40 + bars.length * 8 + all.reduce((a, u) => a + Math.max(52, RUNITS[u].b * 48) , 0);
    const y = 60; let x = 16; let s = `<svg class="staff" viewBox="0 0 ${W} 110" style="min-width:${Math.round(W * 0.95)}px" role="img" aria-label="Patrón rítmico"><line x1="6" x2="${W - 6}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="1.2"/>`;
    const head = (cx, hollow) => `<ellipse cx="${cx}" cy="${y}" rx="7.5" ry="5.4" transform="rotate(-20 ${cx} ${y})" fill="${hollow ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="2"/>`;
    const stem = (cx) => `<line x1="${cx + 6.6}" x2="${cx + 6.6}" y1="${y - 2}" y2="${y - 38}" stroke="currentColor" stroke-width="2"/>`;
    const lab = (cx, t) => `<text x="${cx}" y="${y + 34}" text-anchor="middle" font-size="15" font-family="Nunito,sans-serif" font-weight="800" fill="currentColor">${t}</text>`;
    bars.forEach((bar, bi) => {
      bar.forEach((u) => {
        const w = Math.max(52, RUNITS[u].b * 48); const cx = x + 14;
        if (u === 'q') s += head(cx) + stem(cx);
        if (u === 'h') s += head(cx, true) + stem(cx);
        if (u === 'w') s += head(cx, true);
        if (u === 'hd') s += head(cx, true) + stem(cx) + `<circle cx="${cx + 14}" cy="${y - 3}" r="2.6" fill="currentColor"/>`;
        if (u === 'qr') s += `<text x="${cx - 6}" y="${y + 14}" font-size="34" fill="currentColor" font-family="${'Noto Music'}">𝄽</text>`;
        if (u === 'e2' || u === 's4') {
          const n = u === 'e2' ? 2 : 4; const gap = u === 'e2' ? 22 : 12;
          for (let i = 0; i < n; i++) s += head(cx + i * gap) + stem(cx + i * gap);
          s += `<rect x="${cx + 5.6}" y="${y - 40}" width="${(n - 1) * gap + 2}" height="5" fill="currentColor"/>`;
          if (n === 4) s += `<rect x="${cx + 5.6}" y="${y - 32}" width="${(n - 1) * gap + 2}" height="4" fill="currentColor"/>`;
        }
        if (u === 'qde') { s += head(cx) + stem(cx) + `<circle cx="${cx + 14}" cy="${y - 3}" r="2.6" fill="currentColor"/>` + head(cx + 40) + stem(cx + 40) + `<path d="M${cx + 46.6} ${y - 38} q10 8 6 20" stroke="currentColor" stroke-width="2.4" fill="none"/>`; }
        s += lab(cx + (u === 'e2' ? 11 : u === 's4' ? 18 : 0), RUNITS[u].syl);
        x += w;
      });
      if (bi < bars.length - 1) { s += `<line x1="${x}" x2="${x}" y1="${y - 24}" y2="${y + 24}" stroke="currentColor" stroke-width="1.5"/>`; x += 8; }
    });
    s += `<line x1="${W - 14}" x2="${W - 14}" y1="${y - 24}" y2="${y + 24}" stroke="currentColor" stroke-width="1.5"/><line x1="${W - 9}" x2="${W - 9}" y1="${y - 24}" y2="${y + 24}" stroke="currentColor" stroke-width="4"/>`;
    return s + '</svg>';
  }
  routes.ritmo = (v, prm) => {
    const st = { level: prm.level || Math.min(4, stageOf(P().age) + 1), bpm: 72, bars: null, onsets: [], taps: [], rec: false, t0: 0, useMic: false };
    v.innerHTML = `<div class="wrap"><h1>Ritmo</h1><p class="mute">Sílabas rítmicas del método Kodály. Escucha el patrón, luego tócalo con palmas en la pantalla o en tu piano.</p>
      ${seg('rlvl', [[1, 'Nivel 1'], [2, 'Nivel 2'], [3, 'Nivel 3'], [4, 'Nivel 4']], st.level)}
      <div class="card" style="margin-top:12px"><div id="rsvg" class="scroll"></div>
        <div class="row between"><label class="f" style="flex:1;min-width:200px"><span>Tempo: <b id="rbv">${st.bpm}</b> ppm</span><input type="range" id="rbpm" min="50" max="120" step="2" value="${st.bpm}"></label><label class="switch">Usar mi piano (micrófono) <input type="checkbox" id="rmic"></label></div>
        <div class="beats" id="rbeats">${'<i></i>'.repeat(4)}</div>
        <div class="row"><button class="btn" id="rlisten" type="button">${ICON.ear} Escuchar</button><button class="btn pri" id="rgo" type="button">${ICON.play} Tocar</button><button class="btn ghost" id="rnew" type="button">Nuevo patrón</button></div>
        <button class="pad" id="rpad" type="button" style="margin-top:14px">Toca aquí</button>
        <div class="timeline" id="rtl" aria-hidden="true"></div><div class="feedback" id="rfb"></div></div></div>`;
    const timers = []; let offMic = () => {};
    const newPattern = () => { st.bars = [genBar(RLEVELS[st.level - 1]), genBar(RLEVELS[st.level - 1])]; $('#rsvg', v).innerHTML = rhythmSVG(st.bars); $('#rtl', v).innerHTML = ''; $('#rfb', v).textContent = ''; computeOnsets(); };
    const computeOnsets = () => { st.onsets = []; let b = 0; st.bars.flat().forEach((u) => { RUNITS[u].notes.forEach((o) => st.onsets.push(b + o)); b += RUNITS[u].b; }); };
    const spb = () => 60 / st.bpm;
    const beatsUI = (startAt, count) => { const dots = $$('#rbeats i', v); for (let i = 0; i < count; i++) { const at = startAt + i * spb(); timers.push(setTimeout(() => { dots.forEach((d, j) => { d.classList.toggle('on', j === i % 4); d.classList.toggle('acc', j === 0); }); }, (at - A.now()) * 1000)); } timers.push(setTimeout(() => dots.forEach((d) => d.classList.remove('on')), (startAt + count * spb() - A.now()) * 1000)); };
    const listen = () => { Practice.touch(); const t0 = A.now() + 0.4; for (let i = 0; i < 4; i++) A.click(i === 0, t0 + i * spb(), true); const s = t0 + 4 * spb(); st.onsets.forEach((o) => A.note(72, 0.18, s + o * spb(), 0.7)); for (let i = 0; i < 8; i++) A.click(i % 4 === 0, s + i * spb(), true); beatsUI(t0, 12); };
    const go2 = async () => {
      if (st.rec) return; Practice.touch();
      if (st.useMic && !Ear.on) { try { await Ear.start(); offMic = Ear.sub((e) => { if (e.type === 'note') tap(e.time - S.settings.latency); }); } catch (err) { toast(inputError('mic', err)); $('#rmic', v).checked = false; st.useMic = false; } }
      st.taps = []; $('#rtl', v).innerHTML = ''; $('#rfb', v).textContent = 'Escucha 4 tiempos y entra…';
      const t0 = A.now() + 0.4; for (let i = 0; i < 4; i++) A.click(i === 0, t0 + i * spb());
      st.t0 = t0 + 4 * spb(); st.rec = true;
      if (!st.useMic) for (let i = 0; i < 8; i++) A.click(i % 4 === 0, st.t0 + i * spb(), true);
      beatsUI(t0, 12);
      timers.push(setTimeout(grade, (st.t0 + 8 * spb() + 0.4 - A.now()) * 1000));
    };
    const tap = (t = A.now()) => { if (!st.rec) { A.note(72, 0.15); return; } st.taps.push((t - st.t0) / spb()); if (!st.useMic) A.note(72, 0.12, 0, 0.6); };
    function grade() {
      st.rec = false;
      const tol = 0.17 / spb(); const used = new Set(); let ok = 0; let early = 0, late = 0;
      const marks = st.onsets.map((o) => { let bi = -1, bd = 9; st.taps.forEach((t, i) => { if (!used.has(i) && Math.abs(t - o) < bd) { bd = Math.abs(t - o); bi = i; } }); const hit = bi >= 0 && bd <= tol; if (hit) { used.add(bi); ok++; const d = st.taps[bi] - o; if (d < -0.05 / spb()) early++; else if (d > 0.05 / spb()) late++; } return hit; });
      const extra = st.taps.length - used.size;
      const tl = $('#rtl', v);
      tl.innerHTML = st.onsets.map((o, i) => `<i style="left:${(o / 8) * 96 + 2}%;background:${marks[i] ? 'var(--ok)' : 'var(--bad)'}"></i>`).join('') + st.taps.map((t, i) => `<u class="${used.has(i) ? 'ok' : 'no'}" style="left:${clamp((t / 8) * 96 + 2, 0, 100)}%"></u>`).join('');
      const pct = Math.round((ok / st.onsets.length) * 100) - extra * 5;
      const fb = $('#rfb', v); fb.className = 'feedback ' + (pct >= 80 ? 'ok' : 'no');
      fb.textContent = `${Math.max(0, pct)}% · ${ok}/${st.onsets.length} golpes a tiempo${extra > 0 ? ` · ${extra} de más` : ''}${early > late + 1 ? ' · te adelantas un poco' : late > early + 1 ? ' · te atrasas un poco' : ''}`;
      const p = P(); p.rhythm[st.level] = Math.max(p.rhythm[st.level] || 0, pct); award(Math.max(0, pct) / 10);
      AI.obs('ritmo:' + st.level, pct >= 80); AI.log({ t: 'Ritmo nivel ' + st.level, acc: Math.max(0, pct) });
      if (pct >= 100) AI.ach('ritmo100:' + st.level, 'Ritmo perfecto en el nivel ' + st.level);
      if (prm.lesson && pct >= 80) markLesson(prm.lesson);
      save();
    }
    const pad = $('#rpad', v);
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
    const onKey = (e) => { if (e.code === 'Space' && !e.repeat && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); tap(); } };
    addEventListener('keydown', onKey);
    onSeg(v, 'rlvl', (x) => { st.level = Number(x); newPattern(); });
    $('#rbpm', v).oninput = (e) => { st.bpm = Number(e.target.value); $('#rbv', v).textContent = st.bpm; };
    $('#rmic', v).onchange = (e) => { st.useMic = e.target.checked; if (!st.useMic) { offMic(); Ear.stop(); } };
    $('#rlisten', v).onclick = listen; $('#rgo', v).onclick = go2; $('#rnew', v).onclick = newPattern;
    newPattern();
    return () => { timers.forEach(clearTimeout); removeEventListener('keydown', onKey); offMic(); Ear.stop(); };
  };

  // ───────────────────────── LECTURA ─────────────────────────
  routes.lectura = (v, prm) => {
    const focus = prm.focus || [];
    const st = { clef: prm.clef || 'sol', level: prm.level || 1, timed: !!prm.timed, input: 'screen', cur: null, n: 0, ok: 0, errs: {}, t0: 0, running: false, timer: 0 };
    const TOTAL = 20;
    v.innerHTML = `<div class="wrap"><h1>Leer notas</h1><p class="mute">Lee la nota y tócala. Puedes responder en la pantalla o tocándola en tu piano real.</p>
      <div style="display:grid;gap:10px">${seg('lclef', [['sol', 'Clave de Sol'], ['fa', 'Clave de Fa'], ['ambas', 'Ambas']], st.clef)}
      ${seg('llvl', [[1, 'Nivel 1'], [2, 'Nivel 2'], [3, 'Líneas adicionales'], [4, 'Con alteraciones']], st.level)}
      <div class="row">${seg('lmode', [['n', '20 notas'], ['t', 'Contrarreloj 60 s']], st.timed ? 't' : 'n')}${seg('linput', [['screen', 'Pantalla'], ['mic', 'Micrófono'], ['midi', 'MIDI']], st.input)}</div></div>
      <div class="card" style="margin-top:12px"><div class="row between"><span class="pill" id="lprog"></span><span class="pill red" id="lscore"></span></div>
        <div id="lstaff" style="max-width:420px;margin:0 auto"></div><div class="feedback" id="lfb"></div>
        <div class="kbwrap" id="lkb"></div><div class="row" style="margin-top:12px"><button class="btn pri" id="lgo" type="button">${ICON.play} Empezar</button></div><div id="lres"></div></div></div>`;
    let off = () => {};
    const ranges = { sol: [[60, 67], [60, 72], [55, 84], [55, 84]], fa: [[48, 55], [43, 60], [36, 62], [36, 62]] };
    const kb = keyboard($('#lkb', v), 60, 71, { labels: 'none', onPress: (m) => { if (st.input === 'screen') answer(m); } });
    kb.root.style.height = '170px';
    const gen = () => {
      const clef = st.clef === 'ambas' ? (rnd(2) ? 'sol' : 'fa') : st.clef;
      const [a, b] = ranges[clef][st.level - 1];
      let m, n; let guard = 0;
      const cands = []; for (let x = a; x <= b; x++) if ((st.level >= 4 || !isBlack(x)) && !(st.cur && x === st.cur.n.m)) cands.push(x);
      m = AI.pick(cands, (x) => `lee:${clef}:${SOL[pc(x)]}`, (x) => focus.includes(SOL[pc(x)])); guard++;
      n = isBlack(m) ? spellDefault(m, rnd(2) === 0) : spellDefault(m);
      return { clef, n };
    };
    const show = () => { $('#lstaff', v).innerHTML = staffSVG([st.cur.n], st.cur.clef, { w: 260, label: 'Nota para leer' }); };
    const next = () => { st.cur = gen(); show(); st.shown = performance.now(); upd(); };
    const upd = () => { $('#lprog', v).textContent = st.timed ? `${Math.max(0, 60 - Math.floor((performance.now() - st.t0) / 1000))} s` : `Nota ${Math.min(st.n + 1, TOTAL)} de ${TOTAL}`; $('#lscore', v).textContent = `${st.ok} correctas`; };
    function answer(m) {
      if (!st.running) return; Practice.touch();
      const good = S.settings.octaveFree || st.input === 'screen' ? pc(m) === pc(st.cur.n.m) : m === st.cur.n.m;
      const fb = $('#lfb', v); fb.className = 'feedback ' + (good ? 'ok' : 'no');
      const name = letterName(st.cur.n.l, st.cur.n.a);
      fb.textContent = good ? `¡${name}!` : `Era ${name} ${octOf(st.cur.n.m)}`;
      if (good) st.ok++; else st.errs[name] = (st.errs[name] || 0) + 1;
      AI.obs(`lee:${st.cur.clef}:${SOL[pc(st.cur.n.m)]}`, good);
      if (st.input === 'screen') { kb.flash(60 + pc(st.cur.n.m), 'good', 500); if (!good) kb.flash(m, 'bad', 500); }
      st.n++;
      if (!st.timed && st.n >= TOTAL) return end();
      setTimeout(() => st.running && next(), good ? 250 : 900);
    }
    async function start() {
      off(); off = () => {};
      if (st.input !== 'screen') { try { off = await openInput(st.input, (e) => { if (e.type === 'note') answer(e.midi); }); } catch (err) { toast(inputError(st.input, err)); return; } }
      st.n = 0; st.ok = 0; st.errs = {}; st.running = true; st.t0 = performance.now(); $('#lres', v).innerHTML = ''; $('#lgo', v).textContent = 'Reiniciar';
      clearInterval(st.timer); if (st.timed) st.timer = setInterval(() => { upd(); if (performance.now() - st.t0 > 60000) end(); }, 250);
      next();
    }
    function end() {
      st.running = false; clearInterval(st.timer); off(); off = () => {};
      const key = st.clef + st.level + (st.timed ? 't' : 'n'); const p = P(); p.read[key] = Math.max(p.read[key] || 0, st.ok); award(st.ok * 2);
      AI.log({ t: `Lectura clave de ${st.clef === 'fa' ? 'Fa' : st.clef === 'sol' ? 'Sol' : 'Sol y Fa'} nivel ${st.level}`, acc: st.n ? Math.round((st.ok / st.n) * 100) : 0, mal: Object.keys(st.errs).slice(0, 3).join(', ') });
      if (prm.lesson && (st.timed ? st.ok >= 15 : st.ok >= 16)) markLesson(prm.lesson);
      save();
      const errs = Object.entries(st.errs).sort((a, b) => b[1] - a[1]);
      $('#lres', v).innerHTML = `<h3 style="margin-top:14px">${st.ok} correctas de ${st.n}</h3>${errs.length ? `<p>Repasa: <b>${errs.slice(0, 4).map(([k, n]) => `${esc(k)} (${n})`).join(', ')}</b>. Usa notas guía: Do central, Sol en clave de Sol y Fa en clave de Fa.</p>` : '<p>¡Sin errores! Pasa al siguiente nivel.</p>'}`;
      upd();
    }
    onSeg(v, 'lclef', (x) => { st.clef = x; st.running = false; st.cur = gen(); show(); });
    onSeg(v, 'llvl', (x) => { st.level = Number(x); kb.labels(st.level >= 4 ? 'none' : 'none'); st.running = false; st.cur = gen(); show(); });
    onSeg(v, 'lmode', (x) => { st.timed = x === 't'; st.running = false; });
    onSeg(v, 'linput', (x) => { st.input = x; st.running = false; off(); off = () => {}; });
    $('#lgo', v).onclick = start;
    st.cur = gen(); show(); upd();
    return () => { clearInterval(st.timer); off(); };
  };

  // ───────────────────────── METRÓNOMO ─────────────────────────
  routes.metronomo = (v, prm) => {
    const st = { bpm: prm.bpm || 80, meter: prm.meter || 4, sub: prm.sub || 1, on: false, next: 0, beat: 0, timer: 0, taps: [] };
    v.innerHTML = `<div class="wrap" style="max-width:640px"><h1>Metrónomo</h1>
      <div class="card"><div class="bpm" id="mbpm">${st.bpm}</div><p class="mute" style="text-align:center" id="mname">${tempoName(st.bpm)}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="mm5" type="button">−5</button><button class="btn" id="mm1" type="button">−1</button><button class="btn" id="mp1" type="button">+1</button><button class="btn" id="mp5" type="button">+5</button></div>
        <input type="range" id="mrange" min="30" max="220" value="${st.bpm}" aria-label="Pulsaciones por minuto">
        <div class="beats" id="mbeats"></div>
        <div style="display:grid;gap:10px">${seg('mmeter', [[2, '2/4'], [3, '3/4'], [4, '4/4'], [6, '6/8']], st.meter)}${seg('msub', [[1, 'Negras'], [2, 'Corcheas'], [3, 'Tresillos'], [4, 'Semicorcheas']], st.sub)}</div>
        <div class="row" style="margin-top:14px"><button class="btn pri big" id="mgo" type="button">${ICON.play} Iniciar</button><button class="btn big" id="mtap" type="button">Marcar tempo (tap)</button></div></div>
      <div class="notice" style="margin-top:14px"><b>Cómo usarlo:</b> practica lento hasta tocar sin errores 3 veces seguidas; luego sube 4 ppm. Anota cada día el tempo logrado.</div></div>`;
    const beatsEl = $('#mbeats', v);
    const drawBeats = () => { beatsEl.innerHTML = Array.from({ length: st.meter }, (_, i) => `<i class="${i === 0 ? 'acc' : ''}"></i>`).join(''); };
    const setB = (b) => { st.bpm = clamp(Math.round(b), 30, 220); $('#mbpm', v).textContent = st.bpm; $('#mname', v).textContent = tempoName(st.bpm); $('#mrange', v).value = st.bpm; };
    const sched = () => {
      const c = A.get();
      const beatDur = st.meter === 6 ? 60 / st.bpm / 1 : 60 / st.bpm;
      while (st.next < c.currentTime + 0.12) {
        const b = st.beat % (st.meter * st.sub); const isBeat = b % st.sub === 0; const bi = Math.floor(b / st.sub);
        A.click(b === 0, st.next, !isBeat);
        if (isBeat) { const at = st.next; setTimeout(() => { $$('i', beatsEl).forEach((d, j) => d.classList.toggle('on', j === bi)); }, Math.max(0, (at - c.currentTime) * 1000)); }
        st.next += beatDur / st.sub; st.beat++;
      }
      Practice.touch();
    };
    const toggle = () => {
      st.on = !st.on; $('#mgo', v).innerHTML = st.on ? `${ICON.stop} Detener` : `${ICON.play} Iniciar`;
      if (st.on) { st.next = A.now() + 0.08; st.beat = 0; st.timer = setInterval(sched, 25); } else { clearInterval(st.timer); $$('i', beatsEl).forEach((d) => d.classList.remove('on')); }
    };
    [['mm5', -5], ['mm1', -1], ['mp1', 1], ['mp5', 5]].forEach(([id, d]) => ($('#' + id, v).onclick = () => setB(st.bpm + d)));
    $('#mrange', v).oninput = (e) => setB(Number(e.target.value));
    onSeg(v, 'mmeter', (x) => { st.meter = Number(x); st.beat = 0; drawBeats(); });
    onSeg(v, 'msub', (x) => { st.sub = Number(x); st.beat = 0; });
    $('#mgo', v).onclick = toggle;
    $('#mtap', v).onclick = () => { const t = performance.now(); st.taps = st.taps.filter((x) => t - x < 2500).concat(t); if (st.taps.length > 1) { const d = (st.taps.at(-1) - st.taps[0]) / (st.taps.length - 1); setB(60000 / d); } A.click(false); };
    drawBeats();
    if (prm.lesson) markLesson(prm.lesson);
    return () => clearInterval(st.timer);
  };

  // ───────────────────────── DETECTOR / AFINADOR ─────────────────────────
  routes.detector = (v) => {
    v.innerHTML = `<div class="wrap" style="max-width:820px"><h1>¿Qué nota toqué?</h1><p class="mute">Toca o canta: la app muestra la nota, su octava, la afinación y dónde está en el teclado y el pentagrama. Ideal para comprobar que tocas la tecla correcta.</p>
      <div class="card"><div class="row between"><button class="btn pri big" id="dgo" type="button">${ICON.mic} Escuchar</button><span class="mute small" id="dhz">— Hz</span></div>
      <div class="notebig" id="dnote">·</div><div class="tuner" aria-hidden="true"><i id="dneedle"></i></div><p class="mute small" style="text-align:center" id="dcents">Afinación</p>
      <div id="dstaff" style="max-width:300px;margin:0 auto"></div>
      <div class="kbwrap" id="dkb"></div>
      <div class="row between" style="margin-top:12px"><h3 style="margin:0">Notas tocadas</h3><div class="row"><button class="btn sm" id="dcopy" type="button">Copiar</button><button class="btn sm ghost" id="dclr" type="button">Borrar</button></div></div>
      <div class="history" id="dhist"></div>
      <label class="f" style="margin-top:14px">Sensibilidad del micrófono<input type="range" id="dsens" min="0" max="1" step="0.05" value="${S.settings.sens}"></label></div></div>`;
    const kb = keyboard($('#dkb', v), 36, 84, { labels: 'c', sound: false, minKey: 26 });
    kb.root.style.height = '150px';
    setTimeout(() => kb.scrollTo(60), 30);
    const hist = []; let off = () => {}; let lastShow = 0;
    const histUI = () => { $('#dhist', v).innerHTML = hist.slice(-40).map((m) => `<span style="border-left:4px solid ${pcColor(m)}">${esc(nmo(m))}</span>`).join(''); };
    const onE = (e) => {
      if (e.type === 'note') { hist.push(e.midi); histUI(); kb.flash(e.midi, 'heard', 400); Practice.touch(); return; }
      const now = performance.now();
      if (e.midi !== null && e.midi !== undefined) {
        lastShow = now;
        $('#dnote', v).innerHTML = `${esc(nm(e.midi))}<small style="font-size:.35em">${octOf(e.midi)}</small>`;
        $('#dhz', v).textContent = `${e.f.toFixed(1)} Hz`;
        $('#dneedle', v).style.left = `${50 + clamp(e.cents, -50, 50)}%`;
        $('#dcents', v).textContent = Math.abs(e.cents) <= 5 ? 'Afinado' : e.cents > 0 ? `${e.cents} cents alto` : `${-e.cents} cents bajo`;
        $('#dstaff', v).innerHTML = staffSVG([spellDefault(e.midi)], e.midi >= 60 ? 'sol' : 'fa', { w: 220, label: 'Nota detectada' });
      } else if (now - lastShow > 900) { $('#dnote', v).textContent = '·'; }
    };
    $('#dgo', v).onclick = async () => {
      if (Ear.on) { off(); off = () => {}; Ear.stop(); $('#dgo', v).innerHTML = `${ICON.mic} Escuchar`; return; }
      try { await Ear.start(); off = Ear.sub(onE); $('#dgo', v).innerHTML = `${ICON.stop} Detener`; } catch (err) { sheet(`<h2>Micrófono no disponible</h2><p>${esc(inputError('mic', err))}</p><button class="btn pri" data-close type="button">Entendido</button>`); }
    };
    $('#dsens', v).oninput = (e) => { S.settings.sens = Number(e.target.value); save(); };
    $('#dclr', v).onclick = () => { hist.length = 0; histUI(); };
    $('#dcopy', v).onclick = () => { const txt = hist.map((m) => nmo(m)).join(' '); navigator.clipboard?.writeText(txt).then(() => toast('Notas copiadas'), () => toast('No se pudo copiar')); };
    return () => { off(); Ear.stop(); };
  };

  // ───────────────────────── MÁS ─────────────────────────
  // ───────────────────────── PROFE IA: aprende de los aciertos y errores ─────────────────────────
  // ── Acciones que la IA puede hacer dentro de la app ──
  const ACTIONS_HELP = 'Puedes hacer cosas dentro de la app escribiendo, al final de tu respuesta y cada una en su propia línea, estas etiquetas exactas: [marcar: Do Mi Sol] marca teclas en un piano (Do5 = octava aguda, Sol3 = grave, Fa# o Sib para alteraciones); [tocar: Do Re Mi-2 Sol-.5 S-1] toca una melodía y la muestra en el piano (tras el guion va la duración en tiempos, S es silencio); [escala: Re mayor] muestra y toca una escala; [acorde: La menor] muestra y toca un acorde; [cancion: id] abre una canción del juego; [ir: seccion] abre una sección; [escuchar: id] abre el modo «Escúchame tocar» de una canción: muestra las teclas y el ritmo, escucha al alumno tocarla en su piano real y luego te envía el resultado para que le digas qué corregir (úsalo cuando quiera tocar o aprender una canción). Usa acciones siempre que el alumno pida que le muestres, marques, toques, enseñes o abras algo, y también para tus ejemplos. No menciones las etiquetas en el texto. Tus respuestas se leen en voz alta: escribe como si hablaras, con frases cortas, sin markdown, sin asteriscos y sin listas largas.';
  const PROFE_SYS = 'Eres «Profe Arrayán», profesor de piano para alumnos de 3 a 20 años y adultos, en un colegio Montessori de Chile, dentro de la app Piano Arrayán. Combinas Montessori (control del error, de lo concreto a lo abstracto, lección en tres tiempos, autonomía), Suzuki y Kodály (Do-Re-Mi, ta y ti-ti). Hablas español de Chile, cálido y claro. Adapta el lenguaje a la edad. Basa tus consejos en los datos del alumno: nombra primero un logro concreto, luego como máximo dos cosas para mejorar, y propone un ejercicio corto que pueda hacer ahora en su piano. Si te piden enseñar algo, enséñalo paso a paso y muéstralo con acciones. No inventes datos. Máximo 120 palabras. Si la pregunta no es de música, vuelve al piano con amabilidad. ' + ACTIONS_HELP;
  const SECTIONS = { oido: 'Entrenar el oído', ritmo: 'Ritmo', lectura: 'Leer notas', campanas: 'Campanas Montessori', metronomo: 'Metrónomo', canciones: 'Mis canciones', ruta: 'Ruta', detector: 'Detector de notas', teclado: 'Teclado', juego: 'Jugar' };
  const appData = () => `Escalas: ${Object.values(SCALES).map((x) => x.n.toLowerCase()).join(', ')}. Acordes: ${Object.values(CHORDS).map((x) => x.n.toLowerCase()).join(', ')}. Canciones del juego (id = nombre): ${allSongs().map((x) => `${x.id} = ${x.n}`).join('; ')}. Secciones para [ir:]: ${Object.keys(SECTIONS).join(', ')}.`;
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function parseActions(text) {
    const acts = [];
    const clean = String(text).replace(/\[\s*(marcar|tocar|escala|acorde|canci[oó]n|ir|escuchar)\s*:\s*([^\]\n]+)\]/gi, (_, k, val) => { acts.push({ k: norm(k), v: val.trim() }); return ''; })
      .replace(/\*\*?|__|^#+\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    return { clean, acts };
  }
  // «Re mayor», «si bemol menor», «Fa#» → { t: 0-11, rest: 'mayor' }
  function parseTonic(s) {
    const m = /\b(do|re|mi|fa|sol|la|si)\b\s*(#|♯|b(?![a-z])|♭|sostenido|bemol)?/.exec(norm(s));
    if (!m) return null;
    const base = SOL.indexOf(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    const acc = !m[2] ? 0 : /#|♯|sostenido/.test(m[2]) ? 1 : -1;
    return { t: (base + acc + 12) % 12, rest: norm(s).slice(m.index + m[0].length) };
  }
  const bestKey = (obj, rest, syn = {}) => {
    const r = norm(rest); let best = null, len = 0;
    for (const [k, x] of Object.entries(obj)) { const n = norm(x.n); if (r.includes(n) && n.length > len) { best = k; len = n.length; } }
    for (const [w, k] of Object.entries(syn)) if (r.includes(w) && w.length > len) { best = k; len = w.length; }
    return best;
  };
  const scaleOf = (v) => { const tt = parseTonic(v); if (!tt) return null; return { t: tt.t, s: bestKey(SCALES, tt.rest, { menor: 'menor', pentatonica: 'pentaM', 'pentatonica menor': 'pentam' }) || 'mayor' }; };
  const chordOf = (v) => { const tt = parseTonic(v); if (!tt) return null; return { t: tt.t, c: bestKey(CHORDS, tt.rest, { menor: 'm', mayor: 'M', disminuido: 'dim', aumentado: 'aug', septima: '7', '7': '7', maj7: 'maj7', m7: 'm7' }) || 'M' }; };
  const findSongLoose = (v) => { const q = norm(v).trim(); return allSongs().find((x) => x.id === q) || allSongs().find((x) => norm(x.n).includes(q) || q.includes(norm(x.n).replace(/[^a-z ]/g, '').trim())); };

  // Dibuja una acción como un piano pequeño o un botón dentro del chat
  function renderAction(host, a, auto, ctx) {
    const box = document.createElement('div'); box.className = 'act'; host.appendChild(box);
    let notes = [], seq = null, title = '', big = null, marks = null;
    if (a.k === 'marcar' || a.k === 'tocar') {
      const { s: str, bad } = solfParse(a.v.replace(/,/g, ' '));
      const ps = parseSong(str); if (!ps.length || bad.length > ps.length) { box.remove(); return null; }
      notes = ps.map((n) => n.m); title = a.k === 'marcar' ? 'Teclas: ' + [...new Set(notes)].map((m) => nm(m)).join(', ') : 'Melodía';
      seq = a.k === 'tocar' ? ps : ps.map((n, i) => ({ m: n.m, t: i * 0.45, d: 0.4 }));
      big = { r: 'teclado', p: { mode: 'find', pcs: [...new Set(notes.map(pc))], fs: true } };
    } else if (a.k === 'escala') {
      const x = scaleOf(a.v); if (!x) { box.remove(); return null; }
      const iv = SCALES[x.s].iv; notes = [...iv, 12].map((i) => 60 + x.t + i); title = `${tonicName(x.t)} ${SCALES[x.s].n.toLowerCase()}`;
      const updown = notes.concat(notes.slice(0, -1).reverse()); seq = updown.map((m, i) => ({ m, t: i * 0.55, d: 0.5 }));
      marks = new Map(notes.map((m, i) => [m, { deg: i < iv.length ? i + 1 : 1, color: i % iv.length === 0 ? '#b5642f' : '#2a5bd7' }]));
      big = { r: 'teclado', p: { mode: 'scale', t: x.t, s: x.s, fs: true } };
    } else if (a.k === 'acorde') {
      const x = chordOf(a.v); if (!x) { box.remove(); return null; }
      notes = CHORDS[x.c].iv.map((i) => 60 + x.t + i); title = `Acorde ${tonicName(x.t)}${CHORDS[x.c].s} · ${CHORDS[x.c].n.toLowerCase()}`;
      seq = notes.map((m, i) => ({ m, t: i * 0.45, d: 0.4 })).concat(notes.map((m) => ({ m, t: notes.length * 0.45 + 0.1, d: 1.6 })));
      marks = new Map(notes.map((m, i) => [m, { deg: CHORDS[x.c].st[i] + 1, color: i === 0 ? '#b5642f' : '#2a5bd7' }]));
      big = { r: 'teclado', p: { mode: 'chord', c: x.c, t: x.t, fs: true } };
    } else if (a.k === 'cancion') {
      const sg = findSongLoose(a.v); if (!sg) { box.remove(); return null; }
      box.innerHTML = `<button class="btn pri" type="button">${ICON.play} Jugar «${esc(sg.n)}»</button>`;
      $('button', box).onclick = () => go('juego', { song: sg.id }); return null;
    } else if (a.k === 'escuchar') {
      const sg = findSongLoose(a.v); if (!sg) { box.remove(); return null; }
      box.classList.add('listen'); const stop = listenSession(box, sg, ctx && ctx.onReport); if (ctx && ctx.cleanups) ctx.cleanups.push(stop); return null;
    } else if (a.k === 'ir') {
      const k = norm(a.v).replace(/[^a-z]/g, ''); if (!SECTIONS[k]) { box.remove(); return null; }
      box.innerHTML = `<button class="btn" type="button">Abrir ${esc(SECTIONS[k])}</button>`;
      $('button', box).onclick = () => go(k); return null;
    } else { box.remove(); return null; }
    const lo = clamp(12 * Math.floor(Math.min(...notes) / 12), 24, 96), hiN = Math.max(...notes);
    let hi = Math.max(lo + 12, 12 * Math.ceil((hiN + 1) / 12)); while (isBlack(hi)) hi++;
    box.innerHTML = `<p class="small" style="margin:0 0 6px;font-weight:800">${esc(title)}</p><div class="kbwrap mini"></div><div class="row" style="margin-top:8px"><button class="btn sm pri" type="button" data-a="play">${ICON.play} Escuchar</button><button class="btn sm" type="button" data-a="big">⛶ Piano grande</button></div>`;
    const kb = keyboard($('.kbwrap', box), lo, hi, { labels: 'all', small: true });
    kb.root.style.height = '120px';
    kb.paint(marks || new Map([...new Set(notes)].map((m) => [m, { color: S.settings.colors ? pcColor(m) : '#b5642f' }])));
    const play = () => {
      const c = A.get(); const t0 = c.currentTime + 0.08; const spb = a.k === 'tocar' ? 60 / 92 : 1;
      seq.forEach((n) => { const at = t0 + n.t * spb; A.note(n.m, n.d * spb * 0.95, at); setTimeout(() => kb.flash(n.m, 'target', n.d * spb * 900), (at - c.currentTime) * 1000); });
      Practice.touch();
    };
    $('[data-a="play"]', box).onclick = play;
    $('[data-a="big"]', box).onclick = () => actGo(big);
    return auto ? play : null;
  }

  // ── Voz: el Profe habla y te escucha ──
  const Voice = {
    on() { return S.settings.voice !== false; },
    speak(t) {
      if (!this.on() || !window.speechSynthesis || !t) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t.replace(/[«»•]/g, '').replace(/\n+/g, '. '));
      const vs = speechSynthesis.getVoices();
      u.voice = vs.find((x) => /es[-_]CL/i.test(x.lang)) || vs.find((x) => /es[-_](419|US|MX|AR|CO)/i.test(x.lang)) || vs.find((x) => /^es/i.test(x.lang)) || null;
      u.lang = u.voice ? u.voice.lang : 'es-CL'; u.rate = 1.02;
      speechSynthesis.speak(u);
    },
    stop() { try { window.speechSynthesis?.cancel(); } catch { /* sin voz */ } },
    canListen() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); },
    listen(onText, onEnd) {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition; const r = new R();
      r.lang = 'es-CL'; r.interimResults = true; r.maxAlternatives = 1; let done = false;
      r.onresult = (e) => { const res = e.results[e.results.length - 1]; onText(res[0].transcript, res.isFinal); };
      r.onerror = (e) => { if (!done) { done = true; onEnd(e.error || 'error'); } };
      r.onend = () => { if (!done) { done = true; onEnd(); } };
      r.start(); return r;
    },
  };
  if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

  // Órdenes que el Profe local entiende sin internet
  function localCommand(q) {
    const t = norm(q);
    const i = t.indexOf('escala');
    if (i >= 0) { const x = scaleOf(t.slice(i + 6)); if (x) return `Mira la escala de ${tonicName(x.t)} ${SCALES[x.s].n.toLowerCase()}. Los números son los grados. Escúchala, y luego tócala subiendo y bajando, lento, diciendo el nombre de cada nota.\n[escala: ${tonicName(x.t)} ${SCALES[x.s].n}]`; }
    const j = t.indexOf('acorde');
    if (j >= 0) { const x = chordOf(t.slice(j + 6)); if (x) return `Este es el acorde de ${tonicName(x.t)} ${CHORDS[x.c].n.toLowerCase()}. Tócalo primero nota por nota y luego todas juntas, con los dedos 1, 3 y 5.\n[acorde: ${tonicName(x.t)} ${CHORDS[x.c].n}]`; }
    const sg = songIn(t);
    if (sg && /jugar|juego|tiles/.test(t)) return `¡A jugar «${sg.n}»! Las notas bajan por la pantalla y yo te escucho.\n[cancion: ${sg.id}]`;
    if (sg && /cancion|toca|tocar|ensena|aprend|quiero|escucha|practic/.test(t)) return `¡Dale, vamos con «${sg.n}»! Aquí tienes las teclas y el ritmo de cada nota. Escucha cómo suena, luego toca «Empezar» y tócala en tu piano a tu ritmo. Al final te digo qué está bien y qué corregir.\n[escuchar: ${sg.id}]`;
    if (/marca|muestra|donde|ensena|toca/.test(t)) {
      let ns = q.match(/\b(do|re|mi|fa|sol|la|si)(#|b|♯|♭)?\d?\b/gi) || [];
      if (ns.some((w) => /^[A-Z]/.test(w))) ns = ns.filter((w) => /^[A-Z]/.test(w)); else ns = ns.filter((w) => !/^(la|mi|si)$/.test(w));
      if (ns.length) return `Aquí están marcadas en el piano. Búscalas en tu piano real y tócalas diciendo su nombre.\n[marcar: ${ns.join(' ')}]`;
      if (/do central/.test(t)) return 'El Do central está justo a la izquierda del grupo de dos teclas negras que queda al medio del piano.\n[marcar: Do]';
    }
    for (const [k, n] of Object.entries(SECTIONS)) if (k !== 'juego' && new RegExp('\\b' + (k === 'oido' ? 'oido' : k === 'lectura' ? 'le(er|ctura)' : k) + '\\b').test(t)) return `Abramos ${n}.\n[ir: ${k}]`;
    return null;
  }
  function songIn(t) {
    const skip = ['para', 'cuando', 'tenia', 'dicen', 'donde', 'estas', 'feliz', 'mayor', 'cancion'];
    let best = null, sc = 0;
    for (const x of allSongs()) { const ws = norm(x.n).replace(/[^a-z ]/g, ' ').split(' ').filter((w) => w.length >= 4 && !skip.includes(w)); const n = ws.filter((w) => t.includes(w)).length; if (n > sc) { sc = n; best = x; } }
    return best;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const AI = {
    st(p = P()) { if (!p.ai) p.ai = { m: {}, log: [], ach: [], tim: { sum: 0, n: 0 }, chat: [] }; return p.ai; },
    label(k) {
      const [t, a, b] = k.split(':');
      if (t === 'nota') return `tocar ${a} en canciones`;
      if (t === 'lee') return `leer ${b} en clave de ${a === 'sol' ? 'Sol' : 'Fa'}`;
      if (t === 'oido') return a === 'altura' ? 'distinguir agudo y grave' : a === 'nota' ? `reconocer ${b} de oído` : a === 'intervalo' ? `oír la ${b}` : `oír el acorde ${String(b).toLowerCase()}`;
      if (t === 'ritmo') return `ritmo nivel ${a}`;
      if (t === 'campana') return a === 'parejas' ? 'parejas de campanas' : a === 'ordenar' ? 'ordenar campanas de grave a agudo' : `nombrar ${b} (campanas)`;
      return k;
    },
    // Media móvil: cada acierto o error mueve el dominio un 20 %
    obs(k, ok) {
      const a = this.st(); const r = a.m[k] || { v: 0.5, n: 0, lo: 1 };
      r.v += 0.2 * ((ok ? 1 : 0) - r.v); r.n++; r.d = today();
      if (r.n >= 4) r.lo = Math.min(r.lo, r.v);
      a.m[k] = r;
      if (r.n >= 20 && r.v >= 0.88) this.ach('domina:' + k, `Dominas: ${this.label(k)}`);
      if (r.n >= 10 && r.lo <= 0.55 && r.v >= 0.8) this.ach('mejora:' + k, `Superaste una dificultad: ${this.label(k)}`);
    },
    v(k) { const r = this.st().m[k]; return r ? r.v : 0.5; },
    ach(id, txt) { const a = this.st(); if (a.ach.some((x) => x.id === id)) return; a.ach.push({ id, txt, d: today() }); save(); setTimeout(() => toast('Logro: ' + txt), 900); },
    log(e) { const a = this.st(); a.log.push({ d: today(), ...e }); if (a.log.length > 80) a.log.shift(); save(); },
    timing(ms) { const t = this.st().tim; t.sum = t.sum * 0.9 + ms; t.n = t.n * 0.9 + 1; },
    bias() { const t = this.st().tim; return t.n >= 3 ? Math.round(t.sum / t.n) : 0; },
    weak(n = 4) { return Object.entries(this.st().m).filter(([, r]) => r.n >= 3 && r.v < 0.7).sort((a, b) => a[1].v - b[1].v).slice(0, n); },
    strong(n = 4) { return Object.entries(this.st().m).filter(([, r]) => r.n >= 5 && r.v >= 0.8).sort((a, b) => b[1].v - a[1].v).slice(0, n); },
    // Elige con más frecuencia lo que más le cuesta al alumno (práctica adaptativa)
    pick(cands, keyOf, boost) {
      const w = cands.map((c) => 0.35 + (1 - this.v(keyOf(c))) * 1.4 + (boost && boost(c) ? 2 : 0));
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) return cands[i]; }
      return cands[cands.length - 1];
    },
    history(songId) { return this.st().log.filter((l) => l.song === songId); },
    plan() {
      const p = P(); const si = stageOf(p.age); const out = []; const seen = new Set();
      for (const [k, r] of this.weak(8)) {
        const [t, a, b] = k.split(':'); if (seen.has(t)) continue; seen.add(t);
        const pct = Math.round(r.v * 100);
        if (t === 'nota') {
          const x = SOL.indexOf(a);
          const best = allSongs().filter((s) => s.lvl <= si + 2).map((s) => [s, parseSong(s.s).filter((n) => pc(n.m) === x).length]).sort((u, w) => w[1] - u[1])[0];
          if (best && best[1]) out.push({ t: `Practica ${a} en «${best[0].n}»`, why: `Aciertas ${a} el ${pct}% de las veces. Modo Aprender al 70%.`, r: 'juego', p: { song: best[0].id, mode: 'espera', tempo: 70 } });
        }
        if (t === 'lee') out.push({ t: `Leer ${b} en clave de ${a === 'sol' ? 'Sol' : 'Fa'}`, why: `La lees bien el ${pct}% de las veces: te la mostraré más seguido.`, r: 'lectura', p: { clef: a, level: clamp(si, 1, 4), focus: [b] } });
        if (t === 'oido') out.push({ t: cap(this.label(k)), why: `Aciertas el ${pct}%. Canta el sonido antes de responder.`, r: 'oido', p: { mode: a, level: 1 } });
        if (t === 'ritmo') out.push({ t: `Ritmo nivel ${a}`, why: `Logras el ${pct}%. Di las sílabas en voz alta mientras tocas.`, r: 'ritmo', p: { level: Number(a) } });
        if (t === 'campana') out.push({ t: cap(this.label(k)), why: `Aciertas el ${pct}%. Escucha cada campana dos veces.`, r: 'campanas', p: { mode: a } });
      }
      const b = this.bias();
      if (Math.abs(b) > 45) out.push({ t: b < 0 ? 'Pulso: sin apuro' : 'Pulso: no te quedes atrás', why: `Llegas ${Math.abs(b)} ms ${b < 0 ? 'antes' : 'después'} del pulso en promedio. Ritmo con palmas a 66.`, r: 'ritmo', p: { level: clamp(si, 1, 4) } });
      const old = Object.entries(p.best).filter(([, x]) => x.date && (Date.now() - new Date(x.date)) / 864e5 >= 5).sort((u, w) => u[1].date.localeCompare(w[1].date))[0];
      const os = old && allSongs().find((x) => x.id === old[0]);
      if (os) out.push({ t: `Repaso: «${os.n}»`, why: 'Hace días que no la tocas. Repasar a tiempo evita olvidar.', r: 'juego', p: { song: os.id, mode: 'ritmo', tempo: 90 } });
      ROUTINES[si].forEach((x) => { if (out.length < 3) out.push({ t: x[0], why: 'Parte de tu rutina. Mientras más practiques, mejor te conoceré.', r: x[2], p: x[3] }); });
      return out.slice(0, 4);
    },
    summary() {
      const p = P(); const a = this.st(); const st = STAGES[stageOf(p.age)];
      const week = Object.entries(p.minutes).filter(([d]) => (Date.now() - new Date(d)) / 864e5 < 7).reduce((s, [, m]) => s + m, 0);
      const L = [`Nombre: ${p.name}. Edad: ${p.age >= 21 ? 'adulto' : p.age + ' años'}. Etapa: ${st.n} (${st.ages}). Nivel ${levelOf(p.xp)}.`,
        `Práctica: ${Math.round(week)} min en los últimos 7 días; racha de ${streak(p)} días; ${Object.keys(p.done).length} de ${ALL_LESSONS.length} lecciones logradas.`];
      const w = this.weak(6); if (w.length) L.push('Le cuesta: ' + w.map(([k, r]) => `${this.label(k)} (${Math.round(r.v * 100)}% de acierto)`).join('; ') + '.');
      const s = this.strong(6); if (s.length) L.push('Domina: ' + s.map(([k, r]) => `${this.label(k)} (${Math.round(r.v * 100)}%)`).join('; ') + '.');
      const b = this.bias(); if (b) L.push(`Pulso: tiende a llegar ${Math.abs(b)} ms ${b < 0 ? 'antes' : 'después'}.`);
      const lg = a.log.slice(-8); if (lg.length) L.push('Últimas actividades: ' + lg.map((x) => `${x.d} ${x.t}${x.acc != null ? ' ' + x.acc + '%' : ''}${x.mal ? ' (errores: ' + x.mal + ')' : ''}`).join(' | ') + '.');
      if (a.ach.length) L.push('Logros: ' + a.ach.slice(-6).map((x) => x.txt).join('; ') + '.');
      if (!w.length && !s.length && !lg.length) L.push('Todavía no hay actividades registradas.');
      return L.join('\n');
    },
    greeting() {
      const p = P(); const w = this.weak(1)[0]; const s = this.strong(1)[0]; const pl = this.plan()[0];
      if (!this.st().log.length) return `Hola ${p.name}, soy tu Profe. Toca una canción o juega con las campanas y aprenderé cómo ayudarte.`;
      const parts = [`Hola ${p.name}.`];
      if (s) parts.push(`Ya dominas ${this.label(s[0])}.`);
      if (w) parts.push(`Te está costando ${this.label(w[0])}: lo practicaremos.`);
      if (pl) parts.push(`Hoy te propongo: ${pl.t}.`);
      return parts.join(' ');
    },
  };
  function tipFor(k) {
    const [t, a] = k.split(':');
    if (t === 'nota') return `Busca ${a} usando el mapa de teclas negras y di su nombre en voz alta al tocarla.`;
    if (t === 'lee') return `Usa una nota guía (${a === 'sol' ? 'Sol en la 2.ª línea' : 'Fa en la 4.ª línea'}) y cuenta de línea a espacio.`;
    if (t === 'oido') return 'Canta el sonido antes de responder: tu voz entrena tu oído.';
    if (t === 'campana') return 'Escucha cada campana dos veces antes de decidir.';
    return 'Practícalo despacio, con metrónomo, 3 veces seguidas bien.';
  }
  const KB = [
    [/clave de fa/, 'La clave de Fa marca la 4.ª línea con sus dos puntos: ahí vive Fa (el que está bajo el Do central). Líneas de abajo hacia arriba: Sol, Si, Re, Fa, La. Espacios: La, Do, Mi, Sol. Ejercicio: toca y nombra Fa, luego sube de a una nota hasta el Do central, diciendo «línea» o «espacio».'],
    [/clave de sol|pentagrama|leer|lectura|partitura/, 'La clave de Sol enrolla la 2.ª línea: ahí vive Sol. Líneas: Mi, Sol, Si, Re, Fa. Espacios: Fa, La, Do, Mi. Lee por saltos desde una nota guía (Do central, Sol, Do agudo). Ejercicio: 5 minutos diarios en «Leer notas», nivel 1, diciendo el nombre antes de tocar.'],
    [/escala/, 'Una escala mayor sigue la fórmula tono-tono-semitono-tono-tono-tono-semitono. En Do mayor la mano derecha toca 1-2-3, pasa el pulgar por debajo a Fa y sigue 1-2-3-4-5. Ejercicio: solo el paso del pulgar Mi-Fa, 10 veces lento, con el codo quieto.'],
    [/acorde|tr[ií]ada/, 'Una tríada se forma saltando una tecla: 1-3-5 (Do-Mi-Sol). Mayor suena luminosa; menor (Do-Mi♭-Sol) suena más melancólica. Ejercicio: toca las tríadas sobre Do, Fa y Sol con los dedos 1-3-5 y escucha su color.'],
    [/postura|mu[ñn]eca|dedos|mano|sentar|banco/, 'Siéntate en la mitad delantera del banco, con los codos a la altura de las teclas y los pies apoyados. Dedos curvos como sosteniendo una burbuja, tocando con la yema, muñeca suelta. Ejercicio: deja caer los brazos sueltos, llévalos al teclado y toca Do-Re-Mi-Fa-Sol revisando la mano redonda.'],
    [/ritmo|negra|blanca|corchea|pulso|compás|compas/, 'El pulso es como el latido del corazón de la música. Negra = «ta» (1 tiempo), corcheas = «ti-ti» (dos sonidos en un tiempo), blanca = «ta-a» (2 tiempos). Ejercicio: camina por la sala diciendo «ta ta ta ta» y luego aplaude los ritmos de la sección Ritmo.'],
    [/sostenido|bemol|tecla negra|♯|♭/, 'Un sostenido (♯) sube medio tono: la tecla de la derecha, casi siempre negra. Un bemol (♭) baja medio tono: la tecla de la izquierda. Ejercicio: toca Fa y luego Fa♯; toca Si y luego Si♭. Escucha que están muy cerca.'],
    [/digitaci|qu[eé] dedo/, 'La digitación son los números de los dedos: pulgar 1, índice 2, medio 3, anular 4, meñique 5. Usar siempre los mismos dedos ayuda a la memoria. Ejercicio: escribe los números sobre las notas difíciles y respétalos 3 veces seguidas.'],
    [/pedal/, 'El pedal derecho (de resonancia) deja sonar las notas. Se cambia justo después de tocar el nuevo acorde («pedal sincopado»): tocas, levantas y bajas el pie. Ejercicio: toca Do mayor y Fa mayor alternados cambiando el pedal sin que se mezclen.'],
    [/metr[oó]nomo|tempo|r[aá]pido|lento/, 'Primero lento y sin errores, después más rápido. Regla: cuando salga bien 3 veces seguidas, sube 4 pulsaciones el metrónomo. Ejercicio: elige un pasaje difícil, ponlo a 60 y sube de a 4.'],
    [/montessori|campana/, 'En Montessori el niño aprende con material concreto y descubre sus propios errores («control del error»). Las campanas permiten emparejar sonidos iguales y ordenarlos de grave a agudo antes de ponerles nombre. Prueba la sección Campanas.'],
    [/nervio|miedo|concierto|presentaci/, 'Es normal sentir nervios. Toca la obra para tu familia varias veces antes, respira lento 3 veces antes de empezar y piensa en la primera frase. Si te equivocas, sigue: el público casi nunca lo nota.'],
    [/aburr|no quiere|motiva|ganas|cansad/, 'Sesiones cortas, metas pequeñas y algo divertido al final. Deja que el alumno elija una canción que le guste y celebren cada logro. Mejor 10 minutos diarios con alegría que una hora obligada.'],
    [/o[ií]do|afin|cantar|canto/, 'Cantar es la mejor forma de entrenar el oído. Antes de tocar una nota, cántala; después compárala con el piano. Ejercicio: juega «¿Qué nota?» en Oído y canta cada sonido antes de responder.'],
  ];
  function localAnswer(q) {
    const cmd = localCommand(q); if (cmd) return cmd;
    const t = String(q).toLowerCase();
    if (/hoy|practic|plan|qu[eé] hago|ejercicio|minutos/.test(t)) {
      const pl = AI.plan();
      return 'Te propongo esto:\n' + pl.map((x, i) => `${i + 1}. ${x.t}. ${x.why}`).join('\n') + '\n\nEmpieza lento y termina con algo que te guste tocar.';
    }
    if (/fall|error|equivoc|cuesta|dif[ií]cil|mal/.test(t)) {
      const w = AI.weak(3);
      if (!w.length) return 'Todavía no veo errores que se repitan. ¡Vas bien! Juega una canción o lee notas para que te conozca mejor.';
      return 'Esto es lo que más te está costando:\n' + w.map(([k, r]) => `• ${cap(AI.label(k))}: ${Math.round(r.v * 100)}% de aciertos. ${tipFor(k)}`).join('\n') + '\n\nUn error es información, no un fracaso: corrige lento, 3 veces seguidas bien, y sigue.';
    }
    if (/logr|avanc|progres|mejor|aprend|domin/.test(t)) {
      const s = AI.strong(4); const a = AI.st().ach.slice(-4);
      if (!s.length && !a.length) return 'Aún estamos empezando. Cada canción y cada juego me ayuda a ver tus avances. ¡Sigue así!';
      return (s.length ? 'Ya dominas:\n' + s.map(([k, r]) => `• ${cap(AI.label(k))} (${Math.round(r.v * 100)}%)`).join('\n') : '') + (a.length ? '\n\nTus logros recientes:\n' + a.map((x) => `• ${x.txt}`).join('\n') : '');
    }
    for (const [re, ans] of KB) if (re.test(t)) return ans;
    return 'Puedo ayudarte con tu práctica: pregúntame qué practicar hoy, en qué te equivocas, qué has logrado, o sobre claves, escalas, acordes, ritmo, postura, pedal o nervios antes de tocar.' + (Brain.kind === 'local' ? '\n\n(Estoy en modo local, sin conexión a la IA. Con conexión puedo responder cualquier pregunta de música.)' : '');
  }
  // ── «Escúchame tocar»: el Profe escucha tu piano real, a tu ritmo, y te dice qué corregir ──
  const rhythmSyl = (d) => (d >= 4 ? 'ta-a-a-a' : d >= 3 ? 'ta-a-a' : d >= 2 ? 'ta-a' : d >= 1.5 ? 'ta-a·' : d >= 1 ? 'ta' : d >= 0.5 ? 'ti' : 'ka');
  const durName = (d) => (d >= 4 ? 'redonda (4 tiempos)' : d >= 3 ? 'blanca con puntillo (3 tiempos)' : d >= 2 ? 'blanca (2 tiempos)' : d >= 1.5 ? 'negra con puntillo (1 tiempo y medio)' : d >= 1 ? 'negra (1 tiempo)' : 'corchea (medio tiempo)');
  function alignNotes(E, Pl, eq) {
    const n = E.length, m = Pl.length; const D = Array.from({ length: n + 1 }, (_, i) => { const r = new Array(m + 1).fill(0); r[0] = i; return r; });
    for (let j = 0; j <= m; j++) D[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + (eq(E[i - 1].m, Pl[j - 1].m) ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
    const ops = []; let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (eq(E[i - 1].m, Pl[j - 1].m) ? 0 : 1)) { ops.push({ t: eq(E[i - 1].m, Pl[j - 1].m) ? 'ok' : 'sub', i: i - 1, j: j - 1 }); i--; j--; }
      else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.push({ t: 'miss', i: i - 1 }); i--; }
      else { ops.push({ t: 'extra', j: j - 1 }); j--; }
    }
    return ops.reverse();
  }
  function analyzePlay(song, E, Pl) {
    const eq = (a, b) => (S.settings.octaveFree ? pc(a) === pc(b) : a === b);
    const ops = alignNotes(E, Pl, eq);
    const syl = song.ly ? song.ly.split(/[\s-]+/).filter(Boolean).map((x) => x.replace(/_/g, ' ')) : [];
    const pk = song.pickup || 0; const bar = (i) => (E[i].t < pk ? 0 : Math.floor((E[i].t - pk) / song.meter) + 1);
    const where = (i) => `nota ${i + 1}${bar(i) ? `, compás ${bar(i)}` : ', inicio'}${syl[i] ? `, «${syl[i]}»` : ''}`;
    const ok = ops.filter((o) => o.t === 'ok'), subs = ops.filter((o) => o.t === 'sub'), miss = ops.filter((o) => o.t === 'miss'), extra = ops.filter((o) => o.t === 'extra');
    const res = E.map(() => 'miss'); ok.forEach((o) => { res[o.i] = 'ok'; }); subs.forEach((o) => { res[o.i] = 'sub'; });
    // Ritmo: duración real de cada nota (hasta la siguiente) comparada con la escrita
    const hit = ops.filter((o) => o.t === 'ok' || o.t === 'sub');
    const ratios = [];
    for (let k = 0; k + 1 < hit.length; k++) { const a = hit[k], b = hit[k + 1]; if (b.i === a.i + 1) { const dt = Pl[b.j].t - Pl[a.j].t; if (dt > 0.05) ratios.push({ i: a.i, r: dt / E[a.i].d }); } }
    let beat = 0, bpm = 0, steady = null; const shortN = [], longN = [];
    if (ratios.length >= 3) {
      const sorted = ratios.map((x) => x.r).sort((a, b) => a - b); beat = sorted[Math.floor(sorted.length / 2)]; bpm = Math.round(60 / beat);
      ratios.forEach((x) => { const dev = x.r / beat; if (dev < 0.6 && E[x.i].d >= 1) shortN.push(x.i); else if (dev > 1.7) longN.push(x.i); });
      const q = ratios.filter((x) => E[x.i].d === 1).map((x) => x.r / beat);
      if (q.length >= 3) { const mu = q.reduce((a, b) => a + b, 0) / q.length; const sd = Math.sqrt(q.reduce((a, b) => a + (b - mu) ** 2, 0) / q.length); steady = sd / mu; }
    }
    // Compás con más problemas
    const barErr = {}; E.forEach((_, i) => { if (res[i] !== 'ok') barErr[bar(i)] = (barErr[bar(i)] || 0) + 1; }); shortN.concat(longN).forEach((i) => { barErr[bar(i)] = (barErr[bar(i)] || 0) + 0.5; });
    const worstBar = Object.entries(barErr).sort((a, b) => b[1] - a[1])[0];
    const pct = Math.round((ok.length / E.length) * 100);
    E.forEach((n, i) => AI.obs('nota:' + SOL[pc(n.m)], res[i] === 'ok'));
    AI.log({ t: 'Escuché: ' + song.n, song: song.id, acc: pct, mal: [...new Set(subs.concat(miss).map((o) => SOL[pc(E[o.i].m)]))].slice(0, 3).join(', ') });
    if (pct >= 90) AI.ach('escucha:' + song.id, `Tocaste «${song.n}» en tu piano casi perfecto`);
    // Mensaje para la IA y respuesta del profe local
    const parts = [`Toqué «${song.n}» en mi piano real y me escuchaste. Resultado: ${ok.length} de ${E.length} notas correctas (${pct}%).`];
    if (subs.length) parts.push('Notas cambiadas: ' + subs.slice(0, 5).map((o) => `${where(o.i)}: era ${nm(E[o.i].m)} y toqué ${nm(Pl[o.j].m)}`).join('; ') + '.');
    if (miss.length) parts.push('Notas que me salté: ' + miss.slice(0, 5).map((o) => `${where(o.i)} (${nm(E[o.i].m)})`).join('; ') + '.');
    if (extra.length) parts.push(`Toqué ${extra.length} nota(s) de más.`);
    if (bpm) parts.push(`Mi pulso fue de unos ${bpm} por minuto (la canción va a ${song.bpm})${steady != null ? (steady < 0.15 ? ', bastante parejo' : steady < 0.3 ? ', un poco irregular' : ', irregular') : ''}.`);
    if (shortN.length) parts.push('Notas que acorté (las apuré): ' + shortN.slice(0, 4).map((i) => `${where(i)}, era ${durName(E[i].d)}`).join('; ') + '.');
    if (longN.length) parts.push('Notas que alargué o donde me detuve: ' + longN.slice(0, 4).map((i) => where(i)).join('; ') + '.');
    if (worstBar && worstBar[1] >= 1) parts.push(`El compás con más problemas fue el ${worstBar[0] === '0' ? 'inicio' : worstBar[0]}.`);
    parts.push('¿Qué estuvo bien, qué corrijo primero y cómo lo practico? Muéstrame la parte difícil.');
    const excerpt = worstBar ? E.filter((_, i) => String(bar(i)) === worstBar[0] || String(bar(i)) === String(Number(worstBar[0]) + 1)) : [];
    const good = pct >= 90 ? `¡Muy bien! Tocaste ${ok.length} de ${E.length} notas correctas.` : pct >= 60 ? `Bien: ${ok.length} de ${E.length} notas correctas. Ya tienes la mayor parte de la canción.` : `Tocaste ${ok.length} de ${E.length} notas correctas. Vamos por partes, que se puede.`;
    const fix = [];
    if (subs.length) { const o = subs[0]; fix.push(`En la ${where(o.i)} tocaste ${nm(Pl[o.j].m)}, pero era ${nm(E[o.i].m)}.`); }
    else if (miss.length) fix.push(`Te saltaste la ${where(miss[0].i)}: ${nm(E[miss[0].i].m)}.`);
    if (shortN.length) fix.push(`La ${where(shortN[0])} es ${durName(E[shortN[0]].d)}: cuenta en voz alta y no la sueltes antes.`);
    else if (steady != null && steady >= 0.3) fix.push('El pulso fue irregular: practícala con el metrónomo a 60 diciendo «ta» en cada tiempo.');
    let local = [good, ...fix.slice(0, 2)].join(' ');
    if (excerpt.length) local += ` Practica solo el compás ${worstBar[0] === '0' ? 'del inicio' : worstBar[0]} y el siguiente, lento, tres veces seguidas sin error. Escúchalo aquí:\n[tocar: ${excerpt.map((n) => toSolf(n.m, n.d)).join(' ')}]`;
    else if (pct >= 90) local += ' Ahora intenta tocarla un poco más rápido, o juégala en modo Desafío.\n[cancion: ' + song.id + ']';
    return { res, msg: parts.join(' '), local, pct, bpm };
  }
  function listenSession(box, song, onReport) {
    const E = parseSong(song.s);
    const syl = song.ly ? song.ly.split(/[\s-]+/).filter(Boolean).map((x) => x.replace(/_/g, ' ')) : [];
    const minM = Math.min(...E.map((n) => n.m)), maxM = Math.max(...E.map((n) => n.m));
    const lo = 12 * Math.floor(minM / 12); let hi = Math.max(lo + 12, 12 * Math.ceil((maxM + 1) / 12)); while (isBlack(hi)) hi++;
    box.innerHTML = `<p style="font-weight:800;margin:0">Escúchame tocar: «${esc(song.n)}»</p>
      <p class="small mute" style="margin:2px 0 8px">Pon el celular cerca de tu piano y toca a tu ritmo. Arriba ves cada nota con su ritmo (ta = 1 tiempo, ta-a = 2, ti = medio). Yo sigo cada nota y al final te digo qué corregir.</p>
      <div class="rstrip">${E.map((n, i) => `<span data-i="${i}" style="min-width:${Math.round(34 * Math.max(1, n.d))}px"><b>${esc(nm(n.m))}</b><small>${rhythmSyl(n.d)}</small>${syl[i] ? `<em>${esc(syl[i])}</em>` : ''}</span>`).join('')}</div>
      <div class="kbwrap mini"></div>
      <div class="row" style="margin-top:8px"><button class="btn pri" type="button" data-a="go">${ICON.mic} Empezar: escúchame</button><button class="btn sm" type="button" data-a="demo">${ICON.play} Cómo suena</button><button class="btn sm" type="button" data-a="end" hidden>Terminé</button></div>
      <div class="lstat small" aria-live="polite"></div>`;
    const kb = keyboard($('.kbwrap', box), lo, hi, { labels: 'all', small: true }); kb.root.style.height = '130px';
    const chips = $$('.rstrip span', box); const strip = $('.rstrip', box); const stat = $('.lstat', box);
    let k = 0, played = [], off = () => {}, running = false, timers = [];
    const eq = (a, b) => (S.settings.octaveFree ? pc(a) === pc(b) : a === b);
    const mark = () => {
      chips.forEach((c, i) => c.classList.toggle('cur', i === k));
      kb.clear('target'); if (E[k]) { kb.set(E[k].m, 'target'); const c = chips[k]; if (c) strip.scrollLeft = c.offsetLeft - strip.clientWidth / 3; }
    };
    const finish = () => {
      if (!running) return; running = false; off(); off = () => {}; kb.clear('target');
      $('[data-a="end"]', box).hidden = true; $('[data-a="go"]', box).hidden = false; $('[data-a="go"]', box).innerHTML = `${ICON.redo} Otra vez`;
      if (played.length < 3) { stat.textContent = 'Casi no escuché notas. Acerca el celular al piano, toca un poco más fuerte y prueba de nuevo.'; return; }
      const r = analyzePlay(song, E, played);
      chips.forEach((c, i) => { c.classList.remove('cur'); c.classList.toggle('ok', r.res[i] === 'ok'); c.classList.toggle('no', r.res[i] !== 'ok'); });
      stat.textContent = `${r.pct}% de notas correctas${r.bpm ? ` · pulso ≈ ${r.bpm} ppm` : ''}. Verde = bien, rojo = para corregir. El Profe te explica abajo.`;
      onReport && onReport(r);
    };
    const onNote = (e) => {
      if (e.type !== 'note' || !running) return;
      played.push({ m: e.midi, t: e.time }); kb.flash(e.midi, eq(e.midi, E[k] ? E[k].m : -1) ? 'good' : 'heard', 300);
      if (E[k] && eq(e.midi, E[k].m)) k++; else if (E[k + 1] && eq(e.midi, E[k + 1].m)) k += 2;
      stat.textContent = `Te escucho… ${Math.min(k, E.length)} de ${E.length} notas`;
      mark(); if (k >= E.length) timers.push(setTimeout(finish, 1200));
    };
    $('[data-a="go"]', box).onclick = async () => {
      const kind = S.settings.input === 'midi' ? 'midi' : 'mic';
      try { off = await openInput(kind, onNote); } catch (err) { stat.textContent = inputError(kind, err); return; }
      Voice.stop(); k = 0; played = []; running = true; chips.forEach((c) => c.classList.remove('ok', 'no'));
      $('[data-a="go"]', box).hidden = true; $('[data-a="end"]', box).hidden = false; stat.textContent = 'Te escucho. Empieza cuando quieras.'; mark(); Practice.touch();
    };
    $('[data-a="end"]', box).onclick = finish;
    $('[data-a="demo"]', box).onclick = () => {
      timers.forEach(clearTimeout); timers = [];
      const c = A.get(); const spb = 60 / song.bpm; const t0 = c.currentTime + 0.1;
      E.forEach((n, i) => { A.note(n.m, n.d * spb * 0.92, t0 + n.t * spb); timers.push(setTimeout(() => { if (!running) { k = i; mark(); } }, (n.t * spb + 0.1) * 1000)); });
      timers.push(setTimeout(() => { if (!running) { k = 0; mark(); kb.clear('target'); chips.forEach((x) => x.classList.remove('cur')); } }, ((E.at(-1).t + E.at(-1).d) * spb + 0.4) * 1000));
    };
    mark(); kb.clear('target'); chips.forEach((x) => x.classList.remove('cur'));
    return () => { timers.forEach(clearTimeout); off(); };
  }

  const KEY_LS = 'pianoArrayan.aikey';
  const Brain = {
    kind: 'local', sample: null, ready: null, sdk: null, server: false,
    key() { try { return localStorage.getItem(KEY_LS) || ''; } catch { return ''; } },
    setKey(k) { try { if (k) localStorage.setItem(KEY_LS, k); else localStorage.removeItem(KEY_LS); } catch { /* sin almacenamiento */ } this.ready = null; this.kind = 'local'; return this.init(); },
    init() {
      if (this.ready) return this.ready;
      this.ready = (async () => {
        const tries = [];
        try {
          if (window.claude && typeof window.claude.use === 'function') tries.push(Promise.resolve(window.claude.use('sample')).then((s) => { if (s) this.sample = s; }).catch(() => {}));
        } catch { /* fuera de Claude */ }
        if (/^https?:$/.test(location.protocol)) tries.push(fetch('/api/piano/ia', { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : null)).then((j) => { this.server = !!(j && j.available); }).catch(() => {}));
        await Promise.all(tries);
        this.kind = this.sample ? 'claude' : this.key() ? 'key' : this.server ? 'server' : 'local';
        renderAIStat();
      })();
      return this.ready;
    },
    label() { return { claude: 'IA conectada (Claude): conversa de todo', key: 'IA conectada con tu clave: conversa de todo', server: 'IA conectada: conversa de todo', local: 'Profe local: entiende órdenes y aprende de ti sin internet' }[this.kind]; },
    async askKey(msgs) {
      if (!this.sdk) this.sdk = import('./vendor/anthropic.js').then((m) => m.default);
      const Anthropic = await this.sdk;
      const client = new Anthropic({ apiKey: this.key(), dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 90000 });
      const r = await client.beta.messages.create({
        model: 'claude-opus-5-5', max_tokens: 2000,
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        output_config: { effort: 'low' }, system: PROFE_SYS, messages: msgs,
      });
      if (r.stop_reason === 'refusal') return 'Prefiero no responder eso. Volvamos al piano: ¿qué quieres aprender o tocar?';
      return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    },
    async ask(history, localAns) {
      const msgs = history.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-10).map((m) => ({ role: m.role, content: String(m.content) }));
      while (msgs.length && msgs[0].role !== 'user') msgs.shift();
      const last = msgs[msgs.length - 1].content; const perfil = AI.summary() + '\n' + appData();
      const fallback = () => localAns || localAnswer(last);
      if (this.kind === 'claude' && this.sample) {
        try {
          const m2 = msgs.slice(); m2[m2.length - 1] = { role: 'user', content: `${PROFE_SYS}\n\nDatos del alumno y de la app:\n${perfil}\n\nMensaje del alumno:\n${last}` };
          const r = await this.sample(m2, { cache: false });
          if (r && r.text) return r.text.trim();
        } catch (e) { if (e && e.code === 'not_granted') { this.kind = this.key() ? 'key' : 'local'; renderAIStat(); } }
      }
      if (this.kind === 'key') {
        try {
          const m2 = msgs.slice(); m2[m2.length - 1] = { role: 'user', content: `Datos del alumno y de la app:\n${perfil}\n\nMensaje del alumno:\n${last}` };
          const t = await this.askKey(m2); if (t) return t;
        } catch (e) {
          const why = e && e.status === 401 ? 'la clave no es válida' : e && e.status === 429 ? 'hay demasiadas consultas o se acabó el saldo' : e && e.status === 400 ? 'revisa el saldo de tu cuenta' : 'no hay conexión';
          return `No pude conectarme con la IA (${why}). Te respondo yo, el Profe local:\n${fallback()}`;
        }
      }
      if (this.kind === 'server') {
        try {
          const r = await fetch('/api/piano/ia', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'arrayan' }, body: JSON.stringify({ perfil, messages: msgs }) });
          const j = await r.json(); if (r.ok && j.text) return j.text;
        } catch { /* sin conexión: responde el profe local */ }
      }
      return fallback();
    },
  };
  function renderAIStat() { $$('.aistat').forEach((el) => { el.classList.toggle('on', Brain.kind !== 'local'); $('span', el).textContent = Brain.label(); }); $$('.aikey').forEach((el) => { el.hidden = Brain.kind === 'claude' || Brain.kind === 'server'; }); }
  const FACE = '<svg class="face" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#b5642f"/><circle cx="32" cy="34" r="22" fill="#f4e3c8"/><path d="M12 26c2-14 38-18 40 0-6-6-12-8-20-8s-14 2-20 8z" fill="#3a2617"/><circle cx="24" cy="34" r="6" fill="none" stroke="#3a2617" stroke-width="2.5"/><circle cx="40" cy="34" r="6" fill="none" stroke="#3a2617" stroke-width="2.5"/><path d="M30 34h4" stroke="#3a2617" stroke-width="2.5"/><circle cx="24" cy="34" r="2" fill="#3a2617"/><circle cx="40" cy="34" r="2" fill="#3a2617"/><path d="M24 45c4 4 12 4 16 0" stroke="#3a2617" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M50 8v12" stroke="#2f5d44" stroke-width="3"/><ellipse cx="47" cy="20" rx="4" ry="3" fill="#2f5d44"/></svg>';

  routes.profe = (v) => {
    const p = P(); const a = AI.st(); Brain.init();
    const plan = AI.plan(); const w = AI.weak(5); const s = AI.strong(5); const b = AI.bias();
    const songOpts = CATS.map(([cid, cn]) => { const l = allSongs().filter((x) => x.cat === cid); return l.length ? `<optgroup label="${esc(cn)}">${l.map((x) => `<option value="${esc(x.id)}">${esc(x.n)}</option>`).join('')}</optgroup>` : ''; }).join('');
    v.innerHTML = `<section class="band"><div class="wrap"><div class="profe">${FACE}<div><h1 style="margin:0">Profe IA</h1>
      <p class="mute" style="margin:0 0 6px">Conversa, te enseña, te escucha tocar tu piano y aprende de tus aciertos y errores.</p><span class="aistat"><i></i><span></span></span></div></div>
      <div class="bubble" style="margin-top:14px;color:var(--ink)" id="pgreet"></div></div></section>
    <div class="wrap">
      <div class="card listen-card" style="margin-top:16px"><h3 style="margin-top:0">${ICON.mic} Escúchame tocar mi piano</h3>
        <p class="small mute" style="margin:0 0 10px">Elige una canción: el Profe te muestra las teclas y el ritmo, te escucha tocar en tu piano real (a tu ritmo, sin juego) y te dice qué está bien y qué corregir.</p>
        <div class="row"><select id="lsong" aria-label="Canción">${songOpts}</select><button class="btn pri" id="lgo2" type="button">Empezar</button></div></div>
      <div class="sec"><h2>Conversa con el Profe</h2><p class="mute small">Escribe o toca ${ICON.mic} y habla. Prueba: «Enséñame la escala de Re», «Márcame el acorde de La menor», «Quiero tocar Estrellita».</p></div>
      <div class="chips" id="qchips">${['Quiero tocar Estrellita', 'Enséñame la escala de Sol mayor', 'Márcame el acorde de La menor', '¿Qué practico hoy?', '¿En qué me equivoco?', '¿Cómo leo la clave de Fa?'].map((q) => `<button type="button">${q}</button>`).join('')}</div>
      <div class="chat" id="chat"></div>
      <form class="ask" id="askf"><button class="btn mic" id="askmic" type="button" aria-label="Hablarle al Profe">${ICON.mic}</button><input type="text" id="askq" placeholder="Pregúntale o pídele algo…" autocomplete="off" maxlength="500" aria-label="Mensaje para el Profe"><button class="btn pri" type="submit">Enviar</button></form>
      <div class="row" style="margin-top:8px"><label class="switch" style="flex:1">El Profe habla en voz alta <input type="checkbox" id="pvoice" ${Voice.on() ? 'checked' : ''}></label><button class="btn sm ghost" id="chatclr" type="button">Borrar conversación</button></div>
      <details class="card aikey" style="margin-top:14px"><summary><b>Conectar la IA de Claude</b> (opcional, para conversar de todo)</summary>
        <p class="small">Sin conexión, el Profe local entiende órdenes (escalas, acordes, canciones, marcar teclas) y aprende de ti. Para que converse y explique como una IA de verdad, pega aquí una clave de la API de Anthropic: créala en <b>console.anthropic.com</b> → API Keys. Se guarda solo en este celular y cada respuesta se cobra a esa cuenta (unos pocos pesos). No la pongas en celulares de otras personas.</p>
        <div class="row"><input type="password" id="pkey" placeholder="sk-ant-…" autocomplete="off" style="flex:1;min-width:200px"><button class="btn pri" id="pkeysave" type="button">Conectar</button><button class="btn ghost" id="pkeydel" type="button">Quitar clave</button></div><p class="small" id="pkeymsg"></p></details>
      <div class="sec"><h2>Tu plan de hoy</h2><p class="mute small">Hecho según lo que el Profe ha visto: lo que cuesta se practica más.</p></div>
      <div class="grid">${plan.map((x, i) => `<button class="card tile" data-pl="${i}" type="button"><div class="ic"><b style="font-size:20px">${i + 1}</b></div><div><h3>${esc(x.t)}</h3><p>${esc(x.why)}</p></div></button>`).join('')}</div>
      <div class="grid two" style="margin-top:16px">
        <div class="card"><h3>Lo que te cuesta</h3>${w.length ? `<div class="wk">${w.map(([k, r]) => `<div class="nr"><span>${esc(cap(AI.label(k)))}</span><div class="bar"><i style="width:${Math.round(r.v * 100)}%;background:var(--bad)"></i></div><span>${Math.round(r.v * 100)}%</span></div>`).join('')}</div>` : '<p class="mute">Aún no veo dificultades que se repitan.</p>'}
          ${b ? `<p class="small" style="margin:10px 0 0">Pulso: llegas ${Math.abs(b)} ms ${b < 0 ? 'antes' : 'después'} en promedio.</p>` : ''}</div>
        <div class="card"><h3>Lo que ya dominas</h3>${s.length ? `<div class="wk">${s.map(([k, r]) => `<div class="nr"><span>${esc(cap(AI.label(k)))}</span><div class="bar"><i style="width:${Math.round(r.v * 100)}%;background:var(--ok)"></i></div><span>${Math.round(r.v * 100)}%</span></div>`).join('')}</div>` : '<p class="mute">Juega y practica: aquí aparecerán tus fortalezas.</p>'}</div>
      </div>
      <div class="sec"><h2>Logros</h2></div>
      <div class="ach">${a.ach.slice(-14).reverse().map((x) => `<span>${esc(x.txt)}</span>`).join('') || '<p class="mute">Tu primer logro está a una canción de distancia.</p>'}</div>
      <div class="sec"><h2>Historial</h2></div>
      <div class="card">${a.log.slice(-12).reverse().map((l) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span><b>${esc(l.t)}</b><br><span class="mute small">${esc(l.d)}${l.mal ? ' · le costó: ' + esc(l.mal) : ''}</span></span>${l.acc != null ? `<span class="pill">${l.acc}%</span>` : ''}</div>`).join('') || '<p class="mute">Sin actividades todavía.</p>'}</div>
    </div>`;
    $('#pgreet', v).textContent = AI.greeting();
    renderAIStat();
    $$('[data-pl]', v).forEach((btn) => btn.addEventListener('click', () => { const x = plan[Number(btn.dataset.pl)]; actGo({ r: x.r, p: x.p }); }));
    const chatEl = $('#chat', v); const cleanups = [];
    const ctx = { onReport: (r) => send(r.msg, r.local) };
    const renderMsg = (m, fresh) => {
      const d = document.createElement('div');
      if (m.role === 'user') { d.className = 'me'; d.textContent = m.content.length > 260 ? m.content.slice(0, 240) + '…' : m.content; return d; }
      d.className = 'bot profe'; d.innerHTML = FACE; const bb = document.createElement('div'); bb.className = 'bubble';
      const { clean, acts } = parseActions(m.content); const tx = document.createElement('div'); tx.textContent = clean; bb.appendChild(tx);
      let first = null;
      acts.forEach((ac) => { const r = renderAction(bb, ac, fresh && !first, ctx); if (typeof r === 'function' && !first) first = r; });
      if (acts.some((x) => x.k !== 'cancion' && x.k !== 'ir')) d.classList.add('wide');
      d.appendChild(bb);
      if (fresh) { Voice.speak(clean); if (first) setTimeout(first, 400); }
      return d;
    };
    const drawChat = () => {
      cleanups.splice(0).forEach((f) => f());
      chatEl.innerHTML = '';
      a.chat.slice(-20).forEach((m) => chatEl.appendChild(renderMsg(m, false)));
    };
    const addMsg = (m, fresh) => { a.chat.push(m); if (a.chat.length > 30) a.chat.splice(0, a.chat.length - 30); const d = renderMsg(m, fresh); chatEl.appendChild(d); return d; };
    let busy = false;
    const send = async (q, localAns) => {
      q = String(q).trim(); if (!q || busy) return; busy = true; Voice.stop();
      addMsg({ role: 'user', content: q });
      const ph = renderMsg({ role: 'assistant', content: 'Pensando…' }, false); chatEl.appendChild(ph);
      ph.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      await Brain.init();
      const ans = await Brain.ask(a.chat, localAns);
      const m = { role: 'assistant', content: ans }; a.chat.push(m); if (a.chat.length > 30) a.chat.splice(0, a.chat.length - 30);
      const nd = renderMsg(m, true); ph.replaceWith(nd);
      save(); busy = false;
      nd.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    ctx.cleanups = cleanups;
    $('#askf', v).addEventListener('submit', (e) => { e.preventDefault(); const i = $('#askq', v); send(i.value); i.value = ''; });
    $$('#qchips button', v).forEach((btn) => btn.addEventListener('click', () => send(btn.textContent)));
    $('#chatclr', v).onclick = () => { a.chat = []; save(); drawChat(); };
    $('#pvoice', v).onchange = (e) => { S.settings.voice = e.target.checked; save(); if (!e.target.checked) Voice.stop(); };
    $('#lgo2', v).onclick = () => {
      const sg = findSong($('#lsong', v).value); if (!sg) return;
      const d = addMsg({ role: 'assistant', content: `¡Dale! Vamos con «${sg.n}». Mira las teclas y el ritmo, escucha cómo suena y luego toca «Empezar: escúchame». Toca a tu ritmo, yo te sigo.\n[escuchar: ${sg.id}]` }, true);
      save(); d.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    // Hablarle al Profe con la voz
    const micBtn = $('#askmic', v); let rec = null;
    if (!Voice.canListen()) micBtn.hidden = true;
    micBtn.onclick = () => {
      if (rec) { try { rec.stop(); } catch { /* nada */ } return; }
      Voice.stop(); const inp = $('#askq', v); inp.value = ''; inp.placeholder = 'Te escucho…'; micBtn.classList.add('on');
      try {
        rec = Voice.listen((txt, fin) => { inp.value = txt; if (fin) { const q = txt; inp.value = ''; send(q); } }, (err) => { rec = null; micBtn.classList.remove('on'); inp.placeholder = 'Pregúntale o pídele algo…'; if (err && err !== 'no-speech' && err !== 'aborted') toast(err === 'not-allowed' ? 'Da permiso de micrófono para hablarle al Profe.' : 'No te entendí, prueba otra vez.'); });
      } catch { rec = null; micBtn.classList.remove('on'); toast('Tu navegador no permite dictar. Usa Chrome.'); }
    };
    // Clave propia de la API
    const msg = (t) => { $('#pkeymsg', v).textContent = t; };
    $('#pkey', v).value = Brain.key() ? '••••••••' + Brain.key().slice(-4) : '';
    $('#pkeysave', v).onclick = async () => {
      const k = $('#pkey', v).value.trim(); if (!/^sk-ant-/.test(k)) { msg('La clave debe empezar con «sk-ant-».'); return; }
      msg('Conectando…'); await Brain.setKey(k);
      try { await Brain.askKey([{ role: 'user', content: 'Responde solo: listo' }]); msg('¡Conectado! Ahora el Profe conversa como una IA de verdad.'); $('#pkey', v).value = '••••••••' + k.slice(-4); }
      catch (e) { msg(e && e.status === 401 ? 'La clave no es válida.' : 'Guardé la clave, pero no pude probarla (revisa tu conexión o el saldo de la cuenta).'); }
      renderAIStat();
    };
    $('#pkeydel', v).onclick = async () => { await Brain.setKey(''); $('#pkey', v).value = ''; msg('Clave quitada. El Profe vuelve al modo local.'); };
    drawChat();
    return () => { cleanups.splice(0).forEach((f) => f()); Voice.stop(); if (rec) try { rec.abort(); } catch { /* nada */ } };
  };

  // ───────────────────────── CAMPANAS MONTESSORI ─────────────────────────
  const BELLS = [60, 62, 64, 65, 67, 69, 71, 72];
  const bellSVG = (base) => `<svg viewBox="0 0 60 96" aria-hidden="true"><path d="M12 46 Q12 12 30 12 Q48 12 48 46 Z" fill="#d8bb6c" stroke="#8a6d2f" stroke-width="2"/><path d="M19 40 Q19 20 28 17" stroke="#fff6d8" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="46" rx="18" ry="4" fill="#b89548" stroke="#8a6d2f" stroke-width="1.5"/><rect x="27.5" y="50" width="5" height="22" fill="#6b5236"/><rect x="8" y="72" width="44" height="14" rx="3" fill="${base}" stroke="#8a7a62" stroke-width="1.5"/></svg>`;
  const BASE_W = '#f7f2e6', BASE_D = '#4a3322';
  routes.campanas = (v, prm) => {
    const si = stageOf(P().age);
    const st = { mode: prm.mode || 'parejas', level: prm.level || (si === 0 ? 1 : 2) };
    v.innerHTML = `<div class="wrap" style="max-width:900px"><h1>Campanas Montessori</h1>
      <p class="mute">Material sensorial de Maria Montessori para educar el oído: emparejar sonidos iguales, ordenarlos de grave a agudo y luego aprender sus nombres. El niño descubre sus propios errores escuchando (control del error).</p>
      ${seg('cmode', [['parejas', 'Parejas'], ['ordenar', 'Ordenar'], ['tres', 'Lección en tres tiempos']], st.mode)}
      <div class="row" style="margin:10px 0">${seg('clvl', [[1, '3 campanas'], [2, '5 campanas'], [3, '8 campanas']], st.level)}</div>
      <div class="card" id="cbox"></div></div>`;
    const box = $('#cbox', v); let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const notesFor = () => (st.level === 1 ? [60, 64, 67] : st.level === 2 ? [60, 62, 64, 65, 67] : BELLS);
    const ring = (m) => { A.note(m, 1.6, 0, 0.7); Practice.touch(); };
    const finish = (txt, key) => { AI.ach('campanas:' + key + st.level, txt); award(15); if (prm.lesson) markLesson(prm.lesson); };

    function parejas() {
      const ref = notesFor(); let mys = shuffle(ref); const paired = new Set(); let sel = null; let errs = 0;
      const draw = (msg = 'Toca una campana de base café para escucharla y luego busca la campana blanca que suena igual.') => {
        box.innerHTML = `<p style="font-weight:700">${esc(msg)}</p>
          <p class="small mute" style="margin:0">Campanas de control (base blanca)</p>
          <div class="bells">${ref.map((m, j) => `<button type="button" class="bellbtn" data-r="${j}" aria-label="Campana blanca ${j + 1}">${bellSVG(BASE_W)}<span>${paired.has(m) ? esc(nm(m)) : '&nbsp;'}</span></button>`).join('')}</div><div class="shelf"></div>
          <p class="small mute" style="margin:0">Busca su pareja (base café)</p>
          <div class="bells">${mys.map((m, i) => `<button type="button" class="bellbtn${sel === i ? ' sel' : ''}${paired.has(m) ? ' done' : ''}" data-m="${i}" ${paired.has(m) ? 'disabled' : ''} aria-label="Campana café ${i + 1}">${bellSVG(BASE_D)}<span>${paired.has(m) ? '✓' : '&nbsp;'}</span></button>`).join('')}</div><div class="shelf"></div>
          <div class="row"><button class="btn" id="cnew" type="button">Mezclar de nuevo</button></div>`;
        $$('[data-m]', box).forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.m); sel = i; ring(mys[i]); draw('Ahora toca la campana blanca que suena igual.'); }));
        $$('[data-r]', box).forEach((b) => b.addEventListener('click', () => {
          const j = Number(b.dataset.r); ring(ref[j]);
          if (sel === null) return;
          if (mys[sel] === ref[j]) {
            paired.add(ref[j]); AI.obs('campana:parejas', true); sel = null;
            if (paired.size === ref.length) { AI.log({ t: 'Campanas: parejas', acc: Math.round((ref.length / (ref.length + errs)) * 100) }); finish('Emparejaste todas las campanas', 'parejas'); later(() => draw('¡Encontraste todas las parejas! Cada campana tiene su gemela.'), 300); }
            else later(() => draw('Suenan igual: ¡pareja encontrada! Busca la siguiente.'), 250);
          } else {
            errs++; AI.obs('campana:parejas', false);
            const a2 = mys[sel], b2 = ref[j];
            later(() => { A.note(a2, 0.9); later(() => A.note(b2, 0.9), 900); }, 900);
            later(() => draw('Escucha las dos otra vez: ¿suenan igual o distinto?'), 200);
          }
        }));
        $('#cnew', box).onclick = () => { mys = shuffle(ref); paired.clear(); sel = null; errs = 0; draw(); };
      };
      draw();
    }

    function ordenar() {
      const sorted = notesFor().slice(); let order; do { order = shuffle(sorted); } while (order.every((m, i) => m === sorted[i]));
      let sel = null; let checked = false; let tries = 0;
      const draw = (msg = 'Toca una campana para escucharla. Toca otra para cambiarlas de lugar. Ordénalas de la más grave (izquierda) a la más aguda (derecha).') => {
        box.innerHTML = `<p style="font-weight:700">${esc(msg)}</p>
          <div class="bells">${order.map((m, i) => `<button type="button" class="bellbtn${sel === i ? ' sel' : ''}" data-i="${i}" aria-label="Campana ${i + 1}">${bellSVG(BASE_D)}<span class="mark${checked ? (m === sorted[i] ? ' ok' : ' no') : ''}"></span></button>`).join('')}</div><div class="shelf"></div>
          <div class="row"><button class="btn" id="cplayall" type="button">${ICON.ear} Escuchar de izquierda a derecha</button><button class="btn pri" id="ccheck" type="button">Comprobar</button></div>`;
        $$('[data-i]', box).forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.dataset.i); checked = false;
          if (sel === null) { sel = i; ring(order[i]); }
          else if (sel === i) { sel = null; ring(order[i]); }
          else { [order[sel], order[i]] = [order[i], order[sel]]; sel = null; ring(order[i]); }
          draw();
        }));
        $('#cplayall', box).onclick = () => { const t0 = A.now() + 0.05; order.forEach((m, i) => A.note(m, 0.6, t0 + i * 0.55, 0.7)); Practice.touch(); };
        $('#ccheck', box).onclick = () => {
          tries++; checked = true; const ok = order.every((m, i) => m === sorted[i]);
          AI.obs('campana:ordenar', ok);
          if (ok) { AI.log({ t: 'Campanas: ordenar', acc: Math.round(100 / tries) }); finish('Ordenaste las campanas de grave a agudo', 'ordenar'); const t0 = A.now() + 0.05; order.forEach((m, i) => A.note(m, 0.5, t0 + i * 0.4, 0.7)); draw('¡Perfecto! Escucha cómo suben como una escalera.'); }
          else draw('Los puntos verdes ya están en su lugar. Escucha las demás y sigue ordenando.');
        };
      };
      draw();
    }

    function tres() {
      const pool = notesFor().filter((m) => m < 72);
      const set = []; while (set.length < Math.min(3, pool.length)) { const m = AI.pick(pool.filter((x) => !set.includes(x)), (x) => 'campana:tres:' + SOL[pc(x)]); set.push(m); }
      let period = 1, k = 0, okCount = 0, target = null, opts = [];
      const head = () => `<div class="period">${['1. Esto es…', '2. Muéstrame…', '3. ¿Cómo se llama?'].map((t, i) => `<span class="${period === i + 1 ? 'on' : ''}">${t}</span>`).join('')}</div>`;
      const draw = (msg = '') => {
        if (period === 1) {
          const m = set[k];
          box.innerHTML = `${head()}<p style="font-weight:700">Primer tiempo: presentamos cada campana con su nombre.</p><div style="max-width:140px;margin:0 auto;text-align:center"><button type="button" class="bellbtn" id="b1">${bellSVG(BASE_W)}</button><h2 style="margin:6px 0">Esto es ${esc(nm(m))}</h2></div>
            <div class="row" style="justify-content:center"><button class="btn" id="bhear" type="button">${ICON.ear} Escuchar</button><button class="btn pri" id="bnext" type="button">Siguiente</button></div>`;
          ring(m);
          $('#b1', box).onclick = () => ring(m); $('#bhear', box).onclick = () => ring(m);
          $('#bnext', box).onclick = () => { k++; if (k >= set.length) { period = 2; okCount = 0; newQ(); } draw(); };
        } else if (period === 2) {
          box.innerHTML = `${head()}<p style="font-weight:700">${esc(msg || `Segundo tiempo: escucha las campanas y muéstrame ${nm(target)}.`)}</p>
            <div class="bells">${opts.map((m, i) => `<div style="display:grid;gap:6px;justify-items:center"><button type="button" class="bellbtn" data-o="${i}" aria-label="Campana ${i + 1}">${bellSVG(BASE_W)}</button><button type="button" class="btn sm" data-c="${i}">Esta es ${esc(nm(target))}</button></div>`).join('')}</div>`;
          $$('[data-o]', box).forEach((b) => b.addEventListener('click', () => ring(opts[Number(b.dataset.o)])));
          $$('[data-c]', box).forEach((b) => b.addEventListener('click', () => {
            const m = opts[Number(b.dataset.c)]; ring(m);
            const ok = m === target; AI.obs('campana:tres:' + SOL[pc(target)], ok);
            if (ok) { okCount++; if (okCount >= 3) { period = 3; okCount = 0; newQ(); draw(); } else { newQ(); draw('¡Sí! Muéstrame otra.'); } }
            else { period = 1; k = set.indexOf(target); draw(); } // Montessori: sin «incorrecto», se vuelve a presentar
          }));
        } else {
          box.innerHTML = `${head()}<p style="font-weight:700">${esc(msg || 'Tercer tiempo: escucha esta campana. ¿Cómo se llama?')}</p>
            <div style="max-width:140px;margin:0 auto"><button type="button" class="bellbtn" id="b3">${bellSVG(BASE_W)}</button></div>
            <div class="answers">${shuffle(set).map((m) => `<button type="button" data-n="${m}">${esc(nm(m))}</button>`).join('')}</div>`;
          ring(target); $('#b3', box).onclick = () => ring(target);
          $$('[data-n]', box).forEach((b) => b.addEventListener('click', () => {
            const ok = Number(b.dataset.n) === target; AI.obs('campana:tres:' + SOL[pc(target)], ok);
            if (ok) {
              okCount++;
              if (okCount >= 3) { AI.log({ t: 'Campanas: tres tiempos ' + set.map((m) => SOL[pc(m)]).join('-'), acc: 100 }); finish('Aprendiste los nombres de ' + set.map((m) => SOL[pc(m)]).join(', '), 'tres'); box.innerHTML = `<h2>¡Ya conoces ${esc(set.map((m) => nm(m)).join(', '))}!</h2><p>Búscalas ahora en tu piano: cada campana vive en una tecla.</p><button class="btn pri" id="bagain" type="button">Aprender otras</button>`; $('#bagain', box).onclick = tres; return; }
              newQ(); draw('¡Muy bien! Otra más.');
            } else { period = 2; okCount = 0; newQ(); draw(); }
          }));
        }
      };
      const newQ = () => { target = pick(set); opts = shuffle(set); };
      draw();
    }
    const run = () => { timers.forEach(clearTimeout); timers = []; ({ parejas, ordenar, tres })[st.mode](); };
    onSeg(v, 'cmode', (x) => { st.mode = x; run(); });
    onSeg(v, 'clvl', (x) => { st.level = Number(x); run(); });
    run();
    return () => timers.forEach(clearTimeout);
  };

  // ───────────────────────── MIS CANCIONES ─────────────────────────
  const SOLF = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
  function solfParse(text) {
    const out = [], bad = [];
    for (const raw of String(text).trim().split(/\s+/)) {
      if (!raw) continue;
      if (raw === '|') { out.push('|'); continue; }
      const mm = /^(do|re|mi|fa|sol|la|si|[a-g]|s|r|silencio)([#♯b♭]?)(\d)?(?:-(\d*\.?\d+))?$/i.exec(raw);
      if (!mm) { bad.push(raw); continue; }
      const d = mm[4] ? parseFloat(mm[4]) : 1;
      if (!(d > 0 && d <= 8)) { bad.push(raw); continue; }
      const w = mm[1].toLowerCase();
      if (w === 's' || w === 'r' || w === 'silencio') { out.push('R-' + d); continue; }
      const L = SOLF[w] || w.toUpperCase();
      const acc = mm[2] ? (/[#♯]/.test(mm[2]) ? '#' : 'b') : '';
      const o = mm[3] ? Number(mm[3]) : 4;
      if (o < 1 || o > 7) { bad.push(raw); continue; }
      out.push(`${L}${acc}${o}${d !== 1 ? '-' + d : ''}`);
    }
    return { s: out.join(' '), bad };
  }
  const toSolf = (m, d) => `${SOL[pc(m)].replace('♯', '#')}${octOf(m) !== 4 ? octOf(m) : ''}${d !== 1 ? '-' + String(d).replace(/^0\./, '.') : ''}`;
  routes.canciones = (v) => {
    S.custom = S.custom || [];
    let editing = null; let rec = null; let offRec = () => {};
    v.innerHTML = `<div class="wrap" style="max-width:860px"><h1>Mis canciones</h1>
      <p class="mute">Agrega las canciones que cantan en tu casa o en el colegio: escríbelas con Do-Re-Mi o tócalas en tu piano y la app las escribe por ti. Luego aparecen en el juego, que te escucha y corrige.</p>
      <div class="card" style="display:grid;gap:12px">
        <label class="f">Nombre<input type="text" id="cn" maxlength="40" placeholder="Ej.: Arroz con leche" autocomplete="off"></label>
        <div class="row"><label class="f">Tempo<input type="number" id="cb" min="40" max="200" value="90" style="width:7em"></label>
          <label class="f">Compás<select id="cm"><option value="2">2/4</option><option value="3">3/4</option><option value="4" selected>4/4</option></select></label>
          <label class="f">Desde<select id="ca">${[3, 4, 5, 6, 7, 8, 10, 12].map((a) => `<option value="${a}">${a} años</option>`).join('')}</select></label></div>
        <label class="f">Notas<textarea id="cs" spellcheck="false" placeholder="Do Re Mi Do | Do Re Mi Do | Mi Fa Sol-2"></textarea></label>
        <details><summary>Cómo escribir las notas</summary><ul class="small">
          <li>Separa cada nota con un espacio: <b>Do Re Mi Fa Sol</b>. También sirve C D E F G.</li>
          <li>Duración después de un guion: <b>Sol-2</b> dura 2 tiempos, <b>Re-.5</b> medio tiempo. Sin guion dura 1 tiempo.</li>
          <li>Octava con un número: <b>Do5</b> es el Do agudo, <b>Sol3</b> el grave. Sin número, la octava del Do central.</li>
          <li>Sostenido y bemol: <b>Fa#</b>, <b>Sib</b>. Silencio: <b>S-1</b>. La barra <b>|</b> separa compases (opcional).</li></ul></details>
        <label class="f">Letra (opcional: separa las sílabas con espacios o guiones)<input type="text" id="cl" placeholder="A-rroz con le-che me quie-ro ca-sar" autocomplete="off"></label>
        <div class="feedback" id="cerr"></div>
        <div class="row"><button class="btn" id="crec" type="button">${ICON.mic} Grabar tocando</button><button class="btn" id="cplay" type="button">${ICON.play} Escuchar</button><button class="btn pri" id="csave" type="button">Guardar canción</button><button class="btn ghost" id="cclear" type="button">Nueva</button></div>
        <p class="small mute" id="crecinfo" style="margin:0">Grabar: toca la melodía en tu piano, una nota a la vez y a un ritmo parejo. Al detener, la app la escribe y puedes corregirla.</p>
      </div>
      <div class="sec"><h2>Guardadas</h2></div><div class="grid two" id="clist"></div></div>`;
    const err = (t, ok) => { const e = $('#cerr', v); e.textContent = t; e.className = 'feedback ' + (ok ? 'ok' : 'no'); };
    const read = () => {
      const { s, bad } = solfParse($('#cs', v).value);
      if (bad.length) { err('No entiendo: ' + bad.slice(0, 5).join(', ')); return null; }
      if (!parseSong(s).length) { err('Escribe al menos una nota.'); return null; }
      return s;
    };
    const list = () => {
      $('#clist', v).innerHTML = S.custom.map((c) => `<div class="card"><h3>${esc(c.n)}</h3><p class="mute small">${parseSong(c.s).length} notas · ${c.bpm} ppm · ${c.meter}/4</p><div class="row"><button class="btn sm pri" data-play="${esc(c.id)}" type="button">Jugar</button><button class="btn sm" data-edit="${esc(c.id)}" type="button">Editar</button><button class="btn sm ghost" data-del="${esc(c.id)}" type="button">Borrar</button></div></div>`).join('') || '<p class="mute">Todavía no hay canciones propias.</p>';
      $$('[data-play]', v).forEach((b) => b.addEventListener('click', () => go('juego', { song: b.dataset.play })));
      $$('[data-edit]', v).forEach((b) => b.addEventListener('click', () => { const c = S.custom.find((x) => x.id === b.dataset.edit); if (!c) return; editing = c.id; $('#cn', v).value = c.n; $('#cb', v).value = c.bpm; $('#cm', v).value = c.meter; $('#ca', v).value = parseInt(c.age, 10) || 3; $('#cl', v).value = c.ly || ''; $('#cs', v).value = parseSong(c.s).map((n) => toSolf(n.m, n.d)).join(' '); window.scrollTo(0, 0); }));
      $$('[data-del]', v).forEach((b) => b.addEventListener('click', () => { S.custom = S.custom.filter((x) => x.id !== b.dataset.del); save(); list(); }));
    };
    $('#cplay', v).onclick = () => { const s = read(); if (!s) return; err(''); const spb = 60 / (Number($('#cb', v).value) || 90); const t0 = A.now() + 0.1; parseSong(s).forEach((n) => A.note(n.m, n.d * spb * 0.92, t0 + n.t * spb)); };
    $('#csave', v).onclick = () => {
      const s = read(); if (!s) return;
      const n = $('#cn', v).value.trim(); if (!n) { err('Ponle un nombre a la canción.'); $('#cn', v).focus(); return; }
      const c = { id: editing || 'c' + Date.now().toString(36), n, by: 'Mi canción', cat: 'mia', lvl: 2, age: $('#ca', v).value + '+', bpm: clamp(Number($('#cb', v).value) || 90, 40, 200), meter: Number($('#cm', v).value), key: 0, s, ly: $('#cl', v).value.trim(), tip: 'Canción agregada por ti. Escúchala primero y luego tócala en modo Aprender.' };
      const i = S.custom.findIndex((x) => x.id === c.id); if (i >= 0) S.custom[i] = c; else S.custom.push(c);
      editing = c.id; save(); list(); err('Guardada. Ya aparece en Jugar.', true); AI.ach('mia', 'Agregaste tu propia canción');
    };
    $('#cclear', v).onclick = () => { editing = null; ['cn', 'cs', 'cl'].forEach((id) => ($('#' + id, v).value = '')); err(''); };
    $('#crec', v).onclick = async () => {
      if (rec) { // detener y transcribir
        offRec(); offRec = () => {}; const got = rec; rec = null; $('#crec', v).innerHTML = `${ICON.mic} Grabar tocando`;
        if (got.length < 2) { err('No escuché notas suficientes. Acerca el celular al piano y toca más fuerte.'); return; }
        const ioi = got.slice(1).map((x, i) => x.t - got[i].t).filter((x) => x > 0.08);
        const beat = ioi.slice().sort((a, b) => a - b)[Math.floor(ioi.length / 2)] || 0.6;
        const toks = got.map((x, i) => { const d = i < got.length - 1 ? clamp(Math.round(((got[i + 1].t - x.t) / beat) * 2) / 2, 0.5, 4) : 2; return toSolf(x.m, d); });
        $('#cs', v).value = toks.join(' '); $('#cb', v).value = clamp(Math.round(60 / beat), 40, 200);
        err(`Escribí ${got.length} notas. Escúchala y corrige lo que haga falta.`, true); return;
      }
      const kind = S.settings.input === 'midi' ? 'midi' : 'mic';
      try {
        rec = []; offRec = await openInput(kind, (e) => { if (e.type === 'note' && rec) { rec.push({ m: e.midi, t: e.time }); $('#crecinfo', v).textContent = `Grabando… ${rec.length} notas: ${rec.slice(-8).map((x) => nmo(x.m)).join(' ')}`; } });
        $('#crec', v).innerHTML = `${ICON.stop} Detener y escribir`;
      } catch (e) { rec = null; err(inputError(kind, e)); }
    };
    list();
    return () => { offRec(); };
  };

  routes.mas = (v) => {
    v.innerHTML = `<div class="wrap"><h1>Más herramientas</h1><div class="grid">
      ${[['profe', 'hint', 'Profe IA', 'Aprende de tus aciertos y errores y te arma un plan'], ['campanas', 'tune', 'Campanas Montessori', 'Parejas, ordenar y lección en tres tiempos'], ['canciones', 'note', 'Mis canciones', 'Agrega canciones chilenas escribiéndolas o tocándolas'], ['oido', 'ear', 'Entrenar el oído', 'Agudo/grave, notas, intervalos y acordes'], ['ritmo', 'drum', 'Ritmo', 'Patrones Kodály con palmas o piano'], ['lectura', 'eye', 'Leer notas', 'Claves de Sol y Fa, contrarreloj'], ['metronomo', 'metro', 'Metrónomo', 'Compases, subdivisión y tap'], ['detector', 'tune', '¿Qué nota toqué?', 'Detector de notas y afinador'], ['progreso', 'chart', 'Progreso', 'Alumnos, estrellas y minutos'], ['guia', 'book', 'Guía del profesor', 'Métodos y consejos por edad'], ['ajustes', 'gear', 'Ajustes', 'Nombres de notas, micrófono e instalación']]
        .map(([r, ic, t, d]) => `<a class="card tile" href="#${r}"><div class="ic">${ICON[ic]}</div><div><h3>${t}</h3><p>${d}</p></div></a>`).join('')}</div></div>`;
  };

  // ───────────────────────── PROGRESO ─────────────────────────
  routes.progreso = (v) => {
    const p = P();
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return [d.toLocaleDateString('es', { weekday: 'short' }), Math.round(p.minutes[k] || 0)]; });
    const maxM = Math.max(GOAL_MIN[stageOf(p.age)], ...days.map((d) => d[1]));
    const totalStars = Object.values(p.best).reduce((a, b) => a + (b.stars || 0), 0);
    v.innerHTML = `<div class="wrap"><h1>Progreso de ${esc(p.name)}</h1>
      <div class="statgrid"><div><b>${levelOf(p.xp)}</b><span>nivel</span></div><div><b>${totalStars}</b><span>estrellas</span></div><div><b>${streak(p)}</b><span>días seguidos</span></div></div>
      <div class="card"><h3>Minutos de práctica · últimos 7 días</h3><div class="notebars">${days.map(([d, m]) => `<div class="nr"><span>${esc(d)}</span><div class="bar"><i style="width:${(m / maxM) * 100}%"></i></div><span>${m}′</span></div>`).join('')}</div><p class="mute small">Meta diaria para su etapa: ${GOAL_MIN[stageOf(p.age)]} minutos.</p></div>
      <div class="sec"><h2>Canciones</h2></div>
      <div class="card">${allSongs().map((s) => { const b = p.best[s.id]; return `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span><b>${esc(s.n)}</b><br><span class="mute small">${b ? `${b.score} pts · ${b.acc}% · ${esc(b.date)}` : 'Sin jugar'}</span></span>${stars(b ? b.stars : 0)}</div>`; }).join('')}</div>
      <div class="sec"><h2>Lecciones por etapa</h2></div>
      <div class="card age-steps">${STAGES.map((s) => { const n = s.lessons.filter((l) => p.done[l.id]).length; return `<div class="st"><b>${esc(s.ages)}</b><div class="bar" style="height:28px"><i style="width:${(n / s.lessons.length) * 100}%;background:${s.color}"></i></div></div>`; }).join('')}</div>
      <div class="sec"><h2>Alumnos en este celular</h2><p class="mute small">Cada niño o adulto tiene su propio progreso. Los datos quedan solo en este dispositivo.</p></div>
      <div class="grid">${S.profiles.map((x) => `<div class="card tile"><span class="avatar" style="background:${x.color};width:48px;height:48px">${esc(x.name.slice(0, 1).toUpperCase())}</span><div style="flex:1"><h3>${esc(x.name)}</h3><p>${x.age >= 21 ? 'Adulto' : x.age + ' años'} · ${esc(STAGES[stageOf(x.age)].n)} · nivel ${levelOf(x.xp)}</p></div><button class="btn sm" data-use="${x.id}" type="button">${x.id === S.cur ? 'Activo' : 'Usar'}</button></div>`).join('')}
        <button class="card tile" id="padd" type="button"><div class="ic"><b style="font-size:26px">+</b></div><div><h3>Nuevo alumno</h3><p>Niño, joven o adulto</p></div></button></div>
      ${S.cur ? `<div class="row" style="margin-top:14px"><button class="btn" id="pedit" type="button">Editar a ${esc(p.name)}</button><button class="btn ghost" id="pdel" type="button">Eliminar alumno</button></div>` : ''}</div>`;
    $$('[data-use]', v).forEach((b) => b.addEventListener('click', () => { S.cur = b.dataset.use; save(); renderWho(); render(); }));
    $('#padd', v).onclick = () => profileForm();
    $('#pedit', v) && ($('#pedit', v).onclick = () => profileForm(p));
    $('#pdel', v) && ($('#pdel', v).onclick = () => sheet(`<h2>¿Eliminar a ${esc(p.name)}?</h2><p>Se borrará su progreso de este celular. No se puede deshacer.</p><div class="row"><button class="btn pri" id="pdok" type="button">Eliminar</button><button class="btn" data-close type="button">Cancelar</button></div>`, (c, close) => { $('#pdok', c).onclick = () => { S.profiles = S.profiles.filter((x) => x.id !== p.id); S.cur = S.profiles[0]?.id || null; save(); close(); renderWho(); render(); }; }));
  };
  function profileForm(edit) {
    let color = edit ? edit.color : COLORS[S.profiles.length % COLORS.length];
    sheet(`<h2>${edit ? 'Editar alumno' : 'Nuevo alumno'}</h2>
      <div style="display:grid;gap:12px"><label class="f">Nombre<input type="text" id="pfn" maxlength="24" value="${edit ? esc(edit.name) : ''}" placeholder="Ej.: Sofía" autocomplete="off"></label>
      <label class="f">Edad<select id="pfa">${Array.from({ length: 18 }, (_, i) => i + 3).map((a) => `<option value="${a}" ${edit && edit.age === a ? 'selected' : !edit && a === 7 ? 'selected' : ''}>${a} años</option>`).join('')}<option value="21" ${edit && edit.age >= 21 ? 'selected' : ''}>Adulto (21+)</option></select></label>
      <div class="f">Color<div class="row" id="pfc">${COLORS.map((c) => `<button type="button" data-c="${c}" aria-label="Color" style="width:44px;height:44px;border-radius:50%;border:3px solid ${c === color ? 'var(--ink)' : 'transparent'};background:${c};cursor:pointer"></button>`).join('')}</div></div>
      <p class="mute small" id="pfs"></p></div>
      <div class="row" style="margin-top:14px"><button class="btn pri big" id="pfok" type="button">Guardar</button><button class="btn ghost" data-close type="button">Cancelar</button></div>`,
    (c, close) => {
      const upd = () => { const a = Number($('#pfa', c).value); const s = STAGES[stageOf(a)]; $('#pfs', c).textContent = `Etapa sugerida: ${s.n} (${s.ages}) · sesiones de ${s.min} minutos.`; };
      $('#pfa', c).onchange = upd; upd();
      $('#pfc', c).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; color = b.dataset.c; $$('#pfc button', c).forEach((x) => (x.style.borderColor = x === b ? 'var(--ink)' : 'transparent')); });
      $('#pfok', c).onclick = () => {
        const name = $('#pfn', c).value.trim(); if (!name) { $('#pfn', c).focus(); return; }
        const age = Number($('#pfa', c).value);
        if (edit) Object.assign(edit, { name, age, color }); else { const np = newProfile(name, age, color); S.profiles.push(np); S.cur = np.id; }
        S.welcomed = true; save(); close(); renderWho(); render();
      };
      setTimeout(() => $('#pfn', c)?.focus(), 50);
    });
  }
  function whoSheet() {
    sheet(`<h2>¿Quién va a tocar?</h2><div style="display:grid;gap:8px">${S.profiles.map((x) => `<button class="card tile" data-p="${x.id}" type="button"><span class="avatar" style="background:${x.color}">${esc(x.name.slice(0, 1).toUpperCase())}</span><div><h3>${esc(x.name)}</h3><p>${x.age >= 21 ? 'Adulto' : x.age + ' años'} · nivel ${levelOf(x.xp)}${x.id === S.cur ? ' · activo' : ''}</p></div></button>`).join('')}
      <button class="card tile" id="wadd" type="button"><div class="ic"><b style="font-size:26px">+</b></div><div><h3>Nuevo alumno</h3><p>Cada uno guarda su progreso</p></div></button></div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-close type="button">Cerrar</button></div>`,
    (c, close) => {
      $$('[data-p]', c).forEach((b) => b.addEventListener('click', () => { S.cur = b.dataset.p; save(); close(); renderWho(); render(); }));
      $('#wadd', c).onclick = () => { close(); profileForm(); };
    });
  }

  // ───────────────────────── GUÍA DEL PROFESOR ─────────────────────────
  routes.guia = (v) => {
    const methods = [
      ['Montessori', 'Ambiente preparado, material concreto y autocorregible («control del error»), el adulto como guía. Las campanas de Montessori educan el oído: emparejar, ordenar de grave a agudo y luego nombrar con la lección en tres tiempos («esto es…», «muéstrame…», «¿cómo se llama?»).', 'Campanas Montessori, colores por nota, el error se muestra con calma («escucha otra vez») y el niño elige qué practicar.'],
      ['Suzuki', 'Desde los 3 años. Aprender como la lengua materna: escuchar mucho, imitar, repetir, con el padre o la madre como «profesor en casa». La lectura llega después.', 'Modo Aprender + escuchar la canción antes de tocar.'],
      ['Kodály', 'Canto, solfeo (Do-Re-Mi) y sílabas rítmicas (ta, ti-ti). Lo que se canta se entiende.', 'Ritmo con sílabas y entrenamiento de oído.'],
      ['Orff', 'Hacer música jugando: cuerpo, percusión, improvisación con pocas notas (pentatónica).', 'Pentatónica en el teclado e improvisación libre.'],
      ['Dalcroze', 'El cuerpo siente el pulso, el compás y la altura antes que los dedos.', 'Agudo/grave con movimiento y metrónomo para caminar el pulso.'],
      ['Faber / Alfred / Bastien', 'Métodos graduados: posiciones de 5 dedos, lectura por intervalos y repertorio motivador por niveles.', 'Ruta por etapas, posiciones de Do y Sol, lectura por niveles.'],
      ['Hanon, Czerny, Bach', 'Técnica sistemática y repertorio formativo para adolescentes y jóvenes.', 'Metrónomo, escalas con digitación y Minueto en Sol.'],
    ];
    v.innerHTML = `<div class="wrap guide" style="max-width:900px"><h1>Guía del profesor</h1>
      <p>Esta app sigue una idea simple: <b>primero el oído y el cuerpo, luego la lectura, siempre con constancia diaria</b>. Combina los grandes métodos de enseñanza del piano y los adapta a cada edad.</p>
      <h2>Las cinco etapas</h2>
      <div class="card age-steps">${STAGES.map((s) => `<div class="st"><b>${esc(s.ages)}</b><i style="background:${s.color};width:${30 + s.min}%">${esc(s.n)} · ${s.min} min/día</i></div>`).join('')}</div>
      ${STAGES.map((s) => `<details><summary>${esc(s.ages)} · ${esc(s.n)}</summary><p>${esc(s.d)}</p><ul>${s.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></details>`).join('')}
      <h2>Métodos que inspiran la app</h2>
      <div class="method">${methods.map(([n, d, a]) => `<div class="card"><h3>${n}</h3><p>${d}</p><p class="small mute"><b>En la app:</b> ${a}</p></div>`).join('')}</div>
      <h3>Postura (todas las edades)</h3><ul><li>Banco a una altura en que los antebrazos queden paralelos al suelo; codos un poco por delante del cuerpo.</li><li>Sentarse en la mitad delantera del banco; pies apoyados (en un cajón si no llegan).</li><li>Dedos curvos, tocar con la yema, muñeca alineada y suelta.</li><li>Hombros abajo. Si algo duele, se para.</li></ul>
      <h3>Cómo estructurar la práctica</h3><ol><li><b>Calentamiento</b> (10%): 5 dedos, escalas lentas.</li><li><b>Técnica</b> (20%): escala/arpegio del día, con metrónomo.</li><li><b>Lectura</b> (15%): algo nuevo y sencillo cada día.</li><li><b>Repertorio</b> (45%): por secciones; lo difícil primero, lento.</li><li><b>Juego o improvisación</b> (10%): terminar con algo que guste.</li></ol>
      <h3>Practicar juntos con la app</h3><ul><li>Pon el celular en el atril, a 30–80 cm del piano, en una sala tranquila.</li><li>Si la app no detecta bien, sube la sensibilidad en Ajustes o acerca el celular. Con piano digital, el cable MIDI es lo más preciso.</li><li>Para niños pequeños usa el modo <b>Aprender</b> (espera cada nota) y la opción «cualquier octava».</li><li>Cada alumno tiene su perfil: el adulto también puede aprender.</li></ul>
      <h3>Cómo corregir</h3><ul><li>Primero lo bueno, luego <b>una sola</b> cosa a mejorar, y termina con ánimo.</li><li>Error repetido = tempo demasiado rápido: bajar al 60–70%.</li><li>Regla de las 3 veces: una sección está aprendida cuando sale bien 3 veces seguidas.</li><li>Frecuencia antes que duración: 15 minutos diarios valen más que 2 horas el sábado.</li></ul>
      <h3>Señales para avanzar de etapa</h3><ul><li>Logra 3 estrellas en las canciones de su etapa en modo Desafío.</li><li>Lee las notas de su nivel con 16/20 aciertos.</li><li>Mantiene el pulso con el metrónomo sin acelerar.</li></ul></div>`;
  };

  // ───────────────────────── AJUSTES ─────────────────────────
  routes.ajustes = (v) => {
    const s = S.settings;
    v.innerHTML = `<div class="wrap" style="max-width:720px"><h1>Ajustes</h1><div class="card" style="display:grid;gap:12px">
      <label class="f">Nombres de las notas ${seg('anames', [['sol', 'Do – Re – Mi'], ['en', 'C – D – E']], s.names)}</label>
      <label class="switch">Colores por nota (ayuda a los más pequeños) <input type="checkbox" id="acol" ${s.colors ? 'checked' : ''}></label>
      <label class="switch">Aceptar notas en cualquier octava <input type="checkbox" id="aoct" ${s.octaveFree ? 'checked' : ''}></label>
      <label class="f">Sensibilidad del micrófono<input type="range" id="asens" min="0" max="1" step="0.05" value="${s.sens}"></label>
      <label class="f"><span>Compensación de retardo del micrófono: <b id="alatv">${Math.round(s.latency * 1000)} ms</b></span><input type="range" id="alat" min="0" max="0.2" step="0.01" value="${s.latency}"></label>
      <label class="f">Volumen de la app<input type="range" id="avol" min="0" max="1" step="0.05" value="${s.volume}"></label>
      <button class="btn" id="amic" type="button">${ICON.mic} Probar micrófono</button><div class="bar"><i id="amicl" style="width:0;background:var(--ok)"></i></div></div>
      <h2 style="margin-top:24px">Instalar en el celular</h2><div class="card"><p><b>Android (Chrome):</b> menú ⋮ → <i>Instalar aplicación</i> o <i>Agregar a pantalla principal</i>.</p><p><b>iPhone / iPad (Safari):</b> botón Compartir → <i>Agregar a pantalla de inicio</i>.</p><p class="mute small" style="margin:0">Funciona sin internet una vez instalada. Los datos de los alumnos quedan solo en este dispositivo.</p></div>
      <h2 style="margin-top:24px">Datos</h2><div class="card"><button class="btn ghost" id="areset" type="button">Borrar todos los datos de este celular</button></div></div>`;
    onSeg(v, 'anames', (x) => { s.names = x; save(); });
    $('#acol', v).onchange = (e) => { s.colors = e.target.checked; save(); };
    $('#aoct', v).onchange = (e) => { s.octaveFree = e.target.checked; save(); };
    $('#asens', v).oninput = (e) => { s.sens = Number(e.target.value); save(); };
    $('#alat', v).oninput = (e) => { s.latency = Number(e.target.value); $('#alatv', v).textContent = Math.round(s.latency * 1000) + ' ms'; save(); };
    $('#avol', v).oninput = (e) => { s.volume = Number(e.target.value); if (A.out) A.out.gain.value = s.volume; save(); };
    let off = () => {};
    $('#amic', v).onclick = async () => {
      if (Ear.on) { off(); Ear.stop(); $('#amic', v).innerHTML = `${ICON.mic} Probar micrófono`; return; }
      try { await Ear.start(); off = Ear.sub((e) => { if (e.type === 'frame') $('#amicl', v).style.width = Math.round(e.level * 100) + '%'; else toast('Oí ' + nmo(e.midi)); }); $('#amic', v).innerHTML = `${ICON.stop} Detener prueba`; } catch (err) { toast(inputError('mic', err)); }
    };
    $('#areset', v).onclick = () => sheet(`<h2>¿Borrar todo?</h2><p>Se eliminarán todos los alumnos y su progreso en este celular.</p><div class="row"><button class="btn pri" id="arok" type="button">Borrar</button><button class="btn" data-close type="button">Cancelar</button></div>`, (c, close) => { $('#arok', c).onclick = () => { S = defaults(); save(); close(); renderWho(); go('inicio'); }; });
    return () => { off(); Ear.stop(); };
  };

  // ───────────────────────── Inicio de la app ─────────────────────────
  $('#who').onclick = whoSheet;
  renderWho();
  Practice.init();
  addEventListener('hashchange', render);
  render();
  if (!S.welcomed && !S.profiles.length) {
    sheet(`<h2>Bienvenido a Piano Arrayán</h2><p>Un profesor de piano de bolsillo para niños desde los 3 años, jóvenes y adultos. Crea un perfil para cada alumno y la app adaptará las lecciones a su edad.</p>
      <div class="row"><button class="btn pri big" id="wnew" type="button">Crear alumno</button><button class="btn ghost" id="wskip" type="button">Probar como invitado</button></div>`,
    (c, close) => { $('#wnew', c).onclick = () => { close(); profileForm(); }; $('#wskip', c).onclick = () => { S.welcomed = true; save(); close(); }; });
  }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
