// Pokestory: allgemeine Szenen – Prolog, Begegnungen, Wege, Orte, Lager, Kämpfe, Fäden (Format siehe parse() in pokestory.js)
(function (root) {
  'use strict';
  (root.PS_ROH = root.PS_ROH || []).push(String.raw`
// ===== PROLOG =====
# start.herkunft
Du wachst in einem Straßengraben auf, mit dem Geschmack von Eisen im Mund und einem Bündel im Arm, das offenbar dir gehört. Es regnet, und auf der Straße neben dir hält ein Karren, von dem eine alte Frau so gelassen auf dich heruntersieht, als hätte sie dich genau hier erwartet.

„{N}“, sagt sie. „So steht es jedenfalls in deinem Mantel, und irgendwie muss ich dich ja nennen. Also, {N}, woher kommt jemand wie du?“
> „Aus einem Haus, das es nicht mehr gibt“, sagst du.
: „Dann hast du wohl gelernt, schnell zu packen“, sagt sie und wirft dir einen Tiegel mit Salbe zu, denn wer aus einem Brand kommt, hat nach ihrer Erfahrung immer kaputte Hände. [i+salbe gnade+1]
> „Aus einer Burg“, sagst du, „und zwar durch die Hintertür.“
: Sie betrachtet den Ring an deiner Hand und das ausgebeulte Bündel und stellt fest, dass dort wahrscheinlich gerade jemand das Silber zählt. [i+ring s+6 list+1]
> „Aus den Bergen“, sagst du, „wo nur zählt, wer oben ankommt.“
: „Dann brauchst du ja eigentlich gar keine Straße“, sagt sie und nickt zu dem Seil hinüber, das aus deinem Bündel hängt, „aber das da wirst du ganz bestimmt noch brauchen.“ [i+seil mut+1]
> „Ich weiß es nicht“, gibst du zu.
: Zum ersten Mal lächelt sie. „Endlich eine ehrliche Antwort“, sagt sie und drückt dir einen Kompass in die Hand, der ebenfalls nicht weiß, wo Norden ist, sodass ihr beide gut zusammenpasst. [i+kompass gnade+1]
# start.makel
Sie lässt dich aufsteigen, und eine Weile fahrt ihr schweigend durch den Regen. Der Karren riecht nach Äpfeln und nassem Hund, und als ihr an einem Wegweiser vorbeikommt, fällt dir auf, dass alle seine Schilder in dieselbe Richtung zeigen.

„Jeder, den ich hier auflese, hat etwas an sich, das ihn irgendwann umbringen wird“, sagt sie nach einer Weile. „Bei meinem Mann war es die Höflichkeit. Was ist es bei dir?“
> „Ich kann nicht wegsehen, wenn jemand Hilfe braucht“, sagst du.
: „Das wird dich teuer zu stehen kommen“, sagt sie, aber dann bricht sie ihren Apfel in zwei Hälften und gibt dir die größere. [gnade+2]
> „Ich höre auch dann nicht auf, wenn ich es sollte“, sagst du.
: „So war mein zweiter Mann“, seufzt sie, „und der liegt jetzt auf der anderen Seite des Flusses begraben und zum Teil auch auf dieser.“ [mut+2]
> „Ich lüge, bevor ich nachdenke“, sagst du.
: Sie kneift die Augen zusammen und überlegt, ob das gerade die Wahrheit gewesen ist, und dann muss sie zugeben, dass du wirklich gut darin bist. [list+2]
# start.partner
Als der Regen aufhört, hält die Alte den Karren an einer Lichtung an, ohne dir zu erklären, warum. Im hohen Gras sitzen drei Wesen, weit voneinander entfernt, und obwohl alle drei zu euch herübersehen, läuft keines von ihnen weg.

„Auf dieser Straße kommt niemand weit, der allein geht“, sagt sie. „Du kannst sie nicht alle mitnehmen, und du kannst auch nicht bestimmen, was du für sie sein wirst. Aber du kannst zu einem von ihnen hinübergehen und sehen, was passiert.“
> Du gehst hinüber.
: Du gehst hinüber.
> Du wartest noch.
: Du wartest noch.

// ===== ZWISCHEN DEN KAPITELN =====
# zwischen.1
An einer Kreuzung legst du eine Rast ein und teilst dir den letzten Kanten Brot mit {W}. Der Wegstein neben euch hat drei Gesichter, von denen zwei abgeschlagen sind, und weil hier alle Reisenden kurz stehen bleiben, um das dritte zu betrachten, bekommst du nebenbei eine Menge Neuigkeiten mit.

Die meisten davon hast du gleich wieder vergessen, aber drei Geschichten gehen dir nicht mehr aus dem Kopf.
# zwischen.2
Im Gasthaus zum halben Mond schläft man billig, weil es kein Dach mehr hat, und dafür sieht man von jedem Bett aus die Sterne und hört jedes Gespräch. Am Nebentisch streiten sie gerade darüber, wohin man in diesen Zeiten auf gar keinen Fall gehen sollte.

{W} hat längst die Ohren gespitzt, und auch du merkst, dass du dir zu den Namen schon Gedanken machst.
# zwischen.3
An einem breiten Fluss findest du einen Fährmann, der für die Überfahrt kein Silber nimmt, sondern Neuigkeiten, und so erzählst du ihm, was du erlebt hast, während {W} die Pfoten ins Wasser hält. Erst in der Mitte des Flusses zieht er die Ruder ein.

„Ich kann dich an drei verschiedenen Stellen absetzen“, sagt er nachdenklich. „An jeder steht jemand und wartet auf Hilfe, ich weiß nur nicht, ob sie dabei an dich gedacht haben.“
# zwischen.4
Am Wegrand sitzt ein Bote und schüttelt sich die Steine aus dem Stiefel, und als er dich und {W} kommen sieht, hellt sich sein Gesicht auf. „Du siehst aus, als hättest du gerade nichts vor“, sagt er und holt drei Briefe hervor, die alle an niemand Bestimmtes gerichtet sind.

„An den, der es tut“, liest er dir von jedem der Umschläge vor. „Such dir doch einen davon aus, dann muss ich weniger laufen.“
# zwischen.5
Eine Woche lang tust du nichts Besonderes, sondern hackst Holz für eine Bäuerin, während {W} ihren Hühnern nachjagt, und am Abend sitzt ihr zusammen auf dem Zaun und seht der Sonne beim Untergehen zu. Du könntest dir vorstellen, dass es immer so bleibt.

Doch am siebten Tag machen Reisende auf dem Hof halt, und als du hörst, was sie unterwegs gesehen haben, weißt du, dass du wieder aufbrechen wirst.
// ===== ALLEIN =====
# allein.1 img=P
Zum ersten Mal seit langer Zeit hörst du auf dem Weg nur deine eigenen Schritte, und du kannst dich nicht daran gewöhnen. Als du dich an einem Bach ausruhst, bemerkst du, dass dich vom anderen Ufer aus {P} beobachtet.

Man erzählt sich, es {P.tut}, aber jetzt sitzt es einfach nur da, und dir kommt der Gedanke, dass es vielleicht auch schon eine Weile allein unterwegs ist.
> Du sagst nichts und rückst nur ein Stück zur Seite.
: Es dauert, bis die Sonne den Hügel berührt, aber dann sitzt es neben dir, und als du schließlich aufstehst, geht es ganz selbstverständlich mit. [p+]
> Du erzählst ihm von denen, die du verloren hast.
: Es hört dir bis zum Ende zu und stupst dich dann an, und zwar in die Richtung, in die der Weg weitergeht. [p+ gnade+1]
# allein.2 img=P
Eine Nacht ohne Gefährten ist länger als jede andere, und als etwas um dein Feuer herumschleicht, bist du sogar zu müde, um dich zu fürchten. „Wenn du mich fressen willst, dann bitte noch vor dem Frühstück“, sagst du in die Dunkelheit.

Daraufhin tritt {P} in den Lichtschein und sieht dich an, als hättest du es mit diesem Satz zutiefst beleidigt.
> Du musst lachen, zum ersten Mal seit Tagen.
: Es setzt sich ans Feuer, als hätte es das von Anfang an vorgehabt, und als du am Morgen aufwachst, ist es noch immer da. [p+ mut+1]
> Du entschuldigst dich und teilst dein Brot mit ihm.
: Es nimmt sich die größere Hälfte, und damit ist die Angelegenheit für {P} offenbar beschlossen, denn von nun an weicht es dir nicht mehr von der Seite. [p+ gnade+1]

// ===== BEGEGNUNGEN =====
# begegnung.1 wo=d img=P th=l
Als du nach einer kurzen Rast weitergehen willst, ist dein Bündel offen, obwohl du es gar nicht geöffnet hast. Ein paar Schritte weiter sitzt {P} auf einem Stein und betrachtet deinen Löffel von allen Seiten, und da fällt dir ein, was man sich über dieses Wesen erzählt, nämlich, es {P.tut}.

Sobald es deinen Blick bemerkt, versteckt es den Löffel hinter dem Rücken und macht ein Gesicht, als wüsste es von nichts.
> Du tust so, als hättest du nichts bemerkt, und legst einen zweiten Löffel dazu.
: Es sieht erst den Löffel an und dann dich und kommt offenbar zu dem Schluss, dass man jemanden wie dich unmöglich allein durch die Welt laufen lassen kann. [p+ list+1]
> Du schlägst ihm ein Spiel vor, bei dem es versteckt und du suchst.
: Du verlierst siebenmal hintereinander, aber dafür zeigt es dir am Ende ein Versteck, das gar nicht von ihm stammt und in dem jemand Silber vergessen hat. [s+4 p~ gnade+1]
> Du verlangst deinen Löffel zurück.
: Es gibt ihn dir auch, und erst am Abend, als du die Stiefel ausziehen willst, merkst du, dass es dafür deine Schnürsenkel behalten hat. [mut+1]
# begegnung.2 wo=d th=l
Du bist sicher, dass sich dieser Weg gestern noch nicht gegabelt hat, und egal, ob du nun nach links oder nach rechts gehst, du kommst jedes Mal wieder an derselben Stelle heraus. Beim vierten Versuch hörst du es im Farn kichern, und zwischen den Blättern entdeckst du {P}.

Von ihm heißt es, es {P.tut}, und wie es aussieht, bist du heute seine liebste Unterhaltung.
> Du setzt dich auf den Boden und weigerst dich mitzuspielen.
: Langeweile ist stärker als jeder Zauber, und so kommt es nach einer Stunde beleidigt heraus und schiebt dir den richtigen Weg wieder hin. [p~ list+1]
> <list> Du lässt {W} ihm denselben Streich spielen.
: Du kannst nicht erkennen, was {W} im Farn anstellt, du hörst nur ein Quietschen und danach sehr viel Respekt, und als ihr weiterzieht, seid ihr einer mehr. [p+ b+1]
> Du drehst dich um und gehst rückwärts.
: Erstaunlicherweise funktioniert das, und während du dich noch fragst, warum, steht {P} mit offenem Maul am Wegrand und fragt sich offenbar dasselbe. [mut+1 list+1]
# begegnung.3 wo=d img=P th=s
Am Straßenrand liegt ein verletzter Hirsch, und neben ihm wacht {P}. Über dieses Wesen sagt man, es {P.tut}, aber diesmal reicht das offenbar nicht aus, denn das Gras ringsum ist zertreten, und es blickt dich an, als wärst du seine letzte Hoffnung.

Der Hirsch atmet noch, wenn auch so flach, dass du dich tief hinunterbeugen musst, um es zu hören.
> <i:salbe> Du gibst deine ganze Salbe für ihn her.
: Es wird Abend, bis der Hirsch aufsteht und in den Wald davongeht, und zu deiner Überraschung bleibt {P} nicht bei ihm, sondern bei dir. [i- p+ gnade+2]
> Du hilfst, so gut du es ohne Heilmittel eben kannst.
: Ihr schient ihm das Bein mit zwei Ästen und deinem Gürtel, und als es hält, lehnt sich {P} für einen Moment an deine Schulter, bevor es bei dem Hirsch zurückbleibt. [gnade+1 p~ A+1]
> <heil> Du bittest {W}, sich zu den beiden zu legen.
: Jetzt wärmen sie ihn von zwei Seiten, und als der Hirsch nach einer Stunde den Kopf hebt, sehen {P} und {W} einander an wie zwei alte Kollegen. [p+ b+1]
> Du gehst weiter, weil du hier nichts ausrichten kannst.
: Hinter dir bleibt es vollkommen still, und das verfolgt dich länger, als es jeder Laut getan hätte. [gnade-1]
# begegnung.4 wo=d th=s
Ein kleines Kind sitzt mitten auf der Straße und weigert sich, nach Hause zu gehen. „Ich bin gar nicht allein“, erklärt es dir und zeigt auf {P}, das hinter ihm sitzt, als hätte man es dafür angestellt. „Es passt auf mich auf, aber langsam wird mir langweilig.“

{P} sieht dich über den Kopf des Kindes hinweg an, und du erkennst in diesem Blick eine große Müdigkeit.
> Du nimmst das Kind an die Hand und bringst es nach Hause.
: Seine Mutter schimpft und weint zur gleichen Zeit und schenkt dir einen Beutel Beeren, und als du wieder zum Dorf hinausgehst, läuft {P} einfach mit dir weiter. [p+ i+beeren gnade+1]
> Du bringst dem Kind ein Lied bei, damit ihm der Heimweg kürzer vorkommt.
: Es singt falsch und mit großer Begeisterung, und obwohl {P} die Ohren anlegt, begleitet es das Kind bis vor die Haustür und nickt dir von dort aus noch einmal zu. [p~ gnade+1]
> Du bietest {P} an, es für eine Weile abzulösen.
: Es steht auf, streckt sich und geht davon, ohne sich noch einmal umzusehen, und so hast du bis zum Abend ein Kind, das dir sehr viele Fragen stellt. [gnade+1 s+2]
# begegnung.5 wo=d img=P th=o
Um Mitternacht färbt sich dein Lagerfeuer blau, und auf der anderen Seite der Flammen sitzt {P}, obwohl du schwören könntest, dass dort eben noch niemand war. In den Dörfern flüstert man, es {P.tut}, und wer es sagt, macht dabei das Zeichen gegen Unglück.

Jetzt hebt es langsam den Kopf, und du hörst das Wort „Kalt“, wobei du nicht sagen könntest, ob es gesprochen hat oder nur der Wind.
> Du reichst ihm deine Decke über das Feuer.
: Die Decke hebt und senkt sich ein wenig, als atmete sie. Als du am Morgen aufwachst, liegt sie ordentlich gefaltet neben dir, und es sitzt wartend obendrauf. [p+ gnade+1]
> Du fragst es, wen es sucht.
: Es zeigt erst auf einen Stern und dann auf den Boden und zuletzt auf dich, und auch wenn du das jetzt noch nicht verstehst, fürchtest du, dass du es eines Tages wirst. [p~ F:geheim]
> <licht> Du bittest {W}, das Feuer wieder rot werden zu lassen.
: Es zuckt vor der plötzlichen Wärme zurück und ist verschwunden, nur dort, wo es gesessen hat, bleibt bis zum Morgen ein Abdruck aus Reif zurück. [b+1 mut+1]
> Du starrst es an, bis eines von euch wegsehen muss.
: Es hat allerdings keinen Grund, zuerst wegzusehen, und nach einer Weile steht es auf, und da geht das Feuer aus. [k:P mut+1]
# begegnung.6 wo=d th=o
Auf dem alten Friedhof über dem Fluss hat jemand alle Grabsteine umgelegt, sodass die Namen zur Erde zeigen. Nur ein einziger steht noch aufrecht, und davor kauert {P}, und zwar offenbar schon so lange, dass auf seinem Rücken Moos wächst.

Anderswo erzählt man sich, es {P.tut}, aber hier scheint es nur auf jemanden zu warten.
> Du drehst die Steine um und liest alle Namen laut vor.
: Mit jedem Namen wird die Luft ein wenig wärmer, und als du den letzten gelesen hast, erhebt sich {P}, schüttelt das Moos ab und geht mit dir durch das Tor hinaus. [p+ gnade+2]
> Du liest den Namen auf dem Stein, vor dem es sitzt.
: Es ist der Name eines Kindes, und weil {P} sich schützend davorlegt, als könntest du ihn mitnehmen wollen, gehst du so leise, wie du gekommen bist. [gnade+1 F:geheim]
> <s2> Du kaufst unten im Dorf eine Kerze und stellst sie dazu.
: Sie brennt noch, als du vom nächsten Hügel aus zurückblickst, und aus irgendeinem Grund weißt du, dass sie auch morgen noch brennen wird. [s-1 p~]
# begegnung.7 wo=d th=o
Mitten auf einer Wiese liegt eine Tür, als hätte sie jemand weggeworfen, und als du darübersteigen willst, klopft es von unten. Du bleibst mit angehaltener Luft stehen, bis sie sich nach einem zweiten Klopfen einen Spalt weit öffnet und {P} zu dir heraussieht.

Du weißt genau, dass unter dieser Tür nur Erde sein kann, denn du hast gerade erst nachgesehen.
> Du klopfst höflich zurück.
: Es scheint kurz nachzudenken und schließt die Tür, und als sie sich das nächste Mal öffnet, steht es auf deiner Seite und ist reisefertig. [p+ mut+1]
> Du fragst, ob du hereinkommen darfst.
: Die Tür fällt mit einem Knall zu, und auf dem Holz steht nun in Kreide „Noch nicht“, und die Kreide liegt gleich daneben, als wäre sie für dich bestimmt. [F:geheim i+kreide]
> Du legst einen schweren Stein auf die Tür.
: Am Abend liegt genau dieser Stein auf deinem Bündel, und du nimmst an, dass das als Antwort gemeint ist. [mut+1 p!]
# begegnung.8 wo=d img=P th=t
In der letzten Nacht hast du von einem Wesen geträumt, das an einem Fluss sitzt und wartet, und als du heute an einen Fluss kommst, sitzt dort {P} und wartet. Man sagt, es {P.tut}, und es sieht dich an, als hätte es sich gerade erst wieder an dich erinnert.

„Wir kennen uns doch“, denkst du, und gleich danach bist du dir nicht mehr sicher, ob dieser Gedanke überhaupt von dir war.
> Du denkst zurück und fragst es, woher ihr euch kennt.
: Es zeigt dir ein Ei und ein Kind, das dieses Ei unter seinem Mantel warm hielt, und auch wenn du nicht sagen kannst, ob du dieses Kind warst, ist {P} sich vollkommen sicher. [p+ gnade+1]
> Du stellst dir vor, wie du ihm ein Stück Brot gibst.
: Es kaut zufrieden auf dem Gedanken herum, bis es ein Auge öffnet und dir auffordernd die Pfote hinhält, weil es das Brot jetzt gern auch in Wirklichkeit hätte. [p~ list+1]
> Du versuchst, an überhaupt nichts zu denken.
: Es fühlt sich an, als hieltest du eine Tür zu, gegen die sich von der anderen Seite jemand lehnt, eher neugierig als böse, bis der Druck auf einmal nachlässt. [mut+1]
# begegnung.9 wo=d th=t
Vor seinem Haus sitzt ein Mann und weint, weil er nicht mehr weiß, warum er traurig ist. „Seit heute Morgen ist es einfach weg“, sagt er, „dabei war es das Letzte, was ich von ihr noch hatte.“

Als du aufsiehst, hockt auf dem Dach {P} mit vollem Bauch und schlechtem Gewissen, und da erinnerst du dich, was man über dieses Wesen sagt: Es {P.tut}.
> Du bittest {P}, es ihm zurückzugeben.
: Das ist offenbar nicht einfach, denn es würgt eine ganze Weile, aber dann schluchzt der Mann auf und lacht zugleich. „Da ist sie ja“, sagt er, „da ist sie ja wieder.“ [gnade+2 p~]
> Du sagst dem Mann, dass er jetzt frei ist.
: „Frei“, wiederholt er, erst einmal und dann noch einmal, als wäre es ein Wort aus einer Sprache, die er nie gelernt hat, und du gehst weiter, ohne dich umzudrehen. [list+1 gnade-1]
> Du bietest {P} dafür eine von deinen Erinnerungen an.
: Hinterher weißt du nicht mehr, welche es gewesen ist, aber {P} weiß es, und es behandelt dich von diesem Tag an mit großer Zärtlichkeit. [p+ gnade+1 F:geheim]
# begegnung.10 wo=d img=P th=f
Ein Waldbrand hat das ganze Tal geschwärzt, und der Boden ist noch warm, als du in der Asche {P} findest, zusammengerollt und kaum noch glimmend. Man erzählt sich, es {P.tut}, aber dieses Feuer hat es nicht gelegt, sondern aufgefressen, bevor es das Dorf erreichen konnte.

Unten stehen alle Häuser noch, und niemand dort ahnt, wem das zu verdanken ist.
> Du deckst es mit deinem Mantel zu und bläst vorsichtig in die Glut.
: Du bläst, bis dir schwindlig wird, und als endlich ein Funke überspringt, ist zwar dein Mantel hinüber, aber es öffnet die Augen und sieht dich an. [p+ gnade+2]
> Du gehst ins Dorf und erzählst, wer sie gerettet hat.
: Sie kommen mit Holz und mit Kohlen, und einer bringt sogar seinen Kleiderschrank. Seit es wieder richtig brennt, darf es in jeder Küche des Dorfes schlafen. [gnade+1 p~ s+2]
> <licht> Du bittest {W}, seine Wärme mit ihm zu teilen.
: Bis zum Morgen liegen sie Rücken an Rücken in der Asche, und als es hell wird, ist ganz ohne Absprache klar, dass ihr von nun an einer mehr seid. [p+ b+1]
# begegnung.11 wo=d th=f
Ein Köhler sucht verzweifelt nach seinem Meiler, der ihm in der Nacht davongelaufen sein soll, und er besteht darauf, dass dieser Meiler Augen hatte. Du folgst der Rußspur und findest in einer Senke {P}, das dort Tannenzapfen röstet und einen nach dem anderen aufisst.

Von ihm heißt es, es {P.tut}, und nichts an seiner Haltung deutet darauf hin, dass es heute noch einmal an die Arbeit zurückmöchte.
> Du setzt dich dazu und probierst einen Tannenzapfen.
: Er schmeckt scheußlich, und du nimmst dir trotzdem noch einen, woraufhin {P} näher an dich heranrückt, denn mit seinem Geschmack ist es sonst wohl ziemlich allein. [p+ mut+1]
> Du gehst zurück und sagst dem Köhler, du hättest nichts gefunden.
: Er nickt bedrückt. „Falls du ihm doch einmal begegnest“, sagt er, „dann richte ihm bitte aus, dass mir das mit dem Schürhaken leidtut.“ [list+1 p~ gnade+1]
> Du versuchst, es zu dem Köhler zurückzubringen.
: Damit ist es ganz und gar nicht einverstanden, und es wehrt sich mit allem, was es hat. [k:P s+3]
# begegnung.12 wo=d img=P th=w
An dieser Stelle fließt der Fluss auf einmal bergauf, wenn auch nur zwanzig Schritte weit, bis er es sich wieder anders überlegt, und mitten darin steht {P} und sieht sehr zufrieden mit sich aus. Man sagt ja, es {P.tut}, aber von solchen Kunststücken hattest du noch nicht gehört.

Am Ufer wartet eine Müllerin, die Hände in die Hüften gestemmt. „Seit drei Tagen dreht sich mein Mühlrad rückwärts“, klagt sie dir, „und das Mehl wird mir wieder zu Korn.“
> Du zeigst {P}, wie schön es ist, wenn Wasser nach unten fällt.
: Ihr klettert zusammen zum Wasserfall hinauf, und nachdem es lange zugesehen hat, springt es mit einem Jubellaut hinunter und wartet unten schon ungeduldig auf dich. [p+ gnade+1]
> Du kaufst der Müllerin das zurückverwandelte Korn ab.
: Es sind goldene, schwere Ähren mitten im falschen Monat, und auf dem nächsten Markt reißen sie dir die Leute geradezu aus den Händen. [s+5 list+1]
> <wasser> Du lässt {W} mit ihm um die Wette schwimmen.
: Der Fluss weiß am Ende nicht mehr, auf wen von beiden er hören soll, und fließt vor lauter Verwirrung einfach wieder richtig herum. [b+1 p~ s+2]
# begegnung.13 wo=d th=w
Es regnet überall, nur nicht auf dich, und als du einen Schritt zur Seite trittst, kommt die trockene Stelle einfach mit. Nach einer Weile entdeckst du auf einem Felsen {P}, das dich so angestrengt ansieht wie jemand, der etwas Schweres balanciert.

Über dieses Wesen hört man sonst, es {P.tut}, aber anscheinend kann man damit auch einfach nur nett sein.
> Du bedankst dich mit einer tiefen Verbeugung.
: Vor Freude verliert es die Beherrschung, und du bist im selben Moment nass bis auf die Knochen, aber weil ihr beide darüber lachen müsst, trocknet ihr danach gemeinsam am Feuer. [p+ gnade+1]
> Du teilst die trockene Stelle mit einem alten Bettler.
: Zu dritt wird es dort ziemlich eng, und zum Abschied gibt dir der Bettler einen Rat, den du erst Wochen später verstehen wirst. [gnade+1 F:geheim]
> Du bittest es, den Regen auch zu den trockenen Feldern zu schicken.
: Es legt den Kopf schief, als würde es sich das irgendwo notieren, und dann zieht die Wolke tatsächlich langsam in diese Richtung ab. [p~]
# begegnung.14 wo=d img=P th=e
Der Turm auf dem Hügel ist früher einmal ein Leuchtfeuer gewesen, und weil dort oben wieder Licht zu sehen ist, steigst du hinauf. Du findest {P}, das sich immer wieder gegen den blinden Spiegel wirft und jedes Mal dabei aufblitzt, denn man sagt ja, es {P.tut}.

Draußen auf dem Wasser ist es dunkel, und so sehr es sich auch bemüht, antwortet ihm von dort niemand.
> Du nimmst deinen Ärmel und putzt den Spiegel.
: Du polierst, bis du dein eigenes Gesicht darin siehst, und beim nächsten Blitz fliegt das Licht weit über das Meer, und dann blinkt es, winzig klein, tatsächlich zurück. [gnade+1 p+]
> Du bleibst die ganze Nacht mit ihm wach.
: Gegen Morgen schläft es an deinen Rücken gelehnt ein, und auch wenn dir davon noch zwei Tage lang die Haare zu Berge stehen, hättest du dich um nichts in der Welt bewegt. [p+ mut+1]
> Du sagst ihm, dass da draußen niemand mehr ist.
: Es hört sofort auf, und auf dem Hügel wird es so dunkel, dass du dir wünschst, du hättest einfach den Mund gehalten. [gnade-1 F:schuld]
# begegnung.15 wo=d th=e
Aus heiterem Himmel schlägt Blitz um Blitz in dieselbe alte Eiche ein, und in ihrer Krone sitzt {P} und hat offenbar die beste Zeit seines Lebens. Man weiß ja, es {P.tut}, nur liegt unter dem Baum ein Händler unter seinem Karren und betet.

„Bring es dazu, dass es aufhört!“, ruft er dir zu, als er dich sieht. „Ich habe Pulver geladen!“
> <mut2> Du kletterst auf die Eiche.
: Es ist mit Abstand die dümmste Idee des ganzen Jahres, und {P} ist davon so beeindruckt, dass es vor lauter Staunen vergisst, weiter zu blitzen. [p+ mut+1 s+3]
> Du ziehst den Karren weg, und zwar so schnell du kannst.
: Ihr seid keine zwanzig Schritte weit gekommen, da trifft der nächste Blitz genau die Stelle, an der er eben noch stand, und der Händler küsst erst dir die Hände und dann seinem Esel die Stirn. [gnade+1 s+4 i+rauch]
> Du wirfst mit einem Kieselstein nach {P}.
: Es hört auch wirklich auf zu blitzen, aber dann dreht es sehr langsam den Kopf und sieht dich an. [k:P]
# begegnung.16 wo=d img=P th=m
Zuerst verstummen die Vögel, und dann merkst du, dass sich auch der Wind gelegt hat, denn auf der Lichtung vor dir steht {P}. In den alten Büchern heißt es, es {P.tut}, und außerdem steht dort, dass man nach einer solchen Begegnung nicht mehr derselbe Mensch ist wie zuvor.

Es sieht dich nicht einmal an, sondern lässt nur zu, dass du es siehst, und schon das kommt dir vor wie ein Geschenk.
> Du senkst voller Respekt den Blick.
: Als du wieder aufsiehst, ist die Lichtung leer, aber dort, wo es gestanden hat, liegt etwas im Gras, das vorher nicht da war und leise leuchtet. [i+stern gnade+1]
> Du gehst einen Schritt auf es zu.
: Den ersten Schritt lässt es zu, doch beim zweiten stehst du plötzlich am anderen Ende des Waldes, drei Stunden später, und weißt selbst nicht, warum du lächelst. [mut+1 alle+1 p~]
> <gnade3> Du sprichst es an wie jemanden, der vielleicht auch einmal müde ist.
: Es dreht den Kopf zu dir und sieht dich lange an, bis es schließlich herüberkommt und seine Stirn an deine lehnt, und da weißt du, dass etwas entschieden ist. [p+]
# begegnung.17 wo=d th=m
Beim Bau der neuen Straße haben die Arbeiter etwas ausgegraben, das sie für einen Felsen hielten, bis es sich bewegte. Während der Vorarbeiter weitergraben und der Rest lieber beten möchte, schaut aus dem Loch schläfrig {P} heraus und versucht zu verstehen, wohin sein Wald verschwunden ist.

Es heißt zwar, es {P.tut}, aber vor allem hat es anscheinend sehr lange geschlafen.
> Du kletterst hinunter und erklärst ihm, wie viel Zeit vergangen ist.
: Du zeichnest Jahresringe in den Sand, bis es bei tausend den Kopf auf die Pfoten legt, und dann bleibst du bei ihm sitzen, bis es dunkel ist. [p+ gnade+1]
> Du überredest die Arbeiter, die Straße um das Loch herumzuführen.
: Seitdem macht sie an dieser Stelle eine Kurve, die sich kein Reisender erklären kann, und wie du später erfährst, hat man sie sogar nach dir benannt. [gnade+1 p~ list+1]
> Du gibst dem Vorarbeiter recht und lässt ihn weitergraben.
: Er hebt die Spitzhacke, und im selben Moment erhebt sich auch {P}, und es ist sehr viel größer, als das Loch vermuten ließ. [k:P s+4 gnade-1]
# begegnung.18 wo=d img=P th=r
Im Gebüsch sind zu viele Augen, erst zählst du zehn Paar und dann fünfzehn, und schließlich tritt {P} heraus, während alle anderen abwarten, was es entscheiden wird. Von ihm sagt man, es {P.tut}, und hier hat es ganz offensichtlich das Kommando.

Ohne jede Hast schließt sich der Kreis um euch, und {W} rückt so nah an dich heran, dass du seinen Herzschlag spürst.
> Du lässt {W} vorgehen, damit die beiden das unter sich ausmachen.
: Sie umrunden sich eine Weile mit gesenkten Köpfen, bis {W} sich einfach hinsetzt, und das war offenbar die richtige Antwort, denn der Kreis öffnet sich wieder. [b+1 p~]
> Du setzt dich hin und legst dein Essen vor dich auf den Boden.
: Alle nehmen sich etwas davon, nur {P} nicht, denn es setzt sich neben dich und sieht den anderen beim Fressen zu, so stolz wie ein Vater. [gnade+1 p+]
> <klang> Du bittest {W}, so laut zu rufen, wie es nur kann.
: Der Ruf rollt über die Hügel, bis sich fünfzehn Köpfe heben und alle mit einstimmen, und die Gänsehaut davon wirst du nie mehr ganz los. [alle+1 p~]
> Du schreist und fuchtelst mit den Armen.
: Zwölf von ihnen laufen tatsächlich davon, aber {P} gehört leider nicht dazu. [k:P mut+1]
# begegnung.19 wo=d img=P th=b
Die Straße ist von einem Felsen versperrt, der gestern noch oben auf dem Berg gelegen hat, und obendrauf sitzt {P}, schwer atmend und sehr stolz. Man hat dir ja erzählt, es {P.tut}, aber du hättest nicht gedacht, dass es sich dafür ausgerechnet diese Straße aussucht.

Hinter dir stauen sich schon vier Fuhrwerke, und trotzdem sieht es nur dich erwartungsvoll an, sodass du allmählich ahnst, was es gern hätte.
> Du beginnst zu applaudieren.
: Nach einem kurzen Zögern klatschen auch die Fuhrleute mit, und {P} verbeugt sich, trägt den Felsen wieder hinauf und kommt dann zurück, um zu fragen, was ihr als Nächstes bewegt. [p+ gnade+1]
> <kraft> Du lässt {W} gegen es antreten, wer den Felsen weiter schieben kann.
: Weil sie von zwei Seiten schieben, versinkt der Felsen irgendwann senkrecht im Boden, und weil sich danach beide für den Sieger halten, werden sie sofort Freunde. [b+1 p+]
> Du zeigst den Fuhrleuten einen Weg um den Felsen herum.
: Sie bezahlen dich gern dafür, während {P} noch immer oben sitzt und euch nachsieht und die Welt nicht mehr versteht. [s+4 list+1]
# begegnung.20 wo=d th=b
Der Boden gibt so plötzlich unter dir nach, dass du nicht einmal mehr schreien kannst, und dann landest du weich in einem Gang mit glatten Wänden. Vor dir steht {P} mit einer Ladung Erde, und es ist schwer zu sagen, wer von euch beiden sich mehr erschrocken hat.

Man weiß von ihm, es {P.tut}, und du bist soeben durch die Decke seines Wohnzimmers gefallen.
> Du hilfst ihm dabei, die Decke zu reparieren.
: Du reichst ihm die Steine an, die es mit den Pfoten festklopft, und zum Dank zeigt es dir eine Abkürzung unter dem halben Land hindurch, die es gleich mit dir zusammen geht. [p+ gnade+1]
> Du fragst, was es hier unten schon alles gefunden hat.
: Stolz zeigt es dir drei Töpfe, einen Helm und ein Holzbein und zuletzt eine Handvoll Silber, für das es überhaupt keine Verwendung hat und das du deshalb behalten darfst. [s+6 p~]
> Du kletterst so schnell wie möglich wieder hinaus.
: Es hilft dir dabei mit einem gut gemeinten Schubs, und du fliegst ein ganzes Stück weiter, als es nötig gewesen wäre. [mut+1]
# begegnung.21 wo=d img=P th=k
Irgendwo im Tal singt jemand, und erst nach einer Stunde bemerkst du, dass du seitdem in die falsche Richtung gehst. Auf einem umgestürzten Baum steht {P} mit geschlossenen Augen, denn man sagt ja, es {P.tut}. Ringsherum sitzen ein paar Hasen, ein Fuchs und zwei Räuber, die einander an den Händen halten.

Als das Lied zu Ende ist, sieht der eine Räuber den anderen an und lässt hastig dessen Hand los.
> Du singst mit, so gut du es eben kannst.
: Du triffst nur jeden dritten Ton, und {P} öffnet leidend ein Auge und beschließt, dir von nun an Unterricht zu geben, auch wenn das vermutlich Jahre dauern wird. [p+ gnade+1]
> Du redest den Räubern zu, sich ehrliche Arbeit zu suchen.
: „In diesem Zustand würde ich sogar Bäcker werden“, schluchzt der eine, und dann schenken sie dir alles, was sie heute gestohlen haben. [s+5 gnade+1]
> Du klatschst und bittest um eine Zugabe.
: Aus der einen Zugabe werden drei. Als es Nacht geworden ist, ist {P} heiser und glücklich, und auch deine Gefährten sehen so zufrieden aus wie lange nicht mehr. [p~ h alle+1]
# begegnung.22 wo=d th=k
Auf einer Wiese steht das Zelt einer Wandertruppe, deren Direktor dir sein Leid klagt, weil ihm sein Star mitten in der Vorstellung davongelaufen ist. Hinter dem Zelt findest du {P}, das sich gerade die Schminke abreibt. Man sagt, es {P.tut}, aber hier hat es das dreimal am Tag tun müssen, und zwar bei jedem Wetter.

Als es dich sieht, schüttelt es ganz leicht den Kopf, und du verstehst, worum es dich bittet.
> Du versteckst es, bis die Truppe weiterzieht.
: Es passt genau unter deinen Mantel, und als der Direktor dich ausfragt, sprichst du so lange und so ausführlich über das Wetter, dass er schließlich aufgibt. [p+ list+1]
> Du gehst zum Direktor und sagst ihm die Meinung.
: „Dreimal am Tag?“, fragt da eine Seiltänzerin hinter dir. „Uns hat er immer von viermal erzählt.“ Am Abend hat die Truppe keinen Direktor mehr und wirkt darüber sehr erleichtert. [mut+1 gnade+1 p~]
> <s4> Du kaufst es dem Direktor ab.
: Für vier Silberstücke und einen Handschlag gehört {P} endlich sich selbst. Es legt sich ins Gras, um zum ersten Mal seit Jahren gar nichts zu tun, und kommt dir erst danach hinterher. [s-4 p+]
# begegnung.23 wo=d img=P th=h
Als du mit dem Wasser zurückkommst, ist dein Proviant verschwunden, und mitten im Lager liegt {P}, kugelrund und umgeben von leerem Brotpapier. Dass es {P.tut}, hättest du dir vielleicht früher in Erinnerung rufen sollen, denn nun ist es zu spät.

Es versucht noch aufzustehen, als es dich bemerkt, rollt dabei aber nur langsam auf die Seite und sieht aufrichtig verlegen aus.
> Du seufzt und gehst Beeren sammeln.
: Als du zurückkommst, hat es sich bemüht, Feuer zu machen, wenn auch nicht besonders gut, und es scheint entschlossen zu sein, dir für den Schaden sehr lange behilflich zu sein. [p+ i+beeren]
> Du setzt dich zu ihm und massierst ihm den Bauch.
: Erst knurrt es und dann schnurrt es, was bei ihm genau gleich klingt, und zum Dank zeigt es dir sein geheimes Vorratslager, das leider ebenfalls schon leer gefressen ist. [gnade+1 p~]
> Du packst es an den Beinen und ziehst es aus dem Lager.
: Es ist sehr viel schwerer, als du erwartet hast, und nach drei Schritten wacht es richtig auf und hat ausgesprochen schlechte Laune. [k:P]
# begegnung.24 wo=d img=P th=u
Du findest eine Wiese, die auf keinem Plan verzeichnet ist, und in ihrer Mitte liegt {P} in der Sonne. Man erzählt sich, es {P.tut}, und als wäre das noch nicht friedlich genug, sitzen lauter Schmetterlinge auf ihm.

Als du näher kommst, öffnet es ein Auge und schließt es gleich wieder, und noch nie hat dich jemand auf so höfliche Weise gebeten, leise zu sein.
> Du legst dich dazu.
: Eigentlich wolltest du dich nur kurz ausruhen, aber als du aufwachst, ist es Abend, und dir tut zum ersten Mal seit Wochen nichts mehr weh. Als du weitergehst, kommt es mit. [p+ hh]
> Du gehst leise am Rand der Wiese entlang.
: Kurz bevor du im Wald verschwindest, drehst du dich noch einmal um, und da hat es eine Pfote gehoben, vielleicht zum Gruß und vielleicht auch nur wegen einer Fliege. [p~ gnade+1]
> Du pflückst dir ein paar von den seltenen Blumen.
: Schon bei der zweiten spürst du seinen Blick im Rücken, also legst du sie wieder hin und nimmst nur einen einzelnen schwarzen Samen mit, der ohnehin am Boden lag. [i+samen gnade+1]
# begegnung.25 wo=d th=u
Am Waldrand haben die Holzfäller ihre Arbeit niedergelegt. „Der Baum da drüben hat geblinzelt“, sagt der Vorarbeiter und zeigt mit der Axt zwischen die Stämme, wo {P} steht und sich größte Mühe gibt, wie Holz auszusehen.

Es heißt, es {P.tut}, aber von Verstellung versteht es wirklich nicht besonders viel.
> Du erzählst den Holzfällern, dass dieser Wald verflucht ist.
: „Das habe ich doch gleich gesagt!“, ruft einer, und sie packen in Rekordzeit zusammen, und als sie fort sind, atmet {P} so erleichtert aus, dass vier Vögel erschrocken auffliegen. [list+1 p+]
> Du handelst mit ihnen aus, welche Bäume sie fällen dürfen.
: {P} geht durch die Reihen und legt an manche Stämme die Stirn, und die lassen sie stehen, denn es sind schließlich genug andere da. [gnade+1 p~ s+3]
> <natur> Du bittest {W}, noch mehr Bäume blinzeln zu lassen.
: {W} schüttelt sich, und auf einmal scheint der ganze Wald euch anzusehen, sodass die Holzfäller beim Davonlaufen sogar ihre Stiefel zurücklassen. [b+1 p+]
# begegnung.26 wo=d img=P th=g
Am Weg liegen vier Pilzsammler, von denen drei kichern und einer nicht mehr. Aus dem Unterholz beobachtet euch {P}, und da man von ihm sagt, es {P.tut}, hättest du beinahe die falschen Schlüsse gezogen.

Es sieht nämlich nicht schuldbewusst aus, sondern eher wie jemand, der dreimal davor gewarnt hat, diese Pilze anzufassen.
> Du bittest es um Hilfe.
: Es seufzt vernehmlich und spuckt dem Vierten etwas in den Mund. Was das war, wird er wohl niemals wissen wollen, aber er lebt, und dir gibt es auch noch etwas davon mit. [gnade+1 p~ i+gegengift]
> <i:gegengift> Du gibst dem Vierten dein Gegengift.
: Er hustet und fragt als Erstes nach den Pilzen, woraufhin {P} kopfschüttelnd aus dem Unterholz kommt und sich euch anschließt, weil hier offenbar jemand aufpassen muss. [i- p+ gnade+1]
> Du versuchst, es zu verjagen.
: Bis eben hatte es nur warnen wollen, aber nun ist es wirklich beleidigt. [k:P]
# begegnung.27 wo=d th=g
Rund um einen abgelegenen Teich wächst in einem vollkommenen Kreis nichts mehr, und in seiner Mitte schwimmt ganz allein {P}. Man sagt, es {P.tut}, und wohl deshalb führen alle Spuren am Ufer nur vom Wasser weg.

Als es dich bemerkt, schwimmt es ans andere Ende, so weit fort, wie es kann, und du brauchst eine Weile, um zu begreifen, dass es das dir zuliebe tut.
> Du setzt dich ans Ufer und redest einfach mit ihm.
: Du erzählst vom Wetter, von deinen Schuhen und von Käse, und mit jeder Stunde kommt es ein kleines Stück näher, bis es am Abend direkt vor dir sitzt. [p+ gnade+1]
> Du ziehst Handschuhe an und winkst ihm zu.
: Es betrachtet die Handschuhe lange und streckt dann sehr vorsichtig etwas aus, das man mit ein wenig gutem Willen tatsächlich schütteln kann. [p+ list+1]
> Du wirfst ihm etwas zu essen über den Teich.
: Es frisst alles auf und sieht dir danach noch so lange hinterher, bis du hinter dem Hügel verschwunden bist. [p~]
# begegnung.28 wo=d img=P th=j
Du hast nichts gehört, nur gemerkt, dass {W} neben dir erstarrt ist, und dann steht auf einmal {P} zwischen euch und dem Weg, so nah, dass du seinen Atem im Gesicht spürst. Du denkst daran, dass es {P.tut}, und wünschst dir, es wäre dir nicht gerade jetzt eingefallen.

Es riecht an dir, und weil du nach Angst riechst, wisst ihr es nun beide.
> Du bleibst vollkommen still stehen.
: Es dauert zehn Herzschläge und dann noch einmal zehn, bis es an dir vorbeispringt und hinter dir etwas trifft, das dich offenbar schon sehr viel länger verfolgt hat. [p~ mut+1]
> Du holst langsam das Fleisch aus deinem Beutel und hältst es ihm hin.
: Es frisst dir aus der Hand und lässt dabei sogar alle Finger dran, und seitdem bist du für {P} etwas, das irgendwo zwischen einem Vorrat und einem Freund liegt. [p+ mut+1]
> Du rennst los.
: Das ist der älteste Fehler der Welt, denn was vor ihm davonläuft, das hält es nun einmal für Beute. [k:P uhr+1]
# begegnung.29 wo=d th=j
Am Wegrand prahlt ein Jäger mit der Falle, in der er {P} gefangen hat, und verkündet, dass er ihm morgen das Fell abziehen werde. Man sagt, es {P.tut}, aber im Augenblick sitzt es ganz ruhig da und biegt hinter seinem Rücken einen Gitterstab nach dem anderen auf.

Als es bemerkt, dass du es siehst, legt es, und darauf könntest du schwören, einen Finger an die Lippen.
> Du verwickelst den Jäger in ein langes Gespräch.
: Es stellt sich heraus, dass er Knoten über alles liebt. Als er sich endlich umdreht, ist die Falle leer und sein Teller ebenfalls, und hinter der nächsten Kurve wartet {P} auf dich. [list+1 p+]
> Du warnst den Jäger.
: „Unsinn“, sagt er und dreht sich um, bevor er zu schreien beginnt und du dazwischengehst, obwohl das ganz bestimmt nicht klug ist. [k:P s+3 mut+1]
> Du gehst weiter, als hättest du nichts gesehen.
: Bald darauf hörst du hinter dir ein Knacken und einen Schrei und dann sehr schnelle Schritte, und du beginnst, ein Lied zu pfeifen. [list+1 p~]
# begegnung.30 wo=d img=P
Zuerst findest du {P.spur} und dann nichts mehr, bis du dich wieder aufrichtest und {P} vor dir steht, das mindestens so überrascht aussieht wie du. In den Dörfern erzählt man, es {P.tut}, aber dafür scheint es gerade keine Zeit zu haben.

Es beachtet dich nämlich gar nicht, sondern blickt nur {W} an, und {W} erwidert den Blick, und du hast das Gefühl, dass da ein ganzes Gespräch an dir vorbeigeht.
> Du wartest ab, was die beiden beschließen.
: Am Ende gehen sie nebeneinander los, und weil dich keiner der beiden gefragt hat, musst du dich beeilen, um mit ihnen Schritt zu halten. [p+]
> Du stellst dich vor, wie es sich gehört.
: Du nennst deinen Namen und verbeugst dich, und es macht dir das nach, wenn auch um einiges eleganter, bevor es wieder im Unterholz verschwindet. [p~ gnade+1]
> Du forderst es heraus.
: {P} senkt den Kopf und scharrt mit den Füßen, und du nimmst an, dass das kein Nein ist. [k:P mut+1]
# begegnung.31 wo=d
Ein alter Mann hält dich am Wegrand auf und behauptet, {P} habe ihm einmal das Leben gerettet. „Alle sagen immer nur, es {P.tut}“, erzählt er dir, „und niemand glaubt mir, dass es auch anders sein kann.“ Seit dreißig Jahren stellt er ihm deshalb jeden Abend eine Schüssel hinaus, und jeden Morgen ist sie leer.

„Nur meine Beine machen inzwischen nicht mehr mit“, sagt er und sieht dich bittend an. „Könntest du es heute für mich tun?“
> Du trägst die Schüssel für ihn hinaus.
: Als der Mond aufgeht, kommt {P} und sieht erst dich an und dann das Haus, und weil du nickst, geht es hinein, um sich vor sein Bett zu legen. [gnade+2]
> Du nimmst den Mann auf den Rücken und trägst ihn selbst hinaus.
: Er wiegt beinahe nichts, und als es kommt, sagt er nur „Na, du“, und auf seine Weise sagt es das auch zu ihm. [gnade+2 mut+1 i+wein]
> Du fragst, was für dich dabei herausspringt.
: „Nicht mehr als eine Geschichte“, sagt er, und du gehst trotzdem, und hinterher musst du zugeben, dass es eine wirklich gute Geschichte war. [s+1 list+1 p~]

// ===== WEGE =====
# weg.1 wo=d
Wo gestern noch eine Brücke war, steht heute ein Mann mit einem Seil und sieht sehr zufrieden aus. „Fünf Silberstücke kostet die Überfahrt“, sagt er, „und was die Brücke angeht, das ist eine tragische und völlig unerklärliche Geschichte.“ Dabei hängt an seinem Gürtel eine Säge, an der noch frische Späne kleben.
> <s5> Du bezahlst, damit es weitergeht.
: Er hilft dir sogar dabei, dich am Seil festzuhalten, und ruft dir nach, dass er dich gern bald wieder begrüßen würde, denn nächste Woche sei die andere Brücke dran. [s-5]
> <i:seil> Du benutzt dein eigenes Seil.
: Es hält, und als du dich vom anderen Ufer aus umdrehst, sieht er dir so wehmütig nach, wie man nur einer verlorenen Einnahme nachsehen kann. [mut+1]
> Du fragst ihn nach der Säge.
: Sie sei ein Familienerbstück, behauptet er, und dann bietet er dir mit gesenkter Stimme an, dass es für euch alle zusammen nur drei kostet, wenn du nichts gesehen hast. [s-3 list+1]
> Du suchst lieber weiter oben nach einer Furt.
: Dort reicht dir das Wasser bis zur Brust und {W} bis zum Kinn, und als ihr drüben ankommt, seid ihr beide sehr nass und sehr stolz. [mut+1 uhr+1]
> <kraft> Du bittest {W}, einen Baum über den Fluss zu fällen.
: Er fällt genau richtig, und während du schon weitergehst, balancieren hinter dir zwölf Leute umsonst über das Wasser und winken euch nach. [b+1 gnade+1]
# weg.2 wo=d
An einem Wegweiser hängt ein Zettel, den der Regen fast weiß gewaschen hat, und du musst nah herangehen, um ihn zu entziffern. „Wer das liest, geht bitte nach links, denn dort ist es sicher“, steht darauf. „Ich selbst bin nach rechts gegangen, aber ich komme zurück und nehme den Zettel dann wieder ab.“
> Du gehst nach rechts, um nachzusehen, was geschehen ist.
: Nach einer Stunde findest du eine verlassene Hütte und einen Rucksack mit etwas Silber, und daneben liegt ein zweiter Zettel, auf dem nur steht, dass es wunderschön war. [s+4 mut+1 F:geheim]
> Du hältst dich an den Rat und gehst nach links.
: Der Weg ist tatsächlich sicher und dazu sehr langweilig, sodass du die ganze Zeit an den anderen denken musst, aber immerhin können sich alle dabei erholen. [h]
> Du schreibst den Zettel mit frischer Tinte noch einmal ab.
: Falls der Mensch, der ihn geschrieben hat, doch noch zurückkommt, soll er ihn wenigstens wiederfinden, denkst du und hängst ihn etwas höher auf. [gnade+1]
# weg.3 wo=d
Auf der Hochebene stehen etwa dreißig Leute in einer Schlange, und als du den Letzten fragst, worauf sie warten, gibt er zu, dass er gehofft hatte, du wüsstest es. Vorne ist nämlich niemand zu sehen, dort steht nur ein Pfosten, und trotzdem rücken alle in regelmäßigen Abständen einen Schritt auf.
> Du stellst dich hinten an.
: Nach zwei Stunden bist du an der Reihe, und während du den Pfosten betrachtest, fällt dir auf einmal wieder ein, wohin du eigentlich wolltest und warum. [gnade+1 h spur+1]
> Du gehst nach vorn und wirfst den Pfosten um.
: Alle blinzeln, als wären sie gerade aufgewacht, und eine Frau ruft erschrocken, dass sie ja Kinder hat, und rennt davon. [mut+1 A+1]
> Du verkaufst den Leuten Plätze weiter vorn.
: Das Geschäft läuft erstaunlich gut, und keiner von ihnen kommt auf die Idee, dich zu fragen, was es dort vorne eigentlich zu sehen gibt. [s+5 list+1]
# weg.4 wo=d
Der Schnee liegt inzwischen so hoch, dass von den Zäunen nur noch die Spitzen herausschauen, und dass du seit Stunden im Kreis gehst, weißt du spätestens, seit du an deinem eigenen verlorenen Hut vorbeigekommen bist. Neben dir bleibt {W} stehen und sieht dich an, als hätte es dazu eine Meinung.
> Du überlässt es {W}, den Weg zu finden.
: Es schließt die Augen, dreht sich einmal um sich selbst und stapft los, und als es Nacht wird, siehst du vor euch tatsächlich Lichter. [b+1]
~W hat dich bei {O} aus dem Schnee geführt
> Du gräbst eine Höhle in den Schnee und wartest, bis es aufhört.
: Darin ist es eng und dunkel, aber auch viel wärmer, als man denkt, und ihr teilt euch den letzten Kanten Brot und deine schlechtesten Witze. [alle+1 uhr+1]
> <licht> Du bittest {W}, den Weg freizuschmelzen.
: Ihr kommt gut voran, doch hinter euch gefriert alles wieder spiegelglatt, und irgendjemand wird sich darüber heute noch sehr wundern. [b+1 mut+1]
# weg.5 wo=d
In diesem Wald hängen an den Ästen Hunderte von Schuhen, Kinderschuhe und Stiefel und sogar ein einzelner Tanzschuh aus Silberstoff. Unter jedem Paar liegt ein kleiner Haufen Münzen, und an dem Moos, das darauf gewachsen ist, erkennst du, dass noch nie jemand gewagt hat, auch nur eine davon mitzunehmen.
> Du hängst deine eigenen Schuhe dazu.
: Drei Tage lang läufst du barfuß, und am vierten Morgen steht vor deinem Lager ein neues Paar, das besser passt als jedes, das du bisher hattest. [gnade+1 mut+1 h]
> Du nimmst dir eine Münze, nur eine einzige.
: Daraus werden dann doch vier, und in der Nacht hörst du Schritte um dein Lager, als liefe dort jemand mit nur einem Schuh. [s+4 F:schuld]
> Du siehst dir den Tanzschuh genauer an.
: Innen ist ein Name eingestickt, und in zwei Wochen wirst du jemandem begegnen, der diesen Namen trägt, und kein Wort darüber verlieren. [F:geheim gnade+1]
# weg.6 wo=d
Im Graben liegt eine Kutsche mit gebrochenem Rad, und daneben streiten sich ein Mann und eine Frau darüber, wer von ihnen gefahren ist. Beide hoffen offenbar, dass du ihnen recht gibst, während auf dem Kutschbock {P} sitzt, die Zügel noch im Maul, und sehr auffällig in eine andere Richtung schaut.
> <kraft> Du bittest {W}, die Kutsche aus dem Graben zu heben.
: Mit einem einzigen Ruck steht sie wieder auf der Straße, und die Frau gibt dir Silber dafür und erklärt ihrem Mann, dass er es trotzdem gewesen sei. [s+4 b+1]
> Du fragst {P}, wer gefahren ist.
: Es zeigt erst auf die beiden und dann auf sich selbst und dann noch einmal auf die beiden, woraus du schließt, dass es eine Gemeinschaftsleistung gewesen sein muss. [gnade+1 p~]
> Du reparierst das Rad und hörst dir dabei alles an.
: Als es wieder an der Achse sitzt, halten sich die beiden an den Händen, und {P} verdreht die Augen und nimmt die Zügel auf. [gnade+1 s+3]
# weg.7 wo=d
Der Nebel ist so dicht, dass du deine eigenen Füße nicht mehr siehst, und deshalb freust du dich, als neben dir eine Stimme fragt, ob du auch nach {O} gehst. Ihr unterhaltet euch eine ganze Weile über Suppe, bis der Nebel sich lichtet und du feststellst, dass neben dir niemand ist und dort auch keine Spuren zu sehen sind.

„Am liebsten mag ich sie mit Lauch“, sagt die Stimme, nun schon etwas weiter entfernt.
> „Ich auch“, antwortest du.
: „Das ist schön“, sagt die Stimme, und du hörst ihr an, wie sehr sie sich freut, und danach kommt dir der Rest des Weges nicht mehr so kalt vor. [gnade+1 alle+1]
> Du fragst sie, wie lange sie schon auf diesem Weg ist.
: Sie will stattdessen wissen, ob es noch weit ist, und als du ihr sagst, dass sie es gleich geschafft hat, kommt keine Antwort mehr, aber die Stille fühlt sich gut an. [gnade+2]
> Du gehst etwas schneller.
: Zuerst werden auch die Schritte neben dir schneller, aber dann bleiben sie zurück, und du kannst dir nicht helfen, sie klingen enttäuscht. [mut+1 F:geheim]
# weg.8 wo=d
Mitten im Nichts steht ein rot-goldenes Zelt, und darin sitzt eine Händlerin, die nach eigener Aussage nur Dinge verkauft, die man später einmal brauchen wird. „Jedes Päckchen kostet drei Silberstücke“, sagt sie, „und ich verrate niemandem, wofür es gut ist, denn das würde alles verderben.“
> <s3> Du nimmst das kleinste Päckchen.
: Darin findest du eine Rauchkugel, die in Seide gewickelt ist, und die Händlerin sieht dich mitleidig an und meint, dann habest du es wohl nicht leicht im Leben. [s-3 i+rauch]
> <s3> Du nimmst das schwerste Päckchen.
: Es ist ein Netz mit Gewichten daran, und während du es noch auseinanderfaltest, macht sie sich mit hochgezogenen Augenbrauen eine Notiz. [s-3 i+netz]
> Du fragst, was sie dir umsonst geben würde.
: Sie überlegt lange und rät dir dann, niemals an einem Dienstag Schuhe zu kaufen, und du wirst dich für den Rest deines Lebens daran halten, ohne zu wissen, warum. [list+1]
> Du lässt {W} etwas aussuchen.
: {W} schnuppert sich durch das ganze Zelt und kommt mit einem Topf Honig zurück, für den sie kein Silber will, weil man so einen Blick gar nicht bezahlen könne. [i+honig b+1]
# weg.9 wo=d
Ein Wolkenbruch treibt dich in eine Kapelle, in die sich schon alle anderen geflüchtet haben, nämlich ein Dieb mit seiner Beute, der Büttel, der ihn verfolgt, eine Braut und ein sehr nasses Huhn. Alle schweigen sich an, und während sie das tun, steigt vor der Schwelle langsam das Wasser.
> Du schlägst vor, dass alle auf den Altar klettern.
: Dort oben wird es eng und mit der Zeit sogar gemütlich, denn der Büttel hält das Huhn und der Dieb den Schleier, und am Morgen gehen alle in verschiedene Richtungen davon. [gnade+1 i+medaillon]
> <wasser> Du bittest {W}, das Wasser draußen zu halten.
: Der Regen endet genau an der Schwelle wie eine abgeschnittene Wand, und während die Braut begeistert klatscht, schenkt dir der Dieb vor lauter Rührung etwas, das ihm nicht gehört. [b+1 s+5]
> Du fragst die Braut, wovor sie davonläuft.
: „Ich laufe nicht davon, ich laufe zu ihm hin“, erklärt sie dir, „er wohnt nur leider sehr weit weg“, und da bietet ihr der Büttel verlegen sein Pferd an. [gnade+1 mut+1]
# weg.10 wo=d
Auf der Passhöhe steht ein Tisch mit einem Brettspiel, und auf einem der beiden Stühle sitzt {P} und hat bereits eröffnet. Im Schnee daneben stecken die Wanderstöcke all derer, die vor dir hier vorbeigekommen sind, und weil es so viele sind, überlegst du dir genau, was du als Nächstes tust.
> Du setzt dich hin und spielst.
: Ihr spielt bis zum Morgen, und obwohl du knapp verlierst, wirft es am Ende den eigenen König um, damit du gehen kannst, und schiebt dir noch eine alte Münze über das Brett. [i+muenze gnade+1 p~]
> <geist> Du lässt {W} für dich spielen.
: Nach elf Zügen starrt {P} erst auf das Brett und dann auf {W}, bevor es aufsteht und mitkommt, denn einen solchen Gegner lässt man nicht einfach ziehen. [p+ b+1]
> Du wirfst den Tisch um.
: Die Figuren rollen in den Schnee, und {P} sieht ihnen nach und hebt dann sehr langsam den Blick. [k:P]
# weg.11 wo=d
In der Ferne brennt eine ganze Stadt, und trotzdem rennt auf der Straße niemand. „Das ist nur die Erinnerung an eine Stadt“, erklärt dir ein Hirte, dessen Schafe friedlich im Widerschein grasen. „Sie brennt jedes Jahr um diese Zeit, und wenn der Wind richtig steht, kann man sogar die Glocken hören.“
> Du gehst näher heran.
: Du läufst durch Straßen, die nur aus Licht bestehen, und eine Frau legt dir im Vorbeirennen ein Kind in die Arme, das nichts wiegt. Als es Morgen wird, stehst du allein im Gras. [gnade+1 mut+1 F:geheim]
> Du setzt dich zu dem Hirten, bis alles erloschen ist.
: „Mein Urgroßvater hat sie angezündet“, sagt er irgendwann in die Stille hinein, „und deshalb passe ich nun auf, dass sich jemand daran erinnert.“ [gnade+1 s+1 h]
> Du fragst, ob es dort noch etwas zu holen gibt.
: „Das fragt jeder ein einziges Mal“, sagt der Hirte und dreht dir den Rücken zu, und im Gras findest du tatsächlich ein Stück einer geschmolzenen Kette. [list+1 i+kette]
# weg.12 wo=d
Ihr habt auf einem Hügel übernachtet, und erst am Morgen fällt dir auf, dass er atmet. Er tut es so langsam, dass man es leicht übersehen kann, aber auf der Seite, auf der gerade die Sonne aufgeht, öffnet sich nun etwas, das eigentlich nur ein Auge sein kann.
> Du wünschst ihm einen guten Morgen.
: Darüber denkt der Hügel den halben Vormittag nach und erwidert dann den Gruß, so tief, dass du es nur in den Zähnen spürst, und trägt euch zum Abschied noch zwei Täler weiter. [gnade+1 uhr-1 alle+1]
> Du schleichst auf Zehenspitzen hinunter.
: Du hast noch nie so lange die Luft angehalten, und als du endlich unten bist, schließt sich hinter dir das Auge wieder, und jemand träumt einfach weiter. [list+1]
> Du lässt {W} an dem Hügel riechen.
: {W} schnuppert daran und setzt sich dann andächtig hin, und für den ganzen Rest des Tages benimmt es sich so tadellos, dass du dir beinahe Sorgen machst. [b+1]
# weg.13 wo=d
Zwei Dörfer führen seit elf Jahren Krieg um einen Apfelbaum, der genau auf der Grenze zwischen ihnen steht, und in all dieser Zeit hat niemand einen Apfel davon gegessen. Heute sollte die Entscheidungsschlacht sein, aber weil es regnet, stehen nun beide Heere zusammen unter genau diesem Baum.
> Du pflückst einen Apfel und beißt hinein.
: Es wird totenstill, bis schließlich jemand fragt, wie er denn schmecke, und als du „mehlig“ sagst, sehen sich die beiden Heere betreten an. [mut+1 gnade+1]
> Du verkaufst jedem der Dörfer einen Ableger.
: Mit zwei Ablegern ist der Friede besiegelt, und als sie auf dem Heimweg die Preise vergleichen, die du ihnen genannt hast, bist du zum Glück schon weit fort. [s+6 list+1]
> <natur> Du bittest {W}, einen zweiten Baum wachsen zu lassen.
: Aus einem Trieb wird ein Stamm und aus dem Stamm eine Krone, und dann endet ein elfjähriger Krieg, weil niemandem mehr einfällt, worum es eigentlich ging. [b+1 gnade+1]
# weg.14 wo=d
Mitten im Wald steht ein frisch bezogenes Bett, und auf dem Nachttisch daneben brennt eine Kerze. Du hast seit sechs Tagen nicht mehr richtig geschlafen, und während du noch überlegst, wem es wohl gehören könnte, geht {W} dreimal darum herum und sieht dich dann sehr streng an.
> Du hörst auf {W} und gehst weiter.
: Hinter der nächsten Kurve steht dasselbe Bett noch einmal, nur ist die Decke diesmal schon zurückgeschlagen, und da fangt ihr beide an zu rennen. [b+1 mut+1]
> Du legst dich hinein, nur für einen Moment.
: Es ist das weichste Bett der Welt, und als du aufwachst, fühlst du dich herrlich ausgeruht, allerdings fehlen dir ein ganzer Tag und ein Knopf. [hh uhr+1 F:geheim]
> Du pustest die Kerze aus.
: Im selben Moment fangen alle Vögel an zu singen, und statt des Bettes liegt dort nur noch ein Haufen Laub, in dem ein alter Schlüssel steckt. [i+schluessel list+1]

// ===== ORTE =====
# ort.1 wo=o
Das Wirtshaus von {O} heißt „Zum letzten Rat“, und kaum hast du dich an den Tresen gesetzt, bezahlt dir ein Fremder das Getränk. „Du musst {N} sein“, sagt er. „Heute waren schon drei Leute hier, die nach dir gefragt haben, und zwei davon waren sogar freundlich.“
> Du fragst nach dem dritten.
: „Der hat kein einziges Wort gesagt“, erzählt der Fremde, „sondern nur auf den Platz gezeigt, auf dem du jetzt sitzt“, und daraufhin trinkst du etwas schneller aus. [spur+1 F:geheim]
> Du gibst eine Runde für alle aus.
: Danach kennst du jede Geschichte, die man sich in {O} erzählt, und wie du später feststellst, sind zwei davon sogar wahr. [s-3 spur+2 gnade+1]
> Du verschwindest durch die Küche.
: Der Koch hält dir wortlos die Hintertür auf und bemerkt nur, dass das hier öfter vorkommt, als man meinen sollte. [list+1 uhr-1]
# ort.2 wo=o
Zwischen den Käseständen auf dem Markt verkauft ein Mädchen Lügen, das Stück für ein Kupfer. „Diese hier hilft gegen Mütter, und die da hält sogar vor Gericht“, preist sie ihre Ware an, und dann mustert sie dich. „Für dich habe ich allerdings eine teurere, denn die wirst du sogar selbst glauben.“
> <s2> Du kaufst ihr die teure ab.
: „Es war nicht deine Schuld“, flüstert sie dir ins Ohr, und du gehst weiter, und erst drei Straßen später merkst du, dass du dir das Gesicht abwischen musst. [s-2 gnade+1 h]
> Du bietest ihr dafür eine Wahrheit im Tausch an.
: Sie wiegt sie prüfend in der Hand und stellt fest, dass sie sehr schwer ist. Dafür darfst du dir vom ganzen Stand etwas aussuchen, und du nimmst die gezinkten Würfel. [i+wuerfel gnade+1]
> Du fragst, wer hier ihre besten Kunden sind.
: Ohne zu zögern nennt sie dir drei Namen und fügt dann hinzu, dass die alle gelogen waren, aber der vierte sei {V}, und das stimme wirklich. [spur+2 list+1]
# ort.3 wo=o
In der Schmiede hängt ein Schild, das Reparaturen aller Art verspricht, und tatsächlich hämmert die Schmiedin gerade an etwas, das kein Metall ist. „Das ist ein Versprechen, das am Rand gesprungen ist“, erklärt sie dir. „So etwas bekommt man wieder hin, wenn beide mithelfen. Eures ist übrigens noch gut in Schuss“, und dabei nickt sie zu {W} hinüber.
> Du kraulst {W} hinter den Ohren.
: „Genau so macht man das“, sagt sie, ohne von ihrer Arbeit aufzublicken, „jeden Tag ein bisschen Öl, dann hält es ein Leben lang.“ [b+1 alle+1]
> <s4> Du fragst, ob sie dir etwas Nützliches verkaufen kann.
: Sie gibt dir ein Netz und versichert dir, dass es alles hält, was man damit fängt, außer natürlich Leute, die wirklich gehen wollen. [s-4 i+netz]
> Du trittst für sie den Blasebalg, bis sie fertig ist.
: Als das Versprechen abkühlt, klingt es wie eine kleine Glocke, und zum Dank schenkt sie dir eine, die beinahe denselben Ton hat. [i+glocke gnade+1]
# ort.4 wo=o
Auf dem Platz steht {P} am Pranger, und auf dem Schild um seinen Hals steht das Wort „Unruhestifter“. Man weiß ja, es {P.tut}, und offenbar hat das hier jemandem nicht gefallen. Die Kinder werfen mit Kohlköpfen, aber es hat bisher jeden einzelnen davon gefangen und ordentlich neben sich aufgestapelt.
> Du stellst dich daneben, die Hände auch hinter dem Rücken.
: Der erste Kohlkopf trifft dich am Ohr, aber den zweiten wirft schon niemand mehr, weil sich einer nach dem anderen zu schämen beginnt, und am Abend ist das Schloss offen. [p+ gnade+2 A+1]
> <s4> Du gehst zum Büttel und bezahlst die Strafe.
: Vier Silberstücke will er dafür, und den Kohl müsst ihr auch gleich mitnehmen, sodass es drei Tage lang Suppe gibt, die {P} übrigens hervorragend kocht. [s-4 p+]
> <list> Du lässt {W} in der Nacht das Schloss öffnen.
: Am nächsten Morgen ist das Schild noch da, allerdings hängt es nun dem Büttel um den Hals, und keiner in {O} kann sich erklären, wie das geschehen ist. [p~ b+1 list+1]
> Du kaufst dir auch einen Kohlkopf.
: Am Ende wirfst du ihn zwar nicht, aber du hast ihn gekauft, und {P} hat es gesehen. [gnade-1 p!]
# ort.5 wo=o
Im Archiv von {O} arbeitet ein Mann, der seit zwanzig Jahren kein Wort gesprochen hat und sich nur mit Zetteln verständigt. Er fragt dich auf dem ersten höflich, welches Jahr du suchst, und schiebt dir dann einen zweiten hin, den er schon geschrieben haben muss, bevor du hereinkamst: „Man lügt dich an.“
> Du fragst ihn, wer dich anlügt.
: Er sieht sich nach allen Seiten um, schreibt den Namen auf und isst den Zettel danach auf, aber da hast du ihn schon gelesen, und dort stand {V}. [spur+2 V-1]
> Du setzt dich zu ihm und trinkst schweigend einen Tee.
: Es wird einer der besten Nachmittage seit Langem, und zum Abschied überreicht er dir einen Zettel, auf dem einfach nur „Endlich“ steht. [gnade+1 h spur+1]
> Du bittest ihn um eine Urkunde, die dir weiterhelfen könnte.
: Er verschwindet zwischen den Regalen und kommt mit Staub im Haar zurück, und auf dem Zettel dazu steht, dass du sie behalten kannst, weil hier noch nie jemand etwas vermisst hat. [i+urkunde spur+1]
# ort.6 wo=o
In {O} wird heute geheiratet, und weil offenbar der Trauzeuge fehlt, zieht dich eine Tante kurzerhand an den Altar, denn du siehst ihrer Meinung nach verschwiegen aus. Dort flüstert dir der Bräutigam zu, dass die Ringe verschwunden sind, und gleich darauf flüstert dir die Braut zu, dass sie sie versteckt hat, weil sie noch zehn Minuten zum Nachdenken braucht.
> Du hältst eine sehr lange Rede.
: Du sprichst über Schafe und das Meer und die Zeit, bis die Braut dir in der elften Minute mit klarem Blick zunickt, und da weinen ohnehin schon alle. [gnade+1 mut+1 i+wein]
> <klang> Du lässt {W} etwas vorführen.
: So hat in {O} noch nie jemand getanzt, und nach zehn Minuten hat jeder die Ringe vergessen, bis auf die Braut, die {W} zum Dank ihren Strauß zuwirft. [b+1 alle+1 gnade+1]
> Du sagst dem Bräutigam die Wahrheit.
: Er setzt sich und dankt dir nach einer Weile, bevor er zu ihr hinübergeht, und auch wenn es an diesem Tag keine Hochzeit gibt, wird es doch ein gutes Gespräch. [gnade+1 list-1]
# ort.7 wo=o
Vor dem Haus der Heilerin sitzen die Wesen in einer Reihe und warten so geduldig wie Leute auf dem Amt, das eine mit einer verletzten Pfote und das nächste mit einem Bauch voller Kieselsteine. Von drinnen ruft sie nach dem Nächsten und droht damit, in Rente zu gehen, falls es schon wieder verschluckte Nägel sein sollten.
> <verletzt> Du lässt deine Gefährten behandeln.
: Sie arbeitet schnell und schimpft dabei die ganze Zeit, und als sie sagt, dass man besser aufpassen muss, sieht sie nicht deine Gefährten an, sondern dich. [hh]
> <s3> Du kaufst ihr einen Tiegel Salbe ab.
: „Dünn auftragen und auf keinen Fall essen“, sagt sie, und an ihrem Blick erkennst du, dass sie das nur erwähnt, weil es schon einmal vorgekommen ist. [s-3 i+salbe]
> Du hilfst ihr einen Tag lang aus.
: Du hältst fest, was festgehalten werden muss, und am Abend hast du neun Bisse, elf neue Freunde und ein Fläschchen Gegengift. [gnade+2 h i+gegengift]
> Du bringst die Wartenden zum Lachen.
: Der Bauch voller Kieselsteine lacht so sehr, dass sich das Problem von ganz allein löst, und die Heilerin ruft zufrieden nach dem Nächsten. [alle+1 gnade+1]
# ort.8 wo=o
In der Kirche von {O} predigt ein Mann gegen die Wesen. „Sie waren vor uns da“, ruft er, „und sie warten nur darauf, dass wir wieder gehen!“ Einige in den Bänken nicken, und {W}, das neben dir sitzt und bisher sehr höflich zugehört hat, bemerkt nun, dass sich alle Köpfe nach ihm umdrehen.
> Du stehst auf und widersprichst.
: Eine große Rede wird es nicht, aber du erzählst von einer kalten Nacht und davon, wer dich damals warm gehalten hat, und dann steht noch eine alte Frau auf und nach ihr noch jemand. [mut+1 gnade+1 b+1]
> Du lässt {W} einfach so sein, wie es ist.
: Es gähnt, dreht sich einmal um sich selbst und legt den Kopf ausgerechnet der strengsten Frau im ganzen Raum auf den Schoß, die erst die Luft anhält und es dann streichelt. [b+1 A+1]
> Du nimmst {W} und gehst leise hinaus.
: Hinter euch geht die Predigt weiter, und während du starr geradeaus blickst, dreht sich {W} noch einmal nach den Leuten um. [b-1 list+1]
# ort.9 wo=o
Seit dem Morgen läuft dir ein Junge hinterher und schreibt alles auf, was du tust, denn er möchte Chronist werden, und du bist seiner Ansicht nach der erste Mensch in {O}, bei dem überhaupt etwas passiert. „Gestern hast du dreimal geseufzt“, liest er dir vor und zückt den Stift. „Darf ich fragen, weswegen?“
> Du gehst sein Heft mit ihm durch und verbesserst es.
: Es waren nämlich fünf Seufzer, und während ihr alles noch einmal zusammen lest, fällt dir eine Kleinigkeit auf, die du bis dahin völlig übersehen hattest. [spur+2 gnade+1]
> Du bittest ihn um eine Abschrift.
: Er liest dir gleich ein Stück daraus vor, und es klingt nach jemandem, den du wirklich gern einmal kennenlernen würdest. [alle+1 mut+1 i+buch]
> Du diktierst ihm eine bessere Geschichte.
: Darin bist du größer, und {W} kann sprechen, und nach zwei Wochen gibt es in ganz {O} niemanden mehr, der sie nicht für wahr hält. [list+1 A+1]
# ort.10 wo=o
Im Keller unter der Mühle wird gewürfelt, und an diesem Abend hält {G.titel} die Bank und ist erstaunlich gut gelaunt, was nach allem, was man über {G.ihn} hört, nur selten vorkommt. „Setz dich zu uns“, sagt {G.er}, „und lass dein Silber stecken, denn heute spielen wir nur um Gefallen.“
> Du spielst mit.
: Du gewinnst, und {G} betrachtet erst die Würfel und dann dich und rät dir, gut zu überlegen, wofür du diesen Gefallen einmal einlösen willst. [F:dank:G G+1]
> <i:wuerfel> Du spielst mit deinen eigenen Würfeln.
: Nach der dritten Sechs in Folge lacht {G}, bis {G.ihm} die Tränen kommen, und zahlt dich aus, weil {G.er} selten etwas so Freches gesehen hat. [i- s+8 G+1 list+1]
> Du siehst nur zu.
: Man lernt viel über Menschen, wenn man ihnen beim Spielen zusieht, und über {G} lernst du, dass {G.er} heimlich die Verzweifelten gewinnen lässt. [spur+1 G+1]

// ===== LAGER =====
# lager.1 wo=d
Ihr haltet das Feuer klein, damit es niemand sieht, und {W} liegt so nah daran, dass es nach warmem Fell riecht. Zum ersten Mal seit Tagen kommst du dazu, über alles nachzudenken, was geschehen ist, und du merkst schnell, dass du genau das eigentlich vermeiden wolltest.
> Du sprichst es laut aus, alles der Reihe nach.
: {W} hört dir zu, als wäre es das Spannendste der Welt, und auch wenn hinterher nichts davon gelöst ist, hat es doch wenigstens eine Ordnung. [b+1 h spur+1]
> Du erzählst {W} lieber von früher.
: Du erzählst von dem Hund, den du als Kind hattest, und {W} rückt ein Stück näher und tut dabei so, als läge das nur am Feuer. [b+1 h gnade+1]
> Du legst dich hin und schläfst, solange es geht.
: Du träumst überhaupt nichts, und als du am Morgen aufwachst, kommt dir das vor wie das schönste Geschenk seit Langem. [hh]
# lager.2 wo=d if=verletzt
Als alle sich hingelegt haben, bemerkst du, dass {W} an einer Wunde leckt und sofort damit aufhört, sobald du hinsiehst. Sie ist nicht tief, aber sie ist auch nicht harmlos, und deshalb setzt du dich dazu und überlegst, was du tun kannst.
> <i:salbe> Du holst die Salbe heraus und trägst sie auf.
: {W} hält still und sieht dir so aufmerksam dabei zu, als wollte es lernen, wie das geht, und am nächsten Morgen humpelt es kaum noch. [i- hh b+1]
> Du wäschst die Wunde aus und bleibst die ganze Nacht wach.
: Zweimal fährt es aus dem Schlaf hoch, und beide Male legst du ihm die Hand auf, und danach schläft es durch, bis es hell ist. [h v-1 b+1]
> <i:beeren> Du zerdrückst ein paar Beeren und streichst sie auf die Wunde.
: Die eine Hälfte landet auf der Wunde und die andere in {W}, und nach allem, was du beurteilen kannst, scheint beides zu helfen. [i- h v-1]
> Du legst seinen Kopf in deinen Schoß.
: Medizin ist das natürlich keine, aber sein Atem wird allmählich ruhiger, und nach einer Stunde bemerkst du, dass es deinem genauso geht. [h b+1]
# lager.3 wo=d if=team2
Es dauert keine Stunde, bis sich {W} und {W2} um den besten Platz am Feuer streiten, wobei es natürlich in Wahrheit gar nicht um diesen Platz geht. {W2} hat sich breitgemacht, was {W} auf eine Weise kommentiert hat, die man nicht übersetzen muss, und nun sehen beide dich an und erwarten ein Urteil.
> Du setzt dich genau zwischen die beiden.
: Nun hat keiner von ihnen den guten Platz, außer dir, und nach einer Weile lehnt sich von jeder Seite jemand an deine Schulter. [alle+1 h]
> Du machst ein zweites Feuer.
: Kaum brennt es, liegen beide zusammen daran, sodass du dich zurück an das alte setzt und es für den Rest des Abends ganz für dich allein hast. [list+1 h]
> Du lässt sie es unter sich ausmachen.
: Es rumpelt und faucht noch eine Weile, bevor es ruhig wird, und am Morgen liegen sie übereinander und schnarchen im selben Takt. [b+1 mut+1]
# lager.4 wo=d
Wie an jedem siebten Abend legst du alles, was du besitzt, in einer Reihe auf die Decke, während {W} mit der Miene eines Hauptmanns daran entlanggeht. Diesmal bleibt es vor einem Gegenstand stehen, den du in deinem ganzen Leben noch nie gesehen hast.
> Du siehst dir das Ding genauer an.
: Es ist eine Rauchkugel, und an der Schnur hängt ein Zettel, auf dem in einer fremden Handschrift steht, dass sie für später ist und dass du nicht fragen sollst. [i+rauch h F:geheim]
> Du fragst {W}, ob es etwas damit zu tun hat.
: Noch nie hat sich jemand so plötzlich und so gründlich für Wolken interessiert, und während es in den Himmel sieht, findest du in deinem Beutel auch noch einen Topf Honig. [b+1 i+honig h]
> Du packst alles wieder ein und schnürst den Beutel fester zu.
: Ordnung hat etwas Beruhigendes, und ganz unten in einer Falte stecken noch drei Silberstücke, die du längst verloren geglaubt hattest. [s+3 h]
# lager.5 wo=d if=tote
Beim Austeilen des Essens hast du aus alter Gewohnheit eine Portion zu viel gemacht, und nun steht sie da und wird kalt. Von den anderen rührt sie keiner an, nur {W} setzt sich ganz gerade davor, als wollte es Wache halten.
> Du sprichst den Namen aus, an den ihr alle denkt.
: Es ist das erste Mal seither, und du bist überrascht, wie leicht er dir noch immer über die Lippen kommt, und danach erzählt sich das Schweigen am Feuer besser. [alle+1 gnade+1 h]
> Du gibst die Portion ins Feuer.
: Es prasselt und riecht gut, und du stellst dir vor, dass das ganz nach dem Geschmack von jemandem gewesen wäre, der jetzt nicht mehr hier sitzt. [mut+1 h alle+1]
> Du stehst auf und gehst ein Stück in die Dunkelheit.
: {W} kommt dir nach und bleibt einfach bei dir, ohne irgendetwas zu wollen, und da kannst du endlich weinen. [b+2 h]
# lager.6 wo=d
Ein alter Mann kommt ans Feuer und setzt sich, und erst danach fragt er, ob er sich setzen darf. Entweder hat er keinen Schatten, oder das Licht fällt ungünstig. „Für einen Löffel Suppe erzähle ich euch eine Geschichte“, bietet er an, „und eine wahre kostet zwei.“
> Du gibst ihm zwei Löffel für eine wahre Geschichte.
: Er erzählt von dir, und zwar von etwas, das noch gar nicht passiert ist. Als er das selbst bemerkt, murmelt er, es sei wohl noch zu früh, und geht. [F:geheim spur+1 h]
> Du gibst ihm gleich die ganze Schüssel.
: Er weint beim Essen, weil in dreihundert Jahren immer jemand die Löffel gezählt hat, und am nächsten Morgen findest du in der leeren Schüssel eine Feder. [gnade+2 i+feder h]
> Du fragst ihn, wo sein Schatten geblieben ist.
: „Den habe ich beim Spielen verloren“, sagt er vergnügt, „und zwar gegen einen besseren“, und als er aufsteht, steht hinter ihm auch die Dunkelheit auf. [mut+1 list+1 h]
# lager.7 wo=d
{W} hat heute etwas Neues gelernt und ist so stolz darauf, dass es dir das Kunststück an diesem Abend schon zum vierten Mal zeigen möchte. Beim ersten Mal ist dabei ein Busch umgefallen und beim zweiten Mal du, und nun steht es wieder mit leuchtenden Augen vor dir und wartet auf dein Zeichen.
> Du bittest es, das Ganze noch einmal zu zeigen.
: Beim siebten Mal klappt es dann wirklich, und keiner von euch beiden weiß so ganz genau, was da gerade eigentlich passiert ist. [b+1 h mut+1]
~W hat dir bei {O} etwas gezeigt, das keiner von euch erklären kann
> Du zeigst ihm dafür, was du selbst kannst.
: Du kannst mit den Ohren wackeln, und {W} ist davon so begeistert, dass du für diesen Abend eindeutig gewonnen hast. [b+2 h]
> Du suchst ihm ein richtiges Ziel zum Üben.
: Aus dem Felsen sind danach zwei Felsen geworden, und nachdem ihr euch kurz angesehen habt, beschließt ihr, das Lager lieber woanders aufzuschlagen. [mut+1 b+1 h]
# lager.8 wo=d
Mitten in der Nacht läuten irgendwo Glocken, und alle deine Gefährten heben gleichzeitig den Kopf. Du zählst zwölf Schläge und willst dich schon wieder hinlegen, als nach einer langen Pause noch ein dreizehnter folgt, woraufhin {W} aufsteht und sich zwischen dich und die Dunkelheit stellt.
> Du stehst auf und stellst dich daneben.
: Was immer dort draußen ist, sieht sich nun zweien gegenüber und scheint es sich zu überlegen, denn kurz darauf knackt ein Ast, und es entfernt sich. [b+1 mut+1 h]
> Du löschst das Feuer und hältst die Luft an.
: Ihr liegt still in der Schwärze, während etwas ganz nah um euch herumgeht und dann, ohne euch zu berühren, mit einem Seufzer wieder verschwindet. [list+1 h F:geheim]
> Du rufst, dass es ruhig näher kommen kann.
: Daraufhin tritt ein verlegener Glöckner ins Licht, der sich verzählt hat und sich bei allen in der Gegend dafür entschuldigen möchte, und zum Glück hat er Kuchen dabei. [gnade+1 h i+beeren]
# lager.9 wo=d
Du sitzt am Feuer und flickst deinen Mantel, als du in der Naht ein klein gefaltetes, sehr altes Stück Papier ertastest. Obwohl du diesen Mantel trägst, seit du denken kannst, hast du es nie bemerkt, und {W} legt schnell eine Pfote darauf, damit der Wind es dir nicht wegnimmt.
> Du faltest es auf und liest es.
: „Falls du je zweifelst: Du warst gewollt“, steht darauf, und obwohl das alles ist, liest du es an diesem Abend noch sehr oft. [alle+1 gnade+1 h]
> Du nähst es ungelesen wieder ein.
: Manche Dinge muss man aufheben, bis man sie wirklich braucht, findest du, und machst die Stiche diesmal besonders klein. [F:geheim h mut+1]
> Du wirfst es ins Feuer.
: Für einen Moment brennt die Flamme grün, und dir ist, als hätte irgendwo, sehr weit weg, jemand aufgeatmet. [mut+1 h list+1]
# lager.10 wo=d
Der Regen trommelt auf das Zeltdach, und {W} träumt neben dir und bewegt dabei die Beine. Niemand will heute noch etwas von dir, und dieses Gefühl ist dir so fremd geworden, dass du dreimal nachsiehst, ob du nicht doch etwas vergessen hast.
> Du legst dich hin und hörst dem Regen zu.
: Irgendwann fällt dir auf, dass er einen Rhythmus hat, und kurz danach fällt dir gar nichts mehr auf, bis es Morgen ist. [hh]
> Du schreibst einen Brief.
: An wen er gehen soll, kannst du später noch entscheiden, aber die erste Zeile lautet: „Mir geht es gut“, und nach einigem Überlegen stellst du fest, dass das beinahe stimmt. [gnade+1 h i+brief]
> Du zeichnest mit einem Stock Pläne in den Schlamm.
: Der Regen wischt sie dir zwar immer wieder weg, aber beim dritten Mal brauchst du sie nicht mehr zu zeichnen, weil du sie längst im Kopf hast. [spur+1 h list+1]
# lager.11 wo=d if=s6
Das Silber in deinem Beutel klirrt bei jedem Schritt, und das hat offenbar auch die junge Frau gehört, die nun hinter einem Baum hervortritt. Sie ist dünn wie ein Zweig, und das Messer in ihrer Hand zittert, als sie sagt: „Alles, was du hast. Bitte.“
> Du gibst ihr die Hälfte, ohne dich zu wehren.
: Sie will wissen, warum du das tust, und als du antwortest, dass sie schließlich bitte gesagt hat, geht sie langsam rückwärts davon und lässt dich dabei nicht aus den Augen. [s-4 gnade+2 F:dank]
> Du bietest ihr einen Platz am Feuer an.
: Das Messer fällt ins Laub, und nach drei Portionen schläft sie im Sitzen ein. Als du am Morgen aufwachst, ist sie fort und dein Feuerholz gehackt. [gnade+1 h i+dolch]
> Du lässt {W} aufstehen.
: Mehr ist gar nicht nötig, denn bevor {W} ganz auf den Beinen ist, ist sie schon verschwunden, aber gut schlafen kannst du danach trotzdem nicht. [mut+1 gnade-1]
# lager.12 wo=d
Mitten im kalten Wald entdeckt ihr einen Wasserfall, der so warm ist, dass er dampft, und irgendjemand hat vor langer Zeit Bänke in den Fels geschlagen, für Badegäste von sehr unterschiedlicher Größe. {W} sitzt schon bis zum Kinn im Wasser und sieht aus wie das glücklichste Wesen der Welt.
> Du springst hinterher.
: Du bleibst so lange, bis deine Finger ganz schrumpelig sind, und all die Knochen, die dir seit Wochen wehgetan haben, haben es inzwischen vergessen. [hh alle+1]
> Du siehst dich zuerst um, wer sonst hierherkommt.
: Auf der größten Bank liegt ein Handtuch, das noch feucht ist, und deshalb verbeugst du dich vorsichtshalber in Richtung Wald und setzt dich auf eine der kleineren. [hh gnade+1]
> Du füllst dir etwas von dem Wasser ab.
: Man weiß ja nie, wofür es einmal gut ist, sagst du dir, während {W} dich ansieht, als hättest du das Prinzip überhaupt nicht verstanden. [h i+gegengift]

// ===== VERWANDLUNG =====
# wandel.1 wo=d
Du wachst davon auf, dass es hell ist, obwohl es eigentlich mitten in der Nacht sein müsste, und dann siehst du, dass das Licht von {W} kommt. Es hat sich ein Stück abseits gestellt, als wollte es niemanden stören, und zittert am ganzen Leib vor Angst und vor etwas anderem, das größer ist als Angst.

Es sieht dich an und wartet, und du begreifst, dass es das hier für dich sogar aufhalten würde, wenn du es darum bittest.
> Du sagst ihm, dass es keine Angst haben muss, weil du da bist.
: Das Licht verschluckt für einen Moment alles, und als du wieder sehen kannst, steht {W} vor dir, und du musst zweimal hinsehen, bis du in den neuen Augen das alte {ALT} wiederfindest. [wandel b+1]
> Du nimmst es in den Arm und bittest es, so zu bleiben, wie es ist.
: Das Licht wird schwächer und erlischt, und {W} drückt die Stirn an deine Schulter. Vielleicht wird es ein andermal so weit sein und vielleicht auch nie, und beides wäre gut. [b+2]
# wandel.2 wo=d
{W} frisst seit drei Tagen nichts mehr und schaut in jede Pfütze, als hätte es dort jemand anderen erwartet. An diesem Abend steigt es auf einen Felsen und ruft, und mitten im Ruf bricht seine Stimme und wird tiefer.

Im ganzen Wald wird es daraufhin still, als wüssten alle dort besser als du, was jetzt geschehen wird.
> Du kletterst zu ihm hinauf.
: Oben ist es heiß und hell, und es riecht nach Gewitter. Als es vorbei ist, sitzt dort kein {ALT} mehr, sondern {W}, das zu dir herübersieht, als bräuchte es dringend deine Meinung. [wandel b+1 mut+1]
> Du wartest unten, damit dieser Moment ihm allein gehört.
: Als es wieder herunterkommt, ist aus dem {ALT} ein {W} geworden, und trotzdem setzt es sich auf genau dieselbe Stelle neben dir, auf der es immer gesessen hat. [wandel b+1 gnade+1]

// ===== KAMPF: AUFTAKT UND WECHSEL =====
# auftakt.1
{F} nimmt bereits Maß, und {F.zeichen}. Vor jedem Kampf gibt es einen Augenblick, in dem noch alles möglich ist, sogar Frieden, aber dieser hier dauert nur so lange wie ein Lidschlag, und dann musst du entschieden haben, wer dir jetzt den Rücken freihält.
# auftakt.2
Man erzählt sich, es {F.tut}, aber das erzählt man sich am warmen Ofen, und hier, drei Schritte von {F} entfernt, klingt es ganz anders. {F.zeichen}, und deine Gefährten sehen dich an, denn jeder von ihnen würde für dich gehen, aber nur einer kann der richtige sein.
# auftakt.3
Auf einmal wird alles langsam, der Staub und dein Atem und sogar die Vögel. {F} steht vor euch und hat seine Entscheidung längst getroffen, {F.zeichen}, und nun wartet alles darauf, dass du deine triffst.
# wechsel.1
{F} wartet nicht, bis du fertig getrauert hast, sondern kommt schon wieder näher, und während sich die anderen hinter dir zusammendrängen, spürst du jeden einzelnen ihrer Blicke im Rücken. Jemand muss jetzt vortreten.
# wechsel.2
Du ziehst deinen Gefährten aus dem Staub, so sanft es in der Eile eben geht, während {F} euch umkreist und auf eine Lücke wartet. Wenn jetzt niemand vortritt, ist es vorbei.
// ===== KAMPF =====
# kampf.1
{F} bleibt vollkommen still stehen und holt so tief Luft, dass sich seine ganze Brust hebt, denn in seinem Rachen sammelt sich etwas, das gleich herauswill. Für die Dauer dieses Atemzugs ist seine Kehle ungeschützt, danach aber ist alles in Gefahr, was sich vor ihm befindet.
> „Jetzt, auf die Kehle!“, rufst du.
: {W} ist schneller als der Atem, und {F} verschluckt sich am eigenen Angriff und taumelt ein paar Schritte zurück. [q+2]
> „Hinter den Felsen!“, rufst du.
: {W} rollt sich gerade noch rechtzeitig weg, und wo es eben gestanden hat, ist nun nichts mehr, was man noch benennen könnte. [q+1]
> „Halt stand!“, rufst du.
: {W} gehorcht dir, und noch während es das tut, bereust du diesen Befehl. [q-2]
# kampf.2
{F} humpelt, weil ihm der linke Lauf immer wieder einknickt, und jedes Mal wirft es dir dabei einen Blick zu, und zwar einen zu viel, wie du findest. Vielleicht ist es wirklich verletzt, vielleicht hofft es aber auch nur, dass du genau das denkst.
> „Setz nach, solange es schwach ist!“, rufst du.
: Schwach ist es allerdings nie gewesen, und {W} rennt geradewegs in den Schlag hinein, der die ganze Zeit darauf gewartet hat. [q-2]
> Du rufst {W} ein Stück zurück und siehst dir das Humpeln in Ruhe an.
: Nach einer Weile vergisst {F}, welches Bein es eigentlich war, und als ihm das auffällt, steht {W} schon hinter ihm. [q+2]
> Du wirfst einen Stein nach dem linken Lauf.
: Es springt mühelos zur Seite, und damit wisst ihr nun wenigstens beide, woran ihr seid. [q+1]
# kampf.3
Ihr kämpft an einer Böschung, und weil {F} oben steht und {W} unten, rollt jeder Angriff wie eine Lawine auf euch herunter. Allerdings ist die Erde dort oben vom Regen aufgeweicht, und dir fällt auf, wie tief {F} mit jedem Schritt darin einsinkt.
> „Grab unter ihm, bis der Rand nachgibt!“, rufst du.
: Zuerst zeigt sich nur ein Riss, dann kommt {F} mit dem halben Hang und einem sehr überraschten Gesicht zu euch herunter. [q+2]
> „Den Hang hinauf, los!“, rufst du.
: Das ist zwar mutig, aber die Steigung ist stärker, und {W} kommt schneller wieder unten an, als es hinaufgelaufen ist. [q-2]
> Du lässt {W} seitlich ausweichen, bis beide auf gleicher Höhe sind.
: Das kostet Kraft, aber danach stehen sich die beiden wenigstens so gegenüber, wie es sich gehört. [q+1]
# kampf.4
{F} greift an und verfehlt und greift sofort wieder an, und dabei schlägt es nach allem, was sich bewegt, auch nach seinem eigenen Schatten. Es ist außer sich vor Wut, und du weißt, dass Wut erst stark macht und dann blind und zuletzt sehr müde.
> „Weich ihm aus, bis es nicht mehr kann!“, rufst du.
: Es dauert, aber irgendwann ist der letzte Schlag von {F} nur noch eine Geste, und dann ist {W} an der Reihe. [q+2]
> Du lässt {W} jeden Schlag erwidern.
: Es ist ein ehrlicher Tausch, nur hat {F} im Augenblick leider mehr zu geben. [q-1]
> Du reizt {F}, bis es noch wütender wird.
: Das gelingt dir besser, als dir lieb ist, aber dafür achtet es nur noch auf dich und sieht {W} nicht kommen. [q+1]
# kampf.5 if=wild
Zwischen zwei Angriffen bemerkst du, dass sich hinter {F} im Dornbusch drei Paar kleine Augen bewegen, und da begreifst du, dass es euch gar nicht angegriffen hat. Es hat sich nur zwischen euch und diesen Busch gestellt.
> Du rufst {W} zurück und gehst langsam rückwärts.
: Nach zehn Schritten lässt {F} die Schultern sinken, und statt euch zu verfolgen, atmet es nur sehr lange aus. [q+2 gnade+1]
> Du lässt {W} auf den Busch zielen, um es abzulenken.
: {W} weigert sich und sieht dich an, als hättest du in einer fremden Sprache gesprochen, aber {F} hat dich sehr gut verstanden. [q-2 b-1 gnade-1]
> Du kämpfst weiter, ziehst {F} dabei aber von dem Busch weg.
: Schritt für Schritt verlagert ihr den Kampf, und weil {F} merkt, was du da tust, schlägt es auch etwas weniger fest zu. [q+1]
# kampf.6
Es fängt so heftig an zu regnen, dass du kaum noch etwas erkennst, und {F} nutzt das und verschwindet einfach darin. Du hörst Schritte, erst links und dann rechts und dann gar nicht mehr, während {W} sich im Kreis dreht und deinen Blick sucht.
> „Mach die Augen zu und hör hin“, sagst du.
: {W} schließt tatsächlich die Augen, und beim nächsten Platschen dreht es sich um und trifft, denn mit so viel Vertrauen hatte {F} nicht gerechnet. [q+2]
> „Rücken an die Wand!“, rufst du.
: Von nun an kann {F} nur noch aus einer Richtung kommen, und das tut es auch, aber diesmal seid ihr darauf vorbereitet. [q+1]
> „Lauf los und such es!“, rufst du.
: {W} rennt in den Regen hinein, und kurz darauf hörst du einen Aufprall und einen Schrei, an dem du leider die Stimme erkennst. [q-2]
# kampf.7
{F} hat {W} zwischen einer Mauer und einem Karren in die Enge getrieben und lässt sich mit dem letzten Schritt nun Zeit. Dabei achtet es nicht auf den Kran über seinem Kopf, an dem ein Netz voller Fässer sacht im Wind schwingt.
> „Beiß das Seil durch!“, rufst du {W} zu.
: Von den acht Fässern verfehlen sieben ihr Ziel, aber das achte trifft {F} genau so, wie du es dir vorgestellt hast. [q+2]
> Du springst selbst auf den Karren und schreist, so laut du kannst.
: {F} dreht sich nach dir um, was du zwar gewollt hast, aber im selben Moment überhaupt nicht mehr willst, und {W} nutzt die Gelegenheit. [q+1 mut+1]
> Du hoffst, dass {W} stark genug ist.
: Stark ist es durchaus, nur steht es mit dem Rücken zur Wand, und dort helfen ihm seine Kräfte nicht viel. [q-1]
# kampf.8
{F} und {W} haben sich ineinander verkeilt und drücken Stirn an Stirn, ohne dass einer von beiden auch nur einen Fingerbreit nachgibt. Du siehst ihre Muskeln zittern und weißt, dass derjenige, der zuerst loslässt, entweder den Stand verliert oder den Schwung gewinnt.
> „Lass los und spring zur Seite!“, rufst du.
: {F} fällt über seine eigene Kraft nach vorn und pflügt dabei mit dem Kinn einen langen Graben. [q+2]
> „Drück weiter, mit allem, was du hast!“, rufst du.
: {W} gewinnt einen Fingerbreit und dann noch einen, aber das kostet es fast alles, was es noch übrig hatte. [q0]
> Du feuerst {W} an und rufst immer wieder seinen Namen.
: Da richtet sich etwas in {W} auf, und {F} spürt das, denn für {F} ruft niemand. [q+1 b+1]
# kampf.9 if=gef
Immer wenn {G} zweimal kurz pfeift, ändert {F} sofort die Richtung, und wenn es drei Töne sind, dann duckt es sich. Nach einer Weile verstehst du diese Sprache fast so gut wie die beiden, denn sie hat gar nicht so viele Wörter.
> Du pfeifst selbst zweimal kurz.
: {F} schwenkt mitten im Sprung um und landet auf dem Rücken, und {G} starrt dich an, die Lippen noch immer gespitzt. [q+2 list+1]
> Du wartest, bis {G} Luft holen muss, und lässt {W} dann angreifen.
: In dieser kurzen Stille ist {F} ganz auf sich allein gestellt, und das ist es im Gegensatz zu {W} überhaupt nicht gewohnt. [q+1]
> Du lässt {W} auf {G} losgehen.
: Um sich vor {G.ihn} zu werfen, braucht {F} kein Kommando, und es trifft {W} dabei mit voller Wucht. [q-2]
# kampf.10 if=gef
Dir fällt auf, dass {F} vor jedem Angriff zu {G} hinüberblickt, und zwar nicht, um sich Befehle zu holen, sondern um sicherzugehen, dass {G.ihm} nichts geschehen ist. {G} selbst hat davon offenbar noch nie etwas bemerkt.
> „Es hat Angst um dich!“, rufst du {G.ihm} zu.
: {G} blinzelt und sieht {F} an wie zum allerersten Mal, und solange die beiden sich ansehen, gehört das Feld euch. [q+2 gnade+1]
> <list> Du lässt {W} so tun, als griffe es {G} an.
: {F} wirft sich in einen Schlag, der niemals kommt, denn {W} steht zu diesem Zeitpunkt längst auf der anderen Seite. [q+2 list+1]
> Du nutzt den nächsten dieser Blicke aus und lässt {W} hart zuschlagen.
: Das wirkt zwar, aber es fühlt sich an, als hättet ihr jemanden beim Beten gestört. [q+1 gnade-1]
> Du kümmerst dich nicht weiter darum.
: Also bleibt der Kampf, was er die ganze Zeit schon war, nämlich laut, staubig und vollkommen offen. [q0]
# kampf.11 if=vorn
{F} taumelt nur noch und kann sich kaum mehr auf den Beinen halten. {W} hat den letzten Schlag schon in den Gliedern und blickt trotzdem zu dir zurück, weil es auf ein Wort von dir wartet, und auch {F}, das den Kopf nicht mehr hebt, scheint darauf zu warten.
> „Bring es zu Ende“, sagst du.
: {W} tut es schnell und ohne jede Grausamkeit, und du bist froh, dass du nicht mehr sagen musstest. [q+2]
> „Lass es aufstehen, wenn es kann“, sagst du.
: Es kann tatsächlich, aber es greift nicht mehr an, sondern steht nur da und versucht zu verstehen, wer ihr eigentlich seid. [q+2 gnade+1]
> Du drehst dich um und reißt jubelnd die Arme hoch.
: Dass man sich in einem Kampf niemals umdrehen darf, lernt man meistens genau einmal, und bei dir ist es heute so weit. [q-2]
# kampf.12 if=hinten
{W} liegt halb auf der Seite und versucht aufzustehen, aber es schafft es nicht gleich, und {F}, das ihm dabei zusieht, kommt nun ohne Eile näher. Für einen einzigen Satz bleibt dir gerade noch Zeit.
> „Bleib unten und warte“, flüsterst du.
: {W} rührt sich nicht, und als {F} sich neugierig hinunterbeugt, um nachzusehen, ob noch Leben in ihm ist, bereut es das sofort. [q+2]
> „Steh auf, los!“, rufst du.
: Es steht auf, weil du es bist, der es sagt, obwohl es eigentlich dringend eine Pause gebraucht hätte. [q-1 b+1]
> Du stellst dich selbst zwischen die beiden.
: Weil Menschen so etwas normalerweise nicht tun, bleibt {F} verwirrt stehen, und diese drei Atemzüge sind genau das, was {W} gebraucht hat. [q+1 mut+1 b+1]
# kampf.13
Ihr seid auf einen morschen Steg geraten, unter dem schwarzes Wasser steht, und weil {F} sehr viel schwerer ist als {W}, stöhnen die Bretter bei jedem seiner Schritte. Es hat das selbst schon gemerkt und setzt die Füße nun ganz vorsichtig auf die Balken.
> <wasser> „Spring ins Wasser und komm von unten!“, rufst du {W} zu.
: Eine Weile steigt nur eine einzelne Blase auf, und dann bricht der Steg auf, und zwar genau dort, wo {F} steht. [q+2]
> „Spring auf den Brettern auf und ab!“, rufst du.
: Erst gibt das dritte Brett nach und dann das vierte, und danach hängt {F} bis zur Hüfte im Holz und schimpft. [q+2]
> Du kämpfst auf dem Steg weiter, als wäre nichts.
: Beide treten sie auf dieselbe schlechte Stelle, nur hat {F} leider die längeren Beine und kommt schneller wieder heraus. [q-1]
> Du rufst {W} zurück ans feste Ufer.
: Dort wird daraus wieder ein ganz gewöhnlicher Kampf, und manchmal ist das schon viel wert. [q0]
# kampf.14 th=f
Rings um {F} brennt alles, und es steht mitten darin wie in einem warmen Bad, während die Hitze {W} Schritt für Schritt zurückdrängt. Aber auch Feuer muss fressen, und du siehst, dass dort drüben schon jetzt nicht mehr viel zum Fressen übrig ist.
> Du wartest, bis die Flammen nichts mehr finden.
: Sie werden kleiner und dann blau, und schließlich ist nur noch Rauch übrig, in dem {F} auf einmal sehr nackt aussieht. [q+2]
> <wasser> Du lässt {W} alles unter Wasser setzen.
: Es zischt so laut, dass dir die Ohren klingen, und der Einzige, der danach aus dem Dampf gelaufen kommt, ist {W}. [q+2 b+1]
> „Spring durch das Feuer!“, rufst du.
: {W} kommt zwar auf der anderen Seite an, aber es riecht dabei nach verbranntem Fell, und es sieht aus, als bereute es das bereits. [q-1]
# kampf.15 th=w
Das Wasser steigt, und ob {F} es nun mitgebracht hat oder gerufen, macht keinen Unterschied, denn {W} reicht es schon bis zum Bauch, während {F} so mühelos hindurchgleitet wie ein Gedanke. Nur auf der linken Seite ragt noch ein Felsen aus der Flut.
> „Auf den Felsen!“, rufst du.
: Von dort oben habt ihr endlich die bessere Stellung, und nun ist es {F}, das zu euch kommen muss. [q+2]
> <licht> „Triff das Wasser, {W}, mit allem, was du hast!“, rufst du.
: Auf den Blitz folgt ein Dampfstoß, und das ganze Becken wendet sich auf einmal gegen {F}. [q+2]
> Du kämpfst im Wasser weiter.
: {W} schluckt davon allerdings sehr viel mehr, als es austeilt. [q-2]
# kampf.16 th=ot
{F} ist zwar da, aber irgendwie auch nicht, denn jeder Schlag von {W} geht hindurch wie durch Rauch. Nur wenn es selbst angreifen will, wird es für einen Herzschlag dicht, und dann hörst du jedes Mal, wie der Boden unter ihm knirscht.
> „Warte, bis es knirscht!“, rufst du.
: Zweimal geschieht gar nichts, aber beim dritten Mal knirscht es, und {W} trifft etwas, das darüber sehr überrascht ist. [q+2]
> <geist> „Folge ihm dorthin, wo es verschwindet“, sagst du leise zu {W}.
: Für einen Augenblick bist du ganz allein auf dem Feld, und als die beiden wieder auftauchen, steht nur noch einer von ihnen aufrecht. [q+2]
> Du lässt {W} einfach schneller zuschlagen.
: Zehn Schläge ins Leere machen vor allem müde, und den elften teilt dann {F} aus. [q-2]
> Du wirfst eine Handvoll Mehl in die Luft.
: Warum du überhaupt Mehl dabeihast, kannst du dir selbst nicht erklären, aber nun sieht man wenigstens, wo {F} sich aufhält. [q+1]
# kampf.17 th=l
Auf einmal gibt es {F} dreimal, und alle drei grinsen und umkreisen {W} im selben Takt. Du siehst schon nicht mehr, welches davon das echte ist, bis dir auffällt, dass nur ein einziges von ihnen Spuren im nassen Sand hinterlässt.
> Du zeigst auf die Fußspuren.
: {W} rennt an zwei Trugbildern vorbei und mitten in das dritte hinein, und da vergeht allen dreien gleichzeitig das Grinsen. [q+2]
> „Das mittlere, es ist immer das mittlere!“, rufst du.
: Wie sich herausstellt, ist es nie das mittlere. [q-2]
> <list> Du lässt {W} sein eigenes Spiel mit ihm spielen.
: {W} setzt sich hin und gähnt, und weil die drei sich das nicht erklären können, kommt das echte irgendwann näher, um nachzusehen. [q+2]
# kampf.18 th=gu
Ein süßer Geruch liegt in der Luft, von dem dir die Knie weich werden, und du merkst, dass {F} längst aufgehört hat anzugreifen. Es muss nur noch abwarten, bis das, was es verströmt, die Arbeit für es erledigt hat. Der Wind kommt, soweit du es spüren kannst, von links.
> Du wechselst mit {W} auf die Windseite.
: Nach zehn Schritten könnt ihr wieder frei atmen, und nun ist es {F}, das seine eigene Medizin zu schmecken bekommt. [q+2]
> Du holst tief Luft, um es schnell zu Ende zu bringen.
: Wie du leider zu spät bemerkst, war das tiefe Luftholen der falsche Teil dieses Plans. [q-2]
> <licht> Du lässt {W} den Dunst anzünden.
: Man hört nur ein ganz leises „Wuff“, aber danach hat niemand auf der Wiese mehr Augenbrauen, und das gilt auch für {F}. [q+1]
> Du ziehst dir ein nasses Tuch über Mund und Nase.
: Es riecht nach altem Hemd, aber es hilft, und {W} hält einfach die Luft an und lässt dich dabei nicht aus den Augen. [q+1]
# kampf.19 th=bh
{F} ist einfach zu stark, denn jeder Schlag, den {W} abfängt, schiebt es wieder einen Schritt weiter zurück. Allerdings braucht {F} danach auch jedes Mal einen halben Atemzug, bis es sich wieder aufgerichtet hat.
> „Schlag zu, sobald es sich ausruht!“, rufst du.
: Auf jeden Schlag von {F} kommen nun zwei von {W}, und es sieht beinahe so aus, als tanzte da jemand mit einem Schrank. [q+2]
> Du lässt {W} mit aller Kraft dagegenhalten.
: Dabei wird sehr viel Staub aufgewirbelt, und als er sich endlich gelegt hat, liegt {W} darunter. [q-2]
> Du bringst {F} dazu, auf etwas Hartes zu schlagen.
: {W} duckt sich, und der Brunnen hinter ihm bekommt ab, was ihm gegolten hat, sodass {F} sich fluchend die Pfote schüttelt. [q+2 list+1]
# kampf.20 th=e
Die Luft beginnt zu summen, weil {F} sich auflädt, und jedes einzelne Haar auf deinen Armen zeigt bereits in seine Richtung. Dir bleiben nur ein paar Herzschläge, und neben dir ragt ein alter Zaunpfahl aus Eisen aus der Erde.
> Du rufst {W} hinter den Eisenpfahl.
: Blitze haben nun einmal eine Schwäche für Eisen, und so glüht am Ende der Pfahl und nicht {W}, während {F} vollkommen leer dasteht. [q+2]
> „Du bist schneller als der Blitz, {W}!“, rufst du.
: Das hat noch nie jemand geschafft, und {W} ist leider keine Ausnahme. [q-2]
> <kraft> Du lässt {W} den Pfahl herausreißen und nach {F} werfen.
: Er bleibt genau vor {F} im Boden stecken, und von da an fährt jeder Blitz brav dort hinein, bis {F} den Tränen nahe ist. [q+2]
> Du wirfst dich mit {W} flach auf den Boden.
: Es donnert über euch hinweg, und auch wenn ihr danach beide etwas angebrannt riecht, seid ihr doch noch da. [q+1]
# kampf.21 th=mk
{F} kämpft nicht wie ein Tier, sondern wie jemand, der ein altes Lied aufsagt, bei dem jede Bewegung ihren festen Platz hat. Du siehst aufmerksam zu, und nach der dritten Strophe weißt du genau, wie die vierte gehen wird.
> „Geh mitten in der vierten Strophe dazwischen“, sagst du zu {W}.
: Genau dort, wo die Pause sein müsste, steht plötzlich {W}, und {F} verliert den Takt und zum ersten Mal auch die Haltung. [q+2]
> Du verneigst dich, als die Strophe zu Ende ist.
: {F} hält inne und erwidert die Verneigung, und was danach kommt, ist beinahe schon eher eine Unterhaltung als ein Kampf. [q+1 gnade+1]
> Du lässt {W} so laut und so wild dagegenhalten, wie es nur kann.
: Wie sich zeigt, kennt {F} auch eine Strophe für laute und wilde Gegner. [q-2]
# kampf.22 th=jr
{F} lässt euch keinen Moment aus den Augen, und jedes Mal, wenn {W} zurückweicht, wird es schneller. Sobald {W} aber stehen bleibt, bleibt es ebenfalls stehen, und da erkennst du, dass hier eine sehr alte Regel gilt, die man nur kennen muss.
> „Weich nicht zurück, sondern geh auf es zu“, sagst du.
: {W} geht einen Schritt nach vorn und dann noch einen, und in den Augen von {F} siehst du, wie aus dem Jäger auf einmal die Beute wird. [q+2]
> „Weg hier, und dann von der Seite!“, rufst du.
: Mit Davonlaufen kennt {F} sich besser aus als ihr, und so ist es längst da, als {W} auf der anderen Seite ankommt. [q-2]
> Du lässt {W} stehen bleiben und wartest, wer zuerst blinzelt.
: Es dauert eine Ewigkeit, bis {F} den Kopf schüttelt, als hätte es nur eine Fliege geärgert, und den Blick abwendet. [q+1]
# kampf.23 th=s
{F} will eigentlich gar nicht kämpfen, und das merkst du an jedem seiner Schläge, die immer ein wenig zu spät kommen und ein wenig zu sanft sind. Trotzdem hört es nicht auf, als würde es dazu gezwungen, und dabei sieht es dich an, als wüsstest du vielleicht einen Ausweg.
> „Du musst das nicht tun“, sagst du.
: Es bleibt stehen und ringt mit sich, bis {W} vortritt und es ganz leicht anstupst, und da kippt es vor lauter Erleichterung einfach um. [q+2 gnade+1]
> <heil> Du lässt {W} sich neben es setzen.
: Und so sitzen die beiden nebeneinander im Gras, und auch wenn es der stillste Teil des Kampfes ist, entscheidet er ihn. [q+2]
> Du bringst es schnell und hart zu Ende.
: Es wehrt sich nicht einmal richtig, und das macht es dir nicht leichter, sondern schwerer. [q+1 gnade-1]
# kampf.24
Die Sonne steht tief und genau hinter {F}, sodass {W} geblendet ist und schon zum zweiten Mal danebentrifft. Du legst dir die Hand über die Augen, um überhaupt etwas zu erkennen, und siehst, wie lang die Schatten auf dem Boden geworden sind.
> „Dreht euch, bis die Sonne in seinen Augen steht!“, rufst du.
: Nach einem halben Kreis ist es {F}, das blinzeln muss, und {W} hat auf einmal sehr viel Zeit. [q+2]
> „Achte auf seinen Schatten!“, rufst du.
: {W} sieht nun auf den Boden statt in das Licht, und dort verrät sich jeder Schlag schon, bevor er kommt. [q+2]
> „Mach die Augen auf!“, rufst du.
: Ein guter Rat ist das nicht, aber {W} befolgt ihn trotzdem und sieht danach nur noch Weiß. [q-1]
# kampf.25
{F} hat {W} gepackt und drückt zu, und {W} strampelt zuerst heftig und dann immer schwächer, sodass euch vielleicht noch zehn Sekunden bleiben. Zu deinen Füßen steht ein Eimer, der dem Geruch nach voller Fischabfälle ist.
> Du leerst den Eimer über {F} aus.
: Es gibt Dinge, über die man lange nicht hinwegkommt, und {F} lässt sofort alles los, um sich das Gesicht zu wischen. [q+2 list+1]
> „Beiß zu, {W}!“, rufst du.
: {W} beißt, so fest es noch kann, und {F} brüllt auf, und dabei lockert sich der Griff gerade so weit, wie es nötig ist. [q+1]
> Du zerrst mit bloßen Händen an {F}.
: Das ist zwar sehr tapfer, aber du wiegst ungefähr so viel wie eines seiner Beine, und zehn Sekunden sind es nun auch nicht mehr. [q-1 mut+1]
> Du wartest ab, ob {W} sich selbst befreien kann.
: Du zählst von fünf herunter bis eins, und es kann sich nicht befreien. [q-2 b-1]
# kampf.26
Wie immer sind Zuschauer gekommen, und ein Kind hat sich so weit nach vorn gedrängt, dass es viel zu nah am Geschehen steht. In diesem Augenblick holt {F} aus, und wenn {W} jetzt ausweicht, dann trifft der Schlag jemanden, der mit alldem gar nichts zu tun hat.
> Du hechtest zu dem Kind.
: Du bekommst es zu fassen und rollst mit ihm durch den Staub, und weil {W} nun ausweichen kann, sitzt auch der Gegenschlag. [q+1 gnade+2]
> Du lässt {W} den Schlag nehmen.
: {W} hat das Kind ebenfalls gesehen und bleibt stehen, noch bevor du etwas sagst, und das tut dir mehr weh als alles andere an diesem Tag. [q-1 b+2 gnade+1]
> „Weich aus!“, rufst du.
: Zum ersten Mal hört {W} nicht auf dich, sondern stellt sich davor, und später am Abend wird es dich deswegen sehr lange ansehen. [q-2 b-1]
# kampf.27
{F} weicht zurück, und sobald {W} nachsetzt, weicht es noch ein Stück weiter zurück, und das geht dir alles ein wenig zu leicht. Ihr seid schon fast in einer engen Gasse, in der {W} keinen Platz mehr hätte, um sich umzudrehen.
> „Halt, keinen Schritt weiter“, sagst du.
: {W} bleibt wie angewurzelt stehen, und nach einem enttäuschten Knurren kommt {F} selbst aus der Gasse heraus, weil ihm nichts Besseres mehr einfällt. [q+2]
> „Hinterher!“, rufst du.
: In der Gasse ist es sehr eng und sehr dunkel, und vor allem ist es dort sehr schnell vorbei. [q-2]
> <licht> Du lässt {W} in die Gasse hineinleuchten.
: Nun sieht man alles, die Falle und die Kisten und {F} mit erhobener Pfote, und das ist für {F} eine ausgesprochen peinliche Situation. [q+2]
# kampf.28
Für einen Moment hören beide auf und ringen nach Luft, und {F} betrachtet das Blut an seiner Pfote, von dem du nicht weißt, wessen Blut es ist. Es ist eine von diesen Pausen, in denen man noch etwas sagen kann.
> „Reicht das nicht allmählich?“, fragst du.
: {F} scheint darüber wirklich nachzudenken, und als es dann doch wieder angreift, fehlt etwas, vielleicht der Wille. [q+1 gnade+1]
> Du lässt {W} in Ruhe zu Atem kommen.
: Drei tiefe Atemzüge genügen, und als {F} wieder angreift, ist {W} so wach wie ganz am Anfang. [q+1]
> Du nutzt die Pause und lässt {W} zuschlagen.
: Das wirkt zwar, aber schön ist es nicht, denn {F} hatte dir gerade angefangen zu vertrauen. [q+2 gnade-1]
> Du siehst in der Zwischenzeit in deinem Beutel nach.
: Als du wieder aufblickst, ist {F} sehr viel näher, als es eben noch war. [q-2]

// ===== NACH DEM KAMPF: SIEG =====
# siegwild.1
{F} liegt im Gras und blickt zu {W} hinauf, aber nicht böse, sondern eher so, wie man jemanden ansieht, der einem endlich einmal zugehört hat. {W} tritt einen Schritt zurück, um ihm Platz zu lassen, und sieht dann fragend zu dir herüber.
> Du hilfst ihm auf.
: Es kommt wackelig auf die Beine und geht zwei Schritte von euch weg, und nach kurzem Überlegen macht es wieder zwei Schritte in eure Richtung. [p+ gnade+1]
> Du versorgst seine Wunden und lässt es gehen.
: Am Waldrand sieht es sich noch einmal nach euch um, und du hast so ein Gefühl, dass es sich euren Geruch gemerkt hat. [p~ gnade+1]
> Du gehst mit {W} weiter.
: Hinter euch richtet es sich langsam wieder auf, und auch als ihr euch umdreht, folgt es euch nicht. [mut+1]
# siegwild.2
Es ist vorbei, und während {F} den Kopf senkt, kehren allmählich auch die Geräusche der Umgebung zurück. Dort, wo es die ganze Zeit gestanden hat und nicht weichen wollte, siehst du nun etwas aus der Erde hervorschauen.
> Du siehst nach, was dort versteckt ist.
: Es ist ein kleiner, sorgsam angelegter Vorrat aus Beeren, einer Glocke und einem Milchzahn, und du nimmst nur ein paar von den Beeren und deckst den Rest wieder zu. [i+beeren p~]
> Du fragst {F}, was es da bewacht.
: Es schiebt die Erde beiseite und zeigt dir ein Nest, das schon lange leer sein muss, und nachdem ihr eine Weile zusammen davorgesessen habt, geht es mit euch. [p+ gnade+1]
> Du nimmst alles mit, was du findest.
: Es ist sogar Silber dabei, und {F} sieht dir zu, ohne sich zu rühren, und prägt sich dabei nur alles sehr genau ein. [s+5 p! gnade-1]
# siegwild.3
{W} steht noch immer schwer atmend da, und {F} steht auch noch, und dann müssen beide im selben Moment gähnen. Damit ist der Kampf offenbar zu Ende, ohne dass ihn jemand für beendet erklärt hätte, und nun sehen sie beide dich an.
> Du brichst dein Brot in drei Teile.
: Ihr esst schweigend, und als nichts mehr übrig ist, leckt sich {F} das Maul und will offenbar wissen, wohin es jetzt geht. [p+]
> Du lobst {W} so lange, bis es sich windet.
: {W} tut zwar so, als wäre das alles nichts gewesen, aber die nächste Stunde geht es auf Zehenspitzen. [b+1 mut+1]
> Du trittst zur Seite und machst den Weg frei.
: {F} geht so nah an euch vorbei, dass es deine Hand streift, und du überlegst noch lange, ob das wohl Absicht war. [p~]
# siegfig.1
{F} liegt am Boden, und {G} lässt sich daneben auf die Knie fallen, als hätte {G.er} den Rest der Welt vergessen. „Steh auf“, flüstert {G.er}, „bitte steh auf“, und {F} hebt immerhin ein wenig den Kopf, und mehr wollte {G.er} gar nicht wissen.

Erst danach fällt {G.ihm} wieder ein, dass du auch noch da bist. „Na los“, sagt {G.er} und sieht zu dir hoch, „bring es zu Ende.“
> Du reichst {G.ihm} die Hand.
: {G} starrt sie an, als wäre sie eine Falle, und es dauert sehr lange, aber dann greift {G.er} danach. [G+2 gnade+1]
~G {G.ihm} die Hand gereicht hast, als {G.er} am Boden lag
> <i:salbe> Du holst die Salbe heraus und versorgst {F}.
: {G} will wissen, warum du das tust, aber du bist beschäftigt und antwortest nicht, und währenddessen leckt {F} dir über die Finger. [i- G+3 gnade+2 F:dank:G]
~G {G.sein}en Gefährten versorgt hast, nachdem ihr gekämpft hattet
> „Verschwinde und komm nicht wieder“, sagst du.
: {G} hebt {F} hoch, so schwer es auch ist, und trägt es davon, ohne sich noch einmal umzudrehen, jedenfalls heute nicht. [G-1 mut+1 F:rache:G]
~G {G.ihn} davongejagt hast
# siegfig.2
Danach ist es sehr still. {G} steht mit hängenden Armen da und wirkt, seit {F} nicht mehr kämpfend neben {G.ihm} steht, auf einmal viel kleiner als vorher. „Das war alles, was ich hatte“, sagt {G.er}, und es klingt, als spräche {G.er} dabei mehr mit sich selbst als mit dir.
> Du fragst, warum {G.er} das alles tut.
: Zuerst lacht {G} nur, doch dann erzählt {G.er}, und zwar länger, als der ganze Kampf gedauert hat, und auch wenn du nicht alles davon verstehst, verstehst du doch genug. [G+2 spur+2 gnade+1]
~G zugehört hast, nachdem alles vorbei war
> Du nimmst {G.ihm} das Silber ab.
: Viel ist es nicht, und das Beschämende daran ist, dass {G} dir sogar noch hilft, die Tasche zu öffnen. [s+6 G-2 list+1]
> Du gehst, ohne etwas zu sagen.
: Nach zwanzig Schritten hörst du {G} rufen, dass es beim nächsten Mal anders ausgehen wird, und es klingt fast wie eine Bitte. [G-1 mut+1]
# siegfig.3
{F} gibt auf, und wie es aussieht, gibt es dabei vor allem {G} auf, denn es sieht erst {G.ihn} an und dann {W} und setzt sich schließlich genau in die Mitte zwischen euch. „Komm sofort her!“, ruft {G} mit hochrotem Gesicht, aber {F} rührt sich nicht von der Stelle.
> „Lass es doch selbst entscheiden“, sagst du.
: Es denkt lange nach und geht dann zurück zu {G}, aber mit einem Blick, der deutlich sagt, dass das hier das letzte Mal war, und {G} hat diesen Blick gesehen. [G+1 gnade+1]
~G {G.sein}em Gefährten die Wahl gelassen hast
> Du bietest ihm einen Platz bei euch an.
: {F} steht auf und kommt zu euch herüber, während {G} den Mund öffnet und wieder schließt. Damit seid ihr nun einer mehr. [p+ G-3 F:rache:G]
~G {G.ihm} den einzigen Gefährten genommen hast
> Du kümmerst dich um {W} und lässt die beiden allein.
: Als du wieder aufsiehst, sind sie fort, und im Staub führen zwei Spuren davon, die erst weit auseinander liegen und nach einer Weile etwas näher zusammenrücken. [b+1 h]

// ===== NACH DEM KAMPF: NIEDERLAGE =====
# nieder.1 wo=d
Als du zu dir kommst, riecht es nach Heu, und {W} liegt frisch verbunden neben dir und schläft. Am Herd steht eine Bäuerin und rührt in einem Topf. „Zwei Tage“, sagt sie, ohne sich nach dir umzudrehen. „So lange ist es her, dass jemand euch vor meine Tür gelegt hat, und als ich aufgemacht habe, war er schon wieder fort.“
> Du fragst, wie dieser Jemand ausgesehen hat.
: „Groß“, sagt sie nach einigem Nachdenken, „und von hinten sah es so aus, als täte es ihm leid.“ [spur+1 h uhr+1]
> Du stehst auf und willst sofort weiter.
: Beim dritten Versuch gelingt dir das sogar, und sie packt dir Beeren für unterwegs ein und schüttelt dabei den Kopf. [i+beeren mut+1]
> Du bleibst, bis {W} wieder laufen kann.
: Du melkst ihre Kühe und mistest den Stall aus, und dazwischen schläfst du viel, bis am vierten Tag {W} in der Tür steht und auf dich wartet. [hh uhr+2 gnade+1]
# nieder.2 wo=d
Ihr habt verloren, und das schmeckt nach Blut und Staub. Am schlimmsten ist, dass man euch nicht einmal verfolgt hat, sondern sich einfach umdrehte und ging, als wärt ihr die Mühe nicht wert. Erst nach einer Weile merkst du, dass auch dein Beutel leichter ist als vorhin.
> Du suchst im Gras nach dem, was fehlt.
: Das Silber ist fort, aber dafür findest du einen Tiegel Salbe, den hier jemand anderes verloren haben muss, vermutlich an einem ganz ähnlichen Tag. [s-6 i+salbe]
> Du nimmst {W} auf den Arm und trägst es.
: Es ist schwer, und dir zittern schon bald die Knie, aber du setzt es auf dem ganzen Weg kein einziges Mal ab. [b+2 gnade+1]
~W wurde nach einer Niederlage bei {O} den ganzen Weg getragen
> Du schwörst dir, dass das nie wieder geschehen wird.
: Schwüre sind zwar billig, aber dieser hier hält dich wenigstens die ganze Nacht über warm. [mut+2]
# nieder.3 wo=d
Du wachst in einem Käfig auf, der auf Rädern steht und über eine schlechte Straße rumpelt. Vorn auf dem Bock streiten sich zwei Gestalten darüber, was sie für euch bekommen werden. „Der Mensch bringt gar nichts“, sagt die eine, „aber für das Wesen da hinten zahlen sie uns, was wir wollen.“
> <list> Du lässt {W} den Schlüssel stehlen.
: Du hörst nur ein Klimpern und ein sanftes Klicken, und bis die beiden etwas davon merken, seid ihr schon zwei Hügel weiter. [b+1 list+1]
> Du trittst so lange gegen den Boden, bis er nachgibt.
: Beim dritten Brett ist es so weit, und ihr fallt auf die Straße und bleibt still liegen, bis das Rumpeln in der Ferne verklungen ist. [v+1 mut+1]
> Du hetzt die beiden gegeneinander auf.
: „Hat er dir eigentlich von dem anderen Käufer erzählt?“, fragst du, und zehn Minuten später liegen beide im Graben, und der Schlüssel steckt. [list+2 s+3]
# nieder.4 wo=o
In {O} wissen sie bereits, wie es ausgegangen ist, und dass niemand darüber lacht, macht es nur schlimmer. Ein Kind bringt dir einen Becher Wasser und möchte wissen, ob es sehr wehtut, wenn man verliert, und {A}, {A.der} in der Tür stehen geblieben ist, wartet offensichtlich ebenfalls auf deine Antwort.
> „Ja“, sagst du.
: „Mir auch immer“, sagt das Kind und nickt sehr ernst. Dann setzt sich {A} neben dich, und eine Weile sagt niemand mehr etwas. [A+1 gnade+1 h]
> „Beim nächsten Mal wird es nicht wehtun“, sagst du.
: {A} lächelt darüber zwar nicht, aber {A.er} schiebt dir den besseren Stuhl hin. [mut+1 A+1]
> „Das war Absicht“, sagst du.
: Das Kind glaubt dir das sofort, und {A} glaubt es dir kein bisschen, aber {A.er} sagt nichts dazu, und dafür bist du {A.ihm} sehr dankbar. [list+1]
# nieder.5 wo=d
Ihr seid einen Hang hinuntergestürzt, und das hat euch vermutlich das Leben gerettet, denn hier unten sucht euch niemand. Zwischen den Farnen entdeckst du eine Tür im Fels, die man von oben unmöglich sehen kann, und als du die Hand daranlegst, merkst du, dass sie nur angelehnt ist.
> Du gehst hinein.
: Dahinter liegt ein verlassener Unterschlupf mit einem gemachten Bett, und an der Wand steht, dass jeder, der das hier findet, wohl auch verloren hat und sich nehmen soll, was er braucht. [hh i+laterne]
> Du rufst zuerst, ob jemand da ist.
: „Komm herein“, antwortet dir eine freundliche Stimme, obwohl drinnen niemand ist, und als ihr am nächsten Morgen aufwacht, brennt im Ofen schon ein Feuer. [h F:geheim i+honig]
> Du bleibst lieber draußen.
: Der Farn ist auch weich genug, und {W} legt sich so neben dich, dass du den Hang nicht mehr ansehen musst. [b+1]

// ===== WARNUNG UND ABSCHIED =====
# tod.warnung1
{W} liegt am Boden, und das Blut hört nicht auf zu fließen. Trotzdem versucht es noch immer aufzustehen, weil du es bist, der es braucht, nur gehorchen ihm die Beine nicht mehr. Als du dich zu ihm kniest, spürst du unter deiner Hand, wie sein Herz stolpert.

Du musst dir nichts vormachen, denn du weißt genau, was du da siehst. Wenn du jetzt noch einen einzigen Fehler machst, dann stirbt {W} hier.
> Du brichst alles ab und trägst {W} auf den Armen fort.
: Du rennst, ohne darauf zu achten, wer dich dabei sieht oder was dir unterwegs aus der Tasche fällt, denn unter deiner Hand schlägt das Herz noch, und das ist alles, was zählt. [gerettet s-3 b+1]
> <i:salbe> Du presst die Salbe auf die Wunde und bringst {W} fort.
: Es brennt so sehr, dass {W} aufschreit, und du bist froh darüber, denn wer schreit, der lebt noch, und dann trägst du es davon, ohne dich umzusehen. [i- gerettet b+1]
> Du bittest {W}, noch ein einziges Mal aufzustehen.
: Und {W} steht tatsächlich auf, weil du es darum gebeten hast, und geht einen Schritt und dann noch einen, aber den dritten schafft es nicht mehr. [stirbt]
# tod.warnung2
„Hör auf“, sagt jemand, und vielleicht bist du das sogar selbst gewesen. {W} schwankt und kann längst nicht mehr richtig sehen, und trotzdem stellt es sich noch immer zwischen dich und das, was es umbringen wird. Dabei schützt es sich selbst schon gar nicht mehr, sondern nur noch dich.

Wenn du jetzt weitermachst, dann wird es das bis zum Ende tun, und dir ist klar, dass dieses Ende nicht mehr weit ist.
> Du gibst auf, und zwar laut und vor allen.
: Es ist kein stolzer Satz, und er kostet dich vieles, aber er rettet das Einzige, worauf es dir ankommt, denn im selben Moment fällt {W} dir in die Arme. [gerettet gnade+1 b+2]
> <team2> Du schickst {W2} dazwischen und ziehst {W} heraus.
: {W2} hat schon verstanden, noch bevor du den Namen ganz ausgesprochen hast, und während es sich breitmacht wie eine Mauer, bringst du {W} dahinter in Sicherheit. [gerettet b+1]
> „Nur noch dieses eine Mal!“, rufst du.
: {W} hört deine Stimme und wirft sich noch einmal nach vorn, und es ist dann auch wirklich das letzte Mal gewesen. [stirbt]
# tod.warnung3
{W} atmet noch, aber es klingt, als würde jemand sehr langsam Papier zerreißen. Während du danebenkniest, gehst du in Gedanken alles durch, was heute falsch gelaufen ist, und stellst fest, dass das meiste davon deine eigene Entscheidung gewesen ist.

Eine Entscheidung hast du allerdings noch übrig, und wenigstens diese eine sollte nicht falsch sein.
> Du legst dich schützend über {W} und wartest, was geschieht.
: Es wird sehr still, und der Schlag, auf den du wartest, kommt nicht, weil es vielleicht Dinge gibt, die sogar Feinde nicht tun, und nach einer Weile trägst du {W} hinaus. [gerettet gnade+1 b+2]
> Du rufst um Hilfe, so laut du kannst.
: Jemand hat dich gehört, und fremde Hände bringen eine Trage und eine Decke. „Das war gerade noch rechtzeitig“, sagt eine Stimme, und du fragst lieber nicht, was sie damit meint. [gerettet h]
> Du beißt die Zähne zusammen und machst weiter.
: Du wendest dich nur kurz ab, um die Lage einzuschätzen, und als du dich wieder umdrehst, ist das Geräusch von zerreißendem Papier nicht mehr zu hören. [stirbt]
# tod.abschied img=W
Es ist nicht so wie in den Liedern, denn es gibt kein Licht, und auch der Wind hört nicht auf zu wehen. {W} liegt da und sieht aus, als würde es schlafen, nur dass es im Schlaf sonst immer gezuckt hat. Du bleibst daneben sitzen, bis es kalt wird, und auch danach bleibst du noch sitzen.

Einer nach dem anderen kommen die anderen dazu, und du könntest nicht sagen, ob sie dich alle ansehen oder ob gerade niemand von ihnen dich ansehen kann.
> Du begräbst {W} mit deinen eigenen Händen.
: Die Erde ist so hart, dass du die ganze Nacht dafür brauchst, und als du zuletzt einen Stein darauflegst, fällt dir kein Satz ein, der groß genug dafür wäre. [vorbei gnade+1]
> Du sagst den anderen, dass es deine Schuld gewesen ist.
: Lange bleibt es still, bis sich jemand neben dich legt und nach ihm noch jemand, und auch wenn das keine Vergebung ist, brauchst du es in diesem Moment mehr als alles andere. [vorbei alle+1]
> Du gehst weiter, bevor du es nicht mehr kannst.
: Nur einmal drehst du dich um und zählst aus alter Gewohnheit, ob alle da sind. [vorbei mut+1]

// ===== FÄDEN: WAS ZURÜCKKOMMT =====
# faden.wildfreund1 wo=d img=P
Die Spur auf dem Weg kommt dir bekannt vor, und als du ihr ein Stück gefolgt bist, steht dort {P}, als hätte es seit eurer letzten Begegnung an genau dieser Stelle auf dich gewartet. Es trägt etwas im Maul, das es dir nun sehr vorsichtig vor die Füße legt, und dann tritt es einen Schritt zurück, um zu sehen, was du damit machst.
> Du kniest dich hin und begrüßt es.
: Es drückt den Kopf gegen deine Hand, und schon bevor du wieder aufstehst, ist dir klar, dass es diesmal nicht mehr fortgehen wird. [p+ fadenweg gnade+1]
> Du nimmst das Geschenk an.
: Es ist ein Topf Honig, der nur an einer Seite ein wenig angeleckt ist, und nachdem es sich davon überzeugt hat, dass er dir schmeckt, läuft es federleicht davon. [i+honig fadenweg]
# faden.wildfreund2 wo=d
Vier Räuber versperren dir den Weg, mit Knüppeln und mit wenig Fantasie. „Das Übliche“, sagt der größte von ihnen müde, und du greifst schon nach deinem Beutel, als ihn der kleinste am Ärmel zupft. Hinter ihnen ist nämlich {P} aus dem Wald getreten, und man erzählt sich ja, es {P.tut}, und offenbar kann es sich noch sehr gut an dich erinnern.
> Du winkst ihm freundlich zu.
: Der Anführer dreht sich um, und dann rennen vier Räuber in vier verschiedene Richtungen davon, während {P} sich hinsetzt und sehr zufrieden mit sich aussieht. [s+4 fadenweg mut+1]
> „Darf ich vorstellen?“, fragst du.
: Die Räuber werden auf einmal sehr höflich, und einer verbeugt sich sogar. Danach begleitet {P} dich noch ein Stück und dann noch ein Stück, bis du begreifst, dass es bleiben wird. [p+ fadenweg]
# faden.wildfeind1 wo=d img=P
Drei Nächte lang hast du gespürt, dass jemand hinter dir hergeht, und in der vierten zeigt es sich endlich, und es ist {P}. Man sagt zwar, es {P.tut}, aber heute ist es aus einem anderen Grund hier, denn es hat nicht vergessen, was damals zwischen euch geschehen ist, und du hast es auch nicht vergessen.
> Du entschuldigst dich bei ihm.
: Es legt die Ohren an und hört dir bis zum Ende zu, bevor es fortgeht, ohne dich anzurühren. Mit ihm verschwindet auch das Gewicht, das du seit Tagen im Nacken gespürt hast. [fadenweg gnade+2]
> Du stellst dich ihm.
: Es hatte sehr viel Zeit, sich diesen Augenblick auszumalen, und genau so sieht es dich nun auch an. [k:P fadenweg mut+1]
> Du legst alles vor ihm auf den Boden, was du zu essen hast.
: Es rührt nichts davon an, aber es setzt sich dahinter wie hinter eine Grenze, und du verstehst, dass es dich bis hierhin gehen lässt und nicht weiter. [fadenweg gnade+1]
# faden.verlassen1 wo=d img=P
Am Rand des Lagers sitzt jemand, den du sehr gut kennst. Es ist {P}, das einmal zu euch gehört hat, und es ist dünner geworden und hat eine Narbe an der Schulter, von der du nichts weißt. Es kommt nicht näher, sondern bleibt gerade so nah sitzen, dass du es sehen musst.
> Du gehst hin und sagst sehr lange nichts.
: Es schnuppert an deiner Hand, als müsste es erst nachsehen, ob du es wirklich noch bist, und dann seufzt es und rollt sich auf seinem alten Platz zusammen. [zurueck fadenweg gnade+1]
> Du stellst ihm eine Schüssel hin und gehst in dein Zelt.
: Am Morgen ist die Schüssel leer, und daneben liegt eine Blume, denn es ist weitergezogen und wollte nur wissen, ob du noch eine Schüssel für es übrig hast. [fadenweg gnade+1 alle+1]
# faden.dank1 wo=o
Als du dein Zimmer bezahlen willst, ist es schon bezahlt, und das gilt auch für das Abendessen und sogar für die Reparatur an deinem Stiefel, von der du selbst noch gar nichts wusstest. „Das war {H}“, erklärt dir die Wirtin, „und ich soll ausrichten, dass das noch lange nicht alles ist.“
> Du suchst {H}, um dich zu bedanken.
: {H} sitzt draußen im Hof und wird rot. „Du hast damals auch nicht lange gefragt“, sagt {H.er}, und dann redet ihr, bis die Laterne ausgeht. [H+1 fadenweg h spur+1]
> Du nimmst es an und schläfst dich gründlich aus.
: Du hattest schon ganz vergessen, dass es weiße Laken gibt, und als du am Morgen das Kissen aufschüttelst, liegt darunter auch noch ein Beutel mit Silber. [hh s+6 fadenweg]
> Du bittest die Wirtin, das Geld jemandem zu geben, der es nötiger hat.
: Sie nickt und schreibt es an die Tafel, auf der schon elf andere Namen stehen, und erzählt dir, dass das hier inzwischen jeder so macht, seit {H} damit angefangen hat. [fadenweg gnade+2]
# faden.dank2 wo=d
Sechs Bewaffnete versperren dir den Weg, und du bist viel zu müde, um davonzulaufen, als jemand mit einem Korb voller Eier pfeifend um die Kurve kommt. Es ist {H}. „Ach, hier steckst du!“, ruft {H.er} dir viel zu laut entgegen. „Der ganze Trupp wartet schon auf dich, alle vierzig!“
> Du spielst mit.
: „Vierzig?“, fragst du streng. „Ich hatte fünfzig bestellt“, und da sehen sich die sechs an und erinnern sich plötzlich an einen dringenden Termin. [list+1 fadenweg H+1]
> Du stehst mit offenem Mund da.
: „Etwas schüchtern“, erklärt {H} den Bewaffneten, und auch das wirkt, und hinter der nächsten Kurve lacht ihr so sehr, dass die Eier kaputtgehen. [fadenweg H+1 alle+1]
# faden.schuld1 wo=o
Auf deinem Tisch liegt ein Zettel, auf dem nur ein einziges Wort steht, nämlich „Fällig“. Du hattest gehofft, dass man es vergessen würde, aber so etwas wird nie vergessen, und auf dem Stuhl gegenüber wartet bereits eine kleine, höfliche Gestalt mit einem Rechenbrett auf den Knien.
> <s6> Du bezahlst, was du schuldig bist.
: Für deine sechs Silberstücke schiebt sie sechs Kugeln nach rechts, und dann lächelt sie und schenkt dir zum Abschied eine seltsame alte Münze. [s-6 fadenweg i+muenze]
> Du fragst, ob du auch auf andere Weise bezahlen kannst.
: Sie bietet dir an, entweder ein Jahr Glück abzugeben oder einen Tag für sie zu arbeiten, und du arbeitest lieber, auch wenn es ein außerordentlich langer Tag wird. [fadenweg uhr+1 gnade+1]
> Du verschwindest durch das Fenster.
: Draußen auf der Gasse liegt schon der nächste Zettel, und auf dem steht „zuzüglich Zinsen“, und als du in deinen Beutel siehst, fehlen darin tatsächlich zwei Silberstücke. [list+1 s-2 mut+1]
# faden.schuld2 wo=d
Seit du damals etwas mitgenommen oder etwas versprochen hast, du weißt es selbst kaum noch, geht jemand neben dir her, den außer dir niemand sieht. Heute bleibt diese Gestalt zum ersten Mal vor dir stehen, so durchsichtig, dass du hinter ihr den Weg erkennen kannst, und hält die Hand auf.
> Du gibst ihr, was dir am schwersten fällt, nämlich die Wahrheit.
: Du erzählst bis zum Ende, was du getan hast. Als du fertig bist, hat die Gestalt auf einmal ein Gesicht und nickt dir zu, und danach ist da nur noch der Weg. [fadenweg gnade+2 alle+1]
> <s4> Du gibst ihr Silber.
: Sie lässt die Münzen eine nach der anderen fallen, aber sie tritt doch zur Seite, jedenfalls für heute. [s-4 fadenweg]
> Du gehst einfach durch sie hindurch.
: Es fühlt sich an, als gingest du durch einen ganzen Winter, und auf der anderen Seite sind zwar deine Fingernägel blau, aber die Gestalt ist fort. [fadenweg mut+1 v+1]
# faden.rache1 wo=o
Du wachst auf, weil es nach Rauch riecht, und als du hinauswillst, merkst du, dass jemand die Tür von außen verriegelt hat. Unten auf der Gasse steht {H} und sieht zu deinem Fenster herauf, und in {H.sein}em Gesicht liegt kein Triumph, sondern nur die Müdigkeit von jemandem, der sehr lange etwas mit sich herumgetragen hat.
> Du springst durch das Fenster und stellst {H} zur Rede.
: Ihr steht euch gegenüber, beide mit Ruß im Gesicht. „Ich dachte, danach würde es mir besser gehen“, sagt {H}, und als du fragst, ob es denn so ist, schüttelt {H.er} den Kopf. [fadenweg H+1 mut+1 v+1]
> <wasser> Du lässt {W} das Feuer löschen.
: {H} sieht dem Dampf nach, bis nichts mehr davon übrig ist. „Dann eben nicht“, sagt {H.er} schließlich und geht davon, und zwar viel langsamer, als man flieht. [fadenweg b+1]
> Du bittest {H} aus dem brennenden Fenster heraus um Verzeihung.
: {H} steht sehr lange da, bevor {H.er} heraufkommt und den Riegel zurückschiebt, und keiner von euch beiden sagt dabei ein Wort. [fadenweg H+2 gnade+1]
~H {H.ihn} um Verzeihung gebeten hast, als es brannte
# faden.rache2 wo=d
Der Mann, der dir mit einem Steckbrief in der Hand entgegenkommt, ist ausgesprochen höflich. „Es geht um ein privates Kopfgeld“, erklärt er, „von jemandem, der sich an dich erinnert“, und weil {P} neben ihm schon knurrt, fügt er hinzu, dass er so etwas vor dem Mittagessen eigentlich gar nicht gern macht.
> Du nimmst den Kampf an.
: „Schade“, sagt er und faltet den Steckbrief ordentlich zusammen, bevor er {P} ein Zeichen gibt. [k:P fadenweg mut+1]
> Du lädst ihn zum Mittagessen ein.
: Beim Nachtisch möchte er wissen, was du eigentlich angestellt hast, und als du es ihm erzählst, findet er das Kopfgeld so unverschämt niedrig, dass er empört das Blatt zerreißt. [fadenweg gnade+1 list+1]
> <s5> Du bietest ihm mehr, als das Kopfgeld wert ist.
: Er zählt nach und bedankt sich, und dann empfiehlt er dir noch ein gutes Gasthaus und streicht deinen Namen sorgfältig von seiner Liste. [s-5 fadenweg]
# faden.geheim1 wo=o
Ein Mädchen zieht dich am Ärmel. „Ich weiß, was du gemacht hast“, sagt es, und dir wird kalt, obwohl du gar nicht weißt, was genau es damit meint. Es sieht sich nach beiden Seiten um, bevor es weiterspricht. „Ich verrate es niemandem, aber ich möchte gern wissen, ob es dir leidtut.“
> „Ja“, sagst du.
: „Gut“, sagt sie, „dann ist es ja nur noch halb so schlimm“, und dann hüpft sie davon und lässt dich mit der anderen Hälfte stehen. [fadenweg gnade+1]
> „Nein“, sagst du.
: Sie denkt darüber nach und erklärt dir, dass das nach Ansicht ihrer Oma schon noch kommen wird, und schenkt dir für diesen Fall eine Handvoll Beeren. [fadenweg mut+1 i+beeren]
> „Wer hat dir das erzählt?“, fragst du.
: „Na, das, was in deinem Schatten sitzt“, sagt sie verwundert, als müsstest gerade du das doch am besten wissen. [spur+1 list+1]
# faden.geheim2 wo=d
In dieser Nacht träumst du von etwas, das du einmal gesehen und danach niemandem erzählt hast. Als du aufwachst, sitzt {W} aufrecht vor dir, und an seinem Blick erkennst du, dass du im Schlaf gesprochen haben musst, und zwar über alles und mit allen Namen.
> Du erzählst {W} auch noch den Rest.
: Du brauchst dafür bis zum Morgen, und {W} lässt dabei die ganze Zeit eine Pfote auf deinem Fuß liegen, und danach träumst du nie wieder davon. [fadenweg b+2 gnade+1]
~W kennt dein größtes Geheimnis
> „Das bleibt unter uns“, sagst du.
: {W} neigt den Kopf, und auch wenn es noch nie jemandem etwas weitererzählt hat, bist du froh, dass du es gesagt hast. [fadenweg b+1]
> Du tust so, als wäre nichts gewesen.
: {W} lässt dir das zwar durchgehen, aber es merkt sich, dass du es versucht hast. [list+1]
`);
})(typeof self !== 'undefined' ? self : globalThis);
