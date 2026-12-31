// Leuchtpilzwald (neu gemalt): Lichtung tief im Wald, steil von oben gesehen. Hinten steht der uralte Mutterpilz, sein leuchtendes Geflecht läuft durch den Boden zu Sprungpilzen, Mondblumen und Tümpeln.
// Gleicher Stil wie Waldlichtung und Inselroute: gerechneter Boden mit Licht und Schatten, alle Pilze und Pflanzen als kleine 3D-Modelle. Keine Tiere (Wunsch von Jan). Regeln in arenas.js.
// Ideen, nichts kopiert: Leuchtseen und Hexenringe wie im „Phosphor Forest“ (Kokoro Reflections), getrennte Leucht-Ebene wie in „Mycelium“ (Val_DeMar, beide itch.io), Pilzgeflecht im Waldboden, das Bäume verbindet („Wood Wide Web“).
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, ease, lin, rad, oval, glow, mist, spr, put, al, flame, bolt } = K;
  const D = root.ArenaHD2, { field, hexes, ramp, cells, vignette, arena, lf } = D, { line, ring } = K.DORF, { Bau: Bau0, brocken, streu, modell, neu } = K.BAU;
  const { WALD, karte, rausch, kurve, fest, ersetze, stufe, sk, wiegen, geheim } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'mycel', C = ARENAS[ID], [EX, EY, RX, RY] = C.feet.e, SM = 'rgba(6,10,40,';

  // ======== 3D-Maler: Blick steil von oben (45 Grad), dazu Ellipsoide mit freier Lage ========
  class Bau extends Bau0 {
    constructor(w, h, ox, oy, k, yaw = 0, kipp = 0.78) { super(w, h, ox, oy, k, yaw); this.kt = cos(kipp); this.st = sin(kipp); }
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
  const MOOS = ['#0b2440', '#114a54', '#1c7266', '#46a478', '#a4e09c'], WALDB = ['#0a1838', '#10304e', '#185260', '#2c7a72', '#68b492'], ERDE = ['#1a1636', '#32264c', '#54405f', '#806680', '#b89cac'], SAMT = ['#141e50', '#24407a', '#38689c', '#64a0b8', '#b0e4d8'];
  const HUT = {
    violet: { P: ['#2a1064', '#5426a4', '#8c48dc', '#c486fa', '#f4d4ff'], T: ['#e8b8ff', '#f8dcff', '#fff4ff'], L: ['#a840f0', '#e080ff', '#ffd4ff'], glow: '#b468ff' },
    cyan: { P: ['#0a2c64', '#10609c', '#1ca4c0', '#62e0d8', '#dcfff4'], T: ['#98f8ec', '#d4fff4', '#ffffff'], L: ['#18b4c8', '#5cf4e0', '#dcfff8'], glow: '#48f0dc' },
    rose: { P: ['#5a0c50', '#a01e70', '#e44c8c', '#ff94ac', '#ffe4dc'], T: ['#ffc8b8', '#ffe8d4', '#fffaf0'], L: ['#f05088', '#ff98a4', '#ffe4d0'], glow: '#ff70a8' },
    amber: { P: ['#6a200c', '#b4501a', '#f0922c', '#ffcc58', '#fff4bc'], T: ['#fff0b8', '#fffbe0', '#ffffff'], L: ['#ff9a20', '#ffd050', '#fff4b8'], glow: '#ffb040' },
    fern: { P: ['#0e1c4c', '#183c70', '#22628a', '#3e90a0', '#88ccc0'], T: ['#3e98a8', '#68c0c0', '#a4e4d8'], L: ['#2478a0', '#48b0bc', '#90e0d8'], glow: '#3ca4c4' } // weiter weg: im Dunst
  };
  const STIEL = ['#3a3068', '#7464a0', '#b8a4cc', '#ece0ee', '#ffffff'], STIELG = ['#8a5a9c', '#d49cc0', '#ffd8c4', '#fff0d8', '#ffffff'], GOLD = ['#c85a10', '#ff9c28', '#ffd05c', '#fff0ac', '#ffffff'];
  const FARN = [['#0a3a48', '#107060', '#26a878', '#74e4a0', '#e4ffd0'], ['#0c3058', '#14607c', '#24989c', '#6cdcc8', '#dcfff4'], ['#103c3c', '#1e7050', '#48a858', '#a0e078', '#f0ffc0'], ['#061434', '#0a2248', '#103a5a', '#1c5a70', '#3c8a94']], RINDE = ['#1c1234', '#40284c', '#6c4860', '#a07880', '#dcb8ac'], STEIN = ['#141c40', '#2c3c60', '#4c6484', '#7c9cb0', '#c4e0e0'], HALM = ['#125a5c', '#1f8468', '#46b47c', '#90e29a'];
  const farbe = o => ['violet', 'cyan', 'rose'][abs(Math.round(o.x * 3 + o.y)) % 3];

  // ======== Modelle ========
  // Tupfen auf dem Hut: Richtungen mit Größe, gut verteilt
  const TU = {}, tupfen = (seed, n, g) => TU[seed + '|' + n] || (TU[seed + '|' + n] = (() => { const r = rng(seed * 31 + 7), L = [[0.1, 0.99, 0.06, g * 1.25]]; for (let k = 0; L.length < n && k < 500; k++) { const h = 0.16 + 0.76 * r(), a = r() * TAU, s = Math.sqrt(1 - h * h), q = g * (0.5 + r() * 0.75), p = [cos(a) * s, h, sin(a) * s, q]; if (L.every(e => hyp(e[0] - p[0], e[1] - p[1], e[2] - p[2]) > (e[3] + q) * 1.3)) L.push(p); } return L; })());
  // Hut: gewölbt, Rand leicht eingerollt und gewellt; Farben ab f: Hut, Tupfen, Leuchtsaum. st 1 = rissig
  const hut = (b, x, y, z, R, Hh, f, { seed = 1, n = 12, g = 0.17, lx = 0, lz = 0, st = 0, welle = 7 } = {}) => {
    const T = tupfen(seed, n, g), l = hyp(lx, 1, lz), V = [lx / l * Hh, Hh / l, lz / l * Hh], q1 = hyp(1, lx), U = [R / q1, -lx * R / q1, 0], W0 = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], w1 = -R / hyp(...W0), W = W0.map(v => v * w1);
    b.ei(x, y, z, U, V, W, (p, h, r, innen, o) => {
      const a = Math.atan2(r, p), saum = -0.16 + 0.05 * sin(a * welle + seed) + 0.03 * sin(a * (welle * 2 + 1)); if (h < saum) return false; if (innen) { o.f = f + 2; o.v = -0.2; return; }
      if (h < saum + 0.09) { o.f = f + 2; o.v = 0.04; return; }
      if (st) { const e = abs(fr(a / TAU * 5 + 0.09 * sin(h * 15) + 0.05 * sin(h * 37)) - 0.5); if (e < 0.022 + 0.03 * (1 - h) && h < 0.93) { o.f = f + 2; o.v = -0.3; return; } }
      for (const e of T) { const d = hyp(p - e[0], h - e[1], r - e[2]); if (d < e[3]) { o.f = f + 1; o.v = -0.12 - (d / e[3]) ** 3 * 0.2; return; } if (d < e[3] * 1.24) { o.f = f; o.v = -0.14; return; } }
      o.f = f; o.v = 0.02 + (h - 0.5) * 0.1 + 0.05 * sin(a * 26 + 2 * sin(h * 5)) * (1 - h) + cl((0.42 - h) / 0.5) ** 1.6 * 0.4; // zum Rand hin scheint das Licht durch
    });
  };
  // Stiel: unten knollig, nach oben wärmer beschienen, mit Manschette. Farben f: Stiel, f + 1: beleuchtet
  const stiel = (b, x, z, x1, z1, h, r, f, rock = 1) => { const at = q => [x + (x1 - x) * q * q, h * q, z + (z1 - z) * q * q], n = Math.max(10, Math.round(h / r * 7)); for (let i = 0; i <= n; i++) { const q = i / n; b.kugel(...at(q), r * (1.55 - 0.75 * Math.min(1, q * 2.4) + 0.12 * q), q > 0.42 ? f + 1 : f, q > 0.42 ? -0.16 + (q - 0.42) * 0.3 : -0.1 + q * 0.3); } if (rock) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, p = at(0.62), m = i % 2 ? 1.9 : 1.6; b.kette([[p[0] + cos(a) * r * 0.8, p[1], p[2] + sin(a) * r * 0.8, r * 0.3], [p[0] + cos(a) * r * m, p[1] - r * 1.05, p[2] + sin(a) * r * m, r * 0.2]], f, 0.12, 0.6); } };
  const matt = H => [{ P: H.P, rau: 0.05 }, { P: H.T, glut: true }, { P: H.L, glut: true }], SF = [{ P: STIEL, rau: 0.12 }, { P: STIELG, rau: 0.08 }];
  // kleiner Pilz auf fester Farbe ab f (0/1 Stiel)
  const klein3 = (b, x, z, h, R, f, seed, lx = 0, lz = 0) => { stiel(b, x, z, x + lx * h * 0.5, z + lz * h * 0.5, h, R * 0.26, 0, 0); hut(b, x + lx * h * 0.5, h, z + lz * h * 0.5, R, R * 0.68, f, { seed, n: 6, g: 0.22, lx: lx * 0.6, lz: lz * 0.6, welle: 5 }); };
  // Riesenpilz (kippt um wie ein Baum), st 1 = angeschlagen, 2 = Stumpf
  const riese = (k, key, st) => { const b = new Bau(60, 66, 30, 56, k); if (st === 2) { stiel(b, 0, 0, 0, 0, 7, 3.6, 0, 0); b.ei(0, 8, 0, [3.4, 0, 0], [0, 1, 0], [0, 0, 3.4], (p, h, r, i, o) => { o.f = 1; o.v = 0.05 - 0.16 * (fr(hyp(p, r) * 2.4) > 0.6 ? 1 : 0); }); return b.bild(SF, 5); }
    stiel(b, 0, 0, 1.4, 0, 38, 3.7, 0); klein3(b, -9.5, 3.4, 8, 4.8, 2, 4, -0.3, 0.1); klein3(b, 8.6, 5, 5.4, 3.7, 2, 6, 0.25, 0.1); hut(b, 1.4, 37, 0, 17, 11, 2, { seed: key.length * 5 + 3, n: 14, lx: 0.07, lz: 0.06, st }); return b.bild([...SF, ...matt(HUT[key])], 5); };
  // großer Pilz im Hintergrund: Halbmesser R, Höhe h
  const gross = (k, key, R, h, seed) => { const b = new Bau(R * 2 + 12, R * 1.7 + h * 0.75 + 14, R + 6, R * 0.95 + h * 0.72 + 4, k); stiel(b, 0, 0, R * 0.1, 0, h, R * 0.2, 0); hut(b, R * 0.1, h, 0, R, R * 0.6, 2, { seed, n: 17, g: 0.145, lx: 0.05, lz: 0.05, welle: 9 }); return b.bild([...SF, ...matt(HUT[key])], seed); };
  // Mutterpilz: breiter, faltiger Hut mit goldenem Saum, Wurzeln, Kinder am Fuß
  const mutter = k => { const b = new Bau(128, 118, 64, 92, k), M = [...SF, ...matt({ P: ['#123064', '#1c5c94', '#2ca0b4', '#7ce4cc', '#f0ffe8'], T: ['#ffe098', '#fff2c4', '#ffffff'], L: ['#ffa838', '#ffd878', '#fff6d0'] }), ...matt(HUT.amber), { P: RINDE, rau: 0.3 }];
    for (let i = 0; i < 11; i++) { const a = -0.25 + i / 10 * (PI + 0.5), l = 20 + h1(i, 3) * 15, w = (h1(i, 4) - 0.5) * 0.7; b.kette([[cos(a) * 8, 7, sin(a) * 6, 4.2], [cos(a) * l * 0.55, 2.6, sin(a) * l * 0.5, 2.6], [cos(a + w) * l * 0.85, 0.7, sin(a + w) * l * 0.7, 1.5], [cos(a + w * 1.3) * l * 1.2, -0.3, sin(a + w * 1.3) * l * 0.85, 0.4]], 0, -0.02, 0.12); }
    stiel(b, 0, 0, 0, -2, 72, 9, 0); hut(b, 0, 72, -2, 49, 27, 2, { seed: 11, n: 30, g: 0.1, lz: 0.05, welle: 11 });
    for (const [x, z, h, R, s, lx] of [[-24, 11, 13, 7, 3, -0.3], [-15, 17, 8, 4.8, 4, -0.1], [25, 12, 11, 6.4, 5, 0.3], [33, 9, 6, 4, 6, 0.3]]) { stiel(b, x, z, x + lx * h * 0.5, z, h, R * 0.26, 0, 0); hut(b, x + lx * h * 0.5, h, z, R, R * 0.78, 5, { seed: s, n: 7, g: 0.2, lx: lx * 0.5 }); } return b.bild(M, 8); };
  const gruppe = (k, key, v) => { const b = new Bau(40, 36, 20, 26, k); for (const [x, z, h, R, s, lx] of v ? [[0, 0, 13, 6.6, 3, 0.05], [-8, 3, 7, 4.4, 4, -0.3]] : [[-1, 0, 14, 7, 1, 0], [-9, 3, 8, 4.6, 2, -0.3], [7.6, 4, 7, 4.2, 5, 0.3], [1.6, 7, 3.6, 2.6, 6, 0.1]]) klein3(b, x, z, h, R, 2, s, lx); return b.bild([...SF, ...matt(HUT[key])], 7); };
  // Farn: Wedel im Kreis, Spitzen heller
  const farn = (k, v) => { const b = new Bau(46, 40, 23, 25, k); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + v; WALD.wedel(b, 0, 1, 0, a, 13 + h1(i, v) * 4, 8 + h1(i, v + 3) * 4, i % 3 ? 0 : 1, 10, 2.3); } return b.bild([{ P: FARN[v] }, { P: FARN[v].slice(1).concat('#ffffff') }], v); };
  // runder Busch aus Blättern
  const BU = [[0, 7, 0, 7], [-7, 5.4, 1.4, 5.4], [7, 5.6, 1, 5.6], [-3, 10, -2.4, 5], [3.6, 10.4, -2, 5], [0.6, 4.6, 5.6, 5.2]]; let BB = null;
  const busch = (k, v) => { const b = new Bau(40, 36, 20, 25, k); BU.forEach(([x, y, z, q]) => b.kugel(x, y, z, q * 0.8, 1, -0.04)); for (const p of BB || (BB = streu(BU, 47, 2.9, 1.7, 1))) b.laub(p[0], Math.max(0.4, p[1]), p[2], p[3], p[4], p[5], p[6], 0, p[7], p[8]); return b.bild([{ P: FARN[v] }, { P: ['#06182c', '#0a2c3c', '#10444c', '#185c58', '#247468'] }], v + 9); };
  // Glockenblume: gebogene Stängel, leuchtende Kelche
  const glocke = (k, key, s) => { const b = new Bau(40, 42, 20, 34, k, 0, 0.6), Q = HUT[key]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; WALD.wedel(b, 0, 0.6, 0, a, 9, 3, 0, 6, 1.8); } for (const [h, w, z] of [[34, 9, 0], [25, -8, 2], [18, 10, 5]]) { const x = w * s; b.kette([[0, 0, z, 0.75], [-x * 0.1, h * 0.6, z, 0.6], [x * 0.4, h, z, 0.5], [x, h * 0.93, z, 0.4]], 1, 0, 0.4); b.ei(x, h * 0.93 - 5.4, z, [3.6, 0, 0], [0, 5.6, 0], [0, 0, 3.6], (p, y, r, innen, o) => { const a = Math.atan2(r, p); if (y < -0.05 + 0.13 * sin(a * 5)) return false; o.f = innen ? 3 : 2; o.v = innen ? 0.1 : -0.05 + 0.1 * (1 - y) + 0.05 * sin(a * 10); }); b.kugel(x, h * 0.93 - 6.6, z, 1.1, 3, 0.2); } return b.bild([{ P: FARN[1] }, { P: FARN[0] }, { P: Q.P.map(q => mix(q, '#ffffff', 0.16)) }, { P: Q.L, glut: true }], 3); };
  // Schachtelbaum aus Leuchtlaub (Attacke Urwald)
  const KR = [[0, 32, 0, 10], [-10, 27, 2, 8], [10, 28, 1, 8.4], [-4, 38, -4, 7.4], [6, 38, -3, 7], [0, 25, 9, 8]]; let KB = null;
  const baum = (k, st) => { const b = new Bau(58, 62, 29, 50, k), S = [[0, -1, 0, 3.4], [0.8, 8, 0.4, 2.7], [-0.4, 17, 0, 2.2], [0, 28, 0, 1.4]]; for (let i = 0; i < 6; i++) { const a = i * 1.047; b.kette([[cos(a) * 1.6, 2.4, sin(a) * 1.6, 1.6], [cos(a) * 7, -0.3, sin(a) * 7, 0.4]], 2); } b.kette(S, 2); KR.forEach(([x, y, z, q]) => b.kugel(x, y, z, q * 0.8, 1, -0.04)); for (const p of KB || (KB = streu(KR, 71, 2.6, 1.8, 1))) if (!st || p[9] < 0.6) b.laub(p[0], p[1], p[2], p[3], p[4], p[5], p[6], 0, p[7], p[8]); for (let i = 0; i < 12; i++) { const e = KR[i % 6], a = i * 2.4; b.kugel(e[0] + cos(a) * e[3] * 0.7, e[1] + e[3] * 0.5, e[2] + abs(sin(a)) * e[3] * 0.85, 1.2, 3); } return b.bild([{ P: FARN[1] }, { P: ['#06182c', '#0a2c3c', '#10444c', '#185c58', '#247468'] }, { P: RINDE, rau: 0.3 }, { P: HUT.rose.L, glut: true }], 6); };
  // Bovist: warzige Kugeln, oben eine glühende Öffnung
  const bovist = k => { const b = new Bau(36, 34, 18, 24, k), ball = (x, y, z, r, n, s) => { b.kugel(x, y, z, r, 0); for (let i = 0; i < n; i++) { const h = 0.93 - 1.35 * (i + 0.5) / n, a = i * 2.39996 + s, q = Math.sqrt(1 - h * h); b.kugel(x + cos(a) * q * r * 0.97, y + h * r * 0.97, z + sin(a) * q * r * 0.97, r * 0.115, 0, 0.13); } }; ball(0, 8, 0, 9, 50, 0); ball(-9, 4, 4, 4.8, 26, 1); ball(8.6, 4.4, 4.4, 5.2, 28, 2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.kette([[cos(a) * 2.7, 16.2, sin(a) * 2.7, 0.9], [cos(a) * 2.2, 17.8, sin(a) * 2.2, 0.5]], 0, 0.1); } b.ei(0, 16.7, 0, [2.4, 0, 0], [0, 0.7, 0], [0, 0, 2.4], (p, h, r, i, o) => { o.f = 1; o.v = 0.05; }); return b.bild([{ P: ['#5c1c6c', '#a03c98', '#e078bc', '#ffb8d8', '#fff0f4'], rau: 0.06 }, { P: GOLD, glut: true }], 9); };
  // Schnappblume: Blattrosette und zwei Kiefer (Kiefer zeigen nach rechts, werden gedreht)
  const blatt = (b, x, y, z, a, l, w, f, hoch = 0.2, v = 0) => { const U = [cos(a) * l / 2, hoch * l / 2, sin(a) * l / 2], q = hyp(...U), N = [-cos(a) * hoch, 1, -sin(a) * hoch], n = hyp(...N); b.ei(x + U[0], y + U[1], z + U[2], U, N.map(e => e / n * l * 0.055), [-sin(a) * w / 2, 0, cos(a) * w / 2], (p, h, r, i, o) => { o.f = abs(r) < 0.09 ? f + 1 : f; o.v = v + p * 0.1 - abs(r) * 0.08 + (abs(fr((p + abs(r) * 0.5) * 3.4) - 0.5) < 0.09 ? 0.09 : 0); return q > 0; }); };
  const rosette = k => { const b = new Bau(50, 40, 25, 22, k); for (let i = 0; i < 8; i++) blatt(b, 0, 1, 0, i / 8 * TAU + 0.3, 17 + (i % 2) * 3, 7.6, 0, i % 2 ? 0.12 : 0.34, (h1(i, 4) - 0.5) * 0.1); return b.bild([{ P: FARN[2] }, { P: HUT.rose.L, glut: true }], 4); };
  const kiefer = (k, oben) => { const b = new Bau(36, 30, 8, 16, k, 0, 0.36), Hh = oben ? 9 : 6.4, zahn = oben ? -1 : 1; b.ei(9.5, 0, 0, [12.4, 0, 0], [0, Hh, 0], [0, 0, 9.4], (p, h, r, innen, o) => { if (oben ? h < -0.04 : h > 0.04) return false; if (innen) { o.f = 1; o.v = -0.05 + 0.2 * p; return; } o.f = 0; o.v = 0.04 * sin(Math.atan2(r, h) * 9) + (abs(h) < 0.12 ? 0.16 : 0); if (oben) for (const [e, q, s] of [[0.1, 0.35, 0.19], [-0.45, 0.1, 0.15], [0.55, 0.05, 0.14], [-0.2, -0.45, 0.14], [0.35, 0.72, 0.13], [-0.5, 0.66, 0.12]]) if (hyp(p - e, r - q) < s) { o.f = 3; o.v = -0.05; } });
    for (let i = 0; i < 11; i++) { const a = -0.42 * PI + i / 10 * PI * 0.92, x = 9.5 + cos(a) * 11.6, z = sin(a) * 8.6; b.kette([[x, 0, z, 1.05], [x - 0.6, zahn * 4, z * 0.94, 0.2]], 2, 0.05, 0.3); } return b.bild([{ P: ['#4c0c44', '#961a5c', '#e03c78', '#ff849c', '#ffd8d4'], rau: 0.05 }, { P: ['#7a1040', '#c82c50', '#ff7850', '#ffc070', '#fff0b0'], glut: true }, { P: ['#c8b4b0', '#f0e4d0', '#fffbec', '#ffffff'] }, { P: ['#ffd070', '#fff0b0', '#ffffff'], glut: true }], 5); };
  // hohler Baumstumpf: innen goldenes Licht, oben und vorn mit Wurzeln vergittert
  const stumpf = (k, st) => { const b = new Bau(60, 60, 30, 44, k), n = 30; for (let i = 0; i < n; i++) { const a = i / n * TAU, vorn = abs(a - PI / 2) < 0.52, h = (vorn ? 8 : 23) + h1(i, 1) * (vorn ? 2 : 6), u = 1 + h1(i, 2) * 0.08; b.kette([[cos(a) * 15 * u, -0.6, sin(a) * 13.4 * u, 2.3], [cos(a) * 12.6 * u, 5, sin(a) * 11.6 * u, 2.1], [cos(a) * 11.8, h * 0.7, sin(a) * 11, 1.9], [cos(a) * 12.2, h, sin(a) * 11.4, 1.1]], 0, (h1(i, 5) - 0.5) * 0.16, 0.14); }
    b.ei(0, 3, 0, [11.6, 0, 0], [0, 1.4, 0], [0, 0, 10.8], (p, h, r, i, o) => { o.f = 1; o.v = 0.12 - hyp(p, r) * 0.5; }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.5, l = 19 + h1(i, 7) * 6; b.kette([[cos(a) * 12, 4, sin(a) * 11, 2.6], [cos(a) * l * 0.85, 1, sin(a) * l * 0.75, 1.6], [cos(a + 0.2) * l * 1.15, -0.4, sin(a + 0.2) * l * 0.95, 0.4]], 0, 0, 0.14); }
    if (!st) for (const P of [[[-12, 21, -4, 1.1], [0, 26, 1, 1.3], [12, 20, 4, 1.1]], [[10, 23, -8, 1.1], [1, 25, 3, 1.2], [-9, 14, 10, 1.2], [-13, 2, 14, 0.9]]]) b.kette(P, 0, 0.08, 0.3); for (const P of [[[-2, 25, -10, 1], [2, 24, 4, 1.2], [5, 12, 12.4, 1.3], [7, 0, 15, 0.9]], [[-9, 9, 11, 1], [0, 11.6, 13, 1.2], [9, 8, 11.4, 1]]]) b.kette(P, 0, 0.06, 0.3);
    const f = 2; for (const [x, y, z, R, s] of [[-14.4, 13, 7, 4.2, 2], [-13, 18, 4, 3, 3], [14.6, 10, 7, 3.8, 4]]) hut(b, x, y, z, R, R * 0.6, f, { seed: s, n: 5, g: 0.22, lx: x > 0 ? 0.3 : -0.3 }); return b.bild([{ P: RINDE, rau: 0.4, moos: 0.86, mo: MOOS }, { P: GOLD, glut: true }, ...matt(HUT.cyan)], 13); };
  // Sprungpilz: breiter, praller Hut
  const sprung = k => { const b = new Bau(44, 34, 22, 21, k); stiel(b, 0, 0, 0, 0, 5, 6, 0, 0); hut(b, 0, 4.4, 0, 16, 9, 2, { seed: 21, n: 13, g: 0.19, welle: 8 }); return b.bild([...SF, ...matt(HUT.amber)], 3); };
  // Mondblume: j = 0 Knospe … 5 ganz offen; w = welk
  const MB = 5, mond = (k, j, w) => { const b = new Bau(58, 60, 29, 38, k), q = j / MB, M = w ? [{ P: ['#2c2030', '#544048', '#86685c', '#b89880', '#dcc8a8'] }, { P: ['#4a3a34', '#8a7050', '#b89868'] }] : [{ P: ['#40309c', '#6c62d8', '#9ca4fc', '#ccd8ff', '#ffffff'] }, { P: ['#a8b0ff', '#dce4ff', '#ffffff'], glut: true }]; M.push({ P: FARN[1] }, { P: FARN[0] }, { P: ['#ffd070', '#fff0b0', '#ffffff'], glut: true });
    for (let i = 0; i < 6; i++) blatt(b, 0, 0.6, 0, i / 6 * TAU + 0.35, 19, 6.4, 2, 0.08); for (const [n, l, br, o, h0] of [[9, 20, 7.6, 0, 1.5], [9, 14.5, 6.2, 0.35, 2.6], [6, 9.5, 4.6, 0.1, 3.6]]) for (let i = 0; i < n; i++) { const w = 0.1 + (1 - q) * 1.12 + (o ? 0.12 : 0) + (l < 10 ? 0.2 * q : 0), L = l * (0.7 + 0.3 * q); blatt(b, cos(i / n * TAU + o) * (1 - q) * 2.4, h0, sin(i / n * TAU + o) * (1 - q) * 2.4, i / n * TAU + o, L * cos(Math.min(1.4, w)), br, 0, Math.tan(Math.min(1.4, w)), o ? 0.08 : 0); }
    if (j > 1) { b.kugel(0, 4, 0, 2.6 * q, 4); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.kette([[0, 4, 0, 0.3], [cos(a) * 4.2 * q, 7.4, sin(a) * 4.2 * q, 0.62]], 4, 0.1, 0.6); } } return b.bild(M, 2); };
  const fels = (k, i) => { const b = new Bau(34, 30, 17, 20, k); b.klotz(0, 4, 0, brocken(i * 7 + 5, 8.4), 11, 0); b.klotz(7, 2, 4, brocken(i * 7 + 9, 4.6), 6, 0); return b.bild([{ P: STEIN, rau: 0.25, moos: 0.8, mo: MOOS }], i + 3); };

  // ======== Geflecht im Boden: vom Mutterpilz zu allem, was leuchtet ========
  const MX = 108, MY = 78, ADER = [[[108, 88], [104, 104], [92, 122], [80, 150], [66, 170], [62, 190]], [[108, 88], [114, 112], [128, 140], [142, 154], [146, 167]], [[104, 104], [112, 136], [104, 168], [108, 198]], [[108, 198], [96, 214], [80, 234], [82, 260], [88, 279]], [[108, 198], [126, 214], [146, 230], [158, 246]], [[80, 150], [62, 150], [48, 144]], [[80, 234], [54, 246], [26, 250]], [[142, 154], [166, 164], [186, 176], [200, 180]], [[158, 246], [172, 262], [180, 270]], [[62, 190], [40, 186], [18, 182]]].map((P, i) => kurve(P.map(([x, y], j) => [x + (j && j < P.length - 1 ? (h1(i, j) - 0.5) * 9 : 0), y + (j && j < P.length - 1 ? (h1(j, i) - 0.5) * 7 : 0), 0]), 7).map(([x, y]) => [x + 2.2 * sin(y / 5.5 + i) + 1.1 * sin(y / 2.6 + i * 2), y + 1.7 * sin(x / 6 + i * 3)]));
  const WEG0 = ADER.map((L, i) => [0, 0, 26, 40, 40, 20, 62, 24, 62, 40][i]); // Entfernung vom Mutterpilz am Anfang der Ader, für die Lichtwelle
  const TAKT = 16, welleT = t => fr(up(t) / TAKT) * TAKT; // alle 16 s atmet der Mutterpilz: Licht läuft durch das Geflecht
  // große Pilze ringsum: x, y, Farbe, Halbmesser, Höhe
  const RIESEN = [[20, -6, 'fern', 20, 34], [66, -12, 'fern', 15, 26], [160, -10, 'fern', 17, 28], [206, -8, 'fern', 21, 36], [-16, 22, 'fern', 19, 32], [238, 26, 'fern', 18, 30], [8, 74, 'violet', 29, 44], [214, 72, 'rose', 27, 40], [-24, 262, 'cyan', 15, 24], [244, 250, 'violet', 16, 26], [-14, 342, 'rose', 23, 26], [232, 344, 'cyan', 24, 26]];
  const schein = (c, x, y, r, k, a, ry = r) => { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.drawImage(K.glowCv(k, true), x - r, y - ry, r * 2, ry * 2); c.restore(); }; // weicher Schein ohne helle Mitte
  const saum = (a, d) => [EX + cos(a) * (RX + d), EY + sin(a) * (RY + d * 0.9)], schatt = (w, h, a = 0.42) => c => { oval(c, w * 0.4, h * 0.45, w * 1.1, h, SM + a + ')'); oval(c, 1, 0.6, w * 0.8, h * 0.8, SM + a * 0.7 + ')'); };
  const hutSch = (R, h, a = 0.34) => c => { c.fillStyle = SM + a + ')'; c.beginPath(); c.moveTo(-R * 0.22, -1); c.lineTo(-R * 0.1, R * 0.16); c.lineTo(h * 0.4, h * 0.3); c.lineTo(h * 0.4, h * 0.02); c.closePath(); const x = h * 0.42, y = h * 0.2; c.moveTo(x + R * 0.92, y); c.ellipse(x, y, R * 0.92, R * 0.62, 0, 0, TAU, true); c.fill('nonzero'); };

  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.8 : 0.5, ell = (x, y) => hyp((x - EX) / RX, (y - EY) / RY);
    const LI = [[MX, MY + 12, 26, 105, [0.75, 0.62, 0.3], 0.85], [10, 74, 24, 70, [0.5, 0.2, 0.75], 0.8], [214, 72, 24, 68, [0.8, 0.25, 0.42], 0.75], [-20, 262, 20, 58, [0.1, 0.65, 0.65], 0.7], [240, 250, 20, 60, [0.5, 0.2, 0.75], 0.7], [-10, 330, 22, 62, [0.8, 0.25, 0.42], 0.6], [230, 330, 22, 62, [0.1, 0.6, 0.65], 0.6]];
    karte(c, V, res, (x, y, o) => {
      const k = rausch(x / 8, y / 6.4), g = 0.5 + 0.24 * sin(x / 23 + 1.5 * sin(y / 27 + 1)) + 0.2 * sin(y / 16 + 1.6 * sin(x / 31 + 2)), e = ell(x, y) + (k - 0.5) * 0.05 + 0.02 * sin(Math.atan2(y - EY, x - EX) * 9), innen = cl((1.1 - e) / 0.13), mond = Math.exp(-((x - 104) ** 2 / 7000 + (y - 186) ** 2 / 6000));
      // Lichtung: weiches Moos in Polstern; ringsum steigt der Waldboden als Böschung an
      const wand = cl(1 - abs(e - 1.075) / 0.055); o.m = 1; o.m2 = 0; o.f = innen; o.h = (g - 0.5) * 6 + (1 - innen) * 7; o.z = (1 - innen) * 7; o.v = (g - 0.5) * 0.2 + (k - 0.5) * 0.12 + mond * 0.16 * innen - 0.02 - (1 - innen) * 0.02;
      if (wand > 0) { const wd = wand * cl((EY + 84 - y) / 60); o.m2 = 2; o.f = Math.max(o.f * (1 - wd), wd * 0.45); o.v -= wd * 0.04; }
      const p = cl((rausch(x / 17 + 60, y / 13 + 20) - 0.55) / 0.14); if (p > 0 && innen >= 1) { o.m = 0; o.m2 = 3; o.f = p * 0.5; o.h += p * 1.1; o.v += p * 0.02; }
    }, [MOOS, WALDB, ERDE, SAMT], { L: klein ? LI.slice(0, 3) : LI, amb: [1, 1.02, 1.06], key: 0.94, lang: 14, sch: 0.42 });

    // Geflecht: verzweigte Leuchtfäden
    c.save(); c.globalCompositeOperation = 'lighter'; const faden = (L, w, a) => { for (const [lw, z] of [[w * 9, 0.05], [w * 3.4, 0.09], [w, 0.34]]) { c.strokeStyle = A(lw === w ? '#c8fff0' : '#3ce0d0', +(z * a).toFixed(3)); c.lineWidth = lw; c.beginPath(); L.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } };
    ADER.forEach((L, i) => { faden(L, i < 3 ? 0.6 : 0.45, 0.9); for (let j = 4; j < L.length - 4; j += klein ? 14 : 6) { const s = h1(i, j) < 0.5 ? -1 : 1, P = [L[j]]; let a = Math.atan2(L[j + 1][1] - L[j][1], L[j + 1][0] - L[j][0]) + s * (0.6 + h1(j, i) * 0.6), [x, y] = L[j]; for (let n = 0; n < 5 + h1(i + 3, j) * 6; n++) { a += (r() - 0.5) * 0.8; x += cos(a) * 3; y += sin(a) * 2.3; P.push([x, y]); } faden(P, 0.28, 0.65); } }); c.restore();

    const Z = [], SW = [], stell = (x, y, s, sch, bf) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s)]); };
    const flach = (x, y, m = 5) => C.haz.some(h => hyp((x - h.x) / (h.rx + m), (y - h.y) / (h.ry + m)) < 1);
    // Halme und kleine Blüten, locker verteilt
    if (!klein) for (let i = 0; i < 300; i++) { const x = V.x + r() * V.w, y = V.y + 60 + r() * (V.h - 60); if (!flach(x, y)) lf(c, x, y, 1.6 + r() * 2.2, -PI / 2 + (r() - 0.5) * 1.3, 0.36, r() < 0.5 ? 'rgba(8,60,70,0.5)' : 'rgba(170,244,176,0.4)'); }
    for (let i = 0; i < (klein ? 20 : 60); i++) { const x = V.x + r() * V.w, y = 92 + r() * 236; if (!flach(x, y)) K.BIOM.bueschel(c, x, y, 3 + r() * 3.2, r, HALM); }
    for (const [x, y, k, m] of [[120, 222, '#d8c4ff', 7], [34, 268, '#ffc4e4', 6], [178, 200, '#b8fff0', 6], [66, 130, '#d8c4ff', 5]]) for (let j = 0; j < m; j++) { const u = x + (r() + r() - 1) * 14, v = y + (r() + r() - 1) * 8; if (flach(u, v)) continue; glow(c, u, v, 3.4, k, 0.5); for (let n = 0; n < 5; n++) oval(c, u + cos(n * 1.257) * 0.8, v + sin(n * 1.257) * 0.6, 0.6, 0.5, k); oval(c, u, v, 0.4, 0.35, '#fff4b0'); }

    // Mutterpilz und Riesen ringsum
    stell(MX, MY, 1, hutSch(46, 60, 0.32), () => fest('pzm', BS, mutter));
    RIESEN.forEach(([x, y, f, R, h], i) => stell(x, y, 1, hutSch(R, h), () => fest('pzg' + i, BS, k => gross(k, f, R, h, i + 2))));
    // dunkles Unterholz im Wald ringsum
    for (let i = 0; i < 64; i++) { const x = V.x + h1(i, 21) * V.w, y = V.y + h1(i, 22) * (V.h + 8), s = 0.8 + h1(i, 23) * 0.5; if (ell(x, y) < 1.2 || hyp(x - MX, (y - MY) * 1.3) < 44 || RIESEN.some(e => e[2] !== 'fern' && abs(x - e[0]) < 24 && y > e[1] - 6 && y < e[1] + 26)) continue; stell(x, y - 2, s, schatt(13, 6, 0.3), () => fest(i % 3 ? 'pzf3' : 'pzb3', BS, k => i % 3 ? farn(k, 3) : busch(k, 3))); }
    // Böschung: Farn, Büsche, kleine Pilze, Glockenblumen, Steine
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + (h1(i, 1) - 0.5) * 0.14, [x, y] = saum(a, 15 + h1(i, 2) * 8), v = i % 3; if (y < 104 && abs(x - 108) < 52 || y > 300 && abs(x - 108) > 92) continue; const s = 0.66 + h1(i, 4) * 0.26; if (i % 5 === 3) stell(x, y, s * 0.9, schatt(9, 5), () => fest('pzs' + i % 2, BS, k => fels(k, i % 2))); else if (i % 2) stell(x, y, s, schatt(14, 7, 0.34), () => fest('pzf' + v, BS, k => farn(k, v))); else stell(x, y, s, schatt(12, 6), () => fest('pzb' + v, BS, k => busch(k, v))); }
    for (const [x, y, f, v, s] of [[50, 92, 'cyan', 1, 0.8], [170, 90, 'amber', 0, 0.8], [-17, 152, 'amber', 0, 0.9], [233, 150, 'cyan', 1, 0.9], [-12, 226, 'rose', 1, 0.86], [231, 212, 'amber', 0, 0.86], [48, 316, 'violet', 0, 1], [168, 318, 'amber', 0, 1]]) stell(x, y, s, schatt(10, 5), () => fest('pzk' + f + v, BS, k => gruppe(k, f, v)));
    for (const [x, y, f, s] of [[-19, 190, 'cyan', 1], [236, 188, 'rose', -1], [110, 322, 'cyan', 1]]) stell(x, y, 0.86, schatt(7, 4), () => fest('pzl' + f + s, BS, k => glocke(k, f, s)));
    if (klein) { for (const h of C.haz) SW.push(() => put(c, tuempel(h, false), h.x, h.y)); for (const g of C.grass) for (let i = 0; i < 7; i++) stell(g.x + cos(i * 2.4) * g.rx * 0.6, g.y + sin(i * 2.4) * g.ry * 0.7, 0.7, null, () => fest('pzf' + i % 3, BS, k => farn(k, i % 3))); for (const p of C.pads) stell(p.x, p.y, 1, schatt(14, 7), () => fest('pzp', BS, sprung)); for (const p of C.moon) SW.push(() => put(c, fest('pzo5', BS, k => mond(k, 5)), p.x, p.y));
      for (const o of C.obst) { const f = { gshroom: () => riese(BS, farbe(o), 0), puff: () => bovist(BS), hollow: () => stumpf(BS, 0), snapper: () => rosette(BS) }[o.kind]; if (f) stell(o.x, o.y, 1, schatt(12, 6), f); } }
    // Nacht: Der Boden im Wald ringsum versinkt im Dunkeln, die Lichtung bleibt hell. Pilze und Pflanzen werden nur wenig dunkler, sie leuchten
    const nacht = a => { c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'multiply'; c.translate(EX, EY - 14); c.scale(1, 1.16); c.fillStyle = rad(c, 0, 0, 0, 0, 0, 190, [0, '#ffffff'], [0.42, '#e4ecff'], [0.66, '#94a4dc'], [1, '#4c58a4']); c.fillRect(-200, -200, 400, 400); c.restore(); };
    for (const f of SW) f(); nacht(1); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    nacht(0.3); mist(c, 40, 34, 90, 20, '#3c9cb8', 0.16); mist(c, 190, 26, 96, 20, '#5c78d0', 0.16); schein(c, MX, 86, 60, '#ffb050', 0.3, 26); schein(c, MX, 34, 76, '#4ce0cc', 0.2, 58);
    for (const [x, y, f, R, h] of RIESEN) { const a = f === 'fern' ? 0.05 : 0.2; schein(c, x + R * 0.1, y - h * 0.68, R * 1.7, HUT[f].glow, a); schein(c, x, y, R * 1.5, HUT[f].glow, a * 1.3, R * 0.8); }
    vignette(c, V, '#060a2c', 0.24);
  });

  // ======== Flächen ========
  // Tümpel: Uferwall, leuchtendes Wasser, Steine, Seerosen
  const tuempel = (h, eis) => spr('pzt' + h.x + eis, h.rx * 2 + 30, h.ry * 2 + 30, h.rx + 15, h.ry + 15, c => {
    const rx = h.rx, ry = h.ry, S = k => { c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, w = 1 + 0.06 * sin(a * 3 + h.x) + 0.035 * sin(a * 7); c.lineTo(cos(a) * rx * w * k, sin(a) * ry * w * k); } c.closePath(); }, r = rng(h.x);
    mist(c, 1, 1, rx * 1.4, ry * 1.6, '#0a1c3c', 0.6); S(1.1); c.fillStyle = '#2c7a6c'; c.fill(); S(1.05); c.fillStyle = '#122448'; c.fill(); c.save(); S(1); c.clip();
    if (eis) { c.fillStyle = lin(c, -rx, -ry, rx, ry, [0, '#f0fbff'], [0.5, '#9cd4ec'], [1, '#5490b8']); c.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4); for (let i = 0; i < 7; i++) { let x = (r() - 0.5) * rx, y = (r() - 0.5) * ry, a = r() * 6; const L = [x, y]; for (let j = 0; j < 5; j++) { a += r() - 0.5; x += cos(a) * 4; y += sin(a) * 2.4; L.push(x, y); } line(c, 'rgba(255,255,255,0.8)', 0.6, ...L); } }
    else { const P = hexes(['#0c2c6c', '#0f64a0', '#18a8c0', '#6cf0dc', '#f0fff4']), q = cells(fl(h.x)); field(c, -rx * 1.1, -ry * 1.1, rx * 2.2, ry * 2.2, 0.4, (x, y) => { const d = hyp(x / rx, y / ry), n = rausch(x / 9 + h.x, y / 5), [e] = q(x / 7 + n, y / 4.4 + n); return ramp(P, 0.62 - d * d * 0.34 + (n - 0.5) * 0.3 + cl(1 - e / 0.12) * 0.16 - cl(-y / ry - 0.5) * 0.5); }); }
    c.restore(); S(0.985); c.strokeStyle = eis ? 'rgba(255,255,255,0.8)' : 'rgba(190,255,240,0.6)'; c.lineWidth = 0.7; c.stroke();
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
  // Leuchtfarn (hohes Gras)
  const wuchs = (g, c, q, t) => {
    const S = sk(g), pts = q._p || (q._p = Array.from({ length: 13 }, (_, i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.4) / 13) * 0.88; return [q.x + cos(a) * q.rx * d, q.y + sin(a) * q.ry * d + 1, i % 3, 0.6 + h1(i, 4) * 0.2]; }).sort((a, b) => a[1] - b[1])), bild = v => fest('pzf' + v, S, k => farn(k, v)); mist(c, q.x + 3, q.y + 3, q.rx * 1.25, q.ry * 1.35, '#061030', 0.55);
    if (q.st === 'ash') { mist(c, q.x, q.y, q.rx * 1.25, q.ry * 1.25, '#0a0c14', 0.8); const r = rng(q.x); for (const [x, y] of pts) for (let j = 0; j < 4; j++) lf(c, x, y, 4 + r() * 4, -PI / 2 + (r() - 0.5) * 1.8, 0.7, j % 2 ? '#2e2c38' : '#16141e'); for (let i = 0; i < 4; i++) glow(c, pts[i * 3][0], pts[i * 3][1], 3, '#ff6a2a', 0.3 + 0.3 * sin(t * 3 + i * 2)); return; }
    const w = g.windy ? 2.4 : 1, ruhig = pts.filter((_, i) => g.lite || i % 2 === 0); put(c, spr('pzw' + q.x + ',' + q.y + !!g.lite, q.rx * 2 + 50, q.ry * 2 + 50, q.rx + 25, q.ry + 28, c => { for (const [x, y, v, s] of ruhig) put(c, bild(v), x - q.x, y - q.y, s, s); }), q.x, q.y); // jeder zweite Busch steht still und steckt in einem gemeinsamen Bild
    if (!g.lite) pts.forEach(([x, y, v, s], j) => { if (j % 2) put(c, bild(v), x, y, s, s, sin(t * 1.5 + x * 0.21) * 0.045 * w); });
    if (q.st !== 'burn') { for (let i = 0; i < 4; i++) { const p = fr(up(t) * 0.25 + i / 4); glow(c, pts[i * 3][0] + sin(t + i) * 3, pts[i * 3][1] - 5 - p * 13, 2.3, '#c4ffd4', 0.75 * sin(p * PI)); } return; }
    const k = Math.min(1, (t - q.t0) / 0.6); mist(c, q.x, q.y, q.rx * 1.2, q.ry * 1.3, '#2a0c06', 0.6 * k); for (let i = 0; i < 13; i++) flame(c, q.x + (pts[i][0] - q.x) * k, q.y + (pts[i][1] - q.y) * k, 10 + h1(i, 7) * 8, t + i * 0.37);
    if (Math.random() < 0.6) g.part(q.x + (Math.random() - 0.5) * q.rx * 1.6, q.y - 8, (Math.random() - 0.5) * 8, -22 - Math.random() * 18, 1, Math.random() < 0.6 ? '#ffb02e' : '#ff6a1f', 1, 0, true);
  };
  // Hexenring (Tor): kleine Pilze im Kreis um einen Lichtwirbel
  const hexe = (k, vorn) => { const b = new Bau(52, 44, 26, 26, k), n = 11, F = ['violet', 'rose', 'cyan']; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, z = sin(a) * 16; if (z >= 0 !== vorn) continue; const h = 4 + (i % 2) * 1.6, R = 2.9 + (i % 3) * 0.5; stiel(b, cos(a) * 17, z, cos(a) * 17, z, h, 0.9, 0, 0); hut(b, cos(a) * 17, h, z, R, R * 0.8, 2 + (i % 3) * 3, { seed: i + 1, n: 5, g: 0.24 }); } return b.bild([...SF, ...F.flatMap(f => matt(HUT[f]))], 3); };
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
    gshroom(g, c, o, x, y, t) { const f = farbe(o), st = o.hitT === null && o.hp === 1 ? 0 : stufe(o), p = 0.5 + 0.5 * sin(t * 1.6 + o.y); put(c, bildR(g, f, st), x, y, 1, 1, wiegen(g, o, t) * 0.022); schein(c, x, y - 12, 13, HUT[f].glow, 0.2 + 0.16 * p, 9); if (Math.random() < 0.05) g.part(x + (Math.random() - 0.5) * 26, y - 20, (Math.random() - 0.5) * 5, 5, 1.6, HUT[f].L[1], 1); return 46; },
    puff(g, c, o, x, y, t) { const heiss = o.hp < o.maxHp * 0.6, s = (o.small ? 0.72 : 1) * (1 + sin(t * (heiss ? 9 : 2.2) + o.x) * (heiss ? 0.07 : 0.03)); put(c, fest('pzv', sk(g), bovist), x, y, s, s); glow(c, x, y - 12 * s, heiss ? 10 : 6, '#ffe08a', heiss ? 0.9 : 0.6); const q = fr(up(t) * 0.5 + h1(o.x)); glow(c, x + sin(t * 2 + o.x) * 2, y - 13 * s - q * 12, 2.6, '#ffd0f4', 0.9 * sin(q * PI)); return 20; },
    snapper(g, c, o, x, y, t) { // Kopf schnellt zum Opfer: ausholen, zubeißen, zurück
      const f = o.tg, d = o.actT != null ? t - o.actT : 9, an = d < 0.95 && f, q = an ? (d < 0.32 ? -0.35 * d / 0.32 : d < 0.5 ? -0.35 + 1.35 * ((d - 0.32) / 0.18) : 1 - ease(cl((d - 0.56) / 0.39))) : 0, dir = f && an ? Math.sign(f.x - x) || 1 : sin(t * 0.45 + o.x) >= 0 ? 1 : -1;
      const ix = x + dir * (4 + sin(t * 1.5) * 1.5), iy = y - 25 + sin(t * 1.9 + o.x) * 1.6, L = f && an ? Math.max(1, hyp(f.x - ix, f.y - 12 - iy)) : 1, rc = Math.min(1, 46 / L), hx = ix + (an ? (f.x - ix) * q * rc : 0), hy = iy + (an ? (f.y - 14 - iy) * q * rc : 0), auf = an ? (d < 0.5 ? 0.3 + 0.75 * cl(d / 0.32) : 0.04) : 0.24 + 0.1 * sin(t * 2.3 + o.y);
      put(c, fest('pzn', sk(g), rosette), x, y); c.lineCap = 'round'; for (const [w, k, e] of [[5, '#0a3040', 0], [4, '#1a7058', -0.2], [2.2, '#48b46c', -0.8], [0.8, '#c0f49c', -1.3]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(x + e, y - 1); c.bezierCurveTo(x - dir * 10 + e, y - 9, x - dir * 7 + e, hy + 1, hx - dir * 4 + e, hy + 1); c.stroke(); }
      const w = an && q > 0 ? Math.atan2(f.y - 12 - hy, abs(f.x - hx) + 6) * 0.6 : 0; c.save(); c.translate(hx - dir * 6, hy); c.scale(dir, 1); c.rotate(w); for (const oben of [false, true]) { c.save(); c.rotate((oben ? -1 : 1) * auf); put(c, fest('pzj' + oben, sk(g), k => kiefer(k, oben)), 0, 0); c.restore(); if (!oben) glow(c, 9, 0, 10, '#ffb060', 0.7 * auf + 0.1); } c.restore(); return 32; },
    hollow(g, c, o, x, y, t) { const st = stufe(o); put(c, fest('pzu' + st, sk(g), k => stumpf(k, st)), x, y); glow(c, x, y - 7, 18, '#ffc860', 0.34 + 0.12 * sin(t * 2.6)); const q = fr(up(t) * 0.5); glow(c, x + sin(t * 3) * 5, y - 10 - q * 16, 2.6, '#fff0b0', sin(q * PI)); geheim(c, x, y - 14, t); return 40; },
    tree(g, c, o, x, y, t) { const st = stufe(o); put(c, fest('pzy' + st, sk(g), k => baum(k, st)), x, y, 1, 1, wiegen(g, o, t) * 0.02); return 48; } // aus der Attacke Urwald: Leuchtbaum
  });
  K.WARM[ID] = S => { const L = [], da = new Set(), m = (key, fn) => da.has(key) || (da.add(key), L.push(() => modell(key, S, fn, true))); for (const o of C.obst) if (o.kind === 'gshroom') { const f = farbe(o); m('pzr' + f + 0, k => riese(k, f, 0)); } for (let v = 0; v < 3; v++) m('pzf' + v, k => farn(k, v)); for (let j = 0; j <= MB; j++) m('pzo' + j, k => mond(k, j)); m('pzv', bovist); m('pzp', sprung); m('pzn', rosette); m('pzu0', k => stumpf(k, 0)); for (const b of [false, true]) { m('pzj' + b, k => kiefer(k, b)); m('pzh' + (b ? 1 : 0), k => hexe(k, b)); } return L; };
  K.LI[ID] = [[MX, 40, 60, '#8af0d0', 0.16], [MX, 84, 44, '#ffc060', 0.24], ...RIESEN.filter(e => e[2] !== 'fern').map(([x, y, f, R, h]) => [x, y - h * 0.7, R * 1.8, HUT[f].glow, 0.2])];

  // Fortsetzung über dem oberen Bildschirmrand ohne Pilze, sie stünden dort auf dem Kopf: weicher, dunkler Waldboden
  let RB = null; (K.RAND = K.RAND || {})[ID] = a => { if (RB && RB.von === a.bg) return RB; const V = a.view, mal = ohne => { const cv = document.createElement('canvas'); cv.width = a.bg.width; cv.height = a.bg.height; const c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); if (ohne) { c.scale(cv.width / V.w, cv.height / V.h); c.translate(-V.x, -V.y); c.fillStyle = lin(c, 0, V.y, 0, 100, [0, 'rgba(14,34,78,0)'], [0.2, 'rgba(14,34,78,0.96)'], [0.8, 'rgba(14,34,78,0.96)'], [1, 'rgba(14,34,78,0)']); c.fillRect(V.x, V.y, V.w, V.h); } return cv; }; RB = mal(false); RB.spiegel = mal(true); RB.von = a.bg; return RB; };

  // ======== unter den Karten ========
  const HALO = { gshroom: (o, t) => [8, 40, HUT[farbe(o)].glow, 0.42 + 0.08 * sin(t * 1.6 + o.y)], puff: (o, t) => { const h = o.hp < o.maxHp * 0.6; return [7, o.small ? 15 : 21, '#ff9ce0', 0.26 + (h ? 0.25 : 0.08) * sin(t * (h ? 9 : 2.2) + o.x)]; }, snapper: () => [16, 25, '#ff5a9a', 0.18], hollow: (o, t) => [6, 28, '#ffc860', 0.32 + 0.1 * sin(t * 2.6)], tree: () => [24, 30, '#4cf4e0', 0.18] };
  const lichter = (g, c, t) => {
    const E = g.sim.env, hell = g.sporeT && t - g.sporeT < 2.6 ? sin((t - g.sporeT) / 2.6 * PI) : 0, w = welleT(t), atem = w < 2.4 ? sin(w / 2.4 * PI) : 0; // beim Sporenregen und wenn der Mutterpilz atmet, leuchtet der Wald auf
    K.LI[ID].forEach(([x, y, r, k, a], i) => schein(c, x, y, r * (1 + hell * 0.25), k, a * (0.75 + 0.35 * sin(t * 1.1 + i * 1.7)) + hell * (i === 1 ? 0.1 : 0.3) + (i ? i === 1 ? atem * 0.05 : 0 : atem * 0.28)));
    for (const h of E.haz) if (h.st !== 'ice') glow(c, h.x, h.y, h.rx * 1.8, h.st === 'charged' ? '#ffe14d' : '#3cf0dc', 0.26 + 0.05 * sin(t * 1.3 + h.x) + (h.st === 'charged' ? 0.25 : 0), h.ry * 2.2);
    for (const p of C.ports) for (const [x, y] of [p.a, p.b]) glow(c, x, y - 2, 25, '#b07aff', 0.34 + 0.08 * sin(t * 2 + x), 19); for (const p of E.pads) glow(c, p.x, p.y - 3, 27, '#ffb040', t - p.t0 > 2.5 ? 0.3 + 0.1 * sin(t * 3 + p.x) : 0.1, 20);
    for (const m of E.moon) { const d = t - m.t0, q = m.st === 'open' ? cl(d / 0.7) : m.st === 'bud' ? 1 - cl(d / 0.8) : 0; if (q > 0) glow(c, m.x, m.y - 2, 40 * q, '#a8c8ff', (0.4 + 0.08 * sin(t * 2.4)) * q, 28 * q); }
    for (const q of E.grass) if (q.st === 'burn') glow(c, q.x, q.y - 5, q.rx * 1.7, '#ff7a2a', 0.45 * cl((t - q.t0) / 0.6), q.ry * 2.6);
    for (const o of g.sim.rocks) if (o.hp > 0 && HALO[o.kind]) { const [dy, r, k, a] = HALO[o.kind](o, t); glow(c, o.x, o.y - dy, r, k, a); if (o.burn && t - o.burn < 6) glow(c, o.x, o.y - 18, 38, '#ff7a2a', 0.45); }
  };
  const OS = { gshroom: hutSch(16.6, 32, 0.4), puff: schatt(12, 6.4), snapper: schatt(14, 8, 0.36), hollow: schatt(18, 12, 0.46), tree: hutSch(17, 28, 0.4) };
  function umgebung(g, c, t) {
    // Lichtwelle vom Mutterpilz, dazwischen wandern einzelne Punkte durch das Geflecht
    const w = welleT(t) * 46 - 40; ADER.forEach((L, i) => { const n = L.length - 1, at = k => { const j = Math.min(n - 1, fl(k)), f = k - j; return [L[j][0] + (L[j + 1][0] - L[j][0]) * f, L[j][1] + (L[j + 1][1] - L[j][1]) * f]; }, k = (w - WEG0[i] * 2) / 3.4; if (k > -6 && k < n + 10) for (let j = 0; j < (g.lite ? 4 : 9); j++) { const u = k - j * 1.1; if (u >= 0 && u <= n) glow(c, ...at(u), 9 - j * 0.6, '#b4ffe8', 0.75 * (1 - j / 9)); }
      const p = fr(up(t) * 0.09 + h1(i, 8)) * 1.7; if (p < 1) glow(c, ...at(p * n), 5, '#8affea', 0.7 * sin(p * PI)); });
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
  // Farnspitzen vor der unteren Kartenkante
  const wedelB = (k, v) => { const b = new Bau(30, 26, 15, 22, k, 0, 0.5); for (const a of [0.5, 1.5, 2.6]) WALD.wedel(b, 0, 0, 0, a, 9, 13, 0, 9, 2); return b.bild([{ P: FARN[v] }], v); };
  const grasAlt = H.grassOver; H.grassOver = (g, x, yb, w, t, seed) => { if (g.sim.arenaId !== ID) return grasAlt(g, x, yb, w, t, seed); K.smooth(g, c => { for (let i = 0; i < 5; i++) { const q = (i + 0.5) / 5, v = (i + (seed || 0)) % 3; put(c, fest('pzq' + v, sk(g), k => wedelB(k, v)), x + q * w, yb + 4, (i % 2 ? 1 : -1) * 0.7, 0.7, sin(t * 2 + i + (seed || 0)) * 0.08); } }); };

  // ======== über den Karten: schwebende Sporen, feiner Dunst ========
  const SP = Array.from({ length: 26 }, (_, i) => ({ x: h1(i, 1), y: h1(i, 2), a: 5 + h1(i, 3) * 12, v: 0.2 + h1(i, 4) * 0.4, p: h1(i, 5) * TAU, k: ['#ffe8a8', '#a8fff0', '#ffd0f8'][i % 3], s: 1.8 + h1(i, 6) * 1.8 }));
  K.OBER[ID] = (g, c, t, V) => { for (const f of g.lite ? SP.slice(0, 10) : SP) { const q = fr(f.y + up(t) * 0.012), x = V.x + f.x * V.w + sin(t * f.v + f.p) * f.a, y = V.y + V.h - q * V.h, b = sin(t * (1 + f.v) + f.p * 3); if (b > -0.4) glow(c, x, y, f.s * 2, f.k, (b + 0.4) * 0.5 * Math.min(1, q * 8, (1 - q) * 8)); } };
})(typeof self !== 'undefined' ? self : this);
