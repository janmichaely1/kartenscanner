// Himmelsbrücke (neu gemalt): breite Hängebrücke aus Holz hoch über dem Wolkenmeer, ringsum schwebende Inseln, dahinter der Himmelturm aus Hoenn, dezent im Stil von Johto. Bei einer Sturmböe läuft eine schwere Welle durch die Bohlen (Wunsch von Jan).
// Gleicher Stil wie Waldlichtung, Inselroute und Herbstschlucht: gerechnetes Relief mit Licht und Schatten, Inseln, Pfosten und Laternen als kleine 3D-Modelle, keine Tiere. Regeln in arenas.js.
// Die Brücke liegt nicht im Hintergrundbild, sondern im bewegten Teil. Was auf ihr steht, schwankt mit: battle.js fragt K.WANK.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, A, mix, cl, lin, oval, glow, mist, spr, put, al } = K;
  const D = root.ArenaHD2, { TG, field, ramp, hexes, vignette, arena, poly, lf } = D, { line } = K.DORF, { Bau, brocken, neu } = K.BAU;
  const { WALD, karte, rausch, fest, ersetze, stufe, sk, riss, zylinder, bueschel } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'bridge', C = ARENAS[ID], V0 = C.view, Y0 = 126, Y1 = 252, HOR = 62, SM = 'rgba(30,22,48,';
  // ======== Farben: kühler Himmel, warmes Holz ========
  const HIMMEL = ['#1c5cb8', '#2f82d8', '#58aaf0', '#8ccefa', '#c0e8fc', '#ecfaff'], WOLKE = ['#6c94cc', '#9cc0e8', '#cce2f8', '#f2f9ff', '#ffffff'];
  const HOLZ = ['#3a2018', '#6c4028', '#a06a42', '#cc9a64', '#f2d29c'], MOOS = ['#1c4424', '#34702c', '#5e9c34', '#98c848', '#dcf088'], FELS = ['#2c3048', '#545a78', '#868ca4', '#bcbfc8', '#f2ecdc'], GRAS = ['#14522c', '#2a8434', '#58b03c', '#98d44c', '#e2f68c'], MESSING = ['#5c3a0c', '#a06c1c', '#dca83a', '#ffe07a', '#fff8d0'], PAPIER = ['#7c1410', '#c8301c', '#f4642a', '#ffa440', '#ffdc84'];
  const HALM = ['#1e6c30', '#3c9a38', '#7cc842', '#c8ec6c'], FAHNE = ['#e8443c', '#ffd24a', '#3a84e0', '#ffffff'];
  TG[ID] = ['#14522c', '#2a8434', '#58b03c', '#98d44c', '#e2f68c'];

  // ======== Schwanken: läuft mit der Böe von einer Seite zur anderen, schwillt an und klingt danach aus. Höchstens gut 4 Einheiten ========
  const kraft = (g, t) => { const w = g.hbw; if (!w || t < w.t0) return 0; const a = cl((t - w.t0) / 0.9), e = a * a * (3 - 2 * a) * (t < w.until ? 1 : Math.exp((w.until - t) * 1.1)); return e < 0.03 ? 0 : e; };
  const welle = (w, x, t) => 3 * sin(x * 0.021 * w.dir - (t - w.t0) * 3.5) + 0.8 * sin(x * 0.038 * w.dir - (t - w.t0) * 5.7 + 1) + 0.9 * sin((t - w.t0) * 1.9);
  const hub = (g, x, t) => { const e = kraft(g, t); return e ? e * welle(g.hbw, x, t) : 0; };
  K.WANK = K.WANK || {}; K.WANK[ID] = (g, x, t) => { const v = hub(g, x, t), S = g.S || 4; return v ? Math.round(v * S) / S : 0; }; // auf ganze Bildpunkte, damit Karten scharf bleiben

  // ======== Modelle ========
  // Schwebende Insel: Felskegel nach unten, oben Wiese. R = Halbmesser
  const insel = (k, v, R) => { const h = R * 1.5, b = new Bau(R * 2 + 16, h + R + 14, R + 8, R * 0.7 + 7, k, 0);
    for (let j = 0; j < 5; j++) { const q = R * (0.86 - j * 0.185), n = Math.max(3, 11 - j * 2); for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * TAU + v, s = R * (0.3 - j * 0.028) * (0.85 + h1(i, j + v) * 0.35); b.klotz(cos(a) * q, -R * 0.2 - j * h * 0.18 - h1(j, i + v) * 3, sin(a) * q, brocken(i + j * 13 + v * 31, s), s * 1.4, 0, (h1(i, v) - 0.5) * 0.12); } }
    b.klotz(0, -h * 0.9, 0, brocken(v + 9, R * 0.17, { h: 1.6 }), R * 0.34, 0); zylinder(b, 0, -R * 0.2, 0, 0, R * 0.97, R, 1, 0, 22);
    for (let i = 0; i < R * 9; i++) { const a = h1(i, v) * TAU, q = R * (0.93 + h1(i, 3) * 0.1); b.laub(cos(a) * q, -h1(i, 5) * R * 0.17, sin(a) * q, 1.4 + h1(i, 6) * 1.6, cos(a) * 0.5, 0.7, sin(a) * 0.5, 1, (h1(i, 7) - 0.5) * 0.3, PI / 2 + (h1(i, 8) - 0.5)); }
    for (let i = 0; i < R * 7; i++) { const a = h1(i, v + 11) * TAU, q = R * Math.sqrt(h1(i, 13)) * 0.94; b.laub(cos(a) * q, 0.3, sin(a) * q, 1.1 + h1(i, 6) * 1.1, 0, 1, 0.2, 1, (h1(i, 17) - 0.5) * 0.34, -PI / 2 + (h1(i, 18) - 0.5) * 1.6, 0.4); }
    return b.bild([{ P: FELS, rau: 0.34 }, { P: GRAS, rau: 0.1 }], v + 51); };
  const pfosten = k => { const b = new Bau(16, 32, 8, 26, k, 0.3); zylinder(b, 0, -1, 17, 0, 2.7, 2.35, 0, 0, 12); for (const y of [9.2, 10.8, 12.4]) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.kugel(cos(a) * 2.5, y + sin(a) * 0.3, sin(a) * 2.5, 0.85, 1, (i % 2) * 0.1 - 0.05); } zylinder(b, 0, 17, 18.2, 0, 3.1, 2.8, 2, 0, 12); b.kugel(0, 18.6, 0, 2, 2); return b.bild([{ P: HOLZ, rau: 0.34 }, { P: ['#5a3c1c', '#94703c', '#ccac70', '#f0dcac', '#fff8dc'] }, { P: MESSING }], 5); };
  const mast = (k, st) => { const b = new Bau(34, 48, 12, 41, k, 0.12); b.kiste(0, 0.8, 0, 3.8, 0.9, 3.8, 0, -0.05); zylinder(b, 0, 0, 30, 0, 2.1, 1.7, 0, 0, 12); zylinder(b, 0, 30, 31.4, 0, 2.6, 2.2, 1, 0, 12); b.kugel(0, 32, 0, 1.6, 1); b.kette([[-3, 27.4, 0, 1], [11.4, 28.6, 0, 0.9]], 0, 0.05); b.kette([[0.6, 20.6, 0, 0.8], [6.6, 27.6, 0, 0.8]], 0); b.kugel(11.8, 28.7, 0, 1.2, 1); for (const y of [12, 13.4]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.kugel(cos(a) * 2, y, sin(a) * 2, 0.7, 1, (i % 2) * 0.08); } if (st) b.klotz(1.6, 17, 1.6, brocken(4, 1.8), 2.4, 0, -0.2); return b.bild([{ P: HOLZ, rau: 0.34 }, { P: MESSING, rau: 0.1 }], 14); };
  const lampion = k => { const b = new Bau(18, 24, 9, 4, k, 0); zylinder(b, 0, -4.4, -2.8, 0, 3, 2.4, 1, 0, 14); for (let i = 0; i <= 12; i++) { const q = i / 12, r = 3 + 3 * sin(q * PI); zylinder(b, 0, -5 - q * 10.4, -4.1 - q * 10.4, 0, r, r, 0, i % 2 ? 0.05 : -0.07, 20); } zylinder(b, 0, -17, -15.4, 0, 2.4, 3, 1, 0, 14); b.kette([[0, -17, 0, 0.6], [0, -20, 0, 0.35]], 1); return b.bild([{ P: PAPIER, glut: true }, { P: MESSING }], 6); };

  // ======== Brücke ========
  const X0 = V0.x - 6, BL = V0.w + 12, TI = 6, BH = Y1 - Y0, BO = []; for (let x = 0, i = 0; x < BL; i++) { const w = Math.min(BL - x, 8 + fl(h1(i, 5) * 4)); BO.push([x, w < 5 ? 5 : w]); x += w; } // Bohlen [x, Breite], ganze Einheiten
  const deck = (klein) => spr('hbdeck' + klein, BL, BH + 36, 0, 5, c => {
    const bo = new Uint8Array(BL + 2); BO.forEach(([x, w], i) => { for (let j = 0; j < w; j++) if (x + j < bo.length) bo[x + j] = i; }); const oben = i => -h1(i, 8) * 3.4, unten = i => BH + h1(i, 9) * 3;
    karte(c, { x: 0, y: -5, w: BL, h: BH + 10 }, klein ? 0.8 : 0.25, (x, y, o) => { const i = bo[cl(fl(x), 0, BL)], [a, w] = BO[i], u = x - a, d = Math.min(u, w - u), n = rausch(x / 0.9 + i * 9, y / 13 + i * 5) - 0.5, g = rausch(x / 2.6 + i * 7, y / 34 + i * 3) - 0.5, ax = a + w * (0.35 + h1(i, 21) * 0.3), ay = 12 + h1(i, 22) * (BH - 24), as = h1(i, 23) < 0.4 ? hyp((x - ax) / 1.5, (y - ay) / 2.6) : 9;
      o.h = cl(d / 1.1) * 1.2 + n * 0.3 + (h1(i, 4) - 0.5) * 0.7; o.v = (h1(i, 3) - 0.5) * 0.17 + n * 0.15 + g * 0.16 - 0.05 + 0.06 * cl(1 - y / BH); if (d < 0.35) o.v -= 0.34; if (as < 1.6) o.v -= 0.16 * (1 - abs(as - 0.9)) + 0.05 * sin(as * 9);
      for (const q of [10, BH - 11]) for (const e of [-1.5, 1.5]) { const r = hyp(x - a - w / 2 - e, y - q - 5); if (r < 0.7) o.v -= 0.3; } const m = Math.min(y, BH - y), f = rausch(x / 6 + 60, y / 5) - 0.5; if (m < 12) { o.m2 = 1; o.f = cl((f * 26 - 1.6 - m * 0.9) / 4) * 0.7; o.h += o.f * 0.5; } }, [HOLZ, MOOS], { amb: [1.05, 1, 0.94], lang: 4, sch: 0.12, key: 1.02 });
    c.globalCompositeOperation = 'destination-in'; c.beginPath(); BO.forEach(([x, w], i) => c.roundRect(x + 0.15, oben(i), w - 0.3, unten(i) - oben(i), 0.9)); c.fill(); c.globalCompositeOperation = 'source-over';
    if (!klein) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, 0, BH, [0, 'rgba(255,236,184,0.2)'], [0.3, 'rgba(255,230,180,0.05)'], [0.7, 'rgba(60,30,60,0.04)'], [1, 'rgba(48,24,56,0.26)']); c.fillRect(0, -5, BL, BH + 12); mist(c, BL * 0.68, BH * 0.3, 110, 50, '#ffe4a8', 0.26); mist(c, BL * 0.2, BH * 0.74, 90, 36, '#3a1c34', 0.22); c.globalCompositeOperation = 'source-over'; }
    // Stirnseiten der Bohlen, darunter der Tragbalken und das Tragseil
    BO.forEach(([x, w], i) => { const y = unten(i), k = h1(i, 3) * 0.3; c.fillStyle = lin(c, 0, y - 0.6, 0, y + TI, [0, mix('#a87048', '#c88c5c', k)], [0.3, mix('#7c4c30', '#94603c', k)], [1, '#3a2220']); c.beginPath(); c.roundRect(x + 0.2, y - 0.5, w - 0.4, TI, [0, 0, 1, 1]); c.fill(); line(c, 'rgba(255,226,170,0.7)', 0.5, x + 0.8, y - 0.4, x + w - 0.8, y - 0.4); if (!klein) for (let j = 0; j < 2; j++) { c.strokeStyle = 'rgba(40,20,20,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(x + w * 0.5, y + 2.2, w * (0.16 + j * 0.16), 0.8 + j * 0.7, 0, 0, TAU); c.stroke(); } });
    // Seile, mit denen die Bohlen verschnürt sind
    for (const y of [10, BH - 11]) { mist(c, BL / 2, y + 1.6, BL, 2.6, '#2a1410', 0.55); c.lineCap = 'round'; for (const [k, l, o] of [['#4a2c18', 3.1, 0.5], ['#c49a60', 2.3, 0]]) { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); c.moveTo(0, y + o); c.lineTo(BL, y + o); c.stroke(); } if (!klein) for (let x = 0; x < BL; x += 1.7) { line(c, '#f4dca4', 0.55, x, y + 0.9, x + 1.2, y - 0.9); line(c, 'rgba(90,54,28,0.7)', 0.4, x + 0.7, y + 1, x + 1.9, y - 0.8); } BO.forEach(([x]) => { line(c, '#5a3820', 1.8, x, y - 2.6, x, y + 2.8); line(c, '#dcb880', 1.1, x - 0.1, y - 2.6, x - 0.1, y + 2.4); }); }
    // Efeu an der Vorderkante
    for (let i = 0; i < (klein ? 10 : 17); i++) { const j = 1 + fl(h1(i, 31) * (BO.length - 2)), [x0, w] = BO[j], x = x0 + w / 2, y = unten(j) + 2, l = 6 + h1(i, 32) ** 2 * 24, z = (h1(i, 33) - 0.5) * 5, ort = q => x + z * sin(q / 7) + sin(q * 0.5 + i) * 0.7; for (let u = -5; u < 6; u += 1.3) lf(c, x + u, y - 2 - h1(i, u + 20) * 4, 3.4, h1(u + 9, i) * TAU, 1.7, GRAS[fl(h1(i, u + 40) * 3)]); const P = []; for (let q = 0; q <= l; q += 1.5) P.push(ort(q), y + q); line(c, '#1c5228', 0.6, ...P); for (let q = 0; q < l; q += 1.35) { const k = fl(q / 1.35), s = k % 2 ? 1 : -1, g = 3.5 * (1.1 - q / l * 0.6); lf(c, ort(q), y + q, g, PI / 2 - s * (0.7 + h1(k, i) * 0.7), g * 0.5, GRAS[1 + fl(h1(i, k + 9) * 3)]); } }
  });
  const PX = []; for (let x = -48; x < V0.x + V0.w + 20; x += 36) PX.push(x); PX.unshift(-84);
  // Halteseil: dy = Höhe über dem Fuß, sack = Durchhang
  const seil = (g, c, t, y, sack, w, e) => { const P = PX.map(x => [x, y + (g ? hub(g, x, t) : 0)]); c.lineCap = 'round'; for (const [k, l, o] of [['#4a2c1a', w + 0.9, 0.5], ['#d0a868', w, 0], ['#fff0c4', w * 0.36, -w * 0.22]]) { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); c.moveTo(P[0][0], P[0][1] + o); for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [d, f] = P[i], m = (a + d) / 2; c.quadraticCurveTo(m + sin(t * 1.3 + i * 2) * 0.5, (b + f) / 2 + sack * 2 + sin(t * 1.7 + i) * 0.3 + (e ? e * 1.7 * sin(t * 6.4 + i * 1.7) : 0) + o, d, f + o); } c.stroke(); } };
  const wimpel = (g, c, t, y, sack, e) => { const d = e ? g.hbw.dir : 1; for (let i = 0; i < PX.length - 1; i++) for (let j = 0; j < 3; j++) { const q = (j + 0.5) / 3, x = PX[i] + q * 36, n = i * 3 + j, Y = y + (g ? hub(g, x, t) : 0) + sack * 4 * q * (1 - q) + (e ? e * 3.4 * q * (1 - q) * sin(t * 6.4 + (i + 1) * 1.7) : 0), s = d * (0.8 + e * 4.4) + sin(t * (2.2 + e * 9) + n * 1.9) * (0.7 + e * 1.1), h = 7.4 - e * 1.6, k = FAHNE[n % 4]; poly(c, [x - 3, Y + 0.4, x + 3, Y + 0.4, x + s, Y + h], mix(k, '#2a2a5a', 0.16)); poly(c, [x - 3, Y + 0.4, x + 0.6, Y + 0.4, x + s, Y + h], k); } };
  const bruecke = (g, c, t, klein) => { // g = null: ruhiges Bild
    const e = g ? kraft(g, t) : 0, q = deck(klein ? 1 : 0), x0 = X0; pfeilerReihe(g, c, t, Y0, klein); // hinten: die Brücke verdeckt den Schaft
    const reihe = y => PX.forEach(x => put(c, fest('hbpf', klein ? 2 : g ? sk(g) : 4, pfosten), x, y + (g ? hub(g, x, t) : 0)));
    if (!e) put(c, q, x0, Y0); else { const k = q.cv.width / q.w, w = g.hbw; BO.forEach(([x, b], i) => { const m = x0 + x + b / 2, y = Y0 - q.oy + e * (welle(w, m, t) + 0.34 * sin(t * 13 + i * 2.6)); if (x + b <= BL) c.drawImage(q.cv, x * k, 0, b * k, q.cv.height, x0 + x, y, b, q.h); }); }
    seil(g, c, t, Y0 - 5, 2.6, 1.4, e); seil(g, c, t, Y0 - 13, 3.4, 2, e); wimpel(g, c, t, Y0 - 13, 3.4, e); reihe(Y0 + 1);
    if (!g) vorn(null, c, 0, klein);
  };
  // Vorderes Geländer, Pfeiler und Tragseile: im Kampf über den Pokémon gemalt (K.VORN), sie stehen davor (Wunsch von Jan)
  const vorn = (g, c, t, klein) => { const e = g ? kraft(g, t) : 0; seil(g, c, t, Y1 - 6, 2.6, 1.4, e); seil(g, c, t, Y1 - 13, 3.4, 2, e); PX.forEach(x => put(c, fest('hbpf', klein ? 2 : g ? sk(g) : 4, pfosten), x, Y1 + (g ? hub(g, x, t) : 0))); pfeilerReihe(g, c, t, Y1 + 7, klein); fuss(c); };

  // Haufenwolke aus weichen Ballen: oben Licht, unten Himmelsblau, der Fuß löst sich im Dunst auf
  const ballen = n => spr('hbq' + n, 64, 64, 32, 32, c => { const P = hexes(WOLKE); field(c, -32, -32, 64, 64, 0.5, (x, y) => { const w = rausch(x / 7 + n * 40, y / 7 + 11) - 0.5, w2 = rausch(x / 2.8 + n * 17, y / 2.8) - 0.5, d = hyp(x, y) / 27, e = d + w * 0.3 + w2 * 0.12; if (e >= 1) return [255, 255, 255, 0]; const z = Math.sqrt(Math.max(0, 1 - d * d)), l = (x / 27 * 0.32 - y / 27 * 0.8 + z * 0.5), o = ramp(P, 0.44 + l * 0.5 + w * 0.22 + w2 * 0.12); return [o[0], o[1], o[2], cl((1 - e) * 5.5) * cl((0.72 - y / 27) * 1.3)]; }); });
  const haufen = (c, x, y, s, v, klein) => { const L = [], n = klein ? 7 : 12; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, h = 1 - u * u; for (const e of [1, 0]) if (e || i % 2) L.push([x + u * s * 1.6 + (h1(i, v) - 0.5) * s * 0.4, y - e * h * s * (0.35 + h1(i, v + 3) * 0.45) + (h1(i, v + 7) - 0.5) * s * 0.2, s * (0.34 + h * 0.3) * (0.75 + h1(i, v + 5) * 0.5), (i + v + e) % 5]); } mist(c, x, y + s * 0.4, s * 2.1, s * 0.6, '#8cb4e4', 0.4); for (const [a, b, r, n] of L.sort((p, q) => p[1] - q[1])) put(c, ballen(n), a, b, r / 27, r / 27 * 0.86); };

  // ======== Landschaft ========
  // Inseln [x, y, Halbmesser, Form, Dunst, Wasserfall-x, Bäume [dx, dy, Größe, Form, Farbe]]
  const INSELN = [[60, 74, 9, 3, 0.5, 0, []], [150, 66, 7, 4, 0.55, 0, []], [-24, 84, 25, 1, 0.16, 15, [[-9, -2, 0.44, 0, 0], [5, 3, 0.34, 1, 1]]], [226, 80, 28, 2, 0.1, -17, [[8, -3, 0.5, 1, 0], [-5, 3, 0.34, 0, 2]]], [-24, 330, 31, 5, 0.2, 20, [[-11, -4, 0.56, 1, 2], [4, 5, 0.4, 0, 0]]], [240, 340, 33, 6, 0.16, -20, [[11, -5, 0.6, 0, 1], [-4, 4, 0.42, 1, 0], [19, 6, 0.36, 0, 2]]], [112, 372, 13, 7, 0.3, 0, [[0, 0, 0.3, 0, 1]]]];
  const faelle = INSELN.filter(q => q[5]).map(([x, y, R, , , d]) => [x + d, y + R * 0.36, R * 1.9, R * 0.1]);
  const LX = 176, LY = 6, sonne = c => { glow(c, LX, LY, 90, '#fff4c8', 0.7); glow(c, LX, LY, 34, '#ffffff', 0.8); glow(c, LX, LY, 16, '#ffffff', 1); }; // im bewegten Teil: im Hintergrundbild stünde sie oben am Bildschirmrand gespiegelt ein zweites Mal
  // ======== Himmelturm: alter Steinturm mit geschwungenen Ziegeldächern, dezent wie die Türme in Johto (Wunsch von Jan) ========
  const TX = 104, TY = 104, STEIN = ['#444a66', '#747a92', '#a8a8b0', '#d8d0be', '#fbf4e0'], GOLD = ['#6c420c', '#b87c1c', '#f0bc3c', '#ffe88c', '#fffce0'], DACHZ = ['#22384c', '#3a5c70', '#5c8694', '#90b4b8', '#d4e8e0'], PUTZ = ['#8c6c5c', '#bc9c80', '#e0c8a4', '#f6e8c8', '#fffaea'], BALK = ['#401c18', '#74302a', '#a84c3a', '#cc7854', '#f0b48c'];
  const turm = k => { const b = new Bau(92, 176, 46, 150, k, 0.2), E8 = TAU / 8;
    // Dach: acht Ecken, außen nach oben geschwungen, Ziegelreihen von innen nach außen
    const dach = (y, r0, r1, h) => { const n = Math.round(r1 * 4.4); for (let i = 0; i < n; i++) { const a = i / n * TAU, m = ((a % E8) + E8) % E8 - E8 / 2, ec = abs(m) / (E8 / 2), R = r1 * cos(E8 / 2) / cos(m) * (1 + 0.05 * ec ** 6), grat = ec > 0.93; for (let j = 0; j <= 15; j++) { const q = j / 15, d = r0 + (R - r0) * q, Y = y + h * (1 - q) ** 1.7 + 2.6 * q ** 3 * ec ** 4; b.kugel(cos(a) * d, Y, sin(a) * d, grat ? 1.15 : 0.92, 1, (i % 2 ? 0.05 : -0.09) + (j % 3 === 0 ? -0.05 : 0)); } const Y = y + 2.6 * ec ** 4; b.kugel(cos(a) * R, Y - 0.9, sin(a) * R, 0.8, 2, -0.06); }
      for (let i = 0; i < 8; i++) { const a = i * E8, R = r1 * 1.04; b.kette([[cos(a) * R, y + 2.6, sin(a) * R, 1.1], [cos(a) * (R + 1.8), y + 4.4, sin(a) * (R + 1.8), 0.6]], 2); b.kugel(cos(a) * R, y - 1.2, sin(a) * R, 1.05, 2, 0.05); } };
    // Mauerwerk: Reihen aus einzelnen Steinen
    const mauer = (y0, y1, R0, R1) => { zylinder(b, 0, y0, y1, 0, R0 - 0.8, R1 - 0.8, 0, -0.2, 20); const n = Math.round((y1 - y0) / 3.9); for (let r = 0; r < n; r++) { const R = R0 + (R1 - R0) * (r + 0.5) / n; for (let i = 0; i < 18; i++) { const a = (i + (r % 2) * 0.5) / 18 * TAU, q = h1(i + r * 20, fl(y0)), ca = cos(a), sa = sin(a), w = R * PI / 18 * 0.95, Q = R + (q - 0.5) * 0.6; b.klotz(ca * Q, y0 + (r + 0.5) * (y1 - y0) / n, sa * Q, [[ca, 0, sa, 0.9], [-ca, 0, -sa, 1], [0, 1, 0, 1.75], [0, -1, 0, 1.75], [-sa, 0, ca, w], [sa, 0, -ca, w]], w + 2.2, 0, (h1(i, r + fl(y0)) - 0.5) * 0.16); } } };
    // Obergeschoss: heller Putz, Balken, warm leuchtende Fenster
    const stock = (y0, y1, R) => { zylinder(b, 0, y0, y1, 0, R, R - 0.4, 3, 0, 24); for (const y of [y0 + 0.8, y1 - 0.8]) zylinder(b, 0, y - 0.8, y + 0.8, 0, R + 0.8, R + 0.7, 4, 0, 24); for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, ca = cos(a) * (R + 0.2), sa = sin(a) * (R + 0.2); b.kette([[ca, y0, sa, 0.75], [ca, y1, sa, 0.75]], 4); if (i % 2) { const f = a + TAU / 32; b.kette([[cos(f) * (R - 0.4), y0 + 3.4, sin(f) * (R - 0.4), 1.15], [cos(f) * (R - 0.4), y1 - 3, sin(f) * (R - 0.4), 1.15]], 5); } } };
    const fenster = (y, R) => { for (const a of [0.8, 1.45, 2.1]) b.kette([[cos(a) * R, y, sin(a) * R, 1.45], [cos(a) * R, y + 6, sin(a) * R, 1.45]], 5); };
    mauer(0, 44, 19.5, 17); fenster(26, 18.2); dach(45, 15, 22.6, 5); mauer(49, 77, 15.8, 14.4); fenster(59, 15.5); dach(78, 12.4, 19.4, 4.8); mauer(82, 92, 13.4, 13); stock(92, 103, 12.4); dach(104, 0.6, 18.4, 13);
    b.kette([[0, 116, 0, 1.6], [0, 134, 0, 0.6]], 2); for (const [y, r] of [[118, 2.6], [121.6, 2.3], [125, 2], [128, 1.6]]) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.kugel(cos(a) * r, y, sin(a) * r, 0.75, 2); } b.kugel(0, 134.4, 0, 1.5, 2, 0.1);
    return b.bild([{ P: STEIN, rau: 0.3, moos: 0.95, mo: MOOS }, { P: DACHZ, rau: 0.12 }, { P: GOLD }, { P: PUTZ, rau: 0.12 }, { P: BALK, rau: 0.14 }, { P: ['#c8641c', '#ffb044', '#ffe49c'], glut: true }], 77); };
  const turmBild = (c, BS) => { mist(c, TX, TY + 2, 58, 18, '#7ca4dc', 0.5); put(c, fest('hbturm', BS, turm), TX, TY); mist(c, TX, TY - 26, 46, 34, '#cfe6fa', 0.26); for (let i = 0; i < 24; i++) { const u = h1(i, 91) * 2 - 1; put(c, ballen(i % 5), TX + u * 48, TY + 3 - (1 - u * u) * 7 + h1(i, 92) * 9, 0.32 + h1(i, 93) * 0.24, 0.27 + h1(i, 93) * 0.2); } };
  // Wolkenfetzen ziehen vor dem Turm vorbei
  const kranz = (c, t) => {
    for (let i = 0; i < 4; i++) { const u = fr(t * 0.018 + i * 0.27 + (i % 2) * 0.1), x = TX - 62 + u * 124, y = [74, 38, 58, 12][i], a = sin(u * PI); c.save(); c.globalAlpha *= a * 0.85; for (let j = 0; j < 4; j++) put(c, ballen((i + j) % 5), x + (j - 1.5) * 8, y + h1(j, i) * 3, 0.24 + h1(i, j) * 0.12, 0.12 + h1(j, i + 4) * 0.05); c.restore(); } };

  // ======== Pfeiler: rot lackiert, auf beiden Seiten der Brücke (Wunsch von Jan), mit Tragseilen; vorn reichen sie bis in die Wolken ========
  const LACK = ['#4c0c18', '#98201c', '#dc4428', '#ff8450', '#ffd0a0'], PF = [12, 196], PH = 66;
  const pfeiler = k => { const b = new Bau(36, 164, 18, 80, k, 0.12); zylinder(b, 0, -84, 62, 0, 4.7, 4.7, 0, 0, 26); for (const y of [2, 14]) zylinder(b, 0, y - 1.5, y + 1.5, 0, 5.8, 5.8, 2, 0, 26); for (const [y, q] of [[-66, 4.8], [-64, 4.8], [-38, 4.8], [-36, 4.8], [3.9, 5.5], [12.1, 5.5], [36, 4.8], [38, 4.8]]) for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; b.kugel(cos(a) * q, y, sin(a) * q, 0.85, 1); }
    b.kiste(0, 60, 0, 8, 1.6, 5.6, 0, 0.03); b.kiste(0, 64.6, 0, 6, 3.2, 4.6, 2); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; b.kugel(cos(a) * 2.3, 64.6 + sin(a) * 2.3, 4.8, 0.55, 1); } b.kette([[-2.2, 64.6, 4.8, 0.45], [2.2, 64.6, 4.8, 0.45]], 1); b.kugel(0, 64.6, 5, 0.95, 1, 0.12); // Pokéball als Wappen
    for (let i = -5; i <= 5; i++) { const u = i / 5; b.kiste(u * 11, 69.4 + u * u * 2.6, 0, 1.35, 1.3, 7.2, 2, 0.04); b.kiste(u * 11, 71.4 + u * u * 2.6, 0, 1.35, 0.8, 8, 1); } b.kugel(0, 73.6, 0, 1.7, 1); return b.bild([{ P: LACK, rau: 0.14 }, { P: GOLD }, { P: ['#1c1c38', '#34385c', '#5c6488', '#98a0bc', '#dce4f4'], rau: 0.14 }], 19); };
  const fuss = c => { for (const x of PF) { mist(c, x, 322, 15, 20, '#e4f0fc', 0.95); for (let i = 0; i < 13; i++) { const u = h1(i, x) * 2 - 1; put(c, ballen(i % 5), x + u * 25, 324 + abs(u) * 6 + h1(i, 96) * 7, 0.3 + h1(i, 97) * 0.22, 0.26 + h1(i, 97) * 0.18); } } };
  // Tragseil über die Pfeilerspitzen, F = Fußlinie der Seite, u = Oberkante des Geländers
  const trag = (g, c, t, F) => { const h = x => g ? hub(g, x, t) : 0, e = g ? kraft(g, t) : 0, O = F - PH * 0.88 + 1, U = F - 14, [a, b] = PF, Yk = x => { const u = x < a ? (a - x) / (b - a) * 2 : x > b ? (x - b) / (b - a) * 2 : 1 - abs((x - a) / (b - a) * 2 - 1); return O + (U - 3 - O) * (1 - (1 - Math.min(1, u)) ** 2); }, hk = x => h(x) * cl((Yk(x) - O) / (U - 3 - O));
    for (let x = a - 87; x < X0 + BL; x += 11.5) { const y = Yk(x) + hk(x); if (PF.some(q => abs(x - q) < 8) || y > U - 4) continue; line(c, '#4c2c20', 1.3, x + 0.35, y, x + 0.35, U + h(x)); line(c, '#f0c878', 0.7, x, y, x, U + h(x)); }
    const P = []; for (let x = X0; x <= X0 + BL; x += 5) P.push(x, Yk(x) + hk(x) + (e ? e * sin(t * 5 + x * 0.05) * 0.6 : 0)); const v = o => P.map((q, i) => i % 2 ? q + o : q); c.lineJoin = 'round'; line(c, '#4a2418', 3.2, ...v(0.7)); line(c, '#d89c48', 2.3, ...P); line(c, '#fff0b8', 0.7, ...v(-0.6)); };
  const pfeilerReihe = (g, c, t, F, klein) => { trag(g, c, t, F); for (const x of PF) put(c, fest('hbpf2', klein ? 2 : g ? sk(g) : 4, pfeiler), x, F); };

  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, YU = V.y + V.h;
    { const P = hexes(HIMMEL); field(c, V.x, V.y, V.w, HOR + 14 - V.y, klein ? 2 : 0.8, (x, y) => { const v = (y - V.y) / (HOR + 10 - V.y), l = Math.exp(-(((x - LX) / 90) ** 2 + ((y - LY) / 60) ** 2)), s = cl((rausch(x / 36 + y / 30, y / 6 + 20) - 0.5) * 3); return ramp(P, 0.04 + v * 0.74 + l * (klein ? 0.4 : 0.24) + s * 0.2); }); }
    if (klein) sonne(c);
    // ferne Gipfel im Dunst
    for (const [x, w, h, f] of [[14, 40, 25, 0.62], [52, 30, 15, 0.72], [206, 44, 28, 0.56], [250, 32, 17, 0.7]]) { const B = HOR + 6, z = [], T = ['#5c84c0', '#fafdff'].map(q => mix(q, '#c4e2fa', f * 0.8)); for (let i = 0; i <= 14; i++) { const u = i / 14; z.push([x - w + u * w * 2, B - h * (1 - abs(u * 2 - 1)) ** 1.15 + (i % 14 && i !== 7 ? (h1(i, w) - 0.5) * 3 : 0)]); } poly(c, [...z.flat(), x + w, B, x - w, B], T[0]); const S = z.slice(4, 11); poly(c, [...S.flat(), ...S.slice().reverse().flatMap(([a, b], i) => [a, b + h * (0.1 + (i % 2) * 0.16)])], T[1]); poly(c, [...z[7], ...z.slice(8, 15).flat(), x + w * 0.24, B, x + w * 0.1, B - h * 0.5], A('#3a64a8', 0.16)); }
    // Wolkenmeer: hinten klein, unten groß
    { const P = hexes(WOLKE); field(c, V.x, HOR, V.w, YU - HOR, klein ? 2 : 1, (x, y) => ramp(P, 0.24 + 0.42 * Math.exp(-(y - HOR) / 60) + (rausch(x / 40, y / 16) - 0.5) * 0.5));
      let y = HOR + 6; for (let j = 0; y < YU + 40; j++) { const s = 9 + Math.min(j, 12) * 1.7; for (let x = V.x - 30 + h1(j, 3) * s * 2; x < V.x + V.w + 40; x += s * (2.7 + h1(x, j) * 1.7)) haufen(c, x, y + (h1(j, x) - 0.5) * s * 0.8, s * (0.75 + h1(x, j + 5) * 0.5), fl(h1(x, j + 8) * 97), klein); y += s * 0.95; if (j % 2) mist(c, V.x + h1(j, 12) * V.w, y, 130, 14, j % 4 === 1 ? '#a8caf0' : '#ffffff', 0.3); }
      for (let i = 0; i < 60; i++) { const x = V.x + i * 5.6, s = 5 + h1(i, 61) * 6; mist(c, x, HOR + 2 - h1(i, 62) * 2, s * 1.8, s * 0.66, '#eef8ff', 0.95); } mist(c, LX, HOR + 2, 190, 12, '#ffffff', 0.6); }
    // Schatten der Brücke auf den Wolken
    for (const [y, h, a] of [[298, 42, 0.26], [288, 26, 0.2]]) { c.fillStyle = lin(c, 0, y - h, 0, y + h, [0, 'rgba(58,92,160,0)'], [0.5, 'rgba(58,92,160,' + a + ')'], [1, 'rgba(58,92,160,0)']); c.fillRect(V.x, y - h, V.w, h * 2); }
    for (const [x, y, R, v, dunst, d, B] of INSELN) {
      mist(c, x + 10, y + R * 1.9, R * 1.7, R * 0.6, '#5478b8', 0.4); put(c, fest('hbi' + v, BS, k => insel(k, v, R)), x, y);
      if (d) { const X = x + d, Y = y + R * 0.36, w = R * 0.1, U = y + R * 2.1; c.fillStyle = lin(c, 0, Y - 2, 0, U, [0, '#8cd4f4'], [0.12, '#ffffff'], [0.6, 'rgba(226,246,255,0.85)'], [1, 'rgba(255,255,255,0)']); poly(c, [X - w, Y - 1, X + w, Y - 1, X + w * 1.7, U, X - w * 1.7, U], c.fillStyle); for (let i = 0; i < 5; i++) line(c, lin(c, 0, Y, 0, U - R * 0.4, [0, 'rgba(110,180,232,0.6)'], [1, 'rgba(110,180,232,0)']), 0.4, X - w + i * w * 0.5, Y, X - w * 1.4 + i * w * 0.7, U - R * 0.4); oval(c, X - d * 0.12, Y - 2.4, w * 2, w * 0.9, '#7cc8f0'); mist(c, X, U, R * 0.5, R * 0.24, '#ffffff', 0.9); }
      if (!klein) for (let i = 0; i < R; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R * 0.8; bueschel(c, x + cos(a) * q, y + sin(a) * q * 0.46, 1.8 + r() * 1.8, r, HALM); if (i % 4 === 0) oval(c, x + cos(a) * q, y + sin(a) * q * 0.46, 0.7, 0.6, ['#ffffff', '#ffd84a', '#ff9ac0'][i % 3]); }
      for (const [a, b, s, f, l] of B) { mist(c, x + a + 6 * s, y + b + 2 * s, 20 * s, 9 * s, '#0a2a2a', 0.6); put(c, fest('hbb' + f + l, BS, k => WALD.eiche(k, f, l, 0, 0)), x + a, y + b, s, s); }
      if (dunst) { c.save(); mist(c, x, y + R * 0.9, R * 1.6, R * 1.9, '#b4d8f8', dunst); c.restore(); } mist(c, x, y + R * 1.75, R * 1.1, R * 0.42, '#ffffff', 0.75);
    }
    turmBild(c, BS);
    if (klein) { bruecke(null, c, 0, true); const Z = []; for (const o of C.obst) if (o.kind === 'lantern') Z.push([o.y, () => { oval(c, o.x + 2, o.y + 1, 8, 3, SM + '0.4)'); if (o.kind === 'lantern') { put(c, fest('hbm0', BS, k => mast(k, 0)), o.x, o.y); glow(c, o.x + 11, o.y - 14, 18, '#ffb84a', 0.5); put(c, fest('hbl', BS, lampion), o.x + 11.4, o.y - 27); } }]); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f(); }
    vignette(c, V, '#143c84', 0.24);
  });
  // Bild für die Fortsetzung am Bildschirmrand (app.js, clBackdrop): dort gehört die Brücke dazu
  K.RAND = K.RAND || {}; K.RAND[ID] = a => { const mal = ohne => { const cv = document.createElement('canvas'), V = a.view; cv.width = a.bg.width; cv.height = a.bg.height; const c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); c.scale(cv.width / V.w, cv.height / V.h); c.translate(-V.x, -V.y);
    // Turm hier überdecken: sonst stünde er über dem oberen Bildschirmrand gespiegelt auf dem Kopf
    if (ohne) { const k = cv.width / V.w, w = 84, h = 74, l = TX - w / 2, m = TX + w / 2, sp = (x, S) => { const q = document.createElement('canvas'), d = q.getContext('2d'); q.width = Math.ceil(w * k); q.height = Math.ceil(h * k); d.translate(q.width, 0); d.scale(-1, 1); d.drawImage(a.bg, (x - V.x) * k, 0, w * k, h * k, 0, 0, q.width, q.height); if (S) { d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'destination-in'; d.fillStyle = lin(d, 0, 0, q.width, 0, [0.2, 'rgba(0,0,0,0)'], [0.8, '#000']); d.fillRect(0, 0, q.width, q.height); } c.drawImage(q, l, V.y, w, h); }; sp(l - w, 0); sp(m, 1); }
    bruecke(null, c, 0); return cv; }, B = mal(false); B.spiegel = mal(true); return B; };

  // ======== Objekte ========
  ersetze(ID, { lantern(g, c, o, x, y, t) { const e = kraft(g, t), st = stufe(o), w = sin(t * 1.9 + o.x) * 0.07 + (e ? e * (g.hbw.dir * -0.34 + 0.2 * sin(t * 6 + o.x)) : 0); oval(c, x + 6, y + 2, 11, 3.2, SM + '0.26)'); oval(c, x + 1, y + 0.6, 6, 2.6, SM + '0.4)'); put(c, fest('hbm' + st, sk(g), k => mast(k, st)), x, y); glow(c, x + 11.4 - sin(w) * 11, y - 15, 21, '#ffb84a', 0.5 + 0.08 * sin(t * 7 + o.x)); put(c, fest('hbl', sk(g), lampion), x + 11.4, y - 27, 1, 1, w); if (st) riss(c, x, y - 2, 16, 0.7); return 34; } });
  { const alt = K.KLAPPE[ID]; K.KLAPPE[ID] = (g, c, k, t) => { const d = K.WANK[ID](g, k.x, t); alt(g, c, d ? { ...k, y: k.y + d } : k, t); }; }
  K.SPLITTER[ID] = i => spr('hbsp' + i, 14, 14, 7, 7, c => { const s = 2 + (i % 3) * 0.8; poly(c, [-s * 1.4, s * 0.5, -s, -s * 0.4, s * 1.4, -s * 0.5, s, s * 0.4], HOLZ[1]); poly(c, [-s * 1.4, s * 0.5, -s, -s * 0.4, s * 1.4, -s * 0.5, s * 0.4, s * 0.1], HOLZ[3]); });

  // ======== bewegter Teil unter den Karten ========
  K.WARM[ID] = S => [['hbpf2', pfeiler], ['hbpf', pfosten], ['hbm0', k => mast(k, 0)], ['hbl', lampion]].map(([n, f]) => () => fest(n, S, f)); // im Voraus rechnen, damit der Kampf ohne Ruckler beginnt
  K.LI[ID] = [[176, 6, 80, '#fff4c8', 0.2]];
  K.AMB[ID] = (g, c, t, V) => {
    neu(); const G = g.sim.env && g.sim.env.gust; if (G) { if (!g.hbw || g.hbw.t0 !== G.t0) g.hbw = { t0: G.t0, until: G.until, dir: G.dir }; } else if (g.hbw && g.hbw.until > t) g.hbw.until = t; const e = kraft(g, t);
    c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, HOR - 4 - V.y); c.clip(); sonne(c); c.restore();
    // Gischt der Wasserfälle
    for (const [i, [x, y, h, w]] of faelle.entries()) for (let j = 0; j < (g.lite ? 3 : 6); j++) { const p = fr(up(t) * 0.8 + j / 6 + i * 0.3), a = x + (h1(j, i) - 0.5) * w * 2; line(c, 'rgba(255,255,255,' + (0.8 * (1 - p)).toFixed(2) + ')', 0.7, a, y + p * h * 0.8, a, y + p * h * 0.8 + 5); }
    // Wolken ziehen unter der Brücke hindurch, mit der Böe schneller
    g.hbx = (g.hbx || 0) + cl(t - (g.hbt == null ? t : g.hbt), 0, 0.1) * (1 + e * 9) * (e ? g.hbw.dir : 1); g.hbt = t;
    for (let i = 0; i < (g.lite ? 3 : 6); i++) { const w = V.w + 170, u = (((g.hbx * (4 + i * 1.1) + i * 97) % w) + w) % w, x = V.x - 85 + u, y = 104 + (i * 53) % 270, s = 34 + (i % 3) * 14; c.save(); c.globalAlpha *= cl((Math.min(x - V.x, V.x + V.w - x) - s * 0.9) / 45); put(c, spr('hbw' + i % 3, s * 3.4, s, s * 1.7, s / 2, c => { for (let j = 0; j < 7; j++) mist(c, (h1(j, i) - 0.5) * s * 1.8, (h1(i, j) - 0.5) * s * 0.3, s * (0.4 + h1(j, 5) * 0.4), s * 0.26, '#ffffff', 0.5); }), x, y); c.restore(); }
    kranz(c, t); bruecke(g, c, t);
    for (const o of g.sim.rocks) if (o.hp > 0 && o.kind === 'lantern') glow(c, o.x + 8, o.y + 1 + hub(g, o.x, t), 20, '#ffa83a', 0.24, 12);
  };
  K.VORN = K.VORN || {}; K.VORN[ID] = vorn;
  K.OBER[ID] = (g, c, t, V) => { const e = kraft(g, t), d = e ? g.hbw.dir : 1, X = g.hbx || 0; for (let i = 0; i < (g.lite ? 4 : 9); i++) { const w = V.w + 40, x = V.x - 20 + (((X * (15 + h1(i, 2) * 9) + i * 61) % w) + w) % w, y = V.y + 60 + h1(i, 7) * (V.h - 90) + sin(t * 1.6 + i * 2) * 7; lf(c, x, y, 3.8, t * 2.4 * d + i, 0.4 + abs(sin(t * 2 + i)) * 0.8, i % 3 ? GRAS[2 + i % 2] : '#ffe07a'); } }; // Blätter
})(typeof self !== 'undefined' ? self : this);
