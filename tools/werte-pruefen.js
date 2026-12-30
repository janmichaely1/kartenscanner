// Prüft Werte und Seltenheit im Pokémon-Fenster: alle sechs Stufen mit Name und Farbe, nichts ragt über den Rand.  Aufruf: node tools/werte-pruefen.js [Bildordner]
// Braucht Playwright und das Netz (echte Kartenwerte von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x });
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},zeig:x=>{clSheet=x;clSheetDraw()},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(8000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const S = 'sv03.5-', SOLL = [['001', 'Normal', 'rgb(180, 185, 190)'], ['002', 'Ungewöhnlich', 'rgb(61, 220, 132)'], ['034', 'Selten', 'rgb(74, 163, 255)'], ['003', 'Sehr selten', 'rgb(242, 234, 90)'], ['166', 'Episch', 'rgb(181, 107, 255)'], ['199', 'Legendär', 'rgb(255, 176, 46)']];
  const run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'fight', auf: { z: 99 }, team: SOLL.slice(0, 5).map(([n], i) => M(S + n, { level: i ? 5 : 120, kos: i ? 3 : 1234, kp: 1 })), bank: [M(S + '199')] };
  await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
  await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 5 && !/geladen/.test(document.getElementById('clPop').textContent), null, { timeout: 90000 });
  for (const [j, [, name, farbe]] of SOLL.entries()) {
    if (j < 5) await g.locator('#clParty button').nth(j).click(); else { await g.click('#clBar [data-bar="bank"]'); await g.click('#clSheet [data-bankinfo="0"]'); }
    await g.waitForSelector('#clSheet .rarW', { timeout: 60000 });
    for (const w of [656, 390, 375, 360, 320]) {
      await g.setViewportSize({ width: w, height: 844 }); await g.waitForTimeout(150);
      if (w < 390 && j === 0) await g.evaluate(() => { document.getElementById('clShHp').textContent = '1234 / 1234'; }); // so lang wie im Kampf
      const x = await g.evaluate(() => { const q = s => document.querySelector('#clSheet ' + s), r = q('.rarW'), d = [...document.querySelectorAll('#clSheet .shStats.neben>div')].map(e => e.getBoundingClientRect()), box = q('.shCard').getBoundingClientRect();
        return { n: r.textContent, f: getComputedStyle(r).color, neben: d[0].top === d[1].top && (innerWidth <= 389 || d[0].top === d[2].top), zahl: d.length, rand: [...document.querySelectorAll('#clSheet .shStats.neben *, #clSheet .tchip')].every(e => e.getBoundingClientRect().right <= box.right + 1 && e.scrollWidth <= e.clientWidth + 1 || e.tagName === 'svg' || e.closest('svg')) }; });
      assert.deepEqual([x.n, x.f, x.neben, x.zahl, x.rand], [name, farbe, true, 6, true], name + ' bei ' + w);
      if ((w === 390 || (w === 656 || w === 360) && !j) && process.argv[2]) { await g.waitForTimeout(900); await g.screenshot({ path: path.join(process.argv[2], (w === 390 ? j : 'b' + w) + '.png') }); }
    }
    await g.setViewportSize({ width: 390, height: 844 }); console.log('ok    ' + name);
  }
  // Dieselbe Anzeige bei der Kartenwahl
  await g.evaluate(run => { const s = { id: 'q', name: 'Probe2', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, { ...run, phase: 'pick', offer: [M(S + '199'), M(S + '002'), M(S + '003')] });
  await g.locator('#clPop [data-offer], #clPop .clCard').first().waitFor({ timeout: 60000 }); await g.evaluate(() => { __t.zeig({ k: 'offer', j: 0 }); });
  await g.waitForSelector('#clSheet .rarW'); assert.equal(await g.textContent('#clSheet .rarW'), 'Legendär'); console.log('ok    Kartenwahl');
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
