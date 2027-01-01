// Event mit Edelsteinen (Jan, 31.12.2026): Granforgita zerschlägt einen Entwicklungsstein, Zobiris will genau drei bestimmte. Beides gibt Energie vom Typ des Steins.
// Oben die Regeln (ohne DOM, in Node testbar), unten Amboss, Hammer und Splitter. Prüfen: node tools/schmiede-pruefen.js
// e = run.event: wer = 'gran' | 'zob'
//   gran: mit = mitgebrachter Stein bei leerem Beutel, t = Stein auf dem Amboss, z = Mitte der Trefferzone je Schlag (0..1), q = Schläge bisher (1 gut, 2 perfekt, 0 daneben), n = Energien, ende
//   zob: w = 3 gewünschte Steine, ab = schon gefressen
(function (root) {
  'use strict';
  const SCHLAEGE = 3, WUENSCHE = 3;
  const GUT = [0.30, 0.25, 0.21], PERFEKT = [0.10, 0.085, 0.07], ZEIT = [1250, 1050, 900]; // Breite der Zonen (Anteil am Balken) und ms für einmal quer, je Schlag
  function amboss(e, t, rnd) { e.t = t; e.q = []; e.z = Array.from({ length: SCHLAEGE }, () => 0.24 + rnd() * 0.52); }
  const lage = (ms, n) => { const x = ms / ZEIT[Math.min(n, SCHLAEGE - 1)] % 2; return x > 1 ? 2 - x : x; }; // Zeiger läuft hin und her
  const wert = (e, x) => { const n = e.q.length, d = Math.abs(x - e.z[n]); return d <= PERFEKT[n] / 2 ? 2 : d <= GUT[n] / 2 ? 1 : 0; };
  // Ein Schlag mit Ergebnis q. Daneben: der Stein ist weg. Dreimal getroffen: 1 Energie, dreimal perfekt: 2
  function schlag(e, q) {
    if (!e.t || e.ende || ![0, 1, 2].includes(q)) return false;
    e.q.push(q); if (!q) { e.ende = 'kaputt'; e.n = 0; } else if (e.q.length >= SCHLAEGE) { e.ende = 'offen'; e.n = e.q.every(v => v === 2) ? 2 : 1; }
    return true;
  }
  // Wünsche: was beim letzten Mal gefehlt hat, will Zobiris immer noch, der Rest ist Zufall. Drei verschiedene
  function wuensche(typen, alt, rnd) {
    const w = (alt || []).filter(t => typen.includes(t)).slice(0, WUENSCHE), da = typen.filter(t => !w.includes(t));
    while (w.length < WUENSCHE && da.length) w.push(da.splice(Math.floor(rnd() * da.length), 1)[0]); return w;
  }

  // ---------- Amboss und Hammer ----------
  const AMBOSS = '<svg class="smA" viewBox="0 0 400 400" aria-hidden="true"><defs>' +
    '<linearGradient id="smT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aeb4c4"/><stop offset=".22" stop-color="#6d7386"/><stop offset="1" stop-color="#2e3140"/></linearGradient>' +
    '<linearGradient id="smB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4d5264"/><stop offset=".45" stop-color="#383c4c"/><stop offset="1" stop-color="#191b25"/></linearGradient>' +
    '<linearGradient id="smH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4d2e"/><stop offset=".5" stop-color="#573320"/><stop offset="1" stop-color="#2b170f"/></linearGradient></defs>' +
    '<ellipse cx="200" cy="392" rx="150" ry="9" fill="#000" opacity=".5"/>' +
    '<path d="M112 364h176l10 32H102z" fill="url(#smH)" stroke="#170c08" stroke-width="3"/><path d="M140 366l-6 28M184 366l-2 28M232 366l3 28M266 366l6 28" stroke="#21110a" stroke-width="2.500"/>' +
    '<path d="M150 322c10 14 6 26-24 34v12h148v-12c-30-8-34-20-24-34z" fill="url(#smB)" stroke="#0e0f16" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M62 290h248c16 0 34 3 46 8-16 14-52 24-98 26H146c-20 0-34-8-44-20H62z" fill="url(#smT)" stroke="#0e0f16" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M64 292h246c14 0 28 2 38 5H64z" fill="#dfe4ef"/><path d="M152 326h96" stroke="#9aa1b5" stroke-width="2" opacity=".5"/></svg>';
  const HAMMER = '<svg class="smH" viewBox="0 0 400 400" aria-hidden="true"><defs>' +
    '<linearGradient id="smK" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6f6799"/><stop offset=".2" stop-color="#b9b0dc"/><stop offset=".45" stop-color="#7f76ab"/><stop offset="1" stop-color="#352f55"/></linearGradient>' +
    '<linearGradient id="smS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8cdee"/><stop offset=".4" stop-color="#8b7fb4"/><stop offset="1" stop-color="#443b68"/></linearGradient></defs>' +
    '<path d="M246 126h158v22H246z" fill="url(#smS)" stroke="#1d1832" stroke-width="3"/><path d="M286 126v22M300 126v22M314 126v22M328 126v22" stroke="#2f2850" stroke-width="3"/>' +
    '<path d="M152 74q48-14 96 0l-6 124h-84z" fill="url(#smK)" stroke="#1d1832" stroke-width="3.500" stroke-linejoin="round"/>' +
    '<path d="M144 62q56-16 112 0v30q-56 13-112 0z" fill="url(#smK)" stroke="#1d1832" stroke-width="3.500" stroke-linejoin="round"/>' +
    '<path d="M140 168q60 13 120 0v34q-60 13-120 0z" fill="url(#smK)" stroke="#1d1832" stroke-width="3.500" stroke-linejoin="round"/>' +
    '<path d="M158 70l7 20M154 176l5 24" stroke="#f1ecff" stroke-width="4" stroke-linecap="round" opacity=".75"/><circle cx="200" cy="130" r="17" fill="#ef9ac0" stroke="#1d1832" stroke-width="3.500"/><path d="M190 124q6-8 14-7" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/></svg>';
  // Risse im Stein, je Schlag kommt eine Gruppe dazu (Maße wie der Stein in clart.js: 24 × 24)
  const RISS = ['M12 2l-1 4.500 2.200 3-1.700 3.500', 'M11.500 13l-4 1.500-1.500 3.500-3-1M11.500 13l4.500 1 2 3.500', 'M13.200 9.500l4-1.500 3 .500M11.500 13l.500 4.500-2 4.500M7.500 14.500L5 11l-2.500-1'];
  const risse = (n, licht) => '<svg class="smR" viewBox="0 0 24 24" aria-hidden="true">' + RISS.slice(0, n).map(d => '<path d="' + d + '" fill="none" stroke="' + licht + '" stroke-width="1.500" stroke-linejoin="round" opacity=".55"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width=".55" stroke-linejoin="round"/>').join('') + '</svg>';

  // ---------- Funken und Splitter ----------
  // x, y: Mitte (0..1), art: 'funken' | 'bruch' (Stein zerspringt) | 'licht' (Stein geht auf), farben: [Stein, Licht]
  const laeufe = new WeakMap();
  function splitter(cv, x, y, art, farben, stark) {
    const S = cv.width, H = cv.height, g = cv.getContext('2d'), u = S / 400, z = Math.random, P = laeufe.get(cv) || [], neu = !P.length; laeufe.set(cv, P);
    const n = art === 'funken' ? 26 + stark * 16 : 46;
    for (let i = 0; i < n; i++) { const a = z() * 6.283, v = (90 + z() * 330) * u; P.push({ x: x * S, y: y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 130 * u, l: 0.35 + z() * 0.5, t: 0, f: art === 'bruch' ? farben[0] : ['#fff6d8', '#ffc65a', '#ff8a3a', farben[1]][i % 4], w: (1.2 + z() * 2) * u }); }
    if (art !== 'funken') for (let i = 0; i < 24; i++) { const a = z() * 6.283, v = (60 + z() * 230) * u, E = Array.from({ length: 5 }, (_, k) => [(k + z() * 0.7) / 5 * 6.283, (0.6 + z() * 0.5) * (4 + z() * 9) * u]); P.push({ E, x: (x + (z() - 0.5) * 0.12) * S, y: (y + (z() - 0.5) * 0.1) * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150 * u, l: 0.8 + z() * 0.5, t: 0, a: z() * 6, va: (z() - 0.5) * 14, f: farben[i % 3 ? 0 : 1] }); }
    P.push({ ring: 1, x: x * S, y: y * H, t: 0, l: 0.32, r: (art === 'funken' ? 70 + stark * 30 : 190) * u, f: art === 'bruch' ? farben[0] : stark > 1 || art === 'licht' ? '#fff3c0' : '#ffb45a' });
    if (!neu) return; let vor = performance.now();
    const bild = now => {
      if (!cv.isConnected) { P.length = 0; return; } const dt = Math.min(0.04, Math.max(0, now - vor) / 1000); vor = now; g.clearRect(0, 0, S, H);
      for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t >= p.l) { P.splice(i, 1); continue; } const k = 1 - p.t / p.l;
        if (p.ring) { const r = p.r * (1 - k * k) + 6 * u; g.globalAlpha = k; g.lineWidth = 9 * u * k; g.strokeStyle = p.f; g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.72, 0, 0, 7); g.stroke(); continue; }
        p.vy += 760 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, k * 2.2);
        if (p.E) { p.a += p.va * dt; g.fillStyle = p.f; g.strokeStyle = '#14101c'; g.lineWidth = 1.2 * u; g.beginPath(); p.E.forEach(([a, r], j) => { const X = p.x + Math.cos(a + p.a) * r, Y = p.y + Math.sin(a + p.a) * r; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); g.stroke(); }
        else { g.strokeStyle = p.f; g.lineWidth = p.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); } }
      g.globalAlpha = 1; if (P.length) requestAnimationFrame(bild); else g.clearRect(0, 0, S, H);
    };
    requestAnimationFrame(bild);
  }
  const api = { SCHLAEGE, WUENSCHE, GUT, PERFEKT, ZEIT, amboss, lage, wert, schlag, wuensche, AMBOSS, HAMMER, risse, splitter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Schmiede = api;
})(typeof self !== 'undefined' ? self : this);
