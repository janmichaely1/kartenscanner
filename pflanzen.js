// Pflanzen für die Attacken (Jans Wunsch: „nah an dem, was wir hatten“, aber mit mehr Einzelheiten).
// Blätter, Blütenblätter, Wurzeln, Dornenranken und der Baum aus Urwald werden nach dem Laden einmal in Häppchen gerechnet und danach nur noch als Bild gezeichnet.
// Anregung: Vorschaubilder von itch.io (Wurzeln und Laub von ParticleFX Studio, Dornen von VERSAFORGE, Druidenkreis von Pixel Dreamer Studio, Lichter von Odd Jelly Games). Nichts kopiert, alles selbst gerechnet und gemalt.
(function (root) {
  const TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, ease = v => 1 - (1 - v) * (1 - v), fr = v => v - Math.floor(v);
  const h1 = (a, b = 0) => fr(sin(a * 127.1 + b * 311.7) * 43758.5453), pop = q => { const u = cl(q); return u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * (u - 1) * (u - 1); };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hex = P => P.map(c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }), ton = (P, v) => { v = cl(v) * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(v)), f = v - i, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  // f(x, y) gibt [Helligkeit 0–1, Deckung 0–1] oder null
  function male(w, h, P, f) { const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, Q = hex(P); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const q = f(x + 0.5, y + 0.5); if (!q || q[1] <= 0) continue; const o = ton(Q, q[0]); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255 * cl(q[1]); } g.putImageData(im, 0, 0); return c; }

  // ======== Farben ========
  const LAUB = { gruen: ['#0b3119', '#17692c', '#36a23c', '#7ed650', '#d6fb9a'], tief: ['#07281c', '#0f5232', '#1f8446', '#4fbc5c', '#aef096'], gold: ['#3c4408', '#7c8a16', '#b8c832', '#e6ee70', '#ffffcc'] };
  const BLATT = { // Blütenblätter: Grund bis Spitze
    pink: ['#4a0a34', '#9c1262', '#dc2f86', '#ff6cb0', '#ffd0e8'], rosa: ['#7c1650', '#d43a86', '#ff7ab8', '#ffb4d8', '#fff3fa'], apri: ['#8e2a2c', '#e8643e', '#ff9c66', '#ffcaa0', '#fff4e2'], gold: ['#8c4a08', '#dc8a18', '#ffbe3c', '#ffe07c', '#fffce4'], lila: ['#3a1670', '#7a3cc4', '#ae72f0', '#d6aeff', '#f8ecff'],
    gruen: ['#0f3c1a', '#24782e', '#52b848', '#98e86c', '#eaffc4'], lind: ['#2a6420', '#62ac34', '#a4e058', '#d4fa92', '#fbffe0'] };
  const HOLZ = ['#1e0f0a', '#4e2c1a', '#88552f', '#c08a52', '#f0c98e'], RANKE = ['#0a2a14', '#17592a', '#339440', '#76cc50', '#d6f898'], DORN = ['#5c3a1c', '#ac8444', '#ecd28e', '#fff4cc', '#ffffff'], MOOS = ['#12361a', '#246428', '#4a9a34', '#8ccc48', '#d2f284'];

  // ======== Blatt: gezackter Rand, Mittelrippe, gebogene Seitenadern, helle und dunkle Hälfte ========
  const LW = 224, LH = 128, OX = 16;
  const blattBild = (P, art) => male(LW, LH, P, (px, py) => {
    const L = LW - 24, u = (px - OX) / L, y = (py - LH / 2 - sin(cl(u) * PI) * 5.2 * (art ? 1 : -1)) / (LH / 2 - 6), a = abs(y); if (u < -0.06 || u > 1.02) return null;
    if (u < 0.05 && a < 0.055) return [0.18, 1]; // Stiel
    const v = cl((u - 0.02) / 0.96), br = (art ? 0.62 : 0.94) * Math.pow(sin(Math.pow(v, art ? 0.72 : 0.62) * PI), 0.86) * (1 - 0.12 * v), za = fr(v * (art ? 7 : 9) + 0.1), rand = br * (1 - 0.13 * za * ss(0.05, 0.2, v) * ss(1, 0.85, v)), dist = (rand - a) * (LH / 2 - 6) * 0.8; if (dist < -0.5) return null;
    const ad = fr((v - a * 0.34) * 7.5 + (y > 0 ? 0.5 : 0)), ader = Math.max(0, 1 - abs(ad - 0.5) * 11) * ss(1, 0.4, a / Math.max(0.05, br)) * ss(0.02, 0.12, v), rippe = ss(0.075 * (1.15 - v), 0.02, a), bauch = 0.16 * sin((ad - 0.5) * PI);
    let q = (y < 0 ? 0.62 : 0.4) + 0.15 * v + bauch - 0.1 * a + ader * 0.17; q = q + (0.92 - q) * rippe * 0.85; if (dist < 6.8) q = dist < 3.4 ? 0.03 : q + 0.16 * (y < 0 ? 1 : 0.4); return [q, dist + 0.5];
  });
  // ======== Blütenblatt: Fächeradern, heller umgeschlagener Rand, Falte in der Mitte ========
  const PW = 240, PH = 184;
  const bluetenblatt = (P, sd) => male(PW, PH, P, (px, py) => {
    const u = (px - 10) / (PW - 20), y = (py - PH / 2) / (PH / 2 - 6), a = abs(y); if (u < 0 || u > 1) return null; const br = u => (0.16 + 0.82 * Math.pow(Math.max(0, sin(Math.pow(cl(u), 1.2) * PI * 0.95 + 0.1)), 0.78)) * (1 - 0.03 * sin(u * 15 + sd * 2 + (y > 0 ? 1.7 : 0))) * ss(0, 0.09, u) * Math.sqrt(cl((1 - u) / 0.2)) , w = br(u), st = (br(u + 0.01) - br(u - 0.01)) / 0.02 * (PH / 2 - 6) / (PW - 20);
    const dist = (w - a) * (PH / 2 - 6) / Math.sqrt(1 + st * st); if (dist < -0.5) return null; const k = y / Math.max(0.1, w), f = abs(fr(k * 5.5 + 0.5 + 0.12 * sin(u * 9 + sd)) - 0.5), ader = Math.max(0, 1 - f * 9) * (0.3 + 0.7 * ss(1, 0.35, u)) * ss(0.02, 0.2, u);
    let q = 0.06 + 0.64 * Math.pow(u, 0.95) + (y < 0 ? 0.07 : -0.05) + 0.07 * sin(k * 5 + sd) - ader * 0.1 - 0.16 * ss(0.1, 0, a) * ss(0.95, 0.5, u); const lip = ss(16, 5, dist) * ss(0.35, 0.8, u); q += (0.98 - q) * lip * 0.75; if (dist < 3) q = u > 0.4 ? q * 0.55 : 0.02; return [q, dist + 0.5];
  });
  // ======== Blütenmitte: gewölbter Boden aus Samen in Spiralen, außen Staubfäden mit goldenen Beuteln ========
  const MW = 120, mitteBild = (A, B) => { const c = cv(MW, MW), g = c.getContext('2d'), m = MW / 2; g.lineCap = 'round';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) { const a = (i + r * 0.5) / 26 * TAU, R = m * (r ? 0.72 : 0.9) * (0.92 + 0.08 * h1(i, r)), x = m + cos(a) * R, y = m + sin(a) * R; g.strokeStyle = B[r ? 3 : 2]; g.lineWidth = 1.7; g.beginPath(); g.moveTo(m + cos(a) * m * 0.4, m + sin(a) * m * 0.4); g.quadraticCurveTo(m + cos(a + 0.12) * R * 0.75, m + sin(a + 0.12) * R * 0.75, x, y); g.stroke(); g.fillStyle = A[0]; g.beginPath(); g.ellipse(x, y, 4.6, 3.4, a + 1.57, 0, TAU); g.fill(); g.fillStyle = A[3]; g.beginPath(); g.ellipse(x - 0.5, y - 0.7, 3.4, 2.3, a + 1.57, 0, TAU); g.fill(); }
    const v = g.createRadialGradient(m - 9, m - 12, 2, m, m, m * 0.56); v.addColorStop(0, A[3]); v.addColorStop(0.55, A[2]); v.addColorStop(1, A[0]); g.fillStyle = v; g.beginPath(); g.arc(m, m, m * 0.54, 0, TAU); g.fill();
    for (let i = 1; i < 110; i++) { const a = i * 2.39996, R = m * 0.5 * Math.sqrt(i / 110), x = m + cos(a) * R, y = m + sin(a) * R, s = 1.3 + R * 0.045; g.fillStyle = A[0]; g.globalAlpha = 0.55; g.beginPath(); g.arc(x + 0.5, y + 0.8, s, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = cos(a) * -0.6 + sin(a) * -0.8 > 0.2 * R / m ? A[4] : A[3]; g.beginPath(); g.arc(x, y, s * 0.72, 0, TAU); g.fill(); } return c; };

  // kleiner gezeichnete Bilder kommen aus schrittweise halbierten Fassungen, sonst werden feine Adern krisselig
  const klein = (g, im, w) => { let K = im.stufen; if (!K) { K = im.stufen = [im]; for (let i = 0; i < 4; i++) { const v = K[i], c = cv(Math.ceil(v.width / 2), Math.ceil(v.height / 2)), q = c.getContext('2d'); q.imageSmoothingEnabled = true; q.drawImage(v, 0, 0, c.width, c.height); K.push(c); } } const m = g.getTransform(), px = w * Math.hypot(m.a, m.b); let i = 0; while (i < 4 && K[i].width > px * 1.7) i++; return K[i]; };
  const L = {}, B = {}, M = {}, BL = {}, ST = []; let bett = null, kreis = null, baeume = [], busch = [], teile = 0, alles = 1;
  // ======== kleine Blüte, schräg gesehen: zwei Lagen Blätter und Mitte ========
  const BS = 72, blueteBild = (n1, n2, mi, a0) => { const c = cv(BS, BS), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.translate(BS / 2, BS / 2); g.scale(1, 0.84);
    for (const [n, k, q, off] of [[6, 1, n1, 0], [5, 0.66, n2, 0.5]]) { const F = Array.from({ length: n }, (_, i) => a0 + off + i / n * TAU).sort((a, b) => sin(a) - sin(b)); for (const a of F) { const l = BS * 0.47 * k; g.save(); g.rotate(a); g.drawImage(klein(g, B[q][0], l), 0, -l * 0.42, l, l * 0.84); g.restore(); } } g.drawImage(M[mi], -BS * 0.15, -BS * 0.16, BS * 0.3, BS * 0.3); return c; };

  // ======== Ranken und Wurzeln, mit dem 3D-Maler der Arenen (arena-drache.js) ========
  const SK = 4, SB = 52, SHH = 50, SF = 9; // Bildpunkte je Einheit, Breite, Höhe, Wachstumsstufen
  // Bahn: Winkel vom Boden aus, Krümmung nimmt nach außen zu
  const bahn = (a0, krumm, len, z = 0, x0 = 0) => { const P = [[x0, -1, 0]], n = 30; let x = x0, y = -1, a = a0; for (let i = 1; i <= n; i++) { const u = i / n; a += krumm(u) / n; const s = len / n * (1.25 - 0.5 * u); x += cos(a) * s; y += sin(a) * s; P.push([x, y, z * sin(u * PI)]); } return P; };
  // Stück: P Bahn, d Dicke, f Farbe (0 Ranke, 1 Holz), dorn Zahl der Dornen, laub Zahl der Blätter, blu [Ort, Größe, Art]…
  const ART = [
    [{ P: bahn(1.75, u => -1 - 13 * u * u * u, 50, 2), d: 2.3, f: 0, dorn: 9, laub: 4, blu: [[0.5, 8, 0]] }, { P: bahn(1.2, u => 1.2 + 6 * u * u, 23, 5, -3), d: 1.5, f: 0, dorn: 5, laub: 2, blu: [] }],
    [{ P: bahn(1.35, u => 0.3 + 13 * u * u * u, 44, 3), d: 2.1, f: 0, dorn: 8, laub: 3, blu: [[0.99, 10, 1]] }, { P: bahn(1.9, u => -3 - 5 * u, 22, 4, 3), d: 1.4, f: 0, dorn: 4, laub: 3, blu: [] }],
    [{ P: bahn(1.95, u => -3.7, 45, 3, -13), d: 3.4, f: 1, dorn: 6, laub: 6, blu: [[0.36, 8, 2]] }, { P: bahn(1.2, u => 2.4 + 6 * u * u, 20, 5, 8), d: 1.4, f: 0, dorn: 4, laub: 2, blu: [] }], // Wurzelbogen
    [{ P: bahn(1.2, u => 0.9 + 6.5 * u * u, 45, 2, 3), d: 3.9, f: 1, dorn: 7, laub: 4, blu: [] }, { P: bahn(1.8, u => -2.5 - 5 * u, 24, 5, -4), d: 2.1, f: 1, dorn: 4, laub: 3, blu: [[0.7, 8, 0]] }], // Klaue aus Holz
    [{ P: bahn(1.95, u => -0.8 - 5 * u * u, 28, 3, -2), d: 1.8, f: 0, dorn: 7, laub: 3, blu: [[0.98, 9, 2]] }, { P: bahn(1.1, u => 0.8 + 5 * u * u, 25, -3, 2), d: 1.7, f: 0, dorn: 6, laub: 3, blu: [[0.98, 9, 0]] }, { P: bahn(1.55, u => 0.4, 17, 5), d: 1.5, f: 1, dorn: 5, laub: 2, blu: [] }]
  ];
  const MAT = [{ P: RANKE }, { P: HOLZ, rau: 0.55, moos: 0.97, mo: MOOS }, { P: DORN }, { P: LAUB.gruen }, { P: LAUB.tief }];
  function stueck(A, v, wuchs) {
    const { Bau } = A, b = new Bau(SB, SHH, SB / 2, SHH - 7, SK), blu = [];
    ART[v].forEach((s, si) => {
      const w = cl(wuchs * 1.15 - si * 0.15), n = s.P.length - 1, m = w * n, K = []; if (m < 1) return; const dick = u => s.d * Math.pow(cl(1 - u / Math.max(0.05, w)), 0.62) * (0.45 + 0.55 * w) + 0.16;
      const ort = u => { const q = cl(u) * n, i = Math.min(n - 1, Math.floor(q)), f = q - i, a = s.P[i], c = s.P[i + 1]; return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f, Math.atan2(c[1] - a[1], c[0] - a[0])]; };
      for (let i = 0; i <= Math.ceil(m); i++) { const u = Math.min(i, m) / n, [x, y, z] = ort(u); K.push([x, y, z, dick(u) * (s.f ? 1 + 0.05 * sin(i * 0.9 + v) : 1)]); } b.kette(K, s.f, 0, 0.3);
      if (s.f) for (const o of [0, 2.1, 4.2]) b.kette(K.map(([x, y, z, r], i) => [x + cos(i * 0.34 + o) * r * 0.62, y + sin(i * 0.34 + o) * r * 0.3, z + sin(i * 0.34 + o) * r * 0.62, r * 0.5]), 1, 0.05, 0.4); // gedrehte Fasern
      for (let j = 0; j < s.dorn; j++) { const u = 0.12 + 0.76 * (j + 0.4) / s.dorn, q = cl((w - u) * 7); if (q <= 0.05) continue; const [x, y, z, a] = ort(u), r = dick(u), m2 = j % 2 ? 1 : -1, l = (2.4 + s.d * 0.62) * q * (1 - u * 0.35), na = a + m2 * 1.35; b.kette([[x + cos(na) * r * 0.6, y + sin(na) * r * 0.6, z + 0.6, 0.85 * q + 0.1], [x + cos(na) * (r + l * 0.5), y + sin(na) * (r + l * 0.5), z + 1, 0.52 * q], [x + cos(na - m2 * 0.35) * (r + l), y + sin(na - m2 * 0.35) * (r + l), z + 1.2, 0.12]], 2, 0, 0.3); }
      for (let j = 0; j < s.laub; j++) { const u = 0.08 + 0.8 * (j + 0.7) / s.laub, q = cl((w - u) * 5); if (q <= 0.1) continue; const [x, y, z, a] = ort(u), m2 = j % 2 ? -1 : 1, na = a + m2 * (0.9 + 0.5 * h1(j, v)), l = (3 + 1.3 * h1(j, v + 7)) * q, d = dick(u); b.laub(x + cos(na) * (l * 0.9 + d), y + sin(na) * (l * 0.9 + d), z + 2.4, l, -0.3, 0.7, 0.5, j % 3 === 2 ? 4 : 3, 0.06, -na, 0.46); }
      for (const [u, r, q] of s.blu) { const o = cl((w - u + 0.08) * 6) * (w > 0.9 || u < 0.9 ? 1 : 0); if (o > 0.1) { const [x, y, z] = ort(Math.min(u, w)), p = b.pkt(x, y, z + 2); blu.push([p[0], p[1], r * o, q]); } }
    });
    const I = b.bild(MAT, v + 5), g = I.cv.getContext('2d'); g.imageSmoothingQuality = 'high'; for (const [x, y, r, q] of blu) { const bl = klein(g, BL[q], r * SK); const X = (x + I.ox) * SK, Y = (y + I.oy) * SK, R = r * SK; g.drawImage(bl, X - R / 2, Y - R / 2, R, R); } return I;
  }

  // ======== Bodengeflecht: Wurzeln und Ranken laufen flach von der Mitte nach außen; Halbmesser 50 ========
  const BK = 3, bettBild = A => { const b = new A.Bau(124, 84, 62, 40, BK), S = (x, z) => z / A.ST; // z so strecken, dass der Rand im Bild 0,6 so hoch wie breit ist
    for (let i = 0; i < 15; i++) { const holz = i % 3 !== 2, a0 = i / 15 * TAU + h1(i, 3) * 0.3, len = 44 + 7 * h1(i, 5), K = [], zw = []; let a = a0; for (let j = 0; j <= 16; j++) { const u = j / 16, R = 5 + (len - 5) * u; a = a0 + 0.26 * sin(u * 5 + i * 1.7) * (0.4 + u) + 0.5 * u * (i % 2 ? 1 : -1) * 0.5; const x = cos(a) * R, z = sin(a) * R * 0.6 / A.ST, r = (holz ? 2.5 : 1.35) * Math.pow(1 - u, 0.6) + 0.25; K.push([x, 0.5 * r + 0.5 * sin(u * 11 + i), z, r]); if (j === 6 || j === 10) zw.push([x, z, a, r]); }
      b.kette(K, holz ? 1 : 0, 0, 0.35); zw.forEach(([x, z, w, r], q) => { const d = w + (q ? -0.8 : 0.8), l = 13 - q * 3; b.kette([[x, r * 0.4, z, r * 0.7], [x + cos(d) * l * 0.5, 0.5, z + sin(d) * l * 0.5 * 0.6 / A.ST, r * 0.45], [x + cos(d + 0.4) * l, 0.2, z + sin(d + 0.4) * l * 0.6 / A.ST, 0.2]], holz ? 1 : 0, 0, 0.35); });
      for (let j = 0; j < 9; j++) { const [x, , z] = K[2 + Math.floor(h1(i, j) * 14)], q = h1(j, i + 9) * TAU, l = 1.8 + 1.5 * h1(i, j + 4); b.laub(x + cos(q) * 2.6, 1.2, z + sin(q) * 2.6, l, -0.2, 0.85, 0.3, j % 3 ? 3 : 4, 0.02, h1(j * 3, i) * TAU, 0.5); }
      if (!holz) for (let j = 2; j < 14; j += 2) { const [x, y, z, r] = K[j], m = j % 4 ? 1 : -1, w = Math.atan2(K[j + 1][2] - z, K[j + 1][0] - x) + m * 1.3; b.kette([[x, y, z, 0.7], [x + cos(w) * (r + 2.4), y + 1, z + sin(w) * (r + 2.4), 0.12]], 2, 0, 0.3); } }
    return b.bild(MAT, 9); };
  // Druidenkreis: Doppelring mit Blattzeichen, weich leuchtend
  const KR = 300, kreisBild = () => { const c = cv(KR, KR), g = c.getContext('2d'), m = KR / 2, zeichne = () => { g.lineCap = 'round'; for (const [R, w] of [[0.9, 3], [0.7, 2], [0.36, 1.6]]) { g.lineWidth = w; g.beginPath(); g.arc(m, m, m * R, 0, TAU); g.stroke(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = m + cos(a) * m * 0.8, y = m + sin(a) * m * 0.8; g.save(); g.translate(x, y); g.rotate(a + (i % 2 ? 0 : 1.57)); g.lineWidth = 1.8; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(0, -8, 10, 0); g.quadraticCurveTo(0, 8, -10, 0); g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); g.restore(); }
      g.lineWidth = 1.8; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = a + TAU / 6; g.beginPath(); g.moveTo(m + cos(a) * m * 0.7, m + sin(a) * m * 0.7); g.quadraticCurveTo(m + cos(a + 0.5) * m * 0.1, m + sin(a + 0.5) * m * 0.1, m + cos(b) * m * 0.7, m + sin(b) * m * 0.7); g.stroke(); } };
    g.strokeStyle = 'rgba(120,255,110,0.9)'; g.shadowColor = '#7dff6a'; g.shadowBlur = 14; zeichne(); g.shadowBlur = 0; g.strokeStyle = 'rgba(236,255,200,0.75)'; g.globalAlpha = 0.6; zeichne(); return c; };

  // ======== gewölbte Blattfläche für Palmwedel, Farne und Bananenblätter ========
  // Fuß x|y|z, Richtung az, Steigung el(u), Länge len, halbe Breite w(u, s), Wölbung cup, val(u, s) = Helligkeit oder null (Lücke)
  function flaeche(b, x, y, z, az, len, w, el, f, val, cup = 0.3) {
    const k = b.k, nu = Math.ceil(len * k * 1.2), mw = Math.max(...[0.15, 0.3, 0.5, 0.7, 0.85].map(w)), nv = Math.ceil(mw * 2 * k * 1.2), ca = cos(az), sa = sin(az), C = []; let R = 0, Y = 0; for (let i = 0; i <= nu + 1; i++) { const e = el(i / nu); C.push([R, Y, e]); R += cos(e) * len / nu; Y += sin(e) * len / nu; }
    for (let i = 0; i <= nu; i++) { const u = i / nu, [r, h, e] = C[i], W = w(u); for (let j = 0; j <= nv; j++) { const s = j / nv * 2 - 1, v = val(u, s); if (v === null) continue; const l = cup * s * s * W, rr = r - sin(e) * l, q = s * W, t = 2 * cup * s, n0 = -sin(e), n1 = cos(e); let N = b.nrm((ca * n0 + sa * t) / Math.hypot(1, t), n1 / Math.hypot(1, t), (sa * n0 - ca * t) / Math.hypot(1, t)); if (N[2] < 0) N = [-N[0], -N[1], -N[2]];
      const [X, V, D] = b.pkt(x + ca * rr - sa * q, y + h + cos(e) * l, z + sa * rr + ca * q), px = Math.floor((X + b.ox) * k), py = Math.floor((V + b.oy) * k); for (let a = 0; a < 4; a++) { const qx = px + (a & 1), qy = py + (a >> 1), m = qy * b.W + qx; if (qx >= 0 && qy >= 0 && qx < b.W && qy < b.H && D - a * 0.02 > b.Z[m]) b.set(m, D - a * 0.02, N[0], N[1], N[2], f, v); } } }
  }
  const wedel = (b, x, y, z, az, len, br, e0, fall, f) => flaeche(b, x, y, z, az, len, u => br * Math.pow(sin(PI * cl(0.06 + u * 0.92)), 0.6), u => e0 - fall * u * u, f, (u, s) => { const a = abs(s), q = fr(u * len * 0.62 - a * 1.5); if (a < 0.07) return 0.2; if (q > 0.66 - 0.36 * a) return null; return 0.02 + 0.12 * (q < 0.16 ? 1 : 0) - 0.1 * a; }, 0.42); // gefiedert: Palme, Farn
  const banane = (b, x, y, z, az, len, br, e0, fall, f) => flaeche(b, x, y, z, az, len, u => br * Math.pow(sin(PI * Math.pow(cl(u, 0.001, 0.999), 0.7)), 0.6), u => e0 - fall * u * u, f, (u, s) => { const a = abs(s), q = fr(u * 9 - a * 0.9); if (a < 0.08) return 0.24; if (a > 0.55 && q < 0.13 && h1(Math.floor(u * 9 - a * 0.9), s > 0 ? 1 : 2) > 0.45) return null; return 0.03 + (q > 0.86 ? 0.12 : 0) - 0.06 * a; }, 0.34); // breit, am Rand eingerissen

  // ======== Bäume aus Urwald: Riese mit Brettwurzeln und Lianen, Würgefeige mit Luftwurzeln, Palme ========
  const SCHIRM = [[[0, 47, 0, 7.4], [-9.5, 45, 2, 6.4], [9.6, 45.6, 1, 6.6], [-16.5, 41.6, 1, 4.6], [17, 42.4, 0, 4.8], [0, 44, 9, 5.6], [-7, 49, -5, 5.2], [7, 49.4, -5, 5.2], [-12.4, 31, 5, 4.4], [12.8, 28.4, 4, 4]], [[0, 38, 0, 8], [-10, 35, 3, 7], [10.6, 36, 2, 7.2], [-5, 43, -4, 6.2], [6.4, 43, -4, 6], [0, 33.6, 9, 6], [-17, 31, 1, 4.8], [17.6, 32, 1, 4.6]]];
  const TM = [{ P: HOLZ, rau: 0.5, moos: 0.8, mo: MOOS }, { P: ['#04150d', '#082818', '#0f4024', '#185a2e', '#267a3a'] }, { P: ['#07281a', '#0f5230', '#23843a', '#62c048', '#c4f284'] }, { P: RANKE }, { P: LAUB.gold }, { P: ['#08301c', '#127038', '#34a844', '#8adc50', '#e2fca0'] }];
  const baumBild = (A, v) => { const b = new A.Bau(60, 72, 30, 62, SK, 0), g2 = [];
    const farnkranz = (x, y, z, n, l) => { for (let i = 0; i < n; i++) wedel(b, x, y, z, i / n * TAU + v, l * (0.85 + 0.3 * h1(i, v)), l * 0.24, 0.85, 1.7, 5); };
    if (v === 2) { // Palme: geschwungener, geringelter Stamm, große Wedel, Kokosnüsse
      const S = []; for (let i = 0; i <= 22; i++) { const u = i / 22; S.push([-5 + 9 * u * u + 1.5 * sin(u * 3), u * 37, 0, 2.9 - 1.3 * u + (i % 2 ? 0.28 : 0) + (u < 0.1 ? 1 : 0)]); } b.kette(S, 0, 0, 0.3); const T = S[22]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.kette([[-5 + cos(a) * 2, 2, sin(a) * 2, 1.1], [-5 + cos(a) * 6, -0.3, sin(a) * 6, 0.35]], 0); }
      for (let i = 0; i < 4; i++) b.kugel(T[0] + cos(i * 1.7 + 0.4) * 2.4, T[1] - 1.6, sin(i * 1.7 + 0.4) * 2.4, 1.7, 0, 0.05); for (let i = 0; i < 13; i++) wedel(b, T[0], T[1], 0, i * 2.39996, 21 + 4 * h1(i, 4), 4.6, i < 5 ? 1.05 : 0.55, i < 5 ? 1.7 : 2, i % 3 ? 5 : 2); farnkranz(-5, 0, 3, 7, 10); g2.push([0, 2, 5, 9, 5]);
    } else { const W = SCHIRM[v], hoch = v ? 27 : 38;
      if (v) { for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, P = []; for (let j = 0; j <= 12; j++) { const u = j / 12, w = a + sin(u * 4 + i) * 0.55 + u * 1.6, R = 5.6 * Math.pow(1 - u, 1.6) + 2.3; P.push([cos(w) * R, u * hoch, sin(w) * R, 1.25 - 0.3 * u]); } b.kette(P, 0, (i % 3 - 1) * 0.05, 0.3); } b.kette([[0, 0, 0, 2.6], [0, hoch, 0, 2.2]], 0, -0.2);
        for (const [x, z, h] of [[-13, 2, 31], [12.6, 3, 32], [-7, 8, 30], [16.6, 0, 29]]) b.kette([[x, h, z, 0.6], [x + 0.8, h * 0.5, z + 0.6, 0.55], [x - 0.3, -0.5, z + 0.4, 0.8]], 0, 0.02, 0.4); }
      else { for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4; for (let j = 0; j < 26; j++) { const q = j / 25, h = 15 * Math.pow(1 - q, 1.7), R = 1.6 + q * 9; b.kette([[cos(a) * R, h, sin(a) * R, 0.95], [cos(a) * R, -0.3, sin(a) * R, 1.05]], 0, 0, 0.4); } } b.kette([[0, 0, 0, 3.6], [0.7, 14, 0, 2.7], [-0.5, 26, 0, 2.2], [0, hoch, 0, 1.9]], 0, 0, 0.3); }
      W.forEach(([x, y, z, q], i) => { b.kette([[0, hoch * (0.62 + 0.05 * (i % 4)), 0, 1.5], [x * 0.5, y * 0.8 + 2, z * 0.5, 1.05], [x, y - 1, z, 0.5]], 0); b.kugel(x, y, z, q * 0.78, 1, -0.02); });
      for (const p of A.streu(W.map(([x, y, z, q]) => [x, y, z, q]), v * 13 + 91, 2.5, 1.8, 1.1)) b.laub(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[9] < 0.06 ? 4 : 2, p[7], p[8], 0.5);
      for (let i = 0; i < (v ? 5 : 8); i++) { const [x, y, z, q] = W[(i * 3 + 1) % W.length], X = x + (h1(i, 2) - 0.5) * q, l = 9 + 15 * h1(i, 6), Z = z + q * 0.5, K = []; for (let j = 0; j <= 8; j++) { const u = j / 8; K.push([X + sin(u * 3 + i) * 1.1, y - q * 0.5 - l * u, Z, 0.42]); } b.kette(K, 3, 0.05, 0.5); for (let j = 1; j <= 8; j++) b.laub(K[j][0] + (j % 2 ? 1.2 : -1.2), K[j][1], Z + 0.6, 1.5, -0.3, 0.6, 0.6, j % 3 ? 2 : 5, 0.1, j % 2 ? 0.7 : 2.4, 0.5); } // hängende Lianen
      farnkranz(v ? 5 : -4, 0, 6, 6, 9); if (!v) { farnkranz(1.4, 21, 2.4, 6, 6); } for (let i = 0; i < 4; i++) banane(b, v ? -6 : 7, 0, 5, 0.4 + i * 0.85 + v, 12, 2.6, 1.35, 1.6, 5); g2.push([v ? 2 : 0, v ? -6 : 8, v ? 34 : 45, 10, 5], [1, v ? 11 : -9, v ? 37 : 46, 8, 4.6]);
    }
    const I = b.bild(TM, v + 3), g = I.cv.getContext('2d'); for (const [i, x, y, z, r] of g2) { const p = b.pkt(x, y, z), S = r * SK; g.drawImage(klein(g, BL[i], S), (p[0] + I.ox) * SK - S / 2, (p[1] + I.oy) * SK - S / 2, S, S); } return I; };
  // Unterholz: Farnbüschel und Bananenstaude
  const buschBild = (A, v) => { const b = new A.Bau(34, 30, 17, 23, SK, 0); if (v) for (let i = 0; i < 7; i++) banane(b, 0, 0, 0, i * 2.4 + 0.5, 14 + 3 * h1(i, 2), 3.1, 1.45 - 0.09 * i, 1.7, i % 2 ? 5 : 2); else for (let i = 0; i < 12; i++) wedel(b, 0, 0, 0, i * 2.4, 13 + 3 * h1(i, 3), 2.9, i < 5 ? 1.25 : 0.75, 1.75, i % 3 ? 5 : 2); return b.bild(TM, v + 11); };

  if (typeof document !== 'undefined') { // in kleinen Häppchen rechnen, damit beim Start nichts hakt
    const jobs = [], A = root.ArenaHD && root.ArenaHD.kit.BAU, GOLD = ['#7a4206', '#c47c10', '#f2b42e', '#ffe272', '#fffbe0'];
    for (const k in LAUB) for (const a of [0, 1]) jobs.push(() => { (L[k] = L[k] || [])[a] = blattBild(LAUB[k], a); });
    for (const k in BLATT) for (const s of [0, 1]) jobs.push(() => { (B[k] = B[k] || [])[s] = bluetenblatt(BLATT[k], s * 2.3); });
    jobs.push(() => { M.gold = mitteBild(GOLD, BLATT.pink); }, () => { M.gruen = mitteBild(GOLD, BLATT.lind); }, () => { BL[0] = blueteBild('pink', 'rosa', 'gold', 0.3); }, () => { BL[1] = blueteBild('lila', 'rosa', 'gold', 0.9); }, () => { BL[2] = blueteBild('apri', 'gold', 'gold', 0.5); }, () => { kreis = kreisBild(); });
    if (A) { for (let v = 0; v < ART.length; v++) for (let f = SF - 1; f >= 0; f--) jobs.push(() => { (ST[v] = ST[v] || [])[f] = stueck(A, v, (f + 1) / SF); }); jobs.push(() => { bett = bettBild(A); }); for (const v of [0, 1, 2]) jobs.push(() => { baeume[v] = baumBild(A, v); }); for (const v of [0, 1]) jobs.push(() => { busch[v] = buschBild(A, v); }); }
    alles = A ? jobs.length : 1e9; const go = () => { const t0 = performance.now(); while (teile < jobs.length && performance.now() - t0 < 6) jobs[teile++](); if (teile < jobs.length) setTimeout(go, 12); }; setTimeout(go, 90);
  }

  // ======== Zeichnen ========
  const weich = (g, fn) => { const s = g.imageSmoothingEnabled; g.save(); g.imageSmoothingEnabled = true; fn(); g.restore(); g.imageSmoothingEnabled = s; };
  // Blatt: Mitte bei x|y, halbe Länge l, Winkel a, dreh = -1 … 1 (Drehung um die Längsachse: schmal bis breit)
  function leaf(g, x, y, l, a, k = 'gruen', dreh = 1, art = 0) { const im = L[k][art], w = l * 2.35, h = w * LH / LW * (0.28 + 0.72 * abs(dreh)); weich(g, () => { g.translate(x, y); g.rotate(a); if (dreh < 0) g.scale(1, -1); g.drawImage(klein(g, im, w), -w * 0.5, -h / 2, w, h); }); }
  function petal(g, x, y, a, l, w, k, s = 0) { weich(g, () => { g.translate(x, y); g.rotate(a); g.drawImage(klein(g, B[k][s & 1], l), 0, -w / 2, l, w); }); }
  const flower = (g, x, y, r, k = 0, rot = 0) => weich(g, () => { g.translate(x, y); g.rotate(rot); g.drawImage(klein(g, BL[k], r * 2), -r, -r, r * 2, r * 2); });
  // Ranke oder Wurzel: Fuß bei x|y, wuchs 0 … 1, s = Größe, m = Spiegelung, wind = Neigung
  function vine(g, x, y, v, wuchs, s = 1, m = 1, wind = 0) { if (wuchs <= 0.03) return; const q = cl(wuchs) * SF, i = cl(Math.ceil(q) - 1, 0, SF - 1), I = ST[v % ST.length][i], z = s * (0.94 + 0.06 * (q - i)); weich(g, () => { g.transform(m * z, 0, wind, z, x, y); g.drawImage(I.cv, -I.ox, -I.oy, I.w, I.h); }); }
  // Geflecht am Boden: wächst von der Mitte nach außen
  function bed(g, x, y, r, wuchs, a = 1) { if (wuchs <= 0.02 || a <= 0.02) return; weich(g, () => { g.globalAlpha *= a; g.translate(x, y); if (wuchs < 1) { g.beginPath(); g.ellipse(0, 0, r * 1.16 * wuchs, r * 0.74 * wuchs, 0, 0, TAU); g.clip(); } const s = r / 50; g.scale(s, s); g.drawImage(bett.cv, -bett.ox, -bett.oy, bett.w, bett.h); }); }
  function circle(g, x, y, r, a, rot) { if (a <= 0.02) return; weich(g, () => { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= cl(a); g.translate(x, y); g.scale(1, 0.6); g.rotate(rot); g.drawImage(kreis, -r, -r, r * 2, r * 2); }); }
  // Große Blüte. R = Lagen [Zahl, Länge, Versatz, Höhe, Verzug, Farbe], auf(d) = Öffnung 0 … 1 der Lage mit Verzug d, fly = Blätter lösen sich
  function bloom(g, x, y, r, R, auf, dreh, fly = 0, mitte = 'gold', mo = 1, hoch = 1) {
    const K = 0.52; R.forEach(([n, k, off, h, d, F], li) => { const o = auf(d), W0 = r * k * o; if (o <= 0.02) return; const T = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + off + dreh * (li % 2 ? -1 : 1); T.push([a, i]); } T.sort((p, q) => sin(p[0]) - sin(q[0]));
      if (li) weich(g, () => { const e = W0 * 1.05; g.translate(x, y - h * o - W0 * 0.1); g.scale(1, 0.6); const v = g.createRadialGradient(0, 0, e * 0.35, 0, 0, e); v.addColorStop(0, 'rgba(70,6,50,' + 0.6 * o * (1 - fly) + ')'); v.addColorStop(1, 'rgba(70,6,50,0)'); g.fillStyle = v; g.fillRect(-e, -e, e * 2, e * 2); });
      const W = r * k, steil = 0.16 + 0.1 * li; // innere Lagen stehen steiler
      for (const [a, i] of T) { const c = cos(a), s = sin(a), f = fly * r * (0.25 + 0.3 * h1(i, n)), l = W * o * (0.94 + 0.12 * h1(i, n + 5)), ex = c * l, ey = s * l * K - steil * l * hoch * (s > 0 ? 0.75 : 1), L2 = Math.hypot(ex, ey) + r * 0.03, w = W * (0.36 + 3 / n) * (0.35 + 0.65 * o) * (0.62 + 0.38 * abs(s)); petal(g, x + c * (r * 0.05 + f), y - h * o + s * (r * 0.03 + f * 0.5) - fly * 12 * h1(i, n + 2), Math.atan2(ey, ex) + fly * 1.6 * (i % 2 ? 1 : -1), L2 * (1 - fly * 0.35), w * (1 - fly * 0.35), F, i); } });
    if (mo > 0.02) { const m = r * 0.27 * mo, H = R[R.length - 1][3] + r * 0.05; weich(g, () => { g.translate(x, y - H * mo); g.scale(1, 0.66); g.rotate(dreh * 1.4); g.drawImage(klein(g, M[mitte], m * 2), -m, -m, m * 2, m * 2); }); }
  }
  // Baum aus Urwald: Fuß bei x|y
  function tree(g, x, y, v, rot = 0) { const I = baeume[v % 3]; weich(g, () => { g.translate(x, y); g.fillStyle = 'rgba(6,26,16,0.4)'; g.beginPath(); g.ellipse(3, 1, 14, 5.2, 0, 0, TAU); g.fill(); g.rotate(rot); g.scale(0.92, 0.92); g.drawImage(I.cv, -I.ox, -I.oy, I.w, I.h); }); return 50; }
  const under = (g, x, y, v, wuchs, s, m, wind) => { if (wuchs <= 0.03) return; const I = busch[v & 1]; weich(g, () => { g.transform(m * s * wuchs, 0, wind, s * wuchs, x, y); g.drawImage(I.cv, -I.ox, -I.oy, I.w, I.h); }); }; // Farn oder Bananenstaude
  root.Pflanzen = { get ready() { return teile >= alles; }, leaf, petal, flower, vine, bed, circle, bloom, tree, under, pop, sheets: () => ({ L, B, M, BL, ST, bett, kreis, baeume, busch }) };
})(typeof self !== 'undefined' ? self : this);
