// Baut typen.js: die echten Typen (wie in den Spielen) je Pokémon. Quelle: PokeAPI, Artnamen von den Karten (cards.json).
// Aufruf: FIT_DATA=<Ordner mit den CSV-Dateien> node tools/fit/typen.js
const fs = require('fs'), D = (process.env.FIT_DATA || __dirname + '/data') + '/', B = require('../../battle.js');
const csv = f => { const [h, ...r] = fs.readFileSync(D + f + '.csv', 'utf8').trim().split('\n').map(l => l.split(',')); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };
const TY = [, 'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'];
const types = {}; for (const t of csv('pokemon_types').sort((a, b) => a.slot - b.slot)) (types[t.pokemon_id] = types[t.pokemon_id] || []).push(TY[t.type_id]);
const species = csv('pokemon_species'), pokes = csv('pokemon'), S = new Map(species.map(s => [s.identifier, s])), PK = new Map(pokes.map(p => [p.identifier, p])), defP = new Map(pokes.filter(p => p.is_default === '1').map(p => [p.species_id, p]));
const norm = k => k.replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/é/g, 'e').replace(/[.'’:]/g, '').replace(/\s+/g, '-');
const REG = { alolan: 'alola', galarian: 'galar', hisuian: 'hisui', paldean: 'paldea' }, out = {}, miss = [], ty = p => (types[p.id] || []).join(' ');
const nameOf = {}, dexOf = {};
for (const c of JSON.parse(fs.readFileSync(D + 'cards.json', 'utf8'))) for (const [i, part] of c.n.split(' & ').entries()) { const k = B.fitKey(part); if (!i && !c.n.includes(' & ')) { const d = dexOf[k] = dexOf[k] || {}; d[c.dex] = (d[c.dex] || 0) + 1; } else dexOf[k] = dexOf[k] || {}; }
// alle Arten, auch die ohne Karte in cards.json
for (const s of species) if (![...Object.keys(dexOf)].some(k => norm(k) === s.identifier)) dexOf[s.identifier.replace(/-/g, ' ')] = { [s.id]: 1 };
for (const k of Object.keys(dexOf)) {
  const m = /^(alolan|galarian|hisuian|paldean) (.*)$/.exec(k), d = Object.entries(dexOf[k]).sort((a, b) => b[1] - a[1])[0], sp = S.get(norm(m ? m[2] : k)) || (d && species.find(s => s.id === d[0]));
  if (!sp) { miss.push(k); continue; }
  const p = (m && pokes.find(q => q.species_id === sp.id && q.identifier.includes('-' + REG[m[1]]))) || defP.get(sp.id); out[k] = ty(p); if (!m && norm(k) === sp.identifier) nameOf[sp.id] = k;
}
// Formen mit anderen Typen als die Grundform
const form = (key, id) => { const p = PK.get(id); if (p) out[key] = ty(p); else miss.push(id); };
for (const p of pokes) { const m = /-mega(-[xyz])?$/.exec(p.identifier); if (m && nameOf[p.species_id] && types[p.id] && ty(p) !== ty(defP.get(p.species_id))) out['mega ' + nameOf[p.species_id] + (m[1] || '').replace('-', ' ')] = ty(p); }
form('primal groudon', 'groudon-primal'); for (const r of ['heat', 'wash', 'frost', 'fan', 'mow']) form(r + ' rotom', 'rotom-' + r);
form('ice rider calyrex', 'calyrex-ice'); form('shadow rider calyrex', 'calyrex-shadow'); form('rapid strike urshifu', 'urshifu-rapid-strike');
form('dusk mane necrozma', 'necrozma-dusk'); form('dawn wings necrozma', 'necrozma-dawn'); form('ultra necrozma', 'necrozma-ultra');
for (const o of ['wellspring', 'hearthflame', 'cornerstone']) form(o + ' mask ogerpon', 'ogerpon-' + o + '-mask');
const by = {}; for (const k of Object.keys(out).sort()) (by[out[k]] = by[out[k]] || []).push(k);
fs.writeFileSync(__dirname + '/../../typen.js', `// Echte Typen der Pokémon wie in den Spielen (Käfer, Eis, Fee …). Erzeugt mit tools/fit/typen.js, nicht von Hand ändern.
(function (root) {
  const DE = { normal: 'Normal', fighting: 'Kampf', flying: 'Flug', poison: 'Gift', ground: 'Boden', rock: 'Gestein', bug: 'Käfer', ghost: 'Geist', steel: 'Stahl', fire: 'Feuer', water: 'Wasser', grass: 'Pflanze', electric: 'Elektro', psychic: 'Psycho', ice: 'Eis', dragon: 'Drache', dark: 'Unlicht', fairy: 'Fee' };
  const KARTE = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'steel', Dragon: 'dragon', Colorless: 'normal', Fairy: 'fairy' };
  const ART = {}; for (const l of \`
${Object.keys(by).sort().map(t => t + '|' + by[t].join(',')).join('\n')}
\`.trim().split('\\n')) { const [t, n] = l.split('|'); for (const k of n.split(',')) ART[k] = t.split(' '); }
  const FORM = /(primal groudon|(?:heat|wash|frost|fan|mow) rotom|(?:ice|shadow) rider calyrex|rapid strike urshifu|(?:dusk mane|dawn wings|ultra) necrozma|(?:wellspring|hearthflame|cornerstone) mask ogerpon)/;
  // Typen einer Karte nach ihrem englischen Namen; Tag-Teams: die Typen aller Partner
  function von(name, fitKey) {
    const out = [];
    for (const teil of String(name || '').split(' & ')) {
      const n = teil.toLowerCase(), k = fitKey(teil), f = FORM.exec(n), mega = /^m(ega)?\\s/.test(n) && (ART[('mega ' + k + ' ' + ((/\\s([xyz])(\\s+ex)?$/.exec(n) || [])[1] || '')).trim()] || ART['mega ' + k]);
      for (const t of (f && ART[f[1]]) || mega || ART[k] || []) if (!out.includes(t)) out.push(t);
    }
    return out;
  }
  // Was die Karte nicht zeigt, z. B. „Käfer, Flug“ bei einer Pflanzenkarte von Smettbo; '' = nichts zu ergänzen
  const zusatz = (name, kartentyp, fitKey) => von(name, fitKey).filter(t => t !== KARTE[kartentyp]).map(t => DE[t]).join(', ');
  const api = { DE, ART, von, zusatz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Typen = api;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log(Object.keys(out).length, 'Einträge', 'ohne Zuordnung', miss, Object.keys(out).filter(k => k.startsWith('mega')).map(k => k + '=' + out[k]).join('; '));
