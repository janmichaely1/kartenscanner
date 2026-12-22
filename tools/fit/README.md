# fit.js neu bauen (z. B. nach neuen Sets)

1. Ordner `data` anlegen: aus github.com/PokeAPI/pokeapi die CSV-Dateien `pokemon_species`, `pokemon_moves`, `moves`, `pokemon`, `pokemon_egg_groups`, `pokemon_types` (`data/v2/csv`), dazu github.com/tcgdex/cards-database als `data/tcg`.
2. `python3 cards.py` liest die Karten als Text ein (`data/cards.json`).
3. `node build.js` schreibt `fit.js`. Die Regeln stehen in `table.js`, Merkmale von Hand in `build.js` (Listen in `L`).
