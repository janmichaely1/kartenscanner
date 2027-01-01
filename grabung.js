// Event „Expedition ins Unterirdische“: Felswand aufschlagen und Energien und Sonderbonbons ausgraben.
// Oben die Regeln (ohne DOM, in Node testbar), unten die gemalte Wand und die Effekte. Prüfen: node tools/expedition-pruefen.js
// e = run.event: T = Schichten je Feld (0 = offen), I = Funde { k: 'energy' | 'candy' | 'stone' | 'item', t, c: Felder, da }, k = Schläge übrig, max = Schläge am Anfang, w = Werkzeug, bon = Bonbons zu verteilen, ende = 'alles' | 'zu'
(function (root) {
  'use strict';
  const W = 6, H = 6, SCHLAG = 7 /* Jan, 31.12.2026, vorher 5 */, ZWEI = 0.5, BONBONS = 3, STEIN = 0.4, ITEM = 0.1;
  const KOSTEN = { hacke: 1, hammer: 2 };
  const kreuz = i => { const x = i % W, y = i / W | 0, o = []; if (x) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (y) o.push(i - W); if (y < H - 1) o.push(i + W); return o; };
  const ecken = i => { const x = i % W, y = i / W | 0, o = []; for (const a of [-1, 1]) for (const b of [-1, 1]) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) o.push((y + b) * W + x + a); return o; };
  // Spitzhacke: 2 Schichten im Feld, 1 in den 4 Nachbarn. Hammer: 2 Schichten im Kreuz, 1 an den Ecken
  function wirkung(i, w) { const d = { [i]: 2 }; for (const j of kreuz(i)) d[j] = w === 'hammer' ? 2 : 1; if (w === 'hammer') for (const j of ecken(i)) d[j] = 1; return d; }
  const frei = (e, f) => f.c.every(c => e.T[c] <= 0), gesehen = (e, f) => f.c.some(c => e.T[c] <= 0);
  // typen: Energietypen der Funde (1 oder 2), mehr: weitere Funde { k: 'stone', t } oder { k: 'item', t }
  function neu(e, typen, rnd, mehr = [], schlaege = SCHLAG) {
    e.T = Array.from({ length: W * H }, () => 1 + Math.floor(rnd() * 3)); e.I = []; e.k = e.max = schlaege; e.w = 'hacke'; e.bon = 0; const voll = new Set();
    const lege = (f, w, h) => { const L = []; for (let y = 0; y <= H - h; y++) for (let x = 0; x <= W - w; x++) { const c = []; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) c.push((y + b) * W + x + a); if (!c.some(q => voll.has(q))) L.push(c); } if (!L.length) return; const c = L[Math.floor(rnd() * L.length)]; for (const q of c) voll.add(q); e.I.push({ ...f, c }); };
    for (const t of typen) lege({ k: 'energy', t }, 2, 2);
    for (const f of [...mehr, ...Array.from({ length: BONBONS }, () => ({ k: 'candy' }))]) rnd() < 0.5 ? lege(f, 2, 1) : lege(f, 1, 2);
    return e;
  }
  // Ein Schlag. Rückgabe: { ab: [[Feld, Schichten vorher]], funde: [neu freigelegt] } oder null
  function schlag(e, i) {
    if (!e.T || e.ende || !(i >= 0 && i < W * H)) return null;
    if (e.k < KOSTEN[e.w]) e.w = 'hacke';
    const d = wirkung(i, e.w), ab = []; for (const j in d) if (e.T[j] > 0) { ab.push([+j, e.T[j]]); e.T[j] = Math.max(0, e.T[j] - d[j]); }
    if (!ab.length) return null; // alles schon offen: kostet nichts
    e.k -= KOSTEN[e.w]; const funde = e.I.filter(f => !f.da && frei(e, f)); for (const f of funde) { f.da = true; if (f.k === 'candy') e.bon++; }
    if (e.I.every(f => f.da)) e.ende = 'alles'; else if (e.k <= 0) e.ende = 'zu'; else if (e.k < KOSTEN[e.w]) e.w = 'hacke';
    return { ab, funde };
  }
  // Bester Schlag für die KI. Sie kennt nur, was man sieht: angefangene Funde, keine verborgenen
  function rat(e) {
    let b = null; const zeigt = c => e.I.find(f => !f.da && f.c.includes(c) && gesehen(e, f));
    for (const w of ['hacke', 'hammer']) { if (e.k < KOSTEN[w]) continue; for (let i = 0; i < W * H; i++) { const d = wirkung(i, w); let v = 0; for (const j in d) { if (e.T[j] <= 0) continue; const f = zeigt(+j); v += (f ? f.k === 'energy' ? 6 : 4 : 1) * Math.min(e.T[j], d[j]) / e.T[j] * (e.T[j] <= d[j] ? 1.3 : 0.7); } v /= KOSTEN[w]; if (v > 0 && (!b || v > b.v + 1e-9)) b = { i, w, v }; } }
    return b;
  }

  // ---------- Wand malen ----------
  // Höhenkarte aus flachen, gekippten Bruchflächen (Voronoi), von oben links beleuchtet. Jede Schicht hat eigene, kantige Bruchränder, darunter liegt ihr Schatten
  const PX = 480, Z = PX / W, STUFE = 13;
  const hz = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function flaechen(g, s, streck) { // g = Größe der Bruchstücke in px. h: Höhe der gekippten Fläche (-1..1), k: Abstand zur nächsten Kante, id: Zufall je Stück
    const N = PX * PX, h = new Float32Array(N), k = new Float32Array(N), id = new Float32Array(N), nx = Math.ceil(PX / g) + 3, ny = Math.ceil(PX / (g * streck)) + 3, C = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push([i - 1 + 0.1 + hz(i, j, s) * 0.8, j - 1 + 0.1 + hz(i, j, s + 1) * 0.8, (hz(i, j, s + 2) - 0.5) * 2, (hz(i, j, s + 3) - 0.5) * 2, hz(i, j, s + 4)]);
    const cX = Float32Array.from(C, c => c[0]), cY = Float32Array.from(C, c => c[1]);
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const u = x / g, v = y / (g * streck), cx = Math.floor(u), cy = Math.floor(v); let a = 9, b = 9, best = 0;
      for (let j = cy; j <= cy + 2; j++) for (let i = cx; i <= cx + 2; i++) { const m = j * nx + i, p = u - cX[m], q = v - cY[m], d = p * p + q * q; if (d < a) { b = a; a = d; best = m; } else if (d < b) b = d; }
      const n = y * PX + x, c = C[best]; h[n] = (u - c[0]) * c[2] + (v - c[1]) * c[3] + (c[4] - 0.5) * 0.5; k[n] = Math.sqrt(b) - Math.sqrt(a); id[n] = c[4]; }
    return { h, k, id };
  }
  const korn = (x, y, s, q) => { const u = x / q, v = y / q, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return (hz(i, j, s) * (1 - f) + hz(i + 1, j, s) * f) * (1 - g) + (hz(i, j + 1, s) * (1 - f) + hz(i + 1, j + 1, s) * f) * g; };
  // Grundfarbe je Schicht: Lehm, dunkle Erde, Fels. t = Tiefe der Bruchflächen
  const FELS = [null, { c: [176, 128, 80], g: 44, st: 0.62, t: 6.5 }, { c: [126, 88, 62], g: 48, st: 0.7, t: 8.5 }, { c: [112, 122, 138], g: 60, st: 0.85, t: 13 }];
  const FARBE = [null, ['#a37a52', '#6f5033', '#c99d6e'], ['#705844', '#46362a', '#98795c'], ['#68717c', '#3d434b', '#98a2af']];
  let stoff = null;
  function mach() { // einmal je Sitzung: Bruchflächen, Farben und Bruchränder aller Schichten
    const N = PX * PX, H = [], F = [], V = [];
    for (let s = 1; s <= 3; s++) { const q = FELS[s], a = flaechen(q.g, s * 50, q.st), b = flaechen(q.g * 0.34, s * 50 + 20, 1), r = flaechen(19, s * 50 + 30, 1), h = new Float32Array(N), f = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
      for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const n = y * PX + x, riss = a.k[n] < 0.055 && a.id[n] > (s === 1 ? 0.8 : 0.45) ? 1 - a.k[n] / 0.055 : 0, w = korn(x, y, s + 90, 60), z = korn(x, y, s + 91, 2.2);
        h[n] = a.h[n] * q.t + b.h[n] * q.t * 0.07 - riss * 2.6; f[n] = (0.86 + a.id[n] * 0.22 + (w - 0.5) * 0.12) * (1 - riss * 0.5);
        if (s === 1) f[n] *= 0.93 + 0.13 * Math.sin((y + (w - 0.5) * 60) * 0.16); // Schichtlinien im Lehm
        vx[n] = (r.id[n] - 0.5) * 17 + r.h[n] * 7 + (korn(x, y, s + 70, 38) - 0.5) * 16; vy[n] = (r.id[n] * 7 % 1 - 0.5) * 17 + r.h[n] * 7 + (korn(x, y, s + 71, 38) - 0.5) * 16; }
      H[s] = h; F[s] = f; V[s] = [vx, vy]; }
    return stoff = { H, F, V };
  }
  const weich = (src, w, h, r) => { const t = new Float32Array(w * h), o = new Float32Array(w * h), m = 2 * r + 1; // Kasten-Unschärfe: macht aus Stufen steile Bruchkanten
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[y * w + x] = s / m; s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / m; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } } return o; };
  // nur: diese Felder haben sich geändert, dann wird nur ihr Umkreis neu gemalt
  function male(cv, e, nur) {
    const { H: HH, F, V } = stoff || mach(); if (cv.width !== PX) { cv.width = cv.height = PX; nur = null; }
    let x0 = 0, y0 = 0, x1 = PX, y1 = PX; if (nur && nur.length) { const X = nur.map(i => i % W), Y = nur.map(i => i / W | 0), r = 44; x0 = Math.max(0, Math.min(...X) * Z - r | 0); x1 = Math.min(PX, (Math.max(...X) + 1) * Z + r | 0); y0 = Math.max(0, Math.min(...Y) * Z - r | 0); y1 = Math.min(PX, (Math.max(...Y) + 1) * Z + r | 0); }
    const P = 26, a0 = Math.max(0, x0 - P), b0 = Math.max(0, y0 - P), a1 = Math.min(PX, x1 + P), b1 = Math.min(PX, y1 + P), w = a1 - a0, h = b1 - b0, ho = new Float32Array(w * h), top = new Uint8Array(w * h); // P: Rand für Schatten und Kanten
    for (let s = 1; s <= 3; s++) { const m = new Float32Array(w * h), [vx, vy] = V[s]; let da = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = (y + b0) * PX + x + a0, tx = Math.min(W - 1, Math.max(0, (x + a0 + vx[n]) / Z | 0)), ty = Math.min(H - 1, Math.max(0, (y + b0 + vy[n]) / Z | 0)); if (e.T[ty * W + tx] >= s && (s < 2 || top[y * w + x] >= s - 1)) { m[y * w + x] = 1; top[y * w + x] = s; da = 1; } }
      if (!da) break; const q = weich(m, w, h, 2); for (let i = 0; i < w * h; i++) ho[i] += q[i] * STUFE; }
    for (let i = 0, y = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (top[i]) ho[i] += HH[top[i]][(y + b0) * PX + x + a0];
    const bw = x1 - x0, bh = y1 - y0, B = new ImageData(bw, bh), D = B.data;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y - b0) * w + x - a0, t = top[i], o = ((y - y0) * bw + x - x0) * 4, z = ho[i];
      let sch = 0; for (let k = 2; k <= 22; k += 4) { const X = x - a0 - k, Y = y - b0 - k; if (X < 0 || Y < 0) break; const d = ho[Y * w + X] - z - k * 0.62; if (d > sch) sch = d; } sch = Math.min(1, sch / 7); // Schlagschatten von oben links
      if (!t) { D[o + 3] = 40 + sch * 185; continue; }
      const l = x > a0 ? ho[i - 1] : z, r = x < a1 - 1 ? ho[i + 1] : z, u = y > b0 ? ho[i - w] : z, d = y < b1 - 1 ? ho[i + w] : z, nx = (l - r) * 0.5, ny = (u - d) * 0.5, q = 1 / Math.sqrt(nx * nx + ny * ny + 1), li = Math.max(0, (nx * -0.52 + ny * -0.6 + 0.61) * q), gl = Math.pow(Math.max(0, (nx * -0.3 + ny * -0.36 + 0.88) * q), 24);
      const vx = x / PX - 0.5, vy = y / PX - 0.42, la = 1.17 - (vx * vx + vy * vy) * 1.15, sl = li * 5 + 0.5, st = Math.floor(sl), lt = (st + Math.min(1, (sl - st) * 5) - 1) / 5, v = F[t][y * PX + x] * (0.36 + lt * 1.22) * (1 - sch * 0.55) * la, c = FELS[t].c, g = t === 3 ? gl * 14 * (1 - sch) : 0; // Lampenlicht in der Mitte
      D[o] = c[0] * v + g; D[o + 1] = c[1] * v * 0.985 + g; D[o + 2] = c[2] * v * 0.96 + g * 1.1; D[o + 3] = 255; }
    cv.getContext('2d').putImageData(B, x0, y0);
  }

  // ---------- Splitter und Einsturz ----------
  let lauf = 0;
  function brocken(g, p) { // Stein mit unregelmäßigen Kanten; das Licht kommt immer von oben links, auch wenn er sich dreht
    const n = p.r < 5 ? 5 : 7, E = p.E || (p.E = Array.from({ length: n }, (_, i) => [(i + 0.15 + Math.random() * 0.7) / n * 6.283, 0.68 + Math.random() * 0.42])), Q = E.map(([a, l]) => [p.x + Math.cos(a + p.a) * l * p.r, p.y + Math.sin(a + p.a) * l * p.r]);
    const m = [p.x - p.r * 0.14, p.y - p.r * 0.18]; g.fillStyle = p.f; g.beginPath(); Q.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); if (p.r < 4) return;
    for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], w = Math.atan2((a[1] + b[1]) / 2 - p.y, (a[0] + b[0]) / 2 - p.x), l = Math.cos(w + 2.25); g.fillStyle = l > 0 ? 'rgba(255,232,200,' + l * 0.26 + ')' : 'rgba(0,0,0,' + -l * 0.5 + ')'; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath(); g.fill(); }
  }
  function boden(cv) { // Höhlenboden hinter der Wand, einmal gemalt
    const { H: HH, F } = stoff || mach(); cv.width = cv.height = PX; const h = HH[2], f = F[2], B = new ImageData(PX, PX), D = B.data;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const i = y * PX + x, nx = ((x ? h[i - 1] : h[i]) - (x < PX - 1 ? h[i + 1] : h[i])) * 0.4, ny = ((y ? h[i - PX] : h[i]) - (y < PX - 1 ? h[i + PX] : h[i])) * 0.4, l = Math.max(0, (nx * -0.52 + ny * -0.6 + 0.61) / Math.sqrt(nx * nx + ny * ny + 1)), v = f[i] * (0.2 + l * 0.62) * (1.05 - Math.hypot(x / PX - 0.45, y / PX - 0.4) * 0.5), o = i * 4; D[o] = 122 * v; D[o + 1] = 92 * v; D[o + 2] = 70 * v; D[o + 3] = 255; }
    cv.getContext('2d').putImageData(B, 0, 0);
  }
  function splitter(cv, ab, w, zu) { // zu: die ganze Wand stürzt ein. Gibt die Dauer in ms zurück
    const id = ++lauf, S = cv.width, g = cv.getContext('2d'), Z = S / W, u = S / 360, P = [], z = Math.random;
    for (const [i, t] of ab) for (let n = 0; n < (w === 'hammer' ? 5 : 7); n++) P.push({ x: (i % W + z()) * Z, y: ((i / W | 0) + z()) * Z, vx: (z() - 0.5) * 260 * u, vy: (-60 - z() * 210) * u, r: (2 + z() * (t === 3 ? 7 : 4.5)) * u, a: z() * 6, va: (z() - 0.5) * 14, f: FARBE[Math.min(3, t)][n % 3], t: 0 });
    for (const [i] of ab.slice(0, 5)) for (let n = 0; n < 2; n++) P.push({ staub: 1, x: (i % W + z()) * Z, y: ((i / W | 0) + z()) * Z, vx: (z() - 0.5) * 40 * u, vy: -24 * u, r: (12 + z() * 16) * u, t: 0 });
    if (zu) for (let n = 0; n < 190; n++) P.push({ x: z() * S, y: -z() * S * 1.1 - 20 * u, vx: (z() - 0.5) * 30 * u, vy: 120 * u, r: (7 + z() * z() * 27) * u, a: z() * 6, va: (z() - 0.5) * 5, k: [z(), z(), z()], f: FARBE[1 + n % 3][n % 2], t: 0, zu: S * (0.12 + 0.93 * z()) });
    let vor = performance.now(); const dauer = zu ? 1500 : 750, t0 = vor;
    const bild = now => {
      if (id !== lauf || !cv.isConnected) return; const dt = Math.min(0.04, (now - vor) / 1000); vor = now; g.clearRect(0, 0, S, S);
      for (const p of P) { p.t += dt; p.x += p.vx * dt; if (p.staub) { p.y += p.vy * dt; const a = Math.max(0, 0.34 - p.t * 0.5), r = p.r * (1.3 + p.t * 2.6), v = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); v.addColorStop(0, 'rgba(206,184,156,' + a + ')'); v.addColorStop(1, 'rgba(206,184,156,0)'); g.fillStyle = v; g.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); continue; }
        p.vy += 900 * u * dt; p.y += p.vy * dt; if (p.zu && p.y > p.zu) { p.y = p.zu; p.vy *= -0.18; p.vx *= 0.5; p.va *= 0.4; } p.a += p.va * dt;
        brocken(g, p); }
      if (now - t0 < dauer) requestAnimationFrame(bild); else if (!zu) g.clearRect(0, 0, S, S);
    };
    requestAnimationFrame(bild); return dauer;
  }
  const api = { W, H, SCHLAG, ZWEI, STEIN, ITEM, BONBONS, KOSTEN, wirkung, neu, schlag, rat, gesehen, male, boden, splitter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Grabung = api;
})(typeof self !== 'undefined' ? self : this);
