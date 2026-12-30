// Prüft die neuen Attacken (zwei je Typ): Trefferzahl wie im Text, eigenes Verhalten, Texte, passende Pokémon, keine Reste nach dem Kampf in jeder Arena: node tools/neue-attacken-pruefen.js [kurz]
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

const nah = (a, b, e = 0.02) => Math.abs(a - b) <= e;
// Trefferzahl im Text = Treffer im Kampf (ein Gegner, der stehen bleibt)
for (const id of ids) {
  const d = B.SIG[id], q = feld(id, id === 'elektroball' ? { ab: 0.45 } : {}); q.los(); if (id === 'pilzspore') { lauf(q, 0.6); q.E[0].x = q.s.neu[0].L[0].x; q.E[0].y = q.s.neu[0].L[0].y; } lauf(q, 11); const z = [].concat(B.describe({ ...d, tier: 3 })).join('\n'), m = /(\d+) Treffer mit je ([\d,]+ %)/.exec(z);
  ok(q.Z.length > 0, d.n + ': trifft einen stehenden Gegner'); ok(!q.s.neu.length, d.n + ': nach 11 s ist alles vorbei');
  if (m && !d.min3) { if (d.platz) q.Z = q.Z.filter(x => nah(x.m, d.mult)); /* ohne den Schluss */ ok(q.Z.length === +m[1], d.n + ': Text nennt ' + m[1] + ' Treffer, im Kampf sind es ' + q.Z.length); ok(q.Z.every(x => Math.abs(x.m - q.Z[0].m) < 1e-6), d.n + ': jeder Treffer gleich stark'); }
  ok(!!m === !!(d.tick || d.hits), d.n + ': Schaden über Zeit steht im Text');
}

// ---------- Eigenes Verhalten ----------
const zu = (q, f) => q.Z.filter(z => z.f === f);
{ const q = feld('flammenwand'); q.los(); lauf(q, 1); ok(q.E[0].st.burn && q.E[0].st.burn.until > q.s.t, 'Flammenwand verbrennt'); }
{ const q = feld('irrlichter', { feinde: 3 }); q.los(); lauf(q, 6); ok(q.E.every(f => zu(q, f).length === 1), 'Irrlichter: drei Flammen, drei Gegner'); }
{ const q = feld('irrlichter'); q.los(); lauf(q, 6); ok(q.Z.length === 3 && nah(q.Z[0].m, q.d.mult) && nah(q.Z[2].m, q.d.mult * q.d.brennt), 'Irrlichter: mehr Schaden gegen Brennende'); }
{ const q = feld('blasenkaefig', { feinde: 2 }); q.los(); let fest = 0; lauf(q, 5, true, () => { if (q.E[0].cage) fest++; }); ok(nah(fest / 20, q.d.hold, 0.2), 'Blasenkäfig hält ' + q.d.hold + ' s (' + fest / 20 + ')'); ok(zu(q, q.E[1]).length === 1 && zu(q, q.E[0]).length === 2 && !q.E[0].cage, 'Blasenkäfig platzt über alle daneben'); }
{ const q = feld('blasenkaefig', { eigene: 2 }); q.los(); let fest = 0; lauf(q, 5, true, () => { if (q.E[0].cage) { fest++; if (fest === 15) q.s.hitUnit(q.P[1], q.E[0], 5, B.ATTACKS.normal[0], {}); } }); ok(fest >= 15 && fest < 20, 'Blasenkäfig platzt durch einen eigenen Treffer (' + fest / 20 + ' s)'); }
{ const q = feld('wasserduese', { feinde: 4 }); q.los(); lauf(q, 4); ok(new Set(q.Z.map(z => z.f)).size === 3 && q.Z.length === 3, 'Wasserdüse trifft drei verschiedene Gegner'); }
{ const q = feld('lawinenkugel', { ab: 0.35 }), r = feld('lawinenkugel', { ab: 0.75 }); for (const x of [q, r]) { x.los(); lauf(x, 5); } ok(r.Z[0].m > q.Z[0].m + 0.1, 'Lawinenkugel wird unterwegs stärker'); ok(r.E[0].st.slow > 0 || r.E[0].st.slow, 'Lawinenkugel verlangsamt'); const x = feld('lawinenkugel', { feinde: 2 }); x.los(); let eis = 0; lauf(x, 9, true, () => { const o = x.s.neu[0]; if (o && o.way > 60) { x.E[1].x = o.x; x.E[1].y = o.y; } if (x.E[1].st.iced > x.s.t) eis++; }); ok(nah(eis / 20, x.d.eis, 0.2), 'Lawinenkugel friert beim Platzen ein (' + eis / 20 + ' s)'); }
{ const q = feld('auroraschleier', { eigene: 2 }); q.los(); lauf(q, 2); ok(q.P.every(f => f.st.shield > q.s.t), 'Auroraschleier schützt auch Eigene daneben'); }
{ const q = feld('gigasauger', { feinde: 2 }); q.a.hp = 5e5; q.los(); lauf(q, 1.2); ok(q.a.hp > 5e5, 'Gigasauger heilt'); q.E[0].hp = 1; lauf(q, 1.5); ok(!q.E[0].alive && zu(q, q.E[1]).length > 0, 'Gigasauger springt über'); }
const aufPilz = (q, i = 0) => { const p = q.s.neu[0].L[i]; q.E[0].x = p.x; q.E[0].y = p.y; };
{ const D = NEU.DEF.pilzspore, E = [f => f.st.stun, f => f.st.sleep, f => f.st.para, f => f.st.slow]; for (let art = 0; art < 4; art++) { const q = feld('pilzspore'); q.E[0].x += 150; q.los(); lauf(q, 1); const o = q.s.neu[0]; ok(o.L.length === 4, 'Pilzspore: vier Pilze'); o.L[0].art = art; aufPilz(q); lauf(q, 0.1); ok(q.Z.length === 1 && nah(q.Z[0].m, 0.5) && E[art](q.E[0]) > q.s.t && E.filter(e => e(q.E[0]) > q.s.t).length === 1, 'Pilzspore: ein Effekt je Pilz, Art ' + art); }
  const q = feld('pilzspore'); q.E[0].x += 150; q.los(); lauf(q, 5); q.los(); lauf(q, 1); ok(q.s.neu.length === 2 && q.s.neu.flatMap(o => o.L).length === 8, 'Pilzspore: neue Pilze kommen dazu'); lauf(q, 5); ok(q.s.neu.length === 1, 'Pilze halten ' + D.dur + ' s'); }
{ const zeit = wx => { const q = feld('donner', { feinde: 3 }), t0 = q.s.t, env = q.s.env; if (wx) q.s.env = { wx: { k: wx } }; q.los(); q.s.env = env; lauf(q, 2.2); return { q, t: q.Z.length ? q.Z[0].t - t0 : 99 }; };
  const { q, t } = zeit(); ok(nah(t, 2, 0.11), 'Donner lädt 2 s auf (' + t.toFixed(2) + ')'); ok(q.Z.length === 3 && q.Z.every(z => nah(z.m, 1.6)), 'Donner trifft alle in der Fläche'); ok(q.E.every(f => f.st.para > q.s.t && nah(f.st.stun - q.Z[0].t, 2, 0.06)), 'Donner betäubt 2 s und lähmt'); for (const w of ['rain', 'storm']) { const r = zeit(w); ok(nah(r.t, 1, 0.11), 'Donner lädt bei ' + w + ' 1 s auf (' + r.t.toFixed(2) + ')'); } }
{ const q = feld('elektroball', { feinde: 3, ab: 0.3 }); q.los(); lauf(q, 6); const k = q.Z.filter(z => nah(z.m, q.d.mult)), p = q.Z.filter(z => z.m > q.d.mult + 0.05); ok(q.E.every(f => k.filter(z => z.f === f).length === 6), 'Elektroball: sechs Blitze auf jeden Gegner in der Nähe'); ok(p.length >= 1 && nah(Math.max(...p.map(z => z.m)), q.d.platz, 0.2) && p.every(z => z.t > k[k.length - 1].t), 'Elektroball platzt am Ende (' + p.map(z => z.m.toFixed(2)) + ')'); }
{ const q = feld('elektroball'); q.los(); let x0 = null, l = 0; lauf(q, 2, true, () => { const o = q.s.neu[0]; if (o) { x0 = x0 ?? o.x; l = o.x - x0; } }); ok(l > 5 && Math.abs(q.E[0].x - x0 - l) >= 12, 'Elektroball schwebt zum Gegner und bleibt vor ihm (' + l.toFixed(0) + ')'); }
{ const q = feld('bizarroraum', { eigene: 2 }), e = q.E[0]; q.P[1].x = e.x - 5; q.P[1].y = e.y; q.los(); lauf(q, 0.8, true); e.next = q.P[1].next = q.s.t + 50; const t0 = q.s.t, g = e.next, p = q.P[1].next; lauf(q, 2, true); ok(nah(e.next - g, 2 * q.d.zeit, 0.12), 'Bizarroraum bremst Gegner (' + (e.next - g).toFixed(2) + ')'); ok(nah(p - q.P[1].next, 2 * q.d.zeit, 0.12), 'Bizarroraum beschleunigt Eigene (' + (p - q.P[1].next).toFixed(2) + ')'); }
{ const q = feld('seitenwechsel', { feinde: 3 }), a = [q.a.x, q.a.y], b = [q.E[0].x, q.E[0].y]; q.los(); let da = false; for (let i = 0; i < 40 && !da; i++) { q.s.step(0.05); da = q.Z.length > 0; } ok(Math.hypot(q.a.x - b[0], q.a.y - b[1]) < 6 && Math.hypot(q.E[0].x - a[0], q.E[0].y - a[1]) < 6, 'Seitenwechsel tauscht die Plätze'); lauf(q, 1, false); ok(q.E.every(f => zu(q, f).length <= 1) && zu(q, q.E[0]).length === 1 && q.Z.length >= 2, 'Seitenwechsel trifft jeden einmal (' + q.Z.length + ')'); }
{ const q = feld('ueberwurf', { feinde: 2 }); q.los(); lauf(q, 3, false); ok(zu(q, q.E[0]).length === 2 && zu(q, q.E[1]).length === 1 && nah(zu(q, q.E[0])[0].m, 0.3) && nah(zu(q, q.E[1])[0].m, 0.75), 'Überwurf trifft Ziel und Nachbarn (' + q.Z.length + ')'); }
{ const q = feld('schaufler'); q.los(); let weg = 0; lauf(q, 4, true, () => { if (q.a.sh) weg++; }); ok(weg >= 20 && weg <= 28 && !q.a.sh, 'Schaufler ist 1,2 s unter der Erde (' + weg / 20 + ')'); }
{ const q = feld('schmarotzer'); q.E[0].dmg = q.a.dmg * 1.7; q.los(); lauf(q, 1); ok(nah(q.Z[0].m, 1.7), 'Schmarotzer: Schaden ist der Schadenswert des Ziels'); ok(q.E[0].st.fear && nah(q.E[0].st.fear.until - q.Z[0].t, q.d.angst), 'Schmarotzer macht 2 s Angst'); }
{ const q = feld('nachtsichel'); q.los(); lauf(q, 4); ok(q.Z.length === 2 && q.Z.every(z => nah(z.m, 0.5)), 'Nachtsichel trifft hin und zurück'); let voll = 0, alle = 0; for (let k = 0; k < 120; k++) { const r = feld('nachtsichel'), R = ST.rng(k + 1), h = r.s.hitUnit; r.s.hitUnit = function (a, f, m, D, o) { if (D && D.neu) { alle++; if (D.vt) voll++; } return h.call(this, a, f, m, D, o); }; r.s.rnd = R; r.los(); lauf(r, 3); } ok(nah(voll / alle, 0.3, 0.1), 'Nachtsichel: 30 % Volltreffer (' + voll + ' von ' + alle + ')'); }
{ const q = feld('ankerschuss', { ab: 0.7 }), l0 = Math.hypot(q.E[0].x - q.a.x, q.E[0].y - q.a.y); q.los(); lauf(q, 1.8, false); ok(Math.hypot(q.E[0].x - q.a.x, q.E[0].y - q.a.y) < Math.min(l0, q.d.leine + 6), 'Ankerschuss zieht heran'); ok(nah(q.E[0].st.stun - q.Z[0].t, 3, 0.06), 'Ankerschuss betäubt 3 s'); }
{ const q = feld('klikkdiskus', { feinde: 3 }); q.los(); lauf(q, 6); ok(q.Z.length >= 3 && q.Z.length <= q.d.cnt3 * (q.d.prall + 1), 'Klikkdiskus springt weiter (' + q.Z.length + ' Treffer)'); }
{ const q = feld('sanktionskern', { feinde: 3 }); q.E[1].x = q.E[0].x + 44; q.E[1].y = q.E[0].y - 24; q.E[2].x = q.E[0].x + 40; q.E[2].y = q.E[0].y + 2; q.los(); lauf(q, 0.6); q.E[0].st.shield = q.E[0].st.shield || q.s.t + 9; q.E[0].st.swift = { until: q.s.t + 9, mul: 1.5 }; lauf(q, 2.5); ok(nah(zu(q, q.E[0])[0].m, 0.3) && nah(zu(q, q.E[0])[1].m, 0.9) && zu(q, q.E[1]).length === 2, 'Sanktionskern: Strahl und Explosion'); ok(!zu(q, q.E[2]).length, 'Sanktionskern: neben dem Z passiert nichts'); ok(!q.E[0].st.shield && !q.E[0].st.swift, 'Sanktionskern löscht Schild und Verstärkung'); }
{ const q = feld('drachenglut', { feinde: 4 }); q.los(); lauf(q, 4); ok(q.E.every(f => zu(q, f).length === 1), 'Drachenglut trifft jeden genau einmal'); ok(q.E.some(f => f.st.burn && f.st.burn.until > q.s.t) && NEU.DEF.drachenglut.dur === 2, 'Drachenglut verbrennt'); }
{ const q = feld('drachenglut'); q.E[0].x = q.a.x - 40; q.a.tgt = q.E[0]; q.los(); lauf(q, 0.7); q.a.st.stun = q.s.t + 1; lauf(q, 0.3); ok(!q.s.neu.length, 'Betäubung beendet Drachenglut'); }
{ const q = feld('imitator'); q.los(); lauf(q, 3); ok(q.Z.length === 1 && nah(q.Z[0].m, q.d.mult), 'Imitator ohne Vorbild: Stern'); const r = feld('imitator'), D = B.atk('water', 1); r.E[0].def = D; r.E[0].k = 'water'; r.E[0].tgt = r.a; r.E[0].trig = 999; r.s.attack(r.E[0]); r.E[0].next = 1e9; lauf(r, 1.5); let da = 0; const h = r.s.hitUnit; r.s.hitUnit = function (x, f, m, D2, o) { if (x === r.a && D2.n === D.n) da++; return h.call(this, x, f, m, D2, o); }; r.los(); lauf(r, 4); ok(da > 0, 'Imitator setzt die Attacke des Gegners ein'); }
{ const q = feld('rueckenwind', { eigene: 2 }), v = q.P[1]; q.los(); v.next = 500; lauf(q, 3); ok(nah(500 - v.next, q.d.cdWeg, 0.01) && v.st.boost, 'Rückenwind hilft Eigenen (' + (500 - v.next) + ')'); }
{ for (const [w, n] of [[0, 3], [0.5, 4], [0.99, 5]]) { const q = feld('knuddler'); q.s.rnd = () => w; q.los(); lauf(q, 3); ok(q.Z.length === n && q.Z.every(z => nah(z.m, 0.3)) && q.E[0].st.conf, 'Knuddler: ' + n + ' Treffer (' + q.Z.length + '), verwirrt'); } }
{ const q = feld('regenbogen', { feinde: 4 }); q.los(); lauf(q, 3); ok(q.Z.length === 4 && nah(zu(q, q.E[0])[0].m, q.d.mult) && zu(q, q.E[1]).every(z => nah(z.m, q.d.teil)), 'Regenbogenstrahl bricht auf weitere'); const r = feld('regenbogen', { feinde: 3 }); r.E[1].x = r.E[0].x - 20; r.E[1].y = r.E[0].y + 14; r.E[2].x = r.E[0].x + 48; r.E[2].y = r.E[0].y + 8; r.los(); lauf(r, 3); ok(!zu(r, r.E[1]).length && zu(r, r.E[2]).length === 1, 'Regenbogenstrahl: nur wer hinter oder neben dem Ziel steht'); }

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
