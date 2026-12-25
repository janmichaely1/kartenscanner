// Turnier-Modi für Free for all: Regeln ohne Oberfläche (die steht in app.js).
//   half = 50 %, king = Kill-King, team = Teammodus (Teamgröße einstellbar, Turnierbaum), tag = Tag-Team (Paare)
(function (root) {
  'use strict';
  const LAST = 10; // 50 %: weniger als 10 übrig = letzte Runde
  const TEAM = 5, TEAM_MIN = 2, TEAM_MAX = 10, FIGHT_MAX = 180; // Teamkampf: nach 3 Minuten entscheidet, wer mehr Pokémon (dann KP) hat
  const MODES = {
    ffa: { n: 'Klassisch', em: '⚔️', min: 2, txt: 'Alle gegen alle. Wer zuletzt steht, gewinnt.' },
    half: { n: '50 %', em: '✂️', min: 2, txt: 'Nach jeder Runde kommt die bessere Hälfte der Rangliste weiter. Sind weniger als 10 übrig, beginnt die letzte Runde.' },
    king: { n: 'Kill-King', em: '👑', min: 2, txt: 'Wer jemanden besiegt, verlässt die Arena, wird geheilt und stellt sich hinten an. Die letzten 10 kämpfen, bis einer steht.' },
    team: { n: 'Teammodus', em: '🛡️', min: 4, rule: true, txt: 'Team gegen Team. Das Siegerteam kommt im Turnierbaum weiter, bis zum Finale.' },
    tag: { n: 'Tag-Team', em: '🤝', min: 4, rule: true, txt: 'Alle gegen alle, aber zu zweit. Erst wenn beide Partner besiegt sind, kommt das nächste Paar.' }
  };
  const RULES = { random: 'Zufall', type: 'Gleicher Typ', set: 'Gleiches Set', own: 'Selbst wählen' };
  const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // 50 %: so viele kommen weiter (ungerade Zahl aufgerundet), 0 = das war die letzte Runde
  const advance = n => n < LAST ? 0 : Math.ceil(n / 2);
  // Runden insgesamt bei n Teilnehmern
  const rounds = n => { let r = 1; while (n >= LAST) { n = advance(n); r++; } return r; };

  // Gruppen zu je `size` bilden. rule: 'random', 'type' oder 'set'; key(card, rule) liefert { k, n } (Schlüssel, Name).
  // Was in einem Typ oder Set übrig bleibt, wird zu gemischten Gruppen aufgefüllt. Rückgabe: [{ n, mixed, cards }]
  function groups(cards, size, rule, key, rnd = Math.random) {
    const L = shuffle(cards, rnd), out = []; let rest = L;
    if (rule !== 'random') {
      const by = new Map(); rest = [];
      for (const c of L) { const q = key(c, rule); if (!by.has(q.k)) by.set(q.k, { n: q.n, cards: [] }); by.get(q.k).cards.push(c); }
      for (const g of by.values()) {
        const full = Math.floor(g.cards.length / size);
        for (let i = 0; i < full; i++) out.push({ n: g.n + (full > 1 ? ' ' + (i + 1) : ''), mixed: false, cards: g.cards.slice(i * size, (i + 1) * size) });
        rest.push(...g.cards.slice(full * size)); // Übrige desselben Typs bleiben nebeneinander
      }
    }
    const mix = []; for (let i = 0; i < rest.length; i += size) mix.push(rest.slice(i, i + size));
    mix.forEach((c, i) => out.push({ n: rule === 'random' ? 'Team ' + (i + 1) : 'Gemischt' + (mix.length > 1 ? ' ' + (i + 1) : ''), mixed: rule !== 'random', cards: c }));
    return out;
  }
  const teamSize = v => Math.max(TEAM_MIN, Math.min(TEAM_MAX, Math.round(+v) || TEAM));
  // Teammodus: Teams aus `size`, der Rest bildet ein kleineres. Reicht es nicht für zwei volle, gibt es zwei möglichst gleich große Teams.
  function teams(cards, rule, key, rnd = Math.random, size = TEAM) {
    return shuffle(groups(cards, cards.length < 2 * size ? Math.ceil(cards.length / 2) : size, rule, key, rnd), rnd).map((t, i) => ({ ...t, id: i }));
  }
  // Tag-Team: Paare; bleibt eine Karte allein, wird das letzte Paar zum Dreierteam
  function pairs(cards, rule, key, rnd = Math.random) {
    const L = groups(cards, 2, rule, key, rnd), i = L.findIndex(g => g.cards.length === 1);
    if (i >= 0 && L.length > 1) { const [one] = L.splice(i, 1); L[L.length - 1].cards.push(...one.cards); }
    return L.map((t, id) => ({ ...t, id }));
  }
  // Selbst gewählt: teams = [{ n, cards }]. Nächster freier Name „Team 1“, „Team 2“ …
  const freeName = (teams, w = 'Team') => { let i = 1; while (teams.some(t => t.n === w + ' ' + i)) i++; return w + ' ' + i; };
  // Rest zufällig verteilen: erst freie Plätze füllen (das kleinste Team zuerst), dann neue Teams anlegen
  function fill(teams, rest, size, w = 'Team', rnd = Math.random) {
    const L = shuffle(rest, rnd);
    while (L.length) {
      const t = teams.filter(x => x.cards.length < size).sort((a, b) => a.cards.length - b.cards.length)[0];
      if (t) t.cards.push(L.pop()); else { for (let i = Math.ceil(L.length / size); i > 0; i--) teams.push({ n: freeName(teams, w), cards: [] }); }
    }
    return teams;
  }
  // Turnierbaum: eine Runde aus der Liste der Teams. Ungerade Zahl: das letzte Team hat ein Freilos und steht nächste Runde vorn.
  function bracket(list) {
    const m = []; for (let i = 0; i + 1 < list.length; i += 2) m.push({ a: list[i], b: list[i + 1], win: null });
    return { matches: m, bye: list.length % 2 ? list[list.length - 1] : null };
  }
  const nextRound = r => [...(r.bye ? [r.bye] : []), ...r.matches.map(m => m.win)];
  const roundName = n => n === 2 ? 'Finale' : n <= 4 ? 'Halbfinale' : n <= 8 ? 'Viertelfinale' : n <= 16 ? 'Achtelfinale' : ''; // n = Teams in dieser Runde

  const api = { LAST, TEAM, TEAM_MIN, TEAM_MAX, FIGHT_MAX, MODES, RULES, advance, rounds, groups, teamSize, teams, pairs, freeName, fill, bracket, nextRound, roundName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Turnier = api;
})(typeof self !== 'undefined' ? self : this);
