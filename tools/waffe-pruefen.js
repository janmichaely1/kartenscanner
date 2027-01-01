// Prüft die ultimative Waffe (Kalos) und Azetts Blume: Regeln, Häufigkeit, Oberfläche.  Aufruf: node tools/waffe-pruefen.js [--regeln] [Bildordner]
const assert = require('node:assert'), CL = require('../cardlocke.js'), R = Math.random, F = 'sv03.5-';
const M = (id, level = 5, x = {}) => ({ id, level, moves: [null], kos: 0, ...x });
const lauf = (x = {}) => ({ ...CL.newRun('nuzlocke'), skill: { s: 7, v: 1, h: {}, f: {} }, region: 6, stage: 610, wins: 609, phase: 'event', team: [M('a', 30), M('b', 20), M('c', 10)], bank: [M('d', 5)], bag: {}, boosts: [], event: { type: 'waffe' }, ...x });
const lv = r => [...r.team, ...r.bank].map(m => m.level), sum = r => lv(r).reduce((a, b) => a + b, 0);
{ // Angebot 1: alle Level, die Summe bleibt gleich, die Vorschau stimmt
  for (const j of [0, 1, 2, -1]) { const r = lauf(), s = sum(r), plan = CL.waffePlan(r, 1, j), L = CL.waffeFeuer(r, 1, j); assert.deepEqual(L.map(z => z.neu), plan.map(z => z.neu), 'Vorschau = Ergebnis'); assert.equal(sum(r), s); assert.equal(CL.at(r, j).level, 1); for (const z of L) assert.equal([...r.team, ...r.bank].find(m => m.id === z.id).level, z.neu); assert.equal(CL.waffeFeuer(r, 1, 0), null, 'nur einmal'); }
  const r = lauf({ team: [M('a', 1), M('b', 9)], bank: [] }); assert(!CL.waffeOk(r, 1, 0), 'Level 1 hat nichts abzugeben'); assert(!CL.waffeOk(lauf({ team: [M('a', 9)], bank: [] }), 1, 0), 'niemand da, der etwas bekommt');
}
{ // Angebot 2
  const r = lauf({ team: [M('a', 30), M('b', 2), M('c', 1)], bank: [] }); CL.waffeFeuer(r, 2, 1); assert.deepEqual(lv(r), [28, 1, 1], 'nie unter Level 1'); assert(r.team[1].shiny && r.team[1].dmgP === 20 && !r.team[0].shiny && !r.team[0].dmgP);
}
{ // Ablehnen: eine Blume, kein Preis
  const r = lauf(), v = lv(r); assert(CL.waffeNein(r)); assert.equal(r.blume, 1); assert.deepEqual(lv(r), v); assert(!CL.waffeNein(r)); CL.blumeWeg(r); assert(!r.blume);
}
{ // Häufigkeit: abgeschaltet nie, sonst erst ab Kalos und einmal im Run
  const zahl = (x, n = 15000) => { let k = 0; for (let i = 0; i < n; i++) if (CL.rollEvent(lauf({ event: null, ...x }), R).type === 'waffe') k++; return k / n; };
  assert.equal(zahl({}), 0, 'noch abgeschaltet'); const alt = CL.JOHTO_PCT.waffe; CL.JOHTO_PCT.waffe = 3; const z = zahl({}); assert(z > 0.02 && z < 0.04, 'war ' + z); assert.equal(zahl({ region: 5 }), 0); for (const w of [1, 2, 3]) assert.equal(zahl({ waffe: w }), 0); CL.JOHTO_PCT.waffe = alt;
}
console.log('ok    Regeln');
if (process.argv.includes('--regeln')) process.exit(0);
// Oberfläche (braucht Playwright und Kartendaten von TCGdex). Bilder in den angegebenen Ordner, FILM=1 nimmt dazu Filme auf, TEIL=eins|zwei|icon|blume|kiblume|ki|eng spielt nur einen Teil
const http = require('http'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(W, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},get sim(){return arena?.sim},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
const err = [];
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(); let g; const kern = [M(F + '003', 60), M(F + '006', 52), M(F + '009', 45), M(F + '025', 44), M(F + '150', 40)];
  const auf = async (x = {}, sicht = { width: 390, height: 844 }) => { if (g) await g.context().close(); const c = await b.newContext({ serviceWorkers: 'block', viewport: sicht, deviceScaleFactor: 2, ...(process.env.FILM && bild ? { recordVideo: { dir: bild, size: sicht } } : {}) }); g = await c.newPage(); g.setDefaultTimeout(20000); g.on('pageerror', e => err.push(e.message)); await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
    await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ start: null, auf: { z: 99 }, team: kern, bank: [], ...x }));
    if (!x.phase) { await g.waitForSelector('#clPop .scr h2, #clPop [data-wa]', { timeout: 60000 }); await g.waitForTimeout(1600); } };
  const foto = async (n, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, run = () => g.evaluate(() => { const r = __cl.cur.cardlocke; return { e: r.event, team: r.team, blume: r.blume, waffe: r.waffe, ph: r.phase }; });
  const passt = async n => { const q = await g.evaluate(() => { const p = document.getElementById('clPop'), s = p.querySelector('.scr'); return { quer: s.scrollWidth - s.clientWidth, hoch: s.scrollHeight - s.clientHeight, raus: [...p.querySelectorAll('.waL b,.waL span:not(.evT),.waL strong,.waW2 b,.waW2 span,button')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map(x => x.textContent) }; }); const ok = q.quer <= 1 && q.hoch <= 1 && !q.raus.length; if (!ok) console.log('PASST NICHT ' + n + ': ' + JSON.stringify(q)); schief ||= !ok; };
  let schief = false; const teil = t => !process.env.TEIL || process.env.TEIL.split(',').includes(t), zu = () => g.waitForFunction(() => document.getElementById('clWaf').hidden && document.querySelector('#clNext'), null, { timeout: 15000 }).catch(async e => { await foto('fehler'); throw e; });
  if (teil('eins')) {
    await auf(); await passt('Angebot'); await foto('1-angebot'); await g.click('[data-wa="1"]'); await g.waitForSelector('[data-wawer="0"]'); await passt('Wer gibt'); await foto('2-wer-gibt', 500); await g.click('[data-wawer="0"]'); await g.waitForSelector('#clWaGo'); await passt('Vorschau 1'); await foto('3-vorschau-level', 500); const v = await g.$$eval('.waL em', L => L.map(x => +x.textContent));
    await g.click('#clWaGo'); for (let i = 0; i < 6; i++) await foto('4-schuss-level-' + i, 1000); await zu(); await foto('5-verteilt', 900); await passt('Ergebnis 1'); const r = await run(); assert.deepEqual(r.e.L.map(z => z.neu), v); assert.equal(r.team[0].level, 1); await g.click('#clNext'); await g.waitForTimeout(400); assert.notEqual((await run()).e?.type, 'waffe'); console.log('ok    Level verteilen ' + v);
  }
  if (teil('zwei')) {
    await auf(); await g.click('[data-wa="2"]'); await g.waitForSelector('[data-wawer="1"]'); await g.click('#clWaBack'); await g.waitForSelector('[data-wa="2"]'); await g.click('[data-wa="2"]'); await g.click('[data-wawer="1"]'); await g.waitForSelector('#clWaGo'); await passt('Vorschau 2'); await foto('6-vorschau-kraft', 500); await g.click('#clWaGo'); for (let i = 0; i < 7; i++) await foto('7-schuss-kraft-' + i, 900); await zu(); await foto('8-schillert', 900); await passt('Ergebnis 2'); const r = await run(); assert(r.team[1].shiny && r.team[1].dmgP === 20); assert.deepEqual(r.team.map(m => m.level), [58, 50, 43, 42, 38]); console.log('ok    Kraft bündeln');
  }
  if (teil('icon')) { // die Kraft steht als Gesicht bei den Werten, erst antippen zeigt den Text
    for (const [n, s] of [['', { width: 390, height: 844 }], ['-320', { width: 320, height: 568 }], ['-quer', { width: 844, height: 390 }]]) {
      await auf({ phase: 'fight', event: null, waffe: 2, stage: 612, wins: 611, team: kern.map((m, i) => i ? m : { ...m, shiny: true, dmgP: 20 }) }, s); await g.waitForSelector('#clGo', { timeout: 60000 }); await g.evaluate(() => { document.querySelectorAll('#clParty button, #clParty [data-pj]')[0].click(); }); await g.waitForSelector('.waI button'); assert(!await g.$('#clSheet .trNote')); await foto('13-icon' + n, 1200);
      await g.click('.waI button'); assert(/20\s% mehr Schaden/.test(await g.textContent('#clSheet .trNote'))); await foto('14-icon-offen' + n, 500); await g.click('.waI button'); assert(!await g.$('#clSheet .trNote')); } console.log('ok    Icon bei den Werten');
  }
  if (teil('blume')) {
    await auf(); await g.click('#clWaNo'); await g.waitForSelector('#clNext'); await passt('Azett'); await foto('9-azett', 1200); assert.equal((await run()).blume, 1); await g.click('#clNext'); await g.waitForTimeout(700);
    await auf({ phase: 'fight', event: null, blume: 1, waffe: 3, stage: 612, wins: 611, team: kern.map(m => ({ ...m, level: 190 })) }); await g.waitForSelector('#clGo', { timeout: 60000 });
    await g.evaluate(() => document.querySelector('[data-bar="hand"]').click()); await foto('10-hand', 900); await g.evaluate(() => document.querySelector('[data-bar="hand"]').click()); await g.evaluate(() => document.querySelector('#clGo').click());
    await g.waitForFunction(() => { const q = __t.sim; return q && q.t > 2 && !document.getElementById('clBlume').hidden; }, null, { timeout: 60000 }); await g.evaluate(() => { for (const f of __t.sim.alive()) if (f.team === 'p') f.hp = f.maxHp * 0.3; }); await foto('11-kampf', 300); const vor = await g.evaluate(() => { const T = () => __t.sim.alive().filter(f => f.team === 'p').map(f => f.hp / f.maxHp), a = T(); document.getElementById('clBlume').click(); return [Math.max(...a), Math.min(...T())]; }); assert(vor[0] < 0.5 && vor[1] > 0.999, 'voll geheilt: ' + vor); await foto('12-heilt', 350); await foto('12-heilt-b', 500);
    const q = await g.evaluate(() => ({ b: __cl.cur.cardlocke.blume, zu: document.getElementById('clBlume').hidden })); assert(!q.b && q.zu, JSON.stringify(q)); console.log('ok    Blume heilt das Team');
  }
  if (teil('kiblume')) { await auf({ phase: 'fight', event: null, blume: 1, waffe: 3, stage: 612, wins: 611, team: kern.map(m => ({ ...m, level: 190 })) }); await g.waitForSelector('#clGo', { timeout: 60000 }); await g.evaluate(() => KI.start()); await g.waitForFunction(() => __t.sim?.t > 1 && !document.getElementById('clBlume').hidden, null, { timeout: 30000 }); await g.evaluate(() => { for (const f of __t.sim.alive()) if (f.team === 'p') f.hp = f.maxHp * 0.2; }); await g.waitForFunction(() => !__cl.cur.cardlocke.blume, null, { timeout: 5000 }); await g.evaluate(() => KI.ende()); console.log('ok    KI setzt die Blume ein'); }
  if (teil('ki')) { await auf(); await g.evaluate(() => { window.__e = __cl.cur.cardlocke.event; KI.start(); }); await g.waitForFunction(() => __cl.cur.cardlocke.event !== __e, null, { timeout: 60000 }); const q = await g.evaluate(() => ({ e: __e, an: KI.an })); await g.evaluate(() => KI.ende()); assert(q.e.ende && q.an, JSON.stringify(q)); console.log('ok    KI wählt Angebot ' + q.e.a + ' und spielt weiter'); }
  if (teil('eng')) for (const [n, s] of [['320', { width: 320, height: 568 }], ['quer', { width: 844, height: 390 }]]) {
    await auf({ team: [...kern, M(F + '143', 33)] }, s); await passt('Angebot ' + n); await foto('g-angebot-' + n); await g.click('[data-wa="2"]'); await g.waitForSelector('[data-wawer="0"]'); await passt('Wahl ' + n); await foto('g-wahl-' + n, 400); await g.click('[data-wawer="0"]'); await g.waitForSelector('#clWaGo'); await passt('Vorschau ' + n); await foto('g-vorschau-' + n, 400); await g.click('#clWaGo'); await foto('g-schuss-' + n, 3600); await g.click('#clWaf'); await zu(); await passt('Ergebnis ' + n); await foto('g-ergebnis-' + n, 700); console.log('ok    ' + n);
  }
  await g.context().close(); await b.close(); srv.close(); assert.deepEqual(err, []); assert(!schief, 'etwas passt nicht ins Bild'); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(String(e.stack).slice(0, 900), err.slice(0, 3)); process.exit(1); });
