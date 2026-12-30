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
{ // nur im gleichen Set; dieselbe Karte (Name, KP, Attacken) verbindet Sets, zum Beispiel Trainer-Galerie
  const A = (id, o) => k(id, 'Combusken', o), Z = (id, o) => k(id, 'Blaziken', { ak: 'tritt 90', atk: 'Tritt', dmg: 90, ...o });
  const P = pool(A('s1-1'), Z('s1-2'), A('s2-1', { ak: 'pick 30', dmg: 30 }), Z('s2-2', { hp: 150 }), A('s9tg-TG01', AR), A('s9tg-TG02', { ...AR, ak: 'fremd 50' }), A('s3-1', { hp: 90 }), k('s4-1', 'Blaziken ex', { hp: 300, ...DR }));
  const z = id => CL.stoneTargets(run(m(id)), 0, P).sort();
  assert.deepEqual(z('s1-1'), ['s1-2']); assert.deepEqual(z('s2-1'), ['s2-2']); assert.deepEqual(z('s9tg-TG01'), ['s1-2'], 'gleiche Attacken: darf ins andere Set'); assert.deepEqual(z('s9tg-TG02'), []); assert.deepEqual(z('s3-1'), []);
  for (const id in P) if (/Combusken/.test(P[id].en)) assert.equal(!!P[id].canEvo, z(id).length > 0, id);
}
{ // Upgrade: eigene Attacke, gelernte Attacke, Item, Beere und Automaten-Werte bleiben
  let n = 0; for (let i = 0; i < 60; i++) for (const p of [0, 1]) {
    const P = pool(k('u' + i + '-1', 'Combusken'), k('u' + i + '-9', 'Combusken', AR)), a = m('u' + i + '-1', { item: 'claw', berry: 'berry', hpUp: 20, dmgUp: 5, kp: 3, moves: i % 2 ? [null, { k: 'fire', tier: 3, v: 0 }] : [null] }), r = { ...run(a), atk: { [a.id]: p } };
    const namen = (x, r) => B.makeFighter({ ...P[x.id], pick: r.atk[x.id], level: x.level, moves: x.moves }).moves.map(q => q.def.n), vor = namen(a, r), v = CL.previewPick(r, { id: 'u' + i + '-9' }); assert.deepEqual(namen(v.m, r), vor); assert.equal(CL.applyPick(r, { id: 'u' + i + '-9' }), 'upgrade');
    const x = r.team[0]; assert.deepEqual(namen(x, r), vor); assert.deepEqual([x.id, x.level, x.item, x.berry, x.hpUp, x.dmgUp, x.kp], ['u' + i + '-9', 5, 'claw', 'berry', 20, 5, 3]); if (x.moves[0]) n++;
  } console.log('Upgrades mit festgehaltener Attacke: ' + n + ' von 120');
}
{ // Schild „Entwicklung“ in der Kartenauswahl: Team und Pokéball, gleiche Regel wie beim Stein
  const P = pool(k('q-1', 'Torchic'), k('q-2', 'Combusken'), k('q-3', 'Blaziken ex'), k('w-3', 'Blaziken', { hp: 130 }), k('q-4', 'Pikachu')), r = run(m('q-4'), m('q-2')), von = id => (CL.entwicklungVon(r, id, P) || {}).id;
  assert.equal(von('q-3'), 'q-2'); assert.equal(von('w-3'), undefined, 'anderes Set'); assert.equal(von('q-1'), undefined, 'Vorstufe'); assert.equal(von('q-4'), undefined); assert.equal(von('q-2'), undefined, 'schon da');
  r.bank = [r.team.pop(), m('q-1')]; assert.equal(von('q-3'), 'q-2', 'im Pokéball'); r.bank.shift(); assert.equal(von('q-3'), undefined, 'keine Stufe überspringen'); assert.equal(von('q-2'), 'q-1');
  
  const nimm = (tm, neu, o = {}, o2 = {}) => { const r = Object.assign(run(...tm), o); r.offer = [{ id: neu, ...o2 }]; r.learnQ = [{ id: 'q-2', move: { k: 'fire', tier: 2 } }]; const vor = JSON.stringify(r), v = CL.previewPick(r, r.offer[0], P); assert.equal(JSON.stringify(r), vor, 'Vorschau ändert nichts'); return { v, e: CL.applyPick(r, r.offer[0], null, false, null, P), r }; };
  const L = [null, { k: 'fire', tier: 3, v: 0 }]; let q = nimm([m('q-4'), m('q-2', { item: 'claw', berry: 'berry', moves: L, xp: 1 })], 'q-3'), x = q.r.team[1];
  assert.equal(q.e, 'evolve'); assert.deepEqual([q.r.team.length, x.id, x.level, x.item, x.berry, x.xp], [2, 'q-3', 5, 'claw', 'berry', 1]); assert.deepEqual(x.moves, L); assert.deepEqual(q.v.m, x); assert.equal(q.r.bag.Fire, 5, 'kein Stein verbraucht'); assert.equal(q.r.learnQ[0].id, 'q-3'); assert.equal(q.r.phase, 'fight');
  const V = Array.from({ length: CL.MAX_TEAM - 1 }, () => m('q-4')); q = nimm([...V, m('q-2')], 'q-3'); assert.equal(q.e, 'evolve', 'volles Team'); assert.equal(q.r.team.length, CL.MAX_TEAM);
  assert.equal(nimm([m('q-2')], 'q-3', { trainer: 'heiko' }).r.team[0].level, 8); assert(nimm([m('q-2')], 'q-3', {}, { shiny: true }).r.team[0].shiny); assert.equal(nimm([m('q-2')], 'w-3').e, 'add', 'anderes Set'); assert.equal(nimm([m('q-2')], 'q-3', { leg: {} }).e, 'add');
  const F = pool(k('z-1', 'Combusken', AR), k('z-2', 'Blaziken'), k('z-3', 'Blaziken ex', { hp: 300, ...DR })), art = id => { const r = run(m('z-1')); assert.equal(CL.applyPick(r, { id }, null, false, null, F), 'evolve'); return r.team[0]; };
  assert.equal(art('z-2').rv.r, 'Illustration rare', 'lila Rahmen und Bonus bleiben'); assert(!art('z-3').rv, 'ex zählt mit eigenen Werten');
  r.bank[0].noEvolve = true; assert.equal(von('q-2'), undefined);
}
{ // Vorstufen geben der eigenen Weiterentwicklung ein Level
  const v = (a, b) => E.vorstufe(k('a', a), k('b', b)); for (const [a, b] of [['Oshawott', 'Dewott'], ['Oshawott', 'Samurott'], ['Dewott', 'Samurott ex'], ['Oshawott', 'Hisuian Samurott'], ['Pichu', 'Alolan Raichu'], ['Charmander', 'Charizard VMAX'], ['Galarian Zigzagoon', 'Obstagoon'], ['Alolan Geodude', 'Alolan Golem']]) assert(v(a, b), a + ' ist Vorstufe von ' + b);
  for (const [a, b] of [['Samurott', 'Oshawott'], ['Dewott', 'Dewott'], ['Torchic', 'Samurott'], ['Zigzagoon', 'Obstagoon'], ['Geodude', 'Alolan Golem'], ['Vaporeon', 'Jolteon']]) assert(!v(a, b), a + ' darf nicht Vorstufe von ' + b + ' sein');
  const P = pool(k('q-1', 'Oshawott'), k('q-2', 'Dewott'), k('q-3', 'Samurott'), k('w-1', 'Oshawott', { hp: 60 }), k('q-9', 'Pikachu'));
  const nimm = (tm, neu, o = {}, o2 = {}) => { const r = Object.assign(run(...tm), o); r.offer = [{ id: neu, ...o2 }]; const alt = JSON.stringify(r), v = CL.previewPick(r, r.offer[0], P); assert.equal(JSON.stringify(r), alt, 'Vorschau ändert nichts'); return { v, e: CL.applyPick(r, r.offer[0], null, false, null, P), r }; };
  for (const [hat, neu] of [['q-2', 'q-1'], ['q-3', 'q-1'], ['q-3', 'q-2']]) { const q = nimm([m('q-9'), m(hat, { item: 'claw' })], neu); assert.equal(q.e, 'levelup', neu); assert.deepEqual([q.r.team.length, q.r.team[1].id, q.r.team[1].level, q.r.team[1].item, q.r.team[0].level], [2, hat, 6, 'claw', 5]); assert.deepEqual(q.v.m, q.r.team[1]); assert(q.v.stufe && !q.v.evo); }
  let q = nimm([m('q-2'), m('q-3', { level: 9 })], 'q-1'); assert.deepEqual(q.r.team.map(x => x.level), [5, 10], 'nur das mit dem höchsten Level');
  q = nimm([m('q-1'), m('q-3', { level: 9 })], 'q-2'); assert.equal(q.e, 'evolve', 'Entwicklung geht vor'); q = nimm([m('q-1'), m('q-3', { level: 9 })], 'q-1'); assert.deepEqual(q.r.team.map(x => x.level), [6, 9], 'gleiche Karte geht vor');
  q = nimm([m('q-9')], 'q-1', { bank: [m('q-3')] }); assert.equal(q.e, 'levelup', 'im Pokéball'); assert.equal(q.r.bank[0].level, 6); assert.equal(nimm([m('q-3')], 'w-1').e, 'add', 'anderes Set'); assert.equal(nimm([m('q-3')], 'q-1', { leg: {} }).e, 'add');
  q = nimm(Array.from({ length: CL.MAX_TEAM }, (_, i) => m(i ? 'q-9' : 'q-3')), 'q-1'); assert.equal(q.e, 'levelup', 'volles Team');
}
console.log('Entwicklungen: alles in Ordnung');
