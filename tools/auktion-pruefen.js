// Prüft die Auktion in Puerto Marinedo (Paldea): Regeln, Häufigkeit, Oberfläche.  Aufruf: node tools/auktion-pruefen.js [--regeln] [Bildordner]   FILM=1 nimmt dazu einen Film auf
const assert = require('node:assert'), CL = require('../cardlocke.js'), A = require('../auktion.js'), R = Math.random;
const C = (id, name, type, rar) => ({ id, name, en: name, type, rar, rarEn: rar, hp: 80, retreat: 1, weak: [], resist: [], dmg: 30, stars: 0, rank: 0.5 });
const RK = [C('a', 'Vulpix', 'Fire', 'Common'), C('b', 'Abra', 'Psychic', 'Common'), C('c', 'Oddish', 'Grass', 'Uncommon'), C('d', 'Squirtle', 'Water', 'Common'), C('e', 'Staryu', 'Water', 'Uncommon'), C('f', 'Magikarp', 'Water', 'Common'), C('g', 'Mewtwo', 'Psychic', 'Hyper rare'), C('h', 'Machop', 'Fighting', 'Rare')], P = Object.fromEntries(RK.map(c => [c.id, c]));
const M = (id, level = 50) => ({ id, level, moves: [null], kos: 0 });
const lauf = (x = {}) => ({ ...CL.newRun('normal'), skill: { s: 7, v: 1, h: {}, f: {} }, region: 9, stage: 410, wins: 409, phase: 'event', team: [M('a'), M('b', 40)], bank: [], bag: {}, boosts: [], event: { type: 'auktion' }, ...x });
const neu = x => { const r = lauf(x); assert(CL.auktionStart(r, RK, R, P)); return r; };
{ // Häufigkeit: vor Paldea nie
  const zahl = region => { let n = 0; for (let i = 0; i < 30000; i++) if (CL.rollEvent(lauf({ region, event: null }), R).type === 'auktion') n++; return n / 30000; };
  for (const q of [undefined, 1, 2, 8]) assert.equal(zahl(q), 0, 'Region ' + q); const z = zahl(9); assert(Math.abs(z - 5 / 105) < 0.006, 'war ' + z); assert(CL.REGION_MAX < CL.AUKTION_AB, 'noch abgeschaltet');
}
{ // Abläufe mit zufälligem Bieten: Preise, Zahlung, Gewinne
  const z = { du: 0, preis: [0, 0, 0], n: [0, 0, 0], art: {}, bluff: 0, leer: 0 };
  for (let i = 0; i < 6000; i++) {
    const r = neu({ team: [M('a', 2 + Math.floor(R() * 90)), M('b', 40)] }), e = r.event; assert.equal(e.K.length, 3); assert(e.K[2].zu && !e.K[0].zu && !e.K[1].zu); assert(e.K[0].k !== e.K[1].k || e.K[0].k === 'item');
    const j = CL.aukKann(r, r.team[0]) ? 0 : 1; assert(CL.auktionZahlt(r, j, R)); assert(!CL.auktionZahlt(r, 1, R), 'nur einmal wählen'); const m = CL.auktionM(r); let soll = m.level, en = 0, fi = 0, mo = 0;
    for (let q = 0; q < 3; q++) {
      assert.equal(e.i, q); const k = e.K[q], nass = A.nass(k); assert.equal(e.raus[A.ANGLER] && e.L[A.ANGLER] === 0, !nass, 'Angler nur bei Wasser'); let n = 0;
      while (e.ph === 'biet') {
        assert(++n < 60); assert(e.f !== A.DU, 'sonst wäre Schluss'); const vor = e.g, S = R() < 0.75 && CL.auktionGeht(r) ? CL.auktionBiet(r, R) : CL.auktionPass(r, R); assert(S.length); let g = vor;
        for (const s of S) if (s.g) { assert.equal(s.g, g + e.u); g = s.g; if (s.w < 3) assert(g <= e.L[s.w], 'keiner über seiner Grenze'); } assert.equal(g, e.g);
      }
      assert.equal(k.weg, e.f); assert(!CL.auktionBiet(r, R) && !CL.auktionPass(r, R)); if (k.weg === -1) z.leer++; if (k.weg === A.DU) { z.du++; soll -= k.g; z.preis[q] += k.g / e.u; z.n[q]++; if (k.k === 'energy') en += k.t.length; if (k.k === 'item') fi++; if (k.k === 'mon') mo++; } assert.equal(m.level, soll); assert(m.level >= 1);
      if (q === 2) { const a = k.niete ? 'Niete' : k.k; z.art[a] = (z.art[a] || 0) + 1; } CL.auktionWeiter(r, R);
    }
    assert.equal(Object.values(CL.skillOf(r).f).reduce((a, b) => a + b, 0), en); const typ = []; while (r.event) { typ.push(r.event.type); assert(r.event.type === 'shop' ? r.event.found === 'auktion' : r.event.auktion); CL.endEvent(r); } assert.equal(typ.length, fi + mo); assert.equal(r.phase, 'fight');
  }
  console.log('Ersteigert im Schnitt ' + (z.du / 6000).toFixed(2) + ' Kisten, Preis in Geboten ' + z.preis.map((p, i) => (p / z.n[i]).toFixed(1)).join(' / ') + ', verdeckte Kiste:', z.art, 'niemand will sie:', z.leer);
  const r = neu(), m = r.team[0]; CL.auktionZahlt(r, 0, R); m.level = r.event.g + r.event.u; if (r.event.f !== A.DU) assert(!CL.auktionGeht(r), 'nicht unter Level 1'); m.level++; assert(CL.auktionGeht(r));
}
{ // Was bringt kluges Bieten? Grenze je Kiste ihr Wert, bei der verdeckten der Schnitt. Ergebnis: Wert minus Preis in Geboten
  const E = [0, 0]; for (let i = 0; i < 6000; i++) { const r = neu({ team: [M('a', 90), M('b', 90)] }), e = r.event; CL.auktionZahlt(r, 0, R); for (let q = 0; q < 3; q++) { const k = e.K[q], w = k.zu ? 6 : k.wert; while (e.ph === 'biet') (A.naechst(e) <= w * e.u && CL.auktionGeht(r) ? CL.auktionBiet : CL.auktionPass)(r, R); if (k.weg === A.DU) { E[0] += k.wert - k.g / e.u; E[1]++; } CL.auktionWeiter(r, R); } }
  console.log('Vernünftig geboten: ' + (E[1] / 6000).toFixed(2) + ' Kisten, Gewinn ' + (E[0] / 6000).toFixed(2) + ' Gebote je Auktion');
}
{ // Verdeckte Kiste (Jan, 01.01.2027): episch, seltener legendär, selten schillernd oder Animatic
  const K = [...RK, C('i', 'Gengar', 'Psychic', 'Illustration rare'), C('j', 'Snorlax', 'Colorless', 'Illustration rare')], N = 20000, z = { 4: 0, 5: 0, energy: 0, niete: 0, sh: 0, an: 0, mon: 0 }, offen = { n: 0, sh: 0 };
  assert.deepEqual(['i', 'g'].map(id => Math.min(5, CL.rarTier(K.find(c => c.id === id).rar))), [4, 5]);
  for (let i = 0; i < N; i++) { const r = lauf(); assert(CL.auktionStart(r, K, R, Object.fromEntries(K.map(c => [c.id, c])))); const k = r.event.K[2]; for (const o of r.event.K.slice(0, 2)) if (o.k === 'mon') { offen.n++; offen.sh += o.leg.shiny; } if (k.niete) z.niete++; else if (k.k === 'energy') z.energy++; else { z[k.st]++; z.mon++; z.sh += k.leg.shiny; z.an += !!k.leg.ani; if (k.leg.ani) assert(k.leg.mv, 'zweite Attacke'); } }
  const p = (n, m = N) => n / m * 100; console.log('Verdeckt: episch ' + p(z[4]).toFixed(1) + ' %, legendär ' + p(z[5]).toFixed(1) + ' %, zwei Energien ' + p(z.energy).toFixed(1) + ' %, Niete ' + p(z.niete).toFixed(1) + ' %, davon schillernd ' + p(z.sh, z.mon).toFixed(1) + ' %, Animatic ' + p(z.an, z.mon).toFixed(1) + ' % der Karten');
  assert(Math.abs(p(z.energy) - 30) < 2 && Math.abs(p(z.niete) - 15) < 2 && p(z[4]) > 43 && p(z[4]) < 48 && p(z[5]) > 8 && p(z[5]) < 12); const s = p(z.sh, z.mon), a = p(z.an, z.mon); assert(s > 7 && s < 10 && a > 4 && a < 7); assert(p(offen.sh, offen.n) < 2, 'nur die verdeckte Kiste hat die höhere Chance');
  const nurG = RK.filter(c => 'abcg'.includes(c.id)); for (let i = 0; i < 300; i++) { const r = lauf(); CL.auktionStart(r, nurG.slice(0, 3), R, P); assert.equal(r.event.K.length, 3); assert(r.event.K[2].zu); }
}
console.log('ok    Regeln');
if (process.argv.includes('--regeln')) process.exit(0);
// Oberfläche (braucht Playwright und Kartendaten von TCGdex). TEIL=name prüft nur einen Teil: karte, voll, rand, ki, film
const http = require('http'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(W, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()},get aus(){return clAuS}};\nconst API = '") : b); }); });
const err = [], bild = process.argv.slice(2).find(a => !a.startsWith('--')), TEIL = process.env.TEIL, film = !!process.env.FILM, F = 'sv03.5-';
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true }); const b = await chromium.launch(); let g;
  const kern = [M(F + '003', 60), M(F + '006', 52), M(F + '009', 45), M(F + '025', 44), M(F + '150', 40)], leg = (id, x) => ({ id: F + id, level: 62, shiny: false, ...x });
  const K = [{ k: 'energy', t: ['Water'], wert: 4 }, { k: 'item', i: 'claw', wert: 3 }, { k: 'mon', leg: leg('205'), wert: 8, zu: true }];
  const auf = async (event, sicht = { width: 390, height: 844 }, x = {}) => { if (g) await g.context().close(); const c = await b.newContext({ serviceWorkers: 'block', viewport: sicht, deviceScaleFactor: bild ? 2 : 1, ...(film && bild ? { recordVideo: { dir: bild, size: sicht } } : {}) }); g = await c.newPage(); g.setDefaultTimeout(20000); g.on('pageerror', e => err.push(e.message)); await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
    await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ start: null, auf: { z: 99 }, team: kern, event, ...x }));
    await g.waitForSelector('#clPop .evx[data-ev="auktion"]', { timeout: 60000 }); await g.waitForTimeout(1500); };
  const foto = async (n, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, run = () => g.evaluate(() => { const r = __cl.cur.cardlocke; return { e: r.event, f: r.skill.f, lv: r.team.map(m => m.level), ph: r.phase }; });
  const passt = async n => { const q = await g.evaluate(() => { const p = document.getElementById('clPop'), s = p.querySelector('.scr'); return { quer: s.scrollWidth - s.clientWidth, hoch: s.scrollHeight - s.clientHeight, raus: [...p.querySelectorAll('.auB:not(.du) b,.auB small,.auS,button')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), q: [...p.querySelectorAll('q')].filter(x => { const b = x.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth; }).length }; }); assert(q.quer <= 1 && q.hoch <= 1 && !q.raus.length && !q.q, n + ': ' + JSON.stringify(q)); };
  const ruhe = () => g.waitForFunction(() => !__t.aus, null, { timeout: 30000 }), drueck = async q => { await g.click('[data-au="' + q + '"]'); await ruhe(); };
  const stand = (i, x = {}) => ({ type: 'auktion', seen: true, u: 1, z: kern[0].id, K, i, g: 2, f: 1, raus: [true, false, false, false], L: [1, 3, 4], bl: true, ph: 'biet', ...x }), teil = async (n, f) => { if (!TEIL || TEIL === n) { await f(); console.log('ok    ' + n); } };
  await teil('karte', async () => { // echter Ablauf mit gewürfelten Kisten
    await auf({ type: 'auktion' }); await passt('Eingang'); await foto('1-eingang'); await g.click('[data-auz="0"]'); await g.waitForTimeout(1500); await foto('2-eroeffnung'); await ruhe(); await passt('Gebot'); await foto('3-gebot', 300);
    for (let i = 0; i < 3; i++) { for (let n = 0; n < 40; n++) { const { e } = await run(); if (e.ph === 'weg') break; await drueck(e.g + e.u <= 5 * e.u ? 'hoeher' : 'passen'); } const { e } = await run(); assert.equal(e.ph, 'weg'); await foto('4-kiste-' + (i + 1), 700); await passt('Ende ' + i); await g.click('[data-au="weiter"]'); if (i < 2) await ruhe(); } assert.notEqual((await run()).e?.type, 'auktion');
  });
  await teil('voll', async () => { // feste Kisten: Bluff, Zuschlag, Zahlung, verdeckte Kiste geht auf, Pokémon kommt danach
    await auf(stand(0)); await passt('Bluff'); await foto('5-bluff'); await g.evaluate(() => { __cl.cur.cardlocke.event.L = [1, 2, 2]; }); await drueck('hoeher'); let r = await run(); assert.equal(r.e.f, 3); assert.equal(r.lv[0], 57); assert.equal(r.f.Water, 1); await passt('Zuschlag'); await foto('6-zuschlag', 600);
    await auf(stand(2, { L: [1, 2, 0], raus: [true, false, true, false] })); await passt('verdeckt'); await foto('7-verdeckt'); await g.click('[data-au="hoeher"]'); await g.waitForSelector('.auW.hoch'); await foto('8-deckel', 330); await ruhe(); await foto('9-offen', 700); await passt('offen'); await g.click('[data-au="weiter"]'); await g.waitForSelector('[data-pick="0"]', { timeout: 6000 }).catch(async e => { await foto('fehler'); console.log(JSON.stringify(await g.evaluate(() => { const r = __cl.cur.cardlocke; return [r.phase, r.event, r.auMon]; }))); throw e; }); r = await run(); assert(r.e.auktion); await foto('10-mitnehmen', 1500);
    for (const [n, x] of [['episch', { id: F + '183' }], ['schillernd', { id: F + '200', shiny: true }], ['animatic', { id: F + '205', ani: true }]]) { await auf(stand(2, { K: [K[0], K[1], { ...K[2], leg: { ...K[2].leg, ...x } }], f: 3, g: 6, raus: [true, true, true, false], ph: 'weg' })); await passt(n); await foto('12-' + n); }
    await auf(stand(1, { L: [1, 3, 0], raus: [true, false, true, false] })); await drueck('passen'); r = await run(); assert.equal(r.e.f, 1); assert.equal(r.lv[0], 60); await foto('11-verloren', 600); await auf(stand(0), undefined, { team: [{ ...kern[0], level: 3 }, kern[1]] }); assert(await g.$eval('[data-au="hoeher"]', x => x.disabled)); await passt('zu wenig Level');
  });
  await teil('rand', async () => { for (const [n, s] of [['320', { width: 320, height: 568 }], ['quer', { width: 844, height: 390 }], ['tablet', { width: 820, height: 1180 }]]) { await auf({ type: 'auktion' }, s); await foto('g-eingang-' + n); await passt('Eingang ' + n); await auf(stand(2, { g: 120, u: 20 }), s); await foto('g-gebot-' + n); await passt('Gebot ' + n); } });
  await teil('ki', async () => { await auf({ type: 'auktion' }); await g.evaluate(() => { window.__e = __cl.cur.cardlocke.event; KI.start(); }); await g.waitForFunction(() => __cl.cur.cardlocke.event !== __e, null, { timeout: 90000 }); const e = await g.evaluate(() => { KI.ende(); return __e; }); assert(e.K.every(k => k.weg != null), 'alle Kisten vergeben'); });
  if (film) { await auf({ type: 'auktion', K, u: 1, i: 0 }); await g.click('[data-auz="0"]'); await ruhe(); await g.waitForTimeout(700); for (let i = 0; i < 3; i++) { const max = [4, 2, 99][i]; for (;;) { const { e } = await run(); if (e.ph === 'weg') break; await drueck(e.g + 1 <= max ? 'hoeher' : 'passen'); await g.waitForTimeout(450); } await g.waitForTimeout(1500); await g.click('[data-au="weiter"]'); if (i < 2) { await ruhe(); await g.waitForTimeout(600); } } await g.waitForTimeout(2500); }
  await g?.context().close(); await b.close(); srv.close(); assert.deepEqual(err, []); console.log('ok    Oberfläche');
})().catch(e => { console.error(e); process.exit(1); });
