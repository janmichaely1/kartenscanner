// Orden (Achievements): reine Auswertung, ohne DOM. In Node testbar.
(function (root) {
  const TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Colorless', 'Fairy'];

  // Legendäre und mysteriöse Pokémon (englische Namen, Gen 1–9)
  const LEGEND = [
    'Articuno', 'Zapdos', 'Moltres', 'Mewtwo', 'Mew',
    'Raikou', 'Entei', 'Suicune', 'Lugia', 'Ho-Oh', 'Celebi',
    'Regirock', 'Regice', 'Registeel', 'Latias', 'Latios', 'Kyogre', 'Groudon', 'Rayquaza', 'Jirachi', 'Deoxys',
    'Uxie', 'Mesprit', 'Azelf', 'Dialga', 'Palkia', 'Heatran', 'Regigigas', 'Giratina', 'Cresselia', 'Phione', 'Manaphy', 'Darkrai', 'Shaymin', 'Arceus',
    'Victini', 'Cobalion', 'Terrakion', 'Virizion', 'Tornadus', 'Thundurus', 'Reshiram', 'Zekrom', 'Landorus', 'Kyurem', 'Keldeo', 'Meloetta', 'Genesect',
    'Xerneas', 'Yveltal', 'Zygarde', 'Diancie', 'Hoopa', 'Volcanion',
    'Type: Null', 'Silvally', 'Tapu Koko', 'Tapu Lele', 'Tapu Bulu', 'Tapu Fini', 'Cosmog', 'Cosmoem', 'Solgaleo', 'Lunala', 'Necrozma', 'Magearna', 'Marshadow', 'Zeraora', 'Meltan', 'Melmetal',
    'Zacian', 'Zamazenta', 'Eternatus', 'Kubfu', 'Urshifu', 'Zarude', 'Regieleki', 'Regidrago', 'Glastrier', 'Spectrier', 'Calyrex', 'Enamorus',
    'Wo-Chien', 'Chien-Pao', 'Ting-Lu', 'Chi-Yu', 'Koraidon', 'Miraidon', 'Walking Wake', 'Iron Leaves', 'Okidogi', 'Munkidori', 'Fezandipiti', 'Ogerpon', 'Terapagos', 'Pecharunt',
    'Gouging Fire', 'Raging Bolt', 'Iron Crown', 'Iron Boulder'
  ];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const LEG_RE = new RegExp('(?:^|[^A-Za-z])(' + LEGEND.slice().sort((a, b) => b.length - a.length).map(reEsc).join('|') + ')(?![A-Za-z])', 'i');
  function legendOf(name) {
    const m = String(name || '').match(LEG_RE); if (!m) return null;
    return LEGEND.find(l => l.toLowerCase() === m[1].toLowerCase()) || m[1];
  }
  const isPikachu = name => /(?:^|[^A-Za-z])Pikachu(?![A-Za-z])/i.test(String(name || ''));
  const EEVEE = ['eevee', 'vaporeon', 'jolteon', 'flareon', 'espeon', 'umbreon', 'leafeon', 'glaceon', 'sylveon'];
  const KANTO = ['bulbasaur', 'charmander', 'squirtle'];
  const species = name => String(name || '').replace(/[\s-]+(ex|EX|GX|V|VMAX|VSTAR|V-UNION|BREAK|LV\.X)\b.*$/, '').trim().toLowerCase();

  const LIST = [
    { id: 'same2', icon: '👯', title: 'Doppelt hält besser', text: '2× dasselbe Pokémon', test: s => s.maxSame >= 2 },
    { id: 'same3', icon: '🎩', title: 'Hattrick', text: '3× dasselbe Pokémon', test: s => s.maxSame >= 3 },
    { id: 'same5', icon: '🖐️', title: 'Fünferpack', text: '5× dasselbe Pokémon', test: s => s.maxSame >= 5 },
    { id: 'type5', icon: '🔥', title: 'Typ-Fan', text: '5 Karten eines Typs', test: s => s.maxType >= 5 },
    { id: 'type10', icon: '⚡', title: 'Typ-Meister', text: '10 Karten eines Typs', test: s => s.maxType >= 10 },
    { id: 'types', icon: '🌈', title: 'Regenbogen', text: 'Karten von 10 verschiedenen Typen', test: s => s.types >= 10 },
    { id: 'n10', icon: '🃏', title: 'Erste Schritte', text: '10 Karten gescannt', test: s => s.total >= 10 },
    { id: 'n50', icon: '📦', title: 'Sammler', text: '50 Karten gescannt', test: s => s.total >= 50 },
    { id: 'n100', icon: '💯', title: 'Hunderter', text: '100 Karten gescannt', test: s => s.total >= 100 },
    { id: 'n250', icon: '🏔️', title: 'Kartenberg', text: '250 Karten gescannt', test: s => s.total >= 250 },
    { id: 'secret', icon: '🤫', title: 'Geheimnisvoll', text: 'Erste Secret Rare', test: s => s.secret },
    { id: 'trainer5', icon: '🧢', title: 'Trainerstunde', text: '5 Trainerkarten', test: s => s.trainer >= 5 },
    { id: 'speed', icon: '⏱️', title: 'Fließband-Profi', text: '10 Karten in 2 Minuten', test: s => s.speed },
    { id: 'pika1', icon: '⚡', title: 'Pika!', text: 'Erstes Pikachu', test: s => s.pika >= 1 },
    { id: 'pika10', icon: '🐭', title: 'Pikachu-Fan', text: '10 verschiedene Pikachus', test: s => s.pika >= 10 },
    { id: 'pika20', icon: '🐭', title: 'Pikachu-Sammler', text: '20 verschiedene Pikachus', test: s => s.pika >= 20 },
    { id: 'pika30', icon: '👑', title: 'Pikachu-König', text: '30 verschiedene Pikachus', test: s => s.pika >= 30 },
    { id: 'leg10', icon: '🐉', title: 'Legendär', text: '10 verschiedene legendäre Pokémon', test: s => s.legends >= 10 },
    { id: 'champ', icon: '🏆', title: 'Champion', text: 'Deine Karte hat einen Kampf gewonnen', test: s => s.champ },
    // Sammeln
    { id: 'n500', icon: '🗻', title: 'Kartenlawine', text: '500 Karten gescannt', test: s => s.total >= 500 },
    { id: 'same10', icon: '🔟', title: 'Zehnerpack', text: '10× dasselbe Pokémon', test: s => s.maxSame >= 10 },
    { id: 'uniq25', icon: '📚', title: 'Vielfalt', text: '25 verschiedene Karten', test: s => s.uniq >= 25 },
    { id: 'uniq75', icon: '🗂️', title: 'Archivar', text: '75 verschiedene Karten', test: s => s.uniq >= 75 },
    { id: 'types11', icon: '🎨', title: 'Volle Palette', text: 'Karten von allen 11 Typen', test: s => s.types >= 11 },
    { id: 'type20', icon: '🌋', title: 'Typ-Großmeister', text: '20 Karten eines Typs', test: s => s.maxType >= 20 },
    { id: 'art1', icon: '🖌️', title: 'Kunstkenner', text: 'Erste Illustration Rare (1 goldener Stern)', test: s => s.art >= 1 },
    { id: 'sar1', icon: '🖼️', title: 'Meisterwerk', text: 'Erste Special Illustration Rare (2 goldene Sterne)', test: s => s.sar >= 1 },
    { id: 'art5', icon: '🏛️', title: 'Galerie', text: '5 Art Rares', test: s => s.art + s.sar >= 5 },
    { id: 'ex1', icon: '💠', title: 'Extra stark', text: 'Erste ex-Karte', test: s => s.ex >= 1 },
    { id: 'ex5', icon: '💎', title: 'ex-Sammler', text: '5 verschiedene ex-Karten', test: s => s.ex >= 5 },
    { id: 'hp300', icon: '🦣', title: 'Schwergewicht', text: 'Karte mit mindestens 300 KP', test: s => s.maxHp >= 300 },
    { id: 'price20', icon: '💶', title: 'Wertstück', text: 'Karte mit mindestens 20 € Wert', test: s => s.maxPrice >= 20 },
    { id: 'value100', icon: '💰', title: 'Schatzkiste', text: 'Karten im Wert von 100 € gescannt', test: s => s.value >= 100 },
    { id: 'leg1', icon: '✨', title: 'Legende gesichtet', text: 'Erstes legendäres Pokémon', test: s => s.legends >= 1 },
    { id: 'leg20', icon: '🌌', title: 'Mythenjäger', text: '20 verschiedene legendäre Pokémon', test: s => s.legends >= 20 },
    { id: 'eevee', icon: '🦊', title: 'Evoli-Familie', text: '5 verschiedene aus Evolis Familie', test: s => s.eevee >= 5 },
    { id: 'kanto', icon: '🌱', title: 'Starter-Trio', text: 'Bisasam, Glumanda und Schiggy', test: s => s.kanto >= 3 },
    { id: 'mews', icon: '🧬', title: 'Original & Klon', text: 'Mew und Mewtu', test: s => s.mew && s.mewtwo },
    { id: 'speed20', icon: '🏎️', title: 'Turbo-Scanner', text: '20 Karten in 3 Minuten', test: s => s.speed20 },
    // Kampf
    { id: 'win3', icon: '🥇', title: 'Serienchampion', text: '3 Kämpfe gewonnen', test: s => s.wins >= 3 },
    { id: 'win10', icon: '🏟️', title: 'Arenaleiter', text: '10 Kämpfe gewonnen', test: s => s.wins >= 10 },
    { id: 'kills5', icon: '⚔️', title: 'Abräumer', text: 'Eine Karte besiegt 5 Pokémon in einem Kampf', test: s => s.maxKills >= 5 },
    { id: 'dmg800', icon: '💥', title: 'Schadensmaschine', text: 'Eine Karte macht 800 Schaden in einem Kampf', test: s => s.maxDmg >= 800 },
    { id: 'ring1', icon: '🌀', title: 'Ringrichter', text: 'Ein Pokémon aus dem Ring gestoßen', test: s => s.rings >= 1 },
    { id: 'ring5', icon: '🚪', title: 'Rausschmeißer', text: '5 Pokémon aus dem Ring gestoßen', test: s => s.rings >= 5 },
    { id: 'mewwin', icon: '🎲', title: 'Wundertüte', text: 'Mew gewinnt einen Kampf', test: s => s.mewWin },
    { id: 'big30', icon: '🎪', title: 'Großes Turnier', text: 'Kampf mit mindestens 30 Pokémon', test: s => s.big }
  ];
  // Wanted: alle 5 Funde ein neuer Orden (5, 10, 15, …)
  function wantedOrden(k) { return { id: 'wanted' + k, icon: '🎯', title: 'Kopfgeldjäger ×' + k, text: k + ' Wanted-Karten gefunden' }; }
  function byId(id) {
    const m = /^wanted(\d+)$/.exec(id);
    return m ? wantedOrden(+m[1]) : LIST.find(o => o.id === id) || null;
  }

  // sessions: [{scans, cards, wantedFound, shared}], mine(session) -> filter(scan)
  function stats(sessions, mine) {
    const st = { total: 0, maxSame: 0, maxType: 0, types: 0, secret: false, champ: false, trainer: 0, speed: false, pika: 0, legends: 0, wanted: 0,
      uniq: 0, art: 0, sar: 0, ex: 0, maxHp: 0, maxPrice: 0, value: 0, eevee: 0, kanto: 0, mew: false, mewtwo: false, speed20: false,
      wins: 0, maxKills: 0, maxDmg: 0, rings: 0, mewWin: false, big: false };
    const typeN = new Map(), pika = new Set(), leg = new Set(), uniq = new Set(), art = new Set(), sar = new Set(), ex = new Set(), eev = new Set(), kan = new Set();
    for (const s of sessions || []) {
      const own = (s.scans || []).filter(mine(s));
      const cards = s.cards || {};
      st.total += own.length;
      st.wanted += (s.wantedFound || []).length;
      for (const b of s.battles || []) {
        if (b.winner && mine(s)({ player: b.winner.player })) { st.champ = true; st.wins++; if (species(b.winner.en || b.winner.name) === 'mew') st.mewWin = true; }
        if (b.n >= 30) st.big = true;
        for (const p of b.pl || []) if (mine(s)({ player: p.player })) { st.maxKills = Math.max(st.maxKills, p.kills || 0); st.maxDmg = Math.max(st.maxDmg, p.dmg || 0); st.rings += p.rings || 0; }
      }
      const same = new Map();
      for (const x of own) {
        const c = x.cardId ? cards[x.cardId] : null; if (!c) continue;
        const en = c.en || '';
        uniq.add(x.cardId);
        const rar = String(c.rarEn || c.rarity || '').toLowerCase();
        if (/special illustration/.test(rar)) sar.add(x.cardId); else if (/illustration/.test(rar)) art.add(x.cardId);
        if (/(^|[\s-])ex$/i.test(String(en || c.name).trim())) ex.add(x.cardId);
        st.maxHp = Math.max(st.maxHp, c.hp || 0);
        if (c.price != null) { st.maxPrice = Math.max(st.maxPrice, c.price); st.value += c.price; }
        const sp = species(en || c.name);
        if (EEVEE.includes(sp)) eev.add(sp);
        if (KANTO.includes(sp)) kan.add(sp);
        if (sp === 'mew') st.mew = true; if (sp === 'mewtwo') st.mewtwo = true;
        const cat = String(c.catEn || c.category || '');
        if (/^pok/i.test(cat) || (!cat && en)) {
          const k = species(en || c.name); if (k) same.set(k, (same.get(k) || 0) + 1);
        }
        for (const t of c.types || []) typeN.set(t, (typeN.get(t) || 0) + 1);
        const n = parseInt(c.localId, 10), tot = parseInt(c.total, 10);
        if (n && tot && n > tot) st.secret = true;
        if (/trainer/i.test(cat)) st.trainer++;
        if (en && isPikachu(en)) pika.add(x.cardId);
        const l = en && legendOf(en); if (l) leg.add(l);
      }
      for (const v of same.values()) st.maxSame = Math.max(st.maxSame, v);
      const ts = own.map(x => x.t).filter(Boolean).sort((a, b) => a - b);
      for (let i = 9; i < ts.length && !st.speed; i++) if (ts[i] - ts[i - 9] <= 120000) st.speed = true;
      for (let i = 19; i < ts.length && !st.speed20; i++) if (ts[i] - ts[i - 19] <= 180000) st.speed20 = true;
    }
    for (const v of typeN.values()) st.maxType = Math.max(st.maxType, v);
    st.types = [...typeN.keys()].filter(t => TYPES.includes(t)).length;
    st.pika = pika.size; st.legends = leg.size;
    st.uniq = uniq.size; st.art = art.size; st.sar = sar.size; st.ex = ex.size; st.eevee = eev.size; st.kanto = kan.size;
    return st;
  }
  // Alle Orden-IDs, die nach diesen Daten verdient sind
  function earned(sessions, mine) {
    const st = stats(sessions, mine);
    const ids = LIST.filter(o => o.test(st)).map(o => o.id);
    for (let k = 5; k <= st.wanted; k += 5) ids.push('wanted' + k);
    return ids;
  }

  const api = { LIST, TYPES, LEGEND, legendOf, isPikachu, stats, earned, byId };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Orden = api;
})(typeof self !== 'undefined' ? self : this);
