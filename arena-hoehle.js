// Felsenhöhle (neu gemalt, Wunsch von Jan: aktueller Grafikstil, eigener Charakter, soll sich wie eine Arena anfühlen, im Aufbau ähnlich bleiben).
// Mitten im Berg liegt eine aufgebrochene Riesendruse: Achatbänder, darin mannshohe Amethyste. In den runden Kampfplatz davor ist ein Ring aus poliertem Achat eingelassen, außen herum fährt die alte Minenbahn als Abgrenzung (Wunsch von Jan, ebenso: kein Wasser, nichts Kantiges).
// Links und rechts die beiden Stollen, dazwischen rollen die Loren. Alle 22 s klingt die Druse auf und das Licht läuft durch den Ring. Bahn und Licht sind nur Optik. Aufbau, Werte und Regeln stehen in arenas.js. Keine Tiere (Wunsch von Jan).
// Anregungen, nichts kopiert: Höhle der Kristalle in Naica, Pulpí-Geode, Achatscheiben aus Idar-Oberstein, Grubenbahnen.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, rad, oval, glow, mist, spr, put, al, bolt } = K;
  const D = root.ArenaHD2, { field, ramp, hexes, cells, vignette, arena, poly, inP } = D, { line, ring } = K.DORF, W = K.WFX, { Bau, brocken, modell, neu, prisma } = K.BAU;
  const { karte, rausch, raster, fest, ersetze, stufe, sk, riss, zylinder, WALD } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'cave', C = ARENAS[ID], F = C.feet.p, V0 = C.view, SM = 'rgba(8,6,26,';
  // ======== Farben: warmer Fels, Amethyst ========
  const BODEN = ['#2a1e2e', '#5a4448', '#91745f', '#c4a582', '#f4deb4'], KLIPPE = ['#1a1226', '#3c2c40', '#66505a', '#9c8078', '#dcbea0'], WAND = ['#0e0a20', '#231b3a', '#423456', '#6e5a74', '#b096a0'], SCHOTTER = ['#1c1624', '#443a46', '#786c70', '#b0a298', '#ecdcc4'];
  const AME = ['#2c0c5c', '#5e22ae', '#9c50ea', '#d6a2ff', '#fff2ff'], ROSA = ['#560c4c', '#a42a86', '#e664ba', '#ffb8e4', '#fff4fc'], TUERK = ['#06304e', '#0e6a96', '#2eb6d4', '#98f0f0', '#f4ffff'];
  const ACHAT = [['#1c1030', '#3a2458', '#5c3e86', '#8a68b8', '#c4a8e8'], ['#5a4440', '#96786a', '#ccae96', '#f0dcc4', '#fffaf0'], ['#0c3440', '#1c6468', '#3a9c96', '#86d4c4', '#e0fff4'], ['#4a1840', '#863470', '#c060a4', '#eaa0d0', '#fff0fa'], ['#5c5a78', '#8c8cae', '#c0c2dc', '#e8ecfa', '#ffffff']];
  const FM = { P: ['#1c1426', '#42323f', '#725a5c', '#aa9080', '#e8d0b0'], rau: 0.42 }, FM2 = { P: WAND, rau: 0.4 }, HOLZ = { P: ['#1e100c', '#4c2c1c', '#825434', '#b98452', '#eec48c'], rau: 0.34 }, EISEN = { P: ['#141822', '#343a4c', '#646c84', '#a0a8bc', '#eef2fc'], rau: 0.18 }, GOLD = { P: ['#6a3c08', '#b87814', '#f0b434', '#ffe28a', '#fffbe4'] };
  const HOR = 90, MX = 108, MY = 197, RX = 80, RY = 62, RB = 8.4; // Uferlinie hinten, Kampfring
  const GX = 108, GY = 26, GRX = 68, GRY = 50; // Druse

  // ======== Boden ========
  const PL = cells(29), zelle = (x, y, o) => { const [d, id] = PL(x / 21 + (rausch(x / 13, y / 10) - 0.5) * 0.5 + (rausch(x / 3.4, y / 3) - 0.5) * 0.09, y / 14.6 + (rausch(x / 12 + 30, y / 11) - 0.5) * 0.5 + (rausch(x / 3 + 9, y / 3.2) - 0.5) * 0.09); o.e = d * 14; o.id = id; o.x = x; o.y = y; return o; };
  const abst = (x, y) => { let d = 1e9; for (let i = 0; i < F.length; i++) { const [a, b] = F[i], [e, f] = F[(i + 1) % F.length], vx = e - a, vy = f - b, t = cl(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy)); d = Math.min(d, hyp(a + vx * t - x, b + vy * t - y)); } return inP(F, x, y) ? d : -d; }; // innen positiv
  let AB = null; const abst2 = (x, y) => { if (!AB) AB = raster({ x: V0.x, y: 60, w: V0.w, h: 310 }, abst, 3); return AB(x, y); };
  // ======== Minenbahn: aus dem linken Stollen außen um den Kampfplatz in den rechten ========
  const TOR = [[4, 93], [212, 93]], BAHN = (() => { const L = [[4, 82], [3, 94]]; for (let i = 0; i <= 40; i++) { const a = PI + 0.5 - i / 40 * (PI + 1), f = v => Math.sign(v) * abs(v) ** (2 / 2.3), x = 107.5 + 130 * f(cos(a)), y = 194 + 121 * f(sin(a)); L.push([x, y]); } L.push([213, 94], [212, 82]);
    for (let k = 0; k < 3; k++) for (let i = 1; i < L.length - 1; i++) L[i] = [0, 1].map(j => (L[i - 1][j] + L[i][j] * 2 + L[i + 1][j]) / 4); // Übergang zum Stollen glätten
    const P = [[...L[0], 0]]; let s = 0; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [x, y] = L[i], l = hyp(x - a, (y - b) / 0.8), n = Math.max(1, Math.round(l / 1.5)); for (let j = 1; j <= n; j++) P.push([a + (x - a) * j / n, b + (y - b) * j / n, s + l * j / n]); s += l; } return P; })(), BL = BAHN[BAHN.length - 1][2];
  // Punkt und Richtung nach Strecke
  const ort = s => { let a = 0, b = BAHN.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (BAHN[m][2] <= s) a = m; else b = m; } const p = BAHN[a], q = BAHN[b], f = cl((s - p[2]) / (q[2] - p[2] || 1)), u = BAHN[Math.max(0, a - 2)], v = BAHN[Math.min(BAHN.length - 1, b + 2)]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, Math.atan2((v[1] - u[1]) / 0.8, v[0] - u[0])]; };
  let GF = null; const gleis = (x, y) => { if (!GF) GF = raster({ x: V0.x, y: 70, w: V0.w, h: 300 }, (x, y) => { let m = 99; for (const [a, b] of BAHN) { const d = hyp(x - a, (y - b) / 0.86); if (d < m) m = d; } return m; }, 2); return GF(x, y); };
  // Ring: 0 bis 1 quer durch das Achatband, sonst -1. Ring, Mittellinie und Mittelkreis
  const band = (x, y) => { const w = (rausch(x / 9 + 50, y / 8) - 0.5) * 1.5, u = (x - MX) / RX, v = (y - MY) / RY, r = hyp(u, v), d = (r - 1) * (RX * RY) / hyp(RY * u, RX * v) * r + w; if (abs(d) < RB / 2) return d / RB + 0.5; const e = hyp((x - MX) / 21, (y - MY) / 16.3), q = (e - 1) * 17 + w * 0.7; if (abs(q) < 2.7) return q / 5.4 + 0.5; if (e > 1 && r < 1 && abs(y - MY + w * 0.8) < 2.3) return (y - MY + w * 0.8) / 4.6 + 0.5; return -1; };
  const LAGE = [0, 1, 1, 2, 1, 4, 3, 1, 2, 0], achat = (q, x, y) => { const n = LAGE.length, v = cl(q + (rausch(x / 5 + 70, y / 4) - 0.5) * 0.16, 0, 0.999) * n, i = fl(v); return [LAGE[i], LAGE[Math.min(n - 1, i + 1)], cl((v - i - 0.72) / 0.28)]; };

  // ======== Druse in der Rückwand ========
  // Abstand vom Rand der Druse: 1 = Rand der Achatbänder, 0 = Mitte
  const druse = (x, y) => { const a = Math.atan2((y - GY) / GRY, (x - GX) / GRX); return hyp((x - GX) / GRX, (y - GY) / GRY) / (1 + 0.035 * sin(a * 3 + 1) + 0.03 * sin(a * 5 + 0.6) + (rausch(cos(a) * 3 + 20, sin(a) * 3 + 20) - 0.5) * 0.2); };
  const Q1 = cells(43), Q2 = cells(7), KN = 0.77; // KN: innerhalb davon Kristalle
  const LAMPEN = [[-33, 184], [250, 184], [-8, 322], [224, 322]];
  const LICHT = [[GX, GY + 26, 30, 150, [0.92, 0.5, 1.3], 0.5], [GX, 100, 26, 130, [0.8, 0.42, 1.2], 0.5], [0, 70, 14, 62, [1.3, 0.8, 0.32], 0.9], [216, 70, 14, 62, [1.3, 0.8, 0.32], 0.9], [108, 178, 60, 110, [1.1, 0.96, 0.78], 0.34], ...LAMPEN.map(([x, y]) => [x, y, 18, 62, [1.3, 0.8, 0.34], 0.75]), ...[[-34, 140, 0], [250, 140, 1], [108, 350, 1], [40, 344, 0], [176, 344, 0]].map(([x, y, k]) => [x, y, 12, 56, k ? [0.25, 0.9, 1.1] : [0.9, 0.4, 1.2], 0.4])];
  // Sintersäulen neben der Druse: [x, halbe Breite in der Mitte], unten und oben breiter
  const SAEULE = [[-32, 9], [38, 6.4], [180, 7], [248, 9]], saeule = (x, y) => { let m = null; for (const [a, b] of SAEULE) { const q = abs(y - 22) / 70, w = b * (0.8 + q * q * 1.3 + (rausch(y / 7, a) - 0.5) * 0.36 + 0.07 * sin(y * 0.9 + a)), u = (x - a - (rausch(y / 26, a + 9) - 0.5) * 7) / w; if (abs(u) < 1 && (!m || w > m[1])) m = [u, w, a]; } return m; };
  function wand(c, V, klein) {
    karte(c, { x: V.x, y: V.y, w: V.w, h: HOR + 12 - V.y }, klein ? 1.8 : 0.5, (x, y, o) => {
      const r = druse(x, y), g = rausch(x / 24 + 3, y / 20), k = rausch(x / 6, y / 5), f = rausch(x / 1.7, y / 1.5); o.w = 1; o.z = 0;
      if (r < 1) { const q = (1 - r) / (1 - KN), n = (rausch(x / 4, y / 4) - 0.5) * 0.12;
        if (q < 1) { const v = (q + (g - 0.5) * 0.3 + (k - 0.5) * 0.14) * 9, i = fl(v), L = [1, 0, 4, 2, 1, 2, 4, 3, 0, 3, 4, 3]; o.m = L[(i + 24) % 12] + 3; o.m2 = L[(i + 25) % 12] + 3; o.f = cl((fr(v) - 0.7) / 0.3); o.h = -q * q * 7 + (f - 0.5) * 0.3; o.v = 0.06 - q * 0.05 + n - cl(1 - q / 0.07) * 0.2; o.z = -4; return; }
        const [d, id, u, w] = Q2(x / 5, y / 5); o.m = 8; o.h = -8 + ((h1(fl(id * 999), 1) - 0.5) * u + (h1(fl(id * 999), 2) - 0.5) * w) * 22; o.v = -0.12 + r * 0.26 + (id - 0.5) * 0.2 - cl(1 - d / 0.08) * 0.1; o.z = -9; return; }
      const su = saeule(x, y); if (su && r > 1.02) { const [u, w, a] = su, z = Math.sqrt(1 - u * u), fa = rausch(u * 2.2 + a, y / 30), yy = y / 11 + a + (1 - z) * 0.5 + (rausch(u * 1.5 + a, y / 19) - 0.5) * 1.6, fy = fr(yy), wu = Math.sqrt(sin(fy ** 0.7 * PI)); o.m = 9 + 2; o.m2 = 1; o.f = cl(abs(u) * 0.8 - 0.2); o.h = z * w * 0.85 + (fa - 0.5) * 1.6 + wu * 3 + (f - 0.5) * 0.3; o.z = 10 + z * 4; o.v = -0.12 + (fa - 0.5) * 0.16 + (h1(fl(yy), 7) - 0.5) * 0.08 - (1 - wu) * 0.12 - cl((-16 - y) / 34) * 0.2; return; }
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
  const stollen = (k, yaw) => { const b = new Bau(64, 66, 32, 56, k, yaw); b.kiste(0, 18, -5, 15, 18, 2, 1); for (const s of [-1, 1]) { b.kiste(s * 15.4, 18, 0, 2.5, 18.6, 2.6, 0, s * 0.03); for (const y of [7, 27]) b.kiste(s * 15.4, y, 0, 2.8, 1, 2.9, 2); b.kette([[s * 14, 27, 1, 1.4], [s * 6, 36, 1, 1.3]], 0, 0.02, 0.2); } b.kiste(0, 38.6, 0, 21, 2.7, 3.2, 0, 0.06); b.kiste(0, 43, -1, 18, 1.7, 2.6, 0, -0.04);
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, r = 5 + h1(i, 4) * 3; b.klotz(s * (22 + h1(i, 2) * 3), 3 + i * 4.6, -4, brocken(i + 81, r), r * 1.3, 3); } for (let i = 0; i < 6; i++) b.klotz(-18 + i * 7.2, 48 + h1(i, 6) * 2, -4, brocken(i + 95, 5.4), 7, 3);
    b.kette([[-9, 37, 3, 0.35], [-9, 32, 4, 0.35]], 2); b.kiste(-9, 29.4, 4, 1.9, 2.6, 1.9, 4, 0.2); b.dach(-9, 32, 4, 2.7, 1.8, 2); return b.bild([HOLZ, { P: ['#020208', '#060412', '#0c081c', '#120e26', '#181230'] }, EISEN, FM2, { P: ['#e8902c', '#ffbe50', '#ffe08a', '#fff4c4', '#ffffff'], glut: true }], 41); };
  const NLO = 16, lore = (k, yaw, v) => { const b = new Bau(40, 42, 20, 32, k, yaw); b.klotz(0, 9, 0, [[0, 1, 0, 5.4], [0, -1, 0, 5], [1, -0.22, 0, 9.4], [-1, -0.22, 0, 9.4], [0, -0.22, 1, 6.6], [0, -0.22, -1, 6.6]], 16, 0); for (const s of [-1, 1]) { b.kiste(0, 14, s * 7.6, 10.6, 0.8, 0.8, 0, 0.12); b.kiste(s * 10.6, 14, 0, 0.8, 0.8, 7.8, 0, 0.12); for (const x of [-5.6, 5.6]) { zylinder(b, x, 0, 0.1, 0, 0.1, 0.1, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.kugel(x + cos(a) * 2, 2.4 + sin(a) * 2, s * 7, 0.8, 0, 0.05); } b.kugel(x, 2.4, s * 7.4, 0.9, 0, 0.2); } } for (let i = 0; i < 11; i++) { const w = i * 2.4, q = Math.sqrt(i / 11) * 7; prisma(b, cos(w) * q, 12.4, sin(w) * q * 0.7, cos(w) * 0.5 * q / 7, 1, sin(w) * 0.4, 2, 6.4 + h1(i, 3) * 5 - q * 0.4, 3, 1, (h1(i, 5) - 0.5) * 0.1, i); } b.kiste(0, 3.6, 0, 8.4, 0.9, 5.4, 0, -0.1); return b.bild([{ P: v ? ['#1c1210', '#54301e', '#8c5634', '#c48c5c', '#f4d0a0'] : EISEN.P, rau: 0.24 }, v ? { P: AME } : GOLD], 51); };
  const loreB = (i, v, S) => fest('holo' + i + v, S, k => lore(k, -i / NLO * PI, v));
  const laterne = k => { const b = new Bau(24, 44, 12, 38, k, 0.3); b.kette([[0, 0, 0, 1.3], [0.4, 28, 0, 1.1]], 0); b.kette([[0.4, 27, 0, 0.9], [6, 29, 1, 0.8]], 0, 0.04); b.kette([[6, 28.6, 1, 0.3], [6, 26, 1, 0.3]], 1); b.kiste(6, 23, 1, 1.8, 2.5, 1.8, 2, 0.2); b.dach(6, 25.6, 1, 2.6, 1.8, 1); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU, r = 2 + h1(i, 8); b.klotz(cos(w) * 3.2, 0.6, sin(w) * 3, brocken(i + 31, r), r * 1.3, 3); } return b.bild([HOLZ, EISEN, { P: ['#e8902c', '#ffbe50', '#ffe08a', '#fff4c4', '#ffffff'], glut: true }, FM2], 44); };

  // Lage der Kristallgruppen: [x, y, Größe, Art]
  const GRUPPEN = [[-35, 146, 0.86, 0], [251, 146, 0.86, 1], [-36, 232, 0.7, 1], [252, 236, 0.76, 0], [-34, 290, 0.84, 2], [250, 296, 0.84, 3], [28, 345, 0.62, 0], [186, 346, 0.62, 2], [108, 350, 0.5, 1]];

  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.8 : 0.5, Y1 = V.y + V.h; wand(c, V, klein);
    glow(c, GX, GY + 4, 62, '#b060ff', 0.75, 46); put(c, fest('hoi', BS, innen), GX, GY); glow(c, GX, GY - 2, 46, '#c070ff', 0.6, 36);
    // ---- Kampfplatz, Schotterbett der Bahn, außen buckliger Höhlenboden ----
    const o1 = {}, q1 = cells(11), q2 = cells(19);
    karte(c, { x: V.x, y: HOR - 2, w: V.w, h: Y1 - HOR + 2 }, res, (x, y, o) => {
      const g = rausch(x / 26 + 3, y / 20), k = rausch(x / 6, y / 5), f = rausch(x / 1.7, y / 1.5), rand = abst2(x, y) + (g - 0.5) * 1.5, gl = gleis(x, y) + (k - 0.5) * 2.4; zelle(x, y, o1); const e = o1.e, id = o1.id;
      if (gl < 9.5) { const [d, i] = q1(x / 2.5, y / 2), b = cl((9.5 - gl) / 3); o.m = 3; o.m2 = 1; o.f = cl(i * 0.8 - 0.3); o.h = b * 1.6 + Math.sqrt(cl(d * 2.4)) * 1.1; o.v = -0.13 + (i - 0.5) * 0.26 - cl(1 - d / 0.14) * 0.16; return; }
      if (rand > -4) { const q = band(x, y);
        if (q >= 0) { const [a, b, u] = achat(q, x, y), kt = Math.min(q, 1 - q); o.m = 4 + a; o.m2 = 4 + b; o.f = u; o.h = -0.5 + Math.sqrt(cl(kt * 8)) * 0.9 + (f - 0.5) * 0.12; o.v = -0.06 + (g - 0.5) * 0.2 + (k - 0.5) * 0.1 - cl(1 - kt / 0.1) * 0.16 + cl(1 - abs(fr((x + y * 0.6) / 46) - 0.5) * 14) * 0.12; return; }
        // runde Bordkante aus Sinter, sonst ausgetretene Steinplatten mit weichen Fugen
        const bord = cl(1 - abs(rand - 1) / 4), nz = cl(e / 2.4), fuge = cl((0.8 - e) / 0.7) * (1 - bord), mitte = cl(1 - hyp((x - MX) / RX, (y - MY) / RY));
        o.m = 2; o.m2 = 1; o.f = cl((id - 0.55) * 1.1) * (1 - bord); o.h = Math.sqrt(nz) * 1.3 * (1 - bord) + sin(bord * PI / 2) * 3.4 + (id - 0.5) * 0.5 * (1 - bord) + (k - 0.5) * 1.3 + (g - 0.5) * 1.6 + (f - 0.5) * 0.3; o.v = -0.07 + (id - 0.5) * 0.15 * (1 - bord) + (g - 0.5) * 0.14 + (k - 0.5) * 0.08 - fuge * 0.3 + mitte * 0.05 + bord * 0.05; return; }
      // Höhlenboden: weiche Buckel, zum Bildrand hin höher und dunkler
      const aus = cl((gl - 9.5) / 16) * (rand < 0 ? 1 : 0), [d, i] = q2(x / 19 + (g - 0.5) * 0.8, y / 13 + (k - 0.5) * 0.25), kuppe = sin(cl(d * 1.5) * PI / 2); o.m = 0; o.m2 = 1; o.f = cl(0.75 - aus * 0.4 + (g - 0.5)); o.h = aus * 5 + kuppe * (2.4 + aus * 4 * i) + (k - 0.5) * 1.4 + (f - 0.5) * 0.4; o.v = 0.02 - aus * 0.05 + (i - 0.5) * 0.14 - cl(1 - d / 0.3) * 0.09;
    }, [WAND, KLIPPE, BODEN, SCHOTTER, ...ACHAT], { amb: [0.9, 0.88, 1.02], key: 0.92, sch: 0.36, lang: 12, L: LICHT });
    mist(c, 108, HOR, 200, 7, '#1c1238', 0.9);
    // Geröll am Fuß der Wand, Gleise, Stollen, Laternen, Kristallgruppen
    for (let i = 0; i < 26; i++) { const x = V.x + i * 12 + h1(i, 1) * 8, s = 0.34 + h1(i, 2) * 0.4; if (TOR.some(q => abs(x - q[0]) < 22)) continue; put(c, WALD.fels(BS, i % 3, 0, [FM2], 'hoe'), x, HOR + 3 + h1(i, 3) * 5, s, s); }
    for (const [i, [x, y]] of TOR.entries()) { glow(c, x, y - 27, 40, '#ffb050', 0.5); put(c, fest('host' + i, BS, k => stollen(k, i ? -0.16 : 0.16)), x, y); glow(c, x - 7, y - 27, 26, '#ffc060', 0.6); }
    schienen(c);
    for (const [x, y, s, v] of [...GRUPPEN.map(q => [...q]), ...LAMPEN.map(([x, y]) => [x, y, 1, -1])].sort((a, b) => a[1] - b[1])) { if (v < 0) { mist(c, x + 3, y + 1, 12, 5, '#08061a', 0.6); put(c, fest('hola', BS, laterne), x, y); glow(c, x + 6, y - 21, 22, '#ffb850', 0.7); continue; } const kf = ['#a860ff', '#40dcf0', '#ff70cc', '#a860ff'][v % 4]; mist(c, x + 4, y + 2, 24 * s, 9 * s, '#08061a', 0.7); glow(c, x, y - 16 * s, 40 * s, kf, 0.4, 36 * s); put(c, fest('hog' + v, BS, k => gruppe(k, v)), x, y, s, s); glow(c, x, y + 3 * s, 24 * s, kf, 0.3, 8 * s); }
    if (klein) { for (const [d, v] of [[0.36, 0], [0.4, 1]]) { const [x, y, a] = ort(BL * d); wagen(c, x, y, a, v, BS); } for (const o of [...C.obst].sort((a, b) => a.y - b.y)) { const f = { boulder: () => fest('hof0' + art(o), BS, k => drusenfels(k, 0, art(o))), stalag: () => fest('hos0', BS, k => stalag(k, 0)), magnet: () => fest('hom0', BS, k => magnet(k, 0)), boomcr: () => fest('hob0', BS, k => WALD.kristall(k, 0, undefined, FM)), crackwall: () => WALD.wandbild(BS, 0, FM) }[o.kind]; if (f) { oval(c, o.x + 4, o.y + 1, 12, 4.4, SM + '0.45)'); put(c, f(), o.x, o.y); } } }
    // Tropfsteine an der Decke, vorn am dunkelsten
    for (const [x, y, s, v] of [[-14, -2, 1.05, 0], [44, -4, 0.7, 1], [78, -5, 0.44, 2], [140, -5, 0.46, 0], [178, -4, 0.76, 2], [232, -2, 1.05, 1]]) put(c, fest('hod' + v, BS, k => decke(k, v)), x, V.y + y, s, s);
    c.fillStyle = lin(c, 0, V.y, 0, V.y + 40, [0, 'rgba(6,4,20,0.5)'], [1, 'rgba(6,4,20,0)']); c.fillRect(V.x, V.y, V.w, 44); vignette(c, V, '#050418', 0.42);
  });
  const art = o => abs(Math.round(o.x)) % 3;

  // ======== Bahn: Schwellen, Schienen, Loren ========
  function schienen(c) { c.save(); c.lineCap = 'butt'; c.lineJoin = 'round'; const G = 4.3, n = Math.floor((BL - 14) / 6.2); // Gleis liegt in der Bodenebene: quer in y gestaucht
    for (let i = 0; i <= n; i++) { const [x, y, a] = ort(12 + i * 6.2), qx = -sin(a), qy = cos(a) * 0.8, l = 7.4 + h1(i, 5) * 0.9, w = (h1(i, 6) - 0.5) * 0.5; if (y < 92) continue; const L = (dx, dy, f, b) => { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(x - qx * l + w + dx, y - qy * l + dy); c.lineTo(x + qx * l - w + dx, y + qy * l + dy); c.stroke(); }; L(0.7, 1, 'rgba(10,6,20,0.6)', 3.2); L(0, 0.3, '#3a2218', 2.9); L(0, -0.2, ['#7a4e30', '#8a5a38', '#6c452c'][i % 3], 2.3); L(-0.2, -0.8, '#b98858', 0.6); }
    for (const s of [-1, 1]) for (const [dx, dy, f, b] of [[0.9, 1.1, 'rgba(10,6,20,0.55)', 1.8], [0, 0, '#2c3040', 1.9], [0, -0.6, '#7c86a0', 1.3], [-0.1, -0.9, '#e4ecfa', 0.5]]) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); let an = 0; for (let q = 0; q <= BL; q += 2) { const [x, y, a] = ort(q); if (y < 91) continue; const u = x - sin(a) * G * s + dx, v = y + cos(a) * 0.8 * G * s + dy; an ? c.lineTo(u, v) : c.moveTo(u, v); an = 1; } c.stroke(); } c.restore(); }
  function wagen(c, x, y, a, v, S) { const q = fr(a / PI + 9) * NLO, i = Math.round(q) % NLO; mist(c, x + 2, y + 1, 13, 6.4, '#08061a', 0.75); put(c, loreB(i, v, S), x, y, 0.92, 0.92); }
  // Zug: vier Loren rollen von Stollen zu Stollen, mal hin, mal zurück; dazwischen kurze Pause
  const NZ = 4, ABST = 23, TEMPO = 34, FAHRT = (BL + NZ * ABST) / TEMPO + 3, zug = t => { const w = up(t) / FAHRT + 0.25, r = fl(w) % 2, s = fr(w) * FAHRT * TEMPO, L = []; for (let i = 0; i < NZ; i++) { const d = s - i * ABST; if (d < 5 || d > BL - 5) continue; const [x, y, a] = ort(r ? BL - d : d); L.push([x, y, a, i % 2, i === 0]); } return L.sort((a, b) => a[1] - b[1]); };
  const loren = (g, c, t, vorn) => { for (const [x, y, a, v, kopf] of zug(t)) { if (y > 296 !== vorn) continue; const h = cl((y - 90) / 9); al(c, h, () => { wagen(c, x, y + sin(up(t) * 23 + x) * 0.18, a, v, sk(g)); glow(c, x, y - 13, 15, v ? '#b070ff' : '#ffc850', 0.4); if (kopf) glow(c, x, y - 9, 26, '#ffd890', 0.4); }); if (rnd() < 0.05) g.part(x, y, (rnd() - 0.5) * 30, -8 - rnd() * 14, 0.35, '#ffd890', 1, 90); } };
  K.VORN = K.VORN || {}; K.VORN[ID] = (g, c, t) => loren(g, c, t, true); // vorn fahren die Loren vor den Karten vorbei

  // Heilende Kristalle hinter der rissigen Wand, ohne Wasser (Wirkung der Heilquelle)
  K.HAZ[ID + ':spring'] = (g, c, h, t) => al(c, Math.min(1, Math.max(0.1, (h.die - t) / 1.5)), () => { const { x, y, rx, ry } = h; mist(c, x, y, rx * 1.2, ry * 1.3, '#0c4a40', 0.6); glow(c, x, y, rx * 1.5, '#4affc0', 0.6 + 0.12 * sin(t * 2.4), ry * 1.6);
    for (let i = 0; i < 2; i++) { const p = fr(up(t) * 0.4 + i / 2); ring(c, x, y, rx * p, ry * p, A('#b8ffe4', Math.round((1 - p) * 16) / 20), 0.9); } ring(c, x, y, rx, ry, 'rgba(130,255,214,0.75)', 0.8);
    put(c, fest('hoh', sk(g), k => { const b = new Bau(58, 44, 29, 28, k, 0); for (let i = 0; i < 20; i++) { const w = i / 20 * TAU + h1(i, 2) * 0.2, q = 1 + h1(i, 3) * 0.12; prisma(b, cos(w) * rx * q, -0.6, sin(w) * ry * 1.9 * q, cos(w) * 0.5, 1, sin(w) * 0.5, 1.2 + h1(i, 4) * 0.7, 3.4 + h1(i, 5) * (sin(w) > 0.3 ? 2 : 6), 2.4, 0, (h1(i, 6) - 0.5) * 0.12, i); } return b.bild([{ P: ['#0a4a44', '#149078', '#40dcaa', '#a8ffdc', '#ffffff'], rau: 0.06 }], 12); }), x, y);
    for (let i = 0; i < 6; i++) { const p = fr(up(t) * 0.5 + i / 6); glow(c, x + sin(i * 2.4) * rx * 0.7, y - p * 18, 2.8, i % 2 ? '#8affd8' : '#ffffff', sin(p * PI)); } });

  // ======== Klang der Druse ========
  const GANG = 22, takt = t => fr((t - 4) / GANG + 9) * GANG, klang = (g, t) => { const q = takt(t), d = g.hoT == null ? 99 : t - g.hoT; return Math.max(Math.min(1, q / 0.5) * cl((4.4 - q) / 3), d < 0 ? 0 : Math.min(1, d / 0.2) * cl((3.4 - d) / 2.4)); };
  const ringB = () => modell('hor', 2, k => { const w = RX * 2 + 24, h = RY * 2 + 24, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'), P = hexes(['#7a30e0', '#c070ff', '#80f0ff', '#ffffff']); c.scale(k, k); field(c, 0, 0, w, h, 0.5, (x, y) => { const q = band(x - w / 2 + MX, y - h / 2 + MY); if (q < 0) return [0, 0, 0, 0]; const s = 1 - abs(q - 0.5) * 2; return [...ramp(P, s * 0.9 + (rausch(x / 4, y / 4) - 0.5) * 0.4), cl(s * 1.6) * 0.42]; }); return { cv, w, h, ox: w / 2, oy: h / 2 }; }, true);
  const strahl = () => spr('hol', 200, 300, 100, 0, c => { field(c, -100, 0, 200, 300, 1.4, (x, y) => { const q = y / 300, u = (x + 12 - q * 16) / (15 + q * 62), b = rausch(u * 3.1 + 20, 4) * 0.6 + rausch(u * 9 + 50, 8) * 0.55; return [255, 236 - q * 20, 214 + q * 34, cl(1 - u * u) ** 1.5 * cl(b * 1.9 - 0.42) * cl(y / 26) * (1 - q) ** 0.8 * 0.6]; }); });
  K.LI[ID] = [...TOR.map(([x, y]) => [x - 7, y - 27, 34, '#ffb050', 0.4, 1]), ...LAMPEN.map(([x, y]) => [x + 6, y - 21, 30, '#ffb050', 0.4, 1]), ...GRUPPEN.map(([x, y, s, v]) => [x, y - 18 * s, 34 * s, ['#a860ff', '#40dcf0', '#ff70cc', '#a860ff'][v % 4], 0.3])];
  K.WARM[ID] = S => [ringB, ...[0, 1].flatMap(v => Array.from({ length: NLO }, (_, i) => () => loreB(i, v, S))), ...[0, 1, 2].flatMap(v => [0, 1].map(s => () => fest('hof' + s + v, S, k => drusenfels(k, s, v)))), ...[0, 1].flatMap(s => [() => fest('hos' + s, S, k => stalag(k, s)), () => fest('hom' + s, S, k => magnet(k, s))]), () => fest('hoa', S, fallstein)];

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
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const li = g.lite, e = klang(g, t), T = up(t);
    glow(c, GX, GY, 66 + e * 26, '#a050ff', 0.2 + 0.05 * sin(t * 1.3) + e * 0.4, 52 + e * 18); if (e > 0.02) glow(c, GX, GY + 14, 48, '#ffd0ff', e * 0.5, 36);
    for (let i = 0; i < 9; i++) { const w = T * 0.35 + i / 9, p = fr(w), s = fl(w); if (p > 0.3) continue; const a = h1(i, s) * TAU, r = 0.2 + h1(s, i) * 0.42, k = sin(p / 0.3 * PI), x = GX + cos(a) * GRX * r, y = GY + sin(a) * GRY * r; glow(c, x, y, 5 + e * 4, '#ffffff', k); line(c, A('#ffffff', Math.round(k * 16) / 20), 0.4, x - 4 * k, y, x + 4 * k, y); line(c, A('#ffffff', Math.round(k * 16) / 20), 0.4, x, y - 4 * k, x, y + 4 * k); }
    al(c, 0.8 + 0.2 * sin(t * 0.5), () => put(c, strahl(), 112, V.y));
    // Licht läuft vom hinteren Rand des Rings nach vorn
    if (e > 0.02) { const m = ringB(), q = Math.min(1, (g.hoT != null && t - g.hoT < 4 && t >= g.hoT ? t - g.hoT : takt(t)) / 1.5), h = (RY * 2 + 24) * q; c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.rect(MX - RX - 12, MY - RY - 12, RX * 2 + 24, h); c.clip(); c.globalAlpha *= e; put(c, m, MX, MY); c.restore(); }
    for (let i = 0; i < 2; i++) { const a = t * 0.35 + i * PI, x = MX + cos(a) * RX, y = MY + sin(a) * RY; glow(c, x, y, 9, '#e8c8ff', 0.5); }
    loren(g, c, t, false);
    for (const o of g.sim.rocks) if (o.hp > 0 && ['boulder', 'stalag', 'magnet'].includes(o.kind)) put(c, schatten(o.kind), o.x, o.y);
  };
  K.OBER[ID] = (g, c, t, V) => { W.malen(g, c, t); if (K.brkMalen) K.brkMalen(g, c, t); const e = klang(g, t);
    for (let i = 0; i < (g.lite ? 8 : 22); i++) { const p = up(t) * (0.03 + h1(i, 2) * 0.03) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + h1(i, n) * V.w + sin(t * 0.6 + i) * 9, y = V.y + V.h - 10 - q * 330; glow(c, x, y, (i % 4 ? 1.6 : 2.8) * (1 + e * 0.6), ['#d8a8ff', '#ffd8a0', '#fff0d0'][i % 3], 0.8 * sin(q * PI)); } }; // Kristallstaub

  // Beben: Tropfsteine fallen von der Decke
  K.EINSCHLAG[ID] = (g, c, d, t) => { if (d.kind !== 'rock') return false; const q = cl(1 - (d.t1 - t) / 0.45); if (q <= 0) return true; const y = d.y - 26 - 230 * (1 - q * q); put(c, fest('hoa', sk(g), fallstein), d.x, y, 1.1, 1.1); return true; };
  K.SPLITTER[ID] = i => spr('hospl' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8, P = [FM.P, DS.P, AME, FM.P][i % 4]; poly(c, [-s, s * 0.6, -s * 0.3, -s, s, -s * 0.2, s * 0.5, s * 0.8], P[1]); poly(c, [-s, s * 0.6, -s * 0.3, -s, s * 0.3, -s * 0.1, 0, s * 0.7], P[3]); });
  const STAUB = ['#4a3a4a', '#8c7470', '#ccb4a0'];
  K.FX[ID] = (g, ev) => { const { x, y } = ev; // true = hier fertig
    if (ev.v === 'reveal' && ev.s === 'spring') { W.wackel(g, 0.4, 3); W.fx(g, 'staub', x, y + 2, 18, 0, STAUB); if (K.truemmer) K.truemmer(g, x, y, 18, 1.3); g.glows.push({ x, y: y - 6, r: 30, c: '#4affc0', c2: '#ffffff', t0: g.sim.t, dur: 0.9 }); g.title = { s: 'HEILENDE KRISTALLE!', t0: g.sim.t, c: '#8affd8' }; return true; }
    if (ev.v === 'event' && ev.k === 'quake') { g.hoT = g.sim.t; return false; }
    if (ev.v === 'impact' && ev.kind === 'rock') { W.fx(g, 'staub', x, y + 2, 13, 0, STAUB); W.wackel(g, 0.18, 2.4); g.decal('fighting', x, y + 2, 10, 5); if (K.truemmer) K.truemmer(g, x, y, 10, 1); return true; }
    return false; };

  // Fortsetzung über dem oberen Bildschirmrand: nur dunkler Fels, sonst stünde die Druse dort auf dem Kopf
  let RBD = null; (K.RAND = K.RAND || {})[ID] = a => { if (RBD && RBD.von === a.bg) return RBD; const V = a.view, mal = ohne => { const cv = document.createElement('canvas'); cv.width = a.bg.width; cv.height = a.bg.height; const c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); if (ohne) { c.scale(cv.width / V.w, cv.height / V.h); c.translate(-V.x, -V.y); c.fillStyle = lin(c, 0, V.y, 0, HOR, [0, 'rgba(12,8,30,0)'], [0.16, 'rgba(12,8,30,0.96)'], [0.8, 'rgba(12,8,30,0.96)'], [1, 'rgba(12,8,30,0)']); c.fillRect(V.x, V.y, V.w, V.h); } return cv; }; RBD = mal(false); RBD.spiegel = mal(true); RBD.von = a.bg; return RBD; };
})(typeof self !== 'undefined' ? self : this);
