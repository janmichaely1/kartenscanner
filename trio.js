/* Raikou, Entei und Suicune (Jan, 31.12.2026): In der zweiten Region rast manchmal einer der drei mitten in einen normalen Kampf, kämpft gegen alle und flieht wieder.
   Sein Schaden bleibt bis zum nächsten Treffen (run.trio), besiegt gehört er dem Spieler. Regeln für den Run: cardlocke.js (trioLos, trioEnde). Hier: Karten, Ablauf im Kampf, Zeichnen. */
(function (root) {
  'use strict';
  const T = 'https://assets.tcgdex.net/de/swsh/', karte = (id, bild, name, type, hp, atk, atkEn, retreat, weak) => ({ id, name: name + ' V', en: name + ' V', kurz: name, img: T + bild + '/low.webp', type, hp, dmg: 20, atk, atkEn, retreat, weak: [weak], resist: [], rarEn: 'Holo Rare V', stage: 'Basic', evolveFrom: '', stars: 0, ex: false });
  const TIERE = {
    raikou: karte('swsh9-048', 'swsh9/048', 'Raikou', 'Lightning', 200, 'Blitzrondo', 'Lightning Rondo', 1, 'Fighting'),
    entei: karte('swsh9-022', 'swsh9/022', 'Entei', 'Fire', 230, 'Feuerrondo', 'Burning Rondo', 3, 'Water'),
    suicune: karte('swsh7-31', 'swsh7/31', 'Suicune', 'Water', 210, 'Blizzardrondo', 'Blizzard Rondo', 2, 'Lightning')
  };
  const KOMMT = [4, 8], BLEIBT = [10, 14]; // Sekunden: Kampfbeginn bis zum Auftauchen, Ankunft bis zur Flucht (Jan, 01.01.2027: 2 s länger, vorher 8 bis 12)
  const REIN = 0.6, RAUS = 0.65, SPUR = 0.3; // Dauer des Laufs hinein und hinaus, so lange bleibt die Spur stehen
  const lerp = (a, b, u) => a + (b - a) * u, zw = (r, [a, b]) => a + r() * (b - a);

  // Der wilde Gast eines Kampfs (sim.gast). Team „w“: Gegner von beiden Seiten. Beim Rennen steht er nicht in sim.slots, dann trifft ihn nichts
  class Gast {
    constructor(sim, f, rnd) {
      Object.assign(this, { sim, f, rnd, art: 'warte', at: zw(rnd, KOMMT), seite: rnd() < 0.5 ? -1 : 1, spur: [] });
      f.wild = true; f.alive = false; f.noDrop = true;
    }
    rand(s, vor = 34) { const V = this.sim.arena.view || { x: 0, w: 216 }; return s < 0 ? V.x - vor : V.x + V.w + vor; }
    lauf(art, x1, y1, dur) { const f = this.f, t = this.sim.t; Object.assign(this, { art, t0: t, t1: t + dur, x0: f.x, y0: f.y, x1, y1 }); this.sim.events.push({ e: 'gast', art, f, t }); }
    step() {
      const S = this.sim, t = S.t, f = this.f;
      if (this.art === 'warte') {
        if (S.limit && S.zeit > S.limit - 6) this.art = 'weg'; else if (t >= this.at) { const [x, y] = S.randomSpot(24); f.x = this.rand(this.seite); f.y = y - 10; this.lauf('rein', x, y, REIN); }
      } else if (this.art === 'da') {
        if (!f.alive) { this.art = 'besiegt'; return; }
        if (t >= this.at || (S.limit && S.zeit >= S.limit - 1)) this.flieh();
      } else if (this.art === 'rein' || this.art === 'raus') {
        const u = Math.min(1, (t - this.t0) / (this.t1 - this.t0)), q = this.art === 'rein' ? 1 - (1 - u) ** 2 : u * (0.35 + 0.65 * u);
        f.x = lerp(this.x0, this.x1, q); f.y = lerp(this.y0, this.y1, q); f.moving = true;
        if (u >= 1) { if (this.art === 'rein') this.ankunft(); else this.art = 'weg'; }
      }
    }
    ankunft() {
      const S = this.sim, f = this.f, { x, y } = f, i = S.slots.push(null) - 1;
      S.queue.unshift(f); f.alive = true; S.enter(i, null, 0); f.x = x; f.y = y; f.enterT = S.t - 0.5; f.next = S.t + 0.5;
      this.art = 'da'; this.at = S.t + zw(this.rnd, BLEIBT); S.events.push({ e: 'gast', art: 'da', f, t: S.t });
    }
    flieh() {
      if (this.art !== 'da') return; const S = this.sim, f = this.f;
      if (f.sh) S.surface(f);
      S.pending = S.pending.filter(p => p.a !== f && p.b !== f); S.slots[S.slots.indexOf(f)] = null; f.alive = false;
      for (const k of ['kb', 'dash', 'mag', 'mir', 'ctr', 'hole', 'hop', 'drag', 'exec', 'late', 'rutsch', 'fallT', 'abyssT', 'cage', 'auraOn']) f[k] = null;
      for (const k of ['floatUntil', 'liftUntil', 'flyUntil', 'holdUntil', 'busyUntil', 'splitUntil', 'surfUntil', 'swim', 'hovT1', 'diveT1', 'steigT1', 'leapT1', 'hopT1']) f[k] = 0;
      f.st = {}; this.lauf('raus', this.rand(-this.seite), f.y - 14, RAUS);
    }
    // Eine Seite ist besiegt oder die Zeit um: erst rennt er davon, dann endet der Kampf. Bis dahin geschieht niemandem mehr etwas
    halt() {
      const S = this.sim;
      if (this.art === 'da') this.flieh(); else if (this.art === 'rein') this.lauf('raus', this.rand(-this.seite), this.f.y - 14, RAUS); else if (this.art === 'warte') this.art = 'weg';
      if (this.art !== 'raus') return false;
      for (const f of S.alive()) f.invulnUntil = Math.max(f.invulnUntil || 0, S.t + 0.2);
      return true;
    }
    rennt() { return this.art === 'rein' || this.art === 'raus'; }
    rest() { return Math.max(0, this.f.hp / this.f.maxHp); }
  }

  // ---------- Zeichnen (Arena in battle.js) ----------
  const FARBE = { electric: ['#ffd21f', '#fffbd0'], fire: ['#ff6a1f', '#ffd873'], water: ['#58b8f4', '#eafaff'] };
  const FUNKEN = { electric: ['#ffffff', '#ffe14d', '#ffc400'], fire: ['#ffd873', '#ff8a2a', '#e8401a'], water: ['#ffffff', '#a8e4ff', '#58b8f4'] };
  function spur(A, G, t) { // dünne Spur hinter der Karte: Blitze, Flammenzungen oder Wasserbänder, zum Ende hin schmal und blass
    const L = G.spur = G.spur.filter(p => t - p.t < SPUR), g = A.ctx, k = G.f.ck, C = FARBE[k] || FARBE.water; if (L.length < 3) return;
    g.save(); g.lineCap = g.lineJoin = 'round';
    for (const [h, ph] of [[-8, 0], [-19, 2.1], [-30, 4.2]]) {
      const P = L.map((p, i) => { const a = 1 - (t - p.t) / SPUR, w = k === 'electric' ? (Math.abs(Math.sin(p.t * 913 + ph * 7 + Math.floor(t * 22) * 1.7)) - 0.5) * 9 : k === 'fire' ? Math.sin(p.t * 34 + ph + t * 16) * 2.6 * (1.4 - a) - (1 - a) * 5 : Math.sin(p.t * 21 + ph) * 3.4; return [p.x, p.y + h + w, a, i]; });
      for (const [j, br] of [[0, 2.6], [1, 1]]) { g.strokeStyle = C[j]; for (let i = 1; i < P.length; i++) { const a = P[i][2]; g.globalAlpha = a * (j ? 0.95 : 0.6); g.lineWidth = Math.max(0.3, br * a); g.beginPath(); g.moveTo(P[i - 1][0], P[i - 1][1]); g.lineTo(P[i][0], P[i][1]); g.stroke(); } }
    }
    g.restore();
  }
  function malen(A, t) {
    const G = A.sim.gast; if (!G) return; const f = G.f, r = G.rennt(), k = f.ck;
    if (r) {
      G.spur.push({ x: f.x, y: f.y, t });
      if (Math.random() < 0.6) { const v = Math.sign(G.x1 - G.x0), F = FUNKEN[k] || FUNKEN.water; A.part(f.x - v * 20, f.y - 4 - Math.random() * 30, -v * 14 * Math.random(), k === 'fire' ? -16 : k === 'water' ? 6 : (Math.random() - 0.5) * 40, 0.35 + Math.random() * 0.25, F[Math.random() * 3 | 0], 1, k === 'water' ? 60 : 0); }
    }
    if (G.spur.length) spur(A, G, t);
    if (r) { f.alive = true; try { A.drawFighter(f, t); } finally { f.alive = false; } }
  }
  function ereignis(A, ev, t) {
    const f = ev.f, F = FUNKEN[f.ck] || FUNKEN.water;
    if (ev.art === 'rein') { A.img(f); A.cutins = [{ f, s: f.kurz, k: f.ck, t0: A.now, dur: 1300 }]; }
    else if (ev.art === 'da') { A.burst(f.x, f.y - 4, 16, F, 60, 0.4, 20); A.shakeUntil = Math.max(A.shakeUntil, t + 0.18); }
    else { A.num(f.x, f.y - 50, 'FLIEHT!', F[1]); }
    if (A.opts.onGast) A.opts.onGast(ev);
  }
  root.Trio = { TIERE, KOMMT, BLEIBT, Gast, malen, ereignis };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Trio;
})(typeof globalThis !== 'undefined' ? globalThis : this);
