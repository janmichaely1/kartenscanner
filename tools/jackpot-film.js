// Filmt den Jackpot am Glücksautomaten Bild für Bild (Uhr und Animationen werden von Hand gestellt, darum ruckelt es nie): node tools/jackpot-film.js <Bildordner> [sym,sym,sym] [Bilder je Sekunde] [nur diese Sekunden, z. B. 4,6,8]
// Braucht Playwright und das Netz. Danach: ffmpeg -framerate 30 -i <Bildordner>/%04d.jpg -pix_fmt yuv420p film.mp4
const CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const [, , ziel, symb = 'shiny,up2,gold', fps = 30, nur = ''] = process.argv, NUR = nur ? nur.split(',').map(Number) : null, [BW, BH] = (process.env.GROESSE || '390x844').split('x').map(Number);
const M = id => ({ id: 'sv03.5-' + id, level: 5, moves: [null], kos: 0 }), run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'fight', auf: { z: 99 }, team: [M('004'), M('007'), M('025')], bank: [] };
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},get CL(){return CL},get bis(){return clSlotBis},zeig:()=>clRender(),auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); fs.mkdirSync(ziel, { recursive: true }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: BW, height: BH }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(60000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  await g.evaluate(([run, L]) => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s);
    const dreh = __t.CL.spinSlot; __t.CL.spinSlot = (r, a, P, rnd, sets) => { const alt = JSON.stringify(r); for (;;) { let erst = true; const sp = dreh(r, a, P, () => erst ? (erst = false, .01) : Math.random(), sets); if (!sp || sp.jack && sp.jack.map(z => z.win).join() === L) return sp; for (const k in r) delete r[k]; Object.assign(r, JSON.parse(alt)); } };
  }, [run, symb]);
  await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 3 && !/geladen/.test(document.getElementById('clPop').textContent), null, { timeout: 90000 });
  await g.evaluate(() => { const r = __cl.cur.cardlocke; r.phase = 'event'; r.event = { type: 'slot', card: r.team[0].id, n: 1 }; __t.zeig(); }); await g.waitForTimeout(1500);
  await g.evaluate(() => { // eigene Uhr für rAF, Timer und Animationen
    let t = performance.now(), nr = 1e6; const d0 = Date.now() - t, T = new Map(), F = new Map(); performance.now = () => t; Date.now = () => Math.round(d0 + t);
    window.setTimeout = (f, ms = 0, ...a) => { T.set(++nr, [t + ms, () => f(...a)]); return nr; }; window.clearTimeout = i => T.delete(i); window.requestAnimationFrame = f => { F.set(++nr, f); return nr; }; window.cancelAnimationFrame = i => F.delete(i);
    const S = new Map(); window.__tick = ms => { const z = t + ms; for (;;) { const n = [...T].filter(([, v]) => v[0] <= z).sort((a, b) => a[1][0] - b[1][0])[0]; if (!n) break; T.delete(n[0]); t = Math.max(t, n[1][0]); n[1][1](); } t = z; const L = [...F.values()]; F.clear(); for (const f of L) f(t);
      for (const a of document.getAnimations()) { if (!S.has(a)) { a.pause(); S.set(a, 0); } else { const s = S.get(a) + ms; S.set(a, s); a.currentTime = s; } } };
  });
  await g.evaluate(() => document.querySelector('#clPop .slBtn [data-lever]').click());
  const dt = 1000 / fps, ende = NUR ? Math.max(...NUR) + .01 : 60; let n = 0;
  for (let i = 0; i / fps < ende; i++) {
    await g.evaluate(ms => __tick(ms), dt); const s = i / fps;
    if (!NUR || NUR.some(x => Math.abs(x - s) < .5 / fps)) { await g.screenshot({ path: path.join(ziel, NUR ? s.toFixed(2) + '.jpg' : String(n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 }); n++; }
    if (!NUR && s > 5 && await g.evaluate(() => __t.bis === 0)) { for (let k = 0; k < fps * 2; k++) { await g.evaluate(ms => __tick(ms), dt); await g.screenshot({ path: path.join(ziel, String(n++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 }); } break; }
  }
  console.log(n + ' Bilder', err); await b.close(); srv.close();
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
