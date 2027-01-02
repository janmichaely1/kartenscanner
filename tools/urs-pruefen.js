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
  // Jan, 02.01.2027: doppelte KP, keine Heilung, ein Gegner mehr
  { const T = { team: [{ level: 50 }] }, v = B.makeFighter({ ...U.kaempfer(T), hpMul: 1 }), f = B.makeFighter(U.kaempfer(T)); assert(Math.abs(f.maxHp / v.maxHp - 2) < 0.02); assert.equal(f.hp, f.maxHp);
    const w = lauf({ urs: { n: 3 } }); U.merke(w, { alive: true, hp: 30, maxHp: 100 }); U.ende(w, true); const h = B.makeFighter(U.kaempfer(w)); assert(Math.abs(h.hp / h.maxHp - 0.3) < 0.01, 'startet mit dem Rest');
    const g = ST.rng(3), s = new B.Sim([karte(g, 'p', 9, 0), U.kaempfer(w), karte(g, 'e', 9, 0)], g, { teams: true }), L = s.slots.find(f => f.begleiter), a = s.slots.find(f => f.cid === 'p0'), hp = L.hp; s.heal(L, 50); s.heal(L, 50, a); assert.equal(L.hp, hp, 'heilt nie'); a.hp = 1; s.allyHeal(L, 0.3); assert(a.hp > 1, 'andere heilen normal');
    const K = Array.from({ length: 60 }, (_, i) => ({ id: 'k' + i, name: 'K' + i, type: TY[i % 10], rank: i / 59, hp: 100, dmg: 50, rarEn: 'Rare' })), n = x => CL.enemies(lauf({ elite: false, ...x }), K, ST.rng(5)), m = n({}).length;
    assert.equal(n({ urs: { n: 2 } }).length, m + 1); assert.equal(n({ urs: { n: 0 } }).length, m); const E = n({ elite: true, urs: { n: 2 } }); assert.deepEqual(E.map(e => !!e.elite), [true, false]); assert.equal(n({ elite: true }).length, 1); }
  console.log('Regeln stimmen');
}
if (A.includes('--messen')) { // Drei Kämpfe am Stück: Fünf eigene auf Level 40 bis 50, ohne Urs gegen 6 Gegner, mit Urs gegen 6 + MEHR. Lucario nimmt seine KP mit
  const N = +process.env.N || 200, p = x => Math.round(x * 100) + ' %', HP = +process.env.HP || U.HP;
  for (const lv of (process.env.LV || '24,28,32').split(',').map(Number)) {
    const q = { ohne: 0, mit: 0, k: 0, lebt: [0, 0, 0], kp: [0, 0, 0] };
    const kampf = (g, n, run) => { const own = [50, 47, 45, 42, 40].map((l, j) => karte(g, 'p', l, j)), geg = Array.from({ length: n }, (_, j) => karte(g, 'e', lv, j)), s = new B.Sim([...own, ...(run ? [{ ...U.kaempfer({ ...run, team: own }), hpMul: HP }] : []), ...geg], g, { teams: true, limit: 60 }); while (!s.done) { s.step(0.05); s.events.length = 0; } return s; };
    for (let i = 0; i < N; i++) { const run = {}; U.start(run); for (let k = 0; k < 3; k++) { const z = i * 21 + k * 7 + 1; if (kampf(ST.rng(z), 6).winTeam === 'p') q.ohne++; if (!U.aktiv(run)) continue; const s = kampf(ST.rng(z), 6 + U.MEHR, run), L = [...s.alive(), ...s.ko].find(f => f.begleiter); q.k++; if (s.winTeam === 'p') q.mit++; U.merke(run, L); U.ende(run, L.alive); if (L.alive) { q.lebt[k]++; q.kp[k] += L.hp / L.maxHp; } } }
    console.log('Gegner Level ' + lv + ': Sieg ohne Urs ' + p(q.ohne / N / 3) + ', mit Urs ' + p(q.mit / q.k) + ', Lucario steht nach Kampf 1, 2, 3: ' + q.lebt.map((x, k) => p(x / N) + ' (KP ' + p(q.kp[k] / (x || 1)) + ')').join(', '));
  }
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
    await g.click('#clGo'); await g.waitForFunction(() => __cl.arena && !__cl.arena.opts.idle); { const q = await g.evaluate(() => { const r = __cl.cur.cardlocke, L = __cl.arena.sim.slots.find(f => f && f.begleiter); return { kp: L.hp / L.maxHp, n: r.foes.length, soll: Cardlocke.curve(r.stage, r).n + 1 }; }); assert.equal(q.n, q.soll); if (k > 1) assert(q.kp < 0.72, 'nicht geheilt: ' + q.kp); }
    await g.evaluate(k => { for (const f of __cl.arena.sim.slots) if (f) f.maxHp *= 5, f.hp = f.begleiter ? f.maxHp * (0.9 - 0.2 * k) : f.maxHp; }, k); if (k === 2) await foto('3-kampf', 2300); if (k > 1 && !quer) await g.waitForFunction(() => { const c = document.getElementById('clCanvas').getBoundingClientRect(); return c.top + __cl.arena.opts.ansY() * c.width >= document.getElementById('clUrs').getBoundingClientRect().bottom - 1; }, null, { timeout: 5000 }); // Ansagen stehen unter der Anzeige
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
