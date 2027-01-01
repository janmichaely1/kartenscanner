/* Die Wolly-Herde (Event für Galar, Jan, 01.01.2027): In Turffield sind zwölf Wolly ausgebüxt. Sie kullern vom Finger weg, man treibt sie durchs Tor ins Gatter, Voldi jagt sie wieder auseinander.
   Herde.Spiel = Regeln und Bewegung ohne Bild (läuft auch in Node, für Prüfung und KI), Herde.auf(el, o) = Bild und Bedienung über den ganzen Bildschirm.
   Figuren aus echten Karten freigestellt (herde.webp: Wolly swsh1-152 und swsh12.5-121, Voldi swsh1-74), Wiese und Zaun aus den Bausteinen der Arenen.
   Maße: 1 = Durchmesser eines Wolly. x von 0 bis B, y von 0 (Zaun) bis H (unten), im Gatter ist y negativ. Prüfen: node tools/herde-pruefen.js */
(function (root) {
  'use strict';
  const { sin, cos, abs, PI, min, max, hypot: hyp, floor: fl, round, random: rnd, sign } = Math, TAU = PI * 2;
  const cl = (v, a = 0, b = 1) => max(a, min(b, v)), weich = q => { q = cl(q); return q * q * (3 - 2 * q); }, zw = (a, b, q) => a + (b - a) * q;

  // ======== Regeln ======== alle Werte von Claude, außer 12 Wolly, 45 Sekunden und dem Lohn je vier (Vorschlag, den Jan gut fand)
  const N = 12, ZEIT = 45, TOR = 1.25, R = 0.5, NAH = 2.5, NAH_S = 3.3, SCHUB = 27, BREMS = 1.9, VMAX = 4.6, VMAX_S = 7.2, VOLDI = 7, DT = 1 / 60;
  class Spiel {
    // o: B, H, P = Breite, Höhe der Weide und Tiefe des Gatters, rnd, melde(art, daten)
    constructor(o) {
      Object.assign(this, { B: 8.5, H: 12.5, P: 2.8, rnd: Math.random, melde: () => { }, zeit: ZEIT }, o);
      this.t = 0; this.rest = 0; this.finger = null; this.ruhe = true; this.ende = false; this.aus = 0; this.n = 0; this.schwarz = false; const r = this.rnd;
      this.M = Array.from({ length: N }, (_, i) => ({ i, s: i === N - 1, x: 0, y: 0, vx: 0, vy: 0, w: 0, dir: r() < 0.5 ? -1 : 1, t: r() * 9, geh: r() * 3, zx: 0, zy: 0, roll: false, drin: false, schreck: 0 }));
      for (const m of this.M) for (let q = 0; q < 60; q++) { m.x = this.B * (0.12 + 0.76 * r()); m.y = this.H * (this.H > 8 ? 0.3 + 0.52 * r() : 0.35 + 0.5 * r()); m.zx = m.x; m.zy = m.y; if (this.M.every(a => a === m || a.i > m.i || hyp(a.x - m.x, a.y - m.y) > 1.15)) break; }
      const s = r() < 0.5 ? 0 : 1; this.V = { x: s ? this.B - 0.8 : 0.8, y: this.H * 0.9, dir: s ? -1 : 1, st: 'hechelt', t: 0, T: 4.5, zx: 0, zy: 0, n: 0 };
      // Plätze im Gatter: zwei Reihen, von der Mitte nach außen, vor dem Tor bleibt der Weg frei, bis die hintere Reihe voll ist
      const b = min(this.B - 1.2, 11), k = 6; this.platz = [0, 1].flatMap(j => Array.from({ length: k }, (_, i) => [this.B / 2 + ((i + 0.5) / k - 0.5) * b + (j ? 0.25 : -0.15), -this.P * (j ? 0.34 : 0.74)])).sort((a, c) => a[1] - c[1] || abs(a[0] - this.B / 2) - abs(c[0] - this.B / 2));
    }
    los() { this.ruhe = false; }
    frei() { return this.M.filter(m => !m.drin); }
    pulk() { const F = this.frei(); let b = null, bn = -1; for (const m of F) { const L = F.filter(a => hyp(a.x - m.x, a.y - m.y) < 2.6), n = L.length + (m.y < this.H * 0.35 ? 0.7 : 0); if (n > bn) { bn = n; b = [L.reduce((s, a) => s + a.x, 0) / L.length, L.reduce((s, a) => s + a.y, 0) / L.length]; } } return b; }
    voldi(dt) {
      const V = this.V; V.t += dt; if (this.ruhe) { V.t = min(V.t, 1); return; }
      if (V.st === 'hechelt') { if (V.t < V.T) return; const p = this.pulk(); if (!p) return; V.st = 'achtung'; V.t = 0; V.p = p; V.dir = p[0] > V.x ? 1 : -1; this.melde('wuff', V); }
      else if (V.st === 'achtung') { if (V.t < 0.75) return; const p = this.pulk() || V.p, d = hyp(p[0] - V.x, p[1] - V.y) || 1, ux = (p[0] - V.x) / d, uy = (p[1] - V.y) / d; let k = d; // quer durch den Pulk bis zum anderen Rand
        while (k < 40) { const x = V.x + ux * k, y = V.y + uy * k; if (x < 0.8 || x > this.B - 0.8 || y < 1.5 || y > this.H - 0.7) break; k += 0.1; } V.zx = cl(V.x + ux * k, 0.8, this.B - 0.8); V.zy = cl(V.y + uy * k, 1.5, this.H - 0.7); V.st = 'rennt'; V.t = 0; V.n++; V.dir = ux > 0 ? 1 : -1; this.melde('rennt', V); }
      else { const d = hyp(V.zx - V.x, V.zy - V.y), s = VOLDI * dt; if (d <= s) { V.st = 'hechelt'; V.t = 0; V.T = 3.2 + this.rnd() * 1.8; V.dir = V.x < this.B / 2 ? 1 : -1; this.melde('ruht', V); } else { V.x += (V.zx - V.x) / d * s; V.y += (V.zy - V.y) / d * s; } }
    }
    schaf(m, dt) {
      const f = this.finger, c = this.B / 2, V = this.V; let ax = 0, ay = 0; m.t += dt; m.schreck = max(0, m.schreck - dt);
      const weg = (x, y, r, k) => { const dx = m.x - x, dy = m.y - y, d = hyp(dx, dy) || 0.01; if (d > r) return 0; const q = k * (1 - d / r) ** 0.7; ax += dx / d * q; ay += dy / d * q; return 1 - d / r; };
      if (m.drin) { const [x, y] = m.platz, dx = x - m.x, dy = y - m.y, d = hyp(dx, dy); if (d > 0.08) { const v = min(3.2, d * 3.5); m.vx += (dx / d * v - m.vx) * min(1, dt * 7); m.vy += (dy / d * v - m.vy) * min(1, dt * 7); } else m.vx = m.vy = 0; m.x += m.vx * dt; m.y += m.vy * dt; return; }
      let treibt = 0; if (f && !this.ruhe) { const w = (m.s ? 0.6 : 0.42) * sin(m.t * 1.3 + m.i * 2.1), dx = m.x - f.x, dy = m.y - f.y; /* jedes kullert etwas schief davon */ treibt = weg(m.x - dx * cos(w) + dy * sin(w), m.y - dx * sin(w) - dy * cos(w), m.s ? NAH_S : NAH, m.s ? SCHUB * 1.5 : SCHUB); }
      if (V.st === 'rennt' && !this.ruhe) { const q = weg(V.x, V.y, 2.1, 52); if (q && !m.schreck) { m.schreck = 1; this.melde('schreck', m); } }
      // Tor: wer davor ankommt, rollt von selbst hinein
      if (m.y < 2.3 && abs(m.x - c) < TOR + 0.5 && treibt) { ax += (c - m.x) * 7; ay -= 7; } else if (treibt) { if (m.y < 1.3) ay += (1.3 - m.y) * 9; }
      // nicht am Rand kleben
      for (const [a, s] of [[m.x, 1], [this.B - m.x, -1]]) if (a < 1.1) ax += s * (1.1 - a) * 9; if (this.H - m.y < 1.1) ay -= (1.1 - this.H + m.y) * 9;
      if (!treibt && !m.schreck) { // grasen, ab und zu ein paar Schritte, gern in der Nähe der anderen
        if ((m.geh -= dt) < 0) { m.geh = 2 + this.rnd() * 4; const F = this.frei(), a = F[fl(this.rnd() * F.length)], q = this.rnd() * 0.35; m.zx = cl(zw(m.x, a.x, q) + (this.rnd() - 0.5) * 1.6, 0.8, this.B - 0.8); m.zy = cl(zw(m.y, a.y, q) + (this.rnd() - 0.5) * 1.6, 1.6, this.H - 0.9); }
        const dx = m.zx - m.x, dy = m.zy - m.y, d = hyp(dx, dy); if (d > 0.15 && !m.roll) { ax += dx / d * 2.4; ay += dy / d * 2.4; }
      } else { m.zx = m.x; m.zy = m.y; }
      m.vx += ax * dt; m.vy += ay * dt; const b = Math.exp(-(m.roll ? BREMS : 3.2) * dt); m.vx *= b; m.vy *= b; const v = hyp(m.vx, m.vy), vm = m.schreck ? 7.5 : m.s ? VMAX_S : VMAX; if (v > vm) { m.vx *= vm / v; m.vy *= vm / v; }
      m.x += m.vx * dt; m.y += m.vy * dt; m.roll = v > (m.roll ? 0.55 : 1.15); if (abs(m.vx) > 0.15) m.dir = m.vx > 0 ? 1 : -1;
      const st = 0.55; if (m.x < R) { m.x = R; m.vx = abs(m.vx) * st; } if (m.x > this.B - R) { m.x = this.B - R; m.vx = -abs(m.vx) * st; } if (m.y > this.H - R * 0.6) { m.y = this.H - R * 0.6; m.vy = -abs(m.vy) * st; }
      if (m.y < R) { const off = abs(m.x - c); if (off > TOR + 0.3 || this.ruhe) { m.y = R; if (m.vy < -1.5) this.melde('zaun', m); m.vy = abs(m.vy) * st; } else if (off > TOR - 0.4) { m.x = c + sign(m.x - c) * (TOR - 0.4); m.vx *= -0.3; } } // Pfosten lenken hinein
      if (m.y < -0.3) { m.drin = true; m.platz = this.platz[this.n++]; if (m.s) this.schwarz = true; this.melde('drin', m); }
    }
    takt(dt) {
      this.t += dt; if (!this.ruhe) this.zeit = max(0, this.zeit - dt); this.voldi(dt); for (const m of this.M) this.schaf(m, dt);
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = this.M[i], b = this.M[j]; if (a.drin !== b.drin || a.drin && a.vx === 0 && b.vx === 0) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.01; if (d < 0.96) { const q = (0.96 - d) * (a.drin ? 0.1 : 0.5), ux = dx / d, uy = dy / d; a.x -= ux * q; a.y -= uy * q; b.x += ux * q; b.y += uy * q; const v = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy; if (v < 0) { const k = v * 0.75; a.vx += ux * k; a.vy += uy * k; b.vx -= ux * k; b.vy -= uy * k; } } }
      if (this.ruhe) return; if (this.n >= N) this.aus += dt; if (!this.zeit || this.aus > 0.9) { this.ende = true; this.finger = null; this.warum = this.n >= N ? 'alle' : 'zeit'; this.melde('ende', this); }
    }
    schritt(dt) { this.rest = min(0.1, this.rest + dt); while (this.rest >= DT && !this.ende) { this.rest -= DT; this.takt(DT); } }
    // Mitspieler für KI, Film und Prüfung: setzt den Finger hinter ein Wolly. g = wie ungenau (0 = genau)
    pilot(dt, g = 0.3, tempo = 6.5, lahm = 0.3) { // lahm: so alt ist, was er sieht
      if (this.ende || this.ruhe) return; const c = this.B / 2, K = this.hand = this.hand || { x: c, y: this.H * 0.8, n: 0, a: 0, b: 0 }; if ((K.n -= dt) < 0) { K.n = 0.5; K.a = (this.rnd() - 0.5) * g * 2; K.b = (this.rnd() - 0.5) * g * 2; }
      const F = this.frei(); if (!F.length) { this.finger = null; return; } const wert = m => hyp(m.x - c, m.y) + (m === K.m ? -1.2 : 0) + (m.s ? 1.5 : 0); K.m = F.reduce((a, b) => wert(b) < wert(a) ? b : a); const m = K.m;
      const vorn = m.y < 2.2 && abs(m.x - c) > TOR, gx = vorn ? c : c, gy = vorn ? 2 : -1, S = (K.s = K.s || {}), _ = (K.r = (K.r || 0) - dt) < 0 || S.m !== m ? (K.r = lahm, Object.assign(S, { m, x: m.x, y: m.y })) : 0, dx = S.x - gx, dy = S.y - gy, d = hyp(dx, dy) || 1, zx = S.x + dx / d * 1.35 + K.a, zy = S.y + dy / d * 1.35 + K.b, e = hyp(zx - K.x, zy - K.y), s = min(e, tempo * dt); if (e > 0.01) { K.x += (zx - K.x) / e * s; K.y += (zy - K.y) / e * s; }
      this.finger = e < 1.6 ? { x: K.x, y: K.y } : null;
    }
    schnell(...g) { this.los(); for (let i = 0; i < 6000 && !this.ende; i++) { this.pilot(DT, ...g); this.takt(DT); } return this; }
  }
  // Weide in Wolly-Maßen: überall etwa gleich groß, hochkant wie quer
  function weide(W, HH, oben = 78, unten = 14) { const h = HH - oben - unten, u = Math.sqrt(W * h / 132), P = W > HH ? 2.1 : 2.7; return { u, B: W / u, P, H: h / u - P, y0: oben + P * u }; }

  const api = { Spiel, N, ZEIT, TOR, weide };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Herde = api; if (typeof document === 'undefined') return;

  // ======== Bild ========
  const blatt = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) }), A = 26; // A = Arena-Punkte je Wolly
  let el = null, cv = null, c = null, o = null, sp = null, G = null, B = null, W = 0, HH = 0, Q = 1, raf = 0, letzt = 0, T = 0, modus = '', endT = 0, L = [], TXT = [], RI = [], bebt = 0, ruhig = false, finger = false, tippt = false, zeitV = '', dr = [], atlas = null;
  const px = x => x * G.u, py = y => G.y0 + y * G.u;
  function masse() { W = el.clientWidth; HH = el.clientHeight; Q = min(2, root.devicePixelRatio || 1); cv.width = round(W * Q); cv.height = round(HH * Q); const s = parseFloat(getComputedStyle(el).getPropertyValue('--st')) || 0; G = weide(W, HH, (W > HH ? 62 : 84) + s, 14); }

  const HOLZ = ['#2a1c12', '#523a24', '#80603c', '#b08c5c', '#dcc08c'], MOOS = ['#1c2c12', '#38541c', '#5e7e2a', '#8ea844', '#c4d070'], STEIN = ['#2a2a2e', '#57565a', '#87857f', '#bab6a8', '#ece8d6'];
  // Zaunstück von x0 bis x1 (Arena-Punkte), Anfang und Ende mit dickem Pfosten
  function zaunBild(w, k, i) { const K = root.ArenaHD.kit, { Bau } = K.BAU, h1 = K.h1, b = new Bau(w + 12, 32, 6, 25, k), n = max(1, round(w / 13)); for (let j = 0; j <= n; j++) { const x = j * w / n; b.kette([[x, -1, 0, 1.5], [x + (h1(j, 4) - 0.5), 13 + h1(j, i) * 1.8, 0, 1.35]], 0, (h1(j, 7) - 0.5) * 0.1, 0.3); } for (const y of [4.2, 9.2]) for (let j = 0; j < n; j++) b.kette([[j * w / n - 1.4, y + (h1(j, y) - 0.5) * 1.5, 1.3, 0.95], [(j + 1) * w / n + 1.4, y + (h1(j + 3, y) - 0.5) * 1.5, 1.3, 0.9]], 0, 0.04 + (h1(j, y + 1) - 0.5) * 0.1, 0.3); return b.bild([{ P: HOLZ, rau: 0.35, moos: 0.97, mo: MOOS }], i + 40); }
  function pfostenBild(k, s) { // Torpfosten mit Laterne, daneben der offene Flügel nach hinten ins Gatter
    const K = root.ArenaHD.kit, { Bau } = K.BAU, { zylinder } = K.BIOM, b = new Bau(44, 62, 22, 50, k); zylinder(b, 0, -1, 25, 0, 2.9, 2.5, 0, 0, 14); b.kugel(0, 26, 0, 3.2, 1); for (const y of [5, 19]) for (let i = 0; i < 16; i++) { const a = i / 16 * PI; b.kugel(cos(a) * 2.9, y, sin(a) * 2.9, 0.6, 1); }
    for (const y of [4, 9.5, 15]) b.kette([[s * 2.4, y, -1, 1], [s * 6, y, -25, 0.95]], 0, 0.03, 0.3); for (let i = 1; i < 5; i++) b.kette([[s * (2.4 + i * 0.9), 1.5, -1 - i * 6, 0.9], [s * (2.4 + i * 0.9), 17.5, -1 - i * 6, 0.85]], 0, 0.06, 0.3); b.kette([[s * 2.6, 4, -2, 0.7], [s * 5.8, 15, -24, 0.7]], 0, -0.05, 0.3);
    return b.bild([{ P: HOLZ.map((q, i) => K.mix(q, '#c08040', 0.25)), rau: 0.35 }, { P: ['#3a2a10', '#8a6420', '#d8a838', '#ffe08a', '#fffbe0'] }], 9);
  }
  function menhir(k, v) { const K = root.ArenaHD.kit, { Bau, brocken } = K.BAU, b = new Bau(40, 74, 20, 62, k, v * 0.5); for (let i = 0; i < 4; i++) b.klotz((i % 2 ? 1 : -1) * i * 0.35, 6 + i * (v ? 9 : 11), 0, brocken(60 + v * 7 + i, 9.4 - i * 1.15, { n: 13 }), 12, 0, (i % 2) * 0.03); for (let i = 0; i < 5; i++) b.klotz(cos(i * 1.3) * 11, 0.8, sin(i * 1.3) * 5 + 2, brocken(80 + i + v, 3), 4, 0); return b.bild([{ P: STEIN, rau: 0.5, moos: 0.8, mo: MOOS }], 5 + v); }

  const halm = (g, x, y, l, a, w, col) => { const u = cos(a), v = sin(a); g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + u * l * 0.45 - v * w, y + v * l * 0.45 + u * w, x + u * l, y + v * l); g.quadraticCurveTo(x + u * l * 0.45 + v * w, y + v * l * 0.45 - u * w, x, y); g.fill(); };
  function kulisse() {
    const K = root.ArenaHD.kit, { mist, put, rng, h1 } = K, { WALD, karte, rausch, bueschel, blume } = K.BIOM, s = G.u / A, w = W / s, h = HH / s, y0 = G.y0 / s, S = s * Q, q = blatt(W * Q, HH * Q), g = q.getContext('2d'); g.scale(S, S); g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    const WIESE = ['#1f4418', '#3b7020', '#67a02e', '#a4cc4a', '#e4ee90'], SAFT = ['#1c4a1e', '#2f7426', '#54982e', '#8cc44a', '#d0ea88'], ERDE = ['#3a2618', '#6a4a2c', '#9a7644', '#caa66a', '#f0dca8'], m = w / 2, r = rng(23), hinten = y0 - G.P * A;
    karte(g, { x: 0, y: 0, w, h }, max(0.5, 1 / S), (x, y, z) => {
      const a = rausch(x / 30, y / 24), k = rausch(x / 7, y / 6), f = rausch(x / 1.6, y / 1.4), d = y - y0, weg = hyp(max(0, abs(x - m) - TOR * A * (0.72 + cl(d / 120) * 0.3)) / 9, d < -14 ? (-14 - d) / 9 : d > 50 ? (d - 50) / 26 : 0) + (k - 0.5) * 1.3 + (f - 0.5) * 0.3, p = cl((0.85 - weg) / 0.5);
      z.h = (a - 0.5) * 7 + (k - 0.5) * 1.1 + (f - 0.5) * 0.8 - p * 1.1; z.m = d < 0 ? 1 : 0; z.m2 = 2; z.f = p * 0.92; z.v = (a - 0.5) * 0.42 + (k - 0.5) * 0.14 + (f - 0.5) * 0.3 + 0.03 + (sin((x * 0.5 + y) * 0.075) > 0 ? 0.025 : -0.025) + p * 0.05; z.z = 0;
    }, [WIESE, SAFT, ERDE], { amb: [1.02, 1.02, 0.94], lang: 26, sch: 0.4 });
    for (let i = 0; i < 7; i++) mist(g, h1(i, 3) * w, y0 + h1(i, 5) * (h - y0), 46, 30, '#f6f0a0', 0.2);
    for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h; if (abs(x - m) < TOR * A && abs(y - y0 - 15) < 45) continue; halm(g, x, y, 1.4 + r() * 2, -PI / 2 + (r() - 0.5) * 1.3, 0.34, r() < 0.5 ? 'rgba(28,72,22,0.5)' : 'rgba(224,236,130,0.55)'); }
    const frei = (x, y) => !(abs(x - m) < TOR * A * 1.3 && y > y0 - 26 && y < y0 + 64); for (let i = 0; i < 230; i++) { const x = r() * w, y = hinten + r() * (h - hinten); if (frei(x, y)) bueschel(g, x, y, 2.6 + r() * 3.2, r, ['#3e6e20', '#62982e', '#9cc44a', '#d2e070']); }
    for (const [u, v, k] of [[0.1, 0.2, '#ffffff'], [0.88, 0.14, '#ff8ab0'], [0.8, 0.42, '#ffffff'], [0.16, 0.55, '#ffc84a'], [0.9, 0.74, '#9ac0ff'], [0.3, 0.86, '#ffffff'], [0.62, 0.66, '#ffc84a'], [0.05, 0.9, '#ff8ab0']]) for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 17; blume(g, u * w + cos(a) * d, y0 + v * (h - y0) + sin(a) * d * 0.7, 1.7 + r() * 0.8, k, r); }
    // oben hinter dem Gatter: die Steine von Turffield und Bäume; Kronen ragen über den Rand
    const fe = K.BIOM.fest, baum = (x, y, v, f, k) => { g.save(); g.translate(x, y); g.scale(k, k); WALD.eicheS(g, v, 0.4); g.restore(); put(g, fe('heb' + v + f, S * k, z => WALD.eiche(z, v, f, 0, 0)), x, y, k, k); };
    for (const [u, v, k] of [[0.3, 0, 0.62], [0.66, 1, 0.55]]) { const x = u * w, y = hinten - 3; mist(g, x + 9, y + 1, 19, 6, '#183010', 0.7); put(g, fe('hem' + v, S * k, z => menhir(z, v)), x, y, k, k); }
    const n = Math.ceil(w / 40); for (let i = 0; i <= n; i++) { const u = i / n; if (abs(u - 0.3) < 0.09 || abs(u - 0.66) < 0.09) continue; baum(u * w, hinten - 1 - h1(i, 4) * 7, i % 2, [0, 1, 0, 2][i % 4], 0.62 + h1(i, 2) * 0.14); }
    for (let i = 0; i < w / 15; i++) { const x = i * 15 + h1(i, 9) * 8; put(g, fe('heu' + i % 2, S * 0.6, z => WALD.busch(z, i % 2, 0, false, 0)), x, hinten + 1 + h1(i, 6) * 3, 0.55, 0.55); }
    // Schatten des Zauns liegt auf der Wiese
    g.fillStyle = 'rgba(20,34,12,.34)'; for (const [a, b] of [[-6, m - TOR * A], [m + TOR * A, w + 6]]) { for (let x = a; x <= b + 1; x += 13) { g.beginPath(); g.moveTo(x - 1, y0); g.lineTo(x + 7, y0 + 3); g.lineTo(x + 8, y0 + 4.4); g.lineTo(x, y0 + 1.4); g.fill(); } g.fillRect(a + 4, y0 + 1.6, b - a, 1.6); }
    const dunkel = g.createRadialGradient(m, h * 0.5, h * 0.3, m, h * 0.5, h * 0.72); dunkel.addColorStop(0, 'rgba(10,26,8,0)'); dunkel.addColorStop(1, 'rgba(10,26,8,.34)'); g.fillStyle = dunkel; g.fillRect(0, 0, w, h);
    const zl = m - TOR * A + 4, zaun = zaunBild(zl, S, 3), zaun2 = zaunBild(zl, S, 8); return { bg: q, s, S, zl, zaun, zaun2, pl: pfostenBild(S, -1), pr: pfostenBild(S, 1) };
  }

  // ---- Teilchen und Worte ----
  const add = p => { if (L.length < (ruhig ? 50 : 190)) L.push({ t: 0, g: 0, d: 2, r: rnd() * TAU, w: (rnd() - 0.5) * 8, e: 0.6, vx: 0, vy: 0, ...p }); };
  const halme = (x, y, n, k = 1) => { for (let i = 0; i < n; i++) add({ k: 'halm', x: x + (rnd() - 0.5) * G.u * 0.6, y: y + (rnd() - 0.5) * G.u * 0.2, vx: (rnd() - 0.5) * G.u * 3 * k, vy: -G.u * (0.8 + rnd() * 1.6) * k, g: G.u * 6, z: G.u * (0.05 + rnd() * 0.05), c: ['#c8e060', '#7ab03a', '#4c8a2a'][i % 3] }); };
  const staub = (x, y, n, z = 1) => { for (let i = 0; i < n; i++) add({ k: 'staub', x: x + (rnd() - 0.5) * G.u * 0.5, y, vx: (rnd() - 0.5) * G.u, vy: -G.u * rnd() * 0.5, d: 3, z: G.u * (0.1 + rnd() * 0.12) * z, e: 0.5 + rnd() * 0.3 }); };
  const wolle = (x, y, n, s) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU; add({ k: 'wolle', x, y, vx: cos(a) * G.u * 2, vy: sin(a) * G.u * 1.5 - G.u, g: G.u * 1.2, d: 2.4, z: G.u * (0.06 + rnd() * 0.07), e: 0.9, c: s ? '#4a4660' : '#ffffff' }); } };
  const sterne = (x, y, n, C) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.4, v = G.u * (1.6 + rnd() * 2.6); add({ k: 'stern', x, y, vx: cos(a) * v, vy: sin(a) * v - G.u * 0.6, g: G.u * 2, d: 2, z: G.u * (0.09 + rnd() * 0.09), e: 0.7 + rnd() * 0.5, c: C[i % C.length] }); } };
  const wort = (s, x, y, col, gr = 1, e = 1) => TXT.push({ s, x, y, c: col, g: gr, e, t: 0 }), ring = (x, y, r, col, e = 0.5) => RI.push({ x, y, r, c: col, e, t: 0 });
  const zitter = p => { try { if (!o.auto()) navigator.vibrate?.(p); } catch { } };
  function sternPfad(r) { c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * PI / 5 - PI / 2, q = j % 2 ? r * 0.44 : r; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); }
  function teilchen(dt) {
    const { mist } = root.ArenaHD.kit;
    for (let i = L.length; i--;) { const p = L[i]; p.t += dt; if (p.t > p.e) { L[i] = L[L.length - 1]; L.pop(); continue; } p.vy += p.g * dt; const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; const q = p.t / p.e, a = min(1, (1 - q) * 2.4);
      if (p.k === 'staub') { mist(c, p.x, p.y, p.z * (1 + q * 1.8), p.z * (1 + q * 1.3), '#f0e2b0', a * 0.55); continue; } c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.fillStyle = p.c;
      if (p.k === 'wolle') { c.beginPath(); c.arc(0, 0, p.z, 0, TAU); c.arc(p.z * 0.9, p.z * 0.2, p.z * 0.75, 0, TAU); c.arc(-p.z * 0.8, p.z * 0.25, p.z * 0.7, 0, TAU); c.fill(); } else if (p.k === 'blitz') { c.rotate(p.r); c.strokeStyle = p.c; c.lineWidth = 2; c.beginPath(); c.moveTo(-p.z, 0); c.lineTo(-p.z * 0.2, -p.z * 0.5); c.lineTo(p.z * 0.1, p.z * 0.4); c.lineTo(p.z, -p.z * 0.1); c.stroke(); } else { c.rotate(p.r); if (p.k === 'stern') { sternPfad(p.z); c.fill(); } else c.fillRect(-p.z, -p.z * 0.2, p.z * 2, p.z * 0.4); } c.restore(); }
    RI = RI.filter(r => (r.t += dt) < r.e); for (const r of RI) { const q = r.t / r.e, a = r.r * (1 - (1 - q) ** 3); c.globalAlpha = (1 - q) * 0.9; c.strokeStyle = r.c; c.lineWidth = 6 * (1 - q) + 0.5; c.beginPath(); c.ellipse(r.x, r.y, a, a * 0.7, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
  }
  function worte(dt) { TXT = TXT.filter(w => (w.t += dt) < w.e); for (const w of TXT) { const q = w.t / w.e, s = 25 * w.g * min(1.15, max(0.8, HH / 760)), k = q < 0.14 ? 0.5 + q / 0.14 * 0.62 : 1.12 - min(0.12, (q - 0.14) * 1.4); c.save(); c.globalAlpha = min(1, (1 - q) * 4); c.font = 'italic 700 ' + s + 'px Kanit,"Archivo HUD",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const b = c.measureText(w.s).width / 2 + 10; c.translate(cl(w.x, b, W - b), w.y - q * 24); c.scale(k, k); c.rotate(-0.04); c.lineJoin = 'round'; c.strokeStyle = '#14200a'; c.lineWidth = s * 0.26; c.strokeText(w.s, 0, 0); c.fillStyle = w.c; c.fillText(w.s, 0, 0); c.restore(); } }

  // ---- Figuren ----
  const Z = 256, fig = (i, w) => { if (atlas.complete && atlas.naturalWidth) c.drawImage(atlas, i * Z, 0, Z, Z, -w / 2, -w / 2, w, w); };
  function malSchaf(m, dt) {
    const { mist, glow } = root.ArenaHD.kit, u = G.u, x = px(m.x), y = py(m.y), v = hyp(m.vx, m.vy), d = dr[m.i], w = u * 1.5; d.plopp = max(0, d.plopp - dt * 3.4);
    if (m.roll !== d.roll) { d.roll = m.roll; d.plopp = 1; if (!m.roll) d.a = 0; }
    const hop = m.roll ? abs(sin(m.t * 7 + m.i)) * 0.13 * min(1, v / 3) : m.drin && v > 0.2 ? abs(sin(m.t * 11)) * 0.16 : 0, sq = sin(d.plopp * PI) * 0.14; mist(c, x + u * 0.1, y + u * 0.34, u * (0.72 - hop), u * 0.26, '#14280a', 0.62);
    if (m.s) glow(c, x, y - u * 0.1, u * (0.95 + 0.08 * sin(T * 4)), '#b8a0ff', 0.5); // das schwarze glitzert
    c.save();
    if (m.roll) { d.a += (abs(m.vx) > 0.3 ? sign(m.vx) * v : m.dir * v) * dt * 1.9; c.translate(x, y - u * (0.16 + hop)); c.scale(1 + sq, 1 - sq); c.rotate(d.a); fig(m.s ? 4 : 1, w); if (v > 2.2 && rnd() < dt * 9) { halme(x, y + u * 0.35, 1, 0.6); staub(x, y + u * 0.35, 1, 0.8); } }
    else { const geht = v > 0.15, frisst = !geht && sin(m.t * 0.7 + m.i * 2) > 0.1; c.translate(x, y + u * 0.42); c.scale(-m.dir * (1 + sq), 1 - sq); c.rotate(geht ? sin(m.t * 12) * 0.05 : frisst ? -0.06 - abs(sin(m.t * 5)) * 0.05 : sin(m.t * 1.6 + m.i) * 0.015); c.scale(1, 1 + sin(m.t * 2.2 + m.i) * 0.014); c.translate(0, -w / 2 + w * 0.01 - hop * u); fig(m.s ? 3 : 0, w); }
    c.restore(); if (m.s && rnd() < dt * 5) add({ k: 'stern', x: x + (rnd() - 0.5) * u * 1.2, y: y - u * 0.2 + (rnd() - 0.5) * u, z: u * 0.1, e: 0.6, d: 0, w: 3, c: '#fff6c0' });
  }
  function malVoldi(dt) {
    const { mist, glow } = root.ArenaHD.kit, V = sp.V, u = G.u, r = V.st === 'rennt', x = px(V.x), y = py(V.y), w = u * 1.35, hop = r ? abs(sin(V.t * 15)) * 0.24 : V.st === 'achtung' ? abs(sin(V.t * 17)) * 0.12 : 0; mist(c, x, y + u * 0.42, u * (0.6 - hop * 0.5), u * 0.2, '#14280a', 0.65);
    if (r) { glow(c, x, y, u * 1.2, '#ffe04a', 0.5); if (rnd() < dt * 26) add({ k: 'blitz', x: x + (rnd() - 0.5) * u, y: y + (rnd() - 0.6) * u, z: u * 0.2, e: 0.22, c: rnd() < 0.5 ? '#fff6a0' : '#ffd21a' }); if (rnd() < dt * 22) staub(x - V.dir * u * 0.4, y + u * 0.4, 1, 1.2); }
    c.save(); c.translate(x, y + u * 0.48); c.scale(-V.dir, 1); c.rotate(r ? sin(V.t * 15) * 0.13 - 0.04 : sin(V.t * 7) * 0.02); c.scale(1, 1 + (r ? 0 : abs(sin(T * 6)) * 0.03)); c.translate(0, -w / 2 - hop * u); fig(2, w); c.restore();
    if (V.st === 'achtung') { const q = weich(V.t / 0.18), yy = y - u * 1.25; c.save(); c.translate(x, yy); c.scale(q, q); c.fillStyle = '#ffdf3a'; c.strokeStyle = '#2a1a04'; c.lineWidth = u * 0.1; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-u * 0.11, -u * 0.34); c.lineTo(u * 0.11, -u * 0.34); c.lineTo(u * 0.05, u * 0.08); c.lineTo(-u * 0.05, u * 0.08); c.closePath(); c.stroke(); c.fill(); c.beginPath(); c.arc(0, u * 0.24, u * 0.08, 0, TAU); c.stroke(); c.fill(); c.restore(); }
  }
  function malFinger(x, y, a = 1) { const u = G.u, { glow } = root.ArenaHD.kit; glow(c, x, y, u * 1.5, '#fff2a0', 0.3 * a); for (let i = 0; i < 3; i++) { const q = (T * 1.1 + i / 3) % 1; c.globalAlpha = (1 - q) * 0.75 * a; c.strokeStyle = '#fffbe0'; c.lineWidth = 3.5 * (1 - q) + 0.8; c.beginPath(); c.ellipse(x, y, u * (0.35 + q * 1.5), u * (0.35 + q * 1.5) * 0.82, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }

  function melde(k, d) {
    const u = G.u, x = d.x != null ? px(d.x) : 0, y = d.y != null ? py(d.y) : 0;
    if (k === 'drin') { const s = d.s, n = sp.n, voll = n % 4 === 0; sterne(x, y, s ? 24 : 9, s ? ['#d8c8ff', '#ffe07a', '#ffffff'] : ['#fff3a8', '#ffffff', '#ffd23a']); wolle(x, y, 5, s); ring(x, y, u * (s ? 3 : 1.5), s ? '#d0bcff' : '#fff2b0'); wort(s ? 'Das schwarze Wolly!' : String(n), x, y - u * 0.9, s ? '#e0d0ff' : '#ffe14a', s ? 1.15 : 1.2, s ? 1.6 : 0.8); if (voll) { wort(n === 12 ? 'Alle im Gatter!' : n + ' im Gatter!', W / 2, py(sp.H * 0.34), '#ffe14a', 1.45, 1.5); sterne(W / 2, py(sp.H * 0.34), 20, ['#fff3a8', '#ffd23a', '#ffffff']); } zitter(s || voll ? [30, 30, 60] : 18); anzeige(); }
    else if (k === 'wuff') { wort('Wuff!', x, y - u * 1.7, '#ffdf3a', 1, 0.8); zitter(20); } else if (k === 'rennt') { staub(x, y + u * 0.4, 8, 1.4); halme(x, y + u * 0.4, 8); }
    else if (k === 'schreck') { halme(x, y + u * 0.3, 4); wolle(x, y, 2, d.s); if (rnd() < 0.3) wort('Mäh!', x, y - u * 0.9, '#ffffff', 0.7, 0.7); } else if (k === 'zaun') { bebt = max(bebt, 0.12); staub(x, y - u * 0.2, 3); }
    else if (k === 'ende') { modus = 'aus'; endT = 0; el.classList.add('aus'); if (d.warum === 'zeit') wort('Zeit um!', W / 2, HH * 0.42, '#ffe9a8', 1.5, 1.7); zitter([80, 60, 80]); }
  }
  function anzeige() { if (!el) return; el.querySelectorAll('.heL i').forEach((e, i) => e.classList.toggle('da', i < sp.n)); el.querySelectorAll('.heL span').forEach((e, i) => e.classList.toggle('da', sp.n >= i * 4 + 4)); el.querySelector('.heL').setAttribute('aria-label', sp.n + ' von ' + N + ' Wolly im Gatter'); }

  function bild(dt) {
    const { mist, put } = root.ArenaHD.kit, u = G.u, s = B.s; bebt = max(0, bebt - dt); const b = ruhig ? 0 : bebt * 24; c.setTransform(Q, 0, 0, Q, Q * (rnd() - 0.5) * b, Q * (rnd() - 0.5) * b); c.globalAlpha = 1; c.drawImage(B.bg, 0, 0, W, HH);
    for (let i = 0; i < 2; i++) { const q = (T * 0.012 + i * 0.52) % 1; mist(c, W * (q * 2.2 - 0.6), HH * (0.3 + i * 0.42), W * 0.5, HH * 0.13, '#10300c', 0.3); } // Wolkenschatten
    if (modus === 'spiel' && sp.finger) malFinger(px(sp.finger.x), py(sp.finger.y));
    const D = [], yz = G.y0, legt = (q, x, f = 1) => { c.save(); c.translate(x, yz); c.scale(s * f, s); put(c, q, 0, 0); c.restore(); }; D.push([0, () => { legt(B.zaun, -4 * s); legt(B.zaun2, W - (B.zl - 4) * s); }], [0.02, () => { legt(B.pl, px(sp.B / 2 - TOR)); legt(B.pr, px(sp.B / 2 + TOR)); }]);
    for (const m of sp.M) D.push([m.y + 0.35, () => malSchaf(m, dt)]); D.push([sp.V.y + 0.4, () => malVoldi(dt)]); D.sort((a, b) => a[0] - b[0]); for (const [, f] of D) f();
    if (!ruhig) { c.save(); c.scale(s, s); for (let i = 0; i < 4; i++) { const a = T * (0.24 + i * 0.05) + i * 2; root.ArenaHD.kit.BIOM.WALD.falter(c, W / s * (0.5 + 0.42 * sin(a + i)), (yz + sp.H * u * (0.5 + 0.36 * cos(a * 0.8 + i * 2))) / s, T, i); } c.restore(); }
    teilchen(dt); c.setTransform(Q, 0, 0, Q, 0, 0);
    if (modus === 'spiel' && !tippt && !o.auto()) { const q = (T * 0.55) % 1, a = sin(q * PI), x = px(sp.B / 2), y = py(zw(sp.H * 0.93, sp.H * 0.62, weich(q))); malFinger(x, y, a); c.save(); c.globalAlpha = 0.95; c.font = 'italic 700 ' + min(25, W / 18.5) + 'px Kanit,"Archivo HUD",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#14200a'; c.lineWidth = 6; const t = 'Treib sie mit dem Finger ins Gatter!'; c.strokeText(t, W / 2, py(sp.H * 0.2)); c.fillStyle = '#fff6d0'; c.fillText(t, W / 2, py(sp.H * 0.2)); c.restore(); }
    worte(dt);
  }
  function weiter(dt) {
    T += dt; if (modus === 'spiel' && o.auto()) sp.pilot(dt, 0.3); if (modus !== 'aus') sp.schritt(dt); else { for (const m of sp.M) { m.roll = false; if (m.drin) sp.schaf(m, dt); else { m.vx = m.vy = 0; m.t += dt; } } if (sp.V.st === 'rennt') sp.V.st = 'hechelt'; }
    if (modus === 'spiel') { const v = (sp.zeit / ZEIT).toFixed(3); if (v !== zeitV) { zeitV = v; const e = el.querySelector('.heZ i'); e.style.transform = 'scaleX(' + v + ')'; e.classList.toggle('knapp', sp.zeit < 10); } }
    if (modus === 'aus' && (endT += dt) > (ruhig ? 1 : 1.9)) { modus = 'fertig'; const s = sp; o.fertig(s); if (!el) return; } bild(dt);
  }
  function runde(now) { if (!el) return; raf = requestAnimationFrame(runde); const dt = min(0.05, (now - letzt) / 1000 || 0); letzt = now; if (!document.hidden && !B.halt) weiter(dt); }
  function auf(e, opt) { // o: lohn [Bild, Bild, Bild], auto() = KI spielt, still() = ohne Bild, fertig(spiel)
    zu(); el = e; o = { auto: () => false, still: () => false, fertig() { }, lohn: ['', '', ''], ...opt }; ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; modus = 'ruhe'; T = endT = bebt = 0; L = []; TXT = []; RI = []; tippt = false; zeitV = ''; atlas = atlas || Object.assign(new Image(), { src: 'herde.webp' });
    el.className = ''; el.hidden = false; el.innerHTML = '<canvas aria-label="Die Weide mit den Wolly"></canvas><div class="heT"><span class="heZ" role="img" aria-label="Zeit"><i></i></span><span class="heL" role="img">' + o.lohn.map(b => '<span>' + '<i></i>'.repeat(4) + '<b>' + b + '</b></span>').join('') + '</span></div><button class="heX" data-he="ende">Beenden</button><button class="heKI" data-he="ki">KI spielt · Überspringen</button>';
    cv = el.querySelector('canvas'); c = cv.getContext('2d'); masse(); sp = new Spiel({ B: G.B, H: G.H, P: G.P, melde }); dr = sp.M.map(() => ({ a: 0, roll: false, plopp: 0 })); B = kulisse(); let id = null; anzeige();
    const ort = ev => { const b = cv.getBoundingClientRect(); sp.finger = { x: (ev.clientX - b.left) / G.u, y: (ev.clientY - b.top - G.y0) / G.u }; }, los = ev => { if (ev.pointerId === id) { id = null; if (sp) sp.finger = null; } };
    cv.onpointerdown = ev => { if (modus !== 'spiel' || o.auto() || id != null) return; id = ev.pointerId; tippt = true; try { cv.setPointerCapture(id); } catch { } ev.preventDefault(); ort(ev); }; cv.onpointermove = ev => { if (ev.pointerId === id && modus === 'spiel') ort(ev); }; cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = los;
    el.onclick = ev => { const b = ev.target.closest('[data-he]'); if (!b || modus !== 'spiel') return; if (b.dataset.he === 'ki') { sp.melde = () => { }; sp.schnell(0.3); } modus = 'aus'; sp.ende = true; sp.finger = null; endT = b.dataset.he === 'ki' ? 9 : 1.4; el.classList.add('aus'); };
    letzt = performance.now(); raf = requestAnimationFrame(runde);
  }
  function los() { if (!el || modus !== 'ruhe') return false; modus = 'spiel'; el.classList.add('spielt'); el.classList.toggle('ki', !!o.auto()); if (o.still()) { sp.melde = () => { }; sp.schnell(0.3); modus = 'aus'; endT = 9; } else sp.los(); return true; }
  function zu() { cancelAnimationFrame(raf); if (el) { el.hidden = true; el.className = ''; el.innerHTML = ''; el.onclick = null; } el = cv = c = o = sp = B = null; L = []; }
  let gr = 0; addEventListener('resize', () => { if (!el) return; clearTimeout(gr); gr = setTimeout(() => { if (!el || el.clientWidth === W && el.clientHeight === HH) return; const a = G; masse(); const X = G.B / sp.B, Y = G.H / sp.H; for (const q of [...sp.M, sp.V]) { q.x *= X; q.y *= q.y > 0 ? Y : G.P / a.P; if (q.zx != null) { q.zx *= X; q.zy *= Y; } } const n = new Spiel({ B: G.B, H: G.H, P: G.P }); sp.M.filter(m => m.drin).forEach(m => { m.platz = n.platz[sp.platz.indexOf(m.platz)]; }); Object.assign(sp, { B: G.B, H: G.H, P: G.P, platz: n.platz, finger: null }); B = kulisse(); }, 200); });
  Object.defineProperties(api, { an: { get: () => !!el }, modus: { get: () => el ? modus : '' }, spiel: { get: () => sp } });
  Object.assign(api, { auf, los, zu, _: { weiter, halt: v => { B.halt = v; }, px, py } });
})(typeof self !== 'undefined' ? self : this);
