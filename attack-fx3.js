// Attacken-Effekte, Teil 3 (ab v656): eigene Attacken legendärer Pokémon. Zeitenlärm (Dialga) und Raumschlag (Palkia).
// Gleicher Stil und dieselben Bausteine wie Teil 1 und 2, alles selbst gemalt. Ideen (nichts kopiert) aus Vorschauen auf itch.io: „Pixel Art VFX - Slashes“ (Frostwindz: breite Sicheln mit gestaffelten Rändern),
// „Warped Shooting Fx“ (ansimuz: Strahlen mit Ringen) und „Sci-Fi AOE Pack“ (Eyon Studio: Runenscheiben am Boden).
(function (root) {
  const F = root.AttackFX; if (!F) return;
  const { cl, ease, h1, fr, glow, shade, al, dot, ring, poly, ribbon, star, shard, bolt, along } = F.kit, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, PI = Math.PI, rnd = Math.random, fl = Math.floor;
  const Z = ['#06102e', '#12357e', '#2a7be0', '#6fd4ff', '#d6f6ff', '#ffffff'], GO = ['#4a2c0a', '#c08a2a', '#ffd76a', '#fff4c8']; // Zeit: Stahlblau und Diamant, dazu Uhrengold
  const R = ['#1a0426', '#7a1c98', '#f04cc8', '#ff9cec', '#ffe2fb', '#ffffff'], VOID = '#0d0218', KALT = '#7ad8ff'; // Raum: Perlrosa über schwarzem Nichts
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
  function timeGround(A, c, t) {
    const g = A.ctx, a = c.a; if (!a.alive || t > c.t1) return; const q = cl((t - c.t0) / (c.t1 - c.t0)), e = ease(cl(q * 3)), r = 46 * e + 6 * q, x = a.x, y = a.y + 1;
    shade(g, x, y, r * 1.7, Z[0], 0.85 * e, r * 0.95); glow(g, x, y, r * 1.5, Z[2], 0.55 * e, r * 0.8);
    uhr(g, x, y, r, 0.52, -t * (0.6 + 3 * q * q), zeiger(q), zeiger(q) / 12 - 1.2, 0.95 * e);
    for (let i = 0; i < 3; i++) { const v = fr(q * 5 + i / 3), Q = r * (2.1 - 1.1 * v); al(g, 0.6 * v * e, () => ring(g, x, y, Q, Q * 0.52, 1.6 * v + 0.3, Z[3])); }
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
  F.strike.beamTime = (A, s, t, p) => along(A.ctx, s, L => { // Strahl: zittert wie eine gestörte Aufnahme, innen rasen Zahnräder nach vorn, goldene Zeitfäden winden sich darum
    const g = A.ctx, W = (s.w || 28) * 0.62, S = 13, head = S + (L - S) * ease(cl(p / 0.12)), shut = Math.pow(cl((p - 0.66) / 0.34), 0.9), f = 1 - shut, n = Math.ceil(L / 34), k0 = fl(t * 24);
    for (let i = 0; i <= n; i++) glow(g, S + (head - S) * i / n, 0, W * 2.6 + 8, Z[2], 0.42 * f);
    const jet = (w, c, o, sd) => { const T = [], B = [], N = Math.max(4, Math.ceil((head - S) / 5)); for (let i = 0; i <= N; i++) { const x = S + (head - S) * i / N, j = (h1(i, k0 + sd) - 0.5) * 3.6 * (w / W), u = Math.min(1, 0.35 + (x - S) / 26) * (x > head - 12 ? Math.sqrt(cl((head - x) / 12, 0.02, 1)) : 1), h = Math.max(0.2, w * f * u + (sin(x * 0.21 - t * 44 + sd) * 1.3 + j) * f); T.push(x, o - h); B.unshift(x, o + h); } poly(g, [...T, ...B], c); };
    al(g, 0.32 * f, () => { jet(W * 1.12, Z[3], -6 * sin(t * 31), 11); jet(W * 1.12, '#b06aff', 6 * sin(t * 27 + 1), 17); }); // Nachbilder: die Zeit hinkt hinterher
    jet(W * 1.26, Z[0], 0, 0); jet(W * 1.12, Z[1], 0, 2); jet(W * 0.95, Z[2], 0, 4); jet(W * 0.7, Z[3], 0, 6); jet(W * 0.44, Z[4], 0, 8); jet(W * 0.24, '#ffffff', 0, 9);
    for (let i = 0; i < 6; i++) { const v = fr(t * 1.7 + i / 6), x = S + v * L; if (x > head - 6) continue; const h = W * (1.2 + 0.35 * v) * f; g.save(); g.translate(x, 0); g.scale(0.34, 1); al(g, sin(v * PI) * f, () => { ring(g, 0, 0, h, h, 3.4, Z[0]); ring(g, 0, 0, h, h, 1.8, i % 2 ? GO[2] : Z[4]); for (let j = 0; j < 12; j++) { const b = j / 12 * TAU - t * 9 * (i % 2 ? 1 : -1); line(g, i % 2 ? GO[3] : Z[4], 1.7, cos(b) * h, sin(b) * h, cos(b) * h * 1.17, sin(b) * h * 1.17); } }); g.restore(); }
    for (const o of [0, PI]) { const T = []; for (let j = 0; j <= 48; j++) { const x = S + (head - S) * j / 48; T.push([x, sin(x * 0.085 + t * 22 + o) * W * 1.42 * f]); } ribbon(g, T, u => 1.9 * f * sin(cl(u, 0.03, 0.97) * PI), GO[0]); ribbon(g, T, u => 1.2 * f * sin(cl(u, 0.03, 0.97) * PI), o ? GO[2] : GO[3]); }
    if (f > 0.1) for (let i = 0; i < 2; i++) bolt(g, S, (h1(k0, i) - 0.5) * W, head, (h1(k0, i + 5) - 0.5) * W * 2, k0 + i * 7, 1 * f, Z, 2);
    if (p < 0.75) { const m = 1 - p / 0.75; dot(g, S, 0, W * 0.95 * m + 1, Z[2]); dot(g, S, 0, W * 0.66 * m, Z[4]); dot(g, S, 0, W * 0.4 * m, '#ffffff'); star(g, S, 0, W * 2.1 * m, '#ffffff', -t * 3, 4, 0.1); }
    if (p > 0.1) { const v = cl((p - 0.1) / 0.75), x = head - 3; g.save(); g.translate(x, 0); g.rotate(-Math.atan2(s.y2 - s.y, s.x2 - s.x)); glow(g, 0, 0, W * 3, Z[3], 0.8 * f); uhr(g, 0, 0, W * (0.9 + 1.5 * ease(v)), 1, t * 2, -t * 26, -t * 7, cl((1 - v) * 1.8)); g.restore(); }
    if (f > 0.3) for (let i = 0; i < 2; i++) { const v = rnd(), m = rnd() < 0.5 ? -1 : 1, X = s.x + s.ux * v * (head - S) - s.uy * m * W, Y = s.y - 12 + s.uy * v * (head - S) + s.ux * m * W; A.part(X, Y, -s.uy * m * 34 + s.ux * 40, s.ux * m * 34 + s.uy * 40, 0.5, [Z[3], Z[4], GO[2]][fl(rnd() * 3)], rnd() < 0.3 ? 2 : 1); }
  });
  // Getroffene: kleine Uhr über der Karte, deren Zeiger zurückspringen
  F.strike.timeLock = (A, s, t, p) => { const f = s.f, g = A.ctx, a = cl(p * 8) * cl((1 - p) * 4), x = f && f.alive ? f.x : s.x, y = (f && f.alive ? f.y : s.y) - 50, st = fl(p * 9) / 9; glow(g, x, y, 20, Z[2], 0.7 * a); al(g, 0.85 * a, () => { dot(g, x, y, 10, Z[0]); dot(g, x, y, 9, Z[1]); }); uhr(g, x, y, 9 * (1 + 0.5 * cl(1 - p * 7)), 1, 0, -PI / 2 - st * TAU, -PI / 2 - st * 1.6, a, false); };

  // ======== Raumschlag ========
  // Sichel: v von −1 bis 1 quer zur Flugrichtung, Bauch nach vorn. k = Dicke, o = Versatz nach hinten
  const BAUCH = 1.02;
  function sichel(g, x, y, ux, uy, w, k, c, o = 0) { const nx = -uy, ny = ux, a = [], b = [], n = 18; for (let i = 0; i <= n; i++) { const v = i / n * 2 - 1, z = 1 - v * v, f1 = w * (BAUCH * z - 0.62) + k * z * 0.3 - o, f0 = w * (BAUCH * z - 0.62) - k * Math.pow(z, 1.25) - o; a.push(x + ux * f1 + nx * v * w, y + uy * f1 + ny * v * w); b.unshift(x + nx * v * w + ux * f0, y + ny * v * w + uy * f0); } poly(g, [...a, ...b], c); }
  const lauf = (s, t) => { const u = t - s.t0, L = Math.hypot(s.x2 - s.x, s.y2 - s.y), T = s.def.roll; return { u, L, T, q: cl(u / T) }; };
  // Bild unter der Schneise merken, damit es verschoben zurückgemalt werden kann. Nur der nötige Ausschnitt
  function kopie(A, x0, y0, x1, y1) {
    const M = A.ctx.getTransform(), cv = A.cv, X0 = Math.max(0, fl(M.a * x0 + M.e)), Y0 = Math.max(0, fl(M.d * y0 + M.f)), X1 = Math.min(cv.width, Math.ceil(M.a * x1 + M.e)), Y1 = Math.min(cv.height, Math.ceil(M.d * y1 + M.f)), w = X1 - X0, h = Y1 - Y0; if (w < 2 || h < 2) return null;
    const K = A.raumCv || (A.raumCv = document.createElement('canvas')); if (K.width < w || K.height < h) { K.width = Math.max(K.width, w); K.height = Math.max(K.height, h); }
    const k = K.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(cv, X0, Y0, w, h, 0, 0, w, h); return { K, w, h, x: (X0 - M.e) / M.a, y: (Y0 - M.f) / M.d, W: w / M.a, H: h / M.d };
  }
  const setz = (g, B, dx, dy) => g.drawImage(B.K, 0, 0, B.w, B.h, B.x + dx, B.y + dy, B.W, B.H);
  const pfad = (g, o, offen) => { g.beginPath(); for (let i = 0; i < o.length; i += 2) i ? g.lineTo(o[i], o[i + 1]) : g.moveTo(o[0], o[1]); if (!offen) g.closePath(); };
  // Schneise (unter den Karten): der Boden wabert in versetzten Streifen, Schollen haben sich gelöst, in der Mitte klafft das Nichts. Schließt sich von hinten
  function rendTrack(A, s, t) {
    const g = A.ctx, { u, L, T, q } = lauf(s, t), ux = s.ux, uy = s.uy, nx = -uy, ny = ux, w = s.w, sd = s.seed, N = Math.ceil(L / 6), REST = s.dur - T, sm = g.imageSmoothingEnabled, P = (a, o) => [s.x + ux * a + nx * o, s.y + uy * a + ny * o];
    const auf = v => { const age = u - v * T; return age <= 0 ? 0 : Math.min(ease(cl(age / 0.16)), cl((REST - 0.15 - age) / 0.6)); }; // wie weit der Raum an dieser Stelle offen ist
    const breit = v => w * Math.min(1, 0.3 + v * 5) * (0.9 + 0.1 * sin(v * 40 + sd));
    const hi = q * L, lo = Math.max(0, (u - (REST - 0.15)) / T) * L; if (hi - lo < 4) return;
    const E = [P(lo, -w), P(lo, w), P(hi, -w), P(hi, w)], xs = E.map(e => e[0]), ys = E.map(e => e[1]), B = kopie(A, Math.min(...xs) - 12, Math.min(...ys) - 12, Math.max(...xs) + 12, Math.max(...ys) + 12); if (!B) return;
    g.imageSmoothingEnabled = false; const st = F.lite ? 2 : 1, k0 = fl(t * 9);
    for (let i = 0; i < N; i += st) { // Streifen quer zur Bahn, jeder anders verschoben
      const v0 = i / N, v1 = Math.min(1, (i + st) / N), o = auf(v0); if (o < 0.03 || v0 > q) continue; const h = breit(v0) * (0.5 + 0.5 * o), riss = h1(i, k0) > 0.86 ? (h1(i, k0 + 1) - 0.5) * 24 : 0, d = (sin(i * 0.5 - t * 7.5) * 6.2 + sin(i * 1.7 + t * 4) * 2 + riss) * o, z = sin(i * 0.45 + t * 5) * 4.5 * o, m = 0.9 * L / N; // z: vor und zurück
      g.save(); pfad(g, [...P(v0 * L - 0.4, -h), ...P(v1 * L + 0.4, -h), ...P(v1 * L + 0.4, h), ...P(v0 * L - 0.4, h)]); g.clip(); setz(g, B, nx * d + ux * z, ny * d + uy * z);
      g.globalAlpha = 0.17 * o; g.fillStyle = riss ? R[2] : i % 4 < 2 ? R[1] : KALT; g.fill(); g.restore();
    }
    // ausgefranste Ränder: kurze, gezackte Lichtkanten, dazwischen geht die verzerrte Fläche offen in die Karte über
    for (let i = 0; i < 16; i++) { const v = (i + 0.5 * h1(i, sd + 11)) / 16, o = auf(v), m = i % 2 ? 1 : -1; if (o < 0.05 || v > q) continue; const O = []; for (let j = 0; j <= 4; j++) { const V = v + j * 0.022; if (V > q) break; O.push(P(V * L, m * (breit(V) * (0.55 + 0.45 * o) + (j % 2 ? 1 : -1) * (1.5 + 3 * h1(i * 5 + j, sd)) + sin(t * 8 + i) * 1.4))); } if (O.length > 2) al(g, o, () => { pfad(g, O.flat(), true); g.lineJoin = 'miter'; g.strokeStyle = R[2]; g.lineWidth = 1.1; g.stroke(); g.strokeStyle = R[4]; g.lineWidth = 0.4; g.stroke(); }); }
    // Schollen: Stücke der Karte schweben losgerissen über dem Nichts
    for (let i = 0; i < 13; i++) { const v = (i + 0.3 + 0.5 * h1(i, sd)) / 13, o = auf(v); if (o < 0.05 || v > q) continue; const m = i % 2 ? 1 : -1, c = P(v * L, m * breit(v) * (0.42 + 0.34 * h1(i, sd + 1))), r = (6 + 6 * h1(i, sd + 2)), rot = h1(i, sd + 3) * TAU + sin(t * 1.4 + i) * 0.16 * o, auftrieb = (3 + 4 * h1(i, sd + 4)) * o + sin(t * 3 + i * 2) * 1.1 * o, e = (a, z) => { const p = []; for (let j = 0; j < 4; j++) { const b = a + (j + 0.7 * h1(j + i * 5, sd + 8)) / 4 * TAU, l = r * z * (0.6 + 0.75 * h1(j + i * 7, sd)); p.push(c[0] + cos(b) * l, c[1] + sin(b) * l * 0.72); } return p; }, loch = e(h1(i, sd + 3) * TAU, 1.05), sch = e(rot, 1).map((x, j) => j % 2 ? x - auftrieb : x);
      al(g, o, () => { poly(g, loch, VOID); g.save(); pfad(g, sch); g.clip(); setz(g, B, m * nx * 2, -auftrieb); g.restore(); pfad(g, sch); g.strokeStyle = R[2]; g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke(); g.strokeStyle = R[4]; g.lineWidth = 0.5; g.stroke(); }); }
    // Riss in der Mitte: schwarz, gezackt, dahinter Sterne
    const kante = (m, k) => { const p = []; for (let i = 0; i <= N; i++) { const v = i / N; if (v * L < lo || v > q) continue; const o = auf(v), z = Math.min(1, v * 7, (1 - v) * 9 + 0.05); p.push(P(v * L, sin(v * 9 + sd) * w * 0.2 + m * o * z * k * (2 + 6.5 * h1(i, sd + 9 + m)) + sin(t * 6 + i) * 0.4)); } return p; }, bild = k => [...kante(-1, k), ...kante(1, k).reverse()].flat(), innen = bild(1);
    if (innen.length > 8) { const M = P((lo + hi) / 2, 0); poly(g, bild(1.55), R[1]); poly(g, bild(1.25), R[3]); poly(g, innen, VOID); g.save(); pfad(g, innen); g.clip(); for (let i = 0; i < 5; i++) { const [X, Y] = P(L * (i + 0.5) / 5, sin(t + i * 2) * 5); glow(g, X, Y, 20, i % 2 ? '#3a4ae0' : R[1], 0.6); } for (let i = 0; i < 46; i++) { const [X, Y] = P(L * h1(i, sd + 5), (h1(i, sd + 6) - 0.5) * w * 0.9); al(g, 0.5 + 0.5 * sin(t * 6 + i * 2), () => i % 6 ? dot(g, X, Y, 0.6, '#ffffff') : star(g, X, Y, 2.8, i % 4 ? R[4] : KALT, 0, 4, 0.2)); } g.restore(); }
    // Sprünge laufen aus dem Riss nach außen
    for (let i = 0; i < 12; i++) { const v = (i + h1(i, sd + 7)) / 12, o = auf(v); if (o < 0.05 || v > q) continue; const m = i % 2 ? 1 : -1, O = []; for (let j = 0; j <= 5; j++) O.push(P(v * L + j * 2.4 * (h1(i, 3) - 0.3) + (h1(i * 6 + j, sd) - 0.5) * 6, sin(v * 9 + sd) * w * 0.2 + m * (3 + j / 5 * breit(v) * 0.85 * o))); ribbon(g, O, x => 1.9 * (1 - x) * o, R[2]); ribbon(g, O, x => 1.1 * (1 - x) * o, VOID); }
    g.imageSmoothingEnabled = sm;
  }
  F.strike.spaceRend = (A, s, t) => { // die Sichel selbst, über allem: verzerrt auch, was sie gerade durchquert
    const g = A.ctx, { u, L, T, q } = lauf(s, t), ux = s.ux, uy = s.uy, nx = -uy, ny = ux, w = s.w * 1.12, x = s.x + ux * L * q, y = s.y + uy * L * q - 9, out = cl((u - T) / 0.25), auf = ease(cl(u / 0.14)); if (out >= 1) return;
    const W = w * (0.4 + 0.6 * auf) * (1 + 0.35 * out), f = 1 - out, D = 13 * (1 + 0.08 * sin(t * 40)) * f;
    if (!F.lite && q < 1) { const B = kopie(A, x - W - 26, y - W - 26, x + W + 26, y + W + 26); if (B) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; for (let i = 0; i < 4; i++) { const a = W * 0.42 - i * 5, e = (1 - i / 4) * 7 * (i % 2 ? 1 : -0.7), p = []; for (const [z, r] of [[0, 1], [-5.3, -1]]) for (let j = 0; j <= 8; j++) { const v = (j / 4 - 1) * r, k = a + z - W * BAUCH * v * v; p.push(x + ux * k + nx * v * W, y + uy * k + ny * v * W); } g.save(); pfad(g, p); g.clip(); setz(g, B, nx * e - ux * 3, ny * e - uy * 3); g.restore(); } g.imageSmoothingEnabled = sm; } }
    glow(g, x - ux * 6, y - uy * 6, W * 1.7, R[2], 0.75 * f); 
    for (let i = 4; i > 0; i--) al(g, (0.5 - i * 0.1) * f, () => sichel(g, x, y, ux, uy, W * (1 - i * 0.05), D * 0.7, i % 2 ? KALT : R[2], i * 9 + 3 * sin(t * 30 + i))); // Nachbilder, rosa und kalt versetzt
    al(g, f, () => { sichel(g, x, y, ux, uy, W * 1.07, D * 1.34, R[0], 0.4); sichel(g, x, y, ux, uy, W * 1.02, D * 1.06, R[1]); sichel(g, x, y, ux, uy, W * 0.97, D * 0.78, R[2], -1.4); sichel(g, x, y, ux, uy, W * 0.91, D * 0.48, R[3], -2.6); sichel(g, x, y, ux, uy, W * 0.84, D * 0.22, '#ffffff', -4); });
    for (const m of [-1, 1]) { const X = x + nx * m * W - ux * W * 0.62, Y = y + ny * m * W - uy * W * 0.62; al(g, f, () => star(g, X, Y, 8 + 3 * sin(t * 37 + m), '#ffffff', t * 5 * m, 4, 0.14)); } // Spitzen reißen den Raum auf
    for (let i = 0; i < 9; i++) { const v = fr(t * 3.1 + i * 0.37), o = (h1(i, fl(t * 3.1 + i * 0.37)) * 2 - 1) * W, X = x - ux * (6 + v * 34) + nx * o, Y = y - uy * (6 + v * 34) + ny * o; al(g, (1 - v) * f, () => { shard(g, X, Y, 3.6 * (1 - v * 0.5), i * 2 + v * 6, R[1]); shard(g, X, Y, 2.1 * (1 - v * 0.5), i * 2 + v * 6, i % 3 ? R[4] : KALT); }); }
    if (out > 0) { al(g, f, () => { star(g, x, y, 34 * f, '#ffffff', 0.4, 4, 0.1); }); }
    if (rnd() < 0.9 && q < 1) A.part(x + nx * (rnd() - 0.5) * W * 2, y + ny * (rnd() - 0.5) * W * 2, -ux * 40 + (rnd() - 0.5) * 30, -uy * 40 + (rnd() - 0.5) * 30 - 10, 0.6, [R[2], R[4], KALT][fl(rnd() * 3)], rnd() < 0.4 ? 2 : 1);
  };
  // Ausholen: der Raum vor Palkia faltet sich, zwei Halbsicheln drehen sich zur großen zusammen
  function rendCast(A, c, t, p) {
    const g = A.ctx, a = c.a; if (!a.alive || t > c.t1) return; const e = ease(p), x = a.x + c.ux * 17, y = a.y - 13 + c.uy * 13; A.darkUntil = Math.max(A.darkUntil, t + 0.25 * e);
    glow(g, x, y, 16 + 32 * e, R[2], 0.8 * e); glow(g, a.x, a.y - 12, 34 * e, R[1], 0.7 * e);
    for (let i = 0; i < 3; i++) { const v = fr(p * 3 + i / 3), Q = (1 - v) * 44 + 5; al(g, v * 0.9, () => { ring(g, x, y, Q, Q * 0.8, 2.2 * v, R[1]); ring(g, x, y, Q, Q * 0.8, 1 * v, R[4]); }); }
    for (let i = 0; i < 11; i++) { const v = fr(t * 1.8 + i * 0.381), b = i * 2.4 + v * 2.4, Q = (1 - v) * 42 + 4; al(g, v, () => { shard(g, x + cos(b) * Q, y + sin(b) * Q * 0.85, 3, b + PI, R[1]); shard(g, x + cos(b) * Q, y + sin(b) * Q * 0.85, 1.7, b + PI, i % 3 ? R[3] : KALT); }); }
    const D = Math.atan2(c.uy, c.ux), w = c.def.w * (0.25 + 0.6 * e); for (const m of [0, PI]) { const b = D + (m + 5) * (1 - e) * 1.6, k = m ? 1 - e : 1, X = x, Y = y; if (k < 0.05) continue; al(g, k * cl(p * 4), () => { sichel(g, X, Y, cos(b), sin(b), w * 1.08, 9 * e, R[0]); sichel(g, X, Y, cos(b), sin(b), w, 6.6 * e, R[2], -0.6); sichel(g, X, Y, cos(b), sin(b), w * 0.88, 2.6 * e, '#ffffff', -2); }); }
    if (p > 0.85) star(g, x, y, 30 * (p - 0.85) / 0.15, '#ffffff', 0, 4, 0.1);
  }
  // Alles, was unter den Karten liegt
  F.paint.legendUnder = (A, t) => { for (const c of A.charges) if (c.def.vis === 'beamTime') timeGround(A, c, t); for (const s of A.strikes) if (s.vis === 'spaceRend') rendTrack(A, s, t); };
  F.paint.timeCharge = timeCharge; F.paint.rendCast = rendCast;
})(typeof self !== 'undefined' ? self : this);
