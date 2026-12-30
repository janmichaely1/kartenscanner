// Felsenhöhle (neu gemalt, Wunsch von Jan: aktueller Grafikstil, eigener Charakter, soll sich wie eine Arena anfühlen, im Aufbau ähnlich bleiben).
// Mitten im Berg liegt eine aufgebrochene Riesendruse: Achatbänder, darin mannshohe Amethyste. Davor ein Felsplateau im leuchtenden Höhlensee, in den Boden ist ein Kampfring aus poliertem Achat eingelassen.
// Links der alte Stollen, rechts der Wasserfall. Magnetische Brocken schweben über dem See. Alle 22 s klingt die Druse auf und das Licht läuft durch den Ring (nur Optik). Aufbau, Werte und Regeln stehen in arenas.js. Keine Tiere (Wunsch von Jan).
// Anregungen, nichts kopiert: Höhle der Kristalle in Naica, Pulpí-Geode, Achatscheiben aus Idar-Oberstein, Sinterbecken in Karsthöhlen.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, rad, oval, glow, mist, spr, put, al, bolt } = K;
  const D = root.ArenaHD2, { field, ramp, hexes, cells, vignette, arena, poly, inP } = D, { line, ring } = K.DORF, W = K.WFX, { Bau, brocken, modell, neu, prisma } = K.BAU;
  const { karte, rausch, raster, fest, ersetze, stufe, sk, riss, zylinder, WALD } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'cave', C = ARENAS[ID], F = C.feet.p, V0 = C.view, SM = 'rgba(8,6,26,';
  // ======== Farben: warmer Fels, Amethyst, türkises Wasser ========
  const BODEN = ['#2a1e2e', '#5a4448', '#91745f', '#c4a582', '#f4deb4'], KLIPPE = ['#1a1226', '#3c2c40', '#66505a', '#9c8078', '#dcbea0'], WAND = ['#0e0a20', '#231b3a', '#423456', '#6e5a74', '#b096a0'], WASSER = ['#04142c', '#083a58', '#0f7486', '#3cc4bc', '#c8fff0'], TIEF = ['#030a1e', '#061c3c', '#0a3e60', '#1a7c92', '#7ae0dc'];
  const AME = ['#2c0c5c', '#5e22ae', '#9c50ea', '#d6a2ff', '#fff2ff'], ROSA = ['#560c4c', '#a42a86', '#e664ba', '#ffb8e4', '#fff4fc'], TUERK = ['#06304e', '#0e6a96', '#2eb6d4', '#98f0f0', '#f4ffff'];
  const ACHAT = [['#1c1030', '#3a2458', '#5c3e86', '#8a68b8', '#c4a8e8'], ['#5a4440', '#96786a', '#ccae96', '#f0dcc4', '#fffaf0'], ['#0c3440', '#1c6468', '#3a9c96', '#86d4c4', '#e0fff4'], ['#4a1840', '#863470', '#c060a4', '#eaa0d0', '#fff0fa'], ['#5c5a78', '#8c8cae', '#c0c2dc', '#e8ecfa', '#ffffff']];
  const FM = { P: ['#1c1426', '#42323f', '#725a5c', '#aa9080', '#e8d0b0'], rau: 0.42 }, FM2 = { P: WAND, rau: 0.4 }, HOLZ = { P: ['#1e100c', '#4c2c1c', '#825434', '#b98452', '#eec48c'], rau: 0.34 }, EISEN = { P: ['#141822', '#343a4c', '#646c84', '#a0a8bc', '#eef2fc'], rau: 0.18 }, GOLD = { P: ['#6a3c08', '#b87814', '#f0b434', '#ffe28a', '#fffbe4'] };
  const HOR = 90, MX = 108, MY = 197, RX = 80, RY = 62, RB = 8.4; // Uferlinie hinten, Kampfring
  const GX = 108, GY = 26, GRX = 68, GRY = 50; // Druse

  // ======== Boden ========
  const PL = cells(29), zelle = (x, y, o) => { const [d, id] = PL(x / 21 + (rausch(x / 13, y / 10) - 0.5) * 0.5 + (rausch(x / 3.4, y / 3) - 0.5) * 0.09, y / 14.6 + (rausch(x / 12 + 30, y / 11) - 0.5) * 0.5 + (rausch(x / 3 + 9, y / 3.2) - 0.5) * 0.09); o.e = d * 14; o.id = id; o.x = x; o.y = y; return o; };
  const abst = (x, y) => { let d = 1e9; for (let i = 0; i < F.length; i++) { const [a, b] = F[i], [e, f] = F[(i + 1) % F.length], vx = e - a, vy = f - b, t = cl(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy)); d = Math.min(d, hyp(a + vx * t - x, b + vy * t - y)); } return inP(F, x, y) ? d : -d; }; // innen positiv
  let AB = null; const abst2 = (x, y) => { if (!AB) AB = raster({ x: V0.x, y: 60, w: V0.w, h: 310 }, abst, 3); return AB(x, y); };
  const hoehe = o => abst2(o.x, o.y) + (rausch(o.x / 11 + 5, o.y / 9) - 0.5) * 9 + (rausch(o.x / 2.6, o.y / 2.6) - 0.5) * 1.6 > -9 || hyp((o.x - 8) / 38, (o.y - 95) / 15) + (rausch(o.x / 6, o.y / 5) - 0.5) * 0.3 < 1 ? 0 : -99; // dazu der Absatz vor dem Stollen
  // Ring: 0 bis 1 quer durch das Achatband, sonst -1. Ring, Mittellinie und Mittelkreis
  const band = (x, y) => { const w = (rausch(x / 9 + 50, y / 8) - 0.5) * 1.5, u = (x - MX) / RX, v = (y - MY) / RY, r = hyp(u, v), d = (r - 1) * (RX * RY) / hyp(RY * u, RX * v) * r + w; if (abs(d) < RB / 2) return d / RB + 0.5; const e = hyp((x - MX) / 21, (y - MY) / 16.3), q = (e - 1) * 17 + w * 0.7; if (abs(q) < 2.7) return q / 5.4 + 0.5; if (e > 1 && r < 1 && abs(y - MY + w * 0.8) < 2.3) return (y - MY + w * 0.8) / 4.6 + 0.5; return -1; };
  const LAGE = [0, 1, 1, 2, 1, 4, 3, 1, 2, 0], achat = (q, x, y) => { const n = LAGE.length, v = cl(q + (rausch(x / 5 + 70, y / 4) - 0.5) * 0.16, 0, 0.999) * n, i = fl(v); return [LAGE[i], LAGE[Math.min(n - 1, i + 1)], cl((v - i - 0.72) / 0.28)]; };

  // ======== Druse in der Rückwand ========
  // Abstand vom Rand der Druse: 1 = Rand der Achatbänder, 0 = Mitte
  const druse = (x, y) => { const a = Math.atan2((y - GY) / GRY, (x - GX) / GRX); return hyp((x - GX) / GRX, (y - GY) / GRY) / (1 + 0.035 * sin(a * 3 + 1) + 0.03 * sin(a * 5 + 0.6) + (rausch(cos(a) * 3 + 20, sin(a) * 3 + 20) - 0.5) * 0.2); };
  const Q1 = cells(43), Q2 = cells(7), KN = 0.77; // KN: innerhalb davon Kristalle
  const LICHT = [[GX, GY + 26, 30, 150, [0.92, 0.5, 1.3], 0.5], [GX, 100, 26, 130, [0.8, 0.42, 1.2], 0.5], [4, 70, 14, 62, [1.3, 0.8, 0.32], 0.9], [218, 96, 14, 60, [0.3, 0.95, 1.1], 0.6], [108, 178, 60, 96, [1.1, 0.96, 0.78], 0.3], ...[[-26, 170], [244, 170], [-22, 280], [240, 282], [108, 336]].map(([x, y]) => [x, y, 12, 66, [0.2, 0.95, 1], 0.36])];
  // Sintersäulen neben der Druse: [x, halbe Breite in der Mitte], unten und oben breiter
  const SAEULE = [[-32, 9], [38, 6.4], [180, 7], [248, 9]], saeule = (x, y) => { let m = null; for (const [a, b] of SAEULE) { const q = abs(y - 22) / 70, w = b * (0.8 + q * q * 1.3 + (rausch(y / 7, a) - 0.5) * 0.36 + 0.07 * sin(y * 0.9 + a)), u = (x - a - (rausch(y / 26, a + 9) - 0.5) * 7) / w; if (abs(u) < 1 && (!m || w > m[1])) m = [u, w, a]; } return m; };
  function wand(c, V, klein) {
    karte(c, { x: V.x, y: V.y, w: V.w, h: HOR + 12 - V.y }, klein ? 1.8 : 0.5, (x, y, o) => {
      const r = druse(x, y), g = rausch(x / 24 + 3, y / 20), k = rausch(x / 6, y / 5), f = rausch(x / 1.7, y / 1.5); o.w = 1; o.z = 0;
      if (r < 1) { const q = (1 - r) / (1 - KN), n = (rausch(x / 4, y / 4) - 0.5) * 0.12;
        if (q < 1) { const v = (q + (g - 0.5) * 0.3 + (k - 0.5) * 0.14) * 9, i = fl(v), L = [1, 0, 4, 2, 1, 2, 4, 3, 0, 3, 4, 3]; o.m = L[(i + 24) % 12] + 3; o.m2 = L[(i + 25) % 12] + 3; o.f = cl((fr(v) - 0.7) / 0.3); o.h = -q * q * 7 + (f - 0.5) * 0.3; o.v = 0.06 - q * 0.05 + n - cl(1 - q / 0.07) * 0.2; o.z = -4; return; }
        const [d, id, u, w] = Q2(x / 5, y / 5); o.m = 8; o.h = -8 + ((h1(fl(id * 999), 1) - 0.5) * u + (h1(fl(id * 999), 2) - 0.5) * w) * 22; o.v = -0.12 + r * 0.26 + (id - 0.5) * 0.2 - cl(1 - d / 0.08) * 0.1; o.z = -9; return; }
      const su = saeule(x, y); if (su && r > 1.02) { const [u, w, a] = su, z = Math.sqrt(1 - u * u), fa = rausch(x / 2.1 + a, y / 40), wu = sin(y * 0.42 + rausch(x / 7, a) * 5); o.m = 9 + 2; o.m2 = 1; o.f = cl(abs(u) * 0.8 - 0.2); o.h = z * w * 0.85 + (fa - 0.5) * 3.4 + wu * 0.7 + (f - 0.5) * 0.4; o.z = 10 + z * 4; o.v = -0.1 + (fa - 0.5) * 0.24 - cl((-16 - y) / 34) * 0.2; return; }
      { const u = (x - FALL[0]) / 13, v = (y - FALL[1] + 1) / (y < FALL[1] - 1 ? 13 : 7), q = u * u + v * v + (k - 0.5) * 0.5; if (q < 1) { o.m = 0; o.h = -6; o.z = -10; o.v = -0.42 + cl(q - 0.7) * 0.5; return; } }
      // Fels: große Blöcke mit geneigten Flächen, zum Rand der Druse hin aufgeworfen
      const wx = x + (rausch(x / 8, y / 8) - 0.5) * 6, wy = y + (rausch(x / 8 + 9, y / 8) - 0.5) * 6, [d, id, u, w] = Q1(wx / 30, wy / 21), [e, j, a, b] = Q2(wx / 8.4, wy / 8), i1 = fl(id * 9999), j1 = fl(j * 9999), rd = cl((1.16 - r) / 0.16);
      o.m = 0; o.m2 = 1; o.f = cl(rd * 0.8 + (y - 40) / 160); o.h = ((h1(i1, 1) - 0.5) * u + (h1(i1, 2) - 0.4) * w) * 36 + ((h1(j1, 3) - 0.5) * a + (h1(j1, 4) - 0.5) * b) * 12 + (f - 0.5) * 0.7 + rd * 5; o.z = o.h * 0.5 + rd * 4;
      o.v = 0.05 + (id - 0.5) * 0.14 - cl(1 - d / 0.05) * 0.05 + (k - 0.5) * 0.14 - cl((-20 - y) / 34) * 0.22 + rd * 0.07;
    }, [WAND, KLIPPE, BODEN, ...ACHAT, AME, WAND, WAND, DS.P], { amb: [0.8, 0.8, 1.02], key: 0.72, sch: 0.3, lang: 14, L: LICHT });
  }
  // Riesenkristalle: wachsen ringsum aus der Druse nach innen
  const innen = k => { const b = new Bau(150, 112, 75, 66, k, 0), T = [];
    for (let i = 0; i < 17; i++) { const a = PI + i / 16 * PI; T.push([a, 0.86, 17 + h1(i, 2) * 8, 2.3 + h1(i, 3) * 1.1, i, 0.5]); } // oben klein
    for (let i = 0; i < 15; i++) { const a = -0.1 + i / 14 * (PI + 0.2); T.push([a, 0.86, 23 + h1(i, 5) * 11, 2.8 + h1(i, 6) * 1.6, i + 20, 0.55]); }
    for (const [i, [a, l, r]] of [[1.62, 62, 7.4], [1.3, 50, 6], [1.98, 54, 6.4], [1.02, 46, 5.8], [2.28, 45, 5.8], [0.74, 42, 5.2], [2.56, 41, 5.4], [0.44, 38, 4.6], [2.84, 37, 4.6], [0.12, 31, 4.2], [3.14, 31, 4.2], [3.55, 25, 3.6], [5.9, 26, 3.6]].entries()) T.push([a, 0.93, l * 1.12, r * 1.16, i + 40, 0.28]);
    for (const [a, q, l, r, i, vor] of T) { const x = cos(a) * GRX * q, y = -sin(a) * GRY * q * 1.1, zx = -cos(a) * 0.8 + (h1(i, 7) - 0.5) * 0.7, zy = sin(a) * 0.95 + (h1(i, 8) - 0.5) * 0.4; prisma(b, x, y, i > 39 ? 4 : 0, zx, zy, vor, r, l, r * 1.7, i % 5 === 2 ? 1 : i % 7 === 3 ? 2 : 0, (h1(i, 9) - 0.5) * 0.12 - 0.05, i); }
    const q = b.bild([{ P: AME, rau: 0.08 }, { P: ROSA, rau: 0.08 }, { P: ['#3a2a7c', '#6a5cc8', '#a49cf4', '#dcdcff', '#ffffff'], rau: 0.08 }], 7), c = q.cv.getContext('2d'); c.save(); c.setTransform(k, 0, 0, k, 0, 0); // am Achatrand abschneiden und dort abdunkeln
    c.globalCompositeOperation = 'destination-in'; field(c, 0, 0, 150, 112, 0.35, (x, y) => [0, 0, 0, cl((KN - 0.01 - druse(x - 75 + GX, y - 66 + GY)) * 40)]); c.globalCompositeOperation = 'source-atop'; field(c, 0, 0, 150, 112, 0.7, (x, y) => [34, 8, 74, cl((druse(x - 75 + GX, y - 66 + GY) - KN + 0.13) / 0.13) * 0.62]); c.restore(); return q; };

  // ======== Modelle ========
  // Kristallgruppe am Ufer und im See
  const gruppe = (k, v) => { const b = new Bau(56, 74, 28, 60, k, v * 1.3), P = [AME, TUERK, ROSA, AME][v % 4], L = [[0, 0, 0.06, 0.04, 5.6, 46], [-7, 1, -0.34, 0.08, 4.4, 33], [7, 0, 0.36, 0.05, 4.6, 36], [-3, 6, -0.14, 0.3, 3.6, 22], [5, 6, 0.26, 0.36, 3.2, 17], [-11, 5, -0.66, 0.2, 2.8, 16], [12, 4, 0.72, 0.2, 3, 17], [0, -6, 0.1, -0.2, 4, 28]];
    L.forEach(([x, z, a, e, r, l], i) => prisma(b, x, -2, z, a + (h1(i, v) - 0.5) * 0.3, 1, e, r, l * (0.8 + h1(i, v + 5) * 0.36), r * 1.7, i % 4 === 3 ? 1 : 0, (h1(i, 7) - 0.5) * 0.1, i + v));
    for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + v, r = 3.4 + h1(i, v) * 2.4; b.klotz(cos(w) * 12.5, r * 0.3 - 1, sin(w) * 10, brocken(i + v * 13 + 5, r), r * 1.35, 2, (h1(i, 9) - 0.5) * 0.1); }
    return b.bild([{ P, rau: 0.06 }, { P: P.map(q => mix(q, '#ffffff', 0.18)), rau: 0.06 }, FM2], v + 3); };
  // Tropfstein: Kette mit Wülsten. ab = hängt von der Decke
  const zapfen = (b, x, z, l, r, ab, f, s) => { const n = Math.ceil(l / 1.1), P = []; for (let i = 0; i <= n; i++) { const q = i / n, w = r * (1 - q) ** 0.85 * (1 + 0.13 * sin(i * 1.7 + s) + (h1(i, s) - 0.5) * 0.12) + 0.35; P.push([x + sin(q * 3 + s) * 0.5, ab ? -q * l : q * l, z, w]); } b.kette(P, f, (h1(s, 3) - 0.5) * 0.1, 0.35); };
  const DS = { P: ['#2a1e3a', '#5a4664', '#94788a', '#ccb0a8', '#fff0dc'], rau: 0.3 };
  const decke = (k, v) => { const b = new Bau(64, 74, 32, 8, k, v); for (const [i, [x, l, r]] of [[-18, 30, 6], [0, 52, 7.6], [16, 36, 6.4], [-8, 19, 4.4], [9, 21, 4], [25, 17, 4.4], [-26, 14, 4.2]].entries()) zapfen(b, x + (h1(i, v) - 0.5) * 6, -abs(x) * 0.1, l * (0.7 + h1(i, v + 3) * 0.55), r, 1, 0, i + v * 9); return b.bild([DS], v + 5); };
  const stalag = (k, st) => { const b = new Bau(36, 46, 18, 38, k, 0.3); for (const [i, [x, z, l, r]] of [[0, 0, st ? 15 : 31, 6.4], [-6.6, 2.4, 16, 4.2], [6.8, 1.6, st ? 8 : 19, 4.4], [-1.6, 6, 9, 3.4], [4.6, 6, 7, 3]].entries()) zapfen(b, x, z, l, r, 0, 0, i * 3 + 2); if (st) b.klotz(0, 14, 0, brocken(9, 3.2, { h: 0.6 }), 4.4, 0, 0.06); for (let i = 0; i < 8; i++) { const w = i / 8 * TAU; b.kugel(cos(w) * 8.4, 0.2, sin(w) * 7, 3, 0); } return b.bild([DS], 21); };
  const fallstein = k => { const b = new Bau(16, 34, 8, 6, k, 0.2); zapfen(b, 0, 0, 24, 5, 1, 0, 4); b.klotz(0, 0, 0, brocken(4, 5, { h: 0.7 }), 7, 0); return b.bild([DS], 4); };
  // Drusenfels: außen grauer Stein, angeschlagen klafft er auf und zeigt Kristalle
  const drusenfels = (k, st, v) => { const b = new Bau(46, 42, 23, 30, k, v * 0.5 - 0.4); if (!st) { b.klotz(0, 7, 0, brocken(v * 7 + 13, 12), 15, 0); b.klotz(v % 2 ? 5 : -5, 3.6, 4.4, brocken(v * 7 + 19, 7.6), 9.4, 0); b.klotz(9, 2, 4, brocken(v + 33, 4), 5, 0); for (const [x, y, z, a, e] of [[3, 11, 9, 0.2, 0.5], [0.6, 9.4, 10, -0.2, 0.3], [5, 9, 9, 0.5, 0.2]]) prisma(b, x, y - 1, z, a, e, 0.9, 1.3, 4, 2, 1, 0.04, x); }
    else { for (let i = 0; i < 13; i++) { const w = PI * 0.86 + i / 12 * PI * 1.28, r = 4.2 + h1(i, v); b.klotz(cos(w) * 10.4, 5.6 - sin(w) * 6.4, -2 + h1(i, 3) * 2, brocken(i + v * 9, r), r * 1.3, 0, (h1(i, 4) - 0.5) * 0.08); } b.kugel(0, 6, -4, 9, 2); for (let i = 0; i < 16; i++) { const w = i * 2.4, q = Math.sqrt(i / 16) * 7; prisma(b, cos(w) * q, 6 + sin(w) * q * 0.8, -1, -cos(w) * 0.3 * q / 7, 0.3 - sin(w) * 0.2, 1, 1.9, 6 + h1(i, v) * 4, 2.8, 1, (h1(i, 6) - 0.5) * 0.14, i); } for (const [x, z, r] of [[-11, 8, 2.8], [6, 11, 3], [12, 6, 2.2]]) b.klotz(x, r * 0.5, z, brocken(x + 40, r), r * 1.3, 0); }
    return b.bild([FM, { P: AME, rau: 0.06 }, { P: ACHAT[1], rau: 0.2 }], v + 31); };
  // Magnetfels: dunkles Erz mit Eisennadeln
  const magnet = (k, st) => { const b = new Bau(48, 50, 24, 38, k, 0.4); b.klotz(0, 9, 0, brocken(71, st ? 10.6 : 12, { n: 21 }), 15, 0); b.klotz(-6, 4, 5, brocken(74, 7), 9, 0); b.klotz(7, 3.4, 4, brocken(77, 6.4), 8, 0); for (let i = 0; i < (st ? 34 : 62); i++) { const h = 0.96 - 1.1 * (i + 0.5) / 62, w = i * 2.4, s = Math.sqrt(1 - h * h), x = cos(w) * s, z = sin(w) * s, l = 3 + h1(i, 3) * 4.4 * (abs(x) > 0.5 || h > 0.7 ? 1.3 : 0.6); b.kette([[x * 10.6, 9 + h * 10.6, z * 10.6, 0.8], [x * (10.6 + l), 9 + h * (10.6 + l), z * (10.6 + l), 0.12]], x < -0.5 ? 2 : x > 0.5 ? 3 : 1, 0, 0.3); }
    return b.bild([{ P: ['#0c0e1c', '#23273c', '#454c68', '#7c86a4', '#ccd8ee'], rau: 0.34 }, EISEN, { P: ['#4a0c1c', '#9c2038', '#e4485c', '#ff9ca0', '#fff0ec'] }, { P: ['#0c205c', '#2048a8', '#4488f0', '#9ccaff', '#f0f8ff'] }], 17); };
  // Stollen: Türstock aus Balken, dahinter schwarz, Lore mit goldenen Kristallen
  const stollen = k => { const b = new Bau(64, 66, 32, 56, k, 0.16); b.kiste(0, 18, -5, 15, 18, 2, 1); for (const s of [-1, 1]) { b.kiste(s * 15.4, 18, 0, 2.5, 18.6, 2.6, 0, s * 0.03); for (const y of [7, 27]) b.kiste(s * 15.4, y, 0, 2.8, 1, 2.9, 2); b.kette([[s * 14, 27, 1, 1.4], [s * 6, 36, 1, 1.3]], 0, 0.02, 0.2); } b.kiste(0, 38.6, 0, 21, 2.7, 3.2, 0, 0.06); b.kiste(0, 43, -1, 18, 1.7, 2.6, 0, -0.04);
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, r = 5 + h1(i, 4) * 3; b.klotz(s * (22 + h1(i, 2) * 3), 3 + i * 4.6, -4, brocken(i + 81, r), r * 1.3, 3); } for (let i = 0; i < 6; i++) b.klotz(-18 + i * 7.2, 48 + h1(i, 6) * 2, -4, brocken(i + 95, 5.4), 7, 3);
    for (let i = 0; i < 4; i++) b.kiste(0, 0.3, 2 + i * 5, 7.6, 0.6, 1.2, 0, -0.04); for (const s of [-1, 1]) b.kiste(s * 5, 1.4, 9, 0.6, 0.8, 11, 2, 0.1);
    b.kette([[-9, 37, 3, 0.35], [-9, 32, 4, 0.35]], 2); b.kiste(-9, 29.4, 4, 1.9, 2.6, 1.9, 4, 0.2); b.dach(-9, 32, 4, 2.7, 1.8, 2); return b.bild([HOLZ, { P: ['#020208', '#060412', '#0c081c', '#120e26', '#181230'] }, EISEN, FM2, { P: ['#e8902c', '#ffbe50', '#ffe08a', '#fff4c4', '#ffffff'], glut: true }], 41); };
  const lore = k => { const b = new Bau(40, 42, 20, 32, k, 0.5); b.klotz(0, 9, 0, [[0, 1, 0, 5.4], [0, -1, 0, 5], [1, -0.22, 0, 9.4], [-1, -0.22, 0, 9.4], [0, -0.22, 1, 6.6], [0, -0.22, -1, 6.6]], 16, 0); for (const s of [-1, 1]) { b.kiste(0, 14, s * 7.6, 10.6, 0.8, 0.8, 0, 0.12); b.kiste(s * 10.6, 14, 0, 0.8, 0.8, 7.8, 0, 0.12); for (const x of [-5.6, 5.6]) { zylinder(b, x, 0, 0.1, 0, 0.1, 0.1, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.kugel(x + cos(a) * 2, 2.4 + sin(a) * 2, s * 7, 0.8, 0, 0.05); } b.kugel(x, 2.4, s * 7.4, 0.9, 0, 0.2); } } for (let i = 0; i < 11; i++) { const w = i * 2.4, q = Math.sqrt(i / 11) * 7; prisma(b, cos(w) * q, 12.4, sin(w) * q * 0.7, cos(w) * 0.5 * q / 7, 1, sin(w) * 0.4, 2, 6.4 + h1(i, 3) * 5 - q * 0.4, 3, 1, (h1(i, 5) - 0.5) * 0.1, i); } return b.bild([EISEN, GOLD], 51); };
  const schwebe = (k, v) => { const b = new Bau(34, 34, 17, 17, k, v); const r = 9; b.klotz(0, 2, 0, brocken(v * 5 + 3, r, { h: 0.6 }), 12, 0); b.klotz(1, -3.4, 0, [[0, 1, 0, 3], ...Array.from({ length: 7 }, (_, i) => [cos(i * 0.9 + v), -0.62, sin(i * 0.9 + v), 5.2 + h1(i, v) * 1.4])], 12, 0, -0.06); if (v % 2) for (const [x, a] of [[-2, -0.3], [2, 0.3], [0, 0]]) prisma(b, x, 5, 1, a, 1, 0.2, 1.4, 6 - abs(x), 2.2, 1, 0, x); return b.bild([FM, { P: v % 4 === 1 ? TUERK : AME }], v + 61); };

  // Lage der Kristallgruppen und schwebenden Brocken: [x, y, Größe, Art]
  const GRUPPEN = [[-26, 128, 1.02, 0], [244, 134, 1, 1], [-34, 196, 0.72, 1], [252, 214, 0.8, 0], [-26, 276, 0.92, 2], [246, 288, 0.96, 0], [-10, 330, 0.84, 0], [224, 336, 0.8, 2], [66, 348, 0.5, 1], [152, 350, 0.56, 3]];
  const SCHWEBE = [[-30, 236, 1, 1], [-16, 300, 0.55, 2], [246, 172, 0.95, 3], [234, 246, 0.6, 0], [240, 312, 0.6, 1], [-22, 160, 0.55, 2]];
  const FALL = [214, 18, 96, 17]; // x, oben, unten, Breite

  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.8 : 0.5, Y1 = V.y + V.h; wand(c, V, klein);
    glow(c, GX, GY + 4, 62, '#b060ff', 0.75, 46); put(c, fest('hoi', BS, innen), GX, GY); glow(c, GX, GY - 2, 46, '#c070ff', 0.6, 36);
    // ---- See und Plateau: Blick schräg von oben, vorn die Klippe ----
    const RS = klein ? 1 : 0.5, GW = Math.ceil(V.w / RS) + 2, GH = Math.ceil((Y1 - 70) / RS) + 60, E = new Float32Array(GW * GH), HH = new Float32Array(GW * GH), ID0 = new Float32Array(GW * GH), o1 = {};
    for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) { const x = V.x + k * RS, y = 70 + j * RS; zelle(x, y, o1); E[i] = o1.e; HH[i] = hoehe(o1); ID0[i] = o1.id; }
    const LT = -18, q1 = cells(11);
    karte(c, { x: V.x, y: HOR - 2, w: V.w, h: Y1 - HOR + 2 }, res, (x, y, o) => {
      const gi = Math.round((x - V.x) / RS); let z = 4, i = 0, hit = 0; for (; z >= LT; z -= 0.5) { const j = Math.round((y + z - 70) / RS); if (j < 0 || j >= GH) continue; i = j * GW + gi; if (HH[i] >= z) { hit = HH[i] - z < 0.25 ? 1 : 2; break; } }
      const g = rausch(x / 26 + 3, y / 20), k = rausch(x / 6, y / 5), f = rausch(x / 1.7, y / 1.5);
      if (!hit) { // See: am Fels hell und flach, draußen tief; darunter schimmern Steine
        const d = -abst2(x, y + LT * 0.6) - 10, flach = cl(1 - d / 26), [e, id] = q1(x / 9 + (k - 0.5) * 0.5, y / 6 + (g - 0.5)), netz = cl(1 - e / 0.12) * flach; o.z = 0; o.m = 6; o.m2 = 5; o.f = cl(flach * 1.2 + (g - 0.5) * 0.4); o.h = (f - 0.5) * 0.25 + sin(y * 1.3 + (k - 0.5) * 9) * 0.12; o.v = -0.26 + flach * flach * 0.3 + (g - 0.5) * 0.2 + netz * 0.16 + (id - 0.5) * 0.12 * flach; return; }
      const e = E[i], id = ID0[i], yb = y + z, vorn = hit === 1 && HH[i + GW * 3] < -9 ? 1 : 0;
      if (hit === 1) { const q = band(x, yb), rand = abst2(x, yb);
        if (q >= 0) { const [a, b, u] = achat(q, x, yb), kt = Math.min(q, 1 - q); o.m = 7 + a; o.m2 = 7 + b; o.f = u; o.z = 18; o.h = -0.5 + Math.sqrt(cl(kt * 8)) * 0.9 + (f - 0.5) * 0.12; o.v = -0.06 + (g - 0.5) * 0.2 + (k - 0.5) * 0.1 - cl(1 - kt / 0.1) * 0.16 + cl(1 - abs(fr((x + yb * 0.6) / 46) - 0.5) * 14) * 0.12; return; }
        const nz = cl(e / 1.7), fuge = cl((0.75 - e) / 0.5) * (1 - vorn), bruch = cl(1 - abs(rausch(x / 7 + id * 40, yb / 5) - 0.5) * 26) * nz * (id > 0.5 ? 1 : 0), mitte = cl(1 - hyp((x - MX) / RX, (yb - MY) / RY));
        o.m = 2; o.m2 = 1; o.f = cl((id - 0.55) * 1.1 + cl(1 - rand / 16) * 0.4); o.z = 18; o.h = Math.sqrt(nz) * 1.7 + (id - 0.5) * 0.6 + (k - 0.5) * 1.6 + (g - 0.5) * 1.4 + (f - 0.5) * 0.35 - bruch * 0.5; o.v = -0.07 + (id - 0.5) * 0.17 + (g - 0.5) * 0.14 + (k - 0.5) * 0.08 - fuge * 0.34 - bruch * 0.06 + vorn * 0.12 + mitte * 0.05; return; }
      // Klippe: Sinterfahnen, unten vom Wasser angeleuchtet
      const t = -z, w = cl((z - LT) / 13), s = x / 4.4 + (rausch(x / 9, 4) - 0.5) * 2.4 + (rausch(x / 6, z / 5) - 0.5) * 0.35, u = fr(s) - 0.5, q = h1(fl(s), 77); o.w = 1; o.m = 1; o.m2 = 5; o.h = (0.25 - u * u) * 7 + (f - 0.5) * 0.5 + (k - 0.5); o.z = (t < 1.1 ? 0 : z) + 18; o.v = 0 + (q - 0.5) * 0.16 + cl(1 - t / 1.4) * 0.14 - (abs(u) > 0.43 ? 0.14 : 0); o.f = (1 - w) ** 2 * 0.7;
    }, [WAND, KLIPPE, BODEN, BODEN, BODEN, WASSER, TIEF, ...ACHAT], { amb: [0.9, 0.88, 1.02], key: 0.92, sch: 0.4, lang: 20, L: LICHT });
    mist(c, 108, HOR, 200, 7, '#1c1238', 0.9);
    // Geröll am Fuß der Wand, Stollen, Lore, Wasserfall, Kristallgruppen
    for (let i = 0; i < 26; i++) { const x = V.x + i * 12 + h1(i, 1) * 8, s = 0.34 + h1(i, 2) * 0.4; if (abs(x - FALL[0]) < 9 || abs(x - 6) < 22) continue; put(c, WALD.fels(BS, i % 3, 0, [FM2], 'hoe'), x, HOR + 3 + h1(i, 3) * 5, s, s); }
    glow(c, 0, 66, 40, '#ffb050', 0.5); put(c, fest('host', BS, stollen), 6, 93); glow(c, -2, 66, 26, '#ffc060', 0.6);
    fall(c, 0, 1);
    for (const [x, y, s, v] of [...GRUPPEN].sort((a, b) => a[1] - b[1])) { const kf = ['#a860ff', '#40dcf0', '#ff70cc', '#a860ff'][v % 4]; al(c, 0.34, () => put(c, fest('hog' + v, BS, k => gruppe(k, v)), x, y + 5 * s, s, -s * 0.7)); mist(c, x, y + 2, 20 * s, 7 * s, '#04142c', 0.6); glow(c, x, y - 16 * s, 40 * s, kf, 0.4, 36 * s); put(c, fest('hog' + v, BS, k => gruppe(k, v)), x, y, s, s); mist(c, x, y + 5 * s, 19 * s, 4 * s, '#3cc4bc', 0.35); }
    if (klein) { for (const h of C.haz) put(c, K.UFER[ID](h, 'norm'), h.x, h.y); for (const o of [...C.obst].sort((a, b) => a.y - b.y)) { const f = { boulder: () => fest('hof0' + art(o), BS, k => drusenfels(k, 0, art(o))), stalag: () => fest('hos0', BS, k => stalag(k, 0)), magnet: () => fest('hom0', BS, k => magnet(k, 0)), boomcr: () => fest('hob0', BS, k => WALD.kristall(k, 0, undefined, FM)), crackwall: () => WALD.wandbild(BS, 0, FM) }[o.kind]; if (f) { oval(c, o.x + 4, o.y + 1, 12, 4.4, SM + '0.45)'); put(c, f(), o.x, o.y); } } }
    // Tropfsteine an der Decke, vorn am dunkelsten
    for (const [x, y, s, v] of [[-14, -2, 1.05, 0], [44, -4, 0.7, 1], [78, -5, 0.44, 2], [140, -5, 0.46, 0], [178, -4, 0.76, 2], [232, -2, 1.05, 1]]) put(c, fest('hod' + v, BS, k => decke(k, v)), x, V.y + y, s, s);
    c.fillStyle = lin(c, 0, V.y, 0, V.y + 40, [0, 'rgba(6,4,20,0.5)'], [1, 'rgba(6,4,20,0)']); c.fillRect(V.x, V.y, V.w, 44); vignette(c, V, '#050418', 0.42);
  });
  const art = o => abs(Math.round(o.x)) % 3;

  // ======== Wasser ========
  // Sinterbecken: heller Kalkrand in Stufen, türkises Wasser
  K.UFER[ID] = (h, st) => spr('hou' + h.x + st, h.rx * 2 + 30, h.ry * 2 + 30, h.rx + 15, h.ry + 15, c => { const S = ACHAT[1], P = hexes(['#5a4448', '#927a70', '#c8b09a', '#f0e0c6', '#fffdf0']), Q = hexes(st === 'ice' ? ['#5a9cc4', '#8cc4e0', '#bfe6f4', '#ecfaff', '#ffffff'] : ['#063450', '#0c6078', '#1c9ca0', '#62dcc8', '#dcfff0']);
    mist(c, 2, 3, h.rx * 1.45, h.ry * 1.6, '#0c0818', 0.6); const hoch = (x, y) => { const a = Math.atan2(y / h.ry, x / h.rx), s = 1 + 0.05 * sin(a * 3 + h.x) + 0.03 * sin(a * 7), d = (hyp(x / h.rx, y / h.ry) / s - 1) * h.ry * (1 + abs(cos(a)) * 0.3), q = d / 6; if (q < 0 || q > 1.1) return [0, d, q]; const l = q * 2.2 + (rausch(cos(a) * 9 + 9, sin(a) * 9 + h.x) - 0.5) * 0.7, z = 2.6 - fl(l) * 1.1 + sin(cl(fr(l)) * PI) * 0.5 + abs(sin(a * h.rx * 0.5)) * 0.4; return [z, d, q]; };
    field(c, -h.rx - 14, -h.ry - 14, h.rx * 2 + 28, h.ry * 2 + 28, 0.35, (x, y) => { const [z, d, q] = hoch(x, y); if (q > 1.1) return [0, 0, 0, 0]; if (d < 0) { const t = cl(-d / (h.ry * 0.8)), n = rausch(x / 5, y / 3.4), m = rausch(x / 2, y / 1.4) - 0.5; return ramp(Q, 0.74 - t * 0.5 + (n - 0.5) * 0.3 + m * 0.1 - cl(1 + d / 1.6) * 0.0 - (y < 0 && d > -2.6 ? 0.24 : 0)); } const gx = (hoch(x + 0.6, y)[0] - hoch(x - 0.6, y)[0]) / 1.2, gy = (hoch(x, y + 0.6)[0] - hoch(x, y - 0.6)[0]) / 1.2, l = 1 / Math.sqrt(gx * gx + gy * gy + 1); return [...ramp(P, 0.04 + Math.max(0, gx * 0.4 + gy * 0.4 + 0.62) * l * 0.86 + (rausch(x / 1.8, y / 1.5) - 0.5) * 0.16 - q * 0.1), cl((1.1 - q) * 5)]; });
    if (st === 'ice') { const r = rng(h.x); for (let i = 0; i < 6; i++) { let x = (r() - 0.5) * h.rx, y = (r() - 0.5) * h.ry, a = r() * 6; const L = [x, y]; for (let j = 0; j < 5; j++) { a += r() - 0.5; x += cos(a) * 4; y += sin(a) * 2.4; L.push(x, y); } line(c, 'rgba(255,255,255,0.8)', 0.6, ...L); } } });
  // Wasserfall: acht Bilder als Schleife, unten Gischt
  const NW = 8, fallB = i => modell('how' + i, 2.5, k => { const w = 40, h = FALL[2] - FALL[1] + 8, cv = document.createElement('canvas'); cv.width = w * k; cv.height = Math.ceil(h * k); const c = cv.getContext('2d'), P = hexes(['#0c4c78', '#1c84ac', '#4cc4dc', '#a8f0f4', '#ffffff']); c.scale(k, k);
    field(c, 0, 0, w, h, 0.4, (x, y) => { const p = y / (h - 5), th = (y / h - i / NW) * TAU, X = x - w / 2 - (rausch(y / 12, 5) - 0.5) * 3, s = X < 0 ? 0 : 1, b = (FALL[3] / 2 - 2 + p * 3 + (rausch(y / 7 + s * 20, 8) - 0.5) * 3.4) * Math.min(1, 0.7 + Math.sqrt(Math.max(0, y) / 9) * 0.4), u = abs(X) / b, n = rausch(X / 1.1 + 40 + cos(th) * 0.8, 9 + sin(th) * 0.8), m = rausch(X / 3 + 80 + cos(th) * 1.4, 30 + sin(th) * 1.4), a = cl((1 - u + (m - 0.5) * 0.6 * p) * 4) * cl(y / 2) * cl((h - y) / 5) * 0.94; if (a <= 0) return [0, 0, 0, 0]; return [...ramp(P, 0.42 + (n - 0.5) * 1.1 + (m - 0.5) * 0.5 - cl(u - 0.6) * 0.5 + cl(1 - y / 8) * 0.3 + cl((p - 0.8) * 4) * 0.3), a]; }); return { cv, w, h, ox: w / 2, oy: 0 }; }, true);
  function fall(c, t, still) { const [x, y0, y1, w] = FALL, u = fr(up(t) * 0.9) * NW, i = fl(u), f = u - i; put(c, fallB(i), x, y0); if (!still && f > 0.04) al(c, f, () => put(c, fallB((i + 1) % NW), x, y0)); glow(c, x, y1 - 24, w * 1.8, '#40c8e8', 0.3, 44); mist(c, x, y1 + 1, w * 1.4, 6, '#c8fff8', 0.7); for (let j = 0; j < (still ? 0 : 3); j++) { const p = fr(up(t) * 0.5 + j / 3); ring(c, x, y1 + 3, 7 + p * 17, 2.4 + p * 6, A('#d8fff8', Math.round((1 - p) * 12) / 20), 0.7); mist(c, x + sin(j * 2.4) * 9, y1 - 3 - p * 9, 9 + p * 6, 6 + p * 4, '#e0ffff', 0.3 * (1 - p)); } }

  // ======== Klang der Druse ========
  const GANG = 22, takt = t => fr((t - 4) / GANG + 9) * GANG, klang = (g, t) => { const q = takt(t), d = g.hoT == null ? 99 : t - g.hoT; return Math.max(Math.min(1, q / 0.5) * cl((4.4 - q) / 3), d < 0 ? 0 : Math.min(1, d / 0.2) * cl((3.4 - d) / 2.4)); };
  const ringB = () => modell('hor', 2, k => { const w = RX * 2 + 24, h = RY * 2 + 24, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'), P = hexes(['#7a30e0', '#c070ff', '#80f0ff', '#ffffff']); c.scale(k, k); field(c, 0, 0, w, h, 0.5, (x, y) => { const q = band(x - w / 2 + MX, y - h / 2 + MY); if (q < 0) return [0, 0, 0, 0]; const s = 1 - abs(q - 0.5) * 2; return [...ramp(P, s * 0.9 + (rausch(x / 4, y / 4) - 0.5) * 0.4), cl(s * 1.6) * 0.42]; }); return { cv, w, h, ox: w / 2, oy: h / 2 }; }, true);
  // Schimmer auf dem See: Lichtnetz, sechs Bilder
  let MASKE = null; const maske = () => { if (MASKE) return MASKE; const s = 1.5, w = Math.ceil(V0.w / s), h = Math.ceil(262 / s), Hh = new Float32Array(w * (h + 20)), M = new Uint8Array(w * h), o = {}; for (let j = 0; j < h + 20; j++) for (let i = 0; i < w; i++) Hh[j * w + i] = hoehe(zelle(V0.x + (i + 0.5) * s, HOR + 4 + (j + 0.5) * s, o)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let frei = 1; for (let z = 4; z >= -18 && frei; z -= s) { const q = j + Math.round(z / s); if (q >= 0 && Hh[q * w + i] >= z) frei = 0; } M[j * w + i] = frei; } return MASKE = { s, w, h, M }; };
  const wogen = i => modell('hoz' + i, 1, () => { const { s, w, h, M } = maske(), cv = document.createElement('canvas'), a = i / 6 * TAU, u = cos(a) * 0.5, v = sin(a) * 0.5; cv.width = w; cv.height = h; const c = cv.getContext('2d'), im = c.createImageData(w, h); for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q++) { if (!M[q]) continue; const n = abs(rausch(x / 7 + u, y / 4 + v) - 0.5), m = rausch(x / 16 + 40 - v, y / 12 + u); im.data.set([120, 255, 236, 255 * cl(1 - n * 15) * cl((m - 0.34) * 2.4) * 0.5 * cl((y * s - 4) / 14)], q * 4); } c.putImageData(im, 0, 0); return { cv, w: w * s, h: h * s, ox: -V0.x, oy: -HOR - 4 }; });
  const LAKE = [[V0.x, HOR + 4, 60, 262], [198, HOR + 4, 60, 262], [18, 294, 180, 60]];
  const strahl = () => spr('hol', 200, 300, 100, 0, c => { field(c, -100, 0, 200, 300, 1.4, (x, y) => { const q = y / 300, u = (x + 12 - q * 16) / (15 + q * 62), b = rausch(u * 3.1 + 20, 4) * 0.6 + rausch(u * 9 + 50, 8) * 0.55; return [255, 236 - q * 20, 214 + q * 34, cl(1 - u * u) ** 1.5 * cl(b * 1.9 - 0.42) * cl(y / 26) * (1 - q) ** 0.8 * 0.6]; }); });
  K.LI[ID] = [[-2, 66, 34, '#ffb050', 0.4, 1], ...GRUPPEN.map(([x, y, s, v]) => [x, y - 18 * s, 34 * s, ['#a860ff', '#40dcf0', '#ff70cc', '#a860ff'][v % 4], 0.3])];
  K.WARM[ID] = S => [...Array.from({ length: NW }, (_, i) => () => fallB(i)), ringB, ...Array.from({ length: 6 }, (_, i) => () => { neu(); wogen(i); }), ...[0, 1, 2].flatMap(v => [0, 1].map(s => () => fest('hof' + s + v, S, k => drusenfels(k, s, v)))), ...[0, 1].flatMap(s => [() => fest('hos' + s, S, k => stalag(k, s)), () => fest('hom' + s, S, k => magnet(k, s))]), () => fest('hoa', S, fallstein), ...[0, 1, 2, 3].map(v => () => fest('hoq' + v, S, k => schwebe(k, v))), () => fest('holo', S, lore)];

  // ======== Objekte ========
  ersetze(ID, {
    boulder(g, c, o, x, y, t) { if (o.bare) { put(c, WALD.fels(sk(g), art(o), stufe(o), [FM], 'hoe'), x, y); return 19; } const st = stufe(o), v = art(o); if (st) glow(c, x, y - 7, 20, '#b060ff', 0.5 + 0.1 * sin(t * 3)); put(c, fest('hof' + st + v, sk(g), k => drusenfels(k, st, v)), x, y); const q = fr(up(t) * 0.3 + h1(o.x)); if (q < 0.2) glow(c, x + 1, y - 9, st ? 9 : 5, '#f0d0ff', sin(q * 5 * PI)); return 19; },
    stalag(g, c, o, x, y) { const st = stufe(o); put(c, fest('hos' + st, sk(g), k => stalag(k, st)), x, y); return st ? 18 : 30; },
    magnet(g, c, o, x, y, t) { const st = stufe(o), an = o.act > t; if (an) for (let i = 0; i < 3; i++) { const r = 78 * (1 - fr(up(t) * 1.6 + i / 3)); ring(c, x, y - 2, r, r * 0.75, A(i % 2 ? '#ff6a6a' : '#6a9aff', Math.round((0.75 - r / 130) * 20) / 20), 1); } glow(c, x - 7, y - 11, 17, '#ff5068', an ? 0.8 : 0.3); glow(c, x + 7, y - 11, 17, '#5090ff', an ? 0.8 : 0.34);
      const teil = vorn => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * (an ? 2.6 : 0.5), z = sin(a); if (z > 0 !== vorn) continue; const u = x + cos(a) * (18 + (i % 3) * 2), v = y - 10 + z * 6 + sin(t * 1.4 + i * 2) * 2.4; put(c, spr('hosp' + i % 3, 8, 8, 4, 4, c => { poly(c, [-2, 1, -0.6, -2, 2, -0.8, 1.2, 1.8], '#343a4c'); poly(c, [-2, 1, -0.6, -2, 0.4, 0], '#a0a8bc'); }), u, v, 0.7 + (i % 3) * 0.25, 0.7 + (i % 3) * 0.25, a + i); } };
      teil(false); put(c, fest('hom' + st, sk(g), k => magnet(k, st)), x, y); teil(true); if (st) riss(c, x, y - 3, 13, 0.8); return 26; }
  });
  const schatten = q => spr('hosch' + q, 80, 40, 24, 16, c => { const L = q === 'stalag' ? [[3, 1.6, 12, 5], [12, 4, 9, 3.6], [20, 6, 6, 2.4]] : q === 'crackwall' ? [[4, 2, 22, 7], [16, 4, 16, 6]] : [[3, 2, 14, 6], [11, 4, 11, 5]]; for (const [x, y, a, b] of L) mist(c, x, y, a * 1.35, b * 1.45, '#08061a', 0.5); });

  // ======== bewegter Teil ========
  const TROPF = [[36, 128], [70, 246], [150, 130], [184, 232], [112, 280], [22, 214]];
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const li = g.lite, e = klang(g, t), T = up(t);
    glow(c, GX, GY, 66 + e * 26, '#a050ff', 0.2 + 0.05 * sin(t * 1.3) + e * 0.4, 52 + e * 18); if (e > 0.02) glow(c, GX, GY + 14, 48, '#ffd0ff', e * 0.5, 36);
    for (let i = 0; i < 9; i++) { const w = T * 0.35 + i / 9, p = fr(w), s = fl(w); if (p > 0.3) continue; const a = h1(i, s) * TAU, r = 0.2 + h1(s, i) * 0.42, k = sin(p / 0.3 * PI), x = GX + cos(a) * GRX * r, y = GY + sin(a) * GRY * r; glow(c, x, y, 5 + e * 4, '#ffffff', k); line(c, A('#ffffff', Math.round(k * 16) / 20), 0.4, x - 4 * k, y, x + 4 * k, y); line(c, A('#ffffff', Math.round(k * 16) / 20), 0.4, x, y - 4 * k, x, y + 4 * k); }
    fall(c, t, 0); al(c, 0.8 + 0.2 * sin(t * 0.5), () => put(c, strahl(), 112, V.y));
    { const u = T / 1.5, i = fl(u) % 6, f = fr(u), a = wogen(i), b = wogen((i + 1) % 6); c.save(); c.globalCompositeOperation = 'lighter'; const o = c.globalAlpha; for (const [q, v] of [[a, 1 - f], [b, f]]) if (q) { c.globalAlpha = o * v * (0.62 + e * 0.38); for (const [x, y, w, h] of LAKE) c.drawImage(q.cv, (x - V0.x) / 1.5, (y - HOR - 4) / 1.5, w / 1.5, h / 1.5, x, y, w, h); } c.restore(); }
    // Licht läuft vom hinteren Rand des Rings nach vorn
    if (e > 0.02) { const m = ringB(), q = Math.min(1, (g.hoT != null && t - g.hoT < 4 && t >= g.hoT ? t - g.hoT : takt(t)) / 1.5), h = (RY * 2 + 24) * q; c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.rect(MX - RX - 12, MY - RY - 12, RX * 2 + 24, h); c.clip(); c.globalAlpha *= e; put(c, m, MX, MY); c.restore(); }
    for (let i = 0; i < 2; i++) { const a = t * 0.35 + i * PI, x = MX + cos(a) * RX, y = MY + sin(a) * RY; glow(c, x, y, 9, '#e8c8ff', 0.5); }
    // schwebende Brocken
    for (const [i, [x, y, s, v]] of SCHWEBE.entries()) { const z = 13 + sin(t * 0.8 + i * 1.9) * 3 + e * 7; oval(c, x, y + 4, 9 * s, 3 * s, SM + '0.4)'); glow(c, x, y - z + 8 * s, 13 * s, '#60a0ff', 0.3 + e * 0.4, 7 * s); put(c, fest('hoq' + v, sk(g), k => schwebe(k, v)), x, y - z, s, s, sin(t * 0.5 + i) * 0.09); }
    for (const [i, [x, y]] of TROPF.entries()) { const p = fr(T * 0.24 + i * 0.29); if (p < 0.22) { const q = p / 0.22, v = V.y + 26 + q * q * (y - V.y - 26); line(c, 'rgba(180,240,255,0.8)', 0.6, x, v, x, v + 3.4); } else if (p < 0.4) { const q = (p - 0.22) / 0.18; ring(c, x, y + 3, 1 + q * 6, 0.6 + q * 3, A('#c8f8ff', Math.round((1 - q) * 12) / 20), 0.5); } }
    put(c, schatten('lore'), 30, 92, 0.7); put(c, fest('holo', sk(g), lore), 31, 92, 0.8, 0.8);
    for (const o of g.sim.rocks) if (o.hp > 0 && ['boulder', 'stalag', 'magnet'].includes(o.kind)) put(c, schatten(o.kind), o.x, o.y);
  };
  K.OBER[ID] = (g, c, t, V) => { W.malen(g, c, t); if (K.brkMalen) K.brkMalen(g, c, t); const e = klang(g, t);
    for (let i = 0; i < (g.lite ? 8 : 22); i++) { const p = up(t) * (0.03 + h1(i, 2) * 0.03) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + h1(i, n) * V.w + sin(t * 0.6 + i) * 9, y = V.y + V.h - 10 - q * 330; glow(c, x, y, (i % 4 ? 1.6 : 2.8) * (1 + e * 0.6), ['#d8a8ff', '#a0fff0', '#fff0d0'][i % 3], 0.8 * sin(q * PI)); } }; // Kristallstaub

  // Beben: Tropfsteine fallen von der Decke
  K.EINSCHLAG[ID] = (g, c, d, t) => { if (d.kind !== 'rock') return false; const q = cl(1 - (d.t1 - t) / 0.45); if (q <= 0) return true; const y = d.y - 26 - 230 * (1 - q * q); put(c, fest('hoa', sk(g), fallstein), d.x, y, 1.1, 1.1); return true; };
  K.SPLITTER[ID] = i => spr('hospl' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8, P = [FM.P, DS.P, AME, FM.P][i % 4]; poly(c, [-s, s * 0.6, -s * 0.3, -s, s, -s * 0.2, s * 0.5, s * 0.8], P[1]); poly(c, [-s, s * 0.6, -s * 0.3, -s, s * 0.3, -s * 0.1, 0, s * 0.7], P[3]); });
  const STAUB = ['#4a3a4a', '#8c7470', '#ccb4a0'];
  K.FX[ID] = (g, ev) => { const { x, y } = ev; // true = hier fertig
    if (ev.v === 'event' && ev.k === 'quake') { g.hoT = g.sim.t; return false; }
    if (ev.v === 'impact' && ev.kind === 'rock') { W.fx(g, 'staub', x, y + 2, 13, 0, STAUB); W.wackel(g, 0.18, 2.4); g.decal('fighting', x, y + 2, 10, 5); if (K.truemmer) K.truemmer(g, x, y, 10, 1); return true; }
    return false; };

  // Fortsetzung über dem oberen Bildschirmrand: nur dunkler Fels, sonst stünde die Druse dort auf dem Kopf
  let RBD = null; (K.RAND = K.RAND || {})[ID] = a => { if (RBD && RBD.von === a.bg) return RBD; const V = a.view, mal = ohne => { const cv = document.createElement('canvas'); cv.width = a.bg.width; cv.height = a.bg.height; const c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); if (ohne) { c.scale(cv.width / V.w, cv.height / V.h); c.translate(-V.x, -V.y); c.fillStyle = lin(c, 0, V.y, 0, HOR, [0, 'rgba(12,8,30,0)'], [0.16, 'rgba(12,8,30,0.96)'], [0.8, 'rgba(12,8,30,0.96)'], [1, 'rgba(12,8,30,0)']); c.fillRect(V.x, V.y, V.w, V.h); } return cv; }; RBD = mal(false); RBD.spiegel = mal(true); RBD.von = a.bg; return RBD; };
})(typeof self !== 'undefined' ? self : this);
