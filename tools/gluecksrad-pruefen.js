// Prüft, ob der Zeiger des Glücksrads immer auf dem gezogenen Ergebnis steht: node tools/gluecksrad-pruefen.js
const Rad = require('../rad.js'), CL = require('../cardlocke.js');
let fehler = 0; const f = m => { if (++fehler < 20) console.log('FEHLER ' + m); };
const mod = (a, n) => ((a % n) + n) % n;
if (JSON.stringify(Rad.SEG) !== JSON.stringify(CL.WHEEL)) f('Felder in rad.js und cardlocke.js sind verschieden');
let n = 0, knapp = 99, kurz = 99, lang = 0;
for (let i = 0; i < 200000; i++) { // Startwinkel, Schwung und Richtung wie im Spiel, auch extreme Wische
  const seg = i % Rad.SEG.length, jit = i % 7 ? Rad.streu(Math.random) : (Math.random() - 0.5) * 60 /* alte Spielstände */, v = (Math.random() < 0.5 ? -1 : 1) * Math.random() * 9000 || 1, a0 = (Math.random() - 0.5) * 4000, F = Rad.fahrt(a0, v, seg, jit), e = F.rot(F.T + 1), x = mod(-e, Rad.W);
  n++; knapp = Math.min(knapp, x, Rad.W - x); kurz = Math.min(kurz, F.T); lang = Math.max(lang, F.T);
  if (Rad.feld(e) !== seg) f('Lauf endet auf ' + Rad.feld(e) + ' statt ' + seg);
  if (Math.abs(mod(e - Rad.ziel(seg, jit) + 180, 360) - 180) > 1e-6) f('Endstand des Laufs und des Ergebnisses verschieden');
  if (Rad.druck(e, F.dir) !== 0) f('Zeiger hängt am Ende noch an einem Stift');
  if (Math.sign(F.rot(1) - F.rot(0)) !== Math.sign(v)) f('dreht gegen den Wisch');
}
const z = {}; for (let i = 0; i < 90000; i++) { const r = { team: [{ id: 'a', level: 5 }], bank: [], event: { ens: ['Fire', 'Water', 'Grass', 'Metal'] } /* sonst dauert das Auslosen der Energien Minuten */ }, s = CL.spinWheel(r, 0, Math.random); if (Rad.SEG[s.seg] !== s.res) f('Feld und Ergebnis verschieden'); z[s.res] = (z[s.res] || 0) + 1; }
for (const region of [undefined, 2, 3]) CL.WHEEL.forEach((k, i) => { // je Region nach Kanto 1 Level mehr, auf dem Rad steht dieselbe Zahl
  if (!CL.WHEEL_UP[k]) return; const run = { team: [{ id: 'a', level: 5 }], bank: [], region }, soll = CL.WHEEL_UP[k] + (region || 1) - 1, s = CL.spinWheel(run, 0, () => (i + 0.5) / CL.WHEEL.length);
  if (s.res !== k || s.level !== 5 + soll || run.team[0].level !== 5 + soll) f(k + ' gibt in Region ' + (region || 1) + ' nicht +' + soll);
  const zahlen = [...Rad.html({ ens: ['Fire', 'Water', 'Grass', 'Metal'], plus: CL.wheelPlus(run) }).matchAll(/>\+(\d+)</g)].map(x => +x[1]), felder = CL.WHEEL.filter(x => CL.WHEEL_UP[x]); if (zahlen[felder.indexOf(k)] !== soll) f('Rad zeigt in Region ' + (region || 1) + ' bei ' + k + ' die falsche Zahl');
});
{ // ×2: nochmal drehen, das Ergebnis zählt mal-fach (Jan, 02.01.2027)
  const auf = (k, nr = 0) => { const i = CL.WHEEL.map((x, j) => x === k ? j : -1).filter(j => j >= 0)[nr]; let erst = true; return () => erst ? (erst = false, (i + 0.5) / CL.WHEEL.length) : Math.random(); };
  const neu = (n = 6, bank = []) => ({ team: Array.from({ length: n }, (_, i) => ({ id: 't' + i, level: 5 })), bank, event: { type: 'wheel', ens: ['Fire', 'Water', 'Grass', 'Metal'] } }), dreh = (r, k, x) => { for (let i = 1; i <= x; i++) { const s = CL.spinWheel(r, 0, auf('x2')); if (s.res !== 'x2' || s.mal !== 2 ** i || r.event.mal !== 2 ** i || r.team[0].level !== 5) f('×2 falsch gezählt'); } return CL.spinWheel(r, 0, auf(k)); };
  for (let x = 1; x <= 3; x++) { const mal = 2 ** x; let r = neu(), s = dreh(r, 'up3', x); if (r.team[0].level !== 5 + 3 * mal || s.mal !== mal) f('Level nicht ×' + mal);
    r = neu(); s = dreh(r, 'energy', x); if (Object.values(r.skt?.f || CL.skillOf?.(r).f || {}).reduce((a, b) => a + b, 0) !== mal || s.ens.length !== mal) f('Energien nicht ×' + mal);
    for (const [n, b] of [[6, 2], [2, 0], [3, 1]]) { r = neu(n, Array.from({ length: b }, (_, i) => ({ id: 'b' + i, level: 5 }))); s = dreh(r, 'skull', x); const weg = Math.min(n + b, mal), da = new Set([...r.team, ...r.bank].map(m => m.id)); if (n + b - da.size !== weg || 1 + (s.tot || []).length !== weg || da.has('t0') || (s.tot || []).some(id => da.has(id))) f('Totenkopf ×' + mal + ' mit ' + (n + b) + ' Pokémon falsch'); }
    r = neu(); s = dreh(r, 'item', x); let n = 0; r.event.spin = s; CL.endEvent(r); while (r.event && n < 20) { if (r.event.found !== 'rad' || !CL.ITEMS[r.event.pick]) f('weiteres Item fehlt'); n++; CL.buyItem(r, r.event.pick, 1); CL.endEvent(r); } if (n !== mal - 1 || !s.item) f('Items nicht ×' + mal + ': ' + n);
    r = neu(); s = dreh(r, 'egg', x); if ((r.eier || []).length + (r.eiDa || 0) !== mal) f('Eier nicht ×' + mal); }
}
for (let n = 8; n <= 24; n++) for (const k of new Set(Rad.SEG)) { const { r, b, s } = Rad.sitz(k, 360 / n); if (!(s > 0.3) || b * s > 2 * (r + 2) * Math.tan(Math.PI / n) - 3.9) f(k + ' passt bei ' + n + ' Feldern nicht'); } // Zahlen und Symbole bleiben im Feld
console.log(n + ' Läufe, kleinster Abstand zur Feldgrenze ' + knapp.toFixed(1) + '°, Dauer ' + kurz.toFixed(1) + ' bis ' + lang.toFixed(1) + ' s'); console.log('Anteile in %:', Object.fromEntries(Object.entries(z).map(([k, v]) => [k, +(v / 900).toFixed(1)])));
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
