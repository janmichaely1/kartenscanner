// Drachenstiege (Die Frage von N, 01.01.2027): runde, halb verfallene Plattform auf der Spitze eines uralten Turms, hoch über den Wolken. Dahinter wartet Reshiram oder Zekrom, aus echten Karten freigestellt. Nur für diese Begegnung.
// Gleicher Stil wie Zugewachsener Weg: gerechnete, glatte Flächen mit Licht und Schatten, Säulen als kleine 3D-Modelle. Regeln in cardlocke.js (nStart, dracheStart …), Ablauf in app.js (clDrachePop)
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, cl, lin, oval, glow, mist, spr, put, al } = K;
  const { arena, vignette } = root.ArenaHD2, { Bau, neu } = K.BAU, { karte, rausch, fest, ersetze, stufe, sk, riss } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, fl = Math.floor, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'drachenstiege', C = ARENAS[ID], MX = 108, MY = 236, RX = 134, RY = 120, KY = RY / RX;
  // ======== Farben: warmer Sandstein, weißer und schwarzer Stein, Wolken im Abendlicht ========
  const STEIN = ['#2b2a3a', '#55526a', '#86819a', '#b8b0bc', '#ebe2dc'], FUGE = ['#15141f', '#2b2938', '#454256', '#686278', '#989098'], HELL = ['#5d6684', '#98a2c0', '#cdd5ea', '#eef2fc', '#ffffff'], DUNKEL = ['#06070e', '#10131f', '#1f2436', '#3a4260', '#7480a8'], WOLKE = ['#33406e', '#5a6a9c', '#94a0c8', '#d2cfe0', '#fff2e6'], FELS = ['#171624', '#302d42', '#524d66', '#7c748c', '#b0a6b4'];
  const SAEULE = [{ P: STEIN, rau: 0.26 }, { P: HELL, rau: 0.18 }, { P: DUNKEL, rau: 0.18 }];
  // Säule: Sockel, Schaft aus Trommeln, oben gebrochen, mit einem Ring aus weißem oder schwarzem Stein
  const saeule = (k, st, i) => { const b = new Bau(44, 70, 22, 58, k, 0.12), h = st ? 20 : [44, 34, 27, 39][i % 4]; b.kiste(0, 2.4, 0, 9, 2.4, 9, 0, 0.1); b.kiste(0, 6, 0, 7.4, 1.5, 7.4, 0, 0.1);
    for (let y = 8; y < h; y += 6) b.kette([[0, y, 0, 6 - y * 0.02], [0, Math.min(h, y + 5.2), 0, 5.9 - y * 0.02]], y === 20 || y === 14 && st ? 1 + i % 2 : 0, 0, 0.24);
    b.kette([[-2, h, 0, 4], [-3.4, h + 4, 1, 1.8]], 0, 0, 0.3); if (!st && !(i % 4)) b.kiste(0, h + 3, 0, 8.4, 2.2, 8.4, 0, 0.14); for (let j = 0; j < 4; j++) b.kugel(-11 + j * 7 + h1(j, i) * 3, 1, 8 + h1(j, i + 4) * 3, 1.3 + h1(j, i + 2) * 1.4, 0, 0); return b.bild(SAEULE, 3); };
  const nr = o => C.obst.findIndex(q => q.x === o.x && q.y === o.y) + 4;
  // > 0: auf der Plattform. Der Rand ist ausgebrochen
  const rand = (x, y) => { const u = (x - MX) / RX, v = (y - MY) / RY, a = Math.atan2(v, u), i = fl((a / TAU + 0.5) * 34); return (1 - hyp(u, v)) * RX - h1(i, 7) * 6 * (h1(i, 3) > 0.55 ? 1.5 : 0.3) + (rausch(x / 5, y / 4) - 0.5) * 2.4; };
  const taiji = (u, v, R) => { const d = hyp(u, v); if (d > R) return -1; const o = hyp(u, v + R / 2), w = hyp(u, v - R / 2); if (o < R * 0.15) return 1; if (w < R * 0.15) return 0; if (o < R / 2) return 0; if (w < R / 2) return 1; return u < 0 ? 0 : 1; }; // 0 weiß, 1 schwarz: Wahrheit und Ideale umeinander
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.6 : 0.5;
    karte(c, V, res, (x, y, o) => {
      const d = rand(x, y), k = rausch(x / 7, y / 5.6), f = rausch(x / 1.6, y / 1.4);
      if (d < 0) {
        let t = 99; if (y > MY) for (let s = 2; s < 46; s += 2) if (rand(x, y - s) > 0) { t = s; break; }
        if (t < 40 + rausch(x / 7, 2) * 6) { const j = fl(t / 9), i = fl(x / 15 + (j % 2) * 0.5), fu = Math.min(fr(t / 9) * 9, fr(x / 15 + (j % 2) * 0.5) * 15); o.m = 5; o.w = 1; o.h = cl(fu / 1.4) * 1.6 + (k - 0.5) * 3; o.v = 0.05 - t / 40 * 0.42 + (h1(i, j) - 0.5) * 0.12; return; } // Mauer des Turms
        const q = rausch(x / 44 + 3, y / 20 + 5) * 0.55 + rausch(x / 19, y / 10) * 0.3 + rausch(x / 8, y / 5) * 0.15, hoch = cl((150 - y) / 150); o.m = 4; o.z = 0; o.h = q * 14; o.v = -0.2 + (q - 0.5) * 0.95 - hoch * 0.16; return; }
      const u = x - MX, v = (y - MY) / KY, R = hyp(u, v), a = Math.atan2(v, u) / TAU + 0.5, z = taiji(u, v, 40); o.z = 0;
      o.h = (k - 0.5) * 0.9 + (f - 0.5) * 0.7; o.v = (k - 0.5) * 0.16 + (rausch(x / 30, y / 24) - 0.5) * 0.2;
      if (z >= 0) { o.m = z ? 3 : 2; const e = Math.min(40 - R, 9); o.h += cl(e / 1.5) * 1.4; o.v += z ? 0.02 : -0.06; }
      else { const ring = [[40, 46, 0], [46, 66, 16], [66, 73, 48], [73, 98, 22], [98, 140, 30]].find(q => R >= q[0] && R < q[1]) || [0, 999, 0], n = ring[2], ve = n ? fr(a * n + ring[0] * 0.13) : 0.5, i = n ? fl(a * n + ring[0] * 0.13) : 0, fu = Math.min(R - ring[0], ring[1] - R, n ? Math.min(ve, 1 - ve) * TAU * R / n : 9);
        o.m = 0; o.h += cl(fu / 1.3) * 1.7; o.v += (h1(i, n) - 0.5) * 0.17; if (fu < 0.6) { o.m2 = 1; o.f = 0.8; }
        if (n === 48) { o.m = i % 2 ? 3 : 2; o.v -= i % 2 ? 0 : 0.1; } // Kranz aus weißen und schwarzen Steinen
        if (ring[0] === 73 && h1(i, 9) < 0.14 || ring[0] === 98 && h1(i, 11) < 0.2) { o.h -= 1.6; o.m2 = 1; o.f = 0.55; o.v -= 0.08; } }
      if (d < 3) o.v += 0.1;
    }, [STEIN, FUGE, HELL, DUNKEL, WOLKE, FELS], { amb: [1, 0.97, 1.03], key: 1.02, lang: 16, sch: 0.42, L: [[MX, 120, 30, 130, [1, 0.8, 0.62], 0.3]] });
    // Himmel oben: dunkler nach hinten, damit sich der Drache abhebt
    c.fillStyle = lin(c, 0, V.y, 0, 132, [0, 'rgba(22,26,64,0.72)'], [0.6, 'rgba(38,40,86,0.4)'], [1, 'rgba(60,58,104,0)']); c.fillRect(V.x, V.y, V.w, 132 - V.y);
    const stell = (x, y, i) => { mist(c, x + 5, y + 1, 19, 8, '#0a0a18', 0.5); mist(c, x, y, 13, 6, '#0a0a18', 0.5); put(c, fest('sts' + i, BS, k => saeule(k, 0, i)), x, y); };
    for (const [x, y, i] of [[44, 141, 1], [172, 141, 2]]) stell(x, y, i);
    if (klein) { C.obst.forEach((o, i) => stell(o.x, o.y, i + 4)); neu(); drache(c, 0, 'reshiram', 1); }
    vignette(c, V, '#0a0a1e', 0.34);
  });
  // ======== Der Drache ======== Reshiram aus xy6-63, Zekrom aus bw1-47. Bis das Bild da ist, ist der Himmel leer
  const BILD = {}, MASS = { reshiram: { b: 222, s: 312 / 491, x: 0, y: 44 }, zekrom: { b: 184, s: 317 / 404, x: 2, y: 48 } };
  if (typeof Image !== 'undefined') for (const d in MASS) { const im = new Image(); im.onload = () => { const da = () => { BILD[d] = im; }; im.decode ? im.decode().then(da, da) : da(); }; im.src = d + '.webp?v=1'; }
  const wolke = i => spr('dsw' + i, 130, 50, 65, 26, c => { for (let j = 0; j < 12; j++) mist(c, (h1(j, i) - 0.5) * 74, (h1(j, i + 2) - 0.5) * 13 + 3, 24, 10, j % 3 ? '#e8e4f0' : '#a8b0d4', 0.3); });
  function drache(c, t, d, a) {
    const im = BILD[d], m = MASS[d]; if (!im || a <= 0) return; const w = d === 'reshiram', h = m.b * m.s, x = MX - m.b / 2 + m.x, y = m.y + (w ? sin(t * 1.2) * 2.6 : sin(t * 1.6) * 0.5) - (1 - a) * 40;
    al(c, a, () => { if (w) mist(c, MX - 6, 206, 70, 15, '#0a0a1e', 0.42); else { mist(c, MX + 4, y + h - 3, 84, 13, '#04050f', 0.6); mist(c, MX - 14, y + h - 2, 52, 8, '#04050f', 0.6); } glow(c, MX, y + h * 0.5, 120, w ? '#ff9a4a' : '#3f8cff', 0.4 + 0.1 * sin(t * 2)); put(c, spr('dsd' + d, m.b, h, 0, 0, c => { c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, m.b, h); }), x, y); if (!w) for (let i = 0; i < 2; i++) mist(c, MX - 33 + i * 84, y + h + 1, 24, 5, '#8fb8f0', 0.4); });
  }
  // Blitz aus den Wolken, jedes Mal anders
  const blitz = (c, n, a) => { const x0 = C.view.x + 20 + h1(n, 1) * (C.view.w - 40); let x = x0, y = C.view.y; const P = [[x, y]]; while (y < 116) { y += 9 + h1(n, y) * 8; x += (h1(n, y + 1) - 0.5) * 22; P.push([x, y]); } c.lineJoin = 'round'; for (const [w, f] of [[5, 'rgba(70,150,255,' + 0.35 * a + ')'], [1.5, 'rgba(235,250,255,' + a + ')']]) { c.lineWidth = w; c.strokeStyle = f; c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); } };
  ersetze(ID, { pillar(g, c, o, x, y) { const st = stufe(o), i = nr(o); put(c, fest('sts' + st + i, sk(g), k => saeule(k, st, i)), x, y); if (st) riss(c, x, y - 4, 16, 1); return st ? 34 : 54; } });
  K.WARM[ID] = z => [4, 5, 6, 7].map(i => () => fest('sts0' + i, z, k => saeule(k, 0, i)));
  K.LI[ID] = [[MX, 120, 90, '#ffcf9a', 0.1]];
  const wer = g => { const b = g.opts.beg && g.opts.beg(); return b && b.d || null; };
  K.AMB[ID] = (g, c, t) => { neu(); const z = up(t), V = C.view, d = wer(g), u = g.opts.idle ? 0 : g.sim.t; // im Kampf steigt er auf und steht gleich als Karte auf der Plattform
    if (d === 'zekrom') { c.fillStyle = 'rgba(8,12,44,0.4)'; c.fillRect(V.x, V.y, V.w, V.h); } else if (d) { c.fillStyle = lin(c, 0, V.y, 0, 200, [0, 'rgba(255,120,50,0.3)'], [1, 'rgba(255,150,80,0)']); c.fillRect(V.x, V.y, V.w, 204); }
    for (let i = 0; i < 2; i++) { const p = fr(z * 0.01 + i / 2); al(c, sin(p * Math.PI) * 0.45, () => put(c, wolke(i), V.x - 60 + p * (V.w + 120), 46 + i * 34, 1.3, 1)); }
    if (d === 'zekrom') { const n = fl(z / 2.3), q = fr(z / 2.3) * 2.3; if (q < 0.34) { const a = q < 0.07 ? 1 : q < 0.13 ? 0.3 : cl((0.34 - q) / 0.2); al(c, 0.24 * a, () => { c.fillStyle = '#a8d4ff'; c.fillRect(V.x, V.y, V.w, 150); }); blitz(c, n, a); } }
    for (let i = 0; i < 4; i++) { const p = fr(z * 0.006 + i / 4); al(c, sin(p * Math.PI) * (d === 'zekrom' ? 0.62 : 0.85), () => put(c, wolke(i + 2), V.x - 50 + p * (V.w + 100), 121 - sin(p * Math.PI) * 6, 1.25, 0.8)); } // Wolkenband am hinteren Rand
    const P = d === 'zekrom' ? '#58b4ff' : '#ffb068'; glow(c, MX, MY, 48, P, 0.1 + 0.07 * sin(z * 1.4));
    for (const o of g.sim.rocks || []) if (o.hp > 0 && o.kind === 'pillar') { mist(c, o.x + 6, o.y + 1, 20, 8, '#0a0a18', 0.5); mist(c, o.x, o.y, 13, 6, '#0a0a18', 0.5); }
    if (d) drache(c, z, d, 1 - cl(u / 0.9)); }; // vor dem Kampf steht er hinten auf der Plattform
  K.OBER[ID] = (g, c, t, V) => { K.brkMalen(g, c, t); const z = up(t), d = wer(g), ze = d === 'zekrom';
    for (let i = 0; i < 3; i++) { const p = fr(z * 0.013 + i / 3); al(c, sin(p * Math.PI) * 0.5, () => put(c, wolke(i), V.x + V.w + 60 - p * (V.w + 120), 366 + (i % 2) * 8, 1.6, 1.1)); }
    for (let i = 0; i < (g.lite ? 5 : 14); i++) { const p = z * (ze ? 0.3 : 0.09) * (0.7 + h1(i, 2) * 0.6) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + h1(i, n) * V.w + sin(z + i) * 6, y = V.y + V.h * (0.25 + h1(i, n + 5) * 0.75) - q * (ze ? 6 : 64); glow(c, x, y, ze ? 2.6 : 2.2, ze ? '#8fdcff' : i % 3 ? '#ffb04a' : '#fff0c8', (ze ? 0.7 : 0.9) * sin(q * Math.PI)); } }; // Glut bei Reshiram, Funken bei Zekrom
})(typeof self !== 'undefined' ? self : this);
