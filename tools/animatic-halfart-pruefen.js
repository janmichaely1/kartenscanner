// Prüft, auf welchen Karten der Animatic-Effekt über die ganze Karte geht: Full Arts und Half Arts ja, neue ex nur im breiteren Bildfeld, der Rest im Bildfenster.  Aufruf: node tools/animatic-halfart-pruefen.js [Bild.png]
// Braucht Playwright, für das Bild auch das Netz (echte Karten von TCGdex)
const http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const K = (pfad, name, en, rarEn, ganz, x) => ({ id: pfad.split('/').slice(1).join('-'), name, en, rarEn, img: 'https://assets.tcgdex.net/' + (/^(ex|dp|hgss)/.test(pfad) ? 'en/' : 'de/') + pfad + '/high.webp', ganz, ...x });
const L = [
  K('swsh/swsh9/048', 'Raikou V', 'Raikou V', 'Holo Rare V', true), K('swsh/swsh3/20', 'Glurak VMAX', 'Charizard VMAX', 'Holo Rare VMAX', true), K('swsh/swsh9/018', 'Glurak VSTAR', 'Charizard VSTAR', 'Holo Rare VSTAR', true),
  K('sm/sm9/33', 'Pikachu & Zekrom GX', 'Pikachu & Zekrom GX', 'Ultra Rare', true), K('sm/sm1/61', 'Psiana GX', 'Espeon GX', 'Rare', true), K('bw/bw9/85', 'Latias-EX', 'Latias EX', 'Rare', true), K('xy/xy1/2', 'M Bisaflor-EX', 'M Venusaur EX', 'Rare', true),
  K('sv/sv03.5/003', 'Bisaflor-ex', 'Venusaur ex', 'Double rare', 'feld'), K('me/me02/013', 'Mega-Glurak X-ex', 'Mega Charizard X ex', 'Double rare', 'feld'), K('sv/sv08/057', 'Pikachu-ex', 'Pikachu ex', 'Double rare', 'feld'), K('sv/sv10/081', 'Team Rockets Mewtu-ex', "Team Rocket's Mewtwo ex", 'Double rare', 'feld'), K('dp/dp5/97', 'Garchomp LV.X', 'Garchomp LV.X', 'Rare Holo LV.X', true), K('xy/xy8/12', 'Brigaron-TURBO', 'Chesnaught BREAK', 'Rare BREAK', true),
  K('swsh/swsh9/048', 'Raikou V', 'Raikou V', 'Holo Rare V', true, { fullArt: false }), // geerbter Rahmen ändert das Bild nicht
  K('hgss/hgss1/105', 'Ampharos', 'Ampharos', 'Rare PRIME', false), K('ex/ex6/105', 'Glurak-ex', 'Charizard ex', 'Rare Holo', false), K('sv/sv03.5/025', 'Pikachu', 'Pikachu', 'Common', false)];
const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); s.end(f.endsWith(path.sep + 'app.js') && b ? String(b).replace("const API = '", "window.__t={bild:c=>clImg(c,false,true,true)};\nconst API = '") : b); }); });
(async () => {
  const { chromium } = require('playwright'); await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), bild = process.argv[2]; let bad = 0;
  const g = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 1000, height: 1200 }, deviceScaleFactor: 2 })).newPage(); await g.route(u => !/localhost|tcgdex/.test(u.hostname), r => r.abort());
  await g.goto('http://localhost:' + srv.address().port + '/'); await g.waitForFunction(() => window.__t);
  const ist = await g.evaluate(L => L.map(c => (h => /aniWrap full/.test(h) ? true : /aniWrap win feld/.test(h) ? 'feld' : false)(__t.bild(c))), L);
  L.forEach((c, i) => { const ok = ist[i] === c.ganz; if (!ok) bad++; console.log((ok ? 'ok     ' : 'FEHLER ') + c.name + (c.fullArt === false ? ' (geerbter Rahmen)' : '') + ': ' + ({ true: 'ganze Karte', feld: 'Bildfeld der neuen ex' }[ist[i]] || 'Bildfenster')); });
  if (bild) {
    await g.evaluate(L => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#14182a;display:grid;grid-template-columns:repeat(5,1fr);gap:18px;padding:18px;align-content:start;color:#fff;font:14px sans-serif';
      d.innerHTML = L.map(c => '<div class="clCard">' + __t.bild(c).replaceAll('loading="lazy"', '') + '<p style="margin:8px 0">' + c.name + '</p></div>').join(''); document.body.append(d); d.querySelectorAll('img').forEach(i => { i.style.width = '100%'; }); }, L);
    await g.waitForFunction(() => [...document.querySelectorAll('.clCard img')].every(i => i.complete), null, { timeout: 60000 }); await g.waitForTimeout(1500); await g.screenshot({ path: bild });
  }
  await b.close(); srv.close(); console.log(bad ? bad + ' Fehler' : 'Alles richtig'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
