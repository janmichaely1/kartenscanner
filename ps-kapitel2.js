// Pokestory: Kapitelszenen, Teil 2 (Format siehe parse() in pokestory.js)
(function (root) {
  'use strict';
  (root.PS_ROH = root.PS_ROH || []).push(String.raw`
// ===== SEUCHE =====
# seuche.1a a=1 wo=o
@ziel Finde heraus, woher {X.name} kommt.
An jeder zweiten Tür hängt ein weißes Tuch, und du brauchst nicht lange zu fragen, was es bedeutet. „{X.name}, so heißt es bei uns“, erklärt dir {A.titel} durch das Tuch vor dem Mund. „{X.satz}“

Dann führt {A.er} dich durch einen Saal mit sechzig Betten, und dir fällt auf, dass an jedem ein Schild mit einem Namen hängt. Das sei nötig, sagt {A}, damit wenigstens die Gesunden sich noch daran erinnern, wer hier liegt.
> Du fragst, wer als Erstes krank geworden ist.
: „Das war die Brunnenwärterin“, sagt {A}, „und nach ihr kamen alle, die mit ihr zu Mittag gegessen hatten, und danach alle, die sie gepflegt haben.“ [spur+1]
> Du krempelst die Ärmel hoch und hilfst mit, bis es dunkel wird.
: Du wechselst Tücher und hältst Hände, und als du dich am Abend endlich hinsetzt, nennt {A} dich zum ersten Mal beim Namen. [A+2 gnade+1 uhr+1]
~A einen ganzen Tag an den Betten mitgeholfen hast
> Du bindest dir selbst ein Tuch um und hältst lieber Abstand.
: „Das ist klug von dir“, sagt {A}, und du überlegst noch eine ganze Weile, ob es wirklich als Lob gemeint war. [list+1]
# seuche.1b a=1 wo=o
@ziel Brich die Quarantäne, oder brich die Krankheit.
Die Bogenschützen auf der Mauer lassen dich zwar hinein, aber sie sagen dir dreimal, dass sie niemanden mehr herauslassen werden. Dahinter ist es so still, als hätte es frisch geschneit. {X.satz} So hat man es dir am Tor beschrieben, und der Name dafür ist {X.name}.

Auf der Straße sitzt ein Mann und bindet sich selbst ein weißes Tuch um das Handgelenk. „Das ist nur für den Fall, dass ich es später nicht mehr kann“, sagt er und lächelt, als müsste er sich dafür entschuldigen.
> Du setzt dich zu ihm und leistest ihm Gesellschaft.
: Er erzählt dir von seinem Boot, das er grün gestrichen hat, und als er am Abend die Farbe vergessen hat, bist du da und sagst sie ihm. [gnade+1 spur+1]
> Du fragst ihn, wo du die Heiler findest.
: Er zeigt auf ein Haus und erwähnt dabei, dass nebenan {V} wohnt und dass in der ganzen Gasse nur {V.er} gesund geblieben ist, was er für großes Glück hält. [spur+1 V-1]
> Du siehst dir der Reihe nach alle Brunnen der Stadt an.
: Vier davon sind klar, und auch der fünfte sieht sauber aus, nur liegen an seinem Rand so viele tote Fliegen nebeneinander, als hätte sie jemand dorthin gefegt. [spur+2 uhr+1]
# seuche.2a a=2 wo=o
Weil bei der Brunnenwärterin alles angefangen hat, siehst du dich in ihrem Haus um, und dort liegt noch ihr Tagebuch neben dem Bett. Am Dienstag schrieb sie, dass das Wasser süß schmeckt, und am Mittwoch, dass es nach Weinen schmeckt. Vom Donnerstag gibt es nur einen langen Strich, als wäre ihr beim Schreiben die Hand eingeschlafen.

An der Fußleiste unter dem Fenster bemerkst du außerdem {B.fund}, und das gehört ganz sicher nicht in eine Schlafkammer.
> Du folgst der Spur, wohin sie auch führt.
: Sie bringt dich in den Keller und dort durch ein Loch im Mauerwerk immer weiter hinunter, bis du merkst, dass unter dieser Stadt sehr viel mehr Platz ist, als es sein sollte. [spur+2]
> Du bringst das Tagebuch zu {A}.
: {A} liest die letzte Seite zweimal und schüttelt dann den Kopf, weil {A.er} einfach nicht versteht, wie Wasser nach Weinen schmecken kann. [A+1 spur+1]
> Du schöpfst einen Becher Wasser und kostest davon.
: Erst schmeckt es süß und dann salzig, und dann denkst du plötzlich an jemanden, an den du seit Jahren nicht gedacht hast, bis dir {W} den Becher aus der Hand stößt. [spur+2 b+1 uhr+1]
# seuche.2b a=2 wo=o
In der ganzen Stadt spricht man von dem Mittel, das {V.titel} verkauft, und tatsächlich wirkt es, wenn auch immer nur für drei Tage. Danach braucht man das nächste, und deshalb stehen die Leute vor {V.sein}em Haus bis um die zweite Straßenecke an und bezahlen mit ihren Möbeln, wenn das Silber aufgebraucht ist.

„Ich tue, was ich kann“, sagt {V}, während {V.er} einen Ehering auf die Waage legt, „aber die Zutaten sind leider sehr teuer.“
> <s4> Du kaufst eine Dosis, um herauszufinden, was darin ist.
: Du findest Honig und Mohn und noch etwas Drittes, auf das nur jemand kommen kann, der die Krankheit schon sehr gut kannte, bevor sie ausbrach. [s-4 spur+2]
> Du rufst die Leute auf, nicht länger dafür zu bezahlen.
: „Und was dann?“, fragt eine Frau mit einem kranken Kind auf dem Arm, und weil du darauf keine Antwort hast, lächelt {V} beinahe mitfühlend zu dir herüber. [V-1 mut+1 gnade-1]
> <list> Du lässt {W} heimlich die Vorratskammer erkunden.
: {W} kommt mit staubiger Nase zurück und bringt dir eine Rechnung, aus der hervorgeht, dass die Zutaten zwei Wochen vor dem ersten Kranken bestellt worden sind. [spur+2 b+1]
> Du stellst dich mit an und hörst dir an, was die Leute erzählen.
: Bis du an der Tür bist, kennst du neun Krankengeschichten, und keine davon beginnt vor dem Tag, an dem {V} den Laden eröffnet hat. [spur+1 gnade+1]
# seuche.2c a=2 wo=o
Mitten in der Nacht wirst du von Rufen geweckt, denn vor dem Krankenhaus steht eine Menschenmenge mit Fackeln. Es sind keine Räuber, sondern Nachbarn, und manche von ihnen weinen, während einer immer wieder sagt, dass es aufhören wird, wenn man die Kranken verbrennt.

{A} hat sich in den Eingang gestellt und hält ein Bettlaken vor sich wie einen Schild, denn hinter {A.ihm} schläft in sechzig Betten die halbe Stadt.
> Du stellst dich dazu und liest laut die Namen von den Betten vor.
: Beim elften Namen lässt der erste Mann seine Fackel sinken, denn es ist der Name seiner Tochter, und danach will auch von den anderen keiner mehr der Letzte sein, der noch eine hält. [gnade+2 A+1]
~A in der Nacht mit den Fackeln die Namen vorgelesen hast
> <wasser> Du lässt {W} alle Fackeln auf einmal löschen.
: Es braucht nur einen einzigen Schwall Wasser, und dann stehen dreißig nasse, frierende Leute im Dunkeln und wissen nicht mehr so genau, was sie eigentlich vorhatten. [b+1 A+1]
> Du schlägst dem Anführer die Fackel aus der Hand.
: Er schlägt zurück, und zwar hart, denn er hat nichts mehr zu verlieren, und am Ende muss {W} dazwischengehen, damit es nicht noch schlimmer wird. [mut+1 v+1]
# seuche.2d a=2 wo=d img=P
Auf dem Friedhof vor der Stadt wird in diesen Tagen viel gegraben, aber heute ist es kein Mensch, der dort arbeitet, sondern {P}. Du hast immer nur gehört, es {P.tut}, doch hier legt es ganz behutsam Kräuter auf jedes einzelne Grab.

Als du näher kommst, siehst du, dass die Gräber, an denen es schon gewesen ist, voller Blumen stehen, obwohl die Jahreszeit dafür längst vorbei ist.
> Du siehst dir die Kräuter genauer an.
: Du kennst sie nicht, aber {W} frisst eines davon, ohne dich zu fragen, und sieht danach so munter aus wie seit Tagen nicht mehr. [spur+1 h f:kraut]
> Du kniest dich hin und hilfst ihm bei der Arbeit.
: Ihr arbeitet Seite an Seite, bis es hell wird, und irgendwann schiebt es dir ganz selbstverständlich die Hälfte seines Vorrats hinüber. [gnade+1 f:kraut p~]
> Du wartest, bis es Nachschub holt, und folgst ihm dann.
: Es führt dich zu einer Quelle oberhalb der Stadt, und weil das Wasser dort vollkommen rein ist, muss das, was es verdirbt, irgendwo weiter unten sitzen. [spur+2]
# seuche.3a a=3 if=w1 wo=o img=B
@ziel Befreie {B} aus der Tiefe unter {O}.
Tief unter der Stadt findest du einen See und am Ufer einen Käfig aus altem Eisen, in dem {B} liegt und weint. Es weint so langsam und so gleichmäßig, als hätte es vor langer Zeit damit begonnen, und seine Tränen laufen durch das Gitter in genau das Wasser, aus dem ganz {O} trinkt.

An der Käfigtür hängt ein Schild mit der Aufschrift „Eigentum der Stadt“, und darunter hat jemand in kleinerer Schrift vermerkt, dass man es nicht füttern soll.
> Du setzt dich vor den Käfig und sprichst mit ihm.
: Es hört auf zu weinen, wahrscheinlich zum ersten Mal seit vielen Jahren, und oben in der Stadt schlagen im selben Moment elf Kranke die Augen auf. [gnade+1 spur+1 f:b]
> Du untersuchst das Schloss an der Käfigtür.
: Es ist älter als jede Schmiede in dieser Gegend, aber die Scharniere sind frisch geölt, und das heißt, dass hier noch immer regelmäßig jemand herunterkommt. [spur+2]
> Du holst {A}, damit {A.er} es mit eigenen Augen sieht.
: {A} muss sich am Geländer festhalten. „Das ist das Wappen meines Hauses“, sagt {A.er} und wiederholt es dann noch einmal, als würde es dadurch weniger wahr. [A+1 spur+1]
# seuche.3b a=3 if=w2 wo=o
@ziel Verhindere, dass {V} mit dem Rezept verschwindet.
Du bist {V} in den Keller gefolgt, und dort stehen zwei Regale, auf dem einen das Mittel und auf dem anderen fünf Flaschen mit einer klaren Flüssigkeit, von denen jede den Namen eines Brunnens trägt. Vier davon sind bereits leer.

„Es sollte nur zwei Wochen dauern“, sagt {V} von der Treppe her, „ein kleines Fieber und ein kleines Geschäft. Aber dann ist es mir entglitten, und wenn ich jetzt aufhöre, das Mittel zu verkaufen, sterben sie wirklich.“
> Du verlangst das Rezept für ein echtes Gegenmittel.
: „Es gibt keins“, sagt {V}, „ich suche seit neun Wochen jede Nacht danach“, und die Schatten unter {V.sein}en Augen verraten dir, dass das nicht gelogen ist. [spur+2 V+1]
> Du nimmst die fünfte Flasche an dich, bevor sie jemand benutzt.
: {V} erschrickt so sehr, dass {V.er} die Hände hebt, und bittet dich mit sehr ruhiger Stimme, sie auf keinen Fall zu schütteln. [i+gegengift f:flasche mut+1]
> Du gehst hinaus und verriegelst den Keller von außen.
: {V} hämmert nicht einmal gegen die Tür, sondern du hörst nur, wie {V.er} sich auf die Stufen setzt und dann leise „Danke“ sagt. [list+1 V-1 f:fest]
# seuche.4a a=4 if=w1 wo=o
Du bist nicht allein dort unten, denn der Käfig hat einen Wächter. {G} kommt mit einem Ölkrug in der Hand die Treppe herunter, dicht gefolgt von {G.mon}. „Wenn es hier herauskommt, versiegt die Quelle, und ohne Wasser stirbt die Stadt“, sagt {G}. „Ich mache das nicht gern, aber irgendjemand muss es machen.“

{B} hat sich bei dem Klang der Schritte in die hinterste Ecke gedrückt, und du verstehst, dass es dieses Geräusch schon sein Leben lang kennt.
> Du brichst das Schloss trotzdem auf.
: „Nein!“, ruft {G}, und obwohl {G.er} dabei schon auf dich zustürzt, klingt es eher nach Angst als nach Wut. [k:G! mut+1 f:los]
> <heil> Du lässt {W} zu {B} gehen, um es zu trösten.
: {W} schiebt die Stirn durch das Gitter, und als das Weinen aufhört, fließt die Quelle klar und kräftig weiter. {G} sieht es und lässt den Krug fallen. [f:ruhe f:los b+1 G+1]
> Du fragst {G}, ob {G.er} es je auf andere Weise versucht hat.
: „Mein Vater hat es so gemacht und vor ihm schon seiner“, sagt {G}, und dann betrachtet {G.er} den Schlüssel in {G.sein}er Hand, als wäre er plötzlich sehr schwer geworden. [f:ruhe f:los G+2 gnade+1]
~G gefragt hast, ob {G.er} es je anders versucht hat
> Du lässt {W} mit voller Wucht gegen den Käfig rennen.
: Der Käfig hält, aber die Decke darüber nicht, und als das Wasser hereinschießt, steht {W} an der tiefsten Stelle des ganzen Gewölbes. [bad gefahr k:G!]
# seuche.4b a=4 if=w2 wo=d
{V} ist mit dem Buch geflohen, in dem alle Versuche verzeichnet sind, und erst an der Furt holst du {V.ihn} ein. Leider ist {V.er} nicht allein, sondern hat {G} mit {G.mon} angeheuert, damit niemand unangenehme Fragen stellt.

„Ich bringe es in die Hauptstadt, zu richtigen Gelehrten!“, ruft {V} über das Wasser zu dir herüber. „Bitte, ich kann das noch wiedergutmachen!“ Hinter dir läuten derweil in {O} schon wieder die Glocken.
> Du gehst ins Wasser, um {V} aufzuhalten.
: „Das kostet dich aber extra“, sagt {G} zu {V} und krempelt sich in aller Ruhe die Ärmel hoch, während {G.mon} dir schon entgegenkommt. [k:G! mut+1]
> Du lässt {V} ziehen, verlangst aber das Buch.
: Es fliegt in hohem Bogen über den Fluss, und du fängst es gerade noch auf, und als du dich nach einer Weile umsiehst, steht {V} noch immer am anderen Ufer. [f:buch gnade+1 V+1 list+1]
~V {V.ihn} an der Furt nicht festgehalten hast
> <natur> Du bittest {W}, die Furt mit Ranken zu versperren.
: Das Pferd scheut, sodass das Bündel herunterfällt, doch ehe das Buch nass werden kann, sitzt {W} schon darauf und sieht {G} herausfordernd an. [f:buch b+1 k:G]
> Du wirfst die letzte Flasche nach {V}.
: Sie zerbricht an einem Stein, und weil der Wind ungünstig steht, zieht der Dunst zu euch herüber. {W} niest erst einmal und dann noch einmal, und dann niest es nicht mehr. [bad gefahr gnade-1]
# seuche.5a a=5 if=w1 wo=o
Der Käfig steht offen, und {B} setzt erst eine Pfote auf den nassen Stein und dann die nächste. Es könnte nun einfach gehen, aber es bleibt am Ufer stehen und sieht auf das Wasser zurück, das so lange seine einzige Gesellschaft gewesen ist.

„Ohne die Tränen wird das Wasser wieder sauber“, sagt {A}, „aber ob die Quelle noch fließt, wenn es fort ist, das weiß niemand von uns.“
> Du lässt es gehen, was auch immer daraus wird.
: Oben im Licht dreht es sich noch einmal um, und die Quelle stockt einen furchtbar langen Atemzug lang, bevor sie weiterfließt, als wäre nichts gewesen. [f:g gnade+2 mut+1 A+1 F:dank:A]
~A dem Wesen die Tür aufgehalten hast
> Du bittest es zu bleiben, aber ohne Käfig.
: Du reißt das Schild ab, und {A} schreibt ein neues, auf dem „Gast der Stadt“ steht, und schon am nächsten Tag steigen die ersten Kinder mit Kuchen die Treppe hinunter. [f:g A+1 f:gast alle+1]
> Du schließt den Käfig wieder, nur bis die Kranken gesund sind.
: „Es ist wirklich nur für kurze Zeit“, sagst du zu ihm, und es glaubt dir, und das macht es für dich nicht leichter. [f:h gnade-2 F:geheim A-1]
# seuche.5b a=5 if=w2 wo=o
Mit dem Buch auf dem Tisch versteht ihr endlich, wie nah {V} der Lösung war, denn auf der letzten Seite fehlt nur noch ein einziger Bestandteil. Man braucht das Blut von jemandem, der die Krankheit überstanden hat, und bisher hat sie niemand überstanden.

Dann fällt dir ein, dass {W} gestern von dem Wasser getrunken hat und heute gesund und munter neben dir sitzt.
> Du erklärst {W} alles und bittest es um Erlaubnis.
: Du weißt nicht, wie viel es davon versteht, aber es hält die ganze Zeit still, und drei Tage später nehmen sie in {O} die Tücher von den Türen. [f:g b+2 v+1 A+2 F:dank:A]
~A die Kranken geheilt hast, mit Hilfe deines Gefährten
~W hat in {O} sechzig Menschen gerettet und dafür nur einmal gezuckt
> Du trinkst selbst von dem Wasser und wartest ab.
: Es werden drei sehr lange Nächte, in denen {W} auf deinen Füßen liegt und niemanden an dein Bett lässt, aber am vierten Morgen wachst du auf und hast Hunger. [f:g mut+2 uhr+1 A+2 F:dank:A]
~A selbst vom Wasser getrunken hast, damit andere leben
> Du verkaufst das Buch an den, der am meisten dafür bietet.
: Ein Fürst lässt es abholen, und an seinem Hof wird nie jemand krank. In {O} hören die Glocken irgendwann auf zu läuten, weil niemand mehr da ist, der es tun könnte. [f:h s+15 gnade-3 wf:seuche_hart]
# seuche.6a a=6 if=f:g wo=o
Unten am Fluss triffst du den Mann von der Straße wieder, der gerade sein Boot streicht. „Gelb wäre auch schön gewesen“, sagt er, „aber jemand hat mir in jener Nacht immer wieder gesagt, es sei grün, und dabei bleibe ich jetzt.“

Hinter ihm stehen die sechzig Betten aus dem Krankenhaus zum Lüften in der Sonne, und zum ersten Mal, seit du hier bist, sind sie alle leer.
> Du nimmst dir einen Pinsel und hilfst ihm.
: Am Abend sind deine Hände grün, und ein Fleck am Daumen geht wochenlang nicht ab, worüber du dich jedes Mal freust, wenn du ihn siehst. [gnade+1 h]
> Du verabschiedest dich von {A} und bittest um etwas Salbe.
: {A} drückt dir einen vollen Tiegel in die Hand und ermahnt dich, auch endlich wieder etwas zu essen, weil du inzwischen selbst wie ein Patient aussiehst. [i+salbe A+1]
> <f:gast,platz> Du steigst noch einmal zum See hinunter.
: {B} wartet schon am Ausgang, frisch gewaschen und mit Kuchenkrümeln im Gesicht, denn auch ein Gast darf schließlich irgendwann abreisen. [B+]
# seuche.6b a=6 if=!f:g wo=o
Die weißen Tücher hängen noch immer an den Türen, und wenn der Wind hineinfährt, bewegen sie sich alle in dieselbe Richtung, sodass es einen Augenblick lang aussieht, als würde dir die ganze Straße nachwinken.

Du hast getan, was in dieser Lage vernünftig war, und das sagst du dir auf dem Weg zum Tor an jeder einzelnen Tür noch einmal.
> Du nimmst eines der Tücher ab und behältst es.
: Es ist nur ein Stück Leinen, aber du bindest es dir um das Handgelenk, damit du jeden Morgen daran denkst, dass du dich erinnern wolltest. [gnade+1 F:geheim]
> Du kehrst um und holst wenigstens Wasser von der reinen Quelle.
: Du trägst Eimer um Eimer in die Stadt, bis dir die Arme versagen, und auch wenn es nicht genug ist, ist es doch mehr als nichts. [gnade+2 uhr+1]
> Du gehst schneller, um es hinter dir zu haben.
: Die Bogenschützen am Tor lassen dich durch, ohne dir auch nur eine Frage zu stellen, und du merkst, dass du dir gewünscht hättest, sie würden fragen. [s+4 list+1]

// ===== TURNIER =====
# turnier.1a a=1 wo=o
@ziel Komm bis in den letzten Ring.
Schon von Weitem riecht es nach gebrannten Mandeln und Pferden, und als du den Festplatz erreichst, erklärt {A.titel} von der Tribüne herab gerade die Regeln. Wer den letzten Ring gewinnt, bekommt {D} und dazu einen Wunsch, den ihm ganz {O} erfüllen muss.

„Letztes Jahr hat sich der Sieger die Stadtkasse gewünscht“, raunt dir {H.titel} von der Seite zu, „und danach hat ihn hier nie wieder jemand gesehen.“
> Du gehst zum Schreiber und trägst dich in die Liste ein.
: Er fragt nach deinem Rang, und weil du „Keiner“ antwortest, schreibt er genau das auf, sodass dir bald die Kinder auf der Straße diesen Namen nachrufen. [mut+1 A+1]
> Du fragst {H}, was aus dem Sieger geworden ist.
: „Es hieß, er sei abgereist“, sagt {H} und senkt die Stimme, „aber sein Pferd steht noch immer drüben im Stall.“ [spur+2 H+1]
> Du siehst dir erst einmal an, wer sonst noch antritt.
: Zwischen einer Riesin, zwei Brüdern und lauter gut gelaunten Leuten fällt dir {G} auf, weil {G.er} überhaupt nicht so aussieht, als wäre das hier ein Fest. [spur+1 list+1]
# turnier.1b a=1 wo=o
@ziel Gewinne für jemanden, der es selbst nicht kann.
Vor einem der Zelte auf dem Festplatz sitzt {H.titel} mit einem gebrochenen Arm und flucht in vier Sprachen. „Gestern Abend hat mich jemand von hinten mit einem Hammer erwischt“, erklärt {H.er}, als du stehen bleibst, „und morgen beginnt das Turnier.“

{H.Er} mustert erst {W} und dann dich und hält dir schließlich ein ausgefranstes rotes Band hin. „Wenn ich nicht antrete, verliere ich den Hof, auf dem meine Eltern begraben liegen. Du könntest an meiner Stelle gehen.“
> Du nimmst das Band und trittst für {H.ihn} an.
: {H} zieht dir den Knoten mit den Zähnen fest, weil es mit nur einer Hand nicht anders geht, und sagt, er müsse auch dann noch halten, wenn du fällst. [H+2 mut+1 f:band]
~H mit {H.sein}em Band angetreten bist
> Du fragst, wer von diesem Hammerschlag etwas haben könnte.
: „Eigentlich alle, die gegen mich gewettet haben“, sagt {H}, „aber nur {V} hat schon vorher gewusst, dass ich nicht antreten würde.“ [spur+2 V-1]
> Du verlangst dafür die Hälfte des Preises.
: „Einverstanden“, sagt {H} nach einer Pause, und man sieht {H.ihm} an, dass jetzt nicht mehr nur der Arm wehtut. [s+4 list+1 H-1 f:band]
# turnier.2a a=2 wo=o img=P
Dann bist du selbst an der Reihe, und dir gegenüber wartet ein Junge von höchstens siebzehn Jahren mit {P}. Er hat dem Ausrufer erzählt, es {P.tut}, aber dabei hat sich seine Stimme überschlagen, und jetzt sieht er immer wieder zur ersten Reihe hinüber.

Dort sitzt seine ganze Familie und hält ein Tuch hoch, auf das sie mit viel Mühe und zu wenig Platz seinen Namen gemalt hat.
> Du nimmst ihn ernst und kämpfst mit voller Kraft.
: Der Junge schluckt und verbeugt sich, und es ist die höflichste Kriegserklärung, die du in deinem ganzen Leben bekommen hast. [k:P]
> Du lässt {W} so kämpfen, dass der Junge dabei gut aussieht.
: Es wird mehr ein Tanz als ein Kampf, und obwohl ihr am Ende gewinnt, klatschen alle für ihn, und seine Großmutter wirft dir dafür ein Bonbon zu. [gnade+1 b+1 A+1]
> Du flüsterst ihm zu, dass er besser aufgibt, bevor jemand verletzt wird.
: Er tut es tatsächlich, und während du eine Runde weiter bist, rollt seine Familie in der ersten Reihe ganz langsam das Tuch wieder zusammen. [list+1 gnade-1]
# turnier.2b a=2 wo=o
Als du spät in der Nacht noch einmal über den Platz gehst, brennt im Zelt der Schiedsrichter Licht, und durch einen Spalt siehst du {V} am Tisch stehen und Lose vertauschen, so ruhig, wie andere Leute Besteck sortieren.

Hinter deinem nächsten Gegner hat {V.er} ein kleines Kreuz gemacht, und als du genauer hinsiehst, steht auf dem Zettel vom letzten Jahr an derselben Stelle auch eines.
> Du wartest, bis {V} gegangen ist, und tauschst die Lose zurück.
: Nun trägt jemand anderes das Kreuz, und weil du den Namen gelesen hast, kannst du den Rest der Nacht nicht aufhören, daran zu denken. [spur+1 list+1 f:lose]
> Du gehst hinein und stellst {V} zur Rede.
: „So ein Fest braucht nun einmal eine Reihenfolge“, sagt {V} und bläst die Kerze aus, und aus der Dunkelheit wünscht {V.er} dir dann noch einen langen Schlaf. [spur+2 V-1 mut+1]
> Du steckst heimlich den Zettel vom letzten Jahr ein.
: Auf der Rückseite hat jemand in einer anderen Handschrift vermerkt, dass man den Sieger in den Keller bringen soll, wie die anderen auch. [spur+2 i+brief]
# turnier.2c a=2 wo=o
Unter der Tribüne liegen die Ställe, in denen sich die Kämpfer der letzten Tage erholen sollen, und in der hintersten Box findest du {P} auf dunkel verfärbtem Stroh. Sein Besitzer hat heute verloren und ist danach abgereist, ohne es mitzunehmen.

„Morgen früh kommt der Abdecker“, sagt der Stalljunge und sieht dabei seine Schuhe an, weil er offenbar gehofft hatte, dass niemand danach fragt.
> <platz> Du setzt dich zu ihm ins Stroh und wartest, bis es Vertrauen fasst.
: Es dauert bis zum Morgengrauen, aber dann legt es den Kopf auf dein Knie, und damit ist für euch beide entschieden, wie es weitergeht. [p+ gnade+1]
> Du gibst dem Jungen Silber, damit er es laufen lässt.
: „Das hätte ich auch umsonst gemacht“, sagt er und steckt das Silber trotzdem ein, und dann müsst ihr beide grinsen. [s-2 gnade+1 p~]
> <i:salbe> Du versorgst seine Wunden mit deiner Salbe.
: Es beißt dich zwar, aber nur einmal und nicht besonders fest, und danach lässt es dich keinen Moment mehr aus den Augen. [i- gnade+1 p+]
> Du gehst weiter, weil du morgen selbst kämpfen musst.
: Du schläfst schlecht in dieser Nacht, und als du am Morgen wieder an der Box vorbeikommst, ist sie leer und bereits frisch gefegt. [list+1 gnade-1]
# turnier.2d a=2 wo=o
Lange nach Mitternacht hörst du vom Übungsplatz her dumpfe Schläge und gehst nachsehen. Dort wirft sich {G.mon} immer wieder gegen einen Pfahl, und {G} sagt jedes Mal „Noch einmal“, aber es klingt nicht streng, sondern verzweifelt.

„Du bist besser als ich“, sagt {G.er}, ohne sich nach dir umzudrehen, „und deshalb muss ich dich um etwas bitten. Lass mich gewinnen, und frag mich bitte nicht, warum.“
> „Dann finde ich es eben selbst heraus“, sagst du.
: {G} hebt nur die Schultern, und dabei siehst du, dass auf {G.sein}em Handrücken mit Tinte eine Zahl steht, die seit gestern um eins kleiner geworden ist. [spur+2]
> Du versprichst {G.ihm}, dass du verlieren wirst.
: „Danke“, sagt {G} und setzt sich in den Sand, als hätte jemand alle Fäden durchgeschnitten, die {G.ihn} bis eben aufrecht gehalten haben. [G+2 gnade+1 f:versprochen]
~G {G.ihm} versprochen hast zu verlieren
> Du sagst, dass das niemals geschehen wird.
: „Ich weiß“, sagt {G}, „ich hätte es an deiner Stelle auch nicht getan“, und beim nächsten Stoß von {G.mon} bricht der Pfahl. [mut+1 G-1]
# turnier.3a a=3 if=w1 wo=o
@ziel Finde heraus, was mit den Siegern geschieht.
Die Treppe unter der Tribüne führt in einen Keller, in dem auf langen Regalen neununddreißig Lorbeerkränze liegen, jeder mit einem Namen und einer Jahreszahl. Der Boden davor besteht aus Erde, und an neununddreißig Stellen ist sie lockerer als daneben.

„Heute ist es ein Fest, aber früher war es ein Opfer“, sagt {A} hinter dir. „Einmal im Jahr geben wir den Besten her, und seitdem gab es hier keine Missernte mehr. Würdest du ausprobieren wollen, was geschieht, wenn wir damit aufhören?“
> „Ja“, sagst du, „genau das würde ich.“
: Mit dieser Antwort hat {A} nicht gerechnet, und es dauert, bis {A.er} die Fassung wiederfindet. „Dafür musst du allerdings zuerst gewinnen“, sagt {A.er} dann. [mut+2 spur+1 A-1]
> Du fragst, ob es jemals jemand freiwillig getan hat.
: „Ein einziges Mal“, sagt {A} und rückt einen Kranz gerade, der schon vollkommen gerade lag. „Das war mein Bruder.“ [gnade+1 spur+1 A+1]
> Du tust so, als hättest du Verständnis dafür.
: „Ich wusste, dass du vernünftig bist“, sagt {A} erleichtert und zeigt dir sogar den Ausgang, den nur die Eingeweihten benutzen. [list+2 spur+1]
# turnier.3b a=3 if=w2 wo=o
@ziel Hilf {G}, ohne dass {V} es merkt.
Hoch oben im Turm findest du die Antwort auf die Frage, was {G} so zusetzt, nämlich ein Kind, das am Fenster sitzt und Fahnen zählt. „Wenn {G} gewinnt, darf ich endlich nach Hause“, erzählt es dir, „und wenn nicht, muss ich noch ein Jahr hier wohnen, so wie nach dem letzten Mal.“

Vor der Tür stehen zwei Wachen, die das Wappen von {V} tragen und zum Glück gerade miteinander beschäftigt sind.
> Du nimmst das Kind auf den Rücken und fliehst mit ihm.
: Ihr verschwindet durch das Fenster und über das Dach, und das Kind stellt anerkennend fest, dass es diesmal deutlich schneller geht als beim letzten Versuch. [f:frei mut+1 uhr+1 v+1]
> Du sagst dem Kind, dass {G} diesmal gewinnen wird.
: „Hat {G.er} dir das versprochen?“, fragt es, und als du erklärst, dass du selbst es versprichst, gibt es dir dafür eine Murmel als Pfand. [gnade+1 f:versprochen f:kind]
> Du setzt dich zu den Wachen und horchst sie aus.
: Für einen Schluck Wein erfährst du, dass {V} jedes Jahr ein Vermögen gegen {G} setzt und dann dafür sorgt, dass es sich auch lohnt. [spur+2 list+1]
# turnier.4a a=4 if=w1 wo=o img=G
Dann ist er da, der letzte Ring, und zehntausend Menschen machen einen solchen Lärm, dass du ihn im Brustkorb spürst. Dir gegenüber steht {G}, und an den unruhigen Händen erkennst du, dass auch {G.er} weiß, was den Sieger erwartet, nämlich ein Lorbeerkranz und ein Stück lockere Erde.

„Wir könnten auch einfach beide verlieren“, sagt {G} so leise, dass nur du es hören kannst.
> „Dann lass es uns versuchen“, antwortest du.
: Ihr legt gleichzeitig die Hände auf den Rücken, und {W} und {G.mon} setzen sich nebeneinander in den Sand, bis auch der letzte der zehntausend Menschen verstummt ist. [f:ruhe G+2 gnade+1 f:streik]
~G {G.sein}en Vorschlag im letzten Ring angenommen hast
> Du willst gewinnen und eröffnest den Kampf.
: „Schade“, sagt {G}, und es ist das Letzte, was du von {G.ihm} verstehst, bevor der Lärm alles andere verschluckt. [k:G! mut+1]
> Du rufst der Menge zu, was unter der Tribüne liegt.
: Die vorderen Reihen hören es und die hinteren fragen nach, aber ehe es sich herumsprechen kann, gibt {A} ein Zeichen, und {G.mon} wird auf dich gehetzt. [k:G! mut+1 f:gerufen]
> Du treibst {W} bis zum Äußersten.
: Du rufst immer wieder „Noch einmal!“, und {W} gehorcht dir jedes Mal, und deshalb merkst du viel zu spät, was es dieses Gehorchen kostet. [bad v+1 k:G!]
# turnier.4b a=4 if=w2 wo=o img=G
Im letzten Ring steht dir {G} gegenüber und sieht immer wieder zum Turm hinauf, wo {V} dem Publikum zuwinkt, die andere Hand auf der Schulter des Kindes. Zehntausend Leute winken fröhlich zurück und ahnen nicht, was sie da eigentlich sehen.

{G.mon} zittert schon vor Erschöpfung, und du weißt, dass ein einziger Schlag genügen würde, um das Turnier zu gewinnen.
> Du verlierst absichtlich, und zwar so überzeugend wie möglich.
: {W} spielt das Sterben etwas zu großartig, aber die Menge liebt es, und {G} versteht erst, was du getan hast, als sie {G.ihn} schon auf den Schultern tragen. [f:verloren G+3 gnade+1 list+1]
~G im letzten Ring für {G.ihn} verloren hast
> <f:frei> Du zeigst auf das Fenster im Turm, hinter dem niemand mehr sitzt.
: {G} sieht hinauf und dann zu dir, und kurz darauf drehen sich {G.mon} und {W} gemeinsam zur Ehrenloge um, in der es plötzlich sehr unruhig wird. [f:ruhe G+3 mut+1]
~G {G.sein} Kind aus dem Turm geholt hast
> Du kämpfst trotzdem, denn dafür bist du hergekommen.
: {G} nickt langsam, als hätte {G.er} es verstanden, und oben auf dem Turm hört das Winken auf. [k:G! gnade-1]
> <jagd> Du schickst {W} den Turm hinauf.
: Nach elf Sprüngen ist es oben, und was dort mit dem Hut von {V} geschieht, wird in {O} noch in hundert Jahren gesungen werden. [f:ruhe f:frei b+2 V-3]
# turnier.5a a=5 if=w1 wo=o
Sie haben dir den Kranz aufgesetzt, und er sticht. {A} hält {D} in die Höhe und fordert dich auf, nun deinen Wunsch zu nennen, und während alle klatschen, siehst du hinter dem Vorhang zwei Männer mit Spaten stehen.

Du hast genau einen Satz, und nach einem Gesetz, das älter ist als dieser Keller, muss die ganze Stadt danach handeln.
> „Ich wünsche mir, dass ihr alle in den Keller geht und hinseht“, sagst du.
: Sie steigen in kleinen Gruppen hinunter, und keine davon kommt klatschend wieder herauf. Im Jahr darauf fällt die Ernte übrigens ganz gewöhnlich aus. [f:g mut+2 A-2 F:rache:A]
~A die ganze Stadt in den Keller geschickt hast
> „Ich wünsche mir, dass dieses Fest nie wieder einen Sieger hat“, sagst du.
: {A} schließt die Augen und beginnt dann ganz allein zu klatschen, und du nimmst an, dass dieser Beifall nicht dir gilt, sondern einem Bruder. [f:g gnade+1 A+2 F:dank:A]
~A einen Wunsch hattest, der {A.ihm} den Bruder zurückgab, ein wenig
> Du schnappst dir {D} und rennst um dein Leben.
: Du bist zum Glück sehr schnell, aber hinter dir hörst du noch, wie {A} seufzt und den Namen des Zweitplatzierten aufruft. [f:h s+12 list+1 gnade-1]
# turnier.5b a=5 if=w2 wo=o
Das Kind läuft quer über den Sand und springt {G} so stürmisch in die Arme, dass beide umfallen und einfach liegen bleiben. {V} versucht in der Zwischenzeit, mit der Wettkasse unauffällig durch die Menge zu verschwinden, was bei der Größe dieser Kasse gar nicht so einfach ist.

{H} streckt im richtigen Moment ein Bein aus und sagt „Hoppla“, und als {V} am Boden liegt, sehen auf einmal alle dich an, als hättest du hier etwas zu entscheiden.
> Du öffnest die Kasse und verteilst das Geld.
: Es regnet Silber über den ganzen Platz, und {V} kriecht hinterher und zählt laut mit, bis {V.sein}e Stimme versagt. [f:g gnade+1 V-3 F:rache:V G+1 s+3]
~V {V.sein} Geld unter die Leute geworfen hast
> Du verurteilst {V} zu einem Jahr im Turm für jedes, das das Kind dort war.
: {V} bekommt sogar das Zimmer mit dem Fenster, und das Kind hat dort vorher noch alle Fahnen an die Wand gemalt, damit es nicht zu langweilig wird. [f:g V-2 mut+1 F:dank:G]
~G dafür gesorgt hast, dass {V} jetzt aus dem Turmfenster sieht
> Du lässt dir die Hälfte geben und sagst dafür nichts.
: Das Silber wiegt mehr, als du gedacht hättest, denn {G} hat es gesehen, und das Kind hat es auch gesehen. [f:h s+14 G-3 F:rache:G gnade-2]
~G das Geld genommen hast
# turnier.6a a=6 if=f:g wo=o
Am nächsten Tag fegen sie den Sand aus dem Ring, und darunter kommt ganz gewöhnliches Pflaster zum Vorschein. Zwei Kinder spielen den letzten Kampf nach und können sich nicht einigen, wer von beiden du sein darf.

Auf der leeren Tribüne sitzt {H} mit einer Tüte kalter Mandeln und rückt ein Stück, damit du dich setzen kannst. „Und, wie war es für dich?“, fragt {H.er}.
> „Vor allem war es laut“, sagst du.
: {H} muss so lachen, dass daraus ein Husten wird, und schenkt dir dann den ganzen Rest der Mandeln, was bei {H.ihm} mehr bedeutet, als es klingt. [H+1 i+beeren]
> Du lässt dir zeigen, wie man beim nächsten Mal besser fällt.
: Ihr übt den ganzen Nachmittag, und am Ende sind sich alle einig, dass {W} von euch am schönsten fallen kann. [alle+1 mut+1 h]
> <platz> Du siehst zu {B} hinüber, das noch immer am Rand des Rings steht.
: Die Leute sagen, es sei bei jedem deiner Kämpfe dabei gewesen, und niemand habe gewusst, zu wem es gehört. Offenbar hat es sich inzwischen entschieden. [B+]
# turnier.6b a=6 if=!f:g wo=o
Die Zelte sind längst abgebaut, und nur gelbe Rechtecke im Gras zeigen noch, wo sie gestanden haben. An einem Zaun klebt schon das Plakat für das nächste Jahr, und ganz unten entdeckst du deinen eigenen Namen in der Liste der Ehrengäste.

{W} schnuppert an dem Sand, der vom Ring übrig ist, und geht dann rückwärts davon weg.
> Du reißt das Plakat ab.
: Darunter klebt das vom letzten Jahr, und du stellst fest, dass du inzwischen fast jeden Namen kennst, der darauf steht. [F:geheim gnade+1]
> Du zählst dein Silber noch einmal nach.
: Es stimmt, so wie es auch die letzten Male gestimmt hat, und trotzdem fängst du kurz darauf wieder von vorne an. [s+3 list+1]
> Du wirfst den Lorbeerkranz in den Fluss.
: Er schwimmt sehr viel länger, als er eigentlich müsste, und du bleibst am Ufer stehen, bis er hinter der Biegung verschwunden ist. [mut+1 i+wuerfel]

// ===== ERBE =====
# erbe.1a a=1 wo=o
@ziel Finde heraus, wer dir dieses Haus vermacht hat.
Ein Bote hat dir den Schlüssel gebracht, ohne zu sagen, von wem, und am unheimlichsten daran ist, dass er tatsächlich passt. In dem Haus auf dem Hügel über {O} brennt der Kamin, als hätte man dich erwartet, und im Flur hängt ein Bild von dir, dessen Rahmen mindestens hundert Jahre alt sein muss.

„Willkommen zurück, {N}“, sagt {A.titel} von der Treppe her und verbeugt sich. „Wir haben das Essen warm gehalten, auch wenn es diesmal etwas länger gedauert hat, als wir dachten.“
> Du setzt dich an den gedeckten Tisch.
: Man serviert dir dein Lieblingsgericht, und erst nach dem dritten Bissen fällt dir ein, dass du hier noch nie jemandem erzählt hast, was das ist. [A+1 spur+1]
> Du fragst, wer vor dir in diesem Haus gewohnt hat.
: „Ihr“, antwortet {A} freundlich, „immer nur Ihr, alle paar Jahrzehnte“, und rückt dir dabei den Stuhl zurecht. [spur+2]
> Du gehst langsam rückwärts wieder hinaus.
: Draußen ist es Nacht, obwohl du um die Mittagszeit hineingegangen bist, und {W} sitzt vor der Schwelle und weigert sich, sie zu überqueren. [spur+1 uhr+1 b+1]
# erbe.1b a=1 wo=o
@ziel Entscheide, ob du ein Erbe annimmst, das niemand sonst haben will.
Der Notar hat dich eigens aus dem Wirtshaus holen lassen und schiebt dir nun ein Dokument über den Tisch, und zwar mit einem Stift, damit er es nicht berühren muss. Du erbst, liest er vor, ein Anwesen mit vierzig Morgen Land und einer Familiengruft sowie eine Pflicht, die im Testament leider nicht näher beschrieben sei.

Hinter dir haben sich ein paar Leute aus {O} versammelt, und sie sehen dich nicht etwa neidisch an, sondern so, als wären sie zu einem Begräbnis gekommen.
> Du unterschreibst, bevor du es dir anders überlegen kannst.
: Die Tinte wird dunkler, während du noch hinsiehst, und der Notar atmet auf, packt seine Sachen und verlässt noch am selben Tag die Stadt. [mut+1 f:unter]
> Du fragst, was aus dem letzten Erben geworden ist.
: „Das kann Euch {V} am besten erklären“, sagt der Notar und räuspert sich. „{V.Er} hat ihn damals gefunden, jedenfalls einen Teil von ihm.“ [spur+2]
> Du möchtest erst eine Nacht in dem Haus schlafen und dann entscheiden.
: „Das ist sehr vernünftig“, sagt der Notar, „genau das hat Euer Vorgänger auch gesagt.“ [list+1 spur+1]
# erbe.2a a=2 wo=o
Das Haus hat vierzehn Zimmer, denn du hast sie am ersten Tag gezählt, und deshalb wunderst du dich, als du in dieser Nacht auf fünfzehn kommst. Die neue Tür ist kleiner als die anderen und von innen verriegelt, und dahinter läuft jemand auf und ab, der offenbar genauso wenig schlafen kann wie du.

{W} betrachtet die Tür eine Weile und legt sich dann quer vor die Schwelle.
> Du fragst durch die Tür, wer da ist.
: Die Schritte verstummen, und dann will eine Stimme von dir wissen, welches Jahr gerade ist, und du erschrickst, denn es ist deine eigene. [spur+2 f:tuer]
> Du holst Hammer und Bretter und nagelst die Tür zu.
: Auf jeden deiner Hammerschläge antwortet von der anderen Seite ein zweiter, und als du aufhörst, hört es dort drinnen auch auf. [mut+1 uhr+1]
> <geist> Du lässt {W} an der Wand lauschen.
: {W} hört lange zu, und dann beginnt es sich zu freuen, ganz vorsichtig, so wie man sich über einen alten Bekannten freut. [spur+2 b+1]
# erbe.2b a=2 wo=o
Weil dir im Haus niemand etwas erklären will, siehst du dich in der Gruft um, und dort stehen elf Särge neben einem leeren Platz. In jeden Deckel ist ein anderes Gesicht gemeißelt, aber alle haben sie etwas von dir, und unter dem letzten steht: „Er hielt die Tür neun Jahre lang.“

Der leere Platz ist frisch gefegt, und am Kopfende hat jemand bereits deinen Vornamen in den Stein geschlagen, nur das Datum fehlt noch.
> Du liest nach, wie lange die anderen die Tür gehalten haben.
: Bei dem ersten waren es vierzig Jahre und bei dem zweiten einunddreißig, dann siebzehn und zuletzt neun, und du musst nicht rechnen können, um zu verstehen, worauf das hinausläuft. [spur+2]
> Du kratzt deinen Namen wieder aus dem Stein.
: Am nächsten Morgen steht er unverändert da, und wenn du dich nicht täuschst, ist er sogar etwas tiefer eingemeißelt als zuvor. [mut+1 spur+1 uhr+1]
> Du legst eine Blume auf den letzten Sarg.
: Aus dem Dunkel hinter den Särgen klingt so etwas wie ein Seufzer, und kurz darauf rollt dir ein rostiger Schlüssel vor die Füße. [gnade+1 i+schluessel spur+1]
# erbe.2c a=2 wo=o
Zum Abendessen erscheint {V.titel}, ohne eingeladen zu sein, und setzt sich ganz selbstverständlich an das Kopfende. „Eigentlich ist das mein Platz“, erklärt {V.er} dir, „denn mein Großvater hat ihn beim Würfeln verloren, und zwar nicht an einen Menschen, sondern an dieses Haus.“

{V.Er} trinkt einen Schluck Wein und lässt dabei die Kellertür keinen Moment aus den Augen, als rechnete {V.er} damit, dass sie sich gleich öffnet.
> Du fragst, warum {V.er} das Haus unbedingt zurückhaben will.
: „Weil ich weiß, was hier wohnt, und du weißt es nicht“, sagt {V}, „und das macht dich für uns alle sehr viel gefährlicher als mich.“ [spur+2 V+1]
> Du bietest {V.ihm} an, es {V.ihm} zu verkaufen.
: {V} lacht so plötzlich auf, dass die Kerzen flackern, und versichert dir, dass man dieses Haus nicht verkaufen kann, weil es bisher noch jeder versucht hat. [list+1 spur+1]
> Du schlägst vor, um die Wahrheit zu würfeln.
: Du gewinnst, und als {V} den Würfel umdreht, zeigen alle Seiten dieselbe Zahl. „Es will, dass du gewinnst“, flüstert {V.er} und schiebt ihn dir hin. [spur+2 mut+1 i+wuerfel]
# erbe.2d a=2 wo=o
Unten in {O} singen die Kinder beim Seilspringen ein Lied, und jedes Mal, wenn du näher kommst, verstummen sie. Nur ein kleines Mädchen hat dich diesmal nicht bemerkt und singt allein weiter: „Eins für die Tür und zwei für das Licht, drei für den Erben, der wiederkommt …“

Dann fällt ihr auf, wie still es geworden ist, und sie schlägt sich erschrocken die Hand vor den Mund.
> Du bittest sie, dir auch die letzte Zeile zu verraten.
: „… nicht“, flüstert sie und sieht dabei aus, als wollte sie sich dafür entschuldigen, dass es sich so gut reimt. [spur+1 gnade+1]
> Du denkst dir eine neue letzte Zeile aus.
: Bei dir bringt der Erbe allen Kindern Gebäck mit, was sich überhaupt nicht reimt und trotzdem bis zum Abend von allen gesungen wird. [gnade+1 A+1 mut+1]
> Du nimmst das Seil und springst einfach mit.
: Du schaffst elf Sprünge und {W} sogar vierzig, und danach reden die Kinder mit euch über alles, auch über das Licht, das manchmal in eurem Keller brennt. [spur+2 b+1]
# erbe.3a a=3 if=w1 wo=o img=B
@ziel Entscheide, ob du der zwölfte Wächter wirst.
Unter dem Keller gibt es noch einen zweiten, der aus dem Fels geschlagen ist, und dort steht eine Tür, hinter der nichts sein kann als Gestein. Davor liegt {B} und stemmt den Rücken dagegen, und als es den Kopf hebt, siehst du, dass es schon seit sehr langer Zeit müde sein muss.

„Es hält die Tür von dieser Seite und der Erbe von der anderen“, sagt {A}. „Zu zweit geht es gut, aber allein schafft es das höchstens noch ein paar Wochen.“ In diesem Moment klopft es von drüben, und zwar sehr höflich.
> Du fragst, was sich hinter dieser Tür befindet.
: „Alles, was wir jemals vergessen haben“, sagt {A}, „und es würde uns gern wieder daran erinnern, nur leider alle auf einmal.“ [spur+2]
> Du lehnst dich neben {B} mit dem Rücken an die Tür.
: Sie ist überraschend warm, und sobald du sie berührst, hört das Klopfen auf, während {B} den Kopf auf deine Schulter sinken lässt und augenblicklich einschläft. [gnade+1 A+1 f:b]
> Du fragst, was geschieht, wenn man sie einfach öffnet.
: {A} muss darüber erst nachdenken. „In dreihundert Jahren“, sagt {A.er} dann verwundert, „hat das noch nie jemand gefragt. Sie waren alle so pflichtbewusst.“ [mut+1 spur+1 f:auf]
# erbe.3b a=3 if=w2 wo=o
@ziel Finde heraus, wer hier wirklich erwartet wurde.
Hinter dem Bild im Flur klemmt noch ein zweites, auf dem du fast genauso aussiehst, nur dass du dort ein Mal auf der Schulter trägst, das du in Wahrheit gar nicht hast. Bei {V} aber hast du genau so eines gesehen, als beim Abendessen der Kragen verrutscht ist.

„Dann weißt du es jetzt also“, sagt {V} aus dem dunklen Flur. „Der Bote war betrunken und hat den Schlüssel in die falschen Hände gegeben, und ich habe vierzig Jahre lang auf diesen Schlüssel gewartet.“
> Du hältst {V.ihm} den Schlüssel hin.
: {V} streckt schon die Hand danach aus und zieht sie dann wieder zurück, weil {V.er} nicht verstehen kann, warum du ihn nicht einfach behältst. [V+2 gnade+1 f:gegeben]
~V {V.ihm} den Schlüssel hingehalten hast
> Du fragst, warum {V.er} nie etwas gesagt hat.
: „Weil {A} dich so freundlich angelächelt hat“, sagt {V}, „und mich hat in diesem Haus noch nie jemand angelächelt.“ [spur+1 V+1]
> Du wirfst das zweite Bild ins Kaminfeuer.
: Es brennt nur langsam, und {V} sieht zu, bis das Gesicht vollständig verschwunden ist. „So machst du das also“, sagt {V.er} und geht. [V-3 list+1 gnade-1]
~V {V.sein} Bild verbrannt hast
# erbe.4a a=4 if=w1 wo=o
In dieser Nacht klopft es nicht mehr höflich, sondern so heftig, dass der Fels Risse bekommt. Als du unten ankommst, steht {G} mit einem Beil in der Hand vor der Tür und neben {G.ihm} {G.mon}. „Mein Vater war der neunte Erbe!“, ruft {G} gegen den Lärm an. „Er ist da drin, ich kann ihn hören, also geh mir aus dem Weg!“

Und wirklich ruft zwischen den Schlägen von der anderen Seite eine Männerstimme den Namen eines Kindes.
> Du hältst {G} fest, bevor das Beil die Tür trifft.
: {G.Er} ist stark, und die Trauer macht {G.ihn} noch stärker, und während ihr miteinander ringt, springt dir {G.mon} in den Rücken. [k:G! mut+1]
> Du legst mit {G} zusammen das Ohr an die Tür.
: „Papa?“, fragt {G}, und nach einer Stille antwortet die Stimme: „Mach nicht auf, mein Schatz, aber es ist schön, dich zu hören.“ Da lässt {G} das Beil fallen. [f:ruhe G+2 gnade+1]
~G mit {G.ihm} an der Tür gelauscht hast
> Du öffnest die Tür einen winzigen Spalt.
: Erinnerungen, die dir gar nicht gehören, schlagen heraus wie aufgescheuchte Vögel, und {W}, das sich gegen das Holz wirft, wird beinahe mit hindurchgerissen. [bad gefahr f:auf]
> <kraft> Du bittest {W}, sich mit gegen die Tür zu stemmen.
: Schulter an Schulter stehen {W} und {B} da, bis der Fels nicht mehr reißt, und weil {G} nicht weiß, wohin mit der ganzen Wut, richtet {G.er} sie schließlich auf dich. [k:G b+1 f:gehalten]
# erbe.4b a=4 if=w2 wo=o
Das Haus scheint gemerkt zu haben, dass etwas nicht stimmt, denn überall fallen Türen ins Schloss, und die Bilder im Flur drehen sich zur Wand. „Ihr gehört nicht zur Familie“, sagt {A}, und die ganze Freundlichkeit fällt von {A.ihm} ab wie ein Mantel, „und trotzdem habt Ihr von unserem Teller gegessen.“

Hinter {A.ihm} kommt {B} die Treppe herunter, das dieses Haus schon länger bewacht als jeder Mensch, und es sieht dabei nur dich an.
> Du stellst dich vor {V}.
: Du erklärst, dass {V} der wahre Mensch ist, auf den hier alle gewartet haben, aber {B} hört dir nicht zu, denn es riecht nur, dass du nicht hierhergehörst. [k:B! mut+1 V+1]
> Du entschuldigst dich in aller Form.
: Du verbeugst dich und bedankst dich für das Essen, und {B} bleibt auf der letzten Stufe stehen, während {A} widerwillig feststellt, dass du wenigstens Manieren hast. [f:ruhe gnade+1 A+1]
> <licht> Du lässt {W} im ganzen Haus die Kerzen anzünden.
: In dem hellen Licht kann jeder das Mal auf {V.sein}er Schulter sehen, auch das Haus, und eine nach der anderen öffnen sich die Türen wieder. [f:ruhe b+1 V+1]
> Du legst Feuer.
: Dieses Haus hat allerdings dreihundert Jahre lang gelernt, sich zu wehren, und so löst sich über euch ein Balken, unter dem ausgerechnet {W} steht. [bad gefahr V-1]
# erbe.5a a=5 if=w1 wo=o
Durch die Kellerluke fällt schon das graue Morgenlicht, und die Tür hält noch, obwohl {B} kaum mehr den Kopf heben kann. {A} hat drei Dinge vor dir auf den Boden gelegt, nämlich einen Ring, ein Beil und eine Schale mit Suppe.

„Der Ring ist das Amt, und das Beil ist die Dummheit“, erklärt {A.er}. „Die Suppe ist einfach für dich, ganz egal, wie du dich entscheidest.“
> Du öffnest die Tür langsam und stellst dich dem, was herauskommt.
: Es kommt nicht wie ein Sturm heraus, sondern wie Wasser. In ganz {O} setzen sich die Leute hin und weinen, bevor sie einander bis zum Abend erzählen, woran sie sich wieder erinnern. {B} aber kann endlich schlafen. [f:g mut+2 gnade+1 A+1 F:dank:A wf:tuer]
~A die Tür geöffnet hast, die zwölf Leute zugehalten haben
> <team2> Du zeigst den Ring erst einmal {W}.
: {W} schnuppert daran und legt sich dann neben {B} vor die Tür, um zu bleiben, und du brauchst lange, bis du es überredet hast, trotzdem mit dir zu kommen. [f:g b+1 F:geheim i+ring]
> Du steckst den Ring an und schleichst dich am nächsten Tag davon.
: Mit jedem Schritt wird er enger, bis du ihn nach einer Meile abziehen musst, und seitdem klopft es manchmal in deinem Kopf, und zwar sehr höflich. [f:h list+1 A-2 wf:klopfen i+ring]
# erbe.5b a=5 if=w2 wo=o
Zum ersten Mal sitzt {V} am Kopfende, weil {V.er} es darf, und weiß nun nicht, wohin mit den Händen. {A} hat zwei Teller gedeckt und nach kurzem Zögern noch einen dritten dazugestellt, und das ganze Haus ist so still, als wartete es darauf, dass jemand das Richtige sagt.

„Es ist ein sehr großes Haus“, sagt {V} schließlich, ohne dich anzusehen. „Vierzehn Zimmer sind es und manchmal fünfzehn.“
> Du gibst {V.ihm} den Schlüssel und verabschiedest dich.
: „Du kannst jederzeit wiederkommen“, sagt {V}, und es klingt so, als hätte {V.er} diesen Satz ein Leben lang geübt, ohne ihn jemals zu jemandem sagen zu können. [f:g V+3 F:dank:V gnade+1]
~V {V.ihm} das Haus zurückgegeben hast
> Du bleibst, wenigstens bis der Winter vorbei ist.
: Es wird ein guter Winter, in dem du lernst, welche Treppenstufe knarrt, und im Frühling hängt im Flur ein neues Bild, auf dem ihr alle zusammen zu sehen seid. [f:g hh alle+1 V+2 A+1]
~V einen Winter lang geblieben bist
> Du bestehst darauf, dass im Testament dein Name steht.
: Der Notar gibt dir recht, und {V} packt alles zusammen, was {V.er} besitzt, es passt in eine Hand. Nachts hörst du das Haus atmen, und es klingt nicht mehr freundlich. [f:h s+12 V-3 F:rache:V]
~V {V.ihn} aus {V.sein}em eigenen Haus geworfen hast
# erbe.6a a=6 if=f:g wo=o
Von der Kuppe des Hügels aus wirkt {O} so klein, als könnte man es in die Tasche stecken, und als du dich zum Gehen wendest, öffnet und schließt sich hinter dir eine Tür, ganz von selbst, so wie sich jemand räuspert, der Abschiede nicht mag.

Auf der Schwelle steht ein Korb, den eben noch niemand dort hingestellt haben kann, und obenauf liegt ein Topf mit Deckel, der noch warm ist.
> Du drehst dich um und winkst dem Haus zu.
: Oben im fünfzehnten Zimmer geht daraufhin für einen Moment das Licht an, und das genügt euch beiden. [gnade+1 i+honig]
> Du siehst nach, was unter dem Topf liegt.
: Dort findest du ein Medaillon mit zwei Gesichtern, von denen eines herausgeschnitten wurde, und auf der Rückseite steht: „Falls du sie eines Tages triffst.“ [i+medaillon F:geheim]
> <platz> Du wartest auf {B}, das langsam hinter dir herkommt.
: Es lässt sich Zeit, wie jemand, der zum ersten Mal seit Jahrhunderten Feierabend hat und erst noch herausfinden muss, was man damit anfängt. [B+]
# erbe.6b a=6 if=!f:g wo=o
Seit du das Haus verlassen hast, schläfst du schlecht, und das liegt nicht an den Träumen, sondern an dem Klopfen. Es sind immer drei Schläge, dann eine Pause und dann wieder drei, und sie kommen aus Wänden, die überhaupt nicht hohl sein können.

{W} hört es ebenfalls und sieht dich dann jedes Mal so an, als hättest du dort oben etwas vergessen.
> „Ich komme irgendwann zurück“, sagst du in die Dunkelheit.
: Für diese Nacht hört es daraufhin auf, denn mit Versprechen scheint es sich auszukennen. [gnade+1 F:schuld]
> Du klopfst zurück, drei Schläge und eine Pause.
: Es antwortet dir auf dieselbe Weise, und dann folgt noch ein vierter Schlag, der weder von dir kommt noch von der Wand. [mut+1 F:geheim]
> Du stopfst dir Wachs in die Ohren.
: Es wird tatsächlich still, aber nach einer Weile merkst du, dass du nun auch den Atem von {W} nicht mehr hören kannst. [list+1 b-1 s+3]

// ===== KARAWANE =====
# karawane.1a a=1 wo=d
@ziel Bring dreizehn Wagen heil durch das Ödland.
Dreizehn Wagen sollst du durch das Ödland begleiten, und nur zwölf davon darfst du dir ansehen. „Der letzte gehört eigentlich gar nicht zu uns“, behauptet {A.titel}, „er fährt nur zufällig in dieselbe Richtung“, und dabei weicht {A.er} deinem Blick so gründlich aus, dass du erst recht hinsiehst.

Die Plane des dreizehnten Wagens ist mit Ketten verschnürt, und dahinter bewegt sich etwas, das sofort wieder still wird, als es deine Schritte hört.
> Du nimmst den Auftrag an und fragst nicht weiter.
: „Du gefällst mir“, sagt {A} erleichtert und gibt dir den Platz ganz vorn, so weit entfernt vom letzten Wagen, wie es nur geht. [A+1 s+3]
> Du nimmst den Auftrag an, willst aber ganz hinten gehen.
: {A} zögert einen Moment zu lange, bevor {A.er} zustimmt, und in der ersten Nacht hörst du hinter der Plane etwas sehr Großes atmen. [spur+2 A-1]
> Du hörst dich zuerst bei den anderen Fuhrleuten um.
: Alle wechseln auf dieselbe Weise das Thema, nur der Jüngste verrät dir, dass man auf keinen Fall pfeifen darf, wenn man neben dem letzten Wagen geht. [spur+1 list+1]
# karawane.1b a=1 wo=d
@ziel Führe die Karawane nach {O}, bevor das Wasser ausgeht.
Der Mann, der die Karawane bisher geführt hat, liegt unter einem Steinhaufen am Wegrand, und jemand hat ihm seinen Hut obenauf gelegt. „Vielleicht war es eine Schlange und vielleicht die Hitze“, sagt {A.titel}. „Ich will ehrlich zu dir sein, die Leute haben Angst, und wer Angst hat, der rechnet schlecht.“

Also rechnest du selbst und kommst auf vierzig Menschen, dreizehn Wagen und Wasser für sechs Tage, während es bis {O} noch acht Tage sind.
> Du nimmst den Hut und übernimmst die Führung.
: Er passt dir wie angegossen, was einige der Frauen dazu bringt, heimlich das Zeichen gegen Unglück zu machen, aber als du losgehst, folgen sie dir. [mut+1 A+1 uhr+1]
~A den Hut des Toten aufgesetzt und die Führung übernommen hast
> Du teilst das Wasser sofort ein, und zwar für alle gleich.
: Zuerst gibt es Streit, doch als die Leute sehen, dass du dir selbst immer zuletzt einschenkst, wird es still, und keiner beschwert sich mehr. [gnade+1 A+1]
> Du siehst dir an, was wirklich unter den Steinen liegt.
: Eine Schlange war es ganz sicher nicht, denn der Schnitt ist sauber und kommt von hinten, und du schichtest die Steine schnell wieder auf, bevor jemand dazukommt. [spur+2]
# karawane.2a a=2 wo=d img=P
Gegen Mittag erscheint am Horizont eine braune Linie, und kurz darauf ist aus ihr ein Sandsturm geworden, der die halbe Welt verschluckt. Während die Zugtiere sich hinlegen, schreit jemand, dass ein Kind fehlt.

Mitten in dem Toben bemerkst du {P}, das zwischen den Wagen umhergeht, als wäre dies ein gewöhnlicher Spaziergang. Man erzählt sich, es {P.tut}, und der Sturm macht ihm offenbar nichts aus.
> Du bindest dir ein Seil um den Bauch und gehst selbst hinaus.
: Du kannst die eigene Hand nicht mehr sehen, aber dann greift eine kleinere danach. Das Kind hatte die ganze Zeit nicht gerufen, weil ihm der Mund voller Sand war. [mut+2 A+1 gnade+1]
> Du bittest {P}, dir bei der Suche zu helfen.
: Es legt den Kopf schief und verschwindet, und als der Sturm endlich nachlässt, sitzt das Kind auf seinem Rücken und will gar nicht mehr herunter. [gnade+1 p~]
> Du lässt alle Wagen zu einem engen Ring zusammenschieben.
: Der Ring hält, und das Kind findet ihr anschließend unversehrt in einem Wasserfass, und erst dann fragt sich jemand, warum dieses Fass eigentlich leer ist. [spur+1 uhr+1 list+1]
# karawane.2b a=2 wo=d
Als abends alle um das Feuer sitzen, erzählt {H.titel} die Geschichte eines Königs, der sein eigenes Kind verkaufte, um damit einen Krieg zu bezahlen. Die Leute lachen an den richtigen Stellen, aber dir fällt auf, dass {H} dabei immer nur zu einem einzigen Wagen hinübersieht, nämlich zum letzten.

Später könnt ihr beide nicht schlafen, und jeder von euch weiß, dass der andere noch wach liegt.
> „Das war keine erfundene Geschichte, oder?“, fragst du leise.
: Lange kommt keine Antwort, und dann sagt {H}, dass du dich entscheiden müsstest, sobald du es weißt, und dass du deshalb lieber noch eine Nacht schlafen solltest. [spur+2 H+1]
> Du beobachtest {H}, als {H.er} aufsteht.
: {H.Er} schleicht zum letzten Wagen und schiebt ein Stück Brot unter der Plane hindurch, und etwas nimmt es, aber ob es eine Hand war oder eine Pfote, kannst du im Dunkeln nicht erkennen. [spur+2]
> Du erzählst auch eine Geschichte, und zwar von jemandem, der geholfen hat.
: Als du fertig bist, sagt eine ganze Weile niemand etwas, und {H} wischt sich über das Gesicht und behauptet, das müsse der Rauch gewesen sein. [H+2 gnade+1]
~H am Feuer die Geschichte von dem erzählt hast, der half
# karawane.2c a=2 wo=d
Auf dem Kamm der Düne erscheinen zwölf Reiter, und {G} kommt ihnen voran ganz gemächlich zu euch herunter, während {G.mon} nebenherläuft. „Ihr schuldet mir einen Wagen als Wegzoll“, ruft {G.er}, „und ich würde euch raten, den letzten zu nehmen, denn den vermisst ihr bestimmt am wenigsten.“

{A} ist kreidebleich geworden. „Gib {G.ihm} jeden, den {G.er} will“, flüstert {A.er} dir zu, „nur auf keinen Fall diesen einen.“
> Du überlässt {G.ihm} einen Wagen voller Stoffe.
: {G} lässt den Stoff durch die Finger gleiten und bedauert, dass ihr euch dann wohl noch einmal wiedersehen müsst, bevor {G.er} mit den anderen davonreitet. [spur+1 uhr-1 A+1]
> Du weigerst dich, überhaupt etwas herzugeben.
: {G} seufzt wie jemand, dessen Tag eigentlich sehr gut angefangen hatte, und schnippt dann einmal mit den Fingern, worauf {G.mon} losläuft. [k:G mut+1]
> Du fragst {G}, was sich in dem letzten Wagen befindet.
: „Das wisst ihr gar nicht?“, fragt {G} und hört zum ersten Mal auf zu lächeln. „Dann bewacht ihr da etwas, ohne zu wissen, vor wem ihr es beschützen müsst.“ [spur+2 list+1]
# karawane.2d a=2 wo=d
Euer Wasser ist aufgebraucht, als vor euch tatsächlich ein Brunnen auftaucht, neben dem eine uralte Frau auf einem Klappstuhl sitzt. „Ein Schluck kostet ein Geheimnis“, erklärt sie, „aber es muss eins sein, das ihr noch nie jemandem erzählt habt.“

Du siehst dich nach den vierzig durstigen Menschen um, die dir folgen, und stellst fest, dass jeder von ihnen plötzlich ein sehr nachdenkliches Gesicht macht.
> Du gehst als Erstes zu ihr und flüsterst ihr deins ins Ohr.
: Sie nickt, ohne zu lachen, und füllt dir den Eimer bis zum Rand, und als du ihn zurückträgst, fühlst du dich zugleich schwerer und leichter als vorher. [gnade+1 uhr-2 A+1]
> Du stellst dich so hin, dass du hören kannst, was {A} erzählt.
: Du verstehst nur ein einziges Wort, und zwar „verkauft“, aber die Alte füllt {A.ihm} den Becher daraufhin nur bis zur Hälfte. [spur+2 list+1]
> Du sagst ihr, dass man Durstige nicht bezahlen lassen darf.
: „Auf diesen Satz habe ich lange gewartet“, sagt sie, klappt den Stuhl zusammen und geht in die Wüste hinaus, und von da an gehört der Brunnen niemandem mehr. [mut+1 gnade+1 uhr-2]
# karawane.3a a=3 if=w1 wo=d img=B
@ziel Entscheide, ob du {B} abliefern willst.
In der Nacht ist die Plane gerissen, und nun siehst du endlich, was ihr da eigentlich bewacht. In einem mit Blei ausgeschlagenen Käfig, der so eng ist, dass es sich darin nicht umdrehen kann, liegt {B}, und an den Stäben hängt ein Zettel mit dem Namen eines Fürsten und einem Preis.

„Achthundert Silberstücke“, sagt {A}, {A.dem} dein Blick nicht entgangen ist, „und damit kann ich alle hier zwei Jahre lang ernähren. Du hast doch selbst mit den Kindern gespielt und weißt, wie dünn sie sind.“
> Du fragst, ob sich nicht irgendetwas anderes verkaufen ließe.
: {A} schüttelt den Kopf und sieht dann doch zu {B} hinüber. „Am Anfang habe ich ihm einen Namen gegeben“, sagt {A.er}, „und das war mein größter Fehler.“ [spur+1 A+1 gnade+1]
> Du öffnest den Käfig so weit, dass es sich umdrehen kann.
: Es dreht sich um, sehr langsam und sehr vorsichtig, und dabei gibt es einen Laut von sich, den du dein Leben lang nicht mehr vergessen wirst. [gnade+2 f:b]
> Du fragst, was der Fürst mit ihm vorhat.
: „Danach habe ich nicht gefragt“, sagt {A}, und erst nach einer ganzen Weile fügt {A.er} hinzu, dass das kein Versehen war. [spur+2]
# karawane.3b a=3 if=w2 wo=d
@ziel Beschütze, wen niemand sehen soll.
Weil dir die Sache mit dem letzten Wagen keine Ruhe lässt, schlägst du schließlich die Plane zurück und siehst ein Kind mit kurz geschorenen Haaren, das in einem Buch liest. „Du hast nicht angeklopft“, sagt es, ohne aufzublicken, und an seinem Hals hängt ein Siegel, das du von den Münzen des Landes kennst.

Als du dich umdrehst, steht {H} mit einem Messer in der Hand hinter dir. „Man hat mich angeheuert, um es zu töten“, sagt {H.er}, und die Spitze zeigt dabei zum Boden, „aber jetzt fahre ich schon seit neun Tagen mit, und es hat mir das Lesen beigebracht.“
> Du nimmst {H.ihm} das Messer aus der Hand.
: {H.Er} lässt es sich so widerstandslos abnehmen, als hätte {H.er} seit neun Tagen nur darauf gewartet, dass es endlich jemand tut. [H+2 i+dolch f:h]
~H {H.ihm} das Messer abgenommen hast, bevor es zu spät war
> Du fragst das Kind, was es sich wünscht.
: Es legt den Finger zwischen die Seiten und denkt nach, bevor es sich wünscht, dass niemand mehr seinetwegen sterben muss, und außerdem einen Hund. [gnade+1 f:hund]
> Du stellst dich zwischen die beiden und sagst gar nichts.
: Die Stille dauert so lange, dass das Kind in der Zwischenzeit umblättert, und irgendwann steckt {H} das Messer wieder ein. [mut+1 H+1 f:h]
# karawane.4a a=4 if=w1 wo=d img=G
Um die Mittagszeit ist {G} wieder da, und diesmal kommt {G.er} mit dreißig Reitern, mit Netzen und mit Haken. „Euer Fürst zahlt achthundert“, ruft {G.er}, „aber mir zahlt jemand zweitausend, damit er es nicht bekommt, und dafür werde ich notfalls auch unhöflich.“

Während die Fuhrleute nach Peitschen und Bratpfannen greifen, wirft sich {B} in seinem Käfig verzweifelt gegen die Wände.
> Du öffnest den Käfig.
: Für einen Augenblick steht {B} frei neben dir und könnte einfach davonlaufen, aber es bleibt, und {G} beginnt laut zu fluchen. [k:G f:los gnade+1 mut+1]
> Du stellst dich vor den Wagen, um ihn zu verteidigen.
: „Das tust du alles für achthundert Silberstücke?“, ruft {G}, aber du schüttelst den Kopf und zeigst auf die Kinder, die sich hinter dir unter den Wagen drängen. [k:G! mut+1 A+1]
> <wasser> Du bittest {W}, das trockene Flussbett zu füllen.
: Erst ist es nur ein Rinnsal, dann aber ein reißender Fluss, der die Reiter von euch trennt, und nur {G} hat es noch rechtzeitig herübergeschafft. [k:G b+1 uhr-1]
> Du versteckst dich unter dem letzten Wagen.
: Von dort siehst du nur Hufe, aber du hörst, wie {W} nach dir ruft, erst einmal und dann noch einmal, und als du endlich hervorkriechst, liegt es im Staub. [bad gefahr mut-1]
# karawane.4b a=4 if=w2 wo=d img=G
Es stellt sich heraus, dass außer {H} noch jemand mit einem solchen Auftrag in dieser Karawane mitgereist ist. {G} hat zehn Tage lang für euch alle gekocht, und zwar gar nicht schlecht, und steht jetzt mit {G.mon} auf dem letzten Wagen, sodass das Kind endlich sein Buch zuklappt.

„Es geht dabei nicht um dich“, sagt {G} beinahe entschuldigend zu ihm. „Du hast dich als Einziges immer für das Essen bedankt.“
> Du reißt {G} vom Wagen herunter.
: Ihr landet beide im Sand, und während du noch nach Luft schnappst, ist {G.mon} schon wieder auf den Beinen. [k:G! mut+1]
> <geist> Du bittest {W}, {G} zu zeigen, was aus diesem Kind einmal wird.
: Drei Atemzüge lang starrt {G} auf etwas, das niemand sonst sehen kann, und dann steigt {G.er} vom Wagen und geht ohne ein Wort in die Wüste hinaus. [f:ruhe b+1 G+1]
> Du überlässt es dem Kind, für sich zu sprechen.
: Es fragt, wie viel {G} dafür bekommt, und bietet das Doppelte an, zahlbar, wenn es groß ist, und gern auch schriftlich. {G} fängt an zu lachen und kann nicht mehr damit aufhören. [f:ruhe gnade+1 G+1 list+1]
> Du lässt {W} mitsamt dem Wagen losrennen.
: In der ersten Kurve kippt der Wagen um, und das Kind fällt zwar weich, aber es fällt leider auf {W}. [bad gefahr k:G!]
# karawane.5a a=5 if=w1 wo=o
Endlich liegen die Mauern von {O} vor euch, und im Schatten des Tores wartet bereits der Käufer, ein höflicher Mann mit einer schweren Kiste. {A} ist zwischen der Kiste und dem Wagen stehen geblieben, und hinter {A.ihm} warten schweigend die Fuhrleute, während ihre Kinder laut die Türme zählen.

„Ohne dich wären wir niemals angekommen“, sagt {A} zu dir, „und deshalb tue ich jetzt, was du für richtig hältst. Aber bitte sag etwas.“
> „Lass es frei“, sagst du, „wir finden einen anderen Weg.“
: {A} öffnet den Riegel selbst, und {B} geht an der Kiste vorbei, als wäre sie Luft. Am Abend kommt es noch einmal zurück und legt {A} einen Klumpen Gold vor die Füße, der so groß ist wie eine Faust. [f:g gnade+2 A+2 F:dank:A f:bandel]
~A am Tor von {O} die Freiheit vorgeschlagen hast
> „Nimm das Geld“, sagst du leise, „und heute Nacht holen wir es wieder zurück.“
: Es ist ein wirklich schlechter Plan, und trotzdem gelingt er, und um Mitternacht rennt ihr alle lachend in verschiedene Richtungen davon. [f:g list+2 s+8 A+1 F:rache]
> „Verkauf es“, sagst du, „die Kinder brauchen etwas zu essen.“
: Die Kiste wechselt den Besitzer und der Wagen auch, und die Kinder bekommen an diesem Abend Fleisch. {B} sieht bis zuletzt nur dich an, bis das Tor hinter ihm zufällt. [f:h s+10 gnade-2 A-1]
# karawane.5b a=5 if=w2 wo=o
Kurz vor {O} teilt sich der Weg. Auf der linken Seite wartet eine Abordnung in Samt mit einer kleinen Krone auf einem Kissen, und auf der rechten geht es zu einem Hof, auf dem {H.sein}e Schwester lebt, mit Hühnern und, wie {H} ganz beiläufig erwähnt hat, mit einem Hund.

Das Kind sieht dich an. „Du musst es entscheiden“, erklärt es dir ernsthaft, „denn wenn ich es sage, dann ist es ein Befehl.“
> Du zeigst nach rechts.
: Die Abordnung in Samt wartet noch bis zum Abend, während der Hund auf dem Hof schon einen neuen Namen hat und das Kind zum ersten Mal in seinem Leben schmutzige Knie. [f:g gnade+2 H+2 F:dank:H F:geheim]
~H nach rechts gezeigt hast
> Du zeigst nach links.
: Das Kind nickt, streicht sich den Kragen glatt und wirkt mit einem Mal sehr alt. „Dann werde ich mir Mühe geben, darin gut zu sein“, sagt es, und du glaubst ihm. [f:g mut+1 i+wappen wf:kindkoenig]
> „Das ist nicht meine Entscheidung“, sagst du.
: „Doch, das war sie“, sagt das Kind und geht allein nach links, ohne sich noch einmal umzudrehen und zum ersten Mal auch, ohne sich zu bedanken. [f:h list+1 H-2 s+6]
# karawane.6a a=6 if=f:g wo=o
Eine Karawane löst sich nie in einem bestimmten Augenblick auf, sondern einer nach dem anderen hebt die Hand und biegt in eine Gasse ab, bis du schließlich allein neben dem dreizehnten Wagen stehst. Er ist leer, und unter der flatternden Plane riecht es nach Sommer.

Auf dem Kutschbock hat jemand den Hut für dich zurückgelassen, den ihr den ganzen Weg über dabeihattet.
> Du setzt ihn auf.
: Er passt dir noch immer, und im Hutband findest du einen Zettel, auf dem vierzig Leute unterschrieben haben, die meisten von ihnen mit einem Kreuz. [mut+1 i+kompass]
> Du beschließt, heute im leeren Wagen zu übernachten.
: Du schläfst so tief wie lange nicht mehr, und neben dir läuft {W} im Traum und gibt vor lauter Glück einen Laut von sich, den du noch nie gehört hast. [hh b+1]
> <f:bandel,platz> Du kletterst zu {B} hinauf, das auf dem Dach des Wagens liegt.
: Es hätte die ganze Welt haben können und hat sich für einen alten Karren entschieden, und wie es aussieht, hat es sich dabei auch für dich entschieden. [B+]
# karawane.6b a=6 if=!f:g wo=o
Man zahlt dir mehr aus, als vereinbart war, und das ist noch nie ein gutes Zeichen gewesen. {A} sieht an dir vorbei, während {A.er} die Münzen zählt, und als {A.er} sich einmal verzählt, fängt {A.er} lieber noch einmal ganz von vorne an, als mit dir zu reden.

Drüben am Tor steht der dreizehnte Wagen, und jemand ist gerade dabei, ihn mit viel Wasser auszuspülen.
> Du nimmst das Geld und steckst es ein.
: Es liegt schwer und kalt in deiner Tasche, und es wird für lange Zeit reichen, wenn du es über dich bringst, davon etwas auszugeben. [s+7]
> Du verteilst das Geld an die Fuhrleute.
: Sie nehmen es, ohne dir in die Augen zu sehen, nur das jüngste Kind schenkt dir dafür den schönsten Stein, den es auf der ganzen Reise gefunden hat. [gnade+2 i+kristall]
> Du folgst der Spur des anderen Wagens, wenigstens bis zum Fluss.
: Dort verliert sie sich, und am anderen Ufer brennt ein einziges Licht, das genau in dem Moment ausgeht, in dem du hinübersiehst. [F:geheim mut+1]

// ===== TRAUM =====
# traum.1a a=1 wo=o
@ziel Genieß den guten Tag. Etwas anderes ist nicht zu tun.
Es ist der schönste Morgen deines Lebens, und in {O} riecht es nach frischem Brot. Alle Leute grüßen dich mit deinem Namen, als würdest du schon immer hier wohnen, und {A.titel} hat dir sogar einen Platz in der Sonne freigehalten. „Da bist du ja endlich“, sagt {A.er}, „wir haben schon ohne dich angefangen zu lachen.“

Ein paar Schritte weiter liegt {W} vor der Tür eines kleinen Hauses, und auf dem Schild neben dieser Tür steht dein Name.
> Du setzt dich zu den anderen in die Sonne.
: Es ist genau richtig warm, und das bleibt es auch den ganzen Tag, bis dir am Abend auffällt, dass die Sonne sich seit dem Morgen nicht bewegt hat. [spur+1 A+1 hh]
> Du gehst hinüber und siehst dir das Haus an.
: Jedes Zimmer ist so, wie du es dir immer gewünscht hast, und das gilt auch für das eine, von dem du noch nie jemandem erzählt hast. [spur+1 uhr+1]
> Du fragst, wie du eigentlich hierhergekommen bist.
: „Zu Fuß, nehme ich an“, sagt {A}, und alle lachen darüber, was sehr schön klingt und nur ein klein wenig zu lange dauert. [spur+2]
# traum.1b a=1 wo=o
@ziel Finde heraus, warum hier niemand traurig ist.
Alle Reisenden, die aus {O} kommen, lächeln vor sich hin, und kaum bist du selbst dort, verstehst du auch, warum. Auf dem Platz tanzt eine alte Frau mit ihrem Mann, und du brauchst eine Weile, bis dir einfällt, woher du ihn kennst, denn du bist auf seiner Beerdigung gewesen.

„Schön, dass du kommen konntest“, sagt {A.titel} und legt dir eine Hand auf den Arm. „Für dich ist auch jemand da.“ Auf der Bank, auf die {A.er} zeigt, sitzt jemand mit dem Rücken zu dir, und diesen Rücken würdest du überall erkennen.
> Du gehst hin und setzt dich dazu.
: Ihr redet, bis überall die Lichter ausgehen, und es ist alles so, wie es damals hätte sein sollen. Nur {W} hält die ganze Zeit Abstand und knurrt leise. [f:bank gnade+1 uhr+1]
> Du bleibst stehen, wo du bist.
: Der Mensch auf der Bank dreht sich nicht um, sondern wartet nur, und du hast das Gefühl, dass er damit niemals aufhören wird. [spur+1 mut+1]
> Du siehst zu {W} hinunter, um dich zu vergewissern.
: Dabei bemerkst du, dass {W} nur einen Schatten hat, während alle anderen hier zwei werfen, und du siehst schnell wieder hoch, bevor es jemandem auffällt. [spur+2 b+1]
# traum.2a a=2 wo=o
In der Bäckerei haben sie dein Lieblingsgebäck, aber als du hineinbeißt, schmeckt es nach überhaupt nichts. Erst als du ganz fest daran denkst, wie es eigentlich schmecken müsste, schmeckt es auf einmal genau so.

Du siehst auf und bemerkst, dass der Bäcker sich nicht mehr bewegt hat, seit du ihn nicht mehr angesehen hast, und jetzt, wo du hinsiehst, lächelt er sofort weiter.
> Du denkst zur Probe an Salz und beißt noch einmal ab.
: Es schmeckt nach Salz, und als du an Erde denkst, schmeckt es nach Erde, doch dann fällt dir deine Mutter ein, sodass du das Gebäck weglegen musst. [spur+2]
> Du beugst dich über die Theke und siehst dahinter.
: Dort ist überhaupt nichts, nicht einmal eine Wand, und aus diesem Nichts hörst du es leise und sehr gleichmäßig atmen. [spur+2 mut+1]
> Du sagst ihm höflich, dass etwas mit dem Gebäck nicht stimmt.
: „Oh“, sagt der Bäcker und hat für einen Augenblick kein Gesicht mehr. Dann fragt er freundlich, ob er es noch einmal versuchen soll. [spur+1 gnade+1 uhr+1]
# traum.2b a=2 wo=o
Am Rand des Platzes sitzt ein Mann, der als Einziger in ganz {O} schmutzig ist und sich lange Reihen von Strichen in den Arm geritzt hat. „Sieh mich nicht so an“, murmelt er, „denn wenn man hier zu lange angesehen wird, dann wird man nett.“

Unter dem Tisch schiebt er dir einen Zettel zu, den du von nun an jeden Morgen lesen sollst, auch wenn du dann glauben wirst, dass ihn jemand anderes geschrieben hat.
> Du faltest den Zettel auf und liest ihn.
: „Wach auf“, steht darauf, „denn dir ist kalt, und {W} liegt auf dir“, und es besteht kein Zweifel daran, dass das deine eigene Handschrift ist. [spur+3]
> Du fragst ihn, wie lange er schon hier ist.
: „Es ist noch immer der erste Tag“, sagt er, und du beginnst, die Striche auf seinem Arm zu zählen, und hörst bei vierhundert damit auf. [spur+2 gnade+1]
> Du nimmst seine Hand.
: Sie ist eiskalt und fühlt sich echter an als alles, was du heute berührt hast. Am nächsten Tag sitzt er lachend bei den anderen in der Sonne und kennt dich nicht mehr. [gnade+1 spur+1 uhr+1]
# traum.2c a=2 wo=o
Heute hat {V.titel} Geburtstag, und wenn du richtig mitgezählt hast, ist es schon das vierte Mal. „Ich weiß, dass es nicht echt ist“, flüstert {V.er} dir zu, während {V.er} den Kuchen anschneidet, dessen Kerzen niemals kleiner werden, „ich habe es vom ersten Tag an gewusst.“

{V.Er} lächelt in die Runde und spricht dabei weiter durch die Zähne. „Da draußen habe ich niemanden, und hier backen sie mir einen Kuchen. Bitte mach es nicht kaputt.“
> Du versprichst {V.ihm}, nichts zu verraten.
: {V} drückt dir unter dem Tisch dankbar die Hand, und das Stück Kuchen, das du bekommst, ist mit Abstand das größte. [V+2 f:versprochen gnade+1]
~V {V.ihm} den Geburtstag gelassen hast
> „Da draußen hättest du mich“, sagst du.
: Das Messer bleibt mitten im Kuchen stecken, und während {V} dich noch anstarrt, geht zum ersten Mal eine der Kerzen aus. [V+1 spur+2 mut+1]
> Du beugst dich vor und pustest alle Kerzen auf einmal aus.
: Für die Dauer eines Lidschlags ist es vollkommen dunkel, und in dieser Dunkelheit hörst du hundert Menschen im Schlaf atmen. [spur+3 V-1]
# traum.2d a=2 wo=o
Du willst wissen, wie weit {O} eigentlich reicht, und gehst so lange geradeaus, bis es hinter dem letzten Haus einfach aufhört, so wie ein Bild am Rand der Leinwand. Als du die Hand über diesen Rand hinausstreckst, wird sie kalt und nass, denn auf der anderen Seite schneit es.

„Komm lieber wieder zurück“, sagt {A} freundlich, {A.der} auf einmal hinter dir steht, obwohl du keine Schritte gehört hast.
> Du steckst den Arm bis zur Schulter hinein.
: Etwas Raues und Warmes leckt dir über die Finger, und du weißt sofort, dass es {W} ist, obwohl {W} doch hier drinnen neben dir steht. [spur+3 b+1]
> Du gehst mit {A} zurück in die Sonne.
: Sie ist noch immer genau richtig warm, und während {A} sich bei dir unterhakt, hältst du die nasse Hand vorsichtshalber hinter deinem Rücken versteckt. [spur+1 list+1 uhr+1]
> Du fragst, was mit denen geschieht, die gehen wollen.
: „Bisher ist noch nie jemand gegangen“, sagt {A}, und es klingt nicht wie eine Drohung, sondern so, als täten {A.ihm} diese Leute schon jetzt leid. [spur+2]
# traum.3a a=3 if=w1 wo=o img=B
@ziel Weck {B}, oder überrede es, euch gehen zu lassen.
Unter dem Brunnen von {O} gibt es eine Treppe, und obwohl das unmöglich ist, führt sie nach oben. An ihrem Ende findest du in einem Raum ohne Wände {B}, zusammengerollt und tief im Schlaf, und hinter seinen Lidern bewegt sich die ganze Stadt.

Daneben steht {A}, diesmal ohne zu lächeln. „Es hat euch alle halb erfroren im Schnee gefunden“, sagt {A.er}, „und weil es euch nicht anders helfen konnte, wollte es, dass ihr es wenigstens schön habt.“
> Du fragst {A}, wer {A.er} dann eigentlich ist.
: „Ich bin das, was es sich unter Freundlichkeit vorstellt“, sagt {A} und sieht dich dabei beinahe schüchtern an. „Habe ich es denn gut gemacht?“ [spur+1 gnade+1 A+1]
> Du fragst, wie viele von euch noch zu retten sind.
: {A} scheint etwas zu zählen, das du nicht sehen kannst. „Wenn ihr heute noch geht, dann sind es die meisten“, sagt {A.er}, „aber morgen werden es weniger sein.“ [spur+2 uhr+1]
> Du setzt dich neben {B} auf den Boden.
: Im Schlaf rückt es näher an dich heran, und für einen Moment siehst du dich so, wie es dich sieht, nämlich klein und kalt und sehr tapfer. [gnade+1 f:b]
# traum.3b a=3 if=w2 wo=o
@ziel Finde heraus, wessen Traum das ist.
In dem kleinen Haus mit deinem Namen findest du am Ende dich selbst. Du sitzt dort am Fenster, ein wenig älter und ein wenig ruhiger, und trinkst Tee. „Setz dich doch“, sagt das andere Du, „ich habe das alles hier gemacht, das heißt, eigentlich haben wir es gemacht.“

Auf dem Tisch steht ein leeres Fläschchen, und das andere Du dreht es zwischen den Fingern. „Du warst so müde, dass du vergessen wolltest“, sagt es, „und jemand hat dir etwas dafür gegeben.“
> Du fragst, was du so dringend vergessen wolltest.
: Das andere Du warnt dich, dass du dann ganz umsonst bezahlt hättest, und erzählt es dir schließlich doch, und danach bleibst du lange sitzen, ohne etwas zu sagen. [spur+3]
> Du fragst, wo {W} ist.
: Es sieht aus dem Fenster in den Schnee. „Das ist das Einzige, was ich nicht hinbekommen habe“, sagt es, „denn es wollte einfach nicht hereinkommen. Es liegt draußen auf uns und hält uns warm.“ [b+2 spur+2]
> Du schlägst dem anderen Du die Tasse aus der Hand.
: Sie zerspringt, noch bevor sie den Boden erreicht, und das andere Du betrachtet die Scherben beinahe wehmütig und stellt fest, dass ihr früher immer so gewesen seid. [mut+2 spur+1]
# traum.4a a=4 if=w1 wo=o
Als du die Treppe wieder herunterkommst, haben sich alle auf dem Platz versammelt, hundert lächelnde Menschen, die sich an den Händen halten. „Bleib doch“, bitten sie dich im Chor, und sie tun dir überhaupt nichts dabei, sie stehen nur so warm und so dicht um dich herum, dass deine Beine schwer werden.

Über euch hat der Himmel genau dieselbe Farbe wie die Lider von {B}, und du weißt, dass du jetzt nicht einschlafen darfst.
> Du rufst die Namen der Schlafenden, so laut du nur kannst.
: Mit jedem Namen verschwindet ein Lächeln, und ein Mensch reißt die Augen auf, bis sich dir der Traum selbst in den Weg stellt. [k:B! mut+1 f:namen]
> Du rufst nach {W}, und zwar nach dem echten.
: Von irgendwo über dem Himmel antwortet es dir, und dann läuft ein Riss durch das Blau, und ein Gesicht schiebt sich hindurch, das du unter Tausenden erkennen würdest. [f:ruhe b+2 mut+1]
> <klang> Du lässt {W} ein Lied anstimmen, das wehtut.
: Es ist kein schönes Lied, aber es ist ein wahres, und einer nach dem anderen lassen die Leute die Hände los und fangen an zu weinen. [f:ruhe b+1 gnade+1]
> Du setzt dich einen Moment hin, bis die Beine wieder leichter sind.
: Es ist wirklich nur ein Moment, aber draußen im Schnee hört in dieser Zeit jemand auf, dir das Gesicht zu lecken. [bad gefahr uhr+2]
# traum.4b a=4 if=w2 wo=o
„Du kannst jederzeit gehen“, sagt das andere Du, „aber dann musst du auch alles wieder mitnehmen, jeden einzelnen Tag.“ Damit öffnet es eine Tür, und dahinter steht dicht an dicht, was du vergessen wolltest, und ganz vorne wartet {G} mit {G.mon}.

„Erkennst du mich denn noch?“, fragt {G}, und du wünschst dir für einen Augenblick, du könntest Nein sagen.
> Du stellst dich {G.ihm} und allem, was dahinter wartet.
: „Darauf habe ich so lange gewartet“, sagt das andere Du leise und tritt zur Seite, um dir Platz zu machen. [k:G! mut+2]
> Du bittest sie herein, einen nach dem anderen.
: Es sind sehr viele, und du bietest jedem von ihnen einen Stuhl an, und als das Haus voll ist, merkst du, dass du zum ersten Mal richtig darin atmen kannst. [f:ruhe gnade+2]
> <heil> Du lässt {W} den Vortritt.
: {W} geht zu dem, der von allen am schlimmsten aussieht, und legt sich ihm auf die Füße, und da wird er immer kleiner, bis er nur noch ein Kind ist. [f:ruhe b+1 gnade+1]
> Du schlägst die Tür wieder zu.
: Sie lässt sich nicht mehr schließen, und hinter dir im Schnee wird der Atem, der dich die ganze Zeit gewärmt hat, langsam flacher. [bad gefahr]
# traum.5a a=5 if=w1 wo=o
{B} öffnet die Augen und sieht dich an wie jemand, der etwas Schönes gebastelt hat und nun merkt, dass es nicht passt. Um euch herum löst sich {O} auf, ein Dach nach dem anderen, so wie Zucker im Tee.

Die Leute stehen halb wach auf dem Platz, und während einige dich ansehen, als hättest du sie gerettet, hält die alte Frau ihren Mann fest umklammert und schüttelt den Kopf.
> Du weckst sie alle, auch die, die nicht wollen.
: Der Schrei der alten Frau wird dich noch lange verfolgen, aber draußen im Schnee schlagen achtundneunzig Menschen die Augen auf, und sie ist eine davon. [f:g mut+1 V-1 F:geheim]
> Du weckst nur diejenigen, die geweckt werden wollen.
: Sechsundachtzig von ihnen gehen durch den Schnee nach Hause, und die zwölf, die lächelnd liegen bleiben, deckst du zu, so gut du kannst. [f:g gnade+2 V+1 f:bandel]
~V {V.ihn} selbst hast wählen lassen
> Du bittest {B}, es noch einmal zu versuchen, nur für dich.
: Die Sonne geht wieder auf, und es ist genau richtig warm. Als du irgendwann doch erwachst, fehlen dir ein ganzer Winter und das Gefühl in zwei Fingerspitzen. [f:h hh uhr+1 gnade-1]
# traum.5b a=5 if=w2 wo=o
Der Tee ist inzwischen kalt geworden, und das andere Du sieht nun noch müder aus als du. „Eine Sache musst du noch wissen“, sagt es. „Einer von uns beiden muss hierbleiben und auf das aufpassen, was wehtut, denn sonst kann der andere nicht aufwachen.“

Es zuckt mit den Schultern und versucht ein Lächeln. „Ich kann das gern übernehmen, schließlich habe ich es ja schon die ganze Zeit getan.“
> „Nein“, sagst du, „wir gehen entweder beide oder gar nicht.“
: Das andere Du lacht überrascht auf, und als ihr vor der Tür steht, stellt ihr fest, dass ihr nur zu zweit hindurchpasst, wenn ihr euch sehr festhaltet. [f:g gnade+2 mut+1 alle+1]
> Du bedankst dich bei ihm und gehst.
: „Besuch mich manchmal im Schlaf“, ruft es dir nach, „und bring dann Kuchen mit!“ Als du aufwachst, ist dein Gesicht nass, und das liegt nicht am Schnee. [f:g gnade+1 F:geheim]
> Du setzt dich hin und lässt es an deiner Stelle gehen.
: Jemand mit deinem Gesicht wacht im Schnee auf, streckt sich und nimmt {W} mit, und es dauert sehr lange, bis {W} ihm wieder vertraut. [f:h list+1 b-2 wf:tausch]
# traum.6a a=6 if=f:g wo=d
Du liegst im Schnee, in echtem, grauem, elendem Schnee, und dir tun die Finger weh und der Rücken auch. {W} liegt schwer auf deiner Brust und leckt dir so energisch über das Gesicht, dass du lachen musst, obwohl es furchtbar riecht, denn etwas Besseres hast du noch nie gerochen.

Um dich herum setzen sich nach und nach auch die anderen auf, und während einer noch leise vor sich hin flucht, teilt eine Frau schon ihr Brot mit allen.
> Du nimmst dir ein Stück von dem Brot.
: Es ist hart und schmeckt nach nichts anderem als nach Brot, und deshalb kaust du es so langsam, wie du nur kannst. [h alle+1 A+1]
> Du hältst {W} fest und sagst gar nichts.
: Drei Tage lang hat es nichts gefressen, um dich warm zu halten, und es würde überhaupt nicht verstehen, wenn du ihm erklären wolltest, dass du ihm dafür etwas schuldest. [b+2 gnade+1]
~W hat dich drei Tage lang im Schnee gewärmt
> <platz> Du drehst dich zu {B} um, das verlegen im Schnee sitzt.
: „Es war ja gut gemeint“, sagst du, und da rückt es vorsichtig näher, und du stellst fest, dass es im Wachen sehr viel kleiner ist als in deinem Traum. [B+ gnade+1]
# traum.6b a=6 if=!f:g wo=d
Du bist wach, und das hast du gründlich überprüft, denn der Schnee ist kalt, das Brot ist hart, und die Leute sind unfreundlich. Trotzdem bleibst du seitdem an jeder Bäckerei stehen und beißt in irgendetwas hinein, nur um ganz sicherzugehen.

{W} geht wieder neben dir her, und manchmal, wenn du glaubst, dass es niemand merkt, zählst du seine Schatten.
> Du kneifst dich in den Arm.
: Es tut weh, aber auf dem Weiterweg fällt dir ein, dass das genau genommen überhaupt nichts beweist. [mut+1]
> Du fragst {W}, ob das hier alles echt ist.
: {W} beißt dich in die Hand, nicht besonders fest, aber doch so, dass du es als ein Ja verstehen kannst. [b+1]
> Du liest noch einmal den Zettel in deiner Tasche.
: „Wach auf“, steht dort in deiner Handschrift, und als du ihn umdrehst, findest du auf der Rückseite noch zwei Wörter, nämlich „Oder nicht“. [F:geheim list+1 i+spiegel]

// ===== PAKT =====
# pakt.1a a=1 wo=o img=B
@ziel Finde heraus, wer in deinem Namen unterschrieben hat.
Auf den Stufen vor dem Wirtshaus wartet {B} auf dich, und zwar mit der Geduld von jemandem, der noch nie zu spät gekommen ist. Zwischen seinen Pfoten liegt ein elf Jahre alter Vertrag, und als du dich darüberbeugst, erkennst du ganz unten deine eigene Unterschrift.

„Du hast noch drei Nächte Zeit“, übersetzt {A.titel} für dich, sichtlich ohne Freude an dieser Aufgabe, „und danach holt es sich, was hier geschrieben steht.“
> Du liest nach, was du damals versprochen hast.
: „Was mir am nächsten geht“, steht dort, und unwillkürlich siehst du zu {W} hinüber, das deinen Blick erwidert und sich freut, weil es von alldem nichts weiß. [spur+2]
> Du bestreitest, dass das deine Unterschrift ist.
: Da legt {B} eine Pfote auf das Papier, und die Tinte leuchtet auf, und gleichzeitig beginnt deine Hand zu kribbeln, sodass {A} nur die Augenbrauen hebt. [spur+1 mut+1]
> Du fragst, was du denn dafür bekommen hast.
: „Dich selbst“, sagt {A}, nachdem {A.er} es zweimal gelesen hat. „Hier steht nämlich, dass du damals tot warst, wenn auch nur für ungefähr eine Stunde.“ [spur+2 uhr+1]
# pakt.1b a=1 wo=o
@ziel Hilf {A}, oder rette dich selbst.
{A.titel} hat drei Türen mit Eisen verstärken lassen und trinkt nur noch Wasser, das {A.er} selbst geschöpft hat. „Du schuldest mir noch einen Gefallen“, sagt {A.er}, anstatt dich zu begrüßen, „denn in jener Winternacht am Pass habe ich dir mein Pferd gegeben, daran wirst du dich doch erinnern.“

Dann legt {A.er} dir einen alten Vertrag hin, in dem von {B} die Rede ist und von einer Frist, die in drei Nächten abläuft. „Ich möchte, dass du an meiner Stelle dorthin gehst.“
> Du fragst, was {A.er} diesem Wesen versprochen hat.
: „Mein Lachen“, sagt {A}. „Ich habe das damals für einen Scherz gehalten.“ Dabei verzieht {A.er} keine Miene, und du begreifst, dass {A.er} es wohl schon jetzt nicht mehr kann. [spur+2 A+1]
> Du sagst zu, weil es wirklich ein gutes Pferd war.
: {A} greift nach deiner Hand und will sie überhaupt nicht mehr loslassen, und für einen Moment sieht {A.er} aus, als wäre alles schon überstanden. [A+2 gnade+1 f:zugesagt]
~A für {A.ihn} eingestanden bist, wegen eines Pferdes
> „Ich kann mich an kein Pferd erinnern“, sagst du.
: {A} blickt zu Boden und gibt zu, dass es einen Versuch wert gewesen sei, denn in Wahrheit gab es nie ein Pferd, sondern immer nur diese Angst. [spur+1 list+1 A-1]
# pakt.2a a=2 wo=o
In dieser Nacht kann {W} nicht schlafen, und als du dich aufsetzt, weißt du auch, warum, denn auf dem Fensterbrett sitzt {B} mit dem Vertrag im Maul. Man erzählt sich zwar, es {B.tut}, aber bisher hat dir niemand gesagt, wie einsam es dabei aussieht.

Es tut euch nichts, sondern sieht nur zu, wie ihr miteinander umgeht, und als du nach dem Fenster greifst, legt es fragend den Kopf schief.
> Du lässt das Fenster offen und legst dich wieder hin.
: Gegen Morgen liegt es am Fußende deines Bettes, und der Vertrag, der danebenliegt, ist an den Ecken schon ein wenig zerkaut. [gnade+1 f:b spur+1]
> Du versuchst, mit ihm zu verhandeln.
: Du zählst ihm alles auf, was du besitzt, und es hört geduldig zu, nur bei dem Wort „Silber“ muss es gähnen. [list+1 spur+1]
> Du schließt das Fenster und stellst einen Stuhl davor.
: Als du am Morgen aufwachst, sitzt es auf genau diesem Stuhl, und zwar auf der Innenseite. [mut+1 uhr+1]
# pakt.2b a=2 wo=o
In {O} gibt es jemanden, der sich mit Verträgen auskennt, die man besser nicht unterschrieben hätte, und das ist {V.titel}. „Irgendwo findet sich immer eine Lücke“, sagt {V.er} und fährt mit der Lupe über die Zeilen. „Hier steht zum Beispiel nicht, wie lange dir etwas schon nahe sein muss.“

{V.Er} legt die Lupe weg und sieht dich ernst an. „Du könntest also einfach dafür sorgen, dass dir am Ende der Frist überhaupt nichts mehr nahesteht.“
> Du fragst, wie andere Leute dieses Problem gelöst haben.
: {V} zeigt auf eine Reihe von Bildern an der Wand, und auf allen sitzt ein Mensch allein an einem Tisch. „Sie leben noch“, sagt {V}, „jedenfalls wenn man es genau nimmt.“ [spur+1 gnade+1]
> Du verlangst, dass {V.er} eine andere Lücke findet.
: „Du könntest auch etwas Falsches lieben“, überlegt {V}, „einen Stein zum Beispiel, nur müsstest du dabei schon sehr überzeugend sein.“ [spur+1 list+1 f:stein]
> <s6> Du bezahlst {V}, damit du die erste Fassung sehen darfst.
: Sie steckt hinter einem der Bilderrahmen, und darin gibt es einen letzten Satz, der in deinem Vertrag fehlt: „Oder es bleibt aus freien Stücken.“ [s-6 spur+3]
# pakt.2c a=2 wo=d
Du suchst die Kreuzung auf, an der damals alles unterschrieben wurde, und triffst dort {G}, {G.der} im Staub sitzt und Kreise zieht. „Meine Frist läuft heute ab“, sagt {G.er}, „aber ich habe gelesen, dass man eine Schuld weitergeben kann, wenn man jemanden findet, der stärker ist als man selbst.“

Damit steht {G.mon} auf, und {G} versichert dir, dass es {G.ihm} wirklich leidtut, und das Schlimme daran ist, dass du {G.ihm} glaubst.
> Du machst dich bereit, dich zu verteidigen.
: „Danke“, sagt {G} seltsamerweise, und es klingt wie bei jemandem, der lieber verliert, als einfach aufzugeben. [k:G mut+1]
> Du fragst {G}, was {G.er} versprochen hat.
: „Den Namen meiner Tochter“, sagt {G}, „und ich habe ihn schon fast vergessen, dabei ist sie erst sechs.“ Also schreibt ihr ihn gemeinsam auf, dreißigmal, auf alles, was ihr bei euch habt. [gnade+2 G+2 spur+1]
~G den Namen {G.sein}er Tochter aufgeschrieben hast
> Du gehst einfach weiter.
: {G} ruft dir noch etwas hinterher und dann nichts mehr, und als du dich endlich doch umdrehst, ist an der Kreuzung nur noch der Kreis zu sehen. [list+1 gnade-1 uhr+1]
# pakt.2d a=2 wo=o
Weil du ohnehin nicht schlafen kannst, gehst du in die Kirche von {O}, wo für jeden dieser Verträge eine Kerze brennen soll, und tatsächlich findest du deine, es ist die kleinste von allen. Eine Frau mit rußigen Händen wechselt gerade die Dochte. „Es ist nicht böse“, sagt sie, „es versteht nur nicht, warum wir ihm immer Dinge versprechen, die wir gar nicht hergeben wollen.“

Dann hält sie dir ein Streichholz hin. „Die da“, sagt sie und nickt zu deiner Kerze hinüber, „hat vor elf Jahren deine Mutter angezündet.“
> „Meine Mutter?“, fragst du.
: „Sie hat sehr geweint“, sagt die Frau, „und dann hat sie deine Hand genommen und dir beim Unterschreiben geholfen, denn du warst ja schon ganz kalt.“ [spur+3 gnade+1]
> Du zündest eine zweite Kerze an und stellst sie daneben.
: Die Flammen neigen sich zueinander, bis nur noch eine daraus geworden ist, und die Frau nickt, als hättest du gerade etwas sehr Kluges getan. [gnade+1 uhr-1 b+1]
> Du pustest deine Kerze aus.
: Dein Herz setzt für einen ganzen Schlag aus, und die Frau zündet sie so hastig wieder an, dass sie sich dabei verbrennt. „Das machst du nie wieder“, sagt sie. [spur+1 mut+1 uhr+1]
# pakt.3a a=3 if=w1 wo=o
@ziel Bezahle, was du schuldest, ohne {W} zu verlieren.
Während du in der Kirche von {O} vor den Kerzen sitzt, fällt dir alles wieder ein, das Eis auf dem Fluss und das Loch darin und deine Mutter, die am Ufer schrie. Es war {B}, das dich damals herausgezogen hat, und es hat dafür überhaupt nichts verlangt. Den Vertrag hat deine Mutter geschrieben, weil sie sich nicht vorstellen konnte, dass so etwas umsonst sein sollte.

„Was mir am nächsten geht“, hat sie eingetragen und damit sich selbst gemeint, und ein Jahr später ist sie gestorben.
> „Dann ist die Schuld doch längst bezahlt“, sagst du in die leere Kirche.
: Von irgendwo oben im Gebälk antwortet dir ein Laut, der wie ein Schluchzen klingt, und du begreifst, dass es sie gemocht haben muss. [spur+1 f:bezahlt]
> Du fragst dich laut, warum es dann erst jetzt gekommen ist.
: {A} beugt sich noch einmal über den Text und wird rot. „Hier steht gar nicht, dass es etwas holt“, sagt {A.er}, „hier steht, dass es dich besucht. Ich habe es falsch übersetzt.“ [spur+2 A-1 f:besuch]
> Du musst dich setzen, weil dir die Beine nachgeben.
: {W} schiebt sich unter deinen Arm, denn von Verträgen versteht es zwar nichts, aber es merkt immer, wie schwer du gerade zu tragen hast. [b+1 gnade+1]
# pakt.3b a=3 if=w2 wo=o
@ziel Entscheide, wer für {A} bezahlt.
Im Kamin von {A.sein}em Zimmer findest du die Reste von sieben weiteren Verträgen, und auf jedem steht unter {A.sein}em Namen noch ein zweiter. Sieben Menschen sind also schon an {A.sein}er Stelle gegangen. „Der letzte davon war mein Bruder“, sagt {A}, {A.der} in der Tür steht und dir vermutlich schon länger zusieht.

„Ich lebe seit hundertvierzig Jahren“, fährt {A.er} fort, „und jedes Mal, wenn die Frist abläuft, finde ich jemanden, der mir etwas schuldet oder es wenigstens glaubt.“
> Du fragst, ob {A.er} davon nicht müde ist.
: {A} öffnet den Mund, um zu lügen, und setzt sich dann einfach hin. „Du hast keine Vorstellung davon, wie müde“, sagt {A.er}. [gnade+1 A+1 spur+1]
~A gefragt hast, ob {A.er} nicht müde ist
> Du liest die sieben Namen laut vor.
: Bei jedem davon zuckt {A} zusammen, und beim siebten hält {A.er} sich die Ohren zu, wie es sonst nur Kinder tun. [mut+1 A-1 spur+1]
> Du fragst, wie man einen solchen Vertrag aufsetzt.
: {A} mustert dich eine Weile und beginnt es dir dann tatsächlich zu erklären, und du schämst dich dafür, wie aufmerksam du zuhörst. [list+2 gnade-1 f:lehre]
# pakt.4a a=4 if=w1 wo=d img=B
In der dritten Nacht stehst du wie verabredet an der Kreuzung, und {B} kommt mit dem Vertrag. Es ist aber nicht allein, denn hinter dir tritt {G} mit {G.mon} aus der Dunkelheit und stellt einen Sack voller Eisen ab. „Wenn man so ein Ding erst einmal gefangen hat“, sagt {G}, „dann kann man jeden Vertrag der Welt schreiben.“

{B} weicht nicht zurück, sondern sieht nur dich an, als wäre es ihm wichtiger, was du jetzt tust, als was mit ihm geschieht.
> Du stellst dich vor {B}.
: „Es ist hier, um dich zu holen!“, ruft {G} fassungslos. „Kann schon sein“, sagst du, und {W} stellt sich ohne zu zögern neben dich. [k:G! mut+1 gnade+1 f:vor]
> <list> Du lässt {W} unbemerkt den Sack mit dem Eisen leeren.
: Als {G} hineingreift, findet {G.er} darin nichts mehr als Kieselsteine, und {B} gibt ein Geräusch von sich, das durchaus ein Lachen gewesen sein könnte. [f:ruhe b+1 list+1 f:vor]
> Du trittst zurück und überlässt die beiden einander.
: Es geht schnell, und es ist kein schöner Anblick, und obwohl {B} gewinnt, ist in dem Blick, mit dem es dich danach ansieht, etwas erloschen. [gnade-2 list+1 f:kalt]
> Du reißt den Vertrag an dich und zerreißt ihn.
: Das Papier schreit auf wie ein Tier, und dann siehst du, dass der Riss gar nicht durch den Vertrag geht, sondern durch {W}. [bad gefahr k:B!]
# pakt.4b a=4 if=w2 wo=d img=B
In der dritten Nacht geht ihr gemeinsam zur Kreuzung, und {A} hat dafür {A.sein}en besten Mantel angezogen und zittert trotzdem. {B} wartet schon. „Du hast mein Wort“, sagt {A} zu ihm, „und das hier ist mein Ersatz“, und dann bekommst du einen Stoß in den Rücken.

Du stolperst in den Kreis, in dem die Luft nach Metall schmeckt, während {B} verwirrt von dir zu {A} und wieder zurück sieht, und zwar offenbar schon zum achten Mal.
> Du greifst nach {A} und ziehst {A.ihn} mit in den Kreis.
: Du bekommst gerade noch den schönen Mantel zu fassen, und als {A} neben dir steht, altert {A.er} in einer einzigen Sekunde um zehn Jahre. [mut+1 A-2 f:beide]
> Du kämpfst darum, dass es dich wieder gehen lässt.
: Es will eigentlich gar nicht kämpfen, aber ein Vertrag ist nun einmal ein Vertrag, und etwas anderes hat ihm nie jemand beigebracht. [k:B! mut+1]
> Du fragst {B}, ob es das alles überhaupt möchte.
: Danach hat es noch nie jemand gefragt, weshalb es sich erst einmal hinsetzt und darüber nachdenkt, bis der Mond weitergezogen ist und mit ihm die Frist. [f:ruhe gnade+2 f:vor]
> Du bietest ihm {W} an deiner Stelle an.
: Kaum hast du den Satz ausgesprochen, würdest du ihn am liebsten wieder zurücknehmen, aber {W} hat ihn verstanden und geht bereits los. [bad gefahr b-2]
# pakt.5a a=5 if=w1 wo=d
Als alles vorbei ist, schiebt {B} dir den Vertrag mit der Nase zu, und danach schiebt es dir auch noch einen Stift hin. Du brauchst eine ganze Weile, um zu begreifen, dass es gar nichts von dir holen möchte, sondern nur wissen will, ob ihr verlängert.

Elf Jahre lang hat es darauf gewartet, dass jemand kommt, und weil niemand kam, ist es schließlich selbst losgegangen.
> Du schreibst einen neuen Vertrag, der nur aus einem Satz besteht.
: „Wir besuchen uns“, schreibst du und setzt deinen Namen darunter. Dann unterschreibt es selbst, sehr sorgfältig und mit einer Pfote, die danach überall Tintenflecken hinterlässt. [f:g f:bandel gnade+2 alle+1]
> Du schlägst vor, den Vertrag gemeinsam zu verbrennen.
: Es sieht zu, wie sich das Papier in der Flamme krümmt, und dann sieht es nach, ob du trotzdem noch da bist, obwohl du es nicht mehr musst. Du bleibst bis zum Morgen. [f:g gnade+1 mut+1 F:geheim]
> Du sagst, dass du nie wieder etwas damit zu tun haben willst.
: Es nickt und trägt den Vertrag davon, und dabei hält es ihn so vorsichtig im Maul, als wäre er noch immer etwas wert. [f:h gnade-1 list+1]
# pakt.5b a=5 if=w2 wo=d
{A} kniet im Kreis, und die hundertvierzig Jahre sind {A.ihm} nun alle auf einmal anzusehen. „Bitte“, sagt {A.er}, aber nicht zu {B}, sondern zu dir. „Du kannst den Kreis öffnen, oder du kannst ihn schließen, oder du trittst selbst hinein, dann wäre ich noch ein letztes Mal frei.“

{B} drängt dich nicht, denn eilig hat es das noch nie gehabt.
> Du hältst {A} die Hand, bis es vorbei ist.
: „Es tut ja gar nicht weh“, sagt {A} erstaunt, und dann lacht {A.er}, nur ganz kurz, und es ist das Lachen, das {A.er} vor hundertvierzig Jahren versprochen hat. [f:g tot:A gnade+2 F:geheim]
> Du bittest {B}, {A} ein einziges gewöhnliches Leben zu lassen.
: Nach langem Überlegen nimmt es nur die gestohlenen Jahre zurück, und {A} bleiben vielleicht noch zehn, über die {A.er} weint wie über ein Geschenk. [f:g A+3 F:dank:A list+1 f:bandel]
~A {A.ihm} zehn gewöhnliche Jahre geschenkt hast
> Du streichst {A.sein}en Namen aus dem Vertrag und trägst deinen eigenen ein.
: Hundertvierzig Jahre sind schließlich eine Menge Zeit, und so unterschreibst du, und {W} sieht dich an, als hätte es dich noch nie zuvor gerochen. [f:h list+2 b-2 wf:ewig i+urkunde]
# pakt.6a a=6 if=f:g wo=o
In der Kirche von {O} brennt jetzt eine Kerze weniger, und die Frau, die sich dort um die Dochte kümmert, hat dir ihre Schere gegeben, damit du sie selbst löschen konntest. Es riecht nach Wachs und ein klein wenig nach dem Fluss von damals.

„Und was hast du nun vor?“, fragt sie. „Du bist niemandem mehr etwas schuldig, und den meisten Leuten macht das mehr Angst als vorher die Schuld.“
> „Mir auch“, gibst du zu.
: Sie lacht und schenkt dir den Kerzenstumpf mitsamt der blauen Laterne, für den Fall, dass du wieder einmal jemandem etwas versprechen möchtest. [gnade+1 i+laterne]
> <f:bandel,platz> Du siehst zur Tür, weil dort offenbar jemand wartet.
: Dort steht {B} mit Tinte an den Pfoten und sieht aus wie jemand, der zu einem Fest kommt und nicht sicher ist, ob er eingeladen wurde. Natürlich ist es das. [B+ alle+1]
> Du gehst hinaus in die Sonne.
: {W} rennt voraus, dreht sich nach dir um und rennt dann weiter, und damit ist alles, was dir am nächsten geht, gerade auf dem Weg zum Bäcker. [b+1 mut+1 h]
# pakt.6b a=6 if=!f:g wo=o
Es ist vorbei, und du bist noch da, aber in {O} wechseln die Leute nun die Straßenseite, wenn sie dich sehen. Sie tun es nicht aus Hass, sondern eher aus Vorsicht, denn wer mit so etwas zu tun hatte, an dem bleibt vielleicht etwas hängen.

Auf dem Fensterbrett deines Zimmers liegt ein Stift, den du dort nicht hingelegt hast, und als du ihn ausprobierst, schreibt er noch.
> Du wirfst ihn in den Fluss.
: Am nächsten Morgen liegt er wieder an derselben Stelle, nur ist er diesmal etwas feucht. [mut+1 F:schuld]
> Du steckst ihn ein, denn man kann ja nie wissen.
: Genau dasselbe, fällt dir unterwegs ein, wird sich {A} vor langer Zeit wahrscheinlich auch gedacht haben. [list+1 i+ring F:geheim]
> Du nimmst ihn und schreibst einen Brief, den du schon lange schuldig bist.
: Du brauchst drei Anläufe, bis die erste Zeile stimmt, und obwohl der Brief wohl niemals ankommen wird, bist du froh, dass er endlich geschrieben ist. [gnade+1 s+2]
`);
})(typeof self !== 'undefined' ? self : globalThis);
