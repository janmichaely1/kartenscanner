// Kuhmuh-Farm (Johto, Wunsch von Jan: richtige Farm mit vielen Details, eigene Form, keine Kühe). Hier stehen Form, Aufbau, Texte und Regeln, gemalt wird in arena-farm.js.
// Form: zwei versetzte Plätze wie ein Z. Oben links der Hof, unten rechts die Weide, dazwischen die Fahrspur. Oben rechts steht die Scheune, unten links das Bauernhaus.
// Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben. Ohne DOM, in Node testbar. arenas.js trägt alles ein.
(function (root) {
  const hyp = Math.hypot, abs = Math.abs, MX = 108, MY = 212, ST = Math.sin(0.98), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, r, kind, hp, m = {}) => [o(x, y, r, kind, hp, m), o(MX * 2 - x, MY * 2 - y, r, kind, hp, { ...m })], um = L => L.flatMap(q => [q, { ...q, x: MX * 2 - q.x, y: MY * 2 - q.y }]);

  // ======== Form ======== Ecken im Uhrzeigersinn, erst die rechte Hälfte, dann gespiegelt
  const HALB = [[-34, 58], [150, 58], [160, 68], [160, 168], [170, 178], [250, 178], [260, 188]], FORM = [...HALB, ...HALB.map(([x, y]) => [216 - x, 424 - y])];
  // Abstand zum Zaun: > 0 drinnen, < 0 draußen
  const drin = (x, y) => { let c = false, d = 1e9; for (let i = 0, j = FORM.length - 1; i < FORM.length; j = i++) { const [ax, ay] = FORM[j], [bx, by] = FORM[i]; if ((by > y) !== (ay > y) && x < (ax - bx) * (y - by) / (ay - by) + bx) c = !c; const vx = bx - ax, vy = by - ay, q = cl(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)); d = Math.min(d, hyp(x - ax - vx * q, y - ay - vy * q)); } return c ? d : -d; };
  // Scheune und Bauernhaus: Darüber hinweg kann niemand zielen
  const HAEUSER = um([{ x: 205, y: 92, r: 30 }, { x: 236, y: 92, r: 30 }, { x: 206, y: 134, r: 27 }, { x: 236, y: 134, r: 27 }]);

  // ======== Fahrspur ======== läuft in einem S von oben durch Hof, Mitte und Weide nach unten. s = Weg vom oberen Ende
  const spurX = y => { const q = cl((y - 130) / 164); return 30 + 156 * q * q * (3 - 2 * q); };
  const SPUR = (() => { const L = [[spurX(-96), -96, 0]]; for (let y = -94; y <= 520; y += 2) { const p = L[L.length - 1], x = spurX(y); L.push([x, y, p[2] + hyp(x - p[0], (y - p[1]) / ST)]); } return L; })(), LANG = SPUR[SPUR.length - 1][2];
  const spur = s => { let a = 0, b = SPUR.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (SPUR[m][2] <= s) a = m; else b = m; } const p = SPUR[a], q = SPUR[b], u = cl((s - p[2]) / (q[2] - p[2] || 1)), dx = q[0] - p[0], dy = (q[1] - p[1]) / ST, l = hyp(dx, dy) || 1; return { x: p[0] + (q[0] - p[0]) * u, y: p[1] + (q[1] - p[1]) * u, dx: dx / l, dy: dy / l }; };
  const spurAb = (x, y) => { let d = 1e9, n = null; for (const p of SPUR) { const e = hyp(x - p[0], (y - p[1]) / ST); if (e < d) { d = e; n = p; } } return { d, s: n[2], x: n[0], y: n[1] }; };

  const HEU = um([{ x: 62, y: 110, rx: 21, ry: 11 }, { x: -14, y: 166, rx: 20, ry: 11 }, { x: 44, y: 184, rx: 20, ry: 10 }]).concat([{ x: 108, y: 212, rx: 23, ry: 12 }]);
  const KANNEN = um([{ x: 142, y: 92 }, { x: -24, y: 102 }, { x: 128, y: 146 }]);
  const TITEL = { heuwagen: 'HEUWAGEN LOS!', milch: 'FRISCHE MILCH' }, FARBEN = { heuwagen: '#ffd45a', milch: '#ffffff' };
  const arenen = () => ({ farm: { n: 'Kuhmuh-Farm', em: '🥛', fall: false, maze: true, view: { x: -60, y: -44, w: 336, h: 448 }, feet: { p: FORM }, levels: [], zone: (x, y) => drin(x, y) < -2 ? { w: true, z: 0 } : { z: 0 },
    spots: [[[-16, 78], [14, 92], [50, 78], [82, 92], [124, 74], [140, 114]], [[76, 310], [92, 350], [134, 332], [166, 346], [202, 332], [232, 346]]],
    grass: HEU,
    obst: [...paar(100, 128, 9, 'fballen', 99999), ...paar(-8, 128, 9, 'fballen', 99999), ...paar(-16, 212, 9, 'fballen', 99999, { fix: true }), ...paar(93, 170, 9, 'fballen', 99999),
      ...KANNEN.flatMap(q => [o(q.x, q.y, 5, 'fkanne', 36, { low: true })]), ...paar(104, 76, 7, 'fkiste', 50, { loot: 'heal' }), ...paar(-22, 190, 7, 'fkarre', 60, { loot: 'mix' }), ...paar(150, 184, 9, 'ftrog', 80, { low: true }),
      o(200, 190, 10, 'fkeller', 110, { secret: 'loot', only: ['fighting', 'metal', 'grass', 'normal'] })],
    ev: ['heuwagen', 'milch'], wx: { p: 0.25, k: ['sun', 'rain'] }, tags: 'zwei versetzte Plätze, rollende Heuballen, Milchkannen',
    feat: ['Hof und Weide liegen versetzt. Um Scheune und Bauernhaus muss man herumlaufen, niemand kann darüber hinweg angreifen.', 'Heuballen rollen los, wenn man sie angreift. Überrollte Gegner erleiden 7 % Schaden und werden weggestoßen. Nach drei Rollen zerfällt ein Ballen zu Heu.', 'Loses Heu: Wer darin steht, hat 20 % Ausweichchance. Feuer setzt es in Brand und springt schnell auf das nächste Heu über.', 'Brennende Ballen verbrennen alle Gegner, die sie überrollen, und zünden Heu an.', 'Milchkannen: Zerbricht eine, heilt die Milch 5 s lang alle darin um 3 % der max. KP pro Sekunde.', 'Der Wassertrog löscht beim Zerbrechen alles in der Nähe.', 'Heuwagen: Er rollt ohne Bremse die Fahrspur entlang. Wer im Weg steht, erleidet 10 % Schaden und wird zur Seite geschleudert. Unterwegs verliert er neues Heu und neue Ballen.', 'Frische Milch: Leere Plätze bekommen neue Milchkannen.', 'In Apfelkisten und Schubkarren liegen Beeren.', 'Im Vorratskeller liegt ein Schatz (Kampf, Metall, Pflanze oder Farblos öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] } });

  // ======== Regeln ======== E = Env, siehe arenas.js. Alle Werte von Claude gesetzt
  const ROLL_V = 165, ROLL_BR = 62, ROLL_HIT = 0.07, ROLL_STOSS = 20, ROLL_N = 3, GLIMM = 2.2, MILCH_T = 5, TROG_R = 46, WA_WARN = 1.9, WA_V = 190, WA_HIT = 0.1, WA_STOSS = 34, WA_B = 15, WA_L = 24, BALLEN_MAX = 8;
  const boden = (f, t) => !(f.sh || f.hole || f.hop || f.slip || f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.holdUntil > t);
  class Farm {
    constructor(E) { this.E = E; this.S = E.sim; this.rollen = []; this.wagen = null; E.solid = [...E.solid, ...HAEUSER]; }
    ballen() { return this.S.rocks.filter(q => q.kind === 'fballen' && q.hp > 0); }
    // Ballen b rollt los, weg von a. ri = feste Richtung (von einem anderen Ballen angestoßen)
    roll(b, a, brand, ri) {
      const S = this.S, t = S.t, i = S.rocks.indexOf(b); if (i < 0 || b.ruhe > t) return; S.rocks.splice(i, 1);
      let dx = ri ? ri[0] : b.x - a.x, dy = ri ? ri[1] : (b.y - a.y) / ST; const l = hyp(dx, dy); if (l < 1) { const w = S.rnd() * Math.PI * 2; dx = Math.cos(w); dy = Math.sin(w); } else { dx /= l; dy /= l; }
      this.rollen.push({ x: b.x, y: b.y, r: b.r, dx, dy, v: ROLL_V * (ri ? 0.85 : 1), w: b.w || 0, a, brand: !!(brand || b.brand), hit: new Set(), t0: t, n: (b.n || 0) + 1 }); this.E.ev('froll', { x: b.x, y: b.y, brand: !!(brand || b.brand) });
    }
    heu(x, y, a, brand) { const g = { x, y, rx: 17, ry: 9, st: 'norm', until: 0, neu: this.S.t }; this.E.grass.push(g); if (this.E.grass.length > 13) { const j = this.E.grass.findIndex(q => q.neu && q.st !== 'burn'); if (j >= 0) this.E.grass.splice(j, 1); } if (brand) this.E.ignite(g, a); }
    lege(x, y, n = 0, q) { const t = this.S.t; this.S.rocks.push({ x, y, r: 9, kind: 'fballen', hp: 99999, maxHp: 99999, t0: t, until: Infinity, obst: true, n, ruhe: t + 0.6, ...(q ? { dx: q.dx, dy: q.dy, w: q.w } : {}) }); }
    liegen(q) { // ausgerollt: bleibt liegen oder zerfällt zu Heu
      if (q.brand || q.n >= ROLL_N) { this.E.ev('fzerfall', { x: q.x, y: q.y, brand: q.brand }); this.heu(q.x, q.y, q.a, q.brand); } else this.lege(q.x, q.y, q.n, q);
    }
    touch(k, x, y, r, a) {
      const E = this.E, t = this.S.t; if (t < 0) return;
      for (const b of this.ballen()) if (ell(b.x, b.y, x, y) <= r + b.r + 3) { if (a && a.x != null) this.roll(b, a, k === 'fire'); else if (k === 'fire') this.glimme(b, null); else if (k === 'water') b.brand = null; }
      for (const q of this.rollen) if (q.brand && (k === 'water' || k === 'ice') && ell(q.x, q.y, x, y) <= r + q.r + 4) { q.brand = false; E.ev('douse', { x: q.x, y: q.y }); }
      const w = this.wagen; if (w && w.da && k === 'fire' && !w.brand && ell(w.x, w.y, x, y) <= r + 24) { w.brand = true; w.a = a || null; E.ev('ignite', { x: w.x, y: w.y }); }
    }
    glimme(b, a) { if (b.brand || (this.E.wx && this.E.wx.k === 'rain')) return; b.brand = true; b.brandA = a; b.brandT = this.S.t; this.E.ev('ignite', { x: b.x, y: b.y, small: true }); }
    broken(q) {
      const E = this.E, t = this.S.t;
      if (q.kind === 'fkanne') { E.haz.push({ k: 'spring', x: q.x, y: q.y + 2, rx: 23, ry: 12, st: 'norm', base: 'norm', until: 0, cd: t, t0: t, die: t + MILCH_T, tk: t + 0.5 }); E.ev('fmilch', { x: q.x, y: q.y }); }
      if (q.kind === 'ftrog') { E.ev('fwasser', { x: q.x, y: q.y }); E.touch('water', q.x, q.y, TROG_R, null); for (const f of E.near(q.x, q.y, TROG_R)) f.st.burn = null; }
    }
    faelltAus(k) { return k === 'heuwagen' && this.S.rnd() < 0.2; } // Wunsch von Jan: Heuwagen 20 % seltener
    event(k) {
      const E = this.E, S = this.S, t = S.t;
      if (k === 'heuwagen') { if (this.wagen) return true; const v = S.rnd() < 0.5 ? 1 : -1; this.wagen = { t0: t, dir: v, s: v > 0 ? 0 : LANG, hit: new Set(), da: false, brand: false, a: null, los: [0.3, 0.52, 0.72].map(u => u + (S.rnd() - 0.5) * 0.06), ...spur(v > 0 ? 0 : LANG) }; E.ev('fwarn', { x: MX, y: MY, dir: v }); return true; }
      if (k === 'milch') { let n = 0; for (const q of KANNEN) { if (n >= 4 || S.rocks.some(p => p.hp > 0 && ell(p.x, p.y, q.x, q.y) < p.r + 11) || S.alive().some(f => ell(f.x, f.y, q.x, q.y) < 13)) continue; n++; E.later(t + 0.3 + n * 0.22, () => { S.rocks.push({ x: q.x, y: q.y, r: 5, kind: 'fkanne', hp: 36, maxHp: 36, low: true, t0: S.t, until: Infinity, obst: true, neu: S.t }); E.ev('fkanne', { x: q.x, y: q.y }); }); } return true; }
      return false;
    }
    step(t, dt, al) {
      const E = this.E, S = this.S, regen = E.wx && E.wx.k === 'rain';
      for (const g of E.grass) { if (g.st === 'ash') g.until = Infinity; else if (g.st === 'burn') for (const b of this.ballen()) if (!b.brand && hyp((b.x - g.x) / (g.rx + 9), (b.y - g.y) / (g.ry + 8)) < 1) this.glimme(b, g.a); } // Asche bleibt, bis der Heuwagen neues Heu bringt
      for (const b of this.ballen()) if (b.brand) { if (regen) { b.brand = null; continue; } if (t > b.brandT + GLIMM) { S.rocks.splice(S.rocks.indexOf(b), 1); E.ev('fzerfall', { x: b.x, y: b.y, brand: true }); this.heu(b.x, b.y, b.brandA, true); } }
      for (const q of [...this.rollen]) {
        if (regen) q.brand = false; const ds = q.v * dt; q.v -= ROLL_BR * dt; q.w += ds / q.r; let x = q.x + q.dx * ds, y = q.y + q.dy * ds * ST, aus = q.v < 18;
        if (drin(x, y) < q.r * 0.8) { const e = drin(x, q.y) < q.r * 0.8, f = drin(q.x, y) < q.r * 0.8; if (e || !f) q.dx *= -1; if (f || !e) q.dy *= -1; q.v *= 0.5; x = q.x; y = q.y; if (!(q.prall > t)) E.ev('fprall', { x, y }); q.prall = t + 0.2; } // prallt am Zaun ab
        const p = S.rocks.find(p => p.hp > 0 && p !== q.an && ell(p.x, p.y, x, y) < p.r + q.r - 1);
        if (p) { q.an = p; if (p.kind === 'fballen') this.roll(p, q.a, q.brand, [q.dx, q.dy]); else S.hitObst(p, 40, q.a, q.brand ? 'fire' : null); if (p.hp > 0 && S.rocks.includes(p)) { x = q.x; y = q.y; q.v *= 0.45; q.dx *= -1; q.dy *= -1; } else q.v *= 0.7; E.ev('fprall', { x, y }); }
        q.x = x; q.y = y;
        for (const f of al) { if (!f.alive || q.hit.has(f) || !E.foe(q.a, f) || !boden(f, t) || q.v < 30 || ell(f.x, f.y, x, y) > q.r + 11) continue; q.hit.add(f); E.ev('fwalz', { x: f.x, y: f.y, brand: q.brand }); E.hurt(f, ROLL_HIT, 'crash', q.a); if (!f.alive) continue; if (q.brand) f.st.burn = { until: t + 3.2, src: q.a }; const s = (f.x - x) * -q.dy + (f.y - y) / ST * q.dx < 0 ? -1 : 1; S.knock(f, q.dx * 0.6 - q.dy * 0.6 * s, q.dy * 0.6 + q.dx * 0.6 * s, ROLL_STOSS, q.a); }
        for (const g of E.grass) if (hyp((x - g.x) / (g.rx + 5), (y - g.y) / (g.ry + 4)) < 1) { if (q.brand && g.st === 'norm') E.ignite(g, q.a); else if (!q.brand && g.st === 'burn' && !regen) { q.brand = true; E.ev('ignite', { x, y, small: true }); } }
        if (aus || q.v < 18) { this.rollen.splice(this.rollen.indexOf(q), 1); this.liegen(q); }
      }
      const w = this.wagen; if (!w || t < w.t0 + WA_WARN) return;
      if (!w.da) { w.da = true; E.ev('fwagen', { x: MX, y: MY, dir: w.dir }); } if (regen) w.brand = false; w.s += w.dir * WA_V * dt; if (w.s < 0 || w.s > LANG) { this.wagen = null; return; }
      Object.assign(w, spur(w.s)); const u = w.dir > 0 ? w.s / LANG : 1 - w.s / LANG, vx = w.dx * w.dir, vy = w.dy * w.dir, lage = (x, y) => { const a = x - w.x, b = (y - w.y) / ST; return [a * vx + b * vy, b * vx - a * vy]; };
      for (const f of al) { if (!f.alive || w.hit.has(f) || !boden(f, t) || (f.dash && f.dash.until > t)) continue; const [p, q] = lage(f.x, f.y); if (abs(p) > WA_L + 4 || abs(q) > WA_B) continue; w.hit.add(f); E.ev('fcrash', { x: f.x, y: f.y }); E.hurt(f, WA_HIT, 'crash', w.a); if (!f.alive) continue; if (w.brand) f.st.burn = { until: t + 3.2, src: w.a }; const s = q < 0 ? -1 : 1; S.knock(f, vx * 0.4 - vy * s * 0.9, vy * 0.4 + vx * s * 0.9, WA_STOSS, w.a); }
      for (const p of [...S.rocks]) if (p.hp > 0 && p.until > t) { const [c, d] = lage(p.x, p.y); if (abs(c) > WA_L + p.r || abs(d) > WA_B - 4 + p.r) continue; if (p.kind === 'fballen') this.roll(p, { x: p.x - (vx * 0.3 - vy * (d < 0 ? -1 : 1)) * 20, y: p.y - (vy * 0.3 + vx * (d < 0 ? -1 : 1)) * 20 }, w.brand); else if (!p.secret && !p.stop) S.hitObst(p, 60, null, null); }
      for (const g of E.grass) { const d = hyp(g.x - w.x, (g.y - w.y) / ST); if (d < 76 && g.st === 'ash' && !w.brand) { g.st = 'norm'; g.until = 0; g.neu = t; E.ev('fheu', { x: g.x, y: g.y }); } else if (w.brand && d < 30 && g.st === 'norm') E.ignite(g, w.a); }
      if (w.los.length && u > w.los[0]) { w.los.shift(); const s = S.rnd() < 0.5 ? -1 : 1; for (const e of [s, -s]) { const x = w.x - vy * e * 33, y = w.y + vx * e * 33 * ST; if (drin(x, y) < 13 || S.rocks.some(p => p.hp > 0 && ell(p.x, p.y, x, y) < p.r + 15)) continue; if (this.ballen().length < BALLEN_MAX) { this.lege(x, y); const b = S.rocks[S.rocks.length - 1]; b.von = [w.x, w.y]; if (w.brand) this.glimme(b, w.a); E.ev('fverlor', { x, y }); } break; } }
    }
    speed() { return 1; }
    steer(f, vx, vy, out) {
      const t = this.S.t, w = this.wagen; for (const q of this.rollen) if (this.E.foe(q.a, f) && !q.hit.has(f)) for (const d of [10, 30]) { const x = q.x + q.dx * d, y = q.y + q.dy * d * ST; const hx = (f.x - x) / 24, hy = (f.y - y) / 18, l = hyp(hx, hy); if (l < 1) { vx += hx / (l || 1) * (1.2 - l); vy += hy / (l || 1) * (1.2 - l); } }
      if (w && w.da && !w.hit.has(f)) { const q = spurAb(f.x, f.y), vor = (q.s - w.s) * w.dir; if (q.d < WA_B + 12 && vor > -WA_L - 10 && vor < 75) { const p = spur(q.s), s = (f.x - q.x) * -p.dy + (f.y - q.y) / ST * p.dx < 0 ? -1 : 1; if (q.d < WA_B + 5) return [vx * 0.25 - p.dy * s * 1.5, vy * 0.25 + p.dx * s * 1.5]; const n = vx * -p.dy * s + vy * p.dx * s; if (n < 0) return [vx + p.dy * s * n, vy - p.dx * s * n]; } }
      return [vx, vy];
    }
  }
  const api = { arenen, KLASSEN: { farm: Farm }, TITEL, FARBEN, FORM, drin, HAEUSER, spurX, SPUR, LANG, spur, spurAb, HEU, KANNEN, ST, WA_WARN, WA_L, WA_B, MILCH_T, GLIMM, ROLL_N };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Farm = api;
})(typeof self !== 'undefined' ? self : this);
