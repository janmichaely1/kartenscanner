// Prüft die Eiseninsel mit Urs (urs.js): Regeln, Messung und Oberfläche.  Aufruf: node tools/urs-pruefen.js [--regeln | --messen] [Bildordner]
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), U = require('../urs.js'), ST = require('../skilltree.js'), R = path.join(__dirname, '..'), A = process.argv.slice(2);
const M = (id, x) => ({ id, level: 40, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, region: 4, regLv: 20, regAb: 400, champs: ['a', 'b', 'c'], stage: 420, wins: 419, phase: 'fight', event: null, team: [M('a', { level: 50 }), M('b')], bank: [], ...x });
const TY = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Darkness', 'Metal', 'Dragon', 'Colorless', 'Fighting'], karte = (z, team, level, i) => ({ id: team + i, cid: team + i, name: 'X', en: 'X', type: TY[z() * TY.length | 0], hp: 90 + 20 * (z() * 8 | 0), dmg: 40 + 20 * (z() * 7 | 0), atk: 'A', atkEn: 'A', retreat: 1 + (z() * 3 | 0), weak: [], resist: [], rarEn: 'Rare', team, level, pick: z() * 2 | 0 });
if (!A.includes('--messen')) {
  // Wann kommt er? Nur ab Sinnoh und nur, solange er nicht schon da war
  const z = ST.rng(4), oft = x => { let n = 0; for (let i = 0; i < 20000; i++) { const r = lauf({ ...x, bank: [] }); if (CL.begRoll(r, z) === 'urs') n++; } return n / 20000; };
  for (const region of [1, 2, 3]) assert.equal(oft({ region }), 0, 'abgeschaltet in Region ' + region); assert(Math.abs(oft() - U.RATE) < 0.005); assert.equal(oft({ urs: { n: 0 } }), 0);
  const r = lauf({ begDa: 'urs' }); assert(CL.popFind(r)); assert.equal(r.event.type, 'urs'); assert(!CL.ursMit(r)); assert.equal(CL.kampfArena(r), r.arena || 'classic'); U.start(r); CL.endEvent(r); assert.equal(r.phase, 'fight'); assert(CL.ursMit(r)); assert.equal(U.level(r), 50);
  for (const x of [{ geist: {} }, { beg: { art: 'weg' } }, { rocket: {} }, { rival: { tr: 'n' } }, { gymNext: true }, { gym: { type: 'Fire' } }]) assert(!CL.ursMit({ ...r, ...x }), JSON.stringify(x)); assert(CL.ursMit({ ...r, elite: true }));
  // Drei Kämpfe überstanden: Ei, daraus Riolu
  assert.deepEqual([U.ende(r, true), U.ende(r, true), U.ende(r, true), U.ende(r, true)], ['weiter', 'weiter', 'ei', null]); assert(!CL.ursMit(r)); assert(CL.popFind(r)); assert.deepEqual([r.event.type, r.event.ei, r.event.urs], ['find', true, true]); assert(CL.takeEgg(r, z)); const n = r.eier[0] - r.wins; assert(n >= U.EI[0] && n <= U.EI[1]);
  r.eier.push(r.wins); assert(CL.popFind(r)); assert(!r.event.urs, 'ein anderes Ei bleibt ein anderes Ei'); r.event = null; r.wins += n; assert(CL.popFind(r)); assert.deepEqual(r.event, { type: 'egg', urs: true }); const o = CL.eiSchlupf(r, [], z); assert.equal(o.id, 'sv01-215'); assert.equal(o.item, 'luckyegg'); assert(o.ani || o.moves.length === 2); assert(r.gast[o.id]); assert(!r.eier);
  // Besiegt oder abgebrochen, nachdem es gefallen ist: kein Ei
  const q = lauf({ urs: { n: 2 } }); assert.equal(U.ende(q, false), 'weg'); assert(!CL.popFind(q) && !CL.ursMit(q)); assert(!CL.ursMit(lauf({ urs: { n: 2, tot: true } })));
  { const v = lauf({ mode: 'normal', urs: { n: 1 } }); U.ende(v, true); CL.afterLoss(v, z); assert.equal(v.phase, 'event', 'Ei auch nach einer Niederlage'); assert(v.event.urs); }
  // Im Kampf: Lucario allein hält den Kampf nicht offen und wechselt niemanden ein
  for (let i = 0; i < 20; i++) { const g = ST.rng(i), s = new B.Sim([karte(g, 'p', 1, 0), U.kaempfer({ team: [{ level: 400 }] }), karte(g, 'e', 400, 0)], g, { teams: true, limit: 60 }), a = s.slots.find(f => f.cid === 'p0'); assert(s.slots.find(f => f.cid === 'urs').begleiter); a.hp = 1; while (!s.done) s.step(0.05); if (!a.alive) assert.equal(s.winTeam, 'e'); }
  console.log('Regeln stimmen');
}
if (A.includes('--messen')) { // Wie oft übersteht Lucario drei Kämpfe, und wie viel hilft es? Fünf eigene auf Level 40 bis 50 gegen n Gegner, deren Level den Kampf leicht bis schwer macht
  const N = +process.env.N || 300; for (const lv of (process.env.LV || "28,32,36,42").split(",").map(Number)) { const q = { mit: 0, ohne: 0, lebt: 0 }; for (let i = 0; i < N; i++) for (const mit of [0, 1]) { const g = ST.rng(i * 7 + 1), own = [50, 47, 45, 42, 40].map((l, j) => karte(g, 'p', l, j)), geg = Array.from({ length: 6 }, (_, j) => karte(g, 'e', lv, j)), s = new B.Sim([...own, ...(mit ? [{ ...U.kaempfer({ team: own }), hpMul: +process.env.HP || U.HP }] : []), ...geg], g, { teams: true, limit: 60 }); while (!s.done) { s.step(0.05); s.events.length = 0; } if (s.winTeam === 'p') q[mit ? 'mit' : 'ohne']++; if (mit && s.slots.some(f => f && f.cid === 'urs' && f.alive)) q.lebt++; }
    const p = x => Math.round(x * 100) + ' %', l = q.lebt / N; console.log('Gegner Level ' + lv + ': Sieg ohne ' + p(q.ohne / N) + ', mit ' + p(q.mit / N) + ', Lucario steht ' + p(l) + ', dreimal ' + p(l ** 3)); }
  process.exit(0);
}
if (A.includes('--regeln')) process.exit(0);
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }, ziel = A.find(a => !a.startsWith('--')) || require('os').tmpdir() + '/urs';
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); fs.mkdirSync(ziel, { recursive: true }); await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), quer = !!process.env.QUER;
  const c = await b.newContext({ serviceWorkers: 'block', viewport: quer ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2 }), g = await c.newPage(), err = []; g.setDefaultTimeout(60000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const S = 'sv03.5-', run = lauf({ auf: { z: 999 }, arena: 'forest', phase: 'event', event: { type: 'urs' }, team: ['003', '006', '009', '025', '150'].map((n, i) => M(S + n, { level: 60 - 3 * i })) });
  await g.evaluate(run => { Cardlocke.REGIONEN[4] = 'Sinnoh'; document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
  const foto = async (n, ms = 1500) => { await g.waitForTimeout(ms); await g.screenshot({ path: path.join(ziel, n + (quer ? '-quer' : '') + '.png') }); }, txt = () => g.evaluate(() => document.getElementById('clPop').innerText), stand = () => g.evaluate(() => { const r = __cl.cur.cardlocke; return { urs: r.urs, ph: r.phase, ev: r.event?.type, team: r.team.length }; });
  await g.waitForSelector('#clUrsGo'); await foto('1-urs', 4000); await g.click('#clUrsGo'); await g.waitForSelector('#clGo'); await foto('2-bereit', 4000);
  const weiter = () => g.evaluate(() => { const r = __cl.cur.cardlocke; Object.assign(r, { event: null, boost: null, offer: null, gymNext: false, elite: false, begDa: null, arenaChoice: null, phase: 'fight', auf: { z: 999 } }); delete r.finds; delete r.stern; __cl.render(); });
  for (let k = 1; k <= 3; k++) {
    await g.click('#clGo'); await g.waitForFunction(() => __cl.arena && !__cl.arena.opts.idle); assert.equal(await g.evaluate(() => __cl.arena.sim.slots.filter(f => f && f.begleiter).length), 1);
    await g.evaluate(() => { for (const f of __cl.arena.sim.slots) if (f) f.hp = f.maxHp = f.maxHp * 5; }); if (k === 2) await foto('3-kampf', 2300);
    await g.evaluate(() => { for (const f of __cl.arena.sim.slots) if (f && f.team === 'e') f.hp = 0, f.alive = false; }); await g.waitForFunction(() => !__cl.arena || __cl.arena.opts.idle);
    console.log(k, JSON.stringify(await stand())); if (k === 1) await foto('4-noch-zwei'); if (k < 3) { await weiter(); await g.waitForSelector('#clGo'); }
  }
  assert((await stand()).urs.ei); assert.equal((await stand()).team, 5); await g.waitForFunction(() => __cl.cur.cardlocke.phase === 'pick'); await g.evaluate(() => { const r = __cl.cur.cardlocke; Object.assign(r, { boost: null, gymNext: false, elite: false, event: null, phase: 'fight' }); Cardlocke.endEvent(r); __cl.render(); });
  await g.waitForSelector('#clEiGo'); assert.match(await txt(), /Ein Ei von Urs!/); await foto('5-ei', 3000); await g.click('#clEiGo'); await g.waitForTimeout(500); await g.evaluate(() => { const r = __cl.cur.cardlocke; r.wins = r.urs.rio; Cardlocke.endEvent(r); __cl.render(); });
  await g.waitForSelector('#clEiAuf'); await g.waitForTimeout(700); await g.click('#clEiAuf'); await g.waitForSelector('[data-pick="0"]'); assert.match(await txt(), /Riolu ist geschlüpft!/); await foto('6-riolu', 3000);
  // Lucario fällt: Urs geht, kein Ei
  await g.evaluate(() => { const r = __cl.cur.cardlocke; Object.assign(r, { urs: { n: 2 }, event: null, phase: 'fight' }); __cl.render(); }); await g.click('#clGo'); await g.waitForFunction(() => __cl.arena && !__cl.arena.opts.idle);
  await g.evaluate(() => { const S = __cl.arena.sim; for (const f of S.slots) if (f) f.hp = f.maxHp = f.maxHp * 5; const L = S.slots.find(f => f && f.begleiter), e = S.slots.find(f => f && f.team === 'e'); L.hp = 1; S.t += 1; S.hitUnit(e, L, 100, { k: 'normal', tier: 1, arch: 'melee' }, {}); }); await foto('7-besiegt', 900);
  await g.evaluate(() => { for (const f of __cl.arena.sim.slots) if (f && f.team === 'e') f.hp = 0, f.alive = false; }); await g.waitForFunction(() => !__cl.arena || __cl.arena.opts.idle); const e = await stand(); assert.deepEqual(e.urs, { n: 0 }); assert.equal(e.team, 5, 'niemand sonst ist weg');
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.stack.slice(0, 900)); process.exit(1); });
