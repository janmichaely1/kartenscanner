// Pokestory: Namen, Orte, Dinge und kurze Textbausteine.
(function (root) {
  'use strict';
  root.PS_DATEN = {
    namen: {
      m: ['Aldric', 'Bertram', 'Corvin', 'Dietmar', 'Edrik', 'Falk', 'Gerold', 'Hagen', 'Ingram', 'Jorin', 'Kaspar', 'Lennart', 'Merten', 'Nivard', 'Ottokar', 'Ragnar', 'Sander', 'Tillmann', 'Ulrik', 'Volkmar', 'Wendelin', 'Yorick', 'Ansgar', 'Borin', 'Emmerich', 'Gandolf', 'Hartwin', 'Isidor', 'Leander', 'Roderik'],
      f: ['Adelheid', 'Brida', 'Cunda', 'Dagny', 'Elsbeth', 'Frida', 'Gesa', 'Hedda', 'Ilva', 'Jorunn', 'Katrein', 'Liv', 'Mechthild', 'Nele', 'Oda', 'Petronella', 'Runa', 'Sunna', 'Thyra', 'Ursel', 'Vigdis', 'Walburga', 'Ylva', 'Zelda', 'Alma', 'Berengar', 'Edda', 'Gunda', 'Isolde', 'Marit'].filter(n => n !== 'Berengar')
    },
    amt: [['Hauptmann', 'Hauptfrau'], ['Vogt', 'Vögtin'], ['Müller', 'Müllerin'], ['Heiler', 'Heilerin'], ['Ritter', 'Ritterin'], ['Händler', 'Händlerin'], ['Schmied', 'Schmiedin'], ['Köhler', 'Köhlerin'], ['Jäger', 'Jägerin'], ['Magister', 'Magistra'], ['Fährmann', 'Fährfrau'], ['Abt', 'Äbtissin'], ['Wirt', 'Wirtin'], ['Kundschafter', 'Kundschafterin'], ['Glöckner', 'Glöcknerin'], ['Schreiber', 'Schreiberin'], ['Richter', 'Richterin'], ['Weber', 'Weberin']],
    // Name und Satz, mit dem das Kapitel beginnt
    orte: [
      ['Grauwacht', 'Grauwacht klebt am Fels wie ein altes Schwalbennest, und gegrüßt wird man hier erst, wenn feststeht, auf welcher Seite man steht.'],
      ['Moorhaven', 'Moorhaven steht auf Pfählen, und immer wenn das Wasser steigt, knarrt die ganze Stadt im Schlaf.'],
      ['Silberfurt', 'In Silberfurt ist das Silber seit zwei Generationen verbraucht, während der Stolz darauf noch lange reichen wird.'],
      ['Dornwall', 'Um Dornwall wächst eine Hecke, die höher ist als jede Mauer, und niemand weiß mehr, wen sie eigentlich draußen halten sollte.'],
      ['Eschenbruck', 'Eschenbruck besteht aus einer Brücke, zwei Wirtshäusern und mindestens drei Meinungen zu allem, was dort geschieht.'],
      ['Nebelstieg', 'Vierhundert Stufen führen hinauf nach Nebelstieg, und oben zählen die Leute mit, wer es schafft.'],
      ['Rabenhain', 'In Rabenhain läuten die Glocken nur, wenn jemand gestorben ist, und heute haben sie schon zweimal geläutet.'],
      ['Tiefenbronn', 'Tiefenbronn lebt von einem Brunnen, dessen Grund bisher noch kein Seil erreicht hat.'],
      ['Falkenried', 'Über Falkenried kreisen Schatten, und deshalb lernen die Kinder dort schon früh, beim Gehen nach oben zu sehen.'],
      ['Salzmark', 'In Salzmark knirscht einfach alles, von den Straßen über das Brot bis hin zu den Gesprächen.'],
      ['Wintertor', 'Wintertor bewacht den letzten Pass, hinter dem es, wie die Leute sagen, nur noch Wetter gibt.'],
      ['Aschfeld', 'Aschfeld wurde dreimal niedergebrannt und viermal wieder aufgebaut, das vierte Mal nur auf Vorrat.'],
      ['Lichterau', 'In Lichterau stellt jeder am Abend eine Kerze ins Fenster, denn wer es vergisst, bekommt vor dem Morgen Besuch.'],
      ['Hohenklamm', 'Hohenklamm hängt an Ketten über der Schlucht, und an das Schwanken gewöhnt man sich schneller als an die Stille darunter.'],
      ['Birkenwacht', 'Birkenwacht ist sauber und ausgesprochen freundlich, und trotzdem wird hier vor Sonnenuntergang jede einzelne Tür verriegelt.'],
      ['Eisenbrink', 'In Eisenbrink schlagen die Hämmer Tag und Nacht, und nur wenn sie einmal schweigen, laufen alle erschrocken auf die Straße.'],
      ['Mondsund', 'Mondsund liegt an einer Bucht, in der das Wasser nachts heller ist als der Himmel darüber.'],
      ['Krähenfels', 'Krähenfels hat keinen Friedhof, und wie du schnell merkst, gilt es als unhöflich, danach zu fragen.'],
      ['Weidenruh', 'Weidenruh sieht aus wie ein Ort, an dem nie etwas geschieht, und deshalb wundert es dich, wie viele Wachen am Tor stehen.'],
      ['Sturmhaube', 'In Sturmhaube gibt es keine Strohdächer mehr, weil der Wind sie alle geholt hat, eins nach dem anderen.'],
      ['Glutheim', 'Unter Glutheim ist die Erde warm, was die Leute dort im Winter für einen Segen halten und im Sommer für eine Drohung.'],
      ['Quellgrund', 'In Quellgrund entspringt ein Fluss, den alle nur den Ersten nennen, und wenn du nach dem zweiten fragst, wechseln sie das Thema.'],
      ['Steinfurt', 'Steinfurt wurde von Leuten gebaut, die Fremden misstrauten, und ihre Enkel haben seitdem nur die Türen vergrößert.'],
      ['Immergarten', 'In Immergarten blühen die Bäume auch bei Frost, und keiner der Gärtner möchte darüber sprechen, woran das liegt.']
    ],
    // Kapitelarten, die nicht mit dem Ort beginnen
    anfang: { karawane: ['Bis nach {O} sind es vierzehn Tage, und dazwischen liegt nichts als das Ödland.', 'Wer nach {O} will, muss durch das Ödland, und allein hat das schon lange niemand mehr versucht.'], traum: [''] },
    // Nominativ/Akkusativ, Dativ, es/sie, ihm/ihr
    dinge: [
      ['das Königssiegel', 'dem Königssiegel', 'es', 'ihm'], ['die Krone der Brüder', 'der Krone der Brüder', 'sie', 'ihr'], ['das erste Gesetzbuch', 'dem ersten Gesetzbuch', 'es', 'ihm'],
      ['die gläserne Laterne', 'der gläsernen Laterne', 'sie', 'ihr'], ['das Horn des Winters', 'dem Horn des Winters', 'es', 'ihm'], ['die Urne der Gründerin', 'der Urne der Gründerin', 'sie', 'ihr'],
      ['das Schwert ohne Scheide', 'dem Schwert ohne Scheide', 'es', 'ihm'], ['die Glocke von unten', 'der Glocke von unten', 'sie', 'ihr'], ['das Herz aus Bernstein', 'dem Herz aus Bernstein', 'es', 'ihm']
    ],
    x: {
      fluch: [
        { satz: 'Seit einem Monat wirft hier niemand mehr einen Schatten.', folge: 'Und wer seinen Schatten zu lange vermisst, der vergisst zuerst die Namen seiner Nachbarn und dann seinen eigenen.', zeichen: 'Obwohl die Mittagssonne genau über dem Markt steht, ist der Boden unter keinem einzigen Menschen dunkel.', ende: 'Gegen Abend werden die Schatten wieder lang, und die Kinder rennen vor ihren eigenen davon und kreischen vor Glück.' },
        { satz: 'Seit neun Nächten hat hier niemand mehr geschlafen.', folge: 'Nach der zwölften Nacht, so heißt es, wird aus diesem Wachsein etwas, aus dem man nicht mehr aufwachen kann.', zeichen: 'Die Leute stehen auf den Straßen herum wie Möbel, die jemand bei einem Umzug vergessen hat.', ende: 'Irgendwo in {O} schnarcht jemand, und die halbe Gasse steht vor seinem Fenster und weint vor Erleichterung.' },
        { satz: 'Seit dem letzten Vollmond brennt hier kein Feuer mehr.', folge: 'Weder in den Herden noch in der Schmiede will auch nur ein Funke halten, und der Winter kommt in diesem Jahr früh.', zeichen: 'Auf dem Markt schlägt jemand immer wieder Stahl auf Stein, aber die Funken gehen aus, bevor sie den Boden erreichen.', ende: 'In {O} springt eine Flamme von Kerze zu Kerze, als hätte sie sehr viel nachzuholen.' },
        { satz: 'Seit dem Erntefest bringt hier niemand mehr eine Lüge heraus.', folge: 'Sieben Ehen sind daran schon zerbrochen, und gestern hat es deswegen den ersten Mord gegeben.', zeichen: 'Auf der Straße halten sich fast alle den Mund zu, und wer doch spricht, der spricht leise und vorsichtshalber über das Wetter.', ende: 'Irgendwo in {O} lobt jemand eine versalzene Suppe, und nach einem Moment der Stille fangen alle an zu lachen.' }
      ],
      seuche: [
        { name: 'der graue Schlaf', satz: 'Die Kranken legen sich hin und werden grau wie Asche, und dann atmen sie nur noch dreimal in der Stunde.' },
        { name: 'das Glasfieber', satz: 'Die Haut der Kranken wird durchsichtig, zuerst an den Fingern und dann überall, bis man ihnen beim Fürchten zusehen kann.' },
        { name: 'die Stille', satz: 'Die Kranken hören zuerst nichts mehr, und dann hören sie auf zu sprechen, bis sie am Ende sogar das Essen vergessen.' }
      ]
    },
    kapitel: {
      dieb: { titel: ['Was in {O} fehlt', 'Der leere Sockel', 'Diebstahl in {O}'], weg: 'Du gehst nach {Z}, wo etwas verschwunden ist, das niemand hätte berühren können.', B: 'lot' },
      versch: { titel: ['Die leeren Betten von {O}', 'Wer nachts hinausgeht', 'Neun Türen'], weg: 'Du gehst nach {Z}, wo jeden Morgen mehr Betten leer stehen.', B: 'tok' },
      fluch: { titel: ['Der Fluch von {O}', 'Was {O} versprochen hat', 'Ein altes Wort'], weg: 'Du gehst nach {Z}, um das die Händler neuerdings einen Bogen machen.', B: 'omt' },
      belag: { titel: ['Der Ring um {O}', 'Vierzig Tage', 'Die Mauern von {O}'], weg: 'Du gehst nach {Z}, über dessen Mauern seit Wochen Rauch steht.', B: 'bjf' },
      verrat: { titel: ['Dein Name auf der Liste', 'Verrat in {O}', 'Drei Zeugen'], weg: 'Du gehst nach {Z}, wo man deinen Namen kennt, obwohl du noch nie dort gewesen bist.', B: 'ljs' },
      sage: { titel: ['Das Lied von {B}', 'Hinter dem letzten Pass', 'Wo {B} schläft'], weg: 'Du gehst nach {Z}, wo jemand Begleitung zu einem Wesen aus den alten Liedern sucht.', B: 'm' },
      seuche: { titel: ['Weißes Tuch an jeder Tür', 'Das Fieber von {O}', 'Wer zuerst krank wurde'], weg: 'Du gehst nach {Z}, wo weiße Tücher an den Türen hängen.', B: 'gsw' },
      turnier: { titel: ['Das Fest von {O}', 'Der letzte Ring', 'Sand und Lorbeer'], weg: 'Du gehst nach {Z}, wo gefeiert, gewettet und gekämpft wird.', B: 'bjk' },
      erbe: { titel: ['Das Haus auf dem Hügel', 'Ein Schlüssel aus {O}', 'Dein Erbe'], weg: 'Du gehst nach {Z}, denn von dort hat man dir einen Schlüssel geschickt.', B: 'omb' },
      karawane: { titel: ['Dreizehn Wagen', 'Die Straße nach {O}', 'Was im letzten Wagen liegt'], weg: 'Du schließt dich einer Karawane an, die durch das Ödland nach {Z} will.', B: 'emw' },
      traum: { titel: ['Der gute Tag', 'Ein Haus mit deinem Namen', 'Wach auf, {N}'], weg: 'Du gehst nach {Z}, weil alle, die von dort kommen, lächeln.', B: 'tk' },
      pakt: { titel: ['Die Unterschrift', 'Was {B} zusteht', 'Drei Nächte Frist'], weg: 'Du gehst nach {Z}, wo jemand behauptet, dass du ihm noch etwas schuldest.', B: 'ome' }
    },
    // Beutel: Name, Beschreibung, Farbe des Zeichens
    beutel: {
      seil: ['Seil aus Webarak-Faden', 'Es ist dünn wie eine Schnur und stärker als ein Ochse, und es riecht ein wenig nach Keller.'],
      laterne: ['Blaue Laterne', 'Sie brennt ohne Öl, und dafür wird es um sie herum immer etwas kühler.'],
      salbe: ['Tiegel mit Salbe', 'Sie zieht den Schmerz aus jeder Wunde und riecht nach Kiefernharz. Heilt einen verletzten Gefährten.'],
      beeren: ['Handvoll Sinelbeeren', 'Sie sind klein und sauer und genau richtig, wenn jemand Trost braucht. Heilt leichte Verletzungen.'],
      dietrich: ['Dietrich aus Bein', 'Wer immer ihn geschnitzt hat, kannte sich mit sehr alten Schlössern aus.'],
      kreide: ['Stück Bannkreide', 'Was man damit umkreist, überlegt es sich zweimal, den Kreis zu verlassen.'],
      dolch: ['Silberner Dolch', 'Er ist zu weich für einen echten Kampf, also muss er für etwas anderes gemacht worden sein.'],
      mantel: ['Mantel eines Boten', 'Er ist grau und trägt ein falsches Wappen, aber in den meisten Städten fragt niemand danach.'],
      ring: ['Siegelring', 'Das Wappen ist zerkratzt, und zwar mit Absicht und in großer Eile.'],
      glocke: ['Kleine Messingglocke', 'Sie klingt nur, wenn sie es für nötig hält.'],
      spiegel: ['Handspiegel', 'Er zeigt dich einen Atemzug zu spät.'],
      floete: ['Knochenflöte', 'Sie hat drei Töne, und beim dritten drehen sich Wesen um, die du noch gar nicht gesehen hast.'],
      rauch: ['Rauchkugel', 'Ein Wurf genügt, und für zehn Atemzüge gehört die Welt dir.'],
      gegengift: ['Fläschchen Gegengift', 'Es schmeckt bitter bis in die Zehen und hilft gegen die meisten Dummheiten beim Pilzesammeln. Heilt leichte Verletzungen.'],
      amulett: ['Amulett aus Horn', 'Jemand muss es sehr lange getragen haben, denn die Innenseite ist glatt wie ein Kiesel.'],
      brief: ['Versiegelter Brief', 'Er ist nicht an dich gerichtet, und das Siegel ist noch ganz, jedenfalls bis jetzt.'],
      buch: ['Angekohltes Tagebuch', 'Die letzten Seiten fehlen, aber die ersten sind schon schlimm genug.'],
      kompass: ['Eigensinniger Kompass', 'Er zeigt nicht nach Norden, sondern auf etwas, das sich bewegt.'],
      muenze: ['Münze ohne Kopf', 'Sie zeigt auf beiden Seiten eine Zahl, weil der König darauf vergessen werden wollte.'],
      feder: ['Schwere Feder', 'Sie fällt schneller, als eine Feder fallen sollte.'],
      salz: ['Säckchen Salz', 'Man braucht es für Suppe, für Wunden und für Türschwellen.'],
      kristall: ['Rauchiger Kristall', 'Wenn man ihn ans Ohr hält, hört man jemanden atmen.'],
      maske: ['Weiße Maske', 'Sie hat keinen Mund, und wer sie trägt, wird selten etwas gefragt.'],
      schluessel: ['Rostiger Schlüssel', 'Er ist zu groß für jede Tür, die du kennst.'],
      honig: ['Topf wilder Honig', 'Er ist gestohlen oder geschenkt oder beides, und kaum ein Wesen kann dem Duft widerstehen.'],
      netz: ['Beschwertes Netz', 'Es wurde von Leuten geknüpft, die Größeres fangen wollten als Fische.'],
      wuerfel: ['Gezinkte Würfel', 'Sie fallen gern auf die Sechs, aber sie fallen nicht gern auf.'],
      medaillon: ['Medaillon', 'Innen ist ein Bild von zwei Menschen, von denen einer herausgeschnitten wurde.'],
      samen: ['Schwarzer Samen', 'Er ist warm, und manchmal bewegt er sich.'],
      horn: ['Signalhorn', 'Ein Ton ruft Hilfe herbei, und zwei Töne rufen Zeugen.'],
      urkunde: ['Alte Urkunde', 'Darauf sind drei Unterschriften und vier Siegel, also eines zu viel.'],
      wein: ['Flasche dunkler Wein', 'Er ist älter als der Streit, wegen dem man ihn vergraben hat.'],
      stern: ['Splitter vom Himmel', 'Er ist nachts heller als am Tag und wird schwerer, wenn jemand lügt.'],
      kette: ['Gesprungene Kette', 'Das letzte Glied ist von innen aufgebogen.'],
      puppe: ['Stoffpuppe', 'Jemand hat ihr den Mund zugenäht, und jemand anderes hat ihn wieder geöffnet.'],
      wappen: ['Abgerissenes Wappen', 'Es öffnet Türen bei denen, die auf der richtigen Seite gekämpft haben.']
    },
    // im Kampf: Antwort, Ergebnis, Güte, Heilung
    kampfDing: {
      rauch: ['Du wirfst die Rauchkugel.', 'Es knallt, und alles um euch herum wird weiß, aber {W} braucht keine Augen, um zu wissen, wo {F} steht.', 2],
      netz: ['Du wirfst das Netz über {F}.', 'Die Gewichte schlagen auf, und die Maschen ziehen sich zu, sodass {F} nun gegen zwei Gegner auf einmal kämpfen muss.', 2],
      salbe: ['Du versorgst {W} mit der Salbe.', 'Du brauchst dafür nur drei schnelle Griffe, während {F} Luft holt, und danach steht {W} wieder fester auf den Beinen.', 0, 2],
      honig: ['Du zerschlägst den Honigtopf auf einem Stein.', 'Als der Duft aufsteigt, dreht {F} den Kopf danach um, und länger hat {W} gar nicht gebraucht.', 1],
      kreide: ['Du ziehst mit der Kreide einen Kreis um {F}.', 'Du rennst, so schnell du kannst, und die Kreide schreit über den Stein, aber als der Kreis sich schließt, zögert {F} vor der Linie.', 2],
      glocke: ['Du läutest die Messingglocke.', 'Sie gibt nur einen einzigen Ton von sich, und {F} hält inne, als hätte jemand seinen Namen gerufen.', 1],
      gegengift: ['Du gibst {W} das Gegengift.', '{W} schüttelt sich und sieht dich beleidigt an, aber immerhin ist sein Blick danach wieder klar.', 0, 1]
    },
    spurTyp: { Fire: 'angesengtes Gras', Water: 'eine Pfütze, wo es nicht geregnet hat', Grass: 'frische Triebe auf totem Holz', Lightning: 'dunkle Brandflecken im Stein', Psychic: 'Kiesel, die in einer Spirale liegen', Fighting: 'tiefe Abdrücke im festen Boden', Darkness: 'eine Fährte, die mitten auf der Wiese endet', Metal: 'feine Späne aus Eisen', Fairy: 'glitzernden Staub auf den Blättern', Dragon: 'eine Schuppe, groß wie eine Hand', Colorless: 'ein Büschel helles Fell' },
    // kleine Funde für Innenräume, falls die eigene Spur des Wesens dort nicht hinpasst
    fundTyp: { Fire: 'feinen Ruß in Form einer Pfote', Water: 'einen nassen Fleck, der einfach nicht trocknet', Grass: 'einen frischen Trieb, der aus trockenem Holz wächst', Lightning: 'winzige Brandflecken im Holz', Psychic: 'Kiesel, die in einer Spirale liegen', Fighting: 'eine tiefe Delle im harten Holz', Darkness: 'einen Schatten, der zu nichts gehört', Metal: 'feine Späne aus Eisen', Fairy: 'glitzernden Staub', Dragon: 'eine Schuppe, groß wie eine Hand', Colorless: 'ein Büschel helles Fell' },
    // Hauptsatz ohne Punkt, auch nach „und“ verwendbar
    typZeichen: { Fire: 'die Luft um es herum beginnt zu flimmern', Water: 'der Boden um es herum wird langsam nass', Grass: 'unter seinen Füßen richtet sich das Gras wieder auf', Lightning: 'dir stellen sich die Haare auf den Armen auf', Psychic: 'hinter deinen Augen beginnt ein leiser Druck', Fighting: 'der Boden zittert unter seinem Gewicht', Darkness: 'die Schatten ringsum rücken langsam zu ihm hin', Metal: 'jede seiner Bewegungen klingt wie gezogener Stahl', Fairy: 'es riecht auf einmal nach Regen im Mai', Dragon: 'alles, was Flügel hat, ist aus den Bäumen verschwunden', Colorless: 'es sieht dich an, als hätte es dich längst erwartet' },

    // ---------- Übergänge: verbinden die Folge der letzten Antwort mit der nächsten Szene und stehen vor deren erstem Satz ----------
    // zweiter Akt je Kapitelart: der erste Satz eröffnet die Suche, die anderen führen sie weiter
    suche: {
      dieb: ['Du fängst dort an, wo jede Suche anfangen sollte, nämlich bei dem, was niemand laut sagen möchte.', 'Mit jedem Gespräch wird dir klarer, dass hier jemand etwas verschweigt, und deshalb suchst du weiter.', 'Bis zum Abend bist du kaum klüger geworden, aber aufgeben willst du noch lange nicht.', 'Die Geschichte, die man dir in {O} erzählt, hat ein paar Lücken, und einer davon gehst du nun nach.'],
      versch: ['Du sprichst mit jedem, der einen der Verschwundenen gekannt hat, und am Ende hast du mehr Fragen als vorher.', 'Danach lässt dir die Sache keine Ruhe mehr, und so gehst du weiter von Tür zu Tür.', 'Noch immer weiß niemand, wohin sie gegangen sind, aber du hast das Gefühl, dass du näher kommst.', 'Du legst dir im Kopf zurecht, was du bisher weißt, und merkst, dass etwas Wichtiges noch fehlt.'],
      fluch: ['Von allein kommt so etwas nicht über einen Ort, und deshalb willst du zuerst herausfinden, wie es angefangen hat.', 'Je länger du bleibst, desto deutlicher spürst du es auch an dir selbst, und so beeilst du dich.', 'In {O} geht man dir inzwischen aus dem Weg, was dir die Suche nicht gerade erleichtert.', 'Noch ergibt das alles keinen Sinn, aber du bist dir sicher, dass jemand hier mehr weiß.'],
      belag: ['Nach ein paar Tagen hinter diesen Mauern hast du dich an das Warten gewöhnt, nur an den Hunger gewöhnst du dich nicht.', 'Draußen brennen ihre Feuer, und drinnen werden die Vorräte kleiner, ohne dass jemand laut darüber spricht.', 'Der nächste Tag beginnt so, wie der letzte aufgehört hat, nämlich mit einem Blick über die Mauer.', 'In {O} zählt man längst nicht mehr die Tage, sondern nur noch die Säcke im Speicher.'],
      verrat: ['Von nun an trägst du die Kapuze tief im Gesicht und fragst nur noch Leute, die nicht zu genau hinsehen.', 'Solange dein Bild an jeder Ecke hängt, bleibt dir nicht viel Zeit, und deshalb machst du sofort weiter.', 'Je mehr du über diese Nacht erfährst, desto weniger passt alles zusammen.', 'Du wechselst jeden Abend das Versteck und kommst der Wahrheit trotzdem nur langsam näher.'],
      sage: ['Noch am selben Tag brecht ihr auf, und bald ist {O} hinter euch nur noch ein Faden aus Rauch.', 'Der Weg wird steiler, und ihr sprecht nur noch miteinander, wenn es wirklich nötig ist.', 'Danach steigt ihr weiter, immer in die Richtung, in die auch das alte Lied zeigt.', 'Zwei Tage lang begegnet euch niemand, und mit jedem Schritt wird die Luft ein wenig dünner.'],
      seuche: ['Du bindest dir selbst ein Tuch vor den Mund und beginnst damit, die Kranken zu zählen.', 'Über Nacht sind wieder ein paar Tücher dazugekommen, und dir wird klar, wie wenig Zeit euch noch bleibt.', 'Du wäschst dir die Hände, bis sie brennen, und gehst dann wieder hinaus zu den Leuten.', 'Noch weiß niemand, wie sie sich ausbreitet, aber langsam erkennst du darin ein Muster.'],
      turnier: ['Bis zu deinem ersten Kampf bleibt noch etwas Zeit, und du nutzt sie, um dich auf dem Festplatz umzusehen.', 'Das Fest geht weiter, als wäre nichts gewesen, und je lauter die Musik wird, desto genauer siehst du hin.', 'Zwischen zwei Runden hast du Zeit zum Nachdenken, und das ist vielleicht mehr, als manchen hier recht ist.', 'Mit jeder Runde kennen mehr Leute deinen Namen, und nicht alle von ihnen lächeln dabei.'],
      erbe: ['Du bleibst fürs Erste, und das Haus scheint damit sehr zufrieden zu sein.', 'Am nächsten Tag tun alle im Haus so, als wäre nichts gewesen, und jemand hat dir wortlos die Tasse nachgefüllt.', 'Inzwischen kennst du die meisten Flure, und trotzdem verläufst du dich noch jeden Tag.', 'Je länger du hier wohnst, desto öfter ertappst du dich dabei, dass du leiser gehst.'],
      karawane: ['Noch vor Sonnenaufgang setzen sich die Wagen in Bewegung, und bald ist ringsum nichts mehr zu sehen als Staub.', 'Danach geht es weiter wie an jedem Tag, mit knarrenden Rädern und zu wenig Wasser.', 'Die Karawane zieht weiter, und du gewöhnst dir an, abends die Wagen zu zählen.', 'Mit jedem Tag wird die Stimmung schlechter, und die Leute sehen immer öfter zum letzten Wagen hinüber.'],
      traum: ['Der Tag vergeht, ohne dass du sagen könntest, wie lange er gedauert hat.', 'Am nächsten Morgen ist wieder alles genau so wie gestern, und daran stört sich hier offenbar niemand außer dir.', 'Du versuchst, einfach glücklich zu sein, und beinahe gelingt es dir auch.', 'Wieder ist es Morgen, obwohl du dich an keine Nacht erinnern kannst.'],
      pakt: ['Drei Nächte sind nicht viel, und deshalb verlierst du keine Zeit.', 'Der Tag vergeht viel zu schnell, wie immer, wenn man auf etwas wartet, das man nicht will.', 'Du liest den Vertrag noch einmal und dann noch einmal, aber er wird davon nicht besser.', 'In {O} hat sich herumgesprochen, wer da auf dich wartet, und die meisten wünschen dir lieber aus der Ferne Glück.']
    },
    // nach einem Abstecher am selben Ort zurück zur Sache
    zurSache: ['Danach wendest du dich wieder der Sache zu, wegen der du eigentlich hier bist.', 'So gern du noch geblieben wärst, die eigentliche Arbeit wartet noch immer auf dich.', 'Den Rest des Tages kannst du an nichts anderes denken, aber dann ruft dich die Pflicht zurück.', 'Es tut gut, einmal an etwas anderes gedacht zu haben, denn nun siehst du die Dinge wieder klarer.'],
    // dritter Akt: das Geheimnis kommt heraus
    wende: ['Manchmal sucht man tagelang vergeblich, und dann geht auf einmal alles sehr schnell.', 'Und dann fügt sich endlich zusammen, was bis dahin einfach nicht passen wollte.', 'Du hattest schon fast damit gerechnet, dass du es nie erfahren wirst.'],
    hinaus: ['Weil du in {O} für heute nicht weiterkommst, gehst du vor die Tore, um einen klaren Kopf zu bekommen.', 'Zum Nachdenken musst du gehen, und so lässt du {O} für eine Weile hinter dir.', 'Jemand bittet dich, draußen vor {O} nach dem Rechten zu sehen, und du bist froh über die Abwechslung.', 'Am Tor von {O} fragt niemand, wohin du willst, und eigentlich weißt du es selbst nicht so genau.', 'Eine Spur führt dich hinaus vor die Mauern von {O}, und auch als sie sich verliert, gehst du noch ein Stück weiter.', 'Draußen vor {O} ist die Luft klarer, auch wenn dafür die Wege schlechter werden.'],
    zurueck: ['Zurück in {O} brauchst du einen Moment, bis du dich wieder zurechtfindest.', 'Als du nach {O} zurückkommst, hat sich dort längst herumgesprochen, dass du draußen warst.', 'Der Rückweg nach {O} kommt dir kürzer vor als der Hinweg, weil du unterwegs nicht aufhörst nachzudenken.', 'In {O} hat man dich offenbar schon vermisst, denn das Tor geht auf, noch bevor du klopfen kannst.', 'Danach kehrst du nach {O} zurück und machst dort weiter, wo du aufgehört hast.', 'Als du wieder durch das Tor von {O} gehst, kommt dir die Stadt ein wenig fremder vor als vorher.'],
    // noch draußen, nächster Zwischenfall
    weiter: ['Ihr seid danach noch nicht weit gekommen, als euch schon das Nächste aufhält.', 'Du gehst weiter und bist mit deinen Gedanken noch bei dem, was eben geschehen ist.', 'Eine ganze Weile geht ihr danach schweigend nebeneinanderher.', 'Am nächsten Tag seid ihr schon früh wieder unterwegs.', 'Den halben Tag lang geschieht nichts, was der Rede wert wäre, und dann auf einmal doch.'],
    // in der Stadt, ohne Bezug zur Aufgabe
    stadt: ['Bis sich etwas Neues ergibt, lässt du dich durch {O} treiben.', 'Mit deinen Fragen kommst du an diesem Tag nicht weiter, aber dafür lernst du {O} ein wenig besser kennen.', 'Auf dem Weg zurück zu deiner Unterkunft machst du einen Umweg.', 'Für ein paar Stunden willst du an etwas anderes denken, und dafür ist {O} gar kein schlechter Ort.'],
    // Lager am Abend
    abend: ['Als es dunkel wird, macht ihr Feuer und kommt endlich zur Ruhe.', 'Für heute habt ihr alle genug erlebt, und so schlagt ihr früh euer Lager auf.', 'Am Abend sucht ihr euch einen Platz unter freiem Himmel, weil deine Gefährten dort besser schlafen.', 'Bevor es ganz dunkel ist, habt ihr eine windgeschützte Stelle gefunden, an der ihr bleiben könnt.'],
    abendKampf: ['Nach diesem Kampf braucht ihr alle eine Pause, und so schlagt ihr euer Lager auf, lange bevor es dunkel wird.', 'Der Kampf steckt euch noch in den Knochen, und deshalb kommt ihr an diesem Tag nicht mehr weit.'],
    // unterwegs in Kapiteln ohne Stadt
    unterwegs: {
      karawane: ['Während die Wagen rasten, gehst du ein Stück voraus, um den Weg zu erkunden.', 'Weil sich an einem der Wagen ein Rad gelöst hat, bleibt dir Zeit, dich in der Gegend umzusehen.', 'Du gehst nicht bei den anderen mit, sondern hältst ein wenig Abstand, damit dir nichts entgeht.', 'Am nächsten Tag schickt man dich voraus, weil der Weg dort angeblich unsicher ist.'],
      sage: ['Weiter oben müsst ihr einen Umweg machen, weil der Pfad unter einer Lawine verschwunden ist.', 'Während deine Begleitung rastet, gehst du ein Stück voraus, um den Weg zu erkunden.', 'Am nächsten Morgen ist die Sicht endlich besser, und ihr kommt schneller voran.', 'Ihr folgt dem Pfad weiter bergauf, bis auch die letzten Zäune hinter euch liegen.']
    },
    // Orte, aus denen man nicht einfach hinausspaziert: [hinaus, zurück]
    wechselOrt: {
      belag: [['Durch den Abwasserkanal kommst du für ein paar Stunden aus dem Ring hinaus.', 'Im Schutz des Nebels lassen sie dich an einem Seil die Mauer hinunter, damit du dich draußen umsiehst.', 'Zwischen zwei Feuern gibt es eine Lücke, durch die du inzwischen auch im Dunkeln findest, und so kommst du hinaus.'], ['Danach kriechst du durch den Kanal, der noch genauso stinkt wie beim ersten Mal, wieder nach {O} hinein.', 'Sie ziehen dich am Seil wieder über die Mauer, und niemand fragt dich, warum du überhaupt zurückkommst.', 'Kurz bevor es hell wird, bist du wieder hinter den Mauern von {O}.']],
      seuche: [['Einer der Bogenschützen sieht absichtlich weg, als du über die Mauer von {O} steigst.', 'Es gibt ein Loch in der Absperrung, das genau so breit ist wie du, und so kommst du für eine Weile hinaus.', 'Mit einem Tuch vor dem Mund lassen sie dich hinaus, allerdings nur bis zum Sonnenuntergang.'], ['Als du nach {O} zurückkommst, riecht es dort noch immer nach Essig und kaltem Rauch.', 'In {O} hängen inzwischen drei Tücher mehr als heute Morgen.', 'Der Bogenschütze zählt laut mit, als du wieder hereinkommst, damit auch ja niemand fehlt.']]
    },
    // Aufbruch nach einem Kapitel
    abschied: ['Am nächsten Morgen lässt du {O} hinter dir und folgst der Straße, bis dir die Füße wehtun.', 'Danach hält dich in {O} nichts mehr, und so ziehst du mit deinen Gefährten weiter.', 'Du hast nie gern lange Abschied genommen, und deshalb bist du schon unterwegs, als {O} am nächsten Tag aufwacht.', 'Als {O} hinter dem letzten Hügel verschwindet, merkst du, dass du dich kein einziges Mal umgedreht hast.', 'Du nimmst die Straße, die von {O} wegführt, und denkst unterwegs noch lange an das, was hinter dir liegt.'],
    abschiedProlog: ['Am nächsten Morgen setzt euch die Alte ab und fährt davon, ohne dir ihren Namen verraten zu haben.', 'Die Alte nickt zufrieden, wendet ihren Karren und lässt euch beide auf der Straße zurück.'],
    // Regung eines Gefährten kurz vor der Entscheidung, ans Ende des letzten Absatzes gehängt
    regung: {
      normal: ['{W} sieht dich fragend an, aber du hast selbst noch keine Antwort.', '{W} setzt sich neben dich und wartet geduldig, bis du dich entschieden hast.', '{W} schaut von dir zu den anderen und wieder zurück, als wollte es dir einen Rat geben.', '{W} drängt sich dicht an dein Bein, während du überlegst.', '{W} seufzt neben dir so tief, als hätte es das alles kommen sehen.', '{W} hebt den Kopf und lauscht auf etwas, das du nicht hören kannst.', '{W} schnaubt leise, und inzwischen weißt du, dass das keine Zustimmung ist.'],
      vertraut: ['Du legst {W} die Hand auf den Rücken und merkst, dass es genauso angespannt ist wie du.', '{W} kennt diesen Blick von dir und ist schon aufgestanden, bevor du dich entschieden hast.', '{W} stellt sich wie immer einen halben Schritt vor dich.', '{W} stupst dich an, weil es immer vor dir merkt, wann du zu lange grübelst.', 'Du musst dich nicht nach {W} umsehen, um zu wissen, dass es hinter dir steht.'],
      fremd: ['{W} hält sich am Rand und lässt dich dabei nicht aus den Augen.', '{W} beobachtet sehr genau, was du jetzt tun wirst, denn es kennt dich noch nicht gut.'],
      verletzt: ['{W} humpelt und gibt sich Mühe, es dich nicht merken zu lassen.', '{W} hat sich hingelegt, und an der Art, wie es das getan hat, siehst du, dass es dringend Ruhe braucht.', '{W} leckt sich eine Wunde und hört sofort damit auf, als du hinsiehst.', '{W} steht nur auf drei Beinen und tut so, als wäre das Absicht.'],
      f: ['Von {W} geht Wärme aus, und während du überlegst, hältst du unauffällig die Hände hin.'], w: ['{W} hält neben dir das Gesicht in den Wind, als könnte es darin lesen.'], e: ['{W} knistert leise, wie immer, wenn es ungeduldig wird.'], o: ['Der Schatten von {W} bewegt sich einen Augenblick später als {W} selbst, aber daran hast du dich gewöhnt.'], t: ['Du hast nichts gesagt, aber {W} antwortet dir trotzdem mit einem Blick.'], l: ['{W} hat währenddessen etwas im Maul, das dir nicht gehört, und du fragst lieber nicht nach.'], k: ['{W} summt leise etwas, das du seit gestern im Kopf hast.'], j: ['{W} hat eine Fährte in der Nase und zittert vor Beherrschung.'], h: ['{W} kaut noch, und du hoffst sehr, dass es nicht der Rest eures Proviants ist.']
    },
    // Wiedersehen; steht am Ende der Szene
    kenntGut: ['Ihr kennt euch aus {A.ort}, und {A} hat nicht vergessen, dass du {A.merk}. „Ich habe so gehofft, dass man dich schickt“, sagt {A.er} leise.', 'Es ist nicht das erste Mal, dass ihr euch gegenübersteht. In {A.ort} war es, dass du {A.merk}, und du siehst {A.ihm} an, dass {A.er} gerade ebenfalls daran denkt.'],
    kenntBoese: ['Ihr seid euch schon in {A.ort} begegnet, und {A} weiß noch genau, dass du {A.merk}. „Jeden anderen hätte ich lieber gefragt“, sagt {A.er}, „aber es ist nun einmal niemand sonst gekommen.“', '{A} hat dich sofort erkannt. Dass du in {A.ort} {A.merk}, hat {A.er} nie verziehen, aber heute hat {A.er} keine Wahl.'],
    // H steht für die jeweilige Rolle
    kenntAndere: ['Du und {H}, ihr seht euch nicht zum ersten Mal, denn in {H.ort} seid ihr euch schon einmal begegnet, und dass du {H.merk}, ist seitdem unvergessen.', 'Für einen Moment treffen sich dein Blick und der von {H}, und ihr denkt beide an {H.ort} und daran, dass du {H.merk}.'],
    ersterPartner: ['Du hältst {P} die Hand hin.', 'Du setzt dich neben {P} ins nasse Gras.', 'Du gehst zu {P} hinüber und sagst ihm deinen Namen.'],
    ersterFolge: ['Es zögert nur einen Atemzug lang, und dann geht es an dir vorbei und voraus, als hätte es die ganze Zeit auf dich gewartet.', 'Es sieht dir in die Augen und lässt sich damit Zeit, und was es dort findet, scheint ihm zu genügen, denn als du gehst, kommt es mit.'],
    reise: ['Zwei Tage lang seid ihr unterwegs, und am dritten seht ihr hinter den Hügeln endlich die ersten Dächer.', 'Der Weg dorthin ist lang und gibt dir Zeit, dich an alles zu erinnern, was du eigentlich vergessen wolltest.', 'Unterwegs erzählt dir jeder etwas anderes über diesen Ort, und nur einer lacht nicht dabei.', 'Nach drei Nächten unter freiem Himmel freust du dich sogar auf fremde Mauern.', 'Am vierten Tag verrät euch ein verwitterter Meilenstein, dass ihr beinahe da seid.'],
    reiseArt: { karawane: ['Als du am Sammelplatz ankommst, werden dort schon die Zugtiere angespannt, und man winkt dich ungeduldig heran.', 'Am Rand des Ödlands warten die Wagen bereits, und es sieht aus, als hätte man nur noch auf dich gewartet.'] },

    // ---------- Kampf ----------
    schick: ['Du schickst {W} nach vorn.', 'Du nickst {W} zu, und das genügt.', 'Du vertraust auf {W}.'], schickVerletzt: ['Du schickst {W} nach vorn, obwohl es verletzt ist.', 'Du bittest {W} trotz seiner Wunden noch einmal um Hilfe.'],
    tritt: ['Es senkt den Kopf und stellt sich {F} entgegen, als hätte es nur auf dieses Zeichen gewartet.', 'Eine Aufforderung hätte es gar nicht gebraucht, denn es steht schon zwischen dir und {F}.'],
    trittGut: ['{F} weicht einen halben Schritt vor ihm zurück, und auch wenn es nur ein halber ist, hast du ihn genau gesehen.', 'Wie sich zeigt, ist {W} genau das, was {F} nicht leiden kann, und beide wissen es.'],
    trittSchlecht: ['{F} mustert es und wirkt dabei beinahe erleichtert, was dir überhaupt nicht gefällt.', 'Gegen {F} ist es im Nachteil, und das spüren beide, aber es bleibt trotzdem stehen.'],
    // steht vor der nächsten Kampfszene, im selben Absatz
    stand: {
      vorn: ['Inzwischen ist es {W}, das bestimmt, wo gekämpft wird, und {F} atmet immer schwerer.', 'Schritt für Schritt treibt {W} seinen Gegner zurück.', 'Es läuft gut für euch, auch wenn du dich zwingst, das noch nicht zu denken.'],
      hinten: ['{W} hält sich zwar noch, aber jede seiner Antworten kommt etwas später als die letzte.', 'Du siehst, wie {W} nach festem Boden unter den Füßen sucht, und {F} sieht es leider auch.', '{F} zieht seine Kreise immer enger, denn es hat Zeit, und ihr habt keine.'],
      gleich: ['Die beiden umkreisen sich, und keiner von ihnen gibt etwas her.', 'Keuchend trennen sich {F} und {W}, und noch sind beide auf den Beinen.', 'Noch ist nichts entschieden, und zwischen den beiden sinkt langsam der Staub zu Boden.'],
      wund: ['{W} steht noch, aber viel mehr kann man nicht sagen, denn ihm läuft Blut über die Flanke.', '{W} schwankt und sieht dabei nicht mehr {F} an, sondern dich.']
    },
    // werden an das Ergebnis einer Kampfentscheidung gehängt
    getroffen: ['Dabei wird {W} so hart getroffen, dass es nur langsam wieder auf die Beine kommt.', 'Als die beiden sich wieder voneinander lösen, blutet {W} an der Seite.', '{W} bezahlt dafür mit einer Wunde, die du bis hierher riechen kannst.'],
    faellt: ['Danach geben die Beine von {W} nach, und du ziehst es hinter dich, denn für heute kann es nicht mehr kämpfen.', 'Danach bricht {W} zusammen, und auch wenn es noch atmet, ist dieser Kampf für {W} vorbei.'],
    richtigAber: ['Es war die richtige Entscheidung, nur ist {F} leider stärker, als du gehofft hattest.', 'Du würdest es jederzeit wieder so machen, aber {F} steht trotzdem noch.'],
    falschAber: ['Das hätte schlimm enden können, aber heute habt ihr Glück.', 'Zum Glück rettet {W}, was du gerade beinahe verschenkt hättest.'],
    flucht: ['{W} versteht dich sofort, und Schritt für Schritt geht ihr rückwärts, bis {F} euch endlich gehen lässt.', 'Es gibt Kämpfe, die man gewinnt, indem man am nächsten Tag noch da ist, und so rennt ihr, ohne euch umzusehen.']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PS_DATEN;
})(typeof self !== 'undefined' ? self : globalThis);
