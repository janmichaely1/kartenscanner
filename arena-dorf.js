// Ruinendorf (ab v444): gemalte Herbst-Ruine im Abendlicht. Hintergrund, Mauern in zwei Zuständen, Schutt, Glockenturm, Brunnen, Karren, Laub und Lichtbahnen.
// Neu gegenüber den anderen Arenen: gemeinsamer Schlagschatten aller Mauern in Lichtrichtung, Mauern aus einzeln gemalten Steinen mit Oberseite, Trümmer, die fallen und aufprallen.
// Ideen (nichts kopiert, alles selbst gemalt): herbstrote Bäume um helle Steinruinen wie im „Epic RPG World – Ancient Ruins“ von RafaelMatos (itch.io), Turm mit Glocke
// und Steinbrunnen wie im „Rustic Forest Village“ von Kora Pixel (itch.io). Die Regeln stehen in arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, rad, oval, glow, mist, spr, put, al, bolt, flame, OBJ2 } = K;
  const D = root.ArenaHD2, { ROCK, LEAF, TG, stoneArt, box, poly, lf, trace, wob, ell, dens, fringe, field, ramp, hexes, fbm, sprig, cloud, turf, patch, tiles, tree, shrub, flower, rays, vignette, hills, skyTo, road, inP, arena, SPRIG, steps } = D;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, fr = v => v - Math.floor(v), ID = 'ruins';
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const ring = (c, x, y, rx, ry, col, w = 0.6) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.stroke(); };

  // ======== Farben ========
  LEAF.gold = ['#5c3410', '#8c5a18', '#c8901f', '#ecba3c', '#ffde70', '#fff6bc']; LEAF.rot = ['#4a1420', '#7e2226', '#bc3c28', '#e6643c', '#ff9c5c', '#ffd8a0']; LEAF.kupfer = ['#522010', '#8c3c16', '#cc681e', '#f2942e', '#ffc05c', '#ffeaa8'];
  TG[ID] = ['#6c4618', '#966820', '#c89a30', '#eeca56', '#fff2aa'];
  const STEIN = ['#7a5a4a', '#a07c5e', '#c4a078', '#dfc194', '#f6e0b4'], OBEN = ['#c8a87e', '#e2c698', '#f4dfb2', '#fff2cc', '#fffadf'], KALT = ['#6a6276', '#8e869a', '#b4acb8', '#d2ccd0', '#ece8e4'], FUGE = '#4a322e', HOLZ = ['#d8a470', '#a06c44', '#553430'], ALTHOLZ = ['#c0a084', '#8a6a54', '#4a3430'];
  const LAUB = ['#c83a28', '#e8683a', '#f2a03a', '#ffd05a', '#a82c30'], EFEU = ['#8a2430', '#c83c2c', '#ea7038', '#5c7a34', '#8ea844'];
  const MS = [0.28, 0.5], LX = 0.74, LY = 0.36; // Schlagschatten je Höhenpixel nach rechts unten

  // ======== Mauerwerk ========
  // ein Stein: weich gerundet, oben links hell, unten rechts dunkel
  function stein(c, x, y, w, h, r, R) {
    const k = cl(0.5 + (r() - 0.5) * 0.9), col = ramp(R, k), b = 'rgb(' + col.map(Math.round) + ')', q = () => 0.7 + r() * 1.1, g = 0.28;
    c.fillStyle = b; c.beginPath(); c.roundRect(x + g, y + g, w - g * 2, h - g * 2, [q(), q(), q(), q()]); c.fill();
    c.strokeStyle = 'rgba(255,246,214,0.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x + g + 0.4, y + h - 1.2); c.lineTo(x + g + 0.4, y + 0.9); c.lineTo(x + w - 1.3, y + g + 0.35); c.stroke();
    c.strokeStyle = 'rgba(70,36,44,0.42)'; c.beginPath(); c.moveTo(x + 1.2, y + h - g - 0.3); c.lineTo(x + w - g - 0.4, y + h - g - 0.3); c.lineTo(x + w - g - 0.4, y + 1.2); c.stroke();
    if (r() < 0.3) oval(c, x + w * (0.3 + r() * 0.4), y + h * (0.35 + r() * 0.3), w * 0.16, h * 0.12, 'rgba(90,56,48,0.3)');
  }
  function werk(c, x, y, w, h, seed, P = STEIN, rh = 4.4) { const r = rng(seed), R = hexes(P), Q = hexes(KALT); c.fillStyle = FUGE; c.fillRect(x, y, w, h); for (let v = y + h; v > y;) { const z = rh * (0.86 + r() * 0.32); v -= z; for (let u = x - r() * 4; u < x + w;) { const b = z * (1.05 + r() * 1.05); stein(c, u, v, b, z, r, r() < 0.13 && P === STEIN ? Q : R); u += b; } } }
  const laub = (c, x, y, w, h, n, seed, cols = EFEU, L = 3) => { const r = rng(seed); for (let i = 0; i < n; i++) { const u = x + r() * w, v = y + r() * h, a = Math.PI / 2 + (r() - 0.5) * 2.4, l = L * (0.7 + r() * 0.6); lf(c, u + 0.4, v + 0.6, l, a, l * 0.36, 'rgba(60,20,30,0.35)'); lf(c, u, v, l, a, l * 0.36, cols[fl(r() * cols.length)]); } };
  const riss = (c, ...p) => { line(c, 'rgba(255,236,200,0.5)', 0.4, ...p.map((v, i) => v + (i % 2 ? 0.3 : 0.5))); line(c, 'rgba(58,28,34,0.85)', 0.55, ...p); };
  // Mauerstück: Treppenprofil T (Höhe je Spalte), Spaltenbreite s, vorn bei y = b, Oberseite t Pixel tief
  function klotz(c, x0, s, T, b, t, seed, o = {}) {
    const n = T.length, w = n * s, mx = Math.max(...T);
    c.save(); c.beginPath(); T.forEach((h, i) => c.rect(x0 + i * s - 0.05, b - h - t, s + 0.1, t + 0.4)); c.clip(); werk(c, x0 - 1, b - mx - t, w + 2, mx + t, seed + 3, OBEN, t > 10 ? 5.2 : 3.7); c.fillStyle = lin(c, x0, b - mx - t, x0 + w, b - mx + 6, [0, 'rgba(255,240,180,0.3)'], [1, 'rgba(120,60,60,0.2)']); c.fillRect(x0 - 1, b - mx - t, w + 2, mx + t); c.restore();
    c.save(); c.beginPath(); T.forEach((h, i) => c.rect(x0 + i * s - 0.05, b - h, s + 0.1, h)); c.clip(); werk(c, x0 - 1, b - mx, w + 2, mx, seed); c.fillStyle = lin(c, 0, b - mx, 0, b, [0, 'rgba(255,226,150,0.26)'], [0.45, 'rgba(160,80,70,0.05)'], [1, 'rgba(58,22,52,0.62)']); c.fillRect(x0 - 1, b - mx, w + 2, mx); c.fillStyle = lin(c, x0, 0, x0 + w, 0, [0, 'rgba(255,220,140,0.18)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(70,30,60,0.24)']); c.fillRect(x0 - 1, b - mx, w + 2, mx); if (o.face) o.face(c); c.restore();
    // Lichtkante vorn oben, dunkle Stufenkanten
    T.forEach((h, i) => { line(c, 'rgba(255,250,222,0.9)', 0.65, x0 + i * s + 0.2, b - h, x0 + (i + 1) * s - 0.2, b - h); const g = T[i + 1]; if (g != null && g !== h) { const u = x0 + (i + 1) * s; line(c, g > h ? 'rgba(255,240,200,0.6)' : 'rgba(70,34,44,0.6)', 0.6, u, b - Math.max(g, h), u, b - Math.min(g, h)); if (g < h) { c.fillStyle = 'rgba(70,34,50,0.3)'; c.fillRect(u, b - g - t, 1.6, t); } } });
  }
  const fuss = (c, x, y, w, seed) => { const r = rng(seed); for (let i = 0; i < w / 2; i++) { const u = x + r() * w; lf(c, u, y + 0.8 + r() * 0.8, 2.4 + r() * 2.8, -Math.PI / 2 + (r() - 0.5) * 1.1, 0.6, ['#8a7a2c', '#b8a03c', '#dcc65c', '#6c6a2c'][fl(r() * 4)]); } }; // Halme am Mauerfuß
  // Profile: [ganz, rissig] je Art. h quer: 0 schlicht, 1 Fenster, 2 Kamin, 3 niedrig abgebrochen · v längs
  const PH = { 0: [[19, 19, 23, 23, 19, 19, 23, 19], [19, 15, 15, 10, 7, 11, 15, 15]], 1: [[27, 27, 31, 31, 31, 27, 27, 23], [27, 23, 19, 11, 11, 15, 19, 19]], 2: [[19, 23, 40, 40, 40, 40, 19, 19], [19, 19, 27, 31, 23, 19, 11, 15]], 3: [[15, 19, 19, 23, 19, 15, 15, 11], [11, 15, 11, 7, 7, 11, 8, 6]] }, PV = { 0: [[19, 19, 19, 19], [15, 11, 11, 15]], 1: [[23, 23, 19, 19], [11, 15, 11, 7]] };
  const HOCH = (d, v) => d === 'v' ? 19 : [20, 28, 24, 17][v];
  function mauer(c, d, v, st) {
    const q = d === 'h', T = (q ? PH : PV)[v][st], sd = (q ? 40 : 90) + v * 7, b = q ? 5 : 9;
    if (q) {
      klotz(c, -12, 3, T, b, 7.4, sd, { face: c => {
        if (v === 2) { c.fillStyle = '#24141c'; c.beginPath(); c.moveTo(-6, b); c.lineTo(-6, b - 7); c.quadraticCurveTo(0, b - 13, 6, b - 7); c.lineTo(6, b); c.fill(); oval(c, 0, b - 0.6, 5, 2, '#5a2018'); for (const u of [-2.6, 0.4, 2.8]) oval(c, u, b - 1.4, 1.2, 0.8, '#ff8a3a'); mist(c, 0, b - 14, 8, 8, '#1c1018', 0.6); if (!st) { box(c, -7.6, b - 14.6, 15.2, 2.2, HOLZ, 0.6); } }
        if (v === 0 && !st) for (const [x, y] of [[-7, -7], [4, -11]]) { c.fillStyle = 'rgba(50,24,34,0.6)'; c.beginPath(); c.roundRect(x, y, 4.4, 3.4, 0.8); c.fill(); }
        if (st) for (const [x, y, w] of [[-9, -4, 5], [3, 0, 4], [-3, -1, 4]]) { c.fillStyle = 'rgba(44,20,32,0.7)'; c.beginPath(); c.roundRect(x, y, w, 3.6, 0.9); c.fill(); }
      } });
      if (v === 1 && !st) { // Fensterbogen: echtes Loch, dahinter sieht man das Dorf
        const w = 4.6, y0 = b - 8, y1 = b - 19, bogen = k => { c.beginPath(); c.moveTo(-w - k, y0 + k * 0.4); c.lineTo(-w - k, y1); c.quadraticCurveTo(-w - k, y1 - 5.6 - k, 0, y1 - 5.8 - k); c.quadraticCurveTo(w + k, y1 - 5.6 - k, w + k, y1); c.lineTo(w + k, y0 + k * 0.4); c.closePath(); };
        bogen(1.9); c.fillStyle = '#f6e2ba'; c.fill(); bogen(1.9); c.strokeStyle = 'rgba(80,44,44,0.7)'; c.lineWidth = 0.5; c.stroke(); for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; line(c, 'rgba(90,54,48,0.6)', 0.5, cos(a) * w, y1 + sin(a) * 5.4, cos(a) * (w + 1.9), y1 + sin(a) * 7.4); }
        c.save(); c.globalCompositeOperation = 'destination-out'; bogen(0); c.fillStyle = '#000'; c.fill(); c.restore(); bogen(0); c.save(); c.clip(); c.fillStyle = lin(c, 0, y1 - 6, 0, y0, [0, 'rgba(60,26,48,0.62)'], [1, 'rgba(255,196,110,0.3)']); c.fillRect(-8, -30, 16, 40); c.fillStyle = '#8a6450'; c.fillRect(-w, y1 - 7, 1.7, 22); c.restore(); box(c, -w - 2.4, y0 - 0.4, w * 2 + 4.8, 2, ['#fff4d0', '#e2c698', '#8a6450'], 0.5); line(c, '#5a3a34', 0.8, 0.4, y1 - 5, -0.6, y0 - 0.6);
      }
      if (v === 2 && !st) { box(c, -7.6, b - 42.4, 15.2, 3, ['#f6e0b4', '#c4a078', '#6c4e42'], 0.7); oval(c, 0, b - 45.6, 5, 1.8, '#2a181e'); }
      if (v === 3) laub(c, -12, b - 24 + st * 10, 9, 15 - st * 5, st ? 9 : 22, sd + 5); else if (v === 0) laub(c, 3, b - 28 + st * 14, 9, 17 - st * 6, st ? 7 : 24, sd + 5); else if (v === 1) laub(c, -12, b - 34 + st * 14, 6, 16, st ? 8 : 16, sd + 5);
      if (st) { riss(c, -6, b - 19, -4.6, b - 13, -7.4, b - 8, -5.6, b - 1); riss(c, 7, b - 14, 5.4, b - 9, 8, b - 4); riss(c, -5.4, b - 11, -1, b - 8.6, 1.6, b - 4); }
      fuss(c, -12, b, 24, sd);
    } else {
      klotz(c, -7, 3.5, T, b, 18, sd, { face: c => { if (st) for (const [x, y, w] of [[-4, 0, 4.4], [1.4, 4, 3.6]]) { c.fillStyle = 'rgba(44,20,32,0.7)'; c.beginPath(); c.roundRect(x, y, w, 3.4, 0.9); c.fill(); } } });
      laub(c, -8, b - 34 + st * 8, 6, 22 - st * 6, st ? 9 : v ? 24 : 12, sd + 5); if (st) { riss(c, -1, b - 26, 1.6, b - 20, -1.2, b - 14, 1, b - 8, -0.4, b - 1); riss(c, 1.6, b - 20, 4.6, b - 17); }
      fuss(c, -7, b, 14, sd);
    }
    if (st) for (const [x, s, k] of [[-9, 2.3, 1], [8, 2, 2], [3, 1.6, 3]]) stoneArt(c, q ? x : x * 0.7, b + 1.6 + k * 0.4, s, k + v * 3, WARM, { sh: false });
  }
  const GRAU = ['#f0e8dc', '#c4b8b0', '#988a88', '#6a5c60', '#423640'], WARM = ['#fff0c8', '#dcbc90', '#ac8662', '#745248', '#462e34'];

  // ======== Schutthaufen ========
  const schutt = i => spr('rs' + i, 44, 30, 22, 17, c => { const r = rng(i * 31 + 5); mist(c, 1, 1, 20, 11, '#5a3a34', 0.6); mist(c, 0, 0, 15, 8, '#c8a880', 0.55); const S = []; for (let k = 0; k < 24; k++) { const a = r() * TAU, d = Math.sqrt(r()), s = (1 - d * 0.45) * (1.2 + r() * 2.5); S.push([cos(a) * d * 15.5, sin(a) * d * 8, s, k]); } S.sort((a, b) => a[1] - b[1]).forEach(([x, y, s, k]) => stoneArt(c, x, y + 1.6, s, k + i * 40, k % 6 ? WARM : GRAU, { shc: 'rgba(50,20,40,0.4)' })); line(c, '#6a4438', 1.7, -10, 3, 3, -2.4); line(c, '#c8986a', 0.8, -10, 2.5, 3, -2.9); laub(c, -13, -4, 26, 9, 9, i + 7, LAUB, 2.4); });

  // ======== Glockenturm ========
  const TH = 46; // Höhe des Schafts
  function turm(c, st) {
    const b = 7, w = 13; oval(c, 1, b - 1, 17, 6, 'rgba(50,20,44,0.45)');
    klotz(c, -w - 2, (w * 2 + 4) / 8, [9, 9, 9, 9, 9, 9, 9, 9], b, 3, 301);
    c.save(); c.beginPath(); c.moveTo(-w, b - 9); c.lineTo(-w + 1.4, b - TH); c.lineTo(w - 1.4, b - TH); c.lineTo(w, b - 9); c.closePath(); c.clip(); werk(c, -w - 1, b - TH, w * 2 + 2, TH - 8, 307); c.fillStyle = lin(c, -w, 0, w, 0, [0, 'rgba(255,232,160,0.4)'], [0.4, 'rgba(255,220,160,0)'], [1, 'rgba(60,20,56,0.55)']); c.fillRect(-w - 1, b - TH, w * 2 + 2, TH); c.fillStyle = lin(c, 0, b - TH, 0, b - 9, [0, 'rgba(60,20,50,0.4)'], [0.16, 'rgba(60,20,50,0)'], [0.7, 'rgba(60,20,50,0)'], [1, 'rgba(60,20,50,0.45)']); c.fillRect(-w - 1, b - TH, w * 2 + 2, TH); c.restore();
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(c, s < 0 ? -w - 0.2 + i * 0.2 : w - (i % 2 ? 4.4 : 3) - i * 0.2 + 0.4, b - 15 - i * 6, i % 2 ? 4.4 : 3, 4.6, s < 0 ? ['#fff4d4', '#ecd2a2', '#b08c68'] : ['#d2b088', '#a88464', '#6c4a48'], 0.6); // Eckquader
    c.fillStyle = '#2c1822'; c.beginPath(); c.moveTo(-3.6, b - 8.6); c.lineTo(-3.6, b - 17); c.quadraticCurveTo(0, b - 23, 3.6, b - 17); c.lineTo(3.6, b - 8.6); c.fill(); c.strokeStyle = '#f0d8aa'; c.lineWidth = 1.3; c.stroke(); for (const u of [-2.2, 0, 2.2]) line(c, '#7a4e38', 1.7, u, b - 9.4, u, b - 18); line(c, '#3a2630', 0.8, -3, b - 13, 3, b - 13); // Tür
    c.fillStyle = '#2c1822'; c.beginPath(); c.roundRect(-1.4, b - 33, 2.8, 7, 1.4); c.fill();
    // Glockenstube: vier Pfeiler, offene Bögen
    box(c, -w - 1.6, b - TH - 2, w * 2 + 3.2, 3.4, ['#fff4d0', '#dcbc90', '#7a564a'], 0.8); const y0 = b - TH - 2; c.fillStyle = 'rgba(52,24,44,0.9)'; c.fillRect(-w + 2, y0 - 16, w * 2 - 4, 16); c.fillStyle = lin(c, 0, y0 - 16, 0, y0, [0, 'rgba(255,170,90,0)'], [1, 'rgba(255,184,100,0.5)']); c.fillRect(-w + 2, y0 - 16, w * 2 - 4, 16);
    for (const [u, v] of [[-w + 0.6, 4.4], [w - 5, 4.4]]) { c.save(); c.beginPath(); c.rect(u, y0 - 17, v, 17); c.clip(); werk(c, u - 1, y0 - 17, v + 2, 17, 311 + u, STEIN, 4); c.fillStyle = u < 0 ? 'rgba(255,230,160,0.24)' : 'rgba(60,20,56,0.34)'; c.fillRect(u, y0 - 17, v, 17); c.restore(); }
    c.strokeStyle = '#f0d8aa'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-w + 5, y0 - 11); c.quadraticCurveTo(0, y0 - 20, w - 5, y0 - 11); c.stroke();
    // Dach: Schindeln, rechts eingebrochen, Sparren liegen frei
    const y1 = y0 - 16; c.save(); poly(c, [-w - 3.4, y1 + 1, 0, y1 - 22, w + 3.4, y1 + 1], '#4a2a30'); c.beginPath(); c.moveTo(-w - 3.4, y1 + 1.6); c.lineTo(-0.6, y1 - 22); c.lineTo(3.4, y1 - 16); c.lineTo(1.4, y1 - 11); c.lineTo(6, y1 - 7); c.lineTo(4.6, y1 - 2); c.lineTo(9, y1 + 1.6); c.closePath(); c.clip(); const r = rng(9); for (let j = 0; j < 8; j++) for (let i = -8; i < 8; i++) { const x = i * 3.4 + (j % 2) * 1.7, y = y1 - 23 + j * 3.4, k = cl(0.62 - (x + 8) / 30 + (r() - 0.5) * 0.4); c.fillStyle = 'rgb(' + ramp(hexes(['#6a2a34', '#a84438', '#d8704a', '#ffb07a']), k).map(Math.round) + ')'; c.beginPath(); c.roundRect(x, y, 3.2, 4.4, [0.4, 0.4, 1.6, 1.6]); c.fill(); c.strokeStyle = 'rgba(60,20,34,0.5)'; c.lineWidth = 0.35; c.stroke(); } c.restore();
    for (const [u, v] of [[6.4, y1 - 12], [10.6, y1 - 5.4]]) line(c, '#8a5c44', 1.3, u, v, u + 2.6, y1 + 1); line(c, '#a87050', 1.5, 0, y1 - 21, w + 3, y1 + 1); line(c, '#f0b888', 0.5, 0, y1 - 21.6, w + 3, y1 + 0.4); line(c, '#6a4438', 2, -w - 3.6, y1 + 1.6, w + 3.6, y1 + 1.6); line(c, '#d8a070', 0.7, -w - 3.6, y1 + 1, w + 3.6, y1 + 1);
    line(c, '#ffe08a', 1, 0, y1 - 21, 0, y1 - 28); line(c, '#ffe08a', 0.9, -2, y1 - 25.4, 2, y1 - 25.4);
    laub(c, -w - 1, b - 34, 8, 30, 54, 317); laub(c, -w - 1, b - 14, 12, 9, 22, 319); laub(c, w - 5, b - 13, 6, 10, 12, 321); fuss(c, -w - 3, b, w * 2 + 6, 5);
    if (st) { riss(c, 4, b - 44, 1.4, b - 37, 5, b - 30, 2, b - 24, 6, b - 16, 4, b - 9); riss(c, 5, b - 30, 9, b - 27, 11, b - 21); riss(c, -7, b - 40, -9, b - 33, -6, b - 26); for (const [x, y, z] of [[5, b - 38, 4.4], [-9, b - 23, 4], [7, b - 20, 3.6]]) { c.fillStyle = 'rgba(44,20,32,0.75)'; c.beginPath(); c.roundRect(x, y, z, 3.6, 0.9); c.fill(); } for (const [x, s, k] of [[-12, 2.6, 1], [11, 2.4, 2], [5, 1.8, 3]]) stoneArt(c, x, b + 2, s, k, WARM, { sh: false }); }
  }
  const glocke = c => { c.fillStyle = lin(c, -5, 0, 5, 0, [0, '#fff0a8'], [0.35, '#e8ac3c'], [1, '#7a4418']); c.beginPath(); c.moveTo(-1.8, 1); c.quadraticCurveTo(-3.6, 1.6, -3.8, 5); c.quadraticCurveTo(-4, 8, -5.8, 9.6); c.lineTo(5.8, 9.6); c.quadraticCurveTo(4, 8, 3.8, 5); c.quadraticCurveTo(3.6, 1.6, 1.8, 1); c.closePath(); c.fill(); oval(c, 0, 9.7, 5.8, 1.2, '#6a3a16'); oval(c, 0, 10.6, 1.4, 1.3, '#4a2a20'); line(c, 'rgba(255,255,230,0.85)', 0.8, -2.6, 3, -2.9, 7.4); line(c, '#8a5620', 0.6, -4.2, 7.4, 4.2, 7.4); };
  // liegender Turm: Schaft (0) und Glockenstube mit Dach und Glocke (1)
  function liegend(c, v, st) {
    const b = 7; if (!v) { klotz(c, -13, 3.25, st ? [11, 14, 14, 10, 7, 7, 11, 11] : [15, 15, 18, 15, 15, 18, 15, 15], b, 8.5, 331); for (const u of [-9, 2]) { c.fillStyle = '#2c1822'; c.beginPath(); c.roundRect(u, b - 9, 5.4, 3, 1.4); c.fill(); } laub(c, -12, b - 20, 12, 12, 22, 333); }
    else { klotz(c, -13, 3.25, st ? [11, 11, 8, 5] : [15, 15, 15, 12], b, 8, 337); c.save(); const S = st ? 0.8 : 1; poly(c, [0, b + 0.4, 0, b - 19 * S, 21, b - 5], '#4a2a30'); c.beginPath(); c.moveTo(0, b); c.lineTo(0, b - 18.6 * S); c.lineTo(20, b - 5.4); c.closePath(); c.clip(); const r = rng(4); for (let i = 0; i < 7; i++) for (let j = -7; j < 1; j++) { const x = i * 3.4, y = b + j * 3.4 + (i % 2) * 1.7; c.fillStyle = 'rgb(' + ramp(hexes(['#6a2a34', '#a84438', '#d8704a', '#ffb07a']), cl(0.8 + (y - b) * -0.02 - i * 0.07 + (r() - 0.5) * 0.4)).map(Math.round) + ')'; c.beginPath(); c.roundRect(x, y, 4.2, 3.2, [0.4, 1.6, 1.6, 0.4]); c.fill(); c.strokeStyle = 'rgba(60,20,34,0.5)'; c.lineWidth = 0.35; c.stroke(); } c.restore(); line(c, '#ffe08a', 1, 20, b - 5, 25, b - 4); c.save(); c.translate(-3, b - 6); c.rotate(1.1); c.scale(1.15, 1.15); glocke(c); c.restore(); }
    if (st) { riss(c, -8, b - 14, -5, b - 9, -8, b - 4); riss(c, -4, b - 12, -1, b - 6); } for (const [x, s, k] of [[-13, 2.4, 1], [12, 2.6, 2], [4, 1.8, 3], [-6, 1.6, 4]]) stoneArt(c, x, b + 2.2, s, k + v * 9, WARM, { sh: false }); fuss(c, -13, b, 26, 7 + v);
  }

  // ======== Brunnen ========
  const brunnenHinten = c => { oval(c, 3, 3, 18, 8, 'rgba(50,20,44,0.42)'); oval(c, 0, -5.6, 13.4, 8.4, '#5c3e38'); for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) / 9 * Math.PI; stoneArt(c, cos(a) * 11.8, -4 + sin(a) * 7.2, 2.9, i + 3, WARM, { sh: false }); } oval(c, 0, -5.4, 9.4, 5.4, '#1c1220'); };
  const brunnenVorn = c => { // Ring aus zwei Lagen, Pfosten, Dachrest, Eimer
    for (const [k, y, s] of [[0, 1.4, 3.3], [0.5, -3, 3.1]]) for (let i = 0; i < 9; i++) { const a = (i + k) / 8.5 * Math.PI; if (a > Math.PI + 0.1) continue; stoneArt(c, cos(a) * 12, y + sin(a) * 6.6, s, i * 3 + k * 40 + 2, WARM, { sh: false, h: 0.86 }); }
    c.strokeStyle = 'rgba(255,248,214,0.65)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, -5.2, 13.2, 8, 0, 0.35, Math.PI - 0.1); c.stroke();
    for (const x of [-12, 11]) box(c, x - 0.6, -33, 2.8, 31, HOLZ, 0.8); box(c, -13, -26, 26.4, 2.4, HOLZ, 0.8); for (let i = 0; i < 6; i++) line(c, i % 2 ? '#e8cc98' : '#a88058', 1.3, -3 + i * 1.2, -27.6, -3.6 + i * 1.2, -22.8); line(c, '#e8cc98', 0.7, 2, -23, 2.4, -13);
    box(c, -0.8, -13.4, 6.4, 6, ['#d8a470', '#9a6844', '#4a2e2c'], 1); line(c, '#aab4d0', 0.8, -0.6, -11.6, 5.4, -11.6); ring(c, 2.4, -13.4, 3, 1, '#e8bc84', 0.8);
    c.save(); poly(c, [-17, -31, -10, -43, 13, -43, 17, -34, 9, -35, 6, -31], '#4a2a30'); c.beginPath(); c.moveTo(-17, -31); c.lineTo(-10, -43); c.lineTo(8, -43); c.lineTo(6, -39); c.lineTo(10, -37); c.lineTo(5, -31); c.closePath(); c.clip(); const r = rng(5); for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) { const x = -18 + i * 3.2 + (j % 2) * 1.6, y = -43.4 + j * 3.4; c.fillStyle = 'rgb(' + ramp(hexes(['#7a3034', '#b84e3c', '#e27e50', '#ffbe84']), cl(0.72 - i * 0.05 + (r() - 0.5) * 0.4)).map(Math.round) + ')'; c.beginPath(); c.roundRect(x, y, 3, 4.4, [0.4, 0.4, 1.5, 1.5]); c.fill(); c.strokeStyle = 'rgba(60,20,34,0.5)'; c.lineWidth = 0.35; c.stroke(); } c.restore(); line(c, '#a87050', 1.3, 8, -42.6, 16, -34); line(c, '#a87050', 1.3, 13, -43, 17, -34); line(c, '#f0b888', 0.8, -10, -43.2, 13, -43.2);
    laub(c, -15, -36, 7, 26, 26, 341); fuss(c, -14, 7, 28, 9);
  };
  function brunnen(g, c, o, x, y, t) {
    put(c, spr('rbh', 48, 34, 24, 20, brunnenHinten), x, y); const st = o.st || 'still', q = st === 'still' ? 0 : cl(Math.min((t - o.t0) / 0.5, (o.until2 - t) / 0.6)), v = y - 5.4 - q * 2.4, C = { full: ['#f0ffff', '#6ae0f4', '#1c86c8'], toxic: ['#f0c8ff', '#a850e0', '#481a7c'], charged: ['#fffbd8', '#6ac8f0', '#1c6cb0'] }[st];
    if (!q) { oval(c, x, y - 4.4, 8.4, 4.4, lin(c, x - 8, 0, x + 8, 0, [0, '#28405c'], [0.5, '#3c6484'], [1, '#1c2840'])); const a = 0.35 + 0.25 * sin(t * 1.4); line(c, A('#cfeaff', Math.round(a * 20) / 20), 0.7, x - 4, y - 5.4, x + 1, y - 5.8); }
    else { al(c, q, () => { oval(c, x, v, 9.2, 5.2, rad(c, x - 2, v - 1.6, 0, x, v, 9.4, [0, C[0]], [0.4, C[1]], [1, C[2]])); glow(c, x, v, 22, C[1], 0.7, 15); }); for (let i = 0; i < 3; i++) { const p = fr(up(t) * 0.7 + i / 3); ring(c, x, v, 1 + p * 8, 0.6 + p * 4.4, A(C[0], Math.round((1 - p) * q * 20) / 20), 0.6); } }
    put(c, spr('rbv', 44, 62, 22, 48, brunnenVorn), x, y);
    if (st === 'full') for (let i = 0; i < 7; i++) { const p = fr(up(t) * 0.55 + i / 7), a = i * 2.4; glow(c, x + cos(a) * (10 + i * 2.6), y + sin(a) * (6 + i) - p * 22, 3, i % 2 ? '#a8fff0' : '#ffffff', q * sin(p * Math.PI)); }
    if (st === 'toxic') { for (let i = 0; i < 5; i++) { const p = fr(up(t) * 0.45 + i / 5); mist(c, x + sin(i * 2.4 + t) * 13, y - 4 - p * 16, 9 + p * 7, 6 + p * 5, i % 2 ? '#b45cf0' : '#6a24a0', 0.5 * q * sin(p * Math.PI)); } for (let i = 0; i < 4; i++) { const p = fr(up(t) * 0.8 + i / 4); oval(c, x + (h1(i, 4) - 0.5) * 13, v - p * 5, 0.8 + p * 1.6, 0.8 + p * 1.4, A('#e4b0ff', Math.round((1 - p) * q * 16) / 20)); } }
    if (st === 'charged') for (let i = 0; i < 4; i++) { const a = rnd() * TAU; bolt(c, x, v, x + cos(a) * 26, y + sin(a) * 18); }
    return 40;
  }

  // ======== Karren ========
  function karren(c, o) {
    oval(c, 2, 2.4, 17, 5, 'rgba(50,20,44,0.42)'); const rad4 = (x, y, r, k) => { for (const [w, col] of [[2.6, '#4a2e2c'], [1.5, '#b07c50'], [0.5, '#f0c890']]) ring(c, x, y, r * k, r, col, w); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI + 0.3; line(c, '#8a5c40', 1.1, x - cos(a) * r * k, y - sin(a) * r, x + cos(a) * r * k, y + sin(a) * r); } oval(c, x, y, 1.6 * k, 1.6, '#e8bc84'); };
    rad4(9, -5, 5.6, 0.8); line(c, '#6a4438', 2.2, -13, -6, -21, -1); line(c, '#d8a470', 0.9, -13, -6.6, -21, -1.6);
    for (const [x, y, w, k] of [[0, -14.4, 13, 0], [-3, -17, 8, 1], [4, -16.4, 7, 2]]) { oval(c, x, y, w * 0.95, 4.4, ['#c8922c', '#e6b844', '#f4d268'][k]); } const r = rng(6); for (let i = 0; i < 46; i++) { const u = (r() - 0.5) * 25; lf(c, u, -13 - r() * 6 * (1 - abs(u) / 14), 4 + r() * 3, r() * TAU, 0.5, ['#a87424', '#e6b844', '#fff0a4', '#d09a34'][i % 4]); }
    for (let i = 0; i < 6; i++) box(c, -13 + i * 4.4, -13.4 + (i === 4 ? 1.8 : 0), 4, 9.4, i % 2 ? HOLZ : ALTHOLZ, 0.7); box(c, -14, -8.6, 28, 1.8, HOLZ, 0.5); line(c, 'rgba(255,236,190,0.7)', 0.6, -13, -13.4, 13, -13.4);
    rad4(-6, -3.4, 6.6, 0.92); for (const [x, y, s] of [[14, 2.4, 3], [17.6, 3, 2.2]]) { for (const u of [-0.5, 0.5, 0]) oval(c, x + u * s, y - s * 0.7, s * 0.62, s * 0.74, u ? '#d8601e' : '#ff9238'); line(c, '#5a7a34', 0.9, x, y - s * 1.3, x + 0.6, y - s * 1.9); } fuss(c, -14, 2.6, 26, 11);
  }

  // ======== Objekte ========
  const stufe = o => o.hp < o.maxHp * 0.62 ? 1 : 0;
  OBJ2.wall = (g, c, o, x, y, t) => { const st = stufe(o), q = o.d === 'h'; put(c, spr('rm' + o.d + o.v + st, 44, 66, 22, 54, c => mauer(c, o.d, o.v, st)), x, y); if (q && o.v === 2 && !st) { glow(c, x, y + 1, 9, '#ff8a3a', 0.4 + 0.14 * sin(t * 7 + x), 6); for (let i = 0; i < 3; i++) { const p = fr(up(t) * 0.16 + i / 3 + h1(x)); mist(c, x + sin(p * 5 + i) * 3 + p * 9, y - 41 - p * 26, 3 + p * 8, 3 + p * 6, '#e8dcd8', 0.4 * sin(p * Math.PI)); } } return HOCH(o.d, o.v) + 6; };
  OBJ2.tower = (g, c, o, x, y, t) => {
    const st = stufe(o), hit = o.hitT != null ? t - o.hitT : 9, sw = hit < 2.4 ? Math.exp(-hit * 1.3) * sin(hit * 11) * 0.55 : sin(t * 1.1) * 0.05; put(c, spr('rt' + st, 54, 116, 27, 102, c => turm(c, st)), x, y); put(c, spr('rgl', 16, 16, 8, 2, glocke), x, y + 7 - TH - 16, 1, 1, sw); glow(c, x, y + 7 - TH - 8, 14, '#ffc060', 0.34); if (hit < 0.9) ring(c, x, y - TH - 3, 8 + hit * 26, 6 + hit * 20, A('#ffe9a0', Math.round((1 - hit / 0.9) * 14) / 20), 0.9); return 66;
  };
  OBJ2.twall = (g, c, o, x, y, t) => { const st = stufe(o); put(c, spr('rl' + o.v + st, 56, 44, 25, 30, c => liegend(c, o.v, st)), x, y, o.dir, 1); return 20; };
  OBJ2.well = brunnen;
  OBJ2.cart = (g, c, o, x, y) => { put(c, spr('rk1', 52, 36, 26, 28, karren), x, y, x > 160 ? -1 : 1, 1); return 20; };
  K.GANZ = new Set(['wall', 'tower', 'twall', 'well']); // malen ihre Risse selbst

  // ======== Hintergrund ========
  const RASEN = ['#5a5c2a', '#86842f', '#b8a83e', '#dcc656', '#f4e487'], PFLASTER = { fill: ['#9c7e66', '#b8987a', '#d2b490', '#ead0a6'], gap: '#66503c', hi: '#fff2d0', lo: '#5c4038' };
  // Hausruine der Kulisse: Bruchsteinsockel, Fachwerk mit abgeplatztem Putz, Dach zur Hälfte eingestürzt (f = -1 gespiegelt)
  function haus(c, x, y, f, seed) {
    c.save(); c.translate(x, y); c.scale(f, 1); const W = 34; oval(c, f * 8, 2, W + 12, 8, 'rgba(60,24,40,0.4)');
    klotz(c, -W, 4, [16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 20, 20, 16, 12, 12], 4, 3, seed);
    c.save(); c.beginPath(); c.moveTo(-W + 1, -11); c.lineTo(-W + 1, -32); c.lineTo(8, -32); c.lineTo(11, -27); c.lineTo(9, -22); c.lineTo(15, -18); c.lineTo(14, -11); c.closePath(); c.clip(); werk(c, -W, -34, W * 2, 24, seed + 5, ['#8a6450', '#a87e60', '#c49a74', '#d8b48c', '#e8cca4'], 3); const n = fbm(seed); field(c, -W, -33, W * 2, 24, 0.6, (u, v) => { const k = n(u / 9, v / 7), z = ramp(hexes(['#d8c0a0', '#f0dcb8', '#fff2d4']), n(u / 5 + 9, v / 5)); return [...z, cl((k - 0.4) * 9)]; }); c.fillStyle = lin(c, 0, -32, 0, -11, [0, 'rgba(70,24,50,0.5)'], [0.3, 'rgba(70,24,50,0)']); c.fillRect(-W, -33, W * 2, 24); c.restore();
    for (const u of [-W + 1, -W + 14, -W + 27, 5]) box(c, u, -32, 2.6, 21, ALTHOLZ, 0.4); for (const v of [-32, -22, -12.4]) box(c, -W + 1, v, v === -32 ? 42 : v === -22 ? 41 : 48, 2.2, ALTHOLZ, 0.4); line(c, '#8a6a54', 2, -W + 4, -13, -W + 13, -31); line(c, '#8a6a54', 2, -W + 40, -13, -W + 30, -31);
    for (const u of [-W + 6, -W + 18.6]) { c.fillStyle = '#3a2030'; c.beginPath(); c.roundRect(u, -20.4, 6.4, 7.4, 0.6); c.fill(); glow(c, u + 3, -16, 7, '#ffb45a', 0.6); line(c, '#8a6a54', 0.8, u + 3.2, -20, u + 3.2, -13); } c.fillStyle = '#2c1822'; c.beginPath(); c.moveTo(-1, 4); c.lineTo(-1, -7); c.quadraticCurveTo(4, -12, 9, -7); c.lineTo(9, 4); c.fill(); box(c, -0.6, -8, 5, 12, HOLZ, 0.6);
    // Dach
    poly(c, [-W - 5, -31, -W + 8, -56, 14, -56, 24, -33], '#40242c'); for (let i = 0; i < 6; i++) line(c, i % 2 ? '#a07458' : '#7a5444', 1.5, 0 + i * 3.4, -55, 6 + i * 3.8, -32); line(c, '#b88a66', 2, -W + 8, -56, 15, -56);
    c.save(); c.beginPath(); c.moveTo(-W - 6, -30); c.lineTo(-W + 7, -57); c.lineTo(3, -57); c.lineTo(-1, -51); c.lineTo(5, -47); c.lineTo(1, -41); c.lineTo(7, -37); c.lineTo(3, -30); c.closePath(); c.clip(); const r = rng(seed + 8); for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) { const u = -W - 7 + i * 3.5 + (j % 2) * 1.75, v = -58 + j * 3.4; if (r() < 0.03) continue; c.fillStyle = 'rgb(' + ramp(hexes(['#7a3038', '#b04a3c', '#d8764c', '#f6b07a', '#ffe0a8']), cl(0.62 - j * 0.035 - i * 0.012 + (r() - 0.5) * 0.44)).map(Math.round) + ')'; c.beginPath(); c.roundRect(u, v, 3.3, 4.6, [0.4, 0.4, 1.7, 1.7]); c.fill(); c.strokeStyle = 'rgba(70,24,40,0.45)'; c.lineWidth = 0.35; c.stroke(); } for (let i = 0; i < 16; i++) oval(c, -W + r() * 36, -34 - r() * 20, 2 + r() * 2.6, 1 + r(), A(['#8ea844', '#c8b850'][i % 2], 0.6)); c.restore();
    box(c, -W + 10, -68, 8, 15, ['#e8cc98', '#a88064', '#5c4040'], 0.6); box(c, -W + 9, -69.6, 10, 2.6, ['#fff0c8', '#c8a47c', '#6c4e42'], 0.6);
    laub(c, -W - 1, -30, 9, 32, 60, seed + 11, EFEU, 3.4); laub(c, 12, -16, 14, 17, 26, seed + 12, EFEU, 3.2); for (const [u, s, k] of [[20, 4, 1], [27, 3.2, 2], [33, 4.4, 3], [24, 2.4, 4]]) stoneArt(c, u, 5, s, k + seed, WARM); line(c, '#7a5444', 2.2, 14, 5, 36, -4); line(c, '#d8a878', 0.8, 14, 4.2, 36, -4.8); c.restore();
  }
  // Torbogen am Ende der Dorfstraße, links gebrochen
  function torbogen(c, x, y) {
    oval(c, x + 6, y + 2, 34, 6, 'rgba(60,24,40,0.35)'); klotz(c, x - 27, 3, [27, 31, 31, 27], y + 3, 5, 411); klotz(c, x + 15, 3, [38, 38, 42, 38], y + 3, 5, 413);
    const r = rng(8); for (let i = 0; i < 6; i++) { const a = -0.06 - i * 0.24, w = 4.9, u = x - 0.5 + cos(a) * 18.4, v = y - 25 + sin(a) * 17; c.save(); c.translate(u, v); c.rotate(a); c.fillStyle = 'rgb(' + ramp(hexes(STEIN), 0.86 - i * 0.05 + r() * 0.12).map(Math.round) + ')'; c.beginPath(); c.roundRect(-3.6, -w / 2, 7.2, w, 0.9); c.fill(); c.strokeStyle = 'rgba(74,44,44,0.7)'; c.lineWidth = 0.5; c.stroke(); line(c, 'rgba(255,248,220,0.7)', 0.6, 3.1, -1.8, 3.1, 1.8); c.restore(); }
    laub(c, x + 14, y - 46, 14, 26, 62, 417, EFEU, 3.2); laub(c, x - 28, y - 32, 8, 26, 36, 419, EFEU, 3.2); line(c, '#3a2a30', 1, x + 13, y - 27, x + 8, y - 27); glow(c, x + 8, y - 21, 13, '#ffd080', 0.9); box(c, x + 6, y - 26, 4, 6.4, ['#fff4c0', '#ffc860', '#c8782a'], 0.9); poly(c, [x + 5, y - 25.6, x + 8, y - 29, x + 11, y - 25.6], '#3a2a30');
  }
  // ferne Abtei als Schattenriss
  const abtei = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(-30, 4); c.lineTo(-30, -14); c.lineTo(-26, -20); c.lineTo(-24, -14); c.lineTo(-10, -16); c.lineTo(-10, -34); c.lineTo(-6, -42); c.lineTo(-2, -36); c.lineTo(-1, -14); c.lineTo(20, -14); c.lineTo(22, -24); c.lineTo(25, -22); c.lineTo(27, 4); c.fill(); c.globalCompositeOperation = 'destination-out'; c.restore(); c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#ffe6b0'; for (const u of [-22, -15, 4, 11]) { c.beginPath(); c.moveTo(u, 2); c.lineTo(u, -6); c.quadraticCurveTo(u + 2.2, -10, u + 4.4, -6); c.lineTo(u + 4.4, 2); c.fill(); } c.beginPath(); c.roundRect(-7.4, -30, 3, 7, 1.5); c.fill(); c.restore(); };
  // Fundament: flache Steinreihe dort, wo Mauern stehen oder standen
  const fundament = (c, o) => { const r = rng(o.x * 13 + o.y), q = o.d === 'h', n = q ? 5 : 4; for (let i = 0; i < n; i++) { const x = q ? o.x - 10 + i * 5 : o.x + (r() - 0.5) * 3 - 2, y = q ? o.y + 2 + (r() - 0.5) * 1.6 : o.y - 7 + i * 5; for (const k of [0, 1]) { const u = x + (q ? r() * 1.4 : k * 5.4), v = y + (q ? k * 4 - 1.4 : r()); oval(c, u + 0.7, v + 0.9, 3, 1.9, 'rgba(60,30,40,0.4)'); oval(c, u, v, 2.7, 1.7, lin(c, u - 2, v - 1.6, u + 2, v + 1.6, [0, mix('#f0d8ac', '#c8a47c', r())], [1, '#8a6450'])); } } };
  const FEET = ARENAS[ID].feet.p, WEG = [], PFUETZE = [[70, 212, 9, 3.2], [154, 226, 10, 3.4], [66, 303, 9, 2.8], [206, 230, 8, 3]];
  arena(ID, (c, V, r, bk) => {
    const X0 = V.x, X1 = V.x + V.w, Y0 = V.y, Y1 = V.y + V.h, O = ARENAS[ID].obst;
    skyTo(c, V, 74, [0, '#7f9cd8'], [0.32, '#c4b4d8'], [0.62, '#ffcfa4'], [1, '#fff0b8']); glow(c, 26, 34, 130, '#ffc870', 0.42, 84); glow(c, 26, 34, 34, '#ffe9a0', 0.6); oval(c, 26, 34, 13, 13, rad(c, 22, 30, 0, 26, 34, 13, [0, '#fffdf0'], [0.7, '#fff2b8'], [1, '#ffd982']));
    for (const [x, y, s] of [[92, 4, 12], [166, -2, 15], [226, 14, 11], [-14, 2, 10]]) cloud(c, x, y, s, { P: ['#fff8ea', '#ffd9b8', '#d49ab0'], seed: x + 70 });
    hills(c, V, 52, 30, 34, '#dcb4b0', 3, 84); abtei(c, 158, 46, 0.62, '#c08c8c'); hills(c, V, 60, 26, 22, '#cc9078', 5, 84); hills(c, V, 70, 22, 15, '#b06a48', 8, 90); mist(c, 108, 62, 190, 17, '#ffe6b8', 0.7);
    turf(c, V, RASEN, 71, { y0: 70, f: (x, y) => (inP(FEET, x, y) ? 0.05 : -0.2) - (y > 340 ? 0.1 : 0) });
    // Waldrand und Kulissenhäuser
    const PAL = ['gold', 'rot', 'kupfer', 'olive']; for (let i = 0; i < 19; i++) { const x = X0 - 4 + i * 16.4 + (r() - 0.5) * 7, y = 74 + r() * 7; if (abs(x - 108) < 20) continue; tree(c, x, y, 0.56 + r() * 0.18, PAL[fl(r() * 3.4)], i); } mist(c, 108, 78, 170, 11, '#ffe2b0', 0.5);
    haus(c, 26, 88, 1, 501); haus(c, 192, 88, -1, 531);
    // Dorfstraße, Platz und Seitenwege: ausgetretenes Pflaster auf Erde
    WEG.length = 0; const ERDE = { fill: ['#94683e', '#b08452', '#caa06a', '#e2c08a'], fr: ['#8a8232', '#b8a83e', '#e4d060'], edge: '#6a4428' }, weg = (p, s) => { const q = wob(dens(p, 3, true), 2, 11, s); WEG.push(q); patch(c, q, ERDE, 80 + s); };
    weg(road([[108, 80], [106, 120], [109, 160], [108, 218], [106, 270], [110, 320], [108, 380]], 17, 3), 1); weg(road([[-34, 216], [20, 212], [66, 220], [108, 218], [150, 224], [200, 230], [250, 222]], 11, 5), 2); weg(road([[34, 156], [44, 178], [84, 206]], 8, 6), 3); weg(road([[190, 156], [172, 176], [134, 206]], 8, 7), 4); weg(road([[30, 300], [62, 304], [100, 300]], 8, 8), 5); weg(ell(108, 218, 50, 35), 6);
    c.save(); trace(c, wob(dens(road([[108, 80], [106, 120], [109, 160], [108, 218], [106, 270], [110, 320], [108, 380]], 13, 3), 3, true), 2.4, 8, 4)); c.clip(); tiles(c, [[84, 78], [132, 78], [132, 378], [84, 378]], 7.4, 5.6, PFLASTER, 44, { rr: 2.2, crack: 0.05 }); c.restore();
    { const R = steps(PFLASTER.fill, 9), n = fbm(6); oval(c, 108, 218, 44, 30.4, '#66503c'); for (let k = 0; k < 6; k++) { const a = 15 + k * 5.6, b = a * 0.69, m = Math.round(a * 0.98); for (let i = 0; i < m; i++) { const w = (i + (k % 2) * 0.5) / m * TAU, x = 108 + cos(w) * a, y = 218 + sin(w) * b, v = cl(0.5 + (n(x / 14, y / 11) - 0.5) * 1.4 + (r() - 0.5) * 0.4); if (r() < 0.05) { sprig(c, x, y + 1, 3, r, SPRIG.dry); continue; } oval(c, x + 0.4, y + 0.5, 2.9, 1.95, PFLASTER.lo, w + 1.57); oval(c, x, y, 2.75, 1.8, R[Math.round(v * 8)], w + 1.57); oval(c, x - 0.6, y - 0.5, 1.4, 0.6, 'rgba(255,246,216,0.35)', w + 1.57); } } }
    // Häuser: Böden (Dielen, Steinplatten), Fundamente
    ARENAS[ID].houses.forEach((h, i) => {
      const p = wob(dens([[h.x0 + 2, h.y0 + 3], [h.x1 - 2, h.y0 + 3], [h.x1 - 2, h.y1 - 6], [h.x0 + 2, h.y1 - 6]], 4, true), 2.6, 9, i + 3), w = h.x1 - h.x0; WEG.push(p); c.save(); trace(c, p); c.strokeStyle = 'rgba(90,56,40,0.5)'; c.lineWidth = 2.6; c.stroke(); c.clip();
      if (i === 1) tiles(c, [[h.x0, h.y0], [h.x1, h.y0], [h.x1, h.y1], [h.x0, h.y1]], 11.4, 8.6, { fill: ['#a08a90', '#bca6a2', '#d6c2b0', '#eedcc0'], gap: '#5c464a', hi: '#fff6e0', lo: '#5a4448' }, 91, { rr: 1.2, crack: 0.24, brick: false });
      else { c.fillStyle = '#4a302c'; c.fillRect(h.x0, h.y0, w, 70); const q = rng(i + 61); for (let y = h.y0; y < h.y1; y += 4.6) for (let x = h.x0 - q() * 14; x < h.x1;) { const l = 17 + q() * 15; if (q() > 0.07) { const P = [['#dcb488', '#c0946a'], ['#cca074', '#a87c56'], ['#e8c498', '#cca478']][fl(q() * 3)]; c.fillStyle = lin(c, 0, y, 0, y + 4.6, [0, P[0]], [1, P[1]]); c.beginPath(); c.roundRect(x + 0.3, y + 0.3, l - 0.6, 4, 0.5); c.fill(); line(c, 'rgba(100,62,44,0.35)', 0.35, x + 2, y + 1.6, x + l - 3, y + 1.4 + q()); line(c, 'rgba(100,62,44,0.3)', 0.35, x + 4, y + 3, x + l - 5, y + 2.8); for (const u of [1.6, l - 1.8]) oval(c, x + u, y + 2.2, 0.4, 0.4, '#5a3a34'); } x += l; } }
      c.fillStyle = lin(c, h.x0, h.y0, h.x1, h.y1, [0, 'rgba(70,30,60,0.4)'], [0.5, 'rgba(255,220,150,0.05)'], [1, 'rgba(255,214,130,0.3)']); c.fillRect(h.x0, h.y0, w, 70); c.restore(); fringe(c, dens(p, 2, true), ['#8a8232', '#b8a83e', '#e4d060'], r, { len: 3.6 });
      if (i === 0) { oval(c, 28, 134, 15, 9.4, '#8a2e34'); oval(c, 28, 134, 13, 8, '#c8503c'); ring(c, 28, 134, 10, 6, '#ffd07a', 1); ring(c, 28, 134, 5, 3, '#ffd07a', 0.8); } // Teppich
      if (i === 1) { const x = 206, y = 134; box(c, x - 9, y - 8, 18, 5.4, HOLZ, 1); for (const u of [-7, 5.4]) box(c, x + u, y - 4, 2, 6, HOLZ, 0.4); box(c, x - 5, y - 11.4, 3.4, 4, ['#a8c8e8', '#6a90b8', '#34507a'], 1); oval(c, x + 3, y - 7, 2.4, 1.1, '#f0e0c0'); } // Tisch
    });
    for (const o of O) if (o.kind === 'wall') fundament(c, o);
    // Pfützen spiegeln den Himmel: nasser Erdrand, dunkler Uferschatten oben, helle Himmelsfarbe unten
    PFUETZE.forEach(([x, y, a, b], q) => { const p = wob(dens(ell(x, y, a, b), 1.4, true), 2.2, 7, q + 1), n = wob(dens(ell(x, y, a + 2, b + 1.3), 1.4, true), 2.2, 7, q + 1); trace(c, n); c.fillStyle = 'rgba(74,44,40,0.4)'; c.fill(); c.save(); trace(c, p); c.fillStyle = lin(c, 0, y - b, 0, y + b, [0, '#4a4668'], [0.3, '#7484b4'], [0.7, '#b4b0d0'], [1, '#f2cdb4']); c.fill(); c.clip(); for (const [u, v, l] of [[-0.5, 0.1, 5], [0.1, 0.45, 6], [0.3, -0.2, 3]]) line(c, 'rgba(255,255,255,0.6)', 0.45, x + u * a, y + v * b, x + u * a + l, y + v * b - 0.2); lf(c, x + a * 0.3, y + 0.4, 2.8, 0.6, 1.1, '#e8683a'); lf(c, x - a * 0.4, y - 0.6, 2.4, 2.4, 1, '#ffd05a'); c.restore(); });
    // lange Schatten der Kulisse, Sonnenflecken
    for (const [x, y, a, b] of [[56, 96, 34, 12], [222, 96, 32, 12]]) mist(c, x, y, a, b, '#4a2440', 0.5); for (const [x, y, s] of [[84, 176, 30], [150, 180, 24], [26, 226, 30], [196, 246, 26], [128, 330, 30], [20, 330, 22]]) mist(c, x, y, s * 1.5, s * 0.7, '#fff0a0', 0.34);
    // Halme, Blumen, Laubteppich, kleine Trümmer
    const frei = (x, y) => !WEG.some(w => inP(w, x, y)); for (let i = 0; i < 150; i++) { const x = X0 + 8 + r() * (V.w - 16), y = 96 + r() * 262; if (frei(x, y)) sprig(c, x, y, 3.8 + r() * 3.4, r, i % 3 ? SPRIG.dry : { 0: '#6c7a34', 1: '#98a044', 2: '#ccc864' }); }
    for (const [x, y, k] of [[82, 104, '#ffffff'], [140, 150, '#c89af0'], [-12, 206, '#ff9a7a'], [230, 262, '#c89af0'], [150, 336, '#ffffff'], [96, 340, '#ff9a7a'], [24, 222, '#c89af0'], [232, 160, '#ffffff'], [144, 280, '#ff9a7a']]) for (let j = 0; j < 5; j++) { const a = x + (r() - 0.5) * 15, b = y + (r() - 0.5) * 8; if (frei(a, b)) flower(c, a, b, 1.8, k, r); }
    for (const [x, y, w, h, n] of [[-24, 160, 34, 40, 50], [214, 196, 30, 50, 50], [60, 92, 90, 26, 46], [-20, 304, 60, 40, 60], [160, 320, 80, 34, 60], [70, 180, 80, 70, 44], [120, 246, 60, 60, 34], [0, 108, 60, 44, 16], [160, 108, 66, 44, 16]]) for (let i = 0; i < n; i++) { const u = x + r() * w, v = y + r() * h, a = r() * TAU; lf(c, u + 0.3, v + 0.5, 2.6, a, 1, 'rgba(70,30,30,0.35)'); lf(c, u, v, 2.4 + r(), a, 1, LAUB[fl(r() * 5)]); }
    for (let i = 0; i < 40; i++) { const x = -16 + r() * 248, y = 100 + r() * 240; stoneArt(c, x, y, 0.8 + r() * 1.5, i + 3, i % 4 ? WARM : GRAU, { shc: 'rgba(60,30,40,0.35)' }); }
    torbogen(c, 108, 88);
    // Rand: Feldsteinmauer, Herbstbäume, Büsche, umgestürzte Säule
    const E = []; for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const y = 118 + i * 14.4 + (r() - 0.5) * 3, x = s < 0 ? -28 : 244; if (r() < 0.86) E.push([y, () => stoneArt(c, x + (r() - 0.5) * 3, y, 5.4 + r() * 1.8, i + s * 7 + 20, WARM, { top: i % 3 ? null : '#a8a044' })]); }
    for (const [x, y, s, k, i] of [[-34, 136, 1, 1, 0], [250, 130, 1.05, 0, 1], [-38, 196, 1.05, 2, 2], [254, 198, 1.05, 1, 0], [-34, 262, 1.12, 0, 1], [252, 268, 1.12, 2, 2], [-32, 330, 1.2, 1, 0], [250, 336, 1.2, 0, 1]]) E.push([y, () => tree(c, x, y, s, PAL[k], i)]);
    for (let i = 0; i < 26; i++) { const s = i % 2, x = s ? 240 + r() * 14 : -38 + r() * 12, y = 112 + i * 9.6; E.push([y, () => shrub(c, x, y, 0.62 + r() * 0.34, PAL[i % 4], i)]); }
    for (let i = 0; i < 14; i++) { const x = X0 + 6 + i * 21 + (r() - 0.5) * 8; if (abs(x - 108) > 20) E.push([354 + r() * 5, () => shrub(c, x, 356, 0.8 + r() * 0.36, PAL[(i * 3) % 4], i)]); } E.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
    // Vordergrund: Wegweiser, Kürbisse, trockenes Gras, Äste mit Laub in den Ecken
    { const x = 140, y = 354; box(c, x - 1.4, y - 24, 3, 26, HOLZ, 0.6); c.save(); c.translate(x, y - 20); c.rotate(-0.1); poly(c, [-12, -3.6, 9, -3.6, 13, 0, 9, 3.6, -12, 3.6], '#6a4438'); poly(c, [-12, -4.2, 9, -4.2, 13, -0.6, 9, 3, -12, 3], '#d8a470'); for (const [v, w] of [[-2, 14], [0.6, 10]]) line(c, 'rgba(100,60,44,0.8)', 0.8, -9, v, -9 + w, v); c.restore(); } for (const [x, y, s] of [[70, 358, 5], [78, 360, 3.6], [160, 360, 4.4]]) { oval(c, x + 1, y + 0.8, s * 1.5, s * 0.5, 'rgba(60,24,40,0.4)'); for (const u of [-0.8, 0.8, -0.4, 0.4, 0]) oval(c, x + u * s, y - s * 0.7, s * 0.55, s * 0.78, lin(c, x - s, y - s * 1.5, x + s, y, [0, '#ffc060'], [0.5, '#f0822a'], [1, '#a83c1c'])); line(c, '#5a7a34', 1.3, x, y - s * 1.4, x + 1, y - s * 1.95); }
    for (let i = 0; i < 34; i++) { const x = X0 + i * 8.8 + r() * 4; if (x > 90 && x < 126) continue; c.save(); c.translate(x, Y1 + 5 + r() * 4); c.scale(1.2 * (i % 2 ? 1 : -1), 1.2); D.clump(c, TG[ID], i * 7 + 3); c.restore(); }
    for (const [x, y, a, b, p, q] of [[-34, -14, 40, 17, 'rot', 1], [-2, -22, 30, 10, 'kupfer', 2], [250, -14, 40, 18, 'gold', 3], [214, -22, 30, 10, 'kupfer', 4]]) D.foliage(c, [[x, y, a, b]], p, q, a * b * 0.5, 6.4);
    rays(c, V, [[-10, 16, 92, 0.1], [30, 24, 100, 0.1], [80, 14, 104, 0.08], [128, 20, 100, 0.07]], '#ffdc8a'); vignette(c, V, '#3c1430', 0.44);
    if (bk < 4) vorschau(c, O); // kleines Bild der Stadionwahl: dort stehen auch die Mauern
  });
  function vorschau(c, O) { schatten(c, O.filter(o => o.kind !== 'cart')); for (const o of [...O].sort((a, b) => a.y - b.y)) { c.save(); c.translate(o.x, o.y); if (o.kind === 'wall') mauer(c, o.d, o.v, 0); else if (o.kind === 'tower') { turm(c, 0); c.translate(0, 7 - TH - 16); glocke(c); } else if (o.kind === 'well') { brunnenHinten(c); oval(c, 0, -4.4, 8.4, 4.4, '#3c6484'); brunnenVorn(c); } else if (o.kind === 'cart') karren(c); c.restore(); } }

  // ======== bewegter Teil ========
  // ein gemeinsamer Schatten für alle Mauern: Grundriss, nach rechts unten gezogen, in einem Zug gefüllt (nirgends doppelt dunkel)
  function schatten(c, L) {
    const P = c.beginPath() || c; for (const o of L) { const [a, b0, b1, h] = o.kind === 'tower' ? [14, -5, 7, 62] : o.kind === 'twall' ? [13, -6, 7, 17] : o.kind === 'well' ? [12, -6, 6, 11] : o.kind !== 'wall' ? [0, 0, 0, 0] : o.d === 'h' ? [12, -4, 5, HOCH('h', o.v) * (o.hp != null && stufe(o) && o.maxHp ? 0.7 : 1)] : [7, -9, 9, 17]; if (!a) continue; const dx = h * LX, dy = h * LY, x = o.x, y = o.y; c.moveTo(x - a, y + b1); c.lineTo(x - a, y + b0); c.lineTo(x + a, y + b0); c.lineTo(x + a + dx, y + b0 + dy); c.lineTo(x + a + dx, y + b1 + dy); c.lineTo(x - a + dx, y + b1 + dy); c.closePath(); }
    c.fillStyle = 'rgba(66,26,62,0.34)'; c.fill('nonzero');
  }
  const LI = K.LI; LI[ID] = [[26, 34, 60, '#ffd070', 0.13], [116, 67, 22, '#ffc860', 0.42, 1], [0, 72, 16, '#ffb45a', 0.34, 1], [13, 72, 16, '#ffb45a', 0.34, 1], [218, 72, 16, '#ffb45a', 0.34, 1], [205, 72, 16, '#ffb45a', 0.34, 1]];
  K.AMB[ID] = (g, c, t, V) => {
    const S = g.sim, E = S.env, R = S.rocks;
    // Rauch aus den Schornsteinen, Krähen
    for (const [x, y] of [[6, 18], [212, 18]]) for (let i = 0; i < 5; i++) { const q = fr(up(t) * 0.09 + i / 5 + x * 0.01); mist(c, x + q * 22 + sin(q * 6 + i) * 3, y - q * 30, 4 + q * 10, 3 + q * 8, '#fff0e4', 0.42 * sin(q * Math.PI)); }
    for (let i = 0; i < 4; i++) { const x = V.x - 20 + (up(t) * (13 + i * 3) + i * 80) % (V.w + 40), y = 12 + i * 8 + sin(t * 1.7 + i) * 4, f = sin(t * 8 + i * 2) * 2.4; c.strokeStyle = '#5a3048'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 4.4, y - f); c.quadraticCurveTo(x - 1.8, y - f * 0.8 - 0.8, x, y); c.quadraticCurveTo(x + 1.8, y - f * 0.8 - 0.8, x + 4.4, y - f); c.stroke(); }
    PFUETZE.forEach(([x, y], i) => { const b = sin(t * 1.3 + i * 2); if (b > 0) { line(c, A('#fffbe8', Math.round(b * 16) / 20), 0.7, x - 4 + b * 3, y - 0.6, x + b * 4, y - 0.8); glow(c, x + b * 2, y - 0.6, 5, '#fff0c0', b * 0.5); } }); { const q = fr(up(t) * 0.35), p = PFUETZE[fl(up(t) * 0.35) % 4]; ring(c, p[0] + 1, p[1], 1 + q * 5, 0.5 + q * 2, A('#ffffff', Math.round((1 - q) * 12) / 20), 0.5); }
    // Häuser: Boden leuchtet warm, solange jemand im Schutz der Mauern steht
    if (E && S.arena.houses) S.arena.houses.forEach((h, i) => { const on = S.alive().some(f => f.x > h.x0 && f.x < h.x1 && f.y > h.y0 && f.y < h.y1) && E.cover(i) > 0, k = (g._hs || (g._hs = [0, 0, 0]))[i] = cl(g._hs[i] + (on ? 0.06 : -0.04)); if (k > 0) { const x = (h.x0 + h.x1) / 2, y = (h.y0 + h.y1) / 2; glow(c, x, y, (h.x1 - h.x0) * 0.8, '#ffc860', 0.22 * k, 40); c.setLineDash([3, 3]); c.lineDashOffset = -t * 4; c.strokeStyle = A('#ffe9a8', Math.round(k * 11) / 20); c.lineWidth = 0.7; c.strokeRect(h.x0 + 6, h.y0 + 8, h.x1 - h.x0 - 12, h.y1 - h.y0 - 14); c.setLineDash([]); } });
    // Schutt, dann der gemeinsame Schatten
    if (E) for (const q of E.rub) { const k = cl((t - q.t0) / 0.28), i = fl(q.x + q.y) % 3; put(c, schutt(i), q.x, q.y + 2, (0.6 + 0.4 * k) * (q.r / 11), (0.5 + 0.5 * k) * (q.r / 11)); }
    schatten(c, R.filter(o => o.hp > 0 || o.kind === 'well'));
    for (const f of g.felled || []) if (f.o.kind === 'tower') { const q = cl((t - f.t0) / 0.8), a = q * q * q; c.fillStyle = 'rgba(66,26,62,0.34)'; c.beginPath(); c.ellipse(f.o.x + f.dir * a * 27, f.o.y + 4 + (1 - a) * 6, 15 + a * 20, 7, 0, 0, TAU); c.fill(); } // Schatten des kippenden Turms
    const W = E && E.well; if (W && W.st !== 'still') { const col = { full: '#8af0ff', toxic: '#c070ff', charged: '#ffe14d' }[W.st], k = cl(Math.min((t - W.t0) / 0.4, (W.until2 - t) / 0.5)); glow(c, W.x, W.y, 42, col, 0.34 * k, 30); c.setLineDash([3, 3.4]); c.lineDashOffset = -t * 7; ring(c, W.x, W.y, 32, 24, A(col, Math.round(k * 15) / 20), 0.9); c.setLineDash([]); }
    // Laub weht über den Boden
    for (let i = 0; i < (g.lite ? 5 : 11); i++) { const p = up(t) * (0.05 + h1(i, 3) * 0.04) + h1(i, 4), q = fr(p), s = fl(p), y = 110 + h1(i, s) * 230, x = V.x - 10 + q * (V.w + 20), z = abs(sin(t * 3 + i)) * 4; oval(c, x + 1, y + 1.6, 1.6, 0.6, 'rgba(66,26,62,0.3)'); lf(c, x, y - z, 3.2, t * 4 + i, 1.1, LAUB[i % 5]); }
    for (let i = 0; i < (g.lite ? 8 : 18); i++) { const x = V.x + fr(h1(i, 5) + sin(t * 0.3 + i) * 0.04) * V.w, y = 90 + h1(i, 6) * 250 + sin(t * 0.6 + i * 2) * 8, b = 0.5 + 0.45 * sin(t * 1.8 + i * 1.7); glow(c, x, y, 1.8 + h1(i, 7) * 1.4, '#ffe9a0', b); }
  };
  // Trümmer: fliegen im Bogen, prallen auf, bleiben kurz liegen
  const BRK = i => spr('rb' + i, 14, 14, 7, 7, c => stoneArt(c, 0, 3, 3.6, i * 7 + 2, i % 4 ? WARM : GRAU, { sh: false, h: 0.9 }));
  K.truemmer = (g, x, y, n, k = 1) => { const L = g.brk = (g.brk || []).filter(b => g.sim.t - b.t0 < 1.5); for (let i = 0; i < n && L.length < 90; i++) { const a = rnd() * TAU, v = (16 + rnd() * 34) * k; L.push({ x: x + (rnd() - 0.5) * 16, y: y + (rnd() - 0.5) * 7, z: 4 + rnd() * 18 * k, vx: cos(a) * v, vy: sin(a) * v * 0.5, vz: 24 + rnd() * 50 * k, s: 0.4 + rnd() * 0.8, w: (rnd() - 0.5) * 14, i: fl(rnd() * 6), t0: g.sim.t }); } };
  const G = 190, T1 = b => (b.vz + Math.sqrt(b.vz * b.vz + 2 * G * b.z)) / G;
  K.OBER[ID] = (g, c, t, V) => {
    if (g.brk) for (const b of g.brk) { const d = t - b.t0; if (d < 0 || d > 1.5) continue; const q = T1(b), v2 = b.vz * 0.35, e = 2 * v2 / G, h = d < q ? b.z + b.vz * d - G * d * d / 2 : d < q + e ? v2 * (d - q) - G * (d - q) * (d - q) / 2 : 0, m = Math.min(d, q) + Math.max(0, Math.min(d - q, e)) * 0.4, x = b.x + b.vx * m, y = b.y + b.vy * m; al(c, d > 1.1 ? (1.5 - d) / 0.4 : 1, () => { oval(c, x + 1, y + 1.4, 2.8 * b.s, 1.2 * b.s, 'rgba(66,26,62,0.3)'); put(c, BRK(b.i), x, y - Math.max(0, h), b.s, b.s, b.w * m); }); }
    if (g.dong) { const d = (t - g.dong.t0) / 0.9; if (d >= 0 && d < 1) for (let i = 0; i < 3; i++) { const q = d * 1.3 - i * 0.16; if (q > 0 && q < 1) { ring(c, g.dong.x, g.dong.y, g.dong.r * q, g.dong.r * 0.75 * q, A('#ffe9a0', Math.round((1 - q) * 20) / 20), 2.2 * (1 - q) + 0.5); ring(c, g.dong.x, g.dong.y - 10, g.dong.r * q * 0.8, g.dong.r * 0.6 * q, A('#ffffff', Math.round((1 - q) * 12) / 20), 0.8); } } }
    // Lichtbahnen der tiefen Sonne und fallendes Laub vor den Karten
    if (!g.lite && !(g.sim.env && g.sim.env.wx && g.sim.env.wx.k !== 'sun')) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = -40 + i * 74 + sin(t * 0.14 + i * 2) * 12, a = Math.round((0.015 + 0.006 * sin(t * 0.5 + i * 1.7)) * 1000) / 1000; c.fillStyle = lin(c, x, 60, x + 150, 340, [0, A('#ffe08a', 0)], [0.3, A('#ffe08a', a)], [1, A('#ffc060', 0)]); for (let j = 0; j < 5; j++) { const e = j * 2.2; c.beginPath(); c.moveTo(x + e, 60); c.lineTo(x + 22 - e, 60); c.lineTo(x + 182 - e * 2.8, 344); c.lineTo(x + 118 + e * 2.8, 344); c.closePath(); c.fill(); } } c.restore(); }
    for (let i = 0; i < (g.lite ? 6 : 13); i++) { const v = 13 + h1(i, 2) * 9, p = up(t) * v / V.h + h1(i, 9), q = fr(p), s = fl(p), y = V.y - 6 + q * (V.h + 12), x = V.x + fr(h1(i, s) + q * 0.16) * V.w + sin(t * 1.6 + i * 2) * 7; al(c, Math.min(1, q * 8, (1 - q) * 6), () => lf(c, x, y, 3.4 + h1(i, 5) * 1.2, t * (1.4 + h1(i, 6)) + i, 1.3 * abs(cos(t * 2.2 + i)) + 0.3, LAUB[i % 5])); }
  };
})(typeof self !== 'undefined' ? self : this);
