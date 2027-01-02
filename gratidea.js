/* Gratidea-Blume mit Shaymin (Jan, 02.01.2027), Event in Sinnoh (Region 4): Man trägt die Blume durch 20 bis 30 Kämpfe, der Zufall lost aus, wie viele (Jan). Je 5 besiegte eigene Pokémon verliert sie ein Blütenblatt.
   Ist danach noch eins übrig, kommt Shaymin, sonst bleiben Beeren. Oben die Regeln (cardlocke.js ruft sie auf), unten die Anzeige (app.js ruft sie auf).
   run.grat = { b: Blütenblätter, k: Kämpfe, die schon vorbei sind, n: Kämpfe insgesamt, ko: Besiegte } · run.gratHab: Shaymin war in diesem Run schon da */
(function (root) {
  'use strict';
  // 6 Blätter wie auf der Karte von Shaymin (Claude). Die gemessenen Teams aus Johto und Hoenn verlieren rund 1,2 Pokémon je Kampf, in 20 bis 30 Kämpfen also rund 30: Mit 5 je Blatt bleibt in etwa der Hälfte der Fälle eins übrig
  const AB = 4, PCT = 5, BLATT = 6, KAEMPFE = [20, 30], JE = 5; // ab Region, Anteil an den Events (zusätzlich zu den 100 der Region), Blätter, Kämpfe (Jan), so viele Besiegte kosten ein Blatt
  const T = 'https://assets.tcgdex.net/de/', karte = (id, path, name, en, hp, dmg, atk, atkEn, rarEn, stars, ex) => ({ id, name, en, img: T + path + '/low.webp', type: 'Grass', hp, dmg, atk, atkEn, retreat: 1, weak: ['Fire'], resist: [], rarEn, stage: 'Basic', evolveFrom: '', stars, ex });
  const KARTEN = [ // der Reihe nach, was man noch nicht hat
    karte('sv10-185', 'sv/sv10/185', 'Shaymin', 'Shaymin', 80, 30, 'Schmetterkick', 'Smash Kick', 'Illustration rare', 1, false),
    karte('swsh9-152', 'swsh/swsh9/152', 'Shaymin V', 'Shaymin V', 190, 60, 'Rachestoß', 'Revenge Blast', 'Ultra Rare', 0, true)
  ];
  const pct = run => run && (run.region || 1) >= AB && !run.grat && !run.gratHab ? PCT : 0;
  const los = (e, rnd) => e.n || (e.n = KAEMPFE[0] + Math.floor(rnd() * (KAEMPFE[1] - KAEMPFE[0] + 1))), rest = run => run.grat.n - run.grat.k; // steht schon fest, wenn man die Blume findet
  const nimm = (run, rnd = Math.random) => { if (!run.event || run.event.type !== 'gratidea' || run.event.leg || run.event.da) return false; run.grat = { b: BLATT, k: 0, n: los(run.event, rnd), ko: 0 }; return true; };
  const reif = run => !!run.grat && (run.grat.b <= 0 || rest(run) <= 0); // verblüht oder durch: gleich kommt das Ergebnis
  const blattN = ko => Math.max(0, BLATT - Math.floor(ko / JE));
  const fall = (run, ko) => { if (!run.grat || reif(run)) return 0; const g = run.grat, alt = g.b; g.ko += Math.max(0, ko | 0); g.b = blattN(g.ko); return alt - g.b; };
  const kampf = (run, ko) => { if (!run.grat || reif(run)) return null; const weg = fall(run, ko); run.grat.k++; return { weg, b: run.grat.b, rest: rest(run) }; }; // jeder Kampf zählt, auch gegen Arenaleiter, Rivalen und Begegnungen
  const ende = run => { const b = run.grat.b; delete run.grat; return b > 0 ? { type: 'gratidea', da: true, b } : { type: 'berries', hain: true, grat: true }; }; // hain: die Beeren hängen nicht an einem Baum
  // Eigene Pokémon, die in diesem Kampf besiegt sind. Kopien zählen nicht, und wen die Nachttrage geholt hat, auch nicht
  const ko = sm => new Set([...sm.alive(), ...sm.ko].filter(f => f.team === 'p' && !f.alive && !f.carried && !f.kopieVon)).size;

  // ---------- Zeichnung: n Blütenblätter übrig, stiel: mit Stiel und Blättern ----------
  let nr = 0;
  const WEG = [1, 4, 2, 5, 3, 0], BL = 'M0-7C-9-13-17-25-14-36-12-43-5-46 0-51 5-46 12-43 14-36 17-25 9-13 0-7Z';
  const blatt = (i, id) => '<g transform="rotate(' + i * 60 + ')"><path d="' + BL + '" fill="url(#' + id + ')" stroke="#a8365c" stroke-width="1.6" stroke-linejoin="round"/><path d="M0-12C-2-24-1-34 0-42 1-34 2-24 0-12Z" fill="#d95f86" opacity=".7"/><path d="M-9-31C-9-38-5-42-1-45" fill="none" stroke="#ffe3ea" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>';
  const stumpf = i => '<path transform="rotate(' + i * 60 + ')" d="M-4-7C-4-12-2-14 0-15 2-14 4-12 4-7Z" fill="#8a6a4a" stroke="#54402c" stroke-width="1"/>';
  function svg(n, stiel) {
    const id = 'gr' + ++nr, weg = new Set(WEG.slice(0, BLATT - n)), I = [0, 1, 2, 3, 4, 5], aus = n <= 0;
    const kopf = I.filter(i => weg.has(i)).map(stumpf).join('') + I.filter(i => !weg.has(i)).map(i => blatt(i, id)).join('') + '<circle r="9" fill="' + (aus ? '#8f7a45' : '#ffd969') + '" stroke="' + (aus ? '#5b4a26' : '#c08a2a') + '" stroke-width="1.4"/>' + I.map(i => '<circle transform="rotate(' + (i * 60 + 30) + ')" cy="-5" r="1.5" fill="#7a3a1e"/>').join('');
    const laub = (x, s) => '<path d="M0 ' + x + 'C' + 10 * s + ' ' + (x - 16) + ' ' + 30 * s + ' ' + (x - 20) + ' ' + 44 * s + ' ' + (x - 15) + ' ' + 36 * s + ' ' + (x - 2) + ' ' + 16 * s + ' ' + (x + 6) + ' 0 ' + x + 'Z" fill="' + (aus ? '#7d7a45' : '#4fa94a') + '" stroke="' + (aus ? '#4a4626' : '#1f5d2c') + '" stroke-width="2"/><path d="M4 ' + (x - 2) + 'Q' + 20 * s + ' ' + (x - 11) + ' ' + 36 * s + ' ' + (x - 13) + '" fill="none" stroke="#d8f5a8" stroke-width="1.5" opacity=".6"/>';
    return '<svg viewBox="' + (stiel ? '-62 -58 124 186' : '-54 -54 108 108') + '" aria-hidden="true"><defs><radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="52"><stop offset=".15" stop-color="#e5668c"/><stop offset=".55" stop-color="#f79ab3"/><stop offset="1" stop-color="#ffc4d2"/></radialGradient></defs>' +
      (stiel ? '<path d="M0 4C6 40-6 76 0 126" fill="none" stroke="' + (aus ? '#4a4626' : '#1f5d2c') + '" stroke-width="8" stroke-linecap="round"/><path d="M0 4C6 40-6 76 0 126" fill="none" stroke="' + (aus ? '#8d8a50' : '#63bd55') + '" stroke-width="4.500" stroke-linecap="round"/>' + laub(94, 1) + laub(106, -1) : '') + kopf + '</svg>';
  }

  // ---------- Anzeige im Spiel ----------
  let A = null; const mit = x => { A = x; }; // Helfer aus app.js
  const stand = r => { const sm = A.sim(); return sm && !reif(r) ? blattN(r.grat.ko + ko(sm)) : r.grat.b; }; // im Kampf fallen die Blätter sofort
  const bisFall = r => { const sm = A.sim(), k = r.grat.ko + (sm && !reif(r) ? ko(sm) : 0); return JE - k % JE; }; // so viele, bis das nächste Blatt fällt
  const blaetter = n => n + (n === 1 ? ' Blütenblatt' : ' Blütenblätter'), kaempfe = n => n + (n === 1 ? ' Kampf' : ' Kämpfe');
  function draw() { if (!A) return; // kleine Blume links unter dem Team, daneben die Kämpfe, die noch fehlen
    const r = A.run(), el = document.getElementById('clGrat'), an = !!r && r.phase !== 'over' && !!r.grat; if (el.hidden === an) { el.hidden = !an; A.clLayoutSoon(); } if (!an) { delete el.dataset.k; return; }
    const n = stand(r), zahl = rest(r), alt = el.dataset.k && +el.dataset.k.split('/')[0], key = n + '/' + zahl; if (el.dataset.k === key) return; el.dataset.k = key;
    el.innerHTML = svg(n) + '<b>' + zahl + '</b>'; el.setAttribute('aria-label', 'Gratidea: ' + blaetter(n) + ', noch ' + kaempfe(zahl) + '. Anzeigen');
    if (alt > n && !matchMedia('(prefers-reduced-motion: reduce)').matches) for (let i = n; i < alt; i++) { const f = document.createElement('i'); f.style.setProperty('--w', (i - n) * 0.15 + 's'); el.append(f); f.addEventListener('animationend', () => f.remove()); }
  }
  const info = r => { if (!r?.grat) return '<h3>Keine Gratidea</h3>'; const n = stand(r), zahl = rest(r); return '<h3>Gratidea</h3><div class="grGr">' + svg(n, true) + '</div><p class="grZ"><b>' + blaetter(n) + '</b>' + 'Noch ' + kaempfe(zahl) + '</p><p class="muted" style="text-align:center">' + (n ? 'Noch ' + bisFall(r) + (bisFall(r) === 1 ? ' besiegtes eigenes' : ' besiegte eigene') + ' Pokémon, dann fällt das nächste.' : 'Sie ist verblüht.') + '</p>'; };
  const zeile = q => !q ? '' : '<br>🌸 Gratidea: ' + (q.b <= 0 ? 'verblüht.' : (q.weg ? '−' + q.weg + ', noch ' : 'noch ') + blaetter(q.b) + (q.rest ? ', ' + kaempfe(q.rest) + ' übrig.' : '. Geschafft!'));
  function szene(s, r, P, e) {
    const no = (t, id = 'clNo') => '<button id="' + id + '">' + t + '</button>';
    if (!e.da) { los(e, Math.random); return A.clEvScene('gratidea', '#f58aa8', '<div class="evEiB grB">' + svg(BLATT, true) + '</div>', 'Eine Gratidea', 'Trag sie durch <b>' + e.n + ' Kämpfe</b>.', 'Je ' + JE + ' besiegte eigene Pokémon fällt eins ihrer ' + BLATT + ' Blütenblätter. Bleibt eins übrig, kommt Shaymin.', '<button class="pri" id="clGrJa">Mitnehmen</button>' + A.clEvBtns(no('Stehen lassen'))); }
    if (!e.leg) { Cardlocke.gratLeg(r, Math.random); A.save(); P = A.clPoolMap(s); }
    const o = e.leg, c = P[o.id] || r.gast[o.id];
    return A.clEvScene('gratidea', '#8fe08a', A.clEvFig(A.clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), 'Shaymin dankt dir!', 'Mysteriös, <b>Level ' + o.level + '</b>', A.esc(A.typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + A.clAniTxt('sm') : '') + '<br>' + (e.b === 1 ? 'Ein Blütenblatt war noch übrig.' : e.b + ' Blütenblätter waren noch übrig.'),
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + A.clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Ziehen lassen')), 'gratideaDa');
  }
  const api = { mit, AB, PCT, BLATT, KAEMPFE, JE, KARTEN, pct, los, rest, nimm, reif, fall, kampf, ende, ko, svg, draw, info, zeile, szene };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Gratidea = api;
})(typeof self !== 'undefined' ? self : this);
