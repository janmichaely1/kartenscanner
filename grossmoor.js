// Großmoor (Sinnoh, Wunsch von Jan). Vorbild: das Großmoor in Weideburg mit Moorbahn, gelben Rufsäulen, Schlamm zum Steckenbleiben, hohem Gras und dürren Baumstümpfen.
// Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-grossmoor.js. Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben. Keine Tiere. Ohne DOM, in Node testbar.
(function (root) {
  const hyp = Math.hypot, abs = Math.abs, sg = Math.sign, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75);
  const MX = 108, MY = 212, o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, ...a) => [o(x, y, ...a), o(MX * 2 - x, MY * 2 - y, ...a)];

  // ======== Schlamm: links und rechts vom Gleis je ein Moorloch aus weich verschmolzenen Kreisen ========
  const KREISE = [[36, 170, 26], [30, 212, 30], [38, 252, 27], [64, 186, 18], [66, 236, 17], [16, 190, 17], [16, 234, 17], [60, 152, 14], [56, 276, 13], [72, 210, 12]], HOCH = 0.84;
  const loch = (x, y) => { let s = 0; for (const [a, b, r] of KREISE) s += Math.exp(-(hyp(x - a, (y - b) / HOCH) - r) / 5); return -5 * Math.log(s); };
  const schlamm = (x, y) => Math.min(loch(x, y), loch(MX * 2 - x, MY * 2 - y)); // < 0: im Schlamm (Pixel bis zum Ufer, ungefähr)

  // ======== Stege: links von der Mitte des Moors nach oben, rechts nach unten, leicht krumm und alt. In Stücken, hx, hy = halbe Maße, l = läuft waagerecht, xa(y) = Mitte an dieser Stelle ========
  const STEG_HP = 6, BOGEN = y => 38 + 5 * Math.sin((212 - y) / 27), STEGE = [0, 1].flatMap(s => { const X = x => s ? MX * 2 - x : x, Y = y => s ? MY * 2 - y : y, xa = y => X(BOGEN(Y(y)));
    return [{ x: X(38), y: 212, hx: 11, hy: 10, mitte: true }, ...[191, 169, 147].map(y => ({ x: X(BOGEN(y)), y: Y(y), hx: 9, hy: 11.2, xa })), ...[60.5, 82].map(x => ({ x: X(x), y: 212, hx: 11.5, hy: 8.5, l: true }))]; });
  const aufStueck = (q, x, y, m = 0) => abs(x - q.x) <= q.hx + m && abs(y - q.y) <= q.hy + m;

  // ======== Moorbahn: steht oben im Bahnhof, fährt auf Ruf durch den Platz nach unten hinaus, beim nächsten Mal zurück ========
  const BAHN = { x: 108, h: 14, lang: 62, oben: 84, unten: 452, warn: 1.9, fahrt: 3 }; // oben, unten = Höhe der vorderen Kante, wenn sie steht
  const weich = u => { u = cl(u); return u < 0.2 ? 3.125 * u * u : u > 0.8 ? 1 - 3.125 * (1 - u) * (1 - u) : 0.125 + 1.25 * (u - 0.2); }; // anfahren, gleichmäßig, bremsen
  const bahnY = (b, t) => { const u = b.t0 == null ? 1 : (t - b.t0 - BAHN.warn) / BAHN.fahrt, q = weich(u), v = b.ziel === 'unten' ? q : 1 - q; return BAHN.oben + (BAHN.unten - BAHN.oben) * v; };

  const arenen = () => ({
    grossmoor: { n: 'Großmoor', em: '🌾', fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [108, 212, 116, 110] },
      grass: [{ x: 62, y: 120, rx: 19, ry: 9 }, { x: 154, y: 304, rx: 19, ry: 9 }, { x: 190, y: 138, rx: 13, ry: 8 }, { x: 26, y: 286, rx: 13, ry: 8 }],
      obst: [...paar(13, 186, 6, 'mstumpf', 90), ...paar(64, 246, 6, 'mstumpf', 90, { v: 1 }), ...paar(141, 134, 8, 'mfels', 160, { fix: true }), ...paar(50, 304, 7, 'mbusch', 60, { loot: 'heal' }), ...paar(83, 142, 6, 'mkiste', 40, { loot: 'mix', low: true }), ...paar(87, 192, 4, 'mruf', 99999, { fix: true }),
        o(192, 178, 9, 'mtruhe', 110, { secret: 'loot', only: ['water', 'grass', 'fighting', 'normal'] })],
      ev: ['moorbahn', 'blasen'], wx: { p: 0.3, k: ['fog', 'rain'] }, tags: 'Schlamm zum Einsinken, Holzstege, Moorbahn',
      feat: ['Im Schlamm laufen alle 20 % langsamer. Wer dort 2 Sekunden auf der Stelle steht, sinkt ein und steckt 1 Sekunde fest. Wasser-Pokémon macht der Schlamm nichts aus.', 'Auf den Holzstegen ist man sicher. Nach genug Treffern bricht ein Stück, und wer daraufsteht, fällt in den Schlamm.', 'Die Moorbahn fährt mitten durch den Platz. Vorher läutet sie. Wer auf dem Gleis steht, erleidet 9 % Schaden und wird zur Seite geschleudert.', 'Zwei gelbe Rufsäulen stehen am Gleis. Wer eine trifft, ruft die Moorbahn sofort.', 'Feuer trocknet den Schlamm 9 Sekunden lang aus, Eis friert ihn zu. Dort sinkt niemand ein.', 'Wasser weicht den Boden am Ufer auf: 9 Sekunden lang ist dort auch Schlamm. Bei Regen läuft das Moor an mehreren Stellen über.', 'Schlammblasen blähen sich auf. Wer sie berührt oder danebensteht, wenn sie platzen, wird langsamer.', 'Hohes Gras versteckt und brennt. In Büschen und Safari-Kisten liegen Beeren.', 'In der versunkenen Truhe liegt ein Schatz (Wasser, Pflanze, Kampf oder Farblos öffnet sie): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] }
  });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte von Claude gesetzt ========
  const TEMPO = 0.8, SINK_T = 2, SINK_WEG = 11, FEST_T = 1, FEST_RUHE = 6, FLECK_T = 9, FLECK_R = 21, NASS_MAX = 30, BL_T = 2.6, BL_R = 15, BL_NAH = 9, BL_SLOW = 1.5, BL_MAX = 7, HIT = 0.09, STOSS = 34, RUF_CD = 18, FALL_SLOW = 1.5;
  const typ = (f, k) => f.k === k || f.ck === k;
  class Grossmoor {
    constructor(E) { this.E = E; this.S = E.sim; this.stege = STEGE.map((q, i) => ({ ...q, i, hp: STEG_HP, t0: -99, hitT: -99 })); this.flecken = []; this.blasen = []; this.nextBl = 1.5; this.bahn = { ziel: 'oben', t0: null, hit: new Set() }; this.ruf = -99; this.regen = false; }
    get faehrt() { return this.bahn.t0 != null && this.S.t < this.bahn.t0 + BAHN.warn + BAHN.fahrt; }
    steg(x, y) { return this.stege.find(q => q.hp > 0 && aufStueck(q, x, y)) || null; }
    fleck(x, y, k) { const t = this.S.t; return this.flecken.find(q => q.k !== 'nass' === (k !== 'nass') && q.until > t && ell(q.x, q.y, x, y) < q.r * 0.92) || null; }
    // steht hier gerade Schlamm offen? Stege, getrocknete und zugefrorene Stellen sind fest
    tief(x, y) { if (abs(x - BAHN.x) < 17 || schlamm(x, y) > -2 && !this.fleck(x, y, 'nass')) return false; return !this.steg(x, y) && !this.fleck(x, y, 'fest'); }
    amBoden(f, t) { return !(f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.hop || f.slip || f.sh || (f.dash && f.dash.until > t)); }
    touch(k, x, y, r, a) {
      const E = this.E, t = this.S.t; if (this.E.sim.t < 0) return;
      for (const q of this.stege) if (q.hp > 0 && a && !(q.hitT > t - 0.25) && abs(x - q.x) < q.hx + r * 0.6 && abs(y - q.y) < q.hy + r * 0.45) { q.hitT = t; q.hp -= k === 'fire' || k === 'fighting' ? 2 : 1; E.ev('steghit', { x: q.x, y: q.y, i: q.i }); if (q.hp <= 0) this.bricht(q); }
      for (const b of this.blasen) if (!b.weg && ell(b.x, b.y, x, y) < r + 8) this.platzt(b);
      if (a && !this.faehrt && t > this.ruf + RUF_CD) { const s = this.S.rocks.find(p => p.kind === 'mruf' && ell(p.x, p.y, x, y) <= r + p.r + 4); if (s) { this.ruf = t; s.rufT = t; E.ev('ruf', { x: s.x, y: s.y }); E.ev('event', { k: 'moorbahn', n: TITEL.moorbahn }); this.fahre(); } }
      const d = schlamm(x, y); if (k === 'fire' || k === 'ice') { if (d < 6) this.neu(k === 'fire' ? 'trocken' : 'eis', x, y); } else if (k === 'water') { const q = this.flecken.find(q => q.until > t && q.k === 'trocken' && ell(q.x, q.y, x, y) < q.r + r); if (q) { q.until = Math.min(q.until, t + 0.5); E.ev('weicht', { x: q.x, y: q.y }); } else if (d > -6 && d < NASS_MAX) this.neu('nass', x, y); }
    }
    neu(k, x, y, T = FLECK_T, r = FLECK_R) { const t = this.S.t, q = this.flecken.find(q => q.k === k && q.until > t && ell(q.x, q.y, x, y) < 12); if (q) { q.until = Math.max(q.until, t + T); return q; }
      if (k !== 'nass') for (const p of this.flecken) if (p.k !== 'nass' && p.k !== k && p.until > t && ell(p.x, p.y, x, y) < 20) p.until = t; const n = { k, x, y, r, t0: t, until: t + T, v: this.flecken.length % 4 }; this.flecken.push(n); if (this.flecken.length > 14) this.flecken.shift(); this.E.ev(k, { x, y }); return n; }
    bricht(q) { const E = this.E, t = this.S.t; q.hp = 0; q.t0 = t; E.ev('stegweg', { x: q.x, y: q.y, i: q.i }); for (const f of this.S.alive()) if (this.amBoden(f, t) && aufStueck(q, f.x, f.y)) { E.ev('plumps', { x: f.x, y: f.y }); if (f.item !== 'boots' && !typ(f, 'water') && !this.S.magOn(f)) f.st.slow = Math.max(f.st.slow || 0, t + FALL_SLOW); } }
    platzt(b) { if (b.weg) return; const E = this.E, t = this.S.t; b.weg = t; E.ev('blase', { x: b.x, y: b.y, r: b.r }); for (const f of E.near(b.x, b.y, BL_R)) if (this.amBoden(f, t) && f.item !== 'boots' && !typ(f, 'water') && !this.S.magOn(f)) { f.st.slow = Math.max(f.st.slow || 0, t + BL_SLOW); E.ev('bespritzt', { x: f.x, y: f.y }); } }
    blaehe() { const R = this.S.rnd; for (let i = 0; i < 12; i++) { const x = (R() < 0.5 ? 2 : 140) + R() * 74, y = 146 + R() * 132; if (schlamm(x, y) > -7 || this.stege.some(q => q.hp > 0 && aufStueck(q, x, y, 5)) || this.fleck(x, y, 'fest') || this.blasen.some(b => !b.weg && ell(b.x, b.y, x, y) < 20)) continue; this.blasen.push({ x, y, r: 5 + R() * 3, t0: this.S.t, weg: 0 }); return; } }
    fahre() { if (this.faehrt) return false; const b = this.bahn; b.ziel = b.ziel === 'unten' ? 'oben' : 'unten'; b.t0 = this.S.t; b.hit = new Set(); b.los = false; this.E.ev('glocke', { x: BAHN.x, y: 90 }); return true; }
    broken() { }
    event(k) { if (k === 'moorbahn') { this.fahre(); return true; } if (k === 'blasen') { for (let i = 0; i < 6; i++) this.E.later(this.S.t + 0.15 + i * 0.22, () => this.blaehe()); return true; } return false; }
    step(t, dt, al) {
      const E = this.E, S = this.S, b = this.bahn, rg = !!(E.wx && E.wx.k === 'rain');
      if (rg && !this.regen) for (const [x, y] of [[82, 226], [134, 198], [80, 168], [136, 256], [156, 148], [60, 292]]) this.neu('nass', x, y, Math.min(60, E.wx.until - t), 19);
      this.regen = rg; if (this.flecken.length) this.flecken = this.flecken.filter(q => q.until > t - 1.2);
      // Schlammblasen
      if (t >= this.nextBl) { this.nextBl = t + 1.1 + S.rnd() * 1.4; if (this.blasen.filter(q => !q.weg).length < BL_MAX) this.blaehe(); }
      for (const q of this.blasen) if (!q.weg && (t > q.t0 + BL_T || t > q.t0 + 0.5 && al.some(f => this.amBoden(f, t) && ell(f.x, f.y, q.x, q.y) < BL_NAH))) this.platzt(q);
      if (this.blasen.length) this.blasen = this.blasen.filter(q => !q.weg || t < q.weg + 0.7);
      // Einsinken: wer im Schlamm auf der Stelle bleibt
      for (const f of al) { if (!f.alive) continue; const q = f.moor || (f.moor = { x: f.x, y: f.y, t0: t, fest: 0, ruhe: 0, drin: false }), drin = this.amBoden(f, t) && this.tief(f.x, f.y);
        if (drin && !q.drin) E.ev('rein', { x: f.x, y: f.y }); q.drin = drin;
        if (q.fest > t) { q.x = f.x; q.y = f.y; if (drin) continue; q.fest = 0; }
        else if (q.fest) { q.fest = 0; q.ruhe = t + FEST_RUHE; q.t0 = t; E.ev('plopp', { x: f.x, y: f.y }); }
        if (!drin || typ(f, 'water') || S.magOn(f) || q.ruhe > t || ell(f.x, f.y, q.x, q.y) > SINK_WEG) { q.x = f.x; q.y = f.y; q.t0 = t; continue; }
        if (t - q.t0 >= SINK_T) { q.fest = t + FEST_T; q.festT0 = t; f.st.root = Math.max(f.st.root || 0, t + FEST_T); E.ev('sinkt', { x: f.x, y: f.y }); } }
      // Moorbahn
      if (this.faehrt && t > b.t0 + BAHN.warn) { const y = bahnY(b, t); if (!b.los) { b.los = true; E.ev('bahnlos', { x: BAHN.x, y }); } const s = b.ziel === 'unten' ? 1 : -1;
        for (const f of al) if (f.alive && !b.hit.has(f) && this.amBoden(f, t) && abs(f.x - BAHN.x) < BAHN.h && f.y > y - BAHN.lang && f.y < y + 3) { b.hit.add(f); E.ev('bahnhit', { x: f.x, y: f.y }); E.hurt(f, HIT, 'crash'); if (f.alive) S.knock(f, sg(f.x - BAHN.x) || (f.slot % 2 ? 1 : -1), s * 0.25, STOSS, null); } }
    }
    speed(f) { const t = this.S.t; return !typ(f, 'water') && this.amBoden(f, t) && this.tief(f.x, f.y) ? TEMPO : 1; }
    steer(f, vx, vy) { // vom Gleis herunter, sobald es läutet, und erst nach der Bahn wieder darüber
      const t = this.S.t, b = this.bahn; if (!this.faehrt || t < b.t0 + 0.6) return null; const y = bahnY(b, t), s = b.ziel === 'unten' ? 1 : -1, d = f.x - BAHN.x, q = sg(d) || (f.slot % 2 ? 1 : -1);
      if (s > 0 ? y - BAHN.lang > f.y + 6 : y < f.y - 6) return null; // schon vorbei
      if (abs(d) < BAHN.h + 4) return [q * 1.4, vy * 0.3, true]; if (abs(d) < BAHN.h + 15 && vx * q < 0) return [0, vy]; return null;
    }
  }
  const TITEL = { moorbahn: 'DIE MOORBAHN KOMMT!', blasen: 'DAS MOOR BRODELT!' };
  const api = { arenen, KLASSEN: { grossmoor: Grossmoor }, ids: ['grossmoor'], TITEL, FARBEN: { moorbahn: '#ff9a3c', blasen: '#c8b06a' }, schlamm, loch, KREISE, STEGE, STEG_HP, aufStueck, BAHN, bahnY, SINK_T, FEST_T, BL_T, BL_R, FLECK_T, RUF_CD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Grossmoor = api;
})(typeof self !== 'undefined' ? self : this);
