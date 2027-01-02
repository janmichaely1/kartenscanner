// Kahlberg, tief im Inneren (Heatran, Wunsch von Jan): eine Felsinsel in zäher Lava, dahinter die Höhlenwand mit einem glühenden Schlot. Die Lava steigt im Kampf von den Rändern.
// Karten, Zeiten und Regeln stehen in heatran.js. Gemalt mit dem 3D-Maler aus arena-hoenn.js. Die Lava liegt immer unter Karten und Felsen.
(function (root) {
  const K = root.ArenaHD.kit, HT = root.Heatran, { h1, glow, mist, put, cl, spr, rad, oval, TAU } = K, { TG, arena, field } = root.ArenaHD2, { szene, ding, ST, glatt, weich, fest, schatten, canvas } = K.WELT, { platten } = K.WELT.BAU;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, max = Math.max, min = Math.min, hyp = Math.hypot, rnd = Math.random, fr = v => v - fl(v), { ID, E0, STEIN, KRATER } = HT, [MX, MY, RX, RY] = E0, L = [-0.55, 0.78, 0.2];
  const LAVA = ['#3c0c08', '#a8200a', '#f45a10', '#ffa42c', '#fff0a0'], BODEN = ['#1a1218', '#3a2a30', '#5e4a4c', '#8a6e68', '#c4a498'], WAND = ['#0e0a12', '#241a24', '#43313a', '#6c5054', '#a88478'], FUNKEN = ['#fff0a0', '#ffa42c', '#f45a10'];
  TG[ID] = WAND;

  // ======== Formen ======== Uferlinie: bei jeder Größe dieselben Buchten, nie weiter innen als die Insel
  const ufer = a => 1.045 + glatt(cos(a) * 2.1 + 3, sin(a) * 2.1) * 0.05 + glatt(cos(a) * 6 + 9, sin(a) * 6) * 0.025, lage = (x, y) => hyp((x - MX) / RX, (y - MY) / RY), innen = (x, y) => lage(x, y) / ufer(Math.atan2((y - MY) / RY, (x - MX) / RX)); // < 1 auf der Insel
  const wandY = x => 97 + glatt(x / 24 + 2, 4) * 9 + glatt(x / 7, 9) * 3 - 9 * Math.exp(-(((x - MX) / 30) ** 2)); // Fuß der Höhlenwand
  // zähe Lava: dunkle Haut, darin helle Adern (0 bis 1). s = zweite Schicht
  const haut = (x, y, s) => { const u = x + glatt(x / 26 + s * 7, y / 20) * 16, v = y * 1.35 + glatt(x / 24 + 5, y / 22 + s * 3) * 14, a = abs(glatt(u / 33 + s * 4, v / 33)), b = abs(glatt(u / 13 + 8, v / 13 + s * 5)); return cl(0.13 + 0.4 * (1 - weich(a / 0.34)) + 0.42 * (1 - weich(a / 0.1)) + 0.2 * (1 - weich(b / 0.12)) * (1 - weich(a / 0.5)) + glatt(u / 7, v / 5) * 0.09); };
  const HEX = LAVA.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), farbe = v => { const q = cl(v) * 4, i = min(3, fl(q)), f = q - i; return [0, 1, 2].map(k => HEX[i][k] + (HEX[i + 1][k] - HEX[i][k]) * f); };

  // ======== Hintergrund ========
  const boden = (x, y, z, na, nb) => {
    const Y = z * ST, q = innen(x, Y), w = wandY(x); if (Y < w + 0.5) { const s = abs(glatt(x / 11 + y / 30, y / 16 + 3)); return [glatt(x / 5, y / 4) * 0.1 - 0.05 + (s < 0.03 ? -0.07 : 0) - cl((y - 50) / 110) * 0.3, 1]; }
    if (q > 1) return [haut(x, Y, 0) - 0.74, 2, 1];
    const [d, id] = platten(x + glatt(x / 9, z / 9) * 7, z + glatt(x / 8 + 4, z / 8) * 7, 21), t = h1(id, 3) - 0.5, rand = cl((q - 0.86) / 0.14), fuge = d < 1.5; // unregelmäßige Steinplatten, am Rand verbrannt
    if (fuge && rand > 0.1 + h1(id, 8) * 0.9) return [0.05 + rand * 0.1 - 0.3, 2, 1]; return [(fuge ? -0.2 : t * 0.13) + glatt(x / 4, z / 4) * 0.1 + glatt(x / 1.5, z / 1.5) * 0.05 - rand * 0.16, 0]; };
  const hoehe = (x, z) => { const Y = z * ST, w = wandY(x); if (Y < w) { const t = (w - Y) / ST; return weich(t / 9) * 46 + max(0, t - 5) * 1.5 + glatt(x / 15, z / 11) * 13 * weich(t / 8) + glatt(x / 6, z / 5 + 4) * 5 * weich(t / 5); } const q = innen(x, Y); return q < 1 ? 5 * weich((1 - q) / 0.05) + glatt(x / 16, z / 16) * 0.9 : 0; };
  arena(ID, (c, V, r, BS) => {
    const s = szene(V, BS, { L, hoch: [-4, 120], ks: 2.2, amb: 0.34, sonne: 0.5 }, w => {
      w.land(V.x - 20, V.y / ST - 20, V.x + V.w + 20, (V.y + V.h) / ST + 30, BS < 3 ? 3 : 1.3, hoehe, 0);
      for (const [x, y, a, h, e] of ZAPFEN) w.fels(x, 0, y / ST, a, h, 1, 0, e, 8, 0.34);
    }, [{ P: BODEN, Q: [WAND, LAVA], f: boden }, { P: WAND, f: (x, y, z) => glatt(x / 4, y / 5 + z / 4) * 0.1 }]);
    c.drawImage(s.cv, V.x, V.y, V.w, V.h); c.save(); c.globalCompositeOperation = 'screen'; // Widerschein an der Wand, Schlot in der Mitte
    for (let x = V.x; x <= V.x + V.w; x += 24) glow(c, x, wandY(x) + 2, 34, '#ff5a14', 0.34, 44); glow(c, KRATER[0], KRATER[1] - 12, 62, '#ff7a1c', 0.5, 66); glow(c, KRATER[0], KRATER[1], 30, '#ffd070', 0.45, 20); c.restore();
    const g = c.createLinearGradient(0, V.y, 0, V.y + 70); g.addColorStop(0, 'rgba(8,4,12,0.72)'); g.addColorStop(1, 'rgba(8,4,12,0)'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, 70);
  });
  const ZAPFEN = [[22, 88, 9, 34, 3], [34, 91, 5, 20, 5], [190, 88, 10, 38, 7], [176, 92, 5, 18, 2], [-20, 90, 11, 44, 4], [236, 90, 12, 46, 6], [72, 85, 5, 16, 8], [146, 86, 5, 20, 9]];

  // ======== Steigende Lava ========
  const bahn = (c, q) => { for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, u = ufer(a) * q; c[i ? 'lineTo' : 'moveTo'](MX + cos(a) * RX * u, MY + sin(a) * RY * u); } c.closePath(); }; // Uferlinie bei Größe q
  const ring = (c, V, q, aussen) => { c.beginPath(); if (aussen) bahn(c, aussen); else { c.moveTo(V.x - 2, V.y + V.h + 2); for (let x = V.x - 2; x <= V.x + V.w + 6; x += 6) c.lineTo(x, wandY(x) + 2); c.lineTo(V.x + V.w + 2, V.y + V.h + 2); c.closePath(); } bahn(c, q); };
  const PL = { x: -48, y: 76, w: 312, h: 316 }, platte = (k, s) => { const key = '_' + s; if (platte[key]) return platte[key]; const cv = canvas(PL.w * k, PL.h * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(-PL.x, -PL.y); // 0: zähe Lava, 1: dunkle Schollen, die darauf treiben, 2: glühende Risse im Boden als Warnung
    field(c, PL.x, PL.y, PL.w, PL.h, 1 / k, s === 2 ? (x, y) => { const [d, id] = platten(x + glatt(x / 9, y / 7) * 7, y / ST + glatt(x / 8 + 4, y / 7) * 7, 21), e = d + glatt(x / 3, y / 3) * 1.2; return [...farbe(0.95 - e * 0.13), cl(1 - e / 4.2)]; } : s === 1 ? (x, y) => { const u = x + glatt(x / 12 + 3, y / 10) * 6, v = y * 1.35 + glatt(x / 11 + 8, y / 10) * 6, n = glatt(u / 30 + 6, v / 26) + glatt(u / 11 + 2, v / 10) * 0.42 - 0.1, k = cl(n / 0.07), h = 0.5 + glatt(x / 5, y / 4) * 0.5 + glatt(x / 1.6, y / 1.4) * 0.25; return n < 0 ? [0, 0, 0, 0] : [...[[255, 46], [150, 22], [40, 20]].map(([a, b]) => (a * (1 - k) + b * k) * (0.72 + h * 0.5)), cl(n / 0.025)]; } : (x, y) => [...farbe(haut(x, y, s)), 1]); return platte[key] = cv; };
  const KL = 1.6, lege = (c, s, dx, dy) => c.drawImage(platte(KL, s), PL.x + dx, PL.y + dy, PL.w, PL.h);
  const FELSEN = [[-20, 138, 13, 30, 1], [238, 130, 12, 34, 2], [-24, 306, 10, 20, 3], [241, 296, 11, 22, 4], [0, 348, 15, 26, 5], [214, 352, 16, 28, 6], [22, 118, 7, 16, 7], [200, 114, 8, 18, 8]];
  const felsM = i => k => { const [, , r, h, e] = FELSEN[i]; return ding(64, 84, 32, 62, k, [{ P: WAND, Q: [LAVA], f: (x, y, z) => y < 1.5 ? [0.05, 1, 1] : glatt(x / 4, y / 4 + z / 4) * 0.12 + 0.03 }], w => { w.fels(0, -2, 0, r, h, 0, 0, e + 20, 9, 0.3); w.fels(r * 0.9, -2, 3, r * 0.55, h * 0.45, 0, 0, e + 31, 8, 0.3); w.fels(-r * 0.8, -2, 4, r * 0.45, h * 0.3, 0, 0, e + 42, 8, 0.3); }, { L }); };
  // abgekühlte Lava: graue Schollen, beim Eis mit Reif
  const krusteM = eis => c => { for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i / 13) * 25, x = cos(a) * d, y = sin(a) * d * 0.72, r = (6.5 + h1(i, 31) * 8) * (1 - d / 60), p = o => { c.beginPath(); for (let j = 0; j < 9; j++) { const w = j / 9 * TAU + i, e = r * (0.62 + h1(i, j) * 0.6); c.lineTo(x + cos(w) * e, y + sin(w) * e * 0.74 - o); } c.closePath(); }; p(0); c.fillStyle = '#140c12'; c.fill(); p(1.4); c.fillStyle = i % 3 ? '#4a3e48' : '#5c4e56'; c.fill(); p(1.4); c.strokeStyle = eis ? 'rgba(220,244,255,0.8)' : 'rgba(160,140,146,0.7)'; c.lineWidth = eis ? 1.1 : 0.6; c.stroke(); } };
  // Magmastein auf seinem Sockel
  const steinM = k => ding(60, 60, 30, 42, k, [{ P: BODEN, f: (x, y, z) => glatt(x / 3, y / 3 + z / 3) * 0.12 }, { P: ['#5c1008', '#c02c0c', '#ff7a1c', '#ffc850', '#fff8d0'], Q: [LAVA], glut: false, glanz: 0.5, hart: 22, f: (x, y, z) => { const a = abs(glatt(x / 4 + 2, y / 4 + z / 5)); return a < 0.1 ? [0.22 - a * 2, 1, 1] : [-0.3 + glatt(x / 3, y / 3) * 0.12, 0]; } }], w => {
    w.fels(0, -1, 0, 15, 5, 0, 0, 3, 10, 0.2); w.fels(1, 3, -1, 10, 5, 0, 0.04, 8, 9, 0.2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; w.fels(cos(a) * 8, 6, sin(a) * 7, 2.6, 6 + h1(i, 3) * 4, 0, 0.02, i + 12, 6, 0.3); } w.ei(0, 15, 0, 8, 8.6, 7.6, 1); }, { L, amb: 0.42 });

  const skala = g => max(2, min(5, g.S || 3));
  K.AMB[ID] = (g, c, t, V) => {
    const S = skala(g), e = g.sim.env && g.sim.env.eig, q = e ? e.q : 1, li = g.lite, idle = g.opts.idle, heiss = e && e.steigt ? 1 : 0, w = 1 + sin(t * 1.3) * 0.004, qq = q * w;
    // Warnung: bis zur nächsten Uferlinie brechen glühende Risse auf
    if (e && (e.warn || e.steigt) && !e.fertig()) { const n = e.naechste(), k = e.steigt ? 1 : cl((t - e.warnT) / 0.5) * (0.86 + 0.14 * sin(t * 9)); c.save(); ring(c, V, n, qq); c.clip('evenodd'); c.globalAlpha = 0.4 * k; c.fillStyle = '#ff4a10'; c.fillRect(V.x, V.y, V.w, V.h); c.globalAlpha = k; lege(c, 2, 0, 0); c.restore(); c.save(); c.globalAlpha = 0.9 * k; c.strokeStyle = '#ffd060'; c.lineWidth = 1.6; c.setLineDash([6, 5]); c.lineDashOffset = -t * 14; c.beginPath(); bahn(c, n); c.stroke(); c.restore(); }
    c.save(); ring(c, V, qq); c.clip('evenodd'); lege(c, 0, sin(t * 0.11) * 9, cos(t * 0.13) * 7); lege(c, 1, cos(t * 0.09) * 10, sin(t * 0.12) * 7); 
    for (let i = 0; i < (li ? 5 : 11); i++) { const v = t * (0.35 + h1(i, 1) * 0.3) + h1(i, 2) * 9, p = fr(v), n = fl(v), a = h1(i, n) * TAU, u = qq * 1.1 + h1(n, i) * (1.5 - qq), x = MX + cos(a) * RX * u, y = MY + sin(a) * RY * u, r = 2 + h1(i, n + 4) * 3.4; if (p < 0.7) { const k = weich(p / 0.7); oval(c, x, y, r * k * 1.2, r * k, '#a8200a'); oval(c, x - r * 0.2 * k, y - r * 0.25 * k, r * k * 0.7, r * k * 0.5, '#ffa42c'); } else { const k = (p - 0.7) / 0.3; c.globalAlpha = 1 - k; c.strokeStyle = '#ffe08a'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r * (1.2 + k), r * (1 + k) * 0.8, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } } // Blasen
    if (e) for (const z of e.kruste) { const k = cl((t - z.t0) / 0.4), x = MX + cos(z.w) * RX * qq * 1.13, y = MY + sin(z.w) * RY * qq * 1.13; put(c, spr('kbk' + (z.k === 'ice'), 84, 60, 42, 30, krusteM(z.k === 'ice')), x, y, k, k); for (let i = 0; i < 3; i++) { const p = fr(t * 0.5 + i / 3); mist(c, x + (i - 1) * 9, y - p * 22, 7 + p * 8, 5 + p * 6, '#e8e4ea', 0.4 * sin(p * Math.PI)); } } // abgekühlte Kruste
    c.restore();
    // Ufer: dunkel verbrannt, davor ein glühender Saum
    c.save(); c.lineJoin = 'round'; c.beginPath(); bahn(c, qq * 0.985); c.strokeStyle = 'rgba(20,8,10,0.55)'; c.lineWidth = 6; c.stroke(); for (const [b, f] of [[4.4 + heiss * 3, '#f45a10'], [2.2 + heiss * 1.6, '#ffb43a'], [0.9, '#fff6c0']]) { c.beginPath(); bahn(c, qq * 1.004); c.strokeStyle = f; c.lineWidth = b; c.stroke(); } c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (li ? 8 : 16); i++) { const a = i / (li ? 8 : 16) * TAU; glow(c, MX + cos(a) * RX * qq * 1.03, MY + sin(a) * RY * qq * 1.03, 24, '#ff5a14', 0.16 + 0.05 * sin(t * 2 + i * 2) + heiss * 0.14, 17); } c.restore();
    FELSEN.forEach(([x, y], i) => { glow(c, x, y, 24, '#ff7a1c', 0.5, 11); put(c, fest('kbf' + i, S, felsM(i)), x, y); });
    const b = g.opts.beg && g.opts.beg(); if (idle && b && b.art === 'heatran' && !b.team) { const [x, y] = STEIN, m = fest('kbs', S, steinM), p = 0.5 + 0.5 * sin(t * 2); schatten(c, m, x, y); glow(c, x, y - 2, 40, '#ff7a1c', 0.24 + 0.14 * p, 24); put(c, m, x, y); glow(c, x, y - 11, 20, '#ff8a2a', 0.12 + 0.1 * p); }
    for (let i = 0; i < (li ? 6 : 16); i++) { const v = t * (0.16 + h1(i, 5) * 0.12) + h1(i, 6), p = fr(v), n = fl(v), a = h1(i, n + 2) * TAU, u = qq * 1.08 + h1(n, i + 3) * 0.3, x = MX + cos(a) * RX * u + sin(t + i) * 5, y = MY + sin(a) * RY * u - p * 52; glow(c, x, y, 2.6, '#ffb43a', 0.9 * sin(p * Math.PI)); } // Funken
  };
  // Fortsetzung neben der Arena: nur Lava, sonst stünden dort gespiegelte Inseln
  K.RAND = K.RAND || {}; K.RAND[ID] = a => { const V = a.view, w = a.bg.width, h = a.bg.height, cv = canvas(w, h), c = cv.getContext('2d'); c.drawImage(a.bg, 0, 0); c.scale(w / V.w, h / V.h); c.translate(-V.x, -V.y); ring(c, V, 0.01); c.clip('evenodd'); lege(c, 0, 0, 0); lege(c, 1, 0, 0); return cv; };
  K.WARM[ID] = S => [() => platte(KL, 0), () => platte(KL, 1), () => platte(KL, 2), ...FELSEN.map((_, i) => () => fest('kbf' + i, S, felsM(i)))];

  // ======== Ereignisse ========
  const beben = (g, d, a) => { const t = g.sim.t; g.shakeUntil = max(g.shakeUntil, t + d); g.quakeUntil = max(g.quakeUntil || 0, t + d); g.shakeAmp = max(g.shakeAmp || 0, a); };
  K.FX[ID] = (g, ev) => { const { x, y } = ev, t = g.sim.t; switch (ev.v) {
    case 'hspringt': beben(g, 0.6, 4); g.glows.push({ x, y: y - 6, r: 54, c: '#ff6a14', c2: '#fff0a0', t0: t, dur: 0.8 }); g.burst(x, y - 4, 50, FUNKEN, 120, 1, 130, 2); return true;
    case 'hwarn': beben(g, 0.5, 1.5); return true;
    case 'hsteigt': beben(g, 0.7, 2.5); return true;
    case 'hplatsch': g.glows.push({ x, y: y - 4, r: 26, c: '#ff6a14', c2: '#fff0a0', t0: t, dur: 0.4 }); g.burst(x, y - 3, 26, FUNKEN, 74, 0.8, 130, 2); return true;
    case 'hkalt': g.burst(x, y - 4, 16, ['#ffffff', '#c8d4dc', '#8c98a4'], 26, 1, -36, 2); return true;
  } return false; };
})(typeof self !== 'undefined' ? self : this);
