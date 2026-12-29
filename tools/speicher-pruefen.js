// Prüft: Voller Browserspeicher darf keinen Spielstand kosten (save, savePool), und das Gesamtranking lädt nach einem Netz-Stocker ohne Neustart der App.
// Aufruf: node tools/speicher-pruefen.js   (braucht Playwright; Firebase wird nachgebaut, es geht nichts ins Netz)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
// app.js liegt in einem Block: für die Prüfung die nötigen Teile nach außen geben
const GRIFF = '\nwindow.__t={get db(){return db},save,savePool,openHalle,setPool:p=>{clPool=p}};';
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", GRIFF.trim() + "\nconst API = '") : b); }); });
const FB = { 'firebase-app.js': 'export const initializeApp=()=>({});', 'firebase-auth.js': 'export const getAuth=()=>({});export const signInAnonymously=async()=>({user:{uid:"u"}});',
  'firebase-firestore.js': 'const f=()=>({});export const initializeFirestore=f,getFirestore=f,persistentLocalCache=f,persistentMultipleTabManager=f,doc=f,collection=f,query=f,where=f,orderBy=f,limit=f;export const getDoc=async()=>({exists:()=>true}),getDocs=async()=>({docs:[{id:"r1",data:()=>({name:"Probe",stufe:7,ende:true,team:[]})}]});export const setDoc=async()=>{};' };
let schlecht = 0; const ok = (n, b, x = '') => { if (!b) schlecht++; console.log((b ? 'ok    ' : 'FEHLER ') + n + (x ? ' (' + x + ')' : '')); };
(async () => {
  await new Promise(r => srv.listen(0, r)); const U = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block' }); let stockt = false;
  await c.route(u => u.hostname !== 'localhost', r => { const n = r.request().url().split('/').pop(); if (!/firebasejs/.test(r.request().url())) return r.abort(); if (stockt && n === 'firebase-auth.js') return; return r.fulfill({ body: FB[n], contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*', 'cache-control': 'max-age=9999' } }); });
  const g = await c.newPage(), auf = async () => { await g.goto(U); await g.waitForFunction(() => window.__t); await g.evaluate(() => document.getElementById('lock').classList.add('off')); await g.waitForTimeout(300); }; await auf();
  // 1. Alter Zustand: Kartenspeicher randvoll, Spielstand auf Stufe 50. Danach wächst der Spielstand
  const v = await g.evaluate(() => { const K = 'kartenscanner.v1', P = { de: {} }; let n = 0; localStorage.setItem(K, JSON.stringify({ sessions: [], probe: 50 }));
    for (;;) { for (let i = 0; i < 400; i++) P.de['c-' + n++] = { n: 'x'.repeat(260) }; try { localStorage.setItem(K + '.pool', JSON.stringify(P)); } catch (e) { break; } }
    __t.setPool(P); __t.db.probe = 70; __t.db.voll = 'k'.repeat(2e5); __t.save(); return { n, stand: JSON.parse(localStorage[K]).probe, warn: !!document.getElementById('saveWarn') }; });
  ok('Spielstand wird trotz vollem Kartenspeicher gesichert', v.stand === 70, 'Stufe ' + v.stand + ', ' + v.n + ' Karten'); ok('keine Warnung, wenn es geklappt hat', !v.warn);
  await g.waitForTimeout(1500);
  const w = await g.evaluate(() => { const K = 'kartenscanner.v1'; let frei = true; try { localStorage.setItem(K + '.t', 'x'.repeat(25e4)); } catch (e) { frei = false; } localStorage.removeItem(K + '.t'); return { frei, karten: Object.keys(JSON.parse(localStorage[K + '.pool'] || '{"de":{}}').de).length, probe: K + '.probe' in localStorage }; });
  ok('Platz für den Spielstand bleibt frei', w.frei && !w.probe); ok('der größte Teil der Karten bleibt gespeichert', w.karten > v.n * .6, w.karten + ' von ' + v.n);
  await auf(); ok('nach dem Neuladen ist der neue Stand da', await g.evaluate(() => __t.db.probe) === 70);
  // 2. Gar kein Platz mehr: deutliche Warnung, die nach erfolgreichem Speichern verschwindet
  const z = await g.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('voll', 'QuotaExceededError'); }; __t.save(); const an = !!document.getElementById('saveWarn'); Storage.prototype.setItem = o; __t.save(); return { an, aus: !document.getElementById('saveWarn') }; });
  ok('Warnung, wenn nichts mehr geht', z.an); ok('Warnung verschwindet wieder', z.aus);
  // 3. Netz stockt beim ersten Laden des Rankings, danach „Nochmal versuchen“
  stockt = true; await g.evaluate(() => __t.openHalle()); await g.waitForSelector('#halleInfo [data-neu]', { timeout: 20000 }); ok('Stocker wird gemeldet', true, await g.textContent('#halleInfo p'));
  stockt = false; await g.waitForTimeout(1200); await g.click('#halleInfo [data-neu]'); const da = await g.waitForSelector('#halleList .hRun', { timeout: 20000 }).then(() => true, () => false); ok('„Nochmal versuchen“ lädt die Liste ohne Neustart', da);
  await b.close(); srv.close(); console.log(schlecht ? schlecht + ' Fehler' : 'Alles in Ordnung'); process.exit(schlecht ? 1 : 0);
})();
