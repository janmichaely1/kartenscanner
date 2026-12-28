// Skilltree (Cardlocke): Zeichnung auf Canvas. Dunkler Nachthimmel, der Baum wächst von der Startkugel nach außen.
// Alles selbst gezeichnet. Ideen: Boughwright, Talent Tree UI Pack, Ultimate Dark Fantasy UI (itch.io), Path of Exile (Zoomstufen).
(function (root) {
  const T = root.Skilltree, TAU = Math.PI * 2, W32 = TAU / 11;
  // a: Hauptfarbe, b: helle Farbe, c: dunkle Farbe
  const COL = { Fire: ['#ff5a2a', '#ffd257', '#5c1408'], Water: ['#2f95f0', '#a8e8ff', '#0a2c5e'], Grass: ['#46b83e', '#d4f06a', '#123f16'], Lightning: ['#f5c61c', '#fffbd0', '#5a4204'], Psychic: ['#b45be8', '#ff9ad8', '#3a1260'], Fighting: ['#d0702c', '#ffcf8a', '#4a2008'], Darkness: ['#6a5a96', '#c9a6ff', '#17131f'], Metal: ['#9fb0c2', '#f2f8ff', '#2a3440'], Dragon: ['#c9a02a', '#ffe99a', '#40300a'], Colorless: ['#d8d2c4', '#ffffff', '#4a463e'], Fairy: ['#f07fc0', '#ffe0f4', '#5e1c44'] };
  const RAD = 236, SIZE = [0, 46, 31, 30, 30, 30];
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const hex = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
  const mix = (a, b, q) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = s => Math.round((x >> s & 255) * (1 - q) + (y >> s & 255) * q); return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); };

  // ---------- Symbole der Skills (24 × 24, weiß) ----------
  const G = {
    S: 'M18.5 4.5l-8 8M5.5 18.5l3-3M7 12.5l4.5 4.5M18.5 4.5l-.6 3.4-7.6 7.6-2-2 7.6-7.6z', H: 'M7 4.5h10M7 19.5h10M8 4.5c0 4 4 5 4 7.500s-4 3.500-4 7.500M16 4.500c0 4-4 5-4 7.500s4 3.500 4 7.500', P: 'M12 19C6 14.500 4.500 11.800 4.500 9.300 4.500 5 10 4.200 12 8c2-3.800 7.500-3 7.500 1.300 0 2.500-1.500 5.200-7.500 9.700z',
    D: 'M4 9h9a2.500 2.500 0 1 0-2.400-3.200M4 12.500h13.500a2.500 2.500 0 1 1-2.400 3.200M4 16h6.500', G: 'M12 4l7 2.500v5c0 4.500-3 7.300-7 8.700-4-1.400-7-4.200-7-8.700v-5z', R: 'M12 12m-7 0a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 12m-2.500 0a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4',
    W: 'M5 6l6 6-6 6M12 6l6 6-6 6', C: 'M12 3.500l2.300 5.700 6.200.4-4.800 3.900 1.600 6-5.300-3.300-5.300 3.300 1.600-6L3.500 9.600l6.200-.4z', B: 'M12 3v5M12 16v5M3 12h5M16 12h5M5.600 5.600l3.400 3.400M15 15l3.400 3.400M18.400 5.600L15 9M9 15l-3.400 3.400',
    A: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 12m-5 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 12m-8.500 0a8.500 8.500 0 1 0 17 0 8.500 8.500 0 1 0-17 0', F: 'M6 11V8.500a1.500 1.500 0 0 1 3 0V8a1.500 1.500 0 0 1 3 0v-.500a1.500 1.500 0 0 1 3 0V9a1.500 1.500 0 0 1 3 0v5c0 3-2 5.500-5.500 5.500S6 17.500 6 14.500zM6 12.500h7',
    X: 'M3.500 17.500l3-8 2.700 8 2.800-11 2.800 11 2.700-8 3 8z', K: 'M12 4a7 7 0 0 0-7 7c0 2.600 1.300 4.300 3 5.300V19h8v-2.700c1.700-1 3-2.700 3-5.300a7 7 0 0 0-7-7zM9.300 11.500v.1M14.700 11.500v.1M11 19v-2M13 19v-2', L: 'M9.500 4.500h5v5h5v5h-5v5h-5v-5h-5v-5h5z',
    Z: 'M5 17a2.500 2.500 0 1 0 0-.1M17 7a2.500 2.500 0 1 0 0-.1M8 15l3-3.500 2 1.500 3.500-4.200', V: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 7v5l3.500 2', O: 'M4 20L15 9M8 20l9-9M4 16l9-9M20 4l-3 1 2 2z', M: 'M7 4l-2 6M13 3l-2 6M19 4l-2 6M9 12l-2 6M15 12l-2 6', U: 'M12 20V5M6 11l6-6 6 6'
  };
  const MAP = { S1: 'S', S2: 'H', S3: 'P', S4: 'D', S5: 'G', S6: 'R', S7: 'W', S8: 'C', S9: 'B' };
  const zu = (p, s) => [...'123456789abcd'].forEach((k, i) => { MAP[p + k] = s[i]; });
  zu('F', 'TVASFHBGWMOAX'); zu('W', 'TUTSMOAKZOOFM'); zu('P', 'LVLSFVGXLABAX'); zu('E', 'TVWSFHCZZZABX'); zu('Y', 'TUGSKHKDVOAAG'); zu('K', 'UVRSPWBSUMAUX'); zu('D', 'TVDSTKWADSXKA'); zu('M', 'GVGSAGCGBMOFA'); zu('R', 'CGWUSKUMSWAUX'); zu('C', 'VUSGSPVPAAAAF'); zu('A', 'LLLUFAGLSMAOL');
  const paths = {}, P2 = k => paths[k] || (paths[k] = new Path2D(G[k]));
  const imgs = {};
  function warm(done) { let n = T.TYPES.length; for (const t of T.TYPES) { const im = new Image(); im.onload = () => { if (!--n && done) done(); }; im.src = 'data:image/svg+xml,' + encodeURIComponent(root.ClArt.energySym(t).replace('<rect width="24" height="24"/>', '')); imgs[t] = im; } }

  // ---------- Lage der Skills: nur Aufgedecktes braucht Platz. Je mehr ein Zweig wächst, desto breiter fächert er auf ----------
  const GAP = 92, ENG = 0.475; // Mindestabstand der Kugeln · Winkel für eine Energie ohne Skills
  function place(tree, have) {
    const out = {}, V = {}, W = {}; let frei = TAU, sum = 0;
    for (const t of T.TYPES) { const H = have[t] || []; V[t] = new Set([...H, ...T.open(tree, have, t)]); const lv = [0, 0, 0, 0, 0, 0]; for (const i of V[t]) lv[tree[t][i].l]++; W[t] = H.length ? Math.sqrt(Math.max(...lv.slice(2), 1)) : 0; frei -= ENG; sum += W[t]; }
    const wid = t => ENG + (sum ? Math.min(1.35, Math.max(0, frei) * W[t] / sum) : Math.max(0, frei) / 11), rest = TAU - T.TYPES.reduce((a, t) => a + wid(t), 0);
    // Ein Skill, der bisher nur über eine Mutation aufgedeckt ist, hat noch keinen Ast zur Mitte: Er steht weiter außen als sein Ausgangspunkt (r4)
    function lege(t, w, mid, r4) {
      const N = tree[t], X = [], P = [], zeigt = i => V[t].has(i) || N[i].k.some(zeigt); let k = 0;
      (function go(i) { const c = N[i].k.filter(zeigt); if (!c.length) { X[i] = k; k += 1; return; } c.forEach(go); X[i] = c.reduce((a, j) => a + X[j], 0) / c.length; })(0);
      const byL = [[], [], [], [], [], []]; for (const i of V[t]) byL[N[i].l].push(i); let ro = 0; const m = Math.max(1, k - 1), sp = Math.min(w * 0.88, 0.42 + k * 0.2);
      for (let l = 1; l <= 5; l++) {
        const L = byL[l].sort((a, b) => X[a] - X[b]), n = L.length; if (!n) { ro += 165; continue; } if (l === 1) { P[0] = { x: Math.cos(mid) * RAD, y: Math.sin(mid) * RAD, a: mid }; ro = RAD; continue; }
        // Volle Ebenen stehen versetzt in zwei Reihen. Der Ring rückt so weit nach außen, dass alle nebeneinander passen, dann werden zu nahe Nachbarn auseinandergeschoben
        const zz = n > 4 ? 36 : 0, gap = zz ? 64 : GAP, r = Math.max(ro + 165 + zz, ((n - 1) * gap + 80) / w, l === 4 ? r4 + zz : 0), d = gap / r, A = L.map(i => k > 1 ? (X[i] / m - 0.5) * sp : 0), soll = A.reduce((a, b) => a + b, 0) / n;
        for (let q = 1; q < n; q++) A[q] = Math.max(A[q], A[q - 1] + d); const lim = w / 2 - 40 / r; if (A[n - 1] - A[0] > 2 * lim) A.forEach((_, q) => { A[q] = lim * (2 * q / (n - 1) - 1); }); // passt gerade so: gleichmäßig verteilen
        const ist = A.reduce((a, b) => a + b, 0) / n, sh = klemm(soll - ist, -lim - A[0], lim - A[n - 1]); // bleibt im eigenen Bereich
        L.forEach((i, q) => { const R = T.rng(i * 97 + 5), a = mid + A[q] + sh, e = r + (zz ? (q % 2 ? zz : -zz) : (R() - 0.5) * 30); P[i] = { x: Math.cos(a) * e, y: Math.sin(a) * e, a }; }); ro = r + zz;
      }
      return P;
    }
    let a0 = -Math.PI / 2 - wid('Fire') / 2; const wo = {};
    for (const t of T.TYPES) { const w = wid(t); wo[t] = [w, a0 + w / 2]; out[t] = lege(t, ...wo[t], 0); a0 += w + rest / 11; }
    for (const t of T.TYPES) { let r4 = 0; for (const i of V[t]) { const { p, q } = tree[t][i]; if (q && !T.hat(have, t, p) && out[q[0]][q[1]]) r4 = Math.max(r4, Math.hypot(out[q[0]][q[1]].x, out[q[0]][q[1]].y) + 165); } if (r4) out[t] = lege(t, ...wo[t], r4); }
    return out;
  }

  // ---------- Hintergrund ----------
  let skC = null; const SKQ = 1.5; // Verläufe etwas kleiner gemalt: sieht gleich aus, spart viel Zeit (noch kleiner gäbe ein sichtbares Raster)
  function sky(g0, w, h, v, st, t) {
    const cw = Math.ceil(w / SKQ), ch = Math.ceil(h / SKQ); if (!skC) skC = document.createElement('canvas'); if (skC.width !== cw || skC.height !== ch) { skC.width = cw; skC.height = ch; } const g = skC.getContext('2d'); g.setTransform(1 / SKQ, 0, 0, 1 / SKQ, 0, 0); g.globalCompositeOperation = 'source-over';
    const q = g.createRadialGradient(w / 2 - v.x * v.z, h / 2 - v.y * v.z, 0, w / 2, h / 2, Math.max(w, h) * 0.8); q.addColorStop(0, '#161a33'); q.addColorStop(0.45, '#0b0d1c'); q.addColorStop(1, '#05060d'); g.fillStyle = q; g.fillRect(0, 0, w + SKQ, h + SKQ);
    g.globalCompositeOperation = 'lighter';
    T.TYPES.forEach((ty, i) => { // Nebel: je mehr Skills, desto stärker leuchtet die Richtung
      const n = (st.have[ty] || []).length, a = st.pos ? st.pos[ty][0].a : -Math.PI / 2 + i * W32, d = 330 + Math.min(n, 12) * 55, x = w / 2 + (Math.cos(a) * d - v.x) * v.z, y = h / 2 + (Math.sin(a) * d - v.y) * v.z, r = (330 + Math.min(n, 12) * 45) * v.z * 1.25, o = n ? 0.1 + 0.02 * Math.min(n, 8) : 0.035;
      if (x + r < 0 || y + r < 0 || x - r > w || y - r > h) return;
      const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, hex(COL[ty][0], o)); c.addColorStop(0.5, hex(COL[ty][0], o * 0.38)); c.addColorStop(1, hex(COL[ty][0], 0)); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
    });
    g.globalCompositeOperation = 'source-over'; const k = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.72); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = k; g.fillRect(0, 0, w + SKQ, h + SKQ);
    g0.imageSmoothingEnabled = true; g0.drawImage(skC, 0, 0, cw * SKQ, ch * SKQ);
    const R = T.rng(77); g0.fillStyle = '#becdff'; for (let i = 0; i < 170; i++) { const p = 0.12 + R() * 0.3, X = ((R() * 1400 - v.x * v.z * p) % w + w) % w, Y = ((R() * 1400 - v.y * v.z * p) % h + h) % h, z = 0.7 + R() * R() * 2.4; g0.globalAlpha = 0.12 + 0.4 * R() * (0.6 + 0.4 * Math.sin(t * 1.3 + i)); g0.fillRect(X, Y, z, z); } g0.globalAlpha = 1;
  }

  // ---------- Äste ----------
  function curve(a, b, w0, w1, n = 18) {
    const la = Math.hypot(a.x, a.y), lb = Math.hypot(b.x, b.y) || 1, ux = la > 5 ? a.x / la : b.x / lb, uy = la > 5 ? a.y / la : b.y / lb, d = Math.hypot(b.x - a.x, b.y - a.y), c1 = { x: a.x + ux * d * 0.42, y: a.y + uy * d * 0.42 }, c2 = { x: b.x - b.x / lb * d * 0.42, y: b.y - b.y / lb * d * 0.42 }, P = [];
    for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t, x = m * m * m * a.x + 3 * m * m * t * c1.x + 3 * m * t * t * c2.x + t * t * t * b.x, y = m * m * m * a.y + 3 * m * m * t * c1.y + 3 * m * t * t * c2.y + t * t * t * b.y; P.push({ x, y, w: w0 + (w1 - w0) * t }); }
    return P;
  }
  function ribbon(g, P, k, wob) {
    const L = [], R = []; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, w = P[i].w * k * (1 + (wob ? Math.sin(i * 2.1 + P[0].x) * 0.12 : 0)); L.push([P[i].x + nx * w, P[i].y + ny * w]); R.push([P[i].x - nx * w, P[i].y - ny * w]); }
    g.beginPath(); L.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); R.reverse().forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill();
  }
  function bough(g, a, b, l, c, z, t, grow = 1) { // freigeschaltet: dicker Ast mit leuchtendem Kern
    let P = curve(a, b, [0, 15, 11, 8.5, 6.5, 5][l], [0, 11, 8.5, 6.5, 5, 4][l]); if (grow < 1) P = P.slice(0, Math.max(2, Math.ceil(P.length * grow)));
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hex(c[0], 0.035); for (const k of [5.2, 4.3, 3.5, 2.8, 2.2, 1.7]) ribbon(g, P, k); g.restore();
    g.fillStyle = mix(c[2], '#05060d', 0.35); ribbon(g, P, 1.35, true); g.fillStyle = mix(c[2], c[0], 0.42); ribbon(g, P, 1, true);
    g.save(); g.translate(-1.5, -1.5); g.fillStyle = mix(c[0], c[2], 0.2); ribbon(g, P, 0.55); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hex(c[1], 0.75); ribbon(g, P, 0.17);
    if (z > 0.3) for (let i = 0; i < 2; i++) { const q = ((t * 0.45 + i / 2 + l * 0.13) % 1) * (P.length - 1), p = P[Math.floor(q)]; const s = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 15); s.addColorStop(0, hex(c[1], 0.85)); s.addColorStop(1, hex(c[0], 0)); g.fillStyle = s; g.fillRect(p.x - 15, p.y - 15, 30, 30); }
    g.restore();
  }
  function twig(g, a, b, c, z) { const P = curve(a, b, 1, 1); g.lineWidth = Math.max(2.4, 1.1 / z); g.lineCap = 'round'; const q = g.createLinearGradient(a.x, a.y, b.x, b.y); q.addColorStop(0, hex(c[0], 0.75)); q.addColorStop(1, hex(mix(c[0], '#8a90a8', 0.6), 0.5)); g.strokeStyle = q; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); }

  // Mutationsstrang: Doppelhelix in den Farben beider Energien. Läuft zwischen Ebene 3 und 4 entlang, nicht quer durch die Kugeln
  function strang(g, a, b, ca, cb, on, z, t, grow) {
    const ra = Math.hypot(a.x, a.y), rb = Math.hypot(b.x, b.y), wa = Math.atan2(a.y, a.x), dw = Math.atan2(Math.sin(Math.atan2(b.y, b.x) - wa), Math.cos(Math.atan2(b.y, b.x) - wa)), weich = x => x * x * (3 - 2 * x), P = [], n = 90; let len = 0;
    for (let i = 0; i <= n; i++) { const s = i / n, e = weich(klemm((s - 0.1) / 0.8, 0, 1)), m = ra + 74 + (rb - 74 - ra - 74) * e, u = weich(klemm(s / 0.24, 0, 1)), v = weich(klemm((s - 0.76) / 0.24, 0, 1)), r = (ra + (m - ra) * u) * (1 - v) + rb * v, w = wa + dw * e, p = { x: Math.cos(w) * r, y: Math.sin(w) * r }; if (i) len += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y); p.l = len; P.push(p); }
    const Q = P.slice(0, Math.max(2, Math.ceil(P.length * grow))), LA = [], LB = [], dick = Math.max(on ? 5 : 2.6, 1.3 / z), h = Math.max(on ? 11 : 8, 3.2 / z);
    Q.forEach((p, i) => { const c = P[Math.max(0, i - 1)], d = P[Math.min(n, i + 1)], l = Math.hypot(d.x - c.x, d.y - c.y) || 1, k = Math.sin(p.l * 0.062 - (on ? t * 1.6 : 0)) * h, x = -(d.y - c.y) / l * k, y = (d.x - c.x) / l * k; LA.push([p.x + x, p.y + y]); LB.push([p.x - x, p.y - y]); });
    const zug = L => { g.beginPath(); L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); }; g.save(); g.lineCap = g.lineJoin = 'round';
    if (on) { g.globalCompositeOperation = 'lighter'; for (const [k, o] of [[44, 0.06], [28, 0.1]]) { g.lineWidth = k; const q = g.createLinearGradient(a.x, a.y, b.x, b.y); q.addColorStop(0, hex(ca[0], o)); q.addColorStop(1, hex(cb[0], o)); g.strokeStyle = q; zug(Q.map(p => [p.x, p.y])); } g.globalCompositeOperation = 'source-over'; }
    g.lineWidth = dick * 0.5; for (let i = 2; i < Q.length; i += 3) { const q = g.createLinearGradient(...LA[i], ...LB[i]); q.addColorStop(0, hex(ca[1], on ? 0.75 : 0.4)); q.addColorStop(1, hex(cb[1], on ? 0.75 : 0.4)); g.strokeStyle = q; g.beginPath(); g.moveTo(...LA[i]); g.lineTo(...LB[i]); g.stroke(); }
    for (const [L, c] of [[LB, cb], [LA, ca]]) { if (on) { g.lineWidth = dick + 3; g.strokeStyle = '#070812'; zug(L); } g.lineWidth = dick; g.strokeStyle = on ? c[0] : hex(mix(c[0], '#8a90a8', 0.35), 0.8); zug(L); if (on) { g.lineWidth = dick * 0.35; g.strokeStyle = c[1]; zug(L); } }
    g.restore();
  }

  // ---------- Kugeln ----------
  function poly(g, x, y, r, n, w) { g.beginPath(); for (let i = 0; i < n; i++) { const a = w + i / n * TAU; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
  const art = s => s[0] === 'S' ? 'std' : T.info(s).at ? 'atk' : 'typ';
  function frame(g, x, y, r, a) { if (a === 'std') { g.beginPath(); g.arc(x, y, r, 0, TAU); } else if (a === 'typ') poly(g, x, y, r * 1.14, 6, -Math.PI / 2); else poly(g, x, y, r * 1.12, 8, Math.PI / 8); }
  function orb(g, x, y, r, c, on) { // gemalte Glaskugel
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r); if (on) { q.addColorStop(0, mix(c[1], c[0], 0.35)); q.addColorStop(0.45, c[0]); q.addColorStop(1, c[2]); } else { q.addColorStop(0, mix(c[0], '#2a2f45', 0.72)); q.addColorStop(0.6, mix(c[2], '#1a1e30', 0.75)); q.addColorStop(1, '#0d101c'); } g.fillStyle = q;
  }
  function gloss(g, x, y, r, a) { g.fillStyle = 'rgba(255,255,255,' + a + ')'; g.beginPath(); g.ellipse(x - r * 0.28, y - r * 0.5, r * 0.42, r * 0.2, -0.5, 0, TAU); g.fill(); }
  function halo(g, x, y, r, c, o) { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, r * 0.5, x, y, r); q.addColorStop(0, hex(c, o)); q.addColorStop(1, hex(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  const rad = (n, z) => n.l === 1 ? Math.max(SIZE[1], Math.min(50, 14 / z)) : Math.max(SIZE[n.l], Math.min(35, 7.6 / z)); // Kugelgröße im Baum: weit herausgezoomt etwas größer, damit man sie noch erkennt
  function ring2(g, x, y, r, n, ty, on, t) { // Mutation: Ring aus den Farben beider Energien
    g.save(); g.translate(x, y); g.rotate(t * 0.5); g.lineCap = 'round'; g.globalAlpha *= on ? 1 : 0.8; [ty, n.q[0]].forEach((c, i) => { const a = i * Math.PI; for (const [w, f] of [[0.2, '#070812'], [0.11, on ? COL[c][0] : mix(COL[c][0], '#666d8c', 0.25)]]) { g.lineWidth = r * w; g.strokeStyle = f; g.beginPath(); g.arc(0, 0, r * 1.42, a + 0.22, a + Math.PI - 0.22); g.stroke(); } g.fillStyle = COL[c][1]; g.beginPath(); g.arc(Math.cos(a) * r * 1.42, Math.sin(a) * r * 1.42, r * 0.1, 0, TAU); g.fill(); }); g.restore();
  }
  const haloS = {}, sprites = new Map();
  function haloPic(c) { if (haloS[c]) return haloS[c]; const q = haloS[c] = document.createElement('canvas'); q.width = q.height = 64; halo(q.getContext('2d'), 32, 32, 32, c, 1); return q; }
  // Jede Kugel wird je Größe einmal gemalt und dann nur noch kopiert
  function node(g, p, n, ty, on, z, t, sel) {
    const c = COL[ty], root1 = n.l === 1, r = rad(n, z), { x, y } = p, puls = 0.5 + 0.5 * Math.sin(t * 2.6 + p.a * 5), hr = r * (on ? 2.5 : 1.6 + 0.35 * puls), m = g.getTransform(), px = r * Math.hypot(m.a, m.b);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = on ? root1 ? 0.55 : 0.42 : 0.2 + 0.2 * puls; g.drawImage(haloPic(c[0]), x - hr, y - hr, hr * 2, hr * 2); g.restore();
    const q = Math.max(8, Math.pow(1.22, Math.ceil(Math.log(px) / Math.log(1.22)))), key = [ty, root1 ? 0 : n.s, on ? 1 : 0, Math.round(q)].join(); let im = sprites.get(key);
    if (!im) { if (sprites.size > 420) sprites.clear(); im = document.createElement('canvas'); im.width = im.height = Math.ceil(q * 3.1); const G2 = im.getContext('2d'); G2.translate(im.width / 2, im.height / 2); const k = q / SIZE[n.l]; G2.scale(k, k); ball(G2, n, ty, on, SIZE[n.l], q); sprites.set(key, im); }
    if (n.q) ring2(g, x, y, r, n, ty, on, t); const w = im.width / q * r; g.drawImage(im, x - w / 2, y - w / 2, w, w);
    if (sel) { g.strokeStyle = '#ffffff'; g.lineWidth = 2.4 / z; g.setLineDash([10 / z, 6 / z]); g.lineDashOffset = -t * 18 / z; g.beginPath(); g.arc(x, y, r * (n.q ? 1.75 : 1.62), 0, TAU); g.stroke(); g.setLineDash([]); }
  }
  function ball(g, n, ty, on, r, px) { // px: Radius in Bildpunkten, ganz klein ohne Symbol
    const c = COL[ty], root1 = n.l === 1, x = 0, y = 0, a = root1 ? 'std' : art(n.s);
    // Fassung: dunkler Ring, dann Metall in der Typfarbe; besondere Skills sechseckig, Attacken achteckig mit Spitzen
    if (a !== 'std' && px > 13) { g.fillStyle = on ? c[1] : hex(mix(c[0], '#7a80a0', 0.6), 0.8); const m = a === 'typ' ? 6 : 4; for (let i = 0; i < m; i++) { const w = -Math.PI / 2 + i / m * TAU, R = r * (a === 'typ' ? 1.42 : 1.48); g.beginPath(); g.moveTo(x + Math.cos(w) * R, y + Math.sin(w) * R); g.lineTo(x + Math.cos(w + 0.17) * r * 1.13, y + Math.sin(w + 0.17) * r * 1.13); g.lineTo(x + Math.cos(w - 0.17) * r * 1.13, y + Math.sin(w - 0.17) * r * 1.13); g.fill(); } }
    g.fillStyle = '#070812'; frame(g, x, y, r * 1.16, a); g.fill();
    const m = g.createLinearGradient(x - r, y - r, x + r, y + r); if (on) { m.addColorStop(0, c[1]); m.addColorStop(0.5, c[0]); m.addColorStop(1, mix(c[0], c[2], 0.6)); } else { const u = mix(c[0], '#666d8c', 0.62); m.addColorStop(0, mix(u, '#ffffff', 0.22)); m.addColorStop(1, mix(u, '#0a0c18', 0.55)); } g.fillStyle = m; frame(g, x, y, r * 1.07, a); g.fill();
    g.fillStyle = '#070812'; frame(g, x, y, r * 0.92, a); g.fill(); orb(g, x, y, r, c, on); frame(g, x, y, r * 0.86, a); g.fill();
    if (root1) { const s = r * 1.3; g.globalAlpha = on ? 1 : 0.62; if (imgs[ty]) g.drawImage(imgs[ty], x - s / 2, y - s / 2, s, s); g.globalAlpha = 1; }
    else if (px > 9) { const k = MAP[n.s]; g.save(); if (k === 'T') { const s = r * 1.16; g.globalAlpha = on ? 1 : 0.6; g.drawImage(imgs[ty], x - s / 2, y - s / 2, s, s); } else { const s = r * 1.08 / 24; g.translate(x - 12 * s, y - 12 * s); g.scale(s, s); g.lineWidth = 2.1; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = on ? '#0a0b16' : 'transparent'; g.globalAlpha = 0.45; g.translate(0.7, 0.9); g.stroke(P2(k)); g.translate(-0.7, -0.9); g.globalAlpha = on ? 1 : 0.66; g.strokeStyle = on ? '#fff' : '#c4cae0'; g.stroke(P2(k)); } g.restore(); }
    else if (on) { g.fillStyle = c[1]; g.beginPath(); g.arc(x, y, r * 0.4, 0, TAU); g.fill(); }
    if (px > 8) gloss(g, x, y, r * 0.8, on ? 0.38 : 0.13);
  }
  function heart(g, z, t) { // Startkugel: heller Kristall, um den die 11 Energien kreisen
    const r = 62; halo(g, 0, 0, r * 3, '#8fa4ff', 0.5); g.save(); g.rotate(t * 0.12); g.lineWidth = 7; T.TYPES.forEach((ty, i) => { g.strokeStyle = COL[ty][0]; g.beginPath(); g.arc(0, 0, r * 1.26, i * W32 + 0.06, (i + 1) * W32 - 0.06); g.stroke(); }); g.restore();
    g.fillStyle = '#0a0c1c'; g.beginPath(); g.arc(0, 0, r * 1.1, 0, TAU); g.fill(); const q = g.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.05, 0, 0, r); q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, '#c9d6ff'); q.addColorStop(0.75, '#6176d8'); q.addColorStop(1, '#232c6e'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + 0.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(w) * r, Math.sin(w) * r); g.stroke(); } poly(g, 0, 0, r * 0.52, 6, 0.3); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill(); g.stroke(); gloss(g, 0, 0, r, 0.6);
  }

  // ---------- Effekte beim Freischalten, je Energie eine eigene Form. p: 0 bis 1 ----------
  const ease = x => 1 - Math.pow(1 - x, 3), glow = (g, x, y, r, c, o) => { if (o <= 0 || r <= 0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, hex(c, o)); q.addColorStop(1, hex(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const FX = {
    Fire(g, r, p, R, c) { for (let i = 0; i < 26; i++) { const w = i / 26 * TAU + R() * 0.2, h = r * (0.9 + R() * 1.5) * Math.sin(Math.PI * Math.min(1, p * 1.25)), b = r * 0.34, k = R() < 0.4 ? c[1] : c[0], sway = Math.sin(p * 14 + i) * r * 0.18, X = Math.cos(w) * r, Y = Math.sin(w) * r, up = -r * 0.5 * p, ex = Math.cos(w) * (r + h * 0.75) + sway, ey = Math.sin(w) * (r + h * 0.75) + up - h * 0.35, nx = -Math.sin(w) * b, ny = Math.cos(w) * b; const q = g.createRadialGradient(0, 0, r * 0.8, 0, 0, r + h); q.addColorStop(0, hex('#fff3b0', 0.8 * (1 - p * 0.6))); q.addColorStop(0.35, hex(k, 0.6 * (1 - p * 0.5))); q.addColorStop(1, hex('#a01808', 0)); g.fillStyle = q; g.beginPath(); g.moveTo(X + nx, Y + ny); g.quadraticCurveTo(X * 1.35 + nx * 1.3, Y * 1.35 + ny * 1.3 + up * 0.4, ex, ey); g.quadraticCurveTo(X * 1.35 - nx * 1.3, Y * 1.35 - ny * 1.3 + up * 0.4, X - nx, Y - ny); g.fill(); } for (let i = 0; i < 34; i++) { const w = R() * TAU, d = r * (1 + R() * 2.4 * ease(p)); glow(g, Math.cos(w) * d + Math.sin(p * 9 + i) * 5, Math.sin(w) * d - r * 1.5 * p, 3 + R() * 5, R() < 0.5 ? c[1] : c[0], 1 - p); } },
    Water(g, r, p, R, c) { for (let i = 0; i < 3; i++) { const q = p * 1.35 - i * 0.16; if (q <= 0 || q > 1) continue; const e = r * (1 + 2.1 * ease(q)); g.lineWidth = (1 - q) * r * 0.42; g.strokeStyle = hex(i % 2 ? c[1] : c[0], 0.75 * (1 - q)); g.beginPath(); for (let j = 0; j <= 72; j++) { const w = j / 72 * TAU, s = e + Math.sin(w * 9 + p * 8 + i) * r * 0.07; g[j ? 'lineTo' : 'moveTo'](Math.cos(w) * s, Math.sin(w) * s); } g.closePath(); g.stroke(); } for (let i = 0; i < 26; i++) { const w = i / 26 * TAU + R() * 0.2, d = r * (1.1 + (1 + R() * 1.6) * ease(p)), s = r * (0.09 + R() * 0.12) * (1 - p * 0.5), x = Math.cos(w) * d, y = Math.sin(w) * d + r * 1.1 * p * p; g.save(); g.translate(x, y); g.rotate(w + Math.PI / 2); g.fillStyle = hex(R() < 0.5 ? c[1] : c[0], 0.9 * (1 - p * 0.8)); g.beginPath(); g.moveTo(0, s * 2.5); g.bezierCurveTo(s * 0.35, s * 1.3, s * 1.1, s * 0.7, s * 1.1, 0); g.arc(0, 0, s * 1.1, 0, Math.PI, true); g.bezierCurveTo(-s * 1.1, s * 0.7, -s * 0.35, s * 1.3, 0, s * 2.5); g.fill(); g.fillStyle = hex('#ffffff', 0.7 * (1 - p)); g.beginPath(); g.arc(-s * 0.35, -s * 0.3, s * 0.28, 0, TAU); g.fill(); g.restore(); } },
    Grass(g, r, p, R, c) { g.globalCompositeOperation = 'source-over'; g.lineCap = 'round'; const e = ease(Math.min(1, p * 1.5)), o = p > 0.7 ? (1 - p) / 0.3 : 1; for (let i = 0; i < 7; i++) { const w0 = i / 7 * TAU, dir = i % 2 ? 1 : -1; let lx, ly; const N = Math.round(20 * e); for (let j = 0; j <= N; j++) { const q = j / 20, w = w0 + dir * q * 1.5, d = r * (1.05 + q * 1.25 + Math.sin(q * 5 + i) * 0.1), x = Math.cos(w) * d, y = Math.sin(w) * d; if (j) { g.strokeStyle = hex(mix(c[2], c[0], 0.4 + q * 0.5), o); g.lineWidth = r * 0.17 * (1 - q * 0.75); g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); if (j % 4 === 2) leaf(g, x, y, w + dir * (j % 8 === 2 ? 0.7 : 2.2), r * 0.38 * (1 - q * 0.35), j % 8 === 2 ? c[0] : mix(c[0], c[1], 0.55), o); } lx = x; ly = y; } } for (let i = 0; i < 16; i++) { const w = R() * TAU, d = r * (1.2 + 2 * ease(p) * R()); leaf(g, Math.cos(w) * d, Math.sin(w) * d - r * 0.4 * p, w + p * 5, r * 0.2, R() < 0.5 ? c[1] : c[0], 1 - p); } },
    Lightning(g, r, p, R, c) { const f = Math.floor(p * 9), S = T.rng(f * 13 + 5); for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + S() * 0.5, L = r * (1.1 + S() * 1.1) * Math.min(1, p * 5); let x = Math.cos(w) * r, y = Math.sin(w) * r; const P = [[x, y]]; for (let j = 1; j <= 6; j++) { const d = r + L * j / 6, v = w + (S() - 0.5) * 0.55 * (j < 6 ? 1 : 0.4); P.push([Math.cos(v) * d, Math.sin(v) * d]); } for (const [k, a, b] of [[r * 0.3, 0.16, c[0]], [r * 0.12, 0.6, c[0]], [r * 0.045, 1, '#ffffff']]) { g.strokeStyle = hex(b, a * (1 - p * 0.9)); g.lineWidth = k; g.lineJoin = 'miter'; g.beginPath(); P.forEach((q, j) => g[j ? 'lineTo' : 'moveTo'](q[0], q[1])); if (P[3]) { g.moveTo(P[3][0], P[3][1]); g.lineTo(P[3][0] + Math.cos(w + 0.8) * r * 0.55, P[3][1] + Math.sin(w + 0.8) * r * 0.55); } g.stroke(); } glow(g, P[6][0], P[6][1], r * 0.4, c[1], 0.8 * (1 - p)); } g.strokeStyle = hex(c[1], 0.8 * (1 - p)); g.lineWidth = r * 0.09; g.beginPath(); for (let j = 0; j <= 40; j++) { const w = j / 40 * TAU, d = r * 1.25 + (S() - 0.5) * r * 0.24; g[j ? 'lineTo' : 'moveTo'](Math.cos(w) * d, Math.sin(w) * d); } g.closePath(); g.stroke(); },
    Psychic(g, r, p, R, c) { for (let i = 0; i < 4; i++) { const e = r * (1.15 + i * 0.42 + 0.6 * ease(p)), n = 3 + i; g.save(); g.rotate((i % 2 ? -1 : 1) * (p * 2.6 + i)); g.strokeStyle = hex(i % 2 ? c[1] : c[0], 0.85 * (1 - p) ); g.lineWidth = r * 0.075; g.beginPath(); g.arc(0, 0, e, 0, TAU * 0.78); g.stroke(); if (i % 2) { poly(g, 0, 0, e, n, 0); g.stroke(); } for (let j = 0; j < n; j++) { const w = j / n * TAU; glow(g, Math.cos(w) * e, Math.sin(w) * e, r * 0.3, c[1], 0.9 * (1 - p)); } g.restore(); } const o = Math.sin(Math.PI * p); g.strokeStyle = hex('#ffffff', 0.75 * o); g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(-r * 2.5, 0); g.quadraticCurveTo(0, -r * 2.5 * o - 0.1, r * 2.5, 0); g.quadraticCurveTo(0, r * 2.5 * o + 0.1, -r * 2.5, 0); g.stroke(); },
    Fighting(g, r, p, R, c) { const e = ease(p); g.lineWidth = r * 0.34 * (1 - p); g.strokeStyle = hex(c[1], 0.6 * (1 - p)); g.beginPath(); g.arc(0, 0, r * (1.1 + 1.7 * e), 0, TAU); g.stroke(); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 8; i++) { const w = i / 8 * TAU + R() * 0.3, L = r * (0.9 + R() * 1.3) * Math.min(1, p * 4); let q = [Math.cos(w) * r * 1.05, Math.sin(w) * r * 1.05]; g.fillStyle = hex(mix(c[0], '#000000', 0.35), 0.95 * (1 - p)); const nx = -Math.sin(w) * r * 0.13, ny = Math.cos(w) * r * 0.13, mx = Math.cos(w + 0.12) * (r + L * 0.5), my = Math.sin(w + 0.12) * (r + L * 0.5); g.beginPath(); g.moveTo(q[0] + nx, q[1] + ny); g.lineTo(mx + nx * 0.7, my + ny * 0.7); g.lineTo(Math.cos(w - 0.05) * (r + L), Math.sin(w - 0.05) * (r + L)); g.lineTo(mx - nx * 0.7, my - ny * 0.7); g.lineTo(q[0] - nx, q[1] - ny); g.fill(); } for (let i = 0; i < 18; i++) { const w = R() * TAU, d = r * (1.15 + (1.2 + R() * 1.2) * e), s = r * (0.12 + R() * 0.2) * (1 - p * 0.4), x = Math.cos(w) * d, y = Math.sin(w) * d + r * 1.2 * p * p; g.fillStyle = hex(mix(c[0], '#3a2412', 0.35 + R() * 0.4), 1 - p * 0.7); poly(g, x, y, s, 5, R() * 6 + p * 4); g.fill(); g.fillStyle = hex(c[1], 0.45 * (1 - p)); poly(g, x - s * 0.2, y - s * 0.25, s * 0.5, 4, R() * 6); g.fill(); } },
    Darkness(g, r, p, R, c) { g.globalCompositeOperation = 'source-over'; const o = 1 - p * 0.85, e = ease(Math.min(1, p * 1.6)); for (let i = 0; i < 30; i++) { const w = i / 30 * TAU + p * 0.9, d = r * (1.15 + R() * 1.0 * e), s = r * (0.45 + R() * 0.55) * (0.6 + 0.5 * e), x = Math.cos(w) * d, y = Math.sin(w) * d, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, hex('#05030b', 0.75 * o)); q.addColorStop(0.7, hex('#150c26', 0.45 * o)); q.addColorStop(1, hex('#150c26', 0)); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); } g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const Q = [], w0 = i / 9 * TAU; for (let j = 0; j <= 22; j++) { const q = j / 22, w = w0 + q * 2.1 - p * 1.6, d = r * (1.05 + q * 1.75 * e); Q.push({ x: Math.cos(w) * d, y: Math.sin(w) * d, w: r * 0.13 * Math.sin(Math.PI * Math.pow(q, 0.55)) }); } g.fillStyle = hex(c[0], 0.3 * o); ribbon(g, Q, 2); g.fillStyle = hex(c[1], 0.75 * o); ribbon(g, Q, 0.8); } },
    Metal(g, r, p, R, c) { const e = ease(Math.min(1, p * 1.5)); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 12; i++) { const w = i / 12 * TAU + p * 1.1, d = r * (1.35 + 0.75 * e + (i % 2) * 0.32), x = Math.cos(w) * d, y = Math.sin(w) * d, s = r * 0.42; g.save(); g.translate(x, y); g.rotate(w); const q = g.createLinearGradient(-s, -s, s, s); q.addColorStop(0, '#ffffff'); q.addColorStop(0.45, c[0]); q.addColorStop(0.55, '#5c6a7a'); q.addColorStop(1, c[1]); g.globalAlpha = 1 - p * 0.85; g.fillStyle = q; g.beginPath(); g.moveTo(s * 1.35, 0); g.lineTo(-s * 0.35, s * 0.5); g.lineTo(-s * 0.75, 0); g.lineTo(-s * 0.35, -s * 0.5); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,28,38,.8)'; g.lineWidth = r * 0.035; g.stroke(); g.restore(); } g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < 28; i++) { const w = R() * TAU, d = r * (1.1 + 2.3 * R() * ease(p)); g.strokeStyle = hex(R() < 0.5 ? '#ffe6a8' : '#ffffff', 0.9 * (1 - p)); g.lineWidth = r * 0.045; g.beginPath(); g.moveTo(Math.cos(w) * d, Math.sin(w) * d); g.lineTo(Math.cos(w) * (d + r * 0.35), Math.sin(w) * (d + r * 0.35)); g.stroke(); } },
    Dragon(g, r, p, R, c) { const e = ease(Math.min(1, p * 1.4)), o = 1 - p * 0.75; g.globalCompositeOperation = 'source-over'; for (const s of [0, Math.PI]) { const Q = [], n = Math.max(4, Math.round(46 * e)); for (let j = 0; j <= n; j++) { const q = j / 46, w = s + q * 4.6 - p * 1.2, d = r * (1.18 + q * 1.15 + Math.sin(q * 9 + s) * 0.07); Q.push({ x: Math.cos(w) * d, y: Math.sin(w) * d, a: w, w: r * 0.2 * Math.min(1, j / n * 3.2) * (j / n > 0.85 ? 0.85 : 1) }); }
      g.fillStyle = hex(c[1], o); for (let j = 4; j < n - 2; j += 3) { const u = Q[j], k = u.w * 1.1; g.beginPath(); g.moveTo(u.x + Math.cos(u.a) * k * 2.4, u.y + Math.sin(u.a) * k * 2.4); g.lineTo(u.x + Math.cos(u.a + 0.16) * k, u.y + Math.sin(u.a + 0.16) * k); g.lineTo(u.x - Math.sin(u.a) * -k * 0.9, u.y + Math.cos(u.a) * -k * 0.9); g.fill(); }
      g.fillStyle = hex(mix(c[2], '#000000', 0.3), o); ribbon(g, Q, 1.18); g.fillStyle = hex(c[0], o); ribbon(g, Q, 0.95); g.fillStyle = hex(c[1], 0.7 * o); ribbon(g, Q, 0.3);
      const H = Q[Q.length - 1], h = r * 0.34; g.save(); g.translate(H.x, H.y); g.rotate(H.a + Math.PI / 2 - 0.15); g.fillStyle = hex(c[1], o); for (const y of [-1, 1]) { g.beginPath(); g.moveTo(h * 0.1, y * h * 0.5); g.quadraticCurveTo(-h * 0.7, y * h * 0.8, -h * 1.5, y * h * 1.5); g.quadraticCurveTo(-h * 0.9, y * h * 0.4, -h * 0.3, y * h * 0.25); g.fill(); } g.fillStyle = hex(c[0], o); g.beginPath(); g.moveTo(-h * 0.6, 0); g.bezierCurveTo(-h * 0.6, -h * 1.05, h * 0.5, -h * 0.85, h * 1.0, -h * 0.42); g.quadraticCurveTo(h * 1.75, -h * 0.36, h * 1.75, 0); g.quadraticCurveTo(h * 1.75, h * 0.36, h * 1.0, h * 0.42); g.bezierCurveTo(h * 0.5, h * 0.85, -h * 0.6, h * 1.05, -h * 0.6, 0); g.fill(); g.strokeStyle = hex(c[2], 0.8 * o); g.lineWidth = r * 0.03; g.stroke(); g.fillStyle = hex('#fff7d0', o); g.beginPath(); g.ellipse(h * 0.42, -h * 0.4, h * 0.2, h * 0.11, 0.35, 0, TAU); g.fill(); g.beginPath(); g.ellipse(h * 0.42, h * 0.4, h * 0.2, h * 0.11, -0.35, 0, TAU); g.fill(); g.restore(); }
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 24; i++) { const w = R() * TAU, d = r * (1.2 + R() * 1.8 * e); glow(g, Math.cos(w) * d, Math.sin(w) * d, r * 0.13, c[1], 0.85 * (1 - p)); } },
    Colorless(g, r, p, R, c) { const e = ease(p); for (let i = 0; i < 12; i++) { const w = i / 12 * TAU + 0.13, L = r * (i % 2 ? 1.5 : 2.4) * Math.sin(Math.PI * Math.min(1, p * 1.2 + 0.1)), b = 0.1; const q = g.createRadialGradient(0, 0, r, 0, 0, r + L); q.addColorStop(0, hex('#ffffff', 0.85)); q.addColorStop(1, hex(c[0], 0)); g.fillStyle = q; g.beginPath(); g.moveTo(Math.cos(w - b) * r, Math.sin(w - b) * r); g.lineTo(Math.cos(w) * (r + L), Math.sin(w) * (r + L)); g.lineTo(Math.cos(w + b) * r, Math.sin(w + b) * r); g.fill(); } g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 11; i++) { const w = i / 11 * TAU + 0.4, d = r * (1.35 + (0.9 + R() * 0.7) * e); star(g, Math.cos(w) * d, Math.sin(w) * d + r * 0.6 * p * p, r * (0.17 + R() * 0.16), p * 4 + i, hex(R() < 0.5 ? '#ffffff' : '#f3e6bd', 1 - p * 0.85)); } },
    Fairy(g, r, p, R, c) { const e = ease(p); g.lineWidth = r * 0.16 * (1 - p); g.strokeStyle = hex(c[1], 0.8 * (1 - p)); g.beginPath(); g.arc(0, 0, r * (1.1 + 1.4 * e), 0, TAU); g.stroke(); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + p * 1.3, d = r * (1.35 + 0.95 * e + (i % 2) * 0.25), s = r * 0.29 * (1 - p * 0.35); g.save(); g.translate(Math.cos(w) * d, Math.sin(w) * d - r * 0.35 * p); g.rotate(Math.sin(p * 7 + i) * 0.4); g.fillStyle = hex(i % 2 ? c[0] : '#ffa9d8', 1 - p * 0.8); g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 1.7, -s * 0.1, -s * 0.8, -s * 1.2, 0, -s * 0.4); g.bezierCurveTo(s * 0.8, -s * 1.2, s * 1.7, -s * 0.1, 0, s); g.fill(); g.fillStyle = hex('#ffffff', 0.55 * (1 - p)); g.beginPath(); g.arc(-s * 0.4, -s * 0.35, s * 0.17, 0, TAU); g.fill(); g.restore(); } g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const w = R() * TAU, d = r * (1.1 + 2 * R() * e), s = r * (0.1 + R() * 0.24) * (0.5 + 0.5 * Math.sin(p * 20 + i)); spark(g, Math.cos(w) * d, Math.sin(w) * d, s, hex(R() < 0.6 ? '#ffffff' : c[1], 1 - p)); } }
  };
  function leaf(g, x, y, a, s, c, o) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = hex(c, o); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.5, -s * 0.55, s * 1.2, 0); g.quadraticCurveTo(s * 0.5, s * 0.55, 0, 0); g.fill(); g.strokeStyle = 'rgba(10,40,12,' + 0.5 * o + ')'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
  function star(g, x, y, s, a, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const w = a + i / 10 * TAU, r = i % 2 ? s * 0.45 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * r, y + Math.sin(w) * r); } g.closePath(); g.fill(); }
  function spark(g, x, y, s, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); }
  function burst(g, ty, x, y, r, p) { const c = COL[ty]; g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, r * 3.4, c[0], 0.6 * (1 - p)); if (p < 0.25) glow(g, 0, 0, r * 2.4, '#ffffff', 0.9 * (1 - p * 4)); FX[ty](g, r, p, T.rng(9), c); g.restore(); }

  // ---------- Alles zusammen. st = { tree, pos, have }, v = { x, y, z }, o = { t, sel: [Typ, Nr], fx: { ty, i, p }, neu: 0 bis 1 (frisch Aufgedecktes blendet ein), neuK: Set } ----------
  function draw(g, w, h, st, v, o = {}) {
    const t = o.t || 0; g.save(); sky(g, w, h, v, st, t); g.translate(w / 2, h / 2); g.scale(v.z, v.z); g.translate(-v.x, -v.y);
    const O = { x: 0, y: 0 }, all = [], W = w / 2 / v.z + 90, H2 = h / 2 / v.z + 90, da = (a, b) => Math.min(a.x, b.x) < v.x + W && Math.max(a.x, b.x) > v.x - W && Math.min(a.y, b.y) < v.y + H2 && Math.max(a.y, b.y) > v.y - H2;
    const ast = (ty, i) => st.tree[ty][i].p < 0 || T.hat(st.have, ty, st.tree[ty][i].p), von = (ty, i) => { const n = st.tree[ty][i]; return n.p < 0 ? O : ast(ty, i) || !n.q ? st.pos[ty][n.p] : st.pos[n.q[0]][n.q[1]]; }, q = o.neu == null ? 1 : o.neu, frisch = (ty, i) => q < 1 && o.neuK && o.neuK.has(ty + i);
    for (const ty of T.TYPES) { const P = st.pos[ty], H = st.have[ty] || []; for (const i of T.open(st.tree, st.have, ty)) { const a = von(ty, i), b = P[i]; if (!da(a, b)) continue; const f = frisch(ty, i); if (f && q <= 0) continue; if (f) { g.save(); g.globalAlpha = q; } if (ast(ty, i)) twig(g, a, f ? { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q } : b, COL[ty], v.z); if (f) g.restore(); all.push([ty, i, false]); } for (const i of H) if (da(von(ty, i), P[i])) all.push([ty, i, true]); }
    for (const l of [5, 4, 3, 2, 1]) for (const [ty, i, on] of all) if (on && st.tree[ty][i].l === l && ast(ty, i)) bough(g, von(ty, i), st.pos[ty][i], l, COL[ty], v.z, t, o.fx && o.fx.ty === ty && o.fx.i === i ? Math.min(1, o.fx.p * 3) : 1);
    for (const [ty, i, on] of all) { const m = st.tree[ty][i].q; if (!m || !T.hat(st.have, ...m)) continue; const a = st.pos[m[0]][m[1]], b = st.pos[ty][i], ist = (x, y) => o.fx && o.fx.ty === x && o.fx.i === y, k = [g, a, b, COL[m[0]], COL[ty]]; // Mutationsstränge
      const neu = ist(...m) ? q : 1; if (neu <= 0) continue; if (!on || ist(ty, i)) strang(...k, false, v.z, t, neu); if (on) strang(...k, true, v.z, t, ist(ty, i) ? Math.min(1, o.fx.p * 3) : neu); }
    if (da(O, O)) heart(g, v.z, t);
    for (const on of [false, true]) for (const [ty, i, x] of all) if (x === on) { let p = st.pos[ty][i]; if (!da(p, p)) continue; const f = frisch(ty, i); if (f) { const a = von(ty, i); g.save(); g.globalAlpha = q; p = { x: a.x + (p.x - a.x) * q, y: a.y + (p.y - a.y) * q, a: p.a }; } node(g, p, st.tree[ty][i], ty, on, v.z, t, o.sel && o.sel[0] === ty && o.sel[1] === i); if (f) g.restore(); }
    if (o.fx) { const p = st.pos[o.fx.ty][o.fx.i], n = st.tree[o.fx.ty][o.fx.i], z = 1 + 0.35 * Math.sin(Math.PI * Math.min(1, o.fx.p * 2.6)); burst(g, o.fx.ty, p.x, p.y, rad(n, v.z) * 1.12, o.fx.p); if (n.q && o.fx.p > 0.12) burst(g, n.q[0], p.x, p.y, rad(n, v.z) * 1.5, (o.fx.p - 0.12) / 0.88); g.save(); g.translate(p.x, p.y); g.scale(z, z); node(g, { x: 0, y: 0, a: p.a }, n, o.fx.ty, true, v.z, t); g.restore(); }
    g.restore();
  }
  // Ansicht, in die alles Sichtbare passt (oder ein einzelner Zweig). rand: [oben, rechts, unten, links] in Bildpunkten, den die Oberfläche verdeckt
  function fit(st, w, h, ty, pad = 60, rand = [0, 0, 0, 0], max = 1.1) {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const put = p => { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); }; if (!ty) put({ x: 0, y: 0 });
    for (const q of ty ? [ty] : T.TYPES) { const H = st.have[q] || []; for (const i of [...H, ...T.open(st.tree, st.have, q)]) put(st.pos[q][i]); }
    const [o, r, u, l] = rand, z = Math.min(max, (w - l - r) / (b - a + pad * 2), (h - o - u) / (d - c + pad * 2)); return { x: (a + b) / 2 + (r - l) / 2 / z, y: (c + d) / 2 + (u - o) / 2 / z, z };
  }

  // ---------- Bedienung ----------
  // open(el, o): Baum im Element el zeigen. o: tree, have() und frei() (Stand des Runs), an (Typ, auf den gleich gezoomt wird), de (Typnamen), wer(skill, typ) → [Text, trifft zu], geht(typ, nr) → Energien, mit denen man ihn gerade bezahlen kann, nimm(typ, nr, energie) → true, zu(), ruhig (Bewegung reduzieren)
  let A = null; const X = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>', esc = x => String(x).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), ZMIN = 0.12, ZMAX = 2.4, FXT = 1.5, NEUT = 0.75;
  function open(el, o) {
    close(true); el.hidden = false; el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="stT"><div><b>Skilltree</b><small aria-live="polite"></small></div><button class="stX" data-st="x" aria-label="Skilltree schließen">' + X('M6 6l12 12M18 6L6 18') + '</button></div><div class="stZ"><button data-st="+" aria-label="Vergrößern">' + X('M12 5v14M5 12h14') + '</button><button data-st="-" aria-label="Verkleinern">' + X('M5 12h14') + '</button><button data-st="0" aria-label="Alles zeigen">' + X('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5') + '</button></div><div class="stU"><div class="stK" hidden></div><div class="stL" role="group" aria-label="Zweige"></div></div><div class="stS"></div>';
    const cv = el.querySelector('canvas'), S = { el, o, cv, g: cv.getContext('2d'), st: { tree: o.tree, have: o.have(), pos: null }, v: null, ziel: null, sel: null, fx: null, von: null, an: null, t0: performance.now(), pt: new Map(), raf: 0, letzt: 0, dirty: true, vx: 0, vy: 0 }; A = S;
    S.st.pos = place(S.st.tree, S.st.have); S.ro = new ResizeObserver(() => { groesse(); if (S.v && !S.beruehrt) S.v = blick(S.an); S.dirty = true; }); S.ro.observe(el);
    groesse(); leiste(); kopf(); S.v = blick(null); const f = o.an || o.frei()[0]; if (f) { S.an = f; leiste(); fahr(blick(f), o.ruhig ? 0 : 700); }
    el.onclick = klick; cv.onpointerdown = runter; cv.onpointermove = zieh; cv.onpointerup = cv.onpointercancel = hoch; cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), e.offsetX, e.offsetY); }; el.onkeydown = taste;
    warm(() => { sprites.clear(); if (A === S) S.dirty = true; }); S.raf = requestAnimationFrame(bild); el.tabIndex = -1; el.focus({ preventScroll: true }); return S;
  }
  function close(still) { const S = A; if (!S) return; A = null; cancelAnimationFrame(S.raf); S.ro.disconnect(); S.el.hidden = true; S.el.innerHTML = ''; sprites.clear(); if (!still) S.o.zu && S.o.zu(); }
  function groesse() { const S = A, w = S.el.clientWidth, h = S.el.clientHeight, d = Math.min(2, root.devicePixelRatio || 1); S.w = w; S.h = h; S.d = d; if (S.cv.width !== Math.round(w * d) || S.cv.height !== Math.round(h * d)) { S.cv.width = Math.round(w * d); S.cv.height = Math.round(h * d); } S.el.classList.toggle('quer', w > h * 1.15 && h < 560); }
  const raender = () => { const S = A, k = S.el.querySelector('.stK'), q = S.el.classList.contains('quer'), kh = k.hidden ? 0 : k.offsetHeight + 10; return q ? [58, k.hidden ? 66 : k.offsetWidth + 24, 62, 12] : [76, 14, 76 + kh, 14]; };
  const blick = ty => fit(A.st, A.w, A.h, ty, ty ? 74 : 80, raender(), ty ? 1.05 : 1);
  function fahr(z, ms) { const S = A; S.vx = S.vy = 0; if (!ms || S.o.ruhig) { S.v = z; S.ziel = null; } else S.ziel = { a: { ...S.v }, b: z, t: performance.now(), ms }; S.dirty = true; }
  function zoom(f, x = A.w / 2, y = A.h / 2, ms) { const S = A, v = S.ziel ? S.ziel.b : S.v, z = klemm(v.z * f, ZMIN, ZMAX), k = 1 / v.z - 1 / z, n = { x: v.x + (x - S.w / 2) * k, y: v.y + (y - S.h / 2) * k, z }; S.beruehrt = true; fahr(n, ms || 0); }
  function kopf(txt) { const S = A, f = S.o.frei(), n = Object.values(S.st.have).reduce((a, l) => a + l.length, 0), z = t => S.o.zahl(t); S.el.querySelector('small').textContent = txt || (f.length ? f.length === 1 ? (z(f[0]) > 1 ? S.o.de[f[0]] + ': Wähle ' + z(f[0]) + ' Skills' : S.o.wort[f[0]] + '-Energie: Wähle einen Skill') : 'Wähle Skills: ' + f.map(t => S.o.de[t]).join(', ') : n ? n + (n === 1 ? ' Skill' : ' Skills') + ' freigeschaltet' : 'Sammle Energien, um Skills freizuschalten'); }
  function leiste() { const S = A, f = S.o.frei(); S.el.querySelector('.stL').innerHTML = T.TYPES.map(t => { const n = (S.st.have[t] || []).length; return '<button data-zw="' + t + '" class="' + (n || f.includes(t) ? '' : 'aus') + (S.an === t ? ' an' : '') + (f.includes(t) ? ' frei' : '') + '" aria-label="' + S.o.de[t] + ', ' + n + (n === 1 ? ' Skill' : ' Skills') + (f.includes(t) ? ', Wahl offen' : '') + '">' + root.ClArt.energy(t) + (n ? '<i>' + n + '</i>' : '') + '</button>'; }).join(''); vorlesen(); }
  function vorlesen() { // Auswahl auch per Tastatur und Vorleseprogramm: die aufgedeckten Skills als unsichtbare Knöpfe
    const S = A, L = S.o.frei(); S.el.querySelector('.stS').innerHTML = [...new Set((L.length ? L.flatMap(e => T.options(S.st.tree, S.st.have, e)) : S.an ? T.open(S.st.tree, S.st.have, S.an).map(i => [S.an, i]) : []).map(x => x.join(':')))].map(x => { const [t, i] = x.split(':'), n = S.st.tree[t][i]; return '<button data-sk="' + x + '">' + S.o.de[t] + ', Ebene ' + n.l + (n.q ? ', Mutation' : '') + ': ' + esc(T.info(n.s).d) + '</button>'; }).join('');
  }
  function karte(fertig) { // Infokarte unten: Skill, für wen er wirkt, Freischalten
    const S = A, k = S.el.querySelector('.stK'); if (!S.sel) { k.hidden = true; k.innerHTML = ''; return; }
    const [t, i] = S.sel, n = S.st.tree[t][i], f = T.info(n.s), on = T.hat(S.st.have, t, i), geht = S.o.geht(t, i), [wer, ja] = S.o.wer(n.s, t);
    k.hidden = false; k.style.setProperty('--c', COL[t][0]); k.style.setProperty('--h', mix(COL[t][0], '#ffffff', 0.28));
    k.innerHTML = '<div class="stI"><canvas width="132" height="132"></canvas><div><p>' + esc(f.d) + '</p><small>' + S.o.de[t] + ', Ebene ' + n.l + (on ? ' · <b>Freigeschaltet</b>' : '') + '</small>' + (n.q ? '<small class="mu">Mutation aus ' + S.o.de[t] + ' und ' + S.o.de[n.q[0]] + '</small>' : '') + '<small class="' + (ja ? 'ja' : '') + '">' + esc(wer) + '</small></div></div>' + (fertig ? '<button class="stGo" data-st="weiter">Weiter</button>' : on ? '' : geht.length ? '<div class="stGos">' + geht.map((e, k) => '<button class="stGo"' + (k ? '' : ' id="sktGo"') + ' data-st="go" data-mit="' + e + '">' + root.ClArt.energy(e) + (geht.length > 1 ? '<span><i>Mit </i>' + S.o.de[e] + '</span>' : 'Freischalten') + '</button>').join('') + '</div>' : '<p class="stNo">Dafür brauchst du eine ' + T.pays(S.st.tree, t, i).map(e => S.o.wort[e] + '-').join(' oder ').replace(/-$/, '') + '-Energie.</p>');
    const g = k.querySelector('canvas').getContext('2d'); g.translate(66, 66); const m = 40 / SIZE[n.l]; g.scale(m, m); if (n.q) ring2(g, 0, 0, SIZE[n.l], n, t, on, 0.6); ball(g, n, t, on, SIZE[n.l], 40);
  }
  function waehle(t, i, ohneFahrt) {
    const S = A; S.sel = [t, i]; S.an = t; S.el.querySelectorAll('[data-zw]').forEach(b => b.classList.toggle('an', b.dataset.zw === t)); karte(); kopf(); S.dirty = true; if (ohneFahrt) return;
    const p = S.st.pos[t][i], v = S.ziel ? S.ziel.b : S.v, [o, r, u, l] = raender(), z = v.z < 0.55 ? 0.8 : v.z, x = S.w / 2 + (p.x - v.x) * z, y = S.h / 2 + (p.y - v.y) * z, m = 46; // nur fahren, wenn der Skill zu klein oder verdeckt ist
    if (z !== v.z || x < l + m || x > S.w - r - m || y < o + m || y > S.h - u - m) { S.beruehrt = true; fahr({ x: p.x + (r - l) / 2 / z, y: p.y + (u - o) / 2 / z, z }, 420); }
  }
  function frei(mit) {
    const S = A, [t, i] = S.sel || []; if (t == null || S.fx || !S.o.nimm(t, i, mit)) return;
    const alt = S.st.pos, vor = new Set(T.TYPES.flatMap(q => [...(S.st.have[q] || []), ...T.open(S.st.tree, S.st.have, q)].map(j => q + j)));
    S.st = { tree: S.st.tree, have: S.o.have(), pos: null }; const neu = place(S.st.tree, S.st.have); S.st.pos = neu; S.neuK = new Set(); const frisch = []; for (const q of T.TYPES) for (const j of T.open(S.st.tree, S.st.have, q)) if (!vor.has(q + j)) { S.neuK.add(q + j); frisch.push([q, j]); }
    if (!S.o.ruhig) { S.von = {}; for (const q of T.TYPES) S.von[q] = neu[q].map((p, j) => alt[q][j] || p); S.st.pos = S.von; S.nach = neu; S.fx = { ty: t, i, t: performance.now() }; } else S.neuK = null;
    const n = frisch.length, mu = frisch.find(([q]) => q !== t); kopf(mu ? 'Mutation entdeckt: Strang zu ' + S.o.de[mu[0]] : n ? n + (n === 1 ? ' neuer Skill' : ' neue Skills') + ' aufgedeckt' : 'Ende des Astes erreicht'); leiste(); const L = S.o.frei(); karte(true); if (L.length) { S.el.querySelector('[data-st="weiter"]').textContent = 'Nächsten Skill wählen'; }
    try { navigator.vibrate && navigator.vibrate([18, 40, 60]); } catch (e) { }
    // Blick so, dass der neue Skill und alles frisch Aufgedeckte zu sehen sind
    const P = [neu[t][i], ...frisch.map(([q, j]) => neu[q][j])], a = Math.min(...P.map(p => p.x)), b = Math.max(...P.map(p => p.x)), c = Math.min(...P.map(p => p.y)), d = Math.max(...P.map(p => p.y)), [ro, rr, ru, rl] = raender(), z = klemm(Math.min((S.w - rl - rr) / (b - a + 170), (S.h - ro - ru) / (d - c + 190)), 0.4, 1);
    S.beruehrt = true; fahr({ x: (a + b) / 2 + (rr - rl) / 2 / z, y: (c + d) / 2 + (ru - ro) / 2 / z, z }, 800); S.sel = null; S.fertig = [t, i];
  }
  function klick(e) {
    e.stopPropagation(); const S = A, b = e.target.closest('button'); if (!S || !b) return; const d = b.dataset;
    if (d.st === 'x') return close(); if (d.st === '+') return zoom(1.5, S.w / 2, S.h / 2, 220); if (d.st === '-') return zoom(1 / 1.5, S.w / 2, S.h / 2, 220);
    if (d.st === '0') { S.sel = null; karte(); S.an = null; S.beruehrt = false; S.el.querySelectorAll('.an').forEach(x => x.classList.remove('an')); return fahr(blick(null), 520); }
    if (d.st === 'go') return frei(d.mit); if (d.st === 'weiter') { const L = S.o.frei(); if (!L.length) return close(); S.sel = null; karte(); kopf(); S.an = L[0]; leiste(); S.beruehrt = false; return fahr(blick(L[0]), 520); }
    if (d.sk) { const [t, i] = d.sk.split(':'); return waehle(t, +i); }
    if (d.zw) { S.sel = null; S.an = d.zw; karte(); kopf(); S.beruehrt = false; S.el.querySelectorAll('[data-zw]').forEach(x => x.classList.toggle('an', x === b)); vorlesen(); return fahr(blick(d.zw), 520); }
  }
  function taste(e) { const k = e.key, S = A; if (!S) return; if (k === 'Escape') { e.stopPropagation(); close(); } else if (k === '+' || k === '-') zoom(k === '+' ? 1.3 : 1 / 1.3); else { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return; e.preventDefault(); S.beruehrt = true; fahr({ x: S.v.x + d[0] * 90 / S.v.z, y: S.v.y + d[1] * 90 / S.v.z, z: S.v.z }, 0); } }
  // Finger: ein Finger zieht (mit Nachlauf), zwei Finger zoomen, Antippen wählt, doppeltes Antippen vergrößert
  const ort = e => { const b = A.el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  function runter(e) { const S = A, p = ort(e); if (e.button) return; try { S.cv.setPointerCapture(e.pointerId); } catch (x) { } if (S.ziel) { S.ziel = null; } S.vx = S.vy = 0; S.pt.set(e.pointerId, p); if (S.pt.size === 1) S.tipp = { ...p, t: performance.now(), weg: 0 }; else S.tipp = null; }
  function zieh(e) {
    const S = A, a = S && S.pt.get(e.pointerId); if (!a) return; const p = ort(e), dx = p.x - a.x, dy = p.y - a.y;
    if (S.pt.size === 1) { if (S.tipp) { S.tipp.weg = Math.max(S.tipp.weg, Math.hypot(p.x - S.tipp.x, p.y - S.tipp.y)); if (S.tipp.weg < 7) return; } S.v = { x: S.v.x - dx / S.v.z, y: S.v.y - dy / S.v.z, z: S.v.z }; const n = performance.now(), dt = Math.max(8, n - (S.zt || n - 16)); S.zt = n; S.vx = S.vx * 0.6 + dx / dt * 0.4; S.vy = S.vy * 0.6 + dy / dt * 0.4; }
    else if (S.pt.size === 2) { const [q] = [...S.pt.entries()].filter(([k]) => k !== e.pointerId).map(x => x[1]), d0 = Math.hypot(a.x - q.x, a.y - q.y) || 1, d1 = Math.hypot(p.x - q.x, p.y - q.y) || 1, m0 = { x: (a.x + q.x) / 2, y: (a.y + q.y) / 2 }, m1 = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; S.v = { x: S.v.x - (m1.x - m0.x) / S.v.z, y: S.v.y - (m1.y - m0.y) / S.v.z, z: S.v.z }; zoom(d1 / d0, m1.x, m1.y); }
    S.pt.set(e.pointerId, p); S.beruehrt = true; grenze(); S.dirty = true;
  }
  function grenze() { const S = A; let R = 420; for (const t of T.TYPES) for (const p of S.st.pos[t]) if (p) R = Math.max(R, Math.hypot(p.x, p.y) + 120); const d = Math.hypot(S.v.x, S.v.y); if (d > R) { S.v.x *= R / d; S.v.y *= R / d; S.vx = S.vy = 0; } } // der Baum lässt sich nicht aus dem Bild schieben
  function hoch(e) {
    const S = A; if (!S || !S.pt.delete(e.pointerId)) return; const T0 = S.tipp, n = performance.now(); if (S.pt.size) { S.tipp = null; S.vx = S.vy = 0; return; }
    if (n - (S.zt || 0) > 70 || S.o.ruhig) S.vx = S.vy = 0; S.tipp = null; if (!T0 || T0.weg >= 7 || e.type !== 'pointerup' || S.fx) return; S.vx = S.vy = 0;
    const p = ort(e), wx = S.v.x + (p.x - S.w / 2) / S.v.z, wy = S.v.y + (p.y - S.h / 2) / S.v.z; let best = null, bd = 1e9;
    for (const t of T.TYPES) { const N = S.st.tree[t]; for (const i of [...S.st.have[t] || [], ...T.open(S.st.tree, S.st.have, t)]) { const q = S.st.pos[t][i], d = Math.hypot(q.x - wx, q.y - wy) * S.v.z - rad(N[i], S.v.z) * S.v.z; if (d < bd) { bd = d; best = [t, i]; } } }
    if (best && bd < 16) return waehle(...best);
    if (S.letztTipp && n - S.letztTipp < 320) { S.letztTipp = 0; return zoom(1.8, p.x, p.y, 260); } S.letztTipp = n;
    if (S.sel) { S.sel = null; karte(); kopf(); S.dirty = true; }
  }
  const sanft = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function bild(now) {
    const S = A; if (!S) return; S.raf = requestAnimationFrame(bild); if (document.hidden) return;
    const rege = S.ziel || S.fx || S.pt.size || Math.abs(S.vx) + Math.abs(S.vy) > 0.02 || S.dirty; if (!rege && (S.o.ruhig || now - S.letzt < 32)) return; // in Ruhe höchstens 30 Bilder pro Sekunde, bei „Bewegung reduzieren“ keins
    const dt = Math.min(50, now - (S.letzt || now)); S.letzt = now; S.dirty = false;
    if (S.ziel) { const q = klemm((now - S.ziel.t) / S.ziel.ms, 0, 1), e = sanft(q), { a, b } = S.ziel, z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * e), f = Math.abs(1 / b.z - 1 / a.z) < 1e-6 ? e : (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z); S.v = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z }; if (q >= 1) S.ziel = null; }
    else if (!S.pt.size && Math.abs(S.vx) + Math.abs(S.vy) > 0.02) { S.v = { x: S.v.x - S.vx * dt / S.v.z, y: S.v.y - S.vy * dt / S.v.z, z: S.v.z }; const k = Math.exp(-dt / 190); S.vx *= k; S.vy *= k; grenze(); }
    let fx = null, neu = null;
    if (S.fx) { const q = (now - S.fx.t) / 1000, e = sanft(klemm(q / 0.8, 0, 1)); // der Baum macht dem neuen Ast Platz
      S.st.pos = {}; for (const t of T.TYPES) S.st.pos[t] = S.nach[t].map((p, j) => { const a = S.von[t][j]; return { x: a.x + (p.x - a.x) * e, y: a.y + (p.y - a.y) * e, a: p.a }; });
      fx = { ty: S.fx.ty, i: S.fx.i, p: Math.min(1, q / FXT) }; neu = klemm((q - 0.45) / NEUT, 0, 1); neu = 1 - Math.pow(1 - neu, 3); if (q >= FXT) { S.fx = fx = null; S.st.pos = S.nach; neu = null; } }
    S.g.setTransform(S.d, 0, 0, S.d, 0, 0); draw(S.g, S.w, S.h, S.st, S.v, { t: S.o.ruhig ? 1 : (now - S.t0) / 1000, sel: S.sel, fx, neu, neuK: S.neuK });
  }
  root.SkilltreeUI = { COL, G, MAP, warm, place, draw, fit, burst, node, ball, sky, open, close, waehle: (t, i) => A && waehle(t, i), get an() { return !!A; }, _S: () => A };
})(self);
