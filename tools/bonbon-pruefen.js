// Prüft das Verteilen der Sonderbonbons aus der Traineritem-Wahl (jedes Mal ein anderes Pokémon): node tools/bonbon-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js');
const M = id => ({ id, level: 5, moves: [null], kos: 0 });
const lauf = (t, b, x = {}) => { const r = { ...CL.newRun('normal'), stage: 30, wins: 29, phase: 'boost', event: null, team: Array.from({ length: t }, (_, i) => M('t' + i)), bank: Array.from({ length: b }, (_, i) => M('b' + i)), boosts: [], boost: { offer: [{ k: 'candy' }], next: 'pick' }, ...x }; return r; };
const lv = r => [...r.team, ...r.bank].map(m => m.level - 5), sauber = r => assert([...r.team, ...r.bank].every(m => !('bon' in m)));
{ // drei verschiedene, auch aus dem Pokéball und nach dem Neuladen mittendrin
  let r = lauf(3, 1); CL.chooseBoost(r, 0); assert.equal(r.boost.candy, 3); assert(CL.useCandy(r, 0)); assert(!CL.useCandy(r, 0)); r = JSON.parse(JSON.stringify(r));
  assert(!CL.candyOk(r, 0) && CL.candyOk(r, 1) && CL.candyOk(r, -1)); assert(CL.useCandy(r, -1)); assert(!CL.useCandy(r, -1)); assert(!CL.useCandy(r, 9)); assert.equal(r.boost.candy, 1); assert(CL.useCandy(r, 2));
  assert.deepEqual(lv(r), [1, 0, 1, 1]); assert.equal(r.phase, 'pick'); assert(!r.boost); sauber(r); }
for (const [t, b, soll] of [[1, 0, [3]], [2, 0, [2, 1]], [1, 1, [2, 1]], [3, 0, [1, 1, 1]], [5, 3, [1, 1, 1, 0, 0, 0, 0, 0]]]) { // weniger als drei Pokémon: reihum, es bleibt nie hängen
  const r = lauf(t, b); CL.chooseBoost(r, 0); let n = 0; while (r.boost) { const j = [...r.team.keys(), ...r.bank.map((_, i) => -1 - i)].find(j => CL.candyOk(r, j)); assert(j != null && ++n < 9); CL.useCandy(r, j); }
  assert.deepEqual(lv(r), soll); sauber(r); }
{ // Funde aus Schätzen bleiben frei
  const r = lauf(2, 0, { boost: { offer: [], candy: 2, fund: true, next: 'pick' } }); assert(CL.useCandy(r, 1) && CL.useCandy(r, 1)); assert.deepEqual(lv(r), [0, 2]); sauber(r); }
console.log('Sonderbonbons: alles in Ordnung');
