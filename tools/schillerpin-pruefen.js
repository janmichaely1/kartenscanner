// Prüft den Schillerpin (v651): je Pin +100 % Chance auf schillernde Karten, höchstens 5 Pins. Aufruf: node tools/schillerpin-pruefen.js
const CL = require('../cardlocke.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } }, nah = (a, b) => Math.abs(a - b) < 1e-9;
const run = (k, x = {}) => ({ ...CL.newRun('nuzlocke'), trainer: 'nurse', stage: 20, team: [{ id: 'a', level: 5 }], bank: [], boosts: Array.from({ length: k }, () => ({ k: 'pin' })), ...x });
const basis = CL.shinyRate(run(0)), ani = CL.animaticRate(run(0));
for (let k = 0; k <= 5; k++) ok(nah(CL.shinyRate(run(k)) / basis, 1 + k), k + ' Pins: ' + (1 + k) + '-mal so oft, ist ' + CL.shinyRate(run(k)) / basis);
ok(nah(CL.shinyRate(run(5)), 0.024), '5 Pins: 2,4 % je Karte');
ok(nah(CL.shinyRate(run(2, { trainer: 'collector' })) / basis, 9), 'Sammler mit 2 Pins: 3 mal 3');
for (const k of [1, 5]) ok(nah(CL.animaticRate(run(k)) / ani, 2), k + ' Pins: Animatic bleibt doppelt so oft');
// Angebot: bis 4 Pins kann ein weiterer kommen, ab 5 nie
const kommt = k => { for (let i = 0; i < 3000; i++) if (CL.boostOffer(run(k), Math.random).some(o => o.k === 'pin')) return true; return false; };
for (const k of [0, 1, 4]) ok(kommt(k), 'mit ' + k + ' Pins wird noch einer angeboten');
ok(!kommt(5), 'mit 5 Pins wird keiner mehr angeboten');
const r = run(4, { phase: 'boost', boost: { offer: [{ k: 'pin' }], next: 'pick' } }); CL.chooseBoost(r, 0); ok(nah(CL.shinyRate(r) / basis, 6), 'fünften Pin nehmen: 6-mal so oft');
console.log(n - bad + ' von ' + n + ' Prüfungen bestanden'); process.exit(bad ? 1 : 0);
