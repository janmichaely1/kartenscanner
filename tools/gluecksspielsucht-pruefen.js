// Prüft „Glücksspielsucht“ am Glücksautomaten (Pokémon gegen Spins): node tools/gluecksspielsucht-pruefen.js
const CL = require('../cardlocke.js');
let fehler = 0; const ok = (b, m) => { if (!b) { fehler++; console.log('FEHLER ' + m); } };
const RAR = ['Common', 'Uncommon', 'Rare', 'Double rare', 'Illustration rare', 'Special illustration rare'], SOLL = [1, 1, 2, 3, 4, 5];
const P = Object.fromEntries(RAR.map((r, i) => ['k' + i, { id: 'k' + i, name: 'K' + i, en: 'K' + i, type: 'Fire', hp: 90, dmg: 50, rarEn: r }]));
const neu = (team, bank = [], e = {}) => ({ mode: 'normal', stage: 20, phase: 'event', trainer: 'nurse', boosts: [], log: [], bag: {}, team: team.map(i => ({ id: 'k' + i, level: 5, moves: [null] })), bank: bank.map(i => ({ id: 'k' + i, level: 5, moves: [null] })), event: { type: 'slot', n: CL.SLOT_N, ...e } });

SOLL.forEach((n, i) => { const r = neu([i, (i + 1) % 6]); ok(CL.slotSucht(r, 0, P) === n && CL.slotN(r) === CL.SLOT_N + n, RAR[i] + ' gibt nicht ' + n); ok(r.team.length === 1 && r.team[0].id !== 'k' + i, 'Pokémon noch da'); });
{ const r = neu([0]); ok(!CL.suchtOk(r) && !CL.slotSucht(r, 0, P) && r.team.length === 1, 'letztes Pokémon abgegeben'); }
{ const r = neu([0], [5]); ok(CL.slotSucht(r, 0, P) === 1 && r.team[0].id === 'k5' && !r.bank.length, 'Pokéball rückt nicht nach'); }
{ const r = neu([0, 1], [5]); ok(CL.slotSucht(r, -1, P) === 5 && r.team.length === 2 && !r.bank.length, 'Abgeben aus dem Pokéball'); }
for (const o of [{ tm: { k: 'fire' } }, { ask: 'claw' }, { pack: 'pack' }, { n: 0 }, { n: CL.SLOT_N - 1 }]) { const r = neu([0, 1], [], { card: 'k0', ...o }); ok(!CL.slotSucht(r, 1, P), 'zu früh abgegeben: ' + JSON.stringify(o)); }
{ // alle Spins verbraucht: danach geht es weiter, genau so oft wie abgegeben
  const r = neu([0, 3, 4], [], { card: 'k0', n: CL.SLOT_N }); ok(CL.spinSlot(r, [], P, Math.random) === null, 'gratis gedreht');
  CL.slotSucht(r, 1, P); let z = 0, q = 0; const nie = () => 0.3 + (q = (q + 0.37) % 0.69); /* nie gewinnen, aber verschiedene Symbole */ while (z < 20 && CL.spinSlot(r, [], P, nie)) z++; ok(z === 3, z + ' statt 3 Spins');
}
{ // Karte aus dem Automaten abgeben, Item und Beere werden weitergegeben, dann zurück zum Automaten
  const r = neu([2, 1], [], { card: 'k2' }); Object.assign(r.team[0], { item: 'claw', berry: 'sitrus' }); const e = r.event; CL.slotSucht(r, 0, P);
  ok(e.card === null, 'Karte steckt noch'); ok(r.event.found === 'erbe' && r.event.pick === 'claw', 'Item nicht angeboten'); CL.endEvent(r); ok(r.event.pick === 'sitrus', 'Beere nicht angeboten'); CL.endEvent(r);
  ok(r.event === e && r.phase === 'event' && CL.slotN(r) === CL.SLOT_N + 2, 'nicht zurück am Automaten');
}
for (const [team, da] of [[[0, 1, 5], true], [[0], false]]) { // letzter Spin gewinnt ein Booster: erst öffnen, dann kommt das Angebot, nur mit einem Pokémon ist gleich Schluss
  const r = neu(team, [], { card: 'k0', pack: 'pack', spin: { win: 'pack', g: [[], [], []], old: { id: 'k0' } } }); CL.slotPack(r, Object.values(P), Math.random, new Set());
  ok(!!(r.event && r.event.type === 'slot') === da && CL.suchtOk(r) === da, 'nach dem Booster falsch bei ' + team.length);
}
{ const r = neu([0, 1]); CL.slotSucht(r, 0, P); r.event = { type: 'slot' }; ok(CL.slotN(r) === CL.SLOT_N, 'Spins gelten im nächsten Event weiter'); }
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
