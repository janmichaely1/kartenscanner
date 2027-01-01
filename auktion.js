// Event für Paldea (Jan, 01.01.2027: „Auktion ist nice“): Kombu versteigert in Puerto Marinedo drei Kisten, geboten wird mit den Leveln eines eigenen Pokémon.
// Oben die Regeln (ohne DOM, in Node testbar), unten Kiste, Tresen und die Bildausschnitte. Prüfen: node tools/auktion-pruefen.js
// e = run.event: z = Karten-ID, die zahlt · u = Level je Gebot · K = Kisten [{ k: 'energy' | 'item' | 'mon', t/i/leg, wert, was, zu }] · i = Kiste, die gerade dran ist
//   g = Gebot, f = wer führt (-1 niemand, 0–2 Mitbieter, 3 du), raus = [4 × ausgestiegen], L = Grenzen der Mitbieter in Leveln, bl = Enigmara blufft, ph: 'biet' | 'weg' (Kiste vergeben)
(function (root) {
  'use strict';
  const DU = 3, AOKI = 0, ENIG = 1, ANGLER = 2;
  // Eigenarten: Aoki steigt früh aus. Enigmara blufft bei jeder zweiten Kiste (dann schwitzt sie und hört bald auf). Der Angler bietet nur auf Wasser, dafür hoch, und riecht es auch durch den Deckel
  const WER = [
    { n: 'Aoki', karte: 'sv/sv04/235', x: 0.48, y: 0.3, s: 0.5, art: 'Steigt früh aus', von: [0.3, 0.6] },
    { n: 'Enigmara', karte: 'sv/sv02/254', x: 0.55, y: 0.34, s: 0.52, art: 'Blufft gern', von: [0.8, 1.3], bluff: [0.35, 0.65] },
    { n: 'Angler', karte: 'sm/sm7/130', x: 0.6, y: 0.27, s: 0.48, art: 'Will nur Wasser', von: [0.9, 1.5] }
  ];
  const BLUFF = 0.5, DOPPELT = 0.35, VERDECKT = 6; // VERDECKT: So viel trauen die anderen der verdeckten Kiste zu, ihren Inhalt kennen sie nicht
  const nass = k => !!k && (k.nass || (k.t || []).includes('Water'));
  function auf(e, rnd) { // nächste Kiste kommt auf den Tisch, die Mitbieter eröffnen
    const k = e.K[e.i], w = k.zu ? VERDECKT : k.wert, z = ([a, b]) => Math.max(1, Math.round(w * (a + rnd() * (b - a)))) * e.u;
    e.bl = rnd() < BLUFF; e.L = [z(WER[AOKI].von), z(e.bl ? WER[ENIG].bluff : WER[ENIG].von), nass(k) ? z(WER[ANGLER].von) : 0];
    e.g = 0; e.f = -1; e.raus = [false, false, !nass(k), false]; e.ph = 'biet'; return runde(e, rnd);
  }
  const naechst = e => e.g + e.u;
  // Die anderen antworten, bis wieder du dran bist. Bist du raus, machen sie es unter sich aus. Rückgabe: was der Reihe nach passiert, [{ w, g } Gebot | { w, raus } | { zu: wer }]
  function runde(e, rnd) {
    const S = []; let n = 0;
    for (;;) {
      const neu = naechst(e); for (let w = 0; w < DU; w++) if (!e.raus[w] && w !== e.f && e.L[w] < neu) { e.raus[w] = true; S.push({ w, raus: true }); }
      const da = [0, 1, 2].filter(w => !e.raus[w] && w !== e.f);
      if (!da.length) { if (e.f === DU || e.raus[DU]) { e.ph = 'weg'; S.push({ zu: e.f }); } return S; }
      if (e.f !== DU && e.f >= 0 && !e.raus[DU] && (n > 1 || rnd() >= DOPPELT)) return S; // du bist dran
      const w = da[Math.floor(rnd() * da.length)]; e.g = neu; e.f = w; n++; S.push({ w, g: neu });
    }
  }
  function biete(e, rnd) { if (e.ph !== 'biet' || e.f === DU || e.raus[DU]) return null; e.g = naechst(e); e.f = DU; return [{ w: DU, g: e.g }, ...runde(e, rnd)]; }
  function passe(e, rnd) { if (e.ph !== 'biet' || e.f === DU || e.raus[DU]) return null; e.raus[DU] = true; return [{ w: DU, raus: true }, ...runde(e, rnd)]; }
  const schwitzt = (e, w) => w === ENIG && !!e.bl;

  // ---------- Bilder ----------
  const KOMBU = 'sv/sv07/138';
  const holz = (id, a, b, c) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".5" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>';
  // Maserung eines Bretts von (x, y), Breite w, Höhe h, immer gleich je Nummer
  const mas = (x, y, w, h, n) => { let d = ''; const r = i => { const v = Math.sin((n * 13 + i) * 78.233) * 43758.5; return v - Math.floor(v); }; for (let i = 0; i < 4; i++) { const Y = y + h * (0.18 + i * 0.21 + r(i) * 0.06), a = x + w * r(i + 9) * 0.25, l = w * (0.45 + r(i + 20) * 0.5); d += 'M' + a.toFixed(1) + ' ' + Y.toFixed(1) + 'q' + (l / 4).toFixed(1) + ' ' + (r(i + 5) * 4 - 2).toFixed(1) + ' ' + (l / 2).toFixed(1) + ' 0t' + (Math.min(l, x + w - a - 2) / 2).toFixed(1) + ' 0'; } return '<path d="' + d + '" fill="none" stroke="#4a260e" stroke-width="1.3" opacity=".38"/>'; };
  const nagel = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#2b1a12"/><circle cx="' + (x - 0.8) + '" cy="' + (y - 0.9) + '" r="1" fill="#c9b9a4"/>';
  const TISCH = '<svg class="auT" viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true"><defs>' + holz('auTa', '#d79a5c', '#b87940', '#8a5427') + holz('auTb', '#6e3f1e', '#522c14', '#2c1609') + '<linearGradient id="auTs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fc0"/><stop offset="1" stop-color="#173a78"/></linearGradient></defs>' +
    '<path d="M22 0h356l22 62H0z" fill="url(#auTa)"/><path d="M14 22h372M7 42h386" stroke="#6b3c19" stroke-width="1.6" opacity=".7"/>' + mas(30, 0, 330, 22, 1) + mas(16, 22, 360, 20, 2) + mas(10, 42, 370, 20, 3) +
    '<path d="M0 62h400v88H0z" fill="url(#auTb)"/><path d="M0 62h400v9H0z" fill="#e2ab6c"/><path d="M0 71h400" stroke="#2a1408" stroke-width="2.500"/>' +
    '<path d="M0 73h400v34' + Array.from({ length: 10 }, (_, i) => 'q-20 22-40 0').join('') + 'z" fill="url(#auTs)"/>' + Array.from({ length: 5 }, (_, i) => '<path d="M' + (i * 80 + 40) + ' 73h40v34q-20 22-40 0z" fill="#f4efe2"/>').join('') + '<path d="M0 73h400v11H0z" fill="#000" opacity=".22"/></svg>';
  // Kiste von vorn, leicht von oben. offen: Deckel steht hinten, drinnen Stroh, der Inhalt (HTML) steckt dahinter und schaut heraus
  const KDEF = '<defs>' + holz('auKa', '#d8a468', '#bd8346', '#96602e') + holz('auKb', '#b98047', '#93602f', '#6c421c') + holz('auKe', '#8fa0b4', '#5d6c80', '#343f4e') + '</defs>';
  const HINTEN = '<svg class="auKh" viewBox="0 0 240 220" aria-hidden="true">' + KDEF + '<path d="M30 92L44 26h152l14 66z" fill="url(#auKb)" stroke="#2c1608" stroke-width="3" stroke-linejoin="round"/><path d="M37 58h166M33 76h174M41 41h158" stroke="#43240f" stroke-width="1.600" opacity=".7"/>' + mas(46, 28, 148, 30, 7) +
    '<path d="M62 92l8-66h16l-4 66zM178 92l-8-66h-16l4 66z" fill="url(#auKa)" stroke="#2c1608" stroke-width="2"/><path d="M20 92h200v22H20z" fill="#1c0e06"/></svg>';
  const stroh = () => { let d = ''; for (let i = 0; i < 42; i++) { const r = k => { const v = Math.sin((i * 7 + k) * 91.7) * 9973; return v - Math.floor(v); }, x = 24 + r(1) * 192, a = -1.57 + (r(2) - 0.5) * 2.2, l = 12 + r(3) * 16; d += '<path d="M' + x.toFixed(1) + ' 112q' + (Math.cos(a) * l * 0.4).toFixed(1) + ' ' + (Math.sin(a) * l * 0.9).toFixed(1) + ' ' + (Math.cos(a) * l).toFixed(1) + ' ' + (Math.sin(a) * l).toFixed(1) + '" stroke="' + ['#f0d078', '#d9ad4c', '#b98a34'][i % 3] + '" stroke-width="2.400" fill="none" stroke-linecap="round"/>'; } return d; };
  const VORN = nr => '<path d="M18 102h204v104H18z" fill="url(#auKa)" stroke="#2c1608" stroke-width="3" stroke-linejoin="round"/>' + [0, 1, 2].map(i => '<path d="M18 ' + (102 + i * 34.6) + 'h204v34.600H18z" fill="url(#auKa)" stroke="#5a3214" stroke-width="1.500"/>' + mas(42, 102 + i * 34.6, 156, 34, 20 + i)).join('') +
    '<path d="M18 102h24v104H18zM198 102h24v104h-24z" fill="url(#auKb)" stroke="#2c1608" stroke-width="2.500"/>' + [112, 136, 172, 196].map(y => nagel(30, y) + nagel(210, y)).join('') +
    '<path d="M16 100h34v10H27v22H16zM224 100h-34v10h23v22h11zM16 208h34v-10H27v-22H16zM224 208h-34v-10h23v-22h11z" fill="url(#auKe)" stroke="#161c24" stroke-width="2" stroke-linejoin="round"/>' +
    '<g opacity=".82"><circle cx="120" cy="155" r="33" fill="none" stroke="#33190a" stroke-width="4"/><text x="120" y="' + (nr === '?' ? 173 : 172) + '" text-anchor="middle" font-family="Archivo,system-ui,sans-serif" font-weight="800" font-size="48" fill="#33190a">' + nr + '</text></g>';
  const VORNE = nr => '<svg class="auKv" viewBox="0 0 240 220" aria-hidden="true">' + KDEF + stroh() + VORN(nr) + '</svg>';
  const DECKEL = '<svg class="auKd" viewBox="0 0 240 220" aria-hidden="true">' + KDEF + '<path d="M30 74h180l16 24H14z" fill="url(#auKa)" stroke="#2c1608" stroke-width="3" stroke-linejoin="round"/><path d="M25 82h190M19 90h202" stroke="#5a3214" stroke-width="1.500"/>' + mas(34, 74, 170, 22, 31) + '<path d="M12 98h216v13H12z" fill="url(#auKb)" stroke="#2c1608" stroke-width="2.500" stroke-linejoin="round"/>' +
    '<path d="M62 74l-7 24v13h15V98l6-24zM178 74l7 24v13h-15V98l-6-24z" fill="url(#auKe)" stroke="#161c24" stroke-width="2"/>' + nagel(62.5, 104) + nagel(177.5, 104) + '</svg>';
  const HAMMER = '<svg class="auH" viewBox="0 0 120 90" aria-hidden="true"><defs>' + holz('auHa', '#9a4f26', '#6d3115', '#3c1808') + '</defs><ellipse cx="38" cy="82" rx="30" ry="6" fill="#4a210d" stroke="#1d0b04" stroke-width="2"/><ellipse cx="38" cy="78" rx="30" ry="6" fill="#a5592c" stroke="#1d0b04" stroke-width="2"/><g class="auHs"><path d="M44 46l68 14-2 9-68-14z" fill="url(#auHa)" stroke="#1d0b04" stroke-width="2"/><path d="M24 22l30 6-8 42-30-6z" fill="url(#auHa)" stroke="#1d0b04" stroke-width="2.500" stroke-linejoin="round"/><path d="M22.500 31l30 6M18 56l30 6" stroke="#f0c050" stroke-width="4"/></g></svg>';
  const TROPFEN = '<svg viewBox="0 0 26 34" aria-hidden="true"><path d="M16 2C15 10 3 15 3 23a10 9.500 0 0 0 20 0C23 15 17 11 16 2z" fill="#8fdcff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M16 2C15 10 3 15 3 23a10 9.500 0 0 0 20 0C23 15 17 11 16 2z" fill="#6cc6f8" stroke="#123e6b" stroke-width="2.200" stroke-linejoin="round"/><path d="M7.500 22q0 5 5 6.500" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>';
  // Ausschnitt einer Karte (600 × 825) als Hintergrund: Mitte x, y und Breite s als Anteil der Karte, Seitenverhältnis v (Breite durch Höhe)
  const schnitt = (src, x, y, s, v = 1) => { const h = s * 600 / 825 / v, p = (m, b) => (Math.max(0, Math.min(1, (m - b / 2) / (1 - b))) * 100).toFixed(1) + '%'; return 'background-image:url(&quot;' + src + '&quot;);background-size:' + (100 / s).toFixed(1) + '% ' + (100 / h).toFixed(1) + '%;background-position:' + p(x, s) + ' ' + p(y, h); };
  const api = { DU, AOKI, ENIG, ANGLER, WER, VERDECKT, BLUFF, auf, runde, biete, passe, naechst, schwitzt, nass, KOMBU, TISCH, HINTEN, VORNE, DECKEL, HAMMER, TROPFEN, schnitt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Auktion = api;
})(typeof self !== 'undefined' ? self : this);
