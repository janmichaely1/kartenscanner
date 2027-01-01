// Kampfmetro (Jan, 01.01.2027), ab Einall: ein Zugwagen, hinten die Tür zum nächsten Wagen, links und rechts Bänke und Türen, in der Mitte vier Haltestangen. Nur für diese Begegnung.
// Gleicher Stil wie Trickhaus und Rocket-Versteck: gerechnete, glatte Flächen mit Licht und Schatten, Stangen als kleine 3D-Modelle. Keine Tiere. Regeln in cardlocke.js (metroStart …), Ablauf in app.js (clMetroPop).
// Hin und Her im Führerstand des letzten Wagens: von der echten Karte freigestellt (hin-her.webp aus „Hin & Her“, sm9-144). Nicht selbst malen, Jan möchte Figuren von den Karten
(function (root) {
  const AR = root.Arenas, { ARENAS } = AR, H = root.ArenaHD, K = H.kit, { TAU, up, h1, mix, cl, lin, rad, oval, glow, mist, spr, put } = K;
  const { arena, vignette, poly } = root.ArenaHD2, { line } = K.DORF, { Bau, neu } = K.BAU, { karte, rausch, fest, ersetze, sk, zylinder, reif } = K.BIOM;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs, fl = Math.floor, fr = v => v - Math.floor(v), ID = 'metro', C = ARENAS[ID], HOR = 108, MX = 108, SM = 'rgba(10,12,28,';
  const TB = 21, TO = 38, FX = [35, 181], FB = 31, FO = 33, FU = 90; // Tür: halbe Breite, oben · Fenster: Mitten, halbe Breite, oben, unten
  const TUER = y => y > 204 && y < 266; // Türen in den Seiten
  const WAND = ['#5c5a66', '#9c988e', '#d0cab8', '#ece6d4', '#fffcf0'], STAHL = ['#1c2236', '#485068', '#8490a8', '#bcc6d8', '#f4f8ff'], BODEN = ['#2e2a30', '#524c52', '#827a7c', '#aea6a2', '#dcd4cc'], SITZ = ['#101a4c', '#22348c', '#3c56c4', '#6c88ea', '#b8c8ff'], ZIEGEL = ['#3c1614', '#6c2e28', '#a04c40', '#cc7864', '#f4b8a4'], GELB = ['#6a4206', '#b07c10', '#f0bc28', '#ffe070', '#fff8c8'];
  const rund = (d, h, f) => h * Math.sqrt(1 - (1 - cl(d / f)) ** 2);
  const wand = (x, y, o) => { o.w = 1; o.m = 0; o.h = 0; o.v = 0.03 + (rausch(x / 7, y / 7) - 0.5) * 0.03 - cl((16 - y) / 22) * 0.28 - cl((y - 84) / 26) * 0.1;
    const t = abs(x - MX), f = Math.min(abs(x - FX[0]), abs(x - FX[1]));
    if (y > 95 && y < 101) { o.m = 4; o.h = 0.6; } // Streifen wie an den Mänteln von Hin und Her
    if (y > 103) { o.m = 1; o.h = 1.6; o.v = -0.16; }
    if (f < FB + 4 && y > FO - 4 && y < FU + 4) { const d = Math.min(FB + 4 - f, y - FO + 4, FU + 4 - y); o.m = 1; o.h = rund(d, 2.4, 2); o.v = 0; if (d > 4) { o.h = -3; o.v = -0.5; } }
    if (t < TB + 5 && y > TO - 5) { const d = Math.min(TB + 5 - t, y - TO + 5); o.m = 1; o.h = rund(d, 3, 2); o.v = -0.06; if (d > 5) { o.h = -1; o.v = -0.02 + (t < 0.5 ? -0.4 : 0); } }
    if (y > 8 && y < 29 && t < 56) { const d = Math.min(56 - t, y - 8, 29 - y); o.m = 1; o.h = rund(d, 3, 1.6); o.v = -0.3; }
    if (y < 3) { o.m = 1; o.h = 2; o.v = -0.2; } };
  const bank = (x, y, o) => { // e: Abstand von der Wand, 0 außen
    const e = x < MX ? x + 36 : 252 - x; if (TUER(y)) { o.m = 2; o.h = 0; o.v = -0.04; if (e < 6) { o.m = 1; o.h = 3; o.v = (fr(y / 31.0 + 0.42) < 0.03 ? -0.4 : 0.02); } else if (e > 17 && e < 23) { o.m = 5; o.h = 0.5 + (Math.hypot(fr((e - 17) / 3) - 0.5, fr(y / 3) - 0.5) < 0.3 ? 0.5 : 0); } return e < 30; }
    if (e > 29) return false; const a = y < 204 ? y - 116 : y - 266, l = y < 204 ? 88 : 122, d = Math.min(a, l - a); if (y < 116) { o.m = 2; o.h = 0; o.v = -0.12; return true; }
    if (d < 3) { o.m = 1; o.h = 9; o.v = 0.05; return true; } const s = fr((a - 3) / ((l - 6) / (y < 204 ? 3 : 4))), q = Math.min(s, 1 - s) * 28;
    o.m = 3; o.v = (rausch(x / 1.3, y / 1.3) - 0.5) * 0.1 - (q < 0.7 ? 0.22 : 0); if (e < 11) { o.h = 10 + rund(Math.min(e, 11 - e, q), 2, 3); o.v += 0.1; } else if (e < 27) o.h = 5 + rund(Math.min(e - 11, 27 - e, q), 2.4, 4); else { o.m = 1; o.h = 3; o.v = -0.1; } return true; };
  arena(ID, (c, V, r, BS) => {
    const klein = BS < 3, LI = [1, 0.95, 0.84];
    karte(c, V, klein ? 1.6 : 0.5, (x, y, o) => { if (y < HOR) return wand(x, y, o); o.z = 0; if (bank(x, y, o)) return;
      const t = abs(x - MX), n = rausch(x / 0.9, y / 0.9), p = rausch(x / 26, y / 20); o.m = 2; o.h = 0; o.v = (p - 0.5) * 0.08 + (n > 0.7 ? 0.09 : n < 0.28 ? -0.07 : 0) + 0.02; // gesprenkelter Boden, in der Mitte ein hellerer Gang
      if (t < 34) o.v += 0.1; if (abs(t - 34) < 1.1) { o.m = 1; o.h = 0.5; o.v = 0.1; } if (fr((y - 112) / 59) * 59 < 0.5) o.v -= 0.14; if (x < -7.5 || x > 223.5) o.v -= 0.1; },
      [WAND, STAHL, BODEN, SITZ, ZIEGEL, GELB], { amb: [0.9, 0.93, 1.02], key: 0.94, lang: 12, sch: 0.42, L: [[108, 150, 50, 110, LI, 0.4], [108, 250, 50, 110, LI, 0.4], [108, 344, 50, 110, LI, 0.36], [60, 20, 20, 60, LI, 0.5], [156, 20, 20, 60, LI, 0.5]] });
    c.fillStyle = lin(c, 0, HOR, 0, HOR + 13, [0, SM + '0.5)'], [1, SM + '0)']); c.fillRect(V.x, HOR, V.w, 13);
    for (const y of [158, 250, 342]) { c.save(); c.globalCompositeOperation = 'screen'; c.translate(MX, y); c.scale(1, 0.34); c.fillStyle = rad(c, 0, 0, 2, 0, 0, 62, [0, 'rgba(255,240,215,0.13)'], [1, 'rgba(255,240,215,0)']); c.fillRect(-62, -62, 124, 124); c.restore(); } // Deckenlicht spiegelt sich im Boden
    for (const o of C.obst) { mist(c, o.x + 5, o.y + 1, 13, 5, '#0a0c1c', 0.45); if (klein) put(c, stange(BS), o.x, o.y); }
    vignette(c, V, '#0a0c20', 0.36); if (klein) { neu(); innen(c, 0, 0, 0, null); tuer(c, 0, 0); tafel(c, 'WAGEN 1', 0); }
  });
  const stange = k => fest('mes', k, k => { const b = new Bau(22, 78, 11, 70, k, 0.1); zylinder(b, 0, 0, 1.6, 0, 5.4, 4.6, 0, 0, 18); zylinder(b, 0, 1.6, 62, 0, 1.5, 1.5, 0, 0.05, 12); for (const y of [4, 33, 60]) reif(b, y, 1.7, 0.8, 1, 0.1); return b.bild([{ P: STAHL, rau: 0.02 }, { P: GELB, rau: 0.02 }], 12); });
  // ======== Was hinter den Scheiben liegt ========
  let fig = null; if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { const da = () => { fig = im; }; im.decode ? im.decode().then(da, da) : da(); }; im.src = 'hin-her.webp?v=1'; }
  const FW = 62, FH = 78, figur = i => spr('mef' + i, FW, FH, FW / 2, FH, c => { c.imageSmoothingQuality = 'high'; c.drawImage(fig, i * fig.width / 2, 0, fig.width / 2, fig.height, -FW / 2, -FH, FW, FH); });
  const tunnel = (c, x0, y0, b, h, weg) => { c.fillStyle = lin(c, 0, y0, 0, y0 + h, [0, '#0c0e1e'], [0.6, '#1a1c34'], [1, '#26233c']); c.fillRect(x0, y0, b, h); const mx = MX, my = 64; // Fahrt durch den Tunnel: Lampen und Bögen kommen auf einen zu
    for (let i = 0; i < 7; i++) { const q = fr(i / 7 + weg * 0.3), s = 0.16 * Math.pow(11, q), a = cl(q * 4) * cl((1 - q) * 5); c.strokeStyle = 'rgba(112,112,160,' + (0.5 * a).toFixed(3) + ')'; c.lineWidth = 1.4 * s; c.beginPath(); c.ellipse(mx, my + 8 * s, 78 * s, 60 * s, 0, Math.PI, TAU); c.stroke(); for (const d of [-1, 1]) glow(c, mx + d * 62 * s, my - 18 * s, 9 * s, '#ffd890', 0.9 * a); } };
  const wagen = (c, x, t) => { const w = sin(t * 1.3) * 1.2, mx = x + (MX - x) * 0.5 + w, L = x - FB, R = x + FB; // Blick in den nächsten Wagen, er schwankt etwas anders
    c.fillStyle = lin(c, 0, FO, 0, FU, [0, '#8c8878'], [0.5, '#d8d2bc'], [1, '#9a968c']); c.fillRect(L, FO, FB * 2, FU - FO); poly(c, [L - 10, FU + 4, mx - 13, 74, mx + 13, 74, R + 10, FU + 4], '#5c6884'); poly(c, [L - 12, FO - 4, mx - 13, 50, mx + 13, 50, R + 12, FO - 4], '#b4ae9c'); poly(c, [mx - 4, FO, mx - 3, 49, mx + 3, 49, mx + 4, FO], '#fffbe6'); c.fillStyle = '#747e94'; c.fillRect(mx - 13, 50, 26, 24); c.fillStyle = '#3c445c'; c.fillRect(mx - 6, 54, 12, 20); c.fillStyle = '#b8c4dc'; c.fillRect(mx - 4, 56, 8, 8);
    for (const d of [-1, 1]) { poly(c, [mx + d * 13, 70, mx + d * 46, 84, mx + d * 46, 96, mx + d * 13, 75], '#22348c'); poly(c, [mx + d * 13, 65, mx + d * 46, 72, mx + d * 46, 84, mx + d * 13, 70], '#3c56c4'); poly(c, [mx + d * 15, 54, mx + d * 46, 42, mx + d * 46, 64, mx + d * 15, 62], '#1c2138'); line(c, '#dfe6f4', 1.1, mx + d * 15, 48, mx + d * 17, 79); } };
  const glas = (c, x, y, b, h) => { c.fillStyle = lin(c, x, y, x + b, y + h, [0, 'rgba(220,235,255,0.2)'], [0.3, 'rgba(220,235,255,0.03)'], [1, 'rgba(160,190,255,0.06)']); c.fillRect(x, y, b, h); poly(c, [x + b * 0.56, y, x + b * 0.72, y, x + b * 0.4, y + h, x + b * 0.24, y + h], 'rgba(235,244,255,0.1)'); c.strokeStyle = 'rgba(8,10,24,0.7)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, b - 1, h - 1); };
  const bild = (c, im, x) => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, b = w * 0.6; c.fillStyle = '#efe6cf'; /* durchsichtige Karten in der Hand */ c.fillRect(x - FB, FO, FB * 2, FU - FO); c.imageSmoothingQuality = 'high'; c.drawImage(im, (w - b) / 2, h * 0.145, b, b * (FU - FO) / (FB * 2), x - FB, FO, FB * 2, FU - FO); }; // Trainer im Wagen: Ausschnitt seiner Karte im linken Fenster
  function innen(c, ende, t, weg, da, tr) { for (let i = 0; i < 2; i++) { const x = FX[i]; c.save(); c.beginPath(); c.rect(x - FB, FO, FB * 2, FU - FO); c.clip(); if (ende) { tunnel(c, x - FB, FO, FB * 2, FU - FO, weg); if (da) { glow(c, x, FO + 26, 40, '#ffe8c0', 0.4); put(c, figur(i), x, FU + 19 + sin(t * 1.7 + i * 2.2) * 0.5); } c.fillStyle = '#2a3048'; c.fillRect(x - FB, FU - 5, FB * 2, 5); for (let j = 0; j < 9; j++) oval(c, x - 26 + j * 6.5, FU - 2.4, 1.1, 1, ['#ff5a4a', '#ffd04a', '#5af0a0'][(j * 2 + i) % 3]); } else if (tr && !i) bild(c, tr, x); else wagen(c, x, t); glas(c, x - FB, FO, FB * 2, FU - FO); c.restore(); } }
  function tuer(c, t, weg) { for (const d of [-1, 1]) { const x = d < 0 ? MX - 18 : MX + 4; c.save(); c.beginPath(); c.roundRect(x, 47, 14, 30, 2.5); c.clip(); tunnel(c, x, 47, 14, 30, weg); glas(c, x, 47, 14, 30); c.restore(); line(c, '#f0bc28', 1.6, MX + d * 2.4, 82, MX + d * 2.4, 92); } }
  const tafel = (c, txt, t) => { c.fillStyle = '#0a0a14'; c.fillRect(MX - 53, 11, 106, 15); c.save(); c.font = '700 11px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffb02e'; c.fillText(txt, MX, 19.2); c.fillStyle = 'rgba(10,10,20,0.5)'; for (let y = 11.5; y < 26; y += 1.5) c.fillRect(MX - 53, y, 106, 0.45); c.restore(); glow(c, MX, 19, 40, '#ffa020', 0.18 + 0.03 * sin(t * 5)); };
  const ziffer = n => spr('men' + n, 60, 50, 30, 25, c => { c.save(); c.scale(1, 0.72); c.font = '800 62px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(240,188,40,0.5)'; c.fillText(n, 0, 3); c.restore(); });
  const ring = () => spr('mer', 12, 30, 6, 1, c => { line(c, '#e8e4d8', 2.4, 0, 0, 0, 14); line(c, '#a8a498', 0.7, 1, 0, 1, 14); for (const [k, w] of [['#8c8a88', 2.6], ['#fffcf2', 1.6]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.ellipse(0, 19.4, 4, 5, 0, 0, TAU); c.stroke(); } });
  // ======== Bewegung ========
  let wechsel = -9e9; const WEG = 620; // Wagenwechsel in ms: dunkel, dann hell
  K.METRO = { WEG, weiter() { wechsel = performance.now(); } }; // app.js (clMetroGo): durch die Tür in den nächsten Wagen
  const stand = g => { const b = g.opts && g.opts.beg && g.opts.beg(); return b && b.art === 'metro' ? b : null; };
  const nr = b => b ? Math.min(5, b.w + (b.team || !b.w ? 1 : 0)) : 1, faehrt = b => !!b && (b.w > 0 || !!b.team); // nach dem Sieg steht noch der alte Wagen da
  ersetze(ID, { stange(g, c, o, x, y) { put(c, stange(sk(g)), x, y); return 60; } });
  K.WARM[ID] = z => [() => stange(z)];
  K.LI[ID] = [[108, 160, 70, '#fff0d8', 0.06], [108, 260, 70, '#fff0d8', 0.06]];
  K.AMB[ID] = (g, c, t) => { neu(); const b = stand(g), n = nr(b), an = faehrt(b), T = an ? up(t) : 0, ende = n === 5;
    const im = b && b.tr && b.img ? g.img({ id: 'metro' + b.tr, img: b.img }) : null; innen(c, ende, up(t), T, ende && fig, im && g.da(im) ? im : null); tuer(c, up(t), T); tafel(c, !an ? 'KAMPFMETRO' : ende ? 'HIN UND HER' : b.tr ? b.name.toUpperCase() : 'WAGEN ' + n, t);
    put(c, ziffer(n), MX, 146);
    if (an) for (let i = 0; i < 4; i++) { const y = fr(T * 0.42 + i / 4) * 560 - 90; for (const d of [-1, 1]) { const x = MX + d * 132; glow(c, x, y, 46, '#ffdca0', 0.34, 30); glow(c, x - d * 34, y + 12, 52, '#ffdca0', 0.13, 24); } } // Tunnellampen ziehen an den Fenstern vorbei
    for (const d of [-1, 1]) { const x = MX + d * 121; line(c, 'rgba(8,10,24,0.35)', 2.4, x + 2, 118, x + 2, 384); line(c, '#aab4c8', 1.8, x, 116, x, 384); line(c, '#f4f8ff', 0.6, x - 0.4, 116, x - 0.4, 384); for (let i = 0; i < 8; i++) { const y = 126 + i * 33; if (!TUER(y + 8)) put(c, ring(), x, y, 0.85, 0.85, an ? sin(T * 2.1 + i * 0.35) * 0.16 + sin(T * 5.3 + i) * 0.03 : 0); } } };
  K.OBER[ID] = (g, c, t, V) => { const d = performance.now() - wechsel; if (d >= 0 && d < WEG * 2) { c.fillStyle = 'rgba(6,7,16,' + (d < WEG ? cl(d / (WEG * 0.7)) : cl(1 - (d - WEG) / WEG)).toFixed(3) + ')'; c.fillRect(V.x - 20, V.y - 20, V.w + 40, V.h + 40); } };
})(typeof self !== 'undefined' ? self : this);
