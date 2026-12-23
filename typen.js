// Echte Typen der Pokémon wie in den Spielen (Käfer, Eis, Fee …). Erzeugt mit tools/fit/typen.js, nicht von Hand ändern.
(function (root) {
  const DE = { normal: 'Normal', fighting: 'Kampf', flying: 'Flug', poison: 'Gift', ground: 'Boden', rock: 'Gestein', bug: 'Käfer', ghost: 'Geist', steel: 'Stahl', fire: 'Feuer', water: 'Wasser', grass: 'Pflanze', electric: 'Elektro', psychic: 'Psycho', ice: 'Eis', dragon: 'Drache', dark: 'Unlicht', fairy: 'Fee' };
  const KARTE = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'steel', Dragon: 'dragon', Colorless: 'normal', Fairy: 'fairy' };
  const ART = {}; for (const l of `
bug|accelgor,blipbug,burmy,cascoon,caterpie,grubbin,illumise,karrablast,kricketot,kricketune,metapod,nymble,pineco,pinsir,rellor,scatterbug,shelmet,silcoon,spewpa,spidops,tarountula,volbeat,wurmple
bug dark|lokix
bug electric|charjabug,galvantula,joltik,vikavolt
bug fairy|cutiefly,ribombee
bug fighting|buzzwole,heracross,pheromosa,slither wing
bug fire|larvesta,volcarona
bug flying|beautifly,butterfree,combee,ledian,ledyba,masquerain,mega pinsir,mothim,ninjask,scyther,vespiquen,vivillon,yanma,yanmega
bug ghost|shedinja
bug grass|leavanny,paras,parasect,sewaddle,swadloon,wormadam
bug ground|nincada
bug poison|ariados,beedrill,dustox,kakuna,scolipede,spinarak,venipede,venomoth,venonat,weedle,whirlipede
bug psychic|dottler,orbeetle,rabsca
bug rock|crustle,dwebble,kleavor,shuckle
bug steel|durant,escavalier,forretress,genesect,mega golisopod,scizor
bug water|golisopod,surskit,wimpod
dark|absol,alolan meowth,alolan persian,darkrai,liepard,mabosstiff,maschiff,mightyena,nickit,poochyena,purrloin,thievul,umbreon,zoroark,zorua
dark dragon|deino,guzzlord,hydreigon,zweilous
dark fairy|grimmsnarl,impidimp,morgrem
dark fighting|scrafty,scraggy
dark fire|chi-yu,houndoom,houndour
dark flying|galarian moltres,honchkrow,iron jugulis,mandibuzz,murkrow,vullaby,yveltal
dark ghost|mega absol z,sableye
dark grass|wo-chien,zarude
dark ground|ting-lu
dark ice|chien-pao,sneasel,weavile
dark normal|alolan raticate,alolan rattata,galarian linoone,galarian obstagoon,galarian zigzagoon,obstagoon
dark poison|hisuian overqwil,hisuian qwilfish,overqwil
dark psychic|inkay,malamar
dark steel|bisharp,kingambit,pawniard
dragon|axew,bagon,dragonair,dratini,druddigon,fraxure,goodra,goomy,haxorus,jangmo-o,mega garchomp z,regidrago,shelgon,sliggoo
dragon dark|roaring moon
dragon electric|zekrom
dragon fairy|mega altaria
dragon fighting|hakamo-o,kommo-o
dragon fire|reshiram
dragon flying|altaria,dragonite,rayquaza,salamence
dragon ghost|dragapult,drakloak,dreepy
dragon ground|gabite,garchomp,gible,zygarde
dragon ice|arctibax,baxcalibur,frigibax,kyurem
dragon normal|cyclizar
dragon psychic|latias,latios
dragon water|tatsugiri
electric|ampharos,bellibolt,blitzle,boltund,eelektrik,eelektross,electabuzz,electivire,electrike,electrode,elekid,flaaffy,jolteon,luxio,luxray,manectric,mareep,minun,pachirisu,pawmi,pichu,pichu bros.,pikachu,pikachu at the museum,pikachu libre,pikachu with grey felt hat,pincurchin,plusle,raichu,raikou,regieleki,shinx,tadbulb,tynamo,voltorb,xurkitree,yamper,zebstrika,zeraora
electric dark|morpeko
electric dragon|dracozolt,mega ampharos,miraidon,raging bolt
electric fairy|dedenne,tapu koko
electric fighting|pawmo,pawmot
electric fire|heat rotom
electric flying|emolga,fan rotom,kilowattrel,thundurus,wattrel,zapdos
electric ghost|rotom
electric grass|hisuian electrode,hisuian voltorb,mow rotom
electric ground|sandy shocks
electric ice|arctozolt,frost rotom
electric normal|heliolisk,helioptile
electric poison|toxel,toxtricity
electric psychic|alolan raichu
electric steel|magnemite,magneton,magnezone,togedemaru
electric water|wash rotom
fairy|alcremie,aromatisse,clefable,clefairy,cleffa,comfey,dachsbun,fidough,flabébé,floette,florges,granbull,milcery,slurpuff,snubbull,spritzee,swirlix,sylveon,togepi,xerneas,zacian
fairy fighting|iron valiant
fairy flying|enamorus,mega clefable,togekiss,togetic
fairy psychic|scream tail
fairy steel|tinkatink,tinkaton,tinkatuff
fighting|clobbopus,conkeldurr,crabrawler,falinks,galarian farfetch'd,galarian sirfetch'd,grapploct,gurdurr,hariyama,hitmonchan,hitmonlee,hitmontop,kubfu,machamp,machoke,machop,makuhita,mankey,mienfoo,mienshao,paldean tauros,pancham,passimian,primeape,riolu,sawk,sirfetchd,throh,timburr,tyrogue,zamazenta
fighting dark|pangoro,urshifu
fighting dragon|koraidon
fighting electric|iron hands
fighting flying|galarian zapdos,hawlucha,mega staraptor
fighting ghost|annihilape,marshadow
fighting ice|crabominable
fighting poison|hisuian sneasel,hisuian sneasler,sneasler
fighting psychic|medicham,meditite
fighting steel|lucario
fighting water|rapid strike urshifu
fire|arcanine,braixen,charcadet,charmander,charmeleon,chimchar,cinderace,crocalor,cyndaquil,darmanitan,darumaka,entei,fennekin,flareon,fuecoco,growlithe,heatmor,litten,magby,magmar,magmortar,ninetales,pansear,ponyta,quilava,raboot,rapidash,scorbunny,simisear,slugma,tepig,torchic,torkoal,torracat,typhlosion,vulpix
fire bug|centiskorch,sizzlipede
fire dark|incineroar
fire dragon|gouging fire,mega charizard x,turtonator
fire fighting|blaziken,combusken,emboar,infernape,monferno,pignite
fire flying|charizard,fletchinder,ho oh,ho-oh,moltres,oricorio,talonflame
fire ghost|alolan marowak,blacephalon,ceruledge,hisuian typhlosion,skeledirge
fire ground|camerupt,numel
fire normal|litleo,pyroar
fire poison|iron moth
fire psychic|armarouge,delphox
fire rock|hisuian arcanine,hisuian growlithe,magcargo
fire steel|heatran
fire water|volcanion
flying|corvisquire,rookidee,tornadus
flying dark|bombirdier
flying dragon|noibat,noivern
flying fighting|flamigo
flying steel|corviknight
flying water|cramorant
ghost|banette,cofagrigus,cursola,dusclops,dusknoir,duskull,galarian corsola,galarian cursola,gimmighoul,greavard,houndstone,misdreavus,mismagius,polteageist,shuppet,sinistea,spectrier,yamask
ghost dark|spiritomb
ghost dragon|giratina
ghost fairy|flutter mane,mimikyu
ghost fire|chandelure,lampent,litwick
ghost flying|drifblim,drifloon
ghost grass|dhelmise,gourgeist,phantump,pumpkaboo,trevenant
ghost ground|palossand,sandygast
ghost poison|gastly,gengar,haunter
grass|bayleef,bellossom,bounsweet,cacnea,capsakid,carnivine,cherrim,cherubi,chespin,chikorita,eldegoss,floragato,fomantis,gogoat,gossifleur,grookey,grotle,grovyle,leafeon,lilligant,lurantis,maractus,meganium,ogerpon,pansage,petilil,quilladin,rillaboom,sceptile,seedot,serperior,servine,shaymin,shroomish,simisage,skiddo,snivy,sprigatito,steenee,sunflora,sunkern,tangela,tangrowth,thwackey,treecko,tsareena,turtwig
grass dark|brute bonnet,cacturne,meowscarada,nuzleaf,shiftry
grass dragon|alolan exeggutor,appletun,applin,dipplin,flapple,hydrapple,mega sceptile
grass fairy|cottonee,mega meganium,morelull,shiinotic,tapu bulu,whimsicott
grass fighting|breloom,chesnaught,hisuian decidueye,hisuian lilligant,virizion
grass fire|hearthflame mask ogerpon,scovillain
grass flying|dartrix,hoppip,jumpluff,rowlet,skiploom,tropius
grass ghost|brambleghast,bramblin,decidueye,poltchageist,sinistcha
grass ground|torterra
grass ice|abomasnow,snover
grass normal|arboliva,dolliv,smoliv
grass poison|amoonguss,bellsprout,budew,bulbasaur,foongus,gloom,ivysaur,oddish,roselia,roserade,venusaur,victreebel,vileplume,weepinbell
grass psychic|exeggcute,exeggutor,iron leaves,ナッシー[exeggutor]
grass rock|cornerstone mask ogerpon
grass steel|ferroseed,ferrothorn,kartana
grass water|wellspring mask ogerpon
ground|cubone,diglett,donphan,drilbur,dugtrio,groudon,hippopotas,hippowdon,marowak,mudbray,mudsdale,phanpy,sandaconda,sandshrew,sandslash,silicobra,trapinch
ground dark|krokorok,krookodile,sandile
ground dragon|flygon,vibrava
ground electric|stunfisk
ground fighting|great tusk
ground fire|primal groudon
ground flying|gligar,gliscor,landorus
ground ghost|galarian runerigus,galarian yamask,golett,golurk,runerigus
ground grass|toedscool,toedscruel
ground normal|bloodmoon ursaluna,ursaluna
ground psychic|baltoy,claydol
ground rock|rhydon,rhyhorn,rhyperior
ground steel|alolan diglett,alolan dugtrio,excadrill,galarian stunfisk,iron treads
ice|alolan vulpix,avalugg,beartic,bergmite,cetitan,cetoddle,cryogonal,cubchoo,eiscue,galarian darmanitan,galarian darumaka,glaceon,glalie,glastrier,regice,snorunt,vanillish,vanillite,vanilluxe
ice bug|frosmoth,snom
ice fairy|alolan ninetales
ice flying|articuno,delibird
ice ghost|froslass
ice ground|mamoswine,piloswine,swinub
ice psychic|galarian mr. mime,galarian mr. rime,jynx,mr rime,smoochum
ice rock|hisuian avalugg
ice steel|alolan sandshrew,alolan sandslash
ice water|iron bundle,sealeo,spheal,walrein
normal|aipom,ambipom,arceus,audino,bidoof,blissey,bouffalant,buneary,bunnelby,castform,chansey,cinccino,delcatty,ditto,dubwool,dudunsparce,dunsparce,eevee,exploud,furfrou,furret,glameow,greedent,gumshoos,happiny,herdier,kangaskhan,kecleon,komala,lechonk,lickilicky,lickitung,lillipup,linoone,lopunny,loudred,maushold,meowth,miltank,minccino,munchlax,oinkologne,patrat,persian,porygon,porygon-z,porygon2,purugly,rain castform,raticate,rattata,regigigas,sentret,silvally,skitty,skwovet,slaking,slakoth,smeargle,snorlax,snow-cloud castform,spinda,stantler,stoutland,sunny castform,tandemaus,tauros,teddiursa,terapagos,type: null,ursaring,vigoroth,watchog,whismur,wooloo,yungoos,zangoose,zigzagoon
normal dragon|drampa
normal fairy|azurill,igglybuff,jigglypuff,mega audino,wigglytuff
normal fighting|bewear,mega lopunny,stufful
normal flying|braviary,chatot,dodrio,doduo,farfetch'd,fearow,fletchling,hoothoot,noctowl,pidgeot,pidgeotto,pidgey,pidove,pikipek,rufflet,spearow,squawkabilly,staraptor,staravia,starly,swablu,swellow,taillow,toucannon,tranquill,trumbeak,unfezant
normal ghost|hisuian zoroark,hisuian zorua
normal grass|deerling,sawsbuck
normal ground|diggersby
normal psychic|farigiraf,girafarig,meloetta,oranguru,wyrdeer
normal water|bibarel
poison|arbok,ekans,garbodor,grimer,gulpin,koffing,muk,nidoran♀,nidoran♂,nidorina,nidorino,poipole,seviper,swalot,trubbish,weezing
poison bug|skorupi
poison dark|alolan grimer,alolan muk,drapion,skuntank,stunky
poison dragon|dragalge,eternatus,naganadel
poison fairy|fezandipiti,galarian weezing
poison fighting|croagunk,okidogi,toxicroak
poison fire|salandit,salazzle
poison flying|crobat,golbat,zubat
poison ghost|pecharunt
poison ground|clodsire,nidoking,nidoqueen,paldean clodsire,paldean wooper
poison normal|grafaiai,shroodle
poison psychic|galarian slowbro,galarian slowking,munkidori
poison water|mareanie,skrelp,toxapex
psychic|abra,alakazam,armored mewtwo,azelf,beheeyem,chimecho,chingling,cosmoem,cosmog,cresselia,deoxys,drowzee,duosion,elgyem,espathra,espeon,espurr,flittle,galarian ponyta,galarian slowpoke,gothita,gothitelle,gothorita,grumpig,hatenna,hattrem,hypno,kadabra,meowstic,mesprit,mew,mewtwo,munna,musharna,necrozma,reuniclus,solosis,spoink,unown,uxie,wobbuffet,wynaut
psychic dragon|ultra necrozma
psychic fairy|galarian rapidash,gardevoir,hatterene,kirlia,mime jr.,mr. mime,ralts,tapu lele
psychic fighting|gallade,mega mewtwo x
psychic fire|victini
psychic flying|galarian articuno,hisuian braviary,lugia,natu,sigilyph,swoobat,woobat,xatu
psychic ghost|dawn wings necrozma,hoopa,lunala,shadow rider calyrex
psychic grass|calyrex,celebi
psychic ice|ice rider calyrex
psychic normal|indeedee
psychic steel|dusk mane necrozma,mega chimecho,solgaleo
rock|boldore,bonsly,cranidos,garganacl,gigalith,klawf,lycanroc,nacli,naclstack,nosepass,rampardos,regirock,rockruff,roggenrola,rolycoly,stonjourner,sudowoodo
rock bug|anorith,armaldo
rock dark|tyranitar
rock dragon|tyrantrum,tyrunt
rock electric|alolan geodude,alolan golem,alolan graveler,iron thorns
rock fairy|carbink,diancie
rock fighting|mega barbaracle,terrakion
rock fire|carkol,coalossal
rock flying|aerodactyl,archen,archeops,minior
rock grass|cradily,lileep
rock ground|geodude,golem,graveler,larvitar,onix,pupitar
rock ice|amaura,aurorus
rock poison|glimmet,glimmora,nihilego
rock psychic|iron boulder,lunatone,solrock
rock steel|bastiodon,probopass,shieldon,stakataka
rock water|barbaracle,binacle,buried fossil,kabuto,kabutops,omanyte,omastar
steel|copperajah,cufant,galarian meowth,galarian perrserker,klang,klink,klinklang,mega aggron,melmetal,meltan,orthworm,perrserker,registeel
steel dragon|archaludon,dialga,duraludon,hisuian goodra,hisuian sliggoo
steel fairy|klefki,magearna,mawile
steel fighting|cobalion
steel flying|celesteela,skarmory
steel ghost|aegislash,doublade,gholdengo,honedge
steel ground|steelix
steel poison|revavroom,varoom
steel psychic|beldum,bronzong,bronzor,iron crown,jirachi,metagross,metang
steel rock|aggron,aron,lairon
water|alomomola,arrokuda,barraskewda,basculin,blastoise,brionne,buizel,chewtle,clamperl,clauncher,clawitzer,corphish,croconaw,dewott,dondozo,drizzile,feebas,feraligatr,finizen,finneon,floatzel,froakie,frogadier,goldeen,golduck,gorebyss,hisuian basculin,horsea,huntail,inteleon,kingler,krabby,kyogre,lumineon,luvdisc,magikarp,manaphy,milotic,mudkip,octillery,oshawott,palafin,panpour,phione,piplup,politoed,poliwag,poliwhirl,popplio,prinplup,psyduck,pyukumuku,quaxly,quaxwell,remoraid,samurott,seadra,seaking,seel,shellder,shellos,simipour,sobble,squirtle,staryu,suicune,totodile,tympole,vaporeon,wailmer,wailord,wartortle,wiglett,wishiwashi,wugtrio
water bug|araquanid,dewpider
water dark|carvanha,crawdaunt,greninja,hisuian samurott,mega gyarados,sharpedo
water dragon|dracovish,kingdra,mega feraligatr,palkia,walking wake
water electric|chinchou,lanturn
water fairy|azumarill,marill,primarina,tapu fini
water fighting|keldeo,poliwrath,quaquaval
water flying|ducklett,gyarados,mantine,mantyke,pelipper,swanna,wingull
water ghost|basculegion,frillish,hisuian basculegion,jellicent
water grass|lombre,lotad,ludicolo
water ground|barboach,gastrodon,marshtomp,palpitoad,quagsire,seismitoad,swampert,whiscash,wooper
water ice|arctovish,cloyster,dewgong,lapras
water poison|qwilfish,tentacool,tentacruel
water psychic|bruxish,slowbro,slowking,slowpoke,starmie,veluza
water rock|carracosta,corsola,drednaw,relicanth,tirtouga
water steel|empoleon
`.trim().split('\n')) { const [t, n] = l.split('|'); for (const k of n.split(',')) ART[k] = t.split(' '); }
  const FORM = /(primal groudon|(?:heat|wash|frost|fan|mow) rotom|(?:ice|shadow) rider calyrex|rapid strike urshifu|(?:dusk mane|dawn wings|ultra) necrozma|(?:wellspring|hearthflame|cornerstone) mask ogerpon)/;
  // Typen einer Karte nach ihrem englischen Namen; Tag-Teams: die Typen aller Partner
  function von(name, fitKey) {
    const out = [];
    for (const teil of String(name || '').split(' & ')) {
      const n = teil.toLowerCase(), k = fitKey(teil), f = FORM.exec(n), mega = /^m(ega)?\s/.test(n) && (ART[('mega ' + k + ' ' + ((/\s([xyz])(\s+ex)?$/.exec(n) || [])[1] || '')).trim()] || ART['mega ' + k]);
      for (const t of (f && ART[f[1]]) || mega || ART[k] || []) if (!out.includes(t)) out.push(t);
    }
    return out;
  }
  // Was die Karte nicht zeigt, z. B. „Käfer, Flug“ bei einer Pflanzenkarte von Smettbo; '' = nichts zu ergänzen
  const zusatz = (name, kartentyp, fitKey) => von(name, fitKey).filter(t => t !== KARTE[kartentyp]).map(t => DE[t]).join(', ');
  const api = { DE, ART, von, zusatz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Typen = api;
})(typeof window !== 'undefined' ? window : globalThis);
