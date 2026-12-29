// Prüft Schlaf und Traumfresser (Darkrai): node tools/traumfresser-pruefen.js
// Schlaf ist st.sleep = Zeitpunkt, bis zu dem das Pokémon schläft
const B = require('../battle.js');
let fehler = 0; const f = m => { fehler++; console.log('FEHLER ' + m); };
const folge = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const DREAM = B.SIG.dreamEater, ANDERE = { n: 'Test', k: 'dark', arch: 'proj', tier: 1, mult: 1 };
const kampf = (seed, typ = 'Colorless') => {
  const s = new B.Sim([0, 1].map(j => ({ id: 'x' + j, name: 'X', type: j ? typ : 'Colorless', hp: 100, dmg: 50, team: j ? 'e' : 'p' })), Math.random, { arena: 'classic', teams: true });
  const a = s.slots.find(q => q && q.team === 'p'), b = s.slots.find(q => q && q.team === 'e');
  s.t = 5; a.item = b.item = null; a.dmg = 1000; a.maxHp = b.maxHp = b.hp = 1e6; a.hp = 1000; s.rnd = folge(seed); return { s, a, b };
};
const treffer = (def, schlafBis) => { let sum = 0; for (let i = 1; i <= 50; i++) { const { s, a, b } = kampf(i); if (schlafBis != null) b.st.sleep = schlafBis; s.hitUnit(a, b, 1000, def, {}); sum += 1e6 - b.hp; } return sum; };
const gleich = (n, ist, soll) => { if (Math.abs(ist - soll) > 0.01) f(n + ': ' + ist.toFixed(3) + ' statt ' + soll); };

gleich('schlafender Gegner', treffer(DREAM, 9) / treffer(DREAM), 2);
gleich('wieder aufgewacht', treffer(DREAM, 4) / treffer(DREAM), 1);
gleich('andere Attacke gegen Schlafende', treffer(ANDERE, 9) / treffer(ANDERE), 1);

{ // ganze Attacke: Schaden und Heilung verdoppeln sich, der Text nennt es
  const ganz = schlaf => {
    const { s, a, b } = kampf(7); if (schlaf) b.st.sleep = 9;
    s.resolve({ a, b, def: DREAM, x: b.x, y: b.y, ux: 1, uy: 0, at: s.t, t0: s.t }); return { schaden: 1e6 - b.hp, heil: a.sh ? a.sh.heal : a.hp - 1000 };
  };
  const wach = ganz(false), schl = ganz(true);
  gleich('ganze Attacke, Schaden', schl.schaden / wach.schaden, 2); gleich('ganze Attacke, Heilung', schl.heil / wach.heil, 2);
}
const wahr = (n, x) => { if (!x) f(n); }, schritte = (s, n) => { for (let i = 0; i < n; i++) s.step(0.05); };
{ // Schlaf: bleibt stehen, greift nicht an, Abklingzeiten laufen nicht weiter, danach geht alles weiter
  const { s, a, b } = kampf(3); a.next = Infinity; for (const m of a.moves) m.next = Infinity; // a greift nicht an, b soll ungestört schlafen
  schritte(s, 4); b.kb = b.dash = null; b.next = s.t + 1; for (const m of b.moves) m.next = s.t + 1; b.castN = 0; const rest = b.next - s.t;
  s.sleep(b, 2, a); const x = b.x, y = b.y; wahr('schläft nicht ein', b.st.sleep > s.t);
  schritte(s, 38); gleich('Schlafender bewegt sich', Math.hypot(b.x - x, b.y - y), 0); wahr('greift im Schlaf an', !b.castN); gleich('Abklingzeit im Schlaf', b.next - s.t, rest);
  schritte(s, 60); wahr('schläft nach 2 s noch', !(b.st.sleep > s.t)); wahr('greift nach dem Schlaf nicht an', b.castN > 0); wahr('läuft nach dem Schlaf nicht', b.x !== x || b.y !== y);
}
{ // fertige Attacke bleibt fertig, wird aber erst nach dem Aufwachen eingesetzt
  const { s, a, b } = kampf(4); a.next = Infinity; for (const m of a.moves) m.next = Infinity; schritte(s, 4); b.next = s.t; b.castN = 0; s.pending = [];
  s.sleep(b, 2, a); schritte(s, 38); wahr('greift trotz Schlaf an', !b.castN);
}
{ // der erste Treffer weckt, Gift und Verbrennung nicht
  const { s, a, b } = kampf(5); s.sleep(b, 2, a); s.hurt(b, 5, 'poison', a); wahr('Gift weckt', b.st.sleep > s.t); s.hitUnit(a, b, 10, ANDERE, {}); wahr('Treffer weckt nicht', !(b.st.sleep > s.t));
  const v = b.hp; s.sleep(b, 2, a); s.hitUnit(a, b, 1000, DREAM, {}); const erst = v - b.hp; wahr('Traumfresser weckt nicht', !(b.st.sleep > s.t)); wahr('Traumfresser ohne doppelten Schaden', erst > 1700);
}
{ // wer gerade ausholt, schläft erst danach ein; Magnetsalve schützt; Befreien weckt; Elite schläft kürzer
  let k = kampf(6); k.b.busyUntil = k.s.t + 1; wahr('schläft mitten in der Attacke ein', !k.s.sleep(k.b, 2, k.a) && !(k.b.st.sleep > k.s.t));
  k = kampf(6); k.b.mag = { until: 99 }; wahr('Magnetsalve schützt nicht vor Schlaf', !k.s.sleep(k.b, 2, k.a));
  k = kampf(6); k.s.sleep(k.b, 2, k.a); k.s.cleanse(k.b, 1, 1); wahr('Prunusbeere weckt nicht', !(k.b.st.sleep > k.s.t));
  k = kampf(6); k.s.sleep(k.b, 2, k.a); k.s.cleanseOne(k.b, 1); wahr('Lebenstau weckt nicht', !(k.b.st.sleep > k.s.t));
  const s = new B.Sim([0, 1].map(j => ({ id: 'e' + j, name: 'E', type: 'Colorless', hp: 100, dmg: 50, team: j ? 'e' : 'p', elite: !!j })), Math.random, { arena: 'classic', teams: true }), e = s.slots.find(q => q && q.team === 'e');
  s.t = 5; s.sleep(e, 2, null); gleich('Elite', e.st.sleep - s.t, 0.5);
}
for (const [n, d, typ, soll] of [['Traumnebel', B.SIG.dreamMist, 'Colorless', 1], ['Traumnebel gegen Finsternis', B.SIG.dreamMist, 'Darkness', 1], ['Finsternis', B.moveNamed('Finsternis'), 'Colorless', 1], ['Finsternis gegen Finsternis', B.moveNamed('Finsternis'), 'Darkness', 0]]) {
  // schläfert jeden Gegner einmal ein und weckt ihn nicht selbst, hält sonst nichts fest und zieht nicht; der Text nennt es
  const def = d.arch ? d : B.atk(d.k, d.tier, d.v), { s, a, b } = kampf(8, typ); for (const q of [a, b]) { q.next = Infinity; for (const m of q.moves) m.next = Infinity; } b.x = a.x + 10; b.y = a.y;
  s.resolve({ a, b, def, x: b.x, y: b.y, ux: 1, uy: 0, at: s.t, t0: s.t }); let zeit = 0, folgen = 0, war = false, x = 0, y = 0, weg = 0;
  for (let i = 0; i < 160; i++) { s.step(0.05); const an = b.st.sleep > s.t; if (an) zeit += 0.05; if (an && !war) folgen++; if (an && war) weg = Math.max(weg, Math.hypot(b.x - x, b.y - y)); x = b.x; y = b.y; war = an; }
  wahr(n + ' schläfert ' + folgen + '-mal ein', folgen === soll); if (soll) wahr(n + ': ' + zeit.toFixed(2) + ' s Schlaf', Math.abs(zeit - 2) < 0.11); gleich(n + ' bewegt Schlafende', weg, 0);
  wahr(n + ' hält fest, verlangsamt, betäubt oder zieht', !b.st.root && !b.st.slow && !b.st.stun && !def.pull); wahr(n + ': kein Schaden', b.hp < 1e6);
  wahr(n + '-Text', B.describe(def).some(q => /schläft|schlafen/i.test(q)) && B.brief(def).fx.some(q => /schläft|schlafen/i.test(q)) && !B.describe(def).some(q => /hält fest|saugt/i.test(q)));
}
{ // liegende Flächen: nur der erste Treffer jeder Fläche weckt, spätere nicht; eine zweite Fläche weckt wieder
  const { s, a, b } = kampf(9), d = { n: 'Testfläche', k: 'normal', tier: 1, arch: 'zone', dur: 9, tick: 0.5, mult: 1 }, neu = () => s.zones.push({ def: d, a, x: b.x, y: b.y, r: 30, t0: s.t, until: s.t + 9, next: s.t }), takt = n => { for (let i = 0; i < n; i++) { s.t += 0.05; s.updateZones(0.05); } };
  s.sleep(b, 5, a); neu(); takt(1); wahr('erster Treffer der Fläche weckt nicht', !(b.st.sleep > s.t));
  s.sleep(b, 5, a); const kp = b.hp; takt(30); wahr('Fläche trifft nicht weiter', b.hp < kp); wahr('spätere Treffer der Fläche wecken', b.st.sleep > s.t);
  neu(); takt(1); wahr('zweite Fläche weckt nicht', !(b.st.sleep > s.t)); s.sleep(b, 5, a); s.hitUnit(a, b, 10, ANDERE, {}); wahr('Treffer außerhalb der Fläche weckt nicht', !(b.st.sleep > s.t));
}
{ // Sporenwolke der Riesenpilze: schläfert je Wolke einmal ein, Pflanzen-Pokémon nicht
  for (const gras of [false, true]) {
    const s = new B.Sim([0, 1].map(j => ({ id: 's' + j, name: 'S', type: gras ? 'Grass' : 'Colorless', hp: 100, dmg: 50, team: j ? 'e' : 'p' })), Math.random, { arena: 'mycel', teams: true });
    if (!s.env) { f('Pilz-Arena fehlt'); break; } schritte(s, 12); const b = s.slots.find(q => q && q.team === 'e'); for (const q of s.alive()) { q.next = Infinity; for (const m of q.moves) m.next = Infinity; } s.pending = [];
    s.env.clouds.push({ kind: 'sleep', x: b.x, y: b.y, r: 24, t0: s.t, until: s.t + 3, next: s.t }); let folgen = 0, war = false;
    for (let i = 0; i < 90; i++) { s.step(0.05); const an = b.st.sleep > s.t; if (an && !war) folgen++; war = an; } wahr('Sporenwolke' + (gras ? ' (Pflanze)' : '') + ': ' + folgen + '-mal eingeschlafen', folgen === (gras ? 0 : 1)); wahr('Sporenwolke verlangsamt noch', !b.st.slow);
  }
}
for (const [n, x] of [['Beschreibung', B.describe(DREAM)], ['Kurzfassung', B.brief(DREAM).fx]]) if (!x.some(q => /schlafende/i.test(q))) f(n + ' nennt den doppelten Schaden nicht: ' + x.join(' · '));
console.log(fehler ? fehler + ' Fehler' : 'Schlaf und Traumfresser: alles in Ordnung'); process.exit(fehler ? 1 : 0);
