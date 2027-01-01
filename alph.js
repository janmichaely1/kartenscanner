// Event „Alph-Ruinen“ (Johto): ein zerbrochenes Steinbild durch Schieben zusammensetzen, dann erwachen die Icognito. Ihre Buchstaben ergeben ein Wort, das dem ganzen Team hilft, je übrigem Zug 1 Stufe lang.
// Oben die Regeln (ohne DOM, in Node testbar), dann die Icognito-Buchstaben, unten die gemalten Steinbilder. Prüfen: node tools/alph-pruefen.js
// e = run.event: m = Motiv, b = Stein je Platz (8 = Lücke), k = Züge übrig, w = Wörter zur Wahl, wort = gewähltes Wort, ende = 'klar' | 'zu'
// run.icog = [{ w: Wort, n: Stufen übrig }]
(function (root) {
  'use strict';
  const N = 3, FELDER = N * N, LUECKE = FELDER - 1, MISCH = 10, ZUEGE = 30, WAHL = 3;
  const MOTIVE = ['kabuto', 'amonitas', 'aerodactyl', 'hooh'];
  // mods: Werte wie in trainerMods (cardlocke.js), xp: Erfahrung
  const WORT = {
    KRAFT: { d: '+20 % Schaden', c: '#ff9a4d', mods: { dmgMul: 1.2 } },
    LEBEN: { d: '+20 % max. KP', c: '#ff6f7d', mods: { hpMul: 1.2 } },
    SCHUTZ: { d: '−15 % erlittener Schaden', c: '#7fb4ff', mods: { guard: 0.85 } },
    TEMPO: { d: '−10 % Abklingzeit', c: '#ffe066', mods: { cdTrain: 0.9 } },
    HEILUNG: { d: 'Heilt jede Sekunde 1 % KP', c: '#7fe08a', mods: { regen: 0.01 } },
    WISSEN: { d: '+50 % Erfahrung', c: '#c79bff', xp: 1.5 }
  };
  const nachbarn = i => { const x = i % N, y = i / N | 0, o = []; if (x) o.push(i - 1); if (x < N - 1) o.push(i + 1); if (y) o.push(i - N); if (y < N - 1) o.push(i + N); return o; };
  const klar = b => b.every((v, i) => v === i);
  const zieh = (b, i) => { const l = b.indexOf(LUECKE), c = b.slice(); c[l] = c[i]; c[i] = LUECKE; return c; };
  // Alle Bilder, die genau n Züge vom fertigen entfernt sind
  const rand = {};
  function ring(n) {
    if (rand[n]) return rand[n]; const start = [...Array(FELDER).keys()], da = new Set([start.join('')]); let L = [start];
    for (let t = 0; t < n; t++) { const M = []; for (const b of L) for (const i of nachbarn(b.indexOf(LUECKE))) { const c = zieh(b, i), k = c.join(''); if (!da.has(k)) { da.add(k); M.push(c); } } L = M; }
    return rand[n] = L;
  }
  function neu(e, rnd) { const L = ring(MISCH); e.m = MOTIVE[Math.floor(rnd() * MOTIVE.length)]; e.b = L[Math.floor(rnd() * L.length)].slice(); e.k = ZUEGE; return e; }
  // Stein auf Platz i in die Lücke schieben. Liegt er in derselben Reihe oder Spalte, rutschen alle dazwischen mit, das zählt als ein Zug. Rückgabe: geschobene Steine oder null
  function schieb(e, i) {
    if (!e.b || e.ende || !(i >= 0 && i < FELDER)) return null; const l = e.b.indexOf(LUECKE); if (i === l) return null;
    const s = (i / N | 0) === (l / N | 0) ? Math.sign(i - l) : i % N === l % N ? N * Math.sign(i - l) : 0; if (!s) return null;
    const weg = []; for (let q = l; q !== i; q += s) { weg.push(e.b[q + s]); e.b[q] = e.b[q + s]; } e.b[i] = LUECKE; e.k--;
    if (klar(e.b)) e.ende = 'klar'; else if (e.k <= 0) e.ende = 'zu'; return weg;
  }
  // Nächster Zug auf dem kürzesten Weg (KI): Breitensuche vom jetzigen Bild aus
  function rat(e) {
    if (!e.b || e.ende) return null; const von = new Map([[e.b.join(''), null]]); let L = [e.b.slice()];
    while (L.length) { const M = []; for (const b of L) for (const i of nachbarn(b.indexOf(LUECKE))) { const c = zieh(b, i), k = c.join(''); if (von.has(k)) continue; von.set(k, [b.join(''), i]); if (klar(c)) { let q = k, z = i; for (let v; (v = von.get(q)); q = v[0]) z = v[1]; return z; } M.push(c); } L = M; }
    return null;
  }
  function woerter(run, rnd) { const da = new Set((run.icog || []).map(q => q.w)), L = Object.keys(WORT).filter(w => !da.has(w)), o = []; while (L.length && o.length < WAHL) o.push(L.splice(Math.floor(rnd() * L.length), 1)[0]); return o; }
  // Übrige Züge = Stufen mit Bonus (Jan, 31.12.2026), auch beim allerletzten Zug mindestens 1
  const dauer = e => Math.max(1, e.k || 0), lang = e => dauer(e) === 1 ? '1 Stufe lang' : dauer(e) + ' Stufen lang';
  function nimm(run, w, n) { if (!WORT[w]) return false; run.icog = [...(run.icog || []).filter(q => q.w !== w), { w, n }]; return true; }
  // Nach jeder gewonnenen Stufe. Rückgabe: Wörter, deren Wirkung jetzt endet
  function stufe(run) { if (!run.icog) return []; const aus = []; run.icog = run.icog.filter(q => --q.n > 0 || (aus.push(q.w), false)); if (!run.icog.length) delete run.icog; return aus; }
  // Boni zu den Werten des Trainers dazurechnen (nacheinander malgenommen, Heilung addiert)
  function mods(run, m) { if (!run || !run.icog) return m; const o = { ...m }; for (const q of run.icog) { const M = (WORT[q.w] || {}).mods; for (const k in M) o[k] = k === 'regen' ? (o[k] || 0) + M[k] : (o[k] || 1) * M[k]; } return o; }
  const xp = run => (run && run.icog || []).reduce((a, q) => a * ((WORT[q.w] || {}).xp || 1), 1);

  // ---------- Icognito ----------
  // Je Buchstabe [Auge x, y, Radius, Körper] in einem Feld von 100 × 100, nach den Icognito aus Gold und Silber
  const ICO = {
    A: [50, 39, 20, 'M50 19V7M39 57 29 94M61 57 71 94M35 74Q50 86 65 74'], B: [50, 28, 19, 'M69 28H80M50 59a17 17 0 1 0 .1 0M33 76H23'], C: [50, 47, 16, 'M66 47H93A43 43 0 1 0 50 90V96'], D: [40, 48, 19, 'M40 29V6A42 42 0 0 1 40 90'],
    E: [48, 50, 17, 'M31 50H13M65 50H88M48 33Q50 9 68 9H84M48 67Q50 91 68 91H84'], F: [34, 28, 18, 'M52 30H90L74 52ZM35 46V84M35 62H54M22 95 35 84 50 95'], G: [50, 42, 18, 'M37 28 26 8Q50 17 74 8L63 28M45 60 26 73 76 95'], H: [50, 50, 16, 'M34 50H9M66 50H91M37 10A43 43 0 0 0 37 90M63 10A43 43 0 0 1 63 90'],
    I: [50, 50, 19, 'M50 31V6M50 69V94'], J: [54, 38, 19, 'M68 24 80 10M54 57V80Q54 94 40 94 28 94 26 80'], K: [42, 50, 18, 'M42 32V6M42 68V94M60 50H70L88 30M70 50 88 70'], L: [42, 34, 19, 'M28 20 18 8M42 53V92H64L80 87'],
    M: [50, 60, 16, 'M24 93Q4 60 20 36 34 16 50 16 66 16 80 36 96 60 76 93M20 34 8 22M80 34 92 22M50 44V16'], N: [50, 50, 17, 'M38 38 17 13 11 91M62 62 83 87 89 9'], O: [50, 50, 16, 'M50 8a42 42 0 1 0 .1 0M50 66V92'], P: [57, 34, 19, 'M43 20 30 8M38 36V95'],
    Q: [35, 37, 19, 'M49 51 80 83M64 67 79 61'], R: [52, 32, 20, 'M32 32V95M66 47 84 67'], S: [50, 50, 17, 'M37 39 13 27Q28 12 51 13V3M63 61 87 73Q72 88 49 87V97'], T: [50, 68, 19, 'M50 49V10M20 10H80'],
    U: [50, 37, 17, 'M50 20V9M9 34Q11 86 50 86 89 86 91 34M50 54V86M39 51 28 77M61 51 72 77'], V: [46, 74, 17, 'M35 60Q8 30 20 16 40 4 66 14L88 6M66 14Q72 40 56 60'], W: [50, 66, 18, 'M50 48V9M33 60Q12 52 10 25M67 60Q88 52 90 25'],
    X: [50, 50, 19, 'M36 36 16 16M64 36 84 16M36 64 16 84M64 64 84 84'], Y: [50, 38, 19, 'M36 24 21 9M64 24 79 9M50 57V83M34 95Q50 78 66 95'], Z: [50, 50, 17, 'M27 7Q72 8 67 48M73 93Q28 92 33 52'], '!': [50, 75, 18, 'M50 57V6'], '?': [46, 77, 17, 'M29 10Q74 2 72 30 70 48 46 60']
  };
  // Lebendes Icognito: schwarzer Körper mit Glanz, weißes Auge
  const ico = (z, cls) => { const q = ICO[z]; if (!q) return ''; const [x, y, r, d] = q; return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="-4 -4 108 108" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#cfe6ff" stroke-width="16" opacity=".5"><path d="' + d + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '"/></g><g stroke="#14131c" stroke-width="11.500"><path d="' + d + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (r + 1.5) + '" fill="#f7f6f2" stroke-width="8.500"/></g><path d="' + d + '" stroke="#77758c" stroke-width="2.600" transform="translate(-1.500 -2)"/><path d="M' + (x - r - 1) + ' ' + (y - 3) + 'A' + (r + 2) + ' ' + (r + 2) + ' 0 0 1 ' + (x + 2) + ' ' + (y - r - 2) + '" stroke="#77758c" stroke-width="2.600"/></g><g class="pu"><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.34 + '" fill="#14131c"/><circle cx="' + (x - r * 0.13) + '" cy="' + (y - r * 0.14) + '" r="' + r * 0.11 + '" fill="#fff"/></g></svg>'; };
  const wort = (w, cls) => '<span class="icW' + (cls ? ' ' + cls : '') + '" style="--n:' + w.length + '" role="img" aria-label="' + w + '">' + [...w].map((z, i) => '<i style="--i:' + i + '">' + ico(z) + '</i>').join('') + '</span>';

  // ---------- Steinbilder ----------
  const PX = 600, TAU = Math.PI * 2;
  const hz = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const korn = (x, y, s, q) => { const u = x / q, v = y / q, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return (hz(i, j, s) * (1 - f) + hz(i + 1, j, s) * f) * (1 - g) + (hz(i, j + 1, s) * (1 - f) + hz(i + 1, j + 1, s) * f) * g; };
  function weich(src, S, r) { // zweimal Kasten-Unschärfe
    let a = src; for (let n = 0; n < 2; n++) { const t = new Float32Array(S * S), o = new Float32Array(S * S), m = 2 * r + 1;
      for (let y = 0; y < S; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * S + Math.min(S - 1, Math.max(0, x))]; for (let x = 0; x < S; x++) { t[y * S + x] = s / m; s += a[y * S + Math.min(S - 1, x + r + 1)] - a[y * S + Math.max(0, x - r)]; } }
      for (let x = 0; x < S; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(S - 1, Math.max(0, y)) * S + x]; for (let y = 0; y < S; y++) { o[y * S + x] = s / m; s += t[Math.min(S - 1, y + r + 1) * S + x] - t[Math.max(0, y - r) * S + x]; } }
      a = o; } return a;
  }
  // Motive auf 300 × 300. Je Ebene [Zeichnung, Höhe, Rundung]; Höhe < 0 = eingeritzte Linie (Rundung = Strichbreite). Reihenfolge von hinten nach vorn
  const el = (x, y, a, b, w = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, w, 0, TAU); return p; }, P = d => new Path2D(d), beide = d => { const p = new Path2D(), q = new Path2D(d); p.addPath(q); p.addPath(q, new DOMMatrix([-1, 0, 0, 1, 300, 0])); return p; }; // beide: gespiegelt an der Mitte
  const spirale = (x, y, r0, r1, u, a0) => { const p = new Path2D(); for (let i = 0; i <= 160; i++) { const k = i / 160, a = a0 + k * u * TAU, r = r0 + (r1 - r0) * Math.pow(k, 1.15); p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } return p; };
  const BILD = {
    kabuto: () => [
      [beide('M104 214Q74 236 58 274L78 266Q98 240 124 228ZM82 196Q48 210 28 246L46 243Q70 220 100 212ZM134 226Q122 254 116 288L132 278Q146 252 147 228Z'), 15, 7],
      [P('M72 176Q80 246 150 248 220 246 228 176Z'), 15, 12],
      [el(118, 214, 17, 13, 0.12), 12, 7], [el(182, 214, 17, 13, -0.12), 12, 7], [el(119, 215, 7, 6), -14, 6], [el(181, 215, 7, 6), -14, 6],
      [P('M150 34C228 34 274 104 270 182 268 210 248 222 230 212 214 188 186 178 150 178 114 178 86 188 70 212 52 222 32 210 30 182 26 104 72 34 150 34Z'), 34, 30],
      [beide('M50 190Q50 108 106 62M80 176Q82 128 116 92'), -9, 5], [P('M150 36V176'), -9, 5], [P('M62 200Q92 164 150 162 208 164 238 200'), -8, 5],
      [el(122, 82, 10, 8, -0.4), 13, 5], [el(178, 82, 10, 8, 0.4), 13, 5]
    ],
    amonitas: () => [
      [P('M206 178Q254 184 262 220 266 250 244 262 236 252 246 236 244 214 206 208ZM190 196Q222 214 220 254 214 280 194 276 196 262 202 248 198 222 176 212ZM160 206Q178 232 164 266 148 284 132 272 146 256 148 238 142 222 138 210ZM126 200Q130 230 104 256 84 268 74 252 92 242 104 226 104 212 104 202Z'), 17, 9],
      [el(178, 176, 62, 44, 0.1), 22, 20],
      [el(128, 116, 96, 88, -0.12), 34, 30],
      [spirale(136, 120, 6, 90, 2.35, 0.6), -13, 7],
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = 2.5 + i * 0.46; return [P('M' + (132 + Math.cos(a) * 62) + ' ' + (117 + Math.sin(a) * 57) + 'L' + (130 + Math.cos(a + 0.12) * 86) + ' ' + (116 + Math.sin(a + 0.12) * 79)), -6, 4]; }),
      [el(204, 166, 19, 21, 0.1), 13, 8], [el(207, 167, 8, 10, 0.1), -13, 7], [el(156, 186, 14, 15), 11, 7], [el(158, 187, 6, 7), -11, 6]
    ],
    aerodactyl: () => [
      [beide('M138 128Q112 92 84 62 74 50 62 34 58 54 64 68 36 82 18 126 12 150 16 186 30 162 48 158 50 180 66 200 74 178 92 172 100 188 116 196 124 176 140 172Z'), 17, 10],
      [beide('M70 66Q48 108 48 156M80 70Q80 124 92 170M92 74Q112 120 124 178'), -8, 5],
      [P('M150 196Q160 224 176 240 198 254 206 280 178 276 162 258 146 238 138 200Z'), 16, 9],
      [beide('M138 186Q118 200 112 224L104 240 116 236 122 246 128 234Q134 214 148 204Z'), 15, 7],
      [P('M150 112C176 112 182 148 174 180 168 204 160 210 150 210 140 210 132 204 126 180 118 148 124 112 150 112Z'), 25, 18],
      [P('M128 156Q150 168 172 156M130 176Q150 186 170 176M136 194Q150 200 164 194'), -6, 4],
      [P('M128 62Q118 48 114 26 128 40 146 44 178 42 204 56 224 66 230 84L217 81 211 91 203 81 195 90 187 80 179 88 172 82Q170 92 181 97L189 90 196 99 204 93 212 103Q192 120 164 116 154 124 152 136L126 136Q130 114 122 98 108 94 98 78 116 76 128 62Z'), 27, 13],
      [P('M150 62 166 70 150 74Z'), -13, 5], [P('M132 70Q150 54 176 56M206 68 212 72M136 100Q142 110 142 128'), -8, 4]
    ],
    hooh: () => [
      [P('M132 190Q92 210 66 248 52 270 28 280 60 288 88 268 80 282 66 292 108 292 126 262 126 278 118 292 152 282 158 244 164 214 160 192Z'), 17, 9], [P('M136 202Q100 228 74 270M146 206Q128 240 112 276M154 208Q152 240 138 274'), -7, 4],
      [P('M150 160Q96 156 62 118 34 84 22 26 44 48 58 52 52 34 54 20 74 48 90 54 86 38 90 26 112 60 132 78 152 100 160 126Z'), 21, 12], [P('M150 142Q92 120 58 56M154 128Q116 96 92 58M140 156Q84 146 46 86'), -8, 5],
      [P('M160 156Q186 98 210 76 228 56 234 22 246 40 248 54 260 42 266 26 274 58 262 82 272 78 282 66 280 106 248 134 220 160 184 176Z'), 19, 11], [P('M176 150Q212 110 246 62M184 162Q226 134 260 92'), -8, 5],
      [P('M150 118C178 112 196 134 192 164 188 194 166 212 146 208 126 204 118 184 124 158 128 136 134 122 150 118Z'), 26, 18],
      [P('M146 134Q142 104 158 88 168 72 186 72 200 74 206 86L226 96 204 102Q188 108 184 126 184 142 178 152Z'), 27, 13], [P('M170 78Q160 58 164 38 172 52 178 54 178 40 186 30 190 48 194 54 200 46 206 44 202 64 192 78Z'), 20, 7],
      [el(191, 86, 5.500, 5.500), -14, 5], [P('M136 168Q158 180 184 164M138 186Q156 196 178 182'), -7, 4], [P('M160 204 154 232 144 240M154 232 162 242M176 198 178 224 170 234M178 224 188 232'), 14, 6]
    ]
  };
  function maske(p, strich, S, um) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S / 300, S / 300); if (um) um(g); g.lineCap = g.lineJoin = 'round'; if (strich) { g.lineWidth = strich; g.stroke(p); } else g.fill(p); const D = g.getImageData(0, 0, S, S).data, o = new Float32Array(S * S); for (let i = 0; i < o.length; i++) o[i] = D[i * 4 + 3] / 255; return o; }
  const relief = {};
  // Höhenkarte eines Bilds: Körper gewölbt, Linien eingeritzt. In den Ecken stehen A, L, P und H, damit kein Stein dem anderen gleicht
  function hoehe(m) {
    if (relief[m]) return relief[m]; const S = PX, q = S / 300, h = new Float32Array(S * S), glut = new Float32Array(S * S);
    for (const [p, z, r] of BILD[m]()) {
      if (z < 0) { const strich = r > 0 && maske(p, r * 0.9, S), w = weich(strich, S, 2); for (let i = 0; i < h.length; i++) { h[i] += z * w[i]; glut[i] = Math.max(glut[i], strich[i]); } continue; }
      const a = maske(p, 0, S), R = Math.max(2, Math.round(r * q * 0.62)), b = weich(a, S, R); for (let i = 0; i < h.length; i++) if (a[i] > 0) { const t = Math.min(1, Math.max(0, b[i] * 2 - 0.95)), v = Math.sqrt(1 - (1 - t) * (1 - t)); h[i] = h[i] * (1 - a[i]) + a[i] * (6 + z * v); glut[i] *= 1 - a[i]; }
    }
    [['A', 6, 6], ['L', 258, 6], ['P', 6, 258], ['H', 258, 258]].forEach(([z, x, y]) => { const [ex, ey, er, d] = ICO[z], p = P(d); p.addPath(el(ex, ey, er, er)); p.addPath(el(ex, ey, 3, 3)); const s = maske(p, 9, S, g => { g.translate(x, y); g.scale(0.36, 0.36); }), w = weich(s, S, 1); for (let i = 0; i < h.length; i++) { const f = h[i] > 6 ? 0 : 1; h[i] -= 6 * w[i] * f; glut[i] = Math.max(glut[i], s[i] * f); } });
    return relief[m] = { h, glut };
  }
  // Licht von oben links auf eine Höhenkarte. deckt(x, y): Deckkraft
  function licht(g, h, w, hh, x0, y0, S, deckt) {
    const B = new ImageData(w, hh), D = B.data, at = (x, y) => h[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))];
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0, a = deckt ? deckt(x, y) : 1, o = (y * w + x) * 4; if (a <= 0) continue;
      const z = at(X, Y), nx = (at(X - 1, Y) - at(X + 1, Y)) * 0.55, ny = (at(X, Y - 1) - at(X, Y + 1)) * 0.55, q = 1 / Math.sqrt(nx * nx + ny * ny + 1), li = Math.max(0, (nx * -0.55 + ny * -0.62 + 0.56) * q);
      let sch = 0; for (let k = 3; k <= 21; k += 6) { const d = at(X - k, Y - k) - z - k * 0.8; if (d > sch) sch = d; } sch = Math.min(1, sch / 9);
      const f = korn(X, Y, 5, 90), u = korn(X, Y, 6, 17), p = hz(X, Y, 7), loch = korn(X, Y, 8, 4) > 0.86 ? 0.82 : 1, v = (0.34 + li * 1.16) * (1 - sch * 0.5) * (0.88 + f * 0.2 + (u - 0.5) * 0.14 + (p - 0.5) * 0.07) * loch * (1 + Math.min(0.12, z * 0.003)), rost = Math.max(0, f - 0.55) * 0.5;
      D[o] = 202 * v; D[o + 1] = (178 - rost * 40) * v; D[o + 2] = (136 - rost * 70) * v; D[o + 3] = 255 * a; }
    g.putImageData(B, 0, 0);
  }
  const Z = PX / N;
  // Ein Stein des Bilds, Kanten gebrochen und leicht bestoßen
  function stein(cv, m, t) {
    const { h } = hoehe(m), x0 = t % N * Z, y0 = (t / N | 0) * Z, S = Z, k = new Float32Array(S * S), ab = new Float32Array(S * S); cv.width = cv.height = S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x + x0, Y = y + y0, s = Math.min(x, y, S - 1 - x, S - 1 - y), e = Math.min(x, S - 1 - x) + Math.min(y, S - 1 - y), bruch = 1.5 + Math.max(0, korn(X + t * 77, Y, 21, 13) - 0.55) * 13 + Math.max(0, 9 - e) * 0.6, d = s - bruch; ab[y * S + x] = d; k[y * S + x] = h[Y * PX + X] - Math.max(0, 7 - Math.max(0, d)) * 1.5; }
    licht(cv.getContext('2d'), k, S, S, 0, 0, S, (x, y) => Math.min(1, Math.max(0, ab[y * S + x] + 0.5)));
  }
  function glut(cv, m) { const { glut: q } = hoehe(m), g = (cv.width = cv.height = PX, cv.getContext('2d')), w = weich(q, PX, 5), B = new ImageData(PX, PX), D = B.data; for (let i = 0; i < q.length; i++) { const a = Math.min(1, q[i] * 0.95 + w[i] * 1.1); D[i * 4] = 120 + q[i] * 135; D[i * 4 + 1] = 215 + q[i] * 40; D[i * 4 + 2] = 255; D[i * 4 + 3] = a * 255; } g.putImageData(B, 0, 0); } // leuchtende Ritzen
  // Rahmen in der Wand mit eingeritzten Icognito, innen die leere Grube. RAND: Breite des Rahmens im Verhältnis zur ganzen Tafel
  const RAND = 0.085; let rahmenBild = null;
  function rahmen(cv) {
    const S = 720; cv.width = cv.height = S; const g = cv.getContext('2d'); if (rahmenBild) return g.drawImage(rahmenBild, 0, 0);
    const r = Math.round(S * RAND), h = new Float32Array(S * S), Q = Object.keys(ICO), n = 9, s = (S - r) / n, p = new Path2D(); let j = 0;
    const setz = (x, y) => { const [ex, ey, er, d] = ICO[Q[j++ % Q.length]], k = r * 0.0062, M = new DOMMatrix([k, 0, 0, k, x - 50 * k, y - 50 * k]); for (const q of [P(d), el(ex, ey, er, er), el(ex, ey, 3, 3)]) p.addPath(q, M); };
    for (let i = 0; i < n; i++) setz(r / 2 + i * s, r / 2); for (let i = 0; i < n; i++) setz(S - r / 2, r / 2 + i * s); for (let i = 0; i < n; i++) setz(S - r / 2 - i * s, S - r / 2); for (let i = 0; i < n; i++) setz(r / 2, S - r / 2 - i * s);
    const w = weich(maske(p, 3.200, S, q => q.setTransform(1, 0, 0, 1, 0, 0)), S, 1);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, a = Math.min(x, y, S - 1 - x, S - 1 - y), in_ = a - r, br = korn(x, y, 31, 15) * 3; h[i] = in_ > 0 ? -34 : 12 - Math.max(0, 7 + br - a) * 1.7 - Math.max(0, 5 + in_) * 1.8 - w[i] * 9; }
    licht(g, h, S, S, 0, 0, S); g.fillStyle = 'rgba(20,12,8,.62)'; g.fillRect(r, r, S - 2 * r, S - 2 * r);
    const v = g.createLinearGradient(0, r, 0, r + 30); v.addColorStop(0, 'rgba(0,0,0,.75)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(r, r, S - 2 * r, 30); const u = g.createLinearGradient(r, 0, r + 30, 0); u.addColorStop(0, 'rgba(0,0,0,.7)'); u.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = u; g.fillRect(r, r, 30, S - 2 * r);
    rahmenBild = document.createElement('canvas'); rahmenBild.width = rahmenBild.height = S; rahmenBild.getContext('2d').drawImage(cv, 0, 0);
  }
  function vorlage(cv, m) { const S = 200, c = document.createElement('canvas'); c.width = c.height = PX; licht(c.getContext('2d'), hoehe(m).h, PX, PX, 0, 0, PX); cv.width = cv.height = S; cv.getContext('2d').drawImage(c, 0, 0, S, S); } // kleines fertiges Bild
  const api = { N, FELDER, LUECKE, MISCH, ZUEGE, dauer, lang, WAHL, MOTIVE, WORT, RAND, ICO, ring, neu, schieb, rat, klar, woerter, nimm, stufe, mods, xp, ico, wort, stein, glut, rahmen, vorlage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Alph = api;
})(typeof self !== 'undefined' ? self : this);
