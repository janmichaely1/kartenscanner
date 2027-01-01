// RGB-Mews in jedem Run (v892): Session ohne „30 Jahre“ lädt die drei Karten samt Bild mit, zeigt „RGB“ als Seltenheit und hält sie aus den Sets der Session heraus.  Aufruf: node tools/rgb-mew-pruefen.js [Bild.png]
// Braucht Playwright und das Netz (echte Kartenwerte von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }, M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x });
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},sets:s=>[...clSetIds(s)],auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(4e4); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
  await c.route(/\/30th\/[RGB]\/|30C_[RGB]_|me55-[RGB]\//, async r => /limitless/.test(r.request().url()) ? r.fulfill({ response: await c.request.get('https://assets.tcgdex.net/de/me/30th/155/low.webp') }) : r.abort()); // TCGdex hat zu den drei Karten kein Bild, im Spiel kommt es von Limitless. Hier steht ein anderes Bild dafür
  await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const probe = async (id, sets, team) => {
    const run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'pick', auf: { z: 99 }, team, bank: [], offer: [M('30th-R'), M('sv03.5-002'), M('sv03.5-003')] };
    await g.evaluate(([run, id, sets]) => { document.getElementById('lock').classList.add('off'); const s = { id, name: id, lang: 'de', sets, scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, [run, id, sets]);
    await g.waitForFunction(() => { const P = __cl.clPoolMap(__cl.cur); return ['R', 'G', 'B'].every(x => P['30th-' + x]); });
    return g.evaluate(() => { const P = __cl.clPoolMap(__cl.cur); return { fremd: ['R', 'G', 'B'].map(x => !!P['30th-' + x].rgbFremd), chance: Cardlocke.cardChance(P['30th-R']), sets: __t.sets(__cl.cur), bild: P['30th-R'].img, offer: __cl.cur.cardlocke.offer.map(o => o.id) }; });
  };
  const a = await probe('ohne', [{ id: 'sv03.5', name: '151' }], [M('30th-G'), M('sv03.5-001')]);
  assert.deepEqual([a.fremd, a.chance, a.sets, a.offer[0]], [[true, true, true], 0.001, ['sv03.5'], '30th-R']); console.log('ok    ohne „30 Jahre“', a.bild);
  await g.locator('#clParty button').first().click(); await g.waitForSelector('#clSheet .rarW'); assert.equal(await g.textContent('#clSheet .rarW'), 'RGB'); console.log('ok    Seltenheit „RGB“');
  if (process.argv[2]) { await g.waitForTimeout(1500); await g.screenshot({ path: process.argv[2] }); }
  const d = await probe('mit', [{ id: 'sv03.5', name: '151' }, { id: '30th', name: '30 Jahre' }], [M('sv03.5-001')]);
  assert.deepEqual(d.fremd, [false, false, false]); assert(Math.abs(d.chance - 0.005) < 1e-9); console.log('ok    mit „30 Jahre“');
  assert.deepEqual(err, []); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
