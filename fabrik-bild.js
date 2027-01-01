/* Pokéball-Fabrik: Bild und Bedienung zu fabrik.js. Alles auf einer Zeichenfläche über den ganzen Bildschirm, Anzeigen darüber als HTML (Stile fb… in index.html).
   Fabrik.auf(el, o) zeigt die Halle. o: stand { zeit, f, n }, ruepel (Bild der Karte „Team Flare-Rüpel“), melde(art, daten), fertig(spiel), auto() = KI spielt, still() = ohne Bild durchrechnen.
   Fabrik.los() startet das Band, Fabrik.zu() räumt alles weg. Die Halle wird einmal gemalt, danach bewegen sich nur Band, Bälle, Licht und Dampf.
   Fabrik.wurf(cv, o) zeigt den Wurf des Meisterballs im Kampf. */
(function (root) {
  'use strict';
  const F = root.Fabrik, K = root.ArenaHD.kit, { mix, lin, rad, oval, glow, mist, h1 } = K, { rausch } = K.BIOM;
  const { sin, cos, abs, PI, min, max, hypot: hyp, floor: fl, round, random: rnd } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => max(a, min(b, v)), zw = (a, b, q) => a + (b - a) * q, weich = q => { q = cl(q); return q * q * (3 - 2 * q); };
  const blatt = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });

  // ======== Bälle ======== Punkt für Punkt auf einer Kugel gerechnet: X rechts, Y oben, Z zum Betrachter
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ROT = hex('#e8302a'), BLAU = hex('#2468d8'), SCHWARZ = hex('#2c2c36'), GELB = hex('#ffc91e'), WEISS = hex('#f4f4f2'), BAND = hex('#1c1c22'), LILA = hex('#6a3bc4'), PINK = hex('#ff5fb4');
  const FALSCH = { poke: ['#35a848', '#f08ac8'], super: ['#f0a020', '#2ea85a'], hyper: ['#58b8e8', '#d85ab0'] }; // Farben, die es bei diesem Ball nicht gibt
  const KNOPF = [[0.5, 0.46], [-0.52, -0.42]], strecke = (x, y, a, b, c, d) => { const u = c - a, v = d - b, t = cl(((x - a) * u + (y - b) * v) / (u * u + v * v)); return hyp(x - a - u * t, y - b - v * t); };
  function farbe(art, macke, v, X, Y, Z) {
    const k = macke === 'knopf' ? KNOPF[v] : [0, 0], kz = Math.sqrt(1 - k[0] ** 2 - k[1] ** 2), w = Math.acos(cl(X * k[0] + Y * k[1] + Z * kz, -1, 1)); // Abstand zum Knopf als Winkel
    if (w < 0.17) return [w > 0.125 ? hex('#c4c6cc') : WEISS, 1.06]; if (w < 0.29) return [BAND, 1];
    if (abs(Y) < 0.075) return [BAND, 1]; if (abs(Y) < 0.1) return [Y > 0 ? [90, 90, 98] : [150, 150, 156], 1]; if (Y < 0) return [WEISS, 1];
    const f = macke === 'farbe' ? hex(FALSCH[art][v]) : null;
    if (art === 'super') return [abs(abs(X) - 0.6) < 0.15 && Y > 0.16 ? ROT : f || BLAU, 1];
    if (art === 'hyper') return [abs(abs(X) - 0.47) < 0.12 || (abs(X) < 0.47 && Y > 0.55 && Y < 0.74) ? GELB : f || SCHWARZ, 1];
    if (art === 'meister') { if ((abs(X) - 0.66) ** 2 + (Y - 0.56) ** 2 < 0.078) return [PINK, 1.05]; if (Z > 0 && min(strecke(X, Y, -0.17, 0.4, -0.13, 0.64), strecke(X, Y, -0.13, 0.64, 0, 0.47), strecke(X, Y, 0, 0.47, 0.13, 0.64), strecke(X, Y, 0.13, 0.64, 0.17, 0.4)) < 0.036) return [WEISS, 1.1]; return [LILA, 1]; }
    return [f || ROT, 1];
  }
  function ballBild(d, art, macke, v, a = -0.16, q = 0) { // a: nach vorn gekippt, q: um die eigene Achse gedreht
    const c = blatt(d, d), g = c.getContext('2d'), im = g.createImageData(c.width, c.height), D = im.data, ca = cos(a), sa = sin(a), cq = cos(q), sq = sin(q), R = 0.97, s = c.width;
    for (let y = 0, i = 0; y < s; y++) for (let x = 0; x < s; x++, i += 4) {
      const u = ((x + 0.5) / s * 2 - 1) / R, w = (1 - (y + 0.5) / s * 2) / R, rr = u * u + w * w; if (rr > 1) continue; const z = Math.sqrt(1 - rr), Y = w * ca - z * sa, Zk = w * sa + z * ca, X = u * cq - Zk * sq, Z = u * sq + Zk * cq;
      const [f, h] = farbe(art, macke, v, X, Y, Z), l = cl(u * -0.42 + w * 0.66 + z * 0.62), li = 0.34 + 0.78 * l, gl = max(0, u * -0.36 + w * 0.56 + z * 0.745) ** 42 * 0.95, rand = (1 - z) ** 3, tief = (1 - z) ** 2 * 0.28;
      for (let m = 0; m < 3; m++) D[i + m] = min(255, f[m] * h * (li - tief) * [1, 0.99, 1.02][m] + 255 * gl + rand * [120, 82, 60][m] * cl(w * -0.6 + u * 0.7 + 0.3) + rand * 46 * [0.7, 0.9, 1.2][m]);
      D[i + 3] = 255 * cl((1 - Math.sqrt(rr)) * s / 2 * R + 0.3);
    }
    g.putImageData(im, 0, 0);
    if (macke === 'riss') { // gezackter Sprung quer über den Deckel, innen dunkel, an der Kante hell, dazu ein Loch
      const Z = v ? [[0.3, 0.12], [0.4, 0.3], [0.33, 0.37], [0.47, 0.5], [0.4, 0.58], [0.5, 0.73], [0.45, 0.85]] : [[0.78, 0.17], [0.66, 0.29], [0.7, 0.39], [0.55, 0.45], [0.38, 0.62], [0.42, 0.7], [0.27, 0.86]];
      g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'miter'; g.lineCap = 'round'; const zug = (o, b, f) => { g.strokeStyle = f; g.lineWidth = b * s; g.beginPath(); for (const [x, y] of Z) g.lineTo((x + o) * s, (y + o) * s); g.stroke(); };
      zug(0.014, 0.062, 'rgba(255,255,255,.8)'); zug(0, 0.05, '#0c0a10'); const [mx, my] = Z[3]; g.fillStyle = '#0c0a10'; g.beginPath(); for (const [x, y] of [[-0.09, -0.02], [-0.02, -0.08], [0.06, -0.05], [0.09, 0.03], [0.01, 0.08], [-0.07, 0.06]]) g.lineTo((mx + x) * s, (my + y) * s); g.fill();
      for (const [i, x, y] of [[1, 0.1, 0.04], [2, -0.11, 0.02], [5, 0.1, -0.05]]) { g.strokeStyle = '#0c0a10'; g.lineWidth = s * 0.024; g.beginPath(); g.moveTo(Z[i][0] * s, Z[i][1] * s); g.lineTo((Z[i][0] + x) * s, (Z[i][1] + y) * s); g.stroke(); }
    }
    return c;
  }
  const alleBaelle = d => { const B = {}; for (const a of F.ARTEN) { B[a] = ballBild(d, a); for (const m of F.MACKEN) for (const v of [0, 1]) B[a + m + v] = ballBild(d, a, m, v); } return B; }, ballKey = b => b.art + (b.macke ? b.macke + b.v : '');
  const ROLL = 12, meister = d => Array.from({ length: ROLL }, (_, i) => ballBild(d, 'meister', null, 0, -0.16 - i / ROLL * TAU));

  // ======== Maße ======== 1 = Breite der halben Halle durch drei, z = Entfernung, h = Höhe über dem Band. Der Boden liegt bei BO
  let el = null, cv = null, c = null, o = null, spiel = null, raf = 0, W = 0, HH = 0, Q = 1, U = 1, HOR = 0, HC = 0, letzt = 0, T = 0, modus = 'tor', B = null, L = [], TXT = [], endT = 0, bebt = 0, rot = 0, gruen = 0, frech = 0, band = 0, ruhig = false, pausiert = false, hinweis = true, zeitV = '', licht = 0;
  const px = (x, z) => W / 2 + x * U / z, py = (z, h = 0) => HOR + HC / z - h * U / z, BO = -1.05, WD = 2.7, DE = 3.1, ZH = 4.5, ZM = 2.9, ZV = 0.93, BB = 0.47, BR = 0.3, zOrt = pos => ZV + (F.LANG - pos) * (ZM - ZV + 0.25) / F.LANG;
  function masse() { W = el.clientWidth; HH = el.clientHeight; Q = min(2, root.devicePixelRatio || 1); cv.width = round(W * Q); cv.height = round(HH * Q); const quer = W > HH; HOR = HH * (quer ? 0.2 : 0.235); HC = HH * (quer ? 0.5 : 0.475); U = min(W * 0.46, HH * (quer ? 0.34 : 0.27)); }
  const eck = (g, P, f) => { g.beginPath(); for (const [x, h, z] of P) g.lineTo(px(x, z), py(z, h)); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } };
  const kante = (g, a, b, f, w) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(px(a[0], a[2]), py(a[2], a[1])); g.lineTo(px(b[0], b[2]), py(b[2], b[1])); g.stroke(); };
  const wand = (g, x0, x1, h0, h1, z, f) => { g.fillStyle = f; g.fillRect(px(x0, z), py(z, h1), px(x1, z) - px(x0, z), py(z, h0) - py(z, h1)); };

  // ======== Halle ========
  function halle() {
    const A = blatt(W * Q, HH * Q), g = A.getContext('2d'); g.scale(Q, Q); g.lineCap = 'round'; g.lineJoin = 'round'; const zn = 0.42, s = U / ZH;
    g.fillStyle = '#1a2230'; g.fillRect(0, 0, W, HH);
    // Decke mit Trägern
    eck(g, [[-WD, DE, ZH], [WD, DE, ZH], [WD, DE, zn], [-WD, DE, zn]], lin(g, 0, py(ZH, DE), 0, 0, [0, '#3a4658'], [1, '#141a26']));
    for (let z = 4.1; z > 0.9; z -= 0.55) { eck(g, [[-WD, DE, z], [WD, DE, z], [WD, DE - 0.2, z], [-WD, DE - 0.2, z]], '#4c5a6e'); eck(g, [[-WD, DE - 0.2, z], [WD, DE - 0.2, z], [WD, DE - 0.2, z - 0.08], [-WD, DE - 0.2, z - 0.08]], '#242e3e'); }
    // Rückwand: Blechbahnen, darüber ein Fensterband mit Abendhimmel
    g.fillStyle = lin(g, 0, py(ZH, DE), 0, py(ZH, BO), [0, '#8d9bae'], [0.5, '#a9b4c2'], [1, '#55617a']); g.fillRect(px(-WD, ZH), py(ZH, DE), 2 * WD * s, (DE - BO) * s);
    for (let x = -WD; x < WD; x += 0.18) { g.fillStyle = 'rgba(30,40,60,.2)'; g.fillRect(px(x, ZH), py(ZH, DE), max(1, s * 0.03), (DE - BO) * s); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(px(x + 0.035, ZH), py(ZH, DE), max(0.8, s * 0.02), (DE - BO) * s); }
    for (const x of [-2.25, -1.15, -0.05, 1.05]) { wand(g, x - 0.05, x + 1.07, 1.83, 2.77, ZH, '#39455a'); wand(g, x, x + 1.02, 1.88, 2.72, ZH, lin(g, 0, py(ZH, 2.72), 0, py(ZH, 1.88), [0, '#4f7fb8'], [0.55, '#f0b88a'], [1, '#ffdc9c'])); for (let i = 1; i < 3; i++) wand(g, x + i * 0.34 - 0.015, x + i * 0.34 + 0.015, 1.88, 2.72, ZH, '#39455a'); wand(g, x, x + 1.02, 2.28, 2.32, ZH, '#39455a'); glow(g, px(x + 0.5, ZH), py(ZH, 2.1), s * 0.9, '#ffb870', 0.2); }
    // Seitenwände: unten rot, oben hell, mit Stützen
    for (const v of [-1, 1]) {
      const X = v * WD, hell = v < 0 ? 1 : 0.86, f = k => mix('#10141e', k, hell);
      eck(g, [[X, DE, ZH], [X, DE, zn], [X, BO, zn], [X, BO, ZH]], lin(g, px(X, ZH), 0, v < 0 ? 0 : W, 0, [0, f('#8895a8')], [0.6, f('#6d7a90')], [1, f('#3a4456')]));
      eck(g, [[X, 0.35, ZH], [X, 0.35, zn], [X, BO, zn], [X, BO, ZH]], lin(g, px(X, ZH), 0, v < 0 ? 0 : W, 0, [0, f('#a8402f')], [1, f('#5a1e1c')])); eck(g, [[X, 0.43, ZH], [X, 0.43, zn], [X, 0.35, zn], [X, 0.35, ZH]], f('#e8e4da'));
      for (let z = 4.2; z > 0.8; z -= 0.62) { eck(g, [[X, DE, z], [X - v * 0.16, DE, z], [X - v * 0.16, BO, z], [X, BO, z]], f('#6a7890')); eck(g, [[X - v * 0.16, DE, z], [X - v * 0.16, DE, z + 0.1], [X - v * 0.16, BO, z + 0.1], [X - v * 0.16, BO, z]], f('#aab6c6')); }
      // Rohre an der Wand entlang
      for (const [h, d, k] of [[1.3, 0.1, ['#5a1c14', '#c8482c', '#ffa070']], [1.02, 0.07, ['#22405a', '#4a86b0', '#b8e0f4']], [2.1, 0.13, ['#3c4450', '#8c98a8', '#eef4fa']]]) { const x = X - v * 0.24; for (const [a, b, m] of [[-1, 1, 0], [-0.7, 0.75, 1], [0.05, 0.5, 2]]) eck(g, [[x, h + b * d, ZH - 0.05], [x, h + b * d, zn], [x, h + a * d, zn], [x, h + a * d, ZH - 0.05]], f(k[m]));
        for (let z = 3.9; z > 0.8; z -= 1.1) { eck(g, [[x, h + d * 1.35, z], [x, h + d * 1.35, z - 0.07], [x, h - d * 1.35, z - 0.07], [x, h - d * 1.35, z]], f(k[0])); eck(g, [[x, h + d * 1.2, z], [x, h + d * 1.2, z - 0.045], [x, h + d * 0.1, z - 0.045], [x, h + d * 0.1, z]], f(k[2])); } }
    }
    // Boden: Platten mit Glanz, Warnstreifen neben dem Band
    eck(g, [[-WD, BO, ZH], [WD, BO, ZH], [WD * 1.02, BO, zn], [-WD * 1.02, BO, zn]], lin(g, 0, py(ZH, BO), 0, HH, [0, '#77839a'], [0.35, '#566177'], [1, '#272f40']));
    for (let z = ZH; z > 0.45; z *= 0.84) kante(g, [-WD, BO, z], [WD, BO, z], 'rgba(20,26,40,.4)', max(0.8, 1.5 / z)); for (let x = -WD; x <= WD + 0.01; x += 0.54) kante(g, [x, BO, ZH], [x, BO, zn], 'rgba(20,26,40,.32)', 1.1);
    for (let i = 0; i < 46; i++) { const z = 0.6 + h1(i, 3) * 3.6, x = (h1(i, 4) - 0.5) * 5; mist(g, px(x, z), py(z, BO), U / z * (0.1 + h1(i, 5) * 0.3), U / z * 0.05, i % 3 ? '#10141e' : '#c8d8f0', 0.16); }
    for (const v of [-1, 1]) for (let i = 0, z = ZM + 0.5; z > zn; i++) { const n = z * 0.955; eck(g, [[v * 0.98, BO, z], [v * 1.14, BO, z], [v * 1.14, BO, n], [v * 0.98, BO, n]], i % 2 ? '#e8b428' : '#23262e'); z = n; }
    // Regale mit Kisten, je Kiste ein paar Bälle
    for (const [x, z, i] of [[-2.15, 3.9, 0], [2.15, 3.9, 1], [-2.2, 2.9, 2], [2.2, 2.9, 3]]) { const e = U / z; mist(g, px(x, z), py(z, BO), e * 0.55, e * 0.1, '#080a10', 0.7); wand(g, x - 0.4, x - 0.35, BO, 0.95, z, '#39465c'); wand(g, x + 0.35, x + 0.4, BO, 0.95, z, '#39465c');
      for (const h of [-0.72, -0.08, 0.56]) { wand(g, x - 0.4, x + 0.4, h - 0.05, h, z, '#c8ced8'); wand(g, x - 0.4, x + 0.4, h - 0.07, h - 0.05, z, '#4a566c'); for (let j = 0; j < 3; j++) { const k = B.ball[F.ARTEN[fl(h1(i * 9 + j, h * 10 + 20) * 3)]], d = e * 0.23; g.drawImage(k, px(x - 0.25 + j * 0.25, z) - d / 2, py(z, h) - d * 1.1, d, d); } wand(g, x - 0.36, x + 0.36, h, h + 0.11, z, lin(g, 0, py(z, h + 0.11), 0, py(z, h), [0, i % 2 ? '#4f8fc8' : '#d8643c'], [1, i % 2 ? '#244a74' : '#7c2c1c'])); } }
    maschine(g); gestell(g);
    // Lampen von der Decke, Lichtkegel, Dunst nach hinten
    for (const [x, z] of [[-1.5, 3.3], [1.5, 3.3], [-1.35, 2.1], [1.35, 2.1]]) { const e = U / z, X = px(x, z), Y = py(z, 2.35); g.strokeStyle = '#1a2230'; g.lineWidth = max(1, e * 0.025); g.beginPath(); g.moveTo(X, py(z, DE)); g.lineTo(X, Y); g.stroke(); g.fillStyle = lin(g, X - e * 0.26, 0, X + e * 0.26, 0, [0, '#7c2018'], [0.4, '#e85a40'], [1, '#5c1410']); g.beginPath(); g.moveTo(X - e * 0.07, Y); g.lineTo(X + e * 0.07, Y); g.lineTo(X + e * 0.25, Y + e * 0.17); g.lineTo(X - e * 0.25, Y + e * 0.17); g.fill(); oval(g, X, Y + e * 0.17, e * 0.23, e * 0.045, '#fff6d8'); glow(g, X, Y + e * 0.2, e * 0.62, '#ffe2a0', 0.75);
      g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, 0, Y + e * 0.17, 0, py(z, BO), [0, 'rgba(255,226,160,.2)'], [1, 'rgba(255,226,160,0)']); g.beginPath(); g.moveTo(X - e * 0.22, Y + e * 0.17); g.lineTo(X + e * 0.22, Y + e * 0.17); g.lineTo(X + e * 0.75, py(z, BO)); g.lineTo(X - e * 0.75, py(z, BO)); g.fill(); g.globalCompositeOperation = 'source-over'; mist(g, X, py(z, BO), e * 0.8, e * 0.16, '#ffe2a0', 0.24); }
    korn(g, A.width, A.height);
    g.fillStyle = rad(g, W / 2, HH * 0.5, min(W, HH) * 0.4, W / 2, HH * 0.5, hyp(W, HH) * 0.62, [0, 'rgba(8,10,20,0)'], [1, 'rgba(8,10,20,.62)']); g.fillRect(0, 0, W, HH);
    return A;
  }
  function korn(g, w, h) { const n = blatt(256, 256), k = n.getContext('2d'), im = k.createImageData(256, 256); for (let i = 0, y = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { const v = rausch(x / 8, y / 8) * 0.6 + rausch(x / 2 + 50, y / 2) * 0.4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v * 255; im.data[i + 3] = 255; } k.putImageData(im, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.3; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, w, h); g.restore(); }
  function maschine(g) { // die große Presse: aus ihrem Maul kommen die Bälle
    const z = ZM, e = U / z, X = x => px(x, z), Y = h => py(z, h), rr = (x0, x1, h0, h1, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(X(x0), Y(h1), (x1 - x0) * e, (h1 - h0) * e, r * e); g.fill(); };
    mist(g, X(0), Y(BO), e * 1.7, e * 0.22, '#05070c', 0.85);
    for (const [x, h, d, k] of [[-0.95, 2.1, 0.13, ['#7c2c1c', '#d8643c', '#ffb088']], [0.95, 2.1, 0.13, ['#22405a', '#4a86b0', '#b8e0f4']], [-0.55, 2.3, 0.09, ['#4a5262', '#98a4b4', '#f4f8fc']], [0.55, 2.3, 0.09, ['#4a5262', '#98a4b4', '#f4f8fc']]]) { rr(x - d, x + d, h - 0.9, DE, 0.02, lin(g, X(x - d), 0, X(x + d), 0, [0, k[0]], [0.35, k[2]], [0.6, k[1]], [1, k[0]])); rr(x - d * 1.3, x + d * 1.3, h - 0.05, h + 0.05, 0.02, lin(g, X(x - d), 0, X(x + d), 0, [0, k[0]], [0.35, k[2]], [1, k[0]])); }
    rr(-1.32, 1.32, BO, 1.62, 0.12, lin(g, X(-1.32), 0, X(1.32), 0, [0, '#98a2b2'], [0.16, '#f6f8fa'], [0.6, '#d6dce4'], [1, '#737e92'])); // Gehäuse wie ein Pokéball: oben rot, unten weiß
    rr(-1.32, 1.32, 0.66, 1.62, 0.12, lin(g, X(-1.32), Y(1.62), X(1.32), Y(0.66), [0, '#a81c18'], [0.22, '#ff6a54'], [0.5, '#dc2e26'], [1, '#821210'])); rr(-1.32, 1.32, 0.6, 0.74, 0.01, '#1c1c24'); rr(-1.32, 1.32, 0.71, 0.74, 0.01, '#4a4a58');
    for (const [x, h] of [[-1.2, 1.5], [1.2, 1.5], [-1.2, 0.84], [1.2, 0.84], [-1.2, 0.48], [1.2, 0.48], [-1.2, -0.9], [1.2, -0.9]]) { oval(g, X(x), Y(h) + 1, e * 0.035, e * 0.035, '#0006'); oval(g, X(x), Y(h), e * 0.032, e * 0.032, '#e6eaf0'); }
    // Maul mit Gummilappen
    rr(-0.66, 0.66, -0.08, 0.56, 0.16, '#2a2e3a'); rr(-0.6, 0.6, -0.08, 0.5, 0.13, lin(g, 0, Y(0.5), 0, Y(0), [0, '#05060a'], [1, '#2a1208'])); glow(g, X(0), Y(0.05), e * 0.5, '#ff7a30', 0.5);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#3a3e4a' : '#2c303a'; const x = -0.58 + i * 0.166; g.fillRect(X(x), Y(0.5), e * 0.155, e * (0.15 + 0.03 * (i % 3))); }
    for (let i = 0; i < 12; i++) { const x = -0.66 + i * 0.11; g.fillStyle = i % 2 ? '#e8b428' : '#1c1e26'; g.beginPath(); g.moveTo(X(x), Y(0.6)); g.lineTo(X(x + 0.11), Y(0.6)); g.lineTo(X(x + 0.08), Y(0.53)); g.lineTo(X(x - 0.03), Y(0.53)); g.fill(); }
    // Messuhren links, aufgerissener Schaltkasten rechts
    for (const [x, h] of [[-1.0, 0.33], [-1.0, -0.06]]) { oval(g, X(x), Y(h), e * 0.16, e * 0.16, '#3a4456'); oval(g, X(x), Y(h), e * 0.13, e * 0.13, '#fffdf2'); g.strokeStyle = '#d8342a'; g.lineWidth = e * 0.03; g.beginPath(); g.arc(X(x), Y(h), e * 0.09, -0.9, 0.5); g.stroke(); }
    rr(0.8, 1.2, -0.3, 0.5, 0.03, '#39455a'); rr(0.83, 1.17, -0.27, 0.47, 0.02, '#10131c'); for (let i = 0; i < 5; i++) { g.strokeStyle = ['#e84a3a', '#f0c030', '#3aa0e8', '#48c070', '#e84a3a'][i]; g.lineWidth = e * 0.022; g.beginPath(); g.moveTo(X(0.88 + i * 0.06), Y(0.44)); g.bezierCurveTo(X(0.8 + i * 0.09), Y(0.2), X(1.05 - i * 0.05), Y(0.1), X(0.9 + i * 0.07), Y(-0.12 - (i % 3) * 0.14)); g.stroke(); }
    g.save(); g.translate(X(1.2), Y(0.5)); g.rotate(0.24); g.fillStyle = lin(g, 0, 0, e * 0.3, 0, [0, '#c8d0dc'], [1, '#6e7a8e']); g.fillRect(0, 0, e * 0.26, e * 0.8); g.restore();
  }
  function gestell(g) { // Seitenteile des Bands; der Gummi selbst läuft und wird jedes Mal neu gemalt
    const ze = ZV - 0.02; eck(g, [[-BB, 0, ZM], [BB, 0, ZM], [BB, 0, ze], [-BB, 0, ze]], '#16181f');
    for (const v of [-1, 1]) for (let z = 2.6; z > ze; z -= 0.42) { const e = U / z, x = px(v * (BB + 0.06), z); mist(g, x, py(z, BO), e * 0.16, e * 0.05, '#05070c', 0.7); g.fillStyle = lin(g, x - e * 0.05, 0, x + e * 0.05, 0, [0, '#6c788c'], [1, '#242c3a']); g.fillRect(x - e * 0.05, py(z, -0.2), e * 0.1, e * (-BO - 0.2)); }
    for (const v of [-1, 1]) { const x = v * (BB + 0.1); eck(g, [[x, 0.02, ZM], [x, 0.02, ze], [x, -0.26, ze], [x, -0.26, ZM]], lin(g, 0, py(ZM), 0, py(ze, -0.26), [0, '#7c8898'], [1, '#3a4458'])); eck(g, [[v * BB, 0.05, ZM], [x, 0.05, ZM], [x, 0.05, ze], [v * BB, 0.05, ze]], lin(g, px(v * BB, ze), 0, px(x, ze), 0, [0, v < 0 ? '#f2f6fa' : '#9aa6b6'], [1, v < 0 ? '#9aa6b6' : '#e4eaf0'])); }
  }
  function kiste(rechts, w, h) { // vorn unten: links der Schrott mit Glut, rechts die Versandkiste
    const k = Q, q = blatt(w * k, h * k), g = q.getContext('2d'); g.scale(k, k); const C = rechts ? ['#0e4a34', '#1f8a58', '#4cc884', '#b4f4cc'] : ['#4a150c', '#9a341c', '#dc6236', '#ffc49a'], t = h * 0.3;
    g.fillStyle = rechts ? '#06281c' : '#240804'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.9, 0); g.lineTo(w, t); g.lineTo(0, t); g.fill(); if (!rechts) { g.fillStyle = lin(g, 0, 0, 0, t, [0, 'rgba(255,90,20,.25)'], [1, 'rgba(255,170,50,.9)']); g.fill(); }
    g.strokeStyle = C[2]; g.lineWidth = 4; g.beginPath(); g.moveTo(0, t); g.lineTo(w * 0.1, 2); g.lineTo(w * 0.9, 2); g.lineTo(w, t); g.stroke();
    return { hinten: q, vorn: (() => { const q = blatt(w * k, h * k), g = q.getContext('2d'); g.scale(k, k); g.fillStyle = lin(g, 0, t, 0, h, [0, C[2]], [0.14, C[1]], [1, C[0]]); g.fillRect(0, t, w, h - t); for (let i = 0; i < 5; i++) { const x = w * (0.02 + i * 0.235); g.fillStyle = lin(g, x, 0, x + w * 0.045, 0, [0, C[3]], [0.4, C[1]], [1, C[0]]); g.globalAlpha = 0.7; g.fillRect(x, t + 6, w * 0.04, h); g.globalAlpha = 1; } g.fillStyle = lin(g, 0, t - 3, 0, t + 9, [0, C[3]], [1, C[1]]); g.beginPath(); g.roundRect(-2, t - 3, w + 4, 11, 4); g.fill();
      const m = h * 0.64, r = min(w, h) * 0.2; oval(g, w / 2, m, r * 1.22, r * 1.22, '#120f0cdd'); g.strokeStyle = C[3]; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, m, r * 1.22, 0, TAU); g.stroke(); g.lineWidth = r * 0.34; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = rechts ? '#7cf0a8' : '#ff8a5a'; g.beginPath(); if (rechts) { g.moveTo(w / 2 - r * 0.6, m + r * 0.05); g.lineTo(w / 2 - r * 0.15, m + r * 0.5); g.lineTo(w / 2 + r * 0.62, m - r * 0.48); } else for (const s of [-1, 1]) { g.moveTo(w / 2 - r * 0.5 * s, m - r * 0.5); g.lineTo(w / 2 + r * 0.5 * s, m + r * 0.5); } g.stroke(); return q; })(), w, h };
  }
  const korb = rechts => { const w = B.kl.w, h = B.kl.h; return { x: rechts ? W - w + 4 : -4, y: HH - h, w, h, ziel: [rechts ? W - w / 2 : w / 2, HH - h * 0.8] }; };

  // ======== Teilchen und Worte ========
  const add = p => { if (L.length < 260) L.push({ t: 0, vx: 0, vy: 0, g: 0, d: 1, e: 1, z: 4, r: rnd() * 6, w: (rnd() - 0.5) * 9, ...p }); };
  const funken = (x, y, n, v, C = ['#fff6c8', '#ffc23a', '#ff7a2a']) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = v * (0.3 + rnd()); add({ k: 'funke', x, y, vx: cos(a) * s, vy: sin(a) * s - v * 0.4, g: v * 3, e: 0.35 + rnd() * 0.45, z: 1.4 + rnd() * 1.6, c: C[i % C.length] }); } };
  const sterne = (x, y, n, v, C = ['#eafff2', '#7cf0a8', '#ffffff']) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.4, s = v * (0.5 + rnd() * 0.6); add({ k: 'stern', x, y, vx: cos(a) * s, vy: sin(a) * s, g: v, e: 0.4 + rnd() * 0.4, z: 4 + rnd() * 5, c: C[i % C.length] }); } };
  const dampf = (x, y, z, c = '#e8eef6', n = 1) => { for (let i = 0; i < n; i++) add({ k: 'rauch', x: x + (rnd() - 0.5) * z, y, vx: (rnd() - 0.5) * z * 0.8, vy: -z * (0.7 + rnd()), d: 0.8, z: z * (0.5 + rnd() * 0.6), e: 1 + rnd() * 1.1, c }); };
  const wort = (s, x, y, col, gr = 1, e = 0.9) => TXT.push({ s, x, y, c: col, g: gr, e, t: 0 }), zitter = p => { try { if (!o.auto()) navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
  function teilchen(g, L, dt) {
    for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.e) { L[i] = L[L.length - 1]; L.pop(); continue; } p.vy += p.g * dt; const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; const q = p.t / p.e, a = min(1, (1 - q) * 2);
      if (p.k === 'rauch') { mist(g, p.x, p.y, p.z * (1 + q * 1.8), p.z * (1 + q * 1.5), p.c, a * 0.34 * min(1, q * 6)); continue; } if (p.k === 'licht') { glow(g, p.x, p.y, p.z * (1 - q * 0.5), p.c, a); continue; }
      g.globalAlpha = a; if (p.k === 'funke') { g.strokeStyle = p.c; g.lineWidth = p.z; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); } else { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? p.z * 0.34 : p.z; g.lineTo(cos(j * PI / 4) * r, sin(j * PI / 4) * r); } g.fill(); g.restore(); } g.globalAlpha = 1; }
  }
  function worte(dt) { TXT = TXT.filter(w => (w.t += dt) < w.e); for (const w of TXT) { const q = w.t / w.e, s = 25 * w.g * min(1.15, max(0.8, HH / 760)), k = q < 0.14 ? 0.5 + q / 0.14 * 0.62 : 1.12 - min(0.12, (q - 0.14) * 1.4); c.save(); c.globalAlpha = min(1, (1 - q) * 4); c.font = 'italic 700 ' + s + 'px Kanit,"Archivo HUD",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const br = c.measureText(w.s).width / 2 + 10; c.translate(cl(w.x, br, W - br), w.y - q * 22); c.scale(k, k); c.rotate(-0.04); c.lineJoin = 'round'; c.strokeStyle = '#12101a'; c.lineWidth = s * 0.26; c.strokeText(w.s, 0, 0); c.fillStyle = w.c; c.fillText(w.s, 0, 0); c.restore(); } }

  // ======== Bedienung ======== wischen, auf die Kisten tippen oder Pfeiltasten
  function griff() {
    let id = null, sx = 0, sy = 0, b = null;
    cv.addEventListener('pointerdown', e => { if (modus !== 'spiel' || o.auto() || id != null) return; const r = cv.getBoundingClientRect(); id = e.pointerId; sx = e.clientX - r.left; sy = e.clientY - r.top; b = null; let bd = 1e9; for (const q of spiel.L) if (q.st === 'band' && q.pos >= F.AB) { const z = zOrt(q.pos), d = hyp(sx - px(0, z), sy - py(z, BR)) / (U / z); if (d < 0.62 && d < bd) { bd = d; b = q; } } try { cv.setPointerCapture(id); } catch (x) { } e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const r = cv.getBoundingClientRect(), dx = e.clientX - r.left - sx, dy = e.clientY - r.top - sy; if (abs(dx) > 26 && abs(dx) > abs(dy) * 0.8) { id = null; schieb(dx > 0, b && b.st === 'band' ? b : undefined); } }); // der angefasste Ball, sonst der vorderste
    for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { if (e.pointerId === id) id = null; });
  }
  const taste = e => { if (!el || modus !== 'spiel' || o.auto() || e.repeat) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { schieb(e.key === 'ArrowRight'); e.preventDefault(); } };
  function schieb(rechts, b = spiel.vorn()) { if (modus !== 'spiel' || !b) return; const z = zOrt(b.pos); Object.assign(b, { x0: px(0, z), y0: py(z, BR), d0: U / z * BR * 2 }); if (spiel.sortiere(rechts, b) != null) hinweis = false; }

  // ======== Anzeigen und Ereignisse ========
  function anzeige() { if (!el || !spiel) return; el.querySelectorAll('.fbF i').forEach((e, i) => e.classList.toggle('an', i < spiel.f)); const F1 = el.querySelector('.fbF'); F1.setAttribute('aria-label', spiel.f + ' von ' + F.FEHLER + ' Fehlern'); }
  function melde(k, d) {
    if (k === 'neu') { if (B && B.ball) dampf(px(0, ZM), py(ZM, 0.45), U / ZM * 0.3, '#ffd8b8', 2); return; }
    const b = d.b;
    if (k === 'richtig') { const q = korb(!b.macke); gruen = b.macke ? -1 : 1; zitter(12); b.wort = true; }
    else if (k === 'fehler') { rot = 1; bebt = 0.3; frech = 1.5; zitter([40, 30, 60]); const y = py(zOrt(min(F.LANG, b.pos)), 1); wort(d.art === 'verpasst' ? 'Verpasst!' : d.art === 'war kaputt' ? 'Der war kaputt!' : 'Der war gut!', W / 2, max(HH * 0.3, y), '#ff8a6a', 1.05, 1.1); if (d.art === 'verpasst') Object.assign(b, { x0: px(0, ZV), y0: py(ZV, BR), d0: U / ZV * BR * 2 }); }
    else if (k === 'ende') { modus = 'aus'; endT = 0; el.classList.add('aus'); const ok = d.warum === 'zeit'; if (ok) { wort('Geschafft!', W / 2, HH * 0.34, '#ffe14a', 1.5, 1.1); zitter([40, 50, 90]); } else { wort('Das Band steht still!', W / 2, HH * 0.36, '#ff8a6a', 1.15, 2.1); bebt = 0.9; funken(px(1, ZM), py(ZM, 0.2), 40, 220); funken(px(0, ZM), py(ZM, 0.9), 30, 260); dampf(px(0, ZM), py(ZM, 0.9), U / ZM * 0.9, '#4a4650', 22); zitter([90, 50, 140]); } }
    o.melde(k, d); anzeige();
  }

  // ======== Finale ======== (Jan, 01.01.2027) Geschafft: Die Maschine dreht für einen Moment durch, Bälle schießen nur so heraus, dann steht alles still und hinten fährt der Meisterball heraus. Man sieht nur zu
  const FI = { stopp: 2.9, raus: 3.3, fahrt: 1.9, ende: 6.5 }, finale = () => modus === 'aus' && spiel.warum === 'zeit', rasen = t => weich((t - 0.3) / 0.9) * (1 - weich((t - 2.45) / (FI.stopp - 2.45))), fahrt = t => cl((t - FI.raus) / FI.fahrt); // rasen: 0 bis 1, wie sehr sie durchdreht
  function finaleWeiter(dt) {
    const a = endT - dt, k = rasen(endT), v = endT < 2.45 ? max(0.9, k * 11) : k * 11, um = t => a < t && endT >= t, sp = spiel; licht += dt * k * 5; band += v * dt + (weich(fahrt(endT)) - weich(fahrt(a))) * (ZM - 1.12) * F.LANG / (ZM - ZV + 0.25);
    for (const b of sp.L) if (b.st !== 'band') b.t += dt; else if ((b.pos += v * dt) >= F.LANG - 0.4) { const z = zOrt(min(F.LANG, b.pos)); Object.assign(b, { st: b.macke ? 'links' : 'rechts', t: 0, ok: true, still: true, x0: px(0, z), y0: py(z, BR), d0: U / z * BR * 2 }); } sp.L = sp.L.filter(b => b.st === 'band' || b.t < 0.9);
    sp.neu -= v * dt; if (sp.neu <= 0 && endT < 2.3) { sp.ball(); sp.neu += 1.25; }
    if (k > 0.1 && !ruhig) { bebt = max(bebt, k * 0.3); if (rnd() < dt * 26 * k) dampf(px((rnd() - 0.5) * 2.2, ZM), py(ZM, 1.5 + rnd() * 0.7), U / ZM * 0.4); if (rnd() < dt * 14 * k) funken(px((rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.5), ZM), py(ZM, rnd() * 1.2), 8, 190, ['#ffffff', '#ffe07a', '#ff9a3a']); }
    if (um(1)) { wort('Vollgas!', W / 2, HH * 0.34, '#ff9a4a', 1.5, 1.3); zitter([30, 20, 30, 20, 30, 20, 30, 20, 30]); } if (um(FI.stopp - 0.1)) { dampf(px(0, ZM), py(ZM, 1.2), U / ZM * 1.1, '#d8dce8', 7); if (!ruhig) bebt = 0.5; zitter(120); }
    if (um(FI.raus + FI.fahrt)) { const z = 1.12, d = U / z * BR * 2.6; sterne(px(0, z), py(z) - d / 2, 34, 260, ['#ffffff', '#ffb0e8', '#c88aff', '#ffe14a']); wort('Der Meisterball!', W / 2, HH * 0.34, '#e8b8ff', 1.3, 1.6); zitter([50, 40, 120]); }
  }
  // Die ganze Maschine rüttelt: derselbe Ausschnitt der Halle, verschoben und gestaucht
  function ruettel(k) {
    const x = px(-1.32, ZM), y = py(ZM, 1.8), w = px(1.32, ZM) - x, h = py(ZM, -0.02) - y, f = B.bg.width / W, sx = 1.03 + 0.03 * sin(T * 47) * k, sy = 1.03 - 0.03 * sin(T * 47) * k, dx = sin(T * 71) * 3 * k;
    c.drawImage(B.bg, x * f, y * f, w * f, h * f, x + w / 2 - w * sx / 2 + dx, y + h - h * sy, w * sx, h * sy);
  }

  // ======== Ein Bild ========
  function laufband() {
    const ze = ZV - 0.02, n = 17, sp = (ZM - ZV + 0.25) / F.LANG / 4, off = band * 4 % 1; c.fillStyle = lin(c, px(-BB, ZV), 0, px(BB, ZV), 0, [0, '#1a1c25'], [0.5, '#3c414e'], [1, '#1c1e27']); eck(c, [[-BB, 0, ZM], [BB, 0, ZM], [BB, 0, ze], [-BB, 0, ze]]); c.fill();
    for (let i = 0; i < n; i++) { const z = ze + (i + 1 - off) * sp; if (z > ZM || z < ze + 0.03) continue; eck(c, [[-BB, 0, z], [BB, 0, z], [BB, 0, max(ze, z - 0.035)], [-BB, 0, max(ze, z - 0.035)]], '#12141b'); eck(c, [[-BB, 0, max(ze, z - 0.035)], [BB, 0, max(ze, z - 0.035)], [BB, 0, max(ze, z - 0.05)], [-BB, 0, max(ze, z - 0.05)]], '#5c6474'); }
    c.globalAlpha = 0.5; eck(c, [[-BB, 0, ZM], [BB, 0, ZM], [BB, 0, ZM - 0.6], [-BB, 0, ZM - 0.6]], lin(c, 0, py(ZM), 0, py(ZM - 0.6), [0, '#05060a'], [1, 'rgba(5,6,10,0)'])); c.globalAlpha = 1;
    const e = U / ze, y = py(ze), x = px(-BB, ze), w = 2 * BB * e, r = e * 0.15; c.fillStyle = lin(c, 0, y, 0, y + r * 2, [0, '#dfe6ee'], [0.3, '#8a95a6'], [1, '#1c222e']); c.beginPath(); c.roundRect(x - e * 0.1, y - 1, w + e * 0.2, r * 2, r * 0.6); c.fill(); // Walze vorn
    c.fillStyle = '#12141b'; for (let i = 0; i < 9; i++) { const q = (i / 9 + band * 1.4) % 1, h = r * (1 - cos(q * PI)); c.globalAlpha = 0.55; c.fillRect(x, y + h, w, max(1, sin(q * PI) * r * 0.16)); } c.globalAlpha = 1;
    c.fillStyle = lin(c, 0, y + r * 2, 0, HH, [0, '#0c0f18'], [0.3, '#39455a'], [1, '#1a2130']); c.beginPath(); c.moveTo(x - e * 0.1, y + r * 2); c.lineTo(x + w + e * 0.1, y + r * 2); c.lineTo(x + w + e * 0.16, HH); c.lineTo(x - e * 0.16, HH); c.fill(); for (let i = 0; i < 9; i++) { const q = x + (i + 0.1) / 9 * w; c.fillStyle = i % 2 ? '#e8b428' : '#1c1e26'; c.beginPath(); c.moveTo(q, y + r * 2); c.lineTo(q + w / 9, y + r * 2); c.lineTo(q + w / 9 - e * 0.05, y + r * 2 + e * 0.07); c.lineTo(q - e * 0.05, y + r * 2 + e * 0.07); c.fill(); }
    const fy = y + r * 2 + e * 0.07, fh = HH - fy; if (fh > 20) { const m = min(fh * 0.3, w * 0.16), X = W / 2, Y = fy + fh * 0.5; c.lineWidth = max(2, m * 0.16); c.strokeStyle = '#141a26'; for (const d of [1.2, 0]) { c.beginPath(); c.arc(X, Y + d, m, 0, TAU); c.moveTo(X - m, Y + d); c.lineTo(X - m * 0.34, Y + d); c.moveTo(X + m * 0.34, Y + d); c.lineTo(X + m, Y + d); c.stroke(); c.beginPath(); c.arc(X, Y + d, m * 0.34, 0, TAU); c.stroke(); c.strokeStyle = '#7c8aa2'; } for (const v of [-1, 1]) for (const h of [0.22, 0.8]) { oval(c, X + v * w * 0.45, fy + fh * h, 3, 3, '#0c1018'); oval(c, X + v * w * 0.45, fy + fh * h - 1, 2.2, 2.2, '#9aa8be'); } }
  }
  const malBall = (k, x, y, d, r = 0) => { c.save(); c.translate(x, y); if (r) c.rotate(r); c.drawImage(k, -d / 2, -d / 2, d, d); c.restore(); };
  function bild(dt) {
    bebt = max(0, bebt - dt); const bb = ruhig ? 0 : bebt * 16; c.setTransform(Q, 0, 0, Q, (rnd() - 0.5) * bb * Q, (rnd() - 0.5) * bb * Q); c.globalAlpha = 1; c.imageSmoothingQuality = 'medium'; c.drawImage(B.bg, 0, 0, W, HH); const fin = finale(), kr = fin ? rasen(endT) : 0; if (kr > 0.02 && !ruhig) ruettel(kr);
    const e = U / ZM, steht = modus === 'aus' && spiel.warum === 'fehler' || modus === 'tor';
    // Der Rüpel schaut hinter der Maschine hervor und freut sich über jeden Fehler
    frech = max(0, frech - dt); const fq = modus === 'tor' ? 0 : spiel.warum === 'fehler' ? 1 : weich(min(frech, 1.5 - frech) / 0.22); if (fq && B.ru?.complete && B.ru.naturalWidth) { const w = e * 1.02, h = w * 88 / 63; c.save(); c.beginPath(); c.rect(0, 0, W, py(ZM, 1.6)); c.clip(); c.translate(px(0, ZM), py(ZM, 1.6) + h * (1 - fq * 0.8)); c.rotate(ruhig ? 0 : sin(T * 17) * 0.05); c.drawImage(B.ru, -w / 2, -h, w, h); c.restore(); }
    // Lampe im Wappen der Maschine, Warnlicht, Zeiger, Funken am Schaltkasten
    const al = steht ? 0.5 + 0.5 * sin(T * 7) : 0.5 + 0.5 * sin(T * (kr ? 30 : 2 + spiel.f * 1.4)), lx = px(0, ZM), ly = py(ZM, 0.67); oval(c, lx, ly, e * 0.25, e * 0.25, '#1c1c24'); oval(c, lx, ly, e * 0.185, e * 0.185, '#c4cad4'); const LA = fin ? kr > 0.1 ? '#ff7a2a' : endT > 2 ? '#c88aff' : '#ffe14a' : spiel.f > 2 || steht && modus !== 'tor' ? '#ff4a2a' : '#8affc0'; oval(c, lx, ly, e * 0.145, e * 0.145, mix('#ffffff', LA, 0.35 + 0.5 * al)); glow(c, lx, ly, e * (0.5 + 0.2 * al), LA, 0.6);
    for (const [x, h, i] of [[-1.0, 0.33, 0], [-1.0, -0.06, 1]]) { const a = -2.3 + 2.8 * cl((modus === 'tor' ? 0.2 : 0.3 + spiel.tempo * 0.34 + spiel.f * 0.05) + kr * 0.6 + sin(T * (kr ? 60 : 13) + i * 2) * (0.03 + kr * 0.05)), X = px(x, ZM), Y = py(ZM, h); c.strokeStyle = '#1c1c24'; c.lineWidth = e * 0.026; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + cos(a) * e * 0.1, Y + sin(a) * e * 0.1); c.stroke(); }
    for (const v of [-1, 1]) { const X = px(v * 1.12, ZM), Y = py(ZM, 1.68), q = (T + licht) * 5 * v; oval(c, X, Y, e * 0.09, e * 0.1, '#7a160c'); oval(c, X, Y - e * 0.01, e * 0.07, e * 0.085, mix('#c8301c', '#ffd0a0', 0.5 + 0.5 * cos(q))); if (!ruhig) { const a = 0.07 + 0.05 * spiel.f; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.translate(X, Y); c.scale(cos(q), 1); c.fillStyle = lin(c, 0, 0, W * 0.9, 0, [0, '#ff5a2a'], [1, 'rgba(255,90,42,0)']); c.beginPath(); c.moveTo(0, 0); c.lineTo(W * 0.9, -HH * 0.13); c.lineTo(W * 0.9, HH * 0.17); c.fill(); c.restore(); } glow(c, X, Y, e * 0.42, '#ff5a2a', 0.35 + 0.35 * cos(q)); }
    if (rnd() < dt * (1.6 + spiel.f)) { funken(px(0.9 + rnd() * 0.2, ZM), py(ZM, rnd() * 0.5 - 0.1), 9, 95, ['#ffffff', '#9fe4ff', '#ffe07a']); glow(c, px(1, ZM), py(ZM, 0.15), e * 0.5, '#9fe4ff', 0.9); } if (rnd() < dt * 3) dampf(px(rnd() < 0.5 ? -0.95 : 0.95, ZM), py(ZM, 2.1), e * 0.32); if (rnd() < dt * 1.5) dampf(rnd() < 0.5 ? W * 0.05 : W * 0.95, HH * 0.62, U * 0.16);
    laufband();
    if (kr > 0.1 && !ruhig) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < 14; i++) { const q = (band * 0.35 + i * 0.37) % 1, z = zw(ZM, ZV, q), z2 = zw(ZM, ZV, min(1, q + 0.16)), x = -BB + 2 * BB * ((i * 0.618) % 1); c.globalAlpha = kr * 0.5 * sin(q * PI); c.strokeStyle = i % 3 ? '#ffd8a0' : '#ffffff'; c.lineWidth = U / z * 0.012; c.beginPath(); c.moveTo(px(x, z), py(z)); c.lineTo(px(x, z2), py(z2)); c.stroke(); } c.restore(); } // Fahrtstreifen
    // Bälle auf dem Band, hinten zuerst
    const vorn = modus === 'spiel' ? spiel.vorn() : null;
    for (const b of spiel.L) if (b.st === 'band') { const z = zOrt(b.pos), s = U / z, d = s * BR * 2, x = px(0, z), y = py(z, BR), auf = weich((b.pos + 0.1) * 3); if (z > ZM + 0.05) continue;
      if (b === vorn) { const p = ruhig ? 0.5 : 0.5 + 0.5 * sin(T * 8); c.strokeStyle = 'rgba(255,226,120,' + (0.55 + 0.35 * p) + ')'; c.lineWidth = max(2, s * 0.024); c.beginPath(); c.ellipse(x, py(z), d * (0.62 + 0.04 * p), d * 0.2, 0, 0, TAU); c.stroke(); }
      mist(c, x, py(z) + 1, d * 0.62, d * 0.19, '#000000', 0.8); c.globalAlpha = auf; malBall(B.ball[ballKey(b)], x, y - abs(sin(b.pos * 9)) * s * 0.012, d, ruhig || steht ? 0 : sin(b.pos * 5 + b.i) * 0.07); c.globalAlpha = 1; }
    // Glut im Schrott, Inhalt der Kisten, fliegende Bälle, dann die Vorderseiten
    for (const r of [0, 1]) { const q = korb(r); c.drawImage((r ? B.kr : B.kl).hinten, q.x, q.y, q.w, q.h); if (!r) { glow(c, q.x + q.w / 2, q.y + q.h * 0.25, q.w * 0.6, '#ff6a20', 0.45 + 0.12 * sin(T * 9)); if (rnd() < dt * 7) add({ k: 'funke', x: q.x + rnd() * q.w, y: q.y + q.h * 0.25, vx: (rnd() - 0.5) * 30, vy: -60 - rnd() * 70, g: 20, d: 0.4, e: 0.9, z: 1.6, c: '#ffb04a' }); } else { const L2 = B.inhalt.slice(-7); L2.forEach((k, i) => { const d = q.w * 0.3; malBall(B.ball[k], q.x + q.w * (0.2 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0)), q.y + q.h * (0.27 - (i > 3 ? 0.1 : 0)), d, i * 1.3); }); } }
    for (const b of spiel.L) if (b.st === 'rechts' || b.st === 'links') { const r = b.st === 'rechts', q = korb(r), p = cl(b.t / 0.42), x = zw(b.x0, q.ziel[0], p), y = zw(b.y0, q.ziel[1], p) - sin(p * PI) * HH * 0.11, d = zw(b.d0, q.w * 0.42, p); if (p < 1) { malBall(B.ball[ballKey(b)], x, y, d, (r ? 1 : -1) * p * 7); if (!ruhig && rnd() < 0.5) add({ k: 'licht', x, y, z: d * 0.3, e: 0.2, c: b.ok ? '#bfffd8' : '#ff8a5a' }); }
      else if (!b.da) { b.da = true; if (r) B.inhalt.push(ballKey(b)); if (b.still) { if (rnd() < 0.5) sterne(q.ziel[0], q.ziel[1], 5, 130, r ? undefined : ['#fff0c0', '#ffb04a', '#ff7a3a']); } else if (b.ok) { sterne(q.ziel[0], q.ziel[1], 9, 130, r ? undefined : ['#fff0c0', '#ffb04a', '#ff7a3a']); wort(['Gut!', 'Super!', 'Sauber!'][b.i % 3], q.ziel[0], q.y - 12, r ? '#8dffb4' : '#ffd08a', 0.82, 0.6); } else funken(q.ziel[0], q.ziel[1], 16, 150); if (!r) dampf(q.ziel[0], q.ziel[1], q.w * 0.22, '#5a4a48', 4); } }
      else if (b.st === 'fall' && b.t < 0.6) { const p = b.t / 0.6; malBall(B.ball[ballKey(b)], b.x0, b.y0 + p * p * HH * 0.34, b.d0 * (1 + p * 0.1), p * 3); }
    for (const r of [0, 1]) { const q = korb(r); c.drawImage((r ? B.kr : B.kl).vorn, q.x, q.y, q.w, q.h); }
    if (fin) { const dk = weich((endT - 2.6) / 0.5) * (1 - 0.35 * weich((endT - FI.raus - FI.fahrt) / 0.4)), li = weich((endT - 1.4) / 1.6), m = e * (0.5 + 0.9 * li); if (dk) { c.fillStyle = 'rgba(12,5,30,' + 0.62 * dk + ')'; c.fillRect(-20, -20, W + 40, HH + 40); } if (li) { glow(c, px(0, ZM), py(ZM, 0.22), m * (1 + 0.08 * sin(T * 9)), '#c88aff', li); glow(c, px(0, ZM), py(ZM, 0.2), m * 0.5, '#ffe8ff', li); } preis(fahrt(endT)); }
    teilchen(c, L, dt);
    if (hinweis && modus === 'spiel' && !o.auto() && vorn) { const z = zOrt(vorn.pos), y = py(z, BR), d = U / z * 0.5, q = T * 0.9 % 1; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; for (const v of [-1, 1]) for (let i = 0; i < 3; i++) { const x = px(0, z) + v * (d + i * 15 + weich(q) * 22); c.globalAlpha = sin(q * PI) * (1 - i * 0.25); c.strokeStyle = v < 0 ? '#ffb08a' : '#a8ffca'; c.beginPath(); c.moveTo(x - v * 6, y - 11); c.lineTo(x + v * 5, y); c.lineTo(x - v * 6, y + 11); c.stroke(); } c.globalAlpha = 1; }
    c.setTransform(Q, 0, 0, Q, 0, 0); rot = max(0, rot - dt * 2.2); const gef = max(rot * 0.6, steht && modus === 'aus' ? 0.35 : 0); if (gef) { c.fillStyle = rad(c, W / 2, HH / 2, min(W, HH) * 0.3, W / 2, HH / 2, hyp(W, HH) * 0.55, [0, 'rgba(255,40,10,0)'], [1, 'rgba(255,40,10,' + gef + ')']); c.fillRect(0, 0, W, HH); }
    worte(dt);
  }
  function preis(q) { // der Meisterball fährt auf dem Band aus der Maschine nach vorn
    if (!q) return; const z = zw(ZM - 0.1, 1.12, weich(q)), s = U / z, d = s * BR * 2 * (1 + weich((q - 0.8) / 0.2) * 0.35), x = px(0, z), y = py(z, 0) - d / 2; c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; c.rotate(ruhig ? 0 : T * 0.5); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillStyle = lin(c, 0, 0, 0, -d * 2.1, [0, 'rgba(214,150,255,.5)'], [1, 'rgba(214,150,255,0)']); c.beginPath(); c.moveTo(-d * 0.05, 0); c.lineTo(-d * 0.24, -d * 2.1); c.lineTo(d * 0.24, -d * 2.1); c.lineTo(d * 0.05, 0); c.fill(); } c.restore();
    glow(c, x, y, d * 1.3, '#c88aff', 0.9); mist(c, x, py(z), d * 0.6, d * 0.16, '#000000', 0.8); malBall(B.meister[0], x, y, d, ruhig || q >= 1 ? 0 : sin(T * 9) * 0.035); if (rnd() < 0.5) add({ k: 'stern', x: x + (rnd() - 0.5) * d * 2, y: y + (rnd() - 0.5) * d * 1.6, vy: -30, z: 5 + rnd() * 6, e: 0.7, c: rnd() < 0.5 ? '#ffffff' : '#ffb0e8' });
  }

  // ======== Ablauf ========
  function runde(now) { if (!el) return; raf = requestAnimationFrame(runde); const dt = min(0.05, (now - letzt) / 1000 || 0); letzt = now; if (pausiert || document.hidden) return; weiter(dt); }
  function weiter(dt) {
    T += dt;
    if (modus === 'spiel') {
      if (o.auto()) { const w = spiel.pilot(dt, o.streu ?? 0.06); if (w) schieb(w.rechts, w.b); } if (modus === 'spiel') { band += spiel.tempo * dt; spiel.schritt(dt); }
      const v = (spiel.zeit / F.ZEIT).toFixed(3); if (v !== zeitV) { zeitV = v; const e = el.querySelector('.fbZ i'); if (e) { e.style.transform = 'scaleX(' + v + ')'; e.classList.toggle('knapp', spiel.zeit < 8); } }
    } else if (modus === 'aus') { endT += dt; if (finale()) finaleWeiter(dt); else for (const b of spiel.L) if (b.st !== 'band') b.t += dt; if (endT > (finale() ? FI.ende : 2.2)) { modus = 'fertig'; const s = spiel; o.fertig(s); if (!el) return; } }
    bild(dt);
  }
  function bauen() { const d = min(260, U / ZV * BR * 2 * Q * 1.05), w = min(W * 0.34, HH * 0.3, 190), h = min(HH * 0.25, w * 1.12); if (!B || B.d !== round(d)) B = { ...B, d: round(d), ball: alleBaelle(d), meister: meister(d) }; B.inhalt = B.inhalt || []; B.kl = kiste(false, w, h); B.kr = kiste(true, w, h); B.bg = halle(); }
  function auf(e, opt) {
    if (el === e && o) return; zu(); el = e; o = { auto: () => false, still: () => false, melde() { }, fertig() { }, stand: {}, ...opt }; ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; modus = 'tor'; T = endT = bebt = rot = frech = band = 0; L = []; TXT = []; hinweis = true; pausiert = false; zeitV = ''; licht = 0; B = null;
    el.className = ''; el.hidden = false; el.innerHTML = '<canvas aria-label="Pokéball-Fabrik"></canvas><div class="fbT"><span class="fbZ" role="img" aria-label="Zeit"><i></i></span><span class="fbF" role="img">' + '<i></i>'.repeat(F.FEHLER) + '</span></div><button class="fbK l" data-fb="l">Kaputt</button><button class="fbK r" data-fb="r">Gut</button><button class="fbKI" data-fb="ki">KI spielt · Überspringen</button>';
    cv = el.querySelector('canvas'); c = cv.getContext('2d'); spiel = new F.Spiel({ ...(o.stand.zeit != null ? { zeit: o.stand.zeit, f: o.stand.f || 0, n: o.stand.n || 0 } : {}), melde }); masse(); bauen(); if (o.ruepel) { B.ru = new Image(); B.ru.src = o.ruepel; }
    for (let i = 0; i < 3; i++) Object.assign(spiel.ball(), { pos: 2.9 - i }); spiel.neu = 0.9; // schon ein paar Bälle auf dem stehenden Band
    el.onclick = ev => { const k = ev.target.closest('[data-fb]')?.dataset.fb; if (!k) return; if (k === 'ki') { spiel.melde = () => { }; spiel.schnell(o.streu ?? 0.06); modus = 'aus'; endT = 9; } else if (!o.auto()) schieb(k === 'r'); };
    griff(); addEventListener('keydown', taste); anzeige(); letzt = performance.now(); raf = requestAnimationFrame(runde);
  }
  let gr = 0; addEventListener('resize', () => { if (!el) return; clearTimeout(gr); gr = setTimeout(() => { if (!el || el.clientWidth === W && el.clientHeight === HH) return; masse(); bauen(); }, 200); });
  function los() { if (!el || modus !== 'tor') return false; modus = 'spiel'; el.classList.add('spielt'); el.classList.toggle('ki', !!o.auto()); if (o.still()) { spiel.melde = () => { }; spiel.schnell(o.streu ?? 0.06); modus = 'aus'; endT = 9; } else wort('Los!', W / 2, HH * 0.4, '#ffe14a', 1.5, 0.9); return true; }
  function zu() { cancelAnimationFrame(raf); removeEventListener('keydown', taste); if (el) { el.hidden = true; el.className = ''; el.innerHTML = ''; el.onclick = null; } el = cv = c = o = spiel = B = null; L = []; TXT = []; }

  // ======== Meisterball im Kampf ======== o: von [x, y], ziel { x, y, w, h } (Karte des Gegners auf der Zeichenfläche), img, col, weg() = Karte verschwindet, fertig(). Gibt abbrechen() zurück
  let MB = null;
  function wurf(cv, o) {
    const q = min(2, root.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, g = cv.getContext('2d'), Z = o.ziel, d = cl(Z.w * 0.62, 30, 64), L = [], ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; cv.width = w * q; cv.height = h * q; MB = MB || meister(150);
    const boden = Z.y + Z.h / 2, P = { flug: 0.55, sog: 0.75, fall: 0.4, wackel: 1.65, zu: 0.75 }; let ph = 'flug', t = 0, last = performance.now(), r = 0, aus = false; const weiter = { flug: 'sog', sog: 'fall', fall: 'wackel', wackel: 'zu', zu: '' }, add = p => L.push({ t: 0, vx: 0, vy: 0, g: 0, d: 1.5, e: 0.6, z: 6, r: 0, w: 4, ...p });
    const stern = (x, y, n, v) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(), s = v * (0.5 + rnd()); add({ k: 'stern', x, y, vx: cos(a) * s, vy: sin(a) * s, z: 4 + rnd() * 5, e: 0.5 + rnd() * 0.4, c: ['#ffffff', '#ffb0e8', '#c88aff', '#ffe14a'][i % 4] }); } };
    const ball = (x, y, s, n = 0, k = 0) => { g.save(); g.translate(x, y); g.rotate(k); g.drawImage(MB[((n % ROLL) + ROLL) % ROLL], -s / 2, -s / 2, s, s); g.restore(); };
    const mal = now => { if (aus) return; r = requestAnimationFrame(mal); const dt = min(0.05, (now - last) / 1000); last = now; t += dt * (ruhig ? 1.6 : 1); const p = min(1, t / P[ph]); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(14,6,30,' + 0.5 * (ph === 'flug' ? p : ph === 'zu' ? 1 - p : 1) + ')'; g.fillRect(0, 0, w, h); const oy = Z.y - Z.h * 0.32;
      if (ph === 'flug') { const x = zw(o.von[0], Z.x, p), y = zw(o.von[1], oy, p) - sin(p * PI) * h * 0.16; if (Z.w) karte(0, 1); add({ k: 'licht', x, y, z: d * 0.5, e: 0.25, c: '#c88aff' }); ball(x, y, d * zw(1.5, 1, p), round(p * 26)); }
      else if (ph === 'sog') { const e = weich(p / 0.85); glow(g, Z.x, oy, Z.w * (0.6 + 1.2 * sin(p * PI)), '#d0a0ff', 1); karte(e, 1 - e); if (rnd() < 0.8) { const a = rnd() * TAU, R = Z.w * (0.8 + rnd() * 0.5); add({ k: 'licht', x: Z.x + cos(a) * R, y: oy + sin(a) * R, vx: -cos(a) * R * 3, vy: -sin(a) * R * 3, d: 0, z: 9, e: 0.3, c: '#ffc0f0' }); } ball(Z.x, oy, d, 0, sin(p * 20) * 0.12 * (1 - p)); }
      else if (ph === 'fall') { const y = zw(oy, boden - d / 2, p * p); mist(g, Z.x, boden, d * 0.55, d * 0.15, '#000000', 0.7 * p); ball(Z.x, y, d); }
      else if (ph === 'wackel') { const i = fl(p * 3), u = p * 3 - i, k = u > 0.2 && u < 0.75 && p < 1 ? sin((u - 0.2) / 0.55 * TAU) * 0.42 * (i % 2 ? -1 : 1) : 0; mist(g, Z.x, boden, d * 0.55, d * 0.15, '#000000', 0.7); ball(Z.x + k * d * 0.3, boden - d / 2, d, 0, k); glow(g, Z.x, boden - d / 2, d * 0.4, '#ff6ab8', 0.3 + 0.3 * sin(t * 15)); }
      else { mist(g, Z.x, boden, d * 0.55, d * 0.15, '#000000', 0.7 * (1 - p)); glow(g, Z.x, boden - d / 2, d * (1 + p * 2.2), '#ffd0f4', 1 - p); ball(Z.x, boden - d / 2 - weich((p - 0.55) / 0.45) * 30, d * (1 - weich((p - 0.55) / 0.45) * 0.9)); const s = min(40, w * 0.1); g.save(); g.globalAlpha = min(1, (1 - p) * 4); g.font = 'italic 700 ' + s + 'px Kanit,"Archivo HUD",sans-serif'; g.textAlign = 'center'; const br = g.measureText('Gefangen!').width / 2 + 12; g.translate(cl(Z.x, br, w - br), max(s * 1.5, boden - d - 14)); g.scale(min(1, p * 9), min(1, p * 9)); g.lineJoin = 'round'; g.lineWidth = s * 0.25; g.strokeStyle = '#1c0c34'; g.strokeText('Gefangen!', 0, 0); g.fillStyle = '#ffe14a'; g.fillText('Gefangen!', 0, 0); g.restore(); }
      teilchen(g, L, dt);
      if (p >= 1) { t = 0; ph = weiter[ph]; if (ph === 'sog') { stern(Z.x, oy, 14, 190); o.weg(); } else if (ph === 'wackel') stern(Z.x, boden, 6, 70); else if (ph === 'zu') stern(Z.x, boden - d / 2, 26, 240); else if (!ph) { ab(); o.fertig(); } } };
    const karte = (e, a) => { const im = o.img; if (!im || !(im.naturalWidth || im.width) || a <= 0 || ph === 'flug') return; const s = 1 - e, oy = Z.y - Z.h * 0.32; g.save(); g.globalAlpha = min(1, a * 3); g.translate(zw(Z.x, Z.x, e), zw(Z.y, oy, e)); g.rotate(e * 2.2); g.drawImage(im, -Z.w / 2 * s, -Z.h / 2 * s, Z.w * s, Z.h * s); g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(0.85, e * 2); g.fillStyle = '#e8c8ff'; g.fillRect(-Z.w / 2 * s, -Z.h / 2 * s, Z.w * s, Z.h * s); g.restore(); };
    const ab = () => { aus = true; cancelAnimationFrame(r); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }; r = requestAnimationFrame(mal); return ab;
  }
  let mbUrl = ''; const meisterBild = () => { if (!mbUrl) { let b = ballBild(480, 'meister', null, 0, 0); for (let n = b.width / 2; n >= 220; n /= 2) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = n; g.drawImage(b, 0, 0, n, n); b = c; } mbUrl = b.toDataURL(); } return mbUrl; }; // ganz gerade, für das Bild in der Hand
  const muster = (art, macke, v = 0, d = 88) => ballBild(d, art, macke, v).toDataURL(); // kleine Beispiele für die Erklärung
  Object.defineProperties(F, { an: { get: () => !!el }, modus: { get: () => el ? modus : '' }, spiel: { get: () => spiel } });
  Object.assign(F, { auf, los, zu, wurf, meisterBild, muster, _: { weiter, halt: v => { pausiert = v; }, ort: pos => [px(0, zOrt(pos)), py(zOrt(pos), BR)] } });
})(typeof self !== 'undefined' ? self : this);
