// Attacken-Effekte, Teil 3 (ab v691): eigene Attacken legendärer Pokémon. Zeitenlärm (Dialga) und Raumschlag (Palkia).
// Gleicher Stil und dieselben Bausteine wie Teil 1 und 2, alles selbst gemalt. Ideen (nichts kopiert) aus Vorschauen auf itch.io: „Pixel Art VFX - Slashes“ (Frostwindz: breite Sicheln mit gestaffelten Rändern),
// „Warped Shooting Fx“ (ansimuz: Strahlen mit Ringen) und „Sci-Fi AOE Pack“ (Eyon Studio: Runenscheiben am Boden).
(function (root) {
  const F = root.AttackFX; if (!F) return;
  const { cl, ease, h1, fr, glow, shade, al, dot, ring, poly, ribbon, star, shard, bolt, along } = F.kit, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, PI = Math.PI, rnd = Math.random, fl = Math.floor;
  const Z = ['#06102e', '#12357e', '#2a7be0', '#6fd4ff', '#d6f6ff', '#ffffff'], GO = ['#4a2c0a', '#c08a2a', '#ffd76a', '#fff4c8']; // Zeit: Stahlblau und Diamant, dazu Uhrengold
  const R = ['#1a0426', '#7a1c98', '#f04cc8', '#ff9cec', '#ffe2fb', '#ffffff'], KALT = '#7ad8ff'; // Raum: Perlrosa, kaltes Blau
  const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); g.lineCap = 'butt'; };

  // ======== Zeitenlärm ========
  // Zifferblatt: Ringe, zwölf Marken, Zahnkranz, zwei Zeiger. k = Stauchung (Boden 0,5, stehend 1), w1/w2 = Zeiger, dr = Drehung der Ringe
  function uhr(g, x, y, r, k, dr, w1, w2, a, zahn = true) {
    if (r < 1 || a <= 0.01) return;
    al(g, a, () => { g.save(); g.translate(x, y); g.scale(1, k);
      if (zahn) { const o = [], n = 24; for (let i = 0; i < n * 4; i++) { const b = dr + i / (n * 4) * TAU, q = i % 4 < 2 ? 1.13 : 1.03; o.push(cos(b) * r * q, sin(b) * r * q); } g.strokeStyle = Z[1]; g.lineWidth = r * 0.075; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < o.length; i += 2) i ? g.lineTo(o[i], o[i + 1]) : g.moveTo(o[0], o[1]); g.closePath(); g.stroke(); g.strokeStyle = Z[3]; g.lineWidth = r * 0.028; g.stroke(); }
      ring(g, 0, 0, r * 0.94, r * 0.94, r * 0.05, Z[2]); ring(g, 0, 0, r * 0.94, r * 0.94, r * 0.02, Z[4]); ring(g, 0, 0, r * 0.6, r * 0.6, r * 0.025, Z[3]);
      for (let i = 0; i < 12; i++) { const b = i / 12 * TAU - dr * 0.4, big = i % 3 === 0, r0 = r * (big ? 0.66 : 0.76); line(g, big ? GO[1] : Z[2], r * (big ? 0.085 : 0.05), cos(b) * r0, sin(b) * r0, cos(b) * r * 0.87, sin(b) * r * 0.87); line(g, big ? GO[3] : Z[4], r * (big ? 0.035 : 0.02), cos(b) * r0, sin(b) * r0, cos(b) * r * 0.87, sin(b) * r * 0.87); }
      for (const [w, l, d] of [[w1, 0.82, 0.05], [w2, 0.52, 0.075]]) { const c = cos(w), s = sin(w), p = q => [c * r * l * q, s * r * l * q, -s * r * d * q, c * r * d * q, -c * r * 0.14 * q, -s * r * 0.14 * q, s * r * d * q, -c * r * d * q]; poly(g, p(1.08), GO[0]); poly(g, p(1), GO[2]); poly(g, p(0.62), GO[3]); }
      dot(g, 0, 0, r * 0.075, GO[1]); dot(g, 0, 0, r * 0.04, '#ffffff'); g.restore(); });
  }
  // Zeiger laufen rückwärts und immer schneller
  const zeiger = q => -PI / 2 - Math.pow(q, 2.4) * TAU * 5;
  // Aufladen am Boden (unter den Karten): große Uhr unter Dialga, Wellen laufen nach innen
  function timeGround(A, a, t) { // der Zahnkranz (r * 1,13) ist genau der Kreis, in dem alle langsamer laufen
    const g = A.ctx, k = a.kreis, u = t - k.t0, T = k.until - k.t0, q = cl(u / T), e = ease(cl(u / 0.5)) * cl((k.until + 0.3 - t) / 0.3), r = k.r / 1.13 * (0.25 + 0.75 * ease(cl(u / 0.5))), x = a.x, y = a.y;
    shade(g, x, y, r * 1.6, Z[0], 0.85 * e, r * 0.9); glow(g, x, y, r * 1.4, Z[2], 0.55 * e, r * 0.75);
    uhr(g, x, y, r, 0.52, -t * (0.6 + 3 * q * q), zeiger(q), zeiger(q) / 12 - 1.2, 0.95 * e);
    for (let i = 0; i < 3; i++) { const v = fr(u * 1.8 + i / 3), Q = r * (1.13 - 0.8 * v); al(g, 0.6 * sin(v * PI) * e, () => ring(g, x, y, Q, Q * 0.52, 1.6 * (1 - v) + 0.4, Z[3])); }
  }
  // Aufladen über der Karte: Splitter der Zeit und Zeigerfäden stürzen in die Kugel, stehende Zahnringe drehen sich gegeneinander
  function timeCharge(A, c, t, x, y, q, left) {
    const g = A.ctx, a = c.a, s = (2 + 10 * Math.pow(q, 1.3)) * (1 + 0.06 * sin(t * 38)); A.darkUntil = Math.max(A.darkUntil, t + 0.3 * cl(q * 4));
    if (q > 0.55) { A.shakeAmp = Math.max(A.shakeAmp, 1 + q); A.shakeUntil = Math.max(A.shakeUntil, t + 0.05); A.quakeUntil = Math.max(A.quakeUntil, t + 0.05); }
    glow(g, x, y, s * 4.2 + 12, Z[2], 0.85); glow(g, x, y, s * 2, Z[4], 0.7);
    for (let i = 0; i < 12; i++) { const v = fr(t * (0.9 + q) + i * 0.381), b = i * 2.4 - v * 2.2, Q = (1 - v) * 50 + s, X = x + cos(b) * Q, Y = y + sin(b) * Q * 0.85; al(g, Math.min(1, v * 2.2), () => { if (i % 3) { shard(g, X, Y, 2.6 * (1.1 - v * 0.6), b + PI, Z[2]); shard(g, X, Y, 1.5 * (1.1 - v * 0.6), b + PI, Z[4]); } else { const T = []; for (let j = 0; j <= 6; j++) { const u = b + j * 0.09, W = Q + j * 2.4; T.push([x + cos(u) * W, y + sin(u) * W * 0.85]); } ribbon(g, T, u => 1.9 * (1 - u), GO[1]); ribbon(g, T, u => 0.9 * (1 - u), GO[3]); } }); }
    const k = Math.atan2(c.uy || 0, c.ux || 1); for (const [m, u] of [[1, 1.75], [-1, 2.35]]) { g.save(); g.translate(x, y); g.rotate(k); g.scale(0.42, 1); const W = s * u; al(g, 0.9 * cl(q * 3), () => { ring(g, 0, 0, W, W, 2.4, Z[1]); ring(g, 0, 0, W, W, 1, Z[4]); for (let i = 0; i < 12; i++) { const b = i / 12 * TAU + m * t * (2 + 7 * q); line(g, i % 3 ? Z[3] : GO[2], i % 3 ? 1.1 : 2, cos(b) * W, sin(b) * W, cos(b) * W * 1.16, sin(b) * W * 1.16); } }); g.restore(); }
    dot(g, x, y, s + 1.6, Z[0]); dot(g, x, y, s, Z[2]); dot(g, x, y, s * 0.78, Z[3]); dot(g, x, y, s * 0.5, '#ffffff'); star(g, x, y, s * (1.9 + 0.4 * sin(t * 23)), '#ffffff', -t * 2.4, 4, 0.12);
    if (q > 0.35) { const n = fl(t * 20); for (let i = 0; i < 3; i++) { const b = h1(n, i) * TAU; bolt(g, x, y, x + cos(b) * (s + 16 * q), y + sin(b) * (s + 14 * q), n + i * 3, 0.9, Z, 0); } }
    if (left < 0.14) { dot(g, x, y, s * 1.3, '#ffffff'); al(g, left * 7, () => ring(g, x, y, s + (0.14 - left) * 190, (s + (0.14 - left) * 190) * 0.85, 2, '#ffffff')); }
    if (rnd() < 0.6) A.part(a.x + (rnd() - 0.5) * 40, a.y + 4, 0, -30 - rnd() * 30, 0.5, [Z[3], Z[4], GO[2]][fl(rnd() * 3)], 1);
  }
  F.strike.beamTime = (A, s, t) => along(A.ctx, s, L => { // Strahl: schießt mit gezackter Spitze nach vorn und bleibt dann stehen; innen rasen Zahnräder, goldene Zeitfäden winden sich darum
    const g = A.ctx, S = 13, u = t - s.t0, T = L / s.def.glide, v0 = u - T, W = (s.w || 28) * 0.72 * (1 + 0.2 * sin(cl((v0 - 0.42) / 0.3) * PI)), z = cl((v0 - 0.675) / 0.475), // steht 0,675 s voll da, schwillt kurz vor dem Ende noch einmal an und läuft dann aus
      da = u >= T, head = S + (L - S) * cl(u / T), shut = Math.pow(z, 0.9), f = 1 - shut, n = Math.ceil((head - S) / 30), k0 = fl(t * 24), SP = da ? 14 : Math.min(44, (head - S) * 0.6 + 1); if (f <= 0) return; // SP: Länge der Spitze
    A.darkUntil = Math.max(A.darkUntil, t + 0.3 * f);
    for (let i = 0; i <= n; i++) glow(g, S + (head - S) * i / Math.max(1, n), 0, W * 2.6 + 8, Z[2], 0.42 * f);
    const jet = (w, c, o, sd) => { const T = [], B = [], N = Math.max(4, Math.ceil((head - S) / 5)); for (let i = 0; i <= N; i++) { const x = S + (head - S) * i / N, j = (h1(i, k0 + sd) - 0.5) * 3.6 * (w / W), u = Math.min(1, 0.35 + (x - S) / 26) * (x > head - SP ? Math.pow(cl((head - x) / SP, 0.02, 1), da ? 0.5 : 0.75) : 1), h = Math.max(0.2, w * f * u + (sin(x * 0.21 - t * 44 + sd) * 1.3 + j) * f); T.push(x, o - h); B.unshift(x, o + h); } poly(g, [...T, ...B], c); };
    al(g, 0.32 * f, () => { jet(W * 1.12, Z[3], -6 * sin(t * 31), 11); jet(W * 1.12, '#b06aff', 6 * sin(t * 27 + 1), 17); }); // Nachbilder: die Zeit hinkt hinterher
    jet(W * 1.26, Z[0], 0, 0); jet(W * 1.12, Z[1], 0, 2); jet(W * 0.95, Z[2], 0, 4); jet(W * 0.7, Z[3], 0, 6); jet(W * 0.44, Z[4], 0, 8); jet(W * 0.24, '#ffffff', 0, 9);
    for (let i = 0; i < 6; i++) { const v = fr(t * 1.7 + i / 6), x = S + v * L; if (x > head - 6) continue; const h = W * (1.2 + 0.35 * v) * f; g.save(); g.translate(x, 0); g.scale(0.34, 1); al(g, sin(v * PI) * f, () => { ring(g, 0, 0, h, h, 3.4, Z[0]); ring(g, 0, 0, h, h, 1.8, i % 2 ? GO[2] : Z[4]); for (let j = 0; j < 12; j++) { const b = j / 12 * TAU - t * 9 * (i % 2 ? 1 : -1); line(g, i % 2 ? GO[3] : Z[4], 1.7, cos(b) * h, sin(b) * h, cos(b) * h * 1.17, sin(b) * h * 1.17); } }); g.restore(); }
    for (const o of [0, PI]) { const T = []; for (let j = 0; j <= 48; j++) { const x = S + (head - S) * j / 48; T.push([x, sin(x * 0.085 + t * 22 + o) * W * 1.42 * f]); } ribbon(g, T, u => 1.9 * f * sin(cl(u, 0.03, 0.97) * PI), GO[0]); ribbon(g, T, u => 1.2 * f * sin(cl(u, 0.03, 0.97) * PI), o ? GO[2] : GO[3]); }
    if (f > 0.1) for (let i = 0; i < 2; i++) bolt(g, S, (h1(k0, i) - 0.5) * W, head, (h1(k0, i + 5) - 0.5) * W * 2, k0 + i * 7, 1 * f, Z, 2);
    { const m = 0.55 * f + 0.45 * (1 - cl(u / 0.3)); dot(g, S, 0, W * 0.95 * m + 1, Z[2]); dot(g, S, 0, W * 0.66 * m, Z[4]); dot(g, S, 0, W * 0.4 * m, '#ffffff'); star(g, S, 0, W * 2.1 * m, '#ffffff', -t * 3, 4, 0.1); }
    glow(g, head - W * 0.4, 0, W * 2.4 * f, Z[3], 0.55); // vorn nur Licht, kein Ball: der Strahl läuft in eine gezackte Spitze aus
    if (!da) for (let i = 0; i < 7; i++) { const o = ((i + 0.5) / 7 * 2 - 1) * W * 0.95, l = (16 + 26 * h1(i, k0)) * (1.15 - Math.abs(o) / W), x = head - 20 * Math.abs(o) / W - 8; poly(g, [x - 14, o - 2.6, x + l, o * 0.75, x - 14, o + 2.6], i % 2 ? Z[4] : Z[3]); }
    if (f > 0.3) for (let i = 0; i < 2; i++) { const v = rnd(), m = rnd() < 0.5 ? -1 : 1, X = s.x + s.ux * v * (head - S) - s.uy * m * W, Y = s.y - 12 + s.uy * v * (head - S) + s.ux * m * W; A.part(X, Y, -s.uy * m * 34 + s.ux * 40, s.ux * m * 34 + s.uy * 40, 0.5, [Z[3], Z[4], GO[2]][fl(rnd() * 3)], rnd() < 0.3 ? 2 : 1); }
  });
  // Einschlag am Ende des Strahls: eine Uhr platzt auf
  F.strike.timeHit = (A, s, t, p) => { const g = A.ctx, x = s.x, y = s.y - 12, W = (s.r || 28) * 0.72; glow(g, x, y, W * 3 * (1 - p), Z[3], 0.8 * (1 - p)); uhr(g, x, y, W * (0.9 + 1.5 * ease(p)), 1, t * 2, -t * 26, -t * 7, cl((1 - p) * 1.8)); };
  // Getroffene: kleine Uhr über der Karte, deren Zeiger zurückspringen
  F.strike.timeLock = (A, s, t, p) => { const f = s.f, g = A.ctx, a = cl(p * 8) * cl((1 - p) * 4), x = f && f.alive ? f.x : s.x, y = (f && f.alive ? f.y : s.y) - 50, st = fl(p * 9) / 9; glow(g, x, y, 20, Z[2], 0.7 * a); al(g, 0.85 * a, () => { dot(g, x, y, 10, Z[0]); dot(g, x, y, 9, Z[1]); }); uhr(g, x, y, 9 * (1 + 0.5 * cl(1 - p * 7)), 1, 0, -PI / 2 - st * TAU, -PI / 2 - st * 1.6, a, false); };

  // ======== Raumschlag ========
  // Sichel: v von −1 bis 1 quer zur Flugrichtung, Bauch nach vorn. k = Dicke, o = Versatz nach hinten
  const BAUCH = 1.02;
  function sichel(g, x, y, ux, uy, w, k, c, o = 0) { const nx = -uy, ny = ux, a = [], b = [], n = 18; for (let i = 0; i <= n; i++) { const v = i / n * 2 - 1, z = 1 - v * v, f1 = w * (BAUCH * z - 0.62) + k * z * 0.3 - o, f0 = w * (BAUCH * z - 0.62) - k * Math.pow(z, 1.25) - o; a.push(x + ux * f1 + nx * v * w, y + uy * f1 + ny * v * w); b.unshift(x + nx * v * w + ux * f0, y + ny * v * w + uy * f0); } poly(g, [...a, ...b], c); }
  const lauf = (s, t) => { const u = t - s.t0, L = Math.hypot(s.x2 - s.x, s.y2 - s.y), T = L / s.def.tempo; return { u, L, T, q: cl(u / T) }; };
  // Bild unter der Schneise merken, damit es verschoben zurückgemalt werden kann. Nur der nötige Ausschnitt
  function kopie(A, x0, y0, x1, y1) {
    const M = A.ctx.getTransform(), cv = A.cv, X0 = Math.max(0, fl(M.a * x0 + M.e)), Y0 = Math.max(0, fl(M.d * y0 + M.f)), X1 = Math.min(cv.width, Math.ceil(M.a * x1 + M.e)), Y1 = Math.min(cv.height, Math.ceil(M.d * y1 + M.f)), w = X1 - X0, h = Y1 - Y0; if (w < 2 || h < 2) return null;
    const K = A.raumCv || (A.raumCv = document.createElement('canvas')); if (K.width < w || K.height < h) { K.width = Math.max(K.width, w); K.height = Math.max(K.height, h); }
    const k = K.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(cv, X0, Y0, w, h, 0, 0, w, h); return { K, w, h, x: (X0 - M.e) / M.a, y: (Y0 - M.f) / M.d, W: w / M.a, H: h / M.d };
  }
  const setz = (g, B, dx, dy) => g.drawImage(B.K, 0, 0, B.w, B.h, B.x + dx, B.y + dy, B.W, B.H);
  const pfad = (g, o, offen) => { g.beginPath(); for (let i = 0; i < o.length; i += 2) i ? g.lineTo(o[i], o[i + 1]) : g.moveTo(o[0], o[1]); if (!offen) g.closePath(); };
  // Schneise (unter den Karten): der Boden wabert in versetzten Streifen (ohne Riss, Jans Wunsch). Schließt sich von hinten
  // wabern: Streifen von a0 bis a1 entlang der Flugrichtung; offen(a) = wie stark (0–1), breit(a) = halbe Breite
  function wabern(A, t, x, y, ux, uy, a0, a1, W, offen, breit) {
    const g = A.ctx, nx = -uy, ny = ux, P = (a, o) => [x + ux * a + nx * o, y + uy * a + ny * o]; if (a1 - a0 < 4) return;
    const M = g.getTransform(), sicht = a => { const [X, Y] = P(a, 0), m = W + 20; return M.a * (X + m) + M.e > 0 && M.a * (X - m) + M.e < A.cv.width && M.d * (Y + m) + M.f > 0 && M.d * (Y - m) + M.f < A.cv.height; }; while (a1 - a0 > 6 && !sicht(a1)) a1 -= 6; // außerhalb des Bildes nichts zeichnen
    const E = [P(a0, -W), P(a0, W), P(a1, -W), P(a1, W)], xs = E.map(e => e[0]), ys = E.map(e => e[1]), B = kopie(A, Math.min(...xs) - 12, Math.min(...ys) - 12, Math.max(...xs) + 12, Math.max(...ys) + 12); if (!B) return;
    const sm = g.imageSmoothingEnabled, st = F.lite ? 2 : 1, k0 = fl(t * 9), S = 6; g.imageSmoothingEnabled = false;
    for (let i = fl(a0 / S); i * S < a1; i += st) { // Streifen quer zur Bahn, jeder anders verschoben
      const b0 = Math.max(a0, i * S), b1 = Math.min(a1, (i + st) * S), o = offen(b0), h = breit(b0) * (0.5 + 0.5 * o); if (o < 0.03 || h < 1 || b1 <= b0) continue; const riss = h1(i + 9, k0) > 0.86 ? (h1(i + 9, k0 + 1) - 0.5) * 24 : 0, d = (sin(i * 0.5 - t * 7.5) * 6.2 + sin(i * 1.7 + t * 4) * 2 + riss) * o, z = sin(i * 0.45 + t * 5) * 4.5 * o; // z: vor und zurück
      g.save(); pfad(g, [...P(b0 - 0.4, -h), ...P(b1 + 0.4, -h), ...P(b1 + 0.4, h), ...P(b0 - 0.4, h)]); g.clip(); setz(g, B, nx * d + ux * z, ny * d + uy * z);
      g.globalAlpha = 0.17 * o; g.fillStyle = riss ? R[2] : (i + 40) % 4 < 2 ? R[1] : KALT; g.fill(); g.restore();
    }
    g.imageSmoothingEnabled = sm;
  }
  const VOR = 34, rund = (a, W) => a >= 0 ? W : W * Math.sqrt(Math.max(0, 1 - a * a / (VOR * VOR))); // hinter dem Anwender läuft das Wabern rund aus
  function rendTrack(A, s, t) { // etwas breiter als die Attacke, beginnt schon hinter dem Anwender
    const { u, L, T, q } = lauf(s, t), REST = s.dur - T, W = s.w * 1.3;
    wabern(A, t, s.x, s.y, s.ux, s.uy, -VOR, q >= 1 ? L : Math.max(VOR, q * L), W, a => { const age = u - Math.max(0, a) / L * T; return Math.min(a <= VOR ? 1 : ease(cl(age / 0.16)), cl((REST - 0.15 - age) / 0.6)); }, a => rund(a, W) * (0.95 + 0.05 * sin(a * 0.2 + s.seed)));
  }
  function rendGround(A, c, t) { // schon beim Ausholen wabert der Raum rund um den Anwender
    const a = c.a, p = cl((t - c.t0) / (c.t1 - c.t0 || 1)), W = c.def.w * 1.3; if (!a.alive || t > c.t1) return;
    wabern(A, t, a.x, a.y, c.ux, c.uy, -VOR, VOR, W, () => ease(cl(p * 1.6)), x => rund(-Math.abs(x), W));
  }
  F.strike.spaceRend = (A, s, t) => { // die Sichel selbst, über allem: verzerrt auch, was sie gerade durchquert
    const g = A.ctx, { u, L, T, q } = lauf(s, t), ux = s.ux, uy = s.uy, nx = -uy, ny = ux, w = s.w * 1.12, x = s.x + ux * L * q, y = s.y + uy * L * q - 9, M = g.getTransform(), rx = M.a * x + M.e, ry = M.d * y + M.f, rand = cl(Math.min(rx, ry, A.cv.width - rx, A.cv.height - ry) / M.a / 22 + 0.35), out = Math.max(1 - rand, cl((u - T) / 0.25)), auf = ease(cl(u / 0.14)); if (out >= 1) return;
    const W = w * (0.4 + 0.6 * auf) * (1 + 0.35 * out), f = 1 - out, D = 13 * (1 + 0.08 * sin(t * 40)) * f;
    if (!F.lite && q < 1) { const B = kopie(A, x - W - 26, y - W - 26, x + W + 26, y + W + 26); if (B) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; for (let i = 0; i < 4; i++) { const a = W * 0.42 - i * 5, e = (1 - i / 4) * 7 * (i % 2 ? 1 : -0.7), p = []; for (const [z, r] of [[0, 1], [-5.3, -1]]) for (let j = 0; j <= 8; j++) { const v = (j / 4 - 1) * r, k = a + z - W * BAUCH * v * v; p.push(x + ux * k + nx * v * W, y + uy * k + ny * v * W); } g.save(); pfad(g, p); g.clip(); setz(g, B, nx * e - ux * 3, ny * e - uy * 3); g.restore(); } g.imageSmoothingEnabled = sm; } }
    // Klinge aus reinem Licht: kein Rand, keine Farbflächen, nur Schein, der nach innen immer heller wird
    A.darkUntil = Math.max(A.darkUntil, t + 0.3 * f); const fk = 1 + 0.1 * sin(t * 47), n = F.lite ? 7 : 13, pt = v => { const z = 1 - v * v, k = W * (BAUCH * z - 0.62) - D * 0.3 * z; return [x + ux * k + nx * v * W, y + uy * k + ny * v * W, z]; };
    glow(g, x, y, W * 2.6, R[1], 0.8 * f); glow(g, x, y, W * 1.7, R[2], 0.5 * f);
    for (let i = 0; i <= n; i++) { const [X, Y, z] = pt(i / n * 2 - 1); glow(g, X, Y, (9 + 17 * z) * fk, R[2], 0.75 * f); glow(g, X, Y, (4 + 9 * z) * fk, i % 2 ? R[3] : '#c9a8ff', 0.8 * f); }
    for (let i = 5; i > 0; i--) al(g, (0.34 - i * 0.055) * f, () => sichel(g, x, y, ux, uy, W * (1 - i * 0.04), D * 0.5, i % 2 ? R[3] : KALT, i * 8 + 3 * sin(t * 30 + i))); // Lichtschweif
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [w, k, o, c] of [[1.05, 1.0, 0.22, R[2]], [1.03, 0.72, 0.35, R[2]], [1.01, 0.5, 0.55, R[3]]]) al(g, o * f, () => sichel(g, x, y, ux, uy, W * w, D * k * fk, c)); g.restore();
    al(g, f, () => { sichel(g, x, y, ux, uy, W, D * 0.3 * fk, R[4]); sichel(g, x, y, ux, uy, W * 0.97, D * 0.16, '#ffffff'); });
    { const [X, Y] = pt(0); glow(g, X, Y, W * 0.75 * fk, '#ffffff', 0.55 * f); star(g, X, Y, W * 0.8 * f * fk, '#ffffff', Math.atan2(uy, ux), 4, 0.06); }
    for (const m of [-1, 1]) { const [X, Y] = pt(m); glow(g, X, Y, 14, R[3], 0.9 * f); al(g, f, () => star(g, X, Y, 9 + 4 * sin(t * 37 + m), '#ffffff', t * 5 * m, 4, 0.12)); }
    for (let i = 0; i < 9; i++) { const v = fr(t * 3.1 + i * 0.37), o = (h1(i, fl(t * 3.1 + i * 0.37)) * 2 - 1) * W, X = x - ux * (6 + v * 34) + nx * o, Y = y - uy * (6 + v * 34) + ny * o; al(g, (1 - v) * f, () => { shard(g, X, Y, 2.1 * (1 - v * 0.5), i * 2 + v * 6, i % 3 ? R[4] : KALT); }); }
    if (out > 0) { al(g, f, () => { star(g, x, y, 34 * f, '#ffffff', 0.4, 4, 0.1); }); }
    if (rnd() < 0.9 && q < 1) A.part(x + nx * (rnd() - 0.5) * W * 2, y + ny * (rnd() - 0.5) * W * 2, -ux * 40 + (rnd() - 0.5) * 30, -uy * 40 + (rnd() - 0.5) * 30 - 10, 0.6, [R[2], R[4], KALT][fl(rnd() * 3)], rnd() < 0.4 ? 2 : 1);
  };
  // Teleport: ein Lichtspalt schließt sich am alten Ort (zu) und öffnet sich am neuen
  F.strike.warp = (A, s, t, p) => { const g = A.ctx, x = s.x, y = s.y - 13, f = 1 - p, o = s.zu ? 1 - ease(cl(p * 1.6)) : ease(cl(p * 4)) * f; glow(g, x, y, 34 * f + 8, R[2], 0.9 * f); for (let i = 0; i < 3; i++) { const v = s.zu ? 1 - fr(p * 1.5 + i / 3) : fr(p * 1.5 + i / 3), Q = 6 + 24 * v; al(g, f * (1 - v) * 0.9, () => ring(g, x, y, Q, Q * 0.85, 1.6, i % 2 ? KALT : R[3])); } al(g, f, () => { poly(g, [x, y - 24, x + 9 * o, y, x, y + 24, x - 9 * o, y], R[3]); poly(g, [x, y - 20, x + 5 * o, y, x, y + 20, x - 5 * o, y], '#ffffff'); star(g, x, y, 20 * f, '#ffffff', p * 3, 4, 0.1); }); };
  // Ausholen: der Raum vor Palkia faltet sich, zwei Halbsicheln drehen sich zur großen zusammen
  function rendCast(A, c, t, p) {
    const g = A.ctx, a = c.a; if (!a.alive || t > c.t1) return; const e = ease(p), x = a.x + c.ux * 17, y = a.y - 13 + c.uy * 13; A.darkUntil = Math.max(A.darkUntil, t + 0.25 * e);
    glow(g, x, y, 16 + 32 * e, R[2], 0.8 * e); glow(g, a.x, a.y - 12, 34 * e, R[1], 0.7 * e);
    for (let i = 0; i < 3; i++) { const v = fr(p * 3 + i / 3), Q = (1 - v) * 44 + 5; al(g, v * 0.9, () => { ring(g, x, y, Q, Q * 0.8, 2.2 * v, R[1]); ring(g, x, y, Q, Q * 0.8, 1 * v, R[4]); }); }
    for (let i = 0; i < 11; i++) { const v = fr(t * 1.8 + i * 0.381), b = i * 2.4 + v * 2.4, Q = (1 - v) * 42 + 4; al(g, v, () => { shard(g, x + cos(b) * Q, y + sin(b) * Q * 0.85, 3, b + PI, R[1]); shard(g, x + cos(b) * Q, y + sin(b) * Q * 0.85, 1.7, b + PI, i % 3 ? R[3] : KALT); }); }
    const D = Math.atan2(c.uy, c.ux), w = c.def.w * (0.25 + 0.6 * e); for (const m of [0, PI]) { const b = D + (m + 5) * (1 - e) * 1.6, k = m ? 1 - e : 1, X = x, Y = y; if (k < 0.05) continue; al(g, k * cl(p * 4), () => { glow(g, X, Y, w * 1.6, R[2], 0.5); al(g, 0.35, () => sichel(g, X, Y, cos(b), sin(b), w * 1.06, 8 * e, R[2])); sichel(g, X, Y, cos(b), sin(b), w, 3.4 * e, R[4]); sichel(g, X, Y, cos(b), sin(b), w * 0.95, 1.6 * e, '#ffffff', -0.8); }); }
    if (p > 0.85) star(g, x, y, 30 * (p - 0.85) / 0.15, '#ffffff', 0, 4, 0.1);
  }
  // Alles, was unter den Karten liegt
  F.paint.legendUnder = (A, t) => { if (A.sim.kreisT > t - 0.3) for (const a of A.sim.slots) if (a && a.alive && a.kreis && a.kreis.until > t - 0.3) timeGround(A, a, t); for (const c of A.casts) if (c.def.vis === 'spaceRend') rendGround(A, c, t); for (const s of A.strikes) if (s.vis === 'spaceRend') rendTrack(A, s, t); };
  F.paint.timeCharge = timeCharge; F.paint.rendCast = rendCast;
})(typeof self !== 'undefined' ? self : this);
