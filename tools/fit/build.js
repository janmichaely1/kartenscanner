// Baut fit.js: welche Attacken zu welcher Art (und Kartentyp) passen.
// Quellen: PokeAPI (Attacken-Lernlisten, Körperform, Gewicht, Ei-Gruppen) und TCGdex (echte Attackennamen auf den Karten).
const fs = require('fs'), D = (process.env.FIT_DATA || __dirname + '/data') + '/', B = require('../../battle.js'), { T, NO, PLUS, ADJ } = require('./table.js');
const csv = f => { const [h, ...r] = fs.readFileSync(D + f + '.csv', 'utf8').trim().split('\n').map(l => l.split(',')); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };
const species = csv('pokemon_species'), pokes = csv('pokemon'), mv = new Map(csv('moves').map(m => [m.id, m.identifier.replace(/-/g, ' ')]));
const TY = [, 'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'];
const EG = [, 'monster', 'water1', 'bug', 'flying', 'ground', 'fairy', 'plant', 'humanshape', 'water3', 'mineral', 'indeterminate', 'water2', 'ditto', 'dragon', 'none'];
const types = {}, eggs = {}, learn = {}; for (const t of csv('pokemon_types')) (types[t.pokemon_id] = types[t.pokemon_id] || []).push(TY[t.type_id]);
for (const e of csv('pokemon_egg_groups')) (eggs[e.species_id] = eggs[e.species_id] || []).push(EG[e.egg_group_id]);
const W = { 1: 1, 2: .4, 3: .25, 4: .1 };
for (const l of fs.readFileSync(D + 'pokemon_moves.csv', 'utf8').split('\n').slice(1)) { const [p, , m, k] = l.split(','); const w = W[k]; if (!w) continue; const L = learn[p] = learn[p] || {}; const n = mv.get(m); if (!(L[n] >= w)) L[n] = w; }
const S = new Map(species.map(s => [s.identifier, s])), PK = new Map(pokes.map(p => [p.identifier, p])), defP = new Map(pokes.filter(p => p.is_default === '1').map(p => [p.species_id, p]));
const norm = k => k.replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/é/g, 'e').replace(/[.'’:]/g, '').replace(/\s+/g, '-');
const REG = { alolan: 'alola', galarian: 'galar', hisuian: 'hisui', paldean: 'paldea' };
const FIT = B.fitKey; // gleiche Schlüssel wie im Spiel
const list = s => new Set(s.trim().split(/\s+/));
const L = { // von Hand: Merkmale, die in den Daten nicht stehen
  flower: list('bulbasaur ivysaur venusaur oddish gloom vileplume bellossom chikorita bayleef meganium roselia roserade budew petilil lilligant sunkern sunflora cherubi cherrim shaymin comfey flabebe floette florges cutiefly ribombee maractus gossifleur eldegoss meowscarada floragato rafflesia morelull tapu-lele'),
  tree: list('trevenant phantump turtwig grotle torterra exeggutor tropius seedot nuzleaf shiftry sudowoodo bonsly skiddo gogoat celebi zarude grookey thwackey rillaboom snover abomasnow dolliv arboliva smoliv virizion tapu-bulu zacian- dhelmise- brute-bonnet- lombre-'),
  seed: list('bulbasaur ivysaur venusaur sunkern seedot exeggcute exeggutor ferroseed ferrothorn cottonee whimsicott cherubi hoppip skiploom jumpluff bounsweet steenee tsareena smoliv dolliv arboliva capsakid scovillain foongus amoonguss shroomish breloom applin'),
  spiky: list('cacnea cacturne ferroseed ferrothorn maractus roselia roserade chespin quilladin chesnaught qwilfish overqwil sandslash sandshrew beedrill weedle jolteon nidoran-f nidoran-m nidorino nidoking nidorina nidoqueen togedemaru pincurchin mareanie toxapex venipede whirlipede scolipede ariados spinarak skorupi drapion cloyster pineco forretress shuckle- pecharunt- druddigon turtonator- bramblin brambleghast larvesta- poipole naganadel vespiquen combee- kartana- dewpider- glimmet glimmora iron-thorns tyranitar- kricketune- ledian- maushold- wurmple cascoon silcoon hedgehog- shaymin- cufant- crustle dwebble accelgor- escavalier- karrablast-'),
  leafbug: list('sewaddle swadloon leavanny paras parasect wormadam burmy leafeon- lurantis fomantis scolipede- volbeat- snivy- kakuna- virizion- pheromosa- rabsca- illumise- masquerain- surskit- karrablast-'),
  nolimb: list('seedot sunkern hoppip skiploom jumpluff cherubi cherrim cottonee whimsicott foongus amoonguss exeggcute applin flapple appletun dipplin hydrapple rowlet dartrix decidueye treecko grovyle sceptile chespin quilladin chesnaught lotad lombre ludicolo shroomish breloom tropius gossifleur pumpkaboo gourgeist cacnea cacturne grookey thwackey rillaboom sprigatito floragato meowscarada turtwig grotle torterra pansage simisage leafeon virizion skiddo gogoat phantump rellor smoliv dolliv arboliva capsakid scovillain wo-chien poltchageist sinistcha snover abomasnow ferroseed deerling sawsbuck nuzleaf shiftry fomantis lurantis morelull shiinotic kartana bounsweet steenee tsareena zarude toedscool toedscruel iron-leaves shaymin budew bellossom sunflora'),
  mag: list('magnemite magneton magnezone voltorb electrode klink klang klinklang rotom regieleki probopass nosepass beldum metang metagross porygon porygon2 porygon-z genesect magearna miraidon iron-hands iron-thorns iron-moth iron-bundle iron-treads varoom revavroom orthworm- gholdengo- melmetal meltan elekid- electabuzz- electivire- charjabug vikavolt- togedemaru- xurkitree dracozolt- golem-'),
  sleep: list('drowzee hypno munna musharna cresselia darkrai jigglypuff wigglytuff igglybuff snorlax munchlax komala hatenna- jynx slowpoke slowking slowbro noctowl hoothoot misdreavus mismagius gothorita gothitelle gothita solosis duosion reuniclus beheeyem elgyem spinda- chimecho chingling lunatone'),
  lunar: list('clefairy clefable cleffa cresselia lunatone umbreon- lunala sylveon- cosmog- gardevoir kirlia- ralts- minior- togekiss-'),
  mage: list('abra kadabra alakazam espeon mewtwo gardevoir gallade ralts kirlia natu xatu girafarig farigiram wobbuffet- lunatone solrock spoink grumpig claydol baltoy bronzor bronzong chimecho uxie mesprit azelf sigilyph gothita gothorita gothitelle solosis duosion reuniclus elgyem beheeyem meowstic espurr inkay malamar delphox braixen hoopa oranguru cosmog cosmoem solgaleo lunala necrozma hatenna hattrem hatterene orbeetle indeedee calyrex mr-mime mr-rime mime-jr exeggcute exeggutor starmie staryu slowking slowbro medicham meditite deoxys latios latias jirachi celebi victini tapu-lele rabsca ceruledge- armarouge hypno drowzee iron-crown iron-valiant- magearna runerigus'),
  bigjaw: list('gyarados feraligatr croconaw totodile sharpedo carvanha basculin basculegion barraskewda arrokuda dracovish drednaw chewtle bruxish krookodile krokorok sandile salamence tyranitar tyrantrum tyrunt guzzlord hydreigon snorlax- mawile walking-wake veluza dondozo gulpin swalot huntail kingambit- munchlax skeledirge palafin- tatsugiri- mabosstiff muk grimer'),
  crab: list('krabby kingler corphish crawdaunt clauncher clawitzer crabrawler crabominable klawf'),
  honey: list('shuckle combee vespiquen teddiursa ursaring cutiefly ribombee ursaluna applin dipplin'),
  cocoon: list('metapod kakuna silcoon cascoon pupitar- spewpa scatterbug caterpie weedle wurmple burmy sewaddle swadloon grubbin charjabug snom nincada shedinja- larvesta blipbug dottler joltik galvantula spinarak ariados surskit- masquerain- tarountula spidops snom-'),
  web: list('spinarak ariados joltik galvantula tarountula spidops dewpider araquanid caterpie wurmple sewaddle swadloon leavanny scatterbug grubbin charjabug vikavolt- weedle burmy orbeetle- golisopod-'),
  owl: list('hoothoot noctowl rowlet dartrix decidueye'),
  wool: list('mareep flaaffy ampharos- wooloo dubwool swablu altaria cottonee whimsicott stufful bewear minccino cinccino furfrou eevee- chansey blissey happiny miltank'),
  healer: list('chansey blissey happiny audino togepi togetic togekiss celebi manaphy phione alomomola clefairy clefable cleffa shaymin comfey florges floette flabebe sylveon gardevoir- ralts- kirlia- jirachi cresselia miltank wigglytuff- igglybuff- hatenna- indeedee tapu-fini suicune milotic primarina- vaporeon- lilligant- meganium bayleef- roserade- sunflora- xerneas vespiquen- combee- mew- wish- lugia- ho-oh- diancie- dachsbun- fidough- goodra- goomy- sliggoo- illumise- volbeat- plusle minun pachirisu- latias luvdisc corsola- blossom- polteageist- sinistea- alcremie milcery bellossom- cherrim- pecha- ogerpon-'),
  rodent: list('rattata raticate sentret furret bidoof bibarel patrat watchog bunnelby diggersby yungoos gumshoos skwovet greedent tandemaus maushold linoone zigzagoon buneary lopunny minccino cinccino'),
  trick: list('mawile klefki grimmsnarl impidimp morgrem hatterene mimikyu whimsicott ribombee tinkatink tinkatuff tinkaton jynx'),
  batlike: list('zubat golbat crobat noibat noivern gligar gliscor woobat swoobat'),
  buzz: list('ledyba ledian yanma yanmega volbeat illumise kricketot kricketune venonat venomoth- vikavolt beautifly- masquerain combee vespiquen orbeetle nincada rabsca shuckle- mothim- cutiefly ribombee ninjask-'),
  dashbug: list('accelgor pheromosa lokix nymble ninjask buzzwole durant wimpod genesect shedinja scyther yanmega yanma beedrill rellor slither-wing'),
  leafblade: list('treecko- grovyle sceptile leafeon kartana lurantis fomantis virizion iron-leaves gallade meowscarada- hisuian-lilligant- cacturne- tsareena-'),
  shellblade: list('oshawott dewott samurott kabutops golisopod barbaracle binacle- greninja- keldeo'),
  blazekick: list('blaziken combusken cinderace raboot infernape monferno incineroar- hitmonlee'),
  icejaw: list('walrein sealeo glalie beartic mamoswine piloswine arctovish avalugg chien-pao weavile- frigibax arctibax baxcalibur darmanitan'),
  steelbird: list('skarmory corviknight empoleon archaludon- celesteela- fezandipiti-'),
  steeljaw: list('mawile steelix aggron orthworm-'),
  iceball: list('cryogonal abomasnow vanilluxe arctibax frigibax snorunt eiscue'),
  hammer: list('tinkatink tinkatuff tinkaton'),
  sword: list('honedge doublade aegislash gallade ceruledge iron-valiant iron-boulder iron-crown zacian kartana'),
};
const has = (l, id) => L[l].has(id);
function traits(sid, p, id, g0) {
  const s = species.find(q => q.id === sid) || {}, sh = +s.shape_id, ty = types[p.id] || [], eg = eggs[sid] || [], M = learn[p.id] && Object.keys(learn[p.id]).length > 3 ? learn[p.id] : learn[defP.get(sid)?.id] || {};
  const lv = re => Object.keys(M).filter(k => M[k] >= .4 && re.test(k)).length, w = +p.weight, h = +p.height, base = id;
  const x = { M, ty, sh, id: base, w };
  for (const k in L) x[k] = has(k, base);
  x.small = w <= 150 && h <= 8; x.heavy = w >= 1000 || (w >= 800 && h >= 17); x.baby = s.is_baby === '1'; x.legend = s.is_legendary === '1' || s.is_mythical === '1' || eg.includes('none') && +s.capture_rate <= 45 && w > 300;
  x.quad = sh === 8; x.fish = sh === 3; x.snake = sh === 2; x.ball = sh === 1; x.humanoid = sh === 12; x.upright = sh === 6 || sh === 12; x.tent = /tentacool|tentacruel|octillery|grapploct|clobbopus|mareanie|toxapex|frillish|jellicent|inkay|malamar|omanyte|omastar/.test(base); x.legless = [1, 2, 3, 5, 9, 10, 4].includes(sh); 
  x.bug = ty.includes('bug'); x.bugwing = sh === 13 && x.bug && !/scyther|scizor|heracross|pinsir|kleavor|beedrill|vespiquen|combee|yanmega|yanma|ninjask|genesect/.test(base); x.bugwingOnly = x.bugwing && !lv(/\bbite|crunch|fang/); x.wing = sh === 9 || sh === 13 && !x.bug || lv(/^(wing attack|fly|air slash|roost|brave bird|dual wingbeat)$/) > 0 && ty.includes('flying') || /dragonite|salamence|charizard|garchomp|hydreigon|latios|latias|rayquaza|reshiram|zekrom|noivern|dragapult|naganadel|lugia|giratina|flygon|vibrava|altaria|archeops|aerodactyl/.test(base);
  x.bird = sh === 9 && (ty.includes('flying')) && !x.batlike && !x.bug && !/aerodactyl|charizard|golbat|noivern|sigilyph|mantine|gligar|gliscor|drifblim/.test(base) && lv(/peck|gust|wing attack|brave bird|feather|roost|sky attack/) > 0;
  x.plant = ty.includes('grass') || eg.includes('plant'); x.armor = sh === 14 || /squirtle|wartortle|blastoise|shuckle|torkoal|turtonator|carracosta|tirtouga|cloyster|shellder|forretress|pineco|dwebble|crustle|aggron|lairon|aron|steelix|bastiodon|shieldon|avalugg|bergmite|glalie|walrein|armaldo|kabuto|kabutops|omastar|omanyte|stakataka|coalossal|golem|sandslash|clodsire|chesnaught|torterra|grotle|drednaw|terapagos|orthworm|iron-treads|donphan|rhyperior|escavalier|golisopod|cetitan/.test(base);
  x.shellfish = /shellder|cloyster|clamperl|clauncher|clawitzer|krabby|kingler|corphish|crawdaunt|omanyte|omastar|kabuto|kabutops|squirtle|wartortle|blastoise|tirtouga|carracosta|chewtle|drednaw|staryu|starmie|corsola|binacle|barbaracle|shellos|gastrodon|slowbro|dewott|oshawott|samurott|lapras/.test(base);
  x.rock = ty.includes('rock') || /numel|camerupt|slugma|magcargo|torkoal|groudon|heatran|turtonator|coalossal|carkol|rolycoly|magmar|magmortar|entei|gouging/.test(base); x.ground = ty.includes('ground'); x.poison = ty.includes('poison'); x.ghost = ty.includes('ghost'); x.fairy = ty.includes('fairy'); x.darkT = ty.includes('dark'); x.fighter = ty.includes('fighting'); x.dragonish = ty.includes('dragon') || eg.includes('monster') || eg.includes('dragon');
  x.claw = lv(/^(scratch|fury swipes|metal claw|dragon claw|shadow claw|crush claw|hone claws|dire claw)$/) > 0 && !x.fish && !x.ball; x.bite = lv(/^(bite|crunch|\w+ fang|jaw lock|fishious rend|bug bite|leech life)$/) > 0 || x.bigjaw; x.punch = lv(/punch|karate chop|cross chop|hammer arm|arm thrust|vital throw|submission|seismic toss|force palm/) > 1 && !x.quad && !x.fish;
  x.kick = lv(/kick/) > 0 && (x.upright || sh === 7) && !/nido|falinks|torterra/.test(base) || /flamigo|cinderace|blaziken|infernape|mudbray|mudsdale/.test(base) || g0 === 'galarian zapdos'; x.tail = lv(/^(tail whip|iron tail|aqua tail|poison tail|dragon tail|tail slap)$/) > 0; x.horn = lv(/^(horn attack|horn drill|megahorn|smart strike|horn leech)$/) > 0; x.blade = lv(/^(sacred sword|leaf blade|slash|swords dance|x scissor|psycho cut|fury cutter|false swipe|bitter blade|razor shell|secret sword|night slash|air cutter|aqua cutter|solar blade|psyblade)$/) >= 3 || /aegislash|honedge|doublade|bisharp|pawniard|kingambit|scizor|scyther|kleavor|gallade|kartana|zacian|escavalier|samurott|skarmory|ceruledge|corviknight|perrserker|cobalion|kabutops|farfetchd|sirfetchd|iron-valiant|iron-boulder|iron-crown|lurantis|leafeon|zamazenta-|excadrill|tinkaton-/.test(base);
  x.vine = x.plant && lv(/vine whip|power whip|wrap|bind|constrict/) > 0 || /tangela|tangrowth|carnivine|victreebel|weepinbell|bellsprout|snivy|servine|serperior|bulbasaur|ivysaur|venusaur|chikorita|bayleef|meganium|ogerpon|ludicolo-|bramblin|celebi-|tsareena-|rillaboom-/.test(base); if (x.vine) x.nolimb = false;
  x.sing = lv(/^(sing|hyper voice|uproar|round|echoed voice|boomburst|chatter|bug buzz|perish song|clanging scales|disarming voice|screech|supersonic)$/) >= 2; x.guard = lv(/^(protect|iron defense|withdraw|harden|barrier|cotton guard|cosmic power|defense curl|kings shield|spiky shield|reflect|light screen|shelter|bulk up|stockpile)$/) >= 2;
  if (!x.ghost && /gengar|haunter|gastly/.test(base)) x.ghost = true;
  return x;
}
const cards = JSON.parse(fs.readFileSync(D + 'cards.json', 'utf8')), G = new Map();
for (const c of cards) {
  const key = FIT(c.n), k0 = B.TYPE_KEY[c.ty] || 'normal', k = k0 === 'water' && B.isIce(c.n) ? 'ice' : k0;
  const g = G.get(key) || { key, dex: {}, k: {} }; g.dex[c.dex] = (g.dex[c.dex] || 0) + 1; (g.k[k] = g.k[k] || []).push(...[c.at.map(a => (a[0] + ' | ' + a[1]).toLowerCase().replace(/[-]/g, ' '))]); G.set(key, g);
}
const LOOK = B.LOOK, out = [], miss = [];
for (const g of G.values()) {
  const m = /^(alolan|galarian|hisuian|paldean) (.*)$/.exec(g.key), nm = norm(m ? m[2] : g.key), dex = Object.entries(g.dex).sort((a, b) => b[1] - a[1])[0][0];
  const sp = S.get(nm) || species.find(s => s.id === dex); if (!sp) { miss.push(g.key); continue; }
  const p = (m && [...PK.values()].find(q => q.species_id === sp.id && q.identifier.includes('-' + REG[m[1]]))) || defP.get(sp.id), x = traits(sp.id, p, sp.identifier, g.key);
  for (const [k, cs] of Object.entries(g.k)) {
    const v = T[k].map(([id, base, re, fn]) => {
      const look = (LOOK.get(g.key) || LOOK.get(m ? m[2] : '') || LOOK.get(sp.identifier) || []).includes(id);
      if (look) return 9; if (base === NO) return NO;
      const e = fn(x); if (e <= NO / 2) return NO;
      const l = Math.min(2, Object.keys(x.M).reduce((a, n) => a + (re.test(n) ? x.M[n] : 0), 0)), hit = cs.filter(a => a.some(n => re.test(n))).length;
      return base + e + .55 * l + Math.min(2.2, 2.6 * hit / (cs.length + 1.5));
    });
    out.push({ key: g.key, k, v, n: cs.length, x });
  }
}
// Allerwelts-Attacken etwas dämpfen: zählt, was diese Art von den anderen ihres Typs abhebt
for (const k in T) { const R = out.filter(o => o.k === k); T[k].forEach((_, i) => { const ok = R.map(o => o.v[i]).filter(v => v > 0 && v < 9); const mean = ok.reduce((a, b) => a + b, 0) / (ok.length || 1); for (const o of R) if (o.v[i] > NO && o.v[i] < 9) o.v[i] -= .35 * (mean - 3); }); }
for (const o of out) T[o.k].forEach(([id], i) => { // Feinabgleich und von Hand ergänzte Arten (table.js)
  if (o.v[i] <= NO / 2) o.v[i] = NO; else if (o.v[i] < 9) o.v[i] -= ((ADJ[o.k] || {})[id] || 0);
  const p = (PLUS[o.k] || {})[id]; if (p && p[1].split(' ').includes(o.x.id)) o.v[i] = Math.max(o.v[i], (p[0] + .6) / 1.15);
});
const enc = v => v <= NO / 2 ? '-' : String(Math.max(0, Math.min(9, Math.round(v * 1.15 - .6))));
const by = {}; for (const o of out) (by[o.key] = by[o.key] || []).push(o.k + '=' + o.v.map(enc).join(''));
const KEYS = Object.keys(by).sort();
fs.writeFileSync(__dirname + '/../../fit.js', `// Welche Attacken passen zu welchem Pokémon? Erzeugt mit tools/fit/build.js, nicht von Hand ändern.
// Grundlage: Attacken-Lernlisten und Körperformen (PokeAPI) und die Attackennamen auf den echten Karten (TCGdex).
// DATA: Art → je Typ eine Ziffer pro Attacke (0 = passt kaum, 9 = Paradeattacke, - = passt nie), Reihenfolge wie IDS[Typ].
// WORDS: Kommt so ein Wort im Namen der echten Attacke auf der Karte vor, passt die Attacke besonders gut zu genau dieser Karte.
(function (root) {
  const IDS = ${JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, l]) => [k, l.map(a => a[0]).join(' ')])))};
  for (const k in IDS) IDS[k] = IDS[k].split(' ');
  const WORDS = {
${Object.entries(T).map(([k, l]) => '    ' + k + ': [' + l.map(a => a[2] ? String(a[2]) + 'i' : 'null').join(', ') + ']').join(',\n')}
  };
  const DATA = {}; for (const l of \`
${KEYS.map(k => k + '|' + by[k].join(',')).join('\n')}
\`.trim().split('\\n')) { const [n, v] = l.split('|'); DATA[n] = Object.fromEntries(v.split(',').map(x => x.split('='))); }
  const api = { IDS, WORDS, DATA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fit = api;
})(typeof window !== 'undefined' ? window : globalThis);
`);
console.log(KEYS.length, 'Arten', out.length, 'Art×Typ', 'ohne Zuordnung', miss, fs.statSync(__dirname + '/../../fit.js').size, 'Bytes');
