// Prüft „Entlassen“ in den Karteninfos: Regeln, Nachfrage, Items danach.  Aufruf: node tools/entlassen-pruefen.js [Bildordner]
// Der zweite Teil braucht Playwright und das Netz (echte Kartenwerte von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'fight', team: [M('a'), M('b', { item: 'claw', berry: 'berry' }), M('c')], bank: [M('d'), M('e', { item: 'claw' })], ...x });
{ const r = lauf(); assert.equal(CL.release(r, 0).id, 'a'); assert.deepEqual(r.team.map(m => m.id), ['b', 'c']); assert.equal(r.phase, 'fight'); assert(!r.event); assert.equal(CL.release(r, -1).id, 'd'); assert.deepEqual(r.bank.map(m => m.id), ['e']); }
{ const r = lauf(); CL.release(r, 1); assert.equal(r.phase, 'event'); assert.equal(r.event.found, 'erbe'); const da = [r.event.pick]; CL.endEvent(r); da.push(r.event.pick); CL.endEvent(r); assert.deepEqual(da.sort(), ['berry', 'claw']); assert(!r.event && r.phase === 'fight', 'danach geht es normal weiter'); }
{ const r = lauf({ phase: 'pick', offer: [{ id: 'z' }] }); CL.release(r, -2); assert.equal(r.phase, 'pick'); assert(r.offer); CL.skipPick(r); assert.equal(r.event.found, 'erbe', 'Item kommt nach der Kartenwahl'); }
{ const r = lauf({ rival: { tr: 'x', n: 2, pick: ['a', 'c'] } }); CL.release(r, 0); assert.deepEqual(r.rival.pick, ['c'], 'Kampfauswahl'); }
{ const r = lauf({ team: [M('a')] }); assert.equal(CL.release(r, 0), null, 'letztes Pokémon bleibt'); assert.equal(CL.release(r, -1).id, 'd'); assert.equal(CL.release(r, -9), null); }
for (const x of [{ phase: 'event', event: { type: 'trade' } }, { phase: 'boost' }, { phase: 'over' }, { live: { n: 1, ko: [] } }, { learnQ: [{ id: 'a' }] }, { phase: 'pick', leg: {} }]) { const r = lauf(x); assert.equal(CL.release(r, 0), null); assert.equal(r.team.length, 3); }
console.log('ok    Regeln');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(8000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const S = 'sv03.5-', run = lauf({ auf: { z: 99 }, team: [M(S + '004'), M(S + '007', { item: 'claw', berry: 'berry' }), M(S + '025')], bank: [M(S + '001')] });
  await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
  const namen = () => g.evaluate(() => ({ t: __cl.cur.cardlocke.team.map(m => m.id.slice(-3)).join(), b: __cl.cur.cardlocke.bank.map(m => m.id.slice(-3)).join(), e: __cl.cur.cardlocke.event?.found || '' })), ist = async (n, t, bk, e = '') => { assert.deepEqual(await namen(), { t, b: bk, e }, n); console.log('ok    ' + n); };
  const foto = async n => { if (bild) { await g.waitForTimeout(1200); await g.screenshot({ path: path.join(bild, n + '.png') }); } };
  await g.waitForFunction(() => document.querySelectorAll('#clParty [data-j], #clParty button').length >= 3 && !/geladen/.test(document.getElementById('clPop').textContent), null, { timeout: 90000 });
  const karte = async j => { await g.locator('#clParty button').nth(j).click(); await g.waitForSelector('#clSheet [data-raus="1"]', { timeout: 60000 }); };
  await karte(0); await foto('1-knopf'); await g.click('#clSheet [data-raus="1"]'); await foto('2-nachfrage'); await ist('Nachfrage entlässt noch niemanden', '004,007,025', '001');
  await g.click('#clSheet [data-raus=""]'); await g.waitForSelector('#clSheet .shCard'); await ist('Behalten', '004,007,025', '001');
  await g.click('#clSheet [data-raus="1"]'); await g.click('#clSheet [data-rausja]'); await ist('Team-Pokémon entlassen', '007,025', '001');
  await g.click('#clBar [data-bar="bank"]'); await g.click('#clSheet [data-bankinfo="0"]'); await g.click('#clSheet [data-raus="1"]'); await g.click('#clSheet [data-rausja]'); await ist('Pokéball-Pokémon entlassen', '007,025', '');
  await g.click('#clSheet .shx'); await karte(0); await g.click('#clSheet [data-raus="1"]'); await foto('3-mit-items'); await g.click('#clSheet [data-rausja]'); await ist('Spiel fragt nach den Items', '025', '', 'erbe'); await foto('4-item');
  for (let i = 0; i < 2; i++) { await g.locator('#clPop .evTeam button').first().click(); await g.waitForTimeout(600); } await ist('Items vergeben, es geht weiter', '025', ''); assert.deepEqual(await g.evaluate(() => { const m = __cl.cur.cardlocke.team[0]; return [m.item, m.berry]; }), ['claw', 'berry']);
  await g.locator('#clParty button').nth(0).click(); await g.waitForSelector('#clSheet .shCard'); assert(!await g.$('#clSheet [data-raus]'), 'letztes Pokémon ohne Knopf'); await foto('5-letztes');
  const gespeichert = await g.evaluate(() => JSON.parse(localStorage['kartenscanner.v1']).sessions[0].cardlocke.team.length); assert.equal(gespeichert, 1, 'gespeichert');
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
