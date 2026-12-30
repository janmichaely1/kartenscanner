// Der alte Turm der Arena „Alter Wachturm“ als Bauwerk aus einzelnen Mauersteinen (Wunsch von Jan). Nur Regeln, ohne DOM, in Node testbar. Bild: arena-turm.js
// Jeder Stein hat eigene KP. Treffer lockern die Steine an der getroffenen Stelle, lose Steine fallen, prallen ab und kullern. Was nichts mehr unter sich hat, fällt nach.
// Nach jedem Schaden wird gerechnet, ob der Rest das Gewicht darüber noch trägt. Wenn nicht, wird das Mauerwerk an der schwächsten Stelle zerdrückt: Der Turm sackt dort in sich zusammen und neigt sich dabei zur geschwächten Seite, wie es echte alte Türme tun.
// Der Stand (stand()) geht in den Spielstand: Zerstörtes bleibt über alle Kämpfe eines Runs zerstört.
(function (root) {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // ---- Maße ---- Welt: X rechts, Y nach vorn, Z hoch, Fuß des Turms = 0. Im Bild: x = CX + X, y = CY + Y · SY − Z · SZ
  const CX = 108, CY = 250, SY = 0.52, SZ = 0.854, RK = 56, RY = 234; // RK, RY: Kreis, durch den niemand läuft
  const N = 24, K = 18, H = 9.8, HOCH = K * H, ZI = 12, ZH = 11, DS = 16, DR = 3, D0 = 46, DH = 38; // Steine je Ring, Ringe, Höhe eines Rings, Zinnen und ihre Höhe, Dach: Felder je Ring, Ringe, Halbmesser, Höhe
  const AD = 5, KD = 6; // Dicke der äußeren Schale und des Kerns
  const radius = z => { let r = 54 - 5 * cl((z - 30) / 125); if (z < 30) r += 10 * Math.pow(1 - Math.max(0, z) / 30, 1.7); if (z > HOCH - 21) r += 6 * cl((z - HOCH + 21) / 9); return r; };
  const HA = 8, HK = 54, HZ = 6, HD = 3; // KP: Schale, Kern, Zinne, Dachfeld. 1 KP = 1 % der mittleren max. KP aller Kämpfer
  const maxA = c => c < 2 ? HA * 1.8 : c === K - 1 ? HA * 0.8 : HA, maxK = c => c < 2 ? HK * 1.7 : HK;
  const winkel = (c, s) => (s + 0.5 + (c % 2) * 0.5) / N * TAU, stein = (a, z) => { const c = cl(Math.floor(z / H), 0, K - 1), s = Math.floor((((a / TAU * N - (c % 2) * 0.5) % N) + N) % N) % N; return c * N + s; };
  const unten = (c, s) => c % 2 ? [s, (s + 1) % N] : [(s + N - 1) % N, s]; // die beiden Steine darunter (halber Versatz)
  const COS = [], SIN = []; for (let c = 0; c < 2; c++) for (let s = 0; s < N; s++) { COS.push(cos(winkel(c, s))); SIN.push(sin(winkel(c, s))); }
  const TRAG = 3.5, WANK = 1.7, G = 150, SACK = 104, FLUCHT = 0.35; // so viel mehr Druck als am heilen Turm hält das Mauerwerk aus; Sekunden, die er wankt; Schwerkraft; so schnell sackt er zusammen; so lange nach dem Bruch weichen Pokémon aus
  const RAUS = 11; // je so viel Wucht (in % der mittleren KP) bricht ein Stein mehr sofort heraus
  const MACHT = { ab: 16, voll: 32, mal: 2.2 }, macht = u => 1 + (MACHT.mal - 1) * cl((u - MACHT.ab) / (MACHT.voll - MACHT.ab)); // besonders starke Treffer (Wucht über ab, das ist etwa jeder sechste) schlagen deutlich mehr heraus, ab voll mal so viel
  const FREI = { mal: 3.6, trag: 1.7, alt: 0.5 }; // Free for all: ein einzelner Kampf. Der Turm ist schon rissig, nimmt mehr Schaden und trägt weniger, damit er auch dort einstürzen kann
  const ART = { fighting: 1.3, metal: 1.2, dragon: 1.1, normal: 1, psychic: 1, ice: 0.95, water: 0.9, dark: 0.9, fire: 0.8, electric: 0.85, grass: 0.8, fairy: 0.8 }; // wie gut ein Typ Mauerwerk zusetzt
  const wuerfel = q => () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const Z36 = '0123456789abcdefghijklmnopqrstuvwxyz';

  // ---- See hinter dem Turm: Er reicht bis an den Waldrand, hinter dem Turm läuft also niemand. Die Wiese liegt wie ein U um Turm und See. Links und rechts gleich ----
  const HALB = [[108, 40], [128, 40.6], [145, 44], [158, 52], [168, 65], [176, 84], [181, 106], [184, 130], [184, 154], [181, 176], [176, 196], [171, 214], [167, 232]], SEE = [...HALB, ...HALB.slice(1).reverse().map(([x, y]) => [216 - x, y])], S0 = 38, S1 = 233; // S0, S1: oberer und unterer Rand
  const imPoly = (P, x, y) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
  const RASTER = new Uint8Array(220 * 200), imSee = (x, y) => { if (!(y > S0 && y < S1 && x > 0 && x < 219)) return false; const i = (y - S0 + 1 | 0) * 220 + (x | 0); return (RASTER[i] || (RASTER[i] = imPoly(SEE, (x | 0) + 0.5, (y | 0) + 0.5) ? 2 : 1)) === 2; }; // wird sehr oft gefragt: je Bildpunkt gemerkt
  const UFER = []; for (let i = 0; i < SEE.length; i++) { const [a, b] = SEE[i], [c, d] = SEE[(i + 1) % SEE.length], l = hyp(c - a, d - b); if ((b > S1 - 2 && d > S1 - 2) || (b < 57 && d < 57)) continue; /* unter dem Turm und oben am Wald steht niemand */ for (let q = 0; q < l; q += 3) { const x = a + (c - a) * q / l + (d - b) / l * 3, y = b + (d - b) * q / l - (c - a) / l * 3; if (!imSee(x, y) && hyp(x - CX, (y - RY) / 0.75) > RK + 9) UFER.push([x, y]); } }
  const ufer = (x, y) => { if (!imSee(x, y)) return [x, y]; let b = null, bd = 1e9; for (const p of UFER) { const d = hyp(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p; } } return b; };

  // ---- Sturz ---- L = Höhe des Teils über der Bruchstelle. Dort wird die Mauer zerdrückt: Der Teil sinkt immer schneller (P: Weg) und neigt sich dabei (W: Winkel). Schritte zu 1/60 s
  function sturz(c, oben) { const L = oben - c * H, k = 1.5 * G / L, W = [], P = []; let f = 0.05, w = 0.13, d = 0, v = 0; for (let i = 0; i < 400; i++) { W.push(f); P.push(d); if (d >= L * cos(f)) break; w += k * sin(f) / 60; f += w / 60; v += SACK * cl(0.25 + i / 26) / 60; d += v / 60; } return { L, W, P, dauer: (P.length - 1) / 60 }; }
  // Stück in der Höhe h über der Bruchstelle: Wann erreicht es die Trümmer, wo liegt es danach? Mit dem Schwung aus der Neigung rutscht es noch ein Stück weiter
  function landung(c, h, F) { let i = 0; const n = F.P.length - 1; while (i < n && F.P[i] < h * cos(F.W[i])) i++; const f = F.W[i], u = i ? (F.W[i] - F.W[i - 1]) * 60 : 0.13, t = Math.sqrt(2 * Math.max(2, c * H * 0.5) / G); return { d: h * sin(f) + h * u * cos(f) * 0.42 * Math.min(1, t + 0.4), t: i / 60 + t * 0.6, i }; }

  // Trümmerfeld: wo jeder Stein des umgestürzten Teils liegt und wann er aufschlägt. Gleiche Zahlen, gleiches Feld: So sieht es auch in späteren Kämpfen genauso aus
  const FELD = new Map(); function feld(f) {
    const key = [f.th, f.c, f.seed, f.oben].join('|'); let L = FELD.get(key); if (L) return L; L = []; const r = wuerfel(f.seed + 5), F = sturz(f.c, f.oben * H), ct = cos(f.th), st = sin(f.th);
    const lege = (h, quer, e, o) => { const l = landung(f.c, h, F), g = hyp(l.d + e, quer), m = 60 + r() * 14; let d = l.d + e; if (g < m) { const k = m / Math.max(8, g); d = Math.max(-20, d) * k; quer *= k; } const x = CX + ct * d - st * quer, y = CY + (st * d + ct * quer) * SY; L.push({ x, y, t: Math.max(0.12, l.t + r() * 0.16), ab: l.i / 60, h, quer, e, w: r() * TAU, i: Math.floor(r() * 100), nass: imSee(x, y), ...o }); };
    for (let c = f.c; c < f.oben; c++) for (let s = 0; s < N; s++) { const a = winkel(c, s) - f.th, R = radius((c + 0.5) * H), gr = r() < 0.4; lege((c + 0.5 - f.c) * H, R * sin(a) * (1 + r() * 0.3) + (r() - 0.5) * 12, R * cos(a) * 0.7 + (r() - 0.5) * 14, { c, s, k: r() < 0.35 ? 3 : 0, r: gr ? 3.8 + r() * 2.6 : 1.9 + r() * 1.8 }); }
    if (f.oben >= K) { for (let j = 0; j < 46; j++) lege(HOCH + r() * DH * 0.7 - f.c * H, (r() - 0.5) * 92, (r() - 0.5) * 46, { k: 2, r: 1.8 + r() * 1.3 }); for (let j = 0; j < 9; j++) lege((r() * 0.7 + 0.3) * (HOCH - f.c * H), (r() - 0.5) * 80, (r() - 0.5) * 40, { k: 4, r: 8 + r() * 7 }); } // Ziegel und Balken
    L.sort((a, b) => a.y - b.y); FELD.set(key, L); if (FELD.size > 6) FELD.delete(FELD.keys().next().value); return L;
  }

  const anP = (P, i) => { const n = P.length - 1, j = Math.min(n, Math.floor(i)); return j >= n ? P[n] : P[j] + (P[j + 1] - P[j]) * (i - j); };

  class Turm {
    // z: Stand aus dem Spielstand oder null (dann alt, aber noch fest)
    constructor(E, z) {
      this.E = E; this.S = E.sim; this.A = new Float32Array(N * K); this.B = new Float32Array(N * K); this.Z = new Float32Array(ZI); this.D = new Float32Array(DS * DR); this.steine = []; this.liegt = []; this.faelle = []; this.stk = []; this.fall = null; this.log = []; this.warte = []; this.pruef = false; this.last = 0; this.ruf = 0; this.wackel = -9; this.hitA = Math.PI / 2;
      if (z && z.a && z.a.length === N * K) this.lesen(z); else { this.neu(); if (!this.S.teams) for (const L of [this.A, this.B]) for (let i = 0; i < L.length; i++) L[i] *= FREI.alt; }
      this.S.turm = this; this.fels = this.S.rocks.find(o => o.kind === 'turm'); this.stellen();
    }
    // ein alter Turm: ein paar Risse, zwei Zinnen und einige Ziegel fehlen schon
    neu() {
      const r = wuerfel(77); for (let c = 0; c < K; c++) for (let s = 0; s < N; s++) { const i = c * N + s, q = r(); this.A[i] = maxA(c) * (q < 0.09 ? 0.55 : 1); this.B[i] = maxK(c); }
      for (const [a, z] of [[1.02, 104], [2.2, 152], [0.35, 62], [2.75, 46]]) this.A[stein(a, z)] = 0; this.Z.fill(HZ); this.Z[1] = this.Z[4] = 0; this.Z[3] = HZ * 0.5; this.D.fill(HD); for (const [s, g] of [[2, 0], [2, 1], [3, 1], [6, 0], [1, 2], [2, 2], [10, 1]]) this.D[g * DS + s] = 0;
    }
    lesen(z) {
      for (let c = 0, i = 0; c < K; c++) for (let s = 0; s < N; s++, i++) { const v = Z36.indexOf(z.a[i]); this.A[i] = Math.floor(v / 6) / 5 * maxA(c); this.B[i] = v % 6 / 5 * maxK(c); }
      for (let i = 0; i < ZI; i++) this.Z[i] = (+z.z[i] || 0) / 5 * HZ; for (let i = 0; i < DS * DR; i++) this.D[i] = z.d[i] === '1' ? HD : 0;
      this.liegt = (z.s || []).map(q => ({ x: q[0], y: q[1], r: q[2] / 2, k: q[3], i: q[4] || 0 })); this.faelle = (z.f || []).map(q => ({ th: q[0], c: q[1], seed: q[2], oben: q[3] })); this.stk = (z.b || []).map(q => ({ x: q[0], y: q[1], v: q[2] }));
    }
    // Stand für den Spielstand. Kippt er bei Kampfende gerade, liegt er danach
    stand() {
      if (this.fall) this.fertig(true); for (const w of this.warte) this.weg(w); this.warte = []; const q = (v, m) => v > 0 ? Math.max(1, Math.min(5, Math.round(v / m * 5))) : 0; let a = ''; for (let c = 0, i = 0; c < K; c++) for (let s = 0; s < N; s++, i++) a += Z36[q(this.A[i], maxA(c)) * 6 + q(this.B[i], maxK(c))];
      const L = [...this.liegt, ...this.steine.filter(s => !imSee(s.x, s.y))].slice(-70), da = this.S.rocks;
      return { a, z: [...this.Z].map(v => q(v, HZ)).join(''), d: [...this.D].map(v => v > 0 ? 1 : 0).join(''), s: L.map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.r * 2), s.k, s.i % 100]), f: this.faelle.map(f => [Math.round(f.th * 100) / 100, f.c, f.seed, f.oben]), b: this.stk.filter(b => !b.o || (b.o.hp > 0 && da.includes(b.o))).map(b => [Math.round(b.x), Math.round(b.y), b.v]) };
    }
    get oben() { for (let c = K - 1; c >= 0; c--) { let n = 0; for (let s = 0; s < N; s++) if (this.B[c * N + s] > 0 || this.A[c * N + s] > 0) n++; if (n > N * 0.3) return c + 1; } return 0; } // stehende Ringe
    get steht() { return this.oben > 5; } // sonst nur noch ein Stumpf: Geschosse fliegen darüber
    // Hindernis in der Mitte und große Brocken an den Stand anpassen
    stellen() {
      const o = this.fels, S = this.S; if (o) { const st = this.steht; o.low = !st; o.stop = st; o.hp = st ? 1 : 0; o.maxHp = 1; o.until = Infinity; }
      for (const b of this.stk) if (!b.o) { b.o = { x: b.x, y: b.y, r: 9, kind: 'turmstk', hp: 120, maxHp: 120, v: b.v, fix: true, t0: -9, until: Infinity, obst: true }; S.rocks.push(b.o); }
    }

    // ---- Treffer ---- a Richtung (vom Turm aus), z Höhe, u Wucht in % der mittleren KP
    // Jeder spürbare Treffer schlägt sofort Steine heraus, genau an der Einschlagstelle. Was von der Wucht übrig ist, lockert die Steine ringsum
    // stark: eine besonders mächtige Attacke, auch die Brocken aus dem Kern sind dann groß
    treffer(a, z, u, src, stark) {
      const S = this.S, rnd = S.rnd, t = S.t, los = []; if (!this.steht) return los; [a, z] = this.stelle(a, z); this.hitA = a; const rho = Math.min(28, 6 + 2 * Math.sqrt(u)), R = radius(z), L = []; let W = 0, frei = u < 2 ? 0 : 1 + Math.floor(u / RAUS); this.wackel = t; this.wucht = u;
      const nb = i => { const c = Math.floor(i / N), s = i % N; let n = 0; if (!(this.A[c * N + (s + 1) % N] > 0)) n++; if (!(this.A[c * N + (s + N - 1) % N] > 0)) n++; if (c < K - 1 && !(this.A[i + N] > 0)) n++; if (c && !(this.A[i - N] > 0)) n++; return n; };
      for (let c = Math.max(0, Math.floor((z - rho) / H)); c < K && c * H < z + rho; c++) for (let s = 0; s < N; s++) { let d = winkel(c, s) - a; d -= Math.round(d / TAU) * TAU; const e = hyp(d * R, (c + 0.5) * H - z); if (e < rho) { const w = Math.pow(1 - e / rho, 1.4); L.push([c * N + s, w, e]); W += w; } }
      L.sort((p, q) => p[2] - q[2]); for (const [i, w] of L) { const c = Math.floor(i / N); let d = u * w / W * (1 + 0.3 * nb(i)) * (0.65 + rnd() * 0.7); // am Rand eines Lochs sitzt ein Stein schon lockerer
        if (this.A[i] > 0) { if (frei > 0 && c) { frei--; this.A[i] = 0; } else this.A[i] -= d; this.log.push(i); if (this.A[i] > 0) continue; d = -this.A[i]; this.A[i] = 0; los.push({ k: 'a', i, src }); }
        if (this.B[i] > 0) { this.B[i] -= d * 0.85; this.log.push(i); if (this.B[i] <= 0) { this.B[i] = 0; los.push({ k: 'b', i, src }); } } }
      for (let j = 0, n = Math.min(frei, stark ? 4 : 1); j < L.length && n > 0; j++) { const i = L[j][0]; if (this.B[i] > 0 && !(this.A[i] > 0)) { n--; los.push({ k: 'b', i, src, br: stark ? 3 : 1.8 }); } } // ist die Schale dort schon weg, brechen Brocken aus dem Füllmauerwerk
      if (z > HOCH - 8) for (let i = 0; i < ZI; i++) { let d = (i + 0.5) / ZI * TAU - a; d -= Math.round(d / TAU) * TAU; if (this.Z[i] > 0 && Math.abs(d) < 0.55) { this.Z[i] -= u * (0.7 - Math.abs(d)); this.log.push(-1 - i); if (this.Z[i] <= 0) { this.Z[i] = 0; los.push({ k: 'z', i, src }); } } }
      const los2 = (k, i, d) => { if (!this.warte.some(w => w.k === k && w.i === i)) this.warte.push({ k, i, at: t + d, src }); }; // die Erschütterung läuft durch den Turm: Ziegel und lockere Steine weiter oben folgen einen Moment später
      if (rnd() < u / 60 || z > HOCH - 8) { const V = [...this.D.keys()].filter(i => this.D[i] > 0); if (V.length) los2('d', V[Math.floor(rnd() * V.length)], 0.12 + rnd() * 0.2); }
      if (rnd() < u / 45) { let b = -1, bq = 9; for (let j = 0; j < 4; j++) { const i = (5 + Math.floor(rnd() * (K - 5))) * N + Math.floor(rnd() * N), q = this.A[i] > 0 ? this.A[i] / maxA(Math.floor(i / N)) - 0.25 * nb(i) - 0.3 * sin(winkel(Math.floor(i / N), i % N)) : 9; if (q < bq) { bq = q; b = i; } } if (b >= 0) los2('a', b, 0.2 + rnd() * 0.4); }
      for (const l of los) this.stein(l, u, true); this.pruef = true; return los;
    }
    // Ist dort schon ein Loch, trifft es den nächsten stehenden Stein: So wird ein Loch an den Rändern größer
    stelle(a, z) {
      let b = null, bd = 1e9; for (let c = 0; c < K; c++) for (let s = 0; s < N; s++) { const i = c * N + s; if (!(this.A[i] > 0) && !(this.B[i] > 0)) continue; let d = winkel(c, s) - a; d -= Math.round(d / TAU) * TAU; const e = hyp(d * 52, (c + 0.5) * H - z); if (e < bd) { bd = e; b = [winkel(c, s), (c + 0.5) * H]; } }
      return b && bd > 10 ? b : [a, z];
    }
    // ein Stein löst sich: fliegt nach außen, fällt, prallt ab und rollt
    stein(l, u = 8, wucht = false) {
      const rnd = this.S.rnd, d = l.k === 'd', z = l.k === 'z', c = Math.floor(l.i / N), a = d ? (l.i % DS + 0.5) / DS * TAU : z ? (l.i + 0.5) / ZI * TAU : winkel(c, l.i % N), ring = Math.floor(l.i / DS), h = d ? HOCH + 4 + ring * DH / DR : z ? HOCH + ZH / 2 : (c + 0.5) * H, R = d ? D0 * (1 - (ring + 0.5) / DR) + 4 : radius(h) + (l.k === 'b' ? -6 : 1), v = wucht ? 22 + rnd() * 22 + Math.min(34, u * 1.1) : 8 + rnd() * 12, q = (rnd() - 0.5) * (wucht ? 34 : 14);
      const n = l.k === 'd' ? 3 : 1; for (let j = 0; j < n; j++) { const b = a + (n > 1 ? (j - 1) * 0.16 : 0), e = j ? 0.7 + rnd() * 0.6 : 1; this.steine.push({ x: CX + cos(b) * R, y: CY + sin(b) * R * SY, z: h, vx: (cos(b) * v - sin(b) * q) * e, vy: (sin(b) * v + cos(b) * q) * SY * e, vz: wucht ? 10 + rnd() * 30 : rnd() * 8, r: d ? 2.4 : z ? 5.4 : l.br ? l.br + rnd() * 0.8 : l.k === 'b' ? 3.4 + rnd() * 1.2 : 4.2 + rnd() * 1.2, k: d ? 2 : z ? 1 : l.k === 'b' ? 3 : 0, w: rnd() * TAU, i: Math.floor(rnd() * 100), src: l.src || null, t0: this.S.t }); }
    }
    weg(l) { if (l.k === 'a') this.A[l.i] = 0; else if (l.k === 'b') this.B[l.i] = 0; else if (l.k === 'z') { this.Z[l.i] = 0; this.log.push(-1 - l.i); return; } else { this.D[l.i] = 0; this.log.push(-101 - l.i); return; } this.log.push(l.i); }

    // ---- Statik ----
    // Was nichts mehr unter sich hat, fällt nach (mit kurzer Verzögerung, so rutscht es nach und nach)
    stuetzen() {
      const t = this.S.t, da = (k, i) => this.warte.some(w => w.k === k && w.i === i), los = (k, i, d) => { if (!da(k, i)) this.warte.push({ k, i, at: t + d }); }, A = this.A, B = this.B;
      for (let c = 1; c < K; c++) for (let s = 0; s < N; s++) { const i = c * N + s, [p, q] = unten(c, s), u = (c - 1) * N, d = 0.12 + this.S.rnd() * 0.3; if (A[i] > 0 && !(A[u + p] > 0) && !(A[u + q] > 0) && !(B[i] > 0)) los('a', i, d); if (B[i] > 0 && !(B[u + p] > 0) && !(B[u + q] > 0) && !(A[u + p] > 0) && !(A[u + q] > 0)) los('b', i, d); }
      const o = (K - 1) * N; for (let i = 0; i < ZI; i++) if (this.Z[i] > 0) { const s = Math.round(((i + 0.5) / ZI * N - 0.5)) % N; if (!(A[o + s] > 0) && !(B[o + s] > 0)) los('z', i, 0.1); }
      for (let i = 0; i < DS; i++) { const s = Math.round((i + 0.5) / DS * N - 0.5) % N; if (!(B[o + s] > 0) && !(B[o + (s + 1) % N] > 0)) for (let g = 0; g < DR; g++) if (this.D[g * DS + i] > 0) los('d', g * DS + i, 0.1 + g * 0.1); }
    }
    // Druck an jedem Ring: Gewicht darüber, geteilt durch das, was noch trägt, dazu die Schieflage. Rückgabe: höchste Last (1 = bricht), Ring, Richtung
    statik() {
      let W = 0, mx = 0, my = 0, r = { q: 0, c: -1, th: 0 }; for (let i = 0; i < DS * DR; i++) if (this.D[i] > 0) W += 0.1; for (let i = 0; i < ZI; i++) if (this.Z[i] > 0) W += 0.5; const ganz = N * (K - 1) + 11;
      for (let c = K - 1; c >= 0; c--) {
        let F = 0, gx = 0, gy = 0, M = 0, X = 0, Y = 0; for (let s = 0; s < N; s++) { const i = c * N + s, j = c % 2 * N + s, a = this.A[i], b = this.B[i], f = (a > 0 ? 0.45 * (0.4 + 0.6 * a / maxA(c)) : 0) + (b > 0 ? 0.55 * (0.4 + 0.6 * b / maxK(c)) : 0), m = (a > 0 ? 0.45 : 0) + (b > 0 ? 0.55 : 0); F += f; gx += f * COS[j]; gy += f * SIN[j]; M += m; X += m * COS[j]; Y += m * SIN[j]; }
        if (W > 6 && c < K - 1) { if (F < 1.5) { r = { q: 9, c, th: this.hitA }; } else { const ex = mx / W - gx / F, ey = my / W - gy / F, e = hyp(ex, ey), q = W / ganz * N / F * (1 + 2 * e) / ((this.S.teams ? TRAG : FREI.trag) * (c < 2 ? 1.25 : 1)); if (q > r.q) r = { q, c, th: e > 0.04 ? Math.atan2(ey, ex) : this.hitA }; } }
        W += M; mx += X; my += Y;
      }
      return r;
    }

    // ---- je Rechenschritt ----
    step(dt, t, al) {
      if (this.warte.length) { let n = 0; this.warte = this.warte.filter(w => { if (w.at > t) return true; const da = w.k === 'a' ? this.A[w.i] : w.k === 'b' ? this.B[w.i] : w.k === 'z' ? this.Z[w.i] : this.D[w.i]; if (da > 0) { this.weg(w); this.stein(w, 4); n++; } return false; }); if (n) this.pruef = true; }
      if (this.pruef) { this.pruef = false; if (!this.fall && this.steht) { this.stuetzen(); const s = this.statik(); this.last = s.q; if (s.q >= 1) this.kippen(s); else if (s.q > 0.72 && !this.ruf) { this.ruf = 1; this.E.ev('turmriss', { x: CX, y: CY }); } } }
      if (this.steine.length) this.rollen(dt, t, al); if (this.fall) this.fallen(t, al);
    }
    rollen(dt, t, al) {
      const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, E = this.E;
      for (const s of this.steine) for (let j = 0; j < n && !s.aus; j++) {
        if (s.z > 0 || s.vz > 0) { s.vz -= G * h; s.z += s.vz * h; }
        s.x += s.vx * h; s.y += s.vy * h; const X = s.x - CX, Y = (s.y - CY) / SY, d = hyp(X, Y) || 1, R = (this.oben * H > s.z ? radius(s.z) : 0) + s.r * 0.6; if (d < R) { const nx = X / d, ny = Y / d, v = s.vx * nx + s.vy / SY * ny; s.x = CX + nx * R; s.y = CY + ny * R * SY; if (v < 14) { s.vx += nx * (14 - v); s.vy += ny * (14 - v) * SY; } } // prallt an der Mauer und an der Schräge des Sockels ab
        if (s.z <= 0) { s.z = 0; if (imSee(s.x, s.y)) { s.aus = true; E.ev('turmplatsch', { x: s.x, y: s.y, r: s.r }); break; }
          if (s.vz < -30) { E.ev('turmauf', { x: s.x, y: s.y, r: s.r, w: -s.vz, k: s.k }); s.vz *= s.k === 2 ? -0.18 : -0.3; s.vx *= 0.8; s.vy *= 0.8; if (s.k === 2 && s.r > 2) { s.r *= 0.8; } } else { s.vz = 0; const v = hyp(s.vx, s.vy / SY), w = Math.max(0, v - (s.k === 2 ? 90 : 34) * h); if (v > 0) { s.vx *= w / v; s.vy *= w / v; } if (w < 2) { s.aus = true; this.ruhen(s); break; } } }
        s.w += hyp(s.vx, s.vy) * h / s.r * (s.vx < 0 ? -1 : 1);
        const v = hyp(s.vx, s.vy / SY, s.z > 0 ? s.vz * 0.6 : 0); if (s.z < 22 && v > 16 && s.r > 2.6) for (const f of al) if (f.alive && !(s.traf && s.traf.has(f)) && hyp(f.x - s.x, (f.y - s.y) / 0.75) < s.r + 8 && !(f.flyUntil > t) && !(t - f.turmT < 2) && !(t - f.steinT < 1.5)) { (s.traf = s.traf || new Set()).add(f); f.steinT = t; E.ev('turmtrifft', { x: f.x, y: f.y }); E.hurt(f, Math.min(0.07, s.r * v / 7000 + 0.012), 'rockfall', s.src); if (f.alive && !f.kb) { const l = hyp(f.x - s.x, f.y - s.y) || 1; this.S.knock(f, (f.x - s.x) / l, (f.y - s.y) / l, 10, null); } s.vx *= 0.4; s.vy *= 0.4; }
      }
      this.steine = this.steine.filter(s => !s.aus);
    }
    ruhen(s) { if (s.r < 2.7 && s.k === 3 && this.liegt.length > 40) return; this.liegt.push({ x: s.x, y: s.y, r: s.r, k: s.k, i: s.i, w: s.w }); if (this.liegt.length > 70) this.liegt.shift(); }

    // ---- Einsturz ----
    kippen(s) {
      const t = this.S.t, oben = this.oben * H, P = sturz(s.c, oben), hz = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(q => landung(s.c, P.L * q, P)); this.fall = { c: s.c, th: s.th, oben, L: P.L, P: P.P, W: P.W, dauer: P.dauer, t0: t, tB: t + WANK, hz, seed: Math.floor(this.S.rnd() * 1e6), traf: new Set(), st: 'wankt', schub: 0, brock: 0 };
      this.warte = []; this.E.ev('turmwankt', { x: CX, y: CY, th: s.th, c: s.c });
    }
    get neigung() { const f = this.fall; if (!f) return 0; const t = this.S.t; if (t < f.tB) { const q = (t - f.t0) / WANK; return 0.05 * q * q * q; } return anP(f.W, (t - f.tB) * 60); }
    get sack() { const f = this.fall; return f && this.S.t > f.tB ? anP(f.P, (this.S.t - f.tB) * 60) : 0; } // so weit ist er schon in sich zusammengesackt
    // Entfernung längs der Fallrichtung und quer dazu
    lage(x, y, th = this.fall.th) { const X = x - CX, Y = (y - CY) / SY; return [X * cos(th) + Y * sin(th), -X * sin(th) + Y * cos(th)]; }
    get weite() { return this.fall.hz[this.fall.hz.length - 1].d + 10; }
    fallen(t, al) {
      const f = this.fall, E = this.E, S = this.S;
      if (f.st === 'wankt') { // an der Bruchstelle platzen schon Steine aus der Mauer, zum Ende hin immer mehr
        if (t < f.tB) { const q = (t - f.t0) / WANK; if (f.brock < q * q * 9) { f.brock++; const L = []; for (let c = Math.max(1, f.c - 1); c <= Math.min(K - 1, f.c + 2); c++) for (let s = 0; s < N; s++) if (this.A[c * N + s] > 0 && cos(winkel(c, s) - f.th) > 0.1) L.push(c * N + s); if (L.length) { const l = { k: 'a', i: L[Math.floor(S.rnd() * L.length)], src: null }; this.weg(l); this.stein(l, 10 + q * 16, true); E.ev('turmplatzt', { x: CX, y: CY, i: l.i }); } } }
        else { f.st = 'bricht'; E.ev('turmbricht', { x: CX, y: CY, th: f.th }); } }
      if (f.st !== 'bricht') return; if (f.schub < 4 && t >= f.tB + 0.06 + f.schub * f.dauer * 0.27) this.streuen(f, f.schub++);
      if (!f.flucht && t >= f.tB + FLUCHT) { f.flucht = true; const W = this.weite; for (let d = 52; d < W + 8; d += 22) E.danger.push({ x: CX + cos(f.th) * d, y: CY + sin(f.th) * d * SY, r: 40, t0: t, t1: f.tB + f.hz[f.hz.length - 1].t + 0.2, kind: 'turm' }); } // erst jetzt laufen sie los, nicht jeder schafft es
      const zeit = d => { const L = f.hz; if (d <= L[0].d) return L[0].t; for (let i = 1; i < L.length; i++) if (d <= L[i].d) return L[i - 1].t + (L[i].t - L[i - 1].t) * (d - L[i - 1].d) / (L[i].d - L[i - 1].d); return L[L.length - 1].t; };
      const fr = t - f.tB; for (const g of al) { if (!g.alive || f.traf.has(g)) continue; const [d, q] = this.lage(g.x, g.y), Q = Math.abs(q); if (d < 10 || d > this.weite + 26 || Q > 92 || fr < zeit(d)) continue; f.traf.add(g); if (g.flyUntil > t) continue; g.turmT = t; // wen der Turm trifft, den treffen nicht auch noch die einzelnen Steine
        const mitte = Q < 46 && d < this.weite, rand = Q < 66 && d < this.weite + 8, s = q < 0 ? -1 : 1, ux = cos(f.th) * 0.45 - sin(f.th) * s, uy = (sin(f.th) * 0.45 + cos(f.th) * s) * 0.75, l = hyp(ux, uy) || 1; // zur Seite weg, etwas mit in Fallrichtung
        if (mitte || rand) { E.ev('turmschlag', { x: g.x, y: g.y, voll: mitte }); E.hurt(g, mitte ? 0.4 : 0.18, 'rockfall', null); if (!g.alive) continue; S.knock(g, ux / l, uy / l, mitte ? 96 : 56, null); if (g.kb && mitte) g.kb.fling = Math.max(1, Math.round(g.maxHp * 0.05)); if (!S.magOn(g)) { g.st.stun = Math.max(g.st.stun || 0, t + (mitte ? 1.2 : 0.5)); g.dash = null; } }
        else { E.ev('turmdruck', { x: g.x, y: g.y }); S.knock(g, ux / l, uy / l, 22, null); } } // Druckwelle: nur Rückstoß
      for (const o of [...S.rocks]) if (o.hp > 0 && o.kind !== 'turm' && o.kind !== 'turmstk' && !f.traf.has(o)) { const [d, q] = this.lage(o.x, o.y); if (d < 30 || d > this.weite || Math.abs(q) > 46 || fr < zeit(d)) continue; f.traf.add(o); S.hitObst(o, 999, null, 'fighting'); } // Bäume und Felsen darunter
      if (!f.welle) { const [x, y] = [CX + cos(f.th) * 70, CY + sin(f.th) * 70 * SY]; if (imSee(x, y) && fr > zeit(70)) { f.welle = true; E.ev('turmwelle', { x, y: Math.max(140, y) }); for (const g of al) if (g.alive && !(g.flyUntil > t)) { const [a, b] = ufernah(g.x, g.y); if (a > 44) continue; const l = hyp(g.x - b[0], g.y - b[1]) || 1; E.ev('splash', { x: g.x, y: g.y }); g.st.burn = null; E.hurt(g, 0.05, 'lake', null); if (g.alive) { g.st.slow = Math.max(g.st.slow || 0, t + 2); S.knock(g, (g.x - CX) / (hyp(g.x - CX, g.y - 170) || 1), (g.y - 170) / (hyp(g.x - CX, g.y - 170) || 1), 34, null); } } } }
      if (fr > f.hz[f.hz.length - 1].t + 0.1) this.fertig();
    }
    // Beim Zusammensacken spritzen Steine aus der zerdrückten Mauer nach allen Seiten, die meisten in Fallrichtung, und kullern weiter als der Rest
    streuen(f, k) { const rnd = this.S.rnd, n = 5 + Math.round(f.L / 40), z = Math.max(4, f.c * H * 0.8); for (let j = 0; j < n; j++) { const a = f.th + (rnd() + rnd() - 1) * 2.1, R = radius(z) + 2, v = 38 + rnd() * 54 + k * 9; this.steine.push({ x: CX + cos(a) * R, y: CY + sin(a) * R * SY, z: z + rnd() * (14 + k * 7), vx: cos(a) * v, vy: sin(a) * v * SY, vz: 14 + rnd() * 48, r: 3 + rnd() * 2.6, k: k > 1 && rnd() < 0.35 ? 2 : rnd() < 0.5 ? 0 : 3, w: rnd() * TAU, i: Math.floor(rnd() * 100), src: null, t0: this.S.t }); } }
    // Mauerwerk, das nach dem Sturz noch steht (auch das Bild braucht es schon während des Kippens)
    rest(f) {
      const r = wuerfel(f.seed), A = Float32Array.from(this.A), B = Float32Array.from(this.B); for (let c = 0; c < K; c++) for (let s = 0; s < N; s++) { const i = c * N + s, e = cos(winkel(c, s) - f.th), rand = (f.c <= 8 ? Math.min(f.c, 3.2) : f.c - 1) - (e + 1) * 0.8 + (r() - 0.3) * 1.5; if (c > rand && c >= 1) { A[i] = 0; B[i] = 0; } else if (c > rand - 1.2) { if (r() < 0.45) A[i] = 0; else A[i] *= 0.6; } }
      return { A, B };
    }
    // Danach: Was über der Bruchstelle war, liegt am Boden. Der Rest ist ein Stumpf mit ausgefranstem Rand, in Fallrichtung niedriger
    fertig(sofort) {
      const f = this.fall, S = this.S, tief = f.c <= 8, R = this.rest(f); this.fall = null; this.D.fill(0); this.Z.fill(0); this.A.set(R.A); this.B.set(R.B);
      this.log.push(1e6); this.faelle.push({ th: f.th, c: f.c, seed: f.seed, oben: Math.round(f.oben / H) }); this.last = 0; this.ruf = 0;
      if (tief) for (const [d, q, v] of [[84, -10, 0], [122, 12, 1]]) { const x = CX + cos(f.th) * d - sin(f.th) * q, y = CY + (sin(f.th) * d + cos(f.th) * q) * SY, A = S.arena.feet.p, x0 = A[0][0] + 26, x1 = A[1][0] - 26; if (x < x0 || x > x1 || y < A[0][1] + 24 || y > A[2][1] - 24 || ufernah(x, y)[0] < 24 || imSee(x, y) || hyp(x - CX, (y - RY) / 0.75) < RK + 27 || S.rocks.some(o => o.kind !== 'turm' && hyp(o.x - x, (o.y - y) / 0.75) < o.r + 27)) continue; this.stk.push({ x, y, v }); }
      this.stellen(); if (sofort) return; this.E.ev('turmliegt', { x: CX, y: CY, th: f.th });
      for (let j = 0; j < 2; j++) { const d = 66 + S.rnd() * 60, a = f.th + (S.rnd() - 0.5) * 0.7; this.E.drop('mix', ...ufer(CX + cos(a) * d, CY + sin(a) * d * SY)); } // im Turm lagen Vorräte
    }

    // ---- Anschluss an den Kampf ----
    // Treffer eines Angriffs. S.hitP = Stelle des Einschlags (halt, imWeg oder Mitte einer Fläche), sonst zählt die Richtung des Angreifers
    schaden(d, a, k) {
      if (!this.steht || (this.fall && this.fall.st !== 'wankt')) return; const S = this.S, t = S.t; if (!this.ref) { const L = S.slots.filter(Boolean); this.ref = L.reduce((s, f) => s + f.maxHp, 0) / Math.max(1, L.length) || 100; }
      let p = S.hitP && S.hitP.t === t ? S.hitP : a, w, z; if (p && p.z != null && p.t === t) { w = p.a; z = p.z + (S.rnd() - 0.5) * 6; } else { const b = p && hyp(p.x - CX, p.y - RY) > 20 ? p : a && hyp(a.x - CX, a.y - RY) > 20 ? a : null; w = b ? Math.atan2((b.y - RY) / 0.75, b.x - CX) + (S.rnd() - 0.5) * 0.16 : S.rnd() * TAU; z = k === 'electric' && S.rnd() < 0.4 ? HOCH * (0.7 + S.rnd() * 0.3) : 11 + S.rnd() * 16; } // Flächen und Nahkämpfer treffen die Mauer dort, wo sie ihr am nächsten sind
      const v = d / this.ref * 100 * (ART[k] || 1), u = Math.min(110, v * macht(v) * (S.teams ? 1 : FREI.mal)); z = cl(z, 2, HOCH + 6); const los = this.treffer(w, z, u, a, v > (MACHT.ab + MACHT.voll) / 2), R = radius(Math.min(z, HOCH)); this.ab = (this.ab || 0) + u; this.E.ev('turmtreffer', { x: CX + cos(w) * R, y: CY + sin(w) * R * SY, z, u, n: los.length, k, a: w });
    }
    // Weggeschleudert und gegen den Turm gekracht: auch das lockert Steine
    prall(f) { if (!this.steht || hyp(f.x - CX, (f.y - RY) / 0.75) > RK + 11) return; this.S.hitP = { x: f.x, y: f.y, t: this.S.t, a: Math.atan2((f.y - RY) / 0.75, f.x - CX), z: 8 }; this.schaden(this.ref ? this.ref * 0.08 : 0, f, null); this.S.hitP = null; }
    dicht() { return this.steht && !(this.fall && this.fall.st === 'bricht'); }
    // Von hinten gesehen verdeckt der Turm die Bahn: Es trifft dort, wo das Geschoss auf den Umriss stößt (Dach, Zinnen, obere Mauer)
    umriss(x, y, w) { const q = Math.abs(x - CX); if (q > 60) return null; const z = (CY + sin(w) * 50 * SY - y) / SZ; let da = false; if (z >= HOCH) { for (let i = 0; i < DS * DR && !da; i++) da = this.D[i] > 0; return da && z < HOCH + DH * (1 - q / D0) ? { a: w, z } : null; } return z > 0 && q < radius(z) ? { a: w, z } : null; }
    // Wo eine Linie auf den Turm trifft (null = gar nicht). q = Anteil der Strecke, x und y = Ende im Bild, a und z = Stelle an der Mauer
    halt(ax, ay, bx, by) {
      if (!this.dicht()) return null; const dx = bx - ax, dy = (by - ay) / 0.75, ox = ax - CX, oy = (ay - RY) / 0.75, r = RK - 3, A = dx * dx + dy * dy, B = ox * dx + oy * dy, C = ox * ox + oy * oy - r * r, D = B * B - A * C; if (A < 1 || D < 0 || C < 0) return null; const q = (-B - Math.sqrt(D)) / A; if (!(q > 0 && q < 1)) return null;
      const w = Math.atan2(oy + dy * q, ox + dx * q); if (sin(w) < -0.35) for (let j = 1; j <= 40; j++) { const e = q * j / 40, x = ax + (bx - ax) * e, y = ay + (by - ay) * e, h = this.umriss(x, y, w); if (h) return { ...h, q: e, x, y, t: this.S.t }; }
      const z = 11 + Math.pow(this.S.rnd(), 1.5) * 66, R = radius(z); return { a: w, z, q, x: CX + cos(w) * R, y: CY + sin(w) * R * SY - z * SZ + 10, t: this.S.t };
    }
    // frei fliegende Kugel: berührt sie an dieser Stelle den Turm?
    imWeg(x, y, uy) { if (!this.dicht()) return null; const w = Math.atan2((y - RY) / 0.75, x - CX), h = uy > 0.15 && y < RY - 24 ? this.umriss(x, y, -Math.PI / 2 + (x - CX) / 60) : hyp(x - CX, (y - RY) / 0.75) < RK + 1 ? { a: w, z: 6 + this.S.rnd() * 26 } : null; if (h) h.t = this.S.t; return h; }
  }
  const ufernah = (x, y) => { let b = UFER[0], bd = 1e9; for (const p of UFER) { const d = hyp(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p; } } return [bd, b]; };

  const api = { Turm, CX, CY, SY, SZ, RK, RY, N, K, H, HOCH, ZI, ZH, DS, DR, D0, DH, AD, KD, radius, winkel, stein, unten, maxA, maxK, HZ, HD, SEE, imSee, ufer, UFER, WANK, G, SACK, landung, sturz, feld, wuerfel, FREI, MACHT, macht };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Turm = api;
})(typeof self !== 'undefined' ? self : this);
