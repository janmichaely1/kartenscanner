// Bilder und Filme zu tools/trio-pruefen.js: echter Kampf im Spiel, die Zeit wird Bild für Bild weitergestellt.  Aufruf: node tools/trio-bild.js <Bildordner> [Tier …] · FILM=1: Bilder für einen Film dazu
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('node:assert'), CL = require('../cardlocke.js'), R = path.join(__dirname, '..');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x }), S = 'sv03.5-', ARENA = { raikou: 'route', entei: 'classic', suicune: 'island', ...JSON.parse(process.env.ARENA || '{}') };
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
async function einer(b, k, ziel) {
  const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(30000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const run = { ...CL.newRun('normal'), start: null, stage: 260, wins: 259, region: 2, phase: 'fight', event: null, arena: ARENA[k], auf: { z: 999 }, team: ['003', '006', '009', '025', '150'].map((n, i) => M(S + n, { level: 60 - 3 * i })), bank: [] };
  await g.evaluate(([run, k]) => { Cardlocke.trioLos = () => k; document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, [run, k]);
  await g.waitForSelector('#clGo', { timeout: 90000 }); await g.waitForTimeout(2500); await g.click('#clGo'); await g.waitForFunction(() => __cl.arena && !__cl.arena.opts.idle);
  await g.evaluate(() => { const A = __cl.arena, G = A.sim.gast; A.running = false; A.img(G.f); G.at = 4.5; for (const f of [G.f, ...A.sim.slots]) if (f) f.hp = f.maxHp = f.maxHp * 4; window.__n = performance.now(); performance.now = () => window.__n; window.__w = n => { for (let i = 0; i < n; i++) A.tick(1 / 30, window.__n += 1000 / 30); return { t: A.sim.t, art: G.art, hp: G.f.hp }; }; });
  await g.waitForTimeout(4000); // Bilder laden, Banner weg
  const foto = n => g.screenshot({ path: path.join(ziel, k + '-' + n + '.png') }), film = process.env.FILM; let i = 0, q = { t: 0 }; if (film) fs.mkdirSync(path.join(ziel, k), { recursive: true });
  const bis = async (f, max = 600) => { for (let j = 0; j < max; j++) { q = await g.evaluate(() => __w(1)); if (film && q.t > 2.8) await g.screenshot({ path: path.join(ziel, k, String(i++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 }); if (f(q)) return; } throw Error('zu lange: ' + k + ' ' + JSON.stringify(q)); };
  await bis(q => q.art === 'rein'); await bis(() => true); for (let j = 0; j < 5; j++) await bis(() => true); await foto('1-rein'); await bis(q => q.art === 'da'); await foto('2-da'); const t = q.t; await bis(q => q.t > t + 3); await foto('3-kampf');
  await bis(q => q.art === 'raus'); assert(q.t - t >= 9 && q.t - t <= 13.1); for (let j = 0; j < 9; j++) await bis(() => true); await foto('4-raus'); await bis(q => q.art === 'weg'); const e = q.t; await bis(q => q.t > e + 0.7);
  if (!film) { // Ende: Rest gemerkt, danach Fang
    const nach = await g.evaluate(() => { const A = __cl.arena, r = __cl.cur.cardlocke; for (const f of A.sim.slots) if (f && f.team === 'e') f.alive = false; A.tick(1 / 30, window.__n += 33); __cl.fightEnd(A.sim); return { trio: r.trio, txt: document.body.innerText.match(/.*ist geflohen.*/)?.[0] }; });
    console.log('ok    ' + k, JSON.stringify(nach)); assert(nach.trio.hp[k] > 0 && nach.trio.hp[k] <= 1); await g.waitForTimeout(2200); await foto('5-danach');
    await g.evaluate(k => { const r = __cl.cur.cardlocke; r.offer = null; r.boost = null; r.event = null; r.phase = 'fight'; Cardlocke.trioEnde(r, k, 0, true); Cardlocke.endEvent(r); __cl.render(); }, k); await g.waitForTimeout(900); await foto('6-fang-vorher'); await g.waitForTimeout(2500); await foto('6-fang'); assert.match(await g.innerText('#clPop'), /schließt sich dir an[^]*Kraft verloren: −10 Level/); await g.click('[data-pick="0"]'); await g.waitForTimeout(600); await foto('7-mit');
  }
  assert.deepEqual(err, []); await c.close();
}
(async () => {
  const { chromium } = require('playwright'), ziel = process.argv[2] || require('os').tmpdir() + '/trio', L = process.argv.slice(3).filter(k => ARENA[k]); fs.mkdirSync(ziel, { recursive: true }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(); await Promise.all((L.length ? L : ['raikou', 'entei', 'suicune']).map(k => einer(b, k, ziel))); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 700)); process.exit(1); });
