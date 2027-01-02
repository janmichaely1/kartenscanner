// Prüft die Zahl der Gegner: höchstens 5 bis Hoenn, erst ab der vierten Region (Sinnoh) 6, nie mehr.  Aufruf: node tools/gegnerzahl-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js'), R = Math.random, T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Fairy', 'Colorless'];
const P = Object.fromEntries(Array.from({ length: 330 }, (_, i) => ['k' + i, { id: 'k' + i, name: 'Testmon' + i, en: 'Testmon' + i, type: T[i % 11], hp: 50 + i, dmg: 20 + i % 150, stage: 'Basic', weak: [], resist: [], retreat: 1 + i % 3 }])), RK = CL.rank(P);
const lauf = (stage, region, x) => ({ ...CL.newRun('nuzlocke'), start: null, stage, wins: stage - 1, phase: 'fight', event: null, team: Array.from({ length: 5 }, (_, i) => ({ id: 'k' + i, level: 30, moves: [null] })), bank: [1, 2, 3].map(i => ({ id: 'k' + (9 + i), level: 30, moves: [null] })), ...(region > 1 ? { region, regAb: 200, regLv: 20 } : {}), ...x });
const max = r => r.region > 3 ? 6 : 5;
for (const mode of ['nuzlocke', 'normal']) for (const s of [1, 2, 4, 6, 8, 9, 50, 99, 100, 200, 399, 900]) assert.equal(CL.curve(s, lauf(s, 1, { mode })).n, Math.min(5, Math.ceil(s / 2)), mode + ' ' + s); // langsamer Aufbau wie bisher
for (const [s, g] of [[150, 1], [250, 2], [350, 2], [450, 3], [700, 3], [600, 4], [950, 4], [1200, 5]]) {
  const r = lauf(s, g), m = max(r); assert.equal(CL.curve(s, r).n, m); assert.equal(CL.enemies(r, RK, R).length, m, 'normale Gegner');
  const n = new Set(Array.from({ length: 400 }, () => CL.gymSize(r, R))); assert.deepEqual([...n].sort(), [2, 3, 4, 5, 6].slice(0, m - 1), 'Arenaleiter');
  for (const t in CL.TRAINERS) { const L = CL.rivalTeam(r, RK, t, R); assert(L.length <= m, t + ' ' + L.length); if (!['duo', 'christoph', 'henri'].includes(t)) assert.equal(L.length, m, t); }
  for (const t in CL.ELITE_RIVALS) { const L = CL.rivalTeam(r, RK, t, R); assert(L.length <= m, t); if (t === 'natural') assert.equal(L.length, m, 'N'); }
}
console.log('Gegnerzahl: alles in Ordnung');
