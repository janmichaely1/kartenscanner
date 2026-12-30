// Prüft den Animatic-Auftritt beim Booster: Karte dreht sich genau einmal um, die große Karte startet auf der kleinen, danach ist alles ruhig.  Aufruf: node tools/animatic-pruefen.js
// Braucht Playwright und das Netz (echte Karten von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }, S = 'sv03.5-', M = n => ({ id: S + n, level: 5, moves: [null], kos: 0 });
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  const fall = async (n, w, h, tippen) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h } }), g = await c.newPage(), err = []; g.on('pageerror', e => err.push(e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    const run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'pick', auf: { z: 99 }, team: ['004', '007', '025'].map(M), bank: [], rerolls: 1, offer: [{ id: S + '016' }, { id: S + '133', ani: true }, { id: S + '019' }] };
    await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
    await g.waitForSelector('#clPop .pick.op .sp.ani', { timeout: 60000, state: 'attached' });
    if (tippen) { await g.waitForTimeout(500); await g.locator('#clPop .clCard').first().click({ force: true }); assert.equal(await g.$('#clPop .pick.op'), null, n + ': Tippen überspringt'); assert.equal(await g.evaluate(() => __cl.cur.cardlocke.phase), 'pick', n + ': Tippen nimmt noch keine Karte'); }
    else {
      const x = await g.evaluate(() => { // Animationen anhalten und an festen Zeitpunkten nachsehen
        const p = document.getElementById('clPop'), A = p.getAnimations({ subtree: true }), t0 = A.map(a => a.currentTime), te = parseFloat(p.querySelector('.ci').style.getPropertyValue('--te')) * 1000, zu = [], q = s => p.querySelector(s); A.forEach(a => a.pause());
        const zeit = t => A.forEach(a => { a.currentTime = t; }), mitte = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };
        for (let t = 1000; t < te + 900; t += 20) { zeit(t); zu.push(+getComputedStyle(q('.sp.ani .pkBk')).opacity > .5); }
        zeit(te + 8); const gross = mitte(q('.aniBig')), klein = mitte(q('.sp.ani .clCard .aniWrap')); A.forEach((a, i) => { a.currentTime = t0[i]; a.play(); });
        return { wechsel: zu.filter((v, i) => i && v !== zu[i - 1]).length, gross, klein };
      });
      assert.equal(x.wechsel, 1, n + ': Rückseite verschwindet genau einmal'); for (const i of [0, 1, 2]) assert(Math.abs(x.gross[i] - x.klein[i]) < 6, n + ': große Karte startet auf der kleinen ' + JSON.stringify(x));
      await g.waitForFunction(() => !document.querySelector('#clPop .pick.op'), null, { timeout: 15000 });
    }
    await g.waitForTimeout(200); assert.equal(await g.evaluate(() => document.querySelectorAll('#clPop .pkBk,#clPop .fx,#clPop .pkD').length), 0, n + ': Effekte weg');
    assert.equal(await g.evaluate(() => getComputedStyle(document.querySelector('#clPop .ci')).transform), 'none', n + ': alles am Platz'); assert.deepEqual(err, []); await c.close(); console.log('ok    ' + n);
  };
  await Promise.all([fall('Hochformat', 390, 844), fall('Querformat', 844, 390), fall('Tippen', 390, 844, true)]); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
