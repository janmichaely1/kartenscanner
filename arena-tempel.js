// Tempelruine (neu gemalt): Marmortempel hoch über dem Wolkenmeer im ersten Licht. Hinter dem Giebel steht ein riesiger Lichtring, aus dem Tor scheint Licht, goldene Hufspuren führen die Treppe herab: Arceus war hier (Wunsch von Jan).
// Gleicher Stil wie Waldlichtung, Inselroute und Strand: gerechnetes Gelände mit Licht und Schatten, Tempel, Säulen, Statuen und Felsen als kleine 3D-Modelle. Keine Tiere (Wunsch von Jan). Regeln in arenas.js.
// Ideen, nichts kopiert: Sinnoh-Tempel (weiße Säulen mit blauem Fuß und Goldband, goldenes Rad im Giebel) und Speersäule aus den Spielen, die Sage der 18 Tafeln,
// Aufbau echter griechischer Tempel (drei Stufen, kannelierte Säulen, Triglyphen, Giebel mit Akroterien), Marmorterrasse mit goldenem Mäander wie bei Himmelstempeln auf itch.io.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, rad, oval, glow, mist, spr, put, al, flame } = K;
  const D = root.ArenaHD2, { field, hexes, ramp, cells, vignette, arena, poly, lf } = D, { line, ring } = K.DORF, W = K.WFX, { Bau, brocken, modell, neu } = K.BAU;
  const { WALD, karte, rausch, raster, fest, ersetze, stufe, sk, riss, zylinder, reif, ziegel, bueschel, blume, kastenSchatt } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'temple', C = ARENAS[ID], E = C.edge.p, SM = 'rgba(54,30,74,', HOR = 50;
  // ======== Farben: Licht warm und golden, Schatten violett ========
  const MARMOR = ['#5c4a72', '#9c86a4', '#d8c4c4', '#f8ecd8', '#fffef6'], GOLD = ['#6a3a10', '#b4761c', '#eab23c', '#ffe48a', '#fffbe0'], LAPIS = ['#0e1a4c', '#1c3a8c', '#2f68c4', '#6cb0f0', '#d4f2ff'], NACHT = ['#080c30', '#141c58', '#26348c', '#4460c0', '#90b4f4'];
  const FELS = ['#2e2040', '#5c4460', '#94748a', '#ccaaa4', '#fae2c8'], WOLKE = ['#8a6cb4', '#c08cbc', '#f0b0b0', '#ffe0c0', '#fffcf0'], LICHT = ['#f8b84c', '#ffd070', '#ffe298', '#fff0c0', '#fffbe8'], INNEN = ['#1c1238', '#30205a', '#4c3478', '#745098', '#a880b8'], EFEU = ['#164a2c', '#2c7a38', '#58aa44', '#a0d860', '#e8fca4'], SMARAGD = ['#04583c', '#0c9c60', '#38dc94', '#b0ffd8', '#ffffff'];
  // die 18 Tafeln: eine Farbe je Typ
  const TAFEL = ['#d8d4c4', '#ff7a3c', '#3c9cf8', '#ffd83c', '#5cc850', '#8ce4f0', '#d8483c', '#b058c8', '#dcb45c', '#98b4ff', '#ff5c94', '#a8cc30', '#b49c60', '#7858b8', '#6858f0', '#5c5468', '#a8b8cc', '#ffa0d8'];
  const MX = 108, MY = 194, F = 0.77, RAD = 60; // Mitte, Verkürzung, Halbmesser des großen Rades
  const MM = { P: MARMOR, rau: 0.1 }, GM = { P: GOLD, rau: 0.05 }, LM = { P: LAPIS, rau: 0.1 };

  // ======== Modelle ========
  // Säule: weißer kannelierter Marmor, blauer Fuß, zwei Goldbänder. Farben 0 Marmor, 1 Gold, 2 Blau
  const schaft = (b, x, z, y0, y1, R, kopf = 1) => {
    const h = y1 - y0, r = y => R * (1 - 0.16 * (y - y0) / h), yb = y0 + h * 0.2, n = 12;
    zylinder(b, x, y0, y0 + 1.4, z, R * 1.42, R * 1.34, 0, 0.02, 20); reif(b, y0 + 1.9, R * 1.06, R * 0.17, 1, 0.05, x, z);
    zylinder(b, x, y0 + 1.6, yb, z, r(y0), r(yb), 2, 0, 24); zylinder(b, x, yb, y1, z, r(yb), r(y1), 0, 0.03, 24);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.13; if (sin(a) < -0.3) continue; b.kette([[x + cos(a) * r(yb), yb + 1, z + sin(a) * r(yb), R * 0.1], [x + cos(a) * r(y1), y1 - 1, z + sin(a) * r(y1), R * 0.085]], 0, 0.09, 0.4); }
    reif(b, yb, r(yb) + 0.12, R * 0.17, 1, 0.08, x, z); reif(b, yb + R * 0.42, r(yb) + 0.08, R * 0.09, 1, 0.08, x, z);
    if (kopf) { reif(b, y1 - 0.8, r(y1) + 0.1, R * 0.14, 1, 0.08, x, z); zylinder(b, x, y1 - 0.4, y1 + R * 0.4, z, r(y1), R * 1.26, 0, 0.04, 20); b.kiste(x, y1 + R * 0.56, z, R * 1.42, R * 0.2, R * 1.36, 0, 0.08); }
  };
  // Rad des Arceus, dem Betrachter zugewandt: Ring, vier Spitzen, vier grüne Steine
  const rad3 = (b, x, y, z, R, r, f, g, dick = 1, ry = 1) => { const n = Math.ceil(R * TAU / (r * 0.7)); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.kugel(x + cos(a) * R, y + sin(a) * R * ry, z, r, f, 0.05); } for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, c = cos(a), s = sin(a) * ry; b.kette([[x + c * R * 0.92, y + s * R * 0.92, z, r * 1.7 * dick], [x + c * R * 1.7, y + s * R * 1.7, z, r * 0.25]], f, 0.1, 0.25); b.kugel(x + c * R * 1.04, y + s * R * 1.04, z + r * 1.4, r * 0.95 * dick, g, 0.1); } };
  // der große Tempel am Kopf der Plattform
  const TB = 148, TH2 = 122, TOY = 106;
  const tempel = k => {
    const b = new Bau(TB, TH2, TB / 2, TOY, k, 0), S = [12, 31.5, 50.5], M = [MM, GM, LM, { P: INNEN, rau: 0.16 }, { P: LICHT, glut: true }, { P: SMARAGD, glut: true }, { P: MARMOR.map(q => mix(q, '#7a5c94', 0.42)), rau: 0.12 }, { P: LAPIS.map(q => mix(q, '#1c1448', 0.3)), rau: 0.1 }, { P: LAPIS.map(q => mix(q, '#3a3a8c', 0.35)), rau: 0.14 }];
    // drei Stufen, davor die Freitreppe
    b.kiste(0, 1.4, -19, 66, 1.4, 19, 0, -0.04); b.kiste(0, 4.2, -20, 62.5, 1.4, 17.6, 0, 0); b.kiste(0, 7, -21, 59, 1.4, 16.2, 0, 0.03); b.kiste(0, 7.9, -21, 59.3, 0.4, 16.5, 1, 0); b.kiste(0, 8.2, -21.4, 58.8, 0.4, 16.2, 0, 0);
    for (let i = 0; i < 4; i++) b.kiste(0, 1.05 + i * 2.1, 3.6 - i * 2.2, 13, 1.05, 3, 0, i * 0.02 - 0.02); for (const s of [-1, 1]) { b.kiste(s * 15.4, 3.6, 1, 2.4, 3.6, 5.4, 0, 0.03); b.kiste(s * 15.4, 7.5, 1, 2.8, 0.4, 5.8, 1); }
    // Innenraum: Wand, hintere Säulen, das Tor voller Licht
    b.kiste(0, 33, -34, 56, 25, 1.4, 3, -0.05); for (const s of [-1, 1]) for (const x of [21.5, 41]) schaftDunkel(b, s * x, -29, 8.5, 56, 2.7);
    b.kiste(0, 29, -31.6, 11.6, 21, 1, 1, 0); b.kiste(0, 28, -30.9, 9.4, 19.8, 0.8, 4, 0.14);
    for (const s of [-1, 1]) for (const x of S) schaft(b, s * x, -8, 8.5, 55, 4.1);
    // Gebälk: Architrav, blauer Fries mit goldenen Triglyphen, Gesims
    b.kiste(0, 59.4, -19, 57.4, 1.9, 15.4, 0, 0); b.kiste(0, 61.5, -19, 57.8, 0.32, 15.8, 1); b.kiste(0, 64.4, -19, 56.8, 2.7, 14.9, 2, -0.02);
    for (let i = 0; i < 17; i++) { const x = -54.4 + i * 6.8; b.kiste(x, 64.4, -3.9, 1.5, 2.6, 0.4, 0, 0.02); for (const u of [-0.75, 0.75]) b.kiste(x + u, 64.4, -3.4, 0.22, 2.3, 0.12, 1, -0.06); }
    b.kiste(0, 68, -19, 61, 1, 18, 0, 0.05); b.kiste(0, 69.2, -19, 61.6, 0.35, 18.6, 1, 0.03);
    // Giebel: blaues Feld, goldenes Rad, schräge Gesimse, Dach dahinter
    const h = 20, a = 60, s = h / a, l = hyp(s, 1); b.klotz(0, 69.4, -21, [[0, -1, 0, 0], [0, 0, 1, 14], [0, 0, -1, 15], [s, 1, 0, h / l], [-s, 1, 0, h / l]], 70, 7, -0.02);
    for (const q of [-1, 1]) { const nx = q * s / l, ny = 1 / l, tx = q / l, ty = -s / l; ziegel(b, q * a / 2 + nx * 0.5, 69.4 + h / 2 + ny * 0.5, -19, nx, ny, 0, tx, ty, 0, 17.4, 1.15, hyp(a, h) / 2 + 0.6, 0, 0.04); ziegel(b, q * a / 2 + nx * 1.9, 69.4 + h / 2 + ny * 1.9, -19, nx, ny, 0, tx, ty, 0, 17.9, 0.35, hyp(a, h) / 2 + 1, 1, 0.04); ziegel(b, q * a / 2 + nx * 2.3, 69.4 + h / 2 + ny * 2.3, -20.2, nx, ny, 0, tx, ty, 0, 17.6, 0.4, hyp(a, h) / 2 + 0.6, 8, 0); for (let i = 0; i < 12; i++) { const z = -5.6 - i * 2.7; b.kette([[q * 1 + nx * 2.6, 69.4 + h * (1 - 1 / a) + ny * 2.6, z, 0.62], [q * (a + 0.4) + nx * 2.6, 69.2 + ny * 2.6, z, 0.62]], 8, 0.08, 0.3); } }
    b.kette([[0, 92, -5, 1.1], [0, 92, -36, 1.1]], 1, 0, 0.3);
    rad3(b, 0, 76.8, -5.4, 4.5, 0.75, 1, 5); for (const q of [-1, 1]) { const V = []; for (let i = 0; i <= 34; i++) { const u = i / 34, x = 9.5 + u * 38, m = (1 - x / 60) * 20; V.push([q * x, 69.6 + m * (0.42 + 0.2 * sin(u * 15)), -6.2, 0.85 - u * 0.5]); } b.kette(V, 1, 0.02, 0.4); for (let i = 0; i < 5; i++) { const x = 14 + i * 7, m = (1 - x / 60) * 20; b.kugel(q * x, 69.6 + m * (i % 2 ? 0.72 : 0.2), -6, 1 - i * 0.12, i % 2 ? 1 : 5, 0.05); } } // Ranken
    // Akroterien: Goldspitzen auf First und Ecken
    b.kiste(0, 91.6, -6, 2.4, 1.6, 2.4, 0, 0.06); b.kette([[0, 92, -6, 1.9], [0, 98, -6, 1.2], [0, 107, -6, 0.3]], 1, 0.05, 0.25); for (const q of [-1, 1]) { b.kette([[0, 94, -6, 1], [q * 4.4, 97, -6, 0.8], [q * 6, 102, -6, 0.25]], 1, 0.04, 0.25); b.kiste(q * 59, 71.4, -5, 2, 1.6, 2, 0, 0.05); b.kette([[q * 59, 72, -5, 1.5], [q * 59.6, 78, -5, 0.9], [q * 61.4, 84, -5, 0.25]], 1, 0.05, 0.25); }
    return b.bild(M, 12);
  };
  const schaftDunkel = (b, x, z, y0, y1, R) => { zylinder(b, x, y0, y1, z, R, R * 0.86, 6, -0.1, 18); reif(b, y0 + 9, R * 1.04, 0.45, 1, -0.2, x, z); };
  // schwebende Speersäule auf einem Felsbrocken, v: Größe und Bruch
  const speer = (k, v) => { const b = new Bau(44, 96, 22, 66, k, v * 0.5 + 0.2), h = [46, 34, 24][v];
    b.klotz(0, -3, 0, [[0, 1, 0, 3], [0, -1, 0, 24], ...Array.from({ length: 9 }, (_, i) => [cos(i * 0.7 + v), -0.62, sin(i * 0.7 + v), 9 + h1(i, v) * 2.4, (h1(i, v + 4) - 0.5) * 0.1])], 30, 3); for (const [x, z, r] of [[-9, 4, 4], [8, 6, 3.4], [3, -8, 4]]) b.klotz(x, -2, z, brocken(x + 60 + v, r), r * 1.3, 3);
    b.kiste(0, 1, 0, 7, 1, 7, 0); b.kiste(0, 2.6, 0, 5.8, 0.7, 5.8, 0, 0.04); b.kiste(0, 3.6, 0, 6, 0.3, 6, 1); b.kiste(0, 3.8 + h * 0.1, 0, 4, h * 0.1, 4, 2); b.kiste(0, 3.8 + h * 0.2, 0, 4.4, 0.6, 4.4, 1); b.kiste(0, 3.8 + h * 0.6, 0, 3.8, h * 0.4, 3.8, 0, 0.02); b.kiste(0, 3.8 + h, 0, 4.4, 0.7, 4.4, 1, 0.04);
    b.klotz(0, 4.4 + h, 0, [[0, -1, 0, 0], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, q]) => [p, 0.3, q, 3.7])], 16, 0, 0.04);
    for (let i = 0; i < 26; i++) { const w = h1(i, v) * TAU; b.laub(cos(w) * (7 + h1(i, 3) * 4), 0.6 - h1(i, 5) * 5, sin(w) * (7 + h1(i, 3) * 4), 1.6 + h1(i, 6), cos(w) * 0.5, 0.6, sin(w) * 0.5, 4, (h1(i, 7) - 0.5) * 0.3, h1(i, 8) * TAU); }
    return b.bild([MM, GM, LM, { P: FELS, rau: 0.3 }, { P: EFEU }], v + 5); };
  // Statue: Arceus aus Marmor auf einem Sockel, das goldene Rad um den Leib. st 1 = angeschlagen
  const statue3 = (k, st, sp) => { const b = new Bau(56, 74, 28, 62, k, sp ? -0.62 : 0.62), Y = 11.4;
    b.klotz(0, 1.3, 0, acht(9.6, 1.3), 13, 0, -0.03); b.klotz(0, 6, 0, acht(7.6, 3.6), 11, 0, 0); b.klotz(0, 4, 0, acht(7.9, 0.45), 9, 1); b.klotz(0, 10, 0, acht(8.8, 0.9), 11, 0, 0.05); b.klotz(0, 10.6, 0, acht(9.05, 0.25), 10, 1, 0.03); b.klotz(0, 11, 0, acht(8.2, 0.3), 9, 0, 0.0);
    for (const s of [-1, 1]) for (const [z, hz, y] of [[5.4, 4.6, 13], [-6.4, -5.2, 12]]) { b.kette([[s * 2.4, Y + y, hz, 2.2], [s * 3, Y + 7.6, z + (z < 0 ? -1.4 : 0.8), 1.25], [s * 3, Y + 3.4, z, 0.85], [s * 3, Y + 2, z + 0.3, 1.05]], 0, 0.1, 0.14); b.kette([[s * 3, Y + 2.2, z + 0.3, 1.15], [s * 3.1, Y + 0.1, z + 1.3, 0.35]], 1, 0.03, 0.2); }
    b.kette([[0, Y + 13, -5.6, 3.3], [0, Y + 13.6, -1, 2.7], [0, Y + 14.4, 4.4, 3.7]], 0, 0.11, 0.12); b.kette([[0, Y + 15.6, 5.4, 3], [0, Y + 21, 7, 2], [0, Y + 26, 7.6, 1.7]], 0, 0.11, 0.12); // Leib und Hals
    b.kette([[0, Y + 27.4, 7.4, 2.3], [0, Y + 26.8, 10, 1.7], [0, Y + 25.8, 12.8, 0.7]], 0, 0.14, 0.12); b.kette([[0, Y + 28.6, 9.8, 0.6], [0, Y + 30.4, 7, 0.75], [0, Y + 31.4, 3, 0.5]], 1, 0.08, 0.25); for (const s of [-1, 1]) { b.kugel(s * 1.35, Y + 27.4, 9.6, 0.5, 2, 0.2); b.kette([[s * 1.6, Y + 28.4, 6.6, 1], [s * 3.4, Y + 30.6, 3.4, 0.7], [s * 4.4, Y + 31.6, 0, 0.2]], 0, 0.05, 0.25); }
    if (!st) b.kette([[0, Y + 28.6, 6.6, 2.1], [0, Y + 31.4, 2, 1.9], [0, Y + 32.2, -3, 1.3], [0, Y + 31, -8, 0.3]], 0, 0.13, 0.12); // Mähne
    b.kette([[0, Y + 14.6, -8, 2], [0, Y + 19, -11.4, 1.7], [0, Y + 20, -15, 1.2], [0, Y + 16, -19, 0.3]], 0, 0.11, 0.12); // Schweif
    for (let i = 0; i < 90; i++) { const w = i / 90 * TAU; if (st && i > 8 && i < 22) continue; b.kugel(cos(w) * 7.6, Y + 14.4 + sin(w) * 7.6, -1, 1, 1, 0.06); } for (let i = 0; i < 4; i++) { if (st && i === 0) continue; const w = PI / 4 + i * PI / 2, c = cos(w), s = sin(w); b.kette([[c * 7.4, Y + 14.4 + s * 7.4, -1, 1.8], [c * 13.4, Y + 14.4 + s * 13.4, -1, 0.25]], 1, 0.1, 0.2); b.kugel(c * 8, Y + 14.4 + s * 8, 0.3, 1.15, 2, 0.1); }
    if (st) for (const [x, z, r] of [[-11, 5, 2.4], [10, 8, 2], [4, 12, 1.6]]) b.klotz(x, r * 0.5, z, brocken(x + 40, r), r * 1.3, 0); return b.bild([MM, GM, { P: SMARAGD, glut: true }], 23); };
  const acht = (r, h) => [[0, 1, 0, h], [0, -1, 0, h], ...Array.from({ length: 8 }, (_, i) => [cos(i * PI / 4), 0, sin(i * PI / 4), r])];
  // Säule im Kampf: st 1 = abgebrochen
  const saeule = (k, st) => { const b = new Bau(40, 66, 20, 53, k, 0.2); b.kiste(0, 1.4, 0, 7.8, 1.4, 7.4, 0, -0.02); b.kiste(0, 3, 0, 7, 0.35, 6.6, 1); if (!st) { schaft(b, 0, 0, 3.2, 38, 4.9); b.kiste(0, 41.3, 0, 7.3, 0.35, 7, 1, 0.05); b.kiste(0, 42, 0, 6.6, 0.5, 6.3, 0, 0); }
    else { schaft(b, 0, 0, 3.2, 24, 4.9, 0); b.klotz(0.4, 24, 0, brocken(12, 4.6, { h: 0.7 }), 7, 0, 0.05); b.klotz(9.4, 2, 6, brocken(14, 3.6), 4.8, 0); b.klotz(-8, 1.4, 8, brocken(17, 2.6), 3.6, 0); b.klotz(-10, 1, 3, brocken(19, 1.7), 2.4, 1); } return b.bild([MM, GM, LM], 85); };
  // Himmelsspiegel: goldener Ring mit vier Spitzen wie das Rad, Marmorfuß
  const spiegel3 = k => { const b = new Bau(48, 64, 24, 54, k, 0); b.klotz(0, 1.3, 0, acht(8, 1.3), 11, 0, -0.02); b.klotz(0, 3.4, 0, acht(6, 0.9), 8, 0, 0.04); b.klotz(0, 4.5, 0, acht(5.4, 0.3), 7, 1); b.kette([[0, 4.6, 0, 2.2], [0, 7.4, 0, 1.1], [0, 10.4, 0, 1.6]], 1, 0.02, 0.2); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; b.kugel(cos(a) * 9.8, 25.4 + sin(a) * 14.4, 0, 1.15, 1, i % 15 < 2 ? 0.14 : 0.02); } for (let i = 0; i < 4; i++) { const a = [0.62, PI - 0.62, PI + 0.62, -0.62][i], c = cos(a), s = sin(a); b.kette([[c * 10, 25.4 + s * 14.6, 0, 1.9], [c * 15.4, 25.4 + s * 24 - (s > 0 ? 0 : -4), 0, 0.25]], 1, 0.08, 0.2); b.kugel(c * 10.2, 25.4 + s * 14.8, 1.4, 1.15, 2, 0.1); } b.kette([[0, 40, 0, 1.8], [0, 46.6, 0, 0.3]], 1, 0.08, 0.2); return b.bild([MM, GM, { P: SMARAGD, glut: true }], 9); };
  // Feuerschale: goldener Kelch auf Marmor
  const schale = k => { const b = new Bau(24, 26, 12, 20, k, 0); b.klotz(0, 1, 0, acht(4.2, 1), 6, 0); b.kette([[0, 2, 0, 1.6], [0, 5, 0, 1], [0, 8, 0, 1.4]], 1, 0, 0.2); zylinder(b, 0, 8, 12, 0, 2.2, 5.6, 1, 0.02, 20); reif(b, 12.2, 5.5, 0.65, 0, 0.08); zylinder(b, 0, 11.6, 12, 0, 4.8, 4.8, 2, -0.2, 16); return b.bild([MM, GM, { P: ['#5a1c08', '#a84010', '#f08420', '#ffd060', '#fff4c0'] }], 3); };
  const fels = (k, i) => WALD.fels(k, i, 0, [{ P: FELS, rau: 0.26 }], 'tp');

  // ======== Plattform ========
  // Abstand nach innen zur Kante und Strecke entlang der Kante (für den Mäander)
  const KANTE = E.map(([x, y], i) => { const [u, v] = E[(i + 1) % 8], l = hyp(u - x, v - y); return { x, y, tx: (u - x) / l, ty: (v - y) / l, l }; });
  const zurKante = (x, y, o) => { let d = 1e9; for (const k of KANTE) { const e = (y - k.y) * k.tx - (x - k.x) * k.ty; if (e < d) { d = e; o.s = (x - k.x) * k.tx + (y - k.y) * k.ty; o.l = k.l; } } o.d = d; return o; };
  // Mäander: 1 = Linie. s 0–1 entlang, v 0–1 quer
  const MAE = ['1111110', '1000010', '1011010', '1010010', '1011110', '1000000', '1111111'].map(z => [...z].map(Number)), maeander = (s, v) => v < 0 || v >= 1 ? 0 : MAE[fl(v * 7)][fl(fr(s) * 7)];
  const unten = x => x < 42 ? 252 + (x + 12) * 52 / 54 : x > 174 ? 304 - (x - 174) * 52 / 54 : 304; // untere Kante
  // Hufspuren: von der Treppe um die Statue zur Mitte
  const SPUR = (() => { const P = [[108, 93], [99, 99], [91, 108], [88, 119], [90, 131], [95, 142], [101, 153], [106, 164], [108, 175]], L = []; for (let i = 0; i < P.length - 1; i++) { const [x, y] = P[i], [u, v] = P[i + 1], a = Math.atan2(v - y, u - x); for (const s of [0, 0.5]) { const q = (i * 2 + (s ? 1 : 0)) % 2 ? 1 : -1; L.push([x + (u - x) * s - sin(a) * 3 * q, y + (v - y) * s + cos(a) * 2.4 * q, a]); } } return L; })();
  const huf = (c, x, y, a, s = 1) => { c.save(); c.translate(x, y); c.scale(1, 0.8); c.rotate(a); c.beginPath(); c.moveTo(3.3 * s, 0); c.quadraticCurveTo(0.8 * s, -2.1 * s, -1.9 * s, -1.5 * s); c.quadraticCurveTo(-1 * s, 0, -1.9 * s, 1.5 * s); c.quadraticCurveTo(0.8 * s, 2.1 * s, 3.3 * s, 0); c.fill(); c.restore(); };
  const rad2 = (c, x, y, R, f, al) => { c.save(); c.globalAlpha = al; c.strokeStyle = f; c.lineWidth = R * 0.2; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); for (let j = 0; j < 4; j++) { const a = PI / 4 + j * PI / 2; poly(c, [x + cos(a - 0.24) * R, y + sin(a - 0.24) * R, x + cos(a) * R * 1.8, y + sin(a) * R * 1.8, x + cos(a + 0.24) * R, y + sin(a + 0.24) * R], f); } c.restore(); }; // Rad im Licht des Tores
  const TAFELN = TAFEL.map((k, i) => { const a = (i + 0.5) / 18 * TAU - PI / 2; return [MX + cos(a) * RAD, MY + sin(a) * RAD * F, a, k]; });
  const SCHALEN = [[42, 90], [174, 90], [-4, 139], [220, 139], [-4, 250], [220, 250]], INSELN = [[-3, 92, 0.5, 0], [221, 86, 0.54, 1]];
  const LX = 108, LY = 15, LR = 42; // Lichtring hinter dem Giebel
  // Der Ring selbst wird im bewegten Teil gemalt: Im Hintergrundbild würde er sich oben in der Fortsetzung spiegeln (clBackdrop)
  const lichtring = (c, x, y) => { c.globalCompositeOperation = 'source-over'; for (const [w, a, f] of [[10, 0.16, '#ffd060'], [6, 0.34, '#ffc850'], [3.4, 0.95, '#ffd976'], [1.4, 1, '#fffbe4']]) { c.strokeStyle = A(f, a); c.lineWidth = w; c.beginPath(); c.arc(x, y, LR, 0, TAU); c.stroke(); } c.lineWidth = 0.8; c.strokeStyle = A('#ffe9a4', 0.9); c.beginPath(); c.arc(x, y, LR - 6, 0, TAU); c.stroke(); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 4 ? 1.6 : 4; line(c, 'rgba(255,233,164,0.9)', 0.7, x + cos(a) * (LR - 6 - l), y + sin(a) * (LR - 6 - l), x + cos(a) * (LR - 6), y + sin(a) * (LR - 6)); } };
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.8 : 0.5, Y1 = V.y + V.h;
    // ---- Himmel: oben Nacht mit Sternen, zum Horizont hin Gold ----
    { const P = hexes(['#2a2468', '#4c3a94', '#8c5cb4', '#dc86b0', '#ffb890', '#ffe0a0', '#fff4d0']); field(c, V.x, V.y, V.w, HOR + 14 - V.y, klein ? 2 : 0.8, (x, y) => { const v = (y - V.y) / (HOR + 10 - V.y), l = Math.exp(-(((x - LX) / 78) ** 2 + ((y - LY - 8) / 56) ** 2)), w = rausch(x / 34 + y / 60, y / 5 + 20) - 0.5; return ramp(P, v * v * 0.5 + v * 0.36 + l * 0.42 + w * cl(v * 1.6) * 0.16); }); }
    for (let i = 0; i < 70; i++) { const x = V.x + r() * V.w, y = V.y + r() * r() * 56, s = 0.22 + r() * 0.5, a = (0.35 + r() * 0.6) * cl((abs(x - LX) - 26) / 40 + 0.15); oval(c, x, y, s, s, A('#ffffff', a)); if (i % 9 === 0) glow(c, x, y, 3.4, '#dfe8ff', a * 0.8); }
    // ---- Lichtring: Arceus' Rad aus Licht ----
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, LX, LY, 104, '#ffcf7a', 0.5); glow(c, LX, LY + 8, 62, '#fff0b8', 0.55); if (klein) lichtring(c, LX, LY); c.restore();
    // ---- Berggipfel über den Wolken ----
    for (const [x, w, h, f] of [[-14, 34, 27, 0.5], [22, 26, 16, 0.66], [238, 38, 31, 0.46], [196, 24, 15, 0.66]]) { const T = ['#6a5cae', '#ffe8dc'].map(q => mix(q, '#ffc49c', f * 0.55)), B = HOR + 6, z = []; for (let i = 0; i <= 12; i++) { const u = i / 12; z.push([x - w + u * w * 2, B - h * (1 - abs(u * 2 - 1)) ** 1.15 + (i % 12 && i !== 6 ? (h1(i, w) - 0.5) * 4 : 0)]); } poly(c, [...z.flat(), x + w, B, x - w, B], T[0]); const K1 = z.slice(3, 10); poly(c, [...K1.flat(), ...K1.slice().reverse().flatMap(([a, b], i) => [a, b + h * (0.12 + (i % 2) * 0.16)])], T[1]); poly(c, [z[6][0], z[6][1], ...z.slice(7, 13).flat(), x + w * 0.24, B, x + w * 0.1, B - h * 0.5], A('#4a3a8c', 0.24)); }
    // ---- Wolkenmeer ----
    { const PU = []; for (let j = 0; j < 17; j++) { const y = HOR + 4 + j * j * 0.62 + j * 7, s = 9 + j * 1.5; for (let x = V.x - 14 + (j % 2) * s; x < V.x + V.w + 14; x += s * 1.25) if (y > 330 || x < 34 + (y > 250 ? 60 : 0) || x > 182 - (y > 250 ? 60 : 0) || y < 96) PU.push([x + (h1(x, j) - 0.5) * s, y + (h1(j, x) - 0.5) * s * 0.7, s * (0.7 + h1(x, j + 5) * 0.75)]); }
      const hh = raster(V, (x, y) => { let m = 0; for (const [a, b, s] of PU) { const u = (x - a) / s, v = (y - b) / (s * 0.74), q = 1 - u * u - v * v; if (q > 0) { const z = Math.sqrt(q) * s * 0.8 + b * 0.03; if (z > m) m = z; } } return m; }, klein ? 2 : 1);
      c.save(); c.beginPath(); c.rect(V.x, HOR, V.w, Y1 - HOR); c.clip(); karte(c, { x: V.x, y: HOR - 2, w: V.w, h: Y1 - HOR + 2 }, klein ? 1.8 : 0.7, (x, y, o) => { const w = rausch(x / 11, y / 7) - 0.5, w2 = rausch(x / 5 + 7, y / 3.6) - 0.5, h = Math.max(hh(x + w * 7 + w2 * 3, y + w * 4 + w2 * 2), 6.5 + w * 3), t = cl((y - HOR) / 60); o.h = h * 0.3 + w * 0.9; o.v = 0.05 + cl(h / 17) * 0.36 - 0.2 + (1 - t) * 0.24 * Math.exp(-(((x - LX) / 90) ** 2)) + (1 - t) * 0.1 - cl((y - 200) / 160) * 0.1; }, [WOLKE], { sch: 0.2, lang: 14, key: 0.9 }); c.restore(); for (let i = 0; i < 46; i++) { const x = V.x + i * 6.1, s = 5 + h1(i, 61) * 6; mist(c, x, HOR + 3 - h1(i, 62) * 2, s * 1.7, s * 0.62, mix('#ffe2c4', '#e8b4c4', cl(abs(x - LX) / 150)), 0.95); } mist(c, LX, HOR + 1, 200, 11, '#fff0c8', 0.5); mist(c, V.x + 20, HOR, 70, 7, '#ffe6d0', 0.8); mist(c, V.x + V.w - 20, HOR, 70, 7, '#ffe6d0', 0.8); }
    for (const [x, y, s, v] of [[14, 57, 0.28, 2], [203, 54, 0.25, 0], [-20, 58, 0.2, 1]]) put(c, fest('tpi' + v, BS, k => speer(k, v)), x, y, s, s); // ferne Säulen
    // ---- Fels unter der Plattform ----
    { const L = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 19; i++) { const u = (i + (j % 2) * 0.5) / 18.5, x = -5 + u * 226, y = unten(x) + 19 + j * 13, m = 326 - 0.0042 * (x - 108) ** 2 + 26; if (y < m + (h1(i, j) - 0.5) * 9) L.push([x + (h1(i, j + 7) - 0.5) * 5, y, 0.62 + h1(j, i) * 0.3 - j * 0.04, (i + j) % 3, j]); } L.sort((a, b) => b[4] - a[4]); for (const [x, y, s, i, j] of L) { put(c, fels(BS, i), x, y + 6, s * (x > 108 ? -1 : 1) * 1.05, s * 1.1); } c.save(); c.globalCompositeOperation = 'source-atop'; c.restore(); }
    // ---- Seitenwand: Lippe, Goldband, Marmorfelder mit blauen Einlagen, Sockel ----
    { const H0 = 17; field(c, -13, 251, 242, 72, klein ? 1.6 : 0.4, (x, y) => { const d = y - unten(cl(x, -12, 228)); if (x < -12 || x > 228 || d < -1 || d > H0) return [0, 0, 0, 0]; const li = x < 42, re = x > 174, s = li ? (x + 12) * 1.39 : re ? (x - 174) * 1.39 : x - 42, n = li ? 75 : re ? 75 : 132, fe = n / Math.round(n / 12), u = fr(s / fe), e = Math.min(u, 1 - u) * fe; let P = 0, v = li ? 0.7 : re ? 0.36 : 0.56; const w = (rausch(x / 6, y / 5) - 0.5) * 0.14;
        if (d < 2.6) v += 0.2 - d * 0.05; else if (d < 4) { P = 1; v += 0.1 - (d - 2.6) * 0.16; } else if (d < 13.4) { v -= 0.05 + cl((6.4 - d) / 2.4) * 0.2; if (e > 1.5 && d > 5.8 && d < 12.2) { const a = Math.min(e - 1.5, d - 5.8, 12.2 - d); if (a < 0.6) { P = 1; v -= 0.02; } else { P = 2; v -= 0.06 + cl((8 - d) / 2) * 0.14; const g = abs(u - 0.5) * fe * 0.9 + abs(d - 9); if (g < 1.7) { P = 1; v += 0.2; } } } else if (e < 0.35) v -= 0.18; } else if (d < 14.6) { P = 1; v -= 0.08; } else v += 0.03 - (d - 14.6) * 0.09;
        return [...ramp(PAL[P], v + w), cl(Math.min(H0 - d, x + 12, 228 - x) * 1.6)]; }); }
    // ---- Boden: heller Marmor, goldener Rand mit Mäander, in der Mitte das Rad ----
    const o1 = {}, q1 = cells(5), q2 = cells(23); c.save(); c.beginPath(); E.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
    karte(c, { x: -13, y: 83, w: 242, h: 222 }, klein ? 1.8 : 0.4, (x, y, o) => {
      zurKante(x, y, o1); const d = o1.d, dx = x - MX, dy = (y - MY) / F, R = hyp(dx, dy), a = Math.atan2(dy, dx), g = rausch(x / 26 + 3, y / 20), k = rausch(x / 7, y / 6), licht = Math.exp(-((dx / 100) ** 2 + ((y - 150) / 96) ** 2));
      o.h = 0; o.m = 0; o.v = -0.08 + (g - 0.5) * 0.16 + (k - 0.5) * 0.04 + licht * 0.1 - cl((y - 230) / 90) * 0.06;
      const ad = q1(x / 30 + (k - 0.5) * 0.5 + g, y / 24 + (g - 0.5) * 0.8)[0]; if (ad < 0.05) o.v -= (1 - ad / 0.05) * 0.075; // Adern
      const gold = (v = 0) => { o.m = 1; o.h = 0.45; o.v = v + (k - 0.5) * 0.12 + licht * 0.06; };
      if (d < 13) { // Rand
        if (d < 2.8) { o.h = 1.6; o.v += 0.06; } else if (d < 3.9) gold(0.04); else if (d < 11.1) { const n = Math.max(1, Math.round(o1.l / 8.2)); o.m = 2; o.h = -0.2; o.v = -0.22 + (g - 0.5) * 0.14 + licht * 0.08; if (o1.s > 1.5 && o1.s < o1.l - 1.5 && maeander(o1.s / o1.l * n, (d - 4.8) / 5.4)) gold(0.02); } else if (d < 12.1) gold(0.04); else o.v -= 0.05; return; }
      // glatt poliert, ohne Plattenfugen: nur zwei feine Goldlinien fassen das Rad ein
      { const l = abs(R - RAD - 31); if (l < 0.42 && d > 15) gold(-0.04); }
      // Rad: Ring mit Goldrändern, vier Spitzen, Linien zur Mitte
      const b = abs(R - RAD), w4 = abs(fr(a / (PI / 2) + 0.5) - 0.5) * PI / 2, quer = sin(w4) * R, lang = cos(w4) * R; // Abstand zur nächsten Achse
      if (b < 5.6) { if (b > 4.5) gold(0.05); else { o.m = 2; o.v = -0.26 + (g - 0.5) * 0.16 + licht * 0.08; } }
      else if (R > RAD && lang > RAD + 4 && lang < RAD + 27) { const br = 6.4 * (1 - (lang - RAD - 4) / 23) ** 0.8; if (quer < br) { gold(quer < br * 0.16 ? 0.16 : fr(a / (PI / 2) + 0.5) > 0.5 ? 0.08 : -0.08); o.h = 0.4 + (br - quer) * 0.16; } }
      else if (R < RAD) { if (R > 26 && quer < 0.7) gold(0.02); else if (abs(R - 43) < 0.45) gold(-0.02); else if (R > 26 && R < 34 && lang < 26 + 8 * (1 - quer / 4)) { if (quer < 4) gold(fr(a / (PI / 2) + 0.5) > 0.5 ? 0.08 : -0.06); }
        if (R < 26) { if (R > 24.6) gold(0.08); else if (R > 23.4) { o.v -= 0.02; } else if (R > 22.8) gold(0); else { const n = rausch(x / 8 + 9, y / 5 + 4), sp = fr((a / TAU + Math.log(R + 3) * 0.42) * 2); o.m = 3; o.h = -0.3; o.v = -0.3 + n * 0.24 + (1 - abs(sp * 2 - 1)) * 0.36 * cl(1.15 - R / 23) + Math.exp(-R * R / 40) * 0.5; const [z, id] = q2(x / 2.3, y / 1.9); if (id > 0.9 && z > 0.5) o.v += 0.5; } } } // Sternenhimmel, aus dem alles entstand
    }, [MARMOR, GOLD, LAPIS, NACHT], { amb: [1, 0.985, 0.97], key: 1.02, sch: 0.25, lang: 8 });
    c.restore();
    // Tafeln im Ring
    for (const [x, y, , k] of TAFELN) { oval(c, x, y + 0.3, 3.5, 2.8, '#7a4a12'); oval(c, x, y, 3.3, 2.6, '#ffdc80'); oval(c, x, y, 2.6, 2, mix(k, '#1c1040', 0.4)); oval(c, x, y, 2.3, 1.7, k); oval(c, x - 0.7, y - 0.5, 0.9, 0.5, A('#ffffff', 0.75)); }
    // Hufspuren
    for (const [x, y, a] of SPUR) { c.fillStyle = 'rgba(120,70,20,0.34)'; huf(c, x + 0.35, y + 0.45, a, 1.12); c.fillStyle = '#e8b040'; huf(c, x, y, a, 1.05); c.fillStyle = '#ffe9a4'; huf(c, x - 0.2, y - 0.2, a, 0.62); }
    // ---- Tempel und was am Rand steht ----
    c.save(); c.beginPath(); E.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.clip(); for (let i = 0; i < 6; i++) poly(c, [42, 84, 176, 84, 180 + i * 2, 93 + i * 1.5, 50 + i * 2, 93 + i * 1.5], SM + '0.045)'); c.restore();
    put(c, fest('tpt', BS, tempel), 108, 89); rad2(c, 108, 57, 5, '#d8902c', 0.75); glow(c, 108, 60, 34, '#ffd878', 0.3, 30); c.save(); c.globalCompositeOperation = 'lighter'; const L = lin(c, 0, 80, 0, 134, [0, 'rgba(255,226,150,0.075)'], [1, 'rgba(255,226,150,0)']); for (let i = 0; i < 6; i++) poly(c, [97 + i, 82, 119 - i, 82, 140 - i * 3.4, 134, 76 + i * 3.4, 134], L); c.restore();
    const Z = [], stell = (x, y, s, sw, sh, f) => Z.push([y, () => { oval(c, x + sw * 0.4, y + sh * 0.4, sw, sh, SM + '0.3)'); oval(c, x + 0.6, y + 0.4, sw * 0.7, sh * 0.7, SM + '0.3)'); put(c, f(), x, y, s, s); }]);
    for (const [x, y] of SCHALEN) stell(x, y, 0.92, 6, 2.6, () => fest('tps', BS, schale));
    // etwas Leben in den Ritzen: Gras und rosa Gracidea
    if (!klein) for (const [x, y, n] of [[61, 96, 5], [157, 95, 4], [9, 262, 4], [198, 128, 3], [212, 262, 4]]) Z.push([y + 3, () => { for (let i = 0; i < n; i++) { const u = x + (r() - 0.5) * 11, v = y + (r() - 0.5) * 5; bueschel(c, u, v + 1.4, 3 + r() * 1.8, r, EFEU.slice(1, 4)); if (i % 2 === 0) blume(c, u, v - 0.6, 1.5 + r() * 0.5, '#ff8cc0', r); } }]);
    if (klein) { for (const [x, y, s, v] of INSELN) Z.push([0, () => put(c, fest('tpi' + v, BS, k => speer(k, v)), x, y, s, s)]); for (const o of C.obst) { const f = { pillar: () => saeule(BS, 0), statue: () => statue3(BS, 0, o.y > 200), mirror: () => spiegel3(BS) }[o.kind]; if (o.kind === 'mirror') Z.push([o.y - 0.1, () => oval(c, o.x, o.y - 25.4 * K.BAU.CT, 9.6, 12.4, '#9ad4f4')]); stell(o.x, o.y, 1, 9, 4, f); } }
    for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    vignette(c, V, '#3a1c6a', 0.26);
  });
  const PAL = [MARMOR, GOLD, LAPIS].map(hexes);

  // ======== Objekte ========
  ersetze(ID, {
    pillar(g, c, o, x, y) { const st = o.hitT === null && o.hp === 1 ? 0 : stufe(o); put(c, fest('tpp' + st, sk(g), k => saeule(k, st)), x, y); return st ? 26 : 42; },
    statue(g, c, o, x, y, t) { const st = stufe(o), sp = o.y > 200 ? 1 : 0; put(c, fest('tpa' + st + sp, sk(g), k => statue3(k, st, sp)), x, y); if (st) riss(c, x, y + 1, 11, 0.7); const q = fr(up(t) / 5 + sp * 0.5); if (q < 0.16) glow(c, x + (sp ? -4 : 4), y - 26 + q * 20, 8, '#fff4c0', 0.8 * sin(q / 0.16 * PI)); return 46; },
    mirror(g, c, o, x, y, t) { const my = y - 25.4 * K.BAU.CT, st = stufe(o);
      put(c, spr('tpsg', 24, 32, 12, 16, c => { c.beginPath(); c.ellipse(0, 0, 9.8, 12.7, 0, 0, TAU); c.clip(); c.fillStyle = lin(c, -4, -13, 4, 13, [0, '#5a6cc8'], [0.36, '#8cc4f4'], [0.62, '#ffe4c4'], [0.8, '#ffd0b0'], [1, '#c89cc8']); c.fillRect(-12, -16, 24, 32); for (const [a, b, s] of [[-5, 7, 5], [2, 9, 6], [7, 6, 4], [-2, 5, 3.4]]) mist(c, a, b, s * 1.3, s, '#fffaf0', 0.9); mist(c, 0, -13, 12, 5, '#1c1c5c', 0.5); }), x, my);
      c.save(); c.beginPath(); c.ellipse(x, my, 9.2, 12, 0, 0, TAU); c.clip(); const z = fr(up(t) / 6 + x / 300) * 46 - 23; poly(c, [x - 7 + z, my + 14, x + 3 + z, my - 14, x + 7 + z, my - 14, x - 3 + z, my + 14], 'rgba(255,255,255,0.34)'); poly(c, [x + z, my + 14, x + 9 + z, my - 14, x + 10.4 + z, my - 14, x + 1.4 + z, my + 14], 'rgba(255,255,255,0.26)'); c.restore();
      put(c, fest('tpm', sk(g), spiegel3), x, y); if (st) { line(c, 'rgba(40,24,80,0.85)', 0.8, x - 3, my - 11, x + 1, my - 3, x - 4, my + 3, x + 1, my + 11); line(c, 'rgba(255,255,255,0.8)', 0.5, x + 1, my - 3, x + 8, my + 2); } if (o.actT && t - o.actT < 0.3) glow(c, x, my, 30, '#ffffff', 1 - (t - o.actT) / 0.3); return 42; }
  });
  // Sonnentor: Ring aus Marmor und Gold, darin wirbelndes Licht
  K.TORE.sun = (g, c, x, y, t) => {
    oval(c, x + 3, y + 2.6, 17.4, 9.8, SM + '0.32)'); put(c, fest('tpo', sk(g), k => { const b = new Bau(56, 46, 28, 27, k); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, X = cos(a) * 15.4, Zz = sin(a) * 14.6; ziegel(b, X, 1.5, Zz, cos(a), 0, sin(a), 0, 1, 0, 2.86, 2.4, 1.7, i % 4 === 0 ? 2 : 0, (h1(i, 4) - 0.5) * 0.06); if (i % 4 === 0) b.kugel(X, 3.4, Zz, 1.2, 1, 0.12); } reif(b, 3, 12.9, 0.5, 1, 0.06); reif(b, 2.2, 17.8, 0.5, 1, 0); return b.bild([MM, GM, LM], 95); }), x, y);
    oval(c, x, y, 12.4, 6.6, rad(c, x, y, 0, x, y, 12.4, [0, '#fff8d8'], [0.45, '#ffc84a'], [1, '#c8641c'])); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(1, 0.53); c.rotate(t * 1.8); put(c, spr('tpow', 32, 32, 16, 16, c => { for (let q = 0; q < 4; q++) for (let i = 0; i < 36; i++) { const u = i / 36, a = q * TAU / 4 + u * 3.6, d = 1 + u * 10.4; glow(c, cos(a) * d, sin(a) * d, 2.4 - u, q % 2 ? '#fff8d0' : '#ffd04d', 0.55 * (1 - u * 0.6)); } }), 0, 0); c.restore();
    al(c, 0.5 + 0.14 * sin(t * 2 + x), () => put(c, spr('tpos', 28, 34, 14, 30, c => { c.fillStyle = lin(c, 0, -28, 0, 0, [0, 'rgba(255,226,130,0)'], [1, 'rgba(255,226,130,0.6)']); poly(c, [-12, 0, -9.4, -28, 9.4, -28, 12, 0], c.fillStyle); }), x, y)); for (let i = 0; i < (g.lite ? 3 : 6); i++) { const q = fr(up(t) * 0.42 + i / 6); glow(c, x + sin(i * 2 + t) * 9, y - q * 26, 2.4, i % 2 ? '#fffbe0' : '#ffd04d', sin(q * PI)); }
  };
  // brüchige Platten: gesprungener Marmor, darunter der Himmel
  const platte3 = (k, r, loch) => { const b = new Bau(44, 36, 22, 19, k, 0), R = r * 0.75 / K.BAU.ST; if (loch) for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, q = Math.max(abs(cos(a)), abs(sin(a))); b.klotz(cos(a) / q * r, -0.7, sin(a) / q * R, brocken(j + 3, 2.1 + h1(j, 2) * 0.6), 3.2, j % 5 === 2 ? 1 : 0, (h1(j, 3) - 0.5) * 0.12); } else [[-0.56, -0.46, 0.44, 0.54], [0.44, -0.56, 0.56, 0.44], [-0.4, 0.54, 0.6, 0.46], [0.6, 0.44, 0.4, 0.56]].forEach(([u, v, a, e], j) => b.klotz(u * r, 0.2 + h1(j, 3) * 0.6, v * R, [[1, 0, 0, a * r - 0.4], [-1, 0, 0, a * r - 0.4], [(h1(j, 5) - 0.5) * 0.14, 1, (h1(j, 6) - 0.5) * 0.14, 0.8], [0, -1, 0, 0.8], [0, 0, 1, e * R - 0.5], [0, 0, -1, e * R - 0.5], [0.7, 0.7, 0, a * r * 0.7], [-0.7, 0.7, 0, a * r * 0.7]], r * 1.4, 0, (h1(j, 8) - 0.5) * 0.1 - 0.07)); return b.bild([{ P: MARMOR, rau: 0.2 }, GM], 25); };
  K.KLAPPE[ID] = (g, c, k, t) => { const r = k.r, R = r * 0.75; if (k.st === 'hole') { put(c, spr('tph' + r, 44, 34, 22, 17, c => { c.fillStyle = lin(c, 0, -R, 0, R, [0, '#5a3c94'], [0.4, '#d488b4'], [1, '#ffe0c0']); c.fillRect(-r, -R, r * 2, R * 2); mist(c, -3, R * 0.6, 9, 5, '#fffaf0', 0.8); mist(c, 6, R * 0.8, 7, 4, '#fffaf0', 0.8); c.fillStyle = 'rgba(40,20,70,0.5)'; c.fillRect(-r, -R, r * 2, 3); c.fillRect(-r, -R, 2, R * 2); }), k.x, k.y); put(c, fest('tpx1' + r, sk(g), z => platte3(z, r, 1)), k.x, k.y); if (rnd() < 0.05) g.part(k.x + (rnd() - 0.5) * r, k.y, 0, 14, 0.5, '#f8ecd8', 1); return; }
    const sh = k.st === 'crack' ? sin(t * 60) * 1.1 : 0; c.fillStyle = 'rgba(90,58,100,0.42)'; c.fillRect(k.x - r - 0.5, k.y - R - 0.5, r * 2 + 1.8, R * 2 + 1.8); put(c, fest('tpx0' + r, sk(g), z => platte3(z, r, 0)), k.x + sh, k.y); const wear = k.st === 'crack' ? 1 : Math.max(0.2, Math.min(1, k.load / 1.3)), n = Math.ceil(wear * 6); for (let j = 0; j < n; j++) { const a = j * 1.05 + 0.4, l = 3 + wear * r * 0.8, P = [k.x + sh, k.y]; for (let q = 2; q < l; q += 2) P.push(k.x + sh + cos(a + sin(q * 0.7 + j) * 0.4) * q, k.y + sin(a + sin(q * 0.7 + j) * 0.4) * q * 0.7); line(c, 'rgba(70,40,90,0.85)', 0.8, ...P); }
    if (k.st === 'crack' && rnd() < 0.7) g.part(k.x + (rnd() - 0.5) * r * 2, k.y + 4, (rnd() - 0.5) * 16, -14, 0.5, '#f8ecd8', 1, 90); };
  K.WARM[ID] = S => [() => fest('tpp0', S, k => saeule(k, 0)), () => fest('tpa00', S, k => statue3(k, 0, 0)), () => fest('tpa01', S, k => statue3(k, 0, 1)), () => fest('tpm', S, spiegel3), ...INSELN.map(([, , , v]) => () => fest('tpi' + v, S, k => speer(k, v)))];
  K.SPLITTER[ID] = i => spr('tpsp' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8, P = [MARMOR, MARMOR, GOLD, MARMOR, LAPIS][i % 5]; poly(c, [-s, s * 0.6, -s * 0.3, -s, s, -s * 0.2, s * 0.5, s * 0.8], P[1]); poly(c, [-s, s * 0.6, -s * 0.3, -s, s * 0.3, -s * 0.1, 0, s * 0.7], P[3]); });
  K.FX[ID] = (g, ev) => { if (ev.v !== 'treeland') return false; W.wackel(g, 0.25, 4); for (const u of [-18, 0, 18]) W.fx(g, 'staub', ev.x + u, ev.y + 3, 7, 0, ['#b8a4bc', '#dccccc', '#f4e8dc', '#fffaf0']); if (K.truemmer) K.truemmer(g, ev.x, ev.y, 14, 1.1); return true; }; // true = hier fertig

  // ======== bewegter Teil, ohne Tiere ========
  const schatten = q => spr('tpos' + q, 74, 40, 22, 14, c => { if (q === 'pillar') kastenSchatt(c, 7.6, 7, 36, 0.3); else if (q === 'statue') { kastenSchatt(c, 8.6, 8.4, 11, 0.3); c.fillStyle = 'rgba(8,14,20,0.26)'; c.beginPath(); c.ellipse(20, 9, 15, 5.4, 0.36, 0, TAU); c.fill(); } else { kastenSchatt(c, 7, 6.6, 4, 0.3); c.fillStyle = 'rgba(8,14,20,0.24)'; c.beginPath(); c.ellipse(19, 8.6, 13, 4.4, 0.34, 0, TAU); c.fill(); } });
  // farbiger Schein, der auch auf hellem Marmor zu sehen ist (glow addiert nur und verschwindet dort)
  const schein = (c, x, y, r, f, a, ry = r * F) => al(c, Math.min(1, a), () => put(c, spr('tpsc' + f, 40, 40, 20, 20, c => { c.fillStyle = rad(c, 0, 0, 0, 0, 0, 19, [0, f], [0.35, A(f, 0.75)], [1, A(f, 0)]); c.fillRect(-20, -20, 40, 40); }), x, y, r / 19, ry / 19));
  const GANG = 20, LAUF = 7; // alle 20 s laufen die Hufspuren 7 s lang nacheinander auf, dann leuchten Rad und Tafeln
  const DACH = new Path2D(); K.LI[ID] = [[108, 66, 34, '#ffe09a', 0.2], [108, 104, 40, '#ffe0a0', 0.14], ...SCHALEN.map(([x, y]) => [x, y - 13, 22, '#ffb04a', 0.34, 1])];
  DACH.moveTo(-60, -60); DACH.lineTo(280, -60); DACH.lineTo(280, 50); DACH.lineTo(171, 50); DACH.lineTo(171, 8); DACH.lineTo(108, -11); DACH.lineTo(45, 8); DACH.lineTo(45, 50); DACH.lineTo(-60, 50); DACH.closePath(); // alles neben und über dem Dach
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const R = g.sim.rocks, li = g.lite, u = up(t);
    // Lichtring: vier Spitzen drehen sich langsam hinter dem Giebel, Funken laufen im Kreis
    c.save(); c.clip(DACH); c.globalCompositeOperation = 'lighter'; c.globalCompositeOperation = 'source-over'; put(c, spr('tpli', 104, 104, 52, 52, c => lichtring(c, 0, 0)), LX, LY); put(c, spr('tplr', 150, 150, 75, 75, c => { for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * PI / 2); c.fillStyle = lin(c, LR - 8, 0, LR + 16, 0, [0, '#ffc850'], [0.4, '#fff0b8'], [1, 'rgba(255,216,120,0.15)']); c.beginPath(); c.moveTo(LR - 8, 0); c.quadraticCurveTo(LR + 1, -4.6, LR + 16, 0); c.quadraticCurveTo(LR + 1, 4.6, LR - 8, 0); c.fill(); glow(c, LR, 0, 5, '#38dc94', 0.5); oval(c, LR, 0, 1.9, 1.6, '#c8ffe4'); c.restore(); } }), LX, LY, 1, 1, t * 0.09 + PI / 4); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (li ? 6 : 18); i++) { const a = -t * 0.13 + i / 18 * TAU * (li ? 3 : 1), b = 0.5 + 0.5 * sin(t * 1.4 + i * 2.1); glow(c, LX + cos(a) * (LR - 6), LY + sin(a) * (LR - 6), 3.4, TAFEL[i], 0.35 + 0.6 * b); } glow(c, LX, LY + 4, 64, '#fff0b8', 0.12 + 0.06 * sin(t * 0.8)); c.restore();
    for (const [i, [x, y, s, v]] of INSELN.entries()) put(c, fest('tpi' + v, sk(g), k => speer(k, v)), x, y + sin(t * 0.5 + i * 2.4) * 2.2, s, s);
    for (let i = 0; i < (li ? 3 : 6); i++) { const q = fr(u * (0.009 + (i % 3) * 0.003) + i / 6), x = V.x - 46 + q * (V.w + 92), y = [292, 314, 300, 322, 308, 326][i]; if (x < 34 || x > 182 || y > 324) mist(c, x, y, 40, 9, '#fff4e4', 0.42); }
    for (const [x, y] of SCHALEN) { flame(c, x, y - 9.6, 12, t + x); flame(c, x + 1.2, y - 9.2, 8, t * 1.1 + x + 3); if (rnd() < 0.03) g.part(x, y - 18, (rnd() - 0.5) * 6, -20, 0.8, '#ffe08a', 1); }
    // Arceus' Weg: die Spuren leuchten nacheinander auf, am Ende antwortet das Rad
    const q = u % GANG, n = SPUR.length; if (q < LAUF + 2) for (const [i, [x, y, a]] of SPUR.entries()) { const d = q - i / n * LAUF; if (d < 0 || d > 2) continue; const k = Math.min(1, d * 8) * (1 - d / 2); schein(c, x, y, 9, '#ffae1c', 0.95 * k, 7); schein(c, x, y, 5, '#ffe27a', k, 4); c.fillStyle = A('#ffffff', Math.round(k * 20) / 20); huf(c, x, y, a, 1.25); }
    const e = q - LAUF; if (e > 0 && e < 4.4) { const k = sin(Math.min(1, e / 4.4) * PI); glow(c, MX, MY, 28, '#8ab8ff', 0.9 * k, 21); const w = Math.min(1, e / 1.5); if (w < 1) ring(c, MX, MY, 24 + w * 38, (24 + w * 38) * F, A('#ffc23c', Math.round((1 - w * 0.6) * 20) / 20), 2.4); }
    for (const [i, [x, y, , k]] of TAFELN.entries()) { const d = e - 1.2 - i * 0.09, b = d > 0 && d < 2.4 ? Math.min(1, d * 6) * (1 - d / 2.4) : 0; if (b > 0.02 || !li) { schein(c, x, y, 6 + b * 9, k, 0.24 + 0.1 * sin(t * 1.6 + i) + b * 0.66); if (b) schein(c, x, y, 4, '#ffffff', b, 3.2); } }
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const b = sin(t * 1.3 + i * 2.4); if (b > 0) glow(c, MX + cos(i * 2.4 + 1) * (6 + i * 3), MY + sin(i * 2.4 + 1) * (5 + i * 2), 3, '#dcecff', b * 0.9); } c.globalCompositeOperation = 'source-over';
    for (const o of R) if (o.hp > 0 && ['pillar', 'statue', 'mirror'].includes(o.kind) && o.until !== Infinity) put(c, schatten(o.kind), o.x, o.y);
  };
  K.LICHT[ID] = (g, c, t, V) => { const w = g.sim.env && g.sim.env.wx; if (w) return; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const a = PI / 2 + (i - 2) * 0.34 + sin(t * 0.08 + i) * 0.05, l = 330, b = 0.05 + 0.024 * sin(t * 0.4 + i * 1.9), s = 0.05 + (i % 2) * 0.03; c.fillStyle = lin(c, LX, LY, LX + cos(a) * l, LY + sin(a) * l, [0, 'rgba(255,240,180,0)'], [0.24, A('#fff0b4', Math.round(b * 200) / 200)], [1, 'rgba(255,236,170,0)']); c.beginPath(); c.moveTo(LX, LY); c.lineTo(LX + cos(a - s) * l, LY + sin(a - s) * l); c.lineTo(LX + cos(a + s) * l, LY + sin(a + s) * l); c.fill(); } c.globalCompositeOperation = 'source-over'; };
  K.OBER[ID] = (g, c, t, V) => {
    W.malen(g, c, t); if (K.brkMalen) K.brkMalen(g, c, t);
    for (let i = 0; i < (g.lite ? 7 : 16); i++) { const p = up(t) * (0.04 + h1(i, 2) * 0.03) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + h1(i, n) * V.w + sin(t * 0.8 + i) * 6, y = 330 - q * 250 * (0.6 + h1(n, i) * 0.4) - 10; glow(c, x, y, i % 4 ? 1.9 : 3, i % 3 ? '#ffe9a0' : '#fffbe8', 0.85 * sin(q * PI)); } // goldener Lichtstaub steigt auf
  };
})(typeof self !== 'undefined' ? self : this);
