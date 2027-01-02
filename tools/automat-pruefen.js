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
  const reihe = k => sp.g.every(c => c[k] === sp.g[0][k]);
  if (drei !== !!sp.win || sp.win && sp.win !== 'jackpot' && mid[0] !== sp.win || (reihe(0) && reihe(1) && reihe(2)) !== (sp.win === 'jackpot')) falsch++;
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
// Möbelstück (Jan, 02.01.2027): nur in Hoenn ab dem ersten Besuch in der Geheimbasis, sonst auch nicht zu sehen
ok(!z.moebel, 'Möbelstück ohne Geheimbasis'); for (let i = 0; i < 2000; i++) ok(!CL.spinSlot(neu({ region: 3 }), R, P, rnd).g.flat().includes('moebel'), 'Möbelstück zu sehen, bevor man die Geheimbasis kennt');
{ const B = { region: 3, basis: [{ k: 'bett', p: 3 }] }, [r, sp] = dreh('moebel', B); ok(r && r.moebel.length === 1 && r.moebel[0] === sp.mo && r.basis.length === 1, 'Möbelstück fehlt'); let t = 0, u = 0, n = 0; for (let i = 0; i < 15000; i++) { const w = CL.spinSlot(neu(JSON.parse(JSON.stringify(B))), R, P, rnd).win; n += !!w; t += w === 'moebel'; u += w === 'up2'; } ok(Math.abs(t / u - 1) < 0.35, 'Möbelstück nicht so oft wie +2 Level'); ok(Math.abs(n / 15000 - 0.3) < 0.012, 'Trefferchance mit Möbelstück'); console.log('Möbelstück in Hoenn: ' + (t / 150).toFixed(2) + ' % der Drehungen'); }
// Jackpot (Jan, 01.01.2027): 1 % aller Drehungen, drei verschiedene Reihen, alle drei Gewinne wirken, Animatic bleibt selten
ok(Math.abs(z.jackpot / N - CL.SLOT_JACK) < 0.0025 && CL.SLOT_JACK === 0.01, 'Jackpot ' + (z.jackpot / N * 100).toFixed(2) + ' % statt 1 %');
{ const je = {}, NJ = 3000; let mitAnim = 0;
  for (let i = 0; i < NJ; i++) {
    let erst = true; const r = neu({ team: [{ ...mon(2), item: 'claw', moves: i % 2 ? [null, { k: 'fire', tier: 1, v: 0 }] : [null] }, mon(3)] }), sp = CL.spinSlot(r, R, P, () => erst ? (erst = false, 0.01) : rnd()), L = sp.jack.map(w => w.win), m = r.team[0], da = k => L.includes(k), e = r.event, tl = k => sp.jack.find(w => w.win === k);
    for (const k of L) je[k] = (je[k] || 0) + 1; if (da('anim')) mitAnim++;
    ok(sp.win === 'jackpot' && L.length === 3 && new Set(L).size === 3 && sp.g.every(c => c.join() === L.join()), 'Jackpot: Reihen falsch ' + L);
    ok(!da('rip') && !da('swap') && !(da('pack') && da('gold')) && e.card === 'k2' && r.team.length === 2, 'Jackpot nimmt die Karte oder zwei Booster ' + L);
    gleich(e.n, 1, 'Jackpot kostet mehr als einen Spin'); gleich(m.level, 5 + (da('up2') ? 2 : 0), 'Jackpot +2 Level'); gleich(r.neuLv || 0, +da('neulv'), 'Jackpot neue Karten'); gleich(m.hpUp || 0, da('hp') ? CL.SLOT_HP : 0, 'Jackpot KP'); gleich(m.dmgUp || 0, da('dmg') ? CL.SLOT_DMG : 0, 'Jackpot Schaden');
    gleich(!!m.shiny, da('shiny'), 'Jackpot schillernd'); gleich(!!m.animatic, da('anim'), 'Jackpot Animatic'); gleich(e.pack || null, da('pack') ? 'pack' : da('gold') ? 'gold' : null, 'Jackpot Booster'); gleich(r.boosts.length, +da('kugel'), 'Jackpot Ball'); if (da('tree')) gleich(tl('tree').sk.length, 2, 'Jackpot Skills'); if (da('energy')) ok(Object.values(CL.skillOf(r).f).some(n => n > 0) && sp.en === tl('energy').en, 'Jackpot Energie');
    if (da('egg')) ok(tl('egg').voll === false || !da('kugel'), 'Jackpot: Pokéball gewonnen, trotzdem kein Platz fürs Ei'); if (da('tm')) ok(i % 2 || da('anim') ? !!e.tm || !e.tm && m.moves.length === 2 : m.moves.length === 2, 'Jackpot Attacke');
    if (e.ask) { ok(!!CL.slotSwap(r, false) && tl('item').nope, 'Jackpot: Item liegen lassen'); } if (e.tm) ok(CL.slotLearn(r, -1, P) && tl('tm').nope, 'Jackpot: nicht lernen');
    if (e.pack) { ok(CL.slotPack(r, R, rnd), 'Jackpot: Booster geht nicht auf'); gleich(r.phase, 'pick', 'Jackpot Booster'); } else ok(!!CL.spinSlot(r, R, P, rnd), 'nach dem Jackpot geht es nicht weiter');
  }
  ok(mitAnim / NJ > 0.03 && mitAnim / NJ < 0.07, 'Animatic in ' + (mitAnim / NJ * 100).toFixed(1) + ' % der Jackpots statt rund 5 %'); for (const k of CL.SLOT) ok(['rip', 'swap', 'moebel'].includes(k) || je[k], k + ' nie im Jackpot');
  console.log('Jackpot: ' + Object.entries(je).map(([k, v]) => k + ' ' + (v / NJ * 100).toFixed(1) + ' %').join(', ')); }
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
