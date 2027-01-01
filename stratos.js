// Dächer von Stratos City (Einall, Wunsch von Jan). Vorbild: Stratos City aus Pokémon Schwarz und Weiß, die Hochhausstadt am Hafen.
// Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-stratos.js. Zwei Dächer, punktgespiegelt um (108, 208), dazwischen geht es in die Tiefe. Keine Tiere. Ohne DOM, in Node testbar.
(function (root) {
  const hyp = Math.hypot, abs = Math.abs, sg = Math.sign, PI = Math.PI, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), weich = q => { q = cl(q); return q * q * (3 - 2 * q); };
  const MX = 108, MY = 208, ST = Math.sin(0.98), o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, ...a) => [o(x, y, ...a), o(MX * 2 - x, MY * 2 - y, ...a)];
  // Dachfläche außen (Laufweg) und Schlucht dazwischen. Alle Kanten liegen auf dem 8-px-Wegenetz
  const DACH = { x0: -16, x1: 232, y0: 84, y1: 332 }, SPALT = { y0: 164, y1: 252 };

  // ======== Baukran: Der Arm liegt auf Höhe der Dächer und dreht sich um den Mast. a = 0: quer über die Schlucht (Brücke), a = 1: längs darin. b = halbe Breite, l = halbe Länge am Boden gemessen ========
  const KRAN = { x: 64, y: 208, b: 16, l: 62, auf: 8.5, zu: 5.2, dreh: 3.4, warn: 1.4 }, RUNDE = KRAN.auf + KRAN.zu + 2 * KRAN.dreh;
  // Stellung zur Zeit u seit Beginn einer Runde: [Winkel 0 … 1, liegt als Brücke, steht längs, warnt]
  const stellung = u => u < KRAN.auf ? [0, true, false, u > KRAN.auf - KRAN.warn] : u < KRAN.auf + KRAN.dreh ? [weich((u - KRAN.auf) / KRAN.dreh), false, false, true] : u < KRAN.auf + KRAN.dreh + KRAN.zu ? [1, false, true, u > KRAN.auf + KRAN.dreh + KRAN.zu - KRAN.warn] : [1 - weich((u - KRAN.auf - KRAN.dreh - KRAN.zu) / KRAN.dreh), false, false, true];
  // vom Arm aufs Dach gerechnet: u längs, v quer (Bodenmaß) ↔ Bildpunkt
  const armPunkt = (w, u, v) => { const c = Math.cos(w * PI / 2), s = Math.sin(w * PI / 2); return [KRAN.x + u * s + v * c, KRAN.y + (u * c - v * s) * ST]; };
  const armOrt = (w, x, y) => { const c = Math.cos(w * PI / 2), s = Math.sin(w * PI / 2), X = x - KRAN.x, Z = (y - KRAN.y) / ST; return [X * s + Z * c, X * c - Z * s]; };
  const aufArm = (w, x, y, m = 0) => { const [u, v] = armOrt(w, x, y); return abs(u) <= KRAN.l + m && abs(v) <= KRAN.b + m; };

  // ======== Leuchtschild: steht auf der Kante des unteren Dachs und fällt nach genug Treffern über die Schlucht ========
  const SCHILD = { x: 152, y: 252, b: 16, h: 120, fall: 1.35, hp: 100 }, schildW = q => { q = cl(q); return q * q * (0.35 + 0.65 * q) * PI / 2; }; // Winkel beim Fallen: erst zögernd, dann schnell
  // ======== Lüftungsschächte: wer hineinläuft, fliegt aufs andere Dach. (x, y) Gitter, (zx, zy) Landeplatz ========
  const LUFT = [{ x: 204, y: 112, r: 11, zx: 176, zy: 286 }, { x: 12, y: 304, r: 11, zx: 40, zy: 130 }];

  const imSpalt = (x, y) => y > SPALT.y0 && y < SPALT.y1, aufBr = (b, x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
  const BR = { kran: { x0: KRAN.x - KRAN.b, x1: KRAN.x + KRAN.b, y0: SPALT.y0, y1: SPALT.y1 }, laengs: { x0: 2, x1: 126, y0: 196, y1: 220, insel: true }, schild: { x0: SCHILD.x - SCHILD.b, x1: SCHILD.x + SCHILD.b, y0: SPALT.y0, y1: SPALT.y1 } };
  // k: 1 = Kran liegt als Brücke, 2 = Kran steht längs, 4 = Schild liegt
  const lage = k => [...(k & 1 ? [BR.kran] : []), ...(k & 2 ? [BR.laengs] : []), ...(k & 4 ? [BR.schild] : [])], zoneVon = L => (x, y) => imSpalt(x, y) && !L.some(b => aufBr(b, x, y)) ? { w: true, z: 0 } : { z: 0 };
  const ZUSTAND = new Map(), zustand = k => { let q = ZUSTAND.get(k); if (!q) { const br = lage(k); ZUSTAND.set(k, q = { zone: zoneVon(br), strom: { y0: SPALT.y0, y1: SPALT.y1, br: br.filter(b => !b.insel) }, _nav: null }); } return q; };

  const arenen = () => ({
    stratos: { n: 'Dächer von Stratos City', em: '🏙️', fall: true, maze: true, levels: [], view: { x: -48, y: -28, w: 312, h: 416 }, feet: { p: [[DACH.x0, DACH.y0], [DACH.x1, DACH.y0], [DACH.x1, DACH.y1], [DACH.x0, DACH.y1]] }, edge: { p: [[DACH.x0 - 6, DACH.y0 - 6], [DACH.x1 + 6, DACH.y0 - 6], [DACH.x1 + 6, DACH.y1 + 6], [DACH.x0 - 6, DACH.y1 + 6]] },
      zone: zoneVon([BR.kran]), spots: [[[20, 104], [56, 112], [88, 104], [130, 104], [160, 112], [182, 130]], [[34, 286], [56, 304], [86, 312], [128, 312], [160, 304], [196, 312]]],
      obst: [...paar(108, 97, 8, 'sklima', 170, { fix: true }), ...paar(4, 144, 9, 'stank', 85, { fix: true }), ...paar(108, 148, 7, 'sbeet', 60, { loot: 'heal' }), ...paar(168, 92, 5, 'sfarbe', 26, { loot: 'mix', low: true }), ...paar(-2, 102, 6, 'skiste', 40, { loot: 'mix', low: true }),
        o(SCHILD.x, SCHILD.y + 3, 11, 'sschild', SCHILD.hp, { fix: true, still: true }), o(222, 150, 8, 'stresor', 110, { secret: 'loot', only: ['electric', 'metal', 'fire', 'fighting'] })],
      ev: ['hochwind'], wx: { p: 0.3, k: ['rain', 'fog'] }, tags: 'zwei Hochhausdächer, Baukran als Drehbrücke, offener Rand',
      feat: ['Zwei Dächer, dazwischen geht es tief hinunter. Wer über den Rand gestoßen wird, ist raus.', 'Der Arm des Baukrans dreht sich. Mal liegt er als Brücke zwischen den Dächern, mal nicht. Wer daraufsteht, fährt mit.', 'Zwei Lüftungsschächte schleudern jeden, der hineinläuft, auf das andere Dach. Eisenkugel und Elite-Pokémon sind zu schwer. Eis friert einen Schacht 6 Sekunden lang zu.', 'Das große Leuchtschild kippt nach genug Treffern um. Wer darunter steht, erleidet 12 % Schaden. Danach ist es eine feste zweite Brücke.', 'Die Sturmböe drückt alle 3 Sekunden lang zur Seite und dreht den Kran sofort weiter.', 'Platzt der Wassertank, spült er alle daneben weg und löscht Verbrennungen.', 'In Blumenkübeln, Farbeimern und Kisten liegen Beeren.', 'Im Tresor liegt ein Schatz (Elektro, Metall, Feuer oder Kampf öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] }
  });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte von Claude gesetzt ========
  const FLUG = 0.95, LUFT_CD = 7, LUFT_PAUSE = 1.2, SCHILD_HIT = 0.12, TANK_R = 34, TANK_STOSS = 20, HALT = 7, RAND = 5, BOE = 15, BOE_T = 3, FLASCH = 30;
  class Stratos {
    constructor(E) {
      this.E = E; this.S = E.sim; this.k = 1; this.t0 = -0.5; /* Beginn der Kranrunde */ this.w = 0; this.schild = { st: 'steht', t0: -9, n: 0 }; this.luft = LUFT.map(() => -9); this.boe = null; this.mit = new Set(); this.setze();
    }
    // Brücken haben sich geändert: eigene Kopie der Arena für diesen Kampf, Wegenetz je Stellung einmal gerechnet
    setze() { const k = this.k, q = zustand(k); this.S.arena = this.E.A = { ...this.S.arena, zone: q.zone, strom: q.strom, _nav: q._nav }; if (this.E.maze) { this.E.maze.sig = null; this.E.maze.at = -1; } for (const f of this.S.slots || []) if (f) f.spot = null; this.nav = q; }
    merke() { if (!this.nav._nav && this.S.arena._nav) this.nav._nav = this.S.arena._nav; }
    get kran() { return stellung(this.S.t - this.t0); }
    frei(f, t) { return !(f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.hop || f.slip || f.sh || (f.dash && f.dash.until > t)); }
    touch(k, x, y, r, a) {
      if (!a || this.S.t < 0) return; const t = this.S.t, E = this.E;
      // Lüftung: Eis friert den Rotor kurz fest
      LUFT.forEach((q, i) => { if (ell(q.x, q.y, x, y) > r + q.r) return; if (k === 'ice' && !(this.luft[i] > t + 3)) { this.luft[i] = t + 6; E.ev('luftzu', { x: q.x, y: q.y, i }); } else E.ev('luftstoss', { x: q.x, y: q.y, i, k }); });
      // Das Schild ist hoch: Auch was darunter durch die Schlucht fliegt und dort einschlägt, trifft es
      if (this.schild.st === 'steht' && abs(x - SCHILD.x) < SCHILD.b + r * 0.6 && y > SPALT.y0 - 6 && y < SCHILD.y + 16) { const o = this.S.rocks.find(o => o.kind === 'sschild' && o.hp > 0); if (o && !(o.hvT > t)) { o.hvT = t + 0.3; this.S.hitObst(o, 24, a, k); } }
    }
    broken(o, a) {
      const E = this.E, t = this.S.t;
      if (o.kind === 'sschild') { this.schild = { st: 'kippt', t0: t, a }; E.ev('schildlos', { x: SCHILD.x, y: SCHILD.y }); E.warn(SCHILD.x, SPALT.y0 - 7, 19, SCHILD.fall - 0.05, 'stumm', () => { }); E.later(t + SCHILD.fall, () => this.aufschlag()); }
      if (o.kind === 'stank') { E.ev('tankweg', { x: o.x, y: o.y }); for (const f of E.near(o.x, o.y, TANK_R)) { if (!this.frei(f, t)) continue; f.st.burn = null; E.ev('spuel', { x: f.x, y: f.y }); E.push(f, o.x, o.y, TANK_STOSS, a); } for (const p of this.S.rocks) if (ell(p.x, p.y, o.x, o.y) < 44) p.burn = 0; }
    }
    aufschlag() {
      const E = this.E, t = this.S.t, a = this.schild.a; this.schild.st = 'liegt'; this.schild.t1 = t; this.k |= 4; this.setze(); E.ev('schildda', { x: SCHILD.x, y: SPALT.y0 - 4 });
      for (const f of this.S.alive()) if (this.frei(f, t) && abs(f.x - SCHILD.x) < SCHILD.b + 5 && f.y > SPALT.y0 - 22 && f.y < SCHILD.y) { E.hurt(f, SCHILD_HIT, 'crash', a && a.alive ? a : null); if (f.alive) this.S.knock(f, sg(f.x - SCHILD.x) || (f.slot % 2 ? 1 : -1), -0.5, 22, a || null); }
    }
    dreheWeiter() { const u = this.S.t - this.t0; if (u < KRAN.auf) this.t0 = this.S.t - KRAN.auf; else if (u >= KRAN.auf + KRAN.dreh && u < RUNDE - KRAN.dreh) this.t0 = this.S.t - (RUNDE - KRAN.dreh); }
    event(k) { if (k !== 'hochwind') return false; const R = this.S.rnd() < 0.5 ? -1 : 1; this.boe = { t0: this.S.t + 0.7, until: this.S.t + 0.7 + BOE_T, dir: R }; this.E.ev('boe', { x: MX, y: MY, dir: R }); this.E.later(this.S.t + 0.7, () => { this.dreheWeiter(); const o = this.S.rocks.find(o => o.kind === 'sschild' && o.hp > 0); if (o) this.S.hitObst(o, 20, null, null); }); return true; }
    step(t, dt, al) {
      const E = this.E, S = this.S; this.merke();
      // Kran
      while (t - this.t0 >= RUNDE) this.t0 += RUNDE; const alt = this.w, [w, quer, laengs] = this.kran; this.w = w; const k = (quer ? 1 : 0) | (laengs ? 2 : 0) | (this.schild.st === 'liegt' ? 4 : 0);
      if (w !== alt) { // dreht: wer daraufsteht, fährt mit; wer auf dem Dach im Weg steht, wird zur Seite geschoben
        for (const f of al) { if (!f.alive || !this.frei(f, t)) continue; if (imSpalt(f.x, f.y) && aufArm(alt, f.x, f.y, 4)) { const [u, v] = armOrt(alt, f.x, f.y); [f.x, f.y] = armPunkt(w, cl(u, -KRAN.l + 5, KRAN.l - 5), cl(v, -KRAN.b + 2, KRAN.b - 2)); if (!imSpalt(f.x, f.y)) f.y = f.y < MY ? SPALT.y0 - 1 : SPALT.y1 + 1; }
          else if (!imSpalt(f.x, f.y) && aufArm(w, f.x, f.y, 1)) { f.y += (f.y < MY ? -1 : 1) * Math.min(3, 60 * dt); f.armT = t; } } }
      if (k !== this.k) { if ((k ^ this.k) & 3) E.ev(quer ? 'kranda' : laengs ? 'kranruht' : 'kranlos', { x: KRAN.x, y: KRAN.y, auf: !!(this.k & 1) }); this.k = k; this.setze(); }
      // Lüftung
      for (const f of al) { if (!f.alive || !this.frei(f, t) || f.luftT > t || t - f.enterT < 1 || f.holdUntil > t || f.st.root > t || S.magOn(f)) continue; const i = LUFT.findIndex(q => ell(f.x, f.y, q.x, q.y) < q.r); if (i < 0 || this.luft[i] > t) continue; if (f.elite || f.item === 'heavy') { f.luftT = t + 4; E.ev('luftschwer', { x: f.x, y: f.y, i }); continue; } this.schleuder(f, i); }
      // Sturmböe
      if (this.boe) { const b = this.boe; if (t > b.until) this.boe = null; else if (t > b.t0) { const q = cl((t - b.t0) / 0.5); for (const f of al) if (f.alive && this.frei(f, t) && f.item !== 'heavy' && !f.elite && !(f.kb && f.kb.until > t)) { if (imSpalt(f.x, f.y)) { const x = f.x + b.dir * BOE * 0.5 * q * dt; if (this.fest(x, f.y)) f.x = x; } else { const n = cl(f.x + b.dir * BOE * q * dt, DACH.x0 + 5, DACH.x1 - 5); if (abs(n - f.x) < 2) f.x = n; } } } }
    }
    schleuder(f, i) {
      const E = this.E, S = this.S, t = S.t, q = LUFT[i], s = S.rnd(), x = q.zx + (s - 0.5) * 30, y = q.zy + (S.rnd() - 0.5) * 16; this.luft[i] = t + LUFT_PAUSE; f.luftT = t + LUFT_CD; f.kb = f.dash = null; f.hop = { t0: t, t1: t + FLUG, x0: f.x, y0: f.y, x, y }; f.flyUntil = Math.max(f.flyUntil || 0, t + FLUG); f.busyUntil = Math.max(f.busyUntil || 0, t + FLUG); E.ev('schleuder', { x: q.x, y: q.y, i });
      E.later(t + FLUG, () => { if (!f.alive) return; S.collide(f); S.clamp(f); f.spot = null; E.ev('landung', { x: f.x, y: f.y }); });
    }
    // trägt hier etwas? m = so weit darf man über die Kante hinausragen
    fest(x, y, m = 0) { return !imSpalt(x, y) || y < SPALT.y0 + m || y > SPALT.y1 - m || lage(this.k).some(b => x >= b.x0 - m && x <= b.x1 + m && y >= b.y0 - m && y <= b.y1 + m) || !(this.k & 3) && aufArm(this.w, x, y, m); }
    traegt(f) { return this.fest(f.x, f.y, 2); } // steht auf dem Kranarm, auch während er schwenkt
    // Stoß über die Kante der Schlucht: leichte Schubser fängt die Kante ab, sonst geht es hinunter
    wand(f) {
      if (!f.alive || this.fest(f.x, f.y, RAND)) return; const kb = f.kb; if (!kb) return; const t = this.S.t, rest = hyp(kb.vx, kb.vy) * Math.max(0, kb.until - t);
      if (kb.fling || rest < HALT) { const [x, y] = this.E.ufer(f.x, f.y); f.x = x; f.y = y; f.kb = null; this.E.ev('kante', { x, y }); return; }
      this.E.ev('absturz', { x: f.x, y: f.y }); this.S.ringOut(f, kb.src);
    }
    speed(f) { return 1; }
    steer(f, vx, vy) {
      const t = this.S.t, im = imSpalt(f.x, f.y), [w, quer, laengs, warn] = this.kran;
      if (im && aufArm(w, f.x, f.y, 3) && !(this.k & 4 && aufBr(BR.schild, f.x, f.y))) {
        if (!quer && !laengs) return [0, 0, true]; // fährt mit, hält sich fest
        if (quer && warn) return [(KRAN.x - f.x) * 0.05, f.y < MY ? -1.5 : 1.5, true]; // gleich dreht er weg: schnell hinunter
        if (laengs) { if (abs(f.y - MY) > 7) vy -= sg(f.y - MY) * 0.9; return [vx, vy]; }
      } else if (!im && warn && quer && abs(f.x - KRAN.x) < KRAN.b + 6 && (f.y < MY ? vy > 0 && f.y > SPALT.y0 - 14 : vy < 0 && f.y < SPALT.y1 + 14)) return [vx, 0];
      // nicht an der Außenkante stehen, in der Sturmböe erst recht nicht
      const m = this.boe ? 30 : 11, d = this.boe ? this.boe.dir : 0; if (f.x < DACH.x0 + (d < 0 ? m : 11)) vx += 0.7; if (f.x > DACH.x1 - (d > 0 ? m : 11)) vx -= 0.7; if (f.y < DACH.y0 + 9) vy += 0.5; if (f.y > DACH.y1 - 9) vy -= 0.5;
      // wer nicht hinüberwill, macht einen Bogen um die Lüftung
      if (f.luftZ !== t) for (const q of LUFT) { const e = ell(f.x, f.y, q.x, q.y); if (e < q.r + 9 && e > 0.1 && !(f.luftT > t)) { const n = (1 - e / (q.r + 9)) * 2; vx += (f.x - q.x) / e * n; vy += (f.y - q.y) / e * n; } }
      return [vx, vy];
    }
    // Nahkämpfer ohne Brücke nehmen die Lüftung, sonst warten sie vor dem Kran
    aim(f, b) {
      const t = this.S.t, s = y => y < MY ? 0 : 1; if (f.trig > 60 || imSpalt(f.x, f.y) || imSpalt(b.x, b.y) || s(f.y) === s(b.y)) return null; if (this.k & 4) return null;
      const u = t - this.t0, rest = u < KRAN.auf ? 0 : RUNDE - u, weg = abs(f.x - KRAN.x), q = LUFT[s(f.y)], i = s(f.y), E = this.E;
      if (this.k & 1 && KRAN.auf - u > KRAN.warn + Math.max(0, weg - 20) / 26) return null; // Brücke liegt und er schafft es noch
      if (!(f.luftT > t + 1) && !(this.luft[i] > t + 2) && !f.elite && f.item !== 'heavy' && f.style !== 'guard') { f.luftZ = t; return E.maze && E.maze.way(f, q.x, q.y) || [q.x, q.y]; }
      const z = [KRAN.x + (f.slot % 3 - 1) * 10, i ? SPALT.y1 + 12 : SPALT.y0 - 12]; return E.maze && E.maze.way(f, ...z) || z;
    }
  }
  const TITEL = { hochwind: 'STURMBÖE!' };
  const api = { arenen, KLASSEN: { stratos: Stratos }, ids: ['stratos'], TITEL, FARBEN: { hochwind: '#ffe2b8' }, MX, MY, DACH, SPALT, KRAN, RUNDE, SCHILD, LUFT, BR, FLUG, LUFT_CD, schildW, stellung, armPunkt, armOrt, aufArm, imSpalt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Stratos = api;
})(typeof self !== 'undefined' ? self : this);
