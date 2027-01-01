// Illumina City (Kalos, Auswahl von Jan). Vorbild: der Platz am Prismaturm aus Pokémon X und Y, abends nach dem Regen.
// Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-illumina.js. Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben. Keine Tiere. Ohne DOM, in Node testbar.
// AN = false: Die Arena ist abgeschaltet und kommt nirgends vor, bis es Kalos gibt (Region 6, REGION_ARENEN in cardlocke.js).
(function (root) {
  const AN = false, hyp = Math.hypot, TAU = Math.PI * 2, ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), MX = 108, MY = 212;
  const o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, ...a) => [o(x, y, ...a), o(MX * 2 - x, MY * 2 - y, ...a)];
  // Laternen: acht im Kreis, aus am Anfang. TURM = Fuß des Prismaturms (Bild), SPITZE = von dort kommt das Licht
  const LAMPEN = Array.from({ length: 8 }, (_, i) => { const w = (i + 0.5) / 8 * TAU; return [+(MX + Math.cos(w) * 84).toFixed(1), +(MY + Math.sin(w) * 74).toFixed(1)]; }), TURM = [108, 75], SPITZE = [108, 23];
  const PFUETZEN = [[102, 249, 21, 10], [50, 262, 17, 8]].flatMap(([x, y, rx, ry]) => [{ x, y, rx, ry }, { x: MX * 2 - x, y: MY * 2 - y, rx, ry }]);

  const arena = () => ({ n: 'Illumina City', em: '🗼', hd: true, fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [MX, MY, 116, 110] },
    haz: PFUETZEN.map(p => ({ k: 'pfuetze', ...p, dps: 0 })),
    obst: [...LAMPEN.map(([x, y]) => o(x, y, 4, 'ilampe', 99999, { fix: true })), ...paar(58, 204, 8, 'isaeule', 170, { fix: true }), ...paar(20, 212, 8, 'itisch', 70), ...paar(106, 150, 8, 'itisch', 70, { v: 1 }), ...paar(50, 158, 9, 'istand', 90, { loot: 'heal' }), ...paar(82, 184, 6, 'ikuebel', 70, { low: true }), ...paar(148, 178, 6, 'ikuebel', 70, { low: true, v: 1 }), ...paar(160, 122, 8, 'ibank', 50, { low: true, loot: 'mix' }),
      o(58, 124, 9, 'ikiosk', 110, { secret: 'loot', only: ['electric', 'fire', 'psychic', 'normal'] })],
    ev: ['prismenlicht', 'feuerwerk'], wx: { p: 0.35, k: ['rain'] }, tags: 'Laternen zum Anschalten, Prismaturm, Pfützen',
    feat: ['Acht Laternen stehen im Kreis und sind am Anfang aus. Wer eine trifft, schaltet sie für sein Team an, auch wenn sie schon für das andere leuchtet.', 'Im Licht einer eigenen Laterne macht dein Team 10 % mehr Schaden.', 'Leuchten alle acht, lädt sich der Prismaturm auf und trifft die drei Gegner mit den meisten KP: je 10 % Schaden. Er hilft dem Team mit mehr Laternen. Danach gehen alle aus.', 'Feuer und Elektro schalten Laternen auch aus größerer Entfernung an.', 'Elektro lädt die Pfützen auf, Eis friert sie zu, Feuer lässt sie verdampfen. Dann versteckt der Dampf.', 'Prismenlicht: Ein Regenbogen wandert über den Platz. Wen er streift, der läuft kurz schneller, und Laternen gehen für das Team an, das näher steht.', 'Feuerwerk: Wo sich ein Kreis zeigt, fallen gleich Funken herab und verursachen 6 % Schaden.', 'Am Galette-Stand und unter den Bänken liegen Beeren.', 'Im geschlossenen Kiosk liegt ein Schatz (Elektro, Feuer, Psycho oder Farblos öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] });

  // ======== Regeln. E = Env, siehe arenas.js. Die 10 % standen im Vorschlag, alle übrigen Werte hat Claude gesetzt ========
  const LICHT_R = 32, LICHT = 1.1, LAMPE_CD = 1.2, FERN = 16, LADEN = 1.4, STRAHL = 0.1, STRAHL_N = 3, RUHE = 5, PL_T = 3.2, PL_B = 15, PL_HASTE = 1.5, FW_N = 6, FW_R = 17, FW_HIT = 0.06, FW_WARN = 1.3;
  class Illumina {
    constructor(E) { this.E = E; this.S = E.sim; this.lampen = LAMPEN.map(([x, y], i) => ({ x, y, i, who: null, a: null, t0: -99, aus: -99, cd: 0 })); this.turm = null; this.ruhe = 0; this.bogen = null; this.n = 0; }
    wer(a) { return this.S.sides ? a.team : a; } // Free for all: jeder leuchtet für sich
    get hell() { return this.lampen.reduce((n, q) => n + (q.who != null), 0); }
    imLicht(f) { const w = this.wer(f); return this.lampen.some(q => q.who === w && ell(f.x, f.y, q.x, q.y) < LICHT_R); }
    dmg(a, b) { return a !== b && this.imLicht(a) ? LICHT : 1; }
    touch(k, x, y, r, a) { if (!a || this.S.t < 0) return; const e = k === 'electric' || k === 'fire' ? FERN : 0; for (const q of this.lampen) if (ell(q.x, q.y, x, y) <= r + 8 + e) this.an(q, a); }
    an(q, a) {
      const t = this.S.t, w = this.wer(a); if (this.turm || t < this.ruhe || t < q.cd || q.who === w) return false;
      const war = q.who != null; q.who = w; q.a = a; q.t0 = t; q.cd = t + LAMPE_CD; this.E.ev('laterne', { x: q.x, y: q.y, i: q.i, team: a.team, war });
      if (this.hell === LAMPEN.length) { this.turm = { t0: t, at: t + LADEN }; this.E.ev('turmlaedt', { x: SPITZE[0], y: SPITZE[1] }); } return true;
    }
    strahl() { // das Team mit mehr Laternen, bei Gleichstand das, das zuletzt eine angeschaltet hat
      const E = this.E, S = this.S, t = S.t, Z = new Map(); for (const q of this.lampen) { const z = Z.get(q.who) || { n: 0, t: -99, a: null }; z.n++; if (q.t0 > z.t) { z.t = q.t0; z.a = q.a; } Z.set(q.who, z); }
      const z = [...Z.values()].sort((a, b) => b.n - a.n || b.t - a.t)[0], L = z ? S.foesOf(z.a).filter(f => f.alive).sort((a, b) => b.hp - a.hp || a.slot - b.slot).slice(0, STRAHL_N) : [];
      this.turm = null; this.ruhe = t + RUHE; this.n++; for (const q of this.lampen) { q.who = null; q.aus = t; } E.ev('strahl', { x: SPITZE[0], y: SPITZE[1], team: z && z.a.team, L: L.map(f => ({ f, x: f.x, y: f.y })) }); for (const f of L) E.hurt(f, STRAHL, 'shock', z.a);
    }
    broken() { }
    event(k) {
      const E = this.E, S = this.S, t = S.t;
      if (k === 'prismenlicht') { this.bogen = { t0: t + 0.7, d: S.rnd() < 0.5 ? 1 : -1, hit: new Set() }; return true; }
      if (k === 'feuerwerk') { for (let i = 0; i < FW_N; i++) { const at = t + 0.2 + i * 0.38; E.later(at, () => { const al = S.alive(), f = al.length && S.rnd() < 0.55 ? al[Math.floor(S.rnd() * al.length)] : null, [x, y] = f ? S.clampXY(f.x + (S.rnd() - 0.5) * 20, f.y + (S.rnd() - 0.5) * 16, 0.95) : S.randomSpot(18); E.ev('rakete', { x, y, i, t1: S.t + FW_WARN }); E.warn(x, y, FW_R, FW_WARN, 'funken', L => { for (const g of L) E.hurt(g, FW_HIT, 'blast', null); }); }); } return true; }
      return false;
    }
    // Mitte des wandernden Lichts bei y = 212. Es geht fächerförmig vom Turm aus, deshalb hängt die Stelle von der Höhe ab
    bogenW(t) { const b = this.bogen; if (!b || t < b.t0 || t > b.t0 + PL_T) return null; return b.d * (-0.72 + 1.44 * (t - b.t0) / PL_T); }
    imBogen(x, y, t) { const w = this.bogenW(t); return w != null && Math.abs(Math.atan2(x - MX, y - SPITZE[1]) - w) < Math.min(0.5, PL_B / hyp(x - MX, y - SPITZE[1])); }
    step(t, dt, al) {
      if (this.turm && t >= this.turm.at) this.strahl();
      const b = this.bogen; if (!b) return; if (t > b.t0 + PL_T) { this.bogen = null; return; }
      for (const f of al) if (f.alive && !b.hit.has(f) && this.imBogen(f.x, f.y, t)) { b.hit.add(f); f.st.haste = Math.max(f.st.haste || 0, t + PL_HASTE); this.E.ev('gestreift', { x: f.x, y: f.y }); }
      for (const q of this.lampen) if (!b.hit.has(q) && this.imBogen(q.x, q.y, t)) { b.hit.add(q); const f = [...al].filter(f => f.alive).sort((p, r) => ell(p.x, p.y, q.x, q.y) - ell(r.x, r.y, q.x, q.y))[0]; if (f) this.an(q, f); }
    }
    speed() { return 1; }
    steer() { return null; }
  }
  const TITEL = { prismenlicht: 'PRISMENLICHT!', feuerwerk: 'FEUERWERK!' };
  const api = { AN, arena, KLASSEN: { illumina: Illumina }, TITEL, FARBEN: { prismenlicht: '#9fd8ff', feuerwerk: '#ff9ad0' }, LAMPEN, TURM, SPITZE, PFUETZEN, LICHT_R, LADEN, RUHE, PL_T, PL_B, FW_R, FW_WARN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Illumina = api;
})(typeof self !== 'undefined' ? self : this);
