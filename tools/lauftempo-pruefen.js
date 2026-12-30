// Prüft: KP-Zuschlag nach Rückzug (5 je Punkt auf den Basiswert) und dass das Lauftempo nur am Rückzug der Karte hängt, nicht an Attacke, Typ, Schillern oder Items mit Abklingzeit: node tools/lauftempo-pruefen.js
const B = require('../battle.js'), ST = require('../skilltree.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } };
const TY = { fire: 'Fire', water: 'Water', ice: 'Water', grass: 'Grass', electric: 'Lightning', psychic: 'Psychic', fighting: 'Fighting', dark: 'Darkness', metal: 'Metal', dragon: 'Dragon', normal: 'Colorless', fairy: 'Fairy' };
const tempo = (k, m, o) => {
  const c = (id, team, x) => ({ id, name: 'Testmon', en: 'Testmon', type: TY[k], hp: 120, dmg: 60, level: 10, retreat: 2, weak: [], resist: [], team, moves: m ? [m] : null, ...x });
  const s = new B.Sim([c('a', 'p', o), c('b', 'e')], ST.rng(4), { teams: true, sides: true, arena: 'classic' });
  for (let i = 0; i < 100 && s.alive().length < 2; i++) s.step(0.05);
  return s.slots.find(f => f && f.team === 'p').mspd;
};
const soll = [0, 1, 2, 3, 4].map(r => tempo('fire', null, { retreat: r }));
[25, 22.5, 20, 17.5, 15].forEach((x, r) => ok(soll[r] === x, 'Rückzug ' + r + ': ' + soll[r]));
const alle = [...Object.entries(B.ATTACKS).flatMap(([k, l]) => l.flatMap((_, i) => [0, 1, 2].map(v => ({ k, tier: i + 1, v })))), ...Object.entries(B.SIG).map(([v, d]) => ({ k: d.k || 'normal', tier: d.tier || 3, v }))].filter(m => B.atk(m.k, m.tier, m.v));
for (const m of alle) for (const r of [0, 2, 4]) ok(Math.abs(tempo(m.k, m, { retreat: r }) - soll[r]) < 1e-9, B.atk(m.k, m.tier, m.v).n + ' bei Rückzug ' + r);
for (const o of [{ shiny: true }, { item: 'quickclaw' }, { elite: true }, { cdTrain: 0.75 }, { cdTeam: 0.8 }, { pika: true }, { duo: true }]) ok(Math.abs(tempo('fire', null, o) - soll[2]) < 1e-9, JSON.stringify(o));
const kp = (r, o) => B.makeFighter({ id: 'a', name: 'Testmon', en: 'Testmon', type: 'Fire', hp: 100, dmg: 60, level: 1, retreat: r, weak: [], resist: [], ...o }).maxHp;
[0, 1, 2, 3, 4].forEach(r => { ok(kp(r) === 100 + 5 * r, 'KP bei Rückzug ' + r + ': ' + kp(r)); ok(kp(r, { hpMul: 2 }) === 200 + 10 * r, 'KP mal 2 bei Rückzug ' + r); ok(kp(r, { level: 11 }) === Math.round((100 + 5 * r) * (1 + 10 * B.LEVEL_BONUS)), 'KP mit Level bei Rückzug ' + r); });
console.log(n + ' Prüfungen, ' + bad + ' Fehler. Tempo bei Rückzug 0 bis 4: ' + soll.join(', ')); process.exit(bad ? 1 : 0);
