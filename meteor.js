/* Meteoritenschauer (Event für Hoenn, Jan, 31.12.2026): Nacht über Moosbach City, Sternschnuppen fallen, man fängt sie durch Antippen.
   Regeln (auch in Node): plan = Flugplan der Sterne in Anteilen der Bildfläche. Kommt Jirachi (j), fliegt es als letzter, heller Stern vorbei.
   Meteor.spiel(el, o) malt und spielt im Element el, o.ende(gefangen, jirachi) am Schluss. Rückgabe: Funktion zum Abbrechen */
(function (root) {
  'use strict';
  const N = 20, JE = 6, MAX = 3, FALL = 10.6; // 20 Sterne in gut 10 s, je 6 gefangene geben 1 Sonderbonbon, höchstens 3
  const bonbons = n => Math.min(MAX, Math.floor(n / JE));
  function plan(rnd, j) {
    const L = []; let seite = rnd() < 0.5 ? 0 : 1, vor = 0.5;
    for (let i = 0; i < N; i++) {
      let x = 0.1 + 0.8 * rnd(); if (Math.abs(x - vor) < 0.2) x = x < 0.5 ? x + 0.36 : x - 0.36; vor = x; // nie zwei fast am selben Ort hintereinander
      if (i % 5 === 4) seite = 1 - seite; const weit = (0.16 + 0.2 * rnd()) * (seite ? 1 : -1), g = 0.75 + 0.5 * rnd();
      const klemm = v => Math.max(0.08, Math.min(0.92, v));
      L.push({ t: 0.5 + i * FALL / N + rnd() * 0.3, d: 1.75 + 0.75 * rnd() + (1.25 - g) * -0.5, x0: klemm(x - weit), y0: 0.13 + 0.1 * rnd(), x1: klemm(x + weit), y1: 0.66 + 0.1 * rnd(), g });
    }
    const ende = Math.max(...L.map(s => s.t + s.d));
    if (j) { const r = rnd() < 0.5; L.push({ j: 1, t: ende + 0.5, d: 2.7, x0: r ? 0.94 : 0.06, y0: 0.2, x1: r ? 0.12 : 0.88, y1: 0.6, g: 1.9 }); }
    return L;
  }
  const lage = (s, q) => { const e = q * (0.75 + 0.25 * q); return { x: s.x0 + (s.x1 - s.x0) * q, y: s.y0 + (s.y1 - s.y0) * (s.j ? q + 0.1 * Math.sin(q * Math.PI) * -1 : e) }; };
  const api = { N, JE, MAX, bonbons, plan, lage };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  const TAU = Math.PI * 2, blatt = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function zufall(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Stern mit runden Spitzen
  function sternPfad(g, r, spitz = 0.5) {
    const P = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * spitz : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = P[i], b = P[(i + 1) % 10], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) { const z = P[9]; g.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); } g.arcTo(a[0], a[1], m[0], m[1], r * (i % 2 ? 0.1 : 0.17)); g.lineTo(m[0], m[1]); } g.closePath();
  }
  function schein(r, f) { const c = blatt(r * 2, r * 2), g = c.getContext('2d'), v = g.createRadialGradient(r, r, 0, r, r, r); for (const [o, k] of f) v.addColorStop(o, k); g.fillStyle = v; g.fillRect(0, 0, r * 2, r * 2); return c; }
  function sternBild(r, F) { // Körper des Sterns: Verlauf, Glanz oben links, dunkler Rand
    const c = blatt(r * 2.6, r * 2.6), g = c.getContext('2d'); g.translate(r * 1.3, r * 1.3); sternPfad(g, r);
    const v = g.createLinearGradient(-r * 0.5, -r, r * 0.4, r); v.addColorStop(0, F[0]); v.addColorStop(0.5, F[1]); v.addColorStop(1, F[2]);
    g.shadowColor = F[1]; g.shadowBlur = r * 0.35; g.fillStyle = v; g.fill(); g.shadowBlur = 0; g.lineWidth = r * 0.07; g.strokeStyle = F[3]; g.stroke();
    g.save(); g.clip(); g.globalAlpha = 0.75; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-r * 0.2, -r * 0.3, r * 0.3, r * 0.15, -0.7, 0, TAU); g.fill(); g.restore(); return c;
  }

  // Kulisse: Himmel, Milchstraße, Meer und die Insel mit Rakete und Raumfahrtzentrum. Einmal gemalt
  function kulisse(W, H, D) {
    const c = blatt(W * D, H * D), g = c.getContext('2d'), z = zufall(385), M = Math.min(W, H); g.scale(D, D);
    const hz = H * 0.8; let v = g.createLinearGradient(0, 0, 0, hz);
    for (const [o, f] of [[0, '#050720'], [0.35, '#101447'], [0.62, '#2a2470'], [0.82, '#5b3a8c'], [0.95, '#a3568f'], [1, '#d98a8e']]) v.addColorStop(o, f); g.fillStyle = v; g.fillRect(0, 0, W, hz + 1);
    { // Milchstraße: viele weiche Flecken entlang eines schrägen Bandes, in klein gemalt
      const q = 3, k = blatt(W / q, hz / q), m = k.getContext('2d'); m.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 240; i++) { const u = z(), b = (z() + z() + z() - 1.5) * 0.24, x = (u * 1.3 - 0.15) * W, y = (0.62 - u * 0.62 + b) * hz, r = (0.03 + 0.11 * z()) * M, a = 0.09 * (1 - Math.abs(b) * 2.4), f = z() < 0.5 ? '150,140,255' : z() < 0.5 ? '255,150,215' : '110,205,255', w = m.createRadialGradient(x / q, y / q, 0, x / q, y / q, r / q); w.addColorStop(0, 'rgba(' + f + ',' + a + ')'); w.addColorStop(1, 'rgba(' + f + ',0)'); m.fillStyle = w; m.fillRect((x - r) / q, (y - r) / q, r * 2 / q, r * 2 / q); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, W, hz);
      for (let i = 0; i < 900; i++) { const u = z(), b = (z() + z() + z() - 1.5) * 0.2, x = (u * 1.3 - 0.15) * W, y = (0.62 - u * 0.62 + b) * hz; if (y < 0) continue; g.fillStyle = 'rgba(225,225,255,' + (0.15 + 0.4 * z()) + ')'; const s = 0.35 + 0.45 * z(); g.fillRect(x, y, s, s); }
      for (let i = 0; i < 170; i++) { const x = z() * W, y = z() * z() * hz * 0.95, r = 0.4 + z() * z() * 1.1; g.globalAlpha = (0.35 + 0.6 * z()) * (1 - y / hz * 0.7); g.fillStyle = ['#ffffff', '#cfe0ff', '#ffe9c4'][i % 3]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.restore(); }
    // Meer mit Lichtstreifen
    v = g.createLinearGradient(0, hz, 0, H); v.addColorStop(0, '#9a5c8c'); v.addColorStop(0.12, '#4c3a7c'); v.addColorStop(0.5, '#1a1c50'); v.addColorStop(1, '#080a26'); g.fillStyle = v; g.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 230; i++) { const q = z() * z(), y = hz + 1 + q * (H - hz), w = (6 + 46 * z()) * (0.4 + q * 1.8); g.fillStyle = 'rgba(' + (z() < 0.4 ? '255,190,205,' : '150,170,255,') + (0.05 + 0.16 * z() * (1 - q * 0.6)) + ')'; g.beginPath(); g.ellipse(z() * W, y, w / 2, 0.5 + q * 1.1, 0, 0, TAU); g.fill(); }
    // Insel: Klippen in Lagen, Gras obenauf. e = Maßeinheit
    const e = Math.min(W / 100, H / 130), X = W / 2, Y = hz + 7 * e, lx = a => X + a * e, ly = a => Y - a * e, rand = (a, s) => 1.3 * Math.sin(a * 0.31 + s) + 0.8 * Math.sin(a * 0.83 + s * 2.1);
    const breit = Math.min(47, W / e / 2 - 4), form = (B, o, u, s) => { g.beginPath(); for (let a = -B; a <= B; a += 1) { const k = 1 - Math.pow(Math.abs(a) / B, 4); g.lineTo(lx(a), ly(o * k + rand(a, s) * 0.35 * k)); } for (let a = B; a >= -B; a -= 1) { const k = Math.sqrt(1 - Math.pow(a / B, 2)); g.lineTo(lx(a), ly(-u * k + rand(a, s + 3) * 0.5 * k)); } g.closePath(); };
    { const w = g.createLinearGradient(0, ly(-3), 0, ly(-20)); w.addColorStop(0, 'rgba(10,8,34,.8)'); w.addColorStop(1, 'rgba(10,8,34,0)'); g.fillStyle = w; for (let y = -3; y > -20; y -= 0.9) { const b = breit * (0.98 + (y + 3) * 0.018) + rand(y * 7, 2) * 1.5; g.fillRect(lx(-b), ly(y), b * 2 * e, 0.62 * e); } // Spiegelung der Insel im Wasser
      g.fillStyle = '#ffcf8a'; for (const x of [0, -26, -9, 12]) for (let y = -6; y > -20; y -= 1.3) { const b = (1.8 + 2 * z()) * (1 + (y + 6) * 0.05); g.globalAlpha = 0.34 * (1 + (y + 6) / 15); g.fillRect(lx(x - b / 2 + z() - 0.5), ly(y), b * e, 0.4 * e); } g.globalAlpha = 1; }
    const ufer = a => -4.2 * Math.sqrt(Math.max(0, 1 - Math.pow(a / breit, 2))); // Wasserlinie
    form(breit, 5, 4.2, 1); v = g.createLinearGradient(0, ly(5), 0, ly(-11)); v.addColorStop(0, '#5a4470'); v.addColorStop(0.45, '#3a2c56'); v.addColorStop(1, '#171433'); g.fillStyle = v; g.fill();
    g.save(); g.clip(); for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? 'rgba(190,140,190,.24)' : 'rgba(10,8,34,.4)'; g.lineWidth = 0.55 * e; g.beginPath(); for (let a = -breit; a <= breit; a += 1.5) g.lineTo(lx(a), ly(3.4 - i * 1.05 * Math.sqrt(1 - Math.pow(a / breit, 2)) + rand(a, i * 1.7) * 0.35)); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = (z() * 2 - 1) * breit; g.strokeStyle = 'rgba(10,8,30,.35)'; g.lineWidth = (0.2 + 0.4 * z()) * e; g.beginPath(); g.moveTo(lx(a), ly(3)); g.lineTo(lx(a + z() * 2 - 1), ly(-1 - 3 * z())); g.stroke(); } g.restore();
    for (const [d, w, f] of [[0, 0.7, 'rgba(235,225,255,.75)'], [-1.3, 0.35, 'rgba(200,190,255,.4)']]) { g.strokeStyle = f; g.lineWidth = w * e; g.beginPath(); for (let a = -breit; a <= breit; a++) g.lineTo(lx(a * (1 - d * 0.012)), ly(ufer(a) + d + rand(a, 4) * 0.4)); g.stroke(); } // Gischt
    form(breit, 7, -2.2, 1); v = g.createLinearGradient(0, ly(7), 0, ly(1)); v.addColorStop(0, '#4f8a72'); v.addColorStop(1, '#1d4350'); g.fillStyle = v; g.fill();
    g.strokeStyle = 'rgba(200,255,220,.32)'; g.lineWidth = 0.3 * e; g.beginPath(); for (let a = -breit + 2; a <= breit - 2; a++) { const k = 1 - Math.pow(Math.abs(a) / breit, 4); g.lineTo(lx(a), ly(7 * k + rand(a, 1) * 0.35 * k)); } g.stroke();
    const kasten = (x, y, w, h, f, d) => { const q = g.createLinearGradient(lx(x), 0, lx(x + w), 0); q.addColorStop(0, f); q.addColorStop(1, d); g.fillStyle = q; g.fillRect(lx(x), ly(y + h), w * e, h * e); };
    const licht = (x, y, r, f, a = 0.5) => { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(lx(x), ly(y), 0, lx(x), ly(y), r * e); q.addColorStop(0, 'rgba(' + f + ',' + a + ')'); q.addColorStop(1, 'rgba(' + f + ',0)'); g.fillStyle = q; g.fillRect(lx(x - r), ly(y + r), r * 2 * e, r * 2 * e); g.restore(); };
    // Raumfahrtzentrum mit Kuppel und hellen Fenstern
    kasten(-37, 5, 23, 7.5, '#8d8cc0', '#565388'); kasten(-38, 12.2, 25, 1.3, '#c3c0e6', '#8480b4');
    g.save(); g.beginPath(); g.arc(lx(-30), ly(13.4), 4.4 * e, Math.PI, 0); v = g.createRadialGradient(lx(-31.6), ly(16.4), 0, lx(-30), ly(13.4), 5 * e); v.addColorStop(0, '#d9f2ff'); v.addColorStop(0.35, '#6fa8ee'); v.addColorStop(1, '#2c3f98'); g.fillStyle = v; g.fill(); g.restore();
    for (let i = 0; i < 6; i++) { g.fillStyle = i === 3 ? '#3d4a86' : '#ffd98a'; g.fillRect(lx(-35.4 + i * 3.5), ly(10.6), 2.3 * e, 2.2 * e); } g.fillStyle = '#2a2550'; g.fillRect(lx(-18.6), ly(8), 2.4 * e, 3 * e); licht(-26, 9, 15, '255,200,110', 0.3);
    // Schüssel
    kasten(26, 5, 1.4, 5, '#9a98c8', '#5a588c'); g.save(); g.translate(lx(26.8), ly(12.6)); g.rotate(-0.65); v = g.createLinearGradient(-5 * e, 0, 5 * e, 0); v.addColorStop(0, '#f1f0ff'); v.addColorStop(1, '#8d8bc4'); g.fillStyle = v; g.beginPath(); g.ellipse(0, 0, 5.2 * e, 2.6 * e, 0, 0, TAU); g.fill(); g.fillStyle = '#6a68a4'; g.beginPath(); g.ellipse(0, -0.5 * e, 4.4 * e, 1.8 * e, 0, 0, TAU); g.fill(); g.strokeStyle = '#d9d8f4'; g.lineWidth = 0.4 * e; g.beginPath(); g.moveTo(-3 * e, 0); g.lineTo(0, -4.6 * e); g.lineTo(3 * e, 0); g.stroke(); g.fillStyle = '#ff6a5a'; g.beginPath(); g.arc(0, -4.8 * e, 0.8 * e, 0, TAU); g.fill(); g.restore();
    // Startrampe, Turm und Rakete
    kasten(-9, 5.6, 21, 2, '#a9a6cc', '#5e5b90'); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#3a3560' : '#ffcf4a'; g.fillRect(lx(-9 + i * 3.5), ly(6.5), 3.5 * e, 0.9 * e); }
    g.strokeStyle = '#d2545a'; g.lineWidth = 0.65 * e; g.beginPath(); for (const x of [8, 11.4]) { g.moveTo(lx(x), ly(7.4)); g.lineTo(lx(x), ly(33)); } for (let i = 0; i < 8; i++) { const y = 7.4 + i * 3.2; g.moveTo(lx(8), ly(y)); g.lineTo(lx(11.4), ly(y + 3.2)); g.moveTo(lx(8), ly(y + 3.2)); g.lineTo(lx(11.4), ly(y + 3.2)); } for (const y of [18, 26]) { g.moveTo(lx(8), ly(y)); g.lineTo(lx(3.6), ly(y)); } g.stroke();
    const flosse = s => { g.fillStyle = s > 0 ? '#8e2f4c' : '#e0505a'; g.beginPath(); g.moveTo(lx(s * 3.2), ly(17)); g.quadraticCurveTo(lx(s * 7.6), ly(14), lx(s * 7.4), ly(7.6)); g.lineTo(lx(s * 5.4), ly(7.6)); g.quadraticCurveTo(lx(s * 4.8), ly(10.6), lx(s * 2.6), ly(11.4)); g.closePath(); g.fill(); }; flosse(-1); flosse(1);
    const rumpf = () => { g.beginPath(); g.moveTo(lx(0), ly(36)); g.bezierCurveTo(lx(6.4), ly(30), lx(6), ly(17), lx(3), ly(10)); g.lineTo(lx(-3), ly(10)); g.bezierCurveTo(lx(-6), ly(17), lx(-6.4), ly(30), lx(0), ly(36)); g.closePath(); };
    v = g.createLinearGradient(lx(-5), 0, lx(5), 0); v.addColorStop(0, '#fff8ff'); v.addColorStop(0.45, '#cfcbef'); v.addColorStop(1, '#6a66a2'); rumpf(); g.fillStyle = v; g.fill(); g.save(); rumpf(); g.clip(); v = g.createLinearGradient(lx(-5), 0, lx(5), 0); v.addColorStop(0, '#ff6a66'); v.addColorStop(1, '#8a2a4a'); g.fillStyle = v; g.fillRect(lx(-7), ly(37), 14 * e, 6.4 * e); g.fillRect(lx(-7), ly(14), 14 * e, 1.6 * e); g.restore();
    g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(lx(0), ly(24.5), 2.1 * e, 0, TAU); g.fill(); g.fillStyle = '#4f9cf0'; g.beginPath(); g.arc(lx(0), ly(24.5), 1.45 * e, 0, TAU); g.fill(); g.fillStyle = '#d9f0ff'; g.beginPath(); g.arc(lx(-0.45), ly(25), 0.45 * e, 0, TAU); g.fill(); g.fillStyle = '#2c2850'; g.fillRect(lx(-2.2), ly(10), 4.4 * e, 2.2 * e);
    licht(0, 10, 17, '255,190,120', 0.34); for (const x of [-9, 12]) { licht(x, 8.2, 4, '255,230,170', 0.8); }
    // Büsche am Rand
    for (const [x, r] of [[-43, 2.6], [-40, 3.4], [-12.4, 2], [17, 2.2], [20, 3], [33, 3.2], [37, 4], [41, 2.8]]) { if (Math.abs(x) + r > breit) continue; const y = 5.4 * (1 - Math.pow(Math.abs(x) / breit, 4)) + 1; v = g.createRadialGradient(lx(x - r * 0.4), ly(y + r * 1.2), 0, lx(x), ly(y + r * 0.6), r * 1.5 * e); v.addColorStop(0, '#5f9c86'); v.addColorStop(1, '#173648'); g.fillStyle = v; g.beginPath(); for (const [a, b, q] of [[-0.6, 0.4, 0.62], [0, 0.85, 0.72], [0.62, 0.4, 0.6], [0, 0.3, 0.7]]) { g.moveTo(lx(x + a * r + q * r), ly(y + b * r)); g.arc(lx(x + a * r), ly(y + b * r), q * r * e, 0, TAU); } g.fill(); }
    return { c, blink: [lx(9.7), ly(34)], hz };
  }

  function spiel(el, o) {
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), Z = Math.random, D = Math.min(2, root.devicePixelRatio || 1), W = el.clientWidth, H = el.clientHeight, M = Math.min(W, H, 560), R = M * 0.052;
    cv.width = Math.round(W * D); cv.height = Math.round(H * D); const K = kulisse(W, H, D), S = o.plan.map((s, i) => ({ ...s, i, r: R * (s.j ? 1.5 : 0.72 + 0.4 * (s.g - 0.75)), ki: o.ki && (s.j || Z() < 0.8) ? 0.35 + 0.35 * Z() : 0, dreh: Z() * TAU }));
    const GELB = sternBild(R * D * 1.6, ['#fffbe0', '#ffd84a', '#f59a2c', '#fff3b8']), JST = sternBild(R * D * 2.2, ['#fffef2', '#ffe25e', '#ffb02e', '#ffffff']), HOF = schein(128, [[0, 'rgba(255,244,190,.95)'], [0.18, 'rgba(255,214,110,.55)'], [0.5, 'rgba(255,170,90,.16)'], [1, 'rgba(255,150,90,0)']]), KALT = schein(64, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(180,215,255,.6)'], [1, 'rgba(120,160,255,0)']]);
    const P = [], RI = [], FL = [], fern = Array.from({ length: 26 }, () => ({ x: Z(), y: Z() * 0.55, p: Z() * TAU, s: 0.6 + Z() })), H1 = el.querySelector('.mtN'), H2 = el.querySelector('.mtZeit i'), B = [...el.querySelectorAll('.mtB>*')], ziel = () => { const a = el.getBoundingClientRect(), b = H1.getBoundingClientRect(); return [b.left + b.width / 2 - a.left, b.top + b.height / 2 - a.top]; };
    let t = 0, vor = 0, n = 0, jira = false, aus = false, hell = 0, schluss = Math.max(...S.map(s => s.t + s.d)) + 0.7, hin = 0; const lang = Math.max(...S.filter(s => !s.j).map(s => s.t + s.d)); let nach = 0.6;
    const wo = (s, q) => { const p = lage(s, o.ruhig ? 0.35 + s.i * 7 % 5 * 0.08 : q); return [p.x * W, p.y * H]; }; // ruhig („Bewegung reduzieren“): Der Stern leuchtet an einem Ort auf und verglüht dort
    function funken(x, y, k, m) { for (let i = 0; i < k; i++) { const a = Z() * TAU, v = (0.25 + Z()) * M * m; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - M * 0.12, t: 0, d: 0.45 + Z() * 0.5, r: (0.12 + 0.26 * Z()) * R, w: Z() < 0.3 }); } }
    function fang(s) {
      const [x, y] = wo(s, s.q); s.weg = true; RI.push({ x, y, t: 0, r: s.r }); navigator.vibrate?.(s.j ? [30, 40, 90] : 12);
      if (s.j) { jira = true; hell = 0.001; hin = 1; el.style.setProperty('--jx', x + 'px'); el.style.setProperty('--jy', y + 'px'); funken(x, y, o.ruhig ? 12 : 70, 1.1); nach = 1.25; schluss = t + nach; return; }
      n++; funken(x, y, o.ruhig ? 5 : 16, 0.55); FL.push({ x, y, t: 0, n }); const voll = B[n / JE - 1]; if (voll) setTimeout(() => voll.classList.add('da'), 330);
    }
    const tipp = e => { if (aus || !e.isPrimary && e.pointerType === 'mouse') return; e.preventDefault(); const b = el.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height; let best = null, bd = 1e9; // großzügig: auch knapp daneben und kurz hinter dem Stern zählt
      for (const s of S) if (s.q > 0 && s.q < 1 && !s.weg) { const [a, c] = wo(s, s.q), [p, q] = wo(s, Math.max(0, s.q - 0.07)), d = Math.min(Math.hypot(x - a, y - c), Math.hypot(x - p, y - q)) - s.r; if (d < Math.max(30, R * 1.35) && d < bd) { bd = d; best = s; } }
      if (best) fang(best); else RI.push({ x, y, t: 0, r: R * 0.35, leer: true }); };
    el.addEventListener('pointerdown', tipp);
    const zu = () => { if (aus) return; aus = true; el.removeEventListener('pointerdown', tipp); };
    function schweif(s, x, y, q, a) {
      if (o.ruhig) return; const [bx, by] = wo(s, Math.max(0, q - (s.j ? 0.2 : 0.17))), dx = x - bx, dy = y - by, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, zug = (br, f, sch) => { const cx = (x + bx) / 2 + nx * sch, cy = (y + by) / 2 + ny * sch, v = g.createLinearGradient(x, y, bx, by); v.addColorStop(0, f[0]); v.addColorStop(0.35, f[1]); v.addColorStop(1, f[2]); g.fillStyle = v; g.beginPath(); g.moveTo(x + nx * br, y + ny * br); g.quadraticCurveTo(cx + nx * br * 0.6, cy + ny * br * 0.6, bx, by); g.quadraticCurveTo(cx - nx * br * 0.6, cy - ny * br * 0.6, x - nx * br, y - ny * br); g.closePath(); g.fill(); };
      g.globalAlpha = a; const w = s.r * 0.52; if (s.j) { for (const k of [-1, 1]) zug(w * 0.5, ['rgba(255,220,90,.95)', 'rgba(255,180,60,.6)', 'rgba(255,140,90,0)'], k * (w * 1.6 + Math.sin(t * 7 + k) * w * 0.9)); zug(w * 0.9, ['rgba(190,255,240,.7)', 'rgba(90,220,220,.35)', 'rgba(90,160,255,0)'], 0); return; }
      zug(w, ['rgba(255,226,130,.85)', 'rgba(255,150,120,.4)', 'rgba(150,110,255,0)'], 0); zug(w * 0.4, ['rgba(255,255,255,.95)', 'rgba(255,240,200,.5)', 'rgba(255,220,200,0)'], 0);
    }
    function bild(now) {
      if (aus) return; if (!el.isConnected || !el.offsetParent) { zu(); o.weg?.(); return; }
      const dt = Math.min(0.05, vor ? (now - vor) / 1000 : 0); vor = now; t += dt;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(K.c, 0, 0); g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'lighter';
      for (const f of fern) { const a = Math.max(0, Math.sin(t * f.s * 1.6 + f.p)); if (a < 0.05) continue; const r = 5 * a; g.globalAlpha = a * 0.8; g.drawImage(KALT, f.x * W - r, f.y * H - r, r * 2, r * 2); }
      { const a = 0.5 + 0.5 * Math.sin(t * 3.2), r = 12 + 6 * a; g.globalAlpha = 0.25 + 0.75 * a * a; g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(K.blink[0], K.blink[1], 1.8, 0, TAU); g.fill(); g.globalAlpha *= 0.6; g.drawImage(HOF, K.blink[0] - r, K.blink[1] - r, r * 2, r * 2); }
      for (const s of S) {
        s.q = (t - s.t) / s.d; if (s.q <= 0 || s.weg) continue; if (s.q >= 1) { if (!s.weg) { s.weg = true; const [x, y] = wo(s, 1); if (!o.ruhig) funken(x, y, 5, 0.18); } continue; }
        if (s.ki && s.q > s.ki) { fang(s); continue; }
        const [x, y] = wo(s, s.q), a = Math.min(1, s.q * 7, (1 - s.q) * 6), r = s.r * (0.8 + 0.2 * Math.min(1, s.q * 5)); g.globalCompositeOperation = 'lighter'; schweif(s, x, y, s.q, a);
        // Spiegelung auf dem Meer
        { const h = (K.hz - y) / K.hz, b = r * 5; if (h < 0.5) { g.globalAlpha = a * 0.3 * (1 - h * 2); g.drawImage(HOF, x - b, K.hz + 6 - b * 0.12, b * 2, b * 0.5); } }
        const h = r * (s.j ? 5.2 : 3.6) * (1 + 0.07 * Math.sin(t * 11 + s.i)); g.globalAlpha = a * 0.9; g.drawImage(HOF, x - h, y - h, h * 2, h * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a;
        g.save(); g.translate(x, y); g.rotate(s.j ? Math.sin(t * 5) * 0.16 : s.dreh + (o.ruhig ? 0 : t * (s.i % 2 ? 2.4 : -2.4))); const q = r * 1.3; g.drawImage(s.j ? JST : GELB, -q, -q, q * 2, q * 2);
        if (s.j) for (const w of [-Math.PI / 2, -Math.PI / 2 - TAU / 5, -Math.PI / 2 + TAU / 5]) { g.save(); g.rotate(w + Math.PI / 2); g.translate(0, -r * 0.82); g.fillStyle = '#35c9b4'; g.strokeStyle = '#d6fff6'; g.lineWidth = r * 0.05; g.beginPath(); g.rect(-r * 0.15, -r * 0.3, r * 0.3, r * 0.46); g.fill(); g.stroke(); g.restore(); } // drei türkise Zettel an den Spitzen
        g.restore(); if (!o.ruhig && Z() < dt * (s.j ? 60 : 16)) P.push({ x: x + (Z() - 0.5) * r, y: y + (Z() - 0.5) * r, vx: (Z() - 0.5) * 20, vy: 14, t: 0, d: 0.5 + Z() * 0.4, r: (0.05 + 0.1 * Z()) * R, w: Z() < 0.5 });
      }
      g.globalCompositeOperation = 'lighter';
      for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t >= p.d) { P.splice(i, 1); continue; } p.vx *= 1 - 2.2 * dt; p.vy += (M * 0.5 - p.vy * 1.4) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const r = p.r * 3.4; g.globalAlpha = 1 - p.t / p.d; g.drawImage(p.w ? KALT : HOF, p.x - r, p.y - r, r * 2, r * 2); }
      for (let i = RI.length; i--;) { const p = RI[i]; p.t += dt * (p.leer ? 3.5 : 2.4); if (p.t >= 1) { RI.splice(i, 1); continue; } g.globalAlpha = (1 - p.t) * (p.leer ? 0.35 : 0.9); g.strokeStyle = p.leer ? '#cfe0ff' : '#fff0b0'; g.lineWidth = 3 * (1 - p.t) + 0.5; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + p.t * 2.6), 0, TAU); g.stroke(); }
      if (FL.length) { const [zx, zy] = ziel(); for (let i = FL.length; i--;) { const p = FL[i]; p.t += dt / 0.36; const q = Math.min(1, p.t), k = q * q, x = p.x + (zx - p.x) * k, y = p.y + (zy - p.y) * k - Math.sin(q * Math.PI) * M * 0.06, r = R * (1.1 - 0.6 * q); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(GELB, x - r, y - r, r * 2, r * 2); if (q >= 1) { FL.splice(i, 1); H1.textContent = Math.max(+H1.textContent, p.n); H1.classList.remove('plus'); void H1.offsetWidth; H1.classList.add('plus'); } } }
      H2.style.transform = 'scaleX(' + Math.max(0, 1 - t / lang) + ')'; if (hell && !el.classList.contains('hell')) el.classList.add('hell');
      if (!hin && t > lang && !S.some(s => s.j && !s.weg) && !FL.length && !P.length) { hin = 1; schluss = Math.min(schluss, t + 0.35); }
      if (t >= schluss) { zu(); o.ende(n, jira); return; } requestAnimationFrame(bild);
    }
    requestAnimationFrame(bild); return zu;
  }
  root.Meteor = { ...api, spiel, kulisse };
})(typeof self !== 'undefined' ? self : this);
