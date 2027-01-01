/* Alarm in der Pokéball-Fabrik (Event für Kalos, Wunsch von Jan, 01.01.2027): Bälle auf dem Fließband sortieren.
   Fabrik.Spiel = Regeln ohne Bild (läuft auch in Node, für Prüfung und KI), das Bild dazu steht in fabrik-bild.js.
   Gute Bälle nach rechts, kaputte nach links. Ein Ball, der unsortiert vom Band fällt, zählt als Fehler. Wer 30 Sekunden mit weniger als 5 Fehlern übersteht, bekommt den Meisterball.
   Prüfen: node tools/fabrik-pruefen.js */
(function (root) {
  'use strict';
  const ZEIT = 30, FEHLER = 5, BON = 2, LANG = 4, V0 = 0.7, V1 = 1.45, KAPUTT = 0.45, AB = 1.2; // V: Bälle je Sekunde am Anfang und Ende · LANG: so viele Ballabstände ist das Band lang · AB: ab hier ist ein Ball nah genug zum Sortieren
  const ARTEN = ['poke', 'super', 'hyper'], MACKEN = ['riss', 'farbe', 'knopf'];

  class Spiel {
    // o: zeit, f (Fehler bisher), n (richtig sortiert bisher), rnd, melde(art, daten)
    constructor(o) {
      Object.assign(this, { zeit: ZEIT, f: 0, n: 0, rnd: Math.random, melde: () => { } }, o);
      this.L = []; this.neu = 0; this.ende = false; this.warum = ''; this.reihe = 0; this.lauf = 0; this.nr = 0;
    }
    get tempo() { return V0 + (V1 - V0) * (1 - this.zeit / ZEIT); }
    get geschafft() { return this.f < FEHLER; }
    ball() {
      let k = this.rnd() < KAPUTT; if (Math.abs(this.reihe) >= 3) k = this.reihe < 0; // nie mehr als 3 gleiche hintereinander
      this.reihe = k ? Math.max(0, this.reihe) + 1 : Math.min(0, this.reihe) - 1;
      const w = L => L[Math.floor(this.rnd() * L.length)], b = { i: this.nr++, art: w(ARTEN), macke: k ? w(MACKEN) : null, v: Math.floor(this.rnd() * 2), pos: 0, st: 'band', t: 0 };
      this.L.push(b); this.melde('neu', b); return b;
    }
    vorn() { return this.L.find(b => b.st === 'band' && b.pos >= AB) || null; }
    fehler(b, art) { this.f++; this.melde('fehler', { b, art }); if (this.f >= FEHLER) this.aus('fehler'); }
    aus(warum) { if (this.ende) return; this.ende = true; this.warum = warum; this.melde('ende', { warum }); }
    sortiere(rechts, b = this.vorn()) {
      if (this.ende || !b || b.st !== 'band' || b.pos < AB) return null;
      b.st = rechts ? 'rechts' : 'links'; b.t = 0; const ok = rechts === !b.macke; b.ok = ok;
      if (ok) { this.n++; this.melde('richtig', { b }); } else this.fehler(b, b.macke ? 'war kaputt' : 'war gut');
      return ok;
    }
    schritt(dt) {
      for (const b of this.L) if (b.st !== 'band') b.t += dt;
      this.L = this.L.filter(b => b.st === 'band' || b.t < 1.2); if (this.ende) return;
      const d = this.tempo * dt; this.lauf += d; this.neu -= d; if (this.neu <= 0) { this.ball(); this.neu += 1; }
      for (const b of this.L) if (b.st === 'band') { b.pos += d; if (b.pos >= LANG) { b.st = 'fall'; b.t = 0; b.ok = false; this.fehler(b, 'verpasst'); if (this.ende) return; } }
      this.zeit = Math.max(0, this.zeit - dt); if (!this.zeit) this.aus('zeit');
    }
    // Mitspieler für KI, Film und Prüfung: g = Anteil falscher Griffe
    pilot(dt, g = 0.06) {
      const b = this.vorn(); if (!b || this.ende) return null; if (this.ziel !== b) { this.ziel = b; this.warte = 0.28 + this.rnd() * 0.3; } this.warte -= dt;
      return this.warte > 0 ? null : { rechts: !b.macke !== (this.rnd() < g), b };
    }
    schnell(g) { for (let i = 0; i < 2000 && !this.ende; i++) { const w = this.pilot(1 / 30, g); if (w) this.sortiere(w.rechts, w.b); this.schritt(1 / 30); } return this; } // ohne Bild bis zum Ende
  }

  const api = { Spiel, ZEIT, FEHLER, BON, LANG, AB, ARTEN, MACKEN };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Fabrik = api;
})(typeof self !== 'undefined' ? self : this);
