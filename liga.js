// Liga in Cardlocke: nach 8 Orden kommen die Top 4, danach der Champion (nur Daten, Regeln in cardlocke.js)
(function (root) {
  const TCG = 'https://assets.tcgdex.net/';
  // Die möglichen Mitglieder der Top 4 (vom Nutzer bestätigt), je Runde 4 zufällige. card = TCGdex: Sprache/Serie/Set/Nummer (Herbaro, Teresa und Ignaz gibt es dort nur auf Englisch).
  // type = Kartentyp ihrer 5 Pokémon, real = Typ wie in den Spielen, der zuerst drankommt, solange die Sets genug davon haben
  const TOP4 = {
    herbaro: { name: 'Herbaro', title: 'der Käferfreund', fx: 'Seine Pokémon heilen jede Sekunde 5\u00a0% ihrer max. KP.', card: 'en/pl/pl2/88', type: 'Grass', quote: 'Ich habe jeden Käfer im Wald um Rat gefragt. Alle setzen auf mich!', win: 'Du bist über dich hinausgewachsen. So wie meine Raupen!', lose: 'Klein anfangen, groß gewinnen. Merk dir das!' },
    teresa: { name: 'Teresa', title: 'die Erdverbundene', fx: 'Ihre Pokémon erleiden 10\u00a0% weniger Schaden, außer durch Gift und Verbrennung.', card: 'en/pl/pl2/90', type: 'Fighting', real: 'ground', quote: 'Na, du bist ja ein munteres Ding! Zeig mir, was in dir steckt.', win: 'Hach, wie erfrischend! Geh nur weiter, Kindchen.', lose: 'Wer fest auf dem Boden steht, den wirft nichts um.' },
    ignaz: { name: 'Ignaz', title: 'der Hitzkopf', fx: 'Verbrennung kostet jede Sekunde 7\u00a0% der max. KP statt 4\u00a0%.', card: 'en/pl/pl2/91', type: 'Fire', quote: 'Endlich! Ich brenne schon den ganzen Tag auf diesen Kampf!', win: 'Wow, jetzt bin ich ausgebrannt. Was für ein Kampf!', lose: 'Zu heiß für dich? Dabei war das erst die Glut!' },
    lucian: { name: 'Lucian', title: 'der Bücherwurm', fx: 'Psycho-Attacken verlängern die Abklingzeiten der Getroffenen um 0,5 s.', card: 'de/sv/sv06/208', type: 'Psychic', quote: 'Einen Moment, nur noch diese Seite. So. Fangen wir an.', win: 'Dieses Ende stand in keinem meiner Bücher.', lose: 'Ein vorhersehbares Kapitel. Lies es noch einmal.' },
    bruno: { name: 'Bruno', title: 'der Unbeugsame', fx: 'Kampf-Attacken geben 1 s lang einen Temposchub und 20\u00a0% weniger erlittenen Schaden.', card: 'de/swsh/swsh5/158', type: 'Fighting', quote: 'Wir haben unter Wasserfällen trainiert. Uns erschüttert nichts!', win: 'Meine Kraft reicht nicht. Geh weiter, du hast es verdient.', lose: 'Uh-ha! Deine Fäuste sind noch zu weich.' },
    narcisse: { name: 'Narcisse', title: 'der Küchenmeister', fx: 'Wasser-Attacken heilen den Anwender um 15\u00a0% des Schadens.', card: 'de/swsh/swsh6/198', type: 'Water', quote: 'Kochen und Kämpfen sind Kunst. Darf ich servieren?', win: 'Exquisit! Dieser Sieg geht auf Kosten des Hauses.', lose: 'Noch etwas roh. Lass dein Team länger ziehen.' },
    melanie: { name: 'Melanie', title: 'die Dame der Nacht', fx: 'Stark oder schwach ist ihr gleich: Gegen Pokémon mit mehr KP machen ihre Pokémon 50\u00a0% mehr Schaden.', card: 'de/swsh/swsh6/193', type: 'Darkness', quote: 'Stark oder schwach ist mir gleich. Kämpfst du mit deinen Lieblingen?', win: 'Du hast verstanden, worauf es ankommt. Geh weiter.', lose: 'Die Nacht gehört mir. Komm bei Tageslicht wieder.' },
    poppy: { name: 'Poppy', title: 'die kleine Eiserne', fx: 'Projektile prallen zu 50\u00a0% an Metall-Pokémon ab und fliegen zurück.', card: 'de/sv/sv03/227', type: 'Metal', quote: 'Poppy ist schon groß! Und ihre Pokémon sind noch viel größer!', win: 'Uiii, du bist aber stark! Nochmal, nochmal!', lose: 'Gewonnen! Jetzt gibt es ein Nickerchen.' },
    levy: { name: 'Levy', title: 'der Drachenkumpel', fx: 'Drachen-Pokémon müssen ihre Attacken erst laden, machen dafür 25\u00a0% mehr Schaden.', card: 'de/sv/sv08/244', type: 'Dragon', quote: 'Jo! Lass mich nur eben aufessen. So, die Drachen sind auch satt.', win: 'Haha, stark! Darauf teilen wir uns einen Keks.', lose: 'Nicht traurig sein. Iss was, dann versuch es nochmal.' },
    tara: { name: 'Tara', title: 'die Prinzipientreue', fx: 'Von Fee-Attacken Getroffene machen 2 s lang 50\u00a0% weniger Schaden.', card: 'de/sv/sv07/172', type: 'Fairy', quote: 'Süß heißt nicht schwach! Das ist kein bisschen verhandelbar!', win: 'Korrekt gewonnen. Volle Punktzahl für dich!', lose: 'Durchgefallen! Aber Nachprüfungen sind erlaubt.' },
    kahili: { name: 'Kahili', title: 'die Überfliegerin', fx: 'Jede zweite Attacke, gleich die erste, ist ein Abschlag: dreifacher Schaden, und Getroffene fliegen weg.', card: 'de/sm/sm8/210', type: 'Colorless', real: 'flying', quote: 'Der Wind steht gut. Ein Schlag, und du fliegst raus!', win: 'Volltreffer von dir. Sauber eingelocht!', lose: 'Weit über dem Platzrekord. Üb deinen Schwung.' },
    antonia: { name: 'Antonia', title: 'die Geisterfreundin', fx: 'Attacken lassen Getroffene zu 17,5\u00a0% für 1,5 s schweben.', card: 'de/swsh/swsh5/161', type: 'Psychic', real: 'ghost', quote: 'Huhu! Siehst du die Geister? Sie tanzen schon um dich herum!', win: 'Die Geister mögen dich. Sie lassen dich durch!', lose: 'Hihi, da hat dich wohl jemand am Fuß festgehalten.' },
    // Willi, Frida und Kamilla, Wunsch von Jan, 31.12.2026
    willi: { name: 'Willi', title: 'der Maskenmagier', fx: 'Alle 8\u00a0s teleportieren sich seine Pokémon aus der Gefahr, sobald ein Gegner nah ist oder sie getroffen werden.', card: 'de/sm/sm12/208', type: 'Psychic', quote: 'Meine Damen und Herren! Jetzt sehen Sie mich, und jetzt … nicht mehr!', win: 'Bravo! Du hast hinter die Maske geschaut.', lose: 'Simsalabim, und schon ist dein Sieg verschwunden!' },
    frida: { name: 'Frida', title: 'die Eisprinzessin', fx: 'Treffer ihrer Pokémon verlangsamen 2\u00a0s lang. Jeder dritte Treffer friert stattdessen 1\u00a0s ein.', card: 'de/swsh/swsh12/189', type: 'Water', real: 'ice', quote: 'Style, Kampfgeist, Eis! Alles davon wirst du gleich spüren!', win: 'Wow, du bist richtig stark! Mir ist ganz heiß geworden!', lose: 'Ha! Voller Einsatz lohnt sich immer!' },
    kamilla: { name: 'Kamilla', title: 'das glänzende Starmodel', fx: 'Eins ihrer Pokémon steht im Rampenlicht und macht 40\u00a0% mehr Schaden. Alle 6\u00a0s wechselt das Licht.', card: 'de/swsh/swsh8/260', type: 'Lightning', quote: 'Bereit für den großen Auftritt? Ich werde dich blenden!', win: 'Heute hast du mehr geglänzt als ich.', lose: 'Das Licht gehört eben mir.' }
  };
  // Zeile: id|Serie|Name|englisch|Typ|KP|Schaden|Attacke|englisch (leer = gleich)|Rückzug|Schwäche|Seltenheit|Phase|entwickelt aus
  const karten = t => t.trim().split('\n').map(z => {
    const [id, serie, name, en, type, hp, dmg, atk, atkEn, retreat, weak, rarEn, stage, evolveFrom] = z.split('|'), i = id.lastIndexOf('-');
    return { id, name, en, img: TCG + 'de/' + serie + '/' + id.slice(0, i) + '/' + id.slice(i + 1) + '/low.webp', type, hp: +hp, dmg: +dmg, atk, atkEn: atkEn || atk, retreat: +retreat, weak: weak ? weak.split(',') : [], resist: [], rarEn, stage, evolveFrom,
      stars: /special illustration/i.test(rarEn) ? 2 : /illustration/i.test(rarEn) ? 1 : 0, ex: /(^|[\s-])ex$|(^|[\s-])EX(\s|$)/.test(en) };
  });
  // Alle Knakrack-Karten (Stand Dezember 2026, ohne Tag-Teams): Cynthias Knakrack ist jedes Mal eine zufällige davon, egal welche Sets gewählt sind
  const KNAKRACK = karten(`
bw6-90|bw|Knakrack|Garchomp|Dragon|140|100|Drachenklinge|Dragonblade|1|Dragon|Rare|Stage2|Gabite
bw6-91|bw|Knakrack|Garchomp|Dragon|140|80|Sandgrab|Sand Tomb|0|Dragon|Rare|Stage2|Gabite
bw11-96|bw|Knakrack|Garchomp|Dragon|140|100|Dragonblade||1|Dragon|Rare|Stage2|Gabite
bw9-120|bw|Knakrack|Garchomp|Dragon|140|100|Drachenklinge|Dragonblade|1|Dragon|Secret Rare|Stage2|Gabite
dpp-DP46|dp|Knakrack C|Garchomp C|Colorless|110|0|Drachenstoß|Dragon Rush|1|Colorless|Common|LEVEL-UP|
dp5-97|dp|Knakrack|Garchomp|Colorless|140|0|Wiederherstellen|Restore|1|Colorless|Rare Holo LV.X|LEVEL-UP|
dp2-9|dp|Knakrack|Garchomp|Colorless|130|70|Drachenzahn|Dragon Fang|1|Colorless|Rare Holo|Stage2|Gabite
me02.5-111|me|Cynthias Knakrack-ex|Cynthia's Garchomp ex|Fighting|330|260|Drachensprenger|Draconic Buster|0|Grass|Double rare|Stage2|Cynthia's Gabite
pop9-1|pop|Knakrack|Garchomp|Colorless|130|100|Düsenschwert|Jet Sword|0|Colorless|Rare|Stage2|Gabite
pl3-145|pl|Knakrack C|Garchomp C LV.X|Colorless|110|0|Drachenstoß|Dragon Rush|0|Colorless|Rare Holo LV.X|LEVEL-UP|
pl3-5|pl|Knakrack|Garchomp|Colorless|130|120|Turboaufprall|Speed Impact|0|Colorless|Holo Rare|Stage2|Gabite
pl3-60|pl|Knakrack C|Garchomp C|Colorless|80|50|Erdbeben|Earthquake|1|Colorless|Uncommon|Basic|
sv10-104|sv|Cynthias Knakrack-ex|Cynthia's Garchomp ex|Fighting|330|260|Drachensprenger|Draconic Buster|0|Grass|Double rare|Stage2|Cynthia's Gabite
sv10-215|sv|Cynthias Knakrack-ex|Cynthia's Garchomp ex|Fighting|330|260|Drachensprenger|Draconic Buster|0|Grass|Ultra Rare|Stage2|Cynthia's Gabite
sv10-232|sv|Cynthias Knakrack-ex|Cynthia's Garchomp ex|Fighting|330|260|Drachensprenger|Draconic Buster|0|Grass|Special illustration rare|Stage2|Cynthia's Gabite
sv10-241|sv|Cynthias Knakrack-ex|Cynthia's Garchomp ex|Fighting|330|260|Drachensprenger|Draconic Buster|0|Grass|Hyper rare|Stage2|Cynthia's Gabite
sv04-038|sv|Knakrack-ex|Garchomp ex|Water|320|160|Hydrolandung|Hydro Lander|0|Lightning|Double rare|Stage2|Gabite
sv04-219|sv|Knakrack-ex|Garchomp ex|Water|320|160|Hydrolandung|Hydro Lander|0|Lightning|Ultra Rare|Stage2|Gabite
sv04-245|sv|Knakrack-ex|Garchomp ex|Water|320|160|Hydrolandung|Hydro Lander|0|Lightning|Special illustration rare|Stage2|Gabite
sv04-260|sv|Knakrack-ex|Garchomp ex|Water|320|160|Hydrolandung|Hydro Lander|0|Lightning|Hyper rare|Stage2|Gabite
svp-204|sv|Cynthias Knakrack-ex|Cynthia's Garchomp ex|Fighting|330|260|Drachensprenger|Draconic Buster|0|Grass|Promo|Stage2|Cynthia's Gabite
sm6-62|sm|Knakrack|Garchomp|Fighting|150|100|Königsklingen|Royal Blades|0|Grass|Rare|Stage2|Gabite
sma-SV40|sm|Knakrack|Garchomp|Dragon|150|100|Königsklingen|Royal Blades|1|Fairy|Shiny rare|Stage2|Gabite
sm5-99|sm|Knakrack|Garchomp|Dragon|150|100|Königsklingen|Royal Blades|0|Fairy|Rare|Stage2|Gabite
sm11-114|sm|Knakrack|Garchomp|Fighting|150|80|Überschnitt|Over Slice|0|Grass|Rare|Stage2|Gabite
swsh10-117|swsh|Knakrack V|Garchomp V|Dragon|200|120|Drachenklaue|Dragon Claw|0||Holo Rare V|Basic|
swsh10-178|swsh|Knakrack V|Garchomp V|Dragon|200|120|Drachenklaue|Dragon Claw|0||Ultra Rare|Basic|
swsh10tg-TG23|swsh|Knakrack V|Garchomp V|Dragon|200|120|Drachenklaue|Dragon Claw|0||Ultra Rare|Basic|
swsh9-109|swsh|Knakrack|Garchomp|Dragon|160|160|Drachenklinge|Dragonblade|1||Holo Rare|Stage2|Gabite
cel25cc-CC018|swsh|Garchomp C LV.X|Garchomp C LV.X|Colorless|110|0|Dragon Rush||0|Colorless|Classic Collection|LEVEL-UP|
xy9-70|xy|Knakrack|Garchomp|Fighting|130|80|Abbeißen|Bite Off|0|Grass|Rare|Stage2|Gabite
xyp-XY09|xy|Knakrack|Garchomp EX|Dragon|170|120|Power Blast||2|Fairy|Promo||
xyp-XY167|xy|Knakrack|Garchomp-EX|Dragon|180|100|Hyper Beam||2|Fairy|Promo||
xyp-XY168|xy|Knakrack|M Garchomp-EX|Dragon|210|180|Crimson Edge||1|Fairy|Promo|MEGA|Garchomp-EX`);
  // Alle Glurak-Karten (Stand Dezember 2026, ohne Tag-Teams) für Delion
  const GLURAK = karten(`
base1-4|base|Glurak|Charizard|Fire|120|100|Feuerwirbel|Fire Spin|3|Water|Rare|Stage2|Charmeleon
base4-4|base|Charizard|Charizard|Fire|120|100|Fire Spin||3|Water|Rare|Stage2|Charmeleon
base5-21|base|Dunkles Glurak|Dark Charizard|Fire|80|50|Dauerfeuerball|Continuous Fireball|3|Water|Rare|Stage2|Charmeleon
base5-4|base|Dunkles Glurak|Dark Charizard|Fire|80|50|Dauerfeuerball|Continuous Fireball|3|Water|Rare|Stage2|Charmeleon
bw7-20|bw|Glurak|Charizard|Fire|160|150|Versengendes Feuer|Scorching Fire|3|Water|Rare|Stage2|Charmeleon
bw11-19|bw|Glurak|Charizard|Fire|160|150|Scorching Fire||3|Water|Rare|Stage2|Charmeleon
bw8-136|bw|Glurak|Charizard|Fire|160|150|Versengendes Feuer|Scorching Fire|3|Water|Secret Rare|Stage2|Charmeleon
dpp-DP45|dp|Glurak G|Charizard G|Fire|120|150|Bösartiges Feuer|Malevolent Fire|3|Water|Common|LEVEL-UP|
dp3-3|dp|Glurak|Charizard|Fire|130|120|Lohekanonade|Blast Burn|3|Water|Rare Holo|Stage2|Charmeleon
dp7-103|dp|Glurak|Charizard|Fire|120|100|Feuerwirbel|Fire Spin|3|Water|Rare|Stage2|Charmeleon
ecard1-39|ecard|Glurak|Charizard|Fire|100|60|Flammenwurf|Flamethrower|2|Water|Rare|Stage2|Charmeleon
ecard1-40|ecard|Glurak|Charizard|Fire|120|120|Sengender Wirbelwind|Scorching Whirlwind|3|Water|Rare|Stage2|Charmeleon
ecard1-6|ecard|Glurak|Charizard|Fire|120|120|Sengender Wirbelwind|Scorching Whirlwind|3|Water|Holo Rare|Stage2|Charmeleon
ecard3-146|ecard|Glurak|Charizard|Colorless|110|50|Drachenschwanz|Dragon Tail|4|Water|Rare|Stage2|Charmeleon
ex14-4|ex|Glurak δ|Charizard δ|Lightning|120|120|Metallbrand|Metal Burn|2|Water|Rare|Stage2|Charmeleon
ex3-100|ex|Glurak|Charizard|Fire|120|60|Flammensäule|Flame Pillar|2|Water|Rare|Stage2|Charmeleon
ex15-100|ex|Glurak ☆ δ|Charizard ☆ δ|Darkness|90|150|Dunkler Wirbel|Dark Swirl|3|Water|Rare|Basic|
ex6-105|ex|Glurak-ex|Charizard ex|Fire|160|200|Burn Down||2|Water,Lightning|Rare||Charmeleon
ex16-6|ex|Glurak|Charizard|Fire|120|50|Flammendes Inferno|Bursting Inferno|2|Water|Rare|Stage2|Charmeleon
gym2-2|gym|Blaine's Charizard|Blaine's Charizard|Fire|100|20|Roaring Flames||3|Water|Holo Rare|Stage2|Charmeleon
lc-3|lc|Charizard|Charizard|Fire|120|100|Fire Spin||3|Water|Holo Rare|Stage2|Charmeleon
2024sv-1|mc|Glurak|Charizard|Fire|170|100|Königsflamme|Royal Blaze|3|Water|None|Stage2|Charmeleon
30th-c-001|me|Glurak|Charizard|Fire|120|100|Feuerwirbel|Fire Spin|3|Water|None|Stage2|
me02.5-022|me|Mega-Glurak Y-ex|Mega Charizard Y ex|Fire|360|0|Explosion Y||1|Water|Double rare|MEGA|Charmeleon
me02.5-294|me|Mega-Glurak Y-ex|Mega Charizard Y ex|Fire|360|0|Explosion Y||1|Water|Mega Hyper Rare|MEGA|Charmeleon
mep-023|me|Mega-Glurak X-ex|Mega Charizard X ex|Fire|360|90|Inferno X||2|Water|Promo|Stage2|Charmeleon
mep-029|me|Mega-Glurak X-ex|Mega Charizard X ex|Fire|360|90|Inferno X||2|Water|Promo|Stage2|Charmeleon
mep-030|me|Mega-Glurak Y-ex|Mega Charizard Y ex|Fire|360|0|Explosion Y||1|Water|Promo|Stage2|Charmeleon
me02-013|me|Mega-Glurak X-ex|Mega Charizard X ex|Fire|360|90|Inferno X||2|Water|Double rare|Stage2|Charmeleon
me02-109|me|Mega-Glurak X-ex|Mega Charizard X ex|Fire|360|90|Inferno X||2|Water|Ultra Rare|Stage2|Charmeleon
me02-125|me|Mega-Glurak X-ex|Mega Charizard X ex|Fire|360|90|Inferno X||2|Water|Special illustration rare|Stage2|Charmeleon
me02-130|me|Mega-Glurak X-ex|Mega Charizard X ex|Fire|360|90|Inferno X||2|Water|Mega Hyper Rare|Stage2|Charmeleon
neo4-107|neo|Schimmerndes Glurak|Shining Charizard|Fire|100|100|Heiße weiße Flamme|White-Hot Flame|3|Water|Rare|Basic|
pl4-1|pl|Glurak|Charizard|Fire|140|80|Brennender Schweif|Burning Tail|3|Water|Holo Rare|Stage2|Charmeleon
pl3-143|pl|Glurak G|Charizard G LV.X|Fire|120|150|Bösartiges Feuer|Malevolent Fire|3|Water|Rare Holo LV.X|LEVEL-UP|
pl3-20|pl|Glurak G|Charizard G|Fire|100|50|Hitzestoß|Heat Blast|3|Water|Rare|Basic|
sv03.5-006|sv|Glurak-ex|Charizard ex|Fire|330|330|Explosiver Wirbel|Explosive Vortex|2|Water|Double rare|Stage2|Charmeleon
sv03.5-183|sv|Glurak-ex|Charizard ex|Fire|330|330|Explosiver Wirbel|Explosive Vortex|2|Water|Ultra Rare|Stage2|Charmeleon
sv03.5-199|sv|Glurak-ex|Charizard ex|Fire|330|330|Explosiver Wirbel|Explosive Vortex|2|Water|Special illustration rare|Stage2|Charmeleon
sv03-125|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Double rare|Stage2|Charmeleon
sv03-215|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Ultra Rare|Stage2|Charmeleon
sv03-223|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Special illustration rare|Stage2|Charmeleon
sv03-228|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Hyper rare|Stage2|Charmeleon
sv04.5-054|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Double rare|Stage2|Charmeleon
sv04.5-234|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Special illustration rare|Stage2|Charmeleon
svp-056|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Promo|Stage2|Charmeleon
svp-074|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Promo|Stage2|Charmeleon
svp-161|sv|Glurak-ex|Charizard ex|Fire|330|330|Explosiver Wirbel|Explosive Vortex|2|Water|Promo|Stage2|Charmeleon
svp-196|sv|Glurak-ex|Charizard ex|Darkness|330|180|Brennende Finsternis|Burning Darkness|2|Grass|Promo|Stage2|Charmeleon
sm3-150|sm|Glurak GX|Charizard GX|Fire|250|300|Feuerroter Sturm|Crimson Storm|2|Water|Secret Rare||
sm3-20|sm|Glurak GX|Charizard GX|Fire|250|300|Feuerroter Sturm|Crimson Storm|2|Water|Ultra Rare||Charmeleon
det1-5|sm|Glurak|Charizard|Fire|180|180|Wilder Tackle|Wild Tackle|3|Water|Ultra Rare|Stage2|Charmeleon
sm7.5-3|sm|Glurak|Charizard|Fire|160|130|Feuerstoß|Fiery Blast|2|Water|Rare|Stage2|Charmeleon
sm115-9|sm|Glurak-GX|Charizard GX|Fire|250|300|Flammenblitz-GX|Flare Blitz GX|3|Water|Ultra Rare||Charmeleon
sma-SV49|sm|Glurak-GX|Charizard-GX|Fire|250|300|Feuerroter Sturm|Crimson Storm|2|Water|Shiny rare||Charmeleon
smp-SM158|sm|Glurak|Charizard|Fire|150|30|Dauerbrandball|Continuous Blaze Ball|2|Water|Promo|Stage2|Charmeleon
smp-SM195|sm|Glurak GX|Charizard GX|Fire|250|250|Furchtbare Flammen-GX|Dreadful Flames GX|4|Water|Promo||Charmeleon
smp-SM211|sm|Glurak GX|Charizard GX|Fire|250|300|Flammenblitz-GX|Flare Blitz GX|3|Water|Promo|Stage2|Charmeleon
smp-SM226|sm|Glurak|Charizard|Fire|150|30|Dauerbrandball|Continuous Blaze Ball|2|Water|Promo||
smp-SM60|sm|Glurak GX|Charizard GX|Fire|250|300|Feuerroter Sturm|Crimson Storm|2|Water|Promo||Charmeleon
sm9-14|sm|Glurak|Charizard|Fire|150|30|Dauerbrandball|Continuous Blaze Ball|2|Water|Rare|Stage2|Charmeleon
swsh9-017|swsh|Glurak V|Charizard V|Fire|220|180|Hitzestoß|Heat Blast|2|Water|Holo Rare V|Basic|
swsh9-018|swsh|Glurak VSTAR|Charizard VSTAR|Fire|280|320|Sternengroßbrand|Star Blaze|2|Water|Holo Rare VSTAR|VSTAR|Charizard V
swsh9-153|swsh|Glurak V|Charizard V|Fire|220|180|Hitzestoß|Heat Blast|2|Water|Ultra Rare|Basic|
swsh9-154|swsh|Glurak V|Charizard V|Fire|220|180|Hitzestoß|Heat Blast|2|Water|Ultra Rare|Basic|
swsh9-174|swsh|Glurak VSTAR|Charizard VSTAR|Fire|280|320|Sternengroßbrand|Star Blaze|2|Water|Secret Rare|VSTAR|Charizard V
cel25cc-CC002|swsh|Charizard|Charizard|Fire|120|100|Fire Spin||3|Water|Classic Collection|Stage2|
swsh3.5-74|swsh|Glurak VMAX|Charizard VMAX|Fire|330|300|Giga-Feuerflug|G-Max Wildfire|3|Water|Secret Rare|VMAX|Charizard V
swsh3.5-79|swsh|Glurak V|Charizard V|Fire|220|220|Feuerwirbel|Fire Spin|3|Water|Secret Rare|Basic|
swsh12.5-018|swsh|Glurak V|Charizard V|Fire|220|180|Hitzestoß|Heat Blast|2|Water|Holo Rare V|Basic|
swsh12.5-019|swsh|Glurak VSTAR|Charizard VSTAR|Fire|280|320|Sternengroßbrand|Star Blaze|2|Water|Holo Rare VSTAR|VSTAR|Charizard V
swsh12.5-020|swsh|Strahlendes Glurak|Radiant Charizard|Fire|160|250|Brandbombe|Combustion Blast|3|Water|Radiant Rare|Basic|
swsh3-19|swsh|Glurak V|Charizard V|Fire|220|220|Feuerwirbel|Fire Spin|3|Water|Holo Rare V|Basic|
swsh3-20|swsh|Glurak VMAX|Charizard VMAX|Fire|330|300|Giga-Feuerflug|G-Max Wildfire|3|Water|Holo Rare VMAX|VMAX|Charizard V
swsh11tg-TG03|swsh|Glurak|Charizard|Fire|170|100|Königsflamme|Royal Blaze|3|Water|Rare|Stage2|Charmeleon
swsh10.5-010|swsh|Glurak|Charizard|Fire|170|170|Flammenblitz|Flare Blitz|3|Water|Holo Rare|Stage2|Charmeleon
swsh10.5-011|swsh|Strahlendes Glurak|Radiant Charizard|Fire|160|250|Brandbombe|Combustion Blast|3|Water|Radiant Rare|Basic|
swshp-SWSH050|swsh|Glurak V|Charizard V|Fire|220|220|Feuerwirbel|Fire Spin|3|Water|Promo|Basic|
swshp-SWSH066|swsh|Glurak|Charizard|Fire|170|100|Königsflamme|Royal Blaze|3|Water|Promo|Stage2|Charmeleon
swshp-SWSH075|swsh|Special Delivery Charizard|Special Delivery Charizard|Fire|160|160|Flamethrower||3|Water|Promo|Stage2|Charmeleon
swshp-SWSH133|swsh|Siegfrieds Glurak V|Lance's Charizard V|Fire|220|200|Flammenwurf|Flamethrower|3|Water|Promo|Basic|
swshp-SWSH260|swsh|Glurak V|Charizard V|Fire|220|180|Hitzestoß|Heat Blast|2|Water|Promo|Basic|
swshp-SWSH261|swsh|Glurak VMAX|Charizard VMAX|Fire|330|300|Giga-Feuerflug|G-Max Wildfire|3|Water|Promo|VMAX|Charizard V
swshp-SWSH262|swsh|Glurak VSTAR|Charizard VSTAR|Fire|280|320|Sternengroßbrand|Star Blaze|2|Water|Promo|VSTAR|Charizard V
swsh4.5sv-SV107|swsh|Glurak VMAX|Charizard VMAX|Fire|330|300|Giga-Feuerflug|G-Max Wildfire|3|Water|Shiny rare VMAX|VMAX|Charizard V
swsh4-25|swsh|Glurak|Charizard|Fire|170|100|Königsflamme|Royal Blaze|3|Water|Rare|Stage2|Charmeleon
xy12-101|xy|M-Glurak EX|M Charizard EX|Fire|220|300|Feuerroter Sturzflug|Crimson Dive|1|Water|Ultra Rare|MEGA|Charizard-EX
xy12-11|xy|Glurak|Charizard|Fire|150|200|Feuerwirbel|Fire Spin|3|Water|Rare|Stage2|Charmeleon
xy12-12|xy|Glurak EX|Charizard EX|Fire|180|150|Brandbombe|Combustion Blast|2|Water|Ultra Rare|Basic|
xy12-13|xy|M-Glurak EX|M Charizard EX|Fire|220|300|Feuerroter Sturzflug|Crimson Dive|1|Water|Ultra Rare|MEGA|Charizard-EX
xy2-100|xy|Glurak EX|Charizard EX|Fire|180|120|Feuersturm|Fire Blast|2|Water|Ultra Rare|Basic|
xy2-107|xy|M-Glurak EX|M Charizard EX|Fire|220|300|Feuerroter Sturzflug|Crimson Dive|1|Water|Secret Rare|MEGA|Charizard-EX
xy2-108|xy|M-Glurak EX|M Charizard EX|Dragon|230|300|Wilder Flächenbrand|Wild Blaze|3|Fairy|Secret Rare|MEGA|Charizard-EX
xy2-11|xy|Glurak EX|Charizard EX|Fire|180|120|Feuersturm|Fire Blast|2|Water|Ultra Rare|Basic|
xy2-12|xy|Glurak EX|Charizard EX|Fire|180|150|Brandbombe|Combustion Blast|2|Water|Ultra Rare|Basic|
xy2-13|xy|M-Glurak EX|M Charizard EX|Fire|220|300|Feuerroter Sturzflug|Crimson Dive|1|Water|Ultra Rare|MEGA|Charizard-EX
xy2-69|xy|M-Glurak EX|M Charizard EX|Dragon|230|300|Wilder Flächenbrand|Wild Blaze|3|Fairy|Ultra Rare|MEGA|Charizard-EX
g1-11|xy|Glurak-EX|Charizard EX|Fire|180|80|Heißer Hauch|Burning Breath|2|Water|Ultra Rare||
g1-12|xy|M-Glurak-EX|M Charizard EX|Fire|220|100|Feuertaifun|Heat Typhoon|3|Water|Ultra Rare|MEGA|Charizard-EX
g1-RC5|xy|Glurak|Charizard|Fire|160|130|Brandbombe|Combustion Blast|3|Water|Uncommon|Stage2|Charmeleon
xyp-XY121|xy|Glurak-EX|Charizard EX|Fire|180|0|Stoke||2|Water|Promo||
xyp-XY17|xy|Glurak-EX|Charizard EX|Fire|180|120|Brave Fire||3|Water|Promo||
xyp-XY29|xy|Glurak-EX|Charizard EX|Fire|180|120|Fire Blast||2|Water|Promo||`);
  // Alle Metagross-Karten mit Bild (Stand Dezember 2026, ohne Tag-Teams) für Troy
  const METAGROSS = karten(`
bw9-52|bw|Metagross|Metagross|Psychic|140|60|Gedankenverbiegung|Mind Bend|2|Psychic|Rare|Stage2|Metang
bwp-BW75|bw|Metagross|Metagross|Psychic|140|60|Mind Bend||2|Psychic|Rare|Stage2|Metang
dp6-10|dp|Metagross|Metagross|Metal|120|50|Extra Kometenhieb|Extra Comet Punch|3|Fire|Rare Holo|Stage2|Metang
ex11-11|ex|Metagross δ|Metagross δ|Lightning|100|30|Falten und Frittieren|Crush and Burn|3|Fire|Rare|Stage2|Metang
ex11-113|ex|Metagross ★|Metagross Star|Metal|70|50|Hyper Beam||3|Fire|Rare|Basic|
ex16-95|ex|Metagross-ex|Metagross ex|Metal|150|70|Scanner-Schuss|Scanblast|4|Fire|Rare||Metang
ex5-11|ex|Metagross|Metagross|Psychic|100|30|Squared Attack||2|Fire|Holo Rare|Stage2|Metang
ex5-95|ex|Metagross ex|Metagross ex|Metal|150|50|Extra Comet Punch||4|Fighting,Fire|Rare|Stage2|Metang
ex8-11|ex|Metagross|Metagross|Psychic|100|70|Link Blast||2|Psychic|Rare|Stage2|Metang
hgss2-4|hgss|Metagross|Metagross|Psychic|130|60|Pulsierender Schuss|Pulse Blast|4|Psychic|Holo Rare|Stage2|Metang
hgss3-18|hgss|Metagross|Metagross|Metal|130|70|Stärke|Strength|4|Fire|Rare|Stage2|Metang
me02.5-289|me|Troys Metagross-ex|Steven's Metagross ex|Metal|340|200|Metallstampfer|Metal Stomp|3|Fire|Special illustration rare|Stage2|Steven's Metang
me04-061|me|Metagross|Metagross|Metal|180|150|Metallhammer|Metallic Hammer|3|Fire|Uncommon|Stage2|Metang
pl3-7|pl|Metagross|Metagross|Metal|130|60|Geo-Aufprall|Geo Impact|3|Fire|Holo Rare|Stage2|Metang
pop1-2|pop|Metagross|Metagross|Metal|100|50|Hyperstrahl|Hyper Beam|3|Fire|Rare|Stage2|Metang
sm2-139|sm|Metagross GX|Metagross GX|Metal|250|150|Gigahammer|Giga Hammer|3|Fire|Ultra Rare||Metang
sm2-157|sm|Metagross GX|Metagross GX|Metal|250|150|Gigahammer|Giga Hammer|3|Fire|Secret Rare||Metang
sm2-85|sm|Metagross GX|Metagross GX|Metal|250|150|Gigahammer|Giga Hammer|3|Fire|Ultra Rare||Metang
sm7-95|sm|Metagross|Metagross|Metal|170|60|Sternenhieb|Meteor Mash|4|Fire|Rare|Stage2|Metang
sv05-115|sv|Metagross|Metagross|Metal|180|200|Schimmernde Entladung|Luster Blast|3|Fire|Uncommon|Stage2|Metang
sv05-178|sv|Metagross|Metagross|Metal|180|200|Schimmernde Entladung|Luster Blast|3|Fire|Illustration rare|Stage2|Metang
sv09-063|sv|Metagross|Metagross|Psychic|170|130|Verbundene Strahlen|Conjoined Beams|3|Darkness|Rare|Stage2|Metang
sv10-145|sv|Troys Metagross-ex|Steven's Metagross ex|Metal|340|200|Metallstampfer|Metal Stomp|3|Fire|Double rare|Stage2|Steven's Metang
swsh12-119|swsh|Metagross|Metagross|Metal|170|100|Sternenhieb|Meteor Mash|3|Fire|Holo Rare|Stage2|Metang
swsh4-118|swsh|Metagross|Metagross|Metal|170|100|Beinbeben|Leg Quake|3|Fire|Rare|Stage2|Metang
swsh6-112|swsh|Metagross V|Metagross V|Metal|220|60|Synchronhammer|Synchro Hammer|3|Fire|Holo Rare V|Basic|
swsh6-113|swsh|Metagross VMAX|Metagross VMAX|Metal|330|100|Dyna-Ansturm|Max Rush|3|Fire|Holo Rare VMAX|VMAX|Metagross V
swsh6-181|swsh|Metagross V|Metagross V|Metal|220|60|Synchronhammer|Synchro Hammer|3|Fire|Ultra Rare|Basic|
swsh6-208|swsh|Metagross VMAX|Metagross VMAX|Metal|330|100|Dyna-Ansturm|Max Rush|3|Fire|Secret Rare|VMAX|Metagross V
xy7-49|xy|Metagross|Metagross|Metal|150|80|Eherne Kanone|Iron Cannon|4|Fire|Rare|Stage2|Metang
xy7-50|xy|Metagross|Metagross|Metal|150|80|Schutzdruck|Guard Press|4|Fire|Rare|Stage2|Metang
xyp-XY34|xy|Metagross|Metagross EX|Metal|180|50|Squared Attack|Squared Attack|4|Fire|Promo||
xyp-XY35|xy|Metagross|M Metagross EX|Metal|220|130|Gatling Slug|Gatling Slug|4|Fire|Promo|MEGA|Metagross-EX`);
  // Alle Milotic-Karten mit Bild (Stand Dezember 2026, ohne Cynthias Milotic, nur Wasser) für Wassili
  const MILOTIC = karten(`
bw6-28|bw|Milotic|Milotic|Water|110|60|Aquawelle|Water Pulse|1|Lightning|Rare|Stage1|Feebas
dp4-25|dp|Milotic|Milotic|Water|90|50|Windhose|Twister|2|Lightning|Rare|Stage1|Feebas
ex5-12|ex|Milotic|Milotic|Water|100|80|Distorted Wave||2|Lightning|Holo Rare|Stage1|Feebas
ex9-8|ex|Milotic|Milotic|Water|90|50|Super Hypno Welle|Super Hypno Wave|2|Lightning|Rare|Stage1|Feebas
ex9-96|ex|Milotic-ex|Milotic ex|Water|130|70|Reflect Energy||2|Lightning|Rare||Feebas
pl3-35|pl|Milotic C|Milotic C|Water|90|30|Wickel|Wrap|1|Lightning|Rare|Basic|
pl3-70|pl|Milotic|Milotic|Water|90|90|Schuppenschlag|Scale Blow|1|Lightning|Uncommon|Stage1|Feebas
pl3-SH7|pl|Milotic|Milotic|Water|80|80|Schwindende Welle|Dwindling Wave|1|Lightning|Rare|Stage1|Feebas
sm4-27|sm|Milotic|Milotic|Water|120|80|Meeressturm|Ocean Cyclone|2|Grass|Rare|Stage1|Feebas
sv04-036|sv|Milotic|Milotic|Water|120|60|Hypnospritzer|Hypno Splash|2|Lightning|Rare|Stage1|Feebas
sv06-050|sv|Milotic|Milotic|Water|120|100|Hydroplatscher|Hydro Splash|1|Lightning|Uncommon|Stage1|Feebas
sv08-042|sv|Milotic-ex|Milotic ex|Water|270|160|Hypnospritzer|Hypno Splash|2|Lightning|Double rare|Stage1|Feebas
sv08-217|sv|Milotic-ex|Milotic ex|Water|270|160|Hypnospritzer|Hypno Splash|2|Lightning|Ultra Rare|Stage1|Feebas
sv08-237|sv|Milotic-ex|Milotic ex|Water|270|160|Hypnospritzer|Hypno Splash|2|Lightning|Special illustration rare|Stage1|Feebas
swsh12-040|swsh|Milotic|Milotic|Water|130|60|Sanfte Woge|Mellow Wave|2|Lightning|Rare|Stage1|Feebas
swsh2-179|swsh|Milotic V|Milotic V|Water|210|150|Hypnospritzer|Hypno Splash|2|Lightning|Ultra Rare|Basic|
swsh2-43|swsh|Milotic V|Milotic V|Water|210|150|Hypnospritzer|Hypno Splash|2|Lightning|Holo Rare V|Basic|
swsh3-39|swsh|Milotic|Milotic|Water|120|80|Surfer|Surf|2|Lightning|Holo Rare|Stage1|Feebas
swsh7-38|swsh|Milotic|Milotic|Water|120|70|Doppelstoß|Double Smash|2|Lightning|Rare|Stage1|Feebas
xy2-23|xy|Milotic|Milotic|Water|100|60|Kaskade|Waterfall|2|Grass|Rare|Stage1|Feebas
xy5-44|xy|Milotic|Milotic|Water|110|60|Aquastrudel|Aqua Swirl|2|Grass|Rare|Stage1|Feebas`);
  // Alle Guardevoir-Karten mit Bild und mindestens 30 Schaden (Stand Dezember 2026, ohne Tag-Teams) für Diantha
  const GUARDEVOIR = karten(`
bw11-RC10|bw|Gardevoir|Gardevoir|Psychic|120|40|Psybeam||1|Psychic|Uncommon|Stage2|Kirlia
bw4-57|bw|Guardevoir|Gardevoir|Psychic|110|60|Verstandesschock|Mind Shock|2|Psychic|Rare|Stage2|Kirlia
bw5-109|bw|Guardevoir|Gardevoir|Psychic|110|60|Verstandesschock|Mind Shock|2|Psychic|Secret Rare|Stage2|Kirlia
dp3-7|dp|Guardevoir|Gardevoir|Psychic|110|60|Psycho-Schloss|Psychic Lock|2|Psychic|Rare Holo|Stage2|Kirlia
ex15-93|ex|Guardevoir-ex δ|Gardevoir ex δ|Fire|150|80|Flammender Ball|Flame Ball|2|Psychic|Rare|Stage2|Kirlia
ex9-4|ex|Guardevoir|Gardevoir|Psychic|100|60|Mind Shock||2|Psychic|Rare|Stage2|Kirlia
g1-RC30|xy|Guardevoir-EX|Gardevoir EX|Fairy|170|100|Schimmernder Wind|Shining Wind|2|Metal|Ultra Rare||
g1-RC31|xy|M-Guardevoir-EX|M Gardevoir EX|Fairy|210|30|Glänzender Pfeil|Brilliant Arrow|2|Metal|Ultra Rare|MEGA|Gardevoir-EX
me01-060|me|Mega-Guardevoir-ex|Mega Gardevoir ex|Psychic|360|50|Mega-Symphonia|Mega Symphonia|2|Darkness|Double rare|Stage2|Kirlia
me01-159|me|Mega-Guardevoir-ex|Mega Gardevoir ex|Psychic|360|50|Mega-Symphonia|Mega Symphonia|2|Darkness|Ultra Rare|Stage2|Kirlia
me01-178|me|Mega-Guardevoir-ex|Mega Gardevoir ex|Psychic|360|50|Mega-Symphonia|Mega Symphonia|2|Darkness|Special illustration rare|Stage2|Kirlia
me01-187|me|Mega-Guardevoir-ex|Mega Gardevoir ex|Psychic|360|50|Mega-Symphonia|Mega Symphonia|2|Darkness|Mega Hyper Rare|Stage2|Kirlia
me02.5-089|me|Mega-Guardevoir-ex|Mega Gardevoir ex|Psychic|360|50|Mega-Symphonia|Mega Symphonia|2|Darkness|Double rare|Stage2|Kirlia
pl1-8|pl|Guardevoir|Gardevoir|Psychic|120|60|Psychoschützer|Psychic Protection|1|Psychic|Holo Rare|Stage2|Kirlia
sm3-140|sm|Guardevoir GX|Gardevoir GX|Fairy|230|30|Unendliche Macht|Infinite Force|2|Metal|Ultra Rare||Kirlia
sm3-159|sm|Guardevoir GX|Gardevoir GX|Fairy|230|30|Unendliche Macht|Infinite Force|2|Metal|Secret Rare||Kirlia
sm3-93|sm|Guardevoir GX|Gardevoir GX|Fairy|230|30|Unendliche Macht|Infinite Force|2|Metal|Ultra Rare||Kirlia
sm8-141|sm|Guardevoir|Gardevoir|Fairy|130|70|Feinfühliger Strahl|Sensitive Ray|2|Metal|Rare|Stage2|Kirlia
sma-SV75|sm|Guardevoir-GX|Gardevoir-GX|Fairy|230|30|Unendliche Macht|Infinite Force|2|Metal|Shiny rare||Kirlia
sv01-086|sv|Guardevoir-ex|Gardevoir ex|Psychic|310|190|Wunderkraft|Miracle Force|2|Darkness|Double rare|Stage2|Kirlia
sv01-228|sv|Guardevoir-ex|Gardevoir ex|Psychic|310|190|Wunderkraft|Miracle Force|2|Darkness|Ultra Rare|Stage2|Kirlia
sv01-245|sv|Guardevoir-ex|Gardevoir ex|Psychic|310|190|Wunderkraft|Miracle Force|2|Darkness|Special illustration rare|Stage2|Kirlia
sv04.5-029|sv|Guardevoir-ex|Gardevoir ex|Psychic|310|190|Wunderkraft|Miracle Force|2|Darkness|Double rare|Stage2|Kirlia
sv04.5-217|sv|Guardevoir-ex|Gardevoir ex|Psychic|310|190|Wunderkraft|Miracle Force|2|Darkness|Shiny Ultra Rare|Stage2|Kirlia
sv04.5-233|sv|Guardevoir-ex|Gardevoir ex|Psychic|310|190|Wunderkraft|Miracle Force|2|Darkness|Special illustration rare|Stage2|Kirlia
swsh11-069|swsh|Strahlendes Guardevoir|Radiant Gardevoir|Psychic|130|70|Psychokinese|Psychic|2||Radiant Rare|Basic|
swsh12-069|swsh|Guardevoir|Gardevoir|Psychic|150|120|Magischer Schuss|Magical Shot|2|Metal|Rare|Stage2|Kirlia
swsh3.5-16|swsh|Guardevoir V|Gardevoir V|Psychic|210|120|Quellende Woge|Swelling Pulse|2|Metal|Holo Rare V|Basic|
swsh3.5-17|swsh|Guardevoir VMAX|Gardevoir VMAX|Psychic|320|180|Dyna-Heilung|Max Cure|2|Metal|Holo Rare VMAX|VMAX|Gardevoir V
swsh3.5-70|swsh|Guardevoir V|Gardevoir V|Psychic|210|120|Quellende Woge|Swelling Pulse|2|Metal|Ultra Rare|Basic|
swsh3.5-76|swsh|Guardevoir VMAX|Gardevoir VMAX|Psychic|320|180|Dyna-Heilung|Max Cure|2|Metal|Secret Rare|VMAX|Gardevoir V
swsh6-61|swsh|Guardevoir|Gardevoir|Psychic|140|60|Gehirnwelle|Brainwave|2|Metal|Holo Rare|Stage2|Kirlia
swshp-SWSH105|swsh|Guardevoir V|Gardevoir V|Psychic|210|120|Quellende Woge|Swelling Pulse|2|Metal|Promo|Basic|
xy11-111|xy|Guardevoir EX|Gardevoir EX|Fairy|170|120|Leuchtende Klinge|Luminous Blade|2|Metal|Ultra Rare|Basic|
xy11-112|xy|M-Guardevoir EX|M Gardevoir EX|Fairy|210|110|Verzweifelter Strahl|Despair Ray|2|Metal|Ultra Rare|MEGA|Gardevoir-EX
xy11-116|xy|Guardevoir EX|Gardevoir EX|Fairy|170|120|Leuchtende Klinge|Luminous Blade|2|Metal|Secret Rare|Basic|
xy11-78|xy|Guardevoir EX|Gardevoir EX|Fairy|170|120|Leuchtende Klinge|Luminous Blade|2|Metal|Ultra Rare|Basic|
xy11-79|xy|M-Guardevoir EX|M Gardevoir EX|Fairy|210|110|Verzweifelter Strahl|Despair Ray|2|Metal|Ultra Rare|MEGA|Gardevoir-EX
xy5-105|xy|Guardevoir EX|Gardevoir EX|Fairy|170|100|Schimmernder Wind|Shining Wind|2|Metal|Ultra Rare|Basic|
xy5-106|xy|M-Guardevoir EX|M Gardevoir EX|Fairy|210|30|Glänzender Pfeil|Brilliant Arrow|2|Metal|Ultra Rare|MEGA|Gardevoir-EX
xy5-155|xy|Guardevoir EX|Gardevoir EX|Fairy|170|100|Schimmernder Wind|Shining Wind|2|Metal|Ultra Rare|Basic|
xy5-156|xy|M-Guardevoir EX|M Gardevoir EX|Fairy|210|30|Glänzender Pfeil|Brilliant Arrow|2|Metal|Ultra Rare|MEGA|Gardevoir-EX`);
  // Alle Laschoking-Karten mit Bild, Rückzug 3 und mindestens 30 Schaden (Stand Januar 2027, auch aus Galar) für Saverio
  const LASCHOKING = karten(`
sv02-086|sv|Laschoking-ex|Slowking ex|Psychic|270|130|Weise Kopfnuss|Wise Headbutt|3|Darkness|Double rare|Stage1|Slowpoke
sv02-238|sv|Laschoking-ex|Slowking ex|Psychic|270|130|Weise Kopfnuss|Wise Headbutt|3|Darkness|Ultra Rare|Stage1|Slowpoke
sv07-058|sv|Laschoking|Slowking|Psychic|120|120|Super-Psischlag|Super Psy Bolt|3|Darkness|Uncommon|Stage1|Slowpoke
swsh6-98|swsh|Galar-Laschoking|Galarian Slowking|Darkness|120|90|Sprühwasser|Spray Fluid|3|Fighting|Holo Rare|Stage1|Galarian Slowpoke`);
  // Cynthia (vom Nutzer): Knakrack ist immer dabei und Animatic. Dazu die 5 stärksten Karten dieser Pokémon aus den Sets, jedes Pokémon einmal, alle schillernd.
  // extra: nur wenn die Sets weniger als 5 davon hergeben
  const CHAMPS = {
    cynthia: { name: 'Cynthia', title: 'Champion', sub: 'Die letzte Prüfung der Liga', card: 'de/swsh/swsh9/169', emoji: '👑', n: 6, ace: KNAKRACK,
      mons: /^(?!.*\bgarchomp\b).*\b(spiritomb|lucario|roserade|milotic|togekiss|gastrodon|kommo-o|glaceon|arcanine|giratina|gardevoir|hippowdon|froslass|kingdra|volcarona|baxcalibur|absol)\b/i,
      quote: 'Du hast alle bezwungen, um hier zu stehen. Zeig mir, wie sehr ihr einander vertraut!', win: 'Was für ein Kampf! Du und deine Pokémon, ihr seid jetzt der Champion.', lose: 'Ein schöner Kampf. Geh deinen Weg weiter, dann sehen wir uns wieder.',
      extra: karten(`
sv10-008|sv|Cynthias Roserade|Cynthia's Roserade|Grass|130|80|Blattschritt|Leaf Step|1|Fire|Rare|Stage1|Cynthia's Roselia
sv10-053|sv|Cynthias Milotic|Cynthia's Milotic|Water|130|60|Wasserteiler|Aqua Split|2|Lightning|Uncommon|Stage1|Cynthia's Feebas
sv10-129|sv|Cynthias Kryppuk|Cynthia's Spiritomb|Darkness|70|10|Wütender Fluch|Raging Curse|1|Grass|Uncommon|Basic|
sv01-114|sv|Lucario|Lucario|Fighting|130|120|Beschleunigter Stich|Accelerating Stab|2|Psychic|Uncommon|Stage1|Riolu
sv08-072|sv|Togekiss|Togekiss|Psychic|140|140|Turboschwinge|Speed Wing|1|Metal|Rare|Stage2|Togetic`) },
    // Delion (vom Nutzer bestätigt, 27.12.2026): wie Cynthia, mit Glurak. Welcher Champion kommt, entscheidet der Zufall
    delion: { name: 'Delion', title: 'Champion', sub: 'Der Unbesiegte aus Galar', card: 'de/swsh/swsh4/182', emoji: '👑', n: 6, ace: GLURAK,
      mons: /^(?!.*\bcharizard\b).*\b(aegislash|dragapult|haxorus|rhyperior|seismitoad|mr\. rime|rillaboom|cinderace|inteleon|eternatus|corviknight|duraludon|toxtricity|hatterene|grimmsnarl|urshifu|orbeetle|coalossal)\b/i,
      quote: 'Das Stadion bebt, hörst du das? Gib alles, denn ich halte nichts zurück!', win: 'Meine Serie ist gerissen, und ich habe jede Sekunde geliebt. Verbeugt euch vor dem neuen Champion!', lose: 'Unbesiegt bleibt unbesiegt. Trainier weiter, ich warte auf dich!',
      extra: karten(`
swsh5-107|swsh|Durengard|Aegislash|Metal|150|210|Vollmetallklinge|Full Metal Blade|3|Fire|Holo Rare|Stage2|Doublade
swsh1-15|swsh|Gortrom|Rillaboom|Grass|190|180|Trommelschläge|Drum Beating|4|Fire|Rare|Stage2|Thwackey
swsh8-130|swsh|Katapuldra|Dragapult|Psychic|150|120|Tempoangriff|Speed Attack|0|Darkness|Holo Rare|Stage2|Drakloak
swsh4.5sv-SV017|swsh|Liberlo|Cinderace|Fire|170|190|Feuerstürmer|Flare Striker|1|Water|Shiny rare|Stage2|Raboot
swsh4.5sv-SV027|swsh|Intelleon|Inteleon|Water|160|120|Aquageschoss|Aqua Bullet|1|Lightning|Shiny rare|Stage2|Drizzile`) },
    // Troy (Champion von Hoenn, von Claude gewählt, 30.12.2026): wie die beiden anderen, mit Metagross. mons = seine Teams aus Rubin/Saphir, Schwarz 2/Weiß 2 und Masters EX, dazu weiteres aus Stahl und Stein. extra = seine übrigen fünf aus Rubin und Saphir
    troy: { name: 'Troy', title: 'Champion', sub: 'Der Steinsammler aus Hoenn', card: 'de/sm/sm7/165', emoji: '👑', n: 6, ace: METAGROSS,
      mons: /^(?!.*\bmetagross\b).*\b(skarmory|aggron|claydol|cradily|armaldo|carbink|excadrill|archeops|rayquaza|steelix|bronzong|aerodactyl|tyranitar|probopass|gigalith|copperajah|archaludon|garganacl|regirock|registeel|regice|diancie|mawile|stonjourner)\b/i,
      quote: 'Ich habe die seltensten Steine der Welt gesucht. Heute suche ich einen Gegner, der funkelt wie sie!', win: 'Du bist der schönste Edelstein, den ich je gefunden habe. Der Titel gehört dir, Champion!', lose: 'Ein Rohdiamant, ohne Frage. Lass dich weiter schleifen und komm wieder!',
      extra: karten(`
sv10-142|sv|Troys Panzaeron|Steven's Skarmory|Metal|120|30|Rasierflügel|Razor Wing|1|Lightning|Common|Basic|
sv10-084|sv|Troys Lepumentas|Steven's Claydol|Psychic|120|220|Lehmdetonation|Clay Blast|2|Darkness|Uncommon|Stage1|Steven's Baltoy
sv06-122|sv|Stolloss|Aggron|Metal|180|120|Abwehrklaue|Guard Claw|3|Fire|Uncommon|Stage2|Lairon
sv07-006|sv|Wielie|Cradily|Grass|150|100|Miasma|Miasma Wind|3|Fire|Rare|Stage2|Lileep
swsh12-096|swsh|Armaldo|Armaldo|Fighting|150|160|Felsenquetscher|Boulder Crush|2|Grass|Rare|Stage2|Anorith`) },
    // Wassili (von Jan gewählt, 31.12.2026): wie die anderen, mit Milotic. mons = seine Teams aus Rubin/Saphir, Smaragd und Omega Rubin/Alpha Saphir, dazu weitere starke Wasser-Pokémon, sonst wäre er mit echten Karten viel leichter als die anderen (72 statt 42 % Siege). extra = seine übrigen fünf aus Smaragd
    wassili: { name: 'Wassili', title: 'Champion', sub: 'Der Wasserkünstler aus Hoenn', card: 'de/swsh/swsh12/194', emoji: '👑', n: 6, ace: MILOTIC,
      mons: /^(?!.*\bmilotic\b).*\b(wailord|kyogre|swampert|walrein|sharpedo|gyarados|kingdra|lapras|vaporeon|starmie|primarina|blastoise|feraligatr|empoleon|samurott|greninja|inteleon|quaquaval|palafin|dondozo|slowbro|cloyster|poliwrath|politoed|tentacruel|ludicolo|whiscash|luvdisc|seaking|gorebyss|huntail|relicanth|azumarill|crawdaunt|dewgong)\b/i,
      quote: 'Vorhang auf! Heute tanzen wir auf dem Wasser, und du darfst in der ersten Reihe nass werden.', win: 'Bravo! So schön hat mich noch niemand von der Bühne gespült. Der Applaus gehört dir, Champion!', lose: 'Ein hübscher Auftritt, aber dir fehlt noch der Fluss. Probe weiter und komm wieder!',
      extra: karten(`
swsh12-038|swsh|Wailord|Wailord|Water|200|120|Spezialwelle|Special Wave|4|Lightning|Uncommon|Stage1|Wailmer
sv03.5-073|sv|Tentoxa|Tentacruel|Water|120|90|Tentakelpanik|Tentacular Panic|2|Lightning|Uncommon|Stage1|Tentacool
swsh7-34|swsh|Kappalores|Ludicolo|Water|140|120|Wellenplatscher|Wave Splash|2|Lightning|Holo Rare|Stage2|Lombre
swsh10-036|swsh|Welsar|Whiscash|Water|120|120|Fuchtler|Thrash|3|Lightning|Uncommon|Stage1|Barboach
swsh2-40|swsh|Garados|Gyarados|Water|180|200|Großer Sturm|Big Storm|4|Lightning|Holo Rare|Stage1|Magikarp`) },
    // Diantha (von Jan gewählt, 31.12.2026): wie die anderen, mit Guardevoir. mons = ihr Team aus X und Y, dazu weiteres aus Kalos. extra = ihre übrigen fünf aus X und Y
    diantha: { name: 'Diantha', title: 'Champion', sub: 'Der Filmstar aus Kalos', card: 'de/sm/sm6/130', emoji: '👑', n: 6, ace: GUARDEVOIR,
      mons: /^(?!.*\bgardevoir\b).*\b(hawlucha|tyrantrum|aurorus|gourgeist|goodra|florges|sylveon|delphox|greninja|chesnaught|noivern|talonflame|trevenant|clawitzer|heliolisk|dragalge|aromatisse|slurpuff|meowstic|pangoro|malamar|avalugg|vivillon)\b/i,
      quote: 'Licht, Kamera, Kampf! In jedem Spiegel hier siehst du mich. Aber welche von uns kämpft wirklich?', win: 'Welch ein Finale! In dieser Szene warst du der Star, und ich applaudiere dir, Champion!', lose: 'Und Schnitt! Die Szene war gut, aber die Hauptrolle bleibt vorerst bei mir.',
      extra: karten(`
sv01-118|sv|Resladero|Hawlucha|Fighting|70|70|Flügelschlag|Wing Attack|1|Psychic|Rare|Basic|
me03-045|me|Monargoras|Tyrantrum|Fighting|180|160|Chaos anrichten|Wreak Havoc|3|Grass|Rare|Stage2|Tyrunt
me03-024|me|Amagarga|Aurorus|Water|170|150|Gefrierschock|Freezing Chill|3|Metal|Rare|Stage2|Amaura
sv04-078|sv|Pumpdjinn|Gourgeist|Psychic|110|100|Schattenbindung|Shadow Bind|2|Darkness|Uncommon|Stage1|Pumpkaboo
swsh8-197|swsh|Viscogon|Goodra|Dragon|160|120|Zertrümmernder Schweif|Buster Tail|3||Rare|Stage2|Sliggoo`) },
    // Saverio (Wunsch von Jan, 01.01.2027: Champion mit Psycho-Image und nur vier schweren, großen, langsamen Pokémon, Bizarroraum für sein Team, bis die Hälfte davon besiegt ist; Figur von Claude gewählt): mit Laschoking. mons = Kolosse, schwer = Rückzug mindestens 3. aus: drei zufällige der neun stärksten, denn die Liste ist viel länger als bei den anderen (sonst nur 19 % Siege)
    saverio: { name: 'Saverio', title: 'Champion', sub: 'Der Psycho-Magier aus Galar', card: 'de/swsh/swsh6/187', emoji: '👑', n: 4, ace: LASCHOKING, schwer: 3, aus: 9,
      mons: /^(?!.*(&|\bslowking\b)).*\b(snorlax|wailord|copperajah|coalossal|rhyperior|torterra|mamoswine|hippowdon|golurk|avalugg|steelix|onix|tyranitar|gigalith|dondozo|stakataka|melmetal|regigigas|golem|aggron|hariyama|camerupt|bronzong|groudon|kyogre|guzzlord|celesteela|cetitan|garganacl|iron hands|great tusk|ting-lu|mudsdale|walrein|beartic|lapras|dialga|giratina|eternatus|heatran|solgaleo|alolan exeggutor|gyarados)\b/i,
      quote: 'Du hältst dich für schnell? Wie drollig. In meinem Raum kommt der Langsamste zuerst ans Ziel!', win: 'Unmöglich! Meine Kugeln sind gefallen, mein Hut sitzt schief, und der neue Champion bist du.', lose: 'Hast du es gespürt? Die Zeit selbst stand auf meiner Seite. Versuch es in Ruhe noch einmal!',
      extra: karten(`
sm10-106|sm|Muramura|Stakataka|Fighting|120|110|Kopfüber|Top Down|4|Grass|Rare|Basic|
sv06-136|sv|Relaxo|Snorlax|Colorless|160|160|Schwerer Einschlag|Heavy Impact|4|Fighting|Uncommon|Basic|
sv09-110|sv|Patinaraja|Copperajah|Metal|190|160|Mega-Einschlag|Mega Impact|4|Fire|Uncommon|Stage1|Cufant
sv10-106|sv|Hippoterus|Hippowdon|Fighting|160|150|Super-Sandsturm|Super Sandstorm|4|Grass|Uncommon|Stage1|Hippopotas
sv05-069|sv|Bronzong|Bronzong|Psychic|110|100|Super-Psischlag|Super Psy Bolt|3|Darkness|Uncommon|Stage1|Bronzor`) }
  };
  for (const L of [TOP4, CHAMPS]) for (const k in L) { L[k].key = k; L[k].img = TCG + L[k].card + '/high.webp'; } // fehlt das Bild, sucht bilder.js Ersatz
  const api = { TOP4, CHAMPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Liga = api;
})(typeof self !== 'undefined' ? self : this);
