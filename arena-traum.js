// Neumondinsel im Traum (Wunsch von Jan, 31.12.2026): eine schwebende Insel unter schwarzem Mond, dahinter wacht Darkrai. Nur für Darkrais Albtraum.
// Gleicher Stil wie Trickhaus und Zugewachsener Weg: gerechnete, glatte Flächen mit Licht und Schatten, Bäume und Steine als kleine 3D-Modelle. Regeln in cardlocke.js (traumStart …), Ablauf in app.js (clTraumPop).
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, cl, lin, rad, oval, glow, mist, spr, put, al } = K;
  const { arena, vignette, poly } = root.ArenaHD2, { line } = K.DORF, { Bau, neu } = K.BAU, { karte, rausch, fest, ersetze, stufe, sk, riss } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, hyp = Math.hypot, fr = v => v - Math.floor(v), ID = 'albtraum', C = ARENAS[ID], MX = 108, MY = 234, RX = 136, RY = 122, KY = 0.8, MOND = [108, 66, 38];
  // ======== Farben: Nachtblau, Violett, kaltes Mondlicht ========
  const GRAS = ['#0e0c2a', '#201f55', '#3a3a88', '#6660b8', '#b4a8ee'], ERDE = ['#140a24', '#2e1c48', '#54386e', '#80589a', '#bc94cc'], STEIN = ['#15152c', '#343456', '#5e5e86', '#9494ba', '#d4d2f0'], LEER = ['#04020c', '#0b0622', '#1a0f40', '#322066', '#6a48b0'], FELS = ['#0c0818', '#221636', '#40305c', '#665084', '#a48cc0'];
  const RINDE = [{ P: ['#100a1c', '#2a2040', '#4a3e68', '#786a9a', '#bcb0dc'], rau: 0.34 }, { P: ['#2c1460', '#5a2cb4', '#8a5af0', '#bc98ff', '#f0e4ff'], glut: true }];
  // ======== Modelle ========
  const baum = (k, st) => { const b = new Bau(64, 66, 32, 56, k, 0.14), ast = (L, m = 0) => b.kette(L, m, 0, 0.34);
    ast([[0, -1, 0, 4.4], [-0.8, 8, 0, 3.2], [1.2, 17, 0, 2.7]]); for (const [x, z] of [[-7, 2], [6.500, 3], [2, -5], [-3, 6]]) ast([[0, 3, 0, 2.2], [x * 0.6, 1, z * 0.6, 1.5], [x, -0.6, z, 0.7]]);
    if (st) { ast([[1.2, 17, 0, 2.6], [2.6, 21, 0, 1.2]]); ast([[0.4, 13, 0, 1.6], [-6, 17, 1, 0.9]]); return b.bild(RINDE, 3); }
    ast([[1.2, 17, 0, 2.6], [-2, 26, 0, 1.9], [2, 34, -1, 1.2], [-1, 41, 0, 0.5]]); ast([[0.6, 14, 0, 1.9], [9, 20, 2, 1.4], [14, 28, 1, 0.9], [20, 31, 2, 0.4]]); ast([[9, 20, 2, 1.1], [17, 19, 3, 0.4]]); ast([[-1.4, 23, 0, 1.6], [-10, 28, 1, 1.1], [-13, 36, 0, 0.7], [-20, 38, 1, 0.3]]); ast([[-10, 28, 1, 0.9], [-18, 26, 2, 0.35]]); ast([[1, 32, 0, 1], [8, 38, 0, 0.4]]);
    for (const [x, y, z] of [[20, 29, 2], [-18, 24, 2], [-20, 36, 1]]) b.kugel(x, y, z, 1.1, 1, 0); return b.bild(RINDE, 3); };
  const kristall = (k, i) => { const b = new Bau(30, 32, 15, 25, k, 0.1); for (let j = 0; j < 4; j++) { const a = h1(j, i) * TAU, l = 9 + h1(j, i + 3) * 9, u = cos(a) * 6, w = sin(a) * 3.4; b.kette([[u * 0.4, 0, w * 0.4, 2.6], [u * 0.8, l * 0.6, w * 0.8, 1.9], [u, l, w, 0.4]], j % 2, 0, 0.3); } return b.bild(RINDE, 8); };
  // ======== Insel ========
  const rand = (x, y) => { const u = x - MX, v = y - MY, a = Math.atan2(v / RY, u / RX); return (1 - hyp(u / RX, v / RY)) * 110 + sin(a * 5 + 1) * 2.6 + sin(a * 11) * 1.8 + (rausch(x / 8, y / 7) - 0.5) * 9; }; // > 0: auf der Insel
  const sichel = (x, y) => { const u = x - MX, v = (y - MY) / KY; return Math.max(hyp(u, v) - 26, 23 - hyp(u - 11, v + 5)); }; // < 0: in der Mondsichel
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, res = klein ? 1.6 : 0.5;
    karte(c, V, res, (x, y, o) => {
      const d = rand(x, y), k = rausch(x / 7, y / 5.6), f = rausch(x / 1.6, y / 1.4), g = rausch(x / 26, y / 21);
      if (d < 0) { // unter der Kante hängt Fels, dahinter ist nichts als Nebel
        let t = 99; if (y > MY) for (let s = 2; s < 34; s += 2) if (rand(x, y - s) > 0) { t = s; break; }
        const tief = 13 + rausch(x / 6, 3) * 17; if (t < tief) { o.m = 4; o.w = 1; o.h = (rausch(x / 3.4, y / 9) - 0.5) * 7; o.v = -0.05 - t / tief * 0.34 + (k - 0.5) * 0.12; return; }
        const n = rausch(x / 34 + 3, y / 17 + 5) * 0.6 + rausch(x / 13, y / 8) * 0.3; o.m = 3; o.z = 0; o.v = -0.62 + n * 0.62 + cl(1 - hyp(x - MOND[0], (y - MOND[1]) * 1.1) / 130) * 0.34; return; }
      o.m = 0; o.h = (g - 0.5) * 7 + (k - 0.5) * 1.4 + (f - 0.5) * 0.7 + cl(d / 6) * 2; o.z = 0; o.v = (g - 0.5) * 0.28 + (k - 0.5) * 0.14 + (f - 0.5) * 0.08; o.m2 = 1; o.f = cl((rausch(x / 17 + 60, y / 13) - 0.56) * 6) * 0.9; if (d < 7) { o.f = Math.max(o.f, cl((7 - d) / 5)); o.v += d < 2 ? 0.16 : 0; }
      // alter Steinkreis, in der Mitte eine Mondsichel, die leuchtet
      const u = x - MX, v = (y - MY) / KY, R = hyp(u, v), a = Math.atan2(v, u) / TAU + 0.5, verw = (rausch(x / 9 + 30, y / 8) - 0.5) * 9; for (const [r0, r1, n] of [[0, 32, 0], [36, 49, 12], [62, 70, 22]]) if (R > r0 && R < r1 && (n === 0 || verw > (n === 22 ? -0.6 : -2.6))) {
        const i = n ? fl(a * n) : 0, fu = Math.min(R - r0 || 9, r1 - R, n ? Math.min(fr(a * n), 1 - fr(a * n)) * TAU * R / n : 9); if (n === 22 && h1(i, 5) < 0.35) continue; o.m = 2; o.f = 0; o.h = 1.8 * cl(fu / 1.3) + (f - 0.5) * 0.9 + (k - 0.5) * 0.8; o.v = (h1(i, n) - 0.5) * 0.14 + (k - 0.5) * 0.14 - (fu < 0.5 ? 0.2 : 0.02); o.m2 = 0; o.f = cl((rausch(x / 6 + 11, y / 5) - 0.66) * 7) * 0.8; }
      const s = sichel(x, y); if (s < 0.6) { o.h -= cl(0.6 - s) * 1.5; o.g = cl(0.6 - s) * 0.85; o.v += 0.1; } else if (s < 7) o.g = (1 - s / 7) ** 2 * 0.3;
      if (R > 40.6 && R < 44.4 && fr(a * 12) > 0.34 && fr(a * 12) < 0.66 && h1(fl(a * 12), 9) > 0.3) o.g = Math.max(o.g, 0.55); // Zeichen im Ring
    }, [GRAS, ERDE, STEIN, LEER, FELS], { amb: [0.98, 0.95, 1.1], key: 0.94, lang: 16, sch: 0.42, L: [[MX, 132, 26, 120, [0.62, 0.42, 1], 0.85], [MX, MY, 12, 60, [0.4, 0.5, 1], 0.55]] });
    // Sterne im Nebel
    for (let i = 0; i < (klein ? 30 : 110); i++) { const x = V.x + r() * V.w, y = V.y + r() * V.h, s = 0.3 + r() * r() * 0.8; if (rand(x, y) > -5 || y > MY && rand(x, y - 34) > 0) continue; oval(c, x, y, s, s, r() < 0.3 ? 'rgba(200,160,255,0.8)' : 'rgba(225,230,255,0.7)'); }
    const Z = [], stell = (x, y, s, w, h, bf) => { mist(c, x + 6 * s, y + 2, w * 1.5, h * 1.3, '#05020e', 0.5); mist(c, x, y, w, h, '#05020e', 0.55); Z.push([y, () => put(c, bf(), x, y, s, s)]); };
    for (const [x, y, s] of [[-4, 168, 0.86], [222, 172, 0.9], [16, 340, 0.8], [204, 336, 0.84], [56, 134, 0.62], [164, 133, 0.64]]) stell(x, y, s, 11, 5, () => fest('tt0', BS, k => baum(k, 0)));
    for (const [x, y, s, i] of [[-14, 232, 0.8, 1], [230, 246, 0.86, 2], [78, 340, 0.6, 3], [148, 344, 0.7, 1], [84, 126, 0.5, 2], [206, 150, 0.6, 3], [4, 296, 0.6, 2]]) stell(x, y, s, 9, 4, () => fest('tk' + i, BS, k => kristall(k, i)));
    if (klein) { for (const o of C.obst) stell(o.x, o.y, 1, 11, 5, () => baum(BS, 0)); neu(); mond(c, 0); darkrai(c, MOND[0], 122, 0, 1); }
    for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f(); vignette(c, V, '#04020e', 0.4);
  });
  // ======== Mond und Darkrai ========
  function mond(c, t) { const [x, y, R] = MOND, p = 0.5 + 0.5 * sin(t * 0.7); glow(c, x, y, R * 3.1, '#6a34d8', 0.4 + 0.08 * p); glow(c, x, y, R * 1.75, '#b48aff', 0.6 + 0.12 * p);
    put(c, spr('tmo', 96, 96, 48, 48, c => { c.fillStyle = rad(c, 7, 8, 4, 0, 0, R, [0, '#7a5cc8'], [0.6, '#4a2f92'], [1, '#1c0f48']); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); for (const [a, b, s] of [[-12, -9, 7], [9, -15, 4], [13, 7, 6], [-8, 13, 5], [-21, 6, 3]]) { oval(c, a, b, s, s * 0.86, 'rgba(160,130,230,0.35)'); oval(c, a + 0.8, b + 0.9, s * 0.84, s * 0.7, 'rgba(40,22,90,0.55)'); } c.strokeStyle = '#d8c0ff'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R, 3.5, 5.3); c.stroke(); }), x, y); }
  // Darkrai, Ursprung unten in der Mitte: rauchiger Leib, roter Zackenkragen, weißes Haar, ein leuchtendes Auge
  function darkrai(c, x, y, t, wach) {
    const w = sin(t * 1.1) * 1.8, h = (i, a = 1) => sin(t * 1.5 + i * 1.7) * a, form = (k, L) => { c.fillStyle = k; c.beginPath(); c.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 4) c.quadraticCurveTo(L[i], L[i + 1], L[i + 2], L[i + 3]); c.closePath(); c.fill(); };
    c.save(); c.translate(x, y + w); c.scale(1.35, 1.35); glow(c, 0, -34, 40, '#7a3cf0', 0.25);
    const DU = lin(c, 0, -60, 0, 0, [0, '#1a1132'], [0.55, '#0c0620'], [1, 'rgba(8,3,22,0.35)']);
    for (const s of [-1, 1]) { form('#0c0620', [s * 5, -43, s * 15, -52, s * 25, -47 + h(s), s * 20, -43, s * 25, -36 + h(s + 2), s * 18, -38, s * 19, -29 + h(s + 4), s * 12, -34, s * 5, -36]); // Umhang an den Schultern
      c.strokeStyle = '#191030'; c.lineCap = 'round'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(s * 9, -39); c.quadraticCurveTo(s * 18, -30, s * 15, -20 + h(s, 0.8)); c.stroke(); for (let j = -1; j < 2; j++) line(c, '#2a1c4c', 1.2, s * 15, -20 + h(s, 0.8), s * (15 + j * 2.6), -14.5 + h(s, 0.8) + abs(j) * 0.8); }
    form(DU, [-9, -43, -8, -31, -4.5, -26, -13, -15, -15 + h(1, 2), -2, -9, -9, -7 + h(2, 2), 4, -3, -6, 0 + h(3, 2), 6, 3, -6, 7 + h(4, 2), 3, 9, -9, 15 + h(5, 2), -3, 13, -15, 4.5, -26, 8, -31, 9, -43, 0, -46, -9, -43]);
    c.strokeStyle = 'rgba(150,110,240,0.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-9, -42); c.quadraticCurveTo(-8, -31, -4.5, -26); c.quadraticCurveTo(-12, -16, -14, -6); c.stroke();
    oval(c, 0, -51, 6.6, 7.2, '#140c2a');
    form(lin(c, -8, -50, 20, -74, [0, '#cfc6ee'], [0.5, '#ffffff'], [1, '#a898d8']), [-6.6, -50, -11, -62, -1, -68 + h(6), 9, -76, 20 + h(7, 1.6), -76, 13, -71, 15, -68, 21, -70, 26 + h(8, 1.8), -66, 15, -64, 10, -57, 6, -55, 1, -56, -2, -55, -1, -48, -4, -52, -6.6, -50]);
    poly(c, [-11, -42, -13.5, -50, -8, -46.6, -6.4, -51, -3, -45.6, 0, -48.6, 3, -45.6, 6.4, -51, 8, -46.6, 13.5, -50, 11, -42, 5, -38.6, 0, -37.4, -5, -38.6], '#5a0c18'); poly(c, [-10, -42.6, -12, -48, -7.6, -45, -5.8, -49, -2.8, -44.4, 0, -47, 2.8, -44.4, 5.8, -49, 7.6, -45, 12, -48, 10, -42.6, 4.6, -39.6, 0, -38.6, -4.600, -39.6], '#d8283c');
    const auf = fr(t / 5.3) > 0.965 ? 0.15 : 1; glow(c, 3, -52, 9, '#4ad8ff', 0.8 * wach); oval(c, 3, -52, 2.5, 1.7 * auf, '#58e4ff', -0.25); oval(c, 3.2, -52, 0.9, 1.2 * auf, '#06263c'); c.restore();
  }
  const nebel = () => spr('tne', 120, 44, 60, 22, c => { for (let i = 0; i < 9; i++) mist(c, (h1(i, 1) - 0.5) * 66, (h1(i, 2) - 0.5) * 14, 26, 10, i % 2 ? '#5a34b0' : '#2a1a66', 0.34); });
  ersetze(ID, { deadtree(g, c, o, x, y) { const st = stufe(o); put(c, fest('tt' + st, sk(g), k => baum(k, st)), x, y); if (st) riss(c, x, y - 3, 14, 0.9); return 38; } });
  K.WARM[ID] = z => [0, 1].map(st => () => fest('tt' + st, z, k => baum(k, st)));
  K.LI[ID] = [[MX, MY, 60, '#8a7cff', 0.12], [MX, 128, 80, '#a070ff', 0.1]];
  K.AMB[ID] = (g, c, t) => { neu(); const z = up(t), V = C.view;
    mond(c, z); for (let i = 0; i < 3; i++) { const p = fr(z * 0.014 + i / 3); al(c, sin(p * Math.PI) * 0.8, () => put(c, nebel(), V.x - 40 + p * (V.w + 80), 92 + i * 9, 1.2, 1)); }
    darkrai(c, MOND[0], 122, z, 1);
    glow(c, MX, MY, 46, '#7c8cff', 0.16 + 0.1 * sin(z * 1.3)); // die Sichel atmet
    for (const o of g.sim.rocks || []) if (o.hp > 0 && o.kind === 'deadtree') { mist(c, o.x + 6, o.y + 2, 17, 7, '#05020e', 0.5); mist(c, o.x, o.y, 11, 5, '#05020e', 0.55); } };
  K.OBER[ID] = (g, c, t, V) => { K.brkMalen(g, c, t); const z = up(t);
    for (let i = 0; i < 4; i++) { const p = fr(z * 0.018 + i / 4); al(c, sin(p * Math.PI) * 0.42, () => put(c, nebel(), V.x + V.w + 50 - p * (V.w + 100), 336 + (i % 2) * 22, 1.5, 1.2)); }
    for (let i = 0; i < (g.lite ? 5 : 14); i++) { const p = z * (0.05 + h1(i, 2) * 0.04) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + h1(i, n) * V.w + sin(z * 0.8 + i) * 7, y = V.y + 130 + h1(i, n + 5) * (V.h - 150) - q * 46; glow(c, x, y, 2.4, i % 3 ? '#a87cff' : '#7ce0ff', 0.8 * sin(q * Math.PI)); } }; // Traumfunken
})(typeof self !== 'undefined' ? self : this);
