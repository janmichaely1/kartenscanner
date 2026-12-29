// Champion-Stadion (Wunsch von Jan): größer und epischer als die Stadien der Top 4 (arena-stadion.js), nur für den Kampf gegen den Champion.
// Das Spielfeld ist eine Bühne aus gewachsenem Stein mit einem gemeißelten Ring in der Mitte, darum fließt Licht in einem Graben. Zwei steinerne Ränge, Portal mit Pokal, vier Türme ohne Flammen (Jan fand Feuer auf Säulen komisch), Scheinwerfer, La-Ola, Feuerwerk.
// Cynthia: Sternentempel, Publikum als Lichtermeer, Licht fällt die Treppen hinab. Delion: Vulkanstein, Glut in den Fugen, lange Banner über den Rängen. Je Champion eigene Farben. Regeln in arenas.js (CHAMPION).
(function (root) {
  const AR = root.Arenas, { ARENAS, CHAMPION } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, mix, cl, lin, oval, glow, mist, spr, put, al, flame, canvas, OBJ2 } = K;
  const { arena, poly, cells } = root.ArenaHD2, { line } = K.DORF, W = K.WFX, { Bau, brocken, neu } = K.BAU, { stufe, ruettel, sk } = K.HAIN, { karte, rausch, fest, riss, zylinder, reif } = K.BIOM;
  const { TH, ZEI, zeichen, fan, fahne, tafel, jubel, teil, TEIL, dekoS, EIGEN, trikots } = K.STAD;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, PI = Math.PI, hyp = Math.hypot, fr = v => v - fl(v), sanft = v => { v = cl(v); return v * v * (3 - 2 * v); };
  const MX = 108, MY = 212; // Mitte des Spielfelds
  const BUE = [MY, 134, 149, 58], SCH = [219, 145, 167, 68]; // Bühne und Schüssel: Mitte y, halbe Breite, halbe Höhe, Eckrundung. Dazwischen liegt der Graben
  const WAND = 13, REIHE = 9, UNTEN = 3, RANG = 2.4 + REIHE * UNTEN, BOGEN = 27, TIEF = 9; // Bande, Sitzreihen des unteren Rangs, Höhe der Bögen, Tiefe des Grabens
  const GOLD = ['#4a2c0a', '#94621a', '#d8a036', '#ffd676', '#fff8d0'];

  // ======== Farben je Champion (Aufbau wie TH in arena-stadion.js, dazu E = Licht im Graben) ========
  TH.cynthia = { P: ['#10162e', '#28345a', '#4a5c88', '#8496bc', '#dce8fc'], Q: ['#14122e', '#2e2c56', '#545284', '#8c8ab8', '#dcdaf6'], R: GOLD, F: ['#14102c', '#2c2458', '#ffd676'], S: ['#26367a', '#ffd676'], N: '#a4c4ff', E: ['#06164a', '#1440a8', '#2c8cf0', '#8ae0ff', '#ffffff'], L: '#4ab4ff' };
  TH.delion = { P: ['#1a0c10', '#3a1c20', '#6a3432', '#a8604e', '#f0c098'], Q: ['#120a10', '#2a161e', '#4c282e', '#80463e', '#d8a080'], R: GOLD, F: ['#5c0a1c', '#b81c34', '#ffd676'], S: ['#861e34', '#ffd676'], N: '#ffd0a0', E: ['#5a0c04', '#c03408', '#ff8018', '#ffd050', '#fffce0'], L: '#ff8a2a' };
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
  const nacht = c => { const g = c.createRadialGradient(MX, MY - 6, 150, MX, MY - 6, 300); g.addColorStop(0, 'rgba(6,6,28,0)'); g.addColorStop(0.45, 'rgba(6,6,28,0.42)'); g.addColorStop(1, 'rgba(6,6,28,0.82)'); c.fillStyle = g; c.fillRect(-90, -70, 396, 520); }; // nach außen verschwinden die Ränge im Dunkeln
  let PL = null; const plaetze = () => { if (PL) return PL; PL = []; for (let r = 0; r < 22; r++) { const d = r < UNTEN ? 2.4 + REIHE * (r + 0.62) : RANG + REIHE * (r - UNTEN + 0.66), U = laenge(SCH, d), n = Math.round(U / 8); for (let i = 0; i < n; i++) { const [x, y, , ny] = punkt(SCH, (i + (r % 2) / 2 + (h1(i, r) - 0.5) * 0.2) / n * U, d), Y = y - hoch(d, y); if (x < -86 || x > 302 || Y < -66 || Y > 452 || h1(i, r + 40) < 0.1 || gang(x, Y) < 5) continue; PL.push({ x, y: Y, g: y, i: fl(h1(i, r + 9) * 35), t: fl(h1(i, r + 5) * 5), unten: ny > 0.35 }); } } PL.sort((a, b) => a.g - b.g); return PL; };
  const DICHT = { cynthia: 0.66, delion: 0.9 }; // Cynthia: lockerer besetzt, man sieht die Steinstufen
  const leute = k => plaetze().filter(p => h1(fl(p.x * 3), fl(p.y * 5)) < DICHT[k]);
  const sitz = (c, k, p) => put(c, fan((p.g < MY ? trikots(k) : EIGEN)[p.t], p.i, p.unten), p.x, p.y);
  const STAB = { cynthia: ['#ffd676', '#c48cff', '#8ae0ff'], delion: ['#ffd676', '#ff9a4a', '#ffd676'], ball: ['#6ab8ff', '#d8ecff', '#6ab8ff'] };
  const staebe = (c, k, L) => { for (const p of L) { if (p.i % 5 > (k === 'cynthia' && p.g < MY ? 2 : 0)) continue; const f = STAB[p.g < MY ? k : 'ball'][p.t % 3], u = p.i % 2 ? 1 : -1, x = p.x + u * 4.6, y = p.y - 9; line(c, f, 1.5, x - u * 0.5, y + 3, x + u * 0.9, y - 1.4); line(c, '#ffffff', 0.6, x - u * 0.3, y + 2.4, x + u * 0.7, y - 0.8); glow(c, x, y, 6, f, 0.62); } }; // Leuchtstäbe
  // La-Ola: das Publikum in 18 Blöcken, die der Reihe nach aufspringen (im Hintergrund stehen dieselben Leute, darum bleibt keine Lücke)
  const blockVon = p => fl(winkel(p.x, p.y)) % BL;
  const bloecke = (k, z) => Array.from({ length: BL }, (_, i) => fest('chp' + k + i, Math.min(z, 3), s => { const L = leute(k).filter(p => blockVon(p) === i), x0 = Math.min(...L.map(p => p.x)) - 7, y0 = Math.min(...L.map(p => p.y)) - 14, w = Math.max(...L.map(p => p.x)) + 7 - x0, h = Math.max(...L.map(p => p.y)) + 3 - y0, { cv, c } = canvas(w, h, s); c.translate(-x0, -y0); for (const p of L) sitz(c, k, p); c.globalCompositeOperation = 'source-atop'; nacht(c); c.globalCompositeOperation = 'source-over'; staebe(c, k, L); return { cv, w, h, ox: -x0, oy: -y0 }; }));

  // Treppe Nummer i im Abstand d: Bildpunkt. Delion hängt dort lange Banner über den unteren Rang
  const gangPunkt = (i, d) => { const U = laenge(SCH, d); let b = null, m = 9; for (let j = 0; j < 700; j++) { const [x, y] = punkt(SCH, j / 700 * U, d), Y = y - hoch(d, y), w = winkel(x, Y), e = Math.min(abs(w - i), abs(w - i + BL), abs(w - i - BL)); if (e < m) { m = e; b = [x, Y]; } } return b; };
  const banner = (c, k) => { const F = TH[k].F; for (let i = 0; i < BL; i++) { const a = gangPunkt(i, 1), b = gangPunkt(i, RANG - 1); if (a[1] > 100) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy), nx = -dy / l * 6.4, ny = dx / l * 6.4, e = 0.24; const P = q => [a[0] + dx * q, a[1] + dy * q + (q < e ? 0 : 0)], [x0, y0] = P(-0.12), [x1, y1] = P(1), [xs, ys] = P(-0.3); poly(c, [x0 + nx + 2, y0 + ny + 2.5, xs + 2, ys + 2.5, x0 - nx + 2, y0 - ny + 2.5, x1 - nx + 2, y1 - ny + 2.5, x1 + nx + 2, y1 + ny + 2.5], 'rgba(8,2,12,0.5)'); poly(c, [x0 + nx, y0 + ny, xs, ys, x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny], F[2]); const g = c.createLinearGradient(x0 + nx, y0 + ny, x0 - nx, y0 - ny); g.addColorStop(0, F[1]); g.addColorStop(0.3, mix(F[1], '#ffffff', 0.18)); g.addColorStop(0.55, F[1]); g.addColorStop(1, F[0]); const k2 = 0.78, [xt, yt] = P(-0.24); poly(c, [x0 + nx * k2, y0 + ny * k2, xt, yt, x0 - nx * k2, y0 - ny * k2, x1 - nx * k2, y1 - ny * k2, x1 + nx * k2, y1 + ny * k2], g); for (const q of [0.24, 0.72]) { const [x, y] = P(q); put(c, zeichen(k, 4, F[2]), x, y); } } };

  // ======== Bauten: Portal mit Pokal, Flammentürme, Säulen auf dem Feld ========
  const MARMOR = k => k === 'delion' ? ['#2a0c14', '#54202a', '#8a3c44', '#c47c78', '#f8d4c8'] : ['#10142e', '#28305c', '#4c5a92', '#8c9cd0', '#e0e8ff'];
  const portal = (k, z) => fest('chpo' + k, z, q => { const b = new Bau(92, 96, 46, 88, q, 0);
    for (const s of [-1, 1]) { b.kiste(s * 21, 2.4, 0, 8, 2.4, 6, 1); zylinder(b, s * 21, 4, 36, 0, 5.4, 4.8, 0, 0, 12); for (const y of [6, 20, 35]) reif(b, y, 5.4, 1, 1, 0, s * 21); b.kiste(s * 21, 38, 0, 7.6, 1.8, 6, 1); b.kugel(s * 21, 44, 0, 3.4, 1, 0.05); }
    b.kiste(0, 43, -1, 21, 3, 4.6, 0); b.kiste(0, 46.8, -1, 23, 1, 5.4, 1, 0.05); for (let i = 0; i <= 20; i++) { const a = i / 20 * PI; b.kugel(cos(a) * 15, 25 + sin(a) * 14, 2, 1.6, 1, 0.04); }
    zylinder(b, 0, 47, 50, 0, 8, 7, 0, 0, 10); zylinder(b, 0, 50, 53, 0, 5.4, 3, 1); zylinder(b, 0, 53, 58, 0, 1.8, 1.8, 1); zylinder(b, 0, 58, 64, 0, 3, 8, 1, 0.03, 18); zylinder(b, 0, 64, 74, 0, 8, 9.4, 1, 0.03, 18); reif(b, 74, 9.4, 1, 1, 0.12); for (const s of [-1, 1]) b.kette([[s * 8.8, 72, 0, 1.1], [s * 14, 71, 0, 1.1], [s * 14, 64, 0, 1.1], [s * 7, 60, 0, 1.1]], 1, 0.04, 0.4); // Pokal
    return b.bild([{ P: MARMOR(k), rau: 0.12 }, { P: GOLD }], 3); });
  const portalM = (c, k, z, t) => { const E = TH[k].E, x = MX, y = 55; mist(c, x, y + 2, 34, 9, '#05050f', 0.6); c.fillStyle = lin(c, 0, y - 38, 0, y, [0, mix(E[2], '#ffffff', 0.3)], [0.5, '#fff8e0'], [1, E[3]]); c.beginPath(); c.moveTo(x - 15, y); c.lineTo(x - 15, y - 21); c.arc(x, y - 21, 15, PI, TAU); c.lineTo(x + 15, y); c.fill(); put(c, portal(k, z), x, y); const p = 0.75 + 0.18 * sin(t * 1.8); glow(c, x, y - 16, 34, E[2], 0.5 * p, 30); glow(c, x, y - 60, 28, '#ffd676', 0.5 * p); };
  // Türme: Steinpfeiler, darüber schwebt bei Cynthia ein Sternkristall, bei Delion eine goldene Krone. Nach einem K.o. schießt daraus Licht in den Himmel
  const TUERME = [[-24, 82], [240, 82], [-24, 372], [240, 372]], KANTIG = k => k === 'delion' ? 6 : 8;
  const FELS = k => ({ P: TH[k].P, rau: 0.55 }), GLUT = k => ({ P: TH[k].E, glut: true });
  const turm = (k, z) => fest('chtu' + k, z, q => { const b = new Bau(56, 84, 28, 72, q, 0.2), n = KANTIG(k); b.klotz(0, 5, 0, brocken(k.length + 4, 13, { h: 0.5 }), 17, 0); b.klotz(-8, 3, 7, brocken(21, 6, { h: 0.6 }), 8, 0, -0.05); b.klotz(9, 3, 6, brocken(33, 5, { h: 0.6 }), 7, 0, -0.03); for (let i = 0; i < 5; i++) zylinder(b, (h1(i, 7) - 0.5) * 0.9, 8 + i * 8, 15.5 + i * 8, 0, 8 - i * 0.45, 7.7 - i * 0.45, 0, (h1(i, 5) - 0.5) * 0.12, n); for (let i = 1; i < 5; i++) zylinder(b, 0, 7.4 + i * 8, 8.2 + i * 8, 0, 6.6 - i * 0.4, 6.6 - i * 0.4, 2, 0, n); zylinder(b, 0, 48, 52, 0, 6.4, 10.5, 0, 0.03, n); zylinder(b, 0, 52, 54.4, 0, 10.8, 10.8, 1, 0, n); return b.bild([FELS(k), { P: GOLD }, GLUT(k)], 7); });
  const kopf = (k, z) => fest('chko' + k, z, q => { const b = new Bau(40, 44, 20, 26, q, 0.25);
    if (k === 'cynthia') { const kr = (x, y, r, h, f) => { const E = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; E.push([cos(a), r / h, sin(a), r * 0.95], [cos(a), -r / h, sin(a), r * 0.95]); } b.klotz(x, y, 0, E, h * 1.15, 0, f); }; kr(0, 0, 6.4, 17, 0); for (const s of [-1, 1]) { kr(s * 11, -1, 2.6, 7, 0.06); } }
    else { zylinder(b, 0, -7, 0, 0, 9.6, 10.6, 0, 0, 20); reif(b, -7, 10, 1.6, 0, 0.08); reif(b, 0, 10.6, 1.3, 0, 0.12); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = cos(a) * 9.8, z = sin(a) * 9.8, h = i % 2 ? 9 : 15; zylinder(b, x, 0, h, z, 4.3, 0.5, 0, 0, 10); b.kugel(x, h + 0.6, z, 1.5, 0, 0.14); b.kugel(cos(a + 0.2) * 10.6, -3.5, sin(a + 0.2) * 10.6, 1.9, 1); } }
    return b.bild(k === 'cynthia' ? [{ P: ['#1440a8', '#3c84ec', '#84ccff', '#d8f4ff', '#ffffff'] }] : [{ P: GOLD }, { P: ['#8a0c24', '#e0203c', '#ff5c5c', '#ffc0b0', '#ffffff'] }], 3); });
  const turmM = (c, k, z, x, y, t, i, J) => { const L = TH[k].L, h = (k === 'delion' ? 63 : 61) + 2.2 * sin(t * 1.5 + i * 1.7), q = y - h; mist(c, x + 10, y + 3, 28, 10, '#04040e', 0.65); put(c, turm(k, z), x, y); if (J > 0) { glow(c, x, q - 40, 15, L, J, 110); glow(c, x, q - 40, 6, '#ffffff', J, 100); } glow(c, x, y - 44, 15, L, 0.7, 6); glow(c, x, q, 30 * (1 + J * 0.7), L, 0.5 + 0.12 * sin(t * 2 + i * 2)); put(c, kopf(k, z), x, q); glow(c, x, q, 13, '#ffffff', 0.16 + J * 0.5); };
  // Vier Steine auf dem Feld: Cynthia Sternensteine (Menhire mit leuchtendem Zeichen), Delion Basaltsäulen mit Glut in den Fugen
  const stein = (k, z, v, st) => fest('chst' + k + v + st, z, q => { const b = new Bau(48, 62, 24, 50, q, v % 2 ? 0.22 : -0.22);
    if (k === 'cynthia') { const h = st ? 11 : 17; b.klotz(0, h - 1, 0, [[1, 0.1, 0.12, 7.6], [-1, 0.13, 0.08, 7.4], [0.1, 0.12, 1, 5], [0, 0.1, -1, 4.6], [0.7, 0.2, 0.7, 8], [-0.7, 0.15, 0.7, 7.8], [0, -1, 0, h], [st ? 0.7 : 0.35, 1, 0.1, h * (st ? 0.62 : 0.92)], [-0.5, 1, 0.1, h * 0.98]], h * 1.25, 0); }
    else for (const [x, u, r, h, f] of [[0, -2, 5, 32, 0], [-7.4, 0, 4.4, 23, 0.04], [7, 1, 4.4, 26, -0.03], [-3, 5.6, 4.4, 15, 0.03], [4.6, 7, 3.8, 10, 0]]) { const H = st ? h * 0.55 : h; zylinder(b, x, 0, H, u, r, r * 0.96, 0, f + (h1(h, v) - 0.5) * 0.06, 6); zylinder(b, x, H * 0.55, H * 0.55 + 0.9, u, r * 1.02, r * 1.02, 1, 0, 6); }
    for (const [x, u, r] of [[-9, 5, 3.4], [9.4, 6, 3], [2, 8.6, 2.4]]) b.klotz(x, 1.2, u, brocken(v * 5 + fl(x + 20), r, { h: 0.6 }), r * 1.4, 0, -0.04); return b.bild([FELS(k), GLUT(k)], v + 3); });
  OBJ2.cdeko = (g, c, o, x, y, t) => { const k = g.sim.arena.stadion, st = stufe(o), X = x + ruettel(o, t), p = 0.5 + 0.16 * sin(t * 2.2 + o.v); glow(c, X, y - 2, 24, TH[k].L, p * 0.8, 12); put(c, stein(k, sk(g), o.v, st), X, y); if (k === 'cynthia') { const q = y - (st ? 10 : 15); glow(c, X, q, 13, TH[k].L, p); al(c, 0.65 + p * 0.5, () => put(c, zeichen(k, 5, '#d8f6ff'), X, q)); } else glow(c, X, y - (st ? 8 : 14), 17, TH[k].L, p * 0.6); if (st) riss(c, X, y - 4, 13, 0.9); return 36; }; K.GANZ.add('cdeko');
  // Felsen am Rand der Bühne
  const FELSEN = [[-20, 116, 9], [-26, 140, 6], [238, 122, 9], [243, 146, 6], [-26, 232, 7], [242, 236, 8], [36, 63, 8], [58, 60, 5], [166, 60, 6], [186, 64, 8], [-22, 300, 8], [239, 296, 7], [20, 358, 7], [66, 366, 6], [156, 366, 7], [200, 357, 6]];
  const fels = (k, z, i) => fest('chfe' + k + i, z, q => { const b = new Bau(48, 44, 24, 32, q, i), r = FELSEN[i][2]; b.klotz(0, r * 0.7, 0, brocken(i * 3 + 5, r, { h: 0.9 }), r * 1.4, 0); b.klotz(r * 0.9, r * 0.35, r * 0.4, brocken(i * 3 + 6, r * 0.55, { h: 0.7 }), r * 0.8, 0, -0.04); return b.bild([FELS(k)], i + 2); });

  // ======== Boden der Bühne: große Steine, in der Mitte ein gemeißelter Ring mit Stern ========
  const LX = 124, LY = 138, LR = 48, RX = 44, RY = 36; // Linien: Außenlinie, Mittelkreis
  const linie = (x, y) => { let m = abs(abst([MY, LX, LY, LR], x, y)); const u = x - MX, v = y - MY, kn = hyp(u / 12, v / 9.8), q = hyp(u / RX, v / RY); if (kn > 1 && abst([MY, LX, LY, LR], x, y) < 0) m = Math.min(m, abs(v)); return Math.min(m, abs(q - 1) * (q > 0.01 ? hyp(u, v) / q : 9), abs(kn - 1) * (kn > 0.01 ? hyp(u, v) / kn : 9)); };
  const zelle = cells(77), RG = [10, 14, 46, 50, 60, 64, 88]; // Ringe der Mitte: Nabe, Rinne, Sternfeld, Rinne, Runenring, Rinne, Quaderring
  const runen = (a, q) => { const n = 28, u = fr(a * n) - 0.5, i = fl(a * n), v = q - 0.5, A = abs(u) * 13, B = v * 9; if (A > 4.4) return 0; const w = [abs(A - 2) < 0.6 && abs(B) < 3, abs(B - (h1(i, 3) - 0.5) * 4) < 0.6 && A < 2.6, h1(i, 4) > 0.5 && hyp(u * 13, B) < 1.3, h1(i, 5) > 0.5 && abs(u * 13 - B) < 0.6 && abs(B) < 3]; return w.some(Boolean) ? 1 : 0; };
  const zacken = (x, y) => { const u = x - MX, v = (y - MY) / 0.82, r = hyp(u, v), a = Math.atan2(v, u), z = (n, lang, kurz, w0) => { const w = abs(fr((a - w0) / TAU * n + 0.5) - 0.5) * 2 / n * PI, h = PI / n, A = kurz * sin(h), B = lang - kurz * cos(h); return (lang * A - r * (cos(w) * A + sin(w) * B)) / hyp(A, B); }; return Math.max(z(8, 34, 20, PI / 8), z(8, 45, 17, 0)); }; // Abstand in einen Stern mit 16 Zacken hinein

  const malen = k => (c, V, r, BS) => {
    const th = TH[k], klein = BS < 3, res = klein ? 1.8 : 0.55, zmax = 104, q = klein ? 1 : 0.5, STEIN = MARMOR(k), rang = k === 'delion' ? ['#1c0e14', '#44262a', '#7a4c42', '#b48468', '#f0d0a4'] : ['#0e1228', '#262e52', '#4c5a86', '#8a9ac2', '#dce6fc'];
    const { cv: EM, c: ec } = canvas(80, 160, 4); for (const [z, y] of [[k, 40], ['ball', 120]]) put(ec, zeichen(z, 20, '#ffffff'), 40, y); const ED = ec.getImageData(0, 0, EM.width, EM.height).data; const emb = (x, y) => { const u = x - MX, v = (y - (y < MY ? MY - 102 : MY + 102)) / 0.82; return abs(u) > 24 || abs(v) > 24 ? 0 : ED[(fl((v + (y < MY ? 40 : 120)) * 4) * EM.width + fl((u + 40) * 4)) * 4 + 3] / 255; };
    karte(c, V, res, (x, y, o) => {
      let Y = y, s = 0, d = abst(SCH, x, y), z = 0; for (s = d > -zmax ? zmax : 0; s >= -TIEF; s -= q) { z = z0(x, y + s); if (z >= s - 0.01) break; } Y = y + s; d = abst(SCH, x, Y); const wand = z - s > 0.75; o.z = 0; o.h = 0;
      if (d >= 0) { // Ränge
        if (wand && d < 2.4) { o.w = 1; o.m = 3; o.v = 0.05; return; } if (d < 2.4) { o.m = 2; o.v = 0.12; return; }
        if (wand && d >= RANG && d < RANG + 2.4) { // goldene Bögen unter dem oberen Rang, dahinter Licht
          const u = (fr((x - MX) / 15 + 0.5) - 0.5) * 15, b = s - (WAND + 10), hB = BOGEN * rang2(Y); o.w = 1; o.m = 3; o.v = 0.02; if (b > hB - 4) { o.m = 2; o.v = b > hB - 1.4 ? 0.2 : 0; return; } const h2 = hB - 8, in1 = abs(u) < 4.6 && (b < h2 - 4.6 || hyp(u, b - h2 + 4.6) < 4.6), in2 = abs(u) < 5.8 && (b < h2 - 4.6 || hyp(u, b - h2 + 4.6) < 5.8); if (h2 > 5) { if (in1) { o.m = 5; o.v = 0.1 - abs(u) * 0.05 + b * 0.004; } else if (in2) { o.m = 2; o.v = 0.08; } } return; }
        if (wand) { o.w = 1; o.m = 3; o.v = -0.12; if (k === 'cynthia' && gang(x, y) < 3.4 && Y < MY + 60) { o.m = 5; o.v = 0.1; } return; } if (d >= RANG && d < RANG + 2.4) { o.m = 2; o.v = 0.1; return; }
        const f = (d < RANG ? d - 2.4 : d - RANG) % REIHE; const tr = gang(x, y) < 3; if (k === 'cynthia' && gang(x, y) < 3.6 && Y < MY + 60) { o.m = 5; o.v = -0.16 + (1 - gang(x, y) / 3.6) * 0.3 + (rausch(x / 1.6, y / 5) - 0.5) * 0.4 + (f > REIHE - 1.6 ? 0.2 : 0); return; } /* Licht fällt die Treppen hinab */ o.m = 3; const bl = fl(x / 11 + fl(d / REIHE) * 0.5), jo = fr(x / 11 + fl(d / REIHE) * 0.5) < 0.07; o.v = (tr ? 0.1 : -0.02 + (h1(bl, fl(d / REIHE)) - 0.5) * 0.12 - (jo ? 0.12 : 0)) + (rausch(x / 1.6, y / 1.4) - 0.5) * 0.1 - cl(1 - f / 2.4) * 0.1 + (f > REIHE - 1.2 ? 0.14 : 0); return; }
      const e = abst(BUE, x, Y), steg = e >= 0 && abs(x - MX) < STEG;
      if (wand) { const re = s > -3 ? 0 : s > -6 ? 1 : 2, B = 15, X = x + re * 6.3, i = fl(X / B), f = Math.min(fr(X / B), 1 - fr(X / B)) * B, h = Math.min(abs(s + 3), abs(s + 6)); o.w = 1; o.m = h1(i, re) > 0.5 ? 0 : 1; o.v = 0.04 + (h1(i, re + 5) - 0.5) * 0.16 - (f < 0.6 || h < 0.35 ? 0.24 : 0) + (rausch(x / 1.5, y) - 0.5) * 0.14; return; } // Bühne von vorn: Mauer aus Blöcken
      if (e >= 0 && !steg) { const w = rausch(x / 11, Y / 9), n = rausch(x / 7 + w * 3, Y / 6 + w * 2.4), u = Math.min(e, -d); o.m = 1; o.v = 0; o.m = 5; o.v = -0.42 + cl(u / 5) * 0.34 + cl(1 - abs(n - 0.5) / 0.09) * 0.3; return; }
      if (steg) { const a = abs(x - MX); o.m = a > STEG - 3 ? 2 : 4; o.h = a > STEG - 3 ? 1 : 0; o.v = a > STEG - 3 ? 0.08 : (rausch(x, y) - 0.5) * 0.06; return; }
      const DU = -0.13, u = x - MX, v = (y - MY) / 0.82, rr = hyp(u, v), a0 = Math.atan2(v, u) / TAU + 0.5, n = rausch(x / 1.5, y / 1.3) - 0.5, g = rausch(x / 30, y / 22) - 0.5, gr = rausch(x / 6, y / 5) - 0.5, hell = 1 - hyp(u / 150, (y - MY) / 165), gl = (m, f) => { o.m2 = 5; o.f = f; o.h = -1.4; o.v = m; }; o.m2 = 0; o.f = 0;
      if (e > -9) { // Rand aus Quadern, ungleich hoch
        const N = 58, i = fl(a0 * N + (h1(3, 3))), fu = Math.min(fr(a0 * N), 1 - fr(a0 * N)) * 11, w = Math.min(-e, 9 + e); o.m = h1(i, 2) > 0.5 ? 0 : 1; o.h = Math.min(1, Math.min(fu, w) * 0.9) * (1.6 + h1(i, 4) * 1.4) + gr * 0.7; o.v = 0.04 + (h1(i, 6) - 0.5) * 0.14 + n * 0.1; return; }
      const em = emb(x, y), ye = y < MY ? MY - 102 : MY + 102, re = hyp(u, (y - ye) / 0.82), l = linie(x, y);
      if (rr < RG[6]) { // Mitte
        const s2 = 0.05 + DU * 0.5 + hell * 0.08;
        if (rr < RG[0]) { o.m = 1; o.h = Math.sqrt(1 - (rr / RG[0]) ** 2) * 4; o.v = s2 + n * 0.06; if (rr < 6.4) { o.m2 = 5; o.f = cl((6.4 - rr) / 0.8); o.h += 1.5; o.v = -0.05; } }
        else if (rr < RG[1] || (rr > RG[2] && rr < RG[3]) || (rr > RG[4] && rr < RG[5])) { const m = rr < RG[1] ? 12 : rr < RG[3] ? 48 : 62; o.m = 1; gl(0.12 - abs(rr - m) * 0.14 + (rausch(x / 4, y / 3) - 0.5) * 0.4, 1); }
        else if (rr < RG[2]) { const st = zacken(x, y), in2 = cl(st / 0.9 + 0.5), a = fr(a0 * 16 + 0.5), f = a < 0.5 ? 1 : -1; o.m = in2 > 0.5 ? 0 : 1; o.h = in2 * (2 + (1 - rr / 46) * 2.4) + gr * 0.6; o.v = s2 + in2 * (0.04 + f * 0.09) - (1 - in2) * 0.12 + n * 0.08; if (abs(st) < 0.8) { o.m2 = 2; o.f = 0.75; } }
        else if (rr < RG[4]) { const q = (rr - RG[3]) / 10, b = runen(a0, q); o.m = 0; o.h = 2.6 - b * 1.4 + gr * 0.4; o.v = s2 + 0.02 + n * 0.07; if (b) { o.m2 = 5; o.f = 1; o.v = 0.12; } }
        else { const N = 26, i = fl(a0 * N), fu = Math.min(fr(a0 * N), 1 - fr(a0 * N)) / N * TAU * rr, w = Math.min(rr - RG[5], RG[6] - rr - rausch(x / 7, y / 6) * 3), d2 = Math.min(fu, w); o.m = h1(i, 1) > 0.5 ? 0 : 1; o.h = Math.min(1, Math.max(0, d2) * 0.8) * (1.2 + h1(i, 7) * 1.7) + gr * 0.9; o.v = s2 - 0.04 + (h1(i, 9) - 0.5) * 0.16 + n * 0.1; if (d2 < 0.7 && h1(i, 11) > 0.45) { o.m2 = 5; o.f = cl((0.7 - d2) / 0.5); o.v = 0; } }
        return; }
      if (re < 26) { const w = 26 - re - rausch(x / 6, y / 5) * 1.5; if (w > 0) { o.m = 0; o.h = Math.min(1, w * 0.7) * 2.8 + gr * 0.5 - em * 1.2; o.v = 0.08 + DU * 0.6 + n * 0.08 + hell * 0.05; if (em > 0.02) { o.m2 = 2; o.f = em; o.v += 0.06; } return; } }
      const w = rausch(x / 21, y / 17), [dz, id] = zelle(x / 33 + w * 0.8, y / 25 + w * 0.7), tief = id < 0.16, glut = cl((rausch(x / 28 + 9, y / 24 + 4) - 0.4) * 6) * cl(0.5 + hell); // große, ungleiche Steine; in manchen Fugen leuchtet es
      const r2 = rausch(x / 12 + 40, y / 9 + 8), riss2 = cl(1 - abs(r2 - 0.5) / 0.012) * cl((rausch(x / 22 + 70, y / 18) - 0.5) * 8);
      o.m = id > 0.5 ? 0 : 1; o.h = Math.min(1, dz * 9) * (tief ? 0.6 : 1.5 + id * 2.2) + gr * 1.3 + g * 1.4 - riss2 * 0.9; o.v = 0.03 + DU + (id - 0.5) * 0.2 + n * 0.12 + hell * 0.17 - (tief ? 0.1 : 0) - riss2 * 0.12; if (dz < 0.07) { if (glut > 0) { o.m2 = 5; o.f = cl((0.07 - dz) / 0.03) * glut; o.v += o.f * 0.18; } o.v -= 0.08 * (1 - o.f); } else if (dz < 0.17 && glut > 0) { o.m2 = 5; o.f = (0.17 - dz) * 3 * glut; }
      const a = cl((1.5 - l) / 0.6) * cl(1.15 - rausch(x / 3, y / 2.6) * 0.6); if (a > 0.02) { o.m2 = 2; o.f = a; o.v = o.v * (1 - a) + 0.04 * a; o.h -= a * 0.8; }
    }, [th.P, th.Q, th.R, rang, ['#3c0818', '#741428', '#b02840', '#e06070', '#ffc4c4'], th.E], { amb: [0.96, 0.95, 1.07], key: 1.02, lang: 22, sch: 0.45 });
    // Bande: Schilder in den Farben des Champions
    { const R = SCH[3], U = 2 * (SCH[1] - R) + PI * R, n = 13; for (let i = 0; i < n; i++) { const a = -R * PI / 2 + (i + 0.04) / n * U, m = 14, hell = i % 2; for (let j = 0; j < m; j++) { const p = punkt(SCH, a + j / m * U / n * 0.93, 0), z = punkt(SCH, a + (j + 1) / m * U / n * 0.93, 0); if (abs(z[0] - p[0]) < 0.25) continue; poly(c, [p[0], p[1] - WAND + 1.6, z[0] + 0.15, z[1] - WAND + 1.6, z[0] + 0.15, z[1] - 1, p[0], p[1] - 1], mix(hell ? th.F[1] : th.F[0], '#0c1024', abs(p[2]) * 0.5)); } const p = punkt(SCH, a + U / n * 0.47, 0); if (abs(p[2]) < 0.75) put(c, zeichen(k, 4.2, th.F[2]), p[0], p[1] - WAND / 2, Math.max(0.3, -p[3]), 1); } }
    { const L = leute(k); for (const p of L) sitz(c, k, p); nacht(c); staebe(c, k, L); }
    glow(c, MX, MY - 6, 170, th.N, 0.13, 185); { const n = klein ? 24 : 60, U = laenge(BUE, 5.5); for (let i = 0; i < n; i++) { const [x, y] = punkt(BUE, i / n * U, 5); glow(c, x, y + 4, 17, th.L, 0.17); } }
    if (k === 'delion') banner(c, k);
    for (const [i, [x, y]] of FELSEN.entries()) { mist(c, x + 5, y + 2, 13, 5, '#04040e', 0.6); put(c, fels(k, BS, i), x, y); }
    if (klein) { portalM(c, k, BS, 1); for (const [i, [x, y]] of TUERME.entries()) turmM(c, k, BS, x, y, 1, i, 0); for (const f of FAHNEN(k)) fahne(c, ...f, 1, 1.25); for (const o of ARENAS['stadion-' + k].obst) { dekoS(c, k, o.x, o.y); put(c, stein(k, BS, o.v, 0), o.x, o.y); } }
    
  };

  // ======== Bewegtes ========
  const FAHNEN = k => [[k, 146], [k, 196], ['ball', 262], ['ball', 312]].flatMap(([f, y]) => [[f, -40, y, 40], [f, 256, y, 40]]).concat([[k, 34, 42, 40], [k, 158, 42, 40]]);
  // Scheinwerferkegel als Bild: oben schmal, unten breit und weich
  const kegel = col => spr('chke' + col, 90, 260, 45, 0, c => { for (let i = 0; i < 10; i++) { const w = 1 - i / 10; c.fillStyle = lin(c, 0, 0, 0, 256, [0, col + '30'], [0.6, col + '12'], [1, col + '00']); c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(1.5, 0); c.lineTo(42 * w, 256); c.lineTo(-42 * w, 256); c.fill(); } });
  const LAMPEN = [[-52, -24, -0.5, 0], [30, -46, -0.18, 1], [186, -46, 0.18, 2], [268, -24, 0.5, 3]];
  const kegelM = (c, k, t, a) => { const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; for (const [x, y, w, i] of LAMPEN) al(c, a * 0.8, () => put(c, kegel(i % 2 ? TH[k].N : '#fff0c0'), x, y, 1.25, 1.35, w + sin(t * 0.42 + i * 1.6) * 0.22)); c.globalCompositeOperation = o; };
  // Feuerwerk: zu Beginn und nach jedem K.o., über den vier Ecken und dem oberen Rang
  const RAK = [[-46, 66], [262, 66], [52, 0], [164, 0], [-48, 300], [264, 300]];
  const feuerwerk = (g, c, k, t) => { const S = g.sim, F = g.chF = g.chF || { n: 0, L: [] }, n = S.ko ? S.ko.length : 0; if (g.opts.idle) return; if (!F.an && t >= 0) { F.an = 1; if (t < 2) for (let i = 0; i < 6; i++) F.L.push({ i, t0: t + 0.3 + i * 0.35 }); } if (n > F.n) for (let j = 0; j < 3; j++) F.L.push({ i: (n * 2 + j * 5) % 6, t0: t + j * 0.22 }); F.n = n; F.L = F.L.filter(f => t - f.t0 < 1.7);
    const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const f of F.L) { const d = t - f.t0; if (d < 0) continue; const [x, y] = RAK[f.i], C = [TH[k].L, '#ffd676', '#ffffff'][abs(fl(f.t0 * 7)) % 3]; if (d < 0.4) { const q = d / 0.4, Y = y + 60 * (1 - q); c.strokeStyle = '#ffe8a8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, Y + 12); c.lineTo(x, Y); c.stroke(); continue; } const q = (d - 0.4) / 1.3, R = 50 * (1 - (1 - q) ** 3), a = cl((1 - q) * 1.8), m = g.lite ? 14 : 30; glow(c, x, y, 62, C, a * (0.35 + 0.65 * (1 - q))); c.globalAlpha = a; for (let i = 0; i < m; i++) { const w = i / m * TAU + f.i, r = R * [1, 0.62, 0.84][i % 3], b = 0.55 + q * 0.3, X = x + cos(w) * r, Y = y + sin(w) * r * 0.9 + q * q * 14; c.strokeStyle = i % 3 ? C : '#ffffff'; c.lineWidth = 2.4 * (1 - q * 0.5); c.beginPath(); c.moveTo(x + (X - x) * b, y + (Y - y) * b); c.lineTo(X, Y); c.stroke(); glow(c, X, Y, 6, C, 0.9); } c.globalAlpha = 1; }
    c.globalCompositeOperation = o; };

  for (const k in CHAMPION) {
    const ID = 'stadion-' + k, th = TH[k]; arena(ID, malen(k)); K.LI[ID] = TUERME.map(([x, y]) => [x, y - 60, 70, th.L, 0.16, 0]);
    K.WARM[ID] = z => [() => portal(k, z), () => turm(k, z), () => kopf(k, z), ...ARENAS[ID].obst.flatMap(o => [0, 1].map(st => () => stein(k, z, o.v, st))), () => bloecke(k, z)];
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
