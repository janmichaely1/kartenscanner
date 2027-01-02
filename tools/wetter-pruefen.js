// Prüft das Wetterinstitut und Formeo: Regeln, Zählung, Typwechsel, Oberfläche.  Aufruf: node tools/wetter-pruefen.js [--regeln] [Bildordner]
const assert = require('node:assert'), CL = require('../cardlocke.js'), B = require('../battle.js'), W = require('../wetter.js'), R = Math.random, ID = W.ID;
const M = (id, level = 5) => ({ id, level, moves: [null], kos: 0 });
const lauf = (x = {}) => ({ ...CL.newRun('nuzlocke'), skill: { s: 7, v: 1, h: {}, f: {} }, region: 3, stage: 210, wins: 209, phase: 'event', arena: 'classic', team: [M('a'), M('b')], bank: [], bag: {}, boosts: [], event: { type: 'wetter' }, ...x });
const stell = (k, x) => { const r = lauf(x); assert(CL.wetterStart(r)); assert(CL.wetterWahl(r, k)); assert(!CL.wetterWahl(r, 'schnee')); assert(CL.wetterSetzen(r, R)); assert(!CL.wetterSetzen(r, R), 'nur einmal'); return r; };
for (const k of W.WETTER) assert(B.AR.WEATHER[k], k); assert.equal(W.WETTER.length, Object.keys(B.AR.WEATHER).length);
{ // genau 5 Kämpfe, auch über einen Arenawechsel und im Steinring; fremde Arenen zählen nicht
  const r = stell('rain', { arenaUp: { id: 'classic', off: [], lost: [], wx: 'sun' } }); assert.equal(r.arenaUp.wx, null);
  for (let i = 5; i > 0; i--) { assert.equal(CL.curWx(r), 'rain'); assert.equal(CL.arenaWx(r, () => 0), 'rain'); assert(CL.wetterFest(r)); assert.equal(r.wetter.n, i); if (i === 3) { r.arena = 'forest'; r.arenaUp = null; } if (i === 2) { r.beg = { art: 'trick' }; assert(!CL.wetterFest(r)); assert.equal(CL.wxAfter(r, R), null); assert.equal(r.wetter.n, 2); delete r.beg; } assert.equal(CL.wxAfter(r, R), i === 1 ? 'rain' : null); }
  assert(!r.wetter && !CL.wetterFest(r) && CL.curWx(r) === null);
  const q = stell('sun', { wetter: { k: 'rain', n: 2 } }); assert.deepEqual(q.wetter, { k: 'sun', n: 5 });
}
{ // im Kampf: Das Wetter ist da und bleibt, auch im Steinring
  const f = (team, id) => ({ id, cid: id, name: id, en: id, type: 'Fire', hp: 100, dmg: 50, retreat: 1, weak: [], resist: [], team, level: 5 });
  for (const arena of ['classic', 'temple', 'forest']) { const s = new B.Sim([B.makeFighter(f('p', 'a')), B.makeFighter(f('e', 'b'))], R, { teams: true, arena, off: [], wx: 'rain', wxFix: true, limit: 60 }); for (let i = 0; i < 60; i++) s.step(1 / 30); assert.equal(s.env.wx.k, 'rain', arena); }
}
{ // Formeo: Typ nach dem Wetter, in der eigenen Attacke und im Schaden
  const soll = { sun: ['Fire', 'fire'], rain: ['Water', 'water'], storm: ['Water', 'water'], hail: ['Water', 'ice'], blizzard: ['Water', 'ice'], sandstorm: ['Colorless', 'normal'], fog: ['Colorless', 'normal'], dark: ['Colorless', 'normal'] };
  for (const k of W.WETTER) { const r = stell(k), c = r.gast[ID], g = B.makeFighter({ ...c, level: 20, moves: [null] }); assert.equal(c.type, soll[k][0], k); assert.equal(g.ck, soll[k][1], k); assert.equal(g.moves[0].k || g.k, soll[k][1]); assert(r.event.leg.level >= 1); if (B.AR.WEATHER[k].down) assert.notEqual(g.ck, B.AR.WEATHER[k].down); console.log(k.padEnd(10), W.FORM_N[c.form].padEnd(11), g.moves[0].def.n + ', Level ' + r.event.leg.level); }
  const r = stell('sun'); CL.takeLegend(r); assert(r.team.some(m => m.id === ID)); r.wetter = { k: 'sun', n: 1 }; r.phase = 'fight'; r.event = null; CL.wxAfter(r, R); assert.equal(CL.formeoWechsel(r).form, 'normal'); assert.equal(CL.formeoWechsel(r), null, 'nur bei Änderung');
  assert.equal(CL.formeoWechsel(r, 'hail').form, 'schnee'); const q = stell('rain', { team: r.team, gast: r.gast }); assert(!q.event.leg, 'nur ein Formeo'); assert.equal(CL.formeoWechsel(q).form, 'regen');
}
{ let n = 0; for (let i = 0; i < 20000; i++) for (const region of [1, 2]) if (CL.rollEvent(lauf({ region, event: null }), R).type === 'wetter') n++; assert.equal(n, 0, 'nie vor Hoenn'); console.log('Anteil in Hoenn: ' + CL.eventPct('wetter', 210, { region: 3 }) + ' %'); }
console.log('ok    Regeln'); if (process.argv.includes('--regeln')) process.exit(0);
// Oberfläche (braucht Playwright und Kartendaten von TCGdex)
const http = require('http'), fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(D, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
const err = [];
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(), F = 'sv03.5-', kern = [M(F + '003', 60), M(F + '006', 52), M(F + '009', 45)];
  const teil = async f => { let g;
    const auf = async (x = {}, sicht = { width: 390, height: 844 }) => { if (g) await g.context().close(); const c = await b.newContext({ serviceWorkers: 'block', viewport: sicht, deviceScaleFactor: 2 }); g = await c.newPage(); g.setDefaultTimeout(40000); g.on('pageerror', e => err.push(e.message)); await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
      await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t); await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p', name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, lauf({ start: null, auf: { z: 99 }, arena: 'forest', team: kern, ...x })); };
    const foto = async (n, ms = 0) => { if (ms) await g.waitForTimeout(ms); if (bild) await g.screenshot({ path: path.join(bild, n + '.png') }); }, run = f => g.evaluate(f);
    const passt = async n => { const q = await g.evaluate(() => { const p = document.getElementById('clPop'), s = p.querySelector('.scr'); const T = p.querySelector('.wiT'), L = T && [p.querySelector('.wiG'), T, document.getElementById('clWiGo')].map(x => x.getBoundingClientRect()); return { ueber: !!L && (L[0].bottom > L[1].top + 1 || L[1].bottom > L[2].top + 1), quer: s.scrollWidth - s.clientWidth, hoch: s.scrollHeight - s.clientHeight, raus: [...p.querySelectorAll('.wiG b,.wiF b,.wiF span,button')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map(x => x.textContent) }; }); assert(!q.ueber && q.quer <= 1 && q.hoch <= 1 && !q.raus.length, n + ': ' + JSON.stringify(q)); };
    await f({ auf, foto, run, passt, seite: () => g }); await g.context().close(); };
  await Promise.all([
    teil(async ({ auf, foto, run, passt, seite }) => { let g;
      await auf(); g = seite(); await g.waitForSelector('.wiB canvas'); await g.waitForTimeout(1500); await foto('1-wahl-sonne'); await passt('Wahl');
      for (const k of ['rain', 'storm', 'blizzard', 'sandstorm', 'hail', 'fog', 'dark']) { await g.click('[data-wi="' + k + '"]'); await foto('wahl-' + k, 900); await passt(k); }
      await g.click('[data-wi="sun"]'); await g.click('#clWiGo'); await g.waitForSelector('.wiF'); await foto('2-formeo', 2500); await passt('Formeo'); await g.click('[data-pick="0"]'); await g.waitForSelector('#clGo'); await foto('3-vor-dem-kampf', 1500);
      assert.deepEqual(await run(() => [__cl.cur.cardlocke.wetter, __cl.cur.cardlocke.gast['swsh6-121'].form, __cl.cur.cardlocke.team.length]), [{ k: 'sun', n: 5 }, 'sonne', 4]); console.log('ok    Wahl und Formeo');
      await g.click('#clGo'); await foto('4-kampf', 5000); console.log('ok    Kampf');
    }),
    teil(async ({ auf, foto, run, passt, seite }) => { let g;
      await auf({ phase: 'fight', event: null, wetter: { k: 'blizzard', n: 1 }, gast: { [ID]: { ...W.FORMEN.normal } }, team: [M(ID, 90), M(F + '006', 90), M(F + '009', 90)], stage: 12, arena: 'classic' }); g = seite(); await g.waitForSelector('#clGo'); await foto('5-schnee-steinring', 1500); await g.click('#clGo'); await foto('6-schnee-kampf', 4000);
      await g.waitForFunction(() => !__cl.cur.cardlocke.wetter && !__cl.cur.cardlocke.live, null, { timeout: 90000 }); await g.waitForTimeout(1500); assert.equal(await run(() => __cl.cur.cardlocke.gast['swsh6-121'].form), 'normal'); assert.equal(await run(() => document.getElementById('clIcog').hidden), true); await foto('7-danach'); console.log('ok    letzter Kampf: Wetter weg, Formeo wieder normal');
    }),
    teil(async ({ auf, foto, run, passt, seite }) => { let g;
      for (const [n, s] of [['320', { width: 320, height: 568 }], ['quer', { width: 844, height: 390 }]]) { await auf({}, s); g = seite(); await g.waitForSelector('.wiB canvas'); await foto('g-wahl-' + n, 1500); await passt('Wahl ' + n); await g.click('[data-wi="blizzard"]'); await foto('g-schnee-' + n, 900); await passt('Schneesturm ' + n); await g.click('#clWiGo'); await g.waitForSelector('.wiF'); await foto('g-formeo-' + n, 1800); await passt('Formeo ' + n); }
    }),
    teil(async ({ auf, foto, run, passt, seite }) => { let g;
      await auf(); g = seite(); await g.waitForSelector('.wiB canvas'); await g.evaluate(() => KI.start()); await g.waitForFunction(() => __cl.cur.cardlocke.wetter && __cl.cur.cardlocke.event?.type !== 'wetter', null, { timeout: 60000 }); await g.evaluate(() => KI.ende()); console.log('ok    KI');
    })
  ]);
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(String(e.message).slice(0, 700), err.slice(0, 3)); process.exit(1); });
