// Prüft das Event Kraftwerk: 20 % zwei verschiedene Energien, passend zum Team: node tools/kraftwerk-pruefen.js
const CL = require('../cardlocke.js');
let fehler = 0; const f = m => { if (++fehler < 20) console.log('FEHLER ' + m); };
const P = { a: { id: 'a', name: 'A', type: 'Fire' }, b: { id: 'b', name: 'B', type: 'Water' }, c: { id: 'c', name: 'C', type: 'Lightning' } };
const lauf = team => { const r = CL.newRun('normal'); r.team = team.map(id => ({ id, level: 5 })); r.phase = 'event'; r.event = { type: 'plant' }; return r; };
const summe = r => Object.values(CL.skillOf(r).f).reduce((x, y) => x + y, 0), N = 8000;
for (const [team, typen] of [[['a', 'b', 'c'], ['Fire', 'Water', 'Lightning']], [['a'], null]]) {
  let zwei = 0;
  for (let i = 0; i < N; i++) {
    const r = lauf(team), e = r.event; if (!CL.plantOn(r, Math.random, P)) f('Strom geht nicht an');
    if (e.t2) { zwei++; if (e.t2 === e.t) f('zweimal dieselbe Energie'); }
    if (summe(r) !== (e.t2 ? 2 : 1)) f('falsche Zahl Energien gutgeschrieben');
    if (typen ? [e.t, e.t2].some(t => t && !typen.includes(t)) : e.t !== 'Fire') f('Energie passt nicht zum Team');
    if (CL.plantOn(r, Math.random, P)) f('Strom geht zweimal an');
  }
  const p = zwei / N; console.log('Team ' + team + ': ' + (p * 100).toFixed(1) + ' % zwei Energien'); if (Math.abs(p - CL.PLANT_TWO) > 0.02) f('Anteil stimmt nicht');
}
{ // nur noch ein Zweig offen: nie eine zweite Energie
  const r = lauf(['a']), T = CL.skillTree(r), S = CL.skillOf(r); for (const t in T) if (t !== 'Fire') S.f[t] = T[t].length;
  CL.plantOn(r, () => 0, P); if (r.event.t !== 'Fire' || r.event.t2) f('zweite Energie ohne offenen Zweig');
}
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
