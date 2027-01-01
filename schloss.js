// Begegnung „Kampfschloss“ (Kalos, Jan, 01.01.2027): drei Einladungen zur Wahl, ein Ehrenduell 3 gegen 3, und mit jedem Sieg steigt der eigene Adelstitel. Je Titel bekommt das Team den ganzen Run +2 % KP.
// Hier stehen Titel, Gegner und Briefe (ohne DOM, in Node testbar), unten die gemalten Briefe und Wappen. Ablauf in cardlocke.js (schloss…), Fenster in app.js (clSchloss…), Saal in arena-schloss.js. Prüfen: node tools/schloss-pruefen.js
// run.adel = { t: Titel (0–5), w: 0 männlich | 1 weiblich }, fehlt vor dem ersten Besuch
(function (root) {
  'use strict';
  const TCG = 'https://assets.tcgdex.net/de/';
  const TITEL = [['Baron', 'Baronin'], ['Vicomte', 'Vicomtesse'], ['Graf', 'Gräfin'], ['Marquis', 'Marquise'], ['Herzog', 'Herzogin'], ['Großherzog', 'Großherzogin']], MAX = TITEL.length - 1, KP = 2; // KP: Prozent je Titel (Vorschlag aus dem Doc)
  // Briefe: lv = Level der Gegner gegenüber einem normalen Gegner dieser Stufe (Werte aus dem Doc). Lohn von Claude: Jeder Brief bringt alles vom vorigen und etwas dazu
  const BRIEFE = [
    { n: 'Einfacher Brief', lv: 1, bonbon: 2, item: 0, energie: 0, wer: ['tierno', 'trovato', 'sannah', 'serena'], c: ['#f4ead2', '#cdb78c', '#b8262e', '#ff9a8a'] },
    { n: 'Silberner Brief', lv: 1.15, bonbon: 2, item: 1, energie: 0, wer: ['connie', 'citro', 'astrid'], c: ['#eef4fc', '#93a5bf', '#2c5cae', '#a8ccff'] },
    { n: 'Goldener Brief', lv: 1.3, bonbon: 2, item: 1, energie: 2, wer: ['narcisse', 'dracena'], c: ['#ffeaa0', '#d29a2c', '#6a2a9c', '#dcaaff'] }
  ];
  // Gegner aus Kalos mit Bildern echter Karten. t: Typ ihrer Pokémon, r: ihr Titel, w: weiblich
  const WER = {
    tierno: { n: 'Tierno', card: 'xy/xy9/112', t: 'Water', r: 0, w: 0, q: 'Meine Pokémon tanzen dich aus dem Saal! Und fünf, sechs, sieben, acht!', lose: 'Aus dem Takt gekommen? Passiert den Besten.' },
    trovato: { n: 'Trovato', card: 'xy/xyp/XY33', t: 'Colorless', r: 0, w: 0, q: 'Ä-ähm, ich trage das hier nur kurz in meinen Pokédex ein. Dann können wir.', lose: 'Das … das schreibe ich mir gleich auf!' },
    sannah: { n: 'Sannah', card: 'swsh/swsh8/263', t: 'Fairy', r: 1, w: 1, q: 'Ein echtes Schloss! Komm, wir kämpfen, und danach tanzen wir!', lose: 'Das war so schön! Noch mal, ja?' },
    serena: { n: 'Serena', card: 'swsh/swsh12/193', t: 'Fire', r: 1, w: 1, q: 'Gib nicht auf, bis es vorbei ist. Ich tue es auch nicht!', lose: 'Kopf hoch. Beim nächsten Brief wird es besser.' },
    connie: { n: 'Connie', card: 'xy/xy3/111', t: 'Fighting', r: 2, w: 1, q: 'Auf Rollschuhen übers Parkett? Ich darf das. Los, zeig mir eure Verbindung!', lose: 'Ihr zwei müsst noch besser zusammenwachsen!' },
    citro: { n: 'Citro', card: 'sv/sv08/243', t: 'Lightning', r: 3, w: 0, q: 'Die Zukunft ist jetzt, dank der Wissenschaft! Bitte etwas Abstand, falls es knallt.', lose: 'Alles genau nach Berechnung. Fast alles.' },
    astrid: { n: 'Astrid', card: 'xy/g1/66', t: 'Psychic', r: 3, w: 1, q: 'Dein Brief lag schon auf meinem Tisch, bevor er geschrieben war.', lose: 'So stand es geschrieben.' },
    narcisse: { n: 'Narcisse', card: 'swsh/swsh6/198', t: 'Water', r: 4, w: 0, q: 'Ein Kampf ist wie ein gutes Menü: perfekt für einen Augenblick, dann vorbei.', lose: 'Die Vorspeise war gelungen. Der Rest braucht Würze.' },
    dracena: { n: 'Dracena', card: 'sv/sv08/231', t: 'Dragon', r: 5, w: 1, q: 'Ach, wie reizend! Meine Drachen haben sich schon so auf Besuch gefreut.', lose: 'Nicht traurig sein. Möchtest du eine Tasse Tee?' }
  };
  for (const k in WER) WER[k].img = TCG + WER[k].card + '/high.webp';
  const titel = a => a ? TITEL[a.t][a.w ? 1 : 0] : '', gegner = k => { const g = WER[k]; return g ? TITEL[g.r][g.w] + ' ' + g.n : ''; };
  const kp = a => a ? (a.t + 1) * KP : 0; // Prozent mehr KP. Schon der erste Titel zählt
  const mods = (run, m) => run && run.adel ? { ...m, hpMul: ((m && m.hpMul) || 1) * (1 + kp(run.adel) / 100) } : m; // wie trainerMods in cardlocke.js
  // ======== Bilder ========
  const KRONE = [3, 3, 5, 5, 7, 7]; // Zacken je Titel
  function krone(t, x, y, b) { const n = KRONE[t], h = b * 0.42, s = b / (n - 1); let d = 'M' + (x - b / 2) + ' ' + y; for (let i = 0; i < n; i++) { const u = x - b / 2 + i * s, g = h * (1 - Math.abs(i - (n - 1) / 2) / (n - 1) * 0.35); d += 'L' + u.toFixed(1) + ' ' + (y - g).toFixed(1); if (i < n - 1) d += 'L' + (u + s / 2).toFixed(1) + ' ' + (y - h * 0.34).toFixed(1); } d += 'L' + (x + b / 2) + ' ' + y + 'Z';
    let p = ''; for (let i = 0; i < n; i++) p += '<circle cx="' + (x - b / 2 + i * s).toFixed(1) + '" cy="' + (y - h * (1 - Math.abs(i - (n - 1) / 2) / (n - 1) * 0.35) - 1).toFixed(1) + '" r="' + (t % 2 ? 2.5 : 1.9) + '" fill="' + (t % 2 ? '#fff' : '#ffe28a') + '" stroke="#6a3e08" stroke-width=".8"/>';
    return '<path d="' + d + '" fill="url(#swG)" stroke="#6a3e08" stroke-width="1.4" stroke-linejoin="round"/><rect x="' + (x - b / 2) + '" y="' + (y - 1) + '" width="' + b + '" height="5.600" rx="1.600" fill="url(#swG)" stroke="#6a3e08" stroke-width="1.200"/><circle cx="' + x + '" cy="' + (y + 1.8) + '" r="1.700" fill="#e03a4a"/><circle cx="' + (x - b * 0.28) + '" cy="' + (y + 1.8) + '" r="1.300" fill="#5ab4ff"/><circle cx="' + (x + b * 0.28) + '" cy="' + (y + 1.8) + '" r="1.300" fill="#5ab4ff"/>' + p; }
  // Wappen des eigenen Titels: Schild mit Pokéball, darüber die Krone, mit jedem Titel prächtiger. Ab Graf gekreuzte Schwerter, ab Herzog ein Hermelinmantel
  function wappen(t, cls) {
    const schwert = s => '<g transform="rotate(' + s * 42 + ' 50 62)"><path d="M47.600 20 50 14l2.400 6v66h-4.800z" fill="url(#swS)" stroke="#33415c" stroke-width="1"/><rect x="41" y="84" width="18" height="4" rx="2" fill="url(#swG)" stroke="#6a3e08"/><rect x="48" y="88" width="4" height="9" fill="#7a2430"/><circle cx="50" cy="99" r="3" fill="url(#swG)" stroke="#6a3e08"/></g>';
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 100 112" aria-hidden="true"><defs><linearGradient id="swG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#f0bc42"/><stop offset="1" stop-color="#a86a14"/></linearGradient><linearGradient id="swS"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b8c8e0"/><stop offset="1" stop-color="#7a8cab"/></linearGradient><linearGradient id="swB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a7ce8"/><stop offset="1" stop-color="#16286e"/></linearGradient><linearGradient id="swR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d83a4c"/><stop offset="1" stop-color="#6e1226"/></linearGradient></defs>' +
      (t > 3 ? '<path d="M50 28C30 26 14 30 8 40c5 8 5 42-2 58 12 6 26 2 30 8h28c4-6 18-2 30-8-7-16-7-50-2-58-6-10-22-14-42-12z" fill="url(#swR)" stroke="#f6ecd8" stroke-width="4" stroke-linejoin="round"/><path d="M8 40c5 8 5 42-2 58M92 40c-5 8-5 42 2 58" fill="none" stroke="#3a2a24" stroke-width="1.600" stroke-dasharray="1.600 7"/>' : '') + (t > 1 ? schwert(1) + schwert(-1) : '') +
      '<path d="M24 36c9 2 18 0 26-5 8 5 17 7 26 5 2 26-2 50-26 64C26 86 22 62 24 36z" fill="url(#swB)" stroke="url(#swG)" stroke-width="4" stroke-linejoin="round"/><path d="M24 36c9 2 18 0 26-5v69C26 86 22 62 24 36z" fill="#fff" opacity=".1"/>' +
      '<circle cx="50" cy="61" r="14" fill="#fdf6e4" stroke="#6a3e08" stroke-width="1.400"/><path d="M36 61a14 14 0 0 1 28 0z" fill="#e0384a" stroke="#6a3e08" stroke-width="1.400"/><path d="M36 61h28" stroke="#3a2410" stroke-width="3"/><circle cx="50" cy="61" r="4.600" fill="#fff" stroke="#3a2410" stroke-width="2.200"/>' +
      Array.from({ length: t + 1 }, (_, i) => '<path transform="translate(' + (50 + (i - t / 2) * 6.6).toFixed(1) + ' ' + (82 - Math.abs(i - t / 2) * 1.2).toFixed(1) + ')" d="M0-3.400 1-1 3.400-.9 1.500.7 2.200 3.200 0 1.800-2.200 3.200-1.500.7-3.400-.9-1-1z" fill="#ffe28a"/>').join('') + krone(t, 50, 26, 30 + t * 3) + '</svg>';
  }
  // Brief mit Siegel. Die Klappe (.swK) öffnet sich beim Antippen, dann schiebt sich die Karte (.swC) heraus
  function brief(i) { const [h, d, s, l] = BRIEFE[i].c; return '<svg viewBox="0 0 100 92" aria-hidden="true"><path d="M4 30h92v56a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="' + d + '"/><g class="swC"><rect x="13" y="33" width="74" height="50" rx="2" fill="#fffdf4" stroke="' + d + '"/><path d="M24 45h52M24 53h52M24 61h34" stroke="#8a7a60" stroke-width="2.400" stroke-linecap="round" opacity=".55"/></g>' +
    '<path d="M4 30 50 62 96 30v56a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="' + h + '" stroke="' + d + '" stroke-width="1.400" stroke-linejoin="round"/><path d="M5 88 42 56M95 88 58 56" stroke="' + d + '" stroke-width="1.400"/>' + (i === 2 ? '<path d="M9 40v44h82V40" fill="none" stroke="#fff6cf" stroke-width="1.200" opacity=".8"/>' : '') +
    '<g class="swK"><path d="M4 30 50 66 96 30z" fill="' + h + '" stroke="' + d + '" stroke-width="1.600" stroke-linejoin="round"/><path d="M12 31.500 50 61 88 31.500" fill="none" stroke="#fff" opacity=".6" stroke-width="1.200"/><g><path d="M50 47c5-2 8 1 11 4 4 3 4 7 2 11-1 5-5 7-9 8-5 2-9 0-13-3-4-3-5-7-4-12 2-5 8-7 13-8z" fill="' + s + '"/><circle cx="50" cy="59" r="8.400" fill="none" stroke="' + l + '" stroke-width="1.200" opacity=".8"/><path d="M44 62v-6l3 2.600L50 54l3 4.600 3-2.600v6z" fill="' + l + '"/></g></g></svg>'; }
  const api = { TITEL, MAX, KP, BRIEFE, WER, titel, gegner, kp, mods, wappen, brief };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Schloss = api;
})(typeof self !== 'undefined' ? self : this);
