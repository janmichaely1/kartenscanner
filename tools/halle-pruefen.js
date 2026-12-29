// Prüft: Ruhmeshalle zeigt 15 Runs, 15 beendete Runs stehen als Geister bereit, auch wenn laufende dazwischen stehen, und das Handy hebt 15 eigene auf.
// Aufruf: node tools/halle-pruefen.js [Bild.png]   (braucht Playwright; Firebase wird nachgebaut, es geht nichts ins Netz)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const GRIFF = 'window.__t={get db(){return db},get netz(){return halleNetz.L},openHalle,halleKurz:L=>halleKurz(L),geistRuns:(r,n)=>geistRuns(r,n),clGeister:n=>clGeister(n),zeige:t=>halleZeige(t)};\n';
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", GRIFF + "const API = '") : b); }); });
// 60 Runs, Platz 3, 8 und 15 laufen noch
const runs = Array.from({ length: 60 }, (_, i) => ({ id: 'r' + (i + 1), name: 'Run ' + (i + 1), stufe: 300 - i * 4, siege: 299 - i * 4, t: Date.now() - i * 1e6, ende: ![2, 7, 14].includes(i), lang: 'de', team: [{ id: 'x-1', n: 'Probe', lv: 9, hp: 100, dmg: 50 }] }));
const FB = { 'firebase-app.js': 'export const initializeApp=()=>({});', 'firebase-auth.js': 'export const getAuth=()=>({});export const signInAnonymously=async()=>({user:{uid:"u"}});',
  'firebase-firestore.js': 'const f=()=>({}),A=' + JSON.stringify(runs) + ';export const initializeFirestore=f,getFirestore=f,persistentLocalCache=f,persistentMultipleTabManager=f,doc=f,collection=f,where=f,orderBy=f,limit=n=>({n}),query=(...a)=>({n:a.find(x=>x&&x.n)?.n||99});export const getDoc=async()=>({exists:()=>true}),getDocs=async q=>({docs:A.slice(0,q.n).map(o=>({id:o.id,data:()=>o}))});export const setDoc=async()=>{};' };
let schlecht = 0; const ok = (n, b, x = '') => { if (!b) schlecht++; console.log((b ? 'ok    ' : 'FEHLER ') + n + (x !== '' ? ' (' + x + ')' : '')); };
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } }), g = await c.newPage(), err = []; g.on('pageerror', e => err.push(e.message));
  await c.route(u => u.hostname !== 'localhost', r => { const u = r.request().url(); return /firebasejs/.test(u) ? r.fulfill({ body: FB[u.split('/').pop()], contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.abort(); });
  await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(() => { document.getElementById('lock').classList.add('off'); __t.openHalle(); });
  await g.waitForSelector('#halleList .hRun', { timeout: 20000 });
  const q = await g.evaluate(() => ({ zeilen: document.querySelectorAll('#halleList .hRun').length, text: document.getElementById('halleSub').textContent, geister: __t.geistRuns({ stage: 1 }, 999).map(e => e.id), lineal: __t.clGeister(999).length, cache: JSON.parse(localStorage['kartenscanner.v1.halleAlle']).length }));
  ok('Liste zeigt 15 Runs', q.zeilen === 15, q.zeilen); ok('Text nennt 15', /\b15 besten/.test(q.text), q.text);
  ok('15 Geister stehen bereit', q.geister.length === 15 && !q.geister.some(x => ['r3', 'r8', 'r15'].includes(x)), q.geister.join(' ')); ok('15 Geister auf der Stufenanzeige', q.lineal === 15, q.lineal); ok('Zwischenspeicher reicht bis zum 15. beendeten Run', q.cache === 18, q.cache);
  const k = await g.evaluate(() => __t.halleKurz(Array.from({ length: 40 }, (_, i) => ({ id: 'h' + i, stufe: 90 - i, siege: 1, ende: true }))).length); ok('Handy hebt 15 eigene Runs auf', k === 15, k);
  const l = await g.evaluate(async () => { __t.zeige('lauf'); await new Promise(r => setTimeout(r, 1200)); return document.querySelectorAll('#haWeg [data-weg]').length; }); ok('Laufende Runs: die drei laufenden, keine beendeten', l === 3, l);
  if (process.argv[2]) { await g.evaluate(() => __t.zeige('alle')); await g.waitForTimeout(800); await g.screenshot({ path: process.argv[2], fullPage: true }); }
  ok('keine Fehler auf der Seite', !err.length, err.join(' | ')); await b.close(); srv.close(); console.log(schlecht ? schlecht + ' Fehler' : 'Alles in Ordnung'); process.exit(schlecht ? 1 : 0);
})();
