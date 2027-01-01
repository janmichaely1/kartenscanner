// Prüft die Anteile der Events je Stufe (Steine ab 50 halb, ab 100 weg): node tools/events-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js');
const KEYS = Object.keys(CL.EVENT_PCT), N = 400000;
const SOLL = { 1: { stone: 20, shop: 9, safari: 3, find: 8, attack: 5, legend: 2, flunschlik: 1, weg: 0 }, 49: { stone: 20, shop: 9, safari: 3, find: 8, attack: 5, legend: 2, flunschlik: 1, weg: 0 }, 50: { stone: 10, shop: 11.5, safari: 3, find: 8, attack: 10, legend: 4.5, flunschlik: 1, weg: 0 }, 99: { stone: 10, shop: 11.5, safari: 3, find: 8, attack: 10, legend: 4.5, flunschlik: 1, weg: 0 }, 100: { stone: 0, shop: 14, safari: 3, find: 8, attack: 15, legend: 7, flunschlik: 0, weg: 1 }, 250: { stone: 0, shop: 14, safari: 3, find: 8, attack: 15, legend: 7, flunschlik: 0, weg: 1 } };
for (const [stage, soll] of Object.entries(SOLL)) {
  assert.equal(KEYS.reduce((a, k) => a + CL.eventPct(k, +stage), 0), 100, 'Summe auf Stufe ' + stage);
  const z = {}; for (let i = 0; i < N; i++) { const k = CL.pickEvent(Math.random, +stage); z[k] = (z[k] || 0) + 1; }
  for (const k of KEYS) { const s = soll[k] ?? CL.eventPct(k, 1), ist = (z[k] || 0) / N * 100; assert.equal(CL.eventPct(k, +stage), s, k); assert(Math.abs(ist - s) < 0.4, k + ' auf Stufe ' + stage + ': ' + ist); }
  if (!soll.stone) { assert(!z.stone); for (let i = 0; i < 20000; i++) assert.notEqual(CL.pickEvent(Math.random, +stage, null, { stone: CL.STONE_MUL }), 'stone'); } // auch bei Heiko keine Steine mehr
  assert(!z[+stage < 100 ? 'weg' : 'flunschlik'], 'ab Stufe 100 Mogelbäume statt Flunschlik');
  console.log('Stufe ' + stage + ': ' + Object.keys(soll).map(k => k + ' ' + ((z[k] || 0) / N * 100).toFixed(1) + ' %').join(', '));
}
// Chance nach einem Sieg: 15 % plus 15 % je Stufe ohne Event, der neutrale Skill „Events öfter“ gibt 5 % dazu
for (let k = 0; k < 7; k++) assert(Math.abs(CL.eventChance({ evSince: k }) - 0.15 * (k + 1)) < 1e-9, 'Chance nach ' + k + ' Stufen ohne Event');
console.log('Alles richtig');
