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
    { id: 'champ', icon: '🏆', title: 'Champion', text: 'Deine Karte hat einen Kampf gewonnen', test: s => s.champ }
  ];
  // Wanted: alle 5 Funde ein neuer Orden (5, 10, 15, …)
  function wantedOrden(k) { return { id: 'wanted' + k, icon: '🎯', title: 'Kopfgeldjäger ×' + k, text: k + ' Wanted-Karten gefunden' }; }
  function byId(id) {
    const m = /^wanted(\d+)$/.exec(id);
    return m ? wantedOrden(+m[1]) : LIST.find(o => o.id === id) || null;
  }

  // sessions: [{scans, cards, wantedFound, shared}], mine(session) -> filter(scan)
  function stats(sessions, mine) {
    const st = { total: 0, maxSame: 0, maxType: 0, types: 0, secret: false, champ: false, trainer: 0, speed: false, pika: 0, legends: 0, wanted: 0 };
    const typeN = new Map(), pika = new Set(), leg = new Set();
    for (const s of sessions || []) {
      const own = (s.scans || []).filter(mine(s));
      const cards = s.cards || {};
      st.total += own.length;
      st.wanted += (s.wantedFound || []).length;
      if ((s.battles || []).some(b => b.winner && mine(s)({ player: b.winner.player }))) st.champ = true;
      const same = new Map();
      for (const x of own) {
        const c = x.cardId ? cards[x.cardId] : null; if (!c) continue;
        const en = c.en || '';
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
    }
    for (const v of typeN.values()) st.maxType = Math.max(st.maxType, v);
    st.types = [...typeN.keys()].filter(t => TYPES.includes(t)).length;
    st.pika = pika.size; st.legends = leg.size;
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
