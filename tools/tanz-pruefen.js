// Prüft Pandirs Tanz (Hoenn): Regeln, Erfahrung, Oberfläche.  Aufruf: node tools/tanz-pruefen.js [--regeln] [Bildordner]
const assert = require('node:assert'), CL = require('../cardlocke.js'), T = require('../tanz.js'), R = Math.random;
const M = (id, level = 5, x = {}) => ({ id, level, moves: [null], kos: 0, ...x });
const lauf = (x = {}) => ({ ...CL.newRun('nuzlocke'), skill: { s: 7, v: 1, h: {}, f: {} }, region: 3, stage: 380, wins: 379, phase: 'event', team: [M('a', 100), M('b', 60)], bank: [M('c', 100)], bag: {}, boosts: [], event: { type: 'tanz' }, ...x });
const tanze = (r, runden, up) => { const e = r.event; while (e.n < runden && !e.ende) assert(CL.tanzTipp(r, e.f[e.i], up)); if (!e.ende) assert.equal(CL.tanzTipp(r, (e.f[e.i] + 1) % 4, up), 'aus'); return e; };
{ // Schritte
  for (let i = 0; i < 2000; i++) { const e = {}; T.neu(e, R); assert.equal(e.f.length, 10); assert(e.f.every(k => k >= 0 && k < 4)); assert(!e.f.some((k, i) => i > 1 && k === e.f[i - 1] && k === e.f[i - 2])); }
  const r = lauf(), e = r.event; assert.equal(CL.tanzTipp(r, 0), null, 'vor dem Start'); assert(CL.tanzStart(r, R)); assert(!CL.tanzStart(r, R), 'nur einmal'); const z = []; while (!e.ende) { const n = T.schritte(e); let i = 0; do { z.push(CL.tanzTipp(r, e.f[e.i])); i++; } while (e.i); assert.equal(i, n); }
  assert.equal(z.length, 52); assert.equal(z.filter(x => x === 'runde').length, 7); assert.equal(z.at(-1), 'klar'); assert.equal(CL.tanzTipp(r, 0), null, 'danach ist Schluss'); assert.equal(T.EP.length, T.RUNDEN + 1); assert.equal(T.TEMPO.length, T.RUNDEN); assert(T.EP.every((n, i) => !i || n > T.EP[i - 1]));
}
for (let n = 0; n <= 8; n++) { // Erfahrung: Team und Pokéball, einmal am Ende
  const r = lauf(); CL.tanzStart(r, R); const e = tanze(r, n); assert.equal(e.n, n); if (!n) { assert(!e.up); assert(!r.team[0].kp); continue; }
  assert.equal(e.up.length, 3); const ges = m => { let s = m.kp, l = m.id === 'b' ? 60 : 100; for (; l < m.level; l++) s += CL.kosNeeded(l); return s; }; for (const m of [...r.team, ...r.bank]) assert(Math.abs(ges(m) - T.EP[n]) < 1e-6, m.id + ' ' + ges(m));
  console.log('Runde ' + n + ': ' + T.EP[n] + ' EP, Level 60 → ' + r.team[1].level + ', Level 100 → ' + r.team[0].level);
}
{ const r = lauf({ team: [M('a', 100, { animatic: true }), M('b', 100, { item: 'luckyegg' })] }); CL.tanzStart(r, R); const e = tanze(r, 3, id => id === 'c' ? 1.5 : 1); assert.deepEqual(e.up.map(u => u[1]), [100, 50, 75], 'Animatic doppelt, Skill zählt, Glücks-Ei nicht'); CL.endEvent(r); assert.equal(r.phase, 'fight'); }
{ const n = {}, z = CL.newRun('nuzlocke'); for (let i = 0; i < 40000; i++) { const k = CL.rollEvent({ ...z, region: 3, stage: 380, wins: 379, seen: {}, boosts: [] }, R).type; n[k] = (n[k] || 0) + 1; } const soll = CL.HOENN_PCT.tanz || 0; assert(Math.abs((n.tanz || 0) / 400 - soll) < 0.6, 'Anteil'); console.log('Anteil in Hoenn: ' + soll + ' %'); }
console.log('ok    Regeln');
if (process.argv.includes('--regeln')) process.exit(0);
// Oberfläche (braucht Playwright und Kartendaten von TCGdex)
const http = require('http'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(W, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()},get cur(){return cur},get da(){return clLoadDone},get frei(){return clTanz.frei},neu:()=>clRender()};\nconst API = '") : b); }); });
const err = [], F10 = [1, 2, 0, 3, 1, 0, 2, 3, 1, 2];
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(), F = 'sv03.5-', kern = [M(F + '003', 104), M(F + '006', 118), M(F + '009', 96), M(F + '025', 88, { shiny: true }), M(F + '150', 131), M(F + '143', 79)], bank = [M(F + '094', 72), M(F + '130', 84)];
  const auf = async (event = {}, sicht = { width: 390, height: 844 }) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: sicht, deviceScaleFactor: 2, hasTouch: true }), g = await c.newPage(); g.setDefaultTimeout(40000); g.on('pageerror', e => err.push(e.message)); await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
    await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ start: null, auf: { z: 99 }, team: kern, bank, event: { type: 'tanz', ...event } }));
    await g.waitForSelector('#clPop .evx[data-ev="tanz"]'); await g.waitForFunction(() => __t.da); await g.waitForTimeout(1200);
    const ev = () => g.evaluate(() => __t.cur.cardlocke.event), frei = () => g.waitForFunction(() => __t.frei), tap = async falsch => { const k = await g.evaluate(f => { const e = __t.cur.cardlocke.event; return (e.f[e.i] + (f ? 1 : 0)) % 4; }, falsch); await g.locator('[data-tanz="' + k + '"]').tap({ force: true }); };
    return { g, ev, frei, tap, foto: async (n, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, zu: () => c.close(),
      runde: async () => { await frei(); const n = T.schritte(await ev()); for (let i = 0; i < n; i++) { await tap(); await g.waitForTimeout(120); } },
      passt: async n => { const q = await g.evaluate(() => { const p = document.getElementById('clPop'), s = p.querySelector('.scr'); return { quer: s.scrollWidth - s.clientWidth, unten: Math.round(Math.max(...[...p.querySelectorAll('.evBody>*')].map(x => x.getBoundingClientRect().bottom)) - innerHeight), raus: [...p.querySelectorAll('.tzE li,.tzL small,.tzL b,button')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map(x => x.textContent) }; }); assert(q.quer <= 1 && q.unten <= 0 && !q.raus.length, n + ': ' + JSON.stringify(q)); } };
  };
  const A = [async () => { // drei Runden, dann gestolpert
    const a = await auf(), { g, ev, frei, tap, foto, runde, passt } = a; await passt('Start'); await foto('1-pandir'); await g.click('#clTzGo'); await g.evaluate(f => { __t.cur.cardlocke.event.f = f; }, F10); await passt('Tanz');
    await g.waitForFunction(() => document.querySelector('.tzW button.an')); await foto('2-vormachen', 60); await g.evaluate(() => document.querySelector('[data-tanz="0"]').click()); assert(!(await ev()).ende, 'beim Vormachen zählt kein Tippen');
    await frei(); await foto('3-jetzt-du', 300); await tap(); await g.waitForTimeout(250); await tap(); await foto('4-nachtanzen', 190); await tap(); await foto('5-runde-geschafft', 420); assert.equal((await ev()).n, 1);
    await runde(); await g.evaluate(() => __t.neu()); await runde(); assert.equal((await ev()).n, 3); await frei(); await tap(); await tap(true); await foto('6-falsch', 900); await g.waitForSelector('#clPop .tzL'); await g.waitForTimeout(900); await passt('Ergebnis'); await foto('7-ergebnis'); const e = await ev(); assert.equal(e.up.length, 8); assert.equal(e.n, 3);
    await g.click('#clNext'); await g.waitForTimeout(400); assert.notEqual((await ev())?.type, 'tanz'); await a.zu(); console.log('ok    drei Runden, dann gestolpert');
  }, async () => {
    const a = await auf({ f: F10, n: 7, i: 4 }); await a.passt('Runde 8'); await a.foto('8-letzte-runde', 1500); await a.runde(); await a.g.waitForSelector('#clPop .tzL'); await a.passt('Alle Runden'); await a.foto('9-alle-runden', 900); assert.equal((await a.ev()).ende, 'klar'); await a.zu(); console.log('ok    mitten im Tanz geladen, letzte Runde geschafft');
  }, async () => {
    const a = await auf({ f: F10, n: 0, i: 0 }); await a.frei(); await a.tap(true); await a.g.waitForSelector('#clNext'); await a.passt('Gleich gestolpert'); assert(!(await a.ev()).up); await a.zu(); console.log('ok    gleich gestolpert, keine Erfahrung');
  }, ...[['320', { width: 320, height: 568 }], ['quer', { width: 844, height: 390 }]].map(([n, s]) => async () => {
    let a = await auf({}, s); await a.passt('Start ' + n); await a.g.click('#clTzGo'); await a.frei(); await a.foto('g-tanz-' + n); await a.passt('Tanz ' + n); await a.zu();
    a = await auf({ f: F10, n: 8, i: 0, ende: 'klar', up: [...kern, ...bank].map(m => [m.id, 240, m.level - 2, m.level]) }, s); await a.foto('g-ergebnis-' + n); await a.passt('Ergebnis ' + n); await a.zu(); console.log('ok    ' + n);
  }), async () => {
    const a = await auf({ f: F10, n: 6, i: 0 }); await a.g.evaluate(() => { window.__e = __t.cur.cardlocke.event; KI.start(); }); await a.g.waitForFunction(() => __t.cur.cardlocke.event !== __e).catch(async x => { throw new Error('KI bleibt hängen: ' + JSON.stringify(await a.ev())); }); const e = await a.g.evaluate(() => __e); assert(e.ende, JSON.stringify(e)); await a.zu(); console.log('ok    KI ab Runde 7: ' + e.n + ' Runden geschafft');
  }];
  if (process.env.TEIL) A.splice(0, 9, A[+process.env.TEIL]); // nur ein Teil (0 bis 5)
  let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < A.length) await A[i++](); })); // drei Seiten gleichzeitig
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(String(e.message).slice(0, 700), err.slice(0, 3)); process.exit(1); });
