// Wetterinstitut (Hoenn-Event, Jan, 02.01.2027): Man legt das Wetter für die nächsten 5 Kämpfe fest. Dazu kann Formeo mitkommen, das seinen Typ mit dem Wetter wechselt.
// Oben die Regeln (ohne DOM, in Node testbar), darunter Zeichnungen und Szene. Prüfen: node tools/wetter-pruefen.js [--regeln] [Bildordner]
// run.wetter = { k: Wetter, n: so viele Kämpfe noch } · e = run.event: sel = gerade angetippt, k = eingestellt, leg = Formeo, wenn es mitkommen kann
(function (root) {
  'use strict';
  const KAEMPFE = 5, WETTER = ['sun', 'rain', 'hail', 'storm', 'sandstorm', 'blizzard', 'fog', 'dark'];
  // Formeo: eine Karte (ID), deren Werte mit der Form wechseln. Typ, Bild und Attacke kommen von der Karte der Form. Sie liegt in run.gast, form = aktuelle Form. eis: zählt im Kampf als Eis statt Wasser
  const ID = 'swsh6-121', IMG = 'https://assets.tcgdex.net/de/swsh/swsh6/';
  const karte = (form, nr, name, en, type, dmg, atk, atkEn, weak, x) => ({ id: ID, form, name, en, img: IMG + nr + '/low.webp', type, hp: 70, dmg, atk, atkEn, retreat: 0, weak: [weak], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false, ...x });
  const FORMEN = { // Regenform: Die Karte trifft alle mit 20, hier 120 wie die Schneeform; auch die Sonnenform (Karte: 150) hat 120, damit keine Form stärker ist
    normal: karte('normal', 121, 'Formeo', 'Castform', 'Colorless', 80, 'Wetterkraft', 'Weather Force', 'Fighting'),
    sonne: karte('sonne', 22, 'Formeo', 'Sunny Castform', 'Fire', 120, 'Hochdruckstoß', 'High-Pressure Blast', 'Water'),
    regen: karte('regen', 33, 'Formeo', 'Rain Castform', 'Water', 120, 'Regenfall', 'Rainfall', 'Lightning'),
    schnee: karte('schnee', 34, 'Formeo', 'Snow-cloud Castform', 'Water', 120, 'Frosttaifun', 'Frosty Typhoon', 'Metal', { eis: true })
  };
  const FORM_N = { normal: 'Normalform', sonne: 'Sonnenform', regen: 'Regenform', schnee: 'Schneeform' }; // im Spiel heißt es immer nur Formeo
  const formVon = k => ({ sun: 'sonne', rain: 'regen', storm: 'regen', hail: 'schnee', blizzard: 'schnee' })[k] || 'normal';
  const plan = run => run && run.wetter && run.wetter.n > 0 ? run.wetter : null;
  function setzen(run, k) { if (!WETTER.includes(k)) return false; run.wetter = { k, n: KAEMPFE }; return true; }
  function nachKampf(run) { const w = plan(run); if (!w || --w.n > 0) return null; delete run.wetter; return w.k; } // Rückgabe: Wetter, das gerade aufgehört hat
  const hole = run => { run.gast = { ...(run.gast || {}), [ID]: { ...FORMEN.normal } }; };
  // Form an das Wetter k anpassen. Rückgabe: die neue Karte, wenn sich etwas geändert hat
  function wechsel(run, k) { const c = run && run.gast && run.gast[ID], f = formVon(k); if (!c || !c.form || c.form === f) return null; return run.gast[ID] = { ...FORMEN[f] }; }

  // ---------- Zeichen der Wetter ----------
  const WOLKE = (c, y = 0) => '<path transform="translate(0 ' + y + ')" d="M12 29a7 7 0 0 1 .6-14 10 10 0 0 1 19-1.500A7.800 7.800 0 0 1 36 29z" fill="' + c + '"/>';
  const strich = (L, c, w = 2.6) => L.map(([x, y, a, b]) => '<path d="M' + x + ' ' + y + 'l' + a + ' ' + b + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>').join('');
  const flocke = (x, y, r) => strich([0, 60, 120].map(w => { const a = w * Math.PI / 180, c = Math.cos(a) * r, s = Math.sin(a) * r; return [(x - c).toFixed(1), (y - s).toFixed(1), (2 * c).toFixed(1), (2 * s).toFixed(1)]; }), '#fff', 1.7);
  const ZEICHEN = {
    sun: '<circle cx="23" cy="23" r="9.500" fill="#ffc93a"/>' + Array.from({ length: 8 }, (_, i) => '<path d="M23 3.500v5.500" transform="rotate(' + i * 45 + ' 23 23)" stroke="#ffb02a" stroke-width="3.400" stroke-linecap="round"/>').join(''),
    rain: WOLKE('#a9bccf') + strich([[14, 33, -2.500, 7], [23, 33, -2.500, 7], [32, 33, -2.500, 7]], '#4fb0ff', 3),
    hail: WOLKE('#a9bccf') + [[13, 35], [23, 39], [33, 35]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3.300" fill="#dff6ff" stroke="#7cc6ec" stroke-width="1.200"/>').join(''),
    storm: WOLKE('#77809a') + '<path d="M25 24l-8 11h6l-3 9 10-13h-6l4-7z" fill="#ffd93a"/>',
    sandstorm: strich([[7, 13, 26, 0], [13, 20.500, 27, 0], [5, 28, 28, 0], [14, 35.500, 20, 0]], '#e0b062', 3.600),
    blizzard: WOLKE('#c8d8ea', -3) + flocke(13, 35, 4.500) + flocke(24, 39, 4.500) + flocke(35, 34, 4.500),
    fog: strich([[9, 14, 28, 0], [5, 21, 32, 0], [11, 28, 30, 0], [7, 35, 26, 0]], '#c6d0d8', 3.600),
    dark: '<path d="M30 5.500a18 18 0 1 0 11 24A15 15 0 0 1 30 5.500z" fill="#8d7be0"/>' + [[34, 14], [40, 21]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="1.500" fill="#e8e0ff"/>').join('')
  };
  const zeichen = (k, cls = '') => '<svg class="wiZ ' + cls + '" viewBox="0 0 46 46" fill="none" aria-hidden="true">' + ZEICHEN[k] + '</svg>';
  const FARBE = { sun: '#ffb13a', rain: '#4fa6f0', hail: '#8fd8f4', storm: '#ffd93a', sandstorm: '#e0b062', blizzard: '#cfe6ff', fog: '#b9c6cf', dark: '#8d7be0' };

  // ---------- Das Institut am Fluss ---------- 400 × 300, das Wetter blendet weich über
  const HIMMEL = { // oben, unten, Licht auf der Landschaft (Farbe, Stärke)
    sun: ['#2f8fe6', '#ffe9b0', '#ffcf70', 0.16], rain: ['#4c6178', '#9db3c2', '#2f4a66', 0.34], hail: ['#5d7f9c', '#cfe3ee', '#8fb8d4', 0.26], storm: ['#20243c', '#5c5f82', '#171a34', 0.52],
    sandstorm: ['#a87434', '#edc888', '#d09a48', 0.42], blizzard: ['#8ea6be', '#eef5fb', '#dcebf7', 0.5], fog: ['#98a6af', '#dfe6e8', '#c4cfd4', 0.34], dark: ['#07070f', '#211c3e', '#05050f', 0.68]
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const misch = (A, i) => { let s = 0; const c = [0, 0, 0]; for (const k of WETTER) if (A[k] > 0) { s += A[k]; rgb(HIMMEL[k][i]).forEach((v, j) => { c[j] += v * A[k]; }); } return 'rgb(' + c.map(v => Math.round(v / (s || 1))).join() + ')'; };
  const zuf = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function huegel(g, c, y, h, f, v) { g.fillStyle = c; g.beginPath(); g.moveTo(-240, 320); for (let x = -240; x <= 640; x += 8) g.lineTo(x, y - Math.sin(x * f + v) * h - Math.sin(x * f * 2.3 + v * 2) * h * 0.35); g.lineTo(640, 320); g.fill(); }
  function baum(g, x, y, s) { g.fillStyle = '#5b3c26'; g.fillRect(x - 2 * s, y - 8 * s, 4 * s, 9 * s); for (const [dx, dy, r, c] of [[0, -18, 11, '#1f6a3c'], [-7, -13, 8, '#25783f'], [7, -13, 8, '#1c6138'], [-3, -22, 7, '#3a9a50'], [-6, -17, 4, '#5cb863']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); } }
  function land(g, t, nacht) { // Landschaft und Gebäude
    huegel(g, '#6f93a8', 168, 20, 0.021, 1.2); huegel(g, '#4f8a74', 190, 12, 0.026, 3.4); huegel(g, '#58a85c', 212, 7, 0.018, 0.4);
    for (const [x, y, s] of [[24, 212, 1], [48, 208, 0.8], [356, 212, 1.05], [384, 206, 0.85], [330, 206, 0.7], [-30, 212, 1], [430, 212, 1], [-84, 210, 1.1], [-130, 212, 0.9], [-176, 210, 1.1], [478, 210, 0.9], [520, 212, 1.1], [574, 210, 1]]) baum(g, x, y, s);
    // Fluss mit Glanz
    let w = g.createLinearGradient(0, 244, 0, 300); w.addColorStop(0, '#6cc4ee'); w.addColorStop(1, '#1f6fb0'); g.fillStyle = w; g.beginPath(); g.moveTo(-240, 250); g.lineTo(-80, 254); g.bezierCurveTo(60, 236, 130, 262, 220, 252); g.bezierCurveTo(300, 243, 360, 256, 480, 246); g.lineTo(640, 250); g.lineTo(640, 320); g.lineTo(-240, 320); g.fill();
    g.strokeStyle = '#e9f8ff'; g.lineCap = 'round'; for (let i = 0; i < 34; i++) { const y = 262 + zuf(i) * 36, x = ((zuf(i + 40) * 880 + t * (8 + zuf(i + 9) * 9)) % 880) - 240; g.globalAlpha = 0.18 + 0.3 * zuf(i + 70); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + zuf(i + 5) * 16, y); g.stroke(); } g.globalAlpha = 1;
    // Sockel, Flügel, Haupthaus
    const F = (c, x, y, b, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, b, h, r); g.fill(); }, licht = nacht > 0.3 ? '#ffe08a' : '#8fd6ee';
    F('#0003', 96, 238, 212, 8, 4); F('#8b98a6', 98, 228, 206, 13, 3); F('#b6c2cd', 98, 228, 206, 4, 2);
    F('#dfe6ec', 106, 190, 190, 39, 3); F('#c3ced8', 250, 190, 46, 39, 3); F('#2c8f9c', 102, 185, 198, 8, 3); F('#5fc4cc', 102, 185, 198, 2.500, 2);
    F('#eef2f5', 140, 150, 122, 42, 3); F('#cfd8e0', 236, 150, 26, 42, 3); F('#2c8f9c', 136, 145, 130, 8, 3); F('#5fc4cc', 136, 145, 130, 2.500, 2);
    for (let i = 0; i < 4; i++) { F('#33485c', 149 + i * 27, 160, 20, 19, 2); F(licht, 151 + i * 27, 162, 16, 15, 1); g.fillStyle = '#fff6'; g.beginPath(); g.moveTo(153 + i * 27, 177); g.lineTo(160 + i * 27, 162); g.lineTo(164 + i * 27, 162); g.lineTo(157 + i * 27, 177); g.fill(); }
    for (const x of [114, 138, 236, 260]) { F('#33485c', x, 200, 18, 17, 2); F(licht, x + 2, 202, 14, 13, 1); }
    F('#22323f', 182, 199, 38, 30, 3); F(licht, 185, 202, 15, 27, 1); F(licht, 202, 202, 15, 27, 1); F('#2c8f9c', 176, 194, 50, 6, 2); F('#9aa7b3', 178, 229, 46, 12, 2);
    // Glaskuppel
    const k = g.createRadialGradient(188, 112, 4, 201, 132, 46); k.addColorStop(0, '#ffffff'); k.addColorStop(0.35, nacht > 0.3 ? '#ffe9a6' : '#b8ecfa'); k.addColorStop(1, nacht > 0.3 ? '#a87a2c' : '#3c93b8'); g.fillStyle = k; g.beginPath(); g.arc(201, 145, 42, Math.PI, 0); g.fill();
    g.strokeStyle = '#eef4f7'; g.lineWidth = 2; g.stroke(); for (const r of [14, 29]) { g.beginPath(); g.ellipse(201, 145, r, 42, 0, Math.PI, 0); g.stroke(); } g.beginPath(); g.moveTo(165, 124); g.quadraticCurveTo(201, 130, 237, 124); g.stroke();
    // Mast mit Windrad und Schüssel
    g.strokeStyle = '#5f6d7a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(201, 103); g.lineTo(201, 74); g.stroke(); const a = t * 3.2; for (let i = 0; i < 3; i++) { const q = Math.cos(a + i * 2.094) * 12; g.lineWidth = 1.6; g.beginPath(); g.moveTo(201, 76); g.lineTo(201 + q, 76); g.stroke(); g.fillStyle = '#e85a4a'; g.beginPath(); g.arc(201 + q, 76, 3, 0, 7); g.fill(); }
    g.save(); g.translate(276, 178); g.rotate(-0.5 + Math.sin(t * 0.5) * 0.12); g.fillStyle = '#f4f7f9'; g.strokeStyle = '#8b98a6'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, -8, 17, 7, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -3); g.lineTo(0, -19); g.stroke(); g.fillStyle = '#e85a4a'; g.beginPath(); g.arc(0, -20, 2.300, 0, 7); g.fill(); g.restore(); F('#5f6d7a', 274.500, 176, 3, 10);
    // hohes Gras am Ufer
    for (let i = 0; i < 73; i++) { const x = -238 + i * 12 + zuf(i) * 7, y = 250 + zuf(i + 20) * 5 - (x > 90 && x < 310 ? -2 : 0), n = Math.sin(t * 1.7 + x * 0.05) * 2; g.strokeStyle = i % 3 ? '#3c8a44' : '#79c25e'; g.lineWidth = 2; for (const d of [-3, 0, 3]) { g.beginPath(); g.moveTo(x + d * 0.5, y); g.quadraticCurveTo(x + d, y - 6, x + d * 1.6 + n, y - 11 + Math.abs(d)); g.stroke(); } }
  }
  function wolken(g, t, c, a, n, tempo) { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = c; for (let i = 0; i < n; i++) { const s = 0.9 + zuf(i + 3) * 0.9, x = ((zuf(i) * 960 + t * tempo * (0.6 + zuf(i + 8))) % 960) - 280, y = 18 + zuf(i + 15) * 62; for (const [dx, dy, r] of [[0, 0, 17], [18, 4, 14], [-19, 5, 13], [33, 8, 9], [-32, 9, 8], [4, 8, 17]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); } } g.globalAlpha = 1; }
  function wetterMal(g, t, A) { // Niederschlag und Wind vor der Landschaft
    const je = (k, n, f) => { if (A[k] > 0.01) for (let i = 0; i < n; i++) f(i, A[k]); }, lauf = (i, v, h) => (zuf(i + 31) * h + t * v * (0.8 + zuf(i + 77) * 0.4)) % h;
    g.lineCap = 'round';
    for (const k of ['rain', 'storm']) je(k, 200, (i, a) => { const y = lauf(i, 420, 340) - 20, x = zuf(i) * 880 - 220 - y * 0.16; g.strokeStyle = '#d4ecff'; g.globalAlpha = a * (0.25 + zuf(i + 5) * 0.4); g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2.400, y + 15); g.stroke(); });
    je('hail', 110, (i, a) => { const y = lauf(i, 330, 340) - 20, r = 1.5 + zuf(i + 5) * 2.2; g.globalAlpha = a * 0.95; g.fillStyle = '#f2fbff'; g.strokeStyle = '#7fb4d0'; g.lineWidth = 0.7; g.beginPath(); g.arc(zuf(i) * 880 - 220 - y * 0.1, y, r, 0, 7); g.fill(); g.stroke(); });
    je('blizzard', 300, (i, a) => { const q = lauf(i, 300, 880), y = zuf(i) * 320 - 10 + Math.sin(t * 2 + i) * 9; g.globalAlpha = a * (0.5 + zuf(i + 5) * 0.5); g.fillStyle = '#fff'; g.beginPath(); g.arc(640 - q, y + q * 0.12 - 20, 0.9 + zuf(i + 5) * 2.1, 0, 7); g.fill(); });
    je('sandstorm', 210, (i, a) => { const x = lauf(i, 380, 900) - 250, y = zuf(i) * 300; g.globalAlpha = a * (0.25 + zuf(i + 5) * 0.45); g.strokeStyle = i % 3 ? '#ffe3a8' : '#8a5a20'; g.lineWidth = 0.8 + zuf(i + 2) * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + zuf(i + 9) * 24, y - 1.500); g.stroke(); });
    const schwaden = (k, n, c, v) => je(k, n, (i, a) => { const x = lauf(i, v, 960) - 280, y = 70 + zuf(i) * 220, r = 60 + zuf(i + 5) * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + 'aa'); q.addColorStop(1, c + '00'); g.globalAlpha = a * 0.75; g.fillStyle = q; g.save(); g.translate(0, y * 0.6); g.scale(1, 0.4); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); });
    schwaden('fog', 26, '#eef3f5', 14); schwaden('sandstorm', 12, '#dca552', 170); schwaden('blizzard', 8, '#ffffff', 120); g.globalAlpha = 1;
  }
  function blitz(g, t, a) { // alle 2,4 s ein Blitz, im Bild ohne Bewegung immer zu sehen
    const n = Math.floor(t / 2.4), q = t % 2.4; if (a < 0.3 || q > 0.34) return; const x0 = 60 + zuf(n + 1) * 70 + (n % 2 ? 210 : 0), P = [[x0, 40]]; for (let i = 1; i < 7; i++) P.push([x0 + (zuf(n * 9 + i) - 0.5) * 34, 40 + i * 25]);
    g.globalAlpha = a * (1 - q / 0.34) * 0.35; g.fillStyle = '#e9ecff'; g.fillRect(-240, 0, 880, 320); g.globalAlpha = a * (1 - q / 0.5); g.lineJoin = 'round'; for (const [w, c] of [[7, '#8fa2ff66'], [2.600, '#fffbe0']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } g.globalAlpha = 1;
  }
  function bild(g, W, H, t, A) { // A: Anteil je Wetter (0 bis 1)
    const m = Math.min(Math.max(W / 400, H / 300), H / 236); /* flaches Bild: das Institut bleibt ganz zu sehen, links und rechts kommt mehr Landschaft */ g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.translate(W / 2 - 200 * m, H - 300 * m); g.scale(m, m); const oben = 300 - H / m;
    const h = g.createLinearGradient(0, oben, 0, 210); h.addColorStop(0, misch(A, 0)); h.addColorStop(1, misch(A, 1)); g.fillStyle = h; g.fillRect(-240, oben, 880, 320 - oben);
    if (A.dark > 0) { for (let i = 0; i < 90; i++) { g.globalAlpha = A.dark * (0.3 + 0.7 * Math.abs(Math.sin(t * 0.8 + i))); g.fillStyle = '#fff'; g.fillRect(zuf(i) * 880 - 240, oben + zuf(i + 50) * 150, 1.5, 1.5); } g.globalAlpha = A.dark; g.fillStyle = '#efe6ff'; g.beginPath(); g.arc(318, 52, 17, 0, 7); g.fill(); g.fillStyle = misch(A, 0); g.beginPath(); g.arc(310, 47, 15, 0, 7); g.fill(); g.globalAlpha = 1; }
    wolken(g, t, '#ffffff', 0.85 * (A.sun || 0), 5, 5);
    if (A.sun > 0) { const s = g.createRadialGradient(318, 52, 6, 318, 52, 130); s.addColorStop(0, '#fffbe0'); s.addColorStop(0.14, '#ffe27a'); s.addColorStop(0.2, '#ffd25a88'); s.addColorStop(1, '#ffd25a00'); g.globalAlpha = A.sun; g.fillStyle = s; g.fillRect(180, oben, 300, 260); g.globalAlpha = A.sun * 0.34; const q = g.createRadialGradient(318, 52, 16, 318, 52, 240); q.addColorStop(0, '#fff2b8'); q.addColorStop(1, '#fff2b800'); g.fillStyle = q; for (let i = 0; i < 9; i++) { const a = i * 0.698 + t * 0.1; g.beginPath(); g.moveTo(318, 52); g.lineTo(318 + Math.cos(a) * 260, 52 + Math.sin(a) * 260); g.lineTo(318 + Math.cos(a + 0.16) * 260, 52 + Math.sin(a + 0.16) * 260); g.fill(); } g.globalAlpha = 1; }
    wolken(g, t, '#66788b', 0.9 * Math.max(A.rain || 0, (A.hail || 0) * 0.8), 14, 9); wolken(g, t, '#33364f', 0.95 * (A.storm || 0), 17, 14); wolken(g, t, '#dfe9f2', 0.8 * (A.blizzard || 0), 12, 26);
    const nacht = Math.max(A.dark || 0, (A.storm || 0) * 0.9), voll = WETTER.reduce((s, k) => s + (A[k] || 0) * HIMMEL[k][3], 0); blitz(g, t, A.storm || 0); land(g, t, nacht);
    g.globalAlpha = Math.min(0.8, voll); g.fillStyle = misch(A, 2); g.globalCompositeOperation = nacht > 0.3 || A.rain > 0.3 ? 'multiply' : 'source-over'; g.fillRect(-240, oben, 880, 320 - oben); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (nacht > 0.3) { g.globalCompositeOperation = 'lighter'; for (const [x, y, r, a] of [[201, 126, 66, 0.55], [201, 214, 40, 0.5], [200, 169, 74, 0.35]]) { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, '#ffc85a'); l.addColorStop(1, '#ffc85a00'); g.globalAlpha = a * nacht; g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    wetterMal(g, t, A);
  }
  // Zeichnet, solange die Leinwand im Fenster steht. was(): gewähltes Wetter. Ohne Bewegung: ein Standbild je Wahl
  function mal(cv, was, ruhig) {
    if (!cv || cv.dataset.an) return; cv.dataset.an = 1; const g = cv.getContext('2d'), A = { [was()]: 1 }; let vor = 0, alt = null, t = 0.1;
    const lauf = now => {
      if (!cv.isConnected) return; const dt = vor ? Math.min(0.05, (now - vor) / 1000) : 0; vor = now; const W = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)), H = Math.round(cv.clientHeight * Math.min(2, devicePixelRatio || 1)), k = was(); const neu = cv.width !== W || cv.height !== H; if (neu) { cv.width = W; cv.height = H; }
      if (W && H && (!ruhig || neu || alt !== k)) { for (const q of WETTER) { const z = q === k ? 1 : 0; A[q] = ruhig ? z : Math.max(0, Math.min(1, (A[q] || 0) + Math.sign(z - (A[q] || 0)) * dt * 2.2)); } bild(g, W, H, ruhig ? 0.1 : t += dt, A); alt = k; }
      requestAnimationFrame(lauf);
    }; requestAnimationFrame(lauf);
  }
  const api = { KAEMPFE, WETTER, ID, FORMEN, FORM_N, FARBE, formVon, plan, setzen, nachKampf, hole, wechsel, zeichen, mal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Wetter = api;
})(typeof self !== 'undefined' ? self : this);
