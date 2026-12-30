// Prüft die 24 neuen Attacken (zwei je Typ): Trefferzahl wie im Text, eigenes Verhalten, Texte, passende Pokémon, keine Reste nach dem Kampf in jeder Arena: node tools/neue-attacken-pruefen.js [kurz]
const B = require('../battle.js'), ST = require('../skilltree.js'), NEU = require('../neue-attacken.js'), { karte } = require('./skills-pruefen.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } };
const ids = Object.keys(NEU.DEF);

// ---------- Werte, Texte, Passung ----------
const jeTyp = {}; for (const id of ids) (jeTyp[NEU.DEF[id].k] = jeTyp[NEU.DEF[id].k] || []).push(id);
ok(Object.keys(jeTyp).length === 12 && Object.values(jeTyp).every(l => l.length === 2), 'zwei Attacken für jeden der zwölf Typen');
const namen = {}; for (const l of Object.values(B.ATTACKS)) for (const d of l) namen[d.n] = 1; for (const id in B.SIG) namen[B.SIG[id].n] = (namen[B.SIG[id].n] || 0) + 1;
for (const id of ids) {
  const d = B.SIG[id], t = B.describe({ ...d, tier: 3 }), z = (Array.isArray(t) ? t.join('\n') : String(t));
  ok(namen[d.n] === 1, d.n + ': Name nur einmal vergeben');
  ok(z.length > 30 && !/undefined|NaN|null|\[object/.test(z), d.n + ': Text vollständig: ' + z.slice(0, 120)); ok(!/[—–]/.test(z.replace(/\d\s?–\s?\d/g, '')), d.n + ': kein Gedankenstrich im Text');
}

// ---------- Ein Kampf mit stehenden Gegnern ----------
const feld = (id, { feinde = 1, eigene = 1, ab = 0.8, an = {} } = {}) => {
  const N = Math.max(feinde, eigene), C = []; for (let i = 0; i < N; i++) { if (i < eigene) C.push(karte(9, 'p', { id: 'p' + i, hp: 300, ...(i ? {} : an) })); if (i < feinde) C.push(karte(9, 'e', { id: 'e' + i, hp: 300 })); }
  const s = new B.Sim(C, ST.rng(5), { teams: true, sides: true, arena: 'classic' }); s.rnd = () => 0.5; for (let i = 0; i < 100 && s.alive().length < feinde + eigene; i++) s.step(0.05);
  const P = s.slots.filter(f => f && f.team === 'p'), E = s.slots.filter(f => f && f.team === 'e'), a = P[0], d = B.SIG[id];
  for (const f of [...P, ...E]) { f.enterT = -9; f.next = 1e9; for (const m of f.moves) m.next = 1e9; f.maxHp = f.hp = 1e6; f.mspd = 0; f.retgt = 1e9; f.st = f.st || {}; }
  const [x, y] = s.clampXY((a.x + E[0].x) / 2, (a.y + E[0].y) / 2, 0.3); a.x = x - 20; a.y = y; const w = d.self ? 24 : Math.min((d.range || 40) * ab, 70); E.forEach((f, i) => { f.x = a.x + w + (i ? 6 : 0); f.y = y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 18; f.tgt = a; }); P.forEach((f, i) => { if (i) { f.x = a.x - 6; f.y = y + i * 14; f.tgt = E[0]; } }); a.tgt = E[0];
  const Z = [], h0 = s.hitUnit; s.hitUnit = function (q, f, m, D, o) { const r = h0.call(this, q, f, m, D, o); if (D && D.neu === id) Z.push({ f, m: m / a.dmg, r, t: s.t }); return r; };
  a.def = d; a.k = d.k; a.trig = 999; a.cur = null; return { s, a, P, E, d, Z, los() { s.attack(a); a.next = 1e9; } };
};
const lauf = (q, sek, fest = true, fn) => { const O = q.E.map(f => [f.x, f.y]), S = [q.a.x, q.a.y]; for (let i = 0; i < sek * 20; i++) { if (fest) { q.E.forEach((f, j) => { [f.x, f.y] = O[j]; f.kb = f.dash = null; }); if (!q.d.dash && !['wasserduese', 'schaufler'].includes(q.d.neu)) [q.a.x, q.a.y] = S; } if (fn) fn(i); q.s.step(0.05); } };
const pct = x => String(Math.round(x * 1000) / 10).replace('.', ',') + ' %';

// Trefferzahl im Text = Treffer im Kampf (ein Gegner, der stehen bleibt)
for (const id of ids) {
  const d = B.SIG[id], q = feld(id); q.los(); lauf(q, 11); const z = [].concat(B.describe({ ...d, tier: 3 })).join('\n'), m = /(\d+) Treffer mit je ([\d,]+ %)/.exec(z);
  ok(q.Z.length > 0, d.n + ': trifft einen stehenden Gegner'); ok(!q.s.neu.length, d.n + ': nach 11 s ist alles vorbei');
  if (m) { ok(q.Z.length === +m[1], d.n + ': Text nennt ' + m[1] + ' Treffer, im Kampf sind es ' + q.Z.length); ok(q.Z.every(x => Math.abs(x.m - q.Z[0].m) < 1e-6), d.n + ': jeder Treffer gleich stark'); }
  ok(!!m === !!(d.tick || d.hits), d.n + ': Schaden über Zeit steht im Text');
}

// ---------- Eigenes Verhalten ----------
const nah = (a, b, e = 0.02) => Math.abs(a - b) <= e, zu = (q, f) => q.Z.filter(z => z.f === f);
{ const q = feld('flammenwand'); q.los(); lauf(q, 1); ok(q.E[0].st.burn && q.E[0].st.burn.until > q.s.t, 'Flammenwand verbrennt'); }
{ const q = feld('irrlichter', { feinde: 3 }); q.los(); lauf(q, 6); ok(q.E.every(f => zu(q, f).length === 1), 'Irrlichter: drei Flammen, drei Gegner'); }
{ const q = feld('irrlichter'); q.los(); lauf(q, 6); ok(q.Z.length === 3 && nah(q.Z[0].m, q.d.mult) && nah(q.Z[2].m, q.d.mult * q.d.brennt), 'Irrlichter: mehr Schaden gegen Brennende'); }
{ const q = feld('blasenkaefig', { feinde: 2 }); q.los(); let fest = 0; lauf(q, 5, true, () => { if (q.E[0].cage) fest++; }); ok(nah(fest / 20, q.d.hold, 0.2), 'Blasenkäfig hält ' + q.d.hold + ' s (' + fest / 20 + ')'); ok(zu(q, q.E[1]).length === 1 && zu(q, q.E[0]).length === 2 && !q.E[0].cage, 'Blasenkäfig platzt über alle daneben'); }
{ const q = feld('blasenkaefig', { eigene: 2 }); q.los(); let fest = 0; lauf(q, 5, true, () => { if (q.E[0].cage) { fest++; if (fest === 15) q.s.hitUnit(q.P[1], q.E[0], 5, B.ATTACKS.normal[0], {}); } }); ok(fest >= 15 && fest < 20, 'Blasenkäfig platzt durch einen eigenen Treffer (' + fest / 20 + ' s)'); }
{ const q = feld('wasserduese', { feinde: 4 }); q.los(); lauf(q, 4); ok(new Set(q.Z.map(z => z.f)).size === 3 && q.Z.length === 3, 'Wasserdüse trifft drei verschiedene Gegner'); }
{ const q = feld('lawinenkugel', { ab: 0.35 }), r = feld('lawinenkugel', { ab: 0.75 }); for (const x of [q, r]) { x.los(); lauf(x, 5); } ok(r.Z[0].m > q.Z[0].m + 0.1, 'Lawinenkugel wird unterwegs stärker'); ok(r.E[0].st.slow > 0 || r.E[0].st.slow, 'Lawinenkugel verlangsamt'); const x = feld('lawinenkugel', { feinde: 2 }); x.los(); let eis = 0; lauf(x, 9, true, () => { const o = x.s.neu[0]; if (o && o.way > 60) { x.E[1].x = o.x; x.E[1].y = o.y; } if (x.E[1].st.iced > x.s.t) eis++; }); ok(nah(eis / 20, x.d.eis, 0.2), 'Lawinenkugel friert beim Platzen ein (' + eis / 20 + ' s)'); }
{ const q = feld('auroraschleier', { eigene: 2 }); q.los(); lauf(q, 2); ok(q.P.every(f => f.st.shield > q.s.t), 'Auroraschleier schützt auch Eigene daneben'); }
{ const q = feld('gigasauger', { feinde: 2 }); q.a.hp = 5e5; q.los(); lauf(q, 1.2); ok(q.a.hp > 5e5, 'Gigasauger heilt'); q.E[0].hp = 1; lauf(q, 1.5); ok(!q.E[0].alive && zu(q, q.E[1]).length > 0, 'Gigasauger springt über'); }
{ const q = feld('pilzspore'); q.los(); let sl = 0; lauf(q, 6, true, () => { if (q.E[0].st.sleep > q.s.t) sl++; }); ok(sl > 0 && sl <= 32, 'Pilzspore schläfert einmal ein (' + sl / 20 + ' s)'); }
{ const q = feld('blitzmast', { feinde: 3 }); q.los(); lauf(q, 6); ok(q.Z.length === NEU.takte(q.d), 'Blitzmast: je Blitz ein Gegner'); }
{ const q = feld('ueberspannung', { eigene: 2, feinde: 2 }), D = B.ATTACKS.normal[0]; q.los(); lauf(q, 5, true, i => { if (i > 14 && i < 34 && i % 4 === 0) q.s.hitUnit(q.P[1], q.E[0], 5, D, {}); }); ok(q.Z.length === 2 && q.Z[0].m > q.d.mult * 1.25 && q.Z[0].m <= q.d.mult * (1 + q.d.upMax) + 1e-6, 'Überspannung wächst mit Treffern: ' + (q.Z[0] || {}).m); }
{ const q = feld('bizarroraum', { eigene: 2 }), e = q.E[0]; q.P[1].x = e.x - 5; q.P[1].y = e.y; q.los(); lauf(q, 0.8, true); e.next = q.P[1].next = q.s.t + 50; const t0 = q.s.t, g = e.next, p = q.P[1].next; lauf(q, 2, true); ok(nah(e.next - g, 2 * q.d.zeit, 0.12), 'Bizarroraum bremst Gegner (' + (e.next - g).toFixed(2) + ')'); ok(nah(p - q.P[1].next, 2 * q.d.zeit, 0.12), 'Bizarroraum beschleunigt Eigene (' + (p - q.P[1].next).toFixed(2) + ')'); }
{ const q = feld('schicksalsband', { feinde: 3, eigene: 2 }), D = B.ATTACKS.normal[0]; q.los(); lauf(q, 1); const h = q.E.map(f => f.hp); q.s.hitUnit(q.P[1], q.E[0], 100, D, {}); lauf(q, 0.1); const v = q.E.map((f, i) => h[i] - f.hp); ok(v[0] > 0 && nah(v[1] / v[0], q.d.teil, 0.06) && nah(v[2] / v[0], q.d.teil, 0.06), 'Schicksalsband teilt Schaden: ' + v); const h2 = q.E[1].hp; q.E[0].hp = 1; q.s.hitUnit(q.P[1], q.E[0], 100, D, {}); lauf(q, 0.2); ok(nah((h2 - q.E[1].hp) / 1e6, q.d.reissKp, 0.02), 'Schicksalsband reißt: ' + (h2 - q.E[1].hp)); }
{ const q = feld('ueberwurf', { feinde: 2 }); q.los(); lauf(q, 3, false); ok(zu(q, q.E[0]).length === 2 && zu(q, q.E[1]).length === 1, 'Überwurf trifft Ziel und Nachbarn (' + q.Z.length + ')'); }
{ const q = feld('schaufler'); q.los(); let weg = 0; lauf(q, 4, true, () => { if (q.a.sh) weg++; }); ok(weg >= 20 && weg <= 28 && !q.a.sh, 'Schaufler ist 1,2 s unter der Erde (' + weg / 20 + ')'); }
{ const q = feld('schmarotzer'); q.E[0].dmg = q.a.dmg * 5; q.los(); lauf(q, 3); ok(nah(q.Z[0].m, q.d.mult * q.d.hoch), 'Schmarotzer nimmt den Schadenswert des Ziels, höchstens doppelt'); ok(q.E[0].st.tired > 0, 'Schmarotzer schwächt'); }
{ const q = feld('nachtsichel'); q.los(); lauf(q, 4); ok(q.Z.length === 2 && nah(q.Z[0].m, q.d.mult) && nah(q.Z[1].m, q.d.zurueck3), 'Nachtsichel trifft hin und zurück'); }
{ const q = feld('ankerschuss', { ab: 0.7 }), l0 = Math.hypot(q.E[0].x - q.a.x, q.E[0].y - q.a.y); q.los(); lauf(q, 1.8, false); ok(Math.hypot(q.E[0].x - q.a.x, q.E[0].y - q.a.y) < Math.min(l0, q.d.leine + 6), 'Ankerschuss zieht heran'); }
{ const q = feld('klikkdiskus', { feinde: 3 }); q.los(); lauf(q, 6); ok(q.Z.length >= 3 && q.Z.length <= q.d.cnt3 * (q.d.prall + 1), 'Klikkdiskus springt weiter (' + q.Z.length + ' Treffer)'); }
{ const q = feld('drachentanz'); q.los(); lauf(q, 2); ok(q.a.st.swift.mul === q.d.swift && q.a.st.power.mul === q.d.power, 'Drachentanz macht schneller und stärker'); }
{ const q = feld('drachenglut', { feinde: 4 }); q.los(); lauf(q, 4); ok(q.E.every(f => zu(q, f).length === 1), 'Drachenglut trifft jeden genau einmal'); }
{ const q = feld('drachenglut'); q.E[0].x = q.a.x - 40; q.a.tgt = q.E[0]; q.los(); lauf(q, 0.7); q.a.st.stun = q.s.t + 1; lauf(q, 0.3); ok(!q.s.neu.length, 'Betäubung beendet Drachenglut'); }
{ const q = feld('imitator'); q.los(); lauf(q, 3); ok(q.Z.length === 1 && nah(q.Z[0].m, q.d.mult), 'Imitator ohne Vorbild: Stern'); const r = feld('imitator'), D = B.atk('water', 1); r.E[0].def = D; r.E[0].k = 'water'; r.E[0].tgt = r.a; r.E[0].trig = 999; r.s.attack(r.E[0]); r.E[0].next = 1e9; lauf(r, 1.5); let da = 0; const h = r.s.hitUnit; r.s.hitUnit = function (x, f, m, D2, o) { if (x === r.a && D2.n === D.n) da++; return h.call(this, x, f, m, D2, o); }; r.los(); lauf(r, 4); ok(da > 0, 'Imitator setzt die Attacke des Gegners ein'); }
{ const q = feld('rueckenwind', { eigene: 2 }), v = q.P[1]; q.los(); v.next = 500; lauf(q, 3); ok(nah(500 - v.next, q.d.cdWeg, 0.01) && v.st.boost, 'Rückenwind hilft Eigenen (' + (500 - v.next) + ')'); }
{ const q = feld('knuddler'); q.a.hp = 5e5; q.los(); lauf(q, 3); ok(q.Z.length === q.d.hits && nah((q.a.hp - 5e5) / 1e6, q.d.heal3, 0.01) && q.E[0].st.tired > 0, 'Knuddler: fünf Treffer, Heilung, Schwächung'); }
{ const q = feld('regenbogen', { feinde: 4 }); q.los(); lauf(q, 3); ok(q.Z.length === 4 && nah(zu(q, q.E[0])[0].m, q.d.mult) && zu(q, q.E[1]).every(z => nah(z.m, q.d.teil)), 'Regenbogenstrahl bricht auf drei weitere'); }

// ---------- Ganze Kämpfe in jeder Arena ----------
const M = NEU ? ids.map(id => ({ id, d: B.SIG[id] })) : [], A = Object.keys(B.ARENAS), je = process.argv[2] === 'kurz' ? 3 : 12; let offen = 0;
A.forEach((ar, ai) => { for (let k = 0; k < je; k++) {
  const R = ST.rng(ai * 100 + k * 7 + 3), C = Array.from({ length: 10 }, (_, i) => karte(9, i < 5 ? 'p' : 'e', { id: 'k' + i })), s = new B.Sim(C, ST.rng(k * 31 + ai), { teams: true, sides: true, arena: ar });
  let i = 0; for (; i < 2400 && !s.done; i++) { for (const f of s.alive()) if (!f.neuT) { f.neuT = 1; const m = M[Math.floor(R() * M.length)]; f.def = { ...m.d, tier: 3 }; f.k = m.d.k; f.cd = f.moves[0].cd = m.d.cdFix; f.moves[0].def = f.def; f.moves[0].k = f.k; f.moves.length = 1; } s.step(0.05);
    if (s.alive().some(f => !Number.isFinite(f.x + f.y + f.hp + f.next * 0))) { ok(false, ar + ': Zahl kaputt bei ' + s.t); break; } }
  if (!s.done) offen++;
} });
ok(offen <= A.length * je * 0.1, 'Kämpfe enden: ' + offen + ' von ' + A.length * je + ' nach 120 s noch offen');
console.log(bad ? bad + ' von ' + n + ' falsch' : 'Alles in Ordnung (' + n + ' Prüfungen, ' + A.length + ' Arenen).'); process.exit(bad ? 1 : 0);
