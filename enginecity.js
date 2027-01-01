// Engine City (Galar, Wunsch von Jan). Vorbild: die Fabrikstadt aus Schwert und Schild, roter Backstein, dicke Rohre, Eisenbrücke, Zahnräder und Dampf. Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-engine.js.
// Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben. Keine Tiere. Ohne DOM, in Node testbar. arenas.js trägt alles ein.
// AN = false: Die Arena ist abgeschaltet und kommt nirgends vor, bis es Galar gibt (Region 8, REGION_ARENEN in cardlocke.js).
(function (root) {
  const AN = false, hyp = Math.hypot, cos = Math.cos, sin = Math.sin, TAU = Math.PI * 2, ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), MX = 108, MY = 212, ST = sin(0.98); // ST: so stark ist der Boden im Bild gestaucht (wie in arena-hoenn.js)
  const o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, r, kind, hp, m = {}) => [o(x, y, r, kind, hp, m), o(MX * 2 - x, MY * 2 - y, r, kind, hp, { ...m, ...(m.rx != null ? { rx: -m.rx, ry: -m.ry } : {}) })];

  // ======== Räderwerk: drei Zahnräder liegen flach im Boden und greifen ineinander. z = Zähne, dreh = Drehrichtung. Teilkreise berühren sich genau ========
  const RAD = [{ x: 54, y: 166, r: 45, z: 25, dreh: -1 }, { x: 108, y: 212, r: 32.4, z: 18, dreh: 1 }, { x: 162, y: 258, r: 45, z: 25, dreh: -1 }], RAND = 17; // RAND = Tempo am Zahnkranz in Bildpunkten je Sekunde
  // Zahnkranz außen herum (Wunsch von Jan: der äußerste Kreis dreht sich mit). Innen verzahnt, Teilkreis = Mitte + zwei große Halbmesser, damit beide großen Räder genau hineingreifen. Ein Hohlrad läuft wie die Räder darin
  const KRANZ = { x: MX, y: MY, r: 122.4, z: 68, dreh: -1, innen: 115 };
  const radAb = (q, x, y) => hyp(x - q.x, (y - q.y) / ST), radAn = (x, y, m = 1) => { const i = RAD.findIndex(q => radAb(q, x, y) < q.r + m); return i < 0 && radAb(KRANZ, x, y) > KRANZ.innen - m ? 3 : i; }, rad = i => RAD[i] || KRANZ; // 3 = Zahnkranz
  const DECKEL = [[136, 178], [80, 246], [193, 160], [23, 264], [108, 128], [108, 296]], DECKEL_R = 9; // Schachtdeckel
  const TITEL = { ueberdruck: 'ÜBERDRUCK!', volldampf: 'VOLLDAMPF!' }, FARBEN = { ueberdruck: '#dfe8f4', volldampf: '#ffb04a' };
  const arena = () => ({ n: 'Engine City', em: '⚙️', hd: true, fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [MX, MY, 116, 110] }, crumb: [], haz: [], grass: [],
    obst: [...paar(184, 180, 7, 'erohr', 45, { rx: -1, ry: 0 }), ...paar(134, 130, 7, 'erohr', 45, { rx: 0, ry: 1 }), ...paar(150, 203, 5, 'ehebel', 99999, { fix: true }), ...paar(203, 198, 5, 'elampe', 90), ...paar(87, 127, 7, 'ekiste', 45, { loot: 'heal' }), ...paar(170, 140, 8, 'ekohle', 70, { loot: 'mix' }),
      o(160, 157, 10, 'ekessel', 120, { secret: 'loot', only: ['fire', 'metal', 'electric', 'fighting'] })],
    ev: ['ueberdruck', 'volldampf'], wx: { p: 0.3, k: ['fog', 'rain'] }, tags: 'drehende Zahnräder, Dampfrohre, Hebel',
    feat: ['Drei Zahnräder und ein riesiger Zahnkranz am Rand greifen ineinander. Wer darauf steht, fährt mit.', 'Feuer heizt das Räderwerk auf: 5 Sekunden lang läuft es doppelt so schnell. Wasser und Eis halten es 3 Sekunden lang an.', 'Zwei Hebel stehen in der Mitte. Wer einen trifft, dreht die Laufrichtung um.', 'Dampfrohre platzen nach genug Treffern. 5 Sekunden lang bläst der Dampf alle weg, die davorstehen.', 'Überdruck: Vier Schachtdeckel fliegen nacheinander in die Luft. 7 % Schaden, und alle in der Nähe werden weggeschleudert.', 'Volldampf: 5 Sekunden lang rasen die Zahnräder, danach laufen sie andersherum.', 'In Kisten und Kohlenwagen liegen Beeren. Kohle brennt.', 'Im alten Dampfkessel liegt ein Schatz (Feuer, Metall, Elektro oder Kampf öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte von Claude gesetzt ========
  const HEISS_T = 5, HEISS = 2, HALT_T = 3, ELEM_CD = 6, VOLL_T = 5, VOLL = 3.2, TRAEGE = 2.4, HEBEL_CD = 9, STRAHL_T = 5, STRAHL_L = 68, STRAHL_V = 62, DECK_R = 18, DECK_WARN = 1.25, DECK_HIT = 0.07, DECK_STOSS = 17;
  const strahlB = l => 9 + l * 0.14; // halbe Breite des Dampfstrahls im Abstand l
  const imStrahl = (q, x, y) => { const dx = x - q.x, dy = (y - q.y) / ST, l = dx * q.rx + dy * q.ry, b = Math.abs(dx * q.ry - dy * q.rx); return l > -4 && l < STRAHL_L && b < strahlB(l) ? 1 - 0.55 * Math.max(0, l) / STRAHL_L : 0; };
  class Engine {
    constructor(E) { this.E = E; this.S = E.sim; this.w = 0; this.v = 1; this.sinn = 1; this.heiss = -9; this.halt = -9; this.voll = -9; this.elemT = -99; this.hebelT = -99; this.strahlen = []; this.auf = DECKEL.map(() => -99); } // w = Weg am Zahnkranz, v = Tempo (1 = normal, Vorzeichen = Richtung)
    winkel(i) { const q = rad(i); return this.w * q.dreh / q.r; }
    get laeuft() { return Math.abs(this.v) > 0.15; }
    amBoden(f, t) { return !(f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.holdUntil > t || f.hop || f.slip || f.sh || f.hole || (f.dash && f.dash.until > t)); }
    touch(k, x, y, r, a) {
      const E = this.E, t = this.S.t; if (t < 0) return;
      const i = radAn(x, y, r * 0.5); if (i >= 0) { if (!(this.hitT > t - 0.2)) { this.hitT = t; E.ev('eschlag', { x, y, i }); }
        if (t > this.elemT + ELEM_CD) { if (k === 'fire') { this.elemT = this.heiss = t; this.halt = -9; E.ev('eheiss', { x, y, i }); } else if (k === 'water' || k === 'ice') { this.elemT = this.halt = t; this.heiss = -9; E.ev('ehalt', { x, y, i, k }); } } }
      if (a && t > this.hebelT + HEBEL_CD) { const h = this.S.rocks.find(p => p.kind === 'ehebel' && ell(p.x, p.y, x, y) <= r + p.r + 4); if (h) { this.hebelT = t; this.sinn *= -1; E.ev('ehebel', { x: h.x, y: h.y }); } }
      for (let j = 0; j < DECKEL.length; j++) if (ell(DECKEL[j][0], DECKEL[j][1], x, y) < r + DECKEL_R && !((this.klT || [])[j] > t - 0.4)) { (this.klT = this.klT || [])[j] = t; E.ev('eklapper', { x: DECKEL[j][0], y: DECKEL[j][1], j }); }
    }
    broken(q) { if (q.kind !== 'erohr') return; const t = this.S.t; this.strahlen.push({ x: q.x, y: q.y, rx: q.rx, ry: q.ry, t0: t, t1: t + STRAHL_T }); this.E.ev('eplatzt', { x: q.x, y: q.y, rx: q.rx, ry: q.ry }); }
    event(k) {
      const E = this.E, S = this.S, t = S.t;
      if (k === 'volldampf') { this.voll = t; this.halt = -9; E.ev('evoll', { x: MX, y: MY }); E.later(t + VOLL_T, () => { this.sinn *= -1; E.ev('ewende', { x: MX, y: MY }); }); return true; }
      if (k === 'ueberdruck') { const L = DECKEL.map((_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(S.rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
        L.slice(0, 4).forEach((j, n) => E.later(t + 0.5 + n * 0.55, () => { const [x, y] = DECKEL[j]; E.warn(x, y, DECK_R, DECK_WARN, 'edeckel', T => { this.auf[j] = S.t; for (const f of T) { if (!this.amBoden(f, S.t)) continue; E.hurt(f, DECK_HIT, 'geyser'); if (f.alive) E.push(f, x, y, DECK_STOSS); } }); })); return true; }
      return false;
    }
    step(t, dt, al) {
      const S = this.S, E = this.E, voll = t < this.voll + VOLL_T && t >= this.voll, ziel = (voll ? VOLL : t < this.halt + HALT_T ? 0 : t < this.heiss + HEISS_T ? HEISS : 1) * this.sinn; this.v += (ziel - this.v) * Math.min(1, dt * TRAEGE); const ds = this.v * RAND * dt; this.w += ds;
      for (const f of al) { if (!f.alive) continue; const i = this.amBoden(f, t) ? radAn(f.x, f.y) : -1; if (i !== f.eRad) { if (i >= 0 && f.eRad != null) E.ev('etritt', { x: f.x, y: f.y, i }); f.eRad = i; } if (i < 0 || (f.kb && f.kb.until > t) || t - f.enterT < 0.5) continue; const q = rad(i), a = ds * q.dreh / q.r, dx = f.x - q.x, dz = (f.y - q.y) / ST, c = cos(a), s = sin(a); E.shift(f, dx * c - dz * s - dx, (dx * s + dz * c - dz) * ST); }
      if (this.strahlen.length) { this.strahlen = this.strahlen.filter(q => q.t1 > t); for (const q of this.strahlen) for (const f of al) { if (!f.alive || f.item === 'heavy' || f.elite || S.magOn(f) || f.hop || f.sh || f.hole) continue; const k = imStrahl(q, f.x, f.y); if (!k) continue; if (!(f.eDampf > t - 0.5)) E.ev('ebluest', { x: f.x, y: f.y }); f.eDampf = t; E.shift(f, q.rx * k * STRAHL_V * dt, q.ry * k * STRAHL_V * dt * ST); } }
    }
    speed() { return 1; }
    steer() { return null; }
  }
  const api = { AN, arena, KLASSEN: { enginecity: Engine }, TITEL, FARBEN, RAD, KRANZ, RAND, ST, radAb, radAn, DECKEL, DECKEL_R, DECK_R, DECK_WARN, STRAHL_T, STRAHL_L, strahlB, imStrahl, HEISS_T, HALT_T, VOLL_T, HEBEL_CD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EngineCity = api;
})(typeof self !== 'undefined' ? self : this);
