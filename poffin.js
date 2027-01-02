// Event „Knurspe kochen“ (Jan, 02.01.2027, Sinnoh): eine Beere wählen, im Topf rühren, den Knursp (englisch Poffin) verfüttern. Je besser gerührt, desto stärker der dauerhafte Bonus.
// Oben die Regeln (ohne DOM, in Node testbar), unten Topf und Knursp fürs Canvas. Ablauf und Fenster: poffin-ui.js. Prüfen: node tools/poffin-pruefen.js
// e = run.event: K = 3 Beeren zur Wahl, b = gewählte Beere, d = Drehrichtung je Runde (1 im Uhrzeigersinn), s = Anteil der Zeit im richtigen Tempo je Runde, q = Güte 0..3, sobald fertig
(function (root) {
  'use strict';
  // Welche Beere was gibt. kp und dmg als Anteil der heutigen Werte des Pokémon, gutgeschrieben als feste Zahl (wie am Glücksautomaten). tempo in % Lauftempo
  const ART = { kp: ['berry', 'sitrus', 'lum', 'ganlon'], dmg: ['liechi', 'lansat'], tempo: ['salac', 'leppa'] };
  const WERT = { kp: [0.04, 0.08, 0.12, 0.16], dmg: [0.04, 0.08, 0.12, 0.16], tempo: [15, 30, 45, 60] };
  const GUETE = ['Angebrannter Knursp', 'Guter Knursp', 'Leckerer Knursp', 'Perfekter Knursp'], AB = [0, 0.35, 0.6, 0.82]; // ab diesem Anteil der Zeit im richtigen Tempo
  const RUNDEN = 3, TEMPO = [0.7, 1.05, 1.4], TOL = [0.4, 0.34, 0.28], VOR = 1.2, DAUER = 4.5; // Umdrehungen je Sekunde, erlaubte Abweichung, Anlauf und gewertete Zeit in s
  const artVon = b => Object.keys(ART).find(k => ART[k].includes(b)), eins = (L, rnd) => L[Math.floor(rnd() * L.length)];
  function start(e, rnd) { if (e.K) return false; e.K = Object.keys(ART).map(k => eins(ART[k], rnd)); return true; }
  function beere(e, i, rnd) { if (!e.K || e.b || !e.K[i]) return false; const r = rnd() < 0.5 ? 1 : -1; e.b = e.K[i]; e.d = [r, -r, r]; e.s = []; return true; }
  // v: Umdrehungen je Sekunde mit Vorzeichen. 1 = genau richtig, 0 = steht, negativ = falsch herum
  const lage = (e, i, v) => v * e.d[i] / TEMPO[i], passt = (i, x) => Math.abs(x - 1) <= TOL[i];
  function runde(e, teil) { // eine Runde ist vorbei
    if (!e.b || e.q != null) return false; e.s.push(Math.max(0, Math.min(1, teil))); if (e.s.length < RUNDEN) return true;
    const m = e.s.reduce((a, b) => a + b, 0) / RUNDEN; e.q = AB.reduce((a, g, i) => m >= g ? i : a, 0); return true;
  }
  // g: { hp, dmg } = heutige Werte des Pokémon ohne Items
  function wert(e, g) { const k = artVon(e.b), w = WERT[k][e.q]; return { k, n: k === 'tempo' ? w : Math.max(1, Math.round((k === 'kp' ? g.hp : g.dmg) * w)) }; }
  const FELD = { kp: 'hpUp', dmg: 'dmgUp', tempo: 'walkP' };
  function fuettern(e, m, g) { if (e.q == null || e.fertig || !m) return null; const w = wert(e, g), f = FELD[w.k]; m[f] = (m[f] || 0) + w.n; e.fertig = true; return w; }
  const api = { ART, WERT, GUETE, AB, RUNDEN, TEMPO, TOL, VOR, DAUER, artVon, start, beere, lage, passt, runde, wert, fuettern };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Poffin = api;

  // ---------- Bild ----------
  const PI2 = Math.PI * 2, misch = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join() + ')'; };
  const FARBE = { berry: ['#7fa8e8', '#3c62b8', '#dce8ff'], sitrus: ['#f5d860', '#d39a2a', '#fff6c4'], lum: ['#a4d860', '#4f9a3a', '#ecffc8'], ganlon: ['#b48ae0', '#6c42a8', '#efdcff'], liechi: ['#f07a58', '#b83034', '#ffd8c4'], lansat: ['#f29abc', '#c24a80', '#ffe4ee'], salac: ['#74d4ba', '#268878', '#dcfff2'], leppa: ['#f6a860', '#c8602a', '#ffe8c8'] };
  const zuf = s => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  // Topf von schräg oben, Feld 400 × 400. Mitte des Teigs M, Halbachsen RX, RY
  const M = [200, 196], RX = 122, RY = 86;
  const ell = (c, x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, PI2); };
  function verl(c, x0, y0, x1, y1, S) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, f] of S) g.addColorStop(o, f); return g; }
  function rad(c, x, y, r, S) { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [o, f] of S) g.addColorStop(o, f); return g; }
  function kueche(c, beere) { // steht still: Tisch, Herdplatte, Topf von außen, Zutaten
    const z = zuf(77); c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 6; i++) { const y = i * 68 - 6; c.fillStyle = verl(c, 0, y, 0, y + 68, [[0, ['#8a5a36', '#7d4f2e', '#92613b'][i % 3]], [0.9, ['#6d4327', '#643b22', '#744a2b'][i % 3]], [1, '#3a2014']]); c.fillRect(0, y, 400, 68);
      for (let k = 0; k < 26; k++) { const X = z() * 400, Y = y + 6 + z() * 54, l = 30 + z() * 110; c.strokeStyle = z() < 0.5 ? '#4f2e1a' : '#b27d4e'; c.globalAlpha = 0.16 + z() * 0.16; c.lineWidth = 1 + z() * 2.4; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + l / 2, Y + (z() - 0.5) * 6, X + l, Y + (z() - 0.5) * 3); c.stroke(); } c.globalAlpha = 1; }
    c.fillStyle = rad(c, 120, 60, 420, [[0, 'rgba(255,214,140,.34)'], [0.5, 'rgba(255,170,90,.06)'], [1, 'rgba(20,8,20,.55)']]); c.fillRect(0, 0, 400, 400);
    // Herdplatte mit Glut
    ell(c, 200, 306, 178, 84); c.fillStyle = 'rgba(20,8,6,.5)'; c.fill(); ell(c, 200, 298, 172, 80); c.fillStyle = verl(c, 0, 220, 0, 380, [[0, '#6a6570'], [1, '#2c2931']]); c.fill(); ell(c, 200, 295, 160, 72); c.fillStyle = '#211d25'; c.fill();
    for (const [a, b, w] of [[150, 66, 7], [134, 57, 6]]) { ell(c, 200, 295, a, b); c.strokeStyle = '#ff7a2a'; c.lineWidth = w; c.globalAlpha = 0.85; c.stroke(); c.strokeStyle = '#ffd88a'; c.lineWidth = w * 0.35; c.stroke(); c.globalAlpha = 1; }
    c.fillStyle = rad(c, 200, 300, 200, [[0, 'rgba(255,120,40,.5)'], [1, 'rgba(255,120,40,0)']]); c.fillRect(0, 150, 400, 250);
    // Topf: Kupfer
    for (const s of [-1, 1]) { c.save(); c.translate(200, 0); c.scale(s, 1); for (const [f, w] of [['#2a120c', 21], ['#a8603a', 15], ['#eeb07c', 4]]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(142, 202 - (w < 5 ? 4 : 0)); c.bezierCurveTo(188, 190, 190, 240, 138, 240); c.stroke(); } c.restore(); }
    const leib = () => { c.beginPath(); c.moveTo(50, 190); c.bezierCurveTo(50, 268, 76, 326, 116, 338); c.quadraticCurveTo(200, 360, 284, 338); c.bezierCurveTo(324, 326, 350, 268, 350, 190); c.closePath(); };
    leib(); c.fillStyle = verl(c, 50, 0, 350, 0, [[0, '#6b2f1c'], [0.16, '#c9764a'], [0.3, '#f4bb88'], [0.44, '#bb683f'], [0.75, '#7c3b24'], [1, '#3d1a12']]); c.fill(); c.strokeStyle = '#2a120c'; c.lineWidth = 4; c.stroke();
    c.save(); leib(); c.clip(); for (let i = 0; i < 90; i++) { const X = 50 + z() * 300, Y = 240 + z() * 100; c.strokeStyle = z() < 0.5 ? '#ffd0a0' : '#4a1e12'; c.globalAlpha = 0.1 + z() * 0.12; c.lineWidth = 2 + z() * 4; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 10, Y + 5, X + 22, Y + 3); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = verl(c, 0, 280, 0, 350, [[0, 'rgba(255,110,40,0)'], [1, 'rgba(255,130,50,.6)']]); c.fillRect(40, 280, 320, 80); c.restore();
    ell(c, 200, 190, 152, 110); c.fillStyle = verl(c, 50, 90, 350, 290, [[0, '#ffd9ae'], [0.35, '#d98a5a'], [0.7, '#93492c'], [1, '#5a2818']]); c.fill(); c.strokeStyle = '#2a120c'; c.lineWidth = 4; c.stroke();
    ell(c, 200, 190, 138, 98); c.fillStyle = verl(c, 0, 92, 0, 288, [[0, '#33150e'], [0.45, '#6e3520'], [1, '#b9683f']]); c.fill();
    // Zutaten am Rand
    const B = root.Beeren; for (const [x, y, h, d] of [[38, 54, 44, -0.3], [78, 40, 38, 0.3], [56, 82, 40, 0.1]]) { ell(c, x + 3, y + h * 0.34, h * 0.42, h * 0.16); c.fillStyle = 'rgba(20,6,4,.45)'; c.fill(); B.malen(c, beere, x, y, h, d); }
    ell(c, 346, 66, 46, 32); c.fillStyle = 'rgba(20,6,4,.45)'; c.fill(); ell(c, 342, 58, 44, 31); c.fillStyle = verl(c, 300, 30, 386, 90, [[0, '#fdf6e6'], [1, '#a9a0a8']]); c.fill(); c.strokeStyle = '#4c3a3a'; c.lineWidth = 2.5; c.stroke(); ell(c, 342, 55, 35, 23); c.fillStyle = '#d9cdbb'; c.fill(); ell(c, 340, 53, 29, 17); c.fillStyle = rad(c, 332, 44, 34, [[0, '#ffffff'], [1, '#eadfca']]); c.fill();
    c.strokeStyle = '#c9b899'; c.lineWidth = 2; c.globalAlpha = 0.7; for (const [x, y] of [[326, 50], [344, 46], [338, 58]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 4, x + 15, y + 1); c.stroke(); } c.globalAlpha = 1;
  }
  const still = new WeakMap();
  // z: { b, a = Winkel des Löffels, sw = Drehung des Teigs, mix 0..1, glut = angebrannt 0..1, t = Zeit in s, tempo, ziel = { a, d } oder null, rein = Zeit seit Spielbeginn für den Wurf der Beeren, P = Teilchen }
  function topf(cv, z) {
    const c = cv.getContext('2d'), k = cv.width / 400; let h = still.get(cv); if (!h || h.b !== z.b || h.cv.width !== cv.width) { h = { b: z.b, cv: document.createElement('canvas') }; h.cv.width = h.cv.height = cv.width; const g = h.cv.getContext('2d'); g.scale(k, k); kueche(g, z.b); still.set(cv, h); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(h.cv, 0, 0); c.setTransform(k, 0, 0, k, 0, 0); c.lineCap = c.lineJoin = 'round';
    const F = FARBE[z.b], [x0, y0] = M, hell = misch(misch0('#f6e2b4', F[0], z.mix), '#4a2a1c', z.glut * 0.75), dunkel = misch(misch0('#d9b67c', F[1], z.mix), '#22100c', z.glut * 0.75), licht = misch(misch0('#fffbe6', F[2], z.mix), '#8a5a3c', z.glut * 0.75);
    c.save(); ell(c, x0, y0, RX + 7, RY + 6); c.clip(); c.fillStyle = verl(c, 60, 110, 330, 290, [[0, hell], [1, dunkel]]); c.fillRect(0, 0, 400, 400);
    for (let i = 0; i < 5; i++) for (let s = 0; s < 2; s++) { c.beginPath(); for (let j = 0; j <= 26; j++) { const q = j / 26, r = 0.12 + q * 0.9, w = z.sw + i * PI2 / 5 + s * 0.17 - z.dir * q * 2.5; c.lineTo(x0 + Math.cos(w) * r * (RX + 7), y0 + Math.sin(w) * r * (RY + 6)); } c.strokeStyle = s ? licht : dunkel; c.globalAlpha = s ? 0.55 : 0.5; c.lineWidth = s ? 4 : 11; c.stroke(); }
    c.globalAlpha = 1; for (let i = 0; i < 9; i++) { const u = (z.t * (0.5 + i % 4 * 0.13) + i * 0.37) % 1, r = 0.3 + (i * 0.383 % 1) * 0.62, w = i * 2.4 + Math.floor(z.t * (0.5 + i % 4 * 0.13) + i * 0.37) * 1.9, g = (3 + i % 3 * 2.4) * Math.sin(Math.min(1, u * 1.25) * Math.PI / 2); if (u > 0.85) continue; const X = x0 + Math.cos(w) * r * RX, Y = y0 + Math.sin(w) * r * RY; ell(c, X, Y, g * 1.25, g); c.fillStyle = hell; c.fill(); c.strokeStyle = dunkel; c.lineWidth = 1.6; c.stroke(); ell(c, X - g * 0.4, Y - g * 0.35, g * 0.35, g * 0.25); c.fillStyle = licht; c.fill(); }
    ell(c, x0, y0, RX + 7, RY + 6); c.strokeStyle = 'rgba(40,14,8,.5)'; c.lineWidth = 9; c.stroke(); c.restore();
    // Löffel: Spitze im Teig, Stiel nach oben rechts
    const sx = x0 + Math.cos(z.a) * RX * 0.62, sy = y0 + Math.sin(z.a) * RY * 0.62, ex = sx + 46 + Math.cos(z.a) * 34, ey = sy - 148 + Math.sin(z.a) * 20; ell(c, sx, sy + 3, 23, 13); c.fillStyle = dunkel; c.globalAlpha = 0.8; c.fill(); c.globalAlpha = 1; ell(c, sx, sy, 20, 10); c.strokeStyle = licht; c.lineWidth = 3; c.stroke();
    for (const [f, w, o] of [['#2c160c', 17, 0], ['#a8713f', 12, 0], ['#e3b57c', 4, -2.5]]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(sx + o, sy - 2); c.lineTo(ex + o, ey); c.stroke(); } ell(c, sx, sy + 1, 11, 5); c.fillStyle = dunkel; c.fill();
    // Licht am Rand: läuft im richtigen Tempo vor
    if (z.ziel) { const { a, d } = z.ziel, n = 22; for (let i = 0; i < n; i++) { const w = a - d * i * 0.055, q = 1 - i / n; c.strokeStyle = z.gut ? '#fff2a8' : '#ffffff'; c.globalAlpha = q * 0.9; c.lineWidth = 3 + q * 8; c.beginPath(); c.ellipse(200, 190, 145, 104, 0, Math.min(w, w - d * 0.07), Math.max(w, w - d * 0.07)); c.stroke(); }
      c.globalAlpha = 1; const X = 200 + Math.cos(a) * 145, Y = 190 + Math.sin(a) * 104, w = Math.atan2(Math.cos(a) * 104 * d, -Math.sin(a) * 145 * d); c.save(); c.translate(X, Y); c.rotate(w); c.beginPath(); c.moveTo(20, 0); c.lineTo(-8, -15); c.lineTo(-2, 0); c.lineTo(-8, 15); c.closePath(); c.fillStyle = z.gut ? '#ffe36a' : '#fff'; c.strokeStyle = '#2a120c'; c.lineWidth = 3; c.stroke(); c.fill(); c.restore(); }
    for (let i = 0; i < 3; i++) { const u = (z.rein - 0.25 - i * 0.28) / 0.55; if (u < 0 || u >= 1) continue; const X = -20 + (x0 + (i - 1) * 46 + 20) * u, Y = 60 + (y0 - 60) * u - Math.sin(u * Math.PI) * 120; root.Beeren.malen(c, z.b, X, Y, 54, u * 7); }
    // Dampf, Rauch, Spritzer
    for (let i = 0; i < 5; i++) { const u = (z.t * 0.22 + i / 5) % 1, X = 130 + i * 36 + Math.sin(z.t * 0.9 + i * 2) * 14, Y = 180 - u * 170, r = 20 + u * 34, al = Math.sin(u * Math.PI) * (0.13 + z.glut * 0.4); c.fillStyle = rad(c, X, Y, r, z.glut > 0.25 ? [[0, 'rgba(50,40,44,' + al + ')'], [1, 'rgba(50,40,44,0)']] : [[0, 'rgba(255,246,230,' + al + ')'], [1, 'rgba(255,246,230,0)']]); c.fillRect(X - r, Y - r, r * 2, r * 2); }
    for (const p of z.P) { c.globalAlpha = Math.min(1, (1 - p.t / p.l) * 2.5); ell(c, p.x, p.y, p.r, p.r * 0.85); c.fillStyle = hell; c.strokeStyle = dunkel; c.lineWidth = 1.5; c.fill(); c.stroke(); } c.globalAlpha = 1;
  }
  const misch0 = (a, b, t) => { const q = misch(a, b, t).match(/\d+/g); return '#' + q.map(v => (+v).toString(16).padStart(2, '0')).join(''); };
  function spritzer(z, n) { for (let i = 0; i < n; i++) { const a = Math.random() * PI2; z.P.push({ x: M[0] + Math.cos(a) * RX * 0.85, y: M[1] + Math.sin(a) * RY * 0.85, vx: Math.cos(a) * (50 + Math.random() * 90), vy: Math.sin(a) * 50 - 90 - Math.random() * 90, r: 2.5 + Math.random() * 4, t: 0, l: 0.5 + Math.random() * 0.35 }); } }
  function weiter(z, dt) { z.t += dt; z.rein += dt; for (let i = z.P.length; i--;) { const p = z.P[i]; p.t += dt; if (p.t >= p.l) { z.P.splice(i, 1); continue; } p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
  const winkel = (cv, x, y) => { const r = cv.getBoundingClientRect(), X = (x - r.left) / r.width * 400 - M[0], Y = ((y - r.top) / r.height * 400 - M[1]) * RX / RY; return Math.hypot(X, Y) < 14 ? null : Math.atan2(Y, X); };
  // Der fertige Knursp auf einem Teller: Gebäck in der Farbe der Beere, oben ein Kringel und die Beere
  function knursp(cv, b, q) {
    const c = cv.getContext('2d'), k = cv.width / 400, z = zuf(31 + q), F = FARBE[b], br = q ? 0 : 1, f = (h, t = 0.72) => br ? misch0(h, '#2a1712', t) : h; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 400, 400); c.lineCap = c.lineJoin = 'round';
    if (q > 1) { c.save(); c.translate(200, 200); for (let i = 0; i < 16; i++) { c.rotate(PI2 / 16); c.fillStyle = rad(c, 0, 0, 200, [[0, q > 2 ? 'rgba(255,226,110,.6)' : 'rgba(255,244,214,.3)'], [1, 'rgba(255,226,110,0)']]); c.beginPath(); c.moveTo(0, 0); c.lineTo(-16, -200); c.lineTo(16, -200); c.fill(); } c.restore(); }
    ell(c, 200, 330, 176, 48); c.fillStyle = 'rgba(10,4,8,.45)'; c.fill(); ell(c, 200, 318, 172, 48); c.fillStyle = verl(c, 30, 280, 370, 360, [[0, '#ffffff'], [0.5, '#d9dcea'], [1, '#8d90ac']]); c.fill(); c.strokeStyle = '#3c3a52'; c.lineWidth = 3; c.stroke(); ell(c, 200, 313, 128, 32); c.fillStyle = '#b9bdd2'; c.fill(); c.strokeStyle = q > 2 ? '#f0c040' : '#6d86c8'; c.lineWidth = 4; ell(c, 200, 317, 156, 41); c.stroke();
    const teig = () => { c.beginPath(); c.moveTo(84, 236); c.bezierCurveTo(70, 292, 96, 322, 132, 328); c.quadraticCurveTo(200, 342, 268, 328); c.bezierCurveTo(304, 322, 330, 292, 316, 236); c.bezierCurveTo(330, 150, 262, 106, 200, 106); c.bezierCurveTo(138, 106, 70, 150, 84, 236); c.closePath(); };
    teig(); c.fillStyle = rad(c, 150, 160, 240, [[0, f('#ffe6a4')], [0.4, f('#eeb45e')], [0.8, f('#b86f30')], [1, f('#7c431e')]]); c.fill(); c.save(); teig(); c.clip();
    for (let i = 0; i < 110; i++) { const a = z() * PI2, r = 40 + z() * 90, X = 200 + Math.cos(a) * r, Y = 226 + Math.sin(a) * r; c.strokeStyle = f(z() < 0.5 ? '#ffe9b4' : '#a8622c'); c.globalAlpha = 0.16 + z() * 0.2; c.lineWidth = 3 + z() * 6; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 10, Y + 3, X + 20, Y + 9); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const X = 96 + i * 26; c.strokeStyle = f('#7c431e'); c.globalAlpha = 0.5; c.lineWidth = 4; c.beginPath(); c.moveTo(X, 262 + Math.abs(i - 4) * -2); c.quadraticCurveTo(X + (i - 4) * -2, 300, X + (i - 4) * -4, 336); c.stroke(); } c.globalAlpha = 1; c.restore(); teig(); c.strokeStyle = f('#4c2410', 0.5); c.lineWidth = 4; c.stroke();
    // Guss mit Nasen und Kringel
    const guss = () => { c.beginPath(); c.moveTo(92, 214); c.bezierCurveTo(88, 148, 146, 100, 200, 100); c.bezierCurveTo(254, 100, 312, 148, 308, 214); for (const [x, y] of [[290, 246], [268, 220], [244, 262], [220, 226], [194, 248], [170, 224], [146, 264], [122, 226], [104, 240], [92, 214]]) c.quadraticCurveTo(x + 12, y + 4, x, y - 6); c.closePath(); };
    guss(); c.fillStyle = verl(c, 110, 100, 300, 260, [[0, f(F[2], 0.6)], [0.35, f(F[0])], [1, f(F[1])]]); c.fill(); c.strokeStyle = f(F[1]); c.lineWidth = 3; c.stroke(); c.save(); guss(); c.clip();
    for (const [w, h, o] of [[13, f(F[1]), 0], [6, f(F[2], 0.6), -5]]) { c.beginPath(); for (let j = 0; j <= 70; j++) { const t = j / 70, a = 0.6 + t * PI2 * 2.3, r = 16 + t * 104; c.lineTo(200 + Math.cos(a) * r, 168 + o + Math.sin(a) * r * 0.62); } c.strokeStyle = h; c.globalAlpha = 0.6; c.lineWidth = w; c.stroke(); } c.globalAlpha = 1; c.restore();
    if (!br) { c.strokeStyle = '#fff'; c.globalAlpha = 0.65; c.lineWidth = 7; c.beginPath(); c.moveTo(116, 182); c.quadraticCurveTo(126, 142, 160, 124); c.stroke(); c.globalAlpha = 1; }
    c.save(); if (br) c.filter = 'brightness(.45) saturate(.5)'; root.Beeren.malen(c, b, 200, 104, 108, 0.06); c.restore();
    if (br) for (let i = 0; i < 4; i++) { c.strokeStyle = '#8a8490'; c.globalAlpha = 0.4; c.lineWidth = 9; c.beginPath(); const X = 110 + i * 60; c.moveTo(X, 110); c.bezierCurveTo(X - 24, 80, X + 24, 60, X, 22); c.stroke(); } c.globalAlpha = 1;
    if (q > 2) for (const [x, y, r] of [[66, 96, 22], [338, 74, 17], [352, 200, 20], [44, 214, 14], [270, 44, 12]]) { c.fillStyle = '#fff6c0'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, R = i % 2 ? r * 0.25 : r; c.lineTo(x + Math.sin(a) * R, y - Math.cos(a) * R); } c.closePath(); c.fill(); }
  }
  Object.assign(api, { topf, knursp, spritzer, weiter, winkel, neuBild: b => ({ b, a: -0.6, sw: 0, dir: 1, mix: 0, glut: 0, t: 0, rein: 0, P: [], ziel: null, gut: false }) });
})(typeof self !== 'undefined' ? self : this);
