// Prüft, dass die Fortsetzung der Arena am Bildschirmrand (#clBack) beim Wackeln mitgeht.  Aufruf: node tools/rand-pruefen.js [Bildordner]
// Braucht Playwright und das Netz (echte Kartenwerte von TCGdex). ALLE=1 prüft jede Arena statt einer Auswahl, NUR=pyramid,riff nur diese
const assert = require('node:assert'), CL = require('../cardlocke.js'), AR = require('../arenas.js'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const M = id => ({ id, level: 5, moves: [null], kos: 0 }), S = 'sv03.5-', TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={get db(){return db},auf:s=>{cur=s;openCardlocke()}};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'), bild = process.argv[2]; await new Promise(r => srv.listen(0, r)); if (bild) fs.mkdirSync(bild, { recursive: true });
  const b = await chromium.launch(), err = [];
  for (const [form, viewport, ids] of [['hoch', { width: 390, height: 844 }, process.env.NUR ? process.env.NUR.split(',') : process.env.ALLE ? Object.keys(AR.ARENAS) : ['classic', 'forest', 'bridge', 'riff', 'rocket', 'turm']], ['quer', { width: 844, height: 390 }, process.env.NUR ? process.env.NUR.split(',') : ['forest', 'bridge']]]) {
    const c = await b.newContext({ serviceWorkers: 'block', viewport, deviceScaleFactor: 2 }), g = await c.newPage(); g.setDefaultTimeout(90000); g.on('pageerror', e => err.push(e.message));
    await c.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort()); await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
    for (const id of ids) {
      const run = { ...CL.newRun('nuzlocke'), start: null, stage: 12, wins: 11, phase: 'fight', auf: { z: 99 }, arena: id, arenaUp: { id, off: [], lost: [] }, team: ['004', '007', '025'].map(n => M(S + n)), bank: [] };
      await g.evaluate(run => { document.getElementById('lock').classList.add('off'); const s = { id: 'p' + run.arena, name: 'Probe', lang: 'de', sets: [{ id: 'sv03.5', name: '151' }], scans: [], cardlocke: run, created: Date.now() }; __t.db.sessions = [s]; __t.auf(s); }, run);
      await g.waitForFunction(id => __cl.arena?.running && __cl.arena.sim.arenaId === id && document.getElementById('clBack').dataset.id?.startsWith(id + '|') && !/geladen/.test(document.getElementById('clPop').textContent), id); await g.waitForTimeout(700);
      const foto = async n => { if (bild) await g.screenshot({ path: path.join(bild, form + '-' + id + '-' + n + '.png') }); };
      // Ein Bild mit Wackeln (und Kamera-Ruck) festhalten und vergleichen, wo ein Punkt der Arena im Kampfbild und in der Fortsetzung liegt
      const halt = art => g.evaluate(art => new Promise(fertig => { const a = __cl.arena, alt = a.opts.onFrame; a.paused = false; let n = 0;
        if (art === 'ruhe') a.shakeUntil = a.quakeUntil = 0, a.zoom = null;
        a.opts.onFrame = sm => { alt(sm); if (art !== 'ruhe') { a.shakeUntil = a.quakeUntil = a.sim.t + 1; a.shakeAmp = 6; if (art === 'ruck') a.zoom = { t0: a.now - 20, dur: 420, x: a.view.x + 60, y: a.view.y + 90, amt: 0.12 }; }
          if (++n < 4 || (art !== 'ruhe' && Math.hypot(a.ruck?.x || 0, a.ruck?.y || 0) < 2)) return; a.paused = true; a.opts.onFrame = alt;
          const B = document.getElementById('clBack'), X = document.getElementById('clx').getBoundingClientRect(), st = document.getElementById('clStage').getBoundingClientRect(), V = a.view, k = st.width / V.w, r = a.ruck, cs = getComputedStyle(B), m = new DOMMatrix(cs.transform), [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat); let ab = 0;
          for (const [x, y] of [[V.x, V.y], [V.x + V.w, V.y + V.h], [V.x, V.y + V.h / 2]]) { const z = r?.z || 1, px = st.left + (r ? r.zx + z * (x + r.x - r.zx) - V.x : x - V.x) * k, py = st.top + (r ? r.zy + z * (y + r.y - r.zy) - V.y : y - V.y) * k;
            const qx = st.left + (x - V.x) * k - X.left - B.offsetLeft - ox, qy = st.top + (y - V.y) * k - X.top - B.offsetTop - oy, p = m.transformPoint({ x: qx, y: qy }); ab = Math.max(ab, Math.hypot(p.x + ox + X.left + B.offsetLeft - px, p.y + oy + X.top + B.offsetTop - py)); }
          const q = B.getBoundingClientRect(); fertig({ ab, ruck: r, weg: cs.transform !== 'none', deckt: q.left <= X.left + 0.01 && q.top <= X.top + 0.01 && q.right >= X.right - 0.01 && q.bottom >= X.bottom - 0.01 }); }; }), art);
      for (const art of ['wackeln', 'ruck', 'ruhe']) { const e = await halt(art); await foto(art); assert(e.ab < 0.1, `${form} ${id} ${art}: Rand liegt ${e.ab.toFixed(2)} px daneben`); assert(e.deckt, `${form} ${id} ${art}: Lücke am Bildschirmrand`); assert.equal(e.weg, art !== 'ruhe', id + ' ' + art); }
      if (id === 'bridge') { // Böe: Fortsetzung schwankt mit und liegt danach wieder genau wie vorher
        const w = await g.evaluate(() => new Promise(fertig => { const a = __cl.arena, alt = a.opts.onFrame, B = document.getElementById('clBack'), px = () => B.getContext('2d').getImageData(0, 0, B.width, B.height).data, vor = px(); a.paused = false; ArenaHD.kit.STOSS.bridge(a, a.view.x + 40, 1); ArenaHD.kit.STOSS.bridge(a, a.view.x + a.view.w - 40, 1); let anders = 0; const t0 = performance.now();
          a.opts.onFrame = sm => { alt(sm); if (!anders && a.hbs && Math.abs(ArenaHD.kit.WANK.bridge(a, a.view.x + 5, a.sim.t)) > 1) { const p = px(); for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - vor[i]) > 6) anders++; a.paused = true; setTimeout(() => { a.paused = false; }, 400); } if (!a.hbs && performance.now() - t0 > 1000) { a.opts.onFrame = alt; const p = px(); let rest = 0; for (let i = 0; i < p.length; i++) if (p[i] !== vor[i]) rest++; fertig({ anders, rest }); } }; }));
        assert(w.anders > 200, 'Brücke am Rand schwankt nicht: ' + w.anders); assert.equal(w.rest, 0, 'Brücke am Rand kommt nicht zur Ruhe'); }
      console.log('ok    ' + form + ' ' + id);
    }
    await c.close();
  }
  assert.deepEqual(err, []); await b.close(); srv.close(); console.log('Alles richtig'); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
