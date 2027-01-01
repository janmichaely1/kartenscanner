// Prüft die 12 Skills ab v613: node tools/skills-pruefen.js [alter Stand als Ordner]. Mit altem Stand: Kämpfe ohne Skills und Bäume ohne Knospe müssen gleich geblieben sein
const path = require('path'), W = path.join(__dirname, '..'), B = require(W + '/battle.js'), SK = require(W + '/skills.js'), ST = require(W + '/skilltree.js');
const alt = process.argv[2] && path.resolve(process.argv[2]); let n = 0, falsch = 0;
const ok = (x, s) => { n++; if (!x) { falsch++; console.log('FALSCH: ' + s); } }, nah = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const TY = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Colorless', 'Fairy'], NAMEN = ['Vulpix', 'Squirtle', 'Bulbasaur', 'Pikachu', 'Abra', 'Machop', 'Umbreon', 'Steelix', 'Dratini', 'Pidgey', 'Clefairy'];
const karte = (i, team, o = {}) => ({ id: 'x' + i + team, name: NAMEN[i % 11], en: NAMEN[i % 11], type: TY[i % 11], hp: 100, rarity: 'Rare', level: 30, retreat: 1, weak: [], resist: [], team, ...o });
const kampf = (C, seed, o = {}) => new B.Sim(C, ST.rng(seed), { teams: true, sides: true, ...o });
module.exports = { karte, TY, NAMEN };
if (require.main !== module) return;

// 1. Bäume
const neu = Object.keys(SK.LIST).filter(k => /^(Fe|W[fg]|P[ef]|Ye|K[ef]|De|M[ef]|Cf)$/.test(k)); ok(neu.length === 12, '12 neue Skills in der Liste, da sind ' + neu.length);
const ohneStd = T => Object.fromEntries(TY.map(t => { const n = T[t].filter(x => !x.z).length; return [t, T[t].slice(0, n).map(x => ({ ...x, k: x.k.filter(j => j < n) }))]; })); // z: am 01.01.2027 angehängt, liegt immer ganz am Ende des Zweigs
const ohne3 = T => Object.fromEntries(TY.map(t => [t, T[t].filter(x => x.s !== 'Ns2')])); // Ns2 (g: 3) kommt erst nach den Knospen dazu, immer als letzter Skill des Zweigs
const G4 = Object.keys(SK.NEUT).filter(k => SK.NEUT[k].g >= 4), ohne4 = T => Object.fromEntries(TY.map(t => { const N = T[t]; let n = N.length; while (G4.includes(N[n - 1].s)) n--; return [t, N.slice(0, n).map(x => ({ ...x, k: x.k.filter(i => i < n) }))]; })); // neutrale Skills mit g: 4 und 5 kommen als Allerletztes dazu
const baum = (...a) => { const T = ST.build(...a), U = ohne4(T), da = []; for (const t of TY) T[t].slice(U[t].length).forEach((e, q) => { const p = T[t][e.p]; da.push(e.s); if (!e.n || e.k.length || !p.k.includes(U[t].length + q) || p.n || p.m || p.s === 'Qm') ok(false, e.s + ' falsch gesetzt, Startwert ' + a[0]); }); if (da.sort().join() !== [...G4].sort().join()) ok(false, 'g: 4 und 5 nicht jeder genau einmal, Startwert ' + a[0] + ': ' + da); return U; };
const art = {}; const zahl = {}; for (let s = 0; s < 3000; s++) {
  const seed = s * 7919 + 13, T0 = ohne3(ohneStd(baum(seed))), ganz = baum(seed, 1), V = ohneStd(ganz), T = ohne3(V); let kn = 0;
  for (const t of TY) {
    const N = T[t], da = N.map(x => x.s); for (const k of Object.keys(SK.LIST).filter(k => SK.LIST[k].t === t)) if (da.filter(x => x === k).length !== 1) ok(false, 'Startwert ' + seed + ': ' + k + ' liegt ' + da.filter(x => x === k).length + '-mal im Baum');
    const Q = N.filter(x => x.s === 'Qm'); kn += Q.length; if (Q.length > 1) ok(false, 'zwei Knospen in einem Zweig');
    for (const q of Q) if (q.l !== 3 || q.k.length !== 2 || q.m || q.q || q.k.some(j => N[j].n || N[j].q || N[j].p !== N.indexOf(q))) ok(false, 'Knospe falsch gesetzt, Startwert ' + seed);
    const std = M => M.filter(x => SK.STD[x.s]).length; if (std(T0[t]) - std(N) !== Q.length || N.some((x, i) => x.s !== T0[t][i].s) !== !!Q.length) ok(false, 'Knospe ersetzt nicht genau einen Standard-Skill');
    N.forEach((x, i) => { const y = T0[t][i]; if (x.p !== y.p || x.l !== y.l) ok(false, 'Knospe ändert den Aufbau'); if (ST.AB4.has(x.s) && x.l < 4) ok(false, x.s + ' liegt vor Ebene 4'); if (!x.s) ok(false, 'leerer Platz'); });
  }
  for (const t of TY) {
    const N = ganz[t], n0 = N.filter(x => !x.z).length, E = N.slice(n0, n0 + 3), F = t === 'Darkness' || t === 'Dragon', vier = N.filter(x => x.l < 5 && !x.n && x.k.length > 3).length;
    if (N.some((x, i) => !!x.z !== i >= n0) || E.some(x => x.l < 3 || x.l > 6) || new Set(E.map(x => x.s)).size !== 3 || N.filter(x => !x.n && x.l < 6).length !== 40 + E.filter(x => x.l < 6).length) ok(false, '3 Standard-Skills mehr: falsch gesetzt, Startwert ' + seed + ', ' + t);
    if (vier !== V[t].filter(x => x.l < 5 && !x.n && x.k.length > 3).length) ok(false, 'öfter 4 auf einmal als vorher, Startwert ' + seed + ', ' + t);
    N.forEach((x, i) => { const q = x.k.filter(j => !N[j].n); if (x.l === 5 && !x.n && q.length > 3 || x.l === 6 && (x.n ? x.k.length : x.k.length > 1) || x.l === 7 && x.k.length || x.l > 7 || new Set(x.z || x.l === 5 ? q.map(j => N[j].s) : []).size !== (x.z || x.l === 5 ? q.length : 0) || x.z && (!SK.STD[x.s] || F && x.s === 'S5' || N[x.p].n || N[x.p].m || N[x.p].s === 'Qm' || !N[x.p].k.includes(i) || N[x.p].l !== x.l - 1)) ok(false, 'Ebene 6 oder Anhang falsch, Startwert ' + seed + ', ' + t + ' ' + i); });
  }
  for (const t of TY) { const N = ganz[t], L = N.filter(x => x.l === 5 && !x.n).map(x => x.k.filter(j => !N[j].n).length), h = L.filter(Boolean).length; if (h !== Math.round(L.length / 2)) ok(false, 'nicht jeder zweite hat Ebene 6, Startwert ' + seed + ', ' + t); for (const z of L) art[z] = (art[z] || 0) + 1; const M = N.filter(x => x.l === 6 && !x.n); art.sechs = (art.sechs || 0) + M.length; art.sieben = (art.sieben || 0) + M.filter(x => x.k.length).length; }
  const zw = TY.filter(t => V[t].some(x => x.s === 'Ns2')); if (zw.length !== 1 || V[zw[0]].length !== T[zw[0]].length + 1 || V[zw[0]].at(-1).s !== 'Ns2' || V[zw[0]][V[zw[0]].at(-1).p].s === 'Qm') ok(false, 'Ns2 falsch gesetzt, Startwert ' + seed);
  zahl[kn] = (zahl[kn] || 0) + 1;
}
ok(zahl[5] > 2850 && Object.keys(zahl).every(k => k >= 3 && k <= 5), 'fast immer 5 Knospen, gefunden: ' + JSON.stringify(zahl));
console.log('Hinter Ebene 5:', JSON.stringify(art)); ok(Math.abs(art.sieben / art.sechs - 0.2) < 0.01, 'Ebene 7 hinter jedem fünften');
if (alt) { const S0 = require(alt + '/skilltree.js'), L0 = require(alt + '/skills.js'); for (let s = 0; s < 500; s++) { const a = ohne3(ohneStd(ohne4(S0.build(s * 31 + 7)))), b = ohne3(ohneStd(baum(s * 31 + 7))); for (const t of TY) { const D = a[t].map((x, i) => [x, b[t][i]]).filter(([x, y]) => x.s !== y.s); if (a[t].length !== b[t].length || D.some(([x, y]) => !L0.STD[x.s] || !neu.includes(y.s))) ok(false, 'laufender Run: im Zweig ' + t + ' ändert sich mehr als Standard-Skills'); } } }

// 2. Kämpfe ohne Skills: genau wie vorher
if (alt) { const B0 = require(alt + '/battle.js'); let g = 0; for (let s = 0; s < 150; s++) { const R = ST.rng(s + 5), C = Array.from({ length: 6 }, (_, i) => karte(Math.floor(R() * 11), i < 3 ? 'p' : 'e', { id: 'k' + s + i })), f = X => { const q = X.simulate(C, ST.rng(s), { teams: true }); return JSON.stringify([q.t, q.slots.map(x => x && [x.hp, x.x, x.y])]); }; if (f(B) === f(B0)) g++; } ok(g === 150, 'Kämpfe ohne Skills gleich: ' + g + ' von 150'); }

// 3. Wirkungen
const paar = (sa = {}, sb = {}, oa = {}, ob = {}) => { const s = kampf([karte(oa.i ?? 1, 'p', { sk: sa, id: 'a', ...oa }), karte(ob.i ?? 9, 'e', { sk: sb, id: 'b', ...ob })], 3); while (s.alive().length < 2) s.step(0.05); const a = s.slots.find(f => f && f.team === 'p'), b = s.slots.find(f => f && f.team === 'e'); a.next = b.next = Infinity; for (const f of [a, b]) for (const m of f.moves) m.next = Infinity; return { s, a, b }; };
const lauf = (s, sek) => { const E = []; for (let i = 0; i < Math.round(sek / 0.05); i++) { s.step(0.05); E.push(...s.events); s.events.length = 0; } return E; };
{ // Rückstau
  const { s, a, b } = paar({}, { Me: 1 }); b.st.steel = 0; const h = b.hp; s.hurt(b, 20, 'hit', a); ok(h - b.hp === 14, 'Rückstau: sofort 14 von 20, war ' + (h - b.hp)); lauf(s, 2.8); ok(h - b.hp === 14, 'Rückstau: nach 2,8 s noch nichts'); lauf(s, 0.4); ok(h - b.hp === 20, 'Rückstau: nach 3 s der Rest, war ' + (h - b.hp));
  b.hp = 3; s.hurt(b, 4, 'hit', a); lauf(s, 3.2); ok(!b.alive && b.killer === a, 'Rückstau: der späte Teil kann besiegen');
}
{ // Kampfrausch
  const { s, a, b } = paar({ Ke: 1 }, {}, { i: 5 }); lauf(s, 0.1); ok(a.barrier === Math.round(a.maxHp * 0.1) && nah(s.skSpeed(a), 1.2), 'Kampfrausch: Schild und Tempo am Anfang'); s.hurt(a, 3, 'hit', b); const r = a.barrier; ok(r === Math.round(a.maxHp * 0.1) - 3, 'Kampfrausch: Schild fängt Schaden ab'); s.hurt(b, 1, 'hit', a); ok(a.barrier === 0 && nah(s.skSpeed(a), 1), 'Kampfrausch: beides weg nach dem ersten eigenen Schaden'); lauf(s, 1); ok(!a.barrier, 'Kampfrausch: kommt nicht wieder');
}
{ // Standfest
  const { s, a, b } = paar({ Kf: 1 }, {}, { i: 5 }), g = s.guardOf(a); s.launch(a, b, { ...a.def, arch: 'aoe', r: 5, delay: 0.5, self: true, dash: false }); ok(nah(s.guardOf(a), g / 2), 'Standfest: halber Schaden beim Ausholen'); lauf(s, 0.6); ok(nah(s.guardOf(a), g), 'Standfest: danach wieder voll');
  a.windT = s.t + 9; a.ctr = { lost: 0, d: { windSlow: 1 }, until: s.t + 9 }; const h = a.hp; s.hurt(a, 5, 'hit', b); ok(h - a.hp === 5 && a.ctr.lost === 10, 'Standfest: Konter zählt den vollen Schaden, war ' + a.ctr.lost); a.ctr = null;
}
{ // Wachstum
  const { s, a, b } = paar({ Pe: 1 }, {}, { i: 2, hp: 9000 }, { hp: 9000 }); lauf(s, 10.2); ok(nah(a.wachs, 0.05), 'Wachstum: 5 % nach 10 s, war ' + a.wachs); const d = s.skCast(a, { n: 'x', k: 'grass', arch: 'aoe', r: 20, mult: 1 }); ok(nah(d.r, 21), 'Wachstum: 5 % größer'); ok(nah(s.skDmg(a, b, { k: 'grass' }, {}), 1.05) && nah(s.skDmg(a, b, { k: 'fire' }, {}), 1), 'Wachstum: nur Pflanzen-Attacken stärker');
  if (s.env) { s.env.wx = { k: 'sun', until: Infinity }; } if (s.env) { a.wachs = 0.05; a.wachsN = Math.floor((s.t - a.enterT) / 10); lauf(s, 10); ok(a.wachs > 0.05, 'Wachstum bei Sonne: ' + a.wachs); } lauf(s, 100); if (a.alive) ok(a.wachs <= 0.4 + 1e-9, 'Wachstum: höchstens 40 %, war ' + a.wachs);
}
{ // Splittereis
  const { s, a, b } = paar({ Wf: 1 }, {}); const h = b.hp; s.iceUp(b, 1, a); lauf(s, 0.9); ok(b.hp === h, 'Splittereis: noch gefroren'); const E = lauf(s, 0.3); ok(h - b.hp === Math.round(b.maxHp * 0.1) && E.some(e => e.e === 'shatter'), 'Splittereis: 10 % am Ende, war ' + (h - b.hp) + ' von ' + b.maxHp); lauf(s, 1); ok(h - b.hp === Math.round(b.maxHp * 0.1), 'Splittereis: nur einmal');
  b.st.root = s.t + 0.5; const h2 = b.hp; lauf(s, 1); ok(b.hp === h2, 'Splittereis: nicht nach Festhalten'); const q = paar({}, {}); q.s.skOn = true; const h3 = q.b.hp; q.s.iceUp(q.b, 0.3, q.a); lauf(q.s, 1); ok(q.b.hp === h3, 'Splittereis: nur mit dem Skill');
}
{ // Strömung
  const { s, a, b } = paar({ Wg: 1 }, {}); b.next = s.t + 2; for (const m of b.moves) m.next = b.next; const v = b.next; s.hitUnit(a, b, 1, { n: 'x', k: 'water', arch: 'proj' }); ok(nah(b.next - v, 0.3), 'Strömung: +0,3 s, war ' + (b.next - v)); s.hitUnit(a, b, 1, { n: 'x', k: 'normal', arch: 'proj' }); ok(nah(b.next - v, 0.3), 'Strömung: nur Wasser-Attacken');
}
const team = (sk, i, m = 4) => { const s = kampf([...Array.from({ length: m }, (_, j) => karte(j ? 9 : i, 'p', { id: 'p' + j, sk: j ? undefined : sk })), karte(9, 'e', { id: 'e', hp: 900 })], 4, { slots: 6 }); for (let q = 0; q < 200 && s.alive().length < 2; q++) s.step(0.05); return s; };
{ // Gedankenband und Fürsorge
  for (const [sk, i, d, soll] of [[{ Cf: 1 }, 9, { allyHeal: 0.1, allyN: 3, k: 'normal' }, 3], [{}, 9, { allyHeal: 0.1, k: 'normal' }, 1]]) { const s = team(sk, i), P = s.alive().filter(f => f.team === 'p'); s.skOn = true; P.forEach(f => { f.hp = 10; }); const a = P.find(f => f.cid === 'p0') || P[0]; s.allyHeal(a, 0.1, d); const g = P.filter(f => f.hp > 10); ok(g.length === Math.min(soll, P.length - 1) && !g.includes(a), 'Fürsorge heilt ' + soll + ' (im Ring ' + P.length + '), waren ' + g.length); }
  const s = team({ Ye: 1 }, 4), P = s.alive().filter(f => f.team === 'p'), a = P.find(f => f.sk && f.sk.Ye), f = P.find(x => x !== a); if (a && f) { f.hp = 10; s.band = a; s.heal(f, 5, a); s.band = null; ok(f.st.bubble > s.t, 'Gedankenband: Projektilschild'); f.st.bubble = 0; s.band = a; s.heal(f, 5, a); s.band = null; ok(!(f.st.bubble > s.t), 'Gedankenband: höchstens alle 8 s'); } else ok(false, 'Gedankenband: Aufbau');
}
{ // Brandfleck, Flammenspur, Krähenschwarm
  const { s, a, b } = paar({ Pf: 1 }, {}, { i: 2 }, { hp: 900 }), sol = B.ATTACKS.grass.flat().find(d => d.n === 'Solarstrahl'), d = SK.def({ ...sol }, 'grass', { sk: { Pf: 1 } }); s.launch(a, b, d); lauf(s, 1); const z = s.zones.find(z => z.def.n === 'Brandfleck'); ok(z && nah(z.r, d.r) && nah(z.def.dur, 2) && nah(z.def.mult, 0.05) && z.def.tick === 0.5, 'Brandfleck: auf dem ganzen Radius'); 
  if (z) { b.x = z.x; b.y = z.y; b.st.root = b.st.stun = s.t + 3; const E = lauf(s, 1.02).filter(e => e.e === 'hit' && e.b === b); ok(E.length === 2 && b.st.burn, 'Brandfleck: alle 0,5 s ein Treffer und Brand, waren ' + E.length); }
  const q = paar({ Fe: 1 }, {}, { i: 0, hp: 900 }, { hp: 900 }), fm = SK.def({ ...B.SIG.fireMane }, 'fire', { sk: { Fe: 1 } }); q.s.launch(q.a, q.b, fm); let mx = 0, H = []; for (let i = 0; i < 110; i++) { q.b.x = q.a.x; q.b.y = q.a.y; q.s.step(0.05); H.push(...q.s.events.filter(e => e.e === 'hit' && e.b === q.b).map(() => q.s.t)); q.s.events.length = 0; mx = Math.max(mx, q.s.zones.filter(z => z.def.spur).length); } ok(mx > 0, 'Flammenspur: Boden brennt'); ok(H.length >= 18 && H.length <= 23, 'Flammenspur: 5 s mit Mähne und Spur etwa 20 Treffer, waren ' + H.length); ok(SK.def({ ...B.SIG.fireMane }, 'fire', { sk: {} }).mult === B.SIG.fireMane.mult && fm.mult === B.SIG.fireMane.mult, 'Flammenmähne bleibt gleich');
  lauf(q.s, 3.5); ok(!q.s.zones.some(z => z.def.spur), 'Flammenspur: nach 3 s aus'); ok(SK.def({ ...B.SIG.crows }, 'dark', { sk: { De: 1 } }).hunt, 'Krähenschwarm verfolgt');
}
{ // Wandelnde Festung
  const EF = B.moveNamed('Eisenfestung'), auf = sk => { const q = paar(sk, {}, { i: 7, hp: 900, moves: [EF] }, { hp: 900 }), { s, a, b } = q; s.launch(a, b, a.def); for (let i = 0; i < 60 && !s.fortOn(a); i++) s.step(0.05); return q; };
  const { s, a, b } = auf({ Mf: 1 }), alt = auf({}); ok(nah(s.bladeSpeed(a), 1.4) && nah(alt.s.bladeSpeed(alt.a), 0.5), 'Wandelnde Festung: 1,4-faches Tempo, ohne Skill halbes');
  const zahl = q => { let n = 0; for (let i = 0; i < 41; i++) { q.b.x = q.a.x + 15; q.b.y = q.a.y; q.s.step(0.05); n += q.s.events.filter(e => e.e === 'hit' && e.b === q.b).length; q.s.events.length = 0; } return n; }, m = zahl({ s, a, b }), o = zahl(alt); ok(m - o === 4 || m - o === 5, 'Wandelnde Festung: rammt 2 s lang alle 0,5 s, waren ' + m + ', ohne Skill ' + o);
  lauf(s, 4); s.events.length = 0; ok(!s.fortOn(a) && nah(s.bladeSpeed(a), 1), 'Wandelnde Festung: endet mit der Kuppel'); ok(B.atk(EF.k, EF.tier, EF.v).fort.slow === 0.5, 'Eisenfestung ohne Skill bleibt gleich');
}
{ // Psycho: K.o. halbiert die Abklingzeit der Attacke, je Einsatz einmal
  const ko = (sk, oa, vor) => { const { s, a } = paar(sk, {}, { i: 4, ...oa }); s.skOn = true; const m = a.moves[0]; a.cur = m; a.next = m.next = s.t + a.cd; if (vor) vor(s, a, m); const v = a.next, w = m.next, b = s.slots.find(f => f && f.team === 'e'), D = { ...m.def, k: 'psychic' }; const los = () => s.skKo(b, a, 'hit', D); los(); return { s, a, m, v, w, los, t: s.t }; };
  let q = ko({ Y6: 1 }); ok(nah(q.v - q.a.next, q.a.cd / 2), 'Psycho-K.o.: halbe Abklingzeit, war ' + (q.v - q.a.next) + ' von ' + q.a.cd); const n1 = q.a.next; q.los(); ok(q.a.next === n1, 'Psycho-K.o.: zweites K.o. im selben Einsatz zählt nicht');
  lauf(q.s, q.a.cd / 2 + 0.2); q.a.next = q.s.t + q.a.cd; const v2 = q.a.next; q.los(); ok(nah(v2 - q.a.next, q.a.cd / 2), 'Psycho-K.o.: beim nächsten Einsatz wieder');
  q = ko({ Y6: 1 }, {}, (s, a, m) => { a.next = m.next = s.t + a.cd * 0.2; }); ok(nah(q.a.next, q.t + 0.1), 'Psycho-K.o.: spätes K.o. macht sofort bereit'); q = ko({}); ok(q.a.next === q.v, 'Psycho-K.o.: nur mit dem Skill');
  const zwei = { moves: [B.moveNamed('Schemenriss'), B.moveNamed('Zukunftssicht')] }; q = ko({ Y6: 1 }, zwei); ok(q.a.moves.length === 2 && nah(q.v - q.a.next, q.a.cd / 2) && q.m.next === q.a.next, 'Psycho-K.o.: zwei Attacken, laufende');
  q = ko({ Y6: 1 }, zwei, (s, a) => { a.cur = a.moves[1]; }); ok(nah(q.w - q.m.next, q.m.cd / 2) && q.a.next === q.v, 'Psycho-K.o.: zwei Attacken, nur die treffende');
}
{ // Standard-Skills: 3 % Abklingzeit und Ausweichchance (Jan, 01.01.2027)
  ok(nah(SK.card({ sk: { S2: 2 } }).cdTrain, 0.94) && SK.text('S2', 2) === '−6 % Abklingzeit' && SK.text('S4', 2) === '+6 % Ausweichchance' && SK.STD.S2.d === '−3 % Abklingzeit' && SK.STD.S4.d === '+3 % Ausweichchance', 'Abklingzeit und Ausweichen: 3 % je Skill');
  const { s, b } = paar({}, { S4: 2 }); let z = 0; const R = ST.rng(5); s.rnd = R; for (let i = 0; i < 20000; i++) z += s.skEvade(b); ok(nah(z / 20000, 0.06, 0.006), 'Ausweichen: 2 Skills 6 %, war ' + z / 20000);
}
{ // Mutation: beide Energien, beide Typen
  const CL = require(W + '/cardlocke.js'); let n = 0;
  for (let s = 1; n < 40; s++) { const T = ST.build(s, 1); for (const t of TY) T[t].forEach((x, i) => {
    if (!x.q) return; n++; const [v, j] = x.q, run = o => ({ stage: 10, team: [], bank: [], boosts: [], skill: { s, v: 1, h: {}, f: {}, ...o } }), sk = (r, typ) => (CL.skillsFor(r, { type: typ }, {}).sk || {})[x.s] || 0;
    for (const ur of [{ [t]: [x.p] }, { [v]: [j] }]) for (const e of [t, v]) { const r = run({ h: JSON.parse(JSON.stringify(ur)), f: { [e]: 1 } }); ok(CL.skillFree(r).includes(e) && CL.skillOpts(r, e).some(([a, b]) => a === t && b === i) && CL.unlockSkill(r, t, i), 'Mutation: mit ' + e + ' bezahlbar'); ok(sk(r, t) === 1 && sk(r, v) === 1, 'Mutation wirkt bei beiden Typen'); const f = TY.find(y => y !== t && y !== v); ok(!sk(r, f) || SK.LIST[x.s].alle, 'Mutation: nicht bei anderen Typen'); ok((CL.skillsFor(r, { type: t, type2: v }, {}).sk || {})[x.s] === 1, 'Mutation zählt bei zwei Typen einmal'); }
    const r = run({ h: { [t]: [x.p, i] } }), vor = T[t][x.p].s; if (!T[t][x.p].q && !T[t][x.p].n) ok(!((CL.skillsFor(r, { type: v }, {}).sk || {})[vor]), 'nur die Mutation gilt für beide, nicht der Skill davor');
  }); }
  // Attacke des anderen Typs: Typ-Effekt und Bonus des Skills
  const { s, a, b } = paar({ F1: 1 }, {}), wurf = (k, sk) => { a.sk = sk; let z = 0; s.rnd = ST.rng(8); for (let i = 0; i < 5000; i++) { b.st.burn = null; b.st.slow = 0; s.typeEffect(a, b, 1, 1, k); z += !!b.st.burn || b.st.slow > s.t; } return z / 5000; };
  ok(nah(wurf('fire', { F1: 1 }), 0.5, 0.02) && wurf('fire', {}) === 0, 'Wasser-Pokémon mit Feuer-Mutation verbrennt zu 50 %'); ok(nah(wurf('water', { F1: 1 }), 0.33, 0.02) && nah(wurf('water', { W1: 1 }), 0.5, 0.02), 'Feuer-Skill ändert das Verlangsamen nicht');
  const c = sk => B.typed({ n: 'x', k: 'fire' }, 'fire', { name: 'Squirtle', en: 'Squirtle', type: 'Water', sk }); ok(c({ F1: 1 }).typeP === undefined && c({ W1: 1 }).typeP === 0, 'Typ-Effekt der Attacke bleibt mit Mutation erhalten');
  a.sk = { C3: 1 }; ok(nah(s.skDmg(a, b, { k: 'water' }, {}), 1) && nah(s.skDmg(a, b, { k: 'normal' }, {}), 1.2), 'Andere Typen: beim Wasser-Pokémon zählt Wasser nicht'); a.ck = 'normal'; ok(nah(s.skDmg(a, b, { k: 'water' }, {}), 1.2) && nah(s.skDmg(a, b, { k: 'normal' }, {}), 1), 'Andere Typen: Farblos wie bisher');
}
// 4. Alle Skills eines Zweigs auf einmal, quer durch die Attacken: keine Fehler, kein endloser Kampf
let t0 = Date.now(), lang = 0; for (let s = 0; s < 400; s++) { const R = ST.rng(s + 99), C = Array.from({ length: 8 }, (_, i) => { const q = Math.floor(R() * 11), sk = {}; for (const k in SK.LIST) if (SK.LIST[k].t === TY[q]) sk[k] = 1; sk.S5 = 2; return karte(q, i < 4 ? 'p' : 'e', { id: 'v' + s + i, sk, elite: i === 7 && s % 5 === 0 }); }); const q = B.simulate(C, ST.rng(s), { teams: true }); if (!q.done) ok(false, 'Kampf ' + s + ' endet nicht'); for (const f of q.slots) if (f && !isFinite(f.hp + f.x + f.y)) ok(false, 'Kampf ' + s + ': kaputte Werte'); lang = Math.max(lang, q.t); }
{ // Jans Werte ab v899
  const A = [...Object.keys(B.ATTACKS).flatMap(k => [0, 1, 2].flatMap(v => [1, 2, 3, 4, 5].map(t => [k, B.atk(k, t, v)]))).filter(x => x[1]), ...Object.values(B.SIG).map(d => [d.k || 'normal', d])], roh = n => { const x = A.find(([, d]) => d.n === n); return [x[0], { knock: 0, ...x[1] }]; }, mit = (n, k) => { const [t, d] = roh(n); return [d, SK.def(d, t, { sk: { [k]: 1 }, skv: {} })]; };
  let [d, e] = mit('Schwertregen', 'Ma'); ok(e.cnt === d.cnt + 2 && nah((e.cnt - 1) * e.gap, (d.cnt - 1) * d.gap + 1), 'Klingenregen: 2 Schwerter mehr, 1 s länger');
  [d, e] = mit('Hitzewelle', 'Fc'); ok(nah(e.r, d.r * 1.5, 0.1) && nah(e.delay, d.delay + 0.3) && !e.echo, 'Hitzestau: 50 % größer, 0,3 s länger aufladen, keine zweite Welle');
  [d, e] = mit('Gedankenwelle', 'Yb'); ok(nah(e.r, d.r * 1.25, 0.1) && e.typeP === d.typeP, 'Gedankenflut: nur größer');
  [d, e] = mit('Fürsorge', 'Cf'); ok(e.allyN === 3 && nah(e.allyHeal, d.allyHeal / 2), 'Große Fürsorge: 3 Pokémon, halbe Heilung');
  for (const n of ['Kraftschlag', 'Gigaschlag', 'Kreuzhieb', 'Pfeilerschlag', 'Feuerschlag', 'Rankenhieb', 'Raumschlag']) { [d, e] = mit(n, 'K1'); ok(nah(e.mult, d.mult * 1.5) && nah(e.knock, d.knock > 0 ? d.knock * 1.5 : d.knock), 'Schlagkraft: ' + n); } [d, e] = mit('Sprungkick', 'K1'); ok(e.mult === d.mult, 'Schlagkraft nicht bei Tritten');
  for (const n of ['Schattenklaue', 'Drachenklaue', 'Finsterkralle', 'Kratzfurie']) { [d, e] = mit(n, 'Da'); ok(nah(e.full, (d.full || 0) + 0.25) && e.cdFix === d.cdFix && e.cdAll === d.cdAll, 'Scharfe Klauen: ' + n); } [d, e] = mit('Hinterhalt', 'Da'); ok(e.full === d.full, 'Scharfe Klauen nicht bei Hinterhalt');
  for (const n of ['Schattenklaue', 'Drachenklaue', 'Finsterkralle', 'Kratzfurie']) { [d, e] = mit(n, 'Cd'); ok(e.vtUp === 1 && e.miss === 0.1 && '' + e.claw === '' + d.claw, 'Wilde Krallen: ' + n); }
  { const q = kampf([karte(6, 'p'), karte(9, 'e', { hp: 1e7 })], 3), [x, y] = q.alive(), D = { n: 'x', k: 'normal', arch: 'melee', typeP: 0 }, H = o => { let z = 0, N = 4000; for (let i = 0; i < N; i++) { const h = y.hp; y.st.steel = 0; q.hitUnit(x, y, 100, { ...D, ...o }, {}); z += y.hp < h ? 1 : 0; } return z / N; }, W = o => { let z = 0; for (let i = 0; i < 300; i++) { const h = y.hp = y.maxHp; y.st.steel = 0; q.hitUnit(x, y, 1000, { ...D, ...o }, {}); z += h - y.hp; } return z; };
    ok(nah(H({ miss: 0.1 }), 0.9, 0.02) && H({}) === 1, 'Wilde Krallen: 10 % gehen daneben'); ok(nah(W({ vt: true, vtUp: 1 }) / W({}), 2.5, 0.02) && nah(W({ vt: true }) / W({}), 1.5, 0.02), 'Wilde Krallen: Volltreffer +150 %'); }
  { const T = ST.build(5), F = Object.fromEntries(TY.map(t => [t, T[t].map((_, i) => i)])), K = ST.wirkt(T, F, ['Water']).map(([t, i]) => T[t][i].s); ok(K.includes('Da') && K.includes('Cd') && !K.includes('Db'), 'Klauen-Skills wirken bei jedem Typ'); }
  [d, e] = mit('Feuersturm', 'F9'); ok(nah(e.r, d.r * 1.2, 0.1) && nah(e.wander, d.wander * 1.2), 'Feuerwalze: 20 % größer und schneller');
  const S = [0, 5, 10].map(i => karte(i, 'p', i === 10 ? { sk: { Ad: 1, A8: 1 }, skv: {} } : {})).concat(karte(1, 'e')), s = kampf(S, 3), L = s.alive(), f = L.find(x => x.sk), b = L.find(x => x.team === 'p' && x !== f); L.forEach(x => { x.hp = x.maxHp / 2; });
  s.skArea(f, L[3], { moon: 0.03 }, {}, 0, 0, 0); ok(nah(b.hp / b.maxHp, 0.53, 0.01) && L.find(x => x.team === 'e').hp === L.find(x => x.team === 'e').maxHp / 2, 'Mondschein: 3 % für das Team, auch ohne Treffer');
  b.st.conf = true; b.st.slow = 99; ok(s.skEins(b) && !b.st.conf && b.st.slow === 99 && s.skEins(b) && !s.skEins(b), 'Feenreigen: ein Zustand je Mal');
}
ok(true, ''); console.log(n + ' Prüfungen, ' + falsch + ' falsch. Längster Kampf ' + Math.round(lang) + ' s, ' + (Date.now() - t0) + ' ms für 400 Kämpfe'); process.exit(falsch ? 1 : 0);
