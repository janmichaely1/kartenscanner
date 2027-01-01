// Prüft den Regionenwechsel nach Johto: Reise, Level, Resistenzen, Events, Arenen, Items, Geister, Oberfläche.  Aufruf: node tools/region-pruefen.js [--regeln] [Bildordner]
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), R = Math.random, CH = Object.keys(CL.CHAMPS);
const M = (id, level = 60, x) => ({ id, level, moves: [null], kos: 0, ...x }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, stage: 199, wins: 198, phase: 'fight', event: null, team: [M('a', 61), M('b', 1), M('c', 40)], bank: [M('d', 33)], ...x });
const johto = x => { const r = lauf({ champs: [CH[0]], ...x }); assert(CL.reisen(r, R)); CL.ankommen(r); return r; };
{ // Reise
  const r = lauf({ champs: [CH[0]], badges: ['Fire'], daycare: [{ m: M('e', 50) }], boosts: [{ k: 'cross' }], stark: [{ id: 'z', lv: 61, hp: 400, dmg: 100 }] }); r.team[0].kp = 60; r.team[2].auf0 = 35; const vor = CL.curve(199, r).lvl;
  assert.equal(CL.reiseDran(lauf()), 0, 'ohne Champion nicht'); assert.equal(CL.reiseDran({ ...r, mode: 'normal' }), 0, 'nur Nuzlocke'); for (const x of [{ gymNext: true }, { elite: true }, { phase: 'pick' }, { live: {} }, { event: { type: 'shop' } }, { gym: { type: 'Fire' } }]) assert.equal(CL.reiseDran({ ...r, ...x }), 0, JSON.stringify(x));
  const q = CL.reisen(r, R); assert.deepEqual([...r.team, ...r.bank, r.daycare[0].m].map(m => m.level), [31, 1, 20, 17, 25]); assert.equal(q.lv.length, 5); assert.equal(r.region, 2); assert(CL.REGION_ARENEN[2].includes(r.arena)); assert.deepEqual([r.badges, r.top4, r.champs.length, r.leiter], [[], null, 1, ['Fire']]); assert.equal(r.boosts.length, 1); assert.equal(r.stage, 199);
  assert(r.team[0].kp < CL.kosNeeded(31)); assert.equal(r.team[2].level - r.team[2].auf0, 5, 'Auftrag Aufstieg'); assert.equal(r.stark[0].lv, 31); assert(r.stark[0].dmg < 70);
  assert.equal(CL.curve(199, r).lvl, Math.floor((vor + 0.5) / 2)); const roh = s => CL.curve(s).lvl; assert(Math.abs(CL.curve(399, r).lvl - CL.curve(199, r).lvl - 1.1 * (roh(399) - roh(199))) < 2.1, '10 % schneller');
  assert.equal(CL.reiseDran(r), 0, 'nur einmal'); r.champs.push(CH[1]); assert.equal(CL.reiseDran(r), 0, 'nach dem zweiten Champion geht es in Johto weiter'); assert.equal(CL.curve(150).lvl, CL.curve(150, lauf()).lvl);
}
{ // Champion besiegt: Traineritem, dann Reise, dazwischen nichts. Normaler Modus: Run geschafft. Keiner zweimal
  for (let i = 0; i < 300; i++) { const r = lauf({ gym: { champ: CH[0], n: 5, pick: [] }, top4: { who: [1, 2, 3, 4], won: 4 }, badges: Object.keys(CL.GYMS).slice(0, 8), evSince: 9, gymSince: 90, arenaSince: 90 }), w = CL.afterWin(r, { ko: [] }, R); assert.equal(w.liga.k, 'champ'); assert.equal(r.phase, 'boost'); assert.equal(r.boost.next, 'fight'); assert(!r.event && !r.gymNext && !r.elite && !r.arenaChoice); r.phase = 'fight'; assert.equal(CL.reiseDran(r), 2); }
  const n = lauf({ mode: 'normal', gym: { champ: CH[0], n: 5, pick: [] }, top4: { who: [1, 2, 3, 4], won: 4 } }); CL.afterWin(n, { ko: [] }, R); assert.equal(n.phase, 'over');
  for (let i = 0; i < 200; i++) { const r = johto({ badges: Object.keys(CL.GYMS).slice(0, 8), top4: { who: [1, 2, 3, 4], won: 4 } }); assert.notEqual(CL.chooseGym(r, [{ id: 'a', type: 'Fire' }], R).champ, CH[0]); }
}
{ // Arenaleiter und Top 4: erst die, die in diesem Run noch nicht dran waren
  const K = Object.keys(CL.GYMS).flatMap(t => [1, 2, 3].map(i => ({ id: t + i, type: t }))); for (let n = 0; n < 200; n++) { const r = lauf({ champs: [] }), G = [], T = [], C = [];
    for (let i = 0; i < 26; i++) { const g = CL.chooseGym(r, K, R); (g.champ ? C : g.top ? T : G).push(g.champ || g.top || g.who || g.type); r.gym = g; CL.afterWin(r, { ko: [] }, R); r.phase = 'fight'; Object.assign(r, { event: null, gymNext: false, elite: false }); if (CL.reiseDran(r)) { CL.reisen(r, R); CL.ankommen(r); } }
    assert.equal(r.region, 2); assert.deepEqual([G.length, T.length, C.length], [16, 8, 2]); assert.equal(new Set(T).size, 8); assert.equal(new Set(C).size, 2); assert.equal(new Set(G).size >= 11, true, 'alle Typen kommen dran'); const neu = G.slice(8, 11); assert(neu.every(k => !G.slice(0, 8).includes(k)), 'zuerst die neuen'); }
}
{ // Events
  const S = CL.JOHTO_PCT, r = johto(), z = {}, N = 300000; assert.equal(Object.values(S).reduce((a, b) => a + b), 100); for (let i = 0; i < N; i++) { const k = CL.pickEvent(R, r.stage, null, null, r); z[k] = (z[k] || 0) + 1; } assert.deepEqual(Object.keys(z).sort(), Object.keys(S).sort());
  for (const k in S) assert(Math.abs(z[k] / N * 100 - S[k]) < 0.3, k); console.log('Johto: ' + Object.entries(S).map(([k, v]) => k + ' ' + (z[k] / N * 100).toFixed(1) + '/' + v).join(', '));
  const e = (k, s, m) => CL.eventPct(k, s, lauf({ mode: m, stage: s })); assert.deepEqual([e('weg', 150, 'nuzlocke'), e('flunschlik', 150, 'nuzlocke'), e('weg', 150, 'normal'), e('flunschlik', 150, 'normal'), e('weg', 50, 'normal'), e('schmiede', 150, 'nuzlocke'), e('alph', 150, 'normal')], [0, 1, 1, 0, 0, 0, 0]);
  for (const m of ['nuzlocke', 'normal']) for (const s of [5, 60, 150]) assert.equal(Object.keys(CL.EVENT_PCT).reduce((a, k) => a + e(k, s, m), 0), 100);
}
{ // Arenen: Kanto 13 (mit M.S. Anne), die vier aus Johto doppelt so oft, im normalen Modus ab Stufe 100 mehr
  const da = x => CL.andereArenen({ ...lauf(x), arena: 'x' }); assert.equal(da({}).length, 13); assert.equal(da({ mode: 'normal' }).length, 24); assert.equal(da({ mode: 'normal', stage: 99 }).length, 13); const r = johto(), z = {}, N = 60000; assert.equal(CL.andereArenen({ ...r, arena: 'x' }).length, 28);
  for (let i = 0; i < N; i++) { r.arena = 'x'; r.arenaSince = 200; CL.rollArena(r, R); z[r.arena] = (z[r.arena] || 0) + 1; } for (const k in z) assert(Math.abs(z[k] / N * 32 - (CL.REGION_ARENEN[2].includes(k) ? 2 : 1)) < 0.15, k);
  for (let i = 0; i < 2000; i++) { const q = { ...r, arena: 'x', arenaSince: 200, boosts: [{ k: 'cross' }] }; CL.rollArena(q, R); assert.notEqual(q.arenaChoice[0], q.arenaChoice[1]); assert(q.arenaChoice.every(Boolean)); }
}
{ // Items erst ab Johto
  for (const k of CL.JOHTO_ITEMS) { assert(CL.ITEMS[k], k); assert(!CL.lootKeys(lauf()).includes(k)); assert(CL.lootKeys(johto()).includes(k)); } let n = 0; for (let i = 0; i < 4000; i++) { if (CL.shopOffer(lauf(), R).some(k => CL.JOHTO_ITEMS.has(k))) assert.fail('im Center schon in Kanto'); n += CL.shopOffer(johto(), R).some(k => CL.JOHTO_ITEMS.has(k)); } assert(n > 0);
}
{ // Resistenzen: jeder Typ genau zweimal, Schwäche geht vor, Schaden stimmt, eigene Pokémon haben keine
  const z = {}; for (const [typ, L] of Object.entries(CL.REGION_RES)) { assert(!L.includes(typ), typ + ' resistiert sich selbst'); assert.equal(new Set(L).size, 2); for (const t of L) z[t] = (z[t] || 0) + 1; } assert.equal(Object.keys(z).length, 10); assert(Object.values(z).every(n => n === 2));
  const r = johto(), c = (type, weak = []) => ({ id: type, name: type, en: type, type, hp: 200, dmg: 60, atk: 'A', atkEn: 'A', retreat: 1, weak, resist: [], level: 20 }); assert.deepEqual(CL.regionMods(lauf(), c('Fire')), {}); assert.deepEqual(CL.regionMods(r, c('Fire', ['Grass'])).reg.typ, ['Fairy']); assert.deepEqual(CL.regionMods(r, c('Colorless')).reg.typ, []);
  const hit = (mods, k) => { const s = new B.Sim([{ ...c('Water'), team: 'p', id: 'p' }, { ...c('Fire'), hp: 9000, ...mods, team: 'e', id: 'e' }], () => 0.5, { teams: true }), [a, b] = ['p', 'e'].map(i => s.slots.find(f => f && f.id === i)); return s.hitUnit(a, b, 1000, { k, tier: 1, n: 'x' }, {}), s.events.filter(e => e.e === 'hit').pop().d; };
  for (const [k, f] of [['grass', 0.9], ['metal', 1], ['fairy', 0.9], ['normal', 0.95], ['water', 1], ['fire', 1]]) assert(Math.abs(hit(CL.regionMods(r, c('Fire')), k) / hit({}, k) - f) < 0.002, k);
}
{ // Geist aus der Zeit in Kanto: Level im selben Verhältnis niedriger wie bei den Gegnern; aus Johto: unverändert. Dazu bei allen Geistern 10 % weniger (GEIST_LV)
  const K = { q: { id: 'q', name: 'Q', en: 'Q', type: 'Fire', hp: 100, dmg: 50, atk: 'A', atkEn: 'A', retreat: 1, weak: [], resist: [] } }, e = x => ({ id: 'g', name: 'G', stufe: 250, team: [{ id: 'q', lv: 100, hp: 500, dmg: 100, mv: [] }], bank: [], stark: [], tote: [], ...x }), r = johto(), lv = (e, r) => CL.geistTeam(e, K, r)[0].level;
  assert.equal(lv(e(), lauf()), 90); assert(Math.abs(lv(e(), r) - 90 * CL.curve(250, r).lvl / CL.curve(250).lvl) < 2.5); assert.equal(lv(e({ region: 2, regAb: 199, regLv: r.regLv }), r), 90); assert.equal(lv(e({ region: 2, regAb: 199, regLv: 23, team: [], tote: [{ id: 'q', lv: 80, st: 150 }] }), r), 36);
}
console.log('ok    Regeln');
if (process.argv.includes('--regeln')) process.exit(0);
// Oberfläche: braucht Playwright und Kartendaten von TCGdex
{ const r = johto(); r.phase = 'fight'; r.gym = { type: 'Fire', n: 2, pick: [] }; assert(CL.skipGym(r) && r.gym === null); for (const gym of [{ top: 'x', n: 4 }, { champ: 'x', n: 6 }]) { r.gym = gym; assert(!CL.skipGym(r) && r.gym === gym); } } // Top 4 und Champion bleiben Pflicht
const http = require('http'), fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const srv = http.createServer((q, s) => { let f = path.join(W, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()},halle:()=>{halleMerken(cur);return db.halle}};\nconst API = '") : b); }); });
const err = [];
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(), F = 'sv03.5-', kern = [M(F + '003', 71), M(F + '006', 66), M(F + '009', 58), M(F + '025', 52), M(F + '150', 40)];
  await Promise.all([['hoch', { width: 390, height: 844 }], ['klein', { width: 320, height: 568 }], ['quer', { width: 844, height: 390 }]].map(async ([n, sicht]) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: sicht, deviceScaleFactor: 2 }), g = await c.newPage(); g.setDefaultTimeout(30000); g.on('pageerror', e => err.push(e.message)); await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
    const foto = async (k, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '-' + k + '.png') }); };
    await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ champs: [CH[0]], tops: [], stage: 200, wins: 199, auf: { z: 99 }, skill: { s: 7, v: 1, h: {}, f: {} }, team: kern, bank: [], name: 'Test' }));
    await g.waitForSelector('#clAnkunft', { state: 'attached', timeout: 60000 }); const film = await g.waitForFunction(() => { const v = document.querySelector('#clEl video'); return v && (v.currentTime > 0.5 || v.error) ? { t: v.currentTime, f: v.error?.message } : null; }, null, { timeout: 20000 }).then(h => h.jsonValue()).catch(() => null);
    console.log(n + ' Film: ' + JSON.stringify(film)); await foto('1-film', 1500); await g.evaluate(() => document.getElementById('clEl').click()); await foto('2-ankunft', 1200);
    await g.evaluate(() => document.querySelector('#clPop .scr').scrollTo(0, 9999)); await foto('3-ankunft-unten', 200); const an = await g.textContent('#clPop'); assert(/neue Events, neue Arenen und neue Items/.test(an) && !/Granforgita|Turmruine|Überreste/.test(an)); await g.click('#clPop dfn[data-resi]'); await g.waitForSelector('#clSheet .regT'); await foto('3b-tafel', 500); await g.click('#clSheet [data-shx]'); await g.click('#clAnkunft'); await foto('4-kampf', 1500);
    await g.click('#clCompass'); await foto('5-menue', 600); await g.click('#clSheet [data-resi]'); await foto('6-resistenzen', 400); assert.equal(await g.evaluate(() => document.querySelectorAll('#clSheet .regT tbody tr').length), 11); const quer = await g.evaluate(() => { const t = document.querySelector('#clSheet .regT'); return t.scrollWidth - t.parentElement.clientWidth; }); assert(quer <= 1, 'Tabelle passt nicht: ' + quer); await g.evaluate(() => document.getElementById('clRegion').click()); await foto('7-johto', 400); assert(/10\s% schneller/.test(await g.textContent('#clSheet')));
    const r = await g.evaluate(() => { const r = __cl.cur.cardlocke; return { reg: r.region, lv: r.team.map(m => m.level), ank: !!r.ankunft, h: __t.halle().map(e => [e.region, e.regAb, e.regLv]) }; }); assert.equal(r.reg, 2); assert(!r.ank); assert.deepEqual(r.lv, [36, 33, 29, 26, 20]); assert.equal(r.h[0][0], 2); console.log(n, JSON.stringify(r));
    // Neuer Run: kurze Anzeige für Kanto, danach die Wahl des ersten Pokémon; Kanto-Fenster über den Knopf neben der Stufe
    await g.evaluate(() => { __cl.cur.cardlocke = undefined; __t.auf(__cl.cur); }); await g.click('[data-mode="nuzlocke"]'); await g.waitForSelector('#clNmGo, .trGrid'); if (await g.$('#clNmGo')) { const i = await g.$('#clPop input'); if (i) await i.fill('Test'); await g.click('#clNmGo'); } await g.click('.trCard'); await g.click('#clTrGo');
    await g.waitForSelector('#clAnkunft'); await foto('10-kanto', 900); assert(/Willkommen in\s*Kanto/.test(await g.textContent('#clPop'))); await g.click('#clAnkunft'); await g.waitForFunction(() => !__cl.cur.cardlocke.ankunft && !document.getElementById('clAnkunft')); await foto('11-wahl', 900);
    await g.evaluate(() => document.getElementById('clRegion').click()); await foto('12-kanto-fenster', 400); assert(/8 Orden/.test(await g.textContent('#clSheet')));
    await g.evaluate(run => { const s = __cl.cur; s.cardlocke = run; __t.auf(s); }, lauf({ region: 2, regAb: 200, regLv: 23, champs: [CH[0]], stage: 200, wins: 199, auf: { z: 99 }, skill: { s: 7, v: 1, h: {}, f: {} }, team: kern, bank: [], name: 'Test' }));
    // Arenaleiter darf man auslassen, danach kommt der normale Kampf derselben Stufe
    await g.evaluate(() => { const r = __cl.cur.cardlocke; r.gymNext = true; r.event = r.geist = r.beg = null; __t.auf(__cl.cur); }); await g.waitForSelector('#clGymNo'); await foto('8-arenaleiter', 1500);
    assert(await g.evaluate(() => [...document.querySelectorAll('.vsGo button')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= innerWidth)), 'Knöpfe passen nicht');
    await g.click('#clGymNo'); await foto('9-ausgelassen', 700); const a = await g.evaluate(() => { const r = __cl.cur.cardlocke; return [r.gym, r.gymNext, r.phase, r.stage]; }); assert.deepEqual(a, [null, false, 'fight', 200]);
    // KI rechnet mit den neuen Dateien und lässt einen zu starken Arenaleiter aus
    if (n === 'hoch') { await g.evaluate(() => { const r = __cl.cur.cardlocke; r.gymNext = true; r.event = null; for (const m of r.team) m.level = 1; __t.auf(__cl.cur); }); await g.waitForSelector('#clGymNo'); await g.evaluate(() => KI.start()); await g.waitForFunction(() => { const r = __cl.cur.cardlocke; return !r.gym && !r.gymNext && r.phase === 'fight' && r.stage === 200; }, null, { timeout: 40000 }); }
    await c.close();
  }));
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(String(e.message).slice(0, 700), err.slice(0, 3)); process.exit(1); });
