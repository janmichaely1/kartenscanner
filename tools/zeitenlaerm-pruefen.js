// Prüft Zeitenlärm (Dialga): lädt 3,5 echte Sekunden, der ganze Kampf läuft dabei halb so schnell, die Kampfzeit oben normal: node tools/zeitenlaerm-pruefen.js
const B = require('../battle.js'), ST = require('../skilltree.js'); require('../skills.js');
let ok = 0, bad = 0; const soll = (n, w, x = '') => { if (w) ok++; else { bad++; console.log('FALSCH', n, x); } }, nah = (a, b, e = 0.04) => Math.abs(a - b) < e;
const K = (id, team, m) => ({ id, name: 'Pidgey', en: 'Pidgey', type: 'Colorless', hp: 9000, rarity: 'Rare', level: 17, retreat: 2, weak: [], resist: [], team, moves: [m] });
const NORM = { k: 'normal', tier: 1, v: 0 }, ZEIT = { k: 'dragon', tier: 5, v: 'timeRoar' }, DT = 1 / 60;
// halb: Dialga lädt ab etwa 1 s. mach(s, g, r): jeden Schritt, r = echte Sekunden seit Beginn des Aufladens
function lauf(o = {}) {
  const s = new B.Sim([K('a', 'p', ZEIT), K('b', 'p', NORM), K('e', 'e', o.zug || NORM), K('f', 'e', o.zug2 || NORM)], ST.rng(3), { teams: true, arena: 'classic', limit: o.limit || 60 });
  const g = i => s.slots.find(x => x && x.id === i), ev = []; s.rocks.length = 0; for (const i of ['b', 'e', 'f']) g(i).next = 99; g('a').next = o.ohne ? 99 : 1; if (o.vor) o.vor(s, g);
  const R = { s, g, ev, lade0: null, schuss: null, log: [] };
  for (let i = 1; i < (o.n || 420) && !s.done; i++) { s.step(DT); const E = s.events.splice(0), real = i * DT; ev.push(...E);
    if (R.lade0 == null && E.some(q => q.e === 'charge' && q.def.kreis)) { R.lade0 = real; R.t0 = s.t; } if (!R.schuss && s.pending.some(p => p.tide && p.def.kreis)) R.schuss = real;
    if (!nah(s.zeit, real, 1e-6)) R.schief = real; R.log.push({ real, t: s.t, k: s.zeitK() }); if (o.mach && R.lade0 != null) o.mach(s, g, real - R.lade0, R); }
  return R;
}
const r = lauf(); soll('lädt 3,5 s in echter Zeit', nah(r.schuss - r.lade0, 3.5), r.schuss - r.lade0); soll('Text', /Lädt 3,5 s auf/.test(B.describe(B.SIG.timeRoar).join()), B.describe(B.SIG.timeRoar).join());
soll('Kampfzeit läuft normal', !r.schief, r.schief); { const a = r.log.filter(q => q.k < 1); soll('halb so schnell, nur beim Aufladen', nah(a.length * DT, 3.5) && a.every(q => q.k === 0.5), a.length * DT); const z = r.log[r.log.length - 1]; soll('im Kampf vergehen 1,75 s weniger', nah(z.real - z.t, 1.75), z.real - z.t); }
// Weg, Abklingzeit, Gift und Flächen in 3 echten Sekunden, mit und ohne Aufladen, auch beim eigenen Team und außerhalb der Uhr
const mess = ohne => { const M = {}, s0 = {}; lauf({ ohne, n: 260, vor: (s, g) => { const step = s.step.bind(s); let i = 0; s.step = d => { const real = i * DT; if (i === 70) { s0.hp = g('e').hp; s0.next = g('b').next - s.t; g('e').st.poison = { until: s.t + 99, stacks: 2, src: null }; for (const q of ['b', 'e']) { g(q).tick = s.t + 1; } const z = { def: { n: 'x', arch: 'zone', tick: 0.5, dur: 9, mult: 0.1, k: 'fire' }, a: g('b'), k: 'fire', x: 100, y: 200, vx: 0, r: 1, t0: s.t, until: s.t + 9, next: s.t }; s.zones.push(z); s0.z = z; s0.zr = z.until - s.t; } i++; step(d); if (i > 70 && i <= 250) { for (const q of ['b', 'e']) { const f = g(q); M['weg' + q] = (M['weg' + q] || 0) + Math.hypot(f.x - (f.lx ?? f.x), f.y - (f.ly ?? f.y)); f.lx = f.x; f.ly = f.y; } } if (i === 250) { M.gift = s0.hp - g('e').hp; M.ab = s0.next - (g('b').next - s.t); M.zone = s0.zr - (s0.z.until - s.t); } }; } }); return M; };
{ const h = mess(false), v = mess(true); for (const k of ['gift', 'ab', 'zone']) soll(k + ' halb so schnell', nah(h[k] / v[k], 0.5, k === 'gift' ? 0.2 : 0.02), h[k] + ' / ' + v[k]); soll('eigenes Team läuft langsamer', h.wegb < v.wegb * 0.75, h.wegb + ' / ' + v.wegb); soll('Gegner laufen langsamer', h.wege < v.wege * 0.75, h.wege + ' / ' + v.wege); }
{ const q = lauf({ mach: (s, g, x) => { if (x > 1 && g('a').alive) { g('a').hp = 0; g('a').alive = false; } } }); soll('Dialga besiegt: sofort wieder normal', nah(q.log.filter(x => x.k < 1).length * DT, 1, 0.05)); }
{ const q = lauf({ zug2: ZEIT, n: 520, vor: (s, g) => { g('f').next = 2; } }); soll('zwei Dialga: nicht doppelt gebremst', q.log.every(x => x.k >= 0.5)); const c = q.ev.filter(x => x.e === 'charge').length; soll('zwei Dialga laden', c >= 2, c); }
{ let da = false; const q = lauf({ mach: (s, g, x) => { if (x > 1.5 && !da) { da = true; s.uhrWeg(g('a')); } } }); soll('Uhr durch Raumschlag weg: Kampf normal', nah(q.log.filter(x => x.k < 1).length * DT, 1.5, 0.05)); soll('… lädt trotzdem 3,5 s', nah(q.schuss - q.lade0, 3.5, 0.06), q.schuss - q.lade0); }
{ const q = lauf({ limit: 6, n: 900 }); soll('Kampf endet nach 6 s Kampfzeit', q.s.done && nah(q.s.zeit, 6), q.s.zeit); }
console.log(bad ? bad + ' falsch' : 'Zeitenlärm: alles richtig (' + ok + ' Prüfungen)'); process.exit(bad ? 1 : 0);
