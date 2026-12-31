// Prüft Team Rockets Superball: 60 % Chance je Sieg gegen einen Trainer, eins seiner Pokémon mitzunehmen. Aufruf: node tools/superball-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js'), R = ['a', 'x', 'y', 'z'].map(id => ({ id }));
const lauf = x => ({ ...CL.newRun('nuzlocke'), stage: 40, wins: 39, phase: 'fight', team: [{ id: 'a', level: 5 }], bank: [], boosts: [{ k: 'rball' }], rocket: { team: [{ id: 'x', level: 7 }, { id: 'y', level: 8 }, { id: 'a', level: 9 }] }, ...x });
const fest = p => { let n = 0; return () => n++ ? 0 : p; }; // erste Zahl: Chance, zweite: welches Pokémon
assert.equal(CL.SNATCH_P, 0.6); assert(CL.snatch(lauf(), R, fest(0.599))); { const r = lauf(); assert.equal(CL.snatch(r, R, fest(0.6)), null); assert(!r.snatch, 'keine Beute'); }
assert.equal(CL.snatch(lauf({ boosts: [] }), R, () => 0), null, 'nur mit Superball');
const N = 40000, z = { x: 0, y: 0 }; for (let i = 0; i < N; i++) { const q = CL.snatch(lauf(), R, Math.random); if (q) z[q.leg.id]++; }
const p = (z.x + z.y) / N; console.log('Beute nach ' + (p * 100).toFixed(1) + ' % der Siege'); assert(Math.abs(p - 0.6) < 0.015); assert(Math.abs(z.x / (z.x + z.y) - 0.5) < 0.02, 'gleich verteilt');
assert(/Chance/.test(CL.BOOSTS.rball.d) && !/%/.test(CL.BOOSTS.rball.d), 'Chance ohne Prozentangabe (Jan)'); console.log('Alles richtig');
