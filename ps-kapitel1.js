// Pokestory: Kapitelszenen, Teil 1 (Format siehe parse() in pokestory.js)
(function (root) {
  'use strict';
  (root.PS_ROH = root.PS_ROH || []).push(String.raw`
// ===== DIEBSTAHL =====
# dieb.1a a=1 wo=o
@ziel Finde {D} und den, der es sich geholt hat.
{A.titel} hat dich noch vor dem Frühstück holen lassen und führt dich nun drei Treppen hinunter, ohne ein Wort zu sagen. Erst vor der letzten Tür bleibt {A.er} stehen, damit du siehst, was {A.er} nicht begreift: Beide Schlösser sind unversehrt, und trotzdem ist der schwarze Sockel dahinter leer, auf dem {D} seit hundert Jahren gelegen hat.

„Außer mir kommt hier niemand hinein“, sagt {A} leise, „und genau deshalb weiß ich, was die Leute morgen von mir denken werden, wenn du mir nicht hilfst.“
> Du glaubst {A.ihm} und nimmst den Auftrag an, ohne weiter nachzufragen.
: {A} atmet aus, als hätte {A.er} seit gestern die Luft angehalten, und bittet dich nur, dich zu beeilen, denn bis zum Markttag lässt sich der Diebstahl verschweigen, länger aber nicht. [A+1 uhr+1]
~A geholfen hast, ohne Fragen zu stellen
> Du fragst, wer außer {A.ihm} noch an einen Schlüssel gekommen sein könnte.
: „{V}“, antwortet {A.er} ein wenig zu schnell und fügt dann verlegen hinzu, {V.er} habe {A.ihm} ein einziges Mal die Tür aufgehalten, was natürlich nichts bedeuten müsse. [spur+1]
> Du willst zuerst wissen, was dir die Suche einbringt.
: {A} zählt dir sechs Silberstücke in die Hand, eins nach dem anderen, und mit jedem davon wird {A.sein} Blick ein wenig kühler. [s+6 A-1]
# dieb.1b a=1 wo=o
@ziel Finde heraus, wie {D} aus einem Raum voller Menschen verschwinden konnte.
Du bist mitten in ein Fest geraten, das gerade zu Ende geht, obwohl niemand gehen will. Auf dem Podest, um das sich zweihundert Gäste drängen, liegt nur noch ein rotes Kissen, und {A.titel} steht mit ausgebreiteten Armen davor, als ließe sich {D} auf diese Weise noch festhalten.

„Schließt die Türen!“, ruft {A}, und dann fällt {A.sein} Blick auf dich. „Du bist fremd hier. Du hast keine Freunde, die du schützen müsstest, also sag mir, was du gesehen hast.“
> Du suchst den Saal ab, bevor sich jemand hinausstehlen kann.
: Während du durch die Reihen gehst, versteckt {V.titel} eine zitternde Hand hinter dem Rücken, und kurz darauf findest du in einer Mauerritze {B.fund}. [spur+1 V-1]
> Du lässt die Türen wieder öffnen und beobachtest, wer es eilig hat.
: Fast alle schlendern hinaus und reden schon wieder über das Essen, nur {V.titel} geht so betont langsam, dass es dir auffallen muss. [list+1 f:v]
> Du weigerst dich laut, hier irgendjemanden zu verdächtigen, bevor du mehr weißt.
: Ein Raunen geht durch den Saal, und während {A} die Lippen zusammenpresst, nicken dir zwei alte Frauen zu, als hätten sie schon lange auf so einen Satz gewartet. [gnade+1 A-1]
# dieb.2a a=2 wo=o
Man lässt dich allein an die Stelle, an der {D} verschwunden ist, und je länger du dich umsiehst, desto weniger passt zusammen. Das Schloss hat keinen Kratzer, und auf der Schwelle liegt der Staub noch so, wie er immer lag, aber hoch oben, dicht unter der Decke, entdeckst du {B.fund}.

Kein Mensch reicht ohne Hilfe dort hinauf, und genau das bringt dich auf den Gedanken, dass hier auch kein Mensch gewesen ist.
> Du kletterst hinauf und siehst dir die Stelle aus der Nähe an.
: Hinter der Mauerkante öffnet sich ein Schacht nach draußen, kaum breiter als dein Arm, und an den Schleifspuren erkennst du, dass etwas Kleines genau wusste, wohin es wollte. [spur+1]
>? <kraft> Du bittest {W}, die Wand Stein für Stein abzuklopfen.
: Hinter dem dritten Stein klingt es hohl, und als ihr ihn herauszieht, liegt dahinter ein Gang, in dem sich die frischen Spuren zweier verschiedener Schuhe abzeichnen. [spur+2 b+1]
: Leider kommt dabei die halbe Wand herunter, und bis der Staub sich gelegt hat, steht {A} in der Tür und sucht vergeblich nach freundlichen Worten. [A-1 uhr+1]
> Du lässt alles, wie es ist, und erzählst niemandem von deiner Entdeckung.
: Wer immer zurückkommt, soll glauben, dass keiner etwas bemerkt hat, denn so hast du später vielleicht einen Vorteil, den du jetzt noch nicht brauchst. [list+1 f:still]
# dieb.2b a=2 wo=o
Der Name {V} ist inzwischen so oft gefallen, dass du dir selbst ein Bild machen willst. {V.titel} öffnet erst beim dritten Klopfen, und hinter {V.ihm} siehst du ein halb gepacktes Bündel und zwei Paar Schuhe, von denen das kleinere einem Kind gehören muss, das nirgends zu sehen ist.

„Ich weiß, was {A} über mich erzählt“, sagt {V}, bevor du überhaupt gefragt hast, und stellt sich dabei so in den Weg, dass du das Bündel nicht mehr sehen kannst.
> Du fragst, wem die kleinen Schuhe gehören.
: {V} wird blass und erklärt, sie gehörten der Nichte, die gerade verreist sei, doch mitten in diesem Wort bricht {V.ihm} die Stimme, und danach weiß keiner von euch, wie es weitergehen soll. [spur+1 f:kind]
> Du setzt dich hin und wartest, bis {V.er} von selbst zu reden beginnt.
: Es dauert, bis die Kerze halb heruntergebrannt ist, aber dann bittet {V} dich, zuerst zu {V.ihm} zu kommen, falls du etwas findest, und es klingt nicht wie ein Geständnis, sondern wie eine Hoffnung. [V+1 gnade+1]
~V zugehört hast, als alle anderen schon Bescheid wussten
> <list> Du verwickelst {V} in ein Gespräch, während {W} heimlich das Bündel durchsucht.
: Noch bevor {V} den zweiten Satz beendet hat, ist {W} zurück und lässt dir einen Zettel in die Hand fallen, auf dem nichts steht als eine Uhrzeit und der Name einer Brücke. [spur+2 list+1]
# dieb.2c a=2 wo=o
Gestohlene Dinge müssen irgendwann verkauft werden, und so landest du hinter den Fischständen, wo es einen Markt gibt, der nur bei Regen öffnet. {G.titel} sitzt dort auf einer Kiste und schält einen Apfel in einem einzigen langen Streifen, während {G.mon} neben {G.ihm} jede Bewegung deiner Hände verfolgt.

„{D} lässt sich kaum verkaufen, dafür kennt {D.es} hier jeder zu gut“, sagt {G}, als du fragst. „Man müsste also jemanden finden, der {D.es} unbedingt zurückhaben will“, und dabei lächelt {G.er} dich an, als wärst du genau dieser Jemand.
> <s5> Du legst fünf Silberstücke auf die Kiste und bittest um eine ehrliche Auskunft.
: Das Silber verschwindet so schnell, dass du es kaum siehst, und dafür verrät dir {G}, dass der Dieb nie Geld wollte, sondern von Anfang an nur einen Tausch. [s-5 spur+2]
> Du gibst dich als Käufer aus, dem der Preis egal ist.
: {G} mustert deine Stiefel und meint, echte Käufer hätten sauberere Sohlen, aber die Idee gefällt {G.ihm} so gut, dass {G.er} dir trotzdem mehr erzählt, als {G.er} müsste. [list+1 G+1 spur+1]
> Du machst {G.ihm} klar, dass du {G.ihn} von jetzt an im Auge behältst.
: Der Apfelstreifen reißt, und zum ersten Mal hört {G} auf zu lächeln. „Dann sieh gut hin“, sagt {G.er} so leise, dass nur du es hören kannst. [G-1 mut+1]
~G {G.ihm} auf {G.sein}em eigenen Markt gedroht hast
# dieb.2d a=2 wo=o img=B
Weil du nicht mehr weißt, wem du glauben sollst, verlässt du dich auf deine eigenen Augen und versteckst dich nachts in einem Torbogen gegenüber der Kammer. Kurz nach Mitternacht bewegt sich tatsächlich etwas auf dem Dach, und als der Mond herauskommt, erkennst du {B}, von dem man sich erzählt, es {B.tut}.

Im Maul trägt es einen Fetzen Stoff, der einmal um {D} gewickelt gewesen sein muss. Es hat dich längst bemerkt, aber anstatt zu fliehen, sieht es dich an, als wollte es erst wissen, was du für jemand bist.
> Du folgst ihm so leise wie möglich über die Dächer.
: Der Weg führt über vier Häuser und einen Kanal bis zu einem erleuchteten Fenster, in dem es verschwindet, und du merkst dir das Haus, damit du es bei Tag wiederfindest. [spur+2]
> Du trittst aus dem Schatten und legst ihm etwas zu fressen hin.
: Es kommt so nah heran, dass du unter dem Fell eine alte Narbe siehst, wie sie eine Leine hinterlässt, und du verstehst, dass es wohl nicht freiwillig für jemanden stiehlt. [gnade+1 f:b]
> Du schickst {W} los, um es zu stellen, bevor es verschwindet.
: {W} ist mit einem Satz auf dem Dach, doch {B} dreht sich nur langsam um, und du begreifst zu spät, dass es genau darauf gewartet hat. [k:B]
# dieb.3a a=3 if=w1 wo=o
@ziel Entscheide, wem du hilfst, bevor der Tausch stattfindet.
Am Ende musst du {V} gar nicht mehr suchen, denn {V.er} sitzt auf den Stufen vor {V.sein}em Haus und hat offenbar auf dich gewartet. „Ich war es“, sagt {V.er}, ehe du ein Wort herausbringst. „{B} hat {D} für mich geholt, und ich würde es jederzeit wieder tun.“

Dann zieht {V.er} eine Haarsträhne mit einem blauen Band aus der Tasche, und während du sie ansiehst, erfährst du den Rest: {G} hält das Kind gefangen, und morgen früh soll es an der alten Brücke gegen {D} getauscht werden.
> Du versprichst {V}, morgen mit zur Brücke zu kommen.
: {V} greift nach deiner Hand und hält sie viel zu fest, und du merkst, dass {V.er} bis eben nicht geglaubt hat, dass irgendjemand Ja sagen würde. [V+2 f:mit]
~V mitgegangen bist, als niemand sonst gekommen wäre
> Du gehst zu {A} und erzählst alles, was du gerade erfahren hast.
: {A} hört dir zu, ohne ein einziges Mal zu blinzeln, und beschließt dann, dass ihr morgen ebenfalls an der Brücke stehen werdet, allerdings mit zwanzig Bewaffneten. [A+1 V-2 f:verraten]
~V verraten hast, um wen es wirklich ging
> Du fragst, warum {V.er} niemanden um Hilfe gebeten hat.
: „Das habe ich doch“, sagt {V} müde. „Aber {A} hat mir erklärt, {D} sei für {O} mehr wert als ein einzelnes Kind.“ [spur+1 A-1 f:mit]
# dieb.3b a=3 if=w2 wo=o
@ziel Finde heraus, was {A} wirklich verschweigt.
Irgendetwas an der Kammer hat dir von Anfang an nicht gefallen, deshalb bringst du einen alten Steinmetz mit, der den Sockel nur kurz betasten muss. „Hier hat seit Jahren nichts mehr gestanden“, sagt er, „und der Abdruck im Staub ist gemalt, mit Ruß und Kleister, wenn auch sehr ordentlich.“

Hinter euch fällt ein Schlüsselbund zu Boden, und als ihr euch umdreht, steht {A} in der Tür und macht keine Anstalten, ihn wieder aufzuheben.
> Du schweigst und lässt {A} selbst erklären, was das zu bedeuten hat.
: Vor sechs Jahren, erzählt {A} nach einer Weile, sei die Ernte ausgefallen, und da habe {A.er} {D} verkauft, damit alle zu essen hatten. Gefragt, woher das Brot kam, hat damals niemand. [spur+1 gnade+1]
> Du sagst {A.ihm} auf den Kopf zu, dass es nie einen Diebstahl gegeben hat.
: {A} streitet es nicht einmal ab, sondern sagt nur, dass sie draußen nun einen Schuldigen suchen und dass {A.er} ihnen aus lauter Angst den Namen {V} genannt hat. [A-1 mut+1]
~A die Wahrheit ausgesprochen hast, vor der {A.er} sechs Jahre davongelaufen ist
> Du schickst den Steinmetz weg, um mit {A} unter vier Augen zu verhandeln.
: „Zwanzig Silberstücke“, bietet {A} an, sobald ihr allein seid, „und du hast nichts als einen leeren Sockel gesehen.“ Die ersten zehn liegen da schon vor dir auf dem Stein. [s+10 list+1 f:geld]
# dieb.4a a=4 if=w1 wo=d img=G
Als der Morgen kommt, geht ihr gemeinsam zur alten Brücke, die längst kein Geländer mehr hat. In der Mitte wartet {G}, eine Hand auf der Schulter des Mädchens, während {G.mon} am Rand auf und ab geht und euch nicht aus den Augen lässt.

„Leg {D} auf den Boden und geh dann langsam zurück“, ruft {G} über das Rauschen hinweg, und obwohl {G.er} dabei freundlich klingt, siehst du, dass die andere Hand unter dem Mantel verborgen bleibt.
> Du tust, was {G.er} verlangt, und legst {D} vor dir ab.
: {G} lässt das Mädchen los, greift aber im selben Augenblick nach dem Messer, und dir wird klar, dass es hier nie um einen Tausch gegangen ist. [k:G! f:tausch]
> Du gibst {W} das Zeichen zum Angriff, solange {G} noch redet.
: {W} ist schneller als dein eigener Gedanke, und das Mädchen duckt sich so rechtzeitig weg, als hätte es die ganze Nacht auf diesen Moment gewartet. [k:G! mut+1]
> <wasser> Du lässt {W} unbemerkt ins Wasser gleiten, damit es von unten kommt.
: Der Fluss hebt sich wie ein Rücken unter der Brücke, sodass {G} stolpert und das Mädchen zu euch herüberrennt, und nun steht {G} allein da und ist sehr wütend. [k:G! f:kindfrei b+1]
> Du behauptest, dass die Brücke längst umstellt ist.
: {G} lacht darüber, sieht sich aber trotzdem um, und dieser eine Blick genügt dem Mädchen, um {G.ihm} in die Hand zu beißen und davonzulaufen. [k:G! f:kindfrei list+1]
# dieb.4b a=4 if=w2 wo=o
Du kommst gerade noch rechtzeitig, denn auf dem Platz haben sie {V} schon auf einen Karren gestellt, und jemand hat ein Seil über den Balken geworfen. Hundert Menschen, die gestern noch zusammen getanzt haben, rufen jetzt alle dasselbe Wort.

Am Rand steht {A} und müsste nur einen einzigen Satz sagen, um das alles zu beenden. Du siehst, wie {A.er} den Mund öffnet und ihn dann wieder schließt.
> Du steigst auf den Karren und rufst ihnen die Wahrheit zu.
: Erst beim dritten Mal wird es still genug, dass sie dich verstehen, aber dann fliegt der erste Stein, und {G} schickt {G.mon} nach vorn, um dich herunterzuholen. [k:G! mut+1 f:gerufen]
> Du lässt {W} das Seil durchtrennen, bevor es sich spannt.
: Das Seil fällt, und {V} landet auf den Füßen, doch {G}, der bis eben lauteste Mensch auf dem Platz, will sich das Schauspiel nicht nehmen lassen und pfeift {G.mon} herbei. [k:G! f:frei]
> <geist> Du bittest {W}, die aufgebrachte Menge zu beruhigen.
: Aus den Rufen wird ein Murmeln und aus dem Murmeln ein Gähnen, bis fast alle verlegen auf ihre Füße sehen. Nur {G} bleibt hellwach und lässt {G.mon} von der Leine. [k:G b+1 f:frei]
> Du wartest ab, ob {A} nicht doch noch etwas sagt.
: {A} sieht dich an und dann zu Boden, und während du noch hoffst, spannt sich hinter dir schon das Seil. Du erreichst {V} im allerletzten Augenblick, mitten zwischen den Schlägern von {G}. [bad k:G! f:frei]
# dieb.5a a=5 if=w1 wo=o
Einen Tag später liegt {D} wieder auf dem Tisch, und dennoch wirkt niemand im Raum erleichtert. {V} sitzt mit dem Mädchen in der Ecke, draußen warten die Leute, und {A} hat die Hände neben {D} gelegt, als traute {A.er} sich nicht, {D.es} zu berühren.

„Jemand muss es gestohlen haben, und das Gesetz kennt dafür nur eine Strafe“, sagt {A}. „Du warst dabei, also werde ich aufschreiben, was du mir jetzt sagst.“
> „{V} war es“, sagst du, „und du weißt genau, warum.“
: {V} nickt, als hätte {V.er} nichts anderes erwartet, und während {A} unterschreibt, ohne hinzusehen, hält das Mädchen {V.sein}e Hand mit beiden Händen fest. [f:h A+1 V-3 F:rache:V]
~V die Wahrheit gesagt hast, als eine Lüge gereicht hätte
> „{G} war es“, sagst du, „und zwar ganz allein.“
: {A} sieht dich lange an und weiß natürlich, dass es nicht stimmt, aber dann schreibt {A.er} es genau so auf, und in der Ecke fängt {V} lautlos an zu weinen. [f:g V+2 list+1 F:dank:V]
~V für {V.ihn} gelogen hast
> „Schuld bist du“, sagst du, „weil dir {D} wichtiger war als ein Kind.“
: Vor der Tür wird es still, denn dort haben sie jedes Wort gehört, und nach einer Weile nimmt {A} das Amtszeichen von der Brust und legt es neben {D} auf den Tisch. [f:g A-3 mut+1 F:rache:A]
~A {A.ihn} vor der ganzen Stadt beschuldigt hast
# dieb.5b a=5 if=w2 wo=o
Am Abend versammeln sich die Leute von {O} um dich, und im Licht der heruntergebrannten Fackeln sehen sie nicht mehr wütend aus, sondern nur noch müde. „Dann sag du uns, wo {D} geblieben ist“, bittet eine Frau, und alle anderen verstummen.

{A} hat die Augen geschlossen. Wenn du die Wahrheit sagst, verlieren sie den Stolz, von dem dieser Ort seit Jahren lebt, und {A} verliert womöglich noch mehr.
> Du erzählst ihnen alles, auch von dem Hungerjahr.
: Du lässt dir Zeit, damit sie es verstehen können, und als du fertig bist, tritt die Frau vor und legt {A} ein halbes Brot vor die Füße. [f:g gnade+1 A+2 F:dank:A]
~A so davon erzählt hast, dass sie es verstehen konnten
> Du behauptest, {D} sei bei der Flucht für immer in die Schlucht gefallen.
: Sie glauben dir, weil sie es glauben wollen, und in einem Jahr werden sie Lieder darüber singen. {A} aber sieht dich seitdem an, wie man einen Menschen ansieht, dem man etwas schuldet. [f:g list+1 F:schuld:A]
> Du trittst zur Seite und überlässt {A} den Leuten.
: Der Kreis schließt sich hinter dir, und du hörst noch einmal {A.sein}e Stimme, bevor sie in all den anderen untergeht. [f:h tot:A gnade-1 s+4]
# dieb.6a a=6 if=f:g wo=o
Als du ein paar Tage später deine Sachen packst, ist {O} beinahe wieder ein gewöhnlicher Ort, an dem gefegt und über Fischpreise gestritten wird. Nur auf der Mauer am Tor sitzt noch {B} und sieht dir so aufmerksam zu, als müsste es sich erst ein Urteil über dich bilden.

Bevor du hindurchgehen kannst, zupft jemand an deinem Ärmel und drückt dir etwas Kleines, Eingewickeltes in die Hand. „Das ist für dich“, sagt die Stimme, „weil du dir Mühe gegeben hast.“
> Du wickelst es aus und siehst nach, was es ist.
: Es ist ein sorgfältig geölter Dietrich aus Bein, und die Stimme erklärt dir, er sei für den Fall gedacht, dass du eines Tages vor einer Tür stehst, die lügt. [i+dietrich]
> <platz> Du machst {B} auf der Mauer Platz und setzt dich neben es.
: Es überlegt so lange, dass du schon wieder aufstehen willst, doch dann springt es hinunter und geht mit dir durch das Tor, immer einen Schritt voraus. [B+ gnade+1]
> Du bedankst dich knapp und gehst, bevor aus dem Dank eine Verpflichtung wird.
: Hinter dir schlägt die Glocke, und zum ersten Mal, seit du hier bist, klingt sie nicht wie eine Warnung, sondern einfach nur nach Mittag. [wf:dieb_gut mut+1]
# dieb.6b a=6 if=!f:g wo=o
Man grüßt dich noch, wenn du durch {O} gehst, aber man tut es so, wie man einen Hund grüßt, der schon einmal gebissen hat. Vor einem Haus stehen seit Tagen zwei Paar Schuhe, die niemand hereinholt, und jeder, der daran vorbeikommt, sieht schnell in eine andere Richtung.

Auf der letzten Stufe vor dem Tor hat jemand eine Blume abgelegt, und du würdest gern glauben, dass sie nicht für einen Abschied gedacht ist.
> Du gehst zurück und stellst die Schuhe ins Haus.
: Drinnen ist der Tisch noch gedeckt, als käme gleich jemand heim, und so stellst du die Schuhe an den kalten Ofen und ziehst die Tür leise hinter dir zu. [gnade+1]
> Du holst dir deinen Lohn ab, weil er dir schließlich zusteht.
: Der Schreiber zählt die acht Silberstücke so laut vor, dass man es auf der ganzen Straße hört, und du steckst sie ein, ohne ihm in die Augen zu sehen. [s+8 F:geheim]
> Du bleibst am Tor stehen und siehst dir den Ort noch einmal genau an.
: Du willst dir merken, wie Gerechtigkeit aussieht, wenn sie fertig ist, und findest zu deinem Unbehagen, dass sie aussieht wie jeder andere Morgen. [i+ring list+1]

// ===== VERSCHWUNDENE =====
# versch.1a a=1 wo=o
@ziel Finde heraus, wohin die Leute von {O} nachts gehen.
Schon am Stadttor erzählt man dir von den neun Betten, die alle noch warm waren, als man sie leer fand. Keine Tür war aufgebrochen, aber in jeder der neun Kammern stand das Fenster offen, und auf jedem Fensterbrett fand man {B.fund}.

„Meine Schwester war die Letzte“, sagt {A.titel}, als ihr in ihrer Kammer steht. „Sie hat im Schlaf gelächelt, und weil es so friedlich aussah, bin ich einfach wieder ins Bett gegangen.“
> Du bietest an, heute Nacht hier in der Kammer zu wachen.
: {A} bringt dir eine Decke und einen Stuhl und bleibt dann noch in der Tür stehen, bis es ganz dunkel ist, als wollte {A.er} diesmal nichts verpassen. [A+1 f:wache]
~A in ihrer Kammer gewacht hast
> Du fragst, was die neun Verschwundenen gemeinsam hatten.
: {A} will schon den Kopf schütteln, zählt sie dann aber noch einmal an den Fingern ab und sagt langsam, wie jemand, der sich dafür schämt: „Sie waren alle unglücklich.“ [spur+1]
> Du verlangst, dass bis heute Abend alle Fenster der Stadt vernagelt werden.
: Bis in die Dämmerung hinein schlagen überall die Hämmer, und du wirst das Gefühl nicht los, dass es klingt, als zimmerte sich die Stadt ihren eigenen Sarg. [uhr+1 mut+1]
# versch.1b a=1 wo=o
@ziel Bring jemanden zurück, der gegangen ist.
Mitten auf der Hauptstraße steht ein Kind mit einem Paar Schlittschuhe in den Händen und fragt jeden, der vorbeikommt, ob er seinen Vater gesehen habe. Die Leute gehen schneller, sobald sie es hören, und erst als du stehen bleibst, zieht dich {A.titel} am Arm zur Seite.

„Das ist schon das elfte Kind, das so fragt“, sagt {A.er}. „Jede Nacht verschwindet jemand, und wir haben angefangen, so zu tun, als hätte es diese Leute nie gegeben, weil das leichter ist.“
> Du kniest dich hin und versprichst dem Kind, dass du seinen Vater findest.
: Es nickt sehr ernst und gibt dir einen der beiden Schlittschuhe, denn den anderen sollst du erst bekommen, wenn der Vater wieder zu Hause ist. [gnade+1 f:kind]
> Du fragst {A}, wer mit dem Schweigen angefangen hat.
: „{V}“, sagt {A} nach kurzem Zögern. „{V.Er} hat das Haus des Ersten noch am selben Tag ausgeräumt, und danach hat sich niemand mehr getraut, seinen Namen zu sagen.“ [spur+1 V-1]
> Du lässt dir zeigen, wohin die Spuren der Verschwundenen führen.
: Elf verschiedene barfüßige Abdrücke laufen in dieselbe Richtung bis zum Waldrand, und dort hören sie so plötzlich auf, als hätte jemand die Leute einfach hochgehoben. [spur+1 uhr+1]
# versch.2a a=2 wo=o
In der nächsten Nacht hältst du dich wach, und gegen drei Uhr siehst du endlich, was hier geschieht. Eine Tür öffnet sich, und eine Frau tritt im Nachthemd auf die Straße, die Augen weit offen und leer, während hinter ihr schon die nächste Tür aufgeht. Sie gehen im Gleichschritt und bewegen die Lippen zu einem Lied, das du nicht hören kannst.

{W} aber hört es offenbar genau, denn es macht einen Schritt in dieselbe Richtung und dann noch einen.
> Du hältst {W} mit beiden Armen fest, bis das Lied vorbei ist.
: Es dauert lange, bis das Zittern nachlässt, und als {W} dich endlich wieder erkennt, ist die Frau längst hinter der letzten Laterne verschwunden. [b+1 uhr+1]
> Du stopfst dir Wachs in die Ohren und folgst der Frau.
: Sie führt dich bis zu einer Lichtung, auf der das Gras so flach liegt, als hätten dort viele Menschen getanzt, und zwischen zwei Schritten ist sie plötzlich fort. [spur+2]
> Du packst die Frau an den Schultern und weckst sie auf.
: Sie schreit, als sie zu sich kommt, und am meisten erschreckt dich dabei, dass sie nicht verängstigt klingt, sondern enttäuscht. [spur+1 gnade-1 f:geweckt]
# versch.2b a=2 wo=o
{V} hat den Schlüssel zum Haus des ersten Verschwundenen und versichert dir auf dem ganzen Weg dorthin, dass nichts fehlt. Du siehst dich trotzdem um, und tatsächlich findest du unter dem Bett ein Buch, in dem auf jeder Seite dasselbe Haus gezeichnet ist, mit neun Fenstern, hinter denen Licht brennt.

Auf der letzten Seite sind es zehn Fenster, und als du aufsiehst, bemerkst du, dass jemand den Spiegel über der Waschschüssel mit einem Tuch verhängt hat.
> Du steckst das Buch ein, um es später in Ruhe anzusehen.
: Es ist schwerer, als es aussieht, und {V} streckt schon die Hand danach aus, lässt sie dann aber wieder sinken, ohne etwas zu sagen. [i+buch spur+1]
> Du ziehst das Tuch vom Spiegel.
: Für einen Augenblick siehst du dich selbst und hinter dir das Haus mit den neun Fenstern, doch als du dich umdrehst, steht dort nur {V} und sieht dich besorgt an. [spur+1 f:spiegel]
> Du fragst {V}, wo dieses Haus steht.
: „Das Haus gibt es nicht“, sagt {V} sofort, und erst nach einer langen Pause fügt {V.er} hinzu: „Jedenfalls nicht mehr.“ [V-1 spur+1]
# versch.2c a=2 wo=d
Die Holzfäller wollen dir unbedingt etwas zeigen, das sie sich nicht erklären können, und so stehst du schließlich mitten im Wald vor einer Tür, zu der es kein Haus gibt. Sie ist frisch gestrichen und steht aufrecht zwischen zwei Buchen, und obwohl dahinter nur Bäume sind, fällt durch das Schlüsselloch ein warmes Licht auf den Schnee.

„Gestern stand sie noch ein ganzes Stück weiter vom Dorf entfernt“, sagt der Älteste und tritt vorsichtshalber hinter dich.
> Du beugst dich hinunter und siehst durch das Schlüsselloch.
: Du siehst eine Stube, in der gegessen und gelacht wird, und an dem langen Tisch ist jeder Stuhl besetzt bis auf einen, auf dessen Lehne jemand deinen Namen geschrieben hat. [spur+2 f:stuhl]
> Du klopfst an, wie du es bei jeder anderen Tür auch tun würdest.
: Dahinter wird es still, und dann sagt eine freundliche Stimme durch das Holz: „Du bist noch nicht an der Reihe, {N}.“ [spur+1 uhr+1]
> <licht> Du lässt {W} die Tür in Brand setzen.
: Die Farbe wirft Blasen, aber das Holz darunter bleibt unversehrt, und während ihr noch zuseht, schreit weit entfernt etwas auf, das kein Mensch ist. [spur+1 mut+1 f:zorn]
# versch.2d a=2 wo=o img=B
Seit du weißt, dass alles nachts geschieht, beobachtest du die Dächer, und heute sitzt dort tatsächlich jemand, als hätte er nie woanders gesessen. Es ist {B}, von dem die Leute hier sagen, es {B.tut}, und es singt so leise, dass du die Melodie mehr spürst als hörst.

Unter ihm öffnet sich ein Fenster und kurz darauf ein zweites. Trotzdem sieht es dabei nicht böse aus, sondern traurig, wie jemand, der eine Arbeit verrichtet, um die er nie gebeten hat.
> Du setzt dich an den Brunnen und hörst ihm zu, statt es zu verjagen.
: Allmählich verstehst du, wovon das Lied erzählt, nämlich von einem langen Schlaf, den jemand mit einer Schaufel beendet hat, und von einem Versprechen, das dabei zerbrochen ist. [spur+2 f:b gnade+1]
> Du schickst {W} auf das Dach, damit es das Singen beendet.
: Kaum ist {W} oben, bricht das Lied ab, und in allen Häusern beginnen die Leute gleichzeitig zu weinen, während {B} sich langsam zu euch umdreht. [k:B]
> <i:floete> Du nimmst die Knochenflöte und antwortest ihm.
: Beim dritten Ton verstummt {B} und legt den Kopf schief, und dann lässt es dir etwas vor die Füße fallen, einen alten Schlüssel, an dem noch feuchte Erde klebt. [spur+2 i+schluessel f:b]
# versch.3a a=3 if=w1 wo=d
@ziel Entscheide, ob jemand das Recht hat, einfach zu gehen.
Die Spuren, die am Waldrand abbrachen, setzen sich hinter dem Moor wieder fort, und dort findest du etwas, womit du nicht gerechnet hast: neun Hütten, aus denen Rauch aufsteigt, und eine Frau, die singend ihre Wäsche aufhängt. Als sie dich sieht, lässt sie das Laken fallen und fragt, ob {A} dich geschickt habe.

Nach und nach kommen auch die anderen heraus, und keiner von ihnen ist gefesselt oder verzaubert. „Bitte sag {A.ihm}, dass wir tot sind“, sagt die Frau. „Etwas Netteres kannst du für uns nicht tun.“
> Du fragst sie, wovor sie alle geflohen sind.
: Sie krempelt den Ärmel hoch und zeigt dir Narben, die Zahlen bilden, denn in {O} schuldet jeder {A} etwas, und ihre Kinder hatten schon Schulden, bevor sie sprechen konnten. [spur+2 A-1]
> Du erzählst ihnen von den Kindern, die zu Hause nach ihnen fragen.
: Einer der Männer muss sich setzen, weil ihm die Knie nachgeben, und gesteht, dass er sein Kind jede einzelne Nacht nachholen wollte und sich nie getraut hat. [f:kinder gnade+1]
> Du siehst dich um, wer hier beim Aufbauen geholfen hat.
: Aus der letzten Hütte tritt {V}, noch Sägespäne im Haar, und gibt zu, die Betten in {O} nur deshalb ausgeräumt zu haben, damit niemand nach den Leuten sucht. [V+1 spur+1]
# versch.3b a=3 if=w2 wo=d
@ziel Lass {B} wieder schlafen, bevor niemand mehr übrig ist.
Unter der alten Eiche findest du endlich, wonach du die ganze Zeit gesucht hast, nämlich ein frisch gegrabenes Loch und darin eine zerbrochene Steinplatte. {V} sitzt am Rand, die Schaufel über den Knien, und blickt nicht einmal auf, als du näher kommst.

„Es hieß, dort unten läge Silber“, sagt {V.er}, „aber ich habe nur in zwei Augen gesehen. Seitdem singt {B} jede Nacht, weil es jemanden sucht, der es wieder zudeckt.“
> Du fragst, warum es dafür die Leute aus ihren Betten holt.
: „Weil es friert“, flüstert {V}. „Es weiß nicht, was es ihnen antut, es legt sie einfach um sich herum, so wie wir uns eine Decke nehmen.“ [spur+1]
> Du nimmst {V.ihm} die Schaufel aus der Hand, bevor {V.er} sich etwas antut.
: {V} lässt sie los, Finger für Finger, und wiederholt dabei immer wieder, dass es neun Menschen waren und dass sie für nichts als ein paar Steine verschwunden sind. [V+2 gnade+1]
~V {V.ihm} die Schaufel aus der Hand genommen hast
> Du sagst {V.ihm}, dass {V.er} dir helfen wird, das wieder in Ordnung zu bringen.
: {V} braucht eine Weile, bis {V.er} auf den Beinen steht, aber dann sieht {V.er} dich an und will nur noch wissen, was zu tun ist. [f:helfer mut+1]
# versch.4a a=4 if=w1 wo=d img=G
Du hättest wissen müssen, dass {A} dir folgen würde. Zwischen den Bäumen tauchen Fackeln auf, und voran geht {G} mit {G.mon}, weil {G.er} für solche Dinge bezahlt wird, während {A} schon im Gehen von einer Liste abliest.

„Neun Schuldner mit vier Jahren Rückstand“, sagt {A}, „und ihr kommt jetzt alle mit nach Hause.“ Die Frau vom Waschplatz stellt sich vor die Kinder, obwohl sie nichts in der Hand hat als eine Wäscheklammer.
> Du stellst dich neben sie.
: Das genügt, damit einer nach dem anderen hinter dich tritt, und {G} seufzt wie jemand, der auf einen kurzen Arbeitstag gehofft hatte, und löst die Leine. [k:G! mut+1 f:h2]
> Du bietest {A} an, die Schulden für alle abzuarbeiten.
: {A} lacht dich aus, weil du dafür gar nicht lange genug leben würdest, und winkt {G} nach vorn, noch bevor du etwas erwidern kannst. [k:G! gnade+1]
> <spur3> Du nimmst {A.ihm} die Liste ab und rechnest vor, was daran gefälscht ist.
: Jede Schuld ist dreimal gezählt, und als du das laut vorliest, bleibt {G} stehen und bemerkt langsam, dass {A} {G.ihn} nach genau derselben Liste bezahlt hat. [f:frei G+2 list+1]
> Du schickst die Leute in den Wald und hältst allein den Weg.
: Du hörst sie noch lange durch das Unterholz rennen, und weil jetzt nur noch du im Weg stehst, lässt sich {G.mon} mit dem Angriff alle Zeit der Welt. [k:G!]
# versch.4b a=4 if=w2 wo=d img=B
Als du mit dem Seil in die Grube hinabsteigst, schlägt dir Wärme entgegen, denn dort unten liegen sie alle, dicht an dicht, und in ihrer Mitte schläft {B}. Es hebt den Kopf, sobald dein Fuß den Boden berührt, und alle Schlafenden heben mit geschlossenen Augen ebenfalls den Kopf.

Dann beginnt das Lied von Neuem, und es ist das schönste, das du je gehört hast, weil es davon handelt, wie müde du bist. Neben dir legt sich {W} schon langsam hin.
> Du beißt dir auf die Zunge und singst laut dagegen an.
: Dir fällt nur ein Trinklied ein, und du triffst kaum einen Ton, aber {W} reißt davon die Augen auf. {B} leider auch, und es wirkt über deinen Gesang nicht erfreut. [k:B! mut+1]
> <heil> Du lässt zu, dass {W} sich zu {B} legt und es wärmt.
: {W} schmiegt sich an die kalte Flanke, und {B} hält mitten im Lied inne, weil ihm zum ersten Mal seit Wochen jemand freiwillig nahe ist. [f:warm f:ruhe b+1]
> Du beginnst, die Schlafenden einen nach dem anderen aus der Grube zu ziehen.
: Drei hast du schon oben, als {B} begreift, dass du ihm gerade die Decken wegnimmst, und sich zwischen dich und die übrigen stellt. [k:B! f:drei]
> Du schließt nur ganz kurz die Augen, um dich zu sammeln.
: Als du sie wieder öffnest, ist viel mehr Zeit vergangen, als du wolltest, und du brauchst schrecklich lange, bis du {W} unter all den anderen gefunden hast. [bad gefahr]
# versch.5a a=5 if=w1 wo=o
Vor dem Tor von {O} haben sich inzwischen alle versammelt, die jemanden vermissen, und manche halten Blumen in den Händen, andere Stöcke. Ein alter Mann tritt vor und fragt, ob sie noch leben, und dabei sieht er dich an, als hinge alles an deinem nächsten Satz.

Du denkst an die neun Familien hinter dem Moor, die gerade ein zehntes Haus bauen. Versprochen hast du ihnen nichts, aber du erinnerst dich noch genau daran, wie sie dich zum Abschied angesehen haben.
> „Sie sind tot“, sagst du, „und ihr solltet aufhören, nach ihnen zu suchen.“
: Der alte Mann nickt sehr lange, und als du ihn nachts mit einem Bündel in Richtung Moor gehen siehst, weißt du, dass er dich genau richtig verstanden hat. [f:g list+1 F:geheim]
> „Sie leben“, sagst du, „aber solange hier jemand Listen führt, kommen sie nicht zurück.“
: Alle drehen sich zu {A.sein}em Haus um, und was dann folgt, ist kein Aufstand, sondern nur eine sehr lange und sehr stille Schlange vor {A.sein}er Tür. [f:g A-3 mut+1 F:rache:A]
~A ihnen gesagt hast, warum die Leute gegangen sind
> Du verrätst ihnen den Weg zu den Hütten.
: Noch vor dem Abend brechen sie auf, die einen, um jemanden zu umarmen, die anderen, um abzurechnen, und du bleibst lieber nicht, um zu sehen, wer schneller ist. [f:h s+6 A+2]
# versch.5b a=5 if=w2 wo=d
Oben am Rand der Grube sitzen die Geweckten in Decken gehüllt und zittern vor Kälte und Scham. {B} ist allein zurückgeblieben und singt nicht mehr, es sieht nur zu der Stelle hinauf, an der früher die Steinplatte lag.

„Es kann doch nichts dafür, dass ich es geweckt habe“, sagt {V} leise, aber {A} hat schon Öl und Fackeln holen lassen und wartet nur noch auf ein Wort von dir.
> Du bittest alle, mit anzufassen und die Steinplatte wieder aufzulegen.
: Es braucht zwölf Leute und {W}, bis der Stein sitzt, und als es so weit ist, klingt aus der Tiefe ein letzter Ton herauf, der sehr zufrieden klingt. [f:g gnade+1 alle+1 A+1]
> Du steigst hinunter und bleibst bei ihm, bis es von selbst einschläft.
: Die ganze Nacht erzählst du ihm Geschichten, und als es gegen Morgen ruhig atmet wie ein Kind, schaufelt {V} mit bloßen Händen die Erde darüber. [f:g V+1 F:dank:V b+1]
~V die ganze Nacht mit {V.ihm} an der Grube gesessen hast
> Du lässt {A} die Fackeln werfen.
: Es wehrt sich nicht, und das ist schwerer zu ertragen, als wenn es gekämpft hätte. In dieser Nacht schläft in {O} niemand, obwohl kein Lied mehr zu hören ist. [f:h gnade-2 A+1]
# versch.6a a=6 if=f:g wo=o
An deinem letzten Abend stellen sie in {O} die Stühle auf die Straße, nicht weil es etwas zu feiern gäbe, sondern weil gerade niemand allein in seinem Haus sitzen möchte. Zwischen den Stühlen übt ein Kind auf dem trockenen Pflaster Schlittschuhlaufen, obwohl es nur einen Schlittschuh hat.

Als du vorbeigehst, rückt jemand zur Seite und bietet dir einen freien Platz an, und du siehst unwillkürlich nach, ob ein Name auf der Lehne steht. Dort steht keiner.
> Du setzt dich zu ihnen und bleibst, solange sie dich lassen.
: Es wird spät, bis die letzte Laterne ausgeht, und während {W} auf deinen Füßen schläft, fällt dir auf, dass du seit Stunden an nichts Schlimmes mehr gedacht hast. [hh alle+1]
> Du gibst dem Kind den zweiten Schlittschuh zurück.
: „Dann kann ich es jetzt mit beiden“, stellt es fest, fällt sofort hin und lacht so laut, dass seine Eltern aus dem Haus kommen und mitlachen. [gnade+1 i+laterne]
> <f:b,platz> Du siehst zum Dach des Brunnenhauses hinauf.
: Dort oben sitzt {B}, diesmal ohne zu singen, und als du dich auf den Weg machst, begleitet es dich über die Dächer, bis es keine Dächer mehr gibt, und dann auf der Straße. [B+]
# versch.6b a=6 if=!f:g wo=o
{O} ist wieder vollzählig, das hat {A} eigens ausrechnen lassen. Trotzdem brennt jetzt in jedem Haus die ganze Nacht eine Kerze, und am Morgen zählen die Leute zuerst die Betten und dann die Kinder.

Auch du schläfst schlecht, und als du in deine Kammer zurückkommst, steht das Fenster offen, obwohl du sicher bist, dass du es geschlossen hattest.
> Du gehst hin, um es wieder zu schließen.
: Auf dem Sims findest du ein kleines Licht aus Papier, das noch warm ist, und du verstehst, dass jemand dir zeigen wollte, dass er weiß, wo du schläfst. [F:geheim i+maske]
> Du lehnst dich hinaus und wartest, ob sich jemand zeigt.
: Unten auf der Gasse steht niemand, aber für einen Moment riecht die Nacht nach frischer Wäsche und fremdem Rauch, und du schämst dich, ohne es jemandem sagen zu können. [gnade+1]
> Du beschließt, noch in dieser Nacht weiterzuziehen.
: Damit dich niemand hört, gehst du barfuß bis zum Tor, und erst draußen fällt dir auf, wie das für jemanden aussehen muss, der gerade aus dem Fenster sieht. [list+1 s+3]

// ===== FLUCH =====
# fluch.1a a=1 wo=o
@ziel Finde heraus, womit sich {O} den Fluch verdient hat.
{X.satz} So hat man es dir auf der Straße erzählt, und du hast es für Gerede gehalten, bis du es mit eigenen Augen gesehen hast. {X.folge}

{A.titel} empfängt dich hinter verschlossenen Läden und schiebt dir ein verkohltes Stück Pergament über den Tisch. „Es begann am Gründungstag, auf den Tag genau nach zweihundert Jahren“, sagt {A.er}, „und am selben Morgen lag das hier vor meiner Tür. Es ist in unserer eigenen Handschrift geschrieben.“
> Du hältst das Pergament gegen das Licht, um den Rest zu entziffern.
: Drei Wörter sind noch zu erkennen, nämlich „Wort“, „bricht“ und „{B}“, und als du sie vorliest, muss {A} sich setzen. [spur+1]
> Du fragst {A.ihn}, was {A.er} selbst für den Grund hält.
: „Ich glaube, dass wir es verdient haben“, antwortet {A}, „ich weiß nur nicht, wofür, und das macht es schlimmer, als wenn ich es wüsste.“ [A+1 gnade+1]
~A gefragt hast, was {A.er} glaubt, und nicht, was {A.er} bezahlt
> Du sagst, dass hinter Flüchen meistens Menschen stecken.
: „Dann finde ihn oder sie“, bittet {A}, und in {A.sein}er Stimme liegt etwas, das wie Hoffnung klingt und doch eher Verzweiflung ist. [mut+1 uhr+1]
# fluch.1b a=1 wo=o
@ziel Brich den Fluch, bevor {O} an ihm zerbricht.
Am Tor hängt ein Schild, das jedem den Zutritt verbietet, und darunter hat jemand mit Kreide ergänzt, dass es auch keinen Ausgang mehr gibt. {X.satz} Die Wache lässt dich trotzdem durch, und zwar mit einem Blick, als täte es ihr leid.

{X.zeichen} Erst {A.titel} sieht dir offen ins Gesicht. „Du bist hereingekommen, also gilt es ab heute Nacht auch für dich“, sagt {A.er}. „Wenn du wieder gehen willst, musst du uns wohl oder übel helfen.“
> Du willst es am eigenen Leib erfahren und wartest bis Mitternacht.
: Dann spürst du es kommen, so leise wie Wasser, das unter einer Tür hindurchläuft, und du weißt, dass {A} die Wahrheit gesagt hat. [spur+1 uhr+1 mut+1]
> Du fragst, wer in der Stadt am wenigsten unter dem Fluch leidet.
: {A} denkt darüber nach, und du siehst, wie wenig {A.ihm} die Antwort gefällt. „{V}“, sagt {A.er} schließlich, „{V.er} hat sich noch kein einziges Mal beklagt.“ [spur+1 V-1]
> Du drehst dich um und versuchst, die Stadt sofort wieder zu verlassen.
: Die Straße führt dich vom Tor weg, beschreibt hinter der ersten Kurve einen Bogen und endet wieder am Tor, wo {A} geduldig auf dich gewartet hat. [list+1 uhr+1]
# fluch.2a a=2 wo=o
Wenn der Fluch mit der Gründung zu tun hat, muss darüber etwas im Archiv stehen, doch dort fehlt ausgerechnet das erste Jahr. Jemand hat das ganze Regalfach ausgeräumt und anschließend sogar abgestaubt, was dir verdächtiger vorkommt als jede Unordnung.

Drei Tische weiter sitzt {V.titel} über einem Buch und hat seit einer Stunde keine Seite umgeblättert. Der Staub an {V.sein}em Ärmel hat dieselbe graue Farbe wie der auf den übrigen Brettern.
> Du setzt dich zu {V} und tust so, als wüsstest du schon alles.
: „Ich habe die Bücher verbrannt“, gesteht {V}, ehe du richtig angefangen hast, „aber nur wegen der Namen, denn die Kinder sollen nicht wissen, von wem sie abstammen.“ [spur+2 list+1]
> Du untersuchst das leere Fach bis in den hintersten Winkel.
: Dort klemmt noch ein Zettel, den das Feuer verpasst hat, und darauf ist {B} gezeichnet, zusammen mit dem Satz: „Es hat sein Wort gehalten.“ [spur+1]
> Du bleibst bis Ladenschluss und folgst {V.ihm} dann heimlich.
: {V} geht zum Friedhof, kniet vor einem Stein ohne Namen nieder und spricht lange mit ihm, und soweit du es verstehst, bittet {V.er} um Entschuldigung. [spur+1 V+1]
# fluch.2b a=2 wo=o
Auf dem Friedhof triffst du die einzige Person in {O}, die ihrer Arbeit nachgeht, als wäre nichts geschehen. „Alle fragen mich, wie man den Fluch loswird“, sagt die alte Totengräberin und stützt sich auf ihren Spaten, „aber noch nie wollte jemand wissen, wen er einmal beschützt hat.“

Dann zeigt sie auf ein Grab, das älter ist als die Stadtmauer und trotzdem frisch bepflanzt. Seit zweihundert Jahren, sagt sie, liege dort jede Woche eine neue Blume, und sie habe nie gesehen, von wem.
> Du versteckst dich und wartest die Nacht über am Grab.
: Gegen Mitternacht kommt {B} mit einer Blume im Maul, legt sie ab, glättet die Erde und geht wieder, ohne sich an dir zu stören, obwohl es dich längst bemerkt hat. [spur+2 f:b]
> Du fragst sie, wer in dem Grab liegt.
: „Das Mädchen, dem die Gründer es versprochen haben“, antwortet sie, „und was sie ihm versprochen haben, das hat natürlich auch keiner aufgeschrieben.“ [spur+1]
> <geist> Du bittest {W}, an der Erde zu lauschen.
: {W} legt den Kopf auf den Hügel, und als es wieder aufsteht, läuft es ohne zu zögern zum Rathaus und kratzt dort an der Kellertür. [spur+2 b+1]
# fluch.2c a=2 wo=o
Vor dem Brunnen hat sich eine Menschenmenge gebildet, und als du dich nach vorn schiebst, siehst du {G.titel} auf einer Kiste stehen und kleine Flaschen verkaufen. Ein einziger Schluck, verspricht {G.er}, und der Fluch sehe an einem vorbei, und während {G.er} redet, geht {G.mon} mit einem Hut herum, der schon beinahe voll ist.

Neben dir zählt eine Mutter mit zwei Kindern ihre letzten Münzen, und du siehst ihr an, dass sie weiß, wie dumm das ist, und es trotzdem tun wird.
> Du trinkst einen Schluck und sagst laut, wonach es schmeckt.
: „Das ist Brunnenwasser mit Zucker“, erklärst du der Menge, und obwohl {G} weiterlächelt, haben {G.sein}e Augen damit aufgehört. [G-2 gnade+1 mut+1]
~G {G.ihm} auf offener Straße das Geschäft verdorben hast
> Du ersetzt der Mutter heimlich ihre Münzen.
: Sie begreift erst nicht, woher das Silber kommt, und drückt dir dann das Fläschchen in die Hand, als wäre es das Kostbarste, was sie dir geben kann. [s-3 gnade+1 i+gegengift]
> Du flüsterst {G.ihm} zu, dass du die Hälfte willst, wenn du schweigen sollst.
: {G} schnaubt beinahe anerkennend und schüttet dir den halben Hut in die Tasche, und der ist schwerer, als er aussah. [s+5 list+1 G+1 gnade-1]
# fluch.2d a=2 wo=d img=B
Eine Meile vor der Mauer gibt es einen Kreis aus Steinen, über den in {O} niemand gern spricht, und deshalb gehst du dorthin. In seiner Mitte wartet {B}, von dem es heißt, es {B.tut}, und vor ihm steht eine uralte Schüssel, die blank geleckt ist.

Es sieht zuerst in die leere Schüssel und dann zu dir, ohne Vorwurf, nur mit der Miene von jemandem, der sehr lange sehr geduldig gewesen ist.
> Du legst etwas von deinem eigenen Proviant in die Schüssel.
: Es frisst nichts davon, sondern senkt nur den Kopf bis fast auf den Boden, und wie du später erfährst, hörte in genau diesem Moment für eine Stunde alles Unglück in {O} auf. [spur+2 f:b gnade+1]
> Du fragst es, was man ihm schuldig geblieben ist.
: Mit einer Kralle zieht es eine Linie in die Erde und daneben noch eine, und als es bei hundert noch immer weiterkratzt, hörst du auf zu zählen. [spur+2]
> Du verlangst, dass es den Fluch auf der Stelle zurücknimmt.
: Es erhebt sich, und dabei zeigt sich, dass es im Stehen sehr viel größer ist, als es im Liegen ausgesehen hat. [k:B mut+1]
# fluch.3a a=3 if=w1 wo=o
@ziel Entscheide, wer ein zweihundert Jahre altes Wort einlöst.
Die Gründungsurkunde wurde nie verbrannt, sie lag die ganze Zeit vergessen unter dem Rathaus, und nun liest {A} sie dir vor, wobei {A.sein}e Stimme mit jeder Zeile leiser wird. Im ersten Winter wäre {O} verloren gewesen, wenn {B} die Menschen nicht hindurchgetragen hätte, und dafür versprachen sie ihm jedes Jahr einen Platz an ihrem Tisch und einen Namen.

„Das war alles?“, fragt {A} und lässt das Blatt sinken. „Es wollte einen Stuhl und einen Namen, und nicht einmal das haben wir ihm gegeben?“
> „Dann holt es nach“, sagst du, „und zwar heute noch.“
: {A} lacht auf und hört erschrocken wieder damit auf, weil {A.ihm} klar wird, dass du es ernst meinst und dass in zweihundert Jahren niemand auf diesen Gedanken gekommen ist. [A+1 gnade+1 f:tisch]
> Du fragst, ob das Versprechen wirklich nur vergessen wurde.
: Bei näherem Hinsehen findet ihr am Rand eine zweite Handschrift, die „Zu teuer, streichen“ notiert hat, und darunter steht {A.sein} eigener Familienname. [spur+1 A-1 f:schuld]
> Du nimmst die Urkunde an dich, damit sie nicht noch einmal verschwindet.
: „Die bleibt hier“, sagt {A} sofort, aber da hast du sie schon unter dem Mantel, und du findest, dass sie bei dir besser aufgehoben ist. [i+urkunde list+1]
# fluch.3b a=3 if=w2 wo=d
@ziel Finde heraus, was schlimmer ist: der Fluch oder das, was er aufhält.
Je länger du den Steinkreis betrachtest, desto sicherer bist du, dass er kein Altar ist, sondern ein Deckel. Als du das Ohr auf den Boden legst, hörst du tief unter dir etwas atmen, das es kein bisschen eilig hat.

„Jetzt weißt du es also“, sagt {V} hinter dir. „{B} hält dieses Ding im Schlaf, und dafür braucht es ein wenig von uns allen. Früher war es so wenig, dass es niemand gemerkt hat, aber es wird alt, und deshalb muss es jedes Jahr mehr nehmen.“
> Du fragst, warum {V.er} das niemandem erzählt hat.
: „Weil sie {B} dann töten würden“, sagt {V}, „und danach hätten sie noch genau eine Nacht, um sich darüber zu freuen.“ [V+1 spur+1]
~V {V.ihm} geglaubt hast, als sie {V.ihn} für verrückt hielten
> Du suchst einen Spalt zwischen den Steinen und siehst selbst hinunter.
: Ein Auge sieht zurück, und du brauchst eine ganze Weile, bis du verstehst, dass das, was du für die Höhle gehalten hast, nur die Pupille ist. [mut+1 spur+1]
> Du schlägst vor, die Stadt zu räumen, solange noch Zeit ist.
: „Und wohin sollen sie gehen?“, fragt {V}. „Was da unter uns liegt, ist größer als alles Land, das du jemals gesehen hast.“ [gnade+1 uhr+1]
# fluch.4a a=4 if=w1 wo=o
Bis zum Abend haben sie die ganze Straße entlang für zweihundert Leute gedeckt, und am Kopfende steht ein Stuhl, der frei bleiben soll. Doch bevor sich jemand setzen kann, tritt {G} mit einem Trupp Bewaffneter dazwischen und fragt spöttisch, ob sie sich wirklich vor einem Tier verbeugen wollen.

Während {G} noch redet, schleift {G.mon} schon eine schwere Kette über das Pflaster, und am anderen Ende der Straße erscheint {B}, das sich tatsächlich eingeladen gefühlt hat.
> Du stellst dich zwischen {G} und {B}.
: {G} fordert dich auf, Platz zu machen, aber du nimmst dir in aller Ruhe ein Stück Brot vom Tisch und bleibst genau dort stehen, wo du bist. [k:G! mut+1 f:tisch]
> Du bittest die Leute mit ruhiger Stimme, sich an den Tisch zu setzen.
: Zuerst setzt sich einer, dann setzen sich zehn, und auf einmal steht {G} zwischen lauter Menschen, die einander die Suppe reichen, und muss sehr laut werden, um noch bemerkt zu werden. [k:G gnade+1 f:tisch]
> <klang> Du lässt {W} ein Lied anstimmen.
: Irgendwer kennt die Melodie, und bald kennen sie alle, und mitten in der zweiten Strophe lässt {G.mon} die Kette fallen, ohne dass {G} es mitbekommt. [f:tisch f:ruhe b+1 G-1]
> Du lässt {G} gewähren, um zu sehen, was {B} tut.
: Als die Kette vorschnellt, schreit {B} so laut, dass in ganz {O} die Fenster zerspringen, und {W} steht viel zu nah daneben. [bad gefahr k:B!]
# fluch.4b a=4 if=w2 wo=d
Die Erde bebt inzwischen so stark, dass die Vögel nicht mehr landen wollen. {B} liegt mit ausgestreckten Gliedern auf dem Steinkreis, als wollte es den Boden mit dem eigenen Leib festhalten, und aus den Ritzen unter ihm dringt schwarzer Dampf.

Ausgerechnet jetzt kommt {G} mit einem Trupp Speerträger die Straße herauf. Sie wollen den Fluch beenden, indem sie {B} töten, und haben keine Ahnung, wie gründlich ihnen das gelingen würde.
> Du stellst dich {G} in den Weg, koste es, was es wolle.
: „Ein Freund des Ungeheuers also“, stellt {G} fest und gibt {G.mon} ein Zeichen, während der Dampf hinter dir immer dichter wird. [k:G! mut+1]
> Du packst {G} am Arm und zeigst {G.ihm} den Spalt im Boden.
: {G.Er} beugt sich darüber, und als {G.er} sich wieder aufrichtet, sind {G.sein}e Haare an den Schläfen weiß, und {G.er} fragt nur noch, was {G.er} festhalten soll. [f:helfer G+2 spur+1]
~G {G.ihm} gezeigt hast, was darunter lag
> Du bittest {W}, sich neben {B} zu legen und mitzuhelfen.
: Es ist, als müsste {W} ein ganzes Haus tragen, und du siehst, wie weh es tut, aber es gibt keinen Fingerbreit nach. [v+1 b+1 f:gehalten]
> <i:kreide> Du erneuerst den Kreis mit deiner Bannkreide.
: Dreimal läufst du um die Steine, bis nur noch Staub zwischen deinen Fingern ist, und dann glüht die Linie auf und hält. [i- f:gehalten f:helfer]
# fluch.5a a=5 if=w1 wo=o
Als wieder Ruhe eingekehrt ist, steht {B} vor dem leeren Stuhl, und zweihundert Menschen wagen kaum zu atmen. Jetzt fehlt nur noch der Name, den ihm nach der Urkunde jemand geben muss, der es ernst meint.

{A} sieht hilfesuchend zu dir herüber. „Ich kann das nicht“, flüstert {A.er}, „denn meine Familie hat das Versprechen gestrichen. Es wäre besser, wenn du es sagst.“
> Du gibst ihm den Namen der Stadt.
: „{O}“, sagst du also, und {B} setzt sich, und in der Stille danach ist es, als ginge überall in der Stadt gleichzeitig ein Knoten auf. [f:g gnade+1 A+1 F:dank:A]
~A dem Wesen am Tisch einen Namen gegeben hast
> Du bestehst darauf, dass {A} den Namen gibt, auch wenn es schwerfällt.
: Es dauert lange, bis {A} „Großmutter“ sagt, und niemand lacht darüber, denn {B} legt den Kopf auf den Tisch und schließt zufrieden die Augen. [f:g A+2 F:dank:A]
~A {A.ihn} dazu gebracht hast, es selbst zu sagen
> Du verlangst, dass es zuerst den Fluch von der Stadt nimmt.
: {B} sieht dich an und dann den Stuhl, und tatsächlich löst sich der Fluch noch im selben Moment, aber es setzt sich nicht und kehrt auch nie wieder zurück. [f:h list+1]
# fluch.5b a=5 if=w2 wo=d
Für den Augenblick liegt der Boden still, aber ihr wisst beide, dass es nicht so bleiben wird. „{B} schafft es nicht mehr allein“, sagt {V}, „es braucht jemanden, der hierbleibt und ihm hilft.“ Unter euch atmet das Ding, und du könntest schwören, dass es zuhört.

{V} hat die Jacke schon ausgezogen und ordentlich zusammengelegt. „Ich bin alt genug dafür“, sagt {V.er}, „ich möchte nur, dass jemand davon weiß.“
> Du lässt {V} gehen, weil es {V.sein} eigener Wille ist.
: {V.Er} setzt sich Rücken an Rücken zu {B}, und während der Dampf allmählich dünner wird, sagt {V.er} ganz überrascht, es sei ja gar nicht kalt. [f:g tot:V gnade+1 F:geheim]
> Du erzählst ganz {O} davon und bittest um Hilfe.
: Am ersten Abend kommen drei Leute und am nächsten schon dreißig, und weil sie die Last unter sich aufteilen, muss am Ende jeder nur eine Stunde im Jahr dafür hergeben. [f:g mut+1 V+2 F:dank:V]
~V dafür gesorgt hast, dass {V.er} nicht allein bleiben musste
> Du überlässt {B} die ganze Last, so wie es immer war.
: Es ist alt, sagst du dir, und es hat es noch jedes Mal geschafft. {B} schließt die Augen, und der Boden hört auf zu beben, zumindest fürs Erste. [f:h wf:tiefe gnade-1]
# fluch.6a a=6 if=f:g wo=o
{X.ende} Du sitzt auf der Mauer und siehst dabei zu, wie sich ein ganzer Ort langsam daran erinnert, wie das Leben vorher war.

Irgendwann kommt {A} mit zwei Bechern herauf und stellt sich neben dich. „In zweihundert Jahren“, sagt {A.er}, „hat das alles bestimmt wieder jemand vergessen, und dann fängt es von vorne an.“
> „Dann schreib es auf“, sagst du, „und zwar mit Tinte, die nicht brennt.“
: {A} setzt sich noch in derselben Nacht daran, und unter dem letzten Satz steht auch dein Name, zwar falsch geschrieben, aber dafür sehr groß. [A+1 wf:fluch_gut]
> <platz,f:b> Du siehst zu {B} hinüber, das unten am Tor wartet.
: Zweihundert Jahre an einem Ort sind offenbar genug, denn als du aufbrichst, geht es neben dir her, als wäre das schon lange so ausgemacht. [B+]
> Du bittest dir ein kleines Andenken aus dem Archiv aus.
: Man gibt dir einen Handspiegel, der dich immer einen Atemzug zu spät zeigt, und versichert dir, das liege vermutlich nur an seinem Alter. [i+spiegel list+1]
# fluch.6b a=6 if=!f:g wo=o
Der Fluch ist fort, das sagen jedenfalls alle. {X.ende} Nur die alte Totengräberin feiert nicht mit, sondern bepflanzt das Grab unter der Mauer, was sie heute zum ersten Mal selbst tun muss, weil sonst niemand mehr gekommen ist.

„Man kann eine Schuld auch loswerden, indem man den vertreibt, dem man etwas schuldet“, sagt sie, ohne aufzusehen. „Es hält nur meistens nicht sehr lange.“
> Du kniest dich neben sie und hilfst ihr beim Pflanzen.
: Ihr arbeitet schweigend nebeneinander, bis es dunkel wird, und zum Abschied drückt sie dir einen schwarzen Samen in die Hand und sagt, er sei für einen besseren Ort bestimmt. [i+samen gnade+1]
> Du gehst zu {A} und fragst nach deinem Lohn.
: {A} zahlt gut, sogar sehr gut, aber {A.er} tut es so, wie man für etwas bezahlt, über das man nie wieder sprechen möchte. [s+9]
> Du gehst zum Steinkreis und suchst nach der alten Schüssel.
: Sie ist in der Mitte zerbrochen, ganz sauber, und ohne genau zu wissen, warum, nimmst du die eine Hälfte mit. [F:geheim gnade+1]

// ===== BELAGERUNG =====
# belag.1a a=1 wo=o
@ziel Sorge dafür, dass {O} den vierzigsten Tag erlebt.
Der einzige Weg in die Stadt führt durch den Abwasserkanal, und wer am anderen Ende herauskommt, wird sofort auf die Mauer geschickt. Dort oben hat {A.titel} das Kommando, seit der letzte Offizier gestern vom Turm gefallen ist, wobei niemand so genau sagen will, ob er wirklich gefallen ist.

„Seit neununddreißig Tagen stehen sie da draußen“, sagt {A} und zeigt auf die tausend Feuer rund um die Mauern. „Morgen schicken sie einen Unterhändler, und ich habe noch Brot bis Mittag.“
> Du bietest an, zu bleiben und zu helfen.
: {A} mustert erst dich und dann {W} und muss zum ersten Mal seit Wochen lachen, weil ihr damit genau zweihundertzwei seid. [A+1 mut+1]
~A geblieben bist, als das Brot ausging
> Du fragst, was die Belagerer eigentlich wollen.
: „Uns“, antwortet {A}, doch als du einfach wartest, senkt {A.er} die Stimme und gibt zu, dass es um {D} geht und dass das hier niemand wissen darf. [spur+1]
> Du zählst die Vorräte lieber selbst noch einmal nach.
: Es ist noch weniger da, als {A} glaubt, und auf dem Boden der Kammer hat jemand im verschütteten Mehl einen frischen Stiefelabdruck hinterlassen. [spur+2 V-1]
# belag.1b a=1 wo=o
@ziel Halte die Mauern, bis Hilfe kommt oder die Wahrheit.
Mitten in der Bäckerei liegt ein Felsbrocken von der Größe eines Kalbs, und der Bäcker arbeitet einfach um ihn herum. „Man gewöhnt sich daran“, sagt er und schiebt dir einen Kanten Brot zu, der zur Hälfte aus Sägemehl besteht.

Noch bevor du hineinbeißen kannst, kommt {A.titel} mit rußigem Gesicht herein und fragt nach dir. „Man hat mir gesagt, dass du mit Wesen umgehen kannst“, sagt {A.er}. „Da draußen haben sie dreißig davon, und ich habe nur ein einziges, das seit Tagen schläft.“
> „Dann sollten wir es wecken“, sagst du und lässt dich hinführen.
: Im Stall öffnet das Wesen ein Auge, betrachtet {W} eine ganze Weile und steht dann tatsächlich auf, was in den letzten drei Wochen niemandem gelungen ist. [mut+1 A+1 f:zwei]
> Du möchtest dir zuerst die Mauer ansehen.
: Im Norden hält sie, und im Osten hofft man das Beste, aber im Westen lehnt eine Leiter, die eindeutig von innen angestellt worden ist. [spur+2]
> Du fragst nach einem Weg, auf dem man wenigstens die Kinder hinausbringen kann.
: {A} schweigt einen Moment, denn danach hat bisher noch niemand gefragt, und sucht dann wortlos einen alten Schlüssel für dich heraus. [gnade+1 A+1 i+schluessel]
# belag.2a a=2 wo=o
In dieser Nacht kannst du nicht schlafen, und so fällt dir die Laterne auf, die jemand oben auf der Mauer hin und her trägt. Zuerst denkst du, da versucht sich einer warm zu halten, aber dann merkst du, dass sich die Bewegungen wiederholen, hoch und tief und wieder hoch, wie Wörter in einem Satz.

Jenseits des Grabens antwortet ein zweites Licht, und damit ist klar, dass hier jemand mit den Belagerern spricht.
> Du schleichst die Treppe hinauf, um zu sehen, wer es ist.
: Als du oben ankommst, brennt die Laterne noch, aber es hält sie niemand mehr, und am Griff hängt nur ein blauer Faden, wie er zu dem Mantel von {V} passen würde. [spur+2 V-1]
> Du nimmst deine eigene Laterne und mischst dich in das Gespräch ein.
: Du hast keine Ahnung, was du da gerade gesagt hast, aber drüben werden kurz darauf drei Zelte abgebaut, und du beschließt, es niemandem zu erklären. [list+1 uhr-1 f:falsch]
> Du weckst sofort {A}, damit ihr es gemeinsam seht.
: {A} hat ohnehin nicht geschlafen und schaut lange zu dem Licht hinüber. „Ich hatte gehofft, dass ich es mir nur einbilde“, sagt {A.er} dann. [A+1 spur+1]
# belag.2b a=2 wo=o img=P
Gegen Mittag kommt der nächste Angriff, und die Leitern schlagen von außen so gleichmäßig an die Mauer wie Finger auf eine Tischplatte. Neben dir steht ein Junge mit einem Kochtopf auf dem Kopf, der weint und trotzdem keinen Augenblick aufhört, Steine hinunterzuwerfen.

Dann rammt etwas gegen das Tor, und weil es dabei brüllt, weißt du, dass es kein Baumstamm ist.
> Du rennst hinunter zum Tor, bevor es nachgibt.
: Das Holz splittert schon, als du ankommst, und durch das Loch schiebt sich {P} mit einem Eisenring um den Hals und so viel Angst in den Augen, dass es alles angreift, was sich bewegt. [k:P]
> Du bleibst bei dem Jungen und stößt mit ihm die Leitern um.
: Gemeinsam schafft ihr vier, und bei der fünften hilft euch {W}, und als es vorbei ist, sagt der Junge, er sei vierzehn, als müsste das dringend jemand wissen. [mut+1 gnade+1 b+1]
> <wasser> Du bittest {W}, den Graben zu fluten.
: Das Wasser kommt so plötzlich, dass die Leitern davonschwimmen, und während sie oben auf der Mauer jubeln, hörst du unten jemanden Namen rufen. [uhr-1 b+1]
# belag.2c a=2 wo=o
Der Unterhändler, den sie schicken, ist {G.titel}, trägt saubere Handschuhe und bringt {G.mon} mit, ohne sich dafür zu entschuldigen. Als Zeichen des guten Willens legt {G.er} eine einzige reife Birne auf den Tisch, und vierzig hungrige Menschen können den Blick nicht mehr davon abwenden.

„Öffnet das Tor, dann gehen alle nach Hause“, sagt {G}, „denn wir wollen von euch nur zurück, was uns schon immer gehört hat.“
> Du fragst, was genau ihnen denn gehört.
: „Das fragt ihr am besten {A}“, antwortet {G} freundlich, „und wenn ihr schon dabei seid, fragt auch gleich, wessen Wappen unter der Farbe an eurem Tor ist.“ [spur+2 A-1]
> Du nimmst die Birne und gibst sie dem jüngsten Kind im Raum.
: Das Kind isst sie mitsamt Kernen und Stiel, und während {G} ihm dabei zusieht, verliert {G.sein} Gesicht für einen Moment die ganze Höflichkeit. [gnade+1 G+1]
~G die Birne dem Kind gegeben hast
> Du behauptest, dass eure Vorräte noch für ein ganzes Jahr reichen.
: {G} betrachtet deine Hände, die vor Hunger zittern, und sagt so verständnisvoll „Natürlich“, dass es schlimmer klingt als jede Drohung. [list+1 mut+1]
# belag.2d a=2 wo=d img=P
Du hast dich an einem Seil über die Mauer hinuntergelassen, um das feindliche Lager zu zählen, und stellst fest, dass es viel kleiner ist, als die Feuer glauben machen. An jedem zweiten sitzt überhaupt niemand, dafür schlafen zwischen den Zelten Kinder, und eine Frau kocht Gras in einem Topf.

Am Rand des Lagers hebt {P} an seiner Kette den Kopf. Sonst erzählt man sich, es {P.tut}, aber jetzt gerade gibt es keinen Laut von sich, sondern wartet nur ab, was du tun wirst.
> Du löst vorsichtig die Kette von seinem Hals.
: Es braucht einen Moment, bis es begreift, dass es gehen darf, und dann verschwindet es so leise in der Dunkelheit, dass es niemand bemerkt. [gnade+1 p~ spur+1]
> Du schleichst in das größte Zelt und durchsuchst es.
: Auf dem Tisch liegt ein uraltes Grundbuch, und aus dem geht hervor, dass {O} früher einen anderen Namen trug und anderen Leuten gehörte. [spur+2 i+urkunde]
> Du kletterst zurück und berichtest, was du gesehen hast.
: „Sie kochen Gras?“, fragt {A} und muss sich setzen, denn bis eben hat {A.er} geglaubt, nur eure Seite würde hungern. [A+1 spur+1]
# belag.3a a=3 if=w1 wo=o
@ziel Halte den auf, der {O} von innen öffnen will.
Mitten in der Nacht findest du {V} am Westtor, die Hand schon am Riegel, und {V.er} erschrickt nicht einmal, als du dazukommst. „Sie haben versprochen, dass keinem etwas geschieht“, sagt {V.er}. „Ich habe gestern meine Mutter begraben, und sie wog am Ende weniger als ihr Mantel.“

Von draußen klopft es dreimal, und zwar ganz höflich, und {V} sieht erst den Riegel an und dann dich.
> Du legst {V.ihm} die Hand auf den Arm.
: Unter deinen Fingern spürst du das Zittern, das ganz allmählich nachlässt, bis {V} den Riegel loslässt und dich fragt, was {V.er} denn stattdessen tun soll. [V+2 gnade+1 f:gehalten]
~V {V.ihm} am Tor die Hand auf den Arm gelegt hast
> Du ringst {V.ihn} nieder und rufst die Wache.
: Es wird nicht einmal ein Kampf daraus, denn {V} sinkt in sich zusammen wie ein leerer Sack, während es draußen geduldig weiterklopft. [V-2 mut+1]
~V {V.ihn} wie einen Feind behandelt hast
> Du öffnest die kleine Luke und sprichst selbst mit denen da draußen.
: Du bittest sie um Zeit bis morgen, und nach einer langen Stille antwortet jemand: „Bis Sonnenaufgang, und nur, weil du bitte gesagt hast.“ [list+1 uhr-1 f:frist]
# belag.3b a=3 if=w2 wo=o
@ziel Entscheide, wem diese Mauern gehören.
Weil dir das Wappen am Haupttor nicht aus dem Kopf geht, kratzt du sieben Schichten Farbe herunter, und darunter kommt genau das Zeichen zum Vorschein, das die Belagerer auf ihren Schilden tragen. {A} steht daneben und versucht gar nicht mehr, dich davon abzuhalten.

„Mein Urgroßvater hat sie in ihrer eigenen Stadt zum Essen eingeladen“, sagt {A}, „und als sie draußen vor den Mauern tanzten, hat er die Tore geschlossen. Wir feiern das jedes Jahr und nennen es Gründungstag.“
> Du fragst, seit wann {A.er} davon weiß.
: „Seit dem ersten Tag der Belagerung“, gesteht {A}, „und seitdem warte ich auf jemanden, dem ich es sagen kann.“ [A+1 spur+1]
> „Dann sind in Wahrheit wir die Belagerer“, sagst du.
: Zwei Wachen haben den Satz gehört, und bis zum Abend hat er in der ganzen Stadt die Runde gemacht, sodass ihn niemand mehr zurücknehmen kann. [mut+1 A-1 f:bekannt]
> Du schlägst vor, das Wappen wieder zu überstreichen.
: {A} reicht dir wortlos den zweiten Pinsel, und ihr seid beide erstaunt, wie wenig Zeit man braucht, um etwas noch einmal zu vergessen. [list+1 gnade-1 A+1 F:geheim]
# belag.4a a=4 if=w1 wo=o img=G
Bei Sonnenaufgang brechen sie durch den Westhof herein, vierzig Leute mit {G} an der Spitze, denn irgendjemand muss ihnen verraten haben, welche Mauer dort hohl ist. {V} kann es nicht gewesen sein, denn du hast {V.ihn} die ganze Nacht nicht aus den Augen gelassen.

{A} steht auf dem Brunnenrand und ruft Befehle, bis {A.ihn} ein Pfeil von den Beinen reißt, und plötzlich sehen alle dich an.
> Du übernimmst das Kommando, weil es sonst niemand tut.
: „Schilde hoch!“, rufst du, und zu deiner eigenen Überraschung gehorchen sie alle, und leider merkt auch {G}, auf wen man hier jetzt hört. [k:G! mut+1]
> Du läufst los, um {A} aus dem Hof zu ziehen.
: Neben dir schlagen die Pfeile ein, und {A} flucht den ganzen Weg über, was du für ein gutes Zeichen hältst, bis euch {G.mon} den Weg versperrt. [k:G! A+2 gnade+1]
~A {A.ihn} aus dem Pfeilregen gezogen hast
> <licht> Du lässt {W} das Ölfass am Tor in Brand setzen.
: Eine Feuerwand schießt in die Höhe, und dreißig der Angreifer bleiben draußen, aber {G} hat es noch hereingeschafft und klopft sich die Funken vom Ärmel. [k:G b+1 uhr-1]
> Du stürmst allein auf {G} zu.
: Das ist mutig, und es ist auch genau das, worauf {G} gewartet hat, sodass sich {W} im letzten Moment vor dich werfen muss. [bad v+1 k:G!]
# belag.4b a=4 if=w2 wo=o
Irgendjemand hat das Tor geöffnet, und weil keiner es gewesen sein will, waren es vielleicht alle. Nun stehen sich auf dem Platz die Leute von {O} und die von draußen gegenüber, und zwischen ihnen liegen nur zwanzig Schritte Pflaster und zweihundert Jahre.

Niemand weiß, wie man so ein Gespräch beginnt, und dann zieht einer ein Messer, das eigentlich nur zum Brotschneiden taugt und trotzdem genügt, damit alle die Luft anhalten.
> Du gehst in die Mitte des Platzes und breitest die Arme aus.
: Du kommst dir selbst ein wenig lächerlich dabei vor, aber {G} scheint dich für gefährlich zu halten und lässt {G.mon} von der Leine. [k:G! mut+1]
> <heil> Du lässt {W} zu dem kleinsten Kind auf der anderen Seite gehen.
: {W} setzt sich vor das Kind und lässt sich geduldig an den Ohren ziehen, bis irgendwo jemand lacht und das Messer langsam wieder sinkt. [f:ruhe b+1 gnade+1]
> Du schlägst den Mann mit dem Messer nieder, bevor er etwas tun kann.
: Du triffst ihn gut, und genau das ist das Problem, denn jetzt schreien beide Seiten durcheinander, und {G.mon} springt. [k:G! gnade-1]
> <i:horn> Du stößt zweimal in dein Signalhorn.
: Zwei Töne rufen Zeugen herbei, und auf einmal möchte jeder auf dem Platz einer von denen sein, die später davon erzählen, und keiner von denen, über die man erzählt. [f:ruhe list+1]
# belag.5a a=5 if=w1 wo=o
Der Ring um {O} ist zerbrochen, und draußen ziehen sie mit weniger Zelten ab, als sie mitgebracht haben. Auf dem Pflaster knien nur noch zwei, nämlich {G} mit zerrissenen Handschuhen und daneben {V}, wegen der Sache mit dem Tor.

„Über beide muss ein Urteil gesprochen werden“, sagt {A} mit verbundener Schulter, „und weil ich dafür viel zu wütend bin, möchte ich, dass du es tust.“
> Du lässt sie beide gehen.
: {G} steht auf und versteht nicht, warum, aber {V} versteht es sehr gut und bringt es deshalb nicht fertig, dich anzusehen. [f:g gnade+2 F:dank:V G+1]
~V {V.ihn} hast gehen lassen
> Du lässt {G} einsperren und vergibst {V}.
: Während {V} in Tränen ausbricht, sieht {G} dich unverwandt an und prägt sich dein Gesicht ein, als wollte {G.er} es später einmal aus dem Gedächtnis zeichnen. [f:g V+1 G-3 F:rache:G]
~G {G.ihn} in den Turm gesteckt hast
> Du lässt sie ohne Mantel und Brot vor das Tor stellen.
: „Das ist kein Urteil, das ist nur Winter“, sagt {V} leise, und {A}, die Hand schon am Riegel, wendet sich ab, damit niemand {A.sein} Gesicht sieht. [f:h V-3 G-2 F:rache:V mut-1]
~V {V.ihn} in den Winter geschickt hast
# belag.5b a=5 if=w2 wo=o
Auf dem Platz haben sie zwei Stühle aufgestellt, und auf dem einen sitzt {A}, während auf dem anderen eine alte Frau von draußen Platz genommen hat, das Grundbuch auf den Knien. Sie reden seit Stunden, aber es ist nichts dabei, was in den letzten zweihundert Jahren nicht schon einmal gesagt worden wäre.

„Fragt {N}“, schlägt die alte Frau schließlich vor, „denn wer fremd ist, hat hier nichts zu gewinnen“, und daraufhin drehen sich alle zu dir um.
> „Teilt euch die Stadt“, sagst du, „jedes Haus und jeden Brunnen.“
: Es ist eine Lösung, die niemandem gefällt, und genau deshalb können am Ende alle unterschreiben. Am nächsten Morgen backt der Bäcker aus Versehen doppelt so viel Brot, und es reicht genau. [f:g gnade+1 A+1 F:dank:A]
~A vorgeschlagen hast, was sonst keiner aussprechen wollte
> „Gebt sie zurück“, sagst du, „denn sie hat euch nie gehört.“
: {A} holt {D} aus dem Versteck, legt {D.es} der alten Frau in den Schoß und geht dann {A.sein}en Mantel suchen, und es bleibt sehr still, während {A.sein}e Leute packen. [f:g mut+1 A-2 F:rache:A]
~A {A.ihm} {A.sein}e Stadt genommen hast
> „Die Stadt gehört denen, die drinnen sind“, sagst du.
: Das Tor schließt sich, und die alte Frau bleibt mit dem Buch auf den Knien davor sitzen, bis der Schnee sie und das Buch zugedeckt hat. [f:h A+2 gnade-2 wf:belag_hart s+6]
# belag.6a a=6 if=f:g wo=o
Zum ersten Mal seit vierzig Tagen steht das Tor offen, ohne dass es jemand bewacht, und die Kinder laufen hinaus und wieder herein, nur weil sie es endlich wieder dürfen. Oben auf der Mauer hängen sie schon Wäsche über die Schießscharten.

Als du vorbeikommst, salutiert der Junge mit dem Kochtopf so schwungvoll vor dir, dass ihm der Topf über die Augen rutscht.
> Du bleibst stehen und biegst ihm den Topf gerade.
: „Danke, Kommandant“, sagt er, und weil du dich erst nach jemand anderem umsiehst, dauert es einen Moment, bis du begreifst, dass er dich damit meint. [mut+1 i+horn]
> Du suchst dir einen Stall, um endlich zu schlafen.
: Zwei Tage lang liegst du zwischen {W} und einem Haufen Stroh, und niemand kommt auf den Gedanken, dich zu wecken. [hh b+1]
> Du gehst in die Küche und fragst, ob noch eine Birne übrig ist.
: Sie bringen dir gleich einen ganzen Korb, den beide Seiten der Mauer gemeinsam gefüllt haben, und bestehen darauf, dass du ihn mitnimmst. [i+beeren gnade+1 s+3]
# belag.6b a=6 if=!f:g wo=o
Sie nennen es einen Sieg, und auf dem Platz steht schon das Gerüst für ein Denkmal, dessen Bildhauer dich gefragt hat, ob dein Kinn wirklich so aussieht. Vor der Mauer liegt der Schnee überall glatt und weiß, bis auf eine einzige Stelle.

Dort ist ein kleiner Hügel, um den sogar die Krähen einen Bogen machen, und je länger du hinsiehst, desto weniger kannst du an etwas anderes denken.
> Du gehst hinaus zu dem Hügel.
: Unter dem Schnee findest du ein Buch und ein Wappen aus Stoff, und du steckst das Wappen ein, damit es wenigstens einer noch besitzt. [i+wappen gnade+1]
> Du sagst dem Bildhauer, dass er jemand anderen darstellen soll.
: Du schlägst ihm den Jungen mit dem Kochtopf vor, und er ist sichtlich enttäuscht. Der Junge wird davon nie erfahren, denn er ist gestern fortgegangen. [gnade+1]
> Du nimmst dir vom Festessen, so viel du tragen kannst, und verschwindest.
: Es ist ein gutes Essen, wahrscheinlich sogar das beste seit Langem, und du wunderst dich unterwegs, warum es nach nichts schmeckt. [s+8 i+wein]

// ===== VERRAT =====
# verrat.1a a=1 wo=o
@ziel Beweise, dass du nicht getan hast, was alle glauben.
Dass hier etwas nicht stimmt, merkst du schon am Tor, denn dort hängt dein eigenes Gesicht, so gut gezeichnet, dass sogar die Narbe an der Augenbraue stimmt. Darunter steht, dass du hundert Silberstücke wert bist, tot oder lebendig, wegen Hochverrats in {O}, und dabei bist du heute zum ersten Mal in deinem Leben hier.

Bevor du zu Ende lesen kannst, reißt jemand das Blatt vor deiner Nase ab. „Zieh dir die Kapuze über“, zischt {H.titel}, „und geh so, als wärst du der langweiligste Mensch der Welt.“
> Du ziehst dir die Kapuze über und folgst {H.ihm}.
: Es geht durch drei Gassen und einen Keller bis zu einer Falltür, und erst dort erklärt dir {H}, dass dich gestern Nacht drei Zeugen gesehen haben wollen, mit Blut an den Händen. [H+1 spur+1]
> Du fragst, was {H.er} davon hat, dir zu helfen.
: „Ich war der vierte Zeuge“, sagt {H}, „und weil sonst niemand ausgesagt hat, dass du es nicht warst, hänge ich jetzt neben dir am Tor.“ [spur+1 H+1]
> Du lässt dir das Blatt geben und siehst es dir genauer an.
: Die Zeichnung zeigt dich so, wie du vor zwei Jahren ausgesehen hast, und das kann nur bedeuten, dass dich jemand schon sehr lange aus dem Gedächtnis zeichnet. [spur+2]
# verrat.1b a=1 wo=o
@ziel Finde den, der dein Gesicht trägt.
Du hattest gerade erst die Stadt betreten, da saßest du auch schon in dieser Zelle, und nur {W} hat man dir gelassen, weil sich niemand getraut hat, es dir wegzunehmen. Vor dem Gitter liest {A.titel} nun die Anklage vor, nach der du gestern um Mitternacht vor aller Augen den Kämmerer ermordet haben sollst.

„Gestern um Mitternacht habe ich in einem Heuhaufen geschlafen“, sagst du. {A} nickt müde. „Das hast du heute Morgen auch schon behauptet, nur dass du da dabei gelacht hast.“
> „Heute Morgen?“, fragst du. „Da war ich noch gar nicht in der Stadt.“
: {A} runzelt die Stirn und will widersprechen, denn du hättest doch genau hier gesessen, und dann siehst du, wie {A.ihm} langsam die Farbe aus dem Gesicht weicht. [spur+2 A+1]
> Du bittest {A} um eine einzige Nacht, um deine Unschuld zu beweisen.
: „Die bekommst du“, sagt {A} nach langem Zögern, „und zwar nicht, weil ich dir glaube, sondern weil ich schlecht schlafe, wenn ich mich irre.“ [A+1 uhr+1]
~A dein Wort gehalten hast und nicht geflohen bist
> <kraft> Du lässt {W} die Wand eindrücken und verschwindest.
: Die Wand hält dem nicht lange stand, aber draußen läutet sofort jemand die Glocke, und von jetzt an wirst du in dieser Stadt nur noch rennen. [uhr+2 mut+1 b+1 A-1]
# verrat.2a a=2 wo=o
Einer der drei Zeugen ist Bäcker, und weil er dich für einen Händler hält, erzählt er gern, was er gesehen hat. „Das Gesicht würde ich überall wiedererkennen“, sagt er und knetet dabei weiter seinen Teig. „Komisch war nur, dass es in Strömen geregnet hat und der Mantel trotzdem ganz trocken war.“

Er hält plötzlich inne, denn beim Reden hat er dich zum ersten Mal richtig angesehen, und du merkst, wie er zu überlegen beginnt.
> Du nimmst die Kapuze ab und zeigst ihm dein Gesicht.
: Ihm fällt der Teig aus den Händen, aber dann betrachtet er dich von oben bis unten und flüstert, dass du zwei Finger kleiner bist als der Mensch, den er gesehen hat. [spur+2 mut+1]
> Du bezahlst schnell und gehst, bevor er zu Ende gedacht hat.
: Er ruft dir noch nach, dass du dein Brot vergessen hast, aber da bist du schon um die Ecke und drehst dich lieber nicht mehr um. [spur+1 list+1 s-1]
> Du fragst ihn beiläufig, wer ihn seitdem besucht hat.
: „{V.titel} war hier“, sagt er, „und hat mir ganz genau erklärt, was ich gesehen habe.“ Erst als er es ausspricht, scheint ihm aufzufallen, wie seltsam das ist. [spur+1 V-1]
# verrat.2b a=2 wo=o
Wenn dich jemand nachgeahmt hat, müssen sich im Haus des Kämmerers Spuren davon finden, und so steigst du nach Einbruch der Dunkelheit dort ein. Vor seinem Sessel stehen noch zwei Weingläser, er muss seinen Mörder also gekannt haben, und in einem Fach unter dem Teppich entdeckst du {B.fund}.

Weiter kommst du nicht, denn auf dem Flur nähern sich die schweren Schritte von mindestens drei Wachen.
> Du versteckst dich hinter dem Vorhang und lauschst.
: Die Wachen unterhalten sich über das Abendessen, bis einer von ihnen erwähnt, dass {V} dieses Zimmer morgen früh ausbrennen lassen will. [spur+2]
> Du kletterst aus dem Fenster, bevor sie die Tür öffnen.
: Die Dachrinne trägt dich genau so lange, bis du in der Mitte hängst, und dass du den Sturz fast unverletzt überstehst, verdankst du nur {W}, das unter dir lag. [spur+1 v+1 b+1]
> <list> Du bittest {W}, die Wachen vom Zimmer wegzulocken.
: Irgendwo scheppert es, jemand flucht, und während drei Paar Stiefel davonlaufen, hast du genug Zeit, um hinter den Weinflaschen noch einen Siegelring zu finden. [i+ring spur+2 list+1]
# verrat.2c a=2 wo=o
Nachdem du den Namen nun oft genug gehört hast, klopfst du einfach bei {V.titel} an und wirst in einen Garten mit sorgfältig gestutzten Hecken geführt. „Der meistgesuchte Mensch der Stadt kommt also freiwillig zu mir“, sagt {V} und schenkt dir mit vollkommen ruhiger Hand Tee ein.

„Ich könnte jetzt die Wache rufen, ich könnte dir aber auch ein Pferd geben“, fährt {V.er} fort. „Das hängt ganz davon ab, was du über den Kämmerer weißt.“
> Du behauptest, dass du längst alles weißt.
: {V} stellt die Kanne ab, und dabei fällt ein einziger Tropfen daneben. „In diesem Fall“, sagt {V.er}, „solltest du unbedingt das Pferd nehmen.“ [spur+1 list+1 V-1]
> Du sagst, dass du nicht das Geringste weißt.
: „Das ist gut“, sagt {V} und klingt dabei, als täte es {V.ihm} leid, und weil der Tee nach bitteren Mandeln riecht, schüttest du ihn heimlich in die Hecke. [spur+2 i+gegengift]
> Du nimmst das Pferd an und bleibst trotzdem in der Stadt.
: Das Pferd steht nun in einem fremden Stall, und solange {V} dich weit fort glaubt, kannst du dich hier freier bewegen als je zuvor. [list+1 uhr-1 s+2]
# verrat.2d a=2 wo=o img=B
Auf dem Rückweg kommt dir in einer leeren Gasse jemand entgegen, der dein Gesicht hat und deinen Gang und der sogar den Kopf so schief hält wie du, wenn du dir nicht sicher bist. Dann flackert die Gestalt wie eine Kerze im Zug, und an ihrer Stelle steht {B} an der Mauer.

Von ihm erzählt man sich, es {B.tut}, doch von einer solchen Kunst war nie die Rede, und deshalb musst du annehmen, dass sie ihm jemand beigebracht hat.
> Du fragst es, wer ihm das beigebracht hat.
: Es legt eine Pfote auf ein Halsband, das sich offenbar nicht öffnen lässt, und darauf steht ein zerkratzter Name, der beinahe wie {V} aussieht, nur dass der letzte Buchstabe nicht passt. [spur+2 f:b]
> <i:spiegel> Du hältst ihm deinen Handspiegel hin.
: Es sieht sich selbst darin, einen Atemzug zu spät, und wimmert leise, und als es davonläuft, trägt es kein anderes Gesicht mehr als sein eigenes. [spur+2 f:b gnade+1]
> Du schickst {W} vor, um es festzuhalten.
: Für einen schrecklichen Augenblick greift {W} dich an, weil du auf einmal zweimal dastehst, und erst dann begreift es, welcher von beiden der falsche ist. [k:B]
# verrat.3a a=3 if=w1 wo=o
@ziel Stelle {V}, bevor {V.er} dich zum Schweigen bringt.
Der Weg hat dich am Ende doch wieder zu {V} geführt, diesmal allerdings in den Keller, und dort hängen Hunderte von Zeichnungen an den Wänden, die alle dich zeigen, beim Schlafen und beim Lachen und an einem Fluss, an dem du dich allein geglaubt hattest.

„Es musste jemand sein, den niemand vermisst“, sagt {V} hinter dir, beinahe zärtlich. „Du ziehst von Ort zu Ort und hast keine Familie, und deshalb warst du von allen die beste Wahl.“
> Du fragst, warum der Kämmerer sterben musste.
: „Weil er rechnen konnte“, sagt {V}. „Er hatte bemerkt, dass der Winterspeicher seit Jahren leer ist, und es hätte nicht mehr lange gedauert, bis er wusste, wer das Korn verkauft hat.“ [spur+2]
> „Mich vermisst sehr wohl jemand“, sagst du.
: {W} tritt neben dich und knurrt, wie du es noch nie hast knurren hören, und als {V} einen Schritt zurückweicht, fällt die Lampe um und rollt unter die Zeichnungen. [b+2 mut+1 f:feuer]
> Du reißt eine Zeichnung von der Wand und fliehst damit.
: {V} ruft nicht einmal um Hilfe, denn gesucht wirst schließlich du, aber dieses Blatt in deiner Tasche könnte das bald ändern. [i+brief list+1 spur+1]
# verrat.3b a=3 if=w2 wo=o
@ziel Entscheide, ob du den Grund für die Lüge hören willst.
Zurück im Versteck findest du {H} beim Packen und auf dem Tisch einen Brief, der dieselbe Handschrift trägt wie dein Haftbefehl. „Bitte lass mich das erklären“, sagt {H}, noch bevor du ihn hochhalten kannst.

„Ich habe dich angezeigt, und alles daran war gefälscht“, gesteht {H.er}. „In der Nacht davor kam eine Bande hierher, um dich zu töten, für etwas, das du vor langer Zeit getan hast, und nirgends ist man so sicher vor solchen Leuten wie in einer Zelle.“
> Du fragst, was du denn getan haben sollst.
: {H} schiebt dir ein altes Blatt hin, auf dem ein Dorf und ein Brand und ein Datum stehen, und du erinnerst dich an diese Nacht, obwohl du sie immer für einen Albtraum gehalten hast. [spur+2 f:brand]
> Du schlägst {H.ihm} ins Gesicht.
: {H.Er} wehrt sich nicht. „Den hatte ich verdient“, sagt {H.er}, „den nächsten aber nicht mehr, und außerdem fehlt uns dafür die Zeit, denn sie kommen heute Nacht.“ [mut+1 H-1]
> Du dankst {H.ihm}, auch wenn es dir schwerfällt.
: {H} sieht zu Boden und bittet dich, damit bis morgen zu warten, falls es für euch beide überhaupt ein Morgen gibt. [H+2 gnade+1]
~H {H.ihm} gedankt hast, obwohl {H.er} es nicht verdient hatte
# verrat.4a a=4 if=w1 wo=o img=G
Das Feuer hat inzwischen das ganze Haus erfasst, und {V} steht oben auf der Treppe und drückt die Zeichnungen an sich. Zwischen euch wartet {G} mit {G.mon} und versichert dir, dass es nicht persönlich gemeint sei, {G.er} werde nun einmal nach Köpfen bezahlt.

Hinter {G.ihm} brechen schon die ersten glühenden Balken herunter, und {V} hustet so stark, dass {V.er} sich kaum noch auf den Beinen hält.
> Du greifst {G} an, weil es keinen anderen Weg nach oben gibt.
: „Endlich jemand, der nicht lange redet“, sagt {G} und wirft den Mantel ab, der an den Säumen bereits zu schwelen beginnt. [k:G! mut+1]
> Du bietest {G.ihm} das Doppelte.
: „Womit denn?“, fragt {G} ehrlich interessiert, und als du auf die Truhe oben neben {V} zeigst, dreht {G.er} sich um, und danach geht alles sehr schnell. [f:gekauft list+1 G+1]
> Du rennst durch die Flammen zu {V}, bevor die Treppe einstürzt.
: Deine Ärmel fangen Feuer, aber du bekommst {V.ihn} zu fassen und ziehst {V.ihn} mit dir, während {G.mon} euch durch den Rauch folgt. [k:G! gnade+1 v+1]
> Du bleibst stehen und wartest, bis das Feuer die Sache beendet.
: Du siehst nur zu, und {W} sieht dabei dich an, und dann bricht die Decke ein, allerdings nicht nur über {V}. [bad gefahr V-1]
# verrat.4b a=4 if=w2 wo=o img=G
Sie kommen ohne Fackeln, sechs Schatten, und {G} geht ihnen voran. {G.mon} hebt die Nase in den Wind und bleibt dann genau vor dem Versteck stehen, in dem du mit angehaltenem Atem sitzt.

„Ich war neun Jahre alt, {N}“, sagt {G} in die Dunkelheit, „und ich stand hinter dem Brunnen und habe dein Gesicht gesehen, als unser Dach brannte.“ Dann zieht {G.er} den Handschuh aus, und darunter ist die Hand eine einzige Narbe.
> Du kommst heraus und stellst dich {G.ihm} mit leeren Händen.
: Zehn Jahre lang hat {G} überlegt, was {G.er} dir in diesem Augenblick sagen würde, und jetzt bringt {G.er} kein einziges Wort heraus. {G.mon} aber braucht keine Worte, um dich anzugreifen. [k:G! mut+1 f:gestellt]
> Du lässt {H} vorgehen, um selbst zu entkommen.
: {H} geht, ohne zu zögern, und als du den Schlag hörst, bleibst du mitten in der Hintertür stehen und kannst nicht mehr weiterlaufen. [bad H-2 k:G!]
> Du ergibst dich und lässt geschehen, was geschehen soll.
: {G} setzt dir das Messer an den Hals und drückt nicht zu, sondern fragt nur immer wieder, warum du dich denn nicht wehrst. [f:ergeben gnade+1 G+1]
> <i:rauch> Du wirfst die Rauchkugel und greifst im Nebel an.
: Im weißen Rauch ist plötzlich jeder für sich allein, nur {W} nicht, das den Weg zu {G} auch ohne Augen findet. [i- k:G list+1]
# verrat.5a a=5 if=w1 wo=o
Vor dem Rathaus drängt sich die ganze Stadt, denn {V} steht rußverschmiert zwischen zwei Wachen, und auf dem Tisch liegen die Zeichnungen neben den Rechnungen des Kämmerers. „Die Anklage war falsch“, verkündet {A} und legt den Hammer aus der Hand, „und deshalb soll nun {N} entscheiden, was mit der Schuld geschieht.“

Es wird so still, dass man den alten Haftbefehl am Tor im Wind rascheln hört, und alle warten auf dich.
> Du verlangst genau die Strafe, die für dich gedacht war.
: {A} liest sie noch einmal vor, tot oder lebendig, und {V} schließt die Augen. Du hättest gedacht, dass es sich besser anfühlen würde. [f:h tot:V mut+1]
> Du verurteilst {V} dazu, den Winterspeicher wieder zu füllen.
: „Das dauert dreißig Jahre, wenn ich es Sack für Sack tun muss“, sagt {V}, und als du darauf nur mit Ja antwortest, beginnt irgendwo in der Menge jemand zu klatschen. [f:g gnade+1 F:rache:V A+1]
~V {V.ihn} dreißig Jahre Säcke schleppen lässt
> Du verlangst die hundert Silberstücke, die auf dich ausgesetzt waren.
: Die Leute lachen erst ungläubig und dann immer lauter, und {A} zahlt dir am Ende tatsächlich einen Teil davon aus und nennt es Zinsen. [f:g s+14 list+1 A+1]
~A dein eigenes Kopfgeld eingesteckt hast
# verrat.5b a=5 if=w2 wo=o
Als der Morgen graut, sitzt ihr euch auf dem Boden gegenüber, {G} und du, und das Messer liegt zwischen euch. Du hast alles erzählt, was du von jener Nacht noch weißt, und viel war es nicht: Du warst zwölf, als dir jemand eine Fackel in die Hand drückte und versicherte, das Haus sei leer.

„Wer war das?“, fragt {G}, und zum ersten Mal klingt es nicht wie eine Anklage, sondern wie eine Bitte. „Wer hat dir das gesagt?“
> „Ich weiß es nicht mehr“, sagst du, „aber die Fackel habe ich gehalten.“
: {G} sieht lange auf die vernarbte Hand, und dann schiebt {G.er} dir das Messer mit dem Griff voran hinüber und sagt, dass ihr ihn dann eben gemeinsam suchen müsst. [f:g G+3 F:dank:G gnade+1 i+dolch]
~G zugegeben hast, dass du die Fackel gehalten hast
> Du nennst den Namen, der dir in dieser Nacht wieder eingefallen ist.
: Zum ersten Mal seit damals sprichst du ihn aus, und {G} steht auf, denn es ist der Name des ermordeten Kämmerers. [f:g spur+1 F:geheim G+1]
~G {G.ihm} den Namen gegeben hast
> Du greifst nach dem Messer, bevor {G} es tun kann.
: Du bist schneller, und {G} sieht dich dabei nicht einmal überrascht an, sondern so, als hätte {G.er} von dir nie etwas anderes erwartet. [f:h tot:G gnade-2 wf:brand]
# verrat.6a a=6 if=f:g wo=o
Am Tor ist ein Junge damit beschäftigt, dein Gesicht von der Mauer zu kratzen, und weil der Kleister gut war, bleibt immer wieder ein Auge oder ein halber Mund zurück, wofür er sich höflich bei dir entschuldigt.

{H} lehnt daneben und hat offenbar auf dich gewartet. „Wohin geht man eigentlich“, fragt {H.er}, „wenn man auf einmal von niemandem mehr gesucht wird?“
> „Begleite mich doch bis zur nächsten Kreuzung“, schlägst du vor.
: Aus der nächsten Kreuzung wird die dritte, weil {H} ununterbrochen schlechte Witze erzählt, und zum Abschied drückt {H.er} dir etwas in die Hand und geht dann sehr schnell davon. [H+1 i+amulett F:dank:H]
~H ein Stück des Weges mit {H.ihm} gegangen bist
> <f:b,platz> Du zeigst auf {B}, das im Schatten der Mauer wartet.
: Es trägt kein Halsband mehr und kein anderes Gesicht als sein eigenes, und es sieht dich an, als wollte es wissen, ob das genügt. Du findest, dass es mehr als genügt. [B+ gnade+1]
> Du bittest den Jungen um eines der abgelösten Blätter.
: Du nimmst es nicht aus Eitelkeit mit, sondern weil es ein seltsames Gefühl ist, von jemandem so lange und so genau angesehen worden zu sein. [i+mantel list+1]
# verrat.6b a=6 if=!f:g wo=o
Man hat dich freigesprochen, und der Beschluss hängt sogar größer am Tor, als es der Haftbefehl je getan hat. Trotzdem ziehen die Mütter ihre Kinder noch immer näher an sich, wenn du vorbeigehst, und nach allem, was geschehen ist, kannst du es ihnen nicht einmal verdenken.

An der letzten Mauer vor dem Stadtrand klebt noch ein vergessenes Bild von dir, dem jemand die Augen übermalt hat.
> Du reißt es ab.
: Darunter kommt ein älteres zum Vorschein und darunter noch eins, und du hörst irgendwann auf, weil du nicht wissen willst, wie viele es sind. [mut+1]
> Du lässt es hängen und gehst weiter.
: Sollen die Leute es ruhig noch eine Weile ansehen, denkst du, vielleicht erkennt sich ja irgendwann jemand darin wieder. [F:geheim list+1 s+5]
> Du streichst deinen Namen darunter durch.
: Beim letzten Buchstaben bricht dir der Stift ab, und während du die Krümel von den Fingern wischst, überlegst du, ob es überhaupt je ein guter Name war. [gnade+1 i+kreide]

// ===== SAGENWESEN =====
# sage.1a a=1 wo=o
@ziel Bring {A} zu {B}, solange noch Zeit ist.
{A.titel} liegt im Sterben und hat dafür denkbar schlechte Laune. „Als ich sieben war, habe ich {B} gesehen“, erzählt {A.er} dir, kaum dass du dich an das Bett gesetzt hast, „von dem die Lieder sagen, es {B.tut}, und mein Leben lang habe ich allen erklärt, dass ich noch einmal hingehe.“

Dann schlägt {A.er} die Decke zurück, unter der {A.er} bereits Reisestiefel trägt. „Heute ist es so weit“, sagt {A.er}, „und du trägst das Gepäck.“
> Du fragst vorsichtig, wie viel Zeit {A.ihm} noch bleibt.
: „Genug, um mich über deine Fragen zu ärgern“, sagt {A} und steht auf, aber du siehst, wie fest {A.er} sich dabei am Türrahmen halten muss. [A+1 uhr+1]
> Du nimmst das Gepäck und sagst nichts weiter.
: {A} nickt zufrieden und verrät dir, dass du damit weiter gekommen bist als die elf anderen, die alle erst einmal widersprechen wollten. [A+2 gnade+1]
~A das Gepäck genommen hast, ohne zu widersprechen
> Du bittest {A.ihn}, dir die alten Lieder vorzusingen.
: {A} singt mit brüchiger Stimme, aber ohne einen einzigen Fehler, und in der dritten Strophe heißt es, dass {B} nur findet, wer ihm etwas zurückgeben will. [spur+2]
# sage.1b a=1 wo=o
@ziel Finde {B} und bitte es um das, was {O} zum Leben braucht.
Seit zwei Jahren ist in {O} kein Regen mehr gefallen, und aus dem Fluss ist eine Straße geworden, auf der sogar Karren fahren. Trotzdem stellen die Leute noch immer leere Krüge vor das verwitterte Steinbild auf dem Platz, das {B} zeigen soll und dem der Wind schon das halbe Gesicht genommen hat.

„Das ist unsere letzte volle Flasche“, sagt {A.titel} und schnallt sie dir um. „Wenn du es dort draußen findest, dann sag ihm bitte, dass wir noch hier sind.“
> Du nimmst die Flasche an und versprichst, es auszurichten.
: Sie ist schwer, und während du die Straße hinuntergehst, spürst du die Blicke in deinem Rücken und weißt, dass sie alle der Flasche gelten und nicht dir. [A+1 mut+1 f:flasche]
~A die letzte Flasche genommen und trotzdem nicht aufgegeben hast
> Du gibst sie dem Kind, das neben dem leeren Brunnen sitzt.
: Das Kind trinkt nur die Hälfte und reicht sie dir dann zurück, weil du, wie es dir geduldig erklärt, schließlich viel weiter laufen musst. [gnade+2 f:flasche]
> Du fragst, warum {B} überhaupt fortgeblieben ist.
: {A} schaut zu dem Steinbild hinüber. „Mein Vater hat gesagt, wir hätten ihm etwas weggenommen“, antwortet {A.er}, „aber was es war, das wollte er mir nie verraten.“ [spur+2]
# sage.2a a=2 wo=d
Der Pass ist nur im Sommer offen, und der Sommer ist seit drei Monaten vorbei, weshalb euch der Wind nun feine Eisnadeln ins Gesicht treibt. {A} hat den Schal bis über die Nase gezogen und zeigt auf eine Wand aus Weiß, hinter der früher einmal eine Brücke gewesen sein soll.

Während ihr noch überlegt, knackt unter dem Schnee etwas sehr tief und sehr langsam, als dächte der Berg über euch nach.
> Du suchst lieber einen Umweg.
: Er kostet euch einen ganzen Tag, aber als ihr schon fast auf der anderen Seite seid, stürzt hinter euch der Hang genau dort ab, wo ihr gestanden hättet. [uhr+1 A+1]
> Du willst hinüber, einer nach dem anderen und {W} voran.
: {W} prüft jeden einzelnen Schritt, und trotzdem bricht auf der letzten Handbreit das Eis, sodass es dich nur noch am Kragen auf die andere Seite zerren kann. [b+1 mut+1 v+1]
> <licht> Du bittest {W}, einen Weg durch das Eis zu schmelzen.
: Unter dem Schnee kommt Fels zum Vorschein und auf dem Fels eine Treppe, die jemand vor sehr langer Zeit bis hier herauf gebaut haben muss. [spur+1 b+1]
# sage.2b a=2 wo=d
Am Abend erreicht ihr eine Schutzhütte, in der bereits ein Feuer brennt. Davor sitzt {G.titel} und schärft Haken, die für nichts Kleines gemacht sind, und {G.mon} liegt so vor der Tür, dass man darübersteigen muss.

„Ihr wollt also auch zu {B}“, sagt {G}, als wäre das keine Frage. „Ein Herzog zahlt mir tausend Silberstücke für einen Zahn und das Doppelte für das ganze Tier. Aber setzt euch ruhig, denn draußen ist es kalt.“
> Du setzt dich dazu, um so viel wie möglich zu erfahren.
: {G} kennt den Weg und sogar die Stunde, zu der es an den See kommt, um zu trinken, und du merkst dir jedes Wort und lächelst dabei freundlich. [spur+2 list+1 G+1]
> Du schläfst lieber draußen in der Kälte.
: Es wird die längste Nacht seit Jahren, aber als du am Morgen die Augen öffnest, findest du direkt vor deinen Füßen {B.spur}. [mut+1 spur+1 f:nah]
> Du wartest, bis {G.er} schläft, und wirfst die Haken in die Schlucht.
: Du hörst sie noch lange fallen, und beim Frühstück zählt {G} schweigend nach und zieht dann den einen Haken hervor, den {G.er} unter dem Kissen hatte. [G-2 list+1 f:haken]
~G {G.ihm} die Haken in die Schlucht geworfen hast
# sage.2c a=2 wo=d img=P
Hinter der Baumgrenze bilden zwei Felsen ein Tor, und davor sitzt {P}, von dem es heißt, es {P.tut}, das offenbar aber auch diesen Weg bewacht. Vor ihm liegen in einer ordentlichen Reihe lauter Dinge, die Menschen hier zurückgelassen haben, darunter ein Schuh, eine Krone und ein Kinderspielzeug.

„Man muss etwas dalassen“, flüstert {A} dir zu, „und zwar etwas, bei dem es wehtut.“
> Du gibst eine Erinnerung an dein Zuhause her und erzählst sie laut.
: Du beschreibst, wie es in der Küche gerochen hat, und als du fertig bist, weißt du es selbst nicht mehr, aber {P} steht auf und macht euch Platz. [spur+1 gnade+1 A+1]
> Du legst dein Silber zu den anderen Dingen.
: {P} schnuppert daran und schiebt dir dann die Hälfte mit der Nase wieder zu, denn grausam ist es nicht, es nimmt seine Aufgabe nur sehr ernst. [s-4 spur+1]
> Du hast nichts zu verschenken und erkämpfst dir den Weg.
: {P} erhebt sich langsam, und dabei wirkt es weniger wütend als vielmehr enttäuscht, so als hätte es dir etwas Besseres zugetraut. [k:P mut+1]
# sage.2d a=2 wo=d
Ihr rastet in einer Höhle, deren Wände über und über mit den Abdrücken von Händen bedeckt sind. Dazwischen hat jemand immer wieder {B} gemalt und davor kleine Gestalten, die ihm etwas entgegenhalten, doch auf dem letzten Bild sind es keine Krüge mehr, sondern Speere.

Danach hat niemand mehr etwas gemalt, und auch {A} ist beim Anblick dieser Wand auffallend still geworden.
> Du drückst deine eigene Hand neben die anderen an die Wand.
: Die Farbe ist noch feucht, obwohl das nach so langer Zeit unmöglich sein kann, und aus irgendeinem Grund wischst du dir die Finger danach nicht ab. [spur+1 gnade+1 f:hand]
> Du nimmst etwas Farbe und malst Krüge über die Speere.
: {A} sieht dir dabei zu und sagt sehr lange gar nichts, aber als ihr weitergeht, nimmt {A.er} dir zum ersten Mal einen Teil des Gepäcks ab. [A+1 f:hand]
> Du fragst {A}, was es mit den Speeren auf sich hat.
: „Das waren unsere Leute“, gibt {A} zu. „Wir haben später ein Lied daraus gemacht, in dem alles vorkommt, nur die Speere haben wir weggelassen.“ [spur+2]
# sage.3a a=3 if=w1 wo=d img=B
@ziel Finde heraus, was {B} wirklich braucht.
Endlich habt ihr es gefunden, doch ihr merkt beide sofort, dass etwas nicht stimmt. {B} liegt in der Tiefe der Höhle, sein Atem geht viel zu flach, und um seinen Leib läuft ein eingewachsener Eisenring, dessen Kette im Fels verschwindet.

{A} geht ohne Angst darauf zu und lehnt die Stirn an seine. „Du bist alt geworden“, sagt {A.er}, und als {B} ein Auge öffnet, siehst du, dass es {A.ihn} nach all den Jahren wiedererkennt.
> Du siehst dir die Kette genauer an.
: In jedes Glied ist das Wappen von {O} geschlagen, und da wird dir klar, dass sie {B} damals nicht vertrieben haben, sondern festgehalten, damit es sie nie wieder verlässt. [spur+2]
> <i:salbe> Du streichst deine Salbe auf die Wunde unter dem Ring.
: Es zuckt zusammen, wird aber bald ruhiger, und im selben Moment hört der Fels unter euch auf zu summen, was dir erst jetzt auffällt, da es still ist. [i- gnade+1 f:nah]
> Du trittst zurück und lässt {A} einen Moment mit ihm allein.
: Du wartest am Eingang, und einmal hörst du {A} dort drinnen lachen, so hell und so ausgelassen, wie nur ein Kind lachen kann. [A+2 gnade+1]
~A {A.ihm} den Augenblick mit dem Wesen gelassen hast
# sage.3b a=3 if=w2 wo=d img=B
@ziel Bestehe vor {B}.
Der See liegt so glatt da, dass man ihn für den Himmel halten könnte, und auf dem Wasser, nicht etwa darin, steht {B}. Als es zu dir spricht, bewegt es sich nicht, und du hörst auch keine Stimme, sondern die Worte sind auf einmal einfach in deinem Kopf.

Vor dir sind drei gekommen, sagt es, und einer hat gebeten, einer hat genommen, und einer hat gelogen. Welcher von ihnen bist du?
> „Ich bin der Mensch, der bittet“, sagst du.
: Dann bitte, sagt es, und nun, da du an der Reihe bist, kommt dir plötzlich nichts mehr groß genug vor, um es auszusprechen. [gnade+1 spur+1]
> „Ich war schon alle drei“, sagst du.
: Zum ersten Mal kräuselt sich das Wasser. Endlich, sagt es, und es klingt beinahe erleichtert, so als hätte es sehr lange auf diese Antwort gewartet. [spur+2 f:ehrlich mut+1]
> „Ich bin keiner davon, ich bin nur mitgekommen“, sagst du.
: Dann wärst du der erste Mensch, der hierherkommt und nichts von mir will, sagt es, und das möchte ich gern genauer wissen. [list+1 f:nichts]
# sage.4a a=4 if=w1 wo=d img=G
Ihr seid nicht vorsichtig genug gewesen, denn {G} ist euren Spuren gefolgt und muss nun beinahe lachen. „Angebunden!“, ruft {G.er}. „Die ganze Welt sucht danach, und es ist all die Jahre angebunden gewesen!“ Von der anderen Seite nähert sich schon {G.mon}.

{B} versucht aufzustehen, sodass sich die Kette spannt und ein Riss durch die Höhlendecke läuft, und {A} stellt sich mit ausgebreiteten Armen vor ein Wesen, das so groß ist wie ein Haus.
> Du stellst dich neben {A}.
: „Dann eben zwei“, seufzt {G}, „das macht es für mich nicht viel teurer“, und gibt {G.mon} das Zeichen. [k:G! mut+1 A+1]
> <kraft> Du lässt {W} die Kette sprengen.
: Das erste Glied bricht und dann das zweite, und als auch das dritte mit einem Kreischen nachgibt, ist {B} frei, und {G} hat es auf einmal sehr eilig. [f:los b+2 k:G]
> Du bietest {G.ihm} etwas an, das mehr wert ist als das Gold des Herzogs.
: „Es wird dich nicht vergessen“, sagst du, „und das kannst du dir aussuchen, so oder so.“ {G} sieht {B} in die Augen, hält es vier Atemzüge lang aus und läuft dann davon. [list+1 f:ruhe G-1]
> Du lässt {W} auf die Höhlendecke zielen.
: Der erste Stein schlägt neben {G} ein und der zweite leider mitten auf {W}, und da verstehst du, dass es eine schlechte Idee war. [bad gefahr k:G!]
# sage.4b a=4 if=w2 wo=d img=B
Dann zeig mir, was es dir wert ist, sagt {B}, und im selben Moment erhebt sich der See zu einer Wand aus Wasser. Darin stehen alle, die du jemals zurückgelassen hast, und weil sie dich nicht einmal böse ansehen, ist es kaum auszuhalten.

{W} zittert am ganzen Leib und bleibt trotzdem vor dir stehen, ohne auch nur einen Schritt zurückzuweichen.
> Du nimmst die Herausforderung an und kämpfst.
: Noch nie hast du dich mit etwas so Großem angelegt, und {B} neigt den Kopf, als hättest du ihm damit eine Ehre erwiesen. [k:B! mut+1]
> Du gehst geradewegs in die Wand aus Wasser hinein.
: Jedem von ihnen sagst du, was du damals nicht gesagt hast, und als du auf der anderen Seite wieder herauskommst, bist du nass bis auf die Haut und fühlst dich trotzdem leichter. [f:ruhe gnade+2 f:bestanden]
> <b3> Du überlässt {W} die Entscheidung.
: {W} sieht sich nach dir um, setzt sich dann mitten im Sturm einfach hin und wartet, und nachdem {B} es lange betrachtet hat, sagt es, dass ihm das genügt. [f:ruhe f:bestanden b+1]
> Du verspottest es, um es aus der Ruhe zu bringen.
: Das gelingt dir auch, denn die Wand aus Wasser stürzt ein, aber sie stürzt zuerst auf {W}, das noch immer vor dir steht. [bad gefahr k:B!]
# sage.5a a=5 if=w1 wo=d
Nur noch ein einziger Bolzen hält die Kette, und {B} sieht an euch vorbei nach draußen, dorthin, wo der Himmel ist. Wenn es geht, dann verschwindet mit ihm auch alles, was es {O} zweihundert Jahre lang gegeben hat, das milde Wetter ebenso wie der tiefe Brunnen.

„Sie werden uns dafür verfluchen“, sagt {A} und hat die Hand trotzdem schon auf dem Bolzen. „Hilfst du mir?“
> Du legst deine Hand auf {A.sein}e und löst mit {A.ihm} den Bolzen.
: Er fällt mit einem ganz leisen Klang zu Boden, und {B} erhebt sich. {A} sieht ihm nach, bis es nur noch ein Punkt am Himmel ist, und schließt dann zufrieden die Augen, um sie nicht mehr zu öffnen. [f:g tot:A gnade+2 mut+1 wf:frei]
> Du schlägst {B} einen Handel vor, bevor ihr es befreit.
: Es hört dir zu, bis du fertig bist, und dann nickt es. Es wird gehen, aber einmal im Jahr, wenn sie ihm Krüge bringen und keine Ketten, wird es wiederkommen. [f:g list+1 A+1 F:dank:A]
~A einen Weg gefunden hast, den in zweihundert Jahren keiner gesucht hat
> Du bittest {A}, den Bolzen dort zu lassen, wo er ist.
: „In {O} leben auch Kinder“, sagst du, und {A} zieht die Hand zurück. {B} legt den Kopf wieder auf den Stein, und das ist schlimmer, als wenn es geschrien hätte. [f:h A-3 F:rache:A s+6]
~A den Bolzen stecken gelassen hast
# sage.5b a=5 if=w2 wo=d
Der See hat sich wieder geglättet, und {B} beugt sich so weit zu dir herab, dass du dich selbst in seinem Auge siehst. Du hast bestanden, sagt es, oder du hast lange genug durchgehalten, was auf dasselbe hinausläuft, und deshalb darfst du dir eine einzige Sache wünschen.

Neben dir wagt {A} kaum zu atmen. Du denkst an {O} und an alle, die dort warten, aber du denkst auch an ein paar andere Dinge.
> Du bittest um das, weswegen ihr gekommen seid.
: So sei es, sagt es, und weit unten im Tal bleibt eine Wolke am Berg hängen, während {A} die Hände vor das Gesicht schlägt. [f:g gnade+1 A+3 F:dank:A]
~A um das gebeten hast, was {A.ihm} versprochen war
> Du fragst {B}, was es sich eigentlich selbst wünscht.
: Danach hat noch nie jemand gefragt, und so dauert es eine Weile, bis es zugibt, dass es manchmal gern Gesellschaft hätte. Die Wolke schickt es euch trotzdem. [f:g f:bandel gnade+2]
> Du wünschst dir etwas für dich selbst.
: Es erfüllt dir den Wunsch, ohne darüber zu urteilen, aber {A} spricht den ganzen Rückweg kein Wort mit dir, und über {O} bleibt der Himmel blau. [f:h i+stern s+5 A-3 F:rache:A]
~A am See an dich gedacht hast und nicht an {A.ihn}
# sage.6a a=6 if=f:g wo=o
Als du nach {O} zurückkommst, glänzt das Pflaster, und die Leute stehen in ihren Türen, als hätten sie seit Tagen dort auf dich gewartet. Wo früher das Steinbild war, wächst nun Gras, und davor steht ein Mädchen, das unbedingt etwas von dir wissen will.

Ihre Großmutter habe immer erzählt, {B} sei größer als die Kirche, sagt sie, und ob das denn wirklich stimme.
> „Es ist noch viel größer“, sagst du.
: Sie nickt, als hätte sie das schon immer gewusst, und an ihren festen Schuhen erkennst du, dass sie eines Tages selbst losgehen wird. [mut+1 i+feder]
> „Vor allem war es einsam“, sagst du.
: Darüber denkt sie sehr lange nach, und am nächsten Morgen steht dort, wo das Steinbild war, ein zweiter Krug mit einer Blume darin. [gnade+1 i+kristall]
> <f:bandel,platz> Du drehst dich um, weil du das Gefühl hast, dass euch jemand gefolgt ist.
: Am Ende der Straße steht {B} und bemüht sich, unauffällig auszusehen, was ihm überhaupt nicht gelingt. Manchmal, sagt es verlegen, hätte es eben gern Gesellschaft. [B+ alle+1]
# sage.6b a=6 if=!f:g wo=o
Wenn dich jemand nach {B} fragt, sagst du, dass die Lieder übertreiben, denn das ist die einfachste Antwort, und danach fragt niemand weiter. Die Kinder gehen enttäuscht nach Hause, und einer der Alten wischt den Staub so vorsichtig von dem Steinbild, als könnte es davon aufwachen.

In deinem Kopf ist noch immer der Platz, an dem du die Stimme gehört hast, und es ist dort seitdem sehr leise.
> Du setzt dich vor das Steinbild und bleibst eine Weile.
: Entschuldigen kannst du dich nicht, dafür fehlen dir die Worte, aber du bleibst, bis es dunkel ist, und das ist immerhin etwas. [gnade+1]
> Du erzählst deine Geschichte im Wirtshaus und lässt dich dafür einladen.
: Mit jedem Teller wird das Wesen ein Stück größer und du ein wenig mutiger, und gegen Mitternacht glaubst du die Geschichte beinahe selbst. [s+6 list+1]
> Du trinkst den letzten Krug, der noch vor dem Steinbild steht.
: Das Wasser schmeckt nach Eisen, und wenn man es genau nimmt, schmeckt es nach einer Kette. [F:geheim i+kette]
`);
})(typeof self !== 'undefined' ? self : globalThis);
