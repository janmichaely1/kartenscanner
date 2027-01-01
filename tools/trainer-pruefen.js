// Prüft Achromas, Lola, Pepper, Heiko, Fabi und die Arenaleiter Ben & Svenja: node tools/trainer-pruefen.js · mit Zahl dahinter: misst auch die Stärke (Kämpfe je Vergleich)
const assert = require('assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), ST = require('../skilltree.js');
require('../alter.js').heute = 2026; // Altersbonus: feste Werte unten gelten für 2026
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Colorless'], NAM = { Fire: 'Vulpix', Water: 'Squirtle', Grass: 'Oddish', Lightning: 'Voltorb', Psychic: 'Abra', Fighting: 'Machop', Darkness: 'Murkrow', Metal: 'Aron', Colorless: 'Rattata' };
const k = (id, type, o = {}) => ({ id, name: NAM[type], en: NAM[type], type, hp: 70, dmg: 30, retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false, ...o });
const pool = (...mehr) => { const P = {}; for (let i = 0; i < 90; i++) { const c = k('k' + i, T[i % 9], { hp: 50 + i, dmg: 20 + i }); P[c.id] = c; } for (const c of mehr) P[c.id] = c; return CL.markEvo(P); };
const wdh = (n, f) => { for (let i = 0; i < n; i++) f(ST.rng(i + 1), i); };

{ // Lola: Start mit Mimigma
  const mim = (id, o) => k(id, 'Psychic', { name: 'Mimigma', en: 'Mimikyu', ...o }), start = (P, rnd) => { const r = CL.newRun('normal', 'lola'), o = CL.makeOffer(r, CL.rank(P), rnd); assert.equal(o.length, 1); assert.equal(CL.applyPick(r, o[0]), 'add'); assert.equal(r.team[0].level, 3); assert.equal(r.phase, 'fight'); return o[0].id; };
  const extra = CL.TRAINERS.lola.extra.map(c => c.id), ids = new Set();
  wdh(80, rnd => { assert.equal(start(pool(mim('m1', { hp: 60, dmg: 20 })), rnd), 'm1'); ids.add(start(pool(), rnd)); assert(extra.includes(start(pool(mim('m2', { hp: 300, dmg: 300 })), rnd)), 'zu stark'); assert(extra.includes(start(pool(mim('m3', { en: 'Mimikyu ex', ex: true })), rnd)), 'ex'); });
  assert.equal(ids.size, 4);
}
{ // Flo: Mampfaxo wird erst nach 5 gegessenen Beeren zu Relaxo
  const r = CL.newRun('normal', 'flo'), R = CL.rank(pool()); CL.applyPick(r, CL.makeOffer(r, R, ST.rng(1))[0]); const m = r.team[0], alt = m.id;
  for (let i = 1; i <= 5; i++) { assert.equal(CL.trainerEvolve(r, R, ST.rng(i)), null, 'zu früh'); CL.keepBerries(r, [{ cid: alt, ate: 1, name: 'Mampfaxo', en: 'Munchlax' }]); assert.equal(m.fed, i); }
  assert.equal(CL.trainerEvolve(r, R, ST.rng(1)), m); assert.notEqual(m.id, alt); assert(CL.isSnorlax(CL.TRAINERS.flo.extra.find(c => c.id === m.id))); assert.equal(m.fed, undefined);
  assert(CL.TRAINERS.flo.d.includes('5 Beeren')); assert(CL.TRAINERS.flo.d.includes('50 % mehr KP'));
  for (const c of CL.TRAINERS.flo.extra) assert.equal(CL.trainerMods({ trainer: 'flo', team: [{ id: c.id }] }, c, 0).hpMul, 1.5);
}
{ // Flos Relaxo: immer Bauchplatscher mit 200 %, egal welche Karte und welches Los, nicht verlernbar
  const extra = CL.TRAINERS.flo.extra, P = pool(...extra.map(c => ({ weak: [], resist: [], ...c }))), rel = extra.filter(CL.isSnorlax), R = { trainer: 'flo' }, BP = B.moveNamed('Bauchplatscher'), X = { k: 'normal', tier: 3, v: 0 }, Y = { k: 'normal', tier: 4, v: 0 };
  const fi = (run, m) => B.makeFighter({ ...P[m.id], ...CL.trainerMods(run, P[m.id], 0), level: 10, pick: run.atk && run.atk[m.id], moves: m.moves });
  for (const c of rel) for (const p of [0, 1]) { const f = fi({ ...R, atk: { [c.id]: p } }, { id: c.id, moves: [null, X] }); assert.equal(f.moves[0].def.n, 'Bauchplatscher'); assert.equal(f.moves[0].def.mult, 2); assert.equal(f.moves[0].def.r, 66); assert.equal(f.moves.length, 2); }
  for (const c of extra.filter(CL.isMunchlax)) assert(!CL.trainerMods(R, c, 0).ownMv); assert(!CL.trainerMods({ trainer: 'lola' }, rel[0], 0).ownMv);
  for (const c of rel) for (const pick of [0, 1]) { const d = B.makeFighter({ ...P[c.id], pick }).def; if (d.n === 'Bauchplatscher') assert.equal(d.mult, 2); } // auch ohne Flo 200 %
  const run = mv => { const r = CL.newRun('normal', 'flo'); r.team = [{ id: rel[0].id, level: 10, moves: mv }]; return r; }, nm = m => m.moves.map(x => x && B.atk(x.k, x.tier, x.v).n);
  let r = run([{ ...X }, { ...Y }]), u = CL.uniqMoves(r, P); assert.equal(u.length, 1); assert(u[0].fest); assert.deepEqual(r.team[0].moves, [null, Y]); assert.equal(CL.uniqMoves(r, P).length, 0);
  assert(!CL.learn(r, 0, X, 0, P)); assert(CL.learn(r, 0, X, 1, P)); assert(!CL.canLearn(r, 0, P, BP), 'kann er schon');
  r.learnQ = [{ id: rel[0].id, move: Y }]; assert(!CL.answerLearn(r, 0, P)); assert.equal(r.learnQ.length, 1); assert(CL.answerLearn(r, 1, P)); assert.deepEqual(r.team[0].moves, [null, Y]);
  r = run([{ ...X }, { ...BP }]); CL.uniqMoves(r, P); assert.deepEqual(r.team[0].moves, [null, X]);
  r = run([null, { ...BP }]); CL.uniqMoves(r, P); assert.notEqual(nm(r.team[0])[1], 'Bauchplatscher'); assert.equal(r.team[0].moves[0], null);
  wdh(60, rnd => assert.notEqual(B.atk(...Object.values(CL.animaticMove(P[rel[0].id], rnd, r))).n, 'Bauchplatscher'));
}
{ // Lola: das erste eigene Pokémon unter 25 % KP verschwindet für 2 s, ohne Zustände und mit bereiten Attacken zurück
  const s = new B.Sim([{ ...k('a', 'Psychic'), ...CL.trainerMods({ trainer: 'lola' }, k('a', 'Psychic'), 0), team: 'p' }, { ...k('b', 'Metal'), team: 'e' }], ST.rng(3), { teams: true }), f = s.slots.find(x => x.team === 'p'), e = s.slots.find(x => x.team === 'e');
  s.step(0.05); f.next = 99; e.next = 99; e.mspd = f.mspd = 0; f.st.para = s.t + 9; s.addPoison(e, f); s.hurt(f, Math.ceil(f.maxHp * 0.7), 'hit', e); assert(!f.sh); s.hurt(f, Math.ceil(f.maxHp * 0.1), 'hit', e); assert(f.sh, 'weg');
  const hp = f.hp, t0 = s.t; s.hurt(f, 5, 'hit', e); assert.equal(f.hp, hp); assert(!s.foesOf(e).includes(f)); e.next = 99;
  while (f.sh) s.step(0.05); assert(Math.abs(s.t - t0 - 2) < 0.11, 'Dauer ' + (s.t - t0)); assert(!f.st.poison && !(f.st.para > s.t)); assert(f.next <= s.t + 0.01 || f.next > s.t + 0.5 && f.next < 90, 'bereit'); s.hurt(f, 1, 'hit', e); assert(!f.sh, 'nur einmal');
  const g = new B.Sim([{ ...k('a', 'Psychic'), team: 'p' }, { ...k('b', 'Metal'), team: 'e' }], ST.rng(3), { teams: true }), h = g.slots.find(x => x.team === 'p'); g.hurt(h, Math.ceil(h.maxHp * 0.8), 'hit', null); assert(!h.sh);
  // nur das erste je Team und Kampf, das andere Team hat seinen eigenen Effekt
  const L = (id, t, team) => ({ ...k(id, t), ...CL.trainerMods({ trainer: 'lola' }, k(id, t), 0), team }), z = new B.Sim([L('a', 'Psychic', 'p'), L('b', 'Metal', 'p'), L('c', 'Fire', 'p'), L('d', 'Water', 'e')], ST.rng(3), { teams: true }), [a, b, c] = z.slots.filter(x => x.team === 'p'), d = z.slots.find(x => x.team === 'e'), tief = x => z.hurt(x, Math.ceil(x.maxHp * 0.8), 'hit', null);
  z.step(0.05); for (const x of z.slots) { x.next = 99; x.mspd = 0; } tief(b); tief(a); assert(b.sh && !a.sh, 'nur das erste'); tief(d); assert(d.sh, 'Gegner für sich');
  while (b.sh) { for (const x of z.slots) x.next = 99; z.step(0.05); } tief(c); z.step(0.05); assert(a.alive && c.alive && !a.sh && !c.sh, 'auch später keins mehr');
}
{ // Pepper: jedes neue Pokémon mit Beere, zwei Plätze, erst die dritte Beere fragt
  const P = pool(), R = CL.rank(P), arten = new Set();
  wdh(60, rnd => { const r = CL.newRun('normal', 'pepper'); CL.applyPick(r, CL.makeOffer(r, R, rnd)[0]); const m = r.team[0]; arten.add(m.berry); assert(CL.ITEMS[m.berry].berry && !m.berry2 && !m.item); });
  assert(arten.size >= 5);
  const r = CL.newRun('normal', 'pepper'); CL.applyPick(r, { id: 'k1' }); r.phase = 'pick'; CL.applyPick(r, { id: 'k2' }); const [a, b] = r.team; assert(b.berry);
  a.berry = 'lum'; b.berry = 'salac'; assert.equal(CL.heldFor(r, 0, 'berry'), null); CL.putItem(a, 'berry', r); assert.deepEqual([a.berry, a.berry2], ['lum', 'berry']); assert.equal(CL.heldFor(r, 0, 'leppa'), 'lum');
  assert(CL.moveItem(r, 0, 1, 'berry')); assert.deepEqual([a.berry, a.berry2, b.berry, b.berry2], ['berry', undefined, 'salac', 'lum']);
  assert(CL.moveItem(r, 0, 1, 'berry')); assert.deepEqual([a.berry, b.berry, b.berry2], ['salac', 'berry', 'lum']); // beide Plätze voll: tauschen
  assert(!CL.canGive(r, 1, 'lum') && CL.canGive(r, 1, 'salac')); assert.equal(CL.heldFor(r, 1, 'lum'), 'lum'); CL.putItem(b, 'lum', r); assert.deepEqual([b.berry, b.berry2], ['berry', 'lum']); // gleiche Beere: kein zweiter Platz
  { const q = CL.newRun('normal', 'pepper'), t = (x, y) => ({ id: 'k' + x + y, level: 1, moves: [null], berry: x, ...(y ? { berry2: y } : {}) }), BE = Object.keys(CL.ITEMS).filter(x => CL.ITEMS[x].berry).slice(0, 5), doppelt = m => m.berry && m.berry === m.berry2; q.start = null;
    for (const w of BE) for (const x of [undefined, ...BE]) for (const y of BE) for (const z of [undefined, ...BE]) for (const s of ['berry', 'berry2']) { if (w === x || y === z || (s === 'berry2' && !x)) continue; q.team = [t(w, x), t(y, z)]; const [m, n] = q.team, k = m[s], alt = CL.moveAlt(q, 0, 1, s), vor = [w, x, y, z].filter(Boolean).sort().join(), geht = CL.moveItem(q, 0, 1, s);
      assert.equal(geht, y !== k && z !== k); assert(!doppelt(m) && !doppelt(n), [w, x, y, z, s].join()); assert.equal([m.berry, m.berry2, n.berry, n.berry2].filter(Boolean).sort().join(), vor); if (geht) { assert([n.berry, n.berry2].includes(k)); assert.equal(alt, z ? [y, z].find(v => ![n.berry, n.berry2].includes(v)) : null); } }
    wdh(300, rnd => { const q = CL.newRun('normal', 'pepper'); q.start = null; q.team = [t('leppa')]; q.phase = 'pick'; CL.applyPick(q, { id: 'k3', berry: 'berry' }); assert(CL.ITEMS[q.team[1].berry2] && !doppelt(q.team[1])); }); }
  CL.keepBerries(r, [{ cid: 'k2', berry: 'lum' }]); assert.deepEqual([b.berry, b.berry2], ['lum', undefined]); CL.keepBerries(r, [{ cid: 'k2', berry: 'lum', berry2: 'leppa' }]); assert.equal(b.berry2, 'leppa'); CL.keepBerries(r, [{ cid: 'k2' }]); assert(!b.berry && !b.berry2);
  r.team = r.team.concat(['k3', 'k4', 'k5'].map(id => ({ id, level: 1, moves: [null], berry: 'berry', berry2: 'lum' }))); r.bank = ['k6', 'k7', 'k8'].map(id => ({ id, level: 1, moves: [null] })); r.phase = 'pick'; assert.equal(CL.applyPick(r, { id: 'k9' }, 4), 'replaced'); assert(r.team[4].berry); assert.equal((r.erbe || []).length + 1, 2); // beide Beeren des alten werden verteilt
  const n = CL.newRun('normal'); CL.applyPick(n, { id: 'k1', berry: 'berry', berry2: 'lum' }); assert.deepEqual([n.team[0].berry, n.team[0].berry2], ['berry', undefined]); assert.equal(CL.heldFor(n, 0, 'lum'), 'berry');
  // im Kampf: zweite Beere einsammeln, dritte wird gleich gegessen, nach dem Essen rückt die zweite auf
  const s = new B.Sim([{ ...k('a', 'Fire'), twoB: true, berry: 'berry', team: 'p' }, { ...k('b', 'Metal'), team: 'e' }], ST.rng(5), { teams: true, arena: 'route' }), f = s.slots.find(x => x.team === 'p');
  s.env.take(f, 'salac'); assert.deepEqual([f.berry, f.berry2, f.ate], ['berry', 'salac', undefined]); s.env.take(f, 'ganlon'); assert.equal(f.ate, 1); assert.equal(f.berry2, 'salac');
  { const g = s.slots.find(x => x.team === 'p'), sn = g.ate; g.berry2 = null; s.env.take(g, 'berry'); assert.deepEqual([g.berry, g.berry2, g.ate], ['berry', null, sn + 1]); g.berry2 = 'salac'; g.ate = sn; } // gleiche Beere: gleich gegessen
  f.st.shield = 0; s.hurt(f, Math.ceil(f.maxHp * 0.75), 'hit', null); assert(f.ate >= 2); assert(f.ate === 3 ? !f.berry && !f.berry2 : f.berry === 'salac' && !f.berry2, [f.ate, f.berry, f.berry2].join());
}
{ // Achromas: niedrigstes Level im Team kämpft wie das höchste
  const r = CL.newRun('normal', 'achromas'); r.start = null; r.team = [['k1', 9], ['k2', 4], ['k3', 4], ['k4', 6]].map(([id, level]) => ({ id, level, moves: [null] })); r.bank = [{ id: 'k5', level: 1, moves: [null] }]; const P = pool(), md = (id, i) => CL.trainerMods(r, P[id], i);
  assert.deepEqual([md('k1', 0), md('k2', 1), md('k3', 2), md('k5', -1)], [{}, { lvTo: 9 }, {}, {}]); const f = B.makeFighter({ ...P.k2, ...md('k2', 1), level: 4 }), g = B.makeFighter({ ...P.k2, level: 9 }); assert.deepEqual([f.maxHp, f.dmg, f.level], [g.maxHp, g.dmg, 4]); assert(CL.trainerNote(r, P.k2, 1).includes('Level 9'));
  assert.deepEqual(CL.trainerMods({ trainer: 'achromas' }, P.k2, 0), {}); r.team = [r.team[0]]; assert.deepEqual(md('k1', 0), {});
}
{ // Heiko: +3 Level, nur entwickelbare zur Wahl
  const P = pool(...Array.from({ length: 5 }, (_, i) => k('e' + i, 'Fire', { name: 'Glumanda', en: 'Charmander', hp: 50 + i })), k('f1', 'Fire', { name: 'Glutexo', en: 'Charmeleon', stage: 'Stage1', evolveFrom: 'Charmander', hp: 90 })), R = CL.rank(P);
  wdh(40, rnd => { const r = CL.newRun('normal', 'heiko'); for (const o of CL.makeOffer(r, R, rnd)) assert(/^e/.test(o.id)); });
  for (const [tr, lv] of [['heiko', 6], [undefined, 3]]) { const r = CL.newRun('normal', tr); r.start = null; r.team = [{ id: 'e1', level: 3, moves: [null] }]; r.bag = { Fire: 1 }; assert(CL.useStone(r, 'Fire', 0, 'f1', P)); assert.equal(r.team[0].level, lv); }
}
{ // Ben & Svenja
  const P = pool(), R = CL.rank(P), eig = pool(k('l1', 'Psychic', { name: 'Lunastein', en: 'Lunatone' }), k('s1', 'Psychic', { name: 'Sonnfel', en: 'Solrock' }), k('s2', 'Psychic', { name: 'Sonnfel ex', en: 'Solrock ex', ex: true })), RE = CL.rank(eig); let bs = 0, n = 0;
  wdh(4000, rnd => { const r = CL.newRun('normal'); r.stage = 30; CL.chooseGym(r, R, rnd); if (r.gym.who) assert.equal(CL.GYMS2[r.gym.who].type, r.gym.type); if (r.gym.type !== 'Psychic') return; n++; if (r.gym.who === 'bensvenja') bs++; }); assert(Math.abs(bs / n - 1 / 3) < 0.09, bs + '/' + n);
  for (const stage of [9, 30, 100]) wdh(100, (rnd, i) => { const r = CL.newRun('normal'); r.stage = stage; r.gym = { type: 'Psychic', who: 'bensvenja', n: 2 + i % 4, pick: [] }; const own = i % 2, Q = own ? eig : P, C = Object.fromEntries(CL.champCards(r).map(c => [c.id, c])), t = CL.gymTeam(r, own ? RE : R, rnd).map(e => Q[e.id] || C[e.id]);
    assert(t.length === r.gym.n && t.length >= 2 && t.length <= 2 + i % 4); assert(CL.isLunatone(t[0]) && CL.isSolrock(t[1])); assert.equal(t.filter(c => CL.isLunatone(c) || CL.isSolrock(c)).length, 2); if (own) assert.deepEqual([t[0].id, t[1].id], ['l1', 's1']); });
  const r = CL.newRun('normal'); r.gym = { type: 'Psychic', who: 'bensvenja', n: 2, pick: [] }; assert.equal(CL.gymOf(r.gym).name, 'Ben & Svenja'); assert.equal(CL.foeTrainer(r), 'bensvenja');
  const X = CL.GYMS2.bensvenja.extra, mk = (c, team) => ({ ...c, ...CL.trainerMods({ trainer: 'bensvenja' }, c, 0), team }), s = new B.Sim([mk(X[0], 'e'), mk(X[3], 'e'), { ...k('b', 'Metal', { hp: 900 }), team: 'p' }], ST.rng(5), { teams: true }), [L, S, b] = [CL.isLunatone, CL.isSolrock, c => c.team === 'p'].map(f => s.slots.find(f));
  const d = { k: 'psychic', tier: 1, arch: 'proj' }; L.castN = 1; s.hitUnit(L, b, 1, d, {}); assert(Math.abs(b.floatUntil - s.t - 0.5) < 0.01); assert.equal(b.hp < b.maxHp, true); b.floatUntil = b.liftUntil = 0; s.hitUnit(L, b, 1, d, {}); assert(!b.floatUntil, 'je Attacke und Ziel einmal'); s.hurt(S, 9999, 'hit', b); L.castN = 2; s.hitUnit(L, b, 1, d, {}); assert(!b.floatUntil, 'nur zu zweit');
}
{ // Christoph: Flemmli-Reihe steigt um 8 % statt 4 % pro Level (KP und Schaden), kein fester Bonus, andere Karten nichts
  const M = c => CL.trainerMods({ trainer: 'christoph' }, c, 0), f = CL.TRAINERS.christoph.fixed.card;
  for (const c of [f, k('x1', 'Fire', { name: 'Jungglut', en: 'Combusken' }), k('x2', 'Fire', { name: 'Lohgock-ex', en: 'Blaziken ex' })]) {
    assert.deepEqual(M(c), { lvBonus: 0.08 }); const F = (level, x) => B.makeFighter({ ...c, level, ...x }), o = F(1, {});
    for (const lv of [1, 5, 20, 40]) { const a = F(lv, M(c)), q = 1 + 0.08 * (lv - 1); assert(Math.abs(a.maxHp / o.maxHp - q) < 0.02 && Math.abs(a.dmg / o.dmg - q) < 1e-9, c.name + ' Level ' + lv); assert(Math.abs(F(lv, {}).dmg / o.dmg - (1 + 0.04 * (lv - 1))) < 1e-9); }
  }
  assert.deepEqual([5, 20, 40].map(level => B.makeFighter({ ...f, level, ...M(f) }).maxHp), [227, 434, 709], 'Flemmli ★, Werte von Jans Karte');
  assert.deepEqual(M(k('x3', 'Fire')), {}); assert(CL.TRAINERS.christoph.d.includes('pro Level 8 % mehr KP')); assert.equal(CL.trainerNote({ trainer: 'christoph' }, f, 0), 'Christoph: pro Level 8 % mehr KP und Schaden statt 4 %');
}
{ // Fabi: Wahl aus 3 Startern der Generationen 1 bis 4 mit drei verschiedenen Typen, nur der gewählte bekommt doppelte Erfahrung, Level zählen einfach
  const pool0 = (...m) => { const P = pool(...m); for (const c of Object.values(P)) if (c.en === 'Squirtle') c.name = c.en = 'Psyduck'; return P; }; // ohne Starter
  const F = CL.TRAINERS.fabi, start = (P, rnd) => { const r = CL.newRun('normal', 'fabi'), o = CL.makeOffer(r, CL.rank(P), rnd), K = o.map(x => P[x.id] || F.extra.find(c => c.id === x.id)); assert.equal(o.length, 3); assert(K.every(CL.isStarter)); assert.equal(new Set(K.map(c => c.type)).size, 3, 'drei verschiedene Typen'); for (const c of K) ids[c.id] = (ids[c.id] || 0) + 1; r.angebot = o.map(x => x.id); assert.equal(CL.applyPick(r, o[Math.floor(rnd() * 3)]), 'add'); return r; }, ids = {};
  assert(!F.start.auto);
  assert.equal(F.extra.length, 12); assert(F.extra.every(CL.isStarter)); assert(F.s.includes('Generation 1 bis 4'));
  assert(!CL.isStarter({ en: 'Ivysaur' }) && CL.isStarterLine({ en: 'Ivysaur' }) && !CL.isStarterLine({ en: 'Pikachu' }) && CL.isStarter({ en: "Ethan's Cyndaquil" }));
  wdh(1200, rnd => { const r = start(pool0(), rnd), m = r.team[0]; assert.equal(r.team.length, 1); assert.equal(m.level, 3); assert(m.ep2); assert.equal(r.phase, 'fight'); }); assert.equal(Object.keys(ids).length, 12); assert(Math.min(...Object.values(ids)) > 220, JSON.stringify(ids)); // je Typ 4 Pokémon, jedes gleich oft
  const eig = k('e1', 'Fire', { name: 'Glumanda', en: 'Charmander', hp: 60, dmg: 20 }), PE = pool0(eig, k('e2', 'Fire', { name: 'Glutexo', en: 'Charmeleon', stage: 'Stage1', evolveFrom: 'Charmander', hp: 90 }));
  wdh(40, rnd => { const r = start(PE, rnd); assert(r.angebot.includes('e1'), 'Karte aus den Sets zuerst'); });
  { const D = pool0(k('d1', 'Lightning', { name: 'Glumanda', en: 'Charmander', hp: 60, dmg: 20 }), k('d2', 'Lightning', { name: 'Karnimani', en: 'Totodile', hp: 60, dmg: 20 }), k('d3', 'Fire', { name: 'Hydropi', en: 'Mudkip', hp: 60, dmg: 20 })); wdh(200, rnd => { const a = start(D, rnd).angebot; assert(a.includes('d1') && !a.includes('d2') && !a.includes('d3')); }); } // Delta Species: nie zweimal derselbe Typ
  const neu = tr => { const r = CL.newRun('normal', tr); r.start = null; r.phase = 'fight'; r.team = [{ id: 'e1', level: 3, moves: [null], ...(tr === 'fabi' ? { ep2: true } : {}) }, { id: 'k1', level: 3, moves: [null] }]; return r; }, ep = m => { let n = m.kp || 0; for (let l = 3; l < m.level; l++) n += CL.kosNeeded(l, m.shiny); return n; };
  const sieg = (tr, f) => { const r = neu(tr); f(r); CL.afterWin(r, { ko: [], kills: { e1: 5, k1: 5 }, xp: { e1: 2 } }, ST.rng(1)); return r.team.map(ep); };
  assert.deepEqual(sieg('volkner', () => {}), [7, 5]); assert.deepEqual(sieg('fabi', () => {}), [14, 5]); assert.deepEqual(sieg('fabi', r => { r.team[0].item = 'luckyegg'; }), [24, 5]); // Glücks-Ei: +1 je K.o., auch das doppelt
  { const r = neu('fabi'); r.phase = 'pick'; CL.skipPick(r); assert.deepEqual(r.team.map(m => m.kp), [2, 1]); } // Training
  { const r = neu('fabi'); r.boosts = [{ k: 'share' }]; const g = CL.shareXp(r, 1); assert.deepEqual([g.id, g.n, r.team[0].kp], ['e1', 2, 2]); } // EP-Teiler
  { const r = neu('fabi'); r.phase = 'boost'; r.boost = { offer: [], candy: 1 }; assert(CL.useCandy(r, 0, PE)); assert.equal(r.team[0].level, 4); assert(!r.team[0].kp); } // Sonderbonbon: genau 1 Level
  { const r = neu('fabi'); r.phase = 'pick'; CL.applyPick(r, { id: 'e1' }); assert.equal(r.team[0].level, 4); } // doppelte Karte: 1 Level
  { const r = neu('fabi'); r.bag = { Fire: 1 }; assert(CL.useStone(r, 'Fire', 0, 'e2', PE)); assert(r.team[0].ep2, 'bleibt nach dem Entwickeln'); assert.equal(r.team[0].level, 3); assert(CL.trainerNote(r, PE.e2, 0).includes('doppelte Erfahrungspunkte')); assert.equal(CL.trainerNote(r, PE.k1, 1), ''); }
  for (const o of [PE, pool0()]) wdh(60, (rnd, i) => { const r = CL.newRun('normal'); r.stage = 10 + i * 2; const t = CL.rivalTeam(r, CL.rank(o), 'fabi', rnd), c = o[t[0].id] || F.extra.find(x => x.id === t[0].id); assert(t.length >= 2 && CL.isStarterLine(c)); assert(t.slice(1).every(e => e.level < t[0].level)); });
}
{ // Freischalten: am Anfang nur Christoph, Henri, Flo und Fabi, alle anderen erst nach einem Sieg gegen sie als Rivale
  const alle = Object.keys(CL.TRAINERS), zu = CL.lockedTrainers([]), frei = [], R = CL.rank(pool()), rnd = ST.rng(4); assert.deepEqual(alle.filter(x => !zu.includes(x)).sort(), ['christoph', 'fabi', 'flo', 'henri']);
  for (const x of zu) assert(CL.TRAINERS[x].rival !== false && CL.RIVAL_TALK[x], x);
  while (CL.lockedTrainers(frei).length) { const r = CL.newRun('normal'); r.stage = 12; const L = CL.lockedTrainers(frei), e = CL.rivalEvent(r, R, rnd, L); assert(L.includes(e.tr) && e.team.length, e.tr); assert(CL.unlockTrainer(frei, e.tr)); assert(!CL.unlockTrainer(frei, e.tr)); }
  assert.deepEqual([...frei].sort(), [...zu].sort());
  assert(CL.TRAINERS.fabi.rival === false && CL.TRAINERS.flo.rival === false); wdh(3000, rnd => { const r = CL.newRun('normal'); r.stage = 12; assert(!CL.FREE_TRAINERS.includes(CL.rivalEvent(r, R, rnd, []).tr), 'nie als Rivale'); }); // Wer von Anfang an frei ist, ist kein Rivale (Jan), auch wenn alle anderen frei sind
}
{ // Rivalen und Sprüche
  const P = pool(k('g1', 'Psychic', { name: 'Nebulak', en: 'Gastly' })), R = CL.rank(P); for (const tr of ['achromas', 'lola', 'pepper', 'heiko']) { assert(CL.RIVAL_TALK[tr].q && CL.RIVAL_TALK[tr].win && CL.RIVAL_TALK[tr].lose); wdh(40, (rnd, i) => { const r = CL.newRun('normal'); r.stage = 10 + i * 3; const t = CL.rivalTeam(r, R, tr, rnd); assert(t.length >= 2); if (tr === 'pepper') assert(t.every(e => CL.ITEMS[e.berry].berry)); if (tr === 'lola') assert(CL.isMimikyu(CL.TRAINERS.lola.extra.find(c => c.id === t[0].id))); }); }
}
{ // Heiko: Steine 30 % öfter (Stufe 3 bis 49)
  const lauf = tr => { let z = 0; wdh(6000, rnd => { const r = CL.newRun('normal', tr); r.start = null; for (let w = 3; w < 49; w++) { r.stage = w + 1; r.wins = w; if (rnd() < CL.eventChance(r)) { if (CL.rollEvent(r, rnd).type === 'stone') z++; r.evSince = 0; } else r.evSince = (r.evSince || 0) + 1; } }); return z / 6000; };
  const a = lauf('norman'), b = lauf('heiko'); console.log('Steine je Run bis Stufe 49: ' + a.toFixed(2) + ' → Heiko ' + b.toFixed(2) + ' (+' + ((b / a - 1) * 100).toFixed(0) + ' %)'); assert(Math.abs(b / a - 1.3) < 0.03, 'Steine');
}
console.log('Trainer: alles in Ordnung');

const N = +process.argv[2]; if (N) { // Siege des eigenen Teams ohne und mit Fähigkeit, gleiche Teams
  const mess = (n, mit, bau) => { const w = [0, 0]; for (let i = 0; i < N; i++) for (const m of [0, 1]) { const R = ST.rng(i * 17 + 3), C = Array.from({ length: 2 * n }, (_, j) => { const t = T[Math.floor(R() * 9)], c = { ...(bau ? bau(j, R) : null) || k('c' + j, t, { hp: 60 + Math.floor(R() * 60), dmg: 30 + Math.floor(R() * 60) }), pick: R() < 0.5 ? 1 : 0, id: 'c' + j, team: j < n ? 'p' : 'e' }; return j < n && m ? { ...c, ...mit(c, j) } : c; });
    if (B.simulate(C, ST.rng(i + 1), { teams: true, arena: ['classic', 'route', 'forest'][i % 3], limit: 60 }).winTeam === 'p') w[m]++; } return n + ' gegen ' + n + ': ' + w.map(x => (x / N * 100).toFixed(0) + ' %').join(' → '); };
  const tr = t => c => CL.trainerMods({ trainer: t }, c, 0), BE = Object.keys(CL.ITEMS).filter(x => CL.ITEMS[x].berry), X = CL.GYMS2.bensvenja.extra;
  for (const [lo, hi] of [[1, 8], [5, 8], [25, 30]]) console.log('Achromas, Level ' + lo + ' statt ' + hi, mess(5, (c, j) => j ? {} : { lvTo: hi }, (j, R) => ({ ...k('c' + j, T[Math.floor(R() * 9)], { hp: 60 + Math.floor(R() * 60), dmg: 30 + Math.floor(R() * 60) }), level: j ? hi : lo })));
  if (process.argv[3] !== 'achromas') for (const n of [1, 3, 5]) { console.log('Lola', mess(n, tr('lola'))); console.log('Pepper, je 1 zufällige Beere', mess(n, (c, j) => ({ twoB: true, berry: BE[(j * 3 + c.hp) % BE.length] }))); console.log('Pepper, Sinel- und Tsitrubeere', mess(n, () => ({ twoB: true, berry: 'berry', berry2: 'sitrus' }))); console.log('Pepper, je 2 zufällige', mess(n, (c, j) => ({ twoB: true, berry: BE[(j * 3 + c.hp) % BE.length], berry2: BE[(j * 3 + c.hp + 1 + c.dmg % (BE.length - 1)) % BE.length] }))); if (n > 1) console.log('Ben & Svenja (Lunastein und Sonnfel im Team)', mess(n, tr('bensvenja'), (j, R) => j === 0 ? X[Math.floor(R() * 3)] : j === 1 ? X[3 + Math.floor(R() * 3)] : null)); }
}
