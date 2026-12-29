/* Ruhmeshalle (Wunsch des Nutzers, 29.12.2026): Saal in derselben Burg wie die Startseite (menu.js). Säulen, Mondfenster, Banner und das Siegerpodest der besten drei Runs.
   Gemalt mit den Bausteinen der Stadien. Karten, Namen und Stufen sind HTML (haPodest in app.js), die Sockel darunter malt dieses Modul an deren Platz. Einheit: 1,75 CSS-Pixel.
   Reiter „Laufende Runs“ (Wunsch des Nutzers, 29.12.2026): statt Saal und Podest die Treppe aus der Cardlocke-Auswahl (menu.js). Jeder Run steht auf seiner Stufe, die Karten daneben sind HTML (haWeg in app.js). */
(function (root) {
'use strict';
const K = root.ArenaHD.kit, D = root.ArenaHD2, { TAU, rng, mix, canvas, h1, cl, lin, rad, oval, glow, mist, flame } = K, { box, poly, tiles, banner } = D, sin = Math.sin, cos = Math.cos, $ = i => document.getElementById(i);
const U = 1.75, DPR = Math.min(root.devicePixelRatio || 1, 2), DK = Math.min(DPR, 1.5), ruhig = () => root.matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEIN = { fill: ['#453d6c', '#524a7e', '#625990', '#756ba6'], gap: '#282148', hi: '#b8aee6', lo: '#1e1838' }, BODEN = { fill: ['#2c2750', '#373160', '#443d72', '#544b86'], gap: '#17122e', hi: '#8d82c4', lo: '#140f2a' };
const METALL = [['#fff4b0', '#f0b83c', '#8f5c12'], ['#ffffff', '#b9c3d8', '#5f6883'], ['#ffdcb4', '#cd8548', '#6e3a1a']];
let W = 0, H = 0, P = [], by = 0, fackeln = [], fenster = [], sterne = [];
const bogen = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x - w, y + h); c.lineTo(x - w, y + w); c.arc(x, y + w, w, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); };
function saeule(c, x, y0, y1, w) {
  mist(c, x + w, (y0 + y1) / 2, w * 2.4, (y1 - y0) * .62, '#080418', .5);
  c.fillStyle = lin(c, x - w, 0, x + w, 0, [0, '#8d82bc'], [.28, '#c9c0ee'], [.55, '#7a70aa'], [1, '#2e2752']); c.fillRect(x - w, y0, w * 2, y1 - y0);
  for (let i = 1; i < 6; i++) { const u = x - w + w * 2 * i / 6; c.fillStyle = 'rgba(26,18,60,.34)'; c.fillRect(u, y0, .9, y1 - y0); c.fillStyle = 'rgba(240,234,255,.2)'; c.fillRect(u + .9, y0, .6, y1 - y0); }
  for (const [y, h, q] of [[y0 - 1, 4, 1.45], [y0 + 3, 3, 1.22], [y1 - 9, 3.4, 1.22], [y1 - 5.6, 6, 1.5]]) box(c, x - w * q, y, w * q * 2, h, h > 3.7 ? METALL[0] : ['#e0d8f8', '#9a90c8', '#3f3668'], .8);
}
/* ---------- Treppe der laufenden Runs ---------- */
// Unten Stufe 0, der weiteste Run steht oben kurz vor den Wolken. Bei hohen Stufen fasst eine gemalte Stufe mehrere zusammen (eins)
const nett = v => { const z = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 2, 5, 10].map(m => m * z).find(x => x >= v) || z * 10; };
const FOG = Array.from({ length: 21 }, (_, i) => { const f = i / 20; return [mix('#d8cdf2', '#fff6d8', f), mix('#978bc6', '#ffe3a0', f), mix('#5d5290', '#e2a860', f), mix('#352b60', '#c8874a', f)]; });
const wolke = (s, P, seed) => { const q = canvas(s * 4.6, s * 2.4, DPR * 1.4); D.cloud(q.c, s * 2.3, s * 1.2, s, { P, seed }); return q; };
let WG = null, WV = null, weg = null; // weg: Maße der gemalten Treppe, null = Saal mit Podest
function treppe(r) {
  const el = $('haWeg'), b = el.getBoundingClientRect(), v = $('haSky'), c = v.getContext('2d'); c.setTransform(DPR * U, 0, 0, DPR * U, 0, 0);
  WG = WG || [11, 14, 9].map((s, i) => wolke(s, ['#fff3cc', '#ffd987', '#dd9a4c'], i + 21)); WV = WV || [12, 15].map((s, i) => wolke(s, ['#cbb6dc', '#80689c', '#40336e'], i + 31));
  const L = [...el.children].map(e => ({ e, st: +e.dataset.st })), top = Math.max(10, ...L.map(q => q.st)), mx = W / 2, y0 = (b.top - r.top) / U, y1 = (b.bottom - r.top) / U;
  const yu = y1 + 4, yo = y0 + 25, K1 = .5, A = 1 / K1 - 1, vy = (yo - yu * K1) / (1 - K1), k = s => 1 / (1 + A * s / top), y = s => vy + (yu - vy) * k(s), x = s => mx + Math.sin(s / top * 5.2) * 8 * k(s), w = s => 30 * k(s);
  // Himmel: oben Nacht, um das Ende der Treppe goldenes Licht, unten wieder dunkel
  const nah = Math.min(.9, yo / H); c.fillStyle = lin(c, 0, 0, 0, H, [0, '#17113c'], [nah * .45, '#4b3570'], [nah * .85, '#b0686c'], [nah, '#c47a62'], [nah + (1 - nah) * .4, '#6a4a80'], [1, '#1d1642']); c.fillRect(0, 0, W, H);
  const R = rng(9); sterne = []; for (let i = 0; i < W * .3; i++) { const u = R() * W, q = R() * yo * .6, s = .25 + R() * .5; oval(c, u, q, s, s, 'rgba(255,255,255,' + (.3 + R() * .5) + ')'); if (s > .6) sterne.push([u, q, R() * 9]); }
  glow(c, mx, yo - 8, 120, '#ffb93a', .5); glow(c, mx, yo - 10, 58, '#ffe9a0', .6);
  for (let i = 0; i < Math.ceil(W / 34) + 1; i++) { const q = WV[i % 2], s = .9 + h1(i, 3) * .7; c.globalAlpha = .55; c.drawImage(q.cv, i * 34 - q.w * s / 2, yu - 26 - h1(i, 5) * 46 - q.h * s / 2, q.w * s, q.h * s); } c.globalAlpha = 1;
  // Stufen von hinten nach vorn
  const eins = Math.ceil(top / 26), zehn = nett(top / 8), N = Math.floor(top * 1.5 / eins), da = new Set(L.map(q => Math.round(q.st / eins))), volle = new Set(); for (let s = zehn; s <= top * 1.5; s += zehn) volle.add(Math.round(s / eins));
  for (let n = N; n >= -1; n--) {
    const s = n * eins, u = k(s), Y = y(s), X = x(s), dy = Y - y(s + eins), h = dy * .46, d = dy * .56, B = w(s), F = FOG[Math.round(cl((s / top - .15) * 1.05) * 20)], an = da.has(n) && n > 0, ten = volle.has(n);
    c.globalAlpha = cl((Y - yo + 21) / 15); if (!c.globalAlpha) continue; // oben im Dunst verschwinden
    oval(c, X, Y + h * 1.3, B * .9, h * .7, 'rgba(30,14,60,.3)');
    c.fillStyle = lin(c, X - B, 0, X + B, 0, [0, F[1]], [.35, F[2]], [1, F[3]]); c.beginPath(); c.moveTo(X - B, Y); c.lineTo(X + B, Y); c.lineTo(X + B * .94, Y + h); c.quadraticCurveTo(X, Y + h * 1.5, X - B * .94, Y + h); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(X - B * .92, Y - d); c.lineTo(X + B * .92, Y - d); c.lineTo(X + B, Y); c.lineTo(X - B, Y); c.closePath(); c.fillStyle = an ? lin(c, 0, Y - d, 0, Y, [0, '#fffbe0'], [1, '#ffc83c']) : lin(c, X - B, Y - d, X + B * .6, Y, [0, F[0]], [.6, F[1]], [1, F[2]]); c.fill();
    c.fillStyle = 'rgba(255,252,230,.75)'; c.fillRect(X - B, Y - .2 * u, B * 2, .7 * u);
    if (an || ten) { c.fillStyle = lin(c, 0, Y, 0, Y + h, [0, '#fff4b0'], [.5, '#f0b83c'], [1, '#a06a18']); c.fillRect(X - B, Y, B * 2, Math.min(h, 1.6 * u)); }
  }
  c.globalAlpha = 1;
  // Stufenzahlen, nicht direkt neben der Stufe eines Runs
  c.textAlign = 'center'; c.lineJoin = 'round'; for (let s = zehn; s <= top * 1.08; s += zehn) { if (L.some(q => Math.abs(y(q.st) - y(s)) < 4.6)) continue; const g = 9.5 * Math.max(.72, k(s)), Y = y(s) + g * .3; c.font = '800 ' + g + 'px Cinzel,Georgia,serif'; c.lineWidth = g * .26; c.strokeStyle = 'rgba(48,20,16,.9)'; c.strokeText(s, x(s), Y); c.fillStyle = lin(c, 0, Y - g, 0, Y, [0, '#fff7cf'], [1, '#f0b83c']); c.fillText(s, x(s), Y); }
  // Karten abwechselnd links und rechts neben ihre Stufe. Passt es auf einer Seite nicht, rücken sie auseinander, die Linie zeigt auf die richtige Stufe
  const wege = [];
  for (const s of [-1, 1]) {
    const S = L.filter((_, i) => (i % 2 ? 1 : -1) === s), G = 5 / U; let u = y1 - 4 / U; // von oben (weitester Run) nach unten
    for (const q of S) { q.e.classList.toggle('re', s > 0); q.h = q.e.offsetHeight / U; q.y = y(q.st) - q.h * .5; }
    for (let i = S.length - 1; i >= 0; i--) { S[i].y = Math.min(S[i].y, u - S[i].h); u = S[i].y - G; }
    u = y0; for (const q of S) { q.y = Math.max(q.y, u); u = q.y + q.h + G; }
    for (const q of S) { const Y = y(q.st), rand = 36, X = mx + s * rand, bw = q.e.offsetWidth / U; q.e.style.top = (q.y - y0) * U + 'px'; q.e.style.left = (s > 0 ? X : X - bw) * U - (b.left - r.left) + 'px'; wege.push({ x: x(q.st), y: Y - 1, w: w(q.st), s, X: X - s * .5, Y: Math.max(q.y + 5, Math.min(q.y + q.h - 5, Y)) }); }
  }
  for (const q of wege) { const a = q.x + q.s * q.w * .9; c.lineCap = 'round'; for (const [f, l] of [['rgba(48,20,16,.7)', 2.4], ['#ffe08a', 1]]) { c.strokeStyle = f; c.lineWidth = l; c.beginPath(); c.moveTo(a, q.y); c.lineTo(q.X, q.Y); c.stroke(); } oval(c, a, q.y, 1.9, 1.9, '#3a1c04'); oval(c, a, q.y, 1.3, 1.3, '#fff0b0'); }
  c.fillStyle = lin(c, 0, H - 24, 0, H, [0, 'rgba(11,9,8,0)'], [1, '#0b0908']); c.fillRect(0, H - 24, W, 24);
  weg = { mx, yo, yu, wege }; fenster = []; fackeln = []; P = []; return true;
}
function treppeBewegt(c, t) {
  const { mx, yo, yu, wege } = weg, zieh = (q, x, y, s, a) => { c.globalAlpha = a; c.drawImage(q.cv, x - q.w * s / 2, y - q.h * s / 2, q.w * s, q.h * s); c.globalAlpha = 1; };
  for (const [x, y, p] of sterne) { const b = Math.max(0, sin(t * 1.3 + p)) ** 3; if (b > .05) glow(c, x, y, 4, '#dfe6ff', b * .8); }
  // Wolkenmeer, in dem die Treppe verschwindet
  const n = Math.min(12, Math.ceil(W / 40) + 2), B = W + 80; for (let i = 0; i < n; i++) { const u = (t * (.9 + h1(i, 2) * 1.1) + i * B / n) % B - 40, r = Math.abs(u - mx) / 60; zieh(WG[i % 3], i % 2 ? u : W - u, yo - 19 + [2, -5, 4, -2][i % 4] + Math.min(3, r), .8 + h1(i, 6) * .35, .82); }
  for (let i = 0; i < 5; i++) zieh(WG[(i + 1) % 3], mx + (i - 2) * 13 + sin(t * (.25 + i * .06) + i * 2) * 7, yo - 15 + [1, -4, 2, -3, 0][i], [.8, .95, 1, .9, .75][i], .9);
  glow(c, mx, yo - 20, 40, '#ffcf5a', .3 + .08 * sin(t * 2.1));
  for (const q of wege) glow(c, q.x + q.s * q.w * .9, q.y, 9, '#ffd45a', .5 + .25 * sin(t * 2.4 + q.y));
  for (let i = 0; i < 18; i++) { const u = (t * (.05 + h1(i, 7) * .05) + h1(i, 2)) % 1; glow(c, mx + (h1(i, 4) - .5) * 150 + sin(t * .8 + i) * 4, yu - u * (yu - yo + 10), 1.6 + h1(i) * 2.2, '#ffedaa', sin(u * Math.PI) * .85); }
}
function scene() {
  const r = $('haStage').getBoundingClientRect(); if (!r.width) return false; W = r.width / U; H = r.height / U;
  const v = $('haSky'), d = $('haDyn'); v.width = Math.ceil(r.width * DPR); v.height = Math.ceil(r.height * DPR); d.width = Math.ceil(r.width * DK); d.height = Math.ceil(r.height * DK);
  const c = v.getContext('2d'); c.setTransform(DPR * U, 0, 0, DPR * U, 0, 0);
  if (!$('haWeg').hidden) return treppe(r); weg = null;
  P = [...document.querySelectorAll('#haPod .haSo')].map(e => { const b = e.getBoundingClientRect(); return { x: (b.left - r.left) / U, y: (b.top - r.top) / U, w: b.width / U, h: b.height / U, i: +e.dataset.p }; });
  const m = P.find(p => !p.i) || { x: W / 2 - 30, y: H - 60, w: 60, h: 50 }, mx = m.x + m.w / 2, fuss = m.y + m.h; by = fuss - 13; // by: hier trifft die Wand auf den Boden
  // Rückwand und Gewölbe
  tiles(c, [[-2, -2], [W + 2, -2], [W + 2, by + 1], [-2, by + 1]], 14, 8, STEIN, 21, { rr: 1.2 });
  c.fillStyle = lin(c, 0, 0, 0, by, [0, 'rgba(8,4,28,.82)'], [.34, 'rgba(12,8,38,.3)'], [.7, 'rgba(12,8,38,.06)'], [1, 'rgba(8,4,28,.55)']); c.fillRect(0, 0, W, by);
  // Fenster in die Mondnacht: ein großes hinter dem Sieger, zwei daneben
  const top = Math.max(26, m.y - 118); fenster = [[mx, top, 33, by - top - 26]]; for (const s of [-1, 1]) for (let x = mx + s * 76; x > 12 && x < W - 12; x += s * 104) fenster.push([x, top + 20, 17, by - top - 66]);
  sterne = [];
  fenster.forEach(([x, y, w, h], i) => {
    if (h < w) return; bogen(c, x, y - 6, w + 6, h + 9); c.fillStyle = lin(c, x - w, 0, x + w, 0, [0, '#cfc6f2'], [.5, '#8a80b8'], [1, '#463d70']); c.fill(); bogen(c, x, y - 1.4, w + 1.4, h + 2); c.fillStyle = '#1a1236'; c.fill();
    c.save(); bogen(c, x, y, w, h); c.clip(); c.fillStyle = lin(c, 0, y, 0, y + h, [0, '#141048'], [.55, '#3a2f86'], [1, '#8a68a8']); c.fillRect(x - w, y, w * 2, h);
    const R = rng(i + 4); for (let k = 0; k < w * 1.2; k++) { const u = x + (R() - .5) * w * 2, q = y + R() * h * .8, s = .3 + R() * .5; oval(c, u, q, s, s, 'rgba(255,255,255,' + (.4 + R() * .5) + ')'); if (s > .68) sterne.push([u, q, R() * 9]); }
    if (!i) { const q = y + 32; glow(c, x, q, 62, '#fff0c0', .7); oval(c, x, q, 21, 21, rad(c, x - 7, q - 7, 0, x, q, 24, [0, '#fffdf4'], [.6, '#fdf0c8'], [1, '#e2c68e'])); for (const [a, b, s] of [[-7, -6, 3.6], [6, -9, 2.6], [9, 4, 3.2], [-3, 9, 2.8]]) oval(c, x + a, q + b, s, s * .92, 'rgba(170,150,140,.3)'); }
    D.hills(c, { x: x - w, y, w: w * 2, h }, y + h - 9, 15, 15, '#2a2160', 6 + i, y + h);
    c.strokeStyle = '#2b2150'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); for (let q = y + w; q < y + h; q += w * .95) { c.moveTo(x - w, q); c.lineTo(x + w, q); } c.stroke(); c.strokeStyle = 'rgba(230,220,255,.35)'; c.lineWidth = .5; c.beginPath(); c.moveTo(x - .8, y); c.lineTo(x - .8, y + h); c.stroke(); c.restore();
    box(c, x - w - 9, y + h + 1, w * 2 + 18, 5, ['#e0d8f8', '#9a90c8', '#3f3668'], .8);
  });
  // Banner, Säulen, Fackeln
  const aus = Math.max(54, m.w * .5 + 24); fackeln = [];
  for (const s of [-1, 1]) for (let k = 0, x = mx + s * 50; x > -10 && x < W + 10; k++, x += s * 104 * (k ? 1 : .5)) if (k % 1 === 0) { if (k) { saeule(c, x, 12, by + 3, 7.4); fackeln.push([x, by - 74]); } }
  if (!fackeln.length || W < 260) { fackeln = []; for (const s of [-1, 1]) { const x = s < 0 ? 9 : W - 9; saeule(c, x, 12, by + 3, 8); fackeln.push([x, by - 72]); } }
  for (const s of [-1, 1]) { const x = mx + s * 45; if (x > 22 && x < W - 22) { mist(c, x + 2, top + 38, 13, 42, '#080418', .5); box(c, x - 10, top + 3, 20, 2.4, METALL[0], .8); banner(c, x, top + 5, 8.5, 56, '#b8323c', '#5c1024'); } }
  for (const [x, y] of fackeln) { glow(c, x, y - 4, 46, '#ff9a4a', .42); poly(c, [x - 2.3, y, x + 2.3, y, x + 1.2, y + 12, x - 1.2, y + 12], lin(c, x - 2, 0, x + 2, 0, [0, '#c08a5c'], [1, '#5c3a30'])); box(c, x - 3.3, y - 1.8, 6.6, 3, ['#e8ecfa', '#8a90a8', '#444a68'], .6); }
  // Boden mit Teppich
  tiles(c, [[-2, by], [W + 2, by], [W + 2, H + 2], [-2, H + 2]], 20, 9, BODEN, 7, { rr: 1, brick: false }); c.fillStyle = lin(c, 0, by, 0, H, [0, 'rgba(8,4,26,.62)'], [.35, 'rgba(8,4,26,.1)'], [1, 'rgba(11,9,8,.2)']); c.fillRect(0, by, W, H - by);
  glow(c, mx, fuss + 4, W * .55, '#ffc45a', .34, 26);
  const t0 = m.w * .42, t1 = m.w * .66; poly(c, [mx - t0 - 2, fuss - 2, mx + t0 + 2, fuss - 2, mx + t1 + 3, H, mx - t1 - 3, H], 'rgba(8,4,26,.5)'); poly(c, [mx - t0, fuss - 2, mx + t0, fuss - 2, mx + t1, H, mx - t1, H], lin(c, mx - t1, 0, mx + t1, 0, [0, '#a82a3c'], [.5, '#d8434c'], [1, '#7e1730']));
  c.strokeStyle = '#f0b83c'; c.lineWidth = 1.5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mx + s * (t0 - 3), fuss - 2); c.lineTo(mx + s * (t1 - 4), H); c.stroke(); }
  // Podest: Sockel aus dunklem Marmor mit Gold-, Silber- und Bronzekante. Der Sieger steht vorn
  for (const p of [...P].sort((a, b) => b.i - a.i)) {
    const M = METALL[p.i], f = p.y + p.h; mist(c, p.x + p.w / 2 + 2, f + 1, p.w * .72, 9, '#060214', .8); glow(c, p.x + p.w / 2, p.y - 16, p.w * .8, M[1], p.i ? .3 : .55);
    c.fillStyle = lin(c, p.x, 0, p.x + p.w, 0, [0, '#5b4f8c'], [.3, '#43396e'], [1, '#1e1840']); c.fillRect(p.x + 1.5, p.y, p.w - 3, p.h);
    c.save(); c.beginPath(); c.rect(p.x + 1.5, p.y, p.w - 3, p.h); c.clip(); const R = rng(p.i + 31); c.strokeStyle = 'rgba(200,188,244,.16)'; c.lineWidth = .7; for (let k = 0; k < 7; k++) { let x = p.x + R() * p.w, y = p.y + R() * p.h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += 3 + R() * 6; y += (R() - .4) * 7; c.lineTo(x, y); } c.stroke(); } c.restore();
    c.strokeStyle = M[1]; c.lineWidth = 1.1; c.strokeRect(p.x + 4.5, p.y + 8, p.w - 9, p.h - 15);
    box(c, p.x - 1.5, p.y - 1, p.w + 3, 5, M, 1); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(p.x - 1, p.y - .8, p.w + 2, .8); box(c, p.x - 1, f - 4.6, p.w + 2, 5.4, M, 1);
    oval(c, p.x + p.w / 2, p.y + .4, p.w * .36, 2.6, 'rgba(255,240,190,' + (p.i ? .4 : .7) + ')');
  }
  c.fillStyle = lin(c, 0, H - 20, 0, H, [0, 'rgba(11,9,8,0)'], [1, '#0b0908']); c.fillRect(0, H - 20, W, 20); c.fillStyle = rad(c, W / 2, H * .5, H * .34, W / 2, H * .5, Math.max(W, H) * .78, [0, 'rgba(6,2,20,0)'], [1, 'rgba(6,2,20,.6)']); c.fillRect(0, 0, W, H);
  return true;
}
function draw(now) {
  const t = now / 1000, c = $('haDyn').getContext('2d'), m = P.find(p => !p.i); c.setTransform(DK * U, 0, 0, DK * U, 0, 0); c.clearRect(0, 0, W, H); if (weg) return treppeBewegt(c, t);
  for (const [x, y, p] of sterne) { const b = Math.max(0, sin(t * 1.3 + p)) ** 3; if (b > .05) glow(c, x, y, 4, '#dfe6ff', b * .8); }
  // Mondlicht fällt schräg durch die Seitenfenster, goldenes Licht von oben auf den Sieger
  c.save(); c.globalCompositeOperation = 'lighter'; const strahl = (x0, y0, w0, x1, y1, w1, col, a) => { c.fillStyle = lin(c, x0, y0, x1, y1, [0, 'rgba(' + col + ',' + a + ')'], [1, 'rgba(' + col + ',0)']); c.beginPath(); c.moveTo(x0 - w0, y0); c.lineTo(x0 + w0, y0); c.lineTo(x1 + w1, y1); c.lineTo(x1 - w1, y1); c.fill(); };
  fenster.slice(1).forEach(([x, y, w, h], i) => { const s = x < W / 2 ? 1 : -1; strahl(x, y + w, w * .8, x + s * 42, by + 26, w * 1.7, '150,170,255', .13 + .03 * sin(t * .7 + i)); });
  if (m) { const x = m.x + m.w / 2; strahl(x, -4, 9, x, m.y + 6, m.w * .72, '255,214,120', .26 + .04 * sin(t * 1.1)); strahl(x, -4, 4, x, m.y + 4, m.w * .4, '255,240,190', .16); } c.restore();
  for (const [i, [x, y]] of fackeln.entries()) { glow(c, x, y - 6, 26 + 3 * sin(t * 13 + i) * sin(t * 7.3), '#ff9a4a', .34); flame(c, x, y - 1, 16, t + i * 1.7); }
  if (m) { const x = m.x + m.w / 2; for (let i = 0; i < 18; i++) { const u = (t * (.05 + h1(i, 8) * .05) + h1(i, 3)) % 1; glow(c, x + (h1(i, 5) - .5) * m.w * 1.5 + sin(t * .7 + i * 2) * 5, m.y + 8 - u * (m.y - 8), 1.6 + h1(i) * 2.4, '#ffe39a', sin(u * Math.PI) * .9); } }
  for (let i = 0; i < 12; i++) { const u = (t * .03 + h1(i, 12)) % 1; glow(c, h1(i, 14) * W + sin(t * .4 + i) * 7, by + 14 - u * by, 1.4 + h1(i, 6) * 1.6, '#cdd6ff', sin(u * Math.PI) * .55); }
}
let bereit = false, sicht = true, letzt = 0, raf = 0, takt = 32, teuer = 0, gr = '';
const offen = () => $('halle').classList.contains('on'), an = () => bereit && sicht && !document.hidden && offen() && !document.querySelector('.ov.on') && !root.SkilltreeUI.an;
function loop(now) { raf = 0; if (!offen()) return; raf = requestAnimationFrame(loop); if (!an() || now - letzt < takt) return; letzt = now; const a = performance.now(); draw(now); teuer += (performance.now() - a - teuer) * .1; takt = teuer > 26 ? 90 : teuer > 14 ? 48 : 32; }
function lay() { if (!offen()) return; bereit = scene(); if (!bereit) return; draw(performance.now()); if (!raf && !ruhig()) raf = requestAnimationFrame(loop); }
new ResizeObserver(() => { const r = $('haStage').getBoundingClientRect(), g = Math.round(r.width) + 'x' + Math.round(r.height); if (!r.width) return; if (g !== gr) { gr = g; lay(); } else if (!raf && bereit && !ruhig()) raf = requestAnimationFrame(loop); }).observe($('haStage'));
new IntersectionObserver(e => { sicht = e[e.length - 1].isIntersecting; }).observe($('haStage'));
root.Halle = { lay, get teuer() { return teuer; } };
})(window);
