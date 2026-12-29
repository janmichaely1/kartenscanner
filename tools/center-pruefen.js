// Prüft das große Pokémon-Center (ab Stufe 50, 10 %, 6 Items): node tools/center-pruefen.js
const CL = require('../cardlocke.js');
let fehler = 0; const ok = (b, m) => { if (!b) { fehler++; console.log('FEHLER ' + m); } };
const run = (stage, x = {}) => ({ mode: 'normal', stage, phase: 'event', trainer: 'nurse', boosts: [], team: [{ id: 'a', level: 5 }], bank: [], event: { type: 'shop' }, ...x });
const quote = (stage, n, x) => { let g = 0; for (let i = 0; i < n; i++) { const r = run(stage, x), L = CL.shopOffer(r, Math.random); ok(L.length === (r.event.gross ? 6 : 3) && new Set(L).size === L.length, 'falsche Auswahl: ' + L); if (r.mode === 'nuzlocke') ok(!L.includes('heart'), 'Herz bei Nuzlocke'); if (r.event.gross) g++; } return g / n; };
ok(quote(1, 2000) === 0 && quote(49, 5000) === 0, 'großes Center vor Stufe 50');
for (const [s, x] of [[50, {}], [120, {}], [50, { mode: 'nuzlocke' }]]) { const q = quote(s, 40000, x); ok(Math.abs(q - 0.1) < 0.01, 'Anteil auf Stufe ' + s + ': ' + q); console.log('Stufe ' + s + (x.mode ? ' ' + x.mode : '') + ': ' + (q * 100).toFixed(1) + ' %'); }
{ const r = run(60), null0 = () => 0; r.event.items = CL.shopOffer(r, null0); ok(r.event.gross && r.event.items.length === 6, 'Zufall 0 gibt kein großes Center'); // Item kaufen: eins weg, Event danach zu Ende
  const k = r.event.items.find(k => !CL.ITEMS[k].life); ok(CL.buyItem(r, k, 0) && r.event.items.length === 5, 'Kauf'); CL.endEvent(r); ok(!r.event && r.phase === 'fight', 'Event geht nicht zu Ende'); }
{ // Skills „1 Item mehr“ (Nsh, Ns2): 1, 2 oder 3 Items, im kleinen Center höchstens alle 3
  const ST = require('../skilltree.js'), orte = (s, v) => { const T = ST.build(s, v), o = {}; for (const t of ST.TYPES) T[t].forEach((n, i) => { if (n.s === 'Nsh' || n.s === 'Ns2') { ok(!o[n.s], n.s + ' doppelt'); o[n.s] = [t, i]; } }); return o; };
  for (let s = 1; s <= 200; s++) for (const v of [0, 1]) { const o = orte(s, v); ok(o.Nsh && o.Ns2, 'Skill fehlt im Baum ' + s); }
  for (const gross of [false, true]) for (const [L, soll] of [[[], 1], [['Nsh'], 2], [['Ns2'], 2], [['Nsh', 'Ns2'], 3]]) {
    const o = orte(7, 1), h = {}; for (const k of L) (h[o[k][0]] = h[o[k][0]] || []).push(o[k][1]);
    const r = run(60, { skill: { s: 7, v: 1, h } }); r.team = [1, 2, 3, 4].map(i => ({ id: 'k' + i, level: 5 })); let z = 0; const w = gross ? () => 0 : () => 0.99; r.event.items = CL.shopOffer(r, w); ok(!!r.event.gross === gross, 'Größe');
    while (r.event && z < 9) { const e = r.event, k = e.items.find(k => !CL.ITEMS[k].life) || e.items[0]; e.pick = k; CL.buyItem(r, k, z); z++; CL.endEvent(r); }
    ok(z === soll && CL.shopN(r) === soll && r.phase === 'fight', (gross ? 'groß ' : 'klein ') + L + ': ' + z + ' statt ' + soll);
  }
  { const o = orte(7, 1), h = {}; for (const k of ['Nsh', 'Ns2']) (h[o[k][0]] = h[o[k][0]] || []).push(o[k][1]); const r = run(60, { skill: { s: 7, v: 1, h } }); r.event.items = CL.shopOffer(r, () => 0.99); CL.endEvent(r); ok(!r.event, 'Ablehnen beendet das Event nicht'); }
}
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
