// Prüft Entwicklungen nach echten Reihen, geerbte Boni und gleiche Karten in anderer Seltenheit. Aufruf: node tools/entwicklung-pruefen.js
const assert = require('assert'), B = require('../battle.js'), E = require('../evo.js'), CL = require('../cardlocke.js');
const k = (id, en, o = {}) => ({ id, name: en, en, img: 'x', type: 'Fire', hp: 100, dmg: 50, atk: 'Glut', ak: 'glut 50', retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: / ex$/.test(en), ...o });
const pool = (...L) => CL.markEvo(Object.fromEntries(L.map(c => [c.id, B.sarFix({ ...c })])));
const m = (id, o) => ({ id, level: 5, shiny: false, moves: [null], kos: 0, ...o }), AR = { rarEn: 'Illustration rare', stars: 1 }, SAR = { rarEn: 'Special illustration rare', stars: 2 }, DR = { rarEn: 'Double rare' };
const run = (...team) => ({ ...CL.newRun('normal'), team, bank: [], bag: { Fire: 5 }, wins: 3, phase: 'pick' });
const wert = (P, x) => { const f = B.makeFighter({ ...P[x.id], ...CL.rarV(x), level: x.level }); return [f.maxHp, f.dmg]; };

{ // Reihen
  const ja = (a, b, o) => assert(E.zu(k('a', a), k('b', b, o)), a + ' → ' + b), nein = (a, b, o) => assert(!E.zu(k('a', a), k('b', b, o)), a + ' darf nicht zu ' + b);
  ja('Combusken', 'Blaziken ex'); ja('Combusken', 'Blaziken'); ja('Combusken', 'Blaziken V'); ja("Team Rocket's Zubat", 'Golbat'); ja('Pichu', 'Pikachu'); ja('Pikachu', 'Alolan Raichu'); ja('Eevee', 'Umbreon ex'); ja('Charmeleon', 'Mega Charizard X ex'); ja('Mime Jr.', 'Mr. Mime'); ja('Nidoran ♀', 'Nidorina');
  ja('Blaziken V', 'Blaziken VMAX'); ja('Galarian Meowth', 'Perrserker'); ja('Alolan Vulpix', 'Alolan Ninetales'); ja('Charizard EX', 'M Charizard EX', { evolveFrom: 'Charizard-EX' });
  nein('Torchic', 'Blaziken'); nein('Combusken', 'Blaziken VMAX'); nein('Meowth', 'Perrserker'); nein('Galarian Meowth', 'Persian'); nein('Alolan Vulpix', 'Ninetales'); nein('Blaziken', 'Combusken'); nein('Pikachu & Zekrom GX', 'Raichu');
}
{ // geerbter Rahmen und Bonus
  const P = pool(k('a', 'Combusken', AR), k('n', 'Blaziken'), k('x', 'Blaziken ex', { hp: 300, ...DR }), k('s', 'Blaziken ex', { hp: 310, ...SAR }), k('g', 'Combusken', { hp: 80, ...SAR }), k('l', 'Blaziken', { hp: 120, ...AR }));
  assert.deepEqual(CL.stoneTargets(run(m('a')), 0, P).sort(), ['l', 'n', 's', 'x']);
  const evo = (von, zu, o) => { const r = run(m(von, o)); assert(CL.useStone(r, 'Fire', 0, zu, P)); return r.team[0]; };
  const n = evo('a', 'n'); assert.equal(n.rv.r, 'Illustration rare'); assert.equal(n.rv.f, false); assert.deepEqual(wert(P, n), wert({ n: { ...P.n, ...AR } }, m('n'))); assert(wert(P, n)[0] > wert(P, m('n'))[0]);
  assert(!evo('a', 'x').rv, 'ex zählt mit eigenen Werten'); assert(!evo('a', 's').rv); assert(!evo('a', 'l').rv); const g = evo('g', 'l'); assert.equal(g.rv.s, 2); assert.equal(g.rv.f, true);
  const n2 = { c: 0 }; for (let i = 0; i < 4000; i++) { const id = CL.stonePick(run(m('a')), 0, P, Math.random); n2[id] = (n2[id] || 0) + 1; } console.log('Lohgock aus 4000 Steinen: normal ' + n2.n + ', ex ' + n2.x + ', Art Rare ' + n2.l + ', Super Art Rare ' + n2.s); assert(n2.n > n2.x && n2.x > n2.l && n2.l > n2.s);
}
{ // gleiche Karte
  const P = pool(k('n', 'Pikachu'), k('a', 'Pikachu', AR), k('s', 'Pikachu', SAR), k('h', 'Pikachu', { rarEn: 'Hyper rare' }), k('and', 'Pikachu', { ak: 'anderes 50' }), k('hp', 'Pikachu', { hp: 90 }), k('alt', 'Pikachu', { ak: undefined }));
  const nimm = (hat, neu) => { const r = run(hat); r.learnQ = [{ id: hat.id, move: { k: 'fire', tier: 2 } }]; const v = CL.previewPick(r, { id: neu }), e = CL.applyPick(r, { id: neu }); return { e, v, r, x: r.team[0], n: r.team.length }; };
  let q = nimm(m('n', { item: 'claw' }), 'a'); assert.equal(q.e, 'upgrade'); assert.equal(q.x.id, 'a'); assert.equal(q.x.level, 5, 'Upgrade gibt kein Level'); assert.equal(q.x.item, 'claw'); assert.equal(q.n, 1); assert(q.v.tausch && q.v.m.id === 'a'); assert.equal(q.r.learnQ[0].id, 'a');
  q = nimm(m('a'), 's'); assert(q.x.id === 's' && q.x.level === 5 && q.v.tausch, 'Gold ersetzt Lila');
  for (const [a, b] of [['a', 'n'], ['s', 'a'], ['s', 'h'], ['h', 's'], ['n', 'alt']]) { q = nimm(m(a), b); assert.equal(q.e, 'levelup', a + b); assert.equal(q.x.id, a); assert.equal(q.x.level, 6); assert(!q.v.tausch); }
  for (const b of ['and', 'hp']) { q = nimm(m('n'), b); assert.equal(q.e, 'add'); assert.equal(q.n, 2); }
  q = nimm(m('n', { rv: { r: 'Special Illustration Rare', s: 2, f: false } }), 'a'); assert(q.x.id === 'a' && q.x.rv.s === 2 && q.x.rv.f, 'stärkerer geerbter Bonus bleibt');
}
{ // Trainer: Flos Mampfaxo nur durch Beeren, Karpador des Anglers wird nicht ersetzt, Heiko +3 Level
  const P = pool(k('mu', 'Munchlax'), k('sn', 'Snorlax'), k('sv03.5-129', 'Magikarp', { hp: 30, dmg: 10 }), k('mk', 'Magikarp', { hp: 30, dmg: 10, ...AR }), k('c', 'Combusken'), k('b', 'Blaziken'));
  const r = run(m('mu')); assert.equal(CL.stoneTargets(r, 0, P).length, 1); r.trainer = 'flo'; assert.equal(CL.stoneTargets(r, 0, P).length, 0);
  const a = run(m('sv03.5-129')); a.trainer = 'angler'; CL.applyPick(a, { id: 'mk' }); assert.equal(a.team[0].id, 'sv03.5-129'); assert.equal(a.team[0].level, 6);
  const h = run(m('c')); h.trainer = 'heiko'; CL.useStone(h, 'Fire', 0, 'b', P); assert.equal(h.team[0].level, 8);
}
console.log('Entwicklungen: alles in Ordnung');
