// Versiegelte Kammern der drei Regis und die Platten mit Muster, die vorher auf den Maps liegen (Wunsch von Jan, ab Hoenn). Gemalt mit dem 3D-Maler aus arena-hoenn.js.
// Regeln in cardlocke.js (Versiegelte Kammer), Plätze in arenas.js (KAMMER_FELD, plattenPlatz). Punkte auf Platte und Feldern sehen gleich aus, damit man das Muster wiedererkennt.
(function (root) {
  const AR = root.Arenas, K = root.ArenaHD.kit, { h1, glow, put, cl } = K, { TG, arena } = root.ArenaHD2, { szene, ding, ST, glatt, weich, fest, schatten } = K.WELT;
  const { wulst, platten } = K.WELT.BAU, sin = Math.sin, abs = Math.abs, fl = Math.floor, L = [-0.6, 0.74, 0.2];
  const ART = {
    stein: { P: ['#3c2620', '#6e4c38', '#a87c58', '#d8b488', '#fbe8c4'], W: ['#1e1410', '#3c2a22', '#6a4c3a', '#987458', '#ccaa84'], G: ['#ff7a18', '#ff9a30', '#ffb850', '#ffdc88', '#fff6d0'], gl: '#ff8a20', glanz: 0.02 },
    eis: { P: ['#143c74', '#2f74b4', '#62aede', '#a4def6', '#f0fcff'], W: ['#0c2040', '#1c4470', '#3c7cac', '#78b8dc', '#c0ecfc'], G: ['#ffd020', '#ffdc48', '#ffe878', '#fff4b4', '#ffffff'], gl: '#ffe060', glanz: 0.3 },
    metall: { P: ['#22262e', '#4a525e', '#808a98', '#b8c2cc', '#f4f8fc'], W: ['#101216', '#242830', '#444c58', '#6c7684', '#a4b0bc'], G: ['#e01830', '#f03848', '#ff5c60', '#ff9890', '#ffe0d8'], gl: '#ff3040', glanz: 0.45 },
  };
  const maserung = a => a === 'metall' ? (x, y, z) => glatt(x / 9, z / 1.1) * 0.05 + (abs(glatt(x / 6 + 4, z / 6)) < 0.03 ? -0.1 : 0)
    : a === 'eis' ? (x, y, z) => { const r = abs(glatt(x / 7 + 2, z / 7 + y / 9)); return glatt(x / 4, z / 4) * 0.08 + (r < 0.035 ? 0.2 : 0); }
      : (x, y, z) => glatt(x / 3, z / 3 + y / 3) * 0.13 + glatt(x / 1.1, z / 1.1) * 0.06 + (abs(glatt(x / 8 + 7, z / 8)) < 0.03 ? -0.22 : 0);
  // Platte, wie sie auf einer Map im Boden liegt. muster = neun Zeichen, 1 = Punkt
  const platte = (a, muster, k, g = 14.5) => { const F = ART[a], q = ding(70, 60, 32, 32, k, [{ P: F.P, f: maserung(a), glanz: F.glanz, hart: 18 }, { P: F.G, glut: true }, { P: F.W }], b => {
    b.yaw(0.1); b.kiste(0, 0.6, 0, g + 1.6, 1, g + 1.6, 2, 0.05, 0, 0.8); b.kiste(0, 1.5, 0, g, 1.4, g, 0, 0.03, 0, 0.7);
    for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * g * 0.6, z = (fl(i / 3) - 1) * g * 0.6; if (muster[i] === '1') { b.kegel(x, 2.7, z, g * 0.26, g * 0.26, 0.36, 2, -0.3); b.ei(x, 3.1, z, g * 0.19, g * 0.1, g * 0.19, 1, -0.42); } else b.kegel(x, 2.7, z, g * 0.1, g * 0.1, 0.3, 2, 0.08); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.kugel(x * g * 0.87, 2.6, z * g * 0.87, 0.8, a === 'metall' ? 0 : 2, 0.05);
  }, { L }); return q; };
  // Platte auf einer Map: flach im Boden, unter Karten und Effekten. Kein Leuchten, keine Bewegung
  const skala = g => Math.max(2, Math.min(5, g.S || 3));
  K.PLATTE = (g, p) => {
    const o = g.platteOrt || (g.platteOrt = AR.plattenPlatz(g.sim.arenaId, parseInt(p.m, 2)) || [0, 0, 1]); if (o[2]) return;
    const q = fest('rgp' + p.art + p.m, skala(g), k => platte(p.art, p.m, k)), c = g.ctx, w = K.WANK?.[g.sim.arenaId], d = w ? w(g, o[0], g.sim.t) : 0; c.save(); c.imageSmoothingEnabled = true; if (g.sim.arenaId === 'quellen') c.globalAlpha = 0.8; /* liegt im flachen Wasser */ schatten(c, q, o[0], o[1] + d); put(c, q, o[0], o[1] + d); c.restore();
  };
  // Regi als Statue. Schläft es, hat es keine Punkte im Gesicht, damit niemand sie für das Muster hält (Jan, 31.12.2026)
  const AUGEN = { stein: [[-1, -1], [-1, 0], [-1, 1], [0, 0], [1, -1], [1, 0], [1, 1]], eis: [[0, -1], [0, 0], [0, 1], [-1, 0], [1, 0], [-2, 0], [2, 0]], metall: [[0, 0], [-0.6, -1], [0.6, -1], [-1.2, 0], [1.2, 0], [-0.6, 1], [0.6, 1]] };
  const regi = (w, a, wach) => { const m = 4;
    if (a === 'stein') { w.drehk(0, 4, 0, [[0, 8], [5, 14], [16, 18], [27, 14], [34, 5], [35, 0]], m, 0.03, { n: 30, wob: wulst(3) }); for (const s of [-1, 1]) { w.fels(s * 9, 4, 4, 7, 9, m, 0, 4 + s, 7); w.fels(s * 21, 25, 0, 7, 12, m, 0.02, 9 + s, 7); w.fels(s * 25, 14, 4, 8.4, 13, m, 0, 14 + s, 7); } }
    else if (a === 'eis') { w.klotz(0, 21, 0, [[1, 0.5, 0.2, 14], [-1, 0.5, 0.2, 14], [1, -0.6, 0.2, 14], [-1, -0.6, 0.2, 14], [0, 0.7, 0.8, 14], [0, -0.4, 1, 14], [0, 0.6, -1, 13], [0, -1, 0, 19], [0.4, 1, 0, 19], [-0.4, 1, 0.1, 18.6]], 34, m, 0.05); for (const s of [-1, 1]) { w.klotz(s * 20, 20, 2, [[1, 0.3, 0.3, 5], [-1, 0.3, 0.3, 5], [0.3, 0.2, 1, 5], [0, 0.3, -1, 5], [s * 0.5, 1, 0, 12], [-s * 0.2, -1, 0, 14]], 22, m, 0.08); w.klotz(s * 8, 4, 2, [[1, 0, 0, 5], [-1, 0, 0, 5], [0, 0, 1, 6], [0, 0, -1, 5], [0, 1, 0, 6], [0, -1, 0, 4]], 12, m, 0); } }
    else { w.drehk(0, 6, 0, [[0, 8], [5, 14], [14, 17.6], [24, 15], [31, 7], [33, 0]], m, 0.02, { n: 44 }); for (const s of [-1, 1]) { w.kegel(s * 8, 0, 4, 5.6, 4.6, 8, m); w.kugel(s * 20, 28, 0, 6.4, m, 0.03); w.kette([[s * 21, 25, 1, 4], [s * 25, 12, 6, 6.4]], m, 0, 0.3); } }
    if (wach) for (const [u, v] of AUGEN[a]) { const x = u * (a === 'eis' ? 4.4 : 5.4), y = 25 - v * 4.4, zz = a === 'eis' ? 13.2 - v * -2.4 : Math.sqrt(Math.max(20, 18.6 ** 2 - x * x - (y - 20) ** 2 * 1.15)) - (a === 'metall' ? 0.6 : 0); w.kugel(x, y, zz, 1.8, 5, -0.1); } };
  // Raum mit neun Feldern am Boden, dahinter die Statue
  const MX = 108, MY = 214, MZ = MY / ST, RX = 112, RZ = 118 / ST, q8 = (x, z) => ((abs(x - MX) / RX) ** 5 + (abs(z - MZ) / RZ) ** 5) ** 0.2, FELD = AR.KAMMER_FELD, SAEULE = [[8, 128], [208, 128], [4, 214], [212, 214], [10, 306], [206, 306]], SY = 112;
  const stoffe = a => { const F = ART[a], f = maserung(a); return [{ P: F.W }, { P: F.P, f, glanz: F.glanz, hart: 18 }, { P: F.G, glut: true }, { P: F.W }, { P: F.P, f, glanz: F.glanz * 1.1, hart: 14 }, { P: F.G, glut: true }]; };
  const feld = (w, x, z, an) => { const h = an ? 0.3 : 2.2; w.kiste(x, 0.2, z, 16.6, 0.7, 16.6, 3, -0.06, 0, 0.4); w.kiste(x, h, z, 14.6, 1.4, 14.6, 1, an ? 0.05 : 0.02, 0, 0.9); w.kegel(x, h + 1.4, z, 6.6, 6.6, 0.3, 3, -0.05); w.ei(x, h + 1.7, z, 5, 2.6, 5, an ? 2 : 1, an ? -0.3 : -0.06); };
  for (const a in ART) {
    const F = ART[a], mas = maserung(a), ID = 'kammer-' + a; TG[ID] = F.W;
    const hoehe = (x, z) => { const q = q8(x, z), vorn = cl((z - MZ) / RZ), wand = 52 * (1 - weich((vorn - 0.45) / 0.5)) + 3; return weich((q - 1.03) / 0.05) * wand + (q > 1.09 ? glatt(x / 14, z / 14) * 5 * weich((q - 1.09) / 0.1) : 0); };
    const boden = (x, y, z, na, nb) => {
      const q = q8(x, z); if (nb < 0.75 && y > 1) { const zl = fl(y / 9), s = abs(((x + z) / 21 + zl * 0.5) % 1); return [mas(x, y, z) * 0.8 + (y / 9 % 1 < 0.1 || s < 0.05 ? -0.16 : 0) - 0.05 + (h1(zl, fl((x + z) / 21 + zl * 0.5)) - 0.5) * 0.1, 0]; } // Wand aus Blöcken
      if (q > 1.05) return [-0.26 + glatt(x / 9, z / 9) * 0.1, 0]; const [d, id] = platten(x, z, 19); if (q > 0.93 && q < 0.95) return [-0.3, 0]; return [-0.12 + mas(x, y, z) * 0.6 + (d < 1 ? -0.16 : 0) + (h1(id, 3) - 0.5) * 0.09 + (q > 0.95 ? 0.05 : 0), 0];
    };
    arena(ID, (c, V, r, BS) => {
      const M = stoffe(a); M[0] = { P: F.W, f: boden, glanz: a === 'stein' ? 0 : 0.18, hart: 16 };
      const s = szene(V, BS, { L, hoch: [-4, 90], ks: 2.2, amb: 0.3, sonne: 0.5 }, w => {
        w.land(V.x - 20, V.y / ST - 70, V.x + V.w + 20, (V.y + V.h) / ST + 30, BS < 3 ? 3 : 1.1, hoehe, 0);
        w.ort(MX, 116 / ST); w.kegel(0, 0, 0, 42, 40, 3, 1, -0.06); w.kegel(0, 3, 0, 36, 35, 2.4, 1, -0.03); w.ort(MX, SY / ST, 5, 0, 1.35); regi(w, a, false); w.ort(0, 0);
        for (const [x, y] of SAEULE) { w.ort(x, y / ST); w.kiste(0, 2, 0, 8, 2, 8, 1, 0, 0, 0.8); w.kegel(0, 4, 0, 5.4, 4.6, 26, 1, 0); w.kiste(0, 31, 0, 7, 1.8, 7, 1, 0.03, 0, 0.6); w.klotz(0, 41, 0, [[1, 0.35, 0.3, 3.4], [-1, 0.35, 0.3, 3.4], [0.2, 0.35, 1, 3.4], [0, 0.35, -1, 3.4], [1, -0.7, 0, 4], [-1, -0.7, 0, 4], [0, -0.7, 1, 4]], 13, 2, -0.05); w.ort(0, 0); }
        for (let i = 0; i < 9; i++) { const [x, y] = FELD(i); feld(w, x, y / ST, false); }
      }, M);
      c.drawImage(s.cv, V.x, V.y, V.w, V.h); c.save(); c.globalCompositeOperation = 'screen'; for (const [x, y] of SAEULE) { glow(c, x, y - 21, 30, F.gl, 0.55); glow(c, x, y + 4, 40, F.gl, 0.2); } c.restore();
      const g = c.createRadialGradient(MX, MY - 10, 90, MX, MY - 10, 250); g.addColorStop(0, 'rgba(4,2,10,0)'); g.addColorStop(1, 'rgba(4,2,10,0.72)'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, V.h);
    });
  }
  const feldM = a => k => ding(46, 42, 23, 23, k, stoffe(a), w => feld(w, 0, 0, true), { L }), wachM = a => k => ding(110, 110, 55, 82, k, stoffe(a), w => { w.ort(0, 0, 5, 0, 1.35); regi(w, a, true); }, { L, hoch: [-1, 70], amb: 0.3, sonne: 0.5 });
  // Bewegtes: gedrückte Felder leuchten, im Kampf ist die Statue wach
  K.KAMMER = (g, t) => {
    const b = g.opts.beg && g.opts.beg(); if (!b || b.art !== 'kammer' || g.sim.arenaId !== 'kammer-' + b.regi) return; const c = g.ctx, S = skala(g), a = b.regi, F = ART[a]; c.save(); c.imageSmoothingEnabled = true;
    for (let i = 0; i < 9; i++) if (b.an[i] === '1') { const [x, y] = FELD(i); put(c, fest('rgf' + a, S, feldM(a)), x, y); }
    const wach = b.team ? cl(g.opts.idle ? 1 : t / 0.8) : 0; if (wach) { c.globalAlpha = wach; put(c, fest('rgw' + a, S, wachM(a)), MX, SY); c.globalAlpha = 1; }
    c.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) if (b.an[i] === '1') { const [x, y] = FELD(i); glow(c, x, y - 1, 24, F.gl, 0.5); } if (wach) glow(c, MX, SY - 24, 66, F.gl, wach * (0.4 + 0.06 * sin(t * 2.4))); c.restore();
  };
  for (const a in ART) K.WARM['kammer-' + a] = S => [() => fest('rgf' + a, S, feldM(a)), () => fest('rgw' + a, S, wachM(a))];
})(typeof self !== 'undefined' ? self : this);
