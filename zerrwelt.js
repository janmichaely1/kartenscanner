// Zerrwelt (Sinnoh, Wunsch von Jan): Inseln schweben über einem Strudel, unten zieht Giratinas Schatten vorbei. Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-zerrwelt.js.
// Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben. Ohne DOM, in Node testbar. arenas.js trägt alles ein.
// AN = false: Die Arena ist abgeschaltet und kommt nirgends vor, bis es Sinnoh gibt (Region 4, REGION_ARENEN in cardlocke.js).
(function (root) {
  const AN = false, hyp = Math.hypot, ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), MX = 108, MY = 212;
  const um = o => ({ ...o, x: MX * 2 - o.x, y: MY * 2 - o.y }), o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (...a) => { const q = o(...a); return [q, um(q)]; };

  // ======== Aufbau ========
  // Der Boden besteht aus 13 Inseln. Ein Zeichen = ein Feld von KA × KB Bildpunkten, gleiche Buchstaben gehören zusammen, Punkt = Abgrund. Untere Hälfte gespiegelt
  const KA = 13, KB = 12.8, KX = -22, KY = 84, OBEN = ['...AAAABBBBBBDDDD...', '..AAAAABBBBBBDDDDD..', '.AAAAAABBBBBDDDDDDD.', 'EEAAAAABBBBBDDDDDFFF', 'EEEEAAABBBBBBDDFFFFF', 'EEEEEECCCCCCCCFFFFFF', 'EEEEEECCCCCCCCCFFFFF', 'EEEEECCCCCCCCCCFFFFF', 'GGGGGCCCCCCCCCHHHHHH', 'GGGGGGCCCCCCCCHHHHHH'];
  const GEGEN = { A: 'a', B: 'b', D: 'd', E: 'e', F: 'f', G: 'H', H: 'G', C: 'C', '.': '.' }, KARTE = [...OBEN, ...OBEN.map(z => [...z].reverse().map(q => GEGEN[q]).join('')).reverse()];
  const insel = (x, y) => { const z = KARTE[Math.floor((y - KY) / KB)], q = z && z[Math.floor((x - KX) / KA)]; return q && q !== '.' ? q : null; };
  const FELDER = [{ x: 17, y: 212 }, { x: 199, y: 212 }], FELD_R = 12; // Sternenfelder: Wer hineintritt, schwebt zum anderen
  // Bäume: je zwei Stellen. Wird einer berührt, zieht er sich in den Boden zurück und wächst an der anderen Stelle
  const BAEUME = [[[6, 150], [88, 132]], [[196, 128], [150, 158]], [[210, 274], [128, 292]], [[20, 296], [66, 266]]];
  const FUSS = [[24, 94], [192, 94], [228, 130], [228, 294], [192, 330], [24, 330], [-12, 294], [-12, 130]];
  const TITEL = { giratina: 'SCHATTEN AUS DER TIEFE!', kippen: 'DIE SCHWERKRAFT KIPPT!' }, FARBEN = { giratina: '#ff5a6a', kippen: '#7ab0ff' };
  const arena = () => ({ n: 'Zerrwelt', em: '🌀', hd: true, fall: false, view: { x: -60, y: -44, w: 336, h: 448 }, feet: { p: FUSS }, crumb: [], haz: [], grass: [],
    obst: [...paar(46, 116, 8, 'zstumpf', 130, { fix: true }), ...paar(176, 182, 8, 'zstumpf', 130, { fix: true, v: 1 }), ...paar(80, 108, 6, 'zbrocken', 50, { loot: 'heal' }), ...paar(212, 160, 6, 'zbrocken', 50, { loot: 'mix', v: 1 }),
      o(108, 212, 9, 'zorb', 380, { secret: 'loot', only: ['psychic', 'dark', 'dragon', 'metal'] })],
    ev: ['giratina', 'kippen'], wx: { p: 0.1, k: ['fog', 'dark'] }, tags: 'schwebende Inseln, Strudel, Giratinas Schatten',
    feat: ['Der Boden besteht aus 13 schwebenden Inseln. Sie sinken und kippen, wenn jemand darauf tritt oder eine Attacke einschlägt.', 'Wer über den Rand gestoßen wird, stürzt in den Strudel und kommt durch einen Riss zurück: 6 % Schaden.', 'Zwei Sternenfelder links und rechts: Wer hineintritt, schwebt im hohen Bogen zum anderen Feld.', 'Giratinas Schatten zieht unter den Inseln vorbei und schlägt an drei Stellen von unten zu: 8 % Schaden, und alle in der Nähe werden weggeschleudert.', 'Die Schwerkraft kippt: 4 s lang rutschen alle zur Seite, schwere und schwebende Pokémon nicht.', 'Felsstümpfe schweben davon, wenn sie getroffen werden, und kehren langsam zurück. Wer im Weg steht, wird mitgeschoben.', 'Bäume ziehen sich bei jeder Berührung in den Boden zurück und wachsen an anderer Stelle wieder.', 'In den grauen Brocken liegen Beeren.', 'Im Kristall liegt ein Schatz (Psycho, Finsternis, Drache oder Metall öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] });

  // ======== Regeln. E = Env, siehe arenas.js ========
  // Sturz: kleinstes Tempo nach außen, Dauer, Schaden, Pause · Feld: Flugdauer, Pause · Schatten: Umkreis, Schaden, Vorwarnung, Abstand der Schläge · Kippen: Dauer, Tempo · Stumpf: Schub, Rückzug, Dämpfung, weitester Weg · Baum: so lange weg
  const STURZ_V = 45, STURZ_T = 1.15, STURZ_HIT = 0.06, STURZ_CD = 6, FLUG = 0.9, FELD_CD = 7, GIRA_R = 18, GIRA_HIT = 0.08, GIRA_WARN = 1.25, GIRA_NACH = 0.65, KIPP_T = 4, KIPP_V = 20, SCHUB = 62, ZUG = 5, DAEMPF = 1.9, STUMPF_MAX = 20, BAUM_WEG = 3.2, BAUM_R = 15;
  // Abstand zum nächsten Rand (innen positiv) und Richtung nach außen
  const rand = (x, y) => { let m = null; for (let i = 0; i < FUSS.length; i++) { const a = FUSS[i], b = FUSS[(i + 1) % FUSS.length], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy), nx = dy / l, ny = -dx / l, d = (a[0] - x) * nx + (a[1] - y) * ny; if (!m || d < m.d) m = { d, nx, ny }; } return m; };
  const kippK = (q, t) => { const u = t - q.t0; return Math.max(0, Math.min(1, (u - 0.5) / 0.6, (KIPP_T - u) / 0.6)); }; // Stärke der Schieflage 0 bis 1
  class Zerrwelt {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.kipp = null; this.gira = null; this.zu = []; this.baum = BAEUME.map((p, i) => ({ i, ort: i % 2 && i < 2 ? 1 : 0, da: true, t0: -9 })); this.baum[1].ort = this.baum[3].ort = 0; this.feldT = [-99, -99]; }
    fest(f) { const t = this.S.t; return f.elite || f.item === 'heavy' || this.S.magOn(f) || f.floatUntil > t || f.liftUntil > t || f.flyUntil > t || f.holdUntil > t || !!f.hop || !!f.hole || !!f.sh || (f.dash && f.dash.until > t); }
    baumOrt(b) { return BAEUME[b.i][b.ort]; }
    // Jeder Einschlag: Inseln, Steine, Stümpfe und Bäume geben sofort nach. Viele Treffer an derselben Stelle zählen kurz als einer
    touch(k, x, y, r, a) {
      const E = this.E, t = this.S.t; this.zu = this.zu.filter(q => t - q.t < 0.22); if (!this.zu.some(q => ell(q.x, q.y, x, y) < 15)) { this.zu.push({ x, y, t }); E.ev('zhit', { x, y, r, k }); }
      for (const b of this.baum) if (b.da) { const [bx, by] = this.baumOrt(b); if (ell(bx, by, x, y) < r + 9) this.duck(b); }
      for (const q of this.S.rocks) if (q.kind === 'zstumpf' && !(t - q.schub < 0.3) && ell(q.x, q.y, x, y) < r + q.r + 5) { const u = a ? a.x : x, v = a ? a.y : y, l = hyp(q.x - u, q.y - v) || 1; q.schub = t; q.vx = (q.vx || 0) + (q.x - u) / l * SCHUB; q.vy = (q.vy || 0) + (q.y - v) / l * SCHUB * 0.8; E.ev('zschub', { x: q.x, y: q.y }); }
    }
    duck(b) { b.da = false; b.t0 = this.S.t; const [x, y] = this.baumOrt(b); this.E.ev('zweg', { x, y }); }
    broken() { }
    event(k, spot) {
      const E = this.E, S = this.S, t = S.t, rnd = S.rnd;
      if (k === 'giratina') {
        const P = [0, 1, 2].map(i => i < 2 ? spot() : S.randomSpot(20)); for (let i = 1; i < 3; i++) if (P.slice(0, i).some(q => ell(q[0], q[1], ...P[i]) < 34)) P[i] = S.randomSpot(20);
        const s = rnd() < 0.5 ? -1 : 1; this.gira = { t0: t, s, P, t1: t + GIRA_WARN + 2 * GIRA_NACH + 1.9 };
        P.forEach(([x, y], i) => E.later(t + 0.5 + i * GIRA_NACH, () => E.warn(x, y, GIRA_R, GIRA_WARN, 'zklaue', L => { E.touch('dark', x, y, GIRA_R, null); for (const f of L) { if (f.hop || f.flyUntil > S.t) continue; E.hurt(f, GIRA_HIT, 'ghost'); if (f.alive) E.push(f, x, y, 16); } }))); return true; }
      if (k === 'kippen') { this.kipp = { t0: t, ux: rnd() < 0.5 ? -1 : 1 }; return true; }
      return false;
    }
    step(t, dt, al) {
      const E = this.E, S = this.S, lauf = f => f.alive && !f.sh && !f.hole && !f.hop;
      if (this.gira && t > this.gira.t1) this.gira = null;
      if (this.kipp) { const k = kippK(this.kipp, t); if (t > this.kipp.t0 + KIPP_T) this.kipp = null; else if (k > 0) for (const f of al) if (lauf(f) && t - f.enterT > 0.5 && !this.fest(f) && !(f.kb && f.kb.until > t)) E.shift(f, this.kipp.ux * KIPP_V * k * dt, 0); }
      for (const q of S.rocks) if (q.kind === 'zstumpf') { if (q.hx == null) { q.hx = q.x; q.hy = q.y; q.vx = q.vx || 0; q.vy = q.vy || 0; } if (q.vx || q.vy || q.x !== q.hx || q.y !== q.hy) { q.vx += (-(q.x - q.hx) * ZUG - q.vx * DAEMPF) * dt; q.vy += (-(q.y - q.hy) * ZUG - q.vy * DAEMPF) * dt; let x = q.x + q.vx * dt - q.hx, y = q.y + q.vy * dt - q.hy; const l = hyp(x, y); if (l > STUMPF_MAX) { x *= STUMPF_MAX / l; y *= STUMPF_MAX / l; } if (l < 0.3 && hyp(q.vx, q.vy) < 1) { x = y = q.vx = q.vy = 0; } q.x = q.hx + x; q.y = q.hy + y; } }
      for (const b of this.baum) { const [x, y] = this.baumOrt(b); if (b.da) { if (t - b.t0 > 0.6 && al.some(f => lauf(f) && ell(f.x, f.y, x, y) < BAUM_R)) this.duck(b); } else if (t - b.t0 > BAUM_WEG) { const [u, v] = BAEUME[b.i][1 - b.ort]; if (!al.some(f => f.alive && ell(f.x, f.y, u, v) < 27)) { b.ort = 1 - b.ort; b.da = true; b.t0 = t; E.ev('zneu', { x: u, y: v }); } } }
      FELDER.forEach((p, i) => { for (const f of al) if (lauf(f) && t - f.enterT > 1 && !(f.zfT > t) && !this.fest(f) && ell(f.x, f.y, p.x, p.y) < FELD_R) {
        const z = FELDER[1 - i], [x, y] = S.clampXY(z.x + (i ? 20 : -20), z.y + (f.y < p.y ? -6 : 6), 0.97); f.zfT = t + FELD_CD; this.feldT[i] = t; f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + FLUG, x0: f.x, y0: f.y, x, y }; f.flyUntil = Math.max(f.flyUntil || 0, t + FLUG); f.busyUntil = Math.max(f.busyUntil || 0, t + FLUG); E.ev('zfeld', { x: p.x, y: p.y });
        E.later(t + FLUG, () => { if (!f.alive) return; S.collide(f); S.clamp(f); this.feldT[1 - i] = S.t; E.ev('zland', { x: f.x, y: f.y }); }); } });
    }
    // Stoß über den Rand: Sturz in den Strudel, zurück durch einen Riss
    wand(f) {
      const t = this.S.t, kb = f.kb; if (!kb || f.hole || f.elite || f.zsT > t || f.item === 'heavy') return; const q = rand(f.x, f.y); if (q.d > 1.5 || kb.vx * q.nx + kb.vy * q.ny < STURZ_V) return;
      const S = this.S, E = this.E, [x, y] = S.randomSpot(34); f.zsT = t + STURZ_T + STURZ_CD; f.kb = null; f.dash = null; f.hole = { t0: t, t1: t + STURZ_T, x0: f.x, y0: f.y, x, y, dmg: STURZ_HIT, nx: q.nx, ny: q.ny }; f.liftUntil = Math.max(f.liftUntil || 0, t + STURZ_T); E.stun(f, STURZ_T + 0.2); E.ev('zsturz', { x: f.x, y: f.y, nx: q.nx, ny: q.ny }); E.later(t + STURZ_T - 0.55, () => E.ev('zriss', { x, y }));
    }
    speed() { return 1; }
    steer() { return null; }
  }
  const api = { AN, arena, KLASSEN: { zerrwelt: Zerrwelt }, TITEL, FARBEN, KARTE, KA, KB, KX, KY, insel, FELDER, FELD_R, BAEUME, FUSS, rand, kippK, STURZ_T, STURZ_HIT, FLUG, GIRA_R, GIRA_HIT, GIRA_WARN, GIRA_NACH, KIPP_T, STUMPF_MAX, BAUM_WEG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Zerrwelt = api;
})(typeof self !== 'undefined' ? self : this);
