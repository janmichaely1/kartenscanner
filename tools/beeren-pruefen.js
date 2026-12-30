// Prüft die Beeren in den Arenen (Cardlocke): node tools/beeren-pruefen.js [Kämpfe je Arena]
const B = require('../battle.js'), AR = require('../arenas.js');
let fehler = 0; const f = m => { if (++fehler < 20) console.log('FEHLER ' + m); }, N = +process.argv[2] || 60;
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting'];
const karten = () => Array.from({ length: 10 }, (_, i) => ({ id: 'k' + i, name: 'K' + i, type: T[Math.floor(Math.random() * T.length)], hp: 90 + Math.floor(Math.random() * 60), dmg: 50, team: i < 5 ? 'p' : 'e' }));
const ALT = ['heal', 'haste', 'shield', 'power'], arten = Object.keys(AR.BERRY_COL);
const neu = (id, o) => new B.Sim(karten(), Math.random, { arena: id, ...o });

{ // Regel: Platz frei = mitnehmen, Platz voll = die neue wirkt sofort, die getragene bleibt
  for (const k of arten) {
    const s = neu('route', { teams: true }); for (let i = 0; i < 40; i++) s.step(0.05);
    const p = s.alive()[0], t = s.t; p.hp = p.maxHp; p.berry = null; p.item = null; p.ate = 0; p.snack = null;
    s.env.take(p, 'salac'); if (p.berry !== 'salac' || p.ate) f('freier Platz: Beere nicht mitgenommen');
    p.hp = k === 'berry' || k === 'sitrus' ? Math.round(p.maxHp * 0.4) : p.maxHp; const hp = p.hp; p.st.haste = p.st.shield = 0; p.st.power = null; p.st.para = k === 'lum' ? t + 5 : 0;
    s.env.take(p, k);
    if (p.berry !== 'salac') f(k + ': getragene Beere ist weg'); if (p.ate !== 1 || p.snack.join() !== k) f(k + ': nicht sofort gegessen');
    const ok = { berry: () => p.hp > hp, sitrus: () => p.hp > hp, lum: () => !(p.st.para > t), ganlon: () => p.st.shield > t, liechi: () => p.st.power.mul === 1.5, salac: () => p.st.haste > t, lansat: () => p.vtN === 3, leppa: () => p.moves.every(m => !(m.next < Infinity) || m.next <= t) }[k]();
    if (!ok) f(k + ': wirkt nicht');
    p.hp = p.maxHp; s.env.take(p, 'berry'); if (p.ate !== 2 || p.berry !== 'salac') f('ohne Nutzen: nicht gegessen'); // volle KP
  }
}
{ // Werte der Beeren (v627): Schwelle, Heilung, Schild, Schaden
  for (const [k, ab, heilt] of [['berry', 0.3, 0.2], ['sitrus', 0.4, 0.3]]) {
    const s = neu('classic', { teams: true }), p = s.alive()[0]; p.item = null; p.maxHp = 1000; p.berry = k;
    p.hp = ab * 1000; s.nibble(p); if (p.berry !== k || p.hp !== ab * 1000) f(k + ': wirkt schon bei ' + ab * 100 + ' % KP');
    p.hp = ab * 1000 - 1; s.nibble(p); if (p.berry || p.hp !== ab * 1000 - 1 + heilt * 1000) f(k + ': heilt falsch, KP ' + p.hp);
    if (!B.ITEMS[k].d.startsWith('Unter ' + ab * 100 + ' % KP: heilt ' + heilt * 100 + ' %')) f(k + ': Beschreibung passt nicht');
  }
  const DEF = { n: 'Test', k: 'normal', arch: 'proj', tier: 1, mult: 1 };
  const schaden = (vor, nach = 0) => { // Schaden eines Treffers, nach Sekunden seit dem Essen, im Verhältnis zu ohne Beere
    const mess = mit => { let sum = 0; for (let i = 0; i < 300; i++) { const s = new B.Sim([0, 1].map(j => ({ id: 'x' + j, name: 'X', type: 'Colorless', hp: 100, dmg: 50, team: j ? 'e' : 'p' })), Math.random, { arena: 'classic', teams: true }), a = s.slots.find(q => q && q.team === 'p'), b = s.slots.find(q => q && q.team === 'e'); s.t = 5; a.item = b.item = null; b.hp = b.maxHp = 1e6; if (mit) vor(s, a, b); s.t += nach; s.rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(i + 1); s.hitUnit(a, b, 1000, DEF, {}); sum += 1e6 - b.hp; } return sum; };
    return mess(true) / mess(false);
  };
  const gleich = (n, ist, soll) => { if (Math.abs(ist - soll) > 0.01) f(n + ': ' + ist.toFixed(3) + ' statt ' + soll); };
  const lin = (s, a, b) => s.eat(b, 'ganlon'), lyd = (s, a) => s.eat(a, 'liechi');
  gleich('Lingan', schaden(lin, 2.9), 0.5); gleich('Lingan danach', schaden(lin, 3.1), 1); gleich('anderer Schild', schaden((s, a, b) => { b.st.shield = s.t + 6; }), 0.7);
  gleich('Lingan, dann anderer Schild', schaden((s, a, b) => { b.st.shield = s.t + 6; s.eat(b, 'ganlon'); }, 3.1), 0.7);
  gleich('Lydzi', schaden(lyd, 4.9), 1.5); gleich('Lydzi danach', schaden(lyd, 5.1), 1);
}
let ges = 0, sofort = 0, kampf = 0;
for (const [id] of Object.entries(AR.ARENAS)) for (const ffa of [false, true]) { // Cardlocke: nur Beeren, aus Schätzen auch Sonderbonbons und Items. Turnier: nur die alten Objekte
  let n = 0, sn = 0, s, dauer = 0, sieg = 0;
  for (let i = 0; i < (ffa ? 5 : N); i++) {
    s = neu(id, { teams: true, ffa }); if (!s.env) break; const nimm = s.env.take; s.env.take = function (p, k) { if (!AR.FUND_COL[k]) n++; if (ffa ? !ALT.includes(k) : !arten.includes(k) && !AR.FUND_COL[k]) f(id + (ffa ? ' Turnier' : '') + ': ' + k + ' eingesammelt'); return nimm.call(this, p, k); };
    let z = 0; while (!s.done && z++ < 20000) { s.step(0.05); s.events.length = 0; } if (!s.done) f(id + ': Kampf endet nicht');
    for (const p of [...s.alive(), ...s.ko]) sn += (p.snack || []).length; dauer += s.t; if (s.alive().some(p => p.team === 'p')) sieg++;
  }
  if (!ffa && s.env) { console.log(id.padEnd(10) + (n / N).toFixed(2) + ' Beeren je Kampf, ' + (sn / N).toFixed(2) + ' sofort gegessen, ' + (dauer / N).toFixed(1) + ' s, ' + Math.round(sieg / N * 100) + ' % Siege'); ges += n; sofort += sn; kampf += N; }
}
console.log('Schnitt: ' + (ges / kampf).toFixed(2) + ' Beeren je Kampf, davon ' + (sofort / kampf).toFixed(2) + ' sofort');
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
