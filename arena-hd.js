// HD-Arenen (ab v309): weich gemalt statt Pixelart. Hintergrund einmal in 4-facher Auflösung, Pflanzen als HD-Sprites, Leuchten als eigene Ebene.
// Grundbausteine für alle Arenen, dazu Irrlichter, Sporenregen, Regen, Nebel und Dunkelheit. Der Leuchtpilzwald selbst liegt in arena-pilz.js. arena-art.js und battle.js reichen hierher weiter, wenn eine Arena hd: true hat.
// Ideen (nichts kopiert, alles selbst gemalt): Mondblumen, Leuchtseen und Hexenringe wie im „Phosphor Forest“ von Kokoro Reflections, Riesenpilze mit
// glühenden Lamellen vor dunstigen Stämmen wie im „Mushroom Forest Background Pack“ von VGDR, getrennte Leucht-Ebene wie in „Mycelium“ von Val_DeMar (alle itch.io).
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, TAU = Math.PI * 2; let BK = 4;
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const up = t => t + 60; // für Kreisläufe (… % 1): Vor dem Kampfbeginn läuft die Zeit im Minus, und ein negativer Rest ließ die Arena abstürzen (bis v310)
  const h1 = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const col = new Map(), A = (h, a) => { const k = h + a; let v = col.get(k); if (!v) { const [r, g, b] = hex(h); col.set(k, v = 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'); if (col.size > 4000) col.clear(); } return v; };
  const mix = (a, b, f) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = q => 1 - (1 - q) * (1 - q);
  const canvas = (w, h, k) => { const cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const c = cv.getContext('2d'); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round'; return { cv, c, w, h }; };
  const grad = (g, st) => { for (const [o, c] of st) g.addColorStop(o, c); return g; };
  const lin = (c, x0, y0, x1, y1, ...st) => grad(c.createLinearGradient(x0, y0, x1, y1), st), rad = (c, x0, y0, r0, x1, y1, r1, ...st) => grad(c.createRadialGradient(x0, y0, r0, x1, y1, r1), st);
  const oval = (c, x, y, rx, ry, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); c.fill(); };

  // ---- Leuchten: ein weicher Fleck je Farbe, nur noch skaliert und addiert ----
  const GL = new Map();
  function glowCv(color, soft) {
    const k = color + (soft ? 's' : ''); let cv = GL.get(k); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = soft ? rad(c, 64, 64, 0, 64, 64, 64, [0, A(color, 0.9)], [0.35, A(color, 0.62)], [0.7, A(color, 0.2)], [1, A(color, 0)]) : rad(c, 64, 64, 0, 64, 64, 64, [0, A(color, 1)], [0.12, A(color, 0.62)], [0.35, A(color, 0.24)], [0.65, A(color, 0.07)], [1, A(color, 0)]);
    c.fillRect(0, 0, 128, 128); GL.set(k, cv); return cv;
  }
  const glow = (c, x, y, r, color, a = 1, ry = r) => { const o = c.globalAlpha, m = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = o * cl(a); c.drawImage(glowCv(color), x - r, y - ry, r * 2, ry * 2); c.globalAlpha = o; c.globalCompositeOperation = m; };
  const mist = (c, x, y, rx, ry, color, a) => { const o = c.globalAlpha; c.globalAlpha = o * cl(a); c.drawImage(glowCv(color, true), x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = o; };

  // Farnwedel: gebogene Mittelrippe mit Fiederblättchen
  function frond(c, x, y, len, ang, bend, a, b, tip) {
    const n = Math.max(7, Math.round(len * 0.85)); let px = x, py = y, an = ang; const st = len / n, pts = [];
    for (let i = 0; i <= n; i++) { pts.push([px, py, an]); px += Math.cos(an) * st; py += Math.sin(an) * st; an += bend / n * (0.5 + i / n); }
    c.lineWidth = Math.max(0.22, len * 0.022); c.strokeStyle = a; c.beginPath(); pts.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.stroke();
    for (let i = 1; i <= n; i++) { const [u, v, w] = pts[i], q = i / n, l = len * 0.3 * Math.sin(Math.PI * Math.min(1, 0.16 + q * 0.86)) + 0.3; for (const s of [-1, 1]) { const g = w + s * (1.12 - q * 0.42); c.fillStyle = q > 0.72 && tip ? mix(b, tip, (q - 0.72) * 3) : s < 0 ? mix(a, b, 0.35 + q * 0.65) : mix(a, b, q * 0.62); const ex = u + Math.cos(g) * l, ey = v + Math.sin(g) * l, nx = -Math.sin(g) * l * 0.2, ny = Math.cos(g) * l * 0.2, mx = (u + ex) / 2, my = (v + ey) / 2; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(mx + nx, my + ny, ex, ey); c.quadraticCurveTo(mx - nx, my - ny, u, v); c.fill(); } }
  }
  function fern(c, x, y, s, seed, a = '#0f4a48', b = '#3ab08a', tip = '#a4ffd8') { const r = rng(seed); for (let k = 0; k < 9; k++) { const u = [-1, 1, -0.75, 0.75, -0.5, 0.5, -0.25, 0.25, 0][k], q = 0.78 + k * 0.0275; frond(c, x + u * s * 0.12, y, s * (0.82 + r() * 0.3), -Math.PI / 2 + u * 1.15, u * 1.35 + (r() - 0.5) * 0.3, mix('#061c26', a, q), mix(a, b, q), tip); } }
  // großes Blatt mit leuchtenden Adern
  function leaf(c, x, y, len, ang, wd, a, b, vein) {
    c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.2, -wd, len * 0.7, -wd * 0.9, len, 0); c.bezierCurveTo(len * 0.7, wd * 0.9, len * 0.2, wd, 0, 0); c.closePath(); c.fillStyle = lin(c, 0, -wd, 0, wd, [0, b], [0.49, mix(a, b, 0.6)], [0.51, a], [1, mix(a, '#04121c', 0.4)]); c.fill(); c.clip();
    c.strokeStyle = vein; c.lineWidth = Math.max(0.2, len * 0.02); c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke(); c.lineWidth *= 0.55; for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { const u = i / 7 * len * 0.92; c.beginPath(); c.moveTo(u, 0); c.quadraticCurveTo(u + len * 0.08, s * wd * 0.35, u + len * 0.16, s * wd * 0.85); c.stroke(); } c.restore();
  }
  const blades = (c, x, y, s, r, cols, n = 5) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1 || 1) - 0.5) * 2, h = s * (0.7 + r() * 0.6); c.strokeStyle = cols[Math.floor(r() * cols.length)]; c.lineWidth = 0.32 + r() * 0.3; c.beginPath(); c.moveTo(x + u * s * 0.28, y); c.quadraticCurveTo(x + u * s * 0.34, y - h * 0.6, x + u * s * (0.55 + r() * 0.35), y - h); c.stroke(); } };

  // ======== HD-Sprites: einmal gemalt (in der Auflösung des Kampfbilds), dann nur noch kopiert ========
  const SPR = new Map(); let SK = BK;
  function spr(key, w, h, ox, oy, fn) { const k = key + '|' + SK; let q = SPR.get(k); if (q) return q; const { cv, c } = canvas(w, h, SK); c.translate(ox, oy); fn(c); q = { cv, w, h, ox, oy }; SPR.set(k, q); return q; }
  const put = (c, q, x, y, sx = 1, sy = 1, rot = 0) => { if (sx === 1 && sy === 1 && !rot) { c.drawImage(q.cv, x - q.ox, y - q.oy, q.w, q.h); return; } c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); c.drawImage(q.cv, -q.ox, -q.oy, q.w, q.h); c.restore(); };
  const al = (c, v, fn) => { const o = c.globalAlpha; c.globalAlpha = o * cl(v); fn(); c.globalAlpha = o; };
  const shadow = (c, x, y, rx, ry, a = 0.5) => mist(c, x, y, rx * 1.35, ry * 1.5, '#020814', a);
  const begin = g => { SK = g.S || BK; g.ctx.imageSmoothingEnabled = true; g.ctx.imageSmoothingQuality = 'low'; /* Sprites liegen schon in Bildschirmauflösung vor */ g.ctx.lineCap = 'round'; g.ctx.lineJoin = 'round'; };
  const smooth = (g, fn) => { begin(g); try { return fn(g.ctx); } finally { g.ctx.imageSmoothingEnabled = false; g.ctx.lineCap = 'butt'; g.ctx.lineJoin = 'miter'; } };

  // weiche Flamme
  const flameSpr = i => spr('fl' + i, 20, 26, 10, 23, c => { const T = [[-3.6, 11, 1.6, 20, 5, 9], [-2.4, 8, -2.2, 21, 4.6, 13], [-5, 13, 0.6, 18, 3.6, 11]][i]; glow(c, 0, -7, 10, '#ff7a1c', 0.5, 11); for (const [k, u, a, b] of [[1, 6, '#ff3d12', '#ff7a1c'], [0.7, 4.2, '#ff8a1c', '#ffc23a'], [0.42, 2.7, '#ffd84a', '#ffffff']]) { const [x0, y0, x1, y1, x2, y2] = T.map(v => v * k); c.fillStyle = lin(c, 0, 1, 0, -y1, [0, b], [0.45, a], [1, A(a, 0.35)]); c.beginPath(); c.moveTo(0, 1.2 * k); c.bezierCurveTo(-u, 1, -u * 1.25, -y0 * 0.45, x0 * 1.2, -y0); c.quadraticCurveTo(x0 * 0.4, -y0 * 0.8, x0 * 0.45, -y0 * 0.62); c.quadraticCurveTo(x1 - 2.4 * k, -y1 * 0.72, x1, -y1); c.quadraticCurveTo(x1 + 2.6 * k, -y1 * 0.7, x2 * 0.52, -y2 * 0.7); c.quadraticCurveTo(x2 * 0.7, -y2 * 0.9, x2 * 1.15, -y2 * 1.05); c.bezierCurveTo(u * 1.3, -y2 * 0.4, u, 1, 0, 1.2 * k); c.fill(); } });
  const flame = (c, x, y, h, t) => { const i = Math.floor(up(t) * 11) % 3, k = h / 18; put(c, flameSpr(i), x, y, (Math.floor(up(t) * 7) % 2 ? 1 : -1) * k, k * (0.9 + 0.18 * Math.sin(t * 17))); };

  function bolt(c, x0, y0, x1, y1) { const n = 5, p = [[x0, y0]]; for (let i = 1; i < n; i++) p.push([x0 + (x1 - x0) * i / n + (Math.random() - 0.5) * 6, y0 + (y1 - y0) * i / n + (Math.random() - 0.5) * 4]); p.push([x1, y1]); for (const [w, k] of [[2, 'rgba(255,210,60,0.45)'], [0.7, '#fffbe0']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); } }

  const grassOver = (g, x, yb, w, t, seed) => root.ArenaHD3.grassOver(g, x, yb, w, t, seed);

  // ======== Objekte ========
  const LEUCHT = new Set(['gshroom', 'puff', 'snapper', 'hollow', 'tree']); // bei Dunkelheit etwas heller
  const crack = (c, x, y) => { c.strokeStyle = 'rgba(255,246,220,0.9)'; c.lineWidth = 0.6; for (const p of [[[-5, -3], [-2, -6], [-3, -9], [1, -12]], [[4, -16], [2, -19], [5, -22]], [[-2, -14], [-5, -17]]]) { c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b)); c.stroke(); } };
  function object(g, o, t) {
    const fn = OBJ2[o.kind]; if (!fn) return false;
    const hit = o.hitT != null && t - o.hitT < 0.15, x = o.x + (hit ? Math.sin(t * 80) * 1.4 : 0), y = o.y;
    return smooth(g, c => {
      const h = fn(g, c, o, x, y, t); if (o.hp > 0 && o.hp < o.maxHp * 0.55 && o.kind !== 'puff' && o.kind !== 'snapper' && !kit.GANZ.has(o.kind) && !kit.GANZ.has(g.sim.arenaId)) crack(c, x, y);
      if (o.burn && t - o.burn < 6) { for (const [a, b, s, p] of [[-6, -1, 13, 0], [6, -2, 14, 2], [0, 1, 17, 4], [-3, -h * 0.4, 13, 6], [4, -h * 0.55, 12, 8]]) flame(c, x + a, y + b, s, t + p); }
      if (hit) glow(c, x, y - h * 0.45, h * 0.7, '#ffffff', 0.5); return true;
    });
  }

  // ======== belebte Kulisse, Flächen, Warnkreise (unter den Karten) ========
  // Große, weiche Lichter kommen erst auf eine kleine Fläche (1 Bildpunkt je Spielpixel) und dann mit einem einzigen Zug aufs Bild: gleiches Aussehen, viel weniger Arbeit fürs Handy
  function lightLayer(g, V, fn) { const cv = g._glow || (g._glow = Object.assign(document.createElement('canvas'), { width: V.w, height: V.h })), c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, V.w, V.h); c.setTransform(1, 0, 0, 1, -V.x, -V.y); fn(c); g.ctx.globalCompositeOperation = 'lighter'; g.ctx.drawImage(cv, V.x, V.y, V.w, V.h); g.ctx.globalCompositeOperation = 'source-over'; }
  // ruckelt es dauerhaft (unter 24 Bilder pro Sekunde), bewegt sich weniger
  function tick(g) { const n = performance.now(), d = n - (g._last || n); g._last = n; if (d > 0 && d < 400) { g._avg = (g._avg || 16) * 0.97 + d * 0.03; if (g._avg > (g.opts && g.opts.idle ? 62 : 42)) g.lite = true; } }
  // ======== über den Karten: fallende Sporen, Irrlichter, Wetter ========
  function over(g, t) {
    const E = g.sim.env; if (!E.danger.length && !E.wisps.length) return;
    smooth(g, c => {
      for (const d of E.danger) if (d.kind === 'spore') { const q = cl((t - d.t0) / (d.t1 - d.t0)), y = d.y - 150 * (1 - q * q) - 3, x = d.x + Math.sin(q * 7 + d.x) * 7 * (1 - q); for (let i = 5; i > 0; i--) glow(c, x + Math.sin((q - i * 0.03) * 7 + d.x) * 2, y - i * 5, 8 - i, '#ff9cf0', 0.5 - i * 0.07); glow(c, x, y, 13, '#ff7ae0', 0.9); oval(c, x, y, 3.4, 3.4, rad(c, x - 1, y - 1, 0, x, y, 3.6, [0, '#ffffff'], [0.5, '#ffc4f0'], [1, '#c04ac0'])); }
      for (const w of E.wisps) { const k = cl(Math.min((t - w.t0) / 0.6, (w.until - t) / 0.8)); for (let i = 9; i >= 0; i--) { const p = AR.wispAt(w, t - i * 0.05); glow(c, p.x, p.y - 13, 9 - i * 0.7, i % 2 ? '#8affc8' : '#9ad8ff', k * (0.55 - i * 0.05)); } const p = AR.wispAt(w, t), y = p.y - 13 + Math.sin(t * 5 + w.ph) * 1.4; shadow(c, p.x, p.y + 1, 6, 2.4, 0.5 * k); glow(c, p.x, y, 19, '#8affe0', 0.7 * k); al(c, k, () => oval(c, p.x, y, 2.7, 2.7, '#ffffff')); }
    });
  }
  // Rückgabe true = hier gemalt; andere Wetterarten malt arena-art.js
  function weather(g, w, t, V) {
    const k = cl(Math.min((t - w.t0) / 0.8, (w.until - t) / 0.8)); if (!['rain', 'fog', 'dark'].includes(w.k)) return false; if (k <= 0) return true;
    smooth(g, c => {
      if (w.k === 'rain') { c.fillStyle = A('#0a2248', 0.24 * k); c.fillRect(V.x, V.y, V.w, V.h); c.strokeStyle = A('#cfeaff', 0.62 * k); c.lineWidth = 0.55; c.beginPath(); for (let i = 0; i < 110; i++) { const y = V.y + (h1(i, 92) * V.h + up(t) * 330) % V.h, x = V.x + (h1(i, 91) * V.w - y * 0.18 + 200 + V.w) % V.w; c.moveTo(x, y); c.lineTo(x - 1.6, y + 8); } c.stroke(); c.lineWidth = 0.35; for (let i = 0; i < 16; i++) { const q = (up(t) * 2.4 + h1(i, 5)) % 1, s = Math.floor(t * 2.4 + h1(i, 5)); c.strokeStyle = A('#d8f4ff', Math.round((1 - q) * 60 * k) / 100); c.beginPath(); c.ellipse(V.x + h1(i, s) * V.w, V.y + V.h * 0.32 + h1(s, i) * V.h * 0.62, 1 + q * 4.5, 0.6 + q * 2, 0, 0, TAU); c.stroke(); } }
      else if (w.k === 'fog') { c.fillStyle = A('#9ad0d0', 0.12 * k); c.fillRect(V.x, V.y, V.w, V.h); for (let i = 0; i < 12; i++) mist(c, V.x - 80 + (i * 47 + up(t) * (6 + i * 1.6)) % (V.w + 160), 74 + i * 22, 84, 24, i % 2 ? '#c4ecea' : '#a4c8dc', 0.26 * k); }
      else { // Dunkelheit: Lichtkegel um jede Karte, auch Pilze und Blumen leuchten hindurch
        const cv = g._dark || (g._dark = Object.assign(document.createElement('canvas'), { width: V.w, height: V.h })), d = cv.getContext('2d'), hole = glowCv('#ffffff', true), E = g.sim.env; d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, V.w, V.h); d.fillStyle = '#02040e'; d.fillRect(0, 0, V.w, V.h); d.globalCompositeOperation = 'destination-out';
        const cut = (x, y, r, a) => { d.globalAlpha = a; d.drawImage(hole, x - V.x - r, y - V.y - r * 0.85, r * 2, r * 1.7); }; for (const f of g.sim.alive()) { cut(f.x, f.y - 12, 58 + Math.sin(t * 5 + f.x), 1); cut(f.x, f.y - 12, 44, 1); } for (const l of kit.LI[g.sim.arenaId] || []) cut(l[0], l[1], Math.min(44, l[2] * 1.1), 0.6); for (const o of g.sim.rocks) if (o.hp > 0) cut(o.x, o.y - 12, 32, LEUCHT.has(o.kind) ? 0.6 : 0.4); for (const m of E.moon) if (m.st === 'open') cut(m.x, m.y, 46, 0.9); for (const p of E.pads) cut(p.x, p.y, 24, 0.5); for (const h of E.haz) cut(h.x, h.y, h.rx * 1.3, 0.55); for (const q of E.wisps) { const p = AR.wispAt(q, t); cut(p.x, p.y - 12, 34, 0.9); }
        al(c, 0.74 * k, () => c.drawImage(cv, V.x, V.y, V.w, V.h)); }
    });
    return true;
  }

  // Hintergrund genau in der Auflösung des Kampfbilds, damit er je Bild nur kopiert wird
  let FIT = null; const fit = (bg, V, S) => { if (bg.width === V.w * S) return bg; if (FIT && FIT.bg === bg && FIT.S === S) return FIT.cv; const cv = document.createElement('canvas'); cv.width = V.w * S; cv.height = V.h * S; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(bg, 0, 0, cv.width, cv.height); FIT = { bg, S, cv }; return cv; };

  // Bausteine für arena-hd2.js (alle übrigen Arenen). PAINT, OBJ2 usw. füllt diese Datei
  const PAINT = {}, OBJ2 = {};
  const kit = { TAU, rng, up, h1, hex, A, mix, cl, ease, canvas, lin, rad, oval, glow, glowCv, mist, leaf, blades, fern, spr, put, al, shadow, smooth, flame, bolt, crack, PAINT, OBJ2, lightLayer, tick, LI: {}, AMB: {}, OBER: {}, WARM: {}, LICHT: {}, HAZ: {}, SCHALTER: {}, TORE: {}, UFER: {}, KLAPPE: {}, FLUT: {}, GEYS: {}, SCHOLLE: {}, EINSCHLAG: {}, FX: {}, SPLITTER: {}, GANZ: new Set() }; // AMB, OBER: belebte Kulisse unter und über den Karten je Arena; LICHT: Zusätzliches auf der Lichtebene; HAZ: eigene Flächen (Pech); SCHALTER: eigener Schalter; FLUT, GEYS: eigene Flut, eigene Geysire (quelle, strahl); SCHOLLE: eigene treibende Scholle; EINSCHLAG: eigene fallende Brocken, true = gemalt; GANZ: Objekte, die ihre Risse selbst malen
  // small: kleine Vorschau (Arenawahl), in geringerer Auflösung gemalt
  const bg = (id, small) => { const o = BK; BK = small ? 1.6 : 4; try { return PAINT[id] ? PAINT[id](ARENAS[id].view || { x: 0, y: 0, w: 216, h: 288 }, BK) : null; } finally { BK = o; } };
  root.ArenaHD = { bg, fit, over, object, weather, grassOver, glow, kit };
})(typeof self !== 'undefined' ? self : this);
