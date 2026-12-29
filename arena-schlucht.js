// Herbstschlucht (Wunsch von Jan): zwei kurze Ufer mit roten und goldenen Ahornbäumen, dazwischen ein reißender Strom, darüber zwei Hängebrücken mit Seilen.
// Gleicher Stil wie Waldlichtung und Kanto-Garten: gerechnetes, glattes Gelände mit Licht und Schatten, Bäume und Felsen als kleine 3D-Modelle, keine Tiere. Regeln in arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS, STROM, SEIL_BRAND } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, mix, cl, lin, oval, glow, mist, spr, put, al, OBJ2 } = K;
  const D = root.ArenaHD2, { TG, field, ramp, hexes, vignette, arena, poly, lf } = D, { line, ring } = K.DORF, W = K.WFX, { Bau, brocken, modell, dreh, streu, neu, RINDE } = K.BAU, { wind, SKAL, stufe, ruettel, sk } = K.HAIN;
  const { WALD, karte, rausch, raster, kurve, zuKurve, fest, riss, bueschel } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'schlucht', C = ARENAS[ID], SM = 'rgba(34,18,26,', HOR = 46, { y0: Y0, y1: Y1, br: BR } = STROM;
  // ======== Farben ========
  const WIESE = ['#4a4a1c', '#75752a', '#a29c38', '#ccc052', '#f2e48c'], GOLDG = ['#5a4218', '#8e6c24', '#c09a36', '#e4c456', '#fbec9c'], WEG = ['#6a4628', '#94683c', '#bd9058', '#dfba80', '#f8e0b0'], FELS = ['#3a2c30', '#66524e', '#96806e', '#c4ac8e', '#eedcb8'], SEE = ['#0a3350', '#10587c', '#1f82a0', '#54b4c0', '#d0f0ea'], MOO = ['#3a3a16', '#5e5c22', '#8a8430', '#b8ac48', '#e4d67c'];
  const HOLZ = ['#3a2216', '#64402a', '#946440', '#c0905e', '#ecc898'];
  const LAUB = [['#7a240c', '#b8420e', '#ea6c1a', '#ff9e3c', '#ffd68a'], ['#8a5208', '#c4840e', '#f0b422', '#ffd852', '#fff4ac'], ['#5e0c18', '#9a1a20', '#d6342c', '#f8644a', '#ffb498']], INNEN = [['#4a1408', '#74260a', '#a03e10', '#c85a1a', '#e07a30'], ['#5a3006', '#865208', '#b0740e', '#d49a20', '#e8b840'], ['#36060e', '#5e0e16', '#861a1e', '#ac2a26', '#cc4234']];
  const BLATT = ['#ea6c1a', '#f4bc2a', '#d6342c', '#ff9e3c', '#ffd852', '#b8420e'], STEINF = [{ P: FELS, rau: 0.34, moos: 0.96, mo: MOO }];
  TG[ID] = ['#6a5418', '#96802a', '#c2a83c', '#e4cc5c', '#fbf0a4'];

  // ======== Ahorn: breite Krone, Farbe v (0 orange, 1 gold, 2 rot), Form a ========
  const KRONE = [[[0, 37, 0, 9], [-11, 32, 2, 8], [11.6, 32.4, 1, 8], [-6, 41, -5, 7], [7, 41, -5, 7], [-17, 26, 1, 6], [17.4, 26.4, 0, 6], [0, 30, 10, 8], [-9, 26, 9.6, 6], [10, 26.4, 9, 6], [0, 32, -11, 8], [0, 46.6, -2, 5.4], [-13, 33, -8, 6], [14, 34, -8, 6]],
    [[2, 39, 0, 9], [-9, 34, 2, 8.4], [12.6, 32, 3, 7.8], [-15.6, 28, 3, 6.4], [9, 42, -5, 6.8], [-4, 44, -4, 6.6], [18.4, 26, 1, 5.4], [3, 30, 10.6, 8], [-8, 27, 10, 6.2], [12.6, 24.8, 9, 5.2], [2, 32, -11, 8], [4, 48, -1, 4.6], [-13, 35, -7, 6.4]]];
  const STAMM = [[[0, -1, 0, 3.4], [1.2, 6, 0.6, 2.7], [-0.6, 12, 0, 2.3], [0.4, 18, 0, 2], [0, 27, -1, 1.3]], [[0, -1, 0, 3.4], [-1.8, 6, 0.4, 2.7], [0.2, 12, 0.6, 2.3], [2.2, 17, 0, 2], [2.4, 27, -1, 1.3]]], BL = {}, BF = 5, BW = 0.24, form = v => v % 2;
  const blaetter = a => BL[a] || (BL[a] = streu(KRONE[a], a * 41 + 13, 2.3, 1.8, 0.95));
  const ahorn = (k, v, yaw, st, a = form(v)) => { // st 0 = voll, 1 = zerzaust, 2 = Stumpf
    const b = new Bau(62, 68, 31, 55, k, yaw), S = STAMM[a]; for (let i = 0; i < 6; i++) { const w = i * 1.047 + v, l = 5.2 + h1(i, v) * 2.6; b.kette([[cos(w) * 1.7, 2.5, sin(w) * 1.7, 1.5], [cos(w) * l * 0.7, 0.6, sin(w) * l * 0.7, 1], [cos(w) * l, -0.4, sin(w) * l, 0.4]], 0); }
    if (st === 2) { b.kette([S[0], [S[1][0], 6, S[1][2], 2.8]], 0); b.kugel(S[1][0], 7.1, S[1][2], 2.2, 3, -9); return b.bild([{ P: RINDE, rau: 0.35 }, { P: INNEN[v] }, { P: LAUB[v] }, { P: ['#b08a68', '#c8a47e'] }], v + 3); }
    b.kette(S, 0); KRONE[a].forEach(([x, y, z, q], i) => { const s = S[2 + i % 2], m = [(s[0] + x) / 2 + (h1(i, 3) - 0.5) * 3, (s[1] + y) / 2 - 2.4, (s[2] + z) / 2]; b.kette([[s[0], s[1], s[2], 1.4], [...m, 1], [x, y, z, 0.5]], 0); if (!st) b.kugel(x, y, z, q * 0.8, 1, -0.02); });
    for (const p of blaetter(a)) if (!st || p[9] < 0.4) b.laub(p[0], p[1], p[2], p[3], p[4], p[5], p[6], 2, p[7], p[8], 0.66); return b.bild([{ P: RINDE, rau: 0.35 }, { P: INNEN[v] }, { P: LAUB[v] }], v + 3); };
  const baumS = (c, a = 0.5) => { mist(c, 12, 5, 30, 14, '#22121a', a); mist(c, 14, 6, 20, 9, '#22121a', a * 0.7); mist(c, 1, 0.8, 9, 4, '#22121a', a); }; // weicher Schatten der Krone
  const BUSCH = [[0, 7, 0, 6.8], [-6.8, 5.4, 1.4, 5.2], [7, 5.6, 1, 5.4], [-3, 10.4, -2.4, 4.8], [3.6, 10.8, -2, 4.8], [0.6, 4.6, 5.6, 5]]; let BB = null;
  const busch = (k, v) => { const b = new Bau(36, 32, 18, 24, k, v); BUSCH.forEach(([x, y, z, q]) => b.kugel(x, y, z, q * 0.78, 1, -0.02)); for (const p of BB || (BB = streu(BUSCH, 47, 3, 1.5, 0.8))) b.laub(p[0], Math.max(0.4, p[1]), p[2], p[3], p[4], p[5], p[6], 2, p[7], p[8]); return b.bild([{ P: RINDE }, { P: INNEN[v] }, { P: LAUB[v] }], v + 9); };
  const fels = (k, i) => WALD.fels(k, i, 0, STEINF, 'hs');
  // ein Ahornblatt, flach
  const blatt = (c, x, y, w, i, a = 1, s = 1, kipp = 1) => { if (a <= 0) return; const j = abs(fl(i)) % BLATT.length, b = spr('hsb' + j, 10, 10, 5, 5, c => { const P = [], Z = [1, 0.42, 0.86, 0.4, 0.62, 0.3, 0.3, 0.62, 0.4, 0.86, 0.42]; for (let n = 0; n < 11; n++) { const q = n / 11 * TAU - PI / 2; P.push(cos(q) * 3.6 * Z[n], sin(q) * 3.6 * Z[n]); } line(c, mix(BLATT[j], '#3a1408', 0.4), 0.7, 0, 0, 0, 4.2); poly(c, P, BLATT[j]); line(c, mix(BLATT[j], '#fff4c0', 0.5), 0.45, 0, 1.4, 0, -2.8); }); al(c, a, () => put(c, b, x, y, s, s * kipp, w)); };

  // ======== Brücken: Planken als Bild, Seile je Stück aus dem Kampf ========
  const PL = 5.2, bw = BR[0].x1 - BR[0].x0, bL = Y1 - Y0 + 20;
  const bruecke = i => spr('hsbr' + i, bw + 16, bL + 12, 8, 6, c => {
    const N = Math.round(bL / PL), p = bL / N, B = { x: -8, y: -6, w: bw + 16, h: bL + 12 }, q = j => (h1(j, i + 3) - 0.5) * 2.6, q2 = j => (h1(j, i + 5) - 0.5) * 2.6;
    karte(c, B, 0.25, (x, y, o) => { const j = cl(fl(y / p), 0, N - 1), v = y / p - j, r = Math.min(v, 1 - v), n = rausch(x / 9 + j * 7, y / 0.8 + j * 3) - 0.5, d = 1 - (y / bL * 2 - 1) ** 2; o.m = 0; o.h = cl(r * 7) * 0.7 + n * 0.16; o.v = (h1(j, i + 9) - 0.5) * 0.18 + n * 0.12 - d * 0.03; for (const u of [5, bw - 5]) { const e = hyp(x - u, (v - 0.5) * p); if (e < 0.75) { o.v -= 0.24; } } }, [HOLZ], { amb: [1.04, 1, 0.94], lang: 4, sch: 0.1 });
    c.globalCompositeOperation = 'destination-in'; c.beginPath(); for (let j = 0; j < N; j++) { const a = q(j), b = bw + q2(j), y = j * p; c.roundRect(a, y + 0.35, b - a, p - 0.7, 0.9); } c.fill(); c.globalCompositeOperation = 'source-over';
  });
  const pfosten = gr => spr('hspf' + gr, 12, 28, 6, 22, c => { const w = gr ? 2.5 : 1.35, h = gr ? 17 : 11; oval(c, 2.6, 0.6, w * 1.9, 1.5, SM + '0.4)'); c.fillStyle = lin(c, -w, 0, w, 0, [0, '#a87850'], [0.35, '#c89a68'], [1, '#4c2c1c']); c.beginPath(); c.roundRect(-w, -h, w * 2, h + 0.8, [w * 0.4, w * 0.4, w * 0.8, w * 0.8]); c.fill(); oval(c, 0, -h, w, w * 0.6, '#e4bc88'); if (gr) for (const y of [-12.4, -11, -9.6]) line(c, y === -11 ? '#c8a870' : '#f0dcae', 1.1, -w - 0.2, y, w + 0.2, y + 0.5); });
  const HO = 10; // so hoch hängt das Seil
  // ein Seil von a nach b, Bauch zur Seite und nach unten
  const strick = (c, x, a, b, bauch, tief, kohle = 0, w = 1) => { for (const [k, l, o] of [['#3c2212', 3.1, 0.4], ['#dcbc84', 2.1, 0], ['#fff2cc', 0.75, -0.45]]) { c.strokeStyle = kohle ? mix(k, '#1c100c', kohle) : k; c.lineWidth = l * w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + o, a); c.quadraticCurveTo(x + bauch * 2 + o, (a + b) / 2 + tief, x + o, b); c.stroke(); } };
  const flamme = (c, x, y, h, t, s) => { for (const [k, u, v] of [['#e8420c', 1, 1], ['#ff9a1c', 0.72, 0.76], ['#ffe67a', 0.4, 0.48]]) { const w = h * 0.3 * u, z = h * v * (0.86 + 0.14 * sin(t * 13 + s)), n = sin(t * 9 + s) * h * 0.14; c.fillStyle = k; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - w * 1.7, y - z * 0.25, x - w * 0.6 + n, y - z * 0.6, x + n, y - z); c.bezierCurveTo(x + w * 0.7 + n, y - z * 0.55, x + w * 1.7, y - z * 0.25, x, y); c.fill(); } };
  const LEER = BR.flatMap((b, i) => [-1, 1].flatMap(s => [0, 1, 2, 3].map(j => ({ b: i, s, j, x: s < 0 ? b.x0 : b.x1, y0: Y0 + j * (Y1 - Y0) / 4, y1: Y0 + (j + 1) * (Y1 - Y0) / 4, st: 'ok', hitT: -9 }))));
  const seile = (c, L, t, g) => {
    for (const s of L) { const x = s.x + s.s * 0.6, a = s.y0 - HO, b = s.y1 - HO, w = t - s.hitT, z = s.s * (2.3 + (w >= 0 && w < 0.9 ? 5 * Math.exp(-w * 4.5) * cos(w * 22) : 0) + 0.25 * sin(t * 1.4 + s.j + s.b * 2));
      if (s.st === 'weg') { const h = sin(t * 2.2 + s.j * 2) * 0.8 + s.s * 2.2; for (const [y, v] of [[a, 1], [b, 0]]) { const l = v ? 9.5 : 7.5; for (const [k, m] of [['#3c2212', 2.7], ['#dcbc84', 1.8]]) { c.strokeStyle = s.kohle ? mix(k, '#1c100c', 0.6) : k; c.lineWidth = m; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + h * 1.4, y + l * 0.5, x + h * 1.2, y + l); c.stroke(); } for (const u of [-1, 0, 1]) line(c, s.kohle ? '#3a2418' : '#f0dcae', 0.4, x + h * 1.2, y + l, x + h * 1.2 + u * 1.1, y + l + 2); } continue; }
      const br = s.st === 'burn' ? cl((t - s.t0) / SEIL_BRAND) : 0; if (br) s.kohle = 1;
      for (const y of [(s.y0 * 2 + s.y1) / 3, (s.y0 + s.y1 * 2) / 3]) line(c, br ? '#5a3a24' : '#ccac78', 0.9, x + z * 0.86, y - HO + 1.5, s.x, y); strick(c, x, a, b, z, 2.2, br * 0.75); }
    BR.forEach((b, i) => { for (const u of [b.x0, b.x1]) for (let j = 0; j < 5; j++) put(c, pfosten(j === 0 || j === 4), u + (u === b.x0 ? -0.6 : 0.6), Y0 + j * (Y1 - Y0) / 4 + (j === 0 ? -3 : j === 4 ? 3 : 0)); });
  };
  const seilFeuer = (g, c, L, t) => { for (const s of L) if (s.st === 'burn') { const q = cl((t - s.t0) / 0.4); glow(c, s.x, (s.y0 + s.y1) / 2 - HO, 15, '#ff8a2a', 0.55 * q); for (let i = 0; i < 3; i++) flamme(c, s.x + s.s * 1.6, s.y0 - HO + 5 + i * 6, (6.5 + h1(i, s.j) * 2.5) * q, t, i * 2 + s.j + s.b * 3); if (rnd() < 0.12) g.part(s.x, (s.y0 + s.y1) / 2 - HO, (rnd() - 0.5) * 8, -22, 0.8, rnd() < 0.5 ? '#ffb040' : '#5a4a48', 1); } };

  // ======== Strom: zwei gekachelte Schaumbilder laufen nach rechts ========
  const WL = 200, OBEN = Y0 + 19, WH = Y1 - OBEN; // Länge der Kachel, Wasser unter der Felswand
  const kachel = n => spr('hsw' + n, WL, WH, 0, 0, c => {
    // n = 0: lange Strömungsstreifen, 1: Schaumadern, 2: dichte Gischtflecken
    const wert = n === 0 ? (x, y) => { const u = rausch(x / 60 + 40, y / 11), w = rausch(x / 42 + u, y / 2.1 + u * 5); return cl((w - 0.52) * 4.4); }
      : n === 1 ? (x, y) => { const u = rausch(x / 34, y / 9 + 7), w = rausch(x / 21 + u * 1.8 + 9, y / 3.6 + u * 3), f = rausch(x / 3.6, y / 1.4); return cl((1 - abs(w - 0.5) / 0.07) * (0.5 + f)) * cl((u - 0.28) * 5); }
      : (x, y) => { const u = rausch(x / 30 + 70, y / 8 + 3), f = rausch(x / 7 + u * 3, y / 2 + 20), e = rausch(x / 2.4 + 5, y / 1.2); return cl((u - 0.55) * 7) * cl((f * 0.7 + e * 0.5 - 0.5) * 5); };
    const ton = [[120, 206, 210, 0.7], [240, 253, 250, 0.9], [255, 255, 255, 0.96]][n];
    field(c, 0, 0, WL, WH, 0.5, (x, y) => { const q = cl((x - (WL - 50)) / 50), a = wert(x, y) * (1 - q) + (q ? wert(x - WL, y) * q : 0), r = cl((y + 1) / 4) * cl((WH - y) / 3); return [ton[0], ton[1], ton[2], a * r * ton[3]]; }); });
  const STEINE = [[100, 217, 0.62, 0], [229, 229, 0.5, 1]], WELLEN = [[-14, 206, 8], [8, 228, 9], [84, 201, 6], [126, 232, 8], [136, 207, 9], [218, 206, 7], [246, 214, 9], [-26, 236, 7]], rand = (x, s) => (rausch(x / 11 + s * 31, s * 5) - 0.5) * 5 + (rausch(x / 3.6 + s * 17, s) - 0.5) * 1.6;
  const kamm = i => spr('hskm' + i, 44, 26, 22, 13, c => field(c, -22, -13, 44, 26, 0.4, (x, y) => { const b = y / 11, m = x + b * b * 9, f = rausch(x / 3.2 + i * 20, y / 1.7), e = rausch(x / 1.4 + i * 9, y / 0.9), v = cl(1 - abs(m - 4) / (m < 4 ? 4 : 14)) * cl((1 - b * b) * 1.8), a = cl((v * 1.3 + (f - 0.5) * 1.3 + (e - 0.5) * 0.5 - 0.45) * 3.4), d = cl(1 - abs(m + 5) / 5) * cl(1 - b * b) * 0.4; return a > 0.05 ? [255, 255, 255, a * 0.96] : [8, 56, 82, d]; })); // Wellenkamm: vorn dunkles Tal, dahinter zerrissener Schaum
  const strom = (g, c, t, V) => {
    c.save(); c.beginPath(); c.rect(V.x, OBEN, V.w, WH); c.clip();
    for (const [n, v, a] of [[0, 70, 1], [1, 96, 0.8], [2, 124, 1], [1, 150, 0.6]]) { const o = (up(t) * v + (v % 7) * 23) % WL; al(c, a, () => { for (let x = V.x - WL + o; x < V.x + V.w; x += WL) put(c, kachel(n), x, OBEN + (v === 150 ? 4 : 0)); }); }
    // stehende Wellen: helle Kämme, dahinter dunkle Täler
    for (const [i, [x, y, l]] of WELLEN.entries()) { put(c, kamm(i % 3), x + sin(t * 3.1 + i) * 1.6, y, 1 + sin(t * 7 + i * 2) * 0.14, l / 9 * (1 + sin(t * 5 + i) * 0.05)); for (let j = 0; j < 4; j++) { const p = fr(up(t) * 2.2 + j / 4 + i * 0.3); oval(c, x + 2 + p * 16, y + (h1(i, j) - 0.5) * l * 1.7 - sin(p * PI) * 3, 1.3 - p * 0.8, 1 - p * 0.6, 'rgba(255,255,255,' + (0.9 * (1 - p)).toFixed(2) + ')'); } }
    c.restore();
    // Gischt an der Felswand und am unteren Ufer
    for (let i = 0; i < (g.lite ? 14 : 34); i++) { const u = i % 2, w = up(t) * (0.9 + h1(i, 2) * 0.5) + h1(i, 1), p = fr(w), n = fl(w), x = V.x + h1(i, n) * V.w + p * 22, y = (u ? Y1 - 2.4 : OBEN + 2.6) + (h1(i, n + 4) - 0.5) * 3, s = sin(p * PI); oval(c, x, y, 3.4 + s * 3.2, 0.9 + s * 0.9, 'rgba(244,254,250,' + (0.5 * s).toFixed(2) + ')'); }
    // Steine im Strom: Bugwelle davor, Schaumfahne dahinter
    for (const [x, y, s, i] of STEINE) { for (let j = 0; j < (g.lite ? 5 : 11); j++) { const p = fr(up(t) * 1.3 + j / 11), u = j % 2 ? 1 : -1; oval(c, x + 6 * s + p * 40, y + u * (5 + p * 6) * s * 1.4 + sin(t * 8 + j) * 0.6, 4.4 - p * 2.6, 1.5 - p * 0.7, 'rgba(250,255,253,' + (0.75 * (1 - p)).toFixed(2) + ')'); } for (let j = 0; j < 7; j++) { const w = PI * 0.55 + j / 6 * PI * 0.9; oval(c, x + cos(w) * 17 * s, y + sin(w) * 7.4 * s + sin(t * 11 + j * 2) * 0.5, 3.2 * s + 0.8, 1.9 * s + 0.4, 'rgba(255,255,255,0.8)'); } put(c, fest('hsf' + i, sk(g), k => fels(k, i)), x, y, s, s); for (let j = 0; j < 4; j++) oval(c, x - 11 * s + j * 6 * s, y + 4.6 * s + sin(t * 9 + j) * 0.5, 4.4 * s, 1.7 * s, 'rgba(240,253,250,0.72)'); }
    // Laub treibt mit
    for (let i = 0; i < (g.lite ? 7 : 16); i++) { const p = up(t) * (0.24 + h1(i, 2) * 0.09) + h1(i, 3), q = fr(p), n = fl(p), y = OBEN + 6 + h1(i, n + 5) * (WH - 13) + sin(q * 14 + i) * 2.2, x = V.x - 8 + q * (V.w + 16); blatt(c, x, y, q * 11 + i, i, 0.95, 0.95 + h1(i, 6) * 0.3, 0.72); }
    BR.forEach(b => { c.fillStyle = 'rgba(8,24,40,0.36)'; c.fillRect(b.x0 + 9, OBEN, bw - 4, WH - 1); c.fillStyle = 'rgba(8,24,40,0.2)'; c.fillRect(b.x0 + 3, OBEN, 6, WH - 1); }); // Schatten der Brücken auf dem Wasser
  };

  // ======== Landschaft ========
  const WEGE = [kurve([[44, 160, 13], [42, 140, 11], [50, 118, 9], [72, 94, 8], [96, 72, 7], [110, 46, 5]]), kurve([[172, 160, 13], [176, 142, 11], [166, 118, 9], [144, 94, 8], [118, 72, 6.6], [110, 50, 5]]), kurve([[44, 256, 13], [40, 276, 11], [50, 304, 9], [74, 326, 9], [104, 350, 10], [110, 384, 11]]), kurve([[172, 256, 13], [174, 276, 11], [166, 304, 9], [142, 326, 9], [112, 350, 10]])];
  const RAND = [[-26, 72, 2, 0.92], [18, 62, 0, 0.8], [62, 58, 1, 0.76], [158, 58, 2, 0.76], [200, 62, 1, 0.82], [246, 74, 0, 0.94], [-30, 366, 1, 1.06], [248, 368, 2, 1.06]], LAUBE = [...C.obst.filter(o => o.kind === 'maple').map(o => [o.x, o.y, o.v]), ...RAND.filter(p => p[1] > 100)];
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.7 : 0.5, B = { x: V.x, y: HOR, w: V.w, h: V.y + V.h - HOR }, wg = WEGE.map(zuKurve), dW = raster(V, (x, y) => Math.min(...wg.map(f => f(x, y))), 2), laub = raster(V, (x, y) => { let m = 0; for (const [a, b] of LAUBE) m = Math.max(m, 1 - hyp((x - a - 4) / 32, (y - b - 3) / 21)); return m; }, 2);
    const welle = (x, y) => 0.5 + 0.24 * sin(x / 23 + 1.4 * sin(y / 27 + 0.6)) + 0.2 * sin(y / 17 + 1.5 * sin(x / 31 + 2));
    karte(c, B, res, (x, y, o) => {
      const k = rausch(x / 7, y / 5.6), f = rausch(x / 1.6, y / 1.4), a = Y0 - 1 + rand(x, 1) * 0.6, b = Y1 + 1 + rand(x, 2) * 0.6;
      if (y > a && y < b) { const h = y - a, fuss = 19.5 + rand(x, 3) * 0.7;
        if (h < fuss) { const q = rausch(x / 6.4, 3), sp = rausch(x / 2.4 + 9, y / 12), s = rausch(x / 18, y / 3.2 + q * 2); o.w = 1; o.m = 2; o.h = (q - 0.5) * 9 + (sp - 0.5) * 3 + (s - 0.5) * 2; o.z = 12 * (1 - h / fuss); o.v = 0.12 - h / fuss * 0.24 + (s - 0.5) * 0.12; if (h < 2.4 + k * 3) { o.m2 = 0; o.f = cl((2.4 + k * 3 - h) / 1.4); o.v += 0.06; } return; }
        const t = cl((h - fuss) / (b - a - fuss)), w = rausch(x / 26, y / 6), w2 = rausch(x / 9 + 50, y / 2.8); o.m = 3; o.z = 0; o.h = (w - 0.5) * 2.4 + (w2 - 0.5) * 1; o.v = -0.02 - sin(t * PI) * 0.1 + (w - 0.5) * 0.2; return; }
      const g = welle(x, y), unten = y > b, e = unten ? y - b : a - y, w = dW(x, y) + (rausch(x / 5 + 40, y / 4.4) - 0.5) * 5, sonne = Math.exp(-((x - 108) ** 2 / 9000 + (y - (unten ? 296 : 124)) ** 2 / 2200)), fleck = cl((rausch(x / 14 + 90, y / 10) - 0.46) / 0.3);
      o.m = 0; o.m2 = 1; o.f = fleck * 0.75; o.z = 12; o.h = 12 + (g - 0.5) * 6 + (k - 0.5) * 0.2 - cl(1 - e / 3) * 1.6; o.v = (g - 0.5) * 0.22 + (k - 0.5) * 0.1 + (f - 0.5) * 0.035 + sonne * 0.09 - 0.02;
      const l = laub(x, y); if (l > 0) { o.m2 = 4; o.f = cl(l * 1.1 + (k - 0.5) * 0.5) * 0.42; }
      if (w < 3) { const p = cl((1.6 - w) / 2.6); o.m2 = 5; o.f = p * 0.92; o.h -= p * 1.3; o.v -= p * 0.02; }
      if (e < 3) { o.v += unten ? cl(1 - e / 1.4) * 0.12 : -cl(1 - e / 1.2) * 0.04; }
    }, [WIESE, GOLDG, FELS, SEE, LAUB[0], WEG], { amb: [1.04, 1, 0.94], key: 1.04, lang: 14, sch: 0.36 });

    // Tiefe: Herbstwald in drei Ebenen im goldenen Licht
    { c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, HOR + 12 - V.y); c.clip(); const HI = hexes(['#c8703a', '#ec9c4c', '#fbc870', '#ffe6a4', '#fffbe0']); field(c, V.x, V.y, V.w, HOR - V.y + 1, klein ? 2 : 0.8, (x, y) => ramp(HI, 0.12 + Math.exp(-(((x - 108) / 84) ** 2 + ((y - 8) / 40) ** 2)) * 0.72 + (rausch(x / 13, y / 9) - 0.5) * 0.16));
      const T = [['#f0b060', '#f8cc7c', '#e89a58'], ['#dc7c34', '#eeb03c', '#cc5238'], ['#b04a20', '#d08a20', '#9c2a24']];
      [[15, 2, 30, 3], [11, 3, 36, 7], [8, 4.6, 43, 11]].forEach(([n, w, y1, sd], e) => { for (let i = 0; i < n; i++) { const x = V.x + (i + 0.5 + (h1(i, sd) - 0.5) * 0.8) * V.w / n, s = w * (0.7 + h1(i, sd + 1) * 0.6), col = mix(T[e][0], '#5a2c1c', 0.24 + e * 0.12); if (e === 2 && abs(x - 108) < 26) continue; c.fillStyle = lin(c, x - s, 0, x + s, 0, [0, x > 108 ? mix(col, '#ffe8b0', 0.4) : col], [1, x > 108 ? col : mix(col, '#ffe8b0', 0.4)]); c.beginPath(); c.moveTo(x - s * 1.4, y1 + 3); c.quadraticCurveTo(x - s * 0.5, y1 - 8, x - s * 0.5, V.y - 2); c.lineTo(x + s * 0.5, V.y - 2); c.quadraticCurveTo(x + s * 0.5, y1 - 8, x + s * 1.4, y1 + 3); c.fill(); const K1 = T[e][fl(h1(i, sd + 3) * 3)]; for (let j = 0; j < (klein ? 30 : 130); j++) { const q = Math.sqrt(r()), z = r() * TAU, u = x + cos(z) * q * (19 + e * 3), v = V.y + 3 + e * 2 + sin(z) * q * (17 + e * 2); lf(c, u, v, 3 + r() * 3.4, r() * TAU, 1.8, mix(K1, sin(z) < 0 ? '#fff0b4' : '#6a1c10', r() * 0.34)); } }
        for (let i = 0; i < (klein ? 24 : 80); i++) { const x = V.x + r() * V.w, y = y1 + 5 - r() * r() * (8 + e * 4); if (e === 2 && abs(x - 108) < 20) continue; lf(c, x, y, 2.4 + r() * 3, r() * TAU, 1.5, mix(T[e][fl(r() * 3)], r() < 0.4 ? '#fff0b4' : '#6a1c10', r() * 0.3)); } mist(c, 108, y1, 150, 10, '#ffe2a0', 0.4); }); for (let i = 0; i < 22; i++) { const x = V.x + (i + 0.5) * V.w / 22 + (h1(i, 21) - 0.5) * 8, m = cl((abs(x - 109) - 10) / 24), q = (5 + h1(i, 22) * 5) * m, k = fl(h1(i, 23) * 3); if (q < 2) continue; for (let j = 0; j < (klein ? 12 : 46); j++) { const z = r() * PI, e = Math.sqrt(r()); lf(c, x + cos(z) * e * 12, HOR + 4 - sin(z) * e * q, 2 + r() * 2.2, r() * TAU, 1.4, mix(T[1][k], sin(z) * e > 0.55 ? '#fff0b4' : '#7a2c14', r() * 0.4)); } }
      glow(c, 108, 6, 80, '#fff4c4', 0.32, 46); c.restore(); mist(c, 108, HOR + 3, 170, 7, '#f0cc78', 0.55); }

    const Z = [], SW = [], stell = (x, y, s, sch, bf) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s)]); }, fleck = (w, h, a = 0.4) => c => { mist(c, w * 0.36, h * 0.36, w * 1.4, h * 1.4, '#22121a', a); mist(c, 0, 0, w, h, '#22121a', a); };
    for (const [x, y, v, s] of RAND) stell(x, y, s, c => baumS(c, 0.44), () => fest('hsa' + v + '0' + 2, BS, k => ahorn(k, v, 0, 0)));
    for (const [x, y, v, s] of [[40, 66, 2, 0.6], [-2, 76, 1, 0.66], [180, 68, 0, 0.6], [224, 80, 2, 0.64], [-6, 352, 0, 0.8], [222, 350, 1, 0.8]]) stell(x, y, s, fleck(12, 5), () => fest('hsu' + v, BS, k => busch(k, v)));
    for (const [x, y, s, i] of [[82, 70, 0.34, 1], [18, 345, 0.4, 0], [136, 74, 0.28, 0]]) stell(x, y, s, fleck(16, 6), () => fest('hsf' + i, BS, k => fels(k, i)));
    // Bewuchs: Halme, Büschel an der Kante, Laub am Boden
    const frei = (x, y) => y > HOR + 14 && (y < Y0 - 3 || y > Y1 + 4) && dW(x, y) > 1.5, HALM = ['#6a6420', '#948a2e', '#c0b044', '#e4d468'];
    if (!klein) for (let i = 0; i < 260; i++) { const x = V.x + r() * V.w, y = HOR + 12 + r() * (V.y + V.h - HOR); if (frei(x, y)) lf(c, x, y, 1.5 + r() * 2.2, -PI / 2 + (r() - 0.5) * 1.3, 0.36, r() < 0.5 ? 'rgba(96,84,24,0.45)' : 'rgba(250,236,140,0.5)'); }
    for (let i = 0; i < (klein ? 18 : 54); i++) { const x = V.x + r() * V.w, y = HOR + 16 + r() * 300; if (frei(x, y) && y < 340) bueschel(c, x, y, 2.8 + r() * 3.2, r, HALM); }
    for (let i = 0; i < (klein ? 30 : 74); i++) { const x = V.x + i / (klein ? 30 : 74) * V.w + r() * 3, u = i % 2; if (BR.some(b => x > b.x0 - 3 && x < b.x1 + 3)) continue; if (u) bueschel(c, x, Y0 + 1 + rand(x, 1) * 0.6, 3 + r() * 2, r, HALM); else bueschel(c, x, Y1 + 3.4 + rand(x, 2) * 0.6, 3.2 + r() * 2.6, r, HALM); }
    for (const [x, y] of LAUBE) for (let i = 0; i < (klein ? 14 : 46); i++) { const w = r() * TAU, q = Math.sqrt(r()) * 1.05, u = x + 4 + cos(w) * 30 * q, v = y + 3 + sin(w) * 18 * q; if (v < Y0 - 3 || v > Y1 + 4) blatt(c, u, v, r() * TAU, r() * 40, 0.92, 0.62 + r() * 0.3, 0.7); }
    if (!klein) for (let i = 0; i < 60; i++) { const x = V.x + r() * V.w, y = HOR + 16 + r() * 320; if (y < Y0 - 3 || y > Y1 + 4) blatt(c, x, y, r() * TAU, r() * 40, 0.85, 0.55 + r() * 0.3, 0.7); }
    if (klein) { const G = { lite: true, S: BS }; strom(G, c, 3, V); BR.forEach((b, i) => put(c, bruecke(i), b.x0, Y0 - 10)); seile(c, LEER, 0); for (const o of C.obst) { const f = { maple: () => fest('hsa' + o.v + '0' + 2, BS, k => ahorn(k, o.v, 0, 0)), hstone: () => fels(BS, o.v ? 2 : 0) }[o.kind]; if (f) stell(o.x, o.y, 1, o.kind === 'maple' ? c => baumS(c) : fleck(13, 6), f); else { SW.push(() => glow(c, o.x, o.y - 4, 16, '#ff9a3a', 0.4)); Z.push([o.y, () => { line(c, '#5a524c', 3, o.x, o.y, o.x, o.y - 12); poly(c, [o.x - 6, o.y - 20, o.x, o.y - 26, o.x + 6, o.y - 20], '#6a625a'); c.fillStyle = '#ffd070'; c.fillRect(o.x - 2.6, o.y - 20, 5.2, 6.4); }]); } } }
    for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    vignette(c, V, '#5a2410', 0.18);
  });

  // ======== Objekte ========
  for (const k of ['maple']) K.GANZ.add(k);
  OBJ2.maple = (g, c, o, x, y, t) => { const v = o.v || 0, faellt = o.hitT === null && o.hp === 1, st = faellt ? 0 : stufe(o), w = faellt ? 0 : wind(g, o, t), s = SKAL(o), u = (cl(w, -1, 1) + 1) / 2 * (BF - 1); dreh(c, 'hsa' + v + st, BF, g.lite ? 2 : u, x + ruettel(o, t), y, sk(g), (k, i) => ahorn(k, v, (i / (BF - 1) * 2 - 1) * BW, st), s, w * 0.012);
    if (o.loot) for (const [i, [a, b]] of [[-12, 21], [8, 19.5], [16, 22]].entries()) { const X = x + a * s, Y = y - b * s + 3, z = sin(t * 2 + i) * 0.5; for (const e of [-1.2, 1.3]) { line(c, '#5a6a2a', 0.5, X, Y - 3, X + e + z, Y + 1); oval(c, X + e + z, Y + 2, 1.7, 1.7, '#5a1030'); oval(c, X + e + z - 0.2, Y + 1.8, 1.4, 1.4, '#e83a78'); oval(c, X + e + z - 0.6, Y + 1.4, 0.5, 0.5, '#ffe0ec'); } }
    if (!faellt) for (let i = 0; i < (g.lite ? 1 : 2); i++) { const p = up(t) * 0.15 + i / 2 + h1(o.x, i), q = fr(p), n = fl(p), a = h1(n, o.x + i) * TAU, d = 8 + h1(n, i + o.y) * 11; blatt(c, x + cos(a) * d + q * 13 + sin(q * 12 + i) * 3, y - 24 + sin(a) * 4 + q * 29, t * 3 + i * 2, [0, 1, 2][v] + (n % 2) * 3, Math.min(1, q * 6, (1 - q) * 6), 0.9, 0.5 + abs(sin(t * 3 + i)) * 0.5); }
    return 48; };

  K.BIOM.ersetze(ID, { hstone(g, c, o, x, y) { const st = stufe(o); put(c, WALD.fels(sk(g), o.v ? 2 : 0, st, STEINF, 'hs'), x, y, 0.92, 0.88); if (st) riss(c, x, y, 11, 0.9); return 18; } });

  // ======== Effekte ========
  const flocken = (g, x, y, n, k = 1) => { const L = g.hsl = (g.hsl || []).filter(b => g.sim.t - b.t0 < 2.2 && g.sim.t >= b.t0); for (let i = 0; i < n && L.length < 120; i++) { const a = rnd() * TAU, v = (12 + rnd() * 40) * k; L.push({ x: x + (rnd() - 0.5) * 22, y: y + (rnd() - 0.5) * 8, z: 6 + rnd() * 22, vx: cos(a) * v, vy: sin(a) * v * 0.5, vz: 10 + rnd() * 34, i: fl(rnd() * 40), t0: g.sim.t }); } };
  K.SPLITTER[ID] = i => spr('hssp' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8, P = [FELS, HOLZ][i % 2]; poly(c, [-s, s * 0.6, -s * 0.3, -s, s, -s * 0.2, s * 0.5, s * 0.8], P[1]); poly(c, [-s, s * 0.6, -s * 0.3, -s, s * 0.3, -s * 0.1, 0, s * 0.7], P[3]); });
  K.FX[ID] = (g, ev) => { const { x, y } = ev; switch (ev.v) { // true = hier fertig
    case 'strom': { const y1 = cl(y, OBEN + 12, Y1 - 4); W.fx(g, 'krone', x, y1 + 2, 20); g.burst(x, y1 - 4, 26, ['#ffffff', '#c4ece8', '#5cb4bc'], 74, 0.7, 130, 2); W.wackel(g, 0.18, 3); return true; }
    case 'seil': g.burst(x, y - 9, 5, ['#f0dcae', '#c8a870'], 26, 0.4, 60); return true;
    case 'seilweg': g.burst(x, y - 9, 12, ev.br ? ['#ff9a3a', '#5a4a44', '#2c2020'] : ['#f0dcae', '#c8a870', '#8a6840'], 46, 0.6, 90); if (!ev.br) g.num(x, y - 22, 'SEIL REISST!', '#fbeac0'); return true;
    case 'treeland': W.wackel(g, 0.25, 4); for (const u of [-18, 0, 18]) flocken(g, x + u, y, 18, 1.2); return true;
    case 'break': if (ev.kind === 'maple') return true; if (ev.boom || ev.kind !== 'hstone') return false; if (K.truemmer) K.truemmer(g, x, y, 14, 1.1); W.fx(g, 'staub', x, y + 1, 12, 0, FELS.slice(1)); return true;
  } return false; };

  // ======== bewegter Teil unter den Karten ========
  const schatten = q => spr('hsos' + q, 100, 48, 32, 20, c => { if (q === 'maple') baumS(c); else { mist(c, 5, 2.4, q === 'slamp' ? 10 : 20, q === 'slamp' ? 4.6 : 9, '#22121a', 0.5); mist(c, 1, 1, q === 'slamp' ? 7 : 14, q === 'slamp' ? 3.4 : 6.5, '#22121a', 0.45); } });
  K.LI[ID] = [[108, 200, 70, '#ffb45a', 0.1]];
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const S = g.sim, R = S.rocks, L = S.env && S.env.seile && S.env.seile.length ? S.env.seile : LEER;
    strom(g, c, t, V); BR.forEach((b, i) => put(c, bruecke(i), b.x0, Y0 - 10)); seile(c, L, t, g); seilFeuer(g, c, L, t);
    for (const o of S.arena.obst) if (o.kind === 'maple' && !R.some(q => q.key === o.key && q.hp > 0)) put(c, fest('hsa' + o.v + '2', sk(g), k => ahorn(k, o.v, 0, 2)), o.x, o.y);
    for (const o of R) { if (!(o.hp > 0)) continue; if (o.kind === 'maple') { const s = SKAL(o); put(c, schatten('maple'), o.x + (g.lite ? 0 : wind(g, o, t) * 0.8), o.y, s, s); } else if (o.kind === 'hstone' || o.kind === 'slamp') { put(c, schatten(o.kind), o.x, o.y); if (o.kind === 'slamp') glow(c, o.x, o.y + 2, 24, '#ff9a3a', 0.32 + 0.06 * sin(t * 9 + o.x), 16); } }
  };
  K.LICHT[ID] = (g, c, t, V) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = -20 + i * 70 + sin(t * 0.1 + i) * 8, a = 0.045 + 0.02 * sin(t * 0.36 + i * 1.9); c.fillStyle = lin(c, 0, V.y, 0, 320, [0, 'rgba(255,214,130,' + a.toFixed(3) + ')'], [1, 'rgba(255,214,130,0)']); poly(c, [x, V.y, x + 26, V.y, x + 120, 320, x + 62, 320], c.fillStyle); } c.globalCompositeOperation = 'source-over'; };
  // ======== über den Karten: fallendes Laub, Laubsturm ========
  K.OBER[ID] = (g, c, t, V) => {
    W.malen(g, c, t); K.brkMalen(g, c, t); const E = g.sim.env;
    if (g.hsl) for (const b of g.hsl) { const d = t - b.t0; if (d < 0 || d > 2.2) continue; const q = 1 - Math.exp(-d * 2.4); blatt(c, b.x + b.vx * q + sin(d * 5 + b.i) * 3, b.y + b.vy * q - Math.max(0, b.z + b.vz * d - 26 * d * d), d * 4 + b.i, b.i, Math.min(1, (2.2 - d) * 2), 1, 0.5 + abs(sin(d * 5 + b.i)) * 0.5); }
    const w = g.windy ? 2.6 : 1; for (let i = 0; i < (g.lite ? 5 : 13); i++) { const p = up(t) * (0.05 + h1(i, 2) * 0.03) + h1(i, 3), q = fr(p), n = fl(p); blatt(c, V.x + (h1(i, n) * 1.2 - 0.2) * V.w + q * 70 * w + sin(t * 1.3 + i * 2) * 6, V.y + q * (V.h + 10), t * (1.2 + h1(i, 4)) + i, i, Math.min(1, q * 8, (1 - q) * 8), 0.95, 0.4 + abs(sin(t * 2 + i)) * 0.6); }
    const P = E && E.petal, k = P ? cl(Math.min((t - P.t0) / 0.7, (P.until - t) / 0.9)) : 0; if (k > 0) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) mist(c, 108 + sin(t * 0.9 + i * 1.3) * 130, 50 + i * 60, 110, 26, '#c8762a', 0.13 * k); c.globalCompositeOperation = 'source-over'; for (let i = 0; i < (g.lite ? 40 : 110); i++) { const p = up(t) * (0.42 + h1(i, 7) * 0.3) + h1(i, 8), q = fr(p), n = fl(p), x = P.dir > 0 ? V.x - 14 + q * (V.w + 28) : V.x + V.w + 14 - q * (V.w + 28), y = V.y + 14 + h1(i, n + 9) * (V.h - 14) + sin(q * 9 + i) * 15; blatt(c, x, y, t * 6 + i, i, k * 0.95, 0.9 + h1(i, 5) * 0.7, 0.4 + abs(sin(t * 6 + i)) * 0.6); } }
  };
})(typeof self !== 'undefined' ? self : this);
