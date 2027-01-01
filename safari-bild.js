/* Safari-Zone: Bild und Bedienung zu safari.js. Alles auf einer Zeichenfläche über den ganzen Bildschirm, Anzeigen darüber als HTML (Stile sf… in index.html).
   Safari.auf(el, o) zeigt die Zone mit dem Tor. o: karten [{ src, shiny, t }], stand { kugel, koeder, stein, zeit, mons, gold }, melde(art, daten), fertig(spiel), auto() = KI spielt.
   Safari.los() öffnet das Tor, Safari.zu() räumt alles weg. Kulisse und Gras werden einmal gemalt, danach nur noch verschoben und geneigt. */
(function (root) {
  'use strict';
  const S = root.Safari, H = root.ArenaHD, K = H.kit, { mix, lin, rad, oval, glow, mist, put, rng, h1 } = K, { hexes, ramp } = root.ArenaHD2, { Bau, streu, brocken, RINDE } = K.BAU, { WALD, rausch, zylinder } = K.BIOM;
  const { sin, cos, abs, PI, min, max, hypot: hyp, floor: fl, round, random: rnd } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => max(a, min(b, v)), zw = (a, b, q) => a + (b - a) * q, weich = q => { q = cl(q); return q * q * (3 - 2 * q); };
  const { REIHEN, KH, GRAS, pfad, deckung, PH } = S, blatt = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });
  const HOLZ = ['#2e1a10', '#5e3c22', '#94663a', '#c69660', '#f0cf98'], AKAZIE = ['#1c3a1a', '#3a6a22', '#6c9a2c', '#b0c84a', '#f2ee94'], INNEN = ['#0e1f10', '#1b3616', '#2e501c', '#446a24', '#5e8430'], FELS = ['#3a2c2a', '#6e5648', '#a28468', '#d2b48c', '#f6e4bc'], MOOS = ['#34481a', '#5e7a26', '#93a63a', '#c8cc5c', '#f2ec9c'];
  const DUNST = '#f3dca0', RARE = ['#c9d2da', '#3ddc84', '#4aa3ff', '#f2ea5a', '#b56bff', '#ffb02e'];

  // ======== Maße ======== U = Breite einer Karte ganz vorn, HOR = Horizont, HC = so weit liegt z = 1 darunter
  let el = null, cv = null, c = null, o = null, spiel = null, raf = 0, W = 0, HH = 0, Q = 1, U = 1, HOR = 0, HC = 0, letzt = 0, T = 0, modus = 'tor', torT = 0, art = 'kugel', ziel = null, L = [], TXT = [], RI = [], cam = { z: 1, x: 0, y: 0, b: 0 }, bebt = 0, blitz = 0, hint = true, B = null, pausiert = false, ruhig = false, endT = 0, langsam = 0;
  const px = (x, z) => W / 2 + x * U / z, py = (z, h = 0) => HOR + HC / z - h * U / z;
  function masse() { W = el.clientWidth; HH = el.clientHeight; Q = min(2, root.devicePixelRatio || 1); cv.width = round(W * Q); cv.height = round(HH * Q); HOR = HH * 0.3; HC = HH * 0.455; U = min(W * 0.33, HH * 0.185); }

  // ======== Kulisse ========
  const HIMMEL = [[0, '#2a7fc6'], [0.38, '#62b4e2'], [0.7, '#bfe0da'], [0.88, '#ffe9b4'], [1, '#ffd48a']].map(([a, b]) => [a, hexes([b])[0]]);
  const himmel = t => { let i = 0; while (i < HIMMEL.length - 2 && t > HIMMEL[i + 1][0]) i++; const [a, p] = HIMMEL[i], [b, q] = HIMMEL[i + 1], f = cl((t - a) / (b - a)); return p.map((v, j) => v + (q[j] - v) * f); };
  function baum(k, v) { // Schirmakazie: krummer Stamm, flache Kronen in Stockwerken
    const b = new Bau(92, 70, 46, 60, k, v * 0.7), G = v ? [[-19, 37, 0, 15], [10, 44, -2, 18], [27, 34, 2, 12], [-4, 33, 6, 11]] : [[-13, 43, 0, 18], [16, 38, 1, 16], [-31, 33, 2, 11], [2, 48, -4, 14]], KR = [];
    for (const [x, y, z, r] of G) for (let i = 0; i < 9; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / 9) * r; KR.push([x + cos(a) * q, y + 1.6 - q * q / r * 0.16, z + sin(a) * q * 0.75, 4.4 - q / r * 1.4]); }
    const s = v ? 1 : -1; b.kette([[0, -1, 0, 3.3], [s * 2.4, 7, 0.6, 2.5], [s * 0.6, 14, 0, 2.1], [s * 2.2, 21, 0, 1.8]], 0); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.kette([[cos(a) * 1.8, 2, sin(a) * 1.8, 1.3], [cos(a) * 6, -0.4, sin(a) * 6, 0.4]], 0); }
    for (const [x, y, z, r] of G) { b.kette([[s * 1.6, 17, 0, 1.6], [x * 0.5, 27, z * 0.5, 1.2], [x, y - 2, z, 0.8]], 0); for (let i = 0; i < 5; i++) { const a = i * 1.26 + v; b.kette([[x * 0.8, y - 5, z * 0.8, 0.7], [x + cos(a) * r * 0.7, y - 0.5, z + sin(a) * r * 0.5, 0.35]], 0); } }
    for (const q of KR) b.kugel(q[0], q[1] - 0.4, q[2], q[3] * 0.62, 1, -0.05); for (const p of streu(KR, 31 + v * 17, 3.2, 1.5, 0.9)) b.laub(p[0], p[1], p[2], p[3], p[4], p[5], p[6], 2, p[7] + cl((p[1] - 38) / 18, -1, 1) * 0.12, p[8]);
    return b.bild([{ P: RINDE.map(q => mix(q, '#9a6a3a', 0.42)), rau: 0.4 }, { P: INNEN }, { P: AKAZIE }], v + 5);
  }
  const toenen = (b, col, a) => { const q = blatt(b.cv.width, b.cv.height), g = q.getContext('2d'); g.drawImage(b.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, q.width, q.height); return { ...b, cv: q }; };
  function kulisse() {
    const res = Q > 1.4 ? 1.4 : 1, w = round(W * res), h = round(HH * res), q = blatt(w, h), g = q.getContext('2d'), im = g.createImageData(w, h), d = im.data, hor = HOR * res, N = rausch;
    const BERG = hexes(['#4a6d92', '#6f93ae', '#a4bcc0', '#e2dcc0', '#fff6dc']), HUG = hexes(['#4d7a68', '#6f9a70', '#a0b878', '#d8d088', '#f8eaac']), GR = hexes(['#4a5a1a', '#74862a', '#a8a83c', '#d8c65c', '#f6e695']), ER = hexes(['#6a4226', '#94643a', '#c08d56', '#e4bd82', '#fae2b2']), WA = hexes(['#1e6a86', '#3a96a8', '#7cc6c4', '#d6ecc8', '#fff4cc']);
    const ber = new Float32Array(w), hug = new Float32Array(w); for (let x = 0; x < w; x++) { const u = x / w; ber[x] = hor - HH * res * (0.018 + 0.092 * max(0, 1 - abs(u - 0.27) / 0.24) ** 1.25 + 0.05 * max(0, 1 - abs(u - 0.6) / 0.22) + 0.05 * max(0, 1 - abs(u + 0.02) / 0.2) + 0.014 * (N(u * 26, 3) - 0.5) + 0.008 * (N(u * 70, 8) - 0.5)); hug[x] = hor - HH * res * (0.012 + 0.02 * N(u * 5 + 3, 1) + 0.004 * N(u * 60, 5)); }
    const PX = W * 0.27, PY = HH * 0.383, RX = min(W * 0.42, HH * 0.3), RY = HH * 0.027;
    for (let j = 0, i = 0; j < h; j++) { const y = j / res, hz = himmel(j / hor); let z = 0, wz = 0, hell = 0; if (j >= hor) { z = HC / max(0.5, y - HOR); wz = min(z, 30) * 7; hell = cl(1 - z / 9); }
      for (let x = 0; x < w; x++, i += 4) { let r;
        if (j < ber[x]) { // Himmel mit Haufenwolken, zum Horizont hin flacher
          const t = j / hor, sq = 1.25 - t, u = x / res, a = N(u / (66 * sq + 22) + 11, y / (26 * sq + 8) + 5 / sq), b = N(u / 13 + 40, y / 9), k = cl((a + (b - 0.5) * 0.24 - 0.55) * 5.4), li = cl(0.62 + (N(u / (66 * sq + 22) + 11.16, y / (26 * sq + 8) + 5 / sq + 0.24) - a) * -2.4 + (b - 0.5) * 0.3), W1 = [zw(178, 255, li), zw(196, 250, li), zw(214, 236, li)]; r = hz.map((v, m) => v + (W1[m] - v) * k * 0.94);
        } else if (j < hug[x]) { const t = (j - ber[x]) / (hor - ber[x] + 1), u = x / res, n = N(u / 9 + y / 15, y / 11), v = 0.4 + (n - 0.5) * 0.9 + cl((N(u / 17 + 5, y / 40) - 0.5) * 0.9, -0.2, 0.2), schnee = cl((0.3 - t + (n - 0.5) * 0.34) * 8) * cl((hor - ber[x]) / (HH * res * 0.06) - 0.7); r = ramp(BERG, v * 0.8); r = r.map((q, m) => q + ([255, 250, 238][m] * (0.8 + v * 0.24) - q) * schnee); r = r.map((q, m) => q + (hz[m] - q) * (0.16 + t * 0.4)); }
        else if (j < hor) { const u = x / res; r = ramp(HUG, 0.42 + (N(u / 5, y / 3) - 0.5) * 0.8); r = r.map((q, m) => q + (hz[m] - q) * 0.26); }
        else { const X = (x / res - W / 2) / U * z, rr = x / res / W * 2 - 1, [pm, pw] = pfad(z), n = N(X * 2.2 + 30, wz * 1.1), f = N(X * 11 + 9, wz * 5), gr = N(X * 0.7 + 60, wz * 0.35), e = abs(rr - pm) - pw * 0.92 + (N(X * 3.4 + 5, wz * 2.2) - 0.5) * 0.17, weg = 1 - cl(e / 0.05), spur = Math.exp(-(((abs(rr - pm) - pw * 0.36) / (pw * 0.17)) ** 2)) * weg;
          let v = 0.44 + (gr - 0.5) * 0.5 + (n - 0.5) * 0.26 + (f - 0.5) * 0.24 * (0.4 + hell); r = ramp(GR, v); if (weg > 0) { const k = ramp(ER, 0.56 + (n - 0.5) * 0.36 + (f - 0.5) * 0.3 * (0.3 + hell) - spur * 0.13 - cl(1 - abs(e + 0.02) / 0.035) * 0.16); r = r.map((q, m) => q + (k[m] - q) * weg); }
          const dx = (x / res - PX) / RX, dy = (y - PY) / RY, te = hyp(dx, dy) + (N(x / res / 16, 7) - 0.5) * 0.2; if (te < 1.16) { if (te < 1) { const sp = 1 - cl((y - PY + RY) / (2 * RY)), wv = N(x / res / 13, y * 1.6) - 0.5; r = ramp(WA, 0.3 + sp * 0.4 + wv * 0.34 + cl((te - 0.88) / 0.12) * 0.2); } else { const k = ramp(ER, 0.44 + (f - 0.5) * 0.3), q = cl((1.16 - te) / 0.07); r = r.map((v, m) => v + (k[m] - v) * q); } }
          const D = cl((z - 1.9) / 9) * 0.62 + cl((z - 9) / 14) * 0.3; r = r.map((q, m) => q + ([243, 220, 160][m] - q) * cl(D, 0, 0.86)); const vo = cl((1 - z) / 0.42) * 0.2; r = r.map(q => q * (1 - vo)); }
        d[i] = r[0]; d[i + 1] = r[1]; d[i + 2] = r[2]; d[i + 3] = 255; } }
    g.putImageData(im, 0, 0);
    const A = blatt(W * Q, HH * Q), a = A.getContext('2d'); a.imageSmoothingQuality = 'high'; a.scale(Q, Q); a.drawImage(q, 0, 0, W, HH); a.lineCap = 'round';
    glow(a, W * 0.76, HOR - HH * 0.035, HH * 0.2, '#ffdc92', 0.62); glow(a, W * 0.76, HOR - HH * 0.035, HH * 0.05, '#fffbe6', 1); 
    // ferne Bäume, dann der Teich mit Steinen und Schilf, die großen Akazien
    const k = max(2, HH * 0.23 / 60 * Q), b0 = baum(k, 0), b1 = baum(k, 1), hz1 = toenen(b0, DUNST, 0.42), hz2 = toenen(b1, DUNST, 0.42), mal = (b, x, y, s, fx = 1) => { mist(a, x + s * 16, y + 1, s * 34, s * 5.4, '#3a3a12', 0.5); a.save(); a.translate(x, y); a.scale(s * fx, s); a.drawImage(b.cv, -b.ox, -b.oy, b.w, b.h); a.restore(); }, e = HH / 844;
    for (let i = 0; i < 15; i++) mal(i % 2 ? hz1 : hz2, (i + h1(i, 3)) / 15 * W, HOR + e * (3 + h1(i, 5) * 7), e * (0.24 + h1(i, 7) * 0.2), i % 3 ? 1 : -1);
    mal(toenen(b1, DUNST, 0.16), W * 0.07, HOR + HH * 0.06, e * 1.35, -1);
    const fe = [0, 1, 2].map(i => WALD.fels(max(2, 2.4 * Q), i, 0, [{ P: FELS, rau: 0.35, moos: 0.86, mo: MOOS }], 'saf')), ste = (x, y, s, i) => { mist(a, x + 5 * s, y + 1, 22 * s, 7 * s, '#2e2a10', 0.6); put(a, fe[i % 3], x, y, s, s); };
    for (let i = 0; i < 11; i++) { const w = i / 11 * TAU + 0.3; ste(PX + cos(w) * RX * 1.06, PY + sin(w) * RY * 1.12 + 2, e * (0.16 + h1(i, 2) * 0.2) * (sin(w) > 0 ? 1.3 : 0.9), i); }
    for (let i = 0; i < 90; i++) { const w = h1(i, 1) * TAU, x = PX + cos(w) * RX * (0.98 + h1(i, 4) * 0.1), y = PY + sin(w) * RY * 1.06, l = e * (9 + h1(i, 6) * 15) * (sin(w) > 0 ? 1.1 : 0.8); a.strokeStyle = mix('#5e7a24', '#e4d878', h1(i, 8)); a.lineWidth = e * 1.3; a.beginPath(); a.moveTo(x, y); a.quadraticCurveTo(x + (h1(i, 9) - 0.5) * 3, y - l * 0.6, x + (h1(i, 9) - 0.5) * l * 0.7, y - l); a.stroke(); if (i % 5 === 0) oval(a, x + (h1(i, 9) - 0.5) * l * 0.62, y - l, e * 1.5, e * 4, '#7a4a24'); }
    mal(b0, W * 0.87, HOR + HH * 0.093, e * 2.5); ste(W * 0.7, HOR + HH * 0.108, e * 0.62, 1); ste(W * 0.985, HOR + HH * 0.13, e * 0.85, 2);
    // Zaun der Zone am Horizont
    // Kleinkram vorn auf dem Pfad: Steinchen, Halme
    const r = rng(11); for (let i = 0; i < 130; i++) { const y = HOR + HC / 2.6 + r() * (HH - HOR - HC / 2.6), z = HC / (y - HOR), [m, w] = pfad(z), x = (m + (r() - 0.5) * w * 1.8 + 1) * W / 2, s = e * (1 + r() * 2.2) / z; oval(a, x + s * 0.5, y + s * 0.5, s * 1.2, s * 0.8, 'rgba(70,40,16,.35)'); oval(a, x, y, s, s * 0.72, mix('#b08a5c', '#f2dcb0', r())); }
    for (let i = 0; i < 420; i++) { const y = HOR + HC / 2.6 + r() * (HH - HOR - HC / 2.6), z = HC / (y - HOR), rr = r() * 2 - 1; if (deckung(rr, z) < 0.35) continue; const x = (rr + 1) * W / 2, l = U / z * (0.08 + r() * 0.12); a.strokeStyle = mix('#66802a', '#f0dc84', r()); a.lineWidth = max(0.7, l * 0.1); for (let q = -1; q < 2; q++) { a.beginPath(); a.moveTo(x, y); a.quadraticCurveTo(x + q * l * 0.2, y - l * 0.6, x + q * l * 0.55, y - l * (1 - abs(q) * 0.2)); a.stroke(); } }
    a.globalCompositeOperation = 'lighter'; for (const [x, w, q, al] of [[0.74, 0.05, -0.5, 0.1], [0.78, 0.07, -0.2, 0.09], [0.8, 0.05, 0.12, 0.08]]) { a.fillStyle = lin(a, 0, HOR - HH * 0.04, 0, HH * 0.86, [0, 'rgba(255,226,150,' + al + ')'], [1, 'rgba(255,226,150,0)']); a.beginPath(); a.moveTo(W * x - 4, HOR - HH * 0.04); a.lineTo(W * x + 4, HOR - HH * 0.04); a.lineTo(W * (x + q + w * 2), HH * 0.86); a.lineTo(W * (x + q - w * 2), HH * 0.86); a.fill(); } a.globalCompositeOperation = 'source-over';
    return A;
  }
  // Grasbüschel je Reihe: viele schmale Halme, unten dunkel, oben goldgelb mit Rispen. Hinten dunstiger und kleiner
  function bueschel(z, i, vorn) {
    const u = U / z * (vorn ? 1 : 0.94), w = u * 0.92, h = u * GRAS * 1.24, fu = u * 0.13, q = blatt(w * Q, (h + fu) * Q), g = q.getContext('2d'), r = rng(i * 31 + round(z * 100) + (vorn ? 7 : 0)), D = cl((z - 1) / 4.6), f = (a, k = 1) => mix(a, DUNST, D * k); g.scale(Q, Q); g.lineCap = 'round';
    if (vorn) mist(g, w / 2, h + fu * 0.25, w * 0.5, fu * 0.72, mix('#1e2a08', DUNST, D * 0.8), 0.75);
    const n = 36, P = vorn ? [['#39561a', '#86992e', '#e8d468'], ['#2f5a20', '#6f9c30', '#c8d860'], ['#4a5a1c', '#a89c38', '#fae694']] : [['#26400f', '#5f7a22', '#b8ac48'], ['#213f16', '#4c7a26', '#96ac44'], ['#34420f', '#7c7a28', '#cdb656']];
    for (let j = 0; j < n; j++) { const q = (j + r()) / n, x0 = w * (0.18 + 0.64 * ((j * 0.618) % 1)), ne = (r() - 0.5) * 0.9 + (x0 / w - 0.5) * 0.7, l = h * (0.52 + r() * 0.42) * (0.8 + 0.2 * q), x1 = x0 + ne * l * 0.42, y0 = h + fu * (vorn ? 0.75 - 2.6 * (x0 / w - 0.5) ** 2 - r() * 0.75 : 0), y1 = y0 - l, b = u * (0.022 + r() * 0.02), p = P[fl(r() * 3)], mx = x0 + ne * l * 0.1, my = y0 - l * 0.56;
      g.fillStyle = lin(g, 0, y0, 0, y1, [0, f(p[0], 0.8)], [0.5, f(p[1])], [1, f(p[2])]); g.beginPath(); g.moveTo(x0 - b, y0); g.quadraticCurveTo(mx - b * 1.1, my, x1, y1); g.quadraticCurveTo(mx + b * 1.1, my, x0 + b, y0); g.fill();
      if (j % 6 === 0 && vorn) { g.save(); g.translate(x1, y1); g.rotate(ne * 0.7); for (let m = 0; m < 7; m++) { const yy = m * u * 0.022, s = u * 0.017 * (1.3 - abs(m - 3) * 0.16); oval(g, -s * 0.8, yy, s, s * 1.7, f(m % 2 ? '#fff0b0' : '#e2b95c'), 0.5); oval(g, s * 0.8, yy + s, s, s * 1.7, f(m % 2 ? '#d8a848' : '#f6dc8c'), -0.5); } g.restore(); }
      if (j % 13 === 4 && vorn) for (let m = 0; m < 5; m++) oval(g, x1 + cos(m * 1.257) * u * 0.02, y1 + sin(m * 1.257) * u * 0.02, u * 0.016, u * 0.016, f(i % 2 ? '#ff8a5a' : '#fff6e0')); }
    return { cv: q, w, h, fu };
  }
  function graeser() { return REIHEN.map((z, k) => { const hz = W / 2 / U * z, st = 0.235, n = Math.ceil(hz * 2 / st) + 2, L = []; for (let i = 0; i < n; i++) { const x = -hz - st / 2 + (i + (h1(i, k) - 0.5) * 0.7) * st, d = deckung(x / hz, z); if (d > 0.12) L.push({ x, d: 0.55 + d * 0.45 * (0.86 + h1(i, k + 9) * 0.28), i: fl(h1(i, k + 20) * 4), j: (h1(i, k + 31) - 0.5) * 0.11, p: h1(i, k + 5) * 6 }); } return { z, L, v: [0, 1, 2, 3].map(i => bueschel(z, i, true)), h: [0, 1, 2, 3].map(i => bueschel(z, i, false)) }; }); }

  // ======== Kugel, Köder, Stein ======== 24 Drehstufen, gerechnet wie eine echte Kugel
  const kipp = 24;
  const AUF = 9, WEIT = 1.8; // Bilder vom Aufklappen, größter Winkel des Deckels
  const farben = () => {
    const GR = hexes(['#0c2a10', '#2f6a22', '#62a238', '#b8dc72', '#fbffd8']), HE = hexes(['#4a3a18', '#94783a', '#ccb060', '#f0dc98', '#fffbe0']), BR = hexes(['#1c1408', '#4a3418', '#785a2c', '#ac8a52', '#e8d09c']), WE = hexes(['#5a6a72', '#a8b4b4', '#dfe4dc', '#ffffff', '#ffffff']), SW = hexes(['#06070a', '#14161c', '#2c3038', '#70787e', '#d0d8dc']);
    const kopf = (nx, ny, nz) => { const f = rausch(nx * 2.1 + 20 + nz * 1.3, ny * 2.1 + nz * 1.7 + 9); return f > 0.56 ? BR : f < 0.42 ? HE : GR; };
    return { WE, SW, P: (X, Y, Z) => { const kn = hyp(X, Y); return Z > 0 && kn < 0.3 ? kn < 0.12 ? WE : kn < 0.15 ? SW : kn < 0.215 ? WE : SW : Y > 0.075 ? kopf(X, Y, Z) : Y < -0.075 ? WE : SW; } };
  };
  const licht = (P, u, v, w) => { const li = max(0, -0.5 * u + 0.66 * v + 0.56 * w), gl = max(0, -0.36 * u + 0.5 * v + 0.79 * w) ** 34, rand = max(0, 0.9 * u - 0.3 * v + 0.05) ** 5 * 0.3, c = ramp(P, 0.13 + li * 0.62 + rand); return [0, 1, 2].map(m => c[m] + (255 - c[m]) * gl * 0.85); };
  // Offene Kugel (Jan, 31.12.2026: nach vorne statt zur Seite): Scharnier hinten, der Deckel klappt hoch, die Öffnung zeigt nach vorn. Zwei hohle Schalen, für jeden Bildpunkt ein Strahl
  // Bildfeld: quer −1,25 bis 1,25, hoch −1,2 bis 2,3 (1 = halbe Kugel)
  function aufBild(i, d) {
    const F = aufBild.F = aufBild.F || farben(), au = i / (AUF - 1), w = round(d * 1.25), h = round(d * 1.75), q = blatt(w, h), g = q.getContext('2d'), im = g.createImageData(w, h), D = im.data, R = 0.965, RI = 0.85, a = -0.42 * au, ca = cos(a), sa = sin(a), t = WEIT * au, ct = cos(t), st = sin(t);
    const innen = hexes(['#6a4a12', '#c08a2c', '#f4cc62', '#fff0b8', '#ffffff']);
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const u = (x + 0.5) / d * 2 - 1.25, v = 2.3 - (y + 0.5) / d * 2; let tief = -9, C = null, dicht = 1;
      for (const deckel of [0, 1]) { // Strahl ins Maß der Schale drehen: erst Blick von oben, beim Deckel dazu ums Scharnier (y 0, z −R)
        const um = (Y, Z) => { if (!deckel) return [Y, Z]; const z = Z + R; return [Y * ct - z * st, Y * st + z * ct - R]; };
        const [oy, oz] = um(v * ca, v * sa), [py1, pz1] = um(v * ca - sa, v * sa + ca), ry = py1 - oy, rz = pz1 - oz, hy = deckel ? ca * ct - sa * st : ca, hz = deckel ? ca * st + sa * ct : sa, b = oy * ry + oz * rz, halb = Y => deckel ? Y >= 0 : Y <= 0;
        const nimm = (w1, f, al = 1) => { if (w1 > tief) { tief = w1; C = f; dicht = al; } };
        for (const [rad, inn] of [[R, 0], [RI, 1]]) { const e = b * b - (u * u + oy * oy + oz * oz - rad * rad); if (e <= 0) continue; const w1 = -b + (inn ? -1 : 1) * Math.sqrt(e), Y = oy + ry * w1, Z = oz + rz * w1; if (!halb(Y)) continue;
          if (inn) nimm(w1, () => ramp(innen, 0.35 + 0.65 * abs(Y) / RI)); else { const s0 = Math.sqrt(e); nimm(w1, () => licht(F.P(u, Y, Z), u, Y * hy + Z * hz, Y * ry + Z * rz), cl(s0 * s0 * d / 2.2)); } }
        if (abs(ry) > 1e-4) { const w1 = -oy / ry, Z = oz + rz * w1, l = hyp(u, Z); if (l < R && l > RI - 0.01) nimm(w1, () => ramp(F.SW, 0.45 + 0.4 * (1 - abs(u)))); } // Rand der Schale
      }
      if (C) { const f = C(); D[k] = f[0]; D[k + 1] = f[1]; D[k + 2] = f[2]; D[k + 3] = 255 * dicht; }
    }
    g.putImageData(im, 0, 0); return q;
  }
  function kugeln(d) {
    const F = farben();
    return Array.from({ length: kipp }, (_, i) => { const q = blatt(d, d), g = q.getContext('2d'), im = g.createImageData(d, d), D = im.data, a = i / kipp * TAU, ca = cos(a), sa = sin(a);
      for (let y = 0, k = 0; y < d; y++) for (let x = 0; x < d; x++, k += 4) { const u = (x + 0.5) / d * 2 - 1, v = 1 - (y + 0.5) / d * 2, rr = u * u + v * v, R = 0.965; if (rr > R * R) { D[k + 3] = 0; continue; } const w = Math.sqrt(R * R - rr), X = u, Y = v * ca - w * sa, Z = v * sa + w * ca; // Y oben, Z zum Knopf
        const c = licht(F.P(X, Y, Z), u, v, w); for (let m = 0; m < 3; m++) D[k + m] = c[m]; D[k + 3] = 255 * cl((R - Math.sqrt(rr)) * d / 2 + 0.2); }
      g.putImageData(im, 0, 0); return q; });
  }
  const koederBild = k => { const b = new Bau(30, 30, 15, 24, k, 0.2); for (const [x, y, z, r, f] of [[-4.6, 5, 1, 4.8, 0], [4.8, 5, 0, 5, 0], [0.4, 11, -1, 5, 0], [0, 5, 5, 4.4, 1]]) { b.kugel(x, y, z, r, f); b.kette([[x, y + r - 0.6, z, 0.5], [x + 1, y + r + 2.4, z, 0.35]], 2); b.laub(x + 2.6, y + r + 2, z + 1, 2.6, 0, 0.8, 0.5, 3, 0.1, -0.3); } return b.bild([{ P: ['#6a0c1c', '#b01c2c', '#ea4a3c', '#ff9a72', '#fff0d8'] }, { P: ['#7a3c08', '#c8781a', '#f8b238', '#ffe08a', '#fffbe0'] }, { P: HOLZ }, { P: AKAZIE }], 3); };
  const steinBild = k => { const b = new Bau(26, 24, 13, 17, k, 0.4); b.klotz(0, 5, 0, brocken(23, 8.4), 11, 0); return b.bild([{ P: ['#2c2a30', '#5c5a60', '#8e8c8e', '#c4c0b8', '#f6f2e4'], rau: 0.5 }], 4); };

  // ======== Tor ======== zwei Pfosten, Balken, Schild; die beiden Flügel schwingen beim Start auf
  function torBild() {
    const k = max(2, W * Q / 78 / 1.0), w = 78, h = 86, b = new Bau(w, h, 39, 78, k, 0), M = [{ P: HOLZ, rau: 0.5 }, { P: HOLZ.map(q => mix(q, '#2a5a1c', 0.55)), rau: 0.3 }, { P: ['#7a5a2a', '#b08a48', '#d8b874', '#f4e0a8', '#fffbe0'] }, { P: AKAZIE }, { P: FELS, rau: 0.4, moos: 0.8, mo: MOOS }];
    for (const s of [-1, 1]) { zylinder(b, s * 31, -2, 66, 0, 3.5, 3, 0, 0, 16); for (const y of [16, 40, 58]) for (let i = 0; i < 22; i++) { const a = i / 22 * PI; b.kugel(s * 31 + cos(a) * 3.5, y + sin(i * 2) * 0.3, sin(a) * 3.5, 0.7, 2); } b.kugel(s * 31, 67, 0, 4, 2); for (let i = 0; i < 5; i++) b.klotz(s * (27 + i * 2.6), 0.5, 5 - i % 2 * 2, brocken(i + 40, 3.4 - i % 2), 4.6, 4); }
    b.kette([[-37, 60, 0, 2.4], [0, 62.5, 0, 2.7], [37, 60, 0, 2.4]], 0); b.kiste(0, 52, 2, 24, 5.8, 1.1, 1); b.kiste(0, 58.4, 2.4, 25.4, 0.9, 1.6, 0); b.kiste(0, 45.6, 2.4, 25.4, 0.9, 1.6, 0); for (const s of [-1, 1]) { b.kiste(s * 24.8, 52, 2.4, 0.9, 7.2, 1.6, 0); b.kette([[s * 18, 61, 1, 0.6], [s * 18, 58, 2, 0.6]], 2); }
    for (let s = -1; s < 2; s += 2) for (let i = 0; i < 26; i++) { const x = s * (19 + h1(i, 3) * 18), y = 61 + h1(i, 5) * 5 - (abs(x) > 28 ? h1(i, 8) * 16 : 0); b.laub(x, y, 3.4, 2 + h1(i, 7) * 1.4, -0.3, 0.7, 0.5, 3, (h1(i, 6) - 0.5) * 0.3, h1(i, 9) * TAU); }
    const t = b.bild(M, 9), g = t.cv.getContext('2d'), [, yy] = b.pkt(0, 52, 3.1); g.save(); g.scale(k, k); g.translate(39, yy + 78); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 7.4px "Archivo HUD",Archivo,system-ui,sans-serif'; const s = 'SAFARI-ZONE', f = min(1, 44 / g.measureText(s).width); g.scale(f, 1); g.lineJoin = 'round'; g.strokeStyle = '#1c2c0c'; g.lineWidth = 1.5; g.strokeText(s, 0, 0.5); g.fillStyle = lin(g, 0, -4, 0, 4, [0, '#fffbe0'], [1, '#f2c65a']); g.fillText(s, 0, 0); g.restore();
    const f2 = new Bau(33, 48, 2, 44, k, 0); for (const y of [6, 20, 34]) f2.kiste(14.6, y, 0, 14.2, 1.5, 0.8, 0, (y % 3) * 0.03); for (let i = 0; i < 5; i++) { const x = 2.2 + i * 6.2, l = 19.5 + (i % 2) * 1.6; f2.kiste(x, l, 1.2, 1.9, l, 0.8, 0, (i % 3) * 0.05 - 0.05); f2.dach(x, l * 2, 1.2, 1.9, 2.2, 0); } f2.kette([[1.6, 6, 2.4, 1], [27, 34, 2.4, 1]], 2); for (const y of [6, 20, 34]) for (let i = 0; i < 5; i++) f2.kugel(2.2 + i * 6.2, y, 2, 0.55, 4);
    return { t, f: f2.bild(M, 12) };
  }
  function tor(q) { // q 0 = zu, 1 = offen und vorbei
    const s0 = W / 78, s = min(s0, (HH * 0.5 - 48) / 70), y = HH * zw(0.5, 0.71, weich(q / 0.5)), au = weich(q / 0.55), z = 1 + weich((q - 0.2) / 0.8) * 1.5 * s0 / s, a = 1 - weich((q - 0.62) / 0.38); if (a <= 0) return; c.save(); c.globalAlpha = a; c.translate(W / 2, y - HH * 0.16); c.scale(z, z); c.translate(0, HH * 0.16);
    for (const r of [-1, 1]) { const w = cos(au * 1.42); c.save(); c.translate(r * 28 * s, 0); c.transform(-r * w * s * 0.965, au * 0.2 * s * 0.16, 0, s, 0, 0); c.drawImage(B.tor.f.cv, -B.tor.f.ox, -B.tor.f.oy, B.tor.f.w, B.tor.f.h); c.restore(); }
    if (s < s0) for (const r of [-1, 1]) for (let i = 0; (34 + i * 29) * s < W / 2; i++) { c.save(); c.translate(r * (34 + i * 29) * s, 0); c.scale(r * s, s * 0.8); c.drawImage(B.tor.f.cv, -B.tor.f.ox, -B.tor.f.oy, B.tor.f.w, B.tor.f.h); c.restore(); } // quer: Zaun neben dem Tor
    put(c, B.tor.t, 0, 0, s, s); c.restore();
  }

  // ======== Karten ========
  function karte(i) {
    const k = o.karten[i]; if (k.cv) return k; const bw = round(U * 1.25 * Q), bh = round(bw * KH), q = blatt(bw, bh), g = q.getContext('2d'), fertig = k.im && k.im.complete && k.im.naturalWidth, r = bw * 0.05; g.imageSmoothingQuality = 'high'; g.beginPath(); g.roundRect(0, 0, bw, bh, r); g.clip();
    if (fertig) g.drawImage(k.im, 0, 0, bw, bh); else { g.fillStyle = lin(g, 0, 0, bw, bh, [0, '#3a5aa8'], [1, '#16264e']); g.fillRect(0, 0, bw, bh); }
    g.strokeStyle = RARE[k.t] || '#fff'; g.lineWidth = bw * 0.028; g.beginPath(); g.roundRect(g.lineWidth / 2, g.lineWidth / 2, bw - g.lineWidth, bh - g.lineWidth, r); g.stroke();
    const hell = blatt(bw, bh), e = hell.getContext('2d'); e.drawImage(q, 0, 0); e.globalCompositeOperation = 'source-atop'; e.fillStyle = 'rgba(255,90,70,.92)'; e.fillRect(0, 0, bw, bh); const z = { cv: q, hell, t: k.t, shiny: k.shiny }; if (fertig) Object.assign(k, z); return z;
  }

  // ======== Teilchen ======== x, y in Bildpunkten; k: blatt, staub, stern, funke, rauch, herz, licht
  const add = p => { if (L.length < (ruhig || langsam > 40 ? 70 : 240)) L.push({ t: 0, g: 0, d: 1.5, r: rnd() * TAU, w: (rnd() - 0.5) * 8, z: 6, e: 1, vx: 0, vy: 0, ...p }); };
  const laub = (x, z, n, kraft = 1) => { const s = U / z; for (let i = 0; i < n; i++) add({ k: 'blatt', x: px(x, z) + (rnd() - 0.5) * s * 0.9, y: py(z, GRAS * (0.4 + rnd() * 0.5)), vx: (rnd() - 0.5) * s * 2.6 * kraft, vy: -s * (0.9 + rnd() * 1.6) * kraft, g: s * 3.4, d: 1.2, z: s * (0.05 + rnd() * 0.05), e: 0.7 + rnd() * 0.5, c: ['#e8d468', '#8aa032', '#c8d860', '#6f9c30'][i % 4] }); };
  const staub = (x, y, s, n) => { for (let i = 0; i < n; i++) add({ k: 'rauch', x: x + (rnd() - 0.5) * s * 0.7, y: y - rnd() * s * 0.08, vx: (rnd() - 0.5) * s * 1.6, vy: -s * rnd() * 0.5, d: 3, z: s * (0.1 + rnd() * 0.12), e: 0.5 + rnd() * 0.4, c: '#e8cc94' }); };
  const sterne = (x, y, s, n, C = ['#fff3a8', '#ffd23a', '#ffffff']) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.3, v = s * (1.5 + rnd() * 2.4); add({ k: 'stern', x, y, vx: cos(a) * v, vy: sin(a) * v - s * 0.6, g: s * 2.2, d: 2, z: s * (0.07 + rnd() * 0.08), e: 0.7 + rnd() * 0.6, c: C[i % C.length] }); } };
  const ring = (x, y, r, col, e = 0.5, w = 5) => RI.push({ x, y, r, c: col, e, w, t: 0 }), wort = (s, x, y, col, gr = 1, e = 1.1) => TXT.push({ s, x, y, c: col, g: gr, e, t: 0 });
  const zitter = p => { try { if (!o.auto()) navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
  function sternPfad(g, r, i = 0.42) { g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * PI / 5 - PI / 2, q = j % 2 ? r * i : r; g.lineTo(cos(a) * q, sin(a) * q); } g.closePath(); }
  function teilchen(dt) {
    for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.e) { L[i] = L[L.length - 1]; L.pop(); continue; } p.vy += p.g * dt; const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; const q = p.t / p.e, a = min(1, (1 - q) * 2.4);
      if (p.k === 'licht') { glow(c, p.x, p.y, p.z * (1 - q * 0.5), p.c, a); continue; } if (p.k === 'rauch') { mist(c, p.x, p.y, p.z * (1 + q * 1.6), p.z * (1 + q * 1.3), p.c, a * 0.6); continue; }
      c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; if (p.k === 'blatt') { c.scale(1, 0.4 + abs(sin(p.t * 9 + p.w)) * 0.6); c.beginPath(); c.moveTo(-p.z, 0); c.quadraticCurveTo(0, -p.z * 0.7, p.z, 0); c.quadraticCurveTo(0, p.z * 0.7, -p.z, 0); c.fill(); } else if (p.k === 'stern') { sternPfad(c, p.z); c.fill(); } else if (p.k === 'zack') { c.fillRect(-p.z, -p.z * 0.24, p.z * 2, p.z * 0.48); } c.restore(); }
    RI = RI.filter(r => (r.t += dt) < r.e); for (const r of RI) { const q = r.t / r.e; c.globalAlpha = (1 - q) * 0.9; c.strokeStyle = r.c; c.lineWidth = r.w * (1 - q) + 0.5; c.beginPath(); c.ellipse(r.x, r.y, r.r * (1 - (1 - q) ** 3), r.r * (1 - (1 - q) ** 3) * (r.f || 1), 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
  }
  function worte(dt) { TXT = TXT.filter(w => (w.t += dt) < w.e); for (const w of TXT) { const q = w.t / w.e, s = 26 * w.g * min(1.15, HH / 700), k = q < 0.14 ? 0.5 + q / 0.14 * 0.62 : 1.12 - min(0.12, (q - 0.14) * 1.4); c.save(); c.globalAlpha = min(1, (1 - q) * 4); c.font = 'italic 700 ' + s + 'px Kanit,"Archivo HUD",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const br = c.measureText(w.s).width / 2 + 10; c.translate(cl(w.x, br, W - br), max(HH * 0.16, w.y - q * 26)); c.scale(k, k); c.rotate(-0.04); c.lineJoin = 'round'; c.strokeStyle = '#1a1006'; c.lineWidth = s * 0.26; c.strokeText(w.s, 0, 0); c.fillStyle = w.c; c.fillText(w.s, 0, 0); c.restore(); } }

  // ======== Pokémon zeichnen ========
  function malMon(m) {
    const k = karte(m.i), s = U / m.z, x = px(m.x, m.z), y = py(m.z), t = spiel.t, w = s, h = s * KH, luft = max(0, m.h);
    let dreh = 0, sx = 1, sy = 1; if (m.st === 'sprung') { const q = m.t / m.T; dreh = m.dir * (q - 0.5) * 0.62; sy = 1 + 0.12 * cos(q * TAU); sx = 2 - sy; } else if (m.st === 'lauf' || m.st === 'flucht') { dreh = m.dir * 0.09 + sin(m.t * 8.4) * 0.09; } else if (m.st === 'gras') dreh = sin(m.t * 9) * 0.05 + m.dir * 0.04; else if (m.st === 'iss') dreh = m.dir * (0.08 + abs(sin(m.t * 7)) * 0.12); else dreh = sin(m.t * 3 + m.i) * 0.035;
    if (m.zorn > 0 && m.st !== 'sprung') dreh += sin(t * 46) * 0.03; if (m.schlag && t - m.schlag < 0.3) { dreh += sin((t - m.schlag) * 50) * 0.2; }
    mist(c, x, y + 1, w * (0.62 - min(0.3, luft * 0.14)), s * 0.12, '#2a2408', 0.62 - min(0.4, luft * 0.2));
    c.save(); c.beginPath(); c.rect(x - s * 2, y - s * 5, s * 4, s * 5 + 2); c.clip(); c.translate(x, y - m.h * s); c.rotate(dreh); c.scale(sx, sy);
    if (k.t >= 3) glow(c, 0, -h / 2, h * 0.72, RARE[k.t], 0.34 + 0.1 * sin(t * 4)); c.imageSmoothingQuality = 'medium';
    c.fillStyle = '#7a6240'; c.beginPath(); c.roundRect(-w / 2 + s * 0.022 * (m.dir || 1), -h, w, h, w * 0.05); c.fill(); // Dicke der Karte
    c.drawImage(k.cv, -w / 2, -h, w, h); if (m.zorn > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.13 + 0.07 * sin(t * 14); c.fillStyle = '#ff4020'; c.beginPath(); c.roundRect(-w / 2, -h, w, h, w * 0.05); c.fill(); }
    c.restore();
    if (k.shiny && rnd() < 0.12) add({ k: 'stern', x: x + (rnd() - 0.5) * w, y: y - m.h * s - rnd() * h, z: s * 0.06, e: 0.6, d: 0, w: 3, c: '#fff6c0' });
    if (m.zorn > 0 && spiel.frei(m)) { const a = x + w * 0.38, b = y - (m.h + KH) * s + s * 0.05, g = s * 0.13 * (1 + 0.16 * sin(t * 12)); c.save(); c.translate(a, b); c.strokeStyle = '#ff2a1a'; c.lineCap = 'round'; c.lineWidth = g * 0.42; for (let i = 0; i < 4; i++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(g * 0.36, g * 1.1); c.quadraticCurveTo(g * 0.36, g * 0.36, g * 1.1, g * 0.36); c.stroke(); } c.restore(); }
    if (m.st === 'iss' && fl(m.t * 3) % 2) add({ k: 'stern', x: x + m.dir * w * 0.3, y: y - (m.h + 0.5) * s, vx: (rnd() - 0.5) * 60, vy: -40, g: 160, z: s * 0.028, e: 0.4, c: '#ff8a6a' });
  }
  function malReihe(R, vorn, t) {
    const z = R.z, s = U / z, y = py(z) + (vorn ? s * 0.07 : -s * 0.03), V = vorn ? R.v : R.h, boe = sin(t * 0.7 - z) * 0.5 + 0.5, nah = modus === 'tor' ? [] : spiel.M.filter(m => abs(m.z - z) < 0.2 && ['gras', 'raus', 'iss', 'lauf'].includes(m.st) && m.h < 0.2), er = B.stoss.filter(q => abs(q.z - z) < 0.2 && t - q.t < 0.8);
    c.imageSmoothingQuality = 'low'; for (const g of R.L) { const b = V[(g.i + (vorn ? 0 : 1)) % 4]; let a = sin(t * 1.5 + g.x * 1.1 + g.p * 0.3) * 0.045 + boe * 0.05 * sin(t * 3.1 + g.x * 2 + g.p);
      for (const m of nah) { const d = g.x - m.x; if (abs(d) < 0.72) { const q = 1 - abs(d) / 0.72, w = m.st === 'gras' ? 1 : 0.35; a += Math.sign(d) * q * 0.2 * w + sin(t * 30 + g.p * 5) * q * 0.13 * w; } } for (const e of er) { const d = g.x - e.x; if (abs(d) < 1) a += Math.sign(d) * (1 - abs(d)) * 0.6 * Math.exp(-(t - e.t) * 5) * cos((t - e.t) * 14); }
      const x = px(g.x + (vorn ? 0 : 0.1), z), ca = cos(a), sa = sin(a), k = Q * g.d; c.setTransform(M0[0] * ca * g.d, M0[0] * sa * g.d, -M0[0] * sa * g.d, M0[0] * ca * g.d, M0[4] + M0[0] * x, M0[5] + M0[0] * (y + (vorn ? g.j * s : 0))); c.drawImage(b.cv, -b.w / 2, -b.h, b.w, b.h + b.fu); }
    c.setTransform(...M0);
  }
  let M0 = [1, 0, 0, 1, 0, 0];
  function malKugel(x, y, d, dreh, roll = 0, blink) { const b = B.kugel[((round(dreh / TAU * kipp) % kipp) + kipp) % kipp]; c.save(); c.translate(x, y); if (roll) c.rotate(roll); c.drawImage(b, -d / 2, -d / 2, d, d); if (blink) glow(c, 0, 0, d * 0.34, '#ff3a2a', blink); c.restore(); }
  const malDing = (art, x, y, d, dreh) => { if (art === 'kugel') return malKugel(x, y, d, dreh); const b = art === 'koeder' ? B.koeder : B.stein; c.save(); c.translate(x, y); c.rotate(art === 'stein' ? dreh * 0.7 : sin(dreh) * 0.5); const s = d / (art === 'koeder' ? 21 : 18); c.scale(s, s); c.drawImage(b.cv, -b.ox, -b.oy + (art === 'koeder' ? 8 : 5), b.w, b.h); c.restore(); };
  function malFang(g) { // Kugel nach dem Treffer: geht auf, saugt die Karte ein, fällt, wackelt
    const z = g.z, s = U / z, d = s * 0.46, x = px(g.x, z), yb = py(z, g.ph === 'sog' ? g.h : g.ph === 'fall' ? g.h * (1 - (g.t / PH.fall) ** 2) + d / s / 2 * (g.t / PH.fall) : d / s / 2);
    if (g.ph === 'sog') { const q = cl(g.t / PH.sog), k = karte(g.m.i), e = weich((q - 0.15) / 0.75), w = s * (1 - e), mx = zw(px(g.mx, z), x, e), my = zw(py(z, g.mh + KH / 2), yb, e); glow(c, x, yb, s * (0.5 + sin(q * PI) * 1.1), '#ffdf9a', 0.9);
      const au = weich(q / 0.3) * (1 - weich((q - 0.76) / 0.22)), b = B.auf[min(B.auf.length - 1, round(au * (AUF - 1)))], rein = w < d * 0.8; // die Karte wird erst Licht, dann verschwindet sie vorn in der Öffnung
      const kart = () => { if (w <= 1) return; c.save(); c.translate(mx, my - d * 0.12 * e); c.rotate(e * 2.6); c.drawImage(k.cv, -w / 2, -w * KH / 2, w, w * KH); c.globalAlpha = min(1, q * 4); c.drawImage(k.hell, -w / 2, -w * KH / 2, w, w * KH); c.restore(); };
      if (!rein) kart(); if (b) c.drawImage(b, x - d * 0.625, yb - d * 1.15, d * 1.25, d * 1.75); glow(c, x, yb - d * 0.1, d * 0.75, '#fff6d8', au * 0.6); if (rein) kart(); return; }
    mist(c, x, py(z) + 1, d * 0.7, d * 0.2, '#2a2408', 0.6); let roll = 0; if (g.ph === 'wackel') { const q = g.t / PH.wackel; if (q > 0.22 && q < 0.72) roll = sin((q - 0.22) / 0.5 * TAU) * 0.5 * (g.i % 2 ? -1 : 1); }
    if (g.ph === 'ende' && !g.da) return; const zu = g.ph === 'ende', q = zu ? g.t / PH.ende : 0; if (zu) { glow(c, x, yb, d * (1.1 + sin(q * 9) * 0.1), '#ffe07a', 0.8 * (1 - q)); }
    const flieg = zu ? weich((q - 0.45) / 0.55) : 0; if (flieg) { const n = spiel.gefangen().length - 1, a = platz(n), sx = zw(x, a.x, flieg), sy = zw(yb, a.y, flieg) - sin(flieg * PI) * 60; malKugel(sx, sy, d * (1 - flieg * 0.5), flieg * 9); if (rnd() < 0.6) add({ k: 'licht', x: sx, y: sy, z: 12, e: 0.4, c: '#ffe07a' }); return; }
    malKugel(x + roll * d * 0.34, yb, d, 0, roll, g.ph === 'wackel' ? 0.5 + 0.5 * sin(g.t * 16) : 0);
  }
  const platz = n => { const s = el.querySelector('.sfL')?.children[n]?.getBoundingClientRect(), e = el.getBoundingClientRect(); return s ? { x: s.left + s.width / 2 - e.left, y: s.top + s.height / 2 - e.top } : { x: W / 2, y: 30 }; };

  // ======== Zielen ======== Finger verschiebt das Ziel doppelt so weit, darum liegt es immer sichtbar über dem Finger
  const RUH = () => [W / 2, HH - max(74, HH * 0.105)], FAKT = 2.1;
  function zielOrt(x, y) { // Bildpunkt → Ort in der Zone: am nächsten sichtbaren Pokémon, sonst auf dem Boden
    let best = null, bd = 1.05; for (const m of spiel.M) if (spiel.frei(m)) { const s = U / m.z, lo = spiel.sicht(m), d = hyp((x - px(m.x, m.z)) / s, (y - py(m.z, (lo + m.h + KH) / 2)) / s * 0.8); if (d < bd) { bd = d; best = m; } }
    if (best && art !== 'koeder') { const z = best.z, X = (x - W / 2) * z / U, h = (HOR + HC / z - y) * z / U; return { x: X, h: cl(h, 0.05, 2.9), z, m: best }; }
    const z = cl(HC / max(1, y - HOR), 0.85, 2.9); return { x: (x - W / 2) * z / U, h: 0, z };
  }
  function griff() {
    let id = null, sx = 0, sy = 0; const [rx, ry] = [() => RUH()[0], () => RUH()[1]];
    cv.addEventListener('pointerdown', e => {
      if (modus !== 'spiel' || o.auto()) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, Z = spiel.zahn;
      if (Z?.da && hyp(x - px(Z.r * spiel.halb(Z.z), Z.z), y - py(Z.z, 0.3)) < max(34, U / Z.z * 0.5)) { spiel.nimmZahn(); return; }
      if (id != null || spiel.flug || spiel.fang) return; if (!(spiel[art] > 0)) art = 'kugel'; if (!(spiel[art] > 0)) return; id = e.pointerId; sx = x; sy = y; ziel = { x: rx(), y: ry(), da: false }; try { cv.setPointerCapture(id); } catch (x) { } e.preventDefault();
    });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== id || !ziel) return; const b = cv.getBoundingClientRect(), dx = e.clientX - b.left - sx, dy = e.clientY - b.top - sy; ziel.x = cl(rx() + dx * FAKT * 0.92, 6, W - 6); ziel.y = cl(ry() + dy * FAKT, HOR + HC / 2.9 - U * 0.95, HH); ziel.da = dy < -22; });
    const los = e => { if (e.pointerId !== id) return; id = null; const z = ziel; ziel = null; if (!z || !z.da || e.type === 'pointercancel') { if (e.type === 'pointerup') wort('Ball nach oben ziehen!', W / 2, HH * 0.72, '#fff3c4', 0.72, 1.4); return; } const q = zielOrt(z.x, z.y); if (spiel.wirf(art, q.x, q.h, q.z)) { hint = false; el.classList.add('geworfen'); art = 'kugel'; anzeige(); } };
    cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los); cv.addEventListener('lostpointercapture', e => { if (e.pointerId === id) { id = null; ziel = null; } });
  }
  function malZiel() {
    const q = zielOrt(ziel.x, ziel.y), f = { x0: 0, h0: 0.18, z0: 0.66, zx: q.x, zh: max(0, q.h), zz: q.z, bogen: 0.45 + q.z * 0.24 }, t = T * 1.6 % 1, col = q.m ? RARE[karte(q.m.i).t] : '#ffffff';
    for (let i = 1; i < 15; i++) { const u = (i + t) / 15, p = spiel.bahn(f, u), s = U / p.z * 0.04 + 1; c.globalAlpha = 0.25 + u * 0.7; oval(c, px(p.x, p.z), py(p.z, p.h), s + 1.4, s + 1.4, 'rgba(30,20,6,.5)'); oval(c, px(p.x, p.z), py(p.z, p.h), s, s, '#fff8dc'); } c.globalAlpha = 1;
    const x = px(q.x, q.z), y = py(q.z, q.h), r = U / q.z * (q.m ? 0.34 : 0.3) * (1 + 0.07 * sin(T * 9)); c.save(); c.translate(x, y); if (!q.m) c.scale(1, 0.42); for (const [w, k] of [[6, 'rgba(26,16,4,.6)'], [3, col]]) { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = T * 1.6 + i * PI / 2; c.beginPath(); c.arc(0, 0, r, a, a + 1.05); c.stroke(); } } oval(c, 0, 0, 3.4, 3.4, col); c.restore();
  }

  // ======== Anzeigen ========
  function anzeige() {
    if (!el || !spiel) return; const q = (k, f) => { const e = el.querySelector(k); if (e) f(e); };
    q('.sfN', e => { e.textContent = spiel.kugel; }); for (const k of ['koeder', 'stein']) q('[data-sf="' + k + '"]', e => { e.classList.toggle('on', art === k); e.disabled = !(spiel[k] > 0); e.querySelector('.n').textContent = spiel[k]; e.setAttribute('aria-pressed', String(art === k)); });
    const G = spiel.gefangen(); q('.sfL', e => { [...e.children].forEach((s, i) => { const g = G[i], v = g == null ? '' : o.karten[g].src; if (s.dataset.v !== v) { s.dataset.v = v; s.innerHTML = v ? '<img alt="" src="' + v.replace(/"/g, '&quot;') + '">' : ''; s.style.setProperty('--rc', v ? RARE[o.karten[g].t] : ''); } }); });
  }
  function melde(k, d) {
    const m = d.m, X = m ? px(m.x, m.z) : 0, s = m ? U / m.z : 0;
    if (k === 'ab') { laub(m.x, m.z, 9); B.stoss.push({ x: m.x, z: m.z, t: T }); } else if (k === 'auf') { laub(m.x, m.z, 12, 1.1); staub(X, py(m.z), s, 5); B.stoss.push({ x: m.x, z: m.z, t: T }); }
    else if (k === 'daneben') { const x = px(d.x, d.z), y = py(d.z); laub(d.x, d.z, deckung(spiel.r(d.x, d.z), d.z) > 0.5 ? 14 : 3); staub(x, y, U / d.z, 8); ring(x, y, U / d.z * 0.6, '#fff2c8'); RI[RI.length - 1].f = 0.4; B.stoss.push({ x: d.x, z: d.z, t: T }); wort('Daneben', x, y - U / d.z * 0.8, '#e8e2d0', 0.75); }
    else if (k === 'koeder') { laub(d.x, d.z, 5); ring(px(d.x, d.z), py(d.z), U / d.z * 1.4, '#ffb86a', 0.8); RI[RI.length - 1].f = 0.4; }
    else if (k === 'iss') wort('Mampf!', X, py(m.z, KH + 0.2), '#ffd0a0', 0.7);
    else if (k === 'stein') { const x = px(d.x, d.z), y = py(d.z, d.h); bebt = 0.25; for (let i = 0; i < 12; i++) add({ k: 'zack', x, y, vx: (rnd() - 0.5) * s * 6, vy: (rnd() - 0.7) * s * 5, g: s * 6, z: s * 0.05, e: 0.5, c: i % 2 ? '#fff' : '#c4c0b8' }); ring(x, y, s * 0.8, '#ff6a3a'); wort('Wütend!', x, y - s * 0.7, '#ff7a4a', 0.85); zitter(30); }
    else if (k === 'treffer') { const x = px(d.x, d.z), y = py(d.z, d.h), w = { perfekt: ['Perfekt!', '#ffe14a', 1.25], super: ['Super!', '#8df0ff', 1.05], treffer: ['Getroffen!', '#ffffff', 0.85] }[d.wurf]; blitz = 0.5; ring(x, y, s * 1.3, '#fff6c8', 0.45, 8); sterne(x, y, s, d.wurf === 'perfekt' ? 16 : 8); wort(w[0], x, y - s * 0.9, w[1], w[2]); if (d.luft) wort('Im Sprung!', x, y - s * 0.9 - 34, '#ffb0f0', 0.85); zitter(d.wurf === 'perfekt' ? [30, 30, 50] : 30); }
    else if (k === 'zu') zitter(15); else if (k === 'wackel') { zitter(25); const y = py(d.z); setTimeout(() => el && staub(px(d.x, d.z), y, U / d.z * 0.6, 3), 160); }
    else if (k === 'gefangen') { const x = px(d.x, d.z), y = py(d.z, 0.25); sterne(x, y, U / d.z * 1.3, 26, ['#fff3a8', '#ffd23a', '#ffffff', RARE[m.tier]]); ring(x, y, U / d.z * 2, '#ffe07a', 0.7, 9); ring(x, y, U / d.z * 1.2, '#ffffff', 0.5, 5); wort('Gefangen!', x, y - U / d.z * 1.1, '#ffe14a', 1.3, 1.3); zitter([40, 40, 90]); setTimeout(() => anzeige(), 1000); }
    else if (k === 'frei') { const x = px(d.x, d.z), y = py(d.z, 0.4); bebt = 0.35; blitz = 0.35; ring(x, y, U / d.z * 1.2, '#ffffff', 0.4, 7); staub(x, y, U / d.z * 1.4, 14); wort(d.n > 1 ? 'Ganz knapp!' : 'Ausgebrochen!', x, y - U / d.z * 1.2, '#ffb08a', 1); zitter([60, 30, 60]); }
    else if (k === 'flieht') wort('Es flieht!', X, py(m.z, KH + 0.3), '#ffffff', 0.75); else if (k === 'zahn') { const x = px(d.x, d.z), y = py(d.z, 0.3); sterne(x, y, U * 0.9, 20); ring(x, y, U, '#ffd84a', 0.7, 7); wort('Goldzähne gefunden!', x, y - 40, '#ffe14a', 0.95, 1.7); zitter([20, 30, 40]); }
    else if (k === 'ende') { modus = 'aus'; endT = 0; ziel = null; el.classList.add('aus'); wort(d.warum === 'zeit' ? 'Pling! Zeit um!' : d.warum === 'kugel' ? 'Keine Safaribälle mehr!' : 'Alles ruhig im Gras', W / 2, HH * 0.42, '#ffe9a8', 1.05, 1.9); zitter([80, 60, 80]); }
    o.melde(k, d); anzeige();
  }

  // ======== Schleife ========
  function bild(dt, echt) {
    const g = spiel.fang, zoom = g && g.ph !== 'ende' ? 1.45 + (g.ph === 'wackel' ? 0.16 * min(1, (g.i + g.t / PH.wackel) / 2) : 0) : 1, ge = 1 - Math.exp(-dt * (zoom > 1 ? 4.2 : 6)); if (!ruhig) { cam.z += (zoom - cam.z) * ge; cam.b += ((zoom > 1 ? 1 : 0) - cam.b) * ge; if (g) { cam.x += (px(g.x, g.z) - cam.x) * ge * 1.6; cam.y += (py(g.z, 0.5) - cam.y) * ge * 1.6; } }
    const z = cam.z, ax = zw(W / 2, cam.x, cl((z - 1) * 3)), ay = zw(HH / 2, cam.y, cl((z - 1) * 3)); bebt = max(0, bebt - dt); const bb = ruhig ? 0 : bebt * 16, ox = (rnd() - 0.5) * bb, oy = (rnd() - 0.5) * bb, tx = cl(ax - ax * z, W - W * z, 0) + ox, ty = cl(ay - ay * z, HH - HH * z, 0) + oy;
    const tz = modus === 'tor' ? 1 : modus === 'auf' ? 1 + 0.14 * (1 - weich(torT / 1.5)) : 1; M0 = [Q * z * tz, 0, 0, Q * z * tz, Q * (tx - W * (tz - 1) / 2), Q * (ty - HH * 0.45 * (tz - 1))]; c.setTransform(...M0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'low'; c.drawImage(B.bg, 0, 0, W, HH);
    { const PX = W * 0.27, PY = HH * 0.383, RX = min(W * 0.42, HH * 0.3) * 0.8, RY = HH * 0.02; for (let i = 0; i < 12; i++) { const q = (T * (0.12 + h1(i, 1) * 0.1) + h1(i, 2)) % 1, x = PX + (h1(i, 3) - 0.5) * 2 * RX * 0.8, y = PY + (h1(i, 4) - 0.5) * 2 * RY; c.globalAlpha = sin(q * PI) * 0.75; c.strokeStyle = '#fffbe0'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x - 5 - i % 3 * 3 + q * 5, y); c.lineTo(x + 5 + i % 3 * 3 + q * 5, y); c.stroke(); } c.globalAlpha = 1; }
    // von hinten nach vorn: Gras hinter der Karte, Karten und Kugeln, Gras davor
    const D = []; for (const R of B.gras) { D.push([R.z + 0.075, () => malReihe(R, false, T)]); D.push([R.z - 0.07, () => malReihe(R, true, T)]); }
    if (modus !== 'tor') { for (const m of spiel.aktiv()) if (m.st !== 'ball') D.push([m.z, () => malMon(m)]); if (g) D.push([g.z - (g.ph === 'sog' ? 0.02 : 0.1), () => malFang(g)]);
      const f = spiel.flug; if (f) D.push([f.z, () => { const s = U / f.z, x = px(f.x, f.z), y = py(f.z, f.h); mist(c, x, py(f.z) + 1, s * 0.2, s * 0.06, '#2a2408', 0.5); if (!ruhig) add({ k: 'licht', x, y, z: s * 0.17, e: 0.22, c: '#fff0b8' }); malDing(f.art, x, y, s * (f.art === 'kugel' ? 0.46 : 0.4), f.t * 17); }]);
      const k = spiel.lock; if (k) D.push([k.z - 0.09, () => { const s = U / k.z, n = 1 - cl((k.t - 5.4) / 1.6); c.globalAlpha = n; malDing('koeder', px(k.x, k.z), py(k.z, 0.14), s * 0.46, 0); c.globalAlpha = 1; }]);
      const Z = spiel.zahn; if (Z?.da) D.push([Z.z - 0.08, () => { const s = U / Z.z, x = px(Z.r * spiel.halb(Z.z), Z.z), y = py(Z.z, 0.3), p = 0.5 + 0.5 * sin(T * 6); glow(c, x, y, s * (0.5 + p * 0.25), '#ffd23a', 0.9); c.save(); c.translate(x, y); c.rotate(sin(T * 2) * 0.2); c.fillStyle = '#c98a10'; c.beginPath(); c.roundRect(-s * 0.17, -s * 0.08, s * 0.34, s * 0.13, s * 0.05); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#ffe68a' : '#fff6cc'; c.beginPath(); c.roundRect(-s * 0.15 + i * s * 0.076, -s * 0.05, s * 0.068, s * 0.11, s * 0.02); c.fill(); } c.restore(); if (rnd() < 0.2) add({ k: 'stern', x: x + (rnd() - 0.5) * s * 0.5, y: y - rnd() * s * 0.3, vy: -30, z: s * 0.07, e: 0.5, c: '#fff3a8' }); }]); }
    D.sort((a, b) => b[0] - a[0]); for (const [, f] of D) { f(); c.globalAlpha = 1; }
    for (const [x, s, i, f] of [[-0.02, 1.25, 0, 1], [0.15, 0.95, 2, 1], [1.01, 1.3, 1, -1], [0.86, 0.9, 3, -1]]) { const b = B.gras[0].v[i]; c.save(); c.translate(W * x, HH + U * 0.1); c.rotate(sin(T * 1.1 + i) * 0.03); c.scale(s * f, s); c.drawImage(b.cv, -b.w / 2, -b.h, b.w, b.h + b.fu); c.restore(); } // Halme ganz vorn in den Ecken
    if (!ruhig && rnd() < 0.09) add({ k: 'licht', x: rnd() * W, y: HOR + rnd() * HC, vx: 8 + rnd() * 14, vy: -6 - rnd() * 8, d: 0, z: 3 + rnd() * 3, e: 3, c: '#fff2b0' });
    teilchen(dt);
    if (cam.b > 0.01) { c.setTransform(Q, 0, 0, Q, 0, 0); c.fillStyle = rad(c, W / 2, HH / 2, HH * 0.16, W / 2, HH / 2, HH * 0.62, [0, 'rgba(20,12,2,0)'], [1, 'rgba(20,12,2,' + 0.74 * cam.b + ')']); c.fillRect(0, 0, W, HH); }
    c.setTransform(Q, 0, 0, Q, 0, 0); if (modus === 'tor' || modus === 'auf') tor(modus === 'tor' ? 0 : cl(torT / 1.5)); 
    if (modus === 'spiel') { if (ziel?.da && !spiel.fang && !spiel.flug) malZiel(); if (!spiel.flug && !spiel.fang && spiel[art] > 0) { const [x, y] = RUH(), d = min(U * 0.66, 92), zu = cl((T - (B.ruhT || 0)) * 4), wy = ziel ? cl((ziel.y - y) * 0.06, -26, 0) : sin(T * 2.4) * 3; mist(c, x, y + d * 0.52, d * 0.6, d * 0.14, '#1c1604', 0.75); malDing(art, x + (ziel ? (ziel.x - x) * 0.05 : 0), y + wy + (1 - zu) * 90, d, art === 'kugel' ? (ziel?.da ? -0.5 : 0) : 0); if (hint && !ziel && !o.auto()) { const q = T * 0.7 % 1; c.globalAlpha = sin(q * PI); c.strokeStyle = '#fff8dc'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const yy = y - d * 0.75 - i * 17 - weich(q) * 34; c.globalAlpha = sin(q * PI) * (1 - i * 0.26); c.beginPath(); c.moveTo(x - 13, yy + 8); c.lineTo(x, yy - 4); c.lineTo(x + 13, yy + 8); c.stroke(); } c.globalAlpha = 1; } } else B.ruhT = T; }
    if (blitz > 0) { blitz = max(0, blitz - dt * 2.6); if (!ruhig) { c.fillStyle = 'rgba(255,250,224,' + blitz * 0.8 + ')'; c.fillRect(0, 0, W, HH); } }
    worte(dt);
  }
  let zeitV = '';
  function runde(now) {
    if (!el) return; raf = requestAnimationFrame(runde); const echt = (now - letzt) / 1000 || 0, dt = min(0.05, echt); letzt = now; if (pausiert || document.hidden) return; if (echt > 0.03) langsam++; else langsam = max(0, langsam - 1); weiter(dt);
  }
  function weiter(dt) {
    T += dt; if (B.auf.length < AUF) B.auf.push(aufBild(B.auf.length, round(80 * Q))); // eins je Bild, während das Tor zu sehen ist
    if (B.stoss.length > 20) B.stoss.splice(0, 10);
    if (modus === 'auf') { torT += dt; if (torT > 1.15 && !el.classList.contains('spielt')) el.classList.add('spielt'); if (torT > 1.5) { modus = 'spiel'; } }
    if (modus === 'spiel') { if (o.auto()) { const w = spiel.pilot(dt, o.streu ?? 0.2); if (w) { art = w.art; spiel.wirf(w.art, w.x, w.h, w.z); art = 'kugel'; anzeige(); } } spiel.schritt(dt); const v = (spiel.zeit / S.ZEIT).toFixed(3); if (v !== zeitV) { zeitV = v; const e = el.querySelector('.sfZ i'); if (e) { e.style.transform = 'scaleX(' + v + ')'; e.classList.toggle('knapp', spiel.zeit < 12); } } }
    if (modus === 'aus') { endT += dt; if (endT > (ruhig ? 1 : 2)) { modus = 'fertig'; const s = spiel; o.fertig(s); if (!el) return; } }
    bild(dt);
  }
  function auf(e, opt) {
    if (el === e && o) return; zu(); el = e; o = { auto: () => false, melde() { }, fertig() { }, ...opt }; ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; modus = 'tor'; torT = T = endT = 0; art = 'kugel'; hint = true; ziel = null; L = []; TXT = []; RI = []; cam = { z: 1, x: 0, y: 0, b: 0 }; zeitV = ''; blitz = bebt = 0; pausiert = false; langsam = 0;
    el.className = ''; el.hidden = false; el.innerHTML = '<canvas aria-label="Safari-Zone"></canvas><div class="sfT"><span class="sfZ" role="img" aria-label="Zeit"><i></i></span><span class="sfL">' + '<i></i>'.repeat(o.stand.mons.length) + '</span></div><button class="sfX" data-sf="ende">Beenden</button>' +
      '<div class="sfB"><button class="slot sfD" data-sf="koeder" aria-pressed="false"><span class="p"></span><span class="n"></span><b>Köder</b></button><span class="sfN" aria-label="Safaribälle"></span><button class="slot sfD" data-sf="stein" aria-pressed="false"><span class="p"></span><span class="n"></span><b>Stein</b></button></div><button class="sfKI" data-sf="ki">KI spielt · Überspringen</button>';
    cv = el.querySelector('canvas'); c = cv.getContext('2d'); masse(); spiel = new S.Spiel({ ...o.stand, breit: W / 2 / U, melde }); for (const k of o.karten) if (!k.im && k.src) { k.im = new Image(); k.im.src = k.src; }
    B = { bg: kulisse(), gras: graeser(), kugel: kugeln(round(96 * Q)), auf: [], koeder: koederBild(4 * Q), stein: steinBild(4 * Q), tor: torBild(), stoss: [] };
    for (const [k, b] of [['koeder', B.koeder], ['stein', B.stein]]) el.querySelector('[data-sf="' + k + '"] .p').append(b.cv);
    el.onclick = ev => { const b = ev.target.closest('[data-sf]'); if (!b) return; const k = b.dataset.sf; if (k === 'ende') { if (modus === 'spiel' && !spiel.fang) { spiel.ende = true; modus = 'aus'; endT = 1.4; el.classList.add('aus'); } } else if (k === 'ki') { spiel.melde = () => { }; spiel.schnell(o.streu ?? 0.2); modus = 'aus'; endT = 9; } else if (modus === 'spiel') { art = art === k ? 'kugel' : k; anzeige(); } };
    griff(); anzeige(); letzt = performance.now(); raf = requestAnimationFrame(runde);
  }
  let gr = 0; addEventListener('resize', () => { if (!el) return; clearTimeout(gr); gr = setTimeout(() => { if (!el || (el.clientWidth === W && el.clientHeight === HH)) return; masse(); spiel.breit = W / 2 / U; for (const k of o.karten) k.cv = null; Object.assign(B, { bg: kulisse(), gras: graeser(), tor: torBild() }); }, 200); });
  const los = () => { if (!el || modus !== 'tor') return false; modus = 'auf'; torT = ruhig ? 1.1 : 0; el.classList.add('offen'); if (o.still && o.still()) { modus = 'aus'; spiel.melde = () => { }; spiel.schnell(o.streu ?? 0.2); endT = 9; } el.classList.toggle('ki', !!o.auto()); for (let i = 0; i < 16; i++) add({ k: 'rauch', x: W * (0.2 + rnd() * 0.6), y: HH * 0.7, vx: (rnd() - 0.5) * 90, vy: -20, d: 1, z: 22, e: 1, c: '#e8cc94' }); return true; };
  function zu() { cancelAnimationFrame(raf); if (el) { el.hidden = true; el.className = ''; el.innerHTML = ''; el.onclick = null; } el = cv = c = o = spiel = B = ziel = null; L = []; }
  Object.defineProperties(S, { an: { get: () => !!el }, modus: { get: () => el ? modus : '' }, spiel: { get: () => spiel } }); // Object.assign würde nur den Wert beim Laden kopieren
  Object.assign(S, { auf, los, zu, _: { weiter, halt: v => { pausiert = v; }, ort: (x, h, z) => [px(x, z), py(z, h)], ruh: RUH, FAKT } });
})(typeof self !== 'undefined' ? self : this);
