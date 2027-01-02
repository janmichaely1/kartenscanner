// Cardlocke: Spielregeln eines Runs (ohne DOM, in Node testbar).
// Ein Run: Team aus höchstens 5 Karten aus den Session-Sets, Stufe für Stufe gegen stärkere Gegner.
(function (root) {
  const B = typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.Battle; // Seltenheit, Schaden-Fix, Bonusse wie im Kampf
  const OR = typeof module !== 'undefined' && module.exports ? require('./orden.js') : root.Orden; // Liste der legendären und mysteriösen Pokémon
  const TY = typeof module !== 'undefined' && module.exports ? require('./typen.js') : root.Typen; // echte Typen (die in Klammern stehen)
  const LI = typeof module !== 'undefined' && module.exports ? require('./liga.js') : root.Liga; // Top 4 und Champions
  const LG = typeof module !== 'undefined' && module.exports ? require('./legende.js') : root.Legende; // LEGENDE-Karten aus zwei Hälften
  const EV = typeof module !== 'undefined' && module.exports ? require('./evo.js') : root.Evo; // echte Entwicklungsreihen
  const AL = typeof module !== 'undefined' && module.exports ? require('./alter.js') : root.Alter; // Erscheinungsjahr der Karten
  const ST = typeof module !== 'undefined' && module.exports ? require('./skilltree.js') : root.Skilltree; // Skilltree: Energien schalten Skills frei
  const GR = typeof module !== 'undefined' && module.exports ? require('./grabung.js') : root.Grabung; // Expedition ins Unterirdische
  const BAS = typeof module !== 'undefined' && module.exports ? require('./basis.js') : root.Basis; // Geheimbasis
  const SM = typeof module !== 'undefined' && module.exports ? require('./schmiede.js') : root.Schmiede; // Edelsteine: Granforgita und Zobiris
  const TZ = typeof module !== 'undefined' && module.exports ? require('./tanz.js') : root.Tanz; // Pandirs Tanz
  const ALP = typeof module !== 'undefined' && module.exports ? require('./alph.js') : root.Alph; // Alph-Ruinen
  const TRIO = typeof module !== 'undefined' && module.exports ? require('./trio.js') : root.Trio; // Raikou, Entei, Suicune
  const LATI = typeof module !== 'undefined' && module.exports ? require('./lati.js') : root.Lati; // Latias und Latios
  const UR = typeof module !== 'undefined' && module.exports ? require('./urzeit.js') : root.Urzeit; // Groudon gegen Kyogre
  const FO = typeof module !== 'undefined' && module.exports ? require('./fossil.js') : root.Fossil, FD = typeof module !== 'undefined' && module.exports ? require('./fossil-daten.js') : root.FossilDaten; // Fossil-Labor
  const AU = typeof module !== 'undefined' && module.exports ? require('./auftrag.js') : root.Auftrag; // Aufträge
  const AG = typeof module !== 'undefined' && module.exports ? require('./angeln.js') : root.Angeln; // Barschwa angeln: Regeln und Karten
  const SF = typeof module !== 'undefined' && module.exports ? require('./safari.js') : root.Safari; // Safari-Zone: Regeln des Wurfspiels
  const MAX_TEAM = 5, MAX_BANK = 3, MAX_FOES = 6, GYM_MIN = 2, GYM_MAX = 6, START_LEVEL = 3, FIGHT_MAX = 60, SCAN_BOOST = 1.1;
  const STAR_CHANCE = [1, 0.12 / 0.33, 0.015 / 0.075]; // Art Rare deutlich seltener (mal Lila 0,33 = 12 %), Super Art Rare noch viel seltener (mal Gold 0,075 = 1,5 %, bis v855 2 %, bis v707 2,5 %, Wunsch des Nutzers)
  const TIER_CHANCE = [1, 1, 0.9, 0.45, 0.33, 0.075]; // je Rahmenfarbe: grau, grün, blau, gelb, lila, gold (bis v855 lila 40 %, gold 15 %; v174: ab gelb halbiert; v175: Rare wieder 90 %; Common/Uncommon = 100 %)
  const EX_CHANCE = 0.4; // bis v855 60 %. v174: ex, V, VMAX, VSTAR, GX ohne besondere Seltenheit (bis gelber Rahmen) als eigene Kategorie
  const MEGA_ATK_CHANCE = 0.25; // Mega Attack Rare: etwas seltener als andere lila Karten (bis v855 35 %, bis v707 40 %, Wunsch des Nutzers)
  const isExV = c => !!c.ex || /double rare|holo rare v(max|star)?$/i.test(c.rarEn || c.rar || '') || /[\s-](ex|EX|GX|V|VMAX|VSTAR|V-UNION)$/.test(String(c.en || c.name || '').trim());
  // Classic Collection (Celebrations und 30 Jahre): 60 % seltener (Wunsch des Nutzers), bei der Kartenwahl fest 5 % einer Common (bis v855 6 %).
  // RGB-Mew (Rot, Grün, Blau): ein Drittel so oft wie andere Super Art Rares (0,5 % einer Common, bis v855 1 %)
  const CLASSIC_CHANCE = 0.4, CLASSIC_CARD = 0.05, RGB_CHANCE = 1 / 3, RGB_FREMD = 0.001, isClassic = c => /classic collection/i.test(c.rarEn || c.rar || '') || /^(cel25c+|30th-c)-/i.test(c.id || ''), classicMul = c => c.rgbFremd ? RGB_FREMD : B.isRgbMew(c) ? RGB_CHANCE : isClassic(c) ? CLASSIC_CHANCE : 1;
  // Ist „30 Jahre“ nicht gewählt, kommen die drei RGB-Mews trotzdem in jedem Run vor, mit 0,1 % einer Common (Jan, 01.01.2027). Sie tragen dann rgbFremd und stehen nicht in der Rangliste, sondern daneben (ranked.rgb),
  // damit Arenaleiter, Trainer und Sondertöpfe (Typ, Gold, Safari) bei den Sets der Session bleiben. mitRgb mischt sie dort dazu, wo sie vorkommen dürfen
  const RGB_IDS = ['30th-R', '30th-G', '30th-B'], mitRgb = (L, ranked, ok) => { const X = (ranked.rgb || []).filter(c => !ok || ok(c)); return X.length && L.length ? [...L, ...X] : L; };
  const ohneRgb = L => (L || []).filter(c => !B.isRgbMew(c)); // Gegner haben nie ein RGB-Mew, auch keine Arenaleiter, Trainer oder Geister (Jan, 01.01.2027)
  // Häufigkeit einer Karte im Vergleich zu einer Common
  function cardChance(c) {
    if (c.rgbFremd) return RGB_FREMD;
    const r = c.rarEn || c.rar, t = rarTier(r);
    if (t <= 3 && !(c.stars > 0) && isExV(c)) return EX_CHANCE;
    if (/mega attack/i.test(r || '')) return MEGA_ATK_CHANCE;
    if (t === 5 && !c.stars && !B.isBwr(r) && isClassic(c)) return CLASSIC_CARD; // unabhängig vom Wert der Goldkarten
    return (B.isBwr(r) ? STAR_CHANCE[2] : STAR_CHANCE[c.stars || 0] ?? 1) * TIER_CHANCE[t] * classicMul(c);
  }
  // Eine Karte aus L ziehen, jede so oft wie bei der Kartenwahl (Händler, Wundertausch, auch der am Glücksautomaten; bis v895 zählte dort nur Classic Collection und RGB-Mew; Jan, 01.01.2027)
  // Die Skills für legendäre und epische Karten zählen mit (seltenMul), auch alles, was später dazukommt
  const pickSelten = (L, rnd, run) => { const g = seltenMul(run), w = c => (g[rarTier(c.rarEn || c.rar)] || 1) * cardChance(c); let x = rnd() * L.reduce((a, c) => a + w(c), 0), i = 0; while (i < L.length - 1 && (x -= w(L[i])) >= 0) i++; return L[i]; };
  const SHINY_RATE = 0.004, EVENT_RATE = 0.1, EVENT_STEP = 0.2, GYM_RATE = 0.15, GYM_STEP = 0.015, EVENT_FROM = 3, GYM_FROM = 7, ELITE_FROM = 20, ELITE_RATE = 0.02, ELITE_HP = 4, ELITE_LV_MUL = 1.5, TRADE_SPAN = 0.08;
  const RIVAL_FROM = 10, RIVAL_RATE = 0.056; // Rivalen: ab Stufe 10 zu 5,6 % pro gewonnener Stufe (v579: 10 % mehr Trainerkämpfe, vorher 5 %), unabhängig von den übrigen Events
  // Anteile der Events in Kanto in % (Liste von Jan, 1.1.2027): auf allen Stufen gleich, Summe je 100. [bis Stufe 49, ab Stufe 50, ab Stufe 100], es zählt die angezeigte Stufe. Das Pokémon-Center (shop) hat 18, weil es dem Fossil-Labor rund 3 abgibt (rollEvent)
  const EVENT_LATE = 50, EVENT_END = 100;
  const EVENT_PCT = { fossil: [0, 0, 0] /* eigene Regel: fossilDran */, shop: [18, 18, 18], safari: [3, 3, 3], stone: [7.5, 7.5, 7.5], attack: [5, 5, 5], wonder: [5, 5, 5], trader: [5, 5, 5], wheel: [7.5, 7.5, 7.5], slot: [10, 10, 10], daycare: [5, 5, 5], booster: [5, 5, 5], rocket: [5, 5, 5], flunschlik: [1, 1, 0], weg: [0, 0, 1], /* ab Stufe 100 kommen die Mogelbäume statt Flunschlik (Jan, 30.12.2026) */ legend: [4, 4, 4], berries: [5, 5, 5], find: [7, 7, 7], plant: [7, 7, 7], schmiede: [0, 0, 0], alph: [0, 0, 0], trick: [0, 0, 0], urzeit: [0, 0, 0], basis: [0, 0, 0] /* Geheimbasis: eigene Regel, BAS.anteil in rollEvent */, tanz: [0, 0, 0], /* Granforgita und Zobiris, Alph-Ruinen, Trickhaus: erst ab Johto oder Hoenn (REGION_PCT) */ angeln: [0, 0, 0] /* Barschwa angeln: nur Hoenn (HOENN_PCT) */ };
  const EVENTS = Object.keys(EVENT_PCT), RADAR_MUL = 1.5; // Itemradar: steht absichtlich ohne Zahl im Spiel
  // Regionen (Jan, 31.12.2026): Nach dem ersten Champion reist ein Nuzlocke-Run nach Johto (reisen), im normalen Modus endet er dort. run.region: ab 2 gesetzt, run.regAb: Stufe der Ankunft, run.regLv: Gegner-Level bei der Ankunft (schon halbiert, ungerundet)
  // Sinnoh folgt später: hier ergänzen. Bis dahin bleibt der Run nach dem dritten Champion in Hoenn
  const REGIONEN = { 1: 'Kanto', 2: 'Johto', 3: 'Hoenn' }, REGION_MAX = 3, regionVon = run => (run && run.region) || 1;
  // spaet: Arenen und Mogelbäume, die es bis v789 ab Stufe 100 gab, kommen jetzt ab Region 2. Der normale Modus verlässt Kanto nie, dort bleibt es bei Stufe 100
  const spaet = (run, stage = run ? run.stage : 1) => regionVon(run) > 1 || (stage >= EVENT_END && !(run && run.mode === 'nuzlocke'));
  // Anteile der Events ab Johto in % (Jan, 31.12.2026), Summe 100: Steine 5 und Wundertausch 2 (Jan, 01.01.2027), keine legendäre Begegnung (dafür Raikou, Entei und Suicune), das Pokémon-Center (shop) bekommt den Rest
  const JOHTO_PCT = { shop: 18 /* davon rund 3 fürs Fossil-Labor */, stone: 5, attack: 10, wheel: 7.5, slot: 7.5, plant: 7, wonder: 2, trader: 5, daycare: 5, rocket: 5, berries: 5, booster: 5, find: 7 /* wie in Kanto: 2 vom Fossil-Labor (Jan, 01.01.2027) */, schmiede: 5, alph: 5, weg: 1 }, SCHMIEDE_AB = 2, ZOB_AB = 3; // Zobiris kommt erst ab Hoenn (Jan, 01.01.2027), bis dahin trifft man nur Granforgita
  // Anteile in Hoenn in % (Jan, 01.01.2027), Summe 100: wie Johto, aber ohne Alph-Ruinen und ohne Mogelbäume (Jan, 02.01.2027), dafür das Trickhaus mit 5 und Barschwa angeln mit 3. Pokémon-Center 15. Groudon gegen Kyogre 3 (Jan, 02.01.2027), dafür Attacke 7 statt 10 (von Claude gewählt). Granforgita und Zobiris (schmiede) teilen sich ihre 5. Extra: Platten, Kammern und Sterne
  const HOENN_PCT = { shop: 15, stone: 5, attack: 7, wheel: 7.5, slot: 7.5, plant: 7, wonder: 2, trader: 5, daycare: 5, rocket: 5, berries: 5, booster: 5, find: 5, schmiede: 5, trick: 5, urzeit: 3, angeln: 3, tanz: 3 /* Pandirs Tanz, vom Pokémon-Center (Jan, 02.01.2027) */ }, REGION_PCT = { 2: JOHTO_PCT, 3: HOENN_PCT };
  const eventPct = (k, stage, run) => regionVon(run) > 1 ? (REGION_PCT[regionVon(run)] || HOENN_PCT)[k] || 0 : run && (k === 'weg' || k === 'flunschlik') ? (k === 'weg') === spaet(run, stage) ? 1 : 0 : EVENT_PCT[k][stage >= EVENT_END ? 2 : stage >= EVENT_LATE ? 1 : 0];
  function pickEvent(rnd, stage, bad, mul, run) { // bad(k): gerade gesperrt, die übrigen teilen sich den Anteil. Nichts übrig: null · mul: { Event: so viel mal so oft }, genau, den Rest geben die anderen ab
    const L = EVENTS.filter(k => eventPct(k, stage, run) > 0 && !(bad && bad(k))), w = k => eventPct(k, stage, run), sum = L.reduce((a, k) => a + w(k), 0), M = L.filter(k => mul && mul[k] > 1);
    const mehr = M.reduce((a, k) => a + mul[k] * w(k), 0), rest = sum - M.reduce((a, k) => a + w(k), 0), f = M.length && rest > 0 && mehr < sum ? (sum - mehr) / rest : 1, g = k => f === 1 ? w(k) : M.includes(k) ? mul[k] * w(k) : f * w(k);
    let x = rnd() * sum;
    for (const k of L) if ((x -= g(k)) < 0) return k;
    return L[L.length - 1] || null;
  }
  // Pause (Wunsch des Nutzers): Was gerade kam, kommt in den nächsten 5 gewonnenen Stufen nicht wieder. 'duel' = Rivale und Arenaleiter zusammen.
  // Gezählt werden Siege, nicht die Stufe: Die fällt nach einer Niederlage zurück
  const REST = 5, REST_DUEL = 4; // REST_DUEL: nach Arenaleiter oder Rivale (Jan, 02.01.2027; davor 5)
  const resting = (run, k) => { const w = (run.seen || {})[k]; return w != null && run.wins - w <= (k === 'duel' ? REST_DUEL : REST); };
  const markSeen = (run, k) => { (run.seen = run.seen || {})[k] = run.wins; };
  // Karte per Index: 0, 1, … = Team; −1, −2, … = Pokéball (Bank)
  const at = (run, idx) => idx < 0 ? (run.bank || [])[-1 - idx] : run.team[idx];
  function setAt(run, idx, m) { if (idx < 0) run.bank[-1 - idx] = m; else run.team[idx] = m; }
  function dropAt(run, idx) { if (idx < 0) run.bank.splice(-1 - idx, 1); else run.team.splice(idx, 1); }
  const WHEEL = ['up1', 'up2', 'energy', 'up1', 'skull', 'up5', 'energy', 'item', 'up2', 'energy', 'up3', 'x2', 'energy', 'egg']; // Glücksrad: 14 gleich große Felder (Reihenfolge wie SEG in rad.js)
  const WHEEL_UP = { up1: 1, up2: 2, up3: 3, up5: 5 }, wheelPlus = run => regionVon(run) - 1; // Level-Felder in Kanto, je Region danach 1 Level mehr (Jan, 01.01.2027)
  const NORMAL_RAR = new Set(['Common', 'Uncommon', 'Rare', 'Rare Holo', 'None']);
  const ATK_KEYS = ['fire', 'water', 'ice', 'grass', 'electric', 'psychic', 'fighting', 'dark', 'metal', 'dragon', 'normal', 'fairy'];

  // Entwicklungssteine je Typ (englische Typnamen wie in den Kartendaten)
  const STONES = {
    Fire: 'Feuerstein', Water: 'Wasserstein', Grass: 'Blattstein', Lightning: 'Donnerstein', Psychic: 'Mondstein', Fighting: 'Kampfstein',
    Darkness: 'Finsterstein', Metal: 'Metallstein', Dragon: 'Drachenstein', Colorless: 'Funkelstein', Fairy: 'Glitzerstein'
  };
  // Arenaleiter: je Typ ein Charakter. card = echte Trainerkarte als Bild (TCGdex: Serie/Set/Nummer), noch ohne Zusatzfähigkeit
  const GYMS = {
    Fire: { name: 'Glutfried', card: 'xy/xy2/88', title: 'der Funkenschmied', emoji: '🔥', badge: 'Glutorden', quote: 'Mein Amboss ist heiß, deine Karten sind es gleich auch!', win: 'Du hast mein Feuer gelöscht. Respekt!', lose: 'Zu Asche verbrannt. Komm abgekühlt wieder.' },
    Water: { name: 'Kate', card: 'swsh/swsh4/183', title: 'die Gezeitenkapitänin', emoji: '🌊', badge: 'Gezeitenorden', quote: 'Leinen los! Gegen die Flut kommt keiner an.', win: 'Du segelst gegen den Wind. Nimm den Orden!', lose: 'Von der Welle verschluckt.' },
    Grass: { name: 'Silvana', card: 'swsh/swsh10/184', title: 'die Gärtnerin der Wildnis', emoji: '🌿', badge: 'Dornenorden', quote: 'Meine Ranken wachsen schneller, als du ziehen kannst.', win: 'Du hast meinen Garten gestutzt.', lose: 'Überwuchert. Zurück zu den Wurzeln!' },
    Lightning: { name: 'Major Bob', card: 'me/me01/170', title: 'der Starkstrom-Rocker', emoji: '⚡', badge: 'Starkstromorden', quote: 'Bühne frei! Heute gibt’s 10.000 Volt auf die Ohren.', win: 'Kurzschluss! Du rockst.', lose: 'Gegrillt. Zugabe gibt’s nicht.' },
    Psychic: { name: 'Astrid', card: 'xy/g1/66', title: 'die Mondseherin', emoji: '🔮', badge: 'Mondorden', quote: 'Ich habe deinen Zug schon gesehen, bevor du ihn denkst.', win: 'Das … hatten die Sterne nicht verraten.', lose: 'Genau so, wie ich es vorhergesehen habe.' },
    Fighting: { name: 'Mastrich', card: 'swsh/swsh5/163', title: 'der eiserne Dojo-Lehrer', emoji: '🥋', badge: 'Faustorden', quote: 'Hundert Liegestütze vor dem Frühstück. Bist du bereit?', win: 'Gute Haltung, starker Schlag. Verbeugung!', lose: 'Mehr Training, weniger Reden!' },
    Darkness: { name: 'Astor', card: 'me/me02/120', title: 'der Schattenfürst', emoji: '🌑', badge: 'Schattenorden', quote: 'Wenn das Licht ausgeht, gehöre ich dir … nicht.', win: 'Du hast Licht in meine Halle gebracht.', lose: 'Verschluckt von der Finsternis.' },
    Metal: { name: 'Ingrid Stahlheim', card: 'swsh/swsh12/195', title: 'die Maschinenbauerin', emoji: '⚙️', badge: 'Zahnradorden', quote: 'Präzision schlägt Glück. Jedes Mal.', win: 'Ein Fehler in meiner Rechnung. Gut gemacht.', lose: 'Zerlegt in Einzelteile.' },
    Dragon: { name: 'Dracena', card: 'sv/sv08/231', title: 'die Hüterin der Drachen', emoji: '🐉', badge: 'Drachenorden', quote: 'Seit tausend Jahren hat niemand meinen Hort betreten.', win: 'Die Drachen verneigen sich vor dir.', lose: 'Der Hort bleibt verschlossen.' },
    Colorless: { name: 'Opa Norbert', card: 'sv/sv06/203', title: 'der Alleskönner', emoji: '🧓', badge: 'Alltagsorden', quote: 'Früher hatten wir keine Typen. Und wir haben trotzdem gewonnen!', win: 'Hach, die Jugend von heute. Stark!', lose: 'Erfahrung schlägt Jugend, Kindchen.' },
    Fairy: { name: 'Violette', card: 'me/me03/110', title: 'die Glitzerkönigin', emoji: '🧚', badge: 'Glitzerorden', quote: 'Glitzer ist kein Spielzeug. Glitzer ist eine Waffe.', win: 'Uff. Du bist ja glitzernder als ich!', lose: 'Bezaubert und besiegt.' }
  };

  // Trainer: genau einer pro Run, zu Beginn gewählt, unabhängig von den Sets. Der Effekt gilt den ganzen Run.
  // start: Startwahl {type, picks: wie viele Karten nacheinander, all: alle 3 des Angebots, level} · fixed: fester Starter statt Wahl
  const TCG = 'https://assets.tcgdex.net/';
  // Fähigkeit der Arenaleiter: meist dieselbe wie beim Trainer ihres Typs (Glutfried, Kate, Mastrich, Astor und Norbert haben eigene, siehe trainerMods), gilt für ihr Team
  const GYM_FX = {
    Fire: ['glutfried', 'Geht eins seiner Pokémon K.o., explodiert es und verbrennt alle Getroffenen.'],
    Water: ['kate', 'Wasser-Attacken sind größer und mächtiger.'],
    Grass: ['erika', 'Pflanzen-Pokémon haben 30\u00a0% mehr KP.'],
    Lightning: ['volkner', 'Treffer lösen zu 15\u00a0% zusätzlich Kettenblitz aus.'],
    Psychic: ['sabrina', 'Attacken lassen Getroffene zu 10\u00a0% für 1,5 s schweben.'],
    Fighting: ['mastrich', 'Attacken mit Rückstoß schleudern zu 50\u00a0% weg.'],
    Darkness: ['astor', 'Gift verlangsamt, solange es wirkt.'],
    Metal: ['jasmin', 'Der erste Treffer prallt an jedem Metall-Pokémon ab.'],
    Dragon: ['siegfried', 'Effekte halten bei Drachen-Pokémon nur halb so lang.'],
    Colorless: ['norbert', 'Farblose Attacken laden 10\u00a0% schneller.'],
    Fairy: ['nurse', 'Das erste Pokémon unter 25\u00a0% KP wird einmal voll geheilt.']
  };
  for (const t in GYMS) [GYMS[t].tr, GYMS[t].fx] = GYM_FX[t];
  // Weitere Arenaleiter eines Typs (run.gym.who): teilen sich Platz und Orden mit dem Leiter ihres Typs, alle gleich oft. pair = Pokémon, die immer im Team sind: aus den Sets, fehlen sie dort, aus extra. real = Typ aus den Spielen, der zuerst drankommt (wie bei den Top 4)
  const isLunatone = c => /\b(lunatone|lunastein)\b/i.test((c?.en || '') + ' ' + (c?.name || '')), isSolrock = c => /\b(solrock|sonnfel)\b/i.test((c?.en || '') + ' ' + (c?.name || ''));
  const lsCard = (id, luna, type, hp, dmg, atk, atkEn, weak, rarEn) => ({ id, name: luna ? 'Lunastein' : 'Sonnfel', en: luna ? 'Lunatone' : 'Solrock', img: TCG + 'de/' + id.replace(/^([a-z]+)([\d.]+)-/, '$1/$1$2/') + '/low.webp', type, hp, dmg, atk, atkEn, retreat: 1, weak: [weak], resist: weak === 'Darkness' ? ['Fighting'] : [], rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  const exCard = (id, name, en, type, hp, dmg, atk, atkEn, retreat, rarEn = 'Common') => ({ id, name, en, img: TCG + 'de/' + id.replace(/^([a-z]+)([\d.]+)-/, '$1/$1$2/') + '/low.webp', type, hp, dmg, atk, atkEn, retreat, weak: [type === 'Fire' ? 'Water' : 'Fighting'], resist: [], rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  const istMon = re => c => re.test((c?.en || '') + ' ' + (c?.name || '')), isMiltank = istMon(/\bmiltank\b/i), isTorkoal = istMon(/\b(torkoal|qurtel)\b/i);
  const GYMS2 = {
    bensvenja: { type: 'Psychic', name: 'Ben & Svenja', card: 'sm/sm7/148', title: 'die Arenaleiter-Zwillinge', emoji: '🔮', badge: GYMS.Psychic.badge, tr: 'bensvenja', pair: [isLunatone, isSolrock],
      fx: 'Solange Lunastein und Sonnfel beide stehen, lassen ihre Attacken Getroffene zusätzlich 0,5 s schweben.',
      quote: 'Sonne und Mond, Schwester und Bruder. Gegen uns beide kommst du nicht an!', win: 'Du hast uns aus dem Takt gebracht. Toller Kampf!', lose: 'Zwei Köpfe, ein Gedanke. Das hast du nun davon!',
      extra: [
        lsCard('sm7-61', true, 'Psychic', 80, 10, 'Psychoschock', 'Psyshock', 'Psychic', 'Rare'),
        lsCard('sv03-092', true, 'Psychic', 90, 100, 'Mondkraft', 'Moon Press', 'Darkness', 'Uncommon'),
        lsCard('me01-074', true, 'Fighting', 110, 50, 'Juwelenkraft', 'Power Gem', 'Grass', 'Rare'),
        lsCard('sm7-62', false, 'Psychic', 90, 0, 'Versengendes Licht', 'Scorching Light', 'Psychic', 'Uncommon'),
        lsCard('sv03-093', false, 'Psychic', 90, 50, 'Solarstrahl', 'Solar Beam', 'Darkness', 'Uncommon'),
        lsCard('me01-075', false, 'Fighting', 110, 70, 'Kosmischer Strahl', 'Cosmic Beam', 'Grass', 'Uncommon')
      ] },
    // Johto und Hoenn (Wunsch von Jan, 31.12.2026). Zahlen der Fähigkeiten von Claude: trainerMods, Wirkung in battle.js
    jens: { type: 'Psychic', real: 'ghost', name: 'Jens', card: 'sm/sm8/212', title: 'der Geisterseher', emoji: '👻', badge: GYMS.Psychic.badge, tr: 'jens', pair: [], extra: [],
      fx: 'Wer eins seiner Pokémon besiegt, ist verflucht: Er verliert 4\u00a0s lang jede Sekunde 5\u00a0% seiner max. KP.',
      quote: 'Siehst du, was ich sehe? Die Geister kennen deinen Namen schon.', win: 'Du siehst weiter als ich. Die Geister nicken dir zu.', lose: 'Was du nicht sehen kannst, hat dich besiegt.' },
    bianka: { type: 'Colorless', name: 'Bianka', card: 'sm/sm8/214', title: 'der Wirbelwind aus Dukatia', emoji: '🥛', badge: GYMS.Colorless.badge, tr: 'bianka', pair: [isMiltank],
      fx: 'Ihr Miltank ist immer dabei und hat 100\u00a0% mehr KP. Es setzt Walzer ein, seine Steinkugel ist doppelt so groß.',
      quote: 'Miltank kommt ins Rollen, und dann hält es keiner mehr auf!', win: 'Wäääh! Das ist gemein! … Na gut, du warst echt stark.', lose: 'Juhu! Einfach überrollt!',
      extra: [exCard('sv08.5-081', 'Miltank', 'Miltank', 'Colorless', 130, 100, 'Kuhmuh-Walze', 'Moomoo Rolling', 2), exCard('me01-106', 'Miltank', 'Miltank', 'Colorless', 120, 60, 'Tackle', 'Tackle', 2), exCard('sm4-78', 'Miltank', 'Miltank', 'Colorless', 100, 60, 'Platzierter Platscher', 'Sitdown Splash', 2, 'Uncommon')] },
    flavia: { type: 'Fire', name: 'Flavia', card: 'swsh/swsh6/191', title: 'die Vulkanerbin', emoji: '🌋', badge: GYMS.Fire.badge, tr: 'flavia', pair: [isTorkoal],
      wx: 'sun', fx: 'Im Kampf gegen sie scheint immer die Sonne (' + B.AR.WEATHER.sun.d + '). Ihr Qurtel ist immer dabei und hat 50\u00a0% mehr KP.',
      quote: 'Willkommen, Wicht! Äh … ich meine: Schön, dass du da bist. Jetzt wird es heiß!', win: 'Ich wollte zu cool sein. Dabei kämpfe ich am besten, wenn ich koche!', lose: 'Je enger es wird, desto heißer brennen wir!',
      extra: [exCard('sv06-030', 'Qurtel', 'Torkoal', 'Fire', 130, 110, 'Feuerwirbel', 'Fire Spin', 3), exCard('swsh9-023', 'Qurtel', 'Torkoal', 'Fire', 120, 90, 'Schutzdruck', 'Guard Press', 2, 'Uncommon'), exCard('sm1-23', 'Qurtel', 'Torkoal', 'Fire', 110, 50, 'Bodyslam', 'Body Slam', 3)] },
    enigmara: { type: 'Lightning', name: 'Enigmara', card: 'sv/sv02/254', title: 'der Streaming-Star', emoji: '⚡', badge: GYMS.Lightning.badge, tr: 'enigmara', pair: [], extra: [],
      fx: 'Alle 10\u00a0s trifft ein Stromschlag einen zufälligen Gegner: Er verliert 8\u00a0% seiner max. KP und ist 2\u00a0s gelähmt.',
      quote: 'Kamera läuft! Gleich gibt es Hochspannung, live vor allen Fans!', win: 'Was für ein Finale! Der Clip geht viral!', lose: 'Und das war live! Lasst ein Abo da!' }
  };
  for (const g of [...Object.values(GYMS), ...Object.values(GYMS2)]) g.img = TCG + 'de/' + g.card + '/high.webp'; // fehlt das Bild, sucht bilder.js Ersatz
  // Liga (Wunsch des Nutzers): 8 verschiedene Orden, dann 4 zufällige Mitglieder der Top 4, dann der Champion. Danach verschwinden die Orden und es beginnt von vorn.
  // run.badges = Orden dieser Runde (Typen) · run.top4 = {who: 4 Schlüssel aus TOP4, won: wie viele besiegt} · run.tops, run.champs = im ganzen Run Besiegte
  const { TOP4, CHAMPS } = LI, BADGES = 8, TOP_N = 5;
  for (const k in TOP4) { const g = TOP4[k]; g.tr = k; g.emoji = GYMS[g.type].emoji; } // jedes Mitglied hat eine eigene Fähigkeit: Text fx in liga.js, Werte in trainerMods
  const gymOf = g => !g ? null : g.champ ? CHAMPS[g.champ] : g.top ? TOP4[g.top] : GYMS2[g.who] || GYMS[g.type]; // wer in run.gym steht: Arenaleiter, Top 4 oder Champion
  const badgesOf = run => [...new Set((run && run.badges) || [])].filter(t => GYMS[t]).slice(0, BADGES); // ältere Runs haben manche Orden doppelt
  const ligaPhase = run => badgesOf(run).length < BADGES ? 'gym' : !run.top4 || run.top4.won < run.top4.who.length ? 'top' : 'champ';
  function ligaWin(run) { // Sieg gegen run.gym: Orden, Mitglied der Top 4 oder Champion. n = wie viele davon in dieser Runde
    const g = run.gym;
    if (g.champ) { (run.champs = run.champs || []).push(g.champ); run.badges = []; run.top4 = null; return { k: 'champ', n: run.champs.length }; }
    if (g.top) { run.top4.won++; (run.tops = run.tops || []).push(g.top); return { k: 'top', n: run.top4.won }; }
    run.badges = badgesOf(run); if (!run.badges.includes(g.type)) run.badges.push(g.type); (run.leiter = run.leiter || []).push(g.who || g.type);
    return { k: 'gym', n: run.badges.length };
  }
  const TRAINERS = {
    volkner: { n: 'Volkner', img: TCG + 'de/sm/sm5/135/high.webp', start: { type: 'Lightning', picks: 1, level: START_LEVEL },
      s: 'Wähle 1 von 3 Elektro-Pokémon.', d: 'Treffer deiner Elektro-Pokémon lösen zu 15 % zusätzlich Kettenblitz aus.' },
    lee: { n: 'Schwarzgurt-Lee', img: TCG + 'de/hgss/hgss4/85/high.webp', start: { type: 'Fighting', picks: 1, level: START_LEVEL },
      s: 'Wähle 1 von 3 Kampf-Pokémon.', d: 'Deine Kampf-Attacken haben 5 % Chance auf Wegschleudern. Deine Kampf-Pokémon haben 10 % mehr KP.' },
    marinus: { n: 'Marinus', img: TCG + 'de/sm/sm6/104/high.webp', start: { type: 'Water', picks: 1, level: START_LEVEL },
      s: 'Wähle 1 von 3 Wasser-Pokémon.', d: 'Deine Wasser-Attacken sind größer und mächtiger.' },
    breeder: { n: 'Züchter', img: TCG + 'de/sm/sm3.5/63/high.webp', start: { all: true, level: 1 },
      s: 'Du beginnst mit 3 verschiedenen Pokémon auf Level 1.', d: 'Karten, die du besitzt, kommen in der Kartenauswahl doppelt so oft vor.' },
    duo: { n: 'Larry & Jarry', img: TCG + 'de/swsh/swsh5/135/high.webp', start: { picks: 2, level: 2 },
      s: 'Du beginnst mit 2 Pokémon auf Level 2.', d: 'Larry (Teamplatz 1) macht 20 % mehr Schaden. Jarry (Teamplatz 2) erleidet 20 % weniger Schaden.' },
    christoph: { n: 'Christoph', img: 'christoph.webp',
      fixed: { level: 5, shiny: true, noEvolve: true, card: B.sarFix({ id: 'ex7-108', name: 'Flemmli ★', en: 'Torchic Star', img: TCG + 'en/ex/ex7/108/low.webp', type: 'Fire', hp: 70, dmg: 20, atk: 'Spring Back', retreat: 1, weak: ['Water'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false }) },
      s: 'Schillerndes Flemmli ★ auf Level 5. Es kann sich nicht entwickeln.', d: 'Deine Flemmli, Jungglut und Lohgock bekommen pro Level 8 % mehr KP und Schaden statt 4 %.' }
  };
  // Henri: Famieps und Pummeluff. extra: mitgelieferte Karten, falls die Sets der Session weniger als 3 passende haben. Die Famieps-Karte in ihrer Hand legt das Stylesheet hinter das Loch im Bild (index.html)
  const henriCard = (id, path, name, en, type, hp, dmg, atk, atkEn, rarEn, stage, evolveFrom) => ({ id, name, en, img: TCG + 'de/' + path + '/low.webp', type, hp, dmg, atk, atkEn, retreat: 1, weak: [type === 'Psychic' ? 'Metal' : 'Fighting'], resist: [], rarEn, stage, evolveFrom, stars: 0, ex: false });
  TRAINERS.henri = { n: 'Henri', img: 'henri.webp', start: { flt: 'henri', picks: 1, level: START_LEVEL },
    s: 'Wähle 1 von 3 Karten: Pummeluff oder Famieps.', d: 'Famieps und Pummeluff haben als zweite Attacke Rechte Hand.',
    extra: [
      henriCard('sv01-161', 'sv/sv01/161', 'Famieps', 'Maushold', 'Colorless', 70, 70, 'Familienangriff', 'Family Attack', 'Uncommon', 'Stage1', 'Tandemaus'),
      henriCard('sv02-168', 'sv/sv02/168', 'Famieps', 'Maushold', 'Colorless', 60, 50, 'Sanfter Hieb', 'Gentle Slap', 'Uncommon', 'Stage1', 'Tandemaus'),
      henriCard('sv03.5-039', 'sv/sv03.5/039', 'Pummeluff', 'Jigglypuff', 'Colorless', 70, 20, 'Hopphopphurra', 'Stompy Stomp', 'Common', 'Basic', ''),
      henriCard('sv02-083', 'sv/sv02/083', 'Pummeluff', 'Jigglypuff', 'Psychic', 70, 20, 'Gesang', 'Sing', 'Common', 'Basic', '')
    ] };
  // Flo (28.12.2026, vom Nutzer): Mampfaxo wird zu Relaxo, sobald es 5 Beeren gegessen hat (m.fed, bis v625 waren es 3). Karten aus den Sets gehen vor, extra springt nur ein, wenn sie fehlen
  // Keine Wahl: Das Mampfaxo ist zufällig (start.auto). Als Rivale kommt Flo vorerst nicht (rival: false)
  const FLO_FED = 5, FLO_EAT = 0.6, FLO_MV = 'Bauchplatscher', nameOf = c => (c?.en || '') + ' ' + (c?.name || ''), isMunchlax = c => /\b(munchlax|mampfaxo)\b/i.test(nameOf(c)), isSnorlax = c => /\b(snorlax|relaxo)\b/i.test(nameOf(c));
  const floCard = (id, path, name, en, hp, dmg, atk, atkEn, retreat, rarEn) => ({ id, name, en, img: TCG + (/^(dp|pl)\//.test(path) ? 'en/' : 'de/') + path + '/low.webp', type: 'Colorless', hp, dmg, atk, atkEn, retreat, weak: retreat ? ['Fighting'] : [], /* dp und pl gibt es bei TCGdex nicht mit deutschem Bild */ resist: [], rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  TRAINERS.flo = { n: 'Flo', img: 'flo.webp', rival: false, start: { flt: 'flo', picks: 1, auto: true, level: START_LEVEL, berry: 'berry' }, // Bild: Die Karten in den Rahmen legt clTrImg (app.js) dahinter
    s: 'Du bekommst ein zufälliges Mampfaxo mit einer Sinelbeere.', d: 'Mampfaxo wird zu Relaxo, sobald es ' + FLO_FED + ' Beeren gegessen hat. Deine Relaxo können immer ' + FLO_MV + '. Deine Mampfaxo und Relaxo haben 50 % mehr KP, essen Beeren schon unter 60 % KP und tragen immer Überreste, dazu ein zweites Item und eine Beere.',
    extra: [
      floCard('dp1-33', 'dp/dp1/33', 'Mampfaxo', 'Munchlax', 60, 30, 'Hochheben', 'Heave', 2, 'Rare'),
      floCard('dp5-68', 'dp/dp5/68', 'Mampfaxo', 'Munchlax', 60, 20, 'Schlecker', 'Lick', 2, 'Common'),
      floCard('pl2-69', 'pl/pl2/69', 'Mampfaxo', 'Munchlax', 70, 0, 'Ruhe', 'Rest', 2, 'Common'),
      floCard('pl2-70', 'pl/pl2/70', 'Mampfaxo', 'Munchlax', 70, 0, 'Botengang', 'Errand-Running', 2, 'Common'),
      floCard('sm11-173', 'sm/sm11/173', 'Mampfaxo', 'Munchlax', 60, 0, '', '', 0, 'Uncommon'),
      floCard('sv03.5-143', 'sv/sv03.5/143', 'Relaxo', 'Snorlax', 150, 130, 'Prallpresse', 'Thudding Press', 4, 'Uncommon'),
      floCard('sv06-136', 'sv/sv06/136', 'Relaxo', 'Snorlax', 160, 160, 'Schwerer Einschlag', 'Heavy Impact', 4, 'Uncommon'),
      floCard('me03-063', 'me/me03/063', 'Relaxo', 'Snorlax', 160, 160, 'Kollaps', 'Collapse', 4, 'Common')
    ] };
  // Lola (29.12.2026, vom Nutzer): immer ein Mimigma statt der Startwahl, möglichst aus den Sets. Dort zu stark (über dem Fenster der ersten Kartenwahl) oder keins da: ein mitgeliefertes
  const LOLA_RANK = 0.1, isMimikyu = c => /\b(mimikyu|mimigma)\b/i.test(nameOf(c)) && !/&/.test(nameOf(c));
  const lolaCard = (id, path, dmg, atk, atkEn, weak, rarEn) => ({ id, name: 'Mimigma', en: 'Mimikyu', img: TCG + 'de/' + path + '/low.webp', type: 'Psychic', hp: 70, dmg, atk, atkEn, retreat: 1, weak, resist: weak[0] === 'Darkness' ? ['Fighting'] : [], rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  TRAINERS.lola = { n: 'Lola', img: TCG + 'de/sm/sm3/112/high.webp', start: { flt: 'lola', picks: 1, auto: true, level: START_LEVEL },
    s: 'Du bekommst ein zufälliges Mimigma.', d: 'Das erste deiner Pokémon, das im Kampf unter 25 % KP fällt, verschwindet für 2 s. Danach ist es frei von allen Zuständen und alle seine Attacken sind bereit.',
    extra: [
      lolaCard('me02-042', 'me/me02/042', 20, 'Kratzer', 'Scratch', ['Metal'], 'Common'),
      lolaCard('sm12-97', 'sm/sm12/97', 20, 'Schweiftrick', 'Tail Trickery', [], 'Rare'),
      lolaCard('swsh3-81', 'swsh/swsh3/81', 30, 'Klauenschlitzer', 'Claw Slash', ['Darkness'], 'Rare'),
      lolaCard('sv02-097', 'sv/sv02/097', 0, 'Geisterauge', 'Ghost Eye', ['Metal'], 'Rare')
    ] };
  // Fabi (Jan, 31.12.2026 und 1.1.2027): Wahl aus 3 Startern der Generationen 1 bis 4 mit drei verschiedenen Typen, möglichst aus den Sets, sonst mitgelieferte. Nur dieses eine Pokémon (m.ep2, bleibt beim Entwickeln)
  // bekommt doppelte Erfahrung, egal woher (xpFor). Level, die es direkt gibt (Sonderbonbons, Arenaleiter, doppelte Karte), verdoppelt er nicht
  const FABI_EP = 2, STARTER = [['bulbasaur', 'ivysaur', 'venusaur'], ['charmander', 'charmeleon', 'charizard'], ['squirtle', 'wartortle', 'blastoise'], ['chikorita', 'bayleef', 'meganium'], ['cyndaquil', 'quilava', 'typhlosion'], ['totodile', 'croconaw', 'feraligatr'],
    ['treecko', 'grovyle', 'sceptile'], ['torchic', 'combusken', 'blaziken'], ['mudkip', 'marshtomp', 'swampert'], ['turtwig', 'grotle', 'torterra'], ['chimchar', 'monferno', 'infernape'], ['piplup', 'prinplup', 'empoleon']];
  const inEn = l => { const R = new RegExp('\\b(' + l.join('|') + ')\\b', 'i'); return c => R.test((c && c.en) || '') && !/&/.test(c.en); }, isStarter = inEn(STARTER.map(l => l[0])), isStarterLine = inEn(STARTER.flat());
  const FABI_TYP = ['Grass', 'Fire', 'Water'].map((t, i) => [t, inEn(STARTER.filter((l, j) => j % 3 === i).map(l => l[0]))]); // STARTER steht immer in der Reihenfolge Pflanze, Feuer, Wasser
  const fabiCard = (id, path, name, en, type, hp, dmg, atk, atkEn, retreat) => ({ id, name, en, img: TCG + 'de/' + path + '/low.webp', type, hp, dmg, atk, atkEn, retreat, weak: [{ Grass: 'Fire', Fire: 'Water', Water: 'Lightning' }[type]], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  TRAINERS.fabi = { n: 'Fabi', img: 'fabi.webp', rival: false, start: { flt: 'fabi', picks: 1, level: START_LEVEL }, // Bild: Die Karte in seiner Hand legt clTrImg (app.js) dahinter
    s: 'Startet immer mit einem Generation 1 bis 4 Starter.', d: 'Dein Starter bekommt doppelte Erfahrungspunkte.',
    extra: [
      fabiCard('sv03.5-001', 'sv/sv03.5/001', 'Bisasam', 'Bulbasaur', 'Grass', 70, 20, 'Egelsamen', 'Leech Seed', 2),
      fabiCard('sv03.5-004', 'sv/sv03.5/004', 'Glumanda', 'Charmander', 'Fire', 70, 30, 'Stetiger Feuerhauch', 'Steady Firebreathing', 1),
      fabiCard('sv03.5-007', 'sv/sv03.5/007', 'Schiggy', 'Squirtle', 'Water', 60, 20, 'Schädelwumme', 'Skull Bash', 1),
      fabiCard('me01-008', 'me/me01/008', 'Endivie', 'Chikorita', 'Grass', 70, 20, 'Rasierblatt', 'Razor Leaf', 1),
      fabiCard('swsh10-023', 'swsh/swsh10/023', 'Feurigel', 'Cyndaquil', 'Fire', 60, 10, 'Glühende Kohlen', 'Live Coal', 1),
      fabiCard('sv05-039', 'sv/sv05/039', 'Karnimani', 'Totodile', 'Water', 70, 10, 'Mächtiger Biss', 'Big Bite', 1),
      fabiCard('sm8-20', 'sm/sm8/20', 'Geckarbor', 'Treecko', 'Grass', 60, 0, 'Freunde finden', 'Find a Friend', 1),
      fabiCard('sv09-022', 'sv/sv09/022', 'Flemmli', 'Torchic', 'Fire', 60, 30, 'Kratzer', 'Scratch', 1),
      fabiCard('swsh8-62', 'swsh/swsh8/62', 'Hydropi', 'Mudkip', 'Water', 70, 30, 'Verspielter Kick', 'Playful Kick', 1),
      fabiCard('sv05-010', 'sv/sv05/010', 'Chelast', 'Turtwig', 'Grass', 80, 30, 'Blattwerk', 'Leafage', 3),
      fabiCard('sv06-031', 'sv/sv06/031', 'Panflam', 'Chimchar', 'Fire', 60, 20, 'Feuerhauch', 'Firebreathing', 1),
      fabiCard('swsh9-035', 'swsh/swsh9/035', 'Plinfa', 'Piplup', 'Water', 60, 10, 'Blubber', 'Bubble', 1)
    ] };
  // Fossil-Teile und Fossil-Labor (fossil.js, fossil-daten.js, Jan, 31.12.2026): Für jedes Fossil in den Sets der Session gibt es nach jeder geschafften Stufe zu 5 % ein Teil, dazu zu 3 % eins für ein anderes Fossil der Region und zu 1 % eins für irgendein weiteres (3 % und 1 % von Claude). Ab der Hälfte der Teile (FO.TEILE, FO.halb) kann man die Karte im Labor zusammensetzen, jedes weitere gibt einen Bonus (Jan, 1.1.2027). Den ganzen Run über und in allen Regionen, die Teile bleiben beim Wechsel (Jan, 1.1.2027). In Kanto lässt sich jede Art einmal wecken, danach immer wieder neu, sonst wären die 5 % des Labors nicht erreichbar (von Claude)
  // Das Labor kommt nur, wenn von einem Fossil mindestens die Hälfte da ist, dann bei 7,5 % der Events. Über den ganzen Run sind das rund 3 %, mehr, wenn man lieber weiter sammelt. Die übrigen Events behalten ihre Anteile. Zahl der Teile, 7,5 % und Boni von Claude
  // run.fot = { Art: { c: Fossilkarte, s: Bruch, da: [gefundene Teile], wach: Region, in der es geweckt wurde } }, run.fotNeu = [[Art, Teil]] noch nicht gezeigte Funde, run.foNoch: nach dem Wecken wartet noch ein Fossil
  const FOSSIL_TEIL = 0.025, FOSSIL_REGION = [0.015, { 1: [0, 1, 2], 2: [0, 1, 2] /* Alph-Ruinen */, 3: [3, 4], 4: [5, 6], 5: [7, 8], 6: [9, 10], 8: [11] }], FOSSIL_REST = 0.005 /* alle drei halbiert (Jan, 01.01.2027) */, FOSSIL_P = { 1: 0.12, 2: 0.07, 3: 0.1 }, fossilP = run => FOSSIL_P[Math.min(3, run.region || 1)], FOSSIL_EX = 0.3; // Chance je Fossil der Sets und Stufe · auf eins der Region (Arten je Region) · auf irgendein anderes · Anteil des Labors je Region, solange eins erwachen kann: in Kanto und Johto im Schnitt rund 3 % der Events (Jan, 1.1.2027), gemessen mit 2 bis 3 Fossilien in den Sets · Anteil von V und GX, sobald sie erlaubt sind
  const FOSSIL_K = FD.POKEMON, FOSSIL_ARTEN = FD.ARTEN.length; // Karten springen ein, wenn die Sets der Session keins davon haben
  const fossilVon = run => { const e = run && (run.event || run.leg); return e && e.type === 'fossil' ? e : null; }, fossilRegion = run => run.region || 1;
  const fossilTeile = run => Object.entries(run && run.fot || {}).map(([k, f]) => ({ k: +k, ...f, n: FO.TEILE[k], voll: f.da.length >= FO.TEILE[k], reif: f.da.length >= FO.halb(FO.TEILE[k]), karte: FD.KARTEN.find(c => c.id === f.c) })).filter(f => f.karte); // alles, wovon man mindestens ein Teil hat
  const fossilReif = run => fossilTeile(run).filter(f => f.reif && !f.wach), fossilDran = run => fossilReif(run).length > 0;
  function fossilLage(run, sets, rnd) { // sets: Set-IDs der Session. Arten aus den Sets, dann aus der Region, dann alle übrigen
    const K = {}, rein = c => sets.has(c.id.slice(0, c.id.lastIndexOf('-'))); for (const c of FD.KARTEN) (K[c.k] = K[c.k] || []).push(c);
    const alle = Object.keys(K).map(Number), imSet = alle.filter(k => K[k].some(rein)), region = (FOSSIL_REGION[1][fossilRegion(run)] || []).filter(k => !imSet.includes(k)), hat = k => { const f = run.fot && run.fot[k]; return f && (!f.wach || f.wach === 1 && fossilRegion(run) === 1) ? f : null; } /* ab Johto kann man ein gewecktes Fossil wieder neu sammeln */, offen = k => { const f = hat(k); return !f || !f.wach && f.da.length < FO.TEILE[k]; };
    const teil = k => { const n = FO.TEILE[k], C = K[k].filter(rein), g = hat(k) || ((run.fot = run.fot || {})[k] = { c: pickOne(C.length ? C : K[k], rnd).id, s: Math.floor(rnd() * 1e9), da: [] }), t = pickOne([...Array(n).keys()].filter(i => !g.da.includes(i)), rnd); g.da.push(t); (run.fotNeu = run.fotNeu || []).push([k, t]); return [k, t]; };
    return { imSet, region, da: () => alle.some(offen), rest: alle.filter(k => !imSet.includes(k) && !region.includes(k)), offen, teil, eins: A => { const O = A.filter(offen), B = O.filter(hat); return O.length ? teil(pickOne(B.length ? B : O, rnd)) : null; } }; // eins: angefangene zuerst, sonst sammelt man nur einzelne Teile
  }
  function fossilFund(run, sets, rnd) { // nach jeder geschafften Stufe
    if (run.phase === 'over') return []; const { imSet, region, rest, offen, teil, eins } = fossilLage(run, sets, rnd), L = [];
    for (const k of imSet) if (offen(k) && rnd() < FOSSIL_TEIL) L.push(teil(k)); // Reihenfolge der Wahrscheinlichkeit (Jan, 31.12.2026): Sets, dann Region, dann irgendeins
    for (const [p, A] of [[FOSSIL_REGION[0], region], [FOSSIL_REST, rest]]) if (A.some(offen) && rnd() < p) L.push(eins(A));
    return L;
  }
  // Lohn eines Auftrags (Jan, 01.01.2027): sicher ein Teil, Sets, Region und übrige im selben Verhältnis wie bei den Funden. null, wenn es keins mehr gibt
  function fossilGib(run, sets, rnd) {
    const { imSet, region, rest, offen, eins } = fossilLage(run, sets, rnd), T = [[FOSSIL_TEIL * imSet.length, imSet], [FOSSIL_REGION[0], region], [FOSSIL_REST, rest]].filter(t => t[1].some(offen)); if (!T.length) return null;
    let x = rnd() * T.reduce((a, t) => a + t[0], 0), i = 0; while (i < T.length - 1 && (x -= T[i][0]) >= 0) i++; return eins(T[i][1]);
  }
  function fossilStart(run, k, rnd) { const e = fossilVon(run), f = e && e.k == null && fossilReif(run).find(f => f.k === k); if (!f) return false; Object.assign(e, { k, c: f.c, s: f.s, m: f.da.length, da: [], z: Math.floor(rnd() * 1e9) }); return true; }
  // Welche Karte? Aus den Sets der Session, sonst eine mitgelieferte. Es gelten die Sperrstufen der Kartenwahl, nur die unterste Form geht immer. Ist die Entwicklung erlaubt, kommt sie, und zu 30 % ein V oder GX
  function fossilKarte(run, ranked, rnd) {
    const e = fossilVon(run), ids = teamIds(run), imSet = [...Array(FOSSIL_ARTEN).keys()].filter(k => (ranked || []).some(c => FD.ARTEN[k].some(r => r.test(nameOf(c))))), Z = imSet.length ? imSet : [...Array(FOSSIL_ARTEN).keys()], k = e.k === FOSSIL_ARTEN ? Z[e.z % Z.length] : e.k /* Geheimnis: eins aus den Sets */, [klein, gross] = FD.ARTEN[k], art = c => /&/.test(nameOf(c)) || isExV(c) && !cardOpen(c, run.stage) ? 0 : klein.test(nameOf(c)) ? isExV(c) ? 3 : 1 : gross && gross.test(nameOf(c)) && cardOpen(c, run.stage) ? isExV(c) ? 3 : 2 : 0;
    const L = (ranked || []).filter(c => !ids.has(c.id) && art(c)), X = FOSSIL_K.filter(c => c.k === k && art(c)), frei = X.filter(c => !ids.has(c.id)), T = t => { const a = L.filter(c => art(c) === t); return a.length ? a : frei.filter(c => art(c) === t); };
    const A = (rnd() < FOSSIL_EX ? [3, 2, 1] : [2, 1, 3]).map(T).find(l => l.length) || X; let x = rnd() * A.reduce((a, c) => a + cardChance(c), 0), i = 0; while (i < A.length - 1 && (x -= cardChance(A[i])) >= 0) i++; return A[i];
  }
  const fossilLevel = (run, k, m) => Math.max(1, Math.round(foeLevel(run.stage, run) * m / FO.TEILE[k]), newLevel(run)) + neuPlus(run); // Jan, 31.12.2026: Anteil der gefundenen Teile mal Gegnerlevel. Professor Eich und Glücksautomat gelten wie bei jeder neuen Karte
  const FOSSIL_SHINY = 0.2, FOSSIL_ANI = 0.05; // Jan, 01.01.2027: Chancen, wenn alle Teile da sind (unabhängig voneinander), sonst wie bei jeder Karte
  function fossilEnde(run, ranked, rnd) {
    const e = fossilVon(run); if (!e || e.k == null || e.leg) return false; const n = e.n = FO.stufe(FO.TEILE[e.k], e.m), voll = e.m >= FO.TEILE[e.k], c = fossilKarte(run, ranked, rnd), o = { id: c.id, level: fossilLevel(run, e.k, e.m), shiny: rnd() < Math.max(voll ? FOSSIL_SHINY : 0, shinyRate(run)) };
    const mv = n > 1 ? animaticMove(c, rnd, run) : null; if (rnd() < Math.max(voll ? FOSSIL_ANI : 0, animaticRate(run))) { o.ani = true; o.mv = mv || animaticMove(c, rnd, run); } else if (mv) o.moves = [null, mv];
    e.leg = o; run.fot[e.k].wach = fossilRegion(run); if (fossilReif(run).length) run.foNoch = 1; delete e.seen; return true;
  }
  // Zugewachsener Weg (Jan, 30.12.2026): Drei Mogelbäume versperren einen engen Weg, 3 gegen 3, doppelte KP. Weitergehen kann man nur durch den Kampf.
  // Mogelbäume aus den Sets der Session gehen vor, extra springt ein, wenn es zu wenige gibt. Arena: weg (arenas.js)
  const WEG_N = 3, WEG_HP = 2, isMogel = c => /\b(sudowoodo|mogelbaum)\b/i.test(nameOf(c));
  const mogelCard = (id, path, hp, dmg, atk, atkEn, retreat, weak, rarEn) => ({ id, name: 'Mogelbaum', en: 'Sudowoodo', img: TCG + 'de/' + path + '/low.webp', type: 'Fighting', hp, dmg, atk, atkEn, retreat, weak, resist: [], rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  const MOGEL = [
    mogelCard('hgss2-9', 'hgss/hgss2/9', 90, 40, 'Grollen', 'Rumble', 2, ['Water'], 'Holo Rare'),
    mogelCard('sm2-66', 'sm/sm2/66', 100, 40, 'Steinwurf', 'Rock Throw', 2, ['Water'], 'Uncommon'),
    mogelCard('swsh10-074', 'swsh/swsh10/074', 110, 90, 'Risikotackle', 'Double-Edge', 2, ['Grass'], 'Common'),
    mogelCard('swsh11-094', 'swsh/swsh11/094', 110, 50, 'Festsetzen', 'Impound', 2, [], 'Common'),
    mogelCard('sv02-109', 'sv/sv02/109', 110, 90, 'Ellbogenstoß', 'Elbow Strike', 1, ['Grass'], 'Uncommon')
  ];
  function wegTeam(run, ranked, rnd) { // drei verschiedene Karten auf dem Level normaler Gegner dieser Stufe
    const da = mix(ranked.filter(isMogel), rnd).slice(0, WEG_N), ids = new Set(da.map(c => c.id)), L = [...da, ...mix(MOGEL.filter(c => !ids.has(c.id)), rnd)].slice(0, WEG_N), level = curve(run.stage, run).lvl;
    return L.map(c => ({ id: c.id, level, hpMul: WEG_HP }));
  }
  // Begegnung beginnt: Die Sperre steht. Ausweichen geht nicht, also gleich mit Kämpferwahl in den Kampf (wegLos)
  const wegStart = (run, ranked, rnd) => run.beg || (run.beg = { art: 'weg', team: wegTeam(run, ranked, rnd), n: WEG_N, pick: [] });
  function wegLos(run) { if (!run.beg || run.beg.art !== 'weg') return false; run.event = null; run.phase = 'fight'; return true; }
  // Mit einer Wasser-Attacke gegossen: Die Mogelbäume rennen davon, kein Kampf
  function wegNass(run, rnd) { if (!run.beg || run.beg.art !== 'weg') return false; run.event = null; delete run.beg; wegEnde(run, true, rnd); run.phase = popFind(run) ? 'event' : 'fight'; return true; }
  function wegEnde(run, won, rnd) { run.arenaWeg = true; run.arenaSince = 0; if (!run.arenaChoice) zweiOrte(run, andereArenen(run), rnd || Math.random); return null; } // danach immer die Wahl zwischen zwei Orten, auch ohne Wegekreuz und nach einer Niederlage
  // Karten, die ein Trainer unabhängig von den Sets mitbringt (fester Starter, seine Entwicklung, Ersatzkarten für die Startwahl)
  const trainerCards = tr => { const T = TRAINERS[tr] || ELITE_RIVALS[tr]; return T ? [T.fixed && T.fixed.card, T.fixed && T.fixed.evo && T.fixed.evo.card, ...(T.extra || [])].filter(Boolean) : []; };
  // Zweite Runde Trainer (v233), alle vom Nutzer ausgesucht
  const typStart = (type, wort) => ({ start: { type, picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 ' + wort + '-Pokémon.' }), normStart = { start: { picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Karten.' };
  Object.assign(TRAINERS, {
    fire: { n: 'Feuerspucker', img: TCG + 'de/me/me02/089/high.webp', ...typStart('Fire', 'Feuer'), d: 'Geht ein brennender Gegner K.o., springt das Feuer auf die 2 nächsten Gegner über.' },
    erika: { n: 'Erika', img: TCG + 'de/sm/sm12/191/high.webp', ...typStart('Grass', 'Pflanzen'), d: 'Deine Pflanzen-Pokémon haben 30 % mehr KP.' },
    sabrina: { n: 'Sabrina', img: TCG + 'de/sm/sm9/154/high.webp', ...typStart('Psychic', 'Psycho'), d: 'Attacken deiner Psycho-Pokémon lassen getroffene Gegner zu 10 % für 1,5 s schweben.' },
    grusha: { n: 'Grusha', img: TCG + 'de/sv/sv02/184/high.webp', start: { flt: 'ice', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Wasser-Pokémon mit Eis-Attacke.', d: 'Attacken, die verlangsamen, frieren Gegner stattdessen zu 33 % für 1,5 s ein.' },
    janina: { n: 'Janina', img: TCG + 'de/sv/sv06.5/059/high.webp', ...typStart('Darkness', 'Finsternis'), d: 'Dein Gift macht 100 % mehr Schaden.' },
    jasmin: { n: 'Jasmin', img: TCG + 'de/sm/sm9/145/high.webp', ...typStart('Metal', 'Metall'), d: 'Der erste Treffer im Kampf prallt an jedem deiner Metall-Pokémon ab.' },
    siegfried: { n: 'Siegfried', img: TCG + 'de/swsh/swsh12/159/high.webp', ...typStart('Dragon', 'Drachen'), d: 'Effekte wie Betäubung, Lähmung oder Gift halten bei deinen Drachen-Pokémon nur halb so lang.' },
    nurse: { n: 'Center-Dame', img: TCG + 'de/swsh/swsh1/176/high.webp', start: { flt: 'fairy', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Fee-Pokémon. Du hast von Anfang an den Trank.', d: 'Du hast eine weitere Aufladung auf deinen Tränken.', dg: 'Das erste Pokémon unter 25 % KP wird einmal voll geheilt.' }, // dg: Fähigkeit als Gegnerin, dort gibt es keine Tränke,
    norman: { n: 'Norman', img: TCG + 'de/sv/sv04/168/high.webp', ...typStart('Colorless', 'Farblos'), d: 'Deine Farblos-Pokémon machen 20 % mehr Schaden.' },
    nio: { n: 'Nio', img: TCG + 'de/swsh/swsh4/146/high.webp', start: { flt: 'ghost', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Geister-Pokémon.', d: 'Besiegte Geister-Pokémon stehen einmal pro Kampf mit 25 % KP wieder auf.' },
    koga: { n: 'Koga', img: TCG + 'de/sm/sm10/177/high.webp', start: { flt: 'trap', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Pokémon mit Fallen-Attacke.', d: 'Deine Fallen liegen 50 % länger und betäuben 3 statt 2 s.' },
    angler: { n: 'Angler', img: TCG + 'de/sm/sm7/130/high.webp', start: { picks: 1, level: START_LEVEL },
      fixed: { level: 1, evo: { level: 10, card: { id: 'sv03.5-130', name: 'Garados', en: 'Gyarados', img: TCG + 'de/sv/sv03.5/130/low.webp', type: 'Water', hp: 190, dmg: 200, atk: 'Hyper Beam', retreat: 4, weak: ['Lightning'], resist: [], rarEn: 'Rare', stage: 'Stage1', evolveFrom: 'Magikarp', stars: 0, ex: false } },
        card: { id: 'sv03.5-129', name: 'Karpador', en: 'Magikarp', img: TCG + 'de/sv/sv03.5/129/low.webp', type: 'Water', hp: 30, dmg: 0, atk: '', retreat: 1, weak: ['Lightning'], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, ex: false } },
      s: 'Karpador auf Level 1, dazu wählst du 1 von 3 Karten.', d: 'Karpador steigt nach jeder gewonnenen Stufe ein Level und wird auf Level 10 zu Garados. Deine Garados haben 50 % mehr KP und machen 50 % mehr Schaden.' },
    hiker: { n: 'Wanderer', img: TCG + 'de/sm/sm7/133/high.webp', start: { flt: 'heavy', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Pokémon mit Rückzug 2 oder mehr.', d: 'Deine Pokémon haben 5 KP mehr pro Rückzugspunkt.' },
    collector: { n: 'Sammler', img: TCG + 'de/hgss/hgss1/97/high.webp', start: { picks: 1, level: START_LEVEL, shiny: true }, s: 'Wähle 1 von 3 schillernden Karten.', d: 'Karten schillern dreimal so oft.' },
    oak: { n: 'Prof. Eich', img: TCG + 'de/sm/sm12/201/high.webp', ...normStart, d: 'Neue Pokémon starten auf höheren Leveln: ab Stufe 10 auf Level 2, ab Stufe 20 auf Level 3 und so weiter.' },
    giovanni: { n: 'Giovanni', img: TCG + 'de/sv/sv03.5/161/high.webp', start: { picks: 1, level: START_LEVEL, item: true }, s: 'Wähle 1 von 3 Karten. Sie trägt ein zufälliges Item.', d: 'Nach jeder gewonnenen Stufe bekommst du zu 15 % ein Item. Team Rocket überfällt dich nicht.' },
    bromley: { n: 'Bromley', img: TCG + 'de/sm/sm3/115/high.webp', ...normStart, d: 'Dein letztes stehendes Pokémon macht 30 % mehr Schaden und läuft 30 % schneller.' },
    rocko: { n: 'Rocko', img: TCG + 'de/sv/sv09/146/high.webp', start: { flt: 'bubble', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Pokémon mit Projektilschild.', d: 'Deine Projektilschilde blocken 2 Angriffe statt 1.' },
    tourist: { n: 'Urlauberin', img: TCG + 'de/sm/sm8/189/high.webp', ...normStart, d: 'Bei jedem Event wählst du zwischen 2 Events.' },
    // Vierte Runde (29.12.2026), nach echten Karten, vom Nutzer ausgesucht
    achromas: { n: 'Achromas', img: TCG + 'de/bw/bw8/118/high.webp', ...normStart, d: 'Das Pokémon mit dem niedrigsten Level in deinem Team kämpft so stark, als hätte es das Level deines höchsten.' },
    pepper: { n: 'Pepper', img: TCG + 'de/sv/sv01/166/high.webp', ...normStart, d: 'Jedes deiner Pokémon kann 2 verschiedene Beeren tragen und kommt mit einer zufälligen Beere ins Team.' },
    heiko: { n: 'Heiko', img: TCG + 'de/xy/xy6/94/high.webp', start: { flt: 'evo', picks: 1, level: START_LEVEL }, s: 'Wähle 1 von 3 Pokémon, die sich entwickeln können.', d: 'Entwickelt sich eins deiner Pokémon, steigt es dabei um 3 Level.' }
  });
  // Freischalten pro Session (free = Liste der freigeschalteten): Nur Christoph, Henri, Flo und Fabi sind immer frei (Jan, 29. und 31.12.2026), alle anderen besiegt man als Rivalen
  const FREE_TRAINERS = ['christoph', 'henri', 'flo', 'fabi'];
  const lockedTrainers = free => Object.keys(TRAINERS).filter(k => !FREE_TRAINERS.includes(k) && !(free || []).includes(k));
  function unlockTrainer(free, tr) { if (!lockedTrainers(free).includes(tr)) return false; free.push(tr); return true; }
  // Startwahl nach Eigenschaft statt nach Typ
  const isHenriMon = c => /\b(jigglypuff|maushold|pummeluff|famieps)\b/i.test((c?.en || '') + ' ' + (c?.name || ''));
  const START_FLT = { ice: c => B.kindOf(c) === 'ice', ghost: c => B.isGhost(c), trap: c => B.hasTrap(c) >= 0, bubble: c => B.hasBubble(c) >= 0, heavy: c => (c.retreat || 0) >= 2, henri: c => isHenriMon(c) && !c.ex, flo: isMunchlax, lola: isMimikyu, fabi: isStarter, evo: c => !!c.canEvo, fairy: c => c.type === 'Fairy' || TY.von(c.en || c.name, B.fitKey).includes('fairy') };
  const startFits = (st, c) => (!st.type || c.type === st.type) && (!st.flt || !START_FLT[st.flt] || START_FLT[st.flt](c));
  const startCount = (tr, ranked) => { const st = TRAINERS[tr] && TRAINERS[tr].start; return !st || (!st.type && !st.flt) || TRAINERS[tr].extra ? Infinity : ranked.filter(c => startFits(st, c)).length; }; // passende Karten in den Sets
  // Rivalenkampf (Event): Sprüche der Trainer als Gegner
  const RIVAL_TALK = {
    henri: { q: 'Klein, rund und flauschig? Unterschätz uns bloß nicht!', win: 'Wow, stark! Da muss ich mir erst mal den Schal richten.', lose: 'Tja, meine Kleinen haben es faustdick hinter den Ohren!' },
    volkner: { q: 'Mir war langweilig. Mal sehen, ob du mich unter Strom setzen kannst!', win: 'Endlich mal Spannung! Danke für den Kampf.', lose: 'Hm. Doch wieder langweilig.' },
    lee: { q: 'Ein Schwarzgurt kneift nie. Verbeugen, und los!', win: 'Starker Stand, starker Schlag. Ich verneige mich.', lose: 'Mehr Training! Hundert Tritte, dann komm wieder.' },
    marinus: { q: 'Spürst du die Brandung? Gleich rollt sie über dich hinweg!', win: 'Du hast die Welle geritten. Respekt!', lose: 'Weggespült. Die See verzeiht nichts.' },
    breeder: { q: 'Meine Kleinen brauchen Auslauf. Du kommst gerade recht!', win: 'Gut gemacht! Meine Lieblinge brauchen jetzt ein Nickerchen.', lose: 'Siehst du? Viel Liebe und gutes Futter!' },
    duo: { q: 'Schwert und Schild! Zu zweit sind wir unbesiegbar!', win: 'Unmöglich … unsere Formation!', lose: 'Ha! Das Schwert trifft, der Schild hält!' },
    christoph: { q: 'Mein Flemmli ★ brennt heller als alles, was du hast!', win: 'Mein Flemmli … braucht eine Pause.', lose: 'Siehst du das Leuchten? Das ist Training!' },
    fire: { q: 'Achtung, heiß! Hier fliegen gleich die Funken!', win: 'Puh. Da ist mir glatt die Flamme ausgegangen.', lose: 'Na, angebrannt? Pusten hilft!' },
    erika: { q: 'Wie schön die Blumen heute duften. Kämpfen wir im Garten?', win: 'Du hast einen grünen Daumen für den Sieg.', lose: 'Alles braucht Zeit zum Wachsen. Du auch.' },
    sabrina: { q: 'Ich wusste, dass du kommst. Und wie es ausgeht.', win: 'Das habe ich … nicht kommen sehen.', lose: 'Genau so, wie ich es gesehen habe.' },
    grusha: { q: 'Mir ist kalt. Bringen wir es schnell hinter uns.', win: 'Du hast das Eis gebrochen. Gut gemacht.', lose: 'Eiskalt erwischt.' },
    janina: { q: 'Ein Ninja kündigt sich nicht an. Ups, jetzt habe ich es getan!', win: 'Du bist flinker als ein Ninja!', lose: 'Schon ein kleiner Tropfen Gift genügt.' },
    jasmin: { q: 'Ä-ähm … meine Pokémon sind hart wie Stahl. Bereit?', win: 'Oh … so stark! Danke für den Kampf.', lose: 'Stahl gibt nicht so leicht nach.' },
    siegfried: { q: 'Drachen dulden nur würdige Gegner. Zeig, was du kannst!', win: 'Die Drachen erkennen dich an.', lose: 'Der Zorn der Drachen wächst mit jedem Sieg.' },
    nurse: { q: 'Keine Sorge, hinterher heile ich alle wieder!', win: 'Toll gemacht! Und jetzt alle zur Untersuchung.', lose: 'Na, na. Da braucht jemand Pause und Pflege.' },
    norman: { q: 'Normal heißt nicht harmlos. Das wirst du gleich merken.', win: 'Außergewöhnlich. Ich bin stolz auf diesen Kampf.', lose: 'Die Grundlagen, Kind. Immer die Grundlagen.' },
    nio: { q: '… Hörst du sie auch? Sie wollen spielen …', win: '… Sie sagen, du bist nett …', lose: '… Sie kommen immer wieder …' },
    koga: { q: 'Pass auf, wohin du trittst! Fwahaha!', win: 'Du bist jeder Falle ausgewichen!', lose: 'Fwahaha! Mitten hinein getappt!' },
    angler: { q: 'Psst! Du verscheuchst die Fische. Na gut, ein Kampf!', win: 'So ein Fang ist mir noch nie entwischt.', lose: 'Geduld, Kleiner. Auch Karpador wird mal groß.' },
    hiker: { q: 'Hier oben ist die Luft dünn, aber meine Pokémon stehen fest!', win: 'Uff! Du hast mich umgehauen wie eine Lawine.', lose: 'Fest wie ein Fels! Hoho!' },
    collector: { q: 'Oh, das glitzert! Zeig mal deine Sammlung!', win: 'Deine Karten funkeln ja noch mehr als meine!', lose: 'Diese Karten sind mein ganzer Stolz!' },
    oak: { q: 'Ein Feldversuch! Hast du kurz Zeit für die Wissenschaft?', win: 'Faszinierend! Das muss in den Pokédex.', lose: 'Sehr aufschlussreich. Gleich notieren!' },
    giovanni: { q: 'Du stehst meinen Geschäften im Weg.', win: 'Hm. Du wärst eine Bereicherung für mein Team.', lose: 'Macht setzt sich durch. Immer.' },
    bromley: { q: 'Yo! Hier steht der große böse Bromley. Zerstörung ist sein Ding!', win: 'Bromley! Was ist bloß los mit dir?!', lose: 'Ha! Wer zuletzt steht, hat gewonnen. Merk dir das!' },
    rocko: { q: 'Mein Wille ist hart wie Fels. Komm da erst mal durch!', win: 'Du hast meine Verteidigung geknackt. Stark!', lose: 'Eine gute Abwehr ist die halbe Miete!' },
    lola: { q: 'Buh! Hab ich dich erschreckt? Meine Freunde wollen spielen!', win: 'Hihi, das hat Spaß gemacht! Mimigma mag dich.', lose: 'Eben war ich noch hier … und jetzt hast du verloren!' },
    achromas: { q: 'Welche Kraft schlummert in deinen Pokémon? Finden wir es heraus!', win: 'Großartig! Diese Daten übertreffen jede Erwartung.', lose: 'Interessant. Da steckt noch ungenutztes Potenzial.' },
    pepper: { q: 'Mit leerem Magen kämpft man nicht. Meine Truppe ist satt!', win: 'Puh. Dafür brauche ich jetzt ein ordentliches Sandwich.', lose: 'Siehst du? Gutes Essen gewinnt Kämpfe!' },
    fabi: { q: 'Ein einziges starkes Pokémon reicht. Darf ich vorstellen?', win: 'Stark! Dann trainieren wir zwei eben noch mehr.', lose: 'Siehst du? Auf meinen Starter ist Verlass!' },
    heiko: { q: 'Bleib nicht stehen! Wer sich entwickelt, der gewinnt!', win: 'Du bist über dich hinausgewachsen. Klasse!', lose: 'Da ist noch Luft nach oben. Trainier weiter!' },
    tourist: { q: 'Moment, erst ein Foto! So, jetzt kämpfen wir!', win: 'Das wird das beste Urlaubsfoto überhaupt!', lose: 'Juhu! Das schicke ich nach Hause!' }
  };
  // Elite-Rivalen (Wunsch des Nutzers): Kommt ab Stufe 125 (bis v605: 100) ein Rivale, ist es zu 20 % einer von ihnen. Man kann sie (vorerst) nicht freischalten, deshalb stehen sie nicht in TRAINERS.
  // ace = sein Animatic-Pokémon (zufällig aus den Sets, sonst aus extra), aceMove = feste erste Attacke, main = bevorzugte Pokémon (je Eintrag höchstens eins), must = davon immer dabei,
  // like = ähnliche, falls main in den Sets fehlt, type = danach dieser Typ (only: nur dieser Typ), n = Größe des Teams [von, bis], wx = Wetter, das den ganzen Kampf bleibt
  const ELITE_RIVAL_FROM = 125, ELITE_RIVAL_RATE = 0.2;
  const ELITE_RIVALS = {
    zyrus: { n: 'Zyrus', sub: 'Boss von Team Galaktik', img: TCG + 'de/sm/sm5/120/high.webp', n0: [4, 5], ace: /\bgiratina\b/i, drag: true,
      main: [/\bhoundoom\b/i, /\bgyarados\b/i, /\bcrobat\b/i, /\bhonchkrow\b/i, /\bweavile\b/i],
      like: /\b(houndour|murkrow|sneasel|golbat|zubat|magikarp|toxicroak|skuntank|purugly|drapion|spiritomb|mightyena|absol|umbreon|bronzong|mandibuzz|liepard)\b/i, type: 'Darkness',
      d: 'Giratina zerrt ein Pokémon aus deinem Team in die Zerrwelt. Es kommt erst nach einem Sieg zurück.',
      extra: [
        { id: 'sm8-97', name: 'Giratina', en: 'Giratina', img: TCG + 'de/sm/sm8/97/low.webp', type: 'Psychic', hp: 130, dmg: 130, atk: 'Schatteneinschlag', retreat: 3, weak: ['Darkness'], resist: ['Fighting'], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'sm11-86', name: 'Giratina', en: 'Giratina', img: TCG + 'de/sm/sm11/86/low.webp', type: 'Psychic', hp: 130, dmg: 70, atk: 'Schwarz vor Augen', retreat: 1, weak: ['Darkness'], resist: ['Fighting'], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'me06-045', name: 'Giratina', en: 'Giratina', img: TCG + 'de/me/me06/045/low.webp', type: 'Psychic', hp: 130, dmg: 120, atk: 'Chaoskriecher', retreat: 3, weak: ['Darkness'], resist: ['Fighting'], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'swsh11-131', name: 'Giratina VSTAR', en: 'Giratina VSTAR', img: TCG + 'de/swsh/swsh11/131/low.webp', type: 'Dragon', hp: 280, dmg: 280, atk: 'Nirgendwo-Einschlag', retreat: 2, weak: [], resist: [], rarEn: 'Holo Rare VSTAR', stage: 'VSTAR', evolveFrom: 'Giratina V', stars: 0, ex: false }
      ] },
    natural: { n: 'N', sub: 'König von Team Plasma', img: TCG + 'de/bw/bw3/101/high.webp', n0: [6, 6], ace: /\bzoroark\b/i, must: /^(?!.*\b(pikachu|charizard)\b).*\b(zekrom|reshiram)\b/i,
      main: [/\barcheops\b/i, /\bcarracosta\b/i, /\bvanilluxe\b/i, /\bklinklang\b/i, /\bdarmanitan\b/i],
      like: /\b(archen|tirtouga|vanillish|vanillite|klang|klink|darumaka|zorua|sigilyph|scrafty|scraggy|krookodile|krokorok|sandile|seismitoad|palpitoad|conkeldurr|gurdurr|liepard|purrloin|gigalith|boldore|ferrothorn|ferroseed|galvantula|joltik|unfezant|tranquill|leavanny|whimsicott|emolga)\b/i, type: ['Fighting', 'Water', 'Metal', 'Fire', 'Dragon'], // Typen seiner Liste
      d: 'Wird eines seiner Pokémon besiegt, machen alle anderen 10 % mehr Schaden.',
      extra: [
        { id: 'sv09-098', name: 'Ns Zoroark-ex', en: 'N\'s Zoroark ex', img: TCG + 'de/sv/sv09/098/low.webp', type: 'Darkness', hp: 280, dmg: 0, atk: 'Nachtjoker', retreat: 2, weak: ['Grass'], resist: [], rarEn: 'Double rare', stage: 'Stage1', evolveFrom: 'N\'s Zorua', stars: 0, ex: true },
        { id: 'sv10.5w-062', name: 'Zoroark', en: 'Zoroark', img: TCG + 'de/sv/sv10.5w/062/low.webp', type: 'Darkness', hp: 120, dmg: 30, atk: 'Gedankenstoß', retreat: 1, weak: ['Grass'], resist: [], rarEn: 'Rare', stage: 'Stage1', evolveFrom: 'Zorua', stars: 0, ex: false },
        { id: 'sv06.5-032', name: 'Zoroark', en: 'Zoroark', img: TCG + 'de/sv/sv06.5/032/low.webp', type: 'Darkness', hp: 120, dmg: 110, atk: 'Klauenschlitzer', retreat: 1, weak: ['Grass'], resist: [], rarEn: 'Rare', stage: 'Stage1', evolveFrom: 'Zorua', stars: 0, ex: false },
        { id: 'swsh8-171', name: 'Zoroark', en: 'Zoroark', img: TCG + 'de/swsh/swsh8/171/low.webp', type: 'Darkness', hp: 120, dmg: 100, atk: 'Nachtflut', retreat: 2, weak: ['Grass'], resist: [], rarEn: 'Uncommon', stage: 'Stage1', evolveFrom: 'Zorua', stars: 0, ex: false }
      ] },
    marc: { n: 'Marc', sub: 'Boss von Team Magma', img: TCG + 'de/xy/xy5/158/high.webp', n0: [5, 5], ace: /^(?!.*\blegend\b).*\bgroudon\b/i, aceMove: 'Vulkan', main: [], type: 'Fire', only: true, wx: 'sun',
      d: 'Die Sonne scheint den ganzen Kampf und lässt sich nicht vertreiben.',
      extra: [
        { id: 'xy5-85', name: 'Groudon EX', en: 'Groudon EX', img: TCG + 'de/xy/xy5/85/low.webp', type: 'Fighting', hp: 180, dmg: 130, atk: 'Riesiger Riss', retreat: 4, weak: ['Grass'], resist: [], rarEn: 'Ultra Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: true },
        { id: 'sv04-093', name: 'Groudon', en: 'Groudon', img: TCG + 'de/sv/sv04/093/low.webp', type: 'Fighting', hp: 130, dmg: 60, atk: 'Magma-Auswurf', retreat: 3, weak: ['Grass'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'me02.5-108', name: 'Groudon', en: 'Groudon', img: TCG + 'de/me/me02.5/108/low.webp', type: 'Fighting', hp: 140, dmg: 150, atk: 'Megatonnenfall', retreat: 3, weak: ['Grass'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'cel25-17', name: 'Groudon', en: 'Groudon', img: TCG + 'de/swsh/cel25/17/low.webp', type: 'Fighting', hp: 130, dmg: 120, atk: 'Riesiger Riss', retreat: 3, weak: ['Grass'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false }
      ] },
    adrian: { n: 'Adrian', sub: 'Boss von Team Aqua', img: TCG + 'de/xy/xy5/157/high.webp', n0: [5, 5], ace: /^(?!.*\blegend\b).*\bkyogre\b/i, aceMove: 'Tsunami', main: [], type: 'Water', only: true, wx: 'rain',
      d: 'Es regnet den ganzen Kampf und hört nicht auf.',
      extra: [
        { id: 'swsh12.5-037', name: 'Kyogre V', en: 'Kyogre V', img: TCG + 'de/swsh/swsh12.5/037/low.webp', type: 'Water', hp: 230, dmg: 210, atk: 'Aquataifun', retreat: 3, weak: ['Lightning'], resist: [], rarEn: 'Holo Rare V', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'me01-034', name: 'Kyogre', en: 'Kyogre', img: TCG + 'de/me/me01/034/low.webp', type: 'Water', hp: 150, dmg: 130, atk: 'Wellenwirbel', retreat: 3, weak: ['Lightning'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'sm12-53', name: 'Kyogre', en: 'Kyogre', img: TCG + 'de/sm/sm12/53/low.webp', type: 'Water', hp: 130, dmg: 130, atk: 'Wellenwirbel', retreat: 3, weak: ['Grass'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: false },
        { id: 'xy5-54', name: 'Kyogre EX', en: 'Kyogre EX', img: TCG + 'de/xy/xy5/54/low.webp', type: 'Water', hp: 180, dmg: 140, atk: 'Gigantischer Strudel', retreat: 4, weak: ['Grass'], resist: [], rarEn: 'Ultra Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: true }
      ] }
  };
  const ELITE_RIVAL_LV = 1; // Level über den normalen Gegnern der Stufe
  const ELITE_SLOTS = [['zyrus'], ['natural'], ['marc', 'adrian']]; // Marc und Adrian teilen sich einen Platz
  Object.assign(RIVAL_TALK, {
    zyrus: { q: 'Gefühle sind Schwäche. Ich erschaffe eine Welt ohne sie.', win: 'Unmöglich … Die Zerrwelt gibt dich wieder frei.', lose: 'Sieh genau hin. So endet deine unvollkommene Welt.' },
    natural: { q: 'Ich höre die Stimmen deiner Pokémon. Lass sie für sich sprechen!', win: 'Deine Pokémon … sie sagen, sie sind gern bei dir.', lose: 'Meine Freunde kämpfen für eine Welt der Wahrheit und der Ideale.' },
    marc: { q: 'Das Land soll wachsen! Groudon, lass die Erde glühen!', win: 'Meine Berechnungen … verbrannt zu Asche.', lose: 'Wie berechnet. Das Feuer der Erde kennt keine Gnade.' },
    adrian: { q: 'Har har! Das Meer holt sich alles zurück! Kyogre, los!', win: 'Du schwimmst gegen jede Strömung. Respekt!', lose: 'Har har har! Auf den Grund mit dir!' }
  });
  const rivalOf = tr => TRAINERS[tr] || ELITE_RIVALS[tr] || null; // Trainer oder Elite-Rivale
  const eliteOf = run => (run && run.rival && ELITE_RIVALS[run.rival.tr]) || null;
  const foeWx = run => { const E = eliteOf(run), G = run && run.gym && GYMS2[run.gym.who]; return (E && E.wx) || (G && G.wx) || null; }; // Wetter, das den ganzen Kampf bleibt (Marc, Adrian, Flavia)
  const isGyarados = c => /\b(gyarados|garados)\b/i.test((c?.en || '') + ' ' + (c?.name || ''));
  const OWN_BOOST = 2, isTorchicLine = c => /\b(torchic|combusken|blaziken|flemmli|jungglut|lohgock)\b/i.test((c?.en || '') + ' ' + (c?.name || ''));
  const trainerOf = run => (run && TRAINERS[run.trainer]) || null;
  // Achromas: Ist c das Pokémon mit dem niedrigsten Level im Team (Gleichstand: vorderer Platz), das höchste Level im Team, sonst 0
  function potenzial(run, c) { const L = run.team || []; if (L.length < 2) return 0; const u = L.reduce((a, b) => b.level < a.level ? b : a), hi = Math.max(...L.map(m => m.level)); return u.id === c.id && hi > u.level ? hi : 0; }
  // Werte, die der Trainer einer eigenen Karte im Kampf mitgibt; slot = Teamplatz (0 = erster), −1 = nicht im Team
  const trainerMods = (run, c, slot) => BAS.mods(run, apriMods(run, ALP.mods(run, trainerWerte(run, c, slot)))); // dazu die Wörter der Icognito (run.icog, alph.js) und die Möbel der Geheimbasis (run.basis, basis.js), gelten fürs ganze Team
  function trainerWerte(run, c, slot) {
    switch (run && run.trainer) {
      case 'volkner': return B.hasType(c, 'Lightning') ? { chainP: 0.15 } : {};
      case 'lee': return { flingP: 0.05, ...(B.hasType(c, 'Fighting') ? { hpMul: 1.1 } : {}) }; // Kampf-Attacken jedes Pokémon, KP nur für Kampf-Pokémon
      case 'mastrich': return { flingKb: 0.5 }; // Arenaleiter (Wunsch von Jan, 31.12.2026, vorher doppelter Rückstoß)
      case 'glutfried': return { koBomb: true }; // Arenaleiter (Wunsch von Jan, 31.12.2026, vorher überspringendes Feuer wie der Feuerspucker)
      case 'kate': return { aqua: 1.3, aquaCd: 1.1 }; // Arenaleiterin (Wunsch von Jan, 31.12.2026: Abklingzeit nur +10 %, sonst wie Marinus)
      case 'astor': return { giftSlow: true }; // Arenaleiter (Wunsch von Jan, 31.12.2026: Gift verlangsamt nur noch, hält nicht mehr länger)
      case 'norbert': return { plainCd: 0.9 }; // Arenaleiter: farblose Attacken −10 % Abklingzeit
      case 'marinus': return { aqua: 1.3 };
      case 'duo': return slot === 0 ? { dmgMul: 1.2 } : slot === 1 ? { guard: 0.8 } : {};
      case 'christoph': return isTorchicLine(c) ? { lvBonus: 0.08 } : {}; // Wunsch von Jan, 31.12.2026: 8 % statt 4 % pro Level (vorher fest 50 % mehr KP und Schaden)
      case 'henri': return isHenriMon(c) ? { second: 'Rechte Hand' } : {};
      case 'flo': return isMunchlax(c) ? { hpMul: 1.5, item2: 'leftovers', eatAt: FLO_EAT, canEvo: true } : isSnorlax(c) ? { hpMul: 1.5, item2: 'leftovers', eatAt: FLO_EAT, ownMv: FLO_MV } : {}; // item2: fester zweiter Itemplatz; eatAt: isst jede Beere schon unter diesem KP-Anteil; canEvo: Evolith wirkt; ownMv: eigene Attacke ist immer diese (29.12.2026, vom Nutzer)
      case 'fire': return { burnJump: 2 };
      case 'erika': return B.hasType(c, 'Grass') ? { hpMul: 1.3 } : {};
      case 'sabrina': return B.hasType(c, 'Psychic') ? { floatP: 0.1 } : {};
      case 'grusha': return { freezeP: 0.33 };
      case 'janina': return { poisonMul: 2 };
      case 'jasmin': return B.hasType(c, 'Metal') ? { deflect: true } : {};
      case 'siegfried': return B.hasType(c, 'Dragon') ? { fxMul: 0.5 } : {};
      case 'nurse': return run.stage ? {} : { rescue: 1 }; // eigener Run: Trank von Anfang an, eine Aufladung mehr (Jan, 02.01.2027, siehe trankAuf). Als Gegnerin (ohne Stufe), Geist und bei Violette heilt sie wie bisher
      case 'norman': return B.hasType(c, 'Colorless') ? { dmgMul: 1.2 } : {};
      case 'nio': return B.isGhost(c) ? { revive: 0.25 } : {};
      case 'koga': return { trapUp: { dur: 1.5, stun: 3 } };
      case 'angler': return isGyarados(c) ? { hpMul: 1.5, dmgMul: 1.5 } : {};
      case 'hiker': return c.retreat > 0 ? { hpAdd: 5 * c.retreat } : {};
      case 'lola': return { hideAt: 0.25, hideT: 2 };
      case 'achromas': { const lv = potenzial(run, c); return lv ? { lvTo: lv } : {}; }
      case 'pepper': return { twoB: true };
      case 'bensvenja': return isLunatone(c) ? { floatDuo: 0.5, duoN: 'luna' } : isSolrock(c) ? { floatDuo: 0.5, duoN: 'sol' } : {}; // Arenaleiter: 0,5 s schweben (Wunsch von Jan, 31.12.2026, vorher 1 s), solange beide stehen
      // Arenaleiter aus Johto und Hoenn
      case 'jens': return { fluch: 0.05 };
      case 'bianka': return isMiltank(c) ? { ownMv: 'Walzer', kugel: 2, hpMul: 2 } : {}; // Jan: Ihr Miltank hat Walzer mit doppelt so großer Kugel und 100 % mehr KP
      case 'flavia': return isTorkoal(c) ? { hpMul: 1.5 } : {}; // dazu immer Sonne: GYMS2.flavia.wx, foeWx
      case 'enigmara': return { strom: 0.08 };
      case 'bromley': return { lastUp: 0.3 };
      case 'rocko': return { bubbleN: 2 };
      // Top 4 (vom Nutzer, 27.12.2026)
      case 'herbaro': return { regen: 0.05 };
      case 'teresa': return { guardHit: 0.9 }; // Wunsch von Jan, 31.12.2026, vorher 0.75
      case 'bruno': return { fightUp: 0.8 };
      case 'ignaz': return { burnPct: 0.07 };
      case 'lucian': return { cdHit: 0.5 };
      case 'antonia': return { floatP: 0.175 };
      case 'narcisse': return { leech: 0.15 };
      case 'melanie': return { trotz: 1.5 }; // Wunsch von Jan: Fähigkeit passend zum Charakter
      case 'poppy': return B.hasType(c, 'Metal') ? { parryP: 0.5 } : {};
      case 'levy': return B.hasType(c, 'Dragon') ? { dmgMul: 1.25, cdStart: true } : {}; // Wunsch von Jan, 31.12.2026, vorher −25 % Abklingzeit
      case 'tara': return { weaken: 2 };
      case 'kahili': return { golf: 3 }; // Golferin: Abschlag (Wunsch von Jan: Fähigkeit passend zum Charakter)
      case 'willi': return { tele: 8 };
      case 'frida': return { frostN: 3 };
      case 'kamilla': return { rampe: 0.4 };
      case 'natural': return { mourn: 0.1 }; // Elite-Rivale N: je besiegtem Mitstreiter +10 % Schaden
    }
    return {};
  }
  const foeTrainer = run => run.geist ? run.geist.tr || null : run.rival ? run.rival.tr : run.rocket || !run.gym ? null : gymOf(run.gym).tr || null; // wessen Fähigkeit für das Gegnerteam gilt
  // Kurzer Hinweis in den Karteninfos, wenn der Trainer genau dieser Karte etwas gibt
  function trainerNote(run, c, slot) {
    const m = trainerWerte(run, c, slot), T = trainerOf(run);
    const neu = { lee: B.hasType(c, 'Fighting') ? '10 % mehr KP' : '', henri: 'zweite Attacke ist Rechte Hand', erika: '30 % mehr KP', sabrina: 'Attacken lassen Gegner zu 10 % schweben', jasmin: 'der erste Treffer im Kampf prallt ab', siegfried: 'Effekte halten nur halb so lang', norman: '20 % mehr Schaden', nio: 'steht einmal pro Kampf wieder auf', angler: '50 % mehr KP und Schaden', hiker: '+' + 5 * (c.retreat || 0) + ' KP durch Rückzug ' + (c.retreat || 0), achromas: 'kämpft so stark wie auf Level ' + m.lvTo, lola: 'verschwindet für 2 s, wenn es im Kampf als erstes unter 25 % KP fällt' }[run && run.trainer];
    if (run && run.trainer === 'flo') { const q = [...(run.team || []), ...(run.bank || [])].find(x => x.id === c.id); return !m.item2 ? '' : 'Flo: 50 % mehr KP, isst Beeren schon unter 60 % KP, trägt immer Überreste' + (!isMunchlax(c) ? ', kann immer ' + FLO_MV : q ? '. Beeren gegessen: ' + Math.min(FLO_FED, q.fed || 0) + ' von ' + FLO_FED + ', dann wird es zu Relaxo' : run.start ? '. Wird nach ' + FLO_FED + ' gegessenen Beeren zu Relaxo' : ''); }
    if (run && run.trainer === 'heiko') return c.canEvo ? 'Heiko: steigt beim Entwickeln um ' + HEIKO_UP + ' Level' : '';
    if (run && run.trainer === 'fabi') return (run.start ? isStarter(c) : [...(run.team || []), ...(run.bank || [])].some(x => x.id === c.id && x.ep2)) ? 'Fabi: bekommt doppelte Erfahrungspunkte' : '';
    if (neu) return Object.keys(m).length ? T.n + ': ' + neu : run.trainer === 'angler' && c.id === T.fixed.card.id ? 'Angler: +1 Level pro Stufe, wird auf Level 10 zu Garados' : '';
    return m.chainP ? 'Volkner: 15 % Chance auf Kettenblitz bei Treffern' : m.lvBonus ? 'Christoph: pro Level 8 % mehr KP und Schaden statt 4 %' : m.guard ? 'Jarry: erleidet 20 % weniger Schaden' : run && run.trainer === 'duo' && m.dmgMul ? 'Larry: macht 20 % mehr Schaden' : '';
  }

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const pickOne = (a, rnd) => a[Math.floor(rnd() * a.length)];
  // Glückshelm: das schlechte Feld (Totenkopf, Zerreißen) kommt halb so oft, die übrigen teilen sich den Rest. Gibt den Platz in der Liste zurück. Steht absichtlich nicht im Spiel
  function luckIdx(run, a, bad, rnd) {
    const n = a.length, x = rnd(), i = a.indexOf(bad); if (i < 0 || n < 2 || !hasBoost(run, 'helm')) return Math.min(n - 1, Math.floor(x * n));
    const p = 0.5 / n; if (x < p) return i;
    const j = Math.min(n - 2, Math.floor((x - p) / (1 - p) * (n - 1))); return j >= i ? j + 1 : j;
  }

  function newRun(mode, trainer) {
    const run = { mode: mode === 'nuzlocke' ? 'nuzlocke' : 'normal', stage: 1, losses: 0, phase: 'pick', team: [], bank: [], arena: 'classic', arenaSince: 0, bag: {}, offer: null, event: null, gym: null, gymNext: false, best: 0, wins: 0, badges: [] };
    const t = TRAINERS[trainer]; if (!t) return run;
    run.trainer = trainer; dameTrank(run);
    if (t.fixed) { run.team.push({ ...member(t.fixed.card.id, t.fixed.level, t.fixed.shiny), noEvolve: !!t.fixed.noEvolve }); run.phase = 'fight'; }
    if (t.start) { run.phase = 'pick'; run.start = { ...t.start, left: t.start.picks || 1 }; } // Startwahl läuft (Angler: zusätzlich zum festen Karpador)
    return run;
  }
  // Karten, aus denen die Startwahl zieht: nur der Typ des Trainers (gibt es ihn in den Sets nicht: alle), nie dieselbe Karte zweimal
  function startPool(run, ranked) {
    const st = run.start, own = teamIds(run), typed = ranked.filter(c => startFits(st, c));
    return (typed.length ? typed : ranked).filter(c => !own.has(c.id));
  }
  // Henri: alle Pummeluff und Famieps der Sets (ohne ex und GX); sind es weniger als 3, kommen ihre mitgelieferten Karten dazu
  function henriPool(ranked) { const l = ranked.filter(c => startFits(TRAINERS.henri.start, c)), da = new Set(l.map(c => c.id)); return l.length >= 3 ? l : l.concat(TRAINERS.henri.extra.filter(c => !da.has(c.id))); }
  const mix = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 3 Karten, möglichst beide Pokémon dabei. Stufe und Stärke zählen hier nicht, sonst käme Famieps (Entwicklung) am Anfang nie vor
  function henriOffer(run, ranked, rnd) { const own = teamIds(run), l = mix(henriPool(ranked).filter(c => !own.has(c.id)), rnd), one = l.find(c => B.speciesKey(c.en || c.name) !== B.speciesKey(l[0].en || l[0].name)); return mix(one ? [l[0], one, ...l.filter(c => c !== l[0] && c !== one)].slice(0, 3) : l.slice(0, 3), rnd); }
  // Flo: ein zufälliges Mampfaxo aus den Sets, gibt es dort keins, ein mitgeliefertes
  function floOffer(run, ranked, rnd) { const l = ranked.filter(isMunchlax); return [pickOne(l.length ? l : TRAINERS.flo.extra.filter(isMunchlax), rnd)]; }
  function lolaOffer(run, ranked, rnd) { const l = ranked.filter(c => isMimikyu(c) && !isExV(c) && minStage0(c, GATE) <= 1 && c.rank <= offerWindow(1).hi + LOLA_RANK); return [pickOne(l.length ? l : TRAINERS.lola.extra, rnd)]; }
  // Fabi: je ein Pflanzen-, Feuer- und Wasser-Starter, die Generation ist egal. Je Typ erst das Pokémon auslosen (jedes gleich oft), dann eine seiner Karten. Wie bei Lola nichts zu Starkes
  // Karten mit fremdem Typ (Delta Species) kommen nur, wenn ihn keiner der anderen beiden hat
  function fabiOffer(run, ranked, rnd) {
    const l = ranked.filter(c => isStarter(c) && !isExV(c) && minStage0(c, GATE) <= 1 && c.rank <= offerWindow(1).hi + LOLA_RANK), da = new Set();
    return mix(FABI_TYP.map(([typ, passt]) => {
      const ok = c => passt(c) && (c.type === typ || (!FABI_TYP.some(t => t[0] === c.type) && !da.has(c.type))), e = l.filter(ok), L = e.length ? e : TRAINERS.fabi.extra.filter(ok);
      const art = pickOne([...new Set(L.map(c => B.speciesKey(c.en)))], rnd), c = pickOne(L.filter(x => B.speciesKey(x.en) === art), rnd); da.add(c.type); return c;
    }), rnd);
  }
  // Genug Karten für die Startwahl geladen? (die Kartenwerte laden nach und nach)
  const startReady = (run, ranked) => !run || !run.start || !!run.offer || ranked.filter(c => startFits(run.start, c) && minStage(c) <= 1).length >= 3;
  // Stärke: KP × Schaden × Bonus² (Art Rare / Super Art Rare wie im Free for all)
  // Rahmenfarbe nach Seltenheit: 0 grau, 1 grün, 2 blau, 3 gelb, 4 lila, 5 gold
  const rarTier = r => B.rarTier(r);
  function power(c) { const b = B.rarMul(c); return B.effHp(c) * B.effDmg(c) * b * b; }
  // Super Art Rares (2 Sterne) werden ohne ihren Seltenheitsbonus eingeordnet: sie können dadurch vergleichsweise früh auftauchen,
  // bleiben aber durch STAR_CHANCE und TIER_CHANCE (Gold) sehr selten. Im Kampf zählt der volle Bonus.
  const SAR_EARLY = c => (c.stars || 0) >= 2;
  function rankPower(c) { if (!SAR_EARLY(c)) return power(c); return B.effHp(c) * B.effDmg(c); }
  function rank(poolMap) {
    const list = Object.values(poolMap || {}).filter(c => c && !c.skip && !c.noPool && c.id).map(c => ({ ...c, power: rankPower(c) }));
    list.sort((a, b) => a.power - b.power || (a.id < b.id ? -1 : 1));
    const n = list.length; list.forEach((c, i) => { c.rank = n > 1 ? i / (n - 1) : 0; });
    const rgb = Object.values(poolMap || {}).filter(c => c && c.rgbFremd && !c.skip); // Rang wie in der Liste, nach ihrer Stärke
    if (rgb.length) list.rgb = rgb.map(c => { const power = rankPower(c); return { ...c, power, rank: n ? list.filter(x => x.power < power).length / n : 0 }; });
    return list;
  }
  // Gegner je Kampf: am Anfang alle 2 Stufen einer mehr (Stufe 1–2: 1, 3–4: 2, 5–6: 3, 7–8: 4), ab Stufe 9 fünf. Erst ab der vierten Region (Sinnoh) sechs, mehr werden es nie (Jan, 02.01.2027, vorher ab Stufe 100 sechs und alle 100 Stufen einer mehr). Gilt auch für Arenaleiter, Rivalen und Elite-Rivalen
  const FOES_6 = 4, foeCap = run => regionVon(run) < FOES_6 ? MAX_TEAM : MAX_FOES;
  // Schwierigkeitskurve (per Testsimulation ganzer Runs eingestellt)
  const CFG = { e0: 0, es: 0.0066, span: 0.25, o0: 0.3, os: 0.01, lvFrom: 25, lvStep: 6.4 / 1.5 / 0.95 }; // lvStep: Stufen je Gegner-Level (bis v253: 8, v254: 25 % schneller, danach nochmal 50 % schneller, v806: 5 % langsamer, Jan, 31.12.2026; in Kanto seit v868 wieder wie davor, siehe KANTO_LV) · // Gegner 40 % langsamer, Angebote halb so schnell
  // Kartenvorkommen (v463, Wunsch des Nutzers): Ab Stufe 20 kommen stärkere Karten 30 % langsamer dazu, ab Stufe 50 um 50 % langsamer.
  // cardStage = „Kartenstufe“, nach der Stärke und Sperrstufen gehen, für Angebote und alle Gegner (Stufe 50 zählt wie 41, Stufe 100 wie 66). Level und Anzahl der Gegner hängen weiter an der echten Stufe
  const SLOW = [[20, 0.7], [50, 0.5]]; // [ab Stufe, Tempo]
  function cardStage(s) { let k = s; SLOW.forEach(([ab, v], i) => { const bis = SLOW[i + 1] ? SLOW[i + 1][0] : Infinity; if (s > ab) k -= (Math.min(s, bis) - ab) * (1 - v); }); return k; }
  // Früher Fund (v465, Wunsch des Nutzers): Jede gezogene Karte (Angebot und Gegner) hat eine kleine, mit der Stufe leicht steigende Chance,
  // eine zu sein, die eigentlich erst später käme, und zwar bis zu 30 % früher (ex ab Stufe 48 statt 68). Stufe 1: 2 %, Stufe 50: 4 %, Stufe 100: 6 %, höchstens 10 %
  const EARLY_MAX = 0.3, earlyRate = s => Math.min(0.1, 0.02 + 0.0004 * (s - 1));
  const earlyStage = (s, rnd) => s / (1 - EARLY_MAX * rnd()); // so weit wird vorausgeschaut
  // Gegner-Level (v528, Wunsch des Nutzers): ab Stufe 100 steigt es 20 % schneller, ohne Sprung. Gilt für alle Gegner, weil ihr Level hiervon abhängt
  const LV_FAST = [100, 1.2]; // [ab Stufe, Tempo]
  const foeRoh = s => s < CFG.lvFrom ? 1 : 1 + (s - CFG.lvFrom + Math.max(0, s - LV_FAST[0]) * (LV_FAST[1] - 1)) / CFG.lvStep; // ungerundet, ohne Regionen
  const KANTO_LV = 1 / 0.95, foeKanto = s => 1 + (foeRoh(s) - 1) * KANTO_LV; // In Kanto steigt es wieder 5 % schneller, also so schnell wie vor v806 (Jan, 01.01.2027). Ab Johto rechnet alles auf dieser Kurve, foeRoh gilt nur noch für die Liga in Kanto (ligaBasis)
  // Ab Region 2: beim Wechsel halbiert, danach steigt es je Region 20 % schneller als in der davor (Jan, 01.01.2027, bis v865: 10 %)
  const REGION_LV = 1.2, regBasis = run => { const ab = run.regAb || 200; return [ab, run.regLv || foeKanto(ab) / 2]; };
  function foeLevelRoh(s, run) { const n = regionVon(run); if (n < 2) return foeKanto(s); const [ab, lv] = regBasis(run); return Math.max(1, lv + (foeKanto(s) - foeKanto(ab)) * REGION_LV ** (n - 1)); }
  const foeLevel = (s, run) => Math.floor(foeLevelRoh(s, run) + 1e-9);
  // Resistenzen der Region (Jan, 31.12.2026): Jeder Gegner erleidet durch Attacken von zwei Typen weniger Schaden, in Johto 10 %, je weiterer Region 10 Punkte mehr. Jeder Typ steht genau zweimal da, keiner resistiert sich selbst.
  // Farblos-Attacken machen bei allen Gegnern 5 % weniger, Farblos-Gegner haben nur das. Ist der Typ auf der Karte eine Schwäche, gilt die Schwäche
  const REGION_RES = { Fire: ['Grass', 'Fairy'], Water: ['Fire', 'Metal'], Grass: ['Water', 'Fighting'], Lightning: ['Metal', 'Water'], Psychic: ['Fighting', 'Grass'],
    Fighting: ['Lightning', 'Darkness'], Darkness: ['Psychic', 'Fairy'], Metal: ['Psychic', 'Dragon'], Dragon: ['Lightning', 'Fire'], Fairy: ['Darkness', 'Dragon'] }, REGION_CUT = 0.1, FARBLOS_CUT = 0.05;
  function regionMods(run, c) { // Felder für Battle.makeFighter bei Gegnern
    const n = regionVon(run); if (n < 2) return {};
    const typ = (REGION_RES[c && c.type] || []).filter(t => !((c && c.weak) || []).includes(t)), reg = { typ, cut: REGION_CUT * (n - 1), farblos: FARBLOS_CUT, k: { normal: 1 - FARBLOS_CUT } };
    for (const t of typ) reg.k[B.TYPE_KEY[t]] = 1 - reg.cut;
    return { reg };
  }
  function curve(s, run) {
    const hi = clamp01(CFG.e0 + CFG.es * (cardStage(s) - 1));
    return { n: Math.min(Math.ceil(s / 2), foeCap(run)), lo: Math.max(0, hi - CFG.span), hi, lvl: foeLevel(s, run) };
  }
  // Ab welcher Stufe eine Karte erscheinen darf (Angebot und Gegner): Entwicklungen, ex/V und Mega ex erst später
  // Ab welcher Kartenstufe (cardStage) Entwicklungen, ex/V und Mega vorkommen: eigene Angebote halb so schnell, Gegner 40 % langsamer.
  // Echte Stufen seit v463: Angebote 16, 43, 68, 128, Gegner 13, 35, 52, 102
  const GATE = { stage1: 16, stage2: 36, ex: 50, mega: 80 }, GATE_FOE = { stage1: 13, stage2: 30, ex: 42, mega: 67 };
  // Super Art Rares: halbe Sperrstufe (z. B. V/ex-Alternate-Art ab Stufe 28 statt 68)
  function minStage(c, g = GATE) { const m = minStage0(c, g); return SAR_EARLY(c) ? Math.max(1, Math.round(m / 2)) : m; }
  const cardOpen = (c, stage, g) => minStage(c, g) <= cardStage(stage) + 1e-9; // darf die Karte auf dieser Stufe schon vorkommen?
  function minStage0(c, g) {
    const en = String(c.en || c.name || '');
    if (/^mega\s/i.test(en)) return g.mega;
    if (c.ex || /[\s-](ex|EX|GX|V|VMAX|VSTAR|V-UNION)$/.test(en.trim())) return g.ex;
    if (/stage\s*2/i.test(c.stage || '')) return g.stage2;
    if (/stage\s*1/i.test(c.stage || '')) return g.stage1;
    return 1;
  }
  function offerWindow(s) { return { lo: 0, hi: clamp01(CFG.o0 + CFG.os * (cardStage(s) - 1)) }; }
  // k Karten aus dem Rangfenster; zu wenige → Fenster erweitern; repeat: notfalls Wiederholungen
  function pickIn(list, lo, hi, k, rnd, exclude, repeat, boost, stage, gate, own, gold) {
    const ex = exclude || new Set(), alle = list, echte = L => L.filter(c => !c.rgbFremd).length; let pool = [];
    if (stage) { const al = list.filter(c => cardOpen(c, stage, gate)); if (al.length) list = al; } // noch nicht freigeschaltete Karten weglassen
    for (let w = 0; w <= 1.0001; w += 0.05) {
      pool = list.filter(c => !ex.has(c.id) && c.rank >= lo - w - 1e-9 && c.rank <= hi + w + 1e-9);
      if (echte(pool) >= k) break;
    }
    const out = [];
    // boost: IDs mit 10 % höherer Chance (z. B. schon gescannte Karten)
    // own: eigene Karten doppelt so oft (Trainer Züchter)
    const w = c => (boost && boost.has(c.id) ? SCAN_BOOST : 1) * (own && own.has(c.id) ? OWN_BOOST : 1) * (gold ? gold[rarTier(c.rarEn || c.rar)] || 1 : 1) * cardChance(c); // gold: { Rahmenstufe: so viel mal so oft }, neutrale Skills (seltenMul)
    const zieh = pool => { // eine Karte nach Gewicht ziehen und aus der Liste nehmen
      let x = rnd() * pool.reduce((a, c) => a + w(c), 0), i = 0;
      while (i < pool.length - 1 && (x -= w(pool[i])) > 0) i++;
      return pool.splice(i, 1)[0];
    };
    // Früher Fund: nur Karten, die für diese Stufe noch zu stark oder gesperrt sind. Gibt es keine, wird normal gezogen
    const frueh = () => {
      if (!stage || rnd() >= earlyRate(stage)) return null;
      const s = earlyStage(stage, rnd), top = hi + (gate === GATE_FOE ? CFG.es : CFG.os) * (cardStage(s) - cardStage(stage)) + 1e-9;
      const l = alle.filter(c => !c.rgbFremd && !ex.has(c.id) && !out.includes(c) && c.rank >= lo - 1e-9 && c.rank <= top && (c.rank > hi + 1e-9 || !cardOpen(c, stage, gate)) && cardOpen(c, s, gate));
      return l.length ? zieh(l) : null;
    };
    while (out.length < k && echte(pool)) { // ein fremdes RGB-Mew nie, nur weil sonst nichts übrig ist
      const c = frueh(); if (!c) { out.push(zieh(pool)); continue; }
      out.push(c); const i = pool.indexOf(c); if (i >= 0) pool.splice(i, 1);
    }
    if (repeat) { const src = out.length ? out.slice() : list; while (out.length < k && src.length) out.push(pickOne(src, rnd)); }
    return out;
  }
  // Leuchtendes Booster (Wunsch des Nutzers): 5 % der Booster-Events. Nur Karten, die gerade im Team sind (ohne Pokéball), alle schillernd
  const GLOW_RATE = 0.05;
  const glowCards = (run, ranked) => mitRgb(ranked, ranked).filter(c => run.team.some(m => m.id === c.id || LG.teile(m.id)[0] === c.id)); // verschmolzene LEGENDE: ihre obere Hälfte steht für sie
  function boosterGlow(run, ranked, rnd) { const e = run.event; if (!e || e.type !== 'booster') return false; if (e.glow == null) e.glow = glowCards(run, ranked).length > 0 && rnd() < GLOW_RATE; return e.glow; }
  // Neutrale Skills: legendäre (5) und epische Karten (4) je 50 % häufiger, jeden gibt es zweimal, zusammen also doppelt so oft (Jan, 01.01.2027). Gilt bei der Kartenwahl, im Premium-Booster, beim Händler und beim Wundertausch, nicht bei Gegnern
  const seltenMul = run => ({ 5: 1 + (neutral(run, 'Nlg') ? 0.5 : 0) + (neutral(run, 'Nl2') ? 0.5 : 0), 4: 1 + (neutral(run, 'Nep') ? 0.5 : 0) + (neutral(run, 'Np2') ? 0.5 : 0) });
  const goldP = run => PREMIUM.gold * seltenMul(run)[5], lilaP = run => Math.min(1 - goldP(run), PREMIUM.lila * seltenMul(run)[4]); // im Premium-Booster
  const offerN = run => !run.start && hasBoost(run, 'bonus') ? 4 : 3; // Bonuskarte: 4 statt 3, nicht bei der Startwahl
  // Premium-Booster: Seltenheit je Karte zuerst auslosen (PREMIUM), dann eine Karte davon. Sperrstufen gelten. Gibt es keine legendäre, wird es eine lila, sonst eine übrige.
  // Das Stärkefenster weitet pickIn nur so weit, bis es eine Karte dieser Seltenheit findet
  const PREMIUM = { lila: 0.5, gold: 0.1 };
  function premiumCards(run, ranked, rnd, boost, own) {
    const w = offerWindow(run.stage), da = new Set(), out = [], T = [[], [], []];
    for (const c of ranked) if (cardOpen(c, run.stage)) T[Math.max(0, rarTier(c.rarEn || c.rar) - 3)].push(c); // 0 übrige, 1 lila, 2 gold
    T[0] = mitRgb(T[0], ranked); // ohne „30 Jahre“ nicht als Goldkarte, sonst wären sie in Sets ohne Gold sicher dabei
    while (out.length < offerN(run)) {
      const x = rnd(), t = x < goldP(run) ? 2 : x < goldP(run) + lilaP(run) ? 1 : 0, L = [[0, 1, 2], [1, 0, 2], [2, 1, 0]][t].map(i => T[i].filter(c => !da.has(c.id))).find(l => l.length); if (!L) break;
      const [c] = pickIn(L, w.lo, w.hi, 1, rnd, null, false, boost, run.stage, undefined, own); da.add(c.id); out.push(c);
    }
    return out;
  }
  function makeOffer(run, ranked, rnd, boost) {
    if (run.only === 'glow') {
      const L = glowCards(run, ranked), out = []; while (out.length < offerN(run) && L.length) out.push(L.splice(Math.floor(rnd() * L.length), 1)[0]);
      if (out.length) return run.offer = out.map(c => { const o = { id: c.id, shiny: true }; if (rnd() < animaticRate(run)) { o.ani = true; o.mv = animaticMove(c, rnd, run); } return o; });
    }
    const w = offerWindow(run.stage), st = run.start, one = run.only && ranked.filter(c => c.type === run.only), list = st ? startPool(run, ranked) : one && one.length ? one : ranked, own = run.trainer === 'breeder' && !st ? teamIds(run) : null, misch = mitRgb(list, ranked, c => st ? startFits(st, c) && !teamIds(run).has(c.id) : list === ranked || c.type === run.only);
    let cards = run.only === 'gold' ? premiumCards(run, ranked, rnd, boost, own) : pickIn(misch, w.lo, w.hi, offerN(run), rnd, null, false, boost, run.stage, undefined, own, st ? null : seltenMul(run));
    if (st && st.flt === 'henri') cards = henriOffer(run, ranked, rnd);
    if (st && st.flt === 'flo') cards = floOffer(run, ranked, rnd);
    if (st && st.flt === 'lola') cards = lolaOffer(run, ranked, rnd);
    if (st && st.flt === 'fabi') cards = fabiOffer(run, ranked, rnd);
    if (st && st.all) for (let i = 0; i < 30 && new Set(cards.map(c => B.speciesKey(c.en || c.name))).size < cards.length; i++) cards = pickIn(misch, w.lo, w.hi, 3, rnd, null, false, boost, run.stage); // 3 verschiedene Pokémon
    if (st && !st.auto && cards.length < 3) { const da = new Set([...cards.map(c => c.id), ...teamIds(run)]); cards = cards.concat(pickIn(ranked.filter(c => !da.has(c.id)), w.lo, w.hi, 3 - cards.length, rnd, null, false, boost, run.stage)); } // zu wenig passende Karten in den Sets: mit anderen auffüllen
    run.offer = cards.map(c => {
      const o = { id: c.id, shiny: rnd() < shinyRate(run) || !!(st && st.shiny) };
      if (st && st.flt === 'trap') { const i = B.hasTrap(c); if (i >= 0) (run.atk = run.atk || {})[c.id] = i; } // Koga: der Starter hat sicher seine Fallen-Attacke
      if (st && st.flt === 'bubble') { const i = B.hasBubble(c); if (i >= 0) (run.atk = run.atk || {})[c.id] = i; } // Rocko: ebenso seine Schild-Attacke
      if (rnd() < animaticRate(run)) { o.ani = true; o.mv = animaticMove(c, rnd, run); } // Animatic: unabhängig vom Schillern
      else if (!st && neutral(run, 'Nat')) { const mv = animaticMove(c, rnd, run); if (mv) o.moves = [null, mv]; }
      return o;
    });
    return run.offer;
  }
  // Event Booster (v252): resealed, alle Karten haben denselben Typ (run.only). Danach eine normale Kartenwahl
  function packTypes(run, ranked) { const n = {}; for (const c of ranked) if (cardOpen(c, run.stage)) n[c.type] = (n[c.type] || 0) + 1; return Object.keys(n).filter(t => n[t] >= 3); }
  function openBooster(run, ranked, rnd, boost) {
    if (boosterGlow(run, ranked, rnd)) { run.event = null; run.offer = null; run.only = 'glow'; run.phase = 'pick'; makeOffer(run, ranked, rnd, boost); return run.only; }
    const e = run.event, ts = packTypes(run, ranked); if (!e || e.type !== 'booster' || !ts.length && !e.pk) return null;
    if (e.pk) run.box = true; // Lohn eines Auftrags: neue Tüte wie am Glücksautomaten, nicht resealed
    run.event = null; run.offer = null; run.only = e.pk === 'gold' || !ts.length ? 'gold' : pickOne(ts, rnd); run.phase = 'pick';
    makeOffer(run, ranked, rnd, boost); return run.only;
  }
  // Animatic: zweite Attacke sofort beim Erhalt. Eigener Typ (Eis bei eisigen Wasser-Karten), Stufe mindestens wie die eigene (mind. 2),
  // nie die eigene Attacke. Mew hat nie eine zweite Attacke (null).
  // Ab v177 nur Attacken, die zum Pokémon passen: Zufall aus den 5 passendsten, die es noch nicht kann (known: weitere Attacken)
  function animaticMove(c, rnd, run, known) {
    if (!c || fixedMoves(c, run)) return null;
    if (c.type2) c = B.halb(c, rnd() < 0.5 ? 0 : 1); // LEGENDE: Attacken beider Typen
    const k = B.kindOf(c), lo = Math.max(2, B.tierOf(B.effDmg(c))), own = festMove(run, c) || B.onlyMove(B.pairOf(c, k), atkPick(run, c.id, rnd)), have = [own, ...(known || [])].filter(Boolean).map(m => B.atk(m.k, m.tier, m.v)?.n);
    const get = lo => B.fitList(c, k, { lo }).filter(x => !have.includes(x.d.n)).slice(0, 5); let q = lo, L = get(q);
    while (L.length < 2 && q > 1) L = get(--q); // zu wenig Passendes ab dieser Stufe: auch niedrigere Stufen
    const x = pickOne(L, rnd);
    return x ? { k, tier: x.tier, v: x.v } : null;
  }
  // Eigene Attacke: Von den zwei passenden (B.pairOf) wird beim ersten Erscheinen einer Karte eine für den ganzen Run ausgelost (run.atk: Karten-ID → 0/1)
  function atkPick(run, id, rnd) {
    if (!run) return 0;
    const a = run.atk = run.atk || {}; if (a[id] !== 0 && a[id] !== 1) a[id] = (rnd || Math.random)() < 0.5 ? 0 : 1;
    return a[id];
  }
  // Reroll: beim Erreichen jeder Zehnerstufe 1 pro Session-Set mit mindestens 50 Karten (Wunsch des Nutzers); ungenutzte bleiben, jede Zehnerstufe nur einmal
  const REROLL_MIN = 50, REROLL_TEN = 10, REROLL_CAP = 100; // höchstens 10 je Zehnerstufe, höchstens 100 aufgespart (Wunsch des Nutzers). Wer schon mehr hat, behält sie
  // ids: gewählte Sets, sets: Set-Liste mit Kartenzahl. Ohne gewählte Sets gibt es 1, unbekannte Größe zählt mit
  const rerollSets = (ids, sets) => !ids.length ? 1 : ids.filter(id => { const x = (sets || {})[id], n = x && (x.total || x.official); return !n || n >= REROLL_MIN; }).length;
  function grantRerolls(run, nSets) {
    const tens = Math.floor(run.stage / 10), had = run.rrTens || 0;
    if (tens <= had) return 0;
    const plus = neutral(run, 'Nnz') ? 1 : 0, have = run.rerolls || 0; // Skill: 1 mehr je Zehnerstufe, zusätzlich zu den höchstens 10 aus Sets
    const add = Math.min((tens - had) * (Math.min(REROLL_TEN, Math.max(0, nSets | 0)) + plus), Math.max(0, REROLL_CAP - have));
    run.rrTens = tens; run.rerolls = have + add; return add;
  }
  const canReroll = run => run.rerolls > 0 && !(run.only === 'glow' && run.team.length <= offerN(run)); // leuchtendes Booster: bis 3 (Bonuskarte: 4) Karten im Team kämen nur dieselben
  function reroll(run, ranked, rnd, boost) {
    if (run.phase !== 'pick' || !canReroll(run)) return false;
    const old = new Set((run.offer || []).map(o => o.id));
    let best = null;
    for (let i = 0; i < 6; i++) { const o = makeOffer(run, ranked, rnd, boost); if (!best || o.filter(x => !old.has(x.id)).length > best.filter(x => !old.has(x.id)).length) best = o; if (o.every(x => !old.has(x.id))) break; }
    run.offer = best; run.rerolls--; return true;
  }
  // ani: Animatic (2 Attacken: eigene + mv; Mew ohne mv nur eine)
  const member = (id, level, shiny, ani, mv) => {
    const m = { id, level: level || 1, shiny: !!shiny, moves: [null], kos: 0 };
    if (ani) { m.animatic = true; if (mv) m.moves = [null, mv]; }
    return m;
  };
  // Level, auf dem neue Pokémon beginnen: 1, bei Prof. Eich ab Stufe 10 Level 2, ab Stufe 20 Level 3 usw.
  const newLevel = run => run && run.trainer === 'oak' ? 1 + Math.floor((run.stage || 1) / 10) : 1;
  const neuPlus = run => run && run.neuLv || 0; // Glücksautomat „Neue Karten +1 Level“ (Jan, 29.12.2026): gilt den ganzen Run für jede neue Karte, egal woher (Kartenwahl, Begegnung, Beute, Tausch), und stapelt sich
  const LBALL_UP = 1, lballPlus = run => LBALL_UP * (run && run.boosts || []).filter(b => b.k === 'lball').length; // Levelball (Jan, 31.12.2026): je Ball +1 Level (Jan, 1.1.2027, vorher 2), unbegrenzt stapelbar, addiert sich mit Prof. Eich
  const pickLevel = run => newLevel(run) + neuPlus(run) + (neutral(run, 'Nlv') ? 5 : 0) + lballPlus(run); // Nlv und Levelball nur bei der Kartenwahl (Vorgabe des Nutzers), nicht bei Begegnung, Tausch oder Beute
  const fromPick = (pick, level) => { const m = member(pick.id, level, pick.shiny, pick.ani, pick.mv); if (pick.moves) m.moves = pick.moves.map(x => x && { ...x }); for (const k of ['item', 'berry', 'berry2', 'hpUp', 'dmgUp', 'rv', 'her', 'reif']) if (pick[k]) m[k] = pick[k]; return m; }; // moves: Beute des Superballs kann schon zwei Attacken; item, berry, hpUp, dmgUp: Pokémon eines Geists. her: Name der Person, von der es kommt (Superball oder Geist), sonst fehlt es
  // Jedes Pokémon, das neu dazukommt: Pepper gibt ihm eine zufällige Beere. Bei allen anderen Trainern gibt es keinen zweiten Beerenplatz (Beute eines Geists)
  function neuDabei(run, m, rnd = Math.random) { if (!twoB(run)) delete m.berry2; else if (!m.berry2) putItem(m, pickItem(berryKeys().filter(k => k !== m.berry), rnd), run); return m; }
  // Animatic-Kopie als Level-Up: Karte wird Animatic und bekommt ihre zweite Attacke, falls sie erst eine hat
  function makeAnimatic(m, mv) {
    m.animatic = true; m.moves = m.moves && m.moves.length ? m.moves : [null];
    if (mv && m.moves.length < 2) m.moves.push(mv);
  }
  // Giovanni: gefundene Items warten, bis kein anderes Event ansteht, und kommen dann als „Fund“ (wer soll es tragen?)
  // Team Rockets Superball: Beute (run.snatch) zuerst, sie wartet genauso
  // Items eines Pokémon, das für immer geht (ersetzt, Händler, Wundertausch): Das Spiel fragt gleich danach, wer sie bekommt. Ein wartendes Event kommt danach (event.nach)
  function erben(run, m) { for (const k of ['item', 'berry', 'berry2']) if (m && m[k] && ITEMS[m[k]]) (run.erbe = run.erbe || []).push({ k: m[k], von: m.id }); }
  function popFind(run) {
    if ((run.erbe || []).length && run.team.length) { const q = run.erbe.shift(), nach = run.event; if (!run.erbe.length) delete run.erbe; run.event = { type: 'shop', items: [q.k], pick: q.k, found: q.rad ? 'rad' : 'erbe', von: q.von, ...(nach ? { nach } : {}) }; return true; }
    const sn = !run.event && run.snatch; if (sn) { delete run.snatch; if (sn.trio || !teamIds(run).has(sn.leg.id)) run.event = { type: 'snatch', ...sn, leg: { ...sn.leg, level: sn.leg.level + neuPlus(run), her: sn.from.replace(/^Geist von /, '') } }; }
    if (!run.event && (run.finds || []).length && run.team.length) { const q = run.finds.shift(), k = q.k || q; run.event = { type: 'shop', items: [k], pick: k, found: q.von || true }; } // q: Item, bei einer LEGENDE-Fusion { k, von }
    if (!run.event && run.team.length && eiReif(run)) run.event = { type: 'egg' }; // Welches Pokémon schlüpft, lost eiSchlupf, sobald die Karten geladen sind
    if (!run.event && run.eiDa && run.team.length) { if (!--run.eiDa) delete run.eiDa; run.event = { type: 'find', ei: true, won: true }; } // gewonnenes Ei, für das im Pokéball kein Platz war
    if (!run.event && run.moebel) { const m = run.moebel.shift(); if (!run.moebel.length) delete run.moebel; if (m && BAS.offen(run)) run.event = { type: 'basis', fund: 'slot', m, w: [m] }; } // am Glücksautomaten gewonnenes Möbelstück aufstellen
    if (!run.event && (run.packs || []).length && run.team.length) { run.event = { type: 'booster', pk: run.packs.shift(), glow: false }; if (!run.packs.length) delete run.packs; } // Booster als Lohn eines Auftrags
    if (!run.event && sternVoll(run) && run.team.length) { delete run.sterne; run.event = { type: 'jirachi' }; } // 17 Sterne beisammen
    if (!run.event && run.dig && run.team.length) { delete run.dig; run.event = { type: 'dig' }; } // Untergrund auf dem Weg in die neue Arena
    if (!run.event && run.begDa && run.team.length) { run.event = { type: run.begDa }; delete run.begDa; } // Begegnung (BEGEGNUNG)
    if (!run.event && run.foNoch && run.team.length) { delete run.foNoch; if (fossilDran(run)) run.event = { type: 'fossil' }; } // im Labor liegt noch ein Fossil, das erwachen kann
    return !!run.event;
  }
  // Funde aus Schätzen in der Arena (Jan, 30.12.2026): sim.funde = [{ k: 'bonbon' | 'item', von: Karten-ID }]. Nach einem gewonnenen Kampf zeigt das Spiel sie einzeln, noch vor Kartenwahl, Event und Traineritem.
  // run.fundZu merkt sich so lange, wie es danach weitergeht. Mehrere Bonbons des gleichen Finders kommen zusammen
  function fundeRein(run, funde, rnd) {
    const L = []; for (const q of funde || []) {
      const da = q.k === 'bonbon' && L.find(x => x.k === 'bonbon' && x.von === q.von);
      if (da) da.n++; else if (q.k === 'bonbon') L.push({ k: 'bonbon', von: q.von, n: 1 }); else L.push({ k: pickItem(lootKeys(run).filter(k => !ITEMS[k].berry), rnd), von: q.von });
    }
    if (!L.length || run.phase === 'over' || !run.team.length) return [];
    const alle = [...L]; run.funde = L; run.fundZu = { phase: run.phase, event: run.event || null, boost: run.boost || null }; fundWeiter(run); return alle;
  }
  function fundWeiter(run) {
    const q = (run.funde || []).shift(); run.event = run.boost = null;
    if (!q) { const z = run.fundZu; delete run.funde; delete run.fundZu; run.phase = z.phase; run.event = z.event; run.boost = z.boost; return; }
    if (q.k === 'bonbon') { run.boost = { offer: [], candy: q.n, von: q.von, fund: true }; run.phase = 'boost'; }
    else { run.event = { type: 'shop', items: [q.k], pick: q.k, found: 'schatz', von: q.von }; run.phase = 'event'; }
  }
  // Erst ab Johto (Jan, 31.12.2026): Überreste, Steinbrustpanzer, Reif der Tapferkeit. Was man schon trägt, bleibt
  const JOHTO_ITEMS = new Set(['leftovers', 'plate', 'valor']), itemDa = (run, k) => !JOHTO_ITEMS.has(k) || regionVon(run) > 1;
  const lootKeys = run => Object.keys(ITEMS).filter(k => !ITEMS[k].life && itemDa(run, k));
  function nextPhase(run) { popFind(run); run.offer = null; delete run.only; delete run.box; delete run.leg; run.phase = run.event ? 'event' : 'fight'; latiZurueck(run); }
  // Kartenwahl: gleiche Karte (auch in anderer Seltenheit, siehe gleicheKarte) = Level-Up (schillernde Kopie macht die Karte schillernd, Animatic-Kopie macht sie Animatic), sonst neu ins Team
  function applyPick(run, pick, releaseIdx, toBankNew, releaseBankIdx, poolMap) { // poolMap: nötig, damit sich ein eigenes Pokémon zu der Karte entwickeln kann
    run.bank = run.bank || [];
    if (run.start) { // Startwahl eines Trainers
      if (run.start.all) return takeStart(run) ? 'add' : 'needRelease';
      const neu = neuDabei(run, fromPick(pick, run.start.level)); run.team.push(neu); run.offer = null;
      if (run.start.item) putItem(neu, pickItem(lootKeys(run), Math.random)); // Giovanni
      if (run.start.berry) putItem(neu, run.start.berry); // Flo
      if (run.start.flt === 'fabi') neu.ep2 = true; // Fabi: nur sein Starter
      if (--run.start.left <= 0) { run.start = null; nextPhase(run); }
      return 'add';
    }
    const da = m => gleicheKarte(m.id, pick.id), have = run.team.find(da) || run.bank.find(da) || careMembers(run).find(da); // auch Bank- und Pensions-Karten steigen auf
    if (have) { const up = ersetzt(run, have, pick.id); if (up) aufwerten(run, have, pick.id); else have.level++; if (pick.shiny) have.shiny = true; if (pick.ani) makeAnimatic(have, pick.mv); nextPhase(run); return up ? 'upgrade' : 'levelup'; }
    const vor = entwicklungVon(run, pick.id, poolMap); if (vor) { entwickle(run, vor, pick.id, poolMap); if (pick.shiny) vor.shiny = true; if (pick.ani) makeAnimatic(vor, pick.mv); nextPhase(run); return 'evolve'; }
    const spaet = vorstufeVon(run, pick.id, poolMap); if (spaet) { spaet.level++; if (pick.shiny) spaet.shiny = true; if (pick.ani) makeAnimatic(spaet, pick.mv); nextPhase(run); return 'levelup'; } // Karte einer früheren Stufe
    if (run.team.length < MAX_TEAM) { run.team.push(neuDabei(run, fromPick(pick, pick.level || (run.team.length || run.wins ? pickLevel(run) : START_LEVEL)))); nextPhase(run); return 'add'; } // Startkarte beginnt auf Level 3
    if (releaseBankIdx != null && run.bank[releaseBankIdx]) { erben(run, run.bank[releaseBankIdx]); run.bank[releaseBankIdx] = neuDabei(run, fromPick(pick, pick.level || pickLevel(run))); nextPhase(run); return 'replacedBank'; } // Bank-Karte abgeben, neue kommt in den Pokéball
    if (toBankNew && run.bank.length < maxBank(run)) { run.bank.push(neuDabei(run, fromPick(pick, pick.level || pickLevel(run)))); nextPhase(run); return 'bank'; }
    if (releaseIdx == null || !run.team[releaseIdx]) return 'needRelease';
    const old = run.team[releaseIdx]; run.team[releaseIdx] = neuDabei(run, fromPick(pick, pick.level || pickLevel(run)));
    if (run.bank.length < maxBank(run)) { run.bank.push(old); nextPhase(run); return 'replacedToBank'; } // abgegebene Karte zuerst in den Pokéball
    erben(run, old); nextPhase(run); return 'replaced';
  }
  // Vorschau einer angebotenen Karte: so käme sie ins Team (oder, wenn schon da, nach dem Level-Up). Ändert nichts am Run
  function previewPick(run, pick, poolMap) {
    const all = [...run.team, ...(run.bank || []), ...careMembers(run)], have = run.start ? null : all.find(m => gleicheKarte(m.id, pick.id));
    const vor = have ? null : entwicklungVon(run, pick.id, poolMap);
    if (vor) { const m = JSON.parse(JSON.stringify(vor)); entwickle({ ...run, learnQ: [] }, m, pick.id, poolMap); if (pick.shiny) m.shiny = true; if (pick.ani) makeAnimatic(m, pick.mv); return { m, up: true, evo: vor, alt: vor.id, slot: run.team.indexOf(vor) }; }
    const spaet = have ? null : vorstufeVon(run, pick.id, poolMap);
    if (spaet) { const m = JSON.parse(JSON.stringify(spaet)); m.level++; if (pick.shiny) m.shiny = true; if (pick.ani) makeAnimatic(m, pick.mv); return { m, up: true, stufe: spaet, alt: spaet.id, slot: run.team.indexOf(spaet) }; }
    if (!have) return { m: fromPick(pick, pick.level ? pick.level : run.start ? run.start.level : run.team.length || run.wins ? pickLevel(run) : START_LEVEL), up: false, slot: run.team.length < MAX_TEAM ? run.team.length : -1 };
    const m = JSON.parse(JSON.stringify(have)), tausch = ersetzt(run, have, pick.id); if (tausch) { run.atk = run.atk || {}; aufwerten({ ...run, learnQ: [], st: null }, m, pick.id); } else m.level++; if (pick.shiny) m.shiny = true; if (pick.ani) makeAnimatic(m, pick.mv);
    return { m, up: true, tausch, alt: have.id, slot: run.team.indexOf(have) };
  }
  function takeStart(run) { // Züchter: alle Karten des ersten Angebots
    if (!run.start || !run.start.all || !(run.offer || []).length) return false;
    for (const o of run.offer) run.team.push(fromPick(o, run.start.level));
    run.start = null; nextPhase(run); return true;
  }
  function swapSlots(run, i, j) { if (i === j || !run.team[i] || !run.team[j]) return false; [run.team[i], run.team[j]] = [run.team[j], run.team[i]]; return true; } // Teamplätze tauschen (Larry & Jarry)
  // Trainieren statt Karte nehmen: Team und Pokéball bekommen Erfahrung wie für einen besiegten Gegner. Gibt die aufgestiegenen Karten zurück
  const trainXp = run => 1 + ['Ntr', 'Nt2', 'Nt3', 'Nt4'].filter(k => neutral(run, k)).length; // neutrale Skills: je +1 Erfahrung mehr (Jan, 02.01.2027). Zählt für das Glücks-Ei weiter als ein besiegter Gegner
  function skipPick(run, xpUp) {
    if (run.start || run.phase !== 'pick') return [];
    if (run.only) { nextPhase(run); return []; } // gefundener Booster: keine Karte nehmen, kein Training
    const up = [...run.team, ...(run.bank || [])].filter(m => gainXp(m, trainXp(run), xpUp && xpUp(m.id), 1, eiN(run))); nextPhase(run); return up;
  }
  // Arenaleiter, Top 4 und Champions sollen sich in einem Run möglichst nicht wiederholen (Jan, 31.12.2026): Wer noch nicht oder am seltensten dran war, kommt zuerst. run.leiter: besiegte Arenaleiter (Typ oder Schlüssel aus GYMS2)
  const oft = (L, k) => (L || []).filter(x => x === k).length, selten = (L, z) => [...L].sort((a, b) => z(a) - z(b));
  function chooseGym(run, ranked, rnd) {
    ranked = ohneRgb(ranked);
    run.gymNext = false; run.gymSince = 0; // Arenakampf kommt: Chance fängt wieder klein an
    if (!ranked.length) { if (run.seen) delete run.seen.duel; return null; } // keine Karten geladen: zählt nicht als Auftritt
    const ph = ligaPhase(run);
    if (ph === 'champ') { const k = selten(mix(Object.keys(CHAMPS), rnd), x => oft(run.champs, x))[0]; return run.gym = { champ: k, n: CHAMPS[k].n, pick: [] }; }
    if (ph === 'top') { run.top4 = run.top4 || { who: selten(mix(Object.keys(TOP4), rnd), k => oft(run.tops, k)).slice(0, 4), won: 0 }; return run.gym = { top: run.top4.who[run.top4.won], n: TOP_N, pick: [], deko: 1 + Math.floor(rnd() * 1e9) }; } // nach einer Niederlage kommt dasselbe Mitglied wieder
    const n = {}; for (const c of ranked) n[c.type] = (n[c.type] || 0) + 1;
    const da = badgesOf(run), neu = Object.keys(GYMS).filter(t => !da.includes(t)), ok = gymPasst(run, ranked, ranked), fit = neu.filter(t => ok.some(c => c.type === t) || ok.some(c => echt(c, spielTyp(t)))), types = fit.filter(t => n[t] >= 3); // keiner zweimal, bis der Champion besiegt ist · fit: hat Pokémon, die zur Stufe passen
    const leiter = t => [t, ...Object.keys(GYMS2).filter(k => GYMS2[k].type === t)], z = t => Math.min(...leiter(t).map(k => oft(run.leiter, k))), W = types.length ? types : fit.length ? fit : neu, min = Math.min(...W.map(z));
    const type = pickOne(W.filter(t => z(t) === min), rnd), w = pickOne(leiter(type).filter(k => oft(run.leiter, k) === min), rnd), who = w !== type && w; // alle Leiter eines Typs gleich oft
    return run.gym = { type, ...(who ? { who } : {}), n: gymSize(run, rnd), pick: [] }; // zufällige Anzahl Pokémon
  }
  // Arenaleiter sind freiwillig (Jan, 31.12.2026): Auslassen kostet nichts, danach kommt der normale Kampf der Stufe. Top 4 und Champion bleiben Pflicht
  const gymFrei = run => !!(run.gym && run.gym.type && run.phase === 'fight' && !run.geist && !run.rival && !run.rocket);
  const skipGym = run => { if (!gymFrei(run)) return false; run.gym = null; run.gymNext = false; return true; };
  // Arenakampf: so viele eigene Karten (Team oder Pokéball) wählen, wie der Arenaleiter Pokémon hat
  const duel = run => run.geist || run.rival || run.rocket || (run.beg && run.beg.n && run.beg.team ? run.beg : null) || run.gym; // Kampf mit Kämpferwahl: Geist, Rivale oder Team Rocket zuerst, sonst Arenaleiter
  const gymNeed = run => duel(run) ? Math.min(duel(run).n || GYM_MAX, run.team.length + (run.bank || []).length) : 0;
  function toggleGymPick(run, id) {
    const g = duel(run); if (!g) return false;
    const pk = g.pick = g.pick || [], i = pk.indexOf(id);
    if (i >= 0) { pk.splice(i, 1); return true; }
    if (pk.length >= gymNeed(run) || ![...run.team, ...(run.bank || [])].some(m => m.id === id)) return false;
    pk.push(id); return true;
  }
  function gymReady(run) {
    const g = duel(run); if (!g) return false;
    const own = new Set([...run.team, ...(run.bank || [])].map(m => m.id)); g.pick = (g.pick || []).filter(id => own.has(id)); // weg sind weg
    return gymNeed(run) > 0 && g.pick.length === gymNeed(run);
  }
  // Pokémon von Arenaleitern (v258, seit v528 10 bis 28 statt 30 %): höheres Level als normale Gegner der Stufe (mindestens +1), zu 50 % eine zweite, passende Attacke. Steht absichtlich nicht im Spiel
  const LIGA_LV = 0.95; // Level von Arenaleitern, Top 4 und Champions steigen in allen Regionen nochmal 5 % langsamer als die der übrigen Gegner (Jan, 01.01.2027). Der Mindestabstand (+1 bzw. +2) bleibt
  // In Kanto hat jedes ihrer Pokémon ein Level weniger als in v867 (Jan, 01.01.2027): Sie rechnen dort weiter mit foeRoh statt foeKanto, am Ende minus 1. Ab Johto unverändert
  const LIGA_KANTO = 1, ligaBasis = run => regionVon(run) < 2 ? Math.floor(foeRoh(run.stage) + 1e-9) : foeLevel(run.stage, run), ligaMinus = (run, lv) => regionVon(run) < 2 ? Math.max(1, lv - LIGA_KANTO) : lv;
  const GYM_MOVE2 = 0.5, GYM_LV_MIN = 0.1, GYM_LV_MAX = 0.28, gymLevel = (lvl, rnd) => Math.max(lvl + 1, Math.round(lvl * LIGA_LV * (1 + GYM_LV_MIN + rnd() * (GYM_LV_MAX - GYM_LV_MIN))));
  // Team des Arenaleiters: wird einmal ausgelost und bleibt dann, damit man es vor dem Kampf ansehen kann
  // Kampfstil: eigene Karten stellt der Spieler ein (m.style, fehlt = Ausgewogen). Arenaleiter, Rivalen und Team Rocket bekommen passende
  // Startformation (Jan, 02.01.2027): Raster mit 5 Spalten (links … rechts) und 3 Reihen (vorn, Mitte, hinten), Feld = Reihe * 5 + Spalte. run.form = {k: Name oder '' (eigene), z: die fünf Felder}, fehlt = der gewohnte Bogen.
  // Der Platz hängt an der Karte (m.pl) und übersteht so Entwicklung, Platztausch und Pokéball. Neue Karten nehmen das erste freie Feld aus z. Nur das eigene Team, aufgestellt wird in battle.js (formation)
  const FORMEN = { '2-3': [1, 3, 12, 10, 14], '3-2': [2, 0, 4, 11, 13], '1-3-1': [2, 7, 5, 9, 12], '2-1-2': [1, 3, 7, 11, 13], '1-4': [2, 11, 13, 10, 14], '4-1': [1, 3, 0, 4, 12], '5': [7, 6, 8, 5, 9] };
  const BOGEN = [[], [12], [11, 13], [5, 12, 9], [5, 11, 13, 9], [5, 11, 12, 13, 9], [5, 10, 11, 13, 14, 9]], FELD_FREI = [7, 6, 8, 5, 9, 12, 11, 13, 10, 14, 2, 1, 3, 0, 4];
  function formPlaetze(run, list = run.team) { // Feld je Karte in list, null = Bogen
    if (!run.form) return null; const da = new Set(), P = list.map(m => m.pl >= 0 && m.pl < 15 && !da.has(m.pl) ? (da.add(m.pl), m.pl) : null);
    return P.map(p => { if (p != null) return p; p = [...run.form.z, ...FELD_FREI].find(q => !da.has(q)); da.add(p); return p; });
  }
  const formZeige = (run, list = run.team) => formPlaetze(run, list) || (BOGEN[list.length] || FELD_FREI).slice(0, list.length); // fürs Fenster: der Bogen ungefähr im Raster
  function formWahl(run, k, list = run.team) { // '' = Bogen. Wer vorn steht, bleibt möglichst vorn
    if (k && !FORMEN[k]) return false; const alt = run.form && formPlaetze(run, list), reihe = p => Math.floor(p / 5);
    for (const m of [...run.team, ...(run.bank || [])]) delete m.pl; if (!k) { delete run.form; return true; }
    list.map((m, i) => [m, i]).sort(([, a], [, b]) => alt ? reihe(alt[a]) - reihe(alt[b]) || a - b : a - b).forEach(([m], i) => { if (i < 5) m.pl = FORMEN[k][i]; });
    run.form = { k, z: [...FORMEN[k]] }; return true;
  }
  function formLege(run, i, feld, list = run.team) { // Karte i auf ein Feld, steht dort schon eine, tauschen beide
    if (!list[i] || !(feld >= 0 && feld < 15)) return false; const P = formZeige(run, list), von = P[i], j = P.indexOf(feld); if (von === feld) return false;
    const z = run.form ? [...run.form.z] : [...BOGEN[5]]; P[i] = feld; if (j >= 0) P[j] = von; else { const q = z.indexOf(von); if (q >= 0) z.splice(q, 1); if (!z.includes(feld)) z.unshift(feld); }
    list.forEach((m, n) => { m.pl = P[n]; }); const s = [...z].sort() + ''; run.form = { k: Object.keys(FORMEN).find(k => [...FORMEN[k]].sort() + '' === s) || '', z }; return true;
  }
  function setStyle(run, idx, k) { const m = at(run, idx); if (!m) return false; if (B.STYLES[k]) m.style = k; else delete m.style; return true; }
  // Beschützer: Schützling wählen (j = Teamplatz, null = immer der schwächste). wid ist ein festes Kennzeichen an der Karte, es übersteht Entwicklung, Platztausch und Pokéball
  function setWard(run, idx, j) {
    const m = at(run, idx), w = j == null ? null : run.team[j]; if (!m || w === m) return false; if (!w) { delete m.ward; return true; }
    if (!w.wid) w.wid = run.widN = (run.widN || 0) + 1; m.ward = w.wid; return true;
  }
  const wardOf = (run, m) => m.ward ? [...run.team, ...(run.bank || [])].find(x => x.wid === m.ward && x !== m) || null : null;
  function giveStyles(run, ranked, team, rnd, tr) {
    const cards = [...ranked, ...(tr ? trainerCards(tr) : [])];
    return team.map(e => {
      const c = cards.find(x => x.id === e.id); if (!c) return e;
      const f = B.makeFighter({ ...c, level: e.level, moves: e.moves || null, pick: atkPick(run, e.id, rnd) }), d = f.def, rt = c.retreat || 0, w = { '': 1, effect: 1, finisher: 1, pack: 1 };
      if (d.dash || d.self || B.trigOf(d, f.k) < 60) Object.assign(w, { aggro: 3, assassin: rt <= 1 || d.blink ? 3 : 0, guard: rt >= 3 ? 3 : 0 }); // Nahkampf: draufgehen, flinke nach hinten durch, schwere schützen
      else Object.assign(w, { careful: 3, effect: d.r || d.arch === 'beam' ? 3 : 2, gather: 1 });
      let x = rnd() * Object.values(w).reduce((a, n) => a + n, 0), s = ''; for (const k in w) if ((x -= w[k]) < 0) { s = k; break; }
      return s ? { ...e, style: s } : e;
    });
  }
  // Karten eines Typs. Haben die Sets zu wenige: dazu alle, die in den Spielen diesen Typ haben (Fee, Drache …), notfalls irgendwelche. real: dieser Typ aus den Spielen zuerst (Boden, Geist, Flug)
  const echt = (c, t) => TY.von(c.en || c.name, B.fitKey).includes(t), arten = L => new Set(L.map(x => B.fitKey(x.en || x.name))).size;
  const spielTyp = type => { const k = B.TYPE_KEY[type]; return k === 'metal' ? 'steel' : k; }; // so heißt der Typ in den Spielen (typen.js)
  function typPool(ranked, type, min, real) {
    const kt = ranked.filter(c => c.type === type), l = real ? kt.filter(c => echt(c, real)) : []; if (l.length && arten(l) >= min * 3) return l; // genug Auswahl, sonst wäre das Team zu schwach
    if (arten(kt) >= min) return kt;
    const t = spielTyp(type), mehr = [...kt, ...ranked.filter(c => c.type !== type && echt(c, t))];
    return mehr.length >= min ? mehr : ranked;
  }
  // Top 4: 5 verschiedene Pokémon ihres Typs, stärker als beim Arenaleiter, immer mit zweiter Attacke
  const TOP_LV = [1.2, 1.36], TOP_POOL = 12, CHAMP_LV = 1.4, CHAMP_LV2 = 1.3, /* ab Region 2 nur 30 statt 40 % über normalen Gegnern (Jan) */ ligaLevel = (lvl, f) => Math.max(lvl + 2, Math.round(lvl * LIGA_LV * f));
  // Erste Runde (Jan, 29.12.2026): Solange im Run noch kein Champion besiegt ist, bringen sie keine legendären Pokémon und keine der stärksten 10 % aller Karten der Sets mit, damit nicht ein einzelnes alles besiegt.
  // Das Team soll dabei so stark bleiben wie sonst: Gelost wird aus so vielen der stärksten übrigen, dass ihr Schnitt dem sonstigen entspricht (mindestens TOP_MIN).
  // Reicht der Typ dafür nicht (oft Drache, Metall), kommen Pokémon dazu, die ihn in den Spielen haben
  const TOP_RANK1 = 0.9, TOP_MIN = 7, topErst = run => !((run && run.champs) || []).length, topFrei = x => x.rank <= TOP_RANK1 && !OR.legendOf(x.en || x.name);
  const staerke = L => L.reduce((a, x) => a + Math.log(Math.max(1, x.power)), 0) / Math.max(1, L.length);
  function topTeam(run, ranked, rnd) {
    const g = TOP4[run.gym.top], pool = typPool(ranked, g.type, TOP_N, g.real), art = x => B.fitKey(x.en || x.name), offen = L => L.filter(x => cardOpen(x, run.stage, GATE_FOE));
    const auf = offen(pool), best = L => { const da = new Set(); return [...L].sort((x, y) => y.power - x.power).filter(x => !da.has(art(x)) && da.add(art(x))); };
    const beste = auf => { const L = best(auf.filter(x => !(x.stars > 0))); return L.length < TOP_N ? best(auf) : L; }; // je Pokémon die stärkste Karte, die auf dieser Stufe schon vorkommt (Art Rares nur, wenn es sonst nicht reicht)
    let L = beste(auf); L = L.slice(0, Math.max(TOP_POOL, Math.ceil(L.length / 2)));
    if (topErst(run)) L = topMild(L, [auf, offen(ranked.filter(x => x.type === g.type)), offen(ranked.filter(x => x.type === g.type || echt(x, spielTyp(g.type))))].map(l => beste(l.filter(topFrei))), art);
    const got = mix(L, rnd).slice(0, TOP_N); // zufällige 5 aus den stärksten
    for (let i = 0; got.length < TOP_N && i < 50; i++) got.push(pickOne(auf.length ? auf : pool, rnd)); // sehr kleine Sets: Pokémon doppelt
    return got.map(x => { const mv = animaticMove(x, rnd, run); return { id: x.id, level: ligaMinus(run, ligaLevel(ligaBasis(run), TOP_LV[0] + rnd() * (TOP_LV[1] - TOP_LV[0]))), moves: mv ? [null, mv] : null }; });
  }
  // sonst: Auswahl ohne die Regel der ersten Runde · stufen: erlaubte Karten, von eng (nur Typ) bis weit
  function topMild(sonst, stufen, art) {
    const ziel = staerke(sonst), kopf = L => L.length < TOP_N ? -1 : staerke(L.slice(0, TOP_MIN)); let W = stufen[0];
    for (const L of stufen) { if (kopf(W) >= ziel) break; if (kopf(L) > kopf(W)) W = L; }
    if (W.length < TOP_N) { const da = new Set(W.map(art)); return [...W, ...sonst.filter(x => !da.has(art(x))).reverse().slice(0, TOP_N - W.length)]; } // immer noch zu wenige: die schwächsten der ausgeschlossenen füllen auf
    let n = Math.min(TOP_MIN, W.length); while (n < W.length && staerke(W.slice(0, n + 1)) >= ziel) n++;
    return W.slice(0, n);
  }
  // Champion: sein Pokémon aus ace (zufällige Karte, Animatic, egal welche Sets), dazu die stärksten seiner Lieblinge aus den Sets, jedes einmal, alle schillernd
  const champCards = run => { const C = run && run.gym && (CHAMPS[run.gym.champ] || GYMS2[run.gym.who]); return C ? [...(C.ace || []), ...C.extra].map(c => B.sarFix({ ...c })) : []; }; // Karten, die er (auch Ben & Svenja, Bianka, Flavia) unabhängig von den Sets mitbringt
  function champTeam(run, ranked, rnd) {
    const C = CHAMPS[run.gym.champ], lv = ligaMinus(run, ligaLevel(ligaBasis(run), regionVon(run) > 1 ? CHAMP_LV2 : CHAMP_LV)), A = C.ace.length ? pickOne(C.ace, rnd) : null, mv = A && animaticMove(A, rnd, run), N = C.n - (A ? 1 : 0), got = []; // Saverio hat kein besonderes Pokémon
    const add = (L, n = N) => { for (const x of [...L].sort((a, b) => power(b) - power(a))) if (got.length < n && !got.some(y => B.fitKey(y.en || y.name) === B.fitKey(x.en || x.name))) got.push(x); };
    add(ranked.filter(x => C.mons.test(x.en || x.name || '') && (x.retreat || 0) >= (C.schwer || 0)), C.aus); if (C.aus) got.splice(0, got.length, ...mix(got, rnd).slice(0, N)); add(C.extra); // aus: zufällige aus so vielen der stärksten
    return [...(A ? [{ id: A.id, level: lv, animatic: true, moves: mv ? [null, mv] : null }] : []), ...got.map(x => ({ id: x.id, level: lv, shiny: true }))];
  }
  function gymMon(run, x, rnd) { const mv = rnd() < (regionVon(run) === 2 ? 0 : GYM_MOVE2) /* Johto: zweiAtk sorgt für genau die Hälfte */ ? animaticMove(x, rnd, run) : null; return { id: x.id, level: ligaMinus(run, gymLevel(ligaBasis(run), rnd)), moves: mv ? [null, mv] : null }; }
  // Weitere Arenaleiter (GYMS2): Ihre festen Pokémon (Ben & Svenja: Lunastein und Sonnfel) sind immer dabei, der Rest sind andere Pokémon ihres Typs
  function pairTeam(run, ranked, rnd) {
    const g = run.gym, G = GYMS2[g.who], [lo, hi] = gymFenster(run), fest = x => G.pair.some(f => f(x));
    const zwei = G.pair.map(f => {
      const L = gymPasst(run, ranked, ranked.filter(x => f(x) && !isExV(x))); if (L.length) return pickIn(L, lo, hi, 1, rnd)[0];
      const E = G.extra.filter(f).sort((a, b) => power(b) - power(a)), ok = E.filter(x => power(x) <= gymGrenze(run, ranked)); if (ok.length) return pickOne(ok.slice(0, 2), rnd);
      return E[E.length - 1]; // alle zu stark: das schwächste, gymDruck drückt es auf die Grenze
    });
    return [...zwei, ...gymPick(run, ranked, gymListen(run, ranked, G).map(l => l.filter(x => !fest(x))), Math.max(0, (g.n || 2) - zwei.length), rnd)].map(x => gymDruck(run, ranked, x, rnd));
  }
  // Wie gymMon. Ist ein Pokémon, das dabei sein muss, zu stark (Lunastein, Sonnfel, Miltank, Qurtel), hat es so viel weniger KP und Schaden, dass es zur Stufe passt
  function gymDruck(run, ranked, x, rnd) { const e = gymMon(run, x, rnd), m = Math.sqrt(gymGrenze(run, ranked) / Math.max(1, power(x))); return m < 1 ? { ...e, hpMul: m, dmgMul: m } : e; }
  // Obergrenze (Jan, 01.01.2027): Kein Pokémon eines Arenaleiters ist stärker, als es zur Stufe passt, auch kein „früher Fund“. Es zählt die volle Stärke, bei Super Art Rares also mit ihrem Bonus.
  // Hat sein Typ zu wenige passende Karten (oft Drache), kommen Pokémon dazu, die ihn in den Spielen haben. Reicht auch das nicht, hat er weniger Pokémon. Gilt nicht für Top 4 und Champions
  const gymFenster = run => { const c = curve(run.stage, run); return [clamp01(c.lo + 0.1), clamp01(c.hi + 0.1)]; };
  const gymGrenze = (run, ranked) => { const hi = gymFenster(run)[1]; return hi >= 1 || !ranked.length ? Infinity : rankPower(ranked[Math.floor(hi * (ranked.length - 1))]); };
  const gymPasst = (run, ranked, L) => { const top = gymGrenze(run, ranked); return L.filter(x => power(x) <= top && cardOpen(x, run.stage, GATE_FOE)); };
  // Passende Karten in der Reihenfolge, in der sie drankommen: sein Typ (bei real erst die mit diesem Typ aus den Spielen), dann der Typ aus den Spielen
  function gymListen(run, ranked, G) {
    const kt = ranked.filter(x => x.type === G.type), t = spielTyp(G.type), real = G.real ? kt.filter(x => echt(x, G.real)) : [];
    return [...(arten(real) >= 9 ? [real] : []), kt, ranked.filter(x => x.type !== G.type && echt(x, t))].map(l => gymPasst(run, ranked, l));
  }
  function gymPick(run, ranked, listen, n, rnd) {
    const [lo, hi] = gymFenster(run), out = [], da = new Set();
    for (const l of listen) for (const x of out.length < n ? pickIn(l, lo, hi, n - out.length, rnd, da) : []) { out.push(x); da.add(x.id); }
    return out;
  }
  // In Johto hat die Hälfte der Pokémon (aufgerundet) von Rivalen (auch Elite-Rivalen), Arenaleitern und Champions zwei Attacken, ab Hoenn alle. Die Top 4 haben immer zwei (Jan, 02.01.2027). Kanto und Geister bleiben, wie sie sind.
  // Wer schon zwei hat, behält sie. Mew hat weiter nur Metronom, Arceus und LEGENDE-Karten haben von selbst zwei (fixedMoves)
  function zweiAtk(run, cards, team, tr, rnd) {
    const reg = regionVon(run); if (reg < 2) return team;
    const karte = e => cards.find(x => x.id === e.id), zwei = (e, i) => { const c = karte(e); return (e.moves || []).length > 1 /* null = eigene Attacke */ || !!c && (B.isArceus(c) || !!c.duo || !!trainerMods({ trainer: tr, team }, c, i).second); }; // Mew zählt als eine
    const frei = team.map((_, i) => i).filter(i => karte(team[i]) && !zwei(team[i], i) && !isMew(karte(team[i]))), fehlt = reg > 2 ? frei.length : Math.max(0, Math.ceil(team.length / 2) - team.filter(zwei).length), dran = new Set(mix(frei, rnd).slice(0, fehlt));
    return team.map((e, i) => {
      if (!dran.has(i)) return e; const c = karte(e);
      const md = trainerMods({ trainer: tr, team }, c, i);
      const da = (e.moves || [])[0] || null, fest = md.ownMv && B.moveNamed(md.ownMv), mv = animaticMove(c, rnd, run, [da, fest].filter(Boolean)); // fest: Biankas Miltank kann Walzer
      return mv ? { ...e, moves: [da, mv] } : e;
    });
  }
  // Items der Gegner (Jan, 29.12.2026): Rivalen, Arenaleiter, Top 4 und Champion. Je im Run besiegtem Champion trägt ein Pokémon mehr eins, höchstens 6. Nicht: normale Gegner, Elite-Gegner, Team Rocket
  // Welche Pokémon, lost der Zufall. Jedes Item höchstens einmal je Team und nur, wenn es dem Träger etwas bringt
  const FOE_ITEMS = 6, FOE_NO = new Set(['luckyegg', 'stretcher']), foeItemN = run => Math.min(FOE_ITEMS, ((run && run.champs) || []).length); // Glücks-Ei: Gegner sammeln keine Erfahrung · Nachttrage: das Getragene gälte nicht als besiegt
  const IT_FELD = { dice: 'diced', scope: 'weit', wide: 'gross', glass: 'fokus' }; // Feld an der Attacke, wenn das Item wirkt
  // Bringt Item k diesem Kämpfer (mit k gebaut) etwas? Auch für die Anzeige „ohne Wirkung“
  const nutzt = (k, f) => !f || (k === 'evolith' ? !!f.canEvo : k === 'valor' ? !B.isRegel(f) : ITEMS[k] && ITEMS[k].tafel ? f.moves.some(x => x.def.metronome || B.sameType(x.def.k || x.k, B.TYPE_KEY[ITEMS[k].tafel])) : IT_FELD[k] ? f.moves.some(x => x.def[IT_FELD[k]] || x.def.metronome) : true);
  function foeItemOk(k, f, n) { // strenger als nutzt: f = Kämpfer mit Item k, n = Pokémon im Team
    const mv = f.moves, name = re => mv.some(x => re.test(x.def.n || ''));
    if (!nutzt(k, f) || f.item2 === k) return false; // item2: Flos Überreste
    if (k === 'hammer') return name(/hammer/i);
    if (k === 'glove') return name(/schlag|fäust/i);
    if (k === 'bond') return n > 1;
    if (k === 'bigroot') return !!f.regen || mv.some(x => x.k === 'grass' || x.k === 'fairy' || ['heal', 'healHit', 'healPer', 'teamHeal', 'drain', 'wash'].some(q => x.def[q]));
    return true;
  }
  function giveFoeItems(run, cards, team, tr, rnd) {
    const n = Math.min(foeItemN(run), team.length); if (!n) return team;
    const wer = new Set(mix(team.map((_, i) => i), rnd).slice(0, n)), keys = lootKeys(run).filter(k => !ITEMS[k].berry && !FOE_NO.has(k)), da = new Set();
    return team.map((e, i) => {
      const c = wer.has(i) && cards.find(x => x.id === e.id); if (!c) return e;
      const zwei = isMew(c) || B.isArceus(c) || (e.moves || []).length > 1, bau = k => B.makeFighter({ ...c, ...trainerMods({ trainer: tr, team }, B.mitTafel(c, k), i), mew: isMew(c), level: e.level, moves: e.moves || null, pick: atkPick(run, e.id, rnd), item: k });
      const L = keys.filter(k => !da.has(k) && !(k === 'choice' && (zwei || bau(null).moves.length > 1)) && foeItemOk(k, bau(k), team.length)); if (!L.length) return e; // Wahlband: nähme die zweite Attacke weg
      const item = pickItem(L, rnd); da.add(item); return { ...e, item };
    });
  }
  // Ältere Sets (Jan, 30.12.2026): Dort gewinnt man gegen die Liga viel seltener. Darum machen Pokémon von Arenaleitern, Top 4 und Champions weniger Schaden, je nach Jahr der Sets, sonst bleibt alles gleich. Steht absichtlich nicht im Spiel
  // Jahr = mittleres Erscheinungsjahr der stärksten 30 % aller Karten der Sets, so zählt bei gemischten Sets, womit man wirklich kämpft. [bis Jahr, Schaden]
  const LIGA_ALT = [[2012, 0.8], [2016, 0.95]];
  function setJahr(ranked) { const J = ranked.slice(Math.floor(ranked.length * 0.7)).map(AL.jahr).filter(Boolean).sort((a, b) => a - b); return J[Math.floor(J.length / 2)] || AL.heute; }
  function ligaMild(ranked) { const j = setJahr(ranked), r = LIGA_ALT.find(x => j <= x[0]); return r ? r[1] : 1; }
  function gymTeam(run, ranked, rnd) {
    ranked = ohneRgb(ranked);
    const g = run.gym; if (g.team && g.team.length) return g.team;
    const f = ligaMild(ranked), alle = [...ranked, ...champCards(run)], tr = foeTrainer({ gym: g }), team = giveFoeItems(run, alle, zweiAtk(run, alle, gymMons(run, ranked, rnd), tr, rnd), tr, rnd);
    if (g.type && team.length && team.length < g.n) { g.n = team.length; g.pick = (g.pick || []).slice(0, g.n); } // weniger passende Pokémon als geplant: auch der Spieler wählt weniger
    return g.team = f < 1 ? team.map(e => ({ ...e, dmgMul: f * (e.dmgMul || 1) })) : team;
  }
  function gymMons(run, ranked, rnd) {
    const g = run.gym;
    if (g.champ) return giveStyles(run, [...ranked, ...champCards(run)], champTeam(run, ranked, rnd), rnd);
    if (g.top) return giveStyles(run, ranked, topTeam(run, ranked, rnd), rnd);
    if (GYMS2[g.who]) return giveStyles(run, [...ranked, ...champCards(run)], pairTeam(run, ranked, rnd), rnd);
    const n = g.n || curve(run.stage, run).n, got = gymPick(run, ranked, gymListen(run, ranked, g), n, rnd);
    if (!got.length) got.push(ranked.find(x => x.type === g.type) || ranked.find(x => echt(x, spielTyp(g.type))) || ranked[0]); // gar keins passt (nur, wenn kein anderer Leiter übrig ist): sein schwächstes, auf die Grenze gedrückt
    return giveStyles(run, ranked, got.map(x => gymDruck(run, ranked, x, rnd)), rnd);
  }
  function eliteFoe(run, e, rnd) { // Karte e als Elite-Pokémon, mit einer zweiten, starken Attacke
    const mk = pickOne(ATK_KEYS.filter(k => k !== B.TYPE_KEY[e.type]), rnd), mt = 3 + Math.floor(rnd() * 3), mv = { k: mk, tier: mt, v: B.pickV(mk, mt, rnd()) };
    return { id: e.id, level: eliteLevel(run), elite: true, hpMul: ELITE_HP, moves: [null, mv] };
  }
  function enemies(run, ranked, rnd) {
    ranked = ohneRgb(ranked);
    const c = curve(run.stage, run);
    if (run.beg && run.beg.team) return run.beg.team.map(e => ({ ...e })); // Begegnung: Gegner stehen fest
    if (run.geist || run.rival || run.rocket) return (run.geist || run.rival || run.rocket).team.map(e => ({ ...e })); // Rivalenkampf, Team Rocket: Team steht schon fest
    if (run.elite) { // Elite: ein einzelnes starkes Pokémon, vierfache KP, höheres Level
      const e = pickIn(ranked, clamp01(c.lo + 0.15), clamp01(c.hi + 0.15), 1, rnd, null, true, null, run.stage, GATE_FOE)[0] || ranked[ranked.length - 1];
      return [eliteFoe(run, e, rnd)];
    }
    if (run.gym) return gymTeam(run, ranked, rnd).map(e => ({ ...e }));
    return pickIn(ranked, c.lo, c.hi, c.n, rnd, null, true, null, run.stage, GATE_FOE).map(x => ({ id: x.id, level: c.lvl }));
  }
  const gymSize = (run, rnd) => GYM_MIN + Math.floor(rnd() * (Math.max(0, Math.min(GYM_MAX, foeCap(run), Math.ceil(run.stage / 2)) - GYM_MIN) + 1)); // Arenaleiter: 2 bis höchstens so viele wie in normalen Kämpfen (auf Stufe 7 und 8 also bis 4)
  // Erfahrung bis zum nächsten Level (Jan, 01.01.2027): 4 auf Level 1, +1 je Level, auf jedem vollen Zehner +2 (Level 9: 12, Level 10: 14). Schillernd so viel weniger wie vorher (rund 20 %)
  const kosNeeded = (level, shiny) => { const l = Math.max(1, level || 1); return 3 + l + Math.floor(l / 10) - (shiny ? Math.floor((4 + l) * 0.2 + 1e-9) : 0); };
  // Erfahrung für n besiegte Gegner, mit Level-ups. Glücks-Ei: +1 je K.o.; Animatic: alles doppelt. Gibt die Zahl der neuen Level zurück
  const xpFor = (m, n) => n * (m.animatic ? ANIMATIC_XP : 1) * (m.ep2 ? FABI_EP : 1); // ep2: Fabis Starter
  const eiN = run => neutral(run, 'Nei') ? 2 : 1; // Glücks-Ei: Erfahrung mehr je K.o.
  const koXp = (run, k) => neutral(run, 'Nko') ? k : 0; // neutraler Skill: +1 Erfahrung je K.o. (Jan, 01.01.2027), für das Pokémon, das besiegt hat. Nicht beim Trainieren
  const xpRund = (x, up) => up >= 1.5 ? Math.ceil(x - 1e-9) : x; // Skill +50 % Erfahrung: je Kampf aufgerundet, keine halben EP (Wunsch des Nutzers)
  function gainXp(m, n, up, ko, ei = 1) { // up: Faktor durch den Skilltree; ko: K.o.s für das Glücks-Ei
    const lv = m.level; m.kp = xpRund((m.kp || 0) + xpFor(m, n + (m.item === 'luckyegg' ? (ko || 0) * ei : 0)) * (up || 1), up);
    while (m.kp >= kosNeeded(m.level, m.shiny)) { m.kp -= kosNeeded(m.level, m.shiny); m.level++; }
    return m.level - lv;
  }
  // res: {ko: [ids der eigenen K.o.-Karten], kills: {id: besiegte}, xp: {id: zusätzliche Erfahrung für Gegner ab Level 10}}
  function afterWin(run, res, rnd) {
    const won = run.stage, geist = run.geist, wasGym = !!run.gym, wasElite = !!run.elite && !geist; // Geist: Arenaleiter oder Elite dieser Stufe kommen danach
    const levelUps = []; platteGesehen(run);
    const gymPick = wasGym ? new Set(run.gym.pick || []) : null; let liga = null;
    for (const m of [...run.team, ...(run.bank || [])]) { // K.O.s zählen (auch Pokéball-Karten aus dem Arenakampf); genug K.O.s = Level-up
      const k = (res && res.kills && res.kills[m.id]) || 0;
      const lvB = m.level; m.kos = (m.kos || 0) + k; if (gainXp(m, k + koXp(run, k) + ((res && res.xp && res.xp[m.id]) || 0), res && res.xpUp && res.xpUp(m.id), k, eiN(run))) for (let q = m.level - lvB; q > 0; q--) levelUps.push(m.id);
    }
    if (run.mode === 'nuzlocke') { const ko = new Set((res && res.ko) || []); run.team = run.team.filter(m => !ko.has(m.id)); run.bank = (run.bank || []).filter(m => !ko.has(m.id)); }
    run.wins++; run.best = Math.max(run.best, won); run.stage = won + 1; const icogAus = ALP.stufe(run); if (geist) run.geistW = run.wins; // Pause der Geister (geistRuht)
    const zerr = zerrOut(run), careBack = careReturn(run);
    if (wasGym) { for (const m of [...run.team, ...(run.bank || [])]) if (!gymPick.size ? run.team.includes(m) : gymPick.has(m.id)) m.level++; /* nur wer gekämpft hat */
      const champ = run.gym.champ, bdg = run.badges, t4 = run.top4; liga = ligaWin(run); run.gym = null;
      if (champ && run.mode !== 'nuzlocke') { // Normaler Modus: Mit dem Sieg gegen den Champion ist der Run geschafft (Wunsch des Nutzers). Nuzlocke geht unverändert weiter
        run.sieg = champ; run.stage = won; run.badges = bdg; run.top4 = t4; run.event = null; run.gymNext = run.elite = false; run.geist = null; run.phase = 'over';
        return { event: null, gymNext: false, elite: false, levelUps, arenaChanged: null, boost: null, careBack, grow: null, zerr, liga };
      }
    }
    let grow = null; // Angler: Karpador wächst mit jeder gewonnenen Stufe
    const fx = trainerOf(run) && trainerOf(run).fixed;
    if (fx && fx.evo) { const m = [...run.team, ...(run.bank || [])].find(m => m.id === fx.card.id); if (m && m.level < fx.evo.level) { m.level++; grow = { id: m.id, level: m.level }; } }
    if (run.trainer === 'giovanni' && rnd() < FIND_RATE) (run.finds = run.finds || []).push(pickItem(lootKeys(run), rnd));
    const reist = wasGym && !!liga && liga.k === 'champ' && reiseZiel(run) > 0; // gleich geht es in die nächste Region: kein neues Event, kein Gegner und kein Arenawechsel davor
    const rival = !reist && !geist && run.stage >= RIVAL_FROM && !resting(run, 'duel') && rnd() < RIVAL_RATE; // Rivale zuerst; die Chance auf andere Events wächst dabei weiter
    const event = rival ? { type: 'rival' } : !reist && !geist && won >= EVENT_FROM && rnd() < eventChance(run) ? rollEvent(run, rnd, !res || res.legend !== false) : null;
    if (won >= EVENT_FROM) run.evSince = event && !rival ? 0 : (run.evSince || 0) + 1; // jede Stufe ohne Event: +20 %
    if (rival) markSeen(run, 'duel');
    const gymNext = !!(geist && run.gymNext) || (!reist && run.stage >= GYM_FROM && !resting(run, 'duel') && rnd() < gymChance(run));
    if (run.stage >= GYM_FROM && !gymNext) run.gymSince = (run.gymSince || 0) + 1; // jede Stufe ohne Arenaleiter: +1,5 %
    if (gymNext) markSeen(run, 'duel');
    run.elite = !gymNext && (!!(geist && run.elite) || (!reist && run.stage >= ELITE_FROM && !resting(run, 'elite') && rnd() < ELITE_RATE)); // Elite-Pokémon ab Stufe 20: 2 %
    if (run.elite) markSeen(run, 'elite');
    run.event = event; run.gymNext = gymNext;
    if (!event && !gymNext && !run.elite && !geist && !reist) begRoll(run, rnd);
    const arenaChanged = reist ? null : rollArena(run, rnd); if (!reist) platteNeu(run, rnd);
    run.geist = null;
    if (wasGym || (geist && run.snatch)) popFind(run); // Geist: sein Pokémon kommt statt der Kartenwahl
    run.phase = wasGym || (geist && run.event) ? (run.event ? 'event' : 'fight') : 'pick';
    let boost = null;
    if (wasGym || wasElite) { // Traineritem: 2 zur Wahl (Arenaleiter mit neutralem Skill 3), danach geht es normal weiter
      boost = run.boost = { offer: boostOffer(run, rnd, res && res.pika, wasGym && neutral(run, 'Nal') ? 3 : 2), next: run.phase }; run.phase = 'boost';
    }
    return { event: event ? event.type : null, gymNext, elite: run.elite, levelUps, arenaChanged, boost, careBack, grow, zerr, liga, icogAus };
  }
  // Reise in die nächste Region (Jan, 31.12.2026): nach dem Champion, für laufende Runs mit schon besiegtem Champion im nächsten freien Moment. Team, Items, Traineritems, Skilltree und Stufe bleiben, Orden und Top 4 beginnen neu, alle Level sinken (REISE_LV)
  const reiseZiel = run => run.mode === 'nuzlocke' && regionVon(run) < Math.min(REGION_MAX, 1 + (run.champs || []).length) ? regionVon(run) + 1 : 0;
  const reiseDran = run => run.phase === 'fight' && run.team.length && !run.live && !run.foes && !run.event && !run.gymNext && !run.elite && !run.beg && !run.begDa && !duel(run) ? reiseZiel(run) : 0;
  const REISE_LV = 0.4, reiseLevel = l => Math.max(1, Math.round((l || 1) * REISE_LV)), /* Auf der Reise verlieren eigene Pokémon 60 % ihrer Level, die Gegner nur 50 % (regLv). Geister zählen wie eigene (Jan, 02.01.2027, vorher alle 50 %) */ lvMul = l => 1 + B.LEVEL_BONUS * (l - 1);
  const reiseKarte = k => { const lv = reiseLevel(k.lv), f = lvMul(lv) / lvMul(k.lv || 1); return { ...k, lv, ...(k.hp ? { hp: Math.round(k.hp * f), dmg: Math.round(k.dmg * f) } : {}) }; }; // Karte aus der Ruhmeshalle mit dem Level nach der Reise
  function reisen(run, rnd) {
    const n = reiseDran(run); if (!n) return null;
    if (!run.leiter) run.leiter = badgesOf(run); run.badges = []; run.top4 = null; // Schatulle: nur der Champion bleibt (Jan). Betrifft Runs, die nach ihrem Champion schon wieder Orden hatten
    run.regLv = foeLevelRoh(run.stage, run) / 2; run.regAb = run.stage; run.region = n; const lv = [];
    for (const m of [...run.team, ...(run.bank || []), ...careMembers(run)]) {
      const alt = m.level, neu = reiseLevel(alt); m.level = neu; m.kp = Math.min(m.kp || 0, kosNeeded(neu, m.shiny) - 1); if (m.auf0 != null) m.auf0 -= alt - neu; if (m.reif) m.reif = { ...m.reif, ab: m.reif.ab - alt + neu }; lv.push([m.id, alt, neu]); // auf0, reif: Der Stand des Auftrags „Aufstieg“ und die Level-Ups von Barschwa bleiben
    }
    if (run.stark) run.stark = run.stark.map(reiseKarte); // sonst wären im Geist dieses Runs die Gestorbenen aus der alten Region viel zu stark
    run.arena = pickOne(REGION_ARENEN[n], rnd); run.arenaSince = 0; run.arenaUp = run.arenaChoice = null; delete run.arenaDig; delete run.arenaWeg; delete run.platte; delete run.basis; delete run.basisN; delete run.moebel; // die Geheimbasis und ihre Boni bleiben in Hoenn (Jan, 02.01.2027)
    return run.ankunft = { n, lv }; // zeigt das Spiel einmal an, dann ankommen()
  }
  function ankommen(run) { if (!run.ankunft) return false; delete run.ankunft; return true; }
  // Kampf abgebrochen (App geschlossen oder Cardlocke verlassen, v482): run.live steht vom Kampfstart bis zum Ergebnis im Spielstand. Bleibt es stehen, verlieren Team und Pokéball
  // je 1 Level (nie unter 1), jedes Mal. Danach kommt derselbe Kampf mit denselben Gegnern (run.foes). Nuzlocke: Wer schon gefallen war, bleibt tot
  const fightLive = (run, foes, n) => { run.foes = foes.map(e => ({ ...e })); run.live = { n, ko: [] }; };
  const fightDone = run => { delete run.live; delete run.foes; };
  function abortFight(run) {
    const L = run.live; if (!L) return null; delete run.live;
    const ko = new Set(run.mode === 'nuzlocke' ? L.ko : []);
    if (ko.size && ko.size >= L.n && !run.rival && !run.rocket && !run.beg) { fightDone(run); run.phase = 'over'; return { over: true, dead: [], down: 0 }; } // alle Kämpfer waren schon gefallen: Der Kampf war verloren
    const sch = []; jiRette(run, [...ko], sch); for (const id of sch) ko.delete(id); // Jirachis Schutz
    run.team = run.team.filter(m => !ko.has(m.id)); if (run.bank) run.bank = run.bank.filter(m => !ko.has(m.id));
    if (!run.team.length && (run.bank || []).length) run.team.push(run.bank.shift());
    let down = 0; for (const m of [...run.team, ...(run.bank || [])]) if (m.level > 1) { m.level--; down++; }
    if (!run.team.length) { run.rival = run.rocket = null; if (run.latiZu) run.event = run.latiZu.event; delete run.latiZu; delete run.beg; delete run.foes; run.phase = 'pick'; } // Rivale oder Team Rocket hat alle besiegt: erst neue Karte wählen
    return { over: false, dead: [...ko], down, sch };
  }
  // Untergrund (Wunsch des Nutzers): kein Event aus dem Topf, sondern bei jedem Arenawechsel zu 10 %. Mit Wegekreuz steht er stattdessen zu 20 % an Stelle der zweiten Arena. Danach geht es in der neuen Arena weiter
  const DIG_RATE = 0.1, DIG_CROSS = 0.2;
  // Arenen je Region (Jan, 31.12.2026): Jede neue Region bringt vier mit, die es vorher nicht gibt und die dort doppelt so oft kommen. Die mit spaet in arenas.js (zum Beispiel Tempelruine und Burghof) gibt es ab Region 2, siehe spaet()
  // Ab Hoenn gibt es nur noch die Arenen der Region und die vier Standard-Maps, die halb so oft kommen (Jan, 01.01.2027). Kanto und Johto behalten vorerst ihre Auswahl. REGION_DAZU: ältere Arenen, die auch zur Region gehören
  const STANDARD_ARENEN = ['route', 'forest', 'cave', 'classic'], REGION_DAZU = { 3: ['wreck'] };
  const REGION_ARENEN = { 2: ['turmruine', 'zornsee', 'dukatia', 'schlucht', 'farm'], 3: ['wueste', 'baumhausen', 'moosbach', 'flossbrunn', 'quellen'] }, arenaRegion = Object.fromEntries(Object.entries(REGION_ARENEN).flatMap(([n, L]) => L.map(k => [k, +n])));
  const arenaEigen = (run, k) => arenaRegion[k] === regionVon(run) || (REGION_DAZU[regionVon(run)] || []).includes(k);
  const arenaDa = (run, k) => regionVon(run) > 2 ? arenaEigen(run, k) || STANDARD_ARENEN.includes(k) : arenaRegion[k] ? regionVon(run) >= arenaRegion[k] : !B.ARENAS[k].spaet || spaet(run);
  const andereArenen = run => Object.keys(B.ARENAS).filter(k => k !== (run.arena || 'classic') && arenaDa(run, k));
  function losArena(run, ids, rnd) { const w = k => arenaEigen(run, k) ? 2 : 1; let x = rnd() * ids.reduce((a, k) => a + w(k), 0); return ids.find(k => (x -= w(k)) < 0) || ids[ids.length - 1]; }
  function zweiOrte(run, ids, rnd) {
    const a = losArena(run, ids, rnd), b = losArena(run, ids.filter(k => k !== a), rnd);
    delete run.arenaDig; if (rnd() < DIG_CROSS) { run.arenaDig = b; run.arenaChoice = [a, 'dig']; } else run.arenaChoice = [a, b]; run.arenaUp = null; return a; // arenaDig: dort kommt man nach dem Untergrund heraus
  }
  // Arenawechsel nach jedem Kampf: 3 %, +1 % pro Kampf ohne Wechsel; neue Arena ist eine andere
  function rollArena(run, rnd) {
    const since = run.arenaSince || 0;
    if (rnd() < 0.03 + 0.01 * since) {
      const ids = andereArenen(run);
      run.arenaSince = 0;
      if (hasBoost(run, 'cross') && ids.length > 1) return zweiOrte(run, ids, rnd); // Wegekreuz: 2 Arenen zur Wahl
      run.arena = losArena(run, ids, rnd); run.arenaUp = null; if (rnd() < DIG_RATE) run.dig = true; return run.arena;
    }
    run.arenaSince = since + 1; return null;
  }
  const eventChance = run => EVENT_RATE + (neutral(run, 'Nev') ? 0.05 : 0) + (neutral(run, 'Ne2') ? 0.05 : 0) + EVENT_STEP * (run.evSince || 0); // mit einem Skill 15 %, mit beiden 20 % Grundchance. v845: 10 % plus 20 % pro Stufe ohne Event (Wunsch von Jan, 1.1.2027; ab v823 15 % plus 15 %, ab v579 13 % plus 11 %, davor 10 % plus 10 %); nach Event zurück auf 10 %
  const eliteLevel = run => Math.round(Math.max(1, ...[...run.team, ...(run.bank || []), ...careMembers(run)].map(m => m.level || 1)) * ELITE_LV_MUL); // Elite: 50 % über dem höchsten Pokémon des Spielers, auch Pokéball und Pension (Jan, 30.12.2026)
  const gymChance = run => GYM_RATE + GYM_STEP * (run.gymSince || 0); // 15 % plus 1,5 % pro Stufe ohne Arenaleiter, frühestens auf Stufe 7 (Jan, 02.01.2027; davor 2 % und Stufe 9), gilt auch für Top 4 und Champion. Simuliert in Kanto: 8 Orden im Mittel auf Stufe 75 (60 bis 90), Champion auf 120
  function afterLoss(run, rnd) {
    rollArena(run, rnd || Math.random); if (run.geist) run.geistW = run.wins;
    run.gym = null; run.geist = null; run.gymNext = false; run.event = null; run.elite = false;
    if (run.mode === 'nuzlocke') { run.phase = 'over'; return 'over'; }
    run.losses++;
    if (run.losses >= maxLosses(run)) { run.phase = 'over'; return 'over'; }
    run.stage = Math.max(1, Math.floor(run.stage / 10) * 10); run.phase = (run.dig || sternVoll(run) || run.snatch || run.packs) && popFind(run) ? 'event' : 'fight';
    return 'fallback';
  }
  function endEvent(run) {
    const e = run.event;
    if (run.fundZu && e && e.found === 'schatz') return fundWeiter(run);
    if (run.latiZu && !run.beg && e && e.lati) { run.event = null; latiZurueck(run); return; }
    if (e && e.type === 'jirachi' && !e.wz) { if (e.w && !e.w.items && !e.w.L) e.wz = true; run.phase = 'event'; return; } // nach dem Wunsch kommt Jirachi selbst
    if (e && e.type === 'wheel' && e.spin && !e.zwei && run.team.length && neutral(run, 'Nrd')) { run.event = { type: 'wheel', zwei: true }; run.phase = 'event'; return; } // neutraler Skill: noch einmal drehen
    if (e && e.type === 'shop' && e.neu && !e.found && !e.rocket && e.items.length && (e.zwei | 0) + 1 < shopN(run)) { e.zwei = (e.zwei | 0) + 1; /* so viele hat man schon, bis v640 true */ e.pick = null; delete e.swap; delete e.neu; run.phase = 'event'; return; } // neutrale Skills: noch ein Item
    run.event = e && e.nach || null; if (popFind(run) || run.event) { run.phase = 'event'; return; } run.phase = run.team.length ? 'fight' : 'pick'; } // ohne Karte erst neue wählen
  const FIND_RATE = 0.15; // Giovanni: Item nach einer gewonnenen Stufe (Jan, 29.12.2026: 15 statt 7,5 %, als Ausgleich dafür, dass bei ihm kein Team Rocket auftaucht)
  const STONE_MUL = 1.35; // Heiko: Entwicklungssteine im Schnitt 30 % öfter (mehr als 1,3, weil nach jedem Stein 5 Stufen Pause ist; geprüft in tools/trainer-pruefen.js). Steht absichtlich nicht im Spiel (Wunsch des Nutzers)
  // Neues Event. Giovanni: kein Team-Rocket-Überfall. Urlauberin: 2 verschiedene zur Wahl
  // legend: false = kein legendäres Pokémon verfügbar, dann wird ein anderes Event gezogen
  function rollEvent(run, rnd, legend) {
    if (legend === false && run.event && run.event.type === 'legend' && run.seen) delete run.seen.legend; // Ersatz für eine Begegnung, die es nicht gab
    const roll = no => no !== 'basis' && !resting(run, 'basis') && BAS.anteil(run) && rnd() * 100 < BAS.anteil(run) ? 'basis' : pickEvent(rnd, run.stage, k => k === no || resting(run, k) || (k === 'legend' && legend === false) || (k === 'urzeit' && run.urzeit) /* einmal je Run */ || (k === 'rocket' && run.trainer === 'giovanni'), { find: hasBoost(run, 'radar') ? RADAR_MUL : 1, plant: neutral(run, 'Nkw') ? 2 : 1, legend: neutral(run, 'Nlb') ? 2 : 1, stone: run.trainer === 'heiko' ? STONE_MUL : 1 }, run);
    const apri = apriDran(run); let a = roll() || 'shop'; // das Pokémon-Center gibt den Anteil des Labors ab: in Kanto rund 3 %, damit es von 18 auf 15 % kommt, ab Johto rund 5 % von 20 (Jan, 1.1.2027)
    if (a === 'shop' && fossilDran(run) && rnd() < fossilP(run) * 100 / eventPct('shop', run.stage, run)) a = 'fossil';
    else if (a === 'shop' && apri && rnd() < APRI_PCT / (eventPct('shop', run.stage, run) - (fossilDran(run) ? fossilP(run) * 100 : 0))) a = 'apri'; // der Aprikoko-Hersteller nimmt seine 7 % auch vom Pokémon-Center. War er da, bekommt es sie zurück
    const b = run.trainer === 'tourist' ? roll(a) : null;
    if (a === 'basis' || b === 'basis') run.basisN = (run.basisN || 0) + 1; markSeen(run, a); if (b) markSeen(run, b); // Urlauberin: beide wurden gezeigt
    return b ? { type: 'choice', opts: [a, b] } : { type: a };
  }
  function chooseEvent(run, i) { const e = run.event; if (!e || e.type !== 'choice' || !e.opts[i]) return false; run.event = { type: e.opts[i] }; return true; }
  // Angler: Karpador wird auf Level 10 zu Garados (nicht, wenn man genau diese Garados-Karte schon hat)
  // Flo: Mampfaxo wird nach 5 gegessenen Beeren zu Relaxo. Zuerst eines aus den Sets, das auf dieser Stufe schon vorkommen darf (Seltenheit zählt wie bei der Kartenwahl), sonst ein mitgeliefertes
  function floEvolve(run, ranked, rnd) {
    const all = [...run.team, ...(run.bank || [])], ids = teamIds(run), da = id => [...(ranked || []), ...TRAINERS.flo.extra].find(c => c.id === id);
    const m = all.find(m => (m.fed || 0) >= FLO_FED && isMunchlax(da(m.id))); if (!m || !ranked) return null; // ranked fehlt: Sets laden noch
    let L = ranked.filter(c => isSnorlax(c) && !/&/.test(nameOf(c)) && !ids.has(c.id) && cardOpen(c, run.stage)), E = TRAINERS.flo.extra.filter(c => isSnorlax(c) && !ids.has(c.id));
    { const P = Object.fromEntries(ranked.map(c => [c.id, c])), S = L.filter(c => gleichesSet(m.id, c.id, P)); if (S.length) L = S; } // am liebsten aus dem gleichen Set
    let c; if (L.length) { let x = rnd() * L.reduce((a, q) => a + cardChance(q), 0), i = 0; while (i < L.length - 1 && (x -= cardChance(L[i])) >= 0) i++; c = L[i]; } else c = E.length && pickOne(E, rnd);
    if (!c) return null;
    erbeRar(m, da(m.id), c); neueKarte(run, m, c.id); run.evoN = (run.evoN || 0) + 1; delete m.fed;
    return m;
  }
  function trainerEvolve(run, ranked, rnd = Math.random) {
    if (run.trainer === 'flo') return floEvolve(run, ranked, rnd);
    const t = trainerOf(run), ev = t && t.fixed && t.fixed.evo; if (!ev) return null;
    const m = [...run.team, ...(run.bank || [])].find(m => m.id === t.fixed.card.id && m.level >= ev.level);
    if (!m || teamIds(run).has(ev.card.id)) return null;
    m.id = ev.card.id; for (const q of run.learnQ || []) if (q.id === t.fixed.card.id) q.id = m.id;
    return m;
  }
  const maxLosses = run => run.mode === 'nuzlocke' ? 1 : 3 + (run.extraLives || 0);
  // Glücksrad: +1 Level, +2 Level, −1 Level (min. 1) oder Totenkopf (Karte weg)
  // Pension (Event): Karte bleibt 3–7 gewonnene Kämpfe weg und kommt mit genauso vielen Level mehr zurück
  const CARE_MIN = 3, CARE_MAX = 7;
  function careMembers(run) { return [...(run.daycare || []).map(d => d.m), ...(run.zerr ? [run.zerr.m] : [])]; } // auch die Karte in der Zerrwelt gehört weiter dir
  const careOk = (run, idx) => idx < 0 ? !!at(run, idx) : !!run.team[idx] && run.team.length > 1; // im Team bleibt mindestens 1
  function toCare(run, idx, rnd) {
    if (!careOk(run, idx)) return null;
    const m = at(run, idx), n = CARE_MIN + Math.floor(rnd() * (CARE_MAX - CARE_MIN + 1));
    dropAt(run, idx); (run.daycare = run.daycare || []).push({ m, n, back: (run.wins || 0) + n });
    return m;
  }
  function careReturn(run) { // nach jedem Sieg: fällige Karten zurück ins Team, sonst in den Pokéball; ist beides voll, wartet sie
    const back = [];
    for (const d of [...(run.daycare || [])]) {
      if ((run.wins || 0) < d.back) continue;
      const room = run.team.length < MAX_TEAM ? run.team : (run.bank = run.bank || []).length < maxBank(run) ? run.bank : null;
      if (!room) continue;
      if (neutral(run, 'Npe')) d.n += 3;
      d.m.level += d.n; room.push(d.m); back.push({ id: d.m.id, n: d.n, level: d.m.level, bank: room === run.bank });
      run.daycare.splice(run.daycare.indexOf(d), 1);
    }
    if (run.daycare && !run.daycare.length) delete run.daycare;
    return back;
  }
  // Zyrus: Giratina zerrt ein zufälliges Pokémon aus dem Team in die Zerrwelt (run.zerr). Dein letztes Pokémon verschont es. Es kommt mit dem nächsten Sieg zurück, egal gegen wen, möglichst auf seinen alten Platz
  function zerrIn(run, rnd) {
    if (run.zerr || !run.team.length || run.team.length + (run.bank || []).length < 2) return null;
    const slot = Math.floor(rnd() * run.team.length), m = run.team.splice(slot, 1)[0]; run.zerr = { m, slot };
    if (!run.team.length) run.team.push(run.bank.shift());
    return m;
  }
  function zerrOut(run) { // ist Team und Pokéball voll, wartet sie auf den nächsten Sieg mit freiem Platz
    const z = run.zerr; if (!z) return null; const bank = run.team.length >= MAX_TEAM;
    if (bank && (run.bank = run.bank || []).length >= maxBank(run)) return null;
    if (bank) run.bank.push(z.m); else run.team.splice(Math.min(z.slot, run.team.length), 0, z.m);
    delete run.zerr; return { id: z.m.id, bank };
  }
  // Rivalenkampf (Event): ein zufälliger Trainer aus der Trainerwahl mit Team passend zu Stufe und Trainer
  const rivalTeam = (run, ranked, tr, rnd) => { const alle = [...ranked, ...trainerCards(tr)]; return giveFoeItems(run, alle, zweiAtk(run, alle, giveStyles(run, ranked, (ELITE_RIVALS[tr] ? eliteMons : rivalMons)(run, ranked, tr, rnd), rnd, tr), tr, rnd), tr, rnd); };
  // Team eines Elite-Rivalen: zuerst sein Animatic-Pokémon, dann die bevorzugten, dann ähnliche. Kein Pokémon doppelt, solange die Sets genug hergeben
  function eliteMons(run, ranked, tr, rnd) {
    ranked = ohneRgb(ranked);
    const E = ELITE_RIVALS[tr], c = curve(run.stage, run), lv = c.lvl + ELITE_RIVAL_LV, frei = E.drag ? run.team.length + (run.bank || []).length - 1 : 9, n = Math.min(foeCap(run), Math.max(E.n0[0], Math.min(E.n0[1], frei || E.n0[1], E.n0[0] + Math.floor(rnd() * (E.n0[1] - E.n0[0] + 1))))), // Zyrus: nicht mehr, als man selbst danach noch hat (mindestens 4)
      nm = x => (x.en || x.name || ''), kind = x => B.speciesKey(nm(x)), got = [];
    const eigen = ranked.filter(x => E.ace.test(nm(x))), A = pickOne(eigen.length ? eigen : E.extra, rnd), fest = E.aceMove && B.moveNamed(E.aceMove);
    let moves = null;
    if (fest) { const k = B.kindOf(A), own = B.onlyMove(B.pairOf(A, k), atkPick(run, A.id, rnd)), gleich = own && B.atk(k, own.tier, own.v)?.n === E.aceMove; moves = [{ ...fest, up: tr }, gleich ? animaticMove(A, rnd, run, [fest]) : null]; } // Vulkan oder Tsunami, dazu die eigene Attacke
    else { const mv = animaticMove(A, rnd, run); if (mv) moves = [null, mv]; }
    const out = [{ id: A.id, level: lv, animatic: true, moves }]; got.push(A);
    const take = (list, k, rep) => { for (let i = 0; i < k && out.length < n; i++) { // rep: notfalls auch dasselbe Pokémon oder dieselbe Karte noch einmal
      const da = new Set(got.map(kind)), ids = new Set(got.map(x => x.id)), L = [list.filter(x => !da.has(kind(x))), list.filter(x => !ids.has(x.id)), list].slice(0, rep ? 3 : 1).find(l => l.length); if (!L) return;
      const x = pickIn(L, clamp01(c.lo + 0.15), clamp01(c.hi + 0.15), 1, rnd, null, false, null, run.stage, GATE_FOE)[0]; if (!x) return; got.push(x); out.push({ id: x.id, level: lv }); } };
    if (E.must) take(ranked.filter(x => E.must.test(nm(x))), 1);
    for (const re of mix(E.main, rnd)) take(ranked.filter(x => re.test(nm(x)) && !E.ace.test(nm(x))), 1);
    if (E.like) take(ranked.filter(x => E.like.test(nm(x))), n);
    const typ = E.type ? ranked.filter(x => [].concat(E.type).includes(x.type)) : []; if (typ.length) take(typ, n, E.only);
    take(ranked, n, true);
    return out;
  }
  function rivalMons(run, ranked, tr, rnd) {
    ranked = ohneRgb(ranked);
    const c = curve(run.stage, run), lv = c.lvl + 1, top = foeCap(run), n = Math.max(2, Math.min(top, 2 + Math.floor(run.stage / 12)));
    const typed = t => { const l = ranked.filter(x => x.type === t); return l.length ? l : ranked; };
    const pick = (list, k, up, rep) => pickIn(list, clamp01(c.lo + up), clamp01(c.hi + up), k, rnd, null, rep, null, run.stage, GATE_FOE);
    const T = TRAINERS[tr];
    switch (tr) {
      case 'volkner': case 'lee': case 'marinus': return pick(typed(T.start.type), n, 0.1, true).map(x => ({ id: x.id, level: lv }));
      case 'breeder': return pick(ranked, Math.min(top, n + 2), 0, false).map(x => ({ id: x.id, level: Math.max(1, lv - 2) })); // viele verschiedene, etwas schwächer
      case 'duo': return pick(ranked, 2, 0.15, false).map(x => ({ id: x.id, level: lv + 3 })); // nur 2, dafür stark: Platz 1 Larry, Platz 2 Jarry
      case 'christoph': { // Flemmli ★ plus Feuer-Karten, die Flemmli-Reihe zuerst
        const fx = T.fixed, line = ranked.filter(isTorchicLine), rest = pick(typed('Fire').filter(x => !isTorchicLine(x)), n - 1, 0.1, true);
        const mates = [...pick(line, Math.min(line.length, n - 1), 0.1, false), ...rest].slice(0, n - 1);
        return [{ id: fx.card.id, level: lv + 2, shiny: true }, ...mates.map(x => ({ id: x.id, level: lv }))];
      }
    }
    // übrige Trainer: passende Pokémon wie bei ihrer Startwahl
    if (tr === 'angler') { const g = pick(ranked.filter(isGyarados), 1, 0.3, false)[0], ev = T.fixed.evo.card; return [{ id: g ? g.id : ev.id, level: lv + 1 }, ...pick(typed('Water'), n - 1, 0.1, true).map(x => ({ id: x.id, level: lv }))]; }
    if (tr === 'henri') { const l = henriPool(ranked), a = []; while (a.length < n) a.push(...mix(l, rnd)); return a.slice(0, n).map(x => ({ id: x.id, level: lv + 1 })); }
    if (tr === 'rocko') { // jedes passende Pokémon tritt sicher mit seiner Schild-Attacke an
      const l = ranked.filter(x => startFits(T.start, x));
      return pick(l.length ? l : ranked, n, 0.1, true).map(x => { const i = B.hasBubble(x), k = B.kindOf(x), m = i >= 0 && B.pairOf(x, k)[i]; return { id: x.id, level: lv, ...(m ? { moves: [{ k, tier: m.tier, v: m.v }] } : {}) }; });
    }
    if (tr === 'lola') { const o = lolaOffer(run, ranked, rnd)[0], g = ranked.filter(x => B.isGhost(x) && !isMimikyu(x)); return [{ id: o.id, level: lv + 1 }, ...pick(g.length ? g : typed('Psychic'), n - 1, 0.1, true).map(x => ({ id: x.id, level: lv }))]; }
    if (tr === 'fabi') { /* kein Rivale mehr (Jan, 31.12.2026), nur für Begegnungen, die in v767 und v768 schon liefen */ const g = pick(ranked.filter(isStarterLine), 1, 0.3, false)[0] || pickOne(T.extra, rnd); return [{ id: g.id, level: lv + 3 }, ...pick(ranked.filter(x => x.id !== g.id), n - 1, 0, true).map(x => ({ id: x.id, level: lv }))]; } // ein Starter (auch entwickelt), der die anderen überragt
    if (tr === 'achromas') return pick(ranked, n, 0.1, true).map((x, i) => ({ id: x.id, level: i ? lv + 1 : Math.max(1, lv - 3) })); // eins mit niedrigem Level, das seine Fähigkeit stark macht
    if (tr === 'pepper') return pick(ranked, n, 0.1, true).map(x => ({ id: x.id, level: lv, berry: pickItem(berryKeys(), rnd) }));
    if (tr === 'heiko') { const e = ranked.filter(x => EV.entwickelt(x) && cardOpen(x, run.stage, GATE_FOE)); if (e.length >= 3) return pick(e, n, 0.1, true).map(x => ({ id: x.id, level: lv + 1 })); } // schon entwickelt; am Anfang gibt es das noch nicht, dann wie bei seiner Startwahl
    const own = tr === 'giovanni' ? ranked.filter(isRocketMon) : T && T.start ? ranked.filter(x => startFits(T.start, x)) : ranked;
    return pick(own.length ? own : ranked, n, 0.1, true).map(x => ({ id: x.id, level: lv, shiny: tr === 'collector' }));
  }
  // locked: noch gesperrte Trainer. Solange es welche gibt, kommt einer von ihnen (ein Sieg schaltet ihn frei), danach irgendeiner von ihnen. Christoph, Henri, Flo und Fabi nie (Jan, 01.01.2027)
  function rivalEvent(run, ranked, rnd, locked) {
    if (run.stage >= ELITE_RIVAL_FROM && rnd() < ELITE_RIVAL_RATE) { const tr = pickOne(pickOne(ELITE_SLOTS, rnd), rnd); return { tr, team: rivalTeam(run, ranked, tr, rnd) }; } // Elite-Rivale statt eines Trainers
    const keys = locked && locked.length ? locked : lockedTrainers(), tr = pickOne(keys, rnd);
    return { tr, team: rivalTeam(run, ranked, tr, rnd) };
  }
  function acceptRival(run, rnd) {
    const e = run.event; if (!e || e.type !== 'rival' || !e.team) return false;
    run.rival = { tr: e.tr, team: e.team, n: e.team.length, pick: [] }; run.event = null; run.phase = 'fight';
    if (ELITE_RIVALS[e.tr] && ELITE_RIVALS[e.tr].drag) { const m = zerrIn(run, rnd || Math.random); if (m) run.rival.zerr = m.id; }
    return true;
  }
  // Geister der Ruhmeshalle (Wunsch des Nutzers): Auf der Stufe, auf der ein Run des Gesamtrankings endete, tritt sein Team an: Platz 1 immer (geistEins in app.js), Plätze 2 bis 10 zu 50 %, 11 bis 20 zu 33 % (Jan, 30.12.2026), statt des normalen Kampfs der Stufe.
  // Es sind seine 5 stärksten Pokémon (KP × Schaden), auch früher gestorbene, mit Level (gestorben: das beim Tod), Items und Attacken von damals. Die Fähigkeit seines Trainers und sein Skilltree wirken, die Level sind 10 % niedriger (Jan, 01.01.2027)
  // Raikou, Entei und Suicune (Jan, 31.12.2026; Karten und Ablauf im Kampf: trio.js). Einer von ihnen kommt in 15 % der normalen Kämpfe, nur in Region 2 (Johto).
  // run.trio: { hp: { Tier: Anteil der KP, der noch übrig ist }, mv: { Tier: zweite Attacke }, hab: [gefangene] }. KP doppelt, Schaden ohne Zuschlag, dazu der Animatic-Bonus (Jan); Level: Festlegung von Claude
  const TRIO_AB = 2, TRIO_P = 0.1, TRIO_HP = 2, trioLevel = run => Math.max(legendLevel(run.stage), curve(run.stage, run).lvl); // TRIO_P: 10 % der normalen Kämpfe (Jan, 01.01.2027, vorher 15 %)
  function trioLos(run, rnd) { // vor einem normalen Kampf: welcher der drei hereinplatzt, meistens keiner
    if (regionVon(run) !== TRIO_AB || run.geist || run.elite || run.beg || duel(run)) return null;
    const L = Object.keys(TRIO.TIERE).filter(k => !(run.trio && run.trio.hab || []).includes(k)); return L.length && rnd() < TRIO_P ? pickOne(L, rnd) : null;
  }
  function trioGast(run, k, rnd) { // Kämpfer für Battle.makeFighter; rest: so viel KP hat er vom letzten Treffen noch
    const c = TRIO.TIERE[k], t = run.trio = run.trio || { hp: {}, mv: {}, hab: [] }; if (!t.mv[k]) t.mv[k] = animaticMove(c, rnd, run);
    run.gast = { ...(run.gast || {}), [c.id]: c }; // Kartenwerte: seine Karte muss in keinem Set der Session sein
    return { karte: { ...c, ...regionMods(run, c), id: 'w0:' + c.id, cid: c.id, owner: '', team: 'w', level: trioLevel(run), animatic: true, elite: true, hpMul: TRIO_HP, moves: t.mv[k] ? [null, t.mv[k]] : null }, rest: t.hp[k] || 1 };
  }
  function trioEnde(run, k, rest, besiegt) { // nach dem Kampf, vor der Auswertung. Besiegt: Er kommt mit, wie die Beute des Superballs (run.snatch)
    const t = run.trio, c = TRIO.TIERE[k]; if (!t || !c) return null;
    if (!besiegt) { t.hp[k] = Math.max(0.001, Math.min(1, rest)); return null; }
    delete t.hp[k]; t.hab.push(k); const leg = { id: c.id, level: trioLevel(run), shiny: false, ani: true, mv: t.mv[k] || null };
    return run.snatch = { leg, from: c.kurz, trio: k };
  }
  // Latias und Latios (Jan, 01.01.2027; Karten und Ablauf im Kampf: lati.js). Einer von beiden schaut in 5 % der normalen Kämpfe zu, nur in Region 3 (Hoenn). Jeder Tipp auf ihn: 10 % Chance auf eine Herausforderung.
  // Dann kommt er direkt nach dem Kampf als Elite-Pokémon (run.beg, art 'lati'), noch vor Kartenwahl und Event. run.latiZu merkt sich so lange, wie es danach weitergeht. Besiegt: Er kommt mit, ohne Elite-Werte
  // Er schillert immer und ist zu 5 % Animatic, das sieht man schon beim Zuschauen. run.lati = { hab: [gefangene] }. Wer verliert, kann ihn später wieder treffen
  const LATI_AB = 3, LATI_P = 0.05, LATI_ANI = 0.05;
  function latiLos(run, rnd) { // vor einem normalen Kampf: wer zuschaut, meistens keiner
    if (regionVon(run) !== LATI_AB || run.geist || run.elite || run.beg || duel(run)) return null;
    const L = Object.keys(LATI.TIERE).filter(k => !(run.lati && run.lati.hab || []).includes(k)); return L.length && rnd() < LATI_P ? pickOne(L, rnd) : null;
  }
  function latiGast(run, k, rnd) { const c = LATI.TIERE[k]; return { ...c, id: 'w1:' + c.id, cid: c.id, tier: k, owner: '', team: 'w', level: 1, elite: true, shiny: true, animatic: rnd() < LATI_ANI }; } // elite: große Karte
  function latiRuf(run, k, ani, rnd) { // nach der Auswertung des Kampfs: Die Herausforderung kommt vor allem anderen
    const c = LATI.TIERE[k]; if (!c || run.phase === 'over' || run.beg || !run.team.length) return null;
    const e = { ...eliteFoe(run, c, rnd), shiny: true }, mv = ani && animaticMove(c, rnd, run); if (ani) { e.animatic = true; if (mv) e.moves = [null, mv]; } // Animatic: Die zweite Attacke behält er
    run.gast = { ...(run.gast || {}), [c.id]: c }; run.latiZu = { phase: run.phase, event: run.event || null, boost: run.boost || null }; run.event = run.boost = null; run.phase = 'fight';
    return run.beg = { art: 'lati', tier: k, ...(ani ? { ani, mv } : {}), team: [e] };
  }
  function latiEnde(run, won, rnd, b) { // Sieg: Er will mit
    if (!won) return null; const c = LATI.TIERE[b.tier], t = run.lati = run.lati || { hab: [] }; if (!t.hab.includes(b.tier)) t.hab.push(b.tier);
    run.event = { type: 'snatch', lati: b.tier, from: c.kurz, leg: { id: c.id, level: Math.max(legendLevel(run.stage), newLevel(run)) + neuPlus(run), shiny: true, ...(b.ani ? { ani: true, mv: b.mv } : {}) } }; return null;
  }
  function latiZurueck(run) { // weiter, wo der Kampf davor aufgehört hat: Kartenwahl, Event oder nächste Stufe
    const z = run.latiZu; if (!z || run.beg) return false; delete run.latiZu; run.event = z.event; run.boost = z.boost; run.phase = !run.team.length ? 'pick' : z.phase === 'fight' && popFind(run) ? 'event' : z.phase; return true;
  }
  const GEIST_RATE = 0.5, GEIST_RATE2 = 0.33, GEIST_AB2 = 11, GEIST_PAUSE = 3, GEIST_N = 5, GEIST_LV = 0.9, GEIST_ALT = 15; // GEIST_ALT: Gestorbene aus Runs vor v497 haben keine gespeicherten Werte, dort kommen die mit dem höchsten Level infrage
  const geistChance = platz => platz >= GEIST_AB2 ? GEIST_RATE2 : GEIST_RATE; // Plätze 11 bis 20: 33 %, davor 50 % (Jan, 30.12.2026)
  // Nach jedem Kampf gegen einen Geist, gewonnen oder verloren, kommt 3 Stufen lang keiner (Jan, 30.12.2026). Gezählt in Siegen wie bei resting. vor: so viele Stufen vorausgeschaut
  const geistRuht = (run, vor = 0) => run.geistW != null && run.wins + vor - run.geistW < GEIST_PAUSE;
  const geistTr = e => Object.keys(TRAINERS).find(k => TRAINERS[k].n === e.tr) || null;
  const geistWert = k => (k.hp || 0) * (k.dmg || 0);
  // Einträge, deren Karten man für die Auswahl braucht. Jede Karte nur einmal, mit dem höchsten Level
  function geistWahl(e) {
    const m = new Map(); for (const k of [...e.team, ...e.bank, ...(e.stark || []), ...(e.tote || []).map(k => k.st && k.st < (e.regAb || 0) ? reiseKarte(k) : k)]) { /* vor der Reise gestorben: zählt mit dem Level nach der Reise */ const a = m.get(k.id); if (k.id && (!a || k.lv > a.lv || (k.lv === a.lv && !geistWert(a) && geistWert(k)))) m.set(k.id, k); }
    const L = [...m.values()], mit = L.filter(k => geistWert(k)).sort((a, b) => geistWert(b) - geistWert(a)), ohne = L.filter(k => !geistWert(k)).sort((a, b) => b.lv - a.lv);
    return [...mit.slice(0, GEIST_N), ...ohne.slice(0, GEIST_ALT)];
  }
  // Attacke aus der Ruhmeshalle (Name, Typ) wieder als { k, tier, v }
  function moveOf(q) {
    for (const v in B.SIG) if (B.SIG[v].n === q.n && B.SIG[v].k === q.k) return { k: q.k, tier: B.SIG[v].tier || 3, v };
    const m = B.moveNamed(q.n); if (!m) return null; const d = B.atk(q.k, m.tier, m.v); return d && d.n === q.n ? { ...m, k: q.k } : m;
  }
  const GEIST_FEST = ['Rechte Hand', 'Urteilskraft', 'Metronom']; // kommen von selbst dazu (Trainerin Henri, Arceus, Mew)
  function geistMon(k, c) {
    const own = p => B.makeFighter({ ...c, level: k.lv, mew: isMew(c), pick: p }).def.n, N = (k.mv || []).filter(q => !GEIST_FEST.includes(q.n));
    const p = [0, 1].find(i => N.some(q => q.n === own(i))), on = p == null ? null : own(p), out = [];
    for (const q of N.slice(0, 2)) { const x = q.n === on ? null : moveOf(q); if (x || !out.includes(null)) out.push(x); } // null = eigene Attacke
    return { id: k.id, level: Math.max(1, Math.min(999, k.lv)), shiny: !!k.sh, animatic: !!k.ani, moves: out.length ? out : [null], item: k.item || null, berry: k.beere || null, ...(k.beere2 ? { berry2: k.beere2 } : {}), hpUp: k.hpUp || 0, dmgUp: k.dmgUp || 0, ...(p == null ? {} : { pick: p }), ...(k.rv && k.rv.r ? { rv: { ...k.rv } } : {}), ...(B.STYLES[k.stil] ? { style: k.stil } : {}) };
  }
  // Kämpferwerte eines Geister-Pokémon (für clFoeMk, die KI und die Auswahl)
  const geistExtra = e => ({ item: e.item || null, berry: e.berry || null, berry2: e.berry2 || null, hpUp: e.hpUp || 0, dmgUp: e.dmgUp || 0, ...rarV(e), ...(e.pick == null ? {} : { pick: e.pick }), ...(e.sk ? { sk: e.sk, skv: e.skv } : {}), ...(e.res ? { res: e.res } : {}) });
  // Gespeicherter Skilltree eines Runs { s, v, h }: der Baum und die Skills, die darin wirklich erreichbar sind (fremde Daten)
  function skillRein(K) {
    const u = K.u && JSON.parse(JSON.stringify(K.u)), h = { ...K.h }, tree = ST.build(K.s, K.v, u), have = {}; ST.richte(tree, u, h);
    for (let neu = true; neu;) { neu = false; for (const t of ST.TYPES) for (const i of h[t] || []) if (tree[t][i] && !ST.hat(have, t, i) && ST.open(tree, have, t).includes(i)) { (have[t] = have[t] || []).push(i); neu = true; } }
    return { tree, have, u };
  }
  // Skills, die bei den Pokémon eines Geists wirken: (Pokémon, Mitkämpfer) → { sk, skv, res }. Runs von vor v713 haben keinen Skilltree gespeichert
  function geistSkills(e, cards) {
    if (!e.skill) return () => ({}); const { have, u } = skillRein(e.skill), skill = { s: e.skill.s, v: e.skill.v || 0, ...(u ? { u } : {}), h: have, f: {} };
    return (m, team) => skillsFor({ skill, team, stage: e.stufe }, B.mitTafel(cards[m.id], m.item), cards);
  }
  function geistTeam(e, cards, run) { // cards: { Karten-ID: Kartenwerte }
    const mul = run ? REISE_LV ** Math.max(0, regionVon(run) - regionVon(e)) : 1; // Geist aus einer früheren Region: je Region, in der er nie war, einmal 60 % weniger wie das eigene Team beim Wechsel (Jan, 02.01.2027)
    const sk = geistSkills(e, cards), tr = geistTr(e), wert = m => { const c = cards[m.id], f = B.makeFighter({ ...c, ...trainerMods({ trainer: tr }, B.mitTafel(c, m.item), -1), mew: isMew(c), level: m.level, shiny: m.shiny, animatic: m.animatic, moves: m.moves, ...geistExtra({ ...m, ...sk(m, []) }) }); return f.maxHp * f.dmg; };
    return geistWahl(e).filter(k => cards[k.id] && !B.isRgbMew(k)).map(k => geistMon(k, cards[k.id])).map(m => ({ m, w: wert(m) })).sort((a, b) => b.w - a.w).slice(0, GEIST_N).map((x, i, L) => ({ ...x.m, ...sk(x.m, L.map(y => y.m)), level: Math.max(1, Math.round(x.m.level * mul * GEIST_LV)) }));
  }
  function startGeist(run, e, cards) {
    const team = geistTeam(e, cards, run); if (!team.length) return false;
    run.geist = { id: e.id, name: 'Geist von ' + e.name, tr: geistTr(e), stufe: e.stufe, team, cards: Object.fromEntries(team.map(m => [m.id, cards[m.id]])), n: team.length, pick: [] }; return true;
  }
  // Sieg: eins seiner Pokémon, zufällig, so wie es gekämpft hat. Was man schon hat, zählt nicht. Vor der Auswertung aufrufen. run.gast: Kartenwerte eigener Karten, die nicht in den Sets sind
  function geistBeute(run, rnd) {
    const g = run.geist, own = teamIds(run), L = g ? g.team.filter(e => !own.has(e.id)) : []; if (!L.length) return null;
    const e = pickOne(L, rnd), c = g.cards[e.id], sec = trainerMods({ trainer: g.tr }, c, 0).second, mv = sec && B.moveNamed(sec);
    const leg = { id: e.id, level: e.level, shiny: e.shiny, moves: mv ? [e.moves[0], mv] : e.moves.map(m => m && { ...m }) }; if (e.animatic) leg.ani = true;
    for (const k of ['item', 'berry', 'berry2', 'hpUp', 'dmgUp', 'rv']) if (e[k]) leg[k] = e[k];
    if (e.pick != null) (run.atk = run.atk || {})[e.id] = e.pick;
    run.gast = Object.fromEntries([...Object.entries(run.gast || {}).filter(([id]) => own.has(id)), [e.id, c]]);
    return run.snatch = { leg, from: g.name, geist: true };
  }
  // Ende des Rivalenkampfs: zählt nicht als Stufe. Sieg: Kämpfer +1 Level und Traineritem. Niederlage: Kämpfer −1 Level, kein Leben weg.
  function afterRival(run, res, won, rnd) {
    const pick = new Set(run.rival.pick || []), levelUps = [];
    for (const m of [...run.team, ...(run.bank || [])]) {
      const k = (res && res.kills && res.kills[m.id]) || 0;
      const lvB = m.level; m.kos = (m.kos || 0) + k; if (gainXp(m, k + koXp(run, k) + ((res && res.xp && res.xp[m.id]) || 0), res && res.xpUp && res.xpUp(m.id), k, eiN(run))) for (let q = m.level - lvB; q > 0; q--) levelUps.push(m.id);
      if (pick.has(m.id)) m.level = won ? m.level + 1 : Math.max(1, m.level - 1);
    }
    if (run.mode === 'nuzlocke') { const ko = new Set((res && res.ko) || []); run.team = run.team.filter(m => !ko.has(m.id)); run.bank = (run.bank || []).filter(m => !ko.has(m.id)); }
    if (!run.team.length && (run.bank || []).length) run.team.push(run.bank.shift()); // ohne Team holt der Pokéball eine Karte nach
    const tr = run.rival.tr, zerr = won ? zerrOut(run) : null, en = won && neutral(run, 'Nri') ? energyType(run, rnd) : null; run.rival = null; giveEnergy(run, en);
    run.phase = popFind(run) ? 'event' : run.team.length ? 'fight' : 'pick';
    let boost = null;
    if (won) { // Traineritem. Elite-Rivalen: danach gleich noch eine Wahl (more = was das zweite Angebot braucht)
      const more = ELITE_RIVALS[tr] ? { pika: typeof (res && res.pika) === 'function' && run.team.some(m => res.pika(m.id)) } : null;
      boost = run.boost = { offer: boostOffer(run, rnd, res && res.pika), next: run.phase }; if (more) boost.more = more; run.phase = 'boost';
    }
    return { tr, won, levelUps, boost, zerr, en };
  }
  // Team-Rocket-Überfall (Event): Rocket will ein Item oder einen Stein. Hergeben oder kämpfen.
  // Rocket setzt nur Pokémon ein, die Team Rocket mal besessen hat (Anime: Jessie, James, Mauzi; Spiele: Giovanni, Rüpel, Vorstände);
  // Karten mit „Rocket“ im Namen zählen auch. Fehlen solche (oder gibt es nur Duplikate), füllen Finsternis-Pokémon auf.
  const ROCKET_MONS = ['Ekans', 'Arbok', 'Koffing', 'Weezing', 'Meowth', 'Persian', 'Wobbuffet', 'Lickitung', 'Bellsprout', 'Weepinbell',
    'Victreebel', 'Seviper', 'Wurmple', 'Cascoon', 'Dustox', 'Yanmega', 'Woobat', 'Frillish', 'Pumpkaboo', 'Gourgeist',
    'Mimikyu', 'Morpeko', 'Growlithe', 'Chimecho', 'Cacnea', 'Carnivine', 'Mime Jr.', 'Mr. Mime', 'Yamask', 'Foongus',
    'Amoonguss', 'Inkay', 'Malamar', 'Mareanie', 'Magikarp', 'Gyarados', 'Zubat', 'Golbat', 'Crobat', 'Rattata',
    'Raticate', 'Grimer', 'Muk', 'Drowzee', 'Houndour', 'Houndoom', 'Murkrow', 'Rhyhorn', 'Rhydon', 'Nidoking',
    'Nidoqueen', 'Kangaskhan', 'Dugtrio', 'Onix', 'Mewtwo', 'Machop', 'Cubone', 'Sandshrew', 'Hitmontop', 'Vileplume'];
  const ROCKET_RE = new RegExp('(^|[^a-z])(' + ROCKET_MONS.map(n => n.toLowerCase().replace(/[.]/g, '\\.')).join('|') + ')(?![a-z])|rocket', 'i');
  const isRocketMon = c => !!c && ROCKET_RE.test((c.en || '') + ' | ' + (c.name || ''));
  function rocketTeam(run, ranked, rnd) {
    ranked = ohneRgb(ranked);
    const c = curve(run.stage, run), lv = c.lvl + 1, n = Math.min(4, 2 + Math.floor(run.stage / 15)), got = new Set(), out = [];
    const take = list => { for (const x of pickIn(list.filter(y => !got.has(y.id)), clamp01(c.lo + 0.1), clamp01(c.hi + 0.1), n - out.length, rnd, null, false, null, run.stage, GATE_FOE)) { got.add(x.id); out.push({ id: x.id, level: lv }); } };
    take(ranked.filter(isRocketMon)); // zuerst die typischen Rocket-Pokémon, jede Karte nur einmal
    if (out.length < n) take(ranked.filter(x => x.type === 'Darkness')); // dann Finsternis
    if (out.length < n) take(ranked);
    return giveStyles(run, ranked, out, rnd);
  }
  function rocketLoot(run, rnd) { // was Rocket haben will: ein getragenes Item oder ein Stein aus dem Beutel
    const opts = [...[...run.team, ...(run.bank || [])].filter(m => m.item && ITEMS[m.item] && !ITEMS[m.item].life).map(m => ({ kind: 'item', id: m.id, key: m.item })),
      ...Object.entries(run.bag || {}).filter(([, k]) => k > 0).map(([type]) => ({ kind: 'stone', type }))];
    return opts.length ? pickOne(opts, rnd) : null;
  }
  const rocketEvent = (run, ranked, rnd) => ({ loot: rocketLoot(run, rnd), team: rocketTeam(run, ranked, rnd) });
  function lootThere(run, l) { if (!l) return false; if (l.kind === 'stone') return (run.bag[l.type] || 0) > 0; const m = [...run.team, ...(run.bank || [])].find(x => x.id === l.id); return !!m && m.item === l.key; }
  function loseLoot(run, l) { if (!lootThere(run, l)) return false; if (l.kind === 'stone') { if (!--run.bag[l.type]) delete run.bag[l.type]; } else [...run.team, ...(run.bank || [])].find(x => x.id === l.id).item = null; return true; }
  function giveRocket(run) { const e = run.event; if (!e || e.type !== 'rocket') return false; loseLoot(run, e.loot); endEvent(run); return true; }
  function fightRocket(run) {
    const e = run.event; if (!e || e.type !== 'rocket' || !e.team || !e.team.length) return false;
    run.rocket = { loot: e.loot, team: e.team, n: e.team.length, pick: [] }; run.event = null; run.phase = 'fight'; return true;
  }
  // Ende des Rocket-Kampfs: zählt nicht als Stufe, kein Leben weg. Sieg: Beute bleibt, dazu ein zufälliges Item (wer es trägt, wählt man). Niederlage: Beute weg.
  function afterRocket(run, res, won, rnd) {
    const levelUps = [];
    for (const m of [...run.team, ...(run.bank || [])]) {
      const k = (res && res.kills && res.kills[m.id]) || 0;
      const lvB = m.level; m.kos = (m.kos || 0) + k; if (gainXp(m, k + koXp(run, k) + ((res && res.xp && res.xp[m.id]) || 0), res && res.xpUp && res.xpUp(m.id), k, eiN(run))) for (let q = m.level - lvB; q > 0; q--) levelUps.push(m.id);
    }
    if (run.mode === 'nuzlocke') { const ko = new Set((res && res.ko) || []); run.team = run.team.filter(m => !ko.has(m.id)); run.bank = (run.bank || []).filter(m => !ko.has(m.id)); }
    if (!run.team.length && (run.bank || []).length) run.team.push(run.bank.shift());
    const loot = run.rocket.loot, zerr = won ? zerrOut(run) : null; run.rocket = null;
    const lost = !won && loseLoot(run, loot);
    let prize = null;
    if (won) { const ks = lootKeys(run); prize = ks.length ? pickItem(ks, rnd) : null; }
    if (prize && run.team.length) { run.event = { type: 'shop', items: [prize], pick: prize, rocket: true }; run.phase = 'event'; } // Beute aussuchen lassen: wer trägt das Item?
    else run.phase = popFind(run) ? 'event' : run.team.length ? 'fight' : 'pick';
    return { won, loot, lost, prize, levelUps, zerr };
  }
  // ---- Begegnungen (Wunsch von Jan, 30.12.2026) ---- stehen nicht in der Eventleiste, sondern kommen erst spät im Run von selbst, nur auf Stufen, auf denen sonst nichts ansteht.
  // from: ab dieser Stufe · rate: Chance je freier Stufe · n: Name · gegner: gegen wen man kämpft (Text) · arena: eigene Arena, auch schon vor dem Kampf · karten: mitgelieferte Karten, falls die Sets keine passenden haben · ende(run, won, rnd): was es nach dem Kampf gibt (darf run.event setzen)
  // run.begDa = wartet (popFind macht daraus das Event vom Typ art), run.beg = { art, team: Gegner, n: nur mit Kämpferwahl }. Der Kampf zählt nicht als Stufe und kostet kein Leben
  // Raffel und Schlaraffel, falls die Sets der Session keine haben (Werte von TCGdex, bei TCGdex mit deutschem Bild)
  const isRaffel = c => /\b(skwovet|raffel)\b/i.test(nameOf(c)), isSchlaraffel = c => /\b(greedent|schlaraffel)\b/i.test(nameOf(c));
  const hainCard = (id, path, gross, hp, dmg, atk, atkEn, retreat, rarEn, weak) => ({ id, name: gross ? 'Schlaraffel' : 'Raffel', en: gross ? 'Greedent' : 'Skwovet', img: TCG + 'de/' + path + '/low.webp', type: 'Colorless', hp, dmg, atk, atkEn, retreat, weak: weak ? ['Fighting'] : [], resist: [], rarEn, stage: gross ? 'Stage1' : 'Basic', evolveFrom: gross ? 'Skwovet' : '', stars: 0, ex: false });
  const HAIN_KARTEN = [
    hainCard('swsh2-151', 'swsh/swsh2/151', 0, 70, 20, 'Biss', 'Bite', 1, 'Common', true),
    hainCard('swsh3-152', 'swsh/swsh3/152', 0, 70, 40, 'Launischer Tackle', 'Whimsy Tackle', 1, 'Common', true),
    hainCard('swsh6-127', 'swsh/swsh6/127', 0, 60, 10, 'Nagen', 'Gnaw', 1, 'Common', true),
    hainCard('swsh11-150', 'swsh/swsh11/150', 0, 60, 20, 'Nagen', 'Gnaw', 1, 'Common', false),
    hainCard('sv01-151', 'sv/sv01/151', 0, 60, 20, 'Biss', 'Bite', 1, 'Common', true),
    hainCard('sv09-131', 'sv/sv09/131', 0, 60, 20, 'Nagen', 'Gnaw', 1, 'Common', true),
    hainCard('swsh2-152', 'swsh/swsh2/152', 1, 120, 80, 'Schweifschlag', 'Tail Smack', 1, 'Rare', true),
    hainCard('swsh3-153', 'swsh/swsh3/153', 1, 120, 100, 'Ohrfeigen und Abhauen', 'Smack and Run', 1, 'Rare', true),
    hainCard('swsh6-128', 'swsh/swsh6/128', 1, 120, 90, 'Nagen', 'Gnaw', 1, 'Holo Rare', true),
    hainCard('swsh11-151', 'swsh/swsh11/151', 1, 130, 60, 'Herauskullern', 'Spill Out', 3, 'Rare', false),
    hainCard('sv01-152', 'sv/sv01/152', 1, 120, 80, 'Spezial-Zahn', 'Enhanced Fang', 2, 'Uncommon', true),
    hainCard('sv09-132', 'sv/sv09/132', 1, 120, 60, 'Gefräßiger Schweif', 'Gluttonous Tail', 2, 'Uncommon', true)
  ];
  const REGI_REGION = 3, PLATTE_RATE = 0.05, KAMMER_RATE = 0.097; // Kammer: nur auf Stufen ohne Event, Arenaleiter und Elite gewürfelt, das sind zusammen rund 5 % je Stufe (tools/kammer-pruefen.js misst es)
  const BEGEGNUNG = {
    hain: { from: Infinity /* noch nicht freigegeben, danach 200 (Jan) */, rate: 0.03, arena: 'beerenhain', n: 'Beerenhain', gegner: 'Raffel und Schlaraffel', karten: () => HAIN_KARTEN, ende: hainEnde },
    kammer: { wenn: run => regiBekannt(run).length > 0, rate: KAMMER_RATE, n: 'Versiegelte Kammer', je: run => { const a = kammerArt(run), R = REGIS[a]; return R ? { arena: 'kammer-' + a, gegner: R.n, karten: () => [R.karte] } : {}; }, ende: kammerEnde },
    lati: { je: run => { const n = (LATI.TIERE[(run.beg || {}).tier] || {}).kurz; return { n, gegner: n }; }, ende: latiEnde }, // gleich nach dem Kampf, in der Arena des Runs (latiRuf)
    weg: { arena: 'weg', n: 'Zugewachsener Weg', gegner: 'die Mogelbäume', karten: () => MOGEL, ende: wegEnde }, // ohne from und rate: steht als normales Event in EVENT_PCT
    trick: { arena: 'trickhaus', n: 'Trickhaus', gegner: 'die Dojo-Schüler', ende: trickEnde }, // normales Event in Hoenn (HOENN_PCT)
    urzeit: { arena: 'urzeit', n: 'Groudon gegen Kyogre', karten: () => UR.karten(), je: run => ({ gegner: run.beg && run.beg.seite ? UR.SEITEN[UR.andere(run.beg.seite)].n : '' }), ende: (...a) => URZ.urzeitEnde(...a) } // Event in Hoenn, Anteil: HOENN_PCT (urzeit.js)
  };
  const begVon = run => { const b = run ? BEGEGNUNG[run.beg ? run.beg.art : run.event && run.event.type] || null : null; return b && b.je ? { ...b, ...b.je(run) } : b; }; // je: hängt vom Run ab (Kammer: welches Regi)
  const begKarten = run => { if (fossilVon(run)) return FOSSIL_K; const b = begVon(run); return b && b.karten ? b.karten() : []; };
  function begRoll(run, rnd) {
    const L = Object.keys(BEGEGNUNG).filter(k => (BEGEGNUNG[k].wenn ? BEGEGNUNG[k].wenn(run) : run.stage >= BEGEGNUNG[k].from) && !resting(run, 'beg-' + k)); if (!L.length || run.begDa || run.beg) return null;
    let x = rnd(); for (const k of L) if ((x -= BEGEGNUNG[k].rate) < 0) { markSeen(run, 'beg-' + k); if (k === 'kammer') run.regi.da = pickOne(regiBekannt(run), rnd); return run.begDa = k; }
    return null;
  }
  // Ende des Kampfs einer Begegnung: Erfahrung zählt, sonst wie bei Team Rocket
  function afterBeg(run, res, won, rnd) {
    const levelUps = [], b = run.beg, B0 = BEGEGNUNG[b.art];
    for (const m of [...run.team, ...(run.bank || [])]) {
      const k = (res && res.kills && res.kills[m.id]) || 0, lvB = m.level; m.kos = (m.kos || 0) + k;
      if (gainXp(m, k + koXp(run, k) + ((res && res.xp && res.xp[m.id]) || 0), res && res.xpUp && res.xpUp(m.id), k, eiN(run))) for (let q = m.level - lvB; q > 0; q--) levelUps.push(m.id);
    }
    if (run.mode === 'nuzlocke') { const ko = new Set((res && res.ko) || []); run.team = run.team.filter(m => !ko.has(m.id)); run.bank = (run.bank || []).filter(m => !ko.has(m.id)); }
    if (!run.team.length && (run.bank || []).length) run.team.push(run.bank.shift());
    const zerr = won ? zerrOut(run) : null; run.event = null; delete run.beg;
    const lohn = B0.ende && (run.team.length || b.art === 'weg') ? B0.ende(run, won, rnd, b) : null;
    if (run.event || !latiZurueck(run)) run.phase = run.event || popFind(run) ? 'event' : run.team.length ? 'fight' : 'pick';
    return { won, levelUps, zerr, lohn, b };
  }
  // ---- Versiegelte Kammer (Jan, 31.12.2026), ab Hoenn (dritte Region) ---- Auf jeder normalen Map kann eine Platte im Boden liegen: Stein für Regirock, Eis für Regice, Metall für Registeel, darauf ein Muster aus neun Punkten.
  // Hat man die Stufe mit der Platte gewonnen, kann später die passende Kammer kommen. Dort drückt man das Muster und kämpft gegen das Regi. Falsches Muster: Kammer zu, bis eine neue Platte mit neuem Muster kommt. Jedes Regi nur einmal je Run
  // Freigeschaltet, sobald run.region (Nummer der Region, kommt mit dem Regionen-Update) 3 ist. run.platte = { art, m } liegt auf der Map dieser Stufe · run.regi = { stein: { m: bekanntes Muster } oder { fertig: 1 }, …, da: Kammer, die gerade kommt }
  const regiCard = (id, name, type, hp, dmg, atk, atkEn, rarEn, weak, resist) => ({ id, name, en: name, img: TCG + 'de/sv/' + id.replace('-', '/') + '/low.webp', type, hp, dmg, atk, atkEn, retreat: 3, weak, resist, rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  const REGIS = {
    stein: { n: 'Regirock', platte: 'Steinplatte', karte: regiCard('sv09-082', 'Regirock', 'Fighting', 130, 120, 'Durchbrechendes Lasso', 'Breaching Lariat', 'Rare', ['Grass'], []) },
    eis: { n: 'Regice', platte: 'Eisplatte', karte: regiCard('sv09-042', 'Regice', 'Water', 120, 90, 'Blizzard', 'Blizzard', 'Uncommon', ['Metal'], []) },
    metall: { n: 'Registeel', platte: 'Metallplatte', karte: regiCard('sv08-125', 'Registeel', 'Metal', 130, 60, 'Wuthammer', 'Raging Hammer', 'Uncommon', ['Fire'], ['Grass']) }
  };
  const inHoenn = run => run.region === REGI_REGION, regiStand = (run, a) => (run.regi || {})[a] || {};
  const regiBekannt = run => inHoenn(run) ? Object.keys(REGIS).filter(a => regiStand(run, a).m && !regiStand(run, a).fertig) : [];
  const kammerArt = run => run.beg ? run.beg.regi : (run.regi || {}).da;
  const isRegi = (c, a) => new RegExp('\\b' + REGIS[a].n + '\\b', 'i').test(nameOf(c));
  const platteDa = run => run && run.platte && !run.beg && kampfArena(run) === (run.arena || 'classic') ? run.platte : null; // liegt gerade sichtbar auf der Map (nicht in Stadien und Begegnungen)
  function regiMuster(rnd) { const L = [0, 1, 2, 3, 4, 5, 6, 7, 8], n = rnd() < 0.5 ? 4 : 5, an = new Set(); while (an.size < n) an.add(L.splice(Math.floor(rnd() * L.length), 1)[0]); return Array.from({ length: 9 }, (_, i) => an.has(i) ? '1' : '0').join(''); }
  // Neue Stufe: zu 5 % liegt eine Platte da, auch wenn noch eine Kammer aussteht (Jan, 01.01.2027). Das Regi ist zufällig; kennt man sein Muster schon, zeigt die Platte es noch einmal
  function platteNeu(run, rnd) {
    if (!inHoenn(run)) return null; if (run.platte) return run.platte; const L = Object.keys(REGIS).filter(a => !regiStand(run, a).fertig); if (!L.length || rnd() >= PLATTE_RATE) return null;
    const art = pickOne(L, rnd); return run.platte = { art, m: regiStand(run, art).m || regiMuster(rnd) };
  }
  function platteGesehen(run) { const p = platteDa(run); if (!p) return; (run.regi = run.regi || {})[p.art] = { m: p.m }; delete run.platte; }
  function kammerStart(run) { if (run.beg) return run.beg; const a = kammerArt(run); if (!a || !regiStand(run, a).m) return null; delete run.regi.da; return run.beg = { art: 'kammer', regi: a, an: '000000000' }; }
  function kammerDruck(run, i) { const b = run.beg; if (!b || b.art !== 'kammer' || b.team || !(i >= 0 && i < 9)) return false; b.an = b.an.slice(0, i) + (b.an[i] === '1' ? '0' : '1') + b.an.slice(i + 1); return true; }
  function kammerWeg(run) { const b = run.beg; if (!b || b.art !== 'kammer' || b.team) return false; delete run.beg; endEvent(run); return true; } // weggehen: Das Muster gilt weiter, die Kammer kann wiederkommen
  function kammerPruef(run, ranked, rnd) { // true: richtig, es kommt zum Kampf · false: falsch, Kammer zu · null: noch nichts gedrückt
    const b = run.beg; if (!b || b.art !== 'kammer' || b.team || !b.an.includes('1')) return null;
    if (b.an !== regiStand(run, b.regi).m) { run.regi[b.regi] = {}; kammerWeg(run); return false; }
    const own = teamIds(run), da = new Set(), K = [...ranked, REGIS[b.regi].karte].filter(c => isRegi(c, b.regi) && !da.has(c.id) && da.add(c.id)), frei = K.filter(c => !own.has(c.id)), c = pickOne(frei.length ? frei : K, rnd);
    b.team = [eliteFoe(run, c, rnd)]; b.karte = c; run.event = null; run.phase = 'fight'; return true;
  }
  function kammerEnde(run, won, rnd, b) { // Sieg: Das Regi will mit, wie bei einer legendären Begegnung
    run.regi[b.regi] = { fertig: 1 }; const c = b.karte, own = teamIds(run); if (!won || own.has(c.id)) return null;
    run.gast = Object.fromEntries([...Object.entries(run.gast || {}).filter(([id]) => own.has(id)), [c.id, c]]);
    run.event = { type: 'legend', leg: { id: c.id, level: Math.max(legendLevel(run.stage), newLevel(run)) + neuPlus(run), shiny: rnd() < shinyRate(run) }, regi: true }; return null;
  }
  // Beerenhain: Am vorderen Baum hängen 12 Beeren. Jedes Rütteln lässt zu 50 % eine fallen und lockt ein Raffel oder Schlaraffel mehr an. Aufhören oder 12 Mal rütteln: Kampf. Wer gar nicht rüttelt, geht einfach weiter
  const HAIN_N = 12, HAIN_P = 0.5;
  const zweitLevel = run => { const L = [...run.team, ...(run.bank || []), ...careMembers(run)].map(m => m.level || 1).sort((a, b) => b - a); return L[1] || L[0] || 1; }; // zweithöchstes Level des Spielers, auch Pokéball und Pension
  function hainStart(run, ranked, rnd) {
    if (run.beg) return run.beg; const da = new Set(), K = [...ranked, ...HAIN_KARTEN].filter(c => (isRaffel(c) || isSchlaraffel(c)) && !da.has(c.id) && da.add(c.id)), klein = K.filter(isRaffel), gross = K.filter(isSchlaraffel);
    const lv = zweitLevel(run), beere = () => pickItem(berryKeys(), rnd);
    return run.beg = { art: 'hain', z: 0, gef: [], beeren: Array.from({ length: HAIN_N }, beere), alle: Array.from({ length: HAIN_N }, () => ({ id: pickOne(rnd() < 0.5 ? klein : gross, rnd).id, level: lv, berry: beere() })) };
  }
  function hainRuettel(run, rnd) { // i: Beere, die fällt, sonst null
    const b = run.beg; if (!b || b.art !== 'hain' || b.team || b.z >= HAIN_N) return null;
    b.z++; const L = b.beeren.map((_, i) => i).filter(i => !b.gef.includes(i)), i = rnd() < HAIN_P && L.length ? pickOne(L, rnd) : null; if (i != null) b.gef.push(i);
    return { z: b.z, i, voll: b.z >= HAIN_N };
  }
  function hainWeg(run) { // Rückgabe true: Es kommt zum Kampf
    const b = run.beg; if (!b || b.art !== 'hain') return false; run.event = b.z ? null : run.event;
    if (!b.z) { delete run.beg; endEvent(run); return false; }
    b.team = b.alle.slice(0, b.z); delete b.alle; run.phase = 'fight'; return true;
  }
  function hainEnde(run, won, rnd, b) { const L = b.gef.map(i => b.beeren[i]); if (won && L.length) run.event = { type: 'berries', berries: L, given: [], hain: true }; return L; } // Sieg: heruntergefallene Beeren verteilen. Niederlage: aufgefuttert
  // Trickhaus (Jan, 31.12.2026): drei Räume mit je drei Türen. In Raum 1 und 2 führt eine Tür weiter, hinter einer wartet ein Kampf (zählt nicht als Stufe), eine führt zurück zum Eingang. In Raum 3 liegt hinter jeder Tür ein Schatz, eine darf man öffnen
  // run.beg = { art, raum: 0–2, T: je Raum was hinter den Türen ist, auf: offene Türen in diesem Raum, sieg: [Raum: Schüler besiegt], tipp: Tür, die der Trickmeister nennt, team/tuer: nur während des Kampfs }
  // Zurück am Eingang sind alle Türen vertauscht. Besiegte Schüler bleiben besiegt, ihre Tür steht dann schon offen: höchstens zwei Kämpfe je Besuch
  const TRICK_WEG = ['weiter', 'kampf', 'zurueck'], TRICK_SCHATZ = ['item', 'energy', 'candy', 'egg'], TRICK_TIPP = 0.6, TRICK_BONBON = 3, TRICK_ENERGIE = 2;
  function trickRaum(b, raum, rnd) { // Raum betreten
    b.raum = raum; b.auf = []; delete b.tipp; if (raum === 2) return;
    const T = b.T[raum]; if (b.sieg[raum]) b.auf.push(T.indexOf('kampf'));
    const w = T.indexOf('weiter'), zu = [0, 1, 2].filter(i => i !== w && !b.auf.includes(i)); b.tipp = rnd() < TRICK_TIPP ? w : pickOne(zu, rnd);
  }
  function trickNeu(b, rnd) { b.T = [mix(TRICK_WEG, rnd), mix(TRICK_WEG, rnd), b.T ? b.T[2] : mix(TRICK_SCHATZ, rnd).slice(0, 3)]; trickRaum(b, 0, rnd); }
  function trickStart(run, rnd) { if (!run.beg) { const b = { art: 'trick', sieg: [] }; trickNeu(b, rnd); run.beg = b; } return run.beg; }
  const trickDa = run => run.beg && run.beg.art === 'trick' && !run.beg.team ? run.beg : null, trickArt = (run, i) => { const b = trickDa(run); return b && !b.auf.includes(i) && b.T[b.raum][i] || null; };
  function trickWeg(run) { if (!trickDa(run)) return false; run.event = null; delete run.beg; endEvent(run); return true; } // hinausgehen darf man immer
  function trickTuer(run, i, ranked, rnd) { // Rückgabe { art, … } oder null
    const b = trickDa(run), art = trickArt(run, i); if (!art) return null;
    if (art === 'weiter') { trickRaum(b, b.raum + 1, rnd); return { art }; }
    if (art === 'zurueck') { trickNeu(b, rnd); return { art }; }
    if (art === 'kampf') { // so viele und so starke Gegner wie in einem normalen Kampf dieser Stufe, möglichst Kampf-Pokémon
      const c = curve(run.stage, run), K = ranked.filter(x => x.type === 'Fighting'), L = pickIn(K.length >= 6 ? K : ohneRgb(ranked), c.lo, c.hi, c.n, rnd, null, true, null, run.stage, GATE_FOE); if (!L.length) return null;
      b.team = L.map(x => ({ id: x.id, level: c.lvl })); b.tuer = i; run.event = null; run.phase = 'fight'; return { art };
    }
    const q = { art }; run.event = null; delete run.beg;
    if (art === 'energy') { q.en = []; for (let j = 0; j < TRICK_ENERGIE; j++) { const t = energyType(run, rnd, q.en[0]) || energyType(run, rnd) || 'Colorless'; q.en.push(t); giveEnergy(run, t); } }
    if (art === 'egg') q.voll = !winEgg(run, rnd);
    endEvent(run);
    if (art === 'item') { q.item = pickItem(lootKeys(run).filter(k => !ITEMS[k].berry), rnd); run.event = { type: 'shop', items: [q.item], pick: q.item, found: 'trick', ...(run.event ? { nach: run.event } : {}) }; run.phase = 'event'; }
    if (art === 'candy') { run.boost = { offer: [], candy: TRICK_BONBON, next: run.phase }; run.phase = 'boost'; }
    return q;
  }
  function trickEnde(run, won, rnd, b) { // Sieg: zurück in denselben Raum, die Tür steht offen. Niederlage: Man fliegt aus dem Haus
    if (!won) return null; b.sieg[b.raum] = true; if (!b.auf.includes(b.tuer)) b.auf.push(b.tuer); if (b.auf.includes(b.tipp)) b.tipp = b.T[b.raum].indexOf('weiter'); delete b.team; delete b.tuer; run.beg = b; run.event = { type: 'trick' }; return null;
  }
  function spinWheel(run, idx, rnd) {
    const m = at(run, idx); if (!m) return null;
    const seg = luckIdx(run, WHEEL, 'skull', rnd), res = WHEEL[seg], ev = run.event || {}, mal = ev.mal || 1;
    if (res === 'x2') { ev.mal = mal * 2; return { res, seg, id: m.id, level: m.level, mal: ev.mal }; } // ×2 (Jan, 02.01.2027): noch einmal drehen, das Ergebnis zählt mal-fach. Nochmal ×2: vierfach usw.
    const en = res === 'energy' ? wheelEnergies(run, rnd)[WHEEL.slice(0, seg).filter(k => k === 'energy').length] : null; let item = null, ask = null, voll = false, inAuf = 0; const ens = [], mehr = [], tot = [], R0 = () => [...run.team.keys(), ...(run.bank || []).map((_, i) => -1 - i)];
    if (WHEEL_UP[res]) m.level += (WHEEL_UP[res] + wheelPlus(run)) * mal;
    else if (res === 'energy') for (let i = 0; i < mal; i++) { const t = !i || energyLeft(run, en) > 0 ? en : energyType(run, rnd); if (!t) break; giveEnergy(run, t); ens.push(t); } // Zweig fertig: der Rest in zufälligen anderen
    else if (res === 'item') { const ks = lootKeys(run); item = ks.length ? pickItem(ks, rnd) : null; if (item && apriBeere(run, item)) { run.beerN = (run.beerN || 0) + 1; inAuf = 1; } else if (item && !(ask = heldFor(run, idx, item))) putItem(m, item, run); if (ask === item) ask = null;
      for (let i = 1; i < mal && ks.length; i++) { const k = pickItem(ks.filter(k => k !== item && !mehr.includes(k)), rnd) || pickItem(ks, rnd); mehr.push(k); (run.erbe = run.erbe || []).push({ k, rad: 1 }); } } // weitere Items: danach fragt popFind, wer sie trägt. Zufälliges Item (kein Herz); Platz belegt: erst fragen (ask = altes Item)
    else if (res === 'egg') { for (let i = 0; i < mal; i++) if (!winEgg(run, rnd)) voll = true; }
    else { dropAt(run, idx); for (let i = 1; i < mal && R0().length; i++) { const j = pickOne(R0(), rnd); tot.push(at(run, j).id); dropAt(run, j); } } // Totenkopf mal-fach: weitere zufällige Pokémon aus Team und Pokéball
    return { res, seg, id: m.id, level: m.level, item, ...(inAuf ? { inAuf } : {}), ...(mal > 1 ? { mal } : {}), ...(en ? { en } : {}), ...(ens.length > 1 ? { ens } : {}), ...(mehr.length ? { mehr } : {}), ...(tot.length ? { tot } : {}), ...(voll ? { voll } : {}), ...(ask ? { ask } : {}) };
  }
  // Glücksautomat (v443, Vorgabe des Nutzers): Eine eigene Karte steckt im Automaten, bis zu 5-mal drehen. Nur 3 gleiche Symbole in der mittleren Reihe wirken, und zwar auf diese Karte.
  // Ob gedreht gewonnen wird, entscheidet SLOT_WIN; welches Symbol, ist gleich verteilt (nur gold seltener). Was bei der Karte nichts brächte (schon schillernd, lernt nichts, letzte Karte), gewinnt nicht
  // energy gibt eine Energie für den Skilltree (Typ steht vorher fest: evEnergy). tree schaltet sofort 2 zufällige aufgedeckte Skills frei, in zwei verschiedenen Zweigen, ohne Energie. pack und gold wirken nicht auf die Karte: Booster (3 Karten eines Typs) und Premium-Booster (alle Typen, Seltenheit nach PREMIUM), eine davon nimmt man. gold kommt SLOT_GOLD-mal so oft wie die anderen Symbole
  // egg (Jan, 29.12.2026): ein Ei wie das vom Wegesrand, wirkt nicht auf die Karte (winEgg)
  // auftrag (Jan, 30.12.2026): ein zufälliger Bonusauftrag, der neben dem normalen läuft (run.auf.b). Gewinnt nur, solange noch keiner läuft
  // Jan, 01.01.2027: anim = die Karte im Automaten wird Animatic, genau SLOT_ANIM aller Drehungen (steckt in SLOT_WIN) · foteil = ein Fossil-Teil (fossilGib) · kugel = zufällig Levelball oder Pokéball als Traineritem, ist der Pokéball schon BOOSTS.ball.max-mal da, immer der Levelball
  // jackpot (Jan, 01.01.2027): zu SLOT_JACK aller Drehungen (steckt auch in SLOT_WIN) stehen oben, in der Mitte und unten je 3 gleiche, und man bekommt alle drei Gewinne. Steht nicht in SLOT, weil es kein Symbol auf den Walzen ist.
  // sp.jack = drei Gewinne von oben nach unten, jeder wie eine eigene Drehung ({win, item, old, neu, ...}; old und neu = Karte vorher und nachher). Nie dabei: „Karte weg“ und „Wundertausch“, sie nähmen die Karte mit den anderen Gewinnen mit
  // moebel (Jan, 02.01.2027): ein Möbelstück für die Geheimbasis, nur solange BAS.offen. Es wartet in run.moebel, bis der Automat fertig ist (popFind)
  const slotNie = run => BAS.offen(run) ? [] : ['moebel']; // diese Symbole sind gar nicht auf den Walzen
  const SLOT_JACK = 0.01, JACK_OHNE = ['rip', 'swap'];
  const SLOT_GOLD = 0.5, SLOT_ANIM = 0.005, SLOT = ['rip', 'swap', 'tm', 'shiny', 'up2', 'neulv', 'hp', 'dmg', 'item', 'pack', 'energy', 'tree', 'gold', 'egg', 'auftrag', 'anim', 'foteil', 'kugel', 'moebel'], SLOT_N = 5, SLOT_WIN = 0.3, SLOT_HP = 10, SLOT_DMG = 5;
  const slotN = run => (neutral(run, 'Nau') ? 8 : SLOT_N) + (run.event && run.event.type === 'slot' && run.event.extra || 0); // extra: Spins aus „Glücksspielsucht“
  const idxOf = (run, id) => { const i = run.team.findIndex(m => m.id === id); if (i >= 0) return i; const b = (run.bank || []).findIndex(m => m.id === id); return b >= 0 ? -1 - b : null; };
  function slotCard(run, idx) { const e = run.event, m = at(run, idx); if (!e || e.type !== 'slot' || !m || e.tm || e.ask || e.pack || (e.n || 0) >= slotN(run)) return false; if (e.spin) e.g = e.spin.g; e.card = m.id; e.spin = null; e.wahl = false; delete e.plus; return true; }
  // „Glücksspielsucht“ (Wunsch des Nutzers): ein Pokémon für immer abgeben, dafür gibt es je nach Seltenheit 1 bis 5 Spins (grau und grün 1, blau 2, gelb 3, lila 4, gold 5). Erst wenn alle Spins verbraucht sind, dann so oft man will, eins muss bleiben. Item und Beere darf man behalten (erben)
  const suchtN = c => Math.max(1, rarTier(c && (c.rarEn || c.rar || c.rarity)));
  const suchtOk = run => { const e = run.event; return !!e && e.type === 'slot' && !e.tm && !e.ask && !e.pack && (e.n || 0) >= slotN(run) && run.team.length + (run.bank || []).length > 1; };
  function slotSucht(run, idx, poolMap) {
    const e = run.event, m = suchtOk(run) ? at(run, idx) : null; if (!m) return 0;
    const n = suchtN(mitRar(poolMap[m.id], m)); erben(run, m); dropAt(run, idx); if (!run.team.length) run.team.push(run.bank.shift());
    if (e.card === m.id) e.card = null; if (e.spin) { e.g = e.spin.g; e.spin = null; }
    e.extra = (e.extra || 0) + n; e.plus = { id: m.id, n }; e.wahl = false; delete e.auf; popFind(run); return n;
  }
  function slotSyms(run, idx, ranked, poolMap, sets) {
    const m = at(run, idx), c = poolMap[m.id] || {}, ids = teamIds(run), no = { rip: run.team.length + (run.bank || []).length < 2, swap: !ranked.some(x => !ids.has(x.id)), tm: !canLearn(run, idx, poolMap), shiny: !!m.shiny || B.isShinyRar(c), pack: !packTypes(run, ranked).length, gold: ranked.filter(x => cardOpen(x, run.stage)).length < 3, tree: freeTypes(run).length < 2, egg: maxBank(run) <= (run.eiDa || 0) /* nur Eier im Pokéball */, auftrag: !!(run.auf && run.auf.b), anim: !!m.animatic, foteil: !fossilLage(run, sets || new Set()).da(), moebel: !BAS.offen(run) };
    return SLOT.filter(k => !no[k]);
  }
  function slotWin(run, syms, rnd) { // welches Symbol gewinnt
    const L = syms.filter(k => k !== 'gold' && k !== 'anim'); if (syms.includes('gold') && rnd() < SLOT_GOLD / (L.length + SLOT_GOLD)) return 'gold';
    return L[luckIdx(run, L, 'rip', rnd)] || null;
  }
  function slotJack(run, syms, rnd) { // die drei Symbole des Jackpots, alle verschieden, nur ein Booster. Animatic bleibt je Reihe so selten wie unter den normalen Treffern
    let L = syms.filter(k => !JACK_OHNE.includes(k)); const out = [], tuete = k => k === 'pack' || k === 'gold';
    while (out.length < 3) { const k = L.includes('anim') && rnd() < SLOT_ANIM / SLOT_WIN ? 'anim' : slotWin(run, L, rnd); if (!k) return null; out.push(k); L = L.filter(x => x !== k && !(tuete(k) && tuete(x))); }
    for (const [a, b] of [['kugel', 'egg'], ['tree', 'energy']]) { const i = out.indexOf(a), j = out.indexOf(b); if (j >= 0 && i > j) { out[i] = b; out[j] = a; } } // erst der Pokéball, dann das Ei; erst die Skills, dann die Energie
    return out;
  }
  // Symbol, das nur zu sehen ist, ohne zu gewinnen. Animatic blitzt ganz selten auf (Jan, 01.01.2027): ein Zehntel so oft wie die anderen. ohne: diese Symbole nicht
  const SLOT_SICHT = 0.1;
  function slotBild(rnd, ohne = []) { const L = SLOT.filter(k => k !== 'anim' && !ohne.includes(k)), x = rnd() * (L.length + (ohne.includes('anim') ? 0 : SLOT_SICHT)); return x < L.length ? L[Math.floor(x)] : 'anim'; }
  function spinSlot(run, ranked, poolMap, rnd, sets) { // sets: Set-IDs der Session, für das Fossil-Teil
    const e = run.event; if (!e || e.type !== 'slot' || !e.card || e.tm || e.ask || e.pack || (e.n || 0) >= slotN(run)) return null;
    const idx = idxOf(run, e.card), m = idx == null ? null : at(run, idx); if (!m) return null;
    const syms = slotSyms(run, idx, ranked, poolMap, sets), x = rnd(), jack = x >= SLOT_ANIM && x < SLOT_ANIM + SLOT_JACK ? slotJack(run, syms, rnd) : null, win = jack ? 'jackpot' : x < SLOT_ANIM && syms.includes('anim') ? 'anim' : x < SLOT_WIN ? slotWin(run, syms, rnd) : null, item = pickItem(lootKeys(run), rnd); // item: Dieses Item zeigt das Item-Symbol in dieser Runde
    const nie = slotNie(run); let mid = [win, win, win]; if (!win) do mid = mid.map(() => slotBild(rnd, nie)); while (mid[0] === mid[1] && mid[1] === mid[2]);
    const dreifach = i => g[0][i] === g[1][i] && g[1][i] === g[2][i]; let g; // alle drei Reihen voll gibt es nur beim Jackpot
    if (jack) g = [0, 1, 2].map(() => jack.slice()); else do g = mid.map(k => { const a = slotBild(rnd, [k, ...nie]); return [a, k, slotBild(rnd, [k, a, ...nie])]; }); while (dreifach(0) && dreifach(1) && dreifach(2));
    const kopie = () => JSON.parse(JSON.stringify(m)), sp = { g, win, item, from: e.spin ? e.spin.g : e.g || null, old: kopie() };
    if (jack) { sp.jack = jack.map(k => { const z = { win: k, item, old: kopie() }; slotWirkt(run, idx, z, ranked, poolMap, rnd, sets); z.neu = kopie(); return z; }); const en = sp.jack.find(z => z.en); if (en) sp.en = en.en; }
    else slotWirkt(run, idx, sp, ranked, poolMap, rnd, sets);
    e.n = (e.n || 0) + 1; e.spin = sp; e.spinShown = false; delete e.plus; return sp;
  }
  function slotWirkt(run, idx, sp, ranked, poolMap, rnd, sets) { // ein Gewinn (sp.win) wirkt auf die Karte oder den Run
    const e = run.event, m = at(run, idx), { win, item } = sp;
    if (win === 'rip') { dropAt(run, idx); if (!run.team.length && (run.bank || []).length) run.team.push(run.bank.shift()); e.card = null; }
    else if (win === 'swap') { const w = wonder(run, idx, ranked, rnd); if (w) e.card = w.id; }
    else if (win === 'tm') { do sp.move = randomMove(rnd); while (!canLearn(run, idx, poolMap, sp.move)); /* tm steht nur zur Wahl, wenn die Karte lernen kann */ if (!learn(run, idx, sp.move, null, poolMap)) e.tm = sp.move; }
    else if (win === 'shiny') m.shiny = true;
    else if (win === 'anim') { sp.move = (m.moves || []).length < 2 ? animaticMove(poolMap[m.id], rnd, run) : null; makeAnimatic(m, sp.move); }
    else if (win === 'foteil') sp.fot = fossilGib(run, sets || new Set(), rnd);
    else if (win === 'kugel') { sp.ball = (run.boosts || []).filter(b => b.k === 'ball').length < BOOSTS.ball.max && rnd() < 0.5 ? 'ball' : 'lball'; addBoost(run, { k: sp.ball }); }
    else if (win === 'moebel') (run.moebel = run.moebel || []).push(sp.mo = BAS.zufall(rnd));
    else if (win === 'up2') m.level += 2;
    else if (win === 'neulv') run.neuLv = neuPlus(run) + 1;
    else if (win === 'hp') m.hpUp = (m.hpUp || 0) + SLOT_HP;
    else if (win === 'dmg') m.dmgUp = (m.dmgUp || 0) + SLOT_DMG;
    else if (win === 'item') { const o = heldFor(run, idx, item); if (apriBeere(run, item)) { sp.inAuf = 1; run.beerN = (run.beerN || 0) + 1; } else if (o && o !== item) { sp.prev = o; e.ask = o; } else putItem(m, item, run); } // Platz belegt: erst fragen
    else if (win === 'energy') { sp.en = evEnergy(run, rnd); giveEnergy(run, sp.en); }
    else if (win === 'tree') sp.sk = freeSkills(run, 2, rnd);
    else if (win === 'egg') sp.voll = !winEgg(run, rnd);
    else if (win === 'auftrag') sp.auf = { ...AU.bonus(run, aufOpts(run, poolMap, rnd), rnd) };
    else if (win === 'pack' || win === 'gold') e.pack = win; // wartet, bis man es öffnet
  }
  const slotTeil = (sp, k) => sp && sp.jack ? sp.jack.find(z => z.win === k) || sp : sp; // der Gewinn k dieser Drehung, auch im Jackpot
  function slotPack(run, ranked, rnd, boost) { // gewonnenes Booster öffnen: Kartenwahl, danach geht es am Automaten weiter (nach der letzten Drehung ist das Event vorbei)
    const e = run.event; if (!e || e.type !== 'slot' || !e.pack) return false;
    const ts = packTypes(run, ranked), gold = e.pack === 'gold' || !ts.length;
    e.pack = null; if (e.spin) e.g = e.spin.g; e.spin = null; if ((e.n || 0) >= slotN(run) && !suchtOk(run)) run.event = null; // sonst kommt danach noch „Glücksspielsucht“
    run.offer = null; run.only = gold ? 'gold' : pickOne(ts, rnd); run.box = true; run.phase = 'pick'; makeOffer(run, ranked, rnd, boost); return true;
  }
  function slotSwap(run, ja) { // gewonnenes Item gegen das alte tauschen oder verfallen lassen
    const e = run.event, m = e && e.type === 'slot' && e.ask ? at(run, idxOf(run, e.card)) : null; if (!m) return false;
    if (ja) putItem(m, e.spin.item, run); else slotTeil(e.spin, 'item').nope = true;
    e.ask = null; return true;
  }
  function slotLearn(run, i, poolMap) { // Attacke aus dem Automaten: 0/1 = ersetzt diese, -1 = nicht lernen
    const e = run.event; if (!e || e.type !== 'slot' || !e.tm) return false;
    if (i >= 0) { if (!learn(run, idxOf(run, e.card), e.tm, i, poolMap)) return false; } else slotTeil(e.spin, 'tm').nope = true;
    e.tm = null; return true;
  }
  // Pokémon-Center: 3 verschiedene Items zur Auswahl, im großen Pokémon-Center 6 (Herz nicht bei Nuzlocke)
  const ITEMS = B.ITEMS;
  const typenVon = (m, P) => B.typesOf(B.mitTafel(P[m.id], m.item)); // Typen eines eigenen Pokémon, Arceus mit Tafel hat deren Typ
  // Item auslosen: Gewicht w aus der Itemliste (Tsitrubeere 1 : 10 zur Sinelbeere, übrige Beeren seltener als andere Items)
  function pickItem(keys, rnd) { const w = k => ITEMS[k].w || 1; let x = rnd() * keys.reduce((a, k) => a + w(k), 0); for (const k of keys) if ((x -= w(k)) < 0) return k; return keys[keys.length - 1]; }
  // Beeren kommen immer auf den eigenen Beerenplatz (links neben dem Item), alles andere auf den Itemplatz. Beides ersetzt nur dort das Alte
  const slotOf = k => ITEMS[k] && ITEMS[k].berry ? 'berry' : 'item';
  // Pepper: zwei Beerenplätze (berry, berry2). berry2 ist nur belegt, wenn berry es auch ist. Nie zweimal die gleiche Beere (Jan, 29.12.2026)
  const twoB = run => !!run && run.trainer === 'pepper', berryKeys = () => Object.keys(ITEMS).filter(k => ITEMS[k].berry);
  const platz = (run, m, k) => slotOf(k) === 'item' ? 'item' : !twoB(run) || !m.berry || m.berry === k ? 'berry' : !m.berry2 || m.berry2 === k ? 'berry2' : 'berry'; // wohin k kommt: Trägt es die gleiche Beere schon, auf deren Platz
  const rueck = m => { if (!m.berry && m.berry2) m.berry = m.berry2, delete m.berry2; };
  function putItem(m, k, run, alt) { const p = platz(run, m, k); if (p !== 'item' && m[p]) inTasche(run, m[p]); m[p] = k; if (run && !alt && slotOf(k) === 'berry') run.beerN = (run.beerN || 0) + 1; } // beerN: bekommene Beeren (Aufträge); alt: gehörte einem schon
  // Was für das neue Item weichen müsste (null = Platz frei)
  const heldFor = (run, idx, k) => { const m = at(run, idx), o = m && m[platz(run, m, k)]; return o && ITEMS[o] ? o : null; };
  const heldAt = (run, m, k) => m[platz(run, m, k)] || null;
  // Item oder Beere (slot) an ein anderes eigenes Pokémon geben. Trägt es schon eins, tauschen beide. Nicht, solange eine Tauschfrage offen ist
  const canMove = run => !(run.event && (run.event.ask || run.event.spin && run.event.spin.ask));
  const canGive = (run, zu, k) => { const b = at(run, zu); return !!b && !(twoB(run) && slotOf(k) === 'berry' && (b.berry === k || b.berry2 === k)); }; // Pepper: gleiche Beere schon da
  // Platz beim Empfänger. Sind beide Beerenplätze voll, kommt die Beere zurück, die der Geber nicht selbst schon trägt
  const zuPlatz = (run, a, b, slot) => { const p = platz(run, b, a[slot]); return p !== 'item' && b.berry && b.berry2 && b.berry === a[slot === 'berry' ? 'berry2' : 'berry'] ? 'berry2' : p; };
  const moveAlt = (run, von, zu, slot) => { const a = at(run, von), b = at(run, zu), o = a && b && ITEMS[a[slot]] && b[zuPlatz(run, a, b, slot)]; return o && ITEMS[o] ? o : null; }; // was dafür zurückkommt
  function moveItem(run, von, zu, slot) {
    const a = at(run, von), b = at(run, zu), k = a && a[slot]; if (!b || a === b || !ITEMS[k] || !canMove(run) || !canGive(run, zu, k)) return false;
    const zs = zuPlatz(run, a, b, slot), alt = b[zs]; b[zs] = k; if (alt) a[slot] = alt; else delete a[slot]; rueck(a);
    if (slot === 'item') for (const q of [run.rocket, run.event]) if (q && q.loot && q.loot.kind === 'item') { if (q.loot.id === a.id && q.loot.key === k) q.loot.id = b.id; else if (q.loot.id === b.id && q.loot.key === alt) q.loot.id = a.id; } // Team Rocket will genau dieses Item
    return true;
  }
  // Ältere Runs: Beeren, die noch auf dem Itemplatz liegen, ziehen um, sobald der Beerenplatz frei ist
  function fixBerries(run) { dameTrank(run); for (const m of [...(run.team || []), ...(run.bank || []), ...careMembers(run)]) if (m.item && slotOf(m.item) === 'berry' && !m.berry) { m.berry = m.item; m.item = null; } }
  // Nach jedem Kampf: gegessene Beeren sind weg, eingesammelte gehören der Karte (eigener Platz, zählt nicht als Item). list: eigene Kämpfer
  function keepBerries(run, list, rnd = Math.random) { // Rückgabe: Karten, deren Beere nachgewachsen ist (neutraler Skill)
    const neu = [];
    for (const f of list) {
      const m = [...run.team, ...(run.bank || [])].find(x => x.id === f.cid); if (!m) continue;
      if (run.trainer === 'flo' && f.ate && isMunchlax(f)) m.fed = (m.fed || 0) + f.ate; // zählt auch bei Niederlagen und eingesammelten Beeren
      if (m.item && ITEMS[m.item] && ITEMS[m.item].berry && !f.item) m.item = null;
      if (f.spent && m.item === f.spent) m.item = null; // Fokusband, Luxusbombe: ausgelöst und damit weg
      const L = [f.berry, f.berry2].filter(Boolean), da = [...L], weg = [m.berry, m.berry2].filter(k => { const i = da.indexOf(k); if (i >= 0) da.splice(i, 1); return k && i < 0; }); // weg: gegessen
      for (const k of weg) if (L.length < (twoB(run) ? 2 : 1) && !L.includes(k) && neutral(run, 'Nbe') && rnd() < 0.5) { L.push(k); if (!neu.includes(m.id)) neu.push(m.id); }
      delete m.berry; delete m.berry2; if (L[0]) m.berry = L[0]; if (L[1] && twoB(run)) m.berry2 = L[1];
    }
    fixBerries(run); return neu;
  }
  // Beerentasche (Jan, 02.01.2027): Untermenü im Beutel, bis zu 3 Beeren. Man legt sie selbst hinein und holt sie selbst heraus, nur zwischen den Kämpfen. run.beeren = Inhalt
  const TASCHE_N = 3, tascheFrei = run => run && hasBoost(run, 'tasche') ? TASCHE_N - (run.beeren || []).length : 0;
  function inTasche(run, k) { if (!(tascheFrei(run) > 0) || !ITEMS[k] || !ITEMS[k].berry) return false; (run.beeren = run.beeren || []).push(k); return true; }
  const tascheLager = run => [...run.team.map((m, j) => [m, j]), ...(run.bank || []).map((m, i) => [m, -1 - i])].flatMap(([m, j]) => ['berry', 'berry2'].filter(s => m[s] && ITEMS[m[s]]).map(s => ({ j, s, k: m[s], id: m.id }))); // Beeren, die eigene Pokémon tragen
  function tascheRein(run, j, s) { const m = at(run, j); if (!m || !['berry', 'berry2'].includes(s) || !canMove(run) || !inTasche(run, m[s])) return false; delete m[s]; rueck(m); return true; }
  const tascheAlt = (run, i, j) => { const k = (run.beeren || [])[i]; return k && at(run, j) ? heldFor(run, j, k) : null; }; // was das Pokémon dafür in die Tasche legt
  function tascheGib(run, i, j) { // Beere i an ein Pokémon. Trägt es schon eine, tauschen beide
    const L = run.beeren || [], k = L[i], m = at(run, j); if (!k || !m || !canMove(run) || !canGive(run, j, k)) return false;
    const p = platz(run, m, k), alt = m[p]; m[p] = k; if (alt) L[i] = alt; else L.splice(i, 1); return true;
  }
  function tascheNimm(run) { // Beerenbaum oder gefundene Beere: die gerade gewählte in die Tasche
    const e = run.event; if (!e) return null; const baum = !!e.berries, k = baum ? (e.given || [])[e.sel] ? null : e.berries[e.sel] : e.pick; if (!k || !inTasche(run, k)) return null;
    if (baum) (e.given = e.given || [])[e.sel] = '-'; else itemWeg(run, k); if (e.found !== 'erbe') run.beerN = (run.beerN || 0) + 1; return k;
  }
  const itemWeg = (run, k) => { const e = run.event; if (e && e.items) { e.neu = k; e.items = e.items.filter(q => q !== k); } };
  // Aprikoko-Hersteller (Jan, 02.01.2027): kommt einmal je Run in Johto und gibt den Auftrag für die Beerentasche: 2 oder 3 bestimmte Sorten, zusammen 5 Beeren.
  // Der Auftrag (run.auf.t) läuft neben den anderen und wird nie überschrieben. Was er braucht, landet direkt in ihm statt beim Pokémon. a.s = { Sorte: Zahl }, a.h = { Sorte: schon da }
  const APRI_N = 5, APRI_PCT = 7;
  const apriDran = run => regionVon(run) === 2 && !run.apriDa && !hasBoost(run, 'tasche');
  function apriAuftrag(rnd) { // seltene Beeren (Tsitru, Lansat) höchstens einmal, sonst wird er kaum fertig
    for (;;) {
      const K = [], n = rnd() < 0.5 ? 2 : 3; while (K.length < n) K.push(pickItem(berryKeys().filter(k => !K.includes(k)), rnd));
      const s = Object.fromEntries(K.map(k => [k, 1])), oft = K.filter(k => (ITEMS[k].w || 1) > 0.5); if (!oft.length) continue;
      for (let i = n; i < APRI_N; i++) { const L = oft.filter(k => s[k] < APRI_N - n || oft.length < 2); s[pickOne(L.length ? L : oft, rnd)]++; }
      return { k: 'tasche', n: APRI_N, p: 0, s, h: {} };
    }
  }
  function apriStart(run, rnd) { const e = run.event; if (!e || e.type !== 'apri' || e.auf) return false; e.auf = apriAuftrag(rnd); run.apriDa = 1; return true; }
  function apriNimm(run) { const e = run.event; if (!e || e.type !== 'apri' || !e.auf) return false; (run.auf = run.auf || {}).t = e.auf; return true; }
  const apriOffen = a => a ? Object.fromEntries(Object.keys(a.s).map(k => [k, a.s[k] - (a.h[k] || 0)]).filter(q => q[1] > 0)) : {};
  const apriFehlt = (run, k) => (run && run.auf && apriOffen(run.auf.t)[k]) || 0;
  function apriBeere(run, k) { // eine Beere in den Auftrag. Ist er voll, gibt es die Tasche sofort (run.taNeu: das Bild dazu steht noch aus)
    if (!(apriFehlt(run, k) > 0)) return false; const a = run.auf.t; a.h[k] = (a.h[k] || 0) + 1; a.p++;
    if (a.p >= a.n) { delete run.auf.t; addBoost(run, { k: 'tasche' }); run.taNeu = 1; } return true;
  }
  function apriBaum(run) { // Beerenbaum: was der Auftrag braucht, geht gleich hinein
    const e = run.event, out = []; if (!e || !e.berries) return out; e.given = e.given || [];
    e.berries.forEach((k, i) => { if (!e.given[i] && apriBeere(run, k)) { e.given[i] = '+'; run.beerN = (run.beerN || 0) + 1; out.push(k); } }); if (out.length) delete e.swap; return out;
  }
  const apriPick = run => { const e = run.event; return !!e && !!e.pick && e.found !== 'erbe' && apriFehlt(run, e.pick) > 0; }; // gefunden oder im Pokémon-Center genommen. Geerbte Beeren hatte man schon
  function apriItem(run) { const k = run.event && run.event.pick; if (!apriPick(run) || !apriBeere(run, k)) return null; itemWeg(run, k); run.beerN = (run.beerN || 0) + 1; return k; }
  const apriMods = (run, m) => { const o = run && run.auf && run.auf.t ? apriOffen(run.auf.t) : null; return o ? { ...m, aufB: o } : m; }; // für take in arenas.js
  const shopN = run => 1 + (neutral(run, 'Nsh') ? 1 : 0) + (neutral(run, 'Ns2') ? 1 : 0); // so viele Items darf man mitnehmen
  const BIG_FROM = 50, BIG_RATE = 0.1, BIG_N = 6; // Großes Pokémon-Center (v642, Wunsch des Nutzers): ab Stufe 50 in 10 % der Fälle statt des normalen, 6 Items zur Auswahl (run.event.gross)
  function shopOffer(run, rnd) { // Pokémon-Center betreten: füllt auch Trank und Hyperheiler auf
    if (restock(run) && run.event) run.event.refill = true;
    const gross = !!run.event && run.stage >= BIG_FROM && rnd() < BIG_RATE; if (gross) run.event.gross = true;
    const keys = Object.keys(ITEMS).filter(k => !(ITEMS[k].life && run.mode === 'nuzlocke') && itemDa(run, k)), out = [];
    while (out.length < (gross ? BIG_N : 3) && keys.length) { const k = pickItem(keys, rnd); out.push(k); keys.splice(keys.indexOf(k), 1); }
    return out;
  }
  // Item kaufen: Herz = zusätzliches Leben; sonst trägt die Karte idx das Item (ersetzt ein altes)
  function buyItem(run, key, idx) {
    if (!ITEMS[key]) return false; const weg = () => { const e = run.event; if (e && e.items) { e.neu = key; e.items = e.items.filter(k => k !== key); } };
    if (ITEMS[key].life) { if (run.mode === 'nuzlocke') return false; weg(); run.extraLives = (run.extraLives || 0) + 1; return true; }
    const m = at(run, idx); if (!m) return false;
    putItem(m, key, run, run.event && run.event.found === 'erbe'); weg(); return true;
  }
  // Legendäre Begegnung (v273): ein legendäres oder mysteriöses Pokémon aus den Sets, das man noch nicht hat. Sperrstufen wie bei der Kartenwahl, Seltenheit zählt wie dort
  const LEGEND_UP = 1.5, legendLevel = stage => Math.ceil(Math.max(1, Math.ceil(stage / 10)) * LEGEND_UP); // v579: 50 % höher als Stufe durch 10, aufgerundet (Wunsch des Nutzers)
  function legendPool(run, ranked, stage = run.stage) { const ids = teamIds(run); return ranked.filter(c => !ids.has(c.id) && cardOpen(c, stage) && OR.legendOf(c.en || c.name)); }
  function legendMeet(run, ranked, rnd) {
    let L = legendPool(run, ranked); if (!L.length) return null;
    if (rnd() < earlyRate(run.stage)) { const f = legendPool(run, ranked, earlyStage(run.stage, rnd)).filter(c => !cardOpen(c, run.stage)); if (f.length) L = f; } // früher Fund wie bei der Kartenwahl
    L = mitRgb(L, ranked, c => !teamIds(run).has(c.id));
    let x = rnd() * L.reduce((a, c) => a + cardChance(c), 0), i = 0; while (i < L.length - 1 && (x -= cardChance(L[i])) >= 0) i++;
    const o = { id: L[i].id, level: Math.max(legendLevel(run.stage), newLevel(run)) + neuPlus(run), shiny: rnd() < shinyRate(run) };
    if (rnd() < animaticRate(run)) { o.ani = true; o.mv = animaticMove(L[i], rnd, run); }
    return o;
  }
  // Mitnehmen: wie eine Kartenwahl mit nur dieser Karte. Ist das Team voll, bleibt run.leg stehen, bis entschieden ist ('needRelease')
  function takeLegend(run) {
    const e = run.event; if (!e || !['legend', 'snatch', 'egg', 'jirachi', 'fossil', 'safari', 'angeln'].includes(e.type) || !e.leg || e.type === 'jirachi' && !e.wz) return null;
    if (e.type === 'fossil') { const c = FOSSIL_K.find(x => x.id === e.leg.id); if (c) run.gast = { ...(run.gast || {}), [c.id]: c }; } // Kartenwerte: Sein Set ist oft nicht gewählt
    run.event = null; run.offer = [e.leg]; run.leg = e; run.phase = 'pick';
    return applyPick(run, e.leg);
  }
  // Ei am Wegesrand (Jan, 29.12.2026): zu 15 % liegt beim Event „find“ statt eines Items ein Ei. Es liegt im Pokéball und belegt dort einen Platz (run.eier: Zahl der Siege, bei der es schlüpft)
  // und schlüpft nach 5 bis 100 gewonnenen Stufen: 90 % lila, 10 % legendär (gold), 2 Attacken, trägt ein Glücks-Ei. Nur unterste Entwicklungsformen (EV.unterste). Sperrstufen und Stärkefenster gelten dafür nicht
  const EI_RATE = 0.15, EI_MIN = 5, EI_MAX = 100, EI_GOLD = 0.1;
  // Sonst liegt dort irgendein Item aus dem Spiel, nicht nur eins zum Tragen (Jan, 01.01.2027). Anteile in % der Funde ohne Ei: Item und Sonderbonbons von Jan, der Rest von Claude. o = { P: Kartenwerte, ranked, isPika }
  // item: zum Tragen oder Beere (e.pick) · bon und bon2: 1 oder 2 Sonderbonbons (e.bon, verteilt digCandy) · stone und tm: weiter wie das Event „Stein“ und „Attacke“ (e.weg) · energy: passt zum Team (e.en) · boost: Traineritem (e.bo)
  const FUND = { item: 50, bon: 15, bon2: 5, stone: 15, tm: 5, energy: 5, boost: 5 }, FUND_BON = { bon: 1, bon2: 2 };
  function findRoll(run, rnd, o = {}) {
    const e = run.event; if (!e || e.type !== 'find' || e.pick || e.ei || e.ende) return false; if (rnd() < EI_RATE) { e.ei = true; return true; }
    if (BAS.offen(run) && rnd() < BAS.FUND) { e.type = 'basis'; e.fund = 'weg'; e.m = BAS.zufall(rnd); return true; } // Möbelstück für die Geheimbasis
    const P = o.P || {}; let x = rnd() * 100, k = 'item'; for (const q in FUND) if ((x -= FUND[q]) < 0) { k = q; break; }
    if (FUND_BON[k]) { e.bon = FUND_BON[k]; e.ende = true; return true; }
    if (k === 'stone') { e.type = 'stone'; e.weg = true; addStone(run, e.stone = stoneType(run, o.ranked || [], P, rnd)); return true; }
    if (k === 'tm' && run.team.some((m, i) => canLearn(run, i, P))) { e.type = 'attack'; e.weg = true; e.move = randomMove(rnd); return true; }
    if (k === 'energy') { const t = teamEnergy(run, rnd, P); if (t) { e.en = t; e.ende = true; giveEnergy(run, t); return true; } }
    if (k === 'boost') { const L = boostKinds(run, rnd, o.isPika).filter(b => b !== 'candy' && b !== 'tm'); if (L.length) { const b = pickOne(L, rnd); e.bo = BOOSTS[b].stufen ? { k: b, s: itemStufe(run, b) + 1 } : { k: b }; e.ende = true; addBoost(run, e.bo); return true; } }
    e.pick = pickItem(lootKeys(run), rnd); return true;
  }
  // Pokéball voll: idx macht Platz. Es geht ins Team, wenn dort etwas frei ist, sonst für immer (sein Item fragt danach nach einem neuen Träger)
  function takeEgg(run, rnd, idx) {
    const e = run.event; if (!e || !e.ei) return false; const bank = run.bank = run.bank || [];
    if (bank.length >= maxBank(run)) { if (idx == null || !bank[idx]) return false; const m = bank.splice(idx, 1)[0]; if (run.team.length < MAX_TEAM) run.team.push(m); else erben(run, m); }
    legEi(run, rnd); endEvent(run); return true;
  }
  function legEi(run, rnd) { (run.eier = run.eier || []).push((run.wins || 0) + EI_MIN + Math.floor(rnd() * (EI_MAX - EI_MIN + 1))); }
  // Ei von Glücksrad oder Glücksautomat: kommt gleich in den Pokéball. Ist er voll, wartet es (run.eiDa) und popFind fragt nach dem Event, wer Platz macht
  function winEgg(run, rnd) { if ((run.bank || []).length < maxBank(run)) { legEi(run, rnd); return true; } run.eiDa = (run.eiDa || 0) + 1; return false; }
  const eiRest = run => (run && run.eier || []).map(n => Math.max(0, n - (run.wins || 0))).sort((a, b) => a - b); // so viele Siege fehlen noch
  function eiReif(run) { const i = (run.eier || []).findIndex(n => n <= (run.wins || 0)); if (i < 0) return false; run.eier.splice(i, 1); if (!run.eier.length) delete run.eier; return true; }
  function eiSchlupf(run, ranked, rnd) {
    const ids = teamIds(run), frei = ranked.filter(c => !ids.has(c.id) && !isMew(c) && EV.unterste(c)), T = t => frei.filter(c => Math.min(5, stufe(c)) === t); // Mew kann keine zweite Attacke haben
    const L = (rnd() < EI_GOLD ? [5, 4, 3, 2, 1, 0] : [4, 5, 3, 2, 1, 0]).map(T).find(l => l.length); if (!L) return null; // Sets ohne lila oder Goldkarten: die seltensten, die es gibt
    let x = rnd() * L.reduce((a, c) => a + cardChance(c), 0), i = 0; while (i < L.length - 1 && (x -= cardChance(L[i])) >= 0) i++;
    const c = L[i], mv = animaticMove(c, rnd, run), o = { id: c.id, level: Math.max(legendLevel(run.stage), newLevel(run)) + neuPlus(run), shiny: rnd() < shinyRate(run), item: 'luckyegg' };
    if (rnd() < animaticRate(run)) { o.ani = true; o.mv = mv; } else if (mv) o.moves = [null, mv]; // mv fehlt nur bei Arceus und Henris Rechter Hand, die haben schon zwei
    return o;
  }
  // Safari-Zone (Event für Kanto, Jan, 31.12.2026): Sechs Pokémon streifen durchs hohe Gras, gefangen wird im Wurfspiel (safari.js, safari-bild.js). Eins der gefangenen darf man behalten.
  // Zuerst kommen Pokémon, die es in der Safari-Zone der ersten Generation gab, dazu ein seltenes (lila oder Goldrahmen, wenn es eins gibt). Stärke und Sperrstufen wie bei der Kartenwahl, Level wie bei der legendären Begegnung.
  // e.mons = [{ id, level, shiny, …, t: Seltenheit 0–5, st: 'da' gefangen, 'weg' geflohen }], dazu e.kugel, e.koeder, e.stein, e.zeit. e.zahn = Goldzähne gefunden, dafür gibt der Wärter ein Item
  const SAFARI_N = 4, SAFARI_ALT = 2, SAFARI_GOLD = 0.35, SAFARI = /\b(nidoran|nidorin[ao]|exeggcute|exeggutor|venonat|venomoth|paras|parasect|rhyhorn|rhydon|chansey|scyther|pinsir|tauros|kangaskhan|cubone|marowak|doduo|lickitung|tangela|dratini|dragonair|psyduck|slowpoke|goldeen|seaking|poliwag|magikarp|krabby)\b/i;
  function safariStart(run, ranked, rnd) {
    const e = run.event; if (!e || e.type !== 'safari' || e.mons) return false; const ids = teamIds(run), da = new Set(), frei = ranked.filter(c => !ids.has(c.id) && cardOpen(c, run.stage)), w = offerWindow(run.stage), art = c => B.speciesKey(c.en || c.name), L = [];
    const nimm = (l, n) => { for (; n > 0; n--) { const q = l.filter(c => !da.has(art(c))); if (!q.length) return; const [c] = pickIn(q, w.lo, w.hi, 1, rnd, null, false, null, run.stage); if (!c) return; da.add(art(c)); L.push(c); } }, tier = c => Math.min(5, rarTier(c.rarEn || c.rar));
    const top = [t => t >= 4, t => t === 3, t => t === 2].map(f => frei.filter(c => f(tier(c)))).find(l => l.length); if (top) nimm(top, 1); const rar = L.splice(0, 1);
    nimm(frei.filter(c => SAFARI.test(nameOf(c))), SAFARI_ALT); nimm(frei, SAFARI_N - rar.length - L.length); if (L.length + rar.length < 3) return false;
    const M = mix(L, rnd); M.splice(Math.min(M.length, 2 + Math.floor(rnd() * 2)), 0, ...rar); // das seltene kommt als drittes oder viertes, solange noch Kugeln da sind
    e.mons = M.map(c => { const o = { id: c.id, level: Math.max(legendLevel(run.stage), pickLevel(run)), shiny: rnd() < shinyRate(run), t: tier(c) }; if (rnd() < animaticRate(run)) { o.ani = true; o.mv = animaticMove(c, rnd, run); } return o; });
    Object.assign(e, { kugel: SF.KUGEL, koeder: SF.KOEDER, stein: SF.STEIN, zeit: SF.ZEIT, gold: rnd() < SAFARI_GOLD }); return true;
  }
  // Stand des Wurfspiels übernehmen, damit nach einem Neuladen nichts von vorn beginnt. ende: Spiel vorbei
  function safariStand(run, sp, ende) {
    const e = run.event; if (!e || e.type !== 'safari' || !e.mons || e.ende) return false; for (const k of ['kugel', 'koeder', 'stein', 'zeit']) e[k] = sp[k];
    sp.M.forEach((m, i) => { if (m.st === 'gefangen' || m.fest) e.mons[i].st = 'da'; else if (['weg', 'flucht'].includes(m.st)) e.mons[i].st = 'weg'; });
    if (sp.zahn && sp.zahn.hat && !e.zahn) { e.zahn = true; e.gold = false; (run.finds = run.finds || []).push({ k: pickItem(lootKeys(), Math.random), von: 'safari' }); }
    if (ende) { e.ende = true; const da = safariDa(e); if (da.length) safariWahl(run, da[0]); } return true;
  }
  const safariDa = e => (e.mons || []).map((m, i) => i).filter(i => e.mons[i].st === 'da').sort((a, b) => e.mons[b].t - e.mons[a].t || a - b); // gefangene, das seltenste zuerst
  function safariWahl(run, i) { const e = run.event, m = e && e.type === 'safari' && e.ende && e.mons[i]; if (!m || m.st !== 'da') return false; const { t, st, ...leg } = m; e.wahl = i; e.leg = leg; return true; }
  function backLegend(run) { if (!run.leg) return false; run.event = run.leg; delete run.leg; run.offer = null; run.phase = 'event'; return true; } // doch nicht: zurück zur Begegnung
  // Beerenbaum (v273): 3 verschiedene Beeren (Gewichte wie im Pokémon-Center), je Pokémon eine. Sie kommen auf den Beerenplatz, das Item bleibt
  const BERRY_N = 3;
  const berryN = run => neutral(run, 'Nbb') ? 5 : BERRY_N;
  function berryTree(rnd, n = BERRY_N) { const ks = Object.keys(ITEMS).filter(k => ITEMS[k].berry), out = []; while (out.length < n && ks.length) { const k = pickItem(ks, rnd); out.push(k); ks.splice(ks.indexOf(k), 1); } return out; }
  const berryFree = (run, idx) => { const m = at(run, idx), e = run.event; return !!m && !!e && !(e.given || []).includes(m.id); };
  function giveBerry(run, i, idx) {
    const e = run.event, m = at(run, idx); if (!e || e.type !== 'berries' || !e.berries || !e.berries[i] || (e.given = e.given || [])[i] || !berryFree(run, idx)) return false;
    putItem(m, e.berries[i], run); e.given[i] = m.id; return true;
  }
  const berriesDone = run => { const e = run.event; return e.berries.every((k, i) => (e.given || [])[i]) || [...run.team, ...(run.bank || [])].every(m => (e.given || []).includes(m.id)) && !(tascheFrei(run) > 0); }; // alle verteilt oder jedes Pokémon hat eine und die Beerentasche ist voll
  const teamIds = run => new Set([...run.team, ...(run.bank || []), ...careMembers(run)].flatMap(m => [...gleicheIds(m.id), ...LG.teile(m.id)])); // Team, Bank und Pension; die Hälften einer fertigen LEGENDE und andere Drucke derselben Karte hat man auch schon

  // ---- Gleiche Karte in anderer Seltenheit (Wunsch des Nutzers, 29.12.2026) ----
  // Gleicher Name, gleiche KP und gleiche Attacken = dieselbe Karte, egal aus welchem Set. Sie steigt auf, statt doppelt im Team zu sein.
  // Die höhere Rahmenfarbe ersetzt die niedrigere, auch Gold die lila Karte. Bei gleicher Farbe (auch Gold und Super Art Rare) oder niedrigerer bleibt die alte und steigt ein Level auf. Beim Ersetzen („Upgrade“) bleibt das Level, wie es ist.
  // KENN: Karten-ID → Merkmale (feste Angaben der Karte, kein Spielstand), gefüllt von markEvo bei jedem Kartenpool
  const KENN = new Map(), GRUPPE = new Map();
  function kenne(c) {
    const alt = KENN.get(c.id), rar = c.rarEn || c.rar || ''; if (alt && alt.ak === c.ak && alt.rar === rar && alt.s === (c.stars || 0) && alt.hp === c.hp && alt.en === c.en) return;
    const n = String(c.en || '').toLowerCase().replace(/’/g, "'").replace(/[\s-]+/g, ' ').trim(), einzeln = !n || B.isRgbMew(c) || LG.hälfte(c.id) || LG.ist(c.id) || /v union$/.test(n); // Teile einer größeren Karte sind verschieden, die drei RGB-Mews auch (Jan, 02.01.2027)
    const g = einzeln ? '' : [n, c.hp, c.atkEn || c.atk || '', c.dmg || 0].join('|');
    if (alt && alt.g && alt.g !== g) GRUPPE.get(alt.g).delete(c.id);
    if (g) { if (!GRUPPE.has(g)) GRUPPE.set(g, new Set()); GRUPPE.get(g).add(c.id); }
    KENN.set(c.id, { g, ak: c.ak, rar, s: c.stars || 0, hp: c.hp, en: c.en, t: stufe(c), c });
  }
  const stufe = c => Math.max(rarTier(c.rarEn || c.rar), (c.stars || 0) > 0 ? 4 : 0); // Rahmenstufe, Art Rares zählen immer als Lila
  function gleicheKarte(a, b) {
    if (LG.gleich(a, b)) return true;
    const A = KENN.get(a), Z = KENN.get(b); if (!A || !Z || !A.g || A.g !== Z.g) return false;
    return A.ak != null && Z.ak != null ? A.ak === Z.ak : !/\|\|0$/.test(A.g); // ältere Kartendaten kennen nur die stärkste Attacke; ganz ohne Attacke lieber nicht gleichsetzen
  }
  const gleicheIds = id => { const k = KENN.get(id), L = k && k.g ? [...GRUPPE.get(k.g)].filter(x => gleicheKarte(id, x)) : []; return L.includes(id) ? L : [id, ...L]; };
  // Entwicklungen gibt es nur im gleichen Set (Wunsch des Nutzers, 29.12.2026). Eine Karte gehört dabei zu jedem Set, in dem es dieselbe Karte gibt (Name, KP und Attacken):
  // So entwickeln sich Karten der Trainer-Galerie zu denen des Sets, aus dem sie stammen, aber nicht, wenn ihre Attacken andere sind
  const setVon = id => { const i = id.lastIndexOf('-'), s = i < 0 ? '' : id.slice(0, i), g = /^(TG|GG)\d/i.exec(id.slice(i + 1)); return g && !s.endsWith(g[1].toLowerCase()) ? s + g[1].toLowerCase() : s; };
  const setsVon = (id, P) => new Set(gleicheIds(id).filter(x => x === id || P[x]).map(setVon)); // P: Karten des Runs, nur die Sets der Session zählen
  const gleichesSet = (a, b, P) => { const S = setsVon(a, P); return [...setsVon(b, P)].some(x => S.has(x)); };
  // Ersetzt die neue Karte die alte? Nie den festen Starter eines Trainers (Karpador des Anglers, Flemmli ★)
  function ersetzt(run, m, id) {
    const A = KENN.get(m.id), Z = KENN.get(id), T = trainerOf(run); if (!A || !Z || m.id === id || m.noEvolve || (T && T.fixed && T.fixed.card.id === m.id)) return false;
    return Z.t > A.t;
  }
  // Rahmen und Bonus einer früheren Entwicklungsstufe: m.rv = { r: Seltenheit, s: Sterne, f: Ist das Bild der jetzigen Karte ein Full Art? }
  const rarV = m => m && m.rv ? { rarEn: m.rv.r, stars: m.rv.s, fullArt: !!m.rv.f } : {};
  const mitRar = (c, m) => c && m && m.rv ? { ...c, ...rarV(m) } : c;
  // Karte eines Pokémon wechseln (Entwicklung oder seltenere Version). Eine wartende Attacke geht mit
  function neueKarte(run, m, id) { const alt = m.id; m.id = id; for (const q of run.learnQ || []) if (q.id === alt) q.id = id; return alt; } // zählt nicht als Entwicklung, das macht evoN
  // Entwicklung: Ab Lila bleiben Rahmen und Bonus, wenn die neue Karte weniger selten ist. ex, V und GX zählen immer mit ihren eigenen Werten, auch wenn sie schwächer sind
  function erbeRar(m, alt, neu) {
    const a = mitRar(alt, m), t = stufe(a), n = stufe(neu);
    if (t >= 4 && n < t && !isExV(neu)) m.rv = { r: a.rarEn || a.rar || '', s: a.stars || 0, f: n >= 4 }; else delete m.rv;
  }
  function aufwerten(run, m, id) { // dieselbe Karte in seltener: Level, Attacken und Items bleiben
    const Z = KENN.get(id), c0 = KENN.get(m.id).c, i = (m.moves || [null]).indexOf(null), eigen = i >= 0 && !isMew(c0) && !B.isArceus(c0) && !festMove(run, c0) ? ownMove(run, c0) : null, alt = neueKarte(run, m, id);
    if (m.rv && B.rarMul({ rarEn: m.rv.r, stars: m.rv.s }) <= B.rarMul({ rarEn: Z.rar, stars: Z.s })) delete m.rv; else if (m.rv) m.rv.f = Z.t >= 4; // ein stärkerer geerbter Bonus bleibt
    run.atk = run.atk || {}; if (run.atk[alt] != null) run.atk[id] = run.atk[alt];
    if (eigen) { // die eigene Attacke hängt an der Karten-ID: dieselbe behalten, wenn nötig als feste
      const p = [0, 1].find(q => mvName(B.onlyMove(B.pairOf(Z.c, B.kindOf(Z.c)), q)) === mvName(eigen));
      if (p != null) run.atk[id] = p; else { m.moves = [...(m.moves || [null])]; m.moves[i] = { ...eigen }; }
    }
    if (run.st && run.st[alt] && !run.st[id]) { run.st[id] = run.st[alt]; delete run.st[alt]; } // Zählung für den MVP
  }
  // Bank: 3 Plätze, je Traineritem Pokéball einer mehr
  const bankPlatz = run => MAX_BANK + (run && run.boosts || []).filter(b => b.k === 'ball').length; // alle Plätze im Pokéball
  const maxBank = run => bankPlatz(run) - (run && run.eier || []).length; // Plätze für Pokémon: jedes Ei belegt einen
  // Karten auf der Bank ruhen (kämpfen nicht, behalten Level, Item, Attacken); im Team bleibt immer mindestens 1
  function toBank(run, idx) {
    run.bank = run.bank || [];
    if (!run.team[idx] || run.team.length <= 1 || run.bank.length >= maxBank(run)) return false;
    run.bank.push(run.team.splice(idx, 1)[0]); return true;
  }
  function fromBank(run, bidx, swapIdx) {
    const b = (run.bank || [])[bidx]; if (!b) return false;
    if (run.team.length < MAX_TEAM) { run.team.push(run.bank.splice(bidx, 1)[0]); return true; }
    if (swapIdx == null || !run.team[swapIdx]) return false;
    const pl = run.team[swapIdx].pl; delete run.team[swapIdx].pl; if (pl == null) delete b.pl; else b.pl = pl; // Platz in der Formation geht an die neue Karte
    run.bank[bidx] = run.team[swapIdx]; run.team[swapIdx] = b; return true;
  }
  // Entlassen (Wunsch des Nutzers, 30.12.2026): Pokémon aus Team (0, 1, …) oder Pokéball (−1, −2, …) für immer abgeben. Nur zwischen den Entscheidungen, weil offene Events sich Plätze im Team merken; im Team bleibt mindestens 1
  const freiJetzt = run => ['fight', 'pick'].includes(run.phase) && !run.live && !run.event && !run.start && !run.leg && !(run.learnQ || []).length && !(run.auf && (run.auf.lohn || run.auf.wahl));
  const canRelease = (run, idx) => freiJetzt(run) && !!at(run, idx) && (idx < 0 || run.team.length > 1);
  function release(run, idx) {
    if (!canRelease(run, idx)) return null;
    const m = idx < 0 ? run.bank.splice(-1 - idx, 1)[0] : run.team.splice(idx, 1)[0], g = duel(run);
    if (g && g.pick) g.pick = g.pick.filter(id => id !== m.id);
    erben(run, m); if (run.phase === 'fight' && (run.erbe || []).length && popFind(run)) run.phase = 'event'; // bei der Kartenwahl kommt die Frage nach den Items erst danach (nextPhase)
    return m;
  }
  // Händler: zufällige eigene Karte gegen eine ähnlich starke (Rang ±0,08, sonst die nächste), seltene seltener wie bei der Kartenwahl, gleiches Level (dazu neuPlus)
  function trader(run, ranked, rnd) {
    const give = Math.floor(rnd() * run.team.length), x = ranked.find(c => c.id === run.team[give].id), r0 = x ? x.rank : 0.5, ids = teamIds(run);
    const cand = ranked.filter(c => !ids.has(c.id));
    let near = cand.filter(c => Math.abs(c.rank - r0) <= TRADE_SPAN + 1e-9);
    if (!near.length) near = cand.slice().sort((a, b) => Math.abs(a.rank - r0) - Math.abs(b.rank - r0)).slice(0, 1);
    if (!near.length) return null;
    near = mitRgb(near, ranked, c => !ids.has(c.id) && Math.abs(c.rank - r0) <= TRADE_SPAN + 1e-9);
    return { give, get: pickSelten(near, rnd, run).id, level: run.team[give].level + neuPlus(run) };
  }
  function acceptTrade(run, t) { if (t && run.team[t.give]) erben(run, run.team[t.give]), run.team[t.give] = neuDabei(run, member(t.get, t.level, false)); }
  // Wundertausch: eigene Karte gegen eine zufällige aus dem ganzen Pool, seltene seltener wie bei der Kartenwahl, gleiches Level (dazu neuPlus)
  function wonder(run, idx, ranked, rnd) {
    const old = at(run, idx); if (!old) return null; const ids = teamIds(run);
    const cand = ranked.filter(c => !ids.has(c.id)); if (!cand.length) return null;
    const c = pickSelten(mitRgb(cand, ranked, x => !ids.has(x.id)), rnd, run), sh = rnd() < shinyRate(run), ani = rnd() < animaticRate(run);
    if (run.event && run.event.type === 'wonder') erben(run, old); // am Automaten geht das Item mit
    setAt(run, idx, neuDabei(run, member(c.id, old.level + neuPlus(run), sh, ani, ani ? animaticMove(c, rnd, run) : null), rnd));
    return at(run, idx);
  }
  // Flunschliks Rache: ein zufälliges Pokémon aus dem Team ist weg (Pokéball bleibt verschont)
  function flunschlik(run, rnd) {
    if (!run.team.length) return null;
    return run.team.splice(Math.floor(rnd() * run.team.length), 1)[0];
  }
  function addStone(run, type) { run.bag[type] = (run.bag[type] || 0) + 1; }
  // Stein-Typ: zu 75 % einer, der gerade ein eigenes Pokémon (Team oder Pokéball) entwickeln kann, sonst einer der übrigen.
  // Passt keiner, zufällig aus den Typen, die im Pool vorkommen
  const STONE_FIT = 0.75;
  function stoneFits(run, poolMap) {
    const idx = [...run.team.map((m, j) => j), ...(run.bank || []).map((m, i) => -1 - i)];
    return [...new Set(idx.filter(j => stoneTargets(run, j, poolMap).length).map(j => poolMap[at(run, j).id].type))].filter(t => STONES[t]);
  }
  function stoneType(run, ranked, poolMap, rnd) {
    let all = [...new Set(ranked.map(c => c.type))].filter(t => STONES[t]); if (!all.length) all = Object.keys(STONES);
    const fit = stoneFits(run, poolMap), rest = all.filter(t => !fit.includes(t));
    if (!fit.length) return pickOne(all, rnd);
    return pickOne(rnd() < STONE_FIT || !rest.length ? fit : rest, rnd);
  }
  // Nächste Entwicklungsstufe im Pool nach den echten Reihen (evo.js), in jeder Seltenheit, auch ex und V (Wunsch des Nutzers, 29.12.2026)
  // noPool: mitgebrachte Karten eines Rivalen, Champions oder Geists, daraus nur normale
  function stoneTargets(run, idx, poolMap) {
    const m = at(run, idx), c = m && poolMap[m.id]; if (!c || m.noEvolve || (run.trainer === 'flo' && isMunchlax(c)) || !c.en) return []; // Flos Mampfaxo entwickelt sich nur durch Beeren
    const ids = teamIds(run);
    return Object.values(poolMap).filter(t => t && !t.skip && !(t.noPool && !NORMAL_RAR.has(t.rarEn)) && EV.zu(c, t) && !ids.has(t.id) && gleichesSet(c.id, t.id, poolMap)).map(t => t.id);
  }
  // Von welchem eigenen Pokémon (Team oder Pokéball) ist diese Karte die nächste Entwicklung? Gleiche Regel wie beim Stein. In der Kartenauswahl steht dann „Entwicklung“, und beim Nehmen entwickelt es sich ohne Stein (Wunsch des Nutzers, 29.12.2026)
  // Passen mehrere, das mit dem höchsten Level. Nicht bei der Startwahl und nicht bei legendären Begegnungen, die kommen immer neu dazu
  function entwicklungVon(run, id, poolMap) {
    const t = poolMap && poolMap[id]; if (!t || run.start || run.leg || (run.event && run.event.leg)) return null;
    return [...run.team, ...(run.bank || [])].filter((m, i) => { const c = poolMap[m.id]; return c && EV.zu(c, t) && stoneTargets(run, i < run.team.length ? i : run.team.length - 1 - i, poolMap).includes(id); }).sort((a, b) => b.level - a.level)[0] || null;
  }
  // Welches eigene Pokémon (Team, Pokéball oder Pension) ist eine spätere Stufe dieser Karte? Die Vorstufe gibt ihm beim Nehmen ein Level, statt neu dazuzukommen (Wunsch des Nutzers, 30.12.2026)
  // Nur im gleichen Set wie bei Entwicklungen. Passen mehrere, das mit dem höchsten Level. Kann die Karte selbst ein Pokémon entwickeln, geht das vor
  function vorstufeVon(run, id, poolMap) {
    const t = poolMap && poolMap[id]; if (!t || run.start || run.leg || (run.event && run.event.leg)) return null;
    return [...run.team, ...(run.bank || []), ...careMembers(run)].filter(m => { const c = poolMap[m.id]; return c && EV.vorstufe(t, c) && gleichesSet(id, m.id, poolMap); }).sort((a, b) => b.level - a.level)[0] || null;
  }
  // Zu welcher davon? Seltene Karten sind auch hier so selten wie bei der Kartenwahl
  function stonePick(run, idx, poolMap, rnd) {
    const L = stoneTargets(run, idx, poolMap).map(id => poolMap[id]); if (!L.length) return null;
    let x = rnd() * L.reduce((a, c) => a + cardChance(c), 0), i = 0; while (i < L.length - 1 && (x -= cardChance(L[i])) >= 0) i++;
    return L[i].id;
  }
  // Evolith: Karten im Pool, die sich noch entwickeln können (gleiche Regel wie beim Stein). Merkt sich dabei auch, welche Karten dieselben sind
  function markEvo(poolMap) {
    const L = Object.values(poolMap).filter(c => c && !c.skip && c.id), jeSet = new Map(); for (const c of L) kenne(c);
    const sets = new Map(L.map(c => [c, setsVon(c.id, poolMap)]));
    for (const c of L) if (!(c.noPool && !NORMAL_RAR.has(c.rarEn))) for (const s of sets.get(c)) { if (!jeSet.has(s)) jeSet.set(s, []); jeSet.get(s).push(c); }
    for (const [s, l] of jeSet) jeSet.set(s, EV.pruefer(l));
    for (const c of L) if ([...sets.get(c)].some(s => jeSet.has(s) && jeSet.get(s)(c))) c.canEvo = true;
    return poolMap;
  }
  const HEIKO_UP = 3; // Heiko: so viele Level gibt jede Entwicklung dazu
  function entwickle(run, m, id, poolMap) { erbeRar(m, poolMap[m.id], poolMap[id]); neueKarte(run, m, id); run.evoN = (run.evoN || 0) + 1; /* für Aufträge */ if (run.trainer === 'heiko') m.level += HEIKO_UP; }
  function useStone(run, type, idx, targetId, poolMap) {
    const m = at(run, idx), c = m && poolMap[m.id];
    if (!run.bag[type] || !c || c.type !== type || !stoneTargets(run, idx, poolMap).includes(targetId)) return false;
    entwickle(run, m, targetId, poolMap); run.bag[type]--; if (!run.bag[type]) delete run.bag[type];
    return true;
  }
  function randomMove(rnd) { const k = pickOne(ATK_KEYS, rnd), tier = 1 + Math.floor(rnd() * 5); return { k, tier, v: B.pickV(k, tier, rnd()) }; } // v: Variante (10 Angriffe je Typ)
  // Höchstens 2 Attacken; bei 2 vorhandenen ersetzt die neue die gewählte (replaceIdx)
  const isMew = c => /^mew(\s|$)/i.test(String(c?.en || '').trim());
  const fixedMoves = (c, run) => isMew(c) || B.isArceus(c) || hasSecond(run, c); // Henri: siehe hasSecond
  // Zweite Attacke vom Trainer festgelegt (Henri: Rechte Hand)? Erst, wenn es die Attacke gibt
  function hasSecond(run, c) { const n = run && c && trainerMods(run, c, 0).second; return !!(n && B.moveNamed(n)); }
  // lernen nichts: Mew nutzt immer zufällige Attacken, Arceus hat als zweite immer Urteilskraft
  // move: Wer die Attacke schon hat, kann sie nicht noch einmal lernen (Vorgabe des Nutzers: nie zweimal dieselbe Attacke)
  function canLearn(run, idx, poolMap, move) { const m = at(run, idx); return !!m && !(poolMap && fixedMoves(poolMap[m.id], run)) && !(move && poolMap && knows(run, m, poolMap[m.id], move)); }
  const mvName = x => { const d = x && B.atk(x.k, x.tier, x.v); return d ? d.n : ''; };
  // Eigene Attacke vom Trainer festgelegt (Flos Relaxo)? Sie bleibt immer auf dem ersten Platz und kann nicht verlernt werden
  const festMove = (run, c) => { const n = run && c && trainerMods(run, c, 0).ownMv; return n ? B.moveNamed(n) : null; };
  const ownMove = (run, c, flip) => { const f = festMove(run, c); if (f) return f; const p = atkPick(run, c.id); return B.onlyMove(B.pairOf(c, B.kindOf(c)), flip ? 1 - p : p); };
  // Namen der Attacken einer Karte. null im Spielstand = eigene Attacke, sie hängt nur an der Karte und dem Los in run.atk
  // Was m gerade wirklich kann: Zeitenlärm und Raumschlag erst ab Level 17, davor eine andere Attacke (B.vorher)
  const jetzt = (run, m, c, x) => { const y = x || ownMove(run, c); return B.zuFrueh(y, m.level) ? B.vorher(c, y.k, m.moves) : y; };
  const moveNames = (run, m, c) => { const L = m.moves && m.moves.length ? m.moves : [null], s = trainerMods(run, c, 0).second; return (s ? [L[0] || null, B.moveNamed(s)] : L).map(x => mvName(jetzt(run, m, c, x))); };
  const knows = (run, m, c, move) => !!c && moveNames(run, m, c).includes(mvName(move));
  // Nach einer Entwicklung ist die eigene Attacke die der neuen Karte und kann eine sein, die das Pokémon schon gelernt hat. Dann nimmt es seine andere passende eigene Attacke,
  // hilft das nicht, wird die gelernte durch eine neue passende ersetzt. Gibt [{ id, alt, neu }] zurück. Läuft bei jedem Zeichnen zwischen den Kämpfen und heilt so auch alte Spielstände
  function uniqMoves(run, poolMap, rnd = Math.random) {
    const out = [];
    for (const m of [...(run.team || []), ...(run.bank || [])]) {
      const c = poolMap[m.id]; if (!c || isMew(c) || B.isArceus(c)) continue;
      const fest = festMove(run, c);
      if (fest && m.moves && m.moves[0]) { // hatte die eigene Attacke verlernt (als Mampfaxo oder in einem älteren Spielstand)
        const [a, b] = m.moves, nb = m.moves.length < 2 || !b || mvName(b) === mvName(fest) ? a : b; m.moves = [null, nb];
        if (nb !== a) out.push({ id: m.id, alt: mvName(a), neu: mvName(fest), fest: true });
      }
      const q = (run.learnQ || []).findIndex(x => x.id === m.id); if (q >= 0 && knows(run, m, c, run.learnQ[q].move)) run.learnQ.splice(q, 1); // wollte lernen, was sie jetzt schon kann
      const second = !!trainerMods(run, c, 0).second; if (!second && (m.moves || []).length < 2) continue;
      const N = moveNames(run, m, c); if (N[0] !== N[1]) continue;
      const i = m.moves[0] ? 1 : 0; let neu = '';
      if (!m.moves[i] && !c.type2 && mvName(ownMove(run, c, true)) !== N[0]) { run.atk[c.id] = 1 - run.atk[c.id]; neu = mvName(ownMove(run, c)); }
      else if (!second) { const mv = animaticMove(c, rnd, run, [m.moves[1] || m.moves[0]]); if (mv) m.moves[1] = mv; else m.moves.pop(); neu = mvName(mv); }
      else continue;
      out.push({ id: m.id, alt: N[0], neu });
    }
    return out;
  }
  function learn(run, idx, move, replaceIdx, poolMap) {
    const m = at(run, idx); if (!m || !canLearn(run, idx, poolMap, move)) return false;
    m.moves = m.moves && m.moves.length ? m.moves : [null];
    if (m.moves.length < 2) { m.moves.push(move); return true; }
    if (replaceIdx !== 0 && replaceIdx !== 1 || (replaceIdx === 0 && poolMap && festMove(run, poolMap[m.id]))) return false;
    m.moves[replaceIdx] = move; return true;
  }

  // Attacken lernen: ab Level 5 hat jedes Level-up 5 % Chance, dass die Karte eine neue Attacke ihres Typs lernen will
  // (Stufe mindestens wie die eigene, mind. 2; nie eine, die sie schon kann). Mew lernt nichts. Wartet in run.learnQ, bis der Spieler entscheidet.
  const LEARN_FROM = 5, LEARN_CHANCE = 0.05;
  const sameMove = (a, b) => !!a && !!b && a.k === b.k && a.tier === b.tier && (a.v || 0) === (b.v || 0);
  const learnMove = (c, m, rnd, run) => animaticMove(c, rnd, run, [...(m.moves || []), jetzt(run, m, c, null)]);
  // before: Map id -> Level vor der Aktion. Würfelt für jedes gewonnene Level ab LEARN_FROM.
  function rollLearn(run, before, poolMap, rnd) {
    let n = 0; run.learnQ = run.learnQ || [];
    for (const m of [...run.team, ...(run.bank || [])]) {
      const old = before.get(m.id); if (old == null || m.level <= old) continue;
      const c = poolMap && poolMap[m.id]; if (!c || fixedMoves(c, run)) continue;
      const eigen = ownMove(run, c); // Dialga und Palkia erreichen Level 17 und haben ihren Platz für die eigene Attacke schon anders belegt: Zeitenlärm oder Raumschlag anbieten
      if (B.zuFrueh(eigen, old) && !B.zuFrueh(eigen, m.level) && !knows(run, m, c, eigen)) { run.learnQ.push({ id: m.id, move: { k: eigen.k, tier: eigen.tier, v: eigen.v }, level: B.AB_LEVEL[eigen.v] }); n++; }
      for (let lv = old + 1; lv <= m.level; lv++) {
        if (lv < LEARN_FROM || run.learnQ.some(q => q.id === m.id) || rnd() >= LEARN_CHANCE) continue;
        const mv = learnMove(c, m, rnd, run); if (mv) { run.learnQ.push({ id: m.id, move: mv, level: lv }); n++; }
      }
    }
    return n;
  }
  const levelsOf = run => new Map([...(run.team || []), ...(run.bank || []), ...careMembers(run)].map(m => [m.id, m.level])); // Pension mit: kommt sie zurück, zählen ihre Level fürs Attacken-Lernen
  // Antwort auf die erste wartende Attacke: replaceIdx null = dazulernen (nur bei 1 Attacke), 0/1 = ersetzen, -1 = ablehnen
  function answerLearn(run, replaceIdx, poolMap) {
    const q = (run.learnQ || [])[0]; if (!q || (replaceIdx === 0 && poolMap && festMove(run, poolMap[q.id]))) return false;
    const m = [...run.team, ...(run.bank || [])].find(x => x.id === q.id);
    run.learnQ.shift();
    if (!m || replaceIdx === -1) return false;
    m.moves = m.moves && m.moves.length ? m.moves : [null];
    if (m.moves.length < 2) m.moves.push(q.move); else if (replaceIdx === 0 || replaceIdx === 1) m.moves[replaceIdx] = q.move; else { run.learnQ.unshift(q); return false; }
    return true;
  }

  // ---- LEGENDE: zwei Hälften verschmelzen zu einer Karte (Wunsch des Nutzers) ----
  // Nur zwischen den Kämpfen und nicht mitten in einem Event. Karten in der Pension warten, bis sie zurück sind. adr(Kennung): Adresse des fertigen Bilds
  const fusePair = run => LG.paar([...run.team, ...(run.bank || [])].map(m => m.id));
  function fuse(run, P, rnd, adr) {
    if (run.fusion || run.live || run.start || run.phase === 'over' || run.phase === 'boost' || (run.event && run.event.seen)) return null;
    const pr = fusePair(run); if (!pr || !P[pr[0]] || !P[pr[1]]) return null;
    const c = LG.karte(P[pr[0]], P[pr[1]], adr ? adr(pr[0] + 'L') : P[pr[0]].img), L = pr.map(id => { const i = idxOf(run, id); return { id, i, m: at(run, i) }; });
    // Das stärkere Pokémon gibt Level, Attacken, Item und Kampfstil vor. Glücksautomat-Werte beider zählen zusammen, schillernd und Animatic bleiben, wenn es eine Hälfte war
    L.sort((x, y) => y.m.level - x.m.level || (y.m.kp || 0) - (x.m.kp || 0)); const [a, b] = L, id = c.id, m = { ...a.m, id, level: Math.max(a.m.level, b.m.level), shiny: !!(a.m.shiny || b.m.shiny), kos: (a.m.kos || 0) + (b.m.kos || 0) };
    if (a.m.animatic || b.m.animatic) m.animatic = true;
    for (const k of ['hpUp', 'dmgUp']) if (b.m[k]) m[k] = (m[k] || 0) + b.m[k]; if (b.m.schutz) m.schutz = true;
    const rest = []; for (const k of ['item', 'berry', 'berry2']) if (b.m[k]) { if (heldAt(run, m, b.m[k])) rest.push(b.m[k]); else putItem(m, b.m[k], run, true); } // beide tragen etwas: das zweite kommt als Item-Fund zurück
    run.atk = run.atk || {}; run.atk[id] = atkPick(run, a.id, rnd);
    // Attacken: die eigene bleibt, dazu kommt eine vom zweiten Typ. Ist kein Platz mehr, fragt das Spiel, welche weicht. Gelerntes der anderen Hälfte geht nicht verloren, sondern wird genauso angeboten
    const h2 = B.halb(c, 1), k2 = B.kindOf(h2), eigen = B.onlyMove(B.pairOf(h2, k2), rnd() < 0.5 ? 0 : 1), neu2 = { k: k2, tier: eigen.tier, v: eigen.v }, frage = [];
    const ha = P[a.id], ka = B.kindOf(ha); m.moves = (a.m.moves && a.m.moves.length ? a.m.moves : [null]).map(x => { const y = x || B.onlyMove(B.pairOf(ha, ka), atkPick(run, a.id, rnd)); return x ? { ...x } : { k: ka, tier: y.tier, v: y.v }; }); // die eigene Attacke fest eintragen, sonst würde sie für die neue Karte neu bestimmt
    const kann = x => m.moves.some(y => sameMove(x, y)), von = (b.m.moves || []).filter(x => x && !kann(x)), zwei = m.moves.some(x => x && x.k === k2) ? null : von.find(x => x.k === k2) || neu2;
    for (const x of [zwei, ...von.filter(x => x !== zwei)]) if (x && !kann(x)) { if (m.moves.length < 2) m.moves.push(x); else frage.push(x); }
    // Platz: im Team, sobald eine Hälfte dort ist
    const ziel = a.i >= 0 ? a : b.i >= 0 ? b : a, weg = ziel === a ? b : a; setAt(run, ziel.i, m); dropAt(run, weg.i);
    run.gast = { ...(run.gast || {}), [id]: c }; // Kartenwerte: steht in keinem Set
    const um = x => pr.includes(x) ? id : x; run.learnQ = (run.learnQ || []).map(q => ({ ...q, id: um(q.id) })).filter((q, i, Q) => Q.findIndex(z => z.id === q.id && sameMove(z.move, q.move)) === i);
    for (const x of frage) run.learnQ.push({ id, move: x, level: m.level });
    if (rest.length) run.finds = [...(run.finds || []), ...rest.map(k => ({ k, von: 'legende' }))];
    for (const g of [run.gym, run.rival, run.rocket, run.geist, run.beg]) if (g) { if (g.pick) g.pick = [...new Set(g.pick.map(um))]; if (g.loot && g.loot.id) g.loot.id = um(g.loot.id); }
    if (run.st) { // Zählung für den MVP der Ruhmeshalle
      const S = pr.map(x => run.st[x]).filter(Boolean); if (S.length) { const g = f => S.reduce((n, q) => n + (q[f] || 0), 0); run.st[id] = { ...S[0], n: c.name, img: c.img, d: g('d'), b: Math.max(...S.map(q => q.b || 0)), k: g('k'), lv: m.level }; for (const x of pr) delete run.st[x]; }
    }
    return run.fusion = { id, item: rest.length ? rest : undefined };
  }
  function fuseOk(run) { if (!run.fusion) return false; delete run.fusion; if (run.phase === 'fight' && !duel(run) && popFind(run)) run.phase = 'event'; return true; }

  // Traineritems, intern boost (nach Arenaleiter- und Elite-Siegen, 2 zur Wahl)
  const BOOSTS = {
    energy: { n: 'Energie', d: 'Schaltet einen Skill im Skilltree frei.' },
    candy: { n: '3 Sonderbonbons', d: 'Sofort 3 Level, je eins für 3 verschiedene Pokémon.' },
    pika: { n: 'Kugelblitz', d: 'Alle deine Pikachu haben 25 % weniger Abklingzeit.', once: true },
    tm: { n: 'TM', d: 'Eine Karte lernt diese Attacke.' },
    toxin: { n: 'Toxinrezept', d: 'Dein Gift macht 50 % mehr Schaden. Mehrere Rezepte addieren sich.' },
    share: { n: 'EP-Teiler', d: 'Nach jedem Kampf bekommt dein Pokémon mit dem niedrigsten Level 1 EP. Ab Stufe 100 sind es 2, ab Stufe 200 sind es 3 und so weiter.', once: true },
    potion: { n: 'Trank', d: 'Heilt einmal ein Pokémon, das unter 25 % KP fällt. Das Pokémon-Center füllt auf.', stufen: 5, alt: 3 },
    cure: { n: 'Hyperheiler', d: 'Befreit im Kampf alle 3 s eins deiner Pokémon von allen Zuständen. Das Pokémon-Center füllt auf.', stufen: 5, alt: 5 },
    ball: { n: 'Pokéball', d: 'Du hast 1 Platz mehr im Pokéball. Du kannst bis zu 3 sammeln, sie addieren sich.', max: 3 },
    radar: { n: 'Itemradar', d: 'Du findest öfter Items am Wegesrand.', once: true },
    power: { n: 'Premium Power Pro', d: 'Alle deine Pokémon laufen 10 % schneller. Du kannst bis zu 3 sammeln, sie addieren sich.', max: 3 },
    rball: { n: 'Team Rockets Superball', d: 'Chance nach jedem Sieg gegen einen Trainer, eins seiner Pokémon mitzunehmen. Welches, entscheidet der Zufall.', once: true },
    helm: { n: 'Glückshelm', d: 'Beim Glücksautomaten und am Glücksrad hast du mehr Glück.', once: true },
    rainbow: { n: 'Regenbogenorden', d: 'Alle deine Pokémon haben 2 % weniger Abklingzeit für jeden verschiedenen Typ in deinem Team.', once: true },
    bonus: { n: 'Bonuskarte', d: 'Bei jeder Kartenwahl hast du 4 statt 3 Karten zur Auswahl.', once: true },
    pin: { n: 'Schillerpin', d: 'Die Chance auf schillernde Karten steigt um 100 %. Du kannst bis zu 5 sammeln, sie addieren sich.', max: 5 },
    lball: { n: 'Levelball', d: 'Neue Karten bei der Kartenwahl haben 1 Level mehr. Du kannst beliebig viele sammeln, sie addieren sich.' },
    cross: { n: 'Wegekreuz', d: 'Bei jedem Arenawechsel wählst du zwischen 2 Arenen, manchmal auch dem Untergrund.', once: true },
    tasche: { n: 'Beerentasche', d: 'Hier lagerst du bis zu 3 Beeren.', once: true, event: true } // event: nur vom Aprikoko-Hersteller, nie in der Traineritem-Wahl
  };
  const TRANK_SELTEN = 0.5; // Der Trank kommt so oft wie jedes andere Traineritem, jede weitere Stufe halb so oft wie die davor (Jan, 01.01.2027)
  const TOXIN_SELTEN = 0.5; // Das Toxinrezept kommt halb so oft wie andere Traineritems (Jan, 01.01.2027)
  const ENERGY_P = 0.5, PIN_UP = 1; // Bei jeder zweiten Traineritem-Wahl ist eine Energie dabei, nie zwei (Wunsch des Nutzers, 4-mal so oft wie vorher)
  const hasBoost = (run, k) => (run.boosts || []).some(b => b.k === k);
  // Trank und Hyperheiler wachsen mit jedem Fund um eine Stufe (Jan, 31.12.2026): b.s = Stufe 1 bis 5, es liegt immer nur einer in run.boosts.
  // Ohne b.s stammt das Item aus der Zeit davor und behält seine Stärke (alt): Supertrank mit 50 % = Hypertrank, Hyperheiler mit 5 Aufladungen
  const stufeVon = b => BOOSTS[b.k] && BOOSTS[b.k].stufen ? Math.max(1, Math.min(BOOSTS[b.k].stufen, b.s || BOOSTS[b.k].alt)) : 0;
  const itemStufe = (run, k) => (run.boosts || []).reduce((n, b) => b.k === k ? Math.max(n, stufeVon(b)) : n, 0);
  function addBoost(run, o) {
    run.boosts = run.boosts || []; if (!stufeVon(o)) return void run.boosts.push(o);
    const i = run.boosts.findIndex(b => b.k === o.k); if (i < 0) run.boosts.push(o); else run.boosts[i] = o;
    if (o.k === 'potion' && run.used) delete run.used.potion; // der neue Trank ist voll
  }
  // Center-Dame: Trank von Anfang an (laufende Runs bekommen ihn beim Öffnen), jede Trank-Stufe hat 2 Aufladungen statt 1
  const trankAuf = run => run.trainer === 'nurse' ? 2 : 1;
  function dameTrank(run) { if (run.trainer === 'nurse' && !hasBoost(run, 'potion')) addBoost(run, { k: 'potion', s: 1 }); }
  const pinMul = run => 1 + PIN_UP * (run.boosts || []).filter(b => b.k === 'pin').length; // Schillerpin: je Pin +100 %, bis zu 5 (Wunsch des Nutzers, v651)
  const shinyRate = run => SHINY_RATE * pinMul(run) * (run.trainer === 'collector' ? 3 : 1) * (neutral(run, 'Nsc') ? 2 : 1) * BAS.wert(run, 'schiller'); // Sammler: 3-mal so oft
  // Animatic: ein Fünftel der Schillerchance (0,08 %), Schillerpin verdoppelt sie, egal wie viele; unabhängig vom Schillern
  const ANIMATIC_RATE = SHINY_RATE / 5, ANIMATIC_PIN_MUL = 2, ANIMATIC_XP = 2;
  const animaticRate = run => ANIMATIC_RATE * (hasBoost(run, 'pin') ? ANIMATIC_PIN_MUL : 1) * (neutral(run, 'Nan') ? 2 : 1);
  // Event Kraftwerk: Strom einschalten, dann gehört einem eine Energie (e.t = Typ). Sie passt immer zu einem Pokémon im Team, jeder Typ im Team ist gleich wahrscheinlich (Wunsch des Nutzers, v579).
  // Nur wenn die Zweige aller Typen im Team fertig sind, ist sie Zufall
  // In 20 % der Fälle kommt eine zweite Energie eines anderen Typs dazu (e.t2, Wunsch des Nutzers, v609): auch sie passt zum Team, solange es dort einen zweiten offenen Typ gibt, sonst Zufall
  const PLANT_TWO = 0.2;
  function teamEnergy(run, rnd, P, no) { // no = dieser Typ nicht
    const da = [...new Set(run.team.flatMap(m => typenVon(m, P || {})))].filter(t => t !== no && ST.TYPES.includes(t) && energyLeft(run, t) > 0); return da.length ? pickOne(da, rnd) : energyType(run, rnd, no);
  }
  function plantOn(run, rnd, poolMap) {
    const e = run.event; if (!e || e.type !== 'plant' || e.t) return false;
    e.t = teamEnergy(run, rnd, poolMap) || 'Colorless'; giveEnergy(run, e.t);
    const t2 = rnd() < PLANT_TWO ? teamEnergy(run, rnd, poolMap, e.t) : null; if (t2) { e.t2 = t2; giveEnergy(run, t2); }
    delete e.seen; return true;
  }
  // Event Expedition: 1 oder 2 Energien (beide passend zum Team, wie im Kraftwerk) und 3 Sonderbonbons hinter einer Felswand, bis Stufe 100 zu 40 % ein Entwicklungsstein, zu 10 % ein Item (Wunsch des Nutzers)
  const digSchlaege = run => GR.SCHLAG + (neutral(run, 'Nug') ? 2 : 0); // neutraler Skill: 2 Schläge mehr (Jan, 01.01.2027)
  function digStart(run, rnd, poolMap, ranked) {
    const e = run.event; if (!e || e.type !== 'dig' || e.T) return false;
    const a = teamEnergy(run, rnd, poolMap), b = a && rnd() < GR.ZWEI ? teamEnergy(run, rnd, poolMap, a) : null; const mehr = [], st = (run.stage < EVENT_END || regionVon(run) >= SCHMIEDE_AB) /* ab Region 2 wieder, für Granforgita und Zobiris */ && rnd() < GR.STEIN && stoneType(run, ranked || [], poolMap, rnd);
    if (st) mehr.push({ k: 'stone', t: st }); if (rnd() < GR.ITEM) mehr.push({ k: 'item', t: pickItem(lootKeys(run), rnd) }); GR.neu(e, [a, b].filter(Boolean), rnd, mehr, digSchlaege(run)); return true;
  }
  function digHit(run, i) { const e = run.event; if (!e || e.type !== 'dig') return null; const z = GR.schlag(e, i); if (z) for (const f of z.funde) { if (f.k === 'energy') giveEnergy(run, f.t); if (f.k === 'stone') addStone(run, f.t); if (f.k === 'item') e.nach = { type: 'shop', items: [f.t], pick: f.t, found: 'dig' }; } return z; } // Item: danach fragt das Spiel, wer es trägt
  function digTool(run, w) { const e = run.event; if (!e || e.type !== 'dig' || !e.T || e.ende || !GR.KOSTEN[w] || e.k < GR.KOSTEN[w]) return false; e.w = w; return true; }
  function digCandy(run, idx) { const e = run.event, m = at(run, idx); if (!e || !['dig', 'find'].includes(e.type) || !e.ende || !(e.bon > 0) || !m) return false; m.level++; if (--e.bon <= 0) endEvent(run); return true; }
  // Sterne (Jan, 31.12.2026): Nur in Hoenn (Region 3) fällt im Kampf manchmal ein Stern auf die Arena, egal auf welcher Map. Wer ihn antippt, bekommt ihn (run.sterne).
  // Bei 17 schließt sich nach dem Kampf Jirachi an: zu 80 % schillernd, sonst Animatic. Danach zählt es von vorn. Die Regionen sind noch nicht gebaut: bis run.region gesetzt wird, ist das hier aus
  const STERN_AB = 3, STERN_N = 17, STERN_RATE = 0.2, JI_SHINY = 0.8; // höchstens 1 Stern je Kampf, Chance von Claude: 17 Sterne in rund 85 Kämpfen, wenn man keinen verpasst
  // Dazu erfüllt es einen Wunsch (Jan, 01.01.2027): Der Zufall lost aus, welcher der sechs es ist und wen er trifft. Nur bei den Schätzen (1 von 3 Items) und beim Überfluss (zweimal 1 von 2 Energien) wählt man
  const JI_WUENSCHE = ['glanz', 'kraft', 'wissen', 'schatz', 'schutz', 'fluss'], JI_LV = 5, JI_SK = 3;
  const jiCard = (id, path, name, en, type, hp, dmg, atk, atkEn, rarEn, stars, ex) => ({ id, name, en, img: TCG + 'de/' + path + '/low.webp', type, hp, dmg, atk, atkEn, retreat: 1, weak: [type === 'Metal' ? 'Fire' : 'Psychic'], resist: type === 'Metal' ? ['Grass'] : [], rarEn, stage: 'Basic', evolveFrom: '', stars, ex });
  const JIRACHI = [ // der Reihe nach, was man noch nicht hat
    jiCard('30th-155', 'me/30th/155', 'Jirachi-ex', 'Jirachi ex', 'Metal', 160, 150, 'Sternschauer', 'Swift', 'Special illustration rare', 2, true),
    jiCard('sm11-79', 'sm/sm11/79', 'Jirachi GX', 'Jirachi GX', 'Psychic', 160, 100, 'Sternenschild-GX', 'Star Shield GX', 'Ultra Rare', 0, false),
    jiCard('swsh12-120', 'swsh/swsh12/120', 'Strahlendes Jirachi', 'Radiant Jirachi', 'Metal', 90, 0, 'Astralunglück', 'Astral Misfortune', 'Radiant Rare', 0, false)
  ];
  const sterneN = run => run.sterne || 0, sternVoll = run => sterneN(run) >= STERN_N, sternAn = run => (run.region || 1) === STERN_AB || sterneN(run) >= STERN_N; // Zähler sichtbar
  const sternWurf = (run, rnd) => (run.region || 1) === STERN_AB && !sternVoll(run) && rnd() < STERN_RATE; // vor jedem Kampf
  function sternPlus(run) { if (sternVoll(run)) return false; run.sterne = sterneN(run) + 1; return true; }
  const jiVon = run => { const e = run.event; return e && e.type === 'jirachi' ? e : null; };
  function jirachiDa(run, rnd, poolMap) { // sobald das Event gezeigt wird
    const e = jiVon(run); if (!e || e.leg) return false; const ids = teamIds(run), c = JIRACHI.find(c => !ids.has(c.id)) || JIRACHI[0];
    run.gast = { ...(run.gast || {}), [c.id]: c }; const o = e.leg = { id: c.id, level: Math.max(legendLevel(run.stage), newLevel(run)) + neuPlus(run), shiny: rnd() < JI_SHINY };
    if (!o.shiny) { o.ani = true; o.mv = animaticMove(c, rnd, run); }
    return true;
  }
  const jiMatt = (run, P) => run.team.filter(m => P[m.id] && !m.shiny && !B.isShinyRar(mitRar(P[m.id], m))); // wer noch schillern kann
  const jiKann = (run, P) => JI_WUENSCHE.filter(k => k === 'glanz' ? jiMatt(run, P).length : k === 'wissen' ? freeTypes(run).length >= JI_SK : k === 'schutz' ? run.mode === 'nuzlocke' && run.team.some(m => !m.schutz) /* sonst stirbt niemand */ : k === 'fluss' ? ST.TYPES.filter(t => typOffen(run, t)).length > 1 : run.team.length);
  const jiPaar = (run, rnd, P) => { const a = teamEnergy(run, rnd, P), b = a && teamEnergy(run, rnd, P, a); return [a, b].filter(t => t && typOffen(run, t)); };
  function jiWunsch(run, rnd, P) { // lost aus und erfüllt
    const e = jiVon(run), L = jiKann(run, P); if (!e || !e.leg || e.w || !L.length) return false; const w = e.w = { k: pickOne(L, rnd) }, wen = M => { const m = pickOne(M, rnd); w.id = m.id; return m; };
    if (w.k === 'glanz') wen(jiMatt(run, P)).shiny = true;
    if (w.k === 'kraft') w.lv = wen(run.team).level += JI_LV;
    if (w.k === 'schutz') wen(run.team.filter(m => !m.schutz)).schutz = true;
    if (w.k === 'wissen') w.sk = freeSkills(run, JI_SK, rnd);
    if (w.k === 'schatz') { const K = lootKeys(run); w.items = []; while (w.items.length < 3 && K.length) { const k = pickItem(K, rnd); w.items.push(k); K.splice(K.indexOf(k), 1); } }
    if (w.k === 'fluss') { w.hab = []; w.L = jiPaar(run, rnd, P); }
    return true;
  }
  function jiItem(run, k) { // danach fragt das Spiel wie bei jedem Fund, wer es trägt
    const e = jiVon(run); if (!e || !e.w || e.wz || !(e.w.items || []).includes(k)) return false; e.wz = true; run.event = { type: 'shop', items: [k], pick: k, found: 'jirachi', nach: e }; return true;
  }
  function jiEnergie(run, i, rnd, P) {
    const e = jiVon(run), w = e && e.w, t = w && w.L && w.L[i]; if (!t) return false; giveEnergy(run, t); w.hab.push(t);
    w.L = w.hab.length < 2 ? jiPaar(run, rnd, P) : []; if (!w.L.length) delete w.L; return true;
  }
  // Wunsch nach Schutz: m.schutz bleibt, bis es einmal sterben würde. Gibt zurück, wer wirklich stirbt; wen Jirachi rettet, steht in out
  function jiRette(run, ids, out) {
    return ids.filter(id => { const m = run.mode === 'nuzlocke' && [...run.team, ...(run.bank || [])].find(m => m.id === id && m.schutz); if (!m) return true; delete m.schutz; if (out) out.push(id); return false; });
  }
  // Edelsteine (schmiede.js): in Johto nur Granforgita, ab Hoenn je zur Hälfte Zobiris
  const typOffen = (run, t) => energyLeft(run, t) > 0; // fertige Zweige brauchen keine Energie mehr
  function schmiedeStart(run, rnd, poolMap) {
    const e = run.event; if (!e || e.type !== 'schmiede' || e.wer) return false; e.wer = (run.region || 1) < ZOB_AB || rnd() < 0.5 ? 'gran' : 'zob';
    if (e.wer === 'gran') { if (!Object.keys(run.bag || {}).some(t => run.bag[t] > 0 && typOffen(run, t))) e.mit = teamEnergy(run, rnd, poolMap) || 'Colorless'; return true; }
    let T = Object.keys(STONES).filter(t => typOffen(run, t)); if (T.length < SM.WUENSCHE) T = Object.keys(STONES); // rein zufällig, unabhängig vom Beutel (Jan)
    e.w = SM.wuensche(T, run.zobW, rnd); e.ab = e.w.map(() => false); run.zobW = [...e.w]; return true;
  }
  const steinWeg = (run, t) => { if (!(run.bag[t] > 0)) return false; if (!--run.bag[t]) delete run.bag[t]; return true; };
  function schmiedeStein(run, t, rnd) { const e = run.event; if (!e || e.type !== 'schmiede' || e.wer !== 'gran' || e.t || !(e.mit === t || typOffen(run, t) && steinWeg(run, t))) return false; SM.amboss(e, t, rnd); return true; }
  function schmiedeSchlag(run, q) { const e = run.event; if (!e || e.type !== 'schmiede' || e.wer !== 'gran' || !SM.schlag(e, q)) return false; for (let i = 0; i < (e.n || 0); i++) giveEnergy(run, e.t); return true; }
  function schmiedeGib(run, i) { const e = run.event, t = e && e.w && e.w[i]; if (!t || e.type !== 'schmiede' || e.ab[i] || !steinWeg(run, t)) return false; e.ab[i] = true; run.zobW = e.w.filter((_, j) => !e.ab[j]); giveEnergy(run, t); return true; } // was fehlt, will es beim nächsten Mal noch
  // Event Alph-Ruinen (alph.js): Steinbild zusammenschieben, dann eins von 3 Wörtern der Icognito wählen
  const alphE = run => run.event && run.event.type === 'alph' ? run.event : null;
  function alphStart(run, rnd) { const e = alphE(run); if (!e || e.b) return false; ALP.neu(e, rnd); return true; }
  function alphZieh(run, i, rnd) { const e = alphE(run), z = e && ALP.schieb(e, i); if (z && e.ende === 'klar') e.w = ALP.woerter(run, rnd); return z || null; }
  function alphWort(run, w) { const e = alphE(run); if (!e || e.ende !== 'klar' || e.wort || !(e.w || []).includes(w)) return false; e.wort = w; return ALP.nimm(run, w, ALP.dauer(e)); }
  // Event Barschwa angeln (angeln.js): 5 Würfe auf 20 Felder. Das gefangene Barschwa wird nach 7 bis 10 Level-Ups zu Milotic aus demselben Set (m.reif, angeln.js)
  const angelE = run => run.event && run.event.type === 'angeln' ? run.event : null;
  function angelStart(run, rnd) { const e = angelE(run); if (!e || e.w) return false; AG.neu(e, rnd); return true; }
  function angelWurf(run, i, rnd) {
    const e = angelE(run), h = e && AG.wirf(e, i); if (h !== 'da') return h || null;
    const ids = teamIds(run), frei = AG.BARSCHWA.filter(c => !ids.has(c.id) && !AG.miloticZu(c.id).some(q => ids.has(q.id))), c = pickSelten(frei.length ? frei : AG.BARSCHWA, rnd, run); // am liebsten eins, dessen Milotic man noch nicht hat
    const o = e.leg = { id: c.id, level: Math.max(legendLevel(run.stage), newLevel(run)) + neuPlus(run), shiny: rnd() < shinyRate(run)}; o.reif = AG.reif(o.level, rnd); if (rnd() < animaticRate(run)) { o.ani = true; o.mv = animaticMove(c, rnd, run); }
    run.gast = { ...(run.gast || {}), [c.id]: c }; return h; // Kartenwerte: sein Set ist oft nicht gewählt
  }
  // Ist ein Barschwa so weit? Dann entwickelt es sich, auch im Pokéball. Rückgabe: { alt, neu: Karten, vor: Pokémon davor, m } oder null
  function angelReif(run, rnd) {
    const ids = teamIds(run); for (const m of [...run.team, ...(run.bank || [])]) {
      if (AG.noch(m) !== 0) continue; const L = AG.miloticZu(m.id).filter(c => !ids.has(c.id)); if (!L.length) continue;
      const alt = AG.karte(m.id), neu = pickSelten(L, rnd, run), vor = { ...m }; run.gast = { ...(run.gast || {}), [neu.id]: neu };
      entwickle(run, m, neu.id, { [alt.id]: alt, [neu.id]: neu }); delete m.reif; return { alt, neu, vor, m };
    }
    return null;
  }
  // Pandirs Tanz (tanz.js, Hoenn): Ist der Tanz vorbei, bekommen Team und Pokéball die Erfahrung der geschafften Runden. Wie beim Training zählen Animatic, Fabis Starter und die Skills mit, das Glücks-Ei nicht (kein K.o.)
  const tanzE = run => run.event && run.event.type === 'tanz' ? run.event : null;
  function tanzStart(run, rnd) { const e = tanzE(run); if (!e || e.f) return false; TZ.neu(e, rnd); return true; }
  function tanzTipp(run, k, xpUp) {
    const e = tanzE(run), z = e && TZ.tipp(e, k), n = z && e.ende ? TZ.EP[e.n] : 0;
    if (n) e.up = [...run.team, ...(run.bank || [])].map(m => { const q = (xpUp && xpUp(m.id)) || 1, lv = m.level; gainXp(m, n, q); return [m.id, Math.round(xpRund(xpFor(m, n) * q, q) * 10) / 10, lv, m.level]; });
    return z || null;
  }
  // Aufträge (auftrag.js)
  // Trainingsplan (Jan, 31.12.2026): ganz seltener Lohn. Ein Pokémon mit tieferem Level steigt auf den Team-Durchschnitt, gerechnet aus den 5 höchsten Leveln in Team und Pokéball
  const PLAN_AB = 5; // angeboten wird er nur, wenn er gerade mindestens so viele Level brächte
  const planZiel = run => { const L = [...run.team, ...(run.bank || [])].map(m => m.level).sort((a, b) => b - a).slice(0, 5); return L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length) : 0; };
  const planOk = (run, idx) => { const m = at(run, idx); return !!m && m.level < planZiel(run); };
  // Liegt beim Abholen niemand mehr unter dem Durchschnitt, gibt es dafür 3 Level zum Verteilen
  function planStand(run) { const l = run.auf && run.auf.lohn; if (!l || !l.plan || [...run.team, ...(run.bank || [])].some(m => m.level < planZiel(run))) return false; delete l.plan; l.lv = 3; l.bon = 3; return true; }
  function aufPlan(run, idx) { const l = run.auf && run.auf.lohn; if (!l || !l.plan || !planOk(run, idx)) return false; at(run, idx).level = planZiel(run); AU.weiter(run); return true; }
  function aufOpts(run, P, rnd) {
    const alle = [...run.team, ...(run.bank || [])], art = m => typenVon(m, P);
    return { typen: run.team.map(m => art(m).filter(t => ST.TYPES.includes(t))), energie: () => teamEnergy(run, rnd, P), offen: t => energyLeft(run, t) > 0, gegner: curve(run.stage, run).n, alle: new Set(alle.flatMap(art)).size, skills: freeTypes(run).length >= 2, fossil: fossilLage(run, new Set(), rnd).da(), plan: planZiel(run) - Math.min(...alle.map(m => m.level)) >= PLAN_AB, nuz: run.mode === 'nuzlocke', beeren: B.AR.beeren(run.arena), futter: run.team.some(m => m.berry || m.berry2), schaetze: B.AR.schaetze(run.arena),
      evo: run.stage < EVENT_END && alle.some((m, i) => stoneTargets(run, i < run.team.length ? i : run.team.length - 1 - i, P).length > 0) };
  }
  function aufAngebot(run, poolMap, rnd) { return AU.angebot(run, aufOpts(run, poolMap || {}, rnd), rnd); }
  // Lohn: Energie und Skills gibt es sofort, Level verteilt man danach. Sind keine 2 Zweige mehr offen, gibt es für jeden fehlenden Skill 2 Level
  // Booster warten in run.packs, bis kein anderes Event ansteht (popFind): nach der Kartenwahl der Stufe, vor dem nächsten Kampf
  function aufLohn(run, l, rnd, sets) { giveEnergy(run, l.en); if (l.pk) (run.packs = run.packs || []).push(l.pk); if (l.fo) { const t = fossilGib(run, sets || new Set(), rnd); if (t) l.fot = t; else { delete l.fo; l.lv = l.bon = 2; } } if (l.sk) { l.skl = freeSkills(run, l.sk, rnd); l.bon += 2 * (l.sk - l.skl.length); } return l; }
  function aufKampf(run, q, rnd, sets) { rnd = rnd || Math.random; q = { ...q, neu: AU.neuestes(run), duell: !!(run.gym || run.rival || run.rocket) }; AU.merke(run, q); if (q.beeren) run.beerN = (run.beerN || 0) + q.beeren; const L = AU.kampf(run, q); for (const z of L) if (z.fertig) aufLohn(run, z.l, rnd, sets); { const a = run.auf && run.auf.t, vor = a ? a.p : 0; if (a) { for (const k in q.auf || {}) for (let i = 0; i < q.auf[k]; i++) apriBeere(run, k); L.push({ a, plus: a.p - vor, fertig: a.p >= a.n }); } } /* Beeren für den Aprikoko-Hersteller */ if (q.won) AU.stufe(run, rnd); return L; }
  function aufStand(run, rnd, sets) { return AU.stand(run).map(l => aufLohn(run, l, rnd, sets)); }
  function aufCandy(run, idx) { const l = run.auf && run.auf.lohn, m = at(run, idx); if (!l || !(l.bon > 0) || !m) return false; m.level++; if (--l.bon <= 0) AU.weiter(run); return true; }
  function aufLohnOk(run) { if (!run.auf || !run.auf.lohn || run.auf.lohn.bon > 0 || run.auf.lohn.plan) return false; AU.weiter(run); if (run.packs && run.phase === 'fight' && !duel(run) && popFind(run)) run.phase = 'event'; return true; }
  function boostKinds(run, rnd, isPika) { // welche Traineritems es gerade geben kann, ohne Energie
    const pika = typeof isPika === 'function' && run.team.some(m => isPika(m.id));
    const kinds = Object.keys(BOOSTS).filter(k => k !== 'energy' && !BOOSTS[k].event && (BOOSTS[k].stufen ? itemStufe(run, k) < BOOSTS[k].stufen : (run.boosts || []).filter(b => b.k === k).length < (BOOSTS[k].once ? 1 : BOOSTS[k].max || Infinity)) && (k !== 'pika' || pika) && (!['candy', 'tm'].includes(k) || run.team.length));
    const ts = itemStufe(run, 'potion'), ti = kinds.indexOf('potion'); if (ts && ti >= 0 && rnd() >= TRANK_SELTEN ** ts) kinds.splice(ti, 1);
    if (rnd() >= TOXIN_SELTEN) kinds.splice(kinds.indexOf('toxin'), 1);
    return kinds;
  }
  function boostOffer(run, rnd, isPika, zahl = 2) { // isPika(Karten-ID): Kugelblitz gibt es nur mit einem Pikachu im Team · Energie: Typ immer Zufall, auch ohne passendes Pokémon (Wunsch des Nutzers)
    const kinds = boostKinds(run, rnd, isPika);
    const out = [], en = rnd() < ENERGY_P || kinds.length < 2 ? energyType(run, rnd) : null;
    while (out.length < (en ? zahl - 1 : zahl) && kinds.length) {
      const k = kinds.splice(Math.floor(rnd() * kinds.length), 1)[0];
      if (k === 'tm') { const mk = pickOne(ATK_KEYS, rnd), mt = 3 + Math.floor(rnd() * 3); out.push({ k, move: { k: mk, tier: mt, v: B.pickV(mk, mt, rnd()) } }); } // mindestens 3 Sterne
      else out.push(BOOSTS[k].stufen ? { k, s: itemStufe(run, k) + 1 } : { k });
    }
    if (en) out.splice(zahl > 2 ? Math.floor(rnd() * zahl) : rnd() < 0.5 ? 0 : 1, 0, { k: 'energy', t: en });
    return out;
  }
  const candyN = run => neutral(run, 'Nbo') ? 5 : 3;
  function endBoost(run) {
    if (run.fundZu && run.boost && run.boost.fund) return fundWeiter(run);
    const mo = run.boost && run.boost.more, L = mo ? boostOffer(run, Math.random, () => mo.pika) : [];
    if (L.length) { run.boost = { offer: L, next: run.boost.next, zwei: true }; return; } // zweite Wahl nach einem Elite-Rivalen
    const nx = run.boost ? run.boost.next : 'pick'; run.boost = null; run.phase = nx === 'fight' && !run.team.length ? 'pick' : nx;
  }
  function chooseBoost(run, i) {
    const o = run.boost && run.boost.offer[i]; if (!o) return false;
    if (o.k === 'energy') giveEnergy(run, o.t); else addBoost(run, o);
    if (o.k === 'candy') { run.boost.candy = candyN(run); run.boost.offer = []; return true; }
    if (o.k === 'tm') { run.boost.tm = o.move; run.boost.offer = []; return true; }
    endBoost(run); return true;
  }
  // Sonderbonbons aus der Wahl gehen an verschiedene Pokémon (Jan, 30.12.2026), auch im Pokéball. Hat jedes eins und sind noch welche übrig (weniger Pokémon als Bonbons), geht es von vorn los.
  // m.bon merkt sich am Pokémon, wer in dieser Runde schon eins hat. Funde aus Schätzen (boost.fund) bleiben frei verteilbar
  const alleMeine = run => [...run.team, ...(run.bank || [])];
  function candyOk(run, idx) { const m = at(run, idx), b = run.boost; return !!(m && b && b.candy && (b.fund || !m.bon)); }
  function useCandy(run, idx) {
    if (!candyOk(run, idx)) return false; const m = at(run, idx), b = run.boost, L = alleMeine(run);
    m.level++; b.candy--; if (!b.fund) m.bon = 1;
    if (b.candy <= 0 || L.every(x => x.bon)) for (const x of L) delete x.bon;
    if (b.candy <= 0) endBoost(run); return true;
  }
  function skipTm(run) { if (!run.boost || !run.boost.tm) return false; endBoost(run); return true; } // niemand kann sie lernen
  function useTm(run, idx, replaceIdx, poolMap) {
    if (!run.boost || !run.boost.tm || !learn(run, idx, run.boost.tm, replaceIdx, poolMap)) return false;
    endBoost(run); return true;
  }
  function chooseArena(run, id) { if (!run.arenaChoice || !run.arenaChoice.includes(id)) return false; const dig = id === 'dig'; run.arena = dig ? run.arenaDig : id; run.arenaChoice = null; run.arenaUp = null; delete run.arenaDig; delete run.arenaWeg; if (dig && run.team.length) { run.event = { type: 'dig' }; run.phase = 'event'; } return true; }
  // Wo der nächste Kampf stattfindet: gegen die Top 4 und den Champion in ihrem Stadion, sonst in der Arena des Runs (die bleibt solange unverändert, auch ihr Wetter und ihre Schäden)
  const stadion = run => { const d = duel(run); return !!d && d === run.gym && !!(d.top || d.champ); };
  const stadionDeko = run => stadion(run) && run.gym.top ? run.gym.deko || run.stage * 7919 + run.gym.top.length : 0; // bestimmt, wo die Gegenstände im Stadion stehen; ältere Spielstände haben noch keine Zahl
  const kampfArena = run => stadion(run) ? 'stadion-' + (run.gym.top || run.gym.champ) : (begVon(run) || {}).arena || run.arena || 'classic';
  const fremd = run => stadion(run) || !!begVon(run); // Kampf außerhalb der Arena des Runs: deren Wetter und Schäden bleiben unberührt
  // Welche Arena-Elemente fehlen: beim Betreten ausgelost (je 50 %), gilt für alle Kämpfe bis zum Arenawechsel
  function arenaOff(run, rnd) {
    const id = run.arena || 'classic';
    if (!run.arenaUp || run.arenaUp.id !== id) run.arenaUp = { id, off: B.AR.rollOff(id, rnd || Math.random), lost: [] };
    const U = run.arenaUp; if (!U.lost) { U.off = B.AR.rollOff(id, rnd || Math.random); U.lost = []; } // ohne lost: Spielstand von vor v516, dort galt nach jedem Kampf alles als zerstört. Einmal neu auslosen
    return U.off;
  }
  // Wetter (v198): ohne Wetter wird zu Beginn jedes Kampfes neu gewürfelt (Chance je Arena), sonst hält es an. Nach jedem Kampf hört es zu 20 % auf, beim Arenawechsel immer
  const WX_END = 0.2;
  function arenaWx(run, rnd) { arenaOff(run, rnd); if (UR.wetter(run)) return UR.wetter(run); /* Lohn von Groudon oder Kyogre */ const U = run.arenaUp; if (!U.wx) U.wx = B.AR.rollWx(U.id, rnd || Math.random); return U.wx; }
  const curWx = run => UR.wetter(run) || (run.arenaUp && run.arenaUp.id === (run.arena || 'classic') && run.arenaUp.wx) || null;
  function wxAfter(run, rnd) { const k = fremd(run) || UR.wetter(run) ? null : curWx(run); if (!k || (rnd || Math.random)() >= WX_END) return null; run.arenaUp.wx = null; return k; } // Rückgabe: Wetter, das gerade aufgehört hat
  // nach dem Kampf: Zerstörtes wächst zum Teil nach (arenas.js: regrow). lost = Zerstörtes, das noch fehlt; was schon beim Betreten nicht ausgelost war, bleibt weg
  // Alter Wachturm: Schäden, Trümmer und Einsturz gelten für den ganzen Run, auch bei späteren Besuchen (Wunsch von Jan: Er regeneriert nicht)
  function arenaLost(run, sim, rnd) {
    if (sim.turm) run.turm = sim.turmEnde || sim.turm.stand();
    const U = run.arenaUp; if (!U || U.id !== sim.arenaId) return;
    const old = new Set(U.lost || []), roll = U.off.filter(k => !old.has(k));
    U.lost = B.AR.regrow(U.id, [...old, ...B.AR.lostKeys(sim)], rnd || Math.random); U.off = [...roll, ...U.lost];
  }
  // ---- Skilltree ---- run.skill = { s: Startwert (legt den Baum für den ganzen Run fest), v: 1 = mit Mutationsknospen (Runs ab v613), h: {Typ: Nummern der freigeschalteten Skills}, f: {Typ: Energien, für die man noch einen Skill wählen darf}, u: {Typ: [Skill, an dem er hängt, eigene Nummer]} (nach Groudon gegen Kyogre) }
  let baumS = null, baum = null, baumN = {}; const skillTree = run => { const S = skillOf(run), { s, v = 0, u } = S, q = s + ':' + v + (u ? JSON.stringify(u) : ''); if (q !== baumS) { baum = ST.build(s, v, u); baumS = q; baumN = {}; for (const t of ST.TYPES) baum[t].forEach((n, i) => { if (n.n) baumN[n.s] = [t, i]; }); } if (u) ST.richte(baum, u, S.h); return baum; };
  function wachse(run, t, rnd) { // der Skill von Groudon oder Kyogre wächst an einen zufälligen freigeschalteten Skill des Zweigs, ohne einen solchen ganz nach innen. Rückgabe: [Typ, Nummer]
    const S = skillOf(run); if (!ST.WUCHS[t] || S.u && S.u[t]) return null; const T = skillTree(run), i = T[t].length, L = (S.h[t] || []).filter(j => j && ST.traegt(T, t, j));
    S.u = { ...S.u, [t]: [L.length ? pickOne(L, rnd) : 0, i] }; (S.h[t] = S.h[t] || []).push(i); return [t, i];
  }
  function neutral(run, k) { if (!run || !run.skill || !run.skill.h) return false; skillTree(run); return !!baumN[k] && ST.hat(run.skill.h, ...baumN[k]); } // hat man den neutralen Skill k?
  // Einwechseln: das Pokémon mit dem höchsten Level aus dem Pokéball, das nicht schon kämpft
  const reserve = (run, pick) => neutral(run, 'New') ? (run.bank || []).filter(m => !(pick || []).includes(m.id)).sort((a, b) => b.level - a.level)[0] || null : null;
  function skillOf(run) {
    const S = run.skill = run.skill || { s: Math.floor(Math.random() * 1e9), v: 1, h: {}, f: {} };
    if ((run.boosts || []).some(b => b.k === 'energy')) { for (const b of run.boosts) if (b.k === 'energy' && ST.TYPES.includes(b.t)) S.f[b.t] = (S.f[b.t] || 0) + 1; run.boosts = run.boosts.filter(b => b.k !== 'energy'); } // Runs von früher: Jede gesammelte Energie wird zu einer freien Wahl
    return S;
  }
  const skillOpen = (run, t) => ST.open(skillTree(run), skillOf(run).h, t); // aufgedeckt, noch nicht freigeschaltet
  const skillOpts = (run, t) => ST.options(skillTree(run), skillOf(run).h, t); // was eine Energie des Typs t freischalten kann: [Zweig, Nummer], mit Mutationen auch im Nachbarzweig
  const skillPay = (run, t, i) => ST.pays(skillTree(run), t, i).filter(x => skillOf(run).f[x] > 0); // mit welchen vorhandenen Energien man diesen Skill bezahlen kann
  const skillFree = run => ST.TYPES.filter(t => skillOf(run).f[t] > 0 && skillOpts(run, t).length); // Energien, für die gerade eine Wahl offen ist
  const skillWirkt = (run, T) => ST.wirkt(skillTree(run), skillOf(run).h, T); // was bei Pokémon mit diesen Typen wirkt: [Zweig, Nummer]
  const skillInfo = k => ST.info(k), skillN = run => Object.values(skillOf(run).h).reduce((a, l) => a + l.length, 0);
  const energyLeft = (run, t) => skillTree(run)[t].length - (skillOf(run).h[t] || []).length - (skillOf(run).f[t] || 0); // wie viele Energien der Zweig noch brauchen kann
  function energyType(run, rnd, no) { // zufällig aus allen 11 Typen, unabhängig vom Team; nur fertige Zweige kommen nicht mehr
    const da = ST.TYPES.filter(t => t !== no && energyLeft(run, t) > 0); return da.length ? pickOne(da, rnd) : null;
  }
  function giveEnergy(run, t) { if (!t) return; const f = skillOf(run).f; f[t] = (f[t] || 0) + 1; }
  function evEnergy(run, rnd) { const e = run.event; if (!e) return energyType(run, rnd); return e.en = e.en || energyType(run, rnd) || 'Colorless'; } // Glücksautomat: welche Energie es hier gibt, steht vor dem ersten Dreh fest
  // Glücksrad: 4 Energie-Felder (Reihenfolge wie auf dem Rad), verschiedene Typen, solange genug Zweige offen sind. Stehen vor dem Dreh fest. Räder von früher (e.en): Ihre eine Energie bleibt auf dem letzten Feld
  function wheelEnergies(run, rnd) {
    const e = run.event || {}; const n = WHEEL.filter(k => k === 'energy').length, alt = e.ens || (e.en ? [e.en] : []); if (alt.length >= n) return e.ens; // Räder von früher haben weniger Energien: auffüllen
    const da = ST.TYPES.filter(t => !alt.includes(t) && energyLeft(run, t) > 0), out = [...alt];
    while (out.length < n && da.length) out.unshift(da.splice(Math.floor(rnd() * da.length), 1)[0]);
    while (out.length < n) out.unshift(energyType(run, rnd) || 'Colorless');
    return e.ens = out;
  }
  function setSkill(run, t, i) { // Skill gehört ab jetzt zum Run, ohne zu bezahlen
    const S = skillOf(run); (S.h[t] = S.h[t] || []).push(i);
    if (skillTree(run)[t][i].s === 'Qm') for (const j of skillTree(run)[t][i].k) if (!S.h[t].includes(j)) S.h[t].push(j); // Mutationsknospe: gibt die beiden Skills dahinter gleich dazu
    if (skillTree(run)[t][i].s === 'N3l') for (const m of [...run.team, ...(run.bank || [])]) m.level += 3;
  }
  function unlockSkill(run, t, i, mit = skillPay(run, t, i)[0]) { // mit: welche Energie bezahlt (bei Mutationen gehen zwei), sonst zuerst die des eigenen Zweigs
    const S = skillOf(run); if (!skillPay(run, t, i).includes(mit) || !skillOpen(run, t).includes(i)) return false;
    if (!--S.f[mit]) delete S.f[mit]; setSkill(run, t, i); return true;
  }
  // Glücksautomat: n zufällige aufgedeckte Skills sofort freischalten, jeder in einem anderen Zweig. Zweige, deren restliche Skills schon durch gesammelte Energien vergeben sind, kommen nicht
  const freeTypes = run => ST.TYPES.filter(t => energyLeft(run, t) > 0 && skillOpen(run, t).length);
  function freeSkills(run, n, rnd) {
    const out = [], T = freeTypes(run);
    while (out.length < n && T.length) { const t = T.splice(Math.floor(rnd() * T.length), 1)[0], i = pickOne(skillOpen(run, t), rnd); setSkill(run, t, i); out.push([t, i]); }
    return out;
  }
  // Skills einer Karte für den Kampf: { sk, skv } oder {}. LEGENDE-Karten mit zwei Typen bekommen beide Zweige, Mutationen wirken bei beiden Typen
  function skillsFor(run, c, P) {
    if (!run || !c || !run.skill && !(run.boosts || []).some(b => b.k === 'energy')) return {};
    const S = skillOf(run), sk = {}; for (const [t, i] of ST.wirkt(skillTree(run), S.h, B.typesOf(c))) { const n = skillTree(run)[t][i]; if (!n.n && n.s !== 'Qm') sk[n.s] = (sk[n.s] || 0) + 1; }
    const res = Object.keys(ST.NEUT).filter(k => ST.NEUT[k].res && neutral(run, k)).map(k => B.TYPE_KEY[ST.NEUT[k].res]), rs = res.length ? { res } : {}; // Resistenzen gelten für jede eigene Karte
    return Object.keys(sk).length ? { ...rs, sk, skv: { farblos: run.team.filter(m => P && typenVon(m, P).includes('Colorless')).length, stufe: run.stage, zweige: Object.keys(S.h).filter(t => t !== 'Colorless' && S.h[t].length).length } } : rs;
  }
  const xpUpOf = (run, P) => id => { const m = [...(run.team || []), ...(run.bank || [])].find(x => x.id === id), q = P[id] && skillsFor(run, B.mitTafel(P[id], m && m.item), P).sk; return (q && q.C2 ? 1.5 : 1) * (neutral(run, 'Nxp') ? 1.1 : 1) * ALP.xp(run) * BAS.wert(run, 'xp'); };
  // Toxinrezept: so viel mehr Giftschaden, je Rezept +50 %
  const TOXIN_UP = 0.5, poisonBoost = run => TOXIN_UP * (run.boosts || []).filter(b => b.k === 'toxin').length;
  // Trank und Hyperheiler: run.used merkt sich, was seit dem letzten Pokémon-Center verbraucht ist. potion = Stufe des Tranks (0 = keiner oder leer), potAuf = seine übrigen Aufladungen, cures = übrige Aufladungen
  const tonics = run => { const u = run.used || {}, s = itemStufe(run, 'potion'), n = s ? Math.max(0, trankAuf(run) - (u.potion || 0)) : 0; return { potion: n ? s : 0, potAuf: n, cures: Math.max(0, itemStufe(run, 'cure') - (u.cure || 0)) }; };
  function tonicsUsed(run, sim) { // nach jedem Kampf
    if (sim.potUsed.length) { const u = run.used = run.used || {}; u.potion = (u.potion || 0) + sim.potUsed.length; } // ältere Runs: true zählt als 1
    if (sim.cureN) { const u = run.used = run.used || {}; u.cure = (u.cure || 0) + sim.cureN; }
  }
  function restock(run) { const was = !!run.used; delete run.used; return was; }
  // Premium Power Pro: Lauftempo aller eigenen Pokémon, je Drink +10 %
  const walkBoost = run => (1 + 0.1 * (run.boosts || []).filter(b => b.k === 'power').length) * BAS.wert(run, 'lauf');
  // Regenbogenorden: Abklingzeit-Faktor, −2 % je verschiedenem Kartentyp im Team (der Pokéball zählt nicht)
  const rainbow = (run, P) => hasBoost(run, 'rainbow') ? 1 - 0.02 * new Set(run.team.flatMap(m => typenVon(m, P)).filter(Boolean)).size : 1;
  // Team Rockets Superball: nach dem Sieg gegen Rivale, Arenaleiter oder Team Rocket ein zufälliges Pokémon des Gegners, so wie es gekämpft hat (Level, Schillern, Attacken).
  // Vor der Auswertung aufrufen, solange das Team noch feststeht. Karten, die man schon hat oder die es nicht in den Sets gibt, zählen nicht
  const SNATCH_P = 0.6; // Chance je Sieg
  function snatch(run, ranked, rnd) {
    const g = duel(run); if (!g || !g.team || run.geist || g === run.beg || !hasBoost(run, 'rball')) return null; // Geister: eigene Beute (geistBeute)
    const ids = new Set(ranked.map(c => c.id)), own = teamIds(run), L = g.team.filter(e => ids.has(e.id) && !own.has(e.id)); if (!L.length || rnd() >= SNATCH_P) return null;
    const e = pickOne(L, rnd), leg = { id: e.id, level: e.level, shiny: !!e.shiny }; if (e.animatic) leg.ani = true;
    if (e.moves) leg.moves = e.moves.map(m => { if (!m) return null; const { up, ...x } = m; return x; }); // up: Verstärkung der Elite-Rivalen, die bleibt beim Trainer
    return run.snatch = { leg, from: run.rival ? rivalOf(run.rival.tr).n : run.rocket ? 'Team Rocket' : gymOf(run.gym).name };
  }
  // EP-Teiler: nach jedem Kampf EP für das Teammitglied mit dem niedrigsten Level (Gleichstand: vorderer Platz). 1 EP, je 100 Stufen 1 mehr
  const shareN = stage => 1 + Math.floor(Math.max(0, stage || 0) / 100);
  function shareXp(run, stage, xpUp) { // stage = Stufe des Kampfs. Rückgabe: {id, n: EP, up: neue Level, level} oder null
    if (!hasBoost(run, 'share') || run.phase === 'over' || !run.team.length) return null;
    const m = run.team.reduce((a, b) => b.level < a.level ? b : a), n = shareN(stage), q = (xpUp && xpUp(m.id)) || 1, up = gainXp(m, n, q);
    return { id: m.id, n: Math.round(xpRund(xpFor(m, n) * q, q) * 100) / 100, up, level: m.level };
  }

  const URZ = UR.regeln({ B, eliteLevel, endEvent, legendLevel, newLevel, neuPlus, wachse }); // Groudon gegen Kyogre
  const api = {
    ...URZ, angelStart, angelWurf, angelReif,
    HOENN_PCT, REGION_DAZU, STANDARD_ARENEN, REGIS, REGI_REGION, regiBekannt, platteDa, platteNeu, kammerStart, kammerDruck, kammerWeg, kammerPruef,
    SAFARI_N, SAFARI, safariStart, safariStand, safariDa, safariWahl,
    FOSSIL_K, fossilLevel, FOSSIL_REGION, FOSSIL_REST, FOSSIL_EX, FOSSIL_P, fossilP, FOSSIL_TEIL, fossilTeile, fossilReif, fossilDran, fossilFund, fossilGib, fossilStart, fossilKarte, fossilEnde, BEGEGNUNG, isRaffel, isSchlaraffel, begVon, begKarten, begRoll, afterBeg, fremd, HAIN_N, HAIN_P, zweitLevel, hainStart, hainRuettel, hainWeg, trickStart, trickArt, trickTuer, trickWeg, TRICK_BONBON,
    ELITE_RIVALS, ELITE_RIVAL_FROM, ELITE_RIVAL_RATE, rivalOf, eliteOf, foeWx, zerrIn, zerrOut, RIVAL_FROM, RIVAL_RATE, FREE_TRAINERS, lockedTrainers, unlockTrainer, startCount, startFits, chooseEvent, trainerEvolve, FLO_FED, festMove, isMunchlax, isSnorlax, isStarter, isStarterLine, rollEvent, FIND_RATE, fundeRein, TRAINERS, trainerCards, hasSecond, trainerOf, foeTrainer, trainerMods, trainerNote, startReady, startPool, takeStart, swapSlots, OWN_BOOST,
    fusePair, fuse, fuseOk, LEARN_FROM, LEARN_CHANCE, learnMove, rollLearn, levelsOf, answerLearn,
    MOGEL, WEG_N, WEG_HP, isMogel, wegTeam, wegStart, wegLos, wegNass,
    TASCHE_N, tascheFrei, inTasche, tascheLager, tascheRein, tascheAlt, tascheGib, tascheNimm, APRI_N, APRI_PCT, apriDran, apriAuftrag, apriStart, apriNimm, apriOffen, apriFehlt, apriBeere, apriBaum, apriPick, apriItem, BOOSTS, hasBoost, trankAuf, stufeVon, itemStufe, addBoost, pinMul, shinyRate, animaticRate, animaticMove, atkPick, arenaOff, arenaLost, setJahr, ligaMild, arenaWx, curWx, wxAfter, WX_END, ANIMATIC_RATE, ANIMATIC_XP, boostOffer, plantOn, PLANT_TWO, DIG_RATE, DIG_CROSS, digStart, digSchlaege, digHit, digTool, digCandy, STERN_AB, STERN_N, STERN_RATE, JI_SHINY, JIRACHI, JI_LV, JI_SK, sterneN, sternVoll, sternAn, sternWurf, sternPlus, jirachiDa, jiKann, jiWunsch, jiItem, jiEnergie, jiRette, SCHMIEDE_AB, REGIONEN, REGION_MAX, REGION_ARENEN, REGION_RES, JOHTO_PCT, JOHTO_ITEMS, itemDa, regionVon, regionMods, spaet, reiseDran, reiseZiel, reisen, ankommen, reiseLevel, foeLevel, arenaDa, andereArenen, typOffen, schmiedeStart, schmiedeStein, schmiedeSchlag, schmiedeGib, alphStart, alphZieh, alphWort, tanzStart, tanzTipp, aufAngebot, aufKampf, aufStand, aufCandy, aufLohnOk, planZiel, planOk, planStand, aufPlan, lballPlus, LBALL_UP, chooseBoost, candyOk, useCandy, useTm, chooseArena, stadion, stadionDeko, kampfArena, ENERGY_P, skillOf, skillTree, neutral, reserve, slotN, berryN, candyN, goldP, lilaP, seltenMul, skillOpen, skillOpts, skillPay, skillFree, skillInfo, skillN, skillWirkt, energyType, giveEnergy, evEnergy, unlockSkill, skillsFor, xpUpOf, poisonBoost, tonics, tonicsUsed, restock, walkBoost, rainbow, offerN, SNATCH_P, snatch, TRIO_AB, TRIO_P, TRIO_HP, trioLos, trioGast, trioEnde, trioLevel, LATI_AB, LATI_P, LATI_ANI, latiLos, latiGast, latiRuf, latiZurueck, GEIST_RATE, GEIST_RATE2, GEIST_PAUSE, geistChance, geistRuht, geistTr, geistWert, geistWahl, geistExtra, geistTeam, startGeist, geistBeute, shareN, shareXp, ATK_KEYS,
    stonePick, gleicheKarte, rarV, mitRar, stufe,
    BIG_FROM, BIG_RATE, BIG_N, shopN, GYMS2, isLunatone, isSolrock, isMimikyu, twoB, STONE_MUL, HEIKO_UP, TOP4, CHAMPS, BADGES, gymOf, badgesOf, ligaPhase, champCards, eventChance, gymChance, gymNeed, toggleGymPick, gymReady, gymTeam, gymGrenze, setStyle, FORMEN, BOGEN, formPlaetze, formZeige, formWahl, formLege, setWard, wardOf, FIGHT_MAX, GYM_MIN, GYM_MAX, gymSize, foeCap, ELITE_FROM, ELITE_RATE, eliteLevel, rollArena, MAX_BANK, maxBank, toBank, fromBank, freiJetzt, canRelease, release, rarTier, grantRerolls, rerollSets, reroll, kosNeeded, WHEEL, WHEEL_UP, wheelPlus, spinWheel, wheelEnergies, ITEMS, pickItem, keepBerries, shopOffer, buyItem, maxLosses, canLearn, uniqMoves, moveNames, skipTm, isMew, GATE_FOE, TIER_CHANCE, cardChance, CFG, MAX_TEAM, MAX_FOES, SHINY_RATE, EVENTS, NORMAL_RAR, STONES, GYMS,
    GEIST_LV, skillRein, newRun, minStage, cardStage, cardOpen, EARLY_MAX, earlyRate, GATE, power, rank, curve, offerWindow, makeOffer, applyPick, previewPick, skipPick, trainXp, openBooster, boosterGlow, GLOW_RATE, canReroll, chooseGym, enemies, fightLive, fightDone, abortFight, afterWin, afterLoss, endEvent,
    trader, acceptTrade, wonder, pickSelten, flunschlik, pickEvent, REST, resting, EVENT_PCT, eventPct, legendLevel, newLevel, neuPlus, pickLevel, legendPool, legendMeet, RGB_IDS, bankPlatz, findRoll, FUND, FUND_BON, takeEgg, eiRest, eiSchlupf, EI_RATE, EI_MIN, EI_MAX, EI_GOLD, FIND_RATE, SLOT, SLOT_N, SLOT_WIN, SLOT_ANIM, SLOT_JACK, slotBild, slotNie, SLOT_HP, SLOT_DMG, slotCard, suchtN, suchtOk, slotSucht, slotSyms, spinSlot, slotPack, PREMIUM, slotLearn, idxOf, takeLegend, backLegend, slotOf, putItem, heldFor, moveItem, moveAlt, canGive, canMove, slotSwap, fixBerries, berryTree, berryFree, giveBerry, berriesDone, lootKeys, at, CARE_MIN, CARE_MAX, careMembers, careOk, toCare, careReturn, RIVAL_TALK, rivalTeam, nutzt, typenVon, foeItemN, foeItemOk, rivalEvent, acceptRival, gymFrei, skipGym, afterRival, duel, ROCKET_MONS, isRocketMon, rocketTeam, rocketLoot, rocketEvent, lootThere, giveRocket, fightRocket, afterRocket, addStone, stoneType, stoneTargets, entwicklungVon, vorstufeVon, markEvo, useStone, randomMove, learn
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Cardlocke = api;
})(typeof self !== 'undefined' ? self : this);
