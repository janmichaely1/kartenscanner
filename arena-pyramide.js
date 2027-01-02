// Stufenpyramide (neu gemalt, Wunsch von Jan: dreidimensionaler, passend zu den neuen Arenen): eine hohe Maya-Pyramide aus hellem Kalkstein auf einer Dschungellichtung. Die Terrasse liegt auf drei Stufen mit schrägen Seiten,
// darauf der rote Altar mit der Sonnenscheibe. Große Treppen mit Wangen, unten Schlangenköpfe, daneben die Steinköpfe. Hinten Karstberge im Morgendunst und zwei Wasserfälle. Keine Tiere (Wunsch von Jan).
// Alle Flächen der Pyramide werden aus echten Höhen gerechnet (form): Blick schräg von oben, deshalb sind Vorderseite, Seiten und Treppen so hoch zu sehen, wie sie sind. Dieselben Maße nutzen die Regeln (PYR in arenas.js).
// Pflanzen, Säulen, Wettermaschine, Schalter und Tor kommen aus arena-biome.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, A, mix, cl, lin, oval, glow, mist, spr, put, al, flame } = K;
  const D = root.ArenaHD2, { TG, field, ramp, hexes, vignette, arena, poly, lf } = D, { line, ring } = K.DORF, { Bau, neu } = K.BAU;
  const { WALD, karte, rausch, raster, fest, sk, bueschel, blume, kastenSchatt } = K.BIOM, { palme, kopf, schale, saeule, maschine, kristall, gift1 } = WALD.pyr;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'pyramid', C = ARENAS[ID], [E1, E2] = C.levels, SM = 'rgba(8,22,30,';
  // ======== Farben: Kalkstein warm und hell, Altar rot, Grün kühl im Schatten ========
  const WIESE = ['#0d3b2c', '#1c6434', '#3d9238', '#7cbc40', '#d0e672'], GRUND = ['#0a2c2a', '#13503a', '#267240', '#4e9a48', '#9ac862'], KALK = ['#3a3040', '#6e6058', '#ac9878', '#dcc89a', '#fff4d2'], ROT = ['#3c1420', '#7c2a28', '#b84a34', '#e07c4c', '#ffc890'], TUERK = ['#06343c', '#0e6a68', '#1ea89a', '#5ee0c4', '#dcfff2'], GOLD = ['#6a3c0c', '#b07420', '#e8b03c', '#ffe07a', '#fffad4'], MOOS = ['#14442a', '#2a7034', '#589c38', '#98c848', '#e0ee88'], WEG = ['#2e3834', '#5a6050', '#8c8c6c', '#bcb48a', '#ece0b4'], KLIPPE = ['#14282c', '#2c4a48', '#54706a', '#88a08c', '#ccdcb4'], ERDE = ['#2c2418', '#4e4024', '#7a6636', '#a89450', '#d4c47c'];
  const HALM = ['#176032', '#34903a', '#74c044', '#c0e464'];
  TG[ID] = ['#0e4a2c', '#1f7836', '#46a43c', '#8ccc46', '#dcf07e'];

  // ======== Form der Pyramide ========
  // Profil eines Sockels: n Stufen, je eine steile Wand (W breit), dann ein Absatz. e = Abstand von der Oberkante nach außen. Ergebnis: Höhe über dem Fuß
  const N1 = 3, N2 = 2, WB = 1.7, hoehe = (l, n, e) => { const b = l.D / n, k = Math.min(n - 1, fl(e / b)), q = e - k * b; return l.H * (1 - (k + cl(q / WB)) / n); };
  // Vorderseite: Bildhöhe t unter der Oberkante gehört zu welchem Abstand e?
  const vorn = (l, n) => { const T = []; for (let t = 0, e = 0; t <= l.h; t += 0.25) { while (e < l.D && l.H - hoehe(l, n, e) + (l.h - l.H) / l.D * e < t) e += 0.02; T.push(e); } return t => T[Math.min(T.length - 1, Math.max(0, Math.round(t * 4)))]; }, V1 = vorn(E1, N1), V2 = vorn(E2, N2);
  // Welche Fläche liegt an (x, y)? a = Art (oben, front, seite), e, z, k = Stufe, t = Stück der Wand von oben (0–1), s = -1 links, 1 rechts
  const sockel = (l, n, Vf, x, y, o) => {
    const a = x < l.x0 ? l.x0 - x : x > l.x1 ? x - l.x1 : 0, q = (l.h - l.H) / l.D; o.s = x < l.x0 ? -1 : 1; if (a >= l.D || y < l.y0 || y >= l.y1 + l.h) return false; if (!a && y < l.y1) { o.a = 1; o.e = 0; o.z = l.H; return true; }
    const b = l.D / n; if (y >= l.y1) { const ef = Vf(y - l.y1); if (ef >= a) { const k = Math.min(n - 1, fl(ef / b)); o.a = ef - k * b < WB ? 2 : 4; o.e = ef; o.k = k; const t0 = l.H * k / n + q * k * b; o.t = y - l.y1 - t0; o.z = hoehe(l, n, ef); return true; } }
    const z = hoehe(l, n, a); if (y < l.y0 + (l.H - z) - q * a) return false; const k = Math.min(n - 1, fl(a / b)); o.a = a - k * b < WB ? 3 : 5; o.e = a; o.k = k; o.z = z; o.t = (a - k * b) / WB; return true; };
  const [TS, TN, TW, TO, AS, AN] = C.stairs, WANGE = 4.4, HA = E1.H + E2.H; // Treppen: vorn, hinten, links, rechts, Altar vorn, Altar hinten

  // ======== Kleine Reliefs ========
  const maeander = (u, v) => { const a = fr(u) * 6, b = v * 5; if (b < 0.7 || b > 4.3) return 1; const i = fl(a), j = fl(b); return [[1, 1, 1, 1, 0, 0], [1, 0, 0, 1, 0, 0], [1, 0, 1, 1, 0, 0], [1, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1]][Math.min(4, j)][Math.min(5, i)]; };
  // Quader im Verband
  const stein = (x, y, bw, bh, sd, p) => { const j = fl(y / bh), v = x / bw + h1(j, sd) * 0.9, i = fl(v), u = v - i, w = y / bh - j; p.id = h1(i * 7 + j * 131, sd + 3); p.d = Math.min(u * bw, (1 - u) * bw, w * bh, (1 - w) * bh); return p; };
  // Sonnenscheibe auf dem Altar, 0 = außerhalb
  const SX = 108, SY = 179, scheibe = (x, y, o) => { const dx = x - SX, dy = (y - SY) / 0.72, r = hyp(dx, dy), a = Math.atan2(dy, dx) / TAU; if (r > 27) return false; if (r > 24.6) { o.m = 3; o.h += 1.2 * sin((r - 24.6) / 2.4 * PI); o.v += 0.06; } else if (r > 18.4) { const q = fr(a * 16), t = Math.min(q, 1 - q) * r * TAU / 16; o.m = 4; o.h += t < 0.5 || r < 18.9 || r > 24.1 ? -0.8 : 0.2; o.v += fl((a + 1) * 16) % 2 ? 0.05 : -0.07; } else { const q = abs(fr(a * 12) - 0.5) * 2, z = (r - 9) / 8.6; if (r < 8 || z < 1 - q) { o.m = 3; o.h += 0.9; o.v += r > 7 && r < 8 ? -0.24 : 0.04; } else { o.m = 2; o.h -= 0.2; o.v += -0.04; } } return true; };

  const lager = { d: 0, id: 0 }, q0 = {};
  const moosig = (x, y, st) => cl((rausch(x / 10 + 60, y / 8 + 3) - st) / 0.07);
  // Farbe und Relief der Pyramide; false = Boden
  function bau(x, y, o) {
    const f = rausch(x / 1.5, y / 1.4) - 0.5, k = rausch(x / 7, y / 6) - 0.5, p = lager; o.m2 = 5; o.f = 0; o.w = 0;
    const wand = (z, hell) => { o.w = 1; o.h = f * 0.35; o.z = z; o.v = hell + k * 0.12 + f * 0.08; };
    const platz = (z, m, bw, bh, sd, st) => { stein(x, y, bw, bh, sd, p); const fu = cl((0.7 - p.d) / 0.7); o.m = m; o.h = z - fu * 0.8 + f * 0.25 + (p.id - 0.5) * 0.3; o.z = z; o.v = 0.09 + (p.id - 0.5) * 0.1 + k * 0.12 + f * 0.06 - fu * 0.05; o.f = moosig(x, y, st - fu * 0.05) * 0.75; };
    // Stufen einer Treppe nach vorn: Tritt hell, Setzstufe dunkel; Wangen an beiden Seiten
    const treppeV = (s, z1, z0, n, m) => { const l = s.y1 - s.y0, H0 = z1 - z0, u = (y - s.y0) / l, r = Math.min(x - s.x0, s.x1 - x); if (r < WANGE) { const z = z1 - H0 * u; o.m = m; o.z = z + 3.4; if (r < 0.9 && x < SX || r > WANGE - 0.9 && x > SX) { o.h = 1; } o.h = z + (r < 0.8 || r > WANGE - 0.8 ? -0.5 : 0.5) + f * 0.3; o.v = 0.12 + k * 0.1 - u * 0.05; const b = fr(u * n / 2); if (b < 0.05) o.h -= 0.9; o.f = moosig(x, y, 0.64) * 0.7; return true; }
      const q = u * n, i = Math.min(n - 1, fl(q)), t = q - i, tritt = 1 - H0 / l * 0.82; o.m = m; o.z = z1 - H0 * (i + 0.5) / n; if (t < tritt) { o.h = o.z + f * 0.25; o.v = 0.17 + k * 0.1 - cl(1 - t / 0.12) * 0.06; if (t > tritt - 0.12) o.v += 0.1; } else { o.w = 1; o.h = f * 0.3; o.v = -0.1 - (t - tritt) * 0.22 + k * 0.08; } if (r < WANGE + 2.4) o.v -= (1 - (r - WANGE) / 2.4) * (x < SX ? 0.2 : 0.06); o.f = moosig(x, y, 0.66 - (r < 9 ? 0.06 : 0)) * 0.7; return true; };
    // Treppe nach hinten: vom Blick weg, nur die Tritte sind zu sehen, sie werden nach oben schmaler und dunkler
    const treppeH = (s, z1, z0, n, m) => { const l = s.y1 - s.y0, u = (s.y1 - y) / l, r = Math.min(x - s.x0, s.x1 - x), q = 1 - (1 - u) ** 0.86, i = fl(q * n), t = q * n - i; o.m = m; o.z = z1 + (z0 - z1) * u; if (r < WANGE - 0.6) { o.h = o.z + (r < 0.7 ? -0.5 : 0.6); o.v = 0.1 - u * 0.12 + k * 0.1; o.f = moosig(x, y, 0.64) * 0.7; return true; } o.h = f * 0.25; o.w = 0; o.v = 0.08 - u * 0.2 + k * 0.08 - (t > 0.74 ? 0.17 : t < 0.14 ? -0.07 : 0); o.f = moosig(x, y, 0.62) * 0.7; return true; };

    // ---- Altar ----
    if (x >= AS.x0 && x < AS.x1 && y >= AS.y0 && y < AS.y1) return treppeV(AS, HA, E1.H, 7, 0);
    if (x >= AN.x0 && x < AN.x1 && y >= AN.y0 && y < AN.y1) return treppeH(AN, HA, E1.H, 4, 0);
    if (sockel(E2, N2, V2, x, y, q0)) { const { a, t, z, s } = q0, Z = z + E1.H;
      if (a === 1) { const e = Math.min(x - E2.x0, E2.x1 - x, y - E2.y0, E2.y1 - y); platz(HA, 1, 10, 7.4, 15, 0.72); if (e < 3) { o.m = 3; o.f = 0; o.h = HA + (e > 2.4 ? -0.9 : 0.5); o.v = 0.06 + k * 0.1; } else if (scheibe(x, y, o)) o.f = 0; return true; }
      if (a === 2) { const hh = E2.H / N2 + 0.7; wand(Z, -0.02 - t / hh * 0.1); o.m = 1; if (t < 1.9) { o.m = 3; o.h += 1.3; o.v += 0.12; } else if (t > hh - 1.4) { o.h += 0.8; o.v += 0.03; } else { const h = maeander((x - SX) / 9 + 0.5, (t - 1.9) / (hh - 3.3)); o.h += h * 1.1; if (!h) { o.m = 4; o.v += 0.02; } } return true; }
      if (a === 4) { platz(Z, 1, 8, 9, 21, 0.6); o.h = Z + f * 0.3; o.v = 0.12 + k * 0.1; return true; }
      o.m = 1; o.h = Z + f * 0.3; o.z = Z; o.v = a === 3 ? (s < 0 ? 0.02 : -0.12) : 0.08 + k * 0.1; o.f = a === 5 ? moosig(x, y, 0.6) * 0.7 : 0; return true; }

    // ---- Treppen der Terrasse ----
    if (x >= TS.x0 && x < TS.x1 && y >= TS.y0 && y < TS.y1) return treppeV(TS, E1.H, 0, 10, 0);
    if (x >= TN.x0 && x < TN.x1 && y >= TN.y0 && y < TN.y1) return treppeH(TN, E1.H, 0, 6, 0);
    for (const s of [TW, TO]) if (x >= s.x0 && x < s.x1) { const li = s === TW, u = li ? (s.x1 - x) / (s.x1 - s.x0) : (x - s.x0) / (s.x1 - s.x0), n = 8, i = Math.min(n - 1, fl(u * n)), t = u * n - i, st = s.sk * (i + 0.5) / n, z = E1.H - st, w = y - s.y0 - st, W = s.y1 - s.y0; // jede Stufe liegt im Bild um ihre Höhe tiefer
      if (w >= 0 && w < W) { const r = Math.min(w, W - w); o.m = 0; o.z = z; o.h = z + f * 0.25; o.v = 0.15 + k * 0.1; if (r < WANGE - 1) { o.h += 1.6 - (r < 0.7 ? 1.2 : 0); o.v += 0.05; o.z += 2; } else { if (li ? t > 0.86 : t > 0.86) o.v += 0.1; if (t < 0.2) o.v -= li ? 0.1 : 0.28; o.f = moosig(x, y, 0.64) * 0.6; } return true; }
      if (w >= W && y < s.y1 + s.sk) { const v = y - s.y0 - st - W; wand(z - v, -0.05 - v / E1.H * 0.08); stein(x, y, 9, 5.6, 71, p); o.m = 0; o.h -= cl((0.7 - p.d) / 0.7) * 0.9; o.v += (p.id - 0.5) * 0.08; if (v < 1.6) { o.h += 1; o.v += 0.12; } if (li ? t > 0.93 : t < 0.07) o.v += li ? 0.06 : -0.06; o.f = moosig(x, y, 0.6 - v / E1.H * 0.1) * 0.8; return true; } }

    // ---- Terrasse ----
    if (sockel(E1, N1, V1, x, y, q0)) { const { a, t, z, s, k: st, e } = q0;
      if (a === 1) { const r = Math.min(x - E1.x0, E1.x1 - x, y - E1.y0, E1.y1 - y); platz(E1.H, 0, 17, 12.4, 5, 0.68); if (r < 6.6) { if (r < 1.3 || r > 6) { o.h = E1.H + 0.5; o.v = 0.16 + k * 0.08; } else { const lang = Math.min(y - E1.y0, E1.y1 - y) < 6.6, m = maeander((lang ? x - SX : y) / 11.4, (r - 1.3) / 4.7); o.h = E1.H - 0.6 + m * 1.1 + f * 0.3; o.v = 0.08 + k * 0.1; if (!m) { o.m = 4; o.v -= 0.06; } } o.f *= 0.5; } return true; }
      if (a === 2) { const hh = E1.H / N1 + 0.9; wand(z, -t / hh * 0.09); o.m = 0; if (t < 2) { o.h += 1.5; o.v += 0.13; o.f = moosig(x, y, 0.6) * 0.8; return true; } if (t > hh - 1.6) { o.h += 0.9; o.v += 0.02; o.f = moosig(x, y, 0.56) * 0.8; return true; }
        const v = (t - 2) / (hh - 3.6); if (st === 1) { const F = 19.4, g = (x - SX) / F + 0.5, i = fl(g), w = g - i; if (w < 0.07 || w > 0.93) { o.h += 1.2; o.v += 0.05; } else { const h = maeander((w - 0.07) / 0.86 * 2, v); o.h += h * 1.1; o.m = h ? 1 : 4; o.v += h ? 0.03 : -0.02; } } else { stein(x + st * 5, t, 12, hh / 2, 41 + st, p); o.h -= cl((0.8 - p.d) / 0.8) * 1.1; o.v += (p.id - 0.5) * 0.12; } o.f = moosig(x, y, 0.66 - v * 0.05) * 0.85; return true; }
      if (a === 3) { o.m = 0; o.z = z; o.h = z + f * 0.4; o.v = s < 0 ? 0.02 : -0.1; stein(x, y, 40, 6.4, 51, p); o.v += (p.id - 0.5) * 0.1; o.f = moosig(x, y, 0.62) * 0.7; return true; }
      o.m = 0; o.z = z; o.h = z + f * 0.3; stein(x, y, a === 4 ? 13 : 30, a === 4 ? 30 : 9, 61, p); o.h -= cl((0.6 - p.d) / 0.6) * 0.6; o.v = 0.12 + (p.id - 0.5) * 0.1 + k * 0.1; o.f = moosig(x, y, 0.53 - st * 0.03) * 0.9; return true; }
    return false;
  }

  // ======== Modelle ========
  const KM = { P: KALK, rau: 0.26, moos: 1.02, mo: MOOS };
  // Schlangenkopf am Fuß der großen Treppe: Maul offen nach vorn, Federkragen in Türkis und Rot
  const schlange = k => { const b = new Bau(44, 44, 22, 32, k, 0); b.kiste(0, 1.2, -1, 7.6, 1.4, 7.4, 0, -0.03); for (let i = 0; i < 11; i++) { const a = PI * (i / 10), x = cos(a) * 9.4, y = 9 + sin(a) * 9.8; b.laub(x, y, -3, 5.8, cos(a) * 0.4, 0.4, 0.8, [1, 2, 3][i % 3], 0.05, -a, 0.32); }
    b.klotz(0, 5, 2, [[1, 0.1, 0, 6], [-1, 0.1, 0, 6], [0, 1, 0, 2], [0, -1, 0, 2.6], [0, 0, 1, 7.6], [0, 0, -1, 7], [0.6, 0, 1, 8], [-0.6, 0, 1, 8]], 12, 0); b.klotz(0, 11.4, 1, [[1, 0.2, 0, 6.4], [-1, 0.2, 0, 6.4], [0, 1, 0.24, 4.6], [0, -1, 0, 2.2], [0, 0.2, 1, 8.6], [0, 0, -1, 7], [0.7, 0, 1, 8.8], [-0.7, 0, 1, 8.8]], 13, 0, 0.04);
    b.kiste(0, 8.2, 5, 4.8, 1.3, 4.6, 4); for (const s of [-1, 1]) { b.kugel(s * 4.6, 14.6, 5, 2.4, 3); b.kugel(s * 5, 14.8, 6.6, 1.4, 5, 0.1); b.kette([[s * 2, 14.6, 8, 1], [s * 4.4, 17.4, 5.6, 1.2], [s * 7, 16.4, 2.6, 0.9]], 0, 0.05); b.kugel(s * 1.8, 12.4, 10, 0.75, 4); for (const x of [2, 4.4]) b.kette([[s * x, 9.6, 9, 0.8], [s * x, 7.2, 9.4, 0.3]], 6, 0.2); } b.kette([[0, 7.6, 6, 1.2], [0, 7.2, 11, 1], [0, 5.4, 13.4, 0.7]], 2, 0.04);
    return b.bild([KM, { P: TUERK }, { P: ROT }, { P: GOLD }, { P: ['#1c0c14', '#2c141c', '#401c24', '#54262c', '#683038'] }, { P: TUERK, glut: true }, { P: ['#a89880', '#d8c8a8', '#f8ecd0', '#fffaf0', '#ffffff'] }], 101); };
  const pfadF = { S: [[108, 324, 108, 420, 15]], N: [[108, 98, 108, 52, 13]], W: [[-12, 228, -80, 232, 10]], O: [[228, 228, 300, 232, 10]] };
  const wegD = (x, y) => { let m = 1e9; for (const L of Object.values(pfadF)) for (const [a, b, e, f, w] of L) { const vx = e - a, vy = f - b, t = cl(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy)); m = Math.min(m, hyp(a + vx * t - x, (b + vy * t - y)) - w); } // Vorplatz rings um die Pyramide
    const dx = Math.max(E1.x0 - E1.D - x, x - E1.x1 - E1.D, 0), dy = Math.max(E1.y0 - y, y - E1.y1 - E1.h, 0); return Math.min(m, hyp(dx, dy * 1.2) - 9); };
  const FAELLE = [[-2, -36, 47], [218, -36, 47]];

  // ======== Himmel und Karstberge ========
  const HOR = 58, BERGE = [[58, 24, 62, 0.62, 1], [160, 21, 56, 0.66, 2], [131, 15, 38, 0.46, 3], [84, 14, 46, 0.36, 4], [108, 19, 30, 0.2, 5], [40, 20, 38, 0.1, 6], [178, 20, 40, 0.1, 7], [146, 17, 24, 0.04, 8], [72, 17, 22, 0.04, 9]]; // x, halbe Breite, Höhe, Dunst
  const himmelF = (() => { const P = hexes(['#3f9fd0', '#74c2dc', '#b0e0dc', '#e8f4d0', '#fff2c0', '#fffbe6']); return (x, y) => { const v = (y + 34) / 92, l = Math.exp(-(((x - 126) / 80) ** 2 + ((y - 22) / 44) ** 2)), w = rausch(x / 30 + y / 40, y / 5 + 20) - 0.5; return ramp(P, 0.04 + v * 0.46 + l * 0.34 + w * 0.2 * cl(1.2 - v)); }; })();
  function hinten(c, V, klein, ohne) { const s = klein ? 1.8 : 0.55, BP = hexes(['#123e38', '#246048', '#4a8a56', '#8cb878', '#e4eeb4']), FP = hexes(['#3e5a5c', '#647e78', '#98a894', '#ccd0b0', '#fcf4d0']), DU = hexes(['#e4f0d0'])[0];
    const umriss = BERGE.map(([bx, w, h, , i]) => { const T = []; for (let x = bx - w - 6; x <= bx + w + 6; x += 0.5) { const u = (x - bx) / w; T.push(HOR - h * Math.pow(cl(1 - abs(u) ** 2.6), 0.55) + (rausch(x / 4.4 + i * 17, i) - 0.5) * 8 * cl(1.2 - abs(u))); } return x => { const j = Math.round((x - bx + w + 6) * 2); return j < 0 || j >= T.length ? 1e9 : T[j]; }; });
    field(c, V.x, V.y, V.w, HOR + 10 - V.y, s, (x, y) => { let z = himmelF(x, y); if (ohne) return z; for (let j = 0; j < BERGE.length; j++) { const [bx, w, h, du, i] = BERGE[j], y0 = umriss[j](x); if (y < y0 || y > HOR + 8) continue; const u = (x - bx) / w, r = rausch(x / 2.4 + i * 9, y / 9 + i) - 0.5, r2 = rausch(x / 5 + i * 5, y / 4) - 0.5, wald = (y - y0) < 5 + r2 * 10 || r2 > 0.16 || y > HOR - 6, l = 0.5 + u * 0.34 + r * (wald ? 0.3 : 0.7) + (y - y0 < 1.2 ? 0.2 : 0), q = ramp(wald ? BP : FP, l), nb = cl(du + ((y - (HOR - h)) / h) ** 2 * 0.36); z = [0, 1, 2].map(k => q[k] + (DU[k] - q[k]) * nb); } return z; }); if (ohne) return; glow(c, 128, 4, 54, '#fff6c8', 0.4, 36); for (const [x, y, w, h, a] of [[56, 40, 46, 5, 0.6], [150, 44, 56, 6, 0.6], [108, 54, 100, 8, 0.85], [92, 28, 30, 3, 0.4], [170, 26, 28, 3, 0.4]]) mist(c, x, y, w, h, '#fbfbe4', a); }

  // ======== Wasserfall ========
  const sturz = (c, x, y0, y1, t, g) => { const w = 9; c.save(); c.beginPath(); c.moveTo(x - w * 0.8, y0); c.quadraticCurveTo(x - w * 0.9, (y0 + y1) / 2, x - w * 1.2, y1); c.lineTo(x + w * 1.2, y1); c.quadraticCurveTo(x + w * 0.9, (y0 + y1) / 2, x + w * 0.8, y0); c.clip(); c.fillStyle = lin(c, x - w, 0, x + w, 0, [0, '#3c9cb4'], [0.28, '#9ce0e4'], [0.6, '#e6fcf8'], [1, '#5cb8c4']); c.fillRect(x - w * 1.4, y0, w * 2.8, y1 - y0); for (let i = 0; i < 32; i++) { const u = x + (h1(i, 3) - 0.5) * w * 2.2, l = 9 + h1(i, 5) * 18, q = fr(up(t) * (1.1 + h1(i, 6) * 0.7) + h1(i, 7)), y = y0 - l + q * (y1 - y0 + l); oval(c, u, y + l / 2, 0.35 + h1(i, 8) * 0.6, l / 2, i % 3 ? 'rgba(255,255,255,0.6)' : 'rgba(30,120,150,0.36)'); } c.restore(); for (let i = 0; i < 7; i++) { const q = fr(up(t) * 0.7 + i / 7); mist(c, x + (h1(i, 9) - 0.5) * 24, y1 + 1 - q * 12, 6 + q * 10, 4 + q * 7, '#f4fffc', 0.55 * sin(q * PI)); } for (let i = 0; i < 3; i++) { const q = fr(up(t) * 0.5 + i / 3); ring(c, x, y1 + 3, 9 + q * 10, 2.4 + q * 2.6, A('#ffffff', Math.round((1 - q) * 14) / 20), 0.6); } };
  const FEUER = [[79, 274], [137, 274], [80, 104], [136, 104]]; // Feuerschalen: vorn auf dem ersten Absatz, hinten am Fuß der Treppe

  // Bäume und Palmen am Rand: [x, y, Bild, gespiegelt, Größe]
  const BAEUME = [[-50, 88, 0, 3, 1.16], [266, 90, 1, 3, 1.16], [-54, 184, 1, 3, 1.14], [270, 180, 0, 3, 1.14], [-52, 286, 0, 0, 1.2], [268, 296, 1, 3, 1.2], [-46, 392, 1, 3, 1.24], [262, 396, 0, 0, 1.24], [30, 52, 0, 3, 0.66], [186, 52, 1, 3, 0.66]], PALMEN = [[-44, 136, 0, 1], [260, 132, 1, 1], [-46, 340, 0, 1.04], [262, 346, 1, 1.04], [-10, 420, 0, 0.9], [246, 418, 1, 0.9]];
  const baumB = (v, f, S) => fest('pyb' + v + f, S, k => WALD.eiche(k, v, f, 0.1, 0)), palmB = (v, S) => fest('pyp' + v, S, k => palme(k, v, 0.2));

  // ======== Landschaft ========
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.8 : 0.5, wD = raster(V, wegD, 3), welle = (x, y) => 0.5 + 0.24 * sin(x / 22 + 1.4 * sin(y / 26 + 0.6)) + 0.2 * sin(y / 16 + 1.5 * sin(x / 30 + 2)), p = {};
    const innen = (x, y) => cl(1.6 - hyp((x - 108) / 158, (y - 222) / 172) * 1.12 + (rausch(x / 14, y / 12) - 0.5) * 0.3);
    karte(c, V, res, (x, y, o) => {
      if (bau(x, y, o)) return;
      const g = welle(x, y), k = rausch(x / 7, y / 5.6), f = rausch(x / 1.6, y / 1.4), kl = 25 + (rausch(y / 9, x < 108 ? 1 : 2) - 0.5) * 12, fx = x < 108 ? -2 : 218, a = x < 108 ? x - fx : fx - x;
      if (y < 52 + (k - 0.5) * 6 && a < kl) { const n = abs(x - fx) < 11, w0 = x + (rausch(x / 9, y / 14) - 0.5) * 9, a1 = rausch(w0 / 5.4, y / 34 + 7), a2 = rausch(w0 / 2.1, y / 13), bank = fr((y + rausch(x / 12, 3) * 16) / 17); o.w = 1; o.m = 7; o.h = (1 - abs(a1 * 2 - 1)) * 7 + (1 - abs(a2 * 2 - 1)) * 1.8 - (n ? 4 : 0) + bank * 1.4; o.v = (k - 0.5) * 0.18 - (n ? 0.14 : 0) - (bank > 0.9 ? 0.14 : 0) + (bank < 0.12 ? 0.08 : 0) - 0.04; o.z = 40; o.m2 = 8; o.f = cl((rausch(x / 8, y / 6 + 9) - 0.52 + (bank < 0.3 ? 0.1 : -0.04)) / 0.12) * 0.9; return; }
      const i = innen(x, y), w = wD(x, y) + (k - 0.5) * 7; o.m = 6; o.m2 = 8; o.f = 1 - i; o.h = (g - 0.5) * 6 + (k - 0.5) * 0.3; o.z = 0; o.v = (g - 0.5) * 0.2 + (k - 0.5) * 0.16 + (f - 0.5) * 0.06 + i * 0.04 - 0.02;
      { const d = x - E1.x1 - E1.D + 3, m = Math.min(y - 146 - d * 0.5, E1.y1 + E1.h + 4 + d * 0.5 - y); if (d > 0 && m > 0) o.v -= 0.3 * cl((34 - d) / 9) * cl(m / 5); } // Schatten der Pyramide fällt nach rechts
      if (w < 3) { stein(x, y, 15, 10.4, 91, p); const u = cl((2.4 - w) / 4.4) * (h1(p.id * 99, 9) < 0.1 ? 0.25 : 1), fu = cl((1.2 - p.d) / 1.2); if (u > 0.05) { o.m2 = 2; o.f = u * (1 - fu * 0.8); o.h = o.h * (1 - u * 0.5) + (1 - fu) * 0.7 * u + (f - 0.5) * 0.3; o.v = o.v * 0.7 + 0.03 + (p.id - 0.5) * 0.12 + (k - 0.5) * 0.16 + (f - 0.5) * 0.07 - fu * 0.08; const mo = moosig(x, y, 0.6); if (mo) { o.f *= 1 - mo * 0.8; } } }
    }, [KALK, ROT, WEG, GOLD, TUERK, MOOS, WIESE, KLIPPE, GRUND], { amb: [1.02, 1, 0.97], key: 1.02, lang: 74, sch: 0.52, L: klein ? [] : FEUER.map(([x, y]) => [x, y, 14, 34, [1, 0.6, 0.26], 0.4]) });
    // Himmel und Berge zwischen den Klippen
    { const S = BS, cv = document.createElement('canvas'); cv.width = Math.ceil(V.w * S); cv.height = Math.ceil(98 * S); const d = cv.getContext('2d'); d.scale(S, S); d.translate(-V.x, -V.y); hinten(d, V, klein); d.globalCompositeOperation = 'destination-out'; d.fillStyle = lin(d, 0, 48, 0, 62, [0, 'rgba(0,0,0,0)'], [1, '#000']); d.fillRect(V.x, 48, V.w, 30); d.fillStyle = '#000'; for (const s of [0, 1]) { d.beginPath(); const X = s ? V.x + V.w + 4 : V.x - 4; d.moveTo(X, V.y - 2); for (let y = V.y - 2; y < 66; y += 1) { const b = 25 + (rausch(y / 9, s ? 2 : 1) - 0.5) * 12 + (rausch(y / 2.4, 5 + s) - 0.5) * 2 - 0.6; d.lineTo(s ? 218 - b : -2 + b, y); } d.lineTo(X, 66); d.fill(); } c.drawImage(cv, V.x, V.y, V.w, cv.height / S); }
    for (let i = 0; i < 10; i++) mist(c, 34 + i * 17, 55 + h1(i, 3) * 5, 26, 7, '#d8ecc8', 0.36);

    const oben = (x, y) => x > E1.x0 - E1.D - 2 && x < E1.x1 + E1.D + 2 && y > E1.y0 - 3 && y < E1.y1 + E1.h + 2 || x > -14 && x < 230 && y > 170 && y < 246, frei = (x, y, m = 4) => y > 62 && !oben(x, y) && wD(x, y) > m;
    if (!klein) for (let i = 0; i < 460; i++) { const x = V.x + r() * V.w, y = 62 + r() * 344; if (frei(x, y)) lf(c, x, y, 1.5 + r() * 2.2, -PI / 2 + (r() - 0.5) * 1.3, 0.36, r() < 0.5 ? 'rgba(8,72,44,0.5)' : 'rgba(210,240,120,0.42)'); }
    for (let i = 0; i < (klein ? 30 : 120); i++) { const x = V.x + r() * V.w, y = 62 + r() * 344; if (frei(x, y, 1)) bueschel(c, x, y, 3 + r() * 3.4, r, HALM); }
    for (const [x, y, k, m] of [[-28, 196, '#ff7eb0', 5], [246, 180, '#ffffff', 5]]) for (let j = 0; j < m; j++) { const u = x + (r() + r() - 1) * 13, v = y + (r() + r() - 1) * 7; if (frei(u, v, 2)) blume(c, u, v, 1.7 + r() * 0.5, k, r); }
    // Gras am Fuß der Mauern
    for (let i = 0; i < (klein ? 20 : 70); i++) { const s = r(), x = s < 0.7 ? E1.x0 - E1.D + r() * 212 : r() < 0.5 ? 0 : 216, y = s < 0.7 ? E1.y1 + E1.h + 1.4 : 146 + r() * 24; if (abs(x - 108) > 20 && !(s < 0.7 && r() < 0.4)) bueschel(c, x, y, 2.6 + r() * 2.6, r, HALM); }
    // Ranken über Kanten und Absätze
    const ranke = (x, y, l, s) => { const w = i => x + sin(i * 0.36 + s) * 1.6; for (let i = 0; i < 9; i++) lf(c, x + (h1(i, s) - 0.5) * 11, y - 1.4 + h1(i, s + 4) * 2.4, 3, h1(i, s + 6) * TAU, 1.5, HALM[fl(h1(i, s + 8) * 3)]); const P = []; for (let i = 0; i <= l; i += 1.5) P.push(w(i), y + i); line(c, SM + '0.4)', 1.4, ...P.map((v, i) => v + 0.7)); line(c, '#1c5a30', 0.7, ...P); for (let i = 0; i < l; i += 1.35) { const k = fl(i / 1.35), a = PI / 2 - (k % 2 ? 1 : -1) * (0.7 + h1(k, s) * 0.7), g = 3.2 * (1.1 - i / l * 0.5); lf(c, w(i), y + i, g, a, g * 0.5, HALM[fl(h1(k, s + 2) * 3.4)]); } };
    for (const [x, y, l, s] of [[34, 258, 15, 1], [43, 258, 9, 2], [170, 258, 18, 3], [184, 258, 8, 4], [22, 277, 15, 5], [192, 277, 18, 6], [147, 277, 11, 7], [71, 202, 12, 8], [139, 202, 8, 9]]) ranke(x, y, l, s);

    // ---- Bäume, Farne, Figuren ----
    const Z = [], SW = [], stell = (x, y, s, sf, bf) => { if (sf) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sf(); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s)]); }, fleck = (w = 12, h = 5) => () => { mist(c, w * 0.4, h * 0.4, w * 1.5, h * 1.5, '#04242a', 0.75); };
    const P = (x, y, v, s) => stell(x, y, s, () => WALD.palmS(c, v, 0.34), () => palmB(v, BS)), B = (x, y, v, f, s) => stell(x, y, s, fleck(24, 10), () => baumB(v, f, BS)), F = (x, y, v, s) => stell(x, y, s, fleck(), () => fest('pyf' + v, BS, k => WALD.farn(k, v))), G = (x, y, v, s) => stell(x, y, s, fleck(11, 5), () => fest('pyg' + v, BS, k => WALD.blattpflanze(k, v))), U = (x, y, v, f, s) => stell(x, y, s, fleck(13, 5), () => fest('pyu' + v + f, BS, k => WALD.busch(k, v, f, 0, 0)));
    for (const [x, y, v, f, s] of BAEUME) B(x, y, v, f, s);
    for (const [x, y, v, s] of PALMEN) P(x, y, v, s);
    for (const [x, y, k, s] of [[-48, 214, 'G', 0.9], [264, 212, 'F', 0.9], [-42, 246, 'F', 0.8], [258, 252, 'G', 0.85], [-34, 316, 'G', 0.8], [250, 314, 'F', 0.8], [-20, 378, 'F', 1], [34, 398, 'G', 0.9], [236, 380, 'G', 1], [48, 62, 'F', 0.74], [66, 58, 'G', 0.66], [152, 58, 'F', 0.7], [170, 62, 'G', 0.72], [86, 57, 'F', 0.6], [132, 57, 'G', 0.56]]) (k === 'F' ? F : G)(x, y, fl(abs(x)) % 2, s);
    for (const [x, y, v, f, s] of [[-52, 366, 0, 3, 1], [268, 368, 1, 0, 1], [-54, 120, 1, 3, 0.9], [272, 236, 0, 3, 0.9], [170, 386, 0, 3, 1.25]]) U(x, y, v, f, s);
    for (const [x, y, s, i] of [[-32, 232, 0.34, 1], [248, 330, 0.32, 0]]) stell(x, y, s, fleck(13, 5), () => WALD.fels(BS, i, 0));
    for (const [x, y] of C.pyr.KOPF) stell(x, y, 0.98, () => kastenSchatt(c, 12, 9, 26, 0.4), () => fest('pyk', BS, kopf));
    for (const x of [TS.x0 + 1, TS.x1 - 1]) stell(x, TS.y1 + 4, 0.8, () => kastenSchatt(c, 8, 8, 14, 0.4), () => fest('pysl', BS, schlange));
    for (const [x, y] of FEUER) stell(x, y + 8, 0.8, fleck(8, 3.4), () => fest('pys', BS, schale));
    if (klein) { for (const o of C.obst) { const f = { wmachine: maschine, pillar: k => saeule(k, 0), toxic: gift1, boomcr: k => kristall(k, 0) }[o.kind]; if (f) stell(o.x, o.y, 1, fleck(9, 4), () => f(BS)); } for (const [x, y] of FEUER) Z.push([y + 10, () => flame(c, x, y + 0.6, 11, x)]); Z.push([SY + 1, () => { glow(c, 108, SY - 25, 26, '#2ad0a8', 0.7); oval(c, 108, SY - 25, 7, 7, '#8af0dc'); ring(c, 108, SY - 25, 10, 10, '#f0c860', 1.2); }]); }
    for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    // Becken unter den Wasserfällen
    for (const [x, , y] of FAELLE) { oval(c, x, y + 4, 24, 7.4, SM + '0.6)'); oval(c, x, y + 3.4, 22, 6.2, '#1c7a8c'); oval(c, x, y + 3, 19, 5, '#46b4bc'); oval(c, x, y + 1.6, 12, 2.8, '#d8f8f4'); for (let i = 0; i < 9; i++) { const a = i / 9 * PI + 0.05, s = 0.24 + h1(i, x) * 0.1; put(c, WALD.fels(BS, i % 3, 0), x + cos(a) * 23, y + 5 + sin(a) * 5.4, s, s); } if (klein) sturz(c, x, FAELLE[0][1], y, x); }
    glow(c, 118, 120, 190, '#fff2b0', 0.16, 170); vignette(c, V, '#06302c', 0.3);
  });
  // Fortsetzung am Bildschirmrand: oben ohne Berge, sonst stünden sie dort gespiegelt auf dem Kopf
  let RB = null; (K.RAND = K.RAND || {})[ID] = a => { if (RB && RB.von === a.bg) return RB; const V = a.view, mal = ohne => { const cv = document.createElement('canvas'); cv.width = a.bg.width; cv.height = a.bg.height; const c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); if (ohne) { const q = document.createElement('canvas'); q.width = cv.width; q.height = cv.height; const d = q.getContext('2d'); d.scale(cv.width / V.w, cv.height / V.h); d.translate(-V.x, -V.y); hinten(d, V, false, true); d.globalCompositeOperation = 'destination-in'; d.fillStyle = lin(d, 24, 0, 192, 0, [0, 'rgba(0,0,0,0)'], [0.12, '#000'], [0.88, '#000'], [1, 'rgba(0,0,0,0)']); d.fillRect(V.x, V.y, V.w, 86); d.fillStyle = lin(d, 0, 34, 0, 56, [0, '#000'], [1, 'rgba(0,0,0,0)']); d.fillRect(V.x, V.y, V.w, V.h); c.drawImage(q, 0, 0); } return cv; }; RB = mal(false); RB.spiegel = mal(true); RB.von = a.bg; return RB; };

  // Bäume stehen vor allem, was hinter ihrem Stamm am Boden liegt (Tore, Teich, Gras). Dafür wird der Baum aus dem fertigen Hintergrund ausgeschnitten und nach dem Boden noch einmal gemalt, aber unter den Karten, sonst verdeckt er sie
  let VG = null; const davor = g => {
    if (VG && VG.von === g.bg) return VG; const V = g.view, S = g.bg.width / V.w, A = g.sim.arena, FL = [...A.haz.map(h => [h.x, h.y, h.rx * 1.3, h.ry * 1.4, h.ry * 1.4]), ...A.grass.map(h => [h.x, h.y, h.rx * 1.2, h.ry + 14, h.ry * 1.2]), ...A.ports.flatMap(p => [p.a, p.b]).map(([x, y]) => [x, y, 20, 16, 13])]; VG = []; VG.von = g.bg;
    for (const [x, y, q, s] of [...BAEUME.map(([x, y, v, f, s]) => [x, y, () => baumB(v, f, sk(g)), s]), ...PALMEN.map(([x, y, v, s]) => [x, y, () => palmB(v, sk(g)), s])]) {
      if (!FL.some(([a, b, rx, o, u]) => b < y && abs(a - x) < rx + 34 * s && b + u > y - 58 * s)) continue;
      const b = q(), w = b.w * s, h = b.h * s, x0 = x - b.ox * s, y0 = y - b.oy * s, cv = document.createElement('canvas'); cv.width = Math.ceil(w * S); cv.height = Math.ceil(h * S); const c = cv.getContext('2d'); c.scale(S, S); c.translate(-x0, -y0); put(c, b, x, y, s, s); c.globalCompositeOperation = 'source-in'; c.drawImage(g.bg, V.x, V.y, V.w, V.h); VG.push([cv, x0, y0, cv.width / S, cv.height / S]);
    } return VG; };
  K.WARM[ID] = S => [...[...new Set(BAEUME.map(([, , v, f]) => v + ',' + f))].map(q => q.split(',')).map(([v, f]) => () => baumB(+v, +f, S)), () => palmB(0, S), () => palmB(1, S)]; // im Voraus rechnen, damit der Kampf ohne Ruckler beginnt
  (K.TEILE = K.TEILE || {})[ID] = g => [[-1e3, c => { for (const q of davor(g)) c.drawImage(...q); }]];

  // ======== Leben: Wasserfälle, Feuer, leuchtende Augen ========
  K.LI[ID] = [[108, SY, 36, '#5affe0', 0.2], ...FEUER.map(([x, y]) => [x, y, 24, '#ffa04a', 0.32, 1]), [-2, 48, 30, '#c0fff0', 0.14], [218, 48, 30, '#c0fff0', 0.14]];
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const S = g.sim, on = g.totemT != null && t - g.totemT < 1.2; for (const [x, y0, y1] of FAELLE) sturz(c, x, y0, y1, t + x, g);
    for (const [x, y] of FEUER) { glow(c, x, y - 5, 20, '#ff9a3a', 0.4 + 0.08 * sin(t * 11 + x)); flame(c, x, y + 0.6, 11, t + x); if (rnd() < 0.05) g.part(x, y - 8, (rnd() - 0.5) * 6, -16, 0.9, '#ffb04a', 1); }
    for (const [x, y] of C.pyr.KOPF) for (const u of [-4.9, 4.9]) glow(c, x + u, y - 14.6, on ? 14 : 5.6, '#3affd8', on ? 0.95 : 0.4 + 0.15 * sin(t * 2 + x));
    for (const o of S.rocks) { if (!(o.hp > 0) && o.kind !== 'wmachine') continue; const q = o.kind; put(c, spr('pyos' + q, 70, 40, 20, 14, c => { if (q === 'pillar') { poly(c, [-5, 2, 5, 3, 24, 10, 26, 5, 6, -3], SM + '0.42)'); oval(c, 0, 1, 8, 4.4, SM + '0.42)'); } else if (q === 'wmachine') kastenSchatt(c, 14, 11, 26, 0.4); else { oval(c, 2, 1, 12, 5, SM + '0.4)'); oval(c, 9, 3.4, 9, 4, SM + '0.26)'); } }), o.x, o.y); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * 0.35; glow(c, SX + cos(a) * 21.4, SY + sin(a) * 15.4, 3.2, '#8affe0', 0.55); }
  };
  K.LICHT[ID] = (g, c, t, V) => { const w = g.sim.env && g.sim.env.wx; c.globalCompositeOperation = 'lighter'; if (!w || w.k === 'sun') for (let i = 0; i < 4; i++) { const x = 0 + i * 46 + sin(t * 0.1 + i) * 8, a = 0.05 + 0.025 * sin(t * 0.36 + i * 1.9); c.fillStyle = lin(c, 0, V.y, 0, 330, [0, A('#fff2b0', Math.round(a * 200) / 200)], [1, 'rgba(255,242,176,0)']); c.beginPath(); c.moveTo(x, V.y); c.lineTo(x + 20, V.y); c.lineTo(x + 100, 330); c.lineTo(x + 46, 330); c.fill(); } for (let i = 0; i < (g.lite ? 2 : 4); i++) mist(c, V.x - 80 + (up(t) * (4 + i * 1.2) + i * 117) % (V.w + 160), 66 + i * 98, 76, 15, '#6a9080', 0.14); c.globalCompositeOperation = 'source-over'; };
  K.OBER[ID] = (g, c, t, V) => { for (let i = 0; i < (g.lite ? 7 : 20); i++) { const p = up(t) * (g.windy ? 0.14 : 0.03 + h1(i, 2) * 0.02) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + fr(h1(i, n) + q * 0.4) * V.w, y = V.y + 60 + h1(i, n + 5) * (V.h - 70) - q * 24 + sin(t * 1.1 + i) * 5; if (i % 5 === 0) al(c, Math.min(1, q * 6, (1 - q) * 6), () => { const z = cos(t * 2.6 + i); oval(c, x, y + q * 70, 2.2, 0.5 + abs(z), z < 0 ? '#2c7a38' : '#94cc4a', t + i); }); else glow(c, x, y, 1.9, i % 2 ? '#fff6b0' : '#d0ff9a', 0.65 * sin(q * PI)); } if (K.brkMalen) K.brkMalen(g, c, t); };
})(typeof window !== 'undefined' ? window : self);
