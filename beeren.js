// Die acht Beeren, gemalt wie Bäume und Büsche der Arenen: sichtbare Pinselstriche, Sonne von links oben, kühle grünliche Schatten, kein harter Rand (Jan, 30.12.2026). Eine Zeichnung für beides: svg(k) für Symbole und Events, malen(c, k, …) fürs Kampfbild.
// Feld 100 × 100. Schritte: ['f', Pfad, Farbe oder 'g', Deckkraft, in der Schale bleiben], ['s', Pfad, Farbe, Breite, Deckkraft, in der Schale bleiben], ['w', x, y, rx, ry, Grad, Farbe, Deckkraft] = weicher Fleck in der Schale
(function (root) {
  'use strict';
  const oval = (x, y, a, b) => 'M' + (x - a) + ' ' + y + 'a' + a + ' ' + b + ' 0 1 0 ' + 2 * a + ' 0a' + a + ' ' + b + ' 0 1 0 ' + -2 * a + ' 0Z';
  const STERN = (() => { // runder, praller Stern (Lansatbeere)
    const P = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 27 : 45; return [50 + Math.cos(a) * r, 59 + Math.sin(a) * r]; }), z = (a, b, q) => (a[0] + (b[0] - a[0]) * q).toFixed(1) + ' ' + (a[1] + (b[1] - a[1]) * q).toFixed(1);
    return P.map((p, i) => { const v = P[(i + 9) % 10], n = P[(i + 1) % 10]; return (i ? 'L' : 'M') + z(p, v, 0.42) + 'Q' + z(p, p, 0) + ' ' + z(p, n, 0.42); }).join('') + 'Z';
  })();
  // F: Schale von hell nach dunkel, form: Umriss, blatt: nur ein Blatt
  const poren = (L, d, h) => L.flatMap(([x, y, r]) => [['f', oval(x, y, r, r * 0.8), d, 0.6, 1], ['f', oval(x + 0.4, y + r * 0.8, r * 0.8, r * 0.35), h, 0.55, 1]]);
  const A = {
    berry: { F: ['#a8c8ee', '#5a8cdc', '#2f58b4', '#122c66'], form: 'M50 27C61 19 89 23 89 56C89 80 71 93 50 93C29 93 11 80 11 56C11 23 39 19 50 27Z',
      muster: poren([[31, 58, 2.6], [42, 75, 2.8], [60, 68, 3], [74, 55, 2.4], [68, 82, 2.2], [27, 74, 2], [52, 54, 2.2], [79, 70, 1.8]], '#16307f', '#a9ccff') },
    sitrus: { F: ['#fff0a4', '#f2cd48', '#d3962a', '#7a5418'], form: 'M50 25C60 25 63 32 71 37C86 45 92 57 88 70C84 87 68 94 50 94C32 94 16 87 12 70C8 57 14 45 29 37C37 32 40 25 50 25Z',
      muster: [['w', 24, 74, 13, 15, 0, '#d98a10', 0.4], ['w', 76, 76, 13, 14, 0, '#b06a08', 0.4], ...poren([[36, 62, 2.2], [50, 72, 2.6], [64, 61, 2.4], [40, 82, 2.2], [61, 83, 2.2], [76, 68, 2], [25, 71, 1.9]], '#b87408', '#fffbc8')] },
    lum: { F: ['#dcf290', '#92cc4c', '#4a9436', '#164e34'], form: 'M50 32C58 20 91 22 91 54C91 78 70 92 50 93C30 92 9 78 9 54C9 22 42 20 50 32Z',
      muster: [['s', 'M50 32C52 52 52 72 50 94', '#164e34', 3.2, 0.5, 1], ['s', 'M53 34C55 54 55 72 53 92', '#dcf290', 1.6, 0.4, 1], ['s', 'M36 27C22 42 22 74 38 92M64 27C78 42 78 74 62 92', '#1f6428', 2, 0.35, 1], ['s', 'M34 29C20 44 20 74 36 91M67 28C81 44 81 74 65 91', '#dcffa8', 1.2, 0.35, 1]] },
    ganlon: { F: ['#d6bcec', '#9a6cd0', '#643c9e', '#28184e'], form: 'M50 25C56 25 80 36 84 42C88 48 88 73 84 79C80 85 57 96 50 96C43 96 20 85 16 79C12 73 12 48 16 42C20 36 44 25 50 25Z',
      muster: [['f', 'M50 50L10 40V84L50 98Z', '#ffffff', 0.08, 1], ['f', 'M50 50L90 40V84L50 98Z', '#240a58', 0.25, 1], ['s', 'M12 43L50 54L88 43M50 54V97', '#28184e', 3, 0.55, 1], ['s', 'M13 46L49 57M87 46L52 57M52.500 58V95', '#d6bcec', 1.6, 0.4, 1], ['s', 'M12 66L50 78L88 66', '#28184e', 2.2, 0.35, 1], ['s', 'M13 68.500L49 80.500M87 68.500L52 80.500', '#d6bcec', 1.2, 0.25, 1]] },
    liechi: { F: ['#ffba94', '#ea6248', '#bc2c32', '#58142a'], form: 'M50 27C64 19 90 27 88 50C86 67 62 88 50 97C38 88 14 67 12 50C10 27 36 19 50 27Z',
      muster: [['f', 'M50 53Q57 62 61 67Q57 74 50 84Q43 74 39 67Q43 62 50 53Z', '#7a0a1c', 0.55, 1], ['f', 'M50 56Q56 63 59 67Q55 74 50 81Q45 74 41 67Q44 63 50 56Z', '#ffc93a', 1, 1], ['f', 'M50 56Q44 63 41 67Q45 74 50 81Z', '#ffec8a', 0.8, 1], ['f', 'M72 42Q78 47 80 51Q76 57 71 61Q67 55 66 51Q68 46 72 42Z', '#ffb830', 0.85, 1], ['f', 'M27 48Q32 52 34 56Q32 61 28 65Q22 60 20 55Q22 51 27 48Z', '#ffd860', 0.9, 1]] },
    salac: { F: ['#c0f2d6', '#5ac8ac', '#24867c', '#0c3e48'], form: 'M50 24C57 37 84 46 88 68C91 87 70 95 50 95C30 95 9 87 12 68C16 46 43 37 50 24Z',
      muster: [['f', 'M8 66L20 74L30 63L40 73L50 62L60 73L70 63L80 74L92 66V100H8Z', '#0a5a60', 0.5, 1], ['s', 'M8 66L20 74L30 63L40 73L50 62L60 73L70 63L80 74L92 66', '#c0f2d6', 1.8, 0.5, 1], ['s', 'M50 40V52M38 47L36 55M62 47L64 55', '#0c6464', 2, 0.4, 1]] },
    lansat: { F: ['#ffd0dc', '#ee84ac', '#c2447e', '#5e1a48'], form: STERN,
      muster: [['s', 'M50 60L50 20M50 60L92 47M50 60L76 95M50 60L24 95M50 60L8 47', '#8e1454', 2.2, 0.32, 1], ['w', 50, 62, 15, 14, 0, '#fff0b0', 0.75], ['f', 'M50 53L52.600 59.500L59 60L54 64.200L55.600 70.500L50 67L44.400 70.500L46 64.200L41 60L47.400 59.500Z', '#ffe9b0', 0.8, 1], ['s', 'M50 50V44M61 58L66 56M57 73L60 77M43 73L40 77M39 58L34 56', '#ffe0ea', 1.8, 0.55, 1]] },
    leppa: { F: ['#ffd694', '#f0944a', '#c65a26', '#66281a'], form: 'M50 34C59 21 91 23 91 56C91 80 73 95 61 94.500C56 94 54 91 50 91C46 91 44 94 39 94.500C27 95 9 80 9 56C9 23 41 21 50 34Z',
      muster: [['w', 68, 70, 20, 18, 0, '#c81e1e', 0.55], ...poren([[34, 66, 2.2], [47, 76, 2.4], [62, 62, 2.4], [74, 76, 2], [28, 79, 1.8], [59, 82, 1.8]], '#8a2c08', '#ffe6b0')], blatt: 1 },
  };
  const L = 'M50 28C52 12 70 3 91 10C86 27 68 35 50 28Z', R = 'M50 28C44 15 30 10 14 16C20 30 36 36 50 28Z';
  // Verläufe im Feld 100 × 100: [x, y, Radius, Stufen]
  const schale = k => [40, 44, 54, [[0, A[k].F[0]], [0.3, A[k].F[1]], [0.68, A[k].F[2]], [1, A[k].F[3]]]], saum = [45, 46, 54, [[0.74, '#a8d860', 0], [1, '#a8d860', 0.5]]]; // Wiese spiegelt sich unten in der Schale
  // Pinselstriche rund um die Frucht: hell zur Sonne, dunkel im Schatten. Immer gleich, je Farbe und Breite ein Pfad
  const fr = v => v - Math.floor(v), h1 = (i, s) => fr(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);
  const striche = (s, n, a0, a1, r0, r1, l) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i + h1(i, s) * 0.9) / n, r = r0 + (r1 - r0) * h1(i, s + 1), d = l * (0.6 + h1(i, s + 2) * 0.7) / Math.max(r, 12), p = (w, q) => (50 + Math.cos(w) * q).toFixed(1) + ' ' + (59 + Math.sin(w) * q * 0.92).toFixed(1); return 'M' + p(a - d / 2, r) + 'Q' + p(a, r * 1.04 + 0.6) + ' ' + p(a + d / 2, r - 1); }).join('');
  const PINSEL = [[0, striche(5, 9, -0.5, 2.3, 24, 38, 17), 5.5, 0.36, 3], [1, striche(9, 8, 0.1, 1.9, 16, 34, 13), 4, 0.6, 2], [2, striche(14, 10, 2.3, 5.2, 12, 34, 14), 5, 0.55, 1], [3, striche(21, 9, 2.7, 4.7, 17, 35, 11), 3.2, 0.6, 0]];
  const LAUB = [[16, 4, 84, 38], [[0, '#b4dc4a'], [0.45, '#56a832'], [1, '#17603a']]];
  const BL = (P, adern, licht, schatten) => [['s', P, '#0e3a2c', 1.6, 0.4], ['f', P, 'laub', 1], ['s', schatten, '#14563a', 2.6, 0.5], ['s', licht, '#dcf07a', 2.2, 0.6], ['s', adern, '#e4f4a0', 1.1, 0.6]];
  const schritte = k => { const a = A[k]; return [
    ['s', a.form, '#10202c', 2, 0.35], ['f', a.form, 'schale', 1], ...PINSEL.map(([, d, b, al, f]) => ['s', d, a.F[f], b, al, 1]), ['f', a.form, 'saum', 1], ...a.muster,
    ['w', 52, 30, 27, 14, 0, a.F[3], 0.8], ['w', 31, 45, 14, 9, -38, '#fff8dc', 0.75], ['s', 'M24 50Q26 42 33 38M30 52Q32 47 37 44', '#fffbe8', 2.6, 0.6, 1],
    ['s', 'M50 29C49 20 50 13 55 6', '#3e261e', 5.5, 1], ['s', 'M48.500 27C48 20 49 14 53.500 7', '#a87850', 1.8, 0.9],
    ['f', 'M50 27C40 29 33 37 34 48C40 47 42 44 44 42C48 38 52 34 50 27Z', '#3c8a34', 1], ['f', 'M50 27C59 29 67 36 67 46C61 46 58 43 56 40C52 37 49 33 50 27Z', '#1f6838', 1], ['s', 'M46 31Q39 36 37 43', '#a4d04c', 1.8, 0.6],
    ...(a.blatt ? [] : BL(R, 'M47 26C38 22 28 19 18 17.500', 'M20 16.500Q28 13.500 36 18', 'M28 25Q37 29 46 28')),
    ...BL(L, 'M52 27C64 23 76 17 87 12M63 22L66 14M73 18L76 11M65 22L73 25', 'M58 17Q66 9 78 9', 'M62 28Q74 27 83 18')]; };

  // ---- SVG: Verläufe und Umrisse liegen einmal unsichtbar in der Seite, die Symbole verweisen darauf
  const stufen = S => S.map(([o, f, a]) => '<stop offset="' + o + '" stop-color="' + f + '"' + (a == null ? '' : ' stop-opacity="' + a + '"') + '/>').join('');
  const rund = (id, [x, y, r, S]) => '<radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="' + x + '" cy="' + y + '" r="' + r + '">' + stufen(S) + '</radialGradient>';
  const fid = f => 'beW' + f.slice(1);
  const defs = () => { const W = new Set(Object.keys(A).flatMap(k => schritte(k).filter(s => s[0] === 'w').map(s => s[6]))), [q, S] = LAUB;
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + Object.keys(A).map(k => rund('beS' + k, schale(k)) + '<clipPath id="beC' + k + '"><path d="' + A[k].form + '"/></clipPath>').join('') +
      [...W].map(f => '<radialGradient id="' + fid(f) + '">' + stufen([[0, f, 1], [1, f, 0]]) + '</radialGradient>').join('') +
      rund('beR', saum) + '<linearGradient id="beL" gradientUnits="userSpaceOnUse" x1="' + q[0] + '" y1="' + q[1] + '" x2="' + q[2] + '" y2="' + q[3] + '">' + stufen(S) + '</linearGradient></defs></svg>'; };
  const S = {}, svg = k => S[k] || (S[k] = '<g transform="scale(.24)" stroke-linecap="round" stroke-linejoin="round">' + schritte(k).map(s => {
    if (s[0] === 'w') return '<g clip-path="url(#beC' + k + ')"><ellipse cx="' + s[1] + '" cy="' + s[2] + '" rx="' + s[3] + '" ry="' + s[4] + '"' + (s[5] ? ' transform="rotate(' + s[5] + ' ' + s[1] + ' ' + s[2] + ')"' : '') + ' fill="url(#' + fid(s[6]) + ')" opacity="' + s[7] + '"/></g>';
    const f = { schale: 'url(#beS' + k + ')', saum: 'url(#beR)', laub: 'url(#beL)' }[s[2]] || s[2], st = s[0] === 's', al = st ? s[4] : s[3];
    return '<path d="' + s[1] + '" ' + (st ? 'fill="none" stroke="' + f + '" stroke-width="' + s[3] + '"' : 'fill="' + f + '"') + (al < 1 ? ' opacity="' + al + '"' : '') + (s[st ? 5 : 4] ? ' clip-path="url(#beC' + k + ')"' : '') + '/>';
  }).join('') + '</g>');

  // ---- Canvas: einmal je Beere und Größe gemalt, danach nur noch kopiert
  const rgba = (f, a) => a == null ? f : 'rgba(' + [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)).join() + ',' + a + ')';
  const verlauf = (g, St) => { for (const [o, f, a] of St) g.addColorStop(o, rgba(f, a)); return g; };
  const B = {};
  function bild(k, px) {
    const id = k + px; if (B[id]) return B[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d'), form = new Path2D(A[k].form), kreis = ([x, y, r, St]) => verlauf(c.createRadialGradient(x, y, 0, x, y, r), St);
    c.scale(px / 100, px / 100); c.lineCap = c.lineJoin = 'round';
    const F = { schale: kreis(schale(k)), saum: kreis(saum), laub: verlauf(c.createLinearGradient(...LAUB[0]), LAUB[1]) };
    for (const s of schritte(k)) {
      c.save();
      if (s[0] === 'w') { c.clip(form); c.globalAlpha = s[7]; c.translate(s[1], s[2]); c.rotate(s[5] * Math.PI / 180); c.scale(s[3], s[4]); c.fillStyle = verlauf(c.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, s[6], 1], [1, s[6], 0]]); c.fillRect(-1, -1, 2, 2); }
      else { const st = s[0] === 's', p = new Path2D(s[1]); if (s[st ? 5 : 4]) c.clip(form); c.globalAlpha = st ? s[4] : s[3]; if (st) { c.strokeStyle = F[s[2]] || s[2]; c.lineWidth = s[3]; c.stroke(p); } else { c.fillStyle = F[s[2]] || s[2]; c.fill(p); } }
      c.restore();
    }
    return B[id] = cv;
  }
  // Mitte der Frucht auf x, y; h = Höhe samt Blättern in Einheiten von c, dr = Drehung
  function malen(c, k, x, y, h, dr = 0) {
    const m = c.getTransform(), soll = h * Math.hypot(m.a, m.b), px = [24, 48, 96, 192].find(p => p >= soll) || 384;
    c.save(); c.translate(x, y); if (dr) c.rotate(dr); c.drawImage(bild(A[k] ? k : 'berry', px), -h / 2, -h * 0.58, h, h); c.restore();
  }
  if (root.document && document.body) document.body.insertAdjacentHTML('beforeend', defs());
  const api = { ARTEN: Object.keys(A), svg, malen, defs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Beeren = api;
})(typeof self !== 'undefined' ? self : this);
