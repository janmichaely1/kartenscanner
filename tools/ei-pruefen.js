// Prüft das Ei am Wegesrand (Häufigkeit, Schlüpfen, Seltenheit, Attacken, Item): node tools/ei-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js'), R = Math.random;
const RAR = ['Common', 'Uncommon', 'Rare', 'Double rare', 'Illustration rare', 'Special illustration rare'], TY = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic'], NM = ['Charmander', 'Kangaskhan', 'Zapdos', 'Charmeleon', 'Mew'];
const karten = rar => Object.fromEntries(rar.flatMap(q => NM.map((n, i) => { const id = 'x' + q + '-' + i; return [id, { id, name: n, en: n, type: TY[i], hp: 60 + q * 30 + i, dmg: 30 + q * 20 + i, retreat: 1, weak: [], resist: [], rarEn: RAR[q], stage: 'Basic', img: 'x' }]; })));
const P = karten([0, 1, 2, 3, 4, 5]), ranked = CL.rank(P), nah = (a, b, d, m) => assert(Math.abs(a - b) < d, m + ': ' + a);
const lauf = (x = {}) => ({ ...CL.newRun('normal'), stage: 30, wins: 29, phase: 'event', team: [{ id: 'x0-0', level: 5, moves: [null], kos: 0 }], bank: [], boosts: [], event: { type: 'find' }, ...x });
{ let z = 0; const N = 100000; for (let i = 0; i < N; i++) { const r = lauf(); assert(CL.findRoll(r, R)); assert(!!r.event.ei !== !!r.event.pick); assert(!CL.findRoll(r, R)); if (r.event.ei) z++; } nah(z / N, 0.15, 0.005, 'Anteil Eier'); console.log('Ei statt Item: ' + (z / N * 100).toFixed(1) + ' %'); }
{ const da = new Set(); for (let i = 0; i < 20000; i++) { const r = lauf({ event: { type: 'find', ei: true } }); assert(CL.takeEgg(r, R)); assert.equal(r.phase, 'fight'); assert(!r.event); da.add(CL.eiRest(r)[0]); } assert.equal(Math.min(...da), 5); assert.equal(Math.max(...da), 100); assert.equal(da.size, 96); }
{ const r = lauf({ event: { type: 'find', ei: true } }); CL.endEvent(r); assert(!r.eier && r.phase === 'fight', 'liegen gelassen'); }
{ // schlüpft nach genau so vielen Siegen, auch wenn dazwischen Kämpfe verloren gehen
  const r = lauf({ event: { type: 'find', ei: true } }); CL.takeEgg(r, () => 0); let siege = 0;
  while (siege < 5) { assert.notEqual(r.event && r.event.type, 'egg', 'zu früh'); r.phase = 'fight'; r.event = null; if (siege === 2) CL.afterLoss(r, () => 0.99); CL.afterWin(r, { ko: [] }, () => 0.99); siege++; CL.skipPick(r); }
  assert.equal(r.event.type, 'egg'); assert(!r.eier); r.event.leg = CL.eiSchlupf(r, ranked, R); const id = r.event.leg.id; assert.equal(CL.takeLegend(r), 'add'); const m = r.team.find(m => m.id === id); assert.equal(m.item, 'luckyegg'); assert.equal(m.moves.length, 2); assert(m.moves[1]); }
{ // anderes Event zuerst, zwei Eier nacheinander
  const r = lauf({ event: { type: 'wonder' }, eier: [29, 20, 60] }); CL.endEvent(r); assert.equal(r.event.type, 'egg'); CL.endEvent(r); assert.equal(r.event.type, 'egg'); CL.endEvent(r); assert(!r.event); assert.deepEqual(CL.eiRest(r), [31]); }
{ // volles Team: erst fragen, Zurück bringt das Ei wieder
  const r = lauf({ team: ['x0-0', 'x0-1', 'x0-2', 'x0-3', 'x1-0'].map(id => ({ id, level: 5, moves: [null], kos: 0 })), event: { type: 'egg', auf: true } }); r.event.leg = CL.eiSchlupf(r, ranked, R); const o = r.event.leg; assert.equal(CL.takeLegend(r), 'needRelease'); assert(CL.backLegend(r)); assert.equal(r.event.type, 'egg'); CL.takeLegend(r); CL.applyPick(r, o, null, true); assert.equal(r.bank[0].item, 'luckyegg'); assert.equal(r.bank[0].moves.length, 2); }
{ // nur unterste Formen, nach der echten Reihe
  const EV = require('../evo.js'), u = (en, x = {}) => EV.unterste({ en, stage: 'Basic', ...x });
  for (const n of ['Charmander', 'Bulbasaur', 'Zapdos ex', 'Kangaskhan ex', 'Miraidon ex', "Erika's Oddish", 'Alolan Vulpix', 'Lapras V', 'Reshiram & Zekrom GX']) assert(u(n), n);
  assert(u('Omanyte', { stage: 'Stage1', evolveFrom: 'Mysterious Fossil' }), 'Fossil');
  for (const n of ['Charmeleon', 'Charizard ex', 'Charizard-GX', 'Dark Charizard', "Team Rocket's Arbok", 'Alolan Raichu', 'Lapras VMAX', 'Arceus VSTAR', 'M Kangaskhan-EX', 'Reshiram & Charizard GX', 'Ho-Oh LEGEND', 'Pikachu', 'Snorlax']) assert(!u(n), n); }
{ const a = CL.eiSchlupf(lauf(), ranked, R).level; assert.equal(CL.eiSchlupf(lauf({ neuLv: 2 }), ranked, R).level, a + 2, 'Neue Karten +1 Level'); }
{ // belegt einen Platz im Pokéball
  const M = id => ({ id, level: 5, moves: [null], kos: 0, item: 'claw' }), T5 = ['x0-0', 'x0-1', 'x0-2', 'x0-3', 'x1-0'], ei = () => ({ type: 'find', ei: true });
  let r = lauf({ team: T5.map(M), bank: [M('x1-1'), M('x1-2')], event: ei() }); assert.equal(CL.maxBank(r), 3); assert(CL.takeEgg(r, R)); assert.equal(CL.maxBank(r), 2); assert.equal(CL.bankPlatz(r), 3); assert(!CL.toBank(r, 0), 'Pokéball ist voll');
  r = lauf({ team: T5.map(M), bank: [M('x1-1'), M('x1-2'), M('x1-3')], event: ei() }); assert(!CL.takeEgg(r, R), 'voll'); assert(CL.takeEgg(r, R, 1)); assert.deepEqual(r.bank.map(m => m.id), ['x1-1', 'x1-3']); assert.equal(r.event.found, 'erbe'); assert.equal(r.event.pick, 'claw');
  r = lauf({ team: T5.slice(1).map(M), bank: [M('x1-1'), M('x1-2'), M('x1-3')], event: ei() }); assert(CL.takeEgg(r, R, 0)); assert.equal(r.team.length, 5); assert(!r.event && !r.erbe);
  r = lauf({ bank: [], eier: [90, 91, 92], event: ei() }); assert.equal(CL.maxBank(r), 0); assert(!CL.takeEgg(r, R));
  r = lauf({ team: T5.map(M), bank: [M('x1-1'), M('x1-2')], eier: [29], event: { type: 'wonder' } }); CL.endEvent(r); assert.equal(CL.maxBank(r), 3, 'beim Schlüpfen wird der Platz frei'); }
for (const stage of [6, 150]) { let g = 0; const N = 20000; for (let i = 0; i < N; i++) { const r = lauf({ stage }), o = CL.eiSchlupf(r, ranked, R), t = CL.rarTier(P[o.id].rarEn); assert(t >= 4 && !['Mew', 'Charmeleon'].includes(P[o.id].en)); assert((o.ani ? o.mv : o.moves[1])); assert.equal(o.item, 'luckyegg'); if (t === 5) g++; } nah(g / N, 0.1, 0.01, 'legendär'); console.log('Stufe ' + stage + ': ' + (100 - g / N * 100).toFixed(1) + ' % lila, ' + (g / N * 100).toFixed(1) + ' % legendär'); }
{ const alt = CL.rank(karten([0, 1, 2])); for (let i = 0; i < 500; i++) assert(/^x2/.test(CL.eiSchlupf(lauf(), alt, R).id), 'altes Set: seltenste Karte'); assert.equal(CL.eiSchlupf(lauf(), [], R), null); }
{ // wie oft: Runs ohne Kampf bis Stufe 100
  for (const tr of [null, 'giovanni']) { let f = 0, e = 0, gi = 0; const N = 3000; for (let i = 0; i < N; i++) { const r = { ...CL.newRun('nuzlocke', tr), start: null, team: [{ id: 'x0-0', level: 5, moves: [null], kos: 0 }], phase: 'fight' }; while (r.stage <= 100) { r.phase = 'fight'; r.event = r.gym = null; r.gymNext = false; CL.afterWin(r, { ko: [] }, R); gi += (r.finds || []).length; r.finds = []; if (r.event && r.event.type === 'find') { f++; CL.findRoll(r, R); if (r.event.ei) e++; } } } console.log((tr || 'ohne Trainer') + ': je 100 Stufen ' + (f / N).toFixed(2) + ' Funde, davon ' + (e / N).toFixed(2) + ' Eier' + (tr ? ', dazu ' + (gi / N).toFixed(1) + ' Items von Giovanni' : '')); if (tr) nah(gi / N, 15, 0.4, 'Giovanni'); } }
{ // Ei am Glücksrad und am Glücksautomaten: liegt gleich im Pokéball, ist er voll, fragt das Spiel danach, wer Platz macht
  const M = id => ({ id, level: 5, moves: [null], kos: 0 }), voll = () => [M('x1-1'), M('x1-2'), M('x1-3')], T = () => ['x0-0', 'x0-1', 'x0-2', 'x0-3', 'x1-0'].map(M);
  const feld = CL.WHEEL.indexOf('egg'); assert.equal(CL.WHEEL.filter(k => k === 'egg').length, 1); const treff = () => (feld + 0.5) / CL.WHEEL.length;
  let r = lauf({ event: { type: 'wheel' } }), vor = JSON.stringify(r.team), s = CL.spinWheel(r, 0, treff); assert.equal(s.res, 'egg'); assert(!s.voll); assert.equal(r.eier.length, 1); assert.equal(JSON.stringify(r.team), vor, 'Karte bleibt, wie sie ist'); r.event.spin = s; CL.endEvent(r); assert(!r.event && r.phase === 'fight');
  r = lauf({ team: T(), bank: voll(), event: { type: 'wheel' } }); s = CL.spinWheel(r, 0, treff); assert(s.voll && !r.eier && r.eiDa === 1); r.event.spin = s; CL.endEvent(r); assert(r.event.type === 'find' && r.event.ei && r.phase === 'event' && !r.eiDa); assert(!CL.findRoll(r, R)); assert(CL.takeEgg(r, R, 0)); assert.equal(r.eier.length, 1); assert.equal(r.bank.length, 2); assert(!r.event);
  r = lauf({ team: T(), bank: voll(), event: { type: 'wheel' } }); CL.spinWheel(r, 0, treff); CL.endEvent(r); CL.endEvent(r); assert(!r.event && !r.eier && !r.eiDa, 'liegen gelassen');
  const dreh = x => { for (let i = 0; i < 50000; i++) { const r = lauf({ team: T(), event: { type: 'slot', card: 'x0-0' }, ...JSON.parse(JSON.stringify(x)) }), sp = CL.spinSlot(r, ranked, P, R); if (sp.win === 'egg') return [r, sp]; } return []; };
  { const [r, sp] = dreh({}); assert(r && !sp.voll && r.eier.length === 1 && r.event.n === 1); CL.endEvent(r); assert(!r.event); }
  { const [r, sp] = dreh({ bank: voll() }); assert(sp.voll && r.eiDa === 1 && r.event.type === 'slot'); CL.endEvent(r); assert(r.event.ei); }
  assert(!dreh({ eier: [90, 91, 92] })[0], 'nur Eier im Pokéball: kein Gewinn');
}
console.log('Alles richtig');
