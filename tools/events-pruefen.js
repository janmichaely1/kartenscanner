// Prüft die Anteile der Events je Stufe in Kanto (auf allen Stufen gleich, ab 100 Mogelbäume statt Flunschlik): node tools/events-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js');
const KEYS = Object.keys(CL.EVENT_PCT), N = 400000;
const LISTE = { shop: 18 /* davon rund 3 fürs Fossil-Labor */, slot: 10, stone: 7.5, wheel: 7.5, find: 7, plant: 7, attack: 5, legend: 4, safari: 3, wonder: 5, trader: 5, daycare: 5, booster: 5, rocket: 5, berries: 5, flunschlik: 1, weg: 0 }; // Jan, 1.1.2027
const SOLL = Object.fromEntries([1, 49, 50, 99, 100, 250].map(s => [s, s < 100 ? LISTE : { ...LISTE, flunschlik: 0, weg: 1 }]));
for (const [stage, soll] of Object.entries(SOLL)) {
  assert.equal(KEYS.reduce((a, k) => a + CL.eventPct(k, +stage), 0), 100, 'Summe auf Stufe ' + stage);
  const z = {}; for (let i = 0; i < N; i++) { const k = CL.pickEvent(Math.random, +stage); z[k] = (z[k] || 0) + 1; }
  for (const k of KEYS) { const s = soll[k] ?? CL.eventPct(k, 1), ist = (z[k] || 0) / N * 100; assert.equal(CL.eventPct(k, +stage), s, k); assert(Math.abs(ist - s) < 0.4, k + ' auf Stufe ' + stage + ': ' + ist); }
  if (!soll.stone) { assert(!z.stone); for (let i = 0; i < 20000; i++) assert.notEqual(CL.pickEvent(Math.random, +stage, null, { stone: CL.STONE_MUL }), 'stone'); } // auch bei Heiko keine Steine mehr
  assert(!z[+stage < 100 ? 'weg' : 'flunschlik'], 'ab Stufe 100 Mogelbäume statt Flunschlik');
  console.log('Stufe ' + stage + ': ' + Object.keys(soll).map(k => k + ' ' + ((z[k] || 0) / N * 100).toFixed(1) + ' %').join(', '));
}
// Chance nach einem Sieg: 10 % plus 20 % je Stufe ohne Event, der neutrale Skill „Events öfter“ gibt je 5 % dazu (es gibt ihn zweimal)
for (let k = 0; k < 6; k++) assert(Math.abs(CL.eventChance({ evSince: k }) - (0.1 + 0.2 * k)) < 1e-9, 'Chance nach ' + k + ' Stufen ohne Event');
{ // „Events öfter“ liegt zweimal im Baum (Nev, Ne2): 10, 15 und 20 % Grundchance, auch in den Bäumen ohne Knospen (v: 0)
  const ST = require('../skilltree.js'); for (let s = 1; s <= 200; s++) for (const v of [0, 1]) { const T = ST.build(s, v), o = {}; for (const t of ST.TYPES) T[t].forEach((n, i) => { if (n.s === 'Nev' || n.s === 'Ne2') { assert(!o[n.s], n.s + ' doppelt'); o[n.s] = [t, i]; } });
    for (const [L, soll] of [[[], 0.1], [['Nev'], 0.15], [['Ne2'], 0.15], [['Nev', 'Ne2'], 0.2]]) { const h = {}; for (const k of L) (h[o[k][0]] = h[o[k][0]] || []).push(o[k][1]); for (const e of [0, 2]) assert(Math.abs(CL.eventChance({ evSince: e, skill: { s, v, h } }) - soll - 0.2 * e) < 1e-9, L + ' ' + e); } }
}
// Arenaleiter, Top 4 und Champion: 15 % plus 1,5 % je Stufe ohne, frühestens auf Stufe 7 (Jan, 2.1.2027)
for (let k = 0; k < 20; k++) assert(Math.abs(CL.gymChance({ gymSince: k }) - (0.15 + 0.015 * k)) < 1e-9, 'Arenaleiter nach ' + k + ' Stufen ohne'); assert.equal(CL.gymChance({}), 0.15);
{ const z = {}, n = 20000; for (const st of [6, 7, 8]) for (let i = 0; i < n; i++) { const r = { ...CL.newRun('nuzlocke'), start: null, stage: st - 1, wins: st - 2, phase: 'fight', team: [{ id: 'a', level: 5, moves: [null], kos: 0 }] }; CL.afterWin(r, { ko: [] }, Math.random); assert.equal(r.stage, st); if (r.gymNext) z[st] = (z[st] || 0) + 1; }
  assert(!z[6], 'vor Stufe 7 kein Arenaleiter'); for (const st of [7, 8]) assert(Math.abs(z[st] / n - 0.15) < 0.015, 'Stufe ' + st + ': ' + z[st] / n); }
for (const [k, n] of [['duel', 4], ['shop', 5], ['elite', 5]]) for (let w = 0; w < 9; w++) assert.equal(CL.resting({ wins: 20 + w, seen: { [k]: 20 } }, k), w <= n, 'Pause ' + k + ' nach ' + w); // Arenaleiter und Rivale 4 Stufen, sonst 5
for (const [st, hi] of [[7, 4], [8, 4], [9, 5], [99, 5], [100, 5]]) { const g = new Set(); for (let i = 0; i < 3000; i++) g.add(CL.gymSize({ stage: st }, Math.random)); assert.deepEqual([Math.min(...g), Math.max(...g)], [2, hi], 'Anzahl auf Stufe ' + st); }
console.log('Alles richtig');
