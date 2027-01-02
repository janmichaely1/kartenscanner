// Prüft die Gratidea-Blume mit Shaymin (gratidea.js): nur ab Region 4, Blütenblätter, 20 bis 30 Kämpfe, Shaymin oder Beeren, Abbruch eines Kampfs. Danach im Browser einmal ganz durch (Playwright, Netz).
// node tools/gratidea-pruefen.js [Bildordner]   (--regeln: ohne Browser, GR=844x390: andere Größe)
const assert = require('node:assert'), CL = require('../cardlocke.js'), G = require('../gratidea.js'), R = Math.random;
const M = (id, x) => ({ id, level: 60, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, stage: 650, wins: 649, phase: 'fight', event: null, region: 4, regAb: 600, regLv: 50, team: [M('a'), M('b'), M('c')], bank: [], ...x }), kopie = r => JSON.parse(JSON.stringify(r));
const anteil = (r, N = 40000) => { let n = 0; for (let i = 0; i < N; i++) n += CL.pickEvent(R, r.stage, null, null, r) === 'gratidea'; return n / N; };
for (const region of [undefined, 1, 2, 3]) assert.equal(anteil(lauf({ region }), 5000), 0, 'vor Sinnoh nie');
assert.equal(anteil(lauf({ grat: { b: 6, k: 0, n: 25, ko: 0 } }), 5000), 0, 'nicht, solange man eine trägt'); assert.equal(anteil(lauf({ gratHab: true }), 5000), 0, 'Shaymin nur einmal je Run');
{ const a = anteil(lauf()); assert(Math.abs(a - G.PCT / (100 + G.PCT)) < 0.006, 'Anteil ' + a); console.log('ok    Anteil in Region 4: ' + (a * 100).toFixed(1) + ' %'); }
const traegt = () => { const r = lauf({ event: { type: 'gratidea' }, phase: 'event' }); assert(G.nimm(r)); CL.endEvent(r); assert(!r.event && r.phase === 'fight'); const n = r.grat.n; assert(n >= 20 && n <= 30); assert.deepEqual(r.grat, { b: 6, k: 0, n, ko: 0 }); return r; };
{ const r = lauf({ event: { type: 'gratidea' }, phase: 'event' }); CL.endEvent(r); assert(!r.grat && !r.event, 'stehen gelassen'); assert(!G.nimm(r)); }
const sieg = r => { CL.afterWin(r, { ko: [], kills: {} }, R); Object.assign(r, { event: null, gymNext: false, elite: false, rival: null, boost: null, phase: 'fight' }); delete r.begDa; delete r.dig; };
{ // 29 Besiegte: gerade noch ein Blatt, Shaymin
  const N = 400, Z = {}; for (let i = 0; i < N; i++) { const r = traegt(); const n = r.grat.n; Z[n] = 1; for (let j = 0; j < n; j++) { assert(!G.reif(r)); G.kampf(r, j < 9 ? 3 : j === 9 ? 2 : 0); sieg(r); } assert(G.reif(r)); assert.equal(G.kampf(r, 3), null, 'danach fällt nichts mehr');
    r.event = { type: 'shop' }; r.phase = 'event'; CL.endEvent(r); assert.deepEqual([r.event.type, r.event.b, r.phase], ['gratidea', 1, 'event'], 'wartet auf ein anderes Event'); assert(!r.grat && !CL.takeLegend(r)); assert(CL.gratLeg(r, R)); assert(!CL.gratLeg(r, R)); const o = r.event.leg; assert(o.ani && o.mv, 'immer Animatic');
    const q = kopie(r); CL.endEvent(q); assert(!q.event && q.gratHab); assert.equal(CL.takeLegend(r), 'add'); const m = r.team.at(-1); assert.equal(m.id, 'sv10-185'); assert(r.gast[m.id]); assert(m.animatic); assert.equal(m.level, CL.foeLevel(r.stage, r), 'Gegnerlevel'); assert.equal(r.phase, 'fight'); }
  assert.equal(Object.keys(Z).length, 11, '20 bis 30, alle kommen vor'); const r = lauf({ team: [M('sv10-185')], phase: 'event', event: { type: 'gratidea', da: true, b: 2 } }); CL.gratLeg(r, R); assert.equal(r.event.leg.id, 'swsh9-152', 'hat man es schon: ein anderes'); }
{ // verblüht: sofort Beeren, später kann wieder eine kommen
  const r = traegt(); const n = r.grat.n; assert.deepEqual(G.kampf(r, 4), { weg: 0, b: 6, rest: n - 1 }); assert.deepEqual(G.kampf(r, 7), { weg: 2, b: 4, rest: n - 2 }); assert.deepEqual(G.kampf(r, 19), { weg: 4, b: 0, rest: n - 3 }); r.event = { type: 'shop' }; CL.endEvent(r); assert.equal(r.event.type, 'berries'); assert(r.event.grat && !r.grat && !r.gratHab); assert(CL.eventPct('gratidea', 650, r) > 0); }
{ const r = traegt(); G.kampf(r, 30); assert.equal(CL.afterLoss(Object.assign(r, { mode: 'normal' }), R), 'fallback'); assert.equal(r.event.type, 'berries'); }
{ // Abbruch: Gefallene zählen, der Kampf zählt nicht
  const r = traegt(); CL.fightLive(r, [], 3); r.live.ko = ['a']; CL.abortFight(r); assert.deepEqual([r.grat.b, r.grat.k, r.grat.ko], [6, 0, 1]); }
{ const f = (x, ko) => ({ team: 'p', alive: !ko, ...x }), a = f({}, 1); assert.equal(G.ko({ alive: () => [f()], ko: [a, a, f({ carried: true }, 1), f({ kopieVon: 1 }, 1), f({ team: 'e' }, 1)] }), 1); }
for (let n = 0; n <= 6; n++) assert.equal((G.svg(n).match(/url\(#/g) || []).length, n, 'so viele Blätter gezeichnet');
console.log('ok    Regeln'); if (process.argv.includes('--regeln')) process.exit(0);
const http = require('http'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(W, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2], [vw, vh] = (process.env.GR || '390x844').split('x').map(Number), err = []; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: vw, height: vh }, deviceScaleFactor: 2, hasTouch: true }), g = await c.newPage(); g.setDefaultTimeout(60000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(() => { Cardlocke.rollLearn = () => 0; });
  const foto = async (n, ms = 0) => { await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, run = () => g.evaluate(() => __cl.cur.cardlocke), S = 'sv03.5-';
  const los = r => g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, kopie(r));
  const r0 = x => lauf({ arena: 'route', auf: { z: 99 }, team: [M(S + '003', { level: 130 }), M(S + '006', { level: 1 }), M(S + '009', { level: 125 }), M(S + '025', { level: 120 }), M(S + '143', { level: 130 })], bank: [M(S + '094')], ...x });
  await los(r0({ phase: 'event', event: { type: 'gratidea' } })); await g.waitForSelector('#clGrJa'); await foto('1-gefunden', 2500); await g.click('#clGrJa'); await g.waitForFunction(() => !document.getElementById('clGrat').hidden); assert.equal((await run()).grat.b, 6);
  await los(r0({ mode: 'normal', grat: { b: 4, k: 6, n: 24, ko: 14 } })); await g.waitForSelector('#clGo'); await g.click('#clGo'); // das Glurak auf Level 1 fällt zuerst
  await g.waitForFunction(() => +document.getElementById('clGrat').dataset.k.split('/')[0] < 4); await foto('2-blatt-faellt', 450); assert((await run()).grat.b === 4, 'gezählt wird erst am Ende');
  { const u = await g.evaluate(() => { const q = i => document.getElementById(i).getBoundingClientRect(), a = q('clGrat'); return { zu: ['clDmgP', 'clDmgE', 'clFot', 'clTrainer', 'clAuf', 'clSt'].filter(i => { const b = q(i); return b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; }), w: a.width, l: a.left }; }); assert(u.w > 20 && u.l >= 0); assert.deepEqual(u.zu, []); }
  await g.click('#clGrat'); await foto('3-erklaerung', 700); await g.keyboard.press('Escape');
  await g.evaluate(() => { __cl.arena.speed = 2; }); await g.waitForFunction(() => !__cl.cur.cardlocke.live, null, { timeout: 120000 }); { const q = await run(); assert(!q.grat || q.grat.k === 7, 'der Kampf zählt'); }
  for (const [n, e] of [['4-shaymin', { type: 'gratidea', da: true, b: 4 }], ['5-verblueht', { type: 'berries', hain: true, grat: true }]]) {
    await los(r0({ phase: 'event', event: e })); await g.waitForSelector(n[0] === '4' ? '[data-pick="0"]' : '.evBeer');
    if (n[0] === '4') { await g.evaluate(() => { __cl.render(); }); await foto(n, 3000); await g.click('[data-pick="0"]'); await g.waitForFunction(() => __cl.cur.cardlocke.phase === 'pick'); await foto('6-team-voll', 1200); } else { assert.match(await g.innerText('#clPop h3'), /verblüht/); await foto(n, 2000); } }
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('ok    Oberfläche'); process.exit(0);
})().catch(e => { console.error(e.stack.slice(0, 1500)); process.exit(1); });
