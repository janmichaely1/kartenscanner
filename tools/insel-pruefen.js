// Prüft die Inselroute: Wasser-Pokémon gehen am Rand nicht unter, alle anderen schon, die Flut reicht nur über den äußeren Strand. node tools/insel-pruefen.js [Ordner mit altem Stand]
const path = require('path'), B = require('../battle.js'), AR = require('../arenas.js'), ST = require('../skilltree.js'), { karte, TY } = require('./skills-pruefen.js');
let n = 0, falsch = 0; const ok = (x, s) => { n++; if (!x) { falsch++; console.log('FALSCH: ' + s); } };
// 1. Über den Rand gestoßen, aus allen Richtungen
const stoss = (o, arena, w) => {
  const s = new B.Sim([karte(1, 'p', { id: 'a', hp: 900, ...o }), karte(5, 'e', { id: 'b', hp: 900 })], ST.rng(w + 3), { teams: true, arena, off: [] }), f = s.slots.find(x => x && x.id === 'a'), g = s.slots.find(x => x && x.id === 'b');
  for (let i = 0; i < 30; i++) s.step(1 / 30); const [cx, cy] = AR.shapeCenter(s.arena.feet), u = Math.cos(w), v = Math.sin(w); let r = 0; while (AR.inShape(s.arena.feet, cx + u * (r + 1), cy + v * (r + 1))) r++; s.rocks.length = 0;
  f.x = cx + u * (r - 2); f.y = cy + v * (r - 2); f.dash = null; f.hop = null; f.liftUntil = 0; f.kb = { vx: u * 120, vy: v * 120, until: s.t + 0.4, src: g }; let schwamm = false, weit = 0; g.next = Infinity; for (const m of g.moves) m.next = Infinity; // der Gegner greift nicht an, sonst stößt er den Schwimmer nach dem Landen gleich noch einmal ins Wasser
  for (let i = 0; i < 90; i++) { const x = f.x, y = f.y; s.step(1 / 30); if (f.swim) { schwamm = true; if (!AR.inShape(AR.growShape(s.arena.swim, 0.5), f.x, f.y)) weit++; } if (f.fallT) break; }
  return { fiel: !!f.fallT, schwamm, weit, land: AR.inShape(AR.growShape(s.arena.feet, 0.5), f.x, f.y), frei: !f.swim };
};
for (let i = 0; i < 24; i++) { const w = i / 24 * Math.PI * 2;
  const a = stoss({ type: 'Water', name: 'Squirtle', en: 'Squirtle' }, 'island', w); ok(!a.fiel && a.schwamm && a.land && a.frei && !a.weit, 'Wasser, Richtung ' + i + ': ' + JSON.stringify(a));
  const b = stoss({ type: 'Fire', name: 'Vulpix', en: 'Vulpix' }, 'island', w); ok(b.fiel && !b.schwamm, 'Feuer, Richtung ' + i + ': ' + JSON.stringify(b));
  const c = stoss({ type: 'Water', name: 'Squirtle', en: 'Squirtle' }, 'bridge', w); ok(c.fiel && !c.schwamm, 'Himmelsbrücke, Wasser, Richtung ' + i + ': ' + JSON.stringify(c)); }
// 2. Flut: Mitte und Palmen trocken, Strand nass
{ const s = new B.Sim([karte(1, 'p'), karte(0, 'e')], ST.rng(1), { teams: true, arena: 'island' }), E = s.env; let nass = 0, land = 0; for (let x = -10; x < 226; x += 2) for (let y = 90; y < 298; y += 2) if (AR.inShape(s.arena.feet, x, y)) { land++; if (E.inTide(x, y)) nass++; } console.log('Flut bedeckt ' + (nass / land * 100).toFixed(0) + ' % der Insel'); ok(nass / land < 0.32, 'Flut zu weit'); for (const o of AR.ARENAS.island.obst) ok(!E.inTide(o.x, o.y), o.kind + ' steht in der Flut'); }
// 3. Kämpfe laufen durch; andere Arenen wie im alten Stand
const kampf = (X, s, arena) => { const R = ST.rng(s + 5), C = Array.from({ length: 6 }, (_, i) => karte(Math.floor(R() * TY.length), i < 3 ? 'p' : 'e', { id: 'k' + s + i })), q = X.simulate(C, ST.rng(s), { teams: true, arena, limit: 90 }); return q; };
const M = B, alt = process.argv[2] && require(path.resolve(process.argv[2], 'battle.js')), sig = q => JSON.stringify([q.t, q.slots.map(x => x && [x.hp, x.x, x.y])]);
if (alt) { let g = 0, z = 0; for (const a in AR.ARENAS) if (a !== 'island') for (let s = 0; s < 12; s++) { z++; if (sig(kampf(M, s, a)) === sig(kampf(alt, s, a))) g++; } console.log('Andere Arenen unverändert: ' + g + ' von ' + z); ok(g === z, 'andere Arena verändert'); }
for (const [name, X] of [['neu', M], ...(alt ? [['alt', alt]] : [])]) { let p = 0, T = 0, raus = 0, wasser = 0; const N = 1000; for (let s = 0; s < N; s++) { const q = kampf(X, s, 'island'); if (q.winTeam === 'p') p++; T += q.t; for (const f of [...q.ko, ...q.slots]) if (f && f.fallT) { raus++; if (f.ck === 'water' && !f.abyssT) wasser++; } } console.log('Insel ' + name + ': ' + (p / N * 100).toFixed(1) + ' % Siege links, ' + (T / N).toFixed(1) + ' s je Kampf, ' + (raus / N).toFixed(2) + ' ins Meer je Kampf, davon Wasser-Pokémon insgesamt ' + wasser); if (name === 'neu') ok(!wasser, 'Wasser-Pokémon untergegangen'); }
console.log(falsch ? falsch + ' von ' + n + ' falsch' : 'Alles richtig (' + n + ' Prüfungen)'); process.exit(falsch ? 1 : 0);
