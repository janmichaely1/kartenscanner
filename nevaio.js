// Nevaio City in vier Jahreszeiten (Einall, Wunsch von Jan). Vorbild: Nevaio City aus Pokémon Schwarz und Weiß mit Windmühle, Tümpel, Anhöhe, Treppe mit rotem Geländer und dem Winter, in dem alles zufriert.
// Hier stehen Aufbau, Texte und Regeln, gemalt wird in arena-nevaio.js. Alles ist punktgespiegelt um (108, 212), damit beide Seiten gleich viel davon haben, nur die Windmühle steht einmal (Wunsch von Jan). Keine Tiere. Ohne DOM, in Node testbar.
// Jahreszeit: sim.jahr (0 Frühling, 1 Sommer, 2 Herbst, 3 Winter), sim.jahrAlt = die vom letzten Kampf, dann zieht der Wechsel zu Kampfbeginn über den Platz. In Cardlocke zählt cardlocke.js weiter (jahrLos).
(function (root) {
  const hyp = Math.hypot, abs = Math.abs, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ell = (x, y, a, b) => hyp(x - a, (y - b) / 0.75), h1 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const MX = 108, MY = 212, o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more }), paar = (x, y, ...a) => [o(x, y, ...a), o(MX * 2 - x, MY * 2 - y, ...a)];
  const JAHR = [{ k: 'fruehling', n: 'Frühling', em: '🌸', c: '#ff9cc4', d: 'Blüten heilen 4 %' }, { k: 'sommer', n: 'Sommer', em: '☀️', c: '#ffc83a', d: 'Feuer-Attacken +15 % Schaden, Pusteblumen erhöhen das Lauftempo' }, { k: 'herbst', n: 'Herbst', em: '🍁', c: '#ff8a3a', d: 'Laubhaufen verdecken Beeren und Fallen' }, { k: 'winter', n: 'Winter', em: '❄️', c: '#a8e4ff', d: 'Der Tümpel ist zugefroren, das Eis kann brechen' }];

  // ======== Tümpel: weich verschmolzene Kreise. < 0 = im Wasser (Pixel bis zum Ufer, ungefähr). Der Wasserstand hängt an der Jahreszeit ========
  const KREISE = [[108, 212, 31], [78, 205, 29], [50, 213, 24], [90, 229, 20], [34, 206, 15]].flatMap(([x, y, r]) => x === MX ? [[x, y, r]] : [[x, y, r], [MX * 2 - x, MY * 2 - y, r]]), HOCH = 0.84;
  const teich = (x, y) => { let s = 0; for (const [a, b, r] of KREISE) s += Math.exp(-(hyp(x - a, (y - b) / HOCH) - r) / 5); return -5 * Math.log(s); };
  const STAND = [2.5, -6, 0, 0];
  const BR = { x: MX, hx: 13, y0: 168, y1: 256 }, aufBruecke = (x, y) => abs(x - BR.x) <= BR.hx && y >= BR.y0 && y <= BR.y1;

  // ======== Eisplatten im Winter: Vieleck um je einen Punkt (Voronoi), links und rechts der Brücke ========
  const KERNE = (() => { const K = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 22 + i * 21.5 + (j % 2) * 9 + (h1(i, j) - 0.5) * 8, y = 182 + j * 19 + (h1(j, i + 7) - 0.5) * 7; if (x < MX - 15 && teich(x, y) < -3) K.push([x, y]); } return [...K, ...K.map(([x, y]) => [MX * 2 - x, MY * 2 - y])]; })();
  const platteAn = (x, y) => { let b = -1, d = 1e9; for (let i = 0; i < KERNE.length; i++) { const q = KERNE[i]; if ((q[0] < MX) !== (x < MX)) continue; const e = hyp(x - q[0], (y - q[1]) / 0.85); if (e < d) { d = e; b = i; } } return b; };

  // ======== zehn Stellen: je nach Jahreszeit Blüte, Pusteblume, Laubhaufen oder Schneehaufen ========
  const STELLEN = [[8, 202], [58, 150], [95, 137], [42, 172], [77, 286]].flatMap(([x, y]) => [[x, y], [MX * 2 - x, MY * 2 - y]]);

  const arenen = () => ({
    nevaio: { n: 'Nevaio City', em: '🍁', fall: false, jahre: 4, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [108, 212, 116, 110] },
      grass: [{ x: 46, y: 262, rx: 17, ry: 8 }, { x: 170, y: 162, rx: 17, ry: 8 }, { x: 92, y: 110, rx: 15, ry: 7 }, { x: 124, y: 314, rx: 15, ry: 7 }],
      obst: [o(180, 138, 11, 'nmuehle', 99999, { fix: true }), ...paar(28, 146, 7, 'nbaum', 110), ...paar(66, 118, 7, 'nbaum', 110, { v: 1 }), ...paar(10, 242, 8, 'nfels', 160, { fix: true }), ...paar(120, 121, 6, 'nkiste', 40, { loot: 'mix', low: true }), ...paar(128, 166, 4, 'nlampe', 40, { low: true }),
        o(8, 172, 9, 'ntruhe', 110, { secret: 'loot', only: ['ice', 'fire', 'grass', 'metal'] })],
      ev: ['muehlwind', 'natur'], wx: { p: 0.15, k: ['fog'] }, tags: 'vier Jahreszeiten, Windmühle, Tümpel',
      feat: ['Mit jedem Kampf wechselt die Jahreszeit.', 'Frühling: Wer über eine Blüte läuft, heilt 4 % KP. Danach schließt sie sich für 9 Sekunden.', 'Sommer: Feuer-Attacken machen 15 % mehr Schaden. Wer eine Pusteblume streift, läuft kurz schneller. Im Tümpel steht wenig Wasser.', 'Herbst: In Laubhaufen stecken Beeren oder Fallen, die 1 Sekunde festhalten. Attacken wehen sie auseinander, Feuer verbrennt sie.', 'Winter: Der Tümpel friert zu und wird zum Weg. Treffer lassen das Eis brechen. Wer einbricht, erleidet 5 % Schaden und wird langsamer. Schneehaufen bremsen.', 'Im Wasser laufen alle außer Wasser-Pokémon langsamer, dafür löscht es Verbrennungen. Elektro setzt es unter Strom, Eis friert es ein Stück zu. Über die Brücke kommt man trocken.', 'Trifft man die Windmühle, weht ein Windstoß über den Platz: Im Frühling heilt er das eigene Team, im Sommer macht er es schneller, im Herbst schiebt er Gegner weg, im Winter bremst er sie.', 'Getroffene Bäume werfen Blüten, Laub oder Schnee ab.', 'In Kisten liegen Beeren. In der Truhe liegt ein Schatz (Eis, Feuer, Pflanze oder Metall öffnet sie): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] }
  });

  // ======== Regeln. E = Env, siehe arenas.js. Alle Werte von Claude gesetzt ========
  const typ = (f, k) => f.k === k || f.ck === k || f.ck2 === k;
  const WEG = 11, RUHE = [9, 12, Infinity, 12], HEIL = 0.04, TEMPO_T = 1.6, FALLE_T = 1, FALLE = 0.03, BREMS = 1.1, WASSER = [0.78, 0.88, 0.78, 0.78], EIS_V = 1.1, PL_HP = 3, EIS_ZU = 10, EINBRUCH = 0.05, EIN_SLOW = 2, SCHOLLE_T = 9, SCHOLLE_R = 22, STROM_T = 1.8, STROM_R = 46, STROM_RUHE = 6, FEUER = 1.15;
  const WIND_CD = 15, WIND_V = 190, WIND_HEIL = 0.03, WIND_T = 2, STOSS = 13, BAUM_CD = 6, BAUM_R = 24, NATUR_T = 8, WECHSEL_T = 2.4;
  class Nevaio {
    constructor(E) { this.E = E; const S = this.S = E.sim, R = S.rnd; if (S.jahr == null) S.jahr = Math.floor(R() * 4) % 4; this.j = S.jahr; this.sagt = false;
      const was = ['beere', 'beere', 'beere', 'beere', 'falle', 'falle', 'falle', 'leer', 'leer', 'beere']; if (this.j === 2) for (let i = was.length - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [was[i], was[k]] = [was[k], was[i]]; }
      this.stellen = STELLEN.map(([x, y], i) => ({ x, y, i, da: true, t0: -99, was: this.j === 2 ? was[i] : null })); this.platten = KERNE.map(([x, y], i) => ({ x, y, i, hp: PL_HP, t0: -99, hitT: -99, auf: 0 }));
      this.schollen = []; this.strom = null; this.stromT = -99; this.wind = []; this.natur = null; this.muehle = [-99, -99]; }
    // Wasserstand gerade (Hochwasser, Hitzewelle)
    get stand() { const q = this.natur, t = this.S.t; let s = STAND[this.j]; if (q && this.j < 2) { const k = cl((t - q.t0) / 1.5) * cl((q.until - t) / 1.5); s += this.j ? -9 * k : 9 * k; } return s; }
    amBoden(f, t) { return !(f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || f.hop || f.slip || f.sh || (f.dash && f.dash.until > t)); }
    eis(x, y) { return this.j === 3 && !aufBruecke(x, y) && teich(x, y) < 0; }
    scholle(x, y) { const t = this.S.t; return this.schollen.find(q => q.until > t && ell(q.x, q.y, x, y) < q.r) || null; }
    // steht hier offenes Wasser?
    nass(x, y) { if (aufBruecke(x, y) || teich(x, y) > this.stand - 1) return false; if (this.j === 3) { const i = platteAn(x, y); return i >= 0 && this.platten[i].auf > this.S.t; } return !this.scholle(x, y); }
    dmg(k) { return this.j === 1 && k === 'fire' ? FEUER : 1; }
    speed(f) { const t = this.S.t; if (!this.amBoden(f, t)) return 1; if (this.nass(f.x, f.y)) return typ(f, 'water') ? 1 : WASSER[this.j]; return this.eis(f.x, f.y) ? EIS_V : 1; }
    steer() { return null; }

    touch(k, x, y, r, a) {
      const E = this.E, S = this.S, t = S.t; if (t < 0) return; const schwer = k === 'fighting' || k === 'fire';
      for (const q of this.stellen) if (ell(q.x, q.y, x, y) < r + 9) this.stelleTreffer(q, k, a);
      for (const s of S.rocks) { if (s.hp <= 0) continue; if (s.kind === 'nmuehle') { if (a && ell(s.x, s.y, x, y) <= r + s.r + 5) { const i = s.y > MY ? 1 : 0; s.drehT = t; if (t > this.muehle[i] + WIND_CD) { this.muehle[i] = t; this.weht(s.x, s.y, a); } } } else if (s.kind === 'nbaum' && a && ell(s.x, s.y, x, y) <= r + s.r + 5) this.baum(s); }
      const d = teich(x, y); if (this.j === 3) { if (d < r * 0.5) { const L = this.platten.filter(q => q.auf <= t && ell(q.x, q.y, x, y) < r + 9), i = d < 0 ? platteAn(x, y) : -1; if (i >= 0 && !L.some(q => q.i === i) && this.platten[i].auf <= t) L.push(this.platten[i]); for (const q of L) if (k === 'ice') { if (q.hp < PL_HP) { q.hp = PL_HP; E.ev('eisheil', { x: q.x, y: q.y }); } } else if (a && !(q.hitT > t - 0.35)) this.knack(q, schwer ? 2 : 1); if (k === 'ice') for (const q of this.platten) if (q.auf > t + 0.4 && ell(q.x, q.y, x, y) < r + 12) { q.auf = t + 0.4; E.ev('eisheil', { x: q.x, y: q.y }); } } }
      else if (d < this.stand) { if (k === 'ice') { const q = this.schollen.find(q => q.until > t && ell(q.x, q.y, x, y) < 12); if (q) q.until = t + SCHOLLE_T; else { this.schollen.push({ x, y, r: SCHOLLE_R, t0: t, until: t + SCHOLLE_T, v: this.schollen.length % 3 }); if (this.schollen.length > 8) this.schollen.shift(); E.ev('scholle', { x, y }); } } else if (k === 'fire') for (const q of this.schollen) { if (q.until > t + 0.5 && ell(q.x, q.y, x, y) < q.r + r) { q.until = t + 0.5; E.ev('taut', { x: q.x, y: q.y }); } } }
      if (k === 'electric' && t > this.stromT + STROM_RUHE && d < 4 && !aufBruecke(x, y) && (this.j === 3 ? this.nass(x, y) : d < this.stand)) { this.stromT = t; this.strom = { x, y, t0: t, until: t + STROM_T, next: t + 0.1, a: a || null }; E.ev('stromt', { x, y }); }
    }
    weg(q) { q.da = false; q.t0 = this.S.t; }
    stelleTreffer(q, k, a) { const E = this.E, t = this.S.t, j = this.j;
      if (!q.da) { if (j === 0 && (k === 'grass' || k === 'water') && t > q.t0 + 1.5) { q.da = true; q.t0 = t; E.ev('spriesst', { x: q.x, y: q.y }); } return; } if (t - q.t0 < 0.6) return;
      if (j === 0) { if (k === 'fire' || k === 'ice') { this.weg(q); E.ev('welkt', { x: q.x, y: q.y }); } }
      else if (j === 1) { this.weg(q); E.ev('puste', { x: q.x, y: q.y }); }
      else if (j === 2) { const was = q.was; this.weg(q); q.brand = k === 'fire' ? t : 0; E.ev(k === 'fire' ? 'laubbrand' : 'laub', { x: q.x, y: q.y }); if (k === 'fire') { for (const f of E.near(q.x, q.y, 17)) if (f.alive && this.amBoden(f, t) && !typ(f, 'fire') && E.foe(a, f)) f.st.burn = { until: t + 2.2, src: a }; } else if (was === 'beere') E.drop('mix', q.x, q.y); else if (was === 'falle') E.ev('falleleer', { x: q.x, y: q.y }); q.was = 'leer'; }
      else { this.weg(q); E.ev('schnee', { x: q.x, y: q.y }); for (const f of E.near(q.x, q.y, 17)) if (a && E.foe(a, f)) this.bremse(f, BREMS); }
    }
    bremse(f, s) { const S = this.S; if (f.alive && !typ(f, 'ice') && f.item !== 'boots' && !S.magOn(f)) { f.st.slow = Math.max(f.st.slow || 0, S.t + s); return true; } return false; }
    // jemand läuft hinein
    betritt(q, f) { const E = this.E, S = this.S, t = S.t, j = this.j;
      if (j === 0) { if (f.hp >= f.maxHp) return; this.weg(q); S.heal(f, Math.max(1, Math.round(f.maxHp * HEIL))); E.ev('bluete', { x: q.x, y: q.y }); }
      else if (j === 1) { this.weg(q); f.st.haste = Math.max(f.st.haste || 0, t + TEMPO_T); E.ev('puste', { x: q.x, y: q.y, f: true }); }
      else if (j === 2) { const was = q.was; this.weg(q); q.brand = 0; q.was = 'leer'; E.ev('laub', { x: q.x, y: q.y }); if (was === 'beere') E.drop('mix', q.x, q.y); else if (was === 'falle' && !S.magOn(f)) { E.ev('falle', { x: f.x, y: f.y }); E.hurt(f, FALLE, 'spikes'); if (f.alive) { f.kb = null; f.st.root = Math.max(f.st.root || 0, t + FALLE_T); } } }
      else { this.weg(q); E.ev('schnee', { x: q.x, y: q.y }); this.bremse(f, BREMS); } }
    baum(s) { const E = this.E, S = this.S, t = S.t; s.schuettT = t; if (s.abT > t - BAUM_CD) return; s.abT = t; E.ev('baum', { x: s.x, y: s.y });
      if (this.j === 3) { for (const f of E.near(s.x, s.y, BAUM_R)) this.bremse(f, 1.2); } else if (this.j === 0) { for (const f of E.near(s.x, s.y, BAUM_R)) S.heal(f, Math.max(1, Math.round(f.maxHp * 0.02))); }
      else if (this.j === 2) { const q = this.stellen.filter(q => !q.da && ell(q.x, q.y, s.x, s.y) < 50)[0]; if (q) { q.da = true; q.t0 = t; q.was = S.rnd() < 0.4 ? 'beere' : 'leer'; } } }
    knack(q, n) { const t = this.S.t; if (q.auf > t) return; q.hitT = t; q.hp -= n; this.E.ev('knack', { x: q.x, y: q.y, i: q.i }); if (q.hp <= 0) this.bricht(q); }
    bricht(q) { const E = this.E, S = this.S, t = S.t; q.hp = 0; q.t0 = t; q.auf = t + EIS_ZU; E.ev('einbruch', { x: q.x, y: q.y, i: q.i }); for (const f of S.alive()) if (this.amBoden(f, t) && this.eis(f.x, f.y) && platteAn(f.x, f.y) === q.i) this.faellt(f); }
    faellt(f) { const E = this.E; E.ev('platsch', { x: f.x, y: f.y }); f.st.burn = null; f.brichT = this.S.t; if (typ(f, 'water') || typ(f, 'ice') || this.S.magOn(f)) return; E.hurt(f, EINBRUCH, 'lake'); if (f.alive && f.item !== 'boots') f.st.slow = Math.max(f.st.slow || 0, this.S.t + EIN_SLOW); }
    // Windstoß: läuft als Ring von der Mühle über den Platz. a = wer sie getroffen hat, ohne a wirkt er auf alle
    weht(x, y, a) { const t = this.S.t; this.wind.push({ x, y, t0: t, a: a || null, da: new Set(), st: new Set() }); this.E.ev('wind', { x, y, p: a ? a.team === 'p' : null }); }
    broken() { }
    event(k) { const t = this.S.t, E = this.E;
      if (k === 'muehlwind') { for (const s of this.S.rocks) if (s.kind === 'nmuehle') { s.drehT = t; this.weht(s.x, s.y, null); } return true; }
      if (k === 'natur') { E.ev('event', { k: 'natur', n: NATUR[this.j] }); this.natur = { t0: t, until: t + NATUR_T };
        if (this.j === 2) for (const q of this.stellen) { if (!q.da) { q.da = true; q.t0 = t + this.S.rnd(); q.was = ['beere', 'falle', 'leer', 'leer'][Math.floor(this.S.rnd() * 4)]; } }
        if (this.j === 3) { const L = this.platten.filter(q => q.auf <= t); for (const q of L) E.later(t + 0.3 + this.S.rnd() * 1.4, () => this.knack(q, 1)); }
        return true; } return false; }
    step(t, dt, al) {
      const E = this.E, S = this.S; if (!this.sagt) { this.sagt = true; E.ev('jahr', { j: this.j, neu: S.jahrAlt != null && S.jahrAlt !== this.j, x: MX, y: MY }); }
      if (this.natur && this.natur.until <= t) this.natur = null;
      for (const q of this.stellen) { if (!q.da) { if (t > q.t0 + RUHE[this.j]) { q.da = true; q.t0 = t; if (this.j === 0) E.ev('spriesst', { x: q.x, y: q.y, leise: true }); } continue; } if (t - q.t0 < 0.5) continue;
        for (const f of al) if (f.alive && this.amBoden(f, t) && ell(f.x, f.y, q.x, q.y) < WEG) { this.betritt(q, f); if (!q.da) break; } }
      for (const q of this.platten) if (q.auf && q.auf <= t) { q.auf = 0; q.hp = PL_HP; q.t0 = t; E.ev('eiszu', { x: q.x, y: q.y }); }
      for (const f of al) { if (!f.alive) continue; const q = f.nev || (f.nev = { nass: false, pl: -1, x: f.x, y: f.y, vx: 0, vy: 0 }), unten = this.amBoden(f, t), nass = unten && this.nass(f.x, f.y);
        if (this.j === 3) { const i = unten && this.eis(f.x, f.y) ? platteAn(f.x, f.y) : -1; if (i >= 0 && i !== q.pl) { const p = this.platten[i]; if (p.auf <= t) { p.trittT = t; if (p.hp === 1 && !typ(f, 'ice')) this.bricht(p); } else if (!q.nass && f.brichT !== t) this.faellt(f); } q.pl = i;
          // auf dem Eis gleitet man nach
          if (i >= 0 && !nass && !typ(f, 'ice') && dt > 0) { const vx = cl((f.x - q.x) / dt, -60, 60), vy = cl((f.y - q.y) / dt, -60, 60), m = Math.min(1, dt * 2.2); q.vx += (vx - q.vx) * m; q.vy += (vy - q.vy) * m; if (!f.kb && !(f.st.root > t) && hyp(q.vx, q.vy) > 4) E.shift(f, q.vx * 0.22 * dt, q.vy * 0.22 * dt); } else q.vx = q.vy = 0; q.x = f.x; q.y = f.y; }
        else if (nass && !q.nass) E.ev('rein', { x: f.x, y: f.y }); if (nass && f.st.burn) { f.st.burn = null; E.ev('geloescht', { x: f.x, y: f.y }); } q.nass = nass; if (!f.alive) continue; }
      if (this.schollen.length) this.schollen = this.schollen.filter(q => q.until > t - 0.8);
      const s = this.strom; if (s) { if (t >= s.until) this.strom = null; else if (t >= s.next) { s.next = t + 0.6; for (const f of al) if (f.alive && !typ(f, 'electric') && this.amBoden(f, t) && this.nass(f.x, f.y) && ell(f.x, f.y, s.x, s.y) < STROM_R) { E.ev('schlag', { x: f.x, y: f.y }); E.hurt(f, 0.03, 'shock', s.a); if (f.alive) S.paralyze(f, 1); } } }
      for (const w of this.wind) { const r = (t - w.t0) * WIND_V; for (const q of this.stellen) if (!w.st.has(q) && hyp(q.x - w.x, q.y - w.y) < r) { w.st.add(q); this.windStelle(q); }
        for (const f of al) if (f.alive && !w.da.has(f) && hyp(f.x - w.x, f.y - w.y) < r) { w.da.add(f); this.windWirkt(w, f); } }
      if (this.wind.length) this.wind = this.wind.filter(w => t < w.t0 + 2.2);
    }
    windStelle(q) { const E = this.E, t = this.S.t; if (this.j === 0) { if (!q.da) { q.da = true; q.t0 = t; E.ev('spriesst', { x: q.x, y: q.y }); } } else if (this.j === 1) { if (q.da) { this.weg(q); E.ev('puste', { x: q.x, y: q.y }); } } else if (this.j === 2) { if (q.da) this.stelleTreffer(q, null, null); } else if (!q.da) { q.da = true; q.t0 = t; } }
    windWirkt(w, f) { const E = this.E, S = this.S, t = S.t, eigen = w.a ? !E.foe(w.a, f) : null; if (this.j < 2 ? eigen === false : eigen === true) return;
      if (this.j === 0) { S.heal(f, Math.max(1, Math.round(f.maxHp * WIND_HEIL))); E.ev('windheil', { x: f.x, y: f.y }); } else if (this.j === 1) f.st.haste = Math.max(f.st.haste || 0, t + WIND_T);
      else if (this.j === 2) { const d = hyp(f.x - w.x, f.y - w.y) || 1; S.knock(f, (f.x - w.x) / d, (f.y - w.y) / d, STOSS, w.a); } else if (this.bremse(f, WIND_T)) E.ev('windkalt', { x: f.x, y: f.y }); }
  }
  const TITEL = { muehlwind: 'DIE MÜHLEN DREHEN AUF!', natur: 'NEVAIO' }, NATUR = ['HOCHWASSER!', 'HITZEWELLE!', 'HERBSTSTURM!', 'DAS EIS KNACKT!'];
  // Wechsel: Front läuft schräg von links oben nach rechts unten. Ergebnis true = hier gilt schon die neue Jahreszeit
  const front = t => { const u = cl((t - 0.35) / WECHSEL_T); return -70 + u * 600; }, schraeg = (x, y) => (x + 36) + (y + 12) * 0.62;
  const api = { arenen, KLASSEN: { nevaio: Nevaio }, ids: ['nevaio'], TITEL, NATUR, FARBEN: { muehlwind: '#d8f4ff', natur: '#ffe08a' }, JAHR, teich, STAND, KREISE, BR, aufBruecke, KERNE, platteAn, STELLEN, PL_HP, EIS_ZU, STROM_R, WIND_V, WIND_CD, BAUM_CD, RUHE, NATUR_T, WECHSEL_T, front, schraeg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Nevaio = api;
})(typeof self !== 'undefined' ? self : this);
