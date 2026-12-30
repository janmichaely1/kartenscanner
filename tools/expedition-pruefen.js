// Prüft die Expedition ins Unterirdische (Wand, Werkzeuge, Funde, Bonbons, Ausbeute): node tools/expedition-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js'), G = require('../grabung.js'), R = Math.random;
const P = { a: { id: 'a', type: 'Fire' }, b: { id: 'b', type: 'Water' } }, M = (id, level = 5) => ({ id, level, moves: [null], kos: 0 });
const lauf = (x = {}) => ({ ...CL.newRun('normal'), stage: 30, wins: 29, phase: 'event', team: [M('a'), M('b')], bank: [M('c')], boosts: [], event: { type: 'dig' }, ...x });
const E = run => Object.values(CL.skillOf(run).f).reduce((a, b) => a + b, 0);
{ let zwei = 0; const N = 20000; for (let i = 0; i < N; i++) { const r = lauf(); assert(CL.digStart(r, R, P)); assert(!CL.digStart(r, R, P), 'nur einmal'); const e = r.event, en = e.I.filter(f => f.k === 'energy'), c = e.I.flatMap(f => f.c);
    assert.equal(e.T.length, 36); assert(e.T.every(t => t >= 1 && t <= 3)); assert.equal(new Set(c).size, c.length, 'Funde überlappen nicht'); assert(c.every(q => q >= 0 && q < 36)); assert.equal(e.I.length - en.length, 3); for (const f of e.I) { const X = f.c.map(q => q % 6), Y = f.c.map(q => q / 6 | 0); assert((Math.max(...X) - Math.min(...X) + 1) * (Math.max(...Y) - Math.min(...Y) + 1) === f.c.length, 'Fund ragt über den Rand'); }
    assert(en.every(f => ['Fire', 'Water'].includes(f.t)), 'passt zum Team'); if (en.length === 2) { zwei++; assert.notEqual(en[0].t, en[1].t); } } assert(Math.abs(zwei / N - 0.5) < 0.02); }
{ // Werkzeuge und Kosten
  const r = lauf(); CL.digStart(r, R, P); const e = r.event; e.T.fill(3); e.I = [{ k: 'candy', c: [0, 1] }];
  let z = CL.digHit(r, 14); assert.equal(e.k, 9); assert.equal(e.T[14], 1); for (const j of [8, 13, 15, 20]) assert.equal(e.T[j], 2); assert.equal(e.T[7], 3); assert.equal(z.ab.length, 5);
  assert(CL.digTool(r, 'hammer')); CL.digHit(r, 28); assert.equal(e.k, 7); assert.deepEqual([27, 28, 29, 21, 22, 23, 33, 34, 35].map(j => e.T[j]), [1, 1, 1, 2, 1, 2, 2, 1, 2]);
  e.T.fill(0); e.T[35] = 1; e.T[0] = 1; assert.equal(CL.digHit(r, 14), null, 'offene Felder kosten nichts'); assert.equal(e.k, 7); assert(!CL.digTool(r, 'bagger'));
  e.k = 1; e.w = 'hammer'; CL.digHit(r, 35); assert.equal(e.k, 0); assert.equal(e.ende, 'zu'); assert.equal(CL.digHit(r, 0), null, 'nach dem Einsturz geht nichts mehr'); assert.equal(e.bon, 0); CL.endEvent(r); assert.equal(r.phase, 'fight'); }
{ // Funde: Energie sofort, Bonbons danach verteilen, auch an den Pokéball
  const r = lauf(); CL.digStart(r, R, P); const e = r.event; e.T.fill(1); e.I = [{ k: 'energy', t: 'Fire', c: [0, 1, 6, 7] }, { k: 'candy', c: [3, 4] }]; e.T[7] = 2; const v = E(r);
  CL.digHit(r, 0); assert.equal(E(r), v); CL.digHit(r, 7); assert.equal(E(r), v + 1); assert(!CL.digCandy(r, 0), 'erst nach dem Graben'); CL.digHit(r, 3); assert.equal(e.ende, 'alles'); assert.equal(e.bon, 1); assert(CL.digCandy(r, -1)); assert.equal(r.bank[0].level, 6); assert(!r.event && r.phase === 'fight'); }
{ // Ausbeute: mit Bedacht (rat, die KI) und blind
  for (const klug of [1, 0]) { let en = 0, lv = 0, all = 0; const N = 4000; for (let i = 0; i < N; i++) { const r = lauf(); CL.digStart(r, R, P); const e = r.event; let n = 0; while (!e.ende) { assert(++n < 200); if (klug) { const z = G.rat(e); CL.digTool(r, z.w); assert(CL.digHit(r, z.i)); } else CL.digHit(r, Math.floor(R() * 36)); } en += e.I.filter(f => f.da && f.k === 'energy').length; lv += e.bon; all += e.ende === 'alles'; }
    console.log((klug ? 'mit Bedacht' : 'blind') + ': ' + (en / N).toFixed(2) + ' Energien, ' + (lv / N).toFixed(2) + ' Level, alles gefunden ' + (all / N * 100).toFixed(0) + ' %'); if (klug) assert(en / N > 1 && en / N < 1.5 && lv / N > 1.6 && lv / N < 2.6); } }
{ let n = 0; const N = 3000; for (let i = 0; i < N; i++) { const r = { ...CL.newRun('nuzlocke'), start: null, team: [M('a')], phase: 'fight' }; while (r.stage <= 100) { r.phase = 'fight'; r.event = r.gym = null; r.gymNext = false; CL.afterWin(r, { ko: [] }, R); if (r.event && r.event.type === 'dig') n++; } } console.log('je 100 Stufen ' + (n / N).toFixed(2) + ' Expeditionen'); }
console.log('Alles richtig');
