/* Echte Entwicklungsreihen (Wunsch des Nutzers, 29.12.2026): Ein Pokémon entwickelt sich auch dann, wenn die Karte es nicht sagt.
   Beim Set „30 Jahre“ und einigen anderen fehlt in den Kartendaten nämlich, woraus sich eine Karte entwickelt.
   Quelle der Reihen: PokeAPI (pokemon_species.csv), englische Namen. Vorstufe>Entwicklungen */
(function (root) {
  'use strict';
  const B = typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.Battle;
  const REIHEN =
    "bulbasaur>ivysaur|ivysaur>venusaur|charmander>charmeleon|charmeleon>charizard|squirtle>wartortle|wartortle>blastoise|caterpie>metapod|metapod>butterfree|weedle>kakuna|kakuna>beedrill|pidgey>pidgeotto|pidgeotto>pidgeot|" +
    "rattata>raticate|spearow>fearow|ekans>arbok|pikachu>raichu|sandshrew>sandslash|nidoran♀>nidorina|nidorina>nidoqueen|nidoran♂>nidorino|nidorino>nidoking|clefairy>clefable|vulpix>ninetales|jigglypuff>wigglytuff|zubat>golbat|" +
    "golbat>crobat|oddish>gloom|gloom>vileplume,bellossom|paras>parasect|venonat>venomoth|diglett>dugtrio|meowth>persian,perrserker|psyduck>golduck|mankey>primeape|primeape>annihilape|growlithe>arcanine|poliwag>poliwhirl|" +
    "poliwhirl>poliwrath,politoed|abra>kadabra|kadabra>alakazam|machop>machoke|machoke>machamp|bellsprout>weepinbell|weepinbell>victreebel|tentacool>tentacruel|geodude>graveler|graveler>golem|ponyta>rapidash|slowpoke>slowbro,slowking|" +
    "magnemite>magneton|magneton>magnezone|farfetch'd>sirfetch'd|doduo>dodrio|seel>dewgong|grimer>muk|shellder>cloyster|gastly>haunter|haunter>gengar|onix>steelix|drowzee>hypno|krabby>kingler|voltorb>electrode|exeggcute>exeggutor|" +
    "cubone>marowak|lickitung>lickilicky|koffing>weezing|rhyhorn>rhydon|rhydon>rhyperior|chansey>blissey|tangela>tangrowth|horsea>seadra|seadra>kingdra|goldeen>seaking|staryu>starmie|mr. mime>mr. rime|scyther>scizor,kleavor|" +
    "electabuzz>electivire|magmar>magmortar|magikarp>gyarados|eevee>vaporeon,jolteon,flareon,espeon,umbreon,leafeon,glaceon,sylveon|porygon>porygon2|omanyte>omastar|kabuto>kabutops|dratini>dragonair|dragonair>dragonite|" +
    "chikorita>bayleef|bayleef>meganium|cyndaquil>quilava|quilava>typhlosion|totodile>croconaw|croconaw>feraligatr|sentret>furret|hoothoot>noctowl|ledyba>ledian|spinarak>ariados|chinchou>lanturn|pichu>pikachu|cleffa>clefairy|" +
    "igglybuff>jigglypuff|togepi>togetic|togetic>togekiss|natu>xatu|mareep>flaaffy|flaaffy>ampharos|marill>azumarill|hoppip>skiploom|skiploom>jumpluff|aipom>ambipom|sunkern>sunflora|yanma>yanmega|wooper>quagsire,clodsire|" +
    "murkrow>honchkrow|misdreavus>mismagius|girafarig>farigiraf|pineco>forretress|dunsparce>dudunsparce|gligar>gliscor|snubbull>granbull|qwilfish>overqwil|sneasel>weavile,sneasler|teddiursa>ursaring|ursaring>ursaluna|slugma>magcargo|" +
    "swinub>piloswine|piloswine>mamoswine|corsola>cursola|remoraid>octillery|houndour>houndoom|phanpy>donphan|porygon2>porygon-z|stantler>wyrdeer|tyrogue>hitmonlee,hitmonchan,hitmontop|smoochum>jynx|elekid>electabuzz|magby>magmar|" +
    "larvitar>pupitar|pupitar>tyranitar|treecko>grovyle|grovyle>sceptile|torchic>combusken|combusken>blaziken|mudkip>marshtomp|marshtomp>swampert|poochyena>mightyena|zigzagoon>linoone|linoone>obstagoon|wurmple>silcoon,cascoon|" +
    "silcoon>beautifly|cascoon>dustox|lotad>lombre|lombre>ludicolo|seedot>nuzleaf|nuzleaf>shiftry|taillow>swellow|wingull>pelipper|ralts>kirlia|kirlia>gardevoir,gallade|surskit>masquerain|shroomish>breloom|slakoth>vigoroth|" +
    "vigoroth>slaking|nincada>ninjask,shedinja|whismur>loudred|loudred>exploud|makuhita>hariyama|azurill>marill|nosepass>probopass|skitty>delcatty|aron>lairon|lairon>aggron|meditite>medicham|electrike>manectric|roselia>roserade|" +
    "gulpin>swalot|carvanha>sharpedo|wailmer>wailord|numel>camerupt|spoink>grumpig|trapinch>vibrava|vibrava>flygon|cacnea>cacturne|swablu>altaria|barboach>whiscash|corphish>crawdaunt|baltoy>claydol|lileep>cradily|anorith>armaldo|" +
    "feebas>milotic|shuppet>banette|duskull>dusclops|dusclops>dusknoir|wynaut>wobbuffet|snorunt>glalie,froslass|spheal>sealeo|sealeo>walrein|clamperl>huntail,gorebyss|bagon>shelgon|shelgon>salamence|beldum>metang|metang>metagross|" +
    "turtwig>grotle|grotle>torterra|chimchar>monferno|monferno>infernape|piplup>prinplup|prinplup>empoleon|starly>staravia|staravia>staraptor|bidoof>bibarel|kricketot>kricketune|shinx>luxio|luxio>luxray|budew>roselia|cranidos>rampardos|" +
    "shieldon>bastiodon|burmy>wormadam,mothim|combee>vespiquen|buizel>floatzel|cherubi>cherrim|shellos>gastrodon|drifloon>drifblim|buneary>lopunny|glameow>purugly|chingling>chimecho|stunky>skuntank|bronzor>bronzong|bonsly>sudowoodo|" +
    "mime jr.>mr. mime|happiny>chansey|gible>gabite|gabite>garchomp|munchlax>snorlax|riolu>lucario|hippopotas>hippowdon|skorupi>drapion|croagunk>toxicroak|finneon>lumineon|mantyke>mantine|snover>abomasnow|snivy>servine|" +
    "servine>serperior|tepig>pignite|pignite>emboar|oshawott>dewott|dewott>samurott|patrat>watchog|lillipup>herdier|herdier>stoutland|purrloin>liepard|pansage>simisage|pansear>simisear|panpour>simipour|munna>musharna|pidove>tranquill|" +
    "tranquill>unfezant|blitzle>zebstrika|roggenrola>boldore|boldore>gigalith|woobat>swoobat|drilbur>excadrill|timburr>gurdurr|gurdurr>conkeldurr|tympole>palpitoad|palpitoad>seismitoad|sewaddle>swadloon|swadloon>leavanny|" +
    "venipede>whirlipede|whirlipede>scolipede|cottonee>whimsicott|petilil>lilligant|basculin>basculegion|sandile>krokorok|krokorok>krookodile|darumaka>darmanitan|dwebble>crustle|scraggy>scrafty|yamask>cofagrigus,runerigus|" +
    "tirtouga>carracosta|archen>archeops|trubbish>garbodor|zorua>zoroark|minccino>cinccino|gothita>gothorita|gothorita>gothitelle|solosis>duosion|duosion>reuniclus|ducklett>swanna|vanillite>vanillish|vanillish>vanilluxe|" +
    "deerling>sawsbuck|karrablast>escavalier|foongus>amoonguss|frillish>jellicent|joltik>galvantula|ferroseed>ferrothorn|klink>klang|klang>klinklang|tynamo>eelektrik|eelektrik>eelektross|elgyem>beheeyem|litwick>lampent|" +
    "lampent>chandelure|axew>fraxure|fraxure>haxorus|cubchoo>beartic|shelmet>accelgor|mienfoo>mienshao|golett>golurk|pawniard>bisharp|bisharp>kingambit|rufflet>braviary|vullaby>mandibuzz|deino>zweilous|zweilous>hydreigon|" +
    "larvesta>volcarona|chespin>quilladin|quilladin>chesnaught|fennekin>braixen|braixen>delphox|froakie>frogadier|frogadier>greninja|bunnelby>diggersby|fletchling>fletchinder|fletchinder>talonflame|scatterbug>spewpa|spewpa>vivillon|" +
    "litleo>pyroar|flabébé>floette|floette>florges|skiddo>gogoat|pancham>pangoro|espurr>meowstic|honedge>doublade|doublade>aegislash|spritzee>aromatisse|swirlix>slurpuff|inkay>malamar|binacle>barbaracle|skrelp>dragalge|" +
    "clauncher>clawitzer|helioptile>heliolisk|tyrunt>tyrantrum|amaura>aurorus|goomy>sliggoo|sliggoo>goodra|phantump>trevenant|pumpkaboo>gourgeist|bergmite>avalugg|noibat>noivern|rowlet>dartrix|dartrix>decidueye|litten>torracat|" +
    "torracat>incineroar|popplio>brionne|brionne>primarina|pikipek>trumbeak|trumbeak>toucannon|yungoos>gumshoos|grubbin>charjabug|charjabug>vikavolt|crabrawler>crabominable|cutiefly>ribombee|rockruff>lycanroc|mareanie>toxapex|" +
    "mudbray>mudsdale|dewpider>araquanid|fomantis>lurantis|morelull>shiinotic|salandit>salazzle|stufful>bewear|bounsweet>steenee|steenee>tsareena|wimpod>golisopod|sandygast>palossand|type: null>silvally|jangmo-o>hakamo-o|" +
    "hakamo-o>kommo-o|cosmog>cosmoem|cosmoem>solgaleo,lunala|poipole>naganadel|meltan>melmetal|grookey>thwackey|thwackey>rillaboom|scorbunny>raboot|raboot>cinderace|sobble>drizzile|drizzile>inteleon|skwovet>greedent|" +
    "rookidee>corvisquire|corvisquire>corviknight|blipbug>dottler|dottler>orbeetle|nickit>thievul|gossifleur>eldegoss|wooloo>dubwool|chewtle>drednaw|yamper>boltund|rolycoly>carkol|carkol>coalossal|applin>flapple,appletun,dipplin|" +
    "silicobra>sandaconda|arrokuda>barraskewda|toxel>toxtricity|sizzlipede>centiskorch|clobbopus>grapploct|sinistea>polteageist|hatenna>hattrem|hattrem>hatterene|impidimp>morgrem|morgrem>grimmsnarl|milcery>alcremie|snom>frosmoth|" +
    "cufant>copperajah|duraludon>archaludon|dreepy>drakloak|drakloak>dragapult|kubfu>urshifu|sprigatito>floragato|floragato>meowscarada|fuecoco>crocalor|crocalor>skeledirge|quaxly>quaxwell|quaxwell>quaquaval|lechonk>oinkologne|" +
    "tarountula>spidops|nymble>lokix|pawmi>pawmo|pawmo>pawmot|tandemaus>maushold|fidough>dachsbun|smoliv>dolliv|dolliv>arboliva|nacli>naclstack|naclstack>garganacl|charcadet>armarouge,ceruledge|tadbulb>bellibolt|wattrel>kilowattrel|" +
    "maschiff>mabosstiff|shroodle>grafaiai|bramblin>brambleghast|toedscool>toedscruel|capsakid>scovillain|rellor>rabsca|flittle>espathra|tinkatink>tinkatuff|tinkatuff>tinkaton|wiglett>wugtrio|finizen>palafin|varoom>revavroom|" +
    "glimmet>glimmora|greavard>houndstone|cetoddle>cetitan|frigibax>arctibax|arctibax>baxcalibur|gimmighoul>gholdengo|dipplin>hydrapple|poltchageist>sinistcha";
  const VON = new Map(); for (const z of REIHEN.split('|')) { const [v, l] = z.split('>'); for (const n of l.split(',')) VON.set(n, v); } // Pokémon → Vorstufe
  // Entwicklungen, die es nur von einer Regionalform gibt (Mauzinger nur vom Galar-Mauzi)
  const NUR_REGION = new Set(['obstagoon', 'perrserker', 'cursola', "sirfetch'd", 'mr. rime', 'runerigus', 'clodsire', 'overqwil', 'sneasler']);
  // Regionalformen, deren Vorstufe die normale Form ist (Pikachu → Alola-Raichu)
  const AUS_NORMAL = new Set(['raichu', 'exeggutor', 'marowak', 'weezing', 'mr. mime', 'typhlosion', 'samurott', 'decidueye', 'lilligant', 'braviary', 'sliggoo', 'avalugg']);
  const REGION = /^(alolan|galarian|hisuian|paldean)\s+/, glatt = s => String(s || '').toLowerCase().replace(/’/g, "'").replace(/[\s-]+/g, ' ').trim();
  const MERK = new Map(); // englischer Kartenname → { n: Name, sp: Pokémon, reg: Region, eigen: nur aus genau einer Karte (VMAX aus V …), basis }
  function info(en) {
    let x = MERK.get(en); if (x) return x;
    const s = String(en || '').trim(), key = B.fitKey(s), m = REGION.exec(key), duo = /&/.test(s), leg = /\bLEGEND$/.test(s);
    let basis = /\s(VMAX|VSTAR)$/.test(s) ? s.replace(/\s(VMAX|VSTAR)$/, ' V') : /^(M|Primal)\s.*EX$/.test(s) ? s.replace(/^(M|Primal)\s/, '').replace(/\s[XY](?=[\s-]EX$)/, '') : /\s(BREAK|LV\.?\s?X)$/i.test(s) ? s.replace(/\s(BREAK|LV\.?\s?X)$/i, '') : '';
    x = { n: glatt(s), sp: duo || leg || /V-UNION$/.test(s) ? '' : key.replace(REGION, ''), reg: m ? m[1] : '', eigen: !!basis, basis: glatt(basis) };
    MERK.set(en, x); return x;
  }
  // Woraus sich eine Karte laut Aufdruck entwickelt, und ob nur daraus (VMAX, VSTAR, M-EX, BREAK, LV.X). LV.X heißen in den Kartendaten oft wie ihre normale Karte
  const lvx = c => /level-?up/i.test(c.stage || ''), vonKarte = (c, Z) => c.evolveFrom ? glatt(c.evolveFrom) : Z.basis || (lvx(c) ? Z.n : ''), nurDaraus = (c, Z) => Z.eigen || lvx(c);
  const regOk = (a, b) => NUR_REGION.has(b.sp) ? !!a.reg : a.reg === b.reg || (!a.reg && AUS_NORMAL.has(b.sp));
  // Entwickelt sich Karte a direkt zu Karte b? Zuerst zählt, was auf der Karte steht, dann die echte Reihe
  function zu(a, b) {
    if (!a || !b || !a.en || !b.en) return false;
    const A = info(a.en), Z = info(b.en), von = vonKarte(b, Z);
    if (von && von === A.n && !(lvx(a) && lvx(b))) return true;
    return !nurDaraus(b, Z) && !!A.sp && !!Z.sp && VON.get(Z.sp) === A.sp && regOk(A, Z);
  }
  // Ist Karte a eine frühere Stufe von Karte b, auch über mehrere Stufen (Ottaro von Admurai)?
  function vorstufe(a, b) {
    if (!a || !b || !a.en || !b.en) return false;
    if (zu(a, b)) return true;
    const A = info(a.en), hoch = Z => { const v = VON.get(Z.sp); return !!v && (v === A.sp ? regOk(A, Z) : ['', 'alolan', 'galarian', 'hisuian', 'paldean'].some(reg => { const M = { sp: v, reg }; return regOk(M, Z) && hoch(M); })); };
    return !!A.sp && hoch(info(b.en));
  }
  // Welche dieser Karten können sich zu einer anderen aus der Liste entwickeln? Gibt eine Prüfung zurück (schnell, auch bei großen Sets)
  function pruefer(L) {
    const namen = new Set(), arten = new Map();
    for (const c of L) if (c.en) {
      const Z = info(c.en), von = vonKarte(c, Z); if (von) namen.add(von);
      const v = !nurDaraus(c, Z) && Z.sp && VON.get(Z.sp); if (v) { if (!arten.has(v)) arten.set(v, new Map()); arten.get(v).set(Z.sp + '|' + Z.reg, Z); }
    }
    return c => { if (!c.en) return false; const A = info(c.en); return (namen.has(A.n) && !lvx(c)) || (!!A.sp && [...(arten.get(A.sp) || new Map()).values()].some(Z => regOk(A, Z))); };
  }
  const entwickelt = c => !!c.evolveFrom || (!!c.stage && !/^basic$/i.test(c.stage) && VON.has(info(c.en).sp)); // ist die Karte selbst eine Entwicklung?
  // Unterste Form ihrer Reihe (oder ganz ohne Reihe)? Es zählt die echte Reihe, nicht der Aufdruck: Glurak-ex ist als Basis-Karte trotzdem eine Entwicklung. Pokémon aus Fossilien zählen als unterste Form.
  // VMAX, VSTAR, M-EX, BREAK und LV.X stammen immer aus einer anderen Karte, Hälften einer LEGENDE und V-UNION sind keine ganzen Pokémon. Bei „A & B“ müssen beide passen
  function unterste(c) {
    if (!c || !c.en) return false; const Z = info(c.en), duo = /&/.test(c.en); if (nurDaraus(c, Z) || (!Z.sp && !duo) || /\bLEGEND$/.test(c.en)) return false;
    if ((duo ? c.en.split('&').map(x => info(x.trim()).sp) : [Z.sp]).some(n => VON.has(n))) return false;
    return !(c.evolveFrom && !/fossil|amber/i.test(c.evolveFrom)); // neue Pokémon, die noch in keiner Reihe stehen
  }
  const api = { zu, vorstufe, pruefer, entwickelt, unterste, info, VON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Evo = api;
})(typeof self !== 'undefined' ? self : this);
