// Schiffswrack (ab v660 neu gemalt): Ein großes Holzschiff ist auf den Strand gelaufen und in zwei Hälften zerbrochen, das Heck liegt oben an der Düne, der Bug unten in der Brandung.
// Wünsche von Jan: Schiffe deutlich größer, wenig Hindernisse, freie Mitte, und eine Küste, die mit Buchten und auslaufenden Wellen natürlich zum Strand kommt (kein Bogen).
// Ideen (nichts kopiert, alles selbst gerechnet): Wasser, das in Lappen zwischen die Wracks läuft, wie auf der „Ship Graveyard“-Karte von 2-Minute Tabletop, mehrere Schaumlinien hintereinander
// und eine schräge Küste wie auf der „Shipwreck Battlemap“ von Gurkenlabs (itch.io). Stil wie Inselroute und Waldlichtung. Effekte, Netz, Segel und Krake: arena-wrack.js. Regeln: arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, oval, glow, mist, spr, put, al } = K;
  const D = root.ArenaHD2, { TG, field, ramp, hexes, cells, vignette, arena, poly, lf, inP } = D, { line, ring } = K.DORF, W = K.WFX, { brocken, neu } = K.BAU, { Bau: Bau0, palme, palmSch } = K.INSEL, WR = K.WRACK;
  const { WALD, karte, rausch, raster, fest, ersetze, stufe, sk, riss, zylinder, reif, bueschel, geheim } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'wreck', C = ARENAS[ID], V0 = C.view, SM = 'rgba(38,22,30,', HOR = 13;
  const KT = cos(0.76), ST = sin(0.76); // gleiche Kamera wie auf der Inselroute

  // ======== Farben ========
  const SEE = ['#0c4468', '#16709a', '#2aa0b4', '#6ed0c6', '#d0f4e4'], SAND = ['#805a3c', '#ba9060', '#e4be86', '#f8deaa', '#fff4d2'], NASS = ['#5e4636', '#86684c', '#b48f68', '#d4b48a', '#f0dcb8'], SCHAUM = ['#8ab4b8', '#bcd8d6', '#e2f0ec', '#f8fcfa', '#ffffff'], GRAS = ['#24481f', '#41702a', '#699a34', '#a0c04a', '#dce88a'];
  const DECK = ['#2e1a14', '#5c3624', '#8e5a38', '#ba8052', '#e6b884'], RUMPF = ['#22140f', '#4a2c1e', '#7a4c30', '#aa7448', '#dcae7a'], TUERK = ['#0a2e34', '#175a62', '#2f8a8c', '#6cbcb0', '#c4ecdc'], GOLD = ['#5c3a0c', '#a06c1c', '#dca83a', '#ffe07a', '#fff8d0'], INNEN = ['#0c0708', '#170e0e', '#241614', '#33201a', '#443024'], TANG = ['#0c2a22', '#1c4c3a', '#3a7a54', '#74a874', '#bcd8a4'], TUCH = ['#6e5a50', '#a48e7c', '#d6c4aa', '#f4e8d0', '#fffdf4'], EISEN = ['#14181e', '#30363e', '#5a626a', '#929a9e', '#d8dcd8'], GLAS = ['#5a2c0c', '#b0641c', '#f0a83c', '#ffdc84', '#fffbe0'], MUSCHEL = ['#5e5a52', '#928c80', '#c2bcac', '#e8e4d4', '#ffffff'], ROT = ['#4a120e', '#882a20', '#c04a34', '#e47c58', '#ffc4a4'];
  const FELS = [{ P: ['#2e3238', '#565c60', '#86897f', '#bab8a6', '#f0ead2'], rau: 0.42, moos: 0.98, mo: TANG }];
  const M = [{ P: DECK, rau: 0.22 }, { P: RUMPF, rau: 0.26 }, { P: TUERK, rau: 0.3 }, { P: GOLD, rau: 0.12 }, { P: INNEN }, { P: TANG, rau: 0.3 }, { P: TUCH, rau: 0.1 }, { P: EISEN, rau: 0.2 }, { P: GLAS, glut: true }, { P: MUSCHEL }, { P: ROT, rau: 0.2 }];
  TG[ID] = ['#3c5a26', '#6a8434', '#a0ac4c', '#ccc870', '#f2eaaa'];

  // ======== 3D-Maler mit Balken in jeder Richtung ========
  class Bau extends Bau0 {
    // Vielflächner mit engem Rahmen [x0, y0, x1, y1] im Bild: für lange Planken viel schneller als ein Kreis
    eng(x, y, z, E, R, f, v) { const alt = this.box; this.box = (sx, sy) => { const k = this.k, u = (sx + this.ox) * k, w = (sy + this.oy) * k; return [u, w, Math.max(0, fl(u - R[0] * k)), Math.min(this.W - 1, Math.ceil(u + R[0] * k)), Math.max(0, fl(w - R[1] * k)), Math.min(this.H - 1, Math.ceil(w + R[1] * k))]; }; super.klotz(x, y, z, E, 0, f, v); this.box = alt; }
    // Balken von a nach b, Dicke h in Richtung n, Breite w quer dazu (halbe Maße)
    balken(a, b, n, h, w, f, v = 0) {
      let [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let q = n[0] * dx + n[1] * dy + n[2] * dz, nx = n[0] - q * dx, ny = n[1] - q * dy, nz = n[2] - q * dz; const m = hyp(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; const sx = dy * nz - dz * ny, sy = dz * nx - dx * nz, sz = dx * ny - dy * nx, L = l / 2;
      const P = (x, y, z) => { const [u, w] = this.pkt(x, y, z); return [abs(u), abs(w)]; }, p = P(dx * L, dy * L, dz * L), r = P(nx * h, ny * h, nz * h), s = P(sx * w, sy * w, sz * w);
      this.eng((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, [[dx, dy, dz, L], [-dx, -dy, -dz, L], [nx, ny, nz, h], [-nx, -ny, -nz, h], [sx, sy, sz, w], [-sx, -sy, -sz, w]], [p[0] + r[0] + s[0] + 0.3, p[1] + r[1] + s[1] + 0.3], f, v);
    }
  }

  // ======== das Schiff ========
  // Maße: Deckkante, Fuß und Tiefe passen genau auf die Regeln (levels in arenas.js: Deck 64 tief, Bordwand 24 hoch). lx läuft vom Bruch (0) zum Ende, s spiegelt
  const HH = 24 / KT, TT = 64 / ST, L0 = 152, MZ = -TT / 2;
  const ENDE = { heck: [[152, 0], [168, -1.5], [182, -8], [192, -20], [196, -34], [196, MZ]], bug: [[152, 0], [164, -4], [176, -12], [187, -23], [196, -36], [201, MZ]] };
  function schiff(k, art) {
    const s = art === 'bug' ? -1 : 1, bug = s < 0, b = new Bau(300, 190, bug ? 226 : 74, 150, k), seed = bug ? 40 : 7, X = x => s * x, E = ENDE[art], HO = bug ? HH + 9 : HH + 17, r = (i, j = 0) => h1(i + seed, j + 3);
    const bal = (a, c, n, h, w, f, v) => b.balken([X(a[0]), a[1], a[2]], [X(c[0]), c[1], c[2]], [X(n[0]), n[1], n[2]], h, w, f, v), ket = (P, f, v = 0, d = 0.3) => b.kette(P.map(([x, y, z, q]) => [X(x), y, z, q]), f, v, d), kug = (x, y, z, q, f, v) => b.kugel(X(x), y, z, q, f, v);
    // Umriss vorn: q = Höhe 0–1, unten schmaler; hinten gespiegelt
    const umriss = (q, x0 = 0) => [[x0, 0], ...E.map(([x, z]) => [L0 + (x - L0) * (0.76 + 0.24 * q) - (x > L0 ? (1 - q) * 3 : 0), z - (x > L0 ? (1 - q) * 3 : 0)])];
    const teile = (P, l, fn, j) => { let rest = l * (0.3 + r(j, 1) * 0.7), a = P[0], n = 0; for (let i = 1; i < P.length; i++) { let [x, z] = a; const [u, w] = P[i]; let d = hyp(u - x, w - z); while (d > 0.5) { const g = Math.min(d, rest), e = [x + (u - x) * g / d, z + (w - z) * g / d]; fn([x, z], e, n); [x, z] = e; d -= g; rest -= g; if (rest < 0.5) { rest = l * (0.7 + r(j * 7 + n, 2) * 0.6); n++; } } a = P[i]; } };
    // Bordwand: Plankengänge, türkis bemaltes Band zwischen zwei Goldleisten, unten Tang und Seepocken
    const loch = bug ? [70, 0.4, 11, 0.3] : [18, 0.62, 8, 0.2], REI = 9, gang = (y0, y1, x0, n, farbe) => { for (let j = 0; j < n; j++) { const q = (j + 0.5) / n, y = y0 + (y1 - y0) * q, hw = (y1 - y0) / n / 2; teile(umriss(Math.min(1, y / HH), x0 + (y1 <= HH + 0.1 ? r(j, 9) * 9 : 0)), 25, (a, c, i) => { const mx = (a[0] + c[0]) / 2; if (y1 <= HH + 0.1 && (((mx - loch[0]) / loch[2]) ** 2 + ((q - loch[1]) / loch[3]) ** 2 < 1)) return; const nx = -(c[1] - a[1]), nz = c[0] - a[0]; bal([a[0], y, a[1]], [c[0], y, c[1]], [nx, 0.12, nz], 1.1 + (r(j * 11 + i, 4) - 0.5) * 0.5, hw - 0.12, farbe(j, q, i, mx), (r(j * 13 + i, 5) - 0.5) * 0.16); }, j + (y0 | 0)); } };
    { const P = umriss(0.6, 3); for (let i = 0; i < P.length - 1; i++) bal([P[i][0], HH / 2, P[i][1] - 2.4], [P[i + 1][0], HH / 2, P[i + 1][1] - 2.4], [0, 0, 1], 0.6, HH / 2, 4); }
    gang(0, HH, 0, REI, (j, q, i, x) => q > 0.5 && q < 0.86 && !(r(j * 5 + i, 8) < 0.12) ? 2 : j < 2 && rausch(x / 14 + seed, j) > 0.52 ? 5 : 1);
    for (const [q, w] of [[0.5, 0.8], [0.87, 0.8]]) ket(umriss(q, 4).map(([x, z]) => [x, HH * q, z + 1.1, w]), 3, 0, 0.35); ket(umriss(0.2, 3).map(([x, z]) => [x, HH * 0.24, z + 1, 1.2]), 1, -0.04, 0.3);
    for (let i = 0; i < 60; i++) { const x = 4 + r(i, 11) * 146; kug(x, r(i, 12) ** 2 * HH * 0.34, 1.3, 0.5 + r(i, 13) * 0.6, 9, -0.1); }
    for (let i = 0; i < 13; i++) { const x = 8 + r(i, 14) * 140, y = HH * (0.2 + r(i, 15) * 0.22), l = 4 + r(i, 16) * 7; for (const u of [-1.4, 0, 1.3]) ket([[x + u, y, 1.4, 0.7], [x + u * 1.6, y - l * 0.6, 2, 0.6], [x + u * 1.2 + 0.6, Math.max(0, y - l), 2.2, 0.25]], 5, u * 0.05, 0.4); }
    // Loch mit gesplittertem Rand
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = loch[0] + cos(a) * loch[2], y = HH * (loch[1] + sin(a) * loch[3]); bal([x, y, 1], [x - cos(a) * 4.6, y - sin(a) * 3.4, 0.4], [0, 0, 1], 0.6, 0.9, 1, 0.1); }
    // Stückpforten mit Klappe, zwei mit rostigem Rohr
    for (const [i, x] of (bug ? [30, 100, 118, 138] : [58, 74, 144]).entries()) { const y = HH * 0.68; bal([x - 5, y, 0.8], [x + 5, y, 0.8], [0, 0, 1], 0.9, 4.4, 3, -0.1); bal([x - 4, y, 1.1], [x + 4, y, 1.1], [0, 0, 1], 0.9, 3.4, 4); bal([x - 4.6, y + 5.6, 3.4], [x + 4.6, y + 5.6, 3.4], [0, 1, 0.6], 0.5, 3, 10); if (i % 2 === 0) { ket([[x, y - 0.4, 0, 2.3], [x, y - 1, 7, 2]], 7, 0, 0.2); ket([[x, y - 1, 6.4, 2.6], [x, y - 1.1, 7.4, 2.6]], 7, 0.06, 0.2); kug(x, y - 1.1, 9.1, 1.5, 4, 0); } }
    // Kajütentür (Heck): dunkler Eingang, die Tür selbst ist ein Objekt
    if (!bug) { bal([28.4, 11.4, 1.2], [43.6, 11.4, 1.2], [0, 0, 1], 1, 11.6, 3, -0.06); bal([30, 11, 1.8], [42, 11, 1.8], [0, 0, 1], 1, 10.6, 4); }

    // Deck: Planken längs, am Bruch gesplittert
    const n = 15, dz = TT / n; for (let j = 0; j < n; j++) { const z = -(j + 0.5) * dz; let x = r(j, 20) * 11 - 3, i = 0; while (x < L0 - 0.5) { const e = Math.min(L0, x + 24 + r(j * 9 + i, 21) * 26); bal([x + 0.2, HH - 0.7, z], [e, HH - 0.7, z], [0, 1, 0], 0.7, dz / 2 - 0.22, 0, (r(j * 17 + i, 22) - 0.5) * 0.13 + (rausch(x / 20 + seed, j / 4) - 0.5) * 0.1); for (const u of [x + 1.6, e - 1.4]) for (const w of [-1.5, 1.5]) kug(u, HH - 0.25, z + w, 0.4, 4, 0.1); x = e; i++; } }
    bal([5, HH - 2.4, MZ], [L0, HH - 2.4, MZ], [0, 1, 0], 0.8, TT / 2 - 1, 4); for (let i = 0; i < 3; i++) bal([-1 + i * 3, HH - 3, -TT + 3], [-1 + i * 3, HH - 3, -2], [0, 1, 0], 1.4, 1.2, 1);
    // Ladeluke mit Gitter
    { const x = 74, z = MZ - 8, y = HH + 0.4; bal([x - 12, y, z], [x + 12, y, z], [0, 1, 0], 1, 11, 1, 0.1); bal([x - 10, y + 0.6, z], [x + 10, y + 0.6, z], [0, 1, 0], 0.8, 9, 4); for (let i = -3; i < 4; i++) bal([x + i * 2.9, y + 1.2, z - 9.4], [x + i * 2.9, y + 1.2, z + 9.4], [0, 1, 0], 0.4, 0.6, 1, 0.12); for (let i = -2; i < 3; i++) bal([x - 10, y + 1.4, z + i * 3.4], [x + 10, y + 1.4, z + i * 3.4], [0, 1, 0], 0.4, 0.6, 1, 0.16); }

    // Aufbau: höheres Deck am Heck, Vorschiff am Bug
    const xe = z => { const w = MZ - abs(z - MZ) * -1, zz = -(TT / 2 - abs(z - MZ)); for (let i = 1; i < E.length; i++) if (zz >= E[i][1]) { const [a, c] = E[i - 1], [d, e] = E[i]; return a + (d - a) * (c - zz) / (c - e || 1); } return E[E.length - 1][0]; };
    { const y0 = HH, m = bug ? 2 : 4, P = umriss(1, L0 - 3); for (let j = 0; j < m; j++) { const y = y0 + (HO - y0) * (j + 0.5) / m, hw = (HO - y0) / m / 2; teile(P, 18, (a, c, i) => bal([a[0], y, a[1]], [c[0], y, c[1]], [-(c[1] - a[1]), 0, c[0] - a[0]], 1.2, hw - 0.1, bug ? 1 : j === m - 1 ? 1 : 2, (r(j * 13 + i, 25) - 0.5) * 0.14 + 0.02), j + 30); }
      ket(P.map(([x, z]) => [x, HO - 0.4, z + 0.8, 1]), 3, 0, 0.3); bal([L0 - 3, (HH + HO) / 2, -TT], [L0 - 3, (HH + HO) / 2, 0], [-1, 0, 0], 1, (HO - HH) / 2, 1);
      for (let j = 0; j < n; j++) { const z = -(j + 0.5) * dz, e = Math.min(xe(z + dz / 2), xe(z - dz / 2)) - 0.4; let x = L0 - 4, i = 0; while (x < e - 0.5) { const q = Math.min(e, x + 17 + r(j * 5 + i, 26) * 16); bal([x + 0.2, HO, z], [q, HO, z], [0, 1, 0], 0.7, dz / 2 - 0.22, 0, (r(j * 19 + i, 27) - 0.5) * 0.13 + 0.03); x = q; i++; } }
      // Fenster mit Licht am Heck
      if (!bug) for (const [x, z, a] of [[160, 0.2, 0.08], [172, -2.4, 0.34], [184, -9.6, 0.72]]) { const t = [cos(a), 0, -sin(a)], q = [sin(a), 0, cos(a)], y = HH + 7.4, w = (d, u, v, e, h, f, vv) => bal([x - t[0] * d + q[0] * e, y + u, z - t[2] * d + q[2] * e], [x + t[0] * d + q[0] * e, y + u, z + t[2] * d + q[2] * e], q, 0.8, h, f, vv); w(4.2, 0, 0, 1, 5.4, 3, 0); w(3, 0, 0, 1.5, 4.2, 8, 0.1); w(3, 0, 0, 2, 0.4, 3, 0); bal([x + q[0] * 2, y - 4, z + q[2] * 2], [x + q[0] * 2, y + 4, z + q[2] * 2], q, 0.8, 0.4, 3); }
    }
    // Reling: gelaender(Punkte [x, z], Höhe des Bodens, Lücken)
    const reling = (P, y, h, lu = [], j0 = 0) => { let d = 0; for (let i = 1; i < P.length; i++) { const [a, c] = P[i - 1], [e, g] = P[i], l = hyp(e - a, g - c), m = Math.max(1, Math.round(l / 8.6)); for (let j = 0; j < m; j++) { const u = a + (e - a) * j / m, w = c + (g - c) * j / m, u2 = a + (e - a) * (j + 1) / m, w2 = c + (g - c) * (j + 1) / m, q = d++, zu = x => lu.some(([p, o]) => x > p - 0.1 && x < o + 0.1); if (!zu(u)) { bal([u, y, w], [u, y + h, w], [1, 0, 0], 1, 1, 1, 0.1); kug(u, y + h + 0.6, w, 1.3, 0, 0); } if (zu(u) || zu(u2) || zu((u + u2) / 2) || r(q + j0, 30) < 0.12) continue; const kn = r(q + j0, 31) < 0.12 ? 3 : 0; bal([u, y + h - 0.4, w], [u2, y + h - 0.4 - kn, w2], [0, 1, 0], 0.7, 1.2, 0, 0.06); bal([u, y + h * 0.48, w], [u2, y + h * 0.48, w2], [0, 1, 0], 0.5, 0.6, 0, -0.04); } } const [a, c] = P[P.length - 1]; bal([a, y, c], [a, y + h, c], [1, 0, 0], 1, 1, 1, 0.1); };
    const lv = bug ? [] : [[85, 131]], lh = bug ? [[85, 131]] : [];
    reling([[8, -TT + 0.8], [L0 - 4, -TT + 0.8]], HH, 8.4, lh, 3); reling([[8, -0.8], [L0 - 4, -0.8]], HH, 6.6, lv, 23);
    const oben = [...E.slice(0, -1), ...E.slice(0, -1).reverse().map(([x, z]) => [x, -TT - z])].map(([x, z]) => [x - (x > L0 ? 1.4 : 0), z + (z > MZ ? -0.8 : 0.8)]); reling(oben, HO, 7.6, [], 50); reling([[L0 - 3, -TT + 1], [L0 - 3, MZ - 12]], HO, 7.6, [], 70); reling([[L0 - 3, MZ + 12], [L0 - 3, -1]], HO, 7.6, [], 77);
    for (let i = 0; i < 3; i++) bal([L0 - 5 - i * 3.4, HH + (HO - HH) * (0.8 - i * 0.3), MZ - 10], [L0 - 5 - i * 3.4, HH + (HO - HH) * (0.8 - i * 0.3), MZ + 10], [0, 1, 0], 0.8, 1.8, 0, 0.05); // Stufen zum Aufbau

    if (bug) {
      // Bugspriet mit Tau, Galionsfigur, Anker
      ket([[178, HO, MZ, 3], [196, HO + 11, MZ, 2.5], [211, HO + 22, MZ, 1.6]], 1, 0.08, 0.2); for (const x of [187, 199]) ket([[x, HO + (x - 178) * 0.64, MZ, 3], [x + 1.4, HO + 0.9 + (x - 178) * 0.64, MZ, 3]], 3, -0.1, 0.2); ket([[210, HO + 21, MZ, 0.5], [205, HO - 3, MZ + 6, 0.5], [197, HH, -34, 0.5]], 6, -0.2, 0.4);
      ket([[198, HH * 0.55, MZ + 9, 2.4], [205, HH * 0.8, MZ + 7, 2.6], [209, HH * 1.08, MZ + 4, 2.4]], 3, 0, 0.2); for (let i = 0; i <= 26; i++) { const a = i * 0.32, q = 5.4 * (1 - i / 32); kug(205 + cos(a) * q, HH * 1.16 + sin(a) * q, MZ + 6, 1.7 * (1 - i / 60), 3, 0.04); }
      { const x = 158, z = 3; ket([[x, HH * 0.98, z, 0.9], [x, HH * 0.28, z + 1, 1]], 7, 0.05, 0.2); ket([[x - 6.4, HH * 0.46, z + 1, 0.7], [x - 3.6, HH * 0.3, z + 1, 1.1], [x, HH * 0.24, z + 1, 1.2], [x + 3.6, HH * 0.3, z + 1, 1.1], [x + 6.4, HH * 0.46, z + 1, 0.7]], 7, 0.05, 0.2); bal([x - 4, HH * 0.86, z + 0.6], [x + 4, HH * 0.86, z + 0.6], [0, 0, 1], 0.8, 0.9, 1); }
    } else {
      // Steuerrad auf dem Heckaufbau, Hecklaterne
const x = 172, R = 8.6, y = HO + 12.4, z = MZ + 1, co = cos(0.42), si = sin(0.42), P = (a, q, v = 0) => [x + cos(a) * q, y + sin(a) * q * co + v * si, z - sin(a) * q * si + v * co]; // leicht nach hinten geneigt, so ist es von oben rund
      bal([x - 5, HO + 0.8, z - 3], [x + 5, HO + 0.8, z - 3], [0, 1, 0], 0.8, 4, 1, 0.1); bal([x, HO, z - 4], [x, y + 1, z - 3], [0, 0, 1], 1.8, 2.6, 1, 0.05); // Sockel und Säule
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; ket([[...P(a, 1.5), 0.62], [...P(a, R), 0.62]], 0, 0.16, 0.2); ket([[...P(a, R + 1), 0.6], [...P(a, R + 2.4), 0.95], [...P(a, R + 3.8), 0.6]], 0, 0.1, 0.2); }
      for (const [q, w, f, v] of [[R, 1.15, 0, 0.12], [R - 0.1, 0.45, 3, 0.05]]) for (let i = 0; i < 180; i++) kug(...P(i / 180 * TAU, q, f === 3 ? 0.95 : 0), w, f, v); kug(...P(0, 0, 0.4), 2.1, 0, 0.1); kug(...P(0, 0, 1.8), 1.25, 3, 0.1);
      ket([[192, HO, MZ + 12, 0.9], [193, HO + 15, MZ + 12, 0.8]], 7, 0, 0.3); zylinder(b, X(193), HO + 15, HO + 16.4, MZ + 12, 3.4, 3.4, 3, 0, 8); zylinder(b, X(193), HO + 16.4, HO + 23, MZ + 12, 2.6, 3, 8, 0.05, 8); zylinder(b, X(193), HO + 23, HO + 26.6, MZ + 12, 3.8, 0.6, 3, 0, 8); kug(193, HO + 27.4, MZ + 12, 0.9, 3, 0.1);
    }

    // Rampe am Bruch: ein Stück Deck ist abgesackt. Unten im Bild gleiche Höhe wie oben, deshalb nach hinten versetzt
    { const yS = q => (q - (bug ? 460 : 188)), y0 = bug ? 380 : 108, m = 8; for (let j = 0; j < m; j++) { const y = y0 + (j + 0.5) * 48 / m, zo = (yS(y) + 24) / ST, zu = yS(y) / ST, l = r(j, 40) * 5; bal([4, HH - 0.6, zo], [-24 - l, 0.6 - l * 0.4, zu - l * 0.4], [-0.6, 1, 0], 0.9, 48 / m / ST / 2 - 0.3, 0, (r(j, 41) - 0.5) * 0.16 + 0.02); } for (const q of [0.3, 0.72]) { const P = [y0 + 2, y0 + 46].map(y => [4 - 28 * q, HH * (1 - q) + 1, (yS(y) + 24 * (1 - q)) / ST]); bal(P[0], P[1], [-0.6, 1, 0], 0.7, 1.4, 1, 0.1); } }
    // Treppen: am Heck nach vorn, am Bug nach hinten. Einzelne Stufen, Wangen an den Seiten und ein Geländer, das mit nach unten läuft
    { const z0 = bug ? -TT : 0.6, z1 = bug ? (340 - 460) / ST : 26, n = bug ? 9 : 7, dz = (z1 - z0) / n, q0 = z => HH * (1 - (z - z0) / (z1 - z0)), x0 = 88, x1 = 128;
      for (let i = 0; i < n; i++) { const h = HH * (1 - (i + 0.5) / n) + 0.6, z = z0 + dz * (i + 0.5); bal([x0 + 1, h, z], [x1 - 1, h, z], [0, 1, 0], 0.8, abs(dz) / 2 + (bug ? -0.9 : 0.5), 0, 0.12 + (r(i, 46) - 0.5) * 0.08); if (!bug) bal([x0 + 1, h - HH / n / 2 - 0.4, z + dz / 2 - 0.5], [x1 - 1, h - HH / n / 2 - 0.4, z + dz / 2 - 0.5], [0, 0, 1], 0.4, HH / n / 2, 1, -0.12); }
      for (const x of [x0, x1]) { bal([x, HH - 0.6, z0], [x, 0.4, z1], [0, 1, 0], bug ? 1.6 : 2.2, 1.1, 1, 0.1); const m = bug ? 4 : 3, T = []; for (let i = 0; i < m; i++) { const z = z0 + (z1 - z0) * (0.02 + 0.94 * i / (m - 1)), y = q0(z); bal([x, y - 1, z], [x, y + 9, z], [1, 0, 0], 1, 1, 1, 0.12); kug(x, y + 9.8, z, 1.4, 0, 0.05); T.push([x, y + 8, z, 0.8]); } ket(T, 0, 0.14, 0.2); } }
    // Spanten ragen am Bruch heraus
    for (const [x, z, h, d] of [[-3, 0, HH * 0.95, 1], [-9, 0, HH * 0.6, 1], [-4, -TT + 1, HH * 1.2, -1], [-11, -TT + 1, HH * 0.85, -1]]) { const P = []; for (let i = 0; i <= 10; i++) { const q = i / 10; P.push([x + q * q * 2 - 1, h * q, z + d * (sin(q * PI * 0.8) * 5 - 1), 2.5 - q * 1.1]); } ket(P, 1, 0.06, 0.2); }
    return b.bild(M, seed);
  }
  // Fuß der Bordwand am Bruch im Bild, dazu der Umriss auf dem Bildschirm (darüber läuft kein Wasser)
  const HECK = [84, 188], BUG = [140, 460];
  const HECKU = [[58, 104], [84, 92], [234, 92], [238, 74], [262, 70], [280, 84], [284, 118], [280, 150], [262, 176], [236, 190], [84, 190], [76, 160], [58, 158]], BUGU = [[166, 378], [140, 364], [54, 364], [54, 338], [10, 338], [10, 364], [-14, 362], [-36, 366], [-50, 374], [-84, 362], [-84, 374], [-64, 392], [-68, 408], [-52, 430], [-36, 448], [-12, 461], [140, 461], [150, 432], [166, 430]];

  // ======== Küste: eine Landspitze hinten, dann Buchten und Sandzungen, der Bug liegt im Wasser. Land rechts ========
  const KUESTE = [[214, 13], [190, 20], [163, 26], [146, 37], [150, 50], [132, 60], [104, 63], [82, 74], [70, 88], [44, 94], [20, 90], [2, 100], [-8, 118], [-4, 136], [-20, 154], [-44, 170], [-55, 188], [-50, 208], [-30, 224], [-12, 240], [-6, 262], [-14, 282], [-34, 296], [-52, 312], [-54, 330], [-36, 346], [-12, 354], [6, 372], [20, 400], [26, 440], [16, 466], [-6, 476], [-14, 500]];
  // glatte Kurve durch die Punkte mit Bogenlänge
  const KU = (() => { const L = [], n = KUESTE.length; let u = 0; for (let i = 0; i < n - 1; i++) { const a = KUESTE[Math.max(0, i - 1)], b = KUESTE[i], c = KUESTE[i + 1], d = KUESTE[Math.min(n - 1, i + 2)]; for (let j = 0; j < 4; j++) { const t = j / 4, p = [0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); if (L.length) u += hyp(p[0] - L[L.length - 1][0], p[1] - L[L.length - 1][1]); L.push([...p, u]); } } return L; })();
  const LAND = [...KU.map(p => [p[0], p[1]]), [400, 500], [400, 13]];
  // Abstand zum Ufer (Land positiv) und Stelle entlang des Ufers
  const ufer = (x, y, vor) => { let d = 1e9, u = 0; for (let i = 1; i < KU.length; i++) { const [a, b, s] = KU[i - 1], [e, f] = KU[i], vx = e - a, vy = f - b, l = vx * vx + vy * vy, t = cl(((x - a) * vx + (y - b) * vy) / l), p = a + vx * t - x, o = b + vy * t - y, q = p * p + o * o; if (q < d) { d = q; u = s + t * Math.sqrt(l); } } d = Math.sqrt(d); return [(vor && d > 4 ? vor > 0 : inP(LAND, x, y)) ? d : -d, u]; }; // vor: Abstand des Nachbarpunkts, weit weg vom Ufer liegt der Punkt auf derselben Seite
  // einmal gerechnetes Netz über das ganze Bild, dazwischen gemittelt: [Saum, Stelle entlang des Ufers]
  let NETZ = null; const NG = 2, NW = Math.ceil(V0.w / NG) + 2, NH = Math.ceil(V0.h / NG) + 2, netz = () => { if (NETZ) return NETZ; const s = new Float32Array(NW * NH), u = new Float32Array(NW * NH); for (let j = 0; j < NH; j++) for (let i = 0, vor = 0; i < NW; i++) { const x = V0.x + i * NG, y = Math.max(HOR, V0.y + j * NG), q = ufer(x, y, vor); vor = q[0]; s[j * NW + i] = saumAus(x, y, q); u[j * NW + i] = q[1]; } return NETZ = [s, u]; };
  const lies = (F, x, y) => { const a = cl((x - V0.x) / NG, 0, NW - 1.001), b = cl((y - V0.y) / NG, 0, NH - 1.001), i = fl(a), j = fl(b), f = a - i, g = b - j, o = j * NW + i; return (F[o] * (1 - f) + F[o + 1] * f) * (1 - g) + (F[o + NW] * (1 - f) + F[o + NW + 1] * f) * g; };
  // Wellen laufen in runden Lappen auf: landwärts rund, seewärts spitz
  const lappen = (u, w, seed) => abs(sin(u / w * PI + rausch(u / 40 + seed, seed) * 5)) ** 0.8 - 0.55;
  const nah = y => cl((y - HOR) / 70, 0.1, 1); // hinten kleiner
  const saumAus = (x, y, [d, u]) => { const p = nah(y); return d + (lappen(u, 34, 3) * 7 + (rausch(x / 9, y / 8) - 0.5) * 3) * p; };
  const saum = (x, y) => lies(netz()[0], x, y);
  // Linie mit festem Abstand s zum Saum, für die bewegten Wellen
  const LINIEN = {}; const linie = s => LINIEN[s] || (LINIEN[s] = KU.filter(p => p[1] > 15).map(([x, y], i, L) => { const a = L[Math.max(0, i - 2)], b = L[Math.min(L.length - 1, i + 2)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; let lo = -46, hi = 40; for (let j = 0; j < 9; j++) { const m = (lo + hi) / 2; if (saum(x + nx * m, y + ny * m) < s * nah(y)) lo = m; else hi = m; } return [x + nx * lo, y + ny * lo]; }));
  const zug = (c, P) => { P.forEach(([x, y], i) => { if (!i) return c.moveTo(x, y); const [a, b] = P[i - 1]; c.quadraticCurveTo(a, b, (x + a) / 2, (y + b) / 2); }); };

  // ======== Landschaft ========
  const RASEN = [[268, 20, 70, 22], [276, 60, 60, 34], [300, 120, 30, 60], [298, 210, 36, 26], [306, 262, 34, 34], [296, 340, 32, 30], [300, 430, 48, 44], [250, 476, 40, 18], [186, 486, 40, 14], [104, 488, 40, 12]];
  const PALMEN = [[236, 19, 0, 0.36], [256, 17, 1, 0.42], [281, 18, 0, 0.46], [282, 246, 1, 1.02], [284, 344, 1, 1.12], [262, 462, 1, 1.16], [204, 474, 0, 0.98], [208, 54, 0, 0.62], [232, 60, 1, 0.7], [276, 66, 1, 0.8]];
  const PLANKEN = [[92, 226, 26, 0.5, 1], [136, 262, 22, 0.75, 1], [118, 300, 17, -0.2, 0], [70, 268, 14, 0.3, 0], [176, 236, 15, -0.35, 0], [60, 318, 13, 0.7, 0], [186, 352, 16, 0.2, 1]];
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.7 : 0.5, B = { x: V.x, y: HOR, w: V.w, h: V.y + V.h - HOR }, q8 = cells(23), q5 = cells(41);
    const S = saum, U = netz()[1], UU = (x, y) => lies(U, x, y), ras = raster(V, (x, y) => { let m = -9; for (const [a, b, rx, ry] of RASEN) m = Math.max(m, (1 - hyp((x - a) / rx, (y - b) / ry)) * Math.min(rx, ry)); return m; }, 2);
    // Schleifspur zwischen den Hälften
    const spur = (x, y) => { const t = cl((y - 190) / 180), m = 104 + 30 * sin((t - 0.5) * PI) + (rausch(y / 22, 3) - 0.5) * 12; return cl(1 - abs(x - m) / 15) * cl((y - 186) / 16) * cl((374 - y) / 16); };
    karte(c, B, res, (x, y, o) => {
      const g = rausch(x / 30, y / 24), k = rausch(x / 8, y / 6.4), f = rausch(x / 1.8, y / 1.5), s = S(x, y), p = nah(y), u = UU(x, y);
      if (s < 0) { // Meer: erst klares Wasser über Sand, dann Türkis, dann tief
        const t = -s / (0.35 + 0.65 * p), flach = cl(1 - t / 15), tief = cl((t - 8) / 60), Y = 26 * Math.log(1 + (y - HOR) / 9), w = rausch(x / 14, Y / 6 + 20), w2 = rausch(x / 3.8 + 50, Y / 2.4), [d] = q8(x / 15 + (k - 0.5) * 0.8, y / 10 + (k - 0.5) * 0.8);
        o.m = 0; o.m2 = 5; o.f = flach * flach * 0.62; o.h = (w - 0.5) * 1.6 * p + (w2 - 0.5) * 0.34 * p; o.z = 0; o.v = 0.3 - tief * 0.52 - cl((44 - y) / 60) * 0.12 + (g - 0.5) * 0.1 + flach * 0.05 + cl(1 - d / 0.1) * 0.13 * (1 - tief) * p;
        // Schaum: Wasserlinie, dahinter zwei brechende Wellen und Schaumnetze
        const [e] = q5(x / 5.4 + (k - 0.5) * 2, y / 4.2 + (k - 0.5) * 2), netz = cl((0.2 - e) / 0.12), a = lappen(u, 52, 9), wl = (m, br, sd) => { const z = t - m - a * 7 - (k - 0.5) * 6, an = cl((rausch(u / 24 + sd, sd) - 0.4) / 0.14); return an * (cl(1 - abs(z) / br) + cl(1 - z / 11) * cl(z / 1.5) * netz * 0.8); };
        const sch = Math.max(cl(1 - t / 2.2), cl(1 - t / 9) * netz * 0.85, wl(17, 1.5, 2) * p, wl(33, 1.2, 7) * 0.8 * p); if (sch > 0.03) { o.m2 = 4; o.f = Math.max(o.f, cl(sch * (0.75 + f * 0.5))); o.v += sch * 0.24; } return; }
      const rand = ras(x, y) + (k - 0.5) * 7 + (f - 0.5) * 0.8, wn = s / p;
      if (rand > 0) { const q = cl(rand / 1.6); o.m = 3; o.m2 = 2; o.f = cl((rausch(x / 13 + 60, y / 10) - 0.62) / 0.1) * 0.6; o.h = 5 + q * 1.5 + (g - 0.5) * 3 + (k - 0.5) * 0.4; o.v = (g - 0.5) * 0.24 + (k - 0.5) * 0.12 + (f - 0.5) * 0.06 - (1 - q) * 0.12; return; }
      // Strand: spiegelnd nasser Saum, dunkler feuchter Sand mit Rand der letzten Wellen, trockener Sand mit weichen Mulden
      const l2 = lappen(u, 46, 15), nass = cl((19 + l2 * 11 + (k - 0.5) * 4 - wn) / 5), nn = cl((8 + l2 * 5 - wn) / 4), sp = spur(x, y), wall = cl(1 - abs(wn - 21 - l2 * 11) / 2.2);
      o.m = 2; o.m2 = 5; o.f = Math.max(nass * 0.66 + nn * 0.34, sp * 0.3); o.h = cl(wn / 30) * 6 + (g - 0.5) * 5 + (k - 0.5) * 0.7 * (1 - nass) + (f - 0.5) * 0.1 + wall * 0.5 - sp * 1.5; o.v = (g - 0.5) * 0.16 + (k - 0.5) * 0.05 + (f - 0.5) * 0.035 + 0.03 + nn * 0.05; if (rand > -2) o.v -= 0.1 * (1 + rand / 2);
      const kante = Math.max(cl(1 - abs(wn - 6 - l2 * 6 - (k - 0.5) * 2) / 0.8) * cl((rausch(u / 13, 4) - 0.4) / 0.25) * 0.42, cl(1 - wn / 1.6)); if (kante > 0.03) { o.m2 = 4; o.f = Math.max(kante, 0); o.v += kante * 0.1; }
    }, [SEE, SEE, SAND, GRAS, SCHAUM, NASS], { amb: [1.06, 1.01, 0.95], key: 0.98, lang: 11, sch: 0.2 });

    // Himmel: schmaler, warmer Streifen über dem Horizont, die Sonne steht tief über dem Wasser
    const SX = 28; { const HI = hexes(['#7cb8d8', '#b8d8dc', '#f4e4c4', '#ffdca0', '#fff4d0']); field(c, V.x, V.y, V.w, HOR - V.y + 0.6, klein ? 1.6 : 0.6, (x, y) => { const h = cl((y - V.y) / (HOR - V.y)), l = Math.exp(-hyp(x - SX, (y - HOR) * 2) / 70), n = rausch(x / 26, y / 5) * 0.6 + rausch(x / 8, y / 2.6) * 0.4, z = ramp(HI, 0.12 + h * 0.36 + l * 0.5), w = cl((n - 0.55) / 0.1) * 0.75; return z.map((a, i) => a + ([255, 246, 232][i] - a) * w); }); glow(c, SX, HOR, 60, '#fff0c0', 0.7, 26); }
    mist(c, 60, HOR + 1, 200, 5, '#ffeccc', 0.55); for (let i = 0; i < (klein ? 24 : 110); i++) { const y = HOR + 1 + r() * r() * 58, w = 3 + (y - HOR) * 0.55; oval(c, SX + (r() - 0.5) * w * 2, y, 1 + r() * 3.4, 0.25 + r() * 0.3, 'rgba(255,240,200,' + (0.75 - (y - HOR) / 90).toFixed(2) + ')'); }

    const Z = [], SW = [], stell = (x, y, s, sch, bf, rot = 0) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s, rot)]); }, fs = c => { oval(c, 5, 2.4, 17, 7, SM + '0.22)'); oval(c, 3, 1.4, 14, 5.6, SM + '0.24)'); }, fels = i => () => WALD.fels(BS, i, 0, FELS, 'st');
    // Felsen der Landspitze und im Wasser
    for (const [x, y, s, i] of [[186, 27, 0.5, 0], [172, 34, 0.42, 1], [200, 36, 0.62, 2], [158, 47, 0.4, 0], [218, 34, 0.7, 1], [244, 40, 0.8, 0]]) stell(x, y, s, fs, fels(i));
    const imWasser = (x, y, w, h, bf, s, rot = 0) => { SW.push(() => { mist(c, x + 1, y + 1, w * 1.7, h * 2.4, '#0c5468', 0.4); for (const [k, a] of [[1.4, 0.35], [1.12, 0.85]]) { c.strokeStyle = 'rgba(246,253,250,' + a + ')'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30 * TAU, j = 1 + (h1(i % 30, x) - 0.5) * 0.2; c.lineTo(x + cos(t) * w * k * j, y + sin(t) * h * k * j); } c.stroke(); } }); Z.push([y, () => { put(c, bf(), x, y, s, s, rot); mist(c, x, y + h * 0.8, w, h * 0.6, '#7ccabc', 0.55); }]); };
    for (const [x, y, s, i] of [[-58, 146, 0.72, 0], [-46, 153, 0.36, 2], [112, 50, 0.3, 1]]) imWasser(x, y, 14 * s, 6 * s, fels(i), s);
    imWasser(-24, 84, 5, 2.2, () => fest('stma', BS, wrackmast), 0.9);

    // Boden: kleine Muscheln, Kiesel, Tang am Spülsaum
    if (!klein) for (let i = 0; i < 170; i++) { const x = V.x + r() * V.w, y = 70 + r() * 410, s = S(x, y); if (s < 16 || ras(x, y) > -3 || r() < 0.35) continue; const z = 0.35 + r() * 0.6; oval(c, x + 0.4, y + 0.4, z * 1.2, z * 0.8, SM + '0.3)'); oval(c, x, y, z, z * 0.7, ['#fff4e0', '#b89a74', '#e0b8a0', '#96806a'][i % 4]); }
    { const L = linie(20); for (let i = 3; i < L.length; i += 4) { const [x, y] = L[i], a = r() * TAU; if (y < 84 || r() < 0.3) continue; for (let j = 0; j < 7; j++) { const w = a + (r() - 0.5) * 2.4, l = 3 + r() * 4; line(c, ['#2c5a40', '#467a50', '#6c8a4c'][j % 3], 0.8, x + (r() - 0.5) * 5, y + (r() - 0.5) * 3, x + cos(w) * l, y + sin(w) * l * 0.6); } } }
    const muschel = (x, y, s, k, w) => { c.save(); c.translate(x, y); c.rotate(w); c.scale(s, s); oval(c, 0.6, 0.7, 2.6, 1.9, SM + '0.35)'); c.fillStyle = k; c.beginPath(); c.moveTo(0, 1.8); for (let i = 0; i <= 6; i++) { const a = PI + i / 6 * PI; c.lineTo(cos(a) * 2.7, sin(a) * 2.4 + 0.4 - (i % 2) * 0.25); } c.closePath(); c.fill(); for (let i = 1; i < 6; i++) { const a = PI + i / 6 * PI; line(c, 'rgba(110,60,50,0.45)', 0.3, 0, 1.6, cos(a) * 2.4, sin(a) * 2.1 + 0.4); } c.restore(); };
    for (const [x, y, k, w] of [[26, 134, '#f6d0c0', 0.4], [206, 212, '#fbe6cc', -0.5], [30, 290, '#e8a898', 0.2], [168, 330, '#f6d0c0', -0.3], [202, 398, '#fbe6cc', 0.7]]) muschel(x, y, 1, k, w);
    // Trümmer liegen flach und halb versandet da, man läuft darüber
    for (const [x, y, l, w, f] of PLANKEN) { mist(c, x + 2, y + 2.4, l * 0.62, 5, '#3a2420', 0.34); put(c, fest('stpl' + x, BS, k => { const b = new Bau(44, 36, 22, 18, k), n = f ? 2 : 1; for (let j = 0; j < n; j++) b.balken([-cos(w) * l / 2 + j * 1.6, 0.8, -sin(w) * l / 2 / ST + j * 4.6], [cos(w) * l / 2 - j * 3, 0.6, sin(w) * l / 2 / ST + j * 4.6], [0, 1, 0], 0.8, f ? 2.3 : 1.7, f, h1(x, j) * 0.1); return b.bild(M, x); }), x, y); mist(c, x + cos(w) * l * 0.36, y + sin(w) * l * 0.36 + 1, 5, 2.6, '#e8c48e', 0.85); }

    // Grün am Rand
    const HALM = ['#2a5226', '#4c7e32', '#90b04c', '#ccd07c']; for (let i = 0; i < (klein ? 60 : 330); i++) { const x = V.x + r() * V.w, y = 40 + r() * 440, g = ras(x, y); if (S(x, y) > 14 && g > -2.4 && (g < 3 || r() < 0.3)) bueschel(c, x, y, 3 + r() * 4, r, HALM); }
    for (const [x, y, s, n] of [[274, 190, 0.5, 0], [282, 276, 0.52, 1], [276, 402, 0.5, 0], [232, 474, 0.5, 1], [156, 476, 0.42, 0], [252, 58, 0.4, 1], [222, 17, 0.3, 0], [246, 18, 0.34, 1], [268, 17, 0.36, 0], [288, 20, 0.36, 1], [212, 18, 0.22, 1]]) stell(x, y, s, c => oval(c, 4, 1.6, 12, 5, SM + '0.35)'), () => fest('ibp' + n, BS, k => WALD.blattpflanze(k, n)));
    for (const [x, y, v, s] of PALMEN) stell(x, y, s, c => palmSch(c, v), () => fest('ipa' + v + '0', BS, k => palme(k, v, 0)));

    // Die beiden Schiffshälften: weicher Schatten, Schiff, angewehter Sand am Fuß
    const schatten = (P, dx, dy) => { for (let i = 0; i < 14; i++) { const q = i / 13; c.save(); c.translate(dx * q, dy * q); c.fillStyle = SM + (0.055 + 0.02 * (1 - q)) + ')'; c.beginPath(); P.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.restore(); } };
    const boden = (x, y, w, h, a = 0.9) => mist(c, x, y, w, h, '#e9c78f', a);
    SW.push(() => { schatten([[84, 124], [238, 124], [276, 134], [278, 160], [262, 178], [236, 189], [84, 189]], 17, 10); schatten([[-60, 420], [-30, 396], [140, 396], [140, 461], [-14, 461], [-40, 448]], 17, 9); schatten([[60, 128], [84, 128], [84, 176], [60, 158]], 5, 5); schatten([[172, 180], [212, 180], [212, 206], [172, 206]], 8, 4); schatten([[12, 342], [52, 342], [52, 376], [12, 376]], 9, 4); });
    Z.push([189, () => { put(c, fest('sthe', BS, k => schiff(k, 'heck')), ...HECK); for (let i = 0; i < 22; i++) { const x = 90 + i * 8.4 + r() * 5; if (x > 172 && x < 212) continue; boden(x, 189.5 - cl((x - 236) / 40) * 16 + r() * 2, 7 + r() * 8, 2.4 + r() * 2.4, 0.8); } boden(192, 208, 26, 3, 0.7); boden(58, 134, 7, 26, 0.7); }]);
    Z.push([461, () => { put(c, fest('stbu', BS, k => schiff(k, 'bug')), ...BUG); for (let i = 0; i < 15; i++) boden(40 + i * 7.6 + r() * 5, 461 + r() * 2, 7 + r() * 8, 2.4 + r() * 2.4, 0.8); boden(166, 406, 7, 26, 0.7); boden(32, 339, 26, 3, 0.6);
      // Gischt, wo der Bug im Wasser liegt
      const G = [[-60, 412], [-52, 428], [-40, 444], [-24, 455], [-8, 461], [8, 463], [22, 463]]; for (let i = 0; i < (klein ? 40 : 170); i++) { const q = r() * (G.length - 1.01), j = fl(q), f = q - j, x = G[j][0] + (G[j + 1][0] - G[j][0]) * f, y = G[j][1] + (G[j + 1][1] - G[j][1]) * f, e = r() ** 2 * 11; oval(c, x - e * 0.8 + (r() - 0.5) * 3, y + e * 0.5 + 1, 0.8 + r() * 2.6, 0.5 + r() * 1.3, 'rgba(250,255,252,' + (0.9 - e * 0.06).toFixed(2) + ')'); } }]);
    if (klein) for (const o of C.obst) if (BILD[o.kind]) Z.push([o.y + 500, () => put(c, BILD[o.kind](BS, o, 0), o.x, o.kind === 'cabin' ? 188 : o.y)]); // Vorschaubild: Objekte nach den Schiffen, sonst verdeckt das Deck die Masten
    for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    glow(c, 206 + 71, 96, 16, '#ffc860', 0.4); glow(c, V.x + 40, V.y + 40, 240, '#ffdca0', 0.2, 230); vignette(c, V, '#4a2a3c', 0.16);
  });

  // ======== Modelle der Objekte ========
  const holzkiste = (k, o, st) => { const b = new Bau(36, 36, 18, 25, k, [0.2, -0.16, 0.05][o.v || 0]), P = 7.6, h = 6.8; b.kiste(0, h, 0, P - 0.7, h - 0.5, P - 0.7, st ? 4 : 1, -0.05);
    for (let i = 0; i < 4; i++) if (!(st && i === 2)) { b.kiste(0, 1.9 + i * 3.4, P - 0.6, P - 0.4, 1.55, 0.6, 0, (h1(i, o.v) - 0.5) * 0.14); b.kiste(P - 0.6, 1.9 + i * 3.4, 0, 0.6, 1.55, P - 0.4, 0, (h1(i, 5) - 0.5) * 0.14); } for (let i = 0; i < 5; i++) if (!(st && i === 1)) b.kiste(-P + 1.6 + i * 3, h * 2 - 0.4, 0, 1.36, 0.6, P, 0, (h1(i, 8) - 0.5) * 0.14 + 0.03);
    const f = o.boom ? 10 : o.v === 1 ? 2 : 1; for (const x of [-1, 1]) for (const z of [-1, 1]) b.kiste(x * (P - 0.6), h, z * (P - 0.6), 1.3, h + 0.5, 1.3, f, 0.08); for (const y of [0.9, h * 2 - 0.7]) { b.kiste(0, y, P, P + 0.4, 1.1, 0.6, f, 0.1); b.kiste(P, y, 0, 0.6, 1.1, P + 0.4, f, 0.1); } for (const z of [-1, 1]) b.kiste(0, h * 2 + 0.3, z * (P - 0.9), P + 0.4, 0.6, 1.2, f, 0.08);
    if (o.boom) b.kiste(0, h, P + 0.3, 4.2, 3.9, 0.5, 10, 0.1); return b.bild(M, 3 + (o.v || 0)); };
  // Mast mit Rah und zerrissenem Segel
  const mastbild = (k, o, st) => { const b = new Bau(84, 96, 42, 84, k), f = o.v ? -1 : 1, hoch = 92; if (st < 2) { zylinder(b, 0, 0, 2.6, 0, 6.4, 5.4, 1, 0, 14); reif(b, 2.8, 4.4, 0.8, 6); } b.kette([[0, st < 2 ? 0 : -4, 0, 3.1], [0.4, hoch * 0.5, 0, 2.6], [0, hoch, 0, 1.6]], 1, 0.1, 0.16); for (const y of [16, 38]) for (let i = 0; i < 3; i++) reif(b, y + i * 1.4, 2.9, 0.7, 6, -0.1);
    const ry = 78; b.kette([[-27 * f, ry - 2, 2.6, 1.3], [0, ry, 3, 1.9], [26 * f, ry + 2, 2.6, 1.2]], 1, 0.14, 0.16);
    // Tuch: gewölbt, unten ausgefranst
    for (let i = 0; i <= 92; i++) { const u = i / 92 * 2 - 1, x = u * 24.6 * f, l = (24 + 13 * abs(sin(u * 3.1 + 1)) + (rausch(u * 9 + 4, o.v || 0) - 0.5) * 15) * (abs(u + 0.36) < 0.05 ? 0.3 : 1) * (st === 1 && u > 0.1 ? 0.55 : 1), n = Math.ceil(l / 0.55); for (let j = 0; j < n; j++) { const y = j * 0.55, w = sin(j / n * PI * 0.8) * 5 * (1 - u * u * 0.5) + sin(u * 9) * 0.8; b.kugel(x, ry + u * 2 - 1.4 - y, 3.4 + w, 1, y > 7 && y < 12.6 ? (o.v ? 10 : 2) : 6, sin(u * 13) * 0.07 + (y > 7 && y < 12.6 ? 0.12 : 0.02)); } } for (let i = -4; i < 5; i++) reif2(b, i * 6 * f, ry + i * 0.5, 3, 2.3, 0.45, 6);
    zylinder(b, 0, hoch - 10, hoch - 3, 0, 4, 5.6, 0, 0, 12); reif(b, hoch - 2.8, 5.6, 0.8, 1, 0.1); zylinder(b, 0, hoch - 3.4, hoch - 3, 0, 4.8, 4.8, 4, 0, 12); for (const s of [-1, 1]) b.kette([[s * 1.6, hoch - 9, 0, 0.32], [s * 15, 1, -1, 0.32]], 6, -0.3, 0.6); return b.bild(M, 5); };
  const reif2 = (b, x, y, z, R, r, f) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.kugel(x, y + cos(a) * R, z + sin(a) * R, r, f, 0); } };
  // Mastspitze eines gesunkenen Schiffs im flachen Wasser
  const wrackmast = k => { const b = new Bau(70, 74, 34, 60, k); b.kette([[-4, -3, 0, 2.7], [6, 30, 0, 2.2], [15, 58, 0, 1.3]], 1, 0.06, 0.16); b.kette([[-9, 44, 2, 1], [11, 42, 2, 1.5], [29, 36, 2, 0.9]], 1, 0.1, 0.16); for (let i = 0; i <= 70; i++) { const u = i / 70, x = -6 + u * 32, l = (9 + 13 * abs(sin(u * 5 + 0.6)) + (rausch(u * 11, 2) - 0.5) * 11) * (abs(u - 0.55) < 0.05 ? 0.2 : 1), n = Math.max(0, Math.ceil(l / 0.55)); for (let j = 0; j < n; j++) b.kugel(x, 43.4 - u * 7 - j * 0.55, 2.6 + sin(j / n * PI) * 2.6 + sin(u * 12) * 0.7, 1, 6, sin(u * 16) * 0.07); } return b.bild(M, 8); };
  // Ruderboot
  const boot = (k, o, st) => { const b = new Bau(64, 40, 32, 24, k, 0.36), n = 16, R = q => { const w = sin(PI * Math.min(1, q * 0.86 + 0.14)) ** 0.6; return [-20 + q * 40, w * 8.4, 4 + (q - 0.5) ** 2 * 12]; }; for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= n; i++) { if (st && s > 0 && j > 1 && i > 5 && i < 9) { if (P.length > 1) b.kette(P.splice(0), j === 4 ? 0 : j > 1 ? 10 : 1, 0, 0.3); continue; } const [x, w, y] = R(i / n); P.push([x, y * (0.24 + j * 0.2) + j * 0.4, s * w * (0.5 + j * 0.13), 1.2]); } if (P.length > 1) b.kette(P, j === 4 ? 0 : j > 1 ? 10 : 1, (j % 2) * 0.06 - 0.02, 0.3); } for (let i = 1; i < n; i++) { const [x, w] = R(i / n); b.kette([[x, 0.6, -w * 0.6, 0.9], [x, 0.6, w * 0.6, 0.9]], 1, i % 2 ? 0 : -0.06, 0.3); } for (const q of [0.3, 0.55, 0.78]) { const [x, w] = R(q); b.kiste(x, 4, 0, 1.8, 0.5, w * 0.9, 0, 0.1); } b.kette([[-14, 7, 10, 0.6], [14, 5.6, -8, 0.6]], 0, 0.14, 0.3); b.balken([12, 5.8, -7], [18, 5.2, -11], [0, 1, 0], 0.4, 1.7, 0, 0.14); return b.bild(M, 9); };
  // Kajütentür in der Bordwand: Bohlen, Eisenbänder, goldenes Schloss
  const tuer = (k, o, st) => { const b = new Bau(28, 34, 14, 26, k); for (let i = 0; i < 5; i++) if (!(st && i === 3)) b.kiste(-4.8 + i * 2.4, 11 - (st && i === 1 ? 2 : 0), 3, 1.1, 10.4, 0.8, 10, (h1(i, 4) - 0.5) * 0.12 + 0.02); for (const y of [5, 17]) { b.kiste(0, y, 3.8, 6.2, 1.1, 0.6, 7, 0.1); for (const x of [-5, 0, 5]) b.kugel(x, y, 4.4, 0.7, 7, 0.2); } b.kiste(3.4, 11, 4, 1.8, 2, 0.8, 3, 0.05); b.kugel(3.4, 11.2, 5, 0.6, 4); return b.bild(M, 11); };
  const MODELL = { cargo: holzkiste, mast: mastbild, boat: boot, cabin: tuer }, HOEHE = { cargo: 17, mast: 62, boat: 14, cabin: 20 };
  const bild = (k, art, o, st) => fest('st' + art + (o.v || 0) + (o.boom && art === 'cargo' ? 'b' : '') + st, k, k => MODELL[art](k, o, st)), BILD = {}; for (const a in MODELL) BILD[a] = (k, o, st) => bild(k, a, o, st);
  BILD.rock = (k, o, st) => WALD.fels(k, abs(Math.round(o.x)) % 3, st, FELS, 'st');
  const flamme = (c, x, y, s) => { for (const [k, f] of [[1, '#ffc040'], [0.55, '#fff4c0']]) { c.fillStyle = f; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 3.4 * s * k, y - 1 * s, x - 2 * s * k, y - 3.4 * s * k); c.quadraticCurveTo(x - 1 * s * k, y - 3.6 * s * k, x + 0.2 * s, y - 6.6 * s * k); c.quadraticCurveTo(x + 3.4 * s * k, y - 3 * s * k, x, y); c.fill(); } };
  const L = {
    cargo(g, c, o, x, y, t) { put(c, bild(sk(g), 'cargo', o, stufe(o)), x, y); if (o.boom) { flamme(c, x + [1.4, -1, 0.4][o.v || 0], y - 0.6, 0.95); glow(c, x, y - 6, 14, '#ff6a3a', 0.2 + 0.12 * sin(t * 4 + x)); } return HOEHE.cargo; },
    mast(g, c, o, x, y, t) { const f = o.hitT === null; put(c, bild(sk(g), 'mast', o, f ? 2 : stufe(o)), x, y, 1, 1, f ? 0 : sin(t * 1.1 + x) * 0.01 * (g.windy ? 3 : 1)); return HOEHE.mast; },
    boat(g, c, o, x, y) { put(c, bild(sk(g), 'boat', o, stufe(o)), x, y); return HOEHE.boat; },
    cabin(g, c, o, x, y, t) { put(c, bild(sk(g), 'cabin', o, stufe(o)), x, HECK[1]); geheim(c, x + 3, HECK[1] - 5, t); return HOEHE.cabin; },
    rock(g, c, o, x, y) { const st = stufe(o); put(c, BILD.rock(sk(g), o, st), x, y, 0.84, 0.8); if (st) riss(c, x, y, 9, 0.8); return 16; }
  };
  ersetze(ID, L);
  K.WARM[ID] = S => { const F = [], da = new Set(); for (const o of C.obst) for (const boom of o.kind === 'cargo' ? [0, 1] : [0]) { const q = o.kind + (o.v || 0) + boom; if (!MODELL[o.kind] || da.has(q)) continue; da.add(q); F.push(() => bild(S, o.kind, { ...o, boom }, 0)); } return F; }; // im Voraus rechnen, damit der Kampf ohne Ruckler beginnt
  K.LI[ID] = [[277, 97, 18, '#ffb84a', 0.4, 1], [28, 14, 60, '#ffe0a0', 0.16]];

  // ======== bewegter Teil, ohne Tiere ========
  const objS = q => spr('stos' + q, 110, 50, 34, 18, c => { if (q === 'mast') { oval(c, 1, 0.6, 8, 3.4, SM + '0.4)'); c.lineCap = 'round'; line(c, SM + '0.26)', 4, 0, 0, 48, 18); mist(c, 40, 15, 22, 8, '#26161e', 0.4); } else { const w = { cargo: 11, boat: 21, rock: 14 }[q]; oval(c, w * 0.42, 2, w * 1.14, w * 0.44, SM + '0.2)'); oval(c, w * 0.2, 1, w, w * 0.4, SM + '0.3)'); } });
  // Wasser läuft nicht über die Schiffe
  const ohneSchiff = (c, V, fn) => { c.save(); c.beginPath(); c.rect(V.x, HOR, V.w, V.h); for (const P of [HECKU, BUGU]) { P.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); } c.clip('evenodd'); fn(); c.restore(); };
  const MEER = []; for (let i = 0; i < 400 && MEER.length < 60; i++) { const x = V0.x + h1(i, 12) * V0.w, y = HOR + 8 + h1(i, 13) * 440; if (ufer(x, y)[0] < -14) MEER.push([x, y]); }
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const S = g.sim, E = S.env, li = g.lite, w = E && E.surf;
    ohneSchiff(c, V, () => {
      // Dünung und Glitzern
      for (let i = 0; i < (li ? 7 : 18); i++) { const w = up(t) * 0.22 + h1(i, 1), p = fr(w), [x, y] = MEER[fl(h1(i + 9, fl(w)) * MEER.length)], l = (2 + h1(i, 9) * 4) * (0.4 + y / 300), X = x + p * 5; c.strokeStyle = 'rgba(240,252,248,' + (0.5 * sin(p * PI)).toFixed(2) + ')'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(X - l, y); c.quadraticCurveTo(X - l * 0.5, y - 1.2, X, y); c.quadraticCurveTo(X + l * 0.5, y + 1, X + l, y); c.stroke(); }
      for (let i = 0; i < (li ? 4 : 10); i++) { const w = up(t) * 0.7 + i / 10, p = fr(w), y = HOR + 3 + h1(i, fl(w)) * 44; glow(c, 28 + (h1(i, fl(w) + 3) - 0.5) * (y - HOR + 8), y, 2.6, '#fff2cc', 0.9 * sin(p * PI)); }
      // Zwei Wellen laufen nacheinander als dünner Wasserfilm den Sand hinauf und ziehen sich zurück
      if (!w) for (let k = 0; k < 2; k++) { const p = fr(up(t) * 0.13 + k / 2), vor = p < 0.5 ? sin(p * PI) : 0.5 + 0.5 * cos((p - 0.5) * TAU), a = Math.min(1, p * 5, (1 - p) * 3.4), n = Math.round((-13 + vor * 24) * 2) / 2, F = linie(n), R = linie(Math.max(-22, Math.min(-8, n - 9))); al(c, a, () => {
        c.beginPath(); zug(c, F); for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fillStyle = 'rgba(176,230,216,0.34)'; c.fill();
        c.lineJoin = 'round'; for (const [s, f, b] of [[0, 'rgba(255,255,255,0.92)', 1.5], [-3, 'rgba(255,255,255,0.4)', 0.8]]) { c.beginPath(); zug(c, s ? linie(n + s) : F); if (s) { c.setLineDash([22, 9, 8, 13]); c.lineDashOffset = k * 31; } c.strokeStyle = f; c.lineWidth = b; c.stroke(); c.setLineDash([]); } }); }
    });
    // zerrissene Flagge am Heck
    { const x = 263, y = 54; line(c, '#3a2418', 2, x, 95, x, y - 2); line(c, '#b08050', 0.9, x - 0.3, 95, x - 0.3, y - 2); const h = u => sin(t * 4 - u * 0.4) * u * 0.1; c.beginPath(); c.moveTo(x, y - 1); for (let u = 0; u <= 16; u += 4) c.lineTo(x - u, y - 1 + h(u)); for (const [u, v] of [[13, 3], [17, 6], [12, 7], [14, 11], [8, 9], [5, 12], [0, 11]]) c.lineTo(x - u, y + v + h(u)); c.closePath(); c.fillStyle = lin(c, x - 17, 0, x, 0, [0, '#8c2c24'], [0.5, '#d05440'], [1, '#a83a2e']); c.fill(); }
    for (const o of S.rocks) if (o.hp > 0 && ['cargo', 'mast', 'boat', 'rock'].includes(o.kind)) put(c, objS(o.kind), o.x, o.y);
    if (E) WR.boden(g, c, t, V, { ohneSchiff, LAND });
    // Ringe um alle, die im flachen Wasser stehen
    for (const f of S.alive()) if (!w && nass(f.x, f.y)) for (let i = 0; i < 2; i++) { const p = fr(up(t) * 0.8 + i / 2 + f.x * 0.01); ring(c, f.x, f.y + 2, 10 + p * 9, 4.6 + p * 4, 'rgba(246,254,250,' + (0.7 * (1 - p)).toFixed(2) + ')', 0.9); }
  };
  let NA = null; const nass = (x, y) => { if (!NA) { NA = new Uint8Array(45 * 60); for (let j = 0; j < 60; j++) for (let i = 0; i < 45; i++) { const u = V0.x + i * 8 + 4, v = V0.y + j * 8 + 4; NA[j * 45 + i] = saum(u, v) < -1 && !inP(BUGU, u, v) ? 1 : 0; } } return NA[fl((y - V0.y) / 8) * 45 + fl((x - V0.x) / 8)] && !AR.cellAt(C, x, y).z; };
  K.OBER[ID] = (g, c, t, V) => WR.oben(g, c, t, V, [HECKU, BUGU]);
  K.LICHT[ID] = (g, c, t, V) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (g.lite ? 2 : 3); i++) mist(c, V.x - 70 + (up(t) * (5 + i * 1.4) + i * 130) % (V.w + 140), 120 + i * 110, 74, 14, '#a88058', 0.1); c.globalCompositeOperation = 'source-over'; };
})(typeof self !== 'undefined' ? self : this);
