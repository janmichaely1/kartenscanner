// M.S. Anne (Kanto, Wunsch von Jan): das Deck des Luxusdampfers aus Orania City bei Sonnenuntergang auf hoher See. Der Bug zeigt nach oben und läuft spitz zu.
// Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-anne.js. Keine Tiere. Ohne DOM, in Node testbar.
(function (root) {
  const hyp = Math.hypot, abs = Math.abs, sg = Math.sign, PI = Math.PI, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75);
  const MX = 108, BUG = 6, HECK = 386, o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more });

  // ======== Form: halbe Breite des Rumpfs auf Höhe y. Oben die Spitze, unten das runde Heck ========
  const breite = y => y <= BUG || y >= HECK ? 0 : y < 185 ? 106 * (1 - ((185 - y) / 179) ** 1.7) : y < 300 ? 106 : 106 * Math.sqrt(1 - ((y - 300) / (HECK - 300)) ** 3);
  const DECK = { y0: 34, y1: 330, rand: 9 }, innen = y => breite(y) - DECK.rand; // begehbar
  const FORM = (() => { const Y = [34, 48, 64, 82, 102, 124, 150, 180, 300, 316, 330]; return [...Y.map(y => [MX + innen(y), y]), ...Y.slice().reverse().map(y => [MX - innen(y), y])]; })();
  // Rand nach außen schieben, überall gleich weit
  const weiter = d => FORM.map(([x, y], i) => { const a = FORM[(i + FORM.length - 1) % FORM.length], b = FORM[(i + 1) % FORM.length], n = (p, q) => { const l = hyp(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }, u = n(a, [x, y]), v = n([x, y], b), m = [u[0] + v[0], u[1] + v[1]], l = hyp(...m) || 1, k = d / Math.max(0.5, (m[0] * u[0] + m[1] * u[1]) / l); return [x + m[0] / l * k, y + m[1] / l * k]; });

  // ======== Reling: einmal rundum, in gleich lange Stücke geteilt. Unten steht das Deckshaus davor ========
  const LAENGE = (() => { let s = 0; return FORM.map((p, i) => { const q = FORM[(i + 1) % FORM.length], a = s; s += hyp(q[0] - p[0], q[1] - p[1]); return [a, s]; }); })(), UMFANG = LAENGE[LAENGE.length - 1][1], STUECKE = 24, HAUS = { x0: 44, x1: 172 };
  // Punkt auf dem Rand bei Länge s: [x, y, nach außen x, nach außen y]
  const randPunkt = s => { s = ((s % UMFANG) + UMFANG) % UMFANG; const i = LAENGE.findIndex(([a, b]) => s <= b), [a, b] = LAENGE[i], p = FORM[i], q = FORM[(i + 1) % FORM.length], k = (s - a) / (b - a), l = b - a; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, (q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
  // nächste Stelle am Rand: { s, x, y, nx, ny }
  const amRand = (x, y) => { let be = null, bd = 1e9; FORM.forEach((p, i) => { const q = FORM[(i + 1) % FORM.length], vx = q[0] - p[0], vy = q[1] - p[1], l = hyp(vx, vy), k = cl(((x - p[0]) * vx + (y - p[1]) * vy) / (l * l)), a = p[0] + vx * k, b = p[1] + vy * k, d = hyp(x - a, y - b); if (d < bd) { bd = d; be = { s: LAENGE[i][0] + l * k, x: a, y: b, nx: vy / l, ny: -vx / l }; } }); return be; };
  const stueckBei = s => Math.min(STUECKE - 1, Math.floor((((s % UMFANG) + UMFANG) % UMFANG) / UMFANG * STUECKE)), amHaus = r => r.ny > 0.7 && r.x > HAUS.x0 && r.x < HAUS.x1;

  // ======== Schräglage: −1 = ganz nach links, 1 = ganz nach rechts. Hält oben und unten kurz an ========
  const WIEGE = 15, lage = u => { const q = Math.sin(u / WIEGE * 2 * PI) * 1.35; return cl(q, -1, 1); };
  const POOL = { x: 108, y: 206, rx: 33, ry: 20 }, RINGE = [[-1, 206], [1, 206]].map(([s, y]) => { const r = amRand(MX + s * 120, y); return { x: r.x, y: r.y, nx: r.nx, ny: r.ny, s: r.s }; });
  const lkw = { secret: 'loot', only: ['fighting', 'metal', 'dragon', 'normal'] };

  const arenen = () => ({
    anne: { n: 'M.S. Anne', em: '🛳️', fall: true, view: { x: -54, y: -20, w: 324, h: 432 }, feet: { p: FORM }, edge: { p: weiter(10) }, swim: { p: weiter(26) },
      spots: [[[42, 124], [64, 106], [90, 98], [120, 110], [150, 116], [174, 124]], [[42, 298], [66, 308], [94, 314], [122, 314], [150, 308], [174, 298]]],
      haz: [{ k: 'shallow', x: POOL.x, y: POOL.y, rx: POOL.rx, ry: POOL.ry, dps: 0, slow: true, fix: true }],
      obst: [o(108, 58, 5, 'amast', 150, { fix: true, topple: true }), o(138, 82, 9, 'alaster', 110, lkw),
        ...[[66, 142], [150, 142], [66, 268], [150, 268]].map(([x, y]) => o(x, y, 8, 'akiste', 55, { loot: 'mix', low: true, fix: true })),
        o(108, 160, 9, 'abuffet', 50, { loot: 'heal', low: true }), o(108, 252, 9, 'abuffet', 50, { loot: 'heal', low: true }),
        ...[[36, 174], [180, 174], [36, 238], [180, 238]].map(([x, y]) => o(x, y, 7, 'aliege', 28, { low: true })), o(32, 206, 6, 'apalme', 60, { topple: true }), o(184, 206, 6, 'apalme', 60, { topple: true })],
      ev: ['brecher', 'feuerwerk'], wx: { p: 0.25, k: ['rain', 'fog'] }, tags: 'Schiffsdeck mit spitzem Bug, Seegang, Reling, Pool',
      feat: ['Das Schiff neigt sich nach links und rechts. Kisten und leichte Pokémon rutschen mit. Eisenkugel, Elite-Pokémon und alle in der Luft nicht.', 'Rutschende Kisten rammen alle im Weg: 4 % Schaden.', 'Die Reling hält leichte Stöße auf und bricht bei harten. Wer durch eine Lücke fliegt, geht über Bord und ist raus.', 'Zwei Rettungsringe hängen an der Reling. Jeder zieht einmal ein Pokémon aus dem Meer, es erleidet 8 % Schaden. Wasser-Pokémon schwimmen selbst zurück.', 'Die Riesenwelle rollt quer übers Deck: 5 % Schaden, schiebt alle weg und löscht Verbrennungen. Hinter Mast, Buffet, Palme oder Lastwagen ist man sicher. Wasser-Pokémon heilt sie um 5 %.', 'Beim Feuerwerk fallen sechs Raketen aufs Deck.', 'In Kisten und Buffets liegen Beeren.', 'Unter dem alten Lastwagen liegt ein Schatz (Kampf, Metall, Drache oder Normal schiebt ihn weg): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] }
  });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte von Claude gesetzt ========
  const RUTSCH = 10, AB = 0.45, KISTE_V = 62, KISTE_HIT = 0.04, KISTE_STOSS = 24, HALT = 2.5, HART = 6, MUERBE = 0.5, RING_WEIT = 84, RING_HIT = 0.08, RING_WART = 0.95, RING_FLUG = 0.7, W_WARN = 1.6, W_LAUF = 1.7, W_HIT = 0.05, W_STOSS = 34, W_HEIL = 0.05, FW_HIT = 0.06, FW_R = 15;
  const SCHUTZ = new Set(['amast', 'abuffet', 'apalme', 'alaster']), schwer = f => f.elite || f.item === 'heavy', WX0 = MX - 122, WX1 = MX + 122;
  const wogeX = (w, t) => { const q = (t - w.t0 - W_WARN) / W_LAUF; return w.dir > 0 ? WX0 + (WX1 - WX0) * q : WX1 - (WX1 - WX0) * q; };
  class Anne {
    constructor(E) {
      this.E = E; this.S = E.sim; this.t0 = -(E.sim.rnd() < 0.5 ? 0 : WIEGE / 2) - 1; this.reling = Array.from({ length: STUECKE }, (_, i) => ({ i, st: 0, t0: -9, hitT: -9, kraft: 0 })); this.ringe = RINGE.map((r, i) => ({ ...r, i, f: null, t0: -9, weg: false })); this.woge = null; this.raketen = []; this.v = new Map(); this.hit = new Map();
    }
    lage(t = this.S.t) { return lage(t - this.t0); }
    frei(f, t) { return !(f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.hop || f.sh || f.rettung || (f.dash && f.dash.until > t)); }
    touch(k, x, y, r, a) {
      const t = this.S.t; if (!a || t < 0) return;
      const R = amRand(x, y); if (hyp(R.x - x, R.y - y) < r + 6) { const q = this.reling[stueckBei(R.s)]; if (!(q.hitT > t - 0.2) && !amHaus(R)) { q.hitT = t; q.kraft = 0.6; this.E.ev('reling', { x: R.x, y: R.y, i: q.i, k }); this.muerbe(q, R, MUERBE); } }
      if (k === 'electric' && ell(x, y, 108, 58) < r + 30) this.E.ev('lichterkette', { x: 108, y: 58 });
    }
    // Treffer in der Nähe machen ein Stück mürbe: erst verbiegt es, dann bricht es
    muerbe(q, R, n) { if (q.st >= 2) return; q.sch = (q.sch || 0) + n; const st = Math.min(2, Math.max(q.st, Math.floor(q.sch))); if (st === q.st) return; q.st = st; q.t0 = this.S.t; this.E.ev(st === 2 ? 'relingweg' : 'relingkracht', { x: R.x, y: R.y, i: q.i, nx: R.nx, ny: R.ny }); }
    broken(o) { this.v.delete(o); }
    // ---- Ereignisse ----
    event(k, spot) {
      const t = this.S.t, E = this.E;
      if (k === 'brecher') { this.woge = { t0: t, dir: this.S.rnd() < 0.5 ? -1 : 1, hit: new Set() }; return true; }
      if (k === 'feuerwerk') { for (let i = 0; i < 6; i++) { const [x, y] = spot(); E.later(t + 0.5 + i * 0.42, () => { this.raketen.push({ x, y, t0: this.S.t, t1: this.S.t + 1.2, i }); E.warn(x, y, FW_R, 1.2, 'rakete', L => { E.ev('rakete', { x, y, i }); for (const f of L) { E.hurt(f, FW_HIT, 'meteor'); E.push(f, x, y, 12); if (f.alive) f.st.burn = { until: this.S.t + 2, src: null }; } E.smash(x, y, 12, 'fire'); }); }); } return true; }
      return false;
    }
    geschuetzt(x, y, dir) { return this.S.rocks.some(o => o.hp > 0 && SCHUTZ.has(o.kind) && (x - o.x) * dir > 0 && (x - o.x) * dir < o.r + 30 && abs(y - o.y) < o.r + 7); }
    wogeStep(t, al) {
      const w = this.woge, E = this.E, S = this.S; if (!w) return; if (t > w.t0 + W_WARN + W_LAUF + 1.2) { this.woge = null; return; } if (t < w.t0 + W_WARN) return; const x = wogeX(w, t);
      for (const f of al) { if (!f.alive || w.hit.has(f) || (f.x - x) * w.dir > 0 || f.sh) continue; w.hit.add(f); if (f.flyUntil > t || f.floatUntil > t || f.hop || f.rettung || f.swim) continue;
        const wasser = f.ck === 'water' || f.ck2 === 'water'; f.st.burn = null; if (wasser) { S.heal ? S.heal(f, Math.round(f.maxHp * W_HEIL), f) : f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * W_HEIL)); E.ev('wogegut', { x: f.x, y: f.y }); continue; }
        if (this.geschuetzt(f.x, f.y, w.dir)) { E.ev('wogezu', { x: f.x, y: f.y }); continue; }
        E.hurt(f, W_HIT, 'flood'); E.ev('wogehit', { x: f.x, y: f.y, dir: w.dir }); if (!f.alive) continue; f.st.slow = Math.max(f.st.slow || 0, t + 1.5); if (!schwer(f)) S.knock(f, w.dir, 0, W_STOSS, null); }
      for (const o of S.rocks) if (o.hp > 0 && !w.hit.has(o) && (o.x - x) * w.dir < 0) { w.hit.add(o); o.burn = 0; o.hitT = t; if (o.kind === 'akiste') this.v.set(o, w.dir * KISTE_V); }
    }
    // ---- Kisten: rutschen quer übers Deck, prallen gegen Hindernisse und Reling, rammen Pokémon ----
    kisten(t, dt, al) {
      const L = this.lage(t), E = this.E, S = this.S;
      for (const o of S.rocks) { if (o.kind !== 'akiste' || !(o.hp > 0)) continue; let v = this.v.get(o) || 0; const zug = abs(L) > AB ? L * 46 : 0; v += zug * dt; if (!zug || sg(zug) !== sg(v)) v -= sg(v) * Math.min(abs(v), 34 * dt); v = cl(v, -KISTE_V * 1.3, KISTE_V * 1.3);
        if (abs(v) < 0.5) { this.v.set(o, zug ? v : 0); continue; } let nx = o.x + v * dt; const d = sg(v), stoss = abs(v) > 18;
        const p = S.rocks.find(p => p !== o && p.until > t && p.hp > 0 && abs(p.y - o.y) / 0.75 < p.r + o.r - 1 && (p.x - o.x) * d > 0 && ell(nx, o.y, p.x, p.y) < p.r + o.r);
        if (p) { if (stoss) { E.ev('rumms', { x: o.x + d * o.r, y: o.y, wucht: abs(v) }); p.hitT = t; if (p.kind === 'akiste') this.v.set(p, v * 0.7); else if (p.kind !== 'alaster') S.hitObst(p, 10, null, null); } v *= -0.3; nx = o.x; }
        const wand = innen(o.y) - o.r + 4; if (abs(nx - MX) > wand && (nx - MX) * d > 0) { const R = amRand(MX + d * 130, o.y), q = this.reling[stueckBei(R.s)];
          if (q.st >= 2) { if (abs(nx - MX) > breite(o.y) + 3) { o.hp = 0; o.until = t; this.v.delete(o); E.ev('kisteweg', { x: nx, y: o.y, dir: d }); continue; } }
          else { if (stoss) { E.ev('rumms', { x: o.x + d * o.r, y: o.y, wucht: abs(v), rel: true }); q.hitT = t; q.kraft = 1; this.muerbe(q, R, 0.2); } v *= -0.28; nx = MX + d * wand; } }
        o.x = nx; o.kv = v;
        if (stoss || abs(v) > 12) for (const f of al) { if (!f.alive || !this.frei(f, t) || S.magOn(f) || ell(f.x, f.y, o.x, o.y) > o.r + 11 || (f.x - o.x) * d < -2) continue; const k = this.hit.get(f); if (k > t) continue; this.hit.set(f, t + 1.6); E.ev('gerammt', { x: f.x, y: f.y, dir: d }); E.hurt(f, KISTE_HIT, 'crash'); if (f.alive && !schwer(f)) S.knock(f, d, (f.y - o.y) / 30, KISTE_STOSS, null); v *= 0.45; }
        this.v.set(o, v); }
    }
    step(t, dt, al) {
      const S = this.S, E = this.E, L = this.lage(t); this.al = al; if (this.sL !== undefined && sg(L) !== this.sL && abs(L) > 0.05) { this.sL = sg(L); E.ev('kippt', { x: MX, y: 200, dir: sg(L) }); } if (this.sL === undefined) this.sL = sg(L);
      this.kisten(t, dt, al); this.wogeStep(t, al); this.raketen = this.raketen.filter(q => q.t1 + 1.4 > t);
      // leichte Pokémon rutschen mit, aber nie von allein über Bord
      if (abs(L) > AB) { const k = (abs(L) - AB) / (1 - AB) * sg(L); for (const f of al) { f.rutscht = 0; if (!f.alive || !this.frei(f, t) || schwer(f) || S.magOn(f) || f.swim || (f.kb && f.kb.until > t) || t - f.enterT < 1) continue; const g = [1.3, 1, 0.7, 0.45, 0.25][Math.min(4, f.retreat ?? 1)], dx = k * RUTSCH * g * dt, r = amRand(f.x, f.y), rand = hyp(r.x - f.x, r.y - f.y); if (r.nx * dx > 0 && rand < 7) continue; f.rutscht = k * g; E.shift(f, dx, 0); } } else for (const f of al) f.rutscht = 0;
      // Rettungsringe ziehen zurück an Deck
      for (const r of this.ringe) { const f = r.f; if (!f) continue; if (!f.alive) { r.f = null; continue; } const q = f.rettung; if (!q) { r.f = null; continue; }
        if (!q.flug && t >= q.t0 + RING_WART) { q.flug = true; f.swim = 0; f.holdUntil = 0; f.hop = { t0: t, t1: t + RING_FLUG, x0: f.x, y0: f.y, x: q.x, y: q.y }; E.ev('ringzug', { x: f.x, y: f.y, i: r.i }); }
        else if (q.flug && t >= q.t0 + RING_WART + RING_FLUG) { f.rettung = null; f.hop = null; r.f = null; f.x = q.x; f.y = q.y; S.collide(f); S.clamp(f); f.st.burn = null; f.st.slow = Math.max(f.st.slow || 0, t + 2.5); E.ev('gerettet', { x: f.x, y: f.y }); E.hurt(f, RING_HIT, 'flood', q.src && q.src.alive ? q.src : null); } }
    }
    // Wird f über Bord gestoßen: Hängt in der Nähe noch ein Ring, zieht er ihn zurück. true = gerettet (battle.js, ringOut)
    rettet(f, src) {
      const t = this.S.t; if (f.rettung || !f.alive) return !!f.rettung; const R = amRand(f.x, f.y); let be = null, bd = RING_WEIT; for (const r of this.ringe) { if (r.weg) continue; const d = hyp(r.x - R.x, r.y - R.y); if (d < bd) { bd = d; be = r; } } if (!be) return false;
      be.weg = true; be.t0 = t; be.f = f; f.kb = f.dash = null; f.x = R.x + R.nx * 25; f.y = R.y + R.ny * 25; f.swim = t; const dauer = RING_WART + RING_FLUG + 0.05; f.rettung = { t0: t, i: be.i, src, x: R.x - R.nx * 16, y: R.y - R.ny * 16 }; for (const k of ['holdUntil', 'flyUntil', 'busyUntil']) f[k] = Math.max(f[k] || 0, t + dauer); this.E.ev('ueberbord', { x: f.x, y: f.y, ring: be.i }); return true;
    }
    // Stoß gegen die Reling: leichte hält sie auf, mittlere verbiegen sie, der nächste oder ein harter bricht sie
    wand(f) {
      const kb = f.kb, t = this.S.t; if (!kb || !f.alive || kb.fling) return; const R = amRand(f.x, f.y), aus = (f.x - R.x) * R.nx + (f.y - R.y) * R.ny; if (aus <= 0) return; const raus = kb.vx * R.nx + kb.vy * R.ny; if (raus <= 0 || kb.durch) return;
      const q = this.reling[stueckBei(R.s)], rest = raus * Math.max(0, kb.until - t) * (1 + 0.3 * this.lage(t) * R.nx), halt = () => { f.x = R.x - R.nx * 1.5; f.y = R.y - R.ny * 1.5; f.kb = null; };
      if (amHaus(R)) { halt(); this.E.ev('rumms', { x: R.x, y: R.y, wucht: 30 }); return; }
      if (q.st < 2) { q.hitT = t; q.kraft = cl(rest / 14, 0.4, 1.4); if (rest >= HALT) { q.st = rest >= HART ? 2 : q.st + 1; q.sch = Math.max(q.sch || 0, q.st); } if (q.st < 2) { halt(); this.E.ev(rest >= HALT ? 'relingkracht' : 'reling', { x: R.x, y: R.y, i: q.i }); return; } q.t0 = t; this.E.ev('relingweg', { x: R.x, y: R.y, i: q.i, nx: R.nx, ny: R.ny }); }
      else if (rest < 2) { halt(); return; }
      kb.durch = true; kb.until = Math.max(kb.until, t + 0.14); const v = hyp(kb.vx, kb.vy); if (v < 90) { kb.vx *= 90 / v; kb.vy *= 90 / v; }
    }
    speed() { return 1; }
    steer(f, vx, vy) {
      const t = this.S.t, L = this.lage(t), R = amRand(f.x, f.y), d = hyp(R.x - f.x, R.y - f.y), q = this.reling[stueckBei(R.s)], m = 4 + (q.st >= 2 ? 5 : 0); if (d < m && !amHaus(R)) { const k = (1 - d / m) * 1.5; vx -= R.nx * k; vy -= R.ny * k; }
      for (const o of this.S.rocks) if (o.kind === 'akiste' && o.hp > 0 && abs(o.kv || 0) > 14 && (f.x - o.x) * o.kv > 0 && abs(f.x - o.x) < 46 && abs(f.y - o.y) < 15) vy += (f.y < o.y ? -1 : 1) * 1.2; // aus dem Weg
      const w = this.woge; if (w && !w.hit.has(f) && f.ck !== 'water' && f.ck2 !== 'water' && !this.geschuetzt(f.x, f.y, w.dir)) { let be = null, bd = 60; for (const o of this.S.rocks) if (o.hp > 0 && SCHUTZ.has(o.kind)) { const x = o.x + w.dir * (o.r + 15), e = hyp(x - f.x, o.y - f.y); if (e < bd) { bd = e; be = [x, o.y]; } } if (be) return [vx * 0.2 + (be[0] - f.x) / bd * 1.3, vy * 0.2 + (be[1] - f.y) / bd * 1.3]; if ((f.x - MX) * w.dir > 50) vx -= w.dir; }
      return [vx, vy];
    }
  }
  const TITEL = { brecher: 'RIESENWELLE!', feuerwerk: 'FEUERWERK!' };
  const api = { arenen, KLASSEN: { anne: Anne }, ids: ['anne'], TITEL, FARBEN: { brecher: '#8ce4f4', feuerwerk: '#ffb4e0' }, FLAMME: ['akiste', 'abuffet', 'aliege', 'apalme'], MX, BUG, HECK, DECK, HAUS, POOL, RINGE, FORM, UMFANG, STUECKE, breite, innen, weiter, randPunkt, amRand, stueckBei, amHaus, lage, WIEGE, wogeX, W_WARN, W_LAUF, RING_WART, RING_FLUG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Anne = api;
})(typeof self !== 'undefined' ? self : this);
