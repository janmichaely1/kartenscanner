// Globaler Tausch (Event für Sinnoh, Jan, 02.01.2027): Man bietet ein Pokémon an und bekommt dafür eins aus dem Team eines anderen Spielers, zu 50 % aus einem laufenden Run, sonst aus der Ruhmeshalle. Dort wird nur gelesen, er verliert nichts.
// Laufender Run: Der andere bekommt beim nächsten Spielen eine Anfrage (run.event mit anf) und entscheidet unabhängig davon, ob er denselben Tausch auch macht. Lehnt er ab, behält er seins, und der erste behält trotzdem, was er bekommen hat
// Oben die Regeln (ohne DOM, in Node testbar), unten der Globus. Anbindung an den Run: gts… in cardlocke.js, Szenen: clGts… in app.js. Prüfen: node tools/gts-pruefen.js
// e = run.event: an = { eigene Karten-ID: { m: Pokémon, c: Kartenwerte, von: Name, st: Stufe seines Runs, an: ID seines laufenden Runs } }, steht nach dem Laden fest · orte = Namen auf dem Globus · wen = gerade angeboten · aus = 'netz' | 'leer' · da = { id, von, weg } · anf = { id, von }: Anfrage eines anderen Spielers, dann gibt es nur dieses eine Angebot
(function (root) {
  'use strict';
  const AB = 4, PCT = 3, N = 40, LAUF = 0.5; // ab Region 4 (Sinnoh), Anteil in %, so viele Pokémon werden höchstens geladen, Chance auf einen laufenden Run je Angebot (Jan)
  const key = n => String(n || '').trim().toLowerCase();
  const mix = (L, rnd) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  // Auswahl aus den Runs der Ruhmeshalle: nur beendete (lauf: nur laufende), nur andere Spieler. Reihum je Spieler eins, damit niemand überwiegt, der viele Runs hat. ok(k): Pokémon kommt infrage
  function wahl(runs, ich, ok, rnd, n = N, lauf = false) {
    const weg = new Set(ich.map(key)), M = new Map();
    for (const e of runs) { const q = key(e.name); if (!e.ende !== lauf || !q || weg.has(q)) continue; const L = M.get(q) || M.set(q, new Map()).get(q); for (const k of e.team || []) if (k.id && ok(k) && !L.has(k.id)) L.set(k.id, { k, e }); }
    const S = mix([...M.values()].filter(L => L.size), rnd).map(L => mix([...L.values()], rnd)), out = [];
    for (let i = 0; out.length < n && S.some(L => L[i]); i++) for (const L of S) if (L[i] && out.length < n) out.push(L[i]);
    return out;
  }
  // Passendes Angebot: gleiche Seltenheit, sonst die nächstliegende, aber nie mehr als eine Stufe seltener. Gleich weit weg: die häufigere. Erst der Spieler, dann sein Pokémon. schon: schon vergebene Karten, nur wenn nichts anderes da ist
  function passend(pool, t, schon, rnd) {
    for (const d of [0, -1, 1, -2, -3, -4, -5]) {
      const A = pool.filter(x => x.t === t + d), B = A.filter(x => !schon.has(x.c.id)), L = B.length ? B : A; if (!L.length) continue;
      const S = [...new Set(L.map(x => key(x.e.name)))], s = S[Math.floor(rnd() * S.length)], K = L.filter(x => key(x.e.name) === s); return K[Math.floor(rnd() * K.length)];
    }
    return null;
  }

  // ---------- Globus ----------
  // Umrisse der Kontinente, grob: [Länge, Breite]
  const LAND = [
    [-168,66,-156,71,-125,70,-95,72,-82,68,-95,60,-82,55,-78,62,-64,59,-55,52,-66,45,-75,39,-81,31,-80,25,-84,30,-97,27,-97,20,-90,21,-88,16,-83,9,-78,8,-85,12,-95,15,-106,21,-117,32,-124,41,-124,49,-135,58,-150,60,-165,55],
    [-55,82,-20,82,-20,70,-42,60,-54,68,-70,77], [-78,8,-62,10,-50,1,-35,-6,-39,-17,-48,-27,-58,-38,-66,-46,-69,-54,-75,-50,-72,-30,-70,-18,-81,-5],
    [-17,21,-6,35,10,37,20,31,32,31,43,12,51,11,40,-4,40,-16,33,-27,20,-35,12,-17,9,4,-8,5,-17,14], [-9,37,-9,43,-1,44,-4,48,8,54,10,58,5,60,14,68,28,71,42,67,60,69,60,45,48,42,40,41,28,41,22,37,14,45,18,40,8,44,0,39], [-6,50,2,51,-2,57,-5,59,-4,54],
    [60,69,75,73,105,77,140,73,180,69,178,62,162,58,156,51,155,60,140,54,135,44,128,35,122,39,121,30,108,21,107,10,100,13,103,1,98,9,94,18,88,22,80,15,77,8,72,20,58,25,55,17,43,13,35,29,36,37,48,42,60,45],
    [130,31,140,34,143,42,146,44,140,43,136,37], [95,6,106,-6,103,-5], [109,1,117,7,118,-3,111,-4], [131,0,151,-10,140,-9], [114,-22,130,-12,136,-12,142,-11,153,-27,149,-38,138,-34,124,-33,115,-34], [44,-16,50,-15,47,-25,44,-23], [172,-35,178,-38,167,-46]
  ];
  const innen = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > y !== P[j + 1] > y && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) r = !r; return r; };
  const land = (x, y) => LAND.some(P => innen(P, x, y)), G = Math.PI / 180;
  const kugel = (lon, lat) => [Math.cos(lat * G) * Math.sin(lon * G), Math.sin(lat * G), Math.cos(lat * G) * Math.cos(lon * G)];
  // Jeder Name liegt immer am selben Ort an Land (nur Zierde, kein echter Standort). Die Orte halten Abstand, damit man die Namen lesen kann
  const ORTE = [[-100, 42], [135, -25], [24, -4], [-58, -12], [104, 34], [-75, 47], [22, 27], [-118, 55], [90, 62], [30, 56], [78, 22], [-65, -33]];
  function orte(namen) { const frei = ORTE.map((o, i) => i); return namen.slice(0, ORTE.length).map(n => { let h = 7; for (const c of key(n)) h = (h * 31 + c.codePointAt(0)) % 9973; const [i] = frei.splice(h % frei.length, 1); return { n, p: kugel(...ORTE[i]) }; }); }
  const HEIM = kugel(10, 50);
  let PUNKTE = null;
  function punkte() { // gleichmäßig verteilte Punkte, nur an Land
    if (PUNKTE) return PUNKTE; PUNKTE = []; const n = 5200;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, lon = (i * 137.50776) % 360 - 180, lat = Math.asin(y) / G; if (land(lon, lat)) PUNKTE.push(kugel(lon, lat)); }
    return PUNKTE;
  }
  // cv: Canvas, namen: andere Spieler, sucht: Lichter laufen schneller, ziel: zu diesem Namen gedreht
  function globus(cv, namen, { sucht, ziel, ruhig } = {}) {
    if (!cv || cv.dataset.an) return; cv.dataset.an = 1;
    const g = cv.getContext('2d'), W = cv.width, R = W * 0.37, M = W / 2, L = punkte(), O = orte(namen), Z = O.find(o => o.n === ziel), t0 = performance.now(), neig = 0.36, ca = Math.cos(neig), sa = Math.sin(neig); let vor = 0;
    const bild = now => {
      if (!cv.isConnected) return; if (!ruhig) requestAnimationFrame(bild); if (now - vor < 30 && !ruhig) return; vor = now;
      const t = Math.max(0, now - t0) / 1000, a = Z ? Math.atan2(-Z.p[0], Z.p[2]) + Math.sin(t * 0.5) * 0.12 : -0.1 + t * (sucht ? 0.9 : 0.16), c = Math.cos(a), s = Math.sin(a);
      const dreh = ([x, y, z]) => { const X = x * c + z * s, Q = z * c - x * s; return [X, y * ca - Q * sa, y * sa + Q * ca]; }, auf = (p, h = 1) => [M + p[0] * R * h, M - p[1] * R * h];
      g.clearRect(0, 0, W, W);
      let f = g.createRadialGradient(M, M, R * 0.9, M, M, R * 1.32); f.addColorStop(0, 'rgba(96,190,255,.55)'); f.addColorStop(0.35, 'rgba(70,140,255,.18)'); f.addColorStop(1, 'rgba(60,120,255,0)'); g.fillStyle = f; g.fillRect(0, 0, W, W);
      f = g.createRadialGradient(M - R * 0.35, M - R * 0.45, R * 0.05, M, M, R); f.addColorStop(0, '#2b74c9'); f.addColorStop(0.55, '#123f86'); f.addColorStop(1, '#071a44'); g.fillStyle = f; g.beginPath(); g.arc(M, M, R, 0, 7); g.fill();
      g.strokeStyle = 'rgba(150,215,255,.14)'; g.lineWidth = W / 500; // Gitter
      for (let lo = 0; lo < 180; lo += 30) linie(k => kugel(lo, k * 360 - 180)); for (let la = -60; la <= 60; la += 30) linie(k => kugel(k * 360, la));
      function linie(q) { g.beginPath(); let an = false; for (let i = 0; i <= 60; i++) { const p = dreh(q(i / 60)); if (p[2] < 0) { an = false; continue; } const [x, y] = auf(p); an ? g.lineTo(x, y) : g.moveTo(x, y); an = true; } g.stroke(); }
      for (const q of L) { const p = dreh(q); if (p[2] <= 0.02) continue; const [x, y] = auf(p), r = W * (0.0022 + 0.0034 * p[2]); g.fillStyle = p[2] > 0.75 ? '#a8f4c8' : p[2] > 0.4 ? '#68d6a2' : '#379a80'; g.globalAlpha = 0.35 + 0.65 * p[2]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = 'rgba(190,232,255,.75)'; g.lineWidth = W / 260; g.beginPath(); g.arc(M, M, R, 0, 7); g.stroke();
      // Verbindungen: Bogen vom eigenen Ort zu jedem Spieler, darauf läuft ein Licht
      O.forEach((o, i) => {
        if (Z && o !== Z) return; const w = Math.acos(Math.max(-1, Math.min(1, HEIM[0] * o.p[0] + HEIM[1] * o.p[1] + HEIM[2] * o.p[2]))), sn = Math.sin(w) || 1;
        const ort = k => { const A = Math.sin((1 - k) * w) / sn, B = Math.sin(k * w) / sn, p = dreh(HEIM.map((v, j) => v * A + o.p[j] * B)), h = 1 + Math.sin(k * Math.PI) * 0.1 * (0.6 + w); return { p, h, da: p[2] > 0 || Math.hypot(p[0], p[1]) * h > 1 }; };
        const lauf = ruhig ? 0.6 : (t * (sucht ? 0.9 : 0.45) + i * 0.31) % 1;
        for (let k = 0; k < 48; k++) { const q = ort(k / 48), q2 = ort((k + 1) / 48); if (!q.da || !q2.da) continue; const hell = Math.max(0, 1 - Math.abs(k / 48 - lauf) * 5); g.strokeStyle = 'rgba(255,' + Math.round(190 + 60 * hell) + ',' + Math.round(90 + 150 * hell) + ',' + (0.35 + 0.65 * hell) + ')'; g.lineWidth = W / 300 * (1 + 2 * hell); g.beginPath(); g.moveTo(...auf(q.p, q.h)); g.lineTo(...auf(q2.p, q2.h)); g.stroke(); }
      });
      const punkt = (p, col, r) => { const [x, y] = auf(p), k = ruhig ? 0.5 : (t * 0.8 + p[0]) % 1; g.strokeStyle = col; g.globalAlpha = 1 - Math.abs(k); g.lineWidth = W / 300; g.beginPath(); g.arc(x, y, r * (1 + Math.abs(k) * 2), 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill(); return [x, y]; };
      { const p = dreh(HEIM); if (p[2] > 0) punkt(p, '#ff5a6a', W / 90); }
      if (sucht) return;
      g.font = '700 ' + Math.round(W / 27) + 'px Archivo,system-ui,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
      for (const o of O) { if (Z && o !== Z) continue; const p = dreh(o.p); if (p[2] <= 0.12) continue; const [x, y] = punkt(p, '#ffc64a', W / 95), b = g.measureText(o.n).width / 2, X = Math.max(b + 6, Math.min(W - b - 6, x)); g.globalAlpha = Math.min(1, (p[2] - 0.12) * 4); g.strokeStyle = 'rgba(4,12,34,.9)'; g.lineWidth = W / 90; g.strokeText(o.n, X, y - W / 36); g.fillStyle = '#fff'; g.fillText(o.n, X, y - W / 36); g.globalAlpha = 1; }
    };
    ruhig ? bild(t0) : requestAnimationFrame(bild);
  }
  const api = { AB, PCT, N, LAUF, wahl, passend, land, orte, globus };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Gts = api;
})(typeof self !== 'undefined' ? self : this);
