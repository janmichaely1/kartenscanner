// Ruinendorf (ab v444): gemalte Herbst-Ruine im Abendlicht. Hintergrund, Mauern in zwei Zuständen, Schutt, Glockenturm, Brunnen, Karren, Laub und Lichtbahnen.
// Neu gegenüber den anderen Arenen: gemeinsamer Schlagschatten aller Mauern in Lichtrichtung, Mauern aus einzeln gemalten Steinen mit Oberseite, Trümmer, die fallen und aufprallen.
// Ideen (nichts kopiert, alles selbst gemalt): herbstrote Bäume um helle Steinruinen wie im „Epic RPG World – Ancient Ruins“ von RafaelMatos (itch.io), Turm mit Glocke
// und Steinbrunnen wie im „Rustic Forest Village“ von Kora Pixel (itch.io). Die Regeln stehen in arenas.js.
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, rng, up, h1, A, mix, cl, lin, rad, oval, glow, mist, spr, put, al, bolt, flame, OBJ2 } = K;
  const D = root.ArenaHD2, { ROCK, LEAF, TG, stoneArt, box, poly, lf, trace, kahl, wob, ell, dens, fringe, field, ramp, hexes, fbm, sprig, cloud, turf, patch, tiles, tree, shrub, flower, rays, vignette, hills, skyTo, road, inP, arena, SPRIG, steps } = D;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, rnd = Math.random, fr = v => v - Math.floor(v), ID = 'ruins';
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const ring = (c, x, y, rx, ry, col, w = 0.6) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.stroke(); };

  // ======== Farben ========
  LEAF.gold = ['#5c3410', '#8c5a18', '#c8901f', '#ecba3c', '#ffde70', '#fff6bc']; LEAF.duerr = ['#2e3018', '#4a4824', '#6c6634', '#908448', '#b4a666', '#d2c68e']; LEAF.rot = ['#4a1420', '#7e2226', '#bc3c28', '#e6643c', '#ff9c5c', '#ffd8a0']; LEAF.kupfer = ['#522010', '#8c3c16', '#cc681e', '#f2942e', '#ffc05c', '#ffeaa8'];
  TG[ID] = ['#5a4420', '#80642c', '#a88c42', '#ceb468', '#ece0aa'];
  const STEIN = ['#6c564c', '#8f7662', '#b0987c', '#cdb796', '#e6d6b6'], OBEN = ['#a89a7c', '#c4b494', '#dccdaa', '#eee0c0', '#f8efd6'], KALT = ['#6a6276', '#8e869a', '#b4acb8', '#d2ccd0', '#ece8e4'], FUGE = '#4a322e', HOLZ = ['#d8a470', '#a06c44', '#553430'], ALTHOLZ = ['#c0a084', '#8a6a54', '#4a3430'], GRAUHOLZ = ['#b8a894', '#85756a', '#483c3c'], MOOS = ['#4c5c2c', '#6c7c34', '#90983e', '#b4b456'];
  const LAUB = ['#c83a28', '#e8683a', '#f2a03a', '#ffd05a', '#a82c30'], EFEU = ['#7a2630', '#b03a2e', '#c8683a', '#4c6830', '#748c3c', '#3c5430'];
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
  function werk(c, x, y, w, h, seed, P = STEIN, rh = 4.4, fuge = FUGE) { const r = rng(seed), R = hexes(P), Q = hexes(KALT); c.fillStyle = fuge; c.fillRect(x, y, w, h); for (let v = y + h; v > y;) { const z = rh * (0.86 + r() * 0.32); v -= z; for (let u = x - r() * 4; u < x + w;) { const b = z * (1.05 + r() * 1.05); stein(c, u, v, b, z, r, r() < 0.3 && P === STEIN ? Q : R); u += b; } } }
  const laub = (c, x, y, w, h, n, seed, cols = EFEU, L = 3) => { const r = rng(seed); for (let i = 0; i < n; i++) { const u = x + r() * w, v = y + r() * h, a = Math.PI / 2 + (r() - 0.5) * 2.4, l = L * (0.7 + r() * 0.6); lf(c, u + 0.4, v + 0.6, l, a, l * 0.36, 'rgba(60,20,30,0.35)'); lf(c, u, v, l, a, l * 0.36, cols[fl(r() * cols.length)]); } };
  const riss = (c, ...p) => { line(c, 'rgba(255,236,200,0.5)', 0.4, ...p.map((v, i) => v + (i % 2 ? 0.3 : 0.5))); line(c, 'rgba(58,28,34,0.85)', 0.55, ...p); };
  const moos = (c, x, y, w, h, n, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) oval(c, x + r() * w, y + r() * h, 0.7 + r() * 1.3, 0.5 + r() * 0.8, A(MOOS[fl(r() * 4)], 0.75)); };
  // Mauerstück: Treppenprofil T (Höhe je Spalte), Spaltenbreite s, vorn bei y = b, Oberseite t Pixel tief
  function klotz(c, x0, s, T, b, t, seed, o = {}) {
    const n = T.length, w = n * s, mx = Math.max(...T);
    c.save(); c.beginPath(); T.forEach((h, i) => c.rect(x0 + i * s - 0.05, b - h - t, s + 0.1, t + 0.4)); c.clip(); werk(c, x0 - 1, b - mx - t, w + 2, mx + t, seed + 3, OBEN, t > 10 ? 5.2 : 3.7); c.fillStyle = lin(c, x0, b - mx - t, x0 + w, b - mx + 6, [0, 'rgba(255,240,180,0.3)'], [1, 'rgba(120,60,60,0.2)']); c.fillRect(x0 - 1, b - mx - t, w + 2, mx + t); c.restore();
    c.save(); c.beginPath(); T.forEach((h, i) => c.rect(x0 + i * s - 0.05, b - h, s + 0.1, h)); c.clip(); werk(c, x0 - 1, b - mx, w + 2, mx, seed); c.fillStyle = lin(c, 0, b - mx, 0, b, [0, 'rgba(255,226,150,0.26)'], [0.45, 'rgba(160,80,70,0.05)'], [1, 'rgba(58,22,52,0.62)']); c.fillRect(x0 - 1, b - mx, w + 2, mx); c.fillStyle = lin(c, x0, 0, x0 + w, 0, [0, 'rgba(255,220,140,0.18)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(70,30,60,0.24)']); c.fillRect(x0 - 1, b - mx, w + 2, mx); for (let q = rng(seed + 9), i = 0; i < w / 4; i++) { const u = x0 + q() * w, h = 5 + q() * 12; c.fillStyle = lin(c, 0, b - mx, 0, b - mx + h + 6, [0, 'rgba(50,44,40,0.34)'], [1, 'rgba(50,44,40,0)']); c.fillRect(u, b - mx, 1 + q() * 1.8, h + 6); } moos(c, x0, b - 4.6, w, 4.6, w * 0.9, seed + 17); if (o.face) o.face(c); c.restore();
    T.forEach((h, i) => { if ((i * 7 + seed) % 5 < 2) moos(c, x0 + i * s - 0.6, b - h - t * 0.7, s + 1.2, t * 0.7 + 1.6, 9, seed + i); });
    // Lichtkante vorn oben, dunkle Stufenkanten
    T.forEach((h, i) => { line(c, 'rgba(255,250,222,0.9)', 0.65, x0 + i * s + 0.2, b - h, x0 + (i + 1) * s - 0.2, b - h); const g = T[i + 1]; if (g != null && g !== h) { const u = x0 + (i + 1) * s; line(c, g > h ? 'rgba(255,240,200,0.6)' : 'rgba(70,34,44,0.6)', 0.6, u, b - Math.max(g, h), u, b - Math.min(g, h)); if (g < h) { c.fillStyle = 'rgba(70,34,50,0.3)'; c.fillRect(u, b - g - t, 1.6, t); } } });
  }
  const fuss = (c, x, y, w, seed) => { const r = rng(seed); for (let i = 0; i < w / 2; i++) { const u = x + r() * w; lf(c, u, y + 0.8 + r() * 0.8, 2.4 + r() * 2.8, -Math.PI / 2 + (r() - 0.5) * 1.1, 0.6, ['#8a7a2c', '#b8a03c', '#dcc65c', '#6c6a2c'][fl(r() * 4)]); } }; // Halme am Mauerfuß
  // Profile: [ganz, rissig] je Art. h quer: 0 schlicht, 1 Fenster, 2 Kamin, 3 niedrig abgebrochen · v längs
  const PH = { 0: [[19, 15, 23, 23, 19, 11, 15, 19], [19, 15, 15, 10, 7, 11, 15, 15]], 1: [[23, 27, 31, 31, 31, 27, 19, 15], [27, 23, 19, 11, 11, 15, 19, 19]], 2: [[15, 23, 36, 40, 37, 29, 15, 11], [19, 19, 27, 31, 23, 19, 11, 15]], 3: [[11, 15, 19, 19, 11, 15, 11, 7], [11, 15, 11, 7, 7, 11, 8, 6]] }, PV = { 0: [[19, 19, 15, 19], [15, 11, 11, 15]], 1: [[23, 19, 15, 19], [11, 15, 11, 7]] };
  const HOCH = (d, v) => d === 'v' ? 19 : [20, 28, 24, 17][v];
  function mauer(c, d, v, st) {
    const q = d === 'h', T = (q ? PH : PV)[v][st], sd = (q ? 40 : 90) + v * 7, b = q ? 5 : 9;
    if (q) {
      klotz(c, -12, 3, T, b, 7.4, sd, { face: c => {
        if (v === 2) { c.fillStyle = '#24141c'; c.beginPath(); c.moveTo(-6, b); c.lineTo(-6, b - 7); c.quadraticCurveTo(0, b - 13, 6, b - 7); c.lineTo(6, b); c.fill(); oval(c, 0, b - 0.8, 4.8, 1.6, '#5c5450'); oval(c, -1, b - 1.3, 3, 0.9, '#8a817a'); line(c, '#1c1216', 1.1, -3, b - 1.6, 2.4, b - 2.6); for (const a of [0.2, 0.7, 1.2]) line(c, 'rgba(230,226,220,0.45)', 0.3, -5.6, b - 8.6, -5.6 + cos(a) * 6, b - 8.6 + sin(a) * 6); for (const k of [2.4, 4.4]) { c.strokeStyle = 'rgba(230,226,220,0.4)'; c.lineWidth = 0.3; c.beginPath(); c.arc(-5.6, b - 8.6, k, 0.1, 1.3); c.stroke(); } mist(c, 0, b - 14, 8, 8, '#1c1018', 0.6); if (!st) { c.save(); c.translate(-7, b - 13); c.rotate(0.13); box(c, 0, -1.4, 13, 2.2, GRAUHOLZ, 0.5); c.restore(); } }
        if (v === 0 && !st) for (const [x, y] of [[-7, -7], [4, -11]]) { c.fillStyle = 'rgba(50,24,34,0.6)'; c.beginPath(); c.roundRect(x, y, 4.4, 3.4, 0.8); c.fill(); }
        if (st) for (const [x, y, w] of [[-9, -4, 5], [3, 0, 4], [-3, -1, 4]]) { c.fillStyle = 'rgba(44,20,32,0.7)'; c.beginPath(); c.roundRect(x, y, w, 3.6, 0.9); c.fill(); }
      } });
      if (v === 1 && !st) { // Fensterbogen: echtes Loch, dahinter sieht man das Dorf
        const w = 4.6, y0 = b - 8, y1 = b - 19, bogen = k => { c.beginPath(); c.moveTo(-w - k, y0 + k * 0.4); c.lineTo(-w - k, y1); c.quadraticCurveTo(-w - k, y1 - 5.6 - k, 0, y1 - 5.8 - k); c.quadraticCurveTo(w + k, y1 - 5.6 - k, w + k, y1); c.lineTo(w + k, y0 + k * 0.4); c.closePath(); };
        bogen(1.9); c.fillStyle = '#f6e2ba'; c.fill(); bogen(1.9); c.strokeStyle = 'rgba(80,44,44,0.7)'; c.lineWidth = 0.5; c.stroke(); for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; line(c, 'rgba(90,54,48,0.6)', 0.5, cos(a) * w, y1 + sin(a) * 5.4, cos(a) * (w + 1.9), y1 + sin(a) * 7.4); }
        c.save(); c.globalCompositeOperation = 'destination-out'; bogen(0); c.fillStyle = '#000'; c.fill(); c.restore(); bogen(0); c.save(); c.clip(); c.fillStyle = lin(c, 0, y1 - 6, 0, y0, [0, 'rgba(60,26,48,0.62)'], [1, 'rgba(255,196,110,0.3)']); c.fillRect(-8, -30, 16, 40); c.fillStyle = '#8a6450'; c.fillRect(-w, y1 - 7, 1.7, 22); c.restore(); box(c, -w - 2.4, y0 - 0.4, w * 2 + 4.8, 2, ['#fff4d0', '#e2c698', '#8a6450'], 0.5); line(c, '#5a4a44', 0.8, 0.4, y1 - 5, 0.8, y1 + 2); line(c, '#5a4a44', 0.7, -w, y1 + 1, -1, y1 + 2.4); moos(c, -w - 2, y0 - 1, w * 2 + 4, 1.6, 12, sd);
      }
      if (v === 2 && !st) oval(c, 0.4, b - 42, 3, 1.4, '#2a1c20');
      if (v === 3) laub(c, -12, b - 24 + st * 10, 11, 19 - st * 5, st ? 14 : 40, sd + 5); else if (v === 0) laub(c, 3, b - 28 + st * 14, 9, 17 - st * 6, st ? 12 : 42, sd + 5); else if (v === 1) laub(c, -12, b - 30 + st * 12, 6, 24, st ? 12 : 34, sd + 5);
      if (st) { riss(c, -6, b - 19, -4.6, b - 13, -7.4, b - 8, -5.6, b - 1); riss(c, 7, b - 14, 5.4, b - 9, 8, b - 4); riss(c, -5.4, b - 11, -1, b - 8.6, 1.6, b - 4); }
      fuss(c, -12, b, 24, sd);
    } else {
      klotz(c, -7, 3.5, T, b, 18, sd, { face: c => { if (st) for (const [x, y, w] of [[-4, 0, 4.4], [1.4, 4, 3.6]]) { c.fillStyle = 'rgba(44,20,32,0.7)'; c.beginPath(); c.roundRect(x, y, w, 3.4, 0.9); c.fill(); } } });
      laub(c, -8, b - 34 + st * 8, 6, 22 - st * 6, st ? 14 : v ? 40 : 26, sd + 5); if (st) { riss(c, -1, b - 26, 1.6, b - 20, -1.2, b - 14, 1, b - 8, -0.4, b - 1); riss(c, 1.6, b - 20, 4.6, b - 17); }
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
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (s < 0 ? i !== 3 : i !== 1 && i !== 4) box(c, s < 0 ? -w - 0.2 + i * 0.2 : w - (i % 2 ? 4.4 : 3) - i * 0.2 + 0.4, b - 15 - i * 6, i % 2 ? 4.4 : 3, 4.6, s < 0 ? ['#dccdaa', '#bca888', '#8a7462'] : ['#a8927a', '#80695c', '#54423f'], 0.6); // Eckquader
    c.fillStyle = '#2c1822'; c.beginPath(); c.moveTo(-3.6, b - 8.6); c.lineTo(-3.6, b - 17); c.quadraticCurveTo(0, b - 23, 3.6, b - 17); c.lineTo(3.6, b - 8.6); c.fill(); c.strokeStyle = '#f0d8aa'; c.lineWidth = 1.3; c.stroke(); c.save(); c.translate(-2.6, b - 9); c.rotate(0.2); for (const [u, h] of [[0, 8], [2, 5.4]]) line(c, '#7c6c60', 1.6, u, 0, u, -h); c.restore(); for (const [x, y, z] of [[-10, b - 28, 4.4], [6, b - 36, 4], [5, b - 15, 4.6], [-9, b - 41, 3.6]]) { c.fillStyle = 'rgba(40,22,32,0.8)'; c.beginPath(); c.roundRect(x, y, z, 3.4, 0.8); c.fill(); } riss(c, 8, b - 43, 6, b - 34, 9, b - 27, 6.4, b - 19); moos(c, -w, b - 16, w * 2, 16, 60, 54); // Tür hängt schief, Steine fehlen
    c.fillStyle = '#2c1822'; c.beginPath(); c.roundRect(-1.4, b - 33, 2.8, 7, 1.4); c.fill();
    // Glockenstube: vier Pfeiler, offene Bögen
    box(c, -w - 1.6, b - TH - 2, w * 2 + 0.4, 3.4, ['#d8c8a8', '#a8947c', '#5c4a48'], 0.8); moos(c, -w - 1, b - TH - 2.4, 17, 2.4, 22, 53); const y0 = b - TH - 2; c.fillStyle = 'rgba(52,24,44,0.9)'; c.fillRect(-w + 2, y0 - 16, w * 2 - 4, 16); c.fillStyle = lin(c, 0, y0 - 16, 0, y0, [0, 'rgba(255,170,90,0)'], [1, 'rgba(255,184,100,0.5)']); c.fillRect(-w + 2, y0 - 16, w * 2 - 4, 16);
    for (const [u, v] of [[-w + 0.6, 4.4], [w - 5, 4.4]]) { c.save(); c.beginPath(); c.rect(u, y0 - 17, v, 17); c.clip(); werk(c, u - 1, y0 - 17, v + 2, 17, 311 + u, STEIN, 4); c.fillStyle = u < 0 ? 'rgba(255,230,160,0.24)' : 'rgba(60,20,56,0.34)'; c.fillRect(u, y0 - 17, v, 17); c.restore(); }
    c.strokeStyle = '#f0d8aa'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-w + 5, y0 - 11); c.quadraticCurveTo(0, y0 - 20, w - 5, y0 - 11); c.stroke();
    // Dach: Schindeln, rechts eingebrochen, Sparren liegen frei
    const y1 = y0 - 16; c.save(); poly(c, [-w - 3.4, y1 + 1, 0, y1 - 22, w + 3.4, y1 + 1], '#4a2a30'); c.beginPath(); c.moveTo(-w - 3.4, y1 + 1.6); c.lineTo(-0.6, y1 - 22); c.lineTo(3.4, y1 - 16); c.lineTo(1.4, y1 - 11); c.lineTo(6, y1 - 7); c.lineTo(4.6, y1 - 2); c.lineTo(9, y1 + 1.6); c.closePath(); c.clip(); const r = rng(9); for (let j = 0; j < 8; j++) for (let i = -8; i < 8; i++) { const x = i * 3.4 + (j % 2) * 1.7, y = y1 - 23 + j * 3.4; if (r() < 0.24) continue; const k = cl(0.42 - (x + 8) / 30 + (r() - 0.5) * 0.4); c.fillStyle = 'rgb(' + ramp(hexes(['#6a2a34', '#a84438', '#d8704a', '#ffb07a']), k).map(Math.round) + ')'; c.beginPath(); c.roundRect(x, y, 3.2, 4.4, [0.4, 0.4, 1.6, 1.6]); c.fill(); c.strokeStyle = 'rgba(60,20,34,0.5)'; c.lineWidth = 0.35; c.stroke(); } c.restore();
    for (const [u, v] of [[6.4, y1 - 12], [10.6, y1 - 5.4]]) line(c, '#8a5c44', 1.3, u, v, u + 2.6, y1 + 1); line(c, '#a87050', 1.5, 0, y1 - 21, w + 3, y1 + 1); line(c, '#f0b888', 0.5, 0, y1 - 21.6, w + 3, y1 + 0.4); line(c, '#6a4438', 2, -w - 3.6, y1 + 1.6, w + 3.6, y1 + 1.6); line(c, '#d8a070', 0.7, -w - 3.6, y1 + 1, w + 3.6, y1 + 1);
    moos(c, -w - 1, y1 - 8, 15, 9, 34, 51); moos(c, -5, y1 - 17, 7, 9, 14, 52); line(c, '#6a5048', 1, 0, y1 - 21, 1.4, y1 - 26);
    laub(c, -w - 1, b - 34, 8, 30, 54, 317); laub(c, -w - 1, b - 14, 12, 9, 22, 319); laub(c, w - 5, b - 13, 6, 10, 12, 321); fuss(c, -w - 3, b, w * 2 + 6, 5);
    if (st) { riss(c, 4, b - 44, 1.4, b - 37, 5, b - 30, 2, b - 24, 6, b - 16, 4, b - 9); riss(c, 5, b - 30, 9, b - 27, 11, b - 21); riss(c, -7, b - 40, -9, b - 33, -6, b - 26); for (const [x, y, z] of [[5, b - 38, 4.4], [-9, b - 23, 4], [7, b - 20, 3.6]]) { c.fillStyle = 'rgba(44,20,32,0.75)'; c.beginPath(); c.roundRect(x, y, z, 3.6, 0.9); c.fill(); } for (const [x, s, k] of [[-12, 2.6, 1], [11, 2.4, 2], [5, 1.8, 3]]) stoneArt(c, x, b + 2, s, k, WARM, { sh: false }); }
  }
  const glocke = c => { c.fillStyle = lin(c, -5, 0, 5, 0, [0, '#e8dca0'], [0.35, '#b08c4c'], [0.7, '#5f7a62'], [1, '#4a3c28']); c.beginPath(); c.moveTo(-1.8, 1); c.quadraticCurveTo(-3.6, 1.6, -3.8, 5); c.quadraticCurveTo(-4, 8, -5.8, 9.6); c.lineTo(5.8, 9.6); c.quadraticCurveTo(4, 8, 3.8, 5); c.quadraticCurveTo(3.6, 1.6, 1.8, 1); c.closePath(); c.fill(); oval(c, 0, 9.7, 5.8, 1.2, '#6a3a16'); oval(c, 0, 10.6, 1.4, 1.3, '#4a2a20'); line(c, 'rgba(255,255,230,0.85)', 0.8, -2.6, 3, -2.9, 7.4); line(c, '#8a5620', 0.6, -4.2, 7.4, 4.2, 7.4); };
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
    for (const [x, h] of [[-12.6, 24], [10.6, 13]]) { box(c, x, -2 - h, 2.8, h, GRAUHOLZ, 0.6); poly(c, [x, -1.6 - h, x + 0.7, -5 - h, x + 1.4, -2.6 - h, x + 2.2, -4 - h, x + 2.8, -1.6 - h], '#a49484'); line(c, 'rgba(50,36,38,0.6)', 0.4, x + 1.3, -h, x + 1.1, -5); }
    c.save(); c.translate(-13, -21); c.rotate(0.62); c.fillStyle = 'rgba(40,20,36,0.35)'; c.fillRect(1, 2, 26, 2); brett(c, 0, -1.2, 27, 2.8, 1, 81); c.restore(); line(c, '#b8a88c', 0.7, -8.4, -17, -8, -11, -8.8, -7.4); moos(c, -13, 0, 26, 6, 46, 13); moos(c, -13, -14, 3, 12, 14, 14);
    laub(c, -15, -24, 6, 24, 24, 341); fuss(c, -14, 7, 28, 9);
  };
  function brunnen(g, c, o, x, y, t) {
    put(c, spr('rbh', 48, 34, 24, 20, brunnenHinten), x, y); const st = o.st || 'still', q = st === 'still' ? 0 : cl(Math.min((t - o.t0) / 0.5, (o.until2 - t) / 0.6)), v = y - 5.4 - q * 2.4, C = { full: ['#f0ffff', '#6ae0f4', '#1c86c8'], toxic: ['#f0c8ff', '#a850e0', '#481a7c'], charged: ['#fffbd8', '#6ac8f0', '#1c6cb0'] }[st];
    if (!q) { oval(c, x, y - 4.4, 8.4, 4.4, lin(c, x - 8, 0, x + 8, 0, [0, '#28405c'], [0.5, '#3c6484'], [1, '#1c2840'])); const a = 0.35 + 0.25 * sin(t * 1.4); line(c, A('#cfeaff', Math.round(a * 20) / 20), 0.7, x - 4, y - 5.4, x + 1, y - 5.8); }
    else { al(c, q, () => { oval(c, x, v, 9.2, 5.2, rad(c, x - 2, v - 1.6, 0, x, v, 9.4, [0, C[0]], [0.4, C[1]], [1, C[2]])); glow(c, x, v, 22, C[1], 0.7, 15); }); for (let i = 0; i < 3; i++) { const p = fr(up(t) * 0.7 + i / 3); ring(c, x, v, 1 + p * 8, 0.6 + p * 4.4, A(C[0], Math.round((1 - p) * q * 20) / 20), 0.6); } }
    put(c, spr('rbv', 44, 62, 22, 48, brunnenVorn), x, y);
    if (st === 'full') for (let i = 0; i < 7; i++) { const p = fr(up(t) * 0.55 + i / 7), a = i * 2.4; glow(c, x + cos(a) * (10 + i * 2.6), y + sin(a) * (6 + i) - p * 22, 3, i % 2 ? '#a8fff0' : '#ffffff', q * sin(p * Math.PI)); }
    if (st === 'toxic') { for (let i = 0; i < 5; i++) { const p = fr(up(t) * 0.45 + i / 5); mist(c, x + sin(i * 2.4 + t) * 13, y - 4 - p * 16, 9 + p * 7, 6 + p * 5, i % 2 ? '#b45cf0' : '#6a24a0', 0.5 * q * sin(p * Math.PI)); } for (let i = 0; i < 4; i++) { const p = fr(up(t) * 0.8 + i / 4); oval(c, x + (h1(i, 4) - 0.5) * 13, v - p * 5, 0.8 + p * 1.6, 0.8 + p * 1.4, A('#e4b0ff', Math.round((1 - p) * q * 16) / 20)); } }
    if (st === 'charged') for (let i = 0; i < 4; i++) { const a = rnd() * TAU; bolt(c, x, v, x + cos(a) * 26, y + sin(a) * 18); }
    return 26;
  }

  // ======== Karren ========
  // Rad: eiserner Reif, dicke Felge, Speichen (fehlt = Nummern der herausgebrochenen), k = Stauchung, lücke = fehlendes Stück der Felge
  function radArt(c, x, y, r, k, dreh, fehlt = [], luecke = 0) {
    c.save(); c.translate(x, y); c.scale(k[0], k[1]); c.rotate(dreh); const a1 = TAU - luecke, bogen = (q, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.arc(0, 0, q, 0, a1); c.stroke(); c.lineCap = 'round'; };
    for (let i = 0; i < 8; i++) { const a = (i + 0.4) / 8 * TAU, l = fehlt.includes(i) ? r * (0.34 + (i % 3) * 0.12) : r * 0.86; line(c, '#2e2426', 1.9, 0, 0, cos(a) * l, sin(a) * l); line(c, i % 2 ? '#9a8a7a' : '#85756a', 1.2, 0, 0, cos(a) * l, sin(a) * l); line(c, 'rgba(232,220,200,0.55)', 0.4, -0.3, -0.3, cos(a) * l * 0.96 - 0.3, sin(a) * l * 0.96 - 0.3); }
    bogen(r * 0.9, r * 0.36, '#2e2426'); bogen(r * 0.88, r * 0.25, '#7c6c60'); bogen(r * 0.83, r * 0.07, '#b8a894'); bogen(r * 1.02, r * 0.11, '#6a4a3e'); bogen(r * 1.05, r * 0.04, '#b07858');
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.2; if (a < a1) line(c, 'rgba(40,28,30,0.7)', 0.5, cos(a) * r * 0.77, sin(a) * r * 0.77, cos(a) * r, sin(a) * r); }
    oval(c, 0, 0, r * 0.26, r * 0.26, '#2e2426'); oval(c, -0.2, -0.3, r * 0.21, r * 0.21, '#a08c7a'); oval(c, 0, 0, r * 0.09, r * 0.09, '#2a1e22'); c.restore();
  }
  // verwittertes Brett mit Maserung und zersplittertem Ende (e = 1 rechts, -1 links, 0 heil)
  function brett(c, x, y, l, h, e, seed) {
    const r = rng(seed), P = [[x, y + r() * 0.5]]; if (e >= 0 && e) P.push([x + l - 2, y], [x + l - 0.4, y + h * 0.24], [x + l - 2.4, y + h * 0.4], [x + l + 0.8, y + h * 0.62], [x + l - 1.8, y + h]); else P.push([x + l, y + r() * 0.4], [x + l, y + h]); if (e < 0) { P[0] = [x + 2, y]; P.push([x + 1.6, y + h], [x - 0.6, y + h * 0.6], [x + 2, y + h * 0.42], [x + 0.2, y + h * 0.2]); } else P.push([x, y + h]);
    trace(c, P); c.fillStyle = lin(c, 0, y, 0, y + h, [0, mix('#c4b4a0', '#a49484', r())], [0.6, mix('#8c7c6e', '#7a6a5e', r())], [1, '#54464a']); c.fill(); c.strokeStyle = 'rgba(40,28,32,0.75)'; c.lineWidth = 0.45; c.stroke(); for (let i = 0; i < 2; i++) { const v = y + h * (0.32 + i * 0.32); line(c, 'rgba(60,44,44,0.5)', 0.35, x + 2 + r() * 3, v, x + l * 0.5, v + (r() - 0.5) * 0.7, x + l - 3, v); } line(c, 'rgba(246,236,214,0.6)', 0.4, x + 1.4, y + 0.4, x + l - 2.4, y + 0.4); for (const u of [1.8, l - 2.6]) oval(c, x + u, y + h * 0.5, 0.45, 0.45, '#5a3026');
  }
  // Karren 0: Achse gebrochen, eine Ecke im Dreck, das zweite Rad liegt davor. Karren 1: umgestürzt, ein Rad ragt nach oben
  function karren(c, v) {
    oval(c, 2, 2, 20, 5.6, 'rgba(50,24,44,0.45)'); mist(c, 0, 2, 22, 7, '#4a3a2c', 0.5);
    if (!v) {
      radArt(c, 11, -8.6, 7.2, [0.8, 1], 0.3, [1, 4]); c.save(); c.translate(-13, 0); c.rotate(-0.24);
      poly(c, [2, -12, 30, -12, 28, -3, 0, -3], '#2c2024'); brett(c, 3, -14.4, 25, 3, 1, 3); for (const u of [3, 12, 20.4]) box(c, u, -16 + (u > 10 ? 2 : 0), 1.8, 8, GRAUHOLZ, 0.4);
      brett(c, 0, -3.2, 29, 3, 0, 5); brett(c, 0, -6.6, 19, 3.1, 1, 7); brett(c, 1, -10, 11, 3, 1, 9); brett(c, 22, -6.8, 7, 3.1, -1, 11);
      for (const [u, h] of [[0.6, 13], [8.6, 9], [17, 11], [26.4, 14]]) { box(c, u, -h, 2.2, h + 0.8, GRAUHOLZ, 0.5); poly(c, [u, -h + 0.2, u + 0.7, -h - 1.8, u + 1.2, -h - 0.4, u + 2.2, -h + 0.4], '#a49484'); } moos(c, 0, -3, 14, 3, 20, 5); moos(c, 1, -10.4, 9, 1.8, 10, 6); c.restore();
      radArt(c, 4.4, -5.8, 7.8, [0.88, 1], 1.1, [2, 5, 6], 0.9); line(c, '#2e2426', 2.6, -13, -1, -25, 3); line(c, '#93836f', 1.5, -13, -1.4, -25, 2.6); line(c, '#2e2426', 2.4, -11, 1.6, -18, 4.8); line(c, '#93836f', 1.3, -11, 1.2, -18, 4.4);
      radArt(c, -9, 5.4, 7, [1, 0.46], 0.5, [0, 3], 1.2); laub(c, -15, -9, 12, 9, 22, 351, EFEU, 2.8);
    } else {
      radArt(c, 6, -16, 7.4, [0.9, 0.86], 0.7, [1, 2, 6], 0.7); line(c, '#2e2426', 3, -10, -11.6, 9, -13); line(c, '#8a7a6c', 1.8, -10, -12, 9, -13.4); // Achse
      poly(c, [-16, -10, 14, -12, 17, 1, -14, 2], '#2c2024'); c.save(); c.rotate(-0.05); brett(c, -16, -11, 27, 3.4, 1, 21); brett(c, -15, -7.2, 31, 3.4, 0, 23); brett(c, -15, -3.4, 14, 3.6, 1, 25); brett(c, 5, -3.4, 12, 3.6, -1, 27); for (const u of [-13, -1, 12]) box(c, u, -11.8, 2.4, 13, GRAUHOLZ, 0.5); moos(c, -15, -11.4, 18, 3, 26, 8); moos(c, -14, -4, 12, 4, 16, 9); c.restore();
      radArt(c, -15, 4.2, 7.2, [1, 0.44], 0.2, [4, 5], 0); line(c, '#2e2426', 2.4, 15, -3, 26, 3.4); line(c, '#93836f', 1.3, 15, -3.4, 26, 3); laub(c, 4, -11, 13, 11, 26, 353, EFEU, 2.8);
    }
    for (const [x, y, l, q] of [[9, 4.6, 9, 31], [-3, 6.4, 6, 33]]) { c.save(); c.translate(x, y); c.rotate(v ? 0.2 : -0.16); brett(c, 0, 0, l, 2, 1, q); c.restore(); }
    const r = rng(12 + v); for (let i = 0; i < 26; i++) { const x = -17 + r() * 36; lf(c, x, 3 + r() * 4, 5 + r() * 6, -Math.PI / 2 + (r() - 0.5) * 0.9, 0.8, [...MOOS, '#b8a45c'][fl(r() * 5)]); }
  }

  // ======== Objekte ========
  const stufe = o => o.hp < o.maxHp * 0.62 ? 1 : 0;
  OBJ2.wall = (g, c, o, x, y) => { const st = stufe(o); put(c, spr('rm' + o.d + o.v + st, 44, 66, 22, 54, c => mauer(c, o.d, o.v, st)), x, y); return HOCH(o.d, o.v) + 6; };
  OBJ2.tower = (g, c, o, x, y, t) => {
    const st = stufe(o), hit = o.hitT != null ? t - o.hitT : 9, sw = hit < 2.4 ? Math.exp(-hit * 1.3) * sin(hit * 11) * 0.55 : sin(t * 1.1) * 0.05; put(c, spr('rt' + st, 54, 116, 27, 102, c => turm(c, st)), x, y); put(c, spr('rgl', 16, 16, 8, 2, glocke), x, y + 7 - TH - 16, 1, 1, sw); glow(c, x, y + 7 - TH - 8, 14, '#ffc060', 0.34); if (hit < 0.9) ring(c, x, y - TH - 3, 8 + hit * 26, 6 + hit * 20, A('#ffe9a0', Math.round((1 - hit / 0.9) * 14) / 20), 0.9); return 66;
  };
  OBJ2.twall = (g, c, o, x, y, t) => { const st = stufe(o); put(c, spr('rl' + o.v + st, 56, 44, 25, 30, c => liegend(c, o.v, st)), x, y, o.dir, 1); return 20; };
  OBJ2.well = brunnen;
  OBJ2.cart = (g, c, o, x, y) => { const v = x > 160 ? 1 : 0; put(c, spr('rk' + v, 66, 48, 33, 34, c => karren(c, v)), x, y); return 20; };
  K.GANZ = new Set(['wall', 'tower', 'twall', 'well']); // malen ihre Risse selbst

  // ======== Hintergrund ========
  const RASEN = ['#464c2c', '#68693a', '#8f8846', '#b2a45a', '#d2c680'], PFLASTER = { fill: ['#80706a', '#9a887a', '#b6a28c', '#d0bea2'], gap: '#4c4434', hi: '#f4e8d0', lo: '#5c4038' };
  // Torbogen am Ende der Dorfstraße, links gebrochen
  function torbogen(c, x, y) {
    oval(c, x + 6, y + 2, 34, 6, 'rgba(60,24,40,0.35)'); klotz(c, x - 27, 3, [27, 31, 31, 27], y + 3, 5, 411); klotz(c, x + 15, 3, [38, 38, 42, 38], y + 3, 5, 413);
    const r = rng(8); for (let i = 0; i < 6; i++) { const a = -0.06 - i * 0.24, w = 4.9, u = x - 0.5 + cos(a) * 18.4, v = y - 25 + sin(a) * 17; c.save(); c.translate(u, v); c.rotate(a); c.fillStyle = 'rgb(' + ramp(hexes(STEIN), 0.86 - i * 0.05 + r() * 0.12).map(Math.round) + ')'; c.beginPath(); c.roundRect(-3.6, -w / 2, 7.2, w, 0.9); c.fill(); c.strokeStyle = 'rgba(74,44,44,0.7)'; c.lineWidth = 0.5; c.stroke(); line(c, 'rgba(255,248,220,0.7)', 0.6, 3.1, -1.8, 3.1, 1.8); c.restore(); }
    laub(c, x + 14, y - 46, 14, 26, 62, 417, EFEU, 3.2); laub(c, x - 28, y - 32, 8, 26, 36, 419, EFEU, 3.2); line(c, '#3a2a30', 1, x + 13, y - 27, x + 8, y - 27); c.save(); c.translate(x + 8, y - 26); c.rotate(0.35); box(c, -2, 0, 4, 6, ['#6a6468', '#454048', '#28242c'], 0.8); poly(c, [-3, 0.4, 0, -3, 3, 0.4], '#3a3238'); c.fillStyle = '#1c181e'; c.fillRect(-1, 1.4, 2, 3.4); c.restore();
  }
  // ferne Abtei als Schattenriss
  const abtei = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(-30, 4); c.lineTo(-30, -14); c.lineTo(-26, -20); c.lineTo(-24, -14); c.lineTo(-10, -16); c.lineTo(-10, -34); c.lineTo(-6, -42); c.lineTo(-2, -36); c.lineTo(-1, -14); c.lineTo(20, -14); c.lineTo(22, -24); c.lineTo(25, -22); c.lineTo(27, 4); c.fill(); c.globalCompositeOperation = 'destination-out'; c.restore(); c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#ffe6b0'; for (const u of [-22, -15, 4, 11]) { c.beginPath(); c.moveTo(u, 2); c.lineTo(u, -6); c.quadraticCurveTo(u + 2.2, -10, u + 4.4, -6); c.lineTo(u + 4.4, 2); c.fill(); } c.beginPath(); c.roundRect(-7.4, -30, 3, 7, 1.5); c.fill(); c.restore(); };
  // Fundament: flache Steinreihe dort, wo Mauern stehen oder standen
  const fundament = (c, o) => { const r = rng(o.x * 13 + o.y), q = o.d === 'h', n = q ? 5 : 4; for (let i = 0; i < n; i++) { const x = q ? o.x - 10 + i * 5 : o.x + (r() - 0.5) * 3 - 2, y = q ? o.y + 2 + (r() - 0.5) * 1.6 : o.y - 7 + i * 5; for (const k of [0, 1]) { const u = x + (q ? r() * 1.4 : k * 5.4), v = y + (q ? k * 4 - 1.4 : r()); oval(c, u + 0.7, v + 0.9, 3, 1.9, 'rgba(60,30,40,0.4)'); oval(c, u, v, 2.7, 1.7, lin(c, u - 2, v - 1.6, u + 2, v + 1.6, [0, mix('#f0d8ac', '#c8a47c', r())], [1, '#8a6450'])); } } };
  const WILD = { 0: '#4c5c2c', 1: '#7c8438', 2: '#aca650' }, FEET = ARENAS[ID].feet.p, WEG = [], PFUETZE = [[70, 212, 9, 3.2], [154, 226, 10, 3.4], [66, 303, 9, 2.8], [206, 230, 8, 3]];
  arena(ID, (c, V, r, bk) => {
    const X0 = V.x, X1 = V.x + V.w, Y0 = V.y, Y1 = V.y + V.h, O = ARENAS[ID].obst;
    skyTo(c, V, 74, [0, '#6c7ca4'], [0.34, '#a89cb8'], [0.64, '#dcb0a0'], [1, '#f4dcb0']); glow(c, 26, 34, 130, '#ffc070', 0.3, 84); glow(c, 26, 34, 34, '#ffe9a0', 0.6); oval(c, 26, 34, 13, 13, rad(c, 22, 30, 0, 26, 34, 13, [0, '#fffdf0'], [0.7, '#fff2b8'], [1, '#ffd982']));
    for (const [x, y, s] of [[92, 4, 12], [166, -2, 15], [226, 14, 11], [-14, 2, 10]]) cloud(c, x, y, s, { P: ['#ecdcd6', '#c4aeb8', '#8c7c98'], seed: x + 70 });
    hills(c, V, 52, 30, 34, '#dcb4b0', 3, 84); abtei(c, 158, 46, 0.62, '#c08c8c'); hills(c, V, 60, 26, 22, '#cc9078', 5, 84); hills(c, V, 70, 22, 15, '#b06a48', 8, 90); mist(c, 108, 62, 190, 17, '#ffe6b8', 0.7);
    turf(c, V, RASEN, 71, { y0: 70, f: (x, y) => (inP(FEET, x, y) ? 0.05 : -0.2) - (y > 340 ? 0.1 : 0) });
    // Waldrand (die beiden Häuser mit Dach sind seit v445 weg, Wunsch des Nutzers)
    const PAL = ['gold', 'rot', 'kupfer', 'duerr']; for (let i = 0; i < 19; i++) { const x = X0 - 4 + i * 16.4 + (r() - 0.5) * 7, y = 74 + r() * 7; if (abs(x - 108) < 20) continue; const s = 0.56 + r() * 0.18, k = fl(r() * 3.4); if (i % 3 === 1) kahl(c, x, y, s * 1.5, i % 2 ? 1 : -1, '#5a4650', '#a08890'); else tree(c, x, y, s, PAL[k], i); } mist(c, 108, 78, 170, 11, '#ffe2b0', 0.5);
    // Dorfstraße, Platz und Seitenwege: ausgetretenes Pflaster auf Erde
    WEG.length = 0; const ERDE = { fill: ['#6e563e', '#866a4c', '#a0835e', '#ba9e78'], fr: ['#585e30', '#7f7c3c', '#a89e54'], edge: '#6a4428' }, weg = (p, s) => { const q = wob(dens(p, 3, true), 2, 11, s); WEG.push(q); patch(c, q, ERDE, 80 + s); };
    weg(road([[108, 80], [106, 120], [109, 160], [108, 218], [106, 270], [110, 320], [108, 380]], 17, 3), 1); weg(road([[-34, 216], [20, 212], [66, 220], [108, 218], [150, 224], [200, 230], [250, 222]], 11, 5), 2); weg(road([[34, 156], [44, 178], [84, 206]], 8, 6), 3); weg(road([[190, 156], [172, 176], [134, 206]], 8, 7), 4); weg(road([[30, 300], [62, 304], [100, 300]], 8, 8), 5); weg(ell(108, 218, 50, 35), 6);
    c.save(); trace(c, wob(dens(road([[108, 80], [106, 120], [109, 160], [108, 218], [106, 270], [110, 320], [108, 380]], 13, 3), 3, true), 2.4, 8, 4)); c.clip(); tiles(c, [[84, 78], [132, 78], [132, 378], [84, 378]], 7.4, 5.6, PFLASTER, 44, { rr: 2.2, crack: 0.05 }); c.restore();
    { const R = steps(PFLASTER.fill, 9), n = fbm(6); { const L = wob(dens(ell(108, 218, 46, 32), 3, true), 3.4, 9, 12); trace(c, L); c.fillStyle = '#5a4a38'; c.fill(); fringe(c, L, ['#585e30', '#7f7c3c', '#a89e54'], r, { len: 3.4, step: 2 }); } for (const [x, y] of [[108, 188], [108, 248]]) { oval(c, x, y, 16, 6, '#5a4a38'); for (let i = 0; i < 26; i++) { const u = x + (r() - 0.5) * 30, v = y + (r() - 0.5) * 11; oval(c, u + 0.4, v + 0.5, 2.7, 1.8, PFLASTER.lo, r()); oval(c, u, v, 2.6, 1.7, R[fl(3 + r() * 5)], r()); } moos(c, x - 15, y - 5, 30, 10, 40, y); } for (let k = 0; k < 6; k++) { const a = 15 + k * 5.6, b = a * 0.69, m = Math.round(a * 0.98); for (let i = 0; i < m; i++) { const w = (i + (k % 2) * 0.5) / m * TAU, x = 108 + cos(w) * a, y = 218 + sin(w) * b, v = cl(0.5 + (n(x / 14, y / 11) - 0.5) * 1.4 + (r() - 0.5) * 0.4); if (r() < 0.15) { if (r() < 0.5) sprig(c, x, y + 1.4, 4 + r() * 2.4, r, WILD); else moos(c, x - 2, y - 1.4, 4, 2.8, 7, i + k * 90); continue; } oval(c, x + 0.4, y + 0.5, 2.9, 1.95, PFLASTER.lo, w + 1.57); oval(c, x, y, 2.75, 1.8, R[Math.round(v * 8)], w + 1.57); oval(c, x - 0.6, y - 0.5, 1.4, 0.6, 'rgba(255,246,216,0.35)', w + 1.57); } } }
    for (let i = 0; i < 150; i++) { const y = 84 + r() * 280, x = 108 + (r() - 0.5) * 28; if (abs(y - 218) < 32) continue; if (i % 3) { moos(c, x - 3, y - 1.6, 6, 3, 9, i); if (i % 2) sprig(c, x, y + 1, 3.4 + r() * 4, r, WILD); } else if (i % 6 === 0) { oval(c, x, y, 4, 2.6, '#6a5640'); oval(c, x + 0.4, y + 0.6, 3.2, 1.8, '#7e684c'); stoneArt(c, x + 2, y + 1.6, 1.4, i, GRAU, { sh: false }); } }
    // Häuser: Böden (Dielen, Steinplatten), Fundamente
    ARENAS[ID].houses.forEach((h, i) => {
      const p = wob(dens([[h.x0 + 2, h.y0 + 3], [h.x1 - 2, h.y0 + 3], [h.x1 - 2, h.y1 - 6], [h.x0 + 2, h.y1 - 6]], 4, true), 2.6, 9, i + 3), w = h.x1 - h.x0; WEG.push(p); c.save(); trace(c, p); c.strokeStyle = 'rgba(90,56,40,0.5)'; c.lineWidth = 2.6; c.stroke(); c.clip();
      const q = rng(i + 61), loch = [[[22, 142, 11, 6.4]], [[206, 138, 10, 6]], [[14, 274, 13, 7.4], [38, 288, 7, 4]]][i]; // Löcher: eingebrochen, darunter Erde
      if (i === 1) { tiles(c, [[h.x0, h.y0], [h.x1, h.y0], [h.x1, h.y1], [h.x0, h.y1]], 11.4, 8.6, { fill: ['#7c7276', '#948886', '#aca094', '#c4b8a4'], gap: '#40382f', hi: '#ece4d4', lo: '#4a4040' }, 91, { rr: 1.2, crack: 0.55, brick: false }); for (let k = 0; k < 15; k++) { const x = h.x0 + fl(q() * 7) * 11.4, y = h.y0 + fl(q() * 7) * 8.6; c.fillStyle = '#5c4a36'; c.fillRect(x, y, 11.4, 8.6); c.fillStyle = 'rgba(30,20,24,0.4)'; c.fillRect(x, y, 11.4, 1.8); for (let j = 0; j < 7; j++) stoneArt(c, x + 1 + q() * 9, y + 2.4 + q() * 6, 0.8 + q(), j + k, GRAU, { sh: false }); } }
      else { c.fillStyle = '#4c3c2e'; c.fillRect(h.x0, h.y0, w, 70); for (let k = 0; k < 60; k++) oval(c, h.x0 + q() * w, h.y0 + q() * 64, 1 + q() * 2, 0.6 + q(), A(q() < 0.5 ? '#6a5640' : '#34281f', 0.7)); for (let y = h.y0; y < h.y1; y += 4.6) for (let x = h.x0 - q() * 14; x < h.x1;) { const l = 13 + q() * 15; if (q() > 0.26) { c.save(); c.translate(x, y); c.rotate((q() - 0.5) * 0.05); brett(c, 0, 0.3, l - 0.6, 4, q() < 0.4 ? (q() < 0.5 ? 1 : -1) : 0, fl(q() * 900)); c.restore(); } x += l; } }
      for (const [x, y, a, b] of loch) { const L = wob(dens(ell(x, y, a, b), 1.6, true), 2.6, 5, i + 9); trace(c, L); c.fillStyle = lin(c, 0, y - b, 0, y + b, [0, '#120c10'], [0.6, '#2a1f1c'], [1, '#54402c']); c.fill(); c.strokeStyle = 'rgba(214,196,170,0.55)'; c.lineWidth = 0.6; c.stroke(); for (let k = 0; k < 9; k++) stoneArt(c, x + (q() - 0.5) * a * 1.3, y + b * (0.1 + q() * 0.6), 1 + q() * 1.6, k + i, GRAU, { sh: false }); for (let k = 0; k < 9; k++) lf(c, x + (q() - 0.5) * a * 1.4, y + b * 0.8, 4 + q() * 4, -Math.PI / 2 + (q() - 0.5), 0.8, MOOS[fl(q() * 4)]); }
      for (let k = 0; k < 9; k++) { const x = h.x0 + q() * w, y = h.y0 + 6 + q() * 48; mist(c, x, y, 9 + q() * 8, 5 + q() * 4, '#5c6c30', 0.42); moos(c, x - 6, y - 3, 12, 6, 16, k + i * 20); }
      c.fillStyle = lin(c, h.x0, h.y0, h.x1, h.y1, [0, 'rgba(50,30,56,0.46)'], [0.6, 'rgba(60,50,50,0.12)'], [1, 'rgba(255,214,150,0.12)']); c.fillRect(h.x0, h.y0, w, 70); c.restore(); fringe(c, dens(p, 1.6, true), ['#5c6430', '#8a8640', '#b8ac5c'], r, { len: 5.4 });
      // eingestürztes Dach: Balken, Ziegelscherben, Unkraut zwischen den Dielen
      for (const [x, y, l, a] of [[[-4, 150, 34, -0.34], [34, 118, 26, 0.5]], [[166, 152, 34, -0.2], [188, 116, 28, 0.42]], [[-6, 292, 30, -0.5], [16, 254, 30, 0.22]]][i]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(40,20,36,0.42)'; c.fillRect(1.4, 2.6, l, 3); brett(c, 0, 0, l, 3.4, 1, l * 3 + i); line(c, '#2e2426', 0.9, l * 0.4, 0.4, l * 0.44, 3); moos(c, 2, 0, l * 0.5, 1.8, 12, l); c.restore(); }
      for (let k = 0; k < 26; k++) { const x = h.x0 + 5 + q() * (w - 10), y = h.y0 + 10 + q() * 42; c.save(); c.translate(x, y); c.rotate(q() * 6); poly(c, [-1.6, -1, 1.2, -1.4, 1.8, 0.8, -0.8, 1.3], ['#7c4038', '#9c5244', '#643632', '#b0664e'][k % 4]); line(c, 'rgba(240,200,170,0.5)', 0.3, -1.5, -1, 1.2, -1.3); c.restore(); }
      for (let k = 0; k < 13; k++) sprig(c, h.x0 + 5 + q() * (w - 10), h.y0 + 12 + q() * 44, 4 + q() * 4.4, q, { 0: '#4c5c2c', 1: '#7c8438', 2: '#b0a850' });
    });
    for (const o of O) if (o.kind === 'wall') fundament(c, o);
    // Pfützen spiegeln den Himmel: nasser Erdrand, dunkler Uferschatten oben, helle Himmelsfarbe unten
    PFUETZE.forEach(([x, y, a, b], q) => { const p = wob(dens(ell(x, y, a, b), 1.4, true), 2.2, 7, q + 1), n = wob(dens(ell(x, y, a + 2, b + 1.3), 1.4, true), 2.2, 7, q + 1); trace(c, n); c.fillStyle = 'rgba(74,44,40,0.4)'; c.fill(); c.save(); trace(c, p); c.fillStyle = lin(c, 0, y - b, 0, y + b, [0, '#4a4668'], [0.3, '#7484b4'], [0.7, '#b4b0d0'], [1, '#f2cdb4']); c.fill(); c.clip(); for (const [u, v, l] of [[-0.5, 0.1, 5], [0.1, 0.45, 6], [0.3, -0.2, 3]]) line(c, 'rgba(255,255,255,0.6)', 0.45, x + u * a, y + v * b, x + u * a + l, y + v * b - 0.2); lf(c, x + a * 0.3, y + 0.4, 2.8, 0.6, 1.1, '#e8683a'); lf(c, x - a * 0.4, y - 0.6, 2.4, 2.4, 1, '#ffd05a'); c.restore(); });
    // Sonnenflecken
    for (const [x, y, s] of [[84, 176, 30], [150, 180, 24], [26, 226, 30], [196, 246, 26], [128, 330, 30], [20, 330, 22]]) mist(c, x, y, s * 1.5, s * 0.7, '#fff0a0', 0.34);
    // Halme, Blumen, Laubteppich, kleine Trümmer
    const frei = (x, y) => !WEG.some(w => inP(w, x, y)); for (let i = 0; i < 260; i++) { const x = X0 + 8 + r() * (V.w - 16), y = 96 + r() * 262; if (frei(x, y)) sprig(c, x, y, 4 + r() * 5, r, i % 3 ? WILD : SPRIG.dry); }
    for (const [x, y, w, h, n] of [[-24, 160, 34, 40, 50], [214, 196, 30, 50, 50], [60, 92, 90, 26, 46], [-20, 304, 60, 40, 60], [160, 320, 80, 34, 60], [70, 180, 80, 70, 44], [120, 246, 60, 60, 34], [0, 108, 60, 44, 16], [160, 108, 66, 44, 16]]) for (let i = 0; i < n; i++) { const u = x + r() * w, v = y + r() * h, a = r() * TAU; lf(c, u + 0.3, v + 0.5, 2.6, a, 1, 'rgba(70,30,30,0.35)'); lf(c, u, v, 2.4 + r(), a, 1, LAUB[fl(r() * 5)]); }
    for (let i = 0; i < 40; i++) { const x = -16 + r() * 248, y = 100 + r() * 240; stoneArt(c, x, y, 0.8 + r() * 1.5, i + 3, i % 4 ? WARM : GRAU, { shc: 'rgba(60,30,40,0.35)' }); }
    torbogen(c, 108, 88);
    // Rand: Feldsteinmauer, Herbstbäume, Büsche, umgestürzte Säule
    const E = []; for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const y = 118 + i * 14.4 + (r() - 0.5) * 3, x = s < 0 ? -28 : 244; if (r() < 0.86) E.push([y, () => stoneArt(c, x + (r() - 0.5) * 3, y, 5.4 + r() * 1.8, i + s * 7 + 20, WARM, { top: i % 2 ? null : '#7c8438' })]); }
    for (const [x, y, s, k, i] of [[-34, 136, 1, 1, 0], [250, 130, 1.05, 0, 1], [-38, 196, 1.05, 2, 2], [254, 198, 1.05, 1, 0], [-34, 262, 1.12, 0, 1], [252, 268, 1.12, 2, 2], [-32, 330, 1.2, 1, 0], [250, 336, 1.2, 0, 1]]) E.push([y, () => i === 1 ? (mist(c, x + 6, y + 1, 22, 8, '#3a2430', 0.6), kahl(c, x + (x < 0 ? 7 : -7), y, s * 1.5, x < 0 ? 1 : -1, '#3c2c34', '#8e7a78')) : tree(c, x, y, s, PAL[k], i)]);
    for (let i = 0; i < 26; i++) { const s = i % 2, x = s ? 240 + r() * 14 : -38 + r() * 12, y = 112 + i * 9.6; E.push([y, () => shrub(c, x, y, 0.62 + r() * 0.34, PAL[i % 4], i)]); }
    for (let i = 0; i < 14; i++) { const x = X0 + 6 + i * 21 + (r() - 0.5) * 8; if (abs(x - 108) > 20) { const y = 352 + r() * 12, s = 0.55 + r() * 0.6; if (i % 3) E.push([y, () => shrub(c, x, y, s, ['duerr', 'kupfer', 'duerr', 'rot'][i % 4], i)]); } } E.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
    // Vordergrund: Wegweiser, Kürbisse, trockenes Gras, Äste mit Laub in den Ecken
    { const x = 142, y = 356; oval(c, x + 6, y + 1, 12, 2.6, 'rgba(50,24,40,0.4)'); c.save(); c.translate(x, y); c.rotate(0.3); box(c, -1.4, -21, 2.8, 22, GRAUHOLZ, 0.5); poly(c, [-1.4, -20.6, -0.4, -23.6, 0.4, -21.4, 1.4, -20.6], '#a49484'); c.translate(0, -16); c.rotate(0.62); brett(c, -2, -2.4, 20, 5, 1, 71); for (const [v, w] of [[-1, 9], [1, 6]]) line(c, 'rgba(60,40,40,0.45)', 0.6, 2, v, 2 + w, v); c.restore(); moos(c, x - 2, y - 8, 4, 8, 14, 3); laub(c, x - 3, y - 9, 7, 9, 14, 357); }
    for (let i = 0; i < 34; i++) { const x = X0 + i * 8.8 + r() * 4; if (x > 90 && x < 126) continue; c.save(); c.translate(x, Y1 + 5 + r() * 4); c.scale(1.2 * (i % 2 ? 1 : -1), 1.2); D.clump(c, TG[ID], i * 7 + 3); c.restore(); }
    for (const [x, y, a, b, p, q] of [[-34, -14, 40, 17, 'rot', 1], [-2, -22, 30, 10, 'kupfer', 2], [250, -14, 40, 18, 'gold', 3], [214, -22, 30, 10, 'kupfer', 4]]) D.foliage(c, [[x, y, a, b]], p, q, a * b * 0.5, 6.4);
    rays(c, V, [[-10, 16, 92, 0.1], [30, 24, 100, 0.1], [80, 14, 104, 0.08], [128, 20, 100, 0.07]], '#ffdc8a'); for (const [x, y, a] of [[40, 90, 90], [180, 92, 90], [0, 250, 60], [220, 250, 60], [108, 352, 150]]) mist(c, x, y, a, 15, '#c8bcc0', 0.3); vignette(c, V, '#2a1630', 0.56);
    if (bk < 4) vorschau(c, O); // kleines Bild der Stadionwahl: dort stehen auch die Mauern
  });
  function vorschau(c, O) { schatten(c, O.filter(o => o.kind !== 'cart')); for (const o of [...O].sort((a, b) => a.y - b.y)) { c.save(); c.translate(o.x, o.y); if (o.kind === 'wall') mauer(c, o.d, o.v, 0); else if (o.kind === 'tower') { turm(c, 0); c.translate(0, 7 - TH - 16); glocke(c); } else if (o.kind === 'well') { brunnenHinten(c); oval(c, 0, -4.4, 8.4, 4.4, '#3c6484'); brunnenVorn(c); } else if (o.kind === 'cart') karren(c, o.x > 160 ? 1 : 0); c.restore(); } }

  // ======== bewegter Teil ========
  // ein gemeinsamer Schatten für alle Mauern: Grundriss, nach rechts unten gezogen, in einem Zug gefüllt (nirgends doppelt dunkel)
  function schatten(c, L) {
    const P = c.beginPath() || c; for (const o of L) { const [a, b0, b1, h] = o.kind === 'tower' ? [14, -5, 7, 62] : o.kind === 'twall' ? [13, -6, 7, 17] : o.kind === 'well' ? [12, -6, 6, 11] : o.kind !== 'wall' ? [0, 0, 0, 0] : o.d === 'h' ? [12, -4, 5, HOCH('h', o.v) * (o.hp != null && stufe(o) && o.maxHp ? 0.7 : 1)] : [7, -9, 9, 17]; if (!a) continue; const dx = h * LX, dy = h * LY, x = o.x, y = o.y; c.moveTo(x - a, y + b1); c.lineTo(x - a, y + b0); c.lineTo(x + a, y + b0); c.lineTo(x + a + dx, y + b0 + dy); c.lineTo(x + a + dx, y + b1 + dy); c.lineTo(x - a + dx, y + b1 + dy); c.closePath(); }
    c.fillStyle = 'rgba(66,26,62,0.34)'; c.fill('nonzero');
  }
  const LI = K.LI; LI[ID] = [[26, 34, 60, '#ffd070', 0.13]];
  K.AMB[ID] = (g, c, t, V) => {
    const S = g.sim, E = S.env, R = S.rocks;
    // Krähen
    for (let i = 0; i < 4; i++) { const x = V.x - 20 + (up(t) * (13 + i * 3) + i * 80) % (V.w + 40), y = 12 + i * 8 + sin(t * 1.7 + i) * 4, f = sin(t * 8 + i * 2) * 2.4; c.strokeStyle = '#5a3048'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 4.4, y - f); c.quadraticCurveTo(x - 1.8, y - f * 0.8 - 0.8, x, y); c.quadraticCurveTo(x + 1.8, y - f * 0.8 - 0.8, x + 4.4, y - f); c.stroke(); }
    PFUETZE.forEach(([x, y], i) => { const b = sin(t * 1.3 + i * 2); if (b > 0) { line(c, A('#fffbe8', Math.round(b * 16) / 20), 0.7, x - 4 + b * 3, y - 0.6, x + b * 4, y - 0.8); glow(c, x + b * 2, y - 0.6, 5, '#fff0c0', b * 0.5); } }); { const q = fr(up(t) * 0.35), p = PFUETZE[fl(up(t) * 0.35) % 4]; ring(c, p[0] + 1, p[1], 1 + q * 5, 0.5 + q * 2, A('#ffffff', Math.round((1 - q) * 12) / 20), 0.5); }
    // Häuser: Boden leuchtet warm, solange jemand im Schutz der Mauern steht
    if (E && S.arena.houses) S.arena.houses.forEach((h, i) => { const on = S.alive().some(f => f.x > h.x0 && f.x < h.x1 && f.y > h.y0 && f.y < h.y1) && E.cover(i) > 0, k = (g._hs || (g._hs = [0, 0, 0]))[i] = cl(g._hs[i] + (on ? 0.06 : -0.04)); if (k > 0) { const x = (h.x0 + h.x1) / 2, y = (h.y0 + h.y1) / 2; glow(c, x, y, (h.x1 - h.x0) * 0.8, '#ffc860', 0.22 * k, 40); c.setLineDash([3, 3]); c.lineDashOffset = -t * 4; c.strokeStyle = A('#ffe9a8', Math.round(k * 11) / 20); c.lineWidth = 0.7; c.strokeRect(h.x0 + 6, h.y0 + 8, h.x1 - h.x0 - 12, h.y1 - h.y0 - 14); c.setLineDash([]); } });
    // Schutt, dann der gemeinsame Schatten
    if (E) for (const q of E.rub) { const k = cl((t - q.t0) / 0.28), i = fl(q.x + q.y) % 3; put(c, schutt(i), q.x, q.y + 2, (0.6 + 0.4 * k) * (q.r / 11), (0.5 + 0.5 * k) * (q.r / 11)); }
    schatten(c, R.filter(o => o.hp > 0 || o.kind === 'well'));
    for (const f of g.felled || []) if (f.o.kind === 'tower') { const q = cl((t - f.t0) / 0.8), a = q * q * q; c.fillStyle = 'rgba(66,26,62,0.34)'; c.beginPath(); c.ellipse(f.o.x + f.dir * a * 27, f.o.y + 4 + (1 - a) * 6, 15 + a * 20, 7, 0, 0, TAU); c.fill(); } // Schatten des kippenden Turms
    const W = E && E.well; if (W && W.st !== 'still') { const col = { full: '#8af0ff', toxic: '#c070ff', charged: '#ffe14d' }[W.st], k = cl(Math.min((t - W.t0) / 0.4, (W.until2 - t) / 0.5)); glow(c, W.x, W.y, 42, col, 0.34 * k, 30); c.setLineDash([3, 3.4]); c.lineDashOffset = -t * 7; ring(c, W.x, W.y, 32, 24, A(col, Math.round(k * 15) / 20), 0.9); c.setLineDash([]); }
    // Eine Krähe sitzt auf dem Torbogen und fliegt manchmal auf
    { const q = up(t) % 17, x0 = 128, y0 = 43; if (q < 12) { const d = fl(up(t) * 0.7) % 3 ? 1 : -1, n = q % 4 < 0.5 ? 1.4 : 0; c.fillStyle = '#241a28'; c.beginPath(); c.ellipse(x0, y0 - 2.6, 3.4, 2.1, -0.35 * d, 0, TAU); c.fill(); poly(c, [x0 - d * 2.4, y0 - 2.6, x0 - d * 7, y0 - 0.4, x0 - d * 2.6, y0 - 1], '#241a28'); oval(c, x0 + d * 2.8, y0 - 5 + n, 1.6, 1.5, '#241a28'); poly(c, [x0 + d * 4, y0 - 5.4 + n, x0 + d * 6.6, y0 - 4.6 + n, x0 + d * 4, y0 - 4.2 + n], '#5a5058'); oval(c, x0 + d * 3.2, y0 - 5.3 + n, 0.35, 0.35, '#f0d0a0'); line(c, '#241a28', 0.5, x0 - 0.6, y0 - 1, x0 - 0.6, y0 + 0.6); line(c, '#241a28', 0.5, x0 + 0.8, y0 - 1, x0 + 0.8, y0 + 0.6); } else if (q < 15) { const u = (q - 12) / 3, x = x0 + u * 140, y = y0 - 4 - sin(u * 1.6) * 40, f = sin(t * 18) * 4; c.fillStyle = '#241a28'; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 3, y - 1.6 - f * 0.6, x + k * 7, y - f); c.quadraticCurveTo(x + k * 3, y + 1, x, y + 1.6); c.fill(); } oval(c, x, y, 1.6, 1.4, '#241a28'); } }
    // Laub weht über den Boden
    for (let i = 0; i < (g.lite ? 5 : 11); i++) { const p = up(t) * (0.05 + h1(i, 3) * 0.04) + h1(i, 4), q = fr(p), s = fl(p), y = 110 + h1(i, s) * 230, x = V.x - 10 + q * (V.w + 20), z = abs(sin(t * 3 + i)) * 4; oval(c, x + 1, y + 1.6, 1.6, 0.6, 'rgba(66,26,62,0.3)'); lf(c, x, y - z, 3.2, t * 4 + i, 1.1, LAUB[i % 5]); }
    for (let i = 0; i < (g.lite ? 8 : 18); i++) { const x = V.x + fr(h1(i, 5) + sin(t * 0.3 + i) * 0.04) * V.w, y = 90 + h1(i, 6) * 250 + sin(t * 0.6 + i * 2) * 8, b = 0.5 + 0.45 * sin(t * 1.8 + i * 1.7); glow(c, x, y, 1.8 + h1(i, 7) * 1.4, '#ffe9a0', b); }
  };
  // Trümmer: fliegen im Bogen, prallen auf, bleiben kurz liegen
  const BRK = i => spr('rb' + i, 14, 14, 7, 7, c => stoneArt(c, 0, 3, 3.6, i * 7 + 2, i % 4 ? WARM : GRAU, { sh: false, h: 0.9 }));
  K.truemmer = (g, x, y, n, k = 1, art = '') => { const L = g.brk = (g.brk || []).filter(b => g.sim.t - b.t0 < 1.5); for (let i = 0; i < n && L.length < 90; i++) { const a = rnd() * TAU, v = (16 + rnd() * 34) * k; L.push({ x: x + (rnd() - 0.5) * 16, y: y + (rnd() - 0.5) * 7, z: 4 + rnd() * 18 * k, vx: cos(a) * v, vy: sin(a) * v * 0.5, vz: 24 + rnd() * 50 * k, s: 0.4 + rnd() * 0.8, w: (rnd() - 0.5) * 14, i: fl(rnd() * 6), art, t0: g.sim.t }); } };
  const G = 190, T1 = b => (b.vz + Math.sqrt(b.vz * b.vz + 2 * G * b.z)) / G;
  // Lichtbahnen: einmal in kleiner Auflösung gemalt, dann nur noch als ein Bild verschoben
  let BAHN = null; const bahnen = () => { if (BAHN) return BAHN; const { cv, c } = K.canvas(330, 284, 0.5); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = 12 + i * 70; c.fillStyle = lin(c, x, 0, x + 150, 280, [0, A('#ffe08a', 0)], [0.3, A('#ffe08a', 0.02)], [1, A('#ffc060', 0)]); for (let j = 0; j < 5; j++) { const e = j * 2.2; c.beginPath(); c.moveTo(x + e, 0); c.lineTo(x + 22 - e, 0); c.lineTo(x + 182 - e * 2.8, 284); c.lineTo(x + 118 + e * 2.8, 284); c.closePath(); c.fill(); } } return BAHN = cv; };
  // Lichtbahnen und Nebelfetzen liegen auf der kleinen Lichtebene (arena-hd3.js: lights), das kostet fast nichts
  K.LICHT[ID] = (g, c, t, V) => { const w = g.sim.env && g.sim.env.wx; c.globalCompositeOperation = 'lighter'; if (!w || w.k === 'sun') { c.globalAlpha = 0.8 + 0.2 * sin(t * 0.5); c.drawImage(bahnen(), -52 + sin(t * 0.14) * 10, 60, 330, 284); c.globalAlpha = 1; } for (let i = 0; i < (g.lite ? 3 : 6); i++) mist(c, V.x - 70 + (up(t) * (4 + i * 1.3) + i * 71) % (V.w + 140), 112 + i * 45, 64, 12, '#8a7c84', 0.17); c.globalCompositeOperation = 'source-over'; };
  // Splitter aus Holz (Burghof)
  const SPL = i => spr('rsp' + i, 16, 10, 8, 5, c => brett(c, -6, -1.4, 7 + i, 2.6, 1, i * 11 + 3));
  K.brkMalen = (g, c, t) => { if (g.brk) for (const b of g.brk) { const d = t - b.t0; if (d < 0 || d > 1.5) continue; const q = T1(b), v2 = b.vz * 0.35, e = 2 * v2 / G, h = d < q ? b.z + b.vz * d - G * d * d / 2 : d < q + e ? v2 * (d - q) - G * (d - q) * (d - q) / 2 : 0, m = Math.min(d, q) + Math.max(0, Math.min(d - q, e)) * 0.4, x = b.x + b.vx * m, y = b.y + b.vy * m; al(c, d > 1.1 ? (1.5 - d) / 0.4 : 1, () => { oval(c, x + 1, y + 1.4, 2.8 * b.s, 1.2 * b.s, 'rgba(66,26,62,0.3)'); put(c, b.art === 'eis' ? K.EISSPLITTER(b.i) : b.art ? (K.SPLITTER[g.sim.arenaId] || SPL)(b.i) : BRK(b.i), x, y - Math.max(0, h), b.s, b.s, b.w * m); }); } };
  K.DORF = { werk, line, ring, brett, radArt, moos }; // Bausteine für arena-burghof.js
  K.OBER[ID] = (g, c, t, V) => {
    K.brkMalen(g, c, t);
    if (g.dong) { const d = (t - g.dong.t0) / 0.9; if (d >= 0 && d < 1) for (let i = 0; i < 3; i++) { const q = d * 1.3 - i * 0.16; if (q > 0 && q < 1) { ring(c, g.dong.x, g.dong.y, g.dong.r * q, g.dong.r * 0.75 * q, A('#ffe9a0', Math.round((1 - q) * 20) / 20), 2.2 * (1 - q) + 0.5); ring(c, g.dong.x, g.dong.y - 10, g.dong.r * q * 0.8, g.dong.r * 0.6 * q, A('#ffffff', Math.round((1 - q) * 12) / 20), 0.8); } } }
    // fallendes Laub vor den Karten
    for (let i = 0; i < (g.lite ? 6 : 13); i++) { const v = 13 + h1(i, 2) * 9, p = up(t) * v / V.h + h1(i, 9), q = fr(p), s = fl(p), y = V.y - 6 + q * (V.h + 12), x = V.x + fr(h1(i, s) + q * 0.16) * V.w + sin(t * 1.6 + i * 2) * 7; al(c, Math.min(1, q * 8, (1 - q) * 6), () => lf(c, x, y, 3.4 + h1(i, 5) * 1.2, t * (1.4 + h1(i, 6)) + i, 1.3 * abs(cos(t * 2.2 + i)) + 0.3, LAUB[i % 5])); }
  };
})(typeof self !== 'undefined' ? self : this);
