// Drei Arenen aus der Johto-Region (Wunsch von Jan): Turmruine (Teak City), See des Zorns und Dukatia City. Hier stehen Aufbau, Texte und eigene Regeln, gemalt wird in arena-johto.js.
// Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben. Ohne DOM, in Node testbar. arenas.js trägt alles ein.
(function (root) {
  const hyp = Math.hypot, abs = Math.abs, sg = Math.sign, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75);
  const MX = 108, MY = 212, um = o => ({ ...o, x: MX * 2 - o.x, y: MY * 2 - o.y });
  const o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (...a) => { const q = o(...a); return [q, um(q)]; };
  // Abstand zur Strecke von a nach b und Anteil darauf (0 bis 1); senkrecht wird wie überall gestaucht gemessen
  const strecke = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = (y1 - y0) / 0.75, px = x - x0, py = (y - y0) / 0.75, l = dx * dx + dy * dy || 1, u = cl((px * dx + py * dy) / l), qx = px - dx * u, qy = py - dy * u; return { d: hyp(qx, qy), u, s: sg(dx * py - dy * px) || 1, nx: -dy / Math.sqrt(l), ny: dx / Math.sqrt(l) }; };
  // von einer Strecke wegsteuern
  const weg = (f, vx, vy, q, r, k = 1.5) => { if (q.d > r) return null; const a = k * (1.25 - q.d / r); return [vx * 0.5 + q.nx * q.s * a, vy * 0.5 + q.ny * q.s * a]; };

  // ======== See des Zorns: Steg mit zwei Becken, ringsum Wasser ========
  const STEG = { hx: 118, hy: 114, r: 34, tuempel: [[54, 194, 28, 25], [162, 230, 28, 25]] };
  // > 0: so weit draußen im See (Pixel), < 0: auf dem Steg oder über einem Becken
  const rand = (x, y) => { const a = abs(x - MX) - STEG.hx + STEG.r, b = abs(y - MY) - STEG.hy + STEG.r; return hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - STEG.r; };
  const becken = (x, y) => { let m = 1e9; for (const [a, b, p, q] of STEG.tuempel) m = Math.min(m, (hyp((x - a) / p, (y - b) / q) - 1) * q); return m; }; // < 0: über einem Becken
  const imWasser = (x, y) => rand(x, y) > 0 || becken(x, y) < 0;
  const ufer = (x, y) => { // nächste Stelle auf dem Steg
    for (const [a, b, p, q] of STEG.tuempel) { const u = (x - a) / p, v = (y - b) / q, l = hyp(u, v); if (l < 1.12) { const w = l > 0.01 ? 1.13 / l : 0; return l > 0.01 ? [a + u * w * p, b + v * w * q] : [a, b + q * 1.13]; } }
    const d = rand(x, y); if (d <= -3) return [x, y]; const e = 0.5, gx = rand(x + e, y) - rand(x - e, y), gy = rand(x, y + e) - rand(x, y - e), l = hyp(gx, gy) || 1; return [x - gx / l * (d + 4), y - gy / l * (d + 4)];
  };
  // Sprünge des roten Garados: von wo nach wo. Immer aus dem Wasser über den Steg ins Wasser
  const [T1, T2] = STEG.tuempel, SPRUNG = [[T1[0], T1[1], T2[0], T2[1]], [T1[0], T1[1], 70, 78], [T1[0], T1[1], -34, 214]].flatMap(([a, b, c, d]) => [[a, b, c, d], [c, d, a, b], [216 - a, 424 - b, 216 - c, 424 - d], [216 - c, 424 - d, 216 - a, 424 - b]]);

  // ======== Dukatia: Gleis des Magnetzugs ========
  const GLEIS = { y: 212, h: 15, v: 430, lang: 196, x0: -70, x1: 286 };

  const KASTEN = { x: -36, y: -12, w: 288, h: 384 };
  const arenen = () => ({
    // Turmruine: der abgebrannte Turm in Teak City. Oben offen, morscher Boden, drei Lichter jagen hindurch (gelb, rot, blau, keine Tiere)
    turmruine: { n: 'Turmruine', em: '🔔', from: 100, fall: false, view: KASTEN, feet: { p: [[24, 94], [192, 94], [228, 130], [228, 294], [192, 330], [24, 330], [-12, 294], [-12, 130]] },
      crumb: [{ x: 62, y: 170, r: 14 }, { x: 154, y: 254, r: 14 }, { x: 158, y: 164, r: 12 }, { x: 58, y: 260, r: 12 }],
      haz: [{ k: 'lava', x: 24, y: 160, rx: 15, ry: 9, dps: 0.04 }, { k: 'lava', x: 192, y: 264, rx: 15, ry: 9, dps: 0.04 }],
      obst: [...paar(8, 212, 7, 'klarglocke', 0, { fix: true }), ...paar(40, 120, 7, 'glutpfosten', 110, { topple: true, v: 0 }), ...paar(178, 122, 7, 'glutpfosten', 110, { topple: true, v: 1 }),
        ...paar(76, 112, 5, 'urne', 24, { loot: 'heal', low: true, v: 0 }), ...paar(210, 176, 5, 'urne', 24, { loot: 'mix', low: true, v: 1 }),
        o(136, 108, 9, 'altar', 110, { secret: 'loot', only: ['fire', 'water', 'electric', 'psychic'] })],
      ev: ['lichter', 'balken'], wx: { p: 0.12, k: ['rain', 'dark'] }, tags: 'morscher Holzboden, drei rasende Lichter, Klarglocken',
      feat: ['Drei Lichter jagen durch den Turm. Das gelbe lähmt, das rote verbrennt (je 4 % Schaden). Das blaue heilt 6 % der max. KP und löscht Verbrennungen.', 'Klarglocken links und rechts: Elektro, Feuer oder Wasser ruft das passende Licht. Es trifft dann nur Gegner, das blaue heilt nur das eigene Team.', 'Morsche Dielen: Wer zu lange darauf steht, bricht ein und fällt durch. Die Löcher bleiben bis zum Ende des Kampfes.', 'Brennende Balken stürzen von oben herab: 7 % Schaden und Verbrennung.', 'Glutnester verbrennen. Wasser und Eis löschen sie, Feuer entfacht sie wieder.', 'Verkohlte Pfosten kippen um und treffen alle darunter. In Urnen liegen Beeren.', 'Im Altar liegt ein Schatz (Feuer, Wasser, Elektro oder Psycho öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // See des Zorns: ein breiter Holzsteg im See. Zwei Sender von Team Rocket machen das rote Garados wütend
    zornsee: { n: 'See des Zorns', em: '🎣', from: 100, fall: false, maze: true, view: KASTEN, feet: { p: [[-24, 84], [240, 84], [240, 340], [-24, 340]] }, levels: [], see: true, ufer, zone: (x, y) => imWasser(x, y) ? { w: true, z: 0 } : { z: 0 },
      spots: [[[24, 122], [54, 112], [90, 128], [126, 128], [162, 112], [192, 122]], [[24, 302], [54, 312], [90, 296], [126, 296], [162, 312], [192, 302]]],
      obst: [...paar(108, 108, 6, 'sender', 90, { fix: true }), ...paar(210, 172, 8, 'kahn', 130, { fix: true }), ...paar(30, 112, 5, 'steglampe', 70, { boom: 'fire', small: true }), ...paar(146, 106, 6, 'seefass', 60, { loot: 'heal' }), ...paar(4, 160, 6, 'seefass', 60, { loot: 'mix', v: 1 }),
        o(190, 116, 9, 'seetruhe', 110, { secret: 'loot', only: ['water', 'fighting', 'metal', 'dragon'] })],
      ev: ['zorn', 'woge'], wx: { p: 0.3, k: ['rain', 'fog', 'storm'] }, tags: 'Holzsteg mit zwei Becken, das rote Garados, hohe Wellen',
      feat: ['Der Kampfplatz ist ein breiter Holzsteg mit zwei offenen Becken, ringsum liegt der See.', 'Wer ins Wasser gestoßen wird, schwimmt zurück und ist 2 s langsamer. Verbrennungen löscht das Wasser.', 'Das rote Garados springt aus dem See über den Steg. Ein Schatten im Wasser zeigt vorher, wo. Wen es trifft, der erleidet 8 % Schaden und wird weggeschleudert.', 'Zwei Sender von Team Rocket machen es wütend. Elektro am Sender lockt es sofort an.', 'Sind beide Sender zerstört, wird der See ruhig: Garados kommt nicht wieder, und zwei Beeren treiben an.', 'Hohe Wellen rollen über den Steg und schieben alle ein Stück mit, nicht Wasser-Pokémon.', 'Lampen gehen in Flammen auf. Umgedrehte Kähne bieten Deckung, in Fässern liegen Beeren.', 'In der Truhe liegt ein Schatz (Wasser, Kampf, Metall oder Drache öffnet sie): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Dukatia City: nächtlicher Platz, mitten hindurch fährt der Magnetzug
    dukatia: { n: 'Dukatia City', em: '🌃', from: 100, fall: false, view: KASTEN, feet: { p: [[4, 94], [212, 94], [232, 114], [232, 310], [212, 330], [4, 330], [-16, 310], [-16, 114]] }, zug: true,
      obst: [...paar(16, 114, 7, 'automat', 80), ...paar(224, 156, 5, 'neonsaeule', 60, { boom: 'electric', small: true }), ...paar(-8, 160, 5, 'neonsaeule', 60, { boom: 'electric', small: true, v: 1 }), ...paar(56, 156, 7, 'telefonzelle', 120, { topple: true }),
        ...paar(76, 110, 6, 'paket', 40, { loot: 'heal', v: 0 }), ...paar(178, 112, 6, 'paket', 40, { loot: 'mix', v: 1 }), o(122, 106, 10, 'rolltor', 110, { secret: 'loot', only: ['fighting', 'metal', 'electric', 'dark'] })],
      ev: ['funk', 'pakete', 'blackout'], wx: { p: 0.15, k: ['rain', 'fog'] }, tags: 'Magnetzug mitten durch den Platz, Radioturm, Spielautomaten',
      feat: ['Der Magnetzug fährt etwa alle 15 s quer über den Platz. Vorher blinken die Lichter am Gleis rot. Wer auf dem Gleis steht, erleidet 10 % Schaden und wird zur Seite geschleudert.', 'Elektro auf dem Gleis ruft den Zug sofort (Pause 10 s).', 'Radioturm: Die Musikwelle gibt allen 4 s lang höheres Lauftempo.', 'Stromausfall: 6 s lang ist es dunkel, und die Reichweite sinkt um 25 %.', 'Das Kaufhaus wirft Pakete ab. Wer darunter steht, erleidet 5 % Schaden. In allen Paketen liegen Beeren.', 'Spielautomaten: Zerbricht einer, zeigen die Walzen, was passiert. Zwei Beeren, Rückenwind für das eigene Team oder eine Explosion.', 'Neonsäulen entladen sich, wenn sie zerbrechen, und lähmen. Telefonzellen kippen um.', 'Hinter dem Rolltor zum Untergrund liegt ein Schatz (Kampf, Metall, Elektro oder Finsternis öffnet es): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] }
  });

  // ======== Eigene Regeln. E = Env, siehe arenas.js ========
  // ---- Turmruine ---- Licht: Vorwarnung, Dauer, halbe Breite, Schaden, Heilung, Pause der Glocken · Balken: Umkreis, Schaden
  const LI_WARN = 1.4, LI_RUN = 0.6, LI_B = 14, LI_HIT = 0.04, LI_HEIL = 0.06, LI_NACH = 0.9, GLOCKE_CD = 12, GLOCKE_R = 8, BALK_R = 16, BALK_HIT = 0.07, FARBE = { gelb: 'electric', rot: 'fire', blau: 'water' };
  class Turmruine {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.lichter = []; this.glocke = -99; this.laeut = null; }
    // Licht der Farbe k quer durch (x, y) im Winkel a. src = wer es gerufen hat
    licht(k, x, y, a, t0, src) { const c = Math.cos(a), s = Math.sin(a) * 0.9, q = { k, x0: x - c * 230, y0: y - s * 230, x1: x + c * 230, y1: y + s * 230, t0, src: src || null, hit: new Set(), los: false, b: (this.S.rnd() - 0.5) * 24 }; this.lichter.push(q); return q; }
    touch(k, x, y, r, a) {
      const t = this.S.t; if (!a || t < this.glocke + GLOCKE_CD) return; const f = Object.keys(FARBE).find(q => FARBE[q] === k); if (!f) return;
      const g = this.S.rocks.find(o => o.kind === 'klarglocke' && ell(o.x, o.y, x, y) <= r + GLOCKE_R); if (!g) return;
      const L = (f === 'blau' ? this.S.alive().filter(b => !this.E.foe(a, b)) : this.S.foesOf(a)).filter(b => !b.sh).sort((p, q) => f === 'blau' ? p.hp / p.maxHp - q.hp / q.maxHp : ell(p.x, p.y, g.x, g.y) - ell(q.x, q.y, g.x, g.y)), z = L[0]; if (!z) return;
      this.glocke = t; this.laeut = { g, t0: t, k: f }; this.E.ev('glocke', { x: g.x, y: g.y, k: f }); this.licht(f, z.x, z.y, Math.atan2((z.y - g.y) / 0.9, z.x - g.x), t + 0.1, a);
    }
    broken() { }
    event(k, spot) {
      const E = this.E, S = this.S, t = S.t, rnd = S.rnd;
      if (k === 'lichter') { const F = Object.keys(FARBE), a0 = rnd() * 3.14; for (let i = 0; i < 3; i++) { const f = F.splice(Math.floor(rnd() * F.length), 1)[0], [x, y] = spot(); this.licht(f, x, y, a0 + i * 1.05 + (rnd() < 0.5 ? 3.14 : 0), t + 0.2 + i * LI_NACH); } return true; }
      if (k === 'balken') { for (let i = 0; i < 4; i++) { const [x, y] = i % 2 ? S.randomSpot(16) : spot(); E.later(t + 0.2 + i * 0.45, () => E.warn(x, y, BALK_R, 1.4, 'balken', L => { for (const f of L) { E.hurt(f, BALK_HIT, 'rockfall'); if (!f.alive) continue; if (!(E.wx && E.wx.k === 'rain')) f.st.burn = { until: S.t + 2.2, src: null }; E.push(f, x, y, 12); } E.smash(x, y, BALK_R, 'fire'); })); } return true; }
      return false;
    }
    step(t, dt, al) {
      const E = this.E, S = this.S; for (const c of E.crumb) if (c.st === 'hole') c.until = Infinity; // Löcher bleiben offen
      if (!this.lichter.length) return;
      for (const q of this.lichter) { const u = (t - q.t0 - LI_WARN) / LI_RUN; if (u < 0) continue; if (!q.los) { q.los = true; E.ev('licht', { k: q.k, x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 }); for (let i = 1; i < 10; i++) { const x = q.x0 + (q.x1 - q.x0) * i / 10, y = q.y0 + (q.y1 - q.y0) * i / 10; for (const h of E.haz) if (ell(h.x, h.y, x, y) < 34) E.react(h, FARBE[q.k], q.src); } }
        for (const f of al) { if (!f.alive || q.hit.has(f) || f.sh || f.hole) continue; const s = strecke(f.x, f.y, q.x0, q.y0, q.x1, q.y1); if (s.d > LI_B || s.u > u + 0.02) continue; q.hit.add(f); const geg = !q.src || E.foe(q.src, f);
          if (q.k === 'blau') { if (q.src && geg) continue; E.ev('lichtheil', { x: f.x, y: f.y }); S.heal(f, Math.round(f.maxHp * LI_HEIL)); f.st.burn = null; continue; }
          if (!geg) continue; E.ev('lichthit', { x: f.x, y: f.y, k: q.k }); E.hurt(f, LI_HIT, q.k === 'gelb' ? 'shock' : 'burn', q.src); if (!f.alive) continue; if (q.k === 'gelb') S.paralyze(f, 1.5); else f.st.burn = { until: t + 3.2, src: q.src }; } }
      this.lichter = this.lichter.filter(q => t < q.t0 + LI_WARN + LI_RUN + 0.7);
    }
    speed() { return 1; }
    steer(f, vx, vy) {
      const t = this.S.t; for (const q of this.lichter) { if (t < q.t0 || q.los || q.hit.has(f)) continue; const s = strecke(f.x, f.y, q.x0, q.y0, q.x1, q.y1), geg = !q.src || this.E.foe(q.src, f);
        if (q.k === 'blau') { if (q.src && geg || f.hp > f.maxHp * 0.85 || s.d < 7 || s.d > 60) continue; return [vx * 0.4 - s.nx * s.s * 1.2, vy * 0.4 - s.ny * s.s * 1.2]; } // ins blaue Licht hinein
        if (!geg) continue; const w = weg(f, vx, vy, s, LI_B + 9); if (w) return w; }
      return null;
    }
  }

  // ---- See des Zorns ---- Garados: Vorwarnung, Dauer des Sprungs, halbe Breite, Schaden · Aufprall im Wasser: Umkreis · Woge: Vorwarnung, Tempo, Schub
  const GA_WARN = 1.8, GA_RUN = 1.15, GA_B = 16, GA_HIT = 0.08, GA_CD = 10, PL_R = 36, WO_WARN = 1.3, WO_V = 150, WO_SCHUB = 24, WO_X = 60;
  const wogeX = (w, t) => { const q = (t - w.t0 - WO_WARN) * WO_V; return w.dir > 0 ? -WO_X + q : 216 + WO_X - q; };
  class Zornsee {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.sprung = null; this.woge = null; this.ruhe = 0; this.ruf = -99; }
    get sender() { return this.S.rocks.filter(o => o.kind === 'sender' && o.hp > 0).length; }
    springe(x, y, dt = 0) { // der Sprung, der am nächsten an (x, y) vorbeiführt
      if (this.sprung || this.ruhe) return false; const L = SPRUNG.map(p => [strecke(x, y, ...p).d + this.S.rnd() * 8, p]).sort((a, b) => a[0] - b[0]), [x0, y0, x1, y1] = L[0][1];
      this.sprung = { x0, y0, x1, y1, t0: this.S.t + dt, hit: new Set(), auf: false, ab: false }; return true;
    }
    touch(k, x, y, r, a) { const t = this.S.t; if (k !== 'electric' || t < this.ruf + GA_CD) return; const s = this.S.rocks.find(o => o.kind === 'sender' && o.hp > 0 && ell(o.x, o.y, x, y) <= r + o.r + 3); if (!s) return; const z = a && this.S.foesOf(a)[0]; if (this.springe(z ? z.x : 108, z ? z.y : 212, 0.2)) { this.ruf = t; this.E.ev('funkruf', { x: s.x, y: s.y }); } }
    broken(o) {
      const E = this.E; if (o.kind !== 'sender' || this.sender || this.ruhe) return; this.ruhe = this.S.t; if (this.sprung && !this.sprung.auf) this.sprung = null;
      E.ev('event', { k: 'ruhe', n: 'DER SEE WIRD RUHIG' }); for (const [x, y] of [[96, 180], [120, 244]]) E.drop('mix', x, y);
    }
    event(k, spot) {
      const t = this.S.t; if (k === 'zorn' && !this.ruhe) { const [x, y] = spot(); this.springe(x, y, 0.2); return true; }
      if (k === 'woge' || k === 'zorn') { this.woge = { t0: t, dir: this.S.rnd() < 0.5 ? -1 : 1, hit: new Set() }; return true; }
      return false;
    }
    platsch(x, y, stark) { // Wasser spritzt über den Steg
      const E = this.E, S = this.S; E.ev('platsch', { x, y, stark }); for (const f of E.near(x, y, PL_R)) { f.st.burn = null; if (stark && f.alive) E.push(f, x, y, 14); }
      for (const o of S.rocks) if (o.burn && ell(o.x, o.y, x, y) < PL_R + 8) o.burn = 0;
    }
    step(t, dt, al) {
      const E = this.E, S = this.S, p = this.sprung, w = this.woge;
      if (p) { const u = (t - p.t0 - GA_WARN) / GA_RUN; if (u >= 0 && !p.auf) { p.auf = true; this.platsch(p.x0, p.y0, false); } if (u >= 1 && !p.ab) { p.ab = true; this.platsch(p.x1, p.y1, true); } if (u > 1.7) this.sprung = null;
        if (u >= 0 && u < 1.05) for (const f of al) { if (!f.alive || p.hit.has(f) || f.sh || f.flyUntil > t) continue; const s = strecke(f.x, f.y, p.x0, p.y0, p.x1, p.y1); if (s.d > GA_B || abs(s.u - u) > 0.2) continue; p.hit.add(f); E.ev('garahit', { x: f.x, y: f.y }); E.hurt(f, GA_HIT, 'stomp'); if (f.alive) S.knock(f, s.nx * s.s, s.ny * s.s, 30, null); } }
      if (w) { const x = wogeX(w, t); if (w.dir > 0 ? x > 216 + WO_X : x < -WO_X) this.woge = null; else if (t > w.t0 + WO_WARN) {
          for (const f of al) if (f.alive && !w.hit.has(f) && (x - f.x) * w.dir > 0) { w.hit.add(f); if (f.flyUntil > t || f.floatUntil > t || f.sh || f.hop) continue; f.st.burn = null; if (f.ck === 'water' || f.ck2 === 'water') continue; E.ev('gischt', { x: f.x, y: f.y }); S.knock(f, w.dir, 0, WO_SCHUB, null); }
          for (const o of S.rocks) if (o.burn && abs(o.x - x) < 8) o.burn = 0; } }
    }
    speed() { return 1; }
    steer(f, vx, vy, out) {
      const p = this.sprung, t = this.S.t; if (p && t > p.t0 + 1 && !p.hit.has(f) && t < p.t0 + GA_WARN + GA_RUN * 0.8) { const q = weg(f, vx, vy, strecke(f.x, f.y, p.x0, p.y0, p.x1, p.y1), GA_B + 9, 1.4); if (q) { vx = q[0]; vy = q[1]; } }
      const e = 7, d0 = rand(f.x, f.y), b0 = becken(f.x, f.y); // Abstand zur Kante
      if (d0 > -e) { const gx = rand(f.x + 1, f.y) - rand(f.x - 1, f.y), gy = rand(f.x, f.y + 1) - rand(f.x, f.y - 1); vx -= gx * 0.35; vy -= gy * 0.35; } else if (b0 < e) { const gx = becken(f.x + 1, f.y) - becken(f.x - 1, f.y), gy = becken(f.x, f.y + 1) - becken(f.x, f.y - 1); vx += gx * 0.35; vy += gy * 0.35; }
      return [vx, vy];
    }
  }

  // ---- Dukatia City ---- Zug: erste Fahrt, Pause (je mit Zufall), Vorwarnung, Schaden, Stoß · Paket: Umkreis, höchstens so viele
  const ZUG_1 = [6, 4], ZUG_P = [13, 4], ZUG_WARN = 2, ZUG_HIT = 0.1, ZUG_STOSS = 36, ZUG_CD = 10, PAK_R = 13, PAK_MAX = 4, FUNK_T = 2.2, FUNK = [108, 40];
  const zugX = (z, t) => { const q = (t - z.t0 - ZUG_WARN) * GLEIS.v; return z.dir > 0 ? GLEIS.x0 + q : GLEIS.x1 - q; }; // Spitze des Zugs
  const zugWeg = (GLEIS.x1 - GLEIS.x0 + GLEIS.lang) / GLEIS.v;
  class Dukatia {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.zug = null; this.next = ZUG_1[0] + E.sim.rnd() * ZUG_1[1]; this.ruf = -99; this.funk = null; }
    fahre() { const t = this.S.t; if (this.zug) return false; this.zug = { t0: t, dir: this.S.rnd() < 0.5 ? -1 : 1, hit: new Set(), da: false }; this.next = t + ZUG_P[0] + this.S.rnd() * ZUG_P[1]; this.E.ev('zugwarn', { x: 108, y: GLEIS.y }); return true; }
    touch(k, x, y, r, a) { const t = this.S.t; if (k === 'electric' && a && t > this.ruf + ZUG_CD && abs(y - GLEIS.y) < r * 0.75 + GLEIS.h * 0.6 && this.fahre()) this.ruf = t; }
    broken(o, a) {
      if (o.kind !== 'automat') return; const E = this.E, S = this.S, t = S.t, w = Math.floor(S.rnd() * 3); E.ev('walzen', { x: o.x, y: o.y, w });
      E.later(t + 0.5, () => { if (w === 0) { E.drop('mix', o.x - 8, o.y + 6); E.drop('mix', o.x + 8, o.y + 6); } else if (w === 1) { for (const f of S.alive()) if (a && !E.foe(a, f) || !a) f.st.haste = Math.max(f.st.haste || 0, t + 5); } else { E.ev('boom', { x: o.x, y: o.y, r: 30, k: 'fire' }); for (const f of E.near(o.x, o.y, 30)) { E.hurt(f, 0.07, 'blast', a); if (f.alive) E.push(f, o.x, o.y, 18, a); } } });
    }
    platz(x, y) { return abs(y - GLEIS.y) > 34 && !this.S.rocks.some(o => ell(o.x, o.y, x, y) < o.r + 22) && y > 112 && y < 318 && x > 6 && x < 210; }
    event(k, spot) {
      const E = this.E, S = this.S, t = S.t;
      if (k === 'blackout' && !E.wx) { E.weather('dark', 6, true); return true; }
      if (k === 'funk' || k === 'blackout') { this.funk = { t0: t + 0.4, hit: new Set() }; return true; }
      if (k === 'pakete') { for (let i = 0; i < 3; i++) { let p = spot(); for (let n = 0; n < 14 && !this.platz(...p); n++) p = S.randomSpot(18); if (!this.platz(...p)) continue; const [x, y] = p;
          E.later(t + 0.2 + i * 0.6, () => E.warn(x, y, PAK_R, 1.7, 'paket', L => { for (const f of L) { E.hurt(f, 0.05, 'rockfall'); if (f.alive) E.push(f, x, y, 14); } if (S.rocks.filter(o => o.ab && o.hp > 0).length < PAK_MAX) S.rocks.push({ x, y, r: 6, kind: 'paket', hp: 40, maxHp: 40, t0: S.t, until: Infinity, obst: true, loot: 'mix', ab: true, v: i % 2 }); })); } return true; }
      return false;
    }
    step(t, dt, al) {
      const E = this.E, S = this.S; if (!this.zug && t >= this.next) this.fahre(); const z = this.zug;
      if (z) { const x = zugX(z, t), h = x - z.dir * GLEIS.lang; if (t > z.t0 + ZUG_WARN + zugWeg) this.zug = null; else if (t > z.t0 + ZUG_WARN) { if (!z.da) { z.da = true; E.ev('zug', { x: 108, y: GLEIS.y, dir: z.dir }); }
          for (const f of al) if (f.alive && !z.hit.has(f) && !f.sh && !f.hop && !(f.flyUntil > t) && abs(f.y - GLEIS.y) < GLEIS.h && f.x > Math.min(x, h) && f.x < Math.max(x, h)) { z.hit.add(f); E.ev('zughit', { x: f.x, y: f.y }); E.hurt(f, ZUG_HIT, 'crash'); if (f.alive) S.knock(f, z.dir * 0.45, f.y < GLEIS.y ? -0.9 : 0.9, ZUG_STOSS, null); } } }
      const w = this.funk; if (w) { const r = (t - w.t0) / FUNK_T * 380; if (t > w.t0 + FUNK_T) this.funk = null; else for (const f of al) if (f.alive && !w.hit.has(f) && hyp(f.x - FUNK[0], f.y - FUNK[1]) < r) { w.hit.add(f); f.st.haste = Math.max(f.st.haste || 0, t + 4); E.ev('takt', { x: f.x, y: f.y }); } }
    }
    speed() { return 1; }
    steer(f, vx, vy) { // runter vom Gleis und erst wieder darüber, wenn der Zug weg ist
      const z = this.zug, t = this.S.t; if (!z || t < z.t0 + 1.2) return null; const d = f.y - GLEIS.y, s = sg(d) || 1; if (t > z.t0 + ZUG_WARN) { const e = zugX(z, t) - z.dir * GLEIS.lang; if ((e - f.x) * z.dir > 14) return null; }
      if (abs(d) < GLEIS.h + 5) return [vx * 0.3, s * 1.4, true]; if (abs(d) < GLEIS.h + 16 && vy * s < 0) return [vx, 0]; return null;
    }
  }

  const api = { arenen, KLASSEN: { turmruine: Turmruine, zornsee: Zornsee, dukatia: Dukatia }, ids: ['turmruine', 'zornsee', 'dukatia'],
    TITEL: { lichter: 'DREI LICHTER!', balken: 'BRENNENDE BALKEN!', zorn: 'DAS ROTE GARADOS!', woge: 'HOHE WELLE!', funk: 'MUSIK AUS DEM RADIOTURM', pakete: 'PAKETE VOM KAUFHAUS!', blackout: 'STROMAUSFALL!' },
    FARBEN: { lichter: '#ffe07a', balken: '#ff8a3a', zorn: '#ff5a5a', woge: '#7ae0e8', ruhe: '#9af0e0', funk: '#ff9ad8', pakete: '#ffcf48', blackout: '#8a8ae0' },
    STEG, rand, becken, imWasser, ufer, SPRUNG, GLEIS, FUNK, FUNK_T, strecke, wogeX, zugX, zugWeg, LI_WARN, LI_RUN, LI_B, GA_WARN, GA_RUN, GA_B, WO_WARN, ZUG_WARN, GLOCKE_CD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Johto = api;
})(typeof self !== 'undefined' ? self : this);
