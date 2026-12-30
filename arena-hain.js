// Beerenhain (Begegnung ab Stufe 200, Wunsch von Jan): Wiese mitten im Wald, vorn in der Mitte der große Beerenbaum, dahinter zwei weitere Bäume, ringsum am Rand überall Wald.
// Von unten kommt ein Weg und hört auf der Wiese auf, links fließt am Rand ein ganz dünner Bach. Bäume, Büsche und Farben aus der Waldlichtung (arena-wald.js). Keine Tiere (Wunsch von Jan). Regeln in arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, oval, glow, spr, put, al } = K;
  const D = root.ArenaHD2, { TG, cells, vignette, arena, lf } = D, { line } = K.DORF, W = K.WFX, { dreh, modell, neu } = K.BAU;
  const { karte, rausch, raster, kurve, zuKurve, fest, ersetze, sk, bueschel, blume, wiegen } = K.BIOM, M = K.WALDMODELL, { SM, HALM, BF, BW, KRONE } = M;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, PI = Math.PI, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'beerenhain', C = ARENAS[ID], [EX, EY, RX, RY] = C.feet.e;
  TG[ID] = ['#0a4c34', '#167a30', '#3aa838', '#8ed848', '#eafa94'];
  const GR = 1.62, GH = 1.36, [VORN, L1, R1] = C.obst; // so viel größer als in der Waldlichtung: Beerenbaum, hintere Bäume
  const PFAD = kurve([[106, 420, 12], [110, 384, 11], [102, 356, 9.6], [108, 334, 7], [106, 322, 2.4]]), BACH = kurve([[-22, -50, 3.2], [-19, 20, 3.2], [-25, 74, 3.3], [-18, 128, 3.2], [-24, 186, 3.4], [-19, 244, 3.2], [-25, 300, 3.4], [-18, 352, 3.3], [-23, 420, 3.6]]);
  // Waldrand: [x, y, Form, Laubfarbe, Größe], von hinten nach vorn
  const RAND = [[-44, 40, 0, 0, 1.1], [-8, 26, 1, 2, 1.02], [28, 20, 0, 0, 1], [66, 24, 1, 1, 0.96], [104, 18, 0, 2, 1.04], [144, 24, 1, 0, 0.98], [184, 20, 0, 1, 1], [222, 28, 1, 0, 1.04], [258, 42, 0, 2, 1.1],
    [-10, 58, 1, 0, 0.84], [226, 62, 0, 0, 0.92], [-46, 92, 1, 0, 1.12], [252, 98, 1, 2, 1.1], [-47, 146, 0, 2, 1.14], [258, 154, 0, 0, 1.14], [-46, 202, 1, 1, 1.12], [256, 210, 1, 0, 1.12], [-48, 258, 0, 0, 1.16], [259, 268, 0, 1, 1.14], [-46, 316, 1, 2, 1.16], [254, 326, 1, 0, 1.16],
    [-40, 376, 0, 0, 1.2], [250, 384, 0, 2, 1.2], [18, 398, 1, 0, 1.06], [196, 402, 0, 0, 1.08], [-10, 412, 0, 1, 1.1], [228, 420, 1, 1, 1.1]];
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, w1 = zuKurve(PFAD), w3 = zuKurve(BACH), dW = raster(V, w1, 2), dB = raster(V, w3, 2), q = cells(23), ell = (x, y) => hyp((x - EX) / RX, (y - EY) / RY);
    const welle = (x, y) => 0.5 + 0.24 * sin(x / 24 + 1.3 * sin(y / 27 + 0.9)) + 0.2 * sin(y / 17 + 1.4 * sin(x / 31 + 1));
    karte(c, V, klein ? 1.8 : 0.5, (x, y, o) => {
      const g = welle(x, y), k = rausch(x / 8, y / 6.4), f = rausch(x / 1.6, y / 1.4), b = dB(x, y) + (k - 0.5) * 1.6, innen = cl((1.2 - ell(x, y) - (k - 0.5) * 0.1) / 0.2);
      if (b < 0) { const [d] = q(x / 8 + g, y / 6 + k), t = cl(-b / 3); o.m = 2; o.h = -2.4; o.z = -1.6; o.v = 0.14 - t * 0.12 + cl(1 - d / 0.1) * 0.12 + cl(1 + b / 0.8) * 0.2; return; }
      const w = dW(x, y) + (rausch(x / 5 + 40, y / 4.4) - 0.5) * 5, sonne = Math.exp(-((x - 108) ** 2 / 7600 + (y - 226) ** 2 / 8600));
      o.m = 0; o.m2 = 1; o.f = 1 - innen; o.h = (g - 0.5) * 6 + (k - 0.5) * 0.2 + (1 - innen) * 2.6; o.z = (1 - innen) * 2; o.v = (g - 0.5) * 0.22 + (k - 0.5) * 0.12 + (f - 0.5) * 0.04 + sonne * 0.13 - 0.04;
      const mo = cl((rausch(x / 17 + 30, y / 13 + 8) - 0.56) / 0.2) * innen; if (mo > 0) { o.m2 = 3; o.f = Math.max(o.f, mo * 0.45); }
      if (b < 2.6) { const p = cl((2.4 - b) / 2); o.m2 = 4; o.f = p * 0.8; o.v -= p * 0.1; }
      if (w < 4) { const p = cl((2.4 - w) / 3.4), [d, id] = q(x / 2.6 + 9, y / 2.2); o.m2 = 4; o.f = p; o.h -= p * 1.6; if (p > 0.4 && id > 0.93 && d > 0.16) { o.h += 0.8 * Math.min(1, (d - 0.16) * 5); o.v += 0.12; } }
    }, [M.WIESE, M.GRUND, M.SEE, M.MOOS, M.ERDE], { amb: [1, 1.02, 0.96], key: 1.05, lang: 14, sch: 0.4 });
    const Z = [], SW = [], stell = (x, y, s, sch, bf) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s)]); }, fleck = (w, h, a = 0.36) => c => { oval(c, w * 0.36, h * 0.36, w * 1.1, h, SM + a + ')'); oval(c, 1, 0.6, w * 0.8, h * 0.8, SM + a * 0.7 + ')'); };
    const frei = (x, y, m = 2.4) => dW(x, y) > m && dB(x, y) > 2.4;
    if (!klein) for (let i = 0; i < 340; i++) { const x = V.x + r() * V.w, y = 40 + r() * (V.y + V.h - 40); if (frei(x, y)) lf(c, x, y, 1.5 + r() * 2.2, -PI / 2 + (r() - 0.5) * 1.3, 0.36, r() < 0.5 ? 'rgba(10,84,44,0.5)' : 'rgba(222,246,120,0.46)'); }
    for (let i = 0; i < (klein ? 20 : 74); i++) { const x = V.x + r() * V.w, y = 70 + r() * 330; if (frei(x, y)) bueschel(c, x, y, 3 + r() * 3.6, r, HALM); }
    for (const [L, n] of [[PFAD, 0.7], [BACH, 0.8]]) for (let i = 0; i < L.length * (klein ? n * 0.4 : n); i++) { const p = L[fl(r() * L.length)], s = r() < 0.5 ? -1 : 1, x = p[0] + s * (p[2] + 2.6 + r() * 2.4), y = p[1] + (r() - 0.5) * 6; if (y > 40 && frei(x, y, 1)) bueschel(c, x, y, 3 + r() * 2.8, r, HALM); }
    for (const [x, y, k, m] of [[36, 268, '#ffffff', 7], [184, 254, '#ff9cd4', 6], [70, 306, '#ffe46a', 6], [160, 312, '#ffffff', 5], [206, 150, '#7cb8ff', 5], [8, 150, '#ff9cd4', 5]]) for (let j = 0; j < m; j++) { const u = x + (r() + r() - 1) * 13, v = y + (r() + r() - 1) * 8; if (!frei(u, v, 1)) continue; bueschel(c, u, v + 1.6, 2.6, r, HALM); blume(c, u, v, 1.5 + r() * 0.6, k, r); }
    // Saum aus Büschen, Farn und Steinen vor dem Waldrand; der Weg unten und der Bach links bleiben frei
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + (h1(i, 1) - 0.5) * 0.12, d = 17 + h1(i, 2) * 9, x = EX + cos(a) * (RX + d), y = EY + sin(a) * (RY + d * 1.5), v = i % 2, f = [0, 2, 0, 1, 0][i % 5], s = 0.76 + h1(i, 4) * 0.3; if (dW(x, y) < 11 || dB(x, y) < 11 || y > 392) continue; i % 4 === 3 ? stell(x, y, s * 0.72, fleck(14, 6, 0.3), () => fest('wlf' + v, BS, k => M.farn(k, v))) : stell(x, y, s, fleck(13, 5), () => fest('wlu' + v + f, BS, k => M.busch(k, v, f))); }
    for (const [x, y, s, i] of [[-34, 118, 0.32, 0], [-12, 214, 0.26, 1], [-33, 284, 0.34, 1], [128, 372, 0.34, 0], [82, 350, 0.24, 1], [214, 96, 0.4, 0]]) stell(x, y, s, fleck(15, 6.4, 0.44), () => M.fels(BS, i));
    for (const [x, y, s] of [[88, 372, 0.6], [222, 292, 0.6]]) stell(x, y, s, fleck(9, 3.4), () => fest('wlp', BS, M.pilze));
    for (const [x, y, a, f, s] of RAND) stell(x, y, s, c => M.baumS(c, a), () => fest('wlt' + a + f + '0' + 2, BS, k => M.baum(k, a, f, 0, 0)));
    if (klein) for (const o of C.obst) { const v = o === VORN, a = v ? 0 : o.v ? 0 : 1, f = v ? 1 : 0, s = v ? GR : GH; stell(o.x, o.y, s, c => M.baumS(c, a), () => M.baum(BS, a, f, 0, 0)); }
    for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 112, 226, 130, '#fff49a', 0.1, 110); c.restore(); vignette(c, V, '#04382e', 0.2);
  });

  // ======== Beerenbaum: Beeren hängen vorn in der Krone (Punkte im Baummodell) ========
  const PLATZ = [[-15, 23], [-7, 19], [3, 21.5], [13, 20], [18, 27], [-19, 30], [-10, 30], [0, 31], [10, 32.5], [-5, 40], [5.5, 42], [13.5, 39]].map(([x, y]) => [x * GR, -y * GR * 0.86]);
  const beere = (c, k, x, y, s, dr = 0) => { const [d, h] = AR.BERRY_COL[k] || AR.BERRY_COL.berry; c.save(); c.translate(x, y); c.rotate(dr); c.scale(s, s); line(c, '#4a3018', 0.7, 0, -5.6, 0.4, -3); lf(c, 0, -4.4, 4, -0.5, 1.5, '#8ed848'); lf(c, 0, -4.4, 3.4, PI + 0.6, 1.3, '#4ca838'); oval(c, 0, 0.3, 4.1, 4.3, mix(d, '#101020', 0.55)); oval(c, 0, 0, 3.5, 3.7, d); oval(c, -0.5, -0.8, 2.5, 2.5, mix(d, h, 0.45)); oval(c, -1.2, -1.5, 1.1, 0.9, '#ffffff'); c.restore(); };
  const HA = g => g.hain || (g.hain = { t0: -99, z: 0, fall: [] }), stand = g => g.opts && g.opts.beg && g.opts.beg();
  // wie stark ein Baum gerade schwankt: nach jedem Rütteln heftiger, klingt schnell ab. hinten: die anderen Bäume zittern mit
  const schwung = (g, o, t, hinten) => { const h = HA(g), d = t - h.t0, n = h.z; if (d < 0 || d > 1.1 || h.ruhig) return 0; return sin(d * (24 + n * 1.2)) * Math.exp(-d * 3.4) * (0.5 + n * 0.15) * (hinten ? 0.45 : 1); };
  const malBaum = (g, c, o, x, y, t, a, f, s, hinten) => { const q = schwung(g, o, t, hinten), w = wiegen(g, o, t) * 0.7 + q * 1.6; dreh(c, 'hbt' + a + f, BF, g.lite && !q ? 2 : (cl(w, -1, 1) + 1) / 2 * (BF - 1), x, y, sk(g) * (s > 1.5 ? 1.5 : 1.25), (k, i) => M.baum(k, a, f, (i / (BF - 1) * 2 - 1) * BW, 0), s * 0.94, w * 0.012 + q * 0.035); return w * 0.012 + q * 0.035; };
  ersetze(ID, {
    hainbaum(g, c, o, x, y, t) { malBaum(g, c, o, x, y, t, o.v ? 0 : 1, 0, GH, true); return 66; },
    beerbaum(g, c, o, x, y, t) {
      const rot = malBaum(g, c, o, x, y, t, 0, 1, GR, false), b = stand(g), h = HA(g); if (!b || !b.beeren) return 78;
      const im = i => { const [u, v] = PLATZ[i]; return [x + u * cos(rot) - v * sin(rot), y + v * cos(rot) + u * sin(rot)]; };
      b.beeren.forEach((k, i) => { if (b.gef.includes(i)) return; const [u, v] = im(i); beere(c, k, u, v, 1.15, sin(t * 1.3 + i) * 0.08 + rot * 9); });
      return 78;
    }
  });
  // Rütteln (app.js, clHainR): n = wievieltes Mal, i = Beere, die fällt
  K.BEERENHAIN = { ruettel(g, n, i, ruhig) {
    if (!g || g.sim.arenaId !== ID) return; const h = HA(g), t = g.sim.t; h.t0 = t; h.z = n; h.ruhig = ruhig; if (i != null) h.fall.push({ i, t0: t + 0.12 });
    if (!ruhig) { g.shakeUntil = g.quakeUntil = t + 0.18 + n * 0.025; g.shakeAmp = 0.8 + n * 0.3; }
    const L = ['#8ed848', '#d8f27c', '#3aa838', '#a0d83e']; for (const [o, m, s] of [[VORN, 8 + n * 2, GR], [L1, 2 + n, GH], [R1, 2 + n, GH]]) for (let j = 0; j < m; j++) g.part(o.x + (Math.random() - 0.5) * 38 * s, o.y - (20 + Math.random() * 26) * s, (Math.random() - 0.5) * 26, 6 + Math.random() * 14, 0.9 + Math.random() * 0.7, L[j % 4], 2, 22);
  } };
  const LIEG = i => [VORN.x + [-36, -16, 6, 26, 44, -50, -30, -4, 18, 34, 54, 12][i], VORN.y + [6, 14, 30, 18, 8, 16, 26, 20, 34, 28, 18, 12][i]];
  const schatten = a => spr('hbs' + a, 96, 50, 34, 18, c => M.baumS(c, a, 0.34));
  K.WARM[ID] = S => [[0, 1, 1.5], [1, 0, 1.25], [0, 0, 1.25]].flatMap(([a, f, s]) => Array.from({ length: BF }, (_, i) => () => modell('hbt' + a + f + i, S * s, k => M.baum(k, a, f, (i / (BF - 1) * 2 - 1) * BW, 0), true)));
  K.LI[ID] = [[112, 210, 90, '#fff6b8', 0.05]];
  K.AMB[ID] = (g, c, t, V) => {
    neu(); for (const [o, a, s] of [[L1, 1, GH], [R1, 0, GH], [VORN, 0, GR]]) put(c, schatten(a), o.x, o.y, s, s);
    for (let i = 0; i < (g.lite ? 5 : 12); i++) { const p = fr(up(t) * 0.05 + i / 12), [x, y] = BACH[fl(p * (BACH.length - 1))], a = sin(p * PI); line(c, 'rgba(236,255,248,' + (0.75 * a).toFixed(2) + ')', 0.6, x + sin(i * 2) * 1.4, y - 2.6, x + sin(i * 2) * 1.4 + 0.4, y + 2.6); }
    // heruntergefallene Beeren liegen unter dem Baum, frisch gefallene hüpfen noch
    const b = stand(g), h = HA(g); if (b && b.gef) for (const i of b.gef) { const f = h.fall.find(q => q.i === i), d = f ? t - f.t0 : 9, [X, Y] = LIEG(i), [u, v] = PLATZ[i]; if (d < 0.9) continue; oval(c, X + 1, Y + 3.4, 4.4, 1.7, SM + '0.45)'); beere(c, b.beeren[i], X, Y, 1.05, (i % 5 - 2) * 0.5); }
  };
  K.OBER[ID] = (g, c, t, V) => {
    W.malen(g, c, t); if (K.brkMalen) K.brkMalen(g, c, t);
    const b = stand(g), h = HA(g); if (b && b.gef) for (const f of h.fall) { const d = t - f.t0; if (d >= 0.9) continue; const [X, Y] = LIEG(f.i), x0 = VORN.x + PLATZ[f.i][0], y0 = VORN.y + PLATZ[f.i][1], q = cl(d / 0.55), hu = d > 0.55 ? abs(sin((d - 0.55) / 0.35 * PI)) * 7 : 0; beere(c, b.beeren[f.i], x0 + (X - x0) * q, y0 + (Y - y0) * q * q - hu, 1.15, d * 7); }
    for (let i = 0; i < (g.lite ? 4 : 9); i++) { const p = up(t) * (0.03 + h1(i, 2) * 0.02) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + fr(h1(i, n) + q * 0.12) * V.w, y = V.y + 60 + h1(i, n + 5) * (V.h - 90); glow(c, x, y - q * 26 + sin(t * 1.1 + i) * 5, 2, i % 2 ? '#fff6b0' : '#d8ffa0', 0.7 * sin(q * PI)); } // Pollen im Licht
  };
})(typeof self !== 'undefined' ? self : this);
