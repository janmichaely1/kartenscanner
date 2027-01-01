// Prüft die Obergrenze für Pokémon von Arenaleitern (v872): node tools/arenaleiter-grenze-pruefen.js
const assert = require('assert'), CL = require('../cardlocke.js'), ST = require('../skilltree.js');
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Colorless', 'Fairy'], NAM = ['Vulpix', 'Squirtle', 'Oddish', 'Pikachu', 'Abra', 'Machop', 'Zubat', 'Aron', 'Pidgey', 'Clefairy'];
const k = (id, type, en, i, x) => ({ id, name: en, en, type, hp: 50 + i, dmg: 20 + i, retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false, ...x });
const pool = (...m) => { const P = {}; for (let i = 0; i < 200; i++) P['k' + i] = k('k' + i, T[i % 10], NAM[i % 10], i); m.forEach((c, i) => P['m' + i] = k('m' + i, ...c)); return CL.markEvo(P); };
const kampf = (g, P, stage, s, x = {}) => { const r = { ...CL.newRun('nuzlocke'), stage, ...x }; r.gym = { pick: [], ...g }; const R = CL.rank(P), C = Object.fromEntries([...CL.champCards(r), ...R].map(c => [c.id, c])), t = CL.gymTeam(r, R, ST.rng(s)); return { r, t, top: CL.gymGrenze(r, R), c: t.map(e => C[e.id]) }; };
const stark = ['Dragon', 'Rayquaza', 400], dr = i => ['Dragon', 'Bagon', i], alt = i => ['Colorless', 'Altaria', i];
// Kein Leiter bringt etwas Stärkeres als die Grenze, auf keiner Stufe; Drachen mit 3 zu starken Karten ebenso
{ const P = pool(stark, stark, stark, dr(5), dr(8), alt(6), alt(9));
  for (const w of [...Object.keys(CL.GYMS), ...Object.keys(CL.GYMS2)]) for (const stage of [1, 5, 15, 30, 60, 100]) for (let s = 1; s <= 15; s++) { const G = CL.GYMS2[w], { r, t, top, c } = kampf({ type: G ? G.type : w, ...(G ? { who: w } : {}), n: 2 + s % 5 }, P, stage, s);
    assert(t.length >= 1 && t.length === r.gym.n, w); t.forEach((e, i) => assert(CL.power(c[i]) * (e.hpMul || 1) * (e.hpMul ? e.dmgMul : 1) <= top * (1 + 1e-9), w + ' Stufe ' + stage + ' ' + c[i].en)); if (G) G.pair.forEach(f => assert(c.some(f), w + ' ohne festes Pokémon')); } }
// Zu wenige passende Drachen: erst Drachen, dann Pokémon, die in den Spielen Drachen sind, dann weniger. Auch die Wahl des Spielers wird kürzer
{ const P = pool(stark, stark, stark, dr(5), alt(6));
  for (let s = 1; s <= 30; s++) { const { r, c } = kampf({ type: 'Dragon', n: 4, pick: ['a', 'b', 'c', 'd'] }, P, 20, s); assert.deepEqual(c.map(x => x.en).sort(), ['Altaria', 'Bagon']); assert.equal(r.gym.n, 2); assert.equal(r.gym.pick.length, 2); }
  const Q = pool(dr(5), dr(7), dr(9), dr(11), alt(6)); for (let s = 1; s <= 30; s++) { const { c } = kampf({ type: 'Dragon', n: 4 }, Q, 20, s); assert(c.length === 4 && c.every(x => x.type === 'Dragon')); } }
// Super Art Rares zählen mit ihrem Bonus
{ const P = pool(dr(5), dr(7), ['Dragon', 'Bagon', 5, { stars: 2, rarEn: 'Special illustration rare' }]), R = CL.rank(P), sar = R.find(c => c.stars), r = { ...CL.newRun('nuzlocke'), stage: 2 }; assert(sar.power <= CL.gymGrenze(r, R) && CL.power(sar) > CL.gymGrenze(r, R), 'Beispiel passt'); for (let s = 1; s <= 30; s++) assert(kampf({ type: 'Dragon', n: 3 }, P, 2, s).c.every(x => !x.stars)); }
// Ganz ohne passende Pokémon kommt der Leiter erst später. Später, wenn die Grenze höher liegt, kommt er
{ const P = pool(['Dragon', 'Rayquaza', 90], ['Dragon', 'Rayquaza', 92], ['Dragon', 'Rayquaza', 94]), R = CL.rank(P), da = stage => { let n = 0; for (let s = 1; s <= 400; s++) { const r = { ...CL.newRun('nuzlocke'), stage }; CL.chooseGym(r, R, ST.rng(s)); n += r.gym.type === 'Dragon'; } return n; }; assert.equal(da(5), 0); assert(da(120) > 15);
  const { t, c, top } = kampf({ type: 'Dragon', n: 4 }, P, 5, 1); assert(t.length === 1 && c[0].en === 'Rayquaza' && Math.abs(CL.power(c[0]) * t[0].hpMul ** 2 / top - 1) < 1e-6, 'gibt es keinen anderen Leiter: eins, auf die Grenze gedrückt'); }
console.log('Alles richtig');
