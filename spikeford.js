// Spikeford (Galar, Wunsch von Jan). Vorbild: die Gasse in Schwert und Schild, in der die Arena unter freiem Himmel auf einem bemalten Basketballplatz steht, mit Bühne, Leuchtschrift und Maschendrahtzaun.
// Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-spikeford.js. Alles außer Koffer und Bühne ist punktgespiegelt um (108, 212). Keine Tiere. Ohne DOM, in Node testbar.
(function (root) {
  const hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75);
  const MX = 108, MY = 212, o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, ...a) => [o(x, y, ...a), o(MX * 2 - x, MY * 2 - y, ...a)];

  const FELD = [[16, 102], [200, 102], [224, 126], [224, 298], [200, 322], [16, 322], [-8, 298], [-8, 126]];
  // Takt: ein Schlag dauert SCHLAG Sekunden, jeder sechzehnte (alle 9,6 s) schickt eine Welle von der Bühne (QUELL) durch die Gasse, bei der Zugabe jeder vierte. Jan wollte die Wellen viel seltener
  const SCHLAG = 0.6, TAKTE = 16, ZUG_TAKTE = 4, QUELL = [108, 74], V = 270, WEIT = 340, BONUS_T = 2, JE_BOX = 0.05, ZUG_T = 5;
  const BOXEN = [[36, 140], [180, 140], [36, 284], [180, 284]], DUESEN = [[108, 158], [108, 266], [60, 194], [156, 230], [22, 212], [194, 212]];
  const PYRO_R = 15, PYRO_WARN = 1.2, PYRO_HIT = 0.07, PYRO_CD = 6, FB_R = 40, FB_CD = 10, FB_SLOW = 1.5, STUMM_T = 6, WAND_AB = 62, WAND_HIT = 0.03;
  const wegZu = (x, y) => hyp(x - QUELL[0], y - QUELL[1]);

  const arenen = () => ({
    spikeford: { n: 'Spikeford', em: '🎸', fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { p: FELD }, grass: [],
      haz: [[52, 244], [164, 180]].map(([x, y]) => ({ k: 'shallow', x, y, rx: 21, ry: 11, dps: 0, slow: true })),
      obst: [...BOXEN.map(([x, y], v) => o(x, y, 9, 'sbox', 90, { fix: true, boom: 'electric', small: true, v })), ...paar(72, 146, 9, 'sgitter', 150, { fix: true }), ...paar(6, 172, 6, 'sfeuer', 70, { boom: 'fire', small: true }), ...paar(8, 250, 6, 'stonne', 60, { loot: 'mix' }), ...paar(62, 304, 7, 'skiste', 50, { loot: 'power', low: true }),
        o(108, 128, 9, 'skoffer', 110, { secret: 'loot', only: ['dark', 'fighting', 'metal', 'electric'] })],
      ev: ['zugabe', 'pyro'], wx: { p: 0.3, k: ['rain', 'fog'] }, tags: 'Schallwellen im Takt, Boxen, Feuerfontänen',
      feat: ['Die Musik gibt den Takt vor. Etwa alle 10 Sekunden läuft eine Schallwelle von der Bühne durch die Gasse. Wen sie erreicht, der macht 2 Sekunden lang 20 % mehr Schaden.', 'Vier Boxen machen die Welle stark. Je zerstörter Box sinkt der Bonus um 5 Prozentpunkte. Eine zerstörte Box explodiert und lähmt, wer danebensteht.', 'Elektro lässt eine Box aufheulen: Gegner in der Nähe werden weggestoßen und verlangsamt. Wasser legt sie 6 Sekunden lang lahm.', 'Zugabe: 5 Sekunden lang kommen die Wellen viermal so schnell.', 'Feuer frei: Aus sechs Düsen im Boden schießen im Takt Funken, 7 % Schaden und Verbrennung. Feuer an einer Düse zündet sie sofort.', 'Wer gegen Zaun, Bühne oder Ketten gestoßen wird, prallt ab und erleidet 3 % Schaden.', 'Pfützen bremsen. Elektro lädt sie auf, Eis friert sie zu, Feuer macht Dampf daraus.', 'Feuertonnen explodieren. In Mülltonnen und Getränkekisten liegen Beeren.', 'Im Tourkoffer liegt ein Schatz (Unlicht, Kampf, Metall oder Elektro öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] }
  });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte außer den 20 % von Claude gesetzt ========
  class Spikeford {
    constructor(E) { this.E = E; this.S = E.sim; this.n = 0; this.wellen = []; this.zug = -99; this.duesen = DUESEN.map(([x, y], i) => ({ x, y, i, cd: -99 })); }
    boxen() { return this.S.rocks.filter(o => o.kind === 'sbox' && o.hp > 0); }
    laut() { const t = this.S.t; return this.boxen().filter(o => !(o.stumm > t)).length; } // so viele Boxen spielen gerade
    dmg(a) { return a && a.taktBis > this.S.t ? 1 + a.taktPlus : 1; }
    welle() { const n = this.laut(); if (!n) return; this.wellen.push({ t0: this.S.t, r: 0, n, hit: new Set() }); this.E.ev('welle', { x: QUELL[0], y: QUELL[1], n }); }
    touch(k, x, y, r, a) {
      const E = this.E, t = this.S.t; if (t < 0) return;
      if (k === 'electric' || k === 'water') for (const o of this.boxen()) { if (ell(o.x, o.y, x, y) > r + o.r + 4) continue;
        if (k === 'water') { if (!(o.stumm > t)) E.ev('stumm', { x: o.x, y: o.y }); o.stumm = t + STUMM_T; }
        else if (!(o.fbT > t) && !(o.stumm > t)) { o.fbT = t + FB_CD; o.fb0 = t; E.ev('heult', { x: o.x, y: o.y, r: FB_R }); for (const f of E.near(o.x, o.y, FB_R)) if (!a || E.foe(a, f)) { E.push(f, o.x, o.y, 22, a); f.st.slow = Math.max(f.st.slow || 0, t + FB_SLOW); } } }
      if (k === 'fire') for (const q of this.duesen) if (t > q.cd && ell(q.x, q.y, x, y) < r + 7) this.zuende(q, 0.45, a);
    }
    zuende(q, warn, a) { const E = this.E; q.cd = this.S.t + PYRO_CD; E.warn(q.x, q.y, PYRO_R, warn, 'pyro', H => { q.an = this.S.t; E.ev('pyro', { x: q.x, y: q.y, i: q.i }); for (const f of H) { if (a && !E.foe(a, f) || f.flyUntil > this.S.t) continue; E.hurt(f, PYRO_HIT, 'blast', a); if (f.alive) f.st.burn = { until: this.S.t + 2, src: a || null }; } }); }
    broken(o) { if (o.kind === 'sbox') this.E.ev('leiser', { x: o.x, y: o.y, n: this.laut() }); }
    event(k) { const t = this.S.t;
      if (k === 'zugabe') { if (this.laut()) { this.zug = t + ZUG_T; return true; } k = 'pyro'; }
      if (k === 'pyro') { const s = Math.ceil(t / SCHLAG) * SCHLAG; for (let i = 0; i < 6; i++) this.E.later(s + i * SCHLAG, () => { for (const q of this.duesen) if (q.i % 3 === i % 3 && (i < 3 || q.i >= 2)) this.zuende(q, PYRO_WARN); }); return true; }
      return false; }
    step(t) {
      const n = Math.floor(t / SCHLAG); if (n !== this.n) { this.n = n; if (n > 0) { if (n % (t < this.zug ? ZUG_TAKTE : TAKTE) === 0) this.welle(); else this.E.ev('schlag', { x: QUELL[0], y: QUELL[1] }); } }
      for (const w of this.wellen) { w.r = (t - w.t0) * V; for (const f of this.S.alive()) if (!w.hit.has(f) && wegZu(f.x, f.y) <= w.r) { w.hit.add(f); f.taktBis = t + BONUS_T; f.takt0 = t; f.taktPlus = w.n * JE_BOX; } }
      if (this.wellen.length) this.wellen = this.wellen.filter(w => w.r < WEIT);
    }
    // Wer mit Schwung an den Rand gestoßen wird, prallt einmal ab: Zaun links und rechts, oben die Bühne, unten die Ketten
    wand(f) { const kb = f.kb, t = this.S.t; if (!kb || kb.prall) return; let b = null, bd = 1.2; for (let i = 0; i < FELD.length; i++) { const [x0, y0] = FELD[i], [x1, y1] = FELD[(i + 1) % FELD.length], l = hyp(x1 - x0, y1 - y0), nx = (y1 - y0) / l, ny = -(x1 - x0) / l, d = -((f.x - x0) * nx + (f.y - y0) * ny); if (d < bd && kb.vx * nx + kb.vy * ny > WAND_AB) { bd = d; b = [nx, ny]; } }
      if (!b) return; const [nx, ny] = b, v = kb.vx * nx + kb.vy * ny; f.kb = { vx: (kb.vx - 2 * v * nx) * 0.75, vy: (kb.vy - 2 * v * ny) * 0.75, until: t + 0.2, src: kb.src, prall: true }; this.E.ev('zaun', { x: f.x, y: f.y, nx, ny, kraft: v }); if (!(f.zaunWeh > t)) { f.zaunWeh = t + 1.5; this.E.hurt(f, WAND_HIT, 'crash', kb.src); } }
    speed() { return 1; }
    steer() { return null; }
  }
  const TITEL = { zugabe: 'ZUGABE!', pyro: 'FEUER FREI!' };
  const api = { arenen, KLASSEN: { spikeford: Spikeford }, ids: ['spikeford'], TITEL, FARBEN: { zugabe: '#ff5ac0', pyro: '#ffb04a' }, FELD, SCHLAG, TAKTE, ZUG_TAKTE, QUELL, V, WEIT, BOXEN, DUESEN, PYRO_R, PYRO_WARN, ZUG_T, FB_R, FB_CD, STUMM_T, wegZu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Spikeford = api;
})(typeof self !== 'undefined' ? self : this);
