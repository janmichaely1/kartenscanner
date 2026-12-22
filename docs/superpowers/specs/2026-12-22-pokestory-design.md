# Pokestory – Entwurf (dritter Modus)

Stand: 22.12.2026, v197. Freigegeben im Chat, mit doppelt so vielen Kapiteln und Szenen wie vorgeschlagen.

## Absicht

Ein Erzählspiel neben Free for all und Cardlocke. Entscheidungen formen Welt, Aufgaben und Team. Das Wort „Karte“
kommt darin nicht vor; Bilder zeigen nur, wem man begegnet. Text steht im Mittelpunkt, Ton ist Fantasy für Erwachsene.

## Ansätze

1. **Kapitel-Regie (gewählt):** Konflikt, Ort und Figuren mit Geheimnis (`w1`/`w2`) je Kapitel; die Regie wählt passende Szenen.
2. Reiner Zufall: schneller gebaut, wirkt beliebig.
3. Fertige Kapitelbäume: beim zweiten Mal bekannt.

## Dateien

- `pokestory.js` Regie und Regeln, ohne Oberfläche. `pokestory-ui.js`, `pokestory.css` Leseansicht, Beutel, Pokéball, Aufgabe.
- `ps-kapitel1.js`, `ps-kapitel2.js` je 6 Kapitelarten mit 14 Szenen. `ps-szenen.js` Begegnungen, Wege, Orte, Lager, Kämpfe, Fäden.
- `ps-daten.js` Namen, Orte, Dinge, kurze Bausteine. `ps-wesen.js` Verhalten aller 1025 Arten in eigenen Worten, aus den Beschreibungstexten.
- Szenenformat: Kommentar über `parse()` in `pokestory.js`. Nach Textänderungen `node tools/pokestory-pruefen.js` ausführen.

## Regeln

- Kapitel: Auslöser, 3 Spuren, Füllszenen, Wendung, Krise, Entscheidung, Nachklang; danach 3 Wege zu neuen Kapiteln.
- Kampf: 3–5 Textabschnitte. Güte der Entscheidung zählt am meisten, dazu verdeckt Typ, Stärke, Zustand, Vertrauen, Glück.
- Tod eines Partners: erst wenn sich in derselben Lage schlechte Entscheidungen (oder großes Pech) gehäuft haben und man danach
  eine ausdrückliche Warnung übergeht.
- Figuren erinnern sich (`~A …`), Fäden (`F:dank`, `p~` …) kehren in späteren Kapiteln zurück.
- Spielstand: `session.pokestory`, nur auf dem Gerät.

## Nicht-Ziele

Kein Rundenkampf, keine Arena, keine Freitext-Eingabe, keine KI in dieser Fassung, kein gemeinsames Spielen.
