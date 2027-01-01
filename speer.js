/* Speersäule (Event für Sinnoh, Jan, 31.12.2026): Tempelruine über den Wolken, dahinter der Zeitstrudel mit Dialgas Uhr. Regeln stehen in cardlocke.js (speerWahl, speerHole).
   Speer.szene(canvas, Bühne, ganz) malt den bewegten Hintergrund, ohne Bühne hört er auf. ganz: Säulen stehen wieder. Speer.zurueck(ms) dreht die Zeit zurück: Die Uhr rast rückwärts, die Säulen bauen sich auf.
   Speer.scherben() = Bruchstücke der Karte für clSpeerIntro (app.js) */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, { sin, cos, min, max, abs, hypot, round, pow, floor } = Math, cl = v => max(0, min(1, v)), weich = v => (v = cl(v), v * v * (3 - 2 * v));
  const zufall = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const blatt = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, round(w)); c.height = max(1, round(h)); return c; };
  const mix = (a, b, t) => 'rgb(' + [1, 3, 5].map(i => round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)).join() + ')';
  const verlauf = (v, L) => { for (const [o, f] of L) v.addColorStop(o, f); return v; };

  // 3 mal 4 Felder mit verschobenen Ecken, jedes schräg geteilt. Start: spiralig nach außen geflogen, außen liegende kommen später zurück
  function scherben(rnd = Math.random) {
    const X = 3, Y = 4, P = Array.from({ length: Y + 1 }, (_, j) => Array.from({ length: X + 1 }, (_, i) => [i / X * 100 + (i % X ? (rnd() - 0.5) * 18 : 0), j / Y * 100 + (j % Y ? (rnd() - 0.5) * 13 : 0)])), L = [];
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
      const [a, b, c, d] = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
      for (const T of rnd() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
        const mx = (T[0][0] + T[1][0] + T[2][0]) / 3, my = (T[0][1] + T[1][1] + T[2][1]) / 3, w = Math.atan2(my - 50, (mx - 50) * 0.72) + 0.9 + rnd() * 0.5, r = 0.62 + rnd() * 0.5, pz = p => p.map(v => v.toFixed(1) + '%').join(' ');
        L.push({ p: T.map(pz).join(), o: pz([mx, my]), dx: (cos(w) * r).toFixed(3), dy: (sin(w) * r).toFixed(3), dr: round(160 + rnd() * 260), d: (0.15 + hypot(mx - 50, my - 50) / 70 * 0.45 + rnd() * 0.12).toFixed(2) });
      }
    }
    return L;
  }
  const api = { scherben };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---- Gemalte Lagen ----
  // Maße: vz = Horizont, Punkt (X, Y, Z) → Bild. Boden Y = 0, Z = Entfernung
  function raum(W, H, wide, cx) { const u = wide ? H * 1.05 : min(W, H * 0.62), hz = H * (wide ? 0.56 : 0.405), e = (H - hz) * 2; return { W, H, u, hz, cx, x: (X, Z) => cx + X * u / Z, y: (Y, Z) => hz + (e - Y * u) / Z }; }

  function himmel(R, D) {
    const { W, H, hz, cx } = R, c = blatt(W * D, H * D), g = c.getContext('2d'), z = zufall(483), M = max(W, H * 0.5); g.scale(D, D);
    g.fillStyle = verlauf(g.createLinearGradient(0, 0, 0, hz * 1.12), [[0, '#050720'], [0.3, '#0f1c56'], [0.6, '#2a4a9c'], [0.8, '#5668b8'], [0.93, '#b98fc0'], [1, '#f0b7a6']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) { const y = pow(z(), 1.5) * hz * 0.85, r = 0.35 + z() * z() * 1.2; g.globalAlpha = (0.3 + 0.7 * z()) * (1 - y / hz); g.fillStyle = z() < 0.75 ? '#e8f2ff' : '#ffe6b8'; g.beginPath(); g.arc(z() * W, y, r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    { const q = 3, k = blatt(W / q, H / q), m = k.getContext('2d'); m.scale(1 / q, 1 / q); // Wolkenschleier, klein gemalt und weich vergrößert
      for (let i = 0; i < 130; i++) { const y = hz * (0.35 + 0.62 * z()), x = z() * W, r = M * (0.05 + 0.1 * z()), a = 0.1 * (0.3 + y / hz), f = y > hz * 0.8 ? '255,214,214' : '150,180,255'; m.save(); m.translate(x, y); m.scale(2.4, 0.42); m.fillStyle = verlauf(m.createRadialGradient(0, 0, 0, 0, 0, r), [[0, 'rgba(' + f + ',' + a + ')'], [1, 'rgba(' + f + ',0)']]); m.fillRect(-r, -r, r * 2, r * 2); m.restore(); }
      g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, W, H); }
    // Gipfel: zwei Ketten, Schnee auf der Seite des Strudels
    for (const [hoch, f1, f2, s, a] of [[0.1, '#8d9ad8', '#c3b2dc', 3, 0.75], [0.14, '#4c62b0', '#8f93cc', 8, 1]]) {
      const y0 = hz + H * 0.03, n = wideN(W, M), P = Array.from({ length: n + 1 }, (_, i) => [i / n * W * 1.1 - W * 0.05, y0 - H * hoch * (i % 2 ? 0.45 + 0.55 * zufall(s * 97 + i)() : 0.12 + 0.2 * zufall(s * 31 + i)())]);
      g.globalAlpha = a; g.fillStyle = verlauf(g.createLinearGradient(0, hz - H * hoch, 0, y0), [[0, f1], [1, f2]]); g.beginPath(); g.moveTo(-9, y0 + 9); for (const p of P) g.lineTo(...p); g.lineTo(W + 9, y0 + 9); g.fill();
      for (let i = 1; i < n; i += 2) { const [px, py] = P[i], h = y0 - py, li = px < cx ? P[i + 1] : P[i - 1], q = zufall(i * 7 + s), t = 0.5, ex = px + (li[0] - px) * t, ey = py + (li[1] - py) * t; g.fillStyle = 'rgba(240,248,255,.88)'; g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); for (let k = 3; k >= 0; k--) { const u = k / 4; g.lineTo(px + (ex - px) * u + (px < cx ? -1 : 1) * h * 0.05 * (k % 2), py + (ey - py) * u + h * (0.12 + 0.12 * q())); } g.fill(); }
    } g.globalAlpha = 1;
    // Wolkenmeer unter dem Gipfel
    for (let i = 0; i < 150; i++) { const q = i / 150, y = hz + H * (0.012 + q * 0.12), r = M * (0.03 + 0.07 * z()) * (0.6 + q), x = z() * W; g.save(); g.translate(x, y); g.scale(2, 0.5); g.fillStyle = verlauf(g.createRadialGradient(0, -r * 0.5, 0, 0, 0, r), [[0, 'rgba(222,206,236,.5)'], [0.45, 'rgba(160,164,226,.36)'], [1, 'rgba(120,140,215,0)']]); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
    return c;
  }
  const wideN = (W, M) => 2 * round(5 * max(1, W / M * 1.1));

  function tempel(R, D, ganz) { // Boden, Stufen und Säulen, durchsichtig über dem Himmel. ganz: nichts ist zerbrochen
    const { W, H, u, hz, cx } = R, c = blatt(W * D, H * D), g = c.getContext('2d'), z = zufall(97); g.scale(D, D);
    const vier = (X0, X1, Z0, Z1, Y = 0) => { g.beginPath(); g.moveTo(R.x(X0, Z0), R.y(Y, Z0)); g.lineTo(R.x(X1, Z0), R.y(Y, Z0)); g.lineTo(R.x(X1, Z1), R.y(Y, Z1)); g.lineTo(R.x(X0, Z1), R.y(Y, Z1)); g.closePath(); };
    const weit = 11, br = max(2.6, W / u * 2.4), T = 0.62; // Platten, hinten heller vom Dunst
    vier(-br * 1.3, br * 1.3, 1.5, weit); g.fillStyle = '#232f63'; g.fill();
    for (let Z = weit, i = 0; Z > 1.6; i++) { const Zn = max(1.5, Z - (0.35 + Z * 0.085)), n = Math.ceil(br * 1.3 / T); for (let k = -n; k < n; k++) { const X = (k + (i % 2) * 0.5) * T, d = cl((Z - 1.6) / 9), f = z(), l = 0.0028 * Z; if (R.x(X, Zn) > W + 40 && R.x(X, Z) > W + 40 || R.x(X + T, Zn) < -40 && R.x(X + T, Z) < -40) continue;
        vier(X + l, X + T - l, Zn + l * 1.6, Z - l * 0.6); g.fillStyle = mix(f < 0.33 ? '#39488a' : f < 0.7 ? '#44559a' : '#4f62a8', '#b3b6e4', d * 0.72); g.fill();
        if (!ganz && f > 0.72) { const a = R.x(X + T * 0.2, Z), b = R.y(0, Z), q = R.x(X + T * 0.75, Zn), w = R.y(0, Zn); g.strokeStyle = 'rgba(14,18,52,.55)'; g.lineWidth = max(0.5, u * 0.006 / Z * 3); g.beginPath(); g.moveTo(a, b); g.lineTo(a + (q - a) * 0.35 + (z() - 0.5) * 8, b + (w - b) * 0.45); g.lineTo(a + (q - a) * 0.6, b + (w - b) * 0.6); g.lineTo(q, w); g.stroke(); }
        g.strokeStyle = 'rgba(210,228,255,' + 0.16 * (1 - d * 0.5) + ')'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(R.x(X + l, Z), R.y(0, Z - l)); g.lineTo(R.x(X + T - l, Z), R.y(0, Z - l)); g.stroke(); } Z = Zn; }
    // Licht des Strudels auf dem Boden
    g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(cx, R.y(0, 9)); g.scale(1, 0.9); g.fillStyle = verlauf(g.createRadialGradient(0, 0, 0, 0, 0, u * 0.95), [[0, 'rgba(190,225,255,.5)'], [0.3, 'rgba(110,170,255,.32)'], [1, 'rgba(60,110,240,0)']]); g.fillRect(-W * 2, -H, W * 4, H * 3); g.restore();
    // Stufen zum Altar
    for (let i = 0; i < 3; i++) { const B = 1.75 - i * 0.32, Z = 9.4 + i * 0.35, Y = 0.16 * i, x0 = R.x(-B, Z), x1 = R.x(B, Z), y1 = R.y(Y, Z), y0 = R.y(Y + 0.16, Z), yh = R.y(Y + 0.16, Z + 1.2); g.fillStyle = '#c9d6f8'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(R.x(B, Z + 1.2), yh); g.lineTo(R.x(-B, Z + 1.2), yh); g.fill(); g.fillStyle = verlauf(g.createLinearGradient(x0, 0, x1, 0), [[0, '#5f70b4'], [0.5, '#93a8e2'], [1, '#5f70b4']]); g.fillRect(x0, y0, x1 - x0, y1 - y0); }

    const X = 2.5, ZL = [9.6, 7.4, 5.7, 4.35, 3.25], bruch = { '0,-1': 0.62, '1,1': 0.45, '2,1': 0.56, '3,-1': 0.7, '4,1': 0.93 }; // Anteil, der noch steht
    ZL.forEach((Z, i) => { for (const s of [-1, 1]) saeule(s, Z, i, ganz ? 1 : bruch[i + ',' + s] || 1); });
    function saeule(s, Z, i, steht) {
      const q = zufall(i * 17 + (s > 0 ? 5 : 1)), x = R.x(s * X, Z), r = 0.33 * u / Z, yb = R.y(0, Z), hoch = 6.2, yt = R.y(0.42 + (hoch - 0.42) * steht, Z), y0 = R.y(0.42, Z), d = cl((Z - 3) / 9), F = f => mix(f, '#aab2e6', d * 0.62), kippe = r * 0.17;
      const quer = (a, b, L) => verlauf(g.createLinearGradient(s < 0 ? a : b, 0, s < 0 ? b : a, 0), L); // hell zur Mitte hin, dort steht das Licht
      const L = [[0, F('#141b48')], [0.3, F('#2b3a7c')], [0.62, F('#5268b4')], [0.86, F('#a9c6f6')], [0.95, F('#f2fbff')], [1, F('#b8daff')]];
      { g.save(); g.translate(x, yb); g.scale(1, 0.2); g.fillStyle = verlauf(g.createRadialGradient(s * r, 0, 0, s * r, 0, r * 2.6), [[0, 'rgba(8,10,38,.7)'], [1, 'rgba(8,10,38,0)']]); g.fillRect(-r * 4, -r * 3, r * 8, r * 6); g.restore(); } // Schatten nach außen
      const platte = (Y0, Y1, w) => { const a = R.y(Y0, Z), b = R.y(Y1, Z), t = max(0.6, r * 0.13); g.fillStyle = quer(x - w, x + w, L); g.fillRect(x - w, b, w * 2, a - b); if (b > hz) { g.fillStyle = F('#c4d8fb'); g.beginPath(); g.moveTo(x - w, b); g.lineTo(x + w, b); g.lineTo(x + w * 0.86, b - t); g.lineTo(x - w * 0.86, b - t); g.fill(); } else { g.fillStyle = F('#1a2358'); g.fillRect(x - w, a - t * 0.6, w * 2, t * 0.6); } g.strokeStyle = 'rgba(235,246,255,.5)'; g.lineWidth = max(0.5, r * 0.03); g.strokeRect(x - w, b, w * 2, 0.01); };
      platte(0, 0.24, r * 1.45); platte(0.24, 0.42, r * 1.22);
      // Schaft, oben etwas schlanker. Bruchkante gezackt
      const ob = r * (1 - 0.14 * steht), zack = steht < 1 ? Array.from({ length: 9 }, (_, k) => [x - ob + ob * 2 * k / 8, yt + (k % 2 ? -1 : 1) * r * (0.12 + 0.4 * q()) + (k - 4) * r * 0.09 * (i % 2 ? 1 : -1)]) : [[x - ob, yt], [x + ob, yt]];
      const form = () => { g.beginPath(); g.moveTo(x - r, y0); for (const p of zack) g.lineTo(...p); g.lineTo(x + r, y0); g.quadraticCurveTo(x, y0 + kippe, x - r, y0); g.closePath(); };
      form(); g.fillStyle = quer(x - r, x + r, L); g.fill(); g.save(); form(); g.clip();
      for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + Math.PI * (k + 0.5) / 9, o = sin(a), w = r * 0.12 * cos(a) + 0.3; for (const [v, f] of [[0, 'rgba(10,14,48,.5)'], [w * 0.9, 'rgba(225,240,255,.3)']]) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(x + o * r + v, y0 + kippe); g.lineTo(x + o * ob + v, yt - r); g.stroke(); } } // Kanneluren
      for (let k = 1; k < 8; k++) { const y = y0 + (R.y(hoch, Z) - y0) * k / 8 + (q() - 0.5) * r * 0.3; g.strokeStyle = 'rgba(8,12,44,.6)'; g.lineWidth = max(0.5, r * 0.045); g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + kippe * (y > hz ? 1 : -1), x + r, y); g.stroke(); } // Trommeln
      if (!ganz) for (let k = 0; k < 5; k++) { let px = x + (q() * 2 - 1) * r * 0.8, py = y0 + (yt - y0) * q(); g.strokeStyle = 'rgba(6,9,36,.75)'; g.lineWidth = max(0.5, r * 0.05); g.beginPath(); g.moveTo(px, py); for (let n = 0; n < 4; n++) g.lineTo(px += (q() - 0.5) * r * 0.55, py += r * (0.15 + 0.3 * q())); g.stroke(); }
      for (let k = 0; k < 26; k++) { g.fillStyle = k % 2 ? 'rgba(10,14,50,.14)' : 'rgba(220,236,255,.1)'; g.beginPath(); g.ellipse(x + (q() * 2 - 1) * r, y0 + (yt - y0) * q(), r * (0.08 + 0.2 * q()), r * (0.05 + 0.25 * q()), 0, 0, TAU); g.fill(); }
      g.restore();
      if (steht < 1) { g.strokeStyle = 'rgba(240,250,255,.85)'; g.lineWidth = max(0.7, r * 0.05); g.lineJoin = 'round'; g.beginPath(); zack.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); return; }
      platte(hoch - 0.05, hoch + 0.18, ob * 1.18); platte(hoch + 0.18, hoch + 0.5, ob * 1.5);
    }
    if (!ganz) for (let i = 0; i < 16; i++) { // Trümmer am Boden
      const s = i % 2 ? 1 : -1, Z = 3 + z() * 6.5, x = R.x(s * (1.1 + 1.5 * z()), Z), y = R.y(0, Z), r = (0.04 + 0.075 * z()) * u / Z * 1.4; g.fillStyle = 'rgba(8,10,38,.5)'; g.beginPath(); g.ellipse(x + s * r * 0.5, y, r * 1.5, r * 0.34, 0, 0, TAU); g.fill(); stein(g, x, y - r * 0.55, r, z, s, cl((Z - 3) / 9));
    }
    return c;
  }
  function stein(g, x, y, r, z, s, d = 0) { // kantiger Brocken, Licht von der Mitte
    const n = 7, P = Array.from({ length: n }, (_, i) => { const a = i / n * TAU + z() * 0.5, q = r * (0.72 + 0.4 * z()); return [x + cos(a) * q, y + sin(a) * q * 0.86]; }), F = f => mix(f, '#aab2e6', d * 0.6), m = [x - s * r * 0.12, y - r * 0.14];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2 - x, my = (a[1] + b[1]) / 2 - y, l = cl(0.45 - s * mx / r * 0.42 - my / r * 0.4); g.fillStyle = g.strokeStyle = l > 0.72 ? F('#cfe2ff') : l > 0.48 ? F('#7f98dc') : l > 0.25 ? F('#46589c') : F('#1f2a5e'); g.lineWidth = 0.6; g.beginPath(); g.moveTo(...m); g.lineTo(...a); g.lineTo(...b); g.closePath(); g.fill(); g.stroke(); }
  }

  function strudel(n) { // Spirale aus weichen Strichen, wird im Bild nur gedreht
    const c = blatt(n, n), g = c.getContext('2d'), z = zufall(7), m = n / 2; g.translate(m, m); g.globalCompositeOperation = 'lighter';
    g.fillStyle = verlauf(g.createRadialGradient(0, 0, 0, 0, 0, m), [[0, 'rgba(255,255,255,1)'], [0.1, 'rgba(206,238,255,.85)'], [0.3, 'rgba(84,160,255,.5)'], [0.62, 'rgba(64,84,220,.2)'], [1, 'rgba(50,50,190,0)']]); g.fillRect(-m, -m, n, n); g.lineCap = 'round';
    for (let i = 0; i < 620; i++) { const arm = i % 5, r0 = pow(z(), 0.8) * 0.86 + 0.06, w = arm * TAU / 5 + Math.log(r0 + 0.05) * 2.5 + (z() + z() - 1) * 0.5, l = 0.12 + 0.3 * z(), f = z(), a = (0.03 + 0.12 * z()) * (1 - r0 * 0.95);
      g.strokeStyle = 'rgba(' + (f < 0.45 ? '120,190,255' : f < 0.7 ? '225,245,255' : f < 0.9 ? '150,130,255' : '255,222,150') + ',' + a * 1.5 + ')'; g.lineWidth = m * (0.004 + 0.03 * z() * z()) * (0.4 + r0); g.beginPath(); for (let k = 0; k <= 7; k++) { const q = r0 * (1 + l * k / 7 * 0.62), b = w + Math.log((q + 0.05) / (r0 + 0.05)) * 2.5; if (q < 0.97) g.lineTo(cos(b) * q * m, sin(b) * q * m); } g.stroke(); }
    return c;
  }
  function uhrBild(n) { // Zifferblatt ohne Zeiger: Zahnkranz, Ringe, zwölf Marken in Stahlblau und Gold
    const c = blatt(n, n), g = c.getContext('2d'), m = n / 2, r = m * 0.8; g.translate(m, m); g.lineJoin = 'round'; g.shadowColor = '#5ab4ff'; g.shadowBlur = m * 0.06;
    const ring = (q, w, f) => { g.strokeStyle = f; g.lineWidth = w * r; g.beginPath(); g.arc(0, 0, q * r, 0, TAU); g.stroke(); };
    g.beginPath(); for (let i = 0; i < 36 * 4; i++) { const b = i / 144 * TAU, q = r * (i % 4 < 2 ? 1.14 : 1.06); g.lineTo(cos(b) * q, sin(b) * q); } g.closePath(); g.strokeStyle = '#2a7be0'; g.lineWidth = r * 0.05; g.stroke(); g.strokeStyle = '#bfeaff'; g.lineWidth = r * 0.016; g.stroke();
    ring(0.97, 0.045, '#3d90ee'); ring(0.97, 0.016, '#e6f8ff'); ring(0.74, 0.012, '#8fd2ff'); ring(0.7, 0.006, '#8fd2ff');
    for (let i = 0; i < 60; i++) { const b = i / 60 * TAU, gr = i % 5 === 0, h = i % 15 === 0, a = h ? 0.76 : gr ? 0.8 : 0.88; g.strokeStyle = h ? '#ffd76a' : gr ? '#e8f8ff' : 'rgba(150,212,255,.8)'; g.lineWidth = r * (h ? 0.045 : gr ? 0.026 : 0.009); g.beginPath(); g.moveTo(cos(b) * r * a, sin(b) * r * a); g.lineTo(cos(b) * r * 0.93, sin(b) * r * 0.93); g.stroke(); }
    return c;
  }
  const schein = f => { const c = blatt(64, 64), g = c.getContext('2d'); g.fillStyle = verlauf(g.createRadialGradient(32, 32, 0, 32, 32, 32), [[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(' + f + ',.7)'], [1, 'rgba(' + f + ',0)']]); g.fillRect(0, 0, 64, 64); return c; };

  // ---- Bewegtes Bild ----
  let S = null;
  function szene(cv, hero, ganz) {
    if (!cv) return; if (!hero) { if (S) cancelAnimationFrame(S.raf); S = null; if (!cv.hidden) { cv.hidden = true; cv.width = cv.height = 1; } return; }
    cv.hidden = false; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (S && S.cv === cv && S.W === W && S.H === H) { S.hero = hero; S.mess = 0; if (ganz && !S.rueck) S.ganz = 1; else if (!ganz) S.ganz = S.rueck = 0; if (S.ruhig) bild(); return; }
    if (S) cancelAnimationFrame(S.raf); const D = min(2, root.devicePixelRatio || 1); cv.width = round(W * D); cv.height = round(H * D);
    const b = hero.getBoundingClientRect(), a = cv.getBoundingClientRect(), wide = W > H, R = raum(W, H, wide, b.left + b.width / 2 - a.left), z = zufall(21);
    S = { cv, g: cv.getContext('2d'), W, H, D, R, hero, wide, mess: 0, ganz: ganz ? 1 : 0, rueck: 0, zeit: 0, vor: 0, cx: 0, cy: 0, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches,
      hi: himmel(R, D), te: tempel(R, D, false), tg: null, st: strudel(640), uh: uhrBild(720), blau: schein('110,185,255'), gold: schein('255,214,120'),
      fl: Array.from({ length: 46 }, () => ({ x: z(), y: z(), s: 0.4 + z(), p: z() * TAU, r: 1.2 + 3.4 * z() * z(), k: z() < 0.22 })),
      br: Array.from({ length: 11 }, (_, i) => { const s = i % 2 ? 1 : -1, r = R.u * (0.014 + 0.032 * z()), n = Math.ceil(r * 3 * D), c = blatt(n, n), g = c.getContext('2d'); g.scale(D, D); stein(g, r * 1.5, r * 1.5, r, z, s, 0.25 * z()); return { c, r, s, x: 0.27 + 0.3 * z(), y: 0.05 + 0.4 * z(), p: z() * TAU, d: z() - 0.5 }; }) };
    bild();
  }
  function zurueck(ms) { if (!S || S.ruhig) return; S.rueck = ms / 1000; S.rt = 0; S.ganz = 0; }
  function zeiger(g, w, l, d, r) { const c = cos(w), s = sin(w), p = (a, b) => [c * r * a - s * r * b, s * r * a + c * r * b]; for (const [k, f] of [[1.12, '#7a4c10'], [1, '#ffd76a'], [0.55, '#fffbe2']]) { g.fillStyle = f; g.beginPath(); for (const q of [p(l * (0.5 + k / 2), 0), p(l * 0.18, d * k), p(-0.14 * k, 0), p(l * 0.18, -d * k)]) g.lineTo(...q); g.closePath(); g.fill(); } }
  function bild(now) {
    const s = S; if (!s) return; if (!s.cv.isConnected || !s.cv.offsetWidth) { S = null; return; }
    const { g, W, H, D, R } = s, u = R.u, dt = s.vor && now ? min(0.05, (now - s.vor) / 1000) : 0; s.vor = now || 0;
    if (s.mess-- <= 0 && s.hero.isConnected) { s.mess = 20; const b = s.hero.getBoundingClientRect(), a = s.cv.getBoundingClientRect(); s.zx = b.left + b.width / 2 - a.left; s.zy = b.top + b.height / 2 - a.top; s.zr = s.wide ? min(b.width * 0.62, H * 0.47) : min(W * 0.475, b.height * 0.66); if (!s.cx || s.ruhig) { s.cx = s.zx; s.cy = s.zy; s.cr = s.zr; } }
    const k = 1 - pow(0.002, dt); s.cx += (s.zx - s.cx) * k; s.cy += (s.zy - s.cy) * k; s.cr += (s.zr - s.cr) * k;
    let v = 1, hell = 0; if (s.rueck) { s.rt += dt; const q = s.rt; v = 1 + 26 * weich(q / 1) * weich((3.4 - q) / 0.9); hell = weich(q / 1.1) * weich((s.rueck - q) / 1.4); s.ganz = weich((q - 0.8) / 1.9); if (q >= s.rueck) { s.rueck = 0; s.ganz = 1; } }
    s.zeit += dt * v; const t = s.zeit, { cx, cy, cr } = s, m = (im, x, y, r, a) => { g.globalAlpha = a; g.drawImage(im, x - r, y - r, r * 2, r * 2); };
    if (s.ganz && !s.tg) s.tg = tempel(R, D, true);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(s.hi, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
    // Strudel hinter der Karte: zwei Lagen, die sich verschieden schnell rückwärts drehen
    g.globalCompositeOperation = 'lighter'; for (const [r, w, a] of [[2.15, -0.1, 0.5], [1.5, -0.21, 0.5 + 0.35 * hell]]) { g.save(); g.translate(cx, cy); g.rotate(t * w); m(s.st, 0, 0, cr * r, a); g.restore(); }
    // Säulen und Boden. Beim Zurückdrehen blendet der heile Tempel über den zerstörten
    g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; if (s.ganz < 1) g.drawImage(s.te, 0, 0); if (s.ganz) { g.globalAlpha = s.ganz; g.drawImage(s.tg, 0, 0); } g.setTransform(D, 0, 0, D, 0, 0);
    { // Uhr auf dem Boden
      const y = R.y(0, 5.6), r = u * 0.42; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(cx, y); g.scale(1, 0.3); m(s.blau, 0, 0, r * 1.5, 0.4 + 0.4 * hell); g.save(); g.rotate(-t * 0.12); m(s.uh, 0, 0, r * 1.25, 0.8); g.restore(); g.restore(); }
    { // Dialgas Uhr hinter der Karte, die Zeiger laufen rückwärts
      const r = cr; g.save(); g.translate(cx, cy); g.globalCompositeOperation = 'lighter'; m(s.blau, 0, 0, r * 1.45, 0.16 + 0.45 * hell); g.save(); g.rotate(-t * 0.05); m(s.uh, 0, 0, r * 1.25, 0.95); g.restore(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; zeiger(g, -Math.PI / 2 - t * 0.06 - 1.1, 0.72, 0.05, r); zeiger(g, -Math.PI / 2 - t * 0.72 + 0.5, 0.95, 0.035, r); g.restore(); }
    // Schwebende Bruchstücke: Beim Zurückdrehen kehren sie in die Säulen zurück
    for (const b of s.br) { const a = 1 - s.ganz; if (a <= 0.01) break; const x = R.cx + b.s * u * (b.x + 0.12 * (1 - a)), y = H * b.y + sin(t * 0.9 + b.p) * 7 - (1 - a) * H * 0.06, r = b.c.width / D / 2; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(b.p + t * 0.22 * b.d); g.drawImage(b.c, -r, -r, r * 2, r * 2); g.restore(); }
    g.globalCompositeOperation = 'lighter'; // Lichtstaub steigt auf
    for (const f of s.fl) { const y = ((f.y - t * 0.035 * f.s) % 1 + 1) % 1, a = sin(y * Math.PI) * (0.45 + 0.55 * sin(t * 2 + f.p)), r = f.r * (2.2 + hell); if (a > 0.03) m(f.k ? s.gold : s.blau, f.x * W + sin(t * 0.6 + f.p) * 12, y * H, r, a); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (!s.ruhig) s.raf = requestAnimationFrame(bild);
  }
  root.Speer = { ...api, szene, zurueck };
})(typeof self !== 'undefined' ? self : this);
