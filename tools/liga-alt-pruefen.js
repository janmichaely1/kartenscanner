// Prüft die mildere Liga bei älteren Sets und die Fähigkeiten von Kahili, Melanie und Astor (v721): node tools/liga-alt-pruefen.js
const assert = require('assert'), B = require('../battle.js'), CL = require('../cardlocke.js'), ST = require('../skilltree.js');
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Colorless', 'Dragon', 'Fairy'], NAM = ['Vulpix', 'Squirtle', 'Oddish', 'Pikachu', 'Abra', 'Machop', 'Zubat', 'Aron', 'Pidgey', 'Bagon', 'Clefairy', 'Rattata', 'Ekans', 'Paras', 'Meowth'];
const sets = (...ids) => CL.rank(Object.fromEntries(ids.flatMap(s => Array.from({ length: 110 }, (_, i) => ({ id: s + '-' + (i + 1), name: NAM[i % 15], en: NAM[i % 15], type: T[i % 11], hp: 60 + i, dmg: 30 + i, retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false }))).map(c => [c.id, c])));
const LIGA = [[{ type: 'Fire', n: 4 }, 0], [{ top: 'kahili', n: 5 }, 1], [{ champ: 'cynthia', n: 6 }, 2]];
for (const [s, jahr, soll] of [['base1', 1999, [0.9, 0.8, 0.7]], ['bw7', 2012, [0.9, 0.8, 0.7]], ['bw8', 2013, [1, 0.95, 0.9]], ['xy12', 2016, [1, 0.95, 0.9]], ['sm1', 2017, [1, 1, 1]], ['sv08', 2024, [1, 1, 1]], ['neu9', new Date().getFullYear(), [1, 1, 1]]]) {
  const R = sets(s); assert.equal(CL.setJahr(R), jahr, s);
  for (const [g, i] of LIGA) { const r = { ...CL.newRun('nuzlocke'), stage: 200, champs: [] }; r.gym = { ...g, pick: [] }; const L = CL.gymTeam(r, R, ST.rng(3)); assert(L.length && L.every(e => (e.hpMul || 1) === soll[i] && (e.dmgMul || 1) === soll[i]), s + ' ' + JSON.stringify(g)); }
  const r = { ...CL.newRun('nuzlocke'), stage: 60 }; assert(CL.enemies(r, R, ST.rng(3)).every(e => !e.hpMul && !e.dmgMul), 'normale Gegner bleiben gleich');
}
assert.equal(CL.setJahr([]), new Date().getFullYear());
const mk = (id, team, x) => ({ id, name: 'Rattata', en: 'Rattata', type: 'Colorless', hp: 400, dmg: 60, rarity: 'Rare', level: 5, retreat: 1, weak: [], resist: [], team, ...x });
const spiel = (a, b, seed, f) => { const s = new B.Sim([mk('a', 'p', a), mk('b', 'e', b)], ST.rng(seed), { teams: true, limit: 60 }); while (!s.done && s.t < 60) { s.step(0.05); f(s); s.events.length = 0; } return s; };
// Kahili: 1., 3., 5. Attacke ist ein Abschlag
{ let ab = 0, casts = 0, weg = 0; for (let k = 1; k <= 8; k++) { const s = spiel(CL.trainerMods({ trainer: 'kahili' }, {}, 0), {}, k, s => { for (const e of s.events) { if (e.e === 'abschlag') { ab++; assert.equal(e.a.team, 'p'); assert.equal(e.a.castN % 2, 1); } if (e.e === 'fling') weg++; } }); casts += Math.ceil(s.slots.concat(s.ko).find(f => f && f.team === 'p').castN / 2); } assert(ab > 0 && weg > 0 && ab === casts, 'Abschläge ' + ab + ' von ' + casts); }
// Melanie: 50 % mehr Schaden gegen Pokémon mit mehr KP, sonst nichts
{ const h = (hpB, x) => { const s = new B.Sim([mk('a', 'p', x), mk('b', 'e', { hp: hpB })], () => 0.5, { teams: true }), [a, b] = ['p', 'e'].map(t => s.alive().find(f => f.team === t)), v = b.hp; s.hitUnit(a, b, 100, { k: 'normal', tier: 1, arch: 'melee' }, {}); return v - b.hp; }, M = CL.trainerMods({ trainer: 'melanie' }, {}, 0); assert(Math.abs(h(800, M) / h(800, {}) - 1.5) < 0.02); assert.equal(h(200, M), h(200, {})); }
// Astor: Gift hält 1 s länger und verlangsamt so lange. Janina behält den doppelten Giftschaden
{ const g = x => { const s = new B.Sim([mk('a', 'p', x), mk('b', 'e', {})], () => 0.5, { teams: true }), [a, b] = ['p', 'e'].map(t => s.alive().find(f => f.team === t)); s.addPoison(a, b); return [b.st.poison.until - s.t, (b.st.slow || 0) - s.t]; }, n = g({}), a = g(CL.trainerMods({ trainer: CL.GYMS.Darkness.tr }, {}, 0)); assert(Math.abs(a[0] - n[0] - 1) < 1e-9 && Math.abs(a[1] - a[0]) < 1e-9 && n[1] <= 0); assert.equal(CL.trainerMods({ trainer: 'janina' }, {}, 0).poisonMul, 2); }
console.log('Alles richtig');
