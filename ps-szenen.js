// Pokestory: allgemeine Szenen – Prolog, Begegnungen, Wege, Orte, Lager, Kämpfe, Fäden (Format siehe parse() in pokestory.js)
(function (root) {
  'use strict';
  (root.PS_ROH = root.PS_ROH || []).push(String.raw`
// ===== PROLOG =====
# start.herkunft
Du wachst im Straßengraben auf, mit dem Geschmack von Eisen im Mund und einem Bündel im Arm, das dir gehört. Es regnet. Auf der Straße neben dir hält ein Karren, und eine alte Frau sieht auf dich herunter, als hätte sie dich genau hier erwartet.

„{N}“, sagt sie. „So steht es jedenfalls in deinem Mantel. Also, {N}. Woher kommt jemand wie du?“
> „Aus einem Haus, das es nicht mehr gibt.“
: „Aha“, sagt sie. „Dann hast du gelernt, schnell zu packen.“ Sie wirft dir einen Tiegel zu. „Für die Hände. Verbrannte Leute haben immer kaputte Hände.“ [i+salbe gnade+1]
> „Aus einer Burg, durch die Hintertür.“
: „Aha“, sagt sie und schaut auf den Ring an deiner Hand. „Und irgendwer dort zählt gerade das Silber.“ [i+ring s+6 list+1]
> „Aus den Bergen. Dort zählt nur, wer oben ankommt.“
: „Aha“, sagt sie. „Dann brauchst du ja keine Straße.“ Sie nickt auf das Seil in deinem Bündel. „Das da wirst du brauchen.“ [i+seil mut+1]
> „Ich weiß es nicht.“
: Zum ersten Mal lächelt sie. „Endlich eine ehrliche Antwort“, sagt sie und legt dir etwas in die Hand. „Das zeigt auch nicht nach Norden. Ihr passt zusammen.“ [i+kompass gnade+1]
# start.makel
Sie lässt dich aufsteigen. Der Karren riecht nach Äpfeln und nassem Hund. Eine Weile fahrt ihr schweigend durch den Regen, vorbei an einem Wegweiser, auf dem alle Schilder in dieselbe Richtung zeigen.

„Jeder, den ich hier aufsammle, hat etwas, das ihn irgendwann umbringt“, sagt sie. „Bei meinem Mann war es Höflichkeit. Was ist es bei dir?“
> „Ich kann nicht wegsehen.“
: „Das wird teuer“, sagt sie. Aber sie reicht dir die Hälfte ihres Apfels. [gnade+2]
> „Ich höre nie auf, auch wenn ich sollte.“
: „Mein zweiter Mann“, sagt sie und seufzt. „Er liegt auf der anderen Seite des Flusses. Und auf dieser.“ [mut+2]
> „Ich lüge, bevor ich nachdenke.“
: „Das war jetzt die Wahrheit, oder?“ Sie kneift die Augen zusammen. „Du bist gut.“ [list+2]
# start.partner
Der Regen hört auf. An einer Lichtung hält die Alte den Karren an, ohne zu erklären, warum. Im hohen Gras sitzen drei Wesen, weit voneinander entfernt, und alle drei sehen zu euch herüber. Keines läuft weg.

„Niemand geht diese Straße allein“, sagt sie. „Jedenfalls nicht weit. Du kannst sie nicht alle mitnehmen, und du kannst auch nicht wählen, wer du für sie bist. Aber du kannst zu einem hinübergehen.“
> Hingehen
: Du gehst hinüber.
> Warten
: Du wartest.

// ===== ZWISCHEN DEN KAPITELN =====
# zwischen.1
An der Kreuzung steht ein Stein mit drei Gesichtern. Zwei davon sind abgeschlagen, das dritte sieht dich an und wirkt nicht beeindruckt. Du teilst den letzten Kanten Brot mit {W} und hörst zu, was die Reisenden erzählen, die hier alle kurz stehen bleiben.

Drei Geschichten bleiben hängen.
# zwischen.2
Im Gasthaus zum halben Mond schläft man billig, weil es kein Dach mehr hat. Dafür sieht man die Sterne und hört jedes Gespräch. Am Nebentisch streiten sie darüber, wohin man in diesen Zeiten auf keinen Fall gehen sollte.

{W} spitzt die Ohren. Du auch.
# zwischen.3
Der Fährmann nimmt kein Silber, sondern Neuigkeiten. Du gibst ihm, was du hast. Er rudert schweigend, bis zur Mitte des Flusses. Dann zieht er die Ruder ein. „Ich kann dich an drei Stellen absetzen“, sagt er. „An jeder steht jemand und wartet. Ich weiß nur nicht, auf wen.“
# zwischen.4
Ein Bote sitzt am Wegrand und schüttelt Steine aus dem Stiefel. „Du siehst aus, als hättest du nichts vor“, sagt er. In seiner Tasche stecken drei Briefe ohne Empfänger. „An den, der es tut“, liest er vor. „Auf allen dreien. Such dir einen aus, dann muss ich weniger laufen.“
# zwischen.5
Eine Woche lang tust du nichts Besonderes. Du hackst Holz für eine Bäuerin, {W} jagt ihren Hühnern nach, und abends sitzt ihr auf dem Zaun. Es könnte so bleiben. Es bleibt nie so.

Am siebten Tag bringt der Wind Stimmen von der Straße mit.

// ===== ALLEIN =====
# allein.1 img=P
Du gehst allein. Zum ersten Mal seit Langem hörst du nur deine eigenen Schritte, und sie klingen falsch. Als du dich ans Wasser setzt, merkst du, dass dich jemand beobachtet. {P}. {P.zeichen}

Es {P.tut}, sagt man. Es sieht aus, als wäre es auch schon eine Weile allein.
> Nichts sagen und etwas zur Seite rücken
: Es dauert, bis die Sonne den Hügel berührt. Dann sitzt es neben dir. Beim Aufstehen geht es mit. [p+]
> Ihm erzählen, wen du verloren hast
: Es hört dir zu bis zum Ende. Dann stupst es dich an, in die Richtung, in die der Weg weitergeht. [p+ gnade+1]
# allein.2 img=P
Die Nacht ohne Gefährten ist länger als andere Nächte. Etwas umkreist dein Feuer. Du bist zu müde, um Angst zu haben. „Wenn du mich fressen willst, dann bitte vor dem Frühstück“, sagst du ins Dunkel.

Aus dem Dunkel kommt {P}, sichtlich beleidigt.
> Lachen, zum ersten Mal seit Tagen
: Es setzt sich ans Feuer, als hätte es das von Anfang an vorgehabt. Am Morgen ist es noch da. [p+ mut+1]
> Dich entschuldigen und das Brot teilen
: Es nimmt die größere Hälfte. Damit ist die Sache für {P} offenbar beschlossen. [p+ gnade+1]

// ===== BEGEGNUNGEN =====
# begegnung.1 wo=d img=P th=l
Dein Bündel ist offen, und du hast es nicht geöffnet. Ein paar Schritte weiter sitzt {P} auf einem Stein und betrachtet deinen Löffel von allen Seiten. Es {P.tut}, heißt es, und offenbar ist heute kein Ruhetag.

Als es dich bemerkt, hält es den Löffel hinter den Rücken.
> So tun, als hättest du nichts gesehen, und einen zweiten Löffel hinlegen
: Es sieht den Löffel an. Dann dich. Jemanden, der so dumm ist, kann man unmöglich allein lassen, scheint es zu denken. [p+ list+1]
> Ihm ein Spiel vorschlagen: Es versteckt, du suchst
: Du verlierst siebenmal. Dafür zeigt es dir ein Versteck, das nicht seins war. [s+4 p~ gnade+1]
> Den Löffel zurückverlangen
: Es gibt ihn dir zurück. Erst am Abend merkst du, dass es deine Schnürsenkel behalten hat. [mut+1]
# begegnung.2 wo=d th=l
Der Weg gabelt sich. Gestern hat er sich nicht gegabelt. Du gehst links und kommst wieder an dieselbe Stelle, du gehst rechts und kommst wieder an dieselbe Stelle. Beim vierten Mal hörst du es kichern.

Im Farn bewegt sich {P}. Es {P.tut}, und du bist gerade die Unterhaltung des Tages.
> Dich hinsetzen und weigern mitzuspielen
: Langeweile ist stärker als jeder Zauber. Nach einer Stunde kommt es heraus und schiebt dir beleidigt den richtigen Weg hin. [p~ list+1]
> <list> {W} ihm einen Streich zurückspielen lassen
: Du siehst nicht, was {W} tut. Du hörst nur ein Quietschen und dann sehr viel Respekt. [p+ b+1]
> Rückwärts gehen
: Es funktioniert. Du hast keine Ahnung, warum, und {P} auch nicht. [mut+1 list+1]
# begegnung.3 wo=d img=P th=s
Am Straßenrand liegt ein verletzter Hirsch, und neben ihm wacht {P}. Es {P.tut}. Heute reicht es nicht. Es hat alles versucht, du siehst es am zertretenen Gras und an der Art, wie es zu dir aufschaut.

Der Hirsch atmet noch.
> <i:salbe> Die Salbe hergeben, die ganze
: Der Hirsch steht erst am Abend auf. {P} bleibt bei dir stehen, nicht bei ihm. [i- p+ gnade+2]
> Ihm helfen, so gut es geht
: Ihr schient das Bein mit zwei Ästen und deinem Gürtel. Es hält. {P} lehnt sich kurz an dich. [gnade+1 p~ A+1]
> <heil> {W} sich dazulegen lassen
: Jetzt sind sie zu zweit. Nach einer Stunde hebt der Hirsch den Kopf. {P} und {W} sehen aus wie alte Kollegen. [p+ b+1]
> Weitergehen
: Du hörst noch lange nichts hinter dir. Das ist schlimmer, als wenn du etwas gehört hättest. [gnade-1]
# begegnung.4 wo=d th=s
Ein Kind sitzt mitten auf der Straße und weigert sich, allein nach Hause zu gehen. „Ich bin gar nicht allein“, erklärt es und zeigt auf {P}, das hinter ihm sitzt, als hätte man es dafür angestellt. „Es passt auf mich auf. Aber jetzt ist mir langweilig.“

{P} sieht dich über den Kopf des Kindes hinweg an. Es ist ein sehr müder Blick.
> Das Kind nach Hause bringen
: Die Mutter gibt dir Beeren und schimpft, während sie weint. {P} geht mit dir zum Tor hinaus und dann einfach weiter mit. [p+ i+beeren gnade+1]
> Dem Kind ein Lied beibringen, damit der Weg kürzer wird
: Es singt falsch und mit Begeisterung. {P} legt die Ohren an, bleibt aber an seiner Seite. Es winkt dir, beinahe. [p~ gnade+1]
> {P} fragen, ob es abgelöst werden möchte
: Es steht auf, streckt sich und geht, ohne sich umzusehen. Du hast jetzt ein Kind. Es dauert bis zum Abend. [gnade+1 s+2]
# begegnung.5 wo=d img=P th=o
Um Mitternacht wird dein Feuer blau. Auf der anderen Seite der Flammen sitzt {P}, und du bist sicher, dass es eben noch nicht dort saß. Es {P.tut}, flüstert man in den Dörfern und macht dabei das Zeichen gegen Unglück.

Es hebt langsam den Kopf. „Kalt“, sagt etwas, vielleicht der Wind.
> Ihm deine Decke hinüberreichen
: Die Decke hebt sich ein wenig und senkt sich wieder. Am Morgen liegt sie ordentlich gefaltet neben dir. Es sitzt darauf. [p+ gnade+1]
> Fragen, wen es sucht
: Es zeigt auf einen Stern, dann auf den Boden, dann auf dich. Du verstehst es nicht. Du wirst es verstehen, fürchtest du. [p~ F:geheim]
> <licht> {W} das Feuer wieder rot machen lassen
: Es zuckt zusammen und ist fort. Zurück bleibt ein Abdruck aus Reif, der die ganze Nacht nicht taut. [b+1 mut+1]
> Es anstarren, bis es zuerst wegsieht
: Es sieht nicht weg. Es hat keinen Grund dazu. Dann steht es auf, und das Feuer geht aus. [k:P mut+1]
# begegnung.6 wo=d th=o
Auf dem alten Friedhof über dem Fluss sind alle Grabsteine umgedreht, die Namen zur Erde. Nur einer steht richtig. Davor kauert {P}. {P.zeichen}

Es {P.tut}. Hier aber wartet es, und es ist offenbar schon so lange hier, dass Moos auf ihm wächst.
> Die Namen lesen, einen nach dem anderen, laut
: Du drehst jeden Stein um. Bei jedem Namen wird die Luft ein wenig wärmer. Beim letzten steht {P} auf und geht neben dir hinaus. [p+ gnade+2]
> Den einen Namen auf dem richtigen Stein lesen
: Es ist ein Kindername. {P} legt sich darauf, als könnte jemand ihn wegnehmen. Du gehst leise. [gnade+1 F:geheim]
> <s2> Eine Kerze dalassen
: Sie brennt noch, als du vom Hügel zurückblickst. Sie brennt noch, als du am nächsten Abend daran denkst. [s-1 p~]
# begegnung.7 wo=d th=o
Eine Tür liegt flach auf der Wiese, wie weggeworfen. Als du darüber hinwegsteigst, klopft es von unten. Du bleibst sehr still stehen. Es klopft noch einmal, dann öffnet sich die Tür einen Spalt, und {P} sieht heraus. {P.zeichen}

Darunter ist nur Erde. Du hast nachgesehen.
> Höflich zurückklopfen
: Es überlegt. Dann schließt es die Tür, öffnet sie wieder und ist jetzt auf deiner Seite. [p+ mut+1]
> Fragen, ob du hereinkommen darfst
: Die Tür knallt zu. Auf dem Holz steht jetzt mit Kreide: „Noch nicht.“ [F:geheim i+kreide]
> Einen schweren Stein auf die Tür legen
: Am Abend liegt der Stein auf deinem Bündel. [mut+1 p!]
# begegnung.8 wo=d img=P th=t
Du träumst von einem Wesen, das vor einem Fluss sitzt und wartet. Am nächsten Tag kommst du an einen Fluss, und davor sitzt {P} und wartet. Es {P.tut}, sagen sie. Es sieht dich an, als hätte es sich gerade an dich erinnert.

„Wir kennen uns“, denkst du. Du bist dir nicht sicher, ob du es warst, der das gedacht hat.
> Zurückdenken: „Woher?“
: Bilder. Ein Ei. Ein Kind, das es warm hielt. Du kannst nicht sagen, ob das Kind du warst. {P} ist sich da sicherer. [p+ gnade+1]
> Dir vorstellen, wie du ihm Brot gibst
: Es kaut, zufrieden, auf nichts. Dann öffnet es ein Auge und hält dir auffordernd die Pfote hin. Diesmal bitte in echt. [p~ list+1]
> An nichts denken, so fest du kannst
: Es ist, als hielte man eine Tür zu. Auf der anderen Seite lehnt sich jemand dagegen, neugierig, nicht böse. Dann ist es fort. [mut+1]
# begegnung.9 wo=d th=t
Ein Mann sitzt vor seinem Haus und weint, weil er vergessen hat, warum er traurig war. „Es ist seit heute Morgen weg“, sagt er. „Es war das Einzige, was ich noch von ihr hatte.“

Auf dem Dach hockt {P}, mit vollem Bauch und schlechtem Gewissen. Es {P.tut}.
> {P} bitten, es zurückzugeben
: Es würgt, gequält. Der Mann schluchzt auf und lacht dabei. „Da ist sie“, sagt er. „Da ist sie ja.“ [gnade+2 p~]
> Dem Mann sagen, dass er jetzt frei ist
: „Frei“, wiederholt er. Er sagt es noch einmal und noch einmal, wie ein Wort in einer fremden Sprache. [list+1 gnade-1]
> {P} eine von deinen Erinnerungen anbieten, im Tausch
: Du weißt nicht mehr, welche es war. {P} weiß es und behandelt dich seitdem mit großer Zärtlichkeit. [p+ gnade+1 F:geheim]
# begegnung.10 wo=d img=P th=f
Der Wald ist schwarz, der Boden noch warm. Mitten in der Asche liegt {P}, zusammengerollt, die Glut unter der Haut nur noch schwach. Es {P.tut}. Aber dieses Feuer hat es nicht gelegt. Es hat versucht, es aufzufressen, bevor es das Dorf erreicht.

Das Dorf steht noch. Niemand dort weiß, warum.
> Es mit deinem Mantel zudecken und die Glut anblasen
: Du bläst, bis dir schwindlig wird. Ein Funke. Noch einer. Der Mantel ist hin, aber es öffnet die Augen. [p+ gnade+2]
> Ins Dorf gehen und erzählen, wer sie gerettet hat
: Sie kommen mit Holz, mit Kohlen, mit einem ganzen Schrank. Sie heizen es wieder an. Es darf jetzt in jeder Küche schlafen. [gnade+1 p~ s+2]
> <licht> {W} seine Wärme teilen lassen
: Sie liegen Rücken an Rücken, bis es hell wird. Danach ist klar, dass ihr einer mehr seid. [p+ b+1]
# begegnung.11 wo=d th=f
Ein Köhler sucht seinen Meiler, der ihm in der Nacht davongelaufen ist. „Er hatte Augen“, beharrt er. Du folgst der Spur aus Ruß und findest {P} in einer Senke, wo es Tannenzapfen röstet und einen nach dem anderen aufisst.

{P.zeichen} Es sieht nicht aus, als wollte es zurück an die Arbeit.
> Dich dazusetzen und einen Zapfen probieren
: Scheußlich. Du isst noch einen. {P} rückt näher, offensichtlich ein Freund schlechter Küche. [p+ mut+1]
> Dem Köhler sagen, du hättest nichts gefunden
: Er nickt. „Wenn du ihn doch siehst“, sagt er, „sag ihm, es tut mir leid mit dem Schürhaken.“ [list+1 p~ gnade+1]
> Es zum Köhler zurückbringen
: Es wehrt sich mit allem, was es hat. [k:P s+3]
# begegnung.12 wo=d img=P th=w
Der Fluss fließt bergauf. Nur ein kleines Stück, vielleicht zwanzig Schritte, dann besinnt er sich. In der Mitte steht {P} und sieht zufrieden aus. {P.zeichen}

Am Ufer steht eine Müllerin, die Hände in den Hüften. „Seit drei Tagen dreht sich mein Rad verkehrt herum“, sagt sie. „Ich habe schon mehr Korn als vorher. Es wächst mir wieder zusammen.“
> {P} zeigen, wie schön es ist, wenn Wasser fällt
: Ihr klettert zum Wasserfall. Es sieht lange zu. Dann springt es, und du kannst schwören, dass es dabei jubelt. [p+ gnade+1]
> Der Müllerin das zusammengewachsene Korn abkaufen
: Es sind Ähren, golden und schwer, mitten im falschen Monat. Auf dem Markt reißt man sie dir aus der Hand. [s+5 list+1]
> <wasser> {W} mit ihm um die Wette schwimmen lassen
: Der Fluss weiß nicht mehr, wem er gehorchen soll, und fließt vor Schreck wieder richtig. [b+1 p~ s+2]
# begegnung.13 wo=d th=w
Der Regen fällt überall, nur nicht auf dich. Du trittst zur Seite. Die trockene Stelle tritt mit. Erst beim dritten Mal entdeckst du {P} auf einem Felsen, das dich konzentriert ansieht, wie jemand, der etwas Schweres balanciert.

Es {P.tut}. Offenbar kann man damit auch nett sein.
> Dich verbeugen
: Vor Freude verliert es die Beherrschung. Du bist nass bis auf die Knochen, und ihr lacht beide darüber. [p+ gnade+1]
> Die trockene Stelle mit einem alten Bettler teilen
: Zu dritt ist es eng. Der Bettler gibt dir einen Rat, den du erst Wochen später verstehen wirst. [gnade+1 F:geheim]
> Es bitten, mit dem Regen dein Dorf nicht zu vergessen
: Es legt den Kopf schief, als würde es sich das notieren. [p~]
# begegnung.14 wo=d img=P th=e
Der Turm auf dem Hügel war einmal ein Leuchtfeuer. Jetzt brennt wieder Licht dort oben, aber kein warmes. Du steigst hinauf und findest {P}, das sich immer wieder gegen den erloschenen Spiegel wirft und jedes Mal aufblitzt.

Draußen auf dem Wasser antwortet niemand. {P.zeichen}
> Den Spiegel putzen
: Du polierst, bis du dein Gesicht siehst. Beim nächsten Blitz fliegt das Licht meilenweit. Und dann, sehr klein, blinkt es zurück. [gnade+1 p+]
> Die ganze Nacht mit ihm wach bleiben
: Gegen Morgen schläft es ein, an deinen Rücken gelehnt. Deine Haare stehen noch zwei Tage ab. [p+ mut+1]
> Hinunterrufen, dass da draußen keiner mehr ist
: Es hört auf. Es ist sehr dunkel auf dem Hügel. Du wünschst, du hättest nichts gesagt. [gnade-1 F:schuld]
# begegnung.15 wo=d th=e
Ein Gewitter ohne Wolken. Blitz um Blitz schlägt in dieselbe alte Eiche ein, und in ihrer Krone sitzt {P} und freut sich. Es {P.tut}. Unter dem Baum steht ein Karren, und unter dem Karren liegt ein Händler und betet.

„Sag ihm, es soll aufhören!“, ruft er dir zu. „Ich habe Pulver geladen!“
> <mut2> Auf die Eiche klettern
: Es ist die dümmste Idee des Jahres, und sie klappt. {P} ist so beeindruckt, dass es vergisst zu blitzen. [p+ mut+1 s+3]
> Den Karren wegziehen, und zwar schnell
: Zehn Schritte. Zwanzig. Dann trifft der nächste Blitz genau die Stelle. Der Händler küsst dir die Hände und dann seinem Esel die Stirn. [gnade+1 s+4 i+rauch]
> {P} mit einem Kieselstein bewerfen
: Es hört auf zu blitzen und dreht langsam, sehr langsam den Kopf zu dir. [k:P]
# begegnung.16 wo=d img=P th=m
Die Vögel schweigen, und dann merkst du, dass auch der Wind aufgehört hat. Auf der Lichtung steht {P}. {P.zeichen} Es {P.tut}, so steht es in den alten Büchern, und in den alten Büchern steht auch, dass man danach nicht mehr derselbe ist.

Es sieht dich nicht an. Es lässt nur zu, dass du es siehst.
> Den Blick senken
: Als du wieder aufsiehst, ist die Lichtung leer. In der Mitte liegt etwas, das vorher nicht da war. [i+stern gnade+1]
> Einen Schritt näher gehen
: Einen lässt es zu. Beim zweiten stehst du plötzlich am anderen Ende des Waldes, drei Stunden später, und weißt nicht, warum du lächelst. [mut+1 alle+1 p~]
> <gnade3> Es ansprechen wie jemanden, der auch einmal müde ist
: Es dreht den Kopf. Lange. Dann kommt es herüber und legt die Stirn an deine. Es fühlt sich an wie eine Entscheidung. [p+]
# begegnung.17 wo=d th=m
Bauarbeiter haben beim Graben etwas gefunden, das kein Stein ist. Es hat sich seit gestern dreimal bewegt. Der Vorarbeiter will weitergraben, die anderen wollen beten, und aus dem Loch schaut schläfrig {P} und versucht zu verstehen, wohin sein Wald verschwunden ist.

Es {P.tut}. Vor allem war es offenbar sehr lange nicht wach.
> Hinunterklettern und ihm erklären, wie viel Zeit vergangen ist
: Du zeichnest Jahresringe in den Sand. Bei tausend legt es den Kopf auf die Pfoten. Du bleibst, bis es dunkel ist. [p+ gnade+1]
> Die Arbeiter überreden, die Straße um das Loch herum zu bauen
: Die Straße macht jetzt eine Kurve, die sich kein Mensch erklären kann. Später nennen sie sie nach dir. [gnade+1 p~ list+1]
> Dem Vorarbeiter recht geben
: Die Spitzhacke hebt sich. {P} hebt sich auch. [k:P s+4 gnade-1]
# begegnung.18 wo=d img=P th=r
Es sind zu viele Augen im Gebüsch. Zehn Paar, fünfzehn. Dann tritt {P} heraus, und du begreifst, dass die anderen auf seine Entscheidung warten. Es {P.tut}.

Der Kreis um euch schließt sich ohne Hast.
> {W} vorausschicken, damit die beiden es unter sich ausmachen
: Sie umrunden sich. Ein Schnauben, ein Stampfen, dann setzt sich {W} hin. Es ist die richtige Antwort. Der Kreis geht auf. [b+1 p~]
> Dich hinsetzen und das eigene Essen auf den Boden legen
: Alle nehmen etwas. {P} nimmt nichts. Es setzt sich neben dich und sieht den anderen beim Fressen zu, wie ein Vater. [gnade+1 p+]
> <klang> {W} rufen lassen, so laut es kann
: Der Ruf rollt über den Hügel. Fünfzehn Köpfe heben sich. Dann rufen alle mit, und du bekommst eine Gänsehaut, die du nie mehr ganz loswirst. [alle+1 p~]
> Schreien und mit den Armen fuchteln
: Zwölf rennen weg. {P} nicht. [k:P mut+1]
# begegnung.19 wo=d img=P th=b
Die Straße ist versperrt von einem Felsen, der gestern noch auf dem Berg war. Oben auf dem Felsen sitzt {P}, schwer atmend und sehr stolz. Es {P.tut}. Hinter dir stauen sich schon vier Fuhrwerke.

Es sieht dich erwartungsvoll an. Du ahnst, was es will.
> Applaudieren
: Zuerst du, dann zögernd die Fuhrleute. {P} verbeugt sich, hebt den Felsen und trägt ihn wieder hinauf. Danach kommt es zurück und will wissen, was ihr als Nächstes bewegt. [p+ gnade+1]
> <kraft> {W} gegen es antreten lassen, wer den Felsen weiter schiebt
: Sie schieben von zwei Seiten, und der Felsen geht senkrecht in die Erde. Beide halten sich für den Sieger. [b+1 p+]
> Den Felsen umgehen und den Fuhrleuten den Weg zeigen
: Sie zahlen dir gern dafür. {P} sitzt oben und versteht die Welt nicht mehr. [s+4 list+1]
# begegnung.20 wo=d th=b
Der Boden unter dir gibt nach, und du landest weich, in einem Gang mit glatten Wänden. {P} steht dir gegenüber, eine Ladung Erde vor sich. Es ist schwer zu sagen, wer sich mehr erschrocken hat.

Es {P.tut}. Du bist gerade durch die Decke seines Wohnzimmers gefallen.
> Beim Reparieren helfen
: Du reichst, es klopft fest. Zur Belohnung zeigt es dir eine Abkürzung, die unter dem halben Land hindurchführt. [p+ gnade+1]
> Fragen, was es hier unten alles gefunden hat
: Drei Töpfe, einen Helm, ein Bein aus Holz. Und eine Handvoll Silber, für die es überhaupt keine Verwendung hat. [s+6 p~]
> So schnell wie möglich hinausklettern
: Es hilft dir mit einem kräftigen Schubs. Du fliegst weiter, als nötig gewesen wäre. [mut+1]
# begegnung.21 wo=d img=P th=k
Jemand singt im Tal, und du ertappst dich dabei, dass du seit einer Stunde in die falsche Richtung gehst. Es ist {P}. Es steht auf einem umgestürzten Baum, die Augen geschlossen, und um den Baum herum sitzen Hasen, ein Fuchs und zwei Räuber und halten einander an den Händen.

Als das Lied endet, sieht der eine Räuber den anderen an und lässt hastig los.
> Mitsingen, so gut du kannst
: Du triffst jeden dritten Ton. {P} öffnet ein Auge, leidet sichtbar und beschließt, dir Unterricht zu geben. Es wird Jahre dauern. [p+ gnade+1]
> Den Räubern den Weg zu ehrlicher Arbeit beschreiben
: „In diesem Zustand“, schluchzt der eine, „würde ich sogar Bäcker werden.“ Sie geben dir, was sie heute gestohlen haben. [s+5 gnade+1]
> Klatschen und um eine Zugabe bitten
: Drei Zugaben später ist es Nacht. {P} ist heiser und glücklich. [p~ h alle+1]
# begegnung.22 wo=d th=k
Eine Wandertruppe hat ihren Star verloren. „Es ist weg!“, klagt der Direktor. „Ohne Vorwarnung! Mitten in der Pirouette!“ Du findest {P} hinter dem Zelt, wo es sich die Schminke abreibt. Es {P.tut}. Aber hier hat es das dreimal am Tag tun müssen, bei jedem Wetter.

Es sieht dich an und schüttelt ganz leicht den Kopf.
> Es verstecken, bis die Truppe weiterzieht
: Es passt genau unter deinen Mantel. Der Direktor befragt dich, und du sprichst sehr lange über das Wetter. [p+ list+1]
> Dem Direktor die Meinung sagen
: „Dreimal am Tag?“, fragt eine Seiltänzerin hinter dir. „Uns hat er viermal gesagt.“ Die Truppe hat ab heute keinen Direktor mehr. [mut+1 gnade+1 p~]
> <s4> Es dem Direktor abkaufen
: Vier Silberstücke, einmal Handschlag. {P} geht hinaus, legt sich ins Gras und tut zum ersten Mal seit Jahren überhaupt nichts. Dann folgt es dir. [s-4 p+]
# begegnung.23 wo=d img=P th=h
Dein Proviant ist fort. In der Mitte des Lagers liegt {P}, kugelrund, umgeben von Brotpapier. Es {P.tut}. Es versucht aufzustehen, als es dich sieht, und rollt stattdessen langsam auf die Seite.

Ein kleines Rülpsen. Es wirkt aufrichtig verlegen.
> Seufzen und Beeren sammeln gehen
: Als du zurückkommst, hat es Feuer gemacht. Schlecht, aber mit Mühe. Es will offensichtlich etwas gutmachen und hat dafür viel Zeit. [p+ i+beeren]
> Ihm den Bauch massieren
: Es knurrt, dann schnurrt es, und beides klingt gleich. Zum Dank zeigt es dir sein geheimes Lager. Es ist alles aufgegessen. [gnade+1 p~]
> Es an den Beinen aus dem Lager ziehen
: Es ist schwerer als erwartet und wacht nach drei Schritten sehr schlecht gelaunt auf. [k:P]
# begegnung.24 wo=d img=P th=u
Eine Wiese, die auf keinem Plan steht. In der Mitte liegt {P} in der Sonne. Es {P.tut}. Schmetterlinge sitzen auf ihm. Als du näher kommst, öffnet es ein Auge und schließt es wieder. Es ist die höflichste Art, wie dir je jemand gesagt hat, dass du leise sein sollst.
> Dich dazulegen
: Du wolltest nur kurz ausruhen. Als du aufwachst, ist es Abend, und dir tut zum ersten Mal seit Wochen nichts weh. Beim Weitergehen seid ihr einer mehr. [p+ hh]
> Leise außen herum gehen
: Am Rand der Wiese drehst du dich noch einmal um. Es hat eine Pfote gehoben. Vielleicht wegen einer Fliege. [p~ gnade+1]
> Dir ein paar von den seltenen Blumen nehmen
: Eine. Bei der zweiten spürst du einen Blick im Rücken. Du legst sie zurück und die erste auch. [i+samen gnade+1]
# begegnung.25 wo=d th=u
Holzfäller haben die Arbeit niedergelegt. „Der Baum da hat geblinzelt“, sagt der Vorarbeiter und zeigt mit der Axt. Zwischen den Stämmen steht {P} und bemüht sich, wie Holz auszusehen. Es {P.tut}, aber lügen kann es nicht besonders gut.
> Den Holzfällern erzählen, dass der Wald verflucht ist
: „Wusste ich es doch!“ Sie packen in Rekordzeit. {P} atmet aus, und vier Vögel fliegen erschrocken auf. [list+1 p+]
> Mit ihnen aushandeln, welche Bäume fallen dürfen
: {P} geht durch die Reihen und legt an manche Stämme die Stirn. Die lassen sie stehen. Es sind genug andere da. [gnade+1 p~ s+3]
> <natur> {W} noch mehr Bäume blinzeln lassen
: {W} schüttelt sich, und überall rascheln Augen, die keine sind. Die Holzfäller lassen sogar ihre Stiefel da. [b+1 p+]
# begegnung.26 wo=d img=P th=g
Drei Pilzsammler liegen am Weg und kichern. Der vierte liegt auch und kichert nicht mehr. Aus dem Unterholz beobachtet euch {P}. Es {P.tut}. Es sieht nicht schuldbewusst aus. Eher wie jemand, der dreimal gesagt hat: Nicht anfassen.
> Es um Hilfe bitten
: Es seufzt, falls Gift seufzen kann, und spuckt dem Vierten etwas in den Mund. Er wird niemals erfahren wollen, was. Aber er lebt. [gnade+1 p~ i+gegengift]
> <i:gegengift> Das Gegengift geben
: Er hustet, spuckt und fragt als Erstes nach den Pilzen. {P} schüttelt den Kopf über euch und geht mit. Jemand muss ja aufpassen. [i- p+ gnade+1]
> Es verjagen
: Es war nur Warnung. Jetzt ist es Ernst. [k:P]
# begegnung.27 wo=d th=g
Um den Teich herum wächst nichts, in einem perfekten Kreis. In der Mitte schwimmt {P}, ganz allein. Es {P.tut}. Alle Spuren am Ufer führen weg.

Es hat dich gesehen und schwimmt ans andere Ende, so weit wie möglich. Es dauert, bis du verstehst: Es macht das deinetwegen.
> Dich ans Ufer setzen und einfach reden
: Du redest über nichts. Über Wetter, Schuhe, Käse. Es kommt näher, einen Meter pro Stunde. Am Abend ist es da. [p+ gnade+1]
> Ihm Handschuhe zeigen und winken
: Es betrachtet die Handschuhe. Dann streckt es sehr vorsichtig etwas aus, das man mit viel gutem Willen schütteln kann. [p+ list+1]
> Ihm etwas zu essen über den Teich werfen
: Es frisst und sieht dir nach, bis du hinter dem Hügel verschwunden bist. [p~]
# begegnung.28 wo=d img=P th=j
Du hörst es nicht kommen. Du merkst nur, dass {W} erstarrt. Dann steht {P} zwischen dir und dem Weg, so nah, dass du seinen Atem im Gesicht spürst. Es {P.tut}.

Es riecht an dir. Du riechst nach Angst, und ihr wisst es beide.
> Stillhalten
: Zehn Herzschläge. Zwanzig. Dann geht es an dir vorbei und trifft hinter dir etwas, das dich schon viel länger verfolgt hat. [p~ mut+1]
> Ihm langsam das Fleisch aus deinem Beutel geben
: Es frisst dir aus der Hand und lässt alle Finger dran. Danach betrachtet es dich als etwas zwischen Vorrat und Freund. [p+ mut+1]
> Weglaufen
: Es ist der älteste Fehler der Welt. Alles, was rennt, ist Beute. [k:P uhr+1]
# begegnung.29 wo=d th=j
Ein Jäger prahlt am Wegrand mit einer Falle. Darin sitzt {P}, ganz ruhig, und sieht zu, wie er redet. „Morgen ziehe ich ihm das Fell ab“, sagt er. Hinter ihm biegt {P} langsam, Stab für Stab, das Gitter auf.

Es schaut dich an. Es legt, du könntest schwören, einen Finger an die Lippen.
> Den Jäger in ein langes Gespräch verwickeln
: Ihr sprecht über Knoten. Er liebt Knoten. Als er sich umdreht, ist die Falle leer und sein Mittagessen fort. {P} wartet hinter der Kurve auf dich. [list+1 p+]
> Den Jäger warnen
: „Unsinn“, sagt er und dreht sich um. Dann schreit er. Du gehst dazwischen, was nicht klug ist. [k:P s+3 mut+1]
> Weitergehen und nichts gesehen haben
: Hinter dir hörst du ein Knacken, einen Schrei und sehr schnelle Schritte. Du pfeifst ein Lied. [list+1 p~]
# begegnung.30 wo=d img=P
Du findest {P.spur}, dann nichts mehr. Als du dich aufrichtest, steht {P} da und sieht genauso überrascht aus wie du. {P.zeichen}

In den Dörfern erzählt man, es {P.tut}. Jetzt gerade tut es das nicht. Es sieht nur auf {W}, und {W} sieht zurück, und du hast das Gefühl, dass gerade ein ganzes Gespräch an dir vorbeigeht.
> Abwarten, was die beiden beschließen
: Am Ende gehen sie nebeneinander los. Keiner von beiden hat dich gefragt. Du beeilst dich, um Schritt zu halten. [p+]
> Dich vorstellen, wie es sich gehört
: Du nennst deinen Namen und verbeugst dich. Es macht es nach, etwas eleganter als du. [p~ gnade+1]
> Es herausfordern
: {P} senkt den Kopf. Es ist kein Nein. [k:P mut+1]
# begegnung.31 wo=d
Der alte Mann am Weg behauptet, {P} habe ihm einmal das Leben gerettet. „Es {P.tut}“, sagt er, „und keiner glaubt mir, dass es auch anders kann.“ Seit dreißig Jahren kommt er jeden Abend her und stellt eine Schüssel hin. Seit dreißig Jahren ist sie am Morgen leer.

„Meine Beine machen nicht mehr mit“, sagt er. „Würdest du heute?“
> Die Schüssel hinaustragen
: {P} kommt bei Mondaufgang. Es sieht dich, dann die Schüssel, dann das Haus. Du nickst. Es geht hinein und legt sich vor sein Bett. [gnade+2]
> Den Mann auf dem Rücken hinaustragen
: Er wiegt fast nichts. Als es kommt, weint er nicht, er sagt nur: „Na, du.“ Es sagt es auf seine Weise auch. [gnade+2 mut+1 i+wein]
> Fragen, was für dich dabei herausspringt
: „Eine Geschichte“, sagt er. „Mehr habe ich nicht.“ Du gehst trotzdem. Es war eine gute Geschichte. [s+1 list+1 p~]

// ===== WEGE =====
# weg.1 wo=d
Die Brücke ist fort. An ihrer Stelle steht ein Mann mit einem Seil, der sehr zufrieden aussieht. „Fünf Silber für jeden“, sagt er. „Drei für Wesen. Die Brücke? Tragisch. Letzte Nacht. Völlig unerklärlich.“ An seinem Gürtel hängt eine Säge.
> <s5> Bezahlen
: Er hilft dir sogar beim Festhalten. „Beehren Sie mich bald wieder“, ruft er. „Nächste Woche ist die andere dran.“ [s-5]
> <i:seil> Dein eigenes Seil benutzen
: Es hält. Er sieht dir nach, wie man einer verlorenen Einnahme nachsieht. [mut+1]
> Ihn nach der Säge fragen
: „Familienerbstück“, sagt er. Dann sehr viel leiser: „Drei für alle, und du hast nichts gesehen.“ [s-3 list+1]
> Weiter oben eine Furt suchen
: Das Wasser reicht dir bis zur Brust und {W} bis zum Kinn. Auf der anderen Seite seid ihr beide sehr stolz und sehr nass. [mut+1 uhr+1]
> <kraft> {W} einen Baum fällen lassen
: Der Baum fällt genau richtig. Hinter dir gehen zwölf Leute umsonst hinüber und winken. [b+1 gnade+1]
# weg.2 wo=d
Ein Wegweiser, an den jemand einen Zettel genagelt hat: „Wer das liest, geht bitte nach links. Links ist es sicher. Rechts bin ich hingegangen. Ich komme zurück und nehme den Zettel dann ab.“ Der Zettel ist vom Regen fast weiß gewaschen.
> Nach rechts gehen
: Nach einer Stunde findest du eine Hütte, einen Rucksack und eine zweite Notiz: „Es war wunderschön.“ Im Rucksack ist noch Silber. [s+4 mut+1 F:geheim]
> Nach links gehen
: Der Weg ist sicher und langweilig, und du denkst die ganze Zeit an den anderen. [h]
> Den Zettel neu schreiben, mit frischer Tinte
: Falls doch noch jemand zurückkommt, soll er ihn wenigstens wiederfinden. [gnade+1]
# weg.3 wo=d
Auf der Hochebene steht eine Reihe von Leuten, dreißig vielleicht, einer hinter dem anderen, und keiner weiß, wofür. „Ich dachte, du weißt es“, sagt der Letzte. Vorne steht niemand. Vorne ist nur ein Pfosten.

Trotzdem rücken alle gerade einen Schritt auf.
> Dich anstellen
: Du stehst zwei Stunden. Als du dran bist, siehst du den Pfosten und auf einmal auch, wohin du eigentlich wolltest. [gnade+1 h spur+1]
> Nach vorn gehen und den Pfosten umwerfen
: Alle blinzeln. „Meine Güte“, sagt eine Frau, „ich habe Kinder!“, und rennt. [mut+1 A+1]
> Gebäck verkaufen
: Du hast gar kein Gebäck. Du verkaufst Plätze weiter vorn. [s+5 list+1]
# weg.4 wo=d
Der Schnee liegt so hoch, dass nur noch die Spitzen der Zäune herausschauen. Du bist seit Stunden im Kreis gegangen, das weißt du, weil du gerade an deinem eigenen Hut vorbeikommst. {W} bleibt stehen.
> {W} entscheiden lassen, wo es weitergeht
: {W} schließt die Augen, dreht sich einmal und geht los. Bei Einbruch der Nacht siehst du Lichter. [b+1]
~W hat dich bei {O} aus dem Schnee geführt
> Eine Höhle graben und warten
: Es ist eng, dunkel und wärmer, als man denkt. Ihr teilt den letzten Kanten und die schlechtesten Witze. [alle+1 uhr+1]
> <licht> {W} den Weg freischmelzen lassen
: Hinter euch gefriert er wieder, spiegelglatt. Irgendjemand wird sich darüber noch sehr wundern. [b+1 mut+1]
# weg.5 wo=d
Im Wald hängen Schuhe an den Ästen. Hunderte. Kinderschuhe, Stiefel, ein einzelner Tanzschuh aus Silberstoff. Unter jedem Paar liegt ein kleiner Haufen Münzen, und niemand hat je einen davon genommen. Das erkennt man daran, wie hoch das Moos darauf liegt.
> Deine eigenen Schuhe dazuhängen
: Du läufst drei Tage barfuß. Am vierten findest du vor deinem Lager ein neues Paar. Es passt besser. [gnade+1 mut+1 h]
> Eine Münze nehmen, nur eine
: In der Nacht hörst du Schritte. Viele Schritte. Nur einen Schuh nach dem anderen. [s+4 F:schuld]
> Den Tanzschuh ansehen
: Innen steht ein Name. In zwei Wochen wirst du jemanden mit diesem Namen treffen und nichts sagen. [F:geheim gnade+1]
# weg.6 wo=d
Eine Kutsche liegt im Graben, das Rad gebrochen. Daneben streiten ein Mann und eine Frau darüber, wer gefahren ist. „Du!“, sagt er. „Ich?“, sagt sie. „Ich saß hinten!“ Sie sehen beide zu dir. Auf dem Kutschbock, die Zügel noch im Maul, sitzt {P} und schaut in die andere Richtung.
> <kraft> {W} die Kutsche heben lassen
: Ein Ruck, und sie steht. „Er war es trotzdem“, sagt die Frau und gibt dir Silber. [s+4 b+1]
> {P} fragen, wer gefahren ist
: Es zeigt auf beide. Dann auf sich. Dann auf beide. Es war eine Gemeinschaftsleistung. [gnade+1 p~]
> Das Rad reparieren und dir dabei alles anhören
: Als das Rad wieder dran ist, halten sie sich an den Händen. {P} verdreht die Augen und nimmt die Zügel. [gnade+1 s+3]
# weg.7 wo=d
Der Nebel ist so dicht, dass du deine Füße nicht siehst. Eine Stimme neben dir sagt: „Gehst du auch nach {O}?“ Ihr geht eine Weile zusammen und redet über Suppe. Dann lichtet sich der Nebel, und neben dir ist niemand. Auch keine Spuren.

„Ich mag sie mit Lauch“, sagt die Stimme, etwas weiter weg.
> „Ich auch.“
: „Schön“, sagt die Stimme, und du hörst, wie jemand sich freut. Der Rest des Weges ist nicht mehr kalt. [gnade+1 alle+1]
> Fragen, wie lange die Stimme schon hier geht
: „Ist es noch weit?“, fragt sie zurück. Du sagst: „Nein. Gar nicht mehr.“ Es kommt keine Antwort, aber es fühlt sich gut an. [gnade+2]
> Schneller gehen
: Die Schritte neben dir werden auch schneller. Dann bleiben sie zurück, enttäuscht. [mut+1 F:geheim]
# weg.8 wo=d
Ein Zelt mitten im Nichts, rot und golden. Darin sitzt eine Händlerin, die behauptet, nur Dinge zu verkaufen, die man später einmal braucht. „Drei Silber das Stück“, sagt sie. „Ich sage nicht, wofür. Das verdirbt es.“
> <s3> Das kleinste Päckchen nehmen
: Eine Rauchkugel, in Seide gewickelt. „Oh“, sagt sie mitleidig. „So einer bist du also.“ [s-3 i+rauch]
> <s3> Das schwerste Päckchen nehmen
: Ein Netz mit Gewichten. „Interessant“, sagt sie und macht sich eine Notiz. [s-3 i+netz]
> Fragen, was sie dir umsonst geben würde
: Sie überlegt lange. „Kauf dir nie Schuhe an einem Dienstag“, sagt sie dann. Du merkst es dir für den Rest deines Lebens. [list+1]
> {W} etwas aussuchen lassen
: {W} schnuppert sich durch das ganze Zelt und kommt mit einem Topf Honig zurück. „Das geht aufs Haus“, sagt sie. „Den Blick kann man ja nicht bezahlen.“ [i+honig b+1]
# weg.9 wo=d
Ein Wolkenbruch treibt dich in eine Kapelle ohne Tür. Drinnen haben sich schon alle anderen gerettet: ein Dieb mit seiner Beute, der Büttel, der ihn verfolgt, eine Braut und ein sehr nasses Huhn. Man schweigt sich an. Das Wasser steigt.
> Vorschlagen, dass alle auf den Altar klettern
: Es wird eng und erstaunlich gemütlich. Der Büttel hält das Huhn, der Dieb hält den Schleier. Am Morgen gehen sie in verschiedene Richtungen. [gnade+1 i+medaillon]
> <wasser> {W} das Wasser draußen halten lassen
: Eine Wand aus Regen, sauber abgeschnitten an der Schwelle. Die Braut klatscht. Der Dieb schenkt dir aus Rührung etwas, das ihm nicht gehört. [b+1 s+5]
> Die Braut fragen, wovor sie davonläuft
: „Ich laufe nicht davon“, sagt sie. „Ich laufe hin. Er wohnt nur sehr weit weg.“ Der Büttel bietet ihr sein Pferd an. [gnade+1 mut+1]
# weg.10 wo=d
Auf dem Pass steht ein Tisch mit zwei Stühlen und einem Brettspiel. Auf dem einen Stuhl sitzt {P} und hat schon eröffnet. Daneben im Schnee stecken die Wanderstöcke derer, die vorbeigekommen sind. Es sind viele Stöcke.
> Dich hinsetzen und spielen
: Ihr spielt bis zum Morgen. Du verlierst, aber knapp. Es kippt den eigenen König um, damit du gehen kannst, und schiebt dir etwas über das Brett. [i+muenze gnade+1 p~]
> <geist> {W} spielen lassen
: Elf Züge. {P} starrt auf das Brett, dann auf {W}. Dann steht es auf und geht mit. So einen Gegner lässt man nicht ziehen. [p+ b+1]
> Den Tisch umwerfen
: Die Figuren fallen in den Schnee. {P} hebt den Blick. [k:P]
# weg.11 wo=d
In der Ferne brennt eine Stadt, und niemand auf der Straße rennt. „Das ist keine Stadt“, erklärt dir ein Hirte. „Das ist die Erinnerung an eine. Jedes Jahr um diese Zeit. Man kann sogar die Glocken hören.“ Seine Schafe grasen ruhig im Widerschein.
> Näher herangehen
: Du gehst durch Straßen aus Licht. Eine Frau reicht dir im Vorbeilaufen ein Kind, das nichts wiegt, und nickt dir zu. Dann ist es Morgen, und du stehst im Gras. [gnade+1 mut+1 F:geheim]
> Mit dem Hirten zusehen, bis es erlischt
: „Mein Urgroßvater hat sie angezündet“, sagt er irgendwann. „Ich passe auf, dass sich jemand erinnert.“ [gnade+1 s+1 h]
> Fragen, ob dort noch etwas zu holen ist
: „Das fragen alle einmal“, sagt der Hirte und dreht dir den Rücken zu. Im Gras findest du tatsächlich ein geschmolzenes Stück Kette. [list+1 i+kette]
# weg.12 wo=d
Ihr übernachtet auf einem Hügel. Erst am Morgen merkst du, dass er atmet. Er atmet sehr langsam, und auf der Seite, auf der die Sonne aufgeht, öffnet sich gerade etwas, das ein Auge sein könnte.
> Guten Morgen sagen
: Der Hügel überlegt den halben Vormittag. Dann, so tief, dass du es nur in den Zähnen spürst: „Morgen.“ Er setzt dich zwei Täler weiter ab. [gnade+1 uhr-1 alle+1]
> Auf Zehenspitzen hinunterschleichen
: Du hast noch nie so lange die Luft angehalten. Hinter dir schließt sich das Auge wieder, und jemand träumt weiter. [list+1]
> {W} am Hügel riechen lassen
: {W} schnuppert, setzt sich und schweigt andächtig. Den ganzen Tag benimmt es sich danach tadellos. [b+1]
# weg.13 wo=d
Zwei Dörfer führen Krieg um einen Apfelbaum, der genau auf der Grenze steht. Seit elf Jahren hat niemand einen Apfel gegessen. Heute ist die Entscheidungsschlacht, aber es regnet, und beide Seiten stehen unter demselben Baum.
> Einen Apfel pflücken und hineinbeißen
: Es wird totenstill. „Und?“, fragt schließlich jemand. „Mehlig“, sagst du. Beide Heere sehen sich betreten an. [mut+1 gnade+1]
> Jedem Dorf einen Ableger verkaufen
: Zwei Ableger, zwei Preise, ein Friede. Auf dem Heimweg vergleichen sie die Preise. Da bist du schon weit weg. [s+6 list+1]
> <natur> {W} einen zweiten Baum wachsen lassen
: Ein Trieb, ein Stamm, eine Krone. Elf Jahre Krieg enden, weil niemandem mehr einfällt, worum es ging. [b+1 gnade+1]
# weg.14 wo=d
Am Wegrand steht ein Bett. Frisch bezogen, mit einem Kissen, mitten im Wald. Auf dem Nachttisch brennt eine Kerze. Dein letzter richtiger Schlaf ist sechs Tage her. {W} geht dreimal um das Bett herum und sieht dich dann sehr streng an.
> Auf {W} hören und weitergehen
: Hinter der nächsten Kurve steht wieder das Bett. Diesmal ist die Decke zurückgeschlagen. Du rennst. [b+1 mut+1]
> Dich hineinlegen
: Es ist das weichste Bett der Welt. Als du aufwachst, fühlst du dich herrlich, und dir fehlt ein Tag. Und ein Knopf. [hh uhr+1 F:geheim]
> Die Kerze auspusten
: Alle Vögel fangen auf einmal an zu singen. Das Bett ist nur noch ein Haufen Laub, und darin liegt ein alter Schlüssel. [i+schluessel list+1]

// ===== ORTE =====
# ort.1 wo=o
Das Wirtshaus in {O} heißt „Zum letzten Rat“. Am Tresen sitzt jemand, der dir seinen Hocker anbietet, dein Getränk bezahlt und dann fragt: „Du bist {N}, richtig? Es sind schon drei Leute hier gewesen, die nach dir gefragt haben. Zwei davon waren freundlich.“
> Nach dem dritten fragen
: „Hat kein Wort gesagt. Hat nur auf deinen Platz gezeigt. Da, wo du jetzt sitzt.“ Du trinkst schneller. [spur+1 F:geheim]
> Eine Runde für alle ausgeben
: Danach kennst du jede Geschichte dieses Ortes, und zwei davon stimmen sogar. [s-3 spur+2 gnade+1]
> Durch die Küche verschwinden
: Der Koch hält dir wortlos die Tür auf. „Passiert hier öfter“, sagt er. [list+1 uhr-1]
# ort.2 wo=o
Markttag. Zwischen Käse und Kesseln verkauft ein Mädchen Lügen, das Stück ein Kupfer. „Die hier ist gut gegen Mütter“, preist sie an, „und die hier hält vor Gericht.“ Sie mustert dich. „Für dich habe ich eine teure. Die glaubst du sogar selbst.“
> <s2> Die teure kaufen
: „Es war nicht deine Schuld“, flüstert sie. Du gehst weiter. Drei Straßen später wischst du dir das Gesicht ab. [s-2 gnade+1 h]
> Ihr eine Wahrheit im Tausch anbieten
: Sie wiegt sie in der Hand. „Schwer“, sagt sie. „Dafür kannst du dir alles aussuchen.“ Du nimmst die Würfel. [i+wuerfel gnade+1]
> Fragen, wer hier ihre besten Kunden sind
: Sie nennt dir drei Namen, ohne zu zögern. „Die waren gelogen“, fügt sie hinzu. „Der vierte ist {V}.“ [spur+2 list+1]
# ort.3 wo=o
In der Schmiede hängt über dem Feuer ein Schild: „Reparaturen aller Art“. Die Schmiedin hämmert an etwas, das kein Metall ist. „Ein Versprechen“, erklärt sie. „Am Rand gesprungen. Kann man wieder hinkriegen, wenn beide mithelfen.“ Sie sieht {W} an. „Eures ist noch ganz gut in Schuss.“
> {W} hinter den Ohren kraulen
: „Seht ihr“, sagt sie, ohne aufzublicken. „Genau so. Jeden Tag ein bisschen Öl.“ [b+1 alle+1]
> <s4> Etwas Nützliches kaufen
: Sie gibt dir ein Netz. „Hält alles außer Leuten, die gehen wollen“, sagt sie. [s-4 i+netz]
> Den Blasebalg treten, bis sie fertig ist
: Als das Versprechen abkühlt, klingt es wie eine Glocke. Sie schenkt dir eine, die so ähnlich klingt. [i+glocke gnade+1]
# ort.4 wo=o
Auf dem Platz steht ein Pranger, und am Pranger steht {P}. Auf dem Schild um seinen Hals steht „Unruhestifter“. Es {P.tut}, und hier hat das jemandem nicht gefallen. Kinder werfen Kohl. Es hat bisher jeden einzelnen Kohlkopf gefangen und ordentlich gestapelt.
> Dich danebenstellen, die Hände auch hinter dem Rücken
: Der erste Kohl trifft dich am Ohr. Der zweite wird nicht mehr geworfen. Jemand schämt sich, dann der Nächste. Am Abend ist das Schloss offen. [p+ gnade+2 A+1]
> <s4> Die Strafe bezahlen
: „Vier Silber“, sagt der Büttel. „Und den Kohl nehmt ihr mit.“ Es gibt drei Tage Suppe. {P} kocht. [s-4 p+]
> <list> {W} nachts das Schloss öffnen lassen
: Am Morgen steht das Schild noch da, aber es hängt jetzt am Büttel. [p~ b+1 list+1]
> Einen Kohlkopf kaufen
: Du wirfst ihn nicht. Aber du hast ihn gekauft, und {P} hat es gesehen. [gnade-1 p!]
# ort.5 wo=o
Im Archiv von {O} arbeitet ein Mann, der seit zwanzig Jahren kein Wort gesprochen hat. Er schiebt dir Zettel zu. „Welches Jahr?“, steht auf dem ersten. Und auf dem zweiten, den er schon geschrieben hatte, bevor du hereinkamst: „Sie lügen dich an.“
> „Wer?“
: Er sieht sich um. Dann schreibt er einen Namen und isst den Zettel auf. Aber du hast ihn gelesen: {V}. [spur+2 V-1]
> Schweigend mit ihm Tee trinken
: Es wird einer deiner besten Nachmittage. Zum Abschied schreibt er: „Endlich.“ [gnade+1 h spur+1]
> Ihn bitten, dir eine Urkunde zu zeigen
: Er nickt, verschwindet und kommt mit Staub im Haar zurück. „Behalte sie“, steht auf dem Zettel. „Hier vermisst nie jemand etwas.“ [i+urkunde spur+1]
# ort.6 wo=o
Heute heiraten zwei Leute in {O}, und offenbar fehlt ein Trauzeuge. „Du!“, ruft eine Tante und zieht dich an den Altar. „Du siehst aus wie einer, der Geheimnisse behalten kann.“ Der Bräutigam flüstert: „Die Ringe sind weg.“ Die Braut flüstert: „Ich habe sie versteckt. Ich brauche noch zehn Minuten.“
> Eine sehr lange Rede halten
: Du redest über Schafe, das Meer und die Zeit. In der elften Minute nickt dir die Braut zu, mit klarem Blick. Alle weinen. [gnade+1 mut+1 i+wein]
> <klang> {W} etwas vorführen lassen
: Niemand hat je erlebt, dass jemand so tanzt. Nach zehn Minuten vermisst keiner mehr die Ringe. Die Braut wirft dir ihren Strauß zu. [b+1 alle+1 gnade+1]
> Dem Bräutigam die Wahrheit sagen
: Er setzt sich. „Danke“, sagt er nach einer Weile und geht zu ihr. Es wird keine Hochzeit. Es wird ein gutes Gespräch. [gnade+1 list-1]
# ort.7 wo=o
Vor dem Haus der Heilerin sitzen Wesen in einer Reihe, geduldig wie Leute auf dem Amt. Eine Pfote, ein Flügel, ein Bauch voller Kieselsteine. „Der Nächste!“, ruft sie von drinnen. „Und wenn es wieder verschluckte Nägel sind, gehe ich in Rente!“
> <verletzt> {W} behandeln lassen
: Sie arbeitet schnell und schimpft die ganze Zeit. „Du musst besser aufpassen“, sagt sie, und sie meint nicht {W}. [hh]
> <s3> Einen Tiegel Salbe kaufen
: „Dünn auftragen“, sagt sie. „Nicht essen. Ich sage es nur, weil es schon vorkam.“ [s-3 i+salbe]
> Einen Tag lang aushelfen
: Du hältst, was gehalten werden muss. Am Abend hast du neun Bisse und elf neue Freunde. [gnade+2 h i+gegengift]
> Die Wartenden zum Lachen bringen
: Der Bauch voller Kieselsteine lacht so sehr, dass sich das Problem von selbst löst. „Der Nächste!“, ruft sie zufrieden. [alle+1 gnade+1]
# ort.8 wo=o
In der Kirche von {O} predigt jemand gegen die Wesen. „Sie waren vor uns da“, ruft er, „und sie warten nur darauf, dass wir gehen!“ Einige nicken. {W} sitzt neben dir in der Bank und hat höflich zugehört. Jetzt drehen sich alle Köpfe zu {W}.
> Aufstehen und widersprechen
: Du bist kein guter Redner. Aber du erzählst von einer kalten Nacht und davon, wer dich warm gehalten hat. Eine alte Frau steht auch auf. Dann noch jemand. [mut+1 gnade+1 b+1]
> {W} einfach sein lassen, wie es ist
: {W} gähnt, dreht sich einmal und legt den Kopf auf den Schoß der strengsten Frau im Raum. Sie hält die Luft an. Dann streichelt sie es. [b+1 A+1]
> Leise hinausgehen
: Hinter euch geht die Predigt weiter. {W} sieht sich noch einmal um. Du nicht. [b-1 list+1]
# ort.9 wo=o
Ein Junge läuft dir seit dem Morgen hinterher und schreibt alles auf, was du tust. „Ich werde Chronist“, erklärt er. „Du bist die erste Person hier, bei der etwas passiert.“ Er blättert zurück. „Gestern hast du dreimal geseufzt. Bei wem?“
> Ihm sein Heft korrigieren
: „Fünfmal“, sagst du. Ihr geht alles durch, und beim Durchgehen fällt dir etwas auf, das du übersehen hattest. [spur+2 gnade+1]
> Ihn um eine Abschrift bitten
: Er liest dir vor. Es klingt nach jemandem, den du gern kennenlernen würdest. [alle+1 mut+1 i+buch]
> Ihm eine bessere Geschichte diktieren
: Darin bist du größer, und {W} kann sprechen. In zwei Wochen erzählt sie ganz {O}. [list+1 A+1]
# ort.10 wo=o
Im Keller unter der Mühle wird gewürfelt. {G.titel} hält die Bank und hat gute Laune, was nach allem, was man hört, selten ist. „Setz dich“, sagt {G.er}. „Kein Silber heute. Wir spielen um Gefallen.“
> Mitspielen
: Du gewinnst. {G} betrachtet die Würfel, dann dich. „Ein Gefallen“, sagt {G.er}. „Überleg dir gut, wofür.“ [F:dank:G G+1]
> <i:wuerfel> Mit deinen eigenen Würfeln spielen
: Sechs, sechs, sechs. {G} lacht, bis {G.ihm} die Tränen kommen. „Ich habe selten so etwas Freches gesehen“, sagt {G.er} und zahlt. [i- s+8 G+1 list+1]
> Nur zusehen
: Man lernt viel über Menschen, wenn sie verlieren. Über {G} lernst du: {G.er} lässt die Verzweifelten gewinnen. [spur+1 G+1]

// ===== LAGER =====
# lager.1 wo=d
Das Feuer ist klein, damit es niemand sieht. {W} liegt so nah daran, dass es nach warmem Fell riecht. Zum ersten Mal seit Tagen hast du Zeit, dir alles noch einmal durch den Kopf gehen zu lassen, und du merkst, dass du das nicht wolltest.
> Laut darüber reden
: {W} hört zu, als wäre es das Spannendste der Welt. Danach ist es nicht gut. Aber es ist sortiert. [b+1 h spur+1]
> {W} von früher erzählen
: Du erzählst von dem Hund, den du als Kind hattest. {W} rückt ein Stück näher und tut, als wäre es wegen des Feuers. [b+1 h gnade+1]
> Schlafen, solange es geht
: Du träumst nichts. Es ist wunderbar. [hh]
# lager.2 wo=d if=verletzt
{W} leckt an einer Wunde und hört sofort auf, als du hinsiehst. Es ist nicht tief. Es ist auch nicht nichts. Du setzt dich daneben und suchst in deinem Beutel nach etwas, das hilft. Meistens hilft es schon, dass jemand sucht.
> <i:salbe> Die Salbe benutzen
: {W} hält still und sieht dir dabei zu, wie man jemandem zusieht, dem man das Lesen beibringt. Morgen wird es kaum noch humpeln. [i- hh b+1]
> Die Wunde auswaschen und die Nacht durchwachen
: Zweimal fährt es hoch, zweimal legst du ihm die Hand auf. Beim dritten Mal schläft es durch. [h v-1 b+1]
> <i:beeren> Beeren zerdrücken und auftragen
: Die Hälfte landet auf der Wunde, die andere Hälfte in {W}. Beides scheint zu wirken. [i- h v-1]
> Den Kopf von {W} in deinen Schoß legen
: Es ist keine Medizin. Aber der Atem wird ruhiger, und nach einer Stunde merkst du, dass deiner es auch geworden ist. [h b+1]
# lager.3 wo=d if=team2
{W} und {W2} streiten sich. Es geht um den Platz am Feuer, aber natürlich geht es nicht um den Platz am Feuer. {W2} hat sich breitgemacht. {W} hat etwas gesagt, das man nicht übersetzen muss.

Beide sehen dich an und erwarten ein Urteil.
> Dich genau zwischen beide setzen
: Jetzt hat niemand den guten Platz, außer dir. Nach einer Weile lehnt sich von jeder Seite jemand an. [alle+1 h]
> Ein zweites Feuer machen
: Es dauert zehn Minuten, dann liegen beide am neuen. Du ziehst um zum alten und hast es für dich. [list+1 h]
> Sie es austragen lassen
: Es rumpelt, es faucht, dann ist Ruhe. Am Morgen liegen sie übereinander und schnarchen im selben Takt. [b+1 mut+1]
# lager.4 wo=d
Etwas fehlt in deinem Beutel, und etwas ist zu viel darin. Du legst alles in einer Reihe auf die Decke, wie jeden siebten Tag, und {W} geht die Reihe entlang wie ein Hauptmann. Vor einem Stück bleibt es stehen, das du noch nie gesehen hast.
> Es genauer ansehen
: Eine Rauchkugel. An der Schnur hängt ein Zettel: „Für später. Frag nicht.“ Es ist nicht deine Schrift. [i+rauch h F:geheim]
> {W} fragen, ob es das war
: {W} blickt in den Himmel. Noch nie hat sich jemand so sehr für Wolken interessiert. [b+1 i+honig h]
> Alles wieder einpacken und besser zuschnüren
: Ordnung beruhigt. Du findest ganz unten noch drei Silberstücke, die du längst aufgegeben hattest. [s+3 h]
# lager.5 wo=d if=tote
Heute hast du aus Gewohnheit eine Portion zu viel ausgeteilt. Sie steht da und wird kalt. Keiner von den anderen rührt sie an. {W} setzt sich davor, ganz gerade, und hält so etwas wie Wache.
> Den Namen sagen
: Es ist das erste Mal seither. Der Name ist noch ganz. Er passt noch immer in deinen Mund. [alle+1 gnade+1 h]
> Die Portion ins Feuer geben
: Es prasselt und riecht gut. So hätte es ihm gefallen, findest du. [mut+1 h alle+1]
> Aufstehen und ein Stück weggehen
: {W} kommt nach. Es sagt nichts. Es ist einfach da, und du kannst endlich weinen. [b+2 h]
# lager.6 wo=d
Ein alter Mann kommt ans Feuer, ohne zu fragen, und setzt sich. „Darf ich?“, sagt er dann. Er hat keinen Schatten, oder das Feuer steht ungünstig. „Ich gebe eine Geschichte für einen Löffel Suppe“, sagt er. „Eine wahre kostet zwei.“
> Eine wahre, zwei Löffel
: Er erzählt von dir. Von etwas, das noch nicht passiert ist. „Zu früh“, murmelt er, isst auf und geht. [F:geheim spur+1 h]
> Ihm die ganze Schüssel geben
: Er weint beim Essen. „Dreihundert Jahre“, sagt er, „und immer hat jemand die Löffel gezählt.“ Am Morgen liegt eine Feder in der Schüssel. [gnade+2 i+feder h]
> Fragen, wo sein Schatten ist
: „Verspielt“, sagt er fröhlich. „Gegen einen besseren.“ Er steht auf, und die Dunkelheit steht mit auf. [mut+1 list+1 h]
# lager.7 wo=d
{W} hat heute etwas Neues gelernt und ist entsetzlich stolz darauf. Es zeigt es dir zum vierten Mal. Beim ersten Mal ist ein Busch umgefallen. Beim zweiten Mal du. Jetzt steht es wieder da, die Augen leuchtend, und wartet.
> „Noch einmal.“
: Es übt bis zum Umfallen. Beim siebten Mal klappt es richtig, und keiner von euch beiden weiß genau, was gerade passiert ist. [b+1 h mut+1]
~W hat dir bei {O} etwas gezeigt, das keiner von euch erklären kann
> Zeigen, was du selbst kannst
: Du kannst mit den Ohren wackeln. {W} ist außer sich. Damit hast du heute gewonnen. [b+2 h]
> Es mit einem echten Ziel versuchen lassen
: Der Felsen ist jetzt zwei Felsen. Ihr seht euch an und geht sehr schnell woandershin. [mut+1 b+1 h]
# lager.8 wo=d
In der Nacht läuten irgendwo Glocken, und alle deine Gefährten heben gleichzeitig den Kopf. Du zählst mit. Bei zwölf hören sie auf. Dann kommt, nach einer langen Pause, noch ein Schlag.

{W} steht auf und stellt sich zwischen dich und die Dunkelheit.
> Aufstehen und dich danebenstellen
: Was immer da draußen steht, sieht jetzt zwei. Es überlegt. Dann knackt ein Ast, und es geht. [b+1 mut+1 h]
> Das Feuer löschen
: Ihr liegt still in der Schwärze. Etwas geht einmal um euch herum, ganz nah, und seufzt. [list+1 h F:geheim]
> „Komm ruhig her!“, rufen
: Ein verlegener Glöckner tritt ins Licht. Er hatte sich verzählt und wollte sich entschuldigen. Er hat Kuchen dabei. [gnade+1 h i+beeren]
# lager.9 wo=d
Du flickst deinen Mantel. In der Naht steckt ein Stück Papier, klein gefaltet, sehr alt. Du trägst diesen Mantel, seit du denken kannst. Du hast die Naht nie bemerkt. {W} schnuppert daran und legt dann die Pfote darauf, damit der Wind es nicht nimmt.
> Es lesen
: „Falls du zweifelst: Du warst gewollt.“ Mehr steht da nicht. Du liest es sehr oft. [alle+1 gnade+1 h]
> Es wieder einnähen, ungelesen
: Es gibt Dinge, die man aufheben muss, bis man sie braucht. Du nähst mit kleinen Stichen. [F:geheim h mut+1]
> Es verbrennen
: Die Flamme wird kurz grün. Dir ist, als hätte jemand sehr weit weg aufgeatmet. [mut+1 h list+1]
# lager.10 wo=d
Regen auf dem Zeltdach. {W} träumt und zuckt dabei mit den Beinen. Du hast nichts zu tun und niemanden, der etwas von dir will. Es ist ein so fremdes Gefühl, dass du dreimal nachsiehst, ob du etwas vergessen hast.
> Dem Regen zuhören
: Irgendwann merkst du, dass er einen Rhythmus hat. Irgendwann merkst du gar nichts mehr. [hh]
> Einen Brief schreiben
: An wen, das entscheidest du später. Die erste Zeile lautet: „Mir geht es gut.“ Du überlegst, ob das stimmt. Es stimmt beinahe. [gnade+1 h i+brief]
> Pläne schmieden
: Mit einem Stock im Schlamm. Der Regen wischt sie weg, aber du hast sie jetzt im Kopf. [spur+1 h list+1]
# lager.11 wo=d if=s6
Das Silber in deinem Beutel klirrt bei jedem Schritt, und heute Nacht sitzt jemand hinter dem Baum und hat das auch gehört. Es ist eine junge Frau, dünn wie ein Zweig, mit einem Messer, das zittert. „Alles“, sagt sie. „Bitte.“
> Ihr die Hälfte geben und dich nicht wehren
: „Warum?“, fragt sie. „Weil du bitte gesagt hast.“ Sie rennt nicht. Sie geht rückwärts und lässt dich nicht aus den Augen. [s-4 gnade+2 F:dank]
> Ihr einen Platz am Feuer anbieten
: Das Messer fällt ins Laub. Sie isst drei Portionen und schläft im Sitzen ein. Am Morgen ist sie fort, und dein Holz ist gehackt. [gnade+1 h i+dolch]
> {W} aufstehen lassen
: Mehr braucht es nicht. Sie ist schon fort, bevor {W} ganz auf den Beinen ist. Du schläfst schlecht. [mut+1 gnade-1]
# lager.12 wo=d
Ein Wasserfall, warm, mitten im kalten Wald. Dampf steigt auf. Jemand hat hier vor langer Zeit Bänke in den Fels gehauen, für Hintern in sehr verschiedenen Größen. {W} ist schon drin, bis zum Kinn, und hat einen Ausdruck reinen Glücks.
> Hineinspringen
: Du bleibst, bis deine Finger aussehen wie die einer alten Frau. Alle Knochen, die dir wehtaten, haben es vergessen. [hh alle+1]
> Zuerst nachsehen, wer die Bänke benutzt
: Auf der größten liegt ein Handtuch. Es ist noch feucht. Du verbeugst dich in Richtung Wald und nimmst eine kleine. [hh gnade+1]
> Einen Schlauch von dem Wasser abfüllen
: Wer weiß, wofür es gut ist. {W} findet, du verstehst das Prinzip nicht. [h i+gegengift]

// ===== VERWANDLUNG =====
# wandel.1 wo=d
Du wachst auf, weil es hell ist, obwohl es Nacht sein müsste. Das Licht kommt von {W}. Es steht ein Stück abseits, als wollte es niemanden stören, und zittert am ganzen Leib. Es hat Angst. Es ist auch etwas anderes, größer als Angst.

Es sieht dich an und wartet. Es würde das hier für dich aufhalten, das begreifst du plötzlich. Wenn du es bittest.
> „Hab keine Angst. Ich bin da.“
: Das Licht verschluckt alles. Als du wieder sehen kannst, steht {W} vor dir, und du musst zweimal hinsehen, bis du in den neuen Augen das alte {ALT} findest. [wandel b+1]
> Es umarmen und bitten, so zu bleiben
: Das Licht wird schwächer und erlischt. {W} drückt die Stirn in deine Schulter. Vielleicht ein andermal. Vielleicht nie. Es ist gut so. [b+2]
# wandel.2 wo=d
{W} frisst seit drei Tagen nicht. Es kratzt sich, es wandert umher, es schaut in jede Pfütze, als hätte es dort jemand anderen erwartet. Heute Abend steigt es auf einen Felsen und ruft, und seine Stimme bricht in der Mitte und wird tiefer.

Rundherum wird der Wald still. Alle dort scheinen zu wissen, was jetzt kommt.
> Mit hinaufklettern
: Oben ist es heiß und hell und riecht nach Gewitter. Dann ist es vorbei. Aus dem {ALT} ist {W} geworden. Es sieht an sich herunter und dann zu dir, als bräuchte es deine Meinung. [wandel b+1 mut+1]
> Unten warten und ihm den Augenblick lassen
: Als es herunterkommt, ist es nicht mehr {ALT}. Es ist {W}. Aber es setzt sich auf genau dieselbe Stelle neben dir wie immer. [wandel b+1 gnade+1]

// ===== KAMPF: AUFTAKT UND WECHSEL =====
# auftakt.1
{F} nimmt Maß. {F.zeichen} Es gibt einen Augenblick vor jedem Kampf, in dem noch alles möglich ist, sogar Frieden. Dieser hier dauert genau so lang wie ein Lidschlag.

Du musst entscheiden, wer dir jetzt den Rücken freihält. Oder die Brust.
# auftakt.2
Man erzählt, {F} {F.tut}. Man erzählt es am warmen Ofen. Hier, drei Schritte entfernt, klingt es anders. {F.zeichen}

Deine Gefährten sehen dich an. Jeder von ihnen würde gehen. Nur einer kann der Richtige sein.
# auftakt.3
Alles wird langsam. Der Staub, dein Atem, die Vögel. {F} steht vor euch und hat seine Entscheidung schon getroffen. {F.zeichen}

Jetzt bist du dran.
# wechsel.1
{F} wartet nicht, bis du fertig getrauert hast. Es kommt schon wieder näher. Hinter dir drängen sich die anderen, und du spürst jeden Blick im Rücken.
# wechsel.2
Du ziehst deinen Gefährten aus dem Staub, so sanft es in der Eile geht. {F} umkreist euch. Jemand muss jetzt vortreten, oder es ist vorbei.

// ===== KAMPF =====
# kampf.1
{F} holt tief Luft. Seine Brust hebt sich, und in seinem Rachen sammelt sich etwas, das gleich herauskommt. Es steht dabei vollkommen still. Einen Atemzug lang ist seine Kehle ungeschützt, danach ist alles vor ihm in Gefahr.
> „Jetzt! Auf die Kehle!“
: {W} ist da, bevor der Atem es ist. {F} verschluckt den eigenen Angriff und taumelt. [q+2]
> „Hinter den Felsen!“
: {W} rollt sich weg. Wo es stand, ist jetzt nichts mehr, was man noch benennen könnte. [q+1]
> „Halt stand!“
: {W} gehorcht. Es ist ein Befehl, den man bereut, sobald man ihn hört. [q-2]
# kampf.2
{F} humpelt. Der linke Lauf knickt ein, immer wieder, und es wirft dir dabei Blicke zu. Einen zu viel, findest du. Vielleicht ist es verletzt. Vielleicht hofft es, dass du das denkst.
> Nachsetzen, solange es schwach ist
: Es war nicht schwach. {W} rennt geradewegs in den Schlag, der die ganze Zeit auf es gewartet hat. [q-2]
> Abstand halten und es weiter humpeln lassen
: Nach einer Weile vergisst {F}, welches Bein es war. Als es das merkt, ist {W} schon hinter ihm. [q+2]
> Einen Stein nach dem linken Lauf werfen
: Es springt mühelos zur Seite. Gut. Jetzt weißt du es wenigstens. [q+1]
# kampf.3
Ihr kämpft am Rand einer Böschung. {F} steht oben, {W} unten, und jeder Angriff rollt bergab auf euch zu wie eine Lawine. Aber die Erde dort oben ist weich vom Regen, und {F} ist schwer.
> Unter ihm graben lassen, bis der Rand nachgibt
: Ein Riss, ein Rutschen, ein sehr überraschtes Gesicht. {F} kommt mit dem halben Hang herunter. [q+2]
> Bergauf stürmen
: Mut ist schön. Steigung ist stärker. {W} kommt schneller wieder unten an, als es hinaufgelaufen ist. [q-2]
> Seitlich ausweichen, bis ihr auf gleicher Höhe seid
: Es kostet Kraft, aber jetzt steht ihr euch gegenüber, wie es sich gehört. [q+1]
# kampf.4
{F} greift an, trifft daneben und greift sofort wieder an. Und noch einmal. Es schlägt nach allem, auch nach seinem eigenen Schatten. Es ist wütend, und Wut macht stark, blind und müde, in dieser Reihenfolge.
> {W} tänzeln lassen, bis es sich verausgabt
: Ausweichen, ausweichen, ausweichen. Der letzte Schlag von {F} ist nur noch eine Geste. Dann ist {W} dran. [q+2]
> Schlag um Schlag erwidern
: Es ist ein ehrlicher Tausch, und {F} hat gerade mehr zu geben. [q-1]
> Es noch wütender machen
: Es funktioniert besser, als dir lieb ist. Aber es sieht {W} nicht mehr kommen. [q+1]
# kampf.5 if=wild
Zwischen zwei Angriffen siehst du es: Hinter {F}, im Dornbusch, bewegen sich drei kleine Paar Augen. {F} hat euch nicht angegriffen. Es hat sich zwischen euch und den Busch gestellt.
> {W} zurückrufen und langsam rückwärts gehen
: Fünf Schritte. Zehn. {F} lässt die Schultern sinken. Es verfolgt euch nicht, es atmet nur sehr lange aus. [q+2 gnade+1]
> Auf den Busch zielen, um es abzulenken
: {W} weigert sich. Es sieht dich an, als hättest du in einer fremden Sprache gesprochen. {F} hat dich verstanden. [q-2 b-1 gnade-1]
> Weiterkämpfen, aber weg vom Busch
: Ihr verlagert euch, Schritt für Schritt. {F} versteht, was du tust, und schlägt etwas weniger fest zu. [q+1]
# kampf.6
Regen setzt ein, so dicht, dass du kaum noch etwas siehst. {F} verschwindet darin. Du hörst Schritte links, dann rechts, dann nichts. {W} dreht sich im Kreis und sucht deinen Blick.
> „Augen zu. Hör hin.“
: {W} schließt die Augen. Ein Platschen, ein Drehen, ein Treffer. {F} hatte nicht mit Vertrauen gerechnet. [q+2]
> „Rücken an die Wand!“
: Jetzt kann {F} nur noch von einer Seite kommen. Es kommt von dieser Seite, aber ihr wusstet es. [q+1]
> „Lauf los und such es!“
: {W} rennt in den Regen. Du hörst den Aufprall, und dann hörst du, wer aufgeschrien hat. [q-2]
# kampf.7
{F} hat {W} in die Enge getrieben, zwischen Mauer und Karren. Es lässt sich Zeit für den letzten Schritt. Über ihm, am Kran, schwingt ein Netz voller Fässer sacht im Wind.
> „Das Seil, {W}! Beiß das Seil durch!“
: Acht Fässer. Sieben davon verfehlen {F}. Das achte nicht. [q+2]
> Selbst auf den Karren springen und schreien
: {F} dreht sich nach dir um. Es ist genau das, was du wolltest, und du wolltest es noch nie so wenig. {W} nutzt es. [q+1 mut+1]
> Hoffen, dass {W} stark genug ist
: Es ist stark. Es steht nur mit dem Rücken zur Wand, und die Wand ist auf niemandes Seite. [q-1]
# kampf.8
Ein Patt. {F} und {W} haben sich ineinander verbissen und drücken, Stirn an Stirn, und keiner gibt nach. Du siehst die Muskeln zittern. Wer jetzt zuerst loslässt, verliert den Stand. Oder gewinnt den Schwung.
> „Loslassen und zur Seite!“
: {F} fällt über die eigene Kraft und pflügt mit dem Kinn einen Graben. [q+2]
> „Drücken! Mit allem, was du hast!“
: Einen Fingerbreit gewinnt {W}. Dann noch einen. Es kostet fast alles. [q0]
> {W} anfeuern und beim Namen rufen
: Etwas in {W} richtet sich auf. {F} hat niemanden, der ruft, und spürt es. [q+1 b+1]
# kampf.9 if=gef
{G} pfeift, zwei kurze Töne, und {F} ändert sofort die Richtung. Drei Töne, und es duckt sich. Du fängst an, die Sprache zu verstehen. Es sind gar nicht so viele Wörter.
> Selbst pfeifen, zwei kurze Töne
: {F} schwenkt um, mitten im Sprung, und landet auf dem Rücken. {G} starrt dich an, die Lippen noch gespitzt. [q+2 list+1]
> Warten, bis {G} Luft holt, und dann angreifen
: Genau dazwischen, in der Stille, ist {F} ganz allein. {W} auch, aber {W} ist das gewohnt. [q+1]
> {W} auf {G} losgehen lassen
: {F} braucht kein Kommando, um sich vor {G.ihn} zu werfen. Es trifft {W} mit voller Wucht. [q-2]
# kampf.10 if=gef
Du siehst, wie {F} vor jedem Angriff zu {G} hinüberblickt. Nicht um Befehle zu holen. Um sicherzugehen, dass es {G.ihm} gut geht. Und du siehst, dass {G} es nicht bemerkt.
> „Es hat Angst um dich!“, rufst du {G.ihm} zu
: {G} blinzelt. Für einen Moment sieht {G.er} {F} an wie zum ersten Mal. In diesem Moment gehört das Feld euch. [q+2 gnade+1]
> <list> {W} so tun lassen, als griffe es {G} an
: {F} wirft sich in einen Schlag, der nie kommt. {W} steht schon auf der anderen Seite. [q+2 list+1]
> Es ausnutzen und hart zuschlagen
: Es ist wirksam. Es fühlt sich an, als hättest du jemandem beim Beten auf den Kopf gehauen. [q+1 gnade-1]
> Ignorieren und weitermachen
: Der Kampf bleibt, was er ist: laut, staubig, offen. [q0]
# kampf.11 if=vorn
{F} taumelt. Es ist fast vorbei. {W} blickt zu dir zurück, den letzten Schlag schon in den Gliedern, und wartet auf ein Wort. {F} hebt den Kopf nicht mehr. Es wartet auch.
> „Beende es.“
: {W} beendet es, schnell und ohne Grausamkeit. [q+2]
> „Lass es aufstehen, wenn es kann.“
: Es kann. Aber es greift nicht mehr an. Es steht nur da und versucht zu verstehen, wer ihr seid. [q+2 gnade+1]
> Dich umdrehen und feiern
: Man dreht sich nie um. Das lernt man genau einmal. [q-2]
# kampf.12 if=hinten
{W} liegt halb auf der Seite. Es will aufstehen und schafft es nicht gleich. {F} kommt näher, ohne Eile. Du hast noch Zeit für einen einzigen Satz.
> „Bleib unten. Warte.“
: {W} rührt sich nicht. {F} beugt sich hinunter, um nachzusehen. Das war ein Fehler. [q+2]
> „Steh auf! Los!“
: Es steht auf, weil du es bist, der es sagt. Es hätte eine Pause gebraucht. [q-1 b+1]
> Dich selbst dazwischenstellen
: {F} bleibt stehen. Menschen tun das eigentlich nicht. Die Verwirrung reicht für drei Atemzüge, und die braucht {W}. [q+1 mut+1 b+1]
# kampf.13
Ein morscher Steg, darunter schwarzes Wasser. {F} ist schwerer als {W}, und jeder Schritt lässt die Bretter stöhnen. Es hat es selbst bemerkt und setzt die Füße jetzt vorsichtig auf die Balken.
> <wasser> {W} ins Wasser springen und von unten kommen lassen
: Eine Stille. Eine Blase. Dann bricht der Steg auf, und zwar genau dort. [q+2]
> {W} auf und ab springen lassen
: Das dritte Brett gibt nach, dann das vierte. {F} hängt bis zur Hüfte im Holz und schimpft. [q+2]
> Auf dem Steg weiterkämpfen, als wäre nichts
: Ihr tretet beide auf dieselbe schlechte Stelle. {F} hat die längeren Beine. [q-1]
> Zurück ans feste Ufer
: Dort ist es ein gewöhnlicher Kampf. Gewöhnlich ist manchmal genug. [q0]
# kampf.14 th=f
Alles um {F} brennt, und es steht mitten darin wie in einem warmen Bad. Die Hitze drückt {W} zurück. Aber Feuer frisst, und du siehst, dass rundherum schon nicht mehr viel zum Fressen da ist.
> Warten, bis die Flammen nichts mehr haben
: Sie werden kleiner, dann blau, dann Rauch. {F} steht plötzlich sehr nackt da. [q+2]
> <wasser> {W} den Regen vorwegnehmen lassen
: Es zischt so laut, dass dir die Ohren klingen. Aus dem Dampf kommt nur einer angelaufen. {W}. [q+2 b+1]
> Durch das Feuer springen
: {W} ist auf der anderen Seite, aber es ist nicht mehr dasselbe {W}, das gesprungen ist. Es riecht nach Fell. [q-1]
# kampf.15 th=w
Das Wasser steigt. {F} hat es mitgebracht oder gerufen, es macht keinen Unterschied. Es reicht {W} schon bis zum Bauch, und {F} bewegt sich darin wie ein Gedanke. Links ragt ein Felsen aus der Flut.
> „Auf den Felsen!“
: Von dort oben gehört die Schwerkraft euch. {F} muss jetzt zu euch kommen. [q+2]
> <licht> „Das Wasser, {W}. Einmal, mit allem.“
: Ein Blitz, ein Dampfstoß, und das ganze Becken sagt {F} seine Meinung. [q+2]
> Im Wasser weiterkämpfen
: {W} schluckt mehr davon, als es austeilt. [q-2]
# kampf.16 th=ot
{F} ist da und gleichzeitig nicht da. {W} schlägt hindurch wie durch Rauch. Aber jedes Mal, bevor es selbst angreift, wird es für einen Herzschlag dicht. Der Boden knirscht dann unter ihm.
> „Warte auf das Knirschen!“
: Nichts. Nichts. Knirschen. {W} trifft etwas, das sehr überrascht ist, getroffen zu werden. [q+2]
> <geist> {W} ihm dorthin folgen lassen, wo es hingeht
: Für einen Augenblick seid ihr allein auf dem Feld, du und der Staub. Dann kommen beide zurück, und nur eins davon steht. [q+2]
> Einfach schneller zuschlagen
: Zehn Schläge ins Leere machen müde. Den elften teilt {F} aus. [q-2]
> Mehl in die Luft werfen
: Du weißt nicht, warum du Mehl dabeihast. Aber jetzt sieht man, wo es ist. [q+1]
# kampf.17 th=l
Auf einmal sind da drei {F}. Sie grinsen alle drei. Sie umkreisen {W} im selben Takt, und keines hinterlässt eine Spur im nassen Sand. Halt. Eines schon.
> Auf die Fußspuren zeigen
: {W} rennt an zwei Trugbildern vorbei und mitten in das dritte. Das Grinsen fällt dreimal gleichzeitig. [q+2]
> Das mittlere angreifen, es ist immer das mittlere
: Es ist nie das mittlere. [q-2]
> <list> {W} sein eigenes Spiel spielen lassen
: {W} setzt sich hin und gähnt. Die drei sehen sich irritiert an. Das echte kommt näher, um nachzusehen. [q+2]
# kampf.18 th=gu
Ein süßer Geruch liegt in der Luft, und deine Knie werden weich. {F} hat aufgehört anzugreifen. Es wartet nur noch. Was es verströmt, tut die Arbeit für es, langsam und gründlich. Der Wind kommt von links.
> Auf die Windseite wechseln
: Zehn Schritte, und die Luft ist wieder Luft. {F} atmet jetzt seine eigene Medizin. [q+2]
> Tief Luft holen und es schnell zu Ende bringen
: Tief Luft holen war der falsche Teil dieses Plans. [q-2]
> <licht> {W} den Dunst anzünden lassen
: Es macht nur „wuff“, ganz leise. Danach hat niemand auf der Wiese mehr Augenbrauen. {F} auch nicht. [q+1]
> Ein nasses Tuch über Mund und Nase ziehen
: Es riecht nach altem Hemd, und es hilft. {W} hält die Luft an und dich im Auge. [q+1]
# kampf.19 th=bh
{F} ist einfach zu stark. Jeder Schlag, den {W} abfängt, schiebt es einen Schritt zurück. Aber {F} braucht nach jedem Schlag eine Pause, einen halben Atemzug, in dem es sich wieder aufrichtet.
> In die Pausen schlagen
: Ein Schlag von {F}, zwei von {W}. Es ist wie Tanzen mit einem Schrank. [q+2]
> Kraft gegen Kraft
: Es wird viel Staub aufgewirbelt. Als er sich legt, liegt {W} darunter. [q-2]
> Es dazu bringen, auf etwas Hartes zu schlagen
: {W} duckt sich, und der Brunnen hinter ihm bekommt, was es bekommen hätte. {F} schüttelt die Pfote. [q+2 list+1]
# kampf.20 th=e
Die Luft summt. {F} lädt sich auf, und jedes Haar auf deinen Armen zeigt in seine Richtung. Neben dir ragt ein alter Zaunpfahl aus Eisen aus der Erde.
> {W} hinter den Eisenpfahl rufen
: Der Blitz hat eine Schwäche für Eisen. Der Pfahl glüht, {W} nicht, und {F} ist leer. [q+2]
> Schneller sein als der Blitz
: Nein. [q-2]
> <kraft> {W} den Pfahl herausreißen und werfen lassen
: Er steckt jetzt vor {F} im Boden, und jeder Blitz geht artig dort hinein. {F} ist den Tränen nahe. [q+2]
> Flach hinlegen, beide
: Es donnert über euch hinweg. Ihr riecht beide etwas angebrannt, aber ihr seid noch da. [q+1]
# kampf.21 th=mk
{F} kämpft nicht wie ein Tier. Es kämpft wie jemand, der ein altes Lied aufsagt. Jede Bewegung hat ihren Platz. Nach dem dritten Vers weißt du, wie der vierte geht.
> {W} im vierten Vers dazwischengehen lassen
: Dort, wo die Pause ist, steht plötzlich {W}. {F} verliert den Takt und zum ersten Mal die Haltung. [q+2]
> Dich verneigen, wenn die Strophe endet
: {F} hält inne. Es erwidert die Verneigung. Danach ist der Kampf ein anderer, beinahe eine Unterhaltung. [q+1 gnade+1]
> Dagegenhalten, so laut und wild ihr könnt
: Es kennt auch die Strophe für laute, wilde Gegner. [q-2]
# kampf.22 th=jr
{F} lässt euch nicht aus den Augen. Jedes Mal, wenn {W} zurückweicht, wird es schneller. Jedes Mal, wenn {W} stehen bleibt, bleibt es auch stehen. Es ist eine sehr alte Regel, und einer von euch hat sie gerade verstanden.
> „Nicht weichen. Geh auf es zu.“
: Ein Schritt nach vorn. Noch einer. In den Augen von {F} dreht sich etwas um. Auf einmal ist es selbst die Beute. [q+2]
> „Weg hier, und dann von der Seite!“
: Wegrennen kann {F} besser lesen als ihr. Es ist schon da, als {W} ankommt. [q-2]
> Stehen bleiben und warten, wer zuerst blinzelt
: Eine Ewigkeit. Dann schüttelt {F} den Kopf, als hätte es eine Fliege geärgert. [q+1]
# kampf.23 th=s
{F} will gar nicht kämpfen. Man sieht es an jedem Schlag, er kommt immer ein wenig zu spät und tut immer ein wenig zu wenig weh. Aber irgendetwas zwingt es. Es sieht dich an, als wüsstest du vielleicht einen Ausweg.
> „Du musst das nicht tun.“
: Es bleibt stehen. Etwas in ihm ringt mit etwas anderem. {W} tritt vor und stupst es an, ganz leicht, und es kippt um vor Erleichterung. [q+2 gnade+1]
> <heil> {W} sich danebensetzen lassen
: Ihr seht zwei Wesen dabei zu, wie sie nebeneinander im Gras sitzen. Es ist der stillste Teil des Kampfes, und er entscheidet ihn. [q+2]
> Es schnell und hart beenden
: Es wehrt sich nicht richtig. Das macht es nicht leichter. [q+1 gnade-1]
# kampf.24
Die Sonne steht tief, genau hinter {F}. {W} blinzelt und trifft daneben, einmal, zweimal. Du legst die Hand über die Augen und siehst, wie lang die Schatten geworden sind.
> „Dreht euch! Bring es dazu, in die Sonne zu sehen!“
: Ein halber Kreis, und jetzt blinzelt {F}. {W} hat auf einmal sehr viel Zeit. [q+2]
> „Achte auf seinen Schatten!“
: {W} schaut auf den Boden statt in das Licht. Der Schatten verrät jeden Schlag, bevor er kommt. [q+2]
> „Mach die Augen auf!“
: Das ist kein Rat. {W} macht sie trotzdem auf und sieht nur Weiß. [q-1]
# kampf.25
{F} hat {W} gepackt und drückt zu. {W} strampelt, dann strampelt es weniger. Es sind vielleicht noch zehn Sekunden. Zu deinen Füßen liegt ein Eimer, und im Eimer ist, dem Geruch nach, Fischabfall.
> Den Eimer über {F} ausleeren
: Es gibt Dinge, über die man lange nicht hinwegkommt. {F} lässt alles los, um sich das Gesicht zu wischen. [q+2 list+1]
> „Beiß zu, {W}!“
: {W} beißt. {F} brüllt. Der Griff lockert sich um genau das, was nötig ist. [q+1]
> Mit bloßen Händen an {F} zerren
: Du bist sehr tapfer und wiegst so viel wie ein Bein von {F}. Es sind keine zehn Sekunden mehr. [q-1 mut+1]
> Warten, ob {W} sich selbst befreit
: Fünf Sekunden. Drei. Es befreit sich nicht. [q-2 b-1]
# kampf.26
Zuschauer sind gekommen, sie kommen immer. Ein Kind hat sich nach vorn gedrängt und steht jetzt viel zu nah. {F} holt gerade aus, und wenn {W} ausweicht, trifft der Schlag den Falschen.
> Zu dem Kind hechten
: Du hast es, ihr rollt durch den Staub. {W} kann jetzt ausweichen und tut es, und der Gegenschlag sitzt. [q+1 gnade+2]
> {W} den Schlag nehmen lassen
: {W} hat das Kind auch gesehen. Es bleibt stehen, bevor du etwas sagst. Es tut dir mehr weh als alles heute. [q-1 b+2 gnade+1]
> „Ausweichen!“
: {W} hört zum ersten Mal nicht auf dich. Es stellt sich davor. Später wird es dich lange ansehen. [q-2 b-1]
# kampf.27
{F} weicht zurück, und {W} setzt nach, und {F} weicht weiter zurück. Es geht zu leicht. Ihr seid schon fast in der engen Gasse, und dort wäre für {W} kein Platz mehr, sich zu drehen.
> „Stopp. Keinen Schritt weiter.“
: {W} steht wie angewurzelt. Aus der Gasse kommt ein enttäuschtes Knurren und dann, weil ihm nichts Besseres einfällt, {F} selbst. Genau vor {W}. [q+2]
> „Hinterher!“
: In der Gasse ist es sehr eng, sehr dunkel und sehr schnell vorbei. [q-2]
> <licht> {W} in die Gasse leuchten lassen
: Man sieht alles: die Falle, die Kisten, {F} mit erhobener Pfote. Es ist eine peinliche Situation. [q+2]
# kampf.28
Für einen Moment hören beide auf. Sie atmen. {F} sieht auf das Blut an seiner Pfote, und du weißt nicht, wessen es ist. Es ist die Art von Pause, in der man noch etwas sagen kann.
> „Reicht das nicht?“
: {F} überlegt wirklich. Als es wieder angreift, fehlt etwas. Der Wille vielleicht. [q+1 gnade+1]
> {W} in Ruhe Luft holen lassen
: Drei tiefe Züge. Als {F} kommt, ist {W} so wach wie am Anfang. [q+1]
> Die Pause brechen und zuschlagen
: Es ist wirksam und nicht schön. {F} hatte dir gerade geglaubt. [q+2 gnade-1]
> Selbst eine Pause machen und nach dem Beutel sehen
: Als du aufsiehst, ist {F} viel näher, als es war. [q-2]

// ===== NACH DEM KAMPF: SIEG =====
# siegwild.1
{F} liegt im Gras und sieht zu {W} hinauf. Es ist nicht böse. Es ist die Art, wie man jemanden ansieht, der endlich einmal zugehört hat. {W} tritt einen Schritt zurück und lässt ihm Platz.
> Ihm aufhelfen
: Es kommt auf die Beine, wackelig, und geht keine zwei Schritte weit fort. Dann noch einmal zwei Schritte, in eure Richtung. [p+ gnade+1]
> Seine Wunden versorgen und es gehen lassen
: Es sieht sich am Waldrand noch einmal um. Du hast so ein Gefühl, dass es sich euren Geruch merkt. [p~ gnade+1]
> Weitergehen
: Hinter euch richtet es sich langsam auf. Es folgt euch nicht. [mut+1]
# siegwild.2
Es ist vorbei. {F} hat den Kopf gesenkt, und der Wald macht wieder Geräusche. Unter der Stelle, die es verteidigt hat, schimmert etwas im Laub.
> Nachsehen
: Ein kleiner Vorrat, sorgsam versteckt: Beeren, eine Glocke, ein Milchzahn. Du nimmst nur die Beeren und deckst den Rest wieder zu. [i+beeren p~]
> {F} fragen, was es da bewacht
: Es schiebt das Laub beiseite. Ein leeres Nest. Es ist schon lange leer. Ihr sitzt eine Weile zusammen davor. Dann geht es mit euch. [p+ gnade+1]
> Alles nehmen
: Silber ist auch dabei. {F} sieht zu und rührt sich nicht. Es prägt sich nur alles ein. [s+5 p! gnade-1]
# siegwild.3
{W} steht noch, schwer atmend, und {F} steht auch noch, und dann fangen beide gleichzeitig an zu gähnen. Der Kampf ist aus, ohne dass jemand es beschlossen hätte.
> Dein Brot in drei Teile brechen
: Man isst schweigend. Am Ende leckt {F} sich das Maul und schaut fragend, wohin es jetzt geht. [p+]
> {W} loben, bis es sich windet
: {W} tut, als wäre das nichts gewesen. Es geht die nächste Stunde auf Zehenspitzen. [b+1 mut+1]
> Den Weg freimachen
: {F} geht an euch vorbei, so nah, dass sein Fell deine Hand streift. Es war keine Absicht. Oder doch. [p~]
# siegfig.1
{F} liegt am Boden, und {G} lässt sich daneben auf die Knie fallen, als hätte {G.er} den Rest der Welt vergessen. „Steh auf“, flüstert {G.er}. „Bitte steh auf.“ {F} hebt den Kopf, nur ein wenig. Es reicht.

{G} sieht zu dir hoch. „Na los“, sagt {G.er}. „Bring es zu Ende.“
> {G.ihm} die Hand reichen
: {G} starrt die Hand an, als wäre sie eine Falle. Dann nimmt {G.er} sie. [G+2 gnade+1]
~G {G.ihm} die Hand gereicht hast, als {G.er} am Boden lag
> <i:salbe> {F} versorgen
: „Warum?“, fragt {G}. Du bist beschäftigt und antwortest nicht. {F} leckt dir über die Finger. [i- G+3 gnade+2 F:dank:G]
~G {G.sein}en Gefährten versorgt hast, nachdem ihr gekämpft hattet
> „Verschwinde. Und komm nicht wieder.“
: {G} hebt {F} hoch, so schwer es ist, und trägt es davon. {G.Er} dreht sich nicht um. Noch nicht. [G-1 mut+1 F:rache:G]
~G {G.ihn} davongejagt hast
# siegfig.2
Stille. {G} steht mit hängenden Armen da. Ohne {F} neben sich wirkt {G.er} plötzlich viel kleiner. „Das war alles, was ich hatte“, sagt {G.er}, mehr zu sich selbst.
> Fragen, warum {G.er} das alles tut
: Erst lacht {G}. Dann erzählt {G.er}, und es dauert länger, als der Kampf gedauert hat. Du verstehst es nicht ganz. Du verstehst genug. [G+2 spur+2 gnade+1]
~G zugehört hast, nachdem alles vorbei war
> {G.ihm} das Silber abnehmen
: Es ist nicht viel. {G} hilft dir sogar, die Tasche zu öffnen. [s+6 G-2 list+1]
> Gehen, ohne etwas zu sagen
: Nach zwanzig Schritten hörst du {G} rufen: „Das nächste Mal!“ Es klingt fast wie eine Bitte. [G-1 mut+1]
# siegfig.3
{F} gibt auf, und es gibt vor allem {G} auf. Es sieht {G.ihn} an, dann {W}, und dann setzt es sich hin, genau in die Mitte zwischen euch. {G} wird rot vor Wut. „Komm sofort her!“ {F} rührt sich nicht.
> „Lass es selbst entscheiden.“
: {F} denkt lange nach. Dann geht es zurück zu {G}, aber langsam, und mit einem Blick, der sagt: Das war das letzte Mal. {G} hat ihn gesehen. [G+1 gnade+1]
~G {G.sein}em Gefährten die Wahl gelassen hast
> Ihm einen Platz bei euch anbieten
: {F} steht auf. {G} öffnet den Mund und schließt ihn wieder. Es geht keine drei Atemzüge, dann seid ihr einer mehr. [p+ G-3 F:rache:G]
~G {G.ihm} den einzigen Gefährten genommen hast
> Dich um {W} kümmern und die beiden allein lassen
: Als du aufsiehst, sind sie fort. Im Staub sind zwei Spuren, weit auseinander, und nach einer Weile etwas näher. [b+1 h]

// ===== NACH DEM KAMPF: NIEDERLAGE =====
# nieder.1 wo=d
Du kommst zu dir, und es riecht nach Heu. {W} liegt neben dir, verbunden, und schläft. Eine Bäuerin rührt in einem Topf. „Zwei Tage“, sagt sie, ohne sich umzudrehen. „Jemand hat euch vor meine Tür gelegt. Hat geklopft und war fort.“
> Fragen, wie es ausgesehen hat
: „Groß“, sagt sie. „Und es sah aus, als täte es ihm leid.“ [spur+1 h uhr+1]
> Aufstehen und sofort weiter
: Beim dritten Versuch klappt es. Sie packt dir Beeren ein und schüttelt dabei den Kopf. [i+beeren mut+1]
> Bleiben, bis {W} wieder laufen kann
: Du melkst, du mistest, du schläfst. Am vierten Tag steht {W} in der Tür und wartet auf dich. [hh uhr+2 gnade+1]
# nieder.2 wo=d
Verloren. Das Wort hat einen Geschmack, wie Blut und Staub. {F} hat euch nicht verfolgt. Es hat euch angesehen, und dann hat es sich umgedreht, als wärt ihr die Mühe nicht mehr wert. Dein Beutel ist leichter als vorhin.
> Suchen, was fehlt
: Das Silber. Alles, was lose war. Dafür findest du im Gras einen Tiegel, den jemand anderes hier verloren hat, an einem ähnlichen Tag. [s-6 i+salbe]
> {W} tragen
: Es ist schwer, und dir zittern die Knie, und du setzt es kein einziges Mal ab. [b+2 gnade+1]
~W wurde nach einer Niederlage bei {O} den ganzen Weg getragen
> Dir schwören, dass das nie wieder passiert
: Schwüre sind billig. Aber dieser hier hält dich in der Nacht warm. [mut+2]
# nieder.3 wo=d
Du wachst in einem Käfig auf Rädern auf. Die Straße rumpelt unter dir. Vorn auf dem Bock sitzen zwei Gestalten und streiten darüber, was ihr wert seid. „Der Mensch nichts“, sagt die eine. „Aber das Wesen da hinten.“
> <list> {W} den Schlüssel holen lassen
: Eine Pfote, ein Klimpern, ein sanfter Klick. Bis sie es merken, seid ihr zwei Hügel weiter. [b+1 list+1]
> Den Boden durchtreten
: Das dritte Brett gibt nach. Ihr fallt auf die Straße und liegt still, bis das Rumpeln verklungen ist. [v+1 mut+1]
> Die beiden gegeneinander aufhetzen
: „Hat er dir vom anderen Käufer erzählt?“, fragst du leise. Zehn Minuten später liegen beide im Graben, und der Schlüssel steckt. [list+2 s+3]
# nieder.4 wo=o
In {O} wissen sie es schon. Niemand lacht. Das wäre leichter. Ein Kind bringt dir Wasser und fragt, ob es sehr wehgetan hat, zu verlieren. {A} steht in der Tür und wartet, was du antwortest.
> „Ja.“
: Das Kind nickt sehr ernst. „Mir auch immer“, sagt es. {A} setzt sich neben dich, und eine Weile sagt niemand etwas. [A+1 gnade+1 h]
> „Beim nächsten Mal nicht.“
: {A} lächelt nicht, aber {A.er} schiebt dir den besseren Stuhl hin. [mut+1 A+1]
> „Es war Absicht.“
: Das Kind glaubt dir. {A} nicht. {A.Er} sagt es nicht, und dafür bist du {A.ihm} dankbar. [list+1]
# nieder.5 wo=d
Ihr seid einen Hang hinuntergestürzt, und das hat euch gerettet. Hier unten ist es still. Zwischen den Farnen steht eine Tür im Fels, die von oben niemand sehen kann. Sie ist nur angelehnt.
> Hineingehen
: Ein Unterschlupf, seit Jahren verlassen, das Bett noch gemacht. An der Wand steht: „Wer das findet, hat wohl auch verloren. Nimm, was du brauchst.“ [hh i+laterne]
> Erst rufen
: „Komm rein“, sagt niemand. Aber es klang freundlich. Ihr schlaft tief, und am Morgen ist Feuer im Ofen. [h F:geheim i+honig]
> Lieber draußen bleiben
: Der Farn ist weich genug. {W} legt sich so, dass du den Hang nicht sehen musst. [b+1]

// ===== WARNUNG UND ABSCHIED =====
# tod.warnung1
{W} liegt da, und das Blut hört nicht auf. Es versucht noch immer aufzustehen, weil du es bist, der es braucht. Seine Beine gehorchen nicht mehr. Du kniest dich hin und spürst unter der Hand, wie das Herz stolpert.

Du bist nicht dumm. Du weißt, was du siehst. Noch ein einziger Fehler, und {W} stirbt hier.
> Alles abbrechen und {W} auf den Armen wegtragen
: Du rennst, und es ist dir egal, wer dich dabei sieht. Hinter dir fällt etwas, das du verloren hast. Unter deiner Hand schlägt das Herz weiter. [gerettet s-3 b+1]
> <i:salbe> Die Salbe auf die Wunde pressen und verschwinden
: Es brennt, {W} schreit, und Schreien ist gut. Schreien ist Leben. Du trägst es fort, ohne dich umzusehen. [i- gerettet b+1]
> {W} bitten, noch einmal aufzustehen
: Und {W} steht auf. Für dich. Es macht einen Schritt nach vorn, dann noch einen. Den dritten nicht mehr. [stirbt]
# tod.warnung2
„Hör auf“, sagt jemand. Vielleicht warst du es selbst. {W} schwankt zwischen dir und dem, was es umbringen wird, und sieht nicht mehr richtig. Es hat aufgehört, sich zu schützen. Es schützt nur noch dich.

Wenn du jetzt weitermachst, wird es das bis zum Ende tun. Es ist kein langer Weg mehr bis dahin.
> Aufgeben, laut und vor allen
: Es ist kein stolzer Satz. Er kostet dich vieles und rettet das Einzige, worauf es ankommt. {W} fällt dir in die Arme. [gerettet gnade+1 b+2]
> <team2> {W2} dazwischenschicken und {W} herausziehen
: {W2} hat schon verstanden. Ein Wall aus Fell und Trotz, und dahinter ziehst du {W} aus dem Licht. [gerettet b+1]
> „Nur noch dieses eine Mal!“
: {W} hört deine Stimme und wirft sich nach vorn. Es war wirklich nur noch dieses eine Mal. [stirbt]
# tod.warnung3
{W} atmet noch. Es klingt, als würde jemand Papier zerreißen, sehr langsam. Alles, was heute falsch gelaufen ist, liegt vor dir im Staub, und du zählst mit: Das warst du. Das auch. Und das.

Es bleibt noch eine Entscheidung übrig, die nicht falsch ist.
> Dich über {W} legen und warten, was geschieht
: Es wird sehr still. Der Schlag kommt nicht. Vielleicht gibt es Dinge, die sogar Feinde nicht tun. Du trägst {W} hinaus. [gerettet gnade+1 b+2]
> Um Hilfe rufen, so laut du kannst
: Jemand hört dich. Fremde Hände, eine Trage, eine Decke. „Gerade noch“, sagt eine Stimme. Du fragst nicht, was sie meint. [gerettet h]
> Die Zähne zusammenbeißen und weitermachen
: Du drehst dich nur kurz weg, um die Lage einzuschätzen. Als du dich wieder umdrehst, ist da kein Geräusch von Papier mehr. [stirbt]
# tod.abschied img=W
Es ist nicht wie in den Liedern. Es gibt kein Licht, und der Wind hört nicht auf. {W} liegt da und sieht aus, als schliefe es, nur dass es im Schlaf immer gezuckt hat. Du sitzt daneben, bis es kalt wird. Dann sitzt du noch immer da.

Die anderen kommen einer nach dem anderen. Keiner sieht dich an. Oder sie sehen dich alle an, du kannst es nicht sagen.
> {W} begraben, mit den eigenen Händen
: Die Erde ist hart. Du brauchst die ganze Nacht. Am Ende legst du einen Stein darauf, und dir fällt kein Satz ein, der groß genug wäre. [vorbei gnade+1]
> Den anderen sagen, dass es deine Schuld war
: Es ist lange still. Dann legt sich jemand neben dich, und noch jemand. Es ist keine Vergebung. Es ist etwas anderes, und du brauchst es mehr. [vorbei alle+1]
> Weitergehen, bevor du nicht mehr kannst
: Du gehst. Einmal drehst du dich um und zählst durch, aus Gewohnheit. [vorbei mut+1]

// ===== FÄDEN: WAS ZURÜCKKOMMT =====
# faden.wildfreund1 wo=d img=P
Du kennst die Spur. {P} steht auf dem Weg, als hätte es hier auf dich gewartet, vielleicht seit gestern, vielleicht seit eurer letzten Begegnung. Es trägt etwas im Maul und legt es dir vor die Füße, sehr vorsichtig.
> Dich hinknien und es begrüßen
: Es drückt den Kopf gegen deine Hand. Diesmal geht es nicht wieder. [p+ fadenweg gnade+1]
> Das Geschenk annehmen
: Ein Topf Honig, nur an einer Seite angeleckt. Es sieht dir zu, bis du probiert hast. Dann läuft es davon, federleicht. [i+honig fadenweg]
# faden.wildfreund2 wo=d
Räuber. Vier Stück, mit Knüppeln und wenig Fantasie. „Das übliche“, sagt der Größte müde. Du greifst schon nach deinem Beutel, da sagt der Kleinste: „Du, Chef.“ Hinter ihnen ist {P} aus dem Wald getreten. Es {P.tut}. Und es kann sich offenbar gut an dich erinnern.
> Freundlich winken
: Der Chef dreht sich um. Dann rennen vier Knüppel in vier Richtungen. {P} setzt sich und sieht sehr zufrieden aus. [s+4 fadenweg mut+1]
> „Darf ich vorstellen?“
: Die Räuber werden sehr höflich. Einer verbeugt sich sogar. {P} begleitet dich danach noch ein Stück. Und dann noch ein Stück. [p+ fadenweg]
# faden.wildfeind1 wo=d img=P
Drei Nächte lang war jemand hinter dir. In der vierten zeigt es sich. {P}. Es hat nichts vergessen. Es {P.tut}, aber heute ist es aus einem anderen Grund hier, und den kennt ihr beide.
> Dich entschuldigen
: Du sagst es einfach. Es legt die Ohren an, hört bis zum Ende zu und geht dann, ohne dich anzurühren. Das Gewicht in deinem Nacken ist fort. [fadenweg gnade+2]
> Dich ihm stellen
: Es hatte viel Zeit, sich diesen Augenblick auszumalen. [k:P fadenweg mut+1]
> Alles, was du an Essen hast, auf den Boden legen
: Es frisst nichts davon. Aber es setzt sich dahinter, wie hinter eine Grenze. Du verstehst: bis hierhin, und nicht weiter. [fadenweg gnade+1]
# faden.verlassen1 wo=d img=P
Am Rand des Lagers sitzt jemand, den du kennst. {P}. Es ist dünner geworden. Über der Schulter hat es eine Narbe, von der du nichts weißt. Es kommt nicht näher. Es ist nur nahe genug, um gesehen zu werden.
> Hingehen und lange nichts sagen
: Es schnuppert an deiner Hand, als müsste es erst nachsehen, ob du es noch bist. Dann seufzt es und rollt sich auf seinem alten Platz zusammen. [zurueck fadenweg gnade+1]
> Eine Schüssel hinstellen und ins Zelt gehen
: Am Morgen ist sie leer, und daneben liegt eine Blume. Es ist weitergezogen. Es wollte nur wissen, ob du noch eine Schüssel übrig hast. [fadenweg gnade+1 alle+1]
# faden.dank1 wo=o
Jemand hat dein Zimmer bezahlt. Und das Abendessen. Und die Reparatur an deinem Stiefel, von der du noch gar nichts wusstest. „Bestellt von {H}“, sagt die Wirtin. „Ich soll ausrichten: Das ist noch lange nicht alles.“
> {H} suchen und dich bedanken
: {H} sitzt im Hof und wird rot. „Du hast damals auch nicht gefragt“, sagt {H.er}. Ihr redet, bis die Laterne ausgeht. [H+1 fadenweg h spur+1]
> Es annehmen und gut schlafen
: Weiße Laken. Du hattest vergessen, dass es weiße Laken gibt. Unter dem Kissen liegt ein Beutel mit Silber. [hh s+6 fadenweg]
> Das Geld für jemanden dalassen, der es nötiger hat
: Die Wirtin nickt und schreibt es an die Tafel. Darunter stehen schon elf Namen. „Das macht hier inzwischen jeder“, sagt sie. „Seit {H}.“ [fadenweg gnade+2]
# faden.dank2 wo=d
Der Weg ist versperrt von sechs Bewaffneten, und du bist zu müde zum Rennen. Da kommt jemand um die Kurve, pfeifend, mit einem Korb Eier. {H}. „Ach, hier steckst du!“, ruft {H.er} dir zu, viel zu laut. „Der ganze Trupp wartet schon! Alle vierzig!“
> Mitspielen
: „Vierzig?“, sagst du streng. „Ich hatte fünfzig bestellt.“ Die sechs sehen sich an und haben plötzlich einen Termin. [list+1 fadenweg H+1]
> Mit offenem Mund dastehen
: Auch das wirkt. „Etwas schüchtern“, erklärt {H}. Hinter der Kurve lacht ihr, bis die Eier kaputt sind. [fadenweg H+1 alle+1]
# faden.schuld1 wo=o
Auf deinem Tisch liegt ein Zettel. „Fällig“, steht darauf, sonst nichts. Du hattest gehofft, dass man es vergisst. Man vergisst es nie. Auf dem Stuhl gegenüber sitzt eine kleine, höfliche Gestalt mit einem Rechenbrett.
> <s6> Bezahlen
: Sechs Silberstücke. Die Gestalt schiebt sechs Kugeln nach rechts, lächelt und schenkt dir zum Abschied eine siebte. [s-6 fadenweg i+muenze]
> Um eine andere Art der Bezahlung bitten
: „Ein Jahr Glück“, schlägt sie vor. „Oder einen Tag Arbeit.“ Du arbeitest. Es ist ein sehr langer Tag. [fadenweg uhr+1 gnade+1]
> Durch das Fenster verschwinden
: Draußen auf der Gasse liegt ein Zettel. „Zuzüglich Zinsen“, steht darauf. [list+1 s-2 mut+1]
# faden.schuld2 wo=d
Etwas geht neben dir her, seit du damals etwas mitgenommen oder etwas versprochen hast, du weißt es kaum noch. Heute bleibt es vor dir stehen. Man kann hindurchsehen. Es hält die Hand auf.
> Ihm geben, was dir am schwersten fällt
: Du erzählst, was du getan hast, bis zum Ende. Als du fertig bist, hat die Gestalt ein Gesicht und nickt. Dann ist da nur noch Weg. [fadenweg gnade+2 alle+1]
> <s4> Ihm Silber geben
: Es lässt die Münzen fallen, eine nach der anderen. Aber es tritt zur Seite. Für heute. [s-4 fadenweg]
> Durch es hindurchgehen
: Es ist, als ginge man durch einen Winter. Auf der anderen Seite sind deine Fingernägel blau, und es ist fort. [fadenweg mut+1 v+1]
# faden.rache1 wo=o
Jemand hat die Tür von außen verriegelt. Dann riechst du den Rauch. Unten auf der Gasse steht {H} und sieht zu deinem Fenster herauf. Kein Triumph in {H.sein}em Gesicht. Nur eine Art von Müdigkeit, die man lange mit sich herumträgt.
> Durch das Fenster springen und {H} zur Rede stellen
: Ihr steht euch gegenüber, beide mit Ruß im Gesicht. „Ich dachte, danach geht es mir besser“, sagt {H}. „Und?“ – „Nein.“ [fadenweg H+1 mut+1 v+1]
> <wasser> {W} das Feuer löschen lassen
: Es dampft. {H} sieht dem Dampf nach. „Dann eben nicht“, sagt {H.er} und geht, langsamer, als man flieht. [fadenweg b+1]
> Um Verzeihung rufen, aus dem brennenden Fenster
: {H} steht lange da. Dann schiebt {H.er} den Riegel zurück. {H.Er} sagt nichts dabei. Du auch nicht. [fadenweg H+2 gnade+1]
~H {H.ihn} um Verzeihung gebeten hast, als es brannte
# faden.rache2 wo=d
Der Mann mit dem Steckbrief ist sehr höflich. „Kopfgeld“, erklärt er. „Privat. Von jemandem, der sich an dich erinnert.“ {P} neben ihm knurrt, offenbar gehört es zum Geschäft. „Ich mache das wirklich nicht gern vor dem Mittagessen.“
> Kämpfen
: „Schade“, sagt er und faltet den Steckbrief ordentlich zusammen. [k:P fadenweg mut+1]
> Ihn zum Mittagessen einladen
: Beim Nachtisch fragt er, was du angestellt hast. Du erzählst es ihm. „Dafür nur vierzig?“, sagt er empört und zerreißt das Blatt. [fadenweg gnade+1 list+1]
> <s5> Das Kopfgeld überbieten
: Er zählt nach, bedankt sich und empfiehlt dir ein gutes Gasthaus. Er schreibt sogar deinen Namen richtig. [s-5 fadenweg]
# faden.geheim1 wo=o
Ein Mädchen zieht dich am Ärmel. „Ich weiß, was du gemacht hast“, sagt es. Dir wird kalt. Es sieht nach links und rechts. „Ich verrate es nicht. Aber ich will wissen, ob es dir leidtut.“
> „Ja.“
: „Gut“, sagt sie. „Dann ist es ja nur halb so schlimm.“ Sie hüpft davon und lässt dich mit der anderen Hälfte stehen. [fadenweg gnade+1]
> „Nein.“
: Sie überlegt. „Meine Oma sagt, das kommt noch“, sagt sie und schenkt dir einen Keks, für später. [fadenweg mut+1 i+beeren]
> „Wer hat dir das erzählt?“
: „Das, was in deinem Schatten sitzt“, sagt sie verwundert, als müsstest du das doch wissen. [spur+1 list+1]
# faden.geheim2 wo=d
In dieser Nacht träumst du von etwas, das du gesehen und niemandem erzählt hast. Als du aufwachst, sitzt {W} vor dir, und du begreifst, dass du im Schlaf gesprochen hast. Alles. Mit Namen.
> {W} den Rest auch noch erzählen
: Es dauert bis zum Morgen. {W} hat dabei die ganze Zeit eine Pfote auf deinem Fuß. Danach träumst du nicht mehr davon. [fadenweg b+2 gnade+1]
~W kennt dein größtes Geheimnis
> „Das bleibt unter uns.“
: {W} neigt den Kopf. Es hat noch nie jemandem etwas weitererzählt. Trotzdem ist es gut, dass du es gesagt hast. [fadenweg b+1]
> So tun, als wäre nichts gewesen
: {W} lässt dir das durchgehen. Es merkt sich nur, dass du es getan hast. [list+1]
`);
})(typeof self !== 'undefined' ? self : globalThis);
