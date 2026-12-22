// Pokestory: Kapitelszenen, Teil 1 (Format siehe parse() in pokestory.js)
(function (root) {
  'use strict';
  (root.PS_ROH = root.PS_ROH || []).push(String.raw`
// ===== DIEBSTAHL =====
# dieb.1a a=1 wo=o
@ziel Finde {D} und den, der es sich geholt hat.
{A.titel} führt dich drei Treppen hinunter, ohne ein Wort. Die Tür der Kammer ist unversehrt, die beiden Schlösser auch. Drinnen steht ein Sockel aus schwarzem Stein, und auf dem Staub zeichnet sich ab, wo {D} seit hundert Jahren gelegen hat.

„Niemand außer mir kommt hier hinein“, sagt {A}. „Verstehst du, was die Leute morgen denken werden?“
> {A.ihm} glauben und den Auftrag annehmen
: {A} atmet aus, als hätte {A.er} seit gestern die Luft angehalten. „Dann beeil dich. Bis zum Markttag kann ich schweigen.“ [A+1 uhr+1]
~A geholfen hast, ohne Fragen zu stellen
> Fragen, wer sonst einen Schlüssel haben könnte
: „{V}“, sagt {A.er} zu schnell. „{V.Er} hat mir einmal die Tür aufgehalten. Einmal.“ [spur+1]
> Erst über die Bezahlung reden
: {A} zählt dir sechs Silberstücke in die Hand, einzeln. Bei jedem wird {A.sein} Blick kühler. [s+6 A-1]
# dieb.1b a=1 wo=o
@ziel Finde heraus, wie {D} aus einem Raum voller Menschen verschwinden konnte.
Das ganze Fest ist erstarrt. Auf dem Podest, vor zweihundert Gästen, liegt nur noch das rote Kissen. Der Trommler hat aufgehört, die Kinder flüstern, und {A.titel} steht mit ausgebreiteten Armen da, als könnte {A.er} {D} mit den Händen festhalten.

„Türen zu!“, ruft {A}. Dann sieht {A.er} dich an. „Du. Du bist fremd. Du hast hier keine Freunde, also auch keinen Grund zu lügen.“
> Den Saal absuchen, bevor jemand geht
: Du gehst durch die Reihen. Eine Hand zittert, sie gehört {V.titel}. In einer Mauerritze steckt {B.spur}. [spur+1 V-1]
> Die Türen öffnen lassen und beobachten, wer rennt
: Fast alle schlendern hinaus. Nur {V.titel} geht zu langsam, viel zu langsam. [list+1 f:v]
> Dich laut weigern, hier jemanden zu verdächtigen
: Ein Raunen geht durch den Saal. {A} presst die Lippen zusammen, aber zwei alte Frauen nicken dir zu. [gnade+1 A-1]
# dieb.2a a=2 wo=o
Du bist allein mit dem leeren Platz, an dem {D} lag. Je länger du hinsiehst, desto weniger passt zusammen. Kein Kratzer am Schloss. Kein Staub auf der Schwelle. Aber hoch oben, dicht unter der Decke, entdeckst du {B.spur}.

Kein Mensch reicht dort hinauf. Jedenfalls keiner ohne Hilfe.
> Hinaufklettern und genau nachsehen
: Oben führt ein Schacht nach draußen, kaum breiter als dein Arm. Hier war etwas Kleines, und es wusste, wohin es wollte. [spur+1]
>? <kraft> {W} die Wand abklopfen lassen
: Hinter dem dritten Stein klingt es hohl. Ein Gang, frisch benutzt, mit den Spuren zweier verschiedener Schuhe. [spur+2 b+1]
: Die halbe Wand kommt herunter. Bis der Staub sich legt, steht {A} in der Tür und sagt lange nichts. [A-1 uhr+1]
> Alles unverändert lassen und niemandem davon erzählen
: Wer zurückkommt, soll glauben, dass du nichts gesehen hast. [list+1 f:still]
# dieb.2b a=2 wo=o
{V.titel} öffnet erst beim dritten Klopfen. Im Zimmer dahinter ist gepackt worden, hastig: ein Bündel, zwei Paar Schuhe, das kleinere Paar für Füße, die hier nirgends zu sehen sind.

„Ich weiß, was {A} über mich sagt“, beginnt {V}, bevor du etwas gefragt hast. {V.Er} stellt sich zwischen dich und das Bündel.
> Nach den kleinen Schuhen fragen
: {V} wird weiß. „Sie gehören meiner Nichte. Sie ist … verreist.“ Das letzte Wort bricht {V.ihm} in der Mitte durch. [spur+1 f:kind]
> Dich setzen und schweigen, bis {V.er} redet
: Es dauert eine Kerze lang. „Wenn du etwas findest“, sagt {V} dann, „komm zuerst zu mir. Bitte.“ [V+1 gnade+1]
~V zugehört hast, als alle anderen schon Bescheid wussten
> <list> {W} das Bündel durchsuchen lassen, während du redest
: {W} ist zurück, bevor {V} den zweiten Satz beendet. Zwischen den Hemden lag ein Zettel mit einer Uhrzeit und einer Brücke. [spur+2 list+1]
# dieb.2c a=2 wo=o
Hinter den Fischständen gibt es einen Markt, der nur bei Regen öffnet. {G.titel} sitzt auf einer Kiste und schält einen Apfel in einem einzigen langen Streifen. Neben {G.ihm} liegt {G.mon} und verfolgt jede Bewegung deiner Hände.

„{D}?“, sagt {G}. „Schwierig zu verkaufen. Zu bekannt. Man müsste jemanden haben, der es unbedingt zurückwill.“ {G.Er} lächelt. „So jemanden wie dich.“
> <s5> Für eine Auskunft bezahlen
: Fünf Silberstücke verschwinden. „Wer es genommen hat, wollte kein Geld“, sagt {G}. „Er wollte einen Tausch.“ [s-5 spur+2]
> Dich als Käufer ausgeben
: {G} mustert deine Stiefel. „Käufer haben sauberere Sohlen. Aber die Idee gefällt mir.“ [list+1 G+1 spur+1]
> {G.ihm} sagen, dass du {G.ihn} im Auge behältst
: Der Apfelstreifen reißt. „Dann sieh gut hin“, sagt {G} leise. [G-1 mut+1]
~G {G.ihm} auf {G.sein}em eigenen Markt gedroht hast
# dieb.2d a=2 wo=o img=B
Du hast dich in einem Torbogen versteckt und wartest. Kurz nach Mitternacht bewegt sich etwas auf dem Dach gegenüber. {B}. {B.zeichen} Man sagt, es {B.tut}.

Im Maul trägt es ein Stück Stoff, das zu {D.dem} gehört haben muss. Es sieht genau zu dir herüber, und es läuft nicht weg.
> Ihm lautlos folgen
: Über vier Dächer, zwei Höfe und einen Kanal. Dann verschwindet es in einem Fenster. Du merkst dir das Haus. [spur+2]
> Dich zeigen und ihm etwas zu fressen hinlegen
: Es kommt nah genug, dass du die Narbe unter dem Fell siehst. Jemand hat es lange an einer Leine gehalten. [gnade+1 f:b]
> {W} losschicken, um es zu stellen
: {W} springt, und {B} dreht sich um. Es ist nicht erschrocken. Es hat darauf gewartet. [k:B]
# dieb.3a a=3 if=w1 wo=o
@ziel Entscheide, wem du hilfst, bevor der Tausch stattfindet.
{V} sitzt auf den Stufen vor {V.sein}em Haus, als hätte {V.er} dich erwartet. „Ich war es“, sagt {V.er}. „{B} hat {D} für mich geholt. Und ich würde es wieder tun.“

{V.Er} zieht eine Haarsträhne aus der Tasche, mit einem blauen Band. „{G} hat meine Nichte. Morgen früh an der alten Brücke tauschen wir. {D} gegen sie.“
> Versprechen, mit zur Brücke zu gehen
: {V} greift nach deiner Hand und hält sie viel zu fest. „Dann haben wir vielleicht eine Chance.“ [V+2 f:mit]
~V mitgegangen bist, als niemand sonst gekommen wäre
> {A} alles erzählen
: {A} hört zu, ohne zu blinzeln. „Dann sind wir morgen auch an der Brücke“, sagt {A.er}. „Mit zwanzig Leuten.“ [A+1 V-2 f:verraten]
~V verraten hast, um wen es wirklich ging
> Fragen, warum {V.er} niemanden um Hilfe gebeten hat
: „Das habe ich“, sagt {V}. „{A} hat gesagt, {D} sei mehr wert als ein Kind.“ [spur+1 A-1 f:mit]
# dieb.3b a=3 if=w2 wo=o
@ziel Finde heraus, was {A} wirklich verschweigt.
Der alte Steinmetz fährt mit dem Daumen über den Rand des Sockels. „Hier hat seit Jahren nichts gestanden“, sagt er. „Der Abdruck im Staub ist gemalt. Mit Ruß und Kleister. Saubere Arbeit.“

Hinter euch fällt etwas zu Boden. {A} steht in der Tür. Der Schlüsselbund liegt vor {A.sein}en Füßen, und {A.er} hebt ihn nicht auf.
> Schweigen und {A.ihn} selbst reden lassen
: „Vor sechs Jahren gab es keine Ernte“, sagt {A} endlich. „Ich habe {D} verkauft. Alle haben gegessen. Niemand hat gefragt, wovon.“ [spur+1 gnade+1]
> {A.ihm} die Lüge auf den Kopf zusagen
: „Ja“, sagt {A.er} nur. „Und jetzt suchen sie draußen einen Schuldigen, und ich habe ihnen {V} gegeben.“ [A-1 mut+1]
~A die Wahrheit ausgesprochen hast, vor der {A.er} sechs Jahre davongelaufen ist
> Den Steinmetz wegschicken und unter vier Augen verhandeln
: „Zwanzig Silberstücke“, sagt {A}, „und du hast nur einen leeren Sockel gesehen.“ Die ersten zehn liegen schon da. [s+10 list+1 f:geld]
# dieb.4a a=4 if=w1 wo=d img=G
Die alte Brücke hat kein Geländer mehr. {G} steht in der Mitte, das Mädchen vor sich, eine Hand auf {G.sein}er Schulter. {G.mon} geht am Rand auf und ab. {G.montut}, erzählt man sich.

„Leg {D} auf den Boden“, ruft {G}. „Dann geh zurück. Langsam.“ Das Wasser unter euch ist braun und sehr laut.
> Tun, was {G.er} sagt
: Du legst {D} ab. {G} lässt das Mädchen los und greift gleichzeitig nach dem Messer. Es war nie ein Tausch. [k:G! f:tausch]
> {W} ein Zeichen geben und angreifen
: {W} ist schneller als dein Gedanke. Das Mädchen duckt sich, als hätte es darauf gewartet. [k:G! mut+1]
> <wasser> {W} von unten kommen lassen
: Das Wasser hebt sich wie ein Rücken. {G} stolpert, das Mädchen rennt. Jetzt ist {G} allein und sehr wütend. [k:G! f:kindfrei b+1]
> Behaupten, dass die Brücke umstellt ist
: {G} lacht, sieht sich aber um. Der eine Blick reicht dem Mädchen, um {G.ihm} in die Hand zu beißen. [k:G! f:kindfrei list+1]
# dieb.4b a=4 if=w2 wo=o
Sie haben {V} aus dem Haus geholt. Auf dem Platz steht schon der Karren, und jemand hat ein Seil über den Balken geworfen. Hundert Menschen, die gestern noch zusammen getanzt haben, rufen jetzt dasselbe Wort.

{A} steht am Rand. {A.Er} müsste nur einen Satz sagen. {A.Er} sagt ihn nicht.
> Auf den Karren steigen und die Wahrheit rufen
: Dreimal musst du es rufen. Beim dritten Mal ist es still. Dann fliegt der erste Stein, und {G} schickt {G.mon} vor. [k:G! mut+1 f:gerufen]
> {W} das Seil durchtrennen lassen
: Das Seil fällt. {V} fällt auch, aber auf die Füße. {G}, bis eben die lauteste Stimme von allen, pfeift {G.mon} herbei. [k:G! f:frei]
> <geist> {W} die Menge beruhigen lassen
: Die Rufe werden zu Murmeln, das Murmeln zu Gähnen. Nur {G} bleibt wach und lässt {G.mon} von der Leine. [k:G b+1 f:frei]
> Abwarten, ob {A} doch noch etwas sagt
: {A} sieht dich an. Dann sieht {A.er} weg. {V} schreit, als das Seil sich spannt. Du kommst fast zu spät. [bad k:G! f:frei]
# dieb.5a a=5 if=w1 wo=o
{D} liegt auf dem Tisch zwischen euch. {A} hat die Hände daneben gelegt, nicht darauf. Draußen warten die Leute. {V} sitzt mit dem Mädchen in der Ecke und wartet darauf, was du sagen wirst.

„Jemand muss es gestohlen haben“, sagt {A}. „Das Gesetz kennt nur eine Strafe. Du warst dabei. Sag mir, wer es war.“
> „{V}. Und du weißt genau, warum.“
: {V} nickt, als hätte {V.er} es nicht anders gewollt. {A} unterschreibt, ohne hinzusehen. Das Mädchen lässt {V.sein}e Hand nicht los. [f:h A+1 V-3 F:rache:V]
~V die Wahrheit gesagt hast, als eine Lüge gereicht hätte
> „{G}. Ganz allein.“
: {A} sieht dich lange an. {A.Er} weiß es. „So schreibe ich es auf“, sagt {A.er}. {V} fängt an zu weinen, ohne ein Geräusch. [f:g V+2 list+1 F:dank:V]
~V für {V.ihn} gelogen hast
> „Du. Du hast ein Kind für {D} aufgegeben.“
: Vor der Tür wird es still, denn sie haben jedes Wort gehört. {A} nimmt langsam das Amt von der Brust und legt es neben {D}. [f:g A-3 mut+1 F:rache:A]
~A {A.ihn} vor der ganzen Stadt beschuldigt hast
# dieb.5b a=5 if=w2 wo=o
Die Leute von {O} stehen um dich herum. Jemand hat die Fackeln heruntergebrannt, und in dem kleinen Licht sieht jeder müde aus. „Also“, sagt eine Frau. „Wo ist {D}?“

{A} schließt die Augen. Wenn sie erfahren, dass es seit sechs Jahren fort ist, verlieren sie den Stolz, von dem dieser Ort lebt. Und {A} vielleicht den Kopf.
> Alles erzählen, auch vom Hungerjahr
: Du erzählst es langsam. Am Ende sagt niemand etwas. Dann legt die Frau ein halbes Brot vor {A.sein}e Füße. [f:g gnade+1 A+2 F:dank:A]
~A so davon erzählt hast, dass sie es verstehen konnten
> Sagen, {D} sei für immer in der Schlucht verloren
: Sie glauben dir, weil sie wollen. In einem Jahr werden sie Lieder darüber singen. {A} sieht dich an wie einen Gläubiger. [f:g list+1 F:schuld:A]
> {A} den Leuten überlassen
: Du trittst zur Seite. Der Kreis schließt sich. Du hörst {A.sein}e Stimme noch einmal, dann nur noch die anderen. [f:h tot:A gnade-1 s+4]
# dieb.6a a=6 if=f:g wo=o
Am Morgen ist {O} beinahe wieder ein gewöhnlicher Ort. Jemand fegt. Jemand streitet über Fischpreise. Auf der Mauer am Tor sitzt {B} und beobachtet dich. Man sagt noch immer, es {B.tut}. Heute sitzt es nur da.

Eine Hand zupft an deinem Ärmel. „Das ist für dich“, sagt jemand und legt etwas Kleines, Eingewickeltes hinein.
> Es auspacken
: Ein Dietrich aus Bein, sorgfältig geölt. „Falls du einmal eine Tür triffst, die lügt“, sagt die Stimme. [i+dietrich]
> <platz> {B} auf der Mauer Platz machen, neben dir
: Es überlegt so lange, dass du schon gehen willst. Dann springt es herunter und geht mit, einen Schritt voraus. [B+ gnade+1]
> Weitergehen, bevor sich jemand bedankt
: Dank ist auch eine Kette. Hinter dir schlägt die Glocke, und zum ersten Mal klingt sie nicht wie eine Warnung. [wf:dieb_gut mut+1]
# dieb.6b a=6 if=!f:g wo=o
Man grüßt dich, als du durch {O} gehst. Man grüßt dich so, wie man einen Hund grüßt, der schon einmal gebissen hat. Vor einem Haus stehen zwei Paar Schuhe, und niemand holt sie herein.

Auf der letzten Stufe vor dem Tor liegt eine Blume. Du kannst nicht sagen, für wen.
> Die Schuhe ins Haus stellen
: Drinnen ist der Tisch noch gedeckt. Du stellst die Schuhe ans Feuer, das nicht brennt, und schließt leise die Tür. [gnade+1]
> Deinen Lohn holen und gehen
: Acht Silberstücke. Der Schreiber zählt laut, damit es alle hören. [s+8 F:geheim]
> Dem Ort einen letzten langen Blick gönnen
: Du willst dir merken, wie Recht aussieht, wenn es fertig ist. Es sieht aus wie jeder andere Morgen. [i+ring list+1]

// ===== VERSCHWUNDENE =====
# versch.1a a=1 wo=o
@ziel Finde heraus, wohin die Leute von {O} nachts gehen.
Neun Betten in neun Häusern, alle noch warm, als man sie fand. Keine Tür war aufgebrochen. In jeder Kammer stand das Fenster offen, und auf jedem Fensterbrett lag {B.spur}.

„Meine Schwester war die Letzte“, sagt {A.titel}. „Sie hat im Schlaf gelächelt. Ich habe es gesehen und bin wieder ins Bett gegangen.“
> Heute Nacht in ihrer Kammer wachen
: Du setzt dich auf den Stuhl neben dem leeren Bett. {A} bringt dir eine Decke und bleibt in der Tür stehen, bis es dunkel ist. [A+1 f:wache]
~A in ihrer Kammer gewacht hast
> Fragen, was die neun gemeinsam hatten
: {A} will schon den Kopf schütteln. Dann zählt {A.er} noch einmal an den Fingern ab. „Sie waren alle unglücklich“, sagt {A.er} langsam. [spur+1]
> Verlangen, dass heute alle Fenster vernagelt werden
: Die Hämmer schlagen bis in den Abend. Es klingt, als baute die Stadt ihren eigenen Sarg. [uhr+1 mut+1]
# versch.1b a=1 wo=o
@ziel Bring jemanden zurück, der gegangen ist.
Ein Kind steht mitten auf der Straße und hält ein Paar Schlittschuhe. „Hast du meinen Vater gesehen?“, fragt es jeden, der vorbeikommt. Alle gehen schneller.

{A.titel} nimmt dich am Arm. „Das ist das elfte Kind, das fragt“, sagt {A.er}. „Jede Nacht einer. Und wir haben angefangen, so zu tun, als wären sie nie hier gewesen.“
> Dem Kind versprechen, dass du ihn findest
: Es nickt ernst und gibt dir einen der Schlittschuhe. „Den anderen kriegst du, wenn er da ist.“ [gnade+1 f:kind]
> {A} fragen, wer als Erstes angefangen hat zu schweigen
: „{V}“, sagt {A}. „{V.Er} hat das Haus des Ersten noch am selben Tag ausgeräumt.“ [spur+1 V-1]
> Dir die Stelle zeigen lassen, an der die Spuren enden
: Barfüßige Abdrücke, elf verschiedene, alle in dieselbe Richtung. Am Waldrand hören sie auf, als hätte jemand sie hochgehoben. [spur+1 uhr+1]
# versch.2a a=2 wo=o
Gegen drei Uhr morgens geht die erste Tür auf. Eine Frau tritt heraus, im Nachthemd, die Augen offen und leer. Hinter ihr noch jemand. Sie gehen im Gleichschritt, und ihre Lippen bewegen sich zu einem Lied, das du nicht hörst.

{W} hört es. {W} macht einen Schritt in dieselbe Richtung.
> {W} festhalten
: Du legst beide Arme um {W} und hältst, bis das Zittern aufhört. Die Frau ist da schon hinter der letzten Laterne verschwunden. [b+1 uhr+1]
> Der Frau folgen, mit Wachs in den Ohren
: Sie führt dich bis zu einer Lichtung, auf der das Gras flach liegt wie unter Tanzenden. Dann ist sie fort. [spur+2]
> Sie bei den Schultern packen und wecken
: Sie wacht auf und schreit, und das Schlimmste daran ist, dass sie enttäuscht klingt. [spur+1 gnade-1 f:geweckt]
# versch.2b a=2 wo=o
In der Kammer des ersten Verschwundenen fehlt nichts, sagt {V}. Du siehst dich trotzdem um. Der Spiegel ist mit einem Tuch verhängt. Unter dem Bett liegt ein Buch, in dem jede Seite dasselbe Bild zeigt: ein Haus mit neun Fenstern, und in jedem Fenster brennt Licht.

Auf der letzten Seite sind es zehn.
> Das Buch mitnehmen
: Es ist schwerer, als es aussieht. {V} streckt die Hand danach aus und lässt sie dann wieder sinken. [i+buch spur+1]
> Das Tuch vom Spiegel ziehen
: Du siehst dich selbst, und hinter dir ein Haus mit neun Fenstern. Als du dich umdrehst, steht dort nur {V}. [spur+1 f:spiegel]
> {V} fragen, wer das Haus gebaut hat
: „Das gibt es nicht“, sagt {V}. Dann, nach einer langen Pause: „Nicht mehr.“ [V-1 spur+1]
# versch.2c a=2 wo=d
Die Holzfäller haben im Wald eine Tür gefunden. Nur eine Tür, ohne Haus, aufrecht zwischen zwei Buchen. Sie ist neu gestrichen. Durch das Schlüsselloch fällt ein warmes Licht auf den Schnee, obwohl dahinter nur Bäume stehen.

„Gestern stand sie noch weiter weg vom Dorf“, sagt der Älteste.
> Durch das Schlüsselloch sehen
: Ein Tisch, an dem gegessen und gelacht wird. Alle Stühle sind besetzt, bis auf einen. Auf der Lehne steht dein Name. [spur+2 f:stuhl]
> Anklopfen
: Drinnen wird es still. Dann sagt eine freundliche Stimme: „Du bist noch nicht dran, {N}.“ [spur+1 uhr+1]
> <licht> {W} die Tür verbrennen lassen
: Die Farbe wirft Blasen, das Holz bleibt unversehrt. Aber weit entfernt schreit jemand auf, und es ist kein Mensch. [spur+1 mut+1 f:zorn]
# versch.2d a=2 wo=o img=B
Es sitzt auf dem Dach des Brunnenhauses, als wäre es immer dort gewesen. {B}. {B.zeichen} Die Leute sagen, es {B.tut}.

Heute Nacht hat es ein Lied im Gepäck. Unter ihm öffnet sich ein Fenster, dann noch eines. Es sieht traurig aus, wie jemand, der eine Arbeit tut, um die er nicht gebeten hat.
> Ihm zuhören, statt es zu verjagen
: Das Lied erzählt von einem Schlaf, der unterbrochen wurde. Von einer Schaufel. Von einem Versprechen. [spur+2 f:b gnade+1]
> {W} den Weg versperren lassen
: {W} springt auf das Dach. Das Lied bricht ab, und in allen Häusern beginnen die Leute gleichzeitig zu weinen. [k:B]
> <i:floete> Auf der Knochenflöte antworten
: Drei Töne. Beim dritten verstummt {B}, legt den Kopf schief und lässt etwas fallen: einen Schlüssel, noch feucht von Erde. [spur+2 i+schluessel f:b]
# versch.3a a=3 if=w1 wo=d
@ziel Entscheide, ob jemand das Recht hat, einfach zu gehen.
Hinter dem Moor, wo kein Weg mehr eingezeichnet ist, stehen neun Hütten. Rauch steigt auf. Eine Frau hängt Wäsche auf und singt dabei. Als sie dich sieht, lässt sie das Laken fallen.

„Hat {A} dich geschickt?“, fragt sie. Hinter ihr treten die anderen heraus. Niemand ist gefesselt. Niemand schläft. „Sag {A.ihm}, wir sind tot. Bitte. Es ist das Netteste, was du für uns tun kannst.“
> Fragen, wovor sie geflohen sind
: Sie krempelt den Ärmel hoch. Die Narben bilden Zahlen. „In {O} schuldet jeder {A} etwas“, sagt sie. „Meine Kinder schuldeten schon, bevor sie sprechen konnten.“ [spur+2 A-1]
> Ihnen sagen, dass zu Hause Kinder auf sie warten
: Ein Mann setzt sich hin, als hätten ihm die Knie versagt. „Ich wollte sie nachholen“, sagt er. „Jede Nacht wollte ich sie nachholen.“ [f:kinder gnade+1]
> Dich umsehen, wer hier alles aufgebaut hat
: {V} tritt aus der letzten Hütte, Sägespäne im Haar. „Ich habe die Betten ausgeräumt“, sagt {V.er}, „damit niemand sucht.“ [V+1 spur+1]
# versch.3b a=3 if=w2 wo=d
@ziel Lass {B} wieder schlafen, bevor niemand mehr übrig ist.
Du findest das Loch unter der alten Eiche. Es ist frisch, die Ränder sind noch scharf. Unten liegt eine zerbrochene Steinplatte, und darunter war Platz für etwas, das sehr lange geschlafen hat.

{V} sitzt am Rand, die Schaufel über den Knien. „Es hieß, dort unten läge Silber“, sagt {V.er}. „Ich habe nur seine Augen gesehen. Seitdem singt es. Es sucht jemanden, der es wieder zudeckt.“
> Fragen, warum es dann die Leute holt
: „Weil es friert“, flüstert {V}. „Es legt sie um sich herum. Wie Decken.“ [spur+1]
> {V.ihm} die Schaufel wegnehmen, bevor {V.er} sich etwas antut
: {V} lässt los, Finger für Finger. „Neun Leute“, sagt {V.er}. „Neun, für nichts als Steine.“ [V+2 gnade+1]
~V {V.ihm} die Schaufel aus der Hand genommen hast
> {V.ihm} sagen, dass {V.er} das wieder gutmachen wird
: {V} steht auf. Es sieht aus, als müsste {V.er} dafür erst jeden Knochen einzeln fragen. „Sag mir nur, wie.“ [f:helfer mut+1]
# versch.4a a=4 if=w1 wo=d img=G
{A} ist dir gefolgt. Natürlich ist {A.er} das. Zwischen den Bäumen stehen Fackeln, und vorne geht {G} mit {G.mon} an der Seite. {G.Er} wird für solche Dinge bezahlt.

„Neun Schuldner“, liest {A} von einer Liste. „Vier Jahre Rückstand. Ihr kommt jetzt nach Hause.“ Die Frau mit der Wäsche stellt sich vor die Kinder, die inzwischen da sind. Sie hat nur eine Wäscheklammer in der Hand.
> Dich neben sie stellen
: Einer nach dem anderen treten die Leute hinter dich. {G} seufzt und löst die Leine. [k:G! mut+1 f:h2]
> {A} anbieten, die Schulden abzuarbeiten
: „Neun Leute, vier Jahre?“ {A} lacht. „So lange lebst du nicht.“ {A.Er} winkt {G} nach vorn. [k:G! gnade+1]
> <spur3> {A} die gefälschten Zahlen auf der Liste vorrechnen
: Du liest laut vor. Jede Schuld ist dreimal gezählt. {G} bleibt stehen. „Mich hast du nach derselben Liste bezahlt“, sagt {G.er} langsam. [f:frei G+2 list+1]
> Die Leute wegschicken und den Weg halten
: Sie rennen. Du hörst sie noch lange. {G.mon} lässt sich Zeit, denn vor {G.mon} stehst nur du. [k:G!]
# versch.4b a=4 if=w2 wo=d img=B
In der Grube ist es warm. Alle liegen dort, dicht an dicht, und in ihrer Mitte {B}. Es hebt den Kopf. Die Schlafenden heben gleichzeitig den Kopf, mit geschlossenen Augen.

Das Lied beginnt wieder. Es ist das schönste, das du je gehört hast. Es handelt davon, wie müde du bist. {W} legt sich langsam hin.
> Dir auf die Zunge beißen und singen, egal was
: Du singst ein Trinklied, falsch und laut. {W} reißt die Augen auf. {B} auch, und es ist nicht erfreut. [k:B! mut+1]
> <heil> {W} sich zu {B} legen lassen
: {W} drückt sich an die kalte Flanke. {B} hält inne. Zum ersten Mal seit Wochen singt es nicht. [f:warm f:ruhe b+1]
> Die Schlafenden aus der Grube ziehen
: Drei hast du oben, als {B} begreift, was du tust. Es verliert gerade seine Decken. [k:B! f:drei]
> Nur kurz die Augen schließen
: Nur kurz. Als du sie öffnest, liegt {W} unter allen anderen, und du brauchst viel zu lange, um es zu finden. [bad gefahr]
# versch.5a a=5 if=w1 wo=o
In {O} warten die, die zurückgelassen wurden. Sie stehen vor dem Tor, manche mit Blumen, einige mit Stöcken. „Und?“, fragt ein alter Mann. „Leben sie?“

Hinter dem Moor bauen neun Familien gerade ein zehntes Haus, für alle Fälle. Du hast ihnen nichts versprochen. Sie haben dich nur angesehen.
> „Sie sind tot. Hört auf zu suchen.“
: Der alte Mann nickt sehr lange. Nachts siehst du, wie er mit einem Bündel zum Moor geht. Er hat dich verstanden. [f:g list+1 F:geheim]
> „Sie leben. Und sie kommen nicht zurück, solange hier jemand Listen führt.“
: Alle drehen sich zu {A.sein}em Haus um. Es ist kein Aufstand. Es ist nur eine sehr lange, sehr stille Reihe vor {A.sein}er Tür. [f:g A-3 mut+1 F:rache:A]
~A ihnen gesagt hast, warum die Leute gegangen sind
> Den Weg zu den Hütten verraten
: Noch vor dem Abend brechen sie auf. Manche wollen umarmen, andere abrechnen. Du bleibst nicht, um es zu sehen. [f:h s+6 A+2]
# versch.5b a=5 if=w2 wo=d
Die Schlafenden sind wach und zittern vor Kälte und Scham. {B} liegt allein in der Grube. Es singt nicht mehr. Es sieht nur nach oben, dorthin, wo früher die Steinplatte war.

„Es kann nichts dafür“, sagt {V} leise. „Ich habe es geweckt.“ {A} hat schon Öl und Fackeln holen lassen.
> Die Platte mit allen zusammen wieder auflegen
: Es braucht zwölf Leute und {W}. Als der Stein sitzt, klingt aus der Tiefe ein letzter Ton, tief und zufrieden. [f:g gnade+1 alle+1 A+1]
> Bei ihm bleiben, bis es von selbst einschläft
: Du erzählst ihm die ganze Nacht Geschichten. Gegen Morgen atmet es wie ein Kind. {V} schaufelt die Erde darüber, Hand für Hand. [f:g V+1 F:dank:V b+1]
~V die ganze Nacht mit {V.ihm} an der Grube gesessen hast
> {A} die Fackeln werfen lassen
: Es wehrt sich nicht. Das ist das Schlimmste. In dieser Nacht schläft in {O} niemand, und diesmal liegt es nicht am Lied. [f:h gnade-2 A+1]
# versch.6a a=6 if=f:g wo=o
Am letzten Abend stellen sie in {O} Stühle auf die Straße. Es ist kein Fest. Es ist nur so, dass gerade niemand allein in seinem Haus sein will. Ein Kind übt auf trockenen Pflastersteinen, mit nur einem Schlittschuh.

Als du vorbeigehst, rückt jemand zur Seite. Der freie Stuhl hat keinen Namen auf der Lehne.
> Dich setzen
: Du bleibst, bis die letzte Laterne ausgeht. {W} schläft auf deinen Füßen. Es ist lange her, dass du an nichts gedacht hast. [hh alle+1]
> Dem Kind den anderen Schlittschuh geben
: „Dann kann ich jetzt beide“, stellt es fest, und fällt sofort hin, und lacht. [gnade+1 i+laterne]
> <f:b,platz> Zum Brunnenhaus hinaufsehen
: Dort oben sitzt {B}. Es singt nicht. Als du losgehst, geht es mit, über die Dächer, bis die Dächer aufhören. [B+]
# versch.6b a=6 if=!f:g wo=o
{O} ist wieder vollzählig, sagt {A}. {A.Er} hat es ausrechnen lassen. Trotzdem lassen die Leute nachts jetzt eine Kerze brennen, und morgens zählen sie zuerst die Betten und dann die Kinder.

In deinem Zimmer steht das Fenster offen. Du hattest es geschlossen.
> Es wieder schließen
: Auf dem Sims liegt ein kleines Licht aus Papier, noch warm. Jemand wollte, dass du es siehst. [F:geheim i+maske]
> Hinaussehen und warten
: Unten steht niemand. Aber für einen Moment riecht die Nacht nach Wäsche und fremdem Rauch, und du schämst dich. [gnade+1]
> Noch in dieser Nacht weiterziehen
: Du gehst barfuß bis zum Tor, damit dich niemand hört. Erst draußen fällt dir auf, wie das aussehen muss. [list+1 s+3]

// ===== FLUCH =====
# fluch.1a a=1 wo=o
@ziel Finde heraus, womit sich {O} den Fluch verdient hat.
{X.satz} {X.folge}

{A.titel} erwartet dich hinter verschlossenen Läden. „Seit dem Gründungstag“, sagt {A.er}. „Genau zweihundert Jahre. Auf den Tag.“ {A.Er} schiebt dir ein Kästchen zu, in dem nichts liegt als ein Stück verkohltes Pergament. „Das kam am selben Morgen. Es ist unsere eigene Handschrift.“
> Das Pergament gegen das Licht halten
: Drei Wörter sind noch zu lesen: „Wort“, „bricht“ und „{B}“. {A} setzt sich sehr langsam hin. [spur+1]
> Fragen, was {A.er} selbst glaubt
: „Dass wir es verdient haben“, sagt {A}. „Ich weiß nur nicht, wofür. Das ist das Schlimmste daran.“ [A+1 gnade+1]
~A gefragt hast, was {A.er} glaubt, und nicht, was {A.er} bezahlt
> Sagen, dass Flüche meistens Menschen sind
: „Dann find ihn“, sagt {A}. In {A.sein}er Stimme liegt etwas, das wie Hoffnung aussieht und keine ist. [mut+1 uhr+1]
# fluch.1b a=1 wo=o
@ziel Brich den Fluch, bevor {O} an ihm zerbricht.
Am Tor hängt ein Schild: Kein Zutritt. Darunter hat jemand mit Kreide geschrieben: Kein Ausgang. {X.satz}

{X.zeichen} {A.titel} ist der erste Mensch, der dir in die Augen sieht. „Du bist hereingekommen“, sagt {A.er}. „Dann gilt es ab heute Nacht auch für dich.“
> Es an dir selbst prüfen
: Du wartest bis Mitternacht. Dann spürst du es kommen, leise, wie Wasser unter einer Tür. {A} hatte recht. [spur+1 uhr+1 mut+1]
> Fragen, wer hier am wenigsten darunter leidet
: {A} denkt nach, und du siehst, wie {A.ihm} der Gedanke missfällt. „{V}“, sagt {A.er}. „{V.Er} hat sich nie beklagt.“ [spur+1 V-1]
> Versuchen, sofort wieder zu gehen
: Die Straße führt vom Tor weg, dreht sich hinter der ersten Kurve und endet am Tor. {A} hat dort auf dich gewartet. [list+1 uhr+1]
# fluch.2a a=2 wo=o
Im Archiv fehlt ein Jahr. Nicht ein Band, sondern ein ganzes Regalfach, sauber ausgeräumt und abgestaubt. {X.zeichen}

{V.titel} arbeitet drei Tische weiter und hat seit einer Stunde keine Seite umgeblättert. An {V.sein}em Ärmel klebt derselbe Staub wie auf dem leeren Brett.
> {V} ansprechen, als wüsstest du alles
: „Ich habe sie verbrannt“, sagt {V}, bevor du fertig bist. „Nur die Namen. Die Kinder sollen nicht wissen, von wem sie abstammen.“ [spur+2 list+1]
> Das leere Brett untersuchen
: Ganz hinten klemmt ein Zettel, den das Feuer verpasst hat. Eine Zeichnung von {B} und daneben: „Es hat sein Wort gehalten.“ [spur+1]
> Bis Ladenschluss bleiben und {V.ihm} heimlich folgen
: {V} geht zum Friedhof und spricht mit einem Stein ohne Namen. {V.Er} entschuldigt sich. [spur+1 V+1]
# fluch.2b a=2 wo=o
Die alte Totengräberin ist die Einzige, die arbeitet, als wäre nichts. „Alle fragen, wie man es loswird“, sagt sie und stützt sich auf den Spaten. „Keiner fragt, wen es mal beschützt hat.“

Sie zeigt auf ein Grab, das älter ist als die Stadtmauer. Der Hügel ist frisch bepflanzt. „Jede Woche. Seit zweihundert Jahren. Und nie sehe ich, von wem.“
> Nachts am Grab warten
: Es kommt lautlos. {B}, mit einer Blume im Maul. Es legt sie ab, glättet die Erde und geht, ohne dich zu beachten. [spur+2 f:b]
> Fragen, wer darin liegt
: „Das Mädchen, dem sie es versprochen haben“, sagt sie. „Was? Das haben sie natürlich vergessen.“ [spur+1]
> <geist> {W} am Grab lauschen lassen
: {W} legt den Kopf auf die Erde. Als es aufsteht, geht es ohne Zögern zum Rathaus und kratzt an der Kellertür. [spur+2 b+1]
# fluch.2c a=2 wo=o
Vor dem Brunnen hat sich eine Menge gebildet. In der Mitte steht {G.titel} auf einer Kiste und verkauft Fläschchen. „Ein Schluck, und der Fluch sieht an euch vorbei!“ {G.mon} geht mit einem Hut herum, und der Hut ist fast voll.

Eine Mutter zählt ihre letzten Münzen in der Hand.
> Einen Schluck nehmen und laut sagen, wonach es schmeckt
: „Brunnenwasser“, sagst du. „Mit Zucker.“ {G} lächelt weiter, aber {G.sein}e Augen nicht mehr. [G-2 gnade+1 mut+1]
~G {G.ihm} auf offener Straße das Geschäft verdorben hast
> Der Mutter ihre Münzen aus eigener Tasche ersetzen
: Sie versteht erst nicht. Dann drückt sie dir das Fläschchen in die Hand, als wäre es wirklich etwas wert. [s-3 gnade+1 i+gegengift]
> {G.ihm} einen Anteil abpressen
: „Halbe-halbe“, flüsterst du. {G} schnaubt beinahe anerkennend. Der Hut ist schwerer, als er aussah. [s+5 list+1 G+1 gnade-1]
# fluch.2d a=2 wo=d img=B
Eine Meile vor der Mauer steht ein Kreis aus Steinen, von dem in {O} niemand gern redet. In der Mitte wartet {B}. {B.zeichen} Man sagt, es {B.tut}.

Vor ihm liegt eine Schüssel, blank geleckt, uralt. Es sieht erst in die Schüssel und dann zu dir. Es ist die Geste von jemandem, der sehr geduldig war.
> Etwas aus deinem Proviant hineinlegen
: Es frisst nicht. Es senkt nur den Kopf, bis er fast den Boden berührt. Irgendwo in {O} hört für eine Stunde alles Unglück auf. [spur+2 f:b gnade+1]
> Fragen, was man ihm schuldet
: Es kratzt eine Linie in den Boden, dann noch eine, dann zweihundert. Du hörst irgendwann auf zu zählen. [spur+2]
> Verlangen, dass es den Fluch zurücknimmt
: Es steht auf. Es ist größer, als es im Liegen aussah. [k:B mut+1]
# fluch.3a a=3 if=w1 wo=o
@ziel Entscheide, wer ein zweihundert Jahre altes Wort einlöst.
Unter dem Rathaus liegt die Gründungsurkunde, nicht verbrannt, nur vergessen. {A} liest laut vor, und mit jeder Zeile wird {A.sein}e Stimme leiser. {O} hatte im ersten Winter keine Chance. {B} trug sie hindurch. Dafür sollte es jedes Jahr einen Platz am Tisch bekommen und einen Namen.

„Das war alles?“, sagt {A}. „Ein Stuhl und ein Name? Und wir haben nicht einmal das getan?“
> „Dann tut es jetzt.“
: {A} lacht kurz und hört erschrocken wieder auf. „Ja“, sagt {A.er}. „Ja. Warum hat das zweihundert Jahre lang keiner gesagt?“ [A+1 gnade+1 f:tisch]
> Fragen, wer es absichtlich vergessen hat
: Am Rand steht eine zweite Handschrift: „Zu teuer. Streichen.“ Darunter {A.sein} Familienname. [spur+1 A-1 f:schuld]
> Die Urkunde an dich nehmen
: „Das bleibt hier“, sagt {A}. Du hast sie schon eingesteckt. [i+urkunde list+1]
# fluch.3b a=3 if=w2 wo=d
@ziel Finde heraus, was schlimmer ist: der Fluch oder das, was er aufhält.
Der Kreis aus Steinen ist kein Altar. Er ist ein Deckel. Du legst das Ohr auf den Boden und hörst, tief unten, etwas atmen, das keine Eile hat.

{V} steht hinter dir. „Jetzt weißt du es“, sagt {V.er}. „{B} hält das da unten im Schlaf. Es braucht dafür etwas von uns. Ein bisschen Schatten, ein bisschen Schlaf, ein bisschen Wärme. Es war immer so wenig, dass es keiner gemerkt hat. Aber es wird schwächer.“
> Fragen, warum {V.er} das niemandem gesagt hat
: „Weil sie {B} dann töten würden“, sagt {V}. „Und danach hätten sie eine sehr kurze Nacht.“ [V+1 spur+1]
~V {V.ihm} geglaubt hast, als sie {V.ihn} für verrückt hielten
> Selbst durch den Spalt nach unten sehen
: Ein Auge sieht zurück. Du brauchst eine Weile, um zu verstehen, dass das, was du für die Höhle hieltest, die Pupille ist. [mut+1 spur+1]
> Vorschlagen, die Stadt zu räumen
: „Wohin?“, fragt {V}. „Das Ding unter uns ist größer als das Land, das du kennst.“ [gnade+1 uhr+1]
# fluch.4a a=4 if=w1 wo=o
Der Tisch ist gedeckt, zweihundert Plätze, die ganze Straße hinunter. Ein Stuhl steht leer am Kopfende. Da tritt {G} vor, mit einer Gruppe, die nicht zum Essen gekommen ist. „Ihr wollt euch vor einem Tier verbeugen?“, ruft {G.er}. „Ich habe eine bessere Lösung.“

{G.mon} schleift eine Kette hinter sich her. Am Ende der Straße erscheint {B}. Es hat sich tatsächlich eingeladen gefühlt.
> Dich zwischen {G} und {B} stellen
: „Aus dem Weg“, sagt {G}. Du nimmst dir ein Stück Brot vom Tisch und bleibst. [k:G! mut+1 f:tisch]
> Die Leute an den Tisch bitten, ganz ruhig
: Einer setzt sich. Dann zehn. {G} steht plötzlich zwischen lauter Leuten, die Suppe weiterreichen. {G.Er} wird sehr laut. [k:G gnade+1 f:tisch]
> <klang> {W} singen lassen
: Jemand kennt das Lied. Dann kennen es alle. {G.mon} lässt die Kette fallen, bevor {G} es merkt. [f:tisch f:ruhe b+1 G-1]
> {G} machen lassen und sehen, was passiert
: Die Kette schnellt vor. {B} schreit, und jedes Fenster in {O} zerspringt. {W} steht zu nah. [bad gefahr k:B!]
# fluch.4b a=4 if=w2 wo=d
Die Erde bebt so, dass die Vögel nicht mehr landen wollen. {B} liegt auf dem Steinkreis, die Glieder ausgestreckt, als wollte es den Boden mit dem eigenen Leib festhalten. Durch die Ritzen dringt schwarzer Dampf.

Auf der Straße kommen Leute mit Speeren, angeführt von {G}. Sie wollen den Fluch beenden. Sie haben keine Ahnung, wie gut ihnen das gelingen würde.
> {G} aufhalten, um jeden Preis
: „Ein Freund des Ungeheuers“, stellt {G} fest und nickt {G.mon} zu. Hinter dir wird der Dampf dichter. [k:G! mut+1]
> {G} den Spalt zeigen
: {G.Er} beugt sich darüber. Als {G.er} sich aufrichtet, sind {G.sein}e Haare an den Schläfen weiß. „Sagt mir, was ich halten soll“, flüstert {G.er}. [f:helfer G+2 spur+1]
~G {G.ihm} gezeigt hast, was darunter lag
> {B} mit {W} zusammen festhalten
: {W} legt sich neben {B}. Es fühlt sich an, als trüge man ein Haus. {W} gibt nicht nach. [v+1 b+1 f:gehalten]
> <i:kreide> Den Kreis mit Bannkreide erneuern
: Du rennst dreimal um den Kreis, bis nur noch Staub zwischen deinen Fingern ist. Die Linie glüht auf und hält. [i- f:gehalten f:helfer]
# fluch.5a a=5 if=w1 wo=o
{B} steht vor dem leeren Stuhl. Zweihundert Menschen halten den Atem an. Es fehlt nur noch der Name. So steht es in der Urkunde: ein Platz und ein Name, gegeben von jemandem, der es ernst meint.

{A} sieht zu dir. „Ich kann das nicht“, flüstert {A.er}. „Meine Familie hat es gestrichen. Du musst es sagen.“
> Ihm den Namen der Stadt geben
: „{O}“, sagst du. {B} setzt sich. Es ist so still, dass man die Kerzen hört. Dann ist es, als würde ein Knoten aufgehen. [f:g gnade+1 A+1 F:dank:A]
~A dem Wesen am Tisch einen Namen gegeben hast
> {A} den Namen geben lassen, auch wenn es schwerfällt
: Es dauert. „Großmutter“, sagt {A} endlich, und niemand lacht. {B} legt den Kopf auf den Tisch. [f:g A+2 F:dank:A]
~A {A.ihn} dazu gebracht hast, es selbst zu sagen
> Verlangen, dass es zuerst den Fluch löst
: {B} sieht dich an, dann den Stuhl. Der Fluch löst sich. Aber es setzt sich nicht, und es kommt nie wieder. [f:h list+1]
# fluch.5b a=5 if=w2 wo=d
„Es braucht jemanden, der bleibt“, sagt {V}. „{B} schafft es nicht mehr allein.“ Unter euch atmet das Ding, und du könntest schwören, dass es zuhört.

{V} hat schon die Jacke ausgezogen und ordentlich zusammengelegt. „Ich bin alt genug“, sagt {V.er}. „Ich will nur, dass es jemand weiß.“
> {V} gehen lassen
: {V.Er} setzt sich zu {B}, Rücken an Rücken. Der Dampf wird dünner. „Es ist gar nicht kalt“, sagt {V} überrascht. [f:g tot:V gnade+1 F:geheim]
> Ganz {O} davon erzählen und um Hilfe bitten
: Am Abend kommen drei. Am nächsten Tag dreißig. Sie teilen es sich auf, jeder eine Stunde im Jahr. So wenig, dass man es kaum merkt. [f:g mut+1 V+2 F:dank:V]
~V dafür gesorgt hast, dass {V.er} nicht allein bleiben musste
> {B} die ganze Last lassen
: Es ist alt, denkst du, es hat es immer geschafft. {B} schließt die Augen. Der Boden hört auf zu beben. Fürs Erste. [f:h wf:tiefe gnade-1]
# fluch.6a a=6 if=f:g wo=o
{X.ende}

Du sitzt auf der Mauer und siehst zu, wie ein Ort sich daran erinnert, dass er einer ist. {A} bringt dir etwas zu trinken und bleibt neben dir stehen. „In zweihundert Jahren“, sagt {A.er}, „hat das bestimmt wieder jemand vergessen.“
> „Dann schreib es auf. Mit Tinte, die nicht brennt.“
: {A} schreibt es noch in derselben Nacht, und am Ende steht dein Name. Falsch geschrieben, aber groß. [A+1 wf:fluch_gut]
> <platz,f:b> Zu {B} hinübersehen, das am Tor wartet
: Zweihundert Jahre an einem Ort sind genug, scheint es zu finden. Es geht neben dir her, als wäre es schon immer so gewesen. [B+]
> Dir ein Andenken aus dem Archiv nehmen
: Ein Handspiegel, in Leinen gewickelt. Er zeigt dich einen Atemzug zu spät. Vielleicht ist das nur das Alter. [i+spiegel list+1]
# fluch.6b a=6 if=!f:g wo=o
Der Fluch ist fort. Sagen jedenfalls alle. {X.ende} Nur die Totengräberin feiert nicht mit. Sie hat heute das alte Grab bepflanzt, zum ersten Mal selbst, weil niemand sonst gekommen ist.

„Man kann eine Schuld auch loswerden, indem man den vertreibt, dem man etwas schuldet“, sagt sie. „Hält nur nie lange.“
> Ihr beim Pflanzen helfen
: Ihr arbeitet schweigend. Am Ende drückt sie dir einen schwarzen Samen in die Hand. „Für woanders“, sagt sie. [i+samen gnade+1]
> Nach deinem Lohn fragen
: {A} zahlt gut. {A.Er} zahlt so, wie man für etwas zahlt, über das man nicht mehr reden will. [s+9]
> Die Schüssel im Steinkreis suchen
: Sie ist zerbrochen, in der Mitte, ganz sauber. Du nimmst die eine Hälfte mit und weißt nicht genau, warum. [F:geheim gnade+1]

// ===== BELAGERUNG =====
# belag.1a a=1 wo=o
@ziel Sorge dafür, dass {O} den vierzigsten Tag erlebt.
Du bist durch den Abwasserkanal gekommen, wie alles, was hier noch hereinkommt. Oben auf der Mauer steht {A.titel}. Die Verteidigung liegt bei {A.ihm}, seit der letzte Offizier gestern vom Turm fiel. Vielleicht sprang er auch.

Draußen brennen tausend Feuer in einem ordentlichen Kreis. „Neununddreißig Tage“, sagt {A}. „Morgen schicken sie einen Unterhändler. Ich habe noch Brot bis Mittag.“
> Deine Hilfe anbieten
: {A} mustert dich und {W} und lacht zum ersten Mal seit Wochen. „Das macht uns zu zweihundertzwei.“ [A+1 mut+1]
~A geblieben bist, als das Brot ausging
> Fragen, was die da draußen eigentlich wollen
: „Uns“, sagt {A}. Du wartest. „{D}“, sagt {A.er} dann leiser. „Aber das darf hier niemand wissen.“ [spur+1]
> Die Vorräte selbst nachzählen
: Es ist weniger, als {A} glaubt. Und auf dem Boden der Kammer liegt frisches Mehl in Form eines Stiefels. [spur+2 V-1]
# belag.1b a=1 wo=o
@ziel Halte die Mauern, bis Hilfe kommt oder die Wahrheit.
Ein Stein, so groß wie ein Kalb, liegt mitten in der Bäckerei. Der Bäcker backt darum herum. „Man gewöhnt sich“, sagt er und schiebt dir einen Kanten hin, der zur Hälfte aus Sägemehl besteht.

{A.titel} kommt herein, Ruß im Gesicht. „Wer von euch ist {N}? Mir wurde gesagt, du kannst mit Wesen umgehen. Draußen haben sie dreißig davon. Ich habe eins, und das schläft.“
> „Dann wecken wir es.“
: {A} zeigt dir den Stall. Das Wesen darin öffnet ein Auge, sieht {W} an und steht tatsächlich auf. [mut+1 A+1 f:zwei]
> Dir erst die Mauer zeigen lassen
: Die Nordseite hält. Die Ostseite hofft. Im Westen lehnt eine Leiter, die von innen angestellt wurde. [spur+2]
> Nach einem Weg hinaus fragen, für die Kinder
: {A} schweigt kurz. „Danach hat noch niemand gefragt“, sagt {A.er} und holt einen Schlüssel hervor. [gnade+1 A+1 i+schluessel]
# belag.2a a=2 wo=o
Die dritte Nacht ohne Schlaf. Auf der Mauer geht jemand mit einer Laterne auf und ab. Hoch, tief, hoch. Pause. Tief, tief. Du brauchst eine Weile, bis du begreifst, dass das kein Frieren ist, sondern ein Satz.

Draußen, jenseits des Grabens, antwortet ein zweites Licht.
> Leise hinaufgehen
: Als du oben ankommst, brennt die Laterne noch, aber niemand hält sie. Am Griff hängt ein Faden, blau wie der Mantel von {V}. [spur+2 V-1]
> Mit deiner eigenen Laterne mitreden
: Hoch, tief, tief. Du hast keine Ahnung, was du gesagt hast. Drüben werden drei Zelte abgebaut. [list+1 uhr-1 f:falsch]
> {A} sofort wecken
: {A} hat gar nicht geschlafen. „Einer von uns“, sagt {A.er}. „Ich hatte gehofft, ich bilde es mir ein.“ [A+1 spur+1]
# belag.2b a=2 wo=o img=P
Am Mittag kommt der Angriff. Die Leitern schlagen an die Mauer wie Finger auf eine Tischplatte. Neben dir steht ein Junge mit einem Kochtopf auf dem Kopf und weint, ohne dabei aufzuhören, Steine zu werfen.

Unter euch rammt etwas gegen das Tor. Es ist kein Baumstamm. Ein Baumstamm brüllt nicht.
> Zum Tor hinunterrennen
: Das Holz splittert schon. Auf der anderen Seite steht {P}, mit Eisen am Hals und Angst in den Augen. [k:P]
> Beim Jungen bleiben und die Leitern umstoßen
: Ihr schafft vier. Bei der fünften hilft {W}. Danach sagt der Junge: „Ich bin vierzehn“, als müsstest du das wissen. [mut+1 gnade+1 b+1]
> <wasser> {W} den Graben fluten lassen
: Das Wasser kommt so plötzlich, dass die Leitern schwimmen. Oben jubeln sie. Unten ruft jemand Namen. [uhr-1 b+1]
# belag.2c a=2 wo=o
Der Unterhändler heißt {G}, hat saubere Handschuhe und bringt {G.mon} mit, ohne sich dafür zu entschuldigen. {G.Er} legt eine Birne auf den Tisch. Eine einzige, reife Birne. Vierzig hungrige Menschen sehen sie an.

„Öffnet das Tor“, sagt {G.er}. „Jeder geht nach Hause. Wir wollen nur zurück, was uns gehört.“
> Fragen, was genau ihnen gehört
: „Fragt {A}“, sagt {G} freundlich. „Fragt {A.ihn}, wessen Wappen unter der Farbe am Tor ist.“ [spur+2 A-1]
> Die Birne nehmen und dem Jüngsten im Raum geben
: Das Kind isst sie mit Kernen und Stiel. {G} sieht zu, und etwas in {G.sein}em Gesicht verrutscht. [gnade+1 G+1]
~G die Birne dem Kind gegeben hast
> {G.ihm} sagen, dass ihr noch Vorräte für ein Jahr habt
: {G} sieht auf deine Hände, die das Zittern nicht lassen können. „Natürlich“, sagt {G.er}. [list+1 mut+1]
# belag.2d a=2 wo=d img=P
Du bist mit einem Seil über die Mauer, um das Lager zu zählen. Es sind weniger, als die Feuer glauben machen. An jedem zweiten sitzt niemand. Dafür liegen zwischen den Zelten Kinder, in Decken gewickelt, und eine Frau kocht Gras.

{P} hebt an seiner Kette den Kopf. Es {P.tut}, heißt es. Jetzt gerade tut es nichts. Es bellt auch nicht. Es wartet, was du tust.
> Die Kette lösen
: Es braucht einen Moment, um zu begreifen, dass es gehen darf. Dann geht es, und die Dunkelheit schließt sich hinter ihm. [gnade+1 p~ spur+1]
> Das Zelt des Anführers durchsuchen
: Auf dem Tisch liegt ein Grundbuch, uralt. {O} hieß früher anders und gehörte jemand anderem. [spur+2 i+urkunde]
> Zurückklettern und berichten, was du gesehen hast
: „Gras?“, fragt {A} und setzt sich. „Sie kochen Gras?“ [A+1 spur+1]
# belag.3a a=3 if=w1 wo=o
@ziel Halte den auf, der {O} von innen öffnen will.
Du erwischst {V} am Westtor, die Hand schon am Riegel. {V.Er} erschrickt nicht einmal. „Sie haben versprochen, dass niemandem etwas geschieht“, sagt {V.er}. „Ich habe gestern meine Mutter begraben. Sie wog weniger als ihr Mantel.“

Draußen klopft es, dreimal, höflich. {V} sieht den Riegel an und dann dich.
> {V.ihm} die Hand auf den Arm legen
: Unter deinen Fingern zittert es. Langsam, ganz langsam lässt {V} den Riegel los. „Dann sag mir, was ich stattdessen tun soll.“ [V+2 gnade+1 f:gehalten]
~V {V.ihm} am Tor die Hand auf den Arm gelegt hast
> {V.ihn} niederringen und die Wache rufen
: Es ist kein Kampf. {V} lässt sich fallen wie ein leerer Sack. Draußen klopft es weiter. [V-2 mut+1]
~V {V.ihn} wie einen Feind behandelt hast
> Selbst durch die Luke mit denen draußen reden
: „Gebt uns bis morgen“, sagst du. Stille. Dann: „Bis Sonnenaufgang. Weil du bitte gesagt hast.“ [list+1 uhr-1 f:frist]
# belag.3b a=3 if=w2 wo=o
@ziel Entscheide, wem diese Mauern gehören.
Unter sieben Schichten Farbe kommt am Haupttor ein Wappen zum Vorschein. Es ist dasselbe, das draußen auf jedem Schild ist. {A} steht daneben und versucht nicht mehr, sich davorzustellen.

„Mein Urgroßvater hat sie zum Essen eingeladen“, sagt {A}. „In ihrer eigenen Stadt. Und dann hat er die Tore geschlossen, als sie draußen beim Tanzen waren. Wir haben es Gründungstag genannt.“
> Fragen, seit wann {A.er} das weiß
: „Seit dem ersten Tag der Belagerung“, sagt {A}. „Ich habe neununddreißig Tage auf jemanden gewartet, dem ich es sagen kann.“ [A+1 spur+1]
> „Dann sind wir die Belagerer.“
: Der Satz hängt im Torbogen. Zwei Wachen haben ihn gehört. Bis zum Abend hat ihn jeder gehört. [mut+1 A-1 f:bekannt]
> Die Farbe wieder darüberstreichen
: {A} reicht dir wortlos den Eimer. Ihr streicht zu zweit. Es braucht nur wenige Minuten, etwas noch einmal zu vergessen. [list+1 gnade-1 A+1 F:geheim]
# belag.4a a=4 if=w1 wo=o img=G
Bei Sonnenaufgang kommen sie über den Westhof. Vierzig Mann und {G}, und {G.mon} vorneweg. Jemand hat ihnen gesagt, welche Mauer hohl ist. Es ist nicht {V} gewesen, du hast {V.ihn} die ganze Nacht gesehen.

{A} steht auf dem Brunnen und ruft Befehle, bis ein Pfeil {A.ihn} von den Beinen reißt. Plötzlich sehen alle zu dir.
> Das Kommando übernehmen
: „Schilde!“, schreist du, und zu deiner Überraschung heben alle die Schilde. {G} hat dich gehört und lächelt. [k:G! mut+1]
> {A} aus dem Hof ziehen
: Pfeile schlagen neben dir ein wie Regen. {A.Er} ist schwer und flucht die ganze Zeit, das ist ein gutes Zeichen. Dann versperrt {G.mon} euch den Weg. [k:G! A+2 gnade+1]
~A {A.ihn} aus dem Pfeilregen gezogen hast
> <licht> {W} das Ölfass am Tor entzünden lassen
: Eine Wand aus Feuer. Dreißig bleiben draußen. {G} ist schon drinnen und klopft sich die Funken vom Ärmel. [k:G b+1 uhr-1]
> Allein auf {G} zurennen
: Es ist mutig. Es ist auch genau das, was {G.er} wollte. {W} wirft sich dazwischen. [bad v+1 k:G!]
# belag.4b a=4 if=w2 wo=o
Das Tor ist offen. Niemand weiß, wer es war, und vielleicht waren es alle. Auf der einen Seite des Platzes stehen die Leute von {O}, auf der anderen die von draußen. Dazwischen sind zwanzig Schritte Pflaster und zweihundert Jahre.

Dann zieht irgendjemand ein Messer. Es ist ein kleines Messer, zum Brotschneiden. Es reicht.
> Dich in die Mitte stellen
: Du breitest die Arme aus. Du kommst dir lächerlich vor. {G} auf der einen Seite sieht das anders und lässt {G.mon} los. [k:G! mut+1]
> <heil> {W} zu dem Kind drüben gehen lassen
: {W} setzt sich vor das kleinste Kind der anderen Seite und lässt sich an den Ohren ziehen. Jemand lacht. Das Messer sinkt. [f:ruhe b+1 gnade+1]
> Den Mann mit dem Messer niederschlagen
: Du triffst ihn gut. Das ist das Problem. Jetzt schreien beide Seiten, und {G.mon} springt. [k:G! gnade-1]
> <i:horn> Ins Signalhorn stoßen, zweimal
: Zwei Töne rufen Zeugen. Alle erstarren, denn plötzlich will jeder einer von denen sein, die später erzählen, und keiner von denen, über die erzählt wird. [f:ruhe list+1]
# belag.5a a=5 if=w1 wo=o
Der Ring um {O} ist zerbrochen. Draußen ziehen sie ab, hinkend, mit weniger Zelten, als sie gebracht haben. {G} kniet auf dem Pflaster, die sauberen Handschuhe zerrissen. Neben {G.ihm} kniet {V}, wegen des Tores.

„Zwei Urteile“, sagt {A}, einen Verband um die Schulter. „Ich bin zu wütend dafür. Mach du es.“
> Beide gehen lassen
: {G} steht auf und versteht nicht. {V} versteht es sehr gut und kann dich nicht ansehen. [f:g gnade+2 F:dank:V G+1]
~V {V.ihn} hast gehen lassen
> {G} einsperren, {V} vergeben
: {V} bricht in Tränen aus. {G} sieht dich an und prägt sich dein Gesicht ein, Zug um Zug. [f:g V+1 G-3 F:rache:G]
~G {G.ihn} in den Turm gesteckt hast
> Beide vor das Tor stellen, ohne Mantel und Brot
: „Das ist kein Urteil“, sagt {V} leise. „Das ist nur Winter.“ {A} wendet sich ab. [f:h V-3 G-2 F:rache:V mut-1]
~V {V.ihn} in den Winter geschickt hast
# belag.5b a=5 if=w2 wo=o
Sie haben zwei Stühle auf den Platz gestellt. {A} sitzt auf dem einen, eine alte Frau von draußen auf dem anderen. Sie hat das Grundbuch auf den Knien. Seit Stunden sagt keine von beiden Seiten ein Wort, das nicht schon einmal gesagt wurde.

„Fragt {N}“, sagt die alte Frau plötzlich. „Wer fremd ist, hat hier nichts zu gewinnen.“ Alle drehen sich zu dir um.
> „Teilt es. Jedes Haus, jeden Brunnen.“
: Es ist die Lösung, die niemandem gefällt. Deshalb unterschreiben am Ende alle. Der Bäcker backt aus Versehen für doppelt so viele. Es reicht genau. [f:g gnade+1 A+1 F:dank:A]
~A vorgeschlagen hast, was sonst keiner aussprechen wollte
> „Gebt es zurück.“
: {A} nimmt {D} aus dem Versteck und legt es der alten Frau in den Schoß. Dann holt {A.er} {A.sein}en Mantel. Es ist sehr still, als {A.sein}e Leute packen. [f:g mut+1 A-2 F:rache:A]
~A {A.ihm} {A.sein}e Stadt genommen hast
> „Wer drinnen ist, dem gehört es.“
: Das Tor schließt sich. Die alte Frau bleibt davor sitzen, das Buch auf den Knien, bis der Schnee es zudeckt. [f:h A+2 gnade-2 wf:belag_hart s+6]
# belag.6a a=6 if=f:g wo=o
Zum ersten Mal seit vierzig Tagen steht das Tor offen, und niemand bewacht es. Kinder laufen hindurch, hinaus und wieder herein, nur weil sie es können. Auf der Mauer hängen sie Wäsche über die Schießscharten.

Der Junge mit dem Kochtopf salutiert, als du vorbeigehst. Der Topf rutscht ihm über die Augen.
> Ihm den Topf geradebiegen
: „Danke, Kommandant“, sagt er. Du suchst kurz hinter dir, wen er meint. [mut+1 i+horn]
> Dich endlich schlafen legen
: Du schläfst zwei Tage in einem Stall, zwischen {W} und einem Haufen Stroh. Niemand weckt dich. [hh b+1]
> In der Küche nach einer Birne fragen
: Sie bringen dir einen ganzen Korb. Er kommt von beiden Seiten der Mauer. [i+beeren gnade+1 s+3]
# belag.6b a=6 if=!f:g wo=o
Sie nennen es Sieg. Auf dem Platz steht schon ein Gerüst für das Denkmal. Der Bildhauer hat gefragt, ob dein Kinn wirklich so aussieht.

Außerhalb der Mauer liegt der Schnee glatt und weiß, nur an einer Stelle nicht. Dort ist ein kleiner Hügel, und die Krähen meiden ihn.
> Zu dem Hügel gehen
: Du findest ein Buch und darunter ein Wappen aus Stoff. Du steckst es ein, damit wenigstens einer es noch hat. [i+wappen gnade+1]
> Dem Bildhauer sagen, er soll jemand anderen nehmen
: „Den Jungen mit dem Topf“, sagst du. Der Bildhauer ist enttäuscht. Der Junge wird es nie erfahren, er ist gestern gegangen. [gnade+1]
> Das Festessen mitnehmen und verschwinden
: Es ist ein gutes Essen. Es schmeckt nur nach nichts. [s+8 i+wein]

// ===== VERRAT =====
# verrat.1a a=1 wo=o
@ziel Beweise, dass du nicht getan hast, was alle glauben.
Dein Gesicht hängt am Tor. Es ist gut gezeichnet, sogar die Narbe an der Augenbraue stimmt. Darunter steht: Hundert Silberstücke, tot oder lebendig, wegen Hochverrats in {O}. Du bist zum ersten Mal in deinem Leben hier.

Jemand reißt das Blatt vor deiner Nase ab. „Kapuze auf“, zischt {H.titel}. „Und geh, als wärst du langweilig.“
> {H.ihm} folgen
: Drei Gassen, ein Keller, eine Falltür. „Man hat dich gestern Nacht gesehen“, sagt {H}. „Drei Zeugen. Mit Blut an den Händen.“ [H+1 spur+1]
> Fragen, was {H.er} davon hat
: „Ich war der vierte Zeuge“, sagt {H}. „Ich habe gesagt, dass du es nicht warst. Jetzt hänge ich neben dir.“ [spur+1 H+1]
> Dir das Blatt geben lassen und es genau ansehen
: Die Zeichnung zeigt dich, wie du vor zwei Jahren ausgesehen hast. Jemand hat dich lange aus dem Gedächtnis gezeichnet. [spur+2]
# verrat.1b a=1 wo=o
@ziel Finde den, der dein Gesicht trägt.
Die Zelle ist zwei Schritte breit. Man hat dir {W} nicht weggenommen, denn niemand hat sich getraut. Durch das Gitter liest {A.titel} die Anklage vor: Mord am Kämmerer, gestern um Mitternacht, vor aller Augen.

„Gestern um Mitternacht habe ich in einem Heuhaufen geschlafen“, sagst du. „Ja“, sagt {A.er}. „Das sagst du jetzt schon zum zweiten Mal. Beim ersten Mal hast du dabei gelacht.“
> „Beim ersten Mal?“
: {A} runzelt die Stirn. „Heute Morgen. Du saßt genau hier.“ Dann wird {A.er} sehr langsam blass. [spur+2 A+1]
> Um eine Nacht bitten, um es zu beweisen
: „Eine Nacht“, sagt {A}. „Nicht weil ich dir glaube. Weil ich schlecht schlafe, wenn ich mich irre.“ [A+1 uhr+1]
~A dein Wort gehalten hast und nicht geflohen bist
> <kraft> {W} die Wand eindrücken lassen
: Die Wand hatte dem nichts entgegenzusetzen. Draußen läutet jemand die Glocke. Ab jetzt läufst du. [uhr+2 mut+1 b+1 A-1]
# verrat.2a a=2 wo=o
Der erste Zeuge ist ein Bäcker. Er redet mit dir, weil er dich für einen Händler hält. „Klar habe ich das Gesicht gesehen“, sagt er. „Stand da wie ein Standbild. Hat mich angesehen und gelächelt.“ Er knetet weiter. „Komisch war nur eins: Es hat geregnet. Und der Mantel war trocken.“

Er hört auf zu kneten. Er sieht zum ersten Mal richtig in dein Gesicht.
> Die Kapuze abnehmen
: Der Teig fällt zu Boden. „Du bist kleiner“, flüstert er dann. „Du bist zwei Finger kleiner.“ [spur+2 mut+1]
> Bezahlen und gehen, ehe er begreift
: Er ruft dir nach, du hättest dein Brot vergessen. Du drehst dich nicht um. [spur+1 list+1 s-1]
> Ihn fragen, wer ihn danach besucht hat
: „{V.titel}“, sagt er. „Hat mir genau erklärt, was ich gesehen habe. Sehr hilfsbereit.“ [spur+1 V-1]
# verrat.2b a=2 wo=o
Du stehst am Tatort. Der Kämmerer hat im Sessel gesessen, vor zwei Weingläsern. Er kannte seinen Mörder also, oder er mochte ihn. Unter dem Teppich ist ein Fach. Es ist leer bis auf {B.spur}.

Vor der Tür nähern sich Schritte. Schwere Schritte, mindestens drei Paar.
> Dich hinter dem Vorhang verstecken
: Die Wachen reden über das Abendessen. Einer sagt: „{V} will, dass das Zimmer morgen ausgebrannt wird.“ [spur+2]
> Aus dem Fenster klettern
: Die Dachrinne hält dich, bis sie es sich anders überlegt. {W} fängt den schlimmsten Teil des Sturzes ab. [spur+1 v+1 b+1]
> <list> {W} die Wachen weglocken lassen
: Auf dem Flur scheppert es, jemand flucht, drei Paar Stiefel rennen los. Du hast das Zimmer für dich und findest einen Siegelring. [i+ring spur+2 list+1]
# verrat.2c a=2 wo=o
{V.titel} empfängt dich im Garten, zwischen gestutzten Hecken. „Der meistgesuchte Mensch der Stadt“, sagt {V.er}, „und er klopft an.“ {V.Er} schenkt dir Tee ein, mit ganz ruhiger Hand.

„Ich könnte rufen“, sagt {V}. „Ich könnte dir auch ein Pferd geben. Die Frage ist, was du über den Kämmerer weißt.“
> Sagen, dass du alles weißt
: {V} stellt die Kanne ab. Ein einziger Tropfen fällt daneben. „Dann nimm besser das Pferd“, sagt {V.er}. [spur+1 list+1 V-1]
> Sagen, dass du gar nichts weißt
: „Gut“, sagt {V} und klingt dabei, als täte es {V.ihm} leid. Der Tee riecht nach bitteren Mandeln. Du trinkst ihn nicht. [spur+2 i+gegengift]
> Das Pferd annehmen und trotzdem bleiben
: Das Pferd steht jetzt in einem fremden Stall. {V} glaubt, du bist fort. Das ist mehr wert als das Pferd. [list+1 uhr-1 s+2]
# verrat.2d a=2 wo=o img=B
Es kommt dir auf der Straße entgegen, und es hat dein Gesicht. Deinen Gang. Sogar die Art, wie du den Kopf schief hältst, wenn du dir nicht sicher bist. Dann flackert etwas, und an der Mauer steht {B}. {B.zeichen}

Man sagt, es {B.tut}. Offenbar kann es noch mehr, oder jemand hat es ihm beigebracht.
> „Wer hat dir das beigebracht?“
: Es legt eine Pfote auf ein Halsband, das nicht abgeht. Auf dem Halsband steht ein Name, zerkratzt: … {V}? Nein. Der letzte Buchstabe ist falsch. [spur+2 f:b]
> <i:spiegel> Ihm den Handspiegel hinhalten
: Es sieht sich selbst, einen Atemzug zu spät, und wimmert. Als es davonläuft, trägt es kein Gesicht mehr als sein eigenes. [spur+2 f:b gnade+1]
> {W} auf es hetzen
: Für einen Moment greift {W} dich an. Dann begreift es, welcher von beiden der falsche ist. [k:B]
# verrat.3a a=3 if=w1 wo=o
@ziel Stelle {V}, bevor {V.er} dich zum Schweigen bringt.
Im Keller unter {V.sein}em Haus hängen Zeichnungen von dir. Hundert, zweihundert. Du schlafend. Du lachend. Du, wie du an einem Fluss stehst, an dem du nie jemanden gesehen hast.

„Es musste jemand sein, den keiner vermisst“, sagt {V} hinter dir. „Du ziehst herum. Du hast keine Familie. Du warst perfekt.“ {V.Er} klingt beinahe zärtlich.
> „Warum der Kämmerer?“
: „Weil er rechnen konnte“, sagt {V}. „Er hat gemerkt, dass der Winterspeicher seit Jahren leer ist. Und wer ihn verkauft hat.“ [spur+2]
> „Mich vermisst jemand.“
: {W} tritt neben dich und knurrt, wie es noch nie geknurrt hat. {V} macht einen Schritt zurück und stößt dabei die Lampe um. [b+2 mut+1 f:feuer]
> Eine der Zeichnungen einstecken und fliehen
: {V} ruft nicht um Hilfe. {V.Er} braucht keine. Aber {V.er} braucht jetzt auch diese Zeichnung. [i+brief list+1 spur+1]
# verrat.3b a=3 if=w2 wo=o
@ziel Entscheide, ob du den Grund für die Lüge hören willst.
{H} verschnürt gerade ein Bündel, als du den Brief findest. Er ist an {H.ihn} gerichtet, in derselben Handschrift wie der Haftbefehl. „Lass mich erklären“, sagt {H.er}.

„Ich habe dich angezeigt“, sagt {H}. „Alles war gefälscht. In der Nacht davor kam eine Bande nach {O}, um dich zu töten. Wegen etwas, das du vor langer Zeit getan hast. Nirgends ist man so sicher wie in einer Zelle.“
> Fragen, was du getan haben sollst
: {H} schiebt dir ein altes Blatt hin. Ein Dorf, ein Brand, ein Datum. Du erinnerst dich an das Datum. Du hast es immer für einen Albtraum gehalten. [spur+2 f:brand]
> {H.ihm} ins Gesicht schlagen
: {H.Er} lässt es zu. „Den hatte ich verdient“, sagt {H.er} und spuckt aus. „Den nächsten nicht. Sie kommen heute Nacht.“ [mut+1 H-1]
> {H.ihm} danken, so schwer es fällt
: {H} sieht zu Boden. „Danke mir morgen“, sagt {H.er}. „Falls es für uns eins gibt.“ [H+2 gnade+1]
~H {H.ihm} gedankt hast, obwohl {H.er} es nicht verdient hatte
# verrat.4a a=4 if=w1 wo=o img=G
Das Haus brennt. {V} steht oben auf der Treppe, die Zeichnungen im Arm, und zwischen euch steht {G} mit {G.mon}. „Nichts Persönliches“, sagt {G}. „Ich werde nach Köpfen bezahlt.“

Hinter {G.ihm} fallen glühende Balken. {V} hustet und lässt die Blätter nicht los.
> {G} angreifen
: „Endlich einer, der nicht redet“, sagt {G} und wirft den Mantel ab. [k:G! mut+1]
> {G.ihm} das Doppelte bieten
: „Womit?“, fragt {G}, ehrlich interessiert. Du zeigst auf die Truhe oben neben {V}. {G} dreht sich um. {V} auch. Dann geht alles sehr schnell. [f:gekauft list+1 G+1]
> Durch das Feuer zu {V}, bevor die Treppe fällt
: Deine Ärmel brennen, aber du bekommst {V.ihn} zu fassen. {G.mon} folgt euch durch die Flammen. [k:G! gnade+1 v+1]
> Warten, bis das Feuer es für dich erledigt
: Du siehst zu. {W} sieht dich an. Dann bricht die Decke ein, und sie bricht nicht nur über {V} ein. [bad gefahr V-1]
# verrat.4b a=4 if=w2 wo=o img=G
Sie kommen nicht mit Fackeln. Sie kommen leise, sechs Schatten und {G} vorneweg. {G.mon} hebt die Nase und bleibt genau vor deinem Versteck stehen.

„{N}“, sagt {G} ins Dunkel. „Ich war neun Jahre alt. Ich stand hinter dem Brunnen. Ich habe dein Gesicht gesehen, als das Dach brannte.“ {G.Er} zieht {G.sein}en Handschuh aus. Die Hand darunter ist nur noch Narbe.
> Herauskommen und zuhören
: Du trittst ins Licht, die Hände leer. {G} hat zehn Jahre lang überlegt, was {G.er} sagen will. Jetzt bekommt {G.er} kein Wort heraus. {G.mon} dafür schon. [k:G! mut+1 f:gestellt]
> {H} vorschicken und fliehen
: {H} geht, ohne zu zögern. Du hörst den Schlag und bleibst stehen, mitten in der Tür. [bad H-2 k:G!]
> Dich ruhig ergeben
: {G} setzt dir das Messer an den Hals und drückt nicht zu. „Wehr dich“, sagt {G.er}. „Warum wehrst du dich nicht?“ [f:ergeben gnade+1 G+1]
> <i:rauch> Die Rauchkugel werfen und angreifen
: Im weißen Nebel ist jeder allein. {W} nicht. Es findet {G} zuerst. [i- k:G list+1]
# verrat.5a a=5 if=w1 wo=o
Vor dem Rathaus drängen sich die Leute. {V} steht zwischen zwei Wachen, Ruß im Gesicht. Auf dem Tisch liegen die Zeichnungen und die Rechnungen des Kämmerers. {A} hebt den Hammer. „Die Anklage war falsch“, sagt {A.er}. „Nun soll {N} sagen, was mit der Schuld geschieht.“

Es wird so still, dass du deinen eigenen Namen auf dem Haftbefehl rascheln hörst.
> Dieselbe Strafe verlangen, die für dich gedacht war
: „Tot oder lebendig“, liest {A} vor. {V} schließt die Augen. Du hättest gedacht, es würde sich besser anfühlen. [f:h tot:V mut+1]
> {V.ihn} den Winterspeicher wieder füllen lassen, Sack für Sack
: „Das dauert dreißig Jahre“, sagt {V}. „Ja“, sagst du. Jemand in der Menge fängt an zu klatschen. [f:g gnade+1 F:rache:V A+1]
~V {V.ihn} dreißig Jahre Säcke schleppen lässt
> Die hundert Silberstücke verlangen, die auf dich ausgesetzt waren
: Die Menge lacht, erst ungläubig, dann laut. {A} zahlt dir vierzig und nennt es Zinsen. [f:g s+14 list+1 A+1]
~A dein eigenes Kopfgeld eingesteckt hast
# verrat.5b a=5 if=w2 wo=o
{G} sitzt dir gegenüber, auf dem Boden, das Messer zwischen euch. Der Morgen graut. Du hast alles erzählt, was du von jener Nacht noch weißt. Es ist nicht viel. Du warst zwölf, und jemand hatte dir eine Fackel in die Hand gegeben und gesagt, das Haus sei leer.

„Wer?“, fragt {G}. „Wer hat das gesagt?“
> „Ich weiß es nicht mehr. Aber ich habe die Fackel gehalten.“
: {G} sieht lange auf {G.sein}e Hand. Dann schiebt {G.er} dir das Messer hinüber, mit dem Griff voran. „Dann finden wir ihn“, sagt {G.er}. [f:g G+3 F:dank:G gnade+1 i+dolch]
~G zugegeben hast, dass du die Fackel gehalten hast
> Den Namen nennen, an den du dich in dieser Nacht erinnert hast
: Du sprichst ihn aus, zum ersten Mal seit damals. {G} steht auf. Es ist der Name des Kämmerers. [f:g spur+1 F:geheim G+1]
~G {G.ihm} den Namen gegeben hast
> Das Messer nehmen
: Du bist schneller. Natürlich bist du schneller. {G} sieht nicht einmal überrascht aus. [f:h tot:G gnade-2 wf:brand]
# verrat.6a a=6 if=f:g wo=o
Jemand ist dabei, dein Gesicht von den Mauern zu kratzen. Es geht schlecht ab. An manchen Stellen bleibt ein Auge zurück oder der halbe Mund. „Der Kleister war gut“, entschuldigt sich der Junge mit dem Spachtel.

{H} lehnt am Tor. „Und?“, fragt {H.er}. „Wohin geht einer, den keiner mehr sucht?“
> „Komm mit bis zur nächsten Kreuzung.“
: Ihr geht bis zur dritten. {H} erzählt schlechte Witze. Beim Abschied drückt {H.er} dir etwas in die Hand und geht schnell. [H+1 i+amulett F:dank:H]
~H ein Stück des Weges mit {H.ihm} gegangen bist
> <f:b,platz> Auf {B} zeigen, das im Schatten wartet
: Es hat kein Halsband mehr und nur noch sein eigenes Gesicht. Es scheint zu fragen, ob das reicht. Es reicht. [B+ gnade+1]
> Eins der Blätter behalten
: Nicht aus Stolz. Es ist nur seltsam, so lange von jemandem angesehen worden zu sein. [i+mantel list+1]
# verrat.6b a=6 if=!f:g wo=o
Du bist freigesprochen. Es steht auf einem Blatt, größer als der Haftbefehl. Trotzdem ziehen die Mütter ihre Kinder näher an sich, wenn du vorbeigehst. Vielleicht haben sie recht. Gestern hättest du noch gewusst, dass sie sich irren.

An der letzten Mauer klebt noch ein Bild von dir. Jemand hat ihm die Augen übermalt.
> Es abreißen
: Darunter klebt ein älteres. Und darunter noch eins. Du hörst auf, bevor du auf Stein triffst. [mut+1]
> Es hängen lassen
: Sollen sie es ansehen. Vielleicht erkennt sich jemand darin. [F:geheim list+1 s+5]
> Deinen Namen darunter durchstreichen
: Der Stift bricht beim letzten Buchstaben. Ein guter Name war es ohnehin nie. [gnade+1 i+kreide]

// ===== SAGENWESEN =====
# sage.1a a=1 wo=o
@ziel Bring {A} zu {B}, solange noch Zeit ist.
{A.titel} liegt im Sterben und hat dafür denkbar schlechte Laune. „Ich habe es einmal gesehen“, sagt {A.er}. „{B}. Ich war sieben. Es {B.tut}, sagen die Lieder. Ich habe mein Leben lang gesagt, ich gehe noch einmal hin.“

{A.Er} schlägt die Decke zurück. Darunter trägt {A.er} Reisestiefel. „Und jetzt gehe ich. Du trägst das Gepäck.“
> „Wie lange hast du noch?“
: „Lange genug, um mich über deine Fragen zu ärgern“, sagt {A}. Aber {A.sein}e Hand am Türrahmen ist weiß. [A+1 uhr+1]
> Das Gepäck nehmen und nichts weiter sagen
: {A} nickt zufrieden. „Die anderen elf haben alle erst einmal widersprochen.“ [A+2 gnade+1]
~A das Gepäck genommen hast, ohne zu widersprechen
> Zuerst nach den alten Liedern fragen
: {A} singt mit brüchiger Stimme. In der dritten Strophe steht, dass {B} nur findet, wer etwas zurückgeben will. [spur+2]
# sage.1b a=1 wo=o
@ziel Finde {B} und bitte es um das, was {O} zum Leben braucht.
Seit zwei Jahren hat es in {O} nicht geregnet. Der Fluss ist eine Straße geworden. Auf dem Platz steht ein Bild aus Stein, vom Wind halb abgeschliffen: {B}. Die Leute legen immer noch leere Krüge davor.

{A.titel} schnallt dir eine Wasserflasche um. „Das ist die letzte volle“, sagt {A.er}. „Wenn du es findest, sag ihm, dass wir noch hier sind.“
> Die Flasche annehmen
: Sie ist schwer. Unterwegs merkst du, dass dir viele Augen folgen, und dass sie alle auf die Flasche sehen. [A+1 mut+1 f:flasche]
~A die letzte Flasche genommen und trotzdem nicht aufgegeben hast
> Sie dem Kind geben, das am Brunnen sitzt
: Das Kind trinkt nur die Hälfte und gibt sie dir zurück. „Du musst weiter laufen als ich“, erklärt es. [gnade+2 f:flasche]
> Fragen, warum es nicht mehr kommt
: {A} blickt auf das Steinbild. „Mein Vater sagte, wir hätten ihm etwas genommen“, sagt {A.er}. „Er sagte nie, was.“ [spur+2]
# sage.2a a=2 wo=d
Der Pass ist nur im Sommer offen, und Sommer war vor drei Monaten. Der Wind trägt feine Eisnadeln. {A}, den Schal bis über die Nase, zeigt auf eine Wand aus Weiß. „Da durch“, sagt {A.er}. „Damals war da eine Brücke.“

Unter dem Schnee knackt etwas, sehr tief und sehr langsam.
> Einen Umweg suchen
: Es kostet euch einen ganzen Tag. Hinter euch stürzt der Hang ab, genau dort, wo ihr gestanden hättet. [uhr+1 A+1]
> Hinüber, einer nach dem anderen
: {W} geht voran und prüft jeden Schritt. Auf der letzten Handbreit bricht das Eis. {W} hält dich am Kragen. [b+1 mut+1 v+1]
> <licht> {W} einen Weg schmelzen lassen
: Dampf, dann Fels, dann Stufen. Jemand hat vor sehr langer Zeit Stufen hierher gebaut. [spur+1 b+1]
# sage.2b a=2 wo=d
In der Schutzhütte brennt schon ein Feuer. {G.titel} sitzt davor und schärft Haken, die für nichts gemacht sind, was klein ist. {G.mon} liegt vor der Tür, sodass man darübersteigen muss.

„Auch unterwegs zu {B}?“, fragt {G}. „Ein Herzog zahlt mir tausend Silber für einen Zahn. Zweitausend für das ganze Tier.“ {G.Er} rückt zur Seite. „Setz dich. Es ist kalt.“
> Dich setzen und so viel wie möglich herausfinden
: {G} kennt den Weg. {G.Er} kennt sogar die Stunde, in der es trinkt. Du merkst dir alles und lächelst. [spur+2 list+1 G+1]
> In der Kälte schlafen
: Es ist die längste Nacht seit Jahren. Am Morgen liegt vor deinen Füßen {B.spur}. [mut+1 spur+1 f:nah]
> Nachts die Haken in die Schlucht werfen
: Du hörst sie lange fallen. Beim Frühstück fehlt {G} nur noch einer. Den hat {G.er} unter dem Kissen gehabt. [G-2 list+1 f:haken]
~G {G.ihm} die Haken in die Schlucht geworfen hast
# sage.2c a=2 wo=d img=P
Ein Tor aus zwei Felsen, und davor hockt {P}. Es {P.tut}, und offenbar bewacht es außerdem diesen Weg. Vor ihm liegen Dinge in einer ordentlichen Reihe: ein Schuh, eine Krone, ein Kinderspielzeug, ein Ehering.

{A} flüstert: „Man muss etwas dalassen. Etwas, das wehtut.“
> Deine Erinnerung an zu Hause dalassen, laut erzählt
: Du erzählst, wie die Küche roch. Als du fertig bist, weißt du es nicht mehr. {P} macht Platz. [spur+1 gnade+1 A+1]
> Dein Silber hinlegen
: {P} schnuppert daran und schiebt es dir mit der Nase zurück. Alles bis auf die Hälfte. Es ist nicht grausam. [s-4 spur+1]
> Dir den Weg erkämpfen
: {P} steht auf. Es wirkt nicht wütend, eher enttäuscht. [k:P mut+1]
# sage.2d a=2 wo=d
Ihr rastet in einer Höhle, deren Wände bemalt sind. Hunderte Hände, rot und schwarz. Dazwischen immer wieder {B}, und immer wieder kleine Gestalten, die ihm etwas entgegenhalten. Auf dem letzten Bild halten sie Speere.

Danach hat niemand mehr etwas gemalt.
> Deine eigene Hand auf die Wand drücken
: Die Farbe ist noch feucht. Das ist unmöglich, und du wischst dir die Finger nicht ab. [spur+1 gnade+1 f:hand]
> Das letzte Bild übermalen
: Du malst den Gestalten Krüge in die Hände, wo Speere waren. {A} sieht dir zu und sagt sehr lange nichts. [A+1 f:hand]
> Mit {A} über die Speere reden
: „Mein Volk hat das getan“, sagt {A}. „Wir haben ein Lied daraus gemacht und die Speere weggelassen.“ [spur+2]
# sage.3a a=3 if=w1 wo=d img=B
@ziel Finde heraus, was {B} wirklich braucht.
Da liegt es. {B.zeichen} Und doch stimmt etwas nicht. Der Atem geht zu flach. Durch den Leib läuft ein Ring aus altem Eisen, eingewachsen, mit einer Kette, die im Fels verschwindet.

{A} geht auf es zu, ohne Angst, und legt die Stirn an seine. „Du bist alt geworden“, sagt {A.er}. {B} öffnet ein Auge, und du begreifst, dass es {A.ihn} erkennt.
> Die Kette untersuchen
: Sie trägt das Wappen von {O}. Sie haben es damals nicht vertrieben. Sie haben es behalten, damit es nie wieder geht. [spur+2]
> <i:salbe> Die Wunde mit Salbe bestreichen
: Es zuckt, dann wird es ruhig. Der Fels unter euch hört auf zu summen. Erst jetzt merkst du, dass er gesummt hat. [i- gnade+1 f:nah]
> Zurücktreten und {A} mit ihm allein lassen
: Du wartest am Eingang. Einmal hörst du {A} lachen, wie ein Kind lacht. [A+2 gnade+1]
~A {A.ihm} den Augenblick mit dem Wesen gelassen hast
# sage.3b a=3 if=w2 wo=d img=B
@ziel Bestehe vor {B}.
Der See liegt da wie Glas. {B} steht auf dem Wasser, nicht darin. {B.zeichen} Als es spricht, bewegt sich nichts an ihm. Die Worte sind einfach da, mitten in deinem Kopf.

Einer hat gebeten. Einer hat genommen. Einer hat gelogen. Welcher bist du?
> „Der, der gebeten hat.“
: Dann bitte, sagt es. Und auf einmal fällt dir nichts mehr ein, das groß genug wäre. [gnade+1 spur+1]
> „Alle drei.“
: Das Wasser kräuselt sich zum ersten Mal. Endlich, sagt es. Es klingt fast müde. [spur+2 f:ehrlich mut+1]
> „Keiner. Ich bin nur mitgekommen.“
: Dann bist du der Erste, der hierherkommt und nichts will, sagt es. Das wollen wir prüfen. [list+1 f:nichts]
# sage.4a a=4 if=w1 wo=d img=G
{G} hat euch gefunden. {G.Er} sieht die Kette und lacht ungläubig. „Angebunden!“, ruft {G.er}. „All die Jahre, und es ist angebunden!“ {G.mon} kommt von der anderen Seite.

{B} versucht aufzustehen. Die Kette spannt sich, und ein Riss läuft durch die Höhlendecke. {A} breitet die Arme aus, klein und alt, vor einem Wesen so groß wie ein Haus.
> Dich neben {A} stellen
: „Noch einer“, seufzt {G}. „Na gut. Zwei Särge kosten nicht viel mehr.“ [k:G! mut+1 A+1]
> <kraft> {W} die Kette sprengen lassen
: Ein Glied. Noch eins. Das dritte schreit wie ein Tier. Dann ist {B} frei, und {G} hat es plötzlich sehr eilig. [f:los b+2 k:G]
> {G.ihm} mehr bieten als der Herzog
: „Was denn?“, fragt {G}. „Dass es dich nicht vergisst“, sagst du. {B} sieht {G} an. {G.Er} hält dem Blick vier Atemzüge lang stand. Dann rennt {G.er}. [list+1 f:ruhe G-1]
> {W} auf die Höhlendecke zielen lassen
: Der erste Stein trifft den Boden. Der zweite trifft {W}. Es war keine gute Idee. [bad gefahr k:G!]
# sage.4b a=4 if=w2 wo=d img=B
Dann zeig, was es dir wert ist, sagt {B}, und der See steht auf. Eine Wand aus Wasser, darin alle, die du je zurückgelassen hast. Sie sehen dich an. Sie sind nicht böse. Das macht es schlimmer.

{W} steht vor dir und zittert, und geht trotzdem keinen Schritt zurück.
> Kämpfen
: Es ist das Größte, was du je herausgefordert hast. Es neigt den Kopf, als hättest du ihm die Ehre erwiesen. [k:B! mut+1]
> In die Wand aus Wasser hineingehen
: Du sagst jedem, was du damals nicht gesagt hast. Als du auf der anderen Seite herauskommst, bist du nass und leichter. [f:ruhe gnade+2 f:bestanden]
> <b3> {W} entscheiden lassen
: {W} dreht sich zu dir um. Dann setzt es sich hin, mitten in den Sturm, und wartet. {B} sieht es lange an. Das genügt, sagt es. [f:ruhe f:bestanden b+1]
> Es verspotten, um es herauszulocken
: Das Wasser fällt. Es fällt auf {W}, denn {W} stand vorn. [bad gefahr k:B!]
# sage.5a a=5 if=w1 wo=d
Die Kette liegt offen, oder beinahe. Ein einziger Bolzen hält noch. {B} sieht hinaus, wo der Himmel ist. Wenn es geht, geht auch, was es {O} zweihundert Jahre lang gegeben hat: das milde Wetter, der tiefe Brunnen, das Glück.

„Sie werden uns verfluchen“, sagt {A}. {A.Er} hat die Hand schon auf dem Bolzen. „Machst du mit?“
> Den Bolzen gemeinsam lösen
: Er fällt mit einem ganz kleinen Geräusch. {B} erhebt sich. {A} sieht ihm nach, bis {A.sein}e Augen es nicht mehr halten können. Dann schließt {A.er} sie. [f:g tot:A gnade+2 mut+1 wf:frei]
> Vorher einen Handel vorschlagen
: Du redest, und es hört zu. Es wird gehen. Aber einmal im Jahr, wenn sie Krüge statt Ketten bringen, wird es wiederkommen. [f:g list+1 A+1 F:dank:A]
~A einen Weg gefunden hast, den in zweihundert Jahren keiner gesucht hat
> Den Bolzen lassen, wo er ist
: „{O} hat Kinder“, sagst du. {A} nimmt die Hand weg. {B} legt den Kopf wieder ab, und das ist schlimmer als jeder Schrei. [f:h A-3 F:rache:A s+6]
~A den Bolzen stecken gelassen hast
# sage.5b a=5 if=w2 wo=d
Der See ist wieder glatt. {B} beugt sich zu dir herab, bis du dein Gesicht in seinem Auge siehst. Du hast bestanden, sagt es, oder du hast lange genug durchgehalten, das ist dasselbe. Eine Sache. Eine einzige.

{A} neben dir atmet kaum. Du denkst an {O}. Du denkst auch an andere Dinge.
> Um das bitten, weswegen du gekommen bist
: So sei es, sagt es. Weit unten im Tal stößt eine Wolke gegen den Berg und bleibt. {A} schlägt die Hände vors Gesicht. [f:g gnade+1 A+3 F:dank:A]
~A um das gebeten hast, was {A.ihm} versprochen war
> Es fragen, was es selbst möchte
: Danach hat noch niemand gefragt. Es ist lange still. Dann: Gesellschaft. Manchmal. Die Wolke kommt trotzdem. [f:g f:bandel gnade+2]
> Um etwas für dich selbst bitten
: Es gibt es dir, ohne zu urteilen. {A} sagt den ganzen Rückweg nichts. Es regnet nicht. [f:h i+stern s+5 A-3 F:rache:A]
~A am See an dich gedacht hast und nicht an {A.ihn}
# sage.6a a=6 if=f:g wo=o
Es regnet, als du in {O} ankommst. Oder es ist einfach nur Abend, und jemand hat das Pflaster gewaschen, du bist zu müde, um es zu unterscheiden. Die Leute stehen in den Türen. Auf dem Sockel, wo das Steinbild war, wächst Gras.

Ein Mädchen fragt, ob es wirklich so groß ist. Es {B.tut}, hat ihre Großmutter gesagt.
> „Größer.“
: Sie nickt, als hätte sie es gewusst. Eines Tages wird sie losgehen, du siehst es an ihren Schuhen. [mut+1 i+feder]
> „Es war einsam.“
: Sie denkt sehr lange darüber nach. Am nächsten Tag steht ein zweiter Krug vor dem Sockel, mit einer Blume darin. [gnade+1 i+kristall]
> <f:bandel,platz> Dich umdrehen, denn jemand ist dir gefolgt
: {B} steht am Ende der Straße und versucht, unauffällig auszusehen. Es gelingt ihm überhaupt nicht. Gesellschaft, sagt es. Manchmal. [B+ alle+1]
# sage.6b a=6 if=!f:g wo=o
Sie fragen dich nach {B}, und du sagst, die Lieder übertreiben. Es ist die einfachste Antwort. Die Kinder gehen enttäuscht nach Hause, und einer der Alten wischt den Staub vom Steinbild, vorsichtig, als könnte es davon aufwachen.

In deinem Kopf ist noch immer ein Platz, an dem vorher eine Stimme war. Er ist sehr leise.
> Dich vor das Steinbild setzen
: Du bleibst, bis es dunkel wird. Du entschuldigst dich nicht. Aber du bleibst. [gnade+1]
> Deine Geschichte für ein Abendessen verkaufen
: Mit jedem Teller wird das Wesen größer und du mutiger. Am Ende glaubst du es fast. [s+6 list+1]
> Den letzten vollen Krug austrinken
: Das Wasser schmeckt nach Eisen. Nach einer Kette, wenn man genau ist. [F:geheim i+kette]
`);
})(typeof self !== 'undefined' ? self : globalThis);
