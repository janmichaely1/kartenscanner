// Prüft Trank bis Top-Genesung und den wachsenden Hyperheiler (je Fund eine Stufe, höchstens 5): node tools/trank-pruefen.js [Bildordner] [nur diese Bilder]
// Mit Bildordner entstehen Bilder aus dem Spiel, das braucht Playwright und das Netz (Karten von TCGdex)
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = (id, level = 5) => ({ id, level, moves: [null], kos: 0 }), lauf = x => ({ ...CL.newRun('nuzlocke'), start: null, trainer: 'erika', stage: 42, wins: 41, phase: 'fight', event: null, auf: { z: 99 }, team: [M('a')], bank: [], boosts: [], ...x });
const angebot = (r, k) => { for (let i = 0; i < 20000; i++) { const o = CL.boostOffer(r, Math.random).find(o => o.k === k); if (o) return o; } return null; };
const nimm = (r, o) => { r.phase = 'boost'; r.boost = { offer: [o], next: 'pick' }; assert(CL.chooseBoost(r, 0)); };
for (const k of ['potion', 'cure']) { // Stufe für Stufe, danach nie wieder
  const r = lauf(); for (let s = 1; s <= 5; s++) { const o = angebot(r, k); assert.deepEqual(o, { k, s }); nimm(r, o); assert.equal(CL.itemStufe(r, k), s); assert.equal(r.boosts.length, 1); assert.equal(CL.tonics(r)[k === 'cure' ? 'cures' : k], s); }
  assert.equal(angebot(r, k), null);
}
{ // Jede Trank-Stufe kommt halb so oft wie die davor, der Hyperheiler immer gleich oft
  const N = 150000, q = (k, s) => { const r = lauf({ boosts: s > 1 ? [{ k, s: s - 1 }] : [] }); let n = 0; for (let i = 0; i < N; i++) n += CL.boostOffer(r, Math.random).some(o => o.k === k); return n / N; };
  const T = [1, 2, 3, 4, 5].map(s => q('potion', s)), H = [1, 5].map(s => q('cure', s)); console.log('Trank je Wahl: ' + T.map(x => (x * 100).toFixed(2) + ' %').join(', ') + ' · Hyperheiler: ' + H.map(x => (x * 100).toFixed(2) + ' %').join(', '));
  T.forEach((x, i) => assert(Math.abs(x - T[0] / 2 ** i) < 0.004, 'Stufe ' + (i + 1))); assert(Math.abs(H[0] - H[1]) < 0.006); }
{ // Laufende Runs behalten ihre Stärke
  const r = lauf({ boosts: [{ k: 'potion' }, { k: 'cure' }] }); assert.deepEqual(CL.tonics(r), { potion: 3, potAuf: 1, cures: 5 }); assert.equal(B.TRANK[2].heal, 0.5);
  assert.equal(angebot(r, 'cure'), null); assert.deepEqual(angebot(r, 'potion'), { k: 'potion', s: 4 }); }
{ // Verbrauch, Fund und Pokémon-Center
  const r = lauf({ boosts: [{ k: 'potion', s: 1 }, { k: 'cure', s: 1 }] }); CL.tonicsUsed(r, { potUsed: ['a'], cureN: 1 }); assert.deepEqual(CL.tonics(r), { potion: 0, potAuf: 0, cures: 0 });
  nimm(r, { k: 'cure', s: 2 }); assert.deepEqual(CL.tonics(r), { potion: 0, potAuf: 0, cures: 1 }); nimm(r, { k: 'potion', s: 2 }); assert.deepEqual(CL.tonics(r), { potion: 2, potAuf: 1, cures: 1 });
  CL.restock(r); assert.deepEqual(CL.tonics(r), { potion: 2, potAuf: 1, cures: 2 }); }
B.TRANK.forEach((T, i) => { // Heilung im Kampf
  const K = (id, team) => ({ id, name: 'Pidgey', en: 'Pidgey', type: 'Colorless', hp: 120, rarity: 'Rare', level: 10, retreat: 1, weak: [], resist: [], team, moves: [null], ...(team === 'p' ? { potion: i + 1 } : {}) });
  const S = new B.Sim([K('a', 'p'), K('b', 'e')], () => 0.5, { teams: true, limit: 60 }), f = S.slots.find(f => f && f.team === 'p'); f.st.burn = { until: S.t + 5, src: null }; f.hp = f.maxHp * 0.3; const d = Math.round(f.maxHp * 0.1);
  S.hurt(f, d, 'hit', null); assert(S.potUsed.length, T.n); assert(Math.abs(f.hp - Math.min(f.maxHp, f.maxHp * (0.2 + T.heal))) < f.maxHp * 0.03, T.n + ': ' + f.hp / f.maxHp); assert.equal(!f.st.burn, !!T.frei);
  f.hp = f.maxHp * 0.3; S.hurt(f, d, 'hit', null); assert(f.hp < f.maxHp * 0.25, 'nur einmal'); });
{ // Von Hand: nichts löst selbst aus, der Tipp setzt ein
  const K = (id, team) => ({ id, name: 'Pidgey', en: 'Pidgey', type: 'Colorless', hp: 120, rarity: 'Rare', level: 10, retreat: 1, weak: [], resist: [], team, moves: [null], ...(team === 'p' ? { potion: 2, cures: 2 } : {}) });
  const S = new B.Sim([K('a', 'p'), K('b', 'e')], () => 0.5, { teams: true, limit: 60 }), f = S.slots.find(f => f && f.team === 'p'); S.hand = { potion: 1, cure: 1 };
  assert(!S.nutze('potion', f) && !S.nutze('cure', f), 'gesund: nichts zu tun'); f.st.para = S.t + 9; f.hp = f.maxHp * 0.3; S.hurt(f, Math.round(f.maxHp * 0.1), 'hit', null); S.autoCure(); assert(!S.potUsed.length && !S.cureN);
  assert(S.nutze('cure', f)); assert.equal(S.cureN, 1); assert(!(f.st.para > S.t)); assert(!S.nutze('cure', f)); assert(S.nutze('potion', f)); assert(f.hp > f.maxHp * 0.5 && S.potUsed.length); assert(!S.nutze('potion', f), 'leer');
  S.hand = null; f.st.para = S.t + 9; S.autoCure(); assert.equal(S.cureN, 2, 'automatisch'); }
{ // Center-Dame: Trank von Anfang an, jede Stufe hat 2 Aufladungen, der Hyperheiler nicht. Als Gegnerin heilt sie wie bisher
  const r = { ...CL.newRun('normal', 'nurse'), phase: 'fight', start: null, team: [M('a')] }; assert.deepEqual(r.boosts, [{ k: 'potion', s: 1 }]); assert.deepEqual(CL.tonics(r), { potion: 1, potAuf: 2, cures: 0 }); assert(!CL.newRun('normal', 'erika').boosts);
  CL.tonicsUsed(r, { potUsed: ['a'], cureN: 0 }); assert.equal(CL.tonics(r).potAuf, 1); CL.tonicsUsed(r, { potUsed: ['a'], cureN: 0 }); assert.deepEqual(CL.tonics(r), { potion: 0, potAuf: 0, cures: 0 }); nimm(r, { k: 'potion', s: 2 }); assert.deepEqual(CL.tonics(r), { potion: 2, potAuf: 2, cures: 0 });
  r.used = { potion: true }; assert.equal(CL.tonics(r).potAuf, 1, 'alter Stand'); CL.restock(r); assert.equal(CL.tonics(r).potAuf, 2); CL.addBoost(r, { k: 'cure', s: 1 }); assert.equal(CL.tonics(r).cures, 1);
  const alt = lauf({ trainer: 'nurse' }); CL.fixBerries(alt); CL.fixBerries(alt); assert.deepEqual(alt.boosts, [{ k: 'potion', s: 1 }]); const hat = lauf({ trainer: 'nurse', boosts: [{ k: 'potion', s: 3 }] }); CL.fixBerries(hat); assert.deepEqual(hat.boosts, [{ k: 'potion', s: 3 }]);
  const c = { id: 'a', type: 'Fairy' }; assert(!CL.trainerMods(r, c, 0).rescue); assert.equal(CL.trainerMods({ trainer: 'nurse', team: [] }, c, 0).rescue, 1);
  const K = (id, team) => ({ id, name: 'Pidgey', en: 'Pidgey', type: 'Colorless', hp: 120, rarity: 'Rare', level: 10, retreat: 1, weak: [], resist: [], team, moves: [null], ...(team === 'p' ? CL.tonics(r) : {}) });
  const S = new B.Sim([K('a', 'p'), K('b', 'e')], () => 0.5, { teams: true, limit: 60 }), f = S.slots.find(f => f && f.team === 'p'), treffer = () => { f.hp = f.maxHp * 0.3; S.hurt(f, Math.round(f.maxHp * 0.1), 'hit', null); return f.hp > f.maxHp * 0.3; };
  assert.deepEqual([treffer(), treffer(), treffer()], [true, true, false]); assert.equal(S.potUsed.length, 2); }
console.log('ok    Regeln'); if (!process.argv[2]) process.exit(0);
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={hr:halleRein,get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), err = [], S = 'sv03.5-', team = ['006', '009', '025', '143', '133'].map(n => M(S + n, 30));
  const wahl = (s, W, H) => ['stufe' + s + (W ? '-quer' : ''), { phase: 'boost', boosts: s > 1 ? [{ k: 'potion', s: s - 1 }, { k: 'cure', s: s - 1 }] : [], boost: { offer: [{ k: 'potion', s }, { k: 'cure', s }], next: 'pick' } }, W, H];
  const L = [1, 2, 3, 4, 5].map(s => wahl(s)).concat([wahl(5, 844, 390), ['inhalt', { boosts: [{ k: 'pin' }, { k: 'pin' }, { k: 'candy' }, { k: 'potion', s: 2 }, { k: 'share' }, { k: 'ball' }, { k: 'radar' }], bag: { Fire: 1, Water: 2 } }], ['inhalt-leer', {}], ['inhalt-quer', { boosts: [{ k: 'pin' }, { k: 'potion', s: 2 }], bag: { Fire: 1 } }, 844, 390], ['beutel', { boosts: [{ k: 'potion', s: 2 }, { k: 'cure', s: 3 }], used: { cure: 1 } }], ['hand', { boosts: [{ k: 'potion', s: 3 }, { k: 'cure', s: 4 }], hand: { potion: 1, cure: 1 }, arena: 'route' }], ['hand-dame', { trainer: 'nurse', boosts: [{ k: 'potion', s: 1 }, { k: 'cure', s: 4 }], hand: { potion: 1, cure: 1 }, arena: 'route' }], ['beutel-dame', { trainer: 'nurse', boosts: [{ k: 'potion', s: 1 }], used: { potion: 1 } }], ['hand-quer', { boosts: [{ k: 'potion', s: 5 }, { k: 'cure', s: 2 }], hand: { potion: 1, cure: 1 }, arena: 'route' }, 844, 390], ['beutel-alt', { boosts: [{ k: 'potion' }, { k: 'cure' }] }]]).filter(l => !process.argv[3] || l[0].match(process.argv[3]));
  const eins = async ([n, x, W = 390, H = 844]) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: H }, deviceScaleFactor: 2 }), g = await c.newPage(); g.setDefaultTimeout(90000); g.on('pageerror', e => err.push(n + ': ' + e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ ...x, team }));
    if (n.startsWith('stufe')) {
      await g.waitForSelector('[data-boost]'); await g.waitForTimeout(3000);
      const raus = await g.evaluate(() => [...document.querySelectorAll('[data-boost]')].filter(e => { const q = e.getBoundingClientRect(); return [...e.querySelectorAll('.tiT > *')].some(k => { const r = k.getBoundingClientRect(); return r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 1 || r.top < q.top - 1; }); }).length); await g.screenshot({ path: path.join(process.argv[2], n + '.png') }); assert.equal(raus, 0, n + ': Text ragt heraus');
    } else if (n.startsWith('hand')) {
      await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 5); await g.waitForFunction(() => { const b = document.getElementById('clGo'); return b && !b.disabled; }); await g.waitForTimeout(500); await g.evaluate(() => document.getElementById('clGo').click()); await g.waitForFunction(() => __cl.arena?.running && __cl.arena.sim.env && __cl.arena.sim.t > 1);
      await g.evaluate(() => { const a = __cl.arena, L = a.sim.slots.filter(f => f && f.team === 'p'); a.speed = 0.001; for (const f of L) { f.hp = f.maxHp * 0.5; f.st.burn = f.st.poison = null; } L.forEach((f, i) => { if (i % 2) f.st.para = a.sim.t + 9; }); }); await g.waitForTimeout(600);
      const z = () => g.evaluate(() => { const s = __cl.arena.sim; return { p: document.querySelectorAll('[data-nutze=potion]').length, c: document.querySelectorAll('[data-nutze=cure]').length, pot: s.potUsed.length, n: s.cureN, sheet: !document.getElementById('clSheet').hidden }; });
      let q = await z(); assert(q.p >= 4 && q.c >= 1 && !q.pot && !q.n, JSON.stringify(q)); await g.screenshot({ path: path.join(process.argv[2], n + '.png') });
      const c0 = q.c; await g.locator('[data-nutze=cure]').first().click(); await g.waitForTimeout(400); q = await z(); assert.equal(await g.innerText('[data-bar="hand"] .n'), n === 'hand' ? '4' : n === 'hand-dame' ? '5' : '2'); assert(q.n === 1 && q.c === c0 - 1 && !q.sheet, JSON.stringify(q));
      await g.locator('[data-nutze=potion]').first().click(); await g.waitForTimeout(400); q = await z(); assert(q.pot && !q.sheet && (n === 'hand-dame') === q.p > 0, JSON.stringify(q)); if (q.p) { await g.screenshot({ path: path.join(process.argv[2], n + '-1.png') }); await g.evaluate(() => { for (const f of __cl.arena.sim.slots) if (f && f.team === 'p') f.hp = f.maxHp * 0.5; }); await g.waitForTimeout(200); await g.locator('[data-nutze=potion]').first().click(); await g.waitForTimeout(400); q = await z(); assert(q.pot === 2 && !q.p, JSON.stringify(q)); }
      await g.locator('#clParty .pname').first().click(); await g.waitForTimeout(400); assert((await z()).sheet, 'Karteninfos gehen weiter auf'); await c.close(); return console.log('Bild  ' + n);
    } else if (n.startsWith('inhalt')) { // Beutel: oben Steine, darunter Traineritems, keine Tränke, nichts Verbrauchtes
      await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 5); await g.waitForTimeout(1500); assert.equal(await g.locator('[data-bar="boost"]').count(), 0); await g.click('[data-bar="bag"]'); await g.waitForTimeout(800); const t = await g.innerText('#clSheet');
      if (n === 'inhalt') { assert(t.indexOf('×2') >= 0 && t.indexOf('Schillerpin ×2') > t.toLowerCase().indexOf('wirkt von selbst') && !/trank|bonbon/i.test(t), t); assert.equal(await g.innerText('[data-bar="bag"] .n'), '8'); assert.equal(await g.innerText('[data-bar="hand"] .n'), '1'); }
      if (n === 'inhalt-leer') assert(/Leer/.test(t) && /Noch keine/.test(t));
    } else {
      await g.waitForFunction(() => document.querySelectorAll('#clParty button').length >= 5); await g.waitForTimeout(1500); await g.evaluate(() => document.querySelector('[data-bar="hand"]').click()); await g.waitForTimeout(800);
      const t = await g.evaluate(() => document.body.innerText); for (const w of n === 'beutel-dame' ? ['Hat 2 Aufladungen', 'Noch 1 von 2'] : n === 'beutel' ? ['Supertrank', 'Hyperheiler ×3', 'Noch 2 von 3'] : ['Hypertrank', '50', 'Noch 5 von 5']) assert(t.includes(w), n + ': ' + w);
    }
    if (n === 'beutel') { await g.click('[data-hand="potion:1"]'); await g.waitForTimeout(300); assert.deepEqual(await g.evaluate(() => __cl.cur.cardlocke.hand), { potion: 1 }); assert.equal(await g.getAttribute('[data-hand="potion:1"]', 'aria-pressed'), 'true'); }
    await g.screenshot({ path: path.join(process.argv[2], n + '.png') }); const e = await g.evaluate(() => window.EvFx && EvFx.err); if (e) err.push(n + ': ' + e);
    if (n === 'beutel') assert.deepEqual(await g.evaluate(() => __t.hr({ id: 'x', name: 'x', stufe: 9, boosts: [{ b: { k: 'potion', s: 99 }, n: 1 }, { b: { k: 'cure' }, n: 1 }] })?.boosts.map(x => x.b.s ?? 0)), [5, 0]);
    await c.close(); console.log('Bild  ' + n);
  };
  await Promise.all([0, 1, 2].map(async () => { while (L.length) await eins(L.shift()); })); // drei Bilder zugleich
  await b.close(); srv.close(); assert.deepEqual(err, []); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
