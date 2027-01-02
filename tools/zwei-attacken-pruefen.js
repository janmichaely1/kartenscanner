// Prüft: In Johto hat die Hälfte der Pokémon von Rivalen, Arenaleitern und Champions zwei Attacken, ab Hoenn alle (Top 4 immer), in Kanto ist alles wie vorher: node tools/zwei-attacken-pruefen.js [karten.json]
// karten.json = Karten der Sets ({ Mischung: { ID: Werte } }), sonst erfundene
const assert = require('assert'), fs = require('fs'), CL = require('../cardlocke.js'), B = require('../battle.js'), ST = require('../skilltree.js');
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Colorless', 'Dragon', 'Fairy'], NAM = ['Vulpix', 'Magikarp', 'Mew', 'Arceus', 'Jigglypuff', 'Snorlax', 'Miltank', 'Torkoal', 'Gastly', 'Squirtle', 'Dialga'];
const E = {}; for (let i = 0; i < 330; i++) { const n = NAM[Math.floor(i / 11) % 11]; E['k' + i] = { id: 'k' + i, name: n, en: n, type: T[i % 11], hp: 60 + i % 90, dmg: 30 + i * 7 % 90, retreat: i % 4, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false }; }
const K = process.argv[2] ? Object.values(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) : [E];
const GEG = [...Object.keys(CL.GYMS).map(type => ({ type, n: 5 })), ...Object.keys(CL.GYMS2).map(who => ({ type: CL.GYMS2[who].type, who, n: 5 })), ...Object.keys(CL.TOP4).map(top => ({ top, n: 5 })), ...Object.keys(CL.CHAMPS).map(champ => ({ champ, n: CL.CHAMPS[champ].n })), ...Object.keys(CL.RIVAL_TALK).filter(k => CL.ELITE_RIVALS[k] || CL.TRAINERS[k] && CL.TRAINERS[k].rival !== false)];
let eigen = 0, halb = 0, n = 0, mew = 0, kanto1 = 0;
K.forEach((P0, k) => {
  const P = CL.markEvo(Object.fromEntries(Object.entries(P0).map(([i, c]) => [i, B.sarFix(c)]))), R = CL.rank(P);
  for (const region of [1, 2, 3]) for (const g of GEG) for (let s = 0; s < 3; s++) {
    const rnd = ST.rng(k * 999 + region * 99 + s + 1), r = { ...CL.newRun('nuzlocke'), stage: 150 + region * 100, wins: 200, champs: ['cynthia', 'troy'].slice(0, region - 1), team: [{ id: 'x', level: 1 }] };
    if (region > 1) Object.assign(r, { region, regAb: 200, regLv: 23 });
    let tr = g, team; if (typeof g === 'string') team = CL.rivalTeam(r, R, g, rnd); else { r.gym = { ...g, pick: [] }; tr = CL.foeTrainer(r); team = CL.gymTeam(r, R, rnd); }
    const C = Object.fromEntries([...R, ...CL.champCards(r), ...CL.trainerCards(tr)].map(c => [c.id, c]));
    let zwei = 0, mews = 0; team.forEach((e, i) => {
      const c = C[e.id], f = B.makeFighter({ ...c, ...CL.trainerMods({ trainer: tr, team }, B.mitTafel(c, e.item), i), mew: CL.isMew(c), pick: r.atk && r.atk[e.id], team: 'e', level: e.level, moves: e.moves || null, item: e.item || null }), was = `Region ${region} ${JSON.stringify(g)} ${c.en}`;
      if (region < 2) { kanto1 += f.moves.length < 2; return; } n++;
      if (CL.isMew(c)) { mew++; mews++; assert.equal(f.moves[0].def.n, 'Metronom', was); return; }
      zwei += f.moves.length > 1; if (region > 2 || g.top) assert.equal(f.moves.length, 2, was); if (f.moves.length > 1) assert.notEqual(f.moves[0].def.n, f.moves[1].def.n, was + ' zweimal ' + f.moves[0].def.n);
    });
    if (region === 2 && !g.top) { const soll = Math.min(Math.ceil(team.length / 2), team.length - mews); eigen = team.filter(e => B.isArceus(C[e.id]) || C[e.id].duo || tr === 'henri').length; assert(zwei === soll || zwei === eigen && eigen > soll, `Johto ${JSON.stringify(g)}: ${zwei} von ${team.length} mit zwei Attacken`); halb++; }
  }
});
assert(kanto1 > 0, 'in Kanto weiter auch Pokémon mit einer Attacke');
console.log(n + ' Pokémon ab Johto geprüft, ' + halb + ' Teams in Johto mit genau der Hälfte, ab Hoenn alle mit zwei Attacken (' + mew + ' Mew mit Metronom). Kanto: ' + kanto1 + ' mit einer.');
