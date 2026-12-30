// Prüft die Typ-Tafeln: +12 % Schaden, Arceus und Urteilskraft bekommen ihren Typ, Häufigkeit.  Aufruf: node tools/tafel-pruefen.js
const assert = require('node:assert'), B = require('../battle.js'), CL = require('../cardlocke.js'), ST = require('../skilltree.js'), { karte } = require('./skills-pruefen.js');
const T = Object.keys(B.TYPE_KEY), I = CL.ITEMS, tf = T.map(t => 'tafel' + t);
assert.deepEqual(Object.keys(I).filter(k => I[k].tafel).sort(), [...tf].sort(), 'eine Tafel je Typ');
const nah = (a, b, t) => assert(Math.abs(a - b) < 0.01, t + ': ' + a), A = x => ({ id: 'a', name: 'Arceus', en: 'Arceus', type: 'Colorless', hp: 120, dmg: 100, retreat: 1, weak: ['Fighting'], resist: [], level: 5, moves: [null], ...x });
const schaden = (own, k) => { let sum = 0; for (let i = 0; i < 200; i++) { const s = new B.Sim([karte(0, 'p', { id: 'p', ...own }), karte(9, 'e', { id: 'e' })], ST.rng(5), { teams: true, arena: 'classic' }), g = id => s.slots.find(f => f && f.id === id), b = g('e'); s.rnd = ST.rng(i); b.hp = b.maxHp = 1e6; s.hitUnit(g('p'), b, 1000, { n: 'Test', k, arch: 'proj', tier: 1, mult: 1 }, {}); sum += 1e6 - b.hp; } return sum; };
for (const t of T) for (const k of [...Object.values(B.TYPE_KEY), 'ice']) nah(schaden({ item: 'tafel' + t }, k) / schaden({}, k), k === B.TYPE_KEY[t] || (k === 'ice' && t === 'Water') ? 1.12 : 1, t + '-Tafel, Attacke ' + k);
console.log('ok    +12 % nur für den eigenen Attackentyp (Wasser auch für Eis)');
for (const typ of ['Colorless', 'Fire', 'Dragon']) for (const en of ['Arceus', 'Arceus VSTAR', 'Arceus & Dialga & Palkia GX']) for (const pick of [0, 1]) {
  const o = B.makeFighter(A({ type: typ, en, pick })); assert.equal(o.moves[1].def.n, 'Urteilskraft');
  for (const t of T) {
    const f = B.makeFighter(A({ type: typ, en, pick, item: 'tafel' + t })), K = B.TYPE_KEY[t];
    assert.deepEqual([f.type, f.ck, f.moves[1].k, f.moves[1].def.n, f.moves[1].def.k || K], [t, K, K, 'Urteilskraft', K]);
    assert.deepEqual([f.moves[0].def.n, f.moves[0].k, f.maxHp, f.dmg, f.moves[0].cd, f.moves[1].cd], [o.moves[0].def.n, o.moves[0].k, o.maxHp, o.dmg, o.moves[0].cd, o.moves[1].cd], 'eigene Attacke und Werte bleiben');
    assert.deepEqual(f.weak, ['Fighting']); assert(CL.nutzt('tafel' + t, f)); assert.deepEqual(CL.typenVon({ id: 'a', item: 'tafel' + t }, { a: A({ type: typ, en }) }), [t]);
    assert.equal(B.mitTafel(B.mitTafel(A({ type: typ, item: 'tafel' + t }))).typ0, typ);
  }
}
console.log('ok    Arceus und Urteilskraft wechseln den Typ, sonst bleibt alles gleich');
{ const f = B.makeFighter({ ...karte(0, 'p'), item: 'tafelWater' }), o = B.makeFighter(karte(0, 'p')); assert.deepEqual([f.type, f.ck], [o.type, o.ck], 'andere Pokémon behalten ihren Typ'); assert.equal(CL.nutzt('tafelWater', f), f.moves.some(m => ['water', 'ice'].includes(m.k))); }
{ // im Kampf: Lichter treffen mit dem neuen Typ, mit dessen Schwäche und Effekt
  for (const t of T) { const s = new B.Sim([{ ...A({ item: 'tafel' + t }), id: 'p', team: 'p', hp: 4000 }, { ...karte(3, 'e', { id: 'e' }), hp: 4000, weak: [t] }], ST.rng(4), { teams: true, arena: 'classic', limit: 90 }); let n = 0, schw = 0; const h = s.hitUnit.bind(s); s.hitUnit = (a, b, d, def, o) => { if (def.n === 'Urteilskraft') { n++; assert.equal(def.k || a.k, B.TYPE_KEY[t]); } return h(a, b, d, def, o); };
    let z = 0; while (!s.done && z++ < 4000) s.step(0.05); assert(n > 0, t + ': Urteilskraft trifft'); }
  console.log('ok    Urteilskraft im Kampf mit allen Typen'); }
{ // Skills, Regenbogenorden, Trainer
  const r = { ...CL.newRun('normal'), start: null, stage: 5, team: [{ id: 'a', level: 5, moves: [null], item: 'tafelDragon' }] }, P = { a: A() };
  assert.deepEqual(CL.trainerMods({ trainer: 'levy' }, B.mitTafel(P.a, 'tafelDragon'), 0), { cdTrain: 0.75, cdStart: true }); assert.deepEqual(CL.typenVon(r.team[0], P), ['Dragon']); }
{ const L = CL.lootKeys(), N = 60000, R = ST.rng(8); let n = 0; for (let i = 0; i < N; i++) n += !!I[CL.pickItem(L, R)].tafel; const G = L.reduce((a, k) => a + (I[k].w || 1), 0); console.log('ok    Tafeln: ' + (n / N * 100).toFixed(1) + ' % aller Items, Klaue ' + (100 / (G - 2.2)).toFixed(2) + ' → ' + (100 / G).toFixed(2) + ' %'); assert(n / N < 0.07); }
