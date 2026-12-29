// Inselroute (neu gemalt): Sandinsel mit Wiese in einer türkisen Lagune, ein Teich, Palmen, ringsum Riff, hinten eine Vulkaninsel und der Leuchtturm.
// Gleicher Stil wie Kanto-Garten und Geisterfriedhof: gerechnetes Gelände mit Licht und Schatten, Palmen und Felsen als kleine 3D-Modelle. Wünsche von Jan: hell, Blick etwas steiler von oben, weiche Schatten, keine Tiere, keine Riesenmuschel, kein Steinkreis, keine Quellen, keine Säulen im Meer. Regeln in arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, rad, oval, glow, mist, spr, put, al, bolt } = K;
  const D = root.ArenaHD2, { TG, field, ramp, hexes, fbm, cells, vignette, arena, poly, lf, inP } = D, { line, ring } = K.DORF, W = K.WFX, { Bau: Bau0, brocken, neu, RINDE, GLUT } = K.BAU;
  const { WALD, karte, rausch, raster, fest, ersetze, stufe, sk, riss, zylinder, reif, bueschel, blume, wiegen } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'island', C = ARENAS[ID], F = C.feet.p, SM = 'rgba(16,20,34,', HOR = 4;
  // Modelle dieser Karte: Blick steiler von oben als sonst (KIPP in arena-drache.js: 0,5)
  const KT = cos(0.76), ST = sin(0.76);
  class Bau extends Bau0 {
    pkt(x, y, z) { const X = x * this.cy + z * this.sy, Q = z * this.cy - x * this.sy; return [X, Q * ST - y * KT, Q * KT + y * ST]; }
    nrm(x, y, z) { const X = x * this.cy + z * this.sy, Q = z * this.cy - x * this.sy; return [X, y * KT - Q * ST, Q * KT + y * ST]; }
  }
  // ======== Farben ========
  const SEE = ['#0e4a68', '#1a7694', '#2fa6b4', '#74d4cc', '#d8f6e8'], RIFF = ['#185264', '#2e7c80', '#5aa498', '#96ccb0', '#d8eccc'], SAND = ['#7a5a3e', '#b28e60', '#dcbc88', '#f4deac', '#fff6d8'], NASS = ['#6a523e', '#947454', '#c2a078', '#e0c498', '#f4e4c0'], GRAS = ['#204824', '#3a6c2c', '#5e9236', '#94ba4c', '#d6e488'], SCHAUM = ['#8ab4b8', '#bcd8d6', '#e0eeea', '#f6fbf8', '#ffffff'];
  const MOO = ['#16280f', '#2c481a', '#4e7428', '#84a03c', '#c4d668'], FELS = ['#343c42', '#606a6c', '#929a94', '#c4c8b8', '#f2f0dc'], LAUB = ['#143c20', '#24682e', '#449a3a', '#8cc84a', '#dcf080'], STAMM = ['#231810', '#4c3824', '#7c6040', '#ae8e62', '#dcc296'], HOLZ = ['#1c120c', '#46301e', '#785638', '#aa8258', '#dcb888'], GOLD = ['#5c3a0c', '#a06c1c', '#dca83a', '#ffe07a', '#fff8d0'];
  TG[ID] = ['#1c4a1e', '#2f6e26', '#56992e', '#97c044', '#e2ea88'];
  const STEINF = [{ P: FELS, rau: 0.5, moos: 0.94, mo: MOO }];

  // ======== Umrisse ========
  // Abstand zur Fläche der Füße (innen positiv), dazu der Strandsaum: s = 0 ist die Wasserlinie
  const abst = (x, y) => { let d = 1e9; for (let i = 0; i < F.length; i++) { const [a, b] = F[i], [e, f] = F[(i + 1) % F.length], vx = e - a, vy = f - b, t = cl(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy)); d = Math.min(d, hyp(a + vx * t - x, b + vy * t - y)); } return inP(F, x, y) ? d : -d; };
  const saum = (x, y) => abst(x, y) + 9 + (rausch(x / 13, y / 11) - 0.5) * 6 + (rausch(x / 30 + 7, y / 26) - 0.5) * 7;
  const tiefe = y => { const p = cl((y - HOR) / 60, 0, 1); return 18.75 * Math.log(1.2 + 3.2 * p) + Math.max(0, y - HOR - 60) / 4.4; }; // Wellenreihen rücken zum Horizont hin zusammen
  // Linie mit festem Abstand zur Wasserlinie: von der Mitte nach außen suchen
  const LINIEN = {}, linie = s => LINIEN[s] || (LINIEN[s] = Array.from({ length: 120 }, (_, i) => { const a = i / 120 * TAU, u = cos(a), v = sin(a); let lo = 40, hi = 190; for (let j = 0; j < 14; j++) { const m = (lo + hi) / 2; if (saum(108 + u * m, 196 + v * m) > s) lo = m; else hi = m; } return [108 + u * lo, 196 + v * lo]; }));
  const zug = (c, P) => { P.forEach(([x, y], i) => { const [a, b] = P[(i + 1) % P.length]; i ? c.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2) : c.moveTo((x + a) / 2, (y + b) / 2); }); const [x, y] = P[0], [a, b] = P[1]; c.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); c.closePath(); };
  // Rasenflächen: Mitte [x, y, rx, ry]
  const RASEN = [[112, 192, 54, 44], [66, 214, 30, 22], [146, 152, 26, 24], [150, 222, 24, 16], [14, 182, 17, 12], [200, 220, 15, 11], [38, 262, 17, 10], [186, 146, 16, 10], [84, 150, 18, 12]];

  // ======== Modelle ========
  // Palme: gebogener Stamm mit Ringen, Wedel in zwei Lagen, Kokosnüsse. st 1 = zerzaust, 2 = Stumpf
  const palme = (k, v, st) => { const b = new Bau(84, 78, 42, 64, k, 0), s = v ? -1 : 1, S = [[0, -1, 0, 3], [s * 1.2, 8, 0, 2.2], [s * 3.6, 18, 0, 1.85], [s * 6.6, 28, 0, 1.65], [s * 10, 37, 0, 1.8]], M = [{ P: STAMM, rau: 0.3 }, { P: LAUB }, { P: ['#2c1c0c', '#5a3c1a', '#8a6230', '#ba8e50', '#e4c08a'] }, { P: ['#143018', '#2c5c24', '#558c30', '#98bc48', '#e0e88c'] }, { P: SAND }];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + v; b.kette([[cos(a) * 1.6, 1.2, sin(a) * 1.6, 1.1], [cos(a) * 4.4, -0.4, sin(a) * 4, 0.4]], 0); }
    for (let i = 0; i < (st === 2 ? 1 : 4); i++) for (let j = 0; j < 9; j++) { const q = j / 9, a = S[i], e = S[i + 1]; b.kugel(a[0] + (e[0] - a[0]) * q, a[1] + (e[1] - a[1]) * q, 0, (a[3] + (e[3] - a[3]) * q) * (j % 2 ? 1.06 : 0.92), 0, j % 2 ? 0.06 : -0.08); }
    if (st === 2) { b.klotz(s * 1.2, 7.4, 0, brocken(v + 4, 2.4, { h: 0.5 }), 3.4, 4, -0.05); return b.bild(M, v + 5); }
    const T = S[4]; for (let i = 0; i < 12; i++) { if (st && i % 3 === 0) continue; const a = i / 12 * TAU + v * 0.4; WALD.wedel(b, T[0], T[1] + 1, T[2], a, 20 + h1(i, v) * 6, (st ? 4 : 8) + h1(i, v + 2) * 4, 1, 14, 3.4); } for (let i = 0; i < 5; i++) WALD.wedel(b, T[0], T[1] + 2, T[2], i * 1.26 + 0.5, 15, st ? 8 : 13, 3, 12, 2.8); for (let i = 0; i < (st ? 2 : 6); i++) b.kugel(T[0] + cos(i * 1.05) * 2.4, T[1] - 1.2, T[2] + sin(i * 1.05) * 2.4, 1.75, 2); return b.bild(M, v + 5); };
  const weich = (c, f, a, w = 2.6, n = 18) => { for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n) * w, z = i * 2.4; c.save(); c.translate(cos(z) * q, sin(z) * q * 0.75); f(c, a / n); c.restore(); } }; // verschwommen: viele versetzte, blasse Lagen
  const palmSch = (c, v) => { weich(c, (c, a) => WALD.palmS(c, v, a), 0.52, 3.2, 20); mist(c, 0.6, 1, 8, 4, '#101422', 0.3); };
  // Leuchtturm: gemauerter Turm mit roten Bändern, Galerie, Laterne
  const turm = k => { const b = new Bau(44, 84, 22, 70, k, 0); for (let i = 0; i < 9; i++) b.klotz((i - 4) * 3.6, 1 + (4 - abs(i - 4)) * 0.8, (i % 3) * 2.4 - 1, brocken(i + 60, 5), 7, 3); for (let j = 0; j < 6; j++) zylinder(b, 0, 5 + j * 7.4, 5 + j * 7.4 + 7.4, 0, 6.6 - j * 0.42, 6.2 - j * 0.42, j % 2 ? 1 : 0, 0, 24); zylinder(b, 0, 49.4, 51, 0, 6, 6, 2, 0, 20); reif(b, 54, 5.6, 0.35, 2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.kette([[cos(a) * 5.6, 51, sin(a) * 5.6, 0.3], [cos(a) * 5.6, 54, sin(a) * 5.6, 0.3]], 2); } zylinder(b, 0, 51, 58, 0, 3.3, 3.3, 4, 0, 10); zylinder(b, 0, 57.4, 63.6, 0, 5.2, 0.7, 1, 0, 18); b.kugel(0, 64.4, 0, 1, 5); for (const [y, z] of [[16, 6.2], [32, 5.2]]) b.kiste(0.4, y, z, 1, 1.9, 0.6, 2); return b.bild([{ P: ['#6a6258', '#a49a8a', '#d4cab4', '#f2ead6', '#fffdf2'], rau: 0.16 }, { P: ['#54120e', '#8e2a20', '#c04a34', '#e47c58', '#ffc0a0'], rau: 0.16 }, { P: ['#14181c', '#2c343a', '#505a60', '#889296', '#ccd4d4'] }, STEINF[0], { P: GLUT, glut: true }, { P: GOLD }], 5); };
  // Ruderboot, vom Bug her leicht gedreht
  const boot = k => { const b = new Bau(56, 34, 28, 20, k, 0.32), n = 14, R = q => { const w = sin(PI * Math.min(1, q * 0.86 + 0.14)) ** 0.6; return [-19 + q * 38, w * 7.6, 3 + (q - 0.5) ** 2 * 11]; }; for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= n; i++) { const [x, w, y] = R(i / n); P.push([x, y * (0.3 + j * 0.24) - 0.4 + j * 0.5, s * w * (0.5 + j * 0.17), 1.1]); } b.kette(P, j === 3 ? 1 : 0, (j % 2) * 0.08 - 0.03, 0.3); } for (let i = 1; i < n; i++) { const [x, w] = R(i / n); b.kette([[x, 0.4, -w * 0.5, 0.8], [x, 0.4, w * 0.5, 0.8]], 2, i % 2 ? 0.05 : -0.05); } for (const q of [0.3, 0.55, 0.78]) { const [x, w] = R(q); b.kiste(x, 3.4, 0, 1.6, 0.5, w * 0.9, 0, 0.12); } b.kette([[-12, 5.4, 9, 0.5], [12, 5, -8, 0.5]], 0, 0.14); return b.bild([{ P: HOLZ, rau: 0.3 }, { P: ['#0c3438', '#1c646a', '#3c9a98', '#84ccc0', '#dcf4e4'], rau: 0.2 }, { P: HOLZ.map(q => mix(q, '#201410', 0.35)) }], 9); };

  K.INSEL = { Bau, palme, palmSch }; // auch für arena-strand.js

  // ======== Landschaft ========
  const NADELN = [[-14, 112, 0.66, 0], [70, 319, 0.6, 1]], BOOT = [201, 308], TURM = [212, 25];
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.7 : 0.5, S = raster(V, saum, 2), q = cells(23), qk = cells(41), B = { x: V.x, y: HOR, w: V.w, h: V.y + V.h - HOR };
    const ras = raster(V, (x, y) => { let m = -9; for (const [a, b, rx, ry] of RASEN) m = Math.max(m, (1 - hyp((x - a) / rx, (y - b) / ry)) * Math.min(rx, ry)); return m; }, 2);
    karte(c, B, res, (x, y, o) => {
      const g = rausch(x / 26, y / 20), k = rausch(x / 7, y / 5.6), f = rausch(x / 1.6, y / 1.4), s = S(x, y);
      if (s < 0) { // Meer: hell am Strand, Riffe, dann tiefes Wasser. Nach hinten werden die Wellen flacher
        const p = cl((y - HOR) / 60, 0.12, 1), tief = cl(-s / 58) * 0.8 + cl((50 - y) / 60) * 0.3, Y = tiefe(y), w = rausch(x / 13, Y), w2 = rausch(x / 3.6 + 50, Y * 2.1), riff = cl((rausch(x / 17 + 80, y / 13) - 0.54) / 0.08) * cl(-s / 9) * cl((64 + s) / 24) * p, [d] = q(x / 15 + (k - 0.5) * 0.7, Y * 0.48 + (k - 0.5) * 0.7);
        o.m = 0; o.h = (w - 0.5) * 1.9 * p + (w2 - 0.5) * 0.4; o.z = 0; o.v = 0.24 - tief * 0.6 + (g - 0.5) * 0.12 + (w2 - 0.5) * 0.05 + cl(1 - d / 0.11) * 0.14 * (1 - tief) * p; if (riff > 0) { const [e, id] = qk(x / 5.2, y / 4); o.m2 = 1; o.f = riff * 0.6; o.v += riff * (-0.1 + (id - 0.5) * 0.12 + (w2 - 0.5) * 0.3 - cl(0.2 - e) * 0.2); }
        const sch = cl(1 + s / 2.6) + cl(1 - abs(s + 7 + (k - 0.5) * 5) / 0.9) * cl((f - 0.34) / 0.2) * 0.75; if (sch > 0) { o.m2 = 4; o.f = cl(sch * (0.6 + f * 0.7)); o.v += sch * 0.2; } return; }
      const rand = ras(x, y) + (k - 0.5) * 6 + (f - 0.5) * 0.9;
      if (rand > 0) { const p = cl(rand / 1.6), kahl = cl((rausch(x / 13 + 60, y / 10) - 0.6) / 0.1) * 0.7 * cl((hyp(x - 108, (y - 196) * 1.2) - 44) / 10); o.m = 3; o.m2 = 2; o.f = kahl; o.h = 5 + p * 1.5 + (g - 0.5) * 3 + (k - 0.5) * 0.4 + (f - 0.5) * 0.24; o.v = (g - 0.5) * 0.26 + (k - 0.5) * 0.14 + (f - 0.5) * 0.09 - 0.02 - (1 - p) * 0.12; return; }
      const nass = cl((8 - s + (k - 0.5) * 5) / 3), rip = sin(y * 1.15 + sin(x * 0.06) * 4 + g * 16) * 0.5 + 0.5; o.m = 2; o.m2 = 5; o.f = nass; o.h = cl(s / 22) * 6 + (g - 0.5) * 3.6 + (k - 0.5) * 0.5 * (1 - nass) + (f - 0.5) * 0.14 + rip * 0.2 * (1 - nass) * cl((g - 0.36) * 6); o.v = (g - 0.5) * 0.14 + (k - 0.5) * 0.05 + (f - 0.5) * 0.05 + 0.02 - nass * 0.02; if (rand > -1.8) o.v -= 0.1 * (1 + rand / 1.8); if (s < 1.4) { o.m2 = 4; o.f = cl(1 - s / 1.4) * 0.8; }
    }, [SEE, RIFF, SAND, GRAS, SCHAUM, NASS], { amb: [1.05, 1.03, 0.98], key: 0.99, lang: 11, sch: 0.22 });

    // Himmel: Sonne hinter Wolkentürmen, links die Vulkaninsel, rechts der Leuchtturm
    { const MX = 128, MY = -12, HI = hexes(['#4a98cc', '#7cc0e0', '#b4e0e8', '#ececd4', '#fff4dc']), WO = hexes(['#7890a4', '#a8b4ba', '#d8d4cc', '#fbf0dc', '#ffffff']); c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, HOR - V.y); c.clip();
      const wn = (x, y) => rausch(x / 30 + 11, y / 17 + 4) * 0.58 + rausch(x / 11 + 3, y / 8) * 0.28 + rausch(x / 4, y / 3.4) * 0.14;
      field(c, V.x, V.y, V.w, HOR - V.y + 1, klein ? 1.6 : 0.6, (x, y) => { const h = cl((y - V.y) / (HOR - V.y)), l = Math.exp(-hyp(x - MX, (y - MY) * 1.3) / 46), z = ramp(HI, 0.05 + h * 0.62 + l * 0.42), n = wn(x, y), w = cl((n - 0.5 - (1 - h) * 0.05) / 0.07); if (w <= 0) return z; const e = ramp(WO, 0.6 + (n - wn(x - 2.4, y - 2.8)) * 4.4 + l * 0.25 - cl((n - 0.62) * 1.4)); return z.map((a, i) => a + (e[i] - a) * w * 0.94); });
      glow(c, MX, MY, 46, '#fff0c8', 0.4);
      // Vulkaninsel: Hänge mit Rippen, unten Dschungel, Wasserfall
      const berg = (x0, x1, sp, hh, seed, P, dunst) => { const H0 = x => { const t = (x - x0) / (x1 - x0); if (t <= 0 || t >= 1) return 0; const m = (sp - x0) / (x1 - x0), a = t < m ? t / m : (1 - t) / (1 - m); return hh * (a ** 1.5 * 0.86 + 0.14 * Math.min(1, a * 5)) + (rausch(x / 6 + seed, seed) - 0.5) * 5 * Math.min(1, a * 4); }, R = hexes(P), GR = hexes(GRAS); field(c, x0, HOR - hh - 5, x1 - x0, hh + 5, klein ? 1.2 : 0.4, (x, y) => { let h = H0(x); if (abs(x - sp) < 5) h = Math.min(h, hh * 0.9 + (rausch(x, seed) - 0.5) * 2); const t = HOR - y; if (t > h) return [0, 0, 0, 0]; const wx = x + (x - sp) * (1 - t / hh) * 0.2, n = rausch(wx / 3.2 + seed, y / 9) - 0.5, n2 = rausch(x / 1.1, y / 0.9) - 0.5, li = (rausch((wx - 1.4) / 3.2 + seed, y / 9) - 0.5 - n) * -2.6, wald = cl((0.6 - t / hh + n * 0.5) / 0.12); const b1 = rausch(x / 2.6 + seed, y / 2) - rausch((x - 0.9) / 2.6 + seed, (y - 0.9) / 2), z = ramp(R, 0.5 - (x > sp ? 0.14 : -0.08) + li * 0.8 + n2 * 0.12), g2 = ramp(GR, 0.34 - (x > sp ? 0.12 : -0.06) + li * 0.3 - b1 * 1.5 + n2 * 0.2), D0 = [168, 200, 204]; return z.map((a, i) => { const b = a + (g2[i] - a) * wald; return b + (D0[i] - b) * (dunst + (1 - t / hh) * 0.12); }).concat(cl((h - t) / 0.7)); }); };
      berg(50, 116, 78, 8, 7, ['#3c4c54', '#5c6c70', '#8c9890', '#bcc0ac', '#e4e0c8'], 0.6); berg(-60, 62, 2, 25, 3, ['#44444c', '#6a6466', '#968e86', '#c4b8a4', '#ece0c4'], 0.24);
      for (let i = 0; i < 5; i++) mist(c, 3 + i * 3 + h1(i, 3) * 2, -22 - i * 2, 5 + i * 1.6, 2.4 + i * 0.5, '#e8e0d4', 0.4); mist(c, 16, HOR - 1, 80, 4, '#dcece8', 0.6); mist(c, 108, HOR, 160, 3.4, '#f0ead4', 0.6); c.restore(); }
    // Horizont weich, Sonnenstraße auf dem Wasser
    c.fillStyle = 'rgba(240,236,214,0.5)'; c.fillRect(V.x, HOR - 0.4, V.w, 0.8); mist(c, 108, HOR + 3, 170, 6, '#bcd8d4', 0.5); for (let i = 0; i < (klein ? 20 : 90); i++) { const y = HOR + 1 + r() * r() * 44, w = 3 + (y - HOR) * 0.5; oval(c, 128 + (r() - 0.5) * w * 2, y, 1 + r() * 3.4, 0.25 + r() * 0.3, 'rgba(255,244,212,' + (0.7 - (y - HOR) / 74).toFixed(2) + ')'); }

    const Z = [], SW = [], stell = (x, y, s, sch, bf, rot = 0) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s, rot)]); };
    const nass = (x, y, w, h) => { mist(c, x + 2, y + 3, w * 1.5, h * 2, '#06262e', 0.5); for (const [k, a] of [[1.34, 0.28], [1.1, 0.8]]) { c.strokeStyle = 'rgba(236,250,246,' + a + ')'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26 * TAU, j = 1 + (h1(i % 26, x) - 0.5) * 0.18; c.lineTo(x + cos(t) * w * k * j, y + sin(t) * h * k * j); } c.stroke(); } };
    // Dinge im Wasser: erst Schaum, dann das Modell, der Fuß verschwindet im Wasser
    const imWasser = (x, y, w, h, bf, s, rot = 0) => { SW.push(() => nass(x, y, w, h)); Z.push([y, () => { put(c, bf(), x, y, s, s, rot); mist(c, x, y + h * 0.9, w * 1.1, h * 0.7, '#5cb4ae', 0.62); }]); };
    imWasser(TURM[0], TURM[1] + 5, 15, 2.4, () => fest('itu', BS, turm), 0.68); for (const [x, y, s, i] of NADELN) imWasser(x, y, 14 * s, 6 * s, () => WALD.fels(BS, i, 0, STEINF, 'in'), s);
    imWasser(BOOT[0], BOOT[1], 17, 6, () => fest('ibt', BS, boot), 0.9);

    // Bewuchs: Halme, Farn, Hibiskus, Muscheln, Treibholz
    const frei = (x, y) => S(x, y) > 5 && !C.haz.some(h => hyp((x - h.x) / (h.rx + 5), (y - h.y) / (h.ry + 5)) < 1), HALM = ['#1f4a22', '#3f7430', '#86a848', '#c0cc74'];
    if (!klein) for (let i = 0; i < 800; i++) { const x = V.x + r() * V.w, y = 90 + r() * 215; if (frei(x, y) && ras(x, y) > 0) lf(c, x, y, 1.5 + r() * 2, -PI / 2 + (r() - 0.5) * 1.2, 0.35, r() < 0.5 ? 'rgba(20,50,24,0.3)' : 'rgba(196,212,120,0.28)'); }
    for (let i = 0; i < (klein ? 60 : 340); i++) { const x = V.x + r() * V.w, y = 90 + r() * 215, g = ras(x, y); if (frei(x, y) && g > -2 && (g < 3 || r() < 0.3)) bueschel(c, x, y, 3 + r() * 3.6, r, HALM); }
    for (const [x, y, k] of [[134, 162, '#f0605c'], [68, 226, '#f8c05c'], [152, 228, '#f0605c'], [58, 206, '#fff0dc'], [148, 142, '#f8a0a8'], [92, 160, '#fff0dc'], [44, 262, '#f0605c']]) for (let j = 0; j < 6; j++) { const u = x + (r() - 0.5) * 14, v = y + (r() - 0.5) * 8; if (frei(u, v)) blume(c, u, v, 1.6 + r() * 0.6, k, r); }
    for (const [x, y, s, n] of [[86, 163, 0.42, 0], [140, 168, 0.4, 1], [56, 226, 0.42, 1], [148, 231, 0.38, 0]]) stell(x, y, s, c => oval(c, 4, 1.6, 12, 5, SM + '0.4)'), () => fest('ibp' + n, BS, k => WALD.blattpflanze(k, n)));
    if (!klein) for (let i = 0; i < 150; i++) { const x = V.x + r() * V.w, y = 90 + r() * 220; if (!frei(x, y) || ras(x, y) > -3) continue; const s = 0.4 + r() * 0.7; oval(c, x + 0.4, y + 0.4, s * 1.2, s * 0.8, SM + '0.35)'); oval(c, x, y, s, s * 0.7, ['#fff4e0', '#b89a74', '#e0b8a0', '#8c7660'][i % 4]); }
    const muschelchen = (x, y, s, k, w) => { c.save(); c.translate(x, y); c.rotate(w); c.scale(s, s); oval(c, 0.6, 0.7, 2.6, 1.9, SM + '0.4)'); c.fillStyle = k; c.beginPath(); c.moveTo(0, 1.8); for (let i = 0; i <= 6; i++) { const a = PI + i / 6 * PI; c.lineTo(cos(a) * 2.7, sin(a) * 2.4 + 0.4 - (i % 2) * 0.25); } c.closePath(); c.fill(); for (let i = 1; i < 6; i++) { const a = PI + i / 6 * PI; line(c, 'rgba(110,60,50,0.45)', 0.3, 0, 1.6, cos(a) * 2.4, sin(a) * 2.1 + 0.4); } c.restore(); };
    for (const [x, y, k, w] of [[34, 122, '#f6d0c0', 0.4], [206, 178, '#fbe6cc', -0.5], [118, 286, '#e8a898', 0.2], [6, 214, '#fbe6cc', 0.9], [96, 108, '#f6d0c0', -0.3], [196, 256, '#e8a898', 0.6], [70, 286, '#fbe6cc', -0.7]]) muschelchen(x, y, 0.95, k, w);
    for (const [x, y, l, w] of [[162, 112, 15, 0.16], [22, 226, 13, -0.4], [176, 268, 12, 0.5]]) { c.save(); c.translate(x, y); c.rotate(w); c.lineCap = 'round'; line(c, SM + '0.4)', 3, -l / 2 + 1.4, 1.8, l / 2 + 1.4, 1.8); line(c, '#5e4c3c', 2.9, -l / 2, 0, l / 2, 0); line(c, '#a8947a', 1.7, -l / 2, -0.5, l / 2, -0.5); line(c, '#dccbb0', 0.6, -l / 2 + 1, -0.9, l / 2 - 2, -0.9); line(c, '#8c7860', 1.2, l * 0.12, -0.6, l * 0.3, -4); c.restore(); }
    for (const [x, y, s, i] of [[132, 126, 0.24, 1], [78, 264, 0.22, 2], [196, 200, 0.2, 0], [34, 180, 0.22, 1]]) stell(x, y, s, c => oval(c, 4, 2, 15, 6, SM + '0.5)'), () => WALD.fels(BS, i, 0, STEINF, 'in'));

    if (klein) for (const o of C.obst) { const v = o.x < 108 ? 0 : 1, f = { palm: () => fest('ipa' + v + '0', BS, k => palme(k, v, 0)), rock: () => WALD.fels(BS, 0, 0, STEINF, 'in') }[o.kind]; stell(o.x, o.y, o.kind === 'rock' ? 0.8 : 1, o.kind === 'palm' ? c => palmSch(c, v) : c => oval(c, 3, 1, 13, 5, SM + '0.4)'), f); }
    if (klein) { for (const h of C.haz) put(c, K.UFER[ID](h, 'norm'), h.x, h.y); }
    for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    glow(c, TURM[0], TURM[1] - 29.5, 9, '#ffe0a0', 0.45); glow(c, V.x + 20, V.y + 80, 190, '#fff0c8', 0.14, 200); vignette(c, V, '#0c3c58', 0.16);
  });

  // ======== Lagunentümpel ========
  K.UFER[ID] = (h, st) => spr('ium' + h.x + st, h.rx * 2 + 34, h.ry * 2 + 34, h.rx + 17, h.ry + 17, c => {
    const r = rng(h.x * 7 + 3), rx = h.rx, ry = h.ry, S = k => { c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, w = 1 + 0.06 * sin(a * 3 + h.x) + 0.035 * sin(a * 7); c.lineTo(cos(a) * rx * w * k, sin(a) * ry * w * k); } c.closePath(); };
    mist(c, 1, 1, rx * 1.5, ry * 1.7, '#7c5c40', 0.75); S(1.12); c.fillStyle = '#6e543e'; c.fill(); S(1.05); c.fillStyle = '#4a3a30'; c.fill(); c.save(); S(1); c.clip();
    if (st === 'ice') { c.fillStyle = lin(c, -rx, -ry, rx, ry, [0, '#f4fbff'], [0.5, '#a8d0e0'], [1, '#5c90a8']); c.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4); for (let i = 0; i < 7; i++) { let x = (r() - 0.5) * rx, y = (r() - 0.5) * ry, a = r() * 6; const L = [x, y]; for (let j = 0; j < 5; j++) { a += r() - 0.5; x += cos(a) * 4; y += sin(a) * 2.4; L.push(x, y); } line(c, 'rgba(255,255,255,0.8)', 0.6, ...L); } }
    else { const P = hexes(st === 'burnt' ? NASS : SEE), q = cells(fl(h.x)); field(c, -rx * 1.1, -ry * 1.1, rx * 2.2, ry * 2.2, 0.4, (x, y) => { const d = hyp(x / rx, y / ry), n = rausch(x / 9 + h.x, y / 5), [e] = q(x / 7 + n, y / 4 + n); return ramp(P, 0.34 + d * d * 0.42 + (n - 0.5) * 0.3 + cl(1 - e / 0.12) * 0.16 - cl(-y / ry - 0.55) * 0.5); }); }
    c.restore(); S(0.985); c.strokeStyle = 'rgba(236,250,244,0.6)'; c.lineWidth = 0.7; c.stroke();
    const Z = []; for (let j = 0; j < 13; j++) { const a = (j + r() * 0.6) / 13 * TAU, s = 0.14 + r() * 0.17, x = cos(a) * rx * 1.1, y = sin(a) * ry * 1.14 + 1.4; Z.push([y, () => { oval(c, x + 1, y + 0.6, 15 * s, 6 * s, SM + '0.5)'); put(c, WALD.fels(4, j % 3, 0, STEINF, 'in'), x, y, s, s); }]); if (j % 3 === 0) Z.push([y + 1, () => bueschel(c, cos(a) * rx * 1.2, sin(a) * ry * 1.28 + 2, 5 + r() * 4, r, ['#1f4a22', '#3f7430', '#86a848'])]); } for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
  });

  // ======== Flut: läuft nur noch über den äußeren Strand (AR.FLUT_W) ========
  let FI = null; const flutLinie = k => { if (!FI) { FI = []; for (let i = 0; i < 9; i++) { const P = AR.growShape(C.feet, -AR.FLUT_W * i / 8).p, L = []; P.forEach(([x, y], j) => { const [a, b] = P[(j + 1) % P.length]; for (let n = 0; n < 12; n++) L.push([x + (a - x) * n / 12, y + (b - y) * n / 12]); }); for (let q = 0; q < 5; q++) { const M = L.map(p => p.slice()), n = L.length; L.forEach((p, j) => { for (const e of [0, 1]) p[e] = (M[(j + n - 2) % n][e] + M[(j + n - 1) % n][e] + M[j][e] + M[(j + 1) % n][e] + M[(j + 2) % n][e]) / 5; }); } FI.push(L.map(([x, y]) => { const l = hyp(x - 108, y - 196) || 1, w = (rausch(x / 11, y / 9) - 0.5) * 7; return [x + (x - 108) / l * w, y + (y - 196) / l * w]; })); } } const u = k * 8, i = Math.min(7, fl(u)), f = u - i; return FI[i].map(([x, y], j) => [x + (FI[i + 1][j][0] - x) * f, y + (FI[i + 1][j][1] - y) * f]); };
  K.FLUT[ID] = (g, c, T, t, k) => {
    const q = k * k * (3 - 2 * k), aus = linie(-1), basis = flutLinie(q), n = basis.length, ch = T.ch > t, inn = basis.map(([x, y], i) => { const d = hyp(x - 108, y - 196) || 1, w = sin(i / n * TAU * 9 + t * 1.5) * 0.9 + sin(i / n * TAU * 17 - t * 2.1) * 0.6; return [x + (x - 108) / d * w, y + (y - 196) / d * w]; });
    const a = Math.min(1, k * 4); al(c, a, () => {
      c.beginPath(); zug(c, aus); zug(c, inn); c.fillStyle = rad(c, 108, 196, 70, 108, 196, 126, [0, 'rgba(160,222,208,0.42)'], [0.45, 'rgba(84,184,180,0.6)'], [1, 'rgba(38,146,154,0.72)']); c.fill('evenodd'); if (ch) { c.fillStyle = 'rgba(255,232,96,' + (0.24 + rnd() * 0.12).toFixed(2) + ')'; c.fill('evenodd'); }
      c.lineJoin = 'round'; for (const [w, f, off, d] of [[4.6, 'rgba(255,255,255,0.22)', 2.4, null], [1.7, 'rgba(250,255,252,0.95)', 0, null], [1, 'rgba(236,252,246,0.55)', 5, [9, 5, 4, 7]], [0.8, 'rgba(236,252,246,0.4)', 9, [6, 9, 12, 5]]]) { c.beginPath(); zug(c, off ? inn.map(([x, y]) => { const l = hyp(x - 108, y - 196) || 1; return [x + (x - 108) / l * off, y + (y - 196) / l * off]; }) : inn); c.setLineDash(d || []); c.lineDashOffset = t * 4; c.strokeStyle = f; c.lineWidth = w; c.stroke(); } c.setLineDash([]);
      for (let i = 0; i < (g.lite ? 14 : 34); i++) { const [x, y] = inn[fl(h1(i, 5) * n)], l = hyp(x - 108, y - 196) || 1, p = fr(up(t) * 0.5 + h1(i, 6)), d = p * 8; oval(c, x + (x - 108) / l * d, y + (y - 196) / l * d, 1.3 - p * 0.7, 0.9 - p * 0.5, 'rgba(255,255,255,' + (0.8 * (1 - p)).toFixed(2) + ')'); }
      if (ch) for (let i = 0; i < 5; i++) { const j = fl(rnd() * n), p = inn[j], o = inn[(j + 5) % n], l = hyp(p[0] - 108, p[1] - 196) || 1; bolt(c, p[0], p[1], o[0] + (p[0] - 108) / l * 12, o[1] + (p[1] - 196) / l * 12); } });
  };

  // ======== Objekte ========
  ersetze(ID, {
    palm(g, c, o, x, y, t) { const f = o.hitT === null && o.hp === 1, v = o.x < 108 ? 0 : 1, st = f ? 0 : stufe(o); put(c, fest('ipa' + v + st, sk(g), k => palme(k, v, st)), x, y, 1, 1, f ? 0 : wiegen(g, o, t) * 0.022); return 39; },
    rock(g, c, o, x, y) { const v = abs(Math.round(o.x)) % 3, st = stufe(o); put(c, WALD.fels(sk(g), v, st, STEINF, 'in'), x, y, 0.8, 0.76); if (st) riss(c, x, y, 9, 0.8); return 15; }
  });
  K.LI[ID] = [[TURM[0], TURM[1] - 29.5, 14, '#ffd890', 0.3]];
  K.SPLITTER[ID] = i => spr('isp' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8, P = [FELS, STAMM, ['#4a2c38', '#8c5a64', '#c8908c', '#f0c8b4'], LAUB][i % 4]; poly(c, [-s, s * 0.6, -s * 0.3, -s, s, -s * 0.2, s * 0.5, s * 0.8], P[1]); poly(c, [-s, s * 0.6, -s * 0.3, -s, s * 0.3, -s * 0.1, 0, s * 0.7], P[3]); });
  K.FX[ID] = (g, ev) => { const { x, y } = ev; switch (ev.v) { // true = hier fertig
    case 'swim': W.fx(g, 'krone', x, y, 15); g.burst(x, y - 4, 18, ['#ffffff', '#c4ece4', '#4cacac'], 60, 0.6, 120, 2); g.num(x, y - 34, 'PLATSCH!', '#bff4ee'); return true;
    case 'treeland': W.wackel(g, 0.25, 4); for (const u of [-18, 0, 18]) W.fx(g, 'staub', x + u, y + 3, 11, 0, SAND.slice(1)); return true;
    case 'break': if (ev.boom || !['palm', 'rock'].includes(ev.kind)) return false; if (K.truemmer) K.truemmer(g, x, y, 13, 1.1, 'stein'); W.fx(g, 'staub', x, y + 1, 12, 0, SAND.slice(1)); return ev.kind !== 'palm';
  } return false; };

  // ======== bewegter Teil, ohne Tiere ========
  const schatten = q => spr('ios' + q, 96, 48, 34, 18, c => { if (q === 'palm0' || q === 'palm1') palmSch(c, +q[4]); else { mist(c, 5, 2.4, 22, 9, '#101422', 0.5); mist(c, 1, 1, 14, 6.5, '#101422', 0.4); } });
  const imMeer = [[0, 0]].slice(1); for (let i = 0; i < 300 && imMeer.length < 70; i++) { const x = -27 + h1(i, 12) * 270, y = HOR + 8 + h1(i, 13) * 318; if (saum(x, y) < -12) imMeer.push([x, y]); }
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const S = g.sim, R = S.rocks, li = g.lite;
    // Dünung: kurze helle Kämme, Glitzern
    for (let i = 0; i < (li ? 12 : 30); i++) { const w = up(t) * 0.22 + h1(i, 1), p = fr(w), [x, y] = imMeer[fl(h1(i + 9, fl(w)) * imMeer.length)], l = (2 + h1(i, 9) * 4) * (0.5 + y / 400), X = x + p * 5; c.strokeStyle = 'rgba(232,250,246,' + (0.5 * sin(p * PI)).toFixed(2) + ')'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(X - l, y); c.quadraticCurveTo(X - l * 0.5, y - 1.2, X, y); c.quadraticCurveTo(X + l * 0.5, y + 1, X + l, y); c.stroke(); }
    for (let i = 0; i < (li ? 5 : 12); i++) { const w = up(t) * 0.7 + i / 12, p = fr(w), y = HOR + 3 + h1(i, fl(w)) * 34; glow(c, 128 + (h1(i, fl(w) + 3) - 0.5) * (y - HOR + 8), y, 2.6, '#fff6d8', 0.9 * sin(p * PI)); }
    // kleine Wellen laufen am Strand aus und ziehen sich zurück, bleiben am Saum
    for (let k = 0; k < 2; k++) { const p = fr(up(t) * 0.16 + k / 2), vor = p < 0.6 ? sin(p / 0.6 * PI / 2) : cos((p - 0.6) / 0.4 * PI / 2), a = Math.min(1, p * 5, (1 - p) * 4) * 0.6, n = Math.round((-12 + vor * 14) * 2) / 2; c.beginPath(); zug(c, linie(n)); c.setLineDash(k ? [26, 7, 12, 9] : [34, 5, 18, 8]); c.lineDashOffset = k * 31; c.strokeStyle = 'rgba(250,255,252,' + a.toFixed(2) + ')'; c.lineWidth = 1.3; c.stroke(); c.setLineDash([]); }
    // Lichtkegel des Leuchtturms
    { const a = t * 0.5, w = cos(a), x = TURM[0], y = TURM[1] - 31; if (sin(a) > -0.2) al(c, 0.22 * abs(w), () => { c.fillStyle = lin(c, x, 0, x + w * 120, 0, [0, 'rgba(255,240,190,0.9)'], [1, 'rgba(255,240,190,0)']); poly(c, [x, y - 0.8, x + w * 120, y - 9, x + w * 120, y + 9, x, y + 0.8], c.fillStyle); }); }
    for (const o of S.arena.obst) if (o.kind === 'palm' && !R.some(q => q.key === o.key && q.hp > 0) && S.lost && [...S.lost].includes(o.key)) put(c, fest('ipa' + (o.x < 108 ? 0 : 1) + '2', sk(g), k => palme(k, o.x < 108 ? 0 : 1, 2)), o.x, o.y);
    for (const o of R) if (o.hp > 0 && ['palm', 'rock'].includes(o.kind)) put(c, schatten(o.kind + (o.kind === 'palm' ? (o.x < 108 ? 0 : 1) : '')), o.x, o.y);
    if (S.env) for (const f of S.alive()) if (f.swim || S.env.tide && S.env.inTide(f.x, f.y)) for (let i = 0; i < 2; i++) { const p = fr(up(t) * 0.8 + i / 2 + f.x * 0.01); ring(c, f.x, f.y + 2, 10 + p * 11, 4.8 + p * 5, 'rgba(240,254,250,' + (0.7 * (1 - p)).toFixed(2) + ')', 0.9); }
  };
  K.OBER[ID] = (g, c, t, V) => {
    W.malen(g, c, t); K.brkMalen(g, c, t);
    // Wer schwimmt, steckt unten im Wasser: Bugwelle über dem Kartenrand
    for (const f of g.sim.alive()) if (f.swim) { const w = f.elite ? 29 : 20, y = f.y + 0.5; c.fillStyle = 'rgba(58,150,154,0.8)'; c.beginPath(); c.moveTo(f.x - w, y + 1); for (let i = 0; i <= 16; i++) c.lineTo(f.x - w + i / 16 * w * 2, y - 2.6 - sin(i / 16 * PI) * 0.8 + sin(i * 1.3 + t * 7) * 0.9); c.lineTo(f.x + w, y + 1); c.quadraticCurveTo(f.x, y + 11, f.x - w, y + 1); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i <= 16; i++) c.lineTo(f.x - w + i / 16 * w * 2, y - 2.6 - sin(i / 16 * PI) * 0.8 + sin(i * 1.3 + t * 7) * 0.9); c.stroke(); }
    const wind = g.windy ? 2.4 : 1; if (!g.lite) for (let i = 0; i < 6; i++) { const p = up(t) * (0.03 + h1(i, 2) * 0.02) * wind + h1(i, 3), q = fr(p), n = fl(p); al(c, Math.min(1, q * 8, (1 - q) * 6) * 0.8, () => lf(c, V.x + h1(i, n) * V.w + q * 70, 60 + q * 230 + sin(t + i * 2) * 8, 4, t * 1.3 + i, 0.5 + abs(sin(t * 2 + i)), i % 2 ? '#7ca044' : '#f0a8a0')); } // Blätter im Seewind
  };
})(typeof self !== 'undefined' ? self : this);
