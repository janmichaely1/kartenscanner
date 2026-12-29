// Champion-Stadion (Wunsch von Jan): größer und epischer als die Stadien der Top 4 (arena-stadion.js), nur für den Kampf gegen den Champion.
// Das Spielfeld ist eine Bühne mit Goldrand, darum fließt Licht in einem Graben. Zwei Ränge mit goldenen Bögen, Portal mit Pokal, vier Flammentürme, Scheinwerfer, La-Ola, Feuerwerk. Je Champion eigene Farben. Regeln in arenas.js (CHAMPION).
(function (root) {
  const AR = root.Arenas, { ARENAS, CHAMPION } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, mix, cl, lin, oval, glow, mist, spr, put, al, flame, canvas, OBJ2 } = K;
  const { arena, poly } = root.ArenaHD2, { line } = K.DORF, W = K.WFX, { Bau, neu } = K.BAU, { stufe, ruettel, sk } = K.HAIN, { karte, rausch, fest, riss, zylinder, reif } = K.BIOM;
  const { TH, ZEI, zeichen, fan, fahne, tafel, jubel, teil, TEIL, dekoS, EIGEN, trikots } = K.STAD;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, PI = Math.PI, hyp = Math.hypot, fr = v => v - fl(v), sanft = v => { v = cl(v); return v * v * (3 - 2 * v); };
  const MX = 108, MY = 212; // Mitte des Spielfelds
  const BUE = [MY, 134, 149, 58], SCH = [219, 145, 167, 68]; // Bühne und Schüssel: Mitte y, halbe Breite, halbe Höhe, Eckrundung. Dazwischen liegt der Graben
  const WAND = 13, REIHE = 9, UNTEN = 3, RANG = 2.4 + REIHE * UNTEN, BOGEN = 27, TIEF = 9; // Bande, Sitzreihen des unteren Rangs, Höhe der Bögen, Tiefe des Grabens
  const GOLD = ['#4a2c0a', '#94621a', '#d8a036', '#ffd676', '#fff8d0'];

  // ======== Farben je Champion (Aufbau wie TH in arena-stadion.js, dazu E = Licht im Graben) ========
  TH.cynthia = { P: ['#070a22', '#10183e', '#1e2c68', '#3c54a8', '#a8bcf0'], Q: ['#04061a', '#0a1030', '#141f50', '#2c4088', '#94a8e4'], R: GOLD, F: ['#14102c', '#2c2458', '#ffd676'], S: ['#26367a', '#ffd676'], N: '#a4c4ff', E: ['#06164a', '#1440a8', '#2c8cf0', '#8ae0ff', '#ffffff'], L: '#4ab4ff' };
  TH.delion = { P: ['#1e0510', '#400a1a', '#701428', '#a83444', '#f0a49c'], Q: ['#14030a', '#2c0712', '#500e1e', '#842636', '#e08c88'], R: GOLD, F: ['#5c0a1c', '#b81c34', '#ffd676'], S: ['#861e34', '#ffd676'], N: '#ffd0a0', E: ['#5a0c04', '#c03408', '#ff8018', '#ffd050', '#fffce0'], L: '#ff8a2a' };
  const stern = (c, n, a, b, w = -PI / 2) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? b : a, u = w + i * PI / n; c.lineTo(cos(u) * r, sin(u) * r); } c.closePath(); c.fill(); };
  ZEI.cynthia = c => { stern(c, 4, 1, 0.26); c.save(); c.scale(0.58, 0.58); stern(c, 4, 1, 0.3, -PI / 4); c.restore(); };
  ZEI.delion = c => { c.beginPath(); c.moveTo(-0.95, -0.5); c.lineTo(-0.48, 0.02); c.lineTo(0, -0.88); c.lineTo(0.48, 0.02); c.lineTo(0.95, -0.5); c.lineTo(0.74, 0.48); c.lineTo(-0.74, 0.48); c.closePath(); c.fill(); c.fillRect(-0.74, 0.6, 1.48, 0.24); };
  TEIL.cynthia = [['#ffe08a', '#8ae0ff', '#ffffff'], 16, 'funke', -1]; TEIL.delion = [['#ffb040', '#ffe08a', '#ff6a2a'], 18, 'funke', -1];

  // ======== Form: Abstand zum Rand (< 0 innen), Punkt auf dem Rand, Höhe ========
  const abst = ([cy, a, b, r], x, y) => { const u = abs(x - MX) - a + r, v = abs(y - cy) - b + r; return (u > 0 && v > 0 ? hyp(u, v) : Math.max(u, v)) - r; };
  const laenge = ([, a, b, r], d) => 4 * (a - r) + 4 * (b - r) + TAU * (r + d);
  const punkt = ([cy, A, B, R], s, d) => { // s = Strecke im Uhrzeigersinn ab oben links; Ergebnis [x, y, Richtung nach außen]
    const r = R + d, a = 2 * (A - R), b = 2 * (B - R), q = r * PI / 2, U = 2 * a + 2 * b + 4 * q, L = [a, q, b, q, a, q, b, q]; let i = 0; s = ((s % U) + U) % U; while (s > L[i] && i < 7) s -= L[i++];
    const X = A - R, Y = B - R, t = s / r; switch (i) { case 0: return [MX - X + s, cy - Y - r, 0, -1]; case 1: return [MX + X + sin(t) * r, cy - Y - cos(t) * r, sin(t), -cos(t)]; case 2: return [MX + X + r, cy - Y + s, 1, 0]; case 3: return [MX + X + cos(t) * r, cy + Y + sin(t) * r, cos(t), sin(t)]; case 4: return [MX + X - s, cy + Y + r, 0, 1]; case 5: return [MX - X - sin(t) * r, cy + Y + cos(t) * r, -sin(t), cos(t)]; case 6: return [MX - X - r, cy + Y - s, -1, 0]; default: return [MX - X - cos(t) * r, cy - Y - sin(t) * r, -cos(t), -sin(t)]; } };
  const rang2 = y => sanft((MY + 40 - y) / 150); // zweiter Rang: hinten in voller Höhe, nach vorn läuft er aus, damit er das Feld nicht verdeckt
  const hoch = (d, y) => { if (d < 2.4) return WAND + 1.6; if (d < RANG) return WAND + fl((d - 2.4) / REIHE) * 5; return WAND + 10 + (d < RANG + 2.4 ? 1.8 : 0) + BOGEN * rang2(y) + fl((d - RANG) / REIHE) * (5 + rang2(y)); };
  const STEG = 15; // halbe Breite der Stege, die oben und unten über den Graben führen
  const boden = (x, y) => abst(BUE, x, y) < 0 || abs(x - MX) < STEG ? 0 : -TIEF, z0 = (x, y) => { const d = abst(SCH, x, y); return d < 0 ? boden(x, y) : hoch(d, y); };

  // ======== Publikum ========
  const BL = 18, winkel = (x, y) => fr(Math.atan2((y - MY) / 1.2, x - MX) / TAU + 1) * BL, gang = (x, y) => { const w = winkel(x, y); return abs(w - Math.round(w)) / BL * TAU * hyp(x - MX, (y - MY) / 1.2); }; // 18 Blöcke, dazwischen Treppen
  const nacht = c => { const g = c.createRadialGradient(MX, MY - 6, 150, MX, MY - 6, 300); g.addColorStop(0, 'rgba(6,6,28,0)'); g.addColorStop(0.45, 'rgba(6,6,28,0.36)'); g.addColorStop(1, 'rgba(6,6,28,0.82)'); c.fillStyle = g; c.fillRect(-90, -70, 396, 520); }; // nach außen verschwinden die Ränge im Dunkeln
  let PL = null; const plaetze = () => { if (PL) return PL; PL = []; for (let r = 0; r < 22; r++) { const d = r < UNTEN ? 2.4 + REIHE * (r + 0.62) : RANG + REIHE * (r - UNTEN + 0.66), U = laenge(SCH, d), n = Math.round(U / 8); for (let i = 0; i < n; i++) { const [x, y, , ny] = punkt(SCH, (i + (r % 2) / 2 + (h1(i, r) - 0.5) * 0.2) / n * U, d), Y = y - hoch(d, y); if (x < -86 || x > 302 || Y < -66 || Y > 452 || h1(i, r + 40) < 0.04 || gang(x, Y) < 5) continue; PL.push({ x, y: Y, g: y, i: fl(h1(i, r + 9) * 35), t: fl(h1(i, r + 5) * 5), unten: ny > 0.35 }); } } PL.sort((a, b) => a.g - b.g); return PL; };
  const sitz = (c, k, p) => put(c, fan((p.g < MY ? trikots(k) : EIGEN)[p.t], p.i, p.unten), p.x, p.y);
  // La-Ola: das Publikum in 18 Blöcken, die der Reihe nach aufspringen (im Hintergrund stehen dieselben Leute, darum bleibt keine Lücke)
  const blockVon = p => fl(winkel(p.x, p.y)) % BL;
  const bloecke = (k, z) => Array.from({ length: BL }, (_, i) => fest('chp' + k + i, Math.min(z, 3), s => { const L = plaetze().filter(p => blockVon(p) === i), x0 = Math.min(...L.map(p => p.x)) - 7, y0 = Math.min(...L.map(p => p.y)) - 14, w = Math.max(...L.map(p => p.x)) + 7 - x0, h = Math.max(...L.map(p => p.y)) + 3 - y0, { cv, c } = canvas(w, h, s); c.translate(-x0, -y0); for (const p of L) sitz(c, k, p); c.globalCompositeOperation = 'source-atop'; nacht(c); return { cv, w, h, ox: -x0, oy: -y0 }; }));

  // ======== Bauten: Portal mit Pokal, Flammentürme, Säulen auf dem Feld ========
  const MARMOR = k => k === 'delion' ? ['#2a0c14', '#54202a', '#8a3c44', '#c47c78', '#f8d4c8'] : ['#10142e', '#28305c', '#4c5a92', '#8c9cd0', '#e0e8ff'];
  const portal = (k, z) => fest('chpo' + k, z, q => { const b = new Bau(92, 96, 46, 88, q, 0);
    for (const s of [-1, 1]) { b.kiste(s * 21, 2.4, 0, 8, 2.4, 6, 1); zylinder(b, s * 21, 4, 36, 0, 5.4, 4.8, 0, 0, 12); for (const y of [6, 20, 35]) reif(b, y, 5.4, 1, 1, 0, s * 21); b.kiste(s * 21, 38, 0, 7.6, 1.8, 6, 1); b.kugel(s * 21, 44, 0, 3.4, 1, 0.05); }
    b.kiste(0, 43, -1, 21, 3, 4.6, 0); b.kiste(0, 46.8, -1, 23, 1, 5.4, 1, 0.05); for (let i = 0; i <= 20; i++) { const a = i / 20 * PI; b.kugel(cos(a) * 15, 25 + sin(a) * 14, 2, 1.6, 1, 0.04); }
    zylinder(b, 0, 47, 50, 0, 8, 7, 0, 0, 10); zylinder(b, 0, 50, 53, 0, 5.4, 3, 1); zylinder(b, 0, 53, 58, 0, 1.8, 1.8, 1); zylinder(b, 0, 58, 64, 0, 3, 8, 1, 0.03, 18); zylinder(b, 0, 64, 74, 0, 8, 9.4, 1, 0.03, 18); reif(b, 74, 9.4, 1, 1, 0.12); for (const s of [-1, 1]) b.kette([[s * 8.8, 72, 0, 1.1], [s * 14, 71, 0, 1.1], [s * 14, 64, 0, 1.1], [s * 7, 60, 0, 1.1]], 1, 0.04, 0.4); // Pokal
    return b.bild([{ P: MARMOR(k), rau: 0.12 }, { P: GOLD }], 3); });
  const portalM = (c, k, z, t) => { const E = TH[k].E, x = MX, y = 55; mist(c, x, y + 2, 34, 9, '#05050f', 0.6); c.fillStyle = lin(c, 0, y - 38, 0, y, [0, mix(E[2], '#ffffff', 0.3)], [0.5, '#fff8e0'], [1, E[3]]); c.beginPath(); c.moveTo(x - 15, y); c.lineTo(x - 15, y - 21); c.arc(x, y - 21, 15, PI, TAU); c.lineTo(x + 15, y); c.fill(); put(c, portal(k, z), x, y); const p = 0.75 + 0.18 * sin(t * 1.8); glow(c, x, y - 16, 34, E[2], 0.5 * p, 30); glow(c, x, y - 60, 28, '#ffd676', 0.5 * p); };
  const TUERME = [[-24, 82], [240, 82], [-24, 372], [240, 372]], TH0 = 56;
  const turm = (k, z) => fest('chtu' + k, z, q => { const b = new Bau(44, 82, 22, 70, q, 0.2); b.kiste(0, 3, 0, 9.4, 3, 9.4, 0); b.kiste(0, 7, 0, 8, 1.2, 8, 1); zylinder(b, 0, 8, 44, 0, 6.4, 5.2, 0, 0, 12); for (const y of [10, 25, 27.4, 43]) reif(b, y, 6.2 - (y - 10) * 0.03, 1.1, 1, 0.03); zylinder(b, 0, 44, 47, 0, 5, 5, 1); zylinder(b, 0, 47, 54, 0, 5, 12, 1, 0, 20); reif(b, 54, 11.6, 1.2, 1, 0.1); for (let i = 0; i < 20; i++) b.kugel((h1(i, 3) - 0.5) * 15, 53.6, (h1(i, 4) - 0.5) * 15, 2.2, 2, (h1(i, 5) - 0.5) * 0.4); return b.bild([{ P: MARMOR(k), rau: 0.15 }, { P: GOLD }, { P: ['#c02c08', '#ff6a14', '#ffb030', '#ffe07a', '#fffbe0'], glut: true }], 7); });
  const blau = (c, x, y, h, t) => { const k = h / 18, i = fl(up(t) * 11) % 3; put(c, spr('chfl' + i, 20, 28, 10, 24, c => { const s = [-2, 2.4, 0.4][i]; for (const [w, l, a, b] of [[6, 21, '#1c4ae0', '#4ab4ff'], [4.2, 15, '#4ab4ff', '#a8ecff'], [2.5, 9, '#d4f8ff', '#ffffff']]) { c.fillStyle = lin(c, 0, 1, 0, -l, [0, b], [0.5, a], [1, 'rgba(40,90,255,0.3)']); c.beginPath(); c.moveTo(0, 1.4); c.bezierCurveTo(-w * 1.3, 1, -w * 1.2, -l * 0.45, s, -l); c.bezierCurveTo(w * 0.7, -l * 0.6, w * 1.5, 0, 0, 1.4); c.fill(); } }), x, y, (fl(up(t) * 7) % 2 ? 1 : -1) * k, k * (0.9 + 0.18 * sin(t * 17))); }; // Cynthias Feuer brennt blau
  const feuer = (c, k, x, y, h, t) => (k === 'cynthia' ? blau : flame)(c, x, y, h, t);
  const turmM = (c, k, z, x, y, t, i, J) => { const L = TH[k].L; mist(c, x + 10, y + 3, 26, 9, '#04040e', 0.6); put(c, turm(k, z), x, y); const q = y - TH0 * 0.83, m = 1 + J * 0.8; for (const [u, h, w] of [[-6, 21, 0.1], [6, 20, 0.5], [-1, 31, 0.8], [2, 24, 0.3]]) feuer(c, k, x + u, q + (h < 22 ? 0 : 1), h * m, t + w + i * 0.37); glow(c, x, q - 12, 48 * (1 + J * 0.3), L, 0.55 + 0.08 * sin(t * 11 + i * 2)); };
  const saeule = (k, z, v, st) => fest('chsa' + k + v + st, z, q => { const b = new Bau(40, 62, 20, 52, q, v % 2 ? 0.2 : -0.2), h = st ? 20 : 29; b.kiste(0, 1.6, 0, 7.6, 1.6, 7.6, 0); b.kiste(0, 4, 0, 6.2, 0.9, 6.2, 1); zylinder(b, 0, 4.6, h, 0, 4.4, 3.8, 0, 0, 10); for (const y of [6, 16, ...(st ? [] : [28])]) reif(b, y, 4.3, 0.9, 1, 0.04); if (!st) { zylinder(b, 0, 29, 34, 0, 3.6, 7.2, 1, 0, 18); reif(b, 34, 7, 0.9, 1, 0.1); } return b.bild([{ P: MARMOR(k), rau: 0.15 }, { P: GOLD }], v + 3); });
  OBJ2.cdeko = (g, c, o, x, y, t) => { const k = g.sim.arena.stadion, st = stufe(o), X = x + ruettel(o, t), h = st ? 16 : 28; put(c, saeule(k, sk(g), o.v, st), X, y); if (st) riss(c, X, y - 4, 13, 0.9); for (const [u, l] of st ? [[0, 11]] : [[-3, 12], [3, 13], [0, 18]]) feuer(c, k, X + u, y - h, l, t + u * 0.2 + o.v * 0.37); glow(c, X, y - h - 6, 24, TH[k].L, 0.5 + 0.08 * sin(t * 11 + o.v)); return 36; }; K.GANZ.add('cdeko');

  // ======== Boden der Bühne: Strahlenstern ========
  const LX = 124, LY = 138, LR = 48, RX = 44, RY = 36; // Linien: Außenlinie, Mittelkreis
  const linie = (x, y) => { let m = abs(abst([MY, LX, LY, LR], x, y)); const u = x - MX, v = y - MY, kn = hyp(u / 12, v / 9.8), q = hyp(u / RX, v / RY); if (kn > 1 && abst([MY, LX, LY, LR], x, y) < 0) m = Math.min(m, abs(v)); return Math.min(m, abs(q - 1) * (q > 0.01 ? hyp(u, v) / q : 9), abs(kn - 1) * (kn > 0.01 ? hyp(u, v) / kn : 9)); };
  const strahl = (x, y) => { const a = Math.atan2((y - MY) / 0.82, x - MX) / TAU * 32; return cl(0.5 + sin(a * PI) * hyp(x - MX, y - MY) * 0.09); }; // 0/1 im Wechsel, weiche Kante
  const zacken = (x, y) => { const u = x - MX, v = (y - MY) / 0.82, r = hyp(u, v), a = Math.atan2(v, u), z = (n, lang, kurz, w0) => { const w = abs(fr((a - w0) / TAU * n + 0.5) - 0.5) * 2 / n * PI, h = PI / n, A = kurz * sin(h), B = lang - kurz * cos(h); return (lang * A - r * (cos(w) * A + sin(w) * B)) / hyp(A, B); }; return Math.max(z(8, 84, 50, PI / 8), z(8, 112, 44, 0)); }; // Abstand in einen Stern mit 16 Zacken hinein

  const malen = k => (c, V, r, BS) => {
    const th = TH[k], klein = BS < 3, res = klein ? 1.8 : 0.55, zmax = 104, q = klein ? 1 : 0.5, STEIN = MARMOR(k), rang = [mix('#14162a', th.F[0], 0.35), mix('#2c3050', th.F[0], 0.35), mix('#4c5278', th.F[1], 0.3), mix('#8088ac', th.F[1], 0.2), '#d4d8ec'];
    const { cv: EM, c: ec } = canvas(80, 160, 4); for (const [z, y] of [[k, 40], ['ball', 120]]) put(ec, zeichen(z, 20, '#ffffff'), 40, y); const ED = ec.getImageData(0, 0, EM.width, EM.height).data; const emb = (x, y) => { const u = x - MX, v = (y - (y < MY ? MY - 84 : MY + 84)) / 0.82; return abs(u) > 24 || abs(v) > 24 ? 0 : ED[(fl((v + (y < MY ? 40 : 120)) * 4) * EM.width + fl((u + 40) * 4)) * 4 + 3] / 255; };
    karte(c, V, res, (x, y, o) => {
      let Y = y, s = 0, d = abst(SCH, x, y), z = 0; for (s = d > -zmax ? zmax : 0; s >= -TIEF; s -= q) { z = z0(x, y + s); if (z >= s - 0.01) break; } Y = y + s; d = abst(SCH, x, Y); const wand = z - s > 0.75; o.z = 0; o.h = 0;
      if (d >= 0) { // Ränge
        if (wand && d < 2.4) { o.w = 1; o.m = 3; o.v = 0.05; return; } if (d < 2.4) { o.m = 2; o.v = 0.12; return; }
        if (wand && d >= RANG && d < RANG + 2.4) { // goldene Bögen unter dem oberen Rang, dahinter Licht
          const u = (fr((x - MX) / 15 + 0.5) - 0.5) * 15, b = s - (WAND + 10), hB = BOGEN * rang2(Y); o.w = 1; o.m = 3; o.v = 0.02; if (b > hB - 4) { o.m = 2; o.v = b > hB - 1.4 ? 0.2 : 0; return; } const h2 = hB - 8, in1 = abs(u) < 4.6 && (b < h2 - 4.6 || hyp(u, b - h2 + 4.6) < 4.6), in2 = abs(u) < 5.8 && (b < h2 - 4.6 || hyp(u, b - h2 + 4.6) < 5.8); if (h2 > 5) { if (in1) { o.m = 5; o.v = 0.1 - abs(u) * 0.05 + b * 0.004; } else if (in2) { o.m = 2; o.v = 0.08; } } return; }
        if (wand) { o.w = 1; o.m = 3; o.v = -0.2; return; } if (d >= RANG && d < RANG + 2.4) { o.m = 2; o.v = 0.1; return; }
        const f = (d < RANG ? d - 2.4 : d - RANG) % REIHE; const tr = gang(x, y) < 3; o.m = 3; o.v = (tr ? 0.1 : -0.12) - cl(1 - f / 2.4) * 0.1 + (f > REIHE - 1.2 ? 0.14 : 0); return; }
      const e = abst(BUE, x, Y), steg = e >= 0 && abs(x - MX) < STEG;
      if (wand) { o.w = 1; o.m = 2; o.v = 0.04 + s * 0.02 + (fr(x / 7) < 0.14 ? -0.2 : 0); if (s < -6.5) o.v += 0.1; return; } // Goldrand der Bühne von vorn
      if (e >= 0 && !steg) { const w = rausch(x / 11, Y / 9), n = rausch(x / 7 + w * 3, Y / 6 + w * 2.4), u = Math.min(e, -d); o.m = 1; o.v = 0; o.m = 5; o.v = -0.42 + cl(u / 5) * 0.34 + cl(1 - abs(n - 0.5) / 0.09) * 0.3; return; }
      if (steg) { const a = abs(x - MX); o.m = a > STEG - 3 ? 2 : 4; o.h = a > STEG - 3 ? 1 : 0; o.v = a > STEG - 3 ? 0.08 : (rausch(x, y) - 0.5) * 0.06; return; }
      if (e > -5.4) { const w = -e; o.m = 2; o.h = w < 1.6 || w > 4 ? 1.1 : 0.2; o.v = w > 1.6 && w < 4 ? -0.16 : 0.1; return; }
      // Fläche: Strahlen in zwei Tönen, darüber der Stern, goldene Linien und Zeichen
      const n = rausch(x / 1.3, y / 1.1) - 0.5, g = rausch(x / 34, y / 24) - 0.5, st = zacken(x, y), inS = cl(st / 1.2 + 0.5), p = strahl(x, y), l = linie(x, y), a = cl((1.5 - l) / 0.6), em = emb(x, y), rd = hyp((x - MX) / 150, (y - MY) / 165);
      o.m = 0; o.m2 = 1; o.f = p; o.v = -0.06 + n * 0.05 + g * 0.12 + (1 - rd) * 0.2 + inS * 0.07; const kant = em > 0.02 || abst([MY, LX, LY, LR], x, y) > -3 ? 0 : cl((1.1 - abs(st)) / 0.6) * 0.8, gold = Math.max(a, em, kant); if (gold > 0.02) { o.m2 = 2; o.f = gold; o.v = o.v * (1 - gold) + gold * (0.0 + (1 - rd) * 0.05 + n * 0.1); o.h = gold * 0.5; } o.v -= cl(1 + (e + 5.4) / 9) * 0.1;
    }, [th.P, th.Q, th.R, rang, ['#3c0818', '#741428', '#b02840', '#e06070', '#ffc4c4'], th.E], { amb: [0.96, 0.95, 1.07], key: 1.02, lang: 20, sch: 0.3 });
    // Bande: Schilder in den Farben des Champions
    { const R = SCH[3], U = 2 * (SCH[1] - R) + PI * R, n = 13; for (let i = 0; i < n; i++) { const a = -R * PI / 2 + (i + 0.04) / n * U, m = 14, hell = i % 2; for (let j = 0; j < m; j++) { const p = punkt(SCH, a + j / m * U / n * 0.93, 0), z = punkt(SCH, a + (j + 1) / m * U / n * 0.93, 0); if (abs(z[0] - p[0]) < 0.25) continue; poly(c, [p[0], p[1] - WAND + 1.6, z[0] + 0.15, z[1] - WAND + 1.6, z[0] + 0.15, z[1] - 1, p[0], p[1] - 1], mix(hell ? th.F[1] : th.F[0], '#0c1024', abs(p[2]) * 0.5)); } const p = punkt(SCH, a + U / n * 0.47, 0); if (abs(p[2]) < 0.75) put(c, zeichen(k, 4.2, th.F[2]), p[0], p[1] - WAND / 2, Math.max(0.3, -p[3]), 1); } }
    for (const p of plaetze()) sitz(c, k, p); nacht(c);
    glow(c, MX, MY - 6, 170, th.N, 0.2, 185); { const n = klein ? 24 : 60, U = laenge(BUE, 5.5); for (let i = 0; i < n; i++) { const [x, y] = punkt(BUE, i / n * U, 5); glow(c, x, y + 4, 17, th.L, 0.17); } }
    if (klein) { portalM(c, k, BS, 1); for (const [i, [x, y]] of TUERME.entries()) turmM(c, k, BS, x, y, 1, i, 0); for (const f of FAHNEN(k)) fahne(c, ...f, 1, 1.25); for (const o of ARENAS['stadion-' + k].obst) { dekoS(c, k, o.x, o.y); put(c, saeule(k, BS, o.v, 0), o.x, o.y); } }
    
  };

  // ======== Bewegtes ========
  const FAHNEN = k => [[k, 146], [k, 196], ['ball', 262], ['ball', 312]].flatMap(([f, y]) => [[f, -40, y, 40], [f, 256, y, 40]]).concat([[k, 34, 42, 40], [k, 158, 42, 40]]);
  // Scheinwerferkegel als Bild: oben schmal, unten breit und weich
  const kegel = col => spr('chke' + col, 90, 260, 45, 0, c => { for (let i = 0; i < 10; i++) { const w = 1 - i / 10; c.fillStyle = lin(c, 0, 0, 0, 256, [0, col + '30'], [0.6, col + '12'], [1, col + '00']); c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(1.5, 0); c.lineTo(42 * w, 256); c.lineTo(-42 * w, 256); c.fill(); } });
  const LAMPEN = [[-52, -24, -0.5, 0], [30, -46, -0.18, 1], [186, -46, 0.18, 2], [268, -24, 0.5, 3]];
  const kegelM = (c, k, t, a) => { const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; for (const [x, y, w, i] of LAMPEN) al(c, a, () => put(c, kegel(i % 2 ? TH[k].N : '#fff0c0'), x, y, 1.25, 1.35, w + sin(t * 0.42 + i * 1.6) * 0.22)); c.globalCompositeOperation = o; };
  // Feuerwerk: zu Beginn und nach jedem K.o., über den vier Ecken und dem oberen Rang
  const RAK = [[-46, 66], [262, 66], [52, 0], [164, 0], [-48, 300], [264, 300]];
  const feuerwerk = (g, c, k, t) => { const S = g.sim, F = g.chF = g.chF || { n: 0, L: [] }, n = S.ko ? S.ko.length : 0; if (g.opts.idle) return; if (!F.an && t >= 0) { F.an = 1; if (t < 2) for (let i = 0; i < 6; i++) F.L.push({ i, t0: t + 0.3 + i * 0.35 }); } if (n > F.n) for (let j = 0; j < 3; j++) F.L.push({ i: (n * 2 + j * 5) % 6, t0: t + j * 0.22 }); F.n = n; F.L = F.L.filter(f => t - f.t0 < 1.7);
    const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const f of F.L) { const d = t - f.t0; if (d < 0) continue; const [x, y] = RAK[f.i], C = [TH[k].L, '#ffd676', '#ffffff'][abs(fl(f.t0 * 7)) % 3]; if (d < 0.4) { const q = d / 0.4, Y = y + 60 * (1 - q); c.strokeStyle = '#ffe8a8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, Y + 12); c.lineTo(x, Y); c.stroke(); continue; } const q = (d - 0.4) / 1.3, R = 50 * (1 - (1 - q) ** 3), a = cl((1 - q) * 1.8), m = g.lite ? 14 : 30; glow(c, x, y, 62, C, a * (0.35 + 0.65 * (1 - q))); c.globalAlpha = a; for (let i = 0; i < m; i++) { const w = i / m * TAU + f.i, r = R * [1, 0.62, 0.84][i % 3], b = 0.55 + q * 0.3, X = x + cos(w) * r, Y = y + sin(w) * r * 0.9 + q * q * 14; c.strokeStyle = i % 3 ? C : '#ffffff'; c.lineWidth = 2.4 * (1 - q * 0.5); c.beginPath(); c.moveTo(x + (X - x) * b, y + (Y - y) * b); c.lineTo(X, Y); c.stroke(); glow(c, X, Y, 6, C, 0.9); } c.globalAlpha = 1; }
    c.globalCompositeOperation = o; };

  for (const k in CHAMPION) {
    const ID = 'stadion-' + k, th = TH[k]; arena(ID, malen(k)); K.LI[ID] = TUERME.map(([x, y]) => [x, y - 56, 70, th.L, 0.16, 1]);
    K.WARM[ID] = z => [() => portal(k, z), () => turm(k, z), ...ARENAS[ID].obst.flatMap(o => [0, 1].map(st => () => saeule(k, z, o.v, st))), () => bloecke(k, z)];
    K.SPLITTER[ID] = i => spr('chsp' + k + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8, f = th.S[i % 2]; poly(c, [-s, s * 0.6, -s * 0.3, -s, s, -s * 0.2, s * 0.5, s * 0.8], mix(f, '#0a0a1c', 0.35)); poly(c, [-s, s * 0.6, -s * 0.3, -s, s * 0.3, -s * 0.1, 0, s * 0.7], mix(f, '#ffffff', 0.25)); });
    K.FX[ID] = (g, ev) => { if (ev.v !== 'break' || ev.kind !== 'cdeko') return false; K.truemmer(g, ev.x, ev.y, 15, 1.1); W.fx(g, 'staub', ev.x, ev.y + 1, 12, 0, [th.S[0], mix(th.S[0], '#ffffff', 0.4), th.S[1]]); return true; };
    K.AMB[ID] = (g, c, t) => { neu(); const S = g.sim, J = jubel(g), z = sk(g);
      if (!g.lite) bloecke(k, z).forEach((b, i) => { const w = fr(t * 0.16 - i / BL), welle = w < 0.2 ? sin(w / 0.2 * PI) : 0, p = Math.max(welle * 4.4, abs(sin(t * (2.6 + J * 3) + i * 2.1)) * (0.6 + J * 3)); if (p > 0.15) put(c, b, 0, -p); });
      { const P = plaetze(), n = g.lite ? 5 : 14; for (let i = 0; i < n; i++) { const q = t * 1.7 + i * 0.37, d = fr(q), p = P[fl(h1(i, fl(q)) * P.length)]; if (d < 0.22) { const a = 1 - d / 0.22; glow(c, p.x, p.y - 7, 9, '#ffffff', a); oval(c, p.x, p.y - 7, 1.1, 1.1, '#ffffff'); } } } // Blitzlichter
      { const U = laenge(BUE, 5.5), n = g.lite ? 10 : 22; for (let i = 0; i < n; i++) { const [x, y] = punkt(BUE, i / n * U + t * (i % 2 ? 26 : 17), 5.5); glow(c, x, y + 4 - (y > MY + 100 ? 0 : 3), 13, i % 2 ? th.L : th.E[3], 0.5 + 0.2 * sin(t * 3 + i), 9); } } // Licht fließt im Graben
      put(c, tafel(k), MX, -24, 1.1, 1.1); portalM(c, k, z, t); for (const f of FAHNEN(k)) if (f[2] < 100) fahne(c, ...f, t, 1.25);
      for (const [i, [x, y]] of TUERME.entries()) { if (i === 2) for (const f of FAHNEN(k)) if (f[2] > 100) fahne(c, ...f, t, 1.25); turmM(c, k, z, x, y, t, i, J); }
      glow(c, MX, MY, 60, th.L, 0.1 + 0.05 * sin(t * 1.3), 50); kegelM(c, k, t, 0.6);
      for (const o of S.rocks) if (o.hp > 0 && o.kind === 'cdeko') dekoS(c, k, o.x, o.y); };
    K.LICHT[ID] = (g, c, t) => { for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; glow(c, MX + s * sin(t * 0.3) * 72, MY + s * cos(t * 0.23) * 96, 60, th.N, 0.13, 44); } };
    K.OBER[ID] = (g, c, t, V) => { W.malen(g, c, t); K.brkMalen(g, c, t); teil(g, c, k, t, V); feuerwerk(g, c, k, t); };
  }
})(typeof self !== 'undefined' ? self : this);
