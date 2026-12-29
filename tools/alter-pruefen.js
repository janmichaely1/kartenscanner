// Prüft die festen Zusatzpunkte für Karten vor 2010 (v688): node tools/alter-pruefen.js
const A = require('../alter.js'), B = require('../battle.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } }, nah = (a, b) => Math.abs(a - b) < 1e-9;
const K = (id, o = {}) => ({ id, name: 'Test', en: 'Test', type: 'Fire', hp: 100, dmg: 60, rar: 'Common', ...o });
for (const j in A.JAHRE) for (const s of A.JAHRE[j].split(' ')) {
  if (A.ORIGINAL[s]) continue; // Classic Collection: unten, zählt mit dem Jahr des Originals
  const c = K(s + '-1'), p = j < 2005 ? 10 : j < 2010 ? 5 : 0, m = 1 + Math.max(0, A.heute - j) / 100;
  ok(nah(B.effHp(c), (100 + p) * m) && nah(B.effDmg(c), (60 + p) * m), s + ' (' + j + '): +' + p);
}
for (const [id, p] of [['cel25cc-1', 10], ['cel25cc-13', 5], ['cel25cc-19', 0], ['30th-c-25', 5], ['30th-c-4', 0], ['p0:base1-4', 10], ['unbekannt-1', 0]]) ok(A.plus(id) === p, id + ': +' + p);
// Ohne Schadensangabe: erst der Erwartungswert (45 % der KP), dann die Punkte
ok(nah(B.effDmg(K('base1-1', { dmg: 0 })), (45 + 10) * A.mul('base1-1')), 'Karte ohne Schaden');
// Im Kampf: Seltenheit rechnet auf den erhöhten Wert
const f = id => new B.Sim([{ ...K(id, { rar: 'Illustration rare', stars: 1 }), id: 'p0:' + id, cid: id, team: 'p' }, { ...K('test-9'), id: 'e0:test-9', cid: 'test-9', team: 'e' }], () => 0.5, { teams: true }).slots.find(x => x && x.team === 'p');
ok(f('base1-1').maxHp === Math.round(110 * A.mul('base1-1') * 1.5), 'Kampf: (100 + 10) × Alter × Art Rare');
ok(nah(f('base1-1').dmg / f('test-1').dmg, 70 * A.mul('base1-1') / 60), 'Kampf: Schaden');
console.log(n - bad + ' von ' + n + ' Prüfungen bestanden'); process.exit(bad ? 1 : 0);
