# Cardlocke Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cardlocke-Spielmodus (Team aus max. 5 Karten, Stufen, Events, Arenaleiter, Normal/Nuzlocke) im Kampf-Bereich.

**Architecture:** `battle.js` bekommt optionale Teams, zweite Attacke und Schillern (Free for all unverändert). Run-Regeln als reine Logik in neuer `cardlocke.js` (Node-testbar). Kartenpool-Lader, Oberfläche und Übersicht in `app.js`/`index.html`.

**Tech Stack:** Vanilla JS, Canvas, localStorage, TCGdex REST, Node für Logiktests, Playwright (Python) mit nachgestellten Antworten für Browsertests.

**Spec:** `docs/superpowers/specs/2026-12-20-cardlocke-design.md`

## Global Constraints

- Free for all: gleiches Ergebnis bei gleichem Zufall (Regressionsvergleich mit fester Saat).
- Max. 5 eigene Karten, max. 10 Gegner, max. 15 im Ring.
- Angebote immer Level 1; Level-Bonus +5 % pro Level (vorhandenes `LEVEL_BONUS`).
- Schillern: 0,4 % je angebotener Karte, Cooldown × 0,85, einmal pro Karte, Gegner nie.
- Events ab Stufe 10 mit 5 %, Arenakampf ab Stufe 20 mit 3 %, nur nach Siegen.
- Normal: 2 Rückfälle auf `max(1, floor(s/10)*10)`, 3. Niederlage = Ende. Nuzlocke: Niederlage = Ende; K.o.-Karten nach Sieg entfernt.
- Version: battle.js?v=19, cardlocke.js?v=1, app.js?v=33, sw `kartenscanner-v44`, „Version 44“.

## Review Focus

1. Pool zu klein für ein Fenster (z. B. 1 Set mit wenigen Pokémon) → Fenster wird erweitert, nie leeres Angebot. Test in Task 2 (`offer_small_pool`).
2. Team voll und Angebot ist Kopie → Level-Up ohne Abgabe. Test in Task 2 (`pick_dup_full`).
3. Stein ohne passende Karte → Stein bleibt im Beutel, kein Absturz. Test in Task 2 (`stone_no_target`).
4. App neu geladen mitten im Kampf → Run steht wieder vor diesem Kampf (Phase `fight` startet Kampf neu). Browser-Test Task 4.
5. Freundbeschuss über Flächen, Zonen, Kette → nie Schaden im eigenen Team. Test in Task 1 (`no_friendly_fire`).

---

### Task 1: Teams, zweite Attacke, Schillern in der Engine

**Files:** Modify `battle.js` · Test `/home/claude/t_team.js` (außerhalb Repo, wie bisherige Testhelfer)

**Interfaces:**
- Produces: `new Battle.Sim(cards, rnd, opts)`; `opts.teams` (bool). Karte: `team` ('p'|'e'), `shiny` (bool), `moves` (Array, Länge 1–2, Einträge `null` = eigene Attacke oder `{k, tier}`). `sim.winTeam` ('p'|'e') nach Ende. `Battle.ATTACKS` und `Battle.TYPE_KEY` exportiert.
- Fighter: `f.moves = [{def, k, cd, next, trig}]`.

- [ ] Step 1: Tests: `ffa_regression` (simnew-Ausgabe mit Saat 7 vor/nach identisch), `no_friendly_fire` (200 Team-Kämpfe, jedes `hit`-Event mit `a.team === b.team` nur bei `a === b`), `team_end` (Ende sobald ein Team leer, `winTeam` gesetzt, alle starten im Ring), `two_moves` (Karte mit 2 Attacken castet beide Namen), `shiny_cd` (Cooldown × 0,85).
- [ ] Step 2: Laufen lassen, schlagen fehl.
- [ ] Step 3: Implementieren: `foesOf` filtert Team; Kettenblitz nutzt `foesOf`; Plätze = Kartenzahl im Team-Modus, Aufstellung eigene unten / Gegner oben; Ende im Team-Modus; `makeFighter` baut `moves`; `step` wählt bereite Attacke in Reichweite, `attack(a, m)` nutzt `m.def/m.k/m.cd`; Mew würfelt nur bei eigener Attacke.
- [ ] Step 4: Tests grün, Sim-Durchschnittsdauer Free for all unverändert.
- [ ] Step 5: Commit.

### Task 2: Run-Logik `cardlocke.js`

**Files:** Create `cardlocke.js` · Test `/home/claude/t_cl.js`

**Interfaces:**
- Consumes: Pool-Datensatz `{id, name, en, img, type, hp, dmg, atk, retreat, weak, resist, rarEn, stage, evolveFrom, stars, ex}`.
- Produces (`root.Cardlocke` / `module.exports`):
  - `newRun(mode) -> run` mit `{mode, stage:1, losses:0, phase:'pick', team:[], bag:{}, offer:null, event:null, gym:null, best:0, wins:0}`
  - `rank(poolMap) -> Array` sortiert nach `power`, je Eintrag `rank` 0…1
  - `curve(stage) -> {n, lo, hi, lvl}`; `offerWindow(stage) -> {lo, hi}`
  - `makeOffer(run, ranked, rnd) -> [{id, shiny}]` (3 verschiedene)
  - `applyPick(run, pick, releaseIdx?) -> 'levelup'|'add'|'needRelease'|'replaced'`
  - `enemies(run, ranked, rnd) -> [{id, level}]` (Arena: `run.gym` gesetzt → Typ-Team)
  - `afterWin(run, koIds, rnd) -> {event: string|null, gymNext: bool}`; `afterLoss(run) -> 'fallback'|'over'`
  - `trader(run, ranked, rnd) -> {give: idx, get: id}`; `wonder(run, idx, ranked, rnd)`; `stoneTargets(member, poolMap) -> [id]`; `useStone(run, type, idx, targetId)`; `randomMove(rnd) -> {k, tier}`; `learn(run, idx, move, replaceIdx?)`
  - Konstanten `GYMS` (11, `{k, name, title, emoji, quote, win, lose, badge}`), `STONES` (Typ-Schlüssel → Name), `NORMAL_RAR`.
- Werte aus Spec: Kurve, Fenster, Chancen 0,05 / 0,03 / 0,004, Händler-Fenster ±0,08.

- [ ] Step 1: Tests: `curve_values` (Stufe 1 → n 1, Stufe 28 → n 10, lvl 1 bis Stufe 14, Stufe 20 → 2), `offer_small_pool` (Pool 4 Karten → 3 Angebote), `pick_add/levelup/needRelease/pick_dup_full`, `shiny_once` (schillernde Kopie → shiny true, zweite ändert nichts außer Level), `loss_normal` (27 → 20, 3. Niederlage over), `loss_nuzlocke` (over), `win_nuzlocke_removes_ko`, `stone_target` / `stone_no_target`, `learn_replace`, `events_only_from_10` (Saat, 10000 Würfe Stufe 9 → 0 Events), `gym_rate` (~3 % ab 20), `gym_reward` (alle +1 Level, keine Wahl).
- [ ] Step 2: fehlschlagen lassen. Step 3: implementieren. Step 4: grün. Step 5: Commit.

### Task 3: Kartenpool-Lader

**Files:** Modify `app.js`

**Interfaces:**
- Produces: `clPoolIds(s) -> Promise<string[]>` (Set-Pool wie Wanted, Fallback Sets der Scans); `clPool` = Map aus localStorage `KEY + '.pool'`; `clLoad(s, onProgress)` lädt fehlende Datensätze, 4 parallel, stoppt beim Verlassen; Datensatz wie in Task 2.
- Nicht-Pokémon und Karten ohne Bild werden mit `{skip:true}` gemerkt, damit sie nicht erneut geladen werden.

- [ ] Step 1: Browsertest mit nachgestellten Set-/Kartenantworten: nach Öffnen von Cardlocke sind alle Pool-Karten im Cache, zweiter Aufruf lädt nichts.
- [ ] Step 2–4: implementieren, grün. Step 5: Commit.

### Task 4: Oberfläche

**Files:** Modify `app.js`, `index.html`, `battle.js` (Renderer), `sw.js`

- Kampf-Knopf → Wahl Free for all / Cardlocke. Cardlocke: laufender Run → fortsetzen; sonst Normal/Nuzlocke.
- Phasen-Ansichten im `btEnd`-Bereich: Kartenwahl (3 Karten, Kopie markiert „Level-Up“, ✨), Abgabe-Wahl, Kampf (Canvas), Event-Dialoge, Arena-Intro, Run-Ende mit Rekord und „Neuer Run“.
- Übersicht `#clOver` unter dem Canvas: Kopfzeile, Beutel mit Einsetzen, Kartenliste.
- Renderer: Team-Ring unter den Füßen (blau/rot), Schillern-Glitzer.
- Versionen laut Global Constraints.

- [ ] Step 1: Browsertest: Run starten, Karte wählen, Kampf ×2 bis Ende, Kartenwahl erscheint, Neuladen mitten im Kampf → gleicher Kampf startet neu, keine Konsolenfehler, Screenshot der Übersicht.
- [ ] Step 2–4: implementieren, grün. Free-for-all-Browsertest (e2b2) weiter grün.
- [ ] Step 5: Commit.

### Task 5: Balance und Auslieferung

- [ ] Step 1: Headless-Simulation von Runs mit einfacher Wahlstrategie (stärkste Karte nehmen), 50 Runs je Modus: erreichte Stufe Median 20–40 (Normal). Kurve nachjustieren, falls deutlich außerhalb.
- [ ] Step 2: Alle Tests, Push, `git status -sb` zeigt `## main...origin/main`.
