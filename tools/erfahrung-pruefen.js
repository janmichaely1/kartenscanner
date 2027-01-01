// Benötigte Erfahrung je Level: node tools/erfahrung-pruefen.js
const assert = require('assert'), CL = require('../cardlocke.js');
const n = l => CL.kosNeeded(l);
assert.deepEqual([1, 2, 3, 4, 9, 10, 11, 19, 20, 29, 30].map(n), [4, 5, 6, 7, 12, 14, 15, 23, 25, 34, 36]);
for (let l = 2; l <= 300; l++) {
  assert.equal(n(l) - n(l - 1), l % 10 ? 1 : 2, 'Level ' + l);
  const alt = s => 2 + Math.ceil((4 + l) * (s ? 0.8 : 1) - 1e-9); // Abstand schillernder Pokémon wie vorher
  assert.equal(n(l) - CL.kosNeeded(l, true), alt(false) - alt(true), 'schillernd, Level ' + l);
  assert(CL.kosNeeded(l, true) >= CL.kosNeeded(l - 1, true));
}
// Laufender Run: Level bleibt, mehr Erfahrung als jetzt nötig wird beim nächsten Sieg zum Level
const r = CL.newRun('normal', 'volkner'); r.start = null; r.phase = 'fight'; r.team = [{ id: 'a', level: 1, kp: 6, moves: [null] }, { id: 'b', level: 50, kp: 55, moves: [null] }];
CL.afterWin(r, { ko: [], kills: {} }, () => 0.5);
assert.deepEqual(r.team.map(m => [m.level, m.kp]), [[2, 2], [50, 55]]);
console.log('Erfahrung: alles in Ordnung');
