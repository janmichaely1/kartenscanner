// Prüft Latias und Latios (lati.js): Häufigkeit, Zuschauen, Flug und Windstoß, Antippen, Herausforderung, Fang.  Aufruf: node tools/lati-pruefen.js [Bildordner] · nur Regeln: --regeln
// Der zweite Teil braucht Playwright und das Netz (Kartenbilder von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), Lati = require('../lati.js'), LI = require('../liga.js');
const M = (id, x) => ({ id, level: 20, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, stage: 330, wins: 329, phase: 'fight', event: null, region: 3, team: [M('a'), M('b', { level: 30 })], bank: [], ...x });
const zufall = n => { n = n * 7919 % 2147483647 || 1; for (let i = 0; i < 5; i++) n = n * 16807 % 2147483647; return () => (n = n * 16807 % 2147483647) / 2147483647; };
const KARTEN = Object.values(LI.CHAMPS).flatMap(C => [...C.ace, ...C.extra]), TIERE = Object.keys(Lati.TIERE);
function kampf(s, arena, tun) {
  const z = zufall(s), sim = new B.Sim(Array.from({ length: 10 }, (_, i) => ({ ...KARTEN[z() * KARTEN.length | 0], id: 'x' + i, team: i < 5 ? 'p' : 'e', level: 40 })), z, { teams: true, arena, off: [], wx: null, limit: 60 }), ev = [];
  const L = sim.lati = new Lati.Besuch(sim, B.makeFighter(CL.latiGast(lauf(), TIERE[s % 2], z)), z); let i = 0;
  while (!sim.done && i++ < 4000) { if (tun) tun(L, sim); sim.step(0.034); for (const e of sim.events) if (e.e === 'lati') ev.push(e); sim.events.length = 0; assert(!sim.slots.includes(L.f) && !sim.alive().includes(L.f), 'steht nie im Ring'); for (const q of sim.slots) if (q) assert(Number.isFinite(q.x + q.y + q.hp)); }
  assert(sim.done); return { sim, L, ev, t: a => ev.find(e => e.art === a)?.t };
}
// Auslosung: 5 % der normalen Kämpfe in Hoenn
const da = (x, n = 3000) => Array.from({ length: n }, (_, i) => CL.latiLos(lauf(x), zufall(i + 1))).filter(Boolean);
for (const x of [{ region: 1 }, { region: 2 }, { region: undefined }, { elite: true }, { geist: {} }, { gym: { type: 'Fire' } }, { rocket: { team: [] } }, { beg: { art: 'weg' } }, { lati: { hab: TIERE } }]) assert.equal(da(x).length, 0, JSON.stringify(x));
{ const L = da({}, 20000); assert(Math.abs(L.length / 20000 - 0.05) < 0.007, 'rund 5 %: ' + L.length / 20000); assert.equal(new Set(L).size, 2); assert(!da({ lati: { hab: ['latios'] } }, 20000).includes('latios')); }
{ let a = 0; const z = zufall(9); for (let i = 0; i < 20000; i++) { const g = CL.latiGast(lauf(), 'latias', z); assert(g.shiny); a += g.animatic; } assert(Math.abs(a / 20000 - 0.05) < 0.007, 'Animatic rund 5 %'); }
// Zuschauen und Flug in allen Arenen
let n = 0, st = 0, raus = 0; const arenen = Object.keys(B.ARENAS);
for (let s = 1; s <= 160; s++) { const q = kampf(s, arenen[s % arenen.length]), r = q.t('rein'), f = q.t('flug'); if (r == null) continue; assert(r >= 3 && r <= 8.1);
  if (f != null) { n++; assert(Math.abs(f - r - 1.75) < 0.08, 'schaut 1,5 s zu: ' + (f - r)); st += q.ev.filter(e => e.art === 'stoss').length; for (const e of q.ev) if (e.art === 'stoss' && e.b.fallT && e.b.fallT - e.t < 0.3) raus++; } }
assert(n > 100 && st > n); console.log('ok    ' + n + ' Flüge in ' + arenen.length + ' Arenen, im Schnitt ' + (st / n).toFixed(1) + ' Pokémon angestoßen, ' + raus + ' dabei aus dem Ring gefallen'); assert(raus <= 1);
// Stoß: leicht zur Seite (Strecke gemessen ohne andere Bewegung)
{ const q = kampf(3, 'classic', (L, sim) => { if (L.art === 'blick' && !L.m) { L.m = true; const a = sim.alive()[0]; a.x = 100; a.y = 150; const o = { x: a.x, y: a.y }; sim.knock(a, 0, 1, 24); sim.probe = Math.hypot(a.kb.vx, a.kb.vy) * 0.28; } }); assert(q.sim.probe > 8 && q.sim.probe < 30, 'Stoß ' + q.sim.probe); }
// Antippen: fliegt sofort, je Tipp 10 %, auch im Flug
{ const q = kampf(4, 'classic', L => { if (L.art === 'blick' && !L.tipps) { assert(L.trifft(L.f.x, L.f.y - 43)); assert(!L.trifft(L.f.x + 90, L.f.y)); L.tipp(); assert.equal(L.art, 'flug'); } }); assert(q.t('flug') - q.t('rein') < 0.4); assert.equal(q.L.tipps, 1); assert(!q.L.da() && !q.L.tipp(), 'danach zählt kein Tipp mehr'); }
{ const z = zufall(5), N = 20000; let e = 0, d = 0; for (let i = 0; i < N; i++) for (const k of [1, 3]) { const L = new Lati.Besuch({ t: 0, events: [], arena: {} }, { x: 50, y: 50 }, z); L.art = 'blick'; for (let j = 0; j < k; j++) L.tipp(); if (L.ruf) k === 1 ? e++ : d++; } assert(Math.abs(e / N - 0.1) < 0.01, 'ein Tipp 10 %: ' + e / N); assert(Math.abs(d / N - 0.271) < 0.015, 'drei Tipps 27 %: ' + d / N); }
// Herausforderung: kommt vor Kartenwahl und Event, danach geht es genau dort weiter
const sieg = (r, z) => { CL.afterWin(r, { ko: [], kills: {} }, z); return { phase: r.phase, event: r.event, boost: r.boost || null }; }, karten = Object.values(Lati.TIERE);
for (const ani of [false, true]) for (const k of TIERE) { const r = lauf(), z = zufall(7), c = Lati.TIERE[k], vor = sieg(r, z); assert.equal(vor.phase, 'pick'); r.event = vor.event = { type: 'wheel' };
  const b = CL.latiRuf(r, k, ani, z); assert(b); assert.equal(r.phase, 'fight'); assert.equal(CL.kampfArena(r), r.arena || 'classic'); assert.equal(CL.begVon(r).gegner, c.kurz);
  const [e] = CL.enemies(r, KARTEN, z); assert(e.elite && e.shiny && e.hpMul === 4 && e.moves[1] && !!e.animatic === ani); assert.equal(e.level, CL.eliteLevel(r)); assert.equal(e.level, 45);
  const st = r.stage, w = r.wins; CL.afterBeg(r, { ko: [], kills: {} }, true, z); assert.equal(r.stage, st); assert.equal(r.wins, w); assert.equal(r.event.lati, k); assert(r.event.leg.shiny && !!r.event.leg.ani === ani); assert.deepEqual(r.lati.hab, [k]);
  const q = JSON.parse(JSON.stringify(r)); CL.endEvent(q); assert.equal(q.phase, 'pick', 'ziehen lassen: weiter mit der Kartenwahl'); assert.equal(q.event.type, 'wheel'); assert(!q.latiZu);
  CL.takeLegend(r); const m = r.team.find(x => x.id === c.id); assert(m && m.shiny && !!m.animatic === ani && !m.elite && !m.hpMul); assert.equal(m.moves.length, ani ? 2 : 1); assert.equal(r.phase, 'pick'); assert.equal(r.event.type, 'wheel'); assert(!r.latiZu && !r.offer && !r.beg); assert(r.gast[c.id]); }
// volles Team und voller Pokéball: erst entscheiden, dann weiter
{ const r = lauf({ team: ['a', 'b', 'c', 'd', 'e'].map(i => M(i)), bank: [] }), z = zufall(8); sieg(r, z); r.event = null; CL.latiRuf(r, 'latias', false, z); CL.afterBeg(r, {}, true, z); CL.takeLegend(r); assert.equal(r.phase, 'pick'); assert.equal(r.offer.length, 1); assert(r.latiZu); CL.applyPick(r, r.offer[0], null, true); assert(!r.latiZu && !r.offer && r.phase === 'pick'); assert.equal(r.bank.length, 1); }
// Niederlage: kein Leben, keine Stufe, er kann wiederkommen. Nuzlocke: Gefallene sind weg
{ const r = lauf(), z = zufall(11); sieg(r, z); r.event = null; CL.latiRuf(r, 'latios', false, z); const l = r.losses, s = r.stage; CL.afterBeg(r, { ko: ['a', 'b'] }, false, z); assert.equal(r.losses, l); assert.equal(r.stage, s); assert.equal(r.team.length, 0); assert.equal(r.phase, 'pick'); assert(!r.latiZu && !r.beg && !(r.lati?.hab || []).length); }
// nach einer Niederlage im normalen Modus, abgebrochen, Run vorbei
{ const r = lauf({ mode: 'normal' }), z = zufall(12); CL.afterLoss(r, z); CL.latiRuf(r, 'latias', false, z); CL.afterBeg(r, {}, false, z); assert(['fight', 'event'].includes(r.phase)); assert(!r.latiZu); }
{ const r = lauf(), z = zufall(13); sieg(r, z); r.event = null; CL.latiRuf(r, 'latias', false, z); CL.fightLive(r, r.beg.team, 2); CL.abortFight(r); assert(r.beg && r.phase === 'fight' && r.latiZu, 'derselbe Kampf noch einmal'); CL.fightLive(r, r.beg.team, 2); r.live.ko = ['a', 'b']; CL.abortFight(r); assert(!r.beg && !r.latiZu); assert.equal(r.phase, 'pick'); }
{ const r = lauf({ phase: 'over' }); assert.equal(CL.latiRuf(r, 'latias', false, zufall(1)), null); }
// Schätze aus dem Kampf davor werden zuerst verteilt
{ const r = lauf(), z = zufall(14); sieg(r, z); r.event = null; CL.latiRuf(r, 'latias', false, z); CL.fundeRein(r, [{ k: 'item', von: 'a' }], z); assert.equal(r.event.found, 'schatz'); CL.endEvent(r); assert.equal(r.phase, 'fight'); assert.equal(r.beg.art, 'lati'); assert(r.latiZu); }
console.log('ok    Häufigkeit, Antippen, Herausforderung, Fang, Niederlage, Abbruch');
if (!process.argv.includes('--regeln')) require('./lati-bild.js');
