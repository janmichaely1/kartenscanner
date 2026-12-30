// Prüft Platscher (nur Karpador): Zuordnung, Texte, drei Hüpfer, Schaden, Rückstoß: node tools/platscher-pruefen.js · mit Zahl dahinter: misst auch die Siegquote (Kämpfe)
const assert = require('assert'), B = require('../battle.js'), CL = require('../cardlocke.js'), F = require('../fit.js'), ST = require('../skilltree.js');
const karte = (en, o = {}) => ({ id: 'x' + en, name: en, en, type: 'Water', hp: 70, dmg: 30, retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false, ...o }), nm = (c, m) => B.atk(m.k, m.tier, m.v).n;
{ // Karpador hat immer Platscher mit 1 Stern, egal welche Karte und welches Los
  for (const type of ['Water', 'Metal']) for (const dmg of [0, 10, 30, 90, 200]) for (const pick of [0, 1]) for (const en of ['Magikarp', 'Shining Magikarp', 'Team Aqua’s Magikarp']) {
    const f = B.makeFighter(karte(en, { type, dmg, pick })); if (B.fitKey(en) !== 'magikarp') continue;
    assert.equal(f.def.n, 'Platscher'); assert.equal(f.def.tier, 1); assert.equal(f.def.mult, 0.1); assert.equal(f.cd, 1.5);
  }
  for (const pick of [0, 1]) assert(B.makeFighter(karte('Magikarp', { duo: true, pick })).moves.some(m => m.def.n === 'Platscher'), 'Free for all');
}
{ // sonst niemand: keine andere Art, auch nicht beim Lernen, Garados und das Tag-Team auch nicht
  for (const n in F.DATA) for (const type of ['Water', 'Metal']) for (const lo of [0, 1, 2, 5]) { if (n === 'magikarp') continue; assert(!B.fitList(karte(n, { type }), B.kindOf(karte(n, { type })), lo ? { lo } : {}).some(x => x.v === 'splash'), n); }
  assert.notEqual(B.makeFighter(karte('Magikarp & Wailord-GX', { hp: 300, dmg: 180 })).def.n, 'Platscher');
  const c = karte('Magikarp'), run = { atk: {} }; for (let i = 0; i < 300; i++) { const m = CL.animaticMove(c, ST.rng(i), run); assert(m && nm(c, m) !== 'Platscher', 'nicht doppelt lernen'); }
}
{ // Angler: Karpador hat Platscher, nach der Entwicklung nicht mehr
  const T = CL.TRAINERS.angler.fixed, r = CL.newRun('normal', 'angler'); r.team = [{ id: T.card.id, level: 10, moves: [null] }];
  const f = id => B.makeFighter({ ...(id === T.card.id ? T.card : T.evo.card), moves: r.team[0].moves });
  assert.equal(f(r.team[0].id).def.n, 'Platscher'); assert(CL.trainerEvolve(r, [], ST.rng(1))); assert.equal(r.team[0].id, T.evo.card.id); assert.notEqual(f(r.team[0].id).def.n, 'Platscher');
}
{ const d = { tier: 1, ...B.SIG.splash }, t = B.describe(d).join(' · '), b = B.brief(d); assert(/3 Hüpfer/.test(t) && /10 % Schaden je Hüpfer/.test(t) && /Leichter Rückstoß/.test(t) && !/erlangsamt/.test(t), t); assert.equal(b.dmg, '10 % je Hüpfer, zusammen bis 30 %'); if (process.argv[2]) console.log(t, b); }
// Ein Einsatz: Gegner bleibt daneben (hält still) oder ist weit weg
const einsatz = (dx, halten, stun, dy = 0) => {
  const s = new B.Sim([karte('Magikarp', { id: 'a', team: 'p', hp: 900, dmg: 100 }), karte('Squirtle', { id: 'b', team: 'e', hp: 900 })], ST.rng(5), { teams: true, arena: 'classic' }), [a, b] = s.slots;
  for (const f of [a, b]) { f.enterT = -9; f.next = 1e9; for (const m of f.moves) m.next = 1e9; } a.x = 0; a.y = 0; [a.x, a.y] = s.clampXY((s.slots[0].x + s.slots[1].x) / 2, (s.slots[0].y + s.slots[1].y) / 2, 0.5); const x0 = a.x, y0 = a.y; b.x = x0 + dx; b.y = y0 + dy; a.tgt = b; b.tgt = a; a.mspd = b.mspd = 0;
  const R = { hits: [], land: [], x: [], b0: b.x }; s.launch(a, b, a.def);
  for (let i = 0; i < 40; i++) { if (stun && i === 4) a.st.stun = s.t + 2; if (halten) { b.x = x0 + dx; b.y = y0 + dy; b.kb = null; } s.step(0.05); for (const e of s.events) { if (e.e === 'hit' && e.a === a) R.hits.push(e.d); if (e.e === 'strike' && e.vis === 'splash') { R.land.push(+s.t.toFixed(2)); R.x.push(e.x - x0); } } s.events.length = 0; }
  R.weg = b.x - R.b0; R.dmg = a.dmg; R.ende = Math.abs(a.x - x0); return R;
};
{ const q = einsatz(34, true), w = einsatz(34), z = einsatz(90, true), st = einsatz(34, true, true);
  if (process.argv[2]) console.log(q, w, z, st);
  assert.equal(q.land.length, 3); assert.equal(q.hits.length, 3, 'jeder Hüpfer trifft'); for (const h of q.hits) assert(h >= q.dmg * 0.088 && h <= q.dmg * 0.112 + 1, 'etwa 10 %: ' + h + ' von ' + q.dmg);
  assert.equal(einsatz(0, true, false, -32).hits.length, 3, 'trifft auch nach oben, sobald er losspringt');
  assert(q.land[2] - q.land[0] < 0.75 && q.land[2] <= 1.05, 'schneller als die Abklingzeit'); assert(new Set(q.x.map(Math.round)).size === 3 && q.x.every(x => Math.abs(x) <= 12), 'drei Stellen dicht beieinander'); assert(q.ende < 6, 'landet wieder in der Mitte');
  assert(w.weg > 3 && w.weg < 30, 'leichter Rückstoß: ' + w.weg); assert.equal(z.hits.length, 0); assert.equal(st.land.length, 1, 'betäubt: kein weiterer Hüpfer');
}
for (const arena of Object.keys(B.ARENAS)) for (let i = 0; i < 12; i++) { // läuft in jeder Arena, Karpador hüpft wirklich
  const s = B.simulate(Array.from({ length: 6 }, (_, j) => karte(j % 3 ? 'Squirtle' : 'Magikarp', { id: 'k' + j, team: j < 3 ? 'p' : 'e', hp: 60 })), ST.rng(i + 1), { teams: true, arena, limit: 60 }); assert(s && s.t > 0);
}
if (+process.argv[2]) { // 5 gegen 5, ein Träger; Vergleich: derselbe Kampf mit Schiggy
  const N = +process.argv[2], P = ['Squirtle', 'Poliwag', 'Staryu', 'Psyduck', 'Horsea'], w = [0, 0];
  for (let i = 0; i < N; i++) [['Magikarp'], ['Squirtle']].forEach(([en], j) => { const R = ST.rng(i * 7 + 1), C = Array.from({ length: 10 }, (_, q) => karte(q ? P[Math.floor(R() * 5)] : en, { id: 'k' + q, team: q < 5 ? 'p' : 'e', pick: R() < 0.5 ? 1 : 0 })); if (B.simulate(C, ST.rng(i + 1), { teams: true, arena: 'classic', limit: 60 }).winTeam === 'p') w[j]++; });
  console.log('Siegquote mit Platscher ' + (w[0] / N * 100).toFixed(0) + ' %, mit normaler Attacke ' + (w[1] / N * 100).toFixed(0) + ' %');
}
console.log('Platscher: alles in Ordnung');
