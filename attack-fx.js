// Glatte Attacken-Effekte (ab v314): in Bildschirmauflösung gemalt statt aus Pixelblöcken. battle.js reicht hierher weiter, wenn es für einen Effekt eine Fassung gibt.
// Stil: harte Farbstufen von dunkel nach hell (wie gezeichnet), spitz zulaufende Bänder, jeder Effekt mit Ausholen, Höhepunkt und Zerfall, Wirbel laufen hinter UND vor der Karte.
// Ideen (nichts kopiert, alles selbst gemalt) aus den Vorschauen von NogitsuneGurl auf itch.io: „Hexcandle Spellbook“ (Feuerball, der zu Rauch abkühlt, Eiskristalle, Blitzeinschlag),
// „Solstice & Eclipse“ (Sicheln mit heller Schneide, Ebenen vor und hinter der Figur) und „Stormglass“ (verästelte Blitze, kreisende Ladung).
(function (root) {
  const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => 1 - (1 - q) * (1 - q), sin = Math.sin, cos = Math.cos;
  const h1 = (i, s = 0) => { const v = sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const fr = v => v - Math.floor(v); // auch bei negativer Zeit (vor dem Kampfbeginn) immer 0–1
  // Farbstufen je Typ: Kontur, dunkel, mittel, hell, Glanz, Kern
  const RAMP = {
    fire: ['#3c0a12', '#b01c0c', '#f4521a', '#ff9f22', '#ffe066', '#fffbe6'], water: ['#0e2a66', '#1f5cc0', '#3a9cf5', '#8fd6ff', '#d8f4ff', '#ffffff'],
    ice: ['#1a4470', '#3a8ab8', '#74c8ee', '#b4ecff', '#e6fbff', '#ffffff'], grass: ['#0f3a1e', '#1f7a2e', '#44b844', '#8fe36a', '#dcffa6', '#ffffff'],
    electric: ['#5a3c00', '#c08a00', '#ffcf2e', '#ffee8a', '#fffbd8', '#ffffff'], psychic: ['#38105e', '#7c2ab8', '#cf52f0', '#f59cff', '#ffdcff', '#ffffff'],
    fighting: ['#3a2114', '#7a4a26', '#c07a3a', '#eab878', '#ffe6bc', '#ffffff'], dark: ['#0a0414', '#2b1148', '#5a2a9a', '#9a5cff', '#d8bcff', '#ffffff'],
    metal: ['#20242e', '#4f586c', '#8e9ab0', '#c8d2e2', '#f0f5fc', '#ffffff'], dragon: ['#1e0f4a', '#5428b0', '#9a50ff', '#ff9a3c', '#ffd88a', '#fff8e6'],
    pinkSoft: ['#9a5ad0', '#d86ae0', '#ff7ed6', '#ffb0ea', '#ffeafa', '#fff6fd'], pinkBolt: ['#4a0a3c', '#c01e92', '#ff3cc0', '#ff8ade', '#ffd8f4', '#ffffff'],
    normal: ['#3c3a4a', '#77758a', '#b8b6c8', '#e4e2ee', '#ffffff', '#ffffff'], fairy: ['#6a1c50', '#c23c8c', '#ff74c0', '#ffb2dc', '#ffe4f4', '#ffffff'],
    hyper: ['#6a2a14', '#e8743a', '#ffb45a', '#ffe2a8', '#fff8e2', '#ffffff'], gold: ['#4a2c0a', '#a86a14', '#f0b02e', '#ffdc7a', '#fff6cc', '#ffffff']
  };
  const C = k => RAMP[k] || RAMP.normal, SMOKE = ['#1c1820', '#3a3440', '#5c5462', '#847c8a'];

  // ---- Bausteine ----
  const GL = new Map();
  function glowCv(c) {
    let cv = GL.get(c); if (cv) return cv; cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), n = parseInt(c.slice(1, 7), 16), A = a => 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')', r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, a] of [[0, 0.95], [0.2, 0.6], [0.45, 0.25], [0.7, 0.08], [1, 0]]) r.addColorStop(o, A(a)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); GL.set(c, cv); return cv;
  }
  let lite = false; // langsames Gerät: ohne Lichtschein
  const spot = (g, x, y, rx, c, a, ry, mode) => { if (a <= 0.02 || rx <= 0 || (lite && mode === 'lighter')) return; const o = g.globalAlpha, m = g.globalCompositeOperation, s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.globalCompositeOperation = mode; g.globalAlpha = o * cl(a); g.drawImage(glowCv(c), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = o; g.globalCompositeOperation = m; g.imageSmoothingEnabled = s; };
  const glow = (g, x, y, r, c, a = 1, ry = r) => spot(g, x, y, r, c, a, ry, 'lighter'), shade = (g, x, y, r, c, a = 1, ry = r) => spot(g, x, y, r, c, a, ry, 'source-over');
  const al = (g, a, fn) => { if (a <= 0.01) return; const o = g.globalAlpha; g.globalAlpha = o * cl(a); fn(); g.globalAlpha = o; };
  const dot = (g, x, y, r, c, ry = r, rot = 0) => { if (r <= 0.05 || ry <= 0.05) return; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, rot, 0, TAU); g.fill(); };
  const ring = (g, x, y, rx, ry, w, c) => { if (rx <= 0.1 || w <= 0.05) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, Math.max(0.1, ry), 0, 0, TAU); g.stroke(); };
  const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  // geschlossener Umriss [x,y,x,y…], Ecken weich verbunden
  const flow = (g, p, c) => { const n = p.length; g.fillStyle = c; g.beginPath(); g.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2); for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); } g.closePath(); g.fill(); };
  // Band entlang einer Punktfolge: w(u) = halbe Breite, off(u) = seitlicher Versatz
  function ribbon(g, pts, w, c, off) {
    const n = pts.length - 1; if (n < 1) return; const fwd = [], back = [];
    for (let i = 0; i <= n; i++) { const a = pts[i ? i - 1 : 0], b = pts[i < n ? i + 1 : n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, h = w(i / n), o = off ? off(i / n) : 0, x = pts[i][0] + nx * o, y = pts[i][1] + ny * o; fwd.push(x + nx * h, y + ny * h); if (i && i < n) back.push(x - nx * h, y - ny * h); else if (h > 0.25) back.push(x - nx * h, y - ny * h); }
    for (let i = back.length - 2; i >= 0; i -= 2) fwd.push(back[i], back[i + 1]); flow(g, fwd, c);
  }
  // Wischer: Sichel mit dunkler Kontur und heller Schneide, vorn breit, hinten dünn. head und tail laufen von 0 bis 1 über die Bahn at(q)
  const SM = u => 2.62 * Math.pow(u, 0.95) * Math.pow(Math.max(0, 1 - u), 0.5);
  function smear(g, at, w, P, head, tail, side = 1, n = 18) {
    if (head - tail < 0.09) return; w *= 1 - tail * 0.75; const pts = []; for (let i = 0; i <= n; i++) pts.push(at(tail + (head - tail) * i / n));
    if (P === RAMP.fire && FE()) return FE().band(g, pts, u => w * 1.25 * SM(u), u => 1 - u + tail * 0.5, 1);
    for (const [c, k, o] of [[P[0], 1.28, 0], [P[1], 1, 0], [P[2], 0.72, 0.24], [P[3], 0.46, 0.46], [P[5], 0.2, 0.68]]) ribbon(g, pts, u => w * k * SM(u), c, u => side * o * w * SM(u));
  }
  // Funkelstern mit n Zacken; wl = Verhältnis der langen zu den kurzen Zacken
  const star = (g, x, y, L, c, rot = 0, n = 4, inr = 0.16, wl = 1) => { if (L <= 0.2) return; const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? L * inr : L * (i % 4 ? 1 : wl); p.push(x + cos(a) * r, y + sin(a) * r); } poly(g, p, c); };
  const leaf = (g, x, y, L, a, P, dreh = 1, art = 0) => { const pe = PE(); if (pe) return pe.leaf(g, x, y, L * 1.12, a, P === RAMP.grass ? 'gruen' : P.k || 'gold', dreh, art); const ux = cos(a), uy = sin(a), pt = (u, v) => [x + ux * u - uy * v, y + uy * u + ux * v], s = (k, c, o) => { g.fillStyle = c; g.beginPath(); g.moveTo(...pt(-L * k, 0)); g.quadraticCurveTo(...pt(-L * 0.15, L * 0.8 * k + o), ...pt(L * k, 0)); g.quadraticCurveTo(...pt(-L * 0.15, -L * 0.8 * k + o), ...pt(-L * k, 0)); g.fill(); }; s(1.15, P[0], 0); s(1, P[2], 0); s(0.7, P[3], -L * 0.09); g.strokeStyle = P[4]; g.lineWidth = Math.max(0.3, L * 0.09); g.beginPath(); g.moveTo(...pt(-L * 0.9, 0)); g.lineTo(...pt(L * 0.75, 0)); g.stroke(); };
  const heart = (g, x, y, s, c, rot = 0) => { if (s <= 0.2) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0.95); g.bezierCurveTo(-1.5, -0.1, -1.05, -1.15, -0.42, -0.95); g.quadraticCurveTo(-0.08, -0.85, 0, -0.42); g.quadraticCurveTo(0.08, -0.85, 0.42, -0.95); g.bezierCurveTo(1.05, -1.15, 1.5, -0.1, 0, 0.95); g.fill(); g.restore(); };
  // Flammenzunge: Fuß bei x|y, Spitze um sw versetzt
  // v360 Feuer: züngelnde Flamme mit Bauch, welligem Rand, Seitenzunge und Fetzen, die sich oben ablösen (Ideen aus den Vorschauen der Feuer-Pakete von CreativeKind, pimen und dkproductions auf itch.io, alles selbst gemalt)
  const INK = '#16050a'; let licks = 0; // höchstens 60 feine Flammen je Bild, der Rest in der einfachen Form (Tempo)
  const shard = (g, x, y, s, a, c) => { const ux = cos(a), uy = sin(a); g.fillStyle = c; g.beginPath(); g.moveTo(x + ux * s * 1.9, y + uy * s * 1.9); g.quadraticCurveTo(x - uy * s, y + ux * s, x - ux * s * 1.1, y - uy * s * 1.1); g.quadraticCurveTo(x + uy * s * 0.8, y - ux * s * 0.8, x + ux * s * 1.9, y + uy * s * 1.9); g.fill(); };
  const saw = u => { const f = fr(u); return f < 0.78 ? f / 0.78 : (1 - f) / 0.22; }; // langsam auf, schnell ab: Flammenzacken
  function lick(g, x, y, h, w, sw, P, from) {
    const T = performance.now() / 1000, sd = x * 0.31 + y * 0.53 + w, n = h > 26 ? 14 : h > 13 ? 10 : 6, wave = Math.min(1, h / 22), cx = v => x + sw * Math.pow(v, 1.5) + sin(v * 4.4 - T * 10 + sd) * w * 0.5 * v * wave, hw = (v, m) => w * 1.3 * Math.pow(1 - v, 0.72) * (0.84 + 0.34 * sin(Math.min(1, v * 1.7) * Math.PI)) * (1 + (0.5 * saw(v * (h > 20 ? 2.4 : 1.6) - T * 2.6 + sd + m * 0.23) - 0.2) * wave * Math.min(1, v * 5));
    for (const [i, k] of [[from, 1], [from + 1, 0.77], [from + 2, 0.52], [from + 3, 0.27]]) {
      const H = h * (0.3 + 0.7 * k), L = [], R = []; for (let j = 0; j < n; j++) { const v = j / n, f = v * H / h, c = cx(f), q = hw(v, 0) * k, e = hw(v, 2) * k; L.push(c - q, y - v * H); R.push(c + e, y - v * H); }
      const o = [x + w * 0.5 * k, y + w * 0.22 * k, x - w * 0.5 * k, y + w * 0.22 * k, ...L, cx(H / h), y - H]; for (let j = n - 1; j >= 0; j--) o.push(R[j * 2], R[j * 2 + 1]); flow(g, o, P[Math.min(5, i)]);
    }
    if (h > 17) { const m = sin(sd * 3) > 0 ? 1 : -1, f = fr(T * 1.3 + sd), v0 = 0.22 + 0.3 * f, X = cx(v0) + m * hw(v0, 1) * 0.7, Y = y - h * v0, l = h * 0.3 * (1 - f * 0.5); for (const [c, k] of [[P[from], 1], [P[from + 1], 0.55]]) ribbon(g, [[X - m * w * 0.3, Y + l * 0.35], [X + m * w * 0.4, Y], [X + m * w * 0.75, Y - l * 0.5], [X + m * w * 0.5, Y - l]], u => w * 0.42 * k * (1 - u), c); }
    if (h > 12) for (let i = 0; i < (h > 24 ? 3 : 2); i++) { const f = fr(T * 1.7 + i * 0.41 + sd), z = w * 0.42 * (1 - f) + 0.2, X = cx(1) + sin(f * 5 + sd + i * 2) * w * 0.7, Y = y - h * (0.8 + 0.55 * f); shard(g, X, Y, z, -Math.PI / 2 + sin(f * 4 + i) * 0.5, P[from]); shard(g, X, Y + z * 0.3, z * 0.55, -Math.PI / 2 + sin(f * 4 + i) * 0.5, P[from + 2]); }
  }
  const FE = () => root.Feuer && root.Feuer.ready ? root.Feuer : null; // fertig gerechnetes Feuer (feuer.js), sonst die einfache Fassung
  const PE = () => root.Pflanzen && root.Pflanzen.ready ? root.Pflanzen : null; // fertig gerechnete Pflanzen (pflanzen.js), sonst die einfache Fassung
  // Dornenranke entlang einer Punktfolge (Rankenhieb, Lianenpeitsche): runder Stiel mit Licht, dünne Ranke darum, Dornen, geäderte Blätter, Blüte an der Spitze
  const RK = ['#071f0f', '#17592a', '#339440', '#76cc50', '#d6f898'];
  function ranke(pe, g, T, w, t, blu = 0) {
    const n = T.length - 1, W = T.map((p, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
    for (let i = 1; i < n; i += 2) { const [X, Y] = T[i], m = i % 4 === 1 ? 1 : -1, a = W[i] + m * 1.25, l = w(i / n) + 3, c = cos(a), s = sin(a), u = cos(W[i]) * 1.1, v = sin(W[i]) * 1.1; poly(g, [X - u * 1.5, Y - v * 1.5, X + c * (l + 1) + u, Y + s * (l + 1) + v, X + u * 1.5, Y + v * 1.5], '#4a3216'); poly(g, [X - u, Y - v, X + c * l + u, Y + s * l + v, X + u, Y + v], '#fff0c0'); }
    for (const [c, k, o] of [[RK[0], 1.28, 0], [RK[1], 1, 0], [RK[2], 0.7, -0.2], [RK[3], 0.36, -0.42], [RK[4], 0.13, -0.5]]) ribbon(g, T, u => w(u) * k, c, u => w(u) * o);
    ribbon(g, T, u => w(u) * 0.3, RK[0], u => w(u) * 1.05 * sin(u * 26)); ribbon(g, T, u => w(u) * 0.18, RK[3], u => w(u) * 1.05 * sin(u * 26));
    for (let i = 2; i < n; i += 3) { const m = i % 2 ? 1 : -1, [X, Y] = T[i], a = W[i] + m * 0.95 + sin(t * 9 + i) * 0.2; pe.leaf(g, X + cos(a) * 4.6, Y + sin(a) * 4.6, 4.2, a, i % 4 ? 'gruen' : 'tief', 1, i & 1); }
    pe.flower(g, T[n][0], T[n][1], 4.6, blu, t * 3);
  }
  // Tuschebögen: vier schwarze Sicheln mit Glutkante rasen um die Mitte nach außen
  const inkArcs = (g, x, y, R, p, a0, k = 0.62, n = 4, edge = RAMP.fire[2], ink = INK) => { const fe = edge === RAMP.fire[2] && ink === INK && FE(); if (fe) return fireArcs(fe, g, x, y, R, p, a0, k, n); const e = ease(p), rr = R * (0.55 + 0.75 * e), f = 1 - p; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + e * 2.2, T = []; for (let j = 0; j <= 10; j++) { const v = j / 10; T.push([x + cos(a + v * 1.25) * rr * (0.9 + 0.16 * v), y + sin(a + v * 1.25) * rr * (0.9 + 0.16 * v) * k]); } const w = u => R * 0.13 * f * Math.sin(cl(u, 0.02, 0.98) * Math.PI); ribbon(g, T, u => w(u) * 1.35, edge); ribbon(g, T, w, ink); } };
  // Feuer statt Tusche: dünne Strähnen wirbeln nach außen und verglühen
  const fireArcs = (fe, g, x, y, R, p, a0, k, n) => { const e = ease(p), rr = R * (0.5 + 0.8 * e); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + e * 2.6, T = []; for (let j = 0; j <= 9; j++) { const v = j / 9; T.push([x + cos(a + v * 1.5) * rr * (0.78 + 0.26 * v), y + sin(a + v * 1.5) * rr * (0.78 + 0.26 * v) * k]); } fe.band(g, T, u => R * 0.15 * (1 - p) * sin(cl(u, 0.02, 0.98) * Math.PI), u => 0.25 + p * 0.7 + (1 - u) * 0.3, 1, i); } };
  function tongue(g, x, y, h, w, sw, P, from = 1) {
    if (h < 0.6) return; if (P === RAMP.fire && h > 3) { const fe = FE(); if (fe) return fe.flame(g, x, y, h, w, sw); } if (P === RAMP.fire && h > 5 && !lite && licks < 60) { licks++; return lick(g, x, y, h, w, sw, P, from); }
    for (const [i, k] of [[from, 1], [from + 1, 0.76], [from + 2, 0.52], [from + 3, 0.28]]) { const H = h * (0.35 + 0.65 * k), W = w * k, S = sw * k; g.fillStyle = P[Math.min(5, i)]; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.25, y - H * 0.45, x - W * 0.1 + S * 0.3, y - H * 0.55, x + S, y - H); g.bezierCurveTo(x + W * 0.45 + S * 0.5, y - H * 0.55, x + W * 1.3, y - H * 0.35, x + W, y); g.quadraticCurveTo(x, y + W * 0.75, x - W, y); g.fill(); }
  }
  // Eiskristall: Klinge mit Taille und schiefer Spitze, tiefblauer Rücken, weiße Schlifffläche, abgesetzte Kerben; lean = Neigung, sd = Form (gespiegelt, Schulterhöhe)
  const FROST = ['#0d2260', '#2a66d4', '#4fa8f6', '#9fe6ff', '#e0f8ff', '#ffffff'], RIME = ['#143a86', '#3f8ce6', '#78ccfa', '#bdf0ff', '#effcff', '#ffffff']; // RIME: heller, für kleine Kristalle
  function crystal(g, x, y, h, w, lean = 0, P = FROST, sd = 0) {
    if (h < 0.8) return; if (P === RAMP.ice || P === FROST) P = h < 19 ? RIME : FROST; const S = h < 19, n = Math.hypot(1, lean), nx = w / n, ny = w * lean / n, m = h1(sd, 41) < 0.5 && sd ? -1 : 1, d = (h1(sd, 42) - 0.5) * 0.16;
    const q = (v, u) => [x + v * m * nx + lean * h * u, y + v * m * ny - h * u], b0 = q(S ? -0.8 : -0.62, 0), sl = q(S ? -0.92 : -1, (S ? 0.24 : 0.4) + d), nl = q(S ? -0.5 : -0.7, (S ? 0.6 : 0.66) + d), t = q(0.12, S ? 1.08 : 1), sr = q(S ? 0.86 : 0.95, (S ? 0.32 : 0.52) - d), br = q(S ? 0.8 : 0.7, 0), bt = [x, y + w * 0.3], o = Math.min(1.5, 0.35 + w * 0.12);
    g.lineJoin = 'miter'; g.miterLimit = 7; g.strokeStyle = P[0]; g.lineWidth = o * 2; g.beginPath(); g.moveTo(...b0); g.lineTo(...sl); g.lineTo(...nl); g.lineTo(...t); g.lineTo(...sr); g.lineTo(...br); g.lineTo(...bt); g.closePath(); g.stroke(); g.fillStyle = P[2]; g.fill(); g.miterLimit = 10;
    const k0 = q(0.1, 0.02), k1 = q(0.22, 0.5 - d), k2 = q(-0.16, 0.58 + d);
    poly(g, [...k0, ...k1, ...t, ...sr, ...br, ...bt], P[1]); // Schattenseite
    if (!S) { poly(g, [...q(0.52, 0.12), ...q(0.95, 0.52 - d), ...q(0.7, 0)], P[0]); poly(g, [...k1, ...t, ...q(0.62, 0.68), ...q(0.4, 0.6)], P[2]); poly(g, [...b0, ...q(-0.8, 0.2), ...q(-0.46, 0.14), ...q(-0.3, 0.3), ...q(-0.06, 0.1), ...k0, ...bt], P[1]); }
    poly(g, [...sl, ...nl, ...t, ...k2, ...q(-0.34, 0.24 + d), ...q(-0.62, 0.3)], P[3]);
    poly(g, [...q(S ? -0.74 : -0.84, (S ? 0.26 : 0.42) + d), ...nl, ...t, ...q(-0.26, 0.62), ...q(-0.42, 0.5), ...q(-0.5, 0.56)], P[5]); // Glanzfläche mit Kerbe
    if (!S) { poly(g, [...q(-0.12, 0.44), ...q(0.12, 0.56), ...q(0.02, 0.3)], P[4]); poly(g, [...q(0.34, 0.34), ...q(0.5, 0.46), ...q(0.44, 0.22)], P[3]); }
    g.lineJoin = 'miter';
  }
  // Kristallgruppe: Klingen fächern aus einem Punkt auf, die höchste in der Mitte; gr 0–1 = herausgewachsen
  // Fertige Gruppen werden einmal gemalt und als Bild wiederverwendet (viele davon im Blizzard)
  const TUFT = new Map(), TS = 5;
  function tuft(g, x, y, h, sd, gr = 1, lean = 0) {
    h = Math.max(6, Math.round(h / 2) * 2); lean = Math.round(lean * 5) / 5; sd = sd % 8; const id = h + '|' + sd + '|' + lean; let c = TUFT.get(id);
    if (!c) { if (TUFT.size > 90) TUFT.clear(); c = document.createElement('canvas'); c.width = h * 3.2 * TS; c.height = h * 1.6 * TS; const q = c.getContext('2d'); q.scale(TS, TS); q.translate(h * 1.6, h * 1.32); cluster(q, 0, 0, h, sd, 1, lean); TUFT.set(id, c); }
    const sm = g.imageSmoothingEnabled, W = h * 3.2 * (0.6 + 0.4 * gr), H = h * 1.6 * gr; g.imageSmoothingEnabled = true; g.drawImage(c, x - W / 2, y - H * 1.32 / 1.6, W, H); g.imageSmoothingEnabled = sm;
  }
  function cluster(g, x, y, h, sd, gr = 1, lean = 0) {
    const L = h > 22 ? [[-0.36, 0.7, -0.5], [0.38, 0.66, 0.52], [-0.17, 0.86, -0.2], [0.04, 1, 0.04], [0.24, 0.8, 0.3], [-0.5, 0.36, -0.95], [0.52, 0.34, 0.95], [-0.06, 0.42, -0.24], [0.2, 0.32, 0.34]] : [[-0.26, 0.68, -0.46], [0.28, 0.6, 0.5], [0, 1, 0.02], [-0.34, 0.34, -0.95], [0.12, 0.4, 0.3]], m = h1(sd, 43) < 0.5 ? -1 : 1;
    for (const [i, [ox, k, l]] of L.entries()) { const H = h * k * (0.86 + 0.28 * h1(sd, i + 50)) * gr; crystal(g, x + ox * m * h * 0.42, y + (i > (h > 22 ? 4 : 2) ? h * 0.07 : 0), H, h * (0.085 + 0.055 * k) * (0.5 + 0.5 * gr), l * m * (0.8 + 0.4 * h1(sd, i + 60)) + lean, FROST, sd + i * 3 + 1); }
  }
  // Eissplitter: kantig, zwei Schliffe
  function splinter(g, x, y, s, a) { const ux = cos(a) * s, uy = sin(a) * s, A = [x + ux * 1.9, y + uy * 1.9], B = [x - uy * 0.62 + ux * 0.2, y + ux * 0.62 + uy * 0.2], C0 = [x - ux * 1.2, y - uy * 1.2], D = [x + uy * 0.55 - ux * 0.3, y - ux * 0.55 - uy * 0.3]; g.lineJoin = 'miter'; g.strokeStyle = FROST[0]; g.lineWidth = Math.min(1.4, 0.3 + s * 0.16); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C0); g.lineTo(...D); g.closePath(); g.stroke(); g.fillStyle = FROST[2]; g.fill(); poly(g, [...A, ...D, ...C0, x + ux * 0.1, y + uy * 0.1], FROST[5]); }
  // Blitz: immer wieder halbierte Strecke mit seitlichem Versatz, dazu Äste
  function boltPts(x0, y0, x1, y1, seed, amp = 0.36) {
    let p = [[x0, y0], [x1, y1]]; const n = cl(Math.ceil(Math.log2(Math.hypot(x1 - x0, y1 - y0) / 5)), 1, 5);
    for (let k = 0; k < n; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], o = (h1(seed + i * 3.71, k + 1.3) - 0.5) * amp; q.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) * o, (a[1] + b[1]) / 2 + (b[0] - a[0]) * o], b); } p = q; } return p;
  }
  function bolt(g, x0, y0, x1, y1, seed, w, P, br = 2, a = 1) {
    const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return; const paths = [[boltPts(x0, y0, x1, y1, seed), w]], m = paths[0][0], dir = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < br; i++) { const s = m[Math.floor(m.length * (0.2 + 0.6 * h1(seed, i + 5)))], an = dir + (i % 2 ? 1 : -1) * (0.45 + 0.5 * h1(seed, i + 9)), l = Math.min(34, L * (0.18 + 0.2 * h1(seed, i + 13))); paths.push([boltPts(s[0], s[1], s[0] + cos(an) * l, s[1] + sin(an) * l, seed + i + 20), w * 0.5]); }
    const o = g.globalAlpha, op = g.globalCompositeOperation; g.lineCap = g.lineJoin = 'round';
    for (const [c, k, b, md] of [[P[1], 5.5, 0.22, 'lighter'], [P[2], 2.8, 0.45, 'lighter'], [P[2], 1.7, 1, op], [P[4], 1.05, 1, op], ['#ffffff', 0.55, 1, op]]) { if (md === 'lighter' && (lite || w < 0.8)) continue; g.globalCompositeOperation = md; g.globalAlpha = o * a * b; g.strokeStyle = c; for (const [p, h] of paths) { g.lineWidth = h * k; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } }
    g.globalAlpha = o; g.globalCompositeOperation = op; g.lineCap = 'butt'; g.lineJoin = 'miter';
  }
  // Explosion: Ballen aus Feuer, die aufquellen, von weiß über orange zu Rauch abkühlen und aufsteigen
  function blast(g, x, y, r, p, P, sd, smoke = 1) {
    const fe = P === RAMP.fire && FE(); if (fe) { // Feuerball aus wirbelnden Strähnen, Glutring am Boden, Funken; kein Rauch
      const e = ease(cl(p / 0.3)), cy = y - r * 0.35 - p * r * 0.5; glow(g, x, cy, r * (1.8 + e), P[2], 0.85 * cl(1.25 - p * 1.5), r * (1.5 + e * 0.7));
      if (r > 9) fe.floor(g, x, y, r * (0.7 + 1.1 * ease(p)), 1.3 * (1 - p), sd + p * 2.2);
      if (p < 0.9) { if (r > 14) fe.boom(g, x, cy, r * 1.75, r * 1.45, cl(p * 1.12 + 0.1), sd + 2); fe.boom(g, x, cy, r * 1.5, r * 1.4, p * 1.1, sd); }
      if (p < 0.6) for (let i = 0, m = r > 16 ? 7 : 5; i < m; i++) { const a = -Math.PI / 2 + (i / (m - 1) - 0.5) * 2.5, h = r * (1.1 + 0.8 * h1(i, sd)) * sin(cl(p / 0.6 * 1.05 + 0.1) * Math.PI); if (h > 3) fe.flame(g, x + cos(a) * r * 0.5 * e, cy + r * 0.35 + sin(a) * r * 0.2, h, r * 0.13, cos(a) * h * 0.55, i + sd); }
      if (p < 0.14) { const f = 1 - p / 0.14; star(g, x, cy, r * 1.7 * (0.5 + 0.5 * f), P[5], sd, 6, 0.16, 0.7); glow(g, x, cy, r * 1.4 * f, P[4], f); }
      return fe.sparks(g, x, cy, r * 1.15, p, r > 16 ? 26 : r > 9 ? 16 : 10, sd, 0.7);
    }
    const e = ease(cl(p / 0.28)), n = r > 16 ? 13 : 8, L = [];
    if (p < 0.5) glow(g, x, y - r * 0.3, r * (1.5 + e), P[2], 0.75 * (1 - p / 0.5), r * (1.2 + e * 0.7));
    for (let i = 0; i < n; i++) { const u = Math.sqrt((i + 0.4) / n), a = i * 2.4 + sd, h = h1(i, sd); L.push([x + cos(a) * r * 0.72 * u * e, y - r * 0.28 + sin(a) * r * 0.46 * u * e - Math.pow(p, 1.4) * r * (0.55 + h * 0.8), r * (0.3 + 0.2 * h) * (0.45 + 0.75 * e) * (1 - Math.pow(cl((p - 0.3) / 0.7), 1.3) * (0.7 + 0.3 * h)), 1.12 - p * 1.55 - u * 0.24 + h * 0.12]); }
    if (P === RAMP.fire && r > 8 && p < 0.72) { // Feuer: Tuschebögen und Flammenspitzen brechen nach allen Seiten aus dem Ballen
      const q = p / 0.72, m = r > 16 ? 11 : 7, cy = y - r * 0.28; if (r > 12) inkArcs(g, x, cy, r * 1.25, q, sd);
      for (let i = 0; i < m; i++) { const a = i / m * TAU + sd, h = r * (0.85 + 0.6 * h1(i, sd)) * sin(cl(q * 1.15 + 0.12) * Math.PI); if (h < 3) continue; g.save(); g.translate(x + cos(a) * r * 0.42 * e, cy + sin(a) * r * 0.3 * e); g.rotate(a + Math.PI / 2); tongue(g, 0, 0, h, r * 0.17 + 1, sin(i * 2.7) * r * 0.25, P); g.restore(); }
    }
    // vier Hitzestufen, die kühlste zuerst: Ballen einer Stufe verschmelzen zu einer Wolke
    const smk = P === RAMP.dragon ? ['#1a1030', '#33245a', '#54408a'] : SMOKE;
    for (const [lo, hi, Q] of [[-9, 0.2, smk], [0.2, 0.46, [P[0], P[1], P[2]]], [0.46, 0.74, [P[1], P[2], P[3]]], [0.74, 9, [P[3], P[4], P[5]]]]) {
      if (hi === 0.2 && !smoke) continue; const B = L.filter(b => b[3] >= lo && b[3] < hi && b[2] > 0.4); if (!B.length) continue;
      al(g, hi === 0.2 ? 0.62 * cl((1 - p) * 2.4) : 1, () => { for (const [bx, by, s] of B) dot(g, bx, by, s, Q[0]); for (const [bx, by, s] of B) dot(g, bx - s * 0.1, by - s * 0.15, s * 0.82, Q[1]); B.forEach(([bx, by, s], i) => { if (i % 3 !== 1) dot(g, bx - s * 0.2, by - s * 0.3, s * 0.46, Q[2]); }); });
    }
    if (p < 0.16) { const f = 1 - p / 0.16; dot(g, x, y - r * 0.3, r * 0.75 * f + r * 0.2, P[5], r * 0.55 * f + r * 0.15); star(g, x, y - r * 0.3, r * 1.7 * (0.5 + 0.5 * f), P[5], sd, 6, 0.2, 0.7); }
    if (P === RAMP.fire && r > 8) for (let i = 0; i < 9; i++) { const f = cl(p * 1.25 - h1(i, 8) * 0.25); if (f <= 0 || f >= 1) continue; const a = i * 2.4 + sd, X = x + cos(a) * r * (0.5 + f * 0.9), Y = y - r * 0.4 + sin(a) * r * 0.5 - f * f * r * 1.3, z = (1 - f) * (1.4 + r * 0.07); shard(g, X, Y, z, -Math.PI / 2 + cos(a) * 0.7, P[2]); shard(g, X, Y, z * 0.55, -Math.PI / 2 + cos(a) * 0.7, P[4]); }
    al(g, 1 - p, () => { ring(g, x, y, r * (0.35 + ease(p) * 1.05), r * (0.35 + ease(p) * 1.05) * 0.58, 2.6 * (1 - p), P[3]); ring(g, x, y, r * (0.2 + ease(p) * 0.95), r * (0.2 + ease(p) * 0.95) * 0.58, 1.1 * (1 - p), P[5]); });
  }
  const dropShape = (g, x, y, r, a, P) => { const ux = cos(a), uy = sin(a), s = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - ux * r * 2.3 * k, y - uy * r * 2.3 * k); g.quadraticCurveTo(x - ux * r * 0.6 - uy * r * k, y - uy * r * 0.6 + ux * r * k, x - uy * r * k, y + ux * r * k); g.arc(x, y, r * k, a + Math.PI / 2, a - Math.PI / 2, true); g.quadraticCurveTo(x - ux * r * 0.6 + uy * r * k, y - uy * r * 0.6 - ux * r * k, x - ux * r * 2.3 * k, y - uy * r * 2.3 * k); g.fill(); }; s(1.18, P[0]); s(1, P[2]); s(0.66, P[3]); dot(g, x + uy * r * 0.35 - ux * r * 0.1, y - Math.abs(ux) * r * 0.38, r * 0.26, P[5]); };
  const bubble = (g, x, y, r, P) => { al(g, 0.32, () => dot(g, x, y, r, P[2])); g.strokeStyle = P[4]; g.lineWidth = Math.max(0.5, r * 0.16); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = P[5]; g.lineWidth = Math.max(0.45, r * 0.2); g.beginPath(); g.arc(x, y, r * 0.66, 3.5, 4.6); g.stroke(); dot(g, x + r * 0.38, y + r * 0.4, r * 0.13, P[5]); };
  const stone = (g, x, y, r, rot, sd) => { const p = k => { const q = []; for (let i = 0; i < 8; i++) { const a = rot + i / 8 * TAU, l = r * k * (0.82 + 0.34 * h1(i, sd)); q.push(x + cos(a) * l, y + sin(a) * l); } return q; }; poly(g, p(1.18), '#2a1a10'); poly(g, p(1), '#7a5436'); const o = p(0.62); for (let i = 0; i < o.length; i += 2) { o[i] -= r * 0.2; o[i + 1] -= r * 0.26; } poly(g, o, '#b08658'); dot(g, x - r * 0.36, y - r * 0.46, r * 0.17, '#e8cfa0'); };
  function orb(g, x, y, s, P) { glow(g, x, y, s * 3, P[2], 0.7); dot(g, x, y, s + 0.9, P[0]); dot(g, x, y, s, P[2]); dot(g, x - s * 0.12, y - s * 0.14, s * 0.72, P[3]); dot(g, x - s * 0.22, y - s * 0.26, s * 0.36, P[5]); }

  // ======== Geschosse ========
  const ARC = { fire: 10, water: 6, psychic: 4, fighting: 24, normal: 5 };
  function shot(A, f, t) {
    if (t < f.t0 || t > f.t1) return true;
    const g = A.ctx, P = C(f.k), d = (f.src && f.src.def) || {}, L = Math.hypot(f.bx - f.ax, f.by - f.ay) || 1, H = ARC[f.k] || 0, at = q => [f.ax + (f.bx - f.ax) * q, f.ay + (f.by - f.ay) * q - sin(cl(q) * Math.PI) * H];
    const p = (t - f.t0) / (f.t1 - f.t0), [x, y] = at(p), b = at(p + 0.03), an = Math.atan2(b[1] - y, b[0] - x), ux = cos(an), uy = sin(an), sd = f.seed || 0;
    // Schweif auf der echten Flugbahn; wob = Schlängeln quer dazu
    const tail = (len, n = 10, wob = 0, ph = 0, fq = 5) => { const o = [], s = Math.min(p, len / L); for (let i = 0; i <= n; i++) { const u = i / n, [a, c] = at(p - s * u), w = sin(u * fq - t * 26 + ph) * wob * u; o.push([a - uy * w, c + ux * w]); } return o; }, thin = w => u => w * Math.pow(1 - u, 0.8);
    switch (f.k) {
      case 'fire': { // Feuerball mit flatterndem Flammenschweif, Fetzen bleiben zurück
        const fe = FE(); if (fe) { glow(g, x, y, 24, P[2], 1); for (const [l, w, wob, ph] of [[46, 2.6, 7, 0], [46, 2.6, 7, 3.1], [40, 5.6, 3, 1]]) fe.band(g, tail(l, 12, wob, ph), u => w * Math.pow(1 - u, 0.7), u => u * 1.1, -1, ph); fe.boom(g, x, y, 11.5, 11.5, 0.32 + 0.06 * sin(t * 30), t * 9); glow(g, x + ux, y + uy, 7, P[5], 1);
          for (let i = 0; i < 6; i++) { const q = p - (12 + i * 9) / L, f = fr(t * 2 + i * 0.3); if (q > 0) { const [a, c] = at(q); dot(g, a + sin(i * 3 + t * 9) * 6, c - f * 6, 1 - f * 0.6, i % 2 ? P[4] : P[2]); } } break; }
        glow(g, x, y, 20, P[2], 0.9); ribbon(g, tail(34, 11, 5, 1), thin(5.6), P[0]); ribbon(g, tail(31, 11, 5, 1), thin(4.6), P[1]);
        g.save(); g.translate(x, y); g.rotate(an - Math.PI / 2); for (const [o, h, k] of [[-3.4, 17, 2.6], [3.4, 19, 2.6], [0, 27, 5]]) tongue(g, o, 1, h, k, sin(t * 21 + o) * 5, P); g.restore();
        for (let i = 0; i < 4; i++) { const q = p - (15 + i * 8) / L, f = fr(t * 2 + i * 0.3); if (q > 0) { const [a, c] = at(q); shard(g, a + sin(i * 3 + t * 9) * 5, c - f * 5, 2 * (1 - f * 0.6), an + Math.PI, i % 2 ? P[2] : P[3]); } }
        dot(g, x, y, 6, P[1]); dot(g, x + ux * 0.6, y + uy * 0.6, 5, P[2]); dot(g, x + ux * 1.2, y + uy * 1.2, 3.8, P[4]); dot(g, x + ux * 1.6, y + uy * 1.6, 2.4, P[5]); g.strokeStyle = P[5]; g.lineWidth = 0.9; g.beginPath(); g.arc(x, y, 6.6, an - 0.9, an + 0.9); g.stroke(); }
        break;
      case 'water': glow(g, x, y, 12, P[2], 0.4); ribbon(g, tail(24, 10, 2.2, 0, 7), thin(3), P[1]); ribbon(g, tail(18, 10, 2.2, 0.6, 7), thin(1.7), P[3]); dropShape(g, x, y, 4.1 + sin(t * 30) * 0.3, an, P); for (let i = 0; i < 3; i++) { const q = p - (13 + i * 7) / L; if (q > 0) { const [a, c] = at(q); dot(g, a + sin(i * 4 + t * 14) * 2.4, c + 2 + i, 1.5 - i * 0.28, P[3]); } } break;
      case 'grass': { const T = tail(22, 9, 3, sd); ribbon(g, T, thin(1.6), P[1]); ribbon(g, T, thin(0.7), P[4]); leaf(g, x, y, 6.2, t * 22 + sd, P); if (!d.volley) for (let i = 1; i < 3; i++) { const q = p - i * 9 / L; if (q > 0) { const [a, c] = at(q); leaf(g, a + sin(t * 17 + i * 2) * 4, c + cos(t * 15 + i * 2) * 3, 3.2, t * 18 + i, P); } } break; }
      case 'electric': { const k = Math.floor(t * 24), T = at(Math.max(0, p - 26 / L)); glow(g, x, y, 16, P[2], 0.75); bolt(g, T[0], T[1], x, y, sd + k, 1.1, P, 1, 0.9); for (let i = 0; i < 3; i++) { const a = h1(k, i) * TAU; bolt(g, x, y, x + cos(a) * 9, y + sin(a) * 9, k + i * 7, 0.6, P, 0); } dot(g, x, y, 3.8, P[2]); dot(g, x, y, 2.6, P[4]); dot(g, x, y, 1.6, '#ffffff'); break; }
      case 'psychic': glow(g, x, y, 15, P[2], 0.75); for (const s of [0, Math.PI]) { ribbon(g, tail(26, 12, 5.5, s, 7), thin(1.8), P[1]); ribbon(g, tail(24, 12, 5.5, s, 7), thin(0.9), P[3]); } orb(g, x, y, 3.8 + sin(t * 30) * 0.35, P); g.save(); g.translate(x, y); g.rotate(t * 5); ring(g, 0, 0, 7.4, 2.6, 0.7, P[4]); g.restore(); break;
      case 'fighting': { const q = f.ay + (f.by - f.ay) * p + 14; al(g, 0.35, () => dot(g, x, q, 5, '#000000', 2)); al(g, 0.5, () => ribbon(g, tail(18, 8, 1, 0), thin(3), '#9a7a58')); stone(g, x, y, 5.4 + (d.fat || 0), t * 11, 3 + Math.floor(sd)); break; }
      case 'dark': glow(g, x, y, 15, P[2], 0.8); for (let i = 0; i < 4; i++) ribbon(g, tail(17 + i * 4, 10, 3 + i * 1.6, i * 1.7), thin(2), i % 2 ? P[2] : P[1]); dot(g, x, y, 5, P[3]); dot(g, x, y, 4.2, P[0]); g.strokeStyle = P[4]; g.lineWidth = 0.7; g.beginPath(); g.arc(x, y, 3.1, t * 9, t * 9 + 2.2); g.stroke(); break;
      case 'metal': for (let i = 0; i < 3; i++) { const q = p * 1.25 - i * 0.12; if (q < 0 || q > 1) continue; const [a, c] = at(q), o = (i - 1) * 4, X = a - uy * o, Y = c + ux * o, r = t * 26 + i; al(g, 0.6, () => ribbon(g, [[X - ux * 15, Y - uy * 15], [X - ux * 7, Y - uy * 7], [X, Y]], u => u * 1.2, P[3])); star(g, X, Y, 5.4, P[0], r, 4, 0.34); star(g, X, Y, 4.6, P[3], r, 4, 0.3); star(g, X, Y, 3.4, P[5], r + 0.12, 4, 0.18); dot(g, X, Y, 0.8, P[1]); } break;
      case 'dragon': glow(g, x, y, 17, P[2], 0.75); ribbon(g, tail(32, 12, 5, 0, 6), thin(4), P[1]); ribbon(g, tail(29, 12, 5, 0.5, 6), thin(2.6), P[2]); ribbon(g, tail(26, 12, 5, 3.3, 6), thin(2.4), P[3]); ribbon(g, tail(19, 12, 4, 3.6, 6), thin(1.2), P[4]); dot(g, x, y, 5.2, P[1]); dot(g, x, y, 4.3, P[2]); dot(g, x + ux * 0.8, y + uy * 0.8, 3.2, P[3]); dot(g, x + ux * 1.4, y + uy * 1.4, 1.9, P[5]); break;
      case 'fairy': { glow(g, x, y, 14, P[2], 0.6); const T = tail(26, 10, 2.6, 0); ribbon(g, T, thin(2.6), P[2]); ribbon(g, T, thin(1.2), P[4]); for (let i = 1; i < 4; i++) { const q = p - i * 8 / L; if (q > 0) { const [a, c] = at(q); star(g, a + sin(i * 5 + t * 9) * 4, c + cos(i * 3 + t * 8) * 4, 2.6 * (1 - i * 0.16) * (0.6 + 0.4 * sin(t * 24 + i)), P[5], t * 3); } } const s = 5 + sin(t * 26) * 0.5; heart(g, x, y, s + 1, P[0], sin(t * 11) * 0.2); heart(g, x, y, s, P[2], sin(t * 11) * 0.2); heart(g, x - 0.7, y - 0.7, s * 0.6, P[3], sin(t * 11) * 0.2); dot(g, x - s * 0.42, y - s * 0.46, s * 0.17, P[5]); break; }
      case 'ice': glow(g, x, y, 13, P[2], 0.5); ribbon(g, tail(20, 8), thin(2), P[2]); ribbon(g, tail(14, 7), thin(0.9), '#ffffff'); splinter(g, x, y, 4.8, Math.atan2(uy, ux)); break;
      default: { glow(g, x, y, 14, '#ffe9a0', 0.6); const T = tail(28, 10, 1.4, 0); ribbon(g, T, thin(3), '#ffd86a'); ribbon(g, T, thin(1.5), '#fffbe0'); const r = t * 10; star(g, x, y, 7.4, '#8a5a14', r, 5, 0.52); star(g, x, y, 6.2, '#ffd23f', r, 5, 0.5); star(g, x, y, 4.2, '#fff6c8', r, 5, 0.46); }
    }
    if (d.bubble) bubble(g, x, y, 9 + sin(t * 20) * 0.5, RAMP.ice); // Schild-Geschosse: in einer Blase
    if (d.allyHeal) for (let i = 0; i < 3; i++) { const q = fr(t * 1.8 + i / 3), X = x + sin(i * 2.6 + t * 5) * 7, Y = y - 2 - q * 9; al(g, sin(q * Math.PI), () => { g.fillStyle = '#6dff7a'; g.fillRect(X - 1.8, Y - 0.55, 3.6, 1.1); g.fillRect(X - 0.55, Y - 1.8, 1.1, 3.6); }); }
    return true;
  }

  // ======== Treffer ========
  function hit(A, f, t) {
    const g = A.ctx, p = (t - f.t0) / f.dur; if (p < 0 || p > 1) return true;
    const P = C(f.k), x = f.x, y = f.y, sd = f.seed || 0, e = ease(p), inv = 1 - p, wave = (r, c, w, k = 0.75) => al(g, inv, () => ring(g, x, y, r, r * k, w * inv, c));
    const fly = (n, R, fn, up = 0.8) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + sd, h = h1(i, sd), r = R * e * (0.6 + 0.5 * h); fn(x + cos(a) * r, y + sin(a) * r * 0.75 - sin(p * Math.PI) * 7 * up * h + p * p * 7, a, h, i); } };
    switch (f.k) {
      case 'fire': blast(g, x, y + 5, 11, p, P, sd); break;
      case 'water': { wave(4 + 15 * e, P[4], 2.4, 0.42); wave(2 + 10 * e, P[2], 2, 0.42); for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 8), v = 15 + h1(i, sd) * 9, X = x + cos(a) * v * e, Y = y + 6 + sin(a) * v * 1.25 * e + p * p * 22; dropShape(g, X, Y, (2.3 - i % 3 * 0.45) * (1 - p * 0.7), Math.atan2(sin(a) * v * inv + p * 22, cos(a) * v), P); } if (p < 0.25) dot(g, x, y + 2, 9 * (1 - p * 3), P[5], 6 * (1 - p * 3)); break; }
      case 'grass': wave(4 + 14 * e, P[3], 2.2); fly(7, 19, (X, Y, a, h, i) => al(g, inv * 2, () => leaf(g, X, Y, 3.4 + h * 1.6, a + t * 11 * (i % 2 ? 1 : -1), P))); if (p < 0.35) star(g, x, y, 13 * (1 - p / 0.35), P[4], sd, 6, 0.24); break;
      case 'electric': { const k = Math.floor(t * 26); if (p < 0.65) bolt(g, x + sin(sd) * 12, A.view.y, x, y, sd + k, 1.7 * (1 - p), P, 2, p < 0.35 || k % 2 ? 1 : 0.35); for (let i = 0; i < 4; i++) { const a = h1(k, i + sd) * TAU, r = 9 + 9 * e; bolt(g, x + cos(a) * 3, y + sin(a) * 3, x + cos(a) * r, y + sin(a) * r * 0.8, k + i, 0.75 * inv, P, 0); } glow(g, x, y, 20, P[2], 0.8 * inv); wave(4 + 14 * e, P[4], 1.8); break; }
      case 'psychic': glow(g, x, y, 22, P[2], 0.6 * inv); for (let i = 0; i < 3; i++) { const q = p * 1.45 - i * 0.2; if (q <= 0 || q >= 1) continue; al(g, 1 - q, () => { ring(g, x, y, q * 19, q * 14, 3 * (1 - q), P[1 + i % 2]); ring(g, x, y, q * 18, q * 13, 1.2 * (1 - q), P[4]); }); } if (p < 0.4) star(g, x, y, 14 * (1 - p / 0.4), P[5], p * 2, 4, 0.14); break;
      case 'fighting': if (p < 0.4) { const s = p / 0.4, r = 7 + 8 * ease(s); al(g, 1.5 - s * 1.3, () => { star(g, x, y, r * 1.1, P[1], sd, 9, 0.56, 0.8); star(g, x, y, r * 0.92, '#ffd23f', sd, 9, 0.52, 0.8); star(g, x, y, r * 0.6 * (1 - s * 0.6), P[5], sd, 9, 0.5, 0.8); }); } for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, X = x + s * (6 + (12 + i * 2) * e), Y = y + 12 - i - 4 * e; al(g, inv * 0.8, () => { dot(g, X, Y, (4.6 - i * 0.4) * (0.5 + e * 0.6), '#7a6450'); dot(g, X - 0.7, Y - 1, (3.2 - i * 0.3) * (0.5 + e * 0.6), '#b89c7c'); }); } break;
      case 'dark': glow(g, x, y, 21, P[2], 0.7 * inv); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + sd, r = 19 * e, T = []; for (let j = 0; j <= 6; j++) { const u = j / 6, q = r * (0.25 + 0.75 * u), b = a + sin(u * 3 + i) * 0.5 + p; T.push([x + cos(b) * q, y + sin(b) * q * 0.8]); } ribbon(g, T, u => 2.6 * (1 - u) * inv, P[i % 2 ? 1 : 2]); ribbon(g, T, u => 1 * (1 - u) * inv, P[3]); } dot(g, x, y, 7 * inv, P[3], 6 * inv); dot(g, x, y, 5.8 * inv, P[0], 5 * inv); break;
      case 'metal': { const s = p < 0.2 ? p / 0.2 : (1 - p) / 0.8; glow(g, x, y, 18, P[3], 0.6 * s); star(g, x, y, 21 * s, P[4], 0, 4, 0.08); star(g, x, y, 11 * s, P[5], Math.PI / 4, 4, 0.14); wave(3 + 15 * e, P[3], 1.3); fly(9, 23, (X, Y, a) => al(g, inv * 1.6, () => ribbon(g, [[X, Y], [X - cos(a) * 3, Y - sin(a) * 2.4], [X - cos(a) * 7 * inv, Y - sin(a) * 5.6 * inv]], u => 0.9 * (1 - u), '#ffe9a0')), 0.3); break; }
      case 'dragon': blast(g, x, y + 5, 9.5, p, P, sd, 0); wave(4 + 18 * e, P[2], 2.4); wave(2 + 13 * e, P[3], 1.6); break;
      case 'fairy': wave(3 + 15 * e, P[3], 2); if (p < 0.3) star(g, x, y, 14 * (1 - p / 0.3), P[5], 0, 8, 0.3, 0.6); for (let i = 0; i < 4; i++) { const a = -Math.PI * (0.2 + 0.2 * i), X = x + cos(a) * 15 * e, Y = y + sin(a) * 9 * e - p * 11 + sin(t * 7 + i) * 1.2, s = (3.2 + i % 2) * Math.min(1, p * 6) * cl(inv * 2.4); heart(g, X, Y, s + 0.7, P[1], sin(t * 6 + i) * 0.25); heart(g, X, Y, s, P[i % 2 ? 3 : 2], sin(t * 6 + i) * 0.25); dot(g, X - s * 0.4, Y - s * 0.45, s * 0.18, P[5]); } fly(6, 21, (X, Y, a, h, i) => star(g, X, Y, 3 * inv * (0.5 + 0.5 * sin(t * 22 + i * 2)), P[5], 0)); break;
      case 'ice': wave(4 + 15 * e, P[4], 2); if (p < 0.3) star(g, x, y, 15 * (1 - p / 0.3), P[5], sd, 6, 0.18); fly(8, 20, (X, Y, a, h) => splinter(g, X, Y, (2.4 + h * 1.8) * inv, a + p * 5)); break;
      default: wave(4 + 16 * e, P[4], 2.6); wave(2 + 11 * e, P[2], 1.6); if (p < 0.4) { star(g, x, y, 15 * (1 - p / 0.4), P[5], sd, 8, 0.3, 0.6); } fly(5, 20, (X, Y, a, h, i) => star(g, X, Y, 3 * inv, i % 2 ? '#ffe9a0' : P[5], t * 8 + i, 5, 0.48));
    }
    return true;
  }

  // ======== Einschläge, Hiebe, Strahlen ========
  // Strahl in eigenen Koordinaten zeichnen: x läuft vom Angreifer weg, y quer dazu
  const along = (g, s, fn) => { const L = Math.hypot(s.x2 - s.x, s.y2 - s.y); if (L < 6) return; g.save(); g.translate(s.x, s.y - 12); g.rotate(Math.atan2(s.y2 - s.y, s.x2 - s.x)); fn(L); g.restore(); };
  // Umriss eines Strahls von a bis b mit halber Breite hw(x), vorn rund
  const jet = (g, a, b, hw, c, cap = 8) => { if (b - a < 2) return; const P = [], n = Math.max(6, Math.ceil((b - a) / 3.5)), H = x => hw(x) * Math.sqrt(cl(1 - Math.pow(cl((x - b + cap) / cap), 2))) * Math.sqrt(cl((x - a) / 5 + 0.25)); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; P.push(x, -H(x)); } for (let i = n; i >= 0; i--) { const x = a + (b - a) * i / n; P.push(x, H(x) * 0.98); } flow(g, P, c); };
  const START = 13;
  const claw = (n, gap, w, tilt) => (A, s, t, p) => { // n Kratzer nebeneinander
    const g = A.ctx, P = C(s.k), m = s.alt ? -1 : 1, cy = s.y - 15; glow(g, s.x, cy, 24, P[2], 0.6 * (1 - p), 20);
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap, d = i * 0.07, head = ease(cl((p - d) / 0.24)), end = Math.pow(cl((p - d - 0.26) / 0.62), 1.4), len = i === (n >> 1) ? 1 : 0.86; smear(g, q => { const b = q * 2 - 1; return [s.x + m * (o + b * tilt + (1 - b * b) * 3.4), cy + b * 19 * len + (1 - b * b) * -1]; }, w, P, head, end, -m, 14); }
    if (p > 0.16 && p < 0.55) { const q = (p - 0.16) / 0.39; star(g, s.x + m * tilt, cy + 16, 10 * (1 - q), P[5], 0.3, 4, 0.14); }
  };
  // Kiefer mit gebogenen Reißzähnen: schnappt zu, Funken an den Spitzen, reißt wieder auf
  const jaws = volt => (A, s, t, p) => {
    const g = A.ctx, P = /^Gift/.test((s.def && s.def.n) || '') ? RAMP.dark : C(s.k), x = s.x, y = s.y - 15, c = Math.pow(cl(p / 0.32), 2.2), open = 15 * (1 - c) + 7 * Math.pow(cl((p - 0.62) / 0.38), 1.5), a = p > 0.62 ? 1 - (p - 0.62) / 0.38 : Math.min(1, p * 12 + 0.3);
    const tooth = (X, Y, l, w, d, b) => { for (const [k, col, o] of [[1.3, P[0], 0], [1, P[3], 0], [0.62, P[5], -w * 0.22]]) { const W = w * k, L = l * (k > 1 ? 1.12 : k < 1 ? 0.8 : 1); g.fillStyle = col; g.beginPath(); g.moveTo(X - W + o, Y); g.quadraticCurveTo(X - W * 0.7 + o, Y + d * L * 0.55, X + b + o, Y + d * L); g.quadraticCurveTo(X + W * 0.9 + o, Y + d * L * 0.5, X + W + o, Y); g.closePath(); g.fill(); } };
    glow(g, x, y, 30, P[2], 0.6 * a); al(g, a, () => { for (const [d, len] of [[1, [7, 14, 9, 8, 9, 14, 7]], [-1, [6, 9, 12, 7, 12, 9, 6]]]) { const Y = y - d * (9.5 + open), T = []; for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; T.push([x + u * 21, Y - d * (1 - u * u) * 5]); } len.forEach((l, i) => { const u = (i - 3) / 3; tooth(x + u * 16.5, Y - d * (1 - u * u) * 4, l, 2.6, d, -u * 1.6); }); ribbon(g, T, u => 1 + 3 * sin(cl(u, 0.02, 0.98) * Math.PI), P[0]); ribbon(g, T, u => 0.4 + 2.4 * sin(cl(u, 0.02, 0.98) * Math.PI), P[1]); ribbon(g, T, u => 0.9 * sin(cl(u, 0.02, 0.98) * Math.PI), P[2], u => -d * sin(u * Math.PI)); } });
    if (volt) { const k = Math.floor(t * 26); al(g, a, () => { for (let i = 0; i < 3; i++) { const X = x + (i - 1) * 12; bolt(g, X, y - 9 - open * 0.7, X + (h1(k, i) - 0.5) * 12, y + 8 + open * 0.7, k + i * 3, 1.1, P, 1); } }); }
    if (p > 0.26 && p < 0.6) { const q = (p - 0.26) / 0.34; star(g, x, y, 17 * (1 - q), P[5], s.seed, 6, 0.2, 0.65); al(g, 1 - q, () => ring(g, x, y, 8 + q * 16, 6 + q * 12, 2.2 * (1 - q), P[4])); }
  };
  const skyBolt = big => (A, s, t, p) => {
    const g = A.ctx, P = C(s.k), x = s.x, y = s.y, r = s.r || 12, k = Math.floor(t * 24), top = s.cy != null ? s.cy + 4 : A.view.y - 2, x0 = s.cx != null ? s.cx : x + sin(s.seed) * 13, inv = 1 - p, e = ease(p), on = p < 0.34 || (p < 0.72 && k % 3);
    al(g, inv, () => { ring(g, x, y, r * (0.25 + e), r * (0.25 + e) * 0.56, 2.6 * inv, P[3]); ring(g, x, y, r * (0.1 + e * 0.75), r * (0.1 + e * 0.75) * 0.56, 1.1 * inv, P[5]); });
    for (let i = 0, n = big ? 6 : 3; i < n; i++) { const a = i / n * TAU + s.seed + h1(k, i) * 0.7, R = r * (0.45 + 0.75 * e); if (p < 0.8) bolt(g, x + cos(a) * 3, y + sin(a) * 2, x + cos(a) * R, y + sin(a) * R * 0.56, k + i * 5, (big ? 0.95 : 0.65) * inv, P, big ? 1 : 0); } // Strom kriecht über den Boden
    if (on) { glow(g, x, y - 5, r * 1.5, P[2], 0.85 * inv, r * 1.1); bolt(g, x0, top, x, y - 3, s.seed + (p < 0.3 ? 0 : k), (big ? 3 : 1.6) * (1 - p * 0.7), P, big ? 4 : 2, p < 0.34 ? 1 : 0.6); }
    if (p < 0.28) { const f = 1 - p / 0.28; dot(g, x, y - 3, (big ? 9 : 5) * f, '#ffffff', (big ? 6 : 3.4) * f); star(g, x, y - 4, (big ? 24 : 13) * f, P[4], s.seed, 6, 0.14, 0.6); }
  };
  // ---- Schemenriss (Giratina) ---- Ideen aus den Vorschauen „Dark Spell Effect“ (pimen: schwarze Schemen mit Magenta-Rand, Rautensplitter, schwarze Sichel mit weißer Schneide) und „PVFX Foundry“ (Risse, die aufklappen und zufallen)
  const PH = ['#0c0414', '#2c0c48', '#6d1fa6', '#d14bf0', '#ffc4ff', '#ffffff'], RED = ['#6e0c1c', '#a8142a'], CLAW = [PH[2], PH[0], PH[0], PH[1], PH[3], PH[3]]; // CLAW: schwarze Krallen mit schmaler Magenta-Schneide
  const diamond = (g, x, y, s, c) => star(g, x, y, s, c, 0, 4, 0.55, 0.7);
  // Riss im Boden: gezackte Linse, L halbe Länge, H halbe Höhe, an Neigung, o = wie weit offen
  function gash(g, x, y, L, H, an, o, t, sd) {
    if (o < 0.03) return; const ca = cos(an), sa = sin(an), shape = (k, j) => { const p = [], n = 9; for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const u = (s < 0 ? i : n - i) / n * 2 - 1, z = (h1(i + s * 20, sd) - 0.5) * j, a = u * L * k * (0.7 + 0.3 * o), b = s * H * k * o * Math.pow(1 - u * u, 0.7) * (0.8 + z) + sin(t * 9 + i * 1.7 + s) * 0.35; p.push(x + ca * a - sa * b, y + (sa * a + ca * b) * 0.8); } return p; };
    glow(g, x, y, L * 1.5, PH[3], 0.55 * o, H * 2.6); poly(g, shape(1.34, 1.1), PH[1]); poly(g, shape(1.17, 1), PH[3]); poly(g, shape(1.06, 0.9), PH[4]); poly(g, shape(1, 0.9), PH[0]);
    for (let i = 0; i < 3; i++) { const u = -0.55 + i * 0.5, v = sin(t * 5 + i * 2.1) * 0.2, T = []; for (let j = 0; j <= 5; j++) { const q = j / 5, a = (u + q * 0.42) * L * 0.8, b = (v + (i - 1) * 0.28 + sin(q * 5 + t * 6 + i) * 0.1) * H * o; T.push([x + ca * a - sa * b, y + (sa * a + ca * b) * 0.8]); } ribbon(g, T, q => 1.05 * sin(cl(q, 0.05, 0.95) * Math.PI) * o, RED[i % 2]); } // dunkelrote Striche in der Schwärze
    for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7 * 2 - 1, h = (6 + 7 * h1(i, sd)) * o * (1 - u * u * 0.6) * (0.75 + 0.25 * sin(t * 13 + i * 2)), X = x + ca * u * L * 0.8, Y = y + sa * u * L * 0.64, T = []; for (let j = 0; j <= 5; j++) { const q = j / 5; T.push([X + sin(q * 4 + t * 8 + i) * 2.2 * q, Y - h * q]); } al(g, 0.9, () => { ribbon(g, T, q => 2.2 * (1 - q), PH[1]); ribbon(g, T, q => 1.3 * (1 - q), PH[0]); }); } // Schemen steigen auf
  }
  const gashAn = c => Math.atan2(c.uy, c.ux) + Math.PI / 2 > Math.PI / 2 ? 0.28 : -0.28;
  // Aufreißen (0,75 s): zwei Klauenhiebe in den Boden, danach klafft der Riss auf
  function tear(A, c, t, p) {
    const g = A.ctx, x = c.ax + c.ux * 21, y = c.ay + c.uy * 16 + 2, sd = c.seed || 0, m = c.ux < 0 ? -1 : 1, o = p < 0.24 ? 0 : p < 0.56 ? 0.3 * ease(cl((p - 0.24) / 0.12)) : 0.3 + 0.7 * ease(cl((p - 0.56) / 0.3));
    shade(g, x, y, 30, PH[0], 0.75 * cl(p * 3), 15);
    al(g, cl((p - 0.24) * 6), () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + sd, T = []; for (let j = 0; j <= 5; j++) { const q = j / 5, R = 8 + q * (14 + 9 * h1(i, sd)) * cl((p - 0.24) * 2.2); T.push([x + cos(a + (h1(i * 7 + j, sd) - 0.5) * 0.5) * R, y + sin(a + (h1(i * 7 + j, sd) - 0.5) * 0.5) * R * 0.55]); } ribbon(g, T, q => 1.3 * (1 - q), PH[0]); ribbon(g, T, q => 0.5 * (1 - q), i % 3 ? PH[3] : RED[1]); } }); // Sprünge im Boden
    gash(g, x, y, 21, 8.5, gashAn(c), o, t, sd);
    for (const [s0, dir] of [[0.08, m], [0.4, -m]]) { const q = (p - s0) / 0.34; if (q <= 0 || q >= 1) continue; for (let i = 0; i < 3; i++) { const d = i * 0.06, head = ease(cl((q - d) / 0.42)), end = Math.pow(cl((q - d - 0.36) / 0.55), 1.3), O = (i - 1) * 8; smear(g, v => { const b = v * 2 - 1; return [x + dir * b * 21 + O * 0.35, y - 15 + v * 19 + O * 0.75 - (1 - b * b) * 7]; }, 4.6, CLAW, head, end, dir, 14); } if (q > 0.3 && q < 0.6) star(g, x + dir * 15, y + 3, 9 * (1 - (q - 0.3) / 0.3), PH[5], 0.4, 4, 0.14); } // Schattenklauen
    for (let i = 0; i < 8; i++) { const v = fr(t * 1.5 + i * 0.37), a = i * 2.4, R = p > 0.56 ? (1 - v) * 27 : v * 20; al(g, cl((p - 0.2) * 5) * sin(v * Math.PI), () => diamond(g, x + cos(a) * R, y + sin(a) * R * 0.6 - 5 - sin(v * 3) * 5, 2.3, i % 4 ? (i % 2 ? PH[3] : PH[0]) : RED[1])); }
    if (Math.random() < 0.5 * p) A.part(x + (Math.random() - 0.5) * 30, y, (Math.random() - 0.5) * 10, -20 - Math.random() * 25, 0.5, Math.random() < 0.6 ? PH[2] : PH[0], 1);
  }
  const strike = {
    riftGate: (A, s, t, p) => gash(A.ctx, s.x, s.y, 21, 8.5, 0.28, s.out ? Math.min(1, p * 9) * (p > 0.4 ? 1 - ease((p - 0.4) / 0.6) : 1) : p < 0.4 ? 1.12 : 1.12 * (1 - ease((p - 0.4) / 0.6)), t, s.seed),
    riftDash: (A, s, t, p) => { // Schattenbahn: breite schwarze Schleppe mit zerfetzten Fahnen, Rauch bleibt über der Bahn stehen
      const g = A.ctx, L = Math.hypot(s.x2 - s.x, s.y2 - s.y) || 1, el = p * s.dur, q = cl(el / s.rush), fade = cl((el - s.rush) / (s.dur - s.rush)), tl = Math.pow(fade, 1.5) * 0.92, len = q - tl, nx = -s.uy, ny = s.ux, B = s.w || 13, cy = -12, at = (v, o) => [s.x + s.ux * L * v + nx * o, s.y + cy + s.uy * L * v + ny * o], K = '#000000';
      if (len < 0.04) return; const inv = 1 - fade, soft = cl(inv * 1.7);
      for (let i = 0; i <= 7; i++) { const [X, Y] = at(tl + len * i / 7, 0); shade(g, X, Y + 11, B * 2.1, K, 0.5 * soft, B * 1.2); shade(g, X, Y, B * 1.9, K, 0.55 * soft, B * 1.6); } // Boden und Luft werden schwarz
      const T = (o, wob, ph, b = 0) => { const r = [], a = Math.max(0, tl - b); for (let i = 0; i <= 18; i++) { const v = a + (q - a) * i / 18; r.push(at(v, o * (0.5 + 0.5 * (1 - v)) + sin(v * 12 - t * 20 + ph) * wob * (1.1 - v * 0.7))); } return r; }, W = w => u => w * Math.pow(sin(cl(u * 0.93 + 0.05) * Math.PI), 0.45) * (0.6 + 0.4 * u) * (1 - fade * 0.55);
      for (let i = 0; i < 20; i++) { // Rauchballen quellen aus der Bahn und steigen auf
        const v = (i + 0.4) / 20; if (v > q) continue; const a = cl((el - v * s.rush) / 0.85), sd = i % 2 ? 1 : -1, [X, Y] = at(v, sd * B * (0.35 + 0.75 * ease(a) * (0.5 + h1(i, s.seed)))), R = B * (0.3 + 0.42 * h1(i, 5)) * (0.6 + 0.6 * ease(a)) * (1 - Math.pow(a, 3));
        al(g, 0.9 * cl((1 - a) * 2.2), () => { dot(g, X, Y - a * 13, R + 0.6, PH[0]); dot(g, X, Y - a * 13, R, K); });
      }
      al(g, soft, () => {
        for (const [o, w, ph] of [[-B * 1.15, 3.6, 0], [B * 1.15, 3.6, 2], [-B * 0.75, 5, 4], [B * 0.75, 5, 5.5]]) { ribbon(g, T(o, 3.4, ph, 0.08), W(w + 0.7), PH[2]); ribbon(g, T(o, 3.4, ph, 0.08), W(w), K); } // zerfetzte Fahnen
        ribbon(g, T(0, 1.8, 0), W(B * 1.12), PH[2]); ribbon(g, T(0, 1.7, 0), W(B * 1.04), PH[0]); ribbon(g, T(0, 1.4, 0), W(B * 0.9), K);
        for (const [o, w, c, ph] of [[-B * 0.5, 0.9, RED[1], 1], [B * 0.12, 1.3, RED[0], 3], [B * 0.52, 0.8, RED[1], 5]]) ribbon(g, T(o, 1.8, ph), W(w), c);
        for (const o of [-B * 0.98, B * 0.98]) ribbon(g, T(o, 1.8, 0), W(0.6), PH[3]); // schmale Kante, damit das Schwarz sich abhebt
      });
      if (q < 1 || fade < 0.12) { // Schattenkopf: geschwungene Fahnen reißen die Schleppe hinter sich her
        const [X, Y] = at(q, 0), f = 1 - cl(fade / 0.12), pt = (u, v) => [X + s.ux * u + nx * v, Y + s.uy * u + ny * v]; al(g, f, () => { shade(g, X, Y, 34, K, 0.9, 28); for (const [k, c] of [[1.09, PH[2]], [1, K]]) for (const z of [-1, 1]) { ribbon(g, [pt(15 * k, 0), pt(4, z * 8), pt(-12, z * 16), pt(-32 * k, z * 19 + sin(t * 26 + z) * 2)], u => 6.5 * k * Math.pow(1 - u, 0.8) * (0.35 + u * 1.3), c); ribbon(g, [pt(16 * k, 0), pt(-2, z * 4), pt(-20, z * 7), pt(-40 * k, z * 8 + sin(t * 22 + z) * 3)], u => 8 * k * Math.pow(1 - u, 0.7) * (0.3 + u), c); } });
      }
      for (let i = 0; i < 14; i++) { const v = (i + 0.5) / 14; if (v > q) continue; const a = cl((el - v * s.rush) / 0.55); if (a >= 1) continue; const sd = i % 2 ? 1 : -1, [X, Y] = at(v, sd * (B * 0.8 + a * (12 + 13 * h1(i, s.seed)))); al(g, 1 - a, () => { diamond(g, X, Y - a * 8, 4.6 * (1 - a * 0.6), i % 4 === 3 ? RED[1] : PH[2]); diamond(g, X, Y - a * 8, 3.5 * (1 - a * 0.6), K); }); }
      if (fade < 0.4) for (let i = 0; i < 2; i++) { const h = at(tl + len * Math.random(), (Math.random() - 0.5) * B * 2); A.part(h[0], h[1], -s.ux * 30 + (Math.random() - 0.5) * 40, -s.uy * 30 - 8 - Math.random() * 25, 0.6, [K, PH[0], PH[2]][Math.floor(Math.random() * 3)], 2); }
    },
    riftClaw: (A, s, t, p) => { // Klauenhieb: schwarzer Wirbel um die Karte, dann drei Pranken; ihre Kratzer bleiben in der Luft offen stehen und ziehen sich langsam zu
      const g = A.ctx, x = s.x, y = s.y - 13, el = p * s.dur, a0 = s.seed % TAU, m = s.seed % 2 < 1 ? 1 : -1, R0 = (s.r || 15) + 8, K = '#000000', inv = 1 - p;
      shade(g, x, s.y, R0 * 1.8, K, 0.85 * inv, R0); shade(g, x, y, R0 * 1.6, K, 0.6 * cl(inv * 1.4), R0 * 1.4);
      const w = cl(el / 0.42); // Rundhieb
      if (w < 1) for (let i = 0; i < 3; i++) { const d = i * 0.05, R = R0 * (1.22 - i * 0.3), head = ease(cl((w - d) / 0.5)), end = Math.pow(cl((w - d - 0.28) / 0.62), 1.25); smear(g, v => { const a = a0 + v * TAU * 0.97; return [x + cos(a) * R, y + 3 + sin(a) * R * 0.74]; }, 6.2 - i * 0.8, [PH[1], K, K, K, K, PH[3]], head, end, -1, 30); }
      const e2 = el - 0.1; if (e2 > 0) for (let i = 0; i < 4; i++) { // Kratzer: gezackte schwarze Risse, frisch mit heller Kante
        const st = i * 0.035, q = ease(cl((e2 - st) / 0.13)); if (q < 0.05) continue; const life = cl((e2 - st - 0.13) / (s.dur - 0.23 - st)), open = (0.35 + 0.65 * ease(cl((e2 - st) / 0.2))) * (1 - Math.pow(life, 2.2)), hot = 1 - cl((e2 - st) / 0.24), O = (i - 1.5) * 10.5, H = (i === 0 || i === 3 ? 19 : 26), n = 12;
        const c = v => { const b = v * 2 - 1; return [x + O + m * b * 15 - m * (1 - b * b) * 4, y + b * H]; }, a = life * life * 0.4, T = [], jag = u => 0.78 + 0.44 * h1(Math.round(u * n), s.seed + i * 7); for (let j = 0; j <= n; j++) { const v = a + (q - a) * j / n; if (v > q - 0.001 && j < n) break; const [X, Y] = c(cl(v)), z = (h1(j * 3 + i, s.seed) - 0.5) * 2.2; T.push([X + z, Y + sin(t * 7 + j + i) * 0.3]); }
        const S = k => u => k * open * Math.pow(sin(cl(u, 0.01, 0.99) * Math.PI), 0.7) * jag(u); shade(g, x + O, y, 13, K, 0.7 * open, H * 1.1);
        ribbon(g, T, S(6.4), PH[1]); ribbon(g, T, S(5.3), hot > 0.45 ? PH[4] : PH[3]); ribbon(g, T, S(4.5), K); if (hot > 0) al(g, hot, () => ribbon(g, T, S(1.6), PH[5])); else if (i % 2) ribbon(g, T, S(0.9), RED[0], u => sin(u * 9 + t * 5) * 1.2);
        for (let j = 1; j < n; j += 2) if (T[j]) { const v = fr(t * 0.9 + h1(j, i)), l = (7 + 9 * h1(j, i + 3)) * open, [X, Y] = T[j], z = (j % 4 === 1 ? 1 : -1); al(g, cl(open * 1.3) * sin(v * Math.PI), () => ribbon(g, [[X, Y], [X + z * 2.5 + sin(t * 6 + j) * 1.5, Y - l * (0.4 + v * 0.4)], [X + z * 4 + sin(t * 5 + j) * 2.4, Y - l * (0.8 + v * 0.7)]], u => 2.6 * (1 - u), K)); } // Schatten sickern heraus
      }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + a0, e = ease(cl(el / 0.6)), r = R0 * (0.7 + 1.25 * e), f = 1 - cl(el / 0.65); if (f > 0) al(g, f * 1.6, () => { diamond(g, x + cos(a) * r, y + sin(a) * r * 0.74, 4.8 * f + 0.8, i % 4 ? PH[2] : RED[1]); diamond(g, x + cos(a) * r, y + sin(a) * r * 0.74, 3.8 * f, K); }); }
      if (el < 0.6 && Math.random() < 0.8) A.part(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 34, (Math.random() - 0.5) * 24, -12 - Math.random() * 26, 0.6, Math.random() < 0.7 ? K : PH[2], 2);
    },
    spark: (A, s, t, p) => { const g = A.ctx, P = C(s.k); star(g, s.x, s.y, 5 + 9 * (1 - p), P[3], s.seed, 4, 0.2); star(g, s.x, s.y, 3 + 6 * (1 - p), '#ffffff', s.seed, 4, 0.22); },
    boom: (A, s, t, p) => blast(A.ctx, s.x, s.y, s.r || 12, p, C(s.k), s.seed % 6),
    nova: (A, s, t, p) => { // Feuerring: Flammenzungen laufen nach außen, erst die hintere, dann die vordere Hälfte
      const g = A.ctx, P = C(s.k), x = s.x, y = s.y, r = s.r || 12, e = ease(p), inv = 1 - p, R = r * (0.2 + 0.95 * e), n = 24;
      const fe = P === RAMP.fire && FE(); if (fe) { // Glutkreise drehen sich am Boden, ein Flammenkranz rollt nach außen
        glow(g, x, y, r * 1.7, P[2], 0.75 * inv, r * 1.1); fe.floor(g, x, y, R * 1.2, 1.4 * inv, s.seed + p * 2.5, 0.6); fe.floor(g, x, y, R * 0.72, 1.2 * inv, -s.seed - p * 3, 0.6);
        if (p < 0.5) fe.boom(g, x, y - r * 0.15, r * 0.95, r * 0.7, p * 1.9, s.seed);
        const T = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU + s.seed; T.push([x + cos(a) * R, y + sin(a) * R * 0.6]); } fe.band(g, T, () => r * 0.13 * inv + 0.4, () => 0.2 + p * 0.8, 1);
        for (let i = 0; i < 20; i++) { const b = Math.asin(cl((i + 0.5) / 10 - 1, -1, 1)), c = i % 2 ? Math.PI - b : b, h = r * 0.62 * (0.7 + 0.6 * h1(i, s.seed)) * Math.pow(inv, 1.2) * Math.min(1, p * 7); if (h > 2) fe.flame(g, x + cos(c) * R, y + sin(c) * R * 0.6 + 1, h, 1.4 + r * 0.05, cos(c) * h * 0.55, i + s.seed); } // von hinten nach vorn
        return fe.sparks(g, x, y - r * 0.2, r * 1.1, p, 24, s.seed, 0.8, 0.6);
      }
      glow(g, x, y, r * 1.6, P[2], 0.6 * inv, r); al(g, inv, () => { ring(g, x, y, R, R * 0.6, 5 * inv, P[1]); ring(g, x, y, R * 0.97, R * 0.58, 2.6 * inv, P[3]); });
      if (p < 0.3) { const f = 1 - p / 0.3; dot(g, x, y - 4, r * 0.6 * f, P[4], r * 0.4 * f); dot(g, x, y - 4, r * 0.38 * f, P[5], r * 0.26 * f); }
      const hot = P === RAMP.fire; if (hot && p < 0.8) inkArcs(g, x, y - 2, r * 1.05, p / 0.8, s.seed, 0.6, 5);
      if (hot) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU - s.seed, S = sin(a), Q = R * 0.55, h = r * 0.5 * Math.pow(inv, 1.6) * Math.min(1, p * 7); tongue(g, x + cos(a) * Q, y + S * Q * 0.6, h, 1.4 + r * 0.05, -cos(a) * h * 0.3, P); }
      for (const front of [0, 1]) for (let i = 0; i < n; i++) { const a = i / n * TAU + s.seed, S = sin(a); if ((S >= 0) !== !!front) continue; const h = r * (hot ? 0.46 : 0.34) * (1 + 0.7 * h1(i, s.seed)) * inv * Math.min(1, p * 7) * (0.8 + 0.2 * sin(t * 34 + i * 2)); tongue(g, x + cos(a) * R, y + S * R * 0.6, h, 1.6 + r * 0.055, cos(a) * h * 0.5, P); }
    },
    jaws: jaws(false), fangs: jaws(true),
    stormBolt: skyBolt(false), bolt: skyBolt(false), thunder: skyBolt(true),
    chain: (A, s, t, p) => {
      const g = A.ctx, P = C(s.k), k = Math.floor(t * 26), N = s.pts.length - 1;
      for (let i = 1; i <= N; i++) {
        const a = s.pts[i - 1], b = s.pts[i], x0 = a.x, y0 = a.y - 14, x1 = b.x, y1 = b.y - 14, q = cl((p - (i - 1) * 0.1) / 0.18), f = p > 0.6 ? (1 - p) / 0.4 : 1; if (q < 0.12) continue; // springt von Ziel zu Ziel
        const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
        if (s.k === 'electric') { bolt(g, x0, y0, x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, s.seed + i + k, 1.7 * f + 0.2, P, 2, 0.4 + 0.6 * f); if (k % 2) bolt(g, x0, y0, x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, s.seed + i * 3 + k, 0.7, P, 0, 0.7 * f); }
        else { // Lianenpeitsche: Ranke mit Blättern · Seelenraub: Geisterfäden
          const vine = s.k === 'grass', T = (o, am) => { const r = []; for (let j = 0; j <= 16; j++) { const u = j / 16 * q, w = sin(u * 9 - t * 16 + o) * am * sin(u * Math.PI) - sin(u * Math.PI) * (vine ? 7 : 4); r.push([x0 + (x1 - x0) * u + nx * w, y0 + (y1 - y0) * u + ny * w]); } return r; };
          al(g, f, () => { if (vine && PE()) ranke(PE(), g, T(0, 3), u => 2.5 - u * 1.3, t, i % 3); else if (vine) { const V = T(0, 3); ribbon(g, V, u => 2.7 - u * 1.3, P[0]); ribbon(g, V, u => 1.9 - u * 1, P[1]); ribbon(g, V, u => 0.75 - u * 0.4, P[3], () => -0.5); for (let j = 2; j < 16; j += 3) leaf(g, V[j][0], V[j][1] + (j % 2 ? -2.6 : 2.6), 3.3, (j % 2 ? -1 : 1) * 0.9 + sin(t * 9 + j) * 0.25, P); } else { glow(g, (x0 + x1) / 2, (y0 + y1) / 2, L * 0.5, P[2], 0.25, 14); for (const [o, w, c] of [[0, 2.6, 1], [2.1, 2, 2], [4.2, 1.2, 3], [1, 0.6, 4]]) ribbon(g, T(o, 4.5), u => w * (0.35 + 0.65 * sin(u * Math.PI)), P[c]); for (let j = 0; j < 3; j++) { const u = fr(1 - t * 2.4 - j / 3); const X = x0 + (x1 - x0) * u * q + nx * sin(u * 9) * 3, Y = y0 + (y1 - y0) * u * q + ny * sin(u * 9) * 3; glow(g, X, Y, 7, P[3], 0.9); dot(g, X, Y, 2.2, P[3]); dot(g, X, Y, 1.4, P[5]); } } });
        }
        if (q >= 1) { glow(g, x1, y1, 17, P[2], 0.8 * f); star(g, x1, y1, 11 * f, P[5], s.seed + i + k * 0.5, 4, 0.16); }
      }
    },
    claws: claw(3, 8, 2.6, 7), crowPeck: claw(3, 8, 2.4, 7),
    triSlash: claw(3, 8.5, 2.8, 9),
    bigSlash: (A, s, t, p) => { // große Sichel um die Karte, danach ein dünnes Nachbild; Kreuzschere: zwei Schnitte über Kreuz
      const g = A.ctx, n = (s.def && s.def.n) || '', P = n === 'Königsklinge' ? RAMP.gold : C(s.k), x = s.x, y = s.y - 14, head = ease(cl(p / 0.32)), end = Math.pow(cl((p - 0.3) / 0.7), 1.3), dir = Math.atan2(s.uy || 0, s.ux || 1), sgn = s.alt ? -1 : 1;
      glow(g, x, y, 34, P[2], 0.6 * (1 - p), 28);
      if (n === 'Kreuzschere') for (const m of [-1, 1]) smear(g, q => { const b = q * 2 - 1; return [x + m * (b * 21), y + b * 18 - (1 - b * b) * 4]; }, 3.9, P, ease(cl((p - (m > 0 ? 0.1 : 0)) / 0.26)), end, -m);
      else { const arc = (R, a) => q => { const b = dir + sgn * (q * 2 - 1) * a; return [x - cos(dir) * 5 + cos(b) * R, y - sin(dir) * 4 + sin(b) * R * 0.82]; }; al(g, 0.55, () => smear(g, arc(20, 1.7), 3, P, ease(cl((p - 0.1) / 0.34)), cl((p - 0.24) / 0.5), -sgn)); smear(g, arc(27, 2), 5.6, P, head, end, -sgn, 24); }
      if (p > 0.2 && p < 0.65) { const q = (p - 0.2) / 0.45, b = dir + sgn * 1.7 * (0.3 + q * 0.7); star(g, x + cos(b) * 24, y + sin(b) * 20, 13 * sin(q * Math.PI), P[5], 0, 4, 0.1); }
      for (let i = 0; i < 7; i++) { const a = dir + (h1(i, s.seed) - 0.5) * 3, r = 15 + 24 * ease(p) * (0.5 + h1(i, 3)), X = x + cos(a) * r, Y = y + sin(a) * r * 0.8 + p * p * 8; al(g, (1 - p) * 1.5, () => { if (s.k === 'grass') leaf(g, X, Y, 2.8, a + t * 9, P); else if (s.k === 'water') dropShape(g, X, Y, 1.7, a, P); else star(g, X, Y, 2.8, P[4], a, 4, 0.24); }); }
    },
    swing: (A, s, t, p) => { // Eisenschweif: schwerer Schwung von unten nach oben
      const g = A.ctx, P = C(s.k), x = s.x, y = s.y - 13, m = (s.ux || 1) < 0 ? -1 : 1; glow(g, x, y, 28, P[3], 0.5 * (1 - p), 20);
      smear(g, q => { const a = 2.5 - q * 3.5; return [x + m * cos(a) * 25, y + sin(a) * 17]; }, 5.6, P, ease(cl(p / 0.36)), Math.pow(cl((p - 0.32) / 0.68), 1.2), -m, 22);
      if (p > 0.15 && p < 0.6) star(g, x + m * 10, y - 7, 15 * sin((p - 0.15) / 0.45 * Math.PI), P[5], 0.2, 4, 0.1);
    },
    beamFlame: (A, s, t, p) => along(A.ctx, s, L => { // Feuerstoß: quillt nach vorn auf, Zungen reißen an den Rändern ab
      const g = A.ctx, P = C(s.k), W = s.w * 1.15, head = START + (L - START + 5) * ease(cl(p / 0.24)), tail = START + (L - START) * Math.pow(cl((p - 0.52) / 0.48), 1.2), f = p > 0.52 ? 1 - (p - 0.52) / 0.48 * 0.55 : 1;
      const hw = (k, sd) => x => { const u = (x - START) / L; return Math.max(0.2, (1.8 + u * W) * f * k + (sin(x * 0.27 - t * 34 + sd) * 1.9 + sin(x * 0.52 - t * 47 + sd * 2.3) * 1.2) * (0.25 + u) * k); };
      for (let i = 0; i < 4; i++) glow(g, tail + (head - tail) * (0.2 + i * 0.25), 0, W * 1.9, P[2], 0.32 * f);
      const fe = P === RAMP.fire && FE(); if (fe) { if (head - tail < 3) return; // breiter Feuerstrom, zwei Strähnen winden sich darum
        const D = head - tail, N = Math.max(8, Math.ceil(D / 3.5)), U = x => (x - START) / L, line = (m, ph) => Array.from({ length: N + 1 }, (_, i) => { const x = tail + D * i / N; return [x, m * sin(x * 0.075 - t * 22 + ph) * (1.5 + U(x) * W * 0.8) * rund(i / N)]; }), out = cl((1 - p) / 0.3), wH = (2.4 + U(head) * W) * f, cap = Math.min(D * 0.5, wH * 1.5), rund = u => Math.sqrt(1 - Math.pow(cl(1 - (1 - u) * D / cap), 2)) * (p > 0.52 ? Math.sqrt(1 - Math.pow(cl(1 - u * D / (D * 0.45)), 2)) : 1), wd = u => (2.4 + U(tail + D * u) * W) * f * rund(u) + 0.05; // rund: vorn (und beim Ausklingen auch hinten) läuft der Strom rund zu
        al(g, out, () => { // Zungen fächern gleichmäßig um die runde Spitze und liegen unter dem Strom
          const H = Math.sin(cl(p * 1.1 + 0.08) * Math.PI), cx = head - wH * 1.15; for (let i = 0; i < 11; i++) { const j = (i * 2) % 11, a = (j / 10 - 0.5) * 2.5, c = cos(a); g.save(); g.translate(cx + c * wH * 0.55, sin(a) * wH * 0.6); g.rotate(a * 0.8 + Math.PI / 2); fe.flame(g, 0, 0, W * (0.75 + 0.75 * c + 0.18 * sin(t * 21 + j * 2.4)) * H + 0.1, W * 0.24, sin(t * 15 + j * 2) * 3, j * 1.7); g.restore(); }
          fe.boom(g, cx, 0, wH * 1.2, wH * 1.15, 0.42 + (1 - out) * 0.3, t * 5);
          fe.band(g, line(0, 0), u => wd(u) * 1.12, u => 0.05 + u * 0.5 + (1 - f), -1.6); for (const ph of [0, 2.1, 4.2]) fe.band(g, line(1, ph), u => wd(u) * 0.42, u => 0.35 + u * 0.5, -2, ph); fe.band(g, line(0.2, 1), u => wd(u) * 0.5, u => u * 0.4, -2.2, 5);
        });
        for (let i = 0; i < 12; i++) { const q = fr(t * 1.9 + i * 0.27), x = START + q * L * 1.12, m = i % 2 ? 1 : -1; if (x < tail || x > head + 12) continue; const y = m * (3 + q * W * (1 + h1(i, 2))); g.strokeStyle = i % 3 ? P[4] : P[2]; g.lineWidth = 1.1 * (1 - q * 0.5); g.beginPath(); g.moveTo(x - 4, y - m * 1.2); g.lineTo(x, y); g.stroke(); }
        if (p < 0.5) glow(g, START, 0, 9 * (1 - p), P[5], 1); return; }
      for (let i = 0; i < 9; i++) { const q = fr(t * 2.6 + i * 0.37), x = START + q * L, sg = i % 2 ? 1 : -1; if (x < tail || x > head) continue; const b = (1.8 + q * W) * f * 0.75, l = 5 + q * 7; ribbon(g, [[x - 6, sg * b * 0.5], [x, sg * b], [x + l * 0.7, sg * (b + l * 0.42)], [x + l * 0.8, sg * (b + l * 0.85)]], u => (1 - u) * (1.6 + q * 2.2) * f, P[i % 3 ? 1 : 2]); } // abreißende Zungen
      if (P === RAMP.fire) { // Feuerfächer an der Spitze, Tuschekontur, Feuerspirale um den Strahl
        const H = Math.sin(cl(p * 1.25 + 0.05) * Math.PI); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.3; g.save(); g.translate(head - 8, 0); g.rotate(a + Math.PI / 2); tongue(g, 0, 0, W * (1.5 + 0.9 * h1(i, 4)) * H, W * 0.3 + 0.8, sin(t * 15 + i * 2) * 5, P); g.restore(); }
        jet(g, tail, head + 1.5, hw(1.24, 0), P[0], 14);
      }
      for (const [c, k, sd] of [[P[1], 1.12, 0], [P[2], 0.92, 1.7], [P[3], 0.64, 3.1], [P[4], 0.4, 4.6], [P[5], 0.18, 6]]) jet(g, tail, head - (1 - k) * 9, hw(k, sd), c, 14);
      if (P === RAMP.fire) { for (const z of [0, Math.PI]) { const T = []; for (let x = Math.max(tail, START); x <= head - 6; x += 4) { const b = hw(0.95, 0)(x); T.push([x, sin(x * 0.16 - t * 30 + z) * b]); } if (T.length > 3) { al(g, 0.75, () => ribbon(g, T, u => 1.7 * f * sin(cl(u, 0.03, 0.97) * Math.PI), z ? P[2] : P[1])); } }
        for (let i = 0; i < 8; i++) { const q = fr(t * 1.9 + i * 0.27), x = START + q * L * 1.05; if (x < tail || x > head + 8) continue; const m = i % 2 ? 1 : -1, y = m * (4 + q * W * 1.5); shard(g, x, y, 2.3 * (1 - q * 0.4) * f, m * 0.5, P[2]); shard(g, x, y, 1.2 * (1 - q * 0.4) * f, m * 0.5, P[4]); } }
      if (p < 0.5) { const m = 1 - p; dot(g, START, 0, 4.4 * m, P[3]); dot(g, START, 0, 2.8 * m, P[5]); }
    }),
    beamHyper: (A, s, t, p) => along(A.ctx, s, L => { // Energiestrahl: heller Kern, Ringe rasen nach vorn, Stränge winden sich darum
      const g = A.ctx, P = s.k === 'normal' ? RAMP.hyper : C(s.k), W = s.w * 0.52, head = START + (L - START) * ease(cl(p / 0.14)), shut = Math.pow(cl((p - 0.58) / 0.42), 0.8), f = 1 - shut, pul = 1 + sin(t * 52) * 0.05;
      for (let i = 0, n = Math.ceil(L / 42); i <= n; i++) { const x = START + (head - START) * i / n; glow(g, x, 0, W * 2.7 + 8, P[2], 0.4 * f); }
      const hw = (k, sd) => x => Math.max(0.15, W * k * f * pul + sin(x * 0.33 - t * 60 + sd) * 0.75 * f * k);
      for (const [c, k, sd] of [[P[1], 1.12, 0], [P[2], 0.94, 2], [P[3], 0.72, 4], [P[5], 0.46, 5]]) jet(g, START - 3, head, hw(k, sd), c, W * 1.4);
      if (f > 0.05) { for (const o of [0, Math.PI]) { if (s.k === 'electric') { const k = Math.floor(t * 26); bolt(g, START, sin(o) * W, head, cos(o) * W * 0.7, k + o, 0.95 * f, P, 3); continue; } const T = []; for (let j = 0; j <= 44; j++) { const x = START + (head - START) * j / 44; T.push([x, sin(x * 0.13 - t * 30 + o) * W * 1.35 * f]); } ribbon(g, T, u => 0.95 * f * sin(cl(u * 1.1 + 0.05) * Math.PI), P[o ? 4 : 3]); }
        for (let i = 0; i < 4; i++) { const q = fr(t * 2.1 + i / 4), x = START + q * L; if (x > head) continue; al(g, sin(q * Math.PI) * f, () => ring(g, x, 0, 2.2 + W * 0.22, W * (1.35 + q * 0.45), 1.5, P[4])); } }
      if (p < 0.62) { const m = 1 - p / 0.62; dot(g, START - 1, 0, W * (0.8 + 0.42 * m), P[2]); dot(g, START - 1, 0, W * (0.66 + 0.4 * m), P[3]); dot(g, START - 1, 0, W * (0.5 + 0.36 * m), P[5]); star(g, START, 0, W * 3 * m, P[4], t * 3, 8, 0.24, 0.55); }
      if (p > 0.1 && p < 0.75) { const m = 1 - (p - 0.1) / 0.65; glow(g, head, 0, W * 3.4, P[3], 0.8 * m); star(g, head - 2, 0, W * 2.5 * m, P[5], t * 9, 7, 0.36, 0.7); }
      for (let i = 0; i < 9; i++) { const x = START + (L - START) * (i + h1(i, s.seed)) / 9; if (shut > 0) star(g, x, sin(i * 2.7) * W * (0.4 + shut * 1.5), 3.4 * sin(shut * Math.PI), P[4], i, 4, 0.18); } // zerfällt in Funken
    }),
    beamBubble: (A, s, t, p) => along(A.ctx, s, L => {
      const g = A.ctx, P = C(s.k), big = s.w >= 12, heal = !!(s.def && s.def.cleanse), head = START + (L - START) * ease(cl(p / (big ? 0.2 : 0.3))), tail = START + (L - START) * Math.pow(cl((p - 0.55) / 0.45), 1.15), W = s.w * (big ? 0.62 : 0.26);
      const hw = (k, sd) => x => Math.max(0.2, W * k * (0.7 + 0.45 * (x / L)) + (sin(x * 0.24 - t * 36 + sd) * 1.1 + sin(x * 0.43 - t * 50 + sd * 2) * 0.6) * k * (big ? 1 : 0.55));
      glow(g, (tail + head) / 2, 0, (head - tail) / 2 + 8, P[2], 0.35, W * 2.4 + 5);
      for (const [c, k, sd] of [[P[0], 1.18, 0], [P[1], 1.02, 0], [P[2], 0.8, 2], [P[3], 0.4, 4]]) jet(g, tail, head, hw(k, sd), c, W * 1.5);
      const strand = (o, w, c) => { const T = [], a = Math.max(tail, START); for (let j = 0; j <= 36; j++) { const x = a + (head - a) * j / 36; T.push([x, sin(x * 0.15 - t * 24 + o) * W * 0.82]); } ribbon(g, T, u => w * sin(cl(u + 0.02) * Math.PI), c); }; // Schaum windet sich um den Strahl
      if (head - tail > 14) { strand(0, big ? 1.5 : 0.7, P[4]); strand(Math.PI, big ? 1.1 : 0.5, P[5]); }
      if (big) for (let i = 0; i < 14; i++) { const q = fr(t * 2.3 + i * 0.29), x = START + q * L, sg = i % 2 ? 1 : -1; if (x > tail && x < head) dropShape(g, x, sg * (W * (0.9 + 0.35 * q) + q * 6 * h1(i, 2)), 1 + h1(i, 4) * 1.1, sg * 0.5, P); }
      else for (let i = 0; i < 13; i++) { const q = fr(t * 1.5 + i / 13), x = START + q * L, r = 1.7 + h1(i, 7) * 2.7; if (x < tail || x > head) continue; const y = sin(i * 2.1 + t * 7) * (3 + q * s.w * 0.75); if (q > 0.93) { al(g, (1 - q) / 0.07, () => star(g, x, y, r * 2, P[5], i, 6, 0.3)); continue; } bubble(g, x, y, r * Math.min(1, q * 7), heal && i % 3 === 0 ? RAMP.grass : P); }
      if (p > 0.12 && p < 0.85) { const m = sin((p - 0.12) / 0.73 * Math.PI); for (let i = 0; i < (big ? 9 : 5); i++) { const a = (i / (big ? 8 : 4) - 0.5) * 3.6, r = (big ? 15 : 8) * (0.45 + fr(t * 4 + i * 0.31) * 0.85); dropShape(g, head + cos(a) * r * 0.6, sin(a) * r, (big ? 2.2 : 1.4) * m, a, P); } dot(g, head, 0, W * 0.9 * m, P[4], W * 1.2 * m); dot(g, head, 0, W * 0.5 * m, P[5], W * 0.75 * m); } // spritzt am Ziel auseinander
    }),
    bubbles: (A, s, t, p) => along(A.ctx, s, L => { // Blubbstrahl: ein dichter Schwarm Blasen fliegt nach vorn und zerplatzt am Ende der Strecke, kein Wasserstrahl
      const g = A.ctx, P = C(s.k), v = (s.def && s.def.glide) || 190, now = p * s.dur, W = s.w || 11, N = 52, OUT = 0.32, POP = 0.16, B = [];
      for (let i = 0; i < N; i++) { // jede Blase: Start, Bahn, Größe; vorn die großen, hinten kleine Nachzügler
        const k = i / N, a = now - k * OUT, big = i % 4 === 0, r = (big ? 4.6 + 1.8 * h1(i, s.seed) : 1.7 + 2.1 * h1(i, s.seed)) * (1 - k * 0.25); if (a <= 0) continue;
        const side = ((i * 0.618) % 1 * 2 - 1) * Math.max(1, W - r * 0.6), end = L - (big ? 0 : 9 * h1(i, 5)), x = START * 0.6 + a * v * (0.94 + 0.06 * h1(i, 9)), q = cl(x / 34), y = side * ease(q) + sin(a * 13 + i * 1.7) * 1.5 * q;
        B.push([x, y, r * (0.45 + 0.55 * cl(x / 26)), i, (x - end) / v, end]);
      }
      const fly = B.filter(b => b[4] <= 0), pop = B.filter(b => b[4] > 0 && b[4] < POP);
      if (fly.length) { const x0 = Math.min(...fly.map(b => b[0])), x1 = Math.max(...fly.map(b => b[0])); glow(g, (x0 + x1) / 2, 0, (x1 - x0) / 2 + 9, P[2], 0.32, W * 1.7); }
      for (const [x, y, r, i] of fly.sort((a, b) => a[2] - b[2])) { // dunkler Rand, durchsichtiger Bauch, heller Saum, Glanzbogen und Lichtpunkt
        const w = r > 3 ? sin(t * 17 + i) * 0.07 : 0, rx = r * (1 + w), ry = r * (1 - w);
        al(g, 0.42, () => dot(g, x, y, rx, P[i % 3 ? 2 : 3], ry)); ring(g, x, y, rx + 0.35, ry + 0.35, Math.max(0.8, r * 0.3), P[1]); ring(g, x, y, rx, ry, Math.max(0.5, r * 0.15), P[4]);
        if (r > 2.2) { g.strokeStyle = P[3]; g.lineWidth = r * 0.16; g.beginPath(); g.arc(x, y, r * 0.68, 0.3, 1.5); g.stroke(); }
        dot(g, x - r * 0.36, y - r * 0.4, Math.max(0.5, r * 0.24), P[5]); if (r > 3) dot(g, x - r * 0.02, y - r * 0.62, r * 0.11, P[5]);
      }
      for (const [, y, r, i, a, end] of pop) { const q = a / POP, R = r * (1.1 + q * 0.9); al(g, 1 - q, () => { ring(g, end, y, R, R, Math.max(0.3, r * 0.3 * (1 - q)), P[4]); if (r > 2.4) for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + i; dot(g, end + cos(b) * R * 1.35, y + sin(b) * R * 1.35 + q * q * 3, r * 0.17, P[j % 2 ? 3 : 5]); } }); } // zerplatzt: Ring und Tröpfchen
      if (now < OUT + 0.06) { const m = 1 - now / (OUT + 0.06); al(g, 0.8 * m, () => ring(g, START * 0.7, 0, 3 + 5 * (1 - m), 5 + 7 * (1 - m), 1.4 * m, P[4])); }
    }),
    wave: (A, s, t, p) => { // Welle: Rücken, Stirn, rollender Schaumkamm, Gischt
      const g = A.ctx, P = C(s.k), L = Math.hypot(s.x2 - s.x, s.y2 - s.y), ux = s.ux, uy = s.uy, big = s.w > 26, H = big ? 40 : 23, D = big ? 24 : 15, up = Math.min(1, p / 0.16, (1 - p) / 0.14), cx = s.x + ux * L * p, cy = s.y + uy * L * p, w = s.w, N = 26;
      const base = (q, b = 0) => { const k = b - q * q * w * 0.24; return [cx - uy * w * q + ux * k, cy + ux * w * q + uy * k]; }, hgt = q => H * up * (1 - Math.pow(Math.abs(q), 3.2) * 0.5) * (1 + 0.09 * sin(q * 7 + t * 13) + 0.05 * sin(q * 17 - t * 9)), top = q => { const [x, y] = base(q, 5); return [x, y - hgt(q)]; };
      for (let i = 0; i < 8; i++) { const b = -D - 5 - i * (big ? 13 : 9), q = L * p + b; if (q < 0) break; al(g, 0.6 * (1 - i / 8) * up, () => { const T = []; for (let j = 0; j <= 12; j++) { const v = (j / 6 - 1) * (0.92 - i * 0.03), [x, y] = base(v, b + sin(v * 7 + i * 2 + t * 5) * 1.8); T.push([x, y]); } ribbon(g, T, u => (1.5 - i * 0.12) * sin(cl(u, 0.02, 0.98) * Math.PI), i % 2 ? P[3] : P[4]); }); } // Schaumstreifen auf dem Boden
      const face = (b, c0, c1, c2) => { const lo = [], hi = []; for (let i = 0; i <= N; i++) { const q = i / N * 2 - 1; lo.push(base(q, b)); hi.push(top(q)); } const fill = (k0, k1, c) => { g.fillStyle = c; g.beginPath(); lo.forEach((a, i) => { const h = hi[i], x = a[0] + (h[0] - a[0]) * k0, y = a[1] + (h[1] - a[1]) * k0; i ? g.lineTo(x, y) : g.moveTo(x, y); }); for (let i = N; i >= 0; i--) { const a = lo[i], h = hi[i]; g.lineTo(a[0] + (h[0] - a[0]) * k1, a[1] + (h[1] - a[1]) * k1); } g.closePath(); g.fill(); };
        fill(0, 1, c0); fill(0.3, 1, c1); fill(0.7, 1, c2);
        g.lineCap = 'round'; for (let i = 1; i < N; i += 2) { const v = fr(t * 1.7 + h1(i, 3)), a = lo[i], h = hi[i], at = k => [a[0] + (h[0] - a[0]) * k, a[1] + (h[1] - a[1]) * k], [x0, y0] = at(v * 0.7), [x1, y1] = at(Math.min(0.97, v * 0.7 + 0.28)); al(g, 0.7 * sin(v * Math.PI), () => { g.strokeStyle = i % 4 === 1 ? P[4] : P[3]; g.lineWidth = big ? 1.5 : 1.1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }); } g.lineCap = 'butt'; }; // Wasser strömt zum Kamm hoch
      al(g, 0.4 * up, () => { const [x, y] = base(0, -D * 0.4); dot(g, x, y + 1, w * (0.35 + 0.65 * Math.abs(uy)) + D * Math.abs(ux), '#06143a', 4 + w * 0.7 * Math.abs(ux)); });
      const foam = (fn, n, r, a) => { for (const [c, k, o] of [[P[3], 1.22, 0.8], [P[5], 1, 0]]) for (let i = 0; i <= n; i++) { const q = i / n * 2 - 1, [x, y] = fn(q), s = r * (0.62 + 0.5 * h1(i, 5) + 0.22 * sin(t * 16 + i * 2.3)) * (1 - Math.abs(q) * 0.35) * up; al(g, a, () => dot(g, x + ux * sin(t * 12 + i) * 1.2, y + o, s * k, c)); } };
      const foot = () => foam(q => base(q, 6 + 2 * sin(q * 11 + t * 9)), big ? 20 : 12, big ? 3 : 2.2, 0.85), v = Math.min(1, up * 1.6);
      al(g, v, () => { if (uy < -0.2) { foot(); face(3, P[1], P[2], P[3]); face(-D * v, P[1], P[2], P[3]); } else { face(-D * v, P[0], P[1], P[2]); face(3, P[1], P[2], P[3]); foot(); } }); // von hinten verdeckt der Rücken den Fuß der Welle
      foam(q => { const [x, y] = top(q); return [x + ux * 3, y + 0.5]; }, big ? 22 : 14, big ? 5 : 3.5, 1);
      for (let i = 0; i < (big ? 16 : 9); i++) { const v = fr(t * 2.2 + i * 0.41), q = h1(i, 8) * 1.9 - 0.95, [x, y] = top(q); dropShape(g, x + ux * (4 + v * 15) + (h1(i, 2) - 0.5) * 8 * v, y - sin(v * Math.PI * 0.8) * 11 + v * v * 12, (1.8 - v) * up, Math.atan2(v * 2 - 0.9, ux * 1.4 + 0.01), P); }
    },
    glacier: (A, s, t, p) => { // Kristallgruppe bricht aus dem Boden, steht funkelnd da und zersplittert
      const g = A.ctx, P = RAMP.ice, x = s.x, y = s.y, r = s.r || 32, brk = p > 0.76 ? (p - 0.76) / 0.24 : 0, over = q => { const c = 1.7; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };
      al(g, 1 - brk, () => { shade(g, x, y, r * 1.35, '#bfeaff', 0.75 * Math.min(1, p * 6), r * 0.85); });
      al(g, 1 - p, () => { const R = r * (0.4 + ease(p) * 1.1); ring(g, x, y, R, R * 0.6, 3.2 * (1 - p), P[4]); ring(g, x, y, R * 0.86, R * 0.52, 1.4 * (1 - p), P[5]); });
      const K = [[-0.62, -0.2, 26, 4.5, -0.42, 0.06], [0.64, -0.18, 30, 5, 0.4, 0.09], [-0.3, -0.3, 40, 6, -0.2, 0.04], [0.34, -0.26, 44, 6.4, 0.2, 0.07], [0, 0, 74, 13.5, 0, 0], [-0.46, 0.2, 27, 5.6, -0.34, 0.12], [0.48, 0.22, 24, 5.4, 0.36, 0.14], [-0.14, 0.32, 17, 4.6, -0.12, 0.17], [0.2, 0.34, 14, 4, 0.18, 0.2], [-0.86, 0.08, 13, 3.4, -0.5, 0.22], [0.88, 0.1, 12, 3.2, 0.5, 0.24]];
      if (brk < 1) al(g, 1 - brk * brk, () => { for (const [i, [ox, oy, h, w, l, d]] of K.entries()) { const q = cl((p - d * 0.7) / 0.17); if (q <= 0) continue; crystal(g, x + ox * r + (brk ? sin(t * 90 + i) * 0.6 : 0), y + oy * r + brk * h * 0.32, h * over(q) * (1 - brk * 0.55), w * (0.6 + 0.4 * q), l, FROST, i === 4 ? 0 : i + 1); } });
      for (let i = 0; i < 4; i++) { const v = fr(p * 3.2 + i * 0.27), k = K[[4, 3, 2, 5][i]]; if (p > 0.2 && !brk) star(g, x + k[0] * r + k[4] * k[2] * 0.8 - 1, y + k[1] * r - k[2] * (0.72 + 0.22 * (i % 2)), 7 * sin(v * Math.PI), P[5], 0, 4, 0.12); }
      if (p < 0.14) { const f = 1 - p / 0.14; star(g, x, y - 5, r * 1.3 * f, P[5], s.seed, 8, 0.24, 0.6); }
    }
  };
  strike.beamSolar = strike.beamHyper;

  // ======== Zonen: hinten (under) und vorn (over) getrennt, die Karte steht mittendrin ========
  // Bogenstück eines Rings, nur die gewünschte Hälfte
  function halfArc(g, x, y, rx, ry, a0, len, w, c, under, n = 14) { let T = [], U = []; const flush = () => { if (T.length > 1) { const k = U; ribbon(g, T, u => w * sin(cl(k[0] + (k[k.length - 1] - k[0]) * u, 0.01, 0.99) * Math.PI), c); } T = []; U = []; }; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + len * u, S = sin(a); if ((S < 0) !== under) { flush(); continue; } T.push([x + cos(a) * rx, y + S * ry]); U.push(u); } flush(); }
  function twister(A, z, t, life, under, o) {
    const g = A.ctx, { x, y } = z, r = z.r, n = Math.round((o.n || 8) * (lite ? 0.7 : 1)), H = o.h;
    if (under) shade(g, x, y, r * 1.25, o.floor, 0.8 * life, r * 0.76);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), rr = r * (0.42 + 0.5 * Math.pow(u, 1.25)), hy = H * u * life, sw = sin(t * 3 + u * 3) * 3.4 * u, a = t * (8.4 - u * 2.6) + i * 1.15; const cover = !under && u > 0.12 && u < 0.72; for (let k = 0; k < 2; k++) { if (cover && k && !o.dense) continue; const Q = o.cols[(i + k) % o.cols.length], w = o.w * (0.65 + 0.5 * u) * (cover ? o.dense ? 0.62 : 0.55 : 1); for (const [c, m, d] of [[Q[0], 1.3, 0], [Q[1], 0.9, 0.12], [Q[2], 0.4, 0.3]]) al(g, o.a * life * (cover ? 0.8 : 1), () => halfArc(g, x + sw, y - hy, rr, rr * 0.36, a + k * Math.PI + d, 2.5 - d, w * m, c, under)); } }
  }
  const F = RAMP.fire, D = RAMP.dragon, zone = {
    zFire: (A, z, t, life, under) => { // Feuertornado: Trichter aus Flammen, Feuerbänder klettern spiralförmig hinauf, Zungen an Fuß und Krone
      if (z.r < 20 && !z.mini) { const g = A.ctx, k = z.r / 28.6; g.save(); g.translate(z.x, z.y); g.scale(k, k); g.translate(-z.x, -z.y); zone.zFire(A, { ...z, r: 28.6, mini: true }, t, life, under); g.restore(); return; } // kleine Wirbel (Feuersturm): im Ganzen verkleinert
      const g = A.ctx, { x, y, r } = z, H = 56 * life, fe = FE(), few = lite || licks > 40, NB = few ? 3 : 5, rr = u => r * (0.4 + 0.58 * Math.pow(u, 1.2)), sw = u => sin(t * 3.2 + u * 3.4) * 4.2 * u, sd = z.t0 * 7;
      if (under) {
        shade(g, x, y, r * 1.3, '#2a0608', 0.85 * life, r * 0.8); glow(g, x, y - H * 0.4, r * 1.7, F[2], 0.55 * life, H * 0.9);
        if (fe) { fe.floor(g, x, y, r * 1.35, life, t * 2.4); fe.floor(g, x, y, r * 0.9, life, t * 4); al(g, 0.92 * life, () => fe.band(g, Array.from({ length: 13 }, (_, i) => [x + sw(i / 12), y + 2 - H * i / 12]), u => rr(u) * 0.82, u => 0.45 + u * 0.55, 0.6)); }
        else for (const [c, k, al0] of [[F[0], 1.1, 0.75], [F[1], 1, 0.9], [F[2], 0.8, 0.85], [F[3], 0.52, 0.8]]) { const L = [], R = [], N = few ? 14 : 26; for (let i = 0; i <= N; i++) { const u = i / N, w = rr(u) * k, z = 7.5 * (0.35 + u) * k, cx = x + sw(u); L.push(cx - w - z * saw(u * 4.2 - t * 3.1 + sd), y + 2 - H * u); R.push(cx + w + z * saw(u * 4.2 - t * 2.7 + sd + 0.45), y + 2 - H * u); } const o = [...L]; for (let i = N; i >= 0; i--) o.push(R[i * 2], R[i * 2 + 1]); al(g, al0 * life, () => flow(g, o, c)); }
      }
      for (const [N, u, h, w] of [[7, 0.03, 13, 3.6], [7, 0.86, 26, 5.2]]) for (let i = 0; i < N; i++) { const a = t * (u > 0.5 ? 5 : 6.5) + i / N * TAU, S = sin(a); if ((S < 0) !== under) continue; tongue(g, x + sw(u) + cos(a) * rr(u) * 1.02, y - H * u + S * rr(u) * 0.36, h * life * (0.75 + 0.5 * h1(i, 3)), w, cos(a) * 6 - S * 4, F); }
      for (let i = 0; i < NB; i++) { // Bänder: q läuft vom Fuß zur Krone
        const a0 = t * 8.4 + i / NB * TAU, B = []; let T = [], U = []; for (let j = 0; j <= 24; j++) { const q = j / 24, a = a0 + q * 8.2, S = sin(a); if ((S < 0) === under) { T.push([x + sw(q) + cos(a) * rr(q), y - H * q + S * rr(q) * 0.36]); U.push(q); } else if (T.length) { B.push([T, U]); T = []; U = []; } } if (T.length) B.push([T, U]);
        for (const [T2, V] of B) { if (T2.length < 3) continue; const q0 = V[0], q1 = V[V.length - 1], mid = (q0 + q1) / 2, w = u => (1.7 + 3.1 * mid) * Math.pow(sin(cl(q0 + (q1 - q0) * u, 0.02, 0.98) * Math.PI), 0.6) * Math.min(1, u * 5 + 0.15, (1 - u) * 5 + 0.15) * (under ? 1 : mid > 0.12 && mid < 0.7 ? 0.72 : 1); if (fe) { al(g, life * (under ? 1 : 0.95), () => fe.band(g, T2, u => w(u) * 1.25, u => 0.15 + 0.7 * (q0 + (q1 - q0) * u) + (i % 2) * 0.15, -1, i)); continue; } al(g, life * (under ? 1 : 0.92), () => { ribbon(g, T2, u => w(u) * 1.35, F[1]); ribbon(g, T2, w, F[i % 2 ? 2 : 3]); ribbon(g, T2, u => w(u) * 0.42, F[i % 2 ? 3 : 4], u => -w(u) * 0.3); }); }
      }
      if (!under) for (let i = 0; i < 7; i++) { const f = fr(t * 0.9 + i * 0.143), a = t * 6 + i * 2.4 + f * 5, q = rr(f) * (1.05 + f * 0.35); al(g, life * sin(f * Math.PI), () => { const X = x + cos(a) * q, Y = y - H * 1.25 * f + sin(a) * q * 0.36; shard(g, X, Y, 2.5 * (1.1 - f * 0.5), a + 1.9, F[2]); shard(g, X, Y, 1.3, a + 1.9, F[4]); }); }
      if (!under && Math.random() < 0.5) { const a = Math.random() * TAU; A.part(x + cos(a) * r * 0.8, y - Math.random() * 40, -sin(a) * 45, -35 - Math.random() * 35, 0.6, Math.random() < 0.5 ? F[3] : F[4], 1, -10); }
    },
    zDragon: (A, z, t, life, under) => { if (under) glow(A.ctx, z.x, z.y - 8, z.r * 1.5, D[2], 0.6 * life, z.r); twister(A, z, t, life, under, { h: 48, w: 3, a: 0.94, floor: '#160838', cols: [[D[0], D[1], D[2]], ['#a83a14', D[3], D[4]]] }); if (!under && Math.random() < 0.45) { const a = Math.random() * TAU; A.part(z.x + cos(a) * z.r * 0.8, z.y - Math.random() * 34, -sin(a) * 45, -30 - Math.random() * 25, 0.55, Math.random() < 0.5 ? D[2] : D[4], 1, -10); } },
    zWind: (A, z, t, life, under) => { const g = A.ctx; twister(A, z, t, life, under, { h: 50, w: 2.2, a: 0.72, floor: '#4a4658', cols: [['#8f96b4', '#ccd4ea', '#ffffff'], ['#a8b0cc', '#e6ecfa', '#ffffff']] }); for (let i = 0; i < 9; i++) { const a = t * (5 + i % 3) + i * 2.4, S = sin(a); if ((S < 0) !== under) continue; const u = fr(t * 0.45 + i * 0.13), rr = z.r * (0.45 + 0.55 * u), X = z.x + cos(a) * rr, Y = z.y - u * 48 + S * rr * 0.36; al(g, life * sin(u * Math.PI), () => i % 3 ? dot(g, X, Y, 1.2, '#cfc6b8') : leaf(g, X, Y, 3, a * 2, RAMP.grass)); } if (under) for (let i = 0; i < 6; i++) { const q = fr(t * 1.2 + i / 6), a = i * 1.05 + t; al(g, 0.4 * life * (1 - q), () => dot(g, z.x + cos(a) * z.r * (0.5 + q * 0.6), z.y + sin(a) * z.r * 0.6 * (0.5 + q * 0.6), 3 + q * 4, '#a9a2b6', 2 + q * 2)); } },
    zWhirl: (A, z, t, life, under) => { // Strudel am Boden, Schaumarme laufen in die Mitte, Wasser steigt am Rand hoch
      const g = A.ctx, P = RAMP.water, { x, y, r } = z, k = 0.62;
      if (under) {
        al(g, 0.9 * life, () => { dot(g, x, y, r * 1.06, P[0], r * 1.06 * k); dot(g, x, y, r, P[1], r * k); dot(g, x, y + 0.5, r * 0.6, '#174a9e', r * 0.6 * k); dot(g, x, y + 1, r * 0.3, P[0], r * 0.3 * k); });
        for (let i = 0; i < 6; i++) { const T = []; for (let j = 0; j <= 18; j++) { const q = j / 18, a = t * 5.2 + i * TAU / 6 + q * 3.5, rr = r * (0.98 - q * 0.86); T.push([x + cos(a) * rr, y + sin(a) * rr * k]); } al(g, life, () => { ribbon(g, T, u => 3 * (1 - u) * Math.min(1, u * 5 + 0.2), i % 2 ? P[2] : P[3]); ribbon(g, T, u => 1.1 * (1 - u) * Math.min(1, u * 5 + 0.2), P[5]); }); }
      }
      for (let i = 0; i < 3; i++) for (const [c, w] of [[P[1], 2.5], [P[2], 1.8], [P[4], 0.7]]) al(g, 0.9 * life, () => halfArc(g, x, y - 5 - i * 7, r * (0.94 - i * 0.12), r * (0.94 - i * 0.12) * 0.44, t * 7.5 + i * 2.1, 2.7, w, c, under)); // Wasserbänder um die Karte
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 3, S = sin(a); if ((S < 0) !== under) continue; const v = fr(t * 1.6 + i * 0.37); al(g, life, () => dropShape(g, x + cos(a) * r * (1 + v * 0.12), y + S * r * k - sin(v * Math.PI) * 11, 1.9 * (1 - v * 0.6), v < 0.5 ? -Math.PI / 2 : Math.PI / 2, P)); }
    },
    zHole: (A, z, t, life, under) => { // Schwarzes Loch: glühende Scheibe rast um den Kern, Licht wird spiralförmig hineingezogen
      const g = A.ctx, P = RAMP.dark, { x, y, r } = z, cy = y - 6, R = r * 0.25 * life * (1 + sin(t * 9) * 0.03);
      if (under) { shade(g, x, y, r * 1.3, '#07020f', life, r * 0.82); for (let i = 0; i < 7; i++) { const T = []; for (let j = 0; j <= 18; j++) { const q = j / 18, a = t * 3.6 + i * TAU / 7 + q * 3.8, rr = r * (1.02 - q * 0.8); T.push([x + cos(a) * rr, y + sin(a) * rr * 0.6 - q * 5]); } al(g, 0.95 * life, () => { ribbon(g, T, u => 2.8 * (1 - u * 0.6) * Math.min(1, u * 4 + 0.05), P[i % 2 ? 1 : 2]); ribbon(g, T, u => 0.9 * Math.min(1, u * 3), P[3]); }); } glow(g, x, cy, r * 0.95, P[2], 0.8 * life, r * 0.7); }
      const disc = () => { for (const [k, w, c, sp] of [[2.4, 3.4, P[2], 6], [2, 3, P[3], 8], [1.68, 1.9, '#ff9ae8', 10], [1.45, 1, P[5], 12]]) for (const o of [0, 2.1, 4.2]) al(g, 0.95 * life, () => halfArc(g, x, cy, R * k, R * k * 0.4, t * sp + o, 2.4, w * r / 30, c, under)); };
      if (under) { disc(); return; }
      dot(g, x, cy, R + 1.5, P[3]); dot(g, x, cy, R + 0.6, P[5]); dot(g, x, cy, R, '#000000'); disc();
      for (let i = 0; i < 12; i++) { const v = fr(t * 0.9 + i * 0.083), a = i * 2.4 + v * v * 7 + t, rr = r * (1.05 - v * 0.85); al(g, life * sin(v * Math.PI), () => star(g, x + cos(a) * rr, cy + sin(a) * rr * 0.6 - (1 - v) * 7, 2.6 * (1 - v * 0.5), i % 3 ? P[4] : '#ff9ae8', a, 4, 0.24)); }
    }
  };

  // ======== Fallende Brocken: Feuerball mit langem Schweif ========
  const meteor = pal => (A, x, y, q, t) => {
    const g = A.ctx, P = RAMP[pal], fx = x - 50 * (1 - q), fy = y - 190 * (1 - q), l = Math.hypot(50, 190), ux = 50 / l, uy = 190 / l, sh = 3 + q * 9;
    al(g, 0.45, () => dot(g, x, y + 1, sh, '#000000', sh * 0.42)); glow(g, x, y, sh * 2, P[2], 0.5 * q, sh);
    const T = (len, wob, ph) => { const r = []; for (let i = 0; i <= 14; i++) { const u = i / 14, w = sin(u * 8 - t * 30 + ph) * wob * u; r.push([fx - ux * len * u - uy * w, fy - uy * len * u + ux * w]); } return r; }, th = w => u => w * Math.pow(1 - u, 0.75) * (0.82 + 0.18 * cos(u * 9));
    const fe = pal === 'fire' && FE(); if (fe) { glow(g, fx, fy, 30, P[2], 1); for (const [l, w, wob, ph] of [[104, 4, 10, 0], [104, 4, 10, 3.1], [92, 9.5, 4, 1], [50, 5, 2, 4]]) fe.band(g, T(l, wob, ph), u => w * Math.pow(1 - u, 0.65), u => (l === 50 ? 0 : 0.15) + u, -1.4, ph); g.save(); g.translate(fx, fy); g.rotate(Math.atan2(uy, ux) - Math.PI / 2); for (const [o, h] of [[-6, 30], [6, 33], [0, 40]]) fe.flame(g, o, 7, h, 4, o * 0.8 + sin(t * 19 + o) * 4, o); g.restore(); for (let i = 0; i < 8; i++) { const f = fr(t * 2.2 + i * 0.125), D0 = 20 + f * 80; dot(g, fx - ux * D0 + sin(i * 3 + t * 8) * 11, fy - uy * D0, 1.3 * (1 - f * 0.7), i % 2 ? P[4] : P[2]); } }
    else { glow(g, fx, fy, 24, P[2], 0.9); if (pal === 'fire') { ribbon(g, T(86, 6, 0), th(9.4), P[0]); g.save(); g.translate(fx, fy); g.rotate(Math.atan2(uy, ux) - Math.PI / 2); for (const [o, h, w] of [[-7, 24, 3.4], [7, 27, 3.4], [-3, 38, 4], [4, 34, 4]]) tongue(g, o, 3, h, w, o * 0.9 + sin(t * 19 + o) * 4, P); g.restore(); for (let i = 0; i < 5; i++) { const f = fr(t * 2.2 + i * 0.2), D0 = 26 + f * 62, X = fx - ux * D0 + sin(i * 3 + t * 8) * 9, Y = fy - uy * D0; shard(g, X, Y, 3 * (1 - f * 0.7), -Math.PI / 2, i % 2 ? P[2] : P[3]); } }
    ribbon(g, T(74, 5, 0), th(7.6), P[1]); ribbon(g, T(62, 6, 2), th(6), P[2]); ribbon(g, T(46, 5, 4), th(4.4), P[3]); ribbon(g, T(28, 3, 1), th(2.8), P[5]); }
    dot(g, fx, fy, 8, P[2]); dot(g, fx + ux, fy + uy, 6.8, P[4]); stone(g, fx + ux * 0.5, fy + uy * 0.5, 4.6, t * 9, 5); g.strokeStyle = P[5]; g.lineWidth = 1.4; g.beginPath(); g.arc(fx, fy, 8.4, Math.atan2(uy, ux) - 1, Math.atan2(uy, ux) + 1); g.stroke();
    if (Math.random() < 0.6) A.part(fx + (Math.random() - 0.5) * 8, fy - 5, (Math.random() - 0.5) * 34, -14 - Math.random() * 20, 0.4, Math.random() < 0.5 ? P[3] : P[4], 1, 40);
  };
  const fall = { meteor: meteor('fire'), comet: meteor('dragon') };

  // ======== Aufladen vor Strahlen: Lichtfäden strömen spiralförmig in die Kugel ========
  function charge(A, x, y, s, q, t, k, big, fx, fy, left) {
    const g = A.ctx, P = k === 'normal' ? RAMP.hyper : C(k);
    glow(g, fx, fy, (16 + 12 * q) * big, P[2], 0.5 * q, (7 + 5 * q) * big); glow(g, x, y, s * 4 + 6, P[2], 0.75);
    for (let i = 0; i < 3; i++) { const v = fr(q * 2.6 + i / 3), R = (1 - v) * 24 * big + s; al(g, 0.8 * v, () => ring(g, x, y, R, R * 0.8, 0.5 + v * 1.1, P[3])); }
    for (let i = 0; i < 9; i++) { const v = fr(t * 1.9 + i * 0.381), an = i * 2.4 + v * 1.9, T = []; for (let j = 0; j <= 6; j++) { const R = (1 - v) * 32 * big + s * 0.5 + j * 1.9, a = an - j * 0.075; T.push([x + cos(a) * R, y + sin(a) * R * 0.8]); } al(g, Math.min(1, v * 1.7), () => { ribbon(g, T, u => 1.5 * (1 - u), P[2 + i % 2]); ribbon(g, T, u => 0.65 * (1 - u), P[5]); }); }
    if (k === 'electric' && q > 0.25) { const n = Math.floor(t * 22); for (let i = 0; i < 2; i++) { const a = h1(n, i) * TAU; bolt(g, x, y, x + cos(a) * (s + 11), y + sin(a) * (s + 9), n + i, 0.7, P, 0); } }
    const j = s + sin(t * 34) * 0.5; dot(g, x, y, j + 1, P[1]); dot(g, x, y, j, P[2]); dot(g, x, y, j * 0.78, P[3]); dot(g, x, y, j * 0.5, P[5]); star(g, x, y, s * (1.7 + 0.35 * sin(t * 21)), P[5], t * 2.2, 4, 0.13);
    if (left < 0.1) { dot(g, x, y, s * 1.15, '#ffffff'); al(g, left * 10, () => ring(g, x, y, s + (0.1 - left) * 170, (s + (0.1 - left) * 170) * 0.8, 1.6, '#ffffff')); }
  }

  root.AttackFX = { kit: { RAMP, C, SMOKE, cl, ease, h1, fr, glow, shade, al, dot, ring, poly, flow, ribbon, smear, star, leaf, heart, tongue, crystal, cluster, tuft, splinter, FROST, bolt, boltPts, blast, dropShape, bubble, stone, orb, along, twister, shard, inkArcs, INK, saw, FE, PE, ranke }, set lite(v) { lite = v; }, get lite() { return lite; }, begin() { licks = 0; }, shot, hit, strike, zone, fall, charge, tear, crystal, bolt, glow, orb: (g, x, y, s, k) => orb(g, x, y, s, C(k)) };
})(typeof self !== 'undefined' ? self : this);
