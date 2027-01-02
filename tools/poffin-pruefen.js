// Prüft „Knurspe kochen“ (Sinnoh): Regeln, Häufigkeit, Oberfläche.  Aufruf: node tools/poffin-pruefen.js [--regeln] [Bildordner]   TEIL=spiel|guete|rand|ki prüft nur einen Teil
const assert = require('node:assert'), CL = require('../cardlocke.js'), P = require('../poffin.js'), B = require('../battle.js'), R = Math.random;
const M = (id, level = 50) => ({ id, level, moves: [null], kos: 0 });
const lauf = (x = {}) => ({ ...CL.newRun('nuzlocke'), skill: { s: 7, v: 1, h: {}, f: {} }, region: 4, stage: 410, wins: 409, phase: 'event', team: [M('a'), M('b', 40)], bank: [], bag: {}, boosts: [], event: { type: 'poffin' }, ...x });
{ // Häufigkeit: vor Sinnoh nie
  const zahl = region => { let n = 0; for (let i = 0; i < 30000; i++) if (CL.rollEvent(lauf({ region, event: null }), R).type === 'poffin') n++; return n / 30000; };
  for (const q of [undefined, 1, 2, 3]) assert.equal(zahl(q), 0, 'Region ' + q); const z = zahl(4); assert(Math.abs(z - 5 / 105) < 0.006, 'war ' + z); assert(CL.REGION_MAX < CL.POFFIN_AB, 'noch abgeschaltet');
}
{ // Beeren, Güte, Bonus
  assert.deepEqual(Object.values(P.ART).flat().sort(), Object.keys(B.ITEMS).filter(k => B.ITEMS[k].berry).sort(), 'jede Beere gibt genau einen Bonus');
  for (let i = 0; i < 300; i++) { const e = {}; P.start(e, R); assert.deepEqual(e.K.map(P.artVon), ['kp', 'dmg', 'tempo']); assert(!P.start(e, R)); assert(P.beere(e, i % 3, R)); assert(!P.beere(e, 0, R)); assert.equal(e.d[0], -e.d[1]); assert.equal(P.lage(e, 0, e.d[0] * P.TEMPO[0]), 1); assert(!P.passt(1, P.lage(e, 1, e.d[0]))); }
  const g = { hp: 400, dmg: 50 }, koche = (i, s) => { const e = {}; P.start(e, R); P.beere(e, i, R); for (const x of s) P.runde(e, x); return e; };
  assert.equal(koche(0, [1, 1]).q, undefined); for (const [s, q] of [[0, 0], [0.34, 0], [0.4, 1], [0.7, 2], [0.9, 3]]) assert.equal(koche(0, [s, s, s]).q, q, 'Anteil ' + s);
  const m = {}; for (let i = 0; i < 3; i++) { const e = koche(i, [1, 1, 1]); assert(P.fuettern(e, m, g)); assert(!P.fuettern(e, m, g), 'nur einmal'); } assert.deepEqual(m, { hpUp: 64, dmgUp: 8, walkP: 60 }); P.fuettern(koche(2, [0, 0, 0]), m, g); assert.equal(m.walkP, 75); assert.equal(CL.walkVon(m), 1.75); assert.equal(CL.walkVon({}), 1);
  assert.equal(CL.geistExtra({ walkP: 40 }).walkUp, 1.4); assert(!('walkUp' in CL.geistExtra({})));
}
console.log('ok    Regeln'); if (process.argv.includes('--regeln')) process.exit(0);
const http = require('http'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(W, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()},get r(){return cur.cardlocke},werte:()=>cur.cardlocke.team.map(m=>{const f=clFighter(cur,m);return[f.maxHp,Math.round(f.dmg/Battle.DMG_SCALE),f.walkUp]})};\nconst API = '") : b); }); });
const err = [], bild = process.argv.slice(2).find(a => !a.startsWith('--')), TEIL = process.env.TEIL, F = 'sv03.5-';
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true }); const b = await chromium.launch(); let g;
  const kern = [M(F + '003', 60), M(F + '006', 52), M(F + '009', 45), M(F + '025', 44), M(F + '150', 40)];
  const auf = async (event, sicht = { width: 390, height: 844 }, x = {}) => { if (g) await g.context().close(); const c = await b.newContext({ serviceWorkers: 'block', viewport: sicht, deviceScaleFactor: bild ? 2 : 1 }); g = await c.newPage(); g.setDefaultTimeout(30000); g.on('pageerror', e => err.push(e.message)); await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
    await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ start: null, auf: { z: 99 }, team: kern.map(m => ({ ...m })), event, ...x }));
    await g.waitForSelector('#clPop .evx[data-ev="poffin"]', { timeout: 20000 }); await g.waitForTimeout(1800); };
  const foto = async (n, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, ev = () => g.evaluate(() => __t.r.event);
  const passt = async n => { const q = await g.evaluate(() => { const p = document.getElementById('clPop'), s = p.querySelector('.scr'); return { quer: s.scrollWidth - s.clientWidth, hoch: s.scrollHeight - s.clientHeight, raus: [...p.querySelectorAll('button,small,.poU span,.poS')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) }; }); assert(q.quer <= 1 && q.hoch <= 1 && !q.raus.length, n + ': ' + JSON.stringify(q)); };
  const fest = (x = {}) => ({ type: 'poffin', seen: true, K: ['sitrus', 'liechi', 'salac'], b: 'liechi', d: [1, -1, 1], s: [], ...x }), teil = async (n, f) => { if (!TEIL || TEIL === n) { await f(); console.log('ok    ' + n); } };
  // rührt mit der Maus: faktor = Anteil am richtigen Tempo
  const ruehre = async (faktor, fotos = {}) => { const k = await g.locator('.poT').boundingBox(), X = k.x + k.width / 2, Y = k.y + k.height * 0.49, rx = k.width * 0.2, ry = rx * 86 / 122; let a = 0, vor = Date.now(), t0 = vor; await g.mouse.move(X + rx, Y); await g.mouse.down();
    for (;;) { const e = await ev(); if (!e || e.q != null) break; const i = e.s.length, n = Date.now(); a += e.d[i] * P.TEMPO[i] * faktor * Math.PI * 2 * (n - vor) / 1000; vor = n; await g.mouse.move(X + Math.cos(a) * rx, Y + Math.sin(a) * ry); for (const s in fotos) if (n - t0 > s * 1000) { await foto(fotos[s]); delete fotos[s]; } assert(n - t0 < 60000, 'dauert zu lang'); } await g.mouse.up(); await g.waitForSelector('.poK'); };
  await teil('spiel', async () => { // ganzer Ablauf: wählen, rühren, füttern
    await auf({ type: 'poffin' }); await passt('Eingang'); await foto('1-eingang'); await g.click('[data-pob="1"]'); await g.waitForSelector('.poT'); await foto('2-beeren', 450); await passt('Topf'); await foto('3-bereit', 1600);
    await ruehre(1, { 3: '4-runde-1', 10: '5-runde-2' }); const e = await ev(); console.log('      Anteil im richtigen Tempo', e.s.map(x => x.toFixed(2)).join(' ')); assert(e.q >= 2, 'gut gerührt'); await passt('Ergebnis'); await foto('6-ergebnis', 1500);
    const vor = await g.evaluate(() => __t.werte()); await g.click('[data-pog="1"]'); await g.waitForFunction(() => __t.r.event?.type !== 'poffin'); const nach = await g.evaluate(() => __t.werte()), m = await g.evaluate(() => __t.r.team[1]); assert(m.dmgUp > 0); assert(Math.abs(nach[1][1] - vor[1][1] - m.dmgUp) <= 1, vor[1] + ' zu ' + nach[1]); assert.deepEqual(nach[0], vor[0]); await foto('7-danach', 900);
  });
  await teil('guete', async () => {
    await auf(fest()); await g.waitForTimeout(600); await ruehre(1.8, { 5: '8-zu-schnell' }); assert.equal((await ev()).q, 0); await foto('9-angebrannt', 1500);
    await auf(fest({ b: 'sitrus' })); await ruehre(0.3, { 5: '10-zu-langsam' }); assert.equal((await ev()).q, 0);
    for (const [i, k] of ['sitrus', 'liechi', 'salac'].entries()) { await auf(fest({ b: k, s: [1, 1, 1], q: 1 + i })); await passt(k); await foto('11-' + k); }
    await g.click('[data-pog="0"]'); await g.waitForFunction(() => __t.r.team[0].walkP === 60); assert(Math.abs((await g.evaluate(() => __t.werte()))[0][2] - 1.6) < 1e-9);
  });
  await teil('rand', async () => { for (const [n, s] of [['320', { width: 320, height: 568 }], ['quer', { width: 844, height: 390 }], ['tablet', { width: 820, height: 1180 }]]) { await auf({ type: 'poffin' }, s); await foto('g-eingang-' + n); await passt('Eingang ' + n); await auf(fest(), s); await foto('g-topf-' + n); await passt('Topf ' + n); await auf(fest({ s: [1, 1, 1], q: 3 }), s); await foto('g-ergebnis-' + n); await passt('Ergebnis ' + n); } });
  await teil('ki', async () => { await auf({ type: 'poffin' }); await g.evaluate(() => { window.__e = __t.r.event; KI.start(); }); await g.waitForFunction(() => __t.r.event !== __e, null, { timeout: 90000 }); const e = await g.evaluate(() => { KI.ende(); return __e; }); assert(e.fertig); console.log('      KI rührt', e.s.map(x => x.toFixed(2)).join(' '), 'Güte', e.q); });
  await g?.context().close(); await b.close(); srv.close(); assert.deepEqual(err, []); console.log('ok    Oberfläche');
})().catch(e => { console.error(e, err); process.exit(1); });
