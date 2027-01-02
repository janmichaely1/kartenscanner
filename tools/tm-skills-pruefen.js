// Prüft, welche Skills bei einer TM als wirkend gezeigt werden (skillAuf in cardlocke.js, trifft in skills.js): node tools/tm-skills-pruefen.js [Bildordner]
// Mit Bildordner entstehen Bilder aus dem Spiel, das braucht Playwright und das Netz (Karten von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), SK = require('../skills.js'), ST = require('../skilltree.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const alle = [...['ATTACKS', 'VAR'].flatMap(q => Object.entries(B[q]).flatMap(([k, L]) => L.map((d, i) => ({ k, tier: i + 1, ...d })))), ...Object.values(B.SIG)], A = n => { const d = alle.find(d => d.n === n); assert(d, n); return { ...d, tm: true }; };
const lauf = (h, s = 7) => ({ ...CL.newRun('normal'), start: null, stage: 50, wins: 49, team: [{ id: 'a', level: 30 }], skill: { s, v: 1, h, f: {} } });
// Run mit genau diesen Skills: [Zweig, Skill]
const mit = (...L) => { const T = ST.build(7, 1), h = {}; for (const [t, k] of L) { const i = T[t].findIndex((n, i) => n.s === k && !(h[t] || []).includes(i)); assert(i >= 0, t + k); (h[t] = h[t] || []).push(i); } return lauf(h); };
const ist = (r, n, soll, c) => { const G = CL.skillAuf(r, A(n), c), s = G.map(g => g.T.join('+') + ': ' + [...g.L.map(x => x[0]), g.std].filter(Boolean).join(' ')).join(' | '); assert.equal(s, soll, n); return G; };
const E = mit(['Lightning', 'S1'], ['Lightning', 'S1'], ['Lightning', 'E1'], ['Lightning', 'E2'], ['Lightning', 'E4'], ['Lightning', 'E5'], ['Lightning', 'Ec'], ['Fighting', 'K1'], ['Fire', 'F3'], ['Fire', 'S1']);
ist(E, 'Funke', 'Lightning: E1 E2 E4 +10 % Schaden'); ist(E, 'Gewittersturm', 'Lightning: E1 E2 Ec E4 +10 % Schaden | Fire: F3'); ist(E, 'Kraftschlag', 'Fighting: K1'); ist(E, 'Feuerschlag', 'Fire: +5 % Schaden | Fighting: K1');
ist(E, 'Funke', 'Lightning: E1 E2 E4 +10 % Schaden', { type: 'Lightning' }); assert.deepEqual(CL.skillAuf(E, A("Funke"), { type: "Water" }), []);
// Eigene Chance der Attacke (Glut 50 %) steht richtig im Text
{ const G = CL.skillAuf(mit(['Fire', 'F1']), A('Glut')); assert.equal(G[0].L[0][1], 'Verbrennt zu 67 statt 50 %'); }
// Mutation: gilt für Träger beider Typen
{ let n = 0; for (let s = 1; s < 400 && n < 5; s++) { const T = ST.build(s, 1); for (const t of ST.TYPES) T[t].forEach((x, i) => { if (!x.q || !SK.LIST[x.s].at) return; const d = alle.find(d => d.n === SK.LIST[x.s].at.split(',')[0]), G = CL.skillAuf(lauf({ [t]: [i] }, s), d); assert(G.some(g => g.T.length === 2 && g.T.includes(t) && g.T.includes(x.q[0]) && g.L.some(l => l[0] === x.s)), t + x.s + JSON.stringify(G)); n++; }); } assert(n >= 5); }
// Jeder Skill, der eine bestimmte Attacke nennt, wirkt auf sie. Jeder Skill wirkt auf irgendeine Attacke oder steht hier als Skill für das Pokémon selbst
const SELBST = new Set('F5 F8 W3 W5 P3 P5 P8 E3 E5 E8 Y3 Y8 K5 K6 Ke Kf D3 D7 D9 M1 M2 M3 M5 M8 M9 Me R2 R6 C2 C4 C6 A5 A7 A8'.split(' ')), Z = {};
for (const [k, o] of Object.entries(SK.LIST)) { const L = alle.filter(d => { const eigen = B.sameType(B.TYPE_KEY[o.t], d.k); return SK.trifft(k, d, B.describe({ ...d, ...(eigen || d.typeP === 1 ? {} : { typeP: 0 }) }).join('\n'), eigen, {}) > 1; }); Z[k] = L.map(d => d.n);
  if (o.at) for (const n of o.at.split(', ')) assert(Z[k].includes(n), k + ' wirkt auf ' + n); const jede = SK.trifft(k, A('Glut'), '', true, {}) === 1; assert.equal(!L.length && !jede, SELBST.has(k), k + ' ' + o.d); if (process.argv[2] === 'liste') console.log(k, o.d, '=>', jede ? 'jede' : Z[k].join(', ')); }
console.log('ok    Regeln');
if (!process.argv[2] || process.argv[2] === 'liste') process.exit(0);
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={hr:halleRein,get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), err = [], S = 'sv03.5-', M = (n, moves = [null]) => ({ id: S + n, level: 30, moves, kos: 0 });
  const zug = d => { for (const q of ['ATTACKS', 'VAR']) for (const [k, L] of Object.entries(B[q])) { const i = L.findIndex(x => x.n === d); if (i >= 0) return { k, tier: i + 1, ...(q === 'VAR' ? { v: 1 } : {}) }; } }, W = zug('Gewittersturm');
  const viel = mit(['Lightning', 'S1'], ['Lightning', 'S1'], ['Lightning', 'S2'], ['Lightning', 'E1'], ['Lightning', 'E2'], ['Lightning', 'E4'], ['Lightning', 'Ec'], ['Fire', 'F3'], ['Fighting', 'K1'], ['Darkness', 'D8'], ['Water', 'W2']).skill, team = [M('025', [null, zug('Funke')]), M('006'), M('009'), M('143'), M('133')];
  const lad = { team, bank: [], event: null, auf: { z: 99 }, boosts: [], stage: 42, wins: 41, trainer: 'erika', mode: 'nuzlocke' };
  const L = [['wahl', { ...lad, phase: 'boost', boost: { offer: [{ k: 'tm', move: W }, { k: 'share' }], next: 'pick' } }], ['wahl-zwei-tm', { ...lad, phase: 'boost', boost: { offer: [{ k: 'tm', move: W }, { k: 'tm', move: zug('Kraftschlag') }], next: 'pick' } }],
    ['lernen', { ...lad, phase: 'boost', boost: { tm: W, offer: [], next: 'pick' } }], ['lernen-klein', { ...lad, phase: 'boost', boost: { tm: W, offer: [], next: 'pick' } }, 360, 640], ['lernen-quer', { ...lad, phase: 'boost', boost: { tm: W, offer: [], next: 'pick' } }, 844, 390]];
  for (const [n, x, w = 390, h = 844] of L) {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, deviceScaleFactor: 2 }), g = await c.newPage(); g.setDefaultTimeout(20000); g.on('pageerror', e => err.push(n + ': ' + e.message)); const bild = m => g.screenshot({ path: path.join(process.argv[2], m + '.png') });
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, { ...CL.newRun('nuzlocke'), start: null, skill: viel, ...x });
    await g.waitForSelector('#clPop .tmSk'); await g.waitForTimeout(2500); await bild(n);
    const t = await g.innerText('#clPop'); assert(/Trägt sie ein Elektro-Pokémon/.test(t), t);
    if (n.startsWith('lernen')) { await g.locator('.tmSk summary').click(); await g.waitForTimeout(300); await bild(n + '-alle'); const o = await g.evaluate(() => { const h = document.querySelector('.tmHead h3'), e = [...document.querySelectorAll('.tmSk .tmP')].pop(), f = x => { x.scrollIntoView({ block: 'center' }); const q = x.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight; }; return [f(e), f(h)]; }); assert.deepEqual(o, [true, true], n + ': alles erreichbar'); }
    if (n === 'lernen') { await g.locator('[data-tmlearn="0"]').click(); await g.waitForTimeout(800); await bild('ersetzen'); assert(/Bei Pikachu/.test(await g.innerText('#clPop'))); await g.locator('[data-tmrepl]').last().click(); await g.waitForTimeout(800); await bild('vergleich'); assert(/Skills/i.test(await g.innerText('#clPop .mvV'))); }
    await c.close(); console.log('Bild  ' + n);
  }
  await b.close(); srv.close(); assert.deepEqual(err, []); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
