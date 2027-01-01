// Prüft: Ruhmeshalle zeigt 20 Runs, 20 beendete Runs stehen als Geister bereit, auch wenn laufende dazwischen stehen, und das Handy hebt 20 eigene auf. Dazu Chance je Platz und Pause der Geister.
// Aufruf: node tools/halle-pruefen.js [Bild.png]   (braucht Playwright; Firebase wird nachgebaut, es geht nichts ins Netz)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const GRIFF = 'window.__t={get db(){return db},get netz(){return halleNetz.L},openHalle,nurEigene(an){halleLive={L:[],st:an?"lädt":""}},halleKurz:L=>halleKurz(L),geistRuns:(r,n)=>geistRuns(r,n),clGeister:n=>clGeister(n),kommt:(s,r)=>clGeistKommt(s,r),zeige:t=>halleZeige(t),rein:o=>halleRein(o),nach:s=>halleSkillNach(s),skt:()=>SkilltreeUI._S()};\n';
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", GRIFF + "const API = '") : b); }); });
// 60 Runs, Platz 3, 8 und 15 laufen noch. Run 1 hat einen Skilltree (mit Nummern, die es nicht gibt oder die nicht erreichbar sind), Run 2 ist von früher: nur Energien
const ST = require('../skilltree.js'), baum = ST.build(4711, 1), have = {}, tief = baum.Fire.findIndex(n => n.l === 5); for (let i = 0; i < 24; i++) { const t = ['Fire', 'Fire', 'Water', 'Psychic', 'Grass'][i % 5], o = ST.open(baum, have, t); (have[t] = have[t] || []).push(o[i * 7 % o.length]); }
const HAT = Object.values(have).reduce((a, l) => a + l.length, 0), SKILL = { s: 4711, v: 1, h: { ...have, Metal: [tief, 900], Quatsch: [1] } };
const ITEMS = ['pika', 'toxin', 'share', 'potion', 'cure', 'ball', 'radar', 'power', 'rball', 'helm', 'rainbow', 'bonus', 'pin', 'cross', 'lball'].map((k, i) => ({ b: { k }, n: k === 'ball' || k === 'power' ? 3 : 1 })), EN = [{ b: { k: 'energy', t: 'Fire' }, n: 10 }, { b: { k: 'energy', t: 'Water' }, n: 5 }];
const runs = Array.from({ length: 60 }, (_, i) => ({ id: 'r' + (i + 1), name: 'Run ' + (i + 1), stufe: 300 - i * 4, siege: 299 - i * 4, t: Date.now() - i * 1e6, ende: ![2, 7, 14].includes(i), lang: 'de', team: [{ id: 'x-1', n: 'Probe', lv: 9, hp: 100, dmg: 50, typ: 'Feuer', item: 'x', mv: [] }], boosts: i < 2 ? [...ITEMS, ...EN] : [], ...(i < 6 ? { adel: 5 - i } : {}), ...(i ? {} : { skill: SKILL }) })); // adel: Titel aus dem Kampfschloss
const FB = { 'firebase-app.js': 'export const initializeApp=()=>({});', 'firebase-auth.js': 'export const getAuth=()=>({});export const signInAnonymously=async()=>({user:{uid:"u"}});',
  'firebase-firestore.js': 'const f=()=>({}),A=' + JSON.stringify(runs) + ';export const initializeFirestore=f,getFirestore=f,persistentLocalCache=f,persistentMultipleTabManager=f,doc=f,collection=f,where=f,orderBy=f,limit=n=>({n}),query=(...a)=>({n:a.find(x=>x&&x.n)?.n||99});export const getDoc=async()=>({exists:()=>true}),getDocs=async q=>({docs:A.slice(0,q.n).map(o=>({id:o.id,data:()=>o}))});export const setDoc=async()=>{};' };
let schlecht = 0; const ok = (n, b, x = '') => { if (!b) schlecht++; console.log((b ? 'ok    ' : 'FEHLER ') + n + (x !== '' ? ' (' + x + ')' : '')); };
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } }), g = await c.newPage(), err = []; g.on('pageerror', e => err.push(e.message));
  await c.route(u => u.hostname !== 'localhost', r => { const u = r.request().url(); return /firebasejs/.test(u) ? r.fulfill({ body: FB[u.split('/').pop()], contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.abort(); });
  await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(() => { document.getElementById('lock').classList.add('off'); __t.openHalle(); });
  await g.waitForSelector('#halleList .hRun', { timeout: 20000 });
  const q = await g.evaluate(() => ({ zeilen: document.querySelectorAll('#halleList .hRun').length, text: document.getElementById('halleSub').textContent, geister: __t.geistRuns({ stage: 1 }, 999).map(e => e.id), lineal: __t.clGeister(999).length, cache: JSON.parse(localStorage['kartenscanner.v1.halleAlle']).length }));
  ok('Liste zeigt 20 Runs', q.zeilen === 20, q.zeilen); ok('Text nennt 20', /\b20 besten/.test(q.text), q.text);
  const ad = await g.evaluate(() => ({ L: [...document.querySelectorAll('#halleList .hTop .grow b')].slice(0, 7).map(b => b.textContent), P: [...document.querySelectorAll('#haPod .haSo')].map(b => b.innerText.replace(/\s+/g, ' ')), eng: [...document.querySelectorAll('#haPod .haSo')].filter(b => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).length, rein: [9, -1, 'x', 2.5, null].map(adel => __t.rein({ id: 'a', name: 'b', stufe: 1, adel }).adel ?? '-').join('') }));
  ok('Adelstitel vor dem Namen', ad.L[0] === 'Großherzog Run 1' && ad.L[5] === 'Baron Run 6' && ad.L[6] === 'Run 7' && ad.P.some(t => t.startsWith('Großherzog Run 1')) && !ad.eng && ad.rein === '-----', JSON.stringify(ad)); if (process.argv[2]) await g.screenshot({ path: process.argv[2].replace('.png', '-adel.png') });
  ok('20 Geister stehen bereit', q.geister.length === 20 && !q.geister.some(x => ['r3', 'r8', 'r15'].includes(x)), q.geister.join(' ')); ok('20 Geister auf der Stufenanzeige', q.lineal === 20, q.lineal); ok('Zwischenspeicher reicht bis zum 20. beendeten Run', q.cache === 23, q.cache);
  const k = await g.evaluate(() => __t.halleKurz(Array.from({ length: 40 }, (_, i) => ({ id: 'h' + i, stufe: 90 - i, siege: 1, ende: true }))).length); ok('Handy hebt 20 eigene Runs auf', k === 20, k);
  // Chance je Platz: Math.random festgehalten, der Kampf kommt, wenn der Wurf unter der Chance liegt. Pause: 3 Siege nach dem letzten Geisterkampf
  const p = await g.evaluate(() => {
    const E = __t.netz.filter(e => e.ende), echt = Math.random, wurf = (i, z, x = {}) => { Math.random = () => z; const r = { stage: E[i - 1].stufe, wins: 50, phase: 'fight', team: [], bank: [], ...x }; try { return __t.kommt({ lang: 'de', cardlocke: r }, r); } finally { Math.random = echt; } };
    const kommt = (z, x) => E.map((_, i) => i + 1).filter(i => wurf(i, z, x)).join(' ');
    return { a: kommt(.32), b: kommt(.34), c: kommt(.49), d: kommt(.51), ruhe: [50, 49, 48, 47].map(w => kommt(0, { geistW: w }).split(' ').length), eins: kommt(0, { geistW: 50 }), vor: [1, 2, 3, 4].map(d => __t.geistRuns({ stage: E[4].stufe - d, wins: 50, geistW: 50 }, d).length) };
  });
  const bis = n => Array.from({ length: n }, (_, i) => i + 1).join(' ');
  ok('Plätze 11 bis 20: 33 %', p.a === bis(20) && p.b === bis(10), p.b); ok('Plätze 2 bis 10: 50 %, Platz 1 immer', p.c === bis(10) && p.d === '1', p.d);
  ok('Nach einem Geisterkampf 3 Stufen Pause, nur Platz 1 kommt trotzdem', p.ruhe.join() === '1,1,1,20' && p.eins === '1', p.ruhe.join()); ok('Vorladen beachtet die Pause', p.vor.join() === '0,0,1,1', p.vor.join());
  const l = await g.evaluate(async () => { __t.zeige('lauf'); await new Promise(r => setTimeout(r, 1200)); return document.querySelectorAll('#haWeg [data-weg]').length; }); ok('Laufende Runs: die drei laufenden, keine beendeten', l === 3, l);
  // 7 laufende: alle auf der Treppe, keine Karte ragt heraus oder liegt auf einer anderen. Verteilt, dicht beieinander, alle weit oben oder unten
  for (const br of [390, 360, 320]) {
    await g.setViewportSize({ width: br, height: 844 }); const F = { verteilt: [212, 168, 131, 97, 64, 31, 8, 3], gleich: [50, 50, 50, 50, 50, 50, 50, 50], oben: [300, 299, 298, 297, 296, 295, 294, 2], unten: [300, 7, 6, 5, 4, 3, 2, 1] };
    for (const [n, St] of Object.entries(F)) {
      const w = await g.evaluate(async St => {
        const alt = __t.netz.find(e => e.id === 'r1'); __t.db.halle = St.map((stufe, i) => ({ ...alt, id: 'w' + i, name: ['Maximilian', 'Flo', 'Christoph', 'Henri', 'Jan', 'Annabell', 'Troy', 'Zuviel'][i], stufe, siege: stufe - 1, t: Date.now() - i * 4e6, ende: false })); __t.nurEigene(true); __t.zeige('lauf'); await new Promise(r => setTimeout(r, 700));
        const B = document.getElementById('haWeg').getBoundingClientRect(), K = [...document.querySelectorAll('#haWeg [data-weg]')].map(e => { const a = e.getBoundingClientRect(), b = e.querySelector('.haB').getBoundingClientRect(), t = e.querySelector('.haT').getBoundingClientRect(); return { l: a.left, r: a.right, o: Math.min(a.top, b.top, t.top), u: Math.max(a.bottom, b.bottom, t.bottom) }; });
        return { n: K.length, raus: K.filter(k => k.o < B.top - 1 || k.u > B.bottom + 1 || k.l < 0 || k.r > innerWidth).length, drauf: K.filter((a, i) => K.some((b, j) => j > i && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u)).length, text: document.getElementById('halleSub').textContent };
      }, St);
      ok('Laufende Runs, ' + br + ' px, ' + n + ': 7 Karten passen', w.n === 7 && !w.raus && !w.drauf && /\b7 besten/.test(w.text), JSON.stringify(w)); if (process.argv[3]) await g.screenshot({ path: process.argv[3] + '-' + br + '-' + n + '.png' });
    }
  }
  await g.setViewportSize({ width: 390, height: 844 }); await g.evaluate(() => { __t.db.halle = []; __t.nurEigene(false); });
  // Skilltree ansehen
  await g.evaluate(() => __t.zeige('alle')); await g.waitForTimeout(500); const auf = i => g.click('#halleList [data-run="r' + i + '"]');
  await auf(2); ok('Alter Run: kein Knopf, dafür Hinweis und Energien', await g.evaluate(() => !document.querySelector('.hSkt') && !!document.querySelector('.hSktN') && document.querySelectorAll('.hBoR button').length) === ITEMS.length + EN.length);
  await auf(1); const it = await g.evaluate(() => ({ n: document.querySelectorAll('.hBoR button').length, h: document.querySelector('.hBo').offsetHeight })); ok('Traineritems als Symbole, Energien stehen im Skilltree', it.n === ITEMS.length && it.h < 230, it.n + ' Items, ' + it.h + ' px hoch');
  await g.click('.hBoR [data-ti="5"]'); const tx = await g.textContent('.hBo p'); ok('Antippen erklärt das Item', /^Pokéball ×3 Du hast/.test(tx), tx);
  await g.click('.hSkt'); await g.waitForTimeout(1200);
  const s1 = await g.evaluate(() => { const S = __t.skt(), h = S.st.have; return { b: document.querySelector('#haSkt .stT b').textContent, u: document.querySelector('#haSkt .stT small').textContent, n: Object.values(h).reduce((a, l) => a + l.length, 0), m: !!h.Metal, go: document.querySelectorAll('#haSkt .stGo,#haSkt .stNo').length }; });
  ok('Fenster zeigt den Skilltree der Person', s1.b === 'Skilltree von Run 1' && s1.n === HAT && s1.u === HAT + ' Skills freigeschaltet', s1.b + ', ' + s1.u); ok('Nicht erreichbare Skills fallen weg', !s1.m);
  const s2 = await g.evaluate(have => { const t = 'Fire', offen = Skilltree.open(__t.skt().st.tree, have, t)[0], L = []; for (const i of [have[t][1], offen]) { SkilltreeUI.waehle(t, i); L.push(document.querySelector('#haSkt .stK').textContent); } return { L, go: document.querySelectorAll('#haSkt .stGo,#haSkt .stNo').length }; }, have);
  ok('Skill antippen: nur ansehen, kein Freischalten', !s2.go && /Freigeschaltet/.test(s2.L[0]) && /Nicht freigeschaltet/.test(s2.L[1]), s2.L.join(' | '));
  await g.click('#haSkt .stX'); ok('Schließen führt zurück in die Ruhmeshalle', await g.evaluate(() => document.getElementById('haSkt').hidden && document.getElementById('halle').classList.contains('on') && document.activeElement.classList.contains('hSkt')));
  const na = await g.evaluate(S => { const alt = { id: 'alt', name: 'A', stufe: 5, siege: 4, ende: true, t: 77, team: [], bank: [] }; __t.db.halle = [alt]; __t.nach({ cardlocke: { halle: 'alt', skill: { ...S, f: {} } } }); const r = { t: alt.t, neu: !!alt.neu, s: alt.skill?.s }; __t.db.halle = []; return r; }, { s: 4711, v: 1, h: have }); ok('Beendeter Run von früher: Skilltree wird nachgetragen, Zeit bleibt', na.t === 77 && na.neu && na.s === 4711);
  ok('Kaputte Daten stören nicht', await g.evaluate(() => [5, 'x', {}, { h: 3 }, { s: 'a', h: { Fire: 'abc', Water: [null, {}, -4, 1e9] } }].every(skill => __t.rein({ id: 'a', name: 'b', stufe: 1, skill }))));
  if (process.argv[2]) { await g.evaluate(() => __t.zeige('alle')); await g.waitForTimeout(800); await g.screenshot({ path: process.argv[2], fullPage: true }); }
  ok('keine Fehler auf der Seite', !err.length, err.join(' | ')); await b.close(); srv.close(); console.log(schlecht ? schlecht + ' Fehler' : 'Alles in Ordnung'); process.exit(schlecht ? 1 : 0);
})();
