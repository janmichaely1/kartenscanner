// Bilder und Filme zu tools/lati-pruefen.js: echter Kampf im Spiel, die Zeit wird Bild für Bild weitergestellt.  Aufruf: node tools/lati-bild.js <Bildordner> [latias latios] · FILM=1: Bilder für einen Film dazu
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('node:assert'), CL = require('../cardlocke.js'), R = path.join(__dirname, '..');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x }), S = 'sv03.5-', ARENA = { latias: 'moosbach', latios: 'wueste', ...JSON.parse(process.env.ARENA || '{}') }, film = process.env.FILM;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
async function einer(b, k, ziel) {
  const ani = k === 'latios', c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(30000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const run = { ...CL.newRun('nuzlocke'), start: null, stage: 330, wins: 329, region: 3, regLv: 20, regAb: 300, champs: ['a', 'b'], phase: 'fight', event: null, arena: ARENA[k], auf: { z: 999 }, team: ['003', '006', '009', '025', '150'].map((n, i) => M(S + n, { level: 60 - 3 * i })), bank: [] };
  await g.evaluate(([run, k, ani]) => { Cardlocke.latiLos = r => r.beg ? null : k; const G = Cardlocke.latiGast; Cardlocke.latiGast = (r, k) => ({ ...G(r, k, () => 0.5), animatic: ani }); document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, [run, k, ani]);
  await g.waitForSelector('#clGo', { timeout: 90000 }); await g.waitForTimeout(2500); await g.click('#clGo'); await g.waitForFunction(() => __cl.arena && !__cl.arena.opts.idle);
  await g.evaluate(() => { const A = __cl.arena, L = A.sim.lati; A.running = false; A.img(L.f); L.at = 3.5; L.seite = -1; for (const f of A.sim.slots) if (f) f.hp = f.maxHp = f.maxHp * 4; window.__n = performance.now(); performance.now = () => window.__n; window.__w = n => { for (let i = 0; i < n; i++) A.tick(1 / 30, window.__n += 1000 / 30); return { t: A.sim.t, art: L.art }; }; });
  await g.waitForTimeout(4000); // Bilder laden, Banner weg
  const foto = n => g.screenshot({ path: path.join(ziel, k + '-' + n + '.png') }); let i = 0, q = { t: 0 }; if (film) fs.mkdirSync(path.join(ziel, k), { recursive: true });
  const bild = async () => { if (film) await g.screenshot({ path: path.join(ziel, k, String(i++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 }); };
  const bis = async (f, max = 600) => { for (let j = 0; j < max; j++) { q = await g.evaluate(() => __w(1)); if (q.t > 2.6) await bild(); if (f(q)) return; } throw Error('zu lange: ' + k + ' ' + JSON.stringify(q)); };
  const wo = () => g.evaluate(() => { const A = __cl.arena, L = A.sim.lati, r = A.cv.getBoundingClientRect(), V = A.view; return [r.left + (L.f.x - V.x) / V.w * r.width, r.top + (L.f.y - 43 - V.y) / V.h * r.height, innerWidth]; });
  await bis(q => q.art === 'blick'); { const [x, y, w] = await wo(); assert(x > 20 && x < w - 20 && y > 100 && y < 700, 'ganz zu sehen: ' + [x, y]); }
  const t = q.t; await bis(q => q.t > t + (k === 'latias' ? 1.2 : 0.7)); await foto('1-blick');
  if (k === 'latios') { const [x, y] = await wo(); await g.evaluate(() => { __cl.arena.sim.lati.rnd = () => 0.05; }); await g.mouse.click(x, y); q = await g.evaluate(() => { const L = __cl.arena.sim.lati; return { art: L.art, n: L.tipps, ruf: L.ruf, sheet: !document.getElementById('clSheet').hidden }; }); assert.deepEqual(q, { art: 'flug', n: 1, ruf: true, sheet: false }, 'ein Tipp zählt einmal und öffnet nichts'); }
  else { await bis(q => q.art === 'flug'); assert(Math.abs(q.t - t - 1.5) < 0.06, 'schaut 1,5 s zu'); }
  const u = await g.evaluate(() => __cl.arena.sim.t); await bis(q => q.t > u + 0.2); await foto('2-flug'); await bis(q => q.art === 'fort'); const e = q.t; await bis(q => q.t > e + 1);
  // Ende des Kampfs, danach die Herausforderung
  await g.evaluate(() => { const A = __cl.arena; for (const f of A.sim.slots) if (f && f.team === 'e') f.alive = false; A.tick(1 / 30, window.__n += 33); __cl.fightEnd(A.sim); });
  for (let j = 0; j < 75; j++) { await g.waitForTimeout(33); await bild(); }
  if (k === 'latios') {
    const z = await g.evaluate(() => { const r = __cl.cur.cardlocke; return { beg: r.beg, ph: r.phase, txt: document.getElementById('clPop').innerText }; }); assert.equal(z.beg?.art, 'lati'); assert.match(z.txt, /Latios scheint eine Herausforderung zu suchen\./); await foto('3-ruf');
    await g.evaluate(() => { __cl.cur.cardlocke.auf = { z: 999 }; }); await g.click('#clGo'); await g.waitForFunction(() => __cl.arena && !__cl.arena.opts.idle); const f = await g.evaluate(() => { const A = __cl.arena, L = A.sim.slots.filter(f => f && f.team === 'e'); A.running = false; window.__w = n => { for (let i = 0; i < n; i++) A.tick(1 / 30, window.__n += 1000 / 30); return { t: A.sim.t }; }; return L.map(f => [f.kurz || f.name, f.elite, f.shiny, f.animatic, f.moves.length, !!A.sim.lati]); });
    assert.deepEqual(f.map(x => x.slice(1)), [[true, true, true, 2, false]]); await g.waitForTimeout(2500); q = { t: 0 }; await bis(q => q.t > 4.5); await foto('4-elite');
    await g.evaluate(() => { const A = __cl.arena; for (const f of A.sim.slots) if (f && f.team === 'e') f.alive = false; A.tick(1 / 30, window.__n += 33); __cl.fightEnd(A.sim); }); await g.evaluate(() => { __cl.cur.cardlocke.auf = { z: 999 }; __cl.render(); }); await g.waitForTimeout(2600); await foto('5-fang'); for (let j = 0; j < 45; j++) { await g.waitForTimeout(33); await bild(); }
    await g.click('[data-pick="0"]'); await g.waitForTimeout(700); const m = await g.evaluate(() => { const r = __cl.cur.cardlocke; return [r.team.length + (r.bank || []).length, r.phase, !!r.latiZu, document.getElementById('clPop').innerText.slice(0, 120)]; }); console.log('nach dem Mitnehmen', JSON.stringify(m)); await foto('6-mit');
  } else assert(!(await g.evaluate(() => __cl.cur.cardlocke.beg)), 'ohne Tipp keine Herausforderung');
  assert.deepEqual(err, []); console.log('ok    ' + k); await c.close();
}
(async () => {
  const { chromium } = require('playwright'), ziel = process.argv[2] || require('os').tmpdir() + '/lati', L = process.argv.slice(3).filter(k => ARENA[k]); fs.mkdirSync(ziel, { recursive: true }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(); await Promise.all((L.length ? L : ['latias', 'latios']).map(k => einer(b, k, ziel))); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
