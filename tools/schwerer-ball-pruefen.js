// Prüft den Schweren Ball: kein Rückstoß, nichts unterbricht das Ausholen: node tools/schwerer-ball-pruefen.js [alter Stand als Ordner]. Mit altem Stand: Kämpfe ohne Schweren Ball müssen gleich geblieben sein
const path = require('path'), B = require('../battle.js'), ST = require('../skilltree.js'), { karte } = require('./skills-pruefen.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } };
const alle = [...Object.entries(B.ATTACKS).flatMap(([k, l]) => l.map((d, i) => ({ k, tier: i + 1, ...B.atk(k, i + 1) }))), ...Object.entries(B.SIG).map(([v, d]) => ({ tier: 3, ...d }))];
const att = name => { const d = alle.find(d => d.n === name); if (!d) throw new Error('Attacke fehlt: ' + name); return d; };
const STOER = {
  nichts() {}, betaeubt(s, f) { f.st.stun = f.st.root = s.t + 1.5; f.dash = null; }, schlaf(s, f) { f.st.sleep = s.t + 2; f.dash = null; }, hoch(s, f) { s.float(f, 1.5); },
  angst(s, f, g) { f.st.fear = { by: g, until: s.t + 2 }; }, stoss(s, f) { s.knock(f, -1, 0, 60); f.dash = null; },
};
// Ein Einsatz auf einen stehenden Gegner, kurz nach dem Start gestört. Ergebnis: Schaden am Gegner
const einsatz = (name, item, was, X = B) => {
  const d = att(name), s = new X.Sim([karte(9, 'p', { id: 'a', item, hp: 300 }), karte(9, 'e', { id: 'b', hp: 300 })], ST.rng(5), { teams: true, sides: true, arena: 'classic' }); s.rnd = () => 0.5;
  for (let i = 0; i < 100 && s.alive().length < 2; i++) s.step(0.05);
  const a = s.slots.find(f => f && f.team === 'p'), b = s.slots.find(f => f && f.team === 'e');
  for (const f of [a, b]) { f.enterT = -9; f.next = 1e9; for (const m of f.moves) m.next = 1e9; f.maxHp = f.hp = 1e6; }
  const [x, y] = s.clampXY((a.x + b.x) / 2, (a.y + b.y) / 2, 0.4); a.x = x; a.y = y; const ab = Math.min((d.range || 40) * 0.8, 60); b.x = x + ab; b.y = y; a.tgt = b; b.tgt = a; b.mspd = 0; a.retgt = b.retgt = 1e9;
  const bx = b.x; a.def = d; a.k = d.k || a.k; a.trig = 999; a.cur = null; s.attack(a); a.next = 1e9; const h = b.hp; let lauf = 0;
  for (let i = 0; i < 100; i++) { if (i === 2) STOER[was](s, a, b); b.x = bx; b.y = y; b.kb = null; const ax = a.x; s.step(0.05); if (a.st.stun > s.t && !(Math.max(a.castEnd || 0, a.busyUntil || 0) > s.t - 0.06) && i > 10) lauf = Math.max(lauf, Math.abs(a.x - ax)); }
  return { dmg: h - b.hp, lauf };
};
module.exports = { einsatz, STOER, alle };
if (require.main !== module) return;
const zeile = [];
for (const d of alle) {
  if (['trap', 'taunt', 'mirror', 'hand'].includes(d.arch) || ['Flammenmähne', 'Schleifenband'].includes(d.n)) continue; /* laufen nach dem Ausholen lange weiter */ const voll = einsatz(d.n, 'heavy', 'nichts').dmg; if (!voll) continue;
  const mit = [], ohne = []; for (const w of ['betaeubt', 'schlaf', 'hoch', 'angst', 'stoss']) { if (w === 'angst' && d.neu && d.attach && d.arch === 'zone' && !d.cnt3 && d.n !== 'Drachenglut') continue; /* wandert mit dem Träger, der danach wegläuft */ const q = einsatz(d.n, 'heavy', w).dmg; if (q < voll * 0.5) mit.push(w); ok(q >= voll * 0.5, d.n + ' bei ' + w + ': ' + Math.round(q) + ' statt ' + Math.round(voll)); if (einsatz(d.n, null, w).dmg < voll * 0.5) ohne.push(w); }
  if (ohne.length) zeile.push(d.n + ' (' + ohne.join(', ') + ')');
}
console.log('Ohne Schweren Ball gestört: ' + zeile.join(' · '));
ok(zeile.length > 0, 'ohne Item stören Effekte weiter');
ok(einsatz('Krabbhammer', 'heavy', 'betaeubt').lauf < 0.01, 'nach dem Ausholen wirkt die Betäubung');
if (process.argv[2]) { const B0 = require(path.resolve(process.argv[2]) + '/battle.js'); let g = 0; for (let s = 0; s < 200; s++) { const R = ST.rng(s + 5), C = Array.from({ length: 6 }, (_, i) => karte(Math.floor(R() * 11), i < 3 ? 'p' : 'e', { id: 'k' + s + i, pick: R() < 0.5 ? 1 : 0 })), f = X => { const q = X.simulate(C, ST.rng(s), { teams: true }); return JSON.stringify([q.t, q.slots.map(x => x && [x.hp, x.x, x.y])]); }; if (f(B) === f(B0)) g++; } ok(g === 200, 'Kämpfe ohne Schweren Ball gleich: ' + g + ' von 200'); }
console.log(bad ? bad + ' von ' + n + ' falsch' : 'Alles in Ordnung (' + n + ' Prüfungen).'); process.exit(bad ? 1 : 0);
