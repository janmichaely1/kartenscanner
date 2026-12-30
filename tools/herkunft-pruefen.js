// Prüft „von …“ bei Pokémon, die man von anderen bekommen hat: Regeln, Ruhmeshalle (ohne eigene Zeile, auch schmal und mit langen Namen), Karteninfos im Spiel.
// Aufruf: node tools/herkunft-pruefen.js [Bildordner]   (Playwright und Netz für echte Kartenwerte von TCGdex, Firebase wird abgeschaltet)
const assert = require('node:assert'), CL = require('../cardlocke.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'fight', team: [M('a')], bank: [], ...x });
const nimm = from => { const r = lauf({ phase: 'pick', offer: [], snatch: { leg: { id: 'z', level: 9 }, from } }); CL.skipPick(r); CL.takeLegend(r); return r; };
assert.equal(nimm('Geist von Flo').team[1].her, 'Flo'); assert.equal(nimm('Team Rocket').team[1].her, 'Team Rocket');
{ const r = lauf({ event: { type: 'egg', leg: { id: 'z', level: 9 } } }); CL.takeLegend(r); assert(!('her' in r.team[1]), 'Ei'); }
{ const r = lauf({ phase: 'pick', offer: [{ id: 'z' }] }); CL.applyPick(r, r.offer[0]); assert(!('her' in r.team[1]), 'Kartenwahl'); }
{ const r = nimm('Rocko'); CL.acceptTrade(r, { give: 1, get: 'y', level: 9 }); assert(!('her' in r.team[1]), 'Händler'); }
console.log('ok    Regeln');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()},halle:e=>{db.halle=[e];openHalle();halleZeige('hier');halleAuf=e.id;renderHalle()},rein:o=>halleRein(o),karte:(s,m)=>halleKarte(s,m)};\nconst API = '") : b); }); });
const S = 'sv03.5-', bild = n => 'https://assets.tcgdex.net/de/sv/sv03.5/' + n + '/low.webp';
const K = (nr, n, her, x) => ({ id: S + nr, n, img: bild(nr), lv: 48, typ: 'Feuer', hp: 1240, dmg: 310, kos: 12, set: 'sv03.5', setN: '151', mv: [{ n: 'Glut', k: 'fire', cd: 2.4 }], ...(her ? { her } : {}), ...x });
const RUN = { id: 'h1', name: 'Jan', stufe: 88, siege: 87, ende: true, t: Date.now(), lang: 'de', s: 'Probe', tr: '', sets: [{ id: 'sv03.5', n: '151' }], orden: [], tops: [], champs: [], boosts: [], stark: [],
  mvp: { id: S + '006', n: 'Glurak-ex', img: bild('006'), d: 98000, b: 9000, k: 41, lv: 48, st: 0, g: '', ab: 0 },
  team: [K('006', 'Glurak-ex', 'Flo'), K('025', 'Pikachu', ''), K('150', 'Team Rockets Mewtu-ex', 'Team Rocket', { sh: true, ani: true }), K('130', 'Garados', 'Maximilian Musterma'), K('009', 'Mega-Turtok-ex', 'Siegfried', { sh: true, typ: 'Wasser' })],
  bank: [K('143', 'Relaxo', 'Rocko')], tote: [K('094', 'Gengar', 'Agathe', { st: 30, g: 'Team Rocket', sd: 5000, sb: 900 })], toteN: 1 };
(async () => {
  const { chromium } = require('playwright'), ziel = process.argv[2]; await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(60000); g.on('pageerror', e => err.push(e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(() => { document.getElementById('lock').classList.add('off'); return document.fonts.ready; });
    const foto = async (n, sel) => { if (ziel) { await g.waitForTimeout(1500); await (sel ? g.locator(sel) : g).screenshot({ path: path.join(ziel, n + '-' + w + '.png') }); } };
    await g.evaluate(e => __t.halle(e), RUN); await g.waitForSelector('.hMons'); await g.click('.hTi summary'); await g.click('[data-tot="0"]'); await g.waitForSelector('.hTotI');
    // Höhe jeder Zeile mit und ohne „von …“ vergleichen
    const L = await g.evaluate(() => [...document.querySelectorAll('.hBody .her')].map(h => { const li = h.closest('li,.hMvp'), p = h.parentElement, a = li.offsetHeight, r = h.getBoundingClientRect(), q = li.getBoundingClientRect(); h.style.display = 'none'; const o = li.offsetHeight; h.style.display = ''; return { t: h.textContent, bei: li.querySelector('h4').textContent.trim(), wo: p.tagName + '.' + p.className, mehr: a - o, raus: r.right > q.right + 1 }; }));
    console.log(w, L.map(x => `${x.bei} | ${x.t} | ${x.wo} | +${x.mehr}px`).join('\n    ')); assert.equal(L.length, 7); for (const x of L) assert(x.mehr <= 0 && !x.raus, JSON.stringify(x));
    assert(!/von/.test(await g.locator('.hMons>li', { hasText: 'Pikachu' }).locator('h4').textContent())); await foto('halle', '.hBody');
    const rein = await g.evaluate(e => { const { s, ...x } = e; return __t.rein({ ...x, team: [{ ...x.team[0], her: '<b>x' + 'y'.repeat(99) }, { ...x.team[1], her: { a: 1 } }] }).team.map(k => k.her); }, RUN); assert.equal(rein[0].length, 30); assert.equal(rein[1], undefined);
    const run = lauf({ auf: { z: 99 }, team: [M(S + '004', { her: 'Flo' }), M(S + '007'), M(S + '150', { her: 'Maximilian Musterma', shiny: true })] });
    await g.evaluate(run => { const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
    await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 3 && !/geladen/.test(document.getElementById('clPop').textContent), null, { timeout: 90000 });
    for (const [j, t] of [[0, 'von Flo'], [1, null], [2, 'von Maximilian Musterma']]) { await g.locator('#clParty button').nth(j).click(); await g.waitForSelector('#clSheet .shCard'); assert.equal(await g.evaluate(() => document.querySelector('#clSheet .shName .her')?.textContent || null), t); await foto('karte' + j); await g.click('#clSheet .shx'); }
    assert.equal(await g.evaluate(() => __t.karte(__t.db.sessions[0], __t.db.sessions[0].cardlocke.team[0]).her), 'Flo'); assert.deepEqual(err, []); console.log('ok    ' + w + ' px'); await c.close();
  }
  await b.close(); srv.close(); console.log('Alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
