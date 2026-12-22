// Pokestory: Namen, Orte, Dinge und kurze Textbausteine.
(function (root) {
  'use strict';
  root.PS_DATEN = {
    namen: {
      m: ['Aldric', 'Bertram', 'Corvin', 'Dietmar', 'Edrik', 'Falk', 'Gerold', 'Hagen', 'Ingram', 'Jorin', 'Kaspar', 'Lennart', 'Merten', 'Nivard', 'Ottokar', 'Ragnar', 'Sander', 'Tillmann', 'Ulrik', 'Volkmar', 'Wendelin', 'Yorick', 'Ansgar', 'Borin', 'Emmerich', 'Gandolf', 'Hartwin', 'Isidor', 'Leander', 'Roderik'],
      f: ['Adelheid', 'Brida', 'Cunda', 'Dagny', 'Elsbeth', 'Frida', 'Gesa', 'Hedda', 'Ilva', 'Jorunn', 'Katrein', 'Liv', 'Mechthild', 'Nele', 'Oda', 'Petronella', 'Runa', 'Sunna', 'Thyra', 'Ursel', 'Vigdis', 'Walburga', 'Ylva', 'Zelda', 'Alma', 'Berengar', 'Edda', 'Gunda', 'Isolde', 'Marit'].filter(n => n !== 'Berengar')
    },
    amt: [['Hauptmann', 'Hauptfrau'], ['Vogt', 'Vögtin'], ['Müller', 'Müllerin'], ['Heiler', 'Heilerin'], ['Ritter', 'Ritterin'], ['Händler', 'Händlerin'], ['Schmied', 'Schmiedin'], ['Köhler', 'Köhlerin'], ['Jäger', 'Jägerin'], ['Magister', 'Magistra'], ['Fährmann', 'Fährfrau'], ['Abt', 'Äbtissin'], ['Wirt', 'Wirtin'], ['Kundschafter', 'Kundschafterin'], ['Glöckner', 'Glöcknerin'], ['Schreiber', 'Schreiberin'], ['Richter', 'Richterin'], ['Weber', 'Weberin']],
    orte: [
      ['Grauwacht', 'Grauwacht klebt am Fels wie ein altes Schwalbennest. Hier grüßt man erst, wenn man weiß, auf welcher Seite du stehst.'],
      ['Moorhaven', 'Moorhaven steht auf Pfählen, und wenn das Wasser steigt, knarrt die ganze Stadt im Schlaf.'],
      ['Silberfurt', 'In Silberfurt ist das Silber seit zwei Generationen verbraucht. Der Stolz darauf nicht.'],
      ['Dornwall', 'Um Dornwall wächst eine Hecke, höher als jede Mauer. Niemand weiß mehr, wen sie draußen halten sollte.'],
      ['Eschenbruck', 'Eschenbruck hat eine Brücke, zwei Wirtshäuser und drei Meinungen zu allem.'],
      ['Nebelstieg', 'Nach Nebelstieg führen vierhundert Stufen. Oben zählen die Leute mit, wer es schafft.'],
      ['Rabenhain', 'In Rabenhain läuten die Glocken nur bei Todesfällen. Heute haben sie schon zweimal geläutet.'],
      ['Tiefenbronn', 'Tiefenbronn lebt von einem Brunnen, dessen Grund noch nie ein Seil erreicht hat.'],
      ['Falkenried', 'Über Falkenried kreisen Schatten, und die Kinder lernen früh, nach oben zu sehen.'],
      ['Salzmark', 'In Salzmark knirscht alles: die Straßen, das Brot, die Gespräche.'],
      ['Wintertor', 'Wintertor bewacht den letzten Pass. Dahinter, sagen sie, ist nur noch Wetter.'],
      ['Aschfeld', 'Aschfeld wurde dreimal niedergebrannt und viermal wieder aufgebaut. Einmal auf Vorrat.'],
      ['Lichterau', 'In Lichterau stellt man abends eine Kerze ins Fenster. Wer es vergisst, bekommt am Morgen Besuch.'],
      ['Hohenklamm', 'Hohenklamm hängt an Ketten über der Schlucht. Man gewöhnt sich an das Schwanken, nur nie an die Stille darunter.'],
      ['Birkenwacht', 'Birkenwacht ist freundlich, sauber und verriegelt vor Sonnenuntergang jede Tür.'],
      ['Eisenbrink', 'In Eisenbrink schlagen die Hämmer Tag und Nacht. Wenn sie schweigen, rennen alle hinaus.'],
      ['Mondsund', 'Mondsund liegt an einer Bucht, in der das Wasser nachts heller ist als der Himmel.'],
      ['Krähenfels', 'Krähenfels hat keinen Friedhof. Danach zu fragen, gilt als unhöflich.'],
      ['Weidenruh', 'Weidenruh sieht aus wie ein Ort, an dem nie etwas geschieht. Dafür stehen erstaunlich viele Wachen am Tor.'],
      ['Sturmhaube', 'Sturmhaube hat keine Dächer aus Stroh mehr. Der Wind hat sie alle geholt, eins nach dem anderen.'],
      ['Glutheim', 'Unter Glutheim ist die Erde warm. Im Winter ist das ein Segen, im Sommer eine Drohung.'],
      ['Quellgrund', 'In Quellgrund entspringt ein Fluss, den alle den Ersten nennen. Den zweiten erwähnt niemand.'],
      ['Steinfurt', 'Steinfurt wurde von Leuten gebaut, die Fremden misstrauten. Ihre Enkel haben nur die Türen vergrößert.'],
      ['Immergarten', 'In Immergarten blühen die Bäume auch im Frost. Die Gärtner sprechen nicht darüber, warum.']
    ],
    // Nominativ/Akkusativ, Dativ, es/sie, ihm/ihr
    dinge: [
      ['das Königssiegel', 'dem Königssiegel', 'es', 'ihm'], ['die Krone der Brüder', 'der Krone der Brüder', 'sie', 'ihr'], ['das erste Gesetzbuch', 'dem ersten Gesetzbuch', 'es', 'ihm'],
      ['die gläserne Laterne', 'der gläsernen Laterne', 'sie', 'ihr'], ['das Horn des Winters', 'dem Horn des Winters', 'es', 'ihm'], ['die Urne der Gründerin', 'der Urne der Gründerin', 'sie', 'ihr'],
      ['das Schwert ohne Scheide', 'dem Schwert ohne Scheide', 'es', 'ihm'], ['die Glocke von unten', 'der Glocke von unten', 'sie', 'ihr'], ['das Herz aus Bernstein', 'dem Herz aus Bernstein', 'es', 'ihm']
    ],
    x: {
      fluch: [
        { satz: 'In {O} wirft niemand mehr einen Schatten.', folge: 'Wer seinen Schatten zu lange vermisst, vergisst zuerst den Namen seiner Nachbarn und dann den eigenen.', zeichen: 'Mittags steht die Sonne über dem Markt, und unter keinem Menschen ist der Boden dunkel.', ende: 'Am Abend werden die Schatten wieder lang. Kinder rennen vor ihren eigenen davon und kreischen vor Glück.' },
        { satz: 'In {O} hat seit neun Nächten niemand geschlafen.', folge: 'Nach der zwölften Nacht, heißt es, wird aus dem Wachsein etwas, aus dem man nicht mehr aufwacht.', zeichen: 'Die Leute stehen herum wie Möbel, die jemand nicht fertig geräumt hat.', ende: 'Irgendwo in {O} schnarcht jemand. Die halbe Gasse steht vor dem Fenster und weint.' },
        { satz: 'In {O} brennt kein Feuer mehr.', folge: 'Kein Herd, keine Esse, keine Kerze. Der Winter hat davon gehört und beeilt sich.', zeichen: 'Auf dem Markt schlägt jemand Stahl auf Stein. Die Funken gehen aus, bevor sie fallen.', ende: 'In {O} springt eine Flamme von Kerze zu Kerze, als hätte sie viel nachzuholen.' },
        { satz: 'In {O} bringt niemand mehr eine Lüge heraus.', folge: 'Sieben Ehen sind daran zerbrochen, und gestern gab es den ersten Mord.', zeichen: 'Auf der Straße hält sich fast jeder den Mund zu. Wer spricht, spricht leise und meistens über das Wetter.', ende: 'In {O} lobt jemand eine versalzene Suppe. Es wird still. Dann fangen alle an zu lachen.' }
      ],
      seuche: [
        { name: 'der graue Schlaf', satz: 'Die Kranken legen sich hin, werden grau wie Asche und atmen nur noch dreimal in der Stunde.' },
        { name: 'das Glasfieber', satz: 'Die Haut der Kranken wird durchsichtig, zuerst an den Fingern. Man kann ihnen beim Fürchten zusehen.' },
        { name: 'die Stille', satz: 'Die Kranken hören zuerst nichts mehr, dann sprechen sie nicht mehr, dann vergessen sie das Essen.' }
      ]
    },
    kapitel: {
      dieb: { titel: ['Was in {O} fehlt', 'Der leere Sockel', 'Diebstahl in {O}'], weg: 'Nach {Z}: Dort fehlt etwas, das niemand hätte berühren können', B: 'lot' },
      versch: { titel: ['Die leeren Betten von {O}', 'Wer nachts hinausgeht', 'Neun Türen'], weg: 'Nach {Z}: Dort stehen morgens Betten leer', B: 'tok' },
      fluch: { titel: ['Der Fluch von {O}', 'Was {O} versprochen hat', 'Ein altes Wort'], weg: 'Nach {Z}: Händler machen neuerdings einen Bogen darum', B: 'omt' },
      belag: { titel: ['Der Ring um {O}', 'Vierzig Tage', 'Die Mauern von {O}'], weg: 'Nach {Z}: Rauch steht über den Mauern', B: 'bjf' },
      verrat: { titel: ['Dein Name auf der Liste', 'Verrat in {O}', 'Drei Zeugen'], weg: 'Nach {Z}: Dort kennt man deinen Namen, und du warst noch nie dort', B: 'ljs' },
      sage: { titel: ['Das Lied von {B}', 'Hinter dem letzten Pass', 'Wo {B} schläft'], weg: 'Nach {Z}: Jemand sucht Begleitung zu einem Wesen aus den alten Liedern', B: 'm' },
      seuche: { titel: ['Weißes Tuch an jeder Tür', 'Das Fieber von {O}', 'Wer zuerst krank wurde'], weg: 'Nach {Z}: Dort hängen weiße Tücher an den Türen', B: 'gsw' },
      turnier: { titel: ['Das Fest von {O}', 'Der letzte Ring', 'Sand und Lorbeer'], weg: 'Nach {Z}: Dort wird gefeiert, gewettet und gekämpft', B: 'bjk' },
      erbe: { titel: ['Das Haus auf dem Hügel', 'Ein Schlüssel aus {O}', 'Dein Erbe'], weg: 'Nach {Z}: Ein Bote hat dir einen Schlüssel gebracht', B: 'omb' },
      karawane: { titel: ['Dreizehn Wagen', 'Die Straße nach {O}', 'Was im letzten Wagen liegt'], weg: 'Nach {Z}: Eine Karawane sucht Geleit durch das Ödland', B: 'emw' },
      traum: { titel: ['Der gute Tag', 'Ein Haus mit deinem Namen', 'Wach auf, {N}'], weg: 'Nach {Z}: Alle, die von dort kommen, lächeln', B: 'tk' },
      pakt: { titel: ['Die Unterschrift', 'Was {B} zusteht', 'Drei Nächte Frist'], weg: 'Nach {Z}: Dort wartet jemand, der behauptet, du schuldest ihm etwas', B: 'ome' }
    },
    // Beutel: Name, Beschreibung, Farbe des Zeichens
    beutel: {
      seil: ['Seil aus Webarak-Faden', 'Dünn wie eine Schnur und stärker als ein Ochse. Es riecht ein wenig nach Keller.'],
      laterne: ['Blaue Laterne', 'Sie brennt ohne Öl. Dafür wird es um sie herum immer etwas kühler.'],
      salbe: ['Tiegel mit Salbe', 'Zieht Schmerz aus jeder Wunde und riecht nach Kiefernharz. Heilt einen verletzten Gefährten.'],
      beeren: ['Handvoll Sinelbeeren', 'Klein, sauer und genau richtig, wenn jemand Trost braucht. Heilt leichte Verletzungen.'],
      dietrich: ['Dietrich aus Bein', 'Wer ihn geschnitzt hat, kannte sehr alte Schlösser.'],
      kreide: ['Stück Bannkreide', 'Was man damit umkreist, überlegt es sich zweimal, den Kreis zu verlassen.'],
      dolch: ['Silberner Dolch', 'Zu weich für einen echten Kampf. Er wurde für etwas anderes gemacht.'],
      mantel: ['Mantel eines Boten', 'Grau, mit falschem Wappen. In den meisten Städten fragt niemand nach.'],
      ring: ['Siegelring', 'Das Wappen ist zerkratzt, mit Absicht und in großer Eile.'],
      glocke: ['Kleine Messingglocke', 'Sie klingt nur, wenn sie es für nötig hält.'],
      spiegel: ['Handspiegel', 'Er zeigt dich einen Atemzug zu spät.'],
      floete: ['Knochenflöte', 'Drei Töne. Beim dritten drehen sich Wesen um, die du noch gar nicht gesehen hast.'],
      rauch: ['Rauchkugel', 'Ein Wurf, ein Knall, und für zehn Atemzüge gehört dir die Welt.'],
      gegengift: ['Fläschchen Gegengift', 'Bitter bis in die Zehen. Heilt leichte Verletzungen und die meisten Dummheiten beim Pilzesammeln.'],
      amulett: ['Amulett aus Horn', 'Jemand hat es lange getragen. Die Innenseite ist glatt wie ein Kiesel.'],
      brief: ['Versiegelter Brief', 'Er ist nicht an dich gerichtet. Das Siegel ist noch ganz. Noch.'],
      buch: ['Angekohltes Tagebuch', 'Die letzten Seiten fehlen. Die ersten sind schlimm genug.'],
      kompass: ['Eigensinniger Kompass', 'Er zeigt nicht nach Norden. Er zeigt auf etwas, das sich bewegt.'],
      muenze: ['Münze ohne Kopf', 'Auf beiden Seiten Zahl. Der König darauf wollte vergessen werden.'],
      feder: ['Schwere Feder', 'Sie fällt schneller, als eine Feder fallen sollte.'],
      salz: ['Säckchen Salz', 'Für Suppe, für Wunden und für Türschwellen.'],
      kristall: ['Rauchiger Kristall', 'Hält man ihn ans Ohr, hört man jemanden atmen.'],
      maske: ['Weiße Maske', 'Ohne Mund. Wer sie trägt, wird selten etwas gefragt.'],
      schluessel: ['Rostiger Schlüssel', 'Zu groß für jede Tür, die du kennst.'],
      honig: ['Topf wilder Honig', 'Gestohlen, geschenkt oder beides. Kaum ein Wesen widersteht dem Duft.'],
      netz: ['Beschwertes Netz', 'Geknüpft von Leuten, die Größeres fangen wollten als Fische.'],
      wuerfel: ['Gezinkte Würfel', 'Sie fallen gern auf die Sechs. Sie fallen nur nicht gern auf.'],
      medaillon: ['Medaillon', 'Innen ein Bild von zwei Menschen. Einer wurde herausgeschnitten.'],
      samen: ['Schwarzer Samen', 'Er ist warm. Manchmal bewegt er sich.'],
      horn: ['Signalhorn', 'Ein Ton ruft Hilfe, zwei Töne rufen Zeugen.'],
      urkunde: ['Alte Urkunde', 'Drei Unterschriften, vier Siegel. Eines zu viel.'],
      wein: ['Flasche dunkler Wein', 'Älter als der Streit, wegen dem man sie vergraben hat.'],
      stern: ['Splitter vom Himmel', 'Er ist nachts heller als am Tag und wird schwerer, wenn jemand lügt.'],
      kette: ['Gesprungene Kette', 'Das letzte Glied ist von innen aufgebogen.'],
      puppe: ['Stoffpuppe', 'Jemand hat ihr den Mund zugenäht. Jemand anderes hat ihn wieder geöffnet.'],
      wappen: ['Abgerissenes Wappen', 'Es öffnet Türen bei denen, die auf der richtigen Seite gekämpft haben.']
    },
    // im Kampf: Antwort, Ergebnis, Güte, Heilung
    kampfDing: {
      rauch: ['Die Rauchkugel werfen', 'Es knallt, und alles wird weiß. {W} braucht keine Augen, um zu wissen, wo {F} steht.', 2],
      netz: ['Das Netz über {F} werfen', 'Die Gewichte schlagen auf, die Maschen ziehen sich zu. {F} kämpft jetzt gegen zwei Dinge auf einmal.', 2],
      salbe: ['{W} mit der Salbe versorgen', 'Drei schnelle Griffe, während {F} Luft holt. {W} steht wieder fester auf den Beinen.', 0, 2],
      honig: ['Den Honigtopf zerschlagen', 'Der Duft steigt auf, und {F} dreht den Kopf. Nur kurz. {W} braucht nicht länger.', 1],
      kreide: ['Einen Kreis um {F} ziehen', 'Du rennst, die Kreide schreit über den Stein. Als der Kreis sich schließt, zögert {F} vor der Linie.', 2],
      glocke: ['Die Messingglocke läuten', 'Ein einziger Ton. {F} hält inne, als hätte es seinen Namen gehört.', 1],
      gegengift: ['{W} das Gegengift geben', '{W} schüttelt sich, spuckt und sieht dich beleidigt an. Aber der Blick ist wieder klar.', 0, 1]
    },
    spurTyp: { Fire: 'angesengtes Gras', Water: 'eine Pfütze, wo es nicht geregnet hat', Grass: 'frische Triebe auf totem Holz', Lightning: 'dunkle Brandflecken im Stein', Psychic: 'Kiesel, die in einer Spirale liegen', Fighting: 'tiefe Abdrücke im festen Boden', Darkness: 'eine Fährte, die mitten auf der Wiese endet', Metal: 'feine Späne aus Eisen', Fairy: 'glitzernden Staub auf den Blättern', Dragon: 'eine Schuppe, groß wie eine Hand', Colorless: 'ein Büschel helles Fell' },
    typZeichen: { Fire: 'Die Luft um es herum flimmert.', Water: 'Wo es steht, wird der Boden nass.', Grass: 'Unter seinen Füßen richtet sich das Gras auf.', Lightning: 'Dir stellen sich die Haare auf den Armen auf.', Psychic: 'Hinter deinen Augen beginnt ein leiser Druck.', Fighting: 'Der Boden zittert unter seinem Gewicht.', Darkness: 'Die Schatten in der Nähe rücken zu ihm hin.', Metal: 'Es klingt bei jeder Bewegung wie gezogener Stahl.', Fairy: 'Es riecht plötzlich nach Regen im Mai.', Dragon: 'Alles, was Flügel hat, ist aus den Bäumen verschwunden.', Colorless: 'Es sieht dich an, als hätte es dich erwartet.' },
    wetter: [
      'Der Morgen ist grau und riecht nach nassem Stein.', 'Seit Stunden fällt ein Regen, der zu müde ist, um laut zu sein.', 'Über den Hügeln steht ein Licht wie vor einem Gewitter.', 'Es ist kalt genug, dass der Atem Geschichten erzählt.', 'Die Sonne steht tief und lässt alles älter aussehen, als es ist.', 'Nebel liegt in den Senken, dick wie Milch.', 'Der Wind hat gedreht und bringt den Geruch von Rauch mit.', 'Es ist die Stunde, in der die Hunde aufhören zu bellen.', 'Irgendwo schlägt eine Tür, immer wieder, und niemand schließt sie.', 'Der Himmel ist so klar, dass man sich beobachtet fühlt.', 'In der Nacht hat es gefroren. Jeder Schritt klingt wie ein Verrat.', 'Die Dämmerung kommt heute früher, oder es fühlt sich nur so an.', 'Ein warmer Wind geht, viel zu warm für diese Zeit.', 'Krähen sitzen auf den Zäunen und sagen nichts.', 'Der Mond ist noch zu sehen, obwohl der Tag längst begonnen hat.', 'Es hat aufgehört zu regnen, aber die Bäume tropfen weiter.', 'Staub hängt in der Luft und schmeckt nach Eisen.', 'Die Glocke schlägt, und du zählst einen Schlag zu viel.'
    ],
    hinaus: ['Die Suche führt dich hinaus vor die Mauern von {O}.', 'Du lässt {O} für eine Weile hinter dir.', 'Draußen vor {O} wird die Luft klarer und die Wege werden schlechter.', 'Am Tor von {O} fragt niemand, wohin du willst. Das ist auch eine Antwort.', 'Zwei Stunden hinter {O} hört das Glockenläuten auf.', 'Die Straße verlässt {O} und nach einer Meile auch sich selbst.'],
    zurueck: ['Gegen Abend bist du wieder in {O}.', 'Zurück in {O} hat sich etwas verändert, und du brauchst einen Moment, um zu sehen, was.', 'In {O} weiß man bereits, dass du draußen warst.', 'Die Tore von {O} schließen sich hinter dir, etwas zu schnell.', 'Als du {O} erreichst, brennen schon die ersten Lichter.', 'Der Rückweg nach {O} ist kürzer, weil du unterwegs nicht aufhörst nachzudenken.'],
    // Orte, aus denen man nicht einfach hinausspaziert: [hinaus, zurück]
    wechselOrt: {
      belag: [['Durch den Abwasserkanal kommst du für ein paar Stunden aus dem Ring hinaus.', 'Im Schutz des Nebels lassen sie dich an einem Seil die Mauer hinunter.', 'Es gibt eine Lücke zwischen zwei Feuern. Du kennst sie inzwischen auswendig.'], ['Der Kanal stinkt noch immer. Du bist wieder in {O}.', 'Sie ziehen dich am Seil zurück über die Mauer, und niemand fragt, warum du wiederkommst.', 'Kurz vor dem Hellwerden bist du zurück hinter den Mauern von {O}.']],
      seuche: [['Einer der Bogenschützen sieht weg, als du über die Mauer von {O} steigst.', 'Es gibt ein Loch in der Quarantäne. Es ist genau so breit wie du.', 'Mit einem Tuch vor dem Mund lassen sie dich hinaus, bis Sonnenuntergang.'], ['Zurück in {O} riecht es nach Essig und kaltem Rauch.', 'In {O} hängen drei Tücher mehr als heute Morgen.', 'Der Bogenschütze zählt dich, als du wieder hereinkommst. Er zählt dich laut.']]
    },
    regung: {
      normal: ['{W} bleibt zurück, schnuppert an einem Stein und holt dich mit drei Sprüngen wieder ein.', '{W} beobachtet deine Hände. Es versucht, aus ihnen klug zu werden.', '{W} hat etwas gehört. Oder es will, dass du das denkst.', '{W} kratzt sich ausgiebig. Für manche ist das hier einfach ein Tag.', '{W} drängt sich zwischen deine Beine, bis du beinahe fällst.', '{W} seufzt tief, wie jemand, der es kommen sah.', '{W} steht so still, dass ein Vogel auf ihm landet.', '{W} sieht dich fragend an. Du hast auch keine Antwort.', '{W} dreht eine Runde um euch alle und wirkt danach beruhigt.', '{W} geht dicht neben dir und tut, als wäre es Zufall.', '{W} hebt den Kopf und lauscht auf etwas, das du nicht hörst.', '{W} ist unruhig. Das war es gestern auch, kurz bevor es ernst wurde.', '{W} setzt sich hin und wartet darauf, dass du dich entscheidest.', '{W} schaut von dir zum Weg und wieder zu dir.', '{W} hält Abstand und behält alles im Blick.', '{W} schnaubt leise. Du hast gelernt, dass das keine Zustimmung ist.'],
      vertraut: ['{W} atmet aus, als du ihm die Hand auf den Rücken legst.', '{W} weiß, wann du lügst, und lässt es dir heute durchgehen.', 'Du musst nicht nach {W} sehen, um zu wissen, wo es ist.', '{W} hat dir das größere Stück übrig gelassen. Das tut es sonst nie.', '{W} brummt leise. Es ist das Geräusch, das es nur für dich macht.', '{W} legt sich an deine Seite, schwer und warm. Ihr braucht dafür keine Worte mehr.', '{W} kennt deinen Blick und steht schon auf.', '{W} stößt dich an. Es weiß immer vor dir, wann du zu lange grübelst.', '{W} stellt sich einen halben Schritt vor dich, wie immer.', 'Dir fällt auf, dass ihr im selben Takt atmet, {W} und du.'],
      fremd: ['{W} zuckt zusammen, wenn du dich zu schnell bewegst.', '{W} schläft noch mit einem offenen Auge.', '{W} hält sich am Rand und lässt dich nicht aus den Augen.', '{W} ist mitgekommen. Mehr hat es noch nicht versprochen.', '{W} frisst erst, wenn du wegsiehst.'],
      verletzt: ['{W} humpelt und gibt sich Mühe, dass du es nicht merkst.', '{W} braucht Ruhe. Du siehst es an der Art, wie es sich hinlegt.', '{W} zuckt zusammen, als du die Wunde berührst, aber es bleibt.'],
      f: ['Von {W} geht Wärme aus, und du hältst unauffällig die Hände hin.', 'Ein Funke löst sich von {W} und erlischt auf dem Boden.'], w: ['{W} trinkt aus einer Pfütze und sieht zufrieden aus.', '{W} hält das Gesicht in den Wind, als läse es darin.'], e: ['Es knistert, als {W} sich streckt.', 'Für einen Moment ist {W} das hellste Ding weit und breit.'],
      o: ['Die Schatten neben {W} bewegen sich etwas später als {W}.', '{W} starrt eine leere Ecke an und nickt dann.'], t: ['{W} schließt die Augen, und du träumst für einen Atemzug im Stehen.', 'Du hast nichts gesagt, aber {W} antwortet mit einem Blick.'], l: ['{W} hat plötzlich etwas im Maul, das dir nicht gehört. Du fragst nicht.', '{W} kommt von links. Du hättest geschworen, es sei rechts gewesen.'],
      s: ['{W} schmiegt sich an ein weinendes Kind am Wegrand, bis es aufhört.', '{W} zählt die anderen durch, wie jeden Abend.'], b: ['{W} tritt einen Stein aus dem Weg, um den alle anderen herumgehen.', '{W} lehnt sich an einen Baum, und der Baum gibt nach.'], k: ['{W} summt etwas, das du seit gestern im Kopf hast.', '{W} dreht sich einmal im Licht. Zwei Fremde bleiben stehen.'], j: ['{W} hat eine Fährte in der Nase und zittert vor Beherrschung.', '{W} fixiert etwas im Gras. Dann entscheidet es sich dagegen.'], u: ['{W} hat eine Blume gefunden und geht sehr vorsichtig um sie herum.', '{W} steht still, bis man es für einen Teil der Landschaft hält.'], r: ['{W} ruft einmal. Von sehr weit weg kommt Antwort.'], h: ['{W} hat gefressen. Ihr sucht jetzt den Rest des Proviants.'], g: ['Ihr lasst zwischen euch und {W} etwas Platz. {W} nimmt das nicht persönlich.'], m: ['Alte Leute verneigen sich vor {W}, ohne zu wissen, warum.']
    },
    kenntGut: ['Du kennst {A} aus {A.ort}. {A.Er} hat nicht vergessen, dass du {A.merk}. „Ich habe gehofft, dass du es bist“, sagt {A.er}.', 'Es ist {A}, und für einen Moment ist {A.ort} wieder ganz nah. Dass du {A.merk}, steht noch immer zwischen euch wie ein warmes Licht.'],
    kenntBoese: ['Ihr seid euch schon begegnet, in {A.ort}. {A} weiß noch genau, dass du {A.merk}. „Ich hätte jeden anderen lieber gefragt“, sagt {A.er}.', '{A} erkennt dich sofort. Dass du in {A.ort} {A.merk}, hat {A.er} nie jemandem erzählt. Heute hat {A.er} keine Wahl.'],
    // Wiedersehen mit anderen Figuren; H steht für die jeweilige Rolle
    kenntAndere: ['Ihr kennt euch, du und {H}. In {H.ort} war das, und {H.er} hat nicht vergessen, dass du {H.merk}.', 'Dein Blick und der von {H} treffen sich einen Moment zu lang. {H.ort}. Dass du {H.merk}, steht noch immer im Raum.'],
    ersterPartner: ['{P} die Hand hinhalten', 'Dich neben {P} setzen', '{P} deinen Namen sagen'],
    ersterFolge: ['{W} zögert so lange, wie ein Atemzug dauert. Dann geht es an dir vorbei und voraus, als hätte es die ganze Zeit nur auf dich gewartet.', '{W} sieht dir in die Augen und lässt sich Zeit damit. Was es dort findet, scheint zu reichen.'],
    reise: ['Zwei Tage bist du unterwegs. Am dritten siehst du die ersten Dächer.', 'Der Weg ist lang und gibt dir Zeit, dich an alles zu erinnern, was du vergessen wolltest.', 'Du folgst der Straße, bis sie einen Namen bekommt.', 'Drei Nächte unter freiem Himmel, dann Mauern.', 'Unterwegs erzählt dir jeder etwas anderes über dein Ziel. Nur einer lacht dabei nicht.'],
    schick: ['{W} nach vorn schicken', '{W} soll es versuchen', 'Auf {W} vertrauen'], schickVerletzt: ['{W} schicken, obwohl es verletzt ist', '{W} noch einmal bitten, trotz der Wunden'],
    tritt: ['{W} tritt vor und senkt den Kopf.', '{W} braucht keine Aufforderung.'],
    trittGut: ['{W} tritt vor, und {F} weicht einen halben Schritt zurück. Nur einen halben. Aber du hast es gesehen.', '{W} ist, was {F} nicht leiden kann. Beide wissen es.'],
    trittSchlecht: ['{W} tritt vor. {F} mustert es und wirkt erleichtert. Das gefällt dir nicht.', '{W} stellt sich dem Falschen, und beide spüren es. Trotzdem bleibt es stehen.'],
    stand: {
      vorn: ['{F} atmet schwer. {W} bestimmt jetzt, wo gekämpft wird.', '{W} treibt {F} Schritt um Schritt zurück.', 'Es läuft gut. Du zwingst dich, das nicht zu denken.'],
      hinten: ['{W} hält sich, aber jede Antwort kommt etwas später.', 'Du siehst, wie {W} den Boden unter den Füßen sucht. {F} sieht es auch.', '{F} kreist enger. Es hat Zeit, ihr nicht.'],
      gleich: ['Sie umkreisen sich. Keiner gibt etwas her.', '{F} und {W} trennen sich, keuchend, beide noch auf den Beinen.', 'Noch ist nichts entschieden. Staub sinkt zwischen ihnen zu Boden.'],
      wund: ['{W} steht noch. Mehr kann man nicht sagen. Blut läuft ihm über die Flanke.', '{W} schwankt. Es sieht nicht {F} an, sondern dich.']
    },
    getroffen: ['Aber {F} erwischt {W} an der Seite. Der Schlag ist lauter als der Schrei.', 'Dann trifft es {W}, hart. Es steht wieder auf, nur langsamer als zuvor.', '{W} bezahlt dafür mit einer Wunde, die du bis hierher riechst.'],
    faellt: ['{W} bricht zusammen. Es atmet, aber für {W} ist dieser Kampf vorbei.', 'Die Beine von {W} geben nach. Du ziehst es hinter dich.'],
    richtigAber: ['Es war die richtige Entscheidung. {F} ist nur stärker, als du gehofft hast.', 'So hättest du es wieder gemacht. Und trotzdem steht {F} noch.'],
    falschAber: ['Es hätte schlimm enden müssen. Heute hattest du Glück.', '{W} rettet, was du gerade beinahe verschenkt hättest.'],
    flucht: ['Du gibst das Zeichen, und {W} versteht sofort. Rückwärts, Schritt für Schritt, bis {F} euch gehen lässt.', 'Es gibt Kämpfe, die man gewinnt, indem man am nächsten Tag noch da ist. Ihr rennt.']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PS_DATEN;
})(typeof self !== 'undefined' ? self : globalThis);
