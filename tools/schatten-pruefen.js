// Prüft das Event mit dem Schatten-Pokémon (ab Stufe 250): Regeln, dann einmal ganz im Spiel (Szene, Kämpferwahl, Kampf, Beute, Karteninfos).
// Aufruf: node tools/schatten-pruefen.js [Bildordner] [film]   (Playwright und Netz für echte Kartenwerte von TCGdex, Firebase wird abgeschaltet)
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const karten = CL.rank(Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['k' + i, { id: 'k' + i, name: 'K' + i, type: ['Fire', 'Water', 'Grass'][i % 3], hp: 60 + i * 5, dmg: 20 + i * 5, stage: 'Basic' }]))), P = Object.fromEntries(karten.map(c => [c.id, c]));
const M = (id, level, x) => ({ id, level, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('normal'), start: null, stage: 260, wins: 259, phase: 'event', event: { type: 'schatten' }, team: [M('k50', 60), M('k51', 40)], bank: [], ...x });
const los = r => { Object.assign(r.event, CL.schattenEvent(r, karten, Math.random)); assert(CL.fightSchatten(r)); return r; };
for (let i = 0; i < 300; i++) { const e = CL.schattenEvent(lauf(), karten, Math.random); assert.equal(e.team.length, 3); assert(!['k50', 'k51'].includes(e.boss)); assert(e.team.every(x => x.schatten) && e.team[0].elite && !e.team[1].elite); assert.equal(e.team[0].level, 90); assert.equal(new Set(e.team.map(x => x.id)).size, 3); }
{ const r = los(lauf()), b = r.rocket.schatten, w = r.rocket.team[0].schatten, a = CL.afterRocket(r, { kills: {}, ko: [] }, true, Math.random); assert.equal(a.schatten, b); assert.equal(r.event.type, 'snatch'); assert.equal(r.stage, 260); CL.takeLegend(r); const m = r.team.find(x => x.id === b); assert(m.schatten); assert.equal(m.level, 60); assert(!m.elite && !m.hpMul && !m.her); assert.deepEqual(m.schatten, w, 'dieselben Werte wie im Kampf'); assert.deepEqual(CL.rarV(m), { schatten: w }); assert.equal(r.phase, 'fight'); }
{ const r = los(lauf()), n = r.losses, a = CL.afterRocket(r, { kills: {}, ko: [] }, false, Math.random); assert(!a.won); assert.equal(r.losses, n); assert.equal(r.team.length, 2); assert.equal(r.phase, 'fight'); assert(!r.snatch && !r.event); }
{ const r = los(lauf({ boosts: [{ k: 'rball' }] })); assert.equal(CL.snatch(r, karten, Math.random), null, 'Superball fängt hier nichts zusätzlich'); }
{ const paare = new Set(), hoch = {}; for (let i = 0; i < 20000; i++) { const w = CL.schattenWerte(Math.random), v = Object.values(w).sort((a, b) => a - b); assert.equal(v.length, 4); assert(v[0] < 0 && v[1] < 0 && v[2] > 0 && v[3] <= 15 && v[0] === -v[3] && v[1] === -v[2], v.join()); for (const k in w) { if (w[k] > 0) hoch[k] = (hoch[k] || 0) + 1; paare.add(Math.abs(w[k])); } }
  assert.equal(paare.size, 15); for (const k of ['kp', 'tempo', 'cd', 'dmg']) assert(Math.abs(hoch[k] / 20000 - 0.5) < 0.03, k); } // jeder Wert gleich oft besser und schlechter
{ const a = B.makeFighter({ ...P.k30, level: 10 }), s = B.makeFighter({ ...P.k30, level: 10, schatten: { kp: -12, dmg: 12, cd: 10, tempo: -10 } }); assert(Math.abs(s.dmg / a.dmg - 1.12) < 0.01); assert(Math.abs(s.maxHp / a.maxHp - 0.88) < 0.01); assert(Math.abs(s.cd / a.cd - 0.9) < 0.01);
  const lauf1 = x => { const S = new B.Sim([{ ...P.k30, id: 'a', ...x }, { ...P.k31, id: 'b' }], Math.random); return S.alive().find(f => f.id === 'a').mspd; }; assert(Math.abs(lauf1({ schatten: { tempo: -10 } }) / lauf1({}) - 0.9) < 0.01); }
for (const st of [1, 100, 249]) assert.equal(CL.eventPct('schatten', st), 0); assert.equal(CL.eventPct('schatten', 250), 4);
console.log('ok    Regeln');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},get arena(){return arena},auf:s=>{cur=s;openCardlocke()},mal:()=>clRender(),P:()=>clPoolMap(cur),rang:()=>clRanked};\nconst API = '") : b); }); });
const S = 'sv03.5-';
(async () => {
  const { chromium } = require('playwright'), ziel = process.argv[2], film = process.argv[3] === 'film'; await new Promise(r => srv.listen(0, r)); const b = await chromium.launch();
  await Promise.all((film ? [[390, 844]] : [[390, 844], [320, 568], [844, 390]]).map(async ([w, h]) => { // alle Größen gleichzeitig
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, deviceScaleFactor: 2, ...(film ? { recordVideo: { dir: ziel, size: { width: w, height: h } } } : {}) }), g = await c.newPage(), err = []; g.setDefaultTimeout(90000); g.on('pageerror', e => err.push(e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(() => { document.getElementById('lock').classList.add('off'); return document.fonts.ready; });
    const foto = async (n, ms = 1500) => { if (ziel) { await g.waitForTimeout(ms); await g.screenshot({ path: path.join(ziel, n + '-' + w + '.png') }); } };
    const run = lauf({ auf: { z: 999 }, arena: 'rocket', event: { type: 'schatten' }, team: ['009', '006', '065', '143', '025'].map((n, i) => M(S + n, 60 - i * 2)), bank: [M(S + '068', 48)] });
    await g.evaluate(run => { const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
    await g.waitForSelector('#clSchattenGo');
    await g.waitForFunction(b => __t.P()[b] && __t.rang().length > 60, S + '094');
    await g.evaluate(b => { const e = __t.db.sessions[0].cardlocke.event; if (!e.team.some(x => x.id === b)) { e.boss = e.team[0].id = b; } else if (e.boss !== b) { const x = e.team.find(x => x.id === b); x.id = e.boss; e.boss = e.team[0].id = b; } __t.mal(); }, S + '094'); // Gengar, damit die Bilder vergleichbar sind
    await foto('1-szene', 2500); await g.click('#clSchattenGo'); await g.waitForSelector('.vsTeam'); for (let i = 0; i < 5; i++) await g.locator('.vsTeam button:not(.on)').first().click(); await foto('2-wahl');
    await g.click('#clGo'); await g.waitForFunction(() => __t.arena?.sim?.t > 0.5);
    assert.equal(await g.evaluate(() => __t.arena.sim.alive().filter(f => f.schatten && f.team === 'e').length), 3); await foto('3-kampf', 300); await foto('4-kampf', 1200);
    if (film) await g.waitForTimeout(6000);
    await g.evaluate(() => { const A = __t.arena.sim; for (const f of A.alive()) if (f.team === 'e') f.hp = 1; else { f.xpPlus = f.cid === 'sv03.5-006' ? 200 : 0; f.maxHp *= 50; f.hp = f.maxHp; } }); // der Sieg steht fest, geprüft wird, was danach kommt
    // Vor dem Schatten-Pokémon können neue Attacken (Level-up durch K.o.s) und Funde aus der Arena kommen: ablehnen, danach muss es noch da sein
    for (let i = 0; i < 12; i++) { await g.waitForSelector('[data-pick="0"][data-now], [data-lrn="-1"], .evx[data-ev="find"] #clNo', { timeout: 40000 }); if (await g.locator('[data-pick="0"][data-now]').count()) break; await g.locator('[data-lrn="-1"], .evx[data-ev="find"] #clNo').first().click(); await g.waitForTimeout(400); }
    await g.waitForSelector('[data-pick="0"][data-now]', { timeout: 5000 }); await foto('5-folgt', 3500); await g.click('[data-pick="0"][data-now]');
    if (await g.locator('#clToBank').count()) await g.click('#clToBank');
    const da = await g.evaluate(() => { const r = __t.db.sessions[0].cardlocke; return { m: [...r.team, ...r.bank].filter(m => m.schatten), stage: r.stage, losses: r.losses }; }); assert.equal(da.m.length, 1); assert.equal(da.m[0].id, S + '094'); assert.equal(da.stage, 260); assert.equal(da.losses, 0);
    await g.evaluate(() => { const r = __t.db.sessions[0].cardlocke, i = r.bank.findIndex(m => m.schatten); if (i >= 0) { const m = r.team[1]; r.team[1] = r.bank[i]; r.bank[i] = m; } r.event = null; r.phase = 'fight'; __t.mal(); }); await foto('6-team', 3000);
    const j = await g.evaluate(() => __t.db.sessions[0].cardlocke.team.findIndex(m => m.schatten)); await g.locator('#clParty button').nth(j).click(); await g.waitForSelector('#clSheet .shSch'); await foto('7-karte');
    await g.click('#clSheet .shx'); await g.click('#clGo'); await g.waitForFunction(() => __t.arena?.sim?.t > 2); assert.equal(await g.evaluate(() => __t.arena.sim.alive().filter(f => f.team === 'p' && f.schatten && !f.elite).length), 1); await foto('8-eigenes', 300);
    assert.deepEqual(err, []); console.log('ok    ' + w + ' px'); if (process.env.KARTEN) fs.writeFileSync(process.env.KARTEN, JSON.stringify(await g.evaluate(() => __t.P()))); await c.close();
  }));
  await b.close(); srv.close(); console.log('Alles in Ordnung');
})().catch(e => { console.error(e); process.exit(1); });
