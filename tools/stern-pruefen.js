// Prüft die Sterne in Hoenn: Regeln (Chance, Zähler, Jirachi mit 80 % schillernd und 20 % Animatic, Wunsch), danach im Browser fallen lassen, antippen, Jirachi mitnehmen (Playwright, Netz).
// node tools/stern-pruefen.js [Bildordner]   (NUR=regeln: ohne Browser, KI=1: die KI spielt, GR=844x390: andere Größe)
const CL = require('../cardlocke.js'), ST = require('../skilltree.js'), assert = require('assert');
const M = (id, x) => ({ id, level: 5, moves: [null], kos: 0, ...x }), S = 'sv03.5-', P = { a: { id: 'a', name: 'A', type: 'Fire' }, b: { id: 'b', name: 'B', type: 'Water' } };
const lauf = x => ({ ...CL.newRun('normal'), start: null, stage: 210, wins: 209, phase: 'fight', region: CL.STERN_AB, team: [M('a'), M('b')], bank: [M('c')], ...x }), kopie = r => JSON.parse(JSON.stringify(r));
for (const region of [undefined, 1, 2, 4, 5]) { const r = lauf({ region }); assert(!CL.sternAn(r), 'nur in Hoenn'); for (let i = 0; i < 2000; i++) assert(!CL.sternWurf(r, Math.random)); }
{ let n = 0; const r = lauf(); assert(CL.sternAn(r)); for (let i = 0; i < 40000; i++) n += CL.sternWurf(r, Math.random); assert(Math.abs(n / 40000 - CL.STERN_RATE) < 0.012);
  let K = 0; for (let i = 0; i < 4000; i++) { const q = { region: CL.STERN_AB }; while (!CL.sternVoll(q)) { K++; if (CL.sternWurf(q, Math.random)) CL.sternPlus(q); } } console.log('Kämpfe bis ' + CL.STERN_N + ' Sterne im Schnitt: ' + (K / 4000).toFixed(1)); }
{ const r = lauf(); for (let i = 0; i < CL.STERN_N; i++) assert(CL.sternPlus(r)); assert(!CL.sternPlus(r) && !CL.sternWurf(r, () => 0), 'voll: keine weiteren'); // nach einer Niederlage
  const v = kopie(r); assert.equal(CL.afterLoss(v, Math.random), 'fallback'); assert.equal(v.event.type, 'jirachi'); assert.equal(v.phase, 'event'); assert.equal(CL.sterneN(v), 0, 'zählt von vorn');
  const w = kopie(r); w.event = { type: 'shop' }; w.phase = 'event'; CL.endEvent(w); assert.equal(w.event.type, 'jirachi', 'wartet auf ein anderes Event'); assert(!CL.sternVoll(w)); }
const da = (rnd, x) => { const r = lauf({ event: { type: 'jirachi' }, phase: 'event', ...x }); assert(CL.jirachiDa(r, rnd, P)); assert(!CL.jirachiDa(r, rnd, P), 'steht fest'); return r; };
{ let sh = 0, an = 0; for (let i = 0; i < 6000; i++) { const o = da(ST.rng(i)).event.leg; assert(!!o.shiny !== !!o.ani, 'immer genau eins von beiden'); if (o.shiny) sh++; else { an++; assert(o.mv, 'Animatic hat eine zweite Attacke'); } } assert(Math.abs(sh / 6000 - 0.8) < 0.02); console.log('schillernd ' + (sh / 60).toFixed(1) + ' %, Animatic ' + (an / 60).toFixed(1) + ' %'); }
{ const r = da(Math.random); CL.jirachiDa(r, Math.random, P); assert.equal(CL.takeLegend(r), 'add'); assert.equal(r.team[2].id, '30th-155'); assert(r.team[2].shiny || r.team[2].animatic); assert(r.gast['30th-155']); assert(!r.event && r.phase === 'fight');
  const z = da(Math.random, { team: r.team }); assert.notEqual(z.event.leg.id, '30th-155', 'beim nächsten Mal ein anderes'); }
{ // Wunsch (JI_WUNSCH, noch aus)
  const mit = () => { const r = da(Math.random); assert(!r.event.w); r.event.w = { items: ['claw', 'scope', 'dice'], t: 'Fire' }; return r; }, summe = r => Object.values(CL.skillOf(r).f).reduce((x, y) => x + y, 0);
  { const r = mit(); assert.equal(CL.takeLegend(r), null, 'erst der Wunsch'); assert(!CL.jiLevel(r, 0)); CL.jiWunsch(r, 'it'); CL.jiWunsch(r, ''); CL.jiWunsch(r, 'lv'); assert(CL.jiLevel(r, 1)); assert.equal(r.team[1].level, 8); assert.equal(CL.takeLegend(r), 'add'); }
  { const r = mit(); CL.jiWunsch(r, 'it'); assert(CL.jiItem(r, 'scope')); assert.equal(r.event.type, 'shop'); CL.endEvent(r); assert.equal(r.event.type, 'jirachi'); assert.equal(CL.takeLegend(r), 'add'); }
  { const r = mit(), v = summe(r); assert(CL.jiWunsch(r, 'en')); assert.equal(summe(r), v + 1); CL.endEvent(r); assert.equal(r.event.type, 'jirachi'); assert.equal(CL.takeLegend(r), 'add'); }
}
console.log('Regeln: alles richtig'); if (process.env.NUR === 'regeln') process.exit(0);
const http = require('http'), fs = require('fs'), path = require('path'), R0 = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R0, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(), [vw, vh] = (process.env.GR || '390x844').split('x').map(Number), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: vw, height: vh }, deviceScaleFactor: 2, hasTouch: true }), g = await c.newPage(), err = []; g.setDefaultTimeout(30000); g.on('pageerror', e => err.push(e.message));
  await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  await g.evaluate(() => { Cardlocke.rollLearn = () => 0; Cardlocke.sternWurf = r => r.region === 3 && !Cardlocke.sternVoll(r); }); // in jedem Kampf ein Stern
  const foto = async (n, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, ev = () => g.evaluate(() => { const r = __cl.cur.cardlocke; return { e: r.event, ph: r.phase, n: r.sterne || 0, team: r.team, bank: r.bank }; });
  const los = r => g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, kopie(r));
  const auf = n => ({ z: 99, ...(n > 0 ? { a: { k: 'klein', n: 12, p: 3 } } : {}), ...(n > 1 ? { b: { k: 'klein', n: 30, p: 8 } } : {}) });
  const run = x => lauf({ auf: auf(0), arena: 'classic', team: [M(S + '003', { level: 60 }), M(S + '006', { level: 52 }), M(S + '009', { level: 45 }), M(S + '025', { level: 44 })], bank: [M(S + '143', { level: 38 })], ...x });
  const liegt = da => g.waitForFunction(da => document.getElementById('clStern').hidden !== da, da);
  const kampf = async x => { await los(run(x)); await g.waitForSelector('#clGo', { timeout: 90000 }); await g.click('#clGo'); await liegt(true); await g.waitForTimeout(1300); };
  const frei = () => g.evaluate(() => { const q = i => document.getElementById(i).getBoundingClientRect(), a = q('clSt'), z = document.querySelector('#clStern .snB').getBoundingClientRect(), t = (a, b) => b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    return { zaehler: ['clTrainer', 'clDmgP', 'clDmgE', 'clAuf', 'clAuf2'].filter(i => t(a, q(i))), stern: ['clTrainer', 'clDmgP', 'clDmgE', 'clAuf', 'clAuf2', 'clSt', 'clBot', 'clEye', 'kiBtn', 'clCompass'].filter(i => t(z, q(i))), drin: a.right <= innerWidth && z.left >= 0 && z.right <= innerWidth && z.top >= 0 && z.bottom <= innerHeight }; });
  if (process.env.KI) { await los(run({ sterne: 16 })); await g.waitForSelector('#clGo', { timeout: 90000 }); await g.evaluate(() => KI.start()); await g.waitForFunction(() => __cl.cur.cardlocke.event?.type === 'jirachi', null, { timeout: 240000 }); await g.waitForFunction(() => { const r = __cl.cur.cardlocke; return [...r.team, ...(r.bank || [])].some(m => m.id === '30th-155'); }, null, { timeout: 90000 }); await foto('ki', 1500); }
  else {
    for (const n of [0, 1, 2]) { await kampf({ sterne: 4, auf: auf(n) }); assert.equal(await g.innerText('#clSt b'), '4/17'); const f = await frei(); assert.deepEqual(f, { zaehler: [], stern: [], drin: true }, JSON.stringify(f)); await foto('1-stern-' + n); }
    const tipp = async () => { const q = await g.evaluate(() => { const r = document.querySelector('#clStern .snB').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await g.touchscreen.tap(...q); };
    await tipp(); await foto('2-flug', 260); await g.waitForFunction(() => document.querySelector('#clSt b').textContent === '5/17'); assert.equal((await ev()).n, 5); await g.waitForTimeout(500); assert(await g.isHidden('#clSheet'), 'der Tipp öffnet nichts darunter'); await liegt(false); assert.equal(await g.locator('.clSnF').count(), 0); await foto('3-gezaehlt');
    await g.click('#clSt'); await foto('4-erklaerung', 500); await g.keyboard.press('Escape');
    await kampf({ sterne: 3 }); await liegt(false); assert.equal((await ev()).n, 3, 'verpasst');
    await kampf({ sterne: 16 }); await tipp(); await g.waitForFunction(() => document.querySelector('#clSt b').textContent === '17/17'); await foto('5-voll', 300);
    await g.evaluate(() => { window.__cl.arena.speed = 2; }); await g.waitForFunction(() => __cl.cur.cardlocke.phase !== 'fight' || __cl.cur.cardlocke.event, null, { timeout: 90000 });
    for (const [n, x] of [['6-schillernd', { shiny: true }], ['7-animatic', { ani: true, mv: 1 }]]) { // Jirachi zeigen und mitnehmen
      await los(run({ sterne: 0, region: 3, phase: 'event', event: { type: 'jirachi' } })); await g.waitForSelector('#clPop [data-ev="jirachi"] [data-pick]', { timeout: 90000 }); await g.evaluate(x => { const o = __cl.cur.cardlocke.event.leg; if (x.shiny) { delete o.ani; delete o.mv; o.shiny = true; } else { o.shiny = false; o.ani = true; o.mv = o.mv || Cardlocke.animaticMove(__cl.clPoolMap(__cl.cur)[o.id], Math.random, __cl.cur.cardlocke); } __cl.render(); }, x);
      await foto(n, 2500); if (x.shiny) { await g.click('#clLegInfo'); await foto('8-werte', 900); await g.keyboard.press('Escape'); } await g.click('[data-pick="0"]'); await g.waitForFunction(() => __cl.cur.cardlocke.team.some(m => m.id === '30th-155')); const m = (await ev()).team.find(m => m.id === '30th-155'); assert(x.shiny ? m.shiny : m.animatic); await foto(n + '-team', 900); }
    await g.click('#clGo'); await foto('9-jirachi-kaempft', 5000); // auch der Kampf mit der mitgelieferten Karte läuft
    await los(run({ region: 1 })); await g.waitForSelector('#clGo'); assert(await g.isHidden('#clSt'), 'außerhalb von Hoenn kein Zähler');
    await g.emulateMedia({ reducedMotion: 'reduce' }); await kampf({ sterne: 1 }); await tipp(); await g.waitForFunction(() => document.querySelector('#clSt b').textContent === '2/17');
  }
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Sterne: alles in Ordnung'); process.exit(0);
})().catch(e => { console.error(e.stack.slice(0, 1500)); process.exit(1); });
