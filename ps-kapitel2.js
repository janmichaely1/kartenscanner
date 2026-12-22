// Pokestory: Kapitelszenen, Teil 2 (Format siehe parse() in pokestory.js)
(function (root) {
  'use strict';
  (root.PS_ROH = root.PS_ROH || []).push(String.raw`
// ===== SEUCHE =====
# seuche.1a a=1 wo=o
@ziel Finde heraus, woher {X.name} kommt.
An jeder zweiten Tür hängt ein weißes Tuch. {A.titel} trägt eins vor dem Mund und spricht hindurch. „{X.name}“, sagt {A.er}. „So nennen wir es. {X.satz}“

{A.Er} führt dich durch einen Saal mit sechzig Betten. In jedem liegt jemand, und an jedem hängt ein Name. „Damit wir es nicht vergessen“, sagt {A}, „wenn sie es tun.“
> Fragen, wer zuerst krank wurde
: „Die Brunnenwärterin“, sagt {A}. „Dann die, die bei ihr zu Mittag aßen. Dann alle, die nett zu ihr waren.“ [spur+1]
> Mithelfen, bis es dunkel wird
: Du wechselst Tücher und hältst Hände. Als du fertig bist, nennt {A} dich zum ersten Mal beim Namen. [A+2 gnade+1 uhr+1]
~A einen ganzen Tag an den Betten mitgeholfen hast
> Dir selbst ein Tuch vor den Mund binden und Abstand halten
: {A} nickt. „Klug“, sagt {A.er}, und du weißt nicht, ob es ein Lob war. [list+1]
# seuche.1b a=1 wo=o
@ziel Brich die Quarantäne, oder brich die Krankheit.
Die Bogenschützen auf der Mauer lassen dich hinein. Heraus lassen sie niemanden, das sagen sie dir dreimal. In {O} ist es still wie nach Schneefall. {X.satz}

Ein Mann sitzt auf der Straße und bindet sich selbst ein weißes Tuch ans Handgelenk. „Ist nur für den Fall“, sagt er und lächelt entschuldigend.
> Dich zu ihm setzen
: Er erzählt dir von seinem Boot. Es ist grün. Am Abend weiß er die Farbe nicht mehr. Du sagst sie ihm. [gnade+1 spur+1]
> Nach dem Haus der Heiler fragen
: Er zeigt darauf. „{V} wohnt daneben“, sagt er. „{V.Er} ist als Einziger in der Gasse nicht krank geworden. Glück muss man haben.“ [spur+1 V-1]
> Alle Brunnen der Stadt prüfen
: Vier sind klar. Der fünfte auch. Aber am Rand des fünften liegt eine tote Fliege neben der anderen, wie gefegt. [spur+2 uhr+1]
# seuche.2a a=2 wo=o
Im Haus der Brunnenwärterin ist alles aufgeräumt. Ihr Tagebuch liegt neben dem Bett. „Dienstag: Das Wasser schmeckt süß. Mittwoch: Das Wasser schmeckt nach Weinen. Donnerstag:“ Danach steht nichts mehr da, nur ein langer Strich, als wäre ihr die Hand eingeschlafen.

An der Fußleiste entdeckst du {B.spur}.
> Der Spur folgen
: Sie führt in den Keller, durch ein Loch im Mauerwerk, abwärts. Dort unten ist mehr Platz, als unter einer Stadt sein sollte. [spur+2]
> Das Tagebuch {A} bringen
: {A} liest die letzte Seite zweimal. „Nach Weinen“, wiederholt {A.er}. „Warum sollte Wasser nach Weinen schmecken?“ [A+1 spur+1]
> Vom Wasser kosten
: Süß. Dann salzig. Dann denkst du an jemanden, an den du jahrelang nicht gedacht hast, und {W} stößt dir den Becher aus der Hand. [spur+2 b+1 uhr+1]
# seuche.2b a=2 wo=o
{V.titel} verkauft ein Mittel. Es wirkt sogar, drei Tage lang. Dann braucht man das nächste. Vor {V.sein}em Haus stehen die Leute um zwei Straßenecken, und wer nichts mehr hat, bezahlt mit Möbeln.

„Ich tue, was ich kann“, sagt {V} und wiegt einen Ehering auf der Waage. „Zutaten sind teuer.“
> <s4> Eine Dosis kaufen und untersuchen
: Honig, Mohn und noch etwas. Etwas, das nur wissen kann, wer die Krankheit sehr gut kennt. [s-4 spur+2]
> Die Leute auffordern, nicht mehr zu bezahlen
: „Und dann?“, fragt eine Frau mit einem Kind auf dem Arm. Du hast keine Antwort. {V} lächelt mitfühlend. [V-1 mut+1 gnade-1]
> <list> {W} die Vorratskammer erkunden lassen
: {W} kommt mit staubiger Nase zurück und legt dir eine Rechnung hin. Die Zutaten wurden bestellt, zwei Wochen bevor jemand krank war. [spur+2 b+1]
> Dich anstellen und zuhören, was die Leute erzählen
: Bis zur Tür erfährst du neun Krankengeschichten. Keine der neun beginnt vor dem Tag, an dem {V} den Laden aufgemacht hat. [spur+1 gnade+1]
# seuche.2c a=2 wo=o
In der Nacht greifen sie das Krankenhaus an. Keine Räuber. Nachbarn. Sie haben Fackeln und weinen dabei. „Wenn man sie verbrennt, hört es auf“, sagt einer immer wieder, wie ein Gebet.

{A} steht im Eingang, ein Laken wie einen Schild vor sich. Hinter {A.ihm} schläft die halbe Stadt in sechzig Betten.
> Dich neben {A.ihn} stellen und Namen vorlesen
: Du liest die Namen von den Betten. Beim elften lässt der Erste die Fackel sinken. Es ist seine Tochter. [gnade+2 A+1]
~A in der Nacht mit den Fackeln die Namen vorgelesen hast
> <wasser> {W} alle Fackeln löschen lassen
: Ein einziger Schwall. Danach stehen dreißig nasse, frierende Menschen im Dunkeln und wissen nicht mehr, wofür. [b+1 A+1]
> Dem Anführer die Fackel aus der Hand schlagen
: Er schlägt zurück. Er hat Schwielen und nichts zu verlieren. {W} beendet es schneller, als es angefangen hat. [mut+1 v+1]
# seuche.2d a=2 wo=d img=P
Außerhalb der Mauern, wo die Toten von {O} begraben werden, gräbt {P} mit bloßen Klauen. Es {P.tut}, aber hier tut es etwas anderes. Es holt nichts heraus. Es legt etwas hinein: Kräuter, büschelweise, zu jedem Grab.

Die Gräber, an denen es schon war, sind voller Blumen.
> Die Kräuter genauer ansehen
: Du kennst sie nicht. Aber {W} frisst eins davon, ohne zu fragen, und sieht danach munterer aus als seit Tagen. [spur+1 h f:kraut]
> Ihm helfen
: Ihr arbeitet nebeneinander, bis es hell wird. Es überlässt dir die Hälfte seines Vorrats, ohne dich dabei anzusehen. [gnade+1 f:kraut p~]
> Ihm folgen, wenn es Nachschub holt
: Es führt dich zu einer Quelle über der Stadt. Dort oben ist das Wasser rein. Was immer es verdirbt, sitzt weiter unten. [spur+2]
# seuche.3a a=3 if=w1 wo=o img=B
@ziel Befreie {B} aus der Tiefe unter {O}.
Unter der Stadt liegt ein See, und am See, in einen Käfig aus altem Eisen gezwängt, liegt {B}. {B.zeichen} Es weint, langsam und ohne Pause. Die Tränen laufen durch das Gitter in das Wasser, aus dem ganz {O} trinkt.

An der Käfigtür hängt ein Schild: Eigentum der Stadt. Daneben, kleiner: Nicht füttern.
> Es ansprechen
: Es hört auf zu weinen, zum ersten Mal seit wer weiß wann. Oben in der Stadt schlagen in diesem Moment elf Leute die Augen auf. [gnade+1 spur+1 f:b]
> Nach dem Schloss sehen
: Es ist älter als jede Schmiede hier. Aber die Scharniere sind frisch geölt. Jemand kommt noch immer regelmäßig herunter. [spur+2]
> {A} holen
: {A} sieht den Käfig und hält sich am Geländer fest. „Das ist das Wappen meines Hauses“, sagt {A.er}. „Mein Gott. Es ist das Wappen meines Hauses.“ [A+1 spur+1]
# seuche.3b a=3 if=w2 wo=o
@ziel Verhindere, dass {V} mit dem Rezept verschwindet.
In {V.sein}em Keller stehen zwei Regale. Auf dem linken Flaschen mit dem Mittel. Auf dem rechten Flaschen mit etwas Klarem, beschriftet nach Brunnen. Fünf Brunnen, fünf Flaschen. Vier davon sind leer.

„Es sollte nur zwei Wochen dauern“, sagt {V} von der Treppe. „Ein kleines Fieber, ein kleines Geschäft. Dann ist etwas schiefgegangen. Und jetzt kann ich nicht mehr aufhören, sonst sterben sie wirklich.“
> „Dann gib mir das Rezept für das echte Gegenmittel.“
: „Das gibt es nicht“, sagt {V}. „Glaub mir. Ich suche es seit neun Wochen, jede Nacht.“ {V.Er} sieht aus, als stimmte das. [spur+2 V+1]
> Die fünfte Flasche an dich nehmen
: {V} erschrickt. „Nicht schütteln“, sagt {V.er} sehr ruhig. [i+gegengift f:flasche mut+1]
> Den Keller von außen verriegeln
: {V} hämmert nicht einmal gegen die Tür. Durch das Holz hörst du, wie {V.er} sich hinsetzt. „Danke“, sagt {V.er} leise. [list+1 V-1 f:fest]
# seuche.4a a=4 if=w1 wo=o
Der Käfig hat einen Wächter. {G} kommt die Treppe herunter, den Ölkrug noch in der Hand, {G.mon} dicht dahinter. „Weißt du, was passiert, wenn das Ding da herauskommt?“, fragt {G}. „Die Quelle versiegt. Kein Wasser, keine Stadt. Ich mache das nicht gern. Einer muss es machen.“

{B} presst sich in die hinterste Ecke. Es kennt den Klang dieses Kruges.
> Das Schloss aufbrechen
: „Nein!“, ruft {G}, und es klingt eher nach Angst als nach Wut. [k:G! mut+1 f:los]
> <heil> {W} {B} trösten lassen
: {W} schiebt die Stirn durch das Gitter. Das Weinen hört auf. Und die Quelle fließt weiter, klar und kräftig. {G} lässt den Krug fallen. [f:ruhe f:los b+1 G+1]
> {G} fragen, ob {G.er} es je anders versucht hat
: „Mein Vater hat es so gemacht“, sagt {G}. „Und seiner.“ Dann sieht {G.er} auf den Schlüssel in {G.sein}er Hand, als wäre er sehr schwer geworden. [f:ruhe f:los G+2 gnade+1]
~G gefragt hast, ob {G.er} es je anders versucht hat
> {W} den Käfig rammen lassen, so hart es geht
: Der Käfig hält. Die Decke nicht. Wasser schießt herein, und {W} ist am tiefsten Punkt. [bad gefahr k:G!]
# seuche.4b a=4 if=w2 wo=d
{V} ist geflohen, und das Buch mit allen Versuchen ist es auch. Du holst {V.ihn} an der Furt ein. {V.Er} hat {G} angeheuert, {G.den} niemand fragen darf, und {G.mon}, das keine Antwort gibt.

„Ich nehme es mit in die Hauptstadt!“, ruft {V} über das Wasser. „Dort gibt es richtige Magister! Bitte! Ich kann es noch gutmachen!“ Hinter dir läuten in {O} die Glocken.
> {V} aufhalten
: „Das wird extra kosten“, sagt {G} zu {V} und krempelt die Ärmel hoch. [k:G! mut+1]
> {V} gehen lassen, aber das Buch verlangen
: Das Buch fliegt über das Wasser. Du fängst es. {V} steht noch lange am anderen Ufer. [f:buch gnade+1 V+1 list+1]
~V {V.ihn} an der Furt nicht festgehalten hast
> <natur> {W} an der Furt Ranken wachsen lassen
: Das Pferd scheut, das Bündel fällt. {W} sitzt auf dem Buch, bevor es nass wird. [f:buch b+1 k:G]
> Die letzte Flasche nach {V} werfen
: Sie zerbricht an einem Stein. Der Wind steht falsch. {W} niest einmal, dann noch einmal, und dann nicht mehr. [bad gefahr gnade-1]
# seuche.5a a=5 if=w1 wo=o
Der Käfig ist offen. {B} setzt eine Pfote auf den nassen Stein, dann die nächste. Es könnte gehen. Aber es bleibt am Ufer stehen und sieht zurück auf das Wasser, das ihm so lange die einzige Gesellschaft war.

„Ohne Tränen wird das Wasser sauber“, sagt {A}. „Aber ob es noch fließt, wenn es geht? Das weiß niemand.“
> Es gehen lassen, was auch kommt
: Oben am Licht dreht es sich noch einmal um. Die Quelle stockt, einen furchtbaren Atemzug lang. Dann fließt sie weiter. [f:g gnade+2 mut+1 A+1 F:dank:A]
~A dem Wesen die Tür aufgehalten hast
> Es bitten zu bleiben, ohne Käfig
: Du reißt das Schild ab. {A} schreibt ein neues: Gast der Stadt. Am nächsten Tag kommen Kinder und bringen Kuchen. [f:g A+1 f:gast alle+1]
> Den Käfig wieder schließen, nur bis die Kranken gesund sind
: „Nur kurz“, sagst du zu ihm. Es glaubt dir. Das macht es nicht besser. [f:h gnade-2 F:geheim A-1]
# seuche.5b a=5 if=w2 wo=o
Das Buch liegt offen auf dem Tisch. Auf der letzten Seite steht die Lösung, beinahe. Ein einziger Bestandteil fehlt, und {V} hat ihn dreimal unterstrichen: Es braucht das Blut von jemandem, der die Krankheit überstanden hat.

Bisher hat niemand sie überstanden. Aber {W} hat gestern vom Wasser getrunken und ist heute gesund.
> {W} um Erlaubnis fragen
: Du erklärst es, so gut du kannst. {W} hält still, die ganze Zeit. Drei Tage später hängen sie in {O} die Tücher ab. [f:g b+2 v+1 A+2 F:dank:A]
~A die Kranken geheilt hast, mit Hilfe deines Gefährten
~W hat in {O} sechzig Menschen gerettet und dafür nur einmal gezuckt
> Es selbst trinken und warten
: Es sind drei sehr lange Nächte. {W} liegt auf deinen Füßen und lässt niemanden ans Bett. Am vierten Morgen hast du Hunger. [f:g mut+2 uhr+1 A+2 F:dank:A]
~A selbst vom Wasser getrunken hast, damit andere leben
> Das Buch dem Meistbietenden geben
: Ein Fürst lässt es holen. Sein Hof wird nie krank. In {O} hören die Glocken irgendwann auf, weil niemand mehr da ist, der läutet. [f:h s+15 gnade-3 wf:seuche_hart]
# seuche.6a a=6 if=f:g wo=o
Der Mann von der Straße streicht sein Boot. Es ist grün. „Gelb wäre auch schön gewesen“, sagt er, „aber jemand hat mir immer wieder gesagt, es sei grün.“ Er malt sorgfältig um den Namen am Bug herum.

Vor dem Krankenhaus stehen sechzig leere Betten in der Sonne zum Lüften.
> Ihm beim Streichen helfen
: Am Ende sind deine Hände grün. Der Fleck am Daumen bleibt drei Wochen, und du bist jedes Mal froh, ihn zu sehen. [gnade+1 h]
> Dir von {A} einen Vorrat mitgeben lassen
: „Salbe“, sagt {A} und drückt dir den Tiegel fest in die Hand. „Und iss etwas. Du siehst aus wie einer von uns.“ [i+salbe A+1]
> <f:gast,platz> Noch einmal zum See hinuntersteigen
: {B} wartet schon am Ausgang, frisch gewaschen, mit Kuchenkrümeln im Gesicht. Ein Gast darf auch abreisen. [B+]
# seuche.6b a=6 if=!f:g wo=o
Die Tücher hängen noch. Der Wind bewegt sie alle in dieselbe Richtung, und für einen Augenblick sieht die ganze Straße aus, als würde sie winken.

Du hast getan, was sinnvoll war. Du sagst es dir auf dem Weg zum Tor, einmal pro Tür.
> Eins der Tücher abnehmen und mitnehmen
: Es ist nur Leinen. Du bindest es dir ums Handgelenk und denkst jeden Morgen daran, dich zu erinnern. [gnade+1 F:geheim]
> Umkehren und wenigstens Wasser von der reinen Quelle holen
: Du trägst Eimer, bis dir die Arme versagen. Es ist nicht genug. Es ist mehr als nichts. [gnade+2 uhr+1]
> Schneller gehen
: Am Tor lassen dich die Bogenschützen durch, ohne zu fragen. Du hättest dir gewünscht, dass sie fragen. [s+4 list+1]

// ===== TURNIER =====
# turnier.1a a=1 wo=o
@ziel Komm bis in den letzten Ring.
Der ganze Ort riecht nach gebrannten Mandeln und Pferd. Auf der Tribüne liegt der Preis auf einem Samtkissen: {D}. „Wer den letzten Ring gewinnt, bekommt das“, ruft {A.titel}, „und dazu einen Wunsch, den {O} erfüllen muss!“

{H} neben dir pfeift leise. „Letztes Jahr hat sich einer die Stadtkasse gewünscht“, sagt {H.er}. „Die haben ihn nie wieder gesehen.“
> Dich in die Liste eintragen
: Der Schreiber fragt nach deinem Rang. „Keiner“, sagst du. Er schreibt es sorgfältig auf: Keiner. Bald rufen es die Kinder. [mut+1 A+1]
> Fragen, was mit dem Gewinner passiert ist
: „Es hieß, er sei abgereist“, sagt {H}. „Sein Pferd steht noch im Stall.“ [spur+2 H+1]
> Erst zusehen, wer sonst antritt
: Eine Riesin, zwei Brüder, ein Kind, das jemand vergessen hat abzuholen. Und {G}. {G.Er} feiert nicht mit. [spur+1 list+1]
# turnier.1b a=1 wo=o
@ziel Gewinne für jemanden, der es selbst nicht kann.
{H.titel} sitzt mit gebrochenem Arm vor dem Zelt und flucht in vier Sprachen. „Gestern Abend“, sagt {H.er}. „Von hinten. Mit einem Hammer. Und morgen ist der erste Ring.“

{H.Er} sieht erst {W} an und dann dich. „Wenn ich nicht antrete, verliere ich den Hof. Meine Eltern liegen auf dem Hof begraben.“ {H.Er} hält dir {H.sein} Startband hin. Es ist rot und schon etwas ausgefranst.
> Das Band umbinden
: {H} zieht den Knoten mit den Zähnen fest. „Nicht so“, sagt {H.er}. „So. Damit es hält, wenn du fällst.“ [H+2 mut+1 f:band]
~H mit {H.sein}em Band angetreten bist
> Fragen, wer von dem Hammer etwas hätte
: „Wer gegen mich gewettet hat“, sagt {H}. „Also fast alle. Aber nur {V} hat vorher gewusst, dass ich nicht antrete.“ [spur+2 V-1]
> Einen Anteil am Preis verlangen
: „Die Hälfte“, sagt {H}. Man sieht, dass es wehtut, und nicht nur am Arm. [s+4 list+1 H-1 f:band]
# turnier.2a a=2 wo=o img=P
Der erste Ring ist aus Sand, und der Sand ist noch dunkel vom letzten Kampf. Dir gegenüber steht ein Junge, höchstens siebzehn, mit {P}. Es {P.tut}, hat er dem Ausrufer erzählt, und seine Stimme hat sich dabei überschlagen.

Seine ganze Familie sitzt in der ersten Reihe. Sie haben ein Tuch bemalt.
> Ernst machen
: Der Junge schluckt und nickt. Es ist die höflichste Kriegserklärung, die du je bekommen hast. [k:P]
> {W} spielerisch kämpfen lassen, damit er gut aussieht
: Ihr tanzt mehr, als ihr kämpft. Am Ende verbeugt er sich, und seine Großmutter wirft dir ein Bonbon zu. [gnade+1 b+1 A+1]
> Ihm zuflüstern, dass er aufgeben soll, ehe es wehtut
: Er tut es. Das Tuch in der ersten Reihe wird langsam zusammengerollt. Du bist weiter. [list+1 gnade-1]
# turnier.2b a=2 wo=o
Nachts brennt im Zelt der Schiedsrichter noch Licht. {V} steht am Tisch und tauscht Lose aus, ruhig, wie jemand, der Besteck sortiert. Auf dem Zettel mit deinem Namen steht neben dem Gegner ein kleines Kreuz.

Neben dem Zettel vom letzten Jahr steht auch eins.
> Die Lose zurücktauschen, sobald {V} geht
: Jetzt hat jemand anderes das Kreuz. Du liest den Namen und hörst nicht auf, daran zu denken. [spur+1 list+1 f:lose]
> {V} zur Rede stellen
: „Das sind Reihenfolgen“, sagt {V}. „Das Fest braucht Reihenfolgen.“ {V.Er} pustet die Kerze aus. „Schlaf gut. Lang.“ [spur+2 V-1 mut+1]
> Den Zettel vom letzten Jahr einstecken
: Auf der Rückseite steht in anderer Schrift: „In den Keller, wie die anderen.“ [spur+2 i+brief]
# turnier.2c a=2 wo=o
In den Ställen unter der Tribüne stehen die Kämpfer der letzten Tage. Manche schlafen, manche starren die Wand an. {P} liegt in der hintersten Box, das Stroh unter ihm ist dunkel. Sein Besitzer hat heute verloren und ist ohne es abgereist.

„Morgen kommt der Abdecker“, sagt der Stalljunge und sieht dabei seine Schuhe an.
> <platz> Dich ins Stroh setzen und warten, bis es herüberkommt
: Es braucht bis zum Morgengrauen. Dann liegt sein Kopf auf deinem Knie, so schwer wie eine Entscheidung. [p+ gnade+1]
> Dem Stalljungen Silber geben, damit er es laufen lässt
: „Ich hätte es auch so getan“, sagt er und steckt das Silber trotzdem ein. Ihr grinst beide. [s-2 gnade+1 p~]
> <i:salbe> Seine Wunden mit Salbe versorgen
: Es beißt dich, aber nur einmal und nicht fest. Danach lässt es dich nicht mehr aus den Augen. [i- gnade+1 p+]
> Weitergehen, denn morgen ist dein eigener Kampf
: Du schläfst schlecht. Am Morgen ist die Box leer und frisch gefegt. [list+1 gnade-1]
# turnier.2d a=2 wo=o
{G} trainiert allein, lange nach Mitternacht. {G.mon} wirft sich immer wieder gegen einen Pfahl, und {G} sagt jedes Mal: „Noch einmal.“ Nicht streng. Verzweifelt.

„Du bist gut“, sagt {G.er}, ohne sich umzudrehen. „Du bist sogar besser als ich. Deshalb bitte ich dich: Verlier. Ich kann dir nicht sagen, warum.“
> „Dann finde ich es selbst heraus.“
: {G} hebt die Schultern. Auf {G.sein}em Handrücken steht mit Tinte eine Zahl. Sie wird jeden Tag kleiner. [spur+2]
> Es versprechen
: „Danke“, sagt {G} und setzt sich in den Sand, als hätte jemand die Fäden durchgeschnitten. [G+2 gnade+1 f:versprochen]
~G {G.ihm} versprochen hast zu verlieren
> „Niemals.“
: „Ich weiß“, sagt {G}. „Ich hätte es auch nicht getan.“ {G.mon} rammt den Pfahl, und diesmal bricht er. [mut+1 G-1]
# turnier.3a a=3 if=w1 wo=o
@ziel Finde heraus, was mit den Siegern geschieht.
Unter der Tribüne ist ein Keller, und im Keller stehen Regale. Auf jedem Brett ein Lorbeerkranz, ein Name, ein Jahr. Neununddreißig Stück. Der Boden ist aus Erde, und die Erde ist an neununddreißig Stellen etwas lockerer.

„Es ist ein Fest“, sagt {A} hinter dir. „Aber es war einmal ein Opfer. Der Beste von allen, einmal im Jahr. Seitdem gab es hier keine Missernte mehr. Willst du derjenige sein, der es ausprobiert?“
> „Ja.“
: {A} hatte mit allem gerechnet, nur nicht damit. „Dann musst du trotzdem erst gewinnen“, sagt {A.er}. [mut+2 spur+1 A-1]
> Fragen, ob es je jemand freiwillig getan hat
: „Einer“, sagt {A}. „Mein Bruder.“ {A.Er} rückt einen Kranz gerade, der schon gerade war. [gnade+1 spur+1 A+1]
> So tun, als würdest du es verstehen
: „Vernünftig“, sagt {A} erleichtert. {A.Er} zeigt dir sogar den Ausgang für die, die Bescheid wissen. [list+2 spur+1]
# turnier.3b a=3 if=w2 wo=o
@ziel Hilf {G}, ohne dass {V} es merkt.
Du findest das Kind im Turm. Es sitzt am Fenster und zählt Fahnen. „Bist du von {G}?“, fragt es. „Wenn {G} gewinnt, darf ich nach Hause. Wenn nicht, muss ich noch ein Jahr hier wohnen.“ Es überlegt. „Letztes Jahr hat {G} verloren.“

Vor der Tür stehen zwei Wachen mit dem Wappen von {V}. Sie haben dich noch nicht bemerkt.
> Das Kind auf der Stelle mitnehmen
: Durchs Fenster, über das Dach, das Kind auf dem Rücken. „Schneller als letztes Mal“, sagt es anerkennend. [f:frei mut+1 uhr+1 v+1]
> Dem Kind sagen, dass {G} diesmal gewinnt
: „Hat {G.er} dir das versprochen?“ – „Nein“, sagst du. „Ich.“ Es gibt dir eine Murmel, als Pfand. [gnade+1 f:versprochen f:kind]
> Die Wachen aushorchen
: Für einen Schluck Wein erfährst du alles: {V} setzt jedes Jahr das ganze Geld gegen {G}. Und sorgt dafür, dass es sich lohnt. [spur+2 list+1]
# turnier.4a a=4 if=w1 wo=o img=G
Der letzte Ring. Zehntausend Menschen sind so laut, dass du es im Brustkorb spürst. {G} steht dir gegenüber und weiß es auch. Du siehst es an {G.sein}en Händen. Wer hier gewinnt, bekommt einen Lorbeerkranz und ein Stück lockere Erde.

„Wir könnten beide verlieren“, sagt {G} so leise, dass nur du es hörst.
> „Dann mach mit.“
: Ihr legt gleichzeitig die Hände auf den Rücken. {W} und {G.mon} setzen sich nebeneinander in den Sand. Zehntausend Menschen verstummen. [f:ruhe G+2 gnade+1 f:streik]
~G {G.sein}en Vorschlag im letzten Ring angenommen hast
> Kämpfen und gewinnen
: „Schade“, sagt {G}. Dann hört das Reden auf. [k:G! mut+1]
> Der Menge zurufen, was im Keller liegt
: Die ersten Reihen hören es. Die hinteren fragen nach. {A} gibt ein Zeichen, und {G.mon} wird auf dich gehetzt, bevor es alle wissen. [k:G! mut+1 f:gerufen]
> {W} bis zum Äußersten treiben
: „Noch einmal!“, schreist du. Noch einmal. {W} gehorcht, und du siehst zu spät, was es kostet. [bad v+1 k:G!]
# turnier.4b a=4 if=w2 wo=o img=G
Letzter Ring. {G} blickt immer wieder zum Turm hinauf. Dort steht {V}, eine Hand auf der Schulter des Kindes, und winkt freundlich. Zehntausend Leute winken zurück.

{G.mon} zittert vor Erschöpfung. Du könntest mit einem Schlag gewinnen. Jeder hier würde es sehen. Aber niemand würde wissen, was sie gesehen haben.
> Verlieren, so überzeugend wie möglich
: {W} spielt das Sterben etwas zu großartig, aber die Menge liebt es. {G} steht da und versteht es erst, als sie {G.ihn} auf die Schultern heben. [f:verloren G+3 gnade+1 list+1]
~G im letzten Ring für {G.ihn} verloren hast
> <f:frei> Auf das leere Fenster im Turm zeigen
: {G} sieht hinauf. Dann sieht {G} dich an. Dann drehen sich {G.mon} und {W} gemeinsam zur Ehrenloge um. [f:ruhe G+3 mut+1]
~G {G.sein} Kind aus dem Turm geholt hast
> Trotzdem kämpfen
: {G} nickt langsam. Auf dem Turm hört das Winken auf. [k:G! gnade-1]
> <jagd> {W} zum Turm hinaufschicken
: {W} ist in elf Sprüngen oben. Was danach mit dem Hut von {V} geschieht, singen sie dort noch heute. [f:ruhe f:frei b+2 V-3]
# turnier.5a a=5 if=w1 wo=o
Sie haben dir den Kranz aufgesetzt. Er sticht. {A} hält {D} hoch und ruft: „Und nun der Wunsch!“ Es ist die Stelle, an der alle klatschen. Hinter {A.ihm}, halb verdeckt vom Vorhang, warten zwei Männer mit Spaten.

Du hast einen Satz. Die ganze Stadt muss tun, was du sagst. So will es das Gesetz, älter als der Keller.
> „Ich wünsche mir, dass ihr den Keller seht. Alle. Jetzt.“
: Sie gehen in Zehnergruppen hinunter. Niemand kommt klatschend wieder herauf. Im nächsten Jahr ist die Ernte ganz gewöhnlich. [f:g mut+2 A-2 F:rache:A]
~A die ganze Stadt in den Keller geschickt hast
> „Ich wünsche mir, dass das Fest nie wieder einen Sieger hat.“
: {A} schließt die Augen. Dann beginnt {A.er} selbst zu klatschen, ganz allein. Für {A.sein}en Bruder, glaubst du. [f:g gnade+1 A+2 F:dank:A]
~A einen Wunsch hattest, der {A.ihm} den Bruder zurückgab, ein wenig
> Dir {D} schnappen und rennen
: Du rennst sehr gut. Hinter dir hörst du, wie {A} seufzt und den Namen des Zweitplatzierten aufruft. [f:h s+12 list+1 gnade-1]
# turnier.5b a=5 if=w2 wo=o
Das Kind läuft über den Sand und springt {G} in die Arme, und {G} fällt einfach um und bleibt mit ihm liegen. {V} versucht währenddessen, unauffällig mit einer Kasse durch die Menge zu kommen. Es ist eine sehr große Kasse.

{H} stellt {V.ihm} ein Bein. „Ups“, sagt {H.er}. Alle sehen dich an, warum auch immer.
> Die Kasse öffnen und das Geld verteilen
: Es regnet Silber über den Platz. {V} kriecht hinterher und zählt laut, bis {V.sein}e Stimme versagt. [f:g gnade+1 V-3 F:rache:V G+1 s+3]
~V {V.sein} Geld unter die Leute geworfen hast
> {V} für jedes Jahr im Turm ein Jahr geben
: {V} bekommt das Zimmer mit dem Fenster. Das Kind hat die Fahnen an die Wand gezeichnet, damit {V.ihm} nicht langweilig wird. [f:g V-2 mut+1 F:dank:G]
~G dafür gesorgt hast, dass {V} jetzt aus dem Turmfenster sieht
> Mit {V} teilen und schweigen
: Die Hälfte der Kasse wiegt mehr, als du dachtest. {G} sieht es. Das Kind sieht es auch. [f:h s+14 G-3 F:rache:G gnade-2]
~G das Geld genommen hast
# turnier.6a a=6 if=f:g wo=o
Am Tag danach fegen sie den Sand aus dem Ring. Darunter ist ganz normales Pflaster. Zwei Kinder spielen den letzten Kampf nach und streiten, wer von beiden du sein darf.

{H} sitzt auf der leeren Tribüne und isst kalte Mandeln. „Und? Wie war es, Keiner?“
> „Laut.“
: {H} lacht, bis {H.er} husten muss. Dann schenkt {H.er} dir den Rest der Mandeln, und das ist mehr, als es klingt. [H+1 i+beeren]
> Dir erklären lassen, wie man beim nächsten Mal besser fällt
: Ihr übt den ganzen Nachmittag. {W} fällt am schönsten. [alle+1 mut+1 h]
> <platz> Dich nach {B} umsehen, das am Rand des Rings steht
: Es war den ganzen Kampf über da, sagen die Leute. Niemand weiß, zu wem es gehört. Jetzt weiß es das offenbar. [B+]
# turnier.6b a=6 if=!f:g wo=o
Die Zelte sind weg, und im Gras sieht man noch, wo sie standen, gelbe Rechtecke wie Gräber. Ein Plakat klebt am Zaun: Nächstes Jahr wieder. Dein Name steht schon darauf. Klein, unter „Ehrengäste“.

{W} schnuppert am Sand und geht dann rückwärts davon weg.
> Das Plakat abreißen
: Darunter ist das vom letzten Jahr. Du kennst inzwischen fast jeden Namen darauf. [F:geheim gnade+1]
> Dein Silber nachzählen
: Es stimmt. Es stimmt jedes Mal. Du zählst trotzdem noch einmal. [s+3 list+1]
> Den Lorbeerkranz in den Fluss werfen
: Er schwimmt eine ganze Weile, viel länger, als er müsste. [mut+1 i+wuerfel]

// ===== ERBE =====
# erbe.1a a=1 wo=o
@ziel Finde heraus, wer dir dieses Haus vermacht hat.
Der Schlüssel passt. Das ist das Unheimlichste daran. Das Haus auf dem Hügel über {O} ist warm, der Kamin brennt, und im Flur hängt ein Bild. Es zeigt dich. Der Rahmen ist hundert Jahre alt.

„{N}“, sagt {A.titel} von der Treppe, mit einer Verbeugung. „Wir haben das Essen warm gehalten. Es hat nur etwas länger gedauert als gedacht.“
> Dich an den Tisch setzen
: Es gibt dein Lieblingsgericht. Du hast hier nie jemandem gesagt, was das ist. [A+1 spur+1]
> „Wer hat hier gewohnt?“
: „Ihr“, sagt {A} freundlich. „Alle paar Jahrzehnte.“ [spur+2]
> Rückwärts wieder hinausgehen
: Draußen ist es Nacht. Du bist am Mittag hineingegangen. {W} sitzt vor der Schwelle und will nicht hinüber. [spur+1 uhr+1 b+1]
# erbe.1b a=1 wo=o
@ziel Entscheide, ob du ein Erbe annimmst, das niemand sonst haben will.
Der Notar schiebt dir das Papier mit einem Stift hin, damit er es nicht berühren muss. „Ein Anwesen, vierzig Morgen Land, eine Familiengruft“, liest er. „Und eine Pflicht.“ Er räuspert sich. „Die Pflicht ist nicht näher beschrieben.“

Hinter dir warten Leute aus {O}. Sie sind nicht neidisch. Sie sehen aus, als kämen sie zu einem Begräbnis.
> Unterschreiben
: Die Tinte wird dunkler, während du hinsiehst. Der Notar atmet auf, packt ein und verlässt noch am selben Tag die Stadt. [mut+1 f:unter]
> Fragen, was mit dem letzten Erben geschah
: „{V} kann das am besten erklären“, sagt der Notar. „{V.Er} hat ihn gefunden. Einen Teil von ihm.“ [spur+2]
> Sagen, dass du erst eine Nacht darin schlafen willst
: „Das“, sagt der Notar, „hat er auch gesagt.“ [list+1 spur+1]
# erbe.2a a=2 wo=o
Das Haus hat vierzehn Zimmer. Du hast sie gezählt. Heute Nacht zählst du fünfzehn. Die neue Tür ist kleiner als die anderen und von innen verriegelt. Dahinter läuft jemand auf und ab, mit den Schritten eines Menschen, der nicht schlafen kann.

{W} legt sich quer vor die Schwelle.
> Durch die Tür fragen, wer da ist
: Die Schritte hören auf. „Welches Jahr ist es?“, fragt eine Stimme. Es ist deine. [spur+2 f:tuer]
> Die Tür von außen zunageln
: Die Hammerschläge bekommen Antwort, genauso viele, von der anderen Seite. [mut+1 uhr+1]
> <geist> {W} durch die Wand horchen lassen
: {W} hört lange zu, dann wedelt es ganz langsam. Wer immer dort drin ist, {W} kennt ihn. [spur+2 b+1]
# erbe.2b a=2 wo=o
In der Gruft liegen elf Särge und ein leerer Platz. Auf jedem Deckel ist ein anderes Gesicht, und jedes hat etwas von dir: die Nase, das Kinn, den Zweifel. Unter dem letzten steht: „Er hielt die Tür. Neun Jahre.“

Der leere Platz ist sorgfältig gefegt. Dein Vorname ist schon in den Stein gemeißelt. Nur das Datum fehlt.
> Nachlesen, wie lange die anderen „die Tür gehalten“ haben
: Vierzig Jahre. Einunddreißig. Siebzehn. Neun. Es wird jedes Mal weniger. [spur+2]
> Deinen Namen aus dem Stein kratzen
: Am Morgen steht er wieder da, etwas tiefer. [mut+1 spur+1 uhr+1]
> Eine Blume auf den letzten Sarg legen
: Aus dem Dunkel hinter den Särgen kommt etwas wie ein Seufzer. Dann rollt dir ein Schlüssel vor die Füße. [gnade+1 i+schluessel spur+1]
# erbe.2c a=2 wo=o
{V.titel} kommt zum Abendessen, ungebeten, und setzt sich an das Kopfende. „Das ist mein Platz“, sagt {V.er}. „Eigentlich. Mein Großvater hat ihn beim Würfeln verloren. An dieses Haus. Nicht an einen Menschen, verstehst du? An das Haus.“

{V.Er} nimmt einen Schluck Wein und sieht dabei die ganze Zeit zur Kellertür.
> Fragen, warum {V.er} es zurückhaben will
: „Weil ich weiß, was darin wohnt“, sagt {V}. „Und du nicht. Das macht dich gefährlicher als mich.“ [spur+2 V+1]
> {V.ihm} das Haus zum Kauf anbieten
: {V} lacht so plötzlich, dass die Kerzen flackern. „Man kann es nicht verkaufen“, sagt {V.er}. „Glaub mir. Alle haben es versucht.“ [list+1 spur+1]
> Mit {V.ihm} um die Wahrheit würfeln
: Du gewinnst. {V} dreht den Würfel um: Alle Seiten zeigen dieselbe Zahl. „Es will, dass du gewinnst“, flüstert {V.er}. [spur+2 mut+1 i+wuerfel]
# erbe.2d a=2 wo=o
Die Kinder von {O} singen beim Seilspringen ein Lied, das aufhört, wenn du näher kommst. Ein einziges kleines Mädchen hat es nicht mitbekommen und singt allein weiter: „Eins für die Tür und zwei für das Licht, drei für den Erben, der wiederkommt …“

Sie bemerkt die Stille und schlägt die Hand vor den Mund.
> Sie bitten, die letzte Zeile zu verraten
: „… nicht“, flüstert sie. Sie sieht aus, als wollte sie sich dafür entschuldigen, dass es sich reimt. [spur+1 gnade+1]
> Eine neue letzte Zeile erfinden
: „Drei für den Erben, der bringt uns Gebäck.“ Es reimt sich überhaupt nicht. Bis zum Abend singen es alle. [gnade+1 A+1 mut+1]
> Mitspringen
: Du schaffst elf Sprünge. {W} schafft vierzig. Danach reden die Kinder mit euch über alles, auch über das Licht im Keller. [spur+2 b+1]
# erbe.3a a=3 if=w1 wo=o img=B
@ziel Entscheide, ob du der zwölfte Wächter wirst.
Der Keller unter dem Keller ist aus gewachsenem Fels. Dort steht eine Tür ohne Haus, und davor liegt {B}, den Rücken dagegengestemmt. {B.zeichen} Es hebt den Kopf. Es ist schon sehr lange sehr müde.

„Es hält von dieser Seite“, sagt {A}. „Der Erbe hält von der anderen. Zu zweit geht es. Allein schafft es noch ein paar Wochen.“ Etwas klopft, von drüben. Höflich.
> Fragen, was dahinter ist
: „Alles, was wir vergessen haben“, sagt {A}. „Und es würde uns gern erinnern. Alle auf einmal.“ [spur+2]
> Dich neben {B} an die Tür lehnen
: Sie ist warm. Das Klopfen hört auf. {B} legt den Kopf auf deine Schulter und schläft auf der Stelle ein. [gnade+1 A+1 f:b]
> „Und wenn wir einfach aufmachen?“
: {A} braucht einen Moment. „In dreihundert Jahren“, sagt {A.er}, „hat das noch keiner gefragt. Sie waren alle so pflichtbewusst.“ [mut+1 spur+1 f:auf]
# erbe.3b a=3 if=w2 wo=o
@ziel Finde heraus, wer hier wirklich erwartet wurde.
Hinter dem Bild im Flur klemmt ein zweites. Dasselbe Kinn, dieselben Augen, und auf der Schulter ein Mal, das du nicht hast. {V} hat es. Du hast es beim Abendessen gesehen, als {V.sein} Kragen verrutschte.

„Du weißt es“, sagt {V} aus der Dunkelheit des Flurs. „Der Bote war betrunken. Der Schlüssel ist in die falschen Hände geraten. Ich habe vierzig Jahre auf diesen Schlüssel gewartet.“
> {V.ihm} den Schlüssel hinhalten
: {V} streckt die Hand aus und zieht sie wieder zurück. „Du könntest ihn einfach behalten“, sagt {V.er}. „Warum tust du es nicht?“ [V+2 gnade+1 f:gegeben]
~V {V.ihm} den Schlüssel hingehalten hast
> Fragen, warum {V.er} nie etwas gesagt hat
: „Weil {A} dich angelächelt hat“, sagt {V}. „Mich hat in diesem Haus noch nie jemand angelächelt.“ [spur+1 V+1]
> Das zweite Bild ins Feuer werfen
: Es brennt schlecht. {V} sieht zu, bis das Gesicht verschwunden ist. „So also“, sagt {V.er}. [V-3 list+1 gnade-1]
~V {V.sein} Bild verbrannt hast
# erbe.4a a=4 if=w1 wo=o
In dieser Nacht schlägt es gegen die Tür, nicht mehr höflich. Der Fels bekommt Risse. {G} ist die Kellertreppe heruntergekommen, das Beil in der Hand, mit {G.mon}. „Mein Vater war der Neunte!“, schreit {G} gegen den Lärm. „Er ist da drin! Ich höre ihn! Geh weg von der Tür!“

Und wirklich, zwischen den Schlägen ruft eine Männerstimme einen Kindernamen.
> {G} festhalten
: {G.Er} ist stark, und Trauer macht stärker. {G.mon} springt dir in den Rücken. [k:G! mut+1]
> Mit {G} zusammen an der Tür lauschen
: „Papa?“, sagt {G}. Stille. „Nicht aufmachen, mein Schatz“, sagt die Stimme. „Aber schön, dich zu hören.“ {G} lässt das Beil fallen. [f:ruhe G+2 gnade+1]
~G mit {G.ihm} an der Tür gelauscht hast
> Die Tür einen Spalt öffnen
: Erinnerungen, die nicht deine sind, schlagen heraus wie Vögel. {W} wirft sich gegen das Holz und wird fast hindurchgezogen. [bad gefahr f:auf]
> <kraft> {W} sich gegen die Tür stemmen lassen
: {W} und {B}, Schulter an Schulter. Der Fels hört auf zu reißen. {G} steht vor dir und weiß nicht, wohin mit der Wut. [k:G b+1 f:gehalten]
# erbe.4b a=4 if=w2 wo=o
Das Haus hat gemerkt, dass etwas nicht stimmt. Türen fallen zu. Die Bilder im Flur drehen sich zur Wand. {A} steht mitten im Raum, und {A.sein}e Freundlichkeit fällt ab wie ein Mantel. „Ihr seid nicht die Familie“, sagt {A.er}. „Ihr habt von unserem Teller gegessen.“

{B} kommt die Treppe herunter. Es bewacht dieses Haus länger als jeder Mensch. Es sieht nur dich an.
> Dich vor {V} stellen
: „Das ist der Erbe“, sagst du. {B} hört nicht zu. Es riecht nur, dass du hier nicht hingehörst. [k:B! mut+1 V+1]
> Dich entschuldigen, in aller Form
: Du verbeugst dich und dankst für das Essen. {B} zögert auf der letzten Stufe. {A} auch. „Manieren sind da“, sagt {A} zu niemandem. [f:ruhe gnade+1 A+1]
> <licht> {W} die Kerzen im ganzen Haus entzünden lassen
: Im hellen Licht sieht jeder das Mal auf {V.sein}er Schulter. Auch das Haus. Eine nach der anderen gehen die Türen auf. [f:ruhe b+1 V+1]
> Das Haus anzünden
: Das Haus hat dreihundert Jahre lang gelernt, sich zu wehren. Ein Balken löst sich, genau über {W}. [bad gefahr V-1]
# erbe.5a a=5 if=w1 wo=o
Der Morgen kommt grau durch die Kellerluke. Die Tür hält noch. {B} kann kaum mehr den Kopf heben. {A} hat drei Dinge auf den Boden gelegt: einen Wächterring, ein Beil und eine Schale mit Suppe.

„Der Ring ist das Amt“, sagt {A}. „Das Beil ist die Dummheit. Die Suppe ist für dich, egal wie du dich entscheidest.“
> Die Tür öffnen, langsam, und dem gegenübertreten, was herauskommt
: Es kommt heraus wie Wasser, nicht wie ein Sturm. Ganz {O} setzt sich hin und weint, und dann erzählen sie bis zum Abend. {B} schläft endlich. [f:g mut+2 gnade+1 A+1 F:dank:A wf:tuer]
~A die Tür geöffnet hast, die zwölf Leute zugehalten haben
> <team2> Den Ring {W} zeigen
: {W} schnuppert daran. Dann legt es sich vor die Tür, neben {B}, und sieht dich an. Es meint es ernst. Du bittest es, trotzdem mitzukommen. [f:g b+1 F:geheim i+ring]
> Den Ring anstecken und dich am nächsten Tag davonschleichen
: Der Ring wird enger, je weiter du gehst. Hinter der ersten Meile ziehst du ihn ab. Es klopft in deinem Kopf, sehr höflich. [f:h list+1 A-2 wf:klopfen i+ring]
# erbe.5b a=5 if=w2 wo=o
{V} sitzt zum ersten Mal am Kopfende, weil {V.er} es darf, und weiß nicht, wohin mit den Händen. Das Haus ist ganz still. Es wartet darauf, dass jemand das Richtige sagt. {A} hat zwei Teller gedeckt und dann, nach kurzem Zögern, einen dritten.

„Es ist ein großes Haus“, sagt {V}. „Vierzehn Zimmer. Manchmal fünfzehn.“
> {V.ihm} den Schlüssel geben und gehen
: „Du kannst jederzeit wiederkommen“, sagt {V}. Es klingt, als hätte {V.er} den Satz ein Leben lang geübt. [f:g V+3 F:dank:V gnade+1]
~V {V.ihm} das Haus zurückgegeben hast
> Bleiben, wenigstens den Winter über
: Es ist ein guter Winter. Du lernst, welche Stufe knarrt. Im Frühling hängt im Flur ein neues Bild, mit euch allen darauf. [f:g hh alle+1 V+2 A+1]
~V einen Winter lang geblieben bist
> Darauf bestehen, dass das Testament dich nennt
: Der Notar gibt dir recht. {V} packt, was {V.er} hat, es passt in eine Hand. Nachts hörst du das Haus atmen. Es klingt nicht mehr freundlich. [f:h s+12 V-3 F:rache:V]
~V {V.ihn} aus {V.sein}em eigenen Haus geworfen hast
# erbe.6a a=6 if=f:g wo=o
Vom Hügel aus sieht {O} klein aus, wie etwas, das man in die Tasche stecken könnte. Hinter dir geht eine Tür auf und wieder zu, ganz von selbst, so wie jemand sich räuspert, der Abschiede nicht mag.

Auf der Schwelle steht ein Korb. Obenauf liegt ein Topf mit Deckel, noch warm.
> Dem Haus zuwinken
: Oben im fünfzehnten Zimmer geht für einen Moment das Licht an. [gnade+1 i+honig]
> Nachsehen, was unter dem Topf liegt
: Ein Medaillon, zwei Gesichter, eins herausgeschnitten. Auf der Rückseite steht: „Falls du sie triffst.“ [i+medaillon F:geheim]
> <platz> Auf {B} warten, das hinter dir herkommt
: Es geht langsam, wie jemand, der zum ersten Mal seit Jahrhunderten Feierabend hat. Es {B.tut}. Morgen vielleicht wieder. [B+]
# erbe.6b a=6 if=!f:g wo=o
Du schläfst schlecht, seit du gegangen bist. Nicht wegen der Träume. Es ist das Klopfen. Drei Schläge, Pause, drei Schläge. Es kommt aus Wänden, die gar nicht hohl sind, und es ist immer sehr höflich.

{W} hört es auch. {W} sieht dich dann an, als hättest du vergessen, etwas auszumachen.
> „Ich komme zurück. Irgendwann.“
: Es hört auf, für diese Nacht. Versprechen scheint es zu kennen. [gnade+1 F:schuld]
> Zurückklopfen
: Drei Schläge, Pause, drei Schläge. Dann ein vierter, der nicht von dir kommt. [mut+1 F:geheim]
> Dir Wachs in die Ohren stopfen
: Es wird still. Nach einer Weile merkst du, dass es auch der Atem von {W} ist, den du nicht mehr hörst. [list+1 b-1 s+3]

// ===== KARAWANE =====
# karawane.1a a=1 wo=d
@ziel Bring dreizehn Wagen heil durch das Ödland.
Dreizehn Wagen, sagt {A.titel}, und nur zwölf davon darfst du ansehen. „Der letzte gehört nicht zur Ladung“, erklärt {A.er}. „Er fährt nur zufällig in dieselbe Richtung.“ Die Plane ist mit Ketten verschnürt. Drinnen bewegt sich etwas und hört sofort wieder auf.

Vor euch liegt das Ödland, zehn Tage breit, flach wie eine Tischplatte. Am Horizont flimmert etwas, das keine Stadt ist.
> Zusagen und nicht weiter fragen
: „Du gefällst mir“, sagt {A} und gibt dir den Platz ganz vorn, so weit weg vom letzten Wagen wie möglich. [A+1 s+3]
> Zusagen und den Platz ganz hinten verlangen
: {A} zögert zu lange. „Wie du willst“, sagt {A.er}. In der Nacht hörst du es hinter der Plane atmen. [spur+2 A-1]
> Die anderen Fuhrleute ausfragen
: Sie wechseln das Thema, alle auf dieselbe Weise. Nur der Jüngste sagt: „Man darf nicht pfeifen, wenn man daneben geht.“ [spur+1 list+1]
# karawane.1b a=1 wo=d
@ziel Führe die Karawane nach {O}, bevor das Wasser ausgeht.
Der letzte Führer liegt am Wegrand unter einem Haufen Steine, mit seinem Hut obenauf. „Schlange“, sagt {A.titel}. „Oder Hitze. Oder wir. Ich will ehrlich sein: Die Leute haben Angst, und Leute mit Angst sind schlechte Rechner.“

Du zählst vierzig Menschen, dreizehn Wagen und Wasser für sechs Tage. Bis {O} sind es acht.
> Die Führung übernehmen
: Du setzt dir den Hut auf. Er passt. Einige Frauen schlagen ein Zeichen gegen Unglück. [mut+1 A+1 uhr+1]
~A den Hut des Toten aufgesetzt und die Führung übernommen hast
> Das Wasser sofort einteilen, für alle gleich
: Es gibt Streit, und dann keinen mehr, weil du dir selbst als Letztes einschenkst. [gnade+1 A+1]
> Den Steinhaufen untersuchen
: Es war keine Schlange. Der Schnitt ist sauber und kommt von hinten. Du legst die Steine zurück, bevor jemand kommt. [spur+2]
# karawane.2a a=2 wo=d img=P
Am dritten Tag kommt der Sandsturm. Zuerst ist es nur eine braune Linie, dann ist es die halbe Welt. Die Zugtiere legen sich hin. Jemand schreit, dass ein Kind fehlt.

Zwischen den Wagen bewegt sich ein Schatten. {P}, mitten im Sturm, als wäre es ein Spaziergang. Es {P.tut}.
> Mit einem Seil um den Bauch hinausgehen
: Du siehst die eigene Hand nicht. Dann greift eine kleinere danach. Das Kind hat gar nicht geweint, es hatte Sand im Mund. [mut+2 A+1 gnade+1]
> {P} um Hilfe bitten
: Es legt den Kopf schief und verschwindet. Als der Sturm nachlässt, sitzt das Kind auf seinem Rücken und will nicht mehr herunter. [gnade+1 p~]
> Alle Wagen zu einem Ring zusammenschieben
: Der Ring hält. Das Kind finden sie danach in einem Wasserfass. Einem leeren. Seit wann ist es leer? [spur+1 uhr+1 list+1]
# karawane.2b a=2 wo=d
Nachts am Feuer erzählt {H.titel} eine Geschichte von einem König, der sein Kind verkaufte, um einen Krieg zu bezahlen. Alle lachen an der richtigen Stelle. Du merkst, dass {H} dabei nur einen einzigen Wagen ansieht. Den letzten.

Später liegt {H} wach. Du auch. Beide wisst ihr es voneinander.
> „Das war keine Geschichte, oder?“
: Lange nichts. Dann: „Wenn ich dir antworte“, sagt {H}, „musst du dich entscheiden. Schlaf lieber noch eine Nacht.“ [spur+2 H+1]
> {H} beim Aufstehen beobachten
: {H.Er} schleicht zum letzten Wagen und schiebt ein Stück Brot unter die Plane. Eine Hand nimmt es. Oder eine Pfote. Es war zu dunkel. [spur+2]
> Selbst eine Geschichte erzählen, von jemandem, der half
: Am Ende ist es still. {H} wischt sich über das Gesicht und behauptet, es sei der Rauch. [H+2 gnade+1]
~H am Feuer die Geschichte von dem erzählt hast, der half
# karawane.2c a=2 wo=d
Zwölf Reiter stehen auf der Düne, schwarz gegen das Licht. {G} reitet voraus, ganz ohne Eile, neben {G.ihm} läuft {G.mon}. „Wegzoll“, ruft {G.er}. „Einen Wagen. Ihr dürft aussuchen, welchen.“ {G.Er} lächelt. „Ich würde den letzten nehmen. Den vermisst ihr am wenigsten.“

{A} wird kreidebleich. „Jeden“, flüstert {A.er}. „Jeden, nur den nicht.“
> Einen Wagen mit Stoffen abgeben
: {G} lässt den Stoff durch die Finger gleiten. „Schade“, sagt {G.er}. „Dann sehen wir uns wohl noch mal.“ [spur+1 uhr-1 A+1]
> Dich weigern
: {G} seufzt wie jemand, dessen Tag so gut angefangen hatte. [k:G mut+1]
> {G} fragen, was im letzten Wagen ist
: „Das wisst ihr nicht?“, fragt {G}. Zum ersten Mal lächelt {G.er} nicht. „Dann bewacht ihr etwas, ohne zu wissen, vor wem.“ [spur+2 list+1]
# karawane.2d a=2 wo=d
Das Wasser ist aus. Vor euch liegt ein Brunnen, und am Brunnen sitzt eine uralte Frau auf einem Klappstuhl. „Ein Schluck, ein Geheimnis“, sagt sie. „Feste Preise. Es muss aber eins sein, das du noch nie jemandem erzählt hast.“

Hinter dir stehen vierzig durstige Menschen. Plötzlich hat jeder von ihnen ein sehr nachdenkliches Gesicht.
> Als Erstes gehen und eins erzählen
: Du flüsterst es ihr ins Ohr. Sie nickt, ohne zu lachen, und füllt dir den Eimer bis zum Rand. Du bist leichter und schwerer zugleich. [gnade+1 uhr-2 A+1]
> Zuhören, was {A} erzählt
: Du hörst nur ein Wort: „verkauft“. Die Alte füllt {A.ihm} den Becher nur halb. [spur+2 list+1]
> Ihr sagen, dass man Durstige nicht bezahlen lässt
: „Endlich“, sagt sie, klappt den Stuhl zusammen und geht einfach fort in die Wüste. Der Brunnen gehört jetzt niemandem. [mut+1 gnade+1 uhr-2]
# karawane.3a a=3 if=w1 wo=d img=B
@ziel Entscheide, ob du {B} abliefern willst.
Die Plane ist gerissen. Im letzten Wagen, in einem Käfig, in dem es sich nicht umdrehen kann, liegt {B}. {B.zeichen} Der Käfig ist mit Blei ausgeschlagen. Auf einem Zettel steht ein Preis, eine Uhrzeit und der Name eines Fürsten.

„Achthundert Silber“, sagt {A}. „Damit bezahle ich jeden hier. Für zwei Jahre. Du hast mit den Kindern gespielt. Du weißt, wie dünn sie sind.“
> „Gibt es keinen anderen Käufer für irgendetwas anderes?“
: {A} schüttelt den Kopf. Dann sieht {A.er} zu {B} hinüber. „Ich habe ihm am Anfang einen Namen gegeben“, sagt {A.er}. „Das war ein Fehler.“ [spur+1 A+1 gnade+1]
> Den Käfig weiter öffnen, damit es sich umdrehen kann
: Es dreht sich um. Ganz langsam. Es macht dabei ein Geräusch, das du nie wieder vergessen wirst. [gnade+2 f:b]
> Fragen, was der Fürst damit vorhat
: „Ich habe nicht gefragt“, sagt {A}. Und dann, nach einer ganzen Weile: „Ich habe absichtlich nicht gefragt.“ [spur+2]
# karawane.3b a=3 if=w2 wo=d
@ziel Beschütze, wen niemand sehen soll.
Im letzten Wagen sitzt ein Kind mit kurz geschorenen Haaren und liest. „Du hast nicht angeklopft“, sagt es, ohne aufzusehen. An seinem Hals hängt ein Siegel, das du von Münzen kennst.

{H} steht hinter dir, das Messer in der Hand, und die Spitze zeigt nach unten. „Ich sollte es umbringen“, sagt {H.er}. „Dafür bin ich in {O} angeheuert worden. Neun Tage fahre ich schon mit. Es hat mir Lesen beigebracht.“
> {H} das Messer abnehmen
: {H.Er} lässt es sich abnehmen, als hätte {H.er} seit neun Tagen darauf gewartet. [H+2 i+dolch f:h]
~H {H.ihm} das Messer abgenommen hast, bevor es zu spät war
> Das Kind fragen, was es möchte
: Es legt den Finger zwischen die Seiten. „Dass alle aufhören, wegen mir zu sterben“, sagt es. „Und einen Hund.“ [gnade+1 f:hund]
> Dich zwischen beide stellen und schweigen
: Die Stille dauert so lange, dass das Kind umblättert. Dann steckt {H} das Messer weg. [mut+1 H+1 f:h]
# karawane.4a a=4 if=w1 wo=d img=G
{G} kommt am Mittag, diesmal ohne zu reden. Dreißig Reiter, Netze, Haken. „Der Fürst zahlt achthundert“, ruft {G}. „Mir zahlt jemand zweitausend, damit der Fürst es nicht bekommt. Und ich habe nicht vor, zimperlich zu sein.“

Die Fuhrleute greifen nach Peitschen und Bratpfannen. {B} wirft sich gegen das Blei.
> Den Käfig öffnen
: Der Riegel fällt. Für einen Augenblick steht {B} neben dir, frei, und könnte gehen. Es bleibt. {G} flucht. [k:G f:los gnade+1 mut+1]
> Den Wagen verteidigen
: „Für achthundert Silber?“, ruft {G}. „Für die da“, sagst du und zeigst auf die Kinder. [k:G! mut+1 A+1]
> <wasser> {W} das trockene Flussbett füllen lassen
: Erst ein Rinnsal, dann ein Brüllen. Die Reiter auf der einen Seite, ihr auf der anderen. Nur {G} hat es herübergeschafft. [k:G b+1 uhr-1]
> Dich unter dem Wagen verstecken
: Du siehst nur Hufe. Du hörst {W} rufen, nach dir, zweimal. Als du hervorkriechst, liegt es im Staub. [bad gefahr mut-1]
# karawane.4b a=4 if=w2 wo=d img=G
{H} war nicht der einzige Mörder in dieser Karawane. Nur der langsamste. {G} hat zehn Tage lang den Koch gespielt, und es war sogar gutes Essen. Jetzt steht {G.er} auf dem letzten Wagen, {G.mon} vor sich, und das Kind klappt endlich das Buch zu.

„Nichts gegen dich“, sagt {G} zu ihm. „Du hast als Einziges immer Danke gesagt.“
> {G} vom Wagen reißen
: Ihr fallt beide in den Sand. {G.mon} landet auf den Füßen. [k:G! mut+1]
> <geist> {W} {G} zeigen lassen, was das Kind einmal wird
: {G.Er} steht da und sieht etwas, das nur {G.er} sieht. Es dauert drei Atemzüge. Dann steigt {G} vom Wagen und geht in die Wüste, ohne Wasser. [f:ruhe b+1 G+1]
> Das Kind reden lassen
: „Wie viel?“, fragt es. {G} nennt die Summe. „Ich zahle das Doppelte, wenn ich groß bin. Schriftlich.“ {G} fängt an zu lachen und kann nicht mehr aufhören. [f:ruhe gnade+1 G+1 list+1]
> {W} mitsamt dem Wagen losrennen lassen
: Der Wagen kippt in der ersten Kurve. Das Kind fällt weich. Es fällt auf {W}. [bad gefahr k:G!]
# karawane.5a a=5 if=w1 wo=o
Die Mauern von {O}. Der Käufer wartet im Schatten des Tores, ein höflicher Mann mit einer schweren Kiste. {A} steht zwischen der Kiste und dem Wagen. Die Fuhrleute stehen hinter {A.ihm}. Keiner sagt etwas, aber die Kinder zählen laut die Türme.

„Du hast uns hergebracht“, sagt {A} zu dir. „Ich tue, was du sagst. Bitte sag etwas.“
> „Lass es frei. Wir finden etwas anderes.“
: {A} öffnet den Riegel selbst. {B} geht an der Kiste vorbei, als wäre sie Luft. Am Abend kommt es zurück und legt {A} etwas vor die Füße: einen Klumpen Gold, groß wie eine Faust. [f:g gnade+2 A+2 F:dank:A f:bandel]
~A am Tor von {O} die Freiheit vorgeschlagen hast
> „Nimm das Geld, und heute Nacht holen wir es zurück.“
: Es ist ein schlechter Plan, und er gelingt trotzdem. Um Mitternacht rennt ihr alle in verschiedene Richtungen, lachend. [f:g list+2 s+8 A+1 F:rache]
> „Verkauf es.“
: Die Kiste wechselt den Besitzer, der Wagen auch. Die Kinder bekommen heute Fleisch. {B} sieht nur dich an, bis das Tor zufällt. [f:h s+10 gnade-2 A-1]
# karawane.5b a=5 if=w2 wo=o
Vor {O} trennt sich der Weg. Links wartet eine Abordnung in Samt, mit einer kleinen Krone auf einem Kissen. Rechts geht es zu einem Hof, auf dem {H.sein}e Schwester lebt, mit Hühnern und, wie {H} beiläufig erwähnt hat, einem Hund.

Das Kind sieht dich an. „Du musst es sagen“, erklärt es. „Wenn ich es sage, ist es ein Befehl.“
> Nach rechts zeigen
: Sie warten in Samt bis zum Abend. Auf dem Hof bekommt der Hund einen neuen Namen und das Kind zum ersten Mal schmutzige Knie. [f:g gnade+2 H+2 F:dank:H F:geheim]
~H nach rechts gezeigt hast
> Nach links zeigen
: Das Kind nickt, streicht sich den Kragen glatt und ist mit einem Schlag sehr alt. „Dann werde ich gut darin“, sagt es. Du glaubst es ihm. [f:g mut+1 i+wappen wf:kindkoenig]
> „Das ist nicht meine Entscheidung.“
: „Doch“, sagt das Kind. „War es.“ Es geht allein nach links. Es dreht sich nicht um, und es sagt zum ersten Mal nicht Danke. [f:h list+1 H-2 s+6]
# karawane.6a a=6 if=f:g wo=o
Die Karawane löst sich auf, wie Karawanen es tun, ohne einen bestimmten Augenblick. Einer nach dem anderen heben sie die Hand und biegen in eine Gasse. Am Ende stehst du allein neben dem dreizehnten Wagen. Die Plane flattert. Er ist leer und riecht nach Sommer.

Jemand hat dir den Hut hingelegt.
> Ihn aufsetzen
: Er passt noch immer. Im Hutband steckt ein Zettel, auf dem vierzig Leute unterschrieben haben, die meisten mit einem Kreuz. [mut+1 i+kompass]
> Im leeren Wagen übernachten
: Du schläfst wie ein Stein. {W} träumt und läuft dabei, und einmal bellt es im Schlaf vor Glück. [hh b+1]
> <f:bandel,platz> Dich zu {B} setzen, das auf dem Dach des Wagens liegt
: Es hätte die ganze Welt haben können und hat sich für einen Karren entschieden. Und für dich, wie es scheint. [B+]
# karawane.6b a=6 if=!f:g wo=o
Sie zahlen dich aus, und es ist mehr als vereinbart. Das ist nie ein gutes Zeichen. {A} sieht an dir vorbei, während {A.er} die Münzen zählt, und einmal verzählt {A.er} sich und fängt von vorn an, nur um nicht reden zu müssen.

Der dreizehnte Wagen steht leer am Tor. Jemand spült ihn aus.
> Das Geld nehmen
: Es ist schwer und kalt und reicht für lange Zeit. [s+7]
> Das Geld an die Fuhrleute verteilen
: Sie nehmen es, ohne dich anzusehen. Das jüngste Kind schenkt dir dafür seinen schönsten Stein. [gnade+2 i+kristall]
> Die Spur des anderen Wagens aufnehmen, wenigstens bis zum Fluss
: Am Fluss hört sie auf. Am anderen Ufer brennt ein einziges Licht und geht aus, während du hinsiehst. [F:geheim mut+1]

// ===== TRAUM =====
# traum.1a a=1 wo=o
@ziel Genieß den guten Tag. Etwas anderes ist nicht zu tun.
Es ist der schönste Morgen deines Lebens. In {O} riecht es nach frischem Brot, und alle grüßen dich mit Namen. {A.titel} hält dir einen Platz in der Sonne frei. „Da bist du ja“, sagt {A.er}. „Wir haben schon ohne dich angefangen zu lachen.“

{W} liegt vor der Tür eines kleinen Hauses. Auf dem Schild neben der Tür steht dein Name.
> Dich in die Sonne setzen
: Es ist genau richtig warm. Es ist den ganzen Tag genau richtig warm. Erst am Abend fällt dir auf, dass die Sonne nicht gewandert ist. [spur+1 A+1 hh]
> Das Haus ansehen
: Jedes Zimmer ist so, wie du es dir immer gewünscht hast. Auch das, von dem du nie jemandem erzählt hast. [spur+1 uhr+1]
> Fragen, wie du hierhergekommen bist
: „Zu Fuß?“, sagt {A} und lacht. Alle lachen. Es klingt sehr schön und dauert etwas zu lange. [spur+2]
# traum.1b a=1 wo=o
@ziel Finde heraus, warum hier niemand traurig ist.
Alle, die aus {O} kommen, lächeln. Jetzt bist du hier und verstehst, warum. Auf dem Platz tanzt eine alte Frau mit ihrem Mann. Du erkennst sie wieder. Du warst auf seiner Beerdigung.

„Schön, dass du kommen konntest“, sagt {A.titel} und legt dir eine Hand auf den Arm. „Für dich ist auch jemand da.“ {A.Er} zeigt auf eine Bank. Dort sitzt jemand mit dem Rücken zu dir, und du kennst diesen Rücken.
> Hingehen
: Ihr redet, bis die Lichter ausgehen. Es ist alles so, wie es hätte sein sollen. {W} hält Abstand und knurrt ganz leise. [f:bank gnade+1 uhr+1]
> Stehen bleiben
: Der Mensch auf der Bank dreht sich nicht um. Er wartet. Du hast das Gefühl, dass er das sehr lange kann. [spur+1 mut+1]
> {W} ansehen
: Alle Leute hier haben zwei Schatten. {W} hat einen. Du siehst auf den Boden, dann schnell wieder hoch. [spur+2 b+1]
# traum.2a a=2 wo=o
In der Bäckerei gibt es dein Lieblingsgebäck. Du beißt hinein. Es schmeckt nach nichts. Du beißt noch einmal hinein und denkst fest daran, wie es schmecken müsste. Jetzt schmeckt es genau so.

Der Bäcker hat sich nicht bewegt, seit du aufgehört hast, ihn anzusehen.
> An Salz denken und wieder abbeißen
: Salz. An Erde. Erde. An deine Mutter. Du legst das Gebäck hin und wischst dir die Augen. [spur+2]
> Hinter die Theke sehen
: Dahinter ist nichts. Kein Raum, keine Wand. Nur ein leises, gleichmäßiges Atmen. [spur+2 mut+1]
> Es ihm sagen
: „Oh“, macht der Bäcker freundlich, und für einen Moment hat er kein Gesicht. „Soll ich es noch einmal versuchen?“ [spur+1 gnade+1 uhr+1]
# traum.2b a=2 wo=o
Ein Mann sitzt am Rand des Platzes und ist als Einziger hier schmutzig. Er hat sich Striche in den Arm geritzt, lange Reihen davon. „Schau mich nicht an“, murmelt er. „Wenn du zu lange hinsiehst, macht es mich nett.“

Er schiebt dir unter dem Tisch einen Zettel hin. „Lies ihn jeden Morgen“, sagt er. „Du wirst glauben, jemand anderes hätte ihn geschrieben.“
> Den Zettel lesen
: „Wach auf. Dir ist kalt. {W} liegt auf dir.“ Es ist deine Handschrift. [spur+3]
> Fragen, seit wann er hier ist
: „Es ist immer noch der erste Tag“, sagt er. Du zählst die Striche und hörst bei vierhundert auf. [spur+2 gnade+1]
> Ihm die Hand geben
: Seine ist eiskalt. Es ist das Echteste, was du heute gefühlt hast. Morgen sitzt er lachend in der Sonne und kennt dich nicht mehr. [gnade+1 spur+1 uhr+1]
# traum.2c a=2 wo=o
{V.titel} hat hier Geburtstag, schon wieder. Auf dem Kuchen brennen Kerzen, die nicht kleiner werden. „Ich weiß es“, flüstert {V.er} dir beim Anschneiden zu. „Dass es nicht echt ist. Ich habe es vom ersten Tag an gewusst.“

{V.Er} lächelt in die Runde und spricht dabei durch die Zähne. „Da draußen habe ich niemanden. Hier backen sie mir einen Kuchen. Bitte mach es nicht kaputt.“
> Es versprechen
: {V} drückt deine Hand. Das Stück Kuchen, das du bekommst, ist das größte. [V+2 f:versprochen gnade+1]
~V {V.ihm} den Geburtstag gelassen hast
> „Draußen hättest du mich.“
: Das Messer bleibt im Kuchen stecken. Eine der Kerzen geht aus, zum ersten Mal. {V} starrt sie an. [V+1 spur+2 mut+1]
> Die Kerzen auspusten
: Alle auf einmal. Für die Dauer eines Lidschlags ist es stockdunkel, und du hörst hundert Menschen im Schlaf atmen. [spur+3 V-1]
# traum.2d a=2 wo=o
Hinter dem letzten Haus hört {O} auf. Nicht mit einer Mauer. Es hört einfach auf, wie ein Bild am Rand. Du streckst die Hand aus, und sie wird kalt und nass. Schnee. Irgendwo dahinter schneit es auf dich.

„Komm vom Rand weg“, sagt {A} freundlich hinter dir. {A.Er} hat nicht nötig gehabt zu laufen.
> Den Arm bis zur Schulter hineinstecken
: Etwas Raues, Warmes leckt über deine Finger. {W}. {W} ist da draußen. Aber {W} steht doch neben dir. [spur+3 b+1]
> Zurückgehen
: {A} hakt sich bei dir unter. Die Sonne ist genau richtig warm. Du hältst die nasse Hand hinter deinem Rücken. [spur+1 list+1 uhr+1]
> {A} fragen, was mit denen passiert, die gehen
: „Es ist noch nie jemand gegangen“, sagt {A}. {A.Er} klingt dabei nicht drohend. Eher traurig für sie. [spur+2]
# traum.3a a=3 if=w1 wo=o img=B
@ziel Weck {B}, oder überrede es, euch gehen zu lassen.
Unter dem Brunnen von {O} führt eine Treppe nach oben. Das sollte nicht gehen. Am Ende liegt ein Raum ohne Wände, und darin, zusammengerollt wie eine Katze, {B}. {B.zeichen} Hinter seinen Lidern bewegt sich die ganze Stadt.

{A} steht daneben, ohne Lächeln jetzt. „Es hat euch im Schnee gefunden“, sagt {A.er}. „Halb erfroren. Alle. Es dachte, wenigstens sollt ihr es schön haben.“
> „Und wer bist du?“
: „Ich bin das, was es sich unter Freundlichkeit vorstellt“, sagt {A}. „Habe ich es gut gemacht?“ [spur+1 gnade+1 A+1]
> Fragen, wie viele noch zu retten sind
: „Wenn ihr jetzt geht?“ {A} zählt etwas, das du nicht siehst. „Die meisten. Morgen weniger.“ [spur+2 uhr+1]
> Dich neben {B} setzen
: Es kuschelt sich im Schlaf an dich. Einen Augenblick lang siehst du dich mit seinen Augen: klein, kalt und sehr tapfer. [gnade+1 f:b]
# traum.3b a=3 if=w2 wo=o
@ziel Finde heraus, wessen Traum das ist.
Du hast dich selbst gefunden. Du sitzt in dem kleinen Haus mit deinem Namen am Fenster, etwas älter, etwas ruhiger, und trinkst Tee. „Setz dich“, sagt das andere Du. „Ich habe das alles hier gemacht. Du, meine ich. Wir.“

Auf dem Tisch liegt ein leeres Fläschchen. „Erinnerst du dich? Du hast darum gebeten. Du warst so müde, und jemand hat dir etwas dafür gegeben.“
> „Was wollte ich vergessen?“
: Das andere Du schiebt dir die Tasse hin. „Wenn ich es dir sage, hast du umsonst bezahlt“, sagt es. Dann sagt es dir doch. Du bleibst eine ganze Weile sitzen. [spur+3]
> „Wo ist {W}?“
: Das andere Du sieht aus dem Fenster, in den Schnee. „Das ist das Einzige, was ich nicht hinbekommen habe“, sagt es. „Es wollte einfach nicht hereinkommen. Es liegt auf uns.“ [b+2 spur+2]
> Dem anderen Du den Tee aus der Hand schlagen
: Die Tasse zerspringt, bevor sie den Boden erreicht. „Ja“, sagt es. „So waren wir früher.“ [mut+2 spur+1]
# traum.4a a=4 if=w1 wo=o
Sie haben sich alle versammelt. Hundert lächelnde Menschen zwischen dir und der Treppe. „Bleib“, sagen sie im Chor, ganz freundlich, und nehmen sich an den Händen. Der Himmel hat denselben Farbton wie die Lider von {B}.

Sie tun dir nichts. Sie stehen nur da, warm und viele, und deine Beine werden schwer.
> Die Namen der Schlafenden rufen, so laut du kannst
: Bei jedem Namen verschwindet ein Lächeln und ein Mensch reißt die Augen auf. Dann stellt sich dir der Traum selbst in den Weg. [k:B! mut+1 f:namen]
> {W} rufen. Das echte
: Es bellt, brüllt, schreit, irgendwo über dem Himmel. Ein Riss läuft durch das Blau, und eine vertraute Schnauze schiebt sich hindurch. [f:ruhe b+2 mut+1]
> <klang> {W} ein Lied anstimmen lassen, das wehtut
: Es ist kein schönes Lied. Es ist ein wahres. Einer nach dem anderen lassen sie die Hände los und fangen an zu weinen. [f:ruhe b+1 gnade+1]
> Dich für einen Moment hinsetzen
: Nur bis die Beine nicht mehr so schwer sind. Draußen im Schnee hört jemand auf, dein Gesicht zu lecken. [bad gefahr uhr+2]
# traum.4b a=4 if=w2 wo=o
„Du kannst gehen“, sagt das andere Du. „Aber dann nimmst du alles wieder mit. Jeden einzelnen Tag.“ Es öffnet eine Tür, und dahinter stehen sie, alle Dinge, die du vergessen wolltest. Vorne steht {G}. Vor {G.ihm} {G.mon}.

„Kennst du mich noch?“, fragt {G}. Du kennst {G.ihn} noch.
> Dich ihnen stellen
: „Gut“, sagt das andere Du leise. „Darauf habe ich gewartet.“ [k:G! mut+2]
> Sie einen nach dem anderen hereinbitten
: Es sind viele. Du bietest jedem einen Stuhl an. Als der letzte sitzt, ist das Haus voll, und du kannst zum ersten Mal darin atmen. [f:ruhe gnade+2]
> <heil> {W} den Vortritt lassen
: {W} geht zu dem, was am schlimmsten aussieht, und legt sich ihm auf die Füße. Es wird kleiner. Es war einmal ein Kind. [f:ruhe b+1 gnade+1]
> Die Tür wieder zuschlagen
: Sie schließt nicht mehr. Hinter dir im Schnee wird der Atem, der dich gewärmt hat, flacher. [bad gefahr]
# traum.5a a=5 if=w1 wo=o
{B} blinzelt. Es ist ein Blick wie von jemandem, der etwas Schönes gebastelt hat und nun sieht, dass es nicht passt. Um euch herum löst sich {O} auf, Dach für Dach, wie Zucker im Tee.

Die Leute stehen noch auf dem Platz, halb wach. Einige sehen dich an wie eine Rettung. Einige nicht. Die alte Frau hält ihren Mann fest.
> Alle wecken, auch die, die nicht wollen
: Der Schrei der alten Frau geht dir nach. Aber im Schnee schlagen achtundneunzig Menschen die Augen auf, und ihre auch. [f:g mut+1 V-1 F:geheim]
> Nur wecken, wer geweckt werden will
: Sechsundachtzig gehen durch den Schnee nach Hause. Zwölf bleiben und lächeln. Du deckst sie zu, so gut du kannst. [f:g gnade+2 V+1 f:bandel]
~V {V.ihn} selbst hast wählen lassen
> {B} bitten, es noch einmal zu versuchen, nur für dich
: Die Sonne geht auf. Es ist genau richtig warm. Als du irgendwann doch erwachst, fehlen dir ein Winter und zwei Fingerspitzen Gefühl. [f:h hh uhr+1 gnade-1]
# traum.5b a=5 if=w2 wo=o
Der Tee ist kalt. Das andere Du sieht müde aus, müder als du. „Eine Sache noch“, sagt es. „Einer von uns bleibt hier. So funktioniert das. Einer wacht auf, und einer passt auf das auf, was wehtut.“

Es dreht die leere Flasche zwischen den Fingern. „Ich kann das. Ich habe es ja die ganze Zeit gemacht.“
> „Nein. Wir gehen beide.“
: Es lacht, überrascht. Dann steht es auf. Ihr passt nur zu zweit durch die Tür, wenn ihr euch sehr festhaltet. [f:g gnade+2 mut+1 alle+1]
> Dich bedanken und gehen
: „Komm manchmal vorbei“, sagt es. „Im Schlaf. Aber bring das nächste Mal Kuchen mit.“ Du wachst mit einem nassen Gesicht auf. [f:g gnade+1 F:geheim]
> Dich hinsetzen und es gehen lassen
: Jemand wacht im Schnee auf, streckt sich und nimmt {W} mit. Es hat dein Gesicht. Es braucht lange, bis {W} ihm wieder traut. [f:h list+1 b-2 wf:tausch]
# traum.6a a=6 if=f:g wo=d
Schnee. Echter, grauer, elender Schnee. Deine Finger tun weh, dein Rücken tut weh, und {W} liegt schwer auf deiner Brust und leckt dir so energisch über das Gesicht, dass du lachen musst. Es riecht furchtbar. Es ist das Beste, was du je gerochen hast.

Um dich herum setzen sich Menschen auf. Jemand flucht. Jemand teilt sein Brot.
> Von dem Brot abbeißen
: Es ist hart und schmeckt nach Brot. Einfach nach Brot. Du kaust sehr langsam. [h alle+1 A+1]
> {W} festhalten und nichts sagen
: Es hat drei Tage nichts gefressen, um dich warm zu halten. Du wirst ihm das nie zurückzahlen können. Es weiß nicht einmal, dass es etwas gibt, das man zurückzahlen könnte. [b+2 gnade+1]
~W hat dich drei Tage lang im Schnee gewärmt
> <platz> Dich zu {B} umdrehen, das verlegen im Schnee sitzt
: „Es war gut gemeint“, sagst du. Es rückt näher. Im Wachen ist es viel kleiner. [B+ gnade+1]
# traum.6b a=6 if=!f:g wo=d
Du bist wach. Du hast es geprüft: Der Schnee ist kalt, das Brot ist hart, die Leute sind unfreundlich. Und doch bleibst du an jeder Bäckerei stehen und beißt in etwas hinein, nur um sicher zu sein.

{W} geht neben dir. Manchmal zählst du seinen Schatten.
> Dich in den Arm kneifen
: Es tut weh. Das beweist nichts, denkst du dann, und gehst weiter. [mut+1]
> {W} fragen, ob das hier echt ist
: {W} beißt dich in die Hand, nicht fest. Du nimmst es als Ja. [b+1]
> Den Zettel in deiner Tasche lesen
: „Wach auf“, steht darauf. Du drehst ihn um. Auf der Rückseite steht: „Oder nicht.“ [F:geheim list+1 i+spiegel]

// ===== PAKT =====
# pakt.1a a=1 wo=o img=B
@ziel Finde heraus, wer in deinem Namen unterschrieben hat.
Es wartet auf den Stufen vor dem Wirtshaus, mit der Geduld von jemandem, der nie zu spät kommt. {B}. {B.zeichen} Zwischen seinen Pfoten liegt ein Vertrag. Drei Absätze, ein Siegel, und unten steht deine Unterschrift. Sie ist echt. Sie ist elf Jahre alt.

„Drei Nächte“, übersetzt {A.titel}, ohne von der Übersetzung begeistert zu sein. „Dann holt es sich, was darin steht.“
> Lesen, was du versprochen hast
: Da steht: „Was mir am nächsten geht.“ Du siehst zu {W}. {W} sieht dich an und wedelt. [spur+2]
> Bestreiten, dass das deine Schrift ist
: {B} legt eine Pfote auf das Papier, und die Tinte leuchtet auf. Deine Hand kribbelt. {A} hebt nur die Augenbrauen. [spur+1 mut+1]
> Fragen, was du dafür bekommen hast
: „Dich“, sagt {A}. „Hier steht, du warst tot. Ungefähr eine Stunde lang.“ [spur+2 uhr+1]
# pakt.1b a=1 wo=o
@ziel Hilf {A}, oder rette dich selbst.
{A.titel} hat drei Türen mit Eisen verstärkt und trinkt nur noch Wasser, das {A.er} selbst geschöpft hat. „Du schuldest mir noch etwas“, sagt {A.er} statt einer Begrüßung. „Erinnerst du dich an die Winternacht am Pass? Ich habe dir mein Pferd gegeben.“

{A.Er} schiebt einen Vertrag über den Tisch. {B} steht darauf, in alter Schrift, und darunter ein Termin. „Ich will, dass du an meiner Stelle hingehst.“
> „Was hast du ihm versprochen?“
: „Mein Lachen“, sagt {A}. „Ich dachte, das sei ein Witz.“ {A.Er} lächelt nicht. {A.Er} kann es anscheinend schon nicht mehr. [spur+2 A+1]
> Zusagen, wegen des Pferdes
: Es war ein gutes Pferd. {A} greift nach deiner Hand und will sie gar nicht mehr loslassen. [A+2 gnade+1 f:zugesagt]
~A für {A.ihn} eingestanden bist, wegen eines Pferdes
> „Ich erinnere mich an kein Pferd.“
: {A} sieht zu Boden. „Einen Versuch war es wert“, sagt {A.er}. Es gab nie ein Pferd. Es gab nur Angst. [spur+1 list+1 A-1]
# pakt.2a a=2 wo=o
Erste Nacht. {W} schläft nicht. Auf dem Fensterbrett sitzt {B} und sieht euch zu, mit dem Vertrag im Maul. Es tut nichts. Es lernt nur, wie ihr miteinander umgeht. Man sagt, es {B.tut}, aber niemand hat dir gesagt, wie einsam es dabei aussieht.

Als du aufstehst, um das Fenster zu schließen, legt es fragend den Kopf schief.
> Das Fenster offen lassen
: Gegen Morgen liegt es am Fußende. Der Vertrag liegt daneben und ist ein bisschen zerkaut. [gnade+1 f:b spur+1]
> Mit ihm verhandeln
: Du zählst auf, was du hast. Es hört sich alles an. Bei „Silber“ gähnt es. [list+1 spur+1]
> Das Fenster schließen und einen Stuhl davorstellen
: Am Morgen sitzt es auf dem Stuhl. Drinnen. [mut+1 uhr+1]
# pakt.2b a=2 wo=o
{V.titel} ist Fachmann für Verträge, die man besser nicht unterschrieben hätte. An {V.sein}er Wand hängen hunderte. „Es gibt immer eine Lücke“, sagt {V.er} und fährt mit der Lupe über deinen. „Hier zum Beispiel. Hier steht nicht, wann etwas dir nahe sein muss.“

{V.Er} legt die Lupe weg. „Du könntest dafür sorgen, dass dir bis übermorgen nichts mehr nahesteht.“
> Fragen, wie andere es gelöst haben
: {V} zeigt auf eine Reihe von Bildern. Es sind alles Menschen, die allein am Tisch sitzen. „Sie leben“, sagt {V.er}. „Technisch gesehen.“ [spur+1 gnade+1]
> Eine andere Lücke verlangen
: „Du könntest etwas Falsches lieben“, überlegt {V}. „Einen Stein. Es müsste nur sehr überzeugend sein.“ [spur+1 list+1 f:stein]
> <s6> {V} für den Originalvertrag bezahlen
: Hinter dem Rahmen klemmt die erste Fassung. Der letzte Satz fehlt in deiner: „Oder es bleibt freiwillig.“ [s-6 spur+3]
# pakt.2c a=2 wo=d
An der Kreuzung, an der alles unterschrieben wurde, wächst nichts. Im Staub sitzt {G} und ritzt Kreise. „Meine Frist ist heute um“, sagt {G.er}. „Ich habe gelesen, man kann seine Schuld weitergeben. An jemanden, der stärker ist.“ {G.mon} steht auf.

„Es tut mir wirklich leid“, sagt {G}. Das Schlimme ist, dass es stimmt.
> Dich verteidigen
: „Danke“, sagt {G} seltsamerweise. Es ist die Stimme von jemandem, der lieber verliert, als aufzugeben. [k:G mut+1]
> {G} fragen, was {G.er} versprochen hat
: „Den Namen meiner Tochter“, sagt {G}. „Ich habe ihn schon fast vergessen. Sie ist sechs.“ Ihr schreibt ihn auf, dreißigmal, auf alles, was ihr habt. [gnade+2 G+2 spur+1]
~G den Namen {G.sein}er Tochter aufgeschrieben hast
> Einfach weitergehen
: Hinter dir ruft {G} etwas. Dann ruft {G.er} nichts mehr. Als du dich umdrehst, ist da nur noch der Kreis. [list+1 gnade-1 uhr+1]
# pakt.2d a=2 wo=o
Zweite Nacht. In der Kirche von {O} brennt für jeden Vertrag eine Kerze. Deine ist die kleinste. Eine Frau mit rußigen Händen wechselt die Dochte. „Es ist nicht böse“, sagt sie, ohne dass du gefragt hast. „Es versteht nur nicht, warum wir ihm immer wieder Dinge versprechen, die wir nicht hergeben wollen.“

Sie hält dir ein Streichholz hin. „Die da hat vor elf Jahren deine Mutter angezündet.“
> „Meine Mutter?“
: „Sie hat geweint“, sagt die Frau. „Und dann hat sie deine Hand genommen und dir beim Unterschreiben geholfen. Du warst ganz kalt.“ [spur+3 gnade+1]
> Eine zweite Kerze danebenstellen
: Ihre Flammen neigen sich zueinander, bis es eine ist. Die Frau nickt, als hättest du etwas Schlaues getan. [gnade+1 uhr-1 b+1]
> Deine Kerze auspusten
: Dein Herz setzt aus, einen Schlag lang. Dann zündet die Frau sie hastig wieder an. „Mach das nie wieder“, sagt sie. [spur+1 mut+1 uhr+1]
# pakt.3a a=3 if=w1 wo=o
@ziel Bezahle, was du schuldest, ohne {W} zu verlieren.
Jetzt weißt du es wieder. Der Fluss, das Eis, das Loch im Eis. Deine Mutter am Ufer. Und {B}, das kam, als niemand sonst kam. Es hat dich herausgezogen und nichts verlangt. Den Vertrag hat deine Mutter geschrieben, aus Dankbarkeit. Weil sie dachte, umsonst sei nichts.

„Was mir am nächsten geht“, hat sie für dich geschrieben. Sie meinte sich selbst. Sie ist im Jahr darauf gestorben.
> „Dann ist es längst bezahlt.“
: Du sagst es laut, in die leere Kirche. Von irgendwo oben kommt ein Laut wie ein Schluchzen. Es hat sie also gemocht. [spur+1 f:bezahlt]
> Fragen, warum es erst jetzt kommt
: {A} liest noch einmal. „Hier steht nicht ‚holen‘“, sagt {A.er} langsam. „Hier steht ‚besuchen‘. Mein Gott, ich habe es falsch übersetzt.“ [spur+2 A-1 f:besuch]
> Dich hinsetzen, weil deine Beine nachgeben
: {W} schiebt sich unter deinen Arm. Es weiß nichts von Verträgen. Es weiß nur, wie schwer du gerade bist. [b+1 gnade+1]
# pakt.3b a=3 if=w2 wo=o
@ziel Entscheide, wer für {A} bezahlt.
Im Kamin von {A.sein}em Zimmer findest du die anderen. Sieben Verträge, halb verbrannt, alle mit {A.sein}em Namen und alle mit einem zweiten darunter. Sieben Menschen, die für {A.ihn} hingegangen sind. „Der Letzte war mein Bruder“, sagt {A} in der Tür.

„Ich lebe seit hundertvierzig Jahren“, sagt {A.er}. „Jedes Mal, wenn es Zeit wird, finde ich jemanden, der mir etwas schuldet. Oder es glaubt.“
> „Bist du nicht müde?“
: {A} macht den Mund auf, um zu lügen, und setzt sich dann. „So müde“, sagt {A.er}. „Du hast keine Ahnung.“ [gnade+1 A+1 spur+1]
~A gefragt hast, ob {A.er} nicht müde ist
> Die sieben Namen laut vorlesen
: Bei jedem zuckt {A} zusammen. Beim siebten hält {A.er} sich die Ohren zu, wie ein Kind. [mut+1 A-1 spur+1]
> Fragen, wie man so einen Vertrag schreibt
: {A} mustert dich und beginnt tatsächlich, es dir zu erklären. Du schämst dich dafür, wie gut du zuhörst. [list+2 gnade-1 f:lehre]
# pakt.4a a=4 if=w1 wo=d img=B
Dritte Nacht, die Kreuzung. {B} kommt mit dem Vertrag. Aber noch jemand ist gekommen: {G}, mit {G.mon} und einem Sack voller Eisen. „Einmal so ein Ding fangen“, sagt {G}, „und man kann jeden Vertrag der Welt schreiben.“

{B} weicht nicht zurück. Es sieht nur dich an, als wäre die Frage, was du jetzt tust, die einzige, die es je hatte.
> Dich vor {B} stellen
: „Es will dich holen, du Narr!“, ruft {G}. „Vielleicht“, sagst du. {W} stellt sich neben dich. [k:G! mut+1 gnade+1 f:vor]
> <list> {W} den Sack mit dem Eisen stehlen lassen
: {G} greift hinein und hat plötzlich nur noch Kiesel in der Hand. {B} macht ein Geräusch, das ein Lachen sein könnte. [f:ruhe b+1 list+1 f:vor]
> {G} und {B} einander überlassen
: Es geht schnell und ist nicht schön. {B} gewinnt. Danach sieht es dich an, und etwas in dem Blick ist erloschen. [gnade-2 list+1 f:kalt]
> Den Vertrag an dich reißen und zerreißen
: Das Papier schreit. Der Riss läuft nicht durch den Vertrag, sondern durch {W}. [bad gefahr k:B!]
# pakt.4b a=4 if=w2 wo=d img=B
Dritte Nacht, die Kreuzung. {B} wartet. {A} steht neben dir, in {A.sein}em besten Mantel, und zittert. „Du hast mein Wort“, sagt {A} zu dem Wesen, „und das ist mein Ersatz.“ Dann gibt {A.er} dir einen Stoß in den Rücken.

Du stolperst in den Kreis. Die Luft schmeckt nach Metall. {B} sieht von dir zu {A} und wieder zurück, verwirrt, zum achten Mal.
> {A} mit in den Kreis ziehen
: Du bekommst den schönen Mantel zu fassen. „Nein“, sagt {A}, „nein, nein, nein.“ Im Kreis altert {A.er} um zehn Jahre in einer Sekunde. [mut+1 A-2 f:beide]
> Kämpfen, bis es dich gehen lässt
: Es will gar nicht kämpfen. Aber ein Vertrag ist ein Vertrag, und dies ist das Einzige, was es gelernt hat. [k:B! mut+1]
> Es fragen, ob es das eigentlich will
: Niemand hat es je gefragt. Es setzt sich hin. Es denkt nach, so lange, bis der Mond weitergezogen ist und die Frist mit ihm. [f:ruhe gnade+2 f:vor]
> {W} an deiner Stelle anbieten
: Es ist nur ein Satz. Du willst ihn sofort zurücknehmen. {W} geht schon. [bad gefahr b-2]
# pakt.5a a=5 if=w1 wo=d
Der Vertrag liegt zwischen euch im Staub. {B} schiebt ihn mit der Nase zu dir. Dann schiebt es dir einen Stift hin. Es dauert eine Weile, bis du begreifst: Es will nichts holen. Es will wissen, ob ihr verlängert.

Elf Jahre lang hat es gewartet, ob jemand kommt. Und dann ist es selbst losgegangen.
> Einen neuen Vertrag schreiben, mit nur einem Satz
: „Wir besuchen uns.“ Du unterschreibst. Es unterschreibt auch, mit einer Pfote, sehr sorgfältig, und klebt danach überall Tinte hin. [f:g f:bandel gnade+2 alle+1]
> Den Vertrag verbrennen, gemeinsam
: Es sieht zu, wie das Papier sich krümmt. Dann sieht es zu, ob du bleibst, obwohl du nicht mehr musst. Du bleibst bis zum Morgen. [f:g gnade+1 mut+1 F:geheim]
> Sagen, dass du nichts mehr mit ihm zu tun haben willst
: Es nickt, nimmt den Vertrag und trägt ihn weg, ganz vorsichtig, als wäre er etwas wert. [f:h gnade-1 list+1]
# pakt.5b a=5 if=w2 wo=d
{A} kniet im Kreis, und die hundertvierzig Jahre stehen {A.ihm} plötzlich im Gesicht. „Bitte“, sagt {A.er}. Nicht zu {B}. Zu dir. „Du kannst den Kreis öffnen. Oder ihn schließen. Oder hineintreten, dann bin ich noch einmal frei. Nur noch einmal.“

{B} wartet. Es hat es noch nie eilig gehabt.
> {A} die Hand halten, bis es vorbei ist
: „Es tut gar nicht weh“, sagt {A} erstaunt. Und dann lacht {A.er}, ganz kurz, mit dem Lachen, das {A.er} vor hundertvierzig Jahren versprochen hat. [f:g tot:A gnade+2 F:geheim]
> {B} überreden, {A} ein einziges, gewöhnliches Leben zu lassen
: {B} überlegt. Dann nimmt es nur den Rest, den gestohlenen. {A} hat vielleicht noch zehn Jahre. {A.Er} weint darüber wie über ein Geschenk. [f:g A+3 F:dank:A list+1 f:bandel]
~A {A.ihm} zehn gewöhnliche Jahre geschenkt hast
> Deinen eigenen Namen in den Vertrag eintragen, statt {A.sein}em
: Hundertvierzig Jahre sind viel Zeit. Du unterschreibst. {W} sieht dich an, als würde es dich zum ersten Mal riechen. [f:h list+2 b-2 wf:ewig i+urkunde]
# pakt.6a a=6 if=f:g wo=o
In der Kirche von {O} brennt eine Kerze weniger. Die Frau mit den rußigen Händen hat dir die Dochtschere gegeben, damit du es selbst tun kannst. Es riecht nach Wachs und ein wenig nach Fluss.

„Und jetzt?“, fragt sie. „Du bist niemandem mehr etwas schuldig. Das macht den meisten Angst.“
> „Mir auch.“
: Sie lacht und schenkt dir den Kerzenstumpf. „Für den Fall, dass du mal wieder jemandem etwas versprechen willst.“ [gnade+1 i+laterne]
> <f:bandel,platz> Zur Tür sehen, wo jemand wartet
: {B} hat Tinte an den Pfoten und einen Ausdruck, als käme es zu einer Feier und wüsste nicht, ob es eingeladen ist. Ist es. [B+ alle+1]
> In die Sonne hinausgehen
: {W} rennt voraus, dreht sich um, rennt weiter. Alles, was dir am nächsten geht, ist gerade auf dem Weg zum Bäcker. [b+1 mut+1 h]
# pakt.6b a=6 if=!f:g wo=o
Es ist vorbei, und du bist noch da. In {O} gehen sie auf die andere Straßenseite, nicht aus Hass, nur aus Vorsicht. Wer mit so etwas zu tun hatte, dem fällt vielleicht etwas herunter, das man selbst aufhebt.

Auf dem Fensterbrett deines Zimmers liegt ein Stift. Nur ein Stift. Er schreibt noch.
> Ihn in den Fluss werfen
: Am nächsten Morgen liegt er wieder da, etwas feucht. [mut+1 F:schuld]
> Ihn einstecken
: Man weiß nie. Genau das hat {A} wahrscheinlich auch gedacht. [list+1 i+ring F:geheim]
> Einen Brief schreiben, an jemanden, dem du ihn schuldest
: Du brauchst drei Anfänge. Der Brief wird nie ankommen, aber er ist geschrieben. [gnade+1 s+2]
`);
})(typeof self !== 'undefined' ? self : globalThis);
