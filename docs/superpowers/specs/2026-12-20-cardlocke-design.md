# Cardlocke-Modus – Entwurf

Stand: 20.12.2026. Freigegeben im Chat (Entwurf + Antworten zu K.o.-Regeln, Schillern, Wundertausch).
Mit „(Claude)“ markierte Punkte sind Entscheidungen von Claude, nicht vom Nutzer vorgegeben.

## Absicht

Ein eigener Spielmodus im Kampf-Bereich, ähnlich einem Roguelike / Nuzlocke: Man baut aus Karten der
Session-Sets ein Team aus höchstens 5 Karten und kämpft Stufe für Stufe gegen immer stärkere Gegner.
Die gescannten Karten spielen keine Rolle (Claude, vom Nutzer nicht widersprochen).

## Ziele

- Unter „⚔️ Kampf“ Auswahl zwischen **Free for all** (wie bisher) und **Cardlocke**.
- Cardlocke-Start: Auswahl **Normal** oder **Nuzlocke**.
- Start: 1 aus 3 Karten wählen. Nach jedem gewonnenen Kampf: 1 aus 3 Karten wählen (überspringen möglich).
- Angebotene Karten haben immer Level 1. Gleiche Karte (gleiche Karten-ID) = Level-Up der eigenen.
- Höchstens 5 eigene Karten. Volles Team + neue Karte: eine eigene abgeben oder überspringen (Claude).
- Kampf wie Free for all, aber zwei Teams: kein Schaden innerhalb eines Teams.
- Schwierigkeit steigt langsam: zuerst Anzahl und Stärke der Gegner-Pokémon, später Gegner-Level,
  später bis zu 10 Gegner. Starke Karten erscheinen auch im Angebot erst später.
- Niederlage:
  - Normal: die ersten 2 Niederlagen werfen auf die letzte Zehnerstufe zurück (27 → 20, 20 → 20, 9 → 1).
    Die 3. Niederlage beendet den Run.
  - Nuzlocke: K.o.-Karten eines gewonnenen Kampfs sind für immer weg. Eine Niederlage beendet den Run.
- Ab Stufe 10: nach jedem gewonnenen Kampf 5 % Chance auf ein Event (Claude: nur nach Siegen).
  Events mit gleicher Chance: Händler, Entwicklungsstein, Neue Attacke, Wundertausch.
  Erweiterbar: weitere Events folgen später.
- Ab Stufe 20: nach jedem gewonnenen Kampf 3 % Chance, dass der nächste Kampf ein **Arenakampf** ist.
  Sieg: keine Kartenwahl, dafür +1 Level für jede eigene Karte.
- Schillernd: jede angebotene Karte ist mit 0,4 % schillernd (Claude: die genauere der zwei genannten
  Zahlen). Schillernd = Leuchteffekt + 15 % weniger Cooldown. Schillernde Kopie als Level-Up macht die
  eigene Karte schillernd. Pro Karte nur einmal (kein doppelter Bonus). Gegner nie schillernd (Claude).
- Übersicht unter dem Kampfbildschirm: alle eigenen Karten mit Level, Schillern, KP, Schaden,
  Attacken (Name, Typ, Cooldown), dazu Stufe, Modus, verbleibende Niederlagen, Rekord, Steine.

## Nicht-Ziele

- Keine Online-Synchronisation des Runs. Ein Run gehört zur Session und liegt nur auf dem Gerät (Claude).
- Keine Orden für Cardlocke (nicht verlangt).
- Free for all bleibt unverändert (gleiches Verhalten, gleiche Ergebnisse bei gleichem Zufall).

## Anti-Ziele

- Free for all darf sich nicht verändern oder langsamer werden.
- Kein Start, der minutenlang blockiert: Kartenwerte laden im Hintergrund.
- Kein Run, der durch fehlende Daten hängen bleibt (z. B. Stein ohne passende Karte).

## Rahmen

- Vanilla-JS-PWA, Dateien: index.html, app.js, battle.js (Sim + Arena), neu: cardlocke.js (reine Logik,
  in Node testbar wie orden.js).
- Kartendaten von TCGdex. Pro Karte eine Anfrage an `/v2/en/cards/{id}` (KP, Typ, Angriffe, Rückzug,
  Schwäche, Resistenz, Seltenheit, Stufe, `evolveFrom`, Kategorie). Lokaler Name und Bild aus der
  vorhandenen Gesamtliste der Sessionsprache (`getAllCards`), Bild sonst aus der englischen Ausgabe.
- Sandbox erreicht TCGdex nicht: Tests mit nachgestellten Antworten.

## Ansätze (Claude, Nutzer hat das Wie übergeben)

1. **Kampf-Engine erweitern + eigene Logikdatei** (gewählt): `Battle.Sim` bekommt optionale Teams,
   variable Platzzahl, zweite Attacke und Schillern; ohne diese Optionen verhält es sich wie bisher.
   Run-Regeln in `cardlocke.js`, Oberfläche in app.js. Vorteil: ein Kampfsystem, alle Effekte gleich,
   Regeln in Node testbar.
2. Eigene Team-Engine neben Free for all: doppelter Code, Effekte laufen auseinander. Verworfen.
3. Alles in app.js: nicht ohne Browser testbar. Verworfen.

## Kartenpool (Claude)

- Pool = Karten der gewählten Session-Sets (inkl. Extra-Sets wie beim Wanted). Ohne gewählte Sets:
  die Sets der gescannten Karten. Ohne beides: Hinweis, dass Sets nötig sind.
- Nur Pokémon-Karten mit Bild.
- Werte-Cache in `localStorage` (`KEY + '.pool'`), pro Karten-ID ein kompakter Datensatz; geräteweit,
  sessionübergreifend nutzbar.
- Hintergrund-Lader: solange der Cardlocke-Bildschirm offen ist, 4 Anfragen gleichzeitig, bis der Pool
  vollständig ist. Fortschritt in der Übersicht.
- Start möglich, sobald mindestens 30 Pokémon-Karten bekannt sind (oder der ganze Pool, wenn kleiner).
- **Stärke** einer Karte: `KP × max(Schaden, 20) × Bonus²`, Bonus = Art-Rare-Bonus × ex-Malus wie im
  Free for all. Für Kurven zählt der **Rang** (0 = schwächste, 1 = stärkste bekannte Karte).

## Schwierigkeitskurve (Claude, Startwerte, per Testsimulation nachjustiert)

Stufe s beginnt bei 1.

- Gegnerzahl: `min(10, 1 + floor((s − 1) / 3))` → Stufe 1: 1, Stufe 4: 2, … Stufe 28: 10.
- Gegner-Stärke: Rangfenster `[hi − 0,3; hi]` mit `hi = min(1; 0,2 + 0,03 × (s − 1))`.
- Gegner-Level: bis Stufe 14 Level 1, danach `1 + floor((s − 15) / 5)`.
- Angebot: 3 verschiedene Karten aus dem Rangfenster `[0; min(1; 0,3 + 0,03 × (s − 1))]`.
- Arenakampf: Arenaleiter eines Typs mit genug Karten im Pool; Gegner nur dieses Typs,
  Anzahl `min(10, normal + 1)`, Stärkefenster +0,1, Level +1.

## Events

Nach Sieg und Kartenwahl, ab Stufe 10, 5 %. Je Event gleiche Chance.

- **Händler:** wählt eine zufällige eigene Karte und bietet dafür eine Pool-Karte mit ähnlichem Rang
  (±0,08, sonst nächstliegend) und gleichem Level an. Annehmen oder ablehnen. Die neue Karte ist nicht
  schillernd und hat keine gelernte Attacke (Claude).
- **Entwicklungsstein:** zufälliger Typ, kommt in den Beutel (Claude: Beutel statt Sofort-Verbrauch, damit
  ein Stein nicht verfällt). Einsetzbar zwischen Kämpfen in der Übersicht auf eine eigene Karte dieses
  Typs mit normaler Seltenheit (Common, Uncommon, Rare, Rare Holo), wenn im Pool eine Karte mit
  `evolveFrom` = englischer Name der Karte und normaler Seltenheit existiert. Level, Schillern und
  gelernte Attacke bleiben.
  Steine: Feuerstein, Wasserstein, Blattstein, Donnerstein, Mondstein (Psycho), Kampfstein, Finsterstein,
  Metallstein, Drachenstein, Funkelstein (Farblos), Glitzerstein (Fee).
- **Neue Attacke:** zufällige Attacke aus allen 55 (Typ und Stufe zufällig). Spieler wählt die Karte.
  Höchstens 2 Attacken pro Karte, jede mit eigenem Cooldown. Hat die Karte schon 2, ersetzt die neue
  eine der beiden nach Wahl. Ablehnen möglich.
- **Wundertausch:** Spieler gibt eine Karte seiner Wahl ab und bekommt eine zufällige Pool-Karte
  (beliebige Stärke) mit gleichem Level; 0,4 % schillernd. Ablehnen möglich.

## Arenaleiter (Claude)

11, einer pro Typ, je Name, Beiname, Emoji, Spruch, Ordenname. Intro vor dem Kampf, Spruch bei Sieg
oder Niederlage.

## Kampf (Engine)

- `new Sim(cards, rnd, { teams: true })`: jede Karte hat `team` ('p' oder 'e'); alle betreten den Ring
  sofort (Plätze = Kartenzahl, max. 15); eigene unten, Gegner oben aufgestellt.
- Gegner = andere Team-Mitglieder; alle Schadens- und Zielstellen nutzen `foesOf` (auch Kettenblitz).
  Selbsttreffer durch Verwirrung bleiben.
- Kampfende: ein Team hat niemanden mehr → anderes Team gewinnt (`sim.winTeam`).
- Zweite Attacke: Karte bringt `moves: [{k, tier}]` mit; jede Attacke hat eigenes `next` und eigenen
  Cooldown; bewegt wird sich auf die Reichweite der nächsten bereiten Attacke.
- Schillernd: alle Cooldowns × 0,85, Renderer zeichnet Glitzer-Leuchten.
- Renderer: Team-Markierung unter den Füßen (eigene blau, Gegner rot).

## Run-Zustand (pro Session, `s.cardlocke`)

`{ mode, stage, losses, phase, team: [{id, level, shiny, moves, kos}], bag: {typ: anzahl}, offer, event,
gym, best, wins }`. Phasen: start (Modus), pick, fight, event, gym-intro, over. Rekord `best` bleibt nach
Run-Ende. Speicherung über das vorhandene `save()`.

## Übersicht unter dem Kampf

Kopfzeile: Stufe, Modus, Niederlagen übrig (Normal), Rekord, Pool-Ladefortschritt.
Beutel: Steine mit „Einsetzen“ auf passende Karten.
Karten: Bild, Name, Lv, ✨, KP, Schaden, Attacken (Name, Typfarbe, Cooldown in s), K.o. im Run.

## Dem Bauenden überlassen

Genaue Optik der Auswahl-Karten, Event-Dialoge und Arenaleiter-Texte; Feinwerte der Kurve nach
Testsimulation (Ziel: frühe Stufen leicht, ab ~25 spürbar schwer, Gegner-Level ab 15).
