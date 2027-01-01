// Prüft die gemalten Beeren (beeren.js) im Spiel: Beerenbaum, Symbole am Pokémon, Beeren in der Arena.  Aufruf: node tools/beeren-bild-pruefen.js [Bildordner]
// Braucht Playwright und das Netz (echte Karten von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), Beeren = require('../beeren.js'), AR = require('../arenas.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
assert.deepEqual([...Beeren.ARTEN].sort(), Object.keys(AR.BERRY_COL).sort(), 'jede Beere hat eine Zeichnung');
{ const d = Beeren.defs(); for (const k of Beeren.ARTEN) for (const [, id] of Beeren.svg(k).matchAll(/url\(#(\w+)\)/g)) assert(d.includes('id="' + id + '"'), k + ': ' + id + ' fehlt'); } console.log('ok    acht Zeichnungen, alle Verläufe da');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }, S = 'sv03.5-', M = (n, x) => ({ id: S + n, level: 30, moves: [null], kos: 0, ...x });
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};const API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2], K = Beeren.ARTEN; await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  await Promise.all([['baum', { phase: 'event', event: { type: 'berries', berries: K.slice(0, 5), given: [], sel: 0 } }], ['baum2', { phase: 'event', event: { type: 'berries', berries: K.slice(5), given: [], sel: 0 } }], ...['route', 'island', 'forest', 'cave', 'glacier'].map(a => [a, { phase: 'fight', arena: a }])].map(async ([n, x]) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(60000); g.on('pageerror', e => err.push(e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    const run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, auf: { z: 99 }, team: ['004', '007', '025', '001', '133'].map((m, i) => M(m, { berry: K[i], ...(i > 2 ? { item: 'claw' } : {}) })), bank: [], ...x };
    await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
    await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 5 && !/geladen/.test(document.getElementById('clPop').textContent), null, { timeout: 60000 }); await g.waitForTimeout(1500);
    assert.equal(await g.locator('#clParty .itemBadge.beere svg path').first().count(), 1, 'Symbol am Pokémon');
    if (x.phase === 'fight') {
      await g.evaluate(() => document.getElementById('clGo').click()); await g.waitForFunction(id => __cl.arena?.running && __cl.arena.sim.arenaId === id && __cl.arena.sim.env && __cl.arena.sim.t > 1, n);
      const N = await g.evaluate(() => new Promise(ok => { const a = __cl.arena, s = a.sim, malen = Beeren.malen, liegen = ArenaHD3.beeren, da = new Set(); a.speed = 0.001; // Kampf steht fast still
        Beeren.malen = (c, k, ...r) => { da.add(k); malen(c, k, ...r); }; // direkt vor jedem Bild alle acht hinlegen, auch wenn gerade jemand darauf steht und sie isst
        ArenaHD3.beeren = (g, t) => { if (g === a) s.env.picks = Beeren.ARTEN.map((k, i) => ({ k, x: 45 + i % 4 * 42, y: 145 + (i >> 2) * 44, t0: t - 1, until: Infinity })); return liegen(g, t); };
        setTimeout(() => { a.paused = true; ok(da.size); }, 2500); }));
      assert.equal(+N, 8, n + ': Beeren in der Arena gemalt: ' + N);
    } else assert.equal(await g.locator('.evBeer svg').count(), x.event.berries.length);
    if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); assert.deepEqual(err, []); console.log('ok    ' + n); await c.close();
  })); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
