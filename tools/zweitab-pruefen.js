// Prüft: Ein alter, noch offener Tab darf den neueren Spielstand eines anderen Tabs nicht überschreiben.  Aufruf: node tools/zweitab-pruefen.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const G = 'window.__t={get db(){return db},save};\n', TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, s) => { let f = path.join(R, q.url.split('?')[0]); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(b && f.endsWith(path.sep + 'app.js') ? String(b).replace("const API = '", G + "const API = '") : b); }); });
let schlecht = 0; const ok = (n, b, x = '') => { if (!b) schlecht++; console.log((b ? 'ok    ' : 'FEHLER ') + n + (x !== '' ? ' (' + x + ')' : '')); };
(async () => {
  await new Promise(r => srv.listen(0, r)); const U = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block' }); await c.route(u => u.hostname !== 'localhost', r => r.abort());
  const tab = async () => { const g = await c.newPage(); await g.goto(U); await g.waitForFunction(() => window.__t); await g.evaluate(() => document.getElementById('lock').classList.add('off')); return g; };
  const spiel = (g, n) => g.evaluate(n => { __t.db.probe = n; __t.save(); }, n), stand = g => g.evaluate(() => JSON.parse(localStorage['kartenscanner.v1']).probe), alt = g => g.evaluate(() => !!document.getElementById('tabAlt'));
  const A = await tab(); await spiel(A, 50); await spiel(A, 51); ok('ein Tab allein speichert ganz normal', await stand(A) === 51 && !await alt(A));
  const B = await tab(); ok('neuer Tab beginnt mit dem neuesten Stand', await B.evaluate(() => __t.db.probe) === 51); for (const n of [60, 72]) await spiel(B, n); ok('neuer Tab speichert', await stand(B) === 72 && !await alt(B));
  await A.evaluate(() => __t.save()); await new Promise(r => setTimeout(r, 300)); ok('alter Tab überschreibt Stufe 72 nicht', await stand(B) === 72, await stand(B)); ok('alter Tab sagt Bescheid', await alt(A));
  if (await alt(A)) { await Promise.all([A.waitForEvent('load'), A.click('#tabAlt button')]); await A.waitForFunction(() => window.__t); } ok('nach „Neu laden“ ist Stufe 72 da', await A.evaluate(() => __t.db.probe) === 72 && !await alt(A));
  await spiel(A, 73); ok('danach speichert er wieder', await stand(A) === 73);
  // Alter Tab speichert im selben Augenblick wie der neue: Der neuere Stand muss gewinnen
  const bis = async (f, ms = 2500) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await f()) return true; await new Promise(r => setTimeout(r, 40)); } return false; };
  let gut = 0; const N = 8; for (let i = 0; i < N; i++) { const [X, Y] = [await tab(), null]; await spiel(X, 51); const Z = await tab(); await spiel(Z, 72); await X.evaluate(() => __t.save()); await new Promise(r => setTimeout(r, 250)); if (await bis(async () => await stand(Z) === 72 && await alt(X) && !await alt(Z))) gut++; await X.close(); await Z.close(); }
  ok('gleichzeitiges Speichern: der neuere Stand gewinnt', gut === N, gut + ' von ' + N);
  // Eingefrorener Tab wacht mit einem fälligen Speichern auf
  const X = await tab(); await spiel(X, 51); const S = await c.newCDPSession(X); await S.send('Page.enable'); await X.evaluate(() => { setTimeout(() => __t.save(), 200); }); await S.send('Page.setWebLifecycleState', { state: 'frozen' }); const Z = await tab(); await spiel(Z, 72); await new Promise(r => setTimeout(r, 3500)); await S.send('Page.setWebLifecycleState', { state: 'active' }); await new Promise(r => setTimeout(r, 1200));
  ok('aufgewachter Tab überschreibt nichts', await stand(Z) === 72 && await alt(X), await stand(Z));
  await b.close(); srv.close(); console.log(schlecht ? schlecht + ' Fehler' : 'Alles in Ordnung'); process.exit(schlecht ? 1 : 0);
})();
