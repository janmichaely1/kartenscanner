// Prüft die Geister der Ruhmeshalle (v497): node tools/geist-pruefen.js
const CL = require('../cardlocke.js'), B = require('../battle.js'), assert = require('assert');
const TY = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Colorless'], NM = ['Charizard', 'Blastoise', 'Venusaur', 'Pikachu', 'Mewtwo', 'Machamp', 'Umbreon', 'Steelix', 'Dragonite', 'Snorlax', 'Arceus', 'Mew', 'Jigglypuff'];
const cards = {}; NM.forEach((n, i) => { cards['x-' + i] = { id: 'x-' + i, name: n, en: n, type: n === 'Jigglypuff' ? 'Colorless' : TY[i % 10], hp: 60 + i * 12, dmg: 30 + i * 10, retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', img: 'x' }; });
// Abbild wie halleKarte in app.js
const karte = (i, lv, x = {}, tr) => { const c = cards['x-' + i], f = B.makeFighter({ ...c, ...CL.trainerMods({ trainer: tr }, c, 2), level: lv, mew: CL.isMew(c), pick: x.pick || 0, moves: x.moves || [null], item: x.item, hpUp: x.hpUp }); return { id: c.id, n: c.name, img: '', lv, sh: false, ani: false, item: x.item || '', beere: x.berry || '', stil: x.style || '', hpUp: x.hpUp || 0, dmgUp: 0, kos: 0, hp: f.maxHp, dmg: Math.round(f.dmg / B.DMG_SCALE), mv: f.moves.map(q => ({ n: q.def.n, k: q.k, cd: 1 })) }; };
const namen = (m, c, tr) => B.makeFighter({ ...c, ...CL.trainerMods({ trainer: tr }, c, 2), mew: CL.isMew(c), level: m.level, moves: m.moves, ...CL.geistExtra(m) }).moves.map(q => q.def.n);
const e = (x = {}) => ({ id: 'run1', name: 'Mia', stufe: 40, siege: 50, ende: true, tr: '', team: [karte(0, 4), karte(1, 4), karte(2, 4)], bank: [karte(3, 3)], stark: [karte(9, 30), karte(8, 25)], tote: [], ...x });

// Auswahl: die 5 stärksten, auch gestorbene; jedes Pokémon einmal
let t = CL.geistTeam(e(), cards); assert.deepEqual(t.map(m => m.id).slice(0, 2).sort(), ['x-8', 'x-9']); assert.equal(t.length, 5); assert.equal(t.find(m => m.id === 'x-9').level, 30);
t = CL.geistTeam(e({ team: [5, 6, 7, 8, 9].map(i => karte(i, 20)), bank: [], stark: [karte(0, 1)] }), cards); assert.equal(t.length, 5); assert(!t.some(m => m.id === 'x-0'));
t = CL.geistTeam(e({ stark: [karte(0, 40)] }), cards); assert.equal(t.filter(m => m.id === 'x-0').length, 1); assert.equal(t[0].level, 40);
// Alte Runs: Gestorbene ohne Werte
t = CL.geistTeam(e({ stark: undefined, tote: [{ id: 'x-9', n: 'Snorlax', lv: 35, st: 30 }, { id: 'weg', n: '?', lv: 99, st: 3 }] }), cards); assert.equal(t[0].id, 'x-9'); assert.equal(t[0].level, 35); assert.deepEqual(t[0].moves, [null]);
// Attacken kommen über ihren Namen genau zurück, für jede Karte, jedes Los und jede gelernte Attacke
let n = 0; for (const i in NM) for (const pick of [0, 1]) for (const k of CL.ATK_KEYS) for (const v of [0, 1, 2]) for (const tier of [1, 3, 5]) {
  if (!B.atk(k, tier, v)) continue; const mv = { k, tier, v }, c = cards['x-' + i], fest = B.isArceus(c) || CL.isMew(c);
  for (const moves of fest ? [[null]] : [[null, mv], [mv, null], [mv]]) { const a = karte(i, 7, { pick, moves }), m = CL.geistTeam(e({ team: [a], bank: [], stark: [] }), cards)[0], w = namen(m, c); n++;
    assert.deepEqual([...new Set(w)], [...new Set(a.mv.map(q => q.n))], NM[i] + ' ' + JSON.stringify([moves, a.mv, m])); const f = B.makeFighter({ ...c, mew: CL.isMew(c), level: m.level, moves: m.moves, ...CL.geistExtra(m) }); assert.equal(f.maxHp, a.hp); }
}
// Items, Werte aus dem Glücksautomaten, Kampfstil
t = CL.geistTeam(e({ team: [karte(0, 9, { item: 'lifeorb', berry: 'sitrus', hpUp: 20, style: 'guard' })], bank: [], stark: [] }), cards)[0]; assert.equal(t.item, 'lifeorb'); assert.equal(t.berry, 'sitrus'); assert.equal(t.hpUp, 20); assert.equal(t.style, 'guard');

const lauf = x => ({ ...CL.newRun('nuzlocke'), stage: 40, wins: 39, phase: 'fight', team: [{ id: 'a', level: 5 }, { id: 'b', level: 5 }], bank: [], boosts: [{ k: 'rball' }], ...x });
// Fähigkeit des Trainers wirkt, Kampf mit Kämpferwahl
let r = lauf({ gymNext: true }); assert(CL.startGeist(r, e({ tr: 'Norman' }), cards)); assert.equal(CL.foeTrainer(r), 'norman'); assert.equal(r.geist.name, 'Geist von Mia'); assert.equal(CL.duel(r), r.geist); assert.equal(CL.gymNeed(r), 2); assert.equal(CL.enemies(r, [], Math.random).length, 5);
CL.startGeist(r, e(), cards); assert.equal(CL.foeTrainer(r), null);
// Sieg: Superball wirkt nicht, ein Pokémon mit Level, Item und Attacken, danach kommt der Arenaleiter dieser Stufe noch
CL.startGeist(r, e({ team: [karte(0, 9, { item: 'lifeorb', moves: [null, { k: 'fire', tier: 3, v: 0 }], pick: 1 })], bank: [], stark: [] }), cards);
assert.equal(CL.snatch(r, Object.values(cards), Math.random), null); assert(CL.geistBeute(r, Math.random)); let a = CL.afterWin(r, { ko: [] }, () => 0.99);
assert.equal(r.stage, 41); assert.equal(r.geist, null); assert(r.gymNext); assert.equal(r.phase, 'event'); assert.equal(r.event.type, 'snatch'); assert(!r.boost); assert(r.gast['x-0']);
assert.equal(CL.takeLegend(r), 'add'); let m = r.team.find(q => q.id === 'x-0'); assert.equal(m.level, 9); assert.equal(m.item, 'lifeorb'); assert.equal(m.moves.length, 2); assert.equal(r.atk['x-0'], 1); assert.equal(r.phase, 'fight');
assert.equal(m.her, 'Mia', 'Herkunft ohne „Geist von“'); assert(!r.team[0].her);
// Elite dieser Stufe kommt danach auch noch, und der Geist gibt kein Traineritem
r = lauf({ elite: true }); CL.startGeist(r, e(), cards); CL.geistBeute(r, Math.random); CL.afterWin(r, { ko: [] }, () => 0.99); assert(r.elite && !r.boost);
// Henri: Rechte Hand bleibt am Pokémon
r = lauf(); CL.startGeist(r, e({ tr: CL.TRAINERS.henri.n, team: [karte(12, 5, {}, 'henri')], bank: [], stark: [] }), cards); assert.equal(CL.geistBeute(r, Math.random).leg.moves[1].v, 'rightHand');
// Hat man schon alle: normale Kartenwahl
r = lauf({ team: [{ id: 'x-0', level: 5 }] }); CL.startGeist(r, e({ team: [karte(0, 4)], bank: [], stark: [] }), cards); assert.equal(CL.geistBeute(r, Math.random), null); CL.afterWin(r, { ko: [] }, () => 0.99); assert.equal(r.phase, 'pick');
// Niederlage zählt wie auf jeder Stufe
r = lauf(); CL.startGeist(r, e(), cards); assert.equal(CL.afterLoss(r, () => 0.99), 'over'); assert.equal(r.geist, null);
r = lauf({ mode: 'normal' }); CL.startGeist(r, e(), cards); assert.equal(CL.afterLoss(r, () => 0.99), 'fallback'); assert(!r.geist);
// Pause: nach Sieg und nach Niederlage 3 Stufen lang kein Geist, dann wieder; ein normaler Kampf löst keine aus
r = lauf(); assert(!CL.geistRuht(r)); CL.afterWin(r, { ko: [] }, () => 0.99); assert(!CL.geistRuht(r));
for (const sieg of [true, false]) { r = lauf({ mode: 'normal' }); CL.startGeist(r, e(), cards); if (sieg) CL.afterWin(r, { ko: [] }, () => 0.99); else CL.afterLoss(r, () => 0.99); const p = []; for (let i = 0; i < 4; i++) { p.push(CL.geistRuht(r)); CL.afterWin(r, { ko: [] }, () => 0.99); } assert.deepEqual(p, [true, true, true, false]); }
assert.deepEqual([1, 2, 10, 11, 20].map(CL.geistChance), [0.5, 0.5, 0.5, 0.33, 0.33]);
console.log('Alles in Ordnung (' + n + ' Attacken-Fälle).');
