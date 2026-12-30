// Neue Attacken (zwei je Typ): Werte, Texte, passende Pokémon und Verhalten im Kampf. Aussehen: attack-fx4.js
// Jede hat in battle.js die Form (arch) der ähnlichsten alten Attacke, damit Items, Skills und Schilde gleich wirken; neu: Name des eigenen Verhaltens.
// Die Werte hier sind endgültig: Die Aufschläge nach Namen aus battle.js („Schlag“, „Strahl“, „Welle“ …) gelten für sie nicht.
(function (root) {
  const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;
  // mult: Schaden je Treffer (1 = 100 %), dur/tick: Sekunden, r/len/w: Pixel, cdFix: Abklingzeit bei Rückzug 2
  const DEF = {
    // Feuer
    flammenwand: { k: 'fire', n: 'Flammenwand', arch: 'zone', range: 80, r: 44, len: 88, w: 8, dur: 4, tick: 0.5, perTick: true, mult: 0.18, burnAlways: true, typeP: 0, delay: 0.45, vis: 'nWand', cdFix: 7.3 },
    irrlichter: { k: 'fire', n: 'Irrlichter', arch: 'sphere', range: 105, cnt3: 3, mult: 0.25, brennt: 1.5, burnAlways: true, typeP: 0, touch: 11, speed: 72, life: 3.5, delay: 0.4, vis: 'nIrr', cdFix: 7.2 },
    // Wasser
    blasenkaefig: { k: 'water', n: 'Blasenkäfig', arch: 'aoe', range: 95, r: 28, hold: 2.5, fang: 0.3, mult: 1.2, knock: 14, from: 'proj', vis: 'nBlase', cdFix: 4.5 },
    wasserduese: { k: 'water', n: 'Wasserdüse', arch: 'zigzag', range: 85, jump: 85, cnt3: 3, leg: 0.24, mult: 0.45, knock: 10, delay: 0.3, w: 12, vis: 'nDuese', cdFix: 3.6 },
    // Eis
    lawinenkugel: { k: 'ice', n: 'Lawinenkugel', arch: 'sphere', range: 95, mult: 0.7, multEnd: 1.6, weg: 110, len: 190, r: 32, burst: 0.6, eis: 2, touch: 12, speed: 42, slowFor: 2, knock: 10, delay: 0.45, vis: 'nLawine', cdFix: 5 },
    auroraschleier: { k: 'ice', n: 'Auroraschleier', arch: 'zone', self: true, attach: true, r: 56, dur: 4, tick: 0.5, perTick: true, mult: 0.2, typeP: 0, delay: 0.35, vis: 'nAurora', cdFix: 9.5 },
    // Pflanze
    gigasauger: { k: 'grass', n: 'Gigasauger', arch: 'chain', range: 80, reiss: 115, jump: 70, dur: 3, tick: 0.5, mult: 0.22, saug: 0.4, delay: 0.3, vis: 'nSauger', cdFix: 5.5 },
    pilzspore: { k: 'grass', n: 'Pilzspore', arch: 'aoe', self: true, r: 40, ring: 28, puff: 18, cnt3: 6, dur: 4, mult: 0.68, schlaf: 1.5, delay: 0.35, vis: 'nPilz', cdFix: 6 },
    // Elektro
    blitzmast: { k: 'electric', n: 'Blitzmast', arch: 'zone', range: 90, r: 62, dur: 5, tick: 0.8, perTick: true, mult: 0.4, delay: 0.45, vis: 'nMast', cdFix: 7.3 },
    ueberspannung: { k: 'electric', n: 'Überspannung', arch: 'aoe', range: 110, r: 30, wait: 2, mult: 1.4, up: 0.1, upMax: 0.5, knock: 14, delay: 0.3, vis: 'nUeber', shake: 0.25, cdFix: 5 },
    // Psycho
    bizarroraum: { k: 'psychic', n: 'Bizarroraum', arch: 'zone', range: 100, r: 38, dur: 4.5, tick: 0.5, perTick: true, mult: 0.12, zeit: 0.35, delay: 0.5, vis: 'nRaum', cdFix: 10 },
    schicksalsband: { k: 'psychic', n: 'Schicksalsband', arch: 'bonds', range: 100, jump: 80, cnt3: 3, dur: 4, mult: 0.35, teil: 0.25, reissKp: 0.1, delay: 0.45, vis: 'nBand', cdFix: 7.5 },
    // Kampf
    ueberwurf: { k: 'fighting', n: 'Überwurf', arch: 'melee', dash: true, range: 34, r: 24, weit: 95, flug: 0.45, mult: 0.45, wucht: 0.72, stunFor: 0.5, vis: 'nWurf', shake: 0.25, cdFix: 4.8 },
    schaufler: { k: 'fighting', n: 'Schaufler', arch: 'dream', range: 100, r: 26, dig: 1.2, mult: 1.4, knock: 13, floatFor: 0.6, delay: 0.3, vis: 'nGrab', shake: 0.3, cdFix: 5 },
    // Finsternis
    schmarotzer: { k: 'dark', n: 'Schmarotzer', arch: 'dream', range: 95, mult: 1.25, hoch: 2, matt: 2.5, delay: 0.6, vis: 'nSchatten', cdFix: 5 },
    nachtsichel: { k: 'dark', n: 'Nachtsichel', arch: 'sphere', range: 95, len: 105, r: 12, touch: 12, mult: 0.43, zurueck3: 0.7, speed: 190, delay: 0.3, vis: 'nSichel', cdFix: 4.6 },
    // Metall
    ankerschuss: { k: 'metal', n: 'Ankerschuss', arch: 'sphere', range: 100, len: 120, touch: 11, mult: 1.3, leine: 38, hold: 2.5, speed: 250, delay: 0.35, vis: 'nAnker', cdFix: 4.2 },
    klikkdiskus: { k: 'metal', n: 'Klikkdiskus', arch: 'sphere', range: 105, cnt3: 2, prall: 3, touch: 11, mult: 0.25, speed: 150, life: 3.5, delay: 0.4, vis: 'nKlikk', cdFix: 5.8 },
    // Drache
    drachentanz: { k: 'dragon', n: 'Drachentanz', arch: 'zone', self: true, attach: true, r: 46, dur: 5, tick: 0.7, perTick: true, mult: 0.36, swift: 1.3, power: 1.2, delay: 0.3, vis: 'nTanz', cdFix: 7 },
    drachenglut: { k: 'dragon', n: 'Drachenglut', arch: 'zone', self: true, attach: true, r: 78, dur: 1.8, mult: 1, knock: 12, delay: 0.5, vis: 'nGlut', shake: 0.15, cdFix: 6.5 },
    // Farblos
    imitator: { k: 'normal', n: 'Imitator', arch: 'proj', range: 80, mult: 1, sprung: 0.3, cdMax: 7.5, vis: 'nImit', cdFix: 4 },
    rueckenwind: { k: 'normal', n: 'Rückenwind', arch: 'zone', range: 100, w: 48, len: 230, tempo: 175, r: 48, mult: 0.6, knock: 20, cdWeg: 0.6, delay: 0.45, vis: 'nWind', cdFix: 7.8 },
    // Fee
    knuddler: { k: 'fairy', n: 'Knuddler', arch: 'melee', dash: true, range: 34, dur: 1.2, hits: 5, mult: 0.26, matt: 2, heal3: 0.08, typeP: 0, vis: 'nKnuddel', cdFix: 5 },
    regenbogen: { k: 'fairy', n: 'Regenbogenstrahl', arch: 'beam', range: 110, w: 9, chargeT: 0.5, delay: 0.25, mult: 0.75, teil: 0.4, jump: 80, cnt3: 3, vis: 'nBogen', cdFix: 6 }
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
    blitzmast: { top: 'magnemite magneton magnezone elekid electabuzz electivire mareep flaaffy ampharos helioptile heliolisk regieleki tadbulb bellibolt xurkitree rotom vikavolt', gut: 'zapdos pikachu raichu grubbin charjabug togedemaru toxtricity voltorb electrode pincurchin iron hands luxray lanturn', wort: /lightning rod|blitzableiter|blitzfänger|electro ?web|elektronetz|tower|coil|magnet|charge/ },
    ueberspannung: { top: 'pikachu pichu raichu voltorb electrode zapdos electrike manectric plusle minun emolga dedenne pachirisu morpeko wattrel kilowattrel thundurus', gut: 'jolteon joltik galvantula tynamo eelektrik eelektross chinchou lanturn shinx luxio zekrom raikou tapu koko toxel toxtricity zebstrika zeraora iron thorns', wort: /overvolt|overload|discharge|ladungsstoß|surge|überspann|explosion|thunder(?! ?(fang|punch|wave))|donner(?!(zahn|schlag|welle))/ },
    bizarroraum: { top: 'slowpoke slowbro slowking bronzor bronzong solosis duosion reuniclus baltoy claydol gothita gothorita gothitelle elgyem beheeyem mr. mime mime jr. unown hoopa', gut: 'abra kadabra alakazam espurr meowstic hatenna hattrem hatterene wobbuffet natu xatu deoxys dusknoir cresselia galarian slowking galarian slowpoke galarian slowbro porygon2 orbeetle espathra', wort: /trick room|bizarro|room|raum|space|time|zeit|wonder/ },
    schicksalsband: { top: 'gastly haunter gengar misdreavus mismagius shuppet banette duskull dusclops dusknoir drifloon drifblim yamask cofagrigus phantump trevenant spiritomb mimikyu dreepy greavard houndstone', gut: 'froslass litwick lampent chandelure pumpkaboo gourgeist frillish jellicent sableye cursola sandygast palossand sinistea polteageist gimmighoul gholdengo runerigus marshadow lunala annihilape', wort: /destiny|abgangsbund|schicksal|curse|fluch|pain split|leidteiler|doom|bind|link/ },
    ueberwurf: { top: 'machop machoke machamp makuhita hariyama throh sawk stufful bewear pancham pangoro passimian crabrawler emboar', gut: 'poliwrath timburr gurdurr conkeldurr hawlucha heracross clobbopus grapploct falinks hitmonchan mankey primeape annihilape great tusk ursaring kubfu urshifu', wort: /throw|toss|überwurf|seismic|geowurf|armwurf|wurf|submission|überroller|slam|grab/ },
    schaufler: { top: 'sandshrew sandslash diglett dugtrio drilbur excadrill cubone marowak trapinch hippopotas hippowdon phanpy donphan silicobra sandaconda sandile krokorok krookodile mudbray mudsdale wiglett', gut: 'gligar gliscor onix rhyhorn rhydon rhyperior dwebble crustle larvitar nincada great tusk groudon geodude golett barboach whiscash wooper bunnelby diggersby clodsire', wort: /\bdig\b|schaufler|burrow|tunnel|grab|dig up|sand|under|mud/ },
    schmarotzer: { top: 'umbreon sableye nuzleaf shiftry poochyena mightyena inkay malamar impidimp morgrem grimmsnarl scraggy scrafty thievul nickit spiritomb', gut: 'houndour houndoom absol zorua zoroark purrloin liepard hydreigon pangoro obstagoon murkrow honchkrow gengar carvanha cacturne morpeko galarian linoone maschiff mabosstiff', wort: /foul play|schmarotzer|shadow|schatten|steal|copy|torment|payback|gegenstoß|sneak|cheat/ },
    nachtsichel: { top: 'absol weavile sneasel pawniard bisharp kingambit skorupi drapion corphish crawdaunt yveltal sharpedo greninja', gut: 'honchkrow vullaby mandibuzz zoroark croagunk toxicroak krookodile sandile krokorok darkrai mabosstiff guzzlord arbok scyther cacturne gligar chien-pao roaring moon', wort: /night slash|nachthieb|sickle|sichel|boomerang|slash|schlitzer|cut|scythe|blade|klinge/ },
    ankerschuss: { top: 'dhelmise steelix registeel beldum metang metagross probopass empoleon varoom revavroom duraludon archaludon dialga', gut: 'aggron lairon bastiodon copperajah forretress ferrothorn melmetal klefki orthworm honedge doublade perrserker skarmory excadrill cobalion', wort: /anchor|anker|chain|kette|hook|haken|pull|drag|grab|magnet/ },
    klikkdiskus: { top: 'klink klang klinklang magearna togedemaru cufant copperajah meltan melmetal bronzor bronzong genesect pineco forretress', gut: 'magnemite magneton magnezone durant escavalier scizor beldum ferroseed ferrothorn solgaleo jirachi klefki varoom revavroom corviknight gholdengo', wort: /gear|klikk|zahnrad|gang|spin|wheel|rad|disc|disk|gyro/ },
    drachentanz: { top: 'dratini dragonair dragonite swablu altaria rayquaza latias latios zygarde salamence dragalge drampa tatsugiri dreepy drakloak dragapult gyarados', gut: 'bagon shelgon vibrava flygon noibat noivern goomy sliggoo goodra axew fraxure haxorus kingdra giratina eternatus appletun flapple', wort: /dragon dance|drachentanz|dance|tanz|spirit|twister|wirbel/ },
    drachenglut: { top: 'charizard reshiram zekrom kyurem gible gabite garchomp deino zweilous hydreigon turtonator tyrunt tyrantrum druddigon jangmo-o hakamo-o kommo-o regidrago roaring moon', gut: 'salamence dragonite naganadel haxorus frigibax arctibax baxcalibur duraludon archaludon eternatus raging bolt gouging fire cyclizar koraidon miraidon walking wake', wort: /outrage|wutanfall|dragon ?breath|feuerodem|drachenodem|blaze|glut|burn|breath|flare/ },
    imitator: { top: 'ditto eevee smeargle aipom ambipom chatot kecleon porygon porygon2 porygon-z silvally castform spinda skitty delcatty', gut: 'meowth persian sentret furret glameow purugly audino minccino cinccino komala oranguru indeedee dunsparce tandemaus maushold girafarig stantler lickitung lechonk', wort: /copy|kopie|mimic|mimikry|imitat|metronom|sketch|nachahm|transform|wandler|mirror|copycat/ },
    rueckenwind: { top: 'pidgey pidgeotto pidgeot taillow swellow starly staravia staraptor pidove tranquill unfezant rufflet braviary hoothoot noctowl lugia tornadus pikipek trumbeak toucannon', gut: 'spearow fearow doduo dodrio chatot farfetch\'d swablu altaria drampa bouffalant tauros squawkabilly fletchling fletchinder togekiss aerodactyl archeops', wort: /tail ?wind|rückenwind|gust|windstoß|whirlwind|wirbelwind|\bfly\b|flieg|wing|flügel|air/ },
    knuddler: { top: 'igglybuff jigglypuff wigglytuff cleffa clefairy clefable snubbull granbull cutiefly ribombee swirlix slurpuff fidough dachsbun mimikyu marill azumarill', gut: 'togepi togetic togekiss sylveon milcery alcremie spritzee aromatisse dedenne impidimp morgrem grimmsnarl cottonee whimsicott mr. mime tinkatink tinkatuff tinkaton', wort: /play rough|knuddler|hug|umarm|pound|slap|cuddle|rough|charm|double/ },
    regenbogen: { top: 'xerneas diancie carbink ralts kirlia gardevoir flabébé floette florges tapu lele tapu fini tapu bulu tapu koko magearna zacian comfey togekiss enamorus', gut: 'sylveon clefable clefairy togetic primarina alolan ninetales alcremie iron valiant aromatisse hatterene ribombee whimsicott', wort: /rainbow|regenbogen|prism|dazzling|zauberschein|gleam|light|licht|moonblast|shine/ }
  };
  // Noten für top und gut (sonst 8 und 5). So bekommt jede neue Attacke etwa gleich viele Karten, und die alten Attacken bleiben den meisten Pokémon erhalten
  const NOTE = { schaufler: '53', schicksalsband: '64', blasenkaefig: '53', wasserduese: '53', bizarroraum: '63', imitator: '64', lawinenkugel: '53', gigasauger: '74', auroraschleier: '74', ankerschuss: '97', rueckenwind: '95', irrlichter: '96', knuddler: '96', drachentanz: '96' };
  // Trägt die neuen Attacken in die Passtabelle ein (fit.js bleibt unverändert, es wird aus Daten erzeugt)
  function fit(FIT) {
    if (FIT.neu) return; FIT.neu = true;
    for (const id in DEF) {
      const k = DEF[id].k, P = PASST[id], [T, G] = NOTE[id] || '85', top = arten(P.top, FIT.DATA), gut = arten(P.gut, FIT.DATA);
      FIT.IDS[k].push(id); FIT.WORDS[k].push(P.wort || null);
      for (const n in FIT.DATA) { const R = FIT.DATA[n]; if (R[k]) R[k] += top.has(n) ? T : gut.has(n) ? G : '-'; }
    }
  }
  // „alolan vulpix“, „mr. mime“ usw. sind ein Name: immer den längsten nehmen, den es gibt
  function arten(s, D) { const w = s.split(' '), o = new Set(); for (let i = 0; i < w.length;) { let n = 1; for (let j = Math.min(3, w.length - i); j > 1; j--) if (D[w.slice(i, i + j).join(' ')]) { n = j; break; } o.add(w.slice(i, i + n).join(' ')); i += n; } return o; }
  const looks = D => { const o = {}; for (const id in PASST) o[id] = [...arten(PASST[id].top, D)]; return o; };

  // ---------- Texte ----------
  const takte = d => Math.max(1, Math.round(d.dur / d.tick)); // so viele Treffer in der ganzen Zeit
  function lang(d, pct, num) {
    const m = pct(d.mult), s = x => num(Math.round(x * 100) / 100) + ' s', uz = n => 'Bis zu ' + pct(n * d.mult) + ' Schaden in ' + s(d.dur) + ': ' + n + ' Treffer mit je ' + m, o = [], F = (c, t) => { if (c) o.push(t); };
    switch (d.neu) {
      case 'flammenwand': o.push('Zieht eine Feuerwand quer durch das Ziel, sie steht ' + s(d.dur), uz(takte(d)), 'Verbrennt immer', 'Gegnerische Geschosse und Kugeln verbrennen darin'); break;
      case 'irrlichter': o.push(d.cnt3 + ' Geisterflammen schweben langsam zu verschiedenen Gegnern und folgen ihnen, auch durch Hindernisse', m + ' Schaden je Flamme', '+' + pct(d.brennt - 1) + ' Schaden gegen Gegner, die schon brennen', 'Verbrennt immer'); break;
      case 'blasenkaefig': o.push('Schließt das Ziel ' + s(d.hold) + ' in eine Blase ein: Es schwebt und kann nichts tun', pct(d.fang) + ' Schaden beim Einschließen', 'Trifft dein Team das Ziel vorher, platzt die Blase sofort', m + ' Schaden für alle in der Nähe, wenn sie platzt', 'Rückstoß'); break;
      case 'wasserduese': o.push('Schießt im Wasserstrahl durch bis zu ' + d.cnt3 + ' Gegner nacheinander', m + ' Schaden je Gegner', 'Unterwegs kann dich nichts wegstoßen', 'Rückstoß'); break;
      case 'lawinenkugel': o.push('Schneeball rollt langsam geradeaus durch alle Gegner und wird dabei immer größer', m + ' Schaden am Anfang, bis zu ' + pct(d.multEnd) + ' am Ende', 'Am Rand oder an einem Hindernis zerplatzt er: ' + pct(d.burst) + ' davon für alle in der Nähe, friert ' + s(d.eis) + ' ein', 'Verlangsamt ' + s(d.slowFor), 'Rückstoß'); break;
      case 'auroraschleier': o.push('Polarlicht umgibt dich ' + s(d.dur) + ' lang und wandert mit', 'Eigene Pokémon darin (auch du): Schild, erleiden 30 % weniger Schaden', 'Lichtstrahlen treffen jeden Gegner darin', uz(takte(d))); break;
      case 'gigasauger': o.push('Ranke saugt sich ' + s(d.dur) + ' lang am Ziel fest', uz(takte(d)), 'Heilt dich um ' + pct(d.saug) + ' des Schadens', 'Reißt, wenn das Ziel zu weit wegkommt. Wird es besiegt, springt sie auf den nächsten Gegner über'); break;
      case 'pilzspore': o.push(d.cnt3 + ' Pilze wachsen im Kreis um dich. Jeder platzt, wenn ein Gegner nahe kommt, sonst nach ' + s(d.dur), m + ' Schaden je Pilz', 'Jeder Gegner schläft einmal ' + s(d.schlaf) + ' ein'); break;
      case 'blitzmast': o.push('Stellt für ' + s(d.dur) + ' einen Mast auf, der immer auf den nächsten Gegner blitzt', uz(takte(d))); break;
      case 'ueberspannung': o.push('Lädt das Ziel auf. Nach ' + s(d.wait) + ' schlägt ein Blitz ein und trifft alle in der Nähe', m + ' Schaden', 'Jeder Treffer auf das Ziel bis dahin: +' + pct(d.up) + ' Schaden, höchstens +' + pct(d.upMax), 'Rückstoß'); break;
      case 'bizarroraum': o.push('Raum für ' + s(d.dur) + ', in dem die Zeit anders läuft', 'Gegner darin: Abklingzeiten laufen ' + pct(d.zeit) + ' langsamer', 'Eigene Pokémon darin (auch du): Abklingzeiten laufen ' + pct(d.zeit) + ' schneller', uz(takte(d))); break;
      case 'schicksalsband': o.push('Verbindet bis zu ' + d.cnt3 + ' Gegner ' + s(d.dur) + ' lang miteinander', m + ' Schaden beim Verbinden', 'Wird einer getroffen, erleiden die anderen ' + pct(d.teil) + ' des Schadens mit', 'Wird einer besiegt, verlieren die anderen ' + pct(d.reissKp) + ' ihrer max. KP'); break;
      case 'ueberwurf': o.push('Stürmt auf ein Ziel zu und wirft es auf den nächsten anderen Gegner', m + ' Schaden beim Packen', pct(d.wucht) + ' Schaden beim Aufprall für alle in der Nähe', 'Betäubt beim Aufprall ' + s(d.stunFor)); break;
      case 'schaufler': o.push('Gräbt sich ' + s(d.dig) + ' lang ein (nicht angreifbar) und bricht unter dem Ziel hervor, Fläche um dich', m + ' Schaden', 'Lässt Gegner ' + s(d.floatFor) + ' schweben'); break;
      case 'schmarotzer': o.push('Der eigene Schatten des Ziels greift es von hinten an', m + ' Schaden. Hat das Ziel einen höheren Schadenswert als du, zählt seiner (höchstens ' + (d.hoch === 2 ? 'doppelt' : num(d.hoch) + '-mal') + ' so viel wie deiner)', 'Schwächt ' + s(d.matt)); break;
      case 'nachtsichel': o.push('Sichel fliegt durch alle Gegner und Hindernisse und kehrt im Flug zu dir zurück', m + ' Schaden auf dem Hinweg, ' + pct(d.zurueck3) + ' auf dem Rückweg'); break;
      case 'ankerschuss': o.push('Anker an einer Kette zieht den ersten Gegner auf seinem Weg zu dir heran', m + ' Schaden', 'Danach hängt er ' + s(d.hold) + ' lang an der Kette und kommt nicht von dir weg'); break;
      case 'klikkdiskus': o.push(d.cnt3 + ' Zahnräder prallen von Gegnern, Hindernissen und dem Arenarand ab und fliegen zum nächsten Gegner weiter', m + ' Schaden je Treffer', 'Jedes Zahnrad prallt bis zu ' + d.prall + '-mal ab'); break;
      case 'drachentanz': o.push(s(d.dur) + ' lang kreisen zwei Drachengeister um dich und schnappen nach dem nächsten Gegner in der Nähe', uz(takte(d)), num(d.dur) + ' s lang: +' + pct(d.swift - 1) + ' Lauftempo und +' + pct(d.power - 1) + ' Schaden'); break;
      case 'drachenglut': o.push('Drachenfeuer dreht sich in ' + s(d.dur) + ' einmal ganz um dich herum, trifft jeden Gegner einmal', m + ' Schaden', 'Du bleibst dabei stehen. Eine Betäubung bricht es ab', 'Rückstoß'); break;
      case 'imitator': o.push('Setzt die letzte Attacke eines Gegners ein, am liebsten die des Ziels', 'Sehr starke Attacken und Schilde kann sie nicht nachmachen', 'Gibt es nichts nachzumachen: Stern auf das Ziel, ' + m + ' Schaden'); break;
      case 'rueckenwind': o.push('Breite Windfront weht hinter dir los und durch die Arena', m + ' Schaden', 'Eigene Pokémon, über die sie weht (auch du): Temposchub und −' + s(d.cdWeg) + ' Abklingzeit', 'Rückstoß'); break;
      case 'knuddler': o.push('Stürmt auf ein Ziel zu und rauft ' + s(d.dur) + ' lang mit ihm, dabei kann es nichts tun', 'Bis zu ' + pct(d.hits * d.mult) + ' Schaden in ' + s(d.dur) + ': ' + d.hits + ' Treffer mit je ' + m, 'Schwächt danach ' + s(d.matt), 'Heilt dich am Ende um ' + pct(d.heal3) + ' deiner max. KP'); break;
      case 'regenbogen': o.push('Weißer Strahl auf das Ziel. Dort bricht er in ' + d.cnt3 + ' bunte Strahlen, die weitere Gegner treffen', 'Lädt ' + s((d.chargeT || 0) + d.delay) + ' auf', m + ' Schaden für das Ziel, ' + pct(d.teil) + ' für jeden weiteren'); break;
    }
    return o;
  }
  function kurz(d, pct, s) {
    const m = pct(d.mult), T = d.tick ? m + ' je Treffer' : m;
    return {
      flammenwand: () => ['wer durch die Feuerwand geht, ' + s(d.dur), T, ['verbrennt immer', 'hält Geschosse auf']],
      irrlichter: () => ['bis zu ' + d.cnt3 + ' Gegner', m + ' je Flamme', ['verbrennt immer', '+' + pct(d.brennt - 1) + ' Schaden gegen Brennende']],
      blasenkaefig: () => ['ein Ziel, dann alle daneben', pct(d.fang) + ' + Platzen ' + m, ['schließt ' + s(d.hold) + ' ein']],
      wasserduese: () => ['bis zu ' + d.cnt3 + ' Gegner nacheinander', m + ' je Gegner', []],
      lawinenkugel: () => ['alle auf dem Weg, platzt am Ende', m + ' bis ' + pct(d.multEnd), ['wächst beim Rollen', 'friert beim Platzen ' + s(d.eis) + ' ein']],
      auroraschleier: () => ['alle nah bei dir, ' + s(d.dur), T, ['Schild für eigene Pokémon darin']],
      gigasauger: () => ['ein Ziel, ' + s(d.dur), T, ['heilt dich um ' + pct(d.saug) + ' des Schadens']],
      pilzspore: () => ['wer den Pilzen nahe kommt', m + ' je Pilz', ['Gegner schlafen ' + s(d.schlaf)]],
      blitzmast: () => ['nächster Gegner am Mast, ' + s(d.dur), T, []],
      ueberspannung: () => ['alle um das Ziel, nach ' + s(d.wait), m, ['stärker durch Treffer auf das Ziel']],
      bizarroraum: () => ['Fläche, ' + s(d.dur), T, ['Abklingzeiten: Gegner langsamer, Team schneller']],
      schicksalsband: () => ['bis zu ' + d.cnt3 + ' Gegner', m, ['Verbundene teilen ' + pct(d.teil) + ' ihres Schadens']],
      ueberwurf: () => ['ein Ziel, dann alle am Aufprall', m + ' + Aufprall ' + pct(d.wucht), ['wirft das Ziel auf andere', 'betäubt ' + s(d.stunFor)]],
      schaufler: () => ['alle um das Ziel', m, ['du bist ' + s(d.dig) + ' nicht angreifbar', 'lässt Gegner ' + s(d.floatFor) + ' schweben']],
      schmarotzer: () => ['ein Ziel, von hinten', m, ['nutzt den Schadenswert des Ziels', 'schwächt ' + s(d.matt)]],
      nachtsichel: () => ['alle auf dem Weg, zweimal', m + ' hin, ' + pct(d.zurueck3) + ' zurück', []],
      ankerschuss: () => ['erster Gegner auf dem Weg', m, ['zieht heran', 'hält ' + s(d.hold) + ' an der Kette']],
      klikkdiskus: () => [d.cnt3 + ' Zahnräder, springen von Gegner zu Gegner', m + ' je Treffer', ['prallen bis zu ' + d.prall + '-mal ab']],
      drachentanz: () => ['nächster Gegner bei dir, ' + s(d.dur), T, ['+' + pct(d.swift - 1) + ' Lauftempo', '+' + pct(d.power - 1) + ' Schaden']],
      drachenglut: () => ['alle im großen Kreis um dich', m, []],
      imitator: () => ['wie die nachgemachte Attacke', 'wie die nachgemachte Attacke', ['setzt die letzte Attacke eines Gegners ein']],
      rueckenwind: () => ['alle vor dir, breite Bahn', m, ['Team: Temposchub', 'Team: −' + s(d.cdWeg) + ' Abklingzeit']],
      knuddler: () => ['ein Ziel, ' + s(d.dur), m + ' je Treffer', ['Ziel kann nichts tun', 'schwächt ' + s(d.matt), 'heilt dich um ' + pct(d.heal3) + ' KP']],
      regenbogen: () => ['ein Ziel und bis zu ' + d.cnt3 + ' weitere', m + ', weitere ' + pct(d.teil), []]
    }[d.neu]();
  }

  // ---------- Verhalten im Kampf: Methoden für Sim. H = Helfer aus battle.js ----------
  // this.neu: laufende Attacken { n: Name, a: Anwender, def, k, t0, until, x, y … }. attach: hängt am Körper und endet mit dem Anwender
  function install(Sim, H) {
    const { dist, ell, inShape, fxDur, unmoved, BOOST, boosted, cdFor, CD_GRUND } = H;
    const near = (sim, a, p, r = Infinity, not = () => false) => sim.foesOf(a).filter(f => !f.sh && !not(f) && dist(f, p) <= r).sort((f, g) => dist(f, p) - dist(g, p));
    const hold = (f, u) => { f.st.stun = Math.max(f.st.stun || 0, u); f.st.root = Math.max(f.st.root || 0, u); f.dash = null; };
    const hit = (sim, o, f, m, e) => sim.hitUnit(o.a, f, (o.base ?? o.a.dmg) * m * (o.mul || 1), o.def, { fx: 0.5, small: true, ...e });
    const weg = (f, s) => { if (f.next < Infinity) f.next -= s; if (f.moves.length > 1) for (const m of f.moves) if (m.next < Infinity) m.next -= s; }; // Abklingzeiten kürzen
    const matt = (sim, f, s) => { if (!f.alive || sim.magOn(f)) return; if (!(f.st.tired > sim.t)) sim.events.push({ e: 'tired', f, x: f.x, y: f.y, t: sim.t }); f.st.tired = Math.max(f.st.tired || 0, sim.t + fxDur(f, s)); };
    const TUN = {
      flammenwand(o, dt) { // steht quer zur Schussrichtung; wer sie berührt, brennt
        const t = this.t, d = o.def, an = (x, y, w) => { const rx = x - o.x, ry = (y - o.y) / 0.75, q = rx * o.vx + ry * o.vy; return Math.abs(q) <= o.L && Math.abs(rx * o.vy - ry * o.vx) <= w; };
        for (const f of this.foesOf(o.a)) if (an(f.x, f.y, d.w) && !(o.last.get(f) > t - d.tick + 0.01)) { o.last.set(f, t); if (hit(this, o, f, d.mult, { fx: 0, area: true, tick: true }) > 0 && f.alive && !this.magOn(f)) this.burnUp(f, o.a); }
        const brennt = (x, y) => this.events.push({ e: 'neuPuff', k: 'fire', x, y, t });
        for (let i = this.pending.length - 1; i >= 0; i--) { const p = this.pending[i], D = p.def; if (!D || D.arch !== 'proj' || !p.c || t < p.t0 || !this.isFoe(o.a, p.a)) continue; const q = Math.min(1, (t - p.t0) / (p.at - p.t0 || 1)), x = p.ax + (p.x - p.ax) * q, y = p.ay + (p.y - p.ay) * q; if (an(x, y, 9)) { this.pending.splice(i, 1); this.events.push({ e: 'shotCut', c: p.c }); brennt(x, y); } }
        for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; if (this.isFoe(o.a, s.a) && an(s.x, s.y, 9)) { this.shots.splice(i, 1); brennt(s.x, s.y); } }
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
        const g = o.f; if (g) { o.fertig.add(g); if (g.alive && dist(g, a) <= 24) { this.events.push({ e: 'strike', def: d, vis: 'nDueseHit', k: 'water', x: g.x, y: g.y, ux: o.ux, uy: o.uy, r: 14, t, small: true }); hit(this, o, g, d.mult, { fx: 0.8 }); this.knock(g, o.ux, o.uy, d.knock, a); if (this.env) this.env.touch('water', g.x, g.y, 8, a, d); } if (!a.alive) return true; }
        const z = o.fertig.size >= d.cnt3 ? null : o.fertig.size ? near(this, a, a, d.jump, f => o.fertig.has(f))[0] : (o.b.alive && !o.b.sh ? o.b : near(this, a, a)[0]);
        a.dash = null; if (!z) { a.busyUntil = a.flyUntil = t; a.lungeT = 0; return true; }
        const l = dist(z, a) || 1, ux = (z.x - a.x) / l, uy = (z.y - a.y) / l, [x, y] = this.clampXY(z.x + ux * 9, z.y + uy * 9, 0.98); o.f = z; o.ux = ux; o.uy = uy; o.at = t + d.leg;
        a.kb = null; a.holdUntil = 0; a.st.root = 0; a.dash = { x, y, until: o.at }; a.flyUntil = a.busyUntil = o.at + 0.05; a.lungeT = t; a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
        this.events.push({ e: 'neuStrich', vis: 'nDuese', k: 'water', x: a.x, y: a.y, x2: x, y2: y, rush: d.leg, f: a, t });
      },
      lawinenkugel(o, dt) {
        const t = this.t, d = o.def, u = Math.min(1, o.way / d.weg); o.r = 6 + 17 * u; const m = d.mult + (d.multEnd - d.mult) * u;
        const zu = () => { this.events.push({ e: 'strike', def: d, vis: 'nLawineHit', k: 'ice', x: o.x, y: o.y, r: d.r, t, shake: 0.2 }); const L = this.foesOf(o.a).filter(f => ell(f.x, f.y, o.x, o.y) <= d.r).map(f => [f, f.hp + (f.barrier || 0)]); this.area(o.a, o.x, o.y, d.r, m * d.burst * (o.mul || 1), d.knock, d); for (const [f, h] of L) if (f.alive && f.hp + (f.barrier || 0) < h) this.iceUp(f, d.eis, o.a); };
        return this.neuFlug(o, dt, d.speed, q => {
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
      pilzspore(o) {
        const t = this.t, d = o.def, ende = t >= o.t0 + d.dur; let da = false;
        o.L.forEach((p, i) => {
          if (!p.on) return; const reif = t >= o.t0 + 0.4 + i * 0.04, wer = reif && this.foesOf(o.a).some(f => ell(f.x, f.y, p.x, p.y) <= 16);
          if (!wer && !(ende && t >= o.t0 + d.dur + i * 0.07)) { da = true; return; }
          p.on = false; this.events.push({ e: 'strike', def: d, vis: 'nPilzHit', k: 'grass', x: p.x, y: p.y, r: d.puff, t, small: true }); if (this.env) this.env.touch('grass', p.x, p.y, d.puff * 0.7, o.a);
          for (const f of this.foesOf(o.a)) if (ell(f.x, f.y, p.x, p.y) <= d.puff && hit(this, o, f, d.mult, { area: true }) > 0 && f.alive && !o.schlief.has(f) && this.sleep(f, fxDur(f, d.schlaf), o.a)) o.schlief.add(f);
        });
        return !da;
      },
      blitzmast(o) {
        const t = this.t, d = o.def; if (t < o.next) return; const f = near(this, o.a, o, Infinity, f => ell(f.x, f.y, o.x, o.y) > d.r)[0]; if (!f) return; // wartet geladen, bis jemand nahe genug ist
        o.next = Math.max(t, o.next) + d.tick; o.puls = t; o.ziel = { x: f.x, y: f.y, s: o.n0 = (o.n0 || 0) + 1 }; hit(this, o, f, d.mult, { fx: 0.5, tick: true }); this.events.push({ e: 'neuPuff', k: 'electric', x: f.x, y: f.y, t }); if (this.env) this.env.touch('electric', f.x, f.y, 6, o.a);
      },
      ueberspannung(o) {
        const t = this.t, d = o.def, f = o.f; if (f.alive && !f.sh) { o.x = f.x; o.y = f.y; if (t < o.until) return; }
        this.events.push({ e: 'strike', def: d, vis: 'nUeberHit', k: 'electric', x: o.x, y: o.y, r: d.r, up: o.up, t, shake: d.shake, big: true }); this.area(o.a, o.x, o.y, d.r, d.mult * (1 + o.up), d.knock, d); return true;
      },
      bizarroraum(o, dt) {
        const t = this.t, d = o.def, tick = t >= o.next; if (tick) { o.next += d.tick; if (this.env) this.env.touch('psychic', o.x, o.y, o.r * 0.7, o.a); }
        for (const f of this.alive()) { if (f.sh || ell(f.x, f.y, o.x, o.y) > o.r) continue; const foe = this.isFoe(o.a, f); if (foe) { if (!this.magOn(f)) this.pauseCd(f, dt * d.zeit * (f.elite ? 0.25 : 1)); if (tick) hit(this, o, f, d.mult, { fx: 0.25, quiet: true, area: true, tick: true }); } else if (f === o.a || this.sides) this.pauseCd(f, -dt * d.zeit); }
      },
      schicksalsband(o) {
        const t = this.t, d = o.def, tot = o.fs.filter(f => !f.alive); o.fs = o.fs.filter(f => f.alive);
        for (const g of tot) for (const f of o.fs) if (f.alive) { this.events.push({ e: 'strike', def: d, vis: 'nBandHit', k: 'psychic', x: f.x, y: f.y, x0: g.x, y0: g.y, r: 13, t, small: true }); this.neuMit(o.a, f, f.maxHp * d.reissKp * (f.elite ? 0.25 : 1)); }
        return o.fs.length < 2 || t > o.until;
      },
      schaufler(o, dt) { // unter der Erde: folgt dem Ziel, taucht dort auf
        const t = this.t, a = o.a, d = o.def; if (!a.alive || !a.sh || !a.sh.dig) return true;
        if (!o.b.alive || o.b.sh) o.b = near(this, a, o)[0] || o.b; const l = dist(o.b, o), s = Math.min(l, Math.max(85, l / Math.max(0.1, o.until - t - 0.15)) * dt);
        if (t > o.t0 + 0.3 && l > 1) { const [x, y] = this.clampXY(o.x + (o.b.x - o.x) / l * s, o.y + (o.b.y - o.y) / l * s, 0.97); o.x = x; o.y = y; if (!this.env || this.env.free(x, y)) { a.sh.x = x; a.sh.y = y; } }
        if (t < o.until) return; const { x, y } = a.sh; a.sh = null; a.x = x; a.y = y; a.riseT = null; a.kb = a.dash = null; a.busyUntil = 0; a.leapT0 = t; a.leapT1 = t + 0.3; a.cell = null; a.track = 0; a.retgt = 0;
        this.events.push({ e: 'strike', def: d, vis: 'nGrabHit', k: 'fighting', x, y, r: d.r, t, shake: d.shake, big: true }); if (!this.area(a, x, y, d.r, d.mult, d.knock, d)) this.events.push({ e: 'miss', a, b: o.b, k: 'fighting', x, y, t, quiet: true }); return true;
      },
      nachtsichel(o, dt) {
        const t = this.t, d = o.def, treffer = m => { for (const f of this.foesOf(o.a)) if (!o.hit.has(f) && ell(f.x, f.y, o.x, o.y) <= d.touch + 3) { o.hit.add(f); hit(this, o, f, m, { fx: 0.8 }); this.events.push({ e: 'strike', def: d, vis: 'nSichelHit', k: 'dark', x: f.x, y: f.y, ux: o.ux, uy: o.uy, r: 13, t, small: true }); } for (const R of [...this.rocks]) if (R.hp > 0 && !o.hit.has(R) && hyp(R.x - o.x, (R.y - o.y) / 0.75) <= R.r + 6) { o.hit.add(R); this.hitObst(R, o.a.dmg * m, o.a, 'dark'); } };
        if (!o.back) return this.neuFlug(o, dt, d.speed * Math.max(0.22, 1 - 0.8 * o.way / d.len), q => { o.way += q; treffer(d.mult); if (o.way < d.len && (o.way < 12 || inShape(this.arena.feet, o.x, o.y))) return false; o.back = t; o.hit = new Set(); return 'weiter'; });
        const z = o.a.alive && !o.a.sh ? o.a : o.z || o; o.z = { x: z.x, y: z.y }; const l = dist(z, o), v = d.speed * Math.min(1.35, 0.3 + (t - o.back) * 3); if (l <= v * dt + 5 || t > o.back + 2.5) return true;
        o.ux = (z.x - o.x) / l; o.uy = (z.y - o.y) / l; const n = Math.ceil(v * dt / 5); for (let i = 0; i < n; i++) { o.x += o.ux * v * dt / n; o.y += o.uy * v * dt / n; treffer(d.zurueck3); }
      },
      ankerschuss(o, dt) {
        const t = this.t, d = o.def, a = o.a; if (a.sh) return true;
        if (o.f) { const f = o.f; if (!f.alive || f.sh || t > o.until || this.magOn(f)) return true; o.x = f.x; o.y = f.y; const l = dist(f, a); if (l > d.leine && !(f.dash && f.dash.until > t) && !unmoved(f)) { const ox = f.x, oy = f.y, s = Math.min(l - d.leine, 130 * dt); f.x += (a.x - f.x) / l * s; f.y += (a.y - f.y) / l * s; this.clamp(f); if (this.env) this.env.walls(f, ox, oy); o.straff = t; } return l > 150; }
        if (o.heim) { const l = dist(a, o); if (l < 12) return true; const s = Math.min(l, d.speed * 1.3 * dt); o.x += (a.x - o.x) / l * s; o.y += (a.y - o.y) / l * s; return; }
        return this.neuFlug(o, dt, d.speed, q => {
          o.way += q; const R = this.neuFels(o.x, o.y, 3); if (R) { this.hitObst(R, a.dmg * d.mult, a, 'metal'); this.events.push({ e: 'neuPuff', k: 'metal', x: o.x, y: o.y, t }); o.heim = true; return 'weiter'; }
          const f = this.foesOf(o.a).find(f => !f.sh && ell(f.x, f.y, o.x, o.y) <= d.touch);
          if (f) {
            this.events.push({ e: 'strike', def: d, vis: 'nAnkerHit', k: 'metal', x: f.x, y: f.y, ux: o.ux, uy: o.uy, r: 13, t, shake: 0.12 }); const h = hit(this, o, f, d.mult, { fx: 1, small: false });
            if (!(h > 0) || !f.alive || this.magOn(f) || o.a !== a) { o.heim = true; return 'weiter'; }
            o.f = f; o.until = t + 0.25 + fxDur(f, d.hold); if (!unmoved(f) && !(f.floatUntil > t)) { const l = dist(f, a) || 1, k = Math.max(0, l - 36); f.kb = null; f.holdUntil = 0; f.dash = { x: f.x + (a.x - f.x) / l * k, y: f.y + (a.y - f.y) / l * k, until: t + 0.22 }; f.st.root = Math.max(f.st.root || 0, t + 0.22); } return 'weiter';
          }
          if (o.way > d.len || (o.way > 12 && !inShape(this.arena.feet, o.x, o.y))) { o.heim = true; if (!o.f) this.events.push({ e: 'miss', a, b: null, k: 'metal', x: o.x, y: o.y, t, quiet: true }); return 'weiter'; } return false;
        });
      },
      klikkdiskus(o, dt) {
        const t = this.t, d = o.def; if (t < o.t0) return; if (t > o.until) return true;
        const neu = f0 => { const g = near(this, o.a, o, 160, f => f === f0)[0]; if (g) { const l = dist(g, o) || 1; o.ux = (g.x - o.x) / l; o.uy = (g.y - o.y) / l; } else if (!f0) { o.ux = -o.ux; o.uy = -o.uy; } o.prall--; o.knick = t; this.events.push({ e: 'neuPuff', k: 'metal', x: o.x, y: o.y, t }); return o.prall < 0 ? true : 'weiter'; };
        return this.neuFlug(o, dt, d.speed, () => {
          const f = this.foesOf(o.a).find(f => f !== o.letzt && !f.sh && ell(f.x, f.y, o.x, o.y) <= d.touch); if (f) { o.letzt = f; hit(this, o, f, d.mult, { fx: 0.7 }); return neu(f); }
          const R = this.neuFels(o.x, o.y, 4); if (R && o.fels !== R) { o.fels = R; o.letzt = null; this.hitObst(R, o.a.dmg * d.mult, o.a, 'metal'); return neu(null); }
          if (!inShape(this.arena.feet, o.x, o.y)) { [o.x, o.y] = this.clampXY(o.x, o.y, 0.97); o.letzt = o.fels = null; return neu(null); } return false;
        });
      },
      drachentanz(o) {
        const t = this.t, d = o.def; if (t < o.next) return; const f = near(this, o.a, o.a, Infinity, f => ell(f.x, f.y, o.x, o.y) > d.r)[0]; if (!f) return;
        o.next = Math.max(t, o.next) + d.tick; o.i = 1 - (o.i || 0); o.biss = { i: o.i, t, f }; hit(this, o, f, d.mult, { fx: 0, tick: true }); this.events.push({ e: 'strike', def: d, vis: 'nBiss', k: 'dragon', x: f.x, y: f.y, r: 11, t, small: true });
      },
      drachenglut(o) {
        const t = this.t, d = o.def, a = o.a; if (a.sh || a.item !== 'heavy' && (a.st.stun > t || a.st.sleep > t)) { a.holdUntil = a.busyUntil = t; return true; } a.holdUntil = a.busyUntil = Math.min(o.until, t + 0.1);
        const q = Math.min(1, (t - o.t0) / d.dur) * TAU, p = o.q || 0; o.q = q; o.ang = o.w0 + o.dreh * q;
        for (const f of this.foesOf(a)) { if (o.hit.has(f) || ell(f.x, f.y, a.x, a.y) > d.r) continue; let w = o.dreh * (Math.atan2((f.y - a.y) / 0.75, f.x - a.x) - o.w0); w = (w % TAU + TAU) % TAU; if (w > TAU - 0.12) w = 0; if (w > q + 0.1 || w < p - 0.3) continue; o.hit.add(f); const l = dist(f, a) || 1; if (hit(this, o, f, d.mult, { area: true, small: false }) > 0) this.knock(f, (f.x - a.x) / l, (f.y - a.y) / l, d.knock, a); if (!a.alive) return true; }
        if (this.env && !(o.env > t)) { o.env = t + 0.12; for (const l of [0.45, 0.9]) this.env.touch('dragon', a.x + cos(o.ang) * d.r * l, a.y + sin(o.ang) * d.r * l * 0.75, 9, a, d); }
      },
      rueckenwind(o, dt) {
        const t = this.t, d = o.def; o.way += d.tempo * dt; o.x = o.x0 + o.ux * o.way; o.y = o.y0 + o.uy * o.way;
        for (const f of this.alive()) { if (o.hit.has(f) || f.sh) continue; const rx = f.x - o.x0, ry = f.y - o.y0, al = rx * o.ux + ry * o.uy; if (al > o.way || al < o.way - 40 || Math.abs(rx * o.uy - ry * o.ux) > d.w) continue; o.hit.add(f);
          if (this.isFoe(o.a, f)) { if (hit(this, o, f, d.mult, { fx: 0.6, area: true }) >= 0) this.knock(f, o.ux, o.uy, d.knock, o.a); }
          else if (f === o.a || this.sides) { f.st.boost = { from: boosted(f, t) ? f.st.boost.from : t, until: t + BOOST.dur }; weg(f, d.cdWeg); this.events.push({ e: 'neuSchub', f, x: f.x, y: f.y, t }); } }
        if (this.env && (o.tq = (o.tq || 0) + d.tempo * dt) > 20) { o.tq = 0; for (const s of [-0.6, 0, 0.6]) this.env.touch('normal', o.x - o.uy * d.w * s, o.y + o.ux * d.w * s, 12, o.a); }
        return o.way > d.len;
      },
      knuddler(o) {
        const t = this.t, d = o.def, a = o.a, f = o.f, frei = () => { if (a.alive) { a.holdUntil = a.busyUntil = t; } if (f.alive && f.st.stun <= o.until + 0.01) { f.st.stun = f.st.root = t; } };
        if (!f.alive || a.sh || f.sh || dist(a, f) > 34) { frei(); return true; } o.x = (a.x + f.x) / 2; o.y = (a.y + f.y) / 2;
        if (t >= o.next) { o.next += d.dur / d.hits; o.n0++; o.puls = t; hit(this, o, f, d.mult, { fx: 0, tick: true }); }
        if (o.n0 < d.hits && f.alive) return; frei(); if (f.alive) matt(this, f, d.matt); if (a.alive) this.heal(a, Math.max(1, Math.round(a.maxHp * d.heal3)), a); this.events.push({ e: 'strike', def: d, vis: 'nKnuddelHit', k: 'fairy', x: o.x, y: o.y, r: 16, t, small: true }); return true;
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
      lawinenkugel(p, a, b, d) { const l = dist(b, a) || 1, g = b.alive && !b.sh; const ux = g ? (b.x - a.x) / l : p.ux, uy = g ? (b.y - a.y) / l : p.uy; return { x: a.x + ux * 8, y: a.y + uy * 8, ox: a.x, oy: a.y, ux, uy, way: 0, r: 6, hit: new Set(), flug: true, until: this.t + 9 }; },
      auroraschleier(p, a, b, d) { return { x: a.x, y: a.y, r: d.r, attach: true, until: this.t + d.dur, next: this.t + 0.05 }; },
      gigasauger(p, a, b, d) { const t = this.t; if (!b.alive || b.sh || dist(b, a) > d.reiss) { this.events.push({ e: 'miss', a, b, k: 'grass', x: p.x, y: p.y, t }); return null; } const s = this.neuSperre(a, a.x, a.y, b.x, b.y); if (s) return null; return { f: b, x: b.x, y: b.y, attach: true, t1: t, until: t + d.dur, next: t + 0.05 }; },
      pilzspore(p, a, b, d) { const w0 = this.rnd() * TAU, L = []; for (let i = 0; i < d.cnt3; i++) { const w = w0 + i / d.cnt3 * TAU, [x, y] = this.clampXY(a.x + cos(w) * d.ring, a.y + sin(w) * d.ring * 0.75, 0.97); L.push({ x, y, on: true }); } return { x: a.x, y: a.y, r: d.r, L, until: Infinity, schlief: new Set() }; },
      blitzmast(p, a, b, d) { const [x, y] = this.clampXY(p.ax + (p.x - p.ax) * 0.72, p.ay + (p.y - p.ay) * 0.72, 0.96); return { x, y, r: d.r, until: this.t + d.dur, next: this.t + 0.3 }; },
      ueberspannung(p, a, b, d) { if (!b.alive || b.sh) { const g = near(this, a, p, 50)[0]; if (!g) return null; b = g; } return { f: b, x: b.x, y: b.y, up: 0, until: this.t + d.wait }; },
      bizarroraum(p, a, b, d) { return { x: p.x, y: p.y, r: d.r, until: this.t + d.dur, next: this.t + 0.05 }; },
      schicksalsband(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh) b = near(this, a, p, 60)[0]; if (!b) return null; const fs = [b, ...near(this, a, b, d.jump, f => f === b)].slice(0, d.cnt3), da = fs.filter(f => this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.6, small: true }) > 0 && f.alive);
        this.events.push({ e: 'neuPuff', k: 'psychic', x: b.x, y: b.y, t }); return da.length ? { fs: da, x: b.x, y: b.y, until: t + d.dur } : null;
      },
      ueberwurf(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh || dist(b, a) > d.range + 12) { this.events.push({ e: 'miss', a, b, k: 'fighting', x: p.x, y: p.y, t }); return null; }
        const h = this.hitUnit(a, b, a.dmg * d.mult, d, { fx: 1 }); this.events.push({ e: 'strike', def: d, vis: 'nPack', k: 'fighting', x: b.x, y: b.y, r: 12, t, small: true }); if (!(h > 0) || !b.alive) return null;
        const fest = unmoved(b) || this.magOn(b) || b.floatUntil > t || this.spared(b), g = near(this, a, b, d.weit, f => f === b)[0], l = dist(a, b) || 1; let x = b.x, y = b.y; if (!fest) { if (g) { x = g.x; y = g.y; } else { x = a.x - (b.x - a.x) / l * 40; y = a.y - (b.y - a.y) / l * 40; } [x, y] = this.clampXY(x, y, 0.95); if (this.env && !this.env.free(x, y)) { x = b.x; y = b.y; } }
        if (!fest) { b.kb = null; b.holdUntil = 0; b.st.root = 0; b.dash = { x, y, until: t + d.flug }; b.leapT0 = t; b.leapT1 = b.flyUntil = t + d.flug; this.events.push({ e: 'neuStrich', vis: 'nWurf', k: 'fighting', x: b.x, y: b.y, x2: x, y2: y, rush: d.flug, f: b, t }); }
        this.pending.push({ neuLand: true, at: t + (fest ? 0.15 : d.flug), a, b, def: d, k: p.k, x, y }); return null;
      },
      schaufler(p, a, b, d) { const t = this.t; if (a.sh) return null; a.sh = { t0: t, until: t + d.dig + 0.3, x: a.x, y: a.y, heal: 0, dig: true }; a.kb = a.dash = null; a.moving = false; a.floatUntil = a.liftUntil = 0; a.busyUntil = t + d.dig; this.events.push({ e: 'neuPuff', k: 'fighting', x: a.x, y: a.y, t }); return { b, x: a.x, y: a.y, attach: false, eigen: true, until: t + d.dig }; },
      schmarotzer(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh) { this.events.push({ e: 'miss', a, b, k: 'dark', x: p.x, y: p.y, t, quiet: true }); return null; }
        this.events.push({ e: 'strike', def: d, vis: 'nSchattenHit', k: 'dark', x: b.x, y: b.y, f: b, ux: p.ux, r: 14, t }); if (this.env) this.env.touch('dark', b.x, b.y, 8, a, d);
        if (this.hitUnit(a, b, Math.min(Math.max(a.dmg, b.dmg), a.dmg * d.hoch) * d.mult, d, { fx: 1 }) > 0) matt(this, b, d.matt); return null;
      },
      nachtsichel(p, a, b, d) { const l = dist(b, a) || 1, ux = b.alive ? (b.x - a.x) / l : p.ux, uy = b.alive ? (b.y - a.y) / l : p.uy; return { x: a.x + ux * 8, y: a.y + uy * 8, ox: a.x, oy: a.y, ux, uy, way: 0, r: d.r, hit: new Set(), flug: true, until: this.t + 5 }; },
      ankerschuss(p, a, b, d) { const l = dist(b, a) || 1, ux = b.alive ? (b.x - a.x) / l : p.ux, uy = b.alive ? (b.y - a.y) / l : p.uy; return { x: a.x + ux * 8, y: a.y + uy * 8, ox: a.x, oy: a.y, ux, uy, way: 0, r: 10, hit: new Set(), flug: true, attach: true, frei: true, until: this.t + 4 }; },
      klikkdiskus(p, a, b, d) { const w0 = Math.atan2((b.alive ? b.y : p.y) - a.y, (b.alive ? b.x : p.x) - a.x); return Array.from({ length: d.cnt3 }, (_, i) => { const w = w0 + (i ? 0.5 : 0) * (this.rnd() < 0.5 ? 1 : -1); return { x: a.x + cos(w) * 8, y: a.y + sin(w) * 8, ox: a.x, oy: a.y, ux: cos(w), uy: sin(w), i, prall: d.prall, r: 8, hit: new Set(), flug: true, t0: this.t + i * 0.18, until: this.t + d.life + i * 0.18 }; }); },
      drachentanz(p, a, b, d) { const t = this.t; a.st.swift = { until: t + d.dur, mul: d.swift, fire: true }; a.st.power = { until: t + d.dur, mul: Math.max(d.power, a.st.power && a.st.power.until > t ? a.st.power.mul : 0) }; return { x: a.x, y: a.y, r: d.r, attach: true, until: t + d.dur, next: t + 0.35 }; },
      drachenglut(p, a, b, d) { const t = this.t, w = Math.atan2(((b.alive ? b.y : p.y) - a.y) / 0.75, (b.alive ? b.x : p.x) - a.x), s = this.rnd() < 0.5 ? 1 : -1; a.holdUntil = a.busyUntil = t + 0.1; return { x: a.x, y: a.y, r: d.r, w0: w - s * 0.35, ang: w, dreh: s, attach: true, hit: new Set(), until: t + d.dur }; },
      rueckenwind(p, a, b, d) { return { x0: a.x - p.ux * 32, y0: a.y - p.uy * 32, x: a.x, y: a.y, ux: p.ux, uy: p.uy, way: 0, r: d.w, hit: new Set(), until: this.t + 3 }; },
      knuddler(p, a, b, d) {
        const t = this.t; if (!b.alive || b.sh || dist(b, a) > d.range) { this.events.push({ e: 'miss', a, b, k: 'fairy', x: p.x, y: p.y, t }); return null; } if (this.magOn(b)) { this.hitUnit(a, b, a.dmg * d.mult, d, { fx: 0 }); return null; }
        a.holdUntil = a.busyUntil = t + d.dur + 0.1; a.dash = a.kb = null; if (!unmoved(b)) b.kb = null; hold(b, t + fxDur(b, d.dur)); return { f: b, x: b.x, y: b.y, attach: true, n0: 0, until: t + d.dur + 0.1, next: t + 0.02 };
      },
      regenbogen(p, a, b, d) {
        const t = this.t; let x = b.x, y = b.y, ok = b.alive && !b.sh && hyp(b.x - p.x, b.y - p.y) <= 24; if (!ok) { const l = d.range; [x, y] = this.clampXY(p.ax + p.ux * l, p.ay + p.uy * l, 0.98); }
        const s = this.neuSperre(a, p.ax, p.ay, x, y, true); if (s) { x = s.x; y = s.y; ok = false; }
        const L = s ? [] : near(this, a, { x, y }, d.jump, f => f === b).slice(0, d.cnt3); this.events.push({ e: 'strike', def: d, vis: 'nBogen', k: 'fairy', x: p.ax, y: p.ay, x2: x, y2: y, ux: p.ux, uy: p.uy, w: d.w, zu: L.map(f => ({ f, x: f.x, y: f.y })), bricht: !s, r: 14, t, shake: 0.12 });
        if (this.env) this.env.touch('fairy', x, y, 8, a, d); if (ok) this.hitUnit(a, b, a.dmg * d.mult, d, { fx: 1 }); else if (!s) this.events.push({ e: 'miss', a, b, k: 'fairy', x, y, t }); if (L.length) this.pending.push({ neuTeil: L, at: t + 0.14, a, b, def: d, k: p.k }); return null;
      }
    };
    Object.assign(Sim.prototype, {
      // Hindernis an dieser Stelle (Brunnen und anderes Niedriges zählt nicht)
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
        const t = this.t;
        for (const o of [...this.neu]) {
          if (o.attach && o.a.alive && !o.frei && !o.f && !o.b) { o.x = o.a.x; o.y = o.a.y; }
          const k = o.a.k; o.a.k = o.k; this.flaeche = o.def.tick || o.L ? o : null; let ende = o.aus || (o.attach && !o.a.alive);
          if (!ende) ende = TUN[o.n].call(this, o, dt) || (t > o.until && !['blasenkaefig', 'ueberspannung', 'schaufler', 'schicksalsband'].includes(o.n)); this.flaeche = null; o.a.k = k; if (ende) o.weg = true;
        }
        for (let i = this.neu.length - 1; i >= 0; i--) if (this.neu[i].weg) { const o = this.neu.splice(i, 1)[0]; if (o.f && o.f.cage === o) { o.f.cage = null; o.f.floatUntil = Math.min(o.f.floatUntil || 0, t); o.f.liftUntil = Math.min(o.f.liftUntil || 0, t); } this.events.push({ e: 'neuEnde', o, t }); }
      },
      // Nach jedem Treffer: Käfig platzt, Überspannung lädt sich auf, Schicksalsband teilt den Schaden
      neuHit(a, b, d, def) {
        for (const o of this.neu) { if (o.def === def || !this.isFoe(o.a, b) || (a !== o.a && this.isFoe(o.a, a))) continue;
          if (o.n === 'blasenkaefig' && o.f === b) o.platzt = true; else if (o.n === 'ueberspannung' && o.f === b) { o.up = Math.min(o.def.upMax, o.up + o.def.up); o.puls = this.t; }
          else if (o.n === 'schicksalsband' && o.fs.includes(b)) { o.puls = this.t; o.von = b; for (const f of o.fs) if (f !== b && f.alive) this.neuMit(o.a, f, d * o.def.teil); } }
      },
      neuMit(a, f, d) { d = Math.max(1, Math.round(d)); this.events.push({ e: 'neuMit', f, d, t: this.t }); this.hurt(f, d, 'band', a); },
      // Stahlwalze und Raumschlag beenden, was liegt oder fliegt; was an einem Körper hängt, bleibt. on(x, y, rx, ry): berührt es die Stelle?
      neuCrush(a, on, done, alles) {
        for (let i = this.neu.length - 1; i >= 0; i--) { const o = this.neu[i], r = o.r || 8; if (!this.isFoe(a, o.a) || o.eigen || (!alles && (o.attach || o.fs || o.f))) continue; // alles: Raumschlag reißt auch ab, was an Körpern hängt
          const da = o.L && o.n === 'flammenwand' ? [-1, -0.5, 0, 0.5, 1].some(q => on(o.x + o.vx * o.L * q, o.y + o.vy * o.L * q * 0.75, 8, 6)) : o.n === 'pilzspore' ? o.L.some(p => p.on && on(p.x, p.y, 5, 4)) : o.fs ? o.fs.some(f => on(f.x, f.y, 6, 5)) : on(o.x, o.y, o.n === 'blitzmast' ? 8 : r, (o.n === 'blitzmast' ? 8 : r) * 0.75);
          if (da) { o.aus = true; done(o.x, o.y, Math.min(r, 34), o.k); } }
      },
      // Imitator: letzte Attacke des Ziels, sonst die eines anderen Gegners. Nicht: Schilde, Hilfen, lange Aufladungen, sehr lange Abklingzeiten
      neuCopy(a, b, d) {
        const t = this.t, geht = D => D && !D.metronome && D.neu !== 'imitator' && !D.ult && !D.blades && !D.aura && !D.wind && !D.hover && !D.charge && !D.fort && !D.allyHeal && !D.teamHeal && !['mirror', 'magsalve', 'hand', 'taunt', 'phantom', 'judgment', 'soulChain', 'blaze', 'volcano'].includes(D.arch) && !(D.arch === 'dream' && !D.neu) && cdFor(CD_GRUND, D, 2) <= d.cdMax;
        const g = [b, ...near(this, a, a, Infinity, f => f === b)].find(f => geht(f.lastD)); if (!g) return false; const Q = g.lastD, trig = this.trigOf(Q, Q.k), l = dist(b, a) || 1;
        const D = { ...Q, vt: d.vt, ringCut: d.ringCut, hand: d.hand, late: d.late, chargeT: 0, delay: Math.max(Q.delay || 0, Q.chargeT ? 0.55 : 0) || Q.delay, startN: 0, charges: 0, recoil: 0, nach: true };
        const s = Math.max(0, l - Math.max(16, trig * 0.85)); a.busyUntil = t + d.sprung + 0.05; if (s > 1) { a.holdUntil = 0; a.dash = { x: a.x + (b.x - a.x) / l * s, y: a.y + (b.y - a.y) / l * s, until: t + d.sprung }; }
        this.events.push({ e: 'neuKopie', f: a, von: g, n: D.n, k: D.k, x: a.x, y: a.y, t }); this.pending.push({ neuNach: D, at: t + d.sprung, a, b, def: d, k: a.k }); return true;
      }
    });
  }
  const api = { DEF, PASST, arten, looks, fit, lang, kurz, install, takte };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NeueAttacken = api;
})(typeof self !== 'undefined' ? self : this);
