// Prüft Reif der Tapferkeit, Luxusbombe, Fokusband und Nachttrage (v620): node tools/items-pruefen.js
// Stärke messen: node tools/items-pruefen.js messen [Kämpfe] [Item …], ein ganzes Team trägt das Item, das andere keins
const B = require('../battle.js'), CL = require('../cardlocke.js'), ST = require('../skilltree.js'), { karte } = require('./skills-pruefen.js');
if (process.argv[2] === 'messen') {
  const N = +process.argv[3] || 1200, K = process.argv.slice(4), A = ['classic', ...Object.keys(B.ARENAS).filter(k => k !== 'classic').slice(0, 5)];
  for (const k of K.length ? K : ['ohne', 'valor', 'luxbomb', 'focus', 'stretcher']) {
    let w = 0, weg = 0, bank = 0;
    for (let s = 0; s < N; s++) {
      const R = ST.rng(s * 17 + 3), C = Array.from({ length: 6 }, (_, i) => karte(Math.floor(R() * 11), i < 3 ? 'p' : 'e', { id: 'm' + i, pick: R() < 0.5 ? 1 : 0, ex: k.endsWith('ex') && i > 2, item: i < 3 && k !== 'ohne' && k !== 'ohneex' ? k.replace(/ex$/, '') : null }));
      const q = B.simulate(C, ST.rng(s + 1), { teams: true, arena: A[s % A.length], limit: 60 }); w += q.winTeam === 'p'; for (const f of [...q.alive(), ...q.ko]) { weg += !!f.spent; bank += !!f.carried; }
    }
    console.log(k.padEnd(10), (w / N * 100).toFixed(1) + ' % Siege, je Kampf ' + (weg / N).toFixed(2) + ' verbraucht, ' + (bank / N).toFixed(2) + ' auf die Bank');
  }
  process.exit(0);
}
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } };
const kampf = (own, foe = [{}], o = {}) => { const s = new B.Sim([...own.map((c, i) => karte(i, 'p', { id: 'p' + i, cid: 'p' + i, ...c })), ...foe.map((c, i) => karte(i + 3, 'e', { id: 'e' + i, ...c }))], ST.rng(5), { teams: true, arena: 'classic', ...o }), g = id => s.slots.find(f => f && f.id === id); return { s, g }; };
const NAH = { n: 'Test', k: 'normal', arch: 'melee', tier: 1, mult: 1 }, FERN = { ...NAH, arch: 'proj' };
const schaden = (own, foe) => { let sum = 0; for (let i = 0; i < 400; i++) { const { s, g } = kampf([own], [foe]); s.rnd = ST.rng(i); const b = g('e0'), h = b.hp = b.maxHp = 1e6; s.hitUnit(g('p0'), b, 1000, FERN, {}); sum += h - b.hp; } return sum; };

{ // Reif der Tapferkeit
  const q = (own, foe) => schaden({ ...own, item: 'valor' }, foe) / schaden(own, foe), nah = (a, b) => Math.abs(a - b) < 0.01;
  ok(nah(q({}, { ex: true }), 1.3), 'Reif gegen ex: +30 %'); for (const e of ['V', 'VMAX', 'VSTAR', 'GX', 'EX', 'ex']) ok(nah(q({}, { en: 'Mewtwo ' + e }), 1.3), 'Reif gegen ' + e);
  ok(nah(q({}, {}), 1), 'Reif gegen normale Karte: nichts'); ok(nah(q({ ex: true }, { ex: true }), 1), 'Träger ist selbst ex: nichts'); ok(!B.isRegel({ en: 'Unown V' }), 'Icognito V zählt nicht');
}
{ // Fokusband
  const { s, g } = kampf([{ item: 'focus' }, {}]), f = g('p0'), a = g('e0'); s.t = 5;
  s.hurt(f, 1e6, 'hit', a); ok(f.alive && f.hp === 1, 'Fokusband: überlebt mit 1 KP'); ok(f.item === null && String(f.spent) === 'focus', 'Fokusband: verbraucht'); f.hp = f.maxHp;
  s.t = 6.95; s.hurt(f, 5, 'hit', a); ok(f.hp === f.maxHp, 'Fokusband: 2 s unverwundbar'); s.t = 7.05; s.hurt(f, 5, 'hit', a); ok(f.hp === f.maxHp - 5, 'Fokusband: danach wieder verwundbar');
  s.hurt(f, 1e6, 'hit', a); ok(!f.alive, 'Fokusband: hilft nur einmal');
}
{ // Luxusbombe
  const { s, g } = kampf([{ item: 'luxbomb' }, {}]), f = g('p0'), a = g('e0'); f.hp = f.maxHp = 1e6; s.t = 5;
  s.hitUnit(a, f, 10, FERN, {}); ok(f.item === 'luxbomb' && a.hp === a.maxHp, 'Luxusbombe: nicht bei Geschossen'); s.hitUnit(a, f, 10, NAH, {});
  ok(a.maxHp - a.hp === Math.round(a.maxHp * 0.15), 'Luxusbombe: 15 % der max. KP'); ok(!!a.kb, 'Luxusbombe: Angreifer fliegt zurück'); ok(!f.item && String(f.spent) === 'luxbomb', 'Luxusbombe: verbraucht');
  const h = a.hp; s.hitUnit(a, f, 10, NAH, {}); ok(a.hp === h, 'Luxusbombe: nur einmal');
  const k = kampf([{ item: 'luxbomb' }, {}]); k.s.t = 5; k.g('p0').hp = 1; k.s.hitUnit(k.g('e0'), k.g('p0'), 1e5, NAH, {}); ok(!k.g('p0').alive && k.g('e0').hp < k.g('e0').maxHp, 'Luxusbombe: auch beim tödlichen Treffer');
}
{ // Nachttrage
  const neu = (own = [{ item: 'stretcher' }, {}]) => { const x = kampf(own); x.s.t = 5; x.f = x.g('p0'); x.a = x.g('e0'); return x; };
  let x = neu(); x.s.hurt(x.f, Math.floor(x.f.maxHp * 0.85), 'hit', x.a); ok(x.f.alive, 'Nachttrage: über 10 % passiert nichts');
  x.s.hurt(x.f, Math.ceil(x.f.maxHp * 0.06), 'hit', x.a); ok(!x.f.alive && x.f.carried && x.f.hp > 0, 'Nachttrage: bei 10 % aus dem Kampf'); ok(!x.a.kills && !x.s.events.some(e => e.e === 'ko'), 'Nachttrage: zählt nicht als K.o.'); ok(x.f.item === 'stretcher', 'Nachttrage: bleibt erhalten');
  let z = 0; while (!x.s.done && z++ < 20000) x.s.step(0.05); ok(x.s.done && !x.f.alive, 'Nachttrage: kommt im selben Kampf nicht zurück');
  x = neu(); x.s.hurt(x.f, 1e6, 'hit', x.a); ok(!x.f.alive && !x.f.carried, 'Nachttrage: direkt tödlicher Treffer ist ein K.o.');
  x = neu([{ item: 'stretcher' }]); x.s.hurt(x.f, Math.floor(x.f.maxHp * 0.95), 'hit', x.a); ok(x.f.alive, 'Nachttrage: das letzte Pokémon kämpft weiter');
  x = neu([{ item: 'stretcher', berry: 'berry' }, {}]); x.s.hurt(x.f, Math.floor(x.f.maxHp * 0.95), 'hit', x.a); ok(x.f.alive && !x.f.berry, 'Nachttrage: die Beere wirkt zuerst');
}
{ // Giftstich und Tremendous Bomb: je Tick 5 %, sonst wie bisher
  const quote = (item, o) => { let n = 0; const N = 6000, { s, g } = kampf([{ item }], [{}]), a = g('p0'), b = g('e0'); s.rnd = ST.rng(3); s.addPoison = () => n++; b.maxHp = 1e9; for (let i = 0; i < N; i++) { b.hp = 1e9; b.st = {}; s.pending = []; s.hitUnit(a, b, 100, FERN, o); n += s.pending.filter(p => p.bomb).length; } return n / N; };
  const nah = (x, y, t) => ok(Math.abs(x - y) < 0.02, t + ': ' + (x * 100).toFixed(1) + ' %');
  nah(quote('barb', {}), 0.5, 'Giftstich einzeln 50 %'); nah(quote('barb', { area: true }), 0.25, 'Giftstich Fläche 25 %'); nah(quote('barb', { area: true, tick: true }), 0.05, 'Giftstich Tick 5 %');
  nah(quote('bomb', {}), 0.1, 'Bomb einzeln 10 %'); nah(quote('bomb', { area: true }), 0.1, 'Bomb Fläche 10 %'); nah(quote('bomb', { area: true, tick: true }), 0.05, 'Bomb Tick 5 %');
  // echte Attacken: jeder Zonentreffer muss als Tick ankommen
  for (const [n, tick] of [['Lähmfeld', true], ['Blizzard', true], ['Gewittersturm', true], ['Feenringe', true], ['Erdbeben', false]]) { const { s } = kampf([{ moves: [B.moveNamed(n)], hpMul: 50, dmgMul: 0.1 }, {}], [{ hpMul: 50, dmgMul: 0.1 }, { hpMul: 50, dmgMul: 0.1 }]), H = s.hurt, seen = []; s.hurt = function (b, d, k, a) { if (a && a.id === 'p0' && (k === 'hit' || k === 'crit') && this.hitDef && this.hitDef.n === n) seen.push(!!this.hitTick); return H.apply(this, arguments); }; for (let i = 0; i < 1200 && !s.done; i++) s.step(0.05); ok(seen.length && (tick ? seen.includes(true) : !seen.includes(true)), n + ': Tick ' + tick + ' (' + seen.length + ' Treffer)'); }
}
{ // Nach dem Kampf
  const run = { team: [{ id: 'a', item: 'focus' }, { id: 'b', item: 'luxbomb' }, { id: 'c', item: 'stretcher' }, { id: 'd', item: 'focus' }], bank: [] };
  CL.keepBerries(run, [{ cid: 'a', item: null, spent: ['focus'] }, { cid: 'b', item: null, spent: ['luxbomb'] }, { cid: 'c', item: 'stretcher', carried: true }, { cid: 'd', item: 'focus' }]);
  ok(run.team.map(m => m.item || '-').join() === '-,-,stretcher,focus', 'Nach dem Kampf: Verbrauchtes ist weg, der Rest bleibt');
  for (const k of ['valor', 'luxbomb', 'stretcher']) ok(CL.lootKeys().includes(k), k + ' ist zu finden');
}
{ let lang = 0; for (let i = 0; i < 200; i++) { const it = ['valor', 'luxbomb', 'focus', 'stretcher'], C = Array.from({ length: 10 }, (_, j) => karte(i + j * 3, j < 5 ? 'p' : 'e', { id: 'z' + j, item: it[(i + j) % 4], ex: j % 3 === 0 })), q = B.simulate(C, ST.rng(i), { teams: true, limit: 60 }); lang = Math.max(lang, q.t); if (!q.done || q.alive().length + q.ko.length !== 10 || new Set(q.ko).size !== q.ko.length) ok(false, 'Kampf ' + i + ' geht nicht auf'); } ok(lang < 62, 'Kämpfe enden'); }
console.log(n + ' Prüfungen, ' + bad + ' falsch'); process.exit(bad ? 1 : 0);
