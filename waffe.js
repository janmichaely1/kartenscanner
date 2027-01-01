/* Die ultimative Waffe (Event für Kalos, Jan, 01.01.2027): malt die Kristallblüte von Cromlexia und Azetts Blume. Regeln stehen in cardlocke.js (waffe…), Ablauf in app.js (clWa…).
   Waffe.spiel(el, { art, ziel, rest, bild, ende }): der Schuss über den ganzen Bildschirm, Tippen überspringt.
     art 1: ziel gibt alle Level ab, sie regnen auf rest. art 2: rest gibt Level ab, der Strahl trifft ziel, es schillert danach (ziel.sh) · ziel und rest = { alt, neu }, bild(i, schillernd) = Kartenbild als HTML, i = −1 für ziel
   Waffe.blueten(canvas): Blütenblätter, wenn Azetts Blume im Kampf heilt · Waffe.BLUME: die Blume als Symbol */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, { sin, cos, min, max, hypot, round, pow, floor, exp, random } = Math, cl = v => max(0, min(1, v)), weich = v => (v = cl(v), v * v * (3 - 2 * v)), lerp = (a, b, t) => a + (b - a) * t;
  const zufall = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const blatt = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });
  const verlauf = (v, L) => { for (const [o, f] of L) v.addColorStop(o, f); return v; };
  const punkte = {}; // weicher Lichtpunkt je Farbe, einmal gemalt
  function licht(c) { if (punkte[c]) return punkte[c]; const s = blatt(64, 64), g = s.getContext('2d'); g.fillStyle = verlauf(g.createRadialGradient(32, 32, 0, 32, 32, 32), [[0, 'rgba(255,255,255,1)'], [0.16, 'rgba(' + c + ',.8)'], [0.42, 'rgba(' + c + ',.24)'], [1, 'rgba(' + c + ',0)']]); g.fillRect(0, 0, 64, 64); return punkte[c] = s; }
  const ROSA = '255,120,210', EIS = '150,220,255', ROT = '255,70,90';

  // ---- Hintergrund: Abend über den Menhiren von Cromlexia. Zweite Lage: dieselben Steine, rot geladen
  function gegend(W, H, hz, D) {
    const c = blatt(W * D, H * D), r = blatt(W * D, H * D), g = c.getContext('2d'), q = r.getContext('2d'), z = zufall(670); g.scale(D, D); q.scale(D, D);
    g.fillStyle = verlauf(g.createLinearGradient(0, 0, 0, hz), [[0, '#070414'], [0.45, '#1c0d38'], [0.78, '#571c4c'], [1, '#c2506a']]); g.fillRect(0, 0, W, hz + 2);
    for (let i = 0; i < 150; i++) { const y = pow(z(), 1.4) * hz * 0.8, s = 0.3 + z() * z() * 1.2; g.globalAlpha = (0.25 + 0.7 * z()) * (1 - y / hz); g.fillStyle = z() < 0.7 ? '#efe6ff' : '#ffd6c8'; g.beginPath(); g.arc(z() * W, y, s, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const x = z() * W, y = hz * (0.55 + 0.42 * z()), w = W * (0.2 + 0.4 * z()); g.save(); g.translate(x, y); g.scale(1, 0.09); g.fillStyle = verlauf(g.createRadialGradient(0, 0, 0, 0, 0, w), [[0, 'rgba(255,150,150,.13)'], [1, 'rgba(255,150,150,0)']]); g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
    for (const [h, f, s] of [[0.05, '#3c1838', 3], [0.028, '#220d27', 9]]) { const n = 26, p = zufall(s * 77); g.fillStyle = f; g.beginPath(); g.moveTo(0, hz + 2); for (let i = 0; i <= n; i++) g.lineTo(i / n * W, hz - H * h * (0.35 + 0.65 * p())); g.lineTo(W, hz + 2); g.fill(); }
    g.fillStyle = verlauf(g.createLinearGradient(0, hz, 0, H), [[0, '#2a1428'], [0.25, '#170c1b'], [1, '#08050c']]); g.fillRect(0, hz, W, H - hz);
    // Steinreihen laufen auf den Betrachter zu, hinten zuerst
    const S = []; for (let k = 0; k < 9; k++) { const t = pow(0.72, 8 - k); for (const v of [-1, 1]) for (const a of [0.62, 1.02, 1.5]) S.push({ x: W / 2 + v * max(W, H * 0.55) * (0.10 + a * t * 0.8) * (1 + 0.05 * z()), y: hz + (H - hz) * (0.02 + 0.62 * t), h: H * (0.012 + 0.15 * t) * (0.75 + 0.5 * z()), t }); }
    for (const s of S) { const w = s.h * (0.3 + 0.12 * z()), n = 9, P = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; P.push([s.x - cos(a) * w * (0.86 + 0.26 * z()), s.y - s.h * (i && i < n ? pow(sin(a), 0.45) * (0.9 + 0.16 * z()) : 0)]); }
      const bahn = G => { G.beginPath(); P.forEach((p, i) => G[i ? 'lineTo' : 'moveTo'](...p)); G.closePath(); }, hell = s.x < W / 2 ? 1 : -1, d = lerp(0.55, 1, s.t);
      bahn(g); g.fillStyle = verlauf(g.createLinearGradient(s.x - w * hell, 0, s.x + w * hell, 0), [[0, 'rgb(' + [26, 15, 30].map(v => v * d | 0) + ')'], [0.7, 'rgb(' + [62, 38, 62].map(v => v * d | 0) + ')'], [1, 'rgb(' + [150, 86, 108].map(v => v * d | 0) + ')']]); g.fill();
      q.globalCompositeOperation = 'lighter'; const R = s.h * 1.1; q.globalAlpha = 0.5; q.drawImage(licht(ROT), s.x - R, s.y - s.h * 0.5 - R, 2 * R, 2 * R); q.globalAlpha = 1; bahn(q); q.strokeStyle = 'rgba(255,90,110,.9)'; q.lineWidth = max(0.7, s.h * 0.02); q.stroke();
      q.beginPath(); q.moveTo(s.x, s.y - s.h * 0.82); q.lineTo(s.x - w * 0.25, s.y - s.h * 0.55); q.lineTo(s.x + w * 0.2, s.y - s.h * 0.4); q.lineTo(s.x, s.y - s.h * 0.1); q.strokeStyle = '#ffb3b8'; q.stroke(); }
    return [c, r];
  }

  // ---- Kristallblüte: drei Kränze aus geschliffenen Blättern, echte Flächen im Raum. o = 0 Knospe … 1 offen, k = Ladung 0 … 1
  const KRANZ = [{ n: 9, l: 1.12, w: 0.27, a: 0.95, b: 0.75, d: 0 }, { n: 8, l: 0.92, w: 0.23, a: 0.55, b: 0.72, d: 0.35 }, { n: 6, l: 0.66, w: 0.17, a: 0.18, b: 0.55, d: 0.1 }], SEG = 6;
  const STUFEN = [[18, 8, 40], [64, 30, 112], [140, 84, 186], [226, 150, 222], [255, 232, 250]];
  const farbe = v => { v = cl(v) * 3.999; const i = floor(v), t = v - i; return [0, 1, 2].map(j => lerp(STUFEN[i][j], STUFEN[i + 1][j], t)); };
  const NEIG = 0.5, CN = cos(NEIG), SN = sin(NEIG);
  function bluete(o, dreh) { // alle Flächen, hinten zuerst: { d Tiefe, P Punkte, n Normale, u Lage im Blatt }
    const F = [];
    for (const K of KRANZ) {
      let r = 0.07, z = 0; const Q = [[r, z]]; for (let i = 0; i < SEG; i++) { const u = (i + 0.5) / SEG, t = lerp(0.62 - 1.35 * u, K.a + K.b * u, o); r += sin(t) * K.l / SEG; z += cos(t) * K.l / SEG; Q.push([r, z]); }
      const w = u => K.w * pow(1 - u, 0.62) * (0.42 + 1.55 * u) * lerp(0.72, 1, o);
      for (let p = 0; p < K.n; p++) {
        const a = (p + K.d) / K.n * TAU + dreh, ca = cos(a), sa = sin(a), raum = (i, v) => { const u = i / SEG, [R, Z] = Q[i], [r1, z1] = Q[min(SEG, i + 1)], [r0, z0] = Q[max(0, i - 1)], L = hypot(r1 - r0, z1 - z0) || 1, B = w(u), h = v ? 0 : B * 0.42, Rr = R + (z1 - z0) / L * h, Zz = Z - (r1 - r0) / L * h, s = v * B; return [Rr * ca - s * sa, Rr * sa + s * ca, Zz]; };
        const M = []; for (let i = 0; i <= SEG; i++) M.push([raum(i, -1), raum(i, 0), raum(i, 1)]);
        for (let i = 0; i < SEG; i++) for (const s of [0, 1]) {
          const P = [M[i][s], M[i][s + 1], M[i + 1][s + 1], M[i + 1][s]], A = P[0], B = P[1], C = P[2], D = P[3], e = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], f = [D[0] - B[0], D[1] - B[1], D[2] - B[2]];
          let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l); if (n[1] * -CN + n[2] * SN < 0) n = n.map(v => -v);
          F.push({ d: (A[1] + B[1] + C[1] + D[1]) / 4 * CN - (A[2] + B[2] + C[2] + D[2]) / 4 * SN, P, n, u: (i + 0.5) / SEG, s, y: (A[1] + C[1]) / 2 });
        }
      }
    }
    return F.sort((a, b) => b.d - a.d);
  }
  function male(g, F, X, Y, S, k, t, vorn) { // vorn: nur die Blätter vor bzw. hinter der Mitte
    const pr = ([x, y, z]) => { const d = y * CN - z * SN, p = 4 / (4 + d); return [X + x * S * p, Y - (z * CN + y * SN) * S * p]; };
    g.lineJoin = 'round';
    for (const f of F) {
      if (f.y < 0 !== vorn) continue; const P = f.P.map(pr), n = f.n, di = max(0, n[0] * -0.5 + n[1] * -0.45 + n[2] * 0.74), sp = pow(max(0, n[0] * -0.28 + n[1] * -0.68 + n[2] * 0.68), 26), kern = (1 - f.u) * (0.16 + 0.75 * k) + k * 0.16;
      const [r, b, c] = farbe(0.07 + di * 0.52 + sp * 0.5 + kern * 0.62); g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath();
      g.fillStyle = 'rgba(' + (r | 0) + ',' + (b | 0) + ',' + (c | 0) + ',.95)'; g.fill(); g.strokeStyle = 'rgba(255,' + (190 + 50 * k | 0) + ',248,' + (0.16 + 0.4 * k + 0.4 * sp).toFixed(2) + ')'; g.lineWidth = 0.8; g.stroke();
      if (k > 0.02 && !f.s) { const q = pow(max(0, sin((f.u * 1.4 - t * 1.6) * TAU * 0.5)), 4); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,' + (150 + 90 * q | 0) + ',235,' + (k * (0.3 + 0.7 * q)).toFixed(2) + ')'; g.lineWidth = S * (0.008 + 0.022 * q); g.beginPath(); g.moveTo(...P[1]); g.lineTo(...P[2]); g.stroke(); g.globalCompositeOperation = 'source-over'; } // Energie läuft die Mittelrippe hinauf
    }
  }
  const schein = (g, c, x, y, r, a, sy = 1) => { if (a <= 0.003) return; g.globalAlpha = min(1, a); g.drawImage(licht(c), x - r, y - r * sy, 2 * r, 2 * r * sy); g.globalAlpha = 1; };
  function strahl(g, X, Y, w, a, t) { // Lichtsäule bis über den Rand
    if (a <= 0.003) return; g.globalCompositeOperation = 'lighter';
    for (const [b, c, d] of [[3.6, ROSA, 0.34], [1.9, EIS, 0.5], [1, '255,225,250', 0.95]]) { const q = w * b * (1 + 0.07 * sin(t * 31 + b)); g.globalAlpha = a * d; g.fillStyle = verlauf(g.createLinearGradient(X - q, 0, X + q, 0), [[0, 'rgba(' + c + ',0)'], [0.34, 'rgba(' + c + ',.55)'], [0.5, 'rgba(255,255,255,1)'], [0.66, 'rgba(' + c + ',.55)'], [1, 'rgba(' + c + ',0)']]); g.fillRect(X - q, 0, 2 * q, Y); }
    g.globalAlpha = 1; schein(g, '255,220,250', X, Y, w * 4.2, a, 0.6);
    for (let i = 0; i < 22; i++) { const h = i * 0.618 % 1, y = Y - ((t * (0.9 + h) + i * 0.173) % 1) * Y, x = X + sin(t * 5 + i * 2.4) * w * (0.9 + 1.2 * h); schein(g, i % 2 ? EIS : ROSA, x, y, w * (0.16 + 0.2 * h), a * 0.9, 2.6); }
    g.globalCompositeOperation = 'source-over';
  }
  // Ein Lichtfunke auf seinem Weg, mit Schweif. f(p) = Ort bei p 0 … 1
  function funke(g, f, p, r, c, n = 7) { if (p <= 0 || p >= 1) return; for (let i = n; i >= 0; i--) { const q = p - i * 0.022; if (q <= 0) continue; const [x, y] = f(q); schein(g, c, x, y, r * (1 - i / (n + 2)) * (i ? 0.8 : 1.2), i ? 0.4 * (1 - i / (n + 1)) : 1); } }
  const bogen = (a, b, w) => { const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * w, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * w; return p => { const q = 1 - p; return [q * q * a[0] + 2 * q * p * mx + p * p * b[0], q * q * a[1] + 2 * q * p * my + p * p * b[1]]; }; };

  const ZEIT = { auf: [0.5, 1.9], zieh: [1.5, 3.5], schuss: 3.9, regen: 4.5, ende: [7.6, 7.4] }; // Sekunden; ende je Angebot
  function spiel(el, o) {
    const L = o.rest, eins = o.art === 1, lv = (z, i) => '<b class="waLv"><small>Lv</small> <i>' + z.alt + '</i></b>';
    el.innerHTML = '<canvas class="waH"></canvas><div class="waK' + (eins ? '' : ' nimmt') + '"><div class="waB">' + o.bild(-1, false) + '</div>' + (o.ziel.sh ? '<div class="waB neu">' + o.bild(-1, true) + '</div>' : '') + '<i class="waW"></i>' + lv(o.ziel) + (eins ? '' : '<span class="waP">' + o.plus + '</span>') + '</div><canvas class="waV"></canvas><div class="waR" style="--n:' + (L.length > 6 ? Math.ceil(L.length / 2) : max(L.length, 4)) + '">' + L.map((z, i) => '<div class="waT"><div class="waB">' + o.bild(i, false) + '</div>' + lv(z) + '</div>').join('') + '</div><i class="waF"></i><h3>Die ultimative Waffe</h3>';
    el.hidden = false; const H0 = el.querySelector('.waH'), V0 = el.querySelector('.waV'), K = el.querySelector('.waK'), KL = K.querySelector('.waLv i'), TI = [...el.querySelectorAll('.waT')], TL = TI.map(x => x.querySelector('.waLv i')), blitz = el.querySelector('.waF');
    let W = 0, H = 0, D = 1, G = null, T = [], t0 = 0, aus = false, raf = 0, X, Y, S, KY, kh; const z = zufall(77), N = eins ? 90 : max(1, L.length) * 16, teil = Array.from({ length: N }, (_, i) => ({ a: z(), b: z(), c: z(), t: lerp(ZEIT.zieh[0], ZEIT.zieh[1] - 0.75, i / N) + z() * 0.1, d: 0.6 + z() * 0.25, i }));
    function masse() {
      W = el.clientWidth; H = el.clientHeight; D = min(1.75, root.devicePixelRatio || 1); for (const c of [H0, V0]) { c.width = round(W * D); c.height = round(H * D); }
      const q = el.getBoundingClientRect(), R = el.querySelector('.waR').getBoundingClientRect(), oben = L.length ? R.top - q.top : H * 0.94; S = min(W * 0.4, oben * 0.33); X = W / 2; Y = oben - S * 0.62; kh = min(S * 1.5, oben * 0.4); KY = Y - S * 0.6 - kh * 0.5;
      K.style.setProperty('--h', round(kh) + 'px'); K.style.left = X + 'px'; K.style.top = KY + 'px'; G = gegend(W, H, Y - S * 0.28, min(D, 1.5)); T = TI.map(x => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2 - q.left, b.top + b.height * 0.42 - q.top, b.width]; });
    }
    const fertig = () => { if (aus) return; aus = true; cancelAnimationFrame(raf); removeEventListener('resize', masse); el.onclick = null; el.hidden = true; el.className = ''; el.innerHTML = ''; o.ende(); };
    const setz = (n, v) => { if (n && n.textContent !== String(v)) n.textContent = v; }, an = (n, k) => { if (!n.classList.contains(k)) n.classList.add(k); };
    function bild(ms) {
      if (aus) return; if (!el.isConnected) return fertig(); t0 = t0 || ms; const t = (ms - t0) / 1000; if (t > ZEIT.ende[o.art - 1]) return fertig(); raf = requestAnimationFrame(bild);
      const g = H0.getContext('2d'), v = V0.getContext('2d'), offen = weich((t - ZEIT.auf[0]) / (ZEIT.auf[1] - ZEIT.auf[0])), u = t - ZEIT.schuss, lad = u < 0 ? pow(cl((t - ZEIT.zieh[0]) / (ZEIT.schuss - ZEIT.zieh[0])), 1.5) : max(0.25, 1 - max(0, u - 1.4) * 0.6), feuer = u < 0 ? 0 : min(1, u / 0.08) * (u < 1.5 ? 1 : pow(cl(1 - (u - 1.5) / 0.8), 2));
      const beb = (u < 0 ? pow(lad, 3) * 3.2 : 7 * exp(-u * 2.6)) * min(1, S / 150), bx = (random() - 0.5) * 2 * beb, by = (random() - 0.5) * 2 * beb;
      for (const c of [g, v]) { c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); c.translate(bx, by); }
      g.drawImage(G[0], -3, -3, W + 6, H + 6); g.globalCompositeOperation = 'lighter'; g.globalAlpha = cl(lad * (0.8 + 0.2 * sin(t * 9)) + feuer * 0.3); g.drawImage(G[1], -3, -3, W + 6, H + 6); g.globalAlpha = 1;
      schein(g, ROSA, X, Y, S * (1.5 + 0.5 * lad), 0.22 + 0.5 * lad, 0.5); g.globalCompositeOperation = 'source-over';
      // dunkler Ring im Boden, in dem die Blüte sitzt
      g.fillStyle = '#0b0612'; g.beginPath(); g.ellipse(X, Y + S * 0.02, S * 0.52, S * 0.24, 0, 0, TAU); g.fill(); g.lineWidth = S * 0.02; g.strokeStyle = 'rgba(255,' + (90 + 110 * lad | 0) + ',' + (140 + 80 * lad | 0) + ',' + (0.25 + 0.7 * lad) + ')'; g.stroke();
      const F = bluete(0.04 + 0.96 * offen + 0.03 * sin(t * 1.3), t * 0.09 + lad * 0.25), s = S * (0.55 + 0.45 * weich(t / 1.1));
      male(g, F, X, Y, s, lad, t, false); g.globalCompositeOperation = 'lighter'; schein(g, '255,200,245', X, Y - S * 0.12, S * (0.25 + 0.5 * lad + 0.05 * sin(t * 17) * lad), 0.25 + 0.75 * lad); g.globalCompositeOperation = 'source-over'; strahl(g, X, Y - S * 0.05, S * 0.17, feuer, t);
      male(v, F, X, Y, s, lad, t, true); v.globalCompositeOperation = 'lighter';
      for (const d of [0, 0.16, 0.5]) { const p = cl((u - d) / 1.1); if (p > 0 && p < 1) { const r = S * (0.3 + 3.2 * (1 - pow(1 - p, 2.4))); v.strokeStyle = 'rgba(' + (d ? EIS : ROSA) + ',' + (0.85 * pow(1 - p, 1.5)).toFixed(3) + ')'; v.lineWidth = S * 0.09 * (1 - p) + 1; v.beginPath(); v.ellipse(X, Y, r, r * 0.4, 0, 0, TAU); v.stroke(); } } // Druckwellen über den Boden
      const kern = [X, Y - S * 0.1], kw = kh * 0.716, zieh = cl((t - ZEIT.zieh[0] - 0.35) / (ZEIT.zieh[1] - ZEIT.zieh[0]));
      for (const p of teil) { const q = (t - p.t) / p.d; if (q <= 0 || q >= 1) continue; const von = eins ? [X + (p.a - 0.5) * kw * 0.9, KY + (p.b - 0.5) * kh * 0.9] : T[p.i % L.length || 0] ? [T[p.i % L.length][0] + (p.a - 0.5) * T[p.i % L.length][2] * 0.7, T[p.i % L.length][1] + (p.b - 0.5) * 30] : kern; funke(v, bogen(von, kern, (p.c - 0.5) * (eins ? 1.3 : 0.5)), q * q * (1.6 - 0.6 * q), S * (0.045 + 0.04 * p.c), p.i % 3 ? ROSA : EIS, 5); }
      if (eins) { // das Licht kommt vom Himmel zurück und trifft die anderen
        setz(KL, round(lerp(o.ziel.alt, o.ziel.neu, zieh))); K.style.setProperty('--g', zieh.toFixed(2));
        L.forEach((c, i) => { const a = ZEIT.regen + i * min(0.18, 1 / L.length), ort = T[i]; if (!ort) return; for (let j = 0; j < 4; j++) funke(v, bogen([X + (j - 1.5) * S * 0.16, -20 - 30 * j], [ort[0] + (j - 1.5) * ort[2] * 0.12, ort[1]], (i % 2 ? 1 : -1) * (0.1 + 0.05 * j)), cl((t - a - j * 0.07) / 0.75), S * 0.13, j % 2 ? EIS : ROSA, 10); const d = t - a - 0.72; if (d > 0) { an(TI[i], 'an'); setz(TL[i], round(lerp(c.alt, c.neu, cl(d / 0.9)))); schein(v, '255,210,245', ort[0], ort[1], ort[2] * (0.5 + 1.1 * cl(d / 0.5)), 0.9 * (1 - cl(d / 0.6))); } });
      } else {
        L.forEach((c, i) => { setz(TL[i], round(lerp(c.alt, c.neu, zieh))); TI[i].style.setProperty('--g', (zieh * 0.45).toFixed(2)); }); setz(KL, round(lerp(o.ziel.alt, o.ziel.neu, zieh)));
        const w = K.querySelector('.waW'); w.style.opacity = u < 0 ? 0 : u < 1.5 ? min(1, u / 0.35) : max(0, 1 - (u - 1.5) / 0.55); if (u > 1.45) an(K, 'da');
        if (u > 1.4) for (let i = 0; i < 46; i++) { const p = cl((u - 1.42 - (i % 5) * 0.03) / (0.8 + (i * 0.37 % 1) * 0.9)); if (p <= 0 || p >= 1) continue; const a = i * 2.4, r = kh * (0.35 + 0.75 * (i * 0.618 % 1)) * (1 - pow(1 - p, 2.2)); schein(v, i % 3 ? '255,235,170' : EIS, X + cos(a) * r, KY + sin(a) * r + 30 * p * p, S * 0.07 * (1 - p * 0.6), 1 - p); }
      }
      v.globalCompositeOperation = 'source-over'; blitz.style.opacity = u < 0 ? 0 : (0.92 * exp(-u * 5)).toFixed(3);
      if (u > 0) an(el, 'los');
    }
    masse(); addEventListener('resize', masse); el.className = 'an'; el.onclick = () => { if (t0 && performance.now() - t0 > 350) fertig(); };
    const im = [...el.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(ok => { i.onload = i.onerror = ok; })); Promise.race([Promise.all(im), new Promise(ok => setTimeout(ok, 1500))]).then(() => { if (!aus) { masse(); raf = requestAnimationFrame(bild); } });
    return fertig;
  }

  // ---- Azetts Blume: fünf dunkelrote Blätter, schwarz gesäumt, heller Kern
  const BL = 'M12 11.200C8.800 9.400 8.600 4.600 12 1.600c3.400 3 3.200 7.800 0 9.600z';
  const BLUME = '<svg class="blume" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c.6 4 .2 7-1 10.600" fill="none" stroke="#1d3a24" stroke-width="2.600" stroke-linecap="round"/><path d="M12 12c.6 4 .2 7-1 10.600" fill="none" stroke="#54b368" stroke-width="1.300" stroke-linecap="round"/><path d="M11.800 18.600c1.400-2.600 3.700-3.200 6-2.600-1.200 2.300-3.400 3.400-6 2.600z" fill="#54b368" stroke="#1d3a24" stroke-width=".7"/>' +
    [0, 72, 144, 216, 288].map(w => '<g transform="rotate(' + w + ' 12 11)"><path d="' + BL + '" fill="#e0213f" stroke="#1a0a12" stroke-width="1.100" stroke-linejoin="round"/><path d="M12 9.800c-1.200-1.800-1.200-4.200 0-6" fill="none" stroke="#ff8fa0" stroke-width=".8" stroke-linecap="round"/></g>').join('') + '<circle cx="12" cy="11" r="2.300" fill="#fff6e6" stroke="#1a0a12" stroke-width=".9"/></svg>';
  function blueten(cv, ms = 1900) { // Blütenblätter wirbeln aus der Mitte über das Feld, dahinter eine helle Welle
    const w = cv.clientWidth, h = cv.clientHeight, d = min(1.5, root.devicePixelRatio || 1); cv.width = round(w * d); cv.height = round(h * d); const g = cv.getContext('2d'), R = hypot(w, h) * 0.6, u = min(w, h) / 360;
    const P = Array.from({ length: 54 }, (_, i) => ({ a: i * 2.4, r: 0.25 + 0.85 * ((i * 0.618) % 1), s: (7 + 9 * random()) * u, w: (random() - 0.5) * 9, k: random() * 6, t: random() * 0.16 })); let t0 = 0; const lauf = cv._lauf = (cv._lauf || 0) + 1;
    return new Promise(ok => { const bild = now => {
      t0 = t0 || now; const p = (now - t0) / ms; if (!cv.isConnected || cv._lauf !== lauf) return ok(); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (p >= 1) return ok();
      const q = 1 - pow(1 - cl(p * 1.5), 2.4), A = 1 - cl(p * 1.5); g.globalCompositeOperation = 'lighter'; schein(g, '150,255,180', w / 2, h / 2, R * (0.2 + q), 0.75 * A); g.strokeStyle = 'rgba(255,190,205,' + (0.8 * A).toFixed(3) + ')'; g.lineWidth = 14 * u * A + 0.5; g.beginPath(); g.arc(w / 2, h / 2, R * q, 0, TAU); g.stroke(); g.globalCompositeOperation = 'source-over';
      for (const b of P) { const t = cl((p - b.t) / (1 - b.t)); if (!t) continue; const e = 1 - pow(1 - t, 2.6), a = b.a + e * 1.7, r = R * b.r * e; g.save(); g.globalAlpha = min(1, t * 8) * cl((1 - t) * 2.6); g.translate(w / 2 + cos(a) * r, h / 2 + sin(a) * r * 0.9 + 34 * u * t * t); g.rotate(b.k + b.w * t); g.scale(b.s, b.s * (0.35 + 0.65 * Math.abs(cos(b.k + t * 9)))); g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(0.9, -0.4, 0.7, 0.7, 0, 1); g.bezierCurveTo(-0.7, 0.7, -0.9, -0.4, 0, -1); g.fillStyle = '#e0213f'; g.fill(); g.lineWidth = 0.13; g.strokeStyle = '#3a0814'; g.stroke(); g.beginPath(); g.moveTo(0, -0.7); g.quadraticCurveTo(0.22, 0, 0, 0.7); g.strokeStyle = '#ff9fae'; g.lineWidth = 0.1; g.stroke(); g.restore(); }
      requestAnimationFrame(bild); }; requestAnimationFrame(bild); });
  }
  root.Waffe = { spiel, blueten, BLUME, ZEIT };
})(typeof self !== 'undefined' ? self : this);
