// Welche Attacken passen zu welchem Pokémon? Erzeugt mit tools/fit/build.js, nicht von Hand ändern.
// Grundlage: Attacken-Lernlisten und Körperformen (PokeAPI) und die Attackennamen auf den echten Karten (TCGdex).
// DATA: Art → je Typ eine Ziffer pro Attacke (0 = passt kaum, 9 = Paradeattacke, - = passt nie), Reihenfolge wie IDS[Typ].
// WORDS: Kommt so ein Wort im Namen der echten Attacke auf der Karte vor, passt die Attacke besonders gut zu genau dieser Karte.
(function (root) {
  const IDS = {"fire":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 blaze phoenix fireMane firePunch blazeKick","water":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 hydroCannon tentacle jawWater razorShell crab spaceRend splash","ice":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 iceFang","grass":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 bloom woodHammer bugBite webShot scaleWind hornRush bugBuzz uTurn leafBlade xScissor sludgeG venomFangG","electric":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 magnet bearTrap thunderFang","psychic":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 x5 psyHammer dreamMist shadowBall moonForce psyBlade sludgeP venomFangP phantomRift illusionP mirrorBubble","fighting":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 spinKick pillar auraSphere bearTrapF counter","dark":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 crows illusion sludge crunch venomFang dreamEater taunt","metal":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 kingBlade auraSphereM bearTrapM ram steelRoller steelWing steelBite magSalve timeRoar splash","dragon":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 tailSweep phantomRift skyDive timeRoar spaceRend","normal":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 bellyFlop illusionN featherGale hyperFang furySwipes","fairy":"s1 s2 s3 s4 s5 v1 v2 v3 v4 v5 ribbons sugarRain"};
  for (const k in IDS) IDS[k] = IDS[k].split(' ');
  const WORDS = {
    fire: [/ember|spark|flare\b|singe|glut\b|funke/i, /flamethrower|fire breath|burning breath|incinerate|heat blast|flammenwurf|feuerodem/i, /fire spin|flame wheel|vortex|whirl|feuerwirbel|flammenrad|wirbel/i, /inferno|fire blast|flare blitz|burn everything|feuersturm|flammenblitz/i, /eruption|lava|magma|volcan|earth power|rock slide|ancient power|eruption|vulkan/i, /smog|smokescreen|trap|sand tomb|falle|rauchwolke/i, /heat wave|overheat|heat|hitze/i, /protect|iron defense|withdraw|shell|harden|bulwark|shield|armor|schild|panzer/i, /bitter blade|sword|blade|slash|cut\b|sever|cleave|sacred fire|klinge|schwert|schlitzer|schnitt|säbel|hieb/i, /fiery dance|storm|hurricane|tornado|quiver dance|twister|sturm|tanz/i, null, /sky attack|brave bird|fly\b|wing|feather|peck|flügel|sturzflug/i, /flame charge|stomp|quick attack|extreme speed|flare blitz|take down|dash|run\b|nitroladung/i, /punch|blast fist|schlag|hieb/i, /kick|feuerfeger|fußkick/i],
    water: [/water gun|bubble|squirt|splash|aquaknarre|blubber/i, /bubble beam|water pulse|scald|blubbstrahl|aquawelle/i, /whirlpool|vortex|whirl|twister|rain dance|strudel|windhose/i, /surf\b|wave|muddy water|dive\b|surfer|welle/i, /tsunami|surf\b|origin pulse|water spout|tidal|deluge|flood|flut|ozean/i, /protect|withdraw|shell|harden|bubble|iron defense|schutz|panzer/i, /life dew|aqua ring|refresh|heal|soak|wish|heil|wasserring/i, /trap|clamp|whirlpool|spikes|net|falle|klammer/i, /rain dance|life dew|aqua ring|heal|rain|regentanz|regen/i, /hydro pump|hydro cannon|water cannon|jet|hydropumpe|aquahaubitze/i, null, /constrict|wrap|tentacle|bind|octolock|tentakel/i, /bite|crunch|\bfang|rend|jaw|knirscher|biss|zahn/i, /razor shell|slash|blade|kalkklinge|klinge|schlitzer|schnitt/i, /crabhammer|vice grip|pincer|krabbhammer|klammer/i, null, /splash|platscher/i],
    ice: [/powder snow|frost breath|icy wind|breath|pulverschnee|eisesodem|eissturm|odem|hauch/i, /icy wind|snow|avalanche|eissturm|schnee/i, /blizzard|snowscape|aurora|icy wind|schneesturm/i, /ice beam|icicle|spear|lance|ice shard|eisstrahl|eisspeer|eiszapfen/i, /blizzard|freeze|glacial|absolute zero|blizzard/i, /spikes|ice shard|trap|falle/i, /icicle|ice ball|iron defense|withdraw|shell|harden|mountain gale|eiszapfen/i, /freeze|icicle|spikes|frost|frostfalle/i, /hail|avalanche|icicle crash|ice ball|hagel|lawine/i, /icicle crash|glacier|glacial lance|mountain gale|iceberg|sheer cold|eiszapfhagel|gletscher/i, /ice fang|bite|crunch|\bfang|eiszahn|biss|knirscher/i],
    grass: [/razor leaf|leafage|leaf\b|magical leaf|rasierblatt|blatt/i, /vine whip|power whip|vine|rankenhieb|blattgeißel/i, /needle|thorn|spike|pin missile|cotton spore|ingrain|dorn|nadel|stachel/i, /leaf storm|petal|leaf tornado|hurricane|whirl|grassy|blättersturm|blüten|grasmixer|wirbel|orkan/i, /solar beam|solar blade|sunny day|sun|solarstrahl|sonne/i, /leech seed|spikes|seed|worry seed|egelsamen|samen/i, /aromatherapy|synthesis|life dew|sweet scent|honey|heal|nectar|aromakur|synthese|honig/i, /cotton guard|spiky shield|protect|petal|grassy terrain|watteschild|schild/i, /vine whip|power whip|wrap|bind|constrict|grass knot|vine|strauchler|wickel/i, /ingrain|forest|wood|frenzy plant|forest's curse|grassy terrain|jungle|flora-statue|wald/i, /petal|flower|bloom|sweet scent|blüte/i, /wood hammer|hammer|branch poke|horn leech|holzhammer/i, /bug bite|bite|crunch|lunge|leech life|fang|gnaw|käferbiss|biss/i, /string shot|sticky web|web|thread|net\b|silk|fadenschuss|netz|faden/i, /silver wind|powder|gust|whirlwind|quiver dance|flutter|scale|silberhauch|puder|wind/i, /megahorn|horn|take down|charge|ram|vielender|horn/i, /bug buzz|buzz|supersonic|screech|chatter|käfergebrumm|gebrumm|summ|superschall/i, /u turn|quick attack|agility|first impression|lunge|speed|kehrtwende|ruckzuck|überrumpler/i, /leaf blade|blade|slash|cut\b|laubklinge|klinge|schlitzer|schnitt/i, /x scissor|slash|scissor|cut\b|fury cutter|cutter|blade|kreuzschere|schlitzer|schnitt|klinge/i, /sludge|poison|acid|toxic|smog|venom|gunk shot|belch|spit|mud|slime|mülltreffer|schleim|rülpser|matsch|gift|säure/i, /poison fang|bite|fang|crunch|giftzahn|biss/i],
    electric: [/thunder shock|spark|charge\b|nuzzle|donnerschock|funken/i, /shock wave|chain|discharge|thunderbolt|electro ball|donnerblitz|ladungsstoß/i, /electric terrain|thunder wave|magnet|eerie impulse|stun|feld/i, /thunder punch|supercell slam|double shock|spark\b|punch|slash|claw|headbutt|quick attack|donnerschlag|stromstoß|schlag\b|hieb|klaue|kopfnuss|ruckzuck/i, /storm|thunder\b|rain dance|gewitter|sturm/i, /thunder wave|nuzzle|stun|paraly|donnerwelle|wangenrubbler/i, /electroweb|trap|spikes|eerie|web|falle|netz/i, /light screen|magnetic flux|charge\b|cotton guard|barrier|shield|lichtschild|schild/i, /volt tackle|wild charge|supercell slam|double shock|bolt strike|head bolt|dash|rush|tackle|headbutt|quick attack|spark\b|volttackle|stromstoß|sprint|kopfnuss|ruckzuck/i, /zap cannon|charge beam|electro|cannon|beam|railgun|blitzkanone|strahl/i, /magnet|gear|lock on|magnet/i, null, /thunder fang|bite|crunch|fang|donnerzahn|biss/i],
    psychic: [/psybeam|confusion|psywave|psystrahl|konfusion/i, /psyshock|calm mind|cosmic power|extrasensory|psywave|disable|amnesia|gedankengut|aussetzer|amnesie|kosmik/i, /psychic\b|telekinesis|kinesis|confusion|psychokinese|telekinese/i, /gravity|telekinesis|magnet rise|psychic\b|hypno|levit|schwebe|erdanziehung/i, /future sight|foresight|miracle eye|stored power|seher|weissag/i, /barrier|protect|reflect|light screen|iron defense|barriere|schutz|reflektor/i, /wish|heal|moonlight|soft boiled|wunsch|heil|mondschein/i, /trick room|curse|imprison|spite|trap|fluch|falle/i, /heal pulse|heal|wish|life dew|calm mind|heilwoge|heil/i, /psystrike|psycho boost|psychic\b|cosmic|meteor|storm|psychostoß|psyschub/i, /shadow|hex|soul|chain|curse|spirit|destiny bond|phantom|seele|schatten|fluch/i, null, /hypnosis|dream eater|sing|yawn|nightmare|sleep|hypnose|traumfresser|schlaf/i, /shadow|hex|night shade|ominous wind|phantom|ghost|spuk|schatten|nachtnebel|bürde/i, /moonblast|dazzling gleam|fairy wind|moonlight|disarming voice|star|sparkl|mondgewalt|zauberschein|stern/i, /psycho cut|psyblade|sword|blade|slash|psychoklinge|klinge|schwert|schlitzer/i, /sludge|poison|acid|toxic|smog|gas|venom|gunk shot|belch|spit|mud|slime|mülltreffer|schleim|rülpser|matsch|gift|säure/i, /poison fang|bite|fang|crunch|giftzahn|biss/i, null, null, /mirror|reflect|magic coat|counter|barrier|bubble|spiegel|konter|barriere|blase/i],
    fighting: [/rock throw|rock blast|smack down|mud slap|mud shot|steinwurf|lehmschelle|felswurf/i, /punch|karate chop|low sweep|force palm|brick break|mach|hieb|schlag|karateschlag/i, /rock tomb|rock slide|ancient power|stone edge|felsgrab|steinhagel|steinkante/i, /earthquake|bulldoze|magnitude|earth|dig\b|stomp|erdbeben|dampfwalze|intensität|schaufler/i, /focus punch|giga impact|dynamic punch|mega punch|superpower|close combat|power up|wuchtschlag|kraftkoloss|nahkampf/i, /stealth rock|spikes|sand tomb|sand attack|tarnsteine|stachler|sandgrab/i, /detect|protect|bulk up|iron defense|endure|counter|harden|scanner|konter|härtner/i, /jump|bounce|kick|leap|acrobatics|flying press|sprung|kick/i, /cross chop|chop|slash|claw|sacred sword|arm thrust|kreuzhieb|schlitzer|klaue/i, /rock slide|stone edge|rock wrecker|head smash|landslide|rockfall|steinhagel|steinkante|felswerfer|bergsturz/i, /rolling kick|triple kick|low kick|kick|spin|fußkick/i, null, null, null, /counter|revenge|payback|reversal|retaliat|avenge|vengeance|konter|vergeltung|gegenschlag|rache|heimzahl/i],
    dark: [/scratch|night slash|claw|slash|fury swipes|kratzer|nachthieb|klaue|schlitzer/i, /dark pulse|snarl|growl|roar|finsteraura|standpauke/i, /black hole|vortex|gravity|dark void|schwarzes loch|wirbel|schlund/i, /hex|drain|leech life|absorb|soul|spite|curse|blutsauger|seele|fluch|absorber/i, /dark void|dark pulse|darkness|night daze|dunkel|finster|schlummerort/i, /toxic spikes|spikes|poison sting|pin missile|giftspitzen|giftstachel|stachler/i, /sucker punch|feint attack|pursuit|shadow sneak|thief|ambush|assurance|tiefschlag|finte|raub|hinterhalt/i, /night slash|shadow claw|quick attack|dash|claw|slash|nachthieb|klaue|kralle/i, /shadow|darkest|nightmare|foul play|night|bind|trap|schatten|nacht|fessel|bann/i, /crunch|earth|abyss|fissure|swallow|devour|knirscher|abgrund|schlund/i, null, null, /sludge|poison|acid|toxic|smog|gas|venom|gunk shot|belch|spit|mud|slime|mülltreffer|schleim|rülpser|matsch|gift|säure/i, /crunch|bite|\bfang|jaw|chomp|knirscher|biss|zahn|kiefer/i, /poison fang|bite|fang|crunch|giftzahn|knirscher|biss/i, null, /taunt|torment|provoke|swagger|mock|tease|verhöhner|hohn|spott|folterknecht|provo/i],
    metal: [/metal claw|slash|claw|cut|metallklaue|schlitzer|schnitt/i, /iron tail|tail|slam|steel wing|eisenschweif|schweif|stahlflügel/i, /gyro ball|spin|sword|blade|fury cutter|gyroball|klinge|wirbel/i, /sword|blade|slash|sacred sword|swords dance|schwert|klinge/i, /hammer|heavy slam|meteor mash|smash|iron head|hammer|rammboss|sternenhieb/i, /iron defense|protect|metal sound|harden|shield|shell|eisenabwehr|panzer|schild/i, /razor|air cutter|swift|throw|pin missile|smart strike|klinge|shuriken/i, /magnet bomb|mirror shot|flash cannon|explosion|gear|magnetbombe|spiegelsalve|explosion/i, /flash cannon|steel beam|beam|laser|cannon|lichtkanone|stahlstrahl|strahl/i, /iron defense|king's shield|barricade|fortress|protect|bulwark|eisenabwehr|königsschild/i, null, null, null, /iron head|take down|heavy slam|horn|ram|charge|head|eisenschädel|bodycheck|rammboss/i, /steel roller|heavy slam|roll|press|crush|stomp|bulldoze|iron head|stahlwalze|dampfwalze|walze|rammboss|stampf/i, /steel wing|wing|feather|fly\b|peck|stahlflügel|flügel|feder/i, /bite|crunch|\bfang|jaw|biss|knirscher|kiefer/i, /magnet|gear|lock on|magnet|getriebe/i, null, /splash|platscher/i],
    dragon: [/dragon breath|twister|dragon rage|breath|feuerodem|drachenwut|odem/i, /dragon claw|claw|slash|drachenklaue|klaue|schlitzer/i, /dragon pulse|dragon energy|pulse|drachenpuls|puls/i, /twister|dragon dance|whirl|windhose|drachentanz|wirbel/i, /draco meteor|meteor|comet|draco meteor/i, /roar|howl|clanging|noble roar|hyper voice|brüller|schrei/i, /scale|spikes|clanging scales|schuppen/i, /dragon rush|take down|charge|outrage|dive|sturzflug|drachenstoß/i, /flamethrower|breath|burst|hyper beam|flare|fusion|flammenwurf|odem|strahl/i, /outrage|rage|thrash|fury|wutanfall|raserei|zorn/i, /dragon tail|tail|slam|sweep|drachenrute|schweif/i, null, /fly\b|dive|sky|dragon ascent|dual wingbeat|flug|sturz|zenit/i, null, null],
    normal: [/swift|star|sterne|stern/i, /quick attack|tackle|headbutt|take down|double edge|extreme speed|charge|dash|run\b|ruckzuck|tackle|kopfnuss|bodycheck/i, /hyper voice|uproar|screech|growl|roar|sing\b|round|schallwelle|heuler|aufruhr|gesang|chorgesang|kreideschrei/i, /whirlwind|gust|razor wind|tornado|air|wirbelwind|windstoß|luft/i, /hyper beam|tri attack|judgment|beam|hyperstrahl|triplette|urteilskraft|strahl/i, /heal|wish|helping hand|soft boiled|charm|baby|heil|wunsch|weichei|rechte hand/i, /protect|defense curl|cotton guard|endure|harden|schutzschild|einigler/i, /leer|glare|mean look|scary face|stare|glance|hypnosis|silberblick|giftblick|grimasse|blick/i, /boomburst|uproar|howl|shout|scream|loud|noise|sonic|shock ?wave|thrash|rampage|überschall|aufruhr|krawall|gebrüll|lärm|schrei|druckwelle|raserei|fuchtler/i, /stomp|body slam|earthquake|giga impact|heavy|stampfer|bodyslam|gigastoß/i, null, null, /wing|feather|gust|fly\b|peck|hurricane|flügel|feder|bohrschnabel|orkan/i, /hyper fang|super fang|bite|crunch|fang|gnaw|hyperzahn|superzahn|biss|knirscher|nager/i, /fury swipes|scratch|slash|claw|swipe|kratzfurie|kratzer|schlitzer|klaue|hieb/i],
    fairy: [/draining kiss|sweet kiss|heart|attract|diebeskuss|bitterkuss|herz|anziehung/i, /fairy wind|dazzling gleam|powder|dust|sparkl|feenbrise|zauberschein|puder|staub/i, /moonblast|moonlight|moon|mondgewalt|mondschein|mond/i, /misty terrain|flower|petal|charm|play|knuddler|nebelfeld|blume|charme/i, /swift|star|meteor|cosmic|stern|gewandt/i, /kiss|wish|heal|charm|kuss|heil|wunsch/i, /reflect|light screen|protect|misty|bubble|barrier|reflektor|lichtschild|schutz/i, /sweet scent|aroma|scent|perfume|charm|lucky|fortune|mist|duft|parfüm|charme|glück|nebel/i, /heal bell|aromatherapy|sing|bell|heal|vitalglocke|gesang|aromakur|glocke/i, /moonlight|wish|lunar|heal|mondschein|wunsch|lunar/i, null, null]
  };
  const DATA = {}; for (const l of `
abomasnow|ice=4345423355-,grass=4-243211-6-6----------
abra|psychic=355443-1-3-----------
absol|dark=6332415652---5--5
accelgor|grass=--2--0------5----5----
aegislash|metal=6-673452349---------,psychic=233333-2-29--5-7-----
aerodactyl|fighting=5-53-21--5-----,normal=32243-1242---5-,fire=3433614-23-----
aggron|metal=4522641236---99-4---,fighting=5255324-36-----
aipom|normal=53322-222-----5
alakazam|psychic=456554-1-4-----------
alcremie|psychic=4232313192----5------
alolan diglett|metal=4-22322232----------
alolan dugtrio|metal=4-23322232----------
alolan exeggutor|grass=3524442146-9----------,dragon=3-32331343-----
alolan geodude|electric=4325321343---
alolan golem|electric=3345421246---
alolan graveler|electric=3326421244---
alolan grimer|dark=-322334-34--6-5--,psychic=333232-2-2------75---
alolan marowak|fire=3444113-33-----,psychic=223331-2-29--5-------
alolan meowth|dark=6422314542-9-5--5
alolan muk|dark=-322333-35--6-6--,psychic=333231-1-2------57---
alolan ninetales|ice=446452-133-,fairy=3333311211--
alolan persian|dark=6422314642-9-5--5
alolan raichu|electric=3435431294---
alolan raticate|dark=4321314433---7---
alolan rattata|dark=4321314433---7---
alolan sandshrew|ice=334432-243-,metal=7-55335233----------
alolan sandslash|ice=4334324343-,metal=6-55345234----------
alolan vulpix|ice=654442-223-
alomomola|water=2346324234-------
altaria|normal=32542-3242--5--,dragon=4244331533--9--,fairy=2342311321--,psychic=323231-1-2-----------,water=124331-1-3-------
amaura|ice=556441-142-
ambipom|normal=33323-1222----5
amoonguss|grass=5-333421-2----------3-
ampharos|electric=4435431844---,normal=33324-3232-----
annihilape|fighting=26235124514---5,psychic=223331-2-29--6-------
anorith|fighting=6-53-24-64-----,metal=7-55244234----------
appletun|grass=4-224322-2------------,dragon=4-32321332-----
applin|grass=4-223332-2------------,dragon=4-34321322-----
araquanid|grass=--2--0------75--------,water=213443-3-3-------
arbok|grass=1-2332-1-2----------86,psychic=323231-1-2------76---,dark=-223343-23--6-7--,fire=3433123-22-----
arboliva|grass=3-244422-5-5----------
arcanine|fire=3534314-23--9--
arceus|normal=35426-0245-----,dragon=2-43441473-----,fire=2334413-23--5--,grass=3-2442-1-4------------,psychic=334442-1-5-----------,dark=-442511435-------,electric=2325421165---,fighting=1-24-11--3-----,metal=--22411243---54-----,water=003661-1-4-------
archaludon|metal=4422322342----9-----
archen|fighting=6-53-21-35-----,normal=42242-133---5--
archeops|fighting=5-63-21-35-----,normal=32243-1332--6--
arctibax|ice=43343124335
arctovish|ice=53447123455
arctozolt|electric=3523521236---
ariados|grass=--5--1------67------4-,dark=4223274352--7-5--
armaldo|fighting=5253224264-----
armarouge|normal=32223-1222-----,fire=3533223832-----
armored mewtwo|psychic=446662-1-7-----------
aromatisse|fairy=34433228329-,psychic=3334322123----5------
aron|metal=4422442235---9------,fighting=5-54-24-35-----
arrokuda|water=324532-1-4--5----
articuno|ice=335562-334-,dark=2332413233-------
audino|normal=3252441242-----
aurorus|ice=5444512254-
avalugg|ice=43444153556
axew|dragon=36333813259----,normal=32222-2322---55
azelf|psychic=546561-2-5-----------
azumarill|water=434434-1-4-------,fairy=2235313211--,psychic=3232311112----4------
azurill|normal=724232224------,fairy=5233322221--
bagon|dragon=4533321445--9--,normal=34222-2322---54,fire=4533113-42-----,water=123331-1-4-------
baltoy|fighting=5-35-13--1-----,psychic=455442-2-4-9---------
banette|psychic=223331-4-29--6-------
barbaracle|fighting=5-53-33-64-----,water=233334-3-3---6---
barboach|water=434532-1-3-------,fighting=7-25-11--1-----
barraskewda|water=124531-1-5--5----
basculin|water=224531-1-4--7----
bastiodon|metal=--22651237---95-----
baxcalibur|normal=32224-0225---44,ice=43444222445
bayleef|grass=64234234429-----------,fighting=1-22-13--1-----
beartic|ice=5444413356-
beautifly|grass=--2--0------5-5-------
beedrill|grass=--7--2------5----5--4-
beheeyem|psychic=446551-2-5--4--------
beldum|psychic=323231-1-2-----------,metal=--22212442---9---9--,electric=233-2223-35--
bellibolt|normal=32223-0224-----,electric=3335431234---
bellossom|grass=6-245234-29-----------,water=323332-1-3-------
bellsprout|grass=5732332172----------3-
bergmite|ice=5445325242-
bewear|fighting=1413412--2-----,normal=32223-2235-----
bibarel|normal=34223-2222---5-,water=223541-1-4-------
bidoof|normal=35223-2222---63
binacle|fighting=6-53-33-64-----,water=233334-3-3-------
bisharp|dark=7322314652-------,metal=7-663342329---------
blacephalon|fire=4434113-32-----,psychic=233432-2-27--5-------
blastoise|water=344435-3-59------,fighting=23123142-1-----
blaziken|fire=4434113-52-9--6,fighting=13223235515----
blipbug|grass=--2--0------44--------
blissey|normal=33523442429----
blitzle|electric=4435331363--9
bloodmoon ursaluna|fighting=4-26-11-33-----,normal=34223-0335----4
boldore|fighting=6-54-34--6-----
boltund|electric=3334331293--9
bombirdier|dark=43223144429------,normal=31242-1222--5--
bonsly|fighting=5-53-344-5-9--5
bouffalant|normal=36222-2333-----
bounsweet|grass=5-223331-2------------
braixen|fire=4544113-32-----
brambleghast|grass=3563341143------------,psychic=234431-3-49--5-------
bramblin|grass=4552341142------------,psychic=333331-3-29--5-------
braviary|normal=31252-1332--9--
breloom|grass=3-233411-2------------,fighting=1622512231----5
brionne|water=434632-1-4-------
bronzong|metal=--32521343----9-----,psychic=445552-2-3-9---------
bronzor|metal=--42332343----------,psychic=455552-2-3-9---------
brute bonnet|dark=-323313322-------
bruxish|water=224631-1-4--7----
budew|grass=4-234323-29---------3-,psychic=523231-1-3------5----
buizel|water=324531-2-4-------
bulbasaur|grass=66234533629---------3-
buneary|normal=53223-423------
bunnelby|normal=44222-222----5-
buried fossil|normal=42223-322----4-
burmy|grass=4-2330-2----56--------
butterfree|grass=--2--0------5-7-------
buzzwole|grass=--2--0------5----4----,fighting=1823514-32----5
cacnea|grass=3-733411-2------------
cacturne|grass=3-833412-2------------,dark=-323364-32-------,fighting=1512331221-----
calyrex|psychic=345561-1-5-----------,ice=324551-124-,grass=3226422224------------
camerupt|fire=3533914-22-----
capsakid|grass=5-224411-2------------
carbink|fairy=3342314211--,fighting=6-53-34--5-----,psychic=4333331113----5------
carkol|fighting=5-53-31--4-----
carnivine|grass=4633332162------------
carracosta|water=234435-3-5-------,fighting=51532242-4-----
carvanha|dark=-322314-24---7---,water=124531-1-4--7----,fighting=1-22-11--1-----
cascoon|grass=--5--1------45--------
castform|normal=43222-222------,water=334432-1-3-------,fire=6334113-23-----
caterpie|grass=--2--0------57--------
celebi|psychic=5365614156-----------,grass=6224434126-5----------,normal=412245222------
celesteela|normal=32245-2235-----,metal=2-23541345----6-----
centiskorch|fire=2444314-229----
ceruledge|psychic=223331-2-29--5-7-----,fire=4434223-92-----
cetitan|ice=3334424144-
cetoddle|ice=333532-243-
chandelure|fire=4544124-229----,psychic=223331-4-29--6-------
chansey|normal=33523442429----
charcadet|fire=5533223-42-----
charizard|fire=3545315-549----,dragon=4533331445--9--,normal=31353-0325---44,dark=5432611554---5---,electric=2225421133---
charjabug|electric=543-2354-45--
charmander|fire=7544123-729----,electric=3225231142---
charmeleon|fire=4634123-529----,electric=2226421132---
chatot|normal=51552-125---9--
cherrim|grass=6-245524-29-----------
cherubi|grass=6-235534-29-----------
chesnaught|grass=3573341243------------
chespin|grass=4662361262------------
chewtle|water=433434-3-3--7----
chi-yu|fire=7435213-23-----,dark=-452513-33-------
chien-pao|normal=33225-0224-----,ice=4445523266-,dark=3432511344-------
chikorita|grass=54244334429-----------,fighting=1-22-13--1-----
chimchar|fire=6443113-32---5-
chimecho|psychic=555553-1-4--5--------,metal=--22232243----------
chinchou|electric=543-341234---,water=534633-1-3-------
chingling|psychic=634431-1-3--5--------
cinccino|normal=53522-224------
cinderace|fire=4333113-22----5
clamperl|water=334436-5-3-------
clauncher|water=643435-4-49---9--
clawitzer|water=344434-3-49---7--
claydol|fighting=4-36-13--2-----,psychic=455542-2-4-9---------
clefable|normal=5254443242-----,fairy=3373443255-9,psychic=3434325144----5------
clefairy|normal=725244324------,fairy=5363443356-9,psychic=4434335144----5------
cleffa|normal=825234224------,psychic=5333315143----5------,fairy=6363342355-9
clobbopus|fighting=2612513-31-----
cloyster|ice=3234335344-,fighting=1-13-34--2-----
coalossal|fighting=5154231-25-----
cobalion|metal=5-666232439--5------
cofagrigus|psychic=333332-3-29--5-------
combee|grass=--2--04-----5---4-----
combusken|fire=4434113-52-9--6,fighting=13223236516----
comfey|psychic=4232314192----4------,fairy=6235351843--
conkeldurr|fighting=273261343259---
copperajah|metal=--22621233---99-----
corphish|water=543335-3-3----9--
corsola|water=443435-3-3-------
corviknight|metal=5-46324232-----6----,normal=32253-1322--5--
corvisquire|normal=32252-1322--7--
cosmoem|psychic=344452-1-5-----------
cosmog|psychic=434351-1-4-----------
cottonee|grass=5-224412-2------------,fairy=3433311811-9,psychic=4232311112----5------
crabominable|ice=3333315154-,fighting=1624514-32-----
crabrawler|fighting=2722514-31-----
cradily|grass=3433321152------------,dark=-323313-33-------
cramorant|normal=31242-1232--5--,water=223531-1-4-------
cranidos|fighting=42632212-6-----
crawdaunt|dark=3322313333---4--5,water=233434-3-3----7--
cresselia|psychic=4244424195--9--------
croagunk|psychic=323231-1-2------6----,fighting=26234124315----,dark=-222234-22--6---6
crobat|psychic=323331-1-2------77---,dark=3224233422--7-6--,grass=1-2431-1-2----------75,normal=32452-1342---4-
crocalor|fire=3534113-22-----
croconaw|water=333432-1-5--7----,electric=2226221133---
crustle|grass=--4--1------5------7--,fighting=5-74-41-38-----
cryogonal|ice=4345482334-
cubchoo|ice=634431-243-
cubone|fighting=52352124-1-----
cufant|metal=--22531235---99-----
cutiefly|psychic=4233311112----5------,fairy=4434311811--
cyclizar|normal=35322-1222---45,dragon=34323215344----
cyndaquil|fire=6434223-529----,psychic=423231-1-2-----------
dachsbun|psychic=4232312112----4------
darkrai|dark=-543614-53-----9-
darmanitan|fire=4534114-22--5--,psychic=323231-1-2-----------
dartrix|grass=5-253221-2------------
darumaka|fire=4434113-32---5-
decidueye|grass=5-253221-2------------
dedenne|electric=6433452233---,fairy=3234311211--,psychic=4233311112----4------
deerling|grass=3-233321-2------------
deino|dark=-422314323---6---,dragon=5-42381544-----
delcatty|normal=34523-2242----4
delibird|ice=335442-232-,normal=32243-1222--5--
delphox|fire=4444113-33-----
deoxys|psychic=346552-1-7-----------,normal=33225-1222-----,metal=--22212251----------,electric=2324422144---,dark=-342413-43-------
dewgong|ice=4356422144-,normal=32326-0234-----
dewott|water=333335-3-5---6---
dewpider|grass=--2--0------65--------,water=533433-3-3-------
dhelmise|grass=3524411152------------,psychic=223431-2-29--5-------
dialga|dragon=35434313533--9-,metal=4422421453---44---9-
diancie|fairy=4362423212--,psychic=4333431215----5------,fighting=6-53-33--5-----
diggersby|fighting=62262115-1-----,normal=33222-1223---5-
diglett|fighting=6-36-21-32-----
dipplin|grass=4-223232-2------------,dragon=5-323213323----
ditto|normal=41222-122------,psychic=523231-1-2-----------,fire=4333113-22-----,water=323332-1-3-------,fighting=2-12-11--1-----,grass=3-2231-1-2------------,electric=332-231122---
dodrio|normal=31544-0255--9--
doduo|normal=33543-1252--9--
dolliv|grass=5-233422-5-5----------
dondozo|water=214741-1-3--4----
donphan|fighting=4-37-12--2-----
dottler|grass=--2--0------34--------,psychic=333233-1-2-----------
doublade|metal=6-673252329---------,psychic=323332-3-29--5-6-----
dracovish|dragon=3-424213439----,water=103462-1-4--5----
dracozolt|electric=4324522254---
dragalge|dragon=4-433283439----,dark=-222231-22--7----,psychic=323331-1-2------6----
dragapult|psychic=223331-2-29--7-------,dragon=3234321733--6--
dragonair|normal=33224-2222-----,dragon=4-363214349----,electric=232-331143---,dark=-322313-32-------,grass=1-2331-1-2------------
dragonite|normal=32254-0235-----,dragon=44344315444-9--,electric=2325531144---,dark=4322311433-------,grass=1-2531-1-2------------
drakloak|psychic=223331-2-29--6-------,dragon=3-33321433-----
drampa|normal=30524-2345-----,dragon=4-363514443----
drapion|dark=5322364543--6-5--,psychic=323231-1-2------75---
dratini|normal=33223-1222-----,dragon=4-353214449----,electric=233-541143---,grass=1-2331-1-2------------
drednaw|water=123444-4-3--7----
dreepy|psychic=323331-2-27--4-------,dragon=4-34321323-----
drifblim|psychic=333431-3-29--6-------
drifloon|psychic=433431-3-29--5-------
drilbur|fighting=6235121252-----
drizzile|water=434432-1-3-------
drowzee|psychic=455553-1-4--9--------
druddigon|normal=30223-0335---44,dragon=37323383354-9--
dubwool|normal=36222-52229----
ducklett|water=544432-1-3-------,normal=41253-122---5--
dudunsparce|normal=33422-2242-----
dugtrio|fighting=5-27-21-41-----
dunsparce|normal=33323-3322---4-
duosion|psychic=555453-1-4--4--------
duraludon|metal=5422322352----9-----,dragon=36323213433----
durant|metal=4-22332233----------,grass=--2--0------6----4----
dusclops|psychic=234541-4-39--5-------
dusknoir|psychic=233541-3-39--6-------
duskull|psychic=333441-3-39--5-------
dustox|psychic=433233-1-2------65---,grass=--2--0------5-6-----4-
dwebble|grass=--5--1------5------6--,fighting=6-54-43-55-----
eelektrik|electric=344-3322449--
eelektross|electric=443-4228459--
eevee|normal=56322-222----4-,metal=-422213231----------
eiscue|ice=4344512233-,fire=3333113-22-----
ekans|grass=1-2332-1-2----------86,psychic=323231-1-2------76---,dark=-223243-23--6-6--,fire=3433123-32-----
eldegoss|grass=62234234225-----------
electabuzz|electric=4435431344---,fighting=13123124-1-----
electivire|electric=4435431395---
electrike|electric=4435432363--9
electrode|electric=354-3228-59--
elekid|electric=5435331333---,fighting=1512413421-----
elgyem|psychic=655453-2-4--4--------
emboar|fire=3444326-22---5-
emolga|electric=5424542264---
empoleon|water=124542-2-5-------,metal=4-32421343----46----
enamorus|psychic=3332422214----5------
entei|fire=2445813-33--9--,normal=34225-0325-----,dark=-432411334---5---
escavalier|metal=4-563342339---------
espathra|psychic=425431-1-4-----------,grass=1-2432-1-2------------
espeon|psychic=546551-1-4----------9
espurr|psychic=545443-1-3-----------
eternatus|dark=2231331233--6----,dragon=22445214634-4--
excadrill|fighting=5236121262-----,metal=7-56224232---5------
exeggcute|psychic=545542-1-4-----------,grass=4-233521-2------------,fighting=2-22-11--1-----
exeggutor|psychic=346642-1-5-----------,grass=3524442146-9----------,fighting=1-24-11--2-----
exploud|normal=32623-2253---4-
falinks|fighting=1-12-14--1----5
farfetch'd|normal=42253-122---5--
farigiraf|normal=34326-0235---4-,dark=-432311334---5---,psychic=424431-1-3-----------
fearow|normal=33342-1222--9--,electric=2222421132---
feebas|water=424532-1-3-------,fire=4433113-22-----
fennekin|fire=5444113-32--4--
feraligatr|water=113452-1-5--6----,electric=2225321134---
ferroseed|metal=--32344433----------
ferrothorn|metal=4-32543435----9-----
fezandipiti|psychic=3232411114----5------,dark=2322333332--6----
fidough|psychic=4232312112----4------
finizen|water=224531-1-4-------
finneon|water=535532-2-3-------
flaaffy|electric=5534441434---,normal=43324-422------
flabébé|fairy=43463425439-,psychic=4233314142----6------
flamigo|fighting=1-12-126-16----,normal=31242-1222--6--
flapple|grass=4-233212-2------------,dragon=5234321532--6--
flareon|fire=4554223-32--5--
fletchinder|fire=4344114-33-9---,normal=33262-1222--5--
fletchling|normal=43352-122---5--
flittle|psychic=524331-1-3-----------
floatzel|water=224531-2-5-------
floette|fairy=43463425439-,psychic=4232314142----5------
floragato|grass=5-244423-25-----------
florges|fairy=33463425339-,psychic=3232314192----6------
flutter mane|psychic=33333133329--76------
flygon|dragon=44343415449-4--,fighting=4-36-21-33-----,normal=31544-0255---45,psychic=324431-1-4-----------,grass=1-2431-1-2------------
fomantis|grass=6-234231-2--------5---
foongus|grass=5-333421-2----------3-
forretress|metal=--52552546---95-----,grass=--6--2------5---------
fraxure|dragon=36433213259----,normal=32222-1322---46
frigibax|ice=43343122336
frillish|water=434433-3-3-9-----,psychic=223331-2-29--5-------
froakie|water=533433-1-3-------
frogadier|water=433433-1-4-------
froslass|ice=544442-343-,grass=1-2332-2-2------------,water=123332-1-3-------
frosmoth|ice=435341-132-
fuecoco|normal=42522-123----4-,fire=6534113-22-----
furfrou|normal=35322-3222---6-
furret|normal=35323-2222----5
gabite|dragon=46333284359----,fighting=4225121242-----,normal=33222-1222---44
galarian articuno|psychic=323342-2-4-----------
galarian corsola|psychic=333331-5-39--5-------
galarian cursola|psychic=233331-3-39--5-------
galarian darmanitan|ice=44445122545,fire=2433314-22--4--
galarian darumaka|ice=433341-132-
galarian farfetch'd|fighting=1-12-23-51-----
galarian linoone|dark=6421313652------5
galarian meowth|metal=5423222232----------
galarian moltres|dark=3432413343-------
galarian mr. mime|ice=444432-232-
galarian mr. rime|water=123332-1-3-------
galarian obstagoon|dark=5421313442------5
galarian perrserker|metal=7446324232----------
galarian ponyta|psychic=424331-1-3-----------
galarian rapidash|psychic=4266312125----5------
galarian runerigus|fighting=4-35-22-31-----
galarian sirfetch'd|fighting=1-13-23-42-----
galarian slowbro|dark=-322233-22--6----
galarian slowking|dark=-322233-22--6----
galarian slowpoke|psychic=434331-2-3--5--------
galarian stunfisk|metal=--22222232--9-------
galarian weezing|dark=-222233-22--8----
galarian yamask|fighting=5-25-12--1-----
galarian zapdos|fighting=1-22-147-17---5
galarian zigzagoon|dark=-421323332------5
gallade|fighting=1322312252-----,psychic=445552-2-4-----5-----
galvantula|electric=543-346224---,grass=--2--0------58--------
garbodor|psychic=333331-1-2------7----,dark=4222241423--8----
garchomp|dragon=46343315459-4--,fighting=4126221-53-----,normal=32243-0225---55,water=014641-1-4-------
gardevoir|psychic=4455513234----5------,fairy=3353322229--,fire=3333113-32-----
garganacl|fighting=5454434-26-----
gastly|psychic=333431-3-29--5--4----,dark=-326234-42--6----
gastrodon|water=245633-3-3-------,fighting=5-36-12--2-----
genesect|grass=--2--0------5----5-5--,metal=5-55334562----------
gengar|psychic=334432-4-29--6--3----,dark=4326234452--6----
geodude|fighting=5566434-25-9---
gholdengo|metal=--22322331----------,normal=32222-1222-----
gible|dragon=45333214359----,fighting=4125121242-----,normal=33222-1222---54
gigalith|fighting=5-54-34--6-----
gimmighoul|psychic=323331-2-27--4-------,normal=42222-122------
girafarig|normal=35324-1223---5-,psychic=545551-1-4-----------
giratina|dragon=3543431443-94--,psychic=223441-2-49--6----9--
glaceon|ice=444542-332-
glalie|ice=54445253556
glameow|normal=44322-122----45
glastrier|ice=3334613355-
gligar|fighting=4-25-22-52-----,electric=2225421132---
glimmet|fighting=6-53-42--4-----
glimmora|fighting=5-53-43--4-----
gliscor|fighting=4-35-22-42-----
gloom|grass=52234234229---------3-,psychic=423231-1-2------6----
gogoat|grass=5523432145-9----------
golbat|psychic=323331-1-2------66---,grass=1-2431-1-2----------76,dark=3224233422--5-6--
goldeen|water=334532-1-3-------
golduck|water=323432-1-5-------,electric=2225221133---
golem|fighting=5367434-27-9---,normal=32223-2226-----
golett|psychic=233333-3-299-5-------,fighting=5525414221-----
golisopod|water=013443-1-4---7---,grass=--2--0------5------6--
golurk|psychic=233433-3-299-5-------,fighting=5527514-22-----
goodra|dragon=42523214439----
goomy|dragon=5-443213329----
gorebyss|water=225432-2-4-------
gossifleur|grass=6-234233-25-----------
gothita|psychic=645551-1-4--5--------
gothitelle|psychic=446551-1-4--5--------
gothorita|psychic=545551-1-4--5--------
gouging fire|fire=2736715-34-----
gourgeist|psychic=223431-3-29--6-------
grafaiai|dark=5221233432--6-6-5,normal=32222-1222---44
granbull|normal=44322-2232---4-,fairy=2234311211--,psychic=3232311112----4------
grapploct|fighting=1612513-31-----
graveler|fighting=5267334-27-9---
great tusk|fighting=4-26-12--3-----
greavard|normal=34322-1222---4-,psychic=223331-2-29--5-------
greedent|normal=43222-122-9--7-
greninja|water=233332-2-4-------,dark=-522414-42-------,fighting=1312221321-----
grimer|psychic=333232-1-2------84---,grass=1-2331-2-2----------84,dark=-222233-23--7-4--
grimmsnarl|dark=-422414-42---5---,psychic=3232311112----4------
grookey|grass=4-223211-5-9----------,normal=42522-124-----4
grotle|grass=5-243221-4-9----------
groudon|fighting=5467532-36-----
grovyle|grass=4-243221-2--------6---,psychic=323231-1-3-----------
growlithe|fire=4444113-22--9--
grubbin|grass=--2--0------67--------
grumpig|psychic=456551-1-4-----------
gulpin|psychic=433231-1-2------74---,dark=-222233-23--6-4--,grass=3-2232-1-2----------74
gumshoos|normal=45222-133----6-
gurdurr|fighting=263251353259---
guzzlord|dark=-442411-37---6---
gyarados|water=115441-2-4--5----,electric=232-321145---,fire=2543313-24-----
hakamo-o|dragon=36333383243----
happiny|normal=42222432229----
hariyama|fighting=2623523-42-----,fire=1333313-32---5-
hatenna|psychic=545441-1-4-----------
hatterene|psychic=4454412124-9--5------
hattrem|psychic=555441-1-4-9---------
haunter|psychic=323431-4-29--6--4----,dark=4326234452--6----
hawlucha|fighting=16224126519----,normal=33242-1232----4
haxorus|normal=30223-0336---45,dragon=35433313359----
heatmor|fire=4534113-42-----
heatran|fire=24349168349----,metal=4-22621243---55-----
heliolisk|electric=4435432853---,normal=34223-1222-----
helioptile|electric=5433441243---,normal=54223-122------
heracross|grass=--3--0------4--7---5--,fighting=2522413252----5,fire=3333113-82---4-
herdier|normal=35322-1222---6-
hippopotas|fighting=5-25-21--1-----
hippowdon|fighting=4-26-21--3-----
hisuian arcanine|fighting=5-54-21--6-----
hisuian avalugg|ice=43444262465
hisuian basculegion|water=114741-1-5--5----
hisuian basculin|water=224531-1-4--6----
hisuian braviary|normal=32253-1342--9--
hisuian decidueye|fighting=1-12-12--1-----
hisuian electrode|grass=3224331222------------
hisuian goodra|dragon=32423213429----
hisuian growlithe|fighting=4-53-21--5-----
hisuian lilligant|grass=52255224229-----------
hisuian overqwil|dark=-422363-33--6-5--
hisuian qwilfish|dark=-422363-33--5-5--
hisuian samurott|dark=4421413542-------
hisuian sliggoo|dragon=3-443213329----
hisuian sneasel|dark=6222233532-95---5
hisuian sneasler|dark=7222233632--7---5
hisuian typhlosion|psychic=223331-2-29--5-------
hisuian voltorb|grass=4223331222------------
hisuian zoroark|normal=32222-1322-9--5,psychic=233331---29--5-----9-
hisuian zorua|psychic=323331---29--5-----9-,normal=53222-122--9--6
hitmonchan|fighting=1722513231----6,normal=33222-1232-----,dark=-322313-22-------
hitmonlee|fighting=14223137319----
hitmontop|fighting=13233137-19---5
ho oh|fire=2335315-34-9---
ho-oh|fire=2335315-45-9---,normal=30255-0234--5--
honchkrow|dark=34324143529-----6
honedge|metal=6-663342329---------,psychic=323332-2-29--5-6-----
hoopa|psychic=435552-3-59--5-------,dark=-444513-53-------,fighting=2-12-11--1-----
hoothoot|normal=32552-1452--9--
hoppip|grass=4-233422-2------------
horsea|water=434433-1-49------,fighting=2-12-11--1-----,fire=4433123-23-----
houndoom|dark=-422414333---7--6,fire=3534124-22--9--
houndour|dark=-422314333---7--6,fire=6534123-22--9--
houndstone|psychic=223331-2-29--5-------
huntail|water=225432-2-3--7----
hydrapple|grass=3523322242------------
hydreigon|dark=2422411235---7---,dragon=4233341554--9--
hypno|psychic=445552-1-4--9--------
igglybuff|normal=735222224------
illumise|grass=--2--0------4---4-----
impidimp|dark=-422314-32---5---,psychic=4232311112----4------
incineroar|fire=3534313-42-----,dark=5422511363---5---
indeedee|psychic=4466514155-----------,normal=3132441222-----
infernape|fire=5444113-42---64,fighting=16225124425----
inkay|dark=3332313342-------,psychic=554543-1-3-----------
inteleon|water=224431-1-4-------
iron boulder|fighting=4-56-22-45----5,psychic=323341-1-4-----5-----
iron bundle|ice=534441-122-
iron crown|psychic=345462-1-4-----5-----,metal=7-67423353---4------
iron hands|electric=33353224-45--
iron jugulis|normal=32357-0224-----
iron leaves|grass=4-245111-4--------7---
iron moth|fire=3344126-25-----
iron thorns|electric=33337224-55--
iron treads|metal=--22531454---55-----
iron valiant|psychic=3333411114----57-----
ivysaur|grass=56234533629---------4-,normal=34323-2222-----
jangmo-o|dragon=36333384343----
jellicent|water=124552-3-4-9-----,psychic=223431-2-29--5-------
jigglypuff|normal=63523-324-9----,fairy=5243322232-9,psychic=5433322122--6-5------
jirachi|psychic=5455625155-----------,metal=--22323242----------
jolteon|electric=3435431263--9
joltik|electric=443-345223---,grass=--2--0------57--------
jumpluff|grass=4-223421-2------------
jynx|psychic=324431-1-4--5--------,ice=444341-132-,fire=3333113-42-----
kabuto|fighting=6-53-34-35-----,water=343335-3-4-------,electric=3224232223---
kabutops|fighting=5163234255-----,normal=32223-3222---34,water=133334-3-5---7---,electric=2225221223---
kadabra|psychic=445552-1-4-----------
kakuna|grass=--2--0------45------3-
kangaskhan|normal=32323-1235---55
karrablast|grass=--2--0------4------5--
kartana|grass=5-223121-2--------5---,metal=4-77215232----------
kecleon|normal=32223-2232----5
keldeo|water=213452-1-5---5---
kilowattrel|electric=4423621233---
kingambit|dark=5322312443-------,metal=6-565232339---------
kingdra|water=125542-2-59------,dragon=4-44321342-----,normal=31224-0224-----,fighting=1-13-13--2-----,fire=1533314-23-----
kingler|water=343336-3-3----9--,fire=3333113442-----
kirlia|psychic=4465512234----5------,fairy=3233321212--,fire=3333113-32-----
klang|metal=--22222752-------9--
klawf|fighting=5-53-24-34-----
kleavor|fighting=5-53-31-46-----
klefki|fairy=4434321112--,metal=--32222432----------,psychic=4233322212----5------
klink|metal=--22222652-------9--
klinklang|metal=--22322652-------9--
koffing|psychic=423231-1-2------7----,grass=3-2232-1-2----------6-,dark=-222233-22--7----
komala|normal=32222-3232-----
kommo-o|dragon=34333423343----
koraidon|dragon=2432431354-----,fighting=1423412-52----5
krabby|water=443335-4-3----9--
kricketot|grass=--2--0------5---3-----
kricketune|grass=--2--0------5-3-5--7--
krokorok|dark=4322314445---8---,fighting=4-25-21-31-----
krookodile|dark=4322314445---7---,fighting=5226221231-----
kubfu|fighting=2512513231----5
kyogre|water=005781-2-5-------
kyurem|ice=4354712345-,dragon=3442441454-----
lairon|metal=5522641236---95-----,fighting=5-54-24-36-----
lampent|fire=5444123-239----,psychic=323331-4-29--5-------
landorus|fighting=5-46-22--2-----
lanturn|electric=444-332844---,water=234532-1-3-------
lapras|ice=3246422244-
larvesta|fire=5434113322-----,grass=--2--0------65--------
larvitar|fighting=52662322-5-----,fire=3433613-23-----,electric=2223331133---
latias|normal=3225541222-----,dragon=3353421443--9--,psychic=4465624156-----------,electric=2324621154---,fire=3434114-34-----
latios|normal=32255-2222-----,dragon=3354421443--9--,psychic=445562-1-5-----------,electric=2325621134---,water=214652-1-4-------
leafeon|grass=5-244222-2--------5---
leavanny|grass=622530-12---54-----6--
lechonk|normal=46422-124------
ledian|grass=--2--0------4---5-----,metal=2-23323233----------
ledyba|grass=--2--0------5---5-----,metal=2-23223233----------
lickilicky|normal=32423-12569----
lickitung|normal=33423-22539----,psychic=333231-1-2-----------
liepard|dark=7422315752-9-5--6
lileep|grass=3433321262------------,dark=-323313-33-------
lilligant|grass=52254234229-----------
lillipup|normal=45322-223----5-
linoone|normal=36322-2222----6
litleo|fire=6533213-22--9--
litten|fire=6434113-42--4--
litwick|fire=6444123-229----,psychic=323331-3-29--5-------
lokix|grass=--2--0------5----5----,dark=-322314-22---4---
lombre|water=334432-1-4-------,grass=3-233211-2------------
lopunny|normal=33223-3232-----,fighting=1512513521-----
lotad|water=534434-1-3-------,grass=4-223221-2------------
loudred|normal=32522-2254---4-
lucario|fighting=1623514352--9-5,metal=4-22442244-9--------
ludicolo|water=334432-1-4-------,grass=3-233211-2------------,fire=3333113-52-----
lugia|water=104561-1-4-------,normal=30255-0235--5--,psychic=333341-1-4-----------
lumineon|water=235532-2-3-------
lunala|psychic=345651-2-69--6-------
lunatone|fighting=5-54-23--6-----,psychic=466652-1-5--5--------
lurantis|grass=5-255223-2--------6---
luvdisc|water=4345324134-------
luxio|electric=4435431393--9
luxray|electric=3335431393--9
lycanroc|fighting=5-53-32--5-----
mabosstiff|dark=4422313434---7--6
machamp|fighting=272461334359--6
machoke|fighting=162351355159---
machop|fighting=172351455169---
magby|fire=5444223-229--5-
magcargo|fire=4533823822-----,fighting=5-53-22--4-----
magearna|metal=--22342673----------
magikarp|water=324431-1-3------9,metal=--22212221---------9
magmar|fire=4444623-329----
magmortar|fire=3444623-329--5-
magnemite|electric=555-4424-59--,metal=--22223552-------9--
magneton|electric=355-4324-59--,metal=--22223552-------9--
magnezone|electric=355-4328-79--,metal=--22431664----4--9--
makuhita|fighting=2622523341-----
malamar|dark=3332313342-------,psychic=456643-1-5-----------
mamoswine|ice=54544222555,fighting=5-37-12--3-----,water=013441-1-3-------
manaphy|water=4245534245-------
mandibuzz|dark=34224133329------
manectric|electric=4435432393--9
mankey|fighting=36235125525----,fire=3333113-32---5-
mantine|water=223652-1-4-------,electric=2223421134---
mantyke|water=413352-1-4-------
maractus|grass=32745435236-----------
mareanie|water=323332-3-3-9-----,dark=-222273-22--6-5--,psychic=423231-1-2------65---
mareep|electric=5434441464---,normal=44324-422------
marill|water=634434-1-4-------,fairy=3234314221--,psychic=4332331112----4------
marowak|fighting=42252122-1-----
marshadow|psychic=223341-2-49--7-------,fighting=17225125416---6
marshtomp|water=333543-1-4-------,fighting=72352122-2-----
maschiff|dark=4421314433---6--6
masquerain|grass=--2--0--------5-5-----
maushold|normal=42422-123----6-
mawile|metal=--22332233------7---,fairy=4333322311--,psychic=4333331112----5------
medicham|fighting=16224136319---5,psychic=445441-1-3-----------
meditite|fighting=26124135319---5,psychic=555441-1-3-----------
meganium|grass=44246255439-----------,fighting=1-23-13--2-----
melmetal|metal=-422641555----9-----
meloetta|psychic=524441-1-5-----------,fighting=2312311321-----
meltan|metal=-432222562----------
meowscarada|grass=4-244323-26-----------,normal=32222-1222---44
meowstic|psychic=546553-2-5-----------
meowth|normal=44322-222----46,dark=5422315552-9-5--6
mesprit|psychic=555462-2-5-----------
metagross|psychic=324432-1-4-----------,metal=4-22721553---99--9--,electric=23463223-65--
metang|psychic=435532-1-4-----------,metal=5-22521553---95--9--,electric=23563223-66--
metapod|grass=--2--0------44--------
mew|psychic=544442-2-5-----------,fire=4334213-34-----,water=313652-1-4-------
mewtwo|psychic=456662-1-6-----------,normal=31226-0235-----,electric=3324521335---,fire=1334313-33-----,dark=-342611-34-------
mienfoo|fighting=15224136519----
mienshao|fighting=16224125419----
mightyena|dark=-422314333---7--6
milcery|psychic=4232313132----4------
milotic|water=2155514234-------,fire=3443313-23-----
miltank|normal=33223432349----
mime jr.|psychic=6455431124----4-----7
mimikyu|psychic=32333113129--64------,water=324332-1-3-------,fairy=3234311211--
minccino|normal=53522-224------
minior|fighting=4-53-33--4-----,normal=33223-3222-----
minun|electric=6435341243---
miraidon|dragon=3-52421553-----,electric=34456224565--
misdreavus|psychic=434431-3-29-55-------
mismagius|psychic=444431-3-39-55-------
moltres|fire=4545215-35-9---,normal=31255-2222--5--,dark=3332413333-------
monferno|fire=5444113-42---7-
morelull|psychic=4232312112----5------,grass=4-224223-24-----------,fairy=3344311812--
morgrem|dark=-422414-32---6---,psychic=4232311112----4------
morpeko|dark=-322313-33---5---,electric=6325431253---,normal=43222-123----4-
mothim|grass=--2--0------5-6-------
mr. mime|psychic=4555441124----4-----7,fairy=2333313211--
mudbray|fighting=5-26-125-2----5
mudkip|water=434533-2-3-------
mudsdale|fighting=5-27-124-2----5
muk|psychic=333231-1-2------84---,grass=1-2332-1-2----------84,dark=-222233-22--7-4--
munchlax|normal=42323122369--4-
munkidori|dark=4322333332--6----,psychic=424341-1-4------5----
munna|psychic=444443-2-3--9--------
murkrow|dark=34323143429-----6
musharna|psychic=434541-2-4--9--------
nacli|fighting=5-63-34--5-----
naclstack|fighting=5-54-34--6-----
naganadel|dark=3322451333--6----,dragon=2343432443--4--,psychic=323341-1-4------5----
natu|psychic=445461-1-4----------9,dark=2322313242-------
necrozma|psychic=335562-1-5-----------,metal=7-47423353----------,dragon=2532431353-----
nickit|dark=5421414552-9-----
nidoking|fighting=42252223-1----5,grass=1-5333-1-2-----5----8-,psychic=323231-1-2------6----,dark=-222263-22--8----,normal=33223-2232-----
nidoqueen|psychic=323241-1-4------66---,grass=1-5443-1-3----------65,dark=5322363333--5-5--,fighting=4225322331----5,metal=3422213231----------
nidoran♀|psychic=423231-1-2------66---,grass=3-5233-1-2----------66,dark=5322264433--5-5--,metal=3622213231----------
nidoran♂|psychic=433231-1-2------6----,grass=3-5233-1-2-----6----6-,dark=-222263322--6----
nidorina|psychic=323231-1-2------66---,grass=1-5333-1-2----------75,dark=5322263433--5-7--,metal=3422213231----------
nidorino|psychic=323231-1-2------6----,grass=1-5333-1-2-----6----6-,dark=-222263322--6----
nihilego|dark=-222333-22--6----,psychic=333341-1-4------5----
nincada|grass=--2--0------64--4-----
ninetales|fire=3545113-23--5--,psychic=333331-2-2-----------
ninjask|grass=--2--0------5----5-6--
noctowl|normal=32552-1352--9--
noibat|normal=42563-124----4-,dragon=4334381423--9--
noivern|dragon=3344331453--9--,normal=32552-1272---4-
nosepass|fighting=5254224225-----
numel|fire=4533684-22-----
nuzleaf|dark=-323315-32-------,grass=5-234221-4-9----------
nymble|grass=--2--0------5----5----
octillery|water=233432-2-495-----
oddish|grass=52234234239---------3-,psychic=423231-1-2------7----,water=323332-1-3-------
ogerpon|fire=3334113-43-----,grass=4523422254-9----------,water=103361-1-4-------,fighting=1312311221-----
oinkologne|normal=35423-0246-----
okidogi|dark=-322331-24--7-5--,fighting=15134133-24---5
omanyte|water=443435-5-4-6-----,fighting=6-53-33--4-----,psychic=433233-1-2-----------
omastar|water=233434-4-4-6-----,fighting=5-53-33--4-----,psychic=333233-1-2-----------
onix|fighting=6-67-34--6-9---
oranguru|normal=32222-1222-----,psychic=345551-2-4-----------
orbeetle|grass=--2--0------3---4-----,psychic=446643-1-5-----------
oricorio|fire=4333114-34-9---,psychic=423231-1-2-----------,electric=3223431122---
orthworm|normal=32223-2225-----,metal=-422541236---55-----
oshawott|water=443435-3-5---6---
pachirisu|electric=6435451363---
palafin|water=224631-1-5-------
paldean clodsire|dark=-222241323--7----
paldean tauros|fire=1333313-22--5--,fighting=1-24-12--2-----,water=013551-1-4-------
paldean wooper|dark=-222243-22--6----,normal=42222-122------
palkia|water=004461-1-5-----9-,dragon=35534313533---9
palossand|psychic=233433-2-47--6-------,fighting=4-26-34--2-----
palpitoad|water=334533-1-4-------,fighting=41252112-1-----
pancham|fighting=2622412251-----
pangoro|dark=-322311-34---4--5,fighting=1623512-42-----
panpour|water=543432-1-4-------
pansage|grass=5522341152------------
pansear|fire=5444113-32-----
paras|grass=422330-12---5------5--
parasect|grass=422431-12---5------7--
passimian|fighting=1413513-32-----
patrat|normal=45222-132----7-
pawmi|electric=5337341362--9,normal=44222-122----44
pawmo|electric=5435441243--9
pawmot|electric=3335331293--9,normal=33322-1222---44
pawniard|dark=6322314542-------,metal=6-563242329---------
pecharunt|dark=-234333-42--6----
pelipper|water=233432-1-4-------,normal=32342-3232--6--,electric=2324421232---
persian|normal=34322-2222---47,dark=6422314642-9-5--6
petilil|grass=62234333229-----------
phanpy|fighting=4-35-13--2-----
phantump|psychic=323331-3-29--5-------,grass=4-223311-6-9----------
pheromosa|grass=--2--0------5----5----
phione|water=5355533244-------
pichu|electric=6335341293---,metal=-422213231----------
pichu bros.|electric=6335341293---
pidgeot|normal=32352-1222--9--,electric=2224421132---
pidgeotto|normal=32362-1222--9--,electric=2223421132---
pidgey|normal=43362-122---9--,electric=3224431132---
pidove|normal=42362-122---9--
pignite|fire=4444125-22---5-
pikachu|electric=5435441394---,normal=54323-222------,metal=-622213231----------
pikachu at the museum|electric=5535341293---
pikachu libre|electric=5436341293---
pikachu with grey felt hat|electric=5435341293---
pikipek|normal=41542-125---6--
piloswine|ice=545542-2335,fighting=5-35-12--2-----
pincurchin|electric=533-331243---
pineco|grass=--6--2------5---------
pinsir|grass=--2--0------5------5--,fighting=1522512231-----
piplup|water=534433-2-4-------
plusle|electric=5434441243---
poipole|dark=-321253-22--6----,psychic=423231-1-2------7----
politoed|water=334432-194-------
poliwag|water=534433-1-4-------
poliwhirl|water=434433-1-4-------
poliwrath|water=334432-2-4-------,fighting=2613513231-----
poltchageist|grass=4-233121-2------------
polteageist|psychic=333333-3-29--5-------
ponyta|fire=5344113-22--9--
poochyena|dark=-422314333---6--6
popplio|water=534432-1-4-------
porygon|normal=32226-1222-----
porygon-z|normal=32227-2222-----
porygon2|normal=32226-2222-----
primarina|water=334532-195-------
primeape|fighting=36235135515---5,fire=3333113-32---6-
prinplup|water=334533-2-4-------
probopass|metal=--22541555---95--9--,fighting=5-54-34--6-----
psyduck|water=323432-1-4-------,electric=2225221133---
pumpkaboo|psychic=323431-3-29--5-------
pupitar|fighting=5-67-32--6-----,fire=1433813-23-----,electric=222-321135---
purrloin|dark=6422314542-9-5---
purugly|normal=34322-1223----5
pyroar|fire=4633214-22--9--
pyukumuku|water=324332-1-3-------
quagsire|water=224531-1-4-------,fighting=53252112-2-----,fire=3333113-22-----,grass=1-2332-1-2------------
quaquaval|water=223431-1-4-------
quaxly|water=323332-1-4-------
quaxwell|normal=32222-1222-----,water=423531-1-4-------
quilava|fire=5534323-329-5--,psychic=323231-1-2-----------
quilladin|grass=3573351153------------
qwilfish|water=434533-2-4-------,dark=-222263-22--7----
raboot|fire=5433113-22----6
rabsca|psychic=745441-1-4-----------,grass=--2--0------5---4-----
raging bolt|dragon=3-434515723----
raichu|electric=4535431394---,metal=-422213231----------
raikou|electric=3425621265--9,normal=34325-0234-----,dark=-432411334---5---
rain castform|water=424332-1-3-------
ralts|psychic=5455512224----5------,fairy=5233332312--,fire=4333113-32-----
rampardos|fighting=4254321--7-----
rapidash|fire=3345313-22--9--
raticate|normal=35223-2222---74,dark=4322314433---5---
rattata|normal=45422-224----74
rayquaza|normal=31356-0235----5,dragon=35565415649-5--,electric=2327721145---,water=005461-1-4-------,fire=1634414-45-----
regice|ice=4354612235-,water=003461-1-4-------
regidrago|dragon=3444441354-----
regieleki|electric=34436328-69--
regigigas|normal=32225-12369----
regirock|fighting=5365422-26-9---
registeel|metal=4-22631454---95-----
relicanth|water=224632-1-3-------,fighting=4-53-22--5-----
rellor|grass=--2--0------6----4----
remoraid|water=544533-1-39------
reshiram|fire=4535314-34-----,dragon=3343441465--9--
reuniclus|psychic=455554-1-4--4--------
revavroom|metal=--32511543----4-----,electric=233-3223-46--
rhydon|fighting=5367432--6-9--5
rhyhorn|fighting=5-67-32-36-9---
rhyperior|fighting=5367331--7-9---
ribombee|psychic=4233311112----6------,fairy=4434311811--
rillaboom|grass=3-254212-7-9----------
riolu|fighting=17234145516---5
roaring moon|dark=5431411554---5---
rockruff|fighting=6-53-31-35-----
roggenrola|fighting=6-53-35--5-----
rolycoly|fighting=6-53-31--4-----
rookidee|normal=42252-132---5--
roselia|grass=54734434429---------3-,psychic=423231-1-3------5----
roserade|grass=42644434239---------5-,psychic=323231-1-3------6----
rotom|electric=554-4428-59--,grass=3-2231-1-2------------,normal=42325-123------,fire=5433115-22-----,water=323532-1-3-------,psychic=423332-2-29--5-------
rowlet|grass=6-243221-2------------
rufflet|normal=42252-133---9--
sableye|dark=6335315562-------,psychic=433331-3-29--5-------
salamence|dragon=45333315554-9--,normal=34253-1335---45,fire=2533314-45-----,water=013442-1-3--5----
salandit|fire=6633183-329-4--,psychic=423231-1-2------65---,dark=5222233432--6-5--
salazzle|fire=3733123-329-4--,psychic=333231-1-2------75---,dark=4222233432--6-5--
samurott|water=233433-3-5---6---
sandaconda|fighting=4-25-21--1-----
sandile|dark=4322314445---7---,fighting=4-25-31-31-----
sandshrew|fighting=5226244252-----,water=323332-1-3-------
sandslash|fighting=4226234261----5
sandy shocks|fighting=4-27-11--1-----
sandygast|psychic=233433-3-39--5-------,fighting=4-35-34--1-----
sawk|fighting=17225135515---5
sawsbuck|grass=3-245321-2------------
scatterbug|grass=--2--0------56--------
sceptile|grass=5-243221-2--------6---,psychic=323231-1-3-----------
scizor|metal=7-565232439---------,grass=--2--0------4------6--,normal=31233-0224----4,dark=6322312543-------
scolipede|psychic=333333-1-2------85---,dark=-222261-23--7-5--
scorbunny|fire=6433113-32-----,normal=44222-122----4-
scovillain|grass=4-234411-2------------,fire=3433113-22-----
scrafty|dark=-322313-33---4---
scraggy|dark=-322313-33---4---
scream tail|psychic=3333312113----4------
scyther|grass=--2--0------4----5-7--,dark=4322313542-------
seadra|water=334433-1-49------,fighting=1-12-11--1-----,fire=3433123-23-----
seaking|water=124531-1-3-------
sealeo|ice=435431-253-
seedot|grass=4-233421-5-9----------
seel|water=224531-1-4-------,normal=33325-1222-----
seismitoad|water=334532-1-4-------,fighting=4324211221-----
sentret|normal=45322-222-----6
serperior|grass=5524421152------------
servine|grass=4624321172------------
seviper|psychic=323231-1-2------97---,dark=-322234-22--5-6--,grass=1-2332-1-2----------87
sewaddle|grass=522330-12---67--------
sharpedo|dark=-332411-36---8--6,water=014541-1-5--6----,fighting=1-23-11--2-----
shaymin|grass=5-245353-49-----------,normal=442243222------
shedinja|psychic=323331-4-29--5-------,grass=--2--0------5----4----
shelgon|dragon=4433331445-----,normal=35223-1335---54,fire=2633314-32--4--,water=013442-1-3-------
shellder|water=444436-4-3-------,fighting=2-12-14--1-----
shellos|water=445534-3-3-------
shelmet|grass=--2--0------5---------
shieldon|metal=--22452235---9------
shiftry|dark=-333314-32-------,grass=4-244221-4-9----------
shiinotic|psychic=3232312112----5------,grass=3-233211-2------------,fairy=2342311812--
shinx|electric=5435441353--9
shroodle|dark=5221233432--6-5-5,normal=43222-122----46
shroomish|grass=4-223511-2------------
shuckle|grass=--2--03-----5---------,fighting=6-53-23--5-----
shuppet|psychic=333331-3-29--6-------
sigilyph|psychic=457654-1-5-----------
silcoon|grass=--4--1------45--------
silicobra|fighting=5-25-31--1-----
silvally|normal=34246-0224----5
simipour|water=333432-1-4-------
simisage|grass=4523331142------------
simisear|fire=4444113-42-----
sinistcha|grass=4-233121-2------------
sinistea|psychic=333333-2-27--5-------
sizzlipede|fire=5443183-229----
skarmory|metal=6-56236232-----6----,normal=32254-2222--5--
skeledirge|fire=2534314-22-----,metal=--22411233---43-----
skiddo|grass=5523332255-9----------
skiploom|grass=4-223521-2------------
skitty|normal=45523-224-----4
skorupi|psychic=423231-1-2------76---,dark=5221264532--6-6--,grass=--6--2------5------53-
skrelp|psychic=423231-1-2------7----,dark=-222233-22--6----
skuntank|dark=5322335542--7-5--,psychic=323231-1-2------55---
skwovet|normal=43222-322-9--7-
slaking|normal=32323-12459---4
slakoth|normal=34222-12229---5
sliggoo|dragon=3-443213329----
slither wing|fighting=1-15-12--2-----
slowbro|water=234434-3-3-------,psychic=455452-2-4--5--------
slowking|psychic=455452-2-4--5--------,water=224431-1-3-------
slowpoke|water=324531-1-3-------,psychic=444331-2-3--5--------
slugma|fire=4533783-22-----
slurpuff|fairy=4333323322-9,psychic=4332332122----5------
smeargle|normal=31222-1222-----,psychic=323231-1-2-----------
smoliv|grass=4-233422-5-5----------
smoochum|psychic=624331-1-3-----------,ice=533331-132-,fire=5333113-32-----
sneasel|dark=7322314642-9-4--5,ice=434432-133-,normal=33222-2222---36
snivy|grass=6623321162------------
snom|ice=633331-122-
snorlax|normal=32324-22369--4-,dark=-322311-34---5---,grass=1-2432-2-2------------
snorunt|ice=5445382243-
snover|ice=544532-234-,grass=4-243311-6-5----------
snow-cloud castform|water=324332-1-3-------
snubbull|normal=63422-233----6-,fairy=3234321211--,psychic=4232311112----4------
sobble|water=534432-2-3-------,normal=43222-122------
solgaleo|metal=4-22521353---54-----,psychic=344454-1-7-----------
solosis|psychic=555453-1-4--4--------
solrock|fighting=5-54-24--6-----,psychic=455543-1-4-----------
spearow|normal=42353-122---9--
spectrier|psychic=233341-2-49--7-------
spewpa|grass=--2--0------45--------
spheal|ice=434431-143-
spidops|grass=--2--0------57--------
spinarak|grass=--6--1------68------3-,dark=4223264342--5-4--
spinda|normal=33323-2242-----
spiritomb|psychic=233431-3-29--5-------,dark=-437412-53-------
spoink|psychic=455551-1-4-----------
sprigatito|grass=6-233311-2------------
spritzee|fairy=54433228329-,psychic=5334312123----6------
squawkabilly|normal=42342-123---9--
squirtle|water=654436-3-59------
stakataka|metal=--22541246---59-----,fighting=5-54-34--5-----
stantler|normal=35223-2333---3-
staraptor|normal=32352-1222--9--
staravia|normal=33362-1222--9--
starly|normal=43352-122---9--
starmie|water=333534-3-4-------,psychic=455543-1-4-----------
staryu|water=343434-3-4-------
steelix|metal=-622631334---99-5---,fighting=5-37-22--4-----
steenee|grass=6-233331-2------------
stonjourner|fighting=5-54-314-6-----
stoutland|normal=35322-1222---6-
stufful|fighting=2-13-12--1-----,normal=46222-323------
stunfisk|fighting=6-35-12--1---9-,electric=544-442232-9-
stunky|dark=6322334552--6-5--
sudowoodo|fighting=5553334425-9--5
suicune|water=2046723134-------,normal=3422630224-----,dark=-432411334---5---
sunflora|grass=5-246324-29-----------
sunkern|grass=4-235623-39-----------
sunny castform|fire=5334113-23-----
surskit|grass=--2--0------5---------,water=533335-1-4-------
swablu|normal=42542-324---6--,water=424332-1-3-------
swadloon|grass=522330-22---57--------
swalot|psychic=333331-1-2------74---,dark=-222231-25--6-4--,grass=1-2432-1-2----------74
swampert|water=333432-1-5-------,fighting=52352222-2-----
swanna|water=234432-1-3-------,normal=31253-1222--7--
swellow|normal=32252-1222--9--,fire=3333114-33-5---
swinub|ice=644442-243-,fighting=6-35-12--2-----
swirlix|fairy=5333333322-9,psychic=4332332122----5------
swoobat|psychic=334331-2-3-----------
sylveon|fairy=35443422499-,psychic=3333324142----6------
tadbulb|electric=643-331343---
taillow|normal=42452-124---9--,fire=4333114-44-5---
talonflame|fire=4344114-33-9---,normal=33252-1222--5--
tandemaus|normal=42422-123----5-
tangela|grass=3634321263------------
tangrowth|grass=3634421264------------
tapu bulu|grass=3225421227-7----------
tapu fini|water=2145525294-------,fairy=2243432233--
tapu koko|electric=3435621244---
tapu lele|psychic=4554522125----5------,fairy=3244411411--
tarountula|normal=43222-122----4-,grass=--2--0------58--------
tatsugiri|water=534532-2-3-------,dragon=4-43321332-----
tauros|normal=36223-1343-----
teddiursa|normal=43222-223----36
tentacool|water=333432-3-3-9-----,psychic=323232-1-2------5----
tentacruel|water=333532-3-3-9-----,psychic=323232-1-2------5----
tepig|fire=7444123-22--5--
terapagos|normal=55225-322------
terrakion|fighting=5-54-22--6-----
thievul|dark=5421415552-9-----
throh|fighting=2522513231-----
thundurus|electric=4424521353---
thwackey|grass=4-223211-5-9----------
timburr|fighting=363251353269---
ting-lu|fighting=4-36-21--3-----
tinkatink|metal=4-22913331----------,normal=62222-122-----4,psychic=4232311112-9--5------
tinkaton|metal=4-22911333----4-----,normal=41223-0225----4,psychic=3233311112-9--4------
tinkatuff|metal=4-22913331----------,normal=42222-1222----4,psychic=3232311112-9--4------
tirtouga|water=234545-3-4-------
toedscool|fighting=6-25-11--1-----,grass=3523331152------------
toedscruel|fighting=6-25-11--1-----,grass=3523321152------------
togedemaru|metal=--22233233----------,electric=6434341843---
togekiss|normal=5235341222--5--,fairy=3443941233-9,psychic=3333314192----5------
togepi|normal=723235222------,fairy=7343351833-9,psychic=5333314142----5------,water=3233324133-------
togetic|normal=623534222------,fairy=5443341833-9,psychic=4333314142----6------,water=4235324133-------
torchic|fire=7434113-42-9---
torkoal|fire=4544684822-----,fighting=4-43-24--4-----
tornadus|normal=32255-1232--9--
torracat|fire=4534113-42--4--
torterra|grass=4-253221-7-9----------,fighting=4-27-11--3-----
totodile|water=533432-1-5--6----,electric=3225231133---
toucannon|normal=31542-1242--6--
toxapex|water=323332-3-3-9-----,dark=-222263-22--5-5--,psychic=423233-1-2------75---
toxel|electric=5223241122---,dark=-321233-22--6----
toxicroak|psychic=323231-1-2------8----,fighting=25233124325----,dark=-222234-22--7---6
toxtricity|electric=3434432233---,fighting=12122112-1-----,dark=-322233-22--6---6
tranquill|normal=42362-122---9--
trapinch|fighting=6-36-21--2-----,psychic=423231-1-3-----------,grass=3-2231-1-2------------
treecko|grass=5-233321-2------------,psychic=423231-1-3-----------
trevenant|grass=3223331127-9----------,psychic=223331-4-29--5-------
tropius|grass=5-265221-5-9----------,normal=44264-0226-----,metal=3-23512233---44-----
trubbish|psychic=333231-1-2------7----,dark=-222243-22--7----
trumbeak|normal=41542-124---6--
tsareena|grass=4524332152------------,water=223331-1-3-------
turtonator|dragon=3232338342-----,fire=2634734823-----
turtwig|grass=6-233322-5-9----------
tympole|water=434533-1-3-------
tynamo|electric=524-3412439--
type: null|normal=34236-0224----5
typhlosion|fire=4444314-329-5--,psychic=323231-1-2-----------
tyranitar|dark=-422411-35---6---,fighting=5255432--6-----,electric=2324421135---,fire=1533813-23-----
tyrantrum|fighting=5155431-36-----,dragon=34323313344----
tyrogue|fighting=16223124319----
tyrunt|fighting=5154231234-----
umbreon|dark=-422414443---6---
unfezant|normal=32362-1222--9--
unown|psychic=423231-1-2-----------
ursaluna|normal=34223-0335----4,fighting=4-26-11-33-----
ursaring|normal=32223-0335----6
urshifu|fighting=1623513-32----5,dark=-432411-34-------,water=003461-1-4-------
uxie|psychic=546561-2-5-----------
vanillish|ice=444531-344-
vanillite|ice=544431-244-
vanilluxe|ice=4345512344-
vaporeon|water=434533-294-------
varoom|metal=--32312432----------
veluza|water=014541-1-5--5----
venipede|psychic=433233-1-2------76---,dark=-222263-22--7-5--
venomoth|grass=--2--0------5-6-----4-
venonat|grass=--2--0------6---5---3-
venusaur|grass=45245434539---------3-,normal=34324-0225-----
vespiquen|grass=--5--14-----5---4-----,psychic=323231-1-2-----------
vibrava|dragon=42343315439-4--,fighting=4-35-21--2-----,normal=33543-1252---4-,psychic=323231-1-3-----------,grass=1-2431-1-2------------
victini|fire=5435113-33-----,psychic=535361-1-4-----------
victreebel|grass=4634322152----------4-
vigoroth|normal=33322-22329---6
vikavolt|electric=442-232336---
vileplume|grass=32255234229---------3-,psychic=323231-1-2------5----
virizion|grass=5-245221-6-5------6---
vivillon|grass=--2--0--------7-------
volbeat|grass=--2--0------4---4-----
volcanion|fire=3545416-23--5--,water=103461-1-4-------
volcarona|fire=4444114826-----
voltorb|electric=554-3324-59--
vullaby|dark=34323133329------
vulpix|fire=6544113-22--5--,psychic=433431-2-2-----------
wailmer|water=214761-2-4-------
wailord|water=214751-294-------
walking wake|water=004461-1-6--5----
walrein|ice=43544141545
wartortle|water=344535-3-59------
watchog|normal=33223-1322---7-
wattrel|electric=5324531242---
weavile|dark=7422415642-9----5,ice=334432-142-
weedle|grass=--5--1------57------3-
weepinbell|grass=5633332162----------4-
weezing|psychic=323231-1-2------7----,grass=1-2332-1-2----------7-,dark=-222233-22--6----
whimsicott|grass=5-234412-2------------,fairy=3443321811-9,psychic=4232311112----6------
whirlipede|psychic=333233-1-2------65---,dark=-222273-22--7-5--
whiscash|water=224631-1-3-------,fighting=4-27-11--2-----
whismur|normal=32622-2262-----
wigglytuff|normal=43523-32429----,fairy=3244322222-9,psychic=3433322122--6-5------
wiglett|water=223331-1-4-------
wimpod|water=323332-1-3-------,grass=--2--0------5----3----
wingull|water=433432-1-3-------,normal=42362-123---6--
wishiwashi|water=524532-1-3-------
wo-chien|grass=4534421256------------
wobbuffet|psychic=333331-1-2----------9,dark=-321313-22-------
woobat|psychic=534331-2-3-----------
wooloo|normal=45222-522-9----
wooper|water=424532-1-3-------,fighting=6-35-124-1-----,grass=3-2232-1-2------------
wormadam|grass=722430-22---5---------,metal=--22323232----------,fighting=2-12-12--1-----
wugtrio|water=223431-1-4-------,electric=222-221132---
wurmple|grass=--5--1------57--------
wynaut|psychic=533231-1-2----------9
wyrdeer|psychic=353431-2-2-----------,normal=35224-0335-----
xatu|psychic=345451-1-4----------9,dark=3322313342-------
xerneas|fairy=2243932243--,psychic=3234424194----5------
xurkitree|electric=34445324-75--
yamask|psychic=433332-3-29--5-------
yamper|electric=5324241262--9
yanma|grass=--2--0------5---56----
yanmega|grass=--2--0------5---55----
yungoos|normal=46222-133----7-
yveltal|dark=35426113449-----5
zacian|metal=6-885142439--4------,psychic=3233411114----56-----
zamazenta|metal=4-22521243---54-----,fighting=1-13-12-52-----
zangoose|normal=33222-2222----6,metal=7455214231----------
zapdos|electric=3433831234---,dark=2332413233-------
zarude|grass=3623422168-5----------,dark=5432413363---4---
zebstrika|electric=4435331393--9
zekrom|electric=2327721154---,dragon=3533441455--9--
zeraora|electric=3327521393--9
zigzagoon|normal=36323-2222-----
zoroark|dark=6322414562-9----6
zorua|dark=6322414452-9----6
zubat|psychic=423331-1-2------66---,grass=3-2331-1-2----------76,dark=3224233332--5-6--
zweilous|dark=-422413323---7---,dragon=4-32381544-----
zygarde|fighting=4-26-11--2-----,dragon=3-454313433----
ナッシー[exeggutor]|grass=3524442146-9----------
`.trim().split('\n')) { const [n, v] = l.split('|'); DATA[n] = Object.fromEntries(v.split(',').map(x => x.split('='))); }
  const api = { IDS, WORDS, DATA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fit = api;
})(typeof window !== 'undefined' ? window : globalThis);
