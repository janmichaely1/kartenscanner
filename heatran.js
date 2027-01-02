// Heatran im Kahlberg (Sinnoh, Wunsch von Jan): Beim Magmastein erwacht Heatran. Während des Kampfs steigt die Lava von den Rändern, die Insel wird immer kleiner. Hier stehen Karten, Arena und Regeln.
// Der Run (Event, Belohnung) steht in cardlocke.js (heatranStart …), gemalt wird in arena-kahlberg.js. Ohne DOM, in Node testbar. Alle Werte von Claude gesetzt.
(function (root) {
  'use strict';
  const hyp = Math.hypot, T = 'https://assets.tcgdex.net/de/';
  const karte = (id, pfad, hp, dmg, atk, atkEn, retreat, rarEn) => ({ id, name: 'Heatran', en: 'Heatran', img: T + pfad + '/low.webp', type: 'Fire', hp, dmg, atk, atkEn, retreat, weak: ['Water'], resist: [], rarEn, stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  const KARTEN = [karte('me05-007', 'me/me05/007', 140, 120, 'Lavawand', 'Lava Wall', 4, 'Uncommon'), karte('sm6-13', 'sm/sm6/13', 130, 130, 'Siedeschlag', 'Boiling Impact', 3, 'Rare'), karte('swsh3-25', 'swsh/swsh3/25', 130, 80, 'Tobende Flamme', 'Raging Flare', 4, 'Holo Rare'), karte('sm8-48', 'sm/sm8/48', 140, 150, 'Heat-Bazooka', 'Heat Bazooka', 4, 'Rare')];

  // ======== Insel ======== Ellipse [Mitte x, Mitte y, Halbachsen]. STUFEN = Größe nach jedem Anstieg
  const ID = 'kahlberg', E0 = [108, 212, 126, 102], STUFEN = [1, 0.85, 0.72, 0.6, 0.5, 0.42], STEIN = [108, 180], KRATER = [108, 92];
  const ERST = 5, TAKT = 5.5, WARN = 2, DAUER = 1.2; // Sekunden: erster Anstieg, Abstand, Warnung davor, Dauer des Anstiegs
  const WEH = 0.1, RAND = 0.06, BRAND = 2.2, RUHE = 2.5; // Anteil der max. KP: von der Lava erwischt, hineingestoßen · Verbrennung (s) · so lange danach trifft die Lava dasselbe Pokémon nicht noch einmal
  const KUEHL = 1.5, KUEHL_MAX = 4.5, SPRUNG = 0.9; // Wasser und Eis halten die Lava auf: je Treffer am Ufer, höchstens je Anstieg · Heatran springt am Anfang aus der Lava (s)
  const insel = q => ({ e: [E0[0], E0[1], E0[2] * q, E0[3] * q] }), norm = (e, x, y) => hyp((x - e[0]) / e[2], (y - e[1]) / e[3]);
  const arenen = () => ({ n: 'Kahlberg', em: '🌋', hd: true, fall: false, view: { x: -36, y: -4, w: 288, h: 384 }, feet: insel(1),
    spots: [[[108, 156], [64, 164], [152, 164]], [[40, 238], [74, 254], [108, 258], [142, 254], [176, 238]]], obst: [], haz: [], grass: [],
    tags: 'Begegnung', feat: ['Tief im Kahlberg liegt der Magmastein. Nimmst du ihn, erwacht Heatran.', 'Die Lava steigt fünfmal von den Rändern. Danach ist die Insel nicht einmal mehr halb so breit.', 'Wer in die Lava gerät, erleidet 10 % Schaden, verbrennt und springt zurück ans Ufer. Feuer-Pokémon macht sie nichts aus.', 'Wird jemand in die Lava gestoßen, erleidet er 6 % Schaden und verbrennt.', 'Wasser- und Eis-Attacken am Ufer kühlen die Lava ab. Dann steigt sie später.'] });

  const feuer = f => f.ck === 'fire' || f.ck2 === 'fire';
  const luft = (f, t) => !!(f.hop || f.hole || f.sh || f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.holdUntil > t || (f.dash && f.dash.until > t));
  class Kahlberg {
    constructor(E) { this.E = E; this.S = E.sim; this.n = 0; this.q = this.q0 = 1; this.at = ERST; this.kalt = 0; this.warn = false; this.steigt = 0; this.kruste = []; }
    // Größe der Insel nach dem nächsten Anstieg
    naechste() { return STUFEN[Math.min(STUFEN.length - 1, this.n + 1)]; }
    fertig() { return this.n >= STUFEN.length - 1; }
    form() { return this.S.arena.feet.e; }
    touch(k, x, y, r) { // Wasser und Eis am Ufer
      const t = this.S.t; if (k !== 'water' && k !== 'ice' || this.fertig() || this.steigt || t < 0 || this.kaltT > t) return; const e = this.form(), d = norm(e, x, y); if (d + r / e[2] < 0.95) return;
      const u = Math.min(KUEHL, KUEHL_MAX - this.kalt); this.kaltT = t + 0.4; if (u > 0) { this.kalt += u; this.at += u; } const w = d > 0.01 ? Math.atan2((y - e[1]) / e[3], (x - e[0]) / e[2]) : this.S.rnd() * 6.28;
      this.kruste.push({ w, t0: t, k }); if (this.kruste.length > 8) this.kruste.shift(); this.E.ev('hkalt', { x: e[0] + Math.cos(w) * e[2] * 1.05, y: e[1] + Math.sin(w) * e[3] * 1.05 });
    }
    broken() {}
    event() { return false; }
    // f ist in die Lava geraten: Schaden, Verbrennung, Sprung ans Ufer
    rein(f, pct, src) {
      const E = this.E, t = this.S.t, e = this.form(); if (!(f.lavaT > t)) { f.lavaT = t + RUHE; E.ev('hplatsch', { x: f.x, y: f.y }); E.hurt(f, pct, 'lava', src); if (!f.alive) return; f.st.burn = { until: t + BRAND, src: E.foe(src, f) ? src : null }; }
      const d = norm(e, f.x, f.y) || 1, z = 0.72 / d; f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + 0.42, x0: f.x, y0: f.y, x: e[0] + (f.x - e[0]) * z, y: e[1] + (f.y - e[1]) * z, h: 22 };
    }
    step(t, dt, al) {
      const E = this.E, S = this.S; if (t < 0) return;
      if (!this.fertig() && !this.steigt && !this.warn && t >= this.at - WARN) { this.warn = true; this.warnT = t; E.ev('hwarn', { x: E0[0], y: E0[1] }); if (!this.n) E.ev('event', { k: 'lavasteigt', n: TITEL.lavasteigt }); }
      if (!this.fertig() && !this.steigt && t >= this.at) { this.steigt = t; this.q0 = this.q; E.ev('hsteigt', { x: E0[0], y: E0[1], n: this.n + 1 }); }
      if (!this.steigt) return;
      const u = Math.min(1, (t - this.steigt) / DAUER), z = this.naechste(); this.q = this.q0 + (z - this.q0) * u * u * (3 - 2 * u); S.arena.feet = insel(this.q); E._in = null; const e = this.form();
      for (const f of al) { if (!f.alive || norm(e, f.x, f.y) <= 1.002) continue; if (!feuer(f) && !luft(f, t)) this.rein(f, WEH, null); else if (!f.hop) S.clamp(f); else if (norm(e, f.hop.x, f.hop.y) > 1) [f.hop.x, f.hop.y] = S.clampXY(f.hop.x, f.hop.y, 0.9); }
      for (const o of S.rocks) if (o.hp > 0 && norm(e, o.x, o.y) > 1.04 && o.until > t) { o.until = t; E.ev('hplatsch', { x: o.x, y: o.y }); } // Felsen aus Attacken versinken
      if (u >= 1) { this.n++; this.steigt = 0; this.warn = false; this.kalt = 0; this.at = t - DAUER + TAKT; this.kruste = []; if (this.fertig()) E.ev('event', { k: 'letzteinsel', n: TITEL.letzteinsel }); }
    }
    speed() { return 1; }
    steer(f, vx, vy) { // Warnung: nach innen laufen, wer gleich in der Lava stünde
      if (feuer(f) || !(this.warn || this.steigt)) return null; const e = insel(this.naechste()).e, d = norm(e, f.x, f.y); if (d < 0.86) return null;
      const nx = (f.x - e[0]) / e[2] / d, ny = (f.y - e[1]) / e[3] / d, p = vx * nx + vy * ny, w = Math.min(1.5, 0.5 + (d - 0.86) * 5); if (p > 0) { vx -= p * nx; vy -= p * ny; } return [vx * 0.5 - nx * w, vy * 0.5 - ny * w];
    }
    wand(f) { // Rückstoß bis an den Rand
      const t = this.S.t, k = f.kb; if (!k || feuer(f) || f.hop || f.lavaT > t) return; const e = this.form(), d = norm(e, f.x, f.y); if (d < 0.985 || k.vx * (f.x - e[0]) + k.vy * (f.y - e[1]) <= 0) return;
      this.rein(f, RAND, k.src);
    }
  }
  const TITEL = { lavasteigt: 'DIE LAVA STEIGT!', letzteinsel: 'LETZTE INSEL!' }, FARBEN = { lavasteigt: '#ff8a2a', letzteinsel: '#ffd45a' };
  // Kampfbeginn: Heatran springt aus der Lava hinter der Insel
  function erwacht(sim, ruhig) { for (const f of sim.slots) if (f && f.team !== 'p') { f.noDrop = true; if (!ruhig) { f.hop = { t0: 0, t1: SPRUNG, x0: KRATER[0], y0: KRATER[1], x: f.x, y: f.y, h: 46 }; f.x = KRATER[0]; f.y = KRATER[1]; f.busyUntil = SPRUNG + 0.3; sim.events.push({ e: 'env', v: 'hspringt', x: KRATER[0], y: KRATER[1], t: 0 }); } } }
  const api = { KARTEN, ID, E0, STUFEN, STEIN, KRATER, ERST, TAKT, WARN, DAUER, KUEHL_MAX, arenen, Kahlberg, KLASSEN: { [ID]: Kahlberg }, TITEL, FARBEN, erwacht, feuer, insel, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Heatran = api;
})(typeof self !== 'undefined' ? self : this);
