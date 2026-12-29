// Prüft die Items der Gegner (v643): node tools/gegner-items-pruefen.js
// Stärke messen: node tools/gegner-items-pruefen.js messen [Kämpfe] [karten.json] [Art]: Siege gegen dieselben Teams mit 0 bis 6 Items. karten.json = Karten der Sets ({ID: Werte}), sonst erfundene. Art = nur eine Gruppe, zum Beispiel Champion
const assert = require('assert'), fs = require('fs'), CL = require('../cardlocke.js'), B = require('../battle.js'), ST = require('../skilltree.js');
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Colorless', 'Dragon', 'Fairy'], NAM = [['Vulpix', 'Charmander', 'Ponyta', 'Growlithe', 'Magmar', 'Torkoal'], ['Squirtle', 'Psyduck', 'Seel', 'Horsea', 'Staryu', 'Lapras'], ['Oddish', 'Bulbasaur', 'Tangela', 'Paras', 'Hoppip', 'Sunkern'], ['Voltorb', 'Pikachu', 'Magnemite', 'Mareep', 'Electabuzz', 'Shinx'], ['Abra', 'Gastly', 'Drowzee', 'Mew', 'Jynx', 'Ralts'], ['Machop', 'Geodude', 'Mankey', 'Onix', 'Cubone', 'Hitmonlee'], ['Murkrow', 'Umbreon', 'Houndour', 'Sneasel', 'Ekans', 'Zubat'], ['Aron', 'Steelix', 'Skarmory', 'Beldum', 'Klink', 'Honedge'], ['Pidgey', 'Meowth', 'Eevee', 'Snorlax', 'Arceus', 'Rattata'], ['Dratini', 'Bagon', 'Gible', 'Axew', 'Goomy', 'Jangmo-o'], ['Clefairy', 'Togepi', 'Snubbull', 'Flabebe', 'Spritzee', 'Swirlix']];
const P = {}; for (let i = 0; i < 330; i++) { const t = i % 11, n = NAM[t][Math.floor(i / 11) % 6]; P['k' + i] = { id: 'k' + i, name: n, en: n + (i % 7 === 3 ? ' ex' : ''), type: T[t], hp: 60 + i % 90, dmg: 30 + i * 7 % 90, retreat: i % 4, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: i % 7 === 3 }; }
P.evo = { ...P.k0, id: 'evo', name: 'Vulnona', en: 'Ninetales', stage: 'Stage1', evolveFrom: 'Vulpix' };
const echt = process.argv[2] === 'messen' && process.argv[4] ? JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) : P, R = CL.rank(CL.markEvo(echt)), CH = Object.keys(CL.CHAMPS);
const lauf = (n, stage = 200) => ({ ...CL.newRun('nuzlocke'), stage, wins: stage - 1, champs: Array.from({ length: n }, (_, i) => CH[i % CH.length]) });
const LIGA = [...Object.keys(CL.TOP4).map(k => ({ top: k, n: 5 })), ...CH.map(k => ({ champ: k, n: CL.CHAMPS[k].n })), ...Object.keys(CL.GYMS2).map(k => ({ type: CL.GYMS2[k].type, who: k, n: 5 })), ...T.slice(0, 8).map(type => ({ type, n: 4 }))];
const RIV = [...Object.keys(CL.RIVAL_TALK)].filter(k => CL.ELITE_RIVALS[k] || CL.TRAINERS[k] && CL.TRAINERS[k].rival !== false);
const mk = (e, i, tr, team, r, cards) => { const c = cards[e.id], md = CL.trainerMods({ trainer: tr, team }, c, i); return { ...c, id: 'e' + i, cid: e.id, mew: CL.isMew(c), pick: r.atk && r.atk[e.id], ...md, team: 'e', level: e.level, shiny: !!e.shiny, animatic: !!e.animatic, moves: e.moves || null, style: e.style, item: e.item || null, berry: e.berry || null }; };

if (process.argv[2] === 'messen') {
  const N = +process.argv[3] || 600, w = {};
  for (const [art, stark, L] of [['Arenaleiter', 0.75, LIGA.filter(g => g.type)], ['Top 4', 0.9, LIGA.filter(g => g.top)], ['Champion', 0.9, LIGA.filter(g => g.champ)], ['Rivale', 0.6, RIV.filter(k => !CL.ELITE_RIVALS[k])], ['Elite-Rivale', 0.75, Object.keys(CL.ELITE_RIVALS)]]) { // stark: eigenes Level gegenüber dem Gegner, so gewählt, dass es ohne Items knapp ist
    if (process.argv[5] && process.argv[5] !== art) continue;
    const q = Array(7).fill(0);
    for (let s = 0; s < N; s++) for (let n = 0; n <= 6; n++) { // gleiche Teams und gleicher Kampf, nur die Zahl der Items ändert sich
      const g = L[s % L.length], r = lauf(n, 220), rnd = ST.rng(s * 17 + 3); r.team = [{ id: 'x', level: 1 }]; let tr = g, team;
      if (typeof g === 'string') team = CL.rivalTeam(r, R, g, rnd); else { r.gym = { ...g, pick: [] }; tr = CL.foeTrainer(r); team = CL.gymTeam(r, R, rnd); }
      const cards = { ...echt, ...Object.fromEntries([...CL.champCards(r), ...(typeof g === 'string' ? CL.trainerCards(g) : [])].map(c => [c.id, c])) }, lv = Math.round(Math.max(...team.map(e => e.level)) * stark), o = ST.rng(s * 31 + 5);
      const oben = R.slice(Math.floor(R.length * 0.7)), own = team.map((_, i) => { const c = oben[Math.floor(o() * oben.length)]; return { ...c, id: 'p' + i, cid: c.id, mew: CL.isMew(c), team: 'p', level: lv, item: ['claw', 'leftovers', 'plate', 'armor', 'quickclaw', 'lifeorb'][i], moves: [null, CL.animaticMove(c, o, r)] }; });
      q[n] += B.simulate([...own, ...team.map((e, i) => mk(e, i, tr, team, r, cards))], ST.rng(s + 1), { teams: true, limit: CL.FIGHT_MAX }).winTeam === 'p';
    }
    console.log(art.padEnd(13) + 'Siege des Spielers bei 0 bis 6 besiegten Champions: ' + q.map(x => (x / N * 100).toFixed(0) + ' %').join(' · '));
  }
  process.exit(0);
}
let n = 0; const art = new Set(), nie = new Set(['luckyegg', 'stretcher', 'heart']);
const pruef = (r, team, tr, was) => {
  const soll = Math.min(CL.foeItemN(r), team.length), it = team.map(e => e.item).filter(Boolean), cards = { ...P, ...Object.fromEntries([...CL.champCards(r), ...CL.trainerCards(tr)].map(c => [c.id, c])) }; n++;
  assert.equal(it.length, soll, was + ': ' + it.length + ' statt ' + soll + ' Items'); assert.equal(new Set(it).size, it.length, was + ': Item doppelt');
  team.forEach((e, i) => { if (!e.item) return; const c = { ...mk(e, i, tr, team, r, cards) }, f = B.makeFighter(c); art.add(e.item); assert(CL.ITEMS[e.item] && !CL.ITEMS[e.item].berry && !nie.has(e.item), was + ': ' + e.item); assert(CL.foeItemOk(e.item, f, team.length), was + ': ' + e.item + ' bringt nichts'); if (e.item === 'choice') assert.equal(B.makeFighter({ ...c, item: null }).moves.length, 1, 'Wahlband nähme eine Attacke weg'); });
};
for (let c = 0; c <= 8; c++) for (let s = 0; s < 12; s++) {
  const rnd = ST.rng(c * 100 + s + 1);
  for (const g of LIGA) { const r = lauf(c); r.gym = { ...g, pick: [] }; const team = CL.gymTeam(r, R, rnd); pruef(r, team, CL.foeTrainer(r), JSON.stringify(g)); assert.equal(CL.gymTeam(r, R, rnd), team, 'Team steht fest'); assert.deepEqual(CL.enemies(r, R, rnd), team, 'genau so im Kampf'); }
  for (const tr of RIV) { const r = lauf(c); r.team = [{ id: 'k1', level: 9 }]; pruef(r, CL.rivalTeam(r, R, tr, rnd), tr, 'Rivale ' + tr); }
  // Normale Gegner, Elite-Gegner und Team Rocket nie (Jan)
  for (const x of [{}, { elite: true }]) assert(CL.enemies({ ...lauf(c), ...x }, R, rnd).every(e => !e.item)); assert(CL.rocketTeam(lauf(c), R, rnd).every(e => !e.item));
}
assert.equal(CL.foeItemN({}), 0); assert.equal(CL.foeItemN(lauf(9)), 6);
// Ohne besiegten Champion wird nichts zusätzlich gewürfelt: Teams wie vorher
{ let z = 0; const a = ST.rng(5), r = lauf(0); r.gym = { champ: 'cynthia', n: 6, pick: [] }; CL.gymTeam(r, R, () => (z++, a())); let y = 0; const b = ST.rng(5), q = lauf(2); q.gym = { champ: 'cynthia', n: 6, pick: [] }; CL.gymTeam(q, R, () => (y++, b())); assert(y > z); assert.deepEqual(r.gym.team.map(e => e.id), q.gym.team.map(e => e.id)); }
// Champion besiegt: Nuzlocke geht weiter und zählt ihn
{ const r = lauf(0); r.team = [{ id: 'k1', level: 9 }]; r.badges = Object.keys(CL.GYMS).slice(0, 8); r.top4 = { who: Object.keys(CL.TOP4).slice(0, 4), won: 4 }; r.gym = { champ: 'cynthia', n: 6, pick: ['k1'] }; CL.afterWin(r, { ko: [] }, () => 0.99); assert.equal(CL.foeItemN(r), 1); }
console.log(n + ' Teams geprüft, ' + art.size + ' verschiedene Items: ' + [...art].map(k => CL.ITEMS[k].n).join(', '));
