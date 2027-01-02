// Event „Barschwa angeln“ (Hoenn): Ein See mit 20 Feldern, nur in einem steckt Barschwa. 5 Würfe, nach jedem sieht man, ob man näher dran ist als beim Wurf davor. Gefangen wird es nach 7 bis 10 Level-Ups zu Milotic.
// Nur Regeln und Karten, ohne DOM (auch in Node und im Rechner der KI). Bild und Bedienung: angeln-bild.js. Prüfen: node tools/angeln-pruefen.js
// e = run.event: z = Feld mit Barschwa, w = [{ i: Feld, h: 'da' | 'erst' | 'nah' | 'fern' | 'gleich' }], ende = 'da' | 'weg', leg = gefangenes Barschwa
(function (root) {
  'use strict';
  const LI = typeof module !== 'undefined' && module.exports ? require('./liga.js') : root.Liga;
  const SP = 5, ZE = 4, FELDER = SP * ZE, WUERFE = 5, REIF = [7, 10]; // REIF: so viele Level-Ups bis Milotic, zufällig dazwischen (Jan, 02.01.2027)
  // Abstand so, wie man ihn sieht (Luftlinie), im Quadrat
  const weit = (a, b) => (a % SP - b % SP) ** 2 + ((a / SP | 0) - (b / SP | 0)) ** 2;
  const hinweis = (z, i, vor) => i === z ? 'da' : vor == null ? 'erst' : ['nah', 'gleich', 'fern'][Math.sign(weit(z, i) - weit(z, vor)) + 1];
  const rest = e => WUERFE - (e.w || []).length;
  function neu(e, rnd) { e.z = Math.floor(rnd() * FELDER); e.w = []; return e; }
  function wirf(e, i) { // Rückgabe: der Hinweis oder null (schon geworfen, vorbei)
    if (!e.w || e.ende || !(i >= 0 && i < FELDER) || e.w.some(w => w.i === i)) return null;
    const h = hinweis(e.z, i, e.w.length ? e.w[e.w.length - 1].i : null); e.w.push({ i, h });
    if (h === 'da') e.ende = 'da'; else if (rest(e) <= 0) e.ende = 'weg'; return h;
  }
  // Felder, die zu allen Hinweisen passen. Sieht nur, was auch der Spieler sieht
  const passt = w => [...Array(FELDER).keys()].filter(z => w.every((q, n) => hinweis(z, q.i, n ? w[n - 1].i : null) === q.h));
  // Nächster Wurf der KI: das passende Feld, nach dem im Schnitt am wenigsten übrig bleiben
  function rat(e) {
    if (!e.w || e.ende) return null; const L = passt(e.w), vor = e.w.length ? e.w[e.w.length - 1].i : null; let b = null, bw = 1e9;
    for (const i of L) { const n = {}; for (const z of L) { const h = hinweis(z, i, vor); n[h] = (n[h] || 0) + 1; } delete n.da; const s = Object.values(n).reduce((a, x) => a + x * x, 0); if (s < bw) { bw = s; b = i; } }
    return b;
  }
  // Alle deutschen Barschwa-Karten mit Bild, zu denen es im selben Set ein Milotic gibt (TCGdex, 02.01.2027, ohne Cynthias Barschwa)
  const BARSCHWA = [
    ['bw/bw6/27', 0, 'Noch eine Prise', 'Add-a-Dash', 'Lightning'], ['xy/xy2/22', 10, 'Überraschungsangriff', 'Surprise Attack', 'Grass'], ['xy/xy5/43', 10, 'Umhertreiben', 'Float On', 'Grass'], ['sm/sm4/26', 10, 'Ausweichplatscher', 'Splashing Dodge', 'Grass'],
    ['swsh/swsh3/38', 0, 'Nickerchen', 'Nap', 'Lightning'], ['swsh/swsh7/37', 10, 'Rumrudern', 'Flail Around', 'Lightning'], ['swsh/swsh12/039', 10, 'Platscher', 'Splash', 'Lightning'], ['sv/sv04/035', 0, 'Kraft aufziehen', 'Drawup Power', 'Lightning'],
    ['sv/sv06/049', 10, 'Dreschflegel', 'Flail', 'Lightning'], ['sv/sv08/041', 0, 'Herausspringen', 'Leap Out', 'Lightning'], ['sv/sv08/198', 0, 'Herausspringen', 'Leap Out', 'Lightning', 1]
  ].map(([pfad, dmg, atk, atkEn, weak, art]) => ({ id: pfad.split('/').slice(1).join('-'), name: 'Barschwa', en: 'Feebas', img: 'https://assets.tcgdex.net/de/' + pfad + '/low.webp', type: 'Water', hp: 30, dmg, atk, atkEn, retreat: 1, weak: [weak], resist: [], rarEn: art ? 'Illustration rare' : 'Common', stage: 'Basic', evolveFrom: '', stars: art ? 1 : 0, ex: false }));
  const MILOTIC = LI.CHAMPS.wassili.ace, setVon = id => id.slice(0, id.lastIndexOf('-'));
  const karte = id => BARSCHWA.find(c => c.id === id) || MILOTIC.find(c => c.id === id);
  const miloticZu = id => MILOTIC.filter(c => setVon(c.id) === setVon(id)); // Entwickelt wird nur im selben Set (Jans Regel)
  // m.reif = { ab: Level beim Fang, n: nötige Level-Ups }
  const reif = (level, rnd) => ({ ab: level, n: REIF[0] + Math.floor(rnd() * (REIF[1] - REIF[0] + 1)) });
  const wartet = m => !!(m && m.reif && BARSCHWA.some(c => c.id === m.id)), ups = m => Math.max(0, m.level - m.reif.ab);
  const noch = m => wartet(m) ? Math.max(0, m.reif.n - ups(m)) : null; // so viele Level-Ups fehlen bis Milotic
  const api = { SP, ZE, FELDER, WUERFE, REIF, weit, hinweis, rest, neu, wirf, passt, rat, BARSCHWA, MILOTIC, karte, miloticZu, reif, wartet, ups, noch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Angeln = api;
})(typeof self !== 'undefined' ? self : this);
