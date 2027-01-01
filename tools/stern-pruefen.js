// Prüft die Sterne in Hoenn: Regeln (Chance, Zähler, Jirachi mit 80 % schillernd und 20 % Animatic, sechs Wünsche, Schutz), danach im Browser fallen lassen, antippen, Jirachi mitnehmen (Playwright, Netz).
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
{ const r = da(Math.random); r.event.wz = true; assert.equal(CL.takeLegend(r), 'add'); assert.equal(r.team[2].id, '30th-155'); assert(r.team[2].shiny || r.team[2].animatic); assert(r.gast['30th-155']); assert(!r.event && r.phase === 'fight');
  const z = da(Math.random, { team: r.team }); assert.notEqual(z.event.leg.id, '30th-155', 'beim nächsten Mal ein anderes'); }
{ // die sechs Wünsche: Der Zufall entscheidet
  const summe = r => Object.values(CL.skillOf(r).f).reduce((x, y) => x + y, 0), skn = r => CL.skillN(r), zahl = {}, N = 3000;
  for (let i = 0; i < N; i++) { const rnd = ST.rng(i * 7 + 1), r = da(rnd, { mode: 'nuzlocke', skill: { s: i, v: 1, h: {}, f: {} } }), e = r.event, v = kopie(r), n0 = skn(r); assert.equal(CL.takeLegend(r), null, 'erst der Wunsch'); assert(!CL.jiItem(r, 'claw') && !CL.jiEnergie(r, 0, rnd, P));
    assert(CL.jiWunsch(r, rnd, P)); assert(!CL.jiWunsch(r, rnd, P), 'nur einer'); const w = e.w, m = r.team.find(m => m.id === w.id), alt = v.team.find(m => m.id === w.id); zahl[w.k] = (zahl[w.k] || 0) + 1;
    if (w.k === 'glanz') assert(m.shiny && !alt.shiny); if (w.k === 'kraft') assert.equal(m.level, alt.level + 5); if (w.k === 'schutz') assert(m.schutz); if (w.k === 'wissen') { assert.equal(w.sk.length, 3); assert(skn(r) >= n0 + 3); }
    if (w.k === 'schatz') { assert.equal(new Set(w.items).size, 3); CL.endEvent(r); assert(!e.wz, 'erst wählen'); assert(CL.jiItem(r, w.items[1])); assert.equal(r.event.pick, w.items[1]); }
    if (w.k === 'fluss') { for (const n of [1, 2]) { assert(w.L.length === 2 && w.L[0] !== w.L[1]); const t = w.L[n - 1]; assert(CL.jiEnergie(r, n - 1, rnd, P)); assert.equal(w.hab[n - 1], t); assert.equal(summe(r), n); } assert(!CL.jiEnergie(r, 0, rnd, P)); }
    CL.endEvent(r); assert.equal(r.event, e); assert(e.wz); assert.equal(CL.takeLegend(r), 'add'); }
  for (const k of ['glanz', 'kraft', 'wissen', 'schatz', 'schutz', 'fluss']) assert(Math.abs(zahl[k] / N - 1 / 6) < 0.03, k); console.log('Wünsche', JSON.stringify(zahl));
  assert(!CL.jiKann(da(Math.random), P).includes('schutz'), 'im normalen Modus stirbt niemand'); assert(!CL.jiKann(da(Math.random, { team: [M('a', { shiny: true })] }), P).includes('glanz'));
  const nz = x => lauf({ mode: 'nuzlocke', team: [M('a', { schutz: true }), M('b')], ...x }); // Schutz: einmal
  { const r = nz(), o = []; assert.deepEqual(CL.jiRette(r, ['a', 'b'], o), ['b']); assert.deepEqual(o, ['a']); assert(!r.team[0].schutz); assert.deepEqual(CL.jiRette(r, ['a']), ['a'], 'beim zweiten Mal nicht mehr'); }
  { const r = nz(); CL.fightLive(r, [], 3); r.live.ko = ['a', 'b']; const q = CL.abortFight(r); assert.deepEqual(q.dead, ['b']); assert.deepEqual(q.sch, ['a']); assert.deepEqual(r.team.map(m => m.id), ['a']); assert(!r.team[0].schutz); }
  { const r = nz(); CL.fightLive(r, [], 2); r.live.ko = ['a', 'b']; assert(CL.abortFight(r).over, 'alle besiegt: verloren'); }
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
  const frei = () => g.evaluate(() => { const q = i => document.getElementById(i).getBoundingClientRect(), a = q('clSt'), z = document.querySelector('#clStern .snC').getBoundingClientRect(), t = (a, b) => b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    return { zaehler: ['clTrainer', 'clDmgP', 'clDmgE', 'clAuf', 'clAuf2'].filter(i => t(a, q(i))), stern: ['clTrainer', 'clDmgP', 'clDmgE', 'clAuf', 'clAuf2', 'clSt', 'clBot', 'clEye', 'kiBtn', 'clCompass'].filter(i => t(z, q(i))), drin: a.right <= innerWidth && z.left >= 0 && z.right <= innerWidth && z.top >= 0 && z.bottom <= innerHeight }; });
  if (process.env.KI) { await los(run({ sterne: 16 })); await g.waitForSelector('#clGo', { timeout: 90000 }); await g.evaluate(() => KI.start()); await g.waitForFunction(() => __cl.cur.cardlocke.event?.type === 'jirachi', null, { timeout: 240000 }); await g.waitForFunction(() => { const r = __cl.cur.cardlocke; return [...r.team, ...(r.bank || [])].some(m => m.id === '30th-155'); }, null, { timeout: 90000 }); await foto('ki', 1500); }
  else {
    for (const n of [0, 1, 2]) { await kampf({ sterne: 4, auf: auf(n) }); assert.equal(await g.innerText('#clSt b'), '4/17'); const f = await frei(); assert.deepEqual(f, { zaehler: [], stern: [], drin: true }, JSON.stringify(f)); await foto('1-stern-' + n); }
    const tipp = async () => { const q = await g.evaluate(() => { const r = document.querySelector('#clStern .snC').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await g.touchscreen.tap(...q); };
    await tipp(); await foto('2-flug', 260); await g.waitForFunction(() => document.querySelector('#clSt b').textContent === '5/17'); assert.equal((await ev()).n, 5); await g.waitForTimeout(500); assert(await g.isHidden('#clSheet'), 'der Tipp öffnet nichts darunter'); await liegt(false); assert.equal(await g.locator('.clSnF').count(), 0); await foto('3-gezaehlt');
    await g.click('#clSt'); await foto('4-erklaerung', 500); await g.keyboard.press('Escape');
    await kampf({ sterne: 3 }); await liegt(false); assert.equal((await ev()).n, 3, 'verpasst');
    await kampf({ sterne: 16 }); await tipp(); await g.waitForFunction(() => document.querySelector('#clSt b').textContent === '17/17'); await foto('5-voll', 300);
    await g.evaluate(() => { window.__cl.arena.speed = 2; }); await g.waitForFunction(() => __cl.cur.cardlocke.phase !== 'fight' || __cl.cur.cardlocke.event, null, { timeout: 90000 });
    for (const k of ['glanz', 'kraft', 'wissen', 'schatz', 'schutz', 'fluss']) { // jeder Wunsch einmal
      if (k !== 'glanz') await g.emulateMedia({ reducedMotion: 'reduce' }); await los(run({ mode: 'nuzlocke', phase: 'event', event: { type: 'jirachi' }, skill: { s: 5, v: 1, h: {}, f: {} } })); await g.waitForSelector('#clJiGo', { timeout: 90000 }); if (k === 'glanz') await foto('w0-wunsch', 1800);
      await g.evaluate(k => { const o = window.__jw = window.__jw || Cardlocke.jiWunsch; Cardlocke.jiWunsch = (r, rnd, P) => { const L = Cardlocke.jiKann(r, P); let n = 0; return o(r, () => n++ ? 0.4 : (L.indexOf(k) + 0.5) / L.length, P); }; }, k);
      await g.click('#clJiGo'); if (k === 'glanz') await foto('w0-zufall', 700); await g.waitForFunction(() => !document.getElementById('clJiGo')); assert.equal((await ev()).e.w.k, k); await foto('w-' + k, 1500);
      if (k === 'schatz') { await g.click('[data-jii]'); await foto('w-schatz-2', 900); await g.click('[data-buy="0"]'); } else { if (k === 'fluss') { await g.click('[data-jie="0"]'); await foto('w-fluss-2', 600); await g.click('[data-jie="1"]'); await foto('w-fluss-3', 600); } await g.click('#clNext'); }
      await g.waitForSelector('[data-pick="0"]'); if (k === 'glanz') await foto('w9-kommt-mit', 900);
      if (k === 'schutz') { await g.click('[data-pick="0"]'); await g.waitForFunction(() => !__cl.cur.cardlocke.event); const j = (await ev()).team.findIndex(m => m.schutz); assert(j >= 0); await g.evaluate(j => clSheetToggle('card', j), j); await g.click('[data-mvi="ji"]'); await foto('w-schutz-werte', 900); await g.keyboard.press('Escape'); }
    }
    { // Schutz im Kampf: alle mit 1 KP, das beschützte lebt weiter, der Rest ist tot
      await los(run({ mode: 'nuzlocke', rocket: null, team: [M(S + '001', { level: 1, schutz: true }), M(S + '006', { level: 900 }), M(S + '009', { level: 900 })] })); await g.waitForSelector('#clGo', { timeout: 90000 }); await g.click('#clGo'); await g.evaluate(() => { __cl.arena.speed = 2; const t = setInterval(() => { const f = __cl.arena?.sim.slots.find(f => f && f.team === 'p' && f.cid.endsWith('001') && f.alive); if (f) f.hp = Math.min(f.hp, 1); else if (!__cl.arena) clearInterval(t); }, 50); });
      await g.waitForFunction(() => __cl.arena?.sim.ko.some(f => f.cid.endsWith('001')), null, { timeout: 60000 }); await foto('s1-im-kampf', 500); await g.waitForFunction(() => !__cl.cur.cardlocke.live, null, { timeout: 90000 }); const r = await ev(), m = r.team.find(m => m.id.endsWith('001')); assert(m && !m.schutz, 'lebt noch, Schutz ist weg'); await foto('s2-danach', 1200); }
    await g.emulateMedia({ reducedMotion: 'no-preference' });
    for (const [n, x] of [['6-schillernd', { shiny: true }], ['7-animatic', { ani: true, mv: 1 }]]) { // Jirachi zeigen und mitnehmen
      await los(run({ sterne: 0, region: 3, phase: 'event', event: { type: 'jirachi', wz: true, w: { k: 'kraft' } } })); await g.waitForSelector('#clPop [data-ev="jirachi"] [data-pick]', { timeout: 90000 }); await g.evaluate(x => { const o = __cl.cur.cardlocke.event.leg; if (x.shiny) { delete o.ani; delete o.mv; o.shiny = true; } else { o.shiny = false; o.ani = true; o.mv = o.mv || Cardlocke.animaticMove(__cl.clPoolMap(__cl.cur)[o.id], Math.random, __cl.cur.cardlocke); } __cl.render(); }, x);
      await foto(n, 2500); if (x.shiny) { await g.click('#clLegInfo'); await foto('8-werte', 900); await g.keyboard.press('Escape'); } await g.click('[data-pick="0"]'); await g.waitForFunction(() => __cl.cur.cardlocke.team.some(m => m.id === '30th-155')); const m = (await ev()).team.find(m => m.id === '30th-155'); assert(x.shiny ? m.shiny : m.animatic); await foto(n + '-team', 900); }
    await g.click('#clGo'); await foto('9-jirachi-kaempft', 5000); // auch der Kampf mit der mitgelieferten Karte läuft
    await los(run({ region: 1 })); await g.waitForSelector('#clGo'); assert(await g.isHidden('#clSt'), 'außerhalb von Hoenn kein Zähler');
    await g.emulateMedia({ reducedMotion: 'reduce' }); await kampf({ sterne: 1 }); await tipp(); await g.waitForFunction(() => document.querySelector('#clSt b').textContent === '2/17');
  }
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Sterne: alles in Ordnung'); process.exit(0);
})().catch(e => { console.error(e.stack.slice(0, 1500)); process.exit(1); });
