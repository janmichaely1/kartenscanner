// Prüft Seltenheitsbonus und Häufigkeit von RGB-Mew und Art Rares (v638): node tools/seltenheit-pruefen.js
const B = require('../battle.js'), CL = require('../cardlocke.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } }, nah = (a, b) => Math.abs(a - b) < 0.015;
const K = (id, rar, o = {}) => B.sarFix({ id, name: 'Mew', en: 'Mew', type: 'Psychic', hp: 100, dmg: 50, rar, rarEn: rar, ...o });
const kampf = c => new B.Sim([{ ...c, id: 'p0:' + c.id, cid: c.id, team: 'p' }, { ...K('test-9', 'Common'), id: 'e0:test-9', cid: 'test-9', team: 'e' }], () => 0.5, { teams: true }).slots.find(f => f && f.team === 'p');
const sar = K('test-1', 'Special illustration rare', { stars: 2 }), ar = K('test-2', 'Illustration rare', { stars: 1 }), com = K('test-3', 'Common');
for (const id of ['30th-R', '30th-G', '30th-B']) {
  const c = K(id, 'RGB Rare'), f = kampf(c), j = B.effHp(c) / B.effHp(com);
  ok(B.rarMul(c) === 2, id + ': Bonus +100 %'); ok(B.rarTier(c.rar) === 5, id + ': Goldrahmen');
  ok(nah(f.maxHp / kampf(com).maxHp / j, 2) && nah(f.dmg / kampf(com).dmg / (B.effDmg(c) / B.effDmg(com)), 2), id + ': doppelte KP und doppelter Schaden im Kampf');
  ok(nah(f.cdK / kampf(com).cdK, 0.7), id + ': −30 % Abklingzeit im Kampf'); ok(nah(CL.cardChance(c) / CL.cardChance(sar), 0.5), id + ': halb so oft wie Super Art Rare');
}
ok(B.rarMul(ar) === 1.5 && nah(kampf(ar).maxHp / kampf(com).maxHp, 1.5), 'Art Rare: +50 %'); ok(B.rarTier(ar.rar) === 4, 'Art Rare: Rahmen lila');
ok(B.rarMul(sar) === 1.66 && B.rarMul(K('test-4', 'Black White Rare')) === 1.66, 'Super Art Rare und Black White: +66 %'); ok(B.rarMul(K('30th-066', 'Double rare')) === 1, 'anderes Mew: kein Bonus');
console.log(n - bad + ' von ' + n + ' Prüfungen bestanden'); process.exit(bad ? 1 : 0);
