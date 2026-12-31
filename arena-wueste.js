// Wüste am Wunderturm (Hoenn): Sandkessel zwischen roten Felsterrassen, in der Mitte ein halb verwehter Steinkreis mit einer eingemeißelten Fossilspirale, dahinter die Dünen mit dem flimmernden Wunderturm.
// Gemalt mit dem 3D-Maler aus arena-hoenn.js (steil von oben, echte Schlagschatten). Regeln in arenas.js (Klasse Wueste). Keine Tiere.
// Ideen, nichts kopiert: Wüste an Route 111, Wunderturm und Wüstenruine mit Brailleschrift aus den Spielen, geschichteter Sandstein aus dem Südwesten der USA.
(function (root) {
  const AR = root.Arenas, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, ease, lin, rad, oval, glow, mist, spr, put, al, bolt, OBJ2 } = K, D = root.ArenaHD2, { TG, vignette, arena, poly } = D, { line, ring } = K.DORF, W = K.WFX;
  const { szene, ding, ST, CT, glatt, weich, fest, neu, schatten, norm, vorn } = K.WELT, { ersetze, stufe, sk, geheim, riss } = K.BIOM, sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'wueste', C = AR.ARENAS[ID], MX = 108, MY = 216, MZ = MY / ST;
  const SAND = ['#56241e', '#9c5230', '#d08a48', '#efbf78', '#ffe9b4'], ROT = ['#3a1018', '#7c2a20', '#b84c2c', '#e27e46', '#ffc488'], TERR = ['#4a1a1a', '#8c3c26', '#c0683a', '#de9656', '#f8cc8c'], HELL = ['#6c3a2a', '#ac7048', '#dca872', '#f6d6a4', '#fff6dc'], KNOCHEN = ['#7a5a48', '#b89c7c', '#e6d4b0', '#fbf2d8', '#ffffff'], KAK = ['#123a2c', '#23694a', '#46a060', '#8cd07c', '#dcf8b4'], ROSA = ['#8a1c50', '#d8407c', '#ff80a8', '#ffc0d0', '#ffffff'], TON = ['#54221a', '#a04c2c', '#dc8048', '#f8b880', '#ffecd0'], TUERKIS = ['#0c4a54', '#1c8890', '#48c4b8', '#a4f0dc', '#f0fff8'], DUNKEL = ['#1a0c12', '#2c1418', '#46201e', '#6c3428', '#9c5438'];
  TG[ID] = KAK; const L = [-0.66, 0.7, 0.16];
  const schicht = (x, y, z) => { const w = y + glatt(x / 26, z / 26) * 2.6, b = fr(w / 14), f = sin(w * 2.3) * 0.022 + sin(w * 5.1 + 1) * 0.014; return [f + glatt(x / 5, y / 2 + z / 5) * 0.03 + (b < 0.1 ? -0.09 : 0), b > 0.66 && b < 0.82 ? 1 : 0]; };
  const FELS = { P: ROT, Q: [HELL], f: schicht }, SAM = { P: SAND, f: (x, y, z) => glatt(x / 6, z / 6) * 0.03 - 0.07 };
  // ======== Gelände ========
  const Q = (x, z) => hyp((x - MX) / 118, (z - MZ) / (116 / ST)), WI = (x, z) => Math.atan2((z - MZ) * ST, x - MX);
  const rippel = (x, z) => sin((z * 0.62 + x * 0.2 + glatt(x / 46, z / 40) * 15) * 1.05);
  const hang = (x, z) => { // Höhe des Bodens: innen eben, außen Felsterrassen, hinten in der Mitte offen zu den Dünen
    const a = WI(x, z), q = Q(x, z) + glatt(x / 34, z / 34) * 0.075 + glatt(x / 12, z / 12) * 0.018, auf = Math.exp(-(((x - MX) / 58) ** 4)) * (z < MZ ? 1 : 0), vorn = 0.26 + 0.74 * weich(0.66 - sin(a) * 0.62);
    let h = weich((q - 0.97) / 0.1) * 3; for (const [r, d] of [[1.08, 30], [1.29, 26], [1.5, 20]]) h += weich((q + 0.012 * sin(a * 46 + r * 20 + 3 * glatt(a * 6, r * 4)) - r) / 0.055) * d * (0.82 + 0.3 * glatt(a * 1.7 + r * 9, 3)) * (1 + 0.1 * glatt(x / 16, z / 16));
    h *= vorn * (1 - auf * 0.96); if (auf > 0.02) h += auf * (weich((q - 1.02) / 0.5) * 7 + sin(z * 0.075 + x * 0.018) * 2.4 * weich((q - 1.05) / 0.3)); return h; };
  const MIX = 16, misch = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join(''); // Farben zwischen Sandboden und Terrasse, damit nirgends eine harte Kante liegt
  const boden = (x, y, z, na, nb) => {
    const steil = 1 - nb; if (steil > 0.16) { const s = schicht(x, y, z); return [s[0] + 0.05 - s[1] * 0.17, 1 + s[1]]; }
    const q = Q(x, z), n = glatt(x / 30, z / 30), weh = glatt(x / 24 + 7, z / 19) + glatt(x / 9, z / 8) * 0.4, r = hyp(x - MX, z - MZ), ri = rippel(x, z); let v = -0.03 + n * 0.07, p = 0; const ho = weich((y + n * 3 - 4.5) / 8); if (ho > 0.99) return [-0.05 + n * 0.1 + glatt(x / 13 + 4, z / 11) * 0.07 + glatt(x / 4, z / 4) * 0.03 + ri * 0.012, 4];
    const kreis = weich((weh + 0.42) / 0.16); // 0 = Sand liegt darüber
    if (r < 62 && kreis > 0.02) { // Steinkreis mit Fossilspirale
      const a = Math.atan2(z - MZ, x - MX), R = [0, 47, 61]; let s = 0; if (r > 47.5) { const m = 18, w = fr(a / TAU * m + 0.3), j = Math.min(w, 1 - w) / m * TAU * r, e = Math.min(r - 47.5, 61.5 - r); s = (Math.min(j, e) < 0.8 ? -0.16 : Math.min(j, e) < 1.5 ? 0.05 : 0) + (h1(fl(a / TAU * m + 0.3), 5) - 0.5) * 0.08; if (e > 5.4 && abs(j - 7) < 1.3) s -= 0.1; }
      else { const u = Math.log(Math.max(r, 2) / 3) / 0.185, w = fr((u - a) / TAU), k = (u - a) / TAU; if (r > 45.6) s = -0.14; else if (r < 45) { const kam = abs(sin(a * 0 + u * 0 + (a + fl(k) * TAU) * 5.5 + w * 0.9)); s = w < 0.1 || w > 0.94 ? -0.17 : (sin(w * PI) - 0.55) * 0.09 + (kam < 0.28 ? -0.075 : 0.02); } }
      const st = 0.02 + s + glatt(x / 4, z / 4) * 0.035; if (kreis > 0.5) { p = 3; v = v * (1 - kreis) + st * kreis; } else v += st * kreis * 0.7; if (kreis > 0.4 && kreis < 0.6) v -= 0.05;
    }
    if (p === 0) v += ri * 0.045 * cl(0.35 + n * 1.4 + (q - 0.6) * 1.2, 0.12, 1) + glatt(x / 2.2, z / 2.2) * 0.018 + steil * 0.1; if (p === 0 && ho > 0.02) return [v * (1 - ho) + (-0.05 + n * 0.1 + glatt(x / 13 + 4, z / 11) * 0.07) * ho, 5 + Math.round(ho * (MIX - 1))]; return [v, p]; };
  const BODEN = { P: SAND, Q: [ROT, HELL, ['#583226', '#905c44', '#bc8a62', '#dab484', '#f6deb2'], TERR, ...Array.from({ length: MIX }, (_, i) => SAND.map((q, j) => misch(q, TERR[j], i / (MIX - 1))))], f: boden };

  // ======== Modelle ========
  const wulst = s => (a, y) => 1 + glatt(cos(a) * 1.6 + s * 5, sin(a) * 1.6 + y * 0.13) * 0.16 + glatt(cos(a) * 4 + s, sin(a) * 4 + y * 0.4) * 0.05;
  const felsM = (k, v, st) => ding(86, 64, 26, 44, k, [FELS, SAM], b => { const s = v * 3 + 1;
    if (v === 0) { b.drehk(0, 0, 0, st ? [[0, 11], [3, 9.4], [8, 7], [12, 6.4], [15, 7], [17, 3], [17.4, 0]] : [[0, 11.4], [3, 9.4], [8, 6.6], [14, 5.4], [18, 6], [20.5, 10.4], [24, 12], [28, 10.6], [31, 6], [32, 0]], 0, 0.02, { wob: wulst(s) }); if (st) b.fels(8, 0, 7, 4, 5, 0, 0.02, 3); }
    else { b.drehk(0, 0, 0, st ? [[0, 10.6], [4, 10], [8, 8], [10, 3], [10.4, 0]] : [[0, 11], [4, 10.8], [8, 9], [10, 7.6], [12, 9.4], [16, 9], [20, 6.6], [22.6, 4.6], [24.6, 5], [27, 3.6], [28.4, 0]], 0, 0.02, { wob: wulst(s) }); b.drehk(9, 0, 6, [[0, 5], [3, 4.6], [6, 2.8], [7, 0]], 0, 0.04, { wob: wulst(4), n: 20 }); }
    b.drehk(-7, -0.5, 8, [[0, 7], [1.4, 4], [2, 0]], 1, 0, { n: 20 }); b.drehk(5, -0.5, 9, [[0, 6], [1.2, 3.4], [1.7, 0]], 1, 0, { n: 20 }); }, { L });
  const rippe = n => (a, y) => 1 + 0.085 * cos(a * n), KM = { P: KAK, f: (x, y, z) => glatt(x / 3, y / 3) * 0.04 }, RM = { P: ROSA }, ST_ = { P: KNOCHEN };
  const stacheln = (b, x, y0, y1, z, r, n) => { for (let y = y0; y < y1; y += 2.6) for (let i = 0; i < n; i++) { const a = i / n * TAU; if (sin(a) < -0.3) continue; b.kugel(x + cos(a) * r * 1.08, y + (i % 2), z + sin(a) * r * 1.08, 0.3, 2, 0.3); } };
  const bluete = (b, x, y, z, s) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.ei(x + cos(a) * 1.4 * s, y + 0.3, z + sin(a) * 1.4 * s, 1.1 * s, 0.7 * s, 1.1 * s, 1, i % 2 * 0.08); } b.kugel(x, y + 0.7 * s, z, 0.8 * s, 3, 0.2); };
  const kaktusM = (k, v, st) => ding(72, 60, 22, 44, k, [KM, RM, ST_, SAM], b => {
    if (v === 0) { const h = st ? 15 : 27; b.drehk(0, 0, 0, [[0, 3.8], [4, 4.5], [h - 5, 4.4], [h - 1.4, 3], [h, 0]], 0, 0.02, { wob: rippe(9), n: 54 }); stacheln(b, 0, 4, h - 2, 0, 4.4, 9);
      if (!st) for (const [s, y0, y1, d] of [[-1, 9, 20, 9], [1, 13, 23, 8.4]]) { b.kette([[s * 3, y0, 0, 2.3], [s * (d - 1.6), y0 + 0.6, 0.6, 2.5], [s * d, y0 + 2.6, 0.8, 2.6], [s * d, y1 - 3, 0.8, 2.6], [s * d, y1, 0.8, 2.1]], 0, 0.03, 0.2); stacheln(b, s * d, y0 + 3, y1, 0.8, 2.7, 7); } bluete(b, 0, h, 0.4, 0.9); }
    else for (const [x, z, r] of st ? [[-2, 0, 6]] : [[-3, -1, 7.4], [7, 2, 5], [1, 7, 3.8]]) { b.drehk(x, 0, z, [[0, r * 0.8], [r * 0.5, r * 1.04], [r * 1.1, r * 0.9], [r * 1.5, r * 0.45], [r * 1.56, 0]], 0, 0.02, { wob: rippe(11), n: 66 }); for (let i = 0; i < 20; i++) { const a = i * 2.4, q = 0.3 + (i % 5) * 0.16; b.kugel(x + cos(a) * r * 1.05 * sin(q * 1.9), r * (0.55 + cos(q * 1.9) * 0.98), z + sin(a) * r * 1.05 * sin(q * 1.9), 0.28, 2, 0.3); } bluete(b, x, r * 1.58, z, r * 0.17); if (r > 5) bluete(b, x + r * 0.5, r * 1.36, z + r * 0.42, r * 0.13); }
    b.drehk(0, -0.8, 3, [[0, 9], [1.4, 5], [2, 0]], 3, 0.02, { n: 24 }); }, { L });
  // Ammonit, aufrecht im Sand
  const ammon = (b, x, y, z, R, m, dr = 0, n = 2.6, ti = 0.5) => { const N = 120; for (let i = 0; i <= N; i++) { const q = i / N, a = q * n * TAU + dr, r = R * 0.12 * Math.exp(q * 1.95), w = r * 0.42, u = cos(a) * r, h = sin(a) * r; b.kugel(x + u, y + h * cos(ti), z + h * -sin(ti), w, m, fr(q * 26) < 0.34 ? -0.09 : 0.05); } };
  const fossilM = (k, st) => ding(62, 48, 20, 30, k, [ST_, FELS, SAM, { P: TON }], b => { if (!st) ammon(b, 0, 9.4, 0, 11, 3, 2.2); else { ammon(b, 0, 6, 0, 8, 3, 1); b.kugel(8, 1, 6, 2, 3); } b.drehk(-2, -0.6, 3, [[0, 13], [2, 9], [3.6, 4], [4, 0]], 2, 0.02, { n: 28, wob: wulst(3) }); b.kette([[8, 2.4, 6, 1], [14, 1.6, 8, 0.9]], 0, 0.05); }, { L });
  const topfM = k => ding(42, 34, 13, 24, k, [{ P: TON, Q: [TUERKIS, HELL], f: (x, y, z) => { const a = Math.atan2(z, x); if (y > 6.4 && y < 9) return [0.04, abs(y - 7.7 - sin(a * 9) * 0.7) < 0.5 ? 2 : 1]; return [y > 9.4 && y < 10 ? 0.14 : 0, 0]; } }, { P: DUNKEL }], b => { b.drehk(0, 0, 0, [[0, 2.8], [2, 4.6], [6, 6], [9.4, 5], [11.6, 2.9], [13, 2.7], [14, 3.7]], 0, 0.02, { n: 30 }); b.kegel(0, 13.2, 0, 2.8, 2.9, 0.4, 1, -0.1); for (const s of [-1, 1]) b.kette([[s * 2.6, 13, 0, 0.6], [s * 5.4, 12.6, 0, 0.6], [s * 5.4, 9, 0, 0.6]], 0, 0.05); }, { L });
  // Ruinentor: Quader im Halbrund, darin eine Tür mit leuchtenden Punkten
  const PUNKTE = [[0, 0], [0, 1], [1, 1], [3, 0], [3, 2], [4, 1], [6, 0], [7, 0], [6, 2]];
  const torM = (k, st) => ding(104, 66, 32, 46, k, [{ P: HELL, f: (x, y, z) => glatt(x / 3, y / 3 + z / 3) * 0.06 }, FELS, { P: DUNKEL }, SAM], b => { let n = 0; for (let j = 0; j < 5; j++) { const w = 17 - j * 1.8, y = 3 + j * 6; for (const s of [-1, 1]) { b.kiste(s * (w - 3.6), y, 0, 4.6, 2.9, 7 - j * 0.5, 0, (h1(n++, 2) - 0.5) * 0.09, s * 0.04, 1); if (j === 4) b.kiste(s * 4.2, y, 0, 4.2, 2.9, 5.6, 0, 0.02, 0, 1); } } b.kiste(0, 25.4, 1.4, 11.6, 2.4, 6.4, 0, 0.06, 0, 1.2); b.kiste(0, 32.2, 0, 7, 1.6, 4.4, 0, 0.07, 0, 1); b.kiste(0, 12, 2.6, 9, 12, 1.4, 1, -0.02); b.kiste(0, 12, -2, 9.6, 12, 3, 2);
      b.drehk(-15, -0.5, 7, [[0, 11], [3, 7], [5, 3], [5.6, 0]], 3, 0.02, { wob: wulst(2) }); b.drehk(16, -0.5, 6, [[0, 10], [4, 6], [6.6, 2.6], [7, 0]], 3, 0.02, { wob: wulst(5) }); b.fels(22, 0, 11, 3.6, 4, 0, 0, 7); if (st) { b.fels(-6, 0, 12, 3, 3.4, 0, 0.04, 9); b.fels(3, 0, 13, 2.2, 2.4, 0, 0.04, 4); } }, { L });
  // Wunderturm: fünf runde Stockwerke mit Bogenfenstern
  const turmM = k => ding(170, 128, 40, 104, k, [{ P: HELL, f: (x, y, z) => sin(y * 1.9 + glatt(x / 9, z / 9) * 2) * 0.02 + glatt(x / 4, y / 4) * 0.04 }, { P: DUNKEL }, { P: ROT }, { P: ['#8a4a14', '#d08a24', '#ffc84a', '#ffe894', '#fffbe0'] }], b => { let y = 0; const T = [[25, 30], [21, 28], [17, 26], [13.4, 23], [9.6, 19]]; 
      for (const [i, [r, h]] of T.entries()) { b.kegel(0, y, 0, r, r * 0.93, h, 0, 0.01, true); b.kegel(0, y + h - 4, 0, r * 1.08, r * 1.12, 2.2, 2, 0.06); b.kegel(0, y + h - 1.8, 0, r * 1.1, r * 1.1, 2, 0, 0.06); const n = Math.round(r * 0.52) + 4; for (let j = 0; j < n; j++) { const a = j / n * TAU + i * 0.3, x = cos(a) * r * 0.965, z = sin(a) * r * 0.965; if (z < -2) continue; const w = PI / 2 - a; b.kiste(x, y + h * 0.42, z, 1.9, h * 0.2, 0.7, 1, 0, w); b.kugel(x, y + h * 0.62, z, 1.9, 1, 0); } for (let j = 0; j < 16; j++) { const a = j / 16 * TAU; b.kiste(cos(a) * r * 1.03, y + h + 0.6, sin(a) * r * 1.03, r * 0.11, 0.8, 1, 0, 0.05, PI / 2 - a); } y += h; } b.drehk(0, y, 0, [[0, 7.6], [4, 7.4], [8, 5], [11, 1.4], [15, 0.7], [16, 0]], 0, 0.02, { n: 28 }); b.drehk(0, y + 12, 0, [[0, 1.6], [2, 2], [4, 1.2], [8, 0.3], [9, 0]], 3, 0.1, { n: 16 }); }, { L, hoch: [-1, 150], schatten: [60, 20, 30, 0.36] });
  const blockM = (k, v) => ding(30, 28, 15, 17, k, [FELS, { P: HELL }], b => b.kiste(0, 0, 0, 7, 6, 6.4, v, 0.03, 0.5 + v, 2.4), { L, schatten: null });
  const DEKO = [[-20, 82, 1, 'kak'], [226, 96, 1.1, 'kak'], [30, 66, 0.8, 'kak'], [182, 60, 0.75, 'kug'], [-26, 172, 0.9, 'kug'], [242, 190, 0.9, 'kak'], [-24, 262, 0.95, 'kak'], [240, 300, 0.9, 'kug'], [216, 352, 1, 'kak'], [-8, 40, 1.1, 'hoo'], [208, 34, 1.2, 'hoo'], [240, 252, 0.8, 'hoo'], [244, 130, 0.9, 'br'], [-28, 130, 0.9, 'br'], [-26, 316, 0.9, 'br'], [176, 358, 0.9, 'br'], [52, 36, 0.7, 'br'], [168, 84, 0.5, 'br'], [54, 88, 0.55, 'br']];
  vorn(ID, c => { const F = { kak: [[0, 0, 0, 22, 9], [0, 9, 8.4, 9, 5], [8.4, 9, 8.4, 18, 5], [0, 11, -7.8, 12, 4.8], [-7.8, 12, -7.8, 20, 4.4]], kug: [[0, 3, 0, 5, 10.4], [6, 2, 6, 3, 6.8]], hoo: [[0, 3, 0, 20, 9], [0, 24, 0, 25, 16]], br: [[0, 2, 0, 5, 14]] }; for (const [x, y, s, f] of DEKO) { if (y < 90) continue; const h = hang(x, y / ST) - 0.6; for (const [a, b, u, v, w] of F[f]) { c.lineWidth = w * s * 0.96; c.beginPath(); c.moveTo(x + a * s, y - (h + b * s) * CT); c.lineTo(x + u * s, y - (h + v * s) * CT); c.stroke(); } } }); // Kakteen und Felsen am Rand bleiben über Bodeneffekten
  // ======== Hintergrund ========
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3; const q = szene(V, BS, { L, hoch: [-3, 96], amb: 0.31, sonne: 0.56, dunst: (x, y, z) => [cl((150 - z) / 190) * 0.3, 255, 214, 160] }, w => {
      w.land(V.x - 26, V.y / ST - 14, V.x + V.w + 26, (V.y + V.h) / ST + 34, klein ? 3 : 0.8, hang, 0);
      // Kakteen, Felsen und Knochen auf den Terrassen
      const set = (x, y, s, f) => { const z = y / ST, h = hang(x, z); w.ort(x, z, h - 0.6, x, s); f(w); w.ort(0, 0); };
      const kak = b => { b.drehk(0, 0, 0, [[0, 3.8], [4, 4.5], [18, 4.2], [22, 2.6], [23, 0]], 1, 0.02, { wob: rippe(9), n: 40 }); b.kette([[3, 8, 0, 2.2], [8, 9, 0, 2.4], [8.4, 15, 0, 2.3], [8.4, 18, 0, 1.8]], 1, 0.03, 0.25); b.kette([[-3, 11, 0, 2.2], [-7.4, 12, 0, 2.3], [-7.8, 18, 0, 2], [-7.8, 20, 0, 1.6]], 1, 0.03, 0.25); };
      const kug = b => { for (const [x, z, r] of [[0, 0, 5], [6, 3, 3.4]]) { b.drehk(x, 0, z, [[0, r * 0.8], [r * 0.5, r * 1.04], [r * 1.1, r * 0.9], [r * 1.5, r * 0.4], [r * 1.56, 0]], 1, 0.02, { wob: rippe(11), n: 44 }); b.kugel(x, r * 1.6, z, r * 0.3, 2, 0.1); } };
      const hoo = b => b.drehk(0, 0, 0, [[0, 9], [4, 7], [10, 5], [16, 4.4], [20, 5], [22, 8], [25, 9], [28, 7], [30, 0]], 4, 0.02, { wob: wulst(b.mx) });
      const br = b => b.drehk(0, 0, 0, [[0, 8], [3, 8.4], [6, 7], [8, 4], [9, 0]], 4, 0.02, { wob: wulst(b.mx) });
      for (const [x, y, s, f] of DEKO) set(x, y, s, { kak, kug, hoo, br }[f]);
      set(12, 352, 1, b => { ammon(b, 0, 10, 0, 25, 5, 2.4, 2.6, 0.95); b.drehk(-6, -1, 14, [[0, 26], [3, 17], [5, 7], [5.6, 0]], 6, 0, { wob: wulst(7) }); }); set(200, 340, 0.8, b => ammon(b, 0, 6, 0, 12, 5, 2)); set(20, 98, 0.7, b => ammon(b, 0, 6, 0, 12, 5, 1));
      if (!klein) for (let i = 0; i < 90; i++) { const a = r() * TAU, e = 0.92 + r() * 0.62, x = MX + cos(a) * 118 * e, z = MZ + sin(a) * 140 * e, s = 0.5 + r() * r() * 2.4; w.fels(x, hang(x, z) - s * 0.3, z, s * 1.3, s * 1.1, 4, (r() - 0.5) * 0.1, i, 7, 0.4); }
    }, [BODEN, KM, RM, ST_, FELS, { P: TON }, SAM]);
    c.drawImage(q.cv, V.x, V.y, V.w, V.h);
    if (klein) { put(c, fest('wst', BS, turmM), MX, 76); for (const o of [...C.obst].sort((a, b) => a.y - b.y)) { const m = bild(BS, o, 0); schatten(c, m, o.x, o.y); put(c, m, o.x, o.y); } for (const p of C.trichter) trichter(c, p, 0, 1); }
    vignette(c, V, '#5a1c14', 0.22);
  });

  // ======== Objekte ========
  const bild = (S, o, st) => ({ sfels: () => fest('wsf' + (o.v || 0) + st, S, k => felsM(k, o.v || 0, st)), kaktus: () => fest('wsk' + (o.v || 0) + st, S, k => kaktusM(k, o.v || 0, st)), fossil: () => fest('wsa' + st, S, k => fossilM(k, st)), pot: () => fest('wsp', S, topfM), ruinentor: () => fest('wsr' + st, S, k => torM(k, st)) })[o.kind]();
  for (const k of ['sfels', 'kaktus', 'fossil', 'ruinentor']) K.GANZ.add(k);
  const zit = (o, t) => o.hitT != null && t - o.hitT < 0.25 ? sin((t - o.hitT) * 70) * 0.9 * (1 - (t - o.hitT) / 0.25) : 0, HOCH = { sfels: 26, kaktus: 26, fossil: 16, ruinentor: 30 };
  for (const k of ['sfels', 'kaktus', 'fossil']) OBJ2[k] = (g, c, o, x, y, t) => { put(c, bild(sk(g), o, stufe(o)), x + zit(o, t), y); return HOCH[k]; };
  OBJ2.ruinentor = (g, c, o, x, y, t) => { x += zit(o, t); put(c, bild(sk(g), o, stufe(o)), x, y); const q = 0.65 + 0.35 * sin(t * 2); glow(c, x, y - 6, 13, '#ffb040', 0.35 * q); for (const [u, v] of PUNKTE) { const a = x - 5.6 + u * 1.6, b = y - 10.4 + v * 2.2; oval(c, a, b, 0.95, 0.95, '#7a2c10'); oval(c, a, b, 0.62, 0.62, mix('#ffc860', '#ffffff', Math.round(q * 8) / 10)); } geheim(c, x, y - 12, t); return 30; };
  ersetze(ID, { pot(g, c, o, x, y) { put(c, bild(sk(g), o, 0), x, y); return 14; } });

  // ======== Boden: Treibsand ========
  const TB = q => spr('wstr' + q, 64, 52, 32, 26, c => { const R = 26, G = q ? ['#a87048', '#b67e52', '#c48e5e', '#dca870'] : ['#5c2a1a', '#9a5830', '#d0904c', '#ecbc74']; c.save(); c.scale(1, ST); c.fillStyle = rad(c, 0, 1.6, 0, 0, 0, R, [0, G[0]], [0.16, G[0]], [0.42, G[1]], [0.76, G[2]], [0.93, G[3]], [1, 'rgba(236,188,116,0)']); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.fillStyle = lin(c, 0, -R, 0, R, [0, 'rgba(70,20,20,0.28)'], [0.5, 'rgba(70,20,20,0)'], [0.6, 'rgba(255,240,190,0)'], [1, 'rgba(255,240,190,0.4)']); c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.fill(); c.restore(); });
  const trichter = (c, q, t, li, hart = 0) => { put(c, TB(hart > 0.5 ? 1 : 0), q.x, q.y); if (hart > 0.5) { al(c, hart, () => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + q.x; line(c, 'rgba(90,40,20,0.55)', 0.8, q.x + cos(a) * 5, q.y + sin(a) * 4, q.x + cos(a + 0.2) * 13, q.y + sin(a + 0.2) * 10.6, q.x + cos(a + 0.05) * 21, q.y + sin(a + 0.05) * 17); } }); return; }
    c.lineCap = 'round'; for (let i = 0, n = li ? 8 : 16; i < n; i++) { const p = fr(up(t) * 0.22 + h1(i, 3)), a = i * 2.4 + p * 2.6, b = a + 0.5, r1 = (1 - p) * 23 + 2, r2 = r1 * 0.9, f = sin(p * PI) * 0.7; c.strokeStyle = i % 3 ? A('#fff0c0', Math.round(f * 14) / 20) : A('#6a3018', Math.round(f * 12) / 20); c.lineWidth = 0.6 + (1 - p) * 0.7; c.beginPath(); c.moveTo(q.x + cos(a) * r1, q.y + sin(a) * r1 * ST); c.quadraticCurveTo(q.x + cos(a + 0.26) * r1, q.y + sin(a + 0.26) * r1 * ST, q.x + cos(b) * r2, q.y + sin(b) * r2 * ST); c.stroke(); } };

  // ======== Wunderturm ========
  let TC = null; const TX = 108, TY = 74, turm = (g, c, t, f) => { // f = 0 fern und durchsichtig, 1 = ganz da
    const q = fest('wst', sk(g), turmM, false); if (!q) return; const a = 0.5 + 0.12 * sin(t * 1.1) + 0.5 * f; if (f > 0.05) glow(c, TX, TY - 44, 74, '#ffd070', 0.5 * f, 66); if (f > 0) al(c, f, () => put(c, q.sch, TX, TY));
    const n = g.lite ? 24 : 56, h = q.h / n, kw = q.cv.width / q.w, kh = q.cv.height / q.h, am = (1 - f) * 1.9 + 0.12; if (!TC || TC.width !== q.cv.width || TC.height !== q.cv.height) { TC = document.createElement('canvas'); TC.width = q.cv.width; TC.height = q.cv.height; } const d = TC.getContext('2d'); d.clearRect(0, 0, TC.width, TC.height); // erst in Streifen verschoben, dann als Ganzes durchscheinend
    for (let i = 0; i < n; i++) { const e = i / n, u = sin(t * 2.6 + i * 0.42) * am * (0.35 + e) + sin(t * 4.3 + i * 0.9) * am * 0.3, y0 = Math.round(i * h * kh), y1 = Math.round((i + 1) * h * kh); d.drawImage(q.cv, 0, y0, TC.width, y1 - y0, u * kw, y0, TC.width, y1 - y0); } al(c, Math.min(1, a), () => c.drawImage(TC, TX - q.ox, TY - q.oy, q.w, q.h)); };
  const turmK = (g, t) => { const e = g.sim.env && g.sim.env.eig, id = g.opts.idle; if (!e || id) return [0, 1]; if (e.turm) return [ease(cl(Math.min((t - e.turm.t0) / 1.2, 1))), 1]; if (e.weg > t) return [0, cl((t - e.weg + 2.5) / 2.5)]; return [0, 1]; };

  // ======== Effekte ========
  K.SPLITTER[ID] = i => spr('wssp' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.9, P = i % 2 ? ROT : HELL; poly(c, [-s, s * 0.6, -s * 0.4, -s, s * 0.7, -s * 0.6, s, s * 0.3, 0, s], P[1]); poly(c, [-s * 0.8, s * 0.3, -s * 0.3, -s * 0.8, s * 0.6, -s * 0.5, s * 0.2, s * 0.3], P[3]); });
  const staub = (g, x, y, n, b) => { for (let i = 0; i < n; i++) W.fx(g, 'staub', x + (rnd() - 0.5) * b, y + (rnd() - 0.5) * b * 0.4, 6 + rnd() * 5, 0, ['#b8703a', '#e0a65a', '#f6d38c', '#fff3cc']); };
  K.FX[ID] = (g, ev) => { const { x, y } = ev, t = g.sim.t; switch (ev.v) {
    case 'hart': g.burst(x, y, 22, ['#8ad8ff', '#ffffff', '#c48a58'], 60, 0.6, 80, 2); g.num(x, y - 14, 'FESTER SAND', '#bfe8ff'); return true;
    case 'sinkt': g.burst(x, y, 8, ['#e0a65a', '#f6d38c', '#9a5830'], 34, 0.5, 70, 2); return true;
    case 'turmfall': W.wackel(g, 0.7, 4); g.wsF = t; staub(g, TX, TY - 10, 9, 60); for (let i = 0; i < 46; i++) g.part(TX + (rnd() - 0.5) * 44, TY - rnd() * 84, (rnd() - 0.5) * 50, -20 + rnd() * 40, 1 + rnd(), ['#f6d6a4', '#dca872', '#fff6dc'][i % 3], 2); return true;
    case 'impact': if (ev.kind !== 'wblock') return false; W.wackel(g, 0.22, 3); staub(g, x, y + 2, 4, 20); if (K.truemmer) K.truemmer(g, x, y, 11, 1.1, 'stein'); g.decal('fighting', x, y + 2, 11, 5); return true;
    case 'break': if (ev.kind === 'pot') return false; g.burst(x, y - 8, 18, { kaktus: ['#46a060', '#8cd07c', '#ff80a8', '#dcf8b4'], fossil: ['#dc8048', '#f8b880', '#e6d4b0'] }[ev.kind] || ['#c25a30', '#ec9150', '#f6d6a4'], 60, 0.7, 80, 2); staub(g, x, y, 3, 16); if (ev.kind !== 'kaktus' && K.truemmer) K.truemmer(g, x, y, 10, 1, 'stein'); return true;
    case 'reveal': g.title = { s: 'DIE RUINE ÖFFNET SICH!', t0: t, c: '#ffd48a' }; W.wackel(g, 0.5, 3); staub(g, x, y, 5, 30); g.burst(x, y - 14, 36, ['#ffc860', '#f6d6a4', '#ffffff'], 80, 0.9, 90, 2); if (K.truemmer) K.truemmer(g, x, y, 16, 1.2, 'stein'); return true;
  } return false; };
  K.EINSCHLAG[ID] = (g, c, d, t) => { if (d.kind !== 'wblock') return false; const T = 0.75, q = cl(1 - (d.t1 - t) / T); if (q <= 0) return true; const m = fest('wsb' + (fl(d.x) % 2), sk(g), k => blockM(k, fl(d.x) % 2)), h = 150 * (1 - q * q); oval(c, d.x + h * 0.14, d.y, 5 + q * 7, 3 + q * 4, 'rgba(60,16,20,' + (0.15 + q * 0.3).toFixed(2) + ')'); for (let i = 1; i < 5; i++) mist(c, d.x, d.y - 6 - h - i * 9, 7, 9, '#f6d38c', 0.35 - i * 0.07); put(c, m, d.x, d.y - 6 - h, 1, 1, (1 - q) * 3); return true; };

  // ======== bewegt, unter den Karten ========
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const E = g.sim.env, e = E && E.eig, li = g.lite, S = sk(g), [f, da] = turmK(g, t);
    al(c, da, () => turm(g, c, li ? fl(t * 12) / 12 : t, f));
    for (let i = 0; i < (li ? 3 : 6); i++) { const p = fr(up(t) * 0.05 + i / 6), x = V.x - 40 + p * (V.w + 80), y = 88 + h1(i, 4) * 260 + sin(t * 0.5 + i) * 6; mist(c, x, y, 34, 7, '#ffe6b0', 0.2 * sin(p * PI)); } // Sandschleier über dem Boden
    for (const [i, p] of (C.trichter).entries()) { const q = e && e.tr ? e.tr[i] : null, h = q && q.hart > t ? cl(Math.min((t - q.h0) / 0.3, (q.hart - t) / 0.5)) : 0; trichter(c, p, t, li, h); }
    for (const o of g.sim.rocks) if (o.hp > 0 && HOCH[o.kind] || o.hp > 0 && o.kind === 'pot') schatten(c, bild(S, o, o.kind === 'pot' ? 0 : stufe(o)), o.x, o.y);
  };
  K.OBER[ID] = (g, c, t, V) => {
    W.malen(g, c, t); if (K.brkMalen) K.brkMalen(g, c, t); const E = g.sim.env, li = g.lite, P = E && !g.opts.idle && E.petal, k = P ? cl(Math.min((t - P.t0) / 0.8, (P.until - t) / 0.8)) : 0;
    for (let i = 0; i < (li ? 10 : 26) + k * 34; i++) { const v = 0.12 + h1(i, 2) * 0.12 + k * 0.1, p = up(t) * v + h1(i, 3), q = fr(p), n = fl(p), x = V.x - 10 + q * (V.w + 20), y = V.y + h1(i, n) * V.h + sin(t * 2 + i) * 5 - q * 12; oval(c, x, y, 1.1 + h1(i, 6), 0.4, 'rgba(255,240,196,' + (0.55 * sin(q * PI)).toFixed(2) + ')', -0.12); }
    if (k > 0) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const y = 40 + i * 38, u = sin(t * 1.7 + i * 1.3); mist(c, 108 + u * 60, y, 130, 8 + 3 * u, '#ffc870', 0.12 * k); } c.globalCompositeOperation = 'source-over'; } // flirrende Hitze, solange der Turm da ist
  };
  K.WARM[ID] = S => [() => fest('wst', S, turmM), ...[0, 1].flatMap(v => [0, 1].flatMap(s => [() => fest('wsf' + v + s, S, k => felsM(k, v, s)), () => fest('wsk' + v + s, S, k => kaktusM(k, v, s))])), ...[0, 1].flatMap(s => [() => fest('wsa' + s, S, k => fossilM(k, s)), () => fest('wsr' + s, S, k => torM(k, s)), () => fest('wsb' + s, S, k => blockM(k, s))]), () => fest('wsp', S, topfM)];
})(typeof self !== 'undefined' ? self : this);
