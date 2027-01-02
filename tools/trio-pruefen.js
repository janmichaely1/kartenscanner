// Prüft Raikou, Entei und Suicune (trio.js): Zeiten, Flucht, Schaden bleibt, Fang, Häufigkeit.  Aufruf: node tools/trio-pruefen.js [Bildordner] · nur Regeln: --regeln · nur Stärke messen: --messen (TEIL=0, 1, 2 …: andere Kämpfe)
// Der zweite Teil braucht Playwright und das Netz (Kartenbilder von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), Trio = require('../trio.js'), LI = require('../liga.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('normal'), start: null, stage: 260, wins: 259, phase: 'fight', event: null, region: 2, team: [M('a'), M('b')], bank: [], ...x });
const zufall = n => { n = n * 7919 % 2147483647 || 1; for (let i = 0; i < 5; i++) n = n * 16807 % 2147483647; return () => (n = n * 16807 % 2147483647) / 2147483647; };
const KARTEN = Object.values(LI.CHAMPS).flatMap(C => [...C.ace, ...C.extra]), TIERE = Object.keys(Trio.TIERE);
const kampf = (s, o = {}) => { const z = zufall(s), n = o.n || 5, run = o.run || lauf({ stage: 330 }), lv = CL.curve(run.stage, run).lvl, // beide Teams auf dem Level der Gegner dieser Stufe
    w = i => ({ ...KARTEN[z() * KARTEN.length | 0], id: 'x' + i, team: i < 5 ? 'p' : 'e', level: lv }), sim = new B.Sim(Array.from({ length: 5 + n }, (_, i) => w(i)), z, { teams: true, arena: o.arena || 'classic', off: [], wx: null, limit: 60 });
  const f = B.makeFighter(CL.trioGast(run, o.k || TIERE[s % 3], z).karte); if (o.rest) f.hp = Math.max(1, Math.round(f.maxHp * o.rest)); if (!o.ohne) sim.gast = new Trio.Gast(sim, f, z); const ev = []; let i = 0;
  while (!sim.done && i++ < 4000) { sim.step(0.034); for (const e of sim.events) if (e.e === 'gast') ev.push(e); sim.events.length = 0; for (const q of sim.slots) if (q) assert(Number.isFinite(q.x + q.y + q.hp), 'Zahl fehlt'); }
  assert(sim.done, 'Kampf endet'); return { sim, f, ev }; };
module.exports = { kampf, lauf, zufall };
if (require.main === module) {
  if (!process.argv.includes('--messen')) {
  // Auslosung: nur Region 2, nur normale Kämpfe, nie ein gefangener
  const da = x => Array.from({ length: 3000 }, (_, i) => CL.trioLos(lauf(x), zufall(i + 1))).filter(Boolean);
  assert.equal(da({ region: 1 }).length + da({ region: undefined }).length + da({ region: 3 }).length + da({ elite: true }).length + da({ geist: {} }).length + da({ gym: { type: 'Fire' } }).length, 0);
  const L = da({}); assert(Math.abs(L.length / 3000 - CL.TRIO_P) < 0.02); assert.equal(new Set(L).size, 3); assert(!da({ trio: { hp: {}, mv: {}, hab: ['entei'] } }).includes('entei')); assert.equal(da({ trio: { hp: {}, mv: {}, hab: TIERE } }).length, 0);
  // Kampf: Zeiten, Ende, wer ihn besiegen darf
  let n = 0, voll = 0; const arenen = Object.keys(B.ARENAS);
  for (let s = 1; s <= 240; s++) { const { sim, f, ev } = kampf(s, { arena: arenen[s % arenen.length] }), t = a => ev.find(e => e.art === a)?.t, r = t('rein'), d = t('da'), w = t('raus');
    if (r != null) { n++; assert(r >= 4 && r <= 8.1, 'kommt nach 4 bis 8 s: ' + r); } if (d != null && f.hp > 0) { assert(w != null, 'flieht immer'); assert(w - d <= 13.1, 'höchstens 13 s: ' + (w - d)); if (w - d >= 9) voll++; assert(!sim.slots.includes(f) && !f.alive); }
    if (f.hp <= 0) assert.equal(f.killer.team, 'p', 'nur der Spieler besiegt ihn'); assert(['p', 'e'].includes(sim.winTeam)); assert(!sim.alive().some(q => q.wild)); }
  console.log('ok    240 Kämpfe in ' + arenen.length + ' Arenen, ' + n + '-mal kam einer, ' + voll + '-mal blieb er volle 9 bis 13 s');
  // Schaden bleibt, Fang
  { const r = lauf(), z = zufall(3); CL.trioGast(r, 'raikou', z); const mv = JSON.stringify(r.trio.mv.raikou); assert.equal(CL.trioEnde(r, 'raikou', 0.4, false), null); assert.equal(CL.trioGast(r, 'raikou', z).rest, 0.4); assert.equal(JSON.stringify(r.trio.mv.raikou), mv);
    CL.trioEnde(r, 'raikou', 0, true); assert(r.snatch.leg.ani); CL.afterLoss(r, z); assert.equal(r.phase, 'event', 'auch nach einer Niederlage'); assert.equal(r.event.trio, 'raikou'); CL.takeLegend(r); const m = r.team.find(q => q.id === 'swsh9-048'); assert(m && m.animatic); assert(!r.snatch); assert(r.gast['swsh9-048']); }
  { const r = lauf({ team: [M('swsh9-022')] }); CL.trioGast(r, 'entei', zufall(2)); CL.trioEnde(r, 'entei', 0, true); CL.afterLoss(r, zufall(5)); CL.takeLegend(r); assert(r.team.length === 1 && r.team[0].level === 6 && r.team[0].animatic, 'schon im Team: Level-up und Animatic'); }
  // Werte (Jan): vierfache KP und 50 % mehr Schaden, Tempo wie ein normales Animatic derselben Karte
  for (const k of TIERE) { const q = CL.trioGast(lauf(), k, zufall(4)).karte, g = B.makeFighter(q), n = B.makeFighter({ ...q, team: 'e', elite: false, hpMul: 1, dmgMul: 1 }), o = B.makeFighter({ ...q, animatic: false }); assert(Math.abs(g.maxHp - 4 * n.maxHp) <= 2); assert(Math.abs(g.dmg / n.dmg - 1.5) < 0.05, '50 % mehr Schaden'); assert.equal(g.cd, n.cd); assert(Math.abs(g.cd / o.cd - 0.7) < 0.01, 'Animatic-Bonus'); assert.equal(g.moves.length, 2); }
  for (const st of [201, 250, 300, 350]) { const r = lauf({ stage: st }), g = CL.curve(st, r).lvl; assert(CL.trioGast(r, 'entei', zufall(4)).karte.level >= g + 10, '10 Level über den Gegnern'); CL.trioEnde(r, 'entei', 0, true); assert.equal(r.snatch.leg.level, CL.trioLevel(r) - 10, 'gefangen 10 Level weniger'); assert.equal(r.snatch.kraft, 10); }
  console.log('ok    Schaden bleibt, Fang nach Sieg und Niederlage'); }
  if (process.argv.includes('--messen')) { let weg = 0, k = 0, kP = 0, kE = 0, tr = [], mit = 0, ohne = 0; const S0 = 1000 * (+process.env.TEIL || 0), N = 60;
    for (let s = S0 + 1; s <= S0 + N; s++) { const a = kampf(s), b = kampf(s, { ohne: true }); mit += a.sim.winTeam === 'p'; ohne += b.sim.winTeam === 'p'; if (a.f.enterT != null) { k++; for (const q of a.sim.ko) if (q.killer === a.f) q.team === 'p' ? kP++ : kE++; weg += 1 - a.f.hp / a.f.maxHp; } }
    for (let s = 1; s <= 24; s++) { let rest = 1, i = 0; const tier = TIERE[s % 3]; while (rest > 0 && i++ < 60) { const q = kampf(S0 * 50 + s * 1000 + i, { k: tier, rest }); if (q.f.enterT != null) rest = q.f.hp / q.f.maxHp; } tr.push(i); }
    tr.sort((a, b) => a - b); console.log('Gäste', k, 'von', N, '· Schaden je Treffen', (weg / k * 100).toFixed(0) + ' % · Treffen bis zum Fang: Mitte', tr[12], ', 10–90 %', tr[2], '–', tr[21], '· besiegt je Treffen eigene', (kP / k).toFixed(2), 'Gegner', (kE / k).toFixed(2), '· Siege mit/ohne', (mit / N * 100).toFixed(0), (ohne / N * 100).toFixed(0)); }
  if (process.argv.includes('--regeln') || process.argv.includes('--messen')) process.exit(0);
  require('./trio-bild.js'); // Bilder und Filme
}
