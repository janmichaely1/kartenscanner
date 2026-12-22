// Arenen zeichnen: Hintergründe (einmal gemalt), Flächen und Objekte (als Sprite zwischengespeichert), Animationen und Effekte der Umgebung.
// Wird von battle.js (Arena) benutzt; g = Arena-Zeichner mit R, disc, ringPx, linePx, boltPx, part, burst, num.
(function (root) {
  const AR = root.Arenas, { ARENAS, inShape, inHaz, growShape, shapeCenter } = AR;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const nz = (x, y, s) => (Math.sin(x / s + Math.sin(y / (s * 1.7))) + Math.sin(y / (s * 0.8) - x / (s * 2.3)) + Math.sin((x + y) / (s * 1.3))) / 3;
  const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const pick = (v, b, cols) => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(v * cols.length + (b - 0.5) * 0.9)))];
  const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
  // Farbtafeln: aus Hex-Texten einmal umgerechnet (wird je Bildpunkt gebraucht, darum schneller Schlüssel)
  const PALS = new Map(), ONE = new Map();
  const C = (...a) => { const m = PALS.get(a[0]); if (m) for (const e of m) if (e.n === a.length && e.b === a[1] && e.z === a[a.length - 1]) return e.v; const e = { n: a.length, b: a[1], z: a[a.length - 1], v: a.map(hex) }; if (m) m.push(e); else PALS.set(a[0], [e]); return e.v; };
  const c1 = s => { let v = ONE.get(s); if (!v) ONE.set(s, v = hex(s)); return v; };

  // ---- Leinwand in Weltkoordinaten: set für Einzelpixel, danach R / blob mit fillRect ----
  function kit(V) {
    const cv = document.createElement('canvas'); cv.width = V.w; cv.height = V.h;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(V.w, V.h), px = im.data;
    const K = { cv, ctx, V,
      set(x, y, c) { const q = ((y - V.y) * V.w + x - V.x) * 4; px[q] = c[0]; px[q + 1] = c[1]; px[q + 2] = c[2]; px[q + 3] = 255; },
      each(fn) { for (let y = V.y; y < V.y + V.h; y++) for (let x = V.x; x < V.x + V.w; x++) { const c = fn(x, y, bay(x, y), hash(x, y)); if (c) K.set(x, y, c); } ctx.putImageData(im, 0, 0); ctx.translate(-V.x, -V.y); },
      R(c, x, y, w = 1, h = 1) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); },
      blob(x, y, r, c, ry = r) { ctx.fillStyle = c; for (let j = -Math.ceil(ry); j <= ry; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); if (w > 0 || Math.abs(j) < ry) ctx.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } },
      a(v, fn) { const o = ctx.globalAlpha; ctx.globalAlpha = o * v; fn(); ctx.globalAlpha = o; },
      glow(x, y, r, c, s = 0.06) { ctx.globalCompositeOperation = 'lighter'; for (let k = r; k > 0; k -= Math.max(1, r / 7)) { ctx.globalAlpha = s; K.blob(x, y, k, c, k * 0.8); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; },
      shade(x, y, rx, ry, v = 0.35, c = '#000000') { ctx.globalAlpha = v * 0.6; K.blob(x, y, rx, c, ry); ctx.globalAlpha = v * 0.6; K.blob(x, y, rx * 0.75, c, ry * 0.75); ctx.globalAlpha = 1; },
      line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) K.R(c, x0 + (x1 - x0) * i / n - (w >> 1), y0 + (y1 - y0) * i / n - (w >> 1), w, w); } };
    return K;
  }
  // Abstand eines Punktes zum Rand der Form (innen positiv), für Schatten an Kanten
  const edgeDist = (sh, x, y) => {
    if (sh.e) { const [cx, cy, rx, ry] = sh.e, q = Math.hypot((x - cx) / rx, (y - cy) / ry); return (1 - q) * Math.min(rx, ry); }
    let m = 1e9; for (let i = 0, j = sh.p.length - 1; i < sh.p.length; j = i++) { const [ax, ay] = sh.p[j], [bx, by] = sh.p[i], vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy))); m = Math.min(m, Math.hypot(x - ax - vx * u, y - ay - vy * u)); }
    return inShape(sh, x, y) ? m : -m;
  };
  const sky = (y, y0, y1, b, cols) => { const v = Math.max(0, Math.min(cols.length - 1.001, (y - y0) / (y1 - y0) * (cols.length - 1))), i = Math.floor(v); return v - i > b ? cols[i + 1] : cols[i]; };
  // Wiederkehrende Dekoration
  const D = {
    rock(K, x, y, r, a = '#4a4a54', b = '#6a6a76', c = '#8e8e9c', top) { K.shade(x + 1, y + r * 0.45, r * 1.15, r * 0.45); K.blob(x, y, r, a, r * 0.72); K.blob(x - r * 0.12, y - r * 0.12, r * 0.86, b, r * 0.58); K.blob(x - r * 0.3, y - r * 0.32, r * 0.45, c, r * 0.25); if (top) K.blob(x - r * 0.2, y - r * 0.42, r * 0.7, top, r * 0.22); K.R(a, x + r * 0.2, y - r * 0.1, 1, Math.max(1, r * 0.3)); K.R(a, x + r * 0.35, y + r * 0.12, Math.max(1, r * 0.3), 1); },
    pine(K, x, y, h, col, snow) { K.shade(x, y + 1, h * 0.3, 3, 0.3); K.R('#3a2a2a', x - 1, y - 2, 2, 4); for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((j % 6 + j * 0.42) * 0.85)); K.R(col, x - w, y - h + j, w * 2 + 1, 1); K.R('#0b1c22', x + Math.ceil(w * 0.35), y - h + j, Math.max(0, w - Math.ceil(w * 0.35) + 1), 1); if (snow && j % 6 < 2 && j > 1) K.R(j % 6 ? '#dce8f6' : snow, x - w, y - h + j, Math.round(w * 1.5) + 1, 1); } if (snow) K.R(snow, x, y - h, 1, 2); },
    tree(K, x, y, s, P = ['#123a18', '#1e5a26', '#2a7a30', '#3a9a3a', '#5ab84a']) { K.shade(x, y + s, s * 0.95, 3.5); K.R('#3a2410', x - 2, y + s - 5, 5, 7); K.R('#6a4424', x - 1, y + s - 5, 2, 6); K.blob(x, y, s + 1, P[0], s); K.blob(x, y, s, P[1], s - 1); K.blob(x - 1, y - 1, s - 2, P[2], s - 3); K.blob(x - 3, y - 3, s * 0.5, P[3], s * 0.4); for (let i = 0; i < s; i++) { const a = hash(i, x + y) * 6.3, r = hash(i, y - x) * s * 0.8; K.R(i % 3 ? P[1] : P[4], x + Math.cos(a) * r - 1, y + Math.sin(a) * r * 0.85 - 1, 2, 1); } K.R(P[4], x - s * 0.5, y - s * 0.55, 3, 1); K.R(P[4], x - s * 0.25, y - s * 0.7, 2, 1); },
    fern(K, x, y, s, a = '#3a8a30', b = '#2a6e28') { for (let k = -3; k <= 3; k++) for (let j = 0; j < 8 * s; j++) K.R(j % 2 ? a : b, x + k * j * 0.42, y - j * (1.05 - Math.abs(k) * 0.18) + j * j * 0.03 * Math.abs(k), 1, 1); },
    shard(K, x, y, h, w, c, l, d) { for (let j = 0; j < h; j++) { const q = Math.min(1, (h - j) / (h * 0.35)), ww = Math.max(1, Math.round(w * q)); K.R(d, x - (ww >> 1), y - j, ww, 1); K.R(c, x - (ww >> 1), y - j, Math.max(1, Math.round(ww * 0.65)), 1); K.R(l, x - (ww >> 1), y - j, 1, 1); } K.R('#ffffff', x - (w >> 2), y - h + Math.round(h * 0.3), 1, 2); },
    cluster(K, x, y, c, l, d, g) { K.glow(x, y - 8, 17, g, 0.05); K.shade(x, y + 1, 9, 3); for (const [dx, h, w] of [[-6, 9, 3], [5, 11, 4], [0, 17, 5], [-3, 6, 3], [8, 6, 3]]) D.shard(K, x + dx, y + (dx ? 1 : 0), h, w, c, l, d); },
    flower(K, x, y, c, s = '#2a7a2a') { K.R(s, x, y + 1, 1, 2); K.R(c, x - 1, y, 3, 1); K.R(c, x, y - 1, 1, 3); K.R('#ffe08a', x, y, 1, 1); },
    mush(K, x, y, c = '#d83a3a') { K.R('#f4ecd8', x, y, 2, 3); K.blob(x + 0.5, y - 1, 3, c, 2); K.R('#ffffff', x - 1, y - 2, 1, 1); K.R('#ffffff', x + 2, y - 1, 1, 1); },
    cloud(K, x, y, r, sh = '#b8cce8', mid = '#eef6ff', hi = '#ffffff') { K.blob(x, y + r * 0.35, r * 1.1, sh, r * 0.45); for (const [dx, dy, f] of [[-r * 0.7, 0, 0.6], [0, -r * 0.25, 0.8], [r * 0.7, 0, 0.6], [r * 0.3, -r * 0.4, 0.5]]) K.blob(x + dx, y + dy, r * f, mid, r * f * 0.75); K.blob(x - r * 0.2, y - r * 0.35, r * 0.4, hi, r * 0.3); },
    grassTuft(K, x, y, a, b) { K.R(a, x, y, 1, 2); K.R(a, x + 2, y, 1, 2); K.R(b, x + 1, y - 1, 1, 2); },
    skull(K, x, y, c = '#d8d4c8', d = '#2a2420') { K.blob(x, y, 4, c, 3); K.R(c, x - 2, y + 2, 5, 2); K.R(d, x - 2, y - 1, 2, 2); K.R(d, x + 1, y - 1, 2, 2); K.R(d, x, y + 2, 1, 2); }
  };

  const PAINT = {
    // Steinring: gleiche Größe und gleiche Maße wie immer (Ring 106×100 um 108/182), nur feiner gemalt: Tribünen, Tor, Banner, Steinmosaik
    classic(V) {
      const K = kit(V), CX = 108, CY = 182, SKY = C('#070718', '#100e2c', '#1b1540', '#2c1f56'), T = C('#241f38', '#2b2542', '#332c4d', '#3d355a', '#484068');
      K.each((x, y, b, h) => {
        const mer = y >= 20 && y < 27 && (x % 14) >= 8;
        if (y < 20 || mer) { let c = sky(y, 0, 27, b, SKY); const dm = Math.hypot(x - 132, y - 9); if (dm < 22) c = mix(c, c1('#6a5aa0'), (1 - dm / 22) * 0.5); return h > 0.995 ? c1('#e8e4ff') : h > 0.988 ? c1('#8a84c0') : c; }
        if (y < 64) {
          const yy = y - 20, row = Math.floor(yy / 7), off = (row & 1) * 7, bx = (x + off) % 14, w = hash(Math.floor((x + off) / 14), row); if (y < 23) return c1('#8a80aa'); if (y < 25) return c1('#6a618a');
          let c = yy % 7 === 6 || bx === 13 ? c1('#1e1a30') : pick(0.34 + w * 0.34 + 0.12 * nz(x, y, 6) + (bx === 0 || yy % 7 === 0 ? 0.18 : 0), b, C('#2e2844', '#38314f', '#433b5c', '#4f466a', '#5c527a')); if (w > 0.93 && nz(x, y, 4) > 0) c = mix(c, c1('#3e6a44'), 0.6); return y > 58 ? mix(c, c1('#0c0a16'), (y - 58) * 0.11) : c;
        }
        const dx = (x - CX) / 106, dy = (y - CY) / 100, d = dx * dx + dy * dy;
        if (d > 1) { const n = nz(x, y, 7); let c = pick(0.42 + 0.34 * n - (y < 74 ? 0.25 : 0), b, C('#12101a', '#1a1624', '#221d2e', '#2c2638')); if (n > 0.35 && h > 0.6) c = h > 0.85 ? c1('#3a5a3e') : c1('#26402c'); if (h > 0.99) c = c1('#4a4258'); return c; }
        if (d > 0.86) { const a = Math.atan2(dy, dx), seg = ((a + Math.PI) / (Math.PI * 2) * 40) % 1, jt = seg < 0.05; if (d > 0.965) return dy > 0 ? c1('#1c182a') : c1('#2c2640'); if (jt) return c1('#262038'); const lt = d < 0.885 ? 0.22 : d > 0.94 ? -0.2 : 0; let c = pick((dy < 0 ? 0.62 : 0.44) + lt + 0.14 * nz(x, y, 4) + (hash(Math.floor((a + Math.PI) / (Math.PI * 2) * 40), 3) - 0.5) * 0.25, b, C('#3a3352', '#484066', '#585078', '#6a618c', '#7e74a2')); if (Math.floor((a + Math.PI) / (Math.PI * 2) * 40) % 5 === 0 && d > 0.905 && d < 0.935 && seg > 0.35 && seg < 0.65) c = c1('#d8a83a'); return c; }
        const rd = ((x - CX) / 44) ** 2 + ((y - CY) / 40) ** 2, a = Math.atan2((y - CY) * 1.1, x - CX); if (rd > 0.8 && rd < 1) return rd > 0.96 || rd < 0.84 ? c1('#5a4e8e') : c1('#40366a');
        if (rd <= 0.8) { const q = Math.floor((a + Math.PI) / (Math.PI / 8)), star = Math.abs(((a + Math.PI) / (Math.PI / 4)) % 1 - 0.5) * 2, sr = Math.sqrt(rd); if (sr < 0.2 + 0.5 * star * star) return pick(0.5 + 0.3 * nz(x, y, 4) + (q & 1 ? 0.18 : -0.1), b, C('#463c74', '#54488a', '#6558a2')); if (sr > 0.8) return c1('#322a50'); return pick(0.4 + 0.25 * nz(x, y, 5) + (q & 1 ? 0.12 : 0), b, C('#2a2442', '#332c50', '#3c345e')); }
        const ty = Math.floor((y - CY + 400) / 10), o = (ty & 1) * 6, tx = Math.floor((x - CX + 400 + o) / 13), ex = (x - CX + 400 + o) % 13, ey = (y - CY + 400) % 10, w = hash(tx, ty); let c = pick(0.4 + (w - 0.5) * 0.42 + 0.16 * nz(x, y, 8) - (d > 0.74 ? (d - 0.74) * 1.6 : 0), b, T); if (ex === 0 || ey === 0) c = c1('#1c182c'); else if (ex === 1 || ey === 1) c = mix(c, c1('#a89ad8'), 0.13); else if (ex === 12 || ey === 9) c = mix(c, c1('#000000'), 0.16); if (w > 0.92 && Math.abs(nz(x * 1.3, y, 5)) < 0.09) c = c1('#161224'); if (d > 0.7 && nz(x + 40, y, 6) > 0.5 && h > 0.35) c = h > 0.75 ? c1('#4a7a4e') : c1('#2e5236'); return c;
      });
      const { R, blob } = K;
      K.glow(132, 9, 11, '#c8b8ff', 0.05); blob(132, 9, 5.4, '#f2ecc0', 5.4); R('#d6cf9c', 129, 7, 2, 2); R('#d6cf9c', 134, 11, 2, 1); R('#d6cf9c', 133, 5); 
      for (const [x, w] of [[16, 32], [168, 32]]) { R('#0c0a16', x, 33, w, 22); R('#6a618a', x - 1, 32, w + 2, 2); R('#4a4268', x - 1, 54, w + 2, 4); R('#8a80aa', x - 1, 54, w + 2, 1); for (let i = 0; i < 4; i++) { R('#3a3352', x + 3 + i * 8, 34, 2, 20); } } // Tribünen (Zuschauer bewegen sich, siehe AMB.classic)
      R('#14101f', 90, 30, 36, 34); blob(108, 34, 18, '#14101f', 9); for (let i = 0; i < 20; i++) { const a = Math.PI + i / 19 * Math.PI; R(i & 1 ? '#8a80aa' : '#6a618a', 108 + Math.cos(a) * 19 - 1, 35 + Math.sin(a) * 10 - 1, 4, 3); } for (const x of [87, 125]) { R('#6a618a', x, 35, 4, 29); R('#8a80aa', x, 35, 1, 29); } for (let x = 92; x < 126; x += 5) { R('#4a4860', x, 28, 2, 34); R('#8a88a8', x, 28, 1, 34); } for (const y of [36, 46, 56]) R('#5a5874', 90, y, 36, 2); R('#d8a83a', 104, 22, 9, 6); R('#ffe08a', 104, 22, 9, 1); blob(108, 25, 1.6, '#a82a3a', 1.4);
      for (const x0 of [8, 54, 162, 208]) { const x = x0 - 5; K.a(0.4, () => R('#000000', x + 10, 24, 3, 40)); R('#8a80aa', x - 1, 18, 12, 4); R('#b0a6d0', x - 1, 18, 12, 1); R('#8a80aa', x - 1, 61, 12, 5); R('#b0a6d0', x - 1, 61, 12, 1); R('#5a5276', x, 22, 10, 39); R('#7c7298', x, 22, 2, 39); R('#9a90b8', x + 1, 22, 1, 39); R('#3a334e', x + 8, 22, 2, 39); for (let y = 27; y < 60; y += 8) { R('#443c5c', x + 2, y, 6, 1); R('#6e6590', x + 2, y + 1, 6, 1); } R('#6a4e2a', x + 1, 15, 8, 3); R('#d8a83a', x + 1, 15, 8, 1); R('#3a2e24', x + 2, 18, 6, 1); }
      for (const [x, y] of [[8, 104], [208, 108], [6, 262], [210, 258]]) { D.rock(K, x, y, 5, '#2a2438', '#443c58', '#6a6184', '#3a5a3e'); R('#5a5074', x + 5, y + 3, 3, 2); }
      for (const [x, y] of [[22, 82], [190, 80], [14, 276], [200, 274], [36, 282], [178, 284]]) for (let k = 0; k < 5; k++) R(k & 1 ? '#4a7a4e' : '#2e5236', x + k * 2 - 4, y - 3 - (k * 7) % 4, 1, 4 + (k * 7) % 4);
      for (const s of [-1, 1]) { const x = 108 + s * 100; R('#4a4260', x - 3, 72, 7, 3); R('#5a3a1e', x - 2, 62, 1, 12); R('#5a3a1e', x + 2, 62, 1, 12); R('#c8c4d8', x - 2, 58, 1, 5); R('#c8c4d8', x + 2, 57, 1, 6); }
      return K.cv;
    },
    // Vulkankrater bei Nacht: Doppelvulkan, Lavafälle in der Kraterwand, Basaltplateau im Magmasee
    volcano(V) {
      const K = kit(V), def = ARENAS.volcano, F = def.feet, HOR = 74, G6 = growShape(F, 6), G15 = growShape(F, 15), G19 = growShape(F, 22);
      const SKY = C('#0e0305', '#1e0608', '#3a0c0c', '#6a1a10', '#a83412', '#e86a1c'), falls = [[36, 5], [182, 6]];
      const cone = x => HOR - Math.max(0, 78 - Math.abs(x - 132) * 0.72 - (Math.abs(x - 132) < 9 ? 3 : 0)) - 3, cone2 = x => HOR - Math.max(0, 44 - Math.abs(x - 14) * 0.75) - 3;
      const wallTop = x => 74 + nz(x, 3, 9) * 5 + Math.abs(x - 108) * 0.02;
      K.each((x, y, b, h) => {
        const jx = nz(x, y, 5) * 4, jy = nz(y, x, 6) * 3;
        if (y >= 88 && inShape(G6, x + jx * 0.6, y + jy * 0.6)) { // Basaltsäulen von oben: Sechsecke mit einzelnen glühenden Fugen
          const q = x / 12, col = Math.floor(q), off = col & 1 ? 0.5 : 0, rr = y / 9.5 + off, row = Math.floor(rr), fx = q - col, fy = rr - row, e = fx < 0.09 || fx > 0.93 || fy < 0.12 || fy > 0.9, ed = edgeDist(F, x, y);
          const vv = nz(x + 9, y, 19) + nz(y, x, 7) * 0.25, gl = Math.abs(vv) < 0.13, lift = hash(col * 3 + 1, row * 7) * 0.4;
          if (e) return gl ? (Math.abs(vv) < 0.05 ? c1('#ffa83a') : h > 0.4 ? c1('#ff6a1f') : c1('#c8401a')) : c1('#120e10');
          let v = 0.28 + lift + 0.18 * nz(x, y, 5) + (fy < 0.3 ? 0.14 : fy > 0.75 ? -0.12 : 0) - Math.max(0, 0.35 - ed / 30);
          for (const l of def.haz) { const d = Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry); if (d < 1.7) v += (1.7 - d) * 0.22; }
          let c = pick(v, b, C('#1c1618', '#282023', '#342b2e', '#42383a', '#52464a')); if (gl && (fx < 0.22 || fx > 0.8 || fy < 0.28 || fy > 0.76)) c = mix(c, c1('#c8401a'), 0.3);
          return nz(x + 30, y, 9) > 0.6 ? mix(c, c1('#0c080a'), 0.45) : c;
        }
        if (y >= 80 && inShape(G15, x + jx, y + jy)) { const up = !inShape(G15, x + jx, y + jy - 3), dn = !inShape(G15, x + jx, y + jy + 4); return up ? c1('#a08078') : dn ? (h > 0.6 ? c1('#c8401a') : c1('#3a120c')) : pick(0.5 + 0.5 * nz(x, y, 3), b, C('#2e2424', '#3e3230', '#4e403c', '#604e48')); }
        if (y >= HOR + 6 && inShape(G19, x + jx, y + jy)) return h > 0.5 ? c1('#ffb02e') : c1('#ff6a1f'); // glühender Saum im Magma
        if (y >= wallTop(x) && y < 98) { // Kraterwand mit Lavafällen
          for (const [fx0, fw] of falls) if (Math.abs(x - fx0 - Math.sin(y * 0.35) * 1.2) < fw) return pick(0.5 + 0.5 * nz(x * 2, y, 4), b, C('#c8401a', '#ff6a1f', '#ffa82a', '#ffe36b'));
          const near = Math.min(...falls.map(q => Math.abs(x - q[0]))); let c = pick(0.45 + 0.4 * nz(x, y * 0.6, 4) - (y - 74) / 60, b, C('#160e10', '#221618', '#32221f', '#463028')); if (y < wallTop(x) + 2) c = c1('#7a4a38'); if (near < 16) c = mix(c, c1('#c8401a'), (16 - near) / 32); return c;
        }
        if (y >= HOR) { const crust = nz(x, y * 1.3, 9) > 0.18, flow = nz(x * 0.8 + y * 0.3, y, 6); let c = crust ? pick(0.5 + 0.5 * nz(x, y, 3), b, C('#1a1214', '#2a1a16', '#3a2018')) : pick(0.5 + 0.5 * flow, b, C('#8a1a0a', '#c8401a', '#ff6a1f', '#ffa82a', '#ffe36b')); if (crust && nz(x, y * 1.3, 9) < 0.24) c = c1('#ff7a1f'); return c; }
        if (y >= cone(x)) { const s = Math.abs(x - 132 - Math.sin(y * 0.22) * 4 - (y - 4) * 0.12) < 2.2 || Math.abs(x - 118 + (y - 10) * 0.42 - Math.sin(y * 0.3) * 2) < 1.6 || Math.abs(x - 146 - (y - 14) * 0.5) < 1.2; if (s && y > 2) return h > 0.5 ? c1('#ff8a2a') : c1('#ffd04d'); return x < 132 ? pick(0.45 + 0.4 * nz(x, y, 4), b, C('#2a1212', '#3a1a16', '#4c241c')) : pick(0.45 + 0.4 * nz(x, y, 4), b, C('#150808', '#200e0e', '#2c1412')); }
        if (y >= cone2(x)) return x < 14 ? pick(0.5 + 0.4 * nz(x, y, 4), b, C('#2a100e', '#38160f')) : pick(0.5 + 0.4 * nz(x, y, 4), b, C('#180a0a', '#22100e'));
        let c = sky(y, V.y, HOR, b, SKY); const sm = nz(x * 0.6 - y * 0.5, y, 9); if (sm > 0.22 && y < 56) c = mix(c, c1('#241416'), 0.65); if (h > 0.997 && y < 20) c = c1('#ffb070'); return c;
      });
      for (const [x, y] of [[132, -4]]) { K.glow(x, y, 26, '#ff6a1f', 0.07); K.blob(x, y + 1, 8, '#ff6a1f', 2.5); K.blob(x, y, 5, '#ffe36b', 1.5); }
      for (let i = 0; i < 10; i++) K.a(0.8, () => K.blob(132 + Math.sin(i * 1.7) * 7 + i * 2.4, -8 - i * 2.2, 6 + i, i & 1 ? '#241214' : '#381c18', 4 + i * 0.6));
      for (const [x] of falls) { K.glow(x, 92, 22, '#ff8a2a', 0.06); K.blob(x, 98, 10, '#ffa82a', 3); K.blob(x, 98, 6, '#ffe36b', 1.5); }
      // Boden: Fossil, Knochen, Schlote, Obsidianzacken am Rand
      K.a(0.55, () => { for (let i = 0; i < 9; i++) { const a = -0.6 + i * 0.32, x = 60 + Math.cos(a) * (10 + i), y = 172 + Math.sin(a) * (7 + i * 0.6); K.R('#8a7a70', x, y, 2, 1); K.line(x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 4, '#7a6a62'); } K.blob(71, 168, 4, '#9a8a7e', 2.5); K.R('#2a2022', 72, 167, 2, 1); });
      D.skull(K, 178, 280, '#b8a898'); D.skull(K, 24, 118, '#a89888'); K.R('#b8a898', 184, 284, 7, 1); K.R('#a89888', 30, 122, 6, 1);
      for (const [x, y, s] of [[-14, 118, 1.2], [230, 128, 1.3], [-20, 262, 1.4], [236, 270, 1.2], [6, 310, 1], [212, 314, 1.1], [108, 316, 0.8]]) { K.shade(x, y + 1, 10 * s, 3 * s); for (const [dx, h, w] of [[-5, 13, 5], [2, 20, 6], [8, 11, 4]]) D.shard(K, x + dx * s, y, Math.round(h * s), Math.round(w * s), '#2a2030', '#7a6a8a', '#14101a'); }
      for (const l of def.haz) K.glow(l.x, l.y, l.rx * 1.5, '#ff5a14', 0.03);
      return K.cv;
    },
    // Waldlichtung am Nachmittag: Wald in Staffeln, Wasserfall, alter Schrein, Pilzkreis, Sonnenflecken
    forest(V) {
      const K = kit(V), def = ARENAS.forest, [cx, cy, rx0, ry0] = def.feet.e, HOR = 72, GR = C('#2a6e28', '#358030', '#42963a', '#54ac44', '#6ec254', '#8ad66a');
      K.each((x, y, b, h) => {
        const ang = Math.atan2(y - cy, x - cx), eN = 1 + 0.045 * Math.sin(ang * 9 + 2) + 0.028 * Math.sin(ang * 17), r = Math.hypot((x - cx) / (rx0 + 11), (y - cy) / (ry0 + 10));
        if (y > HOR + 6 && r < eN) {
          const pd = Math.abs(x - (56 + (y - 90) * 0.42 + Math.sin(y * 0.05) * 12)) - 7 - Math.sin(y * 0.2) * 1.6 - nz(x, y, 4) * 2;
          if (pd < 0) { let c = pick(0.5 + 0.45 * nz(x, y, 4) + (pd < -5 ? 0.1 : -0.1), b, C('#8a6a42', '#a07c50', '#b48e60', '#c8a274')); if (h > 0.985) c = c1('#e0c08e'); return c; }
          const n = nz(x, y, 8), sun = nz(x + 40, y - 10, 24); let v = 0.34 + 0.2 * n + (sun > 0.2 ? 0.2 : 0) + (r > eN - 0.12 ? -0.22 : 0) + (pd < 2 ? -0.08 : 0);
          if (((x + (y >> 1)) & 3) === 0 && h > 0.62) v += 0.14;
          const fp = nz(x - 90, y + 30, 11); if (fp > 0.6 && h > 0.88) return c1(['#ff5a6a', '#ffd84a', '#ffffff', '#b56bff'][Math.floor(hash(x >> 3, y >> 3) * 4)]);
          return pick(v, b, GR);
        }
        if (y > HOR + 4 && r < eN + 0.13) { const lf = hash(x >> 1, y >> 1), top = y < cy, hi = r < eN + 0.03 && !top; return lf > 0.78 ? c1(hi ? '#8ad66a' : '#5ab446') : lf > 0.46 ? c1(top ? '#2f7a2a' : '#266224') : lf > 0.2 ? c1('#1c4c1e') : c1('#123416'); }
        if (y >= HOR) { const n = nz(x, y, 7), l = hash(x >> 1, y >> 1); let c = pick(0.45 + 0.4 * n - Math.min(0.25, (r - eN) * 0.5), b, C('#0c200e', '#123014', '#1a401a', '#245222')); if (l > 0.988) c = c1('#a8742a'); else if (l > 0.978) c = c1('#6a8a2a'); return c; }
        const f0 = 14 + Math.sin(x * 0.07) * 8 + Math.sin(x * 0.19) * 4, f1 = 34 + Math.sin(x * 0.11 + 2) * 7 + Math.sin(x * 0.31) * 3, f2 = 52 + Math.sin(x * 0.09 + 1) * 8 + Math.abs(Math.sin(x * 0.23)) * 5;
        if (x > 70 && x < 88 && y > 26) { const w = Math.abs(x - 79); if (w < 6) return pick(0.5 + 0.5 * Math.sin(x * 1.7 + y * 0.25) + (y > 66 ? 0.4 : 0), b, C('#6ab0d8', '#9ad0ec', '#d4f0ff', '#ffffff')); if (w < 9) return pick(0.5 + 0.4 * nz(x, y, 3), b, C('#3a4a44', '#54685c', '#70847a')); } // Wasserfall
        if (y > f2) return pick(0.5 + 0.45 * nz(x, y, 3), b, C('#173e1a', '#225424', '#2f6a30', '#3e8038')); if (y > f1) return pick(0.5 + 0.4 * nz(x, y, 4), b, C('#3e7a48', '#4f8c56', '#639e66')); if (y > f0) return pick(0.5 + 0.4 * nz(x, y, 5), b, C('#86b498', '#98c2a4'));
        return sky(y, V.y, 40, b, C('#a8d8e8', '#c4e6e0', '#e4f4cc', '#fbf6c8'));
      });
      const { R, blob } = K;
      blob(79, 74, 13, '#4a9ac8', 3); blob(79, 73, 9, '#d4f0ff', 1.5); // Becken des Wasserfalls
      for (const [x, w] of [[-18, 14], [22, 9], [112, 7], [152, 9], [200, 15], [236, 10]]) { K.a(0.4, () => R('#000000', x + w / 2 - 1, -30, 4, 108)); R('#2e1c10', x - w / 2, -30, w, 108); R('#5a3a22', x - w / 2, -30, Math.max(2, Math.round(w / 3)), 108); R('#7a5434', x - w / 2 + 1, -30, 1, 108); R('#1c1008', x + w / 2 - 2, -30, 2, 108); for (let y = -26; y < 72; y += 7) R('#1c1008', x - w / 2 + 1 + (Math.abs(y) % 3), y, 2, 3); for (const [dx, l] of [[-5, 5], [w, 5], [-9, 3], [w + 4, 3]]) R('#2e1c10', x - w / 2 + dx, 74, l, 4); blob(x - 2, 72, w * 0.6, '#3a7a2c', 2); }
      for (let i = 0; i < 64; i++) blob(V.x + hash(i, 1) * V.w, V.y + hash(i, 2) * 26 - 4, 8 + hash(i, 3) * 10, ['#174a1c', '#1f5a22', '#2a6e28', '#3a8a30', '#54a83e'][i % 5], 5 + hash(i, 4) * 6);
      for (let i = 0; i < 12; i++) { const x = V.x + hash(i, 41) * V.w, l = 10 + hash(i, 42) * 26; for (let j = 0; j < l; j++) R(j % 4 === 3 ? '#74c856' : '#2a7a2a', x + Math.sin(j * 0.4 + i) * 1.4, -8 + j, 1, 1); } // Lianen
      // alter Schrein hinten in der Mitte, moosig
      K.shade(176, 82, 20, 4); R('#6a6a72', 160, 74, 32, 7); R('#8a8a92', 160, 74, 32, 2); R('#4a4a54', 163, 50, 5, 24); R('#4a4a54', 184, 50, 5, 24); R('#7a7a84', 163, 50, 2, 24); R('#7a7a84', 184, 50, 2, 24); R('#5a5a64', 157, 44, 38, 6); R('#8a8a92', 157, 44, 38, 2); R('#3a7a2c', 160, 43, 14, 2); R('#4aa03a', 182, 43, 9, 2); R('#1c2420', 169, 54, 14, 20); K.glow(176, 64, 10, '#8affc8', 0.09); R('#8affc8', 174, 60, 4, 6); R('#eafff4', 175, 61, 2, 3); R('#3a7a2c', 162, 66, 3, 8);
      for (const [x, y] of [[-14, 106], [18, 92], [212, 100], [232, 126], [-20, 270], [-6, 296], [234, 262], [216, 292], [30, 314], [182, 312], [112, 318], [70, 320], [148, 324]]) D.fern(K, x, y, 1.4);
      for (const [x, y, s] of [[-22, 150, 14], [-24, 210, 13], [240, 170, 14], [242, 226, 13], [-14, 312, 15], [232, 316, 15], [52, 330, 12], [168, 330, 12]]) D.tree(K, x, y - s, s);
      // Lichtung: Stumpf mit Axt, Steine, Pilzkreis, Blumen, umgestürzter Stamm
      K.shade(206, 232, 8, 3); R('#5a3a22', 199, 224, 14, 8); R('#7a5434', 199, 224, 2, 8); blob(206, 224, 7, '#c8a87a', 2.5); blob(206, 224, 4, '#a8845a', 1.5); R('#8a8a92', 203, 215, 6, 4); R('#5a3a22', 206, 218, 2, 6);
      for (const [x, y, r] of [[24, 250, 5], [196, 152, 5], [92, 98, 4], [140, 292, 5], [14, 178, 4]]) D.rock(K, x, y, r, '#4a4a52', '#6a6a72', '#8e8e98', '#4aa03a');
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; D.mush(K, 108 + Math.cos(a) * 20, 196 + Math.sin(a) * 13, i % 3 ? '#d83a3a' : '#e8a03a'); }
      K.shade(38, 284, 20, 4); for (let i = 0; i < 34; i++) { R('#4a2e18', 22 + i, 276 + i * 0.12, 1, 8); R('#7a5434', 22 + i, 276 + i * 0.12, 1, 2); if (i % 5 === 0) R('#2e1c10', 22 + i, 279 + i * 0.12, 2, 1); } blob(56, 284, 2.5, '#c8a87a', 4); R('#4aa03a', 28, 275, 12, 2);
      for (let i = 0; i < 70; i++) { const x = Math.round(hash(i, 51) * 230 - 6), y = Math.round(100 + hash(i, 52) * 196); if (Math.hypot((x - cx) / rx0, (y - cy) / ry0) > 0.95) continue; if (i % 3) D.grassTuft(K, x, y, '#2f7a2a', '#74c856'); else D.flower(K, x, y, ['#ff5a6a', '#ffd84a', '#ffffff', '#b56bff'][i % 4]); }
      K.a(0.1, () => { for (const [x0, w] of [[10, 18], [70, 10], [128, 22], [186, 9]]) for (let y = V.y; y < V.y + V.h; y++) R('#fff6c0', x0 + (y + 30) * 0.4 - 30, y, w, 1); });
      return K.cv;
    },
    // Schwebende Tempelruine im Abendlicht: Torbögen, Sonnenmosaik, Feuerschalen, schwebende Inseln, Wolkenmeer
    temple(V) {
      const K = kit(V), def = ARENAS.temple, F = def.feet, P8 = growShape(F, 9), RM = growShape(F, 14), [cx, cy] = shapeCenter(F);
      const SKY = C('#1e1038', '#3e1a4c', '#7a2a54', '#c04a4a', '#ec7a40', '#ffb458', '#ffe2a4');
      const under = (x, y) => { const d = Math.abs(x - cx); return y > cy + 62 && y < 304 + Math.max(0, 32 - d * 0.3) + nz(x, 1, 5) * 5 && d < 118 - (y - 256) * 0.8 + nz(1, y, 4) * 4; };
      K.each((x, y, b, h) => {
        if (inShape(P8, x, y)) {
          const dx = x - cx, dy = (y - cy) * 1.18, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), ed = edgeDist(P8, x, y); let c;
          if (d < 42) { const ring = d > 38.5 || (d > 24 && d < 26.5) || d < 7, seg = Math.floor((a + Math.PI) / (Math.PI / 8)); c = ring ? pick(0.55 + 0.4 * nz(x, y, 6), b, C('#c8862a', '#e8a82a', '#ffd04d', '#fff0a0')) : d < 24 ? (seg & 1 ? c1('#b8542e') : c1('#d87838')) : (seg & 1 ? pick(0.5 + 0.3 * nz(x, y, 4), b, C('#b0906a', '#c8a87a')) : pick(0.5 + 0.3 * nz(x, y, 4), b, C('#8e7050', '#a8865a'))); if (d >= 26.5 && Math.abs(Math.sin(a * 8)) < 0.1) c = c1('#ffd04d'); if (h > 0.97) c = mix(c, c1('#4a3420'), 0.5); }
          else {
            const ty = Math.floor((y + 1) / 11), tx = Math.floor((x + 3 + (ty & 1) * 7) / 14), ln = (x + 3 + (ty & 1) * 7 + 1400) % 14 === 0 || (y + 1100) % 11 === 10, wr = hash(tx, ty);
            c = pick(0.44 + 0.2 * nz(x, y, 5) + (wr - 0.5) * 0.45 + (y < cy ? 0.05 : -0.03) - Math.max(0, 0.22 - ed / 60), b, C('#8a6c48', '#a08058', '#b8966a', '#cca97c', '#e0c294'));
            if (ln) c = hash(x, y >> 1) > 0.62 ? c1('#5a8a3a') : c1('#6a5236'); else if (((x + 3 + (ty & 1) * 7 + 1400) % 14) === 1 || ((y + 1101) % 11) === 1) c = mix(c, c1('#fff0c8'), 0.25);
            if (wr > 0.88) { const gx = ((x + 3 + (ty & 1) * 7 + 1400) % 14) - 4, gy = ((y + 1101) % 11) - 3; if (gx >= 0 && gx < 6 && gy >= 0 && gy < 5 && hash(tx * 7 + gx, ty * 5 + gy) > 0.5) c = mix(c, c1('#6a4a2c'), 0.6); } // Schriftzeichen
            { const sd = nz(x + 20, y - 40, 13) + (b - 0.5) * 0.35; if (sd > 0.6) c = mix(c, c1('#f0d49a'), sd > 0.72 ? 0.6 : 0.35); } // Sandwehen
            if (Math.abs(nz(x, y, 21)) < 0.02 && nz(x + 70, y, 15) > 0.25) c = c1('#5a4228');
          }
          return c;
        }
        if (inShape(RM, x, y)) return y < cy ? (h > 0.4 ? c1('#f0d49c') : c1('#d8b47a')) : ((x + y * 2) % 9 < 5 ? c1('#c8862a') : c1('#7a5a3a'));
        if (under(x, y)) return pick(0.55 + 0.4 * nz(x, y, 4) - (y - 290) / 90, b, C('#241820', '#3a2a2a', '#503a32', '#6a4e3e'));
        let c = sky(Math.min(y, 150), V.y, 150, b, SKY); if (y > 214) { const cl = nz(x, y * 2, 9) + (y - 214) / 110; if (cl + b * 0.3 > 0.05) c = cl + b * 0.3 > 0.75 ? c1('#ffe6c4') : cl + b * 0.3 > 0.4 ? c1('#f6b894') : c1('#d08080'); } if (y < 30 && h > 0.995) c = c1('#ffffff'); return c;
      });
      const { R, blob } = K;
      K.glow(108, 54, 60, '#ffb050', 0.05); blob(108, 56, 26, '#ffe2a4', 26); blob(108, 56, 21, '#fff6d8', 21);
      for (const [x, y, w] of [[-20, 34, 70], [150, 22, 80], [56, 8, 60], [196, 66, 50], [-24, 78, 40]]) { R('#ffc090', x, y, w, 2); R('#e88a70', x + 8, y + 2, w - 16, 2); R('#ffe0b8', x + 14, y - 1, w - 40, 1); }
      const isl = (x, y, w, hh) => { for (let j = 0; j < hh; j++) R(j < 2 ? '#7ab04a' : j < 4 ? '#5a8a3a' : pick(hash(j, x), 0.5, ['#5a4038', '#4a3430', '#3a2a2a']), x + j * 0.9 + Math.sin(j) * 1.2, y + j, w - j * 1.8, 1); K.a(0.6, () => { for (let j = 0; j < 90; j++) { K.ctx.globalAlpha = 0.5 * (1 - j / 90); R('#ffe8d0', x + w * 0.5 + Math.sin(j * 0.5), y + hh + j, 2, 1); } K.ctx.globalAlpha = 1; }); };
      isl(-22, 60, 40, 16); isl(196, 44, 42, 18); isl(8, 18, 24, 9); isl(170, 2, 20, 8);
      for (const [x, y, h] of [[-14, 60, 18], [-2, 60, 12], [206, 44, 20], [226, 44, 14], [16, 18, 8]]) { R('#b8966a', x, y - h, 4, h); R('#e8cc9a', x, y - h, 1, h); R('#d8bc8a', x - 1, y - h - 2, 6, 2); }
      // Torbögen hinter der Plattform
      for (const x of [46, 86, 130, 170]) { R('#7a5c3c', x - 5, 46, 10, 44); R('#c8a87a', x - 5, 46, 3, 44); R('#a8865a', x - 2, 46, 4, 44); for (let y = 52; y < 88; y += 8) R('#6a4e32', x - 5, y, 10, 1); R('#e0c294', x - 7, 42, 14, 4); R('#8a6c48', x - 7, 45, 14, 1); }
      for (const [a, b2] of [[46, 86], [130, 170]]) { R('#a8865a', a - 7, 34, b2 - a + 14, 8); R('#e0c294', a - 7, 34, b2 - a + 14, 2); R('#6a4e32', a - 7, 41, b2 - a + 14, 1); for (let x = a; x < b2; x += 8) { R('#c8862a', x, 37, 4, 3); R('#ffd04d', x, 37, 2, 1); } }
      R('#a8865a', 92, 36, 9, 6); R('#8a6c48', 116, 40, 7, 4); // abgebrochener Mittelbogen
      for (const [x, c] of [[66, '#b83a2e'], [150, '#2e6ab8']]) { R(c, x - 6, 42, 12, 26); R('#ffd04d', x - 6, 42, 12, 2); R('#ffd04d', x - 2, 50, 4, 4); for (let i = 0; i < 6; i++) R(c, x - 6 + i, 68 + i, 1, 1), R(c, x + 5 - i, 68 + i, 1, 1); }
      for (const [x, y] of [[40, 92], [176, 92], [4, 134], [212, 134], [4, 254], [212, 254]]) { K.shade(x, y + 3, 7, 2.5); R('#6a4e32', x - 2, y - 6, 4, 9); R('#c8862a', x - 5, y - 9, 10, 3); R('#ffd04d', x - 5, y - 9, 10, 1); } // Feuerschalen
      for (const [x, y] of [[72, 120], [148, 276], [30, 262], [188, 128]]) { K.shade(x, y + 2, 7, 2.5); R('#b8966a', x - 6, y - 4, 12, 6); R('#e0c294', x - 6, y - 4, 12, 2); R('#8a6c48', x + 3, y - 2, 3, 4); R('#5a8a3a', x - 6, y - 1, 3, 2); } // Trümmer
      for (let i = 0; i < 16; i++) { const x = -4 + i * 15, l = 10 + hash(i, 9) * 22; for (let j = 0; j < l; j++) R(j % 5 === 4 ? '#8ac85a' : '#3a7a2c', x + Math.sin(j * 0.45 + i) * 1.6, 300 - Math.max(0, Math.abs(x - 108) - 56) * 0.9 + j, 1, 1); } // Ranken an der Kante
      return K.cv;
    },
    // Schneelandschaft in der Dämmerung: Gletscherwand, Hüttendorf, Laternen, Iglu, Schlittenspuren
    glacier(V) {
      const K = kit(V), def = ARENAS.glacier, [cx, cy, rx0, ry0] = def.feet.e, HOR = 72, SKY = C('#0c1238', '#1c2658', '#3a4484', '#6a68a4', '#b08cb8', '#f0b8b0', '#ffdcb0');
      const rg = (x, base, amp, f, ph) => base - amp * (0.55 + 0.45 * Math.sin(x * f + ph)) - amp * 0.35 * Math.abs(Math.sin(x * f * 2.7 + ph * 1.3));
      K.each((x, y, b, h) => {
        const ang = Math.atan2(y - cy, x - cx), eN = 1 + 0.032 * Math.sin(ang * 7 + 1) + 0.022 * Math.sin(ang * 13), r = Math.hypot((x - cx) / (rx0 + 11), (y - cy) / (ry0 + 10));
        if (y >= HOR + 4) {
          if (r < eN) {
            const n = nz(x, y, 10), v = 0.5 + 0.42 * n + (y < cy ? 0.06 : -0.04) - (r > eN - 0.1 ? 0.16 : 0); let c = pick(v, b, C('#b8cae6', '#cddcf0', '#e2ecf8', '#f2f7fd', '#ffffff'));
            const tr = Math.abs(((x + y * 0.35 + 2600) % 34) - 17); if ((tr > 2.4 && tr < 3.6) && Math.abs(nz(x * 0.3, y, 20)) < 0.3) c = c1('#b4c6e2'); // Schlittenspur
            if (h > 0.9965) c = c1('#ffffff'); else if (h > 0.993) c = c1('#aee0ff'); return c;
          }
          if (r < eN + 0.11) { const f = (r - eN) / 0.11, top = y < cy; return f < 0.32 ? c1('#ffffff') : top ? (f + b * 0.3 > 0.8 ? c1('#cddcf0') : c1('#eef4fc')) : (f + b * 0.3 > 0.6 ? c1('#8aa2c8') : c1('#b8cae6')); }
          const d = 0.5 + 0.45 * nz(x, y, 15); return h > 0.995 ? c1('#ffffff') : pick(d, b, C('#9cb2d4', '#b8cae4', '#d4e0f0', '#eef4fb'));
        }
        const r2 = rg(x, 74, 26, 0.05, 2.1), r1 = rg(x, 70, 46, 0.03, 0.6);
        if (y >= r2) { const lit = Math.sin(x * 0.05 + 2.6) > 0 || y - r2 < 3; let c = pick(0.5 + 0.35 * nz(x, y, 4), b, lit ? C('#c4d4ec', '#dde8f6') : C('#7488b4', '#8a9cc4')); if (y - r2 > 16) c = mix(c, c1('#5a6a9a'), 0.45); return c; }
        if (y >= r1) { const sl = Math.cos(x * 0.03 + 0.6) > 0; let c = y - r1 < 5 ? c1('#f0f2ff') : pick(0.5 + 0.35 * nz(x, y, 5), b, sl ? C('#9aa8d0', '#aebadc') : C('#5a6498', '#6872a6')); return mix(c, c1('#5a5a9a'), 0.22); }
        let c = sky(y, V.y, HOR, b, SKY); const au = Math.sin(x * 0.035 + Math.sin(y * 0.09) * 1.6) * 0.5 + 0.5; if (y < 34 && au > 0.45) c = mix(c, au > 0.75 ? c1('#5affc0') : c1('#6a9aff'), 0.28 * (1 - Math.abs(y - 4) / 40)); if (y < 26 && h > 0.994) c = c1('#ffffff'); return c;
      });
      const { R, blob } = K;
      K.glow(24, 4, 16, '#fff0d0', 0.05); blob(24, 4, 7, '#ffe8c0'); blob(23, 3, 5, '#fff8e8'); blob(26, 6, 1.5, '#f0d8b0');
      for (const [x, w] of [[176, 26]]) { for (let y = 34; y < 78; y++) for (let i = 0; i < w; i++) { const q = Math.sin(i * 0.9) * 0.5 + 0.5 + (hash(i, y >> 2) - 0.5) * 0.4; R(q > 0.75 ? '#ffffff' : q > 0.45 ? '#bfe6f8' : q > 0.2 ? '#86c4e4' : '#5a9cc8', x + i, y, 1, 1); } for (let i = 0; i < w; i += 3) for (let j = 0; j < 4 + hash(i, 3) * 9; j++) R('#d4f0ff', x + i, 78 + j, j < 4 ? 2 : 1, 1); } // gefrorener Wasserfall
      for (let i = 0; i < 34; i++) { const x = V.x + i * 8 + hash(i, 7) * 5; if ((x > 68 && x < 150) || (x > 168 && x < 208)) continue; D.pine(K, x, 76 + hash(i, 8) * 3, 14 + Math.round(hash(i, 9) * 12), i & 1 ? '#1f3a4a' : '#24445a', '#e8f2ff'); }
      const hut = (x, y, w, h2, sm) => { K.shade(x + w / 2, y + h2 + 1, w * 0.7, 3, 0.3, '#2a3a6a'); R('#4a2e20', x, y, w, h2); for (let j = 0; j < h2; j += 3) R('#6a4630', x, y + j, w, 1); R('#2e1c14', x, y + h2 - 1, w, 1); for (let j = 0; j < 11; j++) R(j < 2 ? '#d4e0f0' : '#f6faff', x - 3 + j, y - j, w + 6 - j * 2, 1); R('#c4d4ec', x + w * 0.55, y - 7, w * 0.3, 7); R('#ffd46a', x + 5, y + 5, 5, 5); R('#fff0b0', x + 5, y + 5, 2, 2); R('#3a241a', x + 7, y + 5, 1, 5); R('#241410', x + w - 9, y + 5, 5, h2 - 5); R('#6a5a5a', x + w - 8, y - 14, 4, 9); R('#f6faff', x + w - 9, y - 15, 6, 2); K.a(0.3, () => { for (let j = 0; j < 9; j++) R('#ffd46a', x + 3 - j, y + h2 + j, 9 + j * 2, 1); }); };
      hut(74, 58, 28, 18); hut(116, 62, 24, 14);
      // Iglu, Laternen, Tannen und Felsen außerhalb der Fläche
      K.shade(-8, 122, 16, 4, 0.3, '#2a3a6a'); blob(-8, 116, 14, '#a8c0e0', 11); blob(-9, 115, 13, '#e8f2fc', 10); for (let j = 0; j < 3; j++) for (let i = -10; i < 10; i += 5) R('#b8cae6', -9 + i + (j & 1) * 2, 108 + j * 4, 1, 3); R('#b8cae6', -20, 112, 22, 1); R('#b8cae6', -21, 116, 24, 1); blob(-2, 120, 5, '#c4d4ec', 5); blob(-2, 121, 3.5, '#1c2658', 4);
      for (const [x, y] of [[26, 104], [192, 108], [4, 288], [214, 280]]) { K.shade(x, y + 1, 4, 1.5, 0.3, '#2a3a6a'); R('#2a2a3a', x - 1, y - 20, 2, 21); R('#2a2a3a', x - 3, y - 26, 7, 6); R('#ffd46a', x - 2, y - 25, 5, 4); R('#ffffff', x - 3, y - 28, 7, 2); K.glow(x, y - 23, 13, '#ffb84a', 0.06); }
      for (const [x, y, h2] of [[-20, 176, 30], [-14, 204, 22], [234, 172, 30], [226, 204, 20], [-12, 320, 32], [16, 326, 24], [228, 318, 32], [202, 326, 24], [-22, 262, 24], [238, 258, 26], [70, 328, 20], [150, 328, 20]]) D.pine(K, x, y, h2, '#1f4a3e', '#f4f8ff');
      for (const [x, y, r] of [[34, 282, 6], [196, 128, 6], [232, 226, 5], [-14, 236, 6], [108, 108, 4]]) D.rock(K, x, y, r, '#5a647c', '#7a86a0', '#a4b0c8', '#ffffff');
      K.a(0.8, () => { for (let i = 0; i < 26; i++) { const x = 40 + i * 5.4, y = 286 - Math.sin(i * 0.22) * 30; R('#b0c2de', x, y + (i & 1) * 3, 2, 1); } }); // Fußspuren
      K.shade(62, 118, 14, 3, 0.25, '#2a3a6a'); R('#8a4a2a', 50, 110, 22, 3); R('#c8743a', 50, 109, 22, 1); R('#5a5a6a', 48, 115, 27, 1); R('#5a5a6a', 74, 111, 1, 4); R('#c83a3a', 54, 104, 7, 5); R('#ffd04d', 57, 104, 1, 5); R('#3a7ac8', 62, 105, 6, 4); // Schlitten mit Paketen
      return K.cv;
    },
    // Himmelsbrücke: Morgenhimmel, Regenbogen, Schwebeinseln mit Wasserfällen, Luftschiff, Wolkenmeer; breite Holzbrücke mit Eisenbändern
    bridge(V) {
      const K = kit(V), top = 126, bot = 252, SEA = 286, X1 = V.x + V.w, SKY = C('#2450c4', '#326ad8', '#4e88ea', '#74aaf4', '#9ecafb', '#cce6ff', '#f8ecd8');
      K.each((x, y, b, h) => {
        if (y >= top && y <= bot) {
          const pl = Math.floor(x / 10), fx = ((x % 10) + 10) % 10, sh = hash(pl + 50, 1), py = y - top, row = Math.floor(py / 42), cut = (py + Math.floor(hash(pl, 5) * 3) * 14) % 42 === 0;
          let c = fx === 0 ? c1('#26160a') : cut && row ? c1('#2e1c0c') : pick(0.3 + sh * 0.45 + 0.16 * Math.sin(y * 0.45 + pl * 3 + Math.sin(y * 0.11) * 3), b, C('#553419', '#684424', '#7a522e', '#8c6038', '#a07044'));
          if (fx === 1) c = mix(c, c1('#ffe0b0'), 0.18); if (fx === 9) c = mix(c, c1('#000000'), 0.3); if (Math.abs(Math.sin(y * 0.8 + pl * 7)) > 0.985 && fx > 1) c = mix(c, c1('#2e1c0c'), 0.5);
          if (nz(x, y, 6) > 0.5 && (py < 18 || py > bot - top - 18) && h > 0.35) c = h > 0.75 ? c1('#7aac42') : c1('#4a7a2a');
          for (const by of [16, bot - top - 16]) { if (py === by) c = fx === 5 ? c1('#e8e8f0') : c1('#4a4a58'); if (py === by + 1) c = c1('#34343f'); if (py === by + 2) c = c1('#1a1a22'); }
          if (py > bot - top - 26 && py < bot - top) c = mix(c, c1('#1c1008'), (py - (bot - top - 26)) / 90); if (y < top + 5 || y > bot - 5) c = y === top || y === bot ? c1('#180d06') : y === top + 1 ? c1('#a0703e') : c1('#4a2e18');
          return c;
        }
        if (y > bot && y < bot + 15) return mix(c1('#2a3a7a'), y < bot + 9 && ((x + 720) % 36 < 10) ? c1('#3a2410') : c1('#1c1008'), 0.75 - (y - bot) * 0.04);
        let c; if (y < SEA) c = sky(y, V.y, SEA, b, SKY); else { const n = nz(x, y * 1.6, 12) + nz(x * 0.5, y, 5) * 0.4 + (y - SEA) / 70, s = Math.max(0, 1 - Math.hypot((x - 200) / 90, (y - 330) / 40)); c = n + b * 0.25 > 0.75 ? c1('#ffffff') : n + b * 0.25 > 0.45 ? c1('#f0f4ff') : n + b * 0.25 > 0.2 ? c1('#d4def8') : c1('#b8c8f0'); if (s > 0.3 && n > 0.3) c = mix(c, c1('#ffe8c0'), s * 0.6); }
        return c;
      });
      const { R, blob, ctx } = K;
      ctx.globalAlpha = 0.08; ctx.fillStyle = '#fff8d0'; for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.32; ctx.beginPath(); ctx.moveTo(214, 14); ctx.lineTo(214 + Math.cos(a) * 340, 14 + Math.sin(a) * 340); ctx.lineTo(214 + Math.cos(a + 0.09) * 340, 14 + Math.sin(a + 0.09) * 340); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1;
      for (const [r, c, a] of [[22, '#fff4d0', 0.35], [16, '#fff8e0', 0.5], [11, '#ffffff', 1]]) K.a(a, () => blob(214, 14, r, c));
      K.a(0.2, () => { ['#ff5a5a', '#ffa84a', '#ffe84a', '#6ad85a', '#4aa8ff', '#8a6aff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(34, 158, 134 - i * 2, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke(); }); });
      const island = (x, y, w, far) => {
        const Gc = far ? ['#8ab8d8', '#9ac4e0'] : ['#3e9a34', '#6ac84a'], Rk = far ? ['#a0b4d4', '#8a9ec4', '#7a8eb8'] : ['#8a6654', '#64483e', '#42302a'];
        for (let j = 0; j < w * 0.62; j++) { const ww = w - j * 1.65; if (ww <= 2) break; R(Rk[Math.min(2, Math.floor(j / (w * 0.2)))], x - ww / 2 + Math.sin(j) * 1.5, y + 3 + j, ww, 1); if (!far) R('#a88470', x - ww / 2 + Math.sin(j) * 1.5, y + 3 + j, Math.max(1, ww * 0.18), 1); }
        blob(x, y + 1, w / 2 + 1, Gc[0], 3.4); blob(x - 1, y, w / 2 - 1, Gc[1], 2.2);
        if (!far) { for (let k = 0; k < 5; k++) for (let j = 0; j < 6 + k % 3 * 3; j++) R('#5a3a24', x - w / 3 + k * w / 6 + Math.sin(j * 0.7 + k), y + w * 0.35 + j, 1, 1); D.tree(K, x + w / 4, y - 12, 7); R('#d8c8a8', x - w / 4, y - 9, 3, 9); R('#d8c8a8', x - w / 4 + 8, y - 9, 3, 9); R('#f0e4c8', x - w / 4 - 1, y - 11, 13, 2); }
        for (let j = 0; j < (far ? 34 : 90); j++) { ctx.globalAlpha = (far ? 0.4 : 0.75) * (1 - j / (far ? 34 : 90)); R('#e8f6ff', x - w / 2 + 3 + Math.round(Math.sin(j * 0.4)), y + 2 + j, 3, 1); } ctx.globalAlpha = 1;
      };
      island(4, 60, 26, true); island(150, 44, 30, true); island(236, 78, 22, true); island(96, 74, 18, true);
      for (const [x, y, r] of [[-20, 100, 14], [60, 112, 12], [128, 104, 16], [206, 112, 14], [250, 104, 12]]) D.cloud(K, x, y, r, '#c4d6f0', '#f4f9ff');
      island(36, 78, 46, false); island(208, 92, 38, false);
      // Luftschiff
      K.shade(118, 60, 1, 1, 0); blob(118, 30, 24, '#8a2a2a', 9); blob(117, 28, 22, '#c83a3a', 7); blob(112, 25, 12, '#e86a5a', 3); for (const x of [104, 118, 132]) R('#ffd04d', x, 22, 2, 16); R('#5a3a1e', 108, 43, 20, 6); R('#8a6038', 108, 43, 20, 2); R('#ffe8a0', 112, 45, 2, 2); R('#ffe8a0', 118, 45, 2, 2); for (const x of [109, 126]) R('#3a2410', x, 38, 1, 5); R('#3a2410', 142, 27, 5, 8); R('#ffd04d', 144, 24, 2, 13);
      for (const [x, y, r] of [[26, 16, 16], [92, 4, 10], [-22, 40, 10], [160, 76, 9]]) D.cloud(K, x, y, r);
      for (let x = V.x + 4; x < X1; x += 11) { const L = 8 + Math.round(hash(x + 99, 2) * 22); for (let j = 0; j < L; j++) { R(j % 4 === 3 ? '#6ac84a' : '#2a7a2a', x + Math.round(Math.sin(j * 0.5 + x) * 1.2), bot + 9 + j, 1, 1); if (j % 5 === 2) R('#4aa83a', x + 1, bot + 9 + j, 2, 1); } }
      for (let x = V.x + 18; x < X1; x += 36) for (let j = 0; j < 46; j++) R(j % 3 ? '#a8844a' : '#7a5a30', x + Math.round(j * 0.15), bot + 12 + j, 1, 1);
      for (const [x, y, r] of [[-4, 296, 20], [74, 316, 16], [150, 296, 22], [230, 308, 18], [40, 340, 16], [190, 336, 20], [-20, 326, 14], [116, 350, 16]]) D.cloud(K, x, y, r);
      // Planken-Details: Seilrollen, Kisten, Fähnchenlöcher, Runenplatte unter dem Blitzableiter
      for (const [x, y] of [[-14, 230], [230, 150]]) { K.shade(x, y + 3, 9, 3); for (const r of [8, 6, 4]) { K.a(1, () => blob(x, y, r, r === 6 ? '#8a6a3a' : '#c8a46a', r * 0.5)); } blob(x, y, 2, '#4a2e18', 1); }
      blob(108, 158, 17, '#3a3a46', 9); blob(108, 157, 16, '#6a6a7a', 8); blob(108, 157, 12, '#4a4a58', 6); for (let i = 0; i < 8; i++) R('#7ad0ff', 108 + Math.cos(i * 0.785) * 14, 157 + Math.sin(i * 0.785) * 7, 2, 1);
      for (const yy of [top - 8, bot + 3]) {
        for (const [dy, col] of [[0, '#d8b47a'], [5, '#a8844a']]) for (let x = V.x; x < X1; x++) { const q = ((((x - 6) % 36) + 36) % 36) / 36, sag = Math.round(Math.sin(q * Math.PI) * (dy ? 2 : 3)); R(col, x, yy + dy + sag, 1, 1); R('#6a4a26', x, yy + dy + sag + 1, 1, x % 3 === 0 ? 1 : 0); }
        for (let x = 6 - 72; x < X1; x += 36) { R('#2a1a0c', x - 1, yy - 8, 7, 18); R('#5a3a1e', x, yy - 7, 5, 16); R('#8a6038', x, yy - 7, 1, 16); R('#3a2410', x + 4, yy - 7, 1, 16); R('#8a6a1a', x - 1, yy - 10, 7, 3); R('#ffd04d', x, yy - 11, 5, 2); R('#fff4a0', x, yy - 11, 2, 1); R('#e8d8a8', x - 1, yy, 7, 2); R('#e8d8a8', x - 1, yy + 5, 7, 2); }
      }
      return K.cv;
    },
    // Geisterfriedhof bei Vollmond: Kapelle, Engelsstatue, offene Gräber, Kürbisse, knorrige Bäume, Sumpf
    graveyard(V) {
      const K = kit(V), def = ARENAS.graveyard, F = def.feet, HOR = 66, W1 = growShape(F, 8), W2 = growShape(F, 15), FL = growShape(F, 9), [fcx, fcy] = shapeCenter(F), SKY = C('#04050e', '#0a0a1e', '#141232', '#221c46', '#34295c');
      const pathAt = (x, y) => Math.min(Math.abs(y - (188 + Math.sin(x * 0.05) * 12)), Math.abs(x - (108 + Math.sin(y * 0.04) * 10)) + (y > 188 ? 6 : 0));
      K.each((x, y, b, h) => {
        const jx = nz(x, y, 7) * 3, jy = nz(y, x, 8) * 2, wall = inShape(W2, x + jx, y + jy) && !inShape(W1, x + jx, y + jy);
        if (y >= HOR + 8 && wall) { const r4 = Math.floor(y / 4), bx = Math.floor((x + (r4 & 1) * 4) / 8), tp = !inShape(W2, x + jx, y + jy - 3), jt = ((x + (r4 & 1) * 4) & 7) === 0 || (y & 3) === 0; return tp ? (hash(bx, 2) > 0.55 ? c1('#5a8a44') : c1('#a4a2b4')) : jt ? c1('#22202a') : pick(hash(bx, r4) * 0.7 + 0.15, b, C('#3c3a48', '#4c4a5a', '#5e5c6e')); }
        if (y > 80 && inShape(FL, x, y)) {
          const pd = pathAt(x, y); if (pd < 7) { const st = hash(Math.floor((x + (Math.floor(y / 4) & 1) * 3) / 6), Math.floor(y / 4)), e = (x + (Math.floor(y / 4) & 1) * 3 + 600) % 6 === 0 || (y & 3) === 0; return e ? c1('#24222c') : pick(st * 0.8 + (pd > 5 ? -0.1 : 0.1), b, C('#403e4c', '#52505e', '#646272', '#787688')); }
          const ed = edgeDist(FL, x, y); let c = pick(0.48 + 0.42 * nz(x, y, 7) - Math.max(0, 0.3 - ed / 40), b, C('#18241a', '#223224', '#2e402c', '#3c5236', '#4c6640')); { const er = nz(x + 50, y, 11) + nz(y, x, 4) * 0.12 + (b - 0.5) * 0.25; if (er > 0.5) c = pick(0.5 + 0.5 * nz(x, y, 3), b, C('#241c14', '#2e241a', '#3a2e20')); } if (h > 0.986) c = c1('#6a5a3a'); if (h > 0.997) c = c1('#c8c0a8'); return c;
        }
        if (y >= HOR) { const vg = Math.min(1, Math.hypot((x - fcx) / 150, (y - fcy) / 150)); let c = pick(0.55 + 0.42 * nz(x, y, 7) - vg * 0.4, b, C('#0e1612', '#141e18', '#1c281e', '#263626')); if (h > 0.99) c = c1('#4a3a26'); return c; }
        let c = sky(y, V.y, HOR, b, SKY); const dm = Math.hypot(x - 168, y - 8); if (dm < 48) c = mix(c, c1('#6a6a9a'), (1 - dm / 48) * 0.55); if (nz(x * 0.5, y * 1.6, 9) > 0.35 && y > 4) c = mix(c, c1('#0a0a18'), 0.45); return h > 0.9945 ? c1('#d8d4ff') : c;
      });
      const { R, blob } = K;
      blob(168, 8, 19, '#f4f0d8'); blob(163, 2, 5, '#dcd6b8'); blob(175, 15, 4, '#dcd6b8'); blob(171, 0, 2.5, '#dcd6b8'); blob(160, 14, 2, '#dcd6b8');
      const gn = (x, y, hh, d, col = '#0a0810') => { for (let j = 0; j < hh; j++) R(col, x + Math.round(Math.sin(j * 0.13) * 2.4 * d), y - j, j < hh * 0.3 ? 5 : 3, 1); for (const [by, l, s] of [[0.5, 16, -1], [0.66, 13, 1], [0.82, 11, -1], [0.36, 12, 1], [0.94, 8, 1]]) { const bx = x + Math.round(Math.sin(hh * by * 0.13) * 2.4 * d) + 1; for (let k = 0; k < l; k++) { R(col, bx + k * s, y - hh * by - k * 0.65 - (k > l * 0.6 ? (k - l * 0.6) * 0.9 : 0), k < l * 0.5 ? 2 : 1, 1); if (k === Math.floor(l * 0.6)) for (let q = 0; q < 5; q++) R(col, bx + (k + q * 0.3) * s, y - hh * by - k * 0.65 - q, 1, 1); } } };
      gn(-14, 72, 62, 1); gn(222, 74, 66, -1); gn(30, 70, 36, -1);
      // Kapelle mit Buntglas
      R('#14101e', 74, 22, 62, 52); for (let j = 0; j < 20; j++) R('#1e1a2c', 70 + j * 1.6, 22 - j, 70 - j * 3.2, 1); for (let j = 0; j < 20; j += 3) R('#2a243c', 70 + j * 1.6, 22 - j, 70 - j * 3.2, 1); R('#1a1628', 98, -22, 14, 24); for (let j = 0; j < 12; j++) R('#241e36', 97 + j * 0.65, -22 - j, 16 - j * 1.3, 1); R('#8a88a0', 104, -42, 2, 9); R('#8a88a0', 101, -39, 8, 2); R('#ffd46a', 102, -16, 6, 8); R('#1a1628', 104, -16, 1, 8);
      for (const x of [80, 122]) { R('#0a0812', x - 1, 36, 10, 22); for (let j = 0; j < 20; j++) for (let i = 0; i < 8; i++) R(['#c83a5a', '#ffd46a', '#3a8ac8', '#5ac86a', '#8a4dc8'][Math.floor(hash(i >> 1, (j >> 2) + x) * 5)], x + i, 37 + j, 1, 1); R('#0a0812', x + 3, 36, 1, 22); R('#0a0812', x - 1, 46, 10, 1); K.glow(x + 4, 48, 13, '#c88a5a', 0.05); }
      R('#0a0812', 98, 48, 14, 26); R('#3a2a1e', 99, 50, 12, 24); R('#1a100a', 105, 50, 1, 24); R('#ffd46a', 103, 62, 1, 2); for (let j = 0; j < 3; j++) R('#3a3648', 94 - j * 2, 74 + j * 2, 22 + j * 4, 2);
      for (let x = V.x + 2; x < V.x + V.w; x += 7) { if (x > 90 && x < 118) continue; R('#22202c', x, 54, 2, 22); R('#4a4658', x, 52, 2, 2); R('#4a4658', x + 0.5, 50, 1, 2); } for (const y of [58, 71]) { R('#22202c', V.x, y, 117, 1); R('#22202c', 118, y, 126, 1); }
      const grv = (x, y, k) => { K.shade(x, y + 1, 7, 2); if (k === 1) { R('#3a3a48', x - 1, y - 16, 4, 16); R('#3a3a48', x - 5, y - 12, 12, 3); R('#5a5a6c', x - 1, y - 16, 1, 16); } else { R('#383844', x - 5, y - 11, 10, 11); blob(x, y - 11, 5, '#383844', 4); R('#50505e', x - 5, y - 11, 1, 11); R('#20202a', x - 3, y - 8, 6, 1); R('#20202a', x - 2, y - 5, 4, 1); } R('#3a5a2c', x - 6, y - 1, 12, 2); };
      for (const [x, y, k] of [[-14, 120, 0], [4, 100, 1], [232, 130, 1], [214, 108, 0], [-18, 250, 1], [-6, 280, 0], [234, 240, 0], [236, 290, 1], [20, 304, 0], [44, 318, 1], [150, 314, 0], [190, 308, 1], [116, 322, 0], [-20, 176, 0], [238, 186, 0]]) grv(x, y, k);
      // offene Gräber, Kürbisse, Engel, Laternen, Knochen auf dem Feld
      for (const [x, y] of [[84, 158], [150, 214]]) { K.a(0.9, () => { R('#0c0a08', x - 12, y - 5, 24, 11); R('#3a2e20', x - 13, y - 6, 26, 1); R('#3a2e20', x - 13, y - 6, 1, 12); R('#1a140e', x - 12, y - 5, 24, 3); }); blob(x + 18, y + 2, 7, '#3a2e20', 4); blob(x + 17, y + 1, 5, '#4a3a28', 2.5); R('#6a4a2a', x + 19, y - 8, 1, 9); R('#8a8a9a', x + 18, y - 1, 3, 4); }
      for (const [x, y, s] of [[34, 110, 1], [188, 222, 1.2], [26, 230, 0.9], [44, 214, 1]]) { K.shade(x, y + 3, 6 * s, 2); blob(x, y, 6 * s, '#a84a12', 4.5 * s); blob(x, y, 4 * s, '#e8781e', 4 * s); R('#3a6a2a', x, y - 6 * s, 1, 2); R('#ffe36b', x - 3, y - 2, 2, 1); R('#ffe36b', x + 1, y - 2, 2, 1); R('#ffe36b', x - 2, y + 1, 4, 1); K.glow(x, y, 9, '#ff8a2a', 0.05); }
      { const x = 128, y = 104; K.shade(x, y + 1, 9, 3); R('#5a586a', x - 7, y - 5, 14, 6); R('#7a788c', x - 7, y - 5, 14, 1); R('#8a889c', x - 3, y - 22, 6, 17); R('#a8a6ba', x - 3, y - 22, 2, 17); blob(x, y - 25, 3, '#a8a6ba'); for (let i = 0; i < 9; i++) { R('#8a889c', x - 4 - i, y - 21 - i * 0.6, 1, 9 - i * 0.6); R('#7a788c', x + 4 + i, y - 21 - i * 0.6, 1, 9 - i * 0.6); } }
      for (const [x, y] of [[-14, 150], [230, 210], [70, 104], [140, 296]]) { R('#14101e', x, y - 24, 2, 25); R('#14101e', x - 3, y - 26, 8, 2); R('#ffd46a', x - 2, y - 32, 5, 6); R('#fff4c0', x, y - 30, 2, 3); R('#14101e', x - 3, y - 34, 7, 2); K.glow(x + 1, y - 28, 14, '#ffd46a', 0.05); }
      D.skull(K, 178, 184, '#c8c4b0'); D.skull(K, 46, 176, '#b8b4a0'); R('#c8c4b0', 184, 187, 7, 1); R('#b8b4a0', 52, 179, 6, 1);
      return K.cv;
    },
    // Grasweg wie eine klassische Route: Waldrand, Sandweg mit Abzweig, Mühle, Zäune, Blumenbeete, Felswand mit Höhle
    route(V) {
      const K = kit(V), def = ARENAS.route, LEDGE = 309, G4 = C('#4e9a36', '#5caa40', '#6cba48', '#7cca54', '#92da66'), pathX = y => 108 + Math.sin(y * 0.04) * 8;
      const onPath = (x, y) => Math.min(Math.abs(x - pathX(y)) - 12, (x < pathX(y) ? Math.abs(y - (212 + Math.sin(x * 0.05) * 5)) : 99) - 8, (x > pathX(y) ? Math.abs(y - (128 + Math.sin(x * 0.06) * 4)) : 99) - 8) - nz(x, y, 5) * 2;
      K.each((x, y, b, h) => {
        const pd = onPath(x, y); if (y >= LEDGE && y < LEDGE + 8) return y === LEDGE ? c1('#c4e88a') : y < LEDGE + 6 ? (((x + (y & 1)) & 3) === 0 ? c1('#5a3e20') : pick(0.5 + 0.4 * nz(x, y, 3), b, C('#7a5a30', '#946e40'))) : c1('#2e6a24');
        if (pd < 0 && y < LEDGE) { let c = pick(0.52 + 0.35 * nz(x, y, 4) + (pd < -6 ? 0.1 : 0), b, C('#b8945a', '#cca86c', '#dcbc80', '#ecd098')); if (pd > -2) c = c1('#a07e48'); if (h > 0.985) c = c1('#8e6e42'); if (h < 0.008) c = c1('#fae8bc'); return c; }
        let c = pick(0.46 + 0.36 * nz(x, y, 7) + (nz(x + 60, y, 26) > 0.2 ? 0.1 : -0.04) - (pd < 3 ? 0.12 : 0), b, G4); if (h > 0.976) c = c1('#b0ea80'); else if (h < 0.022) c = c1('#3e8a2c'); return c;
      });
      const { R, blob } = K, tree = (x, y, s) => D.tree(K, x, y, s);
      for (let row = 0; row < 3; row++) for (let x = V.x - 8 + (row & 1) * 9; x < V.x + V.w + 16; x += 18) { const y = -30 + row * 17; if (Math.abs(x - pathX(y)) < 18) continue; tree(x, y, 11); }
      // Mühle links oben, Felswand rechts mit Riss (dort steht das Hindernis)
      K.shade(4, 46, 22, 5); for (let j = 0; j < 42; j++) { const w = 12 + j * 0.12; R(j % 6 === 0 ? '#d8ccb0' : '#f0e8d4', 4 - w, 4 + j, w * 2, 1); R('#c0b292', 4 + w * 0.4, 4 + j, w * 0.6, 1); } for (let j = 0; j < 14; j++) R(j & 1 ? '#a83a2a' : '#c84a34', 4 - 15 + j, 4 - j, 30 - j * 2, 1); R('#5a3a1e', 0, 32, 9, 14); R('#7a5434', 1, 33, 3, 13); R('#7ac0e8', -4, 16, 5, 5); R('#ffffff', -4, 16, 2, 2); R('#7ac0e8', 8, 16, 4, 5);
      for (let y = 78; y < 122; y++) for (let x = 208; x < 243; x++) { const e = 208 + nz(1, y, 5) * 4 + (y < 88 ? (88 - y) * 0.6 : 0); if (x < e) continue; const top = y < 84 + nz(x, 2, 6) * 2; R(top ? '#7cca54' : ['#6a5642', '#7c664e', '#8e765c', '#a08a6c'][Math.max(0, Math.min(3, Math.floor(2 + 2 * nz(x, y, 4) + (x < e + 3 ? 1 : 0))))], x, y, 1, 1); } R('#4a3a2a', 208, 121, 35, 2);
      for (let y = 60; y < 300; y += 21) { tree(-18, y, 11); if (y > 124) tree(236, y + 9, 11); }
      for (let i = 0; i < 230; i++) { const x = Math.round(V.x + hash(i, 71) * V.w), y = Math.round(44 + hash(i, 72) * 280); if (onPath(x, y) < 3 || (y > LEDGE - 4 && y < LEDGE + 9) || (x > 203 && y > 76 && y < 124)) continue; D.grassTuft(K, x, y, '#3a8a2c', '#8ad85c'); }
      for (const [x, y, r] of [[24, 208, 4], [206, 188, 4], [126, 278, 4], [92, 140, 3], [212, 60, 4], [10, 70, 5], [150, 196, 3]]) D.rock(K, x, y, r, '#5a5a66', '#8a8a96', '#b8b8c4');
      for (const [x, y] of [[206, 280], [18, 130]]) { K.shade(x, y + 3, 8, 3); R('#5a3a1e', x - 6, y - 5, 12, 8); R('#7a4e26', x - 6, y - 5, 2, 8); blob(x, y - 5, 6, '#d8a46a', 2.5); blob(x, y - 5, 4, '#a8743a', 1.6); blob(x, y - 5, 2, '#d8a46a', 0.8); }
      const fence = (x0, x1, y) => { for (let x = x0; x <= x1; x += 9) { K.shade(x + 1, y + 2, 3, 1.2, 0.3); R('#e8dcc0', x, y - 8, 3, 10); R('#fffaf0', x, y - 8, 1, 10); R('#fffaf0', x + 0.5, y - 9, 2, 1); } R('#e8dcc0', x0, y - 6, x1 - x0 + 3, 2); R('#e8dcc0', x0, y - 2, x1 - x0 + 3, 2); R('#b8a888', x0, y - 4, x1 - x0 + 3, 1); };
      fence(34, 88, 62); fence(132, 186, 62); fence(14, 64, 298); fence(140, 194, 298);
      for (const [x0, y0] of [[60, 70], [150, 70], [22, 158], [188, 236]]) for (let i = 0; i < 12; i++) D.flower(K, x0 + (i % 4) * 5 + (i >> 2) * 2, y0 + (i >> 2) * 5, ['#ff5a5a', '#ffd84a', '#ff9ad0', '#ffffff'][(i + x0) % 4]);
      blob(pathX(196) + 2, 200, 9, '#a07e48', 4); blob(pathX(196) + 2, 200, 7, '#6aa8dc', 3); R('#e0f4ff', pathX(196) - 2, 199, 4, 1); // Pfütze
      for (let i = 0; i < 60; i++) { const x = Math.round(hash(i, 11) * 250 - 16), y = Math.round(66 + hash(i, 12) * 256); if (onPath(x, y) < 4 || (y >= LEDGE - 3 && y < LEDGE + 9) || (x > 203 && y > 76 && y < 124)) continue; D.flower(K, x, y, ['#ff5a5a', '#ffffff', '#ffd84a', '#ff9ad0', '#8ab0ff'][i % 5]); }
      K.a(0.07, () => { for (const [x, y, r] of [[60, 170, 50], [190, 250, 44]]) blob(x, y, r, '#0a2a4a', r * 0.4); }); // Wolkenschatten
      return K.cv;
    },
    // Inselroute: große Sandbank, Wrack, Steg, Sandburg, Horizont mit Leuchtturm
    island(V) {
      const K = kit(V), def = ARENAS.island, F = def.feet, HOR = 34, S = growShape(F, 4), W9 = growShape(F, 10), FO = growShape(F, 14), SH = growShape(F, 30), GR = growShape(F, -46), SKY = C('#2e88dc', '#4aa0ec', '#6cb8f4', '#92cef8', '#bce4fc', '#e4f6ff');
      K.each((x, y, b, h) => {
        const jx = nz(x, y, 6) * 2.4, jy = nz(y, x, 7) * 2.4; if (y < HOR) return sky(y, V.y, HOR, b, SKY);
        if (inShape(S, x + jx, y + jy)) {
          if (inShape(GR, x + jx * 4, y + jy * 4) && nz(x, y, 12) > -0.25) return h > 0.93 ? c1('#a8dc6a') : pick(0.5 + 0.4 * nz(x, y, 5), b, C('#6aa044', '#7cb450', '#90c65c')); // Dünengras in der Mitte
          const ed = edgeDist(S, x, y); let c = pick(0.52 + 0.36 * nz(x, y, 6) - Math.max(0, 0.25 - ed / 50), b, C('#dcc080', '#e8d094', '#f2dea8', '#faecc0')); if (Math.sin(x * 0.3 + y * 0.85 + nz(x, y, 7) * 4) > 0.94) c = mix(c, c1('#cdb070'), 0.6); if (h > 0.9975) c = c1('#ffffff'); else if (h < 0.0016) c = c1('#ff9ab0'); return c;
        }
        if (inShape(W9, x + jx, y + jy)) return b > 0.5 ? c1('#c4a870') : c1('#b09660'); if (inShape(FO, x + jx * 1.4, y + jy * 1.4)) return h > 0.35 ? c1('#f4ffff') : c1('#a8ecf4');
        const s = inShape(SH, x + jx * 2, y + jy * 2), d = Math.min(1, (y - HOR) / 290); let c = s ? pick(0.55 + nz(x, y, 5) * 0.4, b, C('#2e9cc4', '#40b0d0', '#56c4dc', '#74d6e4')) : pick(0.8 - d * 0.6 + nz(x, y, 10) * 0.25, b, C('#12488e', '#1a5aa4', '#226cba', '#2e80cc', '#4496dc'));
        if (y % 7 === 0 && (x + Math.floor(y / 7) * 5 + 700) % 17 < 4) c = s ? c1('#c0f4f8') : c1('#7ab8ec'); if (y === HOR) c = c1('#f0fcff'); if (Math.abs(x - 196) < 10 - (y - HOR) * 0.02 && y < 90 && h > 0.6) c = c1('#fff8d0'); return c;
      });
      const { R, blob } = K;
      K.glow(196, 2, 28, '#fff0b0', 0.05); blob(196, 2, 12, '#fff8d0'); blob(196, 2, 9, '#ffffff'); for (const [x, y, r] of [[30, -8, 13], [118, 6, 9], [226, 20, 7], [70, 18, 6]]) D.cloud(K, x, y, r, '#cfe6fa', '#f6fbff');
      for (let j = 0; j < 9; j++) R(j < 3 ? '#4aa83e' : j < 6 ? '#8a9a5a' : '#c8b078', 14 - j * 2.4, HOR - 9 + j, 40 + j * 4.8, 1); R('#ffffff', 44, HOR - 30, 6, 22); R('#d4dce8', 48, HOR - 30, 2, 22); for (const y of [HOR - 25, HOR - 16]) R('#d83a3a', 44, y, 6, 4); R('#3a3a4a', 42, HOR - 32, 10, 2); R('#ffe36b', 45, HOR - 36, 4, 4); R('#3a3a4a', 44, HOR - 38, 6, 2); D.tree(K, 26, HOR - 16, 5);
      for (let j = 0; j < 5; j++) R('#7aa0c8', 150 - j * 3, HOR - 5 + j, 24 + j * 6, 1); R('#ffffff', 96, HOR - 9, 1, 9); for (let j = 0; j < 8; j++) R('#ffffff', 97, HOR - 9 + j, 1 + j * 0.7, 1); R('#8a4a2a', 92, HOR - 1, 12, 2);
      for (const [x, y, r] of [[-14, 92, 9], [230, 96, 10], [236, 286, 9], [-16, 300, 8], [148, 60, 6], [64, 72, 5]]) { blob(x, y + 2, r + 4, '#f0ffff', r * 0.55); D.rock(K, x, y, r, '#4a4c58', '#6e7280', '#989cac', r > 8 ? '#5a9a4a' : null); }
      // Wrack rechts, Steg unten links
      K.a(0.35, () => blob(226, 238, 16, '#0a3a6a', 5)); for (let j = 0; j < 22; j++) { const w = 26 - Math.abs(j - 14) * 0.9; R(j % 4 === 0 ? '#3a2414' : j < 4 ? '#9a6a3e' : '#6a4426', 228 - w / 2 + j * 0.4, 212 + j, w, 1); } for (let i = 0; i < 5; i++) R('#2a1a0c', 218 + i * 5, 218, 2, 10); R('#5a3a1e', 226, 178, 3, 36); R('#5a3a1e', 214, 188, 26, 2); for (let j = 0; j < 14; j++) R(j % 5 === 4 ? '#c8c0a8' : '#e8e0c8', 216, 190 + j, 11 - (j > 9 ? (j - 9) * 2 : 0), 1); R('#1a1a24', 229, 178, 9, 6); R('#ffffff', 232, 180, 3, 2);
      for (let i = 0; i < 6; i++) { const x = -26 + i * 7, y = 270 + i * 1.5; R('#7a5434', x, y, 6, 12); R('#9a7048', x, y, 6, 2); R('#4a2e18', x + 5, y, 1, 12); } for (const [x, y] of [[-20, 284], [4, 288]]) R('#4a2e18', x, y, 3, 9); R('#d83a3a', -26, 262, 14, 6); R('#ffffff', -26, 264, 14, 2);
      // Strand: Sandburg, Handtuch, Muscheln, Seesterne, Spuren, Treibholz
      K.shade(132, 278, 12, 3); R('#d0b070', 121, 268, 22, 10); R('#e8d094', 121, 268, 22, 2); for (const x of [119, 129, 139]) { R('#d0b070', x, 260, 6, 18); R('#f2dea8', x, 260, 2, 18); for (let i = 0; i < 6; i += 2) R('#e8d094', x + i, 258, 1, 2); } R('#8a6a3a', 130, 272, 4, 6); R('#d83a3a', 132, 250, 5, 3); R('#5a3a1e', 131, 250, 1, 8);
      K.shade(66, 214, 11, 5, 0.2); for (let i = 0; i < 18; i++) R(i % 6 < 3 ? '#ff6a5a' : '#fff4e0', 56 + i, 206 + i * 0.2, 1, 14); 
      for (const [x, y, c] of [[54, 280, '#ff8a4a'], [176, 160, '#ff6a8a'], [108, 108, '#ff8a4a'], [204, 238, '#ff6a8a']]) { R(c, x - 3, y, 7, 1); R(c, x, y - 3, 1, 4); R(c, x - 2, y + 1, 1, 2); R(c, x + 2, y + 1, 1, 2); R('#ffe0c0', x, y, 1, 1); }
      for (const [x, y] of [[86, 288], [150, 112], [12, 204], [198, 262], [118, 238]]) { blob(x, y, 3, '#ffe0e8', 2); R('#ff9ab0', x - 2, y, 1, 1); R('#ff9ab0', x, y - 1, 1, 2); R('#ff9ab0', x + 2, y, 1, 1); }
      K.shade(174, 276, 12, 2, 0.25); for (let i = 0; i < 24; i++) { R('#8a6a48', 162 + i, 272 - i * 0.15, 1, 4); R('#b8946a', 162 + i, 272 - i * 0.15, 1, 1); } K.a(0.7, () => { for (let i = 0; i < 18; i++) R('#cdb070', 74 + i * 5, 230 + Math.sin(i * 0.4) * 10 + (i & 1) * 3, 2, 1); });
      return K.cv;
    },
    // Felsenhöhle mit Mine: Stützbalken, Schienen in zwei Stollen, unterirdischer Fall, Pilze, Kristalladern
    cave(V) {
      const K = kit(V), def = ARENAS.cave, F = def.feet, FL = growShape(F, 7), RM = growShape(F, 13), [cx, cy] = shapeCenter(F), ry = def.cart.y;
      const tun = (x, y) => Math.abs(y - ry + 4) < 17 && (x < cx - 96 || x > cx + 94);
      K.each((x, y, b, h) => {
        const jx = nz(x, y, 5) * 3.4, jy = nz(y, x, 6) * 2.4, v = Math.hypot((x - cx) / 150, (y - cy) / 170), lit = Math.max(0, 1 - Math.hypot((x - 108) / 62, (y - 172) / 44)), fl = inShape(FL, x + jx, y + jy);
        if (fl || (tun(x, y) && Math.abs(y - ry + 2) < 12)) {
          let c = pick(0.44 + 0.3 * nz(x, y, 6) - v * 0.32 + lit * 0.38 + (fl ? 0 : -0.25), b, C('#2a211c', '#3a2e26', '#4c3d32', '#5e4c3e', '#72604c', '#8a765e'));
          const st = hash(x >> 2, y >> 2); if (st > 0.95) c = (y & 3) === 0 ? mix(c, c1('#ffffff'), 0.18) : mix(c, c1('#000000'), 0.18); if (Math.abs(nz(x, y, 10)) < 0.03 && nz(x + 33, y, 14) > 0.3) c = c1('#1c1512'); if (h > 0.988) c = c1('#9a8870'); return c;
        }
        if (inShape(RM, x + jx, y + jy)) return y < cy + 40 ? (((y + (x >> 2)) % 4) ? pick(0.5 + 0.4 * nz(x, y, 3), b, C('#4a3c34', '#5e4e44', '#74625a')) : c1('#3a2e28')) : c1('#2a201c');
        if (y > 44 && y < 96 && Math.abs(x - 184) < 7) return pick(0.5 + 0.5 * Math.sin(x * 1.6 + y * 0.2), b, C('#2a5a8a', '#4a8ab8', '#8ac4e4', '#d4f0ff')); // Fall in der Wand
        const r = nz(x, y, 7) + nz(y, x, 3) * 0.5 + (y < 96 ? Math.sin(y * 0.35 + nz(x, y, 13) * 3) * 0.3 : 0); let c = pick(0.48 + r * 0.34 - v * 0.24, b, C('#0e0b0f', '#171217', '#221a1e', '#30262a', '#40343a')); const vn = Math.abs(nz(x * 0.8 + 40, y, 13)); if (vn < 0.05 && nz(x, y + 50, 17) > 0.3) c = vn < 0.02 ? c1('#b08aff') : mix(c, c1('#6a4ac0'), 0.6); return c;
      });
      const { R, blob, ctx } = K;
      K.a(0.07, () => { for (let y = V.y; y < 178; y++) { const w = 16 + (y + 30) * 0.32; R('#fff0c0', 108 - w / 2, y, w, 1); } }); R('#0a080a', 92, V.y, 34, 4); K.glow(184, 96, 14, '#8ac4e4', 0.05); blob(184, 97, 12, '#3a7aa8', 3); blob(184, 96, 7, '#d4f0ff', 1.5);
      for (let i = 0; i < 30; i++) { const x = Math.round(V.x + hash(i, 21) * V.w), l = 10 + Math.round(hash(i, 22) * 30); if (Math.abs(x - 109) < 22) continue; for (let j = 0; j < l; j++) { const w = Math.max(1, Math.round((1 - j / l) * 5)); R('#120e12', x - w, V.y + j, w * 2 + 1, 1); R('#4a3c40', x - w, V.y + j, 1, 1); } }
      // Stützbalken der Mine
      for (const x of [30, 78, 140]) { R('#2e1c10', x - 4, 40, 8, 48); R('#6a4626', x - 4, 40, 3, 48); R('#8a6038', x - 4, 40, 1, 48); for (let y = 46; y < 86; y += 9) R('#2e1c10', x - 3, y, 5, 1); } for (const [a, b2] of [[24, 86], [72, 148]]) { R('#2e1c10', a, 34, b2 - a, 8); R('#7a5430', a, 34, b2 - a, 3); } for (const x of [54, 110]) { R('#2a2a34', x, 42, 1, 8); R('#3a3a46', x - 3, 50, 7, 8); R('#ffd46a', x - 2, 51, 5, 5); K.glow(x, 54, 18, '#ffb84a', 0.07); }
      R('#1a1210', 92, 56, 34, 30); R('#3a2a20', 94, 58, 30, 28); for (let i = 0; i < 8; i++) R('#2a1c14', 94 + i * 4, 58, 1, 28); R('#8a6038', 92, 56, 34, 2); for (const [x, y] of [[99, 66], [111, 72]]) { R('#ffd04d', x, y, 3, 3); R('#fff4a0', x, y, 1, 1); }
      // Stollenöffnungen, Schienen
      for (const s of [-1, 1]) { const x = s < 0 ? -9 : 224; R('#2e1c10', x - 3, ry - 30, 7, 40); R('#7a5430', x - 3, ry - 30, 2, 40); const x0 = s < 0 ? V.x : 221; R('#2e1c10', x0, ry - 34, 24, 7); R('#7a5430', x0, ry - 34, 24, 2); K.a(0.55, () => R('#000000', s < 0 ? V.x : 228, ry - 27, 16, 34)); }
      for (let x = V.x; x < V.x + V.w; x += 9) { R('#241610', x, ry - 6, 5, 13); R('#5a3e26', x, ry - 6, 4, 12); R('#7a5838', x, ry - 6, 4, 1); } for (const y of [ry - 4, ry + 3]) { R('#1a1a22', V.x, y + 2, V.w, 1); R('#6a6a78', V.x, y, V.w, 2); R('#b0b0c0', V.x, y, V.w, 1); }
      for (const [x, y, k] of [[-14, 120, 0], [230, 126, 1], [234, 180, 0], [-20, 180, 1], [228, 296, 1], [-14, 296, 0], [70, 318, 1], [150, 320, 0]]) D.cluster(K, x, y, ...(k ? ['#4a9ae0', '#c8ecff', '#1e4a7a', '#7ad0ff'] : ['#8a5ae0', '#dcc0ff', '#3e2278', '#b07aff']));
      for (const [x, y, hh] of [[-22, 330, 30], [4, 330, 18], [238, 330, 34], [214, 330, 18], [40, 330, 12], [186, 330, 14]]) for (let j = 0; j < hh; j++) { const w = Math.max(1, Math.round((1 - j / hh) * 6)); R('#221a1e', x - w, y - j, w * 2 + 1, 1); R('#4a3c40', x - w, y - j, 1, 1); }
      for (const [x, y] of [[26, 118], [196, 274], [36, 286], [142, 292], [206, 172]]) { K.glow(x, y - 3, 9, '#5affc8', 0.07); R('#c8ffe8', x, y - 3, 2, 4); blob(x + 0.5, y - 4, 4, '#2ac89a', 2.4); R('#a0ffe0', x - 1, y - 6, 2, 1); R('#c8ffe8', x + 5, y - 1, 1, 2); blob(x + 5, y - 2, 2, '#2ac89a', 1.4); }
      K.shade(62, 206, 9, 3); R('#5a3e26', 54, 196, 16, 10); R('#8a6038', 54, 196, 16, 2); R('#3a2414', 61, 196, 1, 10); R('#8a8a9a', 72, 194, 9, 2); R('#6a4626', 76, 196, 1, 10); for (const [x, y] of [[150, 214], [100, 288], [30, 180], [186, 118]]) { R('#ffd04d', x, y, 2, 2); R('#fff4a0', x, y, 1, 1); R('#c8922c', x + 4, y + 2, 2, 1); }
      return K.cv;
    },
    // Verlies: Ziegelwand mit Zellen und Bannern, Teppich, Bannkreis um den Schalter, Regale, Ketten
    dungeon(V) {
      const K = kit(V), def = ARENAS.dungeon, X0 = -9, X1 = 225, YT = 34, YF = 94, YB = 304, sw = def.sw;
      const cap = (u, v, b) => (((u + 1200) % 14) === 0 || ((v + 700) % 7) === 0) ? c1('#4e4a58') : pick(0.3 + hash(Math.floor(u / 14), Math.floor(v / 7)) * 0.5, b, C('#7e7a8a', '#9490a0', '#aaa6b6', '#c0bcca'));
      K.each((x, y, b, h) => {
        if (x < X0 || x >= X1 || y < YT || y >= 324) { if (x >= 88 && x < 128 && y < YT) return x < 94 || x >= 122 ? cap(x, y, b) : pick(0.4 + 0.3 * nz(x, y, 4), b, C('#1c1a2c', '#26243a', '#2e2c44')); return h > 0.985 ? c1('#1e1626') : c1('#100a14'); }
        if (y < YT + 8) return cap(x, y, b);
        if (y < YF) { const r = Math.floor((y - YT) / 7), bx = (x + (r & 1) * 7 + 1400) % 14, m = (y - YT) % 7 === 0 || bx === 0; let c = m ? c1('#161422') : pick(0.36 + 0.26 * nz(x, y, 6) + (hash(Math.floor((x + (r & 1) * 7 + 1400) / 14), r) - 0.5) * 0.5 + (bx === 1 || (y - YT) % 7 === 1 ? 0.14 : 0), b, C('#2a283e', '#36344c', '#42405a', '#504e6a')); return y > YF - 5 ? mix(c, c1('#0a0810'), (y - YF + 5) * 0.12) : c; }
        if (x < X0 + 10 || x >= X1 - 10) return cap(y, x, b); if (y >= YB) return y < YB + 3 ? c1('#d0ccda') : cap(x, y, b);
        const d = Math.hypot(x - sw.x, (y - sw.y) * 1.3), carpet = Math.abs(x - 108) < 15 && y < 176; let c;
        if (carpet) { const e = Math.abs(x - 108); c = e > 13 ? c1('#c8922c') : e > 11 ? c1('#5a1420') : ((x + y) % 12 === 0 || (x - y + 1200) % 12 === 0) ? c1('#a83a3a') : pick(0.5 + 0.3 * nz(x, y, 4), b, C('#701a26', '#84202e', '#982a36')); if (nz(x, y, 7) > 0.66) c = mix(c, c1('#2a1018'), 0.4); }
        else { const tx = Math.floor((x + 1200) / 13), ty = Math.floor(y / 11), ex = (x + 1200) % 13, ey = y % 11, w = hash(tx, ty); c = pick(0.42 + 0.2 * nz(x, y, 7) + (w - 0.5) * 0.4, b, C('#2a2a42', '#343450', '#3e3e5c', '#4a4a6a', '#58587a')); if (ex === 0 || ey === 0) c = c1('#1a1828'); else if (ex === 1 || ey === 1) c = mix(c, c1('#a8a8d0'), 0.16); if (w > 0.9 && Math.abs(nz(x, y, 5)) < 0.08) c = c1('#1a1828'); if (nz(x * 0.7, y, 12) > 0.6) c = mix(c, c1('#3a5a3a'), 0.3); }
        if (Math.abs(d - 30) < 1.2 || Math.abs(d - 24) < 0.7) c = mix(c, c1('#6a8aff'), 0.75); else if (d < 30 && d > 24 && Math.sin(Math.atan2(y - sw.y, x - sw.x) * 12) > 0.55) c = mix(c, c1('#6a8aff'), 0.5);
        const ao = Math.min(x - X0 - 10, X1 - 11 - x, (y - YF) * 0.9); if (ao < 9) c = mix(c, c1('#07060c'), 0.5 * (1 - ao / 9)); return c;
      });
      const { R, blob } = K;
      R('#14121e', 90, 44, 36, 50); for (let i = 0; i < 8; i++) R(i & 1 ? '#6a4424' : '#80542c', 92 + i * 4, 46, 4, 48); R('#a86a32', 92, 46, 32, 1); for (const y of [54, 82]) { R('#4a4856', 92, y, 32, 3); R('#8a88a0', 92, y, 32, 1); } R('#14121e', 107, 46, 1, 48); for (const x of [103, 110]) { R('#c8a040', x, 68, 3, 4); R('#ffe08a', x, 68, 1, 1); } blob(108, 46, 18, '#5a5668', 5); blob(108, 47, 15, '#80542c', 4);
      // Zellen, Banner, Ketten
      const cell = (x, w) => { R('#07060c', x, 54, w, 40); D.skull(K, x + w * 0.7, 88, '#c8c4b4', '#07060c'); for (let q = x + 1; q < x + w; q += 5) { R('#4a4856', q, 54, 2, 40); R('#a09eb4', q, 54, 1, 40); } R('#5a5668', x - 2, 52, w + 4, 3); R('#5a5668', x, 72, w, 2); }; cell(8, 30); cell(162, 34);
      for (const [x, c] of [[62, '#2e4a9a'], [146, '#2e4a9a']]) { R('#c8a040', x - 7, 46, 14, 2); R(c, x - 6, 48, 12, 28); R('#1e3068', x + 3, 48, 3, 28); for (let i = 0; i < 6; i++) { R(c, x - 6 + i, 76 + i, 1, 1); R('#1e3068', x + 5 - i, 76 + i, 1, 1); } for (let j = 0; j < 9; j++) { const w = 4 - Math.abs(j - 4); R('#ffd04d', x - w, 54 + j, w * 2 + 1, 1); } R(c, x - 1, 57, 3, 3); }
      for (const x of [46, 206]) for (let j = 0; j < 22; j++) R(j & 1 ? '#8a88a0' : '#4a4856', x + (j & 2 ? 1 : 0), 48 + j, 2, 1);
      // Ausstattung am Rand: Regal, Streckbank, Säcke, Schlüssel, Knochen, Pfeillöcher
      K.shade(16, 218, 9, 4); R('#4a2e18', 4, 194, 11, 26); R('#6a4424', 4, 194, 11, 2); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) R(['#a83a3a', '#3a6aa8', '#c8a040', '#4a8a4a', '#7a4a9a'][(i * 3 + j) % 5], 5 + i * 2 + (i > 1 ? 1 : 0), 198 + j * 7, 2, 5);
      K.shade(206, 250, 9, 4); for (const [x, y] of [[202, 246], [209, 250]]) { blob(x, y, 6, '#8a7450', 5); blob(x - 1, y - 1, 4, '#b89a6a', 3.5); R('#5a4630', x - 1, y - 6, 3, 2); }
      const key = (x, y) => { R('#8a6a1a', x, y, 5, 4); R('#ffd04d', x + 1, y + 1, 3, 2); R('#ffd04d', x + 5, y + 2, 6, 1); R('#ffd04d', x + 9, y + 3, 1, 2); R('#ffd04d', x + 7, y + 3, 1, 1); }; key(150, 122); for (const [x, y] of [[72, 284], [146, 216], [30, 156]]) { R('#d8d4c8', x, y, 8, 1); R('#d8d4c8', x - 1, y - 1, 2, 3); R('#d8d4c8', x + 7, y - 1, 2, 3); } D.skull(K, 88, 288); for (const [x, y] of [[62, 176], [170, 240], [118, 282]]) { R('#c8a040', x, y, 3, 2); R('#ffe08a', x, y, 1, 1); R('#c8a040', x + 5, y + 3, 3, 2); }
      for (let y = 116; y < 296; y += 26) for (const x of [X0 + 4, X1 - 7]) { R('#1a1828', x, y, 3, 4); R('#07060c', x + 1, y + 1, 1, 2); }
      K.a(0.35, () => { for (const [x0, d] of [[X0 + 10, 1], [X1 - 11, -1]]) for (let r = 0; r < 26; r += 4) { for (let q = 0; q < r; q++) R('#d8d4e8', x0 + d * q, YF + r - q, 1, 1); } }); // Spinnweben
      return K.cv;
    },
    // Stufenpyramide im Dschungel: Boden, Terrasse, Altar mit Treppen auf allen Seiten; Mauern nach vorn sichtbar, Schatten am Fuß
    pyramid(V) {
      const K = kit(V), def = ARENAS.pyramid, F = def.feet, FL = growShape(F, 7), RM = growShape(F, 15), [L1, L2] = def.levels, HOR = 48;
      const inR = (l, x, y, g = 0) => x >= l.x0 - g && x <= l.x1 + g && y >= l.y0 - g && y <= l.y1 + g;
      const stone = (x, y, b, z) => { const s = z === 2 ? 11 : 14, t = z === 2 ? 9 : 11, ty = Math.floor((y + 700) / t), tx = Math.floor((x + 700 + (ty & 1) * (s >> 1)) / s), ex = (x + 700 + (ty & 1) * (s >> 1)) % s, ey = (y + 700) % t, w = hash(tx + z * 9, ty); let c = pick(0.42 + 0.18 * nz(x, y, 6) + (w - 0.5) * 0.42, b, z === 2 ? C('#a88e5c', '#bca26c', '#d0b67e', '#e4cc94', '#f4e0ac') : C('#7c7a62', '#8e8c72', '#a2a084', '#b6b496', '#cac8aa')); if (ex === 0 || ey === 0) c = hash(x >> 1, y) > 0.55 ? c1('#5a8a3c') : c1(z === 2 ? '#7a6238' : '#56543e'); else if (ex === 1 || ey === 1) c = mix(c, c1('#ffffff'), 0.2); if (w > 0.9 && ex > 3 && ex < s - 3 && ey > 2 && ey < t - 2 && hash(x, y) > 0.45) c = mix(c, c1('#4a3c24'), 0.55); { const ms = nz(x + 30, y, 10) + (b - 0.5) * 0.4; if (ms > 0.6) c = mix(c, c1('#5a9a3e'), 0.55); } return c; };
      const face = (x, y, l, b, q) => { const r = Math.floor((y - l.y1) / 6), e = (x + 700 + (r & 1) * 6) % 12 === 0 || (y - l.y1) % 6 === 0; let c = e ? c1('#2e2c20') : pick(0.45 + 0.25 * nz(x, y, 4) - q * 0.35, b, l.z === 2 ? C('#5e4e2e', '#766238', '#8e7846', '#a68e56') : C('#403e30', '#524f3e', '#66634e', '#7a765e')); if (y - l.y1 < 2) c = l.z === 2 ? c1('#fff0c0') : c1('#dcdabc'); return nz(x, y * 0.4, 7) > 0.55 ? mix(c, c1('#3e7a2e'), 0.7) : c; };
      K.each((x, y, b, h) => {
        for (const s of def.stairs) if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) { // Stufen: hell oben, dunkle Setzstufe
          const ns = s.d === 's' || s.d === 'n', len = ns ? s.y1 - s.y0 : s.x1 - s.x0, up = s.d === 's' ? y - s.y0 : s.d === 'n' ? s.y1 - y : s.d === 'w' ? s.x1 - x : x - s.x0, side = ns ? Math.min(x - s.x0, s.x1 - x) : Math.min(y - s.y0, s.y1 - y); // up = Abstand vom oberen Ende
          const top = s.hi === 2; if (side < 4) return side === 0 ? c1('#2e2c20') : side === 1 ? c1(top ? '#fff0c0' : '#e4e2c4') : pick(0.5 + 0.3 * nz(x, y, 4) - up / len * 0.2, b, top ? C('#a88e5c', '#c4aa72') : C('#8e8c72', '#a8a68a'));
          const st = 4, k = up % st; let c = pick(0.72 - up / len * 0.42 + (hash(x >> 2, Math.floor(up / st)) - 0.5) * 0.14, b, top ? C('#7a6238', '#96804c', '#b69c64', '#d4ba80', '#f0d89c') : C('#5c5a46', '#74725a', '#8e8c70', '#a8a688', '#c4c2a2'));
          if (s.d === 's') { if (k === st - 1) c = mix(c, c1('#1a1810'), 0.62); else if (k === 0) c = mix(c, c1('#ffffff'), 0.28); } else if (k === 0) c = mix(c, c1('#1a1810'), 0.45); else if (k === 1) c = mix(c, c1('#ffffff'), 0.2);
          return c;
        }
        if (inR(L2, x, y)) { const ed = Math.min(x - L2.x0, L2.x1 - x, y - L2.y0, L2.y1 - y); if (ed < 3) return ed === 0 ? c1('#7a6238') : c1('#ffe8b0'); const d = Math.hypot(x - 108, (y - 194) * 1.3); if (d < 27 && (d > 24.5 || (d > 15 && d < 16.5))) return c1('#2ab8a0'); if (d < 24.5 && d > 16.5 && Math.sin(Math.atan2(y - 194, x - 108) * 8) > 0.6) return c1('#ffd04d'); return stone(x, y, b, 2); }
        if (x >= L2.x0 && x <= L2.x1 && y > L2.y1 && y <= L2.y1 + L2.h) return face(x, y, L2, b, (y - L2.y1) / L2.h);
        if (inR(L1, x, y)) { const ed = Math.min(x - L1.x0, L1.x1 - x, y - L1.y0, L1.y1 - y); if (ed < 3) return ed === 0 ? c1('#4a4836') : c1('#dcdabc'); let c = stone(x, y, b, 1); if (y > L2.y1 + L2.h && y < L2.y1 + L2.h + 7 && x > L2.x0 - 2 && x < L2.x1 + 5) c = mix(c, c1('#14120c'), 0.5 - (y - L2.y1 - L2.h) * 0.06); if (x > L2.x1 && x < L2.x1 + 6 && y > L2.y0 && y <= L2.y1 + L2.h) c = mix(c, c1('#14120c'), 0.42 - (x - L2.x1) * 0.06); return c; }
        if (x >= L1.x0 && x <= L1.x1 && y > L1.y1 && y <= L1.y1 + L1.h) return face(x, y, L1, b, (y - L1.y1) / L1.h);
        const jx = nz(x, y, 6) * 3, jy = nz(y, x, 7) * 3;
        if (y >= HOR + 6 && inShape(FL, x + jx, y + jy)) { // Dschungelboden: Erde, Gras, Steinplatten zu den Treppen
          const pl = (Math.abs(x - 108) < 20 && (y > 284 || y < 122)) || (Math.abs(y - 205) < 16 && (x < 10 || x > 206)); let c;
          if (pl && hash(Math.floor((x + 700) / 9), Math.floor(y / 7)) > 0.22) { const e = (x + 700) % 9 === 0 || y % 7 === 0; c = e ? c1('#4a6a34') : pick(0.45 + 0.25 * nz(x, y, 4) + (hash(Math.floor((x + 700) / 9), Math.floor(y / 7)) - 0.5) * 0.4, b, C('#77745a', '#8c8a6e', '#a4a284')); }
          else { const g = nz(x + 10, y, 12) + nz(y, x, 4) * 0.14 + (b - 0.5) * 0.22; c = g > -0.3 ? pick(0.44 + 0.34 * nz(x, y, 6), b, C('#2a5e28', '#357230', '#42863a', '#529a44', '#68b052')) : pick(0.5 + 0.4 * nz(x, y, 4), b, C('#5a4428', '#6c5434', '#806442')); if (h > 0.985) c = c1('#8ace60'); }
          if (y > L1.y1 + L1.h && y < L1.y1 + L1.h + 9 && x > L1.x0 - 3 && x < L1.x1 + 7) c = mix(c, c1('#0a0e06'), 0.55 - (y - L1.y1 - L1.h) * 0.055); if (x > L1.x1 && x < L1.x1 + 9 && y > L1.y0 && y <= L1.y1 + L1.h + 2) c = mix(c, c1('#0a0e06'), 0.45 - (x - L1.x1) * 0.045);
          return c;
        }
        if (y >= HOR && inShape(RM, x + jx, y + jy)) { const l = hash(x >> 1, y >> 1); return l > 0.8 ? c1('#5ab446') : l > 0.5 ? c1('#2f7a2a') : l > 0.2 ? c1('#1f5220') : c1('#143a16'); }
        if (y >= HOR) { const n = nz(x, y, 7); return hash(x >> 1, y >> 1) > 0.985 ? c1('#4a9a3a') : pick(0.45 + 0.4 * n, b, C('#081a0c', '#0e2812', '#153618', '#1e4820')); }
        for (const wx of [2, 214]) { const w = Math.abs(x - wx); if (y > 2 && w < 11) return pick(0.5 + 0.45 * Math.sin(x * 1.5 + y * 0.16) + (w < 4 ? 0.12 : 0), b, C('#4a9ac8', '#7abce0', '#b4def4', '#eefaff')); if (y > -2 && w < 17) return pick(0.5 + 0.4 * nz(x, y, 4), b, C('#2e3a34', '#42524a', '#5a6c60')); }
        const f1 = 16 + Math.sin(x * 0.08) * 7 + Math.sin(x * 0.21) * 4, f2 = 32 + Math.sin(x * 0.1 + 2) * 6 + Math.abs(Math.sin(x * 0.25)) * 5; if (y > f2) return pick(0.5 + 0.4 * nz(x, y, 3), b, C('#143a18', '#1e4e22', '#2a642c', '#388038')); if (y > f1) return pick(0.5 + 0.4 * nz(x, y, 4), b, C('#3e8058', '#529668', '#68aa78'));
        return sky(y, V.y, 30, b, C('#8ad4e4', '#b0e6e0', '#e0f6d0', '#fff6c4'));
      });
      const { R, blob } = K;
      for (const x of [2, 214]) { blob(x, 54, 20, '#2e7aa8', 5); blob(x, 53, 14, '#8acae8', 3); blob(x, 51, 10, '#ffffff', 2); K.glow(x, 50, 18, '#d8f4ff', 0.05); }
      // Steinköpfe an der Terrassenwand (schießen, wenn der Schalter gedrückt wird), Feuerschalen, Reliefs
      for (const x of [36, 180]) { K.shade(x, 137, 11, 3); R('#56543e', x - 9, 116, 18, 22); R('#a2a084', x - 9, 116, 18, 3); R('#8e8c72', x - 9, 119, 4, 19); R('#2e2c20', x - 5, 122, 4, 4); R('#2e2c20', x + 2, 122, 4, 4); R('#2ab8a0', x - 4, 123, 2, 2); R('#2ab8a0', x + 3, 123, 2, 2); R('#46442f', x - 1, 125, 2, 5); R('#2e2c20', x - 5, 131, 11, 3); for (let i = 0; i < 5; i++) R('#dcdabc', x - 4 + i * 2, 131, 1, 2); R('#c8a040', x - 9, 113, 18, 3); R('#ffd04d', x - 9, 113, 18, 1); for (let i = 0; i < 4; i++) R(['#d83a3a', '#2ab8a0', '#ffd04d', '#3a7ae8'][i], x - 8 + i * 5, 106, 2, 7); }
      for (let x = 34; x < 184; x += 14) { if (x > 84 && x < 128) continue; R('#2e2c20', x, 267, 8, 7); R('#8e8c72', x + 1, 268, 6, 5); R('#2e2c20', x + 2, 269, 2, 2); R('#2e2c20', x + 5, 270, 1, 2); }
      for (let x = 74; x < 142; x += 10) { if (x > 90 && x < 122) continue; R('#c8a040', x, 222, 5, 6); R('#ffe08a', x, 222, 5, 1); R('#5e4e2e', x + 2, 224, 1, 3); }
      for (const [x, y] of [[84, 292], [132, 292], [84, 114], [132, 114]]) { K.shade(x, y + 2, 6, 2); R('#56543e', x - 3, y - 6, 6, 8); R('#a2a084', x - 3, y - 6, 2, 8); R('#c8a040', x - 5, y - 9, 10, 3); R('#ffd04d', x - 5, y - 9, 10, 1); }
      // Dschungel ringsum
      for (let i = 0; i < 40; i++) blob(V.x + hash(i, 1) * V.w, V.y + hash(i, 2) * 16 - 4, 8 + hash(i, 3) * 9, ['#174a1c', '#1f5a22', '#2a6e28', '#3a8a30'][i % 4], 4 + hash(i, 4) * 5);
      const jt = (x, y, h, s) => { K.shade(x, y + 1, 10, 3); for (let j = 0; j < h; j++) { const q = x + Math.sin(j / h * 1.4) * 6 * s; R('#4a3018', q - 2, y - j, 4, 1); R('#8a6238', q - 2, y - j, 1, 1); if (j % 5 === 0) R('#2e1c0c', q - 2, y - j, 4, 1); } const tx = x + Math.sin(1.4) * 6 * s; for (const a of [-3, -2.5, -1.9, -1.3, -0.7, -0.15, 0.35, -3.5]) for (let q = 0; q < 20; q++) { const px = tx + Math.cos(a) * q, py = y - h + Math.sin(a) * q * 0.6 + q * q * 0.035; R(q % 3 ? '#2a7a2c' : '#1a5420', px, py, 2, 3); R('#5ab446', px, py, 1, 1); } };
      for (const [x, y, h, s] of [[-30, 118, 46, 1], [250, 126, 50, -1], [-32, 236, 44, 1], [252, 246, 46, -1], [-28, 368, 48, 1], [246, 372, 50, -1], [-46, 178, 44, 1], [264, 190, 46, -1], [-46, 304, 46, 1], [262, 314, 46, -1]]) jt(x, y, h, s);
      for (const [x, y] of [[-26, 78], [-30, 170], [244, 180], [-28, 300], [246, 306], [20, 374], [70, 376], [124, 376], [176, 375], [40, 58], [80, 56], [140, 56], [182, 58], [-44, 122], [258, 98], [-42, 246], [260, 250], [-44, 366], [262, 372], [-10, 388], [48, 390], [100, 388], [152, 391], [206, 388]]) D.fern(K, x, y, 1.6, '#4aa03a', '#1f5a22');
      for (const [x, y, c] of [[-26, 140, '#ff5a8a'], [242, 152, '#ffb02e'], [-24, 270, '#ffb02e'], [244, 282, '#ff5a8a'], [100, 372, '#d45bff'], [150, 370, '#ff5a8a'], [6, 366, '#ffb02e']]) { for (let i = 0; i < 5; i++) blob(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 3, 2.5, c, 2); blob(x, y, 1.6, '#fff0a0'); }
      for (const [x, y, r] of [[26, 300, 5], [192, 336, 6], [226, 224, 5], [-14, 172, 5], [120, 338, 4], [40, 88, 5], [196, 80, 5]]) D.rock(K, x, y, r, '#4a4c3e', '#6a6c58', '#94967c', '#4aa03a');
      for (let i = 0; i < 90; i++) { const x = Math.round(-20 + hash(i, 61) * 256), y = Math.round(72 + hash(i, 62) * 280); if (inR(L1, x, y, 10) || y > 258 && y < 284 && x > 20 && x < 196) continue; if (i % 4) D.grassTuft(K, x, y, '#2a6a28', '#7ac858'); else D.flower(K, x, y, ['#ff5a8a', '#ffd84a', '#ffffff'][i % 3]); }
      for (const [x, l] of [[46, 14], [66, 11], [150, 15], [170, 10]]) for (let j = 0; j < l; j++) { R(j % 4 === 3 ? '#8ad66a' : '#2f7a2a', x + Math.sin(j * 0.5) * 1.5, 262 + j, 2, 1); }
      return K.cv;
    }
  };
  const bgCache = {};
  const bg = id => bgCache[id] || (bgCache[id] = PAINT[id](ARENAS[id].view || { x: 0, y: 0, w: 216, h: 288 }));


  // ======== Sprites: einmal gezeichnet, dann nur noch kopiert ========
  const SPR = new Map();
  // fn(R, disc, ctx) zeichnet um (0, 0) = Fußpunkt; ox, oy = Lage des Fußpunkts im Bild
  function spr(key, w, h, ox, oy, fn) {
    let s = SPR.get(key); if (s) return s;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'); ctx.translate(ox, oy);
    const R = (c, x, y, ww = 1, hh = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), ww, hh); };
    const disc = (x, y, r, c, ry = r) => { ctx.fillStyle = c; for (let j = -Math.ceil(ry); j <= ry; j++) { const q = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); if (q > 0) ctx.fillRect(Math.round(x - q), Math.round(y + j), q * 2 + 1, 1); } };
    fn(R, disc, ctx); s = { cv, ox, oy }; SPR.set(key, s); return s;
  }
  const put = (g, s, x, y) => g.ctx.drawImage(s.cv, Math.round(x) - s.ox, Math.round(y) - s.oy);
  const al = (g, v, fn) => { const o = g.ctx.globalAlpha; g.ctx.globalAlpha = o * v; fn(); g.ctx.globalAlpha = o; };
  const lit = (g, fn) => { g.ctx.globalCompositeOperation = 'lighter'; fn(); g.ctx.globalCompositeOperation = 'source-over'; };

  // ---- Flächen (Lava, Wasser, Sumpf, Gras …) je Zustand ----
  const SURF = {
    lava: C('#a82a0e', '#d84a14', '#ff7a1f', '#ffb02e', '#ffe36b'), crust: C('#1c1618', '#2a2022', '#3a2c2c', '#4c3a38'), water: C('#1e6ea8', '#2e8ac0', '#48a8d4', '#74cae4'), sea: C('#2ea0c0', '#46b8d0', '#66cedc', '#98e6ea'), cavew: C('#0e2c4c', '#16406a', '#205684', '#3a78a8'),
    ice: C('#8ac4e4', '#aadcf2', '#c8ecfa', '#e8f9ff'), swamp: C('#24401c', '#345424', '#46682c', '#5e8238'), burnt: C('#16140e', '#221e16', '#302a1e', '#40382a'), spring: C('#2ab8a0', '#4ad4b8', '#84ecd0', '#d0fff0'), ash: C('#1c1a16', '#2c2822', '#3e3a30', '#544e40')
  };
  const TALL = { route: ['#1e5a22', '#2a7a2a', '#3a9a34', '#58b040', '#8ae060'], forest: ['#1a4c1e', '#267028', '#368e32', '#52a840', '#88d85c'], pyramid: ['#184820', '#1f6428', '#2e8432', '#48a43e', '#80d458'] };
  function surf(h, st, id) {
    const wet = h.k !== 'lava' && h.k !== 'swamp' && h.k !== 'spikes' && h.k !== 'spring', key = 'sf' + id + h.x + ',' + h.y + st;
    const pal = st === 'ice' ? SURF.ice : st === 'crust' ? SURF.crust : st === 'burnt' ? SURF.burnt : h.k === 'lava' ? SURF.lava : h.k === 'swamp' ? SURF.swamp : h.k === 'spring' ? SURF.spring : id === 'island' ? SURF.sea : id === 'cave' ? SURF.cavew : SURF.water;
    const rim = { lava: ['#1a1012', '#5a1a0c'], swamp: ['#1c2616', '#2c3a1e'], spring: ['#6a6a78', '#a8a8b8'], lake: ['#a8c0e0', '#e8f4fc'], shallow: { island: ['#b89c60', '#d8c088'], cave: ['#2a2622', '#544840'], pyramid: ['#4a4c3e', '#8a8c74'], forest: ['#5a4628', '#8a7044'] }[id] || ['#4a4a44', '#7a7a70'] }[h.k] || ['#444444', '#666666'];
    const w = Math.ceil(h.rx + 7) * 2, hh = Math.ceil(h.ry + 6) * 2;
    return spr(key, w, hh, w / 2, hh / 2, (R, disc, ctx) => {
      const im = ctx.getImageData(0, 0, w, hh), px = im.data;
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
        const dx = i - w / 2, dy = j - hh / 2, a = Math.atan2(dy / h.ry, dx / h.rx), jag = 1 + 0.05 * Math.sin(a * 5 + h.x) + 0.035 * Math.sin(a * 11 + h.y), r = Math.hypot(dx / h.rx, dy / h.ry) / jag, x = i + h.x, y = j + h.y, b = bay(i, j), hs = hash(x + 999, y + 999); let c = null;
        if (r < 1) {
          if (st === 'crust') { const cr = Math.abs(nz(x * 1.6, y * 2, 5)); c = cr < 0.09 ? (hs > 0.5 ? c1('#ff7a1f') : c1('#c8401a')) : pick(0.5 + 0.4 * nz(x, y, 3), b, pal); }
          else if (st === 'ice') { c = pick(0.62 + 0.3 * nz(x, y, 8) - (r > 0.85 ? 0.3 : 0), b, pal); if (Math.sin((x - y * 0.6) * 0.32) > 0.9 && r < 0.86) c = c1('#ffffff'); const cr = Math.abs(nz(x * 1.3, y * 1.6, 7)); if (cr < 0.035 && hs > 0.25) c = c1('#6ab0d8'); }
          else if (h.k === 'lava') { c = pick(1.05 - r * 0.85 + 0.25 * nz(x, y * 1.4, 5), b, pal); if (nz(x * 1.2, y * 1.6, 6) > 0.62 && r > 0.3) c = c1('#3a1a14'); }
          else c = pick(0.75 - r * 0.45 + 0.28 * nz(x, y * 1.5, 5) + (wet && dy > 0 ? 0.08 : 0), b, pal);
          if (r > 0.93 && st !== 'ice') c = mix(c, h.k === 'lava' ? c1('#ffe36b') : c1('#000000'), h.k === 'lava' ? 0.45 : 0.28);
        } else if (r < 1 + 4.6 / Math.min(h.rx, h.ry) * 0.75) c = dy < 0 ? c1(rim[0]) : (hs > 0.35 ? c1(rim[1]) : c1(rim[0]));
        if (c) { const q = (j * w + i) * 4; px[q] = c[0]; px[q + 1] = c[1]; px[q + 2] = c[2]; px[q + 3] = 255; }
      }
      ctx.putImageData(im, 0, 0);
      if (h.k === 'swamp' && st === 'norm') for (const [x, y] of [[-14, -4], [9, 5], [17, -4], [-3, 8]]) { disc(x, y, 3.5, '#3e7a2c', 2); R('#6aa844', x - 2, y - 1, 3, 1); R('#ff9ad8', x, y - 1, 2, 1); }
      if (h.k === 'swamp') for (const [x, y] of [[-25, -5], [-22, -2], [24, 2], [26, -1], [20, -10]]) { R('#4a6a2a', x, y - 9, 1, 10); R('#6a4a2a', x, y - 11, 1, 4); }
      if (h.k === 'shallow' && st === 'norm' && id === 'forest') for (const [x, y] of [[-9, 2], [8, -3], [3, 5]]) { disc(x, y, 3.5, '#3a9a3a', 2); R('#7ad05a', x - 2, y - 1, 3, 1); if (x < 0) R('#ffb0dc', x, y - 2, 2, 2); }
      if (h.k === 'spring') for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; disc(Math.cos(a) * (h.rx + 2), Math.sin(a) * (h.ry + 1.5), 3, i % 2 ? '#7a7a88' : '#9a9aa8', 2); }
    });
  }
  function drawHaz(g, h, t, id) {
    const x = h.x, y = h.y, ctx = g.ctx;
    if (h.k === 'spikes') {
      put(g, spr('spk' + h.rx, 44, 30, 22, 15, R => { R('#14121e', -h.rx, -h.ry, h.rx * 2, h.ry * 2); R('#4a4856', -h.rx + 1, -h.ry + 1, h.rx * 2 - 2, h.ry * 2 - 2); R('#6a6878', -h.rx + 1, -h.ry + 1, h.rx * 2 - 2, 1); for (let j = -h.ry + 4; j < h.ry - 1; j += 5) for (let i = -h.rx + 4; i < h.rx - 1; i += 5) R('#0c0a14', i - 1, j, 4, 2); }), x, y);
      const up = h.st === 'down' ? 0 : 0.45 + 0.55 * (Math.sin(t * 2.2 + x) + 1) / 2, hh = Math.round(up * 7);
      if (hh > 0) for (let j = -h.ry + 4; j < h.ry - 1; j += 5) for (let i = -h.rx + 4; i < h.rx - 1; i += 5) { g.R('#8a889c', x + i, y + j + 1 - hh, 2, hh); g.R('#f0f0ff', x + i, y + j + 1 - hh, 1, hh); g.R('#ffffff', x + i, y + j - hh, 1, 1); }
      return;
    }
    const st = h.st === 'charged' || h.st === 'steam' || h.st === 'water' ? 'norm' : h.st;
    if (h.k === 'lava' && st === 'norm') lit(g, () => al(g, 0.1 + 0.04 * Math.sin(t * 2.4 + x), () => g.disc(x, y, h.rx + 7, '#ff6a1f', h.ry + 6)));
    if (h.k === 'spring') al(g, Math.min(1, Math.max(0.1, (h.die - t) / 1.5)), () => put(g, surf(h, st, id), x, y)); else put(g, surf(h, st, id), x, y);
    const n = Math.max(3, Math.round(h.rx / 6));
    if (st === 'norm' && (h.k === 'lava' || h.k === 'swamp')) { for (let i = 0; i < n; i++) { const ph = (t * (h.k === 'lava' ? 0.9 : 0.6) + i / n) % 1, sd = Math.floor(t * (h.k === 'lava' ? 0.9 : 0.6) + i / n), a = hash(i, sd) * 6.283, r = Math.sqrt(hash(i + 9, sd)) * 0.75, bx = x + Math.cos(a) * h.rx * r, by = y + Math.sin(a) * h.ry * r; al(g, 1 - ph * ph, () => { g.disc(bx, by - ph * 2, 1 + ph * 2.4, h.k === 'lava' ? '#ffe36b' : '#86aa48', (1 + ph * 2.4) * 0.7); if (ph < 0.7) g.R(h.k === 'lava' ? '#ffffff' : '#c0dc7a', bx - 1, by - ph * 2 - 1); }); } if (h.k === 'lava' && Math.random() < 0.18) g.part(x + (Math.random() - 0.5) * h.rx * 1.6, y + (Math.random() - 0.5) * h.ry, (Math.random() - 0.5) * 8, -18 - Math.random() * 14, 0.9, Math.random() < 0.5 ? '#ff9a3c' : '#ffd04d', 1); }
    else if (st === 'norm') { for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3) % 1, sd = Math.floor(t * 0.5 + i / 3), a = hash(i, sd) * 6.283, r = 0.55 * hash(i + 7, sd); al(g, 0.7 * (1 - ph), () => g.ringPx(x + Math.cos(a) * h.rx * r, y + Math.sin(a) * h.ry * r, 2 + ph * 8, 1 + ph * 3.4, h.k === 'spring' ? '#e8fff8' : '#d8f8ff', 0.7)); } const gx = x - h.rx * 0.5 + ((t * 7 + x) % h.rx); al(g, 0.7, () => g.R('#ffffff', gx, y - h.ry * 0.35, 4, 1)); if (h.k === 'spring' && Math.random() < 0.25) g.part(x + (Math.random() - 0.5) * h.rx * 1.4, y, 0, -16, 0.9, Math.random() < 0.5 ? '#8affd8' : '#ffffff', 1); }
    if (h.st === 'charged') { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, r = 0.8; g.boltPx(x + Math.cos(a) * h.rx * r, y + Math.sin(a) * h.ry * r, x + (Math.random() - 0.5) * h.rx, y + (Math.random() - 0.5) * h.ry, ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'], 1, Math.random() * 99); } lit(g, () => al(g, 0.16, () => g.disc(x, y, h.rx, '#ffe14d', h.ry))); }
    if (h.st === 'steam' && Math.random() < 0.8) g.part(x + (Math.random() - 0.5) * h.rx * 1.8, y + (Math.random() - 0.5) * h.ry, (Math.random() - 0.5) * 6, -12 - Math.random() * 10, 1.1, Math.random() < 0.5 ? '#e8f0f8' : '#c0ccd8', 2);
    if (h.st === 'ice' && Math.sin(t * 3 + x) > 0.8) { const q = Math.floor(t * 0.5), sx = x + (hash(q, 3) - 0.5) * h.rx * 1.3, sy = y + (hash(q, 4) - 0.5) * h.ry; g.R('#ffffff', sx - 1, sy, 3, 1); g.R('#ffffff', sx, sy - 1, 1, 3); }
  }
  function drawGrass(g, q, t, id) {
    const P = TALL[id] || TALL.route, w = Math.ceil(q.rx + 4) * 2, hh = Math.ceil(q.ry + 8) * 2;
    const s = spr('gr' + id + q.x + ',' + q.y + (q.st === 'ash' ? 'a' : ''), w, hh, w / 2, hh / 2, (R) => {
      for (let j = -q.ry - 2; j <= q.ry; j++) for (let i = -q.rx; i <= q.rx; i++) { const r = Math.hypot(i / q.rx, j / q.ry) + 0.06 * nz(i * 3, j * 3, 4); if (r > 1) continue; const b = bay(i, j), n = nz(i + q.x, j + q.y, 4);
        if (q.st === 'ash') { if (hash(i + 500, j + 500) > 0.12) R(['#1c1a16', '#2c2822', '#3e3a30', '#544e40'][Math.max(0, Math.min(3, Math.floor(1.6 + n * 1.6 + (b - 0.5))))], i, j); continue; }
        const row = (j + 100) % 7, col = (i + 400 + (Math.floor((j + 100) / 7) & 1) * 4) % 8, bl = row >= 1 && Math.abs(col - 3.5) <= row * 0.52; R(bl ? (row < 3 ? P[4] : row < 5 ? P[3] : P[2]) : (row === 6 ? P[0] : P[1]), i, j); }
      if (q.st === 'ash') for (let i = 0; i < 10; i++) { const a = hash(i, 5) * 6.3, r = Math.sqrt(hash(i, 6)) * 0.85; R('#0e0c0a', Math.cos(a) * q.rx * r, Math.sin(a) * q.ry * r - 3, 1, 4); }
    });
    put(g, s, q.x, q.y);
    if (q.st === 'ash') { if (Math.random() < 0.06) g.part(q.x + (Math.random() - 0.5) * q.rx, q.y, 0, -9, 1.2, '#7a7468', 1); return; }
    for (let i = 0; i < 18; i++) { const a = hash(i, 31) * 6.283, r = Math.sqrt(hash(i, 32)) * 0.88, x = Math.round(q.x + Math.cos(a) * q.rx * r), y = Math.round(q.y + Math.sin(a) * q.ry * r), sw = Math.round(Math.sin(t * 2.2 + x * 0.3) * 1.2 * (g.windy ? 2 : 1)); g.R(P[1], x, y - 4, 1, 4); g.R(P[3], x + sw, y - 6, 1, 2); g.R(P[4], x + sw, y - 7); }
    if (q.st === 'burn') { const k = Math.min(1, (t - q.t0) / 0.6); al(g, 0.4 * k, () => g.disc(q.x, q.y, q.rx, '#2a1408', q.ry)); for (let i = 0; i < 16; i++) { const a = hash(i, 71) * 6.283, r = Math.sqrt(hash(i, 72)) * 0.9 * k; flame(g, q.x + Math.cos(a) * q.rx * r, q.y + Math.sin(a) * q.ry * r, 5 + hash(i, 73) * 6, t + i); } lit(g, () => al(g, 0.12, () => g.disc(q.x, q.y - 4, q.rx + 8, '#ff7a1f', q.ry + 8))); if (Math.random() < 0.6) g.part(q.x + (Math.random() - 0.5) * q.rx * 1.6, q.y - 6, (Math.random() - 0.5) * 8, -22 - Math.random() * 16, 1, ['#ffb02e', '#ff6a1f', '#4a4048'][Math.floor(Math.random() * 3)], Math.random() < 0.3 ? 2 : 1); }
  }
  const FL = ['#d8341a', '#ff6a1f', '#ffb02e', '#fff36b'];
  function flame(g, x, y, h, t) { for (let j = -2; j <= 2; j++) { const hh = Math.max(1, Math.round(h - Math.abs(j) * h * 0.32 + Math.sin(t * 13 + j * 1.7) * 1.6)); for (let k = 0; k < hh; k += 2) g.R(FL[Math.min(3, Math.floor((1 - k / hh) * 3 + (j ? 0 : 1)))], x + j, y - k - 1, 1, 2); } }
  const smoke = (g, x, y, n, c = ['#d8d4e0', '#a8a4b4']) => { for (let i = 0; i < n; i++) g.part(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 26, -8 - Math.random() * 22, 0.7 + Math.random() * 0.5, c[i % c.length], 2); };

  // ---- brüchiger Boden ----
  function drawCrumb(g, c, t, id) {
    const key = 'cr' + id + (c.door ? 'd' : ''), r = c.r, w = 34, hh = 26;
    const plank = id === 'bridge', base = plank ? ['#a87848', '#8a5e34', '#4a2e16'] : c.door ? ['#8a5a30', '#6a4424', '#2e1c0e'] : ['#e8cc98', '#c0a070', '#6a4e30'];
    const box = (R) => { R(base[2], -r - 1, -Math.round(r * 0.75) - 1, r * 2 + 2, Math.round(r * 1.5) + 2); R(base[1], -r, -Math.round(r * 0.75), r * 2, Math.round(r * 1.5)); R(base[0], -r, -Math.round(r * 0.75), r * 2, 1); };
    if (c.st === 'hole') {
      const q = Math.min(1, (t - c.t0) / 0.25), s = spr(key + 'h', w, hh, w / 2, hh / 2, R => { const H = Math.round(r * 0.75); R(base[2], -r - 1, -H - 1, r * 2 + 2, H * 2 + 2); for (let j = -H; j <= H; j++) for (let i = -r; i < r; i++) { const v = (j + H) / (H * 2) + (bay(i, j) - 0.5) * 0.3; R(plank || id === 'temple' ? (v < 0.35 ? '#1a1420' : v < 0.7 ? '#4a5a8a' : '#9ab8e4') : v < 0.3 ? '#3a3448' : v < 0.6 ? '#14101c' : '#050308', i, j); } R('#000000', -r, -H, r * 2, 1); for (let i = -r; i < r; i += 3) R(base[1], i, -H, 2, 1 + Math.floor(hash(i + 60, 3) * 4)); if (c.door) { R(base[1], -r, -H, 3, H * 2); R(base[1], r - 3, -H, 3, H * 2); R('#8a88a0', -r, -2, 3, 1); R('#8a88a0', r - 3, -2, 3, 1); } });
      al(g, q, () => put(g, s, c.x, c.y)); if (Math.random() < 0.05) g.part(c.x + (Math.random() - 0.5) * r, c.y, 0, 14, 0.5, base[1], 1); return;
    }
    const s = spr(key, w, hh, w / 2, hh / 2, R => { box(R); const H = Math.round(r * 0.75);
      if (plank) { for (let i = -r + 5; i < r; i += 6) R(base[2], i, -H, 1, H * 2); for (let i = -r + 2; i < r; i += 6) { R('#d8d8e0', i, -H + 2); R('#d8d8e0', i, H - 3); } R('#5e3c1e', -r + 3, -1, 4, 1); R('#5e3c1e', 3, 3, 5, 1); }
      else if (c.door) { for (let i = -r + 4; i < r; i += 5) R(base[2], i, -H, 1, H * 2); R('#4a4856', -r, -H + 3, r * 2, 2); R('#4a4856', -r, H - 5, r * 2, 2); R('#8a88a0', -r, -H + 3, r * 2, 1); R('#8a88a0', -r, H - 5, r * 2, 1); R('#c8a040', -1, -2, 3, 3); R('#1a1010', 0, -H, 1, H * 2); }
      else { R(base[2], -r, 0, r * 2, 1); R(base[2], -3, -H, 1, H); R(base[2], 4, 0, 1, H); }
      const d = plank ? '#2e1c0c' : '#4a3620'; R(d, -6, -4, 4, 1); R(d, -3, -3, 1, 3); R(d, 2, -5, 1, 4); R(d, 3, -2, 4, 1); R(d, -8, 3, 3, 1); R(d, -5, 4, 4, 1); });
    const sh = c.st === 'crack' ? Math.round(Math.sin(t * 60) * 1.2) : 0; put(g, s, c.x + sh, c.y);
    const wear = c.st === 'crack' ? 1 : Math.min(1, c.load / 1.3); if (wear > 0.15) { const n = Math.ceil(wear * 6); for (let i = 0; i < n; i++) { const a = i * 1.05 + 0.4, L = 3 + wear * r * 0.8; for (let k = 0; k < L; k++) g.R('#140c08', c.x + sh + Math.cos(a + Math.sin(k * 0.7 + i) * 0.4) * k, c.y + Math.sin(a + Math.sin(k * 0.7 + i) * 0.4) * k * 0.7); } }
    if (c.st === 'crack' && Math.random() < 0.7) g.part(c.x + (Math.random() - 0.5) * r * 2, c.y + 4, (Math.random() - 0.5) * 16, -14, 0.5, base[0], 1, 90);
  }

  // ---- Teleporter ----
  const PORT = { sun: ['#fff4b0', '#ffd04d', '#e8862a', '#8a4a14'], ghost: ['#e8d8ff', '#a86aff', '#5a2aa8', '#1a0a30'], leaf: ['#e0ffc0', '#8ae85a', '#2aa84a', '#0c3a1a'] };
  function drawPort(g, [x, y], c, t) {
    const P = PORT[c]; g.disc(x, y, 12, P[3], 7.5); g.disc(x, y, 10, P[2], 6); lit(g, () => al(g, 0.22 + 0.08 * Math.sin(t * 3 + x), () => g.disc(x, y, 15, P[1], 10)));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const a = t * 2.4 + k * 2.094 + i * 0.26, r = 9.5 * (1 - i / 10); g.R(i < 3 ? P[1] : P[0], x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62, i < 5 ? 2 : 1, 1); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + (c === 'ghost' ? t * 0.5 : 0); g.R(c === 'sun' ? '#d8bc8a' : c === 'leaf' ? '#7a7c64' : '#3a3448', x + Math.cos(a) * 13 - 1, y + Math.sin(a) * 8.2 - 1, 3, 2); }
    if (Math.random() < 0.3) g.part(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 6, 0, -16 - Math.random() * 14, 0.8, P[Math.random() < 0.5 ? 0 : 1], 1);
  }
  function drawSwitch(g, s, t, on) { put(g, spr('sw' + on, 32, 24, 16, 12, (R, disc) => { disc(0, 1, 13, '#0c0a14', 8); disc(0, 0, 12, '#5a5868', 7.5); disc(0, -1, 11, '#7a788c', 6.5); if (on) { disc(0, 0, 7, '#1a4a2a', 4); disc(0, 0, 6, '#5aff9a', 3); } else { disc(0, 0, 8, '#3a1010', 5); disc(0, -2, 7, '#a82a2a', 4.4); disc(-1, -3, 5, '#e85a4a', 2.8); R('#ffb0a0', -4, -5, 3, 1); } }), s.x, s.y); if (!on && Math.sin(t * 4) > 0.4) al(g, 0.5, () => g.ringPx(s.x, s.y, 14, 8.6, '#ff8a7a', 0.6)); }

  // ======== Objekte ========
  const cr = (R, x, y, h, w, c, l, d) => { for (let j = 0; j < h; j++) { const q = Math.min(1, (h - j) / (h * 0.35)), ww = Math.max(1, Math.round(w * q)); R(d, x - (ww >> 1), y - j - 1, ww, 1); R(c, x - (ww >> 1), y - j - 1, Math.max(1, Math.round(ww * 0.62)), 1); R(l, x - (ww >> 1), y - j - 1); } };
  const gem = (c, l, d, base) => (R, disc) => { disc(0, 0, 10, base, 4); cr(R, -7, 0, 12, 4, c, l, d); cr(R, 7, 0, 14, 5, c, l, d); cr(R, 0, 1, 24, 8, c, l, d); cr(R, -4, 2, 9, 4, c, l, d); cr(R, 4, 2, 7, 4, c, l, d); R('#ffffff', -2, -17, 1, 4); R('#ffffff', 6, -10, 1, 2); };
  const stoneArch = (inner) => (R, disc) => { disc(0, -2, 15, '#241c18', 5); disc(0, -14, 15, '#3a2e28', 14); disc(-1, -15, 14, '#5e4c40', 13); disc(-3, -18, 10, '#7c6654', 8); disc(-5, -22, 5, '#9a8470', 3); inner(R, disc); };
  const OBJ = {
    firecr: { w: 34, h: 34, f: gem('#ff6a1f', '#ffe36b', '#a8240f', '#2a1412'), glow: '#ff8a2a' }, icecr: { w: 34, h: 34, f: gem('#7ccbf0', '#f0fbff', '#2a7ab0', '#a8c8e4'), glow: '#9fe7ff' }, boomcr: { w: 34, h: 34, f: gem('#ffd84a', '#fffbd0', '#a87a10', '#2a221c'), glow: '#ffe14d', spark: true },
    stalag: { w: 26, h: 34, f: (R, disc) => { disc(0, 0, 9, '#1c1614', 3.5); for (let j = 0; j < 26; j++) { const w = Math.max(1, Math.round((1 - j / 26) * 8)); R('#3a2e2a', -w, -j, w * 2 + 1, 1); R('#6a564c', -w, -j, Math.max(1, Math.round(w * 0.9)), 1); R('#8e7868', -w, -j, 1, 1); if (j % 6 === 2) R('#2a201c', -w + 1, -j, w, 1); } } },
    rootgate: { w: 40, h: 40, f: stoneArch((R, disc) => { disc(0, -10, 9, '#0c1410', 10); for (let k = 0; k < 7; k++) for (let j = 0; j < 28; j++) { const x = -11 + k * 3.6 + Math.sin(j * 0.35 + k * 1.3) * 3; R('#4a3018', x, -j, 2, 1); R('#7a5434', x, -j, 1, 1); } for (const [x, y] of [[-10, -26], [2, -29], [9, -22], [-4, -16], [7, -8]]) { disc(x, y, 3.5, '#2a7a2c', 2.4); R('#6ac24e', x - 2, y - 1, 2, 1); } }) },
    icegate: { w: 40, h: 40, f: (R, disc) => { disc(0, -2, 16, '#7a90c0', 5); disc(0, -14, 16, '#a8c0e0', 15); disc(-1, -15, 15, '#dce8f6', 14); disc(-4, -20, 9, '#ffffff', 7); disc(0, -10, 10, '#16305a', 11); for (let k = -8; k <= 8; k += 4) { cr(R, k, 1, 17 - Math.abs(k), 4, '#8ad0f4', '#f0fbff', '#4a9ac8'); } R('#ffffff', -3, -12, 1, 5); } },
    crackwall: { w: 40, h: 40, f: stoneArch((R, disc) => { disc(0, -11, 10, '#46382e', 10); disc(-1, -12, 9, '#6a5646', 9); const d = '#17100c'; for (const [x0, y0, a, l] of [[0, -12, -1.4, 11], [0, -12, 0.5, 10], [0, -12, 2.4, 10], [-2, -13, 3.5, 9], [1, -11, -0.4, 9]]) for (let k = 0; k < l; k++) R(d, x0 + Math.cos(a + Math.sin(k * 0.8) * 0.5) * k, y0 + Math.sin(a + Math.sin(k * 0.8) * 0.5) * k, k < 4 ? 2 : 1, 1); R('#ffe08a', -1, -13, 2, 1); }) },
    crypt: { w: 40, h: 40, f: (R, disc) => { disc(0, 0, 16, '#0c0a12', 4); R('#2a2836', -14, -22, 28, 22); R('#4a4858', -14, -22, 28, 2); R('#3a3848', -14, -20, 5, 20); R('#3a3848', 9, -20, 5, 20); for (let j = 0; j < 9; j++) R(j ? '#3e3c4c' : '#6a687c', -16 + j * 1.8, -23 - j, 32 - j * 3.6, 1); R('#8a88a0', -1, -36, 2, 6); R('#8a88a0', -3, -34, 6, 2); R('#0a0810', -6, -16, 12, 16); R('#5a5668', -5, -15, 10, 15); R('#3a3646', 0, -15, 1, 15); R('#c8a040', -2, -8, 1, 2); R('#c8a040', 2, -8, 1, 2); R('#3e6a34', -14, -3, 6, 2); R('#3e6a34', 6, -22, 6, 2); } },
    cell: { w: 40, h: 40, f: (R, disc) => { disc(0, 0, 15, '#0c0a12', 4); R('#5a5668', -13, -30, 26, 30); R('#8a869a', -13, -30, 26, 2); R('#07060c', -9, -25, 18, 25); R('#c8a040', -5, -5, 10, 5); R('#ffd04d', -4, -7, 8, 2); R('#fff4a0', -2, -8, 2, 1); for (let x = -8; x < 10; x += 4) { R('#4a4856', x, -25, 2, 25); R('#b0aec4', x, -25, 1, 25); } R('#6a6878', -9, -15, 18, 2); R('#c8a040', -2, -16, 5, 5); R('#1a1010', 0, -14, 1, 2); } },
    mirror: { w: 26, h: 42, f: (R, disc) => { disc(0, 0, 9, '#0006', 3); R('#8a6a1a', -6, -3, 12, 3); R('#ffd04d', -6, -3, 12, 1); disc(0, -20, 9, '#8a6a1a', 16); disc(0, -20, 8, '#ffd04d', 15); disc(0, -20, 6.5, '#3a7ab0', 13); disc(-1, -21, 5.5, '#8ad0f4', 12); for (let j = 0; j < 14; j++) R('#ffffff', -3 + j * 0.45, -14 - j, 2, 1); R('#e83a5a', -1, -36, 3, 2); } },
    coil: { w: 30, h: 50, f: (R, disc) => { disc(0, 0, 11, '#0006', 4); disc(0, -2, 10, '#4a4a5a', 4); disc(0, -3, 9, '#7a7a8e', 3.4); R('#3a3a48', -3, -36, 6, 34); for (let j = 0; j < 7; j++) { disc(0, -7 - j * 4, 7 - j * 0.5, '#8a4a1a', 1.6); disc(0, -8 - j * 4, 7 - j * 0.5, '#e8963a', 1); R('#ffd08a', -4 + j * 0.4, -9 - j * 4, 3, 1); } disc(0, -40, 5, '#5a6a8a', 5); disc(-1, -41, 4, '#a8bcd8', 4); R('#ffffff', -3, -43, 2, 2); } },
    magnet: { w: 40, h: 40, f: (R, disc) => { disc(0, 0, 14, '#14100e', 5); disc(0, -12, 13, '#1c1c26', 13); disc(-1, -13, 12, '#32323e', 12); disc(-4, -17, 7, '#4c4c5c', 6); disc(-6, -20, 3, '#74748a', 2); for (const [x, y] of [[4, -8], [-3, -5], [7, -16], [0, -21]]) { R('#c83a3a', x, y, 3, 2); R('#3a6ae0', x + 3, y, 3, 2); } R('#8a8aa0', 5, -24, 2, 3); R('#8a8aa0', -10, -10, 3, 1); } },
    wmachine: { w: 46, h: 54, f: (R, disc) => { disc(0, 1, 15, '#0006', 5); R('#7a6238', -12, -7, 24, 8); R('#d4ba80', -12, -7, 24, 2); R('#a88e5c', -9, -13, 18, 6); R('#f0d89c', -9, -13, 18, 1); R('#1a8a78', -5, -11, 10, 3); R('#8a6a1a', -10, -34, 2, 22); R('#8a6a1a', 8, -34, 2, 22); R('#ffd04d', -10, -34, 1, 22); R('#ffd04d', 8, -34, 1, 22); disc(0, -36, 3, '#ffd04d', 2); } },
    deadtree: { w: 44, h: 46, f: (R, disc) => { disc(0, 0, 9, '#0006', 3); for (let j = 0; j < 30; j++) { const x = Math.sin(j * 0.16) * 2; R('#1c1416', x - 3 + (j > 14 ? 1 : 0), -j - 1, j < 8 ? 7 : 5, 1); R('#4a3c3e', x - 3 + (j > 14 ? 1 : 0), -j - 1, 1, 1); } R('#0a0608', -1, -14, 3, 4); R('#1c1416', -6, -2, 4, 2); R('#1c1416', 3, -2, 5, 2); for (const [y, l, s] of [[18, 13, -1], [22, 12, 1], [28, 10, -1], [29, 11, 1], [30, 6, 1]]) for (let k = 0; k < l; k++) { const x = Math.sin(y * 0.16) * 2 + k * s, yy = -y - k * 0.7 - (k > l * 0.55 ? (k - l * 0.55) * 0.8 : 0); R('#1c1416', x, yy, 1, k < l * 0.5 ? 2 : 1); if (k === Math.floor(l * 0.6)) for (let q = 0; q < 4; q++) R('#1c1416', x + q * 0.4 * s, yy - q, 1, 1); } } },
    clam: { w: 34, h: 28, f: (R, disc) => { disc(0, 0, 13, '#a8885044', 4); disc(0, -4, 12, '#8a5a8a', 5); disc(0, -5, 11, '#d89ac8', 4); disc(0, -6, 9, '#5a2a4a', 3); disc(0, -8, 4, '#d8d8f0', 3.6); disc(-1, -9, 3, '#ffffff', 2.6); for (let i = -10; i <= 10; i += 4) { R('#ffd0ec', i, -3 + Math.abs(i) * 0.05, 2, 3); } disc(0, -16, 12, '#b86aa8', 6); disc(0, -17, 11, '#f0b0dc', 5); for (let i = -9; i <= 9; i += 4) R('#c87ab8', i * 0.9, -21 + Math.abs(i) * 0.25, 1, 7); disc(0, -12, 10, '#5a2a4a', 1.6); } },
    berrybush: { w: 34, h: 30, f: (R, disc) => { disc(0, 1, 11, '#0005', 3.5); disc(0, -8, 11, '#143e18', 9); disc(0, -9, 10, '#1f5a24', 8); disc(-2, -11, 8, '#2c7a30', 6); disc(-4, -14, 4, '#48a03c', 2.6); R('#82d45c', -7, -16, 3, 1); R('#82d45c', 0, -17, 2, 1); for (const [x, y] of [[-6, -7], [-1, -12], [4, -9], [7, -13], [1, -4], [-8, -12], [6, -4]]) { disc(x, y, 2, '#a8182a', 2); disc(x, y, 1.4, '#ff4a5a', 1.4); R('#ffd0d4', x - 1, y - 1); } } }
  };
  const HTOP = { coil: 44, mirror: 38, wmachine: 44, crypt: 32, cell: 30 };
  // zeichnet Objekte dieser Datei; false = battle.js zeichnet selbst
  function object(g, o, t) {
    const k = o.kind, hit = o.hitT != null && t - o.hitT < 0.15, x = Math.round(o.x) + (hit ? Math.round(Math.sin(t * 80) * 1.5) : 0), y = Math.round(o.y), ctx = g.ctx;
    if (k === 'toxic') drawToxic(g, o, x, y, t); else if (k === 'vine') drawVine(g, o, x, y, t);
    else {
      const S = OBJ[k]; if (!S) { if (o.burn && t - o.burn < 6) { g.burnOver = g.burnOver || []; g.burnOver.push(o); } return false; }
      if (S.glow) lit(g, () => al(g, 0.12 + 0.05 * Math.sin(t * 3 + x), () => g.disc(x, y - 9, 16, S.glow, 14)));
      put(g, spr('o' + k, S.w, S.h, S.w >> 1, S.h - 5, S.f), x, y);
      if (S.spark && Math.random() < 0.08) g.boltPx(x - 6 + Math.random() * 12, y - 20 + Math.random() * 8, x - 8 + Math.random() * 16, y - 4, ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'], 1, Math.random() * 99);
      if (S.glow && Math.sin(t * 2.6 + x) > 0.93) { g.R('#ffffff', x - 3, y - 18, 5, 1); g.R('#ffffff', x - 1, y - 20, 1, 5); }
      if (k === 'mirror') { const q = (t * 0.35 + x * 0.01) % 1; if (q < 0.25) for (let j = 0; j < 20; j++) al(g, 0.5, () => g.R('#ffffff', x - 8 + q * 60 - j * 0.3, y - 11 - j, 2, 1)); if (o.actT && t - o.actT < 0.3) lit(g, () => al(g, 0.7 * (1 - (t - o.actT) / 0.3), () => g.disc(x, y - 20, 12, '#ffffff', 18))); }
      if (k === 'coil') { const on = o.actT && t - o.actT < 0.6, rdy = !(o.devT > t); lit(g, () => al(g, (on ? 0.6 : rdy ? 0.22 : 0.06) + 0.05 * Math.sin(t * 6), () => g.disc(x, y - 41, on ? 14 : 9, '#7ad0ff', on ? 14 : 9))); if (rdy && Math.random() < 0.06) g.boltPx(x, y - 41, x + (Math.random() - 0.5) * 22, y - 30 - Math.random() * 20, ['#ffffff', '#c8f0ff', '#7ad0ff', '#2a5a8a'], 1, Math.random() * 99); }
      if (k === 'magnet' && o.act > t) { const q = (t * 1.6) % 1; for (let i = 0; i < 3; i++) { const r = 78 * (1 - (q + i / 3) % 1); al(g, 0.6 * (1 - r / 78) + 0.15, () => g.ringPx(x, y - 2, r, r * 0.75, i % 2 ? '#ff6a6a' : '#6a9aff', 0.5)); } lit(g, () => al(g, 0.25, () => g.disc(x, y - 12, 15, '#a88aff', 14))); }
      if (k === 'wmachine') drawMachine(g, o, x, y, t);
      if (k === 'clam' && Math.sin(t * 2) > 0.7) { g.R('#ffffff', x - 3, y - 9, 5, 1); g.R('#ffffff', x - 1, y - 11, 1, 5); }
      if (o.secret && t % 3 < 0.5) al(g, 0.8, () => { g.R('#fff4b0', x - 1 + Math.sin(t * 5) * 6, y - 13, 1, 3); g.R('#fff4b0', x - 2 + Math.sin(t * 5) * 6, y - 12, 3, 1); });
      if (o.hp > 0 && o.hp < o.maxHp * 0.55) for (const [a, b, w, h] of [[-4, -12, 1, 4], [-3, -9, 3, 1], [2, -17, 1, 4], [3, -14, 3, 1], [5, -13, 1, 4]]) g.R(S.glow ? '#ffffff' : '#0c0808', x + a, y + b, w, h);
    }
    if (o.burn && t - o.burn < 6) { flame(g, x - 5, y - 4, 11, t); flame(g, x + 4, y - 6, 13, t + 2); flame(g, x, y - 12, 10, t + 4); }
    if (hit) al(g, 0.5, () => g.R('#ffffff', x - o.r, y - 20, o.r * 2, 20));
    return true;
  }
  function drawToxic(g, o, x, y, t) { // Giftpflanze: Blüte pumpt vor dem Ausstoß
    const s = o.actT && t - o.actT < 0.5 ? 1 : 0, wo = Math.sin(t * 2 + x) * 1.6, pu = o.nx != null && o.nx - t < 0.7 && o.nx > t ? Math.sin(t * 30) * 1.2 : 0; g.disc(x, y, 10, '#0005', 3.5);
    for (const [d, l] of [[-1, 11], [1, 11], [-1, 7], [1, 7]]) for (let k = 0; k < l; k++) { g.R(k % 3 ? '#3a8a3a' : '#226028', x + d * k, y - Math.sin(k / l * 2.6) * (l > 8 ? 6 : 9), 2, 2); }
    for (let j = 0; j < 14; j++) g.R(j % 4 ? '#4a9a44' : '#2a6a30', x + wo * j / 14 - 1, y - j, 3, 1); const hx = x + wo, hy = y - 19;
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; g.disc(hx + Math.cos(a) * (6 + pu), hy + Math.sin(a) * (4.6 + pu), 4, '#5a1a7a', 3.2); g.disc(hx + Math.cos(a) * (6 + pu) - 0.5, hy + Math.sin(a) * (4.6 + pu) - 0.8, 3, '#a84ad8', 2.2); } g.disc(hx, hy, 4.4 + s, '#2a0a3a', 3.8 + s); g.disc(hx, hy, 3 + s, '#c8f04a', 2.4 + s); g.R('#ffffff', hx - 2, hy - 1);
    if (Math.random() < 0.08) g.part(hx, hy - 3, (Math.random() - 0.5) * 8, -10, 0.9, '#c88aff', 1);
  }
  function drawVine(g, o, x, y, t) { // bewegliche Ranke: wiegt sich, schnellt zum Ziel
    const at = o.actT && t - o.actT < 0.9 ? (t - o.actT) / 0.9 : -1, f = o.tg; g.disc(x, y, 9, '#0005', 3); g.disc(x, y - 1, 8, '#3a2614', 3); g.disc(x - 1, y - 2, 6, '#5a3e22', 2);
    const tx = at >= 0 && f ? f.x : x + Math.sin(t * 1.5 + x) * 9, ty = at >= 0 && f ? f.y - 10 : y - 27 + Math.cos(t * 1.2) * 2, q = at < 0 ? 1 : at < 0.5 ? at * 2 : 1; const ex = x + (tx - x) * q, ey = (at < 0 ? ty : y - 20 + (ty - y + 20) * q);
    for (let i = 0; i <= 22; i++) { const u = i / 22, bx = x + (ex - x) * u + Math.sin(u * 5 + t * 3) * 3 * (1 - u * 0.4), by = y + (ey - y) * u - Math.sin(u * 3.14) * (at < 0 ? 4 : 13), w = u < 0.5 ? 4 : u < 0.85 ? 3 : 2; g.R('#174a1c', bx - 1, by, w, 3); g.R(i % 4 ? '#3a9a3a' : '#7ad85a', bx - 1, by, Math.max(1, w - 1), 1); if (i % 5 === 3) { g.R('#e8f0c0', bx + (i % 2 ? w : -2), by, 1, 1); g.disc(bx + (i % 2 ? 4 : -4), by - 1, 2.4, '#2a7a2c', 1.5); } }
    g.R('#ff5a8a', ex - 1, ey - 2, 3, 3); g.R('#ffd0e0', ex, ey - 1);
  }
  function drawMachine(g, o, x, y, t) { // Wettermaschine: Ringe um eine Kugel, Farbe je Wetter
    const w = g.sim.env && g.sim.env.wx, col = { sun: ['#fff4a0', '#ffb02e'], rain: ['#d4f0ff', '#3fa7ff'], hail: ['#ffffff', '#9fe7ff'], storm: ['#ffffff', '#ffe14d'] }[w && w.k] || ['#e0fff4', '#2ab8a0'], cy = y - 25 + Math.sin(t * 1.6) * 1.2;
    lit(g, () => al(g, 0.2 + 0.06 * Math.sin(t * 3), () => g.disc(x, cy, 15, col[1], 15))); g.disc(x, cy, 6.5, col[1], 6.5); g.disc(x - 1, cy - 1, 4.5, col[0], 4.5); g.R('#ffffff', x - 3, cy - 3, 2, 2);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; g.R(i % 2 ? '#ffd04d' : '#c8962a', x + Math.cos(a) * 11 * Math.cos(t * 0.9), cy + Math.sin(a) * 11, 1, 1); g.R('#ffe89a', x + Math.cos(a) * 11, cy + Math.sin(a) * 11 * Math.sin(t * 1.1) * 0.6, 1, 1); }
    ['fire', 'water', 'ice', 'electric'].forEach((k, i) => { const a = t * 0.8 + i * 1.571; g.R({ fire: '#ff7a1f', water: '#3fa7ff', ice: '#c8f4ff', electric: '#ffe14d' }[k], x + Math.cos(a) * 15 - 1, cy + Math.sin(a) * 6 - 1, 3, 3); });
    if (o.actT && t - o.actT < 0.5) al(g, 1 - (t - o.actT) / 0.5, () => { const r = (t - o.actT) * 60; g.ringPx(x, cy, r, r * 0.8, col[1]); for (let j = 0; j < 40; j++) g.R(col[0], x - 1 + Math.sin(j * 0.5 + t * 20), cy - j * 3, 3, 2); });
  }

  // ======== belebte Kulisse ========
  const bird = (g, x, y, w, c) => { g.R(c, Math.round(x) - 3, Math.round(y) - (w ? 2 : 0), 3, 1); g.R(c, Math.round(x) + 1, Math.round(y) - (w ? 2 : 0), 3, 1); g.R(c, Math.round(x), Math.round(y) - 1, 1, 2); };
  const bowl = (g, x, y, t) => { lit(g, () => { al(g, 0.07, () => g.disc(x, y - 3, 17, '#ff8a2c', 14)); al(g, 0.1, () => g.disc(x, y - 3, 9, '#ffb04a', 8)); }); flame(g, x, y, 9, t + x); if (Math.random() < 0.05) g.part(x, y - 8, (Math.random() - 0.5) * 6, -22, 0.8, '#ffb02e', 1); };
  const fallAnim = (g, x, w, y0, y1, t, c) => { for (let i = 0; i < 12; i++) { const px = x + (hash(i, 7) - 0.5) * w, ph = (t * (0.9 + hash(i, 8) * 0.5) + hash(i, 9)) % 1; al(g, 0.85, () => g.R(c, px, y0 + ph * (y1 - y0), 1, 5)); } al(g, 0.5, () => { for (let i = 0; i < 3; i++) { const ph = (t * 1.2 + i / 3) % 1; g.ringPx(x, y1 + 2, w * 0.5 + ph * 9, 2 + ph * 2, '#ffffff', 0.5); } }); if (Math.random() < 0.3) g.part(x + (Math.random() - 0.5) * w, y1, (Math.random() - 0.5) * 14, -14, 0.5, '#e8f8ff', 1, 50); };
  const AMB = {
    classic(g, t) { // Zuschauer wippen, Banner wehen; bei Treffern springen sie auf
      const hot = t < g.shakeUntil + 0.6; for (const [x, w] of [[16, 32], [168, 32]]) for (let i = 0; i < 7; i++) { const j = Math.sin(t * (hot ? 11 : 2.2) + i * 1.9 + x) * (hot ? 2.4 : 0.8), px = x + 3 + i * 4.2, py = 47 - (i & 1) * 5 + j, c = ['#e8b48a', '#c88a5a', '#f0ccaa'][i % 3], k = ['#a83a4a', '#3a6aa8', '#c8a03a', '#4a8a5a', '#7a4a9a'][(i * 3 + x) % 5]; g.R(k, px - 1, py + 3, 4, 53 - Math.round(py) - 3 > 0 ? 51 - Math.round(py) : 1); g.R(c, px - 1, py, 3, 3); g.R('#2a1a14', px - 1, py - 1, 3, 1); if (hot && i % 2) { g.R(c, px - 2, py - 3, 1, 3); g.R(c, px + 2, py - 3, 1, 3); } }
      for (const [x, c, d] of [[72, '#a82a3a', '#6e1826'], [144, '#2a4aa8', '#182c6e']]) for (let j = 0; j < 26; j++) { const wv = Math.round(Math.sin(t * 2.2 - j * 0.28 + x) * (j / 13)), w = j > 21 ? 5 - (j - 21) : 6; g.R(c, x - w + wv, 27 + j, w * 2, 1); g.R(d, x + w - 3 + wv, 27 + j, 3, 1); if (j === 0) g.R('#d8a83a', x - 7, 26, 14, 2); if (j > 6 && j < 14) { const q = 3 - Math.abs(j - 10); g.R('#ffd04d', x - q + wv, 27 + j, q * 2 + 1, 1); } }
    },
    volcano(g, t, V) {
      if (Math.random() < 0.35) g.part(V.x + Math.random() * V.w, V.y + V.h, (Math.random() - 0.5) * 8, -30 - Math.random() * 24, 2.8, Math.random() < 0.5 ? '#ff6a1f' : '#ffb02e', 1);
      if (Math.random() < 0.6) g.part(132 + (Math.random() - 0.5) * 8, -5, (Math.random() - 0.5) * 34, -26 - Math.random() * 34, 1.3, Math.random() < 0.5 ? '#ffe36b' : '#ff6a1f', 1, 44);
      fallAnim(g, 36, 9, 76, 97, t, '#fff0a0'); fallAnim(g, 182, 11, 76, 97, t + 3, '#fff0a0');
      for (let i = 0; i < 5; i++) { const ph = (t * 0.09 + i / 5) % 1; al(g, 0.3 * Math.sin(ph * Math.PI), () => g.disc(132 + ph * 74 + i * 4, -8 - ph * 22, 7 + ph * 13, '#2e1a1a', 4 + ph * 6)); }
      lit(g, () => al(g, 0.05 + 0.03 * Math.sin(t * 1.9), () => { g.R('#ff5a14', V.x, 300, V.w, 30); g.R('#ff5a14', V.x, 74, V.w, 18); }));
      for (let i = 0; i < 7; i++) { const ph = (t * 0.5 + i / 7) % 1, s = Math.floor(t * 0.5 + i / 7), x = V.x + hash(i, s) * V.w, side = i % 2 ? 314 + hash(s, i) * 12 : null, y = side || 120 + hash(s, i + 3) * 170, xx = side ? x : (hash(i + 2, s) > 0.5 ? V.x + hash(s, 2) * 6 : V.x + V.w - hash(s, 5) * 6); al(g, 1 - ph, () => g.disc(xx, y - ph * 2, 1 + ph * 3, '#ffe36b', 1 + ph * 2)); }
    },
    forest(g, t, V) {
      fallAnim(g, 79, 10, 28, 72, t, '#ffffff');
      al(g, 0.05 + 0.035 * Math.sin(t * 0.8), () => { g.ctx.fillStyle = '#fff6c0'; for (const [x0, w] of [[10, 18], [128, 22]]) for (let y = V.y; y < V.y + V.h; y += 6) g.ctx.fillRect(Math.round(x0 + (y + 30) * 0.4 - 30 + Math.sin(t * 0.5) * 3), y, w, 6); });
      for (let i = 0; i < 4; i++) { const x = 108 + Math.sin(t * 0.31 + i * 2.2) * 100, y = 180 + Math.sin(t * 0.47 + i * 1.3) * 80 + Math.sin(t * 6 + i) * 2, op = Math.sin(t * 14 + i * 3) > 0, c = ['#ffd84a', '#ff8ad8', '#8ad8ff', '#ffffff'][i]; g.R(c, x - (op ? 3 : 1), y - 1, op ? 3 : 1, 3); g.R(c, x + 1, y - 1, op ? 3 : 1, 3); g.R('#2a1a10', x, y - 1, 1, 3); }
      for (let i = 0; i < 9; i++) { const y = V.y + (hash(i, 9) * V.h + t * (9 + i)) % V.h, x = V.x + (hash(i, 8) * V.w + Math.sin(t * 1.5 + i) * 10 + V.w) % V.w; g.R(['#c8a02a', '#d8782a', '#8ab83a'][i % 3], x, y, 2, 1); }
      for (let i = 0; i < 14; i++) { const x = V.x + (hash(i, 5) * V.w + Math.sin(t * 0.4 + i) * 12 + V.w) % V.w, y = 80 + hash(i, 6) * 230 + Math.sin(t * 0.6 + i * 2) * 8; al(g, 0.5 + 0.4 * Math.sin(t * 2 + i), () => g.R('#fff6c0', x, y)); }
      lit(g, () => al(g, 0.14 + 0.08 * Math.sin(t * 1.7), () => g.disc(176, 64, 13, '#5affb0', 12)));
      { const q = t % 14; if (q < 5) { const x = -20 + q * 52, hop = Math.abs(Math.sin(q * 7)) * 6; g.R('#c8a882', x, 86 - hop, 7, 4); g.R('#c8a882', x + 5, 82 - hop, 4, 4); g.R('#c8a882', x + 6, 78 - hop, 1, 4); g.R('#c8a882', x + 8, 78 - hop, 1, 4); g.R('#ffffff', x - 1, 86 - hop, 2, 2); } } // Hase am Waldrand
    },
    temple(g, t, V) {
      for (const [x, y] of [[40, 83], [176, 83], [4, 125], [212, 125], [4, 245], [212, 245]]) bowl(g, x, y, t);
      for (let i = 0; i < 6; i++) { const x = V.x + ((t * (4 + i * 1.5) + i * 50) % (V.w + 80)) - 40, y = 296 + (i % 3) * 13; al(g, 0.45, () => { g.disc(x, y, 18 + i * 2, '#ffe6cc', 4); g.disc(x + 8, y - 2, 9, '#fff4e4', 3); }); }
      for (let i = 0; i < 4; i++) bird(g, V.x + ((t * 14 + i * 70) % (V.w + 30)) - 15, 4 + i * 9 + Math.sin(t * 2 + i) * 3, Math.sin(t * 10 + i) > 0, '#2a1028');
      for (let i = 0; i < 18; i++) { const x = V.x + (hash(i, 4) * V.w + Math.sin(t * 0.4 + i) * 8 + V.w) % V.w, y = V.y + V.h - ((hash(i, 5) * V.h + t * 6) % (V.h - 70)); al(g, 0.55, () => g.R('#ffd890', x, y)); }
      for (const [x, k] of [[66, 0], [150, 2]]) for (let j = 0; j < 6; j++) al(g, 0.16, () => g.R(j % 2 ? '#ffffff' : '#000000', x - 6, 44 + j * 4 + ((t * 6 + k) % 4), 12, 1));
      lit(g, () => al(g, 0.08 + 0.05 * Math.sin(t * 1.4), () => g.disc(108, 194, 24, '#ffb02e', 20)));
    },
    glacier(g, t, V) {
      for (let i = 0; i < 54; i++) { const big = i % 5 === 0, sp = big ? 24 : 12 + hash(i, 3) * 9, x = V.x + ((hash(i, 1) * V.w + t * (8 + hash(i, 4) * 6) + Math.sin(t * 1.3 + i) * 5) % (V.w + 4) + V.w + 4) % (V.w + 4) - 2, y = V.y + (hash(i, 2) * V.h + t * sp) % V.h; al(g, big ? 0.95 : 0.7, () => g.R('#ffffff', x, y, big ? 2 : 1, big ? 2 : 1)); }
      for (const [x, y] of [[96, 44], [134, 48]]) for (let i = 0; i < 5; i++) { const ph = (t * 0.22 + i / 5 + x) % 1; al(g, 0.4 * (1 - ph), () => g.disc(x + Math.sin(ph * 6 + i) * 3 + ph * 10, y - ph * 34, 1.6 + ph * 4, '#e8e8f4', 1.2 + ph * 2.6)); }
      lit(g, () => { for (const [x, y] of [[26, 81], [192, 85], [4, 265], [214, 257]]) al(g, 0.1 + 0.03 * Math.sin(t * 5 + x), () => g.disc(x, y, 13, '#ffb84a', 11)); for (let i = 0; i < 3; i++) al(g, 0.05 + 0.03 * Math.sin(t * 0.6 + i * 2), () => { for (let x = V.x; x < V.x + V.w; x += 5) { const y = -8 + i * 9 + Math.sin(x * 0.03 + t * 0.3 + i) * 7; g.R(['#4affb0', '#8a6aff', '#4ac8ff'][i], x, y, 5, 14); } }); });
      for (let i = 0; i < 9; i++) { const q = t * 0.7 + hash(i, 6), ph = q % 1, s = Math.floor(q), x = V.x + hash(i, s) * V.w, y = 96 + hash(i + 3, s) * 210; if (ph < 0.3) { g.R('#ffffff', x, y); if (ph < 0.15) { g.R('#e8f8ff', x - 1, y, 3, 1); g.R('#e8f8ff', x, y - 1, 1, 3); } } }
    },
    bridge(g, t, V) {
      for (let i = 0; i < 4; i++) bird(g, V.x + ((t * (10 + i * 3) + i * 70) % (V.w + 30)) - 15, 40 + i * 16 + Math.sin(t * 1.5 + i) * 4, Math.sin(t * 9 + i * 2) > 0, '#2a2a3a');
      const cols = ['#e83a3a', '#3a7ae8', '#ffd04d']; for (let x = 6 - 36, k = 0; x < V.x + V.w; x += 72, k++) { const px = x + 2, py = 108; g.R('#3a2410', px, py - 12, 1, 13); for (let j = 0; j < 12; j++) { const wv = Math.round(Math.sin(t * (g.windy ? 14 : 6) - j * 0.6 + k) * (j / 4)), hh = Math.max(1, 6 - Math.floor(j / 2)); g.R(cols[k % 3], px + 1 + j, py - 12 + wv, 1, hh); if (j < 2) g.R('#ffffff', px + 1 + j, py - 12 + wv); } }
      for (let i = 0; i < 9; i++) { const x = V.x + ((t * (5 + i * 2) + i * 55) % (V.w + 60)) - 30, y = 280 + (i % 5) * 19; al(g, 0.7, () => { g.disc(x, y, 14 + i, '#ffffff', 4); g.disc(x + 7, y - 2, 8, '#ffffff', 3.4); }); }
      for (let i = 0; i < 7; i++) { const x = V.x + ((t * (26 + i * 5) + i * 61) % (V.w + 40)) - 20, y = 130 + i * 20 + Math.sin(t * 2.2 + i * 2) * 8, r = Math.floor(t * 6 + i) % 2; g.R(i % 2 ? '#6ac84a' : '#c8a43a', x, y, r ? 2 : 1, r ? 1 : 2); }
      { const a = t * 22; g.R('#e8e8f0', 147, 31 + Math.sin(a) * 6, 1, 2); g.R('#e8e8f0', 147, 31 - Math.sin(a) * 6, 1, 2); } // Propeller
      for (let i = 0; i < 8; i++) { const a = i * 0.785, on = (Math.floor(t * 4) + i) % 8 < 3; if (on) g.R('#e8fbff', 108 + Math.cos(a) * 14, 157 + Math.sin(a) * 7, 2, 1); }
    },
    graveyard(g, t, V) {
      for (let i = 0; i < 5; i++) { const x = V.x + ((t * (5 + i * 2) + i * 70) % (V.w + 100)) - 50, y = 110 + i * 46; al(g, 0.1, () => { g.disc(x, y, 48, '#b8b4d8', 7); g.disc(x + 20, y + 5, 30, '#b8b4d8', 5); }); }
      for (let i = 0; i < 4; i++) bird(g, 108 + Math.sin(t * 0.7 + i * 2) * 110, 20 + Math.sin(t * 1.3 + i) * 18 + i * 7, Math.sin(t * 16 + i) > 0, '#04030a');
      for (let i = 0; i < 9; i++) { const x = 108 + Math.sin(t * 0.37 + i * 1.9) * 118, y = 190 + Math.sin(t * 0.53 + i * 2.7) * 116; if (Math.sin(t * 3 + i * 2) > 0.2) lit(g, () => { al(g, 0.3, () => g.disc(x, y, 3, '#5ab8ff', 3)); g.R('#c8f0ff', x, y); }); }
      lit(g, () => { for (const [x, y] of [[-13, 122], [231, 182], [71, 76], [141, 268]]) al(g, 0.09 + 0.05 * Math.sin(t * 9 + x) * Math.sin(t * 5.3 + y), () => g.disc(x, y, 15, '#ffd46a', 13)); for (const [x, y] of [[34, 110], [188, 222], [26, 230], [44, 214]]) al(g, 0.14 + 0.07 * Math.sin(t * 11 + x), () => g.disc(x, y, 9, '#ff8a2a', 7)); al(g, 0.08 + 0.05 * Math.sin(t * 2), () => { g.disc(84, 48, 12, '#ff9a5a', 14); g.disc(126, 48, 12, '#ff9a5a', 14); }); });
      { const q = t % 9; if (q < 0.25) al(g, 0.35, () => g.R('#c8c4ff', V.x, V.y, V.w, 100)); } // fernes Wetterleuchten
    },
    route(g, t, V) {
      const a0 = t * (g.windy ? 2.2 : 0.7); for (let k = 0; k < 4; k++) { const a = a0 + k * 1.571; for (let q = 3; q < 22; q++) { const x = 4 + Math.cos(a) * q, y = 8 + Math.sin(a) * q; g.R('#6a4424', x, y, 2, 2); if (q > 6) { g.R('#fffaf0', x - Math.sin(a) * 2, y + Math.cos(a) * 2, 2, 2); g.R('#e0d4bc', x - Math.sin(a) * 4, y + Math.cos(a) * 4, 2, 2); } } } g.disc(4, 8, 2.4, '#3a2410'); // Mühlenflügel
      for (let i = 0; i < 4; i++) { const x = 40 + i * 48 + Math.sin(t * 0.7 + i * 3) * 34, y = 150 + i * 32 + Math.cos(t * 0.9 + i) * 26 + Math.sin(t * 6 + i) * 2, op = Math.sin(t * 14 + i * 3) > 0, c = ['#ffd84a', '#ffffff', '#ff9ad0', '#8ad8ff'][i]; g.R(c, x - (op ? 3 : 1), y - 1, op ? 3 : 1, 3); g.R(c, x + 1, y - 1, op ? 3 : 1, 3); g.R('#2a1a10', x, y - 1, 1, 3); }
      for (let i = 0; i < 3; i++) bird(g, V.x + ((t * (16 + i * 4) + i * 90) % (V.w + 40)) - 20, -10 + i * 14 + Math.sin(t * 2 + i) * 4, Math.sin(t * 10 + i) > 0, '#2a3a5a');
      const cx = V.x + ((t * 7) % (V.w + 160)) - 80; al(g, 0.08, () => { g.disc(cx, 180, 52, '#0a2a4a', 20); g.disc(cx + 34, 190, 36, '#0a2a4a', 14); });
      for (let i = 0; i < 10; i++) { const x = V.x + (hash(i, 5) * V.w + t * (g.windy ? 40 : 5)) % V.w, y = 60 + hash(i, 6) * 240 + Math.sin(t + i) * 6; al(g, 0.7, () => g.R('#ffffff', x, y, i % 3 ? 1 : 2, 1)); }
    },
    island(g, t, V) {
      for (let i = 0; i < 26; i++) { const y = 46 + hash(i, 13) * 280, x = V.x + (hash(i, 12) * V.w + t * (3 + hash(i, 14) * 4)) % V.w; if (inShape(AR._sea || (AR._sea = growShape(ARENAS.island.feet, 20)), x, y)) continue; al(g, 0.5 + 0.4 * Math.sin(t * 1.5 + i), () => { g.R('#d8f4ff', x, y, 6, 1); g.R('#a8dcf4', x + 2, y + 1, 4, 1); }); }
      const F = AR._shore || (AR._shore = [0, 1, 2].map(k => growShape(ARENAS.island.feet, 13 + k * 4).p)); F.forEach((p, k) => { const ph = (t * 0.35 + k / 3) % 1; al(g, 0.75 * (1 - Math.abs(ph - 0.5) * 2), () => { for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5); for (let q = 0; q < n; q++) if (hash(q, i + k) > 0.3) g.R('#ffffff', ax + (bx - ax) * q / n, ay + (by - ay) * q / n + Math.sin(t + q), 3, 1); } }); });
      for (let i = 0; i < 4; i++) bird(g, V.x + ((t * (12 + i * 3) + i * 66) % (V.w + 40)) - 20, -8 + i * 9 + Math.sin(t * 1.6 + i) * 4, Math.sin(t * 7 + i * 2) > 0, '#ffffff');
      lit(g, () => al(g, 0.1 + 0.1 * Math.max(0, Math.sin(t * 1.1)), () => { g.disc(47, 0, 14, '#ffe88a', 10); }));
      { const q = t % 11; if (q < 1.6) { const x = 150 + q * 26, y = 58 - Math.sin(q / 1.6 * Math.PI) * 18, up = q < 0.8; g.disc(x, y, 6, '#4a7aa8', 3); g.R('#8ab4d8', x - 4, y + 1, 8, 1); g.R('#4a7aa8', x - 9, y + (up ? 3 : -4), 4, 3); g.R('#4a7aa8', x, y - 4, 2, 2); if (q < 0.2 || q > 1.4) for (let i = 0; i < 2; i++) g.part(x, 60, (Math.random() - 0.5) * 40, -30, 0.5, '#ffffff', 1, 90); } } // Delfin
      for (let j = 0; j < 14; j++) { const wv = Math.round(Math.sin(t * 2.4 + j * 0.3) * 1.2); if (j % 4 === 0) al(g, 0.25, () => g.R('#8a7a5a', 216 + wv, 190 + j, 11, 1)); }
    },
    cave(g, t, V) {
      fallAnim(g, 184, 12, 46, 95, t, '#e8faff');
      for (let i = 0; i < 4; i++) { const x = V.x + ((t * (22 + i * 6) + i * 90) % (V.w + 40)) - 20, y = 14 + i * 22 + Math.sin(t * 3 + i * 2) * 11, w = Math.floor(t * 12 + i) % 2; g.R('#4a2e7a', x - 1, y, 3, 3); g.R('#7a4ea8', x - (w ? 6 : 5), y - (w ? 3 : -1), 5, 2); g.R('#7a4ea8', x + 2, y - (w ? 3 : -1), 5, 2); g.R('#ff6aa0', x, y + 1); }
      for (let i = 0; i < 7; i++) { const x = V.x + hash(i * 3 + 1, 21) * V.w, ph = (t * 0.5 + hash(i, 51)) % 1; g.R('#8ab8e0', x, 6 + ph * ph * 190, 1, 3); if (ph > 0.95) g.ringPx(x, 196, 3, 1.4, '#8ab8e0'); }
      al(g, 0.6, () => { for (let i = 0; i < 14; i++) { const x = 108 + Math.sin(t * 0.4 + i * 1.7) * (12 + i * 2.4), y = V.y + (hash(i, 61) * 200 + t * 4) % 205; g.R('#fff4c8', x, y); } });
      lit(g, () => { for (const [x, y] of [[54, 54], [110, 54]]) al(g, 0.1 + 0.04 * Math.sin(t * 8 + x), () => g.disc(x, y, 20, '#ffb84a', 18)); for (const [x, y, c] of [[-14, 112, '#b07aff'], [230, 118, '#7ad0ff'], [234, 172, '#b07aff'], [-20, 172, '#7ad0ff'], [70, 310, '#7ad0ff'], [150, 312, '#b07aff'], [26, 114, '#5affc8'], [196, 270, '#5affc8'], [142, 288, '#5affc8']]) al(g, 0.08 + 0.07 * Math.sin(t * 2 + x), () => g.disc(x, y, 12, c, 10)); });
    },
    dungeon(g, t, V) {
      for (const [x, y] of [[80, 66], [136, 66], [-3, 128], [-3, 232], [218, 128], [218, 232]]) g.torchAt(x, y, t);
      for (const [x, y] of [[154, 124], [63, 176], [171, 240], [119, 282]]) if (Math.sin(t * 3 + x) > 0.85) { g.R('#ffffff', x, y - 1, 1, 3); g.R('#ffffff', x - 1, y, 3, 1); }
      for (let i = 0; i < 3; i++) { const L = 170, ph = (t * (18 + i * 7) + i * 70) % (L * 2), dir = ph < L ? 1 : -1, x = 20 + (ph < L ? ph : L * 2 - ph), y = [297, 104, 298][i], st = Math.floor(t * 14) % 2; g.R('#6a6a78', x - 3, y - 3, 7, 3); g.R('#8a8a98', x - 2, y - 4, 4, 1); g.R('#e89ab0', x + (dir > 0 ? -6 : 4), y - 2 + st, 3, 1); g.R('#1a1a24', x + (dir > 0 ? 3 : -3), y - 3); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + t * 0.3; if (i % 3 === 0) al(g, 0.5 + 0.3 * Math.sin(t * 2 + i), () => g.R('#a8c0ff', 108 + Math.cos(a) * 27, 206 + Math.sin(a) * 21, 2, 1)); }
      if (Math.sin(t * 0.7) > 0.6) { g.R('#ffe36b', 16, 62); g.R('#ffe36b', 19, 62); g.R('#ffe36b', 178, 64); g.R('#ffe36b', 181, 64); } // Augen in der Zelle
    },
    pyramid(g, t, V) {
      fallAnim(g, 2, 18, 4, 51, t, '#ffffff'); fallAnim(g, 214, 18, 4, 51, t + 5, '#ffffff');
      for (const [x, y] of [[84, 283], [132, 283], [84, 105], [132, 105]]) bowl(g, x, y, t);
      for (let i = 0; i < 4; i++) { const x = V.x + ((t * (20 + i * 5) + i * 80) % (V.w + 40)) - 20, y = 10 + i * 9 + Math.sin(t * 2 + i) * 5, w = Math.sin(t * 10 + i) > 0, c = ['#e83a3a', '#2a8ae8', '#ffb02e', '#3ac86a'][i]; g.R(c, x - 2, y, 5, 2); g.R('#ffd04d', x + 3, y); g.R(c, x - 1, y - (w ? 3 : -2), 3, 3); g.R('#ffd04d', x - 5, y + 1, 3, 1); } // Aras
      for (let i = 0; i < 16; i++) { const x = V.x + (hash(i, 5) * V.w + Math.sin(t * 0.4 + i) * 12 + V.w) % V.w, y = 60 + hash(i, 6) * 300 + Math.sin(t * 0.6 + i * 2) * 8; al(g, 0.5 + 0.4 * Math.sin(t * 2 + i), () => g.R(i % 3 ? '#fff6c0' : '#a0ff8a', x, y)); }
      const on = g.totemT && t - g.totemT < 1.2; lit(g, () => { for (const x of [36, 180]) al(g, on ? 0.6 : 0.16 + 0.08 * Math.sin(t * 2 + x), () => { g.disc(x - 3, 124, on ? 5 : 3, '#2affd0', on ? 5 : 3); g.disc(x + 4, 124, on ? 5 : 3, '#2affd0', on ? 5 : 3); }); });
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + t * 0.35; al(g, 0.7, () => g.R('#8affe0', 108 + Math.cos(a) * 20, 194 + Math.sin(a) * 15.5, 2, 1)); }
      for (let i = 0; i < 3; i++) { const x = 60 + i * 50 + Math.sin(t * 0.6 + i * 2) * 40, y = 306 + Math.sin(t * 0.9 + i) * 22, op = Math.sin(t * 13 + i * 3) > 0; g.R('#5a9aff', x - (op ? 4 : 1), y - 1, op ? 4 : 1, 4); g.R('#5a9aff', x + 1, y - 1, op ? 4 : 1, 4); g.R('#1a1a2a', x, y - 1, 1, 4); }
    }
  };

  // ======== Ebenen beim Zeichnen ========
  // unter den Karten: Kulisse, Flächen, Geräte im Boden, Warnkreise
  function under(g, t) {
    const S = g.sim, A = S.arena, E = S.env, id = S.arenaId, V = g.view; if (!E) return; g.windy = !!E.gust; g.burnOver = null;
    if (AMB[id]) AMB[id](g, t, V);
    for (const h of E.haz) drawHaz(g, h, t, id);
    if (A.slab) { const s = AR.slabAt(A.slab, t); put(g, spr('slab', 36, 26, 18, 13, (R, disc) => { disc(0, 2, 14, '#5a1408', 8); disc(0, 1, 13, '#1a1214', 8); disc(0, -1, 13, '#4a3c3c', 7.4); disc(-2, -2, 10, '#64524e', 5); R('#8a7468', -8, -5, 6, 1); R('#1a1214', 2, -4, 1, 6); R('#1a1214', -5, 1, 6, 1); }), s.x, s.y + Math.sin(t * 2) * 0.6); }
    for (const q of E.grass) drawGrass(g, q, t, id);
    for (const c of E.crumb) drawCrumb(g, c, t, id);
    if (A.sw) drawSwitch(g, A.sw, t, t - E.swT < 1.5);
    for (const p of A.ports || []) { drawPort(g, p.a, p.c, t); drawPort(g, p.b, p.c, t); }
    for (const q of A.geys || []) { // Geysirschlot
      const s = AR.geyAt(q, t), lava = q.kind === 'lava'; put(g, spr('gey' + q.kind, 34, 24, 17, 12, (R, disc) => { disc(0, 1, 14, lava ? '#120c0e' : '#a88c54', 8); disc(0, 0, 13, lava ? '#4a3a38' : '#d8bc84', 7); disc(0, 0, 8, lava ? '#2a1a18' : '#8a7040', 4.4); disc(0, 0, 6.5, lava ? '#ff6a1f' : '#2e9cc4', 3.4); disc(0, 0, 3.5, lava ? '#ffe36b' : '#a8ecf4', 1.6); for (const [x, y] of [[-10, -3], [9, 3], [-7, 5], [10, -3]]) disc(x, y, 2.4, lava ? '#6a5652' : '#f2dea8', 1.6); }), q.x, q.y);
      if (s.st === 'warn') { const k = s.q; al(g, 0.5 + 0.4 * Math.sin(t * 18), () => g.ringPx(q.x, q.y, q.r, q.r * 0.75, lava ? '#ff5a3a' : '#5ad0ff')); g.ringPx(q.x, q.y, q.r * k, q.r * 0.75 * k, '#ffffff', 0.6); if (Math.random() < 0.7) g.part(q.x + (Math.random() - 0.5) * 9, q.y - 2, (Math.random() - 0.5) * 12, -16 - 20 * k, 0.5, lava ? (Math.random() < 0.5 ? '#ffb02e' : '#5a4a48') : '#e0f8ff', 1 + (Math.random() < 0.3 ? 1 : 0), 30); } else if (Math.random() < 0.06) g.part(q.x, q.y - 2, (Math.random() - 0.5) * 6, -12, 0.9, lava ? '#6a5a58' : '#e0f4ff', 2); }
    if (E.tide && t < E.tide.until) drawTide(g, E, t, V);
    if (E.beam && t >= E.beam.t0 - 0.6) { const b = E.beam, k = Math.min(1, (t - b.t0 + 0.6) / 0.6, (b.until - t) / 0.8); lit(g, () => { al(g, 0.16 * k, () => g.disc(b.x, b.y, b.r, '#ffe88a', b.r * 0.75)); al(g, 0.14 * k, () => g.disc(b.x, b.y, b.r * 0.7, '#fff8d0', b.r * 0.52)); }); al(g, 0.7 * k, () => g.ringPx(b.x, b.y, b.r, b.r * 0.75, '#fff0a0', 0.7)); if (Math.random() < 0.4) g.part(b.x + (Math.random() - 0.5) * b.r * 1.6, b.y + (Math.random() - 0.5) * b.r, 0, -18, 0.9, Math.random() < 0.5 ? '#fff4a0' : '#a0ffa0', 1); }
    for (const c of E.clouds) { const k = Math.min(1, (t - c.t0) / 0.4, (c.until - t) / 0.6); al(g, 0.3 * Math.max(0, k), () => { g.disc(c.x, c.y, c.r, '#7a3ab0', c.r * 0.75); for (let i = 0; i < 5; i++) g.disc(c.x + Math.cos(i * 1.3 + t) * c.r * 0.5, c.y - 5 + Math.sin(i * 1.7 + t) * c.r * 0.3, c.r * 0.45, i % 2 ? '#a85ae0' : '#5a1a8a', c.r * 0.32); }); if (Math.random() < 0.4) g.part(c.x + (Math.random() - 0.5) * c.r * 1.6, c.y, 0, -10, 0.8, '#c88aff', 1); }
    for (const d of E.danger) { // Warnung vor dem Einschlag: roter Kreis füllt sich
      const k = Math.max(0, Math.min(1, (t - d.t0) / (d.t1 - d.t0))); if (d.row) { const on = Math.floor(t * 14) % 2; al(g, 0.12 + 0.25 * k, () => g.R('#ff3a2a', V.x, d.y - d.r, V.w, d.r * 2)); if (on) { for (let x = V.x; x < V.x + V.w; x += 8) { g.R('#ff8a6a', x, d.y - d.r, 5, 1); g.R('#ff8a6a', x, d.y + d.r - 1, 5, 1); } } continue; }
      al(g, 0.14 + 0.2 * k, () => g.disc(d.x, d.y, d.r * k, '#ff3a2a', d.r * 0.75 * k)); al(g, Math.floor(t * 12) % 2 ? 1 : 0.55, () => g.ringPx(d.x, d.y, d.r, d.r * 0.75, d.kind === 'bolt' ? '#ffe14d' : d.kind === 'icicle' ? '#9fe7ff' : '#ff5a3a')); }
    if (A.bubble) { const b = AR.bubbleAt(A.bubble, t); al(g, 0.16, () => g.disc(b.x, b.y, b.r, '#7a6aff', b.r * 0.75)); for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.R('#d8d0ff', b.x + Math.cos(a) * b.r * 0.86, b.y + Math.sin(a) * b.r * 0.64, i % 3 ? 1 : 2, 1); } const a1 = -t * 0.5, a2 = -t * 0.06; g.linePx(b.x, b.y, b.x + Math.cos(a1) * b.r * 0.62, b.y + Math.sin(a1) * b.r * 0.46, '#f0ecff'); g.linePx(b.x, b.y, b.x + Math.cos(a2) * b.r * 0.4, b.y + Math.sin(a2) * b.r * 0.3, '#ffd04d', 2); }
  }
  function drawTide(g, E, t, V) { // Flut: nasser Ring schwappt über den Strand
    const T = E.tide, k = Math.min(1, (t - T.t0) / 1.2, (T.until - t) / 1.2), F = g.sim.arena.feet, ctx = g.ctx, inn = growShape(F, -32 * k).p, out = growShape(F, 11).p, ch = T.ch > t; if (k <= 0) return;
    const path = p => p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); al(g, 0.5, () => { ctx.fillStyle = ch ? '#c8d84a' : '#2ab4e0'; ctx.beginPath(); path(out); ctx.closePath(); path([...inn].reverse()); ctx.closePath(); ctx.fill('evenodd'); });
    for (let i = 0; i < inn.length; i++) { const [ax, ay] = inn[i], [bx, by] = inn[(i + 1) % inn.length], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3); for (let q = 0; q < n; q++) { const w = Math.sin(t * 2.5 + q * 0.5 + i) * 1.8; g.R(q % 3 ? '#ffffff' : '#c8f4ff', ax + (bx - ax) * q / n, ay + (by - ay) * q / n + w, 3, 2); } }
    if (ch) for (let i = 0; i < 5; i++) { const q = inn[Math.floor(Math.random() * inn.length)], o = out[Math.floor(Math.random() * out.length)]; g.boltPx(q[0], q[1], (q[0] + o[0]) / 2 + (Math.random() - 0.5) * 30, (q[1] + o[1]) / 2, ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'], 1, Math.random() * 99); }
  }
  // über den Karten: Ausbrüche, Lore, Geister, Fundstücke, Wetter, Ereignisname
  const ICON = { heal: ['#ff5a7a', '#ffd0d8'], haste: ['#5ad8ff', '#e0f8ff'], shield: ['#8aa8d8', '#ffffff'], power: ['#ffb02e', '#fff4b0'] };
  function over(g, t) {
    const S = g.sim, A = S.arena, E = S.env, V = g.view, ctx = g.ctx; if (!E) return;
    for (const o of g.burnOver || []) { flame(g, o.x - 6, o.y - 6, 12, t); flame(g, o.x + 5, o.y - 9, 14, t + 2); flame(g, o.x, o.y - 18, 13, t + 4); flame(g, o.x - 4, o.y - 24, 9, t + 6); if (Math.random() < 0.3) g.part(o.x, o.y - 28, (Math.random() - 0.5) * 10, -20, 0.9, Math.random() < 0.5 ? '#ffb02e' : '#4a4048', 1); }
    for (const p of E.picks) { const y = p.y - 6 + Math.sin(t * 4 + p.x) * 2, bc = AR.BERRY_COL[p.k], c = bc || ICON[p.k], bl = p.until - t < 3 && Math.floor(t * 8) % 2; if (bl) continue; const pop = Math.min(1, (t - p.t0) / 0.35), yy = y - Math.sin(pop * Math.PI) * 14; g.disc(p.x, p.y + 1, 5, '#0006', 2); lit(g, () => al(g, 0.3, () => g.disc(p.x, yy, 9, c[0], 9))); if (bc) { g.disc(p.x, yy, 6, '#1a1420'); g.disc(p.x, yy, 5, c[0]); g.disc(p.x - 1, yy - 1, 3, c[1]); g.R('#ffffff', p.x - 3, yy - 3, 2, 1); g.R('#2a6a24', p.x - 1, yy - 8, 2, 3); g.R('#6ac24e', p.x + 1, yy - 8, 3, 2); continue; } g.disc(p.x, yy, 5, '#1a1420'); g.disc(p.x, yy, 4, c[0]); if (p.k === 'heal') { g.R('#ffffff', p.x - 2, yy, 5, 1); g.R('#ffffff', p.x, yy - 2, 1, 5); } else if (p.k === 'haste') { g.R('#ffffff', p.x, yy - 3, 2, 3); g.R('#ffffff', p.x - 1, yy, 2, 3); } else if (p.k === 'shield') { g.R('#ffffff', p.x - 2, yy - 2, 5, 3); g.R('#ffffff', p.x - 1, yy + 1, 3, 2); } else { g.R('#ffffff', p.x, yy - 3, 1, 6); g.R('#ffffff', p.x - 2, yy - 1, 5, 1); } }
    for (const q of A.geys || []) { const s = AR.geyAt(q, t); if (s.st !== 'up') continue; const lava = q.kind === 'lava', hh = 62 * Math.sin(Math.min(1, s.q * 1.15) * Math.PI), P = lava ? ['#a8240f', '#ff6a1f', '#ffb02e', '#fff36b'] : ['#2e8ac0', '#5ac4e8', '#b0ecff', '#ffffff']; for (let j = 0; j < hh; j += 2) { const w = 8 - j / hh * 3 + Math.sin(t * 30 + j * 0.4) * 1.4; g.R(P[0], q.x - w, q.y - j, w * 2, 2); g.R(P[1], q.x - w * 0.75, q.y - j, w * 1.5, 2); g.R(P[2], q.x - w * 0.45, q.y - j, w * 0.9, 2); g.R(P[3], q.x - w * 0.18, q.y - j, Math.max(1, w * 0.36), 2); } g.disc(q.x, q.y - hh, 13, P[1], 6); g.disc(q.x, q.y - hh - 1, 9, P[2], 4); for (let i = 0; i < 2; i++) g.part(q.x + (Math.random() - 0.5) * 14, q.y - hh, (Math.random() - 0.5) * 70, -20 - Math.random() * 30, 0.8, P[1 + i], 2, 160); }
    if (A.cart) drawCart(g, A.cart, t, V);
    for (const q of E.ghosts) { const a = Math.min(0.9, (t - q.t0) * 2, (q.until - t) * 1.5), y = q.y - 16 + Math.sin(t * 5 + q.t0) * 3; al(g, Math.max(0, a), () => { lit(g, () => al(g, 0.25, () => g.disc(q.x, y, 14, '#9a8aff', 13))); g.disc(q.x, y, 7, '#e8e0ff', 7); g.R('#e8e0ff', q.x - 7, y, 15, 7); for (let i = 0; i < 5; i++) g.R('#e8e0ff', q.x - 7 + i * 3, y + 6 + Math.round(Math.sin(t * 9 + i) * 1.4), 3, 3); g.R('#b8a8f0', q.x + 4, y - 4, 3, 10); g.R('#1a0a30', q.x - 4, y - 2, 3, 4); g.R('#1a0a30', q.x + 1, y - 2, 3, 4); g.R('#ff5aa0', q.x - 3, y - 1); g.R('#ff5aa0', q.x + 2, y - 1); g.disc(q.x, y + 4, 2, '#1a0a30', 1.4); }); }
    for (const d of E.danger) drawIncoming(g, d, t);
    if (A.bubble) { const b = AR.bubbleAt(A.bubble, t); al(g, 0.8, () => g.ringPx(b.x, b.y - 8, b.r, b.r * 0.95, '#b8a8ff', 0.5)); al(g, 0.1, () => g.disc(b.x, b.y - 8, b.r, '#a898ff', b.r * 0.95)); g.R('#ffffff', b.x - b.r * 0.55, b.y - 8 - b.r * 0.6, 4, 1); g.R('#ffffff', b.x - b.r * 0.66, b.y - 8 - b.r * 0.46, 1, 3); }
    if (E.beam && t >= E.beam.t0 - 0.6) { const b = E.beam, k = Math.min(1, (t - b.t0 + 0.6) / 0.6, (b.until - t) / 0.8); lit(g, () => al(g, 0.12 * Math.max(0, k), () => { ctx.fillStyle = '#ffe88a'; ctx.beginPath(); ctx.moveTo(b.x - 30, V.y); ctx.lineTo(b.x - 4, V.y); ctx.lineTo(b.x + b.r, b.y); ctx.lineTo(b.x - b.r, b.y); ctx.closePath(); ctx.fill(); })); }
    if (g.rows) for (const r of g.rows) { const q = (t - r.t0) / 0.45; if (q > 1) continue; for (let i = 0; i < 5; i++) { const x = r.dir > 0 ? V.x - 20 - i * 26 + q * (V.w + 150) : V.x + V.w + 20 + i * 26 - q * (V.w + 150), y = r.y - 11 + (i % 3) * 3; g.R('#6a4424', x - 7, y, 14, 1); g.R('#e8e8f4', x + r.dir * 7, y - 1, 3, 3); g.R('#d83a3a', x - r.dir * 8, y - 1, 3, 3); } }
    if (g.beams) for (const b of g.beams) { const q = (t - b.t0) / b.dur; if (q > 1) continue; al(g, 1 - q, () => { if (b.bolt) g.boltPx(b.x0, b.y0, b.x, b.y, b.P, 2, b.seed + Math.floor(t * 30)); else { g.linePx(b.x0, b.y0, b.x, b.y, b.P[2], 4); g.linePx(b.x0, b.y0, b.x, b.y, b.P[1], 2); g.linePx(b.x0, b.y0, b.x, b.y, '#ffffff', 1); } }); }
    if (E.wx) weather(g, E.wx, t, V);
    if (E.gust) weather(g, E.gust, t, V);
    if (g.title && t - g.title.t0 < 2) { const q = (t - g.title.t0) / 2, s = g.title.s, w = g.tw(s) * 2, x = V.x + V.w / 2, y = V.y + V.h * 0.19, k = Math.min(1, q * 8), fo = Math.min(1, (1 - q) * 6), hw = (w / 2 + 14) * k; al(g, 0.72 * fo, () => { g.R('#0c0814', x - hw, y - 5, hw * 2, 20); g.R(g.title.c, x - hw, y - 6, hw * 2, 1); g.R(g.title.c, x - hw, y + 15, hw * 2, 1); }); if (k > 0.9) { ctx.save(); ctx.globalAlpha = fo; ctx.translate(Math.round(x - w / 2), Math.round(y)); ctx.scale(2, 2); g.txt(s, 0, 0, '#ffffff'); ctx.restore(); } }
  }
  function drawIncoming(g, d, t) {
    const q = Math.max(0, (t - d.t1 + 0.5) / 0.5); if (q <= 0) return; const x = d.x, y = d.y;
    if (d.kind === 'meteor') { const px = x + 70 * (1 - q), py = y - 150 * (1 - q); for (let i = 7; i > 0; i--) { al(g, 0.8 - i * 0.1, () => g.disc(px + i * 4, py - i * 8, 8 - i * 0.7, i < 3 ? '#ffb02e' : i < 5 ? '#ff6a1f' : '#5a2a20')); } g.disc(px, py, 9, '#2a1412'); g.disc(px - 1, py - 1, 7, '#6a3a2a'); g.disc(px + 2, py + 2, 5, '#ff6a1f'); g.disc(px + 3, py + 3, 3, '#ffe36b'); }
    else if (d.kind === 'icicle') { const py = y - 130 * (1 - q); for (let j = 0; j < 26; j++) { const w = Math.round(j / 26 * 6); g.R('#6ab8e0', x - w, py - j, w * 2 + 1, 1); g.R('#d4f4ff', x - w, py - j, Math.max(1, w), 1); } }
    else if (d.kind === 'rock') { const py = y - 140 * (1 - q); g.disc(x, py - 5, 8, '#1c1512', 7); g.disc(x - 1, py - 6, 7, '#5a4a40', 6); g.disc(x - 3, py - 8, 3, '#8a7868', 2.4); }
  }
  function drawCart(g, c, t, V) {
    const s = AR.cartAt(c, t); if (s.st === 'warn') { const on = Math.floor(t * 9) % 2; for (const x of [-9, 225]) { g.R('#2a2a34', x - 1, c.y - 44, 3, 12); g.disc(x, c.y - 46, 4, on ? '#ff3a2a' : '#5a1410', 4); if (on) lit(g, () => al(g, 0.3, () => g.disc(x, c.y - 46, 11, '#ff5a3a', 10))); } al(g, on ? 0.4 : 0.15, () => { g.R('#ff5a3a', V.x, c.y - 4, V.w, 2); g.R('#ff5a3a', V.x, c.y + 3, V.w, 2); }); return; }
    if (s.st !== 'run') return; const x = s.x, y = c.y + 2 + Math.round(Math.sin(t * 40) * 0.6), d = s.dir;
    put(g, spr('cart', 44, 34, 22, 29, (R, disc) => { disc(0, 1, 17, '#0006', 3); R('#1c1c24', -16, -19, 32, 15); R('#6a4426', -15, -18, 30, 12); R('#8a6038', -15, -18, 30, 2); R('#3a2414', -15, -11, 30, 1); R('#8a8aa0', -16, -20, 32, 2); R('#8a8aa0', -12, -18, 2, 12); R('#8a8aa0', 10, -18, 2, 12); for (const [x2, y2, r, c2] of [[-9, -21, 5, '#4a3e38'], [-1, -23, 6, '#5a4a40'], [8, -21, 5, '#4a3e38']]) { disc(x2, y2, r, '#1c1512', r * 0.8); disc(x2 - 1, y2 - 1, r - 1, c2, r * 0.65); } R('#ffd04d', -4, -26, 3, 2); R('#7ad0ff', 6, -24, 3, 3); R('#ffd04d', -11, -23, 2, 2); for (const x2 of [-9, 9]) { disc(x2, -3, 4.4, '#101018'); disc(x2, -3, 3, '#6a6a7a'); disc(x2, -3, 1, '#c8c8d8'); } }), x, y);
    g.disc(x + d * 17, y - 13, 2.4, '#ffe88a'); lit(g, () => al(g, 0.16, () => { g.ctx.fillStyle = '#ffe88a'; g.ctx.beginPath(); g.ctx.moveTo(x + d * 17, y - 13); g.ctx.lineTo(x + d * 66, y - 26); g.ctx.lineTo(x + d * 66, y + 6); g.ctx.closePath(); g.ctx.fill(); }));
    for (let i = 0; i < 2; i++) g.part(x - d * 10, y, -d * (20 + Math.random() * 50), -10 - Math.random() * 26, 0.4, Math.random() < 0.5 ? '#ffe36b' : '#ff8a2a', 1, 120);
  }
  function weather(g, w, t, V) {
    const k = Math.min(1, (t - w.t0) / 0.8, (w.until - t) / 0.8), ctx = g.ctx, fill = (c, a) => al(g, a * k, () => { ctx.fillStyle = c; ctx.fillRect(V.x, V.y, V.w, V.h); }); if (k <= 0) return;
    const drops = (n, fn) => { for (let i = 0; i < n; i++) fn(i, hash(i, 91), hash(i, 92)); };
    if (w.k === 'rain') { fill('#1a3a6a', 0.22); al(g, 0.6 * k, () => drops(90, (i, a, b) => { const y = V.y + (b * V.h + t * 330) % V.h, x = V.x + (a * V.w - y * 0.18 + 200 + V.w) % V.w; g.R('#b8dcff', x, y, 1, 6); })); al(g, 0.6 * k, () => drops(14, (i, a, b) => { const q = (t * 2.5 + a) % 1, s = Math.floor(t * 2.5 + a); g.ringPx(V.x + hash(i, s) * V.w, V.y + V.h * 0.3 + hash(s, i) * V.h * 0.65, 1 + q * 4, 0.6 + q * 1.8, '#d8f0ff', 0.6); })); }
    else if (w.k === 'sun') { lit(g, () => { al(g, 0.12 * k, () => { ctx.fillStyle = '#ffb03a'; ctx.fillRect(V.x, V.y, V.w, V.h); }); al(g, 0.1 * k, () => { ctx.fillStyle = '#fff0a0'; for (let i = 0; i < 6; i++) { const a = 0.5 + i * 0.22 + Math.sin(t * 0.4) * 0.05; ctx.beginPath(); ctx.moveTo(V.x, V.y); ctx.lineTo(V.x + Math.cos(a) * 520, V.y + Math.sin(a) * 520); ctx.lineTo(V.x + Math.cos(a + 0.1) * 520, V.y + Math.sin(a + 0.1) * 520); ctx.closePath(); ctx.fill(); } }); }); }
    else if (w.k === 'hail') { fill('#2a4a7a', 0.18); drops(60, (i, a, b) => al(g, 0.9 * k, () => { const y = V.y + (b * V.h + t * 240) % V.h, x = V.x + (a * V.w - y * 0.12 + 200 + V.w) % V.w; g.R('#ffffff', x, y, i % 4 ? 1 : 2, 2); })); }
    else if (w.k === 'storm') { fill('#14102e', 0.34); al(g, 0.4 * k, () => drops(50, (i, a, b) => { const y = V.y + (b * V.h + t * 360) % V.h, x = V.x + (a * V.w - y * 0.25 + 250 + V.w) % V.w; g.R('#9ab4e0', x, y, 1, 6); })); al(g, 0.85 * k, () => { for (let i = 0; i < 9; i++) { const x = V.x + ((i * 38 + t * 9) % (V.w + 60)) - 30; g.disc(x, V.y + 6 + (i % 3) * 5, 26, i % 2 ? '#2a2444' : '#3a3358', 10); } }); }
    else if (w.k === 'sandstorm') { fill('#c8964a', 0.3); al(g, 0.75 * k, () => drops(110, (i, a, b) => { const x = V.x + (a * V.w + t * w.dir * (190 + b * 140) + V.w * 99) % V.w, y = V.y + 40 + (b * V.h + Math.sin(t * 2 + i) * 6) % (V.h - 40); g.R(i % 3 ? '#e8c88a' : '#fff0c8', x, y, 3 + (i % 5), 1); })); al(g, 0.18 * k, () => { for (let i = 0; i < 6; i++) { const x = V.x + (i * 60 + t * w.dir * 90 + V.w * 99) % (V.w + 80) - 40; g.disc(x, 120 + i * 34, 46, '#e0b870', 14); } }); }
    else if (w.k === 'blizzard') { fill('#b8d0ee', 0.24); drops(130, (i, a, b) => al(g, 0.95 * k, () => { const x = V.x + (a * V.w + t * w.dir * (150 + b * 120) + V.w * 99) % V.w, y = V.y + (b * V.h + t * 90 + a * 50) % V.h; g.R('#ffffff', x, y, i % 4 ? 2 : 3, i % 4 ? 1 : 2); })); }
    else if (w.k === 'fog') { fill('#a8a4c8', 0.22); al(g, 0.2 * k, () => { for (let i = 0; i < 9; i++) { const x = V.x + (i * 47 + t * (6 + i * 2)) % (V.w + 120) - 60, y = 84 + i * 28; g.disc(x, y, 58, '#d8d4ec', 15); } }); }
    else if (w.k === 'dark') { // Lichtkegel um jede Karte: auf eigener Fläche ausgestanzt, damit sich Kegel nicht gegenseitig verdunkeln
      const cv = g._dark || (g._dark = Object.assign(document.createElement('canvas'), { width: V.w, height: V.h })), c = cv.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, V.w, V.h); c.fillStyle = '#04020c'; c.fillRect(0, 0, V.w, V.h); c.globalCompositeOperation = 'destination-out';
      for (const [q, a] of [[1, 0.45], [0.78, 1]]) { c.globalAlpha = a; for (const f of g.sim.alive()) { const r = (38 + Math.sin(t * 6 + f.x) * 1.5) * q; c.beginPath(); c.ellipse(f.x - V.x, f.y - 12 - V.y, r, r * 0.85, 0, 0, Math.PI * 2); c.fill(); } } c.globalAlpha = 1;
      al(g, 0.62 * k, () => ctx.drawImage(cv, V.x, V.y));
    }
    else if (w.k === 'wind') { al(g, 0.5 * k, () => drops(26, (i, a, b) => { const x = V.x + (a * V.w + t * w.dir * (260 + b * 120) + V.w * 99) % (V.w + 60) - 30, y = V.y + 60 + b * (V.h - 80) + Math.sin(t * 3 + i) * 4; g.R('#ffffff', x, y, 16 + (i % 4) * 5, 1); if (i % 4 === 0) { g.R('#ffffff', x + (w.dir > 0 ? 24 : -4), y - 2, 4, 1); g.R('#ffffff', x + (w.dir > 0 ? 27 : -4), y - 2, 1, 3); } })); drops(12, (i, a, b) => al(g, k, () => { const x = V.x + (a * V.w + t * w.dir * (160 + b * 90) + V.w * 99) % V.w, y = V.y + 70 + (b * V.h * 0.75 + Math.sin(t * 5 + i) * 10); g.R(i % 2 ? '#8ac84a' : '#d8a03a', x, y, 2, 2); })); }
  }
  // schwarzer Kartenschatten für „fällt durch den Boden“ usw. regelt battle.js

  // ======== Ereignisse der Simulation → Partikel, Texte, Wackeln ========
  const TITLE_C = { meteor: '#ff6a1f', quake: '#c8a070', icefall: '#9fe7ff', arrows: '#ff5a4a', tide: '#3ab0d4', sunbeam: '#ffe88a', ghosts: '#a88aff', sun: '#ffb02e', rain: '#3fa7ff', hail: '#c8f4ff', storm: '#ffe14d', sandstorm: '#e8b85a', blizzard: '#d4ecff', fog: '#b8b4d8', dark: '#6a5a9a', wind: '#e8f8ff' };
  const RUB = { rootgate: ['#5a3a22', '#7a5434', '#3a8a30'], icegate: ['#ffffff', '#bfe6f8', '#6ab0d8'], crackwall: ['#7c6654', '#5e4c40', '#9a8470'], crypt: ['#5a5668', '#3a3848', '#8a88a0'], cell: ['#8a869a', '#b0aec4', '#5a5668'] };
  function event(g, ev) {
    const t = g.sim.t, x = ev.x, y = ev.y, shake = (d, a) => { g.shakeUntil = Math.max(g.shakeUntil, t + d); g.quakeUntil = Math.max(g.quakeUntil, t + d); g.shakeAmp = Math.max(g.shakeAmp, a || 2); }, glow = (r, c, c2, d = 0.4) => g.glows.push({ x, y: y - 6, r, c, c2, t0: t, dur: d }), B = (P, dur = 0.3, bolt) => (g.beams = (g.beams || []).filter(b => t - b.t0 < b.dur)).push({ x0: ev.x0, y0: ev.y0, x, y, P, t0: t, dur, bolt, seed: Math.random() * 99 });
    const EL = ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'];
    switch (ev.v) {
      case 'event': case 'weather': g.title = { s: ev.n, t0: t, c: TITLE_C[ev.k] || '#ffffff' }; if (ev.k === 'quake') { shake(1.4, 3); } break;
      case 'impact': {
        const k = ev.kind; if (k === 'meteor') { shake(0.3, 4); glow(24, '#ff6a1f', '#fff36b', 0.45); g.decal('fire', x, y + 2, 16, 6); g.burst(x, y - 4, 34, ['#ffb02e', '#ff6a1f', '#3a1a10', '#fff36b'], 90, 0.8, 120, 2); }
        else if (k === 'icicle') { glow(15, '#9fe7ff', '#ffffff'); g.burst(x, y - 6, 26, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 70, 0.6, 130, 2); shake(0.12, 2); }
        else if (k === 'rock') { g.burst(x, y - 4, 24, ['#8a7868', '#5a4a40', '#2a211c', '#c8b8a0'], 60, 0.7, 140, 2); shake(0.18, 2); g.decal('fighting', x, y + 2, 10, 5); }
        else if (k === 'bolt') { g.beams = g.beams || []; g.beams.push({ x0: x + (Math.random() - 0.5) * 40, y0: g.view.y, x, y, P: EL, t0: t, dur: 0.28, bolt: true, seed: Math.random() * 99 }); glow(18, '#ffe14d', '#ffffff'); g.flashUntil = t + 0.06; g.flashCol = '#fffbe0'; g.burst(x, y - 4, 16, ['#ffe14d', '#ffffff'], 70, 0.4, 40); g.decal('electric', x, y + 2, 10, 4); }
        break; }
      case 'arrowfly': g.rows = (g.rows || []).filter(r => t - r.t0 < 0.5); g.rows.push({ y: ev.y, dir: ev.dir, t0: t }); break;
      case 'boom': { const P = { fire: ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f'], ice: ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], electric: EL }[ev.k]; shake(0.28, 3); glow(ev.r, P[2], P[0], 0.4); g.burst(x, y - 8, 40, P, 100, 0.7, 60, 2); g.strikes.push({ vis: 'boom', k: ev.k, x, y, r: ev.r, t0: t, dur: 0.5 }); g.decal(ev.k, x, y + 2, ev.r * 0.7, 6); g.num(x, y - 34, 'BUMM!', P[1]); break; }
      case 'reveal': shake(0.4, 3); g.burst(x, y - 12, 44, RUB[ev.kind] || ['#8a8a8a', '#5a5a5a', '#bababa'], 80, 0.9, 130, 2); glow(26, '#ffe88a', '#ffffff', 0.9); g.title = { s: ev.s === 'spring' ? 'HEILQUELLE ENTDECKT!' : 'SCHATZ ENTDECKT!', t0: t, c: '#ffe88a' }; break;
      case 'ignite': g.burst(x, y - 6, ev.small ? 10 : 20, ['#fff36b', '#ffb02e', '#ff6a1f'], 40, 0.6, -30); if (!ev.small) g.num(x, y - 22, 'ES BRENNT!', '#ff9a3c'); break;
      case 'douse': smoke(g, x, y - 6, 14); g.burst(x, y - 6, 10, ['#8fd3ff', '#e6f7ff'], 40, 0.4, 80); break;
      case 'grow': g.burst(x, y - 4, 16, ['#7ad84a', '#c8ffb0', '#3a9a34'], 30, 0.6, -20); break;
      case 'crust': smoke(g, x, y - 4, 24, ['#d8d4e0', '#8a8490', '#ffffff']); g.num(x, y - 20, 'ERSTARRT', '#c8c0c8'); break;
      case 'flare': glow(26, '#ff6a1f', '#fff36b'); g.burst(x, y - 4, 24, ['#ffb02e', '#ff6a1f', '#fff36b'], 60, 0.6, 60); break;
      case 'melt': smoke(g, x, y - 4, 20); g.num(x, y - 20, 'GESCHMOLZEN', '#8fd3ff'); break;
      case 'icebreak': shake(0.25, 3); g.burst(x, y - 4, 36, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 80, 0.7, 120, 2); g.num(x, y - 20, 'EIS BRICHT!', '#9fe7ff'); break;
      case 'freeze': g.burst(x, y - 4, 24, ['#ffffff', '#d4f6ff', '#9fe7ff'], 40, 0.6, 0); g.num(x, y - 20, 'GEFROREN', '#d4f6ff'); break;
      case 'charge': glow(26, '#ffe14d', '#ffffff'); g.num(x, y - 20, 'UNTER STROM!', '#ffe14d'); break;
      case 'gas': shake(0.3, 3); glow(34, '#a8e04a', '#fff36b', 0.5); g.burst(x, y - 6, 46, ['#c8f04a', '#ffb02e', '#ff6a1f', '#4a6a2a'], 90, 0.8, 20, 2); g.num(x, y - 26, 'GASEXPLOSION!', '#c8f04a'); break;
      case 'steam': smoke(g, x, y - 4, 18, ['#ffffff', '#d8e4f0']); break;
      case 'coil': glow(20, '#7ad0ff', '#ffffff'); break;
      case 'zap': B(ev.c === 'totem' ? ['#ffffff', '#8affe0', '#2ab8a0', '#0a4a40'] : ['#ffffff', '#c8f0ff', '#7ad0ff', '#2a5a8a'], 0.3, ev.c !== 'totem'); g.burst(x, y, 10, ev.c === 'totem' ? ['#8affe0', '#ffffff'] : ['#c8f0ff', '#ffffff'], 40, 0.35); break;
      case 'totem': g.totemT = t; g.num(108, 112, 'STEINKÖPFE!', '#8affe0'); break;
      case 'magnet': g.num(x, y - 32, 'MAGNETFELD', '#a8a0ff'); break;
      case 'mirror': B(g.P(ev.k), 0.32); g.num(ev.x0, ev.y0 - 18, 'GESPIEGELT!', '#c8f0ff'); break;
      case 'toxic': g.burst(x, y - 18, 18, ['#c88aff', '#7a3ab0', '#c8f04a'], 34, 0.8, -10, 2); break;
      case 'vine': g.burst(x, y - 8, 12, ['#3a9a3a', '#7ad85a', '#ff5a8a'], 36, 0.5, 60); g.num(x, y - 34, 'GEFESSELT', '#7ad85a'); break;
      case 'geyser': shake(0.2, 2); break;
      case 'bell': g.num(ev.dir > 0 ? 6 : 210, ev.y - 60, 'KLING KLING!', '#ffcc33'); break;
      case 'crash': shake(0.15, 3); g.burst(x, y - 10, 16, ['#ffe36b', '#ffffff', '#8a8aa0'], 80, 0.4, 80, 2); g.num(x, y - 34, 'RUMMS!', '#ffcc33'); break;
      case 'crack': g.burst(x, y, 6, ['#8a7a6a', '#c8b89a'], 20, 0.4, 40); break;
      case 'collapse': shake(0.12, 2); g.burst(x, y, 22, ev.door ? ['#8a5a30', '#6a4424', '#8a88a0'] : ['#c0a070', '#8a6a48', '#e8cc98', '#5a3e22'], 46, 0.7, 150, 2); break;
      case 'fallin': g.num(x, y - 26, 'AAAH!', '#ffcc33'); break;
      case 'land': case 'drop': shake(0.12, 2); g.burst(x, y, 14, ['#b8a894', '#8a7a6a', '#d8ccb8'], 40, 0.45, 40); break;
      case 'port': for (const [a, b] of [[ev.x0, ev.y0], [x, y]]) g.burst(a, b - 10, 18, PORT[ev.c], 44, 0.5, -20, 2); break;
      case 'switch': g.num(x, y - 14, 'KLICK!', '#5aff9a'); g.burst(x, y - 2, 10, ['#5aff9a', '#ffffff'], 30, 0.4); break;
      case 'pick': if (AR.BERRY_COL[ev.k]) { const c = AR.BERRY_COL[ev.k]; g.num(x, y - 34, 'BEERE!', c[1]); g.burst(x, y - 14, 14, [...c, '#ffffff'], 34, 0.6, -20); break; } g.num(x, y - 34, { heal: 'BEERE!', haste: 'TEMPO!', shield: 'SCHILD!', power: 'KRAFT!' }[ev.k], ICON[ev.k][0]); g.burst(x, y - 14, 16, [...ICON[ev.k], '#ffffff'], 36, 0.6, -20); break;
      case 'ghost': g.burst(x, y - 8, 20, ['#e8e0ff', '#9a8aff', '#3a2a6a'], 34, 0.8, -20, 2); break;
      case 'haunt': g.burst(x, y - 12, 20, ['#e8e0ff', '#9a8aff', '#ff5aa0'], 50, 0.5, 0, 2); g.num(x, y - 34, 'BUH!', '#c8b8ff'); break;
    }
  }
  root.ArenaArt = { bg, classicAnim: (g, t) => AMB.classic(g, t), under, over, object, event, flame };
})(typeof self !== 'undefined' ? self : this);
