/* Latias und Latios (Jan, 01.01.2027): In Hoenn schaut manchmal einer der beiden vom Rand aus einem normalen Kampf zu, rast dann über die Map und stößt alle leicht zur Seite.
   Antippen verscheucht ihn früher. Jeder Tipp bringt zu 10 % eine Herausforderung: Direkt nach dem Kampf kommt er als Elite-Pokémon wieder. Regeln für den Run: cardlocke.js (latiLos, latiRuf, latiEnde). Hier: Karten, Ablauf im Kampf, Zeichnen. */
(function (root) {
  'use strict';
  const T = 'https://assets.tcgdex.net/de/bw/bw9/', karte = (id, nr, name, hp, dmg, atk, atkEn, retreat) => ({ id, name: name + '-EX', en: name + ' EX', kurz: name, img: T + nr + '/low.webp', type: 'Dragon', hp, dmg, atk, atkEn, retreat, weak: ['Dragon'], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: true });
  const TIERE = {
    latias: karte('bw9-85', 85, 'Latias', 160, 70, 'Barrierebrecher', 'Barrier Break', 1),
    latios: karte('bw9-86', 86, 'Latios', 170, 150, 'Scheinwerfer', 'Light Pulse', 2)
  };
  const KOMMT = [3, 8], BLICK = 1.5, REIN = 0.25, FLUG = 0.42, TIPP_P = 0.1; // Sekunden: Kampfbeginn bis zum Auftauchen, Zuschauen (Jan), Hereingleiten, Flug über die Map · Chance je Tipp (Jan)
  const WEIT = 62, STOSS = 24, HOCH = 20; // so weit neben der Flugbahn wirkt der Windstoß, seine Kraft, Flughöhe über dem Boden

  const zug = u => u * (0.6 + 0.4 * u); // Flug: wird unterwegs noch schneller

  // Der Zuschauer eines Kampfs (sim.lati). Er steht nie in sim.slots: Niemand greift ihn an, und er hält den Kampf nicht auf
  class Besuch {
    constructor(sim, f, rnd) {
      Object.assign(this, { sim, f, rnd, art: 'warte', at: KOMMT[0] + rnd() * (KOMMT[1] - KOMMT[0]), seite: rnd() < 0.5 ? -1 : 1, tempo: 1, sicht: null, spur: [], streif: false, tipps: 0, ruf: false, zu: 0 });
      f.wild = true; f.alive = false; f.noDrop = true; f.zuschauer = true; f.enterT = -9;
    }
    get t() { return this.sim.t + this.zu; } // zu: Der Kampf ist vorbei, er fliegt noch zu Ende
    breite() { const V = this.sim.arena.view || { x: 0, y: 0, w: 216, h: 288 }; return this.sicht || [V.x, V.x + V.w]; }
    da() { return this.art === 'rein' || this.art === 'blick' || this.art === 'flug'; }
    lauf(art, x1, y1, dur) { const f = this.f, t = this.t; Object.assign(this, { art, t0: t, t1: t + dur * this.tempo, x0: f.x, y0: f.y, x1, y1 }); this.sim.events.push({ e: 'lati', art, f, t }); } // tempo: bei doppelter Geschwindigkeit bleibt genauso viel Zeit zum Antippen
    step() {
      const S = this.sim, t = this.t, f = this.f;
      if (this.art === 'warte') {
        if (t < this.at) return; const [a, b] = this.breite(), s = this.seite, V = S.arena.view || { y: 0, h: 288 }; f.x = s < 0 ? a - 34 : b + 34; f.y = V.y + V.h * (0.42 + 0.3 * this.rnd());
        return this.lauf('rein', s < 0 ? a + 31 : b - 31, f.y, REIN);
      }
      if (this.art === 'blick') { if (t >= this.t1) this.los(); return; }
      if (this.art !== 'rein' && this.art !== 'flug') return;
      const u = Math.min(1, (t - this.t0) / (this.t1 - this.t0)), q = this.art === 'rein' ? 1 - (1 - u) ** 2 : zug(u), alt = f.x;
      f.x = this.x0 + (this.x1 - this.x0) * q; f.y = this.y0 + (this.y1 - this.y0) * q;
      if (this.art === 'flug' && !S.done) this.wind(alt, f.x);
      if (u < 1) return; if (this.art === 'rein') { this.art = 'blick'; this.t0 = t; this.t1 = t + BLICK * this.tempo; } else { this.art = 'fort'; }
    }
    los() { // quer über die ganze Map und auf der anderen Seite aus dem Bild
      const [a, b] = this.breite(), V = this.sim.arena.view || { y: 0, h: 288 }, y = V.y + V.h * (0.38 + 0.36 * this.rnd()); this.weg = new Set(); this.streif = true; this.lauf('flug', this.seite < 0 ? b + 60 : a - 60, y, FLUG);
    }
    wind(a, b) { // Wer neben der Bahn steht, rutscht ein Stück zur Seite: kein Schaden, und niemand fällt dadurch aus dem Ring
      const S = this.sim, dx = this.x1 - this.x0, dy = this.y1 - this.y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, lo = Math.min(a, b), hi = Math.max(a, b);
      for (const f of S.alive()) {
        if (this.weg.has(f) || f.x < lo || f.x > hi) continue; this.weg.add(f);
        const d = (f.x - this.x0) * nx + (f.y - this.y0) * ny, n = Math.abs(d); if (n > WEIT || f.kb && f.kb.until > S.t) continue;
        const s = d < 0 ? -1 : 1, k = STOSS * (1 - 0.6 * n / WEIT), r = k * 1.6; if (S.offEdge({ ...f, x: f.x + nx * s * r, y: f.y + ny * s * r })) continue;
        S.knock(f, nx * s, ny * s, k); S.events.push({ e: 'lati', art: 'stoss', f: this.f, b: f, x: f.x, y: f.y, t: S.t });
      }
    }
    // Angetippt: Er fliegt sofort los. Jeder Tipp würfelt neu, auch im Flug, bis er eine Herausforderung sucht
    tipp() {
      if (!this.da()) return false; this.tipps++; if (!this.ruf && this.rnd() < TIPP_P) this.ruf = true;
      if (this.art !== 'flug') this.los(); this.sim.events.push({ e: 'lati', art: 'tipp', f: this.f, ruf: this.ruf, t: this.t }); return true;
    }
    trifft(x, y) { // großzügig, und im Flug zählt auch, wo er gerade eben noch war
      if (!this.da()) return false; const P = this.art === 'flug' ? [this.f, ...this.spur] : [this.f]; return P.some(p => Math.abs(x - p.x) < 40 && Math.abs(y - (p.y - 23 - HOCH)) < 38);
    }
  }

  // ---------- Zeichnen (Arena in battle.js) ----------
  const FARBE = { latias: ['#ff3b4e', '#ffb0b8', '#ffffff'], latios: ['#2f7bff', '#a8d0ff', '#ffffff'] }, farbe = f => FARBE[f.tier] || FARBE.latias;
  // Kondensstreifen: ein breites, farbiges Band mit hellem Kern, das nach hinten spitz zuläuft, daneben zwei dünne Streifen von den Flügelspitzen. Er bleibt nach dem Flug noch kurz stehen und verblasst
  function band(A, L, t) {
    const d = (t - L.t0) / (L.t1 - L.t0), a = d > 1 ? 1 - (d - 1) / 0.8 : 1; if (a <= 0) { L.streif = false; return; }
    const g = A.ctx, C = farbe(L.f), ort = u => { const q = zug(u); return [L.x0 + (L.x1 - L.x0) * q, L.y0 + (L.y1 - L.y0) * q - 23 - HOCH]; }, [xk, yk] = ort(Math.min(1, d)), [xe, ye] = ort(Math.max(0, Math.min(1, d) - 0.75)), l = Math.hypot(xk - xe, yk - ye); if (l < 4) return;
    const nx = -(yk - ye) / l, ny = (xk - xe) / l;
    g.save(); g.globalAlpha = a; for (const [h, br, c, al] of [[0, 15, C[0], 0.62], [0, 8.5, C[1], 0.8], [0, 3, C[2], 1], [-20, 1.3, C[2], 0.9], [20, 1.3, C[2], 0.9]]) {
      const v = g.createLinearGradient(xe, ye, xk, yk); v.addColorStop(0, c + '00'); v.addColorStop(1, c + Math.round(al * 255).toString(16).padStart(2, '0')); g.fillStyle = v;
      g.beginPath(); g.moveTo(xe + nx * h, ye + ny * h); g.lineTo(xk + nx * (h + br * a), yk + ny * (h + br * a)); g.lineTo(xk + nx * (h - br * a), yk + ny * (h - br * a)); g.fill(); }
    g.restore();
  }
  function malen(A, t0) {
    const L = A.sim.lati; if (!L) return; const f = L.f, g = A.ctx, n = A.now || 0;
    if (!L.da()) { const q = A.cv.getBoundingClientRect(), V = A.view, b = root.innerWidth || q.right; L.tempo = Math.max(1, A.speed || 1); if (q.width) L.sicht = [V.x + Math.max(0, -q.left) / q.width * V.w, V.x + Math.min(q.width, b - q.left) / q.width * V.w]; } // nur der Teil der Map, den man wirklich sieht
    if (A.sim.done) { if (L.da() || L.streif) { L.zu += Math.min(0.05, Math.max(0, (n - (L.n || n)) / 1000)) * L.tempo; L.step(); } } L.n = n;
    const t = L.t, C = farbe(f); if (L.streif) band(A, L, t); if (!L.da()) return;
    if (L.art === 'flug') { L.spur.push({ x: f.x, y: f.y, t }); L.spur = L.spur.slice(-4); for (let i = 0; i < 2; i++) A.part(f.x + (Math.random() - 0.5) * 30, f.y - 23 - HOCH + (Math.random() - 0.5) * 34, -Math.sign(L.x1 - L.x0) * 20 * Math.random(), (Math.random() - 0.5) * 50, 0.3 + Math.random() * 0.3, C[Math.random() * 3 | 0], 1, 0); }
    const fl = L.art === 'flug', hoch = HOCH + Math.sin(t * 4) * 2.2, my = f.y - 23, ga = g.globalAlpha;
    g.globalAlpha = 0.3; g.fillStyle = '#0a1024'; g.beginPath(); g.ellipse(f.x, f.y + 2, fl ? 24 : 17, 4, 0, 0, 6.2832); g.fill(); g.globalAlpha = ga; // Schatten am Boden
    g.save(); g.translate(f.x, my - hoch); if (fl) { g.rotate(Math.atan2(L.y1 - L.y0, Math.abs(L.x1 - L.x0)) * Math.sign(L.x1 - L.x0) + Math.sign(L.x1 - L.x0) * 0.1); g.scale(1.14, 0.9); } else g.rotate(Math.sin(t * 2.6) * 0.045); g.translate(-f.x, -my);
    f.alive = true; try { A.drawFighter(f, t); } finally { f.alive = false; g.restore(); }
    if (L.ruf) { g.save(); const k = 1 + 0.15 * Math.sin(t * 16), x = f.x, y = my - hoch - 31; g.translate(x, y); g.scale(k, k); g.fillStyle = '#1a0508'; g.beginPath(); g.ellipse(0, 0, 7.5, 7.5, 0, 0, 6.2832); g.fill(); g.fillStyle = '#ffd84a'; g.fillRect(-1.3, -5, 2.6, 6); g.fillRect(-1.3, 2.4, 2.6, 2.6); g.restore(); } // Ausrufezeichen: Es sucht eine Herausforderung
  }
  function ereignis(A, ev, t) {
    const f = ev.f, C = farbe(f);
    if (ev.art === 'rein') A.img(f);
    else if (ev.art === 'flug') A.shakeUntil = Math.max(A.shakeUntil, t + 0.16);
    else if (ev.art === 'stoss') A.burst(ev.x, ev.y - 4, 7, ['#ffffff', C[1], '#dfe8f4'], 46, 0.35, 10);
    else if (ev.art === 'tipp') A.burst(f.x, f.y - 23 - HOCH, ev.ruf ? 26 : 12, ev.ruf ? ['#ffd84a', '#ffffff', C[0]] : C, 80, 0.45, 0);
    if (A.opts.onLati) A.opts.onLati(ev);
  }
  function tippen(A, clientX, clientY) { // true: getroffen
    const L = A && A.sim.lati; if (!L || !L.da()) return false; const r = A.cv.getBoundingClientRect(), V = A.view;
    return L.trifft(V.x + (clientX - r.left) / r.width * V.w, V.y + (clientY - r.top) / r.height * V.h) && L.tipp();
  }
  root.Lati = { TIERE, KOMMT, BLICK, REIN, FLUG, TIPP_P, Besuch, malen, ereignis, tippen };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Lati;
})(typeof globalThis !== 'undefined' ? globalThis : this);
