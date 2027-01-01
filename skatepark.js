// Skatepark (Kalos, Wunsch von Jan). Vorbild: die Karte „Skatepark“ (swsh8-242) mit türkisem Platz, weißen Linien und tiefen Becken, dazu der Skatepark auf Route 5 aus Pokémon X und Y.
// Hier stehen Aufbau, Höhen, Texte und Regeln, gemalt wird in arena-skatepark.js. Alles außer der Graffitiwand ist punktgespiegelt um (108, 212). Keine Tiere. Ohne DOM, in Node testbar.
(function (root) {
  const AN = false; // abgeschaltet bis zum Update mit Kalos, steht so lange in keiner Liste
  const hyp = Math.hypot, abs = Math.abs, sg = Math.sign, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), weich = q => { q = cl(q); return q * q * (3 - 2 * q); };
  const MX = 108, MY = 212, o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, ...a) => [o(x, y, ...a), o(MX * 2 - x, MY * 2 - y, ...a)];

  // ======== Gelände: Becken in der Mitte (negativ), Quarterpipes links und rechts, zwei Sprungrampen ========
  const KREISE = [[80, 199, 27], [136, 225, 27], [108, 212, 23]], HOCH = 0.84, TIEF = 15, WAND = 17;
  const becken = (x, y) => { let s = 0; for (const [a, b, r] of KREISE) s += Math.exp(-(hyp(x - a, (y - b) / HOCH) - r) / 4); return -4 * Math.log(s); }; // < 0: im Becken (ungefähr Pixel bis zur Kante)
  const QP = { x: 95, b: 17, h: 15, y0: 140, y1: 284 }, quarter = (x, y) => { const q = cl((abs(x - MX) - QP.x) / QP.b); return q > 0 ? QP.h * q * q * weich((y - QP.y0 + 7) / 7) * weich((QP.y1 + 7 - y) / 7) : 0; };
  const RAMPEN = [{ x: 122, y: 155, s: 1 }, { x: 94, y: 269, s: -1 }], RB = 17, RL = 12, RH = 11, aufRampe = (p, x, y) => abs(x - p.x) <= RB && abs(y - p.y) <= RL, rampeU = (p, y) => ((y - p.y) * p.s + RL) / (2 * RL);
  const grund = (x, y) => { const d = becken(x, y); return (d < 0 ? -TIEF * (1 - (1 - Math.min(1, -d / WAND)) ** 2) : 0) + quarter(x, y); };
  const hoehe = (x, y) => { for (const p of RAMPEN) if (aufRampe(p, x, y)) return RH * rampeU(p, y) ** 1.5; return grund(x, y); };
  const steil = (x, y) => [(grund(x + 1, y) - grund(x - 1, y)) / 2, (grund(x, y + 1) - grund(x, y - 1)) / 2];
  const SCHIENEN = [{ a: [20, 168], b: [34, 258] }, { a: [196, 256], b: [182, 166] }], SCH_H = 9;
  // Platz: Rechteck mit runden Ecken. rand = Abstand zum Rand, > 0 innen
  const R = { x: 112, y: 108, r: 34 }, rand = (x, y) => { const a = abs(x - MX) - R.x + R.r, b = abs(y - MY) - R.y + R.r; return R.r - (hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0)); };
  const feet = (() => { const p = []; for (const [sx, sy, w] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 6; i++) { const a = (w + i / 6) * Math.PI / 2; p.push([MX + sx * (R.x - R.r) + Math.cos(a) * R.r, MY + sy * (R.y - R.r) + Math.sin(a) * R.r]); } return { p }; })();

  const arena = () => ({ n: 'Skatepark', em: '🛹', fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet,
    obst: [o(84, 122, 10, 'swand', 110, { secret: 'loot', only: ['fighting', 'metal', 'dark', 'normal'] }), ...paar(170, 130, 9, 'sblaster', 99999, { fix: true }), ...paar(52, 146, 6, 'sdose', 40, { low: true }), ...paar(24, 130, 7, 'skbaum', 70, { loot: 'heal' }), ...paar(154, 168, 5, 'stonne', 45, { loot: 'mix', low: true }), ...paar(130, 118, 7, 'sbank', 80, { low: true, fix: true })],
    ev: ['bretter', 'bass'], wx: { p: 0.3, k: ['sun', 'rain'] }, tags: 'Becken, Sprungrampen, Schienen, rollende Skateboards',
    feat: ['Wer über eine Sprungrampe oder Schiene geht oder die Quarterpipes am Rand berührt, bekommt Schwung: 3 Sekunden doppeltes Lauftempo, und der nächste Treffer eines Nahkämpfers macht 25 % mehr Schaden.', 'Die zwei Sprungrampen tragen im hohen Bogen über das Becken. Die Landung trifft Gegner daneben mit 7 % Schaden.', 'Auf den orangen Schienen rutscht man quer über den Platz und stößt Gegner zur Seite.', 'Im Becken geht es bergab schneller und bergauf langsamer. Die Hälfte der Fernangriffe von außen fliegt darüber hinweg.', 'Wer gegen eine Quarterpipe gestoßen wird, rollt zurück.', 'Skateboards rollen los, wenn man sie berührt oder trifft. Sie machen Gegnern 3 % Schaden.', 'Jeder Treffer auf einen Ghettoblaster gibt einen Beat ab, der Gegner daneben wegschiebt. Nach 8 Treffern dreht er voll auf.', 'Spraydosen platzen: Auf der frischen Farbe wird man 50 % weiter weggestoßen. Wasser wäscht sie ab.', 'Wasser und Regen füllen das Becken, darin wird man langsamer. Elektro setzt das Wasser unter Strom, Eis friert es zu, Feuer lässt es verdampfen.', 'In Bäumen und Tonnen liegen Beeren.', 'Hinter der Graffitiwand liegt ein Schatz (Kampf, Metall, Finsternis oder Farblos öffnet sie): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte von Claude gesetzt ========
  const SCHWUNG_T = 3, SCHWUNG_CD = 4, SCHWUNG_DMG = 1.25, SPRUNG_T = 0.85, SPRUNG_W = 92, SPRUNG_H = 46, LAND_R = 20, LAND_HIT = 0.07, SCH_V = 165, SCH_R = 9, SCH_HIT = 0.04, MISS = 0.5, BERGAUF = 0.68, BERGAB = 1.25;
  const BEAT_CD = 0.55, BEAT_R = 52, BEAT_K = 15, BEAT_VOLL = 8, BR_HIT = 0.03, BR_WILD = 0.05, BR_V = 150, BR_ROLL = 0.55, WILD_V = 205, WILD_WARN = 1.3, FARB_R = 27, FARB_T = 10, FARB_K = 1.5, NASS_AB = 0.25, NASS_V = 0.75, EIS_T = 8, STROM_T = 2;
  const BRETTER = [[60, 170], [156, 254], [44, 300], [172, 124]];
  const typ = (f, k) => f.k === k || f.ck === k || f.ck2 === k, nah = f => f.trig <= 60;
  class Skatepark {
    constructor(E) { this.E = E; this.S = E.sim; this.bretter = BRETTER.map(([x, y], i) => this.brett(x, y, i)); this.gassen = []; this.farben = []; this.lv = 0; this.eis = 0; this.strom = 0; this.stromA = null; this.tupfT = 0; this.nr = 4; }
    brett(x, y, i) { return { x, y, z: hoehe(x, y), vx: 0, vy: 0, vz: 0, w: i * 1.9 + 0.4, vw: 0, i, v: i % 4, luft: false, by: null, byT: -9, hit: new Map(), t0: 0 }; }
    amBoden(f, t) { return !(f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.hop || f.slip || f.sh || f.hole || (f.dash && f.dash.until > t)); }
    frei(f, t) { return this.amBoden(f, t) && !(f.item === 'heavy' || this.S.magOn(f) || f.holdUntil > t || f.st.root > t || f.st.stun > t || f.st.sleep > t || f.busyUntil > t) && t - f.enterT > 0.6; }
    get spiegel() { return -TIEF + 9 * this.lv; } // Höhe des Wassers
    nass(x, y) { return this.lv > NASS_AB && becken(x, y) < 0 && grund(x, y) < this.spiegel; }
    schwung(f) { const t = this.S.t; if (!f.alive || f.schwT > t) return false; f.schwT = t + SCHWUNG_CD; f.schwung = { t0: t, until: t + SCHWUNG_T, zu: null }; f.st.haste = Math.max(f.st.haste || 0, t + SCHWUNG_T); this.E.ev('schwung', { x: f.x, y: f.y }); return true; }

    touch(k, x, y, r, a) {
      const E = this.E, S = this.S, t = S.t; if (t < 0) return;
      if (t > this.tupfT && rand(x, y) > 0) { this.tupfT = t + 0.05; E.ev('tupf', { x, y, r, k }); }
      for (const b of this.bretter) if (!b.wild && ell(b.x, b.y, x, y) < r + 9 && !(b.stossT > t)) { const l = hyp(b.x - x, b.y - y) || 1; b.stossT = t + 0.3; this.stossen(b, (b.x - x) / l || 0.7, (b.y - y) / l || 0.4, BR_V * 0.9, a); }
      if (a) for (const s of S.rocks) if (s.kind === 'sblaster' && ell(s.x, s.y, x, y) <= r + s.r + 5) this.beat(s, a);
      if (k === 'water') for (const q of this.farben) if (q.until > t + 0.5 && ell(q.x, q.y, x, y) < r + q.r * 0.7) { q.until = t + 0.5; E.ev('abgewaschen', { x: q.x, y: q.y }); }
      if (becken(x, y) < r * 0.4) {
        if (k === 'water' && !(this.nassT > t)) { this.nassT = t + 0.4; this.lv = Math.min(1, this.lv + 0.34); E.ev('wasser', { x, y }); }
        else if (k === 'fire' && (this.lv > 0.05 || this.eis > t) && !(this.nassT > t)) { this.nassT = t + 0.4; this.eis = 0; this.lv = Math.max(0, this.lv - 0.5); E.ev('dampf', { x, y }); }
        else if (this.lv > NASS_AB && k === 'ice' && !(this.eis > t)) { this.eis = t + EIS_T; this.strom = 0; E.ev('zugefroren', { x: MX, y: MY }); }
        else if (this.lv > NASS_AB && k === 'electric' && !(this.eis > t) && !(this.strom > t)) { this.strom = t + STROM_T; this.stromT = t; this.stromA = a || null; E.ev('strom', { x, y }); }
      }
    }
    broken(q, a) { if (q.kind !== 'sdose') return; const E = this.E, t = this.S.t; this.farben.push({ x: q.x, y: q.y, r: FARB_R, t0: t, until: t + FARB_T, c: this.farben.length + (q.x > MX ? 1 : 0) }); if (this.farben.length > 6) this.farben.shift(); E.ev('farbe', { x: q.x, y: q.y, c: this.farben[this.farben.length - 1].c }); for (const f of E.near(q.x, q.y, FARB_R)) if (!a || E.foe(a, f)) E.push(f, q.x, q.y, 14, a); }

    // Ghettoblaster: schiebt weg, a = wer ihn getroffen hat (dann nur dessen Gegner)
    beat(s, a, voll) { const E = this.E, S = this.S, t = S.t; if (!voll && s.beatT > t - BEAT_CD) return; s.beatT = t; s.beatN = (s.beatN || 0) + (voll ? 0 : 1); E.ev('beat', { x: s.x, y: s.y, voll: !!voll, r: BEAT_R });
      for (const f of E.near(s.x, s.y, BEAT_R * (voll ? 1.35 : 1))) if (this.amBoden(f, t) && (!a || E.foe(a, f))) E.push(f, s.x, s.y, BEAT_K, a);
      for (const b of this.bretter) if (!b.wild && ell(b.x, b.y, s.x, s.y) < BEAT_R) { const l = hyp(b.x - s.x, b.y - s.y) || 1; this.stossen(b, (b.x - s.x) / l, (b.y - s.y) / l, 90, a, 34); }
      if (!voll && s.beatN >= BEAT_VOLL) { s.beatN = 0; E.ev('event', { k: 'bass', n: TITEL.bass }); this.bass(s, a); } }
    bass(s, a) { const t = this.S.t; s.vollT = t + 3; for (let i = 0; i < 4; i++) this.E.later(t + 0.5 + i * 0.62, () => this.beat(s, a, true)); }

    event(k) {
      const S = this.S, t = S.t, rnd = S.rnd;
      if (k === 'bass') { for (const s of S.rocks) if (s.kind === 'sblaster') this.bass(s, null); return true; }
      if (k === 'bretter') { const L = [146, 176, 206, 236, 266, 292], dreh = rnd() < 0.5 ? 1 : 0; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
        L.slice(0, 5).forEach((y, i) => { const t0 = t + 0.1 + i * 0.32, dir = (i + dreh) % 2 ? 1 : -1; this.gassen.push({ y, dir, t0, t1: t0 + WILD_WARN, until: t0 + WILD_WARN + 1.2 });
          this.E.later(t0 + WILD_WARN, () => { const b = this.brett(MX - dir * 118, y, this.nr++); Object.assign(b, { wild: true, vx: dir * WILD_V, w: dir > 0 ? 0 : Math.PI, t0: S.t }); this.bretter.push(b); this.E.ev('brettlos', { x: b.x, y, dir }); }); }); return true; }
      return false;
    }

    // ---- Skateboards: rollen bergab, springen über die Rampen, prallen ab ----
    stossen(b, ux, uy, v, by, hoch = 0) { b.vx = b.vx * 0.3 + ux * v; b.vy = b.vy * 0.3 + uy * v * 0.85; b.by = by || null; b.byT = this.S.t; if (hoch) { b.vz = hoch; b.luft = true; } b.vw = (this.S.rnd() - 0.5) * 5; b.hit.clear(); this.E.ev('brettlos', { x: b.x, y: b.y }); }
    rollen(b, t, dt, al) {
      const E = this.E, S = this.S, v0 = hyp(b.vx, b.vy); 
      if (!b.wild) { if (!b.luft) { const [gx, gy] = steil(b.x, b.y); b.vx -= gx * 260 * dt; b.vy -= gy * 260 * dt; const f = Math.exp(-BR_ROLL * dt) , l = hyp(b.vx, b.vy); const q = l > 0.01 ? Math.max(0, l * f - 9 * dt) / l : 0; b.vx *= q; b.vy *= q; } }
      b.x += b.vx * dt; b.y += b.vy * dt; if (!b.wild && hoehe(b.x, b.y) > b.z + 4) for (const p of RAMPEN) if (aufRampe(p, b.x, b.y)) { const q = RB - abs(b.x - p.x) < RL - abs(b.y - p.y); if (q) { b.x = p.x + sg(b.x - p.x) * (RB + 0.5); b.vx *= -0.5; } else { b.y = p.y + sg(b.y - p.y) * (RL + 0.5); b.vy *= -0.5; } if (v0 > 40) E.ev('klack', { x: b.x, y: b.y }); } // prallt an der Seite der Rampe ab
      const h = hoehe(b.x, b.y), soll = b.z + (b.luft ? b.vz * dt : 0);
      if (b.luft) { b.vz -= 230 * dt; b.z += b.vz * dt; if (b.z <= h) { b.z = h; b.luft = false; if (b.vz < -25) E.ev('klack', { x: b.x, y: b.y }); b.vz = 0; } }
      else if (h < b.z - 2.5 && v0 > 50) { b.luft = true; b.vz = v0 * 0.34; } else { b.vz = (h - b.z) / dt * 0.5; b.z = h; }
      if (b.wild) { if (b.x < MX - 124 || b.x > MX + 124) return false; } else if (rand(b.x, b.y) < 3) { const a = Math.atan2(MY - b.y, MX - b.x), n = abs(b.x - MX) > R.x - 5 ? [sg(MX - b.x), 0] : abs(b.y - MY) > R.y - 5 ? [0, sg(MY - b.y)] : [Math.cos(a), Math.sin(a)], p = b.vx * n[0] + b.vy * n[1]; if (p < 0) { b.vx -= 1.6 * p * n[0]; b.vy -= 1.6 * p * n[1]; if (p < -40) E.ev('klack', { x: b.x, y: b.y }); } b.x += n[0]; b.y += n[1]; }
      const v = hyp(b.vx, b.vy); if (v > 4) { const z = Math.atan2(b.vy / HOCH, b.vx); let d = (z - b.w) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; b.w += b.luft ? b.vw * dt * 2 : d * Math.min(1, dt * 9); }
      if (v > 25) for (const q of S.rocks) { if (!(q.hp > 0) || b.z > 9) continue; const d = ell(b.x, b.y, q.x, q.y); if (d > q.r + 5) continue; const nx = (b.x - q.x) / (d || 1), ny = (b.y - q.y) / (d || 1), p = b.vx * nx + b.vy * ny; if (p >= 0) continue; if (b.wild && b.hit.has(q)) continue; b.hit.set(q, t); if (q.kind === 'sblaster') { if (b.by) this.beat(q, b.by); } else if (v > 70 && !q.secret) S.hitObst(q, 15, b.by, null); E.ev('klack', { x: b.x, y: b.y }); if (!b.wild) { b.vx -= 1.5 * p * nx; b.vy -= 1.5 * p * ny; } break; }
      for (const f of al) { if (!f.alive || !this.amBoden(f, t) || b.z > hoehe(f.x, f.y) + 12 || ell(f.x, f.y, b.x, b.y) > 12 || b.hit.get(f) > t - 0.8) continue;
        if (b.wild || v > 70 && f !== b.by) { if (b.wild ? false : b.by && !E.foe(b.by, f)) continue; b.hit.set(f, t); E.ev('brettHit', { x: f.x, y: f.y }); E.hurt(f, b.wild ? BR_WILD : BR_HIT, 'crash', b.by); if (f.alive) S.knock(f, b.vx / (v || 1), b.vy / (v || 1), b.wild ? 18 : 10, b.by); if (!b.wild) { b.vx *= -0.35; b.vy *= -0.35; b.vz = 30; b.luft = true; } }
        else if (v < 60 && f.moving && !(f.kickT > t)) { f.kickT = t + 0.9; b.hit.set(f, t); const dx = f.skX == null ? 0 : f.x - f.skX, dy = f.skX == null ? 0 : f.y - f.skY, l = hyp(dx, dy); const ux = l > 0.05 ? dx / l : (b.x - f.x) / 12, uy = l > 0.05 ? dy / l : (b.y - f.y) / 12; this.stossen(b, ux, uy, BR_V, f); } }
      return true;
    }

    // ---- Sprung und Schiene ----
    springt(f, p) { const S = this.S, E = this.E, t = S.t, g = f.tgt && f.tgt.alive ? f.tgt : null; f.rampT = t + 4; let x = f.x, y = f.y + p.s * SPRUNG_W; if (g) { x = f.x + cl(g.x - f.x, -34, 34); const d = (g.y - f.y) * p.s; if (d > 62 && d < 128) y = g.y - p.s * 11; } [x, y] = S.clampXY(x, y, 0.95); f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + SPRUNG_T, x0: f.x, y0: f.y, x, y, h: SPRUNG_H, h0: RH }; f.trick = { k: (f.trN = (f.trN || 0) + 1) % 3, t0: t, t1: t + SPRUNG_T, s: p.s }; f.flyUntil = Math.max(f.flyUntil || 0, t + SPRUNG_T); f.busyUntil = Math.max(f.busyUntil || 0, t + SPRUNG_T); E.ev('absprung', { x: f.x, y: f.y });
      E.later(t + SPRUNG_T, () => { if (!f.alive) return; S.collide(f); S.clamp(f); E.ev('landung', { x: f.x, y: f.y }); this.schwung(f); for (const b of E.near(f.x, f.y, LAND_R)) if (E.foe(f, b)) { E.hurt(b, LAND_HIT, 'stomp', f); E.push(b, f.x, f.y, 12, f); } }); }
    rutscht(f, s, dir) { const S = this.S, t = S.t, [a, b] = dir > 0 ? [s.a, s.b] : [s.b, s.a], T = hyp(b[0] - a[0], b[1] - a[1]) / SCH_V; f.railT = t + 5; f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + T, x0: a[0], y0: a[1], x: b[0], y: b[1], h: 0.01, grind: true }; f.x = a[0]; f.y = a[1]; f.busyUntil = Math.max(f.busyUntil || 0, t + T); f.grind = { s, t0: t, t1: t + T, ux: (b[0] - a[0]) / (T * SCH_V), uy: (b[1] - a[1]) / (T * SCH_V), hit: new Set() }; this.E.ev('aufschiene', { x: a[0], y: a[1] }); this.E.later(t + T, () => { if (!f.alive) return; S.collide(f); S.clamp(f); this.E.ev('abschiene', { x: f.x, y: f.y }); this.schwung(f); }); }
    step(t, dt, al) {
      const E = this.E, S = this.S, rg = !!(E.wx && E.wx.k === 'rain');
      if (rg && !(this.eis > t)) this.lv = Math.min(1, this.lv + 0.22 * dt); else if (!(this.eis > t) && this.lv > 0) this.lv = Math.max(0, this.lv - 0.055 * dt);
      if (this.farben.length) this.farben = this.farben.filter(q => q.until > t - 0.1); if (this.gassen.length) this.gassen = this.gassen.filter(q => q.until > t);
      if (this.strom > t && this.stromT <= t) { this.stromT = t + 0.6; for (const f of al) if (f.alive && this.amBoden(f, t) && this.nass(f.x, f.y)) { E.hurt(f, 0.03, 'shock', this.stromA); if (f.alive) S.paralyze(f, 1.2); } }
      for (const f of al) { if (!f.alive) continue;
        if (f.grind) { if (t >= f.grind.t1 || !f.hop) f.grind = null; else for (const b of al) if (b.alive && !f.grind.hit.has(b) && E.foe(f, b) && this.amBoden(b, t) && ell(b.x, b.y, f.x, f.y) < 17) { f.grind.hit.add(b); E.ev('brettHit', { x: b.x, y: b.y }); E.hurt(b, SCH_HIT, 'crash', f); const g = (b.x - f.x) * -f.grind.uy + (b.y - f.y) * f.grind.ux >= 0 ? 1 : -1; if (b.alive) S.knock(b, -f.grind.uy * g, f.grind.ux * g, 16, f); } }
        if (this.frei(f, t)) { const mx = f.skX == null ? 0 : f.x - f.skX, my = f.skX == null ? 0 : f.y - f.skY, kb = f.kb && f.kb.until > t;
          if (!kb && !(f.rampT > t)) for (const p of RAMPEN) if (aufRampe(p, f.x, f.y) && rampeU(p, f.y) > 0.5 && my * p.s > 0.05) { this.springt(f, p); break; }
          if (!kb && !f.hop && !(f.railT > t) && f.tgt && f.tgt.alive) for (const s of SCHIENEN) for (const d of [1, -1]) { const [a, b] = d > 0 ? [s.a, s.b] : [s.b, s.a]; if (!f.hop && ell(f.x, f.y, a[0], a[1]) < SCH_R && (f.railZ === s || (f.tgt.y - a[1]) * (b[1] - a[1]) > 0 && hyp(f.tgt.x - a[0], f.tgt.y - a[1]) > 70)) this.rutscht(f, s, d); }
          if (!f.hop && quarter(f.x, f.y) > 4 && hyp(mx, my) > 0.1) this.schwung(f); }
        f.skX = f.x; f.skY = f.y; }
      this.bretter = this.bretter.filter(b => this.rollen(b, t, dt, al) !== false);
    }
    // Nahkämpfer nehmen Rampe oder Schiene, wenn sie dadurch schneller am Ziel sind
    aim(f, b) {
      const t = this.S.t; f.railZ = null; if (!nah(f) || f.item === 'heavy') return null; const d0 = hyp(b.x - f.x, b.y - f.y); if (d0 < 76) return null;
      if (!(f.rampT > t)) for (const p of RAMPEN) { const fx = p.x, fy = p.y - p.s * (RL + 4), auf = abs(f.x - p.x) < RB - 3 && (f.y - p.y) * p.s > -RL - 7 && (f.y - p.y) * p.s < RL; if ((b.y - p.y) * p.s < 60) continue; if (auf) return [p.x + cl(f.x - p.x, -12, 12), p.y + p.s * (RL + 10)]; const d = hyp(fx - f.x, fy - f.y); if (d < 62 && (p.y - f.y) * p.s > 0 && d + hyp(b.x - p.x, b.y - p.y - p.s * SPRUNG_W) + 20 < d0) return [fx, fy]; }
      if (!(f.railT > t)) for (const s of SCHIENEN) for (const [a, e] of [[s.a, s.b], [s.b, s.a]]) { const d = hyp(a[0] - f.x, a[1] - f.y); if (d < 52 && d + hyp(b.x - e[0], b.y - e[1]) + 24 < d0) { f.railZ = s; return [a[0], a[1]]; } }
      return null;
    }
    speed(f) { const t = this.S.t; return this.nass(f.x, f.y) && !(this.eis > t) && this.amBoden(f, t) && !typ(f, 'water') ? NASS_V : 1; }
    steer(f, vx, vy) {
      const t = this.S.t; for (const q of this.gassen) if (t < q.t1 + 0.9 && abs(f.y - q.y) < 15 && !((f.x - (MX - q.dir * 118 + q.dir * WILD_V * Math.max(0, t - q.t1))) * q.dir < -12)) vy += (f.y < q.y ? -1 : 1) * 1.1;
      if (this.amBoden(f, t) && becken(f.x, f.y) < 0) { const [gx, gy] = steil(f.x, f.y), l = hyp(vx, vy), s = l > 0.05 ? (vx * gx + vy * gy) / l : 0; if (abs(s) > 0.15) { const m = s > 0 ? 1 - (1 - BERGAUF) * Math.min(1, s) : 1 + (BERGAB - 1) * Math.min(1, -s); vx *= m; vy *= m; } }
      return [vx, vy];
    }
    // Wer gegen die Quarterpipe fliegt, rollt hoch und wieder zurück
    wand(f) { const kb = f.kb, t = this.S.t; if (!kb || kb.roll || f.y < QP.y0 || f.y > QP.y1 || abs(f.x - MX) < R.x - 3 || kb.vx * (f.x - MX) < 30 * R.x) return; f.kb = { vx: -kb.vx * 0.85, vy: kb.vy * 0.6, until: t + 0.3, src: kb.src, roll: true }; this.E.ev('rollt', { x: f.x, y: f.y }); f.schwT = 0; this.schwung(f); }
    versteckt(b, a) { const t = this.S.t; return a && a.trig > 60 && this.amBoden(b, t) && becken(b.x, b.y) < -5 && becken(a.x, a.y) > 2 ? MISS : 0; }
    stoss(f) { const t = this.S.t; return this.farben.some(q => q.until > t && ell(q.x, q.y, f.x, f.y) < q.r) ? FARB_K : this.eis > t && this.nass(f.x, f.y) ? 1.4 : 1; }
    dmg(a, b) { const t = this.S.t, s = a.schwung; if (!s || a === b || !nah(a) || s.until < t || (s.zu != null && s.zu < t)) return 1; if (s.zu == null) { s.zu = t; this.E.ev('wucht', { x: b.x, y: b.y }); } return SCHWUNG_DMG; }
  }
  const TITEL = { bretter: 'FREIE BAHN!', bass: 'BASS AUFGEDREHT!' };
  const api = { AN, arena, KLASSEN: { skatepark: Skatepark }, TITEL, FARBEN: { bretter: '#ff9a3c', bass: '#ff6ad0' }, BRENNT: ['skbaum', 'sbank', 'stonne'], MX, MY, becken, grund, hoehe, quarter, rand, steil, KREISE, HOCH, TIEF, QP, RAMPEN, RB, RL, RH, SCHIENEN, SCH_H, R, FARB_R, FARB_T, BEAT_R, WILD_WARN, SCHWUNG_T, SPRUNG_T, rampeU };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Skatepark = api;
})(typeof self !== 'undefined' ? self : this);
