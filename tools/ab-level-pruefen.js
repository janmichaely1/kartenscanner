// Prüft: Dialga und Palkia haben Zeitenlärm und Raumschlag erst ab Level 17, eigene wie Gegner: node tools/ab-level-pruefen.js
const B = require('../battle.js'), CL = require('../cardlocke.js'), ST = require('../skilltree.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } };
const FEST = ['Zeitenlärm', 'Raumschlag'], karte = (en, type, dmg = 130, o = {}) => ({ id: en + type + dmg, en, name: en, type, hp: 130, dmg, atk: '', atkEn: '', retreat: 2, rank: 0.9, ...o });
const SIGM = { Dialga: { k: 'dragon', tier: 5, v: 'timeRoar' }, Palkia: { k: 'dragon', tier: 5, v: 'spaceRend' } };
const namen = (c, level, moves = [null], o = {}) => B.makeFighter({ ...c, level, moves, pick: 0, ...o }).moves.map(m => m.def.n);

for (const [en, types] of [['Dialga', ['Dragon', 'Metal']], ['Palkia', ['Dragon', 'Water']]]) for (const type of types) for (const zu of ['', ' V', ' ex', ' G LV.X']) for (const dmg of [20, 60, 100, 150, 220]) {
  const c = karte(en + zu, type, dmg), w = en === 'Dialga' ? FEST[0] : FEST[1], t = en + zu + ' ' + type + ' ' + dmg;
  for (const lv of [1, 10, 16]) for (const team of ['p', 'e']) for (const pick of [0, 1]) ok(!namen(c, lv, [null], { team, pick }).some(x => FEST.includes(x)), t + ': Level ' + lv + ' ohne ' + w);
  for (const lv of [17, 60]) for (const team of ['p', 'e']) ok(namen(c, lv, [null], { team })[0] === w, t + ': Level ' + lv + ' mit ' + w);
  ok(!FEST.includes(namen(c, 16, [SIGM[en]])[0]) && namen(c, 17, [SIGM[en]])[0] === w, t + ': fest eingetragen (alter Spielstand, Geist) gilt dasselbe');
  // Spielstand, der die Ersatz-Attacke schon als zweite gelernt hat: nicht doppelt
  const x = B.vorher(c, B.kindOf(c)), N = namen(c, 16, [null, x]); ok(N[0] !== N[1], t + ': nie zweimal dieselbe'); ok(B.atk(x.k, x.tier, x.v).arch !== 'mirror', t + ': kann angreifen');
  // Spielstand und Kampf nennen dieselben Attacken
  for (const lv of [5, 16, 17]) for (const mv of [[null], [null, x]]) { const run = { team: [], atk: { [c.id]: 0 } }; ok(CL.moveNames(run, { id: c.id, level: lv, moves: mv }, c).join() === namen(c, lv, mv).join(), t + ': Anzeige wie im Kampf, Level ' + lv); }
  for (let i = 0; i < 20; i++) { const run = { team: [], atk: { [c.id]: 0 } }, m = { id: c.id, level: 10, moves: [null] }, l = CL.learnMove(c, m, Math.random, run), d = l && B.atk(l.k, l.tier, l.v).n; ok(!FEST.includes(d) && d !== namen(c, 10)[0], t + ': lernt vorher weder ' + w + ' noch Doppeltes'); }
}
// Eigener Platz schon belegt: Mit Level 17 wird die Attacke angeboten, sonst nicht
{ const c = karte('Dialga', 'Metal'), P = { [c.id]: c }, q = (von, auf, moves) => { const run = { team: [{ id: c.id, level: auf, moves }], bank: [], atk: { [c.id]: 0 } }; CL.rollLearn(run, new Map([[c.id, von]]), P, () => 0.99); return run.learnQ.map(x => x.move.v).join(); }, A = { k: 'metal', tier: 2, v: 0 };
  ok(q(16, 17, [A]) === 'timeRoar', 'Angebot mit Level 17'); ok(q(12, 20, [A, A]) === 'timeRoar', 'Angebot auch bei mehreren Leveln auf einmal'); ok(q(16, 17, [null]) === '', 'kein Angebot, wenn sie von selbst kommt'); ok(q(15, 16, [A]) === '' && q(17, 18, [A]) === '', 'kein Angebot davor und danach'); }
// LEGENDE Palkia & Dialga
{ const c = karte('Palkia & Dialga', 'Water', 150, { type2: 'Metal', art: ['Palkia', 'Dialga'] }), M = [{ ...SIGM.Palkia, k: 'water' }, { ...SIGM.Dialga, k: 'metal' }]; ok(!namen(c, 16, M).some(x => FEST.includes(x)) && new Set(namen(c, 16, M)).size === 2, 'LEGENDE unter Level 17: ' + namen(c, 16, M)); ok(namen(c, 17, M).join() === 'Raumschlag,Zeitenlärm', 'LEGENDE ab Level 17'); }
// Andere feste Attacken und Free for all bleiben
ok(namen(karte('Giratina', 'Psychic'), 1)[0] === 'Schemenriss', 'Giratina unverändert'); ok(B.makeFighter({ ...karte('Dialga', 'Metal'), level: 1, duo: true }).moves.some(m => m.def.n === 'Zeitenlärm'), 'Free for all unverändert');
// Ganze Kämpfe mit Dialga und Palkia unter Level 17
{ const s = B.simulate; ok(typeof s === 'function', 'simulate da'); for (let i = 0; i < 6; i++) { const S = new B.Sim([{ ...karte('Dialga', 'Metal'), level: 16, team: 'p', moves: [null] }, { ...karte('Palkia', 'Water'), level: 16, team: 'e', moves: [null] }], ST.rng(i + 1), { teams: true, sides: true, arena: 'classic', limit: 40 }); let da = 0; for (let k = 0; k < 800; k++) { S.step(0.05); if ((S.strikes || []).some(x => ['beamTime', 'spaceRend'].includes(x.vis))) da++; } ok(!da, 'Kampf ohne die beiden Attacken'); } }
console.log(bad ? bad + ' von ' + n + ' falsch' : 'Ab Level 17: alles richtig (' + n + ' Prüfungen)'); process.exit(bad ? 1 : 0);
