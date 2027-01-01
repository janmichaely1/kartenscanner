/* Glücksrad (v456): Zeichnung, Winkel und Bewegung an einer Stelle, damit der Zeiger immer auf dem Ergebnis steht.
   Feld i liegt zwischen i·W und (i+1)·W Grad, im Uhrzeigersinn ab oben. Dreht sich die Scheibe um rot Grad, steht oben Feld feld(rot).
   Reihenfolge der Felder wie Cardlocke.WHEEL. Prüfen: node tools/gluecksrad-pruefen.js
   Rad.html({ … }) = Rad als HTML, Rad.dreh({ … }) = Lauf, Rad.greifen(el, …) = mit dem Finger anschubsen. */
(function (root) {
  'use strict';
  const SEG = ['up1', 'up2', 'energy', 'up1', 'skull', 'up5', 'energy', 'item', 'up2', 'energy', 'up3', 'x2', 'energy', 'egg'], N = SEG.length, W = 360 / N;
  const RAND = 8, JIT = W / 2 - RAND; // so weit (Grad) bleibt der Zeiger mindestens von jeder Feldgrenze weg
  const START = W / 2; // Ruhelage: Zeiger mitten auf einem Feld
  const mod = (a, n) => ((a % n) + n) % n, klemm = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- Winkel ----------
  const feld = rot => Math.floor(mod(-rot, 360) / W) % N; // Feld unter dem Zeiger
  const ziel = (seg, jit) => mod(-(seg * W + W / 2) + klemm(jit || 0, -JIT, JIT), 360); // Drehung, bei der der Zeiger auf Feld seg steht
  const streu = rnd => Math.round((rnd() < 0.5 ? -1 : 1) * JIT * Math.pow(rnd(), 0.6) * 10) / 10; // Abstand zur Feldmitte, gern nah am Rand (spannender)
  // Lauf von Winkel a0 mit Schwung v (Grad je Sekunde, Vorzeichen = Richtung) bis genau auf das Feld: bremst gleichmäßig aus, die letzten Grad kriechen
  const P = 3, VMIN = 1000, VMAX = 1900;
  function fahrt(a0, v, seg, jit) {
    const dir = v < 0 ? -1 : 1, V = klemm(Math.abs(v), VMIN, VMAX), T0 = 4.9 + 0.9 * (V - VMIN) / (VMAX - VMIN);
    const weg = mod(dir * (ziel(seg, jit) - a0), 360), D = weg + 360 * Math.max(3, Math.round((V * T0 / P - weg) / 360)), T = D * P / V;
    return { a0, dir, D, T, ende: a0 + dir * D, rot: t => t >= T ? a0 + dir * D : a0 + dir * D * (1 - Math.pow(1 - Math.max(0, t) / T, P)), tempo: t => t >= T ? 0 : V * Math.pow(1 - Math.max(0, t) / T, P - 1) };
  }

  // Feld eines gespeicherten Ergebnisses: Stammt es von einem Rad mit anderer Aufteilung, das Feld mit demselben Inhalt suchen
  const platz = (seg, res, en, ens) => { const ok = i => SEG[i] === res && (res !== 'energy' || !en || ens[NR[i]] === en); return ok(seg) ? seg : Math.max(0, SEG.findIndex((_, i) => ok(i))); };

  // ---------- Zeichnung ---------- Mitte 0/0, Rad bis Radius 100, der Zeiger ragt oben heraus
  const VB = '-100 -113 200 213', pol = (r, a) => (r * Math.sin(a * Math.PI / 180)).toFixed(2) + ' ' + (-r * Math.cos(a * Math.PI / 180)).toFixed(2);
  const FARBE = { up1: ['#0a5a38', '#17a564', '#5fe39c'], up2: ['#9a5a00', '#f3a712', '#ffdc6e'], up3: ['#064a8a', '#0f97e0', '#7fdcff'], up5: ['#3a0a8a', '#8b3df5', '#e2c2ff'], skull: ['#08040d', '#23122f', '#7d4a9c'], item: ['#7a0f56', '#e0379a', '#ff9ad6'], egg: ['#0a5550', '#1fb5a6', '#a6fff0'], x2: ['#7a1400', '#ff5a1f', '#ffe08a'] };
  // Energie-Felder: Farbe und Symbol der Typen, die es an diesem Rad gibt (ens, Reihenfolge wie auf dem Rad). Werte: dunkel, mittel, hell
  const EN = { Fire: ['#5c1408', '#e8502a', '#ffb08a'], Water: ['#0a2c5e', '#2f8fe6', '#a8e0ff'], Grass: ['#123f16', '#3daa3d', '#b8f08a'], Lightning: ['#7a5a00', '#e0b000', '#fff3a0'], Psychic: ['#3a1260', '#9b4fcf', '#e0a8ff'], Fighting: ['#4a2008', '#c46a2c', '#ffc48a'], Darkness: ['#0c0f16', '#33404c', '#9aa8c0'], Metal: ['#3a444f', '#8f99a4', '#eef4fa'], Dragon: ['#40300a', '#b89a26', '#ffe99a'], Colorless: ['#6a6458', '#b9b2a2', '#ffffff'], Fairy: ['#5e1c44', '#e06aae', '#ffd0ec'] };
  const NR = SEG.map((k, i) => k === 'energy' ? SEG.slice(0, i).filter(x => x === k).length : -1); // das wievielte Energie-Feld
  const farbe = (k, en) => k === 'energy' ? EN[en] || EN.Colorless : FARBE[k], licht = (k, en) => k === 'energy' ? (EN[en] || EN.Colorless)[en === 'Darkness' ? 2 : 1] : LICHT[k];
  const LICHT = { up1: '#3ddc84', up2: '#ffc93c', up3: '#4ad4ff', up5: '#c08bff', skull: '#ff2f4a', item: '#ff7ad0', egg: '#5fe8d2', x2: '#ff9a3c' }; // Farbe der Szene beim Ergebnis
  const keil = (a, b, r0, r1) => 'M' + pol(r0, a) + 'L' + pol(r1, a) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + pol(r1, b) + 'L' + pol(r0, b) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + pol(r0, a) + 'Z';
  const SCHAEDEL = '<path d="M0-13C-8.600-13-13.500-7.200-13.500-.4C-13.500 3.800-11.600 6.600-8.600 8.200V11.200Q-8.600 13.500-6.300 13.500H6.300Q8.600 13.500 8.600 11.200V8.200C11.600 6.600 13.500 3.800 13.500-.4C13.500-7.200 8.600-13 0-13Z" fill="#f6efff" stroke="#120718" stroke-width="1.800"/><path d="M-9.200.6A3.900 4.200 0 1 1-1.700 1.600Q-3 4.600-6 4.400Q-8.700 3.900-9.200.6ZM9.200.6A3.900 4.200 0 1 0 1.700 1.600Q3 4.600 6 4.400Q8.700 3.900 9.200.6ZM0 3.800L-1.900 7.300H1.900Z" fill="#1d0b27"/><path d="M-3.900 9.600V13M0 9.600V13M3.900 9.600V13" stroke="#1d0b27" stroke-width="1.500"/>';
  const PAKET = '<path d="M0-7.500C-3.500-14.500-10.500-13.500-10-9.500C-9.700-7.200-5-7 0-7.500C5-7 9.700-7.200 10-9.500C10.500-13.500 3.500-14.500 0-7.500Z" fill="none" stroke="#fff3cf" stroke-width="2.800"/><path d="M-13.500-7.500H13.500V-1H-13.500ZM-11.800-1H11.800V12.500H-11.800Z" fill="#fff" stroke="#5a0a3e" stroke-width="1.600" stroke-linejoin="round"/><path d="M-2.800-7.500H2.800V12.500H-2.800Z" fill="#ffc93c" stroke="#5a0a3e" stroke-width="1.200"/>';
  const winkel = n => Array.from({ length: n }, (_, i) => '<path d="M-7 2.500L0-3L7 2.500" transform="translate(0 ' + (i * 5.4 - (n - 1) * 2.7) + ')"/>').join(''); // 1 bis 3 Winkel: Rang des Feldes (in Kanto so viele Level)
  const zahl = (t, n) => '<text y="-4" text-anchor="middle">' + t + '</text><g class="whW">' + '<g transform="translate(0 ' + (5.5 + n * 1.6) + ')">' + winkel(n) + '</g></g>';
  const STERN = '<path d="M0 .5L2.700 6.300L9 7.100L4.400 11.500L5.600 17.800L0 14.700L-5.600 17.800L-4.400 11.500L-9 7.100L-2.700 6.300Z" fill="#ffe27a" stroke="#2a0660" stroke-width="1.500" stroke-linejoin="round"/>'; // Hauptgewinn
  const NOCHMAL = '<path d="M6.800 6A7.200 7.200 0 1 0 7.200 11.500M7.600 1.500V6.800H2.300"/>'; // Kreispfeil: noch einmal drehen
  const INHALT = { up1: (en, p) => zahl('+' + (1 + p), 1), up2: (en, p) => zahl('+' + (2 + p), 2), up3: (en, p) => zahl('+' + (3 + p), 3), up5: (en, p) => '<text y="-4" text-anchor="middle">+' + (5 + p) + '</text>' + STERN, x2: () => '<text y="-4" text-anchor="middle">×2</text><g class="whW">' + NOCHMAL + '</g>', skull: () => '<g transform="translate(0 -3) scale(1.150)">' + SCHAEDEL + '</g>', item: () => '<g transform="translate(0 -2) scale(1.050)">' + PAKET + '</g>', egg: () => '<g transform="translate(0 -2) scale(.46) translate(-60 -48.5)">' + (root.ClArt ? root.ClArt.eiIn() : '') + '</g>', energy: en => '<g transform="translate(-14.5 -17) scale(1.21)">' + (root.ClArt ? root.ClArt.energyIn(en) : '') + '</g>' };
  // Größe des Inhalts nach der Feldbreite (Jan, 29.12.2026): Zahlen und Symbole bleiben auch bei mehr Feldern innerhalb der Grenzen. BREIT = Breite samt Rand bei Größe 1, gemessen im Browser
  const BREIT = { skull: 31, item: 28.4, energy: 25.6, egg: 24.8 }, LUFT = 2; // LUFT: so viel bleibt auf jeder Seite mindestens frei
  const sitz = (k, w = W) => { const z = !BREIT[k], r = z ? 61 : 56, b = BREIT[k] || 35.2; return { r, b, s: Math.min(0.87, (2 * (r + 2) * Math.tan(w * Math.PI / 360) - 2 * LUFT) / b) }; }; // Zahlen stehen weiter außen, dort ist das Feld breiter
  const DEFS = ens => '<defs>' + [...Object.entries(FARBE), ...ens.map((t, i) => ['energy' + i, farbe('energy', t)])].map(([k, c]) => '<radialGradient id="wh-' + k + '" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="86"><stop offset=".24" stop-color="' + c[0] + '"/><stop offset=".72" stop-color="' + c[1] + '"/><stop offset=".93" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[0] + '"/></radialGradient>').join('') +
    '<linearGradient id="wh-gold" gradientUnits="userSpaceOnUse" x1="-70" y1="-80" x2="60" y2="90"><stop offset="0" stop-color="#fff2b8"/><stop offset=".3" stop-color="#f1b935"/><stop offset=".55" stop-color="#a8660f"/><stop offset=".8" stop-color="#f3c44e"/><stop offset="1" stop-color="#7c4508"/></linearGradient>' +
    '<radialGradient id="wh-stift" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#ffd257"/><stop offset="1" stop-color="#7c4508"/></radialGradient>' +
    '<linearGradient id="wh-rot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff8a9a"/><stop offset=".45" stop-color="#e8143c"/><stop offset="1" stop-color="#7a0418"/></linearGradient></defs>';
  const svg = (cls, inh, attr) => '<svg class="' + cls + '" viewBox="' + VB + '" aria-hidden="true"' + (attr || '') + '>' + inh + '</svg>';
  const LAMPEN = 20, rand = () => '<circle r="99" fill="#3a1c04"/><circle r="97.600" fill="url(#wh-gold)"/><circle r="88.500" fill="#2b1203"/><circle r="92.900" fill="none" stroke="#5a0d2c" stroke-width="6.400"/>' +
    Array.from({ length: LAMPEN }, (_, i) => { const [x, y] = pol(92.9, (i + 0.5) * 360 / LAMPEN).split(' '); return '<circle class="whL" cx="' + x + '" cy="' + y + '" r="2.700"/>'; }).join('');
  const scheibe = (sieg, ens, plus = 0) => SEG.map((k, i) => { const a = i * W, en = ens[NR[i]]; return '<path d="' + keil(a, a + W, 14, 87) + '" fill="url(#wh-' + k + (NR[i] < 0 ? '' : NR[i]) + ')"/><path d="' + keil(a + 2.6, a + W - 2.6, 32, 83.5) + '" fill="none" stroke="' + farbe(k, en)[2] + '" stroke-opacity=".5" stroke-width="1"/>' +
    '<g class="whT" transform="rotate(' + (a + W / 2) + ') translate(0 ' + -sitz(k).r + ') scale(' + sitz(k).s.toFixed(3) + ')">' + INHALT[k](en, plus) + '</g>'; }).join('') +
    (sieg == null ? '' : '<path class="whDk" d="' + keil((sieg + 1) * W, (sieg + 0.5) * W + 180, 14, 87) + keil((sieg + 0.5) * W + 180, sieg * W + 360, 14, 87) + '"/>') +
    SEG.map((_, i) => '<path d="M' + pol(14, i * W) + 'L' + pol(87, i * W) + '" stroke="#5e3206" stroke-width="3.400"/><path d="M' + pol(14, i * W) + 'L' + pol(87, i * W) + '" stroke="#ffd257" stroke-width="1.700"/>').join('') +
    (sieg == null ? '' : '<path class="whWin" d="' + keil(sieg * W, (sieg + 1) * W, 28, 86) + '"/>') +
    SEG.map((_, i) => { const [x, y] = pol(81.5, i * W).split(' '); return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="url(#wh-stift)" stroke="#4a2604" stroke-width=".8"/>'; }).join('');
  const zeiger = '<path d="M0-76L-7.400-97.500A8.200 8.200 0 1 1 7.400-97.500Z" fill="url(#wh-rot)" stroke="#fff3cf" stroke-width="1.700" stroke-linejoin="round"/><circle cy="-101" r="3.400" fill="url(#wh-stift)" stroke="#4a2604" stroke-width=".8"/>';
  const glanz = '<path d="M' + pol(86, -62) + 'A86 86 0 0 1 ' + pol(86, 38) + 'Q0-52 ' + pol(86, -62) + 'Z" fill="#fff" opacity=".1"/>';
  const wisch = ens => 'conic-gradient(' + SEG.map((k, i) => farbe(k, ens[NR[i]])[1] + ' ' + ((i + 0.5) * W) + 'deg').join(',') + ',' + FARBE[SEG[0]][1] + ' ' + (360 + W / 2) + 'deg)'; // verwischte Farben bei hohem Tempo
  // o: { ens (die 4 Energietypen an diesem Rad), plus (so viele Level geben die Level-Felder mehr als in Kanto, Cardlocke.wheelPlus), rot, sieg (Feld, das leuchtet), cls, nabe (HTML in der Mitte), vorn (HTML vor dem Rad) }
  const html = o => '<div class="whl' + (o.cls ? ' ' + o.cls : '') + '">' + svg('whR', DEFS(o.ens) + rand()) + svg('whD', scheibe(o.sieg, o.ens, o.plus), ' style="transform:rotate(' + (o.rot ?? START) + 'deg)"') + '<i class="whB" style="background:' + wisch(o.ens) + '"></i>' + svg('whO', glanz) + '<div class="whH">' + (o.nabe || '') + '</div>' + svg('whK', zeiger) + (o.vorn || '') + '</div>';
  const MINI = ['Fire', 'Water', 'Lightning', 'Grass'], mini = plus => '<svg class="whMini" viewBox="' + VB + '" aria-hidden="true">' + DEFS(MINI) + rand() + '<g transform="rotate(' + START + ')">' + scheibe(null, MINI, plus) + '</g><circle r="22" fill="url(#wh-gold)"/><circle r="17" fill="#e8143c"/><path d="M-17 0A17 17 0 0 0 17 0Z" fill="#fff"/><path d="M-17 0H17" stroke="#1b0a10" stroke-width="4"/><circle r="5.500" fill="#fff" stroke="#1b0a10" stroke-width="3"/>' + zeiger + '</svg>';

  // ---------- Zeiger als Klappe ---------- jeder Stift drückt sie zur Seite, dann federt sie zurück
  const AB = 7, AN = 1.5, AUS = 24; // Stift löst sich nach AB Grad, berührt ab AN Grad vorher, größter Ausschlag. AB < RAND: Steht das Rad, hängt der Zeiger gerade
  const klappe = () => ({ k: 0, v: 0, letzt: null });
  const druck = (rot, dir) => { let x = mod(dir * rot, W); if (x > W - AN) x -= W; return x < AB ? AUS * (x + AN) / (AB + AN) : 0; };
  function klapp(z, rot, dt) { // gibt zurück, ob ein Stift vorbeikam
    const alt = z.letzt ?? rot, d = rot - alt, dir = d < 0 ? -1 : 1; z.letzt = rot; if (d) z.dir = dir;
    const vorbei = d !== 0 && Math.floor(dir * rot / W) !== Math.floor(dir * alt / W), p = druck(rot, z.dir || 1);
    if (Math.abs(d) > AB && vorbei) { z.k = z.dir * AUS * (0.7 + 0.3 * Math.abs(Math.sin(rot))); z.v = 0; }
    else if (p) { z.k = z.dir * p; z.v = 0; }
    else for (let i = 0, n = 4, h = Math.min(dt, 0.05) / n; i < n; i++) { z.v += (-2600 * z.k - 34 * z.v) * h; z.k += z.v * h; }
    return vorbei;
  }

  // ---------- Bewegung ----------
  let lauf = null, ruhe = START, z = klappe();
  const setz = (el, rot, tempo) => {
    el.querySelector('.whD').style.transform = 'rotate(' + rot + 'deg)'; el.querySelector('.whK').style.transform = 'rotate(' + (-z.k).toFixed(2) + 'deg)';
    const b = el.querySelector('.whB'), o = klemm((tempo - 420) / 900, 0, 1) * 0.78; b.style.opacity = o.toFixed(2); if (o) b.style.transform = 'rotate(' + rot + 'deg)';
  };
  // key: gehört zu diesem Event. such: liefert das Rad auf dem Bildschirm (kann neu gezeichnet worden sein). v: Schwung aus dem Wisch, sonst holt das Rad erst aus
  function dreh({ key, seg, jit, v, such, tick, fertig }) {
    const hol = v ? 0 : 0.42, zurueck = v ? 0 : 16, F = fahrt(ruhe - zurueck, v || 1500, seg, jit), t0 = performance.now(), L = lauf = { key, an: true, F, ende: t0 + (hol + F.T) * 1000 }; let vor = t0, tk = 0; z = klappe();
    const bild = now => {
      if (lauf !== L) return; const t = Math.max(0, now - t0) / 1000 - hol, x = Math.min(1, t / (hol || 1) + 1), rot = t < 0 ? ruhe - zurueck * Math.sin(x * Math.PI / 2) : F.rot(t), el = such();
      if (klapp(z, rot, (now - vor) / 1000) && t > 0 && now - tk > 60) { tk = now; tick?.(); } vor = now;
      if (el) setz(el, rot, t < 0 ? 0 : F.tempo(t));
      if (t < F.T) return requestAnimationFrame(bild);
      L.an = false; ruhe = START; fertig?.();
    };
    requestAnimationFrame(bild); return hol + F.T;
  }
  // Rad mit dem Finger drehen: folgt dem Finger, ein kräftiger Wisch (oder Antippen) startet den Lauf
  function greifen(el, los) {
    if (el.dataset.griff) return; el.dataset.griff = '1'; let g = null; const D = el.querySelector('.whD'); setz(el, ruhe, 0);
    const win = e => { const b = el.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height * 113 / 213)) * 180 / Math.PI; };
    D.addEventListener('pointerdown', e => { if (lauf?.an || g || e.button) return; g = { id: e.pointerId, a: win(e), weg: 0, x: e.clientX, y: e.clientY, sp: [[e.timeStamp, 0]] }; z = klappe(); try { D.setPointerCapture(e.pointerId); } catch (x) { } });
    D.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return; const a = win(e), d = mod(a - g.a + 180, 360) - 180; g.a = a; g.weg += d; g.sp.push([e.timeStamp, g.weg]); while (g.sp.length > 2 && e.timeStamp - g.sp[0][0] > 90) g.sp.shift();
      klapp(z, ruhe + g.weg, 0.016); setz(el, ruhe + g.weg, 0);
    });
    const auf = e => {
      if (!g || e.pointerId !== g.id) return; const G = g, [t0, w0] = G.sp[0], v = (G.weg - w0) / Math.max(16, e.timeStamp - t0) * 1000, tipp = Math.hypot(e.clientX - G.x, e.clientY - G.y) < 8 && Math.abs(G.weg) < 6; g = null; ruhe += G.weg;
      if (e.type === 'pointerup' && (tipp || Math.abs(v) > 160)) return los(tipp ? 0 : v * 1.6);
      const f = mod(-ruhe, W); ruhe += f < RAND ? f - RAND : f > W - RAND ? f - (W - RAND) : 0; z = klappe(); setz(el, ruhe, 0); // liegen gelassen: Zeiger nicht auf einer Grenze
    };
    D.addEventListener('pointerup', auf); D.addEventListener('pointercancel', auf);
  }
  const api = { SEG, W, RAND, JIT, START, AB, licht, SCHAEDEL, feld, ziel, platz, sitz, streu, fahrt, druck, html, mini, dreh, greifen, laeuft: key => !!lauf && lauf.key === key && lauf.an, frisch: key => !!lauf && lauf.key === key, los: rot => { ruhe = rot ?? START; }, steht: () => ruhe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rad = api;
})(typeof self !== 'undefined' ? self : this);
