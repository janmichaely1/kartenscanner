// Hoenn-Event „Pandirs Tanz“ (Jan, 02.01.2027): Pandir torkelt Schritte vor, man tippt sie nach. Jede Runde kommt ein Schritt dazu, je weiter man kommt, desto mehr Erfahrung gibt es für alle.
// Nur die Regeln (ohne DOM, in Node testbar). Tanzboden und Ablauf: tanz-ui.js, Aussehen: tanz.css. Prüfen: node tools/tanz-pruefen.js
// e = run.event: f = Schritte des ganzen Tanzes (Felder 0 bis 3), n = geschaffte Runden, i = Schritte in dieser Runde, ende = 'klar' | 'aus', falsch = zuletzt falsch getipptes Feld, up = [[id, EP, Level vorher, Level jetzt], …]
(function (root) {
  'use strict';
  const START = 3, RUNDEN = 8, FELDER = 4; // Runde 1 hat 3 Schritte, Runde 8 hat 10
  const EP = [0, 15, 30, 50, 75, 105, 140, 185, 240]; // Erfahrung für alle nach so vielen geschafften Runden (insgesamt, nicht je Runde)
  const TEMPO = [640, 610, 580, 550, 520, 490, 460, 430]; // ms je Schritt beim Vormachen
  const schritte = e => START + e.n; // so viele Schritte hat die laufende Runde
  function neu(e, rnd) { // nie dreimal dasselbe Feld hintereinander
    e.f = []; while (e.f.length < START + RUNDEN - 1) { const k = Math.floor(rnd() * FELDER), l = e.f.length; if (l > 1 && e.f[l - 1] === k && e.f[l - 2] === k) continue; e.f.push(k); }
    e.n = 0; e.i = 0;
  }
  // Ein getippter Schritt: 'ja' (weiter), 'runde' (Runde geschafft), 'klar' (alle Runden geschafft), 'aus' (falsches Feld, der Tanz ist vorbei), null (zählt nicht)
  function tipp(e, k) {
    if (!e.f || e.ende || !(k >= 0 && k < FELDER)) return null;
    if (e.f[e.i] !== k) { e.ende = 'aus'; e.falsch = k; return 'aus'; }
    if (++e.i < schritte(e)) return 'ja';
    e.i = 0; if (++e.n < RUNDEN) return 'runde'; e.ende = 'klar'; return 'klar';
  }
  const api = { START, RUNDEN, FELDER, EP, TEMPO, schritte, neu, tipp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tanz = api;
})(typeof self !== 'undefined' ? self : this);
