// 3D-Maler für die Hoenn-Arenen (arena-wueste.js, arena-baumhausen.js, arena-moosbach.js, arena-flossbrunn.js, arena-quellen.js): Körper werden gesammelt und zweimal gerechnet,
// einmal vom Betrachter aus (steil von oben, 56 Grad, nirgends ein Horizont) und einmal von der Sonne aus. Daraus entstehen echte Schlagschatten.
// Welt: x nach rechts, y nach oben, z zum Betrachter hin. Auf dem Boden (y = 0) gilt Bild-y = z · ST.
(function (root) {
  const K = root.ArenaHD.kit, D = root.ArenaHD2, { rng, cl, h1, TAU, glow, mist, put, spr } = K, { hexes } = D;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, hyp = Math.hypot, sqrt = Math.sqrt, min = Math.min, max = Math.max;
  const ST = sin(0.98), CT = cos(0.98), canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); return cv; };
  const norm = v => { const l = hyp(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // glattes Rauschen (−1 bis 1), ohne Raster
  const GR = (() => { const r = rng(77), T = new Float32Array(512); for (let i = 0; i < 256; i++) { const a = r() * TAU; T[i * 2] = cos(a); T[i * 2 + 1] = sin(a); } return T; })();
  const gra = (a, b, u, v) => { const h = ((Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 3 & 255) * 2; return GR[h] * u + GR[h + 1] * v; };
  const glatt = (x, y) => { const i = fl(x), j = fl(y), p = x - i, q = y - j, u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q), m = gra(i, j, p, q), n = gra(i, j + 1, p, q - 1); return ((m + (gra(i + 1, j, p - 1, q) - m) * u) * (1 - v) + (n + (gra(i + 1, j + 1, p - 1, q - 1) - n) * u) * v) * 1.5; };
  const weich = q => { q = q < 0 ? 0 : q > 1 ? 1 : q; return q * q * (3 - 2 * q); };

  // Zeichenfläche mit Tiefe. R, U, T = Bildachsen rechts, oben und zum Betrachter hin
  class Blatt {
    constructor(w, h, ox, oy, k, R, U, T, voll) { Object.assign(this, { ox, oy, k, R, U, T, voll, W: Math.ceil(w * k), H: Math.ceil(h * k) }); const n = this.W * this.H; this.Z = new Float32Array(n).fill(-1e9); if (voll) { this.N = new Float32Array(n * 3); this.M = new Uint8Array(n); this.V = new Float32Array(n); } }
    set(i, z, a, b, c, m, v) { this.Z[i] = z; if (!this.voll) return; const j = i * 3; this.N[j] = a; this.N[j + 1] = b; this.N[j + 2] = c; this.M[i] = m; this.V[i] = v; }
    px(x, y, z) { const { R, U, T, k } = this; return [(x * R[0] + y * R[1] + z * R[2] + this.ox) * k, (this.oy - x * U[0] - y * U[1] - z * U[2]) * k, x * T[0] + y * T[1] + z * T[2]]; }
    kugel(x, y, z, r, m, v) {
      const [cx, cy, d] = this.px(x, y, z), { k, W, H, Z, R, U, T } = this, q = r * k, x0 = max(0, fl(cx - q)), x1 = min(W - 1, fl(cx + q)), y0 = max(0, fl(cy - q)), y1 = min(H - 1, fl(cy + q));
      for (let j = y0; j <= y1; j++) { const w = (cy - j - 0.5) / k, w2 = r * r - w * w; if (w2 <= 0) continue; for (let i = x0; i <= x1; i++) { const u = (i + 0.5 - cx) / k, s = w2 - u * u; if (s <= 0) continue; const t = sqrt(s), n = j * W + i; if (d + t <= Z[n]) continue; if (this.voll) this.set(n, d + t, (u * R[0] + w * U[0] + t * T[0]) / r, (u * R[1] + w * U[1] + t * T[1]) / r, (u * R[2] + w * U[2] + t * T[2]) / r, m, v); else Z[n] = d + t; } }
    }
    // Ellipsoid mit Halbachsen a, b, c entlang x, y, z
    ei(x, y, z, a, b, c, m, v) {
      const [cx, cy, d] = this.px(x, y, z), { k, W, H, Z, R, U, T } = this, q = max(a, b, c) * k, x0 = max(0, fl(cx - q)), x1 = min(W - 1, fl(cx + q)), y0 = max(0, fl(cy - q)), y1 = min(H - 1, fl(cy + q)), t0 = T[0] / a, t1 = T[1] / b, t2 = T[2] / c, A = t0 * t0 + t1 * t1 + t2 * t2;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const u = (i + 0.5 - cx) / k, w = (cy - j - 0.5) / k, p0 = (u * R[0] + w * U[0]) / a, p1 = (u * R[1] + w * U[1]) / b, p2 = (u * R[2] + w * U[2]) / c, B = p0 * t0 + p1 * t1 + p2 * t2, C = p0 * p0 + p1 * p1 + p2 * p2 - 1, e = B * B - A * C; if (e <= 0) continue; const t = (sqrt(e) - B) / A, n = j * W + i; if (d + t <= Z[n]) continue; const na = (p0 + t * t0) / a, nb = (p1 + t * t1) / b, nc = (p2 + t * t2) / c, l = hyp(na, nb, nc); this.set(n, d + t, na / l, nb / l, nc / l, m, v); }
    }
    // Vielflächner: E = Ebenen [nx, ny, nz, Abstand, heller], schon in Weltrichtung und auf Länge 1
    klotz(x, y, z, E, r, m, v) {
      const [cx, cy, d] = this.px(x, y, z), { k, W, H, Z, R, U, T } = this, q = r * k, x0 = max(0, fl(cx - q)), x1 = min(W - 1, fl(cx + q)), y0 = max(0, fl(cy - q)), y1 = min(H - 1, fl(cy + q)), n = E.length, P = new Float64Array(n * 4);
      for (let i = 0; i < n; i++) { const e = E[i]; P[i * 4] = e[0] * R[0] + e[1] * R[1] + e[2] * R[2]; P[i * 4 + 1] = e[0] * U[0] + e[1] * U[1] + e[2] * U[2]; P[i * 4 + 2] = e[0] * T[0] + e[1] * T[1] + e[2] * T[2]; P[i * 4 + 3] = e[3]; }
      for (let j = y0; j <= y1; j++) { const w = (cy - j - 0.5) / k; for (let i = x0; i <= x1; i++) { const u = (i + 0.5 - cx) / k; let vo = 1e9, hi = -1e9, b = -1; for (let o = 0; o < n; o++) { const s = P[o * 4 + 3] - P[o * 4] * u - P[o * 4 + 1] * w, g = P[o * 4 + 2]; if (g > 1e-4) { const t = s / g; if (t < vo) { vo = t; b = o; } } else if (g < -1e-4) { const t = s / g; if (t > hi) hi = t; } else if (s < 0) { vo = -1e9; break; } } if (vo < hi || b < 0) continue; const o = j * W + i; if (d + vo > Z[o]) this.set(o, d + vo, E[b][0], E[b][1], E[b][2], m, v + (E[b][4] || 0)); } }
    }
    // Kegelstumpf um die Hochachse, unten Radius a, oben b
    kegel(x, y, z, a, b, h, m, v, zu) {
      const { k, W, H, Z, R, U, T } = this, [cx, cy, d] = this.px(x, y + h / 2, z), q = hyp(max(a, b), h / 2) * k, x0 = max(0, fl(cx - q)), x1 = min(W - 1, fl(cx + q)), y0 = max(0, fl(cy - q)), y1 = min(H - 1, fl(cy + q)), s = (b - a) / h, rm = (a + b) / 2, A = T[0] * T[0] + T[2] * T[2] - s * s * T[1] * T[1];
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const u = (i + 0.5 - cx) / k, w = (cy - j - 0.5) / k, px = u * R[0] + w * U[0], py = u * R[1] + w * U[1], pz = u * R[2] + w * U[2], n = j * W + i; let best = -1e9, na = 0, nb = 1, nc = 0;
        if (T[1] > 1e-4 && zu !== false) { const t = (h / 2 - py) / T[1], X = px + t * T[0], Q = pz + t * T[2]; if (X * X + Q * Q <= b * b) best = t; }
        const g = rm + s * py, B = px * T[0] + pz * T[2] - s * g * T[1], C = px * px + pz * pz - g * g, e = B * B - A * C; if (e > 0 && abs(A) > 1e-6) { for (const t of [(-B + sqrt(e)) / A, (-B - sqrt(e)) / A]) { const Y = py + t * T[1]; if (abs(Y) <= h / 2 && rm + s * Y >= 0 && t > best) { best = t; const X = px + t * T[0], Q = pz + t * T[2], l = hyp(X, Q) || 1, f = 1 / hyp(1, s); na = X / l * f; nb = -s * f; nc = Q / l * f; } } }
        if (best > -1e8 && d + best > Z[n]) this.set(n, d + best, na, nb, nc, m, v); }
    }
    // kleines Blatt: spitze Ellipse um (x, y, z), Normale N, Länge r, Richtung w im Bild
    laub(x, y, z, r, N, w, m, v, br = 0.5) {
      const [cx, cy, d] = this.px(x, y, z), { k, W, H, Z } = this, q = r * k, x0 = max(0, fl(cx - q)), x1 = min(W - 1, fl(cx + q)), y0 = max(0, fl(cy - q)), y1 = min(H - 1, fl(cy + q)), ca = cos(w), sa = sin(w);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const u = (i + 0.5 - cx) / k, o = (j + 0.5 - cy) / k, p = (u * ca + o * sa) / r, g = abs(o * ca - u * sa) / r, b = br * (1 - p * p) * (1 - p * 0.3); if (g > b) continue; const n = j * W + i, t = d + (1 - g / b) * 0.3 - p * 0.25 * r; if (t > Z[n]) this.set(n, t, N[0], N[1], N[2], m, v + (g < 0.06 ? 0.05 : 0) - p * 0.05); }
    }
    // Dreieck: Ecken a, b, c = [x, y, z, nx, ny, nz]
    drei(a, b, c, m, v) {
      const { W, H, Z } = this, p = this.px(a[0], a[1], a[2]), q = this.px(b[0], b[1], b[2]), s = this.px(c[0], c[1], c[2]), F = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); if (abs(F) < 1e-9) return;
      const x0 = max(0, fl(min(p[0], q[0], s[0]) - 0.5)), x1 = min(W - 1, Math.ceil(max(p[0], q[0], s[0]))), y0 = max(0, fl(min(p[1], q[1], s[1]) - 0.5)), y1 = min(H - 1, Math.ceil(max(p[1], q[1], s[1]))), e = -1e-4;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const X = i + 0.5, Y = j + 0.5, B = ((X - p[0]) * (s[1] - p[1]) - (Y - p[1]) * (s[0] - p[0])) / F, C = ((q[0] - p[0]) * (Y - p[1]) - (q[1] - p[1]) * (X - p[0])) / F, A = 1 - B - C; if (A < e || B < e || C < e) continue; const n = j * W + i, d = A * p[2] + B * q[2] + C * s[2]; if (d > Z[n]) this.set(n, d, A * a[3] + B * b[3] + C * c[3], A * a[4] + B * b[4] + C * c[4], A * a[5] + B * b[5] + C * c[5], m, v); }
    }
  }

  // Szene oder Modell. L = Richtung zur Sonne. Alles über Rufe wie kugel, kette, kiste sammeln, dann bild(Material)
  class Welt {
    constructor(w, h, ox, oy, k, o = {}) { Object.assign(this, { w, h, ox, oy, k }); this.L = norm(o.L || [-0.62, 0.74, 0.12]); this.P = []; this.yaw(o.yaw || 0); }
    yaw(a, x = 0, z = 0, y = 0) { this.cy = cos(a); this.sy = sin(a); this.mx = x; this.mz = z; this.my = y; this.s = 1; return this; }
    ort(x, z, y = 0, a = 0, s = 1) { this.yaw(a, x, z, y); this.s = s; return this; } // Modell an eine Stelle der Szene setzen: verschoben, gedreht, vergrößert
    w3(x, y, z) { const s = this.s; return [this.mx + (x * this.cy + z * this.sy) * s, this.my + y * s, this.mz + (z * this.cy - x * this.sy) * s]; }
    n3(x, y, z) { return [x * this.cy + z * this.sy, y, z * this.cy - x * this.sy]; }
    kugel(x, y, z, r, m, v = 0) { const p = this.w3(x, y, z), s = r * this.s; this.P.push(b => b.kugel(p[0], p[1], p[2], s, m, v)); return this; }
    ei(x, y, z, a, h, c, m, v = 0) { const p = this.w3(x, y, z), s = this.s; this.P.push(b => b.ei(p[0], p[1], p[2], a * s, h * s, c * s, m, v)); return this; }
    kegel(x, y, z, a, c, h, m, v = 0, zu = true) { const p = this.w3(x, y, z), s = this.s; this.P.push(b => b.kegel(p[0], p[1], p[2], a * s, c * s, h * s, m, v, zu)); return this; }
    kette(L, m, v = 0, dicht = 0.35) { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], l = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = max(1, Math.ceil(l / (max(0.25, (a[3] + b[3]) / 2) * dicht))); for (let j = i ? 1 : 0; j <= n; j++) { const q = j / n; this.kugel(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, a[3] + (b[3] - a[3]) * q, m, v); } } return this; }
    klotz(x, y, z, E, r, m, v = 0) { const p = this.w3(x, y, z), s = this.s, Q = E.map(e => { const l = hyp(e[0], e[1], e[2]), n = this.n3(e[0] / l, e[1] / l, e[2] / l); return [n[0], n[1], n[2], e[3] * s, e[4] || 0]; }); this.P.push(b => b.klotz(p[0], p[1], p[2], Q, r * s, m, v)); return this; }
    // Kiste um (x, y, z) mit halben Maßen, w = eigene Drehung, f = gebrochene Kanten
    kiste(x, y, z, a, h, c, m, v = 0, w = 0, f = 0) { const p = cos(w), q = sin(w), E = [[p, 0, -q, a], [-p, 0, q, a], [q, 0, p, c], [-q, 0, -p, c], [0, 1, 0, h], [0, -1, 0, h]]; if (f) { for (const [i, d] of [[0, a], [1, a], [2, c], [3, c]]) E.push([E[i][0], 1, E[i][2], (d + h - f) / Math.SQRT2]); for (const i of [0, 1]) for (const j of [2, 3]) E.push([E[i][0] + E[j][0], 0, E[i][2] + E[j][2], (a + c - f) / Math.SQRT2]); } return this.klotz(x, y, z, E, hyp(a, h, c) * 1.01, m, v); }
    // Prisma mit unregelmäßigem Umriss: n Seiten, nach oben um s schmaler
    fels(x, y, z, r, h, m, v = 0, seed = 1, n = 9, s = 0.12) { const q = rng(seed), E = [[0, -1, 0, h / 2], [0, 1, 0, h / 2, 0.02]]; for (let i = 0; i < n; i++) { const a = (i + q() * 0.7) / n * TAU, e = r * (0.78 + q() * 0.24); E.push([cos(a), s, sin(a), e, (q() - 0.5) * 0.06]); } for (let i = 0; i < 4; i++) { const a = q() * TAU; E.push([cos(a), 1.5, sin(a), (h / 2 * 1.5 + r * 0.72) / 1.8]); } return this.klotz(x, y + h / 2, z, E, hyp(r * 1.3, h / 2 + r * s), m, v); }
    laub(x, y, z, r, n, w, m, v = 0, br = 0.5) { const p = this.w3(x, y, z), q = this.n3(n[0], n[1], n[2]), s = this.s; this.P.push(b => b.laub(p[0], p[1], p[2], r * s, q, w, m, v, br)); return this; }
    drei(a, b, c, m, v = 0) { const f = p => [...this.w3(p[0], p[1], p[2]), ...this.n3(p[3], p[4], p[5])], A = f(a), B = f(b), C = f(c); this.P.push(o => o.drei(A, B, C, m, v)); return this; }
    // Viereck aus vier Ecken [x, y, z], glatte Fläche
    vier(a, b, c, d, m, v = 0) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = norm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); if (n[1] * ST + n[2] * CT < 0) n = n.map(q => -q); const f = p => [...p, ...n]; this.drei(f(a), f(b), f(c), m, v); return this.drei(f(a), f(c), f(d), m, v); }
    // Gelände: y = f(x, z) im Rechteck, Maschenweite g. f darf null liefern (Loch)
    land(x0, z0, x1, z1, g, f, m) {
      const nx = Math.ceil((x1 - x0) / g), nz = Math.ceil((z1 - z0) / g), Y = new Float32Array((nx + 3) * (nz + 3)), at = (i, j) => Y[(j + 1) * (nx + 3) + i + 1]; for (let j = -1; j <= nz + 1; j++) for (let i = -1; i <= nx + 1; i++) { const y = f(x0 + i * g, z0 + j * g); Y[(j + 1) * (nx + 3) + i + 1] = y == null ? NaN : y; }
      const e = (i, j) => { const a = (at(i - 1, j) - at(i + 1, j)) / (2 * g), c = (at(i, j - 1) - at(i, j + 1)) / (2 * g), l = 1 / hyp(a, 1, c); return [x0 + i * g, at(i, j), z0 + j * g, a * l || 0, l || 1, c * l || 0]; };
      this.P.push(b => { let o = []; for (let i = 0; i <= nx; i++) o.push(e(i, 0)); for (let j = 1; j <= nz; j++) { const n = []; for (let i = 0; i <= nx; i++) n.push(e(i, j)); for (let i = 0; i < nx; i++) { if (o[i][1] + o[i + 1][1] + n[i][1] + n[i + 1][1] !== o[i][1] + o[i + 1][1] + n[i][1] + n[i + 1][1]) continue; b.drei(o[i], n[i], n[i + 1], m, 0); b.drei(o[i], n[i + 1], o[i + 1], m, 0); } o = n; } }); return this;
    }
    // Drehkörper mit weicher Oberfläche: P = [[y, r], …] von unten nach oben, wob(Winkel, y) = Faktor auf den Radius. Zwischen den Stützstellen wird geglättet
    drehk(x, y, z, P, m, v = 0, { n = 36, wob = null, schief = 0, fein = 4 } = {}) {
      const L = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let j = 0; j < fein; j++) { const q = j / fein, h = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q * q * q); L.push([h(0), max(0, h(1))]); } } L.push(P[P.length - 1]);
      const G = L.map(([h, r]) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, e = r * (wob ? wob(a, h) : 1); return [x + cos(a) * e + schief * h, y + h, z + sin(a) * e]; })), N = G.map((R, j) => R.map((p, i) => { const l = R[(i + n - 1) % n], r = R[(i + 1) % n], o = G[min(G.length - 1, j + 1)][i], u = G[max(0, j - 1)][i], ax = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = o[0] - u[0], by = o[1] - u[1], bz = o[2] - u[2]; const q = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], g = hyp(...q); if (g < 1e-6) return [0, j > G.length / 2 ? 1 : -1, 0]; return [-q[0] / g, -q[1] / g, -q[2] / g]; }));
      for (let j = 0; j < G.length - 1; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, A = [...G[j][i], ...N[j][i]], B = [...G[j][e], ...N[j][e]], C = [...G[j + 1][e], ...N[j + 1][e]], D = [...G[j + 1][i], ...N[j + 1][i]]; this.drei(A, B, C, m, v); this.drei(A, C, D, m, v); } return this;
    }
    // Blätterballen: W = Kugeln [x, y, z, r], n Blätter je Fläche, Größe g
    krone(W, seed, n, g, m, v = 0, kern = m) { const r = rng(seed); W.forEach(([x, y, z, q], b) => { this.kugel(x, y, z, q * 0.86, kern, v - 0.16); const N = Math.round(q * q * n), ton = (r() - 0.5) * 0.12; for (let i = 0; i < N; i++) { const h = 1 - 1.7 * (i + 0.5) / N, w = i * 2.39996 + b, s = sqrt(max(0, 1 - h * h)), a = cos(w) * s, c = sin(w) * s, d = q * (0.86 + r() * 0.24), N1 = norm([a + (r() - 0.5) * 0.5, h + 0.12, c + (r() - 0.5) * 0.5]); this.laub(x + a * d, y + h * d * 0.9, z + c * d, g * (0.75 + r() * 0.5), N1, r() * TAU, m, v + ton + (r() - 0.5) * 0.16); } }); return this; }

    // Bild rechnen. M[i] = { P: Farben dunkel → hell, f(x, y, z, nx, ny, nz) → Versatz oder [Versatz, Farbreihe, glut, eigene Farbe], Q: weitere Farbreihen, glut, glanz }
    // o: amb Himmelslicht, sonne, ao, dunst(y, x, z) → [Anteil, r, g, b], schatten: auch den Schatten auf dem Boden (y = o.boden) als zweites Bild
    bild(M, o = {}) {
      const { w, h, ox, oy, k, L } = this, b = new Blatt(w, h, ox, oy, k, [1, 0, 0], [0, CT, -ST], [0, ST, CT], true), W = b.W, H = b.H, n = W * H, { Z, N, V } = b;
      for (const p of this.P) p(b);
      // Tiefe von der Sonne aus: Bereich aus den Ecken der Ansicht
      const R = norm([L[2], 0, -L[0]]), U = [L[1] * R[2] - L[2] * R[1], L[2] * R[0] - L[0] * R[2], L[0] * R[1] - L[1] * R[0]], E = [], hoch = o.hoch || [-4, 60]; for (const X of [-ox, w - ox]) for (const Y of [-oy, h - oy]) for (const y of hoch) { const z = (Y + y * CT) / ST; E.push([X * R[0] + y * R[1] + z * R[2], X * U[0] + y * U[1] + z * U[2]]); }
      const a0 = min(...E.map(e => e[0])) - 2, a1 = max(...E.map(e => e[0])) + 2, b0 = min(...E.map(e => e[1])) - 2, b1 = max(...E.map(e => e[1])) + 2, ks = min(k, o.ks || 2.4), S = new Blatt(a1 - a0, b1 - b0, -a0, b1, ks, R, U, L, false); for (const p of this.P) p(S);
      const SZ = S.Z, SW = S.W, SH = S.H, licht = (x, y, z, bias) => { const u = (x * R[0] + y * R[1] + z * R[2] - a0) * ks - 0.5, v = (b1 - x * U[0] - y * U[1] - z * U[2]) * ks - 0.5, d = x * L[0] + y * L[1] + z * L[2] + bias, i = fl(u), j = fl(v); if (i < 1 || j < 1 || i > SW - 3 || j > SH - 3) return 1; const p = u - i, q = v - j, m = j * SW + i; let s = 0; for (let e = -1; e < 3; e++) { const we = e === -1 ? 1 - q : e === 2 ? q : 1; for (let f = -1; f < 3; f++) if (SZ[m + e * SW + f] <= d) s += we * (f === -1 ? 1 - p : f === 2 ? p : 1); } return s / 9; };
      // Mulden dunkler: Abstand zur geglätteten Tiefe, fein und grob
      const glaetten = r => { const A = new Float32Array(n), G = new Float32Array(n), Q = new Float32Array(n); for (let j = 0; j < H; j++) { let s = 0, g = 0; const y = j * W; for (let i = -r; i < W; i++) { const p = i + r, q = i - r - 1; if (p < W && Z[y + p] > -1e8) { s += Z[y + p]; g++; } if (q >= 0 && Z[y + q] > -1e8) { s -= Z[y + q]; g--; } if (i >= 0) { A[y + i] = s; G[y + i] = g; } } } for (let i = 0; i < W; i++) { let s = 0, g = 0; for (let j = -r; j < H; j++) { const p = j + r, q = j - r - 1; if (p < H) { s += A[p * W + i]; g += G[p * W + i]; } if (q >= 0) { s -= A[q * W + i]; g -= G[q * W + i]; } if (j >= 0) Q[j * W + i] = g > 0.5 ? s / g : -1e9; } } return Q; };
      const Q1 = glaetten(max(1, Math.round(k * 1.6))), Q2 = glaetten(max(2, Math.round(k * 6))), T = M.map(m => ({ ...m, R: [m.P, ...(m.Q || [])].map(hexes) })), amb = o.amb ?? 0.34, son = o.sonne ?? 0.6, ao = o.ao ?? 1, cv = canvas(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), px = im.data, F = new Float32Array(n * 3);
      const HV = norm([L[0], L[1] + ST, L[2] + CT]);
      for (let j = 0, i = 0; j < H; j++) for (let e = 0; e < W; e++, i++) {
        if (Z[i] < -1e8) continue; const m = T[b.M[i]], X = (e + 0.5) / k - ox, Y = oy - (j + 0.5) / k, d = Z[i], y = Y * CT + d * ST, z = d * CT - Y * ST, na = N[i * 3], nb = N[i * 3 + 1], nc = N[i * 3 + 2]; let v = V[i], P = m.R[0], gl = 0, eigF = null;
        if (m.f) { const q = m.f(X, y, z, na, nb, nc); if (typeof q === 'number') v += q; else { v += q[0]; P = m.R[q[1] | 0]; gl = q[2] || 0; eigF = q[3]; } }
        if (m.glut || gl) v += 0.62 + nb * 0.12; else {
          const nl = na * L[0] + nb * L[1] + nc * L[2], li = nl > 0 ? nl * licht(X, y, z, 0.7 + (1 - nl) * 1.2) : 0, mu = cl((Q1[i] - d) / 3) * 0.34 + cl((Q2[i] - d) / 16) * 0.3; v += 0.1 + (amb * (0.55 + 0.45 * nb) + 0.08 * max(0, nc)) * (1 - mu * ao) + son * li - mu * 0.16 * ao;
          if (m.glanz && li > 0) { const s = na * HV[0] + nb * HV[1] + nc * HV[2]; if (s > 0) v += m.glanz * li * s ** (m.hart || 24); }
        }
        const nP = P.length - 1, q = (v < 0 ? 0 : v > 1 ? 1 : v) * nP, a = min(nP - 1, fl(q)), f = q - a, p = P[a], g = P[a + 1]; let r0 = p[0] + (g[0] - p[0]) * f, r1 = p[1] + (g[1] - p[1]) * f, r2 = p[2] + (g[2] - p[2]) * f;
        if (eigF) { const u = v < 0.95 ? 0.44 + 0.59 * max(0, v) : 1, e = v > 0.95 ? min(0.85, (v - 0.95) * 1.5) : 0; r0 = eigF[0] * (u - (1 - u) * 0.16); r1 = eigF[1] * u; r2 = eigF[2] * (u + (1 - u) * 0.2); r0 += (255 - r0) * e; r1 += (255 - r1) * e; r2 += (255 - r2) * e; } // eigene Farbe [r, g, b] statt Farbreihe: weiche Verläufe
        if (o.dunst) { const D = o.dunst(X, y, z); if (D[0] > 0) { r0 += (D[1] - r0) * D[0]; r1 += (D[2] - r1) * D[0]; r2 += (D[3] - r2) * D[0]; } } F[i * 3] = r0; F[i * 3 + 1] = r1; F[i * 3 + 2] = r2;
      }
      // Kanten glätten: Wo Tiefe oder Material springt, mit den Nachbarn mischen
      for (let j = 0, i = 0; j < H; j++) for (let e = 0; e < W; e++, i++) {
        const z = i * 4; if (Z[i] < -1e8) continue; let r = F[i * 3], g = F[i * 3 + 1], bl = F[i * 3 + 2], al = 255; const l = e ? i - 1 : i, rr = e < W - 1 ? i + 1 : i, ob = j ? i - W : i, un = j < H - 1 ? i + W : i, zz = Z[i];
        if (abs(Z[l] - zz) > 0.9 || abs(Z[rr] - zz) > 0.9 || abs(Z[ob] - zz) > 1.3 || abs(Z[un] - zz) > 1.3 || b.M[l] !== b.M[i] || b.M[rr] !== b.M[i] || b.M[ob] !== b.M[i] || b.M[un] !== b.M[i]) { let s = 2, leer = 0; r *= 2; g *= 2; bl *= 2; for (const u of [l, rr, ob, un]) if (Z[u] < -1e8) leer++; else { r += F[u * 3]; g += F[u * 3 + 1]; bl += F[u * 3 + 2]; s++; } r /= s; g /= s; bl /= s; if (leer) al = 255 * (1 - leer * 0.2); }
        px[z] = r; px[z + 1] = g; px[z + 2] = bl; px[z + 3] = al;
      }
      c.putImageData(im, 0, 0); const aus = { cv, w: W / k, h: H / k, ox, oy };
      if (o.schatten) { const g = o.boden || 0, sv = canvas(W / 2, H / 2), d = sv.getContext('2d'), si = d.createImageData(sv.width, sv.height), [sr, sg, sb, sa] = o.schatten; for (let j = 0, i = 0; j < sv.height; j++) for (let e = 0; e < sv.width; e++, i += 4) { const X = (e * 2 + 1) / k - ox, Y = (j * 2 + 1) / k - oy, z = (Y + g * CT) / ST, li = licht(X, g, z, 0.5); si.data[i] = sr; si.data[i + 1] = sg; si.data[i + 2] = sb; si.data[i + 3] = 255 * sa * (1 - li); } d.putImageData(si, 0, 0); aus.sch = { cv: sv, w: aus.w, h: aus.h, ox, oy }; }
      if (o.tiefe) aus.b = b; return aus;
    }
  }

  // Modelle aufheben, je Bild höchstens ein neues rechnen
  const { modell, neu } = K.BAU, fest = (key, k, fn, sofort = true) => modell(key, k, fn, sofort);
  // Schatten eines Objekts am Boden, gehört unter alle Karten
  const schatten = (c, q, x, y) => { if (q && q.sch) put(c, q.sch, x, y); };
  // Hintergrund einer Arena als eine Szene. bau(w) sammelt die Körper, danach mal(c, bild) für Flaches obendrauf
  const szene = (V, BS, o, bau, M) => { const w = new Welt(V.w, V.h, -V.x, -V.y, BS, o); bau(w); return w.bild(M, o); };
  // Objekt mit eigenem Schatten am Boden: w × h groß, Fußpunkt bei (ox, oy)
  const ding = (w, h, ox, oy, k, M, bau, o = {}) => { const b = new Welt(w, h, ox, oy, k, o); bau(b); return b.bild(M, { schatten: [40, 16, 30, 0.42], hoch: [-1, 40], ...o }); };
  // Pfütze: läuft aus, trocknet am Rand weg. F = [tief, mittel, hell], heil = leuchtet und glitzert
  const { bolt, A, oval, rad, lin, up, ease, al } = K, fr = v => v - fl(v), rnd = Math.random;
  const pfuetze = (g, c, h, t, F, heil) => { const k = ease(cl((t - h.t0) / 0.6)), a = cl((h.die - t) / 1.4), st = h.st === 'ice' ? 'i' : 'n', key = 'hopf' + F[0] + st + h.rx; al(c, a, () => {
    put(c, spr(key, 84, 56, 42, 28, c => { const form = (m, z = 0) => { c.beginPath(); for (let i = 0; i <= 72; i++) { const w = i / 72 * TAU, e = 1 + 0.09 * sin(w * 3 + 1) + 0.06 * sin(w * 5 + 2) + 0.03 * sin(w * 9); c.lineTo(cos(w) * h.rx * e * m, sin(w) * h.ry * e * m + z); } c.closePath(); };
      form(1.1, 0.6); c.fillStyle = 'rgba(10,30,40,0.2)'; c.fill(); form(1); c.fillStyle = st === 'i' ? lin(c, -h.rx, -h.ry, h.rx, h.ry, [0, '#ffffff'], [0.4, '#d4f0fc'], [1, '#8ec8ea']) : lin(c, 0, -h.ry, 0, h.ry, [0, A(F[0], 0.82)], [0.5, A(F[1], 0.76)], [1, A(F[2], 0.72)]); c.fill(); c.save(); c.clip(); oval(c, -5, -h.ry * 0.5, h.rx * 0.6, h.ry * 0.24, 'rgba(230,252,255,0.4)'); oval(c, 9, h.ry * 0.42, h.rx * 0.4, h.ry * 0.15, 'rgba(236,252,255,0.36)'); form(0.99, 1.2); c.strokeStyle = 'rgba(6,40,80,0.32)'; c.lineWidth = 1.6; c.stroke(); c.restore(); form(0.985); c.strokeStyle = lin(c, 0, -h.ry, 0, h.ry, [0, 'rgba(240,252,255,0.35)'], [1, 'rgba(255,255,255,0.95)']); c.lineWidth = 0.8; c.stroke(); }), h.x, h.y, k, k);
    if (st === 'n') for (let i = 0; i < 3; i++) { const v = up(t) * 0.45 + i / 3, p = fr(v); c.strokeStyle = A('#ffffff', Math.round((1 - p) * 11) / 20); c.lineWidth = 0.6; c.beginPath(); c.ellipse(h.x + (h1(i, fl(v)) - 0.5) * h.rx * k, h.y + (h1(fl(v), i) - 0.5) * h.ry * k, 1 + p * 8 * k, 0.6 + p * 4.8 * k, 0, 0, TAU); c.stroke(); }
    if (heil) for (let i = 0; i < 9; i++) { const v = up(t) * 0.5 + i / 9, p = fr(v), w = h1(i, fl(v)) * TAU, d = Math.sqrt(h1(i, fl(v) + 3)) * 0.85; glow(c, h.x + cos(w) * h.rx * d, h.y + sin(w) * h.ry * d - p * 18, 3.4, heil, 0.95 * sin(p * Math.PI)); }
    if (h.st === 'charged') for (let i = 0; i < 4; i++) { const w = rnd() * TAU; bolt(c, h.x + cos(w) * h.rx * 0.85, h.y + sin(w) * h.ry * 0.85, h.x + (rnd() - 0.5) * h.rx, h.y + (rnd() - 0.5) * h.ry); }
    if (h.st === 'steam') for (let i = 0; i < 6; i++) { const p = fr(up(t) * 0.55 + i / 6); mist(c, h.x + sin(i * 2.1 + t) * h.rx * 0.6, h.y - p * 20, 8 + p * 9, 5 + p * 6, '#ffffff', 0.55 * sin(p * Math.PI)); } }); };
  // Flaches am Boden (Pfützen, Feuer, Risse) darf nie über Aufrechtem im Hintergrundbild liegen (Wunsch von Jan): mal(c) zeichnet, wo Geländer, Kakteen … stehen. Diese Stücke werden aus dem Hintergrund
  // ausgeschnitten und nach den Bodeneffekten, aber vor allen Karten noch einmal gemalt. mehr(g, t) = weitere Teile der Arena für K.TEILE
  const vorn = (ID, mal, mehr) => { let B = null, DU = null; const stueck = g => { if (B && B.von === g.bg) return B; const V = g.view, w = g.bg.width, h = g.bg.height, cv = canvas(w, h), c = cv.getContext('2d'); c.save(); c.scale(w / V.w, h / V.h); c.translate(-V.x, -V.y); c.fillStyle = c.strokeStyle = '#000'; c.lineCap = c.lineJoin = 'round'; mal(c); c.restore(); c.globalCompositeOperation = 'source-in'; c.drawImage(g.bg, 0, 0); B = cv; B.von = g.bg; return B; };
    const nacht = g => { const q = stueck(g); if (DU && DU.von === q) return DU; DU = canvas(q.width / 2, q.height / 2); const c = DU.getContext('2d'); c.drawImage(q, 0, 0, DU.width, DU.height); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0a0414'; c.fillRect(0, 0, DU.width, DU.height); DU.von = q; return DU; };
    const teil = (g, c, b, x, y, w, h) => { const V = g.view, k = b.width / V.w, l = b.height / V.h; c.drawImage(b, (x - V.x) * k, (y - V.y) * l, w * k, h * l, x, y, w, h); };
    (K.TEILE = K.TEILE || {})[ID] = (g, t) => [...(g.opts.idle ? [] : [[-1e6, c => { const V = g.view, r = V.x + V.w, u = V.y + V.h, R = [[V.x, 96, 72, 176], [r - 72, 96, 72, 176], [V.x, 272, V.w, u - 272]]; for (const q of R) teil(g, c, stueck(g), ...q);
      if (t < g.darkUntil) { const F = g.focus && t < g.focus.t1 + 0.2; c.save(); c.globalAlpha = max(0, min(F ? 0.7 : 0.55, (g.darkUntil - t) * 1.5)); for (const q of R) teil(g, c, nacht(g), ...q); c.restore(); } }]]), ...(mehr ? mehr(g, t) : [])]; }; // dunkelt eine Attacke die Arena ab, wird der Ausschnitt genauso dunkel
  // Gemeinsame Farben und Körper für Moosbach City, Floßbrunn und die Heißen Quellen
  const FARBE = (() => { const HOLZ=['#3a1c14','#6e3c22','#a86a38','#d8a25c','#ffe0a0'],HOLZD=['#22120e','#42241a','#6c402a','#a06c44','#dcae78'],LAUB=['#0c3424','#1c6838','#48a444','#a0d85c','#f0fcac'],AHORN=['#4c0c18','#98201c','#e04c24','#ff9438','#ffe08c'],STROH=['#4a2c14','#8c5c24','#cc9438','#f4cc68','#fff4b8'],WEISS=['#5c6884','#98a6b8','#d4dade','#f6f4ec','#ffffff'],DUNKEL=['#100a14','#1e1822','#342c38','#54485a','#7c7082'],GLUT=['#ff9c30','#ffc050','#ffe084','#fff4c0','#ffffff'],ROT=['#4c0c18','#98201c','#dc3c30','#ff8468','#ffe0d0'],BLAU=['#0c2458','#1c4c98','#3488d8','#84c8f8','#ecfaff'],GRAS=['#0c4030','#207444','#54ac48','#a4d85c','#f4fcb0'],GELB=['#7c4410','#c88018','#f8bc30','#ffe474','#fffcd0'],PINK=['#6c1448','#c03080','#f86cac','#ffb8d4','#fff4f8']; return { HOLZ, HOLZD, LAUB, AHORN, STROH, WEISS, DUNKEL, GLUT, ROT, BLAU, GRAS, GELB, PINK }; })();
  const BAU = (() => { const PI = Math.PI; // unregelmäßige Steinplatten: [Abstand zur Fuge, Nummer]
    const platten=(x,z,g)=>{const i=fl(x/g),j=fl(z/g);let a=1e9,b=1e9,id=0,pa=0,pb=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const X=(i+u+.5+(h1(i+u,j+v)-.5)*.8)*g,Z=(j+v+.5+(h1(j+v+50,i+u)-.5)*.8)*g,d=hyp(X-x,Z-z);if(d<a){b=a;a=d;id=(i+u)*57+(j+v)}else if(d<b)b=d}return[b-a,id]};
    const busch=(b,r,s,m)=>b.krone([[0,r*.6,0,r],[-r*.75,r*.3,r*.3,r*.68],[r*.8,r*.35,r*.2,r*.72]],s,1.5,2.4,m,.02,m);
    const baum=(b,m,st,s,g=1)=>{b.drehk(0,-1,0,[[0,3.4],[5,2.2],[14,1.7],[20,1.5]],st,0,{n:14,schief:.12});b.krone([[2,26,0,10*g],[-7,21,3,7.4*g],[10,21,3,7.8*g],[1,20,8,7*g],[4,33,-2,6.4*g]],s,1.4,2.9,m,.02,m)};
    const wulst=s=>(a,y)=>1+glatt(cos(a)*1.6+s*5,sin(a)*1.6+y*.13)*.2+glatt(cos(a)*4+s,sin(a)*4+y*.3)*.06;
    const stein=(b,r,h,m,s,v=0)=>b.drehk(0,-1,0,[[0,r],[h*.35,r*1.02],[h*.72,r*.74],[h,0]],m,v,{n:26,wob:wulst(s)});
    // Satteldach, First entlang x: halbe Breite a, halbe Tiefe c, Höhe h, geschwungen
    const dach=(b,y,a,c,h,m,v=0)=>{const N=7,p=(s,i,x)=>{const u=i/N;return[x*(1+u*.05),y+h*(1-u)**1.35+(abs(x)/a)**6*1.6,s*c*u]};for(const s of[1,-1])for(let i=0;i<N;i++)for(let j=0;j<8;j++){const x0=-a+j*a/4,x1=x0+a/4;b.vier(p(s,i,x0),p(s,i,x1),p(s,i+1,x1),p(s,i+1,x0),m,v)}};
    const truhe = (b, h, m, g, st, v = 0) => { b.kiste(0, 6, 0, 12, 6, 8, h, v, 0, 1); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; b.kiste(0, 12 + sin(a) * 6.4, -cos(a) * 7, 12, 1.5, 1.5, h, v + 0.03, 0, 0.4); } for (const x of [-9, 0, 9]) { b.kiste(x, 6, 0, 1.4, 6.4, 8.5, m, 0, 0, 0.3); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; b.kiste(x, 12 + sin(a) * 7.2, -cos(a) * 7.8, 1.4, 1.5, 1.5, m, 0.03, 0, 0.3); } } b.kiste(0, 11, 8.8, 2.6, 3, 0.9, g, 0.02, 0, 0.6); b.kugel(0, 11, 9.8, 0.9, m, -0.1); if (st) b.kiste(3, 15, 7, 7, 0.5, 1, g, 0.2, 0.2); };
    return { truhe, platten, busch, baum, wulst, stein, dach }; })();
  /* K.WELT.bau */ K.WELT = { FARBE, BAU, vorn, pfuetze, szene, ding, Welt, ST, CT, glatt, weich, norm, canvas, fest, neu, schatten };
})(typeof self !== 'undefined' ? self : this);
