// Liga in Cardlocke: nach 8 Orden kommen die Top 4, danach der Champion (nur Daten, Regeln in cardlocke.js)
(function (root) {
  const TCG = 'https://assets.tcgdex.net/';
  // Die 12 möglichen Mitglieder der Top 4 (vom Nutzer bestätigt), je Runde 4 zufällige. card = TCGdex: Sprache/Serie/Set/Nummer (Herbaro, Teresa und Ignaz gibt es dort nur auf Englisch).
  // type = Kartentyp ihrer 5 Pokémon, real = Typ wie in den Spielen, der zuerst drankommt, solange die Sets genug davon haben
  const TOP4 = {
    herbaro: { name: 'Herbaro', title: 'der Käferfreund', fx: 'Seine Pokémon heilen jede Sekunde 5\u00a0% ihrer max. KP.', card: 'en/pl/pl2/88', type: 'Grass', quote: 'Ich habe jeden Käfer im Wald um Rat gefragt. Alle setzen auf mich!', win: 'Du bist über dich hinausgewachsen. So wie meine Raupen!', lose: 'Klein anfangen, groß gewinnen. Merk dir das!' },
    teresa: { name: 'Teresa', title: 'die Erdverbundene', fx: 'Ihre Pokémon erleiden 25\u00a0% weniger Schaden, außer durch Gift und Verbrennung.', card: 'en/pl/pl2/90', type: 'Fighting', real: 'ground', quote: 'Na, du bist ja ein munteres Ding! Zeig mir, was in dir steckt.', win: 'Hach, wie erfrischend! Geh nur weiter, Kindchen.', lose: 'Wer fest auf dem Boden steht, den wirft nichts um.' },
    ignaz: { name: 'Ignaz', title: 'der Hitzkopf', fx: 'Verbrennung kostet jede Sekunde 8,5\u00a0% der max. KP statt 5\u00a0%.', card: 'en/pl/pl2/91', type: 'Fire', quote: 'Endlich! Ich brenne schon den ganzen Tag auf diesen Kampf!', win: 'Wow, jetzt bin ich ausgebrannt. Was für ein Kampf!', lose: 'Zu heiß für dich? Dabei war das erst die Glut!' },
    lucian: { name: 'Lucian', title: 'der Bücherwurm', fx: 'Psycho-Attacken verlängern die Abklingzeiten der Getroffenen um 0,5 s.', card: 'de/sv/sv06/208', type: 'Psychic', quote: 'Einen Moment, nur noch diese Seite. So. Fangen wir an.', win: 'Dieses Ende stand in keinem meiner Bücher.', lose: 'Ein vorhersehbares Kapitel. Lies es noch einmal.' },
    bruno: { name: 'Bruno', title: 'der Unbeugsame', fx: 'Kampf-Attacken geben 1 s lang einen Temposchub und 20\u00a0% weniger erlittenen Schaden.', card: 'de/swsh/swsh5/158', type: 'Fighting', quote: 'Wir haben unter Wasserfällen trainiert. Uns erschüttert nichts!', win: 'Meine Kraft reicht nicht. Geh weiter, du hast es verdient.', lose: 'Uh-ha! Deine Fäuste sind noch zu weich.' },
    narcisse: { name: 'Narcisse', title: 'der Küchenmeister', fx: 'Wasser-Attacken heilen den Anwender um 10\u00a0% des Schadens.', card: 'de/swsh/swsh6/198', type: 'Water', quote: 'Kochen und Kämpfen sind Kunst. Darf ich servieren?', win: 'Exquisit! Dieser Sieg geht auf Kosten des Hauses.', lose: 'Noch etwas roh. Lass dein Team länger ziehen.' },
    melanie: { name: 'Melanie', title: 'die Dame der Nacht', fx: 'Ihre Pokémon greifen immer gemeinsam das schwächste Ziel an und laufen 33\u00a0% schneller.', card: 'de/swsh/swsh6/193', type: 'Darkness', quote: 'Stark oder schwach ist mir gleich. Kämpfst du mit deinen Lieblingen?', win: 'Du hast verstanden, worauf es ankommt. Geh weiter.', lose: 'Die Nacht gehört mir. Komm bei Tageslicht wieder.' },
    poppy: { name: 'Poppy', title: 'die kleine Eiserne', fx: 'Projektile prallen zu 50\u00a0% an Metall-Pokémon ab und fliegen zurück.', card: 'de/sv/sv03/227', type: 'Metal', quote: 'Poppy ist schon groß! Und ihre Pokémon sind noch viel größer!', win: 'Uiii, du bist aber stark! Nochmal, nochmal!', lose: 'Gewonnen! Jetzt gibt es ein Nickerchen.' },
    levy: { name: 'Levy', title: 'der Drachenkumpel', fx: 'Drachen-Pokémon müssen ihre Attacken erst laden, haben dafür 25\u00a0% weniger Abklingzeit.', card: 'de/sv/sv08/244', type: 'Dragon', quote: 'Jo! Lass mich nur eben aufessen. So, die Drachen sind auch satt.', win: 'Haha, stark! Darauf teilen wir uns einen Keks.', lose: 'Nicht traurig sein. Iss was, dann versuch es nochmal.' },
    tara: { name: 'Tara', title: 'die Prinzipientreue', fx: 'Von Fee-Attacken Getroffene machen 2 s lang 50\u00a0% weniger Schaden.', card: 'de/sv/sv07/172', type: 'Fairy', quote: 'Süß heißt nicht schwach! Das ist kein bisschen verhandelbar!', win: 'Korrekt gewonnen. Volle Punktzahl für dich!', lose: 'Durchgefallen! Aber Nachprüfungen sind erlaubt.' },
    kahili: { name: 'Kahili', title: 'die Überfliegerin', fx: 'Farblose Attacken laden 15\u00a0% schneller. Ihre Pokémon haben 50\u00a0% mehr KP und machen 25\u00a0% mehr Schaden.', card: 'de/sm/sm8/210', type: 'Colorless', real: 'flying', quote: 'Der Wind steht gut. Ein Schlag, und du fliegst raus!', win: 'Volltreffer von dir. Sauber eingelocht!', lose: 'Weit über dem Platzrekord. Üb deinen Schwung.' },
    antonia: { name: 'Antonia', title: 'die Geisterfreundin', fx: 'Attacken lassen Getroffene zu 17,5\u00a0% für 1,5 s schweben.', card: 'de/swsh/swsh5/161', type: 'Psychic', real: 'ghost', quote: 'Huhu! Siehst du die Geister? Sie tanzen schon um dich herum!', win: 'Die Geister mögen dich. Sie lassen dich durch!', lose: 'Hihi, da hat dich wohl jemand am Fuß festgehalten.' }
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
sv08-072|sv|Togekiss|Togekiss|Psychic|140|140|Turboschwinge|Speed Wing|1|Metal|Rare|Stage2|Togetic`) }
  };
  for (const L of [TOP4, CHAMPS]) for (const k in L) { L[k].key = k; L[k].img = TCG + L[k].card + '/high.webp'; } // fehlt das Bild, sucht bilder.js Ersatz
  const api = { TOP4, CHAMPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Liga = api;
})(typeof self !== 'undefined' ? self : this);
