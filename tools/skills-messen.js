// Misst die Stärke besonderer Skills: 5 gegen 5, zwei von fünf eigenen Pokémon tragen den Skill (und seine Attacke). node tools/skills-messen.js [Kämpfe] [Skill …]
const B = require('../battle.js'), SK = require('../skills.js'), ST = require('../skilltree.js'), { karte, TY, NAMEN } = require('./skills-pruefen.js');
const N = +process.argv[2] || 600, K = process.argv.slice(3), A = ['classic', ...Object.keys(B.ARENAS).filter(k => k !== 'classic').slice(0, 5)];
const POOL = { Fire: ['Vulpix', 'Growlithe', 'Ponyta'], Water: ['Squirtle', 'Poliwag', 'Staryu'], Grass: ['Bulbasaur', 'Oddish', 'Tangela'], Lightning: ['Pikachu', 'Voltorb', 'Magnemite'], Psychic: ['Abra', 'Drowzee', 'Jynx'], Fighting: ['Machop', 'Mankey', 'Geodude'], Darkness: ['Umbreon', 'Murkrow', 'Sneasel'], Metal: ['Steelix', 'Skarmory', 'Aron'], Dragon: ['Dratini', 'Bagon', 'Gible'], Colorless: ['Pidgey', 'Rattata', 'Meowth'], Fairy: ['Clefairy', 'Snubbull', 'Togepi'] };
for (const k of K.length ? K : ['Fe', 'Wf', 'Wg', 'Pe', 'Pf', 'Ye', 'Ke', 'Kf', 'De', 'Me', 'Cf']) {
  const L = SK.LIST[k], at = L.at ? L.at.split(', ')[0] : { Wf: 'Schneesturm', Ye: 'Gedankenheilung' }[k], mv = at && B.moveNamed(at), w = [0, 0]; let T = 0;
  for (let s = 0; s < N; s++) for (const mit of [0, 1]) {
    const R = ST.rng(s * 17 + 3), x = (t, i, tm, o) => { const P = POOL[t], n = P[Math.floor(R() * 3)]; return karte(TY.indexOf(t), tm, { id: tm + i, name: n, en: n, pick: R() < 0.5 ? 1 : 0, ...o }); };
    const C = Array.from({ length: 10 }, (_, i) => { const c = i < 2, t = c ? L.t : TY[Math.floor(R() * 11)]; return x(t, i, i < 5 ? 'p' : 'e', c ? { moves: mv ? [mv] : undefined, sk: { S1: 1, ...(mit ? { [k]: 1 } : {}) } } : {}); });
    const q = B.simulate(C, ST.rng(s + 1), { teams: true, arena: A[s % A.length], limit: 60 }); w[mit] += q.winTeam === 'p' ? 1 : 0; T += q.t;
  }
  console.log(k, L.t.padEnd(9), (w[0] / N * 100).toFixed(0) + ' → ' + (w[1] / N * 100).toFixed(0) + ' %', '(' + (T / N / 2).toFixed(0) + ' s)', L.d);
}
