// Prüft Trefferchance, Symbole und „Neue Karten +1 Level“ am Glücksautomaten: node tools/automat-pruefen.js
const fs = require('fs'), path = require('path'), CL = require('../cardlocke.js');
let fehler = 0; const ok = (b, m) => { if (!b) { fehler++; console.log('FEHLER ' + m); } }, gleich = (a, b, m) => ok(a === b, m + ': ' + a + ' statt ' + b);
let s = 7; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const NAMEN = ['Mewtwo', 'Lugia', 'Rattata', 'Pidgey', 'Zubat', 'Oddish', 'Meowth', 'Psyduck', 'Mankey', 'Growlithe', 'Poliwag', 'Abra'];
const R = NAMEN.map((n, i) => ({ id: 'k' + i, name: n, en: n, type: 'Fire', hp: 90, dmg: 50, rank: 0.5, rarEn: 'Common', atk: 'X' + i })), P = Object.fromEntries(R.map(c => [c.id, c]));
const mon = i => ({ id: 'k' + i, level: 5, moves: [null] });
const BAUM = Math.floor(Math.random() * 1e9); // ein Skilltree für den ganzen Lauf, jedes Mal ein anderer: Bauen dauert am längsten
const neu = (o = {}) => ({ mode: 'normal', skill: { s: BAUM, v: 1, h: {}, f: {} }, stage: 20, wins: 19, phase: 'event', trainer: 'nurse', boosts: [], log: [], bag: {}, team: [mon(2), mon(3)], bank: [], event: { type: 'slot', n: 0, card: 'k2' }, ...o });

// Trefferchance je Spin 30 %, die Walzen zeigen genau den Gewinn
const N = 15000, z = {}; let n = 0, falsch = 0, lv = 0;
for (let i = 0; i < N; i++) {
  const r = neu(), sp = CL.spinSlot(r, R, P, rnd), mid = sp.g.map(c => c[1]), drei = mid[0] === mid[1] && mid[1] === mid[2];
  if (drei !== !!sp.win || sp.win && mid[0] !== sp.win) falsch++;
  if (sp.win) { n++; z[sp.win] = (z[sp.win] || 0) + 1; }
  if (sp.win === 'neulv' && (r.neuLv !== 1 || r.team.some(m => m.level !== 5))) lv++;
}
gleich(falsch, 0, 'Walzen zeigen etwas anderes als den Gewinn'); gleich(lv, 0, 'neulv wirkt falsch');
ok(Math.abs(n / N - 0.3) < 0.012, 'Trefferchance ' + (n / N * 100).toFixed(1) + ' % statt 30 %');
ok(z.neulv > 0, '„Neue Karten +1 Level“ kommt nie'); ok(Math.abs(z.neulv / z.up2 - 1) < 0.3, '„Neue Karten +1 Level“ nicht so oft wie +2 Level');

// Der Bonus gilt für jede neue Karte, egal woher, und stapelt sich
for (const b of [0, 1, 3]) {
  const w = b + '-mal gewonnen, ', o = b ? { neuLv: b } : {}, frei = () => neu({ ...o, event: null, phase: 'pick' });
  { const r = frei(), pick = { id: 'k4' }; const v = CL.previewPick(r, pick, P).m.level; CL.applyPick(r, pick, null, false, null, P); gleich(r.team[2].level, 1 + b, w + 'Kartenwahl'); gleich(v, 1 + b, w + 'Vorschau'); }
  { const r = frei(); r.team = [2, 3, 4, 5, 6].map(mon); CL.applyPick(r, { id: 'k7' }, null, true, null, P); gleich(r.bank[0].level, 1 + b, w + 'in den Pokéball'); CL.applyPick(r, { id: 'k8' }, 0, false, null, P); gleich(r.team[0].level, 1 + b, w + 'ersetzt'); }
  { const r = frei(); r.team = [2, 3, 4, 5, 6].map(mon); r.bank = [mon(7)]; CL.applyPick(r, { id: 'k8' }, null, false, 0, P); gleich(r.bank[0].level, 1 + b, w + 'ersetzt im Pokéball'); }
  { const r = frei(); r.trainer = 'oak'; CL.applyPick(r, { id: 'k4' }, null, false, null, P); gleich(r.team[2].level, 3 + b, w + 'Prof. Eich'); }
  { const r = neu({ ...o, event: { type: 'trader' } }), t = CL.trader(r, R, rnd); CL.acceptTrade(r, t); gleich(r.team[t.give].level, 5 + b, w + 'Händler'); }
  { const r = neu({ ...o, event: { type: 'wonder' } }); gleich(CL.wonder(r, 0, R, rnd).level, 5 + b, w + 'Wundertausch'); }
  { const r = neu(o), l = CL.legendMeet(r, R, rnd); gleich(l && l.level, CL.legendLevel(20) + b, w + 'legendäre Begegnung'); r.event = { type: 'legend', leg: l }; CL.takeLegend(r); gleich(r.team[2].level, CL.legendLevel(20) + b, w + 'legendäre mitgenommen'); }
  { const r = neu({ ...o, event: null, snatch: { leg: { id: 'k4', level: 8 }, from: 'X' } }); CL.endEvent(r); gleich(r.event && r.event.type, 'snatch', w + 'Beute kommt'); gleich(r.event.leg.level, 8 + b, w + 'Beute zeigt'); CL.takeLegend(r); gleich(r.team[2].level, 8 + b, w + 'Beute'); }
  { const r = frei(); CL.applyPick(r, { id: 'k2' }, null, false, null, P); gleich(r.team[0].level, 6, w + 'gleiche Karte bekommt nur ihr Level-Up'); }
}
// Animatic ist ohne Gewinn nur ganz selten zu sehen, ein Zehntel so oft wie andere Symbole
{ let a = 0, u = 0, n = 0; for (let i = 0; i < 15000; i++) { const sp = CL.spinSlot(neu(), R, P, rnd); if (sp.win === 'anim') continue; n++; const L = sp.g.flat(); if (L.includes('anim')) a++; if (L.includes('up2')) u++; ok(sp.g.every(c => new Set(c).size === 3), 'Symbol doppelt auf einer Walze'); }
  ok(a > 0 && a / u > 0.07 && a / u < 0.2, 'Animatic zu sehen in ' + (a / n * 100).toFixed(1) + ' %, +2 Level in ' + (u / n * 100).toFixed(1) + ' %'); console.log('Animatic ohne Gewinn zu sehen: ' + (a / n * 100).toFixed(1) + ' % der Drehungen'); }
// Animatic zu 0,5 % aller Drehungen, Fossil-Teil, Levelball oder Pokéball (Jan, 01.01.2027)
ok(Math.abs(z.anim / N - 0.005) < 0.002, 'Animatic ' + (z.anim / N * 100).toFixed(2) + ' % statt 0,5 %');
for (const k of ['foteil', 'kugel']) ok(Math.abs(z[k] / z.up2 - 1) < 0.3, k + ' nicht so oft wie +2 Level');
const dreh = (will, o, sets) => { for (let i = 0; i < 4000; i++) { const r = neu(JSON.parse(JSON.stringify(o || {}))), sp = CL.spinSlot(r, R, P, rnd, sets); if (sp.win === will) return [r, sp]; } return []; };
{ const [r, sp] = dreh('anim'), m = r.team[0]; ok(m.animatic && !r.team[1].animatic, 'falsche Karte Animatic'); ok(!!sp.move && m.moves.length === 2 && m.moves[1] === sp.move, 'Animatic ohne zweite Attacke'); ok(!sp.old.animatic, 'vorher schon Animatic'); }
{ const zwei = { k: 'fire', tier: 1, v: 0 }, [r, sp] = dreh('anim', { team: [{ ...mon(2), moves: [null, zwei] }, mon(3)] }); ok(!sp.move && r.team[0].moves[1].k === 'fire' && r.team[0].moves.length === 2, 'Animatic überschreibt eine Attacke'); }
ok(!dreh('anim', { team: [{ ...mon(2), animatic: true }, mon(3)] })[0], 'schon Animatic: kein Gewinn');
{ const [r, sp] = dreh('foteil', {}, new Set(['sv03.5'])), f = CL.fossilTeile(r); ok(f.length === 1 && f[0].da.length === 1 && f[0].k === sp.fot[0] && r.fotNeu.length === 1, 'Fossil-Teil fehlt'); }
{ const fot = {}; for (const c of require('../fossil-daten.js').KARTEN) fot[c.k] = { c: c.id, s: 1, da: [0, 1, 2, 3, 4, 5, 6].slice(0, require('../fossil.js').TEILE[c.k]) }; ok(!dreh('foteil', { fot })[0], 'alle Teile da: kein Gewinn'); }
{ let b = 0, l = 0; for (let i = 0; i < 60; i++) { const [r, sp] = dreh('kugel'); sp.ball === 'ball' ? b++ : l++; gleich(r.boosts.length, 1, 'Ball fehlt'); sp.ball === 'ball' ? gleich(CL.bankPlatz(r), CL.bankPlatz({}) + 1, 'Pokéball wirkt nicht') : gleich(CL.pickLevel(r), CL.pickLevel(neu()) + CL.LBALL_UP, 'Levelball wirkt nicht'); } ok(b > 12 && l > 12, 'Bälle ungleich: ' + b + ' zu ' + l);
  for (let i = 0; i < 20; i++) gleich(dreh('kugel', { boosts: [{ k: 'ball' }, { k: 'ball' }, { k: 'ball' }] })[1].ball, 'lball', 'vierter Pokéball'); }
// Jedes Symbol braucht Bild, Texte und Auftritt
const lies = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), app = lies('app.js'), jp = lies('jackpot.js'), art = lies('clart.js');
const zeile = (t, a) => { const i = t.indexOf(a); return i < 0 ? '' : t.slice(i, t.indexOf('\n', i)); };
const symb = art.slice(art.indexOf('const SLOT_ART'), art.indexOf('const slotSym'));
for (const k of CL.SLOT) {
  const hat = t => t.includes(k + ': ') || t.includes(k + '() ');
  const txt = app.slice(app.indexOf('const SLOT_TXT'), app.indexOf('const clShSlot'));
  ok(hat(txt), k + ' ohne Erklärung'); ok(k === 'tm' || hat(zeile(app, 'const JP_FX')), k + ' ohne Bühne');
  ok(hat(zeile(jp, 'const BOOM')) && (k === 'energy' || hat(zeile(jp, 'const PAL'))), k + ' ohne Auftritt');
  ok(['item', 'energy'].includes(k) || hat(symb) || symb.includes('SLOT_ART.' + k + ' =') || k === 'anim' && symb.includes('ANIM_TXT'), k + ' ohne Bild');
}
console.log(Object.entries(z).map(([k, v]) => k + ' ' + (v / N * 100).toFixed(2) + ' %').join(', ') + ', gesamt ' + (n / N * 100).toFixed(1) + ' %');
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
