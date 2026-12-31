// Prüft den Levelball (+2 Level je Ball bei der Kartenwahl, höchstens 3) und den Trainingsplan (seltener Lohn für Aufträge): node tools/levelball-pruefen.js [Bildordner]
// Mit Bildordner entstehen Bilder aus dem Spiel, das braucht Playwright und das Netz (Karten von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), A = require('../auftrag.js'), ST = require('../skilltree.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = (id, level = 5, x) => ({ id, level, moves: [null], kos: 0, ...x }), ball = n => Array.from({ length: n }, () => ({ k: 'lball' })), lauf = x => ({ ...CL.newRun('normal'), start: null, trainer: 'nurse', stage: 42, wins: 41, phase: 'pick', event: null, team: [M('a', 20), M('b', 18), M('c', 4)], bank: [], boosts: [], ...x });
{ // Levelball
  for (let n = 0; n <= 3; n++) { assert.equal(CL.pickLevel(lauf({ boosts: ball(n) })), 1 + 2 * n); assert.equal(CL.pickLevel(lauf({ boosts: ball(n), trainer: 'oak', neuLv: 1 })), 5 + 1 + 2 * n, 'mit Prof. Eich und Automat'); }
  const r = lauf({ boosts: ball(2), offer: [{ id: 'z' }] }); assert.equal(CL.previewPick(r, { id: 'z' }, {}).m.level, 5); assert.equal(CL.newLevel(r) + CL.neuPlus(r), 1, 'Tausch, Beute und Begegnung bleiben gleich');
  const kommt = n => { for (let i = 0; i < 3000; i++) if (CL.boostOffer(lauf({ boosts: ball(n) }), Math.random).some(o => o.k === 'lball')) return true; return false; }; assert(kommt(0) && kommt(2) && !kommt(3), 'höchstens 3');
  const w = lauf({ phase: 'boost', boost: { offer: [{ k: 'lball' }], next: 'pick' } }); CL.chooseBoost(w, 0); assert.equal(CL.pickLevel(w), 3); assert.equal(w.phase, 'pick'); }
{ // Trainingsplan: Durchschnitt der 5 höchsten Level, auch aus dem Pokéball
  const lohn = x => lauf({ auf: { lohn: { k: 'heil', n: 1, p: 1, plan: 1, bon: 0 } }, ...x });
  let r = lohn({ team: [M('a', 30), M('b', 28), M('c', 26), M('d', 3), M('e', 24)], bank: [M('f', 22), M('g', 1)] }); assert.equal(CL.planZiel(r), 26);
  assert(!CL.planOk(r, 0) && !CL.planOk(r, 2) && CL.planOk(r, 3) && CL.planOk(r, 4) && CL.planOk(r, -2)); assert(!CL.aufPlan(r, 0)); assert(!CL.aufLohnOk(r), 'verfällt nicht aus Versehen'); assert(!CL.planStand(r));
  assert(CL.aufPlan(r, 3)); assert.deepEqual(r.team.map(m => m.level), [30, 28, 26, 26, 24]); assert(!r.auf.lohn); assert(!CL.aufPlan(r, 4), 'nur einmal');
  r = lohn({ bank: [M('g', 1)] }); assert.equal(CL.planZiel(r), 11, 'unter 5 Pokémon zählen alle'); assert(CL.aufPlan(r, -1)); assert.equal(r.bank[0].level, 11);
  r = lohn({ team: [M('a', 9), M('b', 9)] }); assert(CL.planStand(r)); assert.equal(r.auf.lohn.bon, 3); for (let i = 0; i < 3; i++) assert(CL.aufCandy(r, 0)); assert(!r.auf.lohn); }
{ // Häufigkeit
  const P = Object.fromEntries(['a', 'b', 'c'].map((id, i) => [id, { id, type: ['Fire', 'Water', 'Grass'][i] }])), S = { s: 7, v: 1, h: {}, f: {} }, N = 20000; let n = 0;
  for (let i = 0; i < N; i++) { const r = lauf({ skill: S }); CL.aufAngebot(r, P, Math.random); const L = r.auf.wahl.filter(a => a.plan); assert(L.length < 2 && L.every(a => !a.en && !a.lv && !a.sk)); n += L.length; }
  console.log('Trainingsplan in ' + (n / N * 100).toFixed(1) + ' % der Angebote'); assert(Math.abs(n / N - A.PLAN) < 0.01);
  for (let i = 0; i < 3000; i++) { const r = lauf({ skill: S, team: [M('a', 20), M('b', 18), M('c', 16)] }); CL.aufAngebot(r, P, Math.random); assert(!r.auf.wahl.some(a => a.plan), 'nicht, wenn er kaum etwas brächte'); } }
console.log('ok    Regeln'); if (!process.argv[2]) process.exit(0);
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), err = [];
  const S = 'sv03.5-', T = { team: [M(S + '006', 34), M(S + '009', 31), M(S + '025', 29), M(S + '143', 27), M(S + '133', 6)], bank: [M(S + '129', 11)] }, off = [{ k: 'heil', n: 5, p: 0, plan: 1 }, { k: 'typ', t: 'Fire', n: 7, p: 0, en: 'Fire' }, { k: 'klein', n: 6, p: 0, lv: 2 }];
  for (const [n, x, W = 390, H = 844] of [['levelball', { phase: 'boost', boost: { offer: [{ k: 'lball' }, { k: 'pin' }], next: 'pick' } }], ['levelball-quer', { phase: 'boost', boost: { offer: [{ k: 'lball' }, { k: 'share' }], next: 'pick' } }, 844, 390], ['kartenwahl', { boosts: ball(2), stage: 42 }], ['auftrag', { phase: 'fight', auf: { wahl: off } }], ['plan', { phase: 'fight', auf: { lohn: { ...off[0], p: 5, bon: 0 } } }], ['plan-quer', { phase: 'fight', auf: { lohn: { ...off[0], p: 5, bon: 0 } } }, 844, 390]]) {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, deviceScaleFactor: 2 }), g = await c.newPage(); g.on('pageerror', e => err.push(n + ': ' + e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ ...T, ...x }));
    await g.waitForSelector({ levelball: '[data-boost]', kartenwahl: '[data-pick]', auftrag: '[data-auf]', plan: '[data-aufp]' }[n.split('-')[0]], { timeout: 90000 }); await g.waitForTimeout(3500); await g.screenshot({ path: path.join(process.argv[2], n + '.png') });
    const e = await g.evaluate(() => window.EvFx && EvFx.err); if (e) err.push(n + ': ' + e);
    if (n === 'plan') { assert.equal(await g.locator('[data-aufp]').count(), 2, 'nur wer unter dem Durchschnitt liegt'); await g.click('[data-aufp="4"]'); await g.waitForTimeout(500); assert.equal(await g.evaluate(() => __cl.cur.cardlocke.team[4].level), 26); await g.screenshot({ path: path.join(process.argv[2], 'plan-danach.png') }); }
    await c.close(); console.log('Bild  ' + n); }
  await b.close(); srv.close(); assert.deepEqual(err, []); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
