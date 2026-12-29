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
    const ok = { berry: () => p.hp > hp, sitrus: () => p.hp > hp, lum: () => !(p.st.para > t), ganlon: () => p.st.shield > t, liechi: () => p.st.power.mul === 1.3, salac: () => p.st.haste > t, lansat: () => p.vtN === 3, leppa: () => p.moves.every(m => !(m.next < Infinity) || m.next <= t) }[k]();
    if (!ok) f(k + ': wirkt nicht');
    p.hp = p.maxHp; s.env.take(p, 'berry'); if (p.ate !== 2 || p.berry !== 'salac') f('ohne Nutzen: nicht gegessen'); // volle KP
  }
}
let ges = 0, sofort = 0, kampf = 0;
for (const [id] of Object.entries(AR.ARENAS)) for (const ffa of [false, true]) { // Cardlocke: nur Beeren. Turnier: nur die alten Objekte
  let n = 0, sn = 0, s, dauer = 0, sieg = 0;
  for (let i = 0; i < (ffa ? 5 : N); i++) {
    s = neu(id, { teams: true, ffa }); if (!s.env) break; const nimm = s.env.take; s.env.take = function (p, k) { n++; if (ffa ? !ALT.includes(k) : !arten.includes(k)) f(id + (ffa ? ' Turnier' : '') + ': ' + k + ' eingesammelt'); return nimm.call(this, p, k); };
    let z = 0; while (!s.done && z++ < 20000) { s.step(0.05); s.events.length = 0; } if (!s.done) f(id + ': Kampf endet nicht');
    for (const p of [...s.alive(), ...s.ko]) sn += (p.snack || []).length; dauer += s.t; if (s.alive().some(p => p.team === 'p')) sieg++;
  }
  if (!ffa && s.env) { console.log(id.padEnd(10) + (n / N).toFixed(2) + ' Beeren je Kampf, ' + (sn / N).toFixed(2) + ' sofort gegessen, ' + (dauer / N).toFixed(1) + ' s, ' + Math.round(sieg / N * 100) + ' % Siege'); ges += n; sofort += sn; kampf += N; }
}
console.log('Schnitt: ' + (ges / kampf).toFixed(2) + ' Beeren je Kampf, davon ' + (sofort / kampf).toFixed(2) + ' sofort');
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
