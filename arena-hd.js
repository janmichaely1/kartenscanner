// HD-Arenen (ab v309): weich gemalt statt Pixelart. Hintergrund einmal in 4-facher Auflösung, Pflanzen als HD-Sprites, Leuchten als eigene Ebene.
// Bisher nur der Leuchtpilzwald (mycel). arena-art.js und battle.js reichen hierher weiter, wenn eine Arena hd: true hat.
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

  // ======== Farben ========
  const PAL = {
    violet: { hi: '#ffe0ff', a: '#cc74f2', b: '#7c30c4', c: '#2c0f58', lip: '#ff9cf0', g1: '#ffe6ac', g2: '#ff9650', g3: '#7c2656', spot: '#fff0d4', s1: '#f6e0ff', s2: '#a583cc', s3: '#362660', glow: '#c06aff', under: '#ffae5e' },
    cyan: { hi: '#f0fffc', a: '#56e6e2', b: '#1a84b2', c: '#0a2a58', lip: '#a8fff2', g1: '#eafff6', g2: '#5cffd2', g3: '#125a74', spot: '#f2fffa', s1: '#e4fffa', s2: '#7ebccc', s3: '#1a4460', glow: '#4cf4e0', under: '#7cffe2' },
    rose: { hi: '#ffeaf0', a: '#ff78ac', b: '#c22e7e', c: '#460e40', lip: '#ffc0d6', g1: '#fff2ce', g2: '#ffbc70', g3: '#8a2a4c', spot: '#fff6e6', s1: '#ffece6', s2: '#cc9eac', s3: '#543052', glow: '#ff6cae', under: '#ffc480' },
    amber: { hi: '#fff6d2', a: '#ffb947', b: '#d2661e', c: '#5c220e', lip: '#ffe28a', g1: '#fffad0', g2: '#ffd05a', g3: '#8a4214', spot: '#fffbe8', s1: '#fff4da', s2: '#d0ab84', s3: '#5a3c34', glow: '#ffb040', under: '#ffd870' }
  };
  const fogged = (P, c, f) => { const o = {}; for (const k in P) o[k] = mix(P[k], c, k === 'glow' || k === 'g1' || k === 'g2' || k === 'under' ? f * 0.55 : f); return o; };

  // ======== Malen: Pilze, Farne, Blätter, Stämme … (in Weltmaßen, Fußpunkt x/y) ========
  function mush(c, x, y, o) {
    const { w, h, P, lean = 0, seed = 1, spots = 7 } = o, d = o.d || w * 0.86, sw = o.sw || w * 0.24, ry = o.ry || w * 0.25, r = rng(seed), cx = x + lean, cy = y - h;
    // Lamellen
    c.save(); c.beginPath(); c.ellipse(cx, cy, w * 0.97, ry, 0, 0, TAU); c.fillStyle = rad(c, cx, cy, 0, cx, cy, w, [0, P.g3], [0.3, P.g2], [0.78, P.g1], [1, P.g2]); c.fill(); c.clip();
    const n = Math.round(cl(w * 2.4, 16, 72)); c.lineWidth = Math.max(0.16, w * 0.016);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, q = 0.2 + (i % 2) * 0.24; c.strokeStyle = A(P.g3, 0.62); c.beginPath(); c.moveTo(cx + Math.cos(a) * w * q, cy + Math.sin(a) * ry * q); c.quadraticCurveTo(cx + Math.cos(a + 0.06) * w * 0.7, cy + Math.sin(a + 0.06) * ry * 0.7, cx + Math.cos(a) * w, cy + Math.sin(a) * ry); c.stroke(); }
    c.fillStyle = lin(c, 0, cy - ry, 0, cy + ry * 0.5, [0, A(P.c, 0.85)], [1, A(P.c, 0)]); c.fillRect(cx - w, cy - ry, w * 2, ry * 2); c.restore();
    // Stiel
    c.save(); c.beginPath(); c.moveTo(cx - sw * 0.62, cy); c.bezierCurveTo(cx - sw * 0.72, cy + h * 0.42, x - sw * 0.66, y - h * 0.34, x - sw * 1.4, y - sw * 0.12); c.quadraticCurveTo(x, y + sw * 0.62, x + sw * 1.4, y - sw * 0.12); c.bezierCurveTo(x + sw * 0.66, y - h * 0.34, cx + sw * 0.72, cy + h * 0.42, cx + sw * 0.62, cy); c.quadraticCurveTo(cx, cy - ry * 0.3, cx - sw * 0.62, cy); c.closePath();
    const mx = (x + cx) / 2; c.fillStyle = lin(c, mx - sw * 1.1, 0, mx + sw * 1.1, 0, [0, P.s2], [0.32, P.s1], [0.62, P.s2], [1, P.s3]); c.fill(); c.clip();
    c.lineWidth = Math.max(0.14, w * 0.014); for (let i = 0; i < 9; i++) { const u = -0.9 + i * 0.225 + r() * 0.08; c.strokeStyle = A(i % 2 ? P.s3 : '#ffffff', i % 2 ? 0.34 : 0.22); c.beginPath(); c.moveTo(cx + sw * 0.6 * u, cy); c.bezierCurveTo(cx + sw * 0.66 * u, cy + h * 0.42, x + sw * 0.62 * u, y - h * 0.34, x + sw * 1.4 * u, y); c.stroke(); }
    c.fillStyle = lin(c, 0, cy, 0, cy + h * 0.55, [0, A(P.under, 0.62)], [0.45, A(P.under, 0.2)], [1, A(P.under, 0)]); c.fillRect(mx - w, cy, w * 2, h); c.fillStyle = lin(c, 0, y - h * 0.42, 0, y + sw * 0.4, [0, A('#0a1430', 0)], [1, A('#0a1430', 0.72)]); c.fillRect(mx - w, y - h * 0.5, w * 2, h); c.restore();
    if (o.ring !== false) { const q = 0.3, rx = cx + (x - cx) * q, yy = cy + h * q; c.beginPath(); c.moveTo(rx - sw * 0.68, yy - sw * 0.2); c.quadraticCurveTo(rx, yy + sw * 0.1, rx + sw * 0.68, yy - sw * 0.2); for (let i = 0; i <= 8; i++) { const u = 1 - i / 4; c.lineTo(rx + sw * 1.12 * u, yy + sw * (0.62 - 0.32 * u * u) + (i % 2 ? sw * 0.16 : 0)); } c.closePath(); c.fillStyle = lin(c, rx - sw, 0, rx + sw, 0, [0, P.s2], [0.35, P.s1], [1, P.s3]); c.fill(); }
    // Hut
    c.save(); c.beginPath(); c.moveTo(cx - w, cy + ry * 0.06); c.bezierCurveTo(cx - w * 1.05, cy - d * 0.6, cx - w * 0.54, cy - d, cx - w * 0.02, cy - d); c.bezierCurveTo(cx + w * 0.56, cy - d, cx + w * 1.05, cy - d * 0.56, cx + w, cy + ry * 0.06); c.bezierCurveTo(cx + w * 0.62, cy - ry * 0.98, cx - w * 0.62, cy - ry * 0.98, cx - w, cy + ry * 0.06); c.closePath();
    c.fillStyle = rad(c, cx - w * 0.32, cy - d * 0.78, 0, cx - w * 0.05, cy - d * 0.25, w * 1.16, [0, P.hi], [0.2, mix(P.hi, P.a, 0.6)], [0.42, P.a], [0.76, P.b], [1, P.c]); c.fill(); c.clip();
    c.lineWidth = w * 0.03; for (let i = 0; i < 15; i++) { const u = -1 + i / 7; c.strokeStyle = A(i % 2 ? P.c : P.hi, i % 2 ? 0.12 : 0.08); c.beginPath(); c.moveTo(cx - w * 0.02, cy - d); c.quadraticCurveTo(cx + u * w * 0.95, cy - d * 0.82, cx + u * w, cy); c.stroke(); }
    for (let i = 0; i < 16; i++) oval(c, cx + (r() - 0.5) * w * 1.9, cy - r() * d, w * (0.05 + r() * 0.12), w * (0.03 + r() * 0.06), A(r() < 0.5 ? P.c : P.a, 0.13));
    c.fillStyle = lin(c, 0, cy - ry * 0.7, 0, cy - d * 0.42, [0, A(P.c, 0.55)], [1, A(P.c, 0)]); c.fillRect(cx - w * 1.1, cy - d, w * 2.2, d * 1.3);
    const SP = []; for (let i = 0, k = 0; i < spots && k < 400; k++) { // Tupfen folgen der Wölbung und halten Abstand
      const u = (r() - 0.5) * 1.76, v = 0.2 + 0.72 * r(), hw = w * Math.sqrt(1 - v * v * 0.92), px = cx + u * hw * 0.92, py = cy - d * v * 0.97 - ry * 0.5 * (1 - v), s = w * (0.05 + r() * 0.1) * (o.sp || 1), fx = Math.sqrt(1 - u * u * 0.8);
      if (SP.some(q => Math.hypot(q[0] - px, q[1] - py) < (q[2] + s) * 1.35)) continue; SP.push([px, py, s]); i++;
      oval(c, px + s * 0.12, py + s * 0.3, s * fx * 1.08, s * 0.82, A(P.c, 0.4), u * 0.5); oval(c, px, py, s * fx, s * 0.76, rad(c, px - s * 0.3, py - s * 0.3, 0, px, py, s * 1.1, [0, '#ffffff'], [0.55, P.spot], [1, mix(P.spot, P.b, 0.45)]), u * 0.5);
    }
    oval(c, cx - w * 0.36, cy - d * 0.8, w * 0.3, d * 0.13, rad(c, cx - w * 0.36, cy - d * 0.8, 0, cx - w * 0.36, cy - d * 0.8, w * 0.3, [0, 'rgba(255,255,255,0.75)'], [1, 'rgba(255,255,255,0)']), -0.42);
    c.restore();
    c.lineWidth = Math.max(0.22, w * 0.032); c.strokeStyle = lin(c, cx - w * 0.2, 0, cx + w, 0, [0, A(o.rim || '#8af6ff', 0)], [0.7, A(o.rim || '#8af6ff', 0.85 * (o.ra || 1))], [1, A(o.rim || '#8af6ff', 0.95 * (o.ra || 1))]); c.beginPath(); c.moveTo(cx - w * 0.02, cy - d); c.bezierCurveTo(cx + w * 0.56, cy - d, cx + w * 1.05, cy - d * 0.56, cx + w, cy + ry * 0.06); c.stroke();
    c.lineWidth = Math.max(0.2, w * 0.03); c.strokeStyle = A(P.g1, 0.95 * (o.ra || 1)); c.beginPath(); c.moveTo(cx - w, cy + ry * 0.06); c.bezierCurveTo(cx - w * 0.62, cy - ry * 0.98, cx + w * 0.62, cy - ry * 0.98, cx + w, cy + ry * 0.06); c.stroke();
  }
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
  function bush(c, x, y, s, seed, a, b, vein) { const r = rng(seed); for (let i = 0; i < 9; i++) { const u = (i / 8 - 0.5) * 2, q = [0, 8, 1, 7, 2, 6, 3, 5, 4][i], an = -Math.PI / 2 + (q / 8 - 0.5) * 2.7; leaf(c, x + Math.cos(an) * s * 0.1, y, s * (0.8 + r() * 0.35), an, s * 0.24, mix(a, '#04121c', 0.35 - i * 0.04), b, vein); } }
  // Glockenblume: gebogener Stängel, leuchtende Kelche
  function bell(c, x, y, h, dir, color, n = 3) {
    const B = [[x, y], [x - dir * h * 0.16, y - h * 0.75], [x + dir * h * 0.1, y - h * 1.12], [x + dir * h * 0.56, y - h * 0.78]], at = q => { const p = 1 - q; return [0, 1].map(k => p * p * p * B[0][k] + 3 * p * p * q * B[1][k] + 3 * p * q * q * B[2][k] + q * q * q * B[3][k]); };
    for (const [k, w] of [['#0a3038', 0.075], ['#3aa890', 0.036]]) { c.strokeStyle = k; c.lineWidth = Math.max(0.4, h * w); c.beginPath(); c.moveTo(...B[0]); c.bezierCurveTo(...B[1], ...B[2], ...B[3]); c.stroke(); }
    leaf(c, x, y, h * 0.42, -Math.PI / 2 - dir * 0.9, h * 0.075, '#0f4a4c', '#2f9a88', A('#8affe0', 0.5)); leaf(c, x, y, h * 0.36, -Math.PI / 2 + dir * 1.05, h * 0.07, '#0f4a4c', '#2f9a88', A('#8affe0', 0.5));
    for (let i = 0; i < n; i++) { const q = i / Math.max(1, n - 1), [bx, by] = at(1 - q * 0.42), s = h * (0.17 - q * 0.03); glow(c, bx, by + s, s * 3.2, color, 0.6); c.beginPath(); c.moveTo(bx - s * 0.24, by); c.bezierCurveTo(bx - s * 0.66, by + s * 0.6, bx - s * 0.56, by + s * 1.05, bx - s * 0.92, by + s * 1.42); c.quadraticCurveTo(bx - s * 0.4, by + s * 1.22, bx, by + s * 1.58); c.quadraticCurveTo(bx + s * 0.4, by + s * 1.22, bx + s * 0.92, by + s * 1.42); c.bezierCurveTo(bx + s * 0.56, by + s * 1.05, bx + s * 0.66, by + s * 0.6, bx + s * 0.24, by); c.closePath(); c.fillStyle = lin(c, 0, by, 0, by + s * 1.55, [0, mix(color, '#1a3a78', 0.55)], [0.55, color], [1, '#ffffff']); c.fill(); c.strokeStyle = A('#ffffff', 0.35); c.lineWidth = s * 0.07; for (const u of [-0.32, 0, 0.32]) { c.beginPath(); c.moveTo(bx + u * s * 0.3, by + s * 0.2); c.quadraticCurveTo(bx + u * s * 1.1, by + s * 0.8, bx + u * s * 1.5, by + s * 1.3); c.stroke(); } }
  }
  function rock(c, x, y, r, seed, moss = '#3a9a78') {
    const q = rng(seed), n = 9, p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (0.82 + q() * 0.3); p.push([x + Math.cos(a) * k, y - r * 0.36 + Math.sin(a) * k * 0.68]); }
    oval(c, x + r * 0.15, y + r * 0.22, r * 1.25, r * 0.42, 'rgba(2,8,18,0.5)'); const path = () => { c.beginPath(); p.forEach(([a, b], i) => { const [e, f] = p[(i + 1) % n]; i ? c.quadraticCurveTo(a, b, (a + e) / 2, (b + f) / 2) : c.moveTo((a + e) / 2, (b + f) / 2); }); c.quadraticCurveTo(p[0][0], p[0][1], (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); c.closePath(); };
    path(); c.save(); c.fillStyle = lin(c, x - r * 0.7, y - r, x + r * 0.6, y + r * 0.4, [0, '#8a9ec0'], [0.4, '#54668c'], [1, '#1c2646']); c.fill(); c.clip(); c.strokeStyle = 'rgba(10,18,40,0.5)'; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(x - r * 0.1, y - r); c.lineTo(x + r * 0.1, y - r * 0.4); c.lineTo(x - r * 0.15, y + r * 0.3); c.stroke();
    for (let i = 0; i < 26; i++) { const u = (q() - 0.5) * 1.9; oval(c, x + u * r, y - r * (0.98 - Math.abs(u) * 0.42) + q() * r * 0.3, r * 0.16, r * 0.11, A(q() < 0.5 ? moss : mix(moss, '#a4ffd0', 0.35), 0.8)); } c.restore();
  }
  // Stamm für die Kulisse: gewellte Ränder, Wurzelfuß, Rinde, Lichtkante auf der Seite s
  function trunk(c, x, top, base, w, dark, light, s, seed, rim, ra = 0.5) {
    const r = rng(seed), k = r() * 9, L = [], R = [], n = 16, bend = (r() - 0.5) * w * 0.7; for (let i = 0; i <= n; i++) { const q = i / n, y = top + (base - top) * q, f = 0.8 + 0.2 * q + Math.pow(q, 7) * 1.5, o = Math.sin(q * 2.6 + k) * bend; L.push([x + o - w * f + Math.sin(q * 11 + k) * w * 0.08, y]); R.push([x + o + w * f + Math.sin(q * 9 + k * 2) * w * 0.08, y]); }
    c.save(); c.beginPath(); L.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); [...R].reverse().forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fillStyle = s > 0 ? lin(c, x - w, 0, x + w, 0, [0, dark], [0.6, mix(dark, light, 0.35)], [1, light]) : lin(c, x - w, 0, x + w, 0, [0, light], [0.4, mix(dark, light, 0.35)], [1, dark]); c.fill(); c.clip();
    for (let i = 0; i < w * 1.6; i++) { const u = (r() - 0.5) * 2, y0 = top + r() * (base - top), l = 8 + r() * 30; c.strokeStyle = A(r() < 0.6 ? '#030a16' : light, 0.28); c.lineWidth = 0.3 + r() * w * 0.05; c.beginPath(); c.moveTo(x + u * w, y0); c.quadraticCurveTo(x + u * w + (r() - 0.5) * w * 0.4, y0 + l * 0.5, x + u * w * (1 + Math.max(0, y0 + l - base + 14) * 0.05), y0 + l); c.stroke(); } c.restore();
    if (rim) { c.strokeStyle = A(rim, ra); c.lineWidth = Math.max(0.35, w * 0.055); c.beginPath(); (s > 0 ? R : L).forEach(([a, b], i) => i ? c.lineTo(a - s * w * 0.03, b) : c.moveTo(a, b)); c.stroke(); }
  }
  const blades = (c, x, y, s, r, cols, n = 5) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1 || 1) - 0.5) * 2, h = s * (0.7 + r() * 0.6); c.strokeStyle = cols[Math.floor(r() * cols.length)]; c.lineWidth = 0.32 + r() * 0.3; c.beginPath(); c.moveTo(x + u * s * 0.28, y); c.quadraticCurveTo(x + u * s * 0.34, y - h * 0.6, x + u * s * (0.55 + r() * 0.35), y - h); c.stroke(); } };

  // ======== Hintergrund: Leuchtpilzwald ========
  const LIGHTS = [], THREADS = []; // leuchtende Stellen des Bildes (pulsieren im Spiel) und Myzelfäden (Lichtpunkte wandern darauf)
  const edgeK = a => 1 + 0.035 * Math.sin(a * 7 + 1.3) + 0.022 * Math.sin(a * 13 + 0.4) + 0.012 * Math.sin(a * 23);
  function paintMycel(V) {
    const { cv, c } = canvas(V.w, V.h, BK), [ex, ey, rx, ry] = ARENAS.mycel.feet.e, r = rng(77), X0 = V.x, Y0 = V.y, X1 = V.x + V.w, Y1 = V.y + V.h, HOR = 84; c.translate(-X0, -Y0); LIGHTS.length = THREADS.length = 0;
    const light = (x, y, rr, color, a = 0.5) => { glow(c, x, y, rr, color, a); LIGHTS.push({ x, y, r: rr, c: color, ph: r() * 6 }); };
    const E = (a, k = 1) => [ex + Math.cos(a) * (rx + 9) * edgeK(a) * k, ey + Math.sin(a) * (ry + 8) * edgeK(a) * k], ring = k => { c.beginPath(); for (let i = 0; i <= 140; i++) { const [x, y] = E(i / 140 * TAU, k); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    // Himmel zwischen den Bäumen: Dunst mit Licht in der Mitte
    c.fillStyle = lin(c, 0, Y0, 0, HOR + 14, [0, '#06102a'], [0.35, '#0c2a4c'], [0.72, '#17606e'], [1, '#1d6c70']); c.fillRect(X0, Y0, V.w, V.h);
    glow(c, 112, 34, 120, '#3fb8b4', 0.55, 84); glow(c, 116, 26, 62, '#a8fff0', 0.5, 56);
    // ferne Stämme und ein Riesenpilz im Dunst
    for (let i = 0; i < 17; i++) { const x = X0 + 6 + i * 16.4 + (r() - 0.5) * 8, w = 2 + r() * 2.4; if (Math.abs(x - 112) < 26) continue; trunk(c, x, Y0 - 4, HOR - 4, w, '#1f6474', '#2d8488', x < 112 ? 1 : -1, i + 5, null); }
    mush(c, 113, 82, { w: 33, h: 58, d: 26, sw: 5.6, P: fogged(PAL.cyan, '#3a9a9c', 0.52), seed: 9, spots: 10, rim: '#d8fff6', ra: 0.5 }); glow(c, 113, 28, 46, '#7cffe2', 0.28, 26); LIGHTS.push({ x: 113, y: 26, r: 42, c: '#7cffe2', ph: 0 });
    mist(c, 108, 74, 150, 22, '#5fc4bc', 0.42);
    for (let i = 0; i < 11; i++) { const x = X0 + 2 + i * 26.5 + (r() - 0.5) * 9, w = 3.4 + r() * 2.6; if (Math.abs(x - 113) < 42) continue; trunk(c, x, Y0 - 4, HOR, w, '#113f56', '#1f6a78', x < 112 ? 1 : -1, i + 40, '#8af6ec', 0.35); }
    for (const [x, y, w, h, k, l] of [[62, 82, 10, 26, 'rose', 2], [77, 84, 6.5, 15, 'cyan', -1], [160, 83, 11, 30, 'violet', -3], [146, 85, 6, 14, 'amber', 1], [174, 85, 6.5, 17, 'cyan', 1]]) { mush(c, x, y, { w, h, lean: l, P: fogged(PAL[k], '#1f6a78', 0.3), seed: x, spots: 6 }); light(x + l, y - h - w * 0.2, w * 2.6, PAL[k].glow, 0.3); }
    mist(c, 60, 84, 110, 15, '#3fa4a4', 0.4); mist(c, 170, 84, 110, 15, '#3fa4a4', 0.4);
    // Waldboden außerhalb der Lichtung
    c.fillStyle = lin(c, 0, HOR - 8, 0, Y1, [0, A('#123f48', 0)], [0.05, '#113a44'], [0.4, '#0b2834'], [1, '#061420']); c.fillRect(X0, HOR - 8, V.w, V.h);
    for (let i = 0; i < 420; i++) { const x = X0 + r() * V.w, y = HOR - 2 + r() * (Y1 - HOR + 6); if (Math.hypot((x - ex) / (rx + 2), (y - ey) / (ry + 2)) < 1) continue; const q = (y - HOR) / (Y1 - HOR); blades(c, x, y, 3.4 + r() * 3.4, r, [mix('#1c6a66', '#0d3440', q), mix('#134a50', '#08222e', q), mix('#2a8674', '#12444a', q)], 5); }
    // nahe Stämme links und rechts, Wurzeln greifen zur Lichtung
    for (const [x, b, w, s, sd] of [[34, 92, 6.5, 1, 21], [190, 92, 6.5, -1, 22], [-19, 132, 14, 1, 3], [235, 128, 14, -1, 8]]) {
      for (let i = 0; i < 6; i++) { const x0 = x + s * w * (-0.5 + i * 0.32), l = w * (1.1 + r() * 1.3); for (const [k, q, dy] of [['#081a2c', 0.3, 0], ['#1f5262', 0.1, -w * 0.07]]) { c.strokeStyle = k; c.lineWidth = w * q; c.beginPath(); c.moveTo(x0, b - w * 0.3 + dy); c.bezierCurveTo(x0 + s * l * 0.2, b - 1 + dy, x0 + s * l * 0.45, b + i * 0.5 + dy, x0 + s * l, b + 1 + i * 1.6 + dy); c.stroke(); } }
      trunk(c, x, Y0 - 6, b, w, '#07142a', '#24566a', s, sd, '#4fb8b8', 0.22);
      mist(c, x, b + 2, w * 2.6, w * 0.7, '#0c2c38', 0.9); for (let i = 0; i < 5; i++) fern(c, x + (i - 2) * w * 0.62, b + 3 + (i % 2) * 2, 7 + w * 0.35 + r() * 3, sd + i * 9, '#0d3f44', '#2f8a7a');
    }
    // Baumpilze am Stamm
    for (const [x, y, s, k] of [[-9, 24, 1, 'amber'], [-8, 35, 1, 'amber'], [-9, 46, 1, 'amber'], [224, 30, -1, 'cyan'], [225, 42, -1, 'cyan'], [224, 54, -1, 'cyan']]) { const P = PAL[k], w = 7; c.fillStyle = lin(c, 0, y - 3, 0, y + 2.6, [0, P.hi], [0.45, P.a], [1, P.c]); c.beginPath(); c.moveTo(x - s * 3, y + 1); c.quadraticCurveTo(x + s, y - 4.6, x + s * w, y); c.quadraticCurveTo(x + s * w * 0.4, y + 2.8, x - s * 3, y + 1); c.fill(); c.strokeStyle = P.g1; c.lineWidth = 0.45; c.beginPath(); c.moveTo(x + s * w, y); c.quadraticCurveTo(x + s * w * 0.4, y + 2.8, x - s * 3, y + 1); c.stroke(); light(x + s * 3, y + 1, 12, P.glow, 0.4); }
    // ---- Lichtung ----
    c.save(); ring(1.05); c.fillStyle = 'rgba(2,10,18,0.35)'; c.fill(); ring(1.015); c.fillStyle = '#0d3038'; c.fill(); ring(1); c.fillStyle = rad(c, ex - 6, ey - 18, 8, ex, ey, 128, [0, '#56b088'], [0.34, '#3a8e70'], [0.7, '#22665c'], [1, '#123f48']); c.fill(); c.clip();
    { const n = canvas(V.w / 2, V.h / 2, 1), im = n.c.createImageData(n.cv.width, n.cv.height); for (let y = 0; y < n.cv.height; y++) for (let x = 0; x < n.cv.width; x++) { const v = Math.sin(x / 7 + Math.sin(y / 9) * 1.6) + Math.sin(y / 5.4 - x / 15) + Math.sin((x + y) / 11.3) + (r() - 0.5) * 1.5, i = (y * n.cv.width + x) * 4, w = v > 0; im.data[i] = w ? 150 : 2; im.data[i + 1] = w ? 255 : 16; im.data[i + 2] = w ? 200 : 40; im.data[i + 3] = Math.min(70, Math.abs(v) * 19); } n.c.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(n.cv, X0, Y0, V.w, V.h); }
    // Moospolster, Halme, Klee, gefallene Blätter
    const spots = []; for (let i = 0; i < 1500; i++) { const a = r() * TAU, q = Math.sqrt(r()), [x, y] = E(a, q * 0.995); spots.push([x, y, q]); } spots.sort((a, b) => a[1] - b[1]);
    for (const [x, y, q] of spots) { const lit = cl(1.15 - Math.hypot((x - ex + 6) / 118, (y - ey + 18) / 112)), k = r(); if (k < 0.2) { const s = 2 + r() * 4; oval(c, x, y, s, s * 0.55, A(mix('#1c5c56', '#6cc896', lit), 0.2)); oval(c, x - s * 0.2, y - s * 0.18, s * 0.6, s * 0.28, A(mix('#2c7c6c', '#a4eebc', lit), 0.18)); } else if (k < 0.9 || q > 0.9) blades(c, x, y, (q > 0.88 ? 4.2 : 2.3) + r() * 1.7, r, [mix('#1b5a54', '#4aa680', lit), mix('#2a7868', '#7cd69c', lit), mix('#164a4c', '#368a70', lit)], q > 0.88 ? 6 : 4); else if (k < 0.96) for (let j = 0; j < 3; j++) oval(c, x + Math.cos(j * 2.1) * 0.9, y + Math.sin(j * 2.1) * 0.7, 0.8, 0.6, A(mix('#3a9a78', '#b4f4b4', lit), 0.8)); else oval(c, x, y, 1.3, 0.6, A(['#c8743c', '#a84a78', '#d0a04a'][Math.floor(r() * 3)], 0.7), r() * 3); }
    // Lichtflecken der großen Pilze auf dem Moos
    glow(c, 34, 126, 60, '#b45cff', 0.3, 34); glow(c, 184, 122, 60, '#ff6cae', 0.24, 32); glow(c, 108, 190, 92, '#8affd8', 0.17, 62); glow(c, 12, 250, 50, '#ffb040', 0.17, 36); glow(c, 206, 262, 54, '#4cf4e0', 0.2, 38);
    // Myzel: verzweigte Leuchtfäden vom Rand zur Mitte
    const thread = (x, y, a, l, w, dep) => { const p = [[x, y]]; for (let i = 0; i < l; i++) { a += (r() - 0.5) * 0.75; x += Math.cos(a) * 3; y += Math.sin(a) * 2.3; if (Math.hypot((x - ex) / rx, (y - ey) / ry) > 1.05) break; p.push([x, y]); if (dep && r() < 0.09) thread(x, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), l * 0.45, w * 0.6, dep - 1); } if (p.length < 4) return; if (dep) THREADS.push(p); c.globalCompositeOperation = 'lighter'; for (const [lw, al] of [[w * 7, 0.03], [w * 2.6, 0.06], [w, 0.24]]) { c.strokeStyle = A('#6af4dc', al); c.lineWidth = lw; c.beginPath(); p.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.stroke(); } c.globalCompositeOperation = 'source-over'; };
    for (let i = 0; i < 12; i++) { const [x, y] = E(i / 12 * TAU + 0.2, 0.95); thread(x, y, Math.atan2((ey - y) * 1.1, ex - x) + (r() - 0.5) * 0.7, 20 + r() * 12, 0.42, 2); }
    // Schatten am Rand der Lichtung (oben wirft der Wald Schatten)
    c.fillStyle = lin(c, 0, ey - ry - 10, 0, ey - ry + 34, [0, 'rgba(3,14,26,0.72)'], [1, 'rgba(3,14,26,0)']); c.fillRect(X0, HOR, V.w, 60); c.restore();
    for (const [k, w, a] of [[1.0, 8, 0.16], [0.99, 4, 0.18]]) { ring(k); c.strokeStyle = 'rgba(3,14,26,' + a + ')'; c.lineWidth = w; c.stroke(); }
    // ---- große Pilze links und rechts hinten ----
    mush(c, 14, 112, { w: 31, h: 50, d: 29, sw: 7.4, lean: 5, P: PAL.violet, seed: 31, spots: 13 }); light(19, 60, 64, PAL.violet.glow, 0.42); light(19, 66, 34, PAL.violet.under, 0.4);
    mush(c, 206, 108, { w: 27, h: 42, d: 25, sw: 6.6, lean: -4, P: PAL.rose, seed: 52, spots: 11 }); light(202, 62, 56, PAL.rose.glow, 0.4); light(202, 68, 30, PAL.rose.under, 0.4);
    // ---- wilde Pflanzen rund um die Lichtung, von hinten nach vorn ----
    const items = [], put = (y, fn) => items.push([y, fn]), cluster = (x, y, k, s = 1) => put(y, () => { const P = PAL[k]; oval(c, x, y + 0.5, 9 * s, 2.6 * s, 'rgba(2,8,18,0.45)'); mush(c, x - 5 * s, y - 1, { w: 4 * s, h: 7 * s, lean: -1.5 * s, P, seed: x + 1, spots: 5 }); mush(c, x + 5.4 * s, y - 0.6, { w: 3.6 * s, h: 5.4 * s, lean: 1.4 * s, P, seed: x + 2, spots: 5 }); mush(c, x, y + 0.6, { w: 6 * s, h: 11 * s, P, seed: x + 3, spots: 7 }); light(x, y - 11 * s, 22 * s, P.glow, 0.42); });
    for (let i = 0; i < 62; i++) { // Farne, Blattstauden, Steine im Wechsel
      const a = i / 62 * TAU + (r() - 0.5) * 0.06, [x, y] = E(a, 1.045 + r() * 0.05), k = i % 6, s = 8.5 + r() * 5 + (y > ey ? 2.5 : 0), sd = i + 300; if (y < 98 && Math.abs(x - 108) > 70) continue;
      const f = cl((y - 90) / 240), da = mix('#12524e', '#0a3038', f), db = mix('#45b894', '#2a8478', f);
      put(y + 2, k === 2 ? () => bush(c, x, y + 2, s * 0.95, sd, da, mix('#2f9a92', '#1a6470', f), A(i % 4 ? '#8affe0' : '#ff9cf0', 0.62)) : k === 5 ? () => rock(c, x, y + 1, 3.8 + s * 0.22, sd) : () => fern(c, x, y + 2, s, sd, da, db));
    }
    for (const [x, y, k, s] of [[52, 100, 'cyan', 0.9], [168, 100, 'amber', 0.85], [-14, 164, 'amber', 1.1], [229, 158, 'cyan', 1.1], [-19, 226, 'cyan', 1.15], [236, 232, 'violet', 1.2], [-2, 284, 'rose', 1.25], [216, 290, 'amber', 1.25], [44, 311, 'violet', 1.2], [160, 314, 'cyan', 1.2], [104, 318, 'rose', 1.05]]) cluster(x, y, k, s);
    for (const [x, y, h, d, k] of [[-20, 194, 26, 1, '#8ad0ff'], [237, 196, 26, -1, '#ff9cf0'], [20, 306, 24, 1, '#8ad0ff'], [196, 308, 25, -1, '#8affe0'], [76, 96, 15, 1, '#ff9cf0'], [140, 95, 14, -1, '#8ad0ff'], [-22, 268, 25, 1, '#ff9cf0'], [240, 270, 24, -1, '#8ad0ff']]) put(y, () => { bell(c, x, y, h, d, k); LIGHTS.push({ x: x + d * h * 0.3, y: y - h * 0.75, r: h * 0.75, c: k, ph: r() * 6 }); });
    items.sort((a, b) => a[0] - b[0]); for (const [, fn] of items) fn();
    // Vordergrund: dunkle Blätter mit Lichtkante, unscharfe Pilze am unteren Rand
    for (let i = 0; i < 30; i++) { const x = X0 + i * 9.6 + r() * 5, y = Y1 + 3, s = 15 + r() * 12 + Math.abs(x - 108) * 0.09; if (i % 3) fern(c, x, y, s, i + 700, '#051a26', '#0f3f4a', '#2f8a86'); else leaf(c, x, y, s * 1.25, -Math.PI / 2 + (r() - 0.5) * 0.9, s * 0.24, '#04141f', '#0c3340', A('#3fb8aa', 0.5)); }
    mush(c, -14, 340, { w: 23, h: 34, d: 21, lean: 3, P: fogged(PAL.violet, '#081428', 0.34), seed: 81, spots: 9 }); light(-11, 304, 42, PAL.violet.glow, 0.34); mush(c, 232, 342, { w: 21, h: 33, d: 20, lean: -3, P: fogged(PAL.cyan, '#081428', 0.34), seed: 82, spots: 9 }); light(229, 308, 40, PAL.cyan.glow, 0.32);
    // Blätterdach mit hängenden Leuchtranken
    for (let i = 0; i < 26; i++) { const x = X0 + i * 10.8 + r() * 6, l = 14 + r() * 34 * (0.5 + Math.abs(x - 112) / 130), k = ['#8affe0', '#ff9cf0', '#8ad0ff'][i % 3]; c.strokeStyle = '#0b2c38'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(x, Y0); c.bezierCurveTo(x + 3, Y0 + l * 0.4, x - 3, Y0 + l * 0.7, x + 1, Y0 + l); c.stroke(); for (let j = 1; j < l / 4; j++) { const yy = Y0 + j * 4, s = j % 2 ? 1 : -1; leaf(c, x + Math.sin(j * 0.6) * 1.2, yy, 3.4, s > 0 ? 0.6 : Math.PI - 0.6, 1.1, '#0c3440', '#1f6a68', A('#5ad8c4', 0.4)); } if (i % 2) { light(x + 1, Y0 + l + 1.4, 8, k, 0.6); oval(c, x + 1, Y0 + l + 1.4, 1.1, 1.5, '#ffffff'); } }
    for (let i = 0; i < 260; i++) { const x = X0 + r() * V.w, d = Math.abs(x - 112) / 134, q = 1 - i / 260, y = Y0 - 3 + q * (6 + d * d * 34) + r() * 4; leaf(c, x, y, 6 + r() * 6, Math.PI / 2 + (r() - 0.5) * 2.3, 2 + r() * 1.5, '#040e1c', mix('#0a2a38', '#1d6468', q * 0.7 + r() * 0.3), A('#3fb8aa', 0.22)); }
    // Lichtstrahlen, Randabdunklung
    c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, w, s, a] of [[92, 9, -44, 0.1], [112, 15, -8, 0.12], [134, 8, 34, 0.09], [150, 6, 62, 0.07]]) { c.fillStyle = lin(c, 0, Y0, 0, 236, [0, A('#c8fff0', a)], [0.5, A('#8affe0', a * 0.6)], [1, A('#8affe0', 0)]); c.beginPath(); c.moveTo(x, Y0); c.lineTo(x + w, Y0); c.lineTo(x + w * 2.7 + s, 236); c.lineTo(x - w * 0.6 + s, 236); c.closePath(); c.fill(); } c.restore();
    c.save(); c.translate(108, 172); c.scale(1, 1.32); c.fillStyle = rad(c, 0, 0, 96, 0, 0, 182, [0, 'rgba(2,6,20,0)'], [0.6, 'rgba(2,6,20,0.28)'], [1, 'rgba(2,6,20,0.78)']); c.fillRect(-160, -170, 320, 340); c.restore();
    return cv;
  }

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

  // ---- Leuchttümpel ----
  function pondSpr(h, ice) {
    return spr('pond' + h.x + (ice ? 'i' : ''), h.rx * 2 + 22, h.ry * 2 + 20, h.rx + 11, h.ry + 11, c => {
      const r = rng(h.x * 7 + 3), shape = k => { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, w = 1 + 0.05 * Math.sin(a * 3 + h.x) + 0.035 * Math.sin(a * 7 + h.y), x = Math.cos(a) * h.rx * w * k, y = Math.sin(a) * h.ry * w * k; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
      shape(1.14); c.fillStyle = 'rgba(3,16,26,0.45)'; c.fill(); shape(1.07); c.fillStyle = '#0c2a34'; c.fill(); c.save(); shape(1); c.fillStyle = ice ? lin(c, 0, -h.ry, 0, h.ry, [0, '#a8e4f8'], [0.5, '#dcf8ff'], [1, '#8accee']) : rad(c, 0, h.ry * 0.25, 0, 0, 0, h.rx, [0, '#9afff0'], [0.28, '#34d4d0'], [0.68, '#137c9c'], [1, '#0a3a5c']); c.fill(); c.clip();
      if (ice) { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.4; for (let i = 0; i < 9; i++) { let x = (r() - 0.5) * h.rx * 1.5, y = (r() - 0.5) * h.ry * 1.5, a = r() * 6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (r() - 0.5); x += Math.cos(a) * 3.4; y += Math.sin(a) * 2; c.lineTo(x, y); } c.stroke(); } c.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 4; i++) { const x = -h.rx + i * h.rx * 0.5 + 3; c.beginPath(); c.moveTo(x, -h.ry); c.lineTo(x + 3.4, -h.ry); c.lineTo(x - 4, h.ry); c.lineTo(x - 7, h.ry); c.fill(); } }
      else { for (let i = 0; i < 34; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.9, x = Math.cos(a) * h.rx * q, y = Math.sin(a) * h.ry * q; glow(c, x, y, 1.6 + r() * 1.6, r() < 0.7 ? '#a8fff0' : '#ff9cf0', 0.7); } c.fillStyle = lin(c, 0, -h.ry, 0, -h.ry * 0.3, [0, 'rgba(2,14,30,0.6)'], [1, 'rgba(2,14,30,0)']); c.fillRect(-h.rx * 1.1, -h.ry * 1.1, h.rx * 2.2, h.ry); }
      c.restore(); shape(1); c.strokeStyle = ice ? 'rgba(255,255,255,0.8)' : 'rgba(150,255,236,0.5)'; c.lineWidth = 0.5; c.stroke();
      if (!ice) for (const [x, y, s] of [[-h.rx * 0.5, h.ry * 0.28, 4], [h.rx * 0.42, -h.ry * 0.3, 3.4], [h.rx * 0.56, h.ry * 0.3, 2.6]]) { oval(c, x + 0.3, y + 0.5, s, s * 0.5, 'rgba(2,20,36,0.5)'); c.fillStyle = lin(c, x - s, y, x + s, y, [0, '#2f9a74'], [1, '#14584e']); c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, s, s * 0.52, 0, 0.35, TAU - 0.25); c.closePath(); c.fill(); if (s > 3) { glow(c, x, y - 1, 5, '#ff9cf0', 0.7); for (const u of [-1, 1, 0]) { c.fillStyle = u ? '#ff9cd8' : '#ffe4f6'; c.beginPath(); c.moveTo(x, y + 0.3); c.quadraticCurveTo(x + u * 1.8 - 0.8, y - 1.4, x + u * 1.5, y - 2.5); c.quadraticCurveTo(x + u * 1.6 + 0.8, y - 1.2, x, y + 0.3); c.fill(); } } }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.4; if (r() < 0.62) rock(c, Math.cos(a) * h.rx * 1.08, Math.sin(a) * h.ry * 1.12 + 1, 1.5 + r() * 1.5, i + h.x); else blades(c, Math.cos(a) * h.rx * 1.08, Math.sin(a) * h.ry * 1.14 + 1, 5, r, ['#2f8a7a', '#6cd0a0', '#1c5a58'], 6); }
    });
  }
  function drawPond(g, c, h, t) {
    const st = h.st, ice = st === 'ice'; put(c, pondSpr(h, ice), h.x, h.y);
    if (ice) { const q = (up(t) * 0.4 + h.x) % 1; al(c, Math.sin(q * Math.PI), () => { glow(c, h.x + (h1(Math.floor(t * 0.4 + h.x), 3) - 0.5) * h.rx, h.y, 5, '#ffffff', 1); }); return; }
    c.lineWidth = 0.4; for (let i = 0; i < 3; i++) { const q = up(t) * 0.42 + i / 3, p = q % 1, n = Math.floor(q), a = h1(n, i) * TAU, d = h1(n, i + 5) * 0.5; c.strokeStyle = A('#e4fff8', Math.round((1 - p) * 60) / 100); c.beginPath(); c.ellipse(h.x + Math.cos(a) * h.rx * d, h.y + Math.sin(a) * h.ry * d, 1.5 + p * 8.5, 0.8 + p * 3.8, 0, 0, TAU); c.stroke(); }
    for (let i = 0; i < 5; i++) { const p = (up(t) * 0.22 + i / 5) % 1; glow(c, h.x + Math.sin(i * 2.4 + t * 0.3) * h.rx * 0.7, h.y + Math.cos(i * 1.7) * h.ry * 0.5 - p * 16, 2.6, '#a8fff0', 0.9 * Math.sin(p * Math.PI)); }
    if (st === 'charged') { for (let i = 0; i < 4; i++) { const a = Math.random() * TAU; bolt(c, h.x + Math.cos(a) * h.rx * 0.85, h.y + Math.sin(a) * h.ry * 0.85, h.x + (Math.random() - 0.5) * h.rx, h.y + (Math.random() - 0.5) * h.ry); } }
    if (st === 'steam') for (let i = 0; i < 6; i++) { const p = (up(t) * 0.55 + i / 6) % 1; mist(c, h.x + Math.sin(i * 2.1 + t) * h.rx * 0.6, h.y - p * 20, 8 + p * 9, 5 + p * 6, '#e4f2f6', 0.42 * Math.sin(p * Math.PI)); }
  }
  function bolt(c, x0, y0, x1, y1) { const n = 5, p = [[x0, y0]]; for (let i = 1; i < n; i++) p.push([x0 + (x1 - x0) * i / n + (Math.random() - 0.5) * 6, y0 + (y1 - y0) * i / n + (Math.random() - 0.5) * 4]); p.push([x1, y1]); for (const [w, k] of [[2, 'rgba(255,210,60,0.45)'], [0.7, '#fffbe0']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); } }

  // ---- Leuchtfarn (hohes Gras) ----
  const FR = [['#146a64', '#48d0a4', '#c4ffe8'], ['#1a7458', '#6ade98', '#e4ffc8'], ['#17607a', '#4cbccc', '#c8faff']];
  const frondSpr = i => spr('fr' + i, 26, 24, 13, 22, c => { frond(c, 0, 0, 19, -Math.PI / 2 - 0.34, 1.0, FR[i][0], FR[i][1], FR[i][2]); });
  const tuftSpr = i => spr('tu' + i, 34, 24, 17, 21, c => fern(c, 0, 0, 14.5, 60 + i, FR[i][0], FR[i][1], FR[i][2]));
  function drawFern(g, c, q, t) {
    const pts = q._p || (q._p = Array.from({ length: 13 }, (_, i) => { const a = h1(i, q.x) * TAU, d = Math.sqrt(h1(i, q.y + 9)) * 0.86; return [q.x + Math.cos(a) * q.rx * d, q.y + Math.sin(a) * q.ry * d + 2, i % 3, 0.78 + h1(i, 4) * 0.34, i % 2 ? 1 : -1]; }).sort((a, b) => a[1] - b[1]));
    shadow(c, q.x, q.y + 1, q.rx, q.ry * 0.8, 0.6);
    if (q.st === 'ash') { mist(c, q.x, q.y, q.rx * 1.25, q.ry * 1.25, '#0a0c10', 0.8); for (const [x, y, i, k] of pts) { put(c, spr('ash' + i, 16, 14, 8, 12, c => { const r = rng(i + 5); for (let j = 0; j < 5; j++) { c.strokeStyle = j % 2 ? '#2a2a30' : '#14141a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo((j - 2) * 1.6, 0); c.quadraticCurveTo((j - 2) * 2, -4, (j - 2) * 3 + r(), -5 - r() * 5); c.stroke(); } }), x, y, k, k); } for (let i = 0; i < 4; i++) glow(c, pts[i * 3][0], pts[i * 3][1], 3, '#ff6a2a', 0.3 + 0.3 * Math.sin(t * 3 + i * 2)); return; }
    const w = g.windy ? 2.2 : 1, still = pts.filter((_, i) => g.lite || i % 2 === 0); // jeder zweite Busch steht still und steckt in einem gemeinsamen Bild
    put(c, spr('farn' + q.x + ',' + q.y + (g.lite ? 'l' : ''), q.rx * 2 + 40, q.ry * 2 + 40, q.rx + 20, q.ry + 28, c => { for (const [x, y, i, k, s] of still) { c.save(); c.translate(x - q.x, y - q.y); c.scale(k * s, k); fern(c, 0, 0, 14.5, 60 + i, FR[i][0], FR[i][1], FR[i][2]); c.restore(); } }), q.x, q.y);
    if (!g.lite) pts.forEach(([x, y, i, k, s], j) => { if (j % 2) put(c, tuftSpr(i), x, y, k * s, k, Math.sin(t * 1.5 + x * 0.21) * 0.05 * w); });
    if (q.st !== 'burn') { for (let i = 0; i < 4; i++) { const p = (up(t) * 0.25 + i / 4) % 1; glow(c, pts[i * 3][0] + Math.sin(t + i) * 3, pts[i * 3][1] - 6 - p * 14, 2.4, '#b4ffdc', 0.8 * Math.sin(p * Math.PI)); } return; }
    const k = Math.min(1, (t - q.t0) / 0.6); mist(c, q.x, q.y, q.rx * 1.2, q.ry * 1.3, '#2a0c06', 0.6 * k); for (let i = 0; i < 13; i++) flame(c, q.x + (pts[i][0] - q.x) * k, q.y + (pts[i][1] - q.y) * k, 10 + h1(i, 7) * 8, t + i * 0.37);
    if (Math.random() < 0.6) g.part(q.x + (Math.random() - 0.5) * q.rx * 1.6, q.y - 8, (Math.random() - 0.5) * 8, -22 - Math.random() * 18, 1, Math.random() < 0.6 ? '#ffb02e' : '#ff6a1f', 1, 0, true);
  }
  // Farnspitzen vor der unteren Kartenkante
  function grassOver(g, x, yb, w, t, seed) { const eig = kit.GRASV && kit.GRASV[g.sim.arenaId]; if (eig) return smooth(g, c => eig(g, c, x, yb, w, t, seed || 0)); if (g.sim.arenaId !== 'mycel') return root.ArenaHD3.grassOver(g, x, yb, w, t, seed); smooth(g, c => { for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6; put(c, frondSpr((i + (seed || 0)) % 3), x + q * w, yb + 4, (i % 2 ? 1 : -1) * 0.62, 0.62, Math.sin(t * 2 + i + (seed || 0)) * 0.09); } }); }

  // ---- Hexenring (Tor) ----
  const ringSpr = back => spr('ring' + back, 48, 40, 24, 24, c => { if (back) { oval(c, 0, 0, 14.5, 9.4, rad(c, 0, 0, 0, 0, 0, 14.5, [0, '#1a0c44'], [0.75, '#2a1466'], [1, 'rgba(30,20,80,0)'])); } for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, y = Math.sin(a) * 10; if ((y < 0) !== back) continue; mush(c, Math.cos(a) * 16, y + 1.6, { w: 2.5 + (i % 3) * 0.5, h: 3.6 + (i % 2) * 1.4, P: PAL[i % 3 === 0 ? 'rose' : i % 3 === 1 ? 'violet' : 'cyan'], seed: i + 1, spots: 4, ring: false }); } });
  const swirlSpr = () => spr('swirl', 40, 40, 20, 20, c => { for (let k = 0; k < 3; k++) for (let i = 0; i < 46; i++) { const q = i / 46, a = k * TAU / 3 + q * 4.6, d = 1 + q * 13; glow(c, Math.cos(a) * d, Math.sin(a) * d, 2.6 - q * 0.9, k === 1 ? '#ff9cf0' : k ? '#8affe8' : '#c89aff', 0.55 * (1 - q * 0.7)); } });
  function drawPort(g, c, [x, y], t) { put(c, ringSpr(true), x, y); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(1, 0.64); c.rotate(t * 1.7); const s = swirlSpr(); c.drawImage(s.cv, -20, -20, 40, 40); c.restore(); put(c, ringSpr(false), x, y); for (let i = 0; i < 4; i++) { const q = (up(t) * 0.5 + i / 4) % 1; glow(c, x + Math.sin(i * 2 + t) * 9, y - q * 18, 2.4, i % 2 ? '#ffb0f4' : '#a8fff0', Math.sin(q * Math.PI)); } }

  // ---- Sprungpilz: flacher, federnder Hut ----
  const padSpr = () => spr('pad', 40, 34, 20, 23, c => {
    const P = PAL.amber; c.fillStyle = lin(c, -6, 0, 6, 0, [0, P.s2], [0.4, P.s1], [1, P.s3]); c.beginPath(); c.moveTo(-5, -4); c.quadraticCurveTo(-4.6, 2, -7, 4.4); c.quadraticCurveTo(0, 8, 7, 4.4); c.quadraticCurveTo(4.6, 2, 5, -4); c.fill();
    oval(c, 0, -3, 15.4, 7, P.c); c.save(); c.beginPath(); c.ellipse(0, -2.6, 15.2, 6.8, 0, 0, TAU); c.clip(); c.fillStyle = lin(c, 0, -2, 0, 4.4, [0, P.g3], [1, P.g2]); c.fillRect(-16, -10, 32, 18); c.strokeStyle = A(P.c, 0.5); c.lineWidth = 0.35; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 7, -2.6 + Math.sin(a) * 2); c.lineTo(Math.cos(a) * 16, -2.6 + Math.sin(a) * 7.4); c.stroke(); } c.restore();
    c.save(); c.beginPath(); c.moveTo(-15.6, -4.4); c.bezierCurveTo(-15.6, -11.6, -9, -14.6, 0, -14.6); c.bezierCurveTo(9, -14.6, 15.6, -11.6, 15.6, -4.4); c.bezierCurveTo(13, 1.6, -13, 1.6, -15.6, -4.4); c.closePath(); c.fillStyle = rad(c, -5, -12, 0, 0, -6, 18, [0, P.hi], [0.3, '#ffcf62'], [0.62, P.a], [0.86, P.b], [1, P.c]); c.fill(); c.clip();
    for (const [x, y, a, b] of [[0, -10, 3.6, 2], [-8, -8.4, 2.4, 1.7], [8, -8.6, 2.5, 1.7], [-3.8, -5, 2.1, 1.2], [4.4, -4.6, 2.3, 1.2], [-12.2, -5.2, 1.5, 1.5], [12.4, -5.2, 1.5, 1.5]]) { oval(c, x + 0.25, y + 0.5, a, b, A(P.c, 0.35)); oval(c, x, y, a, b, rad(c, x - 0.6, y - 0.6, 0, x, y, a, [0, '#ffffff'], [1, '#ffeec2'])); } oval(c, -5.4, -12.2, 5, 1.5, 'rgba(255,255,255,0.45)', -0.16); c.restore();
    c.strokeStyle = A('#fff6c8', 0.9); c.lineWidth = 0.55; c.beginPath(); c.moveTo(-15.6, -4.4); c.bezierCurveTo(-13, 1.6, 13, 1.6, 15.6, -4.4); c.stroke();
  });
  function drawPad(g, c, p, t) { const d = t - p.t0, rdy = d > 2.5, k = d < 1.2 ? Math.exp(-4.2 * d) * Math.cos(d * 19) * 0.55 : 0, br = rdy ? Math.sin(t * 3 + p.x) * 0.025 : 0; shadow(c, p.x, p.y + 4, 14, 5, 0.75); al(c, rdy ? 1 : 0.86, () => put(c, padSpr(), p.x, p.y + 3, 1 + k * 0.34 - br, 1 - k + br)); if (rdy) { const q = (up(t) * 0.8 + p.x) % 1; c.strokeStyle = A('#ffe28a', Math.round((1 - q) * 55) / 100); c.lineWidth = 0.6; c.beginPath(); c.ellipse(p.x, p.y + 1, 14 + q * 6, 7 + q * 3.4, 0, 0, TAU); c.stroke(); } }

  // ---- Mondblume: liegt flach am Boden, Blätter klappen auf ----
  const petal = (k, a, b, d) => spr('pet' + k, 22, 14, 2, 7, c => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(4, -5.4, 13, -5.6, 18.4, 0); c.bezierCurveTo(13, 5.6, 4, 5.4, 0, 0); c.closePath(); c.fillStyle = lin(c, 0, 0, 18, 0, [0, d], [0.45, b], [1, a]); c.fill(); c.clip(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.35; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(1, 0); c.quadraticCurveTo(8, i * 1.6, 17, i * 0.9); c.stroke(); } c.strokeStyle = A(d, 0.55); c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(4, 5.4, 13, 5.6, 18.4, 0); c.stroke(); });
  const budSpr = w => spr('bud' + w, 20, 24, 10, 20, c => { const B = w ? ['#7a6248', '#4a3a34', '#2c2228'] : ['#e8f0ff', '#8a9cf4', '#3a3a9a']; for (const [u, k] of [[-1, 0], [1, 0], [0, 1]]) { c.fillStyle = lin(c, -5, -16, 5, 0, [0, B[0]], [0.55, B[1]], [1, B[2]]); c.beginPath(); c.moveTo(u * 1.2, 0); c.bezierCurveTo(u * 2 - 5.4, -3, u * 2.4 - 3.4, -11, u * 1.3, w ? -10 : -15 - k * 1.6); c.bezierCurveTo(u * 2.4 + 3.4, -11, u * 2 + 5.4, -3, u * 1.2, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 0.3; c.stroke(); } });
  function drawMoon(g, c, m, t) {
    const d = t - m.t0, w = m.st === 'wilt', q = m.st === 'open' ? ease(cl(d / 0.7)) : w ? 0 : 1 - ease(cl(d / 0.8)), br = 1 + Math.sin(t * 1.8 + m.x) * 0.025, n = 11;
    shadow(c, m.x, m.y + 1, 12 + q * 8, 6 + q * 4, 0.6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.35; put(c, spr('mlf' + (i % 2), 24, 10, 1, 5, c => leaf(c, 0, 0, 21, 0, 3.8, '#0d4448', '#2f9484', A('#a8ffe4', 0.55))), m.x, m.y + 1, Math.abs(Math.cos(a)) * 0.35 + 0.62, 0.7, Math.atan2(Math.sin(a) * 0.62, Math.cos(a))); }
    if (q > 0.02) {
      c.save(); c.translate(m.x, m.y - 1); c.scale(1, 0.66); for (const [k, s, o, A1] of [['o', 1, 0, ['#f4faff', '#a4b8ff', '#5a4ad0']], ['i', 0.68, 0.28, ['#ffffff', '#d4dcff', '#8a7af0']]]) for (let i = 0; i < n; i++) { const e = petal(k, ...A1), z = s * q * br; c.save(); c.rotate(i / n * TAU + o + (1 - q) * 0.9); c.drawImage(e.cv, -e.ox * z, -e.oy * z * (0.4 + 0.6 * q), e.w * z, e.h * z * (0.4 + 0.6 * q)); c.restore(); } c.restore();
      oval(c, m.x, m.y - 1.6, 3.4 * q, 2.6 * q, '#ffe9a0'); glow(c, m.x, m.y - 2, 11, '#fff0b0', 0.95 * q); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.25; oval(c, m.x + Math.cos(a) * 4.4 * q, m.y - 2.4 + Math.sin(a) * 2.9 * q, 0.65, 0.65, '#fff6cc'); }
      if (m.st === 'open') { c.strokeStyle = A('#cfe0ff', 0.55); c.lineWidth = 0.5; c.setLineDash([2.4, 3]); c.lineDashOffset = -t * 6; c.beginPath(); c.ellipse(m.x, m.y, m.r, m.r * 0.75, 0, 0, TAU); c.stroke(); c.setLineDash([]); for (let i = 0; i < 8; i++) { const p = (up(t) * 0.4 + i / 8) % 1, a = i * 2.4; glow(c, m.x + Math.cos(a) * (6 + i * 1.5) + Math.sin(t * 2 + i) * 2, m.y + Math.sin(a) * 7 - p * 24, 3, i % 3 ? '#cfe0ff' : '#b0ffcf', Math.sin(p * Math.PI)); } }
    }
    if (q < 0.7) al(c, 1 - q / 0.7, () => { if (!w) glow(c, m.x, m.y - 9, 15, '#8a9cff', 0.4 + 0.15 * Math.sin(t * 2 + m.y)); put(c, budSpr(w), m.x, m.y + 1, 1, 1, w ? 0.5 : Math.sin(t * 1.3 + m.x) * 0.05); });
  }

  // ======== Objekte ========
  const kindPal = o => ['violet', 'cyan', 'rose'][Math.abs(Math.round(o.x * 3 + o.y)) % 3];
  const crack = (c, x, y) => { c.strokeStyle = 'rgba(255,246,220,0.9)'; c.lineWidth = 0.6; for (const p of [[[-5, -3], [-2, -6], [-3, -9], [1, -12]], [[4, -16], [2, -19], [5, -22]], [[-2, -14], [-5, -17]]]) { c.beginPath(); p.forEach(([a, b], i) => i ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b)); c.stroke(); } };
  const OBJ = {
    gshroom(g, c, o, x, y, t) { const k = kindPal(o), P = PAL[k], sw = Math.sin(t * 1.15 + o.x) * 0.022 * (g.windy ? 2 : 1), p = 0.5 + 0.5 * Math.sin(t * 1.6 + o.y); shadow(c, x, y + 1, 12, 4.4, 0.8); put(c, spr('gs' + k, 64, 66, 32, 58, c => { mush(c, -9, 1, { w: 4.6, h: 9, lean: -2, P, seed: 4, spots: 5 }); mush(c, 0, 1, { w: 17, h: 28, d: 16, sw: 4.6, P, seed: k.length * 7 + 2, spots: 11 }); mush(c, 9, 2.4, { w: 3.6, h: 6, lean: 1.6, P, seed: 6, spots: 4 }); blades(c, -4, 2.6, 5, rng(3), ['#2f8a7a', '#6cd0a0'], 6); blades(c, 5, 3, 4.4, rng(4), ['#2f8a7a', '#6cd0a0'], 5); }), x, y, 1, 1, sw); glow(c, x, y - 25, 17, P.under, 0.3 + 0.2 * p, 11); if (Math.random() < 0.05) g.part(x + (Math.random() - 0.5) * 26, y - 25, (Math.random() - 0.5) * 5, 5, 1.6, P.g1, 1); return 46; },
    puff(g, c, o, x, y, t) { const hot = o.hp < o.maxHp * 0.6, s = (o.small ? 0.72 : 1) * (1 + Math.sin(t * (hot ? 9 : 2.2) + o.x) * (hot ? 0.07 : 0.035)); shadow(c, x, y + 1, 10 * s, 3.8, 0.75); put(c, spr('puff', 36, 32, 18, 26, c => { const ball = (x, y, r, sd) => { const q = rng(sd); oval(c, x, y, r, r * 0.92, rad(c, x - r * 0.35, y - r * 0.45, 0, x, y, r * 1.08, [0, '#fff4fc'], [0.35, '#ffc4ec'], [0.72, '#d070c0'], [1, '#5a2470'])); for (let i = 0; i < r * 3.6; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r * 0.84, sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * 0.9, k = r * (0.05 + q() * 0.06) * (1.2 - d / r * 0.5); oval(c, sx + 0.1, sy + 0.2, k, k * 0.85, 'rgba(90,30,110,0.5)'); oval(c, sx, sy, k * 0.8, k * 0.66, '#fff0fa'); } c.strokeStyle = 'rgba(138,246,255,0.7)'; c.lineWidth = 0.4; c.beginPath(); c.arc(x, y, r * 0.96, -1.1, 0.6); c.stroke(); }; blades(c, -8, 2.4, 5, rng(8), ['#2f8a7a', '#6cd0a0'], 5); ball(-7.4, -3, 4.2, 5); ball(7.6, -3.4, 4.7, 6); ball(0, -8, 8.2, 7); oval(c, 0, -15, 2.7, 1.3, '#5a1c5c'); oval(c, 0, -14.8, 1.8, 0.8, '#ffe89a'); glow(c, 0, -15, 6, '#ffe89a', 0.8); blades(c, 5, 3, 4.6, rng(9), ['#2f8a7a', '#6cd0a0'], 6); }), x, y, s, s); const q = (up(t) * 0.5 + h1(o.x)) % 1; glow(c, x + Math.sin(t * 2 + o.x) * 2, y - 15 * s - q * 12, 2.6, '#ffd0f4', 0.9 * Math.sin(q * Math.PI)); return 20; },
    snapper(g, c, o, x, y, t) {
      const f = o.tg, d = o.actT != null ? t - o.actT : 9, on = d < 0.95 && f, q = on ? (d < 0.32 ? -0.35 * d / 0.32 : d < 0.5 ? -0.35 + 1.35 * ((d - 0.32) / 0.18) : 1 - ease(cl((d - 0.56) / 0.39))) : 0, dir = f && on ? Math.sign(f.x - x) || 1 : Math.sin(t * 0.45 + o.x) >= 0 ? 1 : -1;
      const ix = x + dir * (5 + Math.sin(t * 1.5) * 1.5), iy = y - 26 + Math.sin(t * 1.9 + o.x) * 1.6, L = f && on ? Math.max(1, Math.hypot(f.x - ix, f.y - 12 - iy)) : 1, rc = Math.min(1, 46 / L), hx = ix + (on ? (f.x - ix) * q * rc : 0), hy = iy + (on ? (f.y - 14 - iy) * q * rc : 0), open = on ? (d < 0.5 ? 0.3 + 0.75 * cl(d / 0.32) : 0.04) : 0.24 + 0.1 * Math.sin(t * 2.3 + o.y);
      shadow(c, x, y + 1, 12, 4.4, 0.8);
      put(c, spr('snb', 44, 24, 22, 17, c => { for (const [a, l] of [[-2.9, 17], [-0.25, 17], [-2.45, 15], [-0.7, 15], [-1.95, 11], [-1.2, 11]]) leaf(c, 0, 1, l, a, 3.6, '#12503c', '#4cc084', A('#ff9cc8', 0.75)); }), x, y);
      for (const [w, k] of [[4.6, '#0c3a30'], [3.3, '#2f9a66'], [1.1, '#9affb8']]) { c.strokeStyle = k; c.lineWidth = w; const e = w < 2 ? -0.9 : 0; c.beginPath(); c.moveTo(x + e, y - 1); c.bezierCurveTo(x - dir * 9 + e, y - 11, x - dir * 6 + e, hy - 3, hx - dir * 3 + e, hy + 1); c.stroke(); }
      for (let i = 1; i < 5; i++) { const u = i / 5, px = x + (hx - x) * u * u - dir * 6 * Math.sin(u * Math.PI), py = y + (hy - y) * u; c.strokeStyle = '#ffd8e8'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px - dir * (i % 2 ? 3 : -3), py - 1.4); c.stroke(); }
      const ang = on && q > 0 ? Math.atan2(f.y - 12 - hy, Math.abs(f.x - hx) + 6) * 0.6 : 0, jaw = up => spr('sj' + up, 26, 16, 4, up ? 12 : 4, c => { const s = up ? -1 : 1; c.beginPath(); c.moveTo(-3, 0); c.bezierCurveTo(-2, s * 9.5, 12, s * 11.5, 19.5, s * 1); c.quadraticCurveTo(9, s * 1.6, -3, 0); c.closePath(); c.fillStyle = up ? rad(c, 5, -8, 0, 8, -3, 15, [0, '#ffc4d8'], [0.32, '#ff5a94'], [0.75, '#b01e68'], [1, '#4c0e44']) : lin(c, 0, 0, 0, 10, [0, '#d8346e'], [0.5, '#8c1a5c'], [1, '#380c3c']); c.fill(); if (up) for (const [a, b, r] of [[4, -5.6, 1.5], [9, -6.6, 1.7], [13.4, -4.6, 1.2], [6.6, -3, 0.9]]) oval(c, a, b, r, r * 0.8, '#ffe89a'); c.fillStyle = '#fffbe8'; for (let i = 0; i < 6; i++) { const u = 3 + i * 2.9; c.beginPath(); c.moveTo(u - 1.1, s * 1.1); c.lineTo(u + 0.2, -s * 2.7); c.lineTo(u + 1.2, s * 1.1); c.fill(); } c.strokeStyle = A('#ffb0d0', 0.85); c.lineWidth = 0.45; c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(9, s * 1.6, 19.5, s * 1); c.stroke(); });
      c.save(); c.translate(hx - dir * 6, hy); c.scale(dir, 1); c.rotate(ang); glow(c, 8, 0, 11, '#ffd070', 0.7 * open + 0.15); for (const up of [false, true]) { const j = jaw(up); c.save(); c.rotate((up ? -1 : 1) * open); c.drawImage(j.cv, -j.ox, -j.oy, j.w, j.h); c.restore(); } c.restore(); return 32;
    },
    hollow(g, c, o, x, y, t) { shadow(c, x, y + 1, 17, 5.4, 0.85); put(c, spr('hol', 56, 58, 28, 50, c => {
      for (const [u, l] of [[-1, 9], [1, 9], [-0.5, 5], [0.55, 6]]) { c.fillStyle = '#2c2236'; c.beginPath(); c.moveTo(u * 8, -10); c.quadraticCurveTo(u * 14, -1, u * (13 + l), 3); c.quadraticCurveTo(u * 10, 4, u * 4, 1); c.fill(); }
      c.beginPath(); c.moveTo(-15, 2); c.bezierCurveTo(-11, -8, -13.5, -20, -12, -33); c.lineTo(-9, -37); c.lineTo(-6.4, -33.4); c.lineTo(-3, -40); c.lineTo(0.6, -34.4); c.lineTo(4, -38); c.lineTo(7.6, -33); c.lineTo(11.4, -36); c.bezierCurveTo(12.6, -22, 10.8, -8, 15, 2); c.quadraticCurveTo(0, 6, -15, 2); c.closePath(); c.fillStyle = lin(c, -14, 0, 14, 0, [0, '#8a6a7c'], [0.3, '#6a4c64'], [0.7, '#3c2a48'], [1, '#1c142e']); c.fill(); c.save(); c.clip(); const r = rng(5); for (let i = 0; i < 36; i++) { const u = (r() - 0.5) * 28, v = -r() * 38; c.strokeStyle = r() < 0.55 ? 'rgba(16,8,28,0.55)' : 'rgba(214,176,190,0.3)'; c.lineWidth = 0.4 + r() * 0.5; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + (r() - 0.5) * 3, v + 6, u * 1.04, v + 8 + r() * 8); c.stroke(); } c.restore();
      c.beginPath(); c.moveTo(-7.4, 1.6); c.bezierCurveTo(-9.6, -10, -6.4, -23, 0, -23.6); c.bezierCurveTo(6.6, -23, 9.4, -10, 7.4, 1.6); c.quadraticCurveTo(0, 3.6, -7.4, 1.6); c.closePath(); c.fillStyle = rad(c, 0, -5, 0, 0, -9, 16, [0, '#fff2b0'], [0.24, '#ffb850'], [0.6, '#6a2a3a'], [1, '#120a1c']); c.fill(); c.strokeStyle = '#a8849a'; c.lineWidth = 1; c.stroke();
      c.strokeStyle = '#241a2e'; c.lineWidth = 1.7; for (const p of [[-9, -3, -2, -9, 8, -6], [-8, -15, 0, -11, 9, -16], [-5, 2, -3, -12, 3, -24], [5, 2, 6, -10, -1, -23]]) { c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); } c.strokeStyle = 'rgba(150,120,150,0.6)'; c.lineWidth = 0.4; for (const p of [[-9, -3.6, -2, -9.6, 8, -6.6], [-8, -15.6, 0, -11.6, 9, -16.6]]) { c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); }
      for (let i = 0; i < 40; i++) { const u = (r() - 0.5) * 27, v = r() < 0.5 ? 1 - r() * 5 : -31 - r() * 4; oval(c, u, v, 1.7, 1.1, ['#2f8a6a', '#4cb486', '#8ae0a8'][Math.floor(r() * 3)]); }
      mush(c, -11, -14, { w: 4, h: 4, lean: -1.6, P: PAL.cyan, seed: 2, spots: 4, ring: false }); mush(c, 11.6, -20, { w: 3.6, h: 4, lean: 1.4, P: PAL.rose, seed: 3, spots: 4, ring: false }); mush(c, 14, 3, { w: 4.4, h: 7, P: PAL.cyan, seed: 7, spots: 5 }); fern(c, -15, 4, 8, 12); }), x, y); glow(c, x, y - 7, 19, '#ffc860', 0.42 + 0.16 * Math.sin(t * 2.6)); const q = (up(t) * 0.5) % 1; glow(c, x + Math.sin(t * 3) * 5, y - 6 - q * 12, 2.6, '#fff0b0', Math.sin(q * Math.PI)); return 40; },
    // Bäume aus der Attacke Urwald: hier als Leuchtbäume
    tree(g, c, o, x, y, t) { shadow(c, x, y + 1, 12, 4.4, 0.8); put(c, spr('tree', 60, 66, 30, 60, c => { const r = rng(12); c.fillStyle = lin(c, -4, 0, 5, 0, [0, '#8a6a80'], [0.5, '#4c3654'], [1, '#1e1630']); c.beginPath(); c.moveTo(-8, 2); c.quadraticCurveTo(-2.6, -4, -3, -20); c.lineTo(3, -20); c.quadraticCurveTo(2.8, -4, 8, 2); c.quadraticCurveTo(0, 4, -8, 2); c.fill(); for (let i = 0; i < 230; i++) { const q = i / 230, a = r() * TAU, d = Math.sqrt(r()), lx = Math.cos(a) * 19 * d, ly = -33 + Math.sin(a) * 15 * d, l = cl(0.2 + q * 0.5 - (lx + ly + 33) / 60); leaf(c, lx, ly, 4 + r() * 2.6, r() * TAU, 1.3, mix('#07282e', '#14605c', l), mix('#0f4a4c', '#6ce4b0', l), A('#c0ffe0', 0.25)); } for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.85; glow(c, Math.cos(a) * 18 * d, -33 + Math.sin(a) * 14 * d, 4.4, i % 2 ? '#ffb0f0' : '#b0fff0', 1); } }), x, y, 1, 1, Math.sin(t * 1.2 + o.x) * 0.02); return 48; }
  };
  function object(g, o, t) {
    const fn = (g.sim.arenaId !== 'mycel' && OBJ2[o.kind]) || OBJ[o.kind] || OBJ2[o.kind]; if (!fn) return false;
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
  const HALO = { gshroom: (o, t) => [26, 40, PAL[kindPal(o)].glow, 0.3 + 0.06 * Math.sin(t * 1.6 + o.y)], puff: (o, t) => { const hot = o.hp < o.maxHp * 0.6; return [7, o.small ? 15 : 21, '#ff9ce0', 0.34 + (hot ? 0.25 : 0.1) * Math.sin(t * (hot ? 9 : 2.2) + o.x)]; }, snapper: () => [16, 27, '#ff5a9a', 0.24], hollow: (o, t) => [8, 26, '#ffc860', 0.34 + 0.1 * Math.sin(t * 2.6)], tree: () => [28, 30, '#4cf4e0', 0.2] };
  function lights(g, c, t, V) {
    const E = g.sim.env, hot = g.sporeT && t - g.sporeT < 2.6 ? Math.sin((t - g.sporeT) / 2.6 * Math.PI) : 0; // beim Sporenregen leuchtet der Wald auf
    for (const l of LIGHTS) glow(c, l.x, l.y, l.r * (1 + hot * 0.25), l.c, 0.1 + 0.1 * Math.sin(t * 1.4 + l.ph) + hot * 0.35);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = V.x - 60 + (up(t) * (3 + i) + i * 83) % (V.w + 120); mist(c, x, 78 + (i % 3) * 7, 62, 9, '#4a9a96', 0.13); } for (let i = 0; i < 3; i++) { const x = V.x - 60 + (up(t) * (4 + i * 1.4) + i * 130) % (V.w + 120); mist(c, x, 150 + i * 62, 60, 13, '#4a9a96', 0.07); } c.globalCompositeOperation = 'source-over';
    for (const h of E.haz) if (h.st !== 'ice') glow(c, h.x, h.y, h.rx * 1.8, h.st === 'charged' ? '#ffe14d' : '#3cf0dc', 0.32 + 0.06 * Math.sin(t * 1.3 + h.x) + (h.st === 'charged' ? 0.25 : 0), h.ry * 2.2);
    for (const p of g.sim.arena.ports || []) for (const [x, y] of [p.a, p.b]) glow(c, x, y - 2, 24, '#b07aff', 0.38 + 0.08 * Math.sin(t * 2 + x), 18);
    for (const p of E.pads) glow(c, p.x, p.y - 3, 25, '#ffb040', t - p.t0 > 2.5 ? 0.34 + 0.12 * Math.sin(t * 3 + p.x) : 0.12, 18);
    for (const m of E.moon) { const d = t - m.t0, q = m.st === 'open' ? cl(d / 0.7) : m.st === 'bud' ? 1 - cl(d / 0.8) : 0; if (q > 0) glow(c, m.x, m.y - 2, 40 * q, '#a8c8ff', (0.52 + 0.1 * Math.sin(t * 2.4)) * q, 28 * q); }
    for (const q of E.grass) if (q.st === 'burn') glow(c, q.x, q.y - 5, q.rx * 1.7, '#ff7a2a', 0.45 * cl((t - q.t0) / 0.6), q.ry * 2.6);
    for (const o of g.sim.rocks) if (o.hp > 0 && HALO[o.kind]) { const [dy, r, k, a] = HALO[o.kind](o, t); glow(c, o.x, o.y - dy, r, k, a); if (o.burn && t - o.burn < 6) glow(c, o.x, o.y - 18, 38, '#ff7a2a', 0.45); }
  }
  const FLY = Array.from({ length: 34 }, (_, i) => ({ x: h1(i, 1), y: h1(i, 2), a: 5 + h1(i, 3) * 14, v: 0.2 + h1(i, 4) * 0.5, p: h1(i, 5) * TAU, c: ['#d8ff9a', '#a8fff0', '#ffd0f8'][i % 3], s: 2 + h1(i, 6) * 2.2 }));
  const wingSpr = i => spr('wing' + i, 10, 10, 0.5, 8, c => { const [a, b] = [['#8af6ff', '#2a5ae0'], ['#ffb0f4', '#a03ae0']][i]; c.fillStyle = lin(c, 0, 0, 8, -6, [0, b], [1, a]); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(1, -7, 7, -9, 8.6, -5.6); c.bezierCurveTo(9, -2, 4, -0.4, 0, 0); c.fill(); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(4, -0.6, 7, 0.2, 5.6, 1.9); c.bezierCurveTo(3.6, 2, 1, 1.6, 0, 0); c.fill(); oval(c, 6, -5, 1.1, 1.1, '#ffffff'); });
  function ambient(g, c, t, V) {
    for (let i = 0; i < THREADS.length; i++) { const p = THREADS[i], q = (up(t) * 0.16 + h1(i, 8)) % 1.6; if (q < 1) { const k = q * (p.length - 1), j = Math.floor(k), a = p[j], b = p[Math.min(p.length - 1, j + 1)], f = k - j; glow(c, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 6, '#8affea', 0.85 * Math.sin(q * Math.PI)); } }
    for (const f of g.lite ? FLY.slice(0, 14) : FLY) { const x = V.x + f.x * V.w + Math.sin(t * f.v + f.p) * f.a, y = V.y + 40 + f.y * (V.h - 60) + Math.cos(t * f.v * 1.3 + f.p * 2) * f.a * 0.7, b = Math.sin(t * (1.4 + f.v) + f.p * 3); if (b > -0.4) { glow(c, x, y, f.s * 2.1, f.c, (b + 0.4) * 0.62); } }
    for (let i = 0; i < 3; i++) { const x = 108 + Math.sin(t * 0.27 + i * 2.3) * 104, y = 150 + i * 52 + Math.sin(t * 0.41 + i * 1.7) * 36 + Math.sin(t * 5 + i) * 1.6, s = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.5 + i * 2)), w = wingSpr(i % 2); glow(c, x, y - 2, 10, i % 2 ? '#ff9cf0' : '#6ac8ff', 0.4); put(c, w, x, y, s * 0.72, 0.72); put(c, w, x, y, -s * 0.72, 0.72); c.strokeStyle = '#10142c'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y - 2.4); c.lineTo(x, y + 1.6); c.stroke(); }
    { const q = up(t) % 13, e = [[-21, 112], [232, 106], [70, 60]][Math.floor(up(t) / 13) % 3]; if (q > 2 && q < 6 && !(q > 3.6 && q < 3.75)) al(c, Math.min(1, q - 2, 6 - q), () => { for (const s of [-2.6, 2.6]) { glow(c, e[0] + s, e[1], 4, '#ffe89a', 0.8); oval(c, e[0] + s, e[1], 1.1, 0.8, '#fff4b0'); oval(c, e[0] + s + 0.2, e[1], 0.3, 0.7, '#1a1020'); } }); } // Augen im Dunkeln
    for (let i = 0; i < 14; i++) { const [mx, my, w, k] = i % 2 ? [19, 62, 28, '#ffd090'] : [202, 66, 24, '#ffc8a0'], p = (up(t) * 0.13 + h1(i, 12)) % 1; glow(c, mx + (h1(i, 13) - 0.5) * w * 2 + Math.sin(t + i) * 3, my + p * 44, 2, k, 0.85 * Math.sin(p * Math.PI)); } // Sporen rieseln aus den Lamellen
  }
  // ruckelt es dauerhaft (unter 24 Bilder pro Sekunde), bewegt sich weniger
  function tick(g) { const n = performance.now(), d = n - (g._last || n); g._last = n; if (d > 0 && d < 400) { g._avg = (g._avg || 16) * 0.97 + d * 0.03; if (g._avg > (g.opts && g.opts.idle ? 62 : 42)) g.lite = true; } }
  function under(g, t) {
    const E = g.sim.env, V = g.view, S = g.sim.arena; g.windy = !!E.gust; g.burnOver = null; tick(g);
    smooth(g, c => {
      lightLayer(g, V, l => lights(g, l, t, V)); ambient(g, c, t, V); for (const h of E.haz) drawPond(g, c, h, t); for (const p of S.ports || []) { drawPort(g, c, p.a, t); drawPort(g, c, p.b, t); }
      for (const m of E.moon) drawMoon(g, c, m, t); for (const q of E.grass) drawFern(g, c, q, t); for (const p of E.pads) drawPad(g, c, p, t);
      for (const q of E.clouds) { const k = cl(Math.min((t - q.t0) / 0.4, (q.until - t) / 0.7)), [a, b] = q.kind === 'sleep' ? ['#ffb0ec', '#8a6aff'] : ['#8ae05a', '#2a7a3a']; for (let i = 0; i < 7; i++) mist(c, q.x + Math.cos(i * 0.9 + t * 0.6) * q.r * 0.52, q.y - 5 + Math.sin(i * 1.4 + t * 0.5) * q.r * 0.34, q.r * 0.66, q.r * 0.44, i % 2 ? a : b, 0.4 * k); for (let i = 0; i < 9; i++) { const p = (up(t) * 0.4 + i / 9) % 1; glow(c, q.x + Math.cos(i * 2.4) * q.r * 0.8, q.y + Math.sin(i * 2.4) * q.r * 0.5 - p * 14, 2.6, '#ffe0fa', k * Math.sin(p * Math.PI)); } }
      for (const d of E.danger) { const k = cl((t - d.t0) / (d.t1 - d.t0)), ry = d.r * 0.75, w = d.kind === 'spore' ? '#ff5ac8' : '#ff4a3a'; oval(c, d.x, d.y, d.r, ry, A(w, 0.16)); oval(c, d.x, d.y, d.r * k, ry * k, A(w, 0.3)); c.strokeStyle = Math.floor(up(t) * 12) % 2 ? '#ffffff' : w; c.lineWidth = 0.9; c.beginPath(); c.ellipse(d.x, d.y, d.r, ry, 0, 0, TAU); c.stroke(); }
    });
  }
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
        const cut = (x, y, r, a) => { d.globalAlpha = a; d.drawImage(hole, x - V.x - r, y - V.y - r * 0.85, r * 2, r * 1.7); }; for (const f of g.sim.alive()) { cut(f.x, f.y - 12, 58 + Math.sin(t * 5 + f.x), 1); cut(f.x, f.y - 12, 44, 1); } if (g.sim.arenaId === 'mycel') for (const l of LIGHTS) cut(l.x, l.y, l.r * 0.9, 0.6); else for (const l of kit.LI[g.sim.arenaId] || []) cut(l[0], l[1], Math.min(44, l[2] * 1.1), 0.6); for (const o of g.sim.rocks) if (o.hp > 0) cut(o.x, o.y - 12, 32, OBJ[o.kind] ? 0.6 : 0.4); for (const m of E.moon) if (m.st === 'open') cut(m.x, m.y, 46, 0.9); for (const p of E.pads) cut(p.x, p.y, 24, 0.5); for (const h of E.haz) cut(h.x, h.y, h.rx * 1.3, 0.55); for (const q of E.wisps) { const p = AR.wispAt(q, t); cut(p.x, p.y - 12, 34, 0.9); }
        al(c, 0.74 * k, () => c.drawImage(cv, V.x, V.y, V.w, V.h)); }
    });
    return true;
  }

  // Hintergrund genau in der Auflösung des Kampfbilds, damit er je Bild nur kopiert wird
  let FIT = null; const fit = (bg, V, S) => { if (bg.width === V.w * S) return bg; if (FIT && FIT.bg === bg && FIT.S === S) return FIT.cv; const cv = document.createElement('canvas'); cv.width = V.w * S; cv.height = V.h * S; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(bg, 0, 0, cv.width, cv.height); FIT = { bg, S, cv }; return cv; };

  // Bausteine für arena-hd2.js (alle übrigen Arenen). PAINT, OBJ2 usw. füllt diese Datei
  const PAINT = {}, OBJ2 = {};
  const kit = { TAU, rng, up, h1, hex, A, mix, cl, ease, canvas, lin, rad, oval, glow, glowCv, mist, leaf, blades, fern, spr, put, al, shadow, smooth, flame, bolt, crack, PAINT, OBJ2, OBJ, lightLayer, tick, LI: {}, AMB: {}, OBER: {}, WARM: {}, LICHT: {}, HAZ: {}, SCHALTER: {}, TORE: {}, UFER: {}, KLAPPE: {}, FLUT: {}, GEYS: {}, SCHOLLE: {}, EINSCHLAG: {}, FX: {}, SPLITTER: {}, GANZ: new Set() }; // AMB, OBER: belebte Kulisse unter und über den Karten je Arena; LICHT: Zusätzliches auf der Lichtebene; HAZ: eigene Flächen (Pech); SCHALTER: eigener Schalter; FLUT, GEYS: eigene Flut, eigene Geysire (quelle, strahl); SCHOLLE: eigene treibende Scholle; EINSCHLAG: eigene fallende Brocken, true = gemalt; GANZ: Objekte, die ihre Risse selbst malen
  // small: kleine Vorschau (Arenawahl), in geringerer Auflösung gemalt
  const bg = (bild, small) => { const [id, jahr] = bild.split('@'), o = BK; /* id@2: dieselbe Arena in einer anderen Fassung (Nevaio City: Jahreszeit) */ BK = small ? 1.6 : 4; try { return PAINT[id] ? PAINT[id](ARENAS[id].view || { x: 0, y: 0, w: 216, h: 288 }, BK, jahr) : paintMycel(ARENAS[id].view); } finally { BK = o; } };
  root.ArenaHD = { bg, fit, under, over, object, weather, grassOver, glow, kit };
})(typeof self !== 'undefined' ? self : this);
