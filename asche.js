// Hoenn-Event „Aschefeld“ (Jan, 02.01.2027): Vulkanasche vom hohen Gras wischen, der Glasbläser macht daraus eine von drei Flöten. Auf einer Flöte spielt man im Beutel: Sie schützt das ganze Team 30 Stufen lang vor einem Zustand und ist dann verbraucht (Jan, 02.01.2027).
// Oben die Regeln (ohne DOM, in Node testbar), unten Feld, Werkstatt und Szenen. Prüfen: node tools/asche-pruefen.js
// e = run.event: vor = Asche vom letzten Mal (%), n = gewischt (%), A = freie Felder („0101…“), z = Restzeit in ms, ende = 'wahl' | 'los' | 'wenig', L = Flöten zur Wahl, fl = bekommene Flöte
// run.asche = Asche, die für keine Flöte gereicht hat (%) · run.floeten = { Flöte: Stufen übrig }, solange sie wirkt. Ungespielte Flöten liegen in run.boosts
(function (root) {
  'use strict';
  const ZEIT = 5000, AB = 50, VOLL = 80, DAUER = 30; // ms ab dem ersten Wisch · ab AB % eine zufällige Flöte, ab VOLL % sucht man sie aus · DAUER: so viele Stufen wirkt eine Flöte
  const W = 24, H = 18, N = W * H, HZ = 0.235; // Raster zum Zählen, HZ: Höhe des Horizonts im Bild
  // zu: welcher Zustand in battle.js (f.st) nicht mehr ankommt
  const FLOETEN = {
    fblau: { n: 'Blaue Flöte', d: 'Deine Pokémon schlafen nicht ein.', kurz: 'Schützt vor Schlaf', zu: 'sleep', c: '#3f9bff', c2: '#c4e6ff' },
    frot: { n: 'Rote Flöte', d: 'Deine Pokémon verbrennen nicht.', kurz: 'Schützt vor Verbrennung', zu: 'burn', c: '#ff4b3e', c2: '#ffd0b8' },
    fgelb: { n: 'Gelbe Flöte', d: 'Deine Pokémon werden nicht verwirrt.', kurz: 'Schützt vor Verwirrung', zu: 'conf', c: '#ffc41f', c2: '#fff3b0' }
  };
  const KEYS = Object.keys(FLOETEN), BOOSTS = Object.fromEntries(KEYS.map(k => [k, { n: FLOETEN[k].n, d: FLOETEN[k].d + ' Wirkt ' + DAUER + ' Stufen, sobald du sie spielst.', once: true, event: true }])); // event: gibt es nur hier, nie in der Wahl der Traineritems
  const hat = (run, k) => (run.boosts || []).some(b => b.k === k), offen = run => KEYS.filter(k => !hat(run, k));
  const dran = run => run && run.event && run.event.type === 'asche' ? run.event : null, summe = e => Math.min(100, (e.vor || 0) + (e.n || 0));
  function start(run) { const e = dran(run); if (!e || e.z != null) return false; e.vor = run.asche || 0; e.n = 0; e.z = ZEIT; return true; }
  function stand(run, A, z) { const e = dran(run); if (!e || e.ende || e.z == null) return false; e.A = A; e.z = Math.max(0, Math.min(e.z, z)); e.n = Math.round([...A].filter(c => c === '1').length / N * 100); return true; }
  function fertig(run, rnd) {
    const e = dran(run); if (!e || e.ende || e.z == null) return false; const s = summe(e), L = offen(run); delete e.A;
    if (s < AB || !L.length) { e.ende = 'wenig'; run.asche = s; return true; }
    if (s >= VOLL) { e.ende = 'wahl'; e.L = L; return true; }
    e.ende = 'los'; return gib(run, e, L[Math.floor(rnd() * L.length)]);
  }
  function gib(run, e, k) { e.fl = k; delete run.asche; (run.boosts = run.boosts || []).push({ k }); return true; }
  function nimm(run, k) { const e = dran(run); return !!e && e.ende === 'wahl' && !e.fl && e.L.includes(k) && gib(run, e, k); }
  // ---------- Spielen ----------
  const rest = (run, k) => run && run.floeten && run.floeten[k] || 0, stufen = n => n + (n === 1 ? ' Stufe' : ' Stufen');
  function spiel(run, k) { const i = FLOETEN[k] ? (run.boosts || []).findIndex(b => b.k === k) : -1; if (i < 0) return false; run.boosts.splice(i, 1); (run.floeten = run.floeten || {})[k] = rest(run, k) + DAUER; return true; } // wirkt sie noch, kommen die Stufen dazu
  function stufe(run) { const aus = []; if (!run.floeten) return aus; for (const k in run.floeten) if (!(--run.floeten[k] > 0)) { delete run.floeten[k]; aus.push(k); } if (!Object.keys(run.floeten).length) delete run.floeten; return aus; } // nach jeder gewonnenen Stufe
  // ---------- Schutz im Kampf ----------
  const mods = (run, m) => { const L = KEYS.filter(k => rest(run, k)); return L.length ? { ...m, floete: L } : m; }; // geht über trainerMods (cardlocke.js) an jedes eigene Pokémon
  function hell(f, zu, sim) { // kleine Anzeige, höchstens alle 3 s je Pokémon und Flöte
    const k = f.floete.find(k => FLOETEN[k].zu === zu); if (!k) return false; const M = f.floeteT = f.floeteT || {};
    if (!(M[k] > sim.t)) { M[k] = sim.t + 3; sim.events.push({ e: 'floete', f, c: FLOETEN[k].c2, t: sim.t }); } return true;
  }
  // Neues st, in dem der geschützte Zustand nie ankommt. So gilt es für jede Quelle: Attacken, Skills, Trainer, Arena
  function schutz(st, f, sim) { const o = Object.create(st); for (const k of f.floete) { const zu = FLOETEN[k].zu; Object.defineProperty(o, zu, { enumerable: true, get: () => undefined, set: x => { if (x) hell(f, zu, sim); } }); } return o; }
  const wach = (f, sim) => !!f.floete && hell(f, 'sleep', sim); // Blaue Flöte

  // ---------- Bilder ----------
  const koerper = (k, i) => { const F = FLOETEN[k], id = 'asF' + k + i; return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + F.c2 + '"/><stop offset=".3" stop-color="' + F.c + '"/><stop offset=".72" stop-color="' + F.c + '"/><stop offset="1" stop-color="#1a1430"/></linearGradient></defs>' +
    '<g transform="rotate(-36 12 12)"><rect x="1.600" y="9" width="21" height="6" rx="3" fill="url(#' + id + ')" stroke="#1b1426" stroke-width=".9"/><path d="M6.200 9v6M20 9v6" stroke="' + F.c2 + '" stroke-width="1.100"/><path d="M3.400 10.700h17.400" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".8"/>' + [9, 11.7, 14.4, 17.1].map(x => '<ellipse cx="' + x + '" cy="12.200" rx=".95" ry=".8" fill="#1b1426"/>').join('') + '<ellipse cx="4" cy="12.200" rx="1.100" ry=".7" fill="#1b1426"/></g>'; };
  let nr = 0; const ICON = Object.fromEntries(KEYS.map(k => [k, koerper(k, 0).replace(/<defs>.*<\/defs>/, '').replace(/url\(#.*?\)/, FLOETEN[k].c)])), // ohne Verlauf: das Symbol steht oft mehrmals auf der Seite
     bild = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + koerper(k, ++nr) + '</svg>';
  const wuerfel = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const neuCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, S = 800, Y0 = S * HZ;
  const GRUEN = { b: ['#47803a', '#2a5a2c'], h: ['#1d4a26', '#2f7034', '#4b9a3f', '#79c04e', '#b0de68'] }, GRAU = { b: ['#aaa29c', '#8b837f'], h: ['#827b78', '#98918c', '#aaa39d', '#bbb4ae', '#cec8c1'] };
  // Dieselbe Wiese zweimal, grün und unter Asche: gleicher Zufall, damit unter jedem grauen Büschel genau das grüne steht
  function wiese(asche) {
    const c = neuCv(S, S), g = c.getContext('2d'), r = wuerfel(113), P = asche ? GRAU : GRUEN, bg = g.createLinearGradient(0, Y0, 0, S); bg.addColorStop(0, P.b[0]); bg.addColorStop(1, P.b[1]); g.fillStyle = bg; g.fillRect(0, Y0, S, S - Y0);
    for (let i = 0; i < 260; i++) { const y = Y0 + r() ** 1.3 * (S - Y0), q = 0.4 + (y - Y0) / (S - Y0), x = r() * S; g.globalAlpha = 0.16; g.fillStyle = P.h[(r() * 5) | 0]; g.beginPath(); g.ellipse(x, y, (18 + r() * 46) * q, (5 + r() * 9) * q, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1; let y = Y0 + 4;
    while (y < S + 46) { const q = 0.42 + 0.78 * (y - Y0) / (S - Y0), dx = 40 * q; for (let x = -dx * r(); x < S + dx; x += dx * (0.85 + r() * 0.3)) bueschel(g, x, y + (r() - 0.5) * 9 * q, q, r, P.h, asche); y += 21 * q; }
    if (asche) for (let i = 0; i < 70; i++) { const y = Y0 + r() ** 1.2 * (S - Y0), q = 0.4 + (y - Y0) / (S - Y0), x = r() * S, R = (50 + r() * 70) * q; g.save(); g.translate(x, y); g.scale(1, 0.34); // Aschewehen: oben hell, unten im Schatten
      for (const [dy, f] of [[R * 0.5, '#6f686688'], [0, '#e9e3dcd0']]) { const d = g.createRadialGradient(0, dy, R * 0.1, 0, dy, R); d.addColorStop(0, f); d.addColorStop(1, f.slice(0, 7) + '00'); g.fillStyle = d; g.fillRect(-R, dy - R, 2 * R, 2 * R); } g.restore(); }
    return c;
  }
  function bueschel(g, x, y, q, r, F, asche) {
    g.fillStyle = asche ? '#4b444455' : '#0d2a1566'; g.beginPath(); g.ellipse(x + 4 * q, y + 1, 23 * q, 6 * q, 0, 0, 7); g.fill(); const n = 10;
    for (let i = 0; i < n; i++) {
      const u = (i * 7 % n) / (n - 1) * 2 - 1, v = i / n, h = (30 + r() * 20 - Math.abs(u) * 11) * q * (1 - v * 0.28), bx = x + u * 10 * q, tx = x + (u * 24 + (r() - 0.35) * 9) * q, ty = y - h, w = (3.4 + r() * 1.6) * q, t = Math.min(4, (v * 3.6 + r() * 1.3) | 0);
      g.fillStyle = F[t]; g.beginPath(); g.moveTo(bx - w, y); g.quadraticCurveTo(bx - w * 0.9, y - h * 0.62, tx, ty); g.quadraticCurveTo(bx + w * 1.5, y - h * 0.5, bx + w, y); g.fill();
      if (t > 1) { g.strokeStyle = F[Math.min(4, t + 1)]; g.lineWidth = 0.9 * q; g.beginPath(); g.moveTo(bx - w * 0.3, y - h * 0.2); g.quadraticCurveTo(bx - w * 0.2, y - h * 0.62, tx, ty); g.stroke(); }
      if (asche && v > 0.55 && i % 2) { g.fillStyle = '#e4ded8'; g.beginPath(); g.ellipse(bx + (tx - bx) * 0.62, y - h * 0.74, 4.6 * q, 2.7 * q, u * 0.7, 0, 7); g.fill(); } // Ascheflocken auf den Halmen
    }
    if (asche) { const d = g.createRadialGradient(x - 5 * q, y - 5 * q, 1, x, y, 20 * q); d.addColorStop(0, '#efeae4'); d.addColorStop(0.6, '#bdb6b0'); d.addColorStop(1, '#9a939000'); g.fillStyle = d; g.beginPath(); g.ellipse(x, y - 1, 20 * q, 7 * q, 0, 0, 7); g.fill(); }
  }
  function ferne() { // Himmel voller Asche, Schlotberg, Hütte des Glasbläsers
    const c = neuCv(S, Math.ceil(Y0) + 30), g = c.getContext('2d'), r = wuerfel(7), v = (x0, y0, x1, y1, L) => { const q = g.createLinearGradient(x0, y0, x1, y1); L.forEach(([p, f]) => q.addColorStop(p, f)); return q; };
    g.fillStyle = v(0, 0, 0, Y0, [[0, '#4d4653'], [0.55, '#94737a'], [1, '#e2a982']]); g.fillRect(0, 0, S, c.height);
    const wolke = (x, y, R, f) => { const q = g.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.1, x, y, R); q.addColorStop(0, f); q.addColorStop(1, f.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
    const gl = g.createRadialGradient(262, 62, 4, 262, 62, 130); gl.addColorStop(0, '#ffb060cc'); gl.addColorStop(1, '#ff7a3000'); g.fillStyle = gl; g.fillRect(110, 0, 310, 200);
    for (let i = 0; i < 34; i++) { const u = i / 33; wolke(262 + u * 430 + (r() - 0.5) * 50, 50 - u * 26 + (r() - 0.5) * 34, 24 + u * 62, ['#5a5058cc', '#74666acc', '#8c7a7acc'][(r() * 3) | 0]); }
    const berg = (L, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(...L[0]); for (const p of L.slice(1)) g.lineTo(...p); g.fill(); };
    berg([[-20, 200], [70, 150], [150, 102], [214, 62], [232, 66], [262, 60], [292, 67], [310, 62], [372, 104], [470, 152], [580, 200]], v(150, 60, 420, 200, [[0, '#8e7272'], [0.45, '#6d565c'], [1, '#4c4049']]));
    for (let i = 0; i < 9; i++) { const x = 222 + i * 11; berg([[x, 66], [x + 6, 66], [x + (i - 4) * 22 + 12, 200], [x + (i - 4) * 22 - 4, 200]], i % 2 ? '#3a303a30' : '#c49a8c2a'); }
    g.fillStyle = '#ffb45a'; g.beginPath(); g.ellipse(262, 65, 28, 3.6, 0, 0, 7); g.fill();
    for (const [n, y, f] of [[26, 176, '#665b60'], [22, 190, '#857a78']]) for (let i = 0; i <= n; i++) { const x = i / n * S + (r() - 0.5) * 18, h = 42 + r() * 26; for (let j = 0; j < 3; j++) { const a = y + 8 - j * h * 0.24, w = 21 - j * 5, o = a - h * 0.5; g.fillStyle = f; g.beginPath(); g.moveTo(x - w, a); g.lineTo(x, o); g.lineTo(x + w, a); g.fill(); g.fillStyle = '#d9d0c988'; g.beginPath(); g.moveTo(x - w * 0.62, a - h * 0.19); g.lineTo(x, o); g.lineTo(x + w * 0.3, a - h * 0.35); g.fill(); } } // Tannen mit Asche
    g.save(); g.translate(628, 196); // Hütte
    for (let i = 0; i < 6; i++) wolke(76 + i * 7, -104 - i * 15, 13 + i * 4, '#d8ccc8aa');
    g.fillStyle = '#5c4c4a'; g.fillRect(62, -96, 20, 50); g.fillStyle = '#7d6a64'; g.fillRect(62, -96, 8, 50); g.fillStyle = '#3f3336'; g.fillRect(58, -100, 28, 7);
    g.fillStyle = v(0, -46, 0, 14, [[0, '#a0714a'], [1, '#6a452e']]); g.fillRect(0, -46, 104, 62); g.strokeStyle = '#4a2f2088'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, -46 + i * 12); g.lineTo(104, -46 + i * 12); g.stroke(); }
    g.fillStyle = '#4a3a3e'; g.beginPath(); g.moveTo(-14, -42); g.lineTo(18, -80); g.lineTo(88, -80); g.lineTo(118, -42); g.fill(); g.fillStyle = '#cfc6bf'; g.beginPath(); g.moveTo(-10, -47); g.lineTo(18, -82); g.lineTo(88, -82); g.lineTo(113, -49); g.quadraticCurveTo(92, -58, 72, -50); g.quadraticCurveTo(46, -62, 26, -51); g.quadraticCurveTo(8, -58, -10, -47); g.fill();
    g.shadowColor = '#ffb04a'; g.shadowBlur = 22; g.fillStyle = '#ffd98a'; g.fillRect(62, -34, 28, 24); g.shadowBlur = 0; g.strokeStyle = '#4a2f20'; g.lineWidth = 3; g.strokeRect(62, -34, 28, 24); ['#3f9bff', '#ff4b3e', '#ffc41f'].forEach((f, i) => { g.fillStyle = f; g.fillRect(66 + i * 8, -23, 5, 12); }); g.fillStyle = '#4a2f20'; g.fillRect(18, -36, 26, 52); g.fillStyle = '#7a5234'; g.fillRect(21, -33, 20, 49); g.restore();
    return c;
  }
  let fertigeBilder = null; const bilder = () => fertigeBilder = fertigeBilder || { ferne: ferne(), gruen: wiese(false), grau: wiese(true) };
  // Feld zum Wischen. o: { e, auto(): KI spielt, ruhig(), melde(A, Rest in ms): Zwischenstand, ende() }. Die Zeit läuft ab dem ersten Wisch
  function feld(cv, o) {
    const B = bilder(), g = cv.getContext('2d'), asche = neuCv(S, S), ag = asche.getContext('2d'), dunkel = neuCv(S, S), dg = dunkel.getContext('2d'), Z = new Uint8Array(N), T = [], F = [], r = Math.random; cv.width = cv.height = S;
    ag.drawImage(B.grau, 0, 0); dg.fillStyle = '#16241a'; dg.fillRect(0, Y0 + 3, S, S); ag.globalCompositeOperation = dg.globalCompositeOperation = 'destination-out';
    const radius = y => 22 + 28 * Math.max(0, (y - Y0) / (S - Y0)), Mitte = i => [(i % W + 0.5) / W * S, Y0 + ((i / W | 0) + 0.5) / H * (S - Y0)];
    let an = false, weg = false, rest = o.e.z, vor = 0, letzt = null, zaehl = 0, gemeldet = 0, sturm = 0;
    const stempel = (x, y, R) => { for (const q of [ag, dg]) { const d = q.createRadialGradient(x, y, R * 0.45, x, y, R); d.addColorStop(0, '#000'); d.addColorStop(1, '#0000'); q.fillStyle = d; q.beginPath(); q.arc(x, y, R, 0, 7); q.fill(); for (let i = 0; i < 2; i++) { const a = r() * 7, k = R * (0.16 + r() * 0.2); q.fillStyle = '#000c'; q.beginPath(); q.arc(x + Math.cos(a) * R * 0.86, y + Math.sin(a) * R * 0.8, k, 0, 7); q.fill(); } } };
    if (o.e.A) [...o.e.A].forEach((c, i) => { if (c === '1') { Z[i] = 1; zaehl++; const [x, y] = Mitte(i); stempel(x, y, 26); } });
    const text = () => { let s = ''; for (const z of Z) s += z; return s; };
    function wisch(x, y) {
      if (weg || y < Y0 - 30) { letzt = null; return; } const [a, b] = letzt || [x, y], L = Math.hypot(x - a, y - b), n = Math.max(1, Math.ceil(L / 14)); letzt = [x, y];
      for (let k = 1; k <= n; k++) { const px = a + (x - a) * k / n, py = Math.max(Y0 + 8, b + (y - b) * k / n), R = radius(py); stempel(px, py, R); let frei = 0;
        const cw = S / W, ch = (S - Y0) / H; for (let j = Math.max(0, (py - R - Y0) / ch | 0); j < H && j * ch + Y0 < py + R; j++) for (let i = Math.max(0, (px - R) / cw | 0); i < W && i * cw < px + R; i++) { const m = j * W + i; if (!Z[m]) { const [mx, my] = Mitte(m); if (Math.hypot(mx - px, my - py) < R * 0.86) { Z[m] = 1; zaehl++; frei++; } } }
        if (frei && T.length < 90) for (let i = 0; i < 3; i++) T.push({ x: px + (r() - 0.5) * R, y: py + (r() - 0.5) * R * 0.6, vx: (x - a) * 1.5 + (r() - 0.5) * 70, vy: -30 - r() * 80, R: R * (0.28 + r() * 0.3), t: 0, l: 0.45 + r() * 0.5 }); }
      o.zeig(zaehl / N * 100, rest); if (zaehl >= N * 0.985) schluss();
    }
    function schluss() { if (weg) return; weg = true; letzt = null; o.melde(text(), rest); sturm = performance.now(); setTimeout(() => o.ende(), o.ruhig() ? 350 : 950); }
    const los = () => { if (!an && !weg) { an = true; vor = performance.now(); } }, ort = ev => { const q = cv.getBoundingClientRect(); return [(ev.clientX - q.left) / q.width * S, (ev.clientY - q.top) / q.height * S]; };
    let finger = null; cv.addEventListener('pointerdown', ev => { if (ev.button || o.auto()) return; ev.preventDefault(); finger = ev.pointerId; try { cv.setPointerCapture(finger); } catch {} los(); letzt = null; wisch(...ort(ev)); });
    cv.addEventListener('pointermove', ev => { if (ev.pointerId !== finger) return; for (const p of ev.getCoalescedEvents?.().length ? ev.getCoalescedEvents() : [ev]) wisch(...ort(p)); });
    for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, ev => { if (ev.pointerId === finger) { finger = null; letzt = null; } });
    let bot = null; const allein = () => { if (bot || weg) return; los(); bot = { x: 60, y: S - 40, d: 1 }; }; // KI und Tastatur: wischt Bahn für Bahn, meistens für die freie Wahl genug
    cv.addEventListener('click', ev => { if (!ev.isTrusted) allein(); }); cv.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); allein(); } });
    for (let i = 0; i < 46; i++) F.push({ x: r() * S, y: r() * S, v: 26 + r() * 46, s: 1.4 + r() * 2.6, p: r() * 7 });
    let zuvor = performance.now();
    function bildchen(now) {
      if (!cv.isConnected) return; const dt = Math.min(0.05, (now - zuvor) / 1000); zuvor = now;
      if (an && !weg && !document.hidden) { rest = Math.max(0, rest - Math.min(100, now - vor)); if (!rest) schluss(); else { o.zeig(zaehl / N * 100, rest); if (now - gemeldet > 600) { gemeldet = now; o.melde(text(), rest); } } } vor = now;
      if (bot && !weg) { bot.x += bot.d * 1700 * dt; if (bot.x > S - 20 || bot.x < 20) { bot.d *= -1; bot.x += bot.d * 30; bot.y -= 52; } if (bot.y < Y0) bot.y = S - 66; wisch(bot.x, bot.y); }
      g.drawImage(B.gruen, 0, 0); g.globalAlpha = 0.5; g.drawImage(dunkel, 0, 9); g.globalAlpha = 1; g.drawImage(asche, 0, 0); g.drawImage(B.ferne, 0, 0, S, Y0 + 6, 0, 0, S, Y0 + 6); // Schatten am Rand der Asche
      for (let i = T.length; i--;) { const p = T[i]; p.t += dt; if (p.t > p.l) { T.splice(i, 1); continue; } const k = p.t / p.l, R = p.R * (0.7 + k); p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 0.5 * (1 - k); g.fillStyle = k < 0.4 ? '#e8e2dc' : '#c2bab4'; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill(); }
      g.globalAlpha = 0.8; g.fillStyle = '#eee8e2'; for (const f of F) { f.y += f.v * dt; f.x += (Math.sin(now / 900 + f.p) * 16 + 10) * dt; if (f.y > S) { f.y = -5; f.x = r() * S; } g.beginPath(); g.ellipse(f.x % S, f.y, f.s * 1.3, f.s * 0.8, f.p, 0, 7); g.fill(); } g.globalAlpha = 1;
      if (sturm && !o.ruhig()) { const k = Math.min(1, (now - sturm) / 900); for (let i = 0; i < 26; i++) { const x = (k * 2.1 - 0.95 - (i % 7) * 0.05) * S + (i * 137 % 300), y = (i * 211 % 800), R = 130 + i * 37 % 90, d = g.createRadialGradient(x, y, 8, x, y, R); d.addColorStop(0, '#cfc7c0cc'); d.addColorStop(1, '#a59d9700'); g.fillStyle = d; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }
      requestAnimationFrame(bildchen);
    }
    requestAnimationFrame(bildchen);
  }
  function ofen(cv) { // Werkstatt: Ziegelofen, davor die Pfeife mit dem glühenden Glas
    const c = neuCv(S, S), b = c.getContext('2d'), g = cv.getContext('2d'), r = wuerfel(31); cv.width = cv.height = S;
    const wand = b.createRadialGradient(400, 420, 90, 400, 420, 620); wand.addColorStop(0, '#8a5138'); wand.addColorStop(0.55, '#4a2b26'); wand.addColorStop(1, '#1b1218'); b.fillStyle = wand; b.fillRect(0, 0, S, S);
    for (let j = 0; j < 17; j++) for (let i = -1; i < 9; i++) { const x = i * 100 + (j % 2) * 50 + 3, y = j * 48 + 3, h = Math.max(0, 1 - Math.hypot(x + 47 - 400, y + 21 - 430) / 560), q = h * (0.75 + r() * 0.35); b.fillStyle = 'rgb(' + [52 + 150 * q, 34 + 74 * q, 34 + 40 * q].map(Math.round) + ')'; b.fillRect(x, y, 94, 42); b.fillStyle = 'rgba(255,205,150,' + 0.3 * q + ')'; b.fillRect(x, y, 94, 4); b.fillStyle = '#00000038'; b.fillRect(x, y + 36, 94, 6); }
    const bogen = (R, f) => { b.fillStyle = f; b.beginPath(); b.arc(400, 430, R, Math.PI, 0); b.lineTo(400 + R, 690); b.lineTo(400 - R, 690); b.fill(); }; bogen(292, '#20141a');
    for (let i = 0; i < 15; i++) { const a = Math.PI + (i + 0.5) / 15 * Math.PI; b.save(); b.translate(400 + Math.cos(a) * 256, 430 + Math.sin(a) * 256); b.rotate(a + Math.PI / 2); b.fillStyle = i % 2 ? '#a5654a' : '#8d5440'; b.fillRect(-25, -33, 50, 66); b.fillStyle = '#ffc89044'; b.fillRect(-25, 22, 50, 11); b.restore(); }
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { b.fillStyle = j % 2 ? '#a5654a' : '#8d5440'; b.fillRect(400 + s * 256 - 33, 434 + j * 52, 66, 47); } bogen(222, '#2a0d08');
    b.fillStyle = '#3a2c30'; b.fillRect(70, 690, 660, 40); b.fillStyle = '#6d5654'; b.fillRect(70, 690, 660, 9); b.fillStyle = '#150e13'; b.fillRect(0, 730, S, 70);
    const ruhig = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mal = now => {
      if (!cv.isConnected) return; const t = now / 1000, fl = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3); g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0);
      g.save(); g.beginPath(); g.arc(400, 430, 222, Math.PI, 0); g.lineTo(622, 690); g.lineTo(178, 690); g.clip();
      const q = g.createRadialGradient(400, 650, 30, 400, 600, 400); q.addColorStop(0, '#fff3b8'); q.addColorStop(0.28, '#ffc04a'); q.addColorStop(0.62, '#e85a1c'); q.addColorStop(1, '#571408'); g.fillStyle = q; g.fillRect(170, 200, 460, 500); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 13; i++) { const x = 190 + i * 35, h = 150 + 95 * Math.sin(i * 2.3 + t * 5) * Math.sin(i * 1.1 + t * 3.1) + 90 * (1 - Math.abs(i - 6) / 6), w = 36; g.fillStyle = i % 2 ? '#ff8a1e5c' : '#ffd05a4d'; g.beginPath(); g.moveTo(x - w, 700); g.quadraticCurveTo(x - w * 0.9, 700 - h * 0.5, x + Math.sin(t * 6 + i) * 14, 700 - h); g.quadraticCurveTo(x + w * 0.9, 700 - h * 0.5, x + w, 700); g.fill(); }
      g.restore(); g.globalCompositeOperation = 'lighter'; const s = g.createRadialGradient(400, 500, 60, 400, 500, 520); s.addColorStop(0, 'rgba(255,150,60,' + 0.34 * fl + ')'); s.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = s; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(425, 520); g.rotate(0.5); const p = g.createLinearGradient(0, -11, 0, 11); p.addColorStop(0, '#e9eef5'); p.addColorStop(0.4, '#8b93a3'); p.addColorStop(1, '#30343f'); g.fillStyle = p; g.fillRect(60, -10, 520, 20); g.fillStyle = '#7a4a2a'; g.fillRect(330, -16, 180, 32); g.fillStyle = '#c08a58'; g.fillRect(330, -16, 180, 7);
      g.rotate(Math.sin(t * 1.4) * 0.03); const k = 1 + 0.04 * Math.sin(t * 2.2); g.shadowColor = '#ffae3a'; g.shadowBlur = 50; const d = g.createRadialGradient(-28, -26, 6, 0, 0, 104); d.addColorStop(0, '#fffbe0'); d.addColorStop(0.35, '#ffe07a'); d.addColorStop(0.75, '#ff9430'); d.addColorStop(1, '#e0501c'); g.fillStyle = d; g.beginPath(); g.ellipse(-6, 0, 92 * k, 74 * k, 0, 0, 7); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = '#fffdf0cc'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(-10, 0, 54, 3.5, 4.5); g.stroke(); g.restore(); if (!ruhig) requestAnimationFrame(mal);
    };
    requestAnimationFrame(mal);
  }

  // ---------- Szenen ----------
  // H aus app.js: S = clEvScene, next = „Weiter“, eff = Effekte antippbar machen
  function szene(r, e, H) {
    const werkstatt = '<div class="asW"><canvas class="asO"></canvas></div>', cls = s => s.replace('class="evx"', 'class="evx asx"');
    if (!e.ende) return cls(H.S('asche', '#b9b0aa', '<div class="asW"><canvas class="asC" tabindex="0" role="button" aria-label="Asche wegwischen"></canvas></div>', 'Aschefeld', 'Wisch die Asche vom Gras!', 'Ab ' + AB + ' % macht dir der Glasbläser eine Flöte, ab ' + VOLL + ' % suchst du sie aus.',
      '<div class="asB" style="--v:' + e.vor + '%;--n:' + e.vor + '%"><i></i><u></u>' + [AB, VOLL].map(p => '<s style="left:' + p + '%"></s>').join('') + '<b>' + e.vor + ' %</b></div><div class="asZ"><i></i></div>'));
    if (e.fl) { const F = FLOETEN[e.fl]; return H.S('asche', F.c, '<figure class="evFig tiFig tiI">' + bild(e.fl) + '</figure>', F.n + '!', H.eff(F.d), rest(r, e.fl) ? 'Wirkt noch ' + stufen(rest(r, e.fl)) + '.' : 'Wirkt ' + DAUER + ' Stufen, sobald du sie spielst.', hat(r, e.fl) ? '<div class="asK"><button class="pri" data-asplay="' + e.fl + '">Jetzt spielen</button>' + H.next.replace(' class="pri"', '').replace('Weiter', 'In den Beutel') + '</div>' : H.next, e.fl).replace('data-ev="asche"', 'data-ev="asche" data-item="floete" data-col2="' + F.c2 + '"'); }
    if (e.ende === 'wenig') return cls(H.S('asche', '#e08a4a', werkstatt, 'Zu wenig Asche', 'Für eine Flöte braucht der Glasbläser <b>' + AB + ' %</b>.', 'Deine ' + summe(e) + ' % hebt er für dich auf.', H.next));
    return cls(H.S('asche', '#e08a4a', werkstatt, 'Der Glasbläser', 'Welche Flöte soll er dir machen?', 'Sie schützt alle deine Pokémon, ' + DAUER + ' Stufen lang.', '<div class="asL">' + e.L.map(k => '<button data-asfl="' + k + '" style="--fc:' + FLOETEN[k].c + '">' + bild(k) + '<b>' + FLOETEN[k].n + '</b><small>' + FLOETEN[k].kurz + '</small></button>').join('') + '</div>'));
  }
  function zeig(pop, e, n, rest) { const b = pop.querySelector('.asB'), z = pop.querySelector('.asZ'); if (!b) return; const s = Math.min(100, Math.round(e.vor + n)); b.style.setProperty('--n', s + '%'); b.querySelector('b').textContent = s + '\u00a0%'; b.className = 'asB' + (s >= VOLL ? ' voll' : s >= AB ? ' halb' : ''); z.style.setProperty('--z', rest / ZEIT); z.classList.toggle('knapp', rest < 2500); }
  function male(pop, e, o) { // nach dem Einsetzen der Szene
    const c = pop.querySelector('.asC, .asO'); if (!c || c.dataset.da) return; c.dataset.da = 1; if (c.className === 'asO') return ofen(c);
    zeig(pop, e, e.n, e.z); feld(c, { ...o, e, zeig: (n, rest) => zeig(pop, e, n, rest) });
  }
  const api = { DAUER, rest, stufen, spiel, stufe, ZEIT, AB, VOLL, N, FLOETEN, BOOSTS, ICON, offen, start, stand, fertig, nimm, summe, mods, schutz, wach, szene, male };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Asche = api;
})(typeof self !== 'undefined' ? self : this);
