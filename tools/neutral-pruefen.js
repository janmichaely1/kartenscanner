// Prüft die neutralen Skills vom 01.01.2027: legendäre und epische Karten 50 % häufiger (je zweimal im Baum), +1 Erfahrung je K.o.: node tools/neutral-pruefen.js
const assert = require('node:assert'), CL = require('../cardlocke.js'), ST = require('../skilltree.js'), nah = (a, b, e, s) => assert(Math.abs(a - b) < e, s + ': ' + a + ' statt ' + b);
const T = ST.build(7, 1), ort = {}; for (const t of ST.TYPES) T[t].forEach((n, i) => { if (n.n) { assert(!ort[n.s], n.s + ' doppelt'); ort[n.s] = [t, i]; } });
const mit = (...L) => { const h = {}; for (const k of L) { assert(ort[k], k + ' fehlt'); (h[ort[k][0]] = h[ort[k][0]] || []).push(ort[k][1]); } return { s: 7, v: 1, h }; };
const karte = (id, rar) => ({ id, name: id, en: id, type: 'Fire', hp: 100, dmg: 50, rar, rarEn: rar, weak: [], resist: [], retreat: 1, stars: 0 });
const R = ST.rng(11), ranked = CL.rank([...Array(20)].flatMap((_, i) => [karte('c' + i, 'Common'), karte('u' + i, 'Uncommon'), karte('e' + i, 'Illustration rare'), karte('g' + i, 'Special illustration rare')])), stufe = Object.fromEntries(ranked.map(c => [c.id, CL.rarTier(c.rarEn)]));
const lauf = (skill, x = {}) => ({ ...CL.newRun('normal'), start: null, stage: 150, wins: 149, phase: 'pick', skill, team: [{ id: 'a', level: 30 }], bank: [], ...x });
const anteil = (L, only) => { const z = { 4: 0, 5: 0 }; let n = 0; for (let i = 0; i < 12000; i++) for (const o of CL.makeOffer(lauf(mit(...L), only ? { only } : {}), ranked, R)) { n++; z[stufe[o.id]]++; } return [z[4] / n, z[5] / n]; };
// Kartenwahl: Gewicht gegenüber ohne Skill, gemessen am Verhältnis zu den übrigen Karten
const quote = L => { const [e, g] = anteil(L), u = 1 - e - g; return [e / u, g / u]; }, [e0, g0] = quote([]);
for (const [L, e, g] of [[['Nlg'], 1, 1.5], [['Nl2'], 1, 1.5], [['Nlg', 'Nl2'], 1, 2], [['Nep'], 1.5, 1], [['Np2'], 1.5, 1], [['Nep', 'Np2'], 2, 1]]) { const [a, b] = quote(L); console.log(L.join(' + ') + ': episch ×' + (a / e0).toFixed(2) + ', legendär ×' + (b / g0).toFixed(2)); nah(a / e0, e, e * 0.12, L + ' episch'); nah(b / g0, g, g * 0.2, L + ' legendär'); }
// Händler und Wundertausch: dieselben Skills zählen mit (v896). Gleichmäßig über alle Würfe statt zufällig, alle Karten gleich stark
{ const gleich = ranked.map(c => ({ ...c, rank: 0.5 })), N = 6000;
  const zieh = { Händler: (r, x) => CL.trader(r, gleich, () => x).get, Wundertausch: (r, x) => { let k = 0; return CL.wonder(r, 0, gleich, () => k++ ? 0.999 : x).id; } };
  for (const art in zieh) { const q = L => { const z = [0, 0, 0, 0, 0, 0], s = mit(...L); for (let i = 0; i < N; i++) z[stufe[zieh[art](lauf(s), (i + 0.5) / N)]]++; const u = z[0] + z[1]; return [z[4] / u, z[5] / u]; }, [e1, g1] = q([]);
    for (const [L, e, g] of [[['Nlg'], 1, 1.5], [['Nlg', 'Nl2'], 1, 2], [['Nep'], 1.5, 1], [['Nep', 'Np2', 'Nlg', 'Nl2'], 2, 2]]) { const [a, b] = q(L); nah(a / e1, e, 0.05, art + ' ' + L + ' episch'); nah(b / g1, g, 0.12, art + ' ' + L + ' legendär'); } } }
// Premium-Booster
for (const [L, e, g] of [[[], 0.5, 0.1], [['Nlg'], 0.5, 0.15], [['Nlg', 'Nl2'], 0.5, 0.2], [['Nep'], 0.75, 0.1], [['Nep', 'Np2'], 0.9, 0.1], [['Nep', 'Np2', 'Nlg', 'Nl2'], 0.8, 0.2]]) { const r = lauf(mit(...L)); nah(CL.lilaP(r), e, 1e-9, L + ' Anzeige episch'); nah(CL.goldP(r), g, 1e-9, L + ' Anzeige legendär'); const [a, b] = anteil(L, 'gold'); nah(a, e, 0.02, L + ' Booster episch'); nah(b, g, 0.02, L + ' Booster legendär'); }
// Erfahrung: 2 K.o.s, dazu 1 extra für das Level der Gegner
const ep = (L, x = {}) => { const r = lauf(mit(...L), { phase: 'fight', stage: 5, wins: 4, team: [{ id: 'a', level: 30, ...x }, { id: 'b', level: 30 }] }); CL.afterWin(r, { ko: [], kills: { a: 2 }, xp: { a: 1 }, xpUp: () => 1 }, R); return [r.team[0].kp || 0, r.team[1].kp || 0]; };
assert.deepEqual(ep([]), [3, 0]); assert.deepEqual(ep(['Nko']), [5, 0]); assert.deepEqual(ep(['Nko'], { animatic: true }), [10, 0]); assert.deepEqual(ep(['Nko'], { item: 'luckyegg' }), [7, 0]);
{ const r = lauf(mit('Nko')); CL.skipPick(r); assert.equal(r.team[0].kp, 1, 'Training bleibt bei 1'); }
// Trainieren: 2 statt 1 Erfahrung für Team und Pokéball, auch in Bäumen ohne Knospen (v: 0). Glücks-Ei gibt dabei weiter nur 1 dazu
{ const tr = (L, x = {}) => { const r = lauf(mit(...L), { team: [{ id: 'a', level: 30, ...x }], bank: [{ id: 'b', level: 30 }] }); CL.skipPick(r); return [r.team[0].kp, r.bank[0].kp]; };
  assert.deepEqual(tr([]), [1, 1]); assert.deepEqual(tr(['Ntr']), [2, 2]); assert.deepEqual(tr(['Ntr'], { animatic: true }), [4, 2]); assert.deepEqual(tr(['Ntr'], { item: 'luckyegg' }), [3, 2]);
  assert.equal(CL.trainXp(lauf(mit('Ntr'))), 2); for (let s = 1; s <= 50; s++) for (const v of [0, 1]) { const B = ST.build(s, v); assert.equal(ST.TYPES.flatMap(t => B[t]).filter(n => n.s === 'Ntr').length, 1); } }
console.log('Alles richtig');
