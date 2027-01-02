// Event „Barschwa angeln“: der See aus dem Kartenbild mit Angel, Schwimmer und Barschwa. Regeln: angeln.js, Stile: angeln.css, Szenen und Bedienung: clAn… in app.js
const AngelnBild = (() => {
  'use strict';
  const W = 500, H = 430, X0 = 10, Y0 = 72, FB = 96, FH = 88, TAU = Math.PI * 2, STEG = [250, 430]; // Felder in Bildpunkten wie in angeln.css (.anB)
  const mitte = i => [X0 + (i % Angeln.SP + 0.5) * FB, Y0 + ((i / Angeln.SP | 0) + 0.5) * FH];
  const rng = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  // Kartenbild (Jan, 02.01.2027): der See von Barschwa aus „Flammende Finsternis“ 38. Oben liegt das Ufer, darunter wird das Wasser auf alle Felder gezogen. Maße in Bildpunkten der Karte (600 × 825)
  const SEE = { x: 90, w: 340, oben: 166, ufer: 210, unten: 388 }, UFER = 64, TIER = { x: 200, y: 236, w: 190, h: 112 };
  // Umriss von Barschwa samt Gischt, damit es an jeder Stelle im Wasser auftauchen kann
  const UMRISS = [[313, 239], [341, 260], [320, 283], [331, 298], [336, 317], [357, 309], [351, 322], [385, 325], [354, 334], [357, 338], [324, 344], [243, 341], [253, 336], [205, 327], [239, 322], [256, 319], [233, 310], [240, 304], [255, 312], [254, 293], [262, 290], [273, 280], [293, 274], [305, 276]];
  let karte = null, grund = null;
  const flaeche = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
  function laden() { if (karte) return; const b = karte = new Image(); b.onload = () => { grund = null; if (K && K.isConnected && still()) bild(K.getContext('2d'), E, 0, 9); }; b.onerror = () => { karte = null; }; b.src = 'https://assets.tcgdex.net/de/swsh/swsh3/38/high.webp'; }
  const da = () => !!karte && karte.complete && karte.naturalWidth > 0;
  function malGrund() { // einmal malen. Ohne Netz bleibt es schlichtes Wasser
    if (grund) return grund; const k = grund = flaeche(W * 2, H * 2), c = k.getContext('2d'); c.scale(2, 2); c.imageSmoothingQuality = 'high';
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#49b9c6'); g.addColorStop(1, '#2878b0'); c.fillStyle = g; c.fillRect(0, 0, W, H); if (!da()) return k;
    const q = flaeche(600, 825), d = q.getContext('2d'); d.drawImage(karte, 0, 0, 600, 825);
    for (const [von, x, w] of [[50, 190, 150], [392, 290, 112]]) { // das Barschwa der Karte mit dem Wasser links und rechts daneben zudecken, zu den Rändern hin weich
      const p = flaeche(w, 126), e = p.getContext('2d'); e.drawImage(karte, von, 234, w, 126, 0, 0, w, 126); e.globalCompositeOperation = 'destination-in';
      for (const [x1, y1] of [[w, 0], [0, 126]]) { const m = e.createLinearGradient(0, 0, x1, y1), r = x1 ? 12 / w : 0.06; m.addColorStop(0, 'transparent'); m.addColorStop(r, '#000'); m.addColorStop(1 - r, '#000'); m.addColorStop(1, 'transparent'); e.fillStyle = m; e.fillRect(0, 0, w, 126); }
      d.drawImage(p, x, 234);
    }
    c.drawImage(q, SEE.x, SEE.oben, SEE.w, SEE.ufer - SEE.oben, 0, 0, W, UFER); c.drawImage(q, SEE.x, SEE.ufer, SEE.w, SEE.unten - SEE.ufer, 0, UFER, W, H - UFER); return k;
  }
  function barschwa(c, x, y, s, auf) { // taucht auf: auf 0 bis 1, y = Wasserlinie
    if (!da()) return; c.save(); c.translate(x - TIER.w * s / 2, y - TIER.h * s); c.scale(s, s); c.beginPath(); c.rect(-20, -60, TIER.w + 40, TIER.h + 60); c.clip(); c.translate(-TIER.x, -TIER.y + (1 - auf) * TIER.h);
    c.beginPath(); UMRISS.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.clip(); c.drawImage(karte, 0, 0, 600, 825); c.restore();
  }
  const ring = (c, x, y, q, a, s = 1) => { c.strokeStyle = 'rgba(225,248,255,' + a + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, (6 + q * 32) * s, (3 + q * 15) * s, 0, 0, TAU); c.stroke(); };
  const FLUG = 0.45, BISS = 0.95, SPRUNG = 1.05, DANACH = 2300; // Sekunden ab dem Wurf, DANACH in ms
  function bild(c, e, t, d) { // t: laufende Zeit, d: Sekunden seit dem letzten Wurf
    c.setTransform(2, 0, 0, 2, 0, 0); c.drawImage(malGrund(), 0, 0, W, H); c.lineCap = 'round';
    c.save(); c.beginPath(); c.rect(0, UFER + 4, W, H); c.clip(); const r = rng(99); // leichte Wellen, ziehen von links nach rechts
    for (let i = 0; i < 30; i++) { const y = UFER + 8 + r() * 350, v = 9 + r() * 15, l = 12 + r() * 34, x = (r() * 640 + t * v) % 640 - 70, a = 0.10 + 0.16 * r(); c.strokeStyle = 'rgba(214,246,255,' + a.toFixed(3) + ')'; c.lineWidth = 1 + r() * 1.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + 3 * Math.sin(t * 1.1 + i), x + l, y); c.stroke(); }
    c.restore();
    const L = e.w || [], q = L[L.length - 1], biss0 = e.ende === 'da' && q; let sx = STEG[0] + 8, sy = STEG[1] - 46; // Spitze der Angel
    if (q) {
      const [fx, fy0] = mitte(q.i), f = Math.min(1, d / FLUG), nass = d >= FLUG, biss = biss0 && d > BISS, dx = Math.max(-26, Math.min(26, (fx - STEG[0]) * 0.13)); sx = STEG[0] + dx; sy = STEG[1] - 44 - (d < 0.25 ? (1 - d / 0.25) * 10 : 0) + (biss ? 7 : 0);
      const fy = fy0 - 9 + (nass ? Math.sin(t * 2.6) * 1.5 : 0) + (biss ? 7 : 0), x = sx + (fx - sx) * f, y = sy + (fy - sy) * f - Math.sin(f * Math.PI) * 58;
      if (nass) for (let n = 0; n < 2; n++) { const u = (d - FLUG) * 0.85 - n * 0.28; if (u > 0 && u < 1) ring(c, fx, fy0 - 5, u, 0.75 * (1 - u)); } if (nass) { const u = t * 0.45 % 1; ring(c, fx, fy0 - 5, u * 0.45, 0.4 * (1 - u)); }
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + x) / 2, (sy + y) / 2 + (nass && !biss ? 15 : 2), x, y - 7); c.stroke();
      if (!(biss0 && d > SPRUNG)) { c.fillStyle = '#e8402f'; c.beginPath(); c.arc(x, y - 2, 6, Math.PI, 0); c.fill(); c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(x, y - 2, 6, 0, Math.PI); c.fill(); c.strokeStyle = '#2a1410'; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y - 2, 6, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x, y - 12); c.stroke(); }
      if (biss0 && d > SPRUNG) { // Barschwa springt aus dem Wasser
        const u = Math.min(1, (d - SPRUNG) / 1.05), p = rng(31); for (let n = 0; n < 3; n++) { const k = u * 1.5 - n * 0.2; if (k > 0 && k < 1) ring(c, fx, fy0 - 2, k, 0.9 * (1 - k), 1.3); }
        barschwa(c, fx, fy0 + 14 + Math.sin(t * 5) * 1.5, 0.95, 1 - (1 - Math.min(1, u * 2.4)) ** 3); for (let n = 0; n < 20; n++) { const a = p() * TAU, v = 24 + p() * 42, z = u * 1.2; if (z > 1) break; c.fillStyle = 'rgba(224,248,255,' + (1 - z) * 0.9 + ')'; c.beginPath(); c.arc(fx + Math.cos(a) * v * z, fy0 - (40 + p() * 40) * Math.sin(z * Math.PI) + Math.sin(a) * 8, 1.4 + p() * 2.4, 0, TAU); c.fill(); }
      }
      if (e.ende === 'weg' && d > 0.9) { const [zx, zy] = mitte(e.z), u = Math.min(1, (d - 0.9) / 0.5); barschwa(c, zx, zy + 30 + Math.sin(t * 1.8) * 1.5, 0.5, u); }
    }
    c.strokeStyle = '#3a2210'; c.lineWidth = 5; c.beginPath(); c.moveTo(STEG[0] - 4, STEG[1] + 34); c.quadraticCurveTo(STEG[0], STEG[1] - 8, sx, sy); c.stroke(); c.strokeStyle = '#d19a55'; c.lineWidth = 2.6; c.stroke(); // Rute
  }
  let lauf = 0, wurf = -99, K = null, E = null;
  const jetzt = () => performance.now() / 1000, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function zeig(k, e) { // zeichnet, solange die Fläche zu sehen ist, höchstens 30 Bilder je Sekunde
    K = k; E = e; cancelAnimationFrame(lauf); k.width = W * 2; k.height = H * 2; const c = k.getContext('2d'); if (still()) return bild(c, e, 0, 9);
    let vor = 0; const los = () => { if (!k.isConnected || K !== k) return; lauf = requestAnimationFrame(los); const t = jetzt(); if (t - vor < 0.032 || document.getElementById('clPop').hidden) return; vor = t; bild(c, E, t, t - wurf); }; los();
  }
  return { laden, zeig, wurf: () => { wurf = jetzt(); if (K && still()) bild(K.getContext('2d'), E, 0, 9); }, DANACH, still };
})();
