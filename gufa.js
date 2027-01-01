/* Gufa-Weitwurf (Event für Alola, Region 7; Jan, 01.01.2027: „Gufa Weitwurf actually funny. Kann auch rein“): Gufa vom Strand zurück ins Meer schleudern.
   Gufa.Spiel = Regeln und Bewegung ohne Bild (läuft auch in Node, für Prüfung und KI), Bild und Bedienung stehen in gufa-bild.js.
   Maße: 1 = 1 Meter auf der Anzeige. x = Weite ab der Schleuder, h = Höhe über dem Wasser. Das Meer beginnt bei MEER.
   Prüfen: node tools/gufa-pruefen.js */
(function (root) {
  'use strict';
  const { sin, cos, abs, PI, min, max, atan2, hypot: hyp, floor: fl, round } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => max(a, min(b, v)), zw = (a, b, q) => a + (b - a) * q;
  const WUERFE = 5, MEER = 9, G = 22, VMAX = 26, H0 = 1.9, WIND = 5, TICK = 1 / 120;
  // Gesamtweite → Sonderbonbons (Vorschlag: 2, 4 oder 6). Startwerte von Claude, gemessen mit tools/gufa-pruefen.js
  const LOHN = [[1, 2], [140, 4], [260, 6]], bonbons = m => LOHN.reduce((a, [ab, n]) => m >= ab ? n : a, 0);
  // Abstoßen mit der Faust: Wer kurz vor dem Aufkommen tippt, verliert kaum Schwung. Ein Tipp je Sprung, zu früh ist er vertan
  const FENSTER = 0.17, GENAU = 0.075, ABPRALL = { nichts: [0.78, 0.5], gut: [0.9, 0.72], perfekt: [0.94, 0.8] }, STEIL = 52 * PI / 180, AUS = 2;
  // Badegäste: Abschnitt, in dem sie schwimmen, halbe Breite und Höhe der Trefferfläche
  const GAESTE = { schiggy: { von: 15, bis: 23, b: 0.65, h: 1.2 }, enton: { von: 31, bis: 42, b: 0.85, h: 0.65 }, flegmon: { von: 52, bis: 66, b: 0.75, h: 1 } }, RING = { b: 1.25, von: 24, bis: 62 };

  const neu = rnd => { // Stand am Anfang, liegt im Event und übersteht ein Neuladen
    const gaeste = Object.entries(GAESTE).map(([k, g]) => ({ k, x: round(zw(g.von, g.bis, rnd()) * 10) / 10 })); let ring, n = 0;
    do ring = round(zw(RING.von, RING.bis, rnd()) * 10) / 10; while (n++ < 60 && gaeste.some(g => abs(g.x - ring) < 6));
    return { weiten: [], gaeste, ring, wind: wind(rnd), hat: false };
  };
  const wind = rnd => { const w = (rnd() * 2 - 1) * WIND; return round((abs(w) < 0.5 ? 0 : w) * 10) / 10; };

  class Spiel {
    // o: Stand aus neu(), rnd, melde(art, daten)
    constructor(o) { Object.assign(this, { rnd: Math.random, melde() { } }, o, { weiten: [...(o.weiten || [])], gaeste: o.gaeste.map(g => ({ ...g, x0: g.x, zorn: 0 })) }); this.t = 0; this.f = null; this.pause = 0; this.rest = 0; this.ende = this.weiten.length >= WUERFE; this.tipps = 0; }
    get summe() { return round(this.weiten.reduce((a, b) => a + b, 0)); }
    get offen() { return WUERFE - this.weiten.length; }
    get bereit() { return !this.f && !this.pause && !this.ende; }
    gastX(g, t = this.t) { return g.x0 + sin(t * 0.5 + g.x0) * 1.1; } // sie treiben langsam hin und her
    start(px, py) { // Zug nach hinten: Richtung und Länge (höchstens 1)
      const z = min(1, hyp(px, py)), w = cl(atan2(py, px), 4 * PI / 180, 80 * PI / 180); return { x: 0, h: H0, vx: cos(w) * z * VMAX, vy: sin(w) * z * VMAX, t: 0, n: 0, tipp: -9, frei: true, hoch: 0 };
    }
    wirf(px, py) { if (!this.bereit || hyp(px, py) < 0.15) return false; this.f = this.start(px, py); this.weiten.push(0); this.melde('wurf', { f: this.f }); return true; }
    // ein Schritt des Flugs: '' = weiter, sonst was geschah. T = Zeit des Spiels (die Badegäste treiben)
    flieg(f, T, dt) {
      f.t += dt; f.vx += this.wind * dt; f.vy -= G * dt; f.x += f.vx * dt; f.h += f.vy * dt; f.hoch = max(f.hoch, f.h);
      for (const g of this.gaeste) { if (g.weg) continue; const d = GAESTE[g.k]; if (f.h < d.h && f.h > -0.2 && abs(f.x - this.gastX(g, T)) < d.b) { f.gast = g; return 'gast'; } }
      if (f.h > 0 || f.vy > 0) return ''; f.h = 0;
      if (f.x < MEER) return 'sand';
      if (this.ring != null && abs(f.x - this.ring) < RING.b) return 'ring';
      const d = f.t - f.tipp, art = d <= GENAU ? 'perfekt' : d <= FENSTER ? 'gut' : 'nichts', steil = atan2(-f.vy, f.vx) > STEIL, [a, b] = ABPRALL[art];
      f.art = art; f.wucht = -f.vy; f.tipp = -9; f.frei = true; f.vx *= a; f.vy *= -b; f.n++;
      return steil && art === 'nichts' || f.vy < AUS || f.vx < 2.5 ? 'platsch' : 'sprung';
    }
    // Tippen im Flug. Wirkt beim nächsten Aufkommen, wenn es gleich so weit ist
    tippe() { const f = this.f; if (!f || !f.frei || f.aus || f.vy > 0 && f.h > 1.2) return false; f.frei = false; f.tipp = f.t; const r = this.bisWasser(f); this.melde('tipp', { f, frueh: r > FENSTER }); return true; }
    bisWasser(f) { return f.h <= 0 ? 0 : (f.vy + Math.sqrt(f.vy * f.vy + 2 * G * f.h)) / G; }
    schritt(dt) {
      if (this.ende) return; this.rest += dt;
      while (this.rest >= TICK) { this.rest -= TICK; this.t += TICK; if (this.f && !this.f.aus) { const k = this.flieg(this.f, this.t, TICK); if (k) this.ereignis(k); } else if (this.pause > 0 && (this.pause -= TICK) <= 0) this.weiter(); if (this.ende) return; }
    }
    ereignis(k) {
      const f = this.f; if (k === 'sprung') return this.melde('sprung', { f });
      f.aus = k; const w = k === 'sand' || k === 'gast' ? 0 : f.x; this.weiten[this.weiten.length - 1] = round(w * 10) / 10;
      if (k === 'ring') { this.ring = null; this.hat = true; } if (k === 'gast') f.gast.zorn = this.t;
      this.pause = k === 'gast' ? 3.1 : k === 'ring' ? 2.4 : 1.9; this.melde(k, { f, w: this.weiten[this.weiten.length - 1] });
    }
    weiter() { this.pause = 0; if (this.f.gast) this.f.gast.weg = true; /* beleidigt: schwimmt davon und stört nicht mehr */ this.f = null; if (this.weiten.length >= WUERFE) { this.ende = true; return this.melde('ende', {}); } this.wind = wind(this.rnd); this.melde('neu', {}); }
    // Mitspieler für KI, Film und Prüfung. g = Ungenauigkeit beim Ziehen, tipp = so oft trifft er den richtigen Moment
    plan(g = 0.05) {
      let best = null; for (let i = 0; i < 14; i++) { // probiert ein paar Würfe im Kopf, ohne Tippen
        const w = (18 + this.rnd() * 26) * PI / 180, z = 0.72 + this.rnd() * 0.28, p = [cos(w) * z, sin(w) * z], f = this.start(...p); let k = '', T = this.t; while (!k || k === 'sprung') k = this.flieg(f, T += TICK * 2, TICK * 2);
        const wert = k === 'sand' || k === 'gast' ? 0 : f.x + (k === 'ring' ? 60 : 0); if (!best || wert > best.wert) best = { wert, p }; }
      const n = () => (this.rnd() + this.rnd() - 1) * 2 * g; return [best.p[0] + n(), best.p[1] + n()];
    }
    pilotTipp(tipp = 0.6) { const f = this.f; if (!f || f.aus || !f.frei || f.vy > 0) return false; if (f.will == null || f.wn !== f.n) { f.wn = f.n; f.will = this.rnd() < tipp ? 0.02 + this.rnd() * 0.14 : 0.2 + this.rnd() * 0.3; } return this.bisWasser(f) <= f.will && this.tippe(); }
    schnell(g, tipp) { for (let i = 0; i < 40000 && !this.ende; i++) { if (this.bereit) this.wirf(...this.plan(g)); if (tipp) this.pilotTipp(tipp); if (this.pause > 0.02) this.pause = 0.01; this.schritt(1 / 60); } return this; }
  }
  const api = { Spiel, neu, bonbons, LOHN, WUERFE, MEER, GAESTE, RING, WIND, H0, G, FENSTER, GENAU };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Gufa = api;
})(typeof self !== 'undefined' ? self : this);
