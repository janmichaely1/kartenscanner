// Prüft den letzten Dreh am Glücksautomaten: Walzen und Ergebnis sind ganz zu sehen (auch wenn mittendrin neu gezeichnet wird), bevor „Glücksspielsucht“ aufploppt, auch beim zweiten Automaten.
// Aufruf: node tools/automat-letzter-dreh-pruefen.js [Bildordner] (braucht Playwright und das Netz, echte Kartenwerte von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = id => ({ id: 'sv03.5-' + id, level: 5, moves: [null], kos: 0 }), run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'fight', auf: { z: 99 }, team: [M('004'), M('007'), M('025')], bank: [] };
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},get CL(){return CL},zeig:()=>clRender(),auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(20000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s);
    const dreh = __t.CL.spinSlot; __t.CL.spinSlot = (r, ...a) => { const alt = JSON.stringify(r); for (;;) { const sp = dreh(r, ...a); if (!sp || (sp.win || '') === __t.will) return sp; for (const k in r) delete r[k]; Object.assign(r, JSON.parse(alt)); } }; // dreht, bis das gewünschte Symbol kommt
  }, run);
  await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 3 && !/geladen/.test(document.getElementById('clPop').textContent), null, { timeout: 90000 });
  let nr = 0; const fehler = [];
  for (const [will, stoer] of [['', 1], [''], ['hp', 1], ['rip']]) { // jedes Mal ein neuer Automat, letzter Dreh. stoer: mittendrin wird neu gezeichnet, zum Beispiel weil Karten nachgeladen sind
    nr++; await g.evaluate(will => { __t.will = will; const r = __cl.cur.cardlocke; r.phase = 'event'; r.event = { type: 'slot', card: r.team[0].id, n: __t.CL.SLOT_N - 1 }; __t.zeig(); }, will);
    await g.waitForTimeout(700); await g.click('#clPop .slBtn [data-lever]'); if (stoer) await g.evaluate(() => { setTimeout(() => __t.zeig(), 900); });
    const z = await g.evaluate(async will => { // wann stehen die Walzen, wann ist das Ergebnis zu lesen, wann kommt das Fenster
      const t0 = performance.now(), an = q => { const e = document.querySelector(q); return !!e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .05; }, z = {};
      while (performance.now() - t0 < 14000 && z.fenster == null) {
        const t = Math.round(performance.now() - t0), jp = !document.getElementById('clJp').hidden, w = document.querySelectorAll('#clPop .slS.go')[2];
        if (z.walzen == null && (!w || w.getAnimations().every(a => a.playState === 'finished'))) z.walzen = t;
        if (jp) z.auftritt = t; if (z.ergebnis == null && !jp && (!will || z.auftritt) && document.querySelector('#clPop .slRes b')?.textContent && an('#clPop .slRes')) z.ergebnis = t;
        if (!jp && an('#clPop .suP')) z.fenster = t; await new Promise(requestAnimationFrame);
      } return z;
    }, will);
    const gut = z.walzen > 2500 && z.fenster - z.walzen > 900 && z.fenster - z.ergebnis > 900 && (!will || z.auftritt > 4000);
    console.log((gut ? 'ok    ' : 'FEHLER') + ' Automat ' + nr + ' (' + (will || 'Niete') + ') ' + JSON.stringify(z)); if (!gut) fehler.push(nr);
    if (bild) await g.screenshot({ path: path.join(bild, 'automat-' + nr + '.png') });
  }
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log(fehler.length ? fehler.length + ' Fehler' : 'Alles richtig'); process.exit(fehler.length ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
