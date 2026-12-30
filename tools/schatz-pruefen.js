// Prüft die Funde aus Schätzen in Cardlocke (Sonderbonbons, Items): node tools/schatz-pruefen.js
const assert = require('node:assert'), B = require('../battle.js'), AR = require('../arenas.js'), CL = require('../cardlocke.js'), R = Math.random;
const nah = (a, b, d, m) => assert(Math.abs(a - b) < d, m + ': ' + a);
const M = id => ({ id, level: 5, moves: [null], kos: 0 }), lauf = (x = {}) => ({ ...CL.newRun('normal'), stage: 30, wins: 29, phase: 'fight', event: null, team: [M('a'), M('b')], bank: [M('c')], boosts: [], ...x });
const karten = () => Array.from({ length: 4 }, (_, i) => ({ id: 'k' + i, name: 'K' + i, type: 'Fire', hp: 100, dmg: 50, team: i < 2 ? 'p' : 'e' }));
const kampf = o => { const s = new B.Sim(karten(), R, { arena: 'wreck', teams: true, ...o }); for (let i = 0; i < 40; i++) s.step(0.05); return s; };
{ // Anteile
  const s = kampf(), z = {}, N = 40000; for (let i = 0; i < N; i++) { const k = s.env.schatz(); z[k] = (z[k] || 0) + 1; }
  nah(z.item / N, 0.1, 0.01, 'Items'); nah(z.bonbon / N, 0.4, 0.015, 'Bonbons'); nah(z.mix / N, 0.5, 0.015, 'Beeren'); }
{ // jeder Schatz gibt drei Fundstücke, im Turnier wie bisher die alten Objekte
  for (const id in AR.ARENAS) for (const ffa of [false, true]) {
    if (!(AR.ARENAS[id].obst || []).some(o => o.secret === 'loot')) continue;
    for (let i = 0; i < 15; i++) { const s = new B.Sim(karten(), R, { arena: id, teams: true, ffa, off: [] }), o = s.rocks.find(o => o.secret === 'loot'); s.env.picks.length = 0; s.hitObst(o, 1e6, s.alive()[0], o.only[0]); const L = s.env.picks.map(p => p.k); assert.equal(L.length, 3, id + ': ' + L); for (const k of L) assert(ffa ? ['heal', 'power', 'shield'].includes(k) : AR.BERRY_COL[k] || AR.FUND_COL[k], id + ': ' + k); } } }
{ // nur eigene Pokémon sammeln Funde ein
  const s = kampf(), p = s.alive().find(f => f.team === 'p'), e = s.alive().find(f => f.team === 'e'); assert(s.env.wants(p, 'bonbon') && !s.env.wants(e, 'bonbon'));
  for (const [f, n] of [[e, 1], [p, 0]]) { s.env.picks.length = 0; s.env.picks.push({ k: 'item', x: f.x, y: f.y, t0: -9, until: Infinity }); for (const q of s.alive()) if (q !== f) q.x = q.y = -500; s.env.step(0.001); assert.equal(s.env.picks.length, n, f.team); }
  assert.deepEqual(s.funde, [{ k: 'item', von: p.cid }]); }
{ // Reihenfolge: Funde zuerst, danach geht es genau dort weiter, auch nach Speichern und Laden
  for (const zu of [{ phase: 'pick' }, { phase: 'fight' }, { phase: 'event', event: { type: 'wonder' } }, { phase: 'boost', boost: { offer: [{ k: 'pin' }], next: 'fight' } }]) {
    let r = lauf(zu); const L = CL.fundeRein(r, [{ k: 'bonbon', von: 'a' }, { k: 'item', von: 'b' }, { k: 'bonbon', von: 'a' }], R); r = JSON.parse(JSON.stringify(r));
    assert.equal(L.length, 2); assert.equal(L[0].n, 2); assert(CL.ITEMS[L[1].k] && !CL.ITEMS[L[1].k].berry && !CL.ITEMS[L[1].k].life);
    assert.equal(r.phase, 'boost'); assert(!r.event); CL.useCandy(r, 1); CL.useCandy(r, -1); assert.equal(r.team[1].level, 6); assert.equal(r.bank[0].level, 6);
    assert.equal(r.phase, 'event'); assert.equal(r.event.found, 'schatz'); assert.equal(r.event.von, 'b'); assert(!r.boost); CL.buyItem(r, r.event.pick, 0); CL.endEvent(r); assert.equal(r.team[0].item, L[1].k);
    assert.equal(r.phase, zu.phase); assert.deepEqual(r.event, zu.event || null); assert.deepEqual(r.boost, zu.boost || null); assert(!r.fundZu && !r.funde); } }
{ // ohne Funde, nach dem Ende des Runs und ohne Team ändert sich nichts
  for (const [x, f] of [[{}, undefined], [{}, []], [{ phase: 'over' }, [{ k: 'bonbon', von: 'a' }]], [{ team: [], phase: 'pick' }, [{ k: 'item', von: 'a' }]]]) { const r = lauf(x), v = JSON.stringify(r); assert.equal(CL.fundeRein(r, f, R).length, 0); assert.equal(JSON.stringify(r), v); } }
console.log('Alles richtig');
