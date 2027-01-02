// Neue Attacken (zwei je Typ): Werte, Texte, passende Pokémon und Verhalten im Kampf. Aussehen: attack-fx4.js
// Jede hat in battle.js die Form (arch) der ähnlichsten alten Attacke, damit Items, Skills und Schilde gleich wirken; neu: Name des eigenen Verhaltens.
// Die Werte hier sind endgültig: Die Aufschläge nach Namen aus battle.js („Schlag“, „Strahl“, „Welle“ …) gelten für sie nicht.
(function (root) {
  const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;
  // mult: Schaden je Treffer (1 = 100 %), dur/tick: Sekunden, r/len/w: Pixel, cdFix: Abklingzeit bei Rückzug 2
  const DEF = {
    // Feuer
    flammenwand: { k: 'fire', n: 'Flammenwand', arch: 'zone', range: 80, r: 44, len: 88, w: 8, dur: 5, tick: 0.5, perTick: true, mult: 0.15, burnAlways: true, typeP: 0, delay: 0.45, vis: 'nWand', cdFix: 8 },
    irrlichter: { k: 'fire', n: 'Irrlichter', arch: 'sphere', range: 105, cnt3: 3, mult: 0.15, brennt: 2, burnAlways: true, typeP: 0, touch: 11, speed: 72, life: 3.5, delay: 0.4, vis: 'nIrr', cdFix: 6.5 },
    // Wasser
    blasenkaefig: { k: 'water', n: 'Blasenkäfig', arch: 'aoe', range: 95, r: 28, hold: 2.5, fang: 0.3, mult: 1.2, knock: 14, from: 'proj', vis: 'nBlase', cdFix: 5.5 },
    wasserduese: { k: 'water', n: 'Wasserdüse', arch: 'zigzag', range: 85, jump: 85, cnt3: 3, leg: 0.24, mult: 0.35, abfall: 0.1, knock: 0, delay: 0.3, w: 12, vis: 'nDuese', cdFix: 3 },
    // Eis
    lawinenkugel: { k: 'ice', n: 'Lawinenkugel', arch: 'sphere', range: 95, mult: 0.7, multEnd: 1.6, weg: 110, wachs: 165, vorn: 21, len: 190, r: 37, burst: 0.6, eis: 2, touch: 12, speed: 42, slowFor: 2, knock: 10, delay: 0.45, vis: 'nLawine', cdFix: 5 },
    auroraschleier: { k: 'ice', n: 'Auroraschleier', arch: 'zone', self: true, r: 100.8, dur: 6, tick: 0.5, perTick: true, mult: 0.05, typeP: 0, delay: 0.35, vis: 'nAurora', cdFix: 10 },
    // Pflanze
    gigasauger: { k: 'grass', n: 'Gigasauger', arch: 'chain', range: 80, reiss: 115, jump: 70, dur: 3, tick: 0.5, mult: 0.25, saug: 0.33, delay: 0.3, vis: 'nSauger', cdFix: 6 },
    pilzspore: { k: 'grass', n: 'Pilzspore', arch: 'aoe', self: true, r: 52, puff: 21, cnt3: 4, dur: 10, mult: 0.65, betaeubt: 1, schlaf: 2, slowFor: 3, delay: 0.35, vis: 'nPilz', cdFix: 5 },
    // Elektro
    donner: { k: 'electric', n: 'Donner', quake: true, arch: 'aoe', range: 125, r: 36, flat: true, chargeT: 2.75, wetterT: 0.75, delay: 0.25, mult: 1.75, stunFor: 2, knock: 0, typeP: 0, vis: 'nDonner', shake: 0.55, cdFix: 7.5 },
    elektroball: { k: 'electric', n: 'Elektroball', arch: 'sphere', range: 105, r: 43, dur: 3, tick: 0.5, perTick: true, mult: 0.15, speed: 55, zug: 0.1, lade: 0.25, platz: 1, pr: 30, knock: 10, delay: 1, vis: 'nBall', shake: 0.18, cdFix: 6.5 },
    // Psycho
    bizarroraum: { k: 'psychic', n: 'Bizarroraum', arch: 'zone', range: 100, r: 53, dur: 5, tick: 0.5, perTick: true, mult: 0.1, zeit: 0.4, delay: 0.5, vis: 'nRaum', cdFix: 18 },
    seitenwechsel: { k: 'psychic', n: 'Seitenwechsel', arch: 'aoe', range: 600, r: 30, mult: 0.6, knock: 0, bubble: 8, spiegelP: 0.3, spiegel: 2.5, delay: 0.45, vis: 'nTausch', cdFix: 7 },
    // Kampf
    ueberwurf: { k: 'fighting', n: 'Überwurf', arch: 'melee', dash: true, range: 34, r: 26, weit: 145, weg3: 80, flug: 0.55, flat: true, mult: 0.2, wucht: 0.8, stunFor: 0.5, vis: 'nWurf', shake: 0.25, cdFix: 5.5 },
    schaufler: { k: 'fighting', n: 'Schaufler', arch: 'dream', range: 100, r: 26, dig: 1.2, mult: 1.4, knock: 13, floatFor: 0.6, delay: 0.3, vis: 'nGrab', shake: 0.3, cdFix: 5 },
    walzer: { k: 'fighting', n: 'Walzer', arch: 'zigzag', rolle: true, range: 110, len: 230, mult: 0.6, jeTreffer: 0.5, speed: 240, touch: 19, knock: 40, delay: 0.4, vis: 'nWalz', cdFix: 5.5 },
    // Finsternis
    schmarotzer: { k: 'dark', n: 'Schmarotzer', arch: 'dream', range: 95, mult: 1, angst: 2, delay: 0.6, vis: 'nSchatten', cdFix: 4 },
    nachtsichel: { k: 'dark', n: 'Nachtsichel', arch: 'sphere', range: 95, len: 105, r: 12, touch: 12, mult: 0.5, full: 0.5, fullEach: true, speed: 190, delay: 0.3, vis: 'nSichel', cdFix: 6.5 },
    // Metall
    ankerschuss: { k: 'metal', n: 'Ankerschuss', arch: 'sphere', range: 110, len: 132, touch: 12.1, mult: 1.5, art: { dhelmise: { mult: 1.8, fuer: 'Moruda' } }, leine: 38, kette: 3, speed: 250, delay: 0.35, vis: 'nAnker', cdFix: 6 },
    klikkdiskus: { k: 'metal', n: 'Klikkdiskus', arch: 'sphere', range: 105, cnt3: 2, prall: 3, touch: 11, mult: 0.2, cdJe: 0.5, boost: true, speed: 150, life: 3.5, delay: 0.4, vis: 'nKlikk', cdFix: 6.5 },
    // Drache
    drachenglut: { k: 'dragon', n: 'Drachenglut', arch: 'zone', self: true, attach: true, r: 78, dur: 2, mult: 0.8, brennP: 0.2, delay: 0.5, vis: 'nGlut', shake: 0.15, cdFix: 7 },
    drachenflug: { k: 'dragon', n: 'Drachenflug', arch: 'zigzag', range: 80, weit: 55, w: 14, flug: 0.5, dur: 3, tick: 0.5, perTick: true, mult: 0.15, typeP: 0, delay: 0.8, vis: 'nFlug', shake: 0.12, cdFix: 7.5 },
    // Spezialattacke von Zygarde (Drachen- und Kampf-Karten), sonst kann sie niemand. nur: für diese Typen eingetragen
    sanktionskern: { k: 'dragon', n: 'Sanktionskern', nur: ['dragon', 'fighting'], ult: true, quake: true, arch: 'zone', range: 110, r: 48, lx: 46, ly: 34, w: 13, zug: 0.24, ruhe: 0.35, mult: 0.5, wucht: 1, typeP: 0, delay: 0.45, vis: 'nKern', shake: 0.45, cdFix: 8 },
    // Zenitstürmer (Jan, 02.01.2027): hat nur das Rayquaza aus dem Event Groudon gegen Kyogre (ohne Eintrag in PASST lost ihn niemand aus).
    // gone: weg aus dem Bild, davon am Ende ziel s Warnung und ab s Sturz; rush: Flug über die Map; nach: so lange nach dem Abflug folgt die Böe, sie braucht boe s; boeM, boeK: ihr Schaden und Rückstoß
    zenit: { k: 'dragon', n: 'Zenitstürmer', ult: true, arch: 'phantom', range: 999, w: 22, delay: 0.5, gone: 1.3, ziel: 0.35, ab: 0.16, rush: 0.4, mult: 1, stunFor: 1, nach: 1, boe: 0.5, wb: 30, boeM: 0.4, boeK: 46, typeP: 0, vis: 'nZenit', shake: 0.3, cdFix: 10 },
    // Farblos
    imitator: { k: 'normal', n: 'Imitator', arch: 'proj', range: 80, mult: 1, nach: 0.9, sprung: 0.3, cdMax: 7.5, vis: 'nImit', cdFix: 4 },
    rueckenwind: { k: 'normal', n: 'Rückenwind', arch: 'zone', range: 100, w: 48, len: 230, tempo: 175, r: 48, mult: 0.4, knock: 10, cdWeg: 0.6, delay: 0.45, vis: 'nWind', cdFix: 7 },
    // Fee
    knuddler: { k: 'fairy', n: 'Knuddler', arch: 'melee', dash: true, range: 34, dur: 1.2, hits: 5, min3: 3, mult: 0.35, wirr: 0.2, typeP: 0, vis: 'nKnuddel', cdFix: 5 },
    regenbogen: { k: 'fairy', n: 'Regenbogenstrahl', arch: 'beam', range: 110, w: 9, chargeT: 1, delay: 0.25, mult: 1, teil: 0.4, r: 55, vis: 'nBogen', cdFix: 5 }
  };
  for (const id in DEF) { DEF[id].neu = id; DEF[id].sig = true; }

  // ---------- Wem passt sie? top = Paradeattacke, gut = passt gut (Arten wie in fit.js). wort: steht so etwas im Namen der echten Attacke auf der Karte, passt sie besonders gut ----------
  const PASST = {
    flammenwand: { top: 'slugma magcargo numel camerupt heatmor turtonator rolycoly carkol coalossal torkoal volcanion armarouge heatran', gut: 'charcadet tepig pignite emboar litten torracat incineroar magmar magmortar groudon fuecoco crocalor charizard entei slowpoke', wort: /fire ?wall|flame wall|wall of|feuerwand|flammenwand|fire spin|feuerwirbel/ },
    irrlichter: { top: 'vulpix ninetales litwick lampent chandelure fennekin braixen delphox skeledirge ceruledge blacephalon', gut: 'houndour houndoom oricorio victini moltres salandit salazzle hisuian typhlosion typhlosion magcargo gouging fire', wort: /will o|irrlicht|foxfire|ghost|geist|spook|wisp/ },
    blasenkaefig: { top: 'azurill marill azumarill popplio brionne primarina poliwag poliwhirl mantyke mantine dewpider araquanid phione manaphy luvdisc finneon lumineon', gut: 'krabby kingler horsea seadra psyduck goldeen wooper quagsire froakie frogadier squirtle surskit staryu tympole palpitoad seismitoad tatsugiri', wort: /bubble(?! beam)|blase|blubber(?!strahl)|soak/ },
    wasserduese: { top: 'staryu starmie buizel floatzel totodile croconaw feraligatr carvanha sharpedo finizen palafin arrokuda barraskewda greninja drizzile inteleon veluza', gut: 'seaking vaporeon wartortle swampert golduck samurott dewott basculin mudkip marshtomp sobble frogadier wishiwashi quaxly quaxwell quaquaval', wort: /aqua jet|wasserdüse|jet|dive|taucher|swim|quick/ },
    lawinenkugel: { top: 'spheal sealeo walrein swinub piloswine mamoswine cubchoo beartic snover abomasnow bergmite avalugg cetoddle cetitan eiscue crabominable', gut: 'delibird vanillite vanillish vanilluxe galarian darumaka galarian darmanitan regice frigibax arctibax baxcalibur glalie snorunt hisuian avalugg dewgong', wort: /avalanche|lawine|snow ?ball|schneeball|ice ball|frostbeule|roll|walz|tumble/ },
    auroraschleier: { top: 'alolan vulpix alolan ninetales amaura aurorus froslass glaceon articuno cryogonal lapras kyurem frosmoth snom suicune', gut: 'regice glalie snorunt jynx vanilluxe arctovish arctozolt seel dewgong castform smoochum chien-pao', wort: /aurora|veil|schleier|mist|nebel|shine|glow/ },
    gigasauger: { top: 'oddish gloom vileplume tangela tangrowth lotad lombre ludicolo carnivine cacnea cacturne roselia roserade snivy servine serperior cottonee whimsicott leafeon', gut: 'bulbasaur ivysaur venusaur bellossom chikorita bayleef meganium sunkern sunflora paras parasect exeggcute maractus pansage simisage dhelmise bounsweet steenee tsareena celebi shaymin zarude wo-chien budew joltik galvantula', wort: /giga ?drain|mega ?drain|absorb|gigasauger|megasauger|leech|egelsamen|drain|saug|siphon/ },
    pilzspore: { top: 'shroomish breloom paras parasect foongus amoonguss morelull shiinotic toedscool toedscruel', gut: 'oddish gloom vileplume bellossom butterfree vivillon hoppip skiploom jumpluff tangela exeggutor cottonee venomoth beautifly', wort: /spore|pilz|mushroom|sleep powder|schlafpuder|stun ?spore/ },
    donner: { top: 'zapdos raikou thundurus zekrom regieleki xurkitree tapu koko electivire ampharos luxray manectric electabuzz magnezone', gut: 'raichu pikachu jolteon elekid mareep flaaffy luxio shinx eelektross rotom vikavolt heliolisk zebstrika zeraora iron hands bellibolt lanturn rotom', wort: /thunder(?! ?(fang|punch|wave|shock))|donner(?!(zahn|schlag|welle|schock))|lightning strike|blitzeinschlag|storm|gewitter/ },
    elektroball: { top: 'pikachu pichu raichu voltorb electrode zapdos electrike manectric plusle minun emolga dedenne pachirisu morpeko wattrel kilowattrel thundurus', gut: 'jolteon joltik galvantula tynamo eelektrik eelektross chinchou lanturn shinx luxio zekrom raikou tapu koko toxel toxtricity zebstrika zeraora iron thorns', wort: /electro ?ball|elektroball|zap cannon|blitzkanone|spark(?!ling)|orb|sphere|kugel|plasma|surge|discharge|ladungsstoß/ },
    bizarroraum: { top: 'slowpoke slowbro slowking bronzor bronzong solosis duosion reuniclus baltoy claydol gothita gothorita gothitelle elgyem beheeyem mr. mime mime jr. unown hoopa', gut: 'abra kadabra alakazam espurr meowstic hatenna hattrem hatterene wobbuffet natu xatu deoxys dusknoir cresselia galarian slowking galarian slowpoke galarian slowbro porygon2 orbeetle espathra', wort: /trick room|bizarro|room|raum|space|time|zeit|wonder/ },
    seitenwechsel: { top: 'abra kadabra alakazam natu xatu ralts kirlia gardevoir inkay malamar mr. mime galarian mr. mime mr. rime hoopa mew uxie mesprit azelf sigilyph', gut: 'gastly haunter gengar misdreavus mismagius espurr meowstic espeon mewtwo deoxys jirachi lunatone solrock claydol hatterene drifloon drifblim dusknoir marshadow hypno drowzee', wort: /ally switch|seitenwechsel|teleport|switch|swap|tausch|warp|wechsel/ },
    ueberwurf: { top: 'machop machoke machamp makuhita hariyama throh sawk stufful bewear pancham pangoro passimian crabrawler emboar', gut: 'poliwrath timburr gurdurr conkeldurr hawlucha heracross clobbopus grapploct falinks hitmonchan mankey primeape annihilape great tusk ursaring kubfu urshifu', wort: /throw|toss|überwurf|seismic|geowurf|armwurf|wurf|submission|überroller|slam|grab/ },
    schaufler: { top: 'sandshrew sandslash diglett dugtrio drilbur excadrill cubone marowak trapinch hippopotas hippowdon phanpy donphan silicobra sandaconda sandile krokorok krookodile mudbray mudsdale wiglett', gut: 'gligar gliscor onix rhyhorn rhydon rhyperior dwebble crustle larvitar nincada great tusk groudon geodude golett barboach whiscash wooper bunnelby diggersby clodsire', wort: /\bdig\b|schaufler|burrow|tunnel|grab|dig up|sand|under|mud/ },
    walzer: { top: 'geodude graveler golem phanpy donphan sandshrew sandslash minior shuckle roggenrola boldore gigalith wormadam', gut: 'onix larvitar pupitar cubone nosepass dwebble crustle rhyhorn rhydon rhyperior regirock hitmontop great tusk silicobra garganacl nacli naclstack hippopotas mudbray stonjourner falinks aerodactyl', wort: /roll|walz|tumble|spin|wheel|kugel/ },
    schmarotzer: { top: 'umbreon sableye nuzleaf shiftry poochyena mightyena inkay malamar impidimp morgrem grimmsnarl scraggy scrafty thievul nickit spiritomb', gut: 'houndour houndoom absol zorua zoroark purrloin liepard hydreigon pangoro obstagoon murkrow honchkrow gengar carvanha cacturne morpeko galarian linoone maschiff mabosstiff', wort: /foul play|schmarotzer|shadow|schatten|steal|copy|torment|payback|gegenstoß|sneak|cheat/ },
    nachtsichel: { top: 'absol weavile sneasel pawniard bisharp kingambit skorupi drapion corphish crawdaunt yveltal sharpedo greninja', gut: 'honchkrow vullaby mandibuzz zoroark croagunk toxicroak krookodile sandile krokorok darkrai mabosstiff guzzlord arbok scyther cacturne gligar chien-pao roaring moon', wort: /night slash|nachthieb|sickle|sichel|boomerang|slash|schlitzer|cut|scythe|blade|klinge/ },
    ankerschuss: { top: 'dhelmise steelix registeel beldum metang metagross probopass empoleon varoom revavroom duraludon archaludon dialga', gut: 'aggron lairon bastiodon copperajah forretress ferrothorn melmetal klefki orthworm honedge doublade perrserker skarmory excadrill cobalion', wort: /anchor|anker|chain|kette|hook|haken|pull|drag|grab|magnet/ },
    klikkdiskus: { top: 'klink klang klinklang magearna togedemaru cufant copperajah meltan melmetal bronzor bronzong genesect pineco forretress', gut: 'magnemite magneton magnezone durant escavalier scizor beldum ferroseed ferrothorn solgaleo jirachi klefki varoom revavroom corviknight gholdengo', wort: /gear|klikk|zahnrad|gang|spin|wheel|rad|disc|disk|gyro/ },
    drachenglut: { top: 'charizard reshiram zekrom kyurem gible gabite garchomp deino zweilous hydreigon turtonator tyrunt tyrantrum druddigon jangmo-o hakamo-o kommo-o regidrago roaring moon', gut: 'salamence dragonite naganadel haxorus frigibax arctibax baxcalibur duraludon archaludon eternatus raging bolt gouging fire cyclizar koraidon miraidon walking wake', wort: /outrage|wutanfall|dragon ?breath|feuerodem|drachenodem|blaze|glut|burn|breath|flare/ },
    drachenflug: { top: 'dragonite swablu altaria rayquaza latias latios salamence noibat noivern dragapult eternatus flygon vibrava reshiram zekrom kyurem', gut: 'dratini dragonair bagon shelgon drampa tatsugiri dreepy drakloak regidrago goodra axew fraxure haxorus kingdra gyarados giratina dialga palkia naganadel appletun flapple garchomp', wort: /fly|flug|flieg|wing|flügel|dive|sturz|sky|himmel|air|breath|odem|atem|blaze|flame|flamme/ },
    sanktionskern: { top: 'zygarde', gut: '' },
    imitator: { top: 'ditto eevee smeargle aipom ambipom chatot kecleon porygon porygon2 porygon-z silvally castform spinda skitty delcatty', gut: 'meowth persian sentret furret glameow purugly audino minccino cinccino komala oranguru indeedee dunsparce tandemaus maushold girafarig stantler lickitung lechonk', wort: /copy|kopie|mimic|mimikry|imitat|metronom|sketch|nachahm|transform|wandler|mirror|copycat/ },
    rueckenwind: { top: 'pidgey pidgeotto pidgeot taillow swellow starly staravia staraptor pidove tranquill unfezant rufflet braviary hoothoot noctowl lugia tornadus pikipek trumbeak toucannon', gut: 'spearow fearow doduo dodrio chatot farfetch\'d swablu altaria drampa bouffalant tauros squawkabilly fletchling fletchinder togekiss aerodactyl archeops', wort: /tail ?wind|rückenwind|gust|windstoß|whirlwind|wirbelwind|\bfly\b|flieg|wing|flügel|air/ },
    knuddler: { top: 'igglybuff jigglypuff wigglytuff cleffa clefairy clefable snubbull granbull cutiefly ribombee swirlix slurpuff fidough dachsbun mimikyu marill azumarill', gut: 'togepi togetic togekiss sylveon milcery alcremie spritzee aromatisse dedenne impidimp morgrem grimmsnarl cottonee whimsicott mr. mime tinkatink tinkatuff tinkaton', wort: /play rough|knuddler|hug|umarm|pound|slap|cuddle|rough|charm|double/ },
    regenbogen: { top: 'xerneas diancie carbink ralts kirlia gardevoir flabébé floette florges tapu lele tapu fini tapu bulu tapu koko magearna zacian comfey togekiss enamorus', gut: 'sylveon clefable clefairy togetic primarina alolan ninetales alcremie iron valiant aromatisse hatterene ribombee whimsicott', wort: /rainbow|regenbogen|prism|dazzling|zauberschein|gleam|light|licht|moonblast|shine/ }
  };
  // Noten für top und gut (sonst 8 und 5). So bekommt jede neue Attacke etwa gleich viele Karten, und die alten Attacken bleiben den meisten Pokémon erhalten
  const NOTE = { walzer: '84', seitenwechsel: '75', schaufler: '53', blasenkaefig: '53', wasserduese: '53', bizarroraum: '63', imitator: '64', lawinenkugel: '53', gigasauger: '74', auroraschleier: '74', ankerschuss: '97', rueckenwind: '95', irrlichter: '96', knuddler: '96', drachenflug: '96', sanktionskern: '9-' };
  // Trägt die neuen Attacken in die Passtabelle ein (fit.js bleibt unverändert, es wird aus Daten erzeugt)
  function fit(FIT) {
    if (FIT.neu) return; FIT.neu = true;
    for (const id in DEF) {
      if (!PASST[id]) continue; // gibt es nur fest vergeben
      for (const k of DEF[id].nur || [DEF[id].k]) { const P = PASST[id], [T, G] = NOTE[id] || '85', top = arten(P.top, FIT.DATA), gut = arten(P.gut, FIT.DATA);
      FIT.IDS[k].push(id); FIT.WORDS[k].push(P.wort || null);
      for (const n in FIT.DATA) { const R = FIT.DATA[n]; if (R[k]) R[k] += top.has(n) ? T : gut.has(n) ? G : '-'; } }
    }
    // Moruda gibt es nur als Pflanzen- und Psycho-Karte: Ankerschuss ist dort seine feste Attacke (onlyMove in battle.js)
    for (const k of ['grass', 'psychic']) { FIT.IDS[k].push('ankerschuss'); FIT.WORDS[k].push(null); for (const n in FIT.DATA) { const R = FIT.DATA[n]; if (R[k]) R[k] += n === 'dhelmise' ? '9' : '-'; } }
  }
  // „alolan vulpix“, „mr. mime“ usw. sind ein Name: immer den längsten nehmen, den es gibt
  function arten(s, D) { const w = s.split(' '), o = new Set(); for (let i = 0; i < w.length;) { let n = 1; for (let j = Math.min(3, w.length - i); j > 1; j--) if (D[w.slice(i, i + j).join(' ')]) { n = j; break; } o.add(w.slice(i, i + n).join(' ')); i += n; } return o; }
  const looks = D => { const o = {}; for (const id in PASST) o[id] = [...arten(PASST[id].top, D)]; return o; };

  // ---------- Texte ----------
  const folge = d => Array.from({ length: d.cnt3 }, (_, i) => Math.max(0.05, d.mult - d.abfall * i)); // Wasserdüse: jeder weitere Gegner bekommt weniger
  // Elektroball: Rückzug 0 bis 4 ergibt Tempo +20, +10, 0, −10, −20 %, Größe −20 bis +20 % und Aufladen 0,5 bis 1,5 s. Die Werte in DEF gelten für Rückzug 2
  function nachRueckzug(d, r) { r = Math.max(0, Math.min(4, r || 0)); const v = d.rz ?? 2, k = (x, y) => (1 + d.zug * x) / (1 + d.zug * y), g = k(r - 2, v - 2); return { ...d, rz: r, speed: d.speed * k(2 - r, 2 - v), r: d.r * g, pr: d.pr * g, gr: 1 + d.zug * (r - 2), delay: d.delay + d.lade * (r - v) }; }
  const takte = d => Math.max(1, Math.round(d.dur / d.tick)); // so viele Treffer in der ganzen Zeit
  function lang(d, pct, num) {
    const m = pct(d.mult), s = x => num(Math.round(x * 100) / 100) + ' s', uz = n => 'Bis zu ' + pct(n * d.mult) + ' Schaden in ' + s(d.dur) + ': ' + n + ' Treffer mit je ' + m, o = [], F = (c, t) => { if (c) o.push(t); };
    switch (d.neu) {
      case 'flammenwand': o.push('Zieht eine Feuerwand quer durch das Ziel, sie steht ' + s(d.dur), uz(takte(d)), 'Verbrennt immer', 'Gegnerische Geschosse und Kugeln verschwinden darin'); break;
      case 'irrlichter': o.push(d.cnt3 + ' Geisterflammen schweben langsam zu verschiedenen Gegnern und folgen ihnen, auch durch Hindernisse', m + ' Schaden je Flamme', '+' + pct(d.brennt - 1) + ' Schaden gegen Gegner, die schon brennen', 'Verbrennt immer'); break;
      case 'blasenkaefig': o.push('Schließt das Ziel ' + s(d.hold) + ' in eine Blase ein: Es schwebt und kann nichts tun', pct(d.fang) + ' Schaden beim Einschließen', 'Trifft dein Team das Ziel vorher, platzt die Blase sofort', m + ' Schaden für alle in der Nähe, wenn sie platzt', 'Rückstoß'); break;
      case 'wasserduese': o.push('Schießt im Wasserstrahl durch bis zu ' + d.cnt3 + ' Gegner nacheinander', m + ' Schaden für den ersten, danach ' + folge(d).slice(1).map(pct).join(' und '), 'Unterwegs kann dich nichts wegstoßen'); break;
      case 'lawinenkugel': o.push('Schneeball rollt langsam geradeaus durch alle Gegner und wird dabei immer größer', m + ' Schaden am Anfang, bis zu ' + pct(d.multEnd) + ' am Ende', 'Am Rand oder an einem Hindernis zerplatzt er: ' + pct(d.burst) + ' davon für alle in der Nähe, friert ' + s(d.eis) + ' ein', 'Verlangsamt ' + s(d.slowFor), 'Rückstoß'); break;
      case 'auroraschleier': o.push('Polarlicht breitet sich um dich aus und bleibt ' + s(d.dur) + ' lang an dieser Stelle', 'Eigene Pokémon darin (auch du): Schild, erleiden 30 % weniger Schaden', 'Lichtstrahlen treffen jeden Gegner darin', uz(takte(d))); break;
      case 'gigasauger': o.push('Ranke saugt sich ' + s(d.dur) + ' lang am Ziel fest', uz(takte(d)), 'Heilt dich um ' + pct(d.saug) + ' des Schadens', 'Reißt, wenn das Ziel zu weit wegkommt. Wird es besiegt, springt sie auf den nächsten Gegner über'); break;
      case 'pilzspore': o.push('Lässt ' + d.cnt3 + ' kleine Pilze um dich wachsen, sie bleiben ' + s(d.dur) + ' stehen. Jeder Einsatz bringt neue dazu', 'Ein Pilz platzt, wenn ein Gegner nahe kommt: ' + m + ' Schaden', 'Dazu ein zufälliger Effekt, an der Farbe zu erkennen: betäubt ' + s(d.betaeubt) + ' (gelb), schläfert ' + s(d.schlaf) + ' ein (lila), lähmt (orange) oder verlangsamt ' + s(d.slowFor) + ' (blau)'); break;
      case 'donner': o.push('Ein gewaltiger Blitz schlägt beim Ziel ein und trifft alle in großer Fläche', 'Lädt ' + s(d.chargeT + d.delay) + ' auf, bei Regen oder Gewitter nur ' + s(d.wetterT + d.delay), m + ' Schaden', 'Betäubt ' + s(d.stunFor), 'Lähmt'); break;
      case 'elektroball': o.push('Große Blitzkugel schwebt langsam auf Gegner zu, auch über Hindernisse', d.rz == null ? 'Viel Rückzug macht sie größer, aber langsamer: 20 % kleiner und schneller bei 0, 20 % größer und langsamer bei 4. Lädt ' + s(d.delay - 2 * d.lade) + ' bis ' + s(d.delay + 2 * d.lade) + ' auf' : 'Lädt ' + s(d.delay) + ' auf' + (d.rz === 2 ? '' : '. Durch deinen Rückzug ' + pct(d.zug * Math.abs(d.rz - 2)) + (d.rz > 2 ? ' größer und langsamer' : ' kleiner und schneller')), 'Ihre Blitze treffen alle Gegner in der Nähe gleichzeitig. ' + uz(takte(d)), 'Am Ende platzt sie: ' + pct(d.platz) + ' Schaden für alle in der Nähe', 'Rückstoß'); break;
      case 'bizarroraum': o.push('Raum für ' + s(d.dur) + ', in dem die Zeit anders läuft', 'Gegner darin: Abklingzeiten laufen ' + pct(d.zeit) + ' langsamer', 'Eigene Pokémon darin (auch du): Abklingzeiten laufen ' + pct(d.zeit) + ' schneller', uz(takte(d))); break;
      case 'seitenwechsel': o.push('Unbegrenzte Reichweite. Du tauschst mit dem Ziel den Platz, an beiden Stellen explodiert Psychokraft', m + ' Schaden für alle in der Nähe, jeder wird einmal getroffen', 'Lähmt', 'Projektilschild für dich', pct(d.spiegelP) + ' Chance: Angriffe auf dich treffen ' + s(d.spiegel) + ' lang den Angreifer statt dich'); break;
      case 'ueberwurf': o.push('Stürmt auf ein Ziel zu und wirft es weit auf den nächsten anderen Gegner', m + ' Schaden beim Packen', pct(d.wucht) + ' Schaden beim Aufprall für alle in der Nähe', 'Betäubt beim Aufprall ' + s(d.stunFor)); break;
      case 'schaufler': o.push('Gräbt sich ' + s(d.dig) + ' lang ein (nicht angreifbar) und bricht unter dem Ziel hervor, Fläche um dich', m + ' Schaden', 'Lässt Gegner ' + s(d.floatFor) + ' schweben'); break;
      case 'walzer': o.push('Wird zur Steinkugel und rollt einmal weit geradeaus, immer schneller', 'Trifft jeden Gegner auf dem Weg und stößt ihn zur Seite', m + ' Schaden beim ersten Treffer, jeder weitere macht ' + pct(d.jeTreffer) + ' mehr: ' + [1, 2].map(i => pct(d.mult + d.jeTreffer * i)).join(', ') + ' und so weiter', 'Leichte Hindernisse schiebt sie weg oder bricht hindurch, an schweren und am Rand zerspringt sie', 'Unterwegs kann dich nichts wegstoßen'); break;
      case 'schmarotzer': o.push('Der eigene Schatten des Ziels greift es von hinten an', 'Das Ziel erleidet ' + m + ' seines eigenen Schadenswerts', 'Angst ' + s(d.angst)); break;
      case 'nachtsichel': o.push('Sichel fliegt durch alle Gegner und Hindernisse und kehrt im Flug zu dir zurück', m + ' Schaden je Treffer, auf dem Hinweg und auf dem Rückweg', pct(d.full) + ' Chance je Treffer auf Volltreffer'); break;
      case 'ankerschuss': o.push('Bemooster Anker an einer Kette zieht den ersten Gegner auf seinem Weg zu dir heran', m + ' Schaden' + (d.art && !d.fuer ? ' (bei Moruda ' + pct(d.art.dhelmise.mult) + ')' : ''), 'Hält ' + s(d.kette) + ' fest'); break;
      case 'klikkdiskus': o.push(d.cnt3 + ' Zahnräder prallen von Gegnern, Hindernissen und dem Arenarand ab und fliegen zum nächsten Gegner weiter', m + ' Schaden je Treffer', 'Jedes Zahnrad prallt bis zu ' + d.prall + '-mal ab', 'Jeder getroffene Gegner: −' + s(d.cdJe) + ' Abklingzeit dieser Attacke, einmal je Einsatz', 'Danach Temposchub'); break;
      case 'drachenglut': o.push('Drachenfeuer dreht sich in ' + s(d.dur) + ' einmal ganz um dich herum, trifft jeden Gegner einmal', m + ' Schaden', 'Du bleibst dabei stehen. Eine Betäubung bricht es ab', pct(d.brennP) + ' Chance: verbrennt'); break;
      case 'imitator': o.push('Setzt die letzte Attacke eines Gegners ein, am liebsten die des Ziels, mit ' + pct(d.nach) + ' ihres Schadens', 'Sehr starke Attacken und Schilde kann sie nicht nachmachen', 'Gibt es nichts nachzumachen: Stern auf das Ziel, ' + m + ' Schaden'); break;
      case 'drachenflug': o.push('Steigt ' + s(d.delay) + ' auf und fliegt dann über das Ziel hinweg, im Flug kann dich nichts wegstoßen', 'Dein Drachenfeuer setzt den Boden darunter in Brand. ' + uz(takte(d)), 'Der brennende Boden verbrennt immer'); break;
      case 'zenit': o.push('Fliegt ' + s(d.gone) + ' lang hoch aus dem Bild (nicht angreifbar), stürzt herab und schießt einmal quer über die ganze Arena', m + ' Schaden für alle auf der Bahn, betäubt ' + s(d.stunFor), s(d.nach) + ' später fegt ein Windstoß über dieselbe Bahn: ' + pct(d.boeM) + ' Schaden und starker Rückstoß zur Seite'); break;
      case 'sanktionskern': o.push('Ein Strahl brennt ein riesiges Z unter dem Ziel in den Boden, dann explodiert die ganze Linie', m + ' Schaden vom Strahl, ' + pct(d.wucht) + ' von der Explosion', 'Die Explosion löscht Schilde getroffener Gegner und jede gegnerische Zone, Falle und Kugel, die das Z berührt'); break;
      case 'rueckenwind': o.push('Breite Windfront weht hinter dir los und durch die Arena', m + ' Schaden', 'Temposchub für alle eigenen Pokémon (auch du)', 'Eigene Pokémon, über die sie weht (auch du): −' + s(d.cdWeg) + ' Abklingzeit', 'Leichter Rückstoß'); break;
      case 'knuddler': o.push('Stürmt auf ein Ziel zu und rauft ' + s(d.dur) + ' lang mit ihm, dabei kann es nichts tun', 'Bis zu ' + pct(d.hits * d.mult) + ' Schaden in ' + s(d.dur) + ': ' + d.min3 + ' bis ' + d.hits + ' Treffer mit je ' + m, pct(d.wirr) + ' Chance danach: verwirrt'); break;
      case 'regenbogen': o.push('Weißer Strahl auf das Ziel. Dort bricht er in bunte Strahlen, sie treffen jeden Gegner, der im Halbkreis hinter oder neben dem Ziel steht', 'Lädt ' + s((d.chargeT || 0) + d.delay) + ' auf', m + ' Schaden für das Ziel, ' + pct(d.teil) + ' für jeden weiteren'); break;
    }
    return o;
  }
  function kurz(d, pct, s) {
    const m = pct(d.mult), T = d.tick ? m + ' je Treffer' : m;
    return {
      flammenwand: () => ['wer durch die Feuerwand geht, ' + s(d.dur), T, ['verbrennt immer', 'hält Geschosse auf']],
      irrlichter: () => ['bis zu ' + d.cnt3 + ' Gegner', m + ' je Flamme', ['verbrennt immer', '+' + pct(d.brennt - 1) + ' Schaden gegen Brennende']],
      blasenkaefig: () => ['ein Ziel, dann alle daneben', pct(d.fang) + ' + Platzen ' + m, ['schließt ' + s(d.hold) + ' ein']],
      wasserduese: () => ['bis zu ' + d.cnt3 + ' Gegner nacheinander', folge(d).map(pct).join(', '), []],
      lawinenkugel: () => ['alle auf dem Weg, platzt am Ende', m + ' bis ' + pct(d.multEnd), ['wächst beim Rollen', 'friert beim Platzen ' + s(d.eis) + ' ein']],
      auroraschleier: () => ['alle im Polarlicht um dich, ' + s(d.dur), T, ['Schild für eigene Pokémon darin']],
      gigasauger: () => ['ein Ziel, ' + s(d.dur), T, ['heilt dich um ' + pct(d.saug) + ' des Schadens']],
      pilzspore: () => ['wer den Pilzen nahe kommt', m + ' je Pilz', ['betäubt, schläfert ein, lähmt oder verlangsamt']],
      donner: () => ['große Fläche beim Ziel', m, ['betäubt ' + s(d.stunFor), 'lähmt', 'bei Regen und Gewitter schneller']],
      elektroball: () => ['alle in der Nähe der Kugel, ' + s(d.dur), T, ['platzt am Ende: ' + pct(d.platz)]],
      bizarroraum: () => ['Fläche, ' + s(d.dur), T, ['Abklingzeiten: Gegner langsamer, Team schneller']],
      seitenwechsel: () => ['alle nahe dem Ziel und nahe dir', m, ['tauscht den Platz mit dem Ziel', 'lähmt', 'Projektilschild', pct(d.spiegelP) + ' Chance: wirft ' + s(d.spiegel) + ' Angriffe zurück']],
      ueberwurf: () => ['ein Ziel, dann alle am Aufprall', m + ' + Aufprall ' + pct(d.wucht), ['wirft das Ziel auf andere', 'betäubt ' + s(d.stunFor)]],
      schaufler: () => ['alle um das Ziel', m, ['du bist ' + s(d.dig) + ' nicht angreifbar', 'lässt Gegner ' + s(d.floatFor) + ' schweben']],
      walzer: () => ['alle auf dem Weg, weit geradeaus', m + ', je Treffer +' + pct(d.jeTreffer), ['stößt zur Seite', 'schiebt leichte Hindernisse weg']],
      schmarotzer: () => ['ein Ziel, von hinten', m, ['zählt mit dem Schadenswert des Ziels', 'Angst ' + s(d.angst)]],
      nachtsichel: () => ['alle auf dem Weg, zweimal', m + ' je Treffer', [pct(d.full) + ' Volltreffer']],
      ankerschuss: () => ['erster Gegner auf dem Weg', m, ['zieht heran', 'hält ' + s(d.kette) + ' fest']],
      klikkdiskus: () => [d.cnt3 + ' Zahnräder, springen von Gegner zu Gegner', m + ' je Treffer', ['prallen bis zu ' + d.prall + '-mal ab', 'je Gegner −' + s(d.cdJe) + ' Abklingzeit', 'Temposchub']],
      drachenglut: () => ['alle im großen Kreis um dich', m, [pct(d.brennP) + ': verbrennt']],
      imitator: () => ['wie die nachgemachte Attacke', pct(d.nach) + ' der nachgemachten Attacke', ['setzt die letzte Attacke eines Gegners ein']],
      drachenflug: () => ['alle auf der Flugbahn', T, ['verbrennt immer', 'Boden brennt ' + s(d.dur)]],
      zenit: () => ['alle auf der Bahn quer über die Arena', m + ' + Windstoß ' + pct(d.boeM), ['betäubt ' + s(d.stunFor), 'starker Rückstoß']],
      sanktionskern: () => ['alle auf dem Z unter dem Ziel', m + ' + Explosion ' + pct(d.wucht), ['löscht Schilde', 'löscht Zonen und Fallen']],
      rueckenwind: () => ['alle vor dir, breite Bahn', m, ['ganzes Team: Temposchub', 'Team in der Bahn: −' + s(d.cdWeg) + ' Abklingzeit']],
      knuddler: () => ['ein Ziel, ' + s(d.dur), m + ' je Treffer', ['Ziel kann nichts tun', pct(d.wirr) + ': verwirrt']],
      regenbogen: () => ['ein Ziel und alle dahinter', m + ', weitere ' + pct(d.teil), []]
    }[d.neu]();
  }

  // ---------- Verhalten im Kampf: Methoden für Sim. H = Helfer aus battle.js ----------
  // this.neu: laufende Attacken { n: Name, a: Anwender, def, k, t0, until, x, y … }. attach: hängt am Körper und endet mit dem Anwender
  function install(Sim, H) {
    const { dist, ell, inShape, fxDur, unmoved, BOOST, boosted, cdFor, CD_GRUND, lineWalk } = H;
    const FEST = new Set(['wall', 'gmauer', 'gring', 'zaun', 'twall', 'barr', 'stall', 'rack', 'slamp', 'lantern', 'koralle', 'vine', 'kettle']), leicht = r => r.maxHp > 0 && r.maxHp <= 100 && !r.only && !r.secret && !r.stop; // Walzer: leichte Hindernisse, FEST: verankert, brechen an Ort und Stelle
    const near = (sim, a, p, r = Infinity, not = () => false) => sim.foesOf(a).filter(f => !f.sh && !not(f) && dist(f, p) <= r).sort((f, g) => dist(f, p) - dist(g, p));
    const hold = (f, u) => { f.st.stun = Math.max(f.st.stun || 0, u); f.st.root = Math.max(f.st.root || 0, u); f.dash = null; };
    const hit = (sim, o, f, m, e) => sim.hitUnit(o.a, f, (o.base ?? o.a.dmg) * m * (o.mul || 1), o.def, { fx: 0.5, small: true, ...e });
    const weg = (f, s) => { if (f.next < Infinity) f.next -= s; if (f.moves.length > 1) for (const m of f.moves) if (m.next < Infinity) m.next -= s; }; // Abklingzeiten kürzen
    const matt = (sim, f, s) => { if (!f.alive || sim.magOn(f)) return; if (!(f.st.tired > sim.t)) sim.events.push({ e: 'tired', f, x: f.x, y: f.y, t: sim.t }); f.st.tired = Math.max(f.st.tired || 0, sim.t + fxDur(f, s)); };
    const TUN = {
      flammenwand(o, dt) { // steht quer zur Schussrichtung; wer sie berührt, brennt
        const t = this.t, d = o.def, an = (x, y, w) => { const rx = x - o.x, ry = (y - o.y) / 0.75, q = rx * o.vx + ry * o.vy; return Math.abs(q) <= o.L && Math.abs(rx * o.vy - ry * o.vx) <= w; };
        for (const f of this.foesOf(o.a)) if (an(f.x, f.y, d.w) && !(o.last.get(f) > t - d.tick + 0.01)) { o.last.set(f, t); if (hit(this, o, f, d.mult, { fx: 0, area: true, tick: true }) > 0 && f.alive && !this.magOn(f)) this.burnUp(f, o.a); }
        const brennt = (x, y) => this.events.push({ e: 'strike', def: d, vis: 'nBrannt', k: 'fire', x, y, r: 12, t, small: true });
        for (let i = this.pending.length - 1; i >= 0; i--) { const p = this.pending[i], D = p.def; if (!D || !(D.arch === 'proj' || D.from === 'proj' && ['aoe', 'zone', 'trap'].includes(D.arch)) || !p.c || t < p.t0 + (D.arch === 'proj' ? 0 : 0.15) || !this.isFoe(o.a, p.a)) continue; const q = Math.min(1, (t - p.t0) / (p.at - p.t0 || 1)), x = p.ax + (p.x - p.ax) * q, y = p.ay + (p.y - p.ay) * q; if (an(x, y, 9)) { this.pending.splice(i, 1); this.events.push({ e: 'shotCut', c: p.c }); brennt(x, y); } }
        for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; if (this.isFoe(o.a, s.a) && an(s.x, s.y, 9)) { this.shots.splice(i, 1); brennt(s.x, s.y); } }
        for (let i = this.rings.length - 1; i >= 0; i--) { const s = this.rings[i], q = (t - s.t0) / (s.land - s.t0 || 1); if (s.on || q <= 0 || q >= 1 || !this.isFoe(o.a, s.a)) continue; const x = s.x0 + (s.f.x - s.x0) * q, y = s.y0 + (s.f.y - s.y0) * q; if (an(x, y, 9)) { this.rings.splice(i, 1); brennt(x, y); } }
        for (const s of this.neu) if (s.flug && !s.aus && this.isFoe(o.a, s.a) && an(s.x, s.y, 9)) { s.aus = true; brennt(s.x, s.y); }
        if (this.env && !(o.env > t)) { o.env = t + 0.5; for (const q of [-0.8, -0.3, 0.3, 0.8]) this.env.touch('fire', o.x + o.vx * o.L * q, o.y + o.vy * o.L * q * 0.75, 7, o.a); }
      },
      irrlichter(o, dt) {
        const t = this.t, d = o.def; if (t < o.t0) return; if (!o.f || !o.f.alive || o.f.sh || !this.isFoe(o.a, o.f)) o.f = near(this, o.a, o)[0]; if (t > o.until) return true;
        if (o.f) { const l = dist(o.f, o) || 1, w = Math.min(1, dt * 5), x = o.ux * (1 - w) + (o.f.x - o.x) / l * w, y = o.uy * (1 - w) + (o.f.y - o.y) / l * w, n = hyp(x, y) || 1; o.ux = x / n; o.uy = y / n; }
        return this.neuFlug(o, dt, d.speed * Math.min(1, 0.35 + (t - o.t0) * 1.3), () => {
          const f = this.foesOf(o.a).find(f => !f.sh && ell(f.x, f.y, o.x, o.y) <= d.touch); if (!f) return false;
          const an = f.st.burn && f.st.burn.until > t; this.events.push({ e: 'strike', def: d, vis: 'nIrrHit', k: 'fire', x: f.x, y: f.y, r: 13, t, small: true });
          if (hit(this, o, f, d.mult * (an ? d.brennt : 1), { fx: 0 }) > 0 && f.alive && !this.magOn(f)) this.burnUp(f, o.a); if (this.env) this.env.touch('fire', f.x, f.y, 6, o.a, d); return true;
        });
      },
      blasenkaefig(o) {
        const t = this.t, f = o.f, d = o.def; if (f.alive && !f.sh && t < o.until && !(o.platzt && t > o.t0 + 0.35)) { o.x = f.x; o.y = f.y; return; }
        if (f.cage === o) { f.cage = null; if (f.alive) { f.floatUntil = Math.min(f.floatUntil || 0, t); f.liftUntil = Math.min(f.liftUntil || 0, t); } }
        this.events.push({ e: 'strike', def: d, vis: 'nBlaseHit', k: 'water', x: o.x, y: o.y, r: d.r, t }); this.area(o.a, o.x, o.y, d.r, d.mult, d.knock, d); return true;
      },
      wasserduese(o) { // je Strecke ein Gegner
        const t = this.t, a = o.a, d = o.def; if (!a.alive || a.sh) return true; if (t < o.at) return;
        const g = o.f; if (g) { o.fertig.add(g); if (g.alive && dist(g, a) <= 24) { this.events.push({ e: 'strike', def: d, vis: 'nDueseHit', k: 'water', x: g.x, y: g.y, ux: o.ux, uy: o.uy, r: 14, t, small: true }); hit(this, o, g, folge(d)[o.fertig.size - 1], { fx: 0.8 }); this.knock(g, o.ux, o.uy, d.knock, a); if (this.env) this.env.touch('water', g.x, g.y, 8, a, d); } if (!a.alive) return true; }
        const z = o.fertig.size >= d.cnt3 ? null : o.fertig.size ? near(this, a, a, d.jump, f => o.fertig.has(f))[0] : (o.b.alive && !o.b.sh ? o.b : near(this, a, a)[0]);
        a.dash = null; if (!z) { a.busyUntil = a.flyUntil = t; a.lungeT = 0; return true; }
        const l = dist(z, a) || 1, ux = (z.x - a.x) / l, uy = (z.y - a.y) / l, [x, y] = this.clampXY(z.x + ux * 9, z.y + uy * 9, 0.98); o.f = z; o.ux = ux; o.uy = uy; o.at = t + d.leg;
        a.kb = null; a.holdUntil = 0; a.st.root = 0; a.dash = { x, y, until: o.at }; a.flyUntil = a.busyUntil = o.at + 0.05; a.lungeT = t; a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
        this.events.push({ e: 'neuStrich', vis: 'nDuese', k: 'water', x: a.x, y: a.y, x2: x, y2: y, rush: d.leg, f: a, t });
      },
      walzer(o, dt) { // big: Biankas Miltank hat eine doppelt so große Kugel. Eine lange Bahn geradeaus: wird immer schneller, stößt Gegner und leichte Hindernisse zur Seite
        const t = this.t, a = o.a, d = o.def, big = a.kugel || 1, ende = () => { if (a.alive && !a.sh) { a.dash = a.cell = null; a.busyUntil = a.flyUntil = a.holdUntil = t; a.lungeT = 0; } if (a.rolle) this.events.push({ e: 'strike', def: d, vis: 'nWalzEnde', k: 'fighting', x: a.x, y: a.y, r: (17 + o.glut) * big, o, t, small: true, shake: 0.12 }); a.rolle = null; return true; };
        if (!a.alive || a.sh || a.item !== 'heavy' && (a.st.stun > t || a.st.sleep > t)) return ende();
        if (o.len != null && (!a.rolle || a.rolle.o !== o)) return true; // von einem neuen Walzer abgelöst
        if (o.len == null) { const z = o.b.alive && !o.b.sh ? o.b : near(this, a, a)[0] || o.b, l = dist(z, a); if (l > 1) { o.ux = (z.x - a.x) / l; o.uy = (z.y - a.y) / l; } /* ohne Ziel: dorthin, wo es zuletzt stand */ o.len = this.walzWeg(a, o.ux, o.uy, d.len); a.rolle = { t0: t, o }; }
        a.kb = a.dash = null; a.st.root = 0; a.holdUntil = a.flyUntil = a.busyUntil = t + 0.12;
        const kraft = () => d.mult + d.jeTreffer * o.zahl, seite = q => Math.sign((q.x - a.x) * -o.uy + (q.y - a.y) * o.ux) || (this.rnd() < 0.5 ? -1 : 1), stoss = (x, y) => { const i = Math.min(4, Math.round(o.glut)); o.trafT = t; this.events.push({ e: 'strike', def: d, vis: 'nWalzHit', k: 'fighting', x, y, ux: o.ux, uy: o.uy, r: (13 + i * 2.5) * (big > 1 ? 1.4 : 1), i, t, small: i < 3 && big === 1, shake: 0.05 + i * 0.05 }); };
        const weg = d.speed * Math.min(1, 0.25 + (t - a.rolle.t0) * 1.3) * dt, n = Math.max(1, Math.ceil(weg / 5)), q = weg / n;
        for (let j = 0; j < n; j++) {
          if (o.way >= o.len) return ende(); const s = Math.min(q, o.len - o.way); a.x += o.ux * s; a.y += o.uy * s; o.way += s; o.glut = 4 * Math.min(1, o.way / 150);
          for (const f of this.foesOf(a)) if (!o.hit.has(f) && !f.sh && ell(f.x, f.y, a.x, a.y) <= d.touch * big) {
            o.hit.add(f); stoss(f.x, f.y); const m = seite(f); hit(this, o, f, kraft(), { fx: 0.8, area: true }); o.zahl++; if (f.alive) this.knock(f, -o.uy * m * 0.9 + o.ux * 0.44, o.ux * m * 0.9 + o.uy * 0.44, d.knock, a); if (!a.alive || a.sh) return ende();
          }
          for (const r of [...this.rocks]) { // nur was vor der Kugel liegt
            if (o.hit.has(r) || r.kind === 'turm' || !(r.until > t) || ell(r.x, r.y, a.x, a.y) > r.r + 9 * (leicht(r) ? big : 1) || (r.x - a.x) * o.ux + (r.y - a.y) * o.uy <= 0) continue; if (r.low && !(r.hp > 0)) continue; o.hit.add(r); stoss(r.x, r.y);
            if (!leicht(r)) { this.hitObst(r, a.dmg * kraft(), a, 'fighting'); if (r.hp > 0 || !(r.maxHp > 0)) return ende(); continue; }
            if (!this.walzSchub(r, o, seite(r))) this.hitObst(r, 999, a, 'fighting');
          }
          if (this.env && (o.tq += s) > 16) { o.tq = 0; this.env.touch('fighting', a.x, a.y, 9, a, d); }
        }
      },
      lawinenkugel(o, dt) {
        const t = this.t, d = o.def, u = Math.min(1, o.way / d.weg); o.r = 4.5 + 18.5 * Math.min(1, o.way / d.wachs); const m = d.mult + (d.multEnd - d.mult) * u;
        const zu = () => { this.events.push({ e: 'strike', def: d, vis: 'nLawineHit', k: 'ice', x: o.x, y: o.y, r: d.r, t, shake: 0.2 }); const L = this.foesOf(o.a).filter(f => ell(f.x, f.y, o.x, o.y) <= d.r).map(f => [f, f.hp + (f.barrier || 0)]); this.area(o.a, o.x, o.y, d.r, m * d.burst * (o.mul || 1), d.knock, d); for (const [f, h] of L) if (f.alive && f.hp + (f.barrier || 0) < h) this.iceUp(f, d.eis, o.a); };
        return this.neuFlug(o, dt, d.speed * Math.min(1, 0.12 + (t - o.t0) * 1.6), q => { // kommt langsam ins Rollen
          o.way += q; const R = o.rocks = o.rocks || this.neuFels(o.x, o.y, o.r); if (o.rocks) { this.hitObst(R, o.a.dmg * m, o.a, 'ice'); zu(); return true; }
          if (o.way > d.len || (o.way > 12 && !inShape(this.arena.feet, o.x, o.y))) { [o.x, o.y] = this.clampXY(o.x, o.y, 0.99); zu(); return true; }
          for (const f of this.foesOf(o.a)) if (!o.hit.has(f) && ell(f.x, f.y, o.x, o.y) <= o.r + 5) { o.hit.add(f); if (hit(this, o, f, m, { fx: 0.8 }) > 0) this.slow(o.a, f, d.slowFor); this.knock(f, o.ux, o.uy, d.knock, o.a); this.events.push({ e: 'neuPuff', k: 'ice', x: f.x, y: f.y, t }); }
          if (this.env && (o.tq = (o.tq || 0) + q) > 16) { o.tq = 0; this.env.touch('ice', o.x, o.y, o.r, o.a, d); } return false;
        });
      },
      auroraschleier(o) {
        const t = this.t, d = o.def; for (const f of this.alive()) if ((f === o.a || (this.sides && f.team === o.a.team)) && !f.sh && ell(f.x, f.y, o.x, o.y) <= o.r) f.st.shield = Math.max(f.st.shield || 0, t + 0.3);
        if (t < o.next) return; o.next += d.tick; o.puls = t; if (this.env) this.env.touch('ice', o.x, o.y, o.r * 0.6, o.a);
        for (const f of this.foesOf(o.a)) if (ell(f.x, f.y, o.x, o.y) <= o.r && hit(this, o, f, d.mult, { fx: 0, quiet: true, area: true, tick: true }) > 0) this.events.push({ e: 'strike', def: d, vis: 'nAuroraHit', k: 'ice', x: f.x, y: f.y, r: 12, t, small: true });
      },
      gigasauger(o) {
        const t = this.t, d = o.def, a = o.a; if (a.sh) return true;
        if (!o.f.alive || o.f.sh) { const g = near(this, a, o.f, d.jump)[0]; if (!g) return true; o.f = g; o.t1 = t; }
        if (dist(o.f, a) > d.reiss) return true; o.x = o.f.x; o.y = o.f.y;
        if (t < o.next) return; o.next += d.tick; o.puls = t; const had = o.f.hp + (o.f.barrier || 0), q = Math.min(had, hit(this, o, o.f, d.mult, { fx: 0.5, tick: true })); if (q > 0 && a.alive) this.heal(a, Math.max(1, Math.round(q * d.saug)), a); if (this.env) this.env.touch('grass', o.x, o.y, 6, a);
      },
      pilzspore(o) { // stehen einfach da, niemand weicht ihnen aus
        const t = this.t, d = o.def; let da = false; if (t > o.t0 + d.dur) return true;
        for (const p of o.L) {
          if (!p.on) continue; if (t < o.t0 + 0.4 || !this.foesOf(o.a).some(f => ell(f.x, f.y, p.x, p.y) <= 16)) { da = true; continue; }
          p.on = false; this.events.push({ e: 'strike', def: d, vis: 'nPilzHit', k: 'grass', x: p.x, y: p.y, r: d.puff, art: p.art, t, small: true }); if (this.env) this.env.touch('grass', p.x, p.y, d.puff * 0.7, o.a);
          for (const f of this.foesOf(o.a)) if (ell(f.x, f.y, p.x, p.y) <= d.puff && hit(this, o, f, d.mult, { area: true }) > 0 && f.alive && !this.magOn(f)) { if (p.art === 0) hold(f, t + fxDur(f, d.betaeubt)); else if (p.art === 1) this.sleep(f, fxDur(f, d.schlaf), o.a); else if (p.art === 2) this.paralyze(f, undefined, o.a); else this.slow(o.a, f, d.slowFor); }
        }
        return !da;
      },
      elektroball(o, dt) { // schwebt zum nächsten Gegner und bleibt kurz vor ihm stehen, damit die Karte frei bleibt (in Bodenmaßen wie die Treffer, sonst reicht die Explosion nach oben und unten nicht hin)
        const t = this.t, d = o.def, z = near(this, o.a, o)[0], n = hyp(o.ux, o.uy) || 1; if (z) { const l = dist(z, o) || 1, w = Math.min(1, dt * 3); o.ux += ((z.x - o.x) / l - o.ux) * w; o.uy += ((z.y - o.y) / l - o.uy) * w; o.v = Math.max(0, Math.min(1, (ell(z.x, z.y, o.x, o.y) - 25 * (d.gr || 1)) / 12)); } else o.v = 0.4;
        const s = d.speed * o.v * Math.min(1, 0.3 + (t - o.t0) * 2) * dt / n; [o.x, o.y] = this.clampXY(o.x + o.ux * s, o.y + o.uy * s); // ohne Faktor: clampXY mit m < 1 zieht in eckigen Arenen auch von drinnen jedes Bild zur Mitte
        if (o.i < takte(d) && t >= o.next) { o.next += d.tick; o.i++; o.puls = t; o.B = []; for (const f of this.foesOf(o.a)) if (!f.sh && ell(f.x, f.y, o.x, o.y) <= d.r) { o.B.push({ f, x: f.x, y: f.y }); hit(this, o, f, d.mult, { tick: true, area: true }); } if (this.env) this.env.touch('electric', o.x, o.y, 12, o.a, d); }
        if (t < o.t0 + d.dur) return; this.events.push({ e: 'strike', def: d, vis: 'nBallHit', k: 'electric', x: o.x, y: o.y, r: d.pr, t, shake: d.shake, big: true }); this.area(o.a, o.x, o.y, d.pr, d.platz, d.knock, { ...d, flat: true }); return true;
      },
      bizarroraum(o, dt) {
        const t = this.t, d = o.def, tick = t >= o.next; if (tick) { o.next += d.tick; if (this.env) this.env.touch('psychic', o.x, o.y, o.r * 0.7, o.a); }
        for (const f of this.alive()) { if (f.sh || ell(f.x, f.y, o.x, o.y) > o.r) continue; const foe = this.isFoe(o.a, f); if (foe) { if (!this.magOn(f)) this.pauseCd(f, dt * d.zeit * (f.elite ? 0.25 : 1)); if (tick) hit(this, o, f, d.mult, { fx: 0.25, quiet: true, area: true, tick: true }); } else if (f === o.a || this.sides) this.pauseCd(f, -dt * d.zeit); }
      },
      schaufler(o, dt) { // unter der Erde: folgt dem Ziel, taucht dort auf
        const t = this.t, a = o.a, d = o.def; if (!a.alive || !a.sh || !a.sh.dig) return true;
        if (!o.b.alive || o.b.sh) o.b = near(this, a, o)[0] || o.b; const l = dist(o.b, o), s = Math.min(l, Math.max(85, l / Math.max(0.1, o.until - t - 0.15)) * dt);
        if (t > o.t0 + 0.3 && l > 1) { const [x, y] = this.clampXY(o.x + (o.b.x - o.x) / l * s, o.y + (o.b.y - o.y) / l * s); o.x = x; o.y = y; if (!this.env || this.env.free(x, y)) { a.sh.x = x; a.sh.y = y; } }
        if (t < o.until) return; const { x, y } = a.sh; a.sh = null; a.x = x; a.y = y; a.riseT = null; a.kb = a.dash = null; a.busyUntil = 0; a.leapT0 = t; a.leapT1 = t + 0.3; a.cell = null; a.track = 0; a.retgt = 0;
        this.events.push({ e: 'strike', def: d, vis: 'nGrabHit', k: 'fighting', x, y, r: d.r, t, shake: d.shake, big: true }); if (!this.area(a, x, y, d.r, d.mult, d.knock, d)) this.events.push({ e: 'miss', a, b: o.b, k: 'fighting', x, y, t, quiet: true }); return true;
      },
      nachtsichel(o, dt) {
        const t = this.t, d = o.def, treffer = () => { const m = d.mult; for (const f of this.foesOf(o.a)) if (!o.hit.has(f) && ell(f.x, f.y, o.x, o.y) <= d.touch + 3) { o.hit.add(f); const voll = !d.vt && this.rnd() < d.full; hit(this, voll ? { ...o, def: { ...d, vt: true, vtc: o.vtc = o.vtc || {} } } : o, f, m, { fx: 0.8 }); this.events.push({ e: 'strike', def: d, vis: 'nSichelHit', voll: voll || d.vt, k: 'dark', x: f.x, y: f.y, ux: o.ux, uy: o.uy, r: 13, t, small: true }); } for (const R of [...this.rocks]) if (R.hp > 0 && !o.hit.has(R) && hyp(R.x - o.x, (R.y - o.y) / 0.75) <= R.r + 6) { o.hit.add(R); this.hitObst(R, o.a.dmg * m, o.a, 'dark'); } };
        if (!o.back) return this.neuFlug(o, dt, d.speed * Math.max(0.22, 1 - 0.8 * o.way / d.len), q => { o.way += q; treffer(); if (o.way < d.len && (o.way < 12 || inShape(this.arena.feet, o.x, o.y))) return false; o.back = t; o.hit = new Set(); return 'weiter'; });
        const z = o.a.alive && !o.a.sh ? o.a : o.z || o; o.z = { x: z.x, y: z.y }; const l = dist(z, o), v = d.speed * Math.min(1.35, 0.3 + (t - o.back) * 3); if (l <= v * dt + 5 || t > o.back + 2.5) return true;
        o.ux = (z.x - o.x) / l; o.uy = (z.y - o.y) / l; const n = Math.ceil(v * dt / 5); for (let i = 0; i < n; i++) { o.x += o.ux * v * dt / n; o.y += o.uy * v * dt / n; treffer(); }
      },
      ankerschuss(o, dt) {
        const t = this.t, d = o.def, a = o.a; if (a.sh) return true;
        if (o.f) { const f = o.f; if (!f.alive || f.sh || t > o.until || this.magOn(f)) return true; o.x = f.x; o.y = f.y; const l = dist(f, a); if (t < o.zug && l > d.leine && !(f.dash && f.dash.until > t) && !unmoved(f)) { const ox = f.x, oy = f.y, s = Math.min(l - d.leine, 130 * dt); f.x += (a.x - f.x) / l * s; f.y += (a.y - f.y) / l * s; this.clamp(f); if (this.env) this.env.walls(f, ox, oy); o.straff = t; } return; }
        if (o.heim) { const l = dist(a, o); if (l < 12) return true; const s = Math.min(l, d.speed * 1.3 * dt); o.x += (a.x - o.x) / l * s; o.y += (a.y - o.y) / l * s; return; }
        return this.neuFlug(o, dt, d.speed, q => {
          o.way += q; const R = this.neuFels(o.x, o.y, 3); if (R) { this.hitObst(R, a.dmg * d.mult, a, 'metal'); this.events.push({ e: 'neuPuff', k: 'metal', x: o.x, y: o.y, t }); o.heim = true; return 'weiter'; }
          const f = this.foesOf(o.a).find(f => !f.sh && ell(f.x, f.y, o.x, o.y) <= d.touch);
          if (f) {
            this.events.push({ e: 'strike', def: d, vis: 'nAnkerHit', k: 'metal', x: f.x, y: f.y, ux: o.ux, uy: o.uy, r: 13, t, shake: 0.12 }); const h = hit(this, o, f, d.mult, { fx: 1, small: false });
            if (!(h > 0) || !f.alive || this.magOn(f) || o.a !== a) { o.heim = true; return 'weiter'; }
            o.f = f; const s = fxDur(f, d.kette); o.until = t + s; f.dash = null; o.zug = t + 0.9; if (!unmoved(f) && !(f.floatUntil > t)) { const l = dist(f, a) || 1, k = Math.max(0, l - 36); f.kb = null; f.holdUntil = 0; f.dash = { x: f.x + (a.x - f.x) / l * k, y: f.y + (a.y - f.y) / l * k, until: t + 0.22 }; } f.st.root = Math.max(f.st.root || 0, o.until); return 'weiter';
          }
          if (o.way > d.len || (o.way > 12 && !inShape(this.arena.feet, o.x, o.y))) { o.heim = true; if (!o.f) this.events.push({ e: 'miss', a, b: null, k: 'metal', x: o.x, y: o.y, t, quiet: true }); return 'weiter'; } return false;
        });
      },
      klikkdiskus(o, dt) {
        const t = this.t, d = o.def; if (t < o.t0) return; if (t > o.until) return true;
        const neu = f0 => { const g = near(this, o.a, o, 160, f => f === f0)[0]; if (g) { const l = dist(g, o) || 1; o.ux = (g.x - o.x) / l; o.uy = (g.y - o.y) / l; } else if (!f0) { o.ux = -o.ux; o.uy = -o.uy; } o.prall--; o.knick = t; o.kx = o.x; o.ky = o.y; this.events.push({ e: 'neuPuff', k: 'metal', x: o.x, y: o.y, t }); return o.prall < 0 ? true : 'weiter'; };
        return this.neuFlug(o, dt, d.speed, () => {
          const f = this.foesOf(o.a).find(f => f !== o.letzt && !f.sh && ell(f.x, f.y, o.x, o.y) <= d.touch); if (f) { o.letzt = f; if (hit(this, o, f, d.mult, { fx: 0.7 }) > 0 && !o.zahl.has(f)) { o.zahl.add(f); this.neuKuerzer(o.a, d, d.cdJe); } return neu(f); }
          const R = this.neuFels(o.x, o.y, 4); if (R && o.fels !== R) { o.fels = R; o.letzt = null; this.hitObst(R, o.a.dmg * d.mult, o.a, 'metal'); return neu(null); }
          if (!inShape(this.arena.feet, o.x, o.y)) { [o.x, o.y] = this.clampXY(o.x, o.y, 0.97); o.letzt = o.fels = null; return neu(null); } return false;
        });
      },
      drachenglut(o) {
        const t = this.t, d = o.def, a = o.a; if (a.sh || a.item !== 'heavy' && (a.st.stun > t || a.st.sleep > t)) { a.holdUntil = a.busyUntil = t; return true; } a.holdUntil = a.busyUntil = Math.min(o.until, t + 0.1);
        const q = Math.min(1, (t - o.t0) / d.dur) * TAU, p = o.q || 0; o.q = q; o.ang = o.w0 + o.dreh * q;
        for (const f of this.foesOf(a)) { if (o.hit.has(f) || ell(f.x, f.y, a.x, a.y) > d.r) continue; let w = o.dreh * (Math.atan2((f.y - a.y) / 0.75, f.x - a.x) - o.w0); w = (w % TAU + TAU) % TAU; if (w > TAU - 0.12) w = 0; if (w > q + 0.1 || w < p - 0.3) continue; o.hit.add(f); if (hit(this, o, f, d.mult, { area: true, small: false }) > 0 && f.alive && !this.magOn(f) && this.rnd() < d.brennP) this.burnUp(f, a); if (!a.alive) return true; }
        if (this.env && !(o.env > t)) { o.env = t + 0.12; for (const l of [0.45, 0.9]) this.env.touch('dragon', a.x + cos(o.ang) * d.r * l, a.y + sin(o.ang) * d.r * l * 0.75, 9, a, d); }
      },
      seitenwechsel(o) { return !(o.a.st.spiegel > this.t); }, // Spiegel um den Anwender: hitUnit fragt st.spiegel ab, hier nur das Bild
      drachenflug(o) { // der Anwender fliegt, hinter ihm fängt der Boden Feuer; jede Stelle brennt gleich lang
        const t = this.t, d = o.def, a = o.a, u = t - o.t0; if (!o.zu) { if (a.alive && !a.sh) { o.x = a.x; o.y = a.y; } if (u >= d.flug || !a.alive || a.sh || !(a.dash && a.dash.until > t)) { o.zu = Math.max(0.05, Math.min(u, d.flug)); a.flyUntil = Math.min(a.flyUntil || 0, t); } }
        const X = o.x - o.x0, Y = (o.y - o.y0) / 0.75, L = X * X + Y * Y || 1, T = o.zu || u;
        for (const f of this.foesOf(a)) {
          if (f.sh) continue; const v = Math.max(0, Math.min(1, ((f.x - o.x0) * X + (f.y - o.y0) / 0.75 * Y) / L)), an = o.t0 + v * T; if (hyp(f.x - o.x0 - X * v, (f.y - o.y0) / 0.75 - Y * v) > d.w || t > an + d.dur) continue;
          const n = o.last.get(f) ?? Math.max(an + 0.25, t); if (t >= n) { if (hit(this, o, f, d.mult, { fx: 0, quiet: true, area: true, tick: true }) > 0 && f.alive && !this.magOn(f)) this.burnUp(f, a); o.last.set(f, n + d.tick); } else if (!o.last.has(f)) o.last.set(f, n);
        }
        if (this.env && !(o.env > t)) { o.env = t + 0.25; const v = o.zu ? this.rnd() : 1; this.env.touch('dragon', o.x0 + X * v, o.y0 + Y * v * 0.75, 9, a, d); } return !!o.zu && u > o.zu + d.dur;
      },
      zenit(o) { // hoch hinaus, Bahn suchen, Sturz, Flug, eine Sekunde nach dem Abflug die Böe auf derselben Bahn
        const t = this.t, d = o.def, a = o.a, u = t - o.t0, G = o.nur || this.foesOf(a); if (!o.nur && !o.da && !a.alive) return true; // nur: Rayquaza im Event, trifft allein Groudon und Kyogre und besiegt niemanden (urzeit.js)
        const treff = (f, m, e) => { if (!o.nur) return hit(this, o, f, m, e); const n = Math.min(f.hp - 1, Math.round(f.maxHp * o.stoss * m)); f.hp -= Math.max(0, n); return n; };
        if (!o.B) { if (u < d.gone - d.ziel) return; o.B = this.zenitBahn(a, o.b, d); if (!o.B) { if (this.foesOf(a).length) return; a.sh = null; a.busyUntil = t; return true; } }
        const B = o.B, v = Math.min(1, Math.max(0, (u - d.gone) / d.rush)), q = (f, w, bis) => { const rx = f.x - B.x, ry = f.y - B.y, al = rx * B.ux + ry * B.uy; return al >= -8 && al <= bis && Math.abs(rx * B.uy - ry * B.ux) <= w; };
        if (u >= d.gone && !o.da) { // Flug
          if (!o.los) { o.los = true; this.events.push({ e: 'neuZenit', art: 'los', o, t }); } o.x = B.x + B.ux * B.L * v; o.y = B.y + B.uy * B.L * v; if (a.sh) { a.sh.x = o.x; a.sh.y = o.y; }
          for (const f of G) if (!o.hit.has(f) && q(f, d.w, v < 1 ? B.L * v : B.L + 8)) { o.hit.add(f); const h = treff(f, d.mult, { fx: 1, area: true, small: false }); if (h > 0 && f.alive && !this.magOn(f) && !this.spared(f)) hold(f, t + fxDur(f, d.stunFor)); this.events.push({ e: 'neuZenit', art: 'hit', f, x: f.x, y: f.y, n: o.nur ? h : 0, t }); }
          if (this.env) for (; (o.tq || 0) <= B.L * v; o.tq = (o.tq || 0) + 20) this.env.touch('dragon', B.x + B.ux * (o.tq || 0), B.y + B.uy * (o.tq || 0), d.w * 0.7, a, d);
          if (!o.nur) for (const r of [...this.rocks]) if (r.until > t && !r.low && !o.hit.has(r) && q(r, d.w * 0.6 + r.r, B.L * v)) { o.hit.add(r); this.hitObst(r, a.dmg * d.mult, a, 'dragon'); }
          if (v >= 1) { o.da = true; if (o.nur) return; o.eigen = false; a.sh = null; a.x = B.lx; a.y = B.ly; a.kb = a.dash = null; a.riseT = null; a.busyUntil = t + 0.15; a.landeT = t; a.leapT0 = t - 0.12; a.leapT1 = t + 0.12; a.cell = null; a.track = 0; a.retgt = 0; if (!o.hit.size) this.events.push({ e: 'miss', a, b: o.b, k: 'dragon', x: a.x, y: a.y, t, quiet: true }); }
        }
        const w = (u - d.gone - d.nach) / d.boe; if (w < 0) return; if (!o.boe) { o.boe = new Set(); this.events.push({ e: 'neuZenit', art: 'boe', o, t }); } const z = B.L * Math.min(1, w); o.x = B.x + B.ux * z; o.y = B.y + B.uy * z;
        for (const f of G) if (!o.boe.has(f) && q(f, d.wb, w < 1 ? z : B.L + 8)) { o.boe.add(f); const h = treff(f, d.boeM, { fx: 0.5, area: true }), s = o.nur ? (f === G[0] ? 1 : -1) : (f.x - B.x) * B.uy - (f.y - B.y) * B.ux >= 0 ? 1 : -1; if (o.nur) this.events.push({ e: 'neuZenit', art: 'hit', f, x: f.x, y: f.y, n: h, t }); if (f.alive) this.knock(f, B.uy * s, -B.ux * s, d.boeK, a); } // zur Seite, auf der man steht
        return w >= 1;
      },
      sanktionskern(o) { // drei Striche nacheinander, danach explodiert die Linie
        const t = this.t, d = o.def, u = (t - o.t0) / d.zug, abst = (f, i, bis) => { const [ax, ay] = o.P[i], [bx, by] = o.P[i + 1], vx = bx - ax, vy = (by - ay) / 0.75, v = Math.max(0, Math.min(bis, ((f.x - ax) * vx + (f.y - ay) / 0.75 * vy) / (vx * vx + vy * vy || 1))); return hyp(f.x - ax - vx * v, (f.y - ay) / 0.75 - vy * v); };
        if (u < 3 + 0.3) { const i = Math.min(2, Math.floor(u)), v = Math.min(1, u - i); o.x = o.P[i][0] + (o.P[i + 1][0] - o.P[i][0]) * v; o.y = o.P[i][1] + (o.P[i + 1][1] - o.P[i][1]) * v; for (const f of this.foesOf(o.a)) if (!o.hit.has(f) && [0, 1, 2].some(j => j <= i && abst(f, j, j < i ? 1 : v) <= d.w)) { o.hit.add(f); hit(this, o, f, d.mult, { fx: 0.4, area: true }); } if (this.env && o.env !== i) { o.env = i; this.env.touch('dragon', o.P[i][0], o.P[i][1], 9, o.a, d); } }
        if (t < o.t0 + 3 * d.zug + d.ruhe) return; this.events.push({ e: 'strike', def: d, vis: 'nKernHit', k: 'dragon', x: o.P[4][0], y: o.P[4][1], P: o.P, r: d.r, t, shake: d.shake, flash: true, big: true }); this.neuLoesch(o.a, (x, y, r) => [0, 1, 2].some(j => abst({ x, y }, j, 1) <= d.w + r));
        for (const f of this.foesOf(o.a)) if ([0, 1, 2].some(j => abst(f, j, 1) <= d.w)) { this.unshield(f); hit(this, o, f, d.wucht, { fx: 1, area: true, small: false }); } return true;
      },
      rueckenwind(o, dt) {
        const t = this.t, d = o.def; o.way += d.tempo * dt; o.x = o.x0 + o.ux * o.way; o.y = o.y0 + o.uy * o.way;
        for (const f of this.alive()) { if (o.hit.has(f) || f.sh) continue; const rx = f.x - o.x0, ry = f.y - o.y0, al = rx * o.ux + ry * o.uy; if (al > o.way || al < o.way - 40 || Math.abs(rx * o.uy - ry * o.ux) > d.w) continue; o.hit.add(f);
          if (this.isFoe(o.a, f)) { if (hit(this, o, f, d.mult, { fx: 0.6, area: true }) >= 0) this.knock(f, o.ux, o.uy, d.knock, o.a); }
          else if (f === o.a || this.sides) weg(f, d.cdWeg); }
        if (this.env && (o.tq = (o.tq || 0) + d.tempo * dt) > 20) { o.tq = 0; for (const s of [-0.6, 0, 0.6]) this.env.touch('normal', o.x - o.uy * d.w * s, o.y + o.ux * d.w * s, 12, o.a); }
        return o.way > d.len;
      },
      knuddler(o) {
        const t = this.t, d = o.def, a = o.a, f = o.f, frei = () => { if (a.alive) { a.holdUntil = a.busyUntil = t; } if (f.alive && f.st.stun <= o.until + 0.01) { f.st.stun = f.st.root = t; } };
        if (!f.alive || a.sh || f.sh || dist(a, f) > 34) { frei(); return true; } o.x = (a.x + f.x) / 2; o.y = (a.y + f.y) / 2;
        if (t >= o.next) { o.next += d.dur / d.hits; o.n0++; o.puls = t; hit(this, o, f, d.mult, { fx: 0, tick: true }); }
        if (o.n0 < o.anz && f.alive) return; frei(); if (f.alive && !this.magOn(f) && this.rnd() < d.wirr) f.st.conf = true; this.events.push({ e: 'strike', def: d, vis: 'nKnuddelHit', k: 'fairy', x: o.x, y: o.y, r: 16, t, small: true }); return true;
      }
    };
    // Einschlag, Landung oder Beginn: true = erledigt
    const LOS = {
      flammenwand(p, a, b, d) { const l = hyp(p.ux, p.uy / 0.75) || 1, ux = p.ux / l, uy = p.uy / 0.75 / l; return { x: p.x, y: p.y, vx: -uy, vy: ux, L: d.len / 2, r: d.r, last: new Map(), until: this.t + d.dur - 0.02 }; }, // vx, vy: Richtung der Wand in Bodenmaßen
      irrlichter(p, a, b, d) { const L = near(this, a, a, 170); if (!L.length) return null; if (L.includes(b)) { L.splice(L.indexOf(b), 1); L.unshift(b); } return Array.from({ length: d.cnt3 }, (_, i) => { const w = Math.atan2(p.uy, p.ux) + (i - (d.cnt3 - 1) / 2) * 1.1; return { x: a.x + cos(w) * 10, y: a.y + sin(w) * 8, ox: a.x, oy: a.y, ux: cos(w), uy: sin(w), f: L[i % L.length], i, t0: this.t + i * 0.1, until: this.t + d.life + i * 0.1, flug: true, hit: new Set() }; }); },
      blasenkaefig(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh || hyp(b.x - p.x, b.y - p.y) > 24) { this.events.push({ e: 'miss', a, b, k: 'water', x: p.x, y: p.y, t }); return null; } if (this.env) this.env.touch('water', b.x, b.y, 8, a, d);
        if (!(this.hitUnit(a, b, a.dmg * d.fang, d, { fx: 0.5, small: true }) > 0) || !b.alive) return null; const s = fxDur(b, d.hold); if (!this.magOn(b)) this.float(b, d.hold); const o = { f: b, x: b.x, y: b.y, until: t + s, attach: false }; b.cage = o; return o;
      },
      wasserduese(p, a, b, d) { return { b, at: this.t, fertig: new Set(), until: Infinity, x: a.x, y: a.y, attach: true }; },
      walzer(p, a, b, d) { return { b, until: Infinity, way: 0, zahl: 0, glut: 0, tq: 0, hit: new Set(), x: a.x, y: a.y, ux: 0, uy: a.team === 'e' ? 1 : -1, attach: true, frei: true }; },
      lawinenkugel(p, a, b, d) { const l = dist(b, a) || 1, g = b.alive && !b.sh; const ux = g ? (b.x - a.x) / l : p.ux, uy = g ? (b.y - a.y) / l : p.uy; return { x: a.x + ux * d.vorn, y: a.y + uy * d.vorn, ox: a.x, oy: a.y, ux, uy, way: 0, r: 4.5, hit: new Set(), flug: true, until: this.t + 9 }; },
      auroraschleier(p, a, b, d) { return { x: a.x, y: a.y, r: d.r, until: this.t + d.dur, next: this.t + 0.05 }; }, // bleibt liegen, auch wenn du weggehst oder besiegt wirst
      gigasauger(p, a, b, d) { const t = this.t; if (!b.alive || b.sh || dist(b, a) > d.reiss) { this.events.push({ e: 'miss', a, b, k: 'grass', x: p.x, y: p.y, t }); return null; } const s = this.neuSperre(a, a.x, a.y, b.x, b.y); if (s) return null; return { f: b, x: b.x, y: b.y, attach: true, t1: t, until: t + d.dur, next: t + 0.05 }; },
      pilzspore(p, a, b, d) { // art: 0 betäubt, 1 schläft, 2 gelähmt, 3 verlangsamt; Abstand zu allen Pilzen, die schon stehen
        const w0 = this.rnd() * TAU, L = [], alle = this.neu.filter(q => q.n === 'pilzspore').flatMap(q => q.L.filter(p => p.on));
        for (let i = 0; i < d.cnt3; i++) { let best = null, weit = -1; for (let j = 0; j < 4; j++) { const w = w0 + (i + this.rnd() * 0.7) / d.cnt3 * TAU, q = d.r * (0.45 + 0.55 * this.rnd()), [x, y] = this.clampXY(a.x + cos(w) * q, a.y + sin(w) * q * 0.75, 0.95), n = Math.min(99, ...[...alle, ...L].map(p => hyp(p.x - x, (p.y - y) / 0.75))); if (n > weit && (!this.env || !this.env.free || this.env.free(x, y))) { weit = n; best = [x, y]; } } if (best) L.push({ x: best[0], y: best[1], on: true, art: Math.min(3, Math.floor(this.rnd() * 4)) }); }
        return L.length ? { x: a.x, y: a.y, r: d.r, L, until: Infinity } : null;
      },
      donner(p, a, b, d) {
        const t = this.t, H = this.foesOf(a).filter(f => ell(f.x, f.y, p.x, p.y) <= d.r).map(f => [f, f.hp + (f.barrier || 0)]); this.events.push({ e: 'strike', def: d, vis: 'nDonnerHit', k: 'electric', x: p.x, y: p.y, r: d.r, t, shake: d.shake, big: true });
        if (!this.area(a, p.x, p.y, d.r, d.mult, 0, d)) this.events.push({ e: 'miss', a, b, k: 'electric', x: p.x, y: p.y, t, quiet: true }); for (const [f, h] of H) if (f.alive && !this.magOn(f) && !this.spared(f) && f.hp + (f.barrier || 0) < h) { hold(f, t + fxDur(f, d.stunFor)); this.paralyze(f, undefined, a); } return null;
      },
      elektroball(p, a, b, d) { const l = dist(b, a) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l; return { x: a.x + ux * 14, y: a.y + uy * 14, ux, uy, v: 1, i: 0, B: [], r: 10 * (d.gr || 1), flug: true, next: this.t + 0.25, until: Infinity }; },
      bizarroraum(p, a, b, d) { return { x: p.x, y: p.y, r: d.r, until: this.t + d.dur, next: this.t + 0.05 }; },
      seitenwechsel(p, a, b, d) { // wer nicht zu bewegen ist oder gerade springt, bleibt stehen: dann nur die Explosionen
        const t = this.t; if (!b.alive || b.sh) { this.events.push({ e: 'miss', a, b, k: 'psychic', x: p.x, y: p.y, t }); return null; }
        const ax = a.x, ay = a.y, bx = b.x, by = b.y, fest = unmoved(b) || this.magOn(b) || this.spared(b) || b.flyUntil > t || b.floatUntil > t || (b.dash && b.dash.until > t), seen = new Set();
        if (!fest) { a.x = bx; a.y = by; b.x = ax; b.y = ay; for (const f of [a, b]) { f.dash = f.kb = null; f.holdUntil = 0; f.cell = null; f.track = 0; f.retgt = 0; } }
        for (const [x, y, x0, y0, f] of [[bx, by, ax, ay, a], [ax, ay, bx, by, b]]) this.events.push({ e: 'strike', def: d, vis: 'nTauschHit', k: 'psychic', x, y, x0, y0, f, tausch: !fest, r: d.r, t, shake: 0.12 });
        const H = this.foesOf(a).map(f => [f, f.hp + (f.barrier || 0)]); this.area(a, bx, by, d.r, d.mult, 0, d, { seen }); if (a.alive) this.area(a, ax, ay, d.r, d.mult, 0, d, { seen });
        for (const [f, h] of H) if (seen.has(f) && f.alive && f.hp + (f.barrier || 0) < h && !this.magOn(f) && !this.spared(f)) this.paralyze(f, undefined, a);
        if (!a.alive || this.rnd() >= d.spiegelP) return null; a.st.spiegel = t + d.spiegel; for (const o of this.neu) if (o.n === 'seitenwechsel' && o.a === a) o.weg = o.aus = true; return { x: a.x, y: a.y, r: 18, attach: true, eigen: true, until: t + d.spiegel };
      },
      ueberwurf(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh || dist(b, a) > d.range + 12) { this.events.push({ e: 'miss', a, b, k: 'fighting', x: p.x, y: p.y, t }); return null; }
        const h = this.hitUnit(a, b, a.dmg * d.mult, d, { fx: 1 }); this.events.push({ e: 'strike', def: d, vis: 'nPack', k: 'fighting', x: b.x, y: b.y, r: 12, t, small: true }); if (!(h > 0) || !b.alive) return null;
        const fest = unmoved(b) || this.magOn(b) || b.floatUntil > t || this.spared(b), g = near(this, a, b, d.weit, f => f === b)[0], l = dist(a, b) || 1; let x = b.x, y = b.y; if (!fest) { if (g) { x = g.x; y = g.y; } else { x = a.x - (b.x - a.x) / l * d.weg3; y = a.y - (b.y - a.y) / l * d.weg3; } [x, y] = this.clampXY(x, y, 0.95); if (this.env && !this.env.free(x, y)) { x = b.x; y = b.y; } }
        if (!fest) { b.kb = null; b.holdUntil = 0; b.st.root = 0; b.dash = { x, y, until: t + d.flug }; b.leapT0 = t; b.leapT1 = b.flyUntil = t + d.flug; this.events.push({ e: 'neuStrich', vis: 'nWurf', k: 'fighting', x: b.x, y: b.y, x2: x, y2: y, rush: d.flug, f: b, t }); }
        this.pending.push({ neuLand: true, at: t + (fest ? 0.15 : d.flug), a, b, def: d, k: p.k, x, y }); return null;
      },
      schaufler(p, a, b, d) { const t = this.t; if (a.sh) return null; a.sh = { t0: t, until: t + d.dig + 0.3, x: a.x, y: a.y, heal: 0, dig: true }; a.kb = a.dash = null; a.moving = false; a.floatUntil = a.liftUntil = 0; a.busyUntil = t + d.dig; this.events.push({ e: 'neuPuff', k: 'fighting', x: a.x, y: a.y, t }); return { b, x: a.x, y: a.y, attach: false, eigen: true, until: t + d.dig }; },
      schmarotzer(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh) { this.events.push({ e: 'miss', a, b, k: 'dark', x: p.x, y: p.y, t, quiet: true }); return null; }
        this.events.push({ e: 'strike', def: d, vis: 'nSchattenHit', k: 'dark', x: b.x, y: b.y, f: b, ux: p.ux, r: 14, t }); if (this.env) this.env.touch('dark', b.x, b.y, 8, a, d);
        if (this.hitUnit(a, b, b.dmg * d.mult, d, { fx: 1 }) > 0 && b.alive && !this.magOn(b)) { b.st.fear = { until: t + fxDur(b, d.angst), by: a }; this.events.push({ e: 'fear', f: b, t }); } return null;
      },
      nachtsichel(p, a, b, d) { const l = dist(b, a) || 1, ux = b.alive ? (b.x - a.x) / l : p.ux, uy = b.alive ? (b.y - a.y) / l : p.uy; return { x: a.x + ux * 8, y: a.y + uy * 8, ox: a.x, oy: a.y, ux, uy, way: 0, r: d.r, hit: new Set(), flug: true, until: this.t + 5 }; },
      ankerschuss(p, a, b, d) { const l = dist(b, a) || 1, ux = b.alive ? (b.x - a.x) / l : p.ux, uy = b.alive ? (b.y - a.y) / l : p.uy; return { x: a.x + ux * 8, y: a.y + uy * 8, ox: a.x, oy: a.y, ux, uy, way: 0, r: 10, hit: new Set(), flug: true, attach: true, frei: true, until: this.t + 4 }; },
      klikkdiskus(p, a, b, d) { const zahl = new Set(), w0 = Math.atan2((b.alive ? b.y : p.y) - a.y, (b.alive ? b.x : p.x) - a.x); return Array.from({ length: d.cnt3 }, (_, i) => { const w = w0 + (i ? 0.5 : 0) * (this.rnd() < 0.5 ? 1 : -1); return { x: a.x + cos(w) * 8, y: a.y + sin(w) * 8, ox: a.x, oy: a.y, ux: cos(w), uy: sin(w), i, zahl, prall: d.prall, r: 8, hit: new Set(), flug: true, t0: this.t + i * 0.18, until: this.t + d.life + i * 0.18 }; }); },
      drachenglut(p, a, b, d) { const t = this.t, w = Math.atan2(((b.alive ? b.y : p.y) - a.y) / 0.75, (b.alive ? b.x : p.x) - a.x), s = this.rnd() < 0.5 ? 1 : -1; a.holdUntil = a.busyUntil = t + 0.1; return { x: a.x, y: a.y, r: d.r, w0: w - s * 0.35, ang: w, dreh: s, attach: true, hit: new Set(), until: t + d.dur }; },
      drachenflug(p, a, b, d) { // landet hinter dem Ziel; ist dort kein Platz, etwas weiter vorn
        const t = this.t, g = b.alive && !b.sh, zx = g ? b.x : p.x, zy = g ? b.y : p.y, l = hyp(zx - a.x, zy - a.y) || 1, ux = (zx - a.x) / l, uy = (zy - a.y) / l; let x = a.x, y = a.y; for (let q = d.weit; q > -l; q -= 9) { const [X, Y] = this.clampXY(a.x + ux * (l + q), a.y + uy * (l + q), 0.95); if (!this.env || this.env.free(X, Y)) { x = X; y = Y; break; } }
        a.kb = null; a.st.root = 0; a.holdUntil = 0; a.dash = { x, y, until: t + d.flug, bolt: true }; a.leapT0 = a.leapOben = t; a.leapT1 = a.flyUntil = t + d.flug; a.steigT1 = t; a.busyUntil = t + d.flug + 0.1; a.cell = null; a.track = 0; a.retgt = 0;
        return { x0: a.x, y0: a.y, x: a.x, y: a.y, last: new Map(), until: Infinity };
      },
      zenit(p, a, b, d) { const t = this.t; a.sh = { t0: t, until: t + 30, x: a.x, y: a.y, heal: 0, hoch: true }; a.kb = a.dash = null; a.moving = false; a.floatUntil = a.liftUntil = 0; a.busyUntil = t + d.gone + d.rush + 0.1; this.events.push({ e: 'neuZenit', art: 'hoch', x: a.x, y: a.y, t }); return { b, x: a.x, y: a.y, x0: a.x, y0: a.y, eigen: true, hit: new Set(), until: Infinity }; },
      sanktionskern(p, a, b, d) { const g = b.alive && !b.sh && hyp(b.x - p.x, b.y - p.y) < 40, x = g ? b.x : p.x, y = g ? b.y : p.y, E = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => this.clampXY(x + i * d.lx, y + j * d.ly * 0.75, 0.97)); return { P: [...E, [x, y]], x: E[0][0], y: E[0][1], r: d.r, hit: new Set(), attach: false, until: this.t + 3 * d.zug + d.ruhe + 0.2 }; },
      rueckenwind(p, a, b, d) { const t = this.t; for (const f of this.alive()) if (f === a || (this.sides && f.team === a.team)) { f.st.boost = { from: boosted(f, t) ? f.st.boost.from : t, until: t + BOOST.dur }; this.events.push({ e: 'neuSchub', f, x: f.x, y: f.y, t }); } // alle Eigenen, egal wo sie stehen
        return { x0: a.x - p.ux * 32, y0: a.y - p.uy * 32, x: a.x, y: a.y, ux: p.ux, uy: p.uy, way: 0, r: d.w, hit: new Set(), until: this.t + 3 }; },
      knuddler(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh || dist(b, a) > d.range) { this.events.push({ e: 'miss', a, b, k: 'fairy', x: p.x, y: p.y, t }); return null; } if (this.magOn(b)) { this.hitUnit(a, b, a.dmg * d.mult, d, { fx: 0 }); return null; }
        a.holdUntil = a.busyUntil = t + d.dur + 0.1; a.dash = a.kb = null; if (!unmoved(b)) b.kb = null; hold(b, t + fxDur(b, d.dur)); return { f: b, x: b.x, y: b.y, attach: true, n0: 0, anz: Math.min(d.hits, d.min3 + Math.floor(this.rnd() * (d.hits - d.min3 + 1))), until: t + d.dur + 0.1, next: t + 0.02 };
      },
      regenbogen(p, a, b, d) {
        const t = this.t; let x = b.x, y = b.y, ok = b.alive && !b.sh && hyp(b.x - p.x, b.y - p.y) <= 24; if (!ok) { const l = d.range; [x, y] = this.clampXY(p.ax + p.ux * l, p.ay + p.uy * l, 0.98); }
        const s = this.neuSperre(a, p.ax, p.ay, x, y, true); if (s) { x = s.x; y = s.y; ok = false; }
        const L = s ? [] : near(this, a, { x, y }, d.r, f => f === b || (f.x - x) * p.ux + (f.y - y) * p.uy < -4); this.events.push({ e: 'strike', def: d, vis: 'nBogen', k: 'fairy', x: p.ax, y: p.ay, x2: x, y2: y, ux: p.ux, uy: p.uy, w: d.w, zu: L.map(f => ({ f, x: f.x, y: f.y })), bricht: !s, r: 14, t, shake: 0.12 });
        if (this.env) this.env.touch('fairy', x, y, 8, a, d); if (ok) this.hitUnit(a, b, a.dmg * d.mult, d, { fx: 1 }); else if (!s) this.events.push({ e: 'miss', a, b, k: 'fairy', x, y, t }); if (L.length) this.pending.push({ neuTeil: L, at: t + 0.14, a, b, def: d, k: p.k }); return null;
      }
    };
    Object.assign(Sim.prototype, {
      // Zenitstürmer: längste Bahn von Rand zu Rand durch das Ziel, am liebsten durch viele Gegner. lx, ly: Landeplatz am Ende
      zenitBahn(a, b, d) {
        const F = this.foesOf(a), g = F.includes(b) ? b : F.length ? F[Math.floor(this.rnd() * F.length)] : null; if (!g) return null; const S = this.arena.feet, E = this.env, A = this.arena; let best = null;
        for (let i = 0; i < 24; i++) { const w = (i + this.rnd() * 0.8) / 24 * TAU, ux = cos(w), uy = sin(w), weit = s => { let q = 0; while (q < 600 && inShape(S, g.x + ux * s * (q + 6), g.y + uy * s * (q + 6))) q += 6; return q; }, r = weit(-1), L = r + weit(1), x = g.x - ux * r, y = g.y - uy * r; if (L < 30) continue;
          const n = F.filter(f => Math.abs((f.x - x) * uy - (f.y - y) * ux) <= d.w * 0.8).length, v = n * 120 + L * 0.5 + this.rnd() * 30; if (best && v <= best.v) continue;
          let l = L; for (; l > 0; l -= 6) { const [X, Y] = this.clampXY(x + ux * l, y + uy * l, 0.95); if (hyp(X - x - ux * l, Y - y - uy * l) < 9 && (!E || E.free(X, Y))) break; } if (l <= 0) continue; const [lx, ly] = this.clampXY(x + ux * l, y + uy * l, 0.95); best = { v, x, y, ux, uy, L, lx, ly }; }
        if (best) { best.x -= best.ux * 45; best.y -= best.uy * 45; best.L += 45; } // kommt von außerhalb herein
        return best || { x: g.x, y: g.y, ux: 1, uy: 0, L: 1, lx: a.sh ? a.sh.x : a.x, ly: a.sh ? a.sh.y : a.y };
      },
      // Hindernis an dieser Stelle (Brunnen und anderes Niedriges zählt nicht)
      // Walzer: So weit kommt die Kugel, höchstens l. Schluss am Rand, an Mauern und Kanten, und nie über einem Loch
      walzWeg(a, ux, uy, l) {
        const A = this.arena, E = this.env; let gut = 0, x = a.x, y = a.y; for (let q = 6; q <= l; q += 6) { const X = a.x + ux * q, Y = a.y + uy * q; if (!inShape(A.feet, X, Y) || E && A.levels && !lineWalk(A, x, y, X, Y) || this.turm && this.turm.halt(x, y, X, Y)) break; x = X; y = Y; if (!E || E.maze || E.free(X, Y)) gut = q; } return gut;
      },
      // Walzer: loses Hindernis rutscht zur Seite und nimmt dort Schaden. false = kein Platz oder fest verankert
      walzSchub(r, o, m) {
        if (r.topple || FEST.has(r.kind)) return false; const A = this.arena, E = this.env;
        for (const s of [m, -m]) for (const w of [30, 22]) { const x = r.x + (-o.uy * s * 0.9 + o.ux * 0.44) * w, y = r.y + (o.ux * s * 0.9 + o.uy * 0.44) * w; if (!inShape(A.feet, x, y) || E && A.levels && !lineWalk(A, r.x, r.y, r.x + (x - r.x) * 1.3, r.y + (y - r.y) * 1.3) || this.rocks.some(q => q !== r && q.until > this.t && ell(q.x, q.y, x, y) < q.r + r.r)) continue; (this.schub = this.schub || []).push({ r, x0: r.x, y0: r.y, x, y, t0: this.t, a: o.a, d: o.a.dmg * (o.def.mult + o.def.jeTreffer * o.zahl) }); return true; }
        return false;
      },
      neuFels(x, y, r) { return this.rocks.find(o => o.until > this.t && !o.low && hyp(o.x - x, (o.y - y) / 0.75) <= o.r + r); },
      // Was hält einen Strahl oder eine Ranke auf? Poképuppe, Spiegelblase, Hindernis
      neuSperre(a, x, y, x2, y2, fels) {
        const D = this.dolls.length && this.dollOn(a, x, y, x2, y2); if (D) { this.dollHit(D.D); return { x: D.D.x, y: D.D.y }; }
        const m = this.fields(a, 'mir').find(f => ell(x2, y2, f.x, f.y) <= f.mir.r && this.outside(f, x, y)); if (m) { const l = hyp(x - m.x, (y - m.y) / 0.75) || 1, q = { x: m.x + (x - m.x) / l * m.mir.r, y: m.y + (y - m.y) / l * m.mir.r }; this.mirHit(m, q.x, q.y); return q; }
        if (fels) { const L = hyp(x2 - x, y2 - y) || 1, R = this.rocks.filter(o => o.until > this.t && !o.low).map(o => { const q = ((o.x - x) * (x2 - x) + (o.y - y) * (y2 - y)) / L; return { o, q, d: hyp(o.x - x - (x2 - x) / L * q, o.y - y - (y2 - y) / L * q) }; }).filter(r => r.q > 4 && r.q < L && r.d < r.o.r).sort((r, s) => r.q - s.q)[0]; if (R) { this.hitObst(R.o, a.dmg, a, 'fairy'); return { x: R.o.x, y: R.o.y }; } }
        return null;
      },
      // Fliegt in kleinen Schritten weiter; Spiegelblase, Magnetsalve, Poppy und Poképuppe wirken wie bei allen Kugeln. fn: true = Ende, 'weiter' = lebt, aber für diesen Schritt fertig
      neuFlug(o, dt, sp, fn) {
        const n = Math.max(1, Math.ceil(sp * dt / 5)), q = sp * dt / n;
        for (let j = 0; j < n; j++) { o.x += o.ux * q; o.y += o.uy * q; this.bendShot(o, q); this.parryShot(o, o.def); const D = this.dolls.length && this.dollAt(o.a, o.x, o.y, 2); if (D) { this.dollHit(D); return true; } const r = fn(q); if (r === true) return true; if (r) return false; }
        return false;
      },
      neuResolve(p) {
        const { a, def: d } = p, t = this.t, n = d.neu, k = a.k; if (p.chargeEnd) return false;
        if (p.neuTeil) { a.k = d.k; for (const f of p.neuTeil) if (f.alive && !f.sh) this.hitUnit(a, f, a.dmg * d.teil, d, { fx: 0.6, small: true }); a.k = k; return true; }
        if (p.neuLand) { // Überwurf: Aufprall
          const f = p.b; if (f.alive) { f.dash = null; p.x = f.x; p.y = f.y; } a.k = d.k; this.events.push({ e: 'strike', def: d, vis: 'nWurfHit', k: d.k, x: p.x, y: p.y, r: d.r, t, shake: d.shake, big: true }); this.area(a, p.x, p.y, d.r, d.wucht, 0, d);
          for (const g of this.foesOf(a)) if (g.alive && ell(g.x, g.y, p.x, p.y) <= d.r && !this.magOn(g) && !this.spared(g)) hold(g, t + fxDur(g, d.stunFor)); a.k = k; return true;
        }
        if (p.neuNach) { a.busyUntil = t; if (!a.alive || a.sh || a.item !== 'heavy' && (a.st.stun > t || a.st.sleep > t)) return true; const D = p.neuNach, b = p.b.alive && !p.b.sh ? p.b : near(this, a, a)[0]; if (!b) return true; a.k = D.k || a.k; a.lungeT = t; this.launch(a, b, D); a.k = k; return true; }
        const los = LOS[n]; if (!los) return false; if (!a.alive || a.sh) return true;
        a.k = d.k; const o = los.call(this, p, a, p.b, d); a.k = k; if (o) for (const q of [].concat(o)) { const g = { n, a, def: d, k: d.k, t0: t, ...q }; if (g.f && g.f.cage === q) g.f.cage = g; this.neu.push(g); } return true;
      },
      updateNeu(dt) {
        const t = this.t; if (this.schub) { this.schub = this.schub.filter(s => { const r = s.r; if (!(r.until > t)) return false; const v = Math.min(1, (t - s.t0) / 0.3), e = 1 - (1 - v) * (1 - v); r.x = s.x0 + (s.x - s.x0) * e; r.y = s.y0 + (s.y - s.y0) * e; if (v < 1) return true; this.hitObst(r, s.d, s.a, 'fighting'); return false; }); if (!this.schub.length) this.schub = null; }
        for (const o of [...this.neu]) {
          if (o.attach && o.a.alive && !o.frei && !o.f && !o.b) { o.x = o.a.x; o.y = o.a.y; }
          const k = o.a.k; o.a.k = o.k; this.flaeche = o.def.tick || o.L ? o : null; let ende = o.aus || (o.attach && !o.a.alive);
          if (!ende) ende = TUN[o.n].call(this, o, dt) || (t > o.until && !['blasenkaefig', 'schaufler'].includes(o.n)); this.flaeche = null; o.a.k = k; if (ende) o.weg = true;
        }
        for (let i = this.neu.length - 1; i >= 0; i--) if (this.neu[i].weg) { const o = this.neu.splice(i, 1)[0]; if (o.a.rolle && o.a.rolle.o === o) o.a.rolle = null; if (o.f && o.f.cage === o) { o.f.cage = null; o.f.floatUntil = Math.min(o.f.floatUntil || 0, t); o.f.liftUntil = Math.min(o.f.liftUntil || 0, t); } this.events.push({ e: 'neuEnde', o, t }); }
      },
      // Nach jedem Treffer: Käfig platzt
      neuHit(a, b, d, def) {
        for (const o of this.neu) { if (o.def === def || !this.isFoe(o.a, b) || (a !== o.a && this.isFoe(o.a, a))) continue;
          if (o.n === 'blasenkaefig' && o.f === b) o.platzt = true; }
      },
      neuKuerzer(a, d, sek) { if (a.duo || a.moves.length < 2) { if (a.lastD && a.lastD.n === d.n) a.next -= sek; return; } const m = a.moves.find(x => x.def && x.def.n === d.n); if (m) { m.next -= sek; if (a.cur === m) a.next = m.next; } }, // nur die Abklingzeit dieser Attacke
      // Sanktionskern: Flächen, Fallen und Kugeln der Gegner verschwinden, Schilde fallen, bevor der Treffer zählt. an(x, y, r): berührt das Z die Stelle?
      neuLoesch(a, an) {
        const weg = (x, y, r, k) => this.events.push({ e: 'neuWeg', x, y, r: Math.min(40, r), k, t: this.t });
        for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i], D = z.def; if (!this.isFoe(a, z.a) || z.attach || D.blades) continue; let x = z.x, y = z.y, da = false; if (z.lane) { const l = z.lane, [q0, q1] = this.laneSpan(z); for (let q = q0; q <= q1 && !da; q += 10) { x = l.x + l.ux * q; y = l.y + l.uy * q; da = an(x, y, D.w); } } else da = an(x, y, z.r * 0.85); if (da) { this.zones.splice(i, 1); weg(x, y, z.lane ? D.w : z.r, D.k || z.a.k); } }
        for (let i = this.bonds.length - 1; i >= 0; i--) { const q = this.bonds[i]; if (!q.lit || !this.isFoe(a, q.a)) continue; const p = q.pts.find((A, j) => { const E = q.pts[(j + 1) % 3]; return [0, 0.25, 0.5, 0.75].some(u => an(A[0] + (E[0] - A[0]) * u, A[1] + (E[1] - A[1]) * u, 6)); }); if (p) { this.bonds.splice(i, 1); weg(p[0], p[1], 24, 'dark'); } }
        if (this.neu.length) this.neuCrush(a, (x, y, rx) => an(x, y, rx), weg, false);
      },
      // Seitenwechsel: Der Angriff trifft den Angreifer, mit vollem Schaden
      neuSpiegel(a, b, base, def) { this.events.push({ e: 'neuSpiegel', f: b, von: a, t: this.t }); this.hitUnit(b, a, base, def.sx ? { ...def, sx: null } : def, { pop: true, xs: true, small: true, fx: 0 }); return 0; },
      // Stahlwalze und Raumschlag beenden, was liegt oder fliegt; was an einem Körper hängt, bleibt. on(x, y, rx, ry): berührt es die Stelle?
      neuCrush(a, on, done, alles) {
        for (let i = this.neu.length - 1; i >= 0; i--) { const o = this.neu[i], r = o.r || 8; if (!this.isFoe(a, o.a) || o.eigen || (!alles && (o.attach || o.f))) continue; // alles: Raumschlag reißt auch ab, was an Körpern hängt
          const da = o.L && o.n === 'flammenwand' ? [-1, -0.5, 0, 0.5, 1].some(q => on(o.x + o.vx * o.L * q, o.y + o.vy * o.L * q * 0.75, 8, 6)) : o.n === 'pilzspore' ? o.L.some(p => p.on && on(p.x, p.y, 5, 4)) : on(o.x, o.y, r, r * 0.75);
          if (da) { o.aus = true; done(o.x, o.y, Math.min(r, 34), o.k); } }
      },
      // Imitator: letzte Attacke des Ziels, sonst die eines anderen Gegners. Nicht: Schilde, Hilfen, lange Aufladungen, sehr lange Abklingzeiten
      neuCopy(a, b, d) {
        const t = this.t, geht = D => D && !D.metronome && D.neu !== 'imitator' && !D.ult && !D.blades && !D.aura && !D.wind && !D.hover && !D.charge && !D.fort && !D.allyHeal && !D.teamHeal && !['mirror', 'magsalve', 'hand', 'taunt', 'phantom', 'judgment', 'soulChain', 'blaze', 'volcano'].includes(D.arch) && !(D.arch === 'dream' && !D.neu) && cdFor(CD_GRUND, D, 2) <= d.cdMax;
        const g = [b, ...near(this, a, a, Infinity, f => f === b)].find(f => geht(f.lastD)); if (!g) return false; const Q = g.lastD.zug ? nachRueckzug(g.lastD, a.retreat) : g.lastD, trig = this.trigOf(Q, Q.k), l = dist(b, a) || 1;
        const D = { ...Q, vt: d.vt, ringCut: d.ringCut, hand: d.hand, late: d.late, chargeT: 0, delay: Math.max(Q.delay || 0, Q.chargeT ? 0.55 : 0) || Q.delay, startN: 0, charges: 0, recoil: 0, nach: true };
        const s = Math.max(0, l - Math.max(16, trig * 0.85)); a.busyUntil = t + d.sprung + 0.05; if (s > 1) { a.holdUntil = 0; a.dash = { x: a.x + (b.x - a.x) / l * s, y: a.y + (b.y - a.y) / l * s, until: t + d.sprung }; }
        this.events.push({ e: 'neuKopie', f: a, von: g, n: D.n, k: D.k, x: a.x, y: a.y, t }); this.pending.push({ neuNach: { ...D, kopie: d.nach }, at: t + d.sprung, a, b, def: d, k: a.k }); return true;
      }
    });
  }
  const api = { DEF, PASST, arten, looks, fit, nachRueckzug, lang, kurz, install, takte };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NeueAttacken = api;
})(typeof self !== 'undefined' ? self : this);
