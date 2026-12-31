/* Safari-Zone (Event für Kanto, Wunsch von Jan, 31.12.2026): kleines Wurfspiel im hohen Gras.
   Safari.Spiel = Regeln und Bewegung ohne Bild (läuft auch in Node, für Prüfung und KI), Safari.auf(el, o) = Bild und Bedienung über den ganzen Bildschirm.
   Gemalt mit den Bausteinen der Arenen (Bau, rausch, WALD): gleicher Stil, keine Tiere außer den Pokémon-Karten.
   Maße: 1 = Breite einer Karte in der vordersten Reihe. z = Entfernung (1 vorn, 2,7 hinten), h = Höhe über dem Boden, r = Ort quer von −1 (linker Rand) bis 1.
   Prüfen: node tools/safari-pruefen.js */
(function (root) {
  'use strict';
  const { sin, cos, abs, PI, min, max, hypot: hyp, floor: fl, round } = Math, TAU = PI * 2;
  const cl = (v, a = 0, b = 1) => max(a, min(b, v)), weich = q => { q = cl(q); return q * q * (3 - 2 * q); }, zw = (a, b, q) => a + (b - a) * q;

  // ======== Regeln ========
  const KUGEL = 6, KOEDER = 2, STEIN = 2, ZEIT = 75, REIHEN = [1, 1.28, 1.65, 2.1, 2.7], KH = 88 / 63, GRAS = 0.88, ZUGLEICH = 2;
  const FANG = [0.72, 0.68, 0.6, 0.5, 0.38, 0.28]; // Fangchance je Seltenheit (0 = häufig … 5 = Goldrahmen), dazu Wurf, Köder und Stein
  const MUL = { perfekt: 1.4, super: 1.15, treffer: 1, sprung: 1.25, koeder: 0.8, stein: 1.7 }, FANG_MAX = 0.95, FLIEHT = 0.25;
  const PH = { sog: 0.6, fall: 0.5, wackel: 0.72, ende: 1.15 }; // Ablauf nach einem Treffer in Sekunden
  // Trampelpfad durchs Gras: Mitte und halbe Breite je Entfernung (in r). Wo er liegt, ist kein hohes Gras, dort sind die Pokémon ganz zu sehen
  const PFAD = [[0.6, 0.02, 0.5], [1, 0.2, 0.32], [1.28, -0.46, 0.24], [1.65, 0.32, 0.22], [2.1, -0.3, 0.2], [2.7, 0.44, 0.19], [3.6, 0.1, 0.16], [9, 0.05, 0.1]];
  function pfad(z) { let i = 0; while (i < PFAD.length - 2 && z > PFAD[i + 1][0]) i++; const a = PFAD[i], b = PFAD[i + 1], q = weich((z - a[0]) / (b[0] - a[0])); return [zw(a[1], b[1], q), zw(a[2], b[2], q)]; }
  const deckung = (r, z) => { const [m, w] = pfad(z); return weich((abs(r - m) - w) / 0.09); }; // 1 = im hohen Gras, 0 = auf dem Pfad
  const reiheBei = z => REIHEN.reduce((a, b, i) => abs(b - z) < abs(REIHEN[a] - z) ? i : a, 0);

  class Spiel {
    // o: mons [{ t: Seltenheit 0–5, st: undefined | 'weg' | 'da' }], kugel, koeder, stein, zeit, rnd, breit = halbe Breite des Felds vorn, gold = Goldzähne liegen im Gras, melde(art, daten)
    constructor(o) {
      Object.assign(this, { kugel: KUGEL, koeder: KOEDER, stein: STEIN, zeit: ZEIT, breit: 1.47, rnd: Math.random, melde: () => { }, gold: false }, o);
      this.t = 0; this.flug = null; this.fang = null; this.lock = null; this.ende = false; this.aus = 0; this.naechst = 0.6;
      this.M = this.mons.map((m, i) => ({ i, tier: cl(m.t | 0, 0, 5), st: m.st === 'da' ? 'gefangen' : m.st === 'weg' ? 'weg' : 'wartet', x: 0, z: 2, h: -KH, vx: 0, dir: 1, t: 0, T: 1, zorn: 0, bleibt: 0, kipp: 0 }));
      this.zahn = this.gold ? { t0: 14 + this.rnd() * 30, z: REIHEN[fl(this.rnd() * 3)], r: 0, da: false } : null;
      if (this.zahn) { let r; do r = this.rnd() * 1.5 - 0.75; while (deckung(r, this.zahn.z) < 0.9); this.zahn.r = r; }
    }
    halb(z) { return this.breit * z; }
    r(x, z) { return x / this.halb(z); }
    rand(z) { return this.halb(z) - 0.42; }
    // Höhe der Karte über dem Boden, wenn sie sich duckt (im Gras tief, auf dem Pfad ganz oben)
    geduckt(x, z) { return -(KH - GRAS * 0.72) * deckung(this.r(x, z), z); }
    sicht(m) { return max(GRAS * 0.8 * deckung(this.r(m.x, m.z), m.z), m.h, 0); } // ab dieser Höhe ist die Karte zu sehen
    frei(m) { return ['raus', 'sprung', 'lauf', 'iss', 'gras', 'flucht'].includes(m.st) && m.h + KH - this.sicht(m) > 0.28; }
    aktiv() { return this.M.filter(m => !['wartet', 'weg', 'gefangen'].includes(m.st)); }
    setz(m, st, T, x) { Object.assign(m, { st, t: 0, T, h0: m.h, x0: m.x, z0: m.z }, x); }
    kommt(m) {
      const i = fl(this.rnd() * REIHEN.length), z = REIHEN[i], s = this.rnd() < 0.5 ? -1 : 1; m.z = z; m.x = s * (this.halb(z) + 0.5); m.h = -KH; m.dir = -s; m.bleibt = (m.tier > 3 ? 19 : 24) + this.rnd() * 5;
      this.setz(m, 'gras', 2, { zx: -s * -1 * this.rand(z) * (0.2 + this.rnd() * 0.6) }); m.tempo = 1.5; this.melde('kommt', { m });
    }
    weiter(m) { // was es als Nächstes tut
      const q = this.rnd(), wild = m.zorn > 0 ? 1.35 : 1, flink = (1 + m.tier * 0.06) * wild;
      if (this.lock && this.lock.da && !m.satt && m.st !== 'iss' && abs(this.lock.z - m.z) < 0.9) { const s = m.x < this.lock.x ? -1 : 1; m.zz = this.lock.z; m.zuKoeder = true; return this.setz(m, 'gras', 2, { zx: cl(this.lock.x + s * 0.62, -this.rand(m.zz), this.rand(m.zz)) }), m.tempo = 2.6; }
      if (m.st === 'gras' && q < 0.5) return this.setz(m, 'raus', (1.5 + this.rnd() * 1.1) / wild);
      if (q < 0.78) { const i = cl(reiheBei(m.z) + [-1, 0, 1][fl(this.rnd() * 3)], 0, REIHEN.length - 1), z = REIHEN[i], x = cl(m.x * z / m.z + (this.rnd() < 0.5 ? -1 : 1) * (0.7 + this.rnd() * 0.9), -this.rand(z), this.rand(z)); this.setz(m, 'sprung', (0.95 + 0.12 * abs(i - reiheBei(m.z0 || m.z))) / (1 + (flink - 1) * 0.5), { zx: x, zz: z }); m.dir = Math.sign(x / z - m.x / m.z) || 1; return this.melde('ab', { m }); }
      if (q < 0.9) { m.dir = m.x > 0 ? -1 : 1; return this.setz(m, 'lauf', 1.5 / (1 + (flink - 1) * 0.4)); }
      const ziel = cl(m.x + (this.rnd() - 0.5) * 3, -this.rand(m.z), this.rand(m.z)); m.tempo = (0.8 + this.rnd() * 0.6) * flink; this.setz(m, 'gras', 2, { zx: ziel });
    }
    flieht(m) { m.dir = m.x > 0 ? 1 : -1; this.setz(m, 'flucht', 1.6); this.melde('flieht', { m }); }
    // wirft: art 'kugel' | 'koeder' | 'stein', Ziel x, h, z
    wirf(art, x, h, z) {
      if (this.flug || this.fang || this.ende || !(this[art] > 0)) return false; this[art]--; z = cl(z, 0.85, 3); if (art === 'koeder') { z = REIHEN[reiheBei(z)]; h = 0; }
      this.flug = { art, t: 0, T: 0.42 + z * 0.17, x0: 0, h0: 0.18, z0: 0.66, x: 0, h: 0.18, z: 0.66, zx: x, zh: max(0, h), zz: z, bogen: 0.45 + z * 0.24 }; this.melde('wurf', { art }); return true;
    }
    bahn(f, q) { return { x: zw(f.x0, f.zx, q), h: zw(f.h0, f.zh, q) + 4 * f.bogen * q * (1 - q), z: zw(f.z0, f.zz, q) }; }
    chance(m, wurf, luft) { return min(FANG_MAX, FANG[m.tier] * MUL[wurf] * (luft ? MUL.sprung : 1) * (m.st === 'iss' ? MUL.koeder : 1) * (m.zorn > 0 ? MUL.stein : 1)); }
    trifft(m, f) {
      if (f.art === 'stein') { m.zorn = 8; m.bleibt = min(m.bleibt, 7.5); m.satt = true; m.schlag = this.t; this.melde('stein', { m, x: f.x, h: f.h, z: f.z }); if (m.st === 'iss' || m.st === 'raus') m.t = max(m.t, m.T - 0.35); return; }
      const lo = this.sicht(m), mitte = (lo + m.h + KH) / 2, d = hyp((f.x - m.x) / 0.5, (f.h - mitte) / max(0.35, (m.h + KH - lo) / 2)), wurf = d < 0.34 ? 'perfekt' : d < 0.72 ? 'super' : 'treffer', luft = m.st === 'sprung' && m.h > 0.1, p = this.chance(m, wurf, luft), da = this.rnd() < p;
      this.fang = { m, wurf, luft, p, da, n: da ? 3 : 1 + fl(this.rnd() * 2), i: 0, t: 0, ph: 'sog', x: f.x, h: f.h, z: f.z, h0: f.h, mh: m.h, mx: m.x }; if (da) m.fest = true; m.st = 'ball'; this.melde('treffer', this.fang);
    }
    fangLauf(dt) {
      const g = this.fang, m = g.m; g.t += dt; if (g.t < PH[g.ph]) return; g.t -= PH[g.ph];
      if (g.ph === 'sog') { g.ph = 'fall'; this.melde('zu', g); } else if (g.ph === 'fall') { g.ph = 'wackel'; g.i = 0; g.t = 0; this.melde('wackel', g); }
      else if (g.ph === 'wackel') {
        if (++g.i < g.n) return this.melde('wackel', g); g.ph = 'ende'; g.t = 0;
        if (g.da) { m.st = 'gefangen'; this.melde('gefangen', g); } else { this.melde('frei', g); m.x = g.x; m.z = g.z; m.h = 0; m.zorn = max(m.zorn, 3); }
      }
      else { this.fang = null; if (!g.da) { if (this.rnd() < FLIEHT) this.flieht(m); else { m.bleibt = max(m.bleibt, 5); const z = REIHEN[reiheBei(m.z)]; this.setz(m, 'sprung', 0.8, { zx: cl(m.x + (this.rnd() < 0.5 ? -1 : 1) * 0.9, -this.rand(z), this.rand(z)), zz: z }); } } }
    }
    lauf(m, dt) {
      m.t += dt; if (m.zorn > 0) m.zorn -= dt; const q = m.t / m.T, D = this.geduckt(m.x, m.z);
      if (m.st !== 'flucht') m.bleibt -= dt;
      if (m.st === 'gras') {
        if (m.zz && abs(m.zz - m.z) > 0.01) { const z = m.z + Math.sign(m.zz - m.z) * min(abs(m.zz - m.z), dt * 0.7); m.x *= z / m.z; m.z = z; } else m.zz = 0;
        const d = m.zx - m.x, v = m.tempo * dt; m.dir = d < 0 ? -1 : 1; m.x += Math.sign(d) * min(abs(d), v); m.h += (D + abs(sin(m.t * 9)) * 0.06 - m.h) * min(1, dt * 12);
        if (abs(d) < 0.02 && !m.zz) { if (m.zuKoeder) { m.zuKoeder = false; if (this.lock && this.lock.da) { m.dir = m.x < this.lock.x ? 1 : -1; m.satt = true; this.melde('iss', { m }); return this.setz(m, 'iss', 5); } } if (m.bleibt <= 0) return this.flieht(m); this.weiter(m); }
      } else if (m.st === 'raus') { const auf = weich(m.t / 0.22) * (1 - weich((m.t - m.T + 0.24) / 0.24)), hoch = -0.2 * deckung(this.r(m.x, m.z), m.z); m.h = zw(D, hoch, auf) + sin(m.t * 5) * 0.02; if (q >= 1) { if (m.bleibt <= 0) return this.flieht(m); this.weiter(m); } }
      else if (m.st === 'iss') { m.h += ((-0.12 * deckung(this.r(m.x, m.z), m.z)) + abs(sin(m.t * 7)) * 0.07 - m.h) * min(1, dt * 10); if (q >= 1 || !this.lock) { this.setz(m, 'gras', 2, { zx: cl(m.x - m.dir * 1.2, -this.rand(m.z), this.rand(m.z)) }); m.tempo = 1.2; m.bleibt = max(m.bleibt, 6); } }
      else if (m.st === 'sprung') { const p = min(1, q); m.z = zw(m.z0, m.zz, p); m.x = zw(m.x0, m.zx, p); m.h = zw(m.h0, this.geduckt(m.zx, m.zz), p) + 4 * 1.55 * p * (1 - p); if (q >= 1) { m.zz = 0; this.melde('auf', { m }); this.setz(m, 'gras', 2, { zx: m.x + (this.rnd() - 0.5) * 0.6 }); m.zx = cl(m.zx, -this.rand(m.z), this.rand(m.z)); m.tempo = 1; } }
      else if (m.st === 'lauf') { m.x += m.dir * 1.75 * dt; m.h = abs(sin(m.t * 8.4)) * 0.42 - 0.05 * deckung(this.r(m.x, m.z), m.z); if (abs(m.x) > this.rand(m.z)) m.dir *= -1; if (q >= 1 && m.h < 0.08) { this.setz(m, 'gras', 2, { zx: m.x }); m.tempo = 1; } }
      else if (m.st === 'flucht') { m.x += m.dir * 3.1 * dt; m.h = abs(sin(m.t * 9)) * 0.5; if (abs(m.x) > this.halb(m.z) + 0.8) { m.st = 'weg'; this.melde('weg', { m }); } }
    }
    schritt(dt) {
      if (this.ende) return; this.t += dt; const f = this.flug;
      if (this.fang) { this.fangLauf(dt); return; } // solange die Kugel wackelt, steht alles andere still, auch die Uhr
      this.zeit = max(0, this.zeit - dt);
      if (f) { f.t += dt; const vor = f.z, q = min(1, f.t / f.T); Object.assign(f, this.bahn(f, q)); f.q = q;
        if (f.art !== 'koeder') for (const m of this.M) if (this.frei(m) && m.z >= vor - 0.03 && m.z <= f.z + 0.03 && abs(f.x - m.x) < 0.58 && f.h > this.sicht(m) - 0.1 && f.h < m.h + KH + 0.1) { this.flug = null; this.trifft(m, f); break; }
        if (this.flug && q >= 1) { this.flug = null; if (f.art === 'koeder') { this.lock = { x: f.x, z: f.z, t: 0, da: true }; this.melde('koeder', { x: f.x, z: f.z }); for (const m of this.aktiv()) if (m.st === 'gras' && !m.satt) this.weiter(m); } else this.melde('daneben', { art: f.art, x: f.x, z: f.z, h: f.h }); } }
      if (this.fang) return;
      if (this.lock) { this.lock.t += dt; if (this.lock.t > 7) this.lock = null; }
      for (const m of this.aktiv()) this.lauf(m, dt);
      this.naechst -= dt; const W = this.M.filter(m => m.st === 'wartet');
      if (W.length && this.naechst <= 0 && this.aktiv().length < ZUGLEICH) { this.kommt(W[0]); this.naechst = 3.2; }
      const Z = this.zahn; if (Z && !Z.fertig) { Z.da = this.t > Z.t0 && this.t < Z.t0 + 10; if (this.t > Z.t0 + 10) Z.fertig = true; }
      const vorbei = !this.zeit ? 'zeit' : !this.kugel ? 'kugel' : !W.length && !this.aktiv().length ? 'leer' : '';
      if (vorbei && !this.flug) { this.aus += dt; if (this.aus > 0.9 || vorbei === 'zeit') { this.ende = true; this.warum = vorbei; this.melde('ende', { warum: vorbei }); } }
    }
    nimmZahn() { const Z = this.zahn; if (!Z || !Z.da || Z.fertig) return false; Z.da = false; Z.fertig = Z.hat = true; this.melde('zahn', { z: Z.z, x: Z.r * this.halb(Z.z) }); return true; }
    gefangen() { return this.M.filter(m => m.st === 'gefangen').map(m => m.i); }
    // Ort in s Sekunden (zum Vorhalten der KI)
    gleich(m, s) { const c = { ...m }, zufall = this.rnd, melde = this.melde; this.rnd = () => 0.5; this.melde = () => { }; for (let t = 0; t < s && c.st === m.st; t += 1 / 30) this.lauf(c, 1 / 30); this.rnd = zufall; this.melde = melde; return c; }
    // Mitspieler für KI, Film und Prüfung: g = Treffsicherheit (0 = genau)
    pilot(dt, g = 0.16) {
      if (this.flug || this.fang || this.ende) return null; this.pause = (this.pause ?? 1.4) - dt; if (this.pause > 0) return null;
      if (this.zahn?.da) { this.nimmZahn(); this.pause = 0.6; return null; }
      const L = this.M.filter(m => this.frei(m) && m.st !== 'flucht' && !(m.st === 'gras' && !m.zorn)).sort((a, b) => b.tier - a.tier || a.z - b.z), n = () => (this.rnd() + this.rnd() - 1) * 2 * g;
      for (const m of L) { const T = 0.42 + m.z * 0.17, c = this.gleich(m, T); if (!this.frei(c) || abs(c.z - m.z) > 0.9) continue; if (m.tier >= 3 && !m.zorn && this.stein && this.rnd() < 0.5) { this.pause = 0.9; return { art: 'stein', x: c.x + n(), h: (this.sicht(c) + c.h + KH) / 2, z: c.z }; } this.pause = 0.7 + this.rnd() * 0.5; return { art: 'kugel', x: c.x + n(), h: (this.sicht(c) + c.h + KH) / 2 + n() * 0.6, z: c.z }; }
      if (!L.length && !this.lock && this.koeder && this.aktiv().some(m => !m.satt) && this.rnd() < 0.02) { this.pause = 1.2; const z = this.aktiv().find(m => !m.satt).z; return { art: 'koeder', x: (this.rnd() - 0.5) * 1.2, h: 0, z }; }
      return null;
    }
    // ohne Bild bis zum Ende spielen
    schnell(g) { for (let i = 0; i < 9000 && !this.ende; i++) { const w = this.pilot(1 / 30, g); if (w) this.wirf(w.art, w.x, w.h, w.z); this.schritt(1 / 30); } return this; }
  }

  const api = { Spiel, KUGEL, KOEDER, STEIN, ZEIT, REIHEN, KH, GRAS, FANG, MUL, PH, pfad, deckung };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Safari = api;
})(typeof self !== 'undefined' ? self : this);
