// Malt die drei Wegesrand-Bilder (wegrand-1.webp Kanto, -2 Johto, -3 Hoenn) aus den Bausteinen der Maps: node tools/wegrand-malen.js [Zielordner] [Nummern, z. B. 1,3]
// Bildfeld 120 × 170, das Item liegt später über dem Punkt (60, 76): SPOT in evfx.js (FX.weg). Bilder geändert? Dann auch ?v= in app.js (WEG_BILD) hochzählen.
const http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const ziel = process.argv[2] || R, nur = (process.argv[3] || '1,2,3').split(',').map(Number);
function malen(nr) { // läuft im Browser
  const K = ArenaHD.kit, D = ArenaHD2, { TAU, h1, mix, cl, lin, rad, oval, glow, mist, put, rng, canvas } = K, { poly, lf, field, ramp, hexes, vignette } = D, { WALD, karte, rausch, fest, bueschel, blume } = K.BIOM, { Bau } = K.BAU;
  const sin = Math.sin, abs = Math.abs, exp = Math.exp, PI = Math.PI, fl = Math.floor, BS = 7, W = 120, H = 170, HOR = 34, V = { x: 0, y: 0, w: W, h: H }, { cv, c } = canvas(W, H, BS), r = rng(nr * 31 + 5);
  const S = [0, { // Kanto: Grasweg im Morgenlicht
    wiese: ['#123c26', '#23662c', '#47963a', '#86c04a', '#d8ec86'], sand: ['#4e3622', '#7e5a36', '#a87e4e', '#cca872', '#ecd4a2'], halm: ['#1c5c2a', '#38862f', '#7ab83e', '#c8e464'], him: ['#2a8a5c', '#6cbc68', '#b8e484', '#f0f8b0', '#fffee8'], fern: ['#8ccc84', '#4a9c64', '#1f6c4a'], licht: '#fff6c0', sch: '#0a2420', amb: [1, 1.02, 0.92], blumen: ['#ffffff', '#ffd84a', '#ff9cd4', '#8ab8ff'] },
  { // Johto: Ahornwald im Herbst
    wiese: ['#4a4018', '#7a6a26', '#aa9434', '#d4b84c', '#f6e490'], sand: ['#5a3a26', '#86583a', '#b08058', '#d6aa78', '#f4dcae'], halm: ['#6a5418', '#96802a', '#c2a83c', '#f0d870'], him: ['#a8501c', '#e08a34', '#f8bc5c', '#ffe49a', '#fffbe0'], fern: ['#f0a850', '#c46a30', '#7e3a24'], licht: '#ffe8a8', sch: '#24121c', amb: [1.04, 1, 0.92], blumen: ['#ffffff', '#ffb04a', '#f8644a', '#ffe08a'],
    laub: [['#7a240c', '#b8420e', '#ea6c1a', '#ff9e3c', '#ffd68a'], ['#8a5208', '#c4840e', '#f0b422', '#ffd852', '#fff4ac'], ['#5e0c18', '#9a1a20', '#d6342c', '#f8644a', '#ffb498']] },
  { // Hoenn: Küstenweg mit Palmen und Meer
    wiese: ['#0c4636', '#187444', '#3aa850', '#82d05c', '#dcf498'], sand: ['#8a6440', '#b88e5c', '#dcb880', '#f2d8a4', '#fff2d0'], halm: ['#12684a', '#2a9a50', '#7ad05a', '#d4f484'], him: ['#2a9ae0', '#6cc4f4', '#a8e4fc', '#e0f8ff', '#ffffff'], fern: ['#7cd0c8', '#3aa094', '#1c7064'], licht: '#fffbd8', sch: '#0a2830', amb: [1, 1.02, 0.98], blumen: ['#ff5a7a', '#ffffff', '#ffb02e', '#ff9cd4'], meer: 1 }][nr];
  // der Weg kommt rechts hinten aus dem Wald und läuft rechts am Fund vorbei nach vorn
  const mitte = y => 86 + 9 * sin((y - 40) / 19) * cl(1.5 - y / 130) + cl((y - 60) / 50) * 9 - cl((y - 110) / 60) * 14, breit = y => 4 + 15 * cl((y - HOR) / 120) + sin(y / 9) * 0.8;
  karte(c, { x: 0, y: HOR, w: W, h: H - HOR }, 0.3, (x, y, o) => {
    const d = abs(x - mitte(y)) - breit(y) + (rausch(x / 7 + 20, y / 7) - 0.5) * 5, k = rausch(x / 6, y / 5), f = rausch(x / 1.4, y / 1.2), g = 0.5 + 0.24 * sin(x / 19 + 1.4 * sin(y / 22)) + 0.2 * sin(y / 13 + 1.5 * sin(x / 25 + 2)), fund = exp(-(((x - 60) / 26) ** 2 + ((y - 92) / 13) ** 2));
    o.v = (g - 0.5) * 0.2 + (k - 0.5) * 0.12 + (f - 0.5) * 0.05 + fund * 0.1;
    if (d < 0) { o.m = 0; o.h = -1.6 + (k - 0.5) * 0.9 + (f - 0.5) * 0.3; o.m2 = 1; o.f = cl((d + 2.4 + (k - 0.5) * 4) / 2.4); o.h += o.f * 1.4; } else { o.m = 1; o.h = (g - 0.5) * 4 + (k - 0.5) * 0.8 + cl(d / 3) * 0.8; o.m2 = 0; o.f = cl(1 - d / 2.2) * 0.35 + cl((rausch(x / 8 + 50, y / 5 + 9) - 0.72) * 5) * 0.5; }
  }, [S.sand, S.wiese], { amb: S.amb, key: 1.04, lang: 14, sch: 0.4 });
  // Ferne
  c.save(); c.beginPath(); c.rect(0, 0, W, HOR + (S.meer ? 7 : 1)); c.clip(); const HI = hexes(S.him);
  if (S.meer) {
    field(c, 0, 0, W, HOR + 2, 0.5, (x, y) => ramp(HI, 0.1 + y / HOR * 0.7 + cl((rausch(x / 15 + 3, y / 5) - 0.55) * 3) * 0.5)); glow(c, 78, 17, 34, '#fffbe0', 0.5, 26);
    const SE = hexes(['#0a5a8a', '#1488b4', '#3cb8cc', '#9ae8e0', '#ffffff']); field(c, 0, 20, W, HOR - 16, 0.35, (x, y) => ramp(SE, 0.22 + (y - 20) / 16 * 0.4 + cl((rausch(x / 7, y / 0.8) - 0.6) * 4) * 0.4 + exp(-(((x - 78) / 9) ** 2)) * cl((rausch(x / 3, y / 0.6) - 0.4) * 3) * 0.5));
    for (const [x, w, h, k] of [[20, 24, 9, '#5aa4b0'], [34, 15, 6, '#3c8c8c']]) { c.fillStyle = lin(c, 0, 20 - h, 0, 21, [0, mix(k, '#e8fff0', 0.35)], [1, k]); c.beginPath(); c.moveTo(x - w, 20.6); c.bezierCurveTo(x - w * 0.4, 20 - h * 0.6, x - w * 0.3, 20 - h * 1.2, x, 20 - h); c.bezierCurveTo(x + w * 0.4, 20 - h * 0.8, x + w * 0.5, 19, x + w, 20.6); c.fill(); }
    c.fillStyle = lin(c, 0, 32, 0, HOR + 7, [0, 'rgba(255,255,255,0)'], [0.25, 'rgba(255,255,255,0.9)'], [0.4, S.sand[3]], [1, S.sand[2]]); c.beginPath(); c.moveTo(0, HOR + 7); c.lineTo(0, 34); for (let x = 0; x <= W; x += 4) c.lineTo(x, 33.4 + sin(x / 11) * 1.1); c.lineTo(W, HOR + 7); c.fill();
  } else {
    field(c, 0, 0, W, HOR + 2, 0.5, (x, y) => ramp(HI, 0.06 + exp(-(((x - 84) / 40) ** 2 + ((y - 20) / 24) ** 2)) * 0.8 + (rausch(x / 9, y / 7) - 0.5) * 0.2));
    [[20, 1.5, 28, 9], [14, 2.6, 32, 15], [10, 4.2, 37, 24]].forEach(([n, w, y1, frei], j) => { const col = S.fern[j]; for (let i = 0; i < n; i++) { const x = (i + 0.5 + (h1(i, j + 3) - 0.5) * 0.9) * W / n, s = w * (0.7 + h1(i, j + 7) * 0.7); if (abs(x - 84) < frei) continue; c.fillStyle = lin(c, x - s, 0, x + s, 0, [0, mix(col, S.licht, x > 84 ? 0.45 : 0.06)], [0.5, col], [1, mix(col, S.licht, x > 84 ? 0.04 : 0.45)]); c.beginPath(); c.moveTo(x - s * 1.5, y1 + 3); c.quadraticCurveTo(x - s * 0.5, y1 - 7, x - s * 0.5, -1); c.lineTo(x + s * 0.5, -1); c.quadraticCurveTo(x + s * 0.5, y1 - 7, x + s * 1.5, y1 + 3); c.fill(); }
      for (let i = 0; i < 130; i++) { const x = r() * W, oben = i % 2; if (abs(x - 84) < frei * (oben ? 0.6 : 0.85)) continue; lf(c, x, oben ? r() * r() * 11 : y1 + 3 - r() * r() * 9, 1.6 + r() * 2.4, r() * TAU, 0.9, mix(col, r() < 0.45 ? S.licht : S.sch, r() * 0.35)); } mist(c, 84, y1, 90, 7, S.licht, 0.32); });
    glow(c, 84, 22, 42, S.licht, 0.34, 34);
  }
  c.restore(); { const y0 = HOR + (S.meer ? 7 : 1); for (let i = 0; i < 260; i++) { const x = r() * W, y = y0 + 0.6 + r() * 3; if (abs(x - mitte(y)) > breit(y) - 0.5) bueschel(c, x, y, 1.3 + r() * 1.5, r, S.halm); } } mist(c, 84, HOR + 4, 46, 9, S.licht, S.meer ? 0.2 : 0.42);
  // Modelle
  const Z = [], SW = [], stell = (x, y, s, sch, b, sx = 1) => { SW.push(() => { c.save(); c.translate(x, y); c.scale(s, s); sch(c); c.restore(); }); Z.push([y, () => put(c, b, x, y, s * sx, s)]); }, fleck = (w, h, a = 0.45) => q => { mist(q, w * 0.36, h * 0.36, w * 1.4, h * 1.4, S.sch, a); mist(q, 0, 0, w, h, S.sch, a); };
  const alt = WALD.LAUB.slice(0, 3); if (S.laub) S.laub.forEach((p, i) => { WALD.LAUB[i] = p; });
  const G = BS * 1.6, farbe = i => S.laub ? i % 3 : [0, 2, 0, 3, 2][i % 5], baum = (x, y, s, i) => S.meer ? stell(x, y, s * 1.05, q => WALD.palmS(q, i % 2, 0.3), K.INSEL.palme(G, i % 2, 0)) : stell(x, y, s, q => WALD.eicheS(q, i % 2, 0.34), WALD.eiche(G, i % 2, farbe(i), i * 0.3, 0)), busch = (x, y, s, i, b = 0) => stell(x, y, s, fleck(13, 5), WALD.busch(G, i % 2, farbe(i + 1), b, 0));
  const schild = (() => { const b = new Bau(40, 46, 20, 38, G, 0.12); b.kette([[0, -1, 0, 1.7], [0.3, 27, 0, 1.4]], 0, 0, 0.3); b.kiste(3, 22, 1.6, 10, 2.7, 0.7, 0, 0.08); b.kiste(-2.4, 14.6, 1.6, 8.6, 2.5, 0.7, 0, 0.02); for (const [x, y] of [[-4, 22], [10, 22], [-8, 14.6], [3.6, 14.6]]) b.kugel(x, y, 2.5, 0.5, 1); return b.bild([{ P: ['#3a2214', '#6a4426', '#9c6c3e', '#c89a62', '#f0d0a0'], rau: 0.3 }, { P: ['#20201f', '#45433f', '#716d64', '#a39d8e', '#d8d2be'] }], 5); })();
  for (const t of [[8, 52, 0.62, 0], [30, 45, 0.44, 1], [114, 50, 0.56, 3], [-2, 84, 1, 2], [122, 82, 0.86, 4], [2, 128, 1.15, 1]].slice(0, S.meer ? 6 : 6)) baum(...t);
  for (const t of [[20, 56, 0.5, 0], [46, 44, 0.34, 1], [58, 42.500, 0.3, 2], [108, 62, 0.5, 1], [17, 92, 0.66, 3], [116, 100, 0.72, 0], [14, 112, 0.8, 2, 1], [112, 128, 0.9, 3]]) busch(...t);
  const fels = (x, y, s, i) => stell(x, y, s, fleck(16, 6), WALD.fels(G, i, 0, [{ P: ['#26302e', '#4c5a54', '#7c8a7c', '#aeb8a0', '#e8ecd0'], rau: 0.3, moos: 0.86, mo: S.wiese }], 'wr' + nr));
  fels(32, 69, 0.36, 0); fels(29, 109, 0.46, 1); fels(100, 74, 0.26, 1); stell(104, 90, 0.86, fleck(9, 4), schild);
  for (const [x, y, s, v] of [[27, 82, 0.5, 0], [36, 56, 0.34, 1], [112, 112, 0.6, 1]]) stell(x, y, s, fleck(13, 6, 0.3), WALD.farn(G, v));
  // Gras, Steinchen, Blätter, Blumen
  const frei = (x, y) => abs(x - mitte(y)) > breit(y) + 1, platz = (x, y) => ((x - 60) / 21) ** 2 + ((y - 95) / 8) ** 2 > 1, gras = []; for (let i = 0; i < 900; i++) { const y = HOR + 5 + r() * (H - HOR), x = r() * W; if (frei(x, y) && platz(x, y)) gras.push([x, y]); }
  for (const [x, y] of gras.sort((a, b) => a[1] - b[1])) if (rausch(x / 10 + 5, y / 7) > 0.46) bueschel(c, x, y, (1.6 + r() * 2.2) * (0.5 + y / 130), r, S.halm);
  for (let i = 0; i < 70; i++) { const y = 46 + r() * 124, x = mitte(y) + (r() - 0.5) * breit(y) * 1.6, s = (0.4 + r() * 0.8) * (0.5 + y / 150); oval(c, x + 0.3, y + 0.4, s * 1.1, s * 0.7, 'rgba(20,20,24,0.35)'); oval(c, x, y, s, s * 0.66, mix(S.sand[2], S.sand[4], r())); }
  if (!S.meer) for (let i = 0; i < (S.laub ? 240 : 34); i++) { const y = HOR + 8 + r() * 128, x = r() * W; lf(c, x, y, (1 + r() * 1.4) * (0.5 + y / 130), r() * TAU, 0.7, S.laub ? S.laub[fl(r() * 3)][1 + fl(r() * 3)] : S.halm[1 + fl(r() * 3)]); }
  [[38, 78], [30, 97], [44, 108], [72, 112], [22, 66], [50, 62], [34, 120], [104, 104], [64, 56]].forEach(([x, y], n) => { for (let j = 0; j < 6; j++) { const u = x + (r() + r() - 1) * 7, v = y + (r() + r() - 1) * 4, s = (0.9 + r() * 0.5) * (0.5 + y / 130); if (!frei(u, v)) continue; bueschel(c, u, v + 1.4 * s, 2 * s, r, S.halm); blume(c, u, v, s, S.blumen[n % S.blumen.length], r); } });
  for (const f of SW) f(); for (const [, f] of Z.sort((a, b) => a[0] - b[0])) f();
  // hohes Gras vorn, davor wird es dunkel (dort steht der Text)
  for (let y = 126; y < 176; y += 3.4) for (let x = -2; x < W + 2; x += 3.2) { const u = x + (r() - 0.5) * 3, v = y + (r() - 0.5) * 2; if (abs(u - mitte(v)) > breit(v) + 2 + r() * 3) bueschel(c, u, v, 6 + r() * 4, r, S.halm); }
  alt.forEach((p, i) => { WALD.LAUB[i] = p; });
  // Licht fällt auf den Fund
  c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, w, z, a] of [[70, 9, -38, 0.11], [82, 12, -22, 0.12], [98, 8, -6, 0.08]]) { c.fillStyle = lin(c, 0, 0, 0, 118, [0, S.licht], [1, 'rgba(0,0,0,0)']); c.globalAlpha = a; poly(c, [x, 0, x + w, 0, x + w * 2 + z, 118, x + z - w, 118], c.fillStyle); } c.globalAlpha = 1; glow(c, 60, 94, 30, S.licht, 0.2, 16); c.restore();
  vignette(c, V, S.sch, 0.42);
  return cv.toDataURL('image/webp', 0.8);
}
(async () => {
  const srv = http.createServer((q, s) => fs.readFile(path.join(R, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(q.url.split('?')[0])] || (q.url.endsWith('/') ? 'text/html' : 'application/octet-stream') }); s.end(b); })); await new Promise(k => srv.listen(0, k));
  const b = await require('playwright').chromium.launch(), g = await (await b.newContext({ serviceWorkers: 'block' })).newPage(); await g.route(u => u.hostname !== 'localhost', k => k.abort());
  await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.ArenaHD?.kit.INSEL);
  for (const n of nur) { const d = Buffer.from((await g.evaluate('(' + malen + ')(' + n + ')')).split(',')[1], 'base64'); fs.writeFileSync(path.join(ziel, 'wegrand-' + n + '.webp'), d); console.log('wegrand-' + n + '.webp', Math.round(d.length / 1024) + ' KB'); }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
