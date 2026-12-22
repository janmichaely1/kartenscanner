// Pokestory: Wesen aller Pokémon in eigenen Worten, abgeleitet aus den Beschreibungstexten.
// Zeile n = Pokédex-Nummer n: englischer Name | deutscher Name (leer = gleich) | Thema | Verhalten (Satz nach dem Namen) | Spur (Akkusativ, optional)
// Themen: j Jagd, g Gift, l List, s Schutz, t Traum/Verstand, o Geist/Tod, f Feuer, w Wasser/Wetter/Eis, e Blitz/Licht, m Legende, r Rudel, b Kraft/Bau, k Klang/Schönheit, h Hunger, u stille Natur
(function (root) {
  'use strict';
  const RAW = `Bulbasaur|Bisasam|u|trägt seit der Geburt einen Samen auf dem Rücken, der leise wächst
Ivysaur|Bisaknosp|u|schleppt eine Knospe, die schwerer wird, je länger der Sommer dauert
Venusaur|Bisaflor|u|wandert immer dorthin, wo die Sonne scheint|den Duft einer riesigen Blüte
Charmander|Glumanda|f|verrät mit der Flamme am Schweif, wie es ihm wirklich geht
Charmeleon|Glutexo|f|lebt hoch in den Bergen, wo sein Schweif nachts wie ein Stern leuchtet
Charizard|Glurak|f|schmilzt mit seinem Atem sogar Felsen|glasig geschmolzenen Stein
Squirtle|Schiggy|w|zieht sich in den Panzer zurück und schießt dann mit Wasser
Wartortle|Schillok|m|gilt als Zeichen langen Lebens, wenn Moos auf seinem Panzer wächst
Blastoise|Turtok|w|macht sich schwer wie ein Fels, bevor es feuert
Caterpie|Raupy|b|klettert mit winzigen Saugfüßen jede Mauer hinauf
Metapod|Safcon|u|verharrt reglos in seiner Schale und wartet auf sein neues Leben
Butterfree|Smettbo|u|sammelt selbst im Regen Honig, ohne nass zu werden
Weedle|Hornliu|g|wehrt sich mit einer Nadel, die größer wirkt als es selbst
Kakuna|Kokuna|l|versteckt sich zwischen Ästen, bis seine Zeit kommt
Beedrill|Bibor|g|kommt selten allein, und jeder seiner Stacheln trifft
Pidgey|Taubsi|u|wirbelt Sand auf, wenn man ihm zu nahe kommt
Pidgeotto|Tauboga|j|trägt seine Beute meilenweit in ein verborgenes Nest
Pidgeot|Tauboss|j|stößt aus großer Höhe herab, ehe jemand den Schatten bemerkt|eine lange, helle Schwungfeder
Rattata|Rattfratz|h|baut sein Nest dort, wo es etwas zu fressen gibt|angenagte Vorräte
Raticate|Rattikarl|b|nagt sich durch jede Wand, wenn seine Zähne jucken|frische Nagespuren im Balken
Spearow|Habitak|j|scheucht alles aus dem Gras, was kleiner ist als es selbst
Fearow|Ibitak|j|steigt steil auf und stürzt sich dann ohne Laut herab
Ekans|Rettan|j|verschlingt seine Beute im Ganzen und schläft danach tagelang|eine abgestreifte, noch warme Haut
Arbok||j|trägt auf dem Bauch ein Muster, das jeden Blick festhält
Pikachu||e|prüft mit dem Schweif die Luft, bevor ein Gewitter kommt
Raichu||e|stellt die Ohren auf, wenn es vor Spannung knistert|schwarze Brandflecken im Holz
Sandshrew|Sandan|b|wälzt sich im trockenen Sand, um den Regen loszuwerden
Sandslash|Sandamer|b|gräbt so wild, dass ihm die Krallen brechen und nachwachsen|abgebrochene Krallen im Sand
Nidoran♀||g|meidet jeden Streit, bis man es in die Enge treibt
Nidorina||g|stellt bei Gefahr feine Widerhaken auf
Nidoqueen||s|versperrt mit dem eigenen Leib den Eingang zu seinen Jungen
Nidoran♂||g|lauscht mit großen Ohren und greift lieber zuerst an
Nidorino||g|senkt das Horn, sobald ihm etwas missfällt
Nidoking||j|zerbricht mit einem Schweifschlag, was ihm im Weg steht|einen geknickten Baumstamm
Clefairy|Piepi|k|tanzt bei Vollmond, und wer es sieht, soll glücklich werden
Clefable|Pixi|l|verschwindet, sobald es einen Menschen hört
Vulpix||l|täuscht eine Verletzung vor, um einem Stärkeren zu entkommen
Ninetales|Vulnona|m|trägt in jedem seiner neun Schweife eine andere alte Kraft
Jigglypuff|Pummeluff|t|singt, bis allen um es herum die Augen zufallen
Wigglytuff|Knuddeluff|t|wirkt sanft, vergisst aber keine Kränkung
Zubat||o|findet im Dunkeln jeden Weg, ohne ihn zu sehen
Golbat||j|trinkt, bis es zu schwer zum Fliegen ist
Oddish|Myrapla|u|wandert bei Mondschein und vergräbt sich am Tag|kleine Fußspuren, die im Beet enden
Gloom|Duflor|g|riecht nach Honig und klebt an allem fest|zähen Tropfen, die nach Honig riechen
Vileplume|Giflor|g|streut mit jedem Schritt feinen Staub, der müde macht
Paras||o|trägt Pilze auf dem Rücken, die langsam das Sagen übernehmen
Parasect|Parasek|o|gehorcht längst dem Pilz und nicht mehr sich selbst|einen feinen Kranz aus Sporen
Venonat|Bluzuk|e|folgt jedem Licht, das nachts brennt
Venomoth|Omot|g|streut schwarzen Staub, wenn es wütend ist, und weißen, wenn es warnt
Diglett|Digda|b|flieht vor dem Licht, weil es ihm die Kraft nimmt
Dugtrio|Digdri|b|taucht immer dort auf, wo niemand den Boden beobachtet|frisch aufgeworfene Erde
Meowth|Mauzi|l|liebt alles, was glänzt, und versteckt es unbemerkt|eine Münze, die nicht hierhergehört
Persian|Snobilikat|j|schleicht so weich, dass man erst die Krallen spürt
Psyduck|Enton|t|blickt ratlos drein und weiß nichts von seiner eigenen Macht
Golduck|Entoron|w|schwimmt wie ein Tänzer gegen jede Strömung
Mankey|Menki|j|gerät über Kleinigkeiten in Wut und vergisst dann den Grund
Primeape|Rasaff|j|tobt noch lange, nachdem der Streit vorbei ist|zerschlagene Zweige in Kopfhöhe
Growlithe|Fukano|s|weicht vor keinem Stärkeren zurück, wenn es jemanden beschützt
Arcanine|Arkani|m|wird in alten Liedern besungen, weil es an einem Tag Länder durchquert
Poliwag|Quapsel|w|trägt auf dem Bauch eine Spirale, die Reisende schwindlig macht
Poliwhirl|Quaputzi|w|bleibt immer feucht, damit seine Haut atmen kann
Poliwrath|Quappo|b|läuft mit schnellen Schritten sogar ein Stück übers Wasser
Abra||t|wirkt im Schlaf Wunder, die von seinen Träumen abhängen
Kadabra||t|schwebt beim Schlafen eine Handbreit über dem Boden|einen verbogenen Löffel
Alakazam|Simsala|t|erinnert sich an alles, was je geschehen ist
Machop|Machollo|b|hebt aus Langeweile Felsen|einen Findling, der gestern woanders lag
Machoke|Maschock|b|kennt keine Müdigkeit
Machamp|Machomei|b|schlägt mit vier Armen zu, ehe man den ersten kommen sieht
Bellsprout|Knofensa|o|trägt eine Knospe, die wie ein Menschengesicht aussieht
Weepinbell|Ultrigaria|g|ist randvoll mit Säure und bleibt trotzdem unversehrt
Victreebel|Sarzenia|g|lockt mit süßem Duft und löst auf, was hineinfällt
Tentacool|Tentacha|g|treibt durchsichtig im Wasser, bis es sticht
Tentacruel|Tentoxa|g|spannt achtzig Arme zu einem Netz aus Gift
Geodude|Kleinstein|b|sieht aus wie ein Stein und wird böse, wenn man darauf tritt
Graveler|Georok|b|rollt talwärts und lässt sich von nichts mehr aufhalten|eine breite Schleifspur am Hang
Golem|Geowaz|b|wird mit dem Alter zu einem bemoosten Hügel
Ponyta|Ponita|f|läuft den Seinen hinterher, bis es sie überholt
Rapidash|Gallopa|f|zieht im Galopp eine Mähne aus Licht hinter sich her|versengtes Gras in Form von Hufen
Slowpoke|Flegmon|u|merkt erst am nächsten Tag, dass ihm etwas wehtut
Slowbro|Lahmus|t|spürt keinen Schmerz, seit sich etwas in seinen Schweif verbissen hat
Magnemite|Magnetilo|e|schwebt summend und zieht jedes Stück Eisen an
Magneton||e|lässt in seiner Nähe alle Kompasse kreisen|einen Nagel, der auf der Spitze steht
Farfetch'd|Porenta|s|trennt sich nie von seiner Lauchstange
Doduo|Dodu|b|läuft mit zwei Köpfen, die sich abwechseln
Dodrio|Dodri|t|überlegt mit drei Köpfen und wird sich selten einig
Seel|Jurob|w|bricht mit der Stirn durch dickes Eis
Dewgong|Jugong|w|liegt nach dem Fressen träge in der Sonne
Grimer|Sleima|g|entstand aus Schlamm, auf den der Mond schien
Muk|Sleimok|g|macht krank, wer es nur streift|eine Spur, in der kein Gras mehr steht
Shellder|Muschas|b|öffnet seine Schale nur, wenn es sich sicher fühlt
Cloyster|Austos|b|schließt sich so fest, dass keine Kraft der Welt es öffnet
Gastly|Nebulak|o|füllt einen Raum lautlos mit betäubendem Dunst
Haunter|Alpollo|o|lauert im Dunkeln und lässt jeden schaudern, den es berührt
Gengar||o|freut sich über jeden Fluch, der sein Ziel findet
Onix||b|frisst sich durch den Berg und wird davon immer härter|einen Tunnel, der gestern nicht da war
Drowzee|Traumato|t|frisst Träume und erinnert sich an jeden einzelnen
Hypno||t|schwingt sein Pendel, bis alle gähnen
Krabby||w|bläst Schaum, um größer zu wirken
Kingler||b|besitzt eine Schere, die ihm selbst im Weg ist
Voltorb|Voltobal|e|sieht harmlos aus und verträgt keine Berührung
Electrode|Lektrobal|e|birgt so viel Kraft, dass ein Stoß genügt
Exeggcute|Owei|r|bildet immer eine Gruppe von sechs, die sich stumm versteht
Exeggutor|Kokowei|u|denkt mit jedem seiner Köpfe etwas anderes
Cubone|Tragosso|o|weint unter dem Schädel, den es nie abnimmt
Marowak|Knogga|o|schlägt mit einem Knochen Botschaften gegen den Fels
Hitmonlee|Kicklee|b|trifft mit seinen Beinen auch, wer sich in Sicherheit glaubt
Hitmonchan|Nockchan|b|schlägt schneller, als das Auge folgen kann
Lickitung|Schlurp|h|untersucht die Welt mit einer viel zu langen Zunge
Koffing|Smogon|g|schwebt, weil es leichter ist als die Luft, die es verdirbt
Weezing|Smogmog|g|besteht aus zweien, die nicht mehr voneinander loskommen
Rhyhorn|Rihorn|j|vergisst beim Losstürmen, warum es losgestürmt ist
Rhydon|Rizeros|b|bohrt sein Horn durch jeden Fels
Chansey|Chaneira|s|teilt sein Ei mit jedem, der verletzt ist
Tangela||u|verbirgt sich unter Ranken und lässt niemanden sein Gesicht sehen
Kangaskhan|Kangama|s|lässt sein Junges keinen Moment aus den Augen
Horsea|Seeper|w|schwimmt rückwärts, ohne sich umzusehen
Seadra|Seemon|g|trägt Gift in den Flossen, aus dem man Arznei macht
Goldeen|Goldini|w|gleitet durchs Wasser wie eine Tänzerin im Festkleid
Seaking|Golking|k|färbt sich im Herbst prächtig, um zu gefallen
Staryu|Sterndu|m|heilt jede Wunde, solange sein Kern leuchtet
Starmie||m|wechselt bei jedem Hinsehen die Farbe seines Kerns
Mr. Mime|Pantimos|l|stellt Wände auf, die niemand sieht
Scyther|Sichlor|j|zeigt sich nur als Schimmern im hohen Gras|sauber durchtrennte Halme
Jynx|Rossana|k|wiegt sich in einem Tanz, dem man sich schwer entzieht
Electabuzz|Elektek|e|sucht jedes Gewitter und trinkt die Blitze
Magmar||f|flimmert wie die Luft über einer Esse
Pinsir||b|gräbt sich jeden Abend ein und ist morgens voller Erde
Tauros||j|rennt los, sobald es ein Ziel vor Augen hat
Magikarp|Karpador|u|springt ohne Grund aus dem Wasser und landet selten günstig
Gyarados|Garados|m|hinterließ in alten Kriegen nichts als Ruinen|einen ausgerissenen Uferdamm
Lapras||s|trägt Reisende über das Meer und meidet jeden Kampf
Ditto||l|nimmt jede Gestalt an, verrät sich aber, wenn es lacht
Eevee|Evoli|u|könnte alles werden und hat sich noch nicht entschieden
Vaporeon|Aquana|w|spürt Stunden vorher, dass Regen kommt
Jolteon|Blitza|e|sträubt sein Fell zu Nadeln, zwischen denen es knistert
Flareon|Flamara|f|behält seine Atemluft im Leib, bis sie glüht
Porygon||t|wurde erschaffen und versucht zu verstehen, wozu
Omanyte|Amonitas|m|stammt aus einem Meer, das es nicht mehr gibt
Omastar|Amoroso|m|trägt ein Haus, das ihm eines Tages zu schwer wird
Kabuto||m|lebte schon, bevor jemand den Dingen Namen gab
Kabutops||m|folgte vor Urzeiten seiner Beute an Land
Aerodactyl||m|reißt mit Zähnen wie Sägen sogar Eisen auf
Snorlax|Relaxo|h|frisst und schläft, und nichts davon lässt es sich nehmen
Articuno|Arktos|m|bringt den Winter mit, wohin es auch fliegt|eine Feder, die nicht taut
Zapdos||m|nistet mitten im schwärzesten Gewitter|eine Feder, die knistert
Moltres|Lavados|m|umgibt sich mit einem Feuer, das nicht wärmt|eine Feder, die weiterglimmt
Dratini||w|häutet sich ständig und wächst dabei Stück für Stück
Dragonair|Dragonir|w|ändert das Wetter, wenn seine Kugeln aufleuchten
Dragonite|Dragoran|s|fliegt durch jeden Sturm, um Schiffbrüchige zu retten
Mewtwo|Mewtu|m|wurde gemacht, um zu gewinnen, und hat das nie verziehen
Mew||m|soll das erste von allen gewesen sein
Chikorita|Endivie|u|duftet süß und liegt am liebsten in der Sonne
Bayleef|Lorblatt|u|macht mit seinem Duft mutlose Menschen wieder munter
Meganium|Meganie|s|haucht verdorrtem Gras neues Leben ein
Cyndaquil|Feurigel|f|duckt sich, bis die Angst als Flamme aus dem Rücken schlägt
Quilava|Igelavar|f|fürchtet kein Feuer, weil sein Fell nicht brennt
Typhlosion|Tornupto|f|reibt sein Fell, bis die Luft zerreißt
Totodile|Karnimani|j|schnappt nach allem, auch nach denen, die es mag
Croconaw|Tyracroc|j|verliert Zähne und bekommt sie über Nacht zurück|einen fingerlangen Zahn
Feraligatr|Impergator|j|schüttelt den Kopf, wenn es zugebissen hat
Sentret|Wiesor|r|richtet sich auf dem Schweif auf und hält Wache
Furret|Wiesenior|l|kriecht in Gänge, in die ihm keiner folgen kann
Hoothoot||t|zählt die Stunden und irrt sich nie
Noctowl|Noctuh|t|sieht im schwächsten Licht jede Einzelheit
Ledyba||r|rückt mit den anderen zusammen, wenn es kalt wird
Ledian||m|trägt Sterne auf dem Rücken, die sich mit dem Himmel verändern
Spinarak|Webarak|b|spinnt Fäden, aus denen Fischer Netze knüpfen|einen Faden, fester als Seil
Ariados||l|webt seine Falle so, dass man sie erst innen bemerkt
Crobat|Iksbat|o|fliegt schneller als jeder Laut und landet ungern
Chinchou|Lampi|e|leuchtet zwischen seinen zwei Fühlern hin und her
Lanturn||e|schickt sein Licht aus großer Tiefe herauf
Pichu||e|erschrickt über seine eigenen Funken
Cleffa|Pii|m|soll mit einem Stern auf die Erde gefallen sein
Igglybuff|Fluffeluff|u|hüpft herum und kommt nicht zur Ruhe
Togepi||s|bringt dem Glück, der es sanft zu wecken versteht
Togetic||s|verliert den Mut, wenn Menschen unfreundlich sind
Natu||t|starrt dich an, ohne ein einziges Mal zu blinzeln
Xatu||t|sieht mit einem Auge, was war, und mit dem anderen, was kommt
Mareep|Voltilamm|e|bläht seine Wolle auf, bis es knistert
Flaaffy|Waaty|e|verliert Wolle dort, wo die Kraft zu groß wird
Ampharos||s|wies Schiffen früher mit seinem Schweif den Weg heim
Bellossom|Blubella|k|tanzt, bis seine Blüten leise klingen
Marill||w|taucht unter und kommt trocken wieder herauf
Azumarill||w|rollt die Ohren ein, bevor es ins Tiefe geht
Sudowoodo|Mogelbaum|l|stellt sich als Baum hin und hofft, dass es niemand gießt
Politoed|Quaxo|k|singt mit den anderen so laut, dass Hunde antworten
Hoppip|Hoppspross|r|hält sich an den anderen fest, damit der Wind es nicht holt
Skiploom|Hubelupf|w|öffnet seine Blüte, wenn das Wetter umschlägt
Jumpluff|Papungha|u|bestimmt selbst im Sturm, wo seine Samen landen
Aipom|Griffel|l|springt durch die Kronen und greift mit dem Schweif nach allem
Sunkern|Sonnkern|u|lebt von Tau und wartet auf bessere Tage
Sunflora|Sonnflora|u|verstummt, sobald die Sonne untergeht
Yanma||w|schlägt mit den Flügeln, bis Scheiben springen
Wooper|Felino|g|überzieht sich an Land mit einem giftigen Film
Quagsire|Morlord|u|stößt sich überall den Kopf und stört sich nicht daran
Espeon|Psiana|t|weiß einen Atemzug vorher, was gleich geschieht
Umbreon|Nachtara|o|leuchtet nur im Mondlicht und schweigt dazu
Murkrow|Kramurx|o|bringt Unglück, sagen die, die ihm nachts begegnen|eine schwarze Feder
Slowking|Laschoking|t|bleibt gelassen, wo andere längst rennen
Misdreavus|Traunfugil|o|zieht Schlafende an den Haaren, um sie schreien zu hören
Unown|Icognito|m|hängt an alten Wänden und sieht aus wie ein Schriftzeichen
Wobbuffet|Woingenau|s|greift niemals zuerst an und gibt jeden Schlag zurück
Girafarig||t|denkt mit dem Schweif manchmal etwas anderes als mit dem Kopf
Pineco|Tannza|l|wartet reglos im Geäst, bis etwas vorbeikommt
Forretress|Forstellka|b|verteidigt seinen Baum mit fliegenden Splittern|verstreute Splitter einer Schale
Dunsparce|Dummisel|l|gräbt sich rückwärts ein, wenn man es entdeckt
Gligar|Skorgla|j|hängt an der Klippe und lässt sich lautlos fallen
Steelix|Stahlos|b|frisst Eisenerde und wurde davon selbst zu Stahl
Snubbull||l|knurrt laut, damit niemand seine Angst bemerkt
Granbull||j|lässt den Kopf hängen, weil seine Zähne so schwer sind
Qwilfish|Baldorfish|g|schluckt Wasser, bis es zur stacheligen Kugel wird
Scizor|Scherox|j|schlägt mit Scheren zu, die wie Köpfe aussehen
Shuckle|Pottrott|s|braut aus Beeren einen Saft, der Kranke stärkt
Heracross|Skaraborn|b|hebelt jeden Gegner mit dem Horn aus|einen Baum ohne Rinde
Sneasel|Sniebel|l|schleicht nachts zu Nestern und kommt nie mit leeren Klauen|drei feine Kratzer an der Tür
Teddiursa||h|versteckt Vorräte an Orten, die nur es selbst kennt
Ursaring||j|markiert die besten Bäume mit seinen Krallen
Slugma|Schneckmag|f|muss in Bewegung bleiben, sonst wird es zu Stein|eine erkaltete Schlackespur
Magcargo||f|trägt ein Haus, aus dem Flammen schlagen
Swinub|Quiekel|w|schnüffelt am Boden und findet manchmal heiße Quellen
Piloswine|Keifel|w|stellt die Haare auf, wenn es Eis unter sich spürt
Corsola|Corasonn|k|wächst zu Ästen, die man früher für Schmuck hielt
Remoraid||w|trifft mit einem Wasserstrahl jedes Ziel
Octillery||l|verkriecht sich in Felslöcher und greift mit vielen Armen heraus
Delibird|Botogel|s|teilt sein Futter mit denen, die sich verlaufen haben
Mantine|Mantax|w|gleitet so ruhig dahin, dass kleinere Wesen in seinem Schatten reisen
Skarmory|Panzaeron|b|zieht seine Jungen in einem Nest aus Dornen auf|eine Feder, scharf wie eine Klinge
Houndour|Hunduster|r|ruft mit einem anderen Laut, wenn es jagt
Houndoom|Hundemon|o|heult, und alles andere wird still
Kingdra|Seedraking|w|schläft am Meeresgrund, und sein Erwachen macht Strudel
Phanpy||b|trägt mehr, als seine Größe glauben lässt
Donphan||b|walzt Mauern nieder, wenn die Herde bedroht ist
Porygon2||t|tut Dinge, die ihm niemand beigebracht hat
Stantler|Damhirpl|t|zieht mit seinem Geweih den Blick und dann den Verstand an sich
Smeargle|Farbeagle|k|malt mit dem Schweif Zeichen, die nur es selbst versteht|einen bunten Pfotenabdruck
Tyrogue|Rabauz|b|fordert jeden heraus, der größer ist
Hitmontop|Kapoera|b|kreiselt auf dem Kopf, bis es sich in den Boden bohrt
Smoochum|Kussilla|k|erkundet die Welt mit den Lippen
Elekid||e|fühlt sich mitten im Unwetter am wohlsten
Magby||f|atmet Funken, wenn es sich aufregt
Miltank||s|gibt Milch, die Müde wieder auf die Beine bringt
Blissey|Heiteira|s|spürt Traurigkeit und kommt von selbst herbei
Raikou||m|trägt den Donner in der Stimme
Entei||m|wird geboren, wenn irgendwo ein Berg Feuer speit
Suicune||m|reinigt trübes Wasser mit einem einzigen Schritt|klares Wasser in einem Hufabdruck
Larvitar||b|frisst sich durch einen Berg und schläft dann, um zu wachsen
Pupitar||b|bewegt sich in seiner Hülle, als wäre sie nicht da
Tyranitar|Despotar|j|verschiebt mit seinen Schritten ganze Hügel
Lugia||m|hütet das Meer und ruft den Sturm, wenn man es stört|eine silberne Feder, schwer wie Blei
Ho-Oh||m|zieht im Flug einen Regenbogen hinter sich her|eine Feder in sieben Farben
Celebi||m|wandert durch die Zeit, und wo es war, treibt der Wald aus
Treecko|Geckarbor|l|läuft kopfüber an Decken entlang
Grovyle|Reptain|l|springt von Ast zu Ast, ohne ein Blatt zu bewegen
Sceptile|Gewaldro|s|fällt mit den Klingen an seinen Armen nur kranke Bäume
Torchic|Flemmli|f|fühlt sich warm an wie ein frisches Brot
Combusken|Jungglut|f|tritt zu, und danach wächst dort nichts mehr|einen verkohlten Krallenabdruck
Blaziken|Lohgock|f|springt über Häuser, wenn seine Handgelenke brennen
Mudkip|Hydropi|w|spürt mit der Kopfflosse jede Strömung, auch die von Gefühlen
Marshtomp|Moorabbel|w|kommt im Morast schneller voran als andere auf der Straße
Swampert|Sump|w|zieht ein Schiff an Land, wenn es sein muss
Poochyena|Fiffyen|r|verfolgt eine Spur, bis die Beute aufgibt
Mightyena|Magnayen|r|jagt im Rudel und lässt keinem eine Lücke
Zigzagoon|Zigzachs|u|läuft im Zickzack, weil es alles zugleich sehen will|eine Spur, die ständig die Richtung wechselt
Linoone|Geradaks|j|rennt nur geradeaus und hasst Kurven
Wurmple|Waumpel|g|wehrt Vögel mit zwei Stacheln am Hinterleib ab
Silcoon|Schaloko|u|hängt am Seidenfaden und trinkt den Regen
Beautifly|Papinella|k|trägt Flügel, für die Menschen über Berge gereist sind
Cascoon|Panekon|o|merkt sich im Kokon jeden, der ihm wehgetan hat
Dustox|Pudox|g|streut Staub, sobald nachts ein Licht brennt
Lotad|Loturzel|w|lässt Kleinere auf sich über den Teich fahren
Lombre|Lombrero|l|zieht Anglern heimlich an der Schnur
Ludicolo|Kappalores|k|tanzt zu jeder Musik und wird davon stärker
Seedot|Samurzel|l|hängt wie eine Eichel am Ast und lässt sich im richtigen Moment fallen
Nuzleaf|Blanas|o|spielt eine Flöte, nach der man sich verläuft
Shiftry|Tengulist|m|ruft mit seinem Fächer kalten Wind über das Land
Taillow|Schwalbini|u|flieht vor der Kälte und kennt jeden Weg nach Süden
Swellow|Schwalboss|u|zieht am Himmel Kreise und stößt nur nieder, wenn es lohnt
Wingull||w|lässt sich vom Aufwind tragen und trägt Futter im Schnabel
Pelipper||s|bringt Eier und Kleine im Schnabel in Sicherheit
Ralts|Trasla|t|wärmt sich an guten Gefühlen und versteckt sich vor schlechten
Kirlia||k|tanzt, wenn sein Mensch glücklich ist
Gardevoir|Guardevoir|s|würde für den einen, dem es vertraut, alles aufgeben
Surskit|Gehweiher|w|erscheint nach dem Regen in jeder Pfütze
Masquerain|Maskeregen|l|zeigt auf den Flügeln Augen, die nicht seine sind
Shroomish|Knilz|g|verstreut Sporen, wenn man es erschreckt
Breloom|Kapilz|g|tänzelt heran und schlägt aus großer Entfernung zu
Slakoth|Bummelz|t|macht schon beim Zusehen müde
Vigoroth|Muntier|j|wird krank, wenn es stillsitzen muss
Slaking|Letarking|b|sammelt beim Faulenzen Kraft für einen einzigen Schlag
Nincada||b|lebt jahrelang unter der Erde und saugt an Wurzeln
Ninjask||w|fliegt so schnell, dass man es nur hört
Shedinja|Ninjatom|o|ist die leere Hülle eines anderen, und sie bewegt sich
Whismur|Flurmel|k|erschrickt vor der eigenen Stimme und schreit dann noch lauter
Loudred|Krakeelo|k|brüllt Schindeln von den Dächern
Exploud|Krawumms|k|sendet Töne, die man eher spürt als hört
Makuhita||b|rennt gegen Bäume, bis sie nachgeben oder es selbst
Hariyama||b|misst sich gern mit Größeren und hilft ihnen danach auf
Azurill||w|hüpft auf seinem Schweif, als wäre er ein Ball
Nosepass|Nasgnet|e|zieht Eisen an und dreht die Nase immer nach Norden
Skitty|Eneco|l|jagt den eigenen Schweif, bis ihm schwindlig wird
Delcatty|Enekoro|k|putzt sich, sobald es einen Platz gefunden hat, der ihm gefällt
Sableye|Zobiris|o|frisst Edelsteine und hat selbst welche als Augen|einen angebissenen Kristall
Mawile|Flunkifer|l|lächelt lieb und beißt mit dem zweiten Maul
Aron|Stollunior|b|frisst Eisen und lässt Zäune ohne Nägel zurück|einen halb gefressenen Pflug
Lairon|Stollrak|b|prallt im Streit um sein Revier wie ein Amboss auf
Aggron|Stolloss|b|beansprucht einen ganzen Berg und pflegt ihn wie einen Garten
Meditite|Meditie|t|fastet und übt, bis es über dem Boden schwebt
Medicham|Meditalis|t|ahnt den Schlag, bevor er beginnt
Electrike|Frizelbliz|e|lädt sein Fell auf, um schneller zu laufen
Manectric|Voltenso|e|trägt eine Gewitterwolke mit sich herum
Plusle||e|feuert andere an und sprüht dabei Funken
Minun||e|tröstet Verlierer mit kleinen Funken
Volbeat||e|malt mit seinem Licht Zeichen in die Nacht
Illumise||e|lenkt mit süßem Duft die Lichter der anderen
Roselia||g|blüht in seltener Farbe, wenn sein Wasser rein ist
Gulpin|Schluppuck|h|besteht fast nur aus Magen
Swalot|Schlukwech|h|schluckt alles in einem Stück und bereut nichts
Carvanha|Kanivanha|j|zerbeißt mit seinem Schwarm ganze Boote|einen Bootsrumpf voller Bissspuren
Sharpedo|Tohaido|j|riecht Blut im Wasser aus einem Tagesmarsch Entfernung
Wailmer||w|springt wie ein Ball, wenn es zu viel Meer getrunken hat
Wailord||m|ist so groß, dass Seeleute es für eine Insel hielten
Numel|Camaub|f|trägt Glut im Höcker und fürchtet keinen Winter
Camerupt||f|lebt in Kratern und spuckt Lava, wenn es wütend wird
Torkoal|Qurtel|f|verbrennt Kohle in seinem Panzer und bläst bei Gefahr Ruß aus
Spoink||t|hüpft ohne Pause, weil sein Herz sonst stehen bliebe
Grumpig|Groink|t|tanzt und lenkt dabei den Willen der Zuschauer
Spinda|Pandir|l|taumelt so seltsam, dass niemand es trifft
Trapinch|Knacklion|l|wartet am Grund eines Sandtrichters auf einen Fehltritt|einen Trichter im Sand
Vibrava||w|summt mit den Flügeln, bis der Kopf schmerzt
Flygon|Libelldra|m|verbirgt sich in dem Sandsturm, den es selbst entfacht
Cacnea|Tuska|u|hebt Wasser für dreißig Tage auf
Cacturne|Noktuska|o|folgt müden Wanderern und wartet, bis sie fallen
Swablu|Wablu|u|kann keinen Schmutz sehen, ohne ihn wegzuwischen
Altaria||k|summt über den Wolken, und unten träumt man davon
Zangoose|Sengo|j|sträubt sich vor Hass, wenn es Schlangen riecht
Seviper|Vipitis|g|wetzt seinen Schweif, bevor es alte Feinde trifft
Lunatone|Lunastein|t|kommt aus einem Krater und schläfert mit seinem Blick ein
Solrock|Sonnfel|e|dreht sich und blendet wie die Mittagssonne
Barboach|Schmerbe|w|entgleitet jeder Hand und jedem Netz
Whiscash|Welsar|b|wacht über seinen Sumpf und lässt die Erde beben
Corphish|Krebscorps|h|lebt noch in dem Wasser, das alle anderen aufgegeben haben
Crawdaunt|Krebutack|j|geht auf jeden los, der seinem Teich zu nahe kommt
Baltoy|Puppance|m|kreiselt auf einem Fuß, wie es Tonfiguren in alten Bildern tun
Claydol|Lepumentas|m|war einst eine Lehmfigur, bis ein Licht sie traf
Lileep|Liliep|m|wiegte sich schon am Grund eines Urmeeres
Cradily|Wielie|m|sieht aus wie eine Blume und ist keine
Anorith||m|jagte in einem Meer, das längst Gebirge ist
Armaldo||m|schlägt mit dem Schweif Kerben in den Fels
Feebas|Barschwa|u|ist hässlich, zäh und wird von allen übersehen
Milotic||s|beruhigt mit seinem Anblick selbst rohe Herzen
Castform|Formeo|w|wechselt mit dem Wetter Gestalt und Laune
Kecleon||l|nimmt jede Farbe an und behält nur seinen Zickzackstreifen
Shuppet||o|hängt unter dem Dach derer, die Rache wollen
Banette||o|war eine Puppe, die jemand weggeworfen hat|eine Stoffpuppe mit offenem Mund
Duskull|Zwirrlicht|o|holt nachts Kinder, sagen die Alten, und niemand lacht dabei
Dusclops|Zwirrklop|o|ist hohl, und was hineinfällt, kommt nicht zurück
Tropius||s|trägt süße Früchte am Hals und lässt Kinder davon essen
Chimecho|Palimpalim|k|klingt wie ein Glöckchen, wenn der Wind es trägt
Absol||o|erscheint vor jedem Unglück, um zu warnen, und wird dafür verjagt
Wynaut|Isso|s|drängt sich nachts an die anderen und fürchtet das Alleinsein
Snorunt|Schneppke|w|spielt im tiefsten Frost, als wäre es Mai
Glalie|Firnontor|w|friert die Luft ein, damit nichts entkommt
Spheal|Seemops|w|rollt über Eisschollen, weil es schlecht schwimmt
Sealeo|Seejong|w|balanciert Fundstücke auf der Nase, um sie zu verstehen
Walrein|Walraisa|w|zerschlägt mit den Hauern Packeis
Clamperl|Perlu|k|formt eine einzige Perle, für die Menschen morden würden|eine leere Perlmuttschale
Huntail|Aalabyss|o|steigt nur herauf, wenn etwas Schlimmes bevorsteht
Gorebyss|Saganabyss|k|trinkt andere leer und sieht dabei wunderschön aus
Relicanth||m|schwimmt unverändert seit einer Zeit ohne Menschen
Luvdisc|Liebiskus|k|wird verschenkt, wenn zwei sich etwas versprechen
Bagon|Kindwurm|b|springt jeden Tag von der Klippe, weil es fliegen will
Shelgon|Draschel|b|sitzt still in seiner Hülle und träumt vom Himmel
Salamence|Brutalanda|j|verbrennt vor Freude Wiesen, seit es endlich fliegen kann|breite Brandstreifen quer über die Weide
Beldum|Tanhel|e|schwebt mit einer Kraft, die Eisen singen lässt
Metang||t|denkt mit zwei Köpfen und greift mit beiden an
Metagross||t|rechnet jeden Zug zu Ende, bevor es sich bewegt
Regirock||m|ersetzt verlorene Steine durch neue und schläft weiter
Regice||m|lässt alles um sich gefrieren und fragt nicht warum
Registeel||m|besteht aus einem Metall, das keiner kennt
Latias||s|macht sich mit seinen Daunen unsichtbar und fühlt mit
Latios||s|zeigt anderen, was es gesehen hat, als wäre es ein Traum
Kyogre||m|soll mit seinem Regen das Meer gemacht haben
Groudon||m|soll mit seinem Feuer das Land gehoben haben
Rayquaza||m|lebt über den Wolken und kommt nur, um Streit zu beenden
Jirachi||m|erwacht alle tausend Jahre und erfüllt Wünsche
Deoxys||m|fiel mit einem Stein vom Himmel und ist nicht von hier
Turtwig|Chelast|u|trinkt mit dem Panzer und wird im Regen schwerer
Grotle|Chelcarain|s|weiß, wo reines Wasser ist, und trägt andere hin
Torterra|Chelterrar|m|trägt einen Wald auf dem Rücken, in dem andere geboren werden
Chimchar|Panflam|f|löscht sein Feuer nur, wenn es schläft
Monferno|Panpyro|f|stürzt sich von Decken und Wänden herab
Infernape|Panferno|f|kämpft mit allen Gliedern zugleich und lacht dabei
Piplup|Plinfa|w|ist zu stolz, um sich helfen zu lassen
Prinplup|Pliprin|w|hält sich für den Wichtigsten und bleibt darum allein
Empoleon|Impoleon|w|schneidet Eis mit den Flügeln, wenn man seine Ehre verletzt
Starly|Staralili|r|ist allein schwach und im Schwarm laut
Staravia||r|zankt sich um jede Wiese
Staraptor||j|verließ seinen Schwarm und jagt seitdem allein
Bidoof|Bidiza|b|nagt ständig, sonst wachsen ihm die Zähne über den Kopf|sauber gefällte junge Birken
Bibarel|Bidifas|b|baut Dämme, die ganze Täler verändern
Kricketot|Zirpurze|k|klappert beim Stolpern wie ein kleines Glockenspiel
Kricketune|Zirpeise|k|spielt nachts Weisen, die niemand gelehrt hat
Shinx|Sheinux|e|glüht auf, wenn es sich fürchtet
Luxio||e|betäubt mit den Spitzen seiner Krallen
Luxray|Luxtra|e|sieht durch Wände und findet jeden, der sich versteckt|zwei goldene Augen im Dunkel
Budew|Knospi|g|wird giftiger, je reiner das Wasser ist
Roserade||g|lockt mit Duft und hält zwei Sorten Gift bereit
Cranidos|Koknodon|m|rennt seit Urzeiten mit dem Kopf voran durch den Wald
Rampardos|Rameidon|m|zerschlägt alles mit der Stirn und wird davon nicht klüger
Shieldon|Schilterus|m|trägt ein Gesicht wie eine Burgmauer
Bastiodon|Bollterus|s|stellt sich vor die Schwachen und weicht nicht
Burmy||u|näht sich aus allem, was es findet, einen Mantel
Wormadam|Burmadame|u|hat seinen Mantel so lange getragen, dass er zu ihm gehört
Mothim|Moterpel|l|stiehlt nachts Honig, ohne dass jemand aufwacht
Combee|Wadribie|r|schläft zu Hunderten an einen Haufen gedrängt
Vespiquen|Honweisel|r|zieht in seinem Leib die Jungen auf und befehligt den ganzen Schwarm
Pachirisu||e|reibt mit einem Freund die Backen, um Kraft zu teilen
Buizel|Bamelin|w|treibt mit aufgeblähtem Ring und beobachtet das Ufer
Floatzel|Bojelin|s|trägt Ertrinkende auf dem Rücken an Land
Cherubi|Kikugi|u|schmeckt süß und lebt gefährlich
Cherrim|Kinoso|u|zeigt sein Gesicht nur der Sonne
Shellos|Schalellos|g|sondert Farbe ab, wenn man es drückt|eine violette Schleimspur
Gastrodon||w|kriecht bei langem Regen bis in die Berge
Ambipom|Ambidiffel|l|greift mit zwei Schweifen, was andere mit Händen nicht erreichen
Drifloon|Driftlon|o|sieht aus wie ein Ballon, und manches Kind hielt sich daran fest
Drifblim|Drifzepeli|o|trägt Seelen fort, wohin weiß niemand
Buneary|Haspiror|b|zerschlägt mit den Ohren Steine
Lopunny|Schlapor|k|tritt zu, wenn man seine Ohren anfasst
Mismagius|Traunmagil|o|ahmt Stimmen nach und lacht, wenn man ihnen folgt
Honchkrow|Kramshef|o|befiehlt über Krähen und verzeiht keinen Fehler
Glameow|Charmian|l|zeigt die Krallen, wenn es will, und schnurrt, wenn es etwas will
Purugly|Shnurgarst|l|schnürt sich die Taille, damit es gefährlicher wirkt
Chingling|Klingplim|k|klingt innen wie eine kleine Glocke, wenn es springt
Stunky|Skunkapuh|g|riecht man eine Meile gegen den Wind
Skuntank||g|versprüht einen Gestank, der wochenlang bleibt|einen Geruch, der die Augen tränen lässt
Bronzor|Bronzel|m|sieht aus wie ein Spiegel aus einem alten Grab
Bronzong||m|öffnet den Himmel für Regen, wenn man es bittet
Bonsly|Mobai|u|weint nur, um überschüssiges Wasser loszuwerden
Mime Jr.|Pantimimi|l|macht alles nach und ist weg, ehe man lacht
Happiny|Wonneira|s|trägt einen runden Stein bei sich und schenkt ihn, wem es vertraut
Chatot|Plaudagei|l|spricht Worte nach, die nicht für alle bestimmt waren
Spiritomb|Kryppuk|o|wurde wegen seiner Untaten in einen Stein gebannt|einen gesprungenen Bannstein
Gible|Kaumalat|j|springt aus Löchern in Höhlenwänden
Gabite|Knarksel|l|hortet Edelsteine und kennt jeden davon
Garchomp|Knakrack|j|fliegt schneller als ein Pfeil und verfehlt nichts
Munchlax|Mampfaxo|h|versteckt Essen im Fell und vergisst es dort
Riolu||s|läuft eine ganze Nacht, um jemanden zu warnen
Lucario||s|spürt, was in anderen vorgeht, auch wenn sie lügen
Hippopotas||r|wandert mit verschlossener Nase durch den Sand
Hippowdon|Hippoterus|j|reißt sein Maul auf, um zu zeigen, wem der Weg gehört
Skorupi|Pionskora|g|wartet unter dem Sand mit erhobenem Schweif
Drapion|Piondragi|j|lässt niemanden ungestraft durch sein Ödland ziehen
Croagunk|Glibunkel|g|bläht die Backen, bis es unheimlich gurrt
Toxicroak|Toxiquak|g|quakt, bis sein Gift schäumt
Carnivine|Venuflibis|l|hängt wie eine Pflanze im Baum und schnappt zu
Finneon||e|speichert den Tag und leuchtet in der Nacht
Lumineon||e|lockt mit seinem Licht mehr an, als ihm lieb ist
Mantyke|Mantirps|s|schwimmt mit Fremden und kämpft an ihrer Seite
Snover|Shnebedeck|w|steckt die Füße in den Schnee und trinkt die Kälte
Abomasnow|Rexblisar|m|ruft den Schneesturm, um allein zu sein
Weavile|Snibunna|l|ritzt Zeichen in Rinde, die nur die Seinen lesen|frische Zeichen in der Rinde
Magnezone||e|sendet Rufe aus, und irgendetwas antwortet
Lickilicky|Schlurplek|h|leckt alles an, und danach fühlt man die Stelle nicht mehr
Rhyperior|Rihornior|b|fängt jeden Schlag ab und bohrt dann zurück
Tangrowth|Tangoloss|u|wuchert im Sommer, bis man seine Augen nicht mehr sieht
Electivire|Elevoltek|e|lässt helle Funken zwischen den Hörnern springen
Magmortar|Magbrant|f|schleudert Glut aus den Armen und atmet Rauch
Togekiss||s|erscheint nur dort, wo Frieden herrscht
Yanmega||j|trägt einen Menschen davon, ohne langsamer zu werden
Leafeon|Folipurba|u|macht die Luft um sich rein, während es schläft
Glaceon|Glaziola|w|lässt sein Fell zu Nadeln gefrieren
Gliscor|Skorgro|o|hängt kopfüber und beobachtet, bis du müde wirst
Mamoswine|Mamutel|m|stapfte schon durch das Eis, das die Täler geformt hat
Porygon-Z||t|sieht Dinge, für die sein Verstand nicht gemacht ist
Gallade|Galagladi|s|verlängert die Klingen an seinen Armen, um andere zu schützen
Probopass|Voluminas|b|lenkt drei kleine Diener mit unsichtbarer Kraft
Dusknoir|Zwirrfinst|o|hört Befehle aus einem Reich, in das niemand freiwillig geht
Froslass|Frosdedje|o|haucht Wanderer zu Eis und schmückt damit seine Höhle|Eisblumen auf der Innenseite der Tür
Rotom||l|fährt in Gegenstände und lässt sie tun, was es will
Uxie|Selfe|m|brachte den Menschen das Wissen, sagt man
Mesprit|Vesprit|m|schläft am Grund eines Sees, während sein Geist umherfliegt
Azelf|Tobutz|m|hält schlafend die Welt im Gleichgewicht
Dialga||m|lässt mit seinem Herzschlag die Zeit fließen
Palkia||m|faltet den Raum, als wäre er Tuch
Heatran||m|trägt flüssiges Gestein im Blut
Regigigas||m|zog einst mit bloßen Händen die Länder zurecht
Giratina||o|wurde in eine Welt verbannt, die unter unserer liegt
Cresselia||s|schenkt mit einer Feder gute Träume|eine Feder, hell wie der Halbmond
Phione||w|treibt weit hinaus und findet immer zurück
Manaphy||m|wurde am Meeresgrund geboren und verbindet Herzen
Darkrai||o|schickt Albträume, ohne es zu wollen
Shaymin||s|macht aus vergiftetem Boden eine Blumenwiese|eine Blüte mitten im Ödland
Arceus||m|war schon da, bevor es etwas gab
Victini||m|schenkt dem den Sieg, den es ausgewählt hat
Snivy|Serpifeu|u|bleibt kühl und denkt, bevor es handelt
Servine|Efoserp|u|gleitet über den Boden, als hätte es kein Gewicht
Serperior|Serpiroyal|u|zwingt mit einem einzigen Blick andere in die Knie
Tepig|Floink|f|niest Rauch, wenn es erkältet ist
Pignite|Ferkokel|f|wird schneller, je heißer es ihm wird
Emboar|Flambir|b|trägt einen Bart aus Feuer und schlägt zu wie ein Schmied
Oshawott|Ottaro|w|pariert mit der Muschel und schlägt sofort zurück
Dewott|Zwottronin|w|übt jeden Tag mit zwei Muschelklingen
Samurott|Admurai|s|führt sein Schwert ohne Zorn und ohne Gnade
Patrat|Nagelotz|r|hält Wache und gibt mit dem Schweif Zeichen
Watchog|Kukmarda|j|sieht auch im Dunkeln und lässt sein Fell aufblitzen
Lillipup|Yorkleff|s|stellt sich Stärkeren, aber nur, wenn der Kampf gerecht ist
Herdier|Terribark|s|steht seit Menschengedenken an der Seite der Menschen
Stoutland|Bissbark|s|führt Verirrte aus dem Schnee nach Hause
Purrloin|Felilou|l|bezaubert dich vorn, während hinten der Beutel leichter wird|einen aufgeschnittenen Beutel
Liepard|Kleoparda|j|kommt lautlos von hinten und geht im Kreis um seine Beute
Pansage|Vegimak|s|findet Beeren und teilt sie, ehe es selbst isst
Simisage|Vegichita|j|schwingt einen dornigen Schweif und schmeckt bitter
Pansear|Grillmak|f|wohnt in warmen Höhlen und röstet, was es findet
Simisear|Grillchita|f|sprüht Funken, wenn es sich freut
Panpour|Sodamak|s|trägt Wasser auf dem Kopf, das jeden Garten rettet
Simipour|Sodachita|w|löscht mit dem Schweif und füllt sich danach wieder auf
Munna|Somniam|t|frisst Träume und atmet bunten Dunst aus|rosafarbenen Dunst unter der Tür
Musharna|Somnivora|t|schläft immer und zeigt anderen, was sie geträumt haben
Pidove|Dusselgurr|u|versteht vieles falsch und meint es gut
Tranquill|Navitaub|s|findet zurück, egal wie weit man es fortschickt
Unfezant|Fasasnob|k|prahlt mit seinem Kopfschmuck und folgt nur, wen es achtet
Blitzle|Elezeba|e|spricht mit den Seinen durch Blitze in der Mähne
Zebstrika|Zebritz|e|wirft Blitze in alle Richtungen, wenn man es reizt
Roggenrola|Kiesling|b|geht jedem Geräusch nach und fühlt sich immer warm an
Boldore|Sedimantur|b|lauscht mit dem ganzen Körper und dreht sich niemals um
Gigalith|Brockoloss|b|sammelt Sonnenlicht und schleudert es als Feuer
Woobat|Fleknoil|l|flattert blind durch Höhlen und hinterlässt Herzen an den Wänden
Swoobat|Fletiamo|k|soll Glück bringen, wenn es bleibt
Drilbur|Rotomurf|b|bohrt sich mit gefalteten Klauen durch jeden Grund
Excadrill|Stalobor|b|gräbt Gänge, in denen eine Stadt verschwinden könnte|einen Stollen mit polierten Wänden
Audino|Ohrdoch|s|hört am Herzschlag, wie es jemandem geht
Timburr|Praktibalk|b|trägt immer einen Balken, der etwas zu schwer ist
Gurdurr|Strepoli|b|reißt lieber ein, als aufzubauen
Conkeldurr|Meistagrif|b|lehnt auf zwei Pfeilern und kennt das Geheimnis fester Mauern
Tympole|Schallquap|k|warnt mit Tönen, die kein Mensch hört
Palpitoad|Mebrana|k|trübt mit seinem Quaken die Sinne
Seismitoad|Branawarz|b|lässt mit seinen Beulen den Boden zittern
Throh|Jiutesto|b|wirft jeden, der größer ist, und verneigt sich danach
Sawk|Karadonis|b|übt in den Bergen, bis seine Fäuste bluten
Sewaddle|Strawickl|u|schneidert sich Kleider aus Laub|ein sauber vernähtes Blatt
Swadloon|Folikon|u|wickelt sich in Blätter und wartet den Winter ab
Leavanny|Matrifol|s|näht Kleider für die Kleinen und wärmt ihre Eier
Venipede|Toxiped|g|beißt nach Vögeln und lähmt sie
Whirlipede|Rollum|u|ist friedlich, bis man es bedrängt, und rollt dann los
Scolipede|Cerapendra|j|holt jeden ein und kennt keine Gnade
Cottonee|Waumboll|u|lässt sich vom Wind tragen, wohin er will
Whimsicott|Elfun|l|schlüpft durch jeden Spalt und treibt Unfug|ein Büschel weißer Wolle in einer Ritze
Petilil|Lilminip|u|trägt Blätter, die bitter sind und wieder munter machen
Lilligant|Dressella|k|blüht nur, wenn sich jemand richtig kümmert
Basculin|Barschuft|j|streitet mit jedem, der eine andere Farbe trägt
Sandile|Ganovil|l|schläft tief im Sand, und nur die Augen schauen heraus
Krokorok|Rokkaiman|r|jagt nachts mit den Seinen und führt jeden im Kreis
Krookodile|Rabigator|j|dreht sich, wenn es zugebissen hat, und lässt nicht los
Darumaka|Flampion|f|schläft sofort ein, wenn sein Feuer klein wird
Darmanitan|Flampivian|f|schlägt mit einem Hieb ein Tor aus den Angeln
Maractus|Maracamba|k|tanzt mit klapperndem Körper Vögel in die Flucht
Dwebble|Lithomith|b|sucht einen Stein, der als Haus taugt, und trägt ihn fort|eine Mauer, in der ein Stein fehlt
Crustle|Castellith|b|knackt mit den Scheren sogar Rüstungen
Scraggy|Zurrok|j|hält jeden Blick für eine Herausforderung
Scrafty|Irok|r|führt eine Bande und tritt für sie ein
Sigilyph|Symvolara|m|fliegt über versunkenen Städten immer dieselbe Bahn
Yamask|Makabaja|o|trägt eine Maske, die einmal sein eigenes Gesicht war
Cofagrigus|Echnatoll|o|sieht aus wie ein Sarg aus Gold und wartet auf Diebe
Tirtouga|Galapaflos|m|taucht so tief, wie die Erinnerung reicht
Carracosta|Karippas|m|lag im Stein, bis jemand es weckte
Archen|Flapteryx|m|kann nicht fliegen und springt darum umso weiter
Archeops|Aeropteryx|m|braucht viel Anlauf, um in den Himmel zu kommen
Trubbish|Unratütox|g|entstand aus dem, was andere weggeworfen haben
Garbodor|Deponitox|g|atmet Abfall ein und Gift wieder aus
Zorua||l|gibt sich als schweigsames Kind aus|die Fußspuren eines Kindes, die als Pfoten enden
Zoroark||l|täuscht ganze Heere, um sein Rudel zu schützen
Minccino|Picochilla|u|begrüßt Freunde, indem es ihren Schweif berührt
Cinccino|Chillabell|u|duldet kein Staubkorn und lässt alles glänzen
Gothita|Mollimorba|t|starrt auf etwas, das sonst niemand sieht
Gothorita|Hypnomorba|t|lockt Kinder in klaren Nächten aus dem Haus
Gothitelle|Morbitesse|t|liest die Zukunft in den Sternen und fürchtet sie
Solosis|Monozyto|t|spricht in Gedanken und erschrickt, wenn es laut wird
Duosion|Mitodos|t|ist nur stark, wenn beide Hälften dasselbe wollen
Reuniclus|Zytomega|t|schüttelt Hände und weiß danach alles
Ducklett|Piccolente|w|sprüht Wasser aus den Federn und fliegt davon
Swanna|Swaroness|k|tanzt in der Dämmerung im Kreis der Seinen
Vanillite|Gelatini|w|lässt es schneien, wenn es sich wohlfühlt
Vanillish|Gelatroppo|w|wächst in jedem kalten Winter ein Stück
Vanilluxe|Gelatwino|w|friert in seiner Wut Freund und Feind ein
Deerling|Sesokitz|u|wechselt mit den Jahreszeiten Fell und Geruch
Sawsbuck|Kronjuwild|s|bringt den Frühling, wenn es über die Hügel zieht
Emolga||e|gleitet zwischen den Bäumen und lässt es dabei blitzen
Karrablast|Laukaps|b|wartet auf jemanden, ohne den es nie erwachsen wird
Escavalier|Cavalanzas|s|trägt eine geraubte Rüstung wie ein echter Ritter
Foongus|Tarnpignon|l|sieht aus wie etwas, das jemand verloren hat
Amoonguss|Hutsassa|g|streut Sporen, aus denen überall Pilze wachsen|einen Kreis aus frischen Pilzen
Frillish|Quabbel|o|soll einmal Bürger einer versunkenen Stadt gewesen sein
Jellicent|Apoquallyp|o|steigt bei Vollmond auf und zieht Schiffe hinab
Alomomola|Mamolida|s|nimmt Verletzte in die Arme und trägt sie an Land
Joltik|Wattzapf|e|hängt sich an Größere und saugt ihre Kraft
Galvantula|Voltula|e|spannt ein Netz, das jeden drei Tage lähmt
Ferroseed|Kastadur|b|verschießt Dornen und übt jahrelang das Zielen
Ferrothorn|Tentantel|b|hängt an Höhlendecken und lässt sich fallen
Klink|Klikk|r|greift ineinander wie zwei, die sich ein Leben lang kennen
Klang|Kliklak|b|dreht seine Räder schneller, wenn es ernst wird
Klinklang|Klikdiklak|b|läuft wie ein Uhrwerk, das niemand aufzieht
Tynamo|Zapplardin|e|ist allein harmlos und im Schwarm ein Gewitter
Eelektrik|Zapplalek|e|lähmt aus dem Dunkel und wartet
Eelektross|Zapplarang|j|kriecht an Land und zerrt seine Beute ins Wasser
Elgyem|Pygraulon|m|kam in der Nacht, in der etwas vom Himmel fiel
Beheeyem|Megalon|t|ändert Erinnerungen, und danach fehlt immer etwas|eine Lücke in den Erinnerungen aller Zeugen
Litwick|Lichtel|o|wärmt sich an der Lebenskraft derer, denen es leuchtet
Lampent|Laternecto|o|erscheint, wo bald jemand stirbt|kalten Ruß an einer Laterne, die niemand entzündet hat
Chandelure|Skelabra|o|wiegt seine blauen Flammen, bis die Seele loslässt
Axew|Milza|j|misst sich mit den anderen, wer die härtesten Zähne hat
Fraxure|Sharfax|j|schont seine Hauer, weil keiner nachwächst
Haxorus|Maxax|j|pflegt seine Hauer wie ein König seine Krone
Cubchoo|Petznief|w|zeigt an der Nase, wie es ihm geht
Beartic|Siberio|j|friert Beute ein, um sie später zu holen
Cryogonal|Frigometri|w|fängt mit Ketten aus Eis, was durch seine Höhle fliegt
Shelmet|Schnuthelm|u|legte seine Schale ab, seit jemand sie gestohlen hat
Accelgor|Hydragil|g|ist schneller, als sein weicher Körper glauben lässt
Stunfisk|Flunschlik|l|liegt flach im Schlamm und lächelt, wenn man darauf tritt
Mienfoo|Lin-Fu|b|schlägt so schnell, dass man nur den Wind spürt
Mienshao|Wie-Shu|b|wird erst vor einem ebenbürtigen Gegner richtig wach
Druddigon|Shardrago|m|lebt in tiefen Grotten und erstarrt, wenn es kalt wird
Golett|Golbit|m|befolgt noch immer Befehle eines Herrn, der längst Staub ist
Golurk|Golgantes|m|trägt auf der Brust ein Siegel, das besser geschlossen bleibt
Pawniard|Gladiantri|r|dient in einer Schar und schärft seine Klingen am Flussstein
Bisharp|Caesurio|r|führt seine Schar und duldet keinen Widerspruch
Bouffalant|Bisofank|b|rammt alles nieder und spürt es unter dem Fell kaum
Rufflet|Geronimatz|j|prüft seinen Mut an jedem, der größer ist
Braviary|Washakwil|s|stirbt lieber, als einen Gefährten zurückzulassen
Vullaby|Skallyk|o|trägt einen Schädel, der ihm bald zu klein wird
Mandibuzz|Grypheldis|o|schmückt sich mit Knochen und wählt sie sorgfältig aus|einen Haufen sortierter Knochen
Heatmor|Furnifraß|f|leckt mit einer Flamme und schmilzt Panzer auf
Durant|Fermicula|r|beschützt mit den anderen die Eier vor allem, was schleicht
Deino|Kapuno|j|sieht nichts und beißt darum in alles
Zweilous|Duodino|j|streitet mit sich selbst, wohin es gehen soll
Hydreigon|Trikephalo|j|beißt mit drei Köpfen, bis nichts mehr steht|einen kahl gefressenen Weiler
Larvesta|Ignivor|f|nistet dort, wo es am heißesten ist
Volcarona|Ramoth|m|kam aus einem Kokon aus Feuer, um Frierende zu retten
Cobalion|Kobalium|m|trägt ein Herz aus Stahl und verachtet Tyrannen
Terrakion|Terrakium|m|riss einst Burgmauern nieder, um Gefangene zu befreien
Virizion|Viridium|m|führte die Seinen so schnell durch den Feind, dass keiner fiel
Tornadus|Boreos|m|deckt mit seinem Sturm Häuser ab
Thundurus|Voltolos|m|wirft im Vorbeiflug Blitze und bereut keinen
Reshiram||m|macht mit Wind und Donner die Felder fruchtbar
Zekrom||m|hilft denen, die die Wahrheit suchen
Landorus|Demeteros|m|hilft denen, die einem Traum folgen
Kyurem||m|wartet als leere Hülle auf den, der die Wahrheit und den Traum verbindet
Keldeo||w|springt über das Wasser, um seiner Lehrer würdig zu werden
Meloetta||k|singt ein Lied, das jeden Willen beugt
Genesect||m|wurde aus Stein geweckt und mit fremden Waffen versehen
Chespin|Igamaro|b|durchstößt mit weichen Stacheln Stein, wenn es sich sammelt
Quilladin|Igastarnish|s|stößt sich im Spiel mit anderen und beginnt nie einen Streit
Chesnaught|Brigaron|s|macht seinen Körper zum Schild für andere
Fennekin|Fynx|f|knabbert Zweige und bläst heiße Luft aus den Ohren
Braixen|Rutena|f|zündet einen Zweig an seinem Schweif und liest im Rauch|einen angekohlten Zweig
Delphox|Fennexis|f|sieht in den Flammen, was kommt
Froakie|Froxy|w|hüllt sich in Schaum und beobachtet alles
Frogadier|Amphizel|w|klettert schneller auf Türme, als man die Stufen zählt
Greninja|Quajutsu|l|erscheint aus dem Nichts und wirft Sterne aus Wasser
Bunnelby|Scoppel|b|gräbt über Nacht einen Bau, in dem man sich verirrt
Diggersby|Grebbit|b|schaufelt mit den Ohren Wege durch den härtesten Boden
Fletchling|Dartiri|k|singt herrlich, solange niemand sein Revier betritt
Fletchinder|Dartignis|f|wird heißer, je schneller es fliegt
Talonflame|Fiaro|j|stürzt sich mit glühendem Gefieder auf seine Beute
Scatterbug|Purmel|g|streut Pulver gegen alles, was picken will
Spewpa|Puponcho|u|wartet unter hartem Panzer auf besseres Wetter
Vivillon||k|trägt auf den Flügeln das Muster der Landschaft, aus der es stammt
Litleo|Leufeo|f|läuft weit fort, um stark genug für die Rückkehr zu werden
Pyroar|Pyroleo|r|überlässt die Jagd den Weibchen und brüllt dafür am lautesten
Flabébé||s|trägt eine Krone aus Pollen, die Wunden schließt
Floette||s|pflegt Blumen, die andere aufgegeben haben
Florges||s|herrscht über einen Garten, in dem Kranke gesund werden
Skiddo|Mähikel|s|trug schon Menschen über die Berge, als es noch keine Wege gab
Gogoat|Chevrumm|s|spürt an den Hörnern, was sein Reiter fühlt
Pancham|Pam-Pam|l|ahmt böse Blicke nach und wirkt dabei niedlich
Pangoro|Pandagro|b|spricht nicht, es schlägt zu und trägt danach andere heim
Furfrou|Coiffwaff|k|lässt nur Vertraute an sein Fell
Espurr|Psiau|t|hält eine Kraft zurück, vor der es sich selbst fürchtet
Meowstic|Psiaugon|t|hebt die Ohren, und dann hebt sich alles andere
Honedge|Gramokles|o|wickelt sein Band um den Arm, der das Schwert greift
Doublade|Duokles|o|schlägt mit zwei Klingen, die sich blind verstehen
Aegislash|Durengard|o|machte aus Knechten Könige und aus Königen Knechte|einen Schwertgriff, der sich warm anfühlt
Spritzee|Parfi|k|ändert seinen Duft mit seinen Launen
Aromatisse|Parfinesse|k|erobert mit seinem Duft Herzen oder vertreibt ganze Heere
Swirlix|Flauschling|k|spinnt klebrige Fäden, die nach Zucker riechen
Slurpuff|Sabbaione|t|riecht, ob jemand krank ist oder lügt
Inkay|Iscalar|l|lässt Lichtpunkte tanzen und nimmt Fremden den Willen
Malamar|Calamanero|o|soll hinter mancher Wende der Geschichte gestanden haben
Binacle|Bithora|r|teilt sich mit einem anderen einen Stein am Meer
Barbaracle|Thanathora|r|besteht aus sieben Leibern und hört auf einen Kopf
Skrelp|Algitt|g|treibt wie fauler Tang im Wasser, bis etwas nahe kommt
Dragalge|Tandrak|g|lässt kein Schiff durch, das ohne Erlaubnis fährt
Clauncher|Scampisto|w|schießt Wasser aus einer Schere und schwimmt darum schief
Clawitzer|Wummer|w|durchlöchert mit einem Schuss jeden Rumpf
Helioptile|Eguana|e|breitet seine Hautlappen aus und trinkt Licht
Heliolisk|Elezard|e|speichert so viel Sonne, dass es für eine Stadt reichen würde
Tyrunt|Balgoras|m|schüttelt den Kopf, und die Erde merkt es
Tyrantrum|Monargoras|m|war einmal König über alles, was Zähne hat
Amaura|Amarino|m|weckt mit seinem Ruf Lichter im Nachthimmel
Aurorus|Amagarga|m|schläft im Eis und träumt von Wäldern, die es nicht mehr gibt
Sylveon|Feelinara|s|wickelt seine Bänder um Streitende, bis sie ruhig sind
Hawlucha|Resladero|k|kämpft so schön, dass Gegner zu spät ausweichen
Dedenne||e|stiehlt Funken, weil seine eigenen nicht reichen
Carbink|Rocara|m|schläft jahrhundertelang im Fels, umgeben von Kristall
Goomy|Viscora|u|ist so glitschig, dass kein Schlag haften bleibt
Sliggoo|Viscargot|u|denkt nur ans Fressen und ans Weglaufen
Goodra|Viscogon|s|umarmt jeden, den es mag, und lässt ihn klebrig zurück
Klefki|Clavion|l|sammelt Schlüssel und gibt keinen freiwillig her|den Abdruck eines Schlüssels im Staub
Phantump|Paragoni|o|war ein Kind, das sich im Wald verlief, und weint noch immer so
Trevenant|Trombork|o|bestraft, wer seine Bäume fällt, und behütet, wer darin wohnt|Wurzeln, die gestern noch anders lagen
Pumpkaboo|Irrbis|o|zieht mit dem Licht aus seinem Kürbis Menschen hinter sich her
Gourgeist|Pumpdjinn|o|klopft in mondlosen Nächten an Türen, die man nicht öffnen soll
Bergmite|Arktip|r|friert sich am Rücken seiner Mutter fest
Avalugg|Arktilas|w|heilt seine Risse in einer einzigen Nacht
Noibat|eF-eM|l|findet im Dunkeln die reifste Frucht
Noivern|UHaFnir|o|sucht Streit mit allen, die im Dunkeln nichts sehen
Xerneas||m|schenkt Leben, das kein Ende hat
Yveltal||m|nimmt allem um sich das Leben, wenn seine Zeit kommt|einen toten Wald ohne Brandspuren
Zygarde||m|erhebt sich, wenn das Land aus dem Gleichgewicht gerät
Diancie||m|macht aus Luft Diamanten
Hoopa||m|lässt durch seine Ringe ganze Schätze verschwinden
Volcanion||m|löst sich in Dampf auf und nimmt den Berg gleich mit
Rowlet|Bauz|u|schlüpft in enge Taschen und schläft dort
Dartrix|Arboretoss|k|gehorcht nur, wenn man es ordentlich pflegt
Decidueye|Silvarro|l|schießt Federn, die um die Ecke treffen|einen Pfeil, der eine Feder ist
Litten|Flamiau|f|lässt sich nur anfassen, wenn es das selbst will
Torracat|Miezunder|f|zeigt seine Zuneigung mit Krallen
Incineroar|Fuegro|j|brennt um die Hüfte, wenn sein Kampfgeist erwacht
Popplio|Robball|k|bläst mit der Nase Blasen und übt jeden Tag größere
Brionne|Marikeck|k|lernt jeden Tanz, den es einmal gesehen hat
Primarina|Primarene|k|führt mit seiner Stimme Blasen wie ein Heer
Pikipek|Peppeck|k|hämmert an Bäume, und der Takt verrät seine Laune
Trumbeak|Trompeck|k|ahmt hundert Rufe nach
Toucannon|Tukanon|f|macht seinen Schnabel heiß, bevor es ihn benutzt
Yungoos|Mangunior|h|geht jeden Tag denselben Weg und frisst, was darauf liegt
Gumshoos|Manguspektor|j|wartet geduldig, bis die Sonne untergeht
Grubbin|Mabula|b|zersägt mit seinem Kiefer Wurzeln und Pflöcke
Charjabug|Akkup|e|hängt am Baum und hebt Kraft für andere auf
Vikavolt|Donarion|e|feuert Lichtstrahlen, wenn ein Freund ihm Kraft leiht
Crabrawler|Krabbox|j|verwechselt manches mit einem Baum und klettert hinauf
Crabominable|Krawell|j|steigt immer weiter hinauf, auch wenn es dort erfriert
Oricorio|Choreogel|k|tanzt je nach Nektar feurig, sanft oder traurig
Cutiefly|Wommel|s|spürt eine Absicht, noch ehe sie zur Tat wird
Ribombee|Bandelby|s|mischt aus Blütenstaub Kugeln, die Kräfte wecken
Rockruff|Wuffels|s|beißt aus Zuneigung und findet abends immer heim
Lycanroc|Wolwerock|j|trägt Steine in der Mähne, die Glück bringen sollen|einen scharfen Steinsplitter, wie man ihn als Glücksbringer trägt
Wishiwashi|Lusardin|r|ruft mit leuchtenden Tränen seinen Schwarm|kleine Lichter tief unter der Oberfläche
Mareanie|Garstella|g|sticht, und danach juckt es tagelang
Toxap|Aggrostella|g|baut aus zwölf Beinen einen Käfig
Mudbray|Pampuli|b|trägt das Fünfzigfache und klagt nie
Mudsdale|Pampross|b|wird nie müde und stampft Wege fest, wo keine waren|tiefe Hufabdrücke im getrockneten Lehm
Dewpider|Araqua|w|trägt eine Wasserblase wie einen Helm
Araquanid|Aranestro|s|nimmt Schwächere in seine Blase und bringt sie in Sicherheit
Fomantis|Imantis|u|öffnet sich nur bei Tag und schläft nachts wie eine Knospe
Lurantis|Mantidea|l|wartet reglos als Blüte und schneidet dann
Morelull|Bubungus|u|leuchtet im Dunkeln und macht schläfrig
Shiinotic|Lamellux|o|lullt mit blinkenden Sporen ein und trinkt die Kraft der Schläfer
Salandit|Molunk|g|lockt andere in enge Spalten und füllt sie mit Dunst
Salazzle|Amfira|g|lenkt mit seinem Duft, wer ihm zu nahe kommt
Stufful|Velursi|j|sieht weich aus und schlägt zu, wenn man es berührt
Bewear|Kosturso|j|umarmt jeden, den es liebt, und das überlebt nicht jeder|einen Baum, der wie umarmt zerdrückt ist
Bounsweet|Frubberl|k|duftet so gut, dass es ständig verfolgt wird
Steenee|Frubaila|k|duftet fröhlich und lässt sich trotzdem nichts gefallen
Tsareena|Fruyal|j|tritt als Königin auf und tritt auch so zu
Comfey|Curelei|s|flicht Kränze, die nie verwelken|einen Blumenkranz, der nicht welkt
Oranguru|Kommandutan|t|gibt den Tieren des Waldes Rat und wirkt wie ein Mensch
Passimian|Quartermak|r|wirft Beeren im Takt und gehorcht nur einem Anführer
Wimpod|Reißlaus|l|rennt beim kleinsten Laut in alle Richtungen
Golisopod|Tectass|j|verneigt sich nicht, es siegt
Sandygast|Sankabuh|o|wartet als Sandhaufen darauf, dass jemand hineingreift
Palossand|Colossand|o|ist eine Burg aus Sand, unter der Knochen liegen
Pyukumuku|Gufa|s|wehrt sich mit einer Faust aus dem eigenen Leib
Type: Null|Typ:Null|m|trägt eine Maske, die ihm Menschen aufgesetzt haben
Silvally|Amigento|s|befreite sich von seiner Maske, um jemanden zu retten
Minior|Meteno|m|fällt in manchen Nächten vom Himmel und zerspringt|einen noch warmen Splitter vom Himmel
Komala|Koalelu|u|schläft mit einem Holz im Arm und lässt es nie los
Turtonator|Tortunator|f|explodiert, wenn man auf seinen Panzer schlägt
Togedemaru||e|rollt sich ein, und dann schlägt es in alle Richtungen
Mimikyu|Mimigma|o|versteckt sich unter einem Tuch, weil es geliebt werden will|einen Fetzen Stoff mit aufgemalten Augen
Bruxish|Knirfish|b|knirscht so laut mit den Zähnen, dass Schwimmer umkehren
Drampa|Sen-Long|s|lebt in hohen Bergen und spielt mit den Kindern der Dörfer
Dhelmise|Moruda|o|entstand aus Seetang, der an einem Wrack hängen blieb|nassen Tang, weit weg vom Meer
Jangmo-o|Miniras|r|klappert mit den Schuppen und lernt von den Seinen
Hakamo-o|Mediras|j|zeigt stolz jede Narbe
Kommo-o|Grandiras|s|warnt jeden dreimal, bevor es kämpft
Tapu Koko|Kapu-Riki|m|wacht mit Blitzen über sein Land und vergisst schnell
Tapu Lele|Kapu-Fala|m|heilt mit seinen Schuppen und kennt trotzdem kein Mitleid
Tapu Bulu|Kapu-Toro|m|wirft im Zorn Bäume und verteidigt sein Land
Tapu Fini|Kapu-Kime|m|prüft im Nebel, wer es wert ist, Wasser zu nehmen
Cosmog||m|treibt wie Sternenstaub und vertraut jedem
Cosmoem|Cosmovum|m|wartet in einer goldenen Hülle und sammelt Licht
Solgaleo||m|trägt die Sonne im Maul, heißt es in alten Schriften
Lunala||m|öffnet Türen in andere Himmel
Nihilego||o|schlüpft in fremde Köpfe und lenkt sie von innen
Buzzwole|Masskito|m|stammt aus einer Welt, in der es ganz gewöhnlich wäre
Pheromosa||k|rennt so schnell, dass es nichts berührt, was schmutzig ist
Xurkitree|Voltriant|e|steckt seine Beine wie Wurzeln in die Erde und trinkt Blitze
Celesteela||m|hebt sich wie ein Turm in den Himmel
Kartana|Katagami|l|ist dünn wie Papier und schneidet Stein|einen glatten Schnitt durch einen Felsen
Guzzlord||h|frisst Häuser, Hügel und bleibt trotzdem hungrig
Necrozma||m|frisst das Licht, weil ihm sein eigenes genommen wurde
Magearna||s|fühlt, was andere fühlen, obwohl es gebaut wurde
Marshadow||l|wohnt in fremden Schatten und lernt deren Schritte
Poipole|Venicro|g|reist gern mit und trägt Gift im Kopf
Naganadel||g|schießt Nadeln aus reinem Gift
Stakataka|Muramura|m|besteht aus lebenden Steinen, die sich zur Mauer fügen
Blacephalon|Kopplosio|l|tanzt heran und lässt seinen Kopf in Flammen aufgehen
Zeraora||e|ist da und wieder fort, wie ein Blitz
Meltan||b|frisst Eisen und wird mit den anderen eins
Melmetal||m|rostet am Ende und zerfällt in viele kleine Anfänge
Grookey|Chimpep|k|trommelt, bis das Gras wächst
Thwackey|Chimstix|k|trommelt um Ansehen und meistens gewinnt es
Rillaboom|Gortrom|s|lenkt mit seiner Trommel die Wurzeln des Waldes
Scorbunny|Hopplo|f|springt sich warm, bevor es losrennt
Raboot|Kickerlo|f|behält im Fell die Wärme für den nächsten Tritt
Cinderace|Liberlo|f|macht aus einem Kiesel einen Ball aus Feuer
Sobble|Memmeon|l|wird im Wasser unsichtbar und weint, bis alle mitweinen
Drizzile|Phlegleon|l|stellt Fallen aus Wasser und verrät keine
Inteleon|Intelleon|l|schießt mit dem Finger und trifft aus dem Nebel
Skwovet|Raffel|h|stopft sich Beeren in die Backen, als käme morgen der Winter
Greedent|Schlaraffel|h|trägt mit dem Schweif davon, was andere gesammelt haben
Rookidee|Meikro|u|ist klein, mutig und fordert Riesen heraus
Corvisquire|Kranoviz|s|schätzt Gegner auf den ersten Blick richtig ein
Corviknight|Krarmor|s|trägt Reisende durch die Luft und denkt dabei mit
Blipbug|Sensect|t|beobachtet alles und sagt nichts
Dottler|Keradar|t|prüft aus seiner Kuppel, was draußen geschieht
Orbeetle|Maritellit|t|weiß, was im Umkreis eines halben Tagesmarsches geschieht
Nickit|Kleptifux|l|geht lautlos und nimmt, was andere gefunden haben|weiche, kaum sichtbare Pfotenabdrücke
Thievul|Gaunux|l|markiert seine Beute und holt sie erst später
Gossifleur|Cottini|u|dreht sich im Wind und singt dabei
Eldegoss|Cottomi|u|schenkt Weberinnen seinen Flaum
Wooloo|Wolly|u|fällt von Klippen und steht einfach wieder auf
Dubwool|Zwollock|u|trägt Hörner, die es nie gegen jemanden richtet
Chewtle|Kamehaps|j|beißt sich an allem fest, wenn der Zahn juckt
Drednaw|Kamalm|j|streckt den Hals und erreicht, wer sich sicher glaubt
Yamper|Voldi|s|treibt Schafe und Menschen freundlich zusammen
Boltund|Bellektro|e|läuft Botschaften schneller, als ein Pferd es könnte
Rolycoly|Klonkett|f|rollte aus einer alten Kohlegrube ans Licht
Carkol|Wagong|f|dreht seine Füße wie Räder und zieht Rauch hinterher
Coalossal|Montecarbo|f|trägt einen glühenden Berg auf dem Rücken
Applin|Knapfel|l|wohnt in einem Apfel und verlässt ihn ungern|einen Apfel mit einem Auge
Flapple|Drapfel|l|sieht aus wie ein Apfel und spuckt Säure
Appletun|Schlapfel|h|riecht nach Kuchen und bewegt sich kaum
Silicobra|Salanga|l|schießt Sand in die Augen und ist verschwunden
Sandaconda|Sanaconda|b|rollt sich ein, bevor es den Sand schleudert
Cramorant|Urgl|h|schluckt, was ihm vor den Schnabel kommt, auch Falsches|einen ausgespuckten Stiefel
Arrokuda|Pikuda|w|schießt pfeilschnell heran und selten wieder zurück
Barraskewda|Barrakiefa|w|schwimmt so gerade wie ein geworfener Speer
Toxel||g|macht die ganze Zeit Ärger und meint es auch so
Toxtricity|Riff|g|spielt auf seiner Brust Töne, bei denen Hunde fliehen
Sizzlipede|Thermopod|f|wärmt sich an seinem eigenen Bauch
Centiskorch|Infernopod|f|greift schon an, wenn man es ansieht
Clobbopus|Klopptopus|u|haut alles, was es nicht kennt, mit einem Arm
Grapploct|Kaocto|b|ringt mit acht Armen und gibt keinen davon verloren
Sinistea|Fatalitee|o|wohnt in einer Tasse, die niemand austrinken sollte|eine Tasse, die noch dampft
Polteageist|Mortipot|o|ist ein Tee, der einen zurückbeobachtet
Hatenna|Brimova|t|flieht vor starken Gefühlen
Hattrem|Brimano|t|bringt jeden zum Schweigen, der zu laut fühlt
Hatterene|Silembrim|t|hält alle Welt mit Kopfschmerzen auf Abstand
Impidimp|Bähmon|l|wird stark, wenn andere sich ärgern
Morgrem|Pelzebub|l|kniet um Gnade und sticht dann zu
Grimmsnarl|Olangaar|b|wickelt sein Haar wie einen Panzer um sich
Obstagoon|Barrikadax|s|stellt sich mit gekreuzten Armen in jeden Weg
Perrserker|Mauzinger|j|zieht Dolche aus den eigenen Pfoten
Cursola|Gorgasonn|o|lässt erstarren, was seine alte Seele berührt
Sirfetch'd|Lauchzelot|s|trägt Schild und Lanze aus Lauch und kennt die Ehre
Mr. Rime|Pantifrost|k|tanzt auf Eis, das unter seinen Füßen entsteht
Runerigus|Oghnatoll|o|ist ein verfluchtes Bild, das vom Stein gestiegen ist
Milcery|Hokumil|k|bringt Wohlstand in jede Küche, die es mag
Alcremie|Pokusan|s|schenkt Süßes, wem es vertraut
Falinks|Legios|r|marschiert zu sechst und kennt nur einen Willen
Pincurchin|Britzigel|e|klebt am Fels und knistert, wenn man darauf tritt
Snom|Snomnom|w|frisst Schnee und wartet auf den Winter, in dem es fliegt
Frosmoth|Mottineva|w|lässt Frost von den Flügeln rieseln
Stonjourner|Humanolith|m|steht auf weiten Wiesen und dreht sich mit der Sonne
Eiscue|Kubuin|w|verbirgt sein Gesicht in einem Eisblock
Indeedee|Servol|s|hilft unablässig, auch wenn niemand gefragt hat
Morpeko||h|ist liebenswert, bis es hungrig wird
Cufant|Kupfanti|b|trägt Lasten und wird im Regen grün
Copperajah|Patinaraja|b|zermahlt mit dem Rüssel Fels zu Staub
Dracozolt|Lectragon|m|war einst unbesiegbar und fraß sich selbst die Heimat leer
Arctozolt|Lecryodon|m|zittert vor Kälte und macht daraus Blitze
Dracovish|Pescragon|m|war schneller als alles, was es jagte, bis nichts mehr übrig war
Arctovish|Pescryodon|m|friert ein, was es frisst, und kommt dann nicht heran
Duraludon||b|glänzt wie ein Spiegel und rostet nie
Dreepy|Grolldra|o|irrt durch ein Meer, das es seit Urzeiten nicht mehr gibt
Drakloak|Phandra|o|kümmert sich um die Verlorenen, bis sie groß sind
Dragapult|Katapuldra|o|trägt die Kleinen in den Hörnern und nimmt sie mit in den Kampf
Zacian||m|trägt ein Schwert, das vor Königen da war
Zamazenta||m|ist der Schild, hinter dem einst ein ganzes Reich stand
Eternatus|Endynalos|m|trank die Kraft der Erde, bis der Himmel schwarz wurde
Kubfu|Dakuma|b|reißt sich am eigenen Stirnband, um sich Mut zu machen
Urshifu|Wulaosu|b|lernte in einem von zwei Türmen, wie man siegt
Zarude||r|hütet einen Wald, den kein Fremder betreten darf
Regieleki||m|ist reiner Blitz, den vier Ringe zusammenhalten
Regidrago||m|besteht aus Kristall und sucht noch seinen Körper
Glastrier|Polaross|w|nimmt sich mit eisigen Hufen, was es will|einen gefrorenen Hufabdruck
Spectrier|Phantoross|o|reitet durch die Nacht und trägt Seelen im Maul
Calyrex|Coronospa|m|war König, als die Felder noch auf Könige hörten
Wyrdeer|Damythir|m|stellt unsichtbare Wände zwischen sich und die Welt
Kleavor|Axantor|b|fällt mit Äxten aus Stein die ältesten Bäume
Ursaluna||m|hebt aus dem Moor, was dort seit Jahrhunderten liegt
Basculegion|Salmagnis|o|schwimmt in Begleitung derer, die es nicht geschafft haben
Sneasler|Snieboss|g|klettert allein, wo selbst der Wind umkehrt
Overqwil|Myriador|g|heißt bei Seeleuten der Dämon der Bucht
Enamorus|Cupidos|s|bringt über das Meer den Frühling und neue Liebe
Sprigatito|Felori|u|putzt sich das Gesicht, damit es nicht welkt
Floragato|Feliospa|l|spielt mit einer Knospe, die plötzlich hart zuschlägt
Meowscarada|Maskagato|l|lässt seine Blume verschwinden und den Verstand gleich mit
Fuecoco|Krokel|f|liegt auf warmen Steinen und frisst ohne Ende
Crocalor|Lokroko|f|stößt beim Singen Feuer aus
Skeledirge|Skelokrok|s|singt mit sanfter Stimme Verstorbene zur Ruhe
Quaxly|Kwaks|k|kämmt sich, während um es herum gestritten wird
Quaxwell|Fuentente|k|tanzt durchs seichte Wasser, um besser zu werden als die anderen
Quaquaval|Bailonda|k|wirft jeden mit einem Tanzschritt um
Lechonk|Ferkuli|h|riecht Essen durch drei Türen
Oinkologne|Fragrunz|h|stampft in den Boden, was sich nicht wehrt
Tarountula|Tarundel|b|spinnt Fäden so fest wie Draht
Spidops|Spinsidias|j|hängt lautlos über dir
Nymble|Micrick|u|springt höher, als man ihm zutraut
Lokix|Lextremo|j|richtet sich nur auf, wenn es ernst wird
Pawmi|Pamo|e|reibt sich die Backen, bis es endlich knistert
Pawmo|Pamamo|r|springt für seine Kolonie sofort in den Kampf
Pawmot|Pamomamo|e|hebt in seinem Fell ein ganzes Gewitter auf
Tandemaus|Zwieps|r|versteht das andere ohne ein Wort
Maushold|Famieps|s|tritt immer zu mehreren auf, und die Kleinen stehen hinten
Fidough|Hefel|h|lässt mit seinem Atem Teig aufgehen
Dachsbun|Backel|s|lässt Weizen wachsen, wo es schläft
Smoliv|Olini|u|presst bitteres Öl hervor, wenn es erschrickt
Dolliv|Olivinio|s|teilt sein Öl mit Fremden
Arboliva|Olithena|s|nährt Schwache, ohne etwas zu verlangen
Squawkabilly|Krawalloro|l|lärmt am Morgen und stiehlt am Abend
Nacli|Geosali|s|streut Salz auf Wunden, und sie schließen sich
Naclstack|Sedisal|b|pökelt ein, was es behalten will
Garganacl|Saltigant|s|ragt wie ein Turm aus Salz und heilt mit einer Handbewegung
Charcadet|Knarbon|f|war ein Stück Holz im Feuer und wollte nicht vergehen
Armarouge|Crimanzo|s|trägt die Rüstung eines treuen Ritters
Ceruledge|Azugladis|o|trägt Schwerter, in denen der Groll eines Besiegten brennt
Tadbulb|Blipp|e|schwebt höher, wenn ein Gewitter kommt
Bellibolt|Wampitz|e|bläht seinen Bauch und lässt ihn blitzen
Wattrel|Voltrel|e|nistet an Steilküsten und reitet auf dem Wind
Kilowattrel|Voltrean|e|schlägt Blitze aus seinen Flügeln
Maschiff|Mobtiff|s|schaut grimmig, und niemand nimmt es ihm ab
Mabosstiff|Mastifioso|s|hütet das Haus, auch wenn alle anderen geflohen sind
Shroodle|Sproxi|g|schläft tagsüber und beißt nachts Schlafende
Grafaiai|Affiti|g|malt mit giftigen Fingern Zeichen an Bäume|leuchtende Fingerspuren an der Rinde
Bramblin|Weherba|o|rollt mit dem Wind und sucht, was es im Leben verloren hat
Brambleghast|Horrerba|o|öffnet seine Zweige und schließt sie um jeden Wanderer
Toedscool|Tentagra|u|schmeckt gut und läuft darum meistens weg
Toedscruel|Tenterra|r|lebt tief im Wald und duldet keinen Fremden
Klawf|Klibbe|j|hängt kopfüber an der Klippe und lässt sich auf Reisende fallen
Capsakid|Chilingel|f|beißt in die Schote, und dann brennt die Zunge
Scovillain|Halupenjo|f|spuckt mit einem Kopf Feuer und beißt mit dem anderen
Rellor|Relluk|b|rollt eine Lehmkugel, die ihm mehr wert ist als sein Leben
Rabsca|Skarabaks|t|schläft in einer Kugel, die von selbst schwebt
Flittle|Flattutu|t|schwebt einen Fingerbreit über dem Boden und starrt
Espathra|Psiopatra|t|bannt dich mit seinen Augen und ist kein bisschen freundlich
Tinkatink|Forgita|b|trägt einen Hammer, den es selbst geschmiedet hat
Tinkatuff|Tafforgita|r|baut mit den Seinen eine Festung aus Schrott
Tinkaton|Granforgita|b|schlägt Felsen in die Luft und holt damit Vögel herunter
Wiglett|Schligda|w|riecht seine Beute durch nassen Sand
Wugtrio|Schligdri|w|taucht zu dritt auf und zieht nach unten
Bombirdier|Adebom|l|lässt aus großer Höhe Dinge fallen und lacht|allerlei Kram mitten auf der Straße
Finizen|Normifin|s|spielt mit Wasserringen und hilft, wo es kann
Palafin|Delfinator|s|verwandelt sich, wenn jemand um Hilfe ruft
Varoom|Knattox|b|heftet sich an Felsen und frisst sie auf
Revavroom|Knattatox|g|läuft mit Donnern und stinkendem Rauch
Cyclizar|Mop|s|trägt Reiter schneller als der Wind und wärmt sich an ihnen
Orthworm|Schlurm|b|lockert die Erde, und danach wächst alles besser
Glimmet|Lumispross|g|wächst in dunklen Höhlen als giftiger Kristall|glitzerndes Gift in der Felswand
Glimmora|Lumiflora|g|öffnet Blüten aus Kristall, wenn Gefahr droht
Greavard|Gruff|o|folgt jedem, der einmal freundlich war, für immer
Houndstone|Friedwuff|o|schläft auf Gräbern und bewacht, wer darunter liegt
Flamigo|Flaminkno|r|bewegt sich mit den anderen wie ein einziger Körper
Cetoddle|Flaniwal|m|ging vor langer Zeit an Land und sucht noch immer Eis
Cetitan|Kolowal|w|lässt mit seinem Horn alles um sich gefrieren
Veluza|Agiluza|w|schneidet durchs Wasser und lässt dabei Teile von sich zurück
Dondozo|Heerashai|h|ist gierig, aber zu gutmütig zum Jagen
Tatsugiri|Nigiragi|l|lebt im Maul eines Größeren und ruft von dort
Annihilape|Epitaff|o|schlägt mit einem Zorn zu, der älter ist als es selbst
Clodsire|Suelord|g|fährt dicke Stacheln aus und nimmt den eigenen Schmerz in Kauf
Farigiraf||t|denkt mit zwei Köpfen denselben Gedanken
Dudunsparce|Dummimisel|l|gräbt sich Paläste unter der Erde
Kingambit|Gladimperio|r|führt ein Heer, das nur ihm gehorcht
Great Tusk|Riesenzahn|m|walzte schon über die Erde, als es noch keine Wege gab
Scream Tail|Brüllschweif|m|schreit wie etwas aus einem verlorenen Bericht
Brute Bonnet|Wutpilz|m|lockt mit einem Muster, das älter ist als jede Warnung
Flutter Mane|Flatterhaar|o|fliegt nachts um Gräber und gleicht einem alten Traum
Slither Wing|Kriechflügel|m|kämpft mit seinen Flügeln wie mit Fäusten
Sandy Shocks|Sandfell|m|schwebt über Sand, der sich nach ihm ausrichtet
Iron Treads|Eisenrad|b|rollt über alles hinweg und kennt keine Rast
Iron Bundle|Eisenbündel|w|trägt Eis in einem Behälter und zieht eine Spur aus Frost
Iron Hands|Eisenhand|b|schlägt mit Händen aus Eisen, die kein Schmied kennt
Iron Jugulis|Eisenhals|j|spricht mit drei Mündern aus kaltem Metall
Iron Moth|Eisenfalter|f|umgibt sich mit glühenden Scheiben|kreisrunde Brandlöcher
Iron Thorns|Eisendorn|j|steht als Turm aus Eisen im Ödland und wartet
Frigibax|Frospino|w|sammelt Wärme und macht daraus Kälte
Arctibax|Cryospino|w|trägt eine Maske aus Eis und einen Kamm wie eine Klinge
Baxcalibur|Espinodon|m|haucht ein Tal in den Winter, wenn man es weckt
Gimmighoul|Gierspenst|o|bewacht eine Truhe und saugt Diebe aus|eine Truhe, die sich selbst geschlossen hat
Gholdengo|Monetigo|k|ist aus tausend Münzen und mit jedem gut Freund
Wo-Chien|Chongjian|o|lässt mit seinem Groll Wälder verdorren
Chien-Pao|Baojian|o|besteht aus Schnee und dem Hass, den ein Schwert zurückließ
Ting-Lu|Dinglu|o|besteht aus Erde und der Angst, die in ein altes Gefäß gegossen wurde
Chi-Yu|Yuyu|o|besteht aus Glut und dem Neid, den ein Schatz geweckt hat
Roaring Moon|Donnersichel|m|fliegt unter einem roten Mond und kennt keine Zähmung
Iron Valiant|Eisenkrieger|m|kämpft mit Klingen aus Licht
Koraidon||m|soll mit bloßen Fäusten die Erde gespalten haben
Miraidon||m|rennt über Klippen und Wasser und trägt nur, wen es will
Walking Wake|Windewoge|m|dampft wie ein kochender See, wenn es läuft
Iron Leaves|Eisenblatt|u|schneidet Bäume mit leuchtendem Schwert
Dipplin|Sirapfel|u|wohnt zu zweit in einem Apfel und hält zusammen
Poltchageist|Mortcha|l|gibt sich als Teeschale aus und mag keine Fragen
Sinistcha|Fatalitcha|l|lauert unter Dielen und hinter Regalen
Okidogi|Boninu|j|zerrt an seiner Kette und zerschlägt, was es sieht
Munkidori|Benesaru|l|quält andere aus sicherer Entfernung
Fezandipiti|Beatori|k|macht mit seinem Flügelschlag jeden verliebt
Ogerpon||s|versteckt sein Gesicht hinter Masken, seit Menschen es fortjagten
Archaludon|Briduradon|e|sammelt Kraft aus der Luft und schießt auf allen Vieren
Hydrapple|Hydrapfel|r|ist viele Köpfe in einer einzigen Frucht
Gouging Fire|Keilflamme|m|rennt mit brennender Mähne und duldet keinen Reiter
Raging Bolt|Furienblitz|m|wirft Blitze aus einem Hals wie ein Turm
Iron Boulder|Eisenfels|b|spaltet Berge mit einem einzigen Schlag
Iron Crown|Eisenhaupt|t|trägt Klingen wie eine Krone und bewegt sie mit Gedanken
Terapagos||m|verbirgt im Panzer ein Licht, aus dem alles kam
Pecharunt|Infamomo|g|verschenkt süße Kuchen, nach denen man tut, was es will|einen angebissenen Kuchen, der zu gut riecht`;
  root.PS_WESEN = RAW.split('\n').map((z, i) => { const [en, de, th, tut, spur] = z.split('|'); return { dex: i + 1, en, de: de || en, th, tut, spur: spur || '' }; });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PS_WESEN;
})(typeof self !== 'undefined' ? self : globalThis);
