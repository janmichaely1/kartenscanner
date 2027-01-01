// Prüft Seltenheitsbonus und Häufigkeit von RGB-Mew und Art Rares (v638): node tools/seltenheit-pruefen.js
const B = require('../battle.js'), CL = require('../cardlocke.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } }, nah = (a, b) => Math.abs(a - b) < 0.015;
const K = (id, rar, o = {}) => B.sarFix({ id, name: 'Mew', en: 'Mew', type: 'Psychic', hp: 100, dmg: 50, rar, rarEn: rar, ...o });
const kampf = c => new B.Sim([{ ...c, id: 'p0:' + c.id, cid: c.id, team: 'p' }, { ...K('test-9', 'Common'), id: 'e0:test-9', cid: 'test-9', team: 'e' }], () => 0.5, { teams: true }).slots.find(f => f && f.team === 'p');
const sar = K('test-1', 'Special illustration rare', { stars: 2 }), ar = K('test-2', 'Illustration rare', { stars: 1 }), com = K('test-3', 'Common');
for (const id of ['30th-R', '30th-G', '30th-B']) {
  const c = K(id, 'RGB Rare'), f = kampf(c), j = B.effHp(c) / B.effHp(com);
  ok(B.rarMul(c) === 4, id + ': Bonus +300 %'); ok(B.rarTier(c.rar) === 5, id + ': Goldrahmen');
  ok(nah(f.maxHp / kampf(com).maxHp / j, 4) && nah(f.dmg / kampf(com).dmg / (B.effDmg(c) / B.effDmg(com)), 4), id + ': vierfache KP und vierfacher Schaden im Kampf');
  ok(nah(f.cdK / kampf(com).cdK, 0.7), id + ': −30 % Abklingzeit im Kampf'); ok(Math.abs(CL.cardChance(c) - 0.005) < 1e-9, id + ': Häufigkeit 0,5 %');
}
ok(B.rarMul(ar) === 1.5 && nah(kampf(ar).maxHp / kampf(com).maxHp, 1.5), 'Art Rare: +50 %'); ok(B.rarTier(ar.rar) === 4, 'Art Rare: Rahmen lila');
ok(B.rarMul(sar) === 1.66 && B.rarMul(K('test-4', 'Black White Rare')) === 1.66, 'Super Art Rare und Black White: +66 %'); ok(B.rarMul(K('30th-066', 'Double rare')) === 1, 'anderes Mew: kein Bonus');
// Goldstar-Karten der EX-Ära (v687): im Datensatz nur „Rare“
const FK = require('../fokus.js'), GS = 'ex7-107 ex7-108 ex7-109 ex8-105 ex8-106 ex8-107 ex10-113 ex10-114 ex10-115 ex11-111 ex11-112 ex11-113 ex12-90 ex12-91 ex12-92 ex13-102 ex13-103 ex13-104 ex14-99 ex14-100 ex15-100 ex15-101 ex16-100 ex16-101 ex16-102 pop5-16 pop5-17'.split(' ');
for (const id of GS) {
  const c = K(id, 'Rare', { name: 'Test ☆', en: 'Test ☆', stars: 0 }), v = K('test-5', 'Rare', { name: 'Test', en: 'Test', stars: 0 }), a = kampf(c), b = kampf(v);
  ok(B.isGoldStar(id) && B.rarTier(c.rar) === 5, id + ': Goldrahmen'); ok(nah(a.maxHp / b.maxHp / (B.effHp(c) / B.effHp(v)), 1.66) && nah(a.dmg / b.dmg / (B.effDmg(c) / B.effDmg(v)), 1.66), id + ': +66 % KP und Schaden');
  ok(CL.cardChance(c) === CL.cardChance(sar), id + ': so selten wie Super Art Rare'); ok(FK.von(id, FK.art(c, true)).art === 'norm', id + ': normaler Bildausschnitt');
}
ok(B.rarMul(K('ex15-32', 'Rare')) === 1 && B.rarMul(K('ex16-103', 'Rare')) === 1, 'andere Karten der EX-Ära: kein Bonus');
ok(B.rarMul(CL.TRAINERS.christoph.fixed.card) === 1.66, 'Christophs Flemmli ★: +66 %')
// Delta-Species-Pokémon (v735): im Datensatz nur Common, Uncommon und Rare
const DELTA = { ex11: 35, ex12: 1, ex13: 49, ex14: 12, ex15: 77, np: 1, pop4: 3, pop5: 7 }; let dn = 0;
for (const s in DELTA) { let k = 0; for (let i = 1; i < 120; i++) if (B.isDelta(s + '-' + i)) {
  const id = s + '-' + i, c = K(id, 'Common', { name: 'Test δ', en: 'Test δ', stars: 0 }), v = K('test-5', 'Rare', { name: 'Test', en: 'Test', stars: 0 }), a = kampf(c), b = kampf(v); k++; dn++;
  ok(B.rarTier(c.rar) === 4 && !B.isGoldStar(id), id + ': lila Rahmen'); ok(nah(a.maxHp / b.maxHp / (B.effHp(c) / B.effHp(v)), 1.5) && nah(a.dmg / b.dmg / (B.effDmg(c) / B.effDmg(v)), 1.5), id + ': +50 % KP und Schaden');
  ok(CL.cardChance(c) === CL.cardChance(ar), id + ': so selten wie Art Rare'); ok(FK.von(id, FK.art(c, true)).art === 'norm', id + ': normaler Bildausschnitt');
} ok(k === DELTA[s], s + ': ' + k + ' Delta-Karten statt ' + DELTA[s]); }
ok(B.rarMul(K('ex15-90', 'Rare', { name: 'Altaria ex δ', en: 'Altaria ex δ', ex: true })) === 1.5, 'ex δ: +50 %');
for (const id of ['ex15-32', 'ex15-51', 'ex11-20', 'ex13-18']) ok(B.rarMul(K(id, 'Common')) === 1, id + ' ohne δ: kein Bonus');
// Kein Abzug mehr für ex- und V-Karten (v699, vorher −10 % KP und Schaden)
for (const o of [{ ex: true, name: 'Test-ex', en: 'Test ex' }, { name: 'Test V', en: 'Test V' }, { name: 'Test VMAX', en: 'Test VMAX' }]) {
  const c = K('test-6', 'Double rare', o), v = K('test-7', 'Rare', { name: 'Test', en: 'Test' }), a = kampf(c), b = kampf(v);
  ok(nah(a.maxHp / b.maxHp, B.effHp(c) / B.effHp(v)) && nah(a.dmg / b.dmg, B.effDmg(c) / B.effDmg(v)), o.en + ': normale KP und normaler Schaden');
}
// Häufigkeit je Karte im Vergleich zu einer Common (Werte seit v856)
for (const [rar, soll, o] of [['Common', 1], ['Rare', 0.9], ['Double rare', 0.4], ['Ultra Rare', 0.33], ['Mega Attack Rare', 0.25, { ex: true }], ['Hyper rare', 0.075], ['Illustration rare', 0.12, { stars: 1 }], ['Classic Collection', 0.05], ['Special illustration rare', 0.015, { stars: 2 }], ['Black White Rare', 0.015], ['Secret Rare', 0.015]]) {
  const w = CL.cardChance(K('test-8', rar, { stars: 0, ...o })); ok(Math.abs(w - soll) < 1e-9, rar + ': Häufigkeit ' + w + ' statt ' + soll);
}
// Ausgeloste Gegner ziehen mit denselben Häufigkeiten wie die Kartenwahl (je Sorte 40 Karten, ohne Sperrstufen)
{
  const S = [['Common', 1], ['Ultra Rare', 0.33], ['Mega Attack Rare', 0.25], ['Hyper rare', 0.075]], L = S.flatMap(([rar], s) => Array.from({ length: 40 }, (_, i) => ({ ...K('foe' + s + '-' + i, rar, { name: 'Test', en: 'Test' }), rank: 1 }))), z = [0, 0, 0, 0];
  let x = 7; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) z[+CL.enemies({ stage: 1, team: [], bank: [] }, L, rnd)[0].id[3]]++;
  S.forEach(([rar, soll], s) => ok(Math.abs(z[s] / z[0] / soll - 1) < 0.12, 'Gegner ' + rar + ': ' + (z[s] / z[0]).toFixed(3) + ' statt ' + soll));
}
// Pokémon-Händler und Wundertausch ziehen ebenso (v896, vorher jede Karte gleich oft)
{
  const S = [['Common', 1], ['Double rare', 0.4], ['Illustration rare', 0.12, { stars: 1 }], ['Hyper rare', 0.075]], L = S.flatMap(([rar, , o], s) => Array.from({ length: 40 }, (_, i) => ({ ...K('t' + s + '-' + i, rar, { name: 'Test', en: 'Test', ...o }), rank: 0.5 })));
  let x = 11; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, run = () => ({ stage: 20, team: [{ id: 't0-0', level: 5, moves: [null] }], bank: [] });
  for (const [art, zieh] of [['Händler', () => CL.trader(run(), L, rnd).get], ['Wundertausch', () => CL.wonder(run(), 0, L, rnd).id]]) {
    const z = [0, 0, 0, 0]; for (let i = 0; i < 20000; i++) z[+zieh()[1]]++;
    S.forEach(([rar, soll], s) => { const h = z[s] / 40 / (z[0] / 39); ok(Math.abs(h / soll - 1) < 0.15, art + ' ' + rar + ': ' + h.toFixed(3) + ' statt ' + soll); }); // die abgegebene Common kommt nicht zurück
  }
}
// RGB-Mews in jedem Run (v895): ohne „30 Jahre“ 0,1 % einer Common, nie in der Rangliste der Sets und nie, nur weil sonst nichts übrig ist
{
  const TY = ['Fire', 'Water', 'Psychic'], P = {}; for (let i = 0; i < 60; i++) P['x-' + i] = { ...K('x-' + i, 'Common', { name: 'Test' + i, en: 'Test' + i }), hp: 60 + i, type: TY[i % 3], stage: 'Basic' };
  for (const id of CL.RGB_IDS) P[id] = { ...K(id, 'RGB Rare', { hp: 60, dmg: 10 }), stage: 'Basic', noPool: true, rgbFremd: true };
  const R = CL.rank(P); ok(R.length === 60 && R.rgb.length === 3, 'fremde RGB-Mews neben der Rangliste'); ok(R.rgb.every(c => Math.abs(CL.cardChance(c) - 0.001) < 1e-9), 'fremdes RGB-Mew: Häufigkeit 0,1 %');
  const rnd = (x => () => (x = x * 16807 % 2147483647) / 2147483647)(11), lauf = x => ({ ...CL.newRun('nuzlocke'), stage: 60, team: [], bank: [], ...x }), rgb = id => CL.RGB_IDS.includes(id), N = 60000, zahl = f => { let z = 0; for (let i = 0; i < N; i++) z += f().filter(rgb).length; return z; };
  const soll = 0.003 / 60.003 * 3 * N, z1 = zahl(() => CL.makeOffer(lauf(), R, rnd).map(o => o.id)), z2 = zahl(() => CL.makeOffer(lauf({ only: 'gold' }), R, rnd).map(o => o.id));
  ok(z1 > 0 && z1 < soll * 2.2, 'Kartenwahl: ' + z1 + ' statt rund ' + soll.toFixed(0)); ok(z2 < soll * 2.2, 'Premium-Booster ohne Goldkarten im Set: ' + z2 + ' statt rund ' + soll.toFixed(0));
  const klein = CL.rank(Object.fromEntries(Object.entries(P).filter(([id]) => rgb(id) || +id.slice(2) < 2))); let w = 0; for (let i = 0; i < 2000; i++) w += CL.makeOffer(lauf(), klein, rnd).filter(o => rgb(o.id)).length;
  ok(w < 20, 'zu wenige Karten: RGB-Mew füllt nicht auf (' + w + ')'); ok(CL.legendPool(lauf(), R).length === 0 && CL.legendMeet(lauf(), R, rnd) === null, 'legendäre Begegnung: nur mit Legendären aus den Sets');
  const drin = CL.rank({ ...P, '30th-R': { ...P['30th-R'], noPool: false, rgbFremd: false } }); ok(Math.abs(CL.cardChance(drin.find(c => c.id === '30th-R')) - 0.005) < 1e-9, 'mit „30 Jahre“: 0,5 %');
  // Gegner nie mit RGB-Mew: normale, Elite, Arenaleiter, Top 4, Rivalen, Team Rocket, auch wenn „30 Jahre“ gewählt ist
  const nurRgb = CL.rank(Object.fromEntries(Object.entries(P).filter(([id, c]) => rgb(id) || c.type !== 'Psychic' || +id.slice(2) < 12).map(([id, c]) => [id, { ...c, noPool: false, rgbFremd: false }]))); ok(nurRgb.some(c => rgb(c.id)), 'RGB-Mews im Topf');
  let da = 0; const zu = L => { da += L.length; ok(L.length && !L.some(e => rgb(e.id)), 'Gegner mit RGB-Mew'); };
  for (let i = 0; i < 300; i++) { zu(CL.enemies(lauf(), nurRgb, rnd)); zu(CL.enemies(lauf({ elite: true }), nurRgb, rnd)); zu(CL.gymTeam(lauf({ gym: { type: 'Psychic', n: 5 }, champs: [] }), nurRgb, rnd)); zu(CL.gymTeam(lauf({ gym: { top: Object.keys(CL.TOP4).find(k => CL.TOP4[k].type === 'Psychic'), n: 5 }, champs: [] }), nurRgb, rnd)); zu(CL.rivalTeam(lauf(), nurRgb, 'lola', rnd)); zu(CL.rocketTeam(lauf(), nurRgb, rnd)); }
  ok(da > 3000, 'Gegner gezogen: ' + da);
  // Rot, Grün und Blau sind drei verschiedene Karten: alle zugleich im Team, dieselbe nochmal steigt auf
  CL.markEvo(P); const trio = lauf({ phase: 'pick' }), nimm = id => { trio.phase = 'pick'; trio.offer = [{ id }]; return CL.applyPick(trio, trio.offer[0]); };
  for (const id of CL.RGB_IDS) nimm(id); ok(trio.team.map(m => m.id).join() === CL.RGB_IDS.join(), 'alle drei RGB-Mews zugleich im Team: ' + trio.team.map(m => m.id));
  const lv = trio.team[1].level; ok(nimm('30th-G') === 'levelup' && trio.team.length === 3 && trio.team[1].level > lv, 'dasselbe RGB-Mew nochmal: Level auf');
  ok(CL.makeOffer(lauf({ only: 'glow', team: [{ id: '30th-G', level: 3, moves: [null] }] }), R, rnd)[0].id === '30th-G', 'leuchtendes Booster: auch ein fremdes RGB-Mew aus dem Team');
}
console.log(n - bad + ' von ' + n + ' Prüfungen bestanden'); process.exit(bad ? 1 : 0);
