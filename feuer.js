// Gemaltes Feuer (v657): Flammen, Feuerbänder, Explosionen und Glutringe werden beim Laden einmal Punkt für Punkt gerechnet und danach nur noch als Bilder gezeichnet.
// Stil (Jans Wahl): feine, wirbelnde Strähnen von dunkelrot bis hellgelb, viele Funken, glühende Kreise am Boden, kein Rauch. Als Anregung diente die Vorschau von „RIFTCHISEL“ auf itch.io, alles hier ist selbst gerechnet.
// Solange die Bilder noch nicht fertig sind (kurz nach dem Start), zeichnet attack-fx.js die einfache Fassung.
(function (root) {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, fr = v => v - Math.floor(v), ease = q => 1 - (1 - q) * (1 - q);
  const h1 = (i, s = 0) => fr(sin(i * 127.1 + s * 311.7) * 43758.5453), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // Rauschen, das sich in x nach px und in y nach py Feldern wiederholt
  const TAB = new Float32Array(4096); for (let i = 0; i < 4096; i++) TAB[i] = h1(i, 0.7);
  const at = (x, y, s) => TAB[(x * 73 + y * 179 + s * 37 + ((x * y) & 63) * 13) & 4095], md = (a, n) => ((a % n) + n) % n;
  function noise(x, y, px, py, s) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x0 = md(X, px), x1 = md(X + 1, px), y0 = md(Y, py), y1 = md(Y + 1, py), p = at(x0, y0, s), q = at(x1, y0, s), r = at(x0, y1, s), w = at(x1, y1, s); return p + (q - p) * a + (r - p + (p - q - r + w) * a) * b; }
  const fbm = (x, y, px, py, s) => noise(x, y, px, py, s) * 0.62 + noise(x * 2, y * 2, px * 2, py * 2, s + 5) * 0.38;
  const ridge = v => 1 - abs(v * 2 - 1); // Grate: daraus werden die feinen Strähnen

  // Hitze 0–1 → Farbe
  const STOPS = [[0, 62, 6, 18], [0.16, 128, 12, 18], [0.34, 212, 38, 16], [0.52, 250, 98, 20], [0.7, 255, 168, 42], [0.86, 255, 222, 98], [1, 255, 250, 214]], LUT = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const h0 = i / 255, h = h0 * 0.55 + Math.round(h0 * 8) / 8 * 0.45; let k = 1; while (k < 6 && STOPS[k][0] < h) k++; const a = STOPS[k - 1], b = STOPS[k], u = cl((h - a[0]) / (b[0] - a[0])); for (let c = 0; c < 3; c++) LUT[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * u; }

  const FW = 72, FH = 120, FN = 14, FV = 3, SW = 256, SH = 44, SA = 6, BS = 132, BN = 18, RS = 200;
  let flames, strip, booms, disc, ready = false;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function bake(c, ox, oy, w, h, f) { const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const q = f(x, y); if (q <= 0) continue; const k = Math.min(255, q * 255 | 0) * 3; d[i] = LUT[k]; d[i + 1] = LUT[k + 1]; d[i + 2] = LUT[k + 2]; d[i + 3] = 255 * Math.min(1, q * 9); } g.putImageData(im, ox, oy); }

  // Flamme: Fuß unten in der Mitte, Strähnen drehen sich nach oben und reißen ab
  const flamePix = (vr, k) => { const ph = k / FN, s = vr * 11; return (px, py) => {
    const v = 1 - (py + 0.5) / FH, u = (px + 0.5) / FW * 2 - 1, up = 1.12 * v - 0.06; if (up > 1) return 0;
    const y = Math.max(0, up), cx = 0.26 * sin(y * 4.6 - ph * TAU + vr * 2.1) * y + 0.13 * sin(y * 9 - ph * TAU * 2 + vr) * y, x = u - cx, W = 0.5 * Math.pow(1 - y, 0.55) * (0.5 + 0.8 * sin(Math.min(1, y * 1.25 + 0.2) * Math.PI));
    const e = abs(x) / Math.max(0.03, W); if (e > 2.2) return 0;
    const wx = (fbm(u * 1.6 + 4, y * 3 - ph * 4, 64, 4, s) - 0.5) * 1.1, n = ridge(fbm(x * 3.6 + wx * (0.5 + y) + 8, y * 1.9 - ph * 4, 64, 4, s + 20));
    let q = (1 - e) * 0.62 + (n - 0.6) * (1.15 + 0.9 * y) + 0.3 - y * 0.3 + (0.16 - abs(y - 0.16)) * 0.6 * (1 - e); const f = 0.1 - up; if (f > 0) q -= f * f * 38 + abs(x) * f * 5; q -= ss(0.75, 1, abs(u)) * 1.2 + e * e * y * 0.35;
    return q < 0.05 ? 0 : cl(q * 0.95);
  }; };
  // Feuerband: läuft in x endlos, sechs Zeilen von heiß bis fast verglüht
  const stripPix = age => (px, py) => { const x = px / SW, e = (py + 0.5) / SH * 2 - 1, w = (fbm(x * 8, e * 1.2 + 9, 8, 64, 3) - 0.5) * 0.9, n = ridge(fbm(x * 5, e * 3.4 + w + 20, 5, 64, 31)), m = ridge(noise(x * 14, e * 4 + w * 2 + 40, 14, 64, 47)); const a = age / (SA - 1), q = (1 - Math.pow(abs(e), 1.5)) * (0.86 - a * 0.4) + (n - 0.62) * (1.05 + 0.75 * a) + (m - 0.5) * 0.36 - a * 0.26 - (abs(e) > 0.86 ? (abs(e) - 0.86) * 5 : 0); return q < 0.06 ? 0 : cl(q); };
  // Explosion: Feuer schießt wirbelnd nach außen, kühlt ab und zerfasert
  const boomPix = k => { const p = (k + 0.5) / BN, R = 0.34 + 0.62 * ease(p), c = 1 - p; return (px, py) => {
    const X = (px + 0.5) / BS * 2 - 1, Y = (py + 0.5) / BS * 2 - 1, r = Math.hypot(X, Y); if (r > 0.99) return 0; const th = Math.atan2(Y, X), tw = th + r * 1.5 + p * 0.7, a = fr(tw / TAU + 1);
    const w = fbm(a * 7, r * 2.4 - p * 1.4 + 6, 7, 64, 61) - 0.5, n = ridge(fbm(a * 12 + w * 2, r * 1.9 - p * 2.2 + 12, 12, 64, 71)), l = R * (0.62 + 0.55 * noise(a * 11, 3 + p, 11, 64, 83));
    let q = (1 - r / l) * (1.25 - p * 0.6) + (n - 0.58) * (0.95 + 1.15 * p) + 0.4 * c - Math.pow(p, 1.5) * 0.52 - Math.max(0, p - 0.25) * 1.1 * Math.max(0, 1 - r / (R * 0.8)); q -= ss(0.86, 0.99, r) * 1.5;
    return q < 0.06 ? 0 : cl(q);
  }; };
  // Glutring am Boden: gewundene Bögen
  const discPix = (px, py) => { const X = (px + 0.5) / RS * 2 - 1, Y = (py + 0.5) / RS * 2 - 1, r = Math.hypot(X, Y); if (r > 0.99 || r < 0.2) return 0; const a = fr((Math.atan2(Y, X) - r * 1.9) / TAU + 2), w = noise(a * 5, r * 3, 5, 64, 91) - 0.5, n = ridge(fbm(a * 3, r * 11 + w * 2, 3, 64, 97)); const q = (n - 0.72) * 2.6 + 0.3 * (1 - abs(r - 0.68) / 0.32) - ss(0.8, 0.99, r) * 1.1 - ss(0.5, 0.2, r) * 1; return q < 0.05 ? 0 : cl(q * 0.85); };

  if (typeof document !== 'undefined') { // in kleinen Häppchen rechnen, damit beim Start nichts hakt
    const jobs = []; flames = cv(FW * FN, FH * FV); strip = cv(SW * 2, SH * SA); booms = cv(BS * 6, BS * 3); disc = cv(RS, RS);
    for (let v = 0; v < FV; v++) for (let k = 0; k < FN; k++) jobs.push(() => bake(flames, k * FW, v * FH, FW, FH, flamePix(v, k)));
    for (let a = 0; a < SA; a++) jobs.push(() => { bake(strip, 0, a * SH, SW, SH, stripPix(a)); strip.getContext('2d').drawImage(strip, 0, a * SH, SW, SH, SW, a * SH, SW, SH); });
    for (let k = 0; k < BN; k++) jobs.push(() => bake(booms, k % 6 * BS, Math.floor(k / 6) * BS, BS, BS, boomPix(k)));
    jobs.push(() => bake(disc, 0, 0, RS, RS, discPix));
    const go = () => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 6) jobs.shift()(); if (jobs.length) setTimeout(go, 12); else ready = true; }; setTimeout(go, 60);
  }

  const soft = (g, fn) => { const s = g.imageSmoothingEnabled; g.save(); g.imageSmoothingEnabled = true; fn(); g.restore(); g.imageSmoothingEnabled = s; };
  const T = () => performance.now() / 1000;
  // Flammenzunge: Fuß bei x|y, Höhe h, halbe Breite w, Spitze um sw versetzt
  function flame(g, x, y, h, w, sw, sd = x * 0.31 + y * 0.17 + w) {
    const n = Math.floor(abs(sd) * 7.3), k = Math.floor(T() * 19 + n * 5) % FN, v = n % FV, H = h * 1.16, W = Math.max(w * 5, h * 0.46);
    soft(g, () => { g.transform((n >> 2) & 1 ? -1 : 1, 0, -sw / h, 1, x, y); g.drawImage(flames, k * FW, v * FH, FW, FH, -W / 2, -H * 0.97, W, H); });
  }
  // Feuerband entlang pts ([x, y]…): w(u) = halbe Breite, age(u) = 0 heiß bis 1 verglüht, v = Fließtempo
  function band(g, pts, w, age, v = 1, ph = 0) {
    const n = pts.length - 1; if (n < 1) return; let s = 0; const t = T() * 190 * v + ph * 71;
    soft(g, () => { const m = g.getTransform(); for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i], dx = pts[i + 1][0] - x0, dy = pts[i + 1][1] - y0, L = Math.hypot(dx, dy); if (L < 0.05) continue; const u = (i + 0.5) / n, b = w(u) * 2.5; if (b < 0.3) { s += L; continue; }
      const a = cl(Math.round(age(u) * (SA - 1)), 0, SA - 1), q = Math.min(SW - 2, L * 4), sx = md(s * 4 - t, SW), z = 1 + Math.min(0.6, 0.7 / L + b * 0.02), nx = -dy / L * b, ny = dx / L * b;
      g.setTransform(m); g.transform(dx * z, dy * z, nx, ny, x0, y0); g.drawImage(strip, sx, a * SH + 0.5, q, SH - 1, 0, -0.5, 1, 1); s += L; } });
  }
  function boom(g, x, y, rx, ry, p, rot = 0) { const k = cl(Math.floor(p * BN), 0, BN - 1); soft(g, () => { g.translate(x, y); g.scale(1, ry / rx); g.rotate(rot); g.drawImage(booms, k % 6 * BS, Math.floor(k / 6) * BS, BS, BS, -rx, -rx, rx * 2, rx * 2); }); }
  function floor(g, x, y, r, a, rot, k = 0.58) { if (a <= 0.02) return; soft(g, () => { g.globalAlpha *= cl(a); g.translate(x, y); g.scale(1, k); g.rotate(rot); g.drawImage(disc, -r, -r, r * 2, r * 2); }); }
  // Funken: kurze glühende Striche, fliegen von der Mitte nach außen und oben (p = 0–1)
  function sparks(g, x, y, r, p, n, sd = 0, up = 1, ky = 0.7) {
    g.save(); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const d = h1(i, sd + 3) * 0.25, f = cl((p - d) / (0.55 + 0.4 * h1(i, sd + 5))); if (f <= 0 || f >= 1) continue; const a = i * 2.4 + sd, R = q => r * (0.25 + (0.7 + 0.9 * h1(i, sd + 7)) * ease(q)), P = q => [x + cos(a + q * 0.7) * R(q), y + sin(a + q * 0.7) * R(q) * ky - q * q * r * up * 0.9], A = P(f), B = P(Math.max(0, f - 0.07)), s = (0.5 + 0.7 * h1(i, sd + 9)) * (1 - f * 0.6);
      for (const [c, k] of [['#e8380f', 2.1], [f < 0.6 ? '#fff0b0' : '#ffb040', 1]]) { g.strokeStyle = c; g.lineWidth = s * k; g.beginPath(); g.moveTo(B[0], B[1]); g.lineTo(A[0], A[1]); g.stroke(); } } g.restore();
  }
  root.Feuer = { get ready() { return ready; }, flame, band, boom, floor, sparks, sheets: () => [flames, strip, booms, disc] };
})(typeof self !== 'undefined' ? self : this);
