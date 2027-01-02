// Skilltree (Cardlocke): alle Skills und ihre Wirkung im Kampf. battle.js ruft nur die Anschlussstellen auf (sk…).
// Ein Pokémon bekommt seine Skills als Karte.sk = { Schlüssel: Anzahl }. Ohne sk ändert sich im Kampf nichts.
(function (root) {
  // Standard-Skills (S1–S9): in jedem Zweig, mehrfach, addieren sich
  const STD = {
    S1: { n: 'Kraft', d: '+5 % Schaden' }, S2: { n: 'Eile', d: '−3 % Abklingzeit' }, S3: { n: 'Ausdauer', d: '+5 % KP' }, S4: { n: 'Reflexe', d: '+3 % Ausweichchance' },
    S5: { n: 'Schildmeister', d: 'Schilde halten 20 % länger' }, S6: { n: 'Weitblick', d: '+5 Reichweite' }, S7: { n: 'Tempo', d: '+5 % Lauftempo' },
    S8: { n: 'Zielauge', d: '+2 % Volltrefferchance' }, S9: { n: 'Wucht', d: '+10 % Volltrefferschaden' }
  };
  // Besondere Skills je Typ. at = Attacke, die er stärkt
  const L = (t, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { t, d: v[0], ...(v[1] ? { at: v[1] } : {}), ...(v[2] ? { g: v[2] } : {}) }])); // g: 2 = später dazugekommen, siehe spaeter in skilltree.js
  // Neutrale Skills: gelten für den ganzen Run und alle Typen, wirken über cardlocke.js (neutral). In jedem Baum liegt jeder genau einmal, manche Wirkung gibt es unter zwei Schlüsseln, also zweimal
  const NEUT = {
    // g: 6 (Jan, 02.01.2027): viermal, zählt zusammen, wirkt über trainXp in cardlocke.js. fern: nie im selben oder benachbarten Zweig wie ein anderer davon
    Ntr: { n: 'Trainingseifer', d: 'Trainieren: +1 Erfahrung mehr für alle', g: 6, fern: 1 }, Nt2: { n: 'Frühsport', d: 'Trainieren: +1 Erfahrung mehr für alle', g: 6, fern: 1 }, Nt3: { n: 'Dauerlauf', d: 'Trainieren: +1 Erfahrung mehr für alle', g: 6, fern: 1 }, Nt4: { n: 'Trainingslager', d: 'Trainieren: +1 Erfahrung mehr für alle', g: 6, fern: 1 },
    Nug: { n: 'Stützbalken', d: 'Untergrund: 2 Schläge mehr', g: 5 }, // Jan, 01.01.2027, wirkt über digSchlaege in cardlocke.js
    // g: 4 (Jan, 01.01.2027). Was es zweimal gibt, zählt zusammen: Events Nev und Ne2, legendäre Karten Nlg und Nl2, epische Nep und Np2
    Ne2: { n: 'Entdeckergeist', d: 'Events kommen öfter', g: 4 }, Nl2: { n: 'Goldader', d: 'Legendäre Karten 50 % häufiger', g: 4 }, Nep: { n: 'Kunstsammler', d: 'Epische Karten 50 % häufiger', g: 4 }, Np2: { n: 'Farbenpracht', d: 'Epische Karten 50 % häufiger', g: 4 }, Nko: { n: 'Kampferfahrung', d: '+1 Erfahrung je K.o.', g: 4 },
    Nev: { d: 'Events kommen öfter' }, Nkw: { d: 'Kraftwerk doppelt so oft' }, Nlb: { d: 'Legendäre Begegnung doppelt so oft' }, Nrd: { d: 'Glücksrad: 2-mal drehen' }, Nau: { d: 'Glücksautomat: 8 statt 5 Drehungen' }, Npe: { d: 'Pension: +3 Level extra' }, Nbb: { d: 'Beerenbaum: 5 statt 3 Beeren' },
    Nnz: { d: '1-mal mehr neu ziehen je Zehnerstufe' }, Nlv: { d: 'Kartenwahl: neue Karten kommen mit +5 Level' }, Nat: { d: 'Kartenwahl: neue Karten können 2 Attacken' }, Nsc: { d: 'Karten schillern doppelt so oft' }, Nan: { d: 'Animatic-Karten doppelt so oft' }, Nlg: { d: 'Legendäre Karten 50 % häufiger' },
    Nxp: { d: '+10 % Erfahrung für alle' }, N3l: { d: 'Sofort +3 Level für dein Team und den Pokéball', jetzt: true }, Nal: { d: 'Arenaleiter: 3 statt 2 Traineritems zur Wahl' }, Nri: { d: 'Besiegte Rivalen geben zusätzlich eine Energie' },
    New: { d: 'Wird eins deiner Pokémon besiegt, springt einmal pro Kampf eins aus dem Pokéball ein' }, Nsh: { d: 'Pokémon-Center: 1 Item mehr mitnehmen' }, Nbe: { d: 'Gegessene Beeren wachsen zu 50 % nach' }, Nbo: { d: 'Sonderbonbons: 5 statt 3 Level' },
    Nei: { d: 'Glücks-Ei: 2 statt 1 Erfahrung mehr je K.o.', g: 2 },
    Ns2: { d: 'Pokémon-Center: 1 Item mehr mitnehmen', g: 3 } // wie Nsh, beide zählen zusammen: 3 Items (Wunsch des Nutzers, v642)
  };
  // Resistenzen: eine je Typ (res: Typ der Attacke). g: 2 = später dazugekommen, wird nach den ersten 21 verteilt, damit die Bäume laufender Runs gleich bleiben
  for (const [t, w] of Object.entries({ Fire: 'Feuer', Water: 'Wasser', Grass: 'Pflanzen', Lightning: 'Elektro', Psychic: 'Psycho', Fighting: 'Kampf', Darkness: 'Finsternis', Metal: 'Metall', Dragon: 'Drachen', Colorless: 'Farblos', Fairy: 'Feen' })) NEUT['Nr' + t] = { n: w + 'schutz', d: '−10 % erlittener Schaden durch ' + w + '-Attacken', res: t, g: 2 };
  const LIST = {
    ...L('Fire', {
      F1: ['Verbrennt zu 50 statt 33 %'], F2: ['Verbrennung hält 5 statt 3 s'], F3: ['Flächen und Zonen sind 10 % größer'], F4: ['+10 % Schaden gegen Brennende'], F5: ['Nahkämpfer verbrennen sich zu 25 %'], F6: ['−10 % Abklingzeit, solange ein Gegner brennt'],
      F7: ['Verbrennung kostet 6 statt 4 % der max. KP pro Sekunde'], F8: ['Unter 20 % KP: einmal Glutschild'], F9: ['Feuersturm und Feuerwirbel sind 20 % größer. Feuersturm bewegt sich 20 % schneller, Feuerwirbel folgt dem Gegner langsam', 'Feuersturm, Feuerwirbel'],
      Fa: ['Glut zerplatzt und trifft bis zu 2 Gegner daneben mit 60 % Schaden', 'Glut'], Fb: ['Flammenwurf schwenkt zur Seite und trifft einen ganzen Bereich', 'Flammenwurf'], Fc: ['Hitzewelle ist 50 % größer, lädt aber 0,3 s länger auf', 'Hitzewelle'], Fd: ['Glutfallen lassen 3 s lang eine brennende Fläche zurück', 'Glutfalle'],
      Fe: ['Flammenspur: Mit Flammenmähne brennt der Boden unter dem Pokémon 3 s lang nach', 'Flammenmähne', 2] }),
    ...L('Water', {
      W1: ['Verlangsamt zu 50 statt 33 %'], W2: ['Rückstoß und Sog sind 25 % stärker'], W3: ['Kann nicht verbrannt werden'], W4: ['+10 % Schaden gegen Verlangsamte oder Eingefrorene'], W5: ['Regenmacher: Kämpfe beginnen zu 20 % mit Regen'], W6: ['Strahlen und Wellen sind 15 % breiter'],
      W7: ['Jede 4. Attacke verlangsamt alle Gegner für 2 s'], W8: ['Treffer auf Verlangsamte frieren zu 10 % für 1 s ein'], W9: ['Aquaknarre und Hydrokanone prallen auf einen zweiten Gegner ab', 'Aquaknarre, Hydrokanone'],
      Wa: ['Hydropumpe: +20 % Schaden je Gegner, den sie durchschlägt', 'Hydropumpe'], Wb: ['Surfer startet mit 2 Aufladungen', 'Surfer'], Wc: ['Krabbhammer trifft alle Gegner ringsum mit 60 % Schaden', 'Krabbhammer'], Wd: ['Hagelschauer: 3 Einschläge mehr, und er folgt den Gegnern', 'Hagelschauer'],
      We: ['Siedewasser: Wasser-Attacken verbrennen Gegner zu 33 % für 3 s', '', 2],
      Wf: ['Splittereis: Endet das Einfrieren, erleidet der Gegner 10 % seiner max. KP als Schaden', '', 2], Wg: ['Strömung: Jeder Treffer mit einer Wasser-Attacke verlängert die Abklingzeit des Gegners um 0,3 s', '', 2] }),
    ...L('Grass', {
      P1: ['Pflanzen-Treffer heilen 15 statt 10 % des Schadens'], P2: ['Festhalten dauert 25 % länger'], P3: ['Heilt jede Sekunde 1 % der max. KP'], P4: ['+10 % Schaden gegen Festgehaltene und Betäubte'], P5: ['Nahkämpfer erleiden 10 % ihres Schadens selbst'], P6: ['Zonen halten 1 s länger'],
      P7: ['Zu viel Heilung wird zum Schild (bis 25 % der max. KP)'], P8: ['Zu Kampfbeginn hält eine Ranke einen zufälligen Gegner 2 s fest'], P9: ['Egelsamen: Pflanzen-Attacken entziehen 5 s lang 1 % der max. KP pro Sekunde und heilen dich'],
      Pa: ['Riesenblüte: je getroffenem Gegner beim nächsten Mal 10 % größer und stärker (bis 50 %)', 'Riesenblüte'], Pb: ['Käfergebrumm verlängert Abklingzeiten um 1,5 s', 'Käfergebrumm'], Pc: ['Silberhauch: Gegner darin erleiden von allen 15 % mehr Schaden', 'Silberhauch'], Pd: ['Dornensaat legt 2 Fallen auf einmal', 'Dornensaat'],
      Pe: ['Wachstum: Alle 10 s im Ring werden Pflanzen-Attacken 5 % größer und stärker, bei Sonne 10 % (bis 40 %)', '', 2], Pf: ['Brandfleck: Solarstrahl lässt 2 s lang eine brennende Fläche zurück', 'Solarstrahl', 2] }),
    ...L('Lightning', {
      E1: ['Lähmt zu 50 statt 33 %'], E2: ['Lähmung hält 5 statt 3 s'], E3: ['In den ersten 3 s des Kampfes +30 % Lauftempo'], E4: ['+10 % Schaden gegen Gelähmte'], E5: ['Nahkämpfer werden zu 25 % gelähmt'], E6: ['Jede Elektro-Attacke im Ring: −0,2 s Abklingzeit auf deine Elektro-Attacken'],
      E7: ['+10 % Volltrefferchance gegen Gelähmte'], E8: ['Jedes K.o. löst einen Kettenblitz aus'], E9: ['Kettenblitz kann zu getroffenen Gegnern zurückspringen', 'Kettenblitz'],
      Ea: ['Donnerwelle springt auf 2 weitere Gegner über und lähmt sie', 'Donnerwelle'], Eb: ['Lähmfeld: +50 % Schaden gegen Gelähmte', 'Lähmfeld'], Ec: ['Gewittersturm: 5 Blitze mehr', 'Gewittersturm'], Ed: ['Spannungsfalle: Der Strom springt auf alle Gegner in der Nähe über', 'Spannungsfalle'] }),
    ...L('Psychic', {
      Y1: ['Verwirrt zu 50 statt 33 %'], Y2: ['Schweben dauert 50 % länger'], Y3: ['Zustände haben zu 25 % keinen Effekt'], Y4: ['+10 % Schaden gegen Verwirrte oder Schwebende'], Y5: ['Verwirrte treffen sich zu 65 statt 50 % selbst'], Y6: ['Nach einem K.o. mit einer Psycho-Attacke: −50 % Abklingzeit auf diese Attacke'],
      Y7: ['Gedankenkontrolle: Verwirrte treffen statt sich selbst eins ihrer eigenen Pokémon'], Y8: ['Unter 20 % KP: springt einmal weg und bekommt einen Projektilschild'], Y9: ['Nachhall: Psycho-Attacken treffen zu 30 % nach 5 s noch einmal mit 50 % Schaden'],
      Ya: ['Psystrahl teilt sich in 3 Strahlen, die äußeren machen halben Schaden', 'Psystrahl'], Yb: ['Gedankenwelle ist 25 % größer', 'Gedankenwelle'], Yc: ['Schwebebann: Der Absturz trifft auch Gegner in der Nähe', 'Schwebebann'], Yd: ['Barriere wirft den geblockten Angriff zurück', 'Barriere'],
      Ye: ['Gedankenband: Wer von einer Psycho-Attacke geheilt wird, bekommt einen Projektilschild (höchstens alle 8 s)', '', 2] }),
    ...L('Fighting', {
      K1: ['Alle Attacken mit Schlag oder Hieb im Namen: +50 % Schaden und Rückstoß'], K2: ['Betäubung dauert 25 % länger'], K3: ['+20 Reichweite mit Ansturm'], K4: ['+10 % Schaden gegen Betäubte oder Festgehaltene'], K5: ['+1 KP pro Level'], K6: ['Unter 30 % KP: einmal Temposchub und Projektilschild'],
      K7: ['Volltreffer machen +75 statt +50 % Schaden'], K8: ['Die erste Kampf-Attacke macht +50 % Schaden und betäubt 1,5 s'], K9: ['Kampfgeist: Jeder erlittene Treffer gibt +3 % Schaden (bis 45 %)'],
      Ka: ['Steinwurf zerspringt und trifft Gegner ringsum mit 60 % Schaden', 'Steinwurf'], Kb: ['Wirbeltritt dreht sich dreimal, weitere Tritte mit halbem Schaden', 'Wirbeltritt'], Kc: ['Pfeilerschlag: Die Säule ist 30 % größer, kippt nach 2 s um und macht +50 % Schaden', 'Pfeilerschlag'], Kd: ['Spitzsteine treffen alle Gegner in der Nähe', 'Spitzsteine'],
      Ke: ['Kampfrausch: Bis zum ersten eigenen Treffer +20 % Lauftempo und ein Schild mit 10 % der max. KP', '', 2], Kf: ['Standfest: Beim Ausholen −50 % erlittener Schaden', '', 2] }),
    ...L('Darkness', {
      D1: ['Vergiftet zu 50 statt 33 %'], D2: ['Gift hält den gesamten Kampf'], D3: ['In den ersten 2 s des Kampfes +50 % Ausweichchance'], D4: ['+10 % Schaden gegen Vergiftete'], D5: ['Vergiftete Gegner sind verlangsamt'], D6: ['+20 % Schaden gegen Gegner unter 30 % KP'],
      D7: ['Nach dem Ausweichen: Temposchub'], D8: ['Flächen und Zonen machen +10 % Schaden, Zonen halten 10 % länger'], D9: ['Wird ein eigenes Pokémon besiegt: 3 s lang +20 % Ausweichchance (stapelbar)'],
      Da: ['Schattenklaue, Drachenklaue, Finsterkralle und Kratzfurie: +25 % Volltrefferchance', 'Schattenklaue, Drachenklaue, Finsterkralle, Kratzfurie'], Db: ['Giftspitzen hinterlassen 3 s lang eine Giftwolke', 'Giftspitzen'], Dc: ['Abgrundriss besiegt Gegner schon unter 20 % KP', 'Abgrundriss'], Dd: ['Finsterpuls pulsiert nach 1 s noch einmal mit halbem Schaden', 'Finsterpuls'],
      De: ['Krähenschwarm verfolgt die Gegner', 'Krähenschwarm', 2] }),
    ...L('Metal', {
      M1: ['Stahlpanzer senkt erlittenen Schaden um 45 statt 30 %'], M2: ['Stahlpanzer hält 6 statt 4 s'], M3: ['Kein Rückstoß'], M4: ['+10 % Schaden mit Stahlpanzer oder Schild'], M5: ['Gegner in der Nähe: −25 % Lauftempo'], M6: ['Volltreffer geben Stahlpanzer'],
      M7: ['+20 % Volltrefferchance mit Stahlpanzer'], M8: ['Unter 20 % KP: einmal 3 s Stahlpanzer'], M9: ['Splitterpanzer: Endet ein Schild, fliegen Splitter (60 % Schaden ringsum)'],
      Ma: ['Schwertregen: 1 Schwert mehr, das sich einen Gegner sucht', 'Schwertregen'], Mb: ['Stahlstrahl ist 25 % breiter und durchdringt Schilde', 'Stahlstrahl'], Mc: ['Königsklinge trifft alle Gegner in Reichweite', 'Königsklinge'], Md: ['Magnetbombe: Sog und Explosion sind 30 % größer', 'Magnetbombe'],
      Me: ['Rückstau: 30 % des erlittenen Schadens kommen erst nach 3 s', '', 2],
      Mf: ['Wandelnde Festung: Mit Eisenfestung +40 % Lauftempo statt −50 %, rammt Gegner', 'Eisenfestung', 2] }),
    ...L('Dragon', {
      R1: ['+8 % Volltrefferchance mit Drachen-Attacken'], R2: ['Drachenhaut: −15 % erlittener Schaden über 70 % KP'], R3: ['Nach jedem K.o.: Temposchub und so lange +10 % Schaden'], R4: ['Letzter Drache: +25 % Schaden, wenn es allein im Ring steht'], R5: ['+15 % Schaden gegen Gegner über 70 % KP'], R6: ['Nach jedem K.o.: 1 s Angst bei Gegnern in der Nähe'],
      R7: ['Drachentanz: Jede Drachen-Attacke gibt +2 % Lauftempo und +2 % Schaden'], R8: ['Draco Meteor hat einen Einschlag mehr', 'Draco Meteor'], R9: ['Drachenwut: Wird ein eigenes Pokémon besiegt: +15 % Schaden und −10 % Abklingzeit (stapelbar)'],
      Ra: ['Drachenstoß: +10 % Schaden je getroffenem Gegner und schleudert weg', 'Drachenstoß'], Rb: ['Drachenpuls: Von jedem Getroffenen geht ein Puls mit 30 % Schaden aus', 'Drachenpuls'], Rc: ['Drachenbrüllen stärkt dein ganzes Team, 5 s lang', 'Drachenbrüllen'], Rd: ['Schuppenfalle explodiert und trifft alle Gegner ringsum', 'Schuppenfalle'] }),
    ...L('Colorless', {
      C1: ['Farblos-Attacken lösen zu 5 % noch einmal aus'], C2: ['+50 % Erfahrung'], C3: ['+20 % Schaden mit Attacken anderer Typen'], C4: ['Anpassung: Nach einem Treffer 5 s lang −15 % erlittener Schaden durch diesen Typ'], C5: ['+30 % Schaden gegen die eigene Schwäche'], C6: ['+1 KP je Farblos-Pokémon im Team, alle 10 Stufen'],
      C7: ['Farblose Nahkampf- und Dash-Attacken starten mit 2 Aufladungen'], C8: ['+3 % Schaden und +3 % KP je anderem begonnenen Zweig'], C9: ['Wirbelwind und Orkanfedern sind 35 % größer und lassen Gegner zu 40 % 1 s schweben', 'Wirbelwind, Orkanfedern'],
      Ca: ['Lähmblick ist 50 % größer, Gelähmte bekommen +0,5 s Abklingzeit', 'Lähmblick'], Cb: ['Schallwelle: Eine zweite Welle folgt mit 60 % Schaden', 'Schallwelle'], Cc: ['Riesenstampfer betäubt 1 s', 'Riesenstampfer'], Cd: ['Schattenklaue, Drachenklaue, Finsterkralle und Kratzfurie: Volltreffer machen +150 statt +50 % Schaden, aber 10 % der Treffer gehen daneben', 'Schattenklaue, Drachenklaue, Finsterkralle, Kratzfurie'],
      Ce: ['Riesiger Bauchplatscher: Auf den Aufprall folgt zu 33 % ein Erdbeben', 'Bauchplatscher', 2],
      Cf: ['Fürsorge heilt 3 Pokémon statt 1, aber jedes nur halb so stark', 'Fürsorge', 2] }),
    ...L('Fairy', {
      A1: ['Feen-Treffer heilen 7 statt 5 % der max. KP'], A2: ['Heilende Attacken heilen 20 % mehr'], A3: ['Heilung geht immer an dein Pokémon mit den wenigsten KP'], A4: ['Feenlicht: Wer geheilt wird, macht 3 s lang +10 % Schaden'], A5: ['Nahkämpfer werden zu 20 % verwirrt'], A6: ['Eigene Flächen und Zonen entfernen gegnerische zu 50 %'],
      A7: ['Zu Kampfbeginn: Projektilschild für ein anderes eigenes Pokémon'], A8: ['Alle 5 s: entfernt bei jedem deiner Pokémon einen schlechten Zustand oder heilt es um 1 % der max. KP je Fee'], A9: ['Überfließende Heilung trifft den nächsten Gegner'],
      Aa: ['Sternenregen: Dein Team darin bekommt +50 statt +25 % Volltrefferchance', 'Sternenregen'], Ab: ['Feenstaub bleibt 3 s liegen, Gegner darin erleiden 15 % mehr Schaden', 'Feenstaub'], Ac: ['Herzschuss fliegt durch bis zu 3 Gegner', 'Herzschuss'], Ad: ['Mondsegen heilt dein ganzes Team um 3 % der max. KP, auch wenn er nicht trifft', 'Mondsegen'] })
  };
  // Mutationsknospe: ein Skill, der selbst nichts bewirkt. Dahinter liegen genau 2 verborgene Skills, die er sofort mit freischaltet (skilltree.js: knospen)
  const KNOSPE = { Qm: { d: 'Mutationsknospe: Schaltet sofort die 2 verborgenen Skills dahinter frei' } };
  // Namen der Skills (Jan, 01.01.2027: Name mittig über der Beschreibung), Auswahl von Claude. Neue Skills können n auch gleich selbst mitbringen. Beginnt die Beschreibung mit dem Namen, lässt die Infokarte ihn dort weg (ohneName)
  for (const x of [
    'F1 Zündfunke,F2 Schwelbrand,F3 Flächenbrand,F4 Öl ins Feuer,F5 Heiße Haut,F6 Feuereifer,F7 Weißglut,F8 Letzte Glut,F9 Feuerwalze,Fa Funkenflug,Fb Feuerfächer,Fc Hitzestau,Fd Glutteppich,Fe Flammenspur',
    'W1 Zähes Wasser,W2 Sogkraft,W3 Feuchte Haut,W4 Eiskalt,W5 Regenmacher,W6 Hohe Flut,W7 Vierte Welle,W8 Kälteschock,W9 Abpraller,Wa Durchbruch,Wb Doppelwelle,Wc Rundumschlag,Wd Hagelfront,We Siedewasser,Wf Splittereis,Wg Strömung',
    'P1 Nährstoffe,P2 Feste Wurzeln,P3 Photosynthese,P4 Würgeranke,P5 Dornenkleid,P6 Dauerblüte,P7 Harzschicht,P8 Rankengriff,P9 Egelsamen,Pa Blütenpracht,Pb Störgeräusch,Pc Silberstaub,Pd Doppelte Saat,Pe Wachstum,Pf Brandfleck',
    'E1 Hochspannung,E2 Dauerstrom,E3 Blitzstart,E4 Kurzschluss,E5 Geladene Haut,E6 Stromkreis,E7 Blitzableiter,E8 Entladung,E9 Rückkopplung,Ea Überspannung,Eb Starkstrom,Ec Gewitterfront,Ed Funkenschlag',
    'Y1 Kopfverdreher,Y2 Schwerelos,Y3 Innere Ruhe,Y4 Geistesblitz,Y5 Selbstzweifel,Y6 Gedankensprung,Y7 Gedankenkontrolle,Y8 Fluchtreflex,Y9 Nachhall,Ya Prisma,Yb Gedankenflut,Yc Harter Aufprall,Yd Spiegelwand,Ye Gedankenband',
    'K1 Schlagkraft,K2 Benommenheit,K3 Anlauf,K4 Nachsetzen,K5 Zähigkeit,K6 Zweiter Atem,K7 Volle Härte,K8 Erstschlag,K9 Kampfgeist,Ka Steinsplitter,Kb Drehwurm,Kc Einsturz,Kd Scherbenfeld,Ke Kampfrausch,Kf Standfest',
    'D1 Starkes Gift,D2 Schleichendes Gift,D3 Schattenstart,D4 Salz in die Wunde,D5 Schwere Glieder,D6 Gnadenstoß,D7 Schattensprung,D8 Finstere Zone,D9 Rachegeist,Da Scharfe Klauen,Db Giftwolke,Dc Tiefer Abgrund,Dd Doppelpuls,De Krähenjagd',
    'M1 Dicker Panzer,M2 Rostfrei,M3 Verankert,M4 Gut gerüstet,M5 Schwerkraft,M6 Schmiedekunst,M7 Präzision,M8 Notpanzer,M9 Splitterpanzer,Ma Klingenregen,Mb Panzerbrecher,Mc Königshieb,Md Starker Magnet,Me Rückstau,Mf Wandelnde Festung',
    'R1 Drachenauge,R2 Drachenhaut,R3 Siegesflug,R4 Letzter Drache,R5 Jagdtrieb,R6 Furchterregend,R7 Drachentanz,R8 Meteorschauer,R9 Drachenwut,Ra Durchstoß,Rb Kettenpuls,Rc Schlachtruf,Rd Schuppenregen',
    'C1 Noch einmal,C2 Wissbegier,C3 Vielseitig,C4 Anpassung,C5 Trotz,C6 Zusammenhalt,C7 Nachschlag,C8 Alleskönner,C9 Aufwind,Ca Starrer Blick,Cb Widerhall,Cc Erschütterung,Cd Wilde Krallen,Ce Riesiger Bauchplatscher,Cf Große Fürsorge',
    'A1 Feenzauber,A2 Heilkunst,A3 Mitgefühl,A4 Feenlicht,A5 Bezaubernd,A6 Frühjahrsputz,A7 Schutzengel,A8 Feenreigen,A9 Überfluss,Aa Glücksstern,Ab Glitzerstaub,Ac Amors Pfeil,Ad Mondschein',
    'Nev Abenteuerlust,Nkw Unter Strom,Nlb Legendenjäger,Nrd Glückssträhne,Nau Spielernatur,Npe Feriengäste,Nbb Reiche Ernte,Nnz Zweite Chance,Nlv Frühstart,Nat Doppeltalent,Nsc Schillerglanz,Nan Filmreif,Nlg Goldrausch,Nxp Lerneifer,N3l Wachstumsschub,Nal Große Auswahl,Nri Siegprämie,New Ersatzbank,Nsh Mengenrabatt,Nbe Grüner Daumen,Nbo Extra süß,Nei Glückskind,Ns2 Stammkunde,Qm Mutationsknospe'
  ].join(',').split(',')) { const i = x.indexOf(' '), k = x.slice(0, i), o = LIST[k] || NEUT[k] || KNOSPE[k]; o.n = x.slice(i + 1); }
  const ohneName = o => o.n && o.d.startsWith(o.n + ': ') ? o.d.slice(o.n.length + 2) : o.d;
  // Mehrere gleiche Standard-Skills als ein Satz: 3 × +5 % Schaden = +15 % Schaden (Abklingzeit und Ausweichen höchstens 50 %)
  const SUM = { S1: [5, '+# % Schaden'], S2: [3, '−# % Abklingzeit', 50], S3: [5, '+# % KP'], S4: [3, '+# % Ausweichchance', 50], S5: [20, 'Schilde halten # % länger'], S6: [5, '+# Reichweite'], S7: [5, '+# % Lauftempo'], S8: [2, '+# % Volltrefferchance'], S9: [10, '+# % Volltrefferschaden'] };
  const text = (k, n) => SUM[k] ? SUM[k][1].replace('#', Math.min(SUM[k][0] * n, SUM[k][2] || 1e9)) : LIST[k] ? LIST[k].d : '';
  const TYP_SK = { fire: 'F1', water: 'W1', ice: 'W1', electric: 'E1', psychic: 'Y1', dark: 'D1', grass: 'P1', fairy: 'A1', fighting: 'K1' }; // stärken den Typ-Effekt. Hat ihn ein Pokémon eines anderen Typs (Mutation), wirkt der Typ-Effekt auch bei ihm
  const has = (f, k) => (f && f.sk && f.sk[k]) || 0;

  // Feste Werte auf der Karte (vor makeFighter). skv = { farblos: Farblos-Pokémon im Team, stufe, zweige: andere begonnene Zweige }
  function card(c) {
    const s = c.sk, v = c.skv || {}, q = k => s[k] || 0, x = { ...c }, mul = (k, m) => { if (m !== 1) x[k] = (x[k] || 1) * m; };
    const z = 1 + 0.03 * (q('C8') ? v.zweige || 0 : 0);
    mul('dmgMul', (1 + 0.05 * q('S1')) * z); mul('hpMul', (1 + 0.05 * q('S3')) * z); mul('cdTrain', Math.max(0.5, 1 - 0.03 * q('S2'))); mul('walkUp', 1 + 0.05 * q('S7'));
    const add = (q('K5') ? Math.max(1, c.level || 1) : 0) + (q('C6') ? (v.farblos || 1) * Math.floor((v.stufe || 0) / 10) : 0); if (add) x.hpAdd = (x.hpAdd || 0) + add;
    if (q('F7')) x.burnPct = Math.max(x.burnPct || 0, 0.06);
    return x;
  }
  // Attacke anpassen (einmal je Kampf). k = Typ der Attacke
  const R = (v, m) => Math.round(v * m * 10) / 10, ZONE = new Set(['zone']), FLAECHE = new Set(['aoe', 'zone', 'multi', 'volcano', 'boom']);
  const KLAUEN = new Set(['Schattenklaue', 'Drachenklaue', 'Finsterkralle', 'Kratzfurie']); // Scharfe Klauen und Wilde Krallen: beim Finsternis- bzw. Farblos-Pokémon, egal welchen Typ die Attacke hat
  const SCHLAG = /schlag|hieb/i; // Schlagkraft zählt nach dem Namen, auch bei Attacken anderer Typen (Feuerschlag, Rankenhieb, Raumschlag)
  function def(d0, k, c) {
    const s = c.sk; if (!s) return d0; const q = n => s[n] || 0; let d = { ...d0, k }; const N = d.n, grow = m => { for (const f of ['r', 'sr', 'lr', 'spread']) if (typeof d[f] === 'number') d[f] = R(d[f], m); if (d.final) d.final = { ...d.final, r: R(d.final.r, m) }; };
    const zone = d.arch === 'zone' && isFinite(d.dur), longer = u => { const o = d.dur; d.dur = o + u; if (!d.perTick && !d.storm) d.mult = (d.mult ?? 1) * d.dur / o; }; // Takt und Schaden je Takt bleiben gleich
    if (q('S6') && !d.self && !d.dash) d.rangeUp = 5 * q('S6');
    if (q('S5')) { const m = 1 + 0.2 * q('S5'); if (d.bubble) d.bubble *= m; if (d.selfShield) d.selfShield *= m; }
    if (q('F3') && FLAECHE.has(d.arch)) grow(1.1);
    if (q('F9')) { if (N === 'Feuersturm') d.wander *= 1.2; if (N === 'Feuerwirbel') d.move = 20; /* steht sonst still */ if (N === 'Feuersturm' || N === 'Feuerwirbel') d.r = R(d.r, 1.2); }
    if (q('Fa') && N === 'Glut') d.sx = 'splash'; if (q('Fb') && N === 'Flammenwurf') d.sweep = 0.45;
    if (q('Fc') && N === 'Hitzewelle') { d.r = R(d.r, 1.5); d.delay += 0.3; } if (q('Fd') && N === 'Glutfalle') d.sx = 'teppich'; if (q('Fe') && N === 'Flammenmähne') d.sx = 'spur';
    if (q('W2')) { if (d.knock) d.knock *= 1.25; if (d.pull) d.pull *= 1.25; if (d.final && d.final.knock) d.final = { ...d.final, knock: d.final.knock * 1.25 }; }
    if (q('W6') && d.arch === 'beam') d.w *= 1.15; if (q('W9') && (N === 'Aquaknarre' || N === 'Hydrokanone')) d.sx = 'prall';
    if (q('Wa') && N === 'Hydropumpe') d.pileUp = 0.2; if (q('Wb') && N === 'Surfer') d.startN = 2; if (q('Wc') && N === 'Krabbhammer') d.sx = 'krabbe'; if (q('Wd') && N === 'Hagelschauer') { d.cnt += 3; d.hunt = true; }
    if (q('P2')) { if (typeof d.root === 'number') d.root *= 1.25; else if (d.root) d.rootT = 0.75; } if (q('P6') && zone) longer(1);
    if (q('Pa') && N === 'Riesenblüte') d.sx = 'bloom'; if (q('Pb') && N === 'Käfergebrumm') d.cdPlus = 1.5; if (q('Pc') && N === 'Silberhauch') d.sx = 'dust'; if (q('Pd') && N === 'Dornensaat') d.zwei = true; if (q('Pf') && N === 'Solarstrahl') d.sx = 'fleck';
    if (q('E9') && N === 'Kettenblitz') d.zurueck = true; if (q('Ea') && N === 'Donnerwelle') d.sx = 'ueber'; if (q('Eb') && N === 'Lähmfeld') d.vsPara = 1.5; if (q('Ec') && N === 'Gewittersturm') d.tick *= 0.75; if (q('Ed') && N === 'Spannungsfalle') d.sx = 'kurz';
    if (q('Y2')) { if (d.floatFor) d.floatFor *= 1.5; if (d.levitate) d.levitate *= 1.5; }
    if (q('Ya') && N === 'Psystrahl') d.prism = 0.4; if (q('Yb') && N === 'Gedankenwelle') d.r = R(d.r, 1.25); if (q('Yc') && N === 'Schwebebann') d.slamR = 45; if (q('Yd') && N === 'Barriere') d.bubMir = true;
    if (q('K1') && SCHLAG.test(N)) { d.mult = (d.mult ?? 1) * 1.5; if (d.knock > 0) d.knock *= 1.5; } if (q('K2')) { if (d.stun) d.stun *= 1.25; if (d.stunFor) d.stunFor *= 1.25; } if (q('K3') && d.dash) d.dashUp = 20;
    if (q('Ka') && N === 'Steinwurf') d.sx = 'geroell'; if (q('Kb') && N === 'Wirbeltritt') d.echo = { n: 2, gap: 0.3, r: 1, m: 0.5 }; if (q('Kc') && N === 'Pfeilerschlag') d.kipp = true; if (q('Kd') && N === 'Spitzsteine') d.sx = 'feld';
    if (q('D8') && zone) longer(d.dur * 0.1); if (q('Da') && KLAUEN.has(N)) d.full = (d.full || 0) + 0.25; if (q('Db') && N === 'Giftspitzen') d.sx = 'wolke'; if (q('Dc') && N === 'Abgrundriss') d.abyss = 0.2; if (q('Dd') && N === 'Finsterpuls') d.echo = { n: 1, gap: 1, r: 1, m: 0.5 }; if (q('De') && N === 'Krähenschwarm') d.hunt = 'ziel';
    if (q('Ma') && N === 'Schwertregen') { d.gap = (d.cnt - 1) * d.gap / d.cnt; d.cnt += 1; d.seek = 1; } if (q('Mb') && N === 'Stahlstrahl') { d.w *= 1.25; d.pierceSh = true; } if (q('Mc') && N === 'Königsklinge') d.sx = 'rund'; if (q('Md') && N === 'Magnetbombe') { d.r = R(d.r, 1.3); d.sog = { ...d.sog, r: R(d.sog.r, 1.3) }; }
    if (q('Mf') && d.fort) d.fort = { ...d.fort, slow: -0.4, ram: 0.35 }; // Wandelnde Festung: läuft 40 % schneller, rammt in skStep
    if (q('R8') && N === 'Draco Meteor') d.cnt += 1; if (q('Ra') && N === 'Drachenstoß') d.stoss = 0.1; if (q('Rb') && N === 'Drachenpuls') d.sx = 'puls'; if (q('Rc') && N === 'Drachenbrüllen') { d.rallyAll = true; d.rallyDur = 5; } if (q('Rd') && N === 'Schuppenfalle') d.sx = 'mine';
    if (q('C7') && k === 'normal' && melee(d)) d.startN = Math.max(2, d.startN || 0); if (q('C9') && (N === 'Wirbelwind' || N === 'Orkanfedern')) { d.r = R(d.r, 1.35); d.sx = 'heben'; }
    if (q('Ca') && N === 'Lähmblick') { d.r = R(d.r, 1.5); d.sx = 'blick'; } if (q('Cb') && N === 'Schallwelle') d.echo = { n: 1, gap: 0.5, r: 1, m: 0.6 }; if (q('Cc') && N === 'Riesenstampfer') d.stun = 1; if (q('Cd') && KLAUEN.has(N)) { d.vtUp = 1; d.miss = 0.1; } if (q('Ce') && N === 'Bauchplatscher') d.sx = 'beben'; if (q('Cf') && N === 'Fürsorge') { d.allyN = 3; d.allyHeal *= 0.5; }
    if (q('A2')) for (const f of ['heal', 'healPer', 'allyHeal', 'teamHeal']) if (d[f]) d[f] *= 1.2;
    if (q('Aa') && N === 'Sternenregen') d.starLuck *= 2; if (q('Ab') && N === 'Feenstaub') d.glitz = true; if (q('Ac') && N === 'Herzschuss') d.sx = 'herz'; if (q('Ad') && N === 'Mondsegen') d.moon = 0.03;
    return d;
  }

  // Wirkt ein Skill auf eine bestimmte Attacke? Nur für die Anzeige (TMs, Vergleich). 2 = genau auf diese, 1 = auf jede Attacke des Trägers, 0 = gar nicht.
  // d = Grundwerte der Attacke mit ihrem Typ k, txt = ihre Beschreibung (battle.js, describe) für diesen Träger, eigen = der Träger hat den Typ der Attacke, hat = { Skill: Anzahl } des Trägers
  // Alles, was def() ändert, erkennt es von selbst. Neue Skills, die erst im Kampf wirken (sk… unten), hier eintragen
  const JEDE = new Set(['S1', 'S2', 'S8', 'S9', 'F4', 'F6', 'W4', 'W7', 'W8', 'P4', 'K4', 'K7', 'K9', 'E4', 'E7', 'Y4', 'D4', 'D6', 'M4', 'M6', 'M7', 'R3', 'R4', 'R5', 'R9', 'C5', 'C8']);
  const istNass = k => k === 'water' || k === 'ice', heilt = /heilt/i;
  // Im Kampf gemessen (Schaden als Fläche, skWipe), v911: Attacken mit anderer Form, die trotzdem als Fläche zählen, und Flächen, die nichts wegwischen
  const AUCH_FLAECHE = new Set(['Eisspeer', 'Loderklinge', 'Schattenfesseln', 'Hydrokanone', 'Aurasphäre', 'Magnetsalve', 'Spiegelblase', 'Urteilskraft', 'Schemenriss', 'Elektroball', 'Überwurf', 'Schaufler', 'Walzer', 'Drachenflug']);
  const AUCH_WISCH = new Set(['Hydrokanone', 'Aurasphäre', 'Magnetsalve', 'Urteilskraft', 'Schemenriss', 'Zeitenlärm', 'Raumschlag', 'Lawinenkugel', 'Elektroball', 'Überwurf', 'Schaufler']);
  const OHNE_WISCH = new Set(['Feuersturm', 'Überschallknall', 'Flammenwand', 'Auroraschleier', 'Pilzspore', 'Bizarroraum', 'Drachenglut', 'Sanktionskern', 'Rückenwind']);
  const NUR = {
    F2: (d, x) => /(^|[^a-zäöü])verbrennt/i.test(x), E2: (d, x) => /(^|[^a-zäöü])lähmt(?! \d)/i.test(x) && !d.charm, D2: (d, x) => /vergiftet|gift/i.test(x), Y5: (d, x) => /verwirrt/i.test(x), Wf: (d, x) => /friert (?!oft)|frieren/i.test(x),
    We: d => istNass(d.k), Wg: d => istNass(d.k), P9: d => d.k === 'grass', Pe: d => d.k === 'grass', E6: d => d.k === 'electric', Y6: d => d.k === 'psychic', Y9: d => d.k === 'psychic', K8: d => d.k === 'fighting', R1: d => d.k === 'dragon', R7: d => d.k === 'dragon',
    C1: d => d.k === 'normal' && !d.blades && !d.wind && !d.aura && !['magsalve', 'mirror', 'hand', 'taunt'].includes(d.arch), C3: (d, x, eigen) => !eigen, D8: d => FLAECHE.has(d.arch) ? !d.blades : AUCH_FLAECHE.has(d.n), A6: d => FLAECHE.has(d.arch) ? !OHNE_WISCH.has(d.n) : AUCH_WISCH.has(d.n),
    P7: (d, x) => /heilt.*dich/i.test(x), A3: (d, x) => heilt.test(x), Ye: (d, x) => d.k === 'psychic' && heilt.test(x)
  };
  NUR.F7 = NUR.F2; NUR.D5 = NUR.D2; NUR.Y7 = NUR.Y5; NUR.A4 = NUR.A9 = NUR.A3;
  const OHNE_SCHADEN = new Set(['hand', 'taunt']);
  function trifft(s, d, txt, eigen, hat) {
    if (OHNE_SCHADEN.has(d.arch) && JEDE.has(s) && s !== 'S2' && s !== 'F6' && s !== 'R9' && s !== 'W7') return 0;
    if (JEDE.has(s)) return 1;
    if (s === TYP_SK[d.k] && s !== 'K1') return d.typeP !== 0 && d.typeP !== 1 && d.arch !== 'blaze' && !(d.k === 'electric' && d.para === 1) && !(d.k === 'fire' && d.burnAlways) ? 2 : 0;
    if (NUR[s] && NUR[s](d, txt, eigen)) return 2;
    return JSON.stringify(def(d, d.k, { sk: { [s]: 1 } })) !== JSON.stringify(def(d, d.k, { sk: {} })) ? 2 : 0;
  }
  // Beschreibung für genau diese Attacke: Hat sie eine eigene Chance auf ihren Typ-Effekt (Glut 50 %), stimmt „50 statt 33 %“ nicht
  const textAuf = (s, n, d) => s === TYP_SK[d.k] && d.typeP > 0 && d.typeP < 1 ? text(s, n).replace('50 statt 33', Math.min(100, Math.round(d.typeP * 100) + 17) + ' statt ' + Math.round(d.typeP * 100)) : text(s, n);

  // ---------- Wirkung im Kampf: Methoden für Sim. H = Helfer aus battle.js ----------
  const FLAMMEN = { k: 'fire', tier: 2, arch: 'zone', dur: 3, tick: 0.5, perTick: true, mult: 0.2, burnAlways: true, typeP: 0, vis: 'zFlames' }; // Flammenspur und Brandfleck: gleiches Aussehen; Brandfleck brennt nur 2 s (v633) und macht 5 statt 20 % je Takt (v904)
  const RAM = { n: 'Wandelnde Festung', k: 'metal', tier: 2, arch: 'aoe', knock: 10, typeP: 0 }, RAM_T = 0.5, RAM_R = 30; // alle 0,5 s jeder Gegner, der so nah ist
  const LATE = 0.3, LATE_T = 3, WACHS_T = 10, WACHS_MAX = 0.4, SPUR_R = 13, SPUR_D = 9;
  const melee = d => d.arch === 'melee' || d.arch === 'dashline' || d.arch === 'runblade' || d.arch === 'zigzag' || !!d.dash;
  function install(Sim, H) {
    const { dist, ell, BOOST, boosted, atk, fxDur, sameType, CHAIN } = H, P = Sim.prototype;
    const near = (sim, a, x, y, r, not) => sim.foesOf(a).filter(f => f !== not && !f.sh && ell(f.x, f.y, x, y) <= r).sort((p, q) => ell(p.x, p.y, x, y) - ell(q.x, q.y, x, y));
    const stun = (sim, f, s) => { if (!f.alive || sim.magOn(f)) return; const u = sim.t + s; f.st.stun = Math.max(f.st.stun || 0, u); f.st.root = Math.max(f.st.root || 0, u); f.dash = null; };
    Object.assign(P, {
      skSteel(f, s) { const m = 1 + 0.2 * has(f, 'S5'); f.st.steel = Math.max(f.st.steel || 0, this.t + (s || (has(f, 'M2') ? 6 : 4)) * m); },
      skShove(f, from) { f.st.boost = { from: boosted(f, this.t) ? f.st.boost.from : from ?? this.t, until: (from ?? this.t) + BOOST.dur }; },
      // Zustände, die gar nicht erst wirken: W3 (Verbrennung), Y3 (25 %, je Zeitpunkt ein Wurf)
      skState(f) {
        const no = has(f, 'W3'), y3 = has(f, 'Y3'); if (!no && !y3) return; const sim = this, v = { ...f.st }, st = {}; let rt = -1, ok = true;
        const roll = () => { if (!y3) return true; if (rt !== sim.t) { rt = sim.t; ok = sim.rnd() >= 0.25; } return ok; };
        for (const k in v) st[k] = v[k];
        for (const k of ['slow', 'para', 'root', 'stun', 'frost', 'iced']) Object.defineProperty(st, k, { enumerable: true, get: () => v[k], set: x => { if (!(x > sim.t) || x <= (v[k] || 0) || (v[k] || 0) > sim.t || roll()) v[k] = x; } });
        for (const k of ['burn', 'poison', 'fear']) Object.defineProperty(st, k, { enumerable: true, get: () => v[k], set: o => { if (!o || (!(k === 'burn' && no) && ((v[k] && v[k].until > sim.t) || roll()))) v[k] = o; } });
        Object.defineProperty(st, 'conf', { enumerable: true, get: () => v.conf, set: x => { if (!x || v.conf || roll()) v.conf = x; } });
        f.st = st;
      },
      // Einmal je Schritt: Kampfbeginn, Takt der Feen
      skStart() {
        this.skBegun = true; const t = this.t, own = this.alive();
        for (const tm of new Set(own.map(f => f.team))) { const a = own.find(f => f.team === tm && has(f, 'P8')); if (a) { const L = this.foesOf(a); if (L.length) { const f = L[Math.floor(this.rnd() * L.length)]; f.st.root = Math.max(f.st.root || 0, t + 2 * (has(a, 'P2') ? 1.25 : 1)); this.events.push({ e: 'vine', f, x: f.x, y: f.y, t }); } } }
        for (const a of own) if (has(a, 'A7')) { const L = own.filter(f => f !== a && f.team === a.team && !(f.st.bubble > t)).sort((x, y) => dist(x, a) - dist(y, a)); if (L.length) { L[0].st.bubble = t + 8 * (1 + 0.2 * has(a, 'S5')); L[0].st.bubN = 1; this.events.push({ e: 'bubble', f: L[0], t }); } }
        this.a8 = t + 5;
      },
      skTick() {
        const t = this.t; if (!this.skBegun && t >= 0.5) this.skStart();
        if (this.skBegun && t >= this.a8) { this.a8 = t + 5; const own = this.alive(); for (const tm of new Set(own.map(f => f.team))) { const L = own.filter(f => f.team === tm), a = L.find(f => has(f, 'A8')); if (!a) continue; const n = L.filter(f => f.ck === 'fairy' || f.ck2 === 'fairy').length; for (const f of L) if (!this.skEins(f)) this.heal(f, Math.max(1, Math.round(f.maxHp * 0.01 * n))); } }
      },
      skStep(f) {
        const t = this.t, s = f.sk; if (f.st.poison && f.st.poison.until > t && has(f.st.poison.src, 'D5') && f.item !== 'boots') f.st.slow = Math.max(f.st.slow || 0, t + 0.3);
        if (f.seed && f.seed.until > t && f.seed.next <= t) { f.seed.next += 1; const a = f.seed.src, n = Math.max(1, Math.round(f.maxHp * 0.01 * (f.elite ? f.kpTeil || 0.25 : 1))), h = f.hp; this.hurt(f, n, 'seed', a); if (a.alive) this.heal(a, Math.max(0, h - Math.max(0, f.hp))); if (!f.alive) return; }
        if (f.iceBy && !(f.st.iced > t)) { const a = f.iceBy; f.iceBy = null; if (has(a, 'Wf') && this.isFoe(a, f)) { this.events.push({ e: 'shatter', f, x: f.x, y: f.y, t }); this.hurt(f, Math.max(1, Math.round(f.maxHp * 0.1 * (f.elite ? f.kpTeil || 0.25 : 1))), 'shatter', a); if (!f.alive) return; } } // Splittereis
        if (f.late && f.late.length && !f.sh) { while (f.late.length && f.late[0].at <= t) { const p = f.late.shift(); this.hurt(f, p.d, 'late', p.a); if (!f.alive) return; } } // Rückstau
        if (!s) return; const q = f.hp / f.maxHp;
        if (s.Ke && !f.ke) { f.ke = 1; f.rausch = Math.max(1, Math.round(f.maxHp * 0.1)); f.barrier = (f.barrier || 0) + f.rausch; f.barrierMax = Math.max(f.barrierMax || 0, f.barrier); }
        if (s.Pe && t - f.enterT >= WACHS_T * ((f.wachsN || 0) + 1)) { f.wachsN = (f.wachsN || 0) + 1; const w = f.wachs || 0; f.wachs = Math.min(WACHS_MAX, w + (this.env && this.env.wx && this.env.wx.k === 'sun' ? 0.1 : 0.05)); if (f.wachs > w) this.events.push({ e: 'wachs', f, x: f.x, y: f.y, p: f.wachs, t }); }
        if (s.P3 && !(f.p3 > t)) { f.p3 = t + 1; this.heal(f, Math.max(1, Math.round(f.maxHp * 0.01))); }
        if (s.F8 && !f.f8 && q < 0.2 && !f.sh) { const b = this.foesOf(f).sort((x, y) => dist(x, f) - dist(y, f))[0]; if (b) { f.f8 = true; this.skCastX(f, b, def({ tier: 3, k: 'fire', ...atk('fire', 3, 1) }, 'fire', f)); } }
        if (s.Mf && !(f.ramT > t)) { const fo = this.fortOn(f); if (fo && fo.ram) { f.ramT = t + RAM_T; for (const g of near(this, f, f.x, f.y, RAM_R)) if (this.hitUnit(f, g, f.dmg * fo.ram, RAM, { small: true, area: true, xs: true }) > 0) this.events.push({ e: 'mirHit', f, x: (f.x + g.x) / 2, y: (f.y + g.y) / 2, t, fort: true }); } }
        if (s.K6 && !f.k6 && q < 0.3) { f.k6 = true; this.skShove(f); f.st.bubN = Math.max(f.st.bubble > t ? f.st.bubN || 1 : 1, 1); f.st.bubble = Math.max(f.st.bubble || 0, t + 8 * (1 + 0.2 * (s.S5 || 0))); this.events.push({ e: 'bubble', f, t }); }
        if (s.M8 && !f.m8 && q < 0.2) { f.m8 = true; this.skSteel(f, 3); }
        if (s.Y8 && !f.y8 && q < 0.2) { const e = f.ejected; f.ejected = false; this.eject(f); if (f.ejected) { f.y8 = true; f.st.bubble = t + 8 * (1 + 0.2 * (s.S5 || 0)); f.st.bubN = 1; this.events.push({ e: 'bubble', f, t }); } f.ejected = e || false; }
        if (s.M9) { const o = f.m9 = f.m9 || {}; for (const k of ['shield', 'steel', 'bubble']) { const on = f.st[k] > t; if (o[k] && !on) { this.events.push({ e: 'splitter', f, x: f.x, y: f.y, r: 45, t }); for (const g of near(this, f, f.x, f.y, 45)) this.hitUnit(f, g, f.dmg * 0.6, { n: 'Splitterpanzer', k: 'metal', tier: 2, arch: 'aoe', typeP: 0 }, { small: true, area: true, xs: true }); } o[k] = on; } }
      },
      // zusätzliche Attacke, ohne die Abklingzeit zu ändern
      skCastX(a, b, d) { const k = a.k; a.k = d.k || a.k; this.launch(a, b, d); a.k = k; },
      skSpeed(f) {
        const t = this.t; let m = 1; if (has(f, 'E3') && t - f.enterT < 3) m *= 1.3; if (f.r7) m *= 1 + 0.02 * f.r7; if (f.ke === 1) m *= 1.2;
        if (this.slots.some(a => a && a.alive && a.sk && a.sk.M5 && this.isFoe(a, f) && dist(a, f) <= 35)) m *= 0.75; return m;
      },
      skCd(a) { const t = this.t; let m = 1; if (has(a, 'F6') && this.foesOf(a).some(f => f.st.burn && f.st.burn.until > t)) m *= 0.9; if (a.r9) m *= Math.max(0.5, Math.pow(0.9, a.r9)); return m; },
      // Einsatz: Volltreffer, erste Attacke, Zähler
      skCast(a, d) {
        const t = this.t, s = a.sk, k = d.k || a.k; if (!s) return d; const b = a.tgt;
        const p = 0.02 * (s.S8 || 0) + (s.E7 && b && b.st.para > t ? 0.1 : 0) + (s.M7 && a.st.steel > t ? 0.2 : 0) + (s.R1 && k === 'dragon' ? 0.08 : 0);
        if (p && !d.vt && this.rnd() < p) d = { ...d, vt: true };
        if (s.K8 && !a.k8 && k === 'fighting') { a.k8 = true; d = { ...d, first: true }; }
        if (d.sx === 'bloom' && a.bloomUp) d = { ...d, r: d.r * (1 + a.bloomUp), mult: d.mult * (1 + a.bloomUp) };
        if (a.wachs && k === 'grass') { const w = 1 + a.wachs; d = { ...d }; for (const f of ['r', 'sr', 'lr', 'spread', 'w']) if (typeof d[f] === 'number') d[f] *= w; if (d.final) d.final = { ...d.final, r: d.final.r * w }; } // Wachstum: Größe je Einsatz, Stärke in skDmg
        if (s.R7 && k === 'dragon') a.r7 = (a.r7 || 0) + 1;
        if (s.W7 && !((a.w7 = (a.w7 || 0) + 1) % 4)) for (const f of this.foesOf(a)) this.slow(a, f, 2);
        if (s.C1 && k === 'normal' && !d.blades && !d.wind && !d.aura && !['magsalve', 'mirror', 'hand', 'taunt'].includes(d.arch) && this.rnd() < 0.05) this.pending.push({ sk: 'again', at: t + 0.45, a, b, def: d });
        return d;
      },
      // E6: jede Elektro-Attacke im Ring verkürzt die Elektro-Attacken derer, die den Skill haben (höchstens die Hälfte je Einsatz)
      skSpark(a, d) {
        if ((d.k || a.k) !== 'electric') return;
        for (const f of this.slots) if (f && f.alive && has(f, 'E6')) {
          if (f.moves.length < 2) { if (f.k !== 'electric' || f.next === Infinity) continue; if (f === a) f.e6 = 0; if ((f.e6 || 0) + 0.2 > f.cd * 0.5) continue; f.e6 = (f.e6 || 0) + 0.2; f.next -= 0.2; } else for (const m of f.moves) {
            if (m.k !== 'electric' || m.next === Infinity) continue; const own = f === a && f.cur === m; if (own) m.e6 = 0; if ((m.e6 || 0) + 0.2 > m.cd * 0.5) continue; m.e6 = (m.e6 || 0) + 0.2; if (own) f.next -= 0.2; else m.next -= 0.2;
          }
        }
      },
      // Verwirrt: Chance und Ziel des Fehlschlags
      skConf(a) { return this.foesOf(a).some(f => has(f, 'Y5')) ? 0.65 : 0.5; },
      skConfAt(a) { if (!this.sides || !this.foesOf(a).some(f => has(f, 'Y7'))) return a; return this.alive().filter(f => f !== a && f.team === a.team && !f.sh).sort((x, y) => dist(x, a) - dist(y, a))[0] || a; },
      // Feenreigen: nimmt genau einen schlechten Zustand weg, den schlimmsten zuerst; false, wenn keiner da ist
      skEins(f) {
        const t = this.t, S = f.st; let k = ['stun', 'sleep'].find(k => S[k] > t) || ['fear', 'poison', 'burn', 'fluch'].find(k => S[k] && S[k].until > t) || (S.conf && 'conf') || ['para', 'root', 'slow', 'tired'].find(k => S[k] > t); if (!k) return false;
        S[k] = k === 'conf' ? false : ['fear', 'poison', 'burn', 'fluch'].includes(k) ? null : 0; if (k === 'stun') S.root = S.frost = S.iced = 0; /* Betäuben und Einfrieren halten zugleich fest, wie bei Lebenstau */ this.events.push({ e: 'cleanse', f, t, x: f.x, y: f.y }); return true;
      },
      skEvade(b) { const t = this.t, s = b.sk; let p = Math.min(0.5, 0.03 * (s.S4 || 0)); if (s.D3 && t - b.enterT < 2) p += 0.5; if (b.d9) p += 0.2 * b.d9.filter(u => u > t).length; return p > 0 && this.rnd() < p; },
      skEvaded(b) { if (has(b, 'D7')) this.skShove(b); },
      // Schadensfaktor eines Treffers
      skDmg(a, b, d, o) {
        const t = this.t, k = d.k || a.k, s = a.sk, q = b.st; let m = 1; if (b.dust > t) m *= 1.15; if (a.glow > t) m *= 1.1;
        if (b.sk) { if (b.sk.R2 && b.hp > b.maxHp * 0.7) m *= 0.85; if (b.adapt && b.adapt[k] > t) m *= 0.85; }
        if (!s) return m; const root = q.root > t || q.stun > t, hp = b.hp / b.maxHp;
        if (s.F4 && q.burn && q.burn.until > t) m *= 1.1; if (s.W4 && (q.slow > t || q.frost > t || q.iced > t)) m *= 1.1; if (s.P4 && root) m *= 1.1; if (s.K4 && root) m *= 1.1; if (s.E4 && q.para > t) m *= 1.1; if (s.Y4 && (q.conf || b.floatUntil > t)) m *= 1.1;
        if (s.D4 && q.poison && q.poison.until > t) m *= 1.1; if (s.D6 && hp < 0.3) m *= 1.2; if (s.D8 && o.area) m *= 1.1; if (s.M4 && (a.st.steel > t || a.st.shield > t || a.st.bubble > t)) m *= 1.1;
        if (s.R4 && this.sides && !this.slots.some(f => f && f !== a && f.alive && f.team === a.team)) m *= 1.25; if (s.R5 && hp > 0.7) m *= 1.15; if (a.wachs && k === 'grass') m *= 1 + a.wachs; if (a.r7) m *= 1 + 0.02 * a.r7; if (a.r3 > t) m *= 1.1; if (a.r9) m *= 1 + 0.15 * a.r9;
        if (s.C3 && !(a.ck === 'normal' || a.ck2 === 'normal' ? k === 'normal' : sameType(k, a.ck) || a.ck2 && sameType(k, a.ck2))) m *= 1.2; /* durch eine Mutation auch bei anderen Typen: dann zählt deren eigener Typ */ if (s.C5 && a.weak && a.weak.includes(b.type)) m *= 1.3; if (a.k9) m *= 1 + 0.03 * a.k9; if (d.first) m *= 1.5; if (d.vsPara && q.para > t) m *= d.vsPara;
        return m;
      },
      skVt(a) { const s = a.sk; return 0.1 * (s.S9 || 0) + (s.K7 ? 0.25 : 0); },
      // Nach einem Treffer. o.xs: Folgetreffer eines Skills, lösen nichts Weiteres aus
      skHit(a, b, d, D, o) {
        const t = this.t, k = D.k || a.k, s = a.sk, z = b.sk, x = (f, m, e) => this.hitUnit(a, f, a.dmg * (D.mult ?? 1) * m, { ...D, sx: null }, { small: true, xs: true, ...e });
        if (z && !o.xs) {
          if (z.K9 && this.once(a, 'k9x', b)) b.k9 = Math.min(15, (b.k9 || 0) + 1); if (z.C4) (b.adapt = b.adapt || {})[k] = t + 5;
          if (melee(D) && a.alive && !this.magOn(a)) { if (z.F5 && this.rnd() < 0.25) this.burnUp(a, b); if (z.E5 && this.rnd() < 0.25) this.paralyze(a, undefined, b); if (z.A5 && this.rnd() < 0.2) a.st.conf = true; if (z.P5) { const r = Math.max(1, Math.round(d * 0.1)); this.events.push({ e: 'thorns', a, b, d: r, t }); this.hurt(a, r, 'thorns', b); } }
        }
        if (!s || o.xs) return;
        if (s.P9 && k === 'grass' && b.alive) { const on = b.seed && b.seed.until > t; b.seed = { src: a, until: t + 5.05, next: on ? b.seed.next : t + 1 }; }
        if (s.We && o.fx && (k === 'water' || k === 'ice') && b.alive && !this.magOn(b) && !(b.st.burn && b.st.burn.until > t) && this.rnd() < 0.33) this.burnUp(b, a, true); // Siedewasser: gewürfelt je Treffer. Brennt 3 s, weitere Treffer verlängern nicht (v591)
        if (s.W8 && b.alive && (b.st.slow > t) && this.once(a, 'w8x', b) && this.rnd() < 0.1) this.iceUp(b, 1);
        if (s.Y9 && k === 'psychic' && b.alive && this.once(a, 'y9x', b) && this.rnd() < 0.3) this.pending.push({ sk: 'hall', at: t + 5, a, b, dmg: d * 0.5, def: { n: 'Nachhall', k: 'psychic', tier: 2, arch: 'echo', typeP: 0 } });
        if (s.Wg && (k === 'water' || k === 'ice') && b.alive && !this.magOn(b)) { const still = b.flowT > t; if (!still) b.flowT = t + 0.6; this.delayAll(b, 0.3, still); } // Strömung: jeder Treffer, die Zahl steht höchstens alle 0,6 s da
        if (s.M6 && D.vt) this.skSteel(a); if (D.first) stun(this, b, 1.5);
        switch (D.sx) {
          case 'splash': for (const f of near(this, a, b.x, b.y, 50, b).slice(0, 2)) x(f, 0.6, { fx: 1 }); break;
          case 'geroell': for (const f of near(this, a, b.x, b.y, 45, b)) x(f, 0.6); break;
          case 'krabbe': for (const f of near(this, a, a.x, a.y, 50, b)) x(f, 0.6); break;
          case 'rund': for (const f of near(this, a, a.x, a.y, 40, b)) if (x(f, 1) > 0) stun(this, f, D.stun || 1); break;
          case 'prall': if (a.w9t !== t) { a.w9t = t; const f = near(this, a, b.x, b.y, 90, b)[0]; if (f) this.pending.push({ sk: 'treff', at: t + 0.2, a, b: f, m: 0.5, def: D }); } break;
          case 'ueber': for (const f of near(this, a, b.x, b.y, 70, b).slice(0, 2)) if (x(f, 0.6) > 0 && f.alive) { this.paralyze(f, undefined, a); stun(this, f, D.stun || 0.5); } break;
          case 'puls': for (const f of near(this, a, b.x, b.y, 45, b)) x(f, 0.3, { area: true }); break;
          case 'dust': b.dust = t + 0.7; break;
          case 'heben': if (this.once(a, 'c9x', b) && this.rnd() < 0.4) { this.float(b, 1); this.events.push({ e: 'lifted', f: b, t, x: b.x, y: b.y }); } break;
          case 'blick': if (b.alive && b.st.para > t) this.delayAll(b, 0.5); break;
          case 'herz': { const l = dist(a, b) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l; this.foesOf(a).filter(f => { const rx = f.x - b.x, ry = f.y - b.y, q = rx * ux + ry * uy; return f !== b && q > 0 && q < 100 && Math.abs(rx * uy - ry * ux) <= 14; }).sort((p, q) => dist(p, b) - dist(q, b)).slice(0, 2).forEach(f => x(f, 1, { fx: 1 })); break; }
        }
      },
      // ausgelöste Falle
      skTrap(a, f, d, z) {
        const t = this.t, x = z.x, y = z.y, hit = (g, m) => this.hitUnit(a, g, a.dmg * d.mult * m, { ...d, sx: null }, { small: true, xs: true, area: true });
        if (d.sx === 'teppich') this.skZone(a, { n: d.n, k: 'fire', tier: 2, arch: 'zone', dur: 3, tick: 0.5, mult: 0.6, burnAlways: true, typeP: 0, vis: 'zLava', under: true }, x, y, 26);
        else if (d.sx === 'wolke') this.skZone(a, { n: d.n, k: 'dark', tier: 2, arch: 'zone', pool: true, gift: 1, dur: 3, tick: 1, mult: 0, vis: 'zSludge' }, x, y, 33);
        else if (d.sx === 'feld') { for (const g of near(this, a, x, y, 45, f)) if (hit(g, 1) > 0) stun(this, g, d.stunFor || 2); }
        else if (d.sx === 'mine') for (const g of near(this, a, x, y, 45, f)) hit(g, 1);
        else if (d.sx === 'kurz') for (const g of near(this, a, x, y, 55, f)) if (hit(g, 0.6) > 0 && g.alive) this.paralyze(g, undefined, a);
      },
      // Flammenspur: solange Flammenmähne läuft, kommt alle SPUR_D ein Stück dazu; wer steht, hält das letzte am Brennen
      skSpur(z) {
        const t = this.t, a = z.a, l = a.spur; if (l && l.until > t && ell(z.x, z.y, l.x, l.y) < SPUR_D) { l.until = t + FLAMMEN.dur; return; }
        this.skZone(a, { ...FLAMMEN, n: 'Flammenspur', spur: true, tick: 0.1 }, z.x, z.y, SPUR_R); a.spur = this.zones[this.zones.length - 1]; if (this.env) this.env.touch('fire', z.x, z.y, SPUR_R * 0.8, a);
      },
      // Schaden der Spur: überlappende Stücke zählen je Gegner nur einmal alle 0,5 s
      skSpurHit(z, foes) {
        const t = this.t, a = z.a, d = z.def, M = a.spurM = a.spurM || new Map();
        for (const f of foes) if (!(M.get(f) > t) && f.alive && !f.sh && ell(f.x, f.y, z.x, z.y) <= z.r) { M.set(f, t + 0.5 - 1e-6); if (this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.25, small: true, quiet: true, area: true }) > 0 && f.alive && !this.magOn(f)) this.burnUp(f, a); }
        if (this.env && t >= (z.lit || z.t0 + 0.5)) { z.lit = t + 0.5; this.env.touch('fire', z.x, z.y, z.r * 0.8, a); }
      },
      // Rückstau: Teil des Schadens, der erst später kommt. Bruchteile sammeln sich an
      skLate(b, d, a) { const q = (b.lateQ || 0) + d * LATE, s = Math.min(d, Math.floor(q + 1e-9)); b.lateQ = q - s; if (s > 0) (b.late = b.late || []).push({ at: this.t + LATE_T, d: s, a }); return d - s; },
      // Kampfrausch endet mit dem ersten Schaden, den es selbst verursacht
      skCalm(a) { a.ke = 2; if (a.rausch > 0) a.barrier = Math.max(0, a.barrier - a.rausch); a.rausch = 0; },
      // Gedankenband
      skBand(f, by) { const t = this.t; if (!has(by, 'Ye') || f.bandT > t) return; f.bandT = t + 8; f.st.bubN = Math.max(f.st.bubble > t ? f.st.bubN || 1 : 1, 1); f.st.bubble = Math.max(f.st.bubble || 0, t + 8 * (1 + 0.2 * has(by, 'S5'))); this.events.push({ e: 'bubble', f, t }); },
      skZone(a, d, x, y, r) { const t = this.t, z = { def: d, a, x, y, r, t0: t, until: t + d.dur, next: t + 0.05 }; this.zones.push(z); this.events.push({ e: 'zone', z, t }); this.skWipe(a, x, y, r); },
      skWipe(a, x, y, r) { if (!has(a, 'A6')) return; for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i]; if (!this.isFoe(a, z.a) || z.attach || z.def.blades || ell(z.x, z.y, x, y) > r) continue; const S = z.wiped = z.wiped || new Map(); if (S.has(a) && S.get(a) === a.castN) continue; S.set(a, a.castN); if (this.rnd() < 0.5) { this.zones.splice(i, 1); this.events.push({ e: 'wiped', x: z.x, y: z.y, r: z.r, t: this.t }); } } },
      // Fläche hat getroffen (n Gegner)
      skArea(a, b, d, p, x, y, n) {
        const t = this.t; if (d.echo && !p.echo) for (let i = 1; i <= d.echo.n; i++) this.pending.push({ ...p, echo: i, at: t + d.echo.gap * i, def: { ...d, echo: null, first: false, r: d.r * d.echo.r, mult: d.mult * d.echo.m } });
        if (d.sx === 'bloom') a.bloomUp = Math.min(0.5, 0.1 * n);
        if (d.sx === 'beben' && this.rnd() < 0.33) this.pending.push({ sk: 'beben', at: t + 0.15, a, b, def: d }); // Riesiger Bauchplatscher: auch wenn er niemanden trifft
        if (d.sx === 'fleck') this.skZone(a, { ...FLAMMEN, n: 'Brandfleck', dur: 2, mult: 0.05 }, x, y, d.r);
        if (d.glitz) this.skZone(a, { n: d.n, k: 'fairy', tier: 2, arch: 'zone', dustOnly: true, dur: 3, tick: 0.5, mult: 0, vis: 'zScent' }, x, y, d.r);
        if (d.moon && a.alive) for (const f of this.alive()) if (f === a || (this.sides && f.team === a.team)) this.heal(f, Math.round(f.maxHp * d.moon), a, true);
      },
      // gezielte Einschläge: jeder sucht sich reihum einen Gegner (seek), Hagel zieht den Gegnern nach (hunt)
      skDrop(p) {
        const { a, def: d } = p, t = this.t; let x = p.x, y = p.y; const L = this.foesOf(a).filter(f => dist(f, a) <= d.range * 1.4);
        if (d.seek && L.length) { const f = L.sort((u, v) => (u.slot - v.slot))[p.i % L.length]; [x, y] = this.clampXY(f.x + (f.vx || 0) * d.fall * 0.8 + (this.rnd() - 0.5) * 10, f.y + (f.vy || 0) * d.fall * 0.8 + (this.rnd() - 0.5) * 8, 0.98); }
        else {
          const c = p.c; if (d.hunt === 'ziel' && L.length) { const f = L.reduce((m, f) => ell(f.x, f.y, c.x, c.y) < ell(m.x, m.y, c.x, c.y) ? f : m), mx = f.x + (f.vx || 0) * d.fall * 0.8, my = f.y + (f.vy || 0) * d.fall * 0.8, l = Math.hypot(mx - c.x, my - c.y) || 1, q = Math.min(l, 110 * d.gap); c.x += (mx - c.x) / l * q; c.y += (my - c.y) / l * q; } // Krähenschwarm: bleibt am nächsten Gegner dran, auch wenn einer fällt
          else if (d.hunt && L.length) { const mx = L.reduce((s, f) => s + f.x, 0) / L.length, my = L.reduce((s, f) => s + f.y, 0) / L.length, l = Math.hypot(mx - c.x, my - c.y) || 1, q = Math.min(l, 26 * d.gap); c.x += (mx - c.x) / l * q; c.y += (my - c.y) / l * q; }
          const w = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * d.r; x = c.x + Math.cos(w) * rr; y = c.y + Math.sin(w) * rr * 0.75;
        }
        this.events.push({ e: 'drop', def: d, k: p.k, drop: d.drop, x, y, t0: t, t1: t + d.fall });
        this.pending.push({ sub: true, at: t + d.fall, a, def: d.fullEach && !d.vt && this.rnd() < d.full ? { ...d, vt: true, vtc: p.vtc } : d, x, y });
      },
      skResolve(p) {
        const { a, b, def: d } = p, t = this.t;
        if (p.sk === 'drop') return this.skDrop(p);
        if (p.sk === 'hall') { if (b.alive && !b.sh) { this.events.push({ e: 'strike', def: d, vis: 'mindRing', k: 'psychic', x: b.x, y: b.y, r: 14, t, small: true }); this.hitUnit(a, b, p.dmg, d, { small: true, xs: true }); } return; }
        if (p.sk === 'treff') { if (b.alive && !b.sh) this.hitUnit(a, b, a.dmg * (d.mult ?? 1) * p.m, { ...d, sx: null }, { small: true, xs: true, fx: 1 }); return; }
        if (p.sk === 'again') { if (!a.alive || a.sh) return; const g = b && b.alive && !b.sh ? b : this.foesOf(a).sort((x, y) => dist(x, a) - dist(y, a))[0]; if (g) this.skCastX(a, g, { ...d, chargeT: 0 }); return; }
        if (p.sk === 'beben') { // so stark wie ein selbst eingesetztes Erdbeben, ändert keine Abklingzeit
          if (!a.alive || a.sh) return; const q = H.scoped({ tier: 4, k: 'fighting', ...atk('fighting', 4) }, 'fighting', a); this.skCastX(a, b, { ...q, mult: q.mult + this.rnd() * (q.multMax - q.mult) }); return;
        }
        if (p.sk === 'kipp') { // Säule kippt dorthin, wo die meisten Gegner stehen; nur Gegner, 30 % der max. KP
          const o = p.o, i = this.rocks.indexOf(o); if (i < 0) return; this.rocks.splice(i, 1); const len = 38 * 1.3, on = q => this.foesOf(a).filter(f => { const v = (f.x - o.x) * q; return v >= -4 && v <= len && Math.abs(f.y - o.y) <= 14; }), dir = on(1).length >= on(-1).length ? 1 : -1;
          this.events.push({ e: 'treefall', o: { ...o }, dir, t }); for (const f of on(dir)) { this.hurt(f, Math.max(1, Math.round(f.maxHp * 0.3 / (f.elite ? 4 : 1))), 'tree', a); stun(this, f, 0.5); } return;
        }
      },
      // K.o.: a hat b besiegt
      skKo(b, a, kind, D) {
        const t = this.t;
        if (this.sides) for (const f of this.alive()) if (f.team === b.team && f !== b && f.sk) { if (f.sk.D9) (f.d9 = f.d9 || []).push(t + 3); if (f.sk.R9) f.r9 = (f.r9 || 0) + 1; }
        if (!a || a === b || !a.alive || !a.sk || !this.isFoe(a, b)) return; const s = a.sk;
        if (s.R3) { this.skShove(a); a.r3 = a.st.boost.until; } if (s.R6) for (const f of near(this, a, a.x, a.y, 60)) if (!this.magOn(f)) { f.st.fear = { until: t + fxDur(f, 1), by: a }; this.events.push({ e: 'fear', f, t }); }
        if (s.Y6 && D && (D.k || a.k) === 'psychic' && (kind === 'hit' || kind === 'crit')) { const m = a.moves.find(m => m.def.n === D.n); if (m && m.next !== Infinity && a.next !== Infinity) { // halbe Abklingzeit weg, je Einsatz nur einmal (auch bei mehreren K.o.)
          const eins = a.moves.length < 2, akt = eins || a.cur === m, c = akt ? a : m, Y = a.y6 = a.y6 || {};
          if (c.next > t && !(Y[D.n] > t)) { Y[D.n] = c.next = Math.min(c.next, Math.max(t + 0.1, c.next - c.cd * this.skCd(a) / 2)); if (akt && !eins) m.next = c.next; }
        } }
        if (s.E8) { const g = this.foesOf(a).filter(f => dist(f, b) <= 110).sort((x, y) => dist(x, b) - dist(y, b))[0]; if (g) this.zipTo({ a, k: 'electric', def: s.E9 ? { ...CHAIN, zurueck: true } : CHAIN, done: [a], x: b.x, y: b.y, m: CHAIN.mult, n: 0 }, g); }
      },
      // Heilung: Ziel (A3), Überschuss (P7, A9), Feenlicht (A4)
      skHealTo(f, by) { return has(by, 'A3') ? this.alive().filter(g => !g.sh && (g === by || (this.sides && g.team === by.team))).reduce((m, g) => g.hp / g.maxHp < m.hp / m.maxHp ? g : m, f.alive ? f : by) : f; },
      skHealed(f, h, by) { // h = angekommene Heilung vor der Obergrenze
        const t = this.t, over = Math.max(0, h - (f.maxHp - f.hp)); if (has(by, 'A4') && h > over) f.glow = t + 3; if (!over) return;
        if (has(f, 'P7')) { const m = Math.round(f.maxHp * 0.25); if ((f.barrier || 0) < m) { f.barrier = Math.min(m, (f.barrier || 0) + over); f.barrierMax = Math.max(f.barrierMax || 0, f.barrier); } }
        if (has(by, 'A9') && !this.over9) { const g = this.foesOf(by).sort((x, y) => dist(x, f) - dist(y, f))[0]; if (g) { this.over9 = true; this.events.push({ e: 'overheal', f, b: g, d: over, t }); this.hurt(g, over, 'hit', by); this.over9 = false; } }
      }
    });
  }
  const api = { STD, LIST, NEUT, KNOSPE, TYP_SK, ohneName, text, trifft, textAuf, has, card, def, install, melee };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Skills = api;
})(typeof self !== 'undefined' ? self : this);
