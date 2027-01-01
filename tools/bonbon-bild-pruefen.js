// Prüft das Sonderbonbon im Spiel: Traineritem-Wahl (3D), Verteilen (Symbol), Schatz in der Arena.  Aufruf: node tools/bonbon-bild-pruefen.js [Bildordner]
// Braucht Playwright und das Netz (echte Karten von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }, S = 'sv03.5-', M = n => ({ id: S + n, level: 30, moves: [null], kos: 0 });
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};const API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  await Promise.all([['wahl', { phase: 'boost', boost: { offer: [{ k: 'candy' }, { k: 'pika' }], next: 'fight' } }], ['verteilen', { phase: 'boost', boost: { offer: [], candy: 3, next: 'fight' } }], ['arena', { phase: 'fight', arena: 'route' }]].map(async ([n, x]) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(60000); g.on('pageerror', e => err.push(e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    const run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, auf: { z: 99 }, team: ['004', '007', '025', '001', '133'].map(M), bank: [], ...x };
    await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
    await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 5 && !/geladen/.test(document.getElementById('clPop').textContent)); await g.waitForTimeout(2500);
    if (n === 'arena') {
      await g.evaluate(() => document.getElementById('clGo').click()); await g.waitForFunction(() => __cl.arena?.running && __cl.arena.sim.env && __cl.arena.sim.t > 1);
      await g.evaluate(() => new Promise(ok => { const a = __cl.arena, s = a.sim, over = ArenaHD3.over; a.speed = 0.001; // Kampf steht fast still
        ArenaHD3.over = (g, t) => { if (g === a) s.env.picks = [[60, 'bonbon'], [108, 'item'], [156, 'bonbon']].map(([x, k]) => ({ k, x, y: 190, t0: t - 1, until: Infinity })); return over(g, t); };
        setTimeout(() => { a.paused = true; ok(); }, 2500); }));
    }
    assert.equal(await g.evaluate(() => EvFx.err || ''), '', 'Shader');
    if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); assert.deepEqual(err, []); console.log('ok    ' + n); await c.close();
  }));
  await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
