// Leuchtpilzwald (nach dem Wirrschein-Wald aus Schwert und Schild): dunkler Wald aus riesigen, bemoosten Stämmen. Einfarbige Leuchtpilze tauchen alles um sich in ihr Licht: links Pink, rechts Grün, hinten Blau.
// Zeichenart wie im Drachenhain (Wunsch von Jan): gedeckte Naturfarben, körniges Moos, raue Rinde und Steine mit Moosflecken, Halme und Laub, gleicher Blickwinkel. Keine Tiere (Wunsch von Jan). Regeln in arenas.js.
// Vorlage für Stimmung und Farben: Karte „Wirrschein-Wald“ (swsh3-162). Alles selbst gemalt, nichts kopiert. Wie im Spiel leuchten die Pilze heller, wenn jemand nah herankommt (nur Optik).
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, ease, lin, rad, oval, glow, mist, spr, put, al, flame, bolt } = K;
  const D = root.ArenaHD2, { field, hexes, ramp, cells, vignette, arena, lf, clump } = D, { line, ring } = K.DORF, { Bau: Bau0, brocken, streu, modell, neu } = K.BAU;
  const { WALD, karte, rausch, kurve, fest, ersetze, stufe, sk, wiegen, geheim } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'mycel', C = ARENAS[ID], [EX, EY, RX, RY] = C.feet.e, SM = 'rgba(6,10,40,';

  // ======== 3D-Maler: Blick wie im Drachenhain, dazu Ellipsoide mit freier Lage ========
  class Bau extends Bau0 {
    constructor(w, h, ox, oy, k, yaw = 0, kipp = 0.5, fein = 1) { super(w, h, ox, oy, k * fein, yaw); this.fein = fein; this.kt = cos(kipp); this.st = sin(kipp); } // doppelt so fein gerechnet und dann verkleinert: glatte Kanten
    bild(M, seed) { const b = super.bild(M, seed); if (this.fein < 2) return b; const cv = document.createElement('canvas'); cv.width = Math.ceil(this.W / 2); cv.height = Math.ceil(this.H / 2); const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(b.cv, 0, 0, this.W / 2, this.H / 2); return { ...b, cv, w: cv.width / this.k * 2, h: cv.height / this.k * 2 }; }
    pkt(x, y, z) { const X = x * this.cy + z * this.sy, Q = z * this.cy - x * this.sy; return [X, Q * this.st - y * this.kt, Q * this.kt + y * this.st]; }
    nrm(x, y, z) { const X = x * this.cy + z * this.sy, Q = z * this.cy - x * this.sy; return [X, y * this.kt - Q * this.st, Q * this.kt + y * this.st]; }
    // Ellipsoid mit Halbachsen U, V, W (Vektoren, senkrecht zueinander). fn(a, b, c, innen, o) bekommt den Punkt auf der Einheitskugel, false = dort offen, sonst o.f Farbe, o.v Helligkeit
    ei(x, y, z, U, V, W, fn) {
      const [sx, sy, d0] = this.pkt(x, y, z), k = this.k, ax = [U, V, W].map(e => { const q = e[0] * e[0] + e[1] * e[1] + e[2] * e[2]; return this.nrm(...e).map(v => v / q); }), R = Math.max(hyp(...U), hyp(...V), hyp(...W)), [cx, cy, x0, x1, y0, y1] = this.box(sx, sy, R), o = { f: 0, v: 0 }, qa = ax[0][2] ** 2 + ax[1][2] ** 2 + ax[2][2] ** 2;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const u = (i + 0.5 - cx) / k, w = -(j + 0.5 - cy) / k, a = u * ax[0][0] + w * ax[0][1], b = u * ax[1][0] + w * ax[1][1], c = u * ax[2][0] + w * ax[2][1], qb = a * ax[0][2] + b * ax[1][2] + c * ax[2][2], di = qb * qb - qa * (a * a + b * b + c * c - 1); if (di < 0) continue;
        const wu = Math.sqrt(di), n = j * this.W + i;
        for (let s = 1; s >= -1; s -= 2) { const t = (-qb + s * wu) / qa; if (d0 + t <= this.Z[n]) break; const p = a + t * ax[0][2], q = b + t * ax[1][2], r = c + t * ax[2][2]; o.v = 0; o.f = 0; if (fn(p, q, r, s < 0, o) === false) continue;
          let nx = p * ax[0][0] + q * ax[1][0] + r * ax[2][0], ny = p * ax[0][1] + q * ax[1][1] + r * ax[2][1], nz = p * ax[0][2] + q * ax[1][2] + r * ax[2][2]; const l = s / hyp(nx, ny, nz); this.set(n, d0 + t, nx * l, ny * l, nz * l, o.f, o.v); break; }
      }
    }
  }

  // ======== Farben: kühles Mondlicht von links oben, die Pilze leuchten warm und bunt ========
  const MOOS = ['#121d16', '#24361f', '#41582a', '#6c8240', '#a8b464'], WALDB = ['#0a1014', '#15211e', '#26362a', '#40543a', '#70805a'], ERDE = ['#15100e', '#2c221b', '#4c3c2c', '#76604a', '#aa9474'];
  // P Hut, L Saum und Glut, S Stiel (gleiche Farbe wie der Hut), glow Lichtschein
  const HUT = {
    rose: { P: ['#4a0c34', '#94205c', '#d84488', '#f884b0', '#ffd8e4'], L: ['#ff50ac', '#ff8ccc', '#ffd8ee'], S: ['#3c1a30', '#7c4460', '#c07c98', '#ecb8c8', '#fff0f0'], glow: '#ff2c94' },
    lime: { P: ['#1e4418', '#447c28', '#80b83c', '#bce070', '#f2fcc4'], L: ['#a4e458', '#d0f890', '#f8ffe0'], S: ['#28381c', '#5c7440', '#98ac6c', '#ccd8a4', '#f8fce0'], glow: '#7ce83c' },
    blau: { P: ['#10305c', '#205c94', '#3c98cc', '#80cce8', '#dcf6ff'], L: ['#64c0f8', '#a0e4ff', '#e8fbff'], S: ['#1c3048', '#446884', '#7ca4b8', '#b4d4dc', '#ecfcff'], glow: '#2c9cff' },
    gold: { P: ['#4c2c10', '#8c5a1c', '#cc9434', '#f0c868', '#fff0c0'], L: ['#ffd468', '#ffeaa4', '#fffce4'], S: ['#a87028', '#d8a048', '#f8d088', '#ffe8b8', '#fff8e0'], glow: '#ffc850' }
  };
  const STIEL = ['#2a1c1c', '#5c463c', '#94785e', '#ccb48e', '#fcf0d0'], STIELG = ['#3c2820', '#785c44', '#b09470', '#e0cca0', '#fff8dc'], GOLD = ['#c85a10', '#ff9c28', '#ffd05c', '#fff0ac', '#ffffff'];
  const FARN = [['#101c12', '#22401f', '#42682c', '#78984a', '#c0cc80'], ['#0e1c22', '#1c3c40', '#2f6460', '#5e98a0', '#b4dce4'], ['#161c16', '#30402a', '#5a6438', '#9c8c62', '#e4b8a8'], ['#080e12', '#101c1c', '#1c2e28', '#304638', '#54684a']], RINDE = ['#120c0e', '#2c1f1f', '#50403a', '#7d695c', '#b09c88'], STEIN = ['#111315', '#292c2d', '#4a4b48', '#7a7768', '#b8b29c'], HALM = ['#3a4e26', '#5a6e34', '#7c8c44', '#a4ac5c'];
  const zone = (x, y) => y < 126 && x > 60 && x < 156 ? 'blau' : x < 108 ? 'rose' : 'lime', farbe = o => zone(o.x, o.y), FZ = { lime: 0, blau: 1, rose: 2 }; // Lichtinseln: hinten Blau, links Pink, rechts Grün

  // ======== Modelle ========
  // Hut: glatter, flacher Schirm in einer Farbe, leuchtet von innen. Farben ab f: Hut, Hut, Leuchtsaum. st 1 = rissig
  const hut = (b, x, y, z, R, Hh, f, { seed = 1, lx = 0, lz = 0, st = 0, welle = 5, ring = 0 } = {}) => {
    const l = hyp(lx, 1, lz), V = [lx / l * Hh, Hh / l, lz / l * Hh], q1 = hyp(1, lx), U = [R / q1, -lx * R / q1, 0], W0 = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], w1 = -R / hyp(...W0), W = W0.map(v => v * w1);
    b.ei(x, y, z, U, V, W, (p, h, r, innen, o) => {
      const a = Math.atan2(r, p), saum = 0.02 + 0.02 * sin(a * welle + seed); if (h < saum) return false; if (innen) { o.f = f; o.v = -0.2 + 0.1 * sin(a * 30); return; }
      if (h < saum + 0.06) { o.f = f + 2; o.v = -0.34; return; }
      if (st) { const e = abs(fr(a / TAU * 5 + 0.09 * sin(h * 15) + 0.05 * sin(h * 37)) - 0.5); if (e < 0.022 + 0.03 * (1 - h) && h < 0.93) { o.f = f; o.v = -0.5; return; } }
      o.f = f; const L = h1(fl((a + 4) * R * 0.9), seed), F = h1(fl(p * R * 1.5 + 60), fl(r * R * 1.5 + 60) + seed); o.v = 0.1 + (L - 0.5) * 0.16 * (1 - h) ** 1.5 + (F > 0.95 ? 0.08 : F < 0.05 ? -0.07 : 0) + cl((0.3 - h) / 0.3) * 0.12 + (ring && abs(h - 0.82) < 0.04 ? 0.18 : 0);
    });
  };
  // Stiel: unten knollig, nach oben wärmer beschienen, mit Manschette. Farben f: Stiel, f + 1: beleuchtet
  const stiel = (b, x, z, x1, z1, h, r, f) => { const at = q => [x + (x1 - x) * q * q, h * q, z + (z1 - z) * q * q], n = Math.max(10, Math.round(h / r * 16)); for (let i = 0; i <= n; i++) { const q = i / n; b.kugel(...at(q), r * (1.55 - 0.75 * Math.min(1, q * 2.4) + 0.12 * q), q > 0.42 ? f + 1 : f, q > 0.42 ? -0.16 + (q - 0.42) * 0.3 : -0.1 + q * 0.3); } };
  const matt = H => [{ P: H.P, rau: 0.2 }, { P: H.P, rau: 0.2 }, { P: H.L, glut: true }], SK = key => [{ P: HUT[key].S, rau: 0.34 }, { P: HUT[key].S, rau: 0.34 }], SF = [{ P: STIEL, rau: 0.12 }, { P: STIELG, rau: 0.08 }];
  // kleiner Pilz auf fester Farbe ab f (0/1 Stiel)
  const klein3 = (b, x, z, h, R, f, seed, lx = 0, lz = 0) => { stiel(b, x, z, x + lx * h * 0.5, z + lz * h * 0.5, h, R * 0.26, 0); hut(b, x + lx * h * 0.5, h, z + lz * h * 0.5, R, R * 0.68, f, { seed, lx: lx * 0.6, lz: lz * 0.6 }); };
  // Riesenpilz (kippt um wie ein Baum), st 1 = angeschlagen, 2 = Stumpf
  const riese = (k, key, st) => { const b = new Bau(60, 66, 30, 56, k); if (st === 2) { stiel(b, 0, 0, 0, 0, 7, 3.6, 0); b.ei(0, 8, 0, [3.4, 0, 0], [0, 1, 0], [0, 0, 3.4], (p, h, r, i, o) => { o.f = 1; o.v = 0.05 - 0.16 * (fr(hyp(p, r) * 2.4) > 0.6 ? 1 : 0); }); return b.bild(SK(key), 5); }
    stiel(b, 0, 0, 1.4, 0, 38, 3.7, 0); klein3(b, -9.5, 3.4, 8, 4.8, 2, 4, -0.3, 0.1); klein3(b, 8.6, 5, 5.4, 3.7, 2, 6, 0.25, 0.1); hut(b, 1.4, 35, 0, 18, 12, 2, { seed: key.length * 5 + 3, lx: 0.1, lz: -0.06, st }); return b.bild([...SK(key), ...matt(HUT[key])], 5); };
  // großer Pilz im Hintergrund: Halbmesser R, Höhe h
  const gross = (k, key, R, h, seed) => { const b = new Bau(R * 2.2 + 12, R * 1.5 + h * 0.9 + 14, R * 1.1 + 6, R * 0.85 + h * 0.9 + 6, k); stiel(b, 0, 0, R * 0.1, 0, h, R * 0.2, 0); hut(b, R * 0.1, h, 0, R, R * 0.68, 2, { seed, lx: seed % 2 ? 0.12 : -0.12, lz: -0.06 }); return b.bild([...SK(key), ...matt(HUT[key])], seed); };
  // Urwaldbaum: mächtiger, knorriger Stamm aus Strängen mit rauer Rinde und Moos, breiten Wurzeln, Efeu und leuchtenden Baumschwämmen; oben aus dem Bild, lehn = neigt sich zur Seite
  const urbaum = (k, R, lehn, f, seed, TH) => { const w = R * 7 + abs(lehn), b = new Bau(w, TH * 0.88 + R * 2.4, w / 2 - lehn / 2, TH * 0.88, k), n = 15, dr = seed % 2 ? 0.7 : -0.7, fern = f === 'fern', M = (h, q, a) => { const u = h / TH; return [cos(a) * R * q + lehn * u * u * (1.6 - 0.6 * u) + sin(h / 19 + seed) * 0.9, h, sin(a) * R * q]; }, dick = h => 0.84 - 0.2 * cl(h / 90);
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU + seed + (h1(i, seed) - 0.5) * 0.24, wz = 2.1 + h1(i, seed + 2) * 1.1, D = R * (0.25 + h1(i, seed + 4) * 0.14), v = (h1(i, seed + 6) - 0.5) * 0.14, bg = (h1(i, seed + 8) - 0.5) * 0.7; b.kette([[-2.5, wz, 0.2], [-0.4, wz * 0.84, 0.5], [2.4, wz * 0.64, 0.8], [6, 1.22, 1], [12, 1, 1.05], [24, 0.86, 1.08], [50, 0.74, 1.05], [90, 0.67, 1], [TH, 0.62, 1]].map(([h, q, d]) => [...M(h, q, a0 + dr * h / 150 + (q > 1.3 ? bg * (q - 1.2) : 0)), D * d]), 0, v, 0.2); }
    if (!fern) { const r = rng(seed * 13); for (let i = 0; i < 46; i++) { const h = 6 + r() * Math.min(90, TH * 0.7), a = r() * PI, p = M(h, dick(h) + 0.22, a); b.kugel(p[0], p[1], p[2], 0.7 + r() * 1.1, 0, r() < 0.5 ? -0.16 : 0.08); }
      for (let j = 0; j < 3; j++) { let a = 0.3 + r() * 2.4; const E = 50 + r() * 50; for (let h = 1; h < E; h += 1.5) { a += (r() - 0.5) * 0.16; const p = M(h, dick(h) + 0.32, a); for (let m = 0; m < 2; m++) b.laub(p[0] + (r() - 0.5) * 4, p[1] + (r() - 0.5) * 3, p[2] + 0.6, 1.5 + r() * 0.9, cos(a) * 0.6, 0.5, sin(a), 1, (r() - 0.5) * 0.3, r() * TAU); } }
      for (let i = 0; i < 5; i++) { const h = 16 + i * 9 + r() * 5, a = (i % 2 ? 0.55 : 2.3) + r() * 0.5, p = M(h, dick(h) + 0.3, a), q = 3.6 + r() * 2.4; b.ei(p[0], p[1], p[2], [q, 0, 0], [0, q * 0.36, 0], [0, 0, q * 0.9], (u, y, z) => { if (y < -0.1) return false; }); b.ei(p[0], p[1], p[2], [q, 0, 0], [0, q * 0.4, 0], [0, 0, q * 0.9], (u, y, z, innen, o) => { if (y < -0.15 || innen) return false; const d = hyp(u, z); o.f = d > 0.86 ? 3 : 2; o.v = fr(d * 2.6) < 0.2 ? -0.1 : 0.06; }); } }
    return b.bild([{ P: BORKE[f], rau: 0.5, moos: fern ? 9 : 0.62, mo: MOOS }, { P: FARN[FZ[f] || 0] }, ...matt(HUT[f] || HUT.lime).slice(1)], seed); };
  const BORKE = { lime: ['#0f0f0c', '#26251c', '#48422e', '#786c48', '#b0a070'], blau: ['#0c0e14', '#1f242c', '#3a4348', '#647076', '#a0b0b4'], rose: ['#120c0e', '#2c1f1f', '#50403a', '#806458', '#b89888'], fern: ['#070a10', '#0e141c', '#18222a', '#28343a', '#40505a'] };
  // Stämme: x, y, Halbmesser, Neigung, Licht. Die beiden mittleren bilden ein Tor, dahinter leuchtet es blau
  const BAEUME = [[6, 34, 9, 0, 'fern'], [62, 26, 8, 4, 'fern'], [156, 28, 8, -3, 'fern'], [212, 32, 9, 0, 'fern'], [68, 78, 13, 14, 'blau'], [148, 78, 13, -14, 'blau'], [18, 88, 14, -6, 'rose'], [200, 90, 15, 6, 'lime'], [-30, 170, 13, -4, 'rose'], [247, 176, 13, 4, 'lime']];
  // Pilzgruppe
  const gruppe = (k, key, v) => { const b = new Bau(40, 36, 20, 26, k); for (const [x, z, h, R, s, lx] of v ? [[0, 0, 13, 6.6, 3, 0.05], [-8, 3, 7, 4.4, 4, -0.3]] : [[-1, 0, 14, 7, 1, 0], [-9, 3, 8, 4.6, 2, -0.3], [7.6, 4, 7, 4.2, 5, 0.3], [1.6, 7, 3.6, 2.6, 6, 0.1]]) klein3(b, x, z, h, R, 2, s, lx); return b.bild([...SK(key), ...matt(HUT[key])], 7); };
  // Farn: Wedel im Kreis, Spitzen heller
  const farn = (k, v) => { const b = new Bau(46, 40, 23, 25, k); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + v; WALD.wedel(b, 0, 1, 0, a, 13 + h1(i, v) * 5, 8 + h1(i, v + 3) * 5, i % 3 ? 0 : 1, 10, 2.4); } return b.bild([{ P: FARN[v] }, { P: FARN[v] }], v); };
  // runder Busch aus Blättern
  const BU = [[0, 7, 0, 7], [-7, 5.4, 1.4, 5.4], [7, 5.6, 1, 5.6], [-3, 10, -2.4, 5], [3.6, 10.4, -2, 5], [0.6, 4.6, 5.6, 5.2]]; let BB = null;
  const busch = (k, v) => { const b = new Bau(40, 36, 20, 25, k); BU.forEach(([x, y, z, q]) => b.kugel(x, y, z, q * 0.8, 1, -0.04)); for (const p of BB || (BB = streu(BU, 47, 3, 1.5, 0.8))) b.laub(p[0], Math.max(0.4, p[1]), p[2], p[3], p[4], p[5], p[6], 0, p[7], p[8]); return b.bild([{ P: FARN[v] }, { P: FARN[v].map(q => mix(q, '#04081c', 0.5)) }], v + 9); };
  // Glockenblume: gebogene Stängel, leuchtende Kelche
  const glocke = (k, key, s) => { const b = new Bau(40, 42, 20, 34, k, 0, 0.6), Q = HUT[key]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; blatt(b, 0, 0.6, 0, a, 11, 4.4, 0, 0.4); } for (const [h, w, z] of [[34, 9, 0], [25, -8, 2], [18, 10, 5]]) { const x = w * s; b.kette([[0, 0, z, 0.75], [-x * 0.1, h * 0.6, z, 0.6], [x * 0.4, h, z, 0.5], [x, h * 0.93, z, 0.4]], 1, 0, 0.4); b.ei(x, h * 0.93 - 5.4, z, [3.6, 0, 0], [0, 5.6, 0], [0, 0, 3.6], (p, y, r, innen, o) => { const a = Math.atan2(r, p); if (y < -0.05 + 0.13 * sin(a * 5)) return false; o.f = innen ? 3 : 2; o.v = innen ? 0.1 : -0.05 + 0.1 * (1 - y) + 0.05 * sin(a * 10); }); b.kugel(x, h * 0.93 - 6.6, z, 1.1, 3, 0.2); } return b.bild([{ P: FARN[1] }, { P: FARN[0] }, { P: Q.P.map(q => mix(q, '#ffffff', 0.16)) }, { P: Q.L, glut: true }], 3); };
  // Schachtelbaum aus Leuchtlaub (Attacke Urwald)
  const KR = [[0, 32, 0, 10], [-10, 27, 2, 8], [10, 28, 1, 8.4], [-4, 38, -4, 7.4], [6, 38, -3, 7], [0, 25, 9, 8]]; let KB = null;
  const baum = (k, st) => { const b = new Bau(58, 62, 29, 50, k), S = [[0, -1, 0, 3.4], [0.8, 8, 0.4, 2.7], [-0.4, 17, 0, 2.2], [0, 28, 0, 1.4]]; for (let i = 0; i < 6; i++) { const a = i * 1.047; b.kette([[cos(a) * 1.6, 2.4, sin(a) * 1.6, 1.6], [cos(a) * 7, -0.3, sin(a) * 7, 0.4]], 2); } b.kette(S, 2); KR.forEach(([x, y, z, q]) => b.kugel(x, y, z, q * 0.8, 1, -0.04)); for (const p of KB || (KB = streu(KR, 71, 2.6, 1.7, 0.9))) if (!st || p[9] < 0.6) b.laub(p[0], p[1], p[2], p[3], p[4], p[5], p[6], 0, p[7], p[8]); for (let i = 0; i < 12; i++) { const e = KR[i % 6], a = i * 2.4; b.kugel(e[0] + cos(a) * e[3] * 0.7, e[1] + e[3] * 0.5, e[2] + abs(sin(a)) * e[3] * 0.85, 1.2, 3); } return b.bild([{ P: FARN[1] }, { P: ['#06182c', '#0a2c3c', '#10444c', '#185c58', '#247468'] }, { P: RINDE, rau: 0.3 }, { P: HUT.rose.L, glut: true }], 6); };
  // Bovist: warzige Kugeln, oben eine glühende Öffnung
  const bovist = k => { const b = new Bau(36, 34, 18, 24, k), ball = (x, y, z, r, n, s) => { b.kugel(x, y, z, r, 0); for (let i = 0; i < n; i++) { const h = 0.93 - 1.35 * (i + 0.5) / n, a = i * 2.39996 + s, q = Math.sqrt(1 - h * h); b.kugel(x + cos(a) * q * r * 0.97, y + h * r * 0.97, z + sin(a) * q * r * 0.97, r * 0.11, 0, 0.12); } }; ball(0, 8, 0, 9, 40, 0); ball(-9, 4, 4, 4.8, 22, 1); ball(8.6, 4.4, 4.4, 5.2, 22, 2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.kette([[cos(a) * 2.7, 16.2, sin(a) * 2.7, 0.9], [cos(a) * 2.2, 17.8, sin(a) * 2.2, 0.5]], 0, 0.1); } b.ei(0, 16.7, 0, [2.4, 0, 0], [0, 0.7, 0], [0, 0, 2.4], (p, h, r, i, o) => { o.f = 1; o.v = 0.05; }); return b.bild([{ P: ['#2c2430', '#584a58', '#8c7c84', '#c4b4ac', '#f4ecdc'], rau: 0.3 }, { P: GOLD, glut: true }], 9); };
  // Schnappblume: Blattrosette und zwei Kiefer (Kiefer zeigen nach rechts, werden gedreht)
  const blatt = (b, x, y, z, a, l, w, f, hoch = 0.2, v = 0) => { const U = [cos(a) * l / 2, hoch * l / 2, sin(a) * l / 2], q = hyp(...U), N = [-cos(a) * hoch, 1, -sin(a) * hoch], n = hyp(...N); b.ei(x + U[0], y + U[1], z + U[2], U, N.map(e => e / n * l * 0.055), [-sin(a) * w / 2, 0, cos(a) * w / 2], (p, h, r, i, o) => { o.f = abs(r) < 0.09 ? f + 1 : f; o.v = v + p * 0.1 - abs(r) * 0.08 + (abs(fr((p + abs(r) * 0.5) * 3.4) - 0.5) < 0.09 ? 0.09 : 0); return q > 0; }); };
  const rosette = k => { const b = new Bau(50, 40, 25, 22, k); for (let i = 0; i < 8; i++) blatt(b, 0, 1, 0, i / 8 * TAU + 0.3, 17 + (i % 2) * 3, 7.6, 0, i % 2 ? 0.12 : 0.34, (h1(i, 4) - 0.5) * 0.1); return b.bild([{ P: FARN[2] }, { P: HUT.rose.L, glut: true }], 4); };
  const kiefer = (k, oben) => { const b = new Bau(36, 30, 8, 16, k, 0, 0.36), Hh = oben ? 9 : 6.4, zahn = oben ? -1 : 1; b.ei(9.5, 0, 0, [12.4, 0, 0], [0, Hh, 0], [0, 0, 9.4], (p, h, r, innen, o) => { if (oben ? h < -0.04 : h > 0.04) return false; if (innen) { o.f = 1; o.v = -0.05 + 0.2 * p; return; } o.f = 0; o.v = 0.04 * sin(Math.atan2(r, h) * 9) + (abs(h) < 0.12 ? 0.16 : 0); if (oben) for (const [e, q, s] of [[0.1, 0.35, 0.19], [-0.45, 0.1, 0.15], [0.55, 0.05, 0.14], [-0.2, -0.45, 0.14], [0.35, 0.72, 0.13], [-0.5, 0.66, 0.12]]) if (hyp(p - e, r - q) < s) { o.f = 3; o.v = -0.05; } });
    for (let i = 0; i < 11; i++) { const a = -0.42 * PI + i / 10 * PI * 0.92, x = 9.5 + cos(a) * 11.6, z = sin(a) * 8.6; b.kette([[x, 0, z, 1.05], [x - 0.6, zahn * 4, z * 0.94, 0.2]], 2, 0.05, 0.3); } return b.bild([{ P: ['#4c0c44', '#961a5c', '#e03c78', '#ff849c', '#ffd8d4'], rau: 0.05 }, { P: ['#7a1040', '#c82c50', '#ff7850', '#ffc070', '#fff0b0'], glut: true }, { P: ['#c8b4b0', '#f0e4d0', '#fffbec', '#ffffff'] }, { P: ['#ffd070', '#fff0b0', '#ffffff'], glut: true }], 5); };
  // hohler Baumstumpf: innen goldenes Licht, oben und vorn mit Wurzeln vergittert
  const stumpf = (k, st) => { const b = new Bau(60, 60, 30, 44, k), n = 22; for (let i = 0; i < n; i++) { const a = i / n * TAU, vorn = abs(a - PI / 2) < 0.52, h = (vorn ? 8 : 23) + h1(i, 1) * (vorn ? 2 : 6), u = 1 + h1(i, 2) * 0.08; b.kette([[cos(a) * 15 * u, -0.6, sin(a) * 13.4 * u, 2.3], [cos(a) * 12.6 * u, 5, sin(a) * 11.6 * u, 2.1], [cos(a) * 11.8, h * 0.7, sin(a) * 11, 1.9], [cos(a) * 12.2, h, sin(a) * 11.4, 1.1]], 0, (h1(i, 5) - 0.5) * 0.08, 0.14); }
    b.ei(0, 3, 0, [11.6, 0, 0], [0, 1.4, 0], [0, 0, 10.8], (p, h, r, i, o) => { o.f = 1; o.v = 0.12 - hyp(p, r) * 0.5; }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.5, l = 19 + h1(i, 7) * 6; b.kette([[cos(a) * 12, 4, sin(a) * 11, 2.6], [cos(a) * l * 0.85, 1, sin(a) * l * 0.75, 1.6], [cos(a + 0.2) * l * 1.15, -0.4, sin(a + 0.2) * l * 0.95, 0.4]], 0, 0, 0.14); }
    if (!st) for (const P of [[[-12, 21, -4, 1.1], [0, 26, 1, 1.3], [12, 20, 4, 1.1]], [[10, 23, -8, 1.1], [1, 25, 3, 1.2], [-9, 14, 10, 1.2], [-13, 2, 14, 0.9]]]) b.kette(P, 0, 0.08, 0.3); for (const P of [[[-2, 25, -10, 1], [2, 24, 4, 1.2], [5, 12, 12.4, 1.3], [7, 0, 15, 0.9]], [[-9, 9, 11, 1], [0, 11.6, 13, 1.2], [9, 8, 11.4, 1]]]) b.kette(P, 0, 0.06, 0.3);
    const f = 2; for (const [x, y, z, R, s] of [[-14.4, 13, 7, 4.2, 2], [-13, 18, 4, 3, 3], [14.6, 10, 7, 3.8, 4]]) hut(b, x, y, z, R, R * 0.6, f, { seed: s, lx: x > 0 ? 0.3 : -0.3 }); return b.bild([{ P: RINDE, rau: 0.4, moos: 0.86, mo: MOOS }, { P: GOLD, glut: true }, ...matt(HUT.lime)], 13); };
  // Sprungpilz: breiter, praller Hut
  const sprung = k => { const b = new Bau(44, 34, 22, 21, k); stiel(b, 0, 0, 0, 0, 3, 6, 0); hut(b, 0, 2.2, 0, 16, 11, 2, { seed: 21, welle: 8, ring: 1 }); return b.bild([...SF, ...matt(HUT.gold)], 3); };
  // Mondblume: j = 0 Knospe … 5 ganz offen; w = welk
  const MB = 5, mond = (k, j, w) => { const b = new Bau(58, 60, 29, 38, k), q = j / MB, M = w ? [{ P: ['#2c2030', '#544048', '#86685c', '#b89880', '#dcc8a8'] }, { P: ['#4a3a34', '#8a7050', '#b89868'] }] : [{ P: ['#40309c', '#6c62d8', '#9ca4fc', '#ccd8ff', '#ffffff'] }, { P: ['#a8b0ff', '#dce4ff', '#ffffff'], glut: true }]; M.push({ P: FARN[1] }, { P: FARN[0] }, { P: ['#ffd070', '#fff0b0', '#ffffff'], glut: true });
    for (let i = 0; i < 6; i++) blatt(b, 0, 0.6, 0, i / 6 * TAU + 0.35, 19, 6.4, 2, 0.08); for (const [n, l, br, o, h0] of [[9, 20, 7.6, 0, 1.5], [9, 14.5, 6.2, 0.35, 2.6], [6, 9.5, 4.6, 0.1, 3.6]]) for (let i = 0; i < n; i++) { const w = 0.1 + (1 - q) * 1.12 + (o ? 0.12 : 0) + (l < 10 ? 0.2 * q : 0), L = l * (0.7 + 0.3 * q); blatt(b, cos(i / n * TAU + o) * (1 - q) * 2.4, h0, sin(i / n * TAU + o) * (1 - q) * 2.4, i / n * TAU + o, L * cos(Math.min(1.4, w)), br, 0, Math.tan(Math.min(1.4, w)), o ? 0.08 : 0); }
    if (j > 1) { b.kugel(0, 4, 0, 2.6 * q, 4); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.kette([[0, 4, 0, 0.3], [cos(a) * 4.2 * q, 7.4, sin(a) * 4.2 * q, 0.62]], 4, 0.1, 0.6); } } return b.bild(M, 2); };
  // Leuchtrispe: dünne Stängel mit leuchtenden Beeren; umgestürzter, hohler Stamm
  const rispe = (k, key) => { const b = new Bau(26, 32, 13, 26, k); for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, l = 13 + h1(i, 3) * 8, P = [[0, 0, 0, 0.5], [cos(a) * 2.4, l * 0.6, sin(a) * 2.4, 0.42], [cos(a) * 6, l, sin(a) * 6, 0.3]]; b.kette(P, 0, 0, 0.6); for (let j = 0; j < 6; j++) { const q = 0.35 + j * 0.13, s = j % 2 ? 1.3 : -1.3; b.kugel(cos(a) * 6 * q * q + s, l * Math.min(1, q * 1.15), sin(a) * 6 * q * q, 1 - j * 0.07, 1, 0.1); } } return b.bild([{ P: FARN[0] }, { P: HUT[key].L, glut: true }], 5); };
  const liegend = k => { const b = new Bau(62, 34, 31, 23, k, -0.3); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, y = 6.4 + sin(a) * 5, z = cos(a) * 5; b.kette([[-21 + h1(i, 2) * 3, y, z, 1.5], [0, y + 0.4, z, 1.7], [20 + h1(i, 5) * 3, y - 0.4, z, 1.4]], 0, (h1(i, 7) - 0.5) * 0.16, 0.2); } for (const [x, a] of [[-8, 0.8], [9, 2.2]]) b.kette([[x, 10, 0, 1.6], [x + cos(a) * 5, 17, 3, 0.7]], 0); for (const [x, q] of [[-13, 3], [-5, 3.8], [4, 3.2]]) b.ei(x, 8.6, 5.6, [q, 0, 0], [0, q * 0.42, 0], [0, 0, q * 0.9], (u, y, z, innen, o) => { if (y < -0.15 || innen) return false; o.f = 1; o.v = fr(hyp(u, z) * 2.6) < 0.2 ? -0.1 : 0.08; }); return b.bild([{ P: RINDE, rau: 0.5, moos: 0.7, mo: MOOS }, { P: HUT.lime.P }], 23); };
  const fels = (k, i) => { const b = new Bau(34, 30, 17, 20, k); b.klotz(0, 4, 0, brocken(i * 7 + 5, 8.4), 11, 0); b.klotz(7, 2, 4, brocken(i * 7 + 9, 4.6), 6, 0); b.klotz(-7, 1.4, 4.4, brocken(i * 5 + 3, 3.2), 4.2, 0); return b.bild([{ P: STEIN, rau: 0.5, moos: 0.78, mo: MOOS }], i + 3); };

  // ======== große Leuchtpilze am Rand: x, y, Farbe, Halbmesser, Höhe ========
  const RIESEN = [[99, 58, 'blau', 13, 36], [120, 72, 'blau', 9, 22], [-6, 128, 'rose', 12, 22], [226, 132, 'lime', 15, 28], [-8, 322, 'rose', 24, 32], [228, 324, 'lime', 22, 30]];
  // Lichtinseln: x, y, Halbmesser, Farbe, Stärke
  const INSEL = [[108, 74, 84, 'blau', 0.5], [20, 150, 74, 'rose', 0.34], [198, 152, 78, 'lime', 0.34], [36, 268, 84, 'rose', 0.36], [184, 268, 84, 'lime', 0.34]];
  const schein = (c, x, y, r, k, a, ry = r) => { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.drawImage(K.glowCv(k, true), x - r, y - ry, r * 2, ry * 2); c.restore(); }; // weicher Schein ohne helle Mitte
  const saum = (a, d) => [EX + cos(a) * (RX + d), EY + sin(a) * (RY + d * 0.9)], schatt = (w, h, a = 0.42) => c => { oval(c, w * 0.4, h * 0.45, w * 1.1, h, SM + a + ')'); oval(c, 1, 0.6, w * 0.8, h * 0.8, SM + a * 0.7 + ')'); };
  const hutSch = (R, h, a = 0.34) => c => { c.fillStyle = SM + a + ')'; c.beginPath(); c.moveTo(-R * 0.22, -1); c.lineTo(-R * 0.1, R * 0.16); c.lineTo(h * 0.4, h * 0.3); c.lineTo(h * 0.4, h * 0.02); c.closePath(); const x = h * 0.42, y = h * 0.2; c.moveTo(x + R * 0.92, y); c.ellipse(x, y, R * 0.92, R * 0.62, 0, 0, TAU, true); c.fill('nonzero'); };

  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.8 : 0.5, ell = (x, y) => hyp((x - EX) / RX, (y - EY) / RY);
    const LI = [[108, 70, 30, 96, [0.1, 0.5, 1], 1], [12, 140, 24, 84, [1, 0.1, 0.5], 0.8], [208, 142, 24, 90, [0.45, 0.9, 0.15], 0.8], [10, 300, 26, 110, [1, 0.1, 0.5], 0.9], [208, 300, 26, 110, [0.45, 0.9, 0.15], 0.85]];
    karte(c, V, res, (x, y, o) => {
      const n = rausch(x / 26, y / 20), m = rausch(x / 7 + 30, y / 6), f = rausch(x / 2.6 + 9, y / 2.2), gr = rausch(x / 30 + 40, y / 22), e = ell(x, y) + (n - 0.5) * 0.16 + (m - 0.5) * 0.06, innen = ease(cl((1.12 - e) / 0.15));
      // Lichtung: körniges Moos mit hellen und dunklen Flecken; ringsum steigt der Waldboden als Böschung an. In der Mitte ein alter Trampelpfad zum blauen Durchgang
      const pf = 108 + 15 * sin((y - 70) / 44), weg = cl((13 + (m - 0.5) * 15 - abs(x - pf)) / 7) * cl((y - 70) / 20);
      o.m = 1; o.m2 = 0; o.f = innen; o.h = (n - 0.5) * 6 + (f - 0.5) * 1.1 + (m - 0.5) * 2 + (1 - innen) * 8; o.z = (n - 0.5) * 4 + (1 - innen) * 8; o.v = (gr - 0.5) * 0.42 + (f - 0.5) * 0.2 - 0.03 - (1 - innen) * 0.03;
      if (weg > 0) { o.m = 0; o.m2 = 2; o.f = weg * 0.62; o.h -= weg * 0.9; }
    }, [MOOS, WALDB, ERDE], { L: LI, amb: [1, 1.02, 1.06], key: 0.94, lang: 14, sch: 0.42 });

    const Z = [], SW = [], stell = (x, y, s, sch, bf) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s)]); };
    const flach = (x, y, m = 5) => C.haz.some(h => hyp((x - h.x) / (h.rx + m), (y - h.y) / (h.ry + m)) < 1);
    // Lichtflecken, Halme, Moosflusen, altes Laub (Farben wie der Boden, keine Blüten)
    for (const [x, y, w, a] of [[62, 196, 42, 0.16], [156, 230, 46, 0.18], [104, 290, 42, 0.14], [122, 150, 38, 0.15]]) mist(c, x, y, w, w * 0.6, '#a8b46a', a);
    if (!klein) for (let i = 0; i < 1000; i++) { const x = V.x + r() * V.w, y = 78 + r() * (V.h - 100); if (!flach(x, y, 1)) oval(c, x, y, 0.4 + r() * 0.7, 0.3 + r() * 0.4, r() < 0.55 ? 'rgba(12,20,14,0.45)' : 'rgba(182,196,112,0.36)'); }
    for (let i = 0; i < (klein ? 30 : 130); i++) { const x = V.x + r() * V.w, y = 88 + r() * 246; if (!flach(x, y)) K.BIOM.bueschel(c, x, y, 2.4 + r() * 2.8, r, HALM); }
    if (!klein) for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 0.62 + r() * 0.5, x = EX + cos(a) * RX * d, y = EY + sin(a) * RY * d; if (!flach(x, y)) { lf(c, x + 0.4, y + 0.5, 2.6, a * 3, 0.8, 'rgba(8,12,10,0.4)'); lf(c, x, y, 2.6, a * 3, 0.8, ['#6a5232', '#8c7040', '#54492c', '#7c7c3c'][fl(r() * 4)]); } }
    // Wurzeln, die aus der Böschung in die Lichtung kriechen
    for (const [x, y, a, l] of [[22, 104, 0.7, 44], [190, 108, 2.5, 40], [-16, 184, 0.35, 40], [234, 192, 2.8, 42], [70, 92, 1.3, 30], [146, 92, 1.9, 28]]) { let X = x, Y = y, w = a; const P = [[X, Y]]; for (let i = 0; i < 9; i++) { w += (r() - 0.5) * 0.7; X += cos(w) * l / 9; Y += sin(w) * l / 9 * 0.8; P.push([X, Y]); } for (const [u, k, dy] of [[4.4, 'rgba(8,10,10,0.42)', 1.2], [3.4, '#2c1f1f', 0], [2.3, '#50403a', -0.4], [0.9, '#8c7a62', -0.9]]) for (let i = 0; i < 9; i++) { c.strokeStyle = k; c.lineCap = 'round'; c.lineWidth = u * (1 - i / 11); c.beginPath(); c.moveTo(P[i][0], P[i][1] + dy); c.lineTo(P[i + 1][0], P[i + 1][1] + dy); c.stroke(); } }
    // Urwaldstämme, Leuchtpilze und am Fuß breitblättrige Pflanzen im Licht der nächsten Insel
    BAEUME.forEach(([x, y, R, q, f], i) => stell(x, y, 1, c => { oval(c, R * 0.5, R * 0.3, R * 2.6, R * 1.5, SM + '0.5)'); }, () => fest('pzstamm' + i, BS, k => urbaum(k, R, q, f, i + 1, (y + 42) / 0.878))));
    RIESEN.forEach(([x, y, f, R, h], i) => stell(x, y, 1, hutSch(R, h, 0.26), () => fest('pzg' + i, BS, k => gross(k, f, R, h, i + 2))));
    const gruen = (x, y, s, v, art) => stell(x, y, s, schatt(13, 6, 0.34), () => fest((art ? 'pzb' : 'pzf') + v, BS, k => art ? busch(k, v) : farn(k, v)));
    for (const [x, y, s, d, art] of [[40, 96, 0.8, 0, 0], [92, 84, 0.6, 0, 0], [128, 86, 0.6, 0, 0], [176, 98, 0.8, 0, 0], [-16, 104, 0.9, 1, 0], [234, 106, 0.9, 1, 0], [-14, 196, 1, 0, 0], [-20, 226, 0.95, 0, 1], [-14, 254, 1, 0, 0], [-20, 284, 1, 1, 1], [230, 200, 1, 0, 0], [238, 230, 0.95, 0, 1], [231, 258, 1, 0, 0], [239, 288, 1, 1, 1], [20, 312, 1, 0, 0], [44, 326, 0.9, 1, 1], [76, 322, 0.85, 0, 0], [142, 323, 0.85, 0, 0], [174, 326, 0.9, 1, 1], [198, 312, 1, 0, 0]]) gruen(x, y, s, d ? 3 : FZ[zone(x, y)], art);
    for (const [x, y, f, v, s] of [[-14, 152, 'rose', 1, 0.7], [236, 160, 'lime', 0, 0.75], [226, 222, 'lime', 1, 0.7], [-10, 240, 'rose', 0, 0.7], [58, 320, 'rose', 1, 0.75], [160, 319, 'lime', 0, 0.75], [110, 325, 'gold', 0, 0.55]]) stell(x, y, s, schatt(10, 5), () => fest('pzk' + f + v, BS, k => gruppe(k, f, v)));
    // Bemooste Felsbrocken, umgestürzter Stamm, helle Pilzchen und Leuchtrispen
    for (const [x, y, s, i] of [[4, 108, 0.72, 0], [212, 116, 0.7, 1], [-22, 210, 0.9, 1], [240, 214, 0.86, 0], [-6, 270, 0.62, 0], [222, 276, 0.66, 1], [32, 306, 0.8, 1], [186, 304, 0.74, 0], [94, 327, 0.72, 1], [128, 326, 0.58, 0], [58, 92, 0.5, 1], [160, 94, 0.52, 0], [-24, 306, 0.9, 0], [243, 302, 0.9, 1]]) stell(x, y, s, schatt(11, 5.4, 0.5), () => fest('pzs' + i, BS, k => fels(k, i)));
    stell(206, 296, 0.9, schatt(19, 6, 0.5), () => fest('pzliegt', BS, liegend));
    for (const [x, y, s] of [[30, 118, 0.5], [70, 108, 0.42], [186, 122, 0.5], [-8, 176, 0.5], [224, 184, 0.46], [4, 250, 0.5], [216, 246, 0.44], [64, 308, 0.5], [148, 310, 0.46], [12, 292, 0.44], [122, 100, 0.4]]) stell(x, y, s, schatt(8, 4, 0.36), () => fest('pzkgold' + (x > 100 ? 1 : 0), BS, k => gruppe(k, 'gold', x > 100 ? 1 : 0)));
    for (const [x, y, s] of [[204, 134, 1], [236, 244, 1], [184, 320, 1], [80, 104, 0.8], [138, 100, 0.8]]) stell(x, y, s, null, () => fest('pzr' + zone(x, y) + 'rispe', BS, k => rispe(k, zone(x, y))));
    if (klein) { for (const h of C.haz) SW.push(() => put(c, tuempel(h, false), h.x, h.y)); for (const g of C.grass) for (let i = 0; i < 16; i++) stell(g.x + cos(i * 2.4) * g.rx * 0.24 * Math.sqrt(i), g.y + sin(i * 2.4) * g.ry * 0.24 * Math.sqrt(i), 0.9, null, () => halme(FZ[zone(g.x, g.y)], i % 4)); for (const p of C.pads) stell(p.x, p.y, 1, schatt(14, 7), () => fest('pzp', BS, sprung)); for (const p of C.moon) SW.push(() => put(c, fest('pzo5', BS, k => mond(k, 5)), p.x, p.y));
      for (const o of C.obst) { const f = { gshroom: () => riese(BS, farbe(o), 0), puff: () => bovist(BS), hollow: () => stumpf(BS, 0), snapper: () => rosette(BS) }[o.kind]; if (f) stell(o.x, o.y, 1, schatt(12, 6), f); } }
    // Es ist immer dunkel: Der Wald ringsum versinkt, nur die Lichtinseln leuchten
    const nacht = a => { c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'multiply'; c.translate(EX, EY - 6); c.scale(1, 1.2); c.fillStyle = rad(c, 0, 0, 0, 0, 0, 190, [0, '#ffffff'], [0.45, '#e8ecff'], [0.7, '#98a0d0'], [1, '#444c8c']); c.fillRect(-220, -220, 440, 440); c.restore(); };
    for (const f of SW) f(); nacht(1); schein(c, 108, 40, 60, '#48b4ff', 0.9, 70); schein(c, 108, 72, 44, '#a0e4ff', 0.4, 22);
    for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    nacht(0.3); c.fillStyle = lin(c, 0, V.y, 0, V.y + 74, [0, 'rgba(8,12,38,0.94)'], [0.35, 'rgba(8,12,38,0.6)'], [1, 'rgba(8,12,38,0)']); c.fillRect(V.x, V.y, V.w, 74);
    for (const [x, y, q, f, a] of INSEL) schein(c, x, y, q, HUT[f].glow, a * 0.62, q * 0.8);
    for (const [x, y, f, R, h] of RIESEN) { schein(c, x, y - h * 0.86, R * 2.1, HUT[f].glow, 0.3); schein(c, x, y + 3, R * 2.6, HUT[f].glow, 0.34, R * 1.4); }
    vignette(c, V, '#060a2c', 0.24);
  });

  // ======== Flächen ========
  // Tümpel: Uferwall, leuchtendes Wasser, Steine, Seerosen
  const tuempel = (h, eis) => spr('pzt' + h.x + eis, h.rx * 2 + 30, h.ry * 2 + 30, h.rx + 15, h.ry + 15, c => {
    const rx = h.rx, ry = h.ry, S = k => { c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, w = 1 + 0.06 * sin(a * 3 + h.x) + 0.035 * sin(a * 7); c.lineTo(cos(a) * rx * w * k, sin(a) * ry * w * k); } c.closePath(); }, r = rng(h.x);
    mist(c, 1, 1, rx * 1.4, ry * 1.6, '#0a1c3c', 0.6); S(1.1); c.fillStyle = '#41582a'; c.fill(); S(1.05); c.fillStyle = '#1c1c18'; c.fill(); c.save(); S(1); c.clip();
    if (eis) { c.fillStyle = lin(c, -rx, -ry, rx, ry, [0, '#f0fbff'], [0.5, '#9cd4ec'], [1, '#5490b8']); c.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4); for (let i = 0; i < 7; i++) { let x = (r() - 0.5) * rx, y = (r() - 0.5) * ry, a = r() * 6; const L = [x, y]; for (let j = 0; j < 5; j++) { a += r() - 0.5; x += cos(a) * 4; y += sin(a) * 2.4; L.push(x, y); } line(c, 'rgba(255,255,255,0.8)', 0.6, ...L); } }
    else { const P = hexes(['#0c2230', '#16485a', '#2a7c88', '#70b8b4', '#e0f4ec']), q = cells(fl(h.x)); field(c, -rx * 1.1, -ry * 1.1, rx * 2.2, ry * 2.2, 0.4, (x, y) => { const d = hyp(x / rx, y / ry), n = rausch(x / 9 + h.x, y / 5), [e] = q(x / 7 + n, y / 4.4 + n); return ramp(P, 0.62 - d * d * 0.34 + (n - 0.5) * 0.3 + cl(1 - e / 0.12) * 0.16 - cl(-y / ry - 0.5) * 0.5); }); }
    c.restore(); S(0.985); c.strokeStyle = eis ? 'rgba(255,255,255,0.8)' : 'rgba(190,230,220,0.45)'; c.lineWidth = 0.7; c.stroke();
    if (!eis) for (const [x, y, s] of [[-rx * 0.5, ry * 0.25, 3.6], [-rx * 0.3, ry * 0.5, 2.5], [rx * 0.45, -ry * 0.3, 3.1]]) { oval(c, x + 0.6, y + 0.9, s, s * 0.7, 'rgba(6,20,60,0.5)'); c.fillStyle = lin(c, x - s, y - s, x + s, y + s, [0, '#7ce4a0'], [1, '#1c7c70']); c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, s, s * 0.7, 0, 0.5, TAU - 0.1); c.fill(); if (s > 3.3) { for (const [m, R, k] of [[8, 2.7, '#c884f4'], [7, 1.9, '#ecc0ff'], [5, 1.1, '#ffffff']]) for (let i = 0; i < m; i++) lf(c, x, y - 0.6, R, i / m * TAU + R, 0.8, k); oval(c, x, y - 0.7, 0.6, 0.45, '#ffe27c'); } }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.4; if (i % 3 !== 1) put(c, fest('pzs' + i % 2, K_S(c), k => fels(k, i % 2)), cos(a) * rx * 1.07, sin(a) * ry * 1.12 + 1, 0.24 + r() * 0.12, 0.24 + r() * 0.1); else K.BIOM.bueschel(c, cos(a) * rx * 1.1, sin(a) * ry * 1.14 + 1, 5, r, HALM); }
  });
  const K_S = c => Math.max(2, Math.min(6, Math.round(c.getTransform().a))) || 4;
  const teich = (g, c, h, t) => {
    const st = h.st; put(c, tuempel(h, st === 'ice'), h.x, h.y); if (st === 'ice') return;
    for (let i = 0; i < 3; i++) { const q = up(t) * 0.42 + i / 3, p = fr(q), n = fl(q); ring(c, h.x + (h1(n, i) - 0.5) * h.rx, h.y + (h1(n, i + 5) - 0.5) * h.ry * 0.8, 1.5 + p * 8, 1 + p * 5.2, 'rgba(228,255,248,' + (0.55 * (1 - p)).toFixed(2) + ')', 0.5); }
    for (let i = 0; i < 4; i++) { const p = fr(up(t) * 0.2 + i / 4); glow(c, h.x + sin(i * 2.4 + t * 0.3) * h.rx * 0.7, h.y + cos(i * 1.7) * h.ry * 0.5 - p * 14, 2.4, '#a8fff0', 0.8 * sin(p * PI)); }
    if (st === 'charged') for (let i = 0; i < 4; i++) { const a = h1(fl(up(t) * 14), i) * TAU, b = h1(i, fl(up(t) * 14)) - 0.5; bolt(c, h.x + cos(a) * h.rx * 0.85, h.y + sin(a) * h.ry * 0.85, h.x + b * h.rx, h.y - b * h.ry); }
    if (st === 'steam') for (let i = 0; i < 6; i++) { const p = fr(up(t) * 0.55 + i / 6); mist(c, h.x + sin(i * 2.1 + t) * h.rx * 0.6, h.y - p * 20, 8 + p * 9, 5 + p * 6, '#e4f2f6', 0.42 * sin(p * PI)); }
  };
  // hohes Gras: dichte Halme wie im Drachenhain, je nach Lichtinsel getönt
  const GRAS = [['#1a2a18', '#2e4622', '#4c6a2e', '#7d9442', '#c0c874'], ['#14262a', '#204240', '#386860', '#6a9c94', '#b4d8d0'], ['#1c2618', '#384222', '#626a34', '#a09252', '#dcc08c']], halme = (z, v) => spr('pzgr' + z + v, 26, 24, 13, 20, c => clump(c, GRAS[z], v * 7 + 3));
  const wuchs = (g, c, q, t) => { const Z0 = FZ[zone(q.x, q.y)];
    const pts = q._p || (q._p = Array.from({ length: 26 }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 26) * 0.94; return [q.x + cos(a) * q.rx * d, q.y + sin(a) * q.ry * d + 2, i % 4, 0.86 + h1(i, 4) * 0.3]; }).sort((a, b) => a[1] - b[1])), bild = v => halme(Z0, v); mist(c, q.x + 3, q.y + 3, q.rx * 1.2, q.ry * 1.3, '#0a100c', 0.6);
    if (q.st === 'ash') { mist(c, q.x, q.y, q.rx * 1.25, q.ry * 1.25, '#0a0c14', 0.8); const r = rng(q.x); for (const [x, y] of pts) for (let j = 0; j < 4; j++) lf(c, x, y, 4 + r() * 4, -PI / 2 + (r() - 0.5) * 1.8, 0.7, j % 2 ? '#2e2c38' : '#16141e'); for (let i = 0; i < 4; i++) glow(c, pts[i * 6][0], pts[i * 6][1], 3, '#ff6a2a', 0.3 + 0.3 * sin(t * 3 + i * 2)); return; }
    const w = g.windy ? 2.4 : 1, ruhig = pts.filter((_, i) => g.lite || i % 2 === 0); put(c, spr('pzw' + q.x + ',' + q.y + !!g.lite, q.rx * 2 + 50, q.ry * 2 + 50, q.rx + 25, q.ry + 28, c => { for (const [x, y, v, s] of ruhig) put(c, bild(v), x - q.x, y - q.y, s, s); }), q.x, q.y); // jeder zweite Busch steht still und steckt in einem gemeinsamen Bild
    if (!g.lite) pts.forEach(([x, y, v, s], j) => { if (j % 2) put(c, bild(v), x, y, s, s, sin(t * 1.5 + x * 0.21) * 0.045 * w); });
    if (q.st !== 'burn') { for (let i = 0; i < 4; i++) { const p = fr(up(t) * 0.25 + i / 4); glow(c, pts[i * 6][0] + sin(t + i) * 3, pts[i * 6][1] - 5 - p * 13, 2.3, '#c4ffd4', 0.75 * sin(p * PI)); } return; }
    const k = Math.min(1, (t - q.t0) / 0.6); mist(c, q.x, q.y, q.rx * 1.2, q.ry * 1.3, '#2a0c06', 0.6 * k); for (let i = 0; i < 10; i++) flame(c, q.x + (pts[i * 2][0] - q.x) * k, q.y + (pts[i * 2][1] - q.y) * k, 13 + h1(i, 7) * 8, t + i * 0.37);
    if (Math.random() < 0.6) g.part(q.x + (Math.random() - 0.5) * q.rx * 1.6, q.y - 8, (Math.random() - 0.5) * 8, -22 - Math.random() * 18, 1, Math.random() < 0.6 ? '#ffb02e' : '#ff6a1f', 1, 0, true);
  };
  // Hexenring (Tor): kleine Pilze im Kreis um einen Lichtwirbel
  const hexe = (k, vorn) => { const b = new Bau(52, 44, 26, 26, k), n = 11, F = ['blau', 'rose', 'lime']; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, z = sin(a) * 16; if (z >= 0 !== vorn) continue; const h = 4 + (i % 2) * 1.6, R = 2.9 + (i % 3) * 0.5; stiel(b, cos(a) * 17, z, cos(a) * 17, z, h, 0.9, 0); hut(b, cos(a) * 17, h, z, R, R * 0.8, 2 + (i % 3) * 3, { seed: i + 1 }); } return b.bild([...SF, ...F.flatMap(f => matt(HUT[f]))], 3); };
  const wirbel = () => spr('pzx', 40, 40, 20, 20, c => { for (let k = 0; k < 3; k++) for (let i = 0; i < 46; i++) { const q = i / 46, a = k * TAU / 3 + q * 4.6, d = 1 + q * 13; glow(c, cos(a) * d, sin(a) * d, 2.6 - q * 0.9, k === 1 ? '#ff9cf0' : k ? '#8affe8' : '#c89aff', 0.55 * (1 - q * 0.7)); } });
  const tor = (g, c, [x, y], t) => { oval(c, x, y, 14.6, 10.4, rad(c, x, y, 0, x, y, 14.6, [0, '#1a0c4c'], [0.7, '#2c1670'], [1, 'rgba(40,24,110,0)'])); put(c, fest('pzh0', sk(g), k => hexe(k, false)), x, y); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(1, 0.7); c.rotate(t * 1.7); c.drawImage(wirbel().cv, -20, -20, 40, 40); c.restore(); put(c, fest('pzh1', sk(g), k => hexe(k, true)), x, y); for (let i = 0; i < 4; i++) { const q = fr(up(t) * 0.5 + i / 4); glow(c, x + sin(i * 2 + t) * 9, y - q * 18, 2.4, i % 2 ? '#ffb0f4' : '#a8fff0', sin(q * PI)); } };
  const feder = (g, c, p, t) => { const d = t - p.t0, da = d > 2.5, k = d < 1.2 ? Math.exp(-4.2 * d) * cos(d * 19) * 0.55 : 0, br = da ? sin(t * 3 + p.x) * 0.025 : 0; oval(c, p.x + 3, p.y + 2.4, 16, 10, SM + '0.42)'); al(c, da ? 1 : 0.86, () => put(c, fest('pzp', sk(g), sprung), p.x, p.y, 1 + k * 0.34 - br, 1 - k + br)); if (da) { const q = fr(up(t) * 0.8 + p.x); ring(c, p.x, p.y, 16 + q * 6, 11.4 + q * 4.4, A('#ffe28a', Math.round((1 - q) * 50) / 100), 0.6); } };
  const blume = (g, c, m, t) => {
    const d = t - m.t0, w = m.st === 'wilt', q = m.st === 'open' ? ease(cl(d / 0.7)) : w ? 0 : 1 - ease(cl(d / 0.8)), j = Math.round(q * MB), br = 1 + sin(t * 1.8 + m.x) * 0.02; oval(c, m.x + 2, m.y + 2, 13 + q * 7, 8 + q * 5, SM + '0.36)');
    if (q < 0.7 && !w) glow(c, m.x, m.y - 6, 16, '#8a9cff', 0.4 + 0.15 * sin(t * 2 + m.y)); put(c, fest('pzo' + (w ? 'w' : j), sk(g), k => mond(k, w ? 0 : j, w)), m.x, m.y, br, br, w ? 0.12 : 0); if (q > 0.3) glow(c, m.x, m.y - 4, 7, '#ffe08a', 0.7 * q);
    if (m.st === 'open') { c.setLineDash([2.4, 3]); c.lineDashOffset = -t * 6; ring(c, m.x, m.y, m.r, m.r * 0.75, A('#cfe0ff', 0.55), 0.5); c.setLineDash([]); for (let i = 0; i < 8; i++) { const p = fr(up(t) * 0.4 + i / 8), a = i * 2.4; glow(c, m.x + cos(a) * (6 + i * 1.5) + sin(t * 2 + i) * 2, m.y + sin(a) * 7 - p * 24, 3, i % 3 ? '#cfe0ff' : '#b0ffcf', sin(p * PI)); } }
  };

  // ======== Objekte ========
  const bildR = (g, f, st) => fest('pzr' + f + st, sk(g), k => riese(k, f, st));
  ersetze(ID, {
    gshroom(g, c, o, x, y, t) { const f = farbe(o), st = o.hitT === null && o.hp === 1 ? 0 : stufe(o), p = 0.5 + 0.5 * sin(t * 1.6 + o.y); put(c, bildR(g, f, st), x, y, 1, 1, wiegen(g, o, t) * 0.022); schein(c, x + 1, y - 33, 28, HUT[f].glow, 0.2 + 0.08 * p + 0.3 * ((g.pilzH && g.pilzH.get(o.key)) || 0), 20); if (Math.random() < 0.05) g.part(x + (Math.random() - 0.5) * 26, y - 20, (Math.random() - 0.5) * 5, 5, 1.6, HUT[f].L[1], 1); return 46; },
    puff(g, c, o, x, y, t) { const heiss = o.hp < o.maxHp * 0.6, s = (o.small ? 0.72 : 1) * (1 + sin(t * (heiss ? 9 : 2.2) + o.x) * (heiss ? 0.07 : 0.03)); put(c, fest('pzv', sk(g), bovist), x, y, s, s); glow(c, x, y - 12 * s, heiss ? 10 : 6, '#ffe08a', heiss ? 0.9 : 0.6); const q = fr(up(t) * 0.5 + h1(o.x)); glow(c, x + sin(t * 2 + o.x) * 2, y - 13 * s - q * 12, 2.6, '#ffd0f4', 0.9 * sin(q * PI)); return 20; },
    snapper(g, c, o, x, y, t) { // Kopf schnellt zum Opfer: ausholen, zubeißen, zurück
      const f = o.tg, d = o.actT != null ? t - o.actT : 9, an = d < 0.95 && f, q = an ? (d < 0.32 ? -0.35 * d / 0.32 : d < 0.5 ? -0.35 + 1.35 * ((d - 0.32) / 0.18) : 1 - ease(cl((d - 0.56) / 0.39))) : 0, dir = f && an ? Math.sign(f.x - x) || 1 : sin(t * 0.45 + o.x) >= 0 ? 1 : -1;
      const ix = x + dir * (4 + sin(t * 1.5) * 1.5), iy = y - 25 + sin(t * 1.9 + o.x) * 1.6, L = f && an ? Math.max(1, hyp(f.x - ix, f.y - 12 - iy)) : 1, rc = Math.min(1, 46 / L), hx = ix + (an ? (f.x - ix) * q * rc : 0), hy = iy + (an ? (f.y - 14 - iy) * q * rc : 0), auf = an ? (d < 0.5 ? 0.3 + 0.75 * cl(d / 0.32) : 0.04) : 0.24 + 0.1 * sin(t * 2.3 + o.y);
      put(c, fest('pzn', sk(g), rosette), x, y); c.lineCap = 'round'; for (const [w, k, e] of [[5, '#0a3040', 0], [4, '#1a7058', -0.2], [2.2, '#48b46c', -0.8], [0.8, '#c0f49c', -1.3]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(x + e, y - 1); c.bezierCurveTo(x - dir * 10 + e, y - 9, x - dir * 7 + e, hy + 1, hx - dir * 4 + e, hy + 1); c.stroke(); }
      const w = an && q > 0 ? Math.atan2(f.y - 12 - hy, abs(f.x - hx) + 6) * 0.6 : 0; c.save(); c.translate(hx - dir * 6, hy); c.scale(dir, 1); c.rotate(w); for (const oben of [false, true]) { c.save(); c.rotate((oben ? -1 : 1) * auf); put(c, fest('pzj' + oben, sk(g), k => kiefer(k, oben)), 0, 0); c.restore(); if (!oben) glow(c, 9, 0, 10, '#ffb060', 0.7 * auf + 0.1); } c.restore(); return 32; },
    hollow(g, c, o, x, y, t) { const st = stufe(o); put(c, fest('pzu' + st, sk(g), k => stumpf(k, st)), x, y); glow(c, x, y - 7, 18, '#ffc860', 0.34 + 0.12 * sin(t * 2.6)); const q = fr(up(t) * 0.5); glow(c, x + sin(t * 3) * 5, y - 10 - q * 16, 2.6, '#fff0b0', sin(q * PI)); geheim(c, x, y - 14, t); return 40; },
    tree(g, c, o, x, y, t) { const st = stufe(o); put(c, fest('pzy' + st, sk(g), k => baum(k, st)), x, y, 1, 1, wiegen(g, o, t) * 0.02); return 48; } // aus der Attacke Urwald: Leuchtbaum
  });
  K.WARM[ID] = S => { const L = [], da = new Set(), m = (key, fn) => da.has(key) || (da.add(key), L.push(() => modell(key, S, fn, true))); for (const o of C.obst) if (o.kind === 'gshroom') { const f = farbe(o); m('pzr' + f + 0, k => riese(k, f, 0)); } for (let j = 0; j <= MB; j++) m('pzo' + j, k => mond(k, j)); m('pzv', bovist); m('pzp', sprung); m('pzn', rosette); m('pzu0', k => stumpf(k, 0)); for (const b of [false, true]) { m('pzj' + b, k => kiefer(k, b)); m('pzh' + (b ? 1 : 0), k => hexe(k, b)); } return L; };
  K.LI[ID] = [[108, 62, 52, '#4cb4ff', 0.3], ...RIESEN.slice(2).map(([x, y, f, R, h]) => [x, y - h * 0.5, R * 2.4, HUT[f].glow, 0.24])];

  // Fortsetzung über dem oberen Bildschirmrand ohne Pilze, sie stünden dort auf dem Kopf: weicher, dunkler Waldboden
  let RB = null; (K.RAND = K.RAND || {})[ID] = a => { if (RB && RB.von === a.bg) return RB; const V = a.view, mal = ohne => { const cv = document.createElement('canvas'); cv.width = a.bg.width; cv.height = a.bg.height; const c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); if (ohne) { c.scale(cv.width / V.w, cv.height / V.h); c.translate(-V.x, -V.y); c.fillStyle = lin(c, 0, V.y, 0, 100, [0, 'rgba(8,12,38,0)'], [0.2, 'rgba(8,12,38,0.96)'], [0.8, 'rgba(8,12,38,0.96)'], [1, 'rgba(8,12,38,0)']); c.fillRect(V.x, V.y, V.w, V.h); } return cv; }; RB = mal(false); RB.spiegel = mal(true); RB.von = a.bg; return RB; };

  // ======== unter den Karten ========
  const HALO = { puff: (o, t) => { const h = o.hp < o.maxHp * 0.6; return [7, o.small ? 15 : 21, '#ff9ce0', 0.26 + (h ? 0.25 : 0.08) * sin(t * (h ? 9 : 2.2) + o.x)]; }, snapper: () => [16, 25, '#ff5a9a', 0.18], hollow: (o, t) => [6, 28, '#ffc860', 0.32 + 0.1 * sin(t * 2.6)], tree: () => [24, 30, '#7ce83c', 0.18] };
  const lichter = (g, c, t) => {
    const E = g.sim.env, hell = g.sporeT && t - g.sporeT < 2.6 ? sin((t - g.sporeT) / 2.6 * PI) : 0, dt = cl(t - (g.pilzT || 0), 0, 0.1), M = g.pilzH || (g.pilzH = new Map()), wer = g.sim.alive(); g.pilzT = t; // beim Sporenregen leuchtet der Wald auf
    K.LI[ID].forEach(([x, y, r, k, a], i) => schein(c, x, y, r * (1 + hell * 0.25), k, a * (0.75 + 0.35 * sin(t * 1.1 + i * 1.7)) + hell * 0.25));
    // Riesenpilze: Wer nah herankommt, lässt sie heller und weiter leuchten
    for (const o of g.sim.rocks) if (o.kind === 'gshroom' && o.hp > 0) { const h = (M.get(o.key) || 0) + ((wer.some(f => hyp(f.x - o.x, (f.y - o.y) * 1.2) < 44) ? 1 : 0) - (M.get(o.key) || 0)) * (1 - Math.exp(-dt * 4)); M.set(o.key, h); schein(c, o.x, o.y + 4, 46 + h * 22, HUT[farbe(o)].glow, 0.3 + h * 0.34, 32 + h * 15); }
    for (const h of E.haz) if (h.st !== 'ice') glow(c, h.x, h.y, h.rx * 1.8, h.st === 'charged' ? '#ffe14d' : '#3cf0dc', 0.26 + 0.05 * sin(t * 1.3 + h.x) + (h.st === 'charged' ? 0.25 : 0), h.ry * 2.2);
    for (const p of C.ports) for (const [x, y] of [p.a, p.b]) glow(c, x, y - 2, 25, '#b07aff', 0.34 + 0.08 * sin(t * 2 + x), 19); for (const p of E.pads) glow(c, p.x, p.y - 3, 27, '#ffb040', t - p.t0 > 2.5 ? 0.3 + 0.1 * sin(t * 3 + p.x) : 0.1, 20);
    for (const m of E.moon) { const d = t - m.t0, q = m.st === 'open' ? cl(d / 0.7) : m.st === 'bud' ? 1 - cl(d / 0.8) : 0; if (q > 0) glow(c, m.x, m.y - 2, 40 * q, '#a8c8ff', (0.4 + 0.08 * sin(t * 2.4)) * q, 28 * q); }
    for (const q of E.grass) if (q.st === 'burn') glow(c, q.x, q.y - 5, q.rx * 1.7, '#ff7a2a', 0.45 * cl((t - q.t0) / 0.6), q.ry * 2.6);
    for (const o of g.sim.rocks) if (o.hp > 0 && HALO[o.kind]) { const [dy, r, k, a] = HALO[o.kind](o, t); glow(c, o.x, o.y - dy, r, k, a); if (o.burn && t - o.burn < 6) glow(c, o.x, o.y - 18, 38, '#ff7a2a', 0.45); }
  };
  const OS = { gshroom: hutSch(16.6, 32, 0.4), puff: schatt(12, 6.4), snapper: schatt(14, 8, 0.36), hollow: schatt(18, 12, 0.46), tree: hutSch(17, 28, 0.4) };
  function umgebung(g, c, t) {
    for (const o of g.sim.arena.obst) if (o.kind === 'gshroom' && g.sim.lost && [...g.sim.lost].includes(o.key) && !g.sim.rocks.some(q => q.key === o.key && q.hp > 0)) put(c, bildR(g, farbe(o), 2), o.x, o.y); // Stumpf
    for (const o of g.sim.rocks) if (o.hp > 0 && OS[o.kind]) { c.save(); c.translate(o.x, o.y); if (o.small) c.scale(0.72, 0.72); OS[o.kind](c); c.restore(); }
  }
  H.under = (g, t) => {
    const E = g.sim.env, V = g.view; g.windy = !!E.gust; g.burnOver = null; K.tick(g); neu();
    K.smooth(g, c => {
      K.lightLayer(g, V, l => lichter(g, l, t)); for (const h of E.haz) teich(g, c, h, t); for (const p of C.ports) { tor(g, c, p.a, t); tor(g, c, p.b, t); } umgebung(g, c, t);
      for (const m of E.moon) blume(g, c, m, t); for (const q of E.grass) wuchs(g, c, q, t); for (const p of E.pads) feder(g, c, p, t);
      for (const q of E.clouds) { const k = cl(Math.min((t - q.t0) / 0.4, (q.until - t) / 0.7)), [a, b] = q.kind === 'sleep' ? ['#ffb0ec', '#8a6aff'] : ['#8ae05a', '#2a7a3a']; for (let i = 0; i < 7; i++) mist(c, q.x + cos(i * 0.9 + t * 0.6) * q.r * 0.52, q.y - 5 + sin(i * 1.4 + t * 0.5) * q.r * 0.34, q.r * 0.66, q.r * 0.44, i % 2 ? a : b, 0.4 * k); for (let i = 0; i < 9; i++) { const p = fr(up(t) * 0.4 + i / 9); glow(c, q.x + cos(i * 2.4) * q.r * 0.8, q.y + sin(i * 2.4) * q.r * 0.5 - p * 14, 2.6, '#ffe0fa', k * sin(p * PI)); } }
      for (const d of E.danger) { const k = cl((t - d.t0) / (d.t1 - d.t0)), ry = d.r * 0.75, w = d.kind === 'spore' ? '#ff5ac8' : '#ff4a3a'; oval(c, d.x, d.y, d.r, ry, A(w, 0.16)); oval(c, d.x, d.y, d.r * k, ry * k, A(w, 0.3)); ring(c, d.x, d.y, d.r, ry, fl(up(t) * 12) % 2 ? '#ffffff' : w, 0.9); }
    });
  };
  // Halme vor der unteren Kartenkante
  const grasAlt = H.grassOver; H.grassOver = (g, x, yb, w, t, seed) => { if (g.sim.arenaId !== ID) return grasAlt(g, x, yb, w, t, seed); K.smooth(g, c => { const z = FZ[zone(x + w / 2, yb)]; for (let i = 0; i < 7; i++) { const q = (i + 0.5) / 7; put(c, halme(z, (i + (seed || 0)) % 4), x + q * w, yb + 4, (i % 2 ? 1 : -1) * 0.72, 0.72, sin(t * 2 + i + (seed || 0)) * 0.08); } }); };

  // ======== über den Karten: schwebende Sporen, feiner Dunst ========
  const SP = Array.from({ length: 14 }, (_, i) => ({ x: h1(i, 1), y: h1(i, 2), a: 5 + h1(i, 3) * 12, v: 0.2 + h1(i, 4) * 0.4, p: h1(i, 5) * TAU, k: ['#ffd0ec', '#e0ffb8', '#c0e8ff'][i % 3], s: 2.4 + h1(i, 6) * 2.6 }));
  K.OBER[ID] = (g, c, t, V) => { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (g.lite ? 2 : 5); i++) mist(c, V.x - 70 + (up(t) * (4 + i * 1.4) + i * 96) % (V.w + 140), 96 + i * 56, 74, 15, ['#2c4a58', '#4a2c40', '#38482c'][i % 3], 0.24); c.restore(); for (const f of g.lite ? SP.slice(0, 10) : SP) { const q = fr(f.y + up(t) * 0.012), x = V.x + f.x * V.w + sin(t * f.v + f.p) * f.a, y = V.y + V.h - q * V.h, b = sin(t * (1 + f.v) + f.p * 3); if (b > -0.4) glow(c, x, y, f.s * 2, f.k, (b + 0.4) * 0.5 * Math.min(1, q * 8, (1 - q) * 8)); } };
})(typeof self !== 'undefined' ? self : this);
