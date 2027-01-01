// Zugewachsener Weg (Wunsch von Jan): ein enger Hohlweg durch dichten Wald, auf dem drei Mogelbäume quer stehen. Nur für diese Begegnung.
// Gleicher Stil wie Grasweg und Herbstschlucht: gerechnetes, glattes Gelände mit Licht und Schatten, Bäume, Büsche und Felsen als kleine 3D-Modelle. Keine Tiere. Regeln in arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, mix, cl, lin, oval, glow, mist, spr, put, al } = K;
  const D = root.ArenaHD2, { TG, field, ramp, hexes, vignette, arena, poly, lf } = D, { line } = K.DORF, { Bau, neu } = K.BAU;
  const { WALD, karte, rausch, raster, kurve, zuKurve, fest, bueschel, blume } = K.BIOM;
  const sin = Math.sin, abs = Math.abs, PI = Math.PI, fl = Math.floor, fr = v => v - Math.floor(v), ID = 'weg', C = ARENAS[ID], SM = 'rgba(8,24,22,', HOR = 44, HB = 62; // HB: halbe Breite des Wegs
  // ======== Farben ========
  const SAND = ['#4e3622', '#7e5a36', '#a87e4e', '#cca872', '#ecd4a2'], WIESE = ['#123c26', '#23662c', '#47963a', '#86c04a', '#d8ec86'], WAND = ['#2c1a14', '#573824', '#87593a', '#b38256', '#dcb584'], ERDE = ['#3a2418', '#684228', '#946440', '#bc8a5a', '#e2bc88'], MOOS = ['#1c4018', '#3c6e22', '#68982e', '#a0c448', '#e0ee90'];
  const FELS = ['#26302e', '#4c5a54', '#7c8a7c', '#aeb8a0', '#e8ecd0'], STEINF = [{ P: FELS, rau: 0.3, moos: 0.86, mo: MOOS }], HOLZ = ['#3a2214', '#6a4426', '#9c6c3e', '#c89a62', '#f0d0a0'];
  const HALM = ['#1c5c2a', '#38862f', '#7ab83e', '#c8e464'], BLATT = ['#7cb83c', '#4c9434', '#b8d450', '#d8b040'];
  TG[ID] = ['#0e4a2c', '#1c742e', '#429e38', '#90ce48', '#e8f690'];

  // ======== Modelle ========
  // Wegweiser: Pfosten, zwei Bretter
  const schild = k => { const b = new Bau(40, 46, 20, 38, k, 0.12); b.kette([[0, -1, 0, 1.7], [0.3, 27, 0, 1.4]], 0, 0, 0.3); b.kiste(3, 22, 1.6, 10, 2.7, 0.7, 0, 0.08); b.kiste(-2.4, 14.6, 1.6, 8.6, 2.5, 0.7, 0, 0.02); for (const [x, y] of [[-4, 22], [10, 22], [-8, 14.6], [3.6, 14.6]]) b.kugel(x, y, 2.5, 0.5, 1); return b.bild([{ P: HOLZ, rau: 0.3 }, { P: ['#20201f', '#45433f', '#716d64', '#a39d8e', '#d8d2be'] }], 5); };
  // Wurzeln, die aus der Böschung hängen
  const wurzel = (k, i) => { const b = new Bau(30, 34, 15, 27, k, 0); for (let j = 0; j < 5; j++) { const x = -8 + j * 4 + h1(j, i) * 2, n = h1(j, i + 4) * 5 - 2.5; b.kette([[x * 0.5, 19, -2, 1.5], [x + n * 0.4, 13, 1.4, 1.15], [x + n, 6 + h1(j, i + 2) * 3, 2.6, 0.8], [x + n * 1.7, 0.5 + h1(j, i + 3) * 4, 3.4, 0.35]], 0, (h1(j, i + 6) - 0.5) * 0.14, 0.3); } return b.bild([{ P: HOLZ.map(q => mix(q, '#2a2018', 0.3)), rau: 0.4 }], i); };
  const fels = (k, i) => WALD.fels(k, i, 0, STEINF, 'mw');

  // ======== Landschaft ========
  const MITTE = y => 108 + (y < 104 ? sin((104 - y) / 60 * 1.5) * 13 : y > 300 ? -14 * ((y - 300) / 80) ** 2 : 0) + sin(y / 23) * 1.4, breit = y => HB * (y < 112 ? 0.28 + 0.72 * cl((y - 40) / 72) ** 0.8 : 1) + sin(y / 13 + 1) * 1.4 * cl((y - 60) / 40), HOCH = 24;
  // Wald auf den Böschungen: innen dicht an der Kante, nach außen in lockeren Reihen, nichts in Reih und Glied
  const WALDRAND = []; for (let s = -1; s < 2; s += 2) for (let j = 0; j < 4; j++) for (let i = 0; i < 8 + j % 2; i++) { const y = 66 + i * 45 + j * 21 % 45 + (h1(i, j * 3 + s + 7) - 0.5) * 22, x = MITTE(y) + s * (breit(y) + 26 + j * 21 + (h1(i, j * 5 + s + 3) - 0.5) * 17); if (h1(i, j + s * 2 + 31) < (j ? 0.14 : 0.3)) continue; WALDRAND.push([x, y, fl(h1(i, j + s + 5) * 2), [0, 0, 2, 3, 0, 3][fl(h1(i, j * 2 + s + 13) * 6)], 0.74 + h1(i, j + s + 9) * 0.34]); }
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.7 : 0.5, B = { x: V.x, y: HOR, w: V.w, h: V.y + V.h - HOR };
    const seit = (x, y) => abs(x - MITTE(y)) - breit(y) + (rausch(x / 9 + 20, y / 9) - 0.5) * 6; // < 0: auf dem Weg
    const LOCH = C.spots[0].map(([x, y]) => [x, y - 23]); // hier standen die Mogelbäume vorher am Wegrand: aufgewühlte Erde
    karte(c, B, res, (x, y, o) => {
      const d = seit(x, y), k = rausch(x / 7, y / 5.6), f = rausch(x / 1.6, y / 1.4), g = 0.5 + 0.24 * sin(x / 21 + 1.4 * sin(y / 25)) + 0.2 * sin(y / 15 + 1.5 * sin(x / 29 + 2)), steil = 13 * cl((y - 40) / 60, 0.25, 1);
      if (d < 0) { // Weg: Sand, in der Mitte ausgetreten, am Rand Gras
        const spur = Math.exp(-((abs(x - MITTE(y)) - breit(y) * 0.34) ** 2) / 60), rand = Math.max(cl((d + 13 + (rausch(x / 11 + 9, y / 13) - 0.5) * 26) / 5), cl((rausch(x / 13 + 70, y / 10 + 30) + (k - 0.5) * 0.12 - 0.66) * 6) * 0.7); o.m = 0; o.h = -spur * 1.3 + (k - 0.5) * 0.9 + (g - 0.5) * 2; o.v = (g - 0.5) * 0.16 + (k - 0.5) * 0.1 + (f - 0.5) * 0.04 - spur * 0.05 + 0.02 + Math.exp(-((y - 200) ** 2) / 9000) * 0.05; o.m2 = 1; o.f = rand; o.h += rand * 1.2;
        for (const [a, b] of LOCH) { const e = Math.hypot((x - a) / 15, (y - b) / 7) + (k - 0.5) * 0.5; if (e < 1) { o.m2 = 3; o.f = cl((1 - e) * 3); o.h += (e < 0.6 ? -1.8 : 1.2) * o.f + (f - 0.5) * 1.6 * o.f; o.v -= 0.06 * o.f; } }
        o.z = 0; return; }
      if (d < steil) { const q = d / steil, sch = rausch(x / 14, y / 3) - 0.5; o.m = 2; o.h = q * HOCH + (rausch(x / 3.4, y / 3.6) - 0.5) * 3 + sch * 2; o.z = q * HOCH; o.v = sch * 0.16 + (k - 0.5) * 0.12 - (1 - q) * 0.06 + (x < 108 ? 0.14 : 0.02); o.m2 = 4; o.f = cl((q - 0.62 + (k - 0.5) * 0.9) * 3.4); if (q < 0.16) { o.m2 = 1; o.f = cl(1 - q * 7) * 0.9; } return; } // Böschung: Erde, oben Moos
      o.m = 1; o.h = HOCH + (g - 0.5) * 5 + (k - 0.5) * 0.4; o.z = HOCH; o.v = (g - 0.5) * 0.24 + (k - 0.5) * 0.12 + (f - 0.5) * 0.04 - 0.08; o.m2 = 4; o.f = cl((rausch(x / 12 + 60, y / 9) - 0.5) * 3) * 0.6;
    }, [SAND, WIESE, WAND, ERDE, MOOS], { amb: [1, 1.02, 0.92], key: 1.02, lang: 22, sch: 0.42 });

    // Tiefe: heller Ausgang am Ende des Wegs, davor Stämme und Laub
    { c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, HOR + 14 - V.y); c.clip(); const HI = hexes(['#1c6a48', '#4ea45c', '#9cd074', '#e0f09c', '#fffde0']); field(c, V.x, V.y, V.w, HOR - V.y + 1, klein ? 2 : 0.8, (x, y) => ramp(HI, 0.1 + Math.exp(-(((x - 118) / 56) ** 2 + ((y - 26) / 38) ** 2)) * 0.88 + (rausch(x / 12, y / 9) - 0.5) * 0.18));
      for (const [n, col, w, y1, sd, frei] of [[17, '#7cbc74', 2.4, 34, 3, 12], [12, '#469460', 3.8, 40, 7, 26], [9, '#1f6848', 5.8, 46, 11, 44]]) { for (let i = 0; i < n; i++) { const x = V.x + (i + 0.5 + (h1(i, sd) - 0.5) * 0.8) * V.w / n, s = w * (0.7 + h1(i, sd + 1) * 0.7); if (abs(x - 118) < frei) continue; c.fillStyle = lin(c, x - s, 0, x + s, 0, [0, mix(col, '#fffbc0', x > 118 ? 0.42 : 0.08)], [0.5, col], [1, mix(col, '#fffbc0', x > 118 ? 0.04 : 0.4)]); c.beginPath(); c.moveTo(x - s * 1.6, y1 + 4); c.quadraticCurveTo(x - s * 0.6, y1 - 8, x - s * 0.5, V.y - 2); c.lineTo(x + s * 0.5, V.y - 2); c.quadraticCurveTo(x + s * 0.6, y1 - 8, x + s * 1.6, y1 + 4); c.fill(); }
        for (let i = 0; i < (klein ? 24 : 80); i++) { const x = V.x + r() * V.w; if (abs(x - 118) < frei * 0.8) continue; lf(c, x, y1 + 5 - r() * r() * 12, 2 + r() * 3, r() * TAU, 1.3, mix(col, r() < 0.4 ? '#f0fa9c' : '#0a4a38', r() * 0.32)); } mist(c, 118, y1, 120, 10, '#f4fac4', 0.4); }
      glow(c, 118, 28, 62, '#fffbd0', 0.55, 46); c.restore(); mist(c, 118, HOR + 6, 46, 12, '#fdf8cc', 0.6); }

    const Z = [], SW = [], stell = (x, y, s, sch, bf) => { if (sch) SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, bf(), x, y, s, s)]); }, fleck = (w, h, a = 0.4) => c => { mist(c, w * 0.36, h * 0.36, w * 1.4, h * 1.4, '#0c2018', a); mist(c, 0, 0, w, h, '#0c2018', a); };
    // dichter Wald auf den Böschungen, davor Büsche und Farn an der Kante
    for (const [x, y, v, f, s] of WALDRAND) stell(x, y, s, c => WALD.eicheS(c, v, 0.34), () => fest('mwe' + v + f, BS, k => WALD.eiche(k, v, f, 0, 0)));
    for (let s = -1; s < 2; s += 2) for (let i = 0; i < 13; i++) { const y = 84 + i * 24 + h1(i, s + 21) * 9, x = MITTE(y) + s * (breit(y) + 17 + h1(i, s + 23) * 6), v = i % 2, f = [0, 2, 4, 1][(i + s + 1) % 4]; if (i % 3 === 1) stell(x, y, 0.56, fleck(13, 6, 0.3), () => fest('mwf' + v, BS, k => WALD.farn(k, v))); else stell(x, y, 0.6 + h1(i, s + 25) * 0.24, fleck(13, 5), () => fest('mwb' + v + f, BS, k => WALD.busch(k, v, f, 0, 0))); }
    for (const [s, y, i] of [[-1, 176, 0], [1, 162, 1], [-1, 292, 2], [1, 284, 0], [1, 336, 2], [-1, 128, 1]]) stell(MITTE(y) + s * (breit(y) + 7), y + 6, 0.72, null, () => fest('mww' + i, BS, k => wurzel(k, i)));
    for (const [x, y, s, i] of [[48, 146, 0.42, 0], [170, 218, 0.36, 1], [44, 322, 0.5, 2], [172, 344, 0.44, 0], [84, 74, 0.3, 1]]) stell(x, y, s, fleck(16, 6), () => fels(BS, i));
    stell(156, 96, 0.82, fleck(9, 4), () => fest('mws', BS, schild));
    // Gras an den Rändern, Steinchen und Blätter auf dem Weg, ein paar Blumen
    const HM = klein ? 40 : 150; for (let i = 0; i < HM; i++) { const y = 62 + r() * 318, s = r() < 0.5 ? -1 : 1, x = MITTE(y) + s * (breit(y) - 1 - r() * r() * 20); bueschel(c, x, y, 2.8 + r() * 3.4, r, HALM); }
    for (let i = 0; i < (klein ? 12 : 46); i++) { const y = 90 + r() * 285, x = MITTE(y) + (r() - 0.5) * breit(y) * 1.5, s = 0.6 + r() * 1.1; oval(c, x + 0.4, y + 0.5, s * 1.1, s * 0.7, SM + '0.35)'); oval(c, x, y, s, s * 0.66, mix('#b89a74', '#efe0c0', r())); }
    if (!klein) for (let i = 0; i < 44; i++) { const y = 80 + r() * 300, x = MITTE(y) + (r() - 0.5) * breit(y) * 1.9; lf(c, x, y, 2 + r() * 1.6, r() * TAU, 0.9, BLATT[fl(r() * 4)]); }
    for (const [x, y, k] of [[52, 228, '#ffffff'], [166, 270, '#ffd84a'], [50, 172, '#ff9cd4'], [167, 146, '#ffffff'], [62, 352, '#ffd84a']]) for (let j = 0; j < 5; j++) { const u = x + (r() + r() - 1) * 9, v = y + (r() + r() - 1) * 7; bueschel(c, u, v + 1.6, 2.4, r, HALM); blume(c, u, v, 1.5 + r() * 0.5, k, r); }
    if (klein) for (const o of C.obst) stell(o.x, o.y, o.kind === 'boulder' ? 0.7 : 1, fleck(12, 5), () => o.kind === 'boulder' ? fels(BS, o.x > 108 ? 1 : 0) : WALD.busch(BS, 0, 0, 1, 0));
    for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
    // Sonnenstrahlen vom Ausgang her
    c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, w, z, a] of [[96, 14, -34, 0.1], [116, 18, 4, 0.12], [134, 12, 40, 0.09]]) { c.fillStyle = lin(c, 0, 10, 0, 240, [0, 'rgba(255,248,190,' + a + ')'], [1, 'rgba(255,248,190,0)']); poly(c, [x, 10, x + w, 10, x + w * 2 + z, 240, x + z - w * 0.8, 240], c.fillStyle); } glow(c, 108, 200, 90, '#fff0a8', 0.09, 120); c.restore(); vignette(c, V, '#04281e', 0.3);
  });

  // ======== bewegter Teil ========
  const blatt = (c, x, y, w, i, a, kipp) => { if (a <= 0) return; const k = BLATT[abs(i) % 4], b = spr('mwl' + abs(i) % 4, 10, 8, 5, 4, c => { c.fillStyle = k; c.beginPath(); c.moveTo(-3.4, 0); c.quadraticCurveTo(0, -2.6, 3.4, 0); c.quadraticCurveTo(0, 2.6, -3.4, 0); c.fill(); line(c, mix(k, '#fbffd0', 0.5), 0.4, -3, 0, 3, 0); }); al(c, a, () => put(c, b, x, y, 1, kipp, w)); };
  K.AMB[ID] = () => { neu(); };
  K.LI[ID] = [[118, 60, 80, '#fff2a8', 0.1]];
  K.OBER[ID] = (g, c, t, V) => { K.brkMalen(g, c, t); for (let i = 0; i < (g.lite ? 3 : 8); i++) { const p = up(t) * (0.05 + h1(i, 2) * 0.03) + h1(i, 3), q = fr(p), n = fl(p); blatt(c, V.x + h1(i, n) * V.w + q * 40 + sin(t * 1.3 + i * 2) * 6, V.y + q * (V.h + 10), t * (1 + h1(i, 4)) + i, i, Math.min(1, q * 8, (1 - q) * 8), 0.4 + abs(sin(t * 2 + i)) * 0.6); } };
})(typeof self !== 'undefined' ? self : this);
