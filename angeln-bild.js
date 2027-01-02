// Event „Barschwa angeln“: der gemalte Fluss mit Angel, Schwimmer und Barschwa. Regeln: angeln.js, Stile: angeln.css, Szenen und Bedienung: clAn… in app.js
const AngelnBild = (() => {
  'use strict';
  const W = 500, H = 430, X0 = 10, Y0 = 66, FB = 96, FH = 74, TAU = Math.PI * 2, STEG = [250, 372]; // Felder in Bildpunkten wie in angeln.css (.anB)
  const mitte = i => [X0 + (i % Angeln.SP + 0.5) * FB, Y0 + ((i / Angeln.SP | 0) + 0.5) * FH];
  const rng = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const ufer = (x, o) => o ? 50 + Math.sin(x * 0.031 + 1) * 6 + Math.sin(x * 0.083) * 3 : 377 + Math.sin(x * 0.027 + 2) * 6 + Math.sin(x * 0.091) * 3;
  let grund = null;
  function malGrund() { // alles, was sich nicht bewegt: einmal malen
    if (grund) return grund; const k = grund = document.createElement('canvas'); k.width = W * 2; k.height = H * 2; const c = k.getContext('2d'), r = rng(4711); c.scale(2, 2);
    const g = c.createLinearGradient(0, 40, 0, 390); g.addColorStop(0, '#3f93a6'); g.addColorStop(0.16, '#23718f'); g.addColorStop(0.5, '#15547a'); g.addColorStop(0.84, '#206c8a'); g.addColorStop(1, '#459aa6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const fleck = (x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
    for (let i = 0; i < 90; i++) fleck(r() * W, 60 + r() * 310, 14 + r() * 46, 3 + r() * 7, r() < 0.5 ? 'rgba(6,34,62,.10)' : 'rgba(130,215,220,.06)');
    for (let i = 0; i < 46; i++) { const o = i % 2, x = r() * W, y = ufer(x, o) + (o ? 1 : -1) * (5 + r() * 15), s = 2 + r() * 4.5; fleck(x, y, s * 1.5, s, 'rgba(30,58,64,.45)'); fleck(x - s * 0.3, y - s * 0.3, s * 0.9, s * 0.5, 'rgba(150,190,180,.28)'); } // Kiesel im flachen Wasser
    for (const o of [1, 0]) { // Ufer: Schatten, Erde, Gras
      const rand = d => { c.beginPath(); c.moveTo(-5, o ? -5 : H + 5); for (let x = -5; x <= W + 5; x += 5) c.lineTo(x, ufer(x, o) + (o ? d : -d)); c.lineTo(W + 5, o ? -5 : H + 5); c.closePath(); };
      c.fillStyle = 'rgba(4,26,44,.35)'; rand(o ? 11 : 3); c.fill(); c.fillStyle = '#5d4327'; rand(2); c.fill(); c.fillStyle = '#9a7444'; rand(-1); c.fill();
      c.save(); rand(-5); c.clip(); const q = c.createLinearGradient(0, o ? 0 : H, 0, o ? 55 : 372); q.addColorStop(0, '#2c6a33'); q.addColorStop(1, '#62a843'); c.fillStyle = q; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { const x = r() * W, y = o ? r() * 58 : 370 + r() * 62, h = 4 + r() * 6; c.strokeStyle = ['#3c8038', '#79bd4c', '#a5d863', '#2d6a30'][r() * 4 | 0]; c.lineWidth = 1.1; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 3, y - h * 0.6, x + (r() - 0.5) * 7, y - h); c.stroke(); }
      c.globalAlpha = 1; for (let i = 0; i < 15; i++) { const x = r() * W, y = o ? 8 + r() * 30 : 396 + r() * 26; if (!o && Math.abs(x - 250) < 42) continue; const f = ['#fff6d8', '#ffd04f', '#f59ac4'][i % 3]; for (let b = 0; b < 5; b++) fleck(x + Math.cos(b / 5 * TAU) * 2.6, y + Math.sin(b / 5 * TAU) * 2.3, 1.9, 1.7, f); fleck(x, y, 1.5, 1.5, '#b8641f'); }
      c.restore();
    }
    const schilf = (x, o) => { const y = ufer(x, o) + (o ? 5 : 3); for (let i = 0; i < 9; i++) { const a = (i - 4) * 2.6, h = 25 + r() * 17, n = a * 0.9 + (r() - 0.5) * 5; c.strokeStyle = ['#3d7a35', '#5f9f3f', '#86bd52'][i % 3]; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + a, y); c.quadraticCurveTo(x + a, y - h * 0.6, x + a + n, y - h); c.stroke(); if (i % 3 === 1) { c.strokeStyle = '#6b3f1d'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(x + a + n, y - h); c.lineTo(x + a + n * 1.15, y - h - 9); c.stroke(); } } };
    for (const x of [26, 168, 352, 478]) schilf(x, 1); for (const x of [34, 128, 388, 470]) schilf(x, 0);
    for (const [x, o, s] of [[92, 1, 13], [424, 1, 15], [180, 0, 12], [330, 0, 14]]) { const y = ufer(x, o) + (o ? 2 : 1); fleck(x + 2, y + s * 0.4, s * 1.35, s * 0.6, 'rgba(4,20,34,.4)'); const q = c.createRadialGradient(x - s * 0.4, y - s * 0.5, 1, x, y, s * 1.4); q.addColorStop(0, '#d5d6c8'); q.addColorStop(0.5, '#8f958f'); q.addColorStop(1, '#4b5358'); fleck(x, y, s * 1.2, s * 0.8, q); fleck(x + s * 0.3, y - s * 0.35, s * 0.5, s * 0.2, 'rgba(112,160,76,.75)'); }
    // Steg, von dem aus geangelt wird
    c.fillStyle = 'rgba(4,20,34,.45)'; c.fillRect(227, 370, 52, 64); for (let i = 0; i < 6; i++) { const y = 366 + i * 11; c.fillStyle = ['#b98a52', '#a87a45', '#c3955c'][i % 3]; c.fillRect(224, y, 52, 10); c.fillStyle = 'rgba(255,235,190,.28)'; c.fillRect(224, y, 52, 1.5); c.fillStyle = 'rgba(50,28,10,.55)'; c.fillRect(224, y + 9, 52, 1.6); fleck(229, y + 5, 1.1, 1.1, '#4b2d12'); fleck(271, y + 5, 1.1, 1.1, '#4b2d12'); }
    for (const x of [221, 279]) { c.fillStyle = '#6b4622'; c.fillRect(x - 4.5, 362, 9, 24); fleck(x, 362, 4.5, 2.6, '#c99b60'); }
    return k;
  }
  function barschwa(c, x, y, s, w, schatten) { // klein, braun, zerzauste Flossen
    c.save(); c.translate(x, y); c.rotate(w); c.scale(s, s); c.lineJoin = 'round'; const fl = schatten ? 'rgba(3,22,38,.55)' : '#7f9ec4', ko = schatten || '#b58a5c';
    const pf = (d, f, l) => { const p = new Path2D(d); c.fillStyle = f; c.fill(p); if (l && !schatten) { c.strokeStyle = '#3b2617'; c.lineWidth = 1.6; c.stroke(p); } };
    if (schatten) c.fillStyle = fl;
    pf('M-17 0 -33-13-29-5-36-3-30 2-36 8-28 7-31 15Z', fl, 1); pf('M-10-9-12-22-5-17-2-25 4-17 10-20 8-10Z', fl, 1); pf('M-6 9-9 19-2 15 2 21 6 10Z', fl, 1);
    pf('M-19 0C-12-13 8-16 20-7 25-3 26 3 20 8 8 15-12 12-19 0Z', schatten ? fl : ko, 1);
    if (!schatten) { pf('M-8 7C4 11 14 11 21 6 12 15-4 13-8 7Z', '#dcc093'); for (const [a, b, q] of [[-8, -3, 2.6], [-1, -8, 2], [-2, 3, 2.3], [5, -4, 1.7]]) { c.fillStyle = '#7d5735'; c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(14, -3, 4.2, 0, TAU); c.fill(); c.strokeStyle = '#3b2617'; c.lineWidth = 1.1; c.stroke(); c.fillStyle = '#1c120b'; c.beginPath(); c.arc(15, -2.6, 1.6, 0, TAU); c.fill(); c.strokeStyle = '#d6748a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(21, 1); c.quadraticCurveTo(25.5, 3.4, 20.5, 5.6); c.stroke(); }
    c.restore();
  }
  const ring = (c, x, y, q, a, s = 1) => { c.strokeStyle = 'rgba(225,248,255,' + a + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, (6 + q * 32) * s, (3 + q * 15) * s, 0, 0, TAU); c.stroke(); };
  const FLUG = 0.45, BISS = 0.95, SPRUNG = 1.05, DANACH = 2300; // Sekunden ab dem Wurf, DANACH in ms
  function bild(c, e, t, d) { // t: laufende Zeit, d: Sekunden seit dem letzten Wurf
    c.setTransform(2, 0, 0, 2, 0, 0); c.drawImage(malGrund(), 0, 0, W, H); c.lineCap = 'round';
    c.save(); c.beginPath(); c.rect(0, 62, W, 302); c.clip(); const r = rng(99); // Strömung von links nach rechts
    for (let i = 0; i < 44; i++) { const y = 68 + r() * 290, v = 9 + r() * 15, l = 12 + r() * 34, x = (r() * 640 + t * v) % 640 - 70, a = 0.10 + 0.20 * r(); c.strokeStyle = 'rgba(214,246,255,' + a.toFixed(3) + ')'; c.lineWidth = 1 + r() * 1.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + 3 * Math.sin(t * 1.1 + i), x + l, y); c.stroke(); }
    c.restore();
    const L = e.w || [], q = L[L.length - 1], da = e.ende === 'da' && q; let sx = STEG[0] + 8, sy = STEG[1] - 46; // Spitze der Angel
    if (q) {
      const [fx, fy0] = mitte(q.i), f = Math.min(1, d / FLUG), nass = d >= FLUG, biss = da && d > BISS, dx = Math.max(-26, Math.min(26, (fx - STEG[0]) * 0.13)); sx = STEG[0] + dx; sy = STEG[1] - 44 - (d < 0.25 ? (1 - d / 0.25) * 10 : 0) + (biss ? 7 : 0);
      const fy = fy0 - 9 + (nass ? Math.sin(t * 2.6) * 1.5 : 0) + (biss ? 7 : 0), x = sx + (fx - sx) * f, y = sy + (fy - sy) * f - Math.sin(f * Math.PI) * 58;
      if (nass) for (let n = 0; n < 2; n++) { const u = (d - FLUG) * 0.85 - n * 0.28; if (u > 0 && u < 1) ring(c, fx, fy0 - 5, u, 0.75 * (1 - u)); } if (nass) { const u = t * 0.45 % 1; ring(c, fx, fy0 - 5, u * 0.45, 0.4 * (1 - u)); }
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + x) / 2, (sy + y) / 2 + (nass && !biss ? 15 : 2), x, y - 7); c.stroke();
      if (!(da && d > SPRUNG)) { c.fillStyle = '#e8402f'; c.beginPath(); c.arc(x, y - 2, 6, Math.PI, 0); c.fill(); c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(x, y - 2, 6, 0, Math.PI); c.fill(); c.strokeStyle = '#2a1410'; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y - 2, 6, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x, y - 12); c.stroke(); }
      if (da && d > SPRUNG) { // Barschwa springt aus dem Wasser
        const u = Math.min(1, (d - SPRUNG) / 1.05), h = Math.sin(Math.min(u, 0.62) * Math.PI) * 52, p = rng(31); for (let n = 0; n < 3; n++) { const k = u * 1.5 - n * 0.2; if (k > 0 && k < 1) ring(c, fx, fy0 - 2, k, 0.9 * (1 - k), 1.3); }
        barschwa(c, fx, fy0 - h, 1.45, -0.5 + Math.sin(t * 15) * 0.13); for (let n = 0; n < 20; n++) { const a = p() * TAU, v = 24 + p() * 42, z = u * 1.2; if (z > 1) break; c.fillStyle = 'rgba(224,248,255,' + (1 - z) * 0.9 + ')'; c.beginPath(); c.arc(fx + Math.cos(a) * v * z, fy0 - (40 + p() * 40) * Math.sin(z * Math.PI) + Math.sin(a) * 8, 1.4 + p() * 2.4, 0, TAU); c.fill(); }
      }
      if (e.ende === 'weg' && d > 0.9) { const [zx, zy] = mitte(e.z), u = Math.min(1, (d - 0.9) / 0.5); c.globalAlpha = u; barschwa(c, zx, zy + 3 + Math.sin(t * 1.8) * 2, 1.2, Math.sin(t * 1.3) * 0.08, true); c.globalAlpha = 1; }
    }
    c.strokeStyle = '#3a2210'; c.lineWidth = 5; c.beginPath(); c.moveTo(STEG[0] - 4, STEG[1] + 34); c.quadraticCurveTo(STEG[0], STEG[1] - 8, sx, sy); c.stroke(); c.strokeStyle = '#d19a55'; c.lineWidth = 2.6; c.stroke(); // Rute
  }
  let lauf = 0, wurf = -99, K = null, E = null;
  const jetzt = () => performance.now() / 1000, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function zeig(k, e) { // zeichnet, solange die Fläche zu sehen ist, höchstens 30 Bilder je Sekunde
    K = k; E = e; cancelAnimationFrame(lauf); k.width = W * 2; k.height = H * 2; const c = k.getContext('2d'); if (still()) return bild(c, e, 0, 9);
    let vor = 0; const los = () => { if (!k.isConnected || K !== k) return; lauf = requestAnimationFrame(los); const t = jetzt(); if (t - vor < 0.032 || document.getElementById('clPop').hidden) return; vor = t; bild(c, E, t, t - wurf); }; los();
  }
  return { zeig, wurf: () => { wurf = jetzt(); if (K && still()) bild(K.getContext('2d'), E, 0, 9); }, DANACH, still };
})();
