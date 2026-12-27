// Prüft, wie schnell stärkere Karten in Cardlocke vorkommen (v463) und wie oft Karten früher kommen (v465): node tools/kartentempo-pruefen.js [andere cardlocke.js zum Vergleich]
const path = require('path'), CL = require(process.argv[2] ? path.resolve(process.argv[2]) : '../cardlocke.js'), alt = !CL.cardStage;
let fehler = 0; const f = m => { if (++fehler < 20) console.log('FEHLER ' + m); };
// Erfundene Karten: Basis, Phase 1, Phase 2, ex, Mega in allen Typen
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Colorless'], pool = {};
const ART = [['Basic', '', 40, 120, 10, 60, 'Common'], ['Stage1', '', 80, 150, 30, 100, 'Uncommon'], ['Stage2', '', 130, 190, 80, 180, 'Rare'], ['Basic', ' ex', 180, 260, 100, 230, 'Double rare'], ['Stage2', 'Mega', 280, 360, 200, 330, 'Double rare']];
let n = 0; for (const type of T) ART.forEach(([stage, x, h0, h1, d0, d1, rar], a) => { for (let i = 0; i < 40; i++) { const id = 'x1-' + ++n, q = i / 39, en = x === 'Mega' ? 'Mega Testmon' + n + ' ex' : 'Testmon' + n + x; pool[id] = { id, en, name: en, type, stage, ex: a > 2, hp: Math.round(h0 + (h1 - h0) * q), dmg: Math.round(d0 + (d1 - d0) * q), rar, rarEn: rar, stars: 0, art: a }; } });
const ranked = CL.rank(pool), by = new Map(ranked.map(c => [c.id, c]));
if (!alt) {
  const k = CL.cardStage, nah = (a, b, m) => { if (Math.abs(a - b) > 1e-9) f(m + ': ' + a + ' statt ' + b); };
  for (let s = 1; s <= 600; s++) nah(k(s + 1) - k(s), s < 20 ? 1 : s < 50 ? 0.7 : 0.5, 'Tempo von Stufe ' + s + ' auf ' + (s + 1));
  nah(k(1), 1, 'Stufe 1'); nah(k(20), 20, 'Stufe 20'); nah(k(50), 41, 'Stufe 50'); nah(k(100), 66, 'Stufe 100');
}
const run = (stage, x) => ({ ...CL.newRun('normal'), stage, wins: stage, phase: 'fight', ...x }), M = 400, zeilen = [];
for (const s of [1, 10, 20, 30, 40, 50, 60, 80, 100, 130, 200]) {
  const r = { Stufe: s }, sum = { a: 0, g: 0 }, z = { a: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0], f: 0 }, c = { a: 0, g: 0 };
  const nimm = (k, id, gate) => { const x = by.get(id); if (!x) return; sum[k] += x.rank; z[k][x.art]++; c[k]++; if (!alt && !CL.cardOpen(x, s, gate)) z.f++; if (!alt && !CL.cardOpen(x, s / (1 - (CL.EARLY_MAX || 0)), gate)) f('Stufe ' + s + ': ' + x.en + ' zu früh'); };
  const G = { stage1: 13, stage2: 30, ex: 42, mega: 67 };
  for (let i = 0; i < M; i++) {
    CL.makeOffer(run(s), ranked, Math.random).forEach(o => nimm('a', o.id));
    for (const x of [{}, { elite: true }, { gym: { type: T[i % 10], n: 3, pick: [] } }]) CL.enemies(run(s, x), ranked, Math.random).forEach(e => nimm('g', e.id, G));
  }
  const p = (k, i) => Math.round(100 * z[k][i] / c[k]);
  for (const [k, t] of [['a', 'Angebot'], ['g', 'Gegner']]) { r[t + ' Rang'] = +(sum[k] / c[k]).toFixed(2); r[t + ' B/1/2/ex/Mega %'] = [0, 1, 2, 3, 4].map(i => p(k, i)).join('/'); }
  const q = CL.curve(s); r['Gegner'] = q.n; r['Level'] = q.lvl; zeilen.push(r);
}
console.table(zeilen);
const ab = (g, k) => { for (let s = 1; s < 999; s++) if (alt ? g[k] <= s : CL.cardStage(s) + 1e-9 >= g[k]) return s; };
console.log('Angebote ab Stufe', Object.fromEntries(Object.keys(CL.GATE).map(k => [k, ab(CL.GATE, k)])), 'Gegner ab Stufe', Object.fromEntries(['stage1', 'stage2', 'ex', 'mega'].map((k, i) => [k, ab({ stage1: 13, stage2: 30, ex: 42, mega: 67 }, k)])));
// Früher Fund: Anteil der Karten über dem normalen Rang oder noch gesperrt, in großen Mengen gegen die Vorgabe
if (CL.earlyRate) {
  const t = [];
  for (const s of [12, 20, 35, 50, 60, 90, 120]) for (const g of [0, 1]) {
    const hi = g ? CL.curve(s).hi : CL.offerWindow(s).hi, G = g ? { stage1: 13, stage2: 30, ex: 42, mega: 67 } : undefined; let n = 0, z = 0, paar = 0;
    for (let i = 0; i < 2500; i++) { const ids = g ? CL.enemies(run(s), ranked, Math.random) : CL.makeOffer(run(s), ranked, Math.random); if (!g && new Set(ids.map(o => o.id)).size < ids.length) paar++; for (const o of ids) { const x = by.get(o.id); n++; if (x.rank > hi + 1e-6 || !CL.cardOpen(x, s, G)) z++; } }
    const ist = z / n, soll = CL.earlyRate(s); t.push({ Stufe: s, wer: g ? 'Gegner' : 'Angebot', 'früh %': +(100 * ist).toFixed(2), 'Vorgabe %': +(100 * soll).toFixed(2) });
    if (ist > soll * 1.25 + 0.004) f('Stufe ' + s + ': zu viele frühe Karten'); if (paar) f('Stufe ' + s + ': Karte doppelt im Angebot');
  }
  console.table(t);
  const fr = (g, k) => { for (let s = 1; s < 999; s++) if (CL.cardStage(s / (1 - CL.EARLY_MAX)) > g[k] + 1e-9) return s; };
  console.log('Frühestens: Angebote', Object.fromEntries(Object.keys(CL.GATE).map(k => [k, fr(CL.GATE, k)])), 'Gegner', Object.fromEntries(['stage1', 'stage2', 'ex', 'mega'].map(k => [k, fr({ stage1: 13, stage2: 30, ex: 42, mega: 67 }, k)])));
}
console.log(fehler ? fehler + ' Fehler' : 'Alles richtig'); process.exit(fehler ? 1 : 0);
