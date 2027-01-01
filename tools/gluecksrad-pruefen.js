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
for (let n = 8; n <= 24; n++) for (const k of new Set(Rad.SEG)) { const { r, b, s } = Rad.sitz(k, 360 / n); if (!(s > 0.3) || b * s > 2 * (r + 2) * Math.tan(Math.PI / n) - 3.9) f(k + ' passt bei ' + n + ' Feldern nicht'); } // Zahlen und Symbole bleiben im Feld
console.log(n + ' Läufe, kleinster Abstand zur Feldgrenze ' + knapp.toFixed(1) + '°, Dauer ' + kurz.toFixed(1) + ' bis ' + lang.toFixed(1) + ' s'); console.log('Anteile in %:', Object.fromEntries(Object.entries(z).map(([k, v]) => [k, +(v / 900).toFixed(1)])));
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
