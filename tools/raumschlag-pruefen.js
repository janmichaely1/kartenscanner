// Prüft Raumschlag (Palkia): durchbricht Schilde, beendet gegnerische Flächen, Fallen und Geschosse, lässt eigene stehen
const B = require('../battle.js'), ST = require('../skilltree.js'); require('../skills.js');
let ok = 0, bad = 0; const soll = (n, w, x = '') => { if (w) ok++; else { bad++; console.log('FALSCH', n, x); } };
const K = (id, team, m) => ({ id, name: 'Pidgey', en: 'Pidgey', type: 'Colorless', hp: 900, rarity: 'Rare', level: 17, retreat: 2, weak: [], resist: [], team, moves: [m] });
const NORM = { k: 'normal', tier: 1, v: 0 };
// vor(s, e, a, t): Zustand kurz bevor die Sichel ankommt; Rückgabe: Schaden am Ziel, Sim, Ereignisse
function lauf(vor, o = {}) {
  const s = new B.Sim([K('a', 'p', { k: 'dragon', tier: 5, v: 'spaceRend' }), K('b', 'p', NORM), K('e', 'e', o.zug || NORM)], ST.rng(o.seed || 3), { teams: true, arena: 'classic', limit: 60 });
  const g = i => s.slots.find(x => x && x.id === i), a = g('a'), b = g('b'), e = g('e'), F = s.arena.feet, cx = F.e ? F.e[0] : 100, cy = F.e ? F.e[1] : 200, ev = [];
  s.rocks.length = 0; a.next = 0.6; b.next = 99; if (!o.zug) e.next = 99; let los = false, hp = e.hp, hit = 0;
  for (let i = 0; i < 300; i++) {
    a.x = cx; a.y = cy + 60; b.x = cx - 70; b.y = cy + 60; if (!ev.some(q => q.e === 'warp')) { e.x = cx; e.y = cy - 30; } if (o.halt) e.next = 99;
    if (!los && s.pending.some(p => p.tide)) { los = true; if (vor) vor(s, e, a, s.t, cx, cy, b); hp = e.hp; }
    s.step(1 / 60); ev.push(...s.events.splice(0)); const h = ev.find(q => q.e === 'hit' && q.a === a && q.b === e); if (h && !hit) hit = h.d; if (los && !s.pending.some(p => p.tide)) break;
  }
  return { hit, s, e, a, ev, hp, has: n => ev.some(q => q.e === n) };
}
const frei = lauf(); soll('Treffer ohne Schutz', frei.hit > 0 && !frei.has('unshield')); soll('Abklingzeit 7,5 s', B.SIG.spaceRend.cdFix === 7.5);
const Z = (d, a, x, y, o = {}) => ({ def: { n: 'x', arch: 'zone', tick: 9, dur: 9, mult: 0, k: 'fire', ...d }, a, x, y, r: 20, t0: 0, until: 99, next: 99, ...o });
for (const [n, f] of Object.entries({
  Schild: (s, e, a, t) => { e.st.shield = t + 9; }, Lingan: (s, e, a, t) => { e.st.shield = e.st.lingan = t + 9; }, Stahlpanzer: (s, e, a, t) => { e.st.steel = t + 9; },
  Projektilschild: (s, e, a, t) => { e.st.bubble = t + 9; e.st.bubN = 2; }, Spiegelwand: (s, e, a, t) => { e.st.bubble = e.st.bubMir = t + 9; e.st.bubN = 1; },
  Panzerschutz: (s, e) => { e.barrier = e.barrierMax = 500; }, Abprallen: (s, e) => { e.deflect = true; e.deflected = false; },
  Puppe: (s, e, a, t) => { s.dolls.push({ f: e, x: e.x, y: e.y + 15, r: 8, t0: t, until: t + 9, took: null }); },
  Eisenfestung: (s, e, a, t) => { const d = Object.values(B.VAR).flat().concat(Object.values(B.SIG)).find(d => d && d.fort).fort; e.mir = { t0: t, until: t + 9, r: d.rad, d, n: d.n }; },
  Spiegelblase: (s, e, a, t) => { const d = B.SIG.mirrorBubble; e.mir = { t0: t, until: t + 9, r: d.rad, d }; }
})) { const r = lauf(f), q = r.e.st, t = r.s.t; soll(n + ': voller Schaden', r.hit === frei.hit, r.hit + ' statt ' + frei.hit); soll(n + ': beendet', !(q.shield > t || q.steel > t || q.bubble > t || r.e.barrier > 0 || r.e.mir || r.s.dolls.length)); soll(n + ': keine KP verloren beim Angreifer', r.a.hp === r.a.maxHp); }
const zapfen = lauf((s, e) => { s.zones.push(Z({ blades: 3, ward: 1, bladeCut: 0.3, bladeSpd: 0 }, e, e.x, e.y, { attach: true, left: 3, on: [true, true, true], last: new Map(), cd: { cd: 5, m: null } })); e.next = Infinity; });
soll('Zapfenpanzer: trifft trotzdem', zapfen.hit > 0 && !zapfen.has('ward'), zapfen.hit); soll('Zapfenpanzer: weg', !zapfen.s.zones.length); soll('Zapfenpanzer: lädt wieder nach', isFinite(zapfen.e.next));
const fl = lauf((s, e, a, t, cx, cy, b) => { s.zones.push(Z({}, e, cx, cy + 10), Z({}, e, cx + 10, cy, { trap: true, armT: 999 }), Z({}, b, cx, cy + 5), Z({}, e, cx + 95, cy + 60, { r: 8 })); s.shots.push({ a: e, def: { ...B.SIG.auraSphere, speed: 1 }, k: 'fighting', x: cx, y: cy, ux: 0, uy: 0.01, t0: t }); });
soll('Fläche und Falle weg, eigene und entfernte bleiben', fl.s.zones.length === 2 && fl.s.zones.some(z => z.a.id === 'b'), fl.s.zones.length); soll('Kugel weg', !fl.s.shots.length);
const mag = lauf((s, e, a, t) => { e.mag = { t0: t, until: t + 2, r: 40, dmg: 100, by: new Map(), d: { cut: 0.5, balls: 3 } }; e.holdUntil = e.busyUntil = t + 2; }); soll('Magnetsalve: voller Schaden und aus', mag.hit === frei.hit && !mag.e.mag, mag.hit);
const proj = lauf((s, e, a, t, cx, cy) => { s.pending.push({ a: e, b: a, def: { arch: 'proj', mult: 1, k: 'fire', n: 'x' }, k: 'fire', ax: cx, ay: cy - 25, x: cx, y: cy + 50, ux: 0, uy: 1, t0: t, at: t + 0.5, c: {} }); }); soll('Geschoss zerschnitten', proj.has('shotCut') && proj.a.hp === proj.a.maxHp);
soll('Text', B.describe && /Durchbricht Schilde/.test(JSON.stringify(B.describe(B.SIG.spaceRend) || '')));
console.log(bad ? bad + ' falsch' : 'Raumschlag: alles richtig (' + ok + ' Prüfungen)'); process.exit(bad ? 1 : 0);
