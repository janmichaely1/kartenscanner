// Blizzach-Tempel mit Regigigas (Begegnung ab Sinnoh): Halle aus verschneitem Stein, in der Mitte spiegelglattes Eis, hinten die schlafende Statue. Gemalt mit dem 3D-Maler aus arena-hoenn.js.
// Regeln in cardlocke.js (Blizzach-Tempel), Felder in arenas.js (EIS_FELD). g.gleit = laufendes Rutschen, kommt aus app.js (clEisZug). Im Kampf: Vorspiel mit Erwachen (Battle.gigasWacht)
(function (root) {
  const AR = root.Arenas, K = root.ArenaHD.kit, { h1, glow, mist, put, cl, TAU } = K, { TG, arena } = root.ArenaHD2, { szene, ding, ST, glatt, weich, fest, schatten, canvas } = K.WELT, { platten } = K.WELT.BAU;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, sqrt = Math.sqrt, ID = 'blizzach', L = [-0.6, 0.74, 0.2], FELD = AR.EIS_FELD, rnd = Math.random;
  const STEIN = ['#141c30', '#2a3a56', '#4c6484', '#8098b4', '#bccede'], WAND = ['#0c1222', '#1c2840', '#344a68', '#5a7694', '#94aec6'], SCHNEE = ['#4c6c9c', '#8cb0d4', '#c4dcf0', '#ecf6fc', '#ffffff'], EISF = ['#0c3064', '#1c5c98', '#3c90c4', '#84c8e8', '#e4f8ff'], EISK = ['#1c5c98', '#4ca0d4', '#98d8f4', '#dcf6ff', '#ffffff'];
  TG[ID] = EISF; const TW = 22, TH = 16.5, X0 = 9, X1 = 207, Y0 = 163.7, Y1 = 295.8; // Rand der Eisfläche im Bild
  const MX = 108, MY = 214, MZ = MY / ST, RX = 118, RZ = 122 / ST, q8 = (x, z) => ((abs(x - MX) / RX) ** 9 + (abs(z - MZ) / RZ) ** 9) ** (1 / 9);
  // ---- Regigigas ---- von der echten Karte (A2-179) freigestellt: regigigas.webp wach, regigigas-statue.webp als verschneite Steinstatue. Bauch und Füße, die auf der Karte verdeckt sind, sind ergänzt
  const SX = 108, SY = 143, GW = 148, GH = GW * 750 / 1083; // Füße und Größe der Statue
  const EDEL = [['#ff3c6c', ['#7c0814', '#e01828', '#ff4450', '#ffa098', '#fff0e8']], ['#3ce0e8', ['#0c2c88', '#1c68e0', '#48a4ff', '#a4d8ff', '#f0fcff']], ['#dce8f4', ['#5c6c80', '#a4b4c4', '#dce8f4', '#ffffff', '#ffffff']]];
  const PAARE = [[[0.3733, 0.347], [0.6226, 0.347]], [[0.392, 0.455], [0.6087, 0.457]], [[0.41, 0.567], [0.5893, 0.567]]]; // die drei Paare im Bild, links und rechts
  const BILD = [null, null], hol = w => { if (BILD[w] || typeof Image === 'undefined') return BILD[w]; const im = BILD[w] = new Image(); im.onload = () => { const da = () => { im.da = true; }; im.decode ? im.decode().then(da, da) : da(); }; im.src = w ? 'regigigas.webp' : 'regigigas-statue.webp'; return im; };
  const punkt = ([x, y]) => [SX + (x - 0.5) * GW, SY + (y - 1) * GH]; // Edelstein im Bild
  const klein = (im, S) => { if (im.S === S) return im.kl; const cv = canvas(Math.round(GW * S), Math.round(GH * S)), d = cv.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(im, 0, 0, cv.width, cv.height); im.S = S; return im.kl = cv; }, // sauber auf Anzeigegröße gerechnet, sonst flimmern die Tuschepunkte
    maleG = (c, w, S, dx = 0, atem = 0) => { const im = hol(w); if (im && im.da) c.drawImage(klein(im, S), SX - GW / 2 + dx, SY - GH * (1 + atem), GW, GH * (1 + atem)); };
  // Spiegelung im Eis: einmal gemalt, nach unten hin ausgeblendet
  const spiegel = w => { const im = hol(w); if (!im || !im.da) return null; if (im.sp) return im.sp; const k = 2, h = 96, cv = canvas(GW * k, h * k), d = cv.getContext('2d'); d.scale(k, k); d.save(); d.translate(0, GH); d.scale(1, -1); d.filter = 'blur(' + 1.1 * k + 'px)'; d.drawImage(im, 0, 0, GW, GH); d.restore(); d.globalCompositeOperation = 'destination-in'; const g = d.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(0, 0, GW, h); return im.sp = cv; };
  const male = (c, w, S, al, dx, atem) => { const sp = spiegel(w); if (sp) { c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip(); c.globalAlpha = al; c.drawImage(sp, SX - GW / 2, Y0 - 7, GW, 96); c.restore(); } c.globalAlpha = al; maleG(c, w, S, dx, atem); c.globalAlpha = 1; };
  const skala = g => Math.max(2, Math.min(5, g.S || 3));

  // ---- Felsen auf dem Eis ---- vier Formen: Findling mit Schneehaube, unten am Eis angefroren
  const felsM = i => k => ding(48, 48, 24, 32, k, [{ P: STEIN, Q: [SCHNEE], f: (x, y, z, na, nb) => { const v = glatt(x / 4 + i * 5, z / 4 + y / 4) * 0.14 + (abs(glatt(x / 6 + i, y / 6 + z / 7)) < 0.04 ? -0.16 : 0); return nb + glatt(x / 4, z / 4 + i) * 0.35 > 0.66 && y > 3 ? [0.12, 1] : [v, 0]; }, glanz: 0.06 }, { P: EISK, f: (x, y, z) => glatt(x / 2, z / 2) * 0.1, glanz: 0.4, hart: 16 }, { P: SCHNEE }], w => {
    const q = K.rng(31 + i * 17); w.fels(0, -1, 0, 9.2, 14 + i % 3 * 2.4, 0, 0, 11 + i * 3, 8, 0.2); w.fels(i % 2 ? 6 : -6, -1, 3.5, 5.4, 8, 0, -0.02, 5 + i, 7, 0.2); w.ei(0, 13.4 + i % 3 * 2.2, -0.5, 6.4, 2.4, 5.6, 2, 0.02);
    for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + q(), r = 9 + q() * 2.4, h = 3 + q() * 4; w.klotz(cos(a) * r, h / 2 - 1, sin(a) * r * 0.9, [[1, 0.35, 0.2, 1.5], [-1, 0.35, 0.1, 1.5], [0.1, 0.35, 1, 1.5], [0, 0.35, -1, 1.5], [0, -1, 0, h / 2]], h, 1, 0.02); } }, { L, schatten: [4, 20, 60, 0.46] });
  const fels = (S, i) => fest('bzf' + i % 4, S, felsM(i % 4));
  // Platte vor der Statue: sechs Mulden wie die Steine in Regigigas' Brust
  const platteM = an => k => ding(50, 36, 25, 20, k, [{ P: STEIN, f: (x, y, z) => glatt(x / 3, z / 3) * 0.1, glanz: 0.1 }, { P: an ? ['#8c5408', '#d89418', '#ffcc3c', '#ffec94', '#ffffff'] : ['#2c2c38', '#605848', '#a08c58', '#d0b874', '#f0e0ac'], f: () => 0, glanz: 0.3 }, ...EDEL.map(([, P]) => an ? { P, glut: true, f: () => -0.3 } : { P: ['#080c18', '#10182a', '#1c2a42', '#344c6c', '#5c7c9c'] })], w => {
    w.kiste(0, 0.4, 0, 14.4, 1.4, 11.4, 0, -0.03, 0, 0.7); w.kiste(0, 1.5, 0, 12.6, 1.2, 9.6, 1, 0, 0, 0.5); w.kiste(0, 2, 0, 11.3, 1.2, 8.3, 0, 0.04, 0, 0.3); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) w.kegel(s * (5.6 - abs(i - 1) * 0.6), 3.1, (i - 1) * 5, 1.9, 1.9, 0.3, 2 + i); }, { L });

  // ---- Halle ----
  const SAEULEN = [[2, 96], [34, 84], [182, 84], [214, 96], [-4, 176], [220, 176], [-4, 244], [220, 244]], LAMPE = [[14, 138], [202, 138], [-6, 312], [222, 312]];
  const hoehe = (x, z) => { const q = q8(x, z), vorn = cl((z - MZ) / RZ), tor = weich((abs(x - MX) - 20) / 7) * 1, wand = (62 * (1 - weich((vorn - 0.3) / 0.5)) + 5) * (z > MZ + RZ * 0.8 ? tor : 1); return weich((q - 1.02) / 0.03) * wand + (q > 1.07 ? glatt(x / 15, z / 15) * 6 * weich((q - 1.07) / 0.1) : 0); };
  const imEis = (x, y) => Math.min(x - X0, X1 - x, y - Y0, Y1 - y);
  const schneeAussen = (x, z, q) => { const v = glatt(x / 16, z / 16) * 0.16 + glatt(x / 4, z / 4) * 0.05, [d, id] = platten(x, z, 30), dick = glatt(x / 24 + 4, z / 22) + cl((1.1 - q) / 0.05) * 0.5; return dick > 0.36 ? [-0.34 + v, 1] : [-0.2 + v + (d < 1.4 ? -0.16 : 0) + (h1(id, 5) - 0.5) * 0.1, 0]; }; // Mauerkrone und Fels ringsum, im Dunkeln
  const boden = (x, y, z, na, nb) => {
    const q = q8(x, z), Y = z * ST, e = imEis(x, Y) + 1.2 + glatt(x / 9, z / 9) * 1.5 + glatt(x / 3, z / 3) * 0.5 - 5 * cl(1 - Math.hypot(Math.min(x - X0, X1 - x), Math.min(Y - Y0, Y1 - Y)) / 9);
    if (nb < 0.75 && y > 1) { const zl = fl(y / 10.5), s = ((x + z) / 25 + zl * 0.5) % 1, v = glatt(x / 3, y / 3 + z / 3) * 0.09 + (y / 10.5 % 1 < 0.09 || s < 0.045 ? -0.18 : 0) + (h1(zl, fl((x + z) / 25 + zl * 0.5)) - 0.5) * 0.12; return [v, 0]; } // Wand aus Blöcken, auf den Fugen liegt Schnee
    if (q > 1.04) return schneeAussen(x, z, q);
    if (e > 0) { // Eis: tief blau, helle Risse, kaum sichtbare Felder zum Planen
      const u = (x - X0) / TW, w = (Y - Y0) / TH, i = fl(u), j = fl(w), fu = Math.min(u - i, 1 - u + i) * TW, fv = Math.min(w - j, 1 - w + j) * TH, kante = Math.min(fu, fv), [r1] = platten(x + glatt(x / 5, z / 5) * 1.6 + 31, z + glatt(z / 5, x / 5) * 1.6, 52), [r2] = platten(x + 7, z + glatt(x / 6, z / 6) * 1.5 + 90, 21), ma = glatt(x / 30 + 2, z / 28), mb = glatt(x / 19 + 8, z / 17), tief = glatt(x / 34, z / 30) * 0.16 + glatt(x / 9, z / 12) * 0.05;
      let v = -0.25 + tief + ((i + j) % 2 ? 0.05 : -0.035) + (kante < 0.45 ? 0.1 : 0) + (ma > -0.12 ? (r1 < 0.5 ? 0.36 : r1 < 2.6 ? 0.1 * (1 - r1 / 2.6) : 0) * cl((ma + 0.12) * 5) : 0) + (mb > 0.1 && r2 < 0.36 ? 0.26 * cl((mb - 0.1) * 6) : 0); const streif = glatt((x + z * 0.8) / 30, (x - z) / 190); if (streif > 0.22) v += 0.08; if (e < 3) v += 0.24 * (1 - e / 3); return [v, 2]; }
    const schn = glatt(x / 13 + 5, z / 13) * 0.6 + glatt(x / 4, z / 4) * 0.14 + cl((q - 0.84) / 0.14) * 0.6 + cl((4 + e) / 4) * 0.3; if (schn > 0.34) return [0.0 + glatt(x / 5, z / 5) * 0.08, 1];
    const [d, id] = platten(x, z, 17); return [-0.02 + glatt(x / 3, z / 3) * 0.07 + (d < 1 ? -0.17 : 0) + (h1(id, 3) - 0.5) * 0.1, 0];
  };
  const zapfen = (w, x, y, z, h, r) => w.kette([[x, y, z, r], [x, y - h * 0.5, z, r * 0.6], [x, y - h, z, 0.25]], 4, 0.04, 0.3);
  arena(ID, (c, V, r, BS) => {
    const korn = (x, y, z) => glatt(x / 3, z / 3 + y / 3) * 0.1, M = [{ P: WAND, Q: [SCHNEE, EISF], f: boden, glanz: 0.1, hart: 20 }, { P: STEIN, Q: [SCHNEE], f: (x, y, z, na, nb) => nb + glatt(x / 6, z / 6) * 0.4 > 0.94 && glatt(x / 11, z / 11 + 3) > -0.15 ? [0.04, 1] : [korn(x, y, z), 0], glanz: 0.05 }, { P: SCHNEE, f: (x, y, z) => glatt(x / 5, z / 5) * 0.07 }, { P: ['#14505c', '#2498a8', '#5ce0e4', '#b8fcf8', '#ffffff'], glut: true }, { P: EISK, f: korn, glanz: 0.45, hart: 16 },
      { P: ['#3c2018', '#744030', '#a86848', '#d89c70', '#f8d4a8'], f: korn }, { P: ['#103c70', '#2c78b4', '#64b4e0', '#acE0f8', '#f4fcff'].map(q => q.toLowerCase()), f: korn, glanz: 0.35 }, { P: ['#20242e', '#48505e', '#7c8896', '#b4c0cc', '#f0f6fc'], f: korn, glanz: 0.4 }];
    const s = szene(V, BS, { L, hoch: [-4, 110], ks: 2.2, amb: 0.27, sonne: 0.44 }, w => {
      w.land(V.x - 20, V.y / ST - 80, V.x + V.w + 20, (V.y + V.h) / ST + 30, BS < 3 ? 3 : 1.1, hoehe, 0);
      // Podest mit drei Stufen, darauf die drei Zeichen der Regis
      w.ort(MX, 122 / ST); w.kiste(0, 1, 0, 74, 2, 25, 1, -0.04, 0, 1); w.kiste(0, 3.4, -2, 68, 2, 20, 1, 0, 0, 1); w.ort(0, 0);
      // Säulen: Sockel, Schaft mit Rillen, Kapitell, Schneehaube, Eiszapfen
      SAEULEN.forEach(([x, y], i) => { const h = i < 4 ? 62 : 46; w.ort(x, y / ST); w.kiste(0, 2.4, 0, 10, 2.6, 10, 1, -0.02, 0, 1); w.kiste(0, h / 2, 0, 7, h / 2, 7, 1, 0, 0, 1.6); for (const u of [-3.4, 0, 3.4]) w.kiste(u, h / 2, 6.9, 0.7, h / 2 - 7, 0.5, 1, -0.2); for (const hy of [h * 0.33, h * 0.66]) w.kiste(0, hy, 0, 7.6, 0.9, 7.6, 1, -0.06); w.kiste(0, h, 0, 9.8, 3, 9.8, 1, 0.03, 0, 1); w.kiste(0, h + 3.6, 0, 9, 1.4, 9, 2, 0.02, 0, 1.3); const q = K.rng(i * 7 + 3); for (let j = 0; j < 6; j++) zapfen(w, -8.4 + j * 3.4, h - 2.6, 9.6, 5 + q() * 9, 1.2 + q() * 0.6); w.ort(0, 0); });
      // drei Bilder in der Rückwand: Stein, Eis, Metall
      [[62, 5], [108, 6], [154, 7]].forEach(([x, m]) => { w.ort(x, 92 / ST - 3); if (x !== 108) { w.kiste(0, 47, 0, 11, 11, 1.6, 1, -0.08, 0, 1); w.kiste(0, 47, 1.4, 8.4, 8.4, 1, m, 0, 0, 1); } w.ort(0, 0); });
      // Schneewehen in den Ecken und am Rand
      const q = K.rng(21); for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, y = 128 + q() * 190, x = s < 0 ? -2 - q() * 7 : 218 + q() * 7; w.ei(x, -0.6, y / ST, 5 + q() * 7, 2 + q() * 3.4, 5 + q() * 6, 2, -0.02 + q() * 0.05); } for (let i = 0; i < 18; i++) { const x = 2 + i * 12.6; if (abs(x - MX) > 24) w.ei(x, -0.6, (318 + q() * 7) / ST, 6 + q() * 7, 2 + q() * 3, 5 + q() * 4, 2); }
      // Eiskristalle
      for (const [x, y, g] of [[22, 148, 1], [196, 149, 1.1], [2, 210, 0.9], [215, 214, 0.8], [0, 282, 1.1], [217, 280, 1]]) { w.ort(x, y / ST, 0, x, g); for (let j = 0; j < 5; j++) { const a = j * 1.3, h = 15 - j * 2.2, t = j ? 0.28 : 0; w.klotz(cos(a) * j * 1.5, h / 2 - 1, sin(a) * j * 1.5, [[1, 0.1, 0.3, 2.6], [-1, 0.1, 0.3, 2.6], [0.2, 0.1, 1, 2.6], [0, 0.1, -1, 2.6], [0.8, 1, 0.5, h * 0.44], [-0.8, 1, 0.5, h * 0.44], [cos(a) * t, -1, sin(a) * t, h / 2]], h, 4, 0.02); } w.ort(0, 0); }
      // Feuerschalen mit kaltem Licht
      for (const [x, y] of LAMPE) { w.ort(x, y / ST); w.kegel(0, 0, 0, 5.4, 3, 4, 1); w.kegel(0, 4, 0, 2.2, 2.2, 12, 1); w.kegel(0, 15, 0, 3, 6.4, 5, 1, 0.02); w.klotz(0, 24, 0, [[1, 0.5, 0.2, 3], [-1, 0.5, 0.2, 3], [0.1, 0.5, 1, 3], [0, 0.5, -1, 3], [0, -1, 0, 4]], 10, 3, -0.1); w.ort(0, 0); }
    }, M);
    c.drawImage(s.cv, V.x, V.y, V.w, V.h);
    // Spiegelung des kalten Lichts im Eis (die Statue spiegelt sich in K.TEMPEL)
    const sp = canvas((X1 - X0) * BS, (Y1 - Y0) * BS), d = sp.getContext('2d'); d.setTransform(BS, 0, 0, BS, -X0 * BS, -Y0 * BS);
    for (const [x, y] of LAMPE) if (y < 200) glow(d, x, y + 48, 26, '#5ce0e4', 0.5, 50); d.globalCompositeOperation = 'destination-in'; const gr = d.createLinearGradient(0, Y0, 0, Y0 + 92); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.drawImage(sp, X0, Y0, X1 - X0, Y1 - Y0);
    c.save(); c.globalCompositeOperation = 'screen'; for (const [x, y] of LAMPE) { glow(c, x, y - 13, 34, '#48d8e0', 0.6); glow(c, x, y + 4, 44, '#2c98c0', 0.3); }
    // Licht durch das Loch im Dach
    const b = c.createLinearGradient(150, -10, 100, 190); b.addColorStop(0, 'rgba(170,215,255,0.42)'); b.addColorStop(0.65, 'rgba(150,205,255,0.16)'); b.addColorStop(1, 'rgba(140,200,255,0)'); c.fillStyle = b; c.filter = 'blur(' + 5 * BS + 'px)'; c.beginPath(); c.moveTo(128, -40); c.lineTo(178, -40); c.lineTo(166, 196); c.lineTo(46, 196); c.closePath(); c.fill(); c.filter = 'none'; c.restore();
    const g = c.createRadialGradient(MX, MY - 24, 96, MX, MY - 24, 250); g.addColorStop(0, 'rgba(4,8,26,0)'); g.addColorStop(0.45, 'rgba(4,8,26,0.42)'); g.addColorStop(1, 'rgba(4,8,26,0.86)'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, V.h);
  });

  // ---- Bewegtes ----
  const beg = g => { const b = g.opts.beg && g.opts.beg(); return b && b.art === 'tempel' ? b : null; }, kern = f => f < 0 ? 0 : f > 1 ? 1 : f;
  // Wo steht das Erwachen: 0 schläft, 1 wach. Im Vorspiel (t < 0) leuchten die Steine nacheinander auf
  const wachT = (g, t) => { const b = beg(g); if (!b || !b.team) return [0, 0]; if (g.opts.idle || g.sim.ruhig) return [1, 1]; const T = g.sim.gigasT; if (!T || t >= 0) return [1, 1]; return [weich((t - T + -1.1) / 0.9), (t - T - 0.25) / 1.5]; };
  const STEINE = g => { const b = beg(g); if (!b) return []; if (g.bzE !== b.eis) { g.bzE = b.eis; g.bzL = [...b.eis].map((q, i) => q === '1' ? [i, ...FELD(i % 9, fl(i / 9))] : 0).filter(Boolean); } return g.bzL; };
  const ausVon = b => (b.regis || []).reduce((n, a) => n | { stein: 1, eis: 2, metall: 4 }[a], 0);
  K.TEMPEL = (g, t) => {
    if (g.sim.arenaId !== ID) return; const c = g.ctx, S = skala(g), b = beg(g), [wach, hell] = wachT(g, t), aus = b ? ausVon(b) : 0, V = g.view, li = g.lite; c.save(); c.imageSmoothingEnabled = true;
    // Statue: bebt beim Erwachen, schläft sonst unter Schnee
    const beb = wach < 1 && hell > 0 ? (rnd() - 0.5) * 1.6 : 0, atem = wach >= 1 ? 0.006 + 0.006 * sin(t * (g.sim.t > 10 || g.opts.idle ? 2.6 : 1.3)) : 0;
    c.globalAlpha = 1; c.save(); c.translate(SX, SY - 3); c.scale(1, 0.2); const sg = c.createRadialGradient(0, 0, 20, 0, 0, GW * 0.56); sg.addColorStop(0, 'rgba(4,10,30,0.62)'); sg.addColorStop(0.6, 'rgba(4,10,30,0.42)'); sg.addColorStop(1, 'rgba(4,10,30,0)'); c.fillStyle = sg; c.fillRect(-GW, -GW, 2 * GW, 2 * GW); c.restore(); // Schatten am Boden
    hol(1); if (wach < 1) male(c, 0, S, 1, beb, 0); if (wach > 0) male(c, 1, S, kern(wach), beb, atem);
    // Platte
    const an = b && (b.s[1] < 0 && (!g.gleit || t > g.gleit.t1)); put(c, fest('bzp' + (an ? 1 : 0), S, platteM(an)), ...FELD(4, -1)); if (b && !b.team) glow(c, ...FELD(4, -1), 30, '#ffd45c', 0.3 + 0.16 * sin(t * 2.6)); if (an && b.team) glow(c, ...FELD(4, -1), 46, '#ffe08c', 0.4);
    if (hell > 0) { const voll = g.sim.t > 10 || g.opts.idle, puls = voll ? 0.75 + 0.2 * sin(t * 5) : 0.34 + 0.1 * sin(t * 1.8); PAARE.forEach((p, i) => { if (aus & 1 << i) { for (const q of p) { const [x, y] = punkt(q); c.globalAlpha = kern(wach); c.fillStyle = '#2c3446'; c.beginPath(); c.ellipse(x, y, 3.7, 4.2, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } return; } const a = kern((hell - i * 0.3) * 5) * (t < 0 ? 1 : puls); for (const q of p) { const [x, y] = punkt(q); glow(c, x, y, t < 0 ? 15 : 11, EDEL[i][0], a * 0.9); if (t < 0) glow(c, x, y, 5, '#ffffff', a * 0.7); } }); }
    // Spuren auf dem Eis: feine helle Kratzer, verblassen
    g.bzS = (g.bzS || []).filter(q => t - q.t0 < 9 && t >= q.t0 - 1); c.lineCap = 'round'; for (const q of g.bzS) { const a = 0.5 * (1 - (t - q.t0) / 9), e = cl((t - q.t0) / q.d); c.strokeStyle = 'rgba(232,250,255,' + a.toFixed(3) + ')'; c.lineWidth = 0.7; for (const o of [-4.5, 4.5]) { const u = q.x1 === q.x0 ? o : 0, v = u ? 0 : o * 0.5; c.beginPath(); c.moveTo(q.x0 + u, q.y0 + v); c.lineTo(q.x0 + (q.x1 - q.x0) * e + u, q.y0 + (q.y1 - q.y0) * e + v); c.stroke(); } }
    // Rutschendes Pokémon: Platz der Karte
    if (b && !b.team && g.opts.idle) { const f = g.sim.slots.find(Boolean), G = g.gleit; if (f) { let [x, y] = FELD(...b.s); if (G && t < G.t1) { const q = Math.max(0, (t - G.t0) / (G.t1 - G.t0)), e = q < 0.16 ? q * q / 0.16 * 0.54 + q * 0.0 : 0.0138 + (q - 0.16) * (0.9862 / 0.84); x = G.x0 + (G.x1 - G.x0) * e; y = G.y0 + (G.y1 - G.y0) * e; if (!li && rnd() < 0.7) g.part(x - G.u * 9 + (rnd() - 0.5) * 12, y + (rnd() - 0.5) * 4, -G.u * 26 + (rnd() - 0.5) * 22, -G.v * 20 - rnd() * 18, 0.5, rnd() < 0.6 ? '#ffffff' : '#bfeaff', 1, 40); } else if (G && !G.da) { G.da = true; G.ende && G.ende(); }
        f.x = x; f.y = y + 4; f.klein = 0.66; f.vx = f.vy = 0;
        if (!(G && t < G.t1) && b.z < 12) for (let d = 0; d < 4; d++) { const [u, v] = [[0, -1], [1, 0], [0, 1], [-1, 0]][d], X = b.s[0] + u, Y = b.s[1] + v, frei = Y === -1 ? X === 4 : X >= 0 && Y >= 0 && X < 9 && Y < 8 && b.eis[Y * 9 + X] !== '1'; if (!frei) continue; const [px, py] = FELD(X, Y), w = sin(t * 3.4) * 1.1; c.save(); c.translate(x + (px - x) * 0.86 + u * w, y + (py - y) * (v < 0 ? 1.1 : 0.95) + v * w); c.rotate(Math.atan2(v * 0.8, u)); c.beginPath(); c.moveTo(-2.6, -4.2); c.lineTo(2.6, 0); c.lineTo(-2.6, 4.2); c.lineJoin = 'round'; c.lineWidth = 3.6; c.strokeStyle = 'rgba(6,24,60,0.75)'; c.stroke(); c.lineWidth = 1.8; c.strokeStyle = '#fff3b8'; c.stroke(); c.restore(); } } } // Pfeile: dahin geht es
    c.restore();
  };
  // Felsen stehen zwischen den Karten. Beim Erwachen zerspringen sie und versinken im Eis
  (K.TEILE = K.TEILE || {})[ID] = (g, t) => { const b = beg(g); if (!b) return []; const S = skala(g), T = g.sim.gigasT; if (b.team && (g.opts.idle || !T || t >= 0)) return [];
    return STEINE(g).map(([i, x, y]) => [y, c => { let weg = 0; if (b.team) { const t0 = T + 1.3 + h1(i, 4) * 0.8; weg = cl((t - t0) / 0.55); if (weg > 0 && !(g.bzW = g.bzW || {})[i]) { g.bzW[i] = 1; g.burst(x, y - 6, 16, ['#ffffff', '#cfeaff', '#8098b4', '#4c6484'], 55, 0.7, 120, 2); } if (weg >= 1) return; }
      const G = g.eisStoss && t - g.eisStoss.t < 0.25 && g.eisStoss.i === i ? sin((t - g.eisStoss.t) * 50) * 1.2 * (1 - (t - g.eisStoss.t) * 4) : 0, q = fels(S, i); c.save(); if (weg) { c.beginPath(); c.rect(x - 30, y - 50, 60, 55); c.clip(); c.globalAlpha = 1 - weg * weg; } schatten(c, q, x, y + 1); put(c, q, x + G + (b.team && !weg && t > T + 0.8 ? (rnd() - 0.5) * 1.2 : 0), y + 1 + weg * 18); c.restore(); }]); };
  // Vor allem: fallender Schnee, Atem der Statue
  (K.VORN = K.VORN || {})[ID] = (g, c, t) => { if (g.lite) return; const V = g.view, [, hell] = wachT(g, t); for (let i = 0; i < 46; i++) { const v = 9 + h1(i, 1) * 13, p = ((t * v / 300 + h1(i, 2)) % 1 + 1) % 1, x = V.x + 40 + h1(i, 3) * (V.w - 80) + sin(t * 0.7 + i) * 7, y = -6 + p * 310; c.globalAlpha = sin(p * Math.PI) * (0.35 + 0.5 * h1(i, 5)); c.fillStyle = '#f4fbff'; c.beginPath(); c.arc(x, y, 0.5 + h1(i, 6) * 0.8, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (hell > 0) for (let i = 0; i < 4; i++) { const p = ((t * 0.28 + i / 4) % 1 + 1) % 1; mist(c, SX + (i % 2 ? 1 : -1) * (10 + p * 34), SY - 24 - p * 14, 12 + p * 16, 7 + p * 8, '#e0f4ff', 0.16 * sin(p * Math.PI)); } };
  K.WARM[ID] = S => [() => hol(0), () => hol(1), ...[0, 1, 2, 3].map(i => () => fels(S, i)), () => fest('bzp0', S, platteM(false)), () => fest('bzp1', S, platteM(true))];
})(typeof self !== 'undefined' ? self : this);
