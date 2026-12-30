// Prüft den zugewachsenen Weg mit den drei Mogelbäumen: Arena, Aufstellung, Karten, doppelte KP, Kämpfe gegen gemischte Teams. node tools/weg-pruefen.js   (N = Kämpfe)
const B = require('../battle.js'), AR = require('../arenas.js'), CL = require('../cardlocke.js'), ST = require('../skilltree.js'), { karte, TY } = require('./skills-pruefen.js'), assert = require('assert');
const A = AR.ARENAS.weg, N = +process.env.N || 300;
assert(A && !Object.keys(AR.ARENAS).includes('weg'), 'nie ausgelost, nicht im Free for all');
for (const [x, y] of [...A.spots.flat(), ...A.obst.map(o => [o.x, o.y])]) assert(AR.inShape(A.feet, x, y), 'auf dem Weg: ' + x + ',' + y);
const run = stage => ({ ...CL.newRun('normal'), stage, wins: stage - 1 });
{ const L = CL.wegTeam(run(200), [], ST.rng(1)); assert.equal(L.length, 3); assert.equal(new Set(L.map(e => e.id)).size, 3); for (const e of L) { assert.equal(e.hpMul, 2); assert.equal(e.level, CL.curve(200).lvl); assert(CL.MOGEL.some(c => c.id === e.id)); }
  const eigen = { ...CL.MOGEL[0], id: 'x-1' }, L2 = CL.wegTeam(run(200), [eigen, { id: 'y-1', name: 'Pikachu', en: 'Pikachu' }], ST.rng(1)); assert.equal(L2[0].id, 'x-1', 'Karten der Sets zuerst'); assert(!L2.some(e => e.id === 'y-1')); }
const foes = (s, hpMul = 2) => CL.wegTeam(run(200), [], ST.rng(s)).map((e, i) => ({ ...CL.MOGEL.find(c => c.id === e.id), id: 'e' + i, cid: e.id, team: 'e', level: e.level, hpMul }));
{ const kp = m => new B.Sim(foes(1, m), ST.rng(1), { teams: true, arena: 'weg', wx: null, off: [] }).slots.filter(Boolean); const a = kp(1), b = kp(2); b.forEach((f, i) => assert(Math.abs(f.maxHp / a[i].maxHp - 2) < 0.01, '100 % mehr KP')); const X = b.map(f => f.x).sort((p, q) => p - q); assert.deepEqual(X, [68, 108, 148]); assert(b.every(f => f.y === 150), 'stehen genau in einer Reihe quer über den Weg'); }
for (const hpMul of [1, 2]) { let p = 0, T = 0, zeit = 0, aus = 0; for (let s = 0; s < N; s++) { const R = ST.rng(s + 5), own = Array.from({ length: 3 }, (_, i) => karte(Math.floor(R() * TY.length), 'p', { id: 'p' + i, level: CL.curve(200).lvl })), q = new B.Sim([...own, ...foes(s, hpMul)], ST.rng(s), { teams: true, arena: 'weg', wx: null, off: [], limit: CL.FIGHT_MAX });
    while (!q.done && q.t < 90) { q.step(1 / 30); q.events.length = 0; for (const f of q.alive()) if (!AR.inShape(AR.growShape(A.feet, 4), f.x, f.y)) aus++; } assert(q.done, 'Kampf endet'); if (q.winTeam === 'p') p++; if (q.timeUp) zeit++; T += q.t; }
  assert(!aus, 'niemand verlässt den Weg: ' + aus); console.log('KP x' + hpMul + ': ' + (p / N * 100).toFixed(0) + ' % Siege, ' + (T / N).toFixed(1) + ' s im Mittel, Zeit um ' + (zeit / N * 100).toFixed(1) + ' %'); }
console.log('Zugewachsener Weg: alles in Ordnung');
