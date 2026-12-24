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
  const KANTO = ['bulbasaur', 'ivysaur', 'venusaur', 'charmander', 'charmeleon', 'charizard', 'squirtle', 'wartortle', 'blastoise'];
  const species = name => String(name || '').replace(/[\s-]+(ex|EX|GX|V|VMAX|VSTAR|V-UNION|BREAK|LV\.X)\b.*$/, '').trim().toLowerCase();

  // Schwierigkeit 2 (Version 42): neue IDs, damit leichter verdiente alte Orden nicht weiter zählen
  const LIST = [
    { id: 'h_same5', icon: '👯', title: 'Fünferpack', text: '5× dasselbe Pokémon', test: s => s.maxSame >= 5 },
    { id: 'h_same10', icon: '🎩', title: 'Zehnerpack', text: '10× dasselbe Pokémon', test: s => s.maxSame >= 10 },
    { id: 'h_same20', icon: '🖐️', title: 'Stapelweise', text: '20× dasselbe Pokémon', test: s => s.maxSame >= 20 },
    { id: 'h_type20', icon: '🔥', title: 'Typ-Fan', text: '20 Karten eines Typs', test: s => s.maxType >= 20 },
    { id: 'h_type40', icon: '⚡', title: 'Typ-Meister', text: '40 Karten eines Typs', test: s => s.maxType >= 40 },
    { id: 'h_types', icon: '🌈', title: 'Regenbogen', text: '10 Typen mit je mindestens 5 Karten', test: s => s.types5 >= 10 },
    { id: 'h_n50', icon: '🃏', title: 'Erste Schritte', text: '50 Karten gescannt', test: s => s.total >= 50 },
    { id: 'h_n250', icon: '📦', title: 'Sammler', text: '250 Karten gescannt', test: s => s.total >= 250 },
    { id: 'h_n500', icon: '💯', title: 'Fünfhunderter', text: '500 Karten gescannt', test: s => s.total >= 500 },
    { id: 'h_n1000', icon: '🏔️', title: 'Kartenberg', text: '1000 Karten gescannt', test: s => s.total >= 1000 },
    { id: 'h_secret', icon: '🤫', title: 'Geheimnisvoll', text: '5 Secret Rares', test: s => s.secret >= 5 },
    { id: 'h_trainer', icon: '🧢', title: 'Trainerstunde', text: '25 Trainerkarten', test: s => s.trainer >= 25 },
    { id: 'h_speed', icon: '⏱️', title: 'Fließband-Profi', text: '25 Karten in 2 Minuten', test: s => s.speed },
    { id: 'h_pika5', icon: '⚡', title: 'Pika!', text: '5 verschiedene Pikachus', test: s => s.pika >= 5 },
    { id: 'h_pika20', icon: '🐭', title: 'Pikachu-Fan', text: '20 verschiedene Pikachus', test: s => s.pika >= 20 },
    { id: 'h_pika35', icon: '🐭', title: 'Pikachu-Sammler', text: '35 verschiedene Pikachus', test: s => s.pika >= 35 },
    { id: 'h_pika50', icon: '👑', title: 'Pikachu-König', text: '50 verschiedene Pikachus', test: s => s.pika >= 50 },
    { id: 'h_leg25', icon: '🐉', title: 'Legendär', text: '25 verschiedene legendäre Pokémon', test: s => s.legends >= 25 },
    { id: 'champ', icon: '🏆', title: 'Champion', text: 'Deine Karte hat einen Kampf gewonnen', test: s => s.champ },
    // Sammeln
    { id: 'h_n2000', icon: '🗻', title: 'Kartenlawine', text: '2000 Karten gescannt', test: s => s.total >= 2000 },
    { id: 'h_same30', icon: '🔟', title: 'Klonarmee', text: '30× dasselbe Pokémon', test: s => s.maxSame >= 30 },
    { id: 'h_uniq100', icon: '📚', title: 'Vielfalt', text: '100 verschiedene Karten', test: s => s.uniq >= 100 },
    { id: 'h_uniq250', icon: '🗂️', title: 'Archivar', text: '250 verschiedene Karten', test: s => s.uniq >= 250 },
    { id: 'h_types11', icon: '🎨', title: 'Volle Palette', text: 'Alle 11 Typen mit je mindestens 10 Karten', test: s => s.types10 >= 11 },
    { id: 'h_type75', icon: '🌋', title: 'Typ-Großmeister', text: '75 Karten eines Typs', test: s => s.maxType >= 75 },
    { id: 'h_art3', icon: '🖌️', title: 'Kunstkenner', text: '3 Illustration Rares (1 goldener Stern)', test: s => s.art >= 3 },
    { id: 'h_sar3', icon: '🖼️', title: 'Meisterwerk', text: '3 Special Illustration Rares (2 goldene Sterne)', test: s => s.sar >= 3 },
    { id: 'h_art15', icon: '🏛️', title: 'Galerie', text: '15 Art Rares', test: s => s.art + s.sar >= 15 },
    { id: 'h_ex5', icon: '💠', title: 'Extra stark', text: '5 verschiedene ex-Karten', test: s => s.ex >= 5 },
    { id: 'h_ex15', icon: '💎', title: 'ex-Sammler', text: '15 verschiedene ex-Karten', test: s => s.ex >= 15 },
    { id: 'h_hp330', icon: '🦣', title: 'Schwergewicht', text: 'Karte mit mindestens 330 KP', test: s => s.maxHp >= 330 },
    { id: 'h_price100', icon: '💶', title: 'Wertstück', text: 'Karte mit mindestens 100 € Wert', test: s => s.maxPrice >= 100 },
    { id: 'h_value1000', icon: '💰', title: 'Schatzkiste', text: 'Karten im Wert von 1000 € gescannt', test: s => s.value >= 1000 },
    { id: 'h_leg5', icon: '✨', title: 'Legenden gesichtet', text: '5 verschiedene legendäre Pokémon', test: s => s.legends >= 5 },
    { id: 'h_leg40', icon: '🌌', title: 'Mythenjäger', text: '40 verschiedene legendäre Pokémon', test: s => s.legends >= 40 },
    { id: 'h_eevee', icon: '🦊', title: 'Evoli-Familie', text: 'Evoli und alle 8 Entwicklungen', test: s => s.eevee >= 9 },
    { id: 'h_kanto', icon: '🌱', title: 'Starter-Trio', text: 'Bisasam, Glumanda, Schiggy und alle ihre Entwicklungen', test: s => s.kanto >= 9 },
    { id: 'h_mews', icon: '🧬', title: 'Original & Klon', text: 'Je 3× Mew und Mewtu', test: s => s.mewN >= 3 && s.mewtwoN >= 3 },
    { id: 'h_speed50', icon: '🏎️', title: 'Turbo-Scanner', text: '50 Karten in 5 Minuten', test: s => s.speed20 },
    // Kampf
    { id: 'h_win10', icon: '🥇', title: 'Serienchampion', text: '10 Kämpfe gewonnen', test: s => s.wins >= 10 },
    { id: 'h_win25', icon: '🏟️', title: 'Arenaleiter', text: '25 Kämpfe gewonnen', test: s => s.wins >= 25 },
    { id: 'h_kills12', icon: '⚔️', title: 'Abräumer', text: 'Eine Karte besiegt 12 Pokémon in einem Kampf', test: s => s.maxKills >= 12 },
    { id: 'h_dmg2000', icon: '💥', title: 'Schadensmaschine', text: 'Eine Karte macht 2000 Schaden in einem Kampf', test: s => s.maxDmg >= 2000 },
    { id: 'h_ring10', icon: '🌀', title: 'Ringrichter', text: '10 Pokémon aus dem Ring gestoßen', test: s => s.rings >= 10 },
    { id: 'h_ring30', icon: '🚪', title: 'Rausschmeißer', text: '30 Pokémon aus dem Ring gestoßen', test: s => s.rings >= 30 },
    { id: 'h_mewwin', icon: '🎲', title: 'Wundertüte', text: 'Mew gewinnt 3 Kämpfe', test: s => s.mewWin >= 3 },
    { id: 'h_big60', icon: '🎪', title: 'Großes Turnier', text: 'Kampf mit mindestens 60 Pokémon', test: s => s.big }
  ];
  // Wanted: alle 5 Funde ein neuer Orden (5, 10, 15, …)
  function wantedOrden(k) { return { id: 'wanted' + k, icon: '🎯', title: 'Kopfgeldjäger ×' + k, text: k + ' Wanted-Karten gefunden' }; }
  function byId(id) {
    const m = /^wanted(\d+)$/.exec(id);
    return m ? wantedOrden(+m[1]) : LIST.find(o => o.id === id) || null;
  }

  // sessions: [{scans, cards, wantedFound, shared}], mine(session) -> filter(scan)
  function stats(sessions, mine) {
    const st = { total: 0, maxSame: 0, maxType: 0, types: 0, secret: 0, champ: false, trainer: 0, speed: false, types5: 0, types10: 0, pika: 0, legends: 0, wanted: 0,
      uniq: 0, art: 0, sar: 0, ex: 0, maxHp: 0, maxPrice: 0, value: 0, eevee: 0, kanto: 0, mew: false, mewtwo: false, mewN: 0, mewtwoN: 0, speed20: false,
      wins: 0, maxKills: 0, maxDmg: 0, rings: 0, mewWin: 0, big: false };
    const typeN = new Map(), pika = new Set(), leg = new Set(), uniq = new Set(), art = new Set(), sar = new Set(), ex = new Set(), eev = new Set(), kan = new Set();
    for (const s of sessions || []) {
      const own = (s.scans || []).filter(mine(s));
      const cards = s.cards || {};
      st.total += own.length;
      st.wanted += (s.wantedFound || []).length;
      for (const b of s.battles || []) {
        const W = b.winner ? [b.winner, ...(b.mates || [])].filter(w => mine(s)({ player: w.player })) : []; // Team und Tag-Team: ein Sieg, auch wenn mehrere eigene dabei sind
        if (W.length) { st.champ = true; st.wins++; if (W.some(w => species(w.en || w.name) === 'mew')) st.mewWin++; }
        if (b.n >= 60) st.big = true;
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
        if (sp === 'mew') { st.mew = true; st.mewN++; } if (sp === 'mewtwo') { st.mewtwo = true; st.mewtwoN++; }
        const cat = String(c.catEn || c.category || '');
        if (/^pok/i.test(cat) || (!cat && en)) {
          const k = species(en || c.name); if (k) same.set(k, (same.get(k) || 0) + 1);
        }
        for (const t of c.types || []) typeN.set(t, (typeN.get(t) || 0) + 1);
        const n = parseInt(c.localId, 10), tot = parseInt(c.total, 10);
        if (n && tot && n > tot) st.secret++;
        if (/trainer/i.test(cat)) st.trainer++;
        if (en && isPikachu(en)) pika.add(x.cardId);
        const l = en && legendOf(en); if (l) leg.add(l);
      }
      for (const v of same.values()) st.maxSame = Math.max(st.maxSame, v);
      const ts = own.filter(x => !x.bulk).map(x => x.t).filter(Boolean).sort((a, b) => a - b);
      for (let i = 24; i < ts.length && !st.speed; i++) if (ts[i] - ts[i - 24] <= 120000) st.speed = true;
      for (let i = 49; i < ts.length && !st.speed20; i++) if (ts[i] - ts[i - 49] <= 300000) st.speed20 = true;
    }
    for (const v of typeN.values()) st.maxType = Math.max(st.maxType, v);
    st.types = [...typeN.keys()].filter(t => TYPES.includes(t)).length;
    st.types5 = [...typeN].filter(([t, v]) => TYPES.includes(t) && v >= 5).length;
    st.types10 = [...typeN].filter(([t, v]) => TYPES.includes(t) && v >= 10).length;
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
