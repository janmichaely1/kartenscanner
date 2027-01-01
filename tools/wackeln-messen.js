// Misst, wie lange und wie stark das Kampfbild bei jeder Attacke wackelt (ein Einsatz, echtes Kampfbild im Browser): node tools/wackeln-messen.js [alle]  (ohne „alle“ nur Attacken mit quake, nur sie dürfen wackeln)
const http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); const N = Math.max(1, Math.min(6, require('os').cpus().length)), err = [], alle = process.argv[2] === 'alle';
  const teil = async j => { const b = await chromium.launch(), c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } }), g = await c.newPage(); g.on('pageerror', e => err.push(e.message));
  await c.route(u => u.hostname !== 'localhost', r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.Battle && window.Skilltree && window.ArenaArt);
  const L = await g.evaluate(([j, N, alle]) => {
    const B = Battle, aus = [], cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:520px;z-index:99999'; document.body.append(cv);
    const karte = (team, x) => ({ id: 'x' + team, name: 'Test', en: 'Test', type: 'Colorless', hp: 100, rarity: 'Rare', level: 30, retreat: 1, weak: [], resist: [], team, ...x });
    const defs = []; for (const k in B.ATTACKS) B.ATTACKS[k].forEach((d, i) => defs.push({ k, tier: i + 1, ...d })); for (const id in B.SIG) defs.push({ tier: 3, ...B.SIG[id] }); for (const T of [B.VAR, B.EXTRA]) for (const k in T || {}) T[k].forEach((d, i) => d && defs.push({ k, tier: i + 1, ...d }));
    let uhr = 0; performance.now = () => uhr;
    for (const d of defs.filter(d => alle || d.quake).filter((_, i) => i % N === j)) {
      const s = new B.Sim([karte('p'), karte('e')], Skilltree.rng(5), { teams: true, sides: true, arena: 'classic' }); s.rnd = () => 0.5; for (let i = 0; i < 100 && s.alive().length < 2; i++) s.step(0.05);
      const a = s.slots.find(f => f && f.team === 'p'), e = s.slots.find(f => f && f.team === 'e'); for (const f of [a, e]) { f.enterT = -9; f.next = 1e9; for (const m of f.moves) m.next = 1e9; f.maxHp = f.hp = 1e6; f.mspd = 0; f.retgt = 1e9; }
      const [x, y] = s.clampXY((a.x + e.x) / 2, (a.y + e.y) / 2, 0.3); a.x = x - 20; a.y = y; e.x = a.x + (d.self ? 24 : Math.min((d.range || 40) * 0.8, 70)); e.y = y; e.tgt = a; a.tgt = e; s.events.length = 0;
      const A = new B.Arena(cv, s, {}); a.def = d; a.k = d.k || a.k; a.trig = 999; a.cur = null; let n = 0, sum = 0, max = 0, f = '';
      try { s.attack(a); a.next = 1e9; for (let i = 0; i < 300; i++) { A.tick(1 / 30, uhr += 1000 / 30); const q = A.ruck, w = q && q.x !== undefined ? Math.hypot(q.x, q.y) * 390 / A.view.w : 0; if (w) n++; sum += w; max = Math.max(max, w); } } catch (x) { f = x.message; }
      aus.push({ name: d.n, tier: d.tier, quake: !!d.quake, s: +(n / 30).toFixed(2), max: +max.toFixed(1), summe: +(sum / 30).toFixed(2), f });
    } return aus; }, [j, N, alle]); await b.close(); return L; };
  const L = (await Promise.all([...Array(N).keys()].map(teil))).flat();
  console.table(L.filter(x => x.s > 0 || x.f).sort((p, q) => q.summe - p.summe)); console.log(L.length + ' Attacken, ' + L.filter(x => x.s > 0).length + ' wackeln (s: Sekunden, max: Pixel auf einem 390 breiten Handy, summe: beides zusammen)', err.slice(0, 3)); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
