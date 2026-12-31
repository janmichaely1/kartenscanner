// Die drei Seen (Sinnoh, Wunsch von Jan, 31.12.2026): Selfe, Vesprit und Tobutz geben je einen sehr langen Auftrag. Dafür bricht der Bonus ein Limit: 3 Attacken, 2 Items, 130 % KP. Regeln ohne DOM. Prüfen: node tools/seen-pruefen.js
// Kommt nur in REGION (run.region). Das Feld setzt bisher niemand, also ist alles abgeschaltet
// run.see = { war: [wer schon da war], neu: wer gerade einen Auftrag anbietet, a: laufender Auftrag { k, p, n, z: { Typ: Besiegte }, T: [Typen] }, lohn: { k, id, w: [3 Attacken] } }
// Am Pokémon: gef = Gefährte bei Vesprit und Tobutz (solange der Auftrag läuft) · zwei = trägt 2 Items · drei = dritte Attacke · wille = bis 130 % KP (Wirkung in battle.js)
(function (root) {
  'use strict';
  const REGION = 4, CHANCE = 0.02 /* je geschaffter Stufe */, JE = 15, HEIL = 20 /* Tobutz: so oft seine KP (Wert von Jan) */, ANTEIL = 0.03 /* seltenere Typen zählen bei Selfe nicht, sonst wird er nie fertig */;
  // mit: Auftrag für ein gewähltes Pokémon (Gefährte), das danach dieses Kennzeichen bekommt
  // karte: Kartenbild · kopf: Ausschnitt mit dem Gesicht [links, oben, Breite] in Pixeln des großen Bilds (600 × 825)
  const WER = {
    selfe: { n: 'Selfe', pr: 'Prüfung des Wissens', col: '#f7c531', karte: 'swsh/swsh10/065', kopf: [252, 98, 204], d: () => 'Besiege ' + JE + ' Gegner von jedem Typ.', bonus: 'Ein Pokémon lernt eine 3. Attacke. Alle seine Abklingzeiten sind 10 % kürzer.' },
    vesprit: { n: 'Vesprit', pr: 'Prüfung des Herzens', col: '#ff7fae', karte: 'swsh/swsh10/066', kopf: [277, 80, 160], n0: 40, mit: 'zwei', d: (a, w) => (w || 'Ein Pokémon deiner Wahl') + ' muss 40 gewonnene Kämpfe überstehen.', bonus: 'Dieses Pokémon trägt ab dann 2 Items.' },
    tobutz: { n: 'Tobutz', pr: 'Prüfung des Willens', col: '#5cc0f2', karte: 'swsh/swsh10/067', kopf: [247, 80, 160], n0: HEIL, mit: 'wille', d: (a, w) => (w || 'Ein Pokémon deiner Wahl') + ' muss insgesamt das ' + HEIL + '-Fache seiner KP heilen.', bonus: 'Dieses Pokémon kann dann bis auf 130 % seiner KP geheilt werden und startet so jeden Kampf.' }
  };
  const eigene = run => [...(run.team || []), ...(run.bank || [])];
  // Nach jeder geschafften Stufe
  function stufe(run, rnd) {
    const S = run.see || {}; if (run.region !== REGION || S.a || S.neu || S.lohn) return false;
    const L = Object.keys(WER).filter(k => !(S.war || []).includes(k)); if (!L.length || rnd() >= CHANCE) return false;
    run.see = { ...S, neu: L[Math.floor(rnd() * L.length)] }; return true;
  }
  // Typen, die in den Sets oft genug vorkommen
  function typen(P) { const z = {}; let n = 0; for (const c of Object.values(P)) if (c && !c.skip && c.type) { z[c.type] = (z[c.type] || 0) + 1; n++; } return Object.keys(z).filter(t => z[t] / n >= ANTEIL); }
  // m: der Gefährte bei Vesprit und Tobutz
  function annehmen(run, P, m) {
    const S = run.see, k = S && S.neu; if (!k || (WER[k].mit && !m)) return false;
    if (WER[k].mit) m.gef = true; const T = k === 'selfe' ? typen(P) : null; delete S.neu; S.war = [...(S.war || []), k];
    S.a = { k, p: 0, n: T ? T.length * JE : WER[k].n0, ...(T ? { T, z: {} } : {}) }; return true;
  }
  const partner = run => eigene(run).find(m => m.gef) || null;
  // Der Gefährte ist nicht mehr da (entlassen, getauscht …): Man wählt einen neuen, die Zählung beginnt von vorn. fort: gerade in Pension oder Zerrwelt
  const verwaist = (run, fort) => !!(run.see && run.see.a && WER[run.see.a.k].mit) && !partner(run) && !(fort || []).some(m => m.gef);
  function neuerPartner(run, m) { if (!m || !run.see || !run.see.a || !WER[run.see.a.k].mit) return false; for (const x of eigene(run)) delete x.gef; m.gef = true; run.see.a.p = 0; return true; }
  function selfeZahl(a, foes) { const z = { ...a.z }; for (const L of foes || []) for (const t of L) if (a.T.includes(t)) z[t] = Math.min(JE, (z[t] || 0) + 1); return z; }
  const rund = x => Math.round(x * 1000) / 1000;
  const summe = z => Object.values(z).reduce((s, x) => s + x, 0);
  // Nach jedem Kampf. q = { won, foes: [Typen je besiegtem Gegner], mine: [{ id, ko, heil: Heilung in diesem Kampf als Vielfaches seiner KP }] }. Rückgabe: { a, vor, fertig } oder null
  function kampf(run, q) {
    const S = run.see, a = S && S.a; if (!a) return null; const vor = a.p;
    if (a.k === 'selfe') { a.z = selfeZahl(a, q.foes); a.p = summe(a.z); }
    else { const m = partner(run), f = m && q.mine.find(x => x.id === m.id); if (a.k === 'tobutz') a.p = Math.min(a.n, rund(a.p + (f && f.heil || 0))); else if (q.won && f && !f.ko) a.p++; }
    const fertig = a.p >= a.n; if (fertig) { delete S.a; S.lohn = { k: a.k }; if (WER[a.k].mit) { const m = partner(run); delete m.gef; m[WER[a.k].mit] = true; S.lohn.id = m.id; } }
    return { a, vor, fertig };
  }
  const api = { REGION, CHANCE, JE, WER, stufe, typen, annehmen, partner, verwaist, neuerPartner, selfeZahl, summe, kampf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Seen = api;
})(typeof self !== 'undefined' ? self : this);
