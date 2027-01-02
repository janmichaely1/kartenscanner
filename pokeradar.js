/* Pokéradar (Event für Sinnoh, Jan, 02.01.2027: „Bau alle events mal“): Mehrere Grasbüschel wackeln, das richtige wackelt im Takt des Radars. Jeder Treffer verlängert die Kette
   und erhöht die Chance, dass das Pokémon schillert. Nach jedem Treffer darf man es mitnehmen oder weitersuchen, ein Fehler beendet die Kette ohne Beute.
   PokeRadar.Spiel = Regeln ohne Bild (läuft auch in Node, für Prüfung und KI), PokeRadar.auf(el, o) = Bild und Bedienung über den ganzen Bildschirm.
   Wiese, Bäume und Blumen aus den Bausteinen der Arenen, keine Tiere. Prüfen: node tools/pokeradar-pruefen.js */
(function (root) {
  'use strict';
  const { sin, cos, abs, PI, min, max, hypot: hyp, floor: fl, round, random: rnd } = Math, TAU = PI * 2;
  const cl = (v, a = 0, b = 1) => max(a, min(b, v)), weich = q => { q = cl(q); return q * q * (3 - 2 * q); }, zw = (a, b, q) => a + (b - a) * q;

  // ======== Regeln ======== alle Zahlen von Claude
  const KETTE = 10, SCHILLER = [0.01, 0.02, 0.04, 0.06, 0.09, 0.13, 0.18, 0.25, 0.35, 1]; // Chance beim 1., 2., … Treffer, der 10. schillert immer
  const BUESCHEL = [4, 4, 5, 5, 6, 6, 7, 7, 8, 8], ZEIT = [12, 12, 11, 11, 10, 10, 9, 9, 8, 8], GLEICH = [0, 0, 1, 1, 2, 2, 3, 4, 5, 6]; // GLEICH: so viele falsche wackeln genauso oft je Runde, nur mit anderen Abständen
  // Takt: Abstände zwischen den Schlägen in Fünftelsekunden, zusammen immer 9 (1,8 s). Alle verschieden, auch verschoben
  const SCHLAG = 0.2, LANG = 9, TAKTE = [[9], [2, 7], [3, 6], [4, 5], [2, 2, 5], [2, 3, 4], [2, 4, 3], [3, 3, 3], [2, 2, 2, 3]], VOR = 0.9; // VOR: so lange sendet das Radar, bevor es raschelt
  const PILOT = [0.97, 0.96, 0.94, 0.92, 0.88, 0.85, 0.8, 0.75, 0.7, 0.65], PILOT_STOP = 5; // Mitspieler der KI: Trefferquote je Runde, ab dieser Kette hört er auf
  const zeiten = takt => { let s = 0; return takt.map(g => { const t = s * SCHLAG; s += g; return t; }); }, RUNDE = SCHLAG * LANG;
  const seit = (z, t) => { const q = ((t % RUNDE) + RUNDE) % RUNDE; let a = RUNDE; for (const s of z) a = min(a, q >= s ? q - s : q - s + RUNDE); return a; }; // Sekunden seit dem letzten Schlag
  const nimm = (L, r) => L[fl(r() * L.length)];

  class Spiel {
    // o: kette = schon geschafft (nach einem Neuladen), extra = Schillerchance des Runs (Schillerpin, Sammler), rnd, melde(art, daten)
    constructor(o) { Object.assign(this, { kette: 0, extra: 0, schiller: false, rnd: Math.random, melde: () => { } }, o); this.phase = this.kette ? 'treffer' : 'ruhe'; this.B = []; this.ende = false; this.t = 0; }
    chance(k = this.kette) { const p = SCHILLER[min(k, KETTE - 1)]; return 1 - (1 - p) * (1 - min(1, this.extra)); } // des nächsten Treffers
    suche() {
      if (this.ende || this.phase === 'suche') return false; const k = min(this.kette, KETTE - 1), r = this.rnd, n = BUESCHEL[k];
      const ziel = nimm(GLEICH[k] ? TAKTE.filter(t => t.length === 2 || t.length === 3) : TAKTE.filter(t => t.length < 4), r), so = TAKTE.filter(t => t !== ziel && t.length === ziel.length), anders = TAKTE.filter(t => t.length !== ziel.length);
      const F = Array.from({ length: n - 1 }, (_, i) => nimm(i < GLEICH[k] ? so : anders, r)); this.ziel = fl(r() * n); this.radar = zeiten(ziel);
      F.splice(this.ziel, 0, ziel); this.B = F.map((t, i) => ({ i, z: zeiten(t), v: i === this.ziel ? 0 : r() * RUNDE, fest: nimm([0, 1, 2], r) })); this.T = this.zeit = ZEIT[k]; this.t = -VOR; this.phase = 'suche'; this.tip = null; this.melde('suche', this); return true;
    }
    seit(i) { return this.t < 0 ? RUNDE : i < 0 ? seit(this.radar, this.t) : min(this.t + 0.001 + (this.B[i].v ? RUNDE : 0), seit(this.B[i].z, this.t + this.B[i].v)); }
    tipp(i) {
      if (this.phase !== 'suche' || this.t < 0 || !this.B[i]) return false; this.tip = i; if (i !== this.ziel) return this.aus('falsch');
      this.schiller = this.rnd() < this.chance(); this.kette++; this.phase = 'treffer'; this.melde('treffer', this); return true; // Schillert es, ist die Suche am Ziel: Es bleibt nur das Mitnehmen
    }
    nehmen() { if (this.phase !== 'treffer' || this.ende) return false; return this.aus('genommen'); }
    aus(warum) { this.warum = warum; this.da = warum === 'genommen'; this.phase = 'aus'; this.ende = true; this.melde('ende', this); return true; }
    schritt(dt) { if (this.phase !== 'suche') return; this.t += dt; if (this.t > 0) this.zeit = max(0, this.T - this.t); if (!this.zeit) this.aus('zeit'); }
    // Mitspieler: tippt nach ein bis zwei Takten, hört bei einer Kette von stop auf. g = zusätzliche Fehler
    pilotTipp(g = 0) { return this.rnd() < PILOT[min(this.kette, KETTE - 1)] - g ? this.ziel : (this.ziel + 1 + fl(this.rnd() * (this.B.length - 1))) % this.B.length; }
    schnell(stop = PILOT_STOP, g = 0) { while (!this.ende) { if (this.phase === 'suche') { this.t = max(this.t, 0.01); this.tipp(this.pilotTipp(g)); } else if (this.phase === 'treffer' && (this.schiller || this.kette >= stop)) this.nehmen(); else this.suche(); } return this; }
  }
  const api = { Spiel, KETTE, SCHILLER, BUESCHEL, ZEIT, TAKTE, RUNDE, VOR, PILOT_STOP, seit, zeiten };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.PokeRadar = api; if (typeof document === 'undefined') return;

  // ======== Bild ========
  const blatt = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });
  let el = null, cv = null, c = null, o = null, sp = null, B = null, W = 0, HH = 0, Q = 1, U = 90, raf = 0, letzt = 0, T = 0, modus = '', P = [], R = null, L = [], RI = [], TXT = [], ruhig = false, zT = 0, alt = [], mon = null, leuchtet = 0, KI_T = 0, halt = false;
  const quer = () => W > HH;
  function masse() {
    W = el.clientWidth; HH = el.clientHeight; Q = min(2, root.devicePixelRatio || 1); cv.width = round(W * Q); cv.height = round(HH * Q); const s = parseFloat(getComputedStyle(el).getPropertyValue('--st')) || 0;
    if (quer()) { const r = min(HH * 0.27, 118); R = { x: W - r - 26, y: HH * 0.56, r }; B = { x0: 16, x1: W - r * 2 - 62, y0: s + 122, y1: HH - 34, baum: s + 66 }; U = min((B.x1 - B.x0) / 4.5, (B.y1 - B.y0) / 2.05); }
    else { const r = min(W * 0.235, HH * 0.125); R = { x: W / 2, y: HH - r - 30, r }; B = { x0: 10, x1: W - 10, y0: s + 205, y1: HH - r * 2 - 66, baum: s + 148 }; U = min(W / 3.35, (B.y1 - B.y0) / 3.05); }
  }
  // Plätze der Büschel: Reihen, leicht versetzt, damit es gewachsen aussieht. y = Fuß des Büschels
  function plaetze(n, r) {
    const Z = (quer() ? { 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4] } : { 4: [2, 2], 5: [2, 1, 2], 6: [2, 2, 2], 7: [2, 3, 2], 8: [3, 2, 3] })[n], w = B.x1 - B.x0, h = B.y1 - B.y0, L = [];
    Z.forEach((k, j) => { for (let i = 0; i < k; i++) { const br = k === 1 ? 0 : min(w / k, U * 1.75), x = (B.x0 + B.x1) / 2 + (i - (k - 1) / 2) * br + (k < 3 || quer() ? (r() - 0.5) * U * 0.28 : 0), y = B.y0 + (j + 0.82) / Z.length * h + (r() - 0.5) * min(U * 0.2, h / Z.length * 0.16); L.push({ x: cl(x, B.x0 + U * 0.52, B.x1 - U * 0.52), y }); } }); return L;
  }

  const halm = (g, x, y, x1, y1, b, col) => { const mx = zw(x, x1, 0.28), my = zw(y, y1, 0.6); g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - b * 1.9, zw(y, y1, 0.2), mx - b, my, x1, y1); g.bezierCurveTo(mx + b, my, x + b * 1.9, zw(y, y1, 0.2), x, y); g.fill(); };
  // Hohes Gras in drei Lagen (hinten, Mitte, vorn), die einzeln schwanken. Vorn heller, unten dunkel
  function grasBild(v) {
    const { lin, oval, mist, mix, rng } = root.ArenaHD.kit, w = U * 1.5, h = U * 1.42, r = rng(61 + v * 17), fuss = h - U * 0.24, S = Q;
    const F = [['#0b2f2a', '#1b5a3c', '#3f8a4a'], ['#0f3f30', '#2a7a44', '#74b452'], ['#145036', '#3f9a4a', '#b4dc68']];
    return [0, 1, 2].map(j => { const q = blatt(w * S, h * S), g = q.getContext('2d'); g.scale(S, S); g.lineCap = 'round'; if (!j) { mist(g, w / 2, fuss + U * 0.02, U * 0.66, U * 0.2, '#0a2418', 0.85); }
      const n = [30, 30, 26][j]; for (let i = 0; i < n; i++) { const a = (i * 0.618 + r() * 0.1) % 1, x = (a - 0.5) * 2, tief = (1 - x * x) * U * 0.13, x0 = w / 2 + x * U * (0.44 - j * 0.02), y0 = fuss + [-0.9, 0, 0.95][j] * tief + (r() - 0.5) * U * 0.03, l = U * ([0.98, 0.84, 0.64][j] + (r() - 0.5) * 0.24) * (1 - x * x * 0.24), nei = x * 0.5 + (r() - 0.5) * 0.5, x1 = x0 + nei * l * 0.62, y1 = y0 - l * (1 - abs(nei) * 0.16), f = F[j], k = (r() - 0.5) * 0.24;
        const heller = s => k > 0 ? mix(s, '#e8f59a', k) : mix(s, '#04201c', -k); halm(g, x0, y0, x1, y1, U * (0.03 + r() * 0.018), lin(g, 0, y0, 0, y1, [0, f[0]], [0.45, heller(f[1])], [1, heller(f[2])]));
        if (j === 2) { g.strokeStyle = 'rgba(240,255,190,.28)'; g.lineWidth = U * 0.006; g.beginPath(); g.moveTo(x0, y0 - l * 0.15); g.quadraticCurveTo(zw(x0, x1, 0.28), zw(y0, y1, 0.6), x1, y1); g.stroke(); }
        if (j === 1 && i % 9 === v) for (let m = 0; m < 5; m++) oval(g, x1 + cos(m * 1.257) * U * 0.03, y1 + sin(m * 1.257) * U * 0.03, U * 0.023, U * 0.023, m % 2 ? '#ffffff' : '#ffe9f2'); if (j === 1 && i % 9 === v) oval(g, x1, y1, U * 0.017, U * 0.017, '#ffd24a'); }
      return { cv: q, w, h, fuss }; });
  }
  function kulisse() {
    const K = root.ArenaHD.kit, { mist, put, rng, h1, glow } = K, { WALD, karte, rausch, bueschel, blume, fest } = K.BIOM, s = quer() ? HH / 300 : W / 260, w = W / s, h = HH / s, S = s * Q, q = blatt(W * Q, HH * Q), g = q.getContext('2d'), by = B.baum / s, r = rng(47); g.scale(S, S); g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    const WIESE = ['#1c4a34', '#35774a', '#62a458', '#a0cc68', '#e2f0a0'], ERDE = ['#4a3826', '#7a603e', '#a88a5a', '#d2b67c', '#f2e2b0'];
    const pfad = y => w * (0.5 + 0.3 * sin(y / h * 3.4 + 0.5)), breit = 15;
    karte(g, { x: 0, y: 0, w, h }, max(0.5, 1 / S), (x, y, z) => { const a = rausch(x / 32, y / 26), k = rausch(x / 7, y / 6), f = rausch(x / 1.6, y / 1.4), d = abs(x - pfad(y)) / breit + (k - 0.5) * 0.9 + (f - 0.5) * 0.25, p = cl((1 - d) / 0.35); z.h = (a - 0.5) * 7 + (k - 0.5) * 1.1 + (f - 0.5) * 0.8 - p * 1.1; z.m = 0; z.m2 = 1; z.f = p * 0.9; z.v = (a - 0.5) * 0.4 + (k - 0.5) * 0.15 + (f - 0.5) * 0.28 + 0.04; z.z = 0; }, [WIESE, ERDE], { amb: [0.98, 1.03, 1], lang: 26, sch: 0.4 });
    const frei = (x, y) => abs(x - pfad(y)) > breit * 1.25; for (let i = 0; i < 260; i++) { const x = r() * w, y = by + r() * (h - by); if (frei(x, y)) bueschel(g, x, y, 2.4 + r() * 3, r, ['#2c6a40', '#4c9450', '#86c05a', '#cce482']); }
    for (const [u, v, k] of [[0.08, 0.3, '#ffffff'], [0.9, 0.24, '#ff9ac0'], [0.48, 0.33, '#ffe066'], [0.94, 0.52, '#ffffff'], [0.05, 0.56, '#a8c4ff'], [0.52, 0.64, '#ff9ac0'], [0.1, 0.8, '#ffe066'], [0.9, 0.78, '#a8c4ff'], [0.07, 0.95, '#ffffff'], [0.93, 0.95, '#ffe066']]) for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 16; blume(g, u * w + cos(a) * d, v * h + sin(a) * d * 0.7, 1.6 + r() * 0.8, k, r); }
    // Waldrand oben, davor Büsche und Felsen
    for (let j = 0; j < 2; j++) { const n = Math.ceil(w / 34); for (let i = 0; i <= n; i++) { const x = (i + (j ? 0 : 0.5)) / n * w, y = by - (j ? 0 : 26) - h1(i, 4 + j) * 7, k = 0.66 + h1(i, 2 + j) * 0.16, f = [0, 0, 1, 0, 2][(i + j * 2) % 5]; if (abs(x - pfad(max(0, y))) < 24) continue; g.save(); g.translate(x, y); g.scale(k, k); WALD.eicheS(g, i % 2, 0.4); g.restore(); put(g, fest('prb' + i % 2 + f, S * k, z => WALD.eiche(z, i % 2, f, 0, 0)), x, y, k, k); } }
    for (let i = 0; i < w / 15; i++) { const x = i * 15 + h1(i, 9) * 8; if (abs(x - pfad(by)) > 22) put(g, fest('pru' + i % 2, S * 0.6, z => WALD.busch(z, i % 2, 0, false, 0)), x, by + 2 + h1(i, 6) * 4, 0.55, 0.55); }
    mist(g, w / 2, by + 6, w * 0.7, 16, '#d8f4e0', 0.25); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, w * 0.86, 0, h * 0.42, '#ffe2a0', 0.3); g.restore();
    const d = g.createRadialGradient(w / 2, h * 0.5, h * 0.3, w / 2, h * 0.5, h * 0.74); d.addColorStop(0, 'rgba(4,26,24,0)'); d.addColorStop(1, 'rgba(4,26,24,.42)'); g.fillStyle = d; g.fillRect(0, 0, w, h); return q;
  }
  // Das Gerät: rundes Gehäuse, rote Backen, Antenne, dunkler Schirm. Der Schirm selbst wird jedes Bild gemalt
  function geraet() {
    const { lin, oval, mist, rad } = root.ArenaHD.kit, r = R.r, m = r * 1.42, q = blatt(m * 2 * Q, m * 2 * Q), g = q.getContext('2d'); g.scale(Q, Q); g.translate(m, m); mist(g, r * 0.06, r * 0.9, r * 1.24, r * 0.42, '#04140e', 0.8);
    g.strokeStyle = '#1c2024'; g.lineCap = 'round'; for (const s of [-1, 1]) { g.lineWidth = r * 0.1; g.strokeStyle = '#20262a'; g.beginPath(); g.moveTo(s * r * 0.62, -r * 0.8); g.lineTo(s * r * 0.84, -r * 1.2); g.stroke(); g.lineWidth = r * 0.045; g.strokeStyle = '#9aa6a8'; g.beginPath(); g.moveTo(s * r * 0.61, -r * 0.82); g.lineTo(s * r * 0.825, -r * 1.19); g.stroke(); oval(g, s * r * 0.85, -r * 1.22, r * 0.1, r * 0.1, '#7a1414'); oval(g, s * r * 0.84, -r * 1.235, r * 0.075, r * 0.075, '#f0503c'); oval(g, s * r * 0.82, -r * 1.26, r * 0.026, r * 0.02, '#ffe0d0'); }
    g.fillStyle = '#16100f'; g.beginPath(); g.arc(0, r * 0.05, r * 1.06, 0, TAU); g.fill(); g.fillStyle = lin(g, 0, -r, 0, r, [0, '#ff7a5c'], [0.3, '#d8352c'], [0.72, '#a01c20'], [1, '#5c0e14']); g.beginPath(); g.arc(0, 0, r * 1.02, 0, TAU); g.fill();
    g.fillStyle = lin(g, 0, -r, 0, r, [0, '#ffffff'], [0.5, '#c9d3d2'], [1, '#7c8a8c']); g.beginPath(); g.moveTo(-r * 0.5, -r * 0.89); g.quadraticCurveTo(0, -r * 1.16, r * 0.5, -r * 0.89); g.lineTo(r * 0.36, r * 0.955); g.quadraticCurveTo(0, r * 1.09, -r * 0.36, r * 0.955); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = r * 0.025; g.beginPath(); g.arc(0, 0, r * 0.985, PI * 1.1, PI * 1.6); g.stroke();
    g.fillStyle = '#22282c'; g.beginPath(); g.arc(0, 0, r * 0.86, 0, TAU); g.fill(); g.fillStyle = rad(g, -r * 0.1, -r * 0.16, 0, 0, 0, r * 0.84, [0, '#1d6a50'], [0.6, '#0e3f34'], [1, '#062420']); g.beginPath(); g.arc(0, 0, r * 0.72, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(140,255,200,.2)'; g.lineWidth = 1; for (const k of [0.24, 0.48, 0.71]) { g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(-r * 0.72, 0); g.lineTo(r * 0.72, 0); g.moveTo(0, -r * 0.72); g.lineTo(0, r * 0.72); g.stroke(); return { cv: q, m };
  }
  const zackPfad = (g, x, y, r) => { g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * PI / 4 - PI / 2, q = j % 2 ? r * 0.28 : r; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.closePath(); };

  // ---- Teilchen und Worte ----
  const add = p => { if (L.length < (ruhig ? 50 : 190)) L.push({ t: 0, g: 0, d: 2, r: rnd() * TAU, w: (rnd() - 0.5) * 8, e: 0.6, vx: 0, vy: 0, ...p }); };
  const laub = (x, y, n, k = 1) => { for (let i = 0; i < n; i++) add({ k: 'blatt', x: x + (rnd() - 0.5) * U * 0.7, y: y - U * (0.3 + rnd() * 0.5), vx: (rnd() - 0.5) * U * 3.2 * k, vy: -U * (0.6 + rnd() * 1.7) * k, g: U * 4.5, z: U * (0.04 + rnd() * 0.05), e: 0.6 + rnd() * 0.5, c: ['#c6e878', '#5fae50', '#2c7a48'][i % 3] }); };
  const sterne = (x, y, n, C, k = 1) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.4, v = U * (1.4 + rnd() * 2.8) * k; add({ k: 'stern', x, y, vx: cos(a) * v, vy: sin(a) * v, g: U * 0.8, z: U * (0.06 + rnd() * 0.1), e: 0.7 + rnd() * 0.8, c: C[i % C.length] }); } };
  const ring = (x, y, r, col, e = 0.5, b = 4) => RI.push({ x, y, r, c: col, e, b, t: 0 }), wort = (s, x, y, col, gr = 1, e = 1.2) => TXT.push({ s, x, y, c: col, g: gr, e, t: 0 });
  const zitter = p => { try { if (!o.auto()) navigator.vibrate?.(p); } catch { } };
  function teilchen(dt) {
    for (let i = L.length; i--;) { const p = L[i]; p.t += dt; if (p.t > p.e) { L[i] = L[L.length - 1]; L.pop(); continue; } p.vy += p.g * dt; const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; c.globalAlpha = min(1, (1 - p.t / p.e) * 2.4); c.fillStyle = p.c;
      if (p.k === 'stern') { zackPfad(c, p.x, p.y, p.z * (0.7 + 0.3 * sin(p.t * 20))); c.fill(); } else { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.beginPath(); c.moveTo(-p.z, 0); c.quadraticCurveTo(0, -p.z * 0.7, p.z, 0); c.quadraticCurveTo(0, p.z * 0.7, -p.z, 0); c.fill(); c.restore(); } }
    c.globalAlpha = 1;
  }
  function ringe(dt) { RI = RI.filter(r => (r.t += dt) < r.e); for (const r of RI) { const q = r.t / r.e, a = r.r * (1 - (1 - q) ** 2); c.globalAlpha = (1 - q) * 0.85; c.strokeStyle = r.c; c.lineWidth = r.b * (1 - q) + 0.5; c.beginPath(); c.ellipse(r.x, r.y, a, a * 0.42, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
  function worte(dt) { TXT = TXT.filter(w => (w.t += dt) < w.e); for (const w of TXT) { const q = w.t / w.e, s = 27 * w.g * cl(HH / 760, 0.85, 1.15), k = q < 0.14 ? 0.5 + q / 0.14 * 0.62 : 1.12 - min(0.12, (q - 0.14) * 1.4); c.save(); c.globalAlpha = min(1, (1 - q) * 4); c.font = 'italic 700 ' + s + 'px Kanit,"Archivo HUD",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const b = c.measureText(w.s).width / 2 + 10; c.translate(cl(w.x, b, W - b), w.y - q * 20); c.scale(k, k); c.rotate(-0.04); c.lineJoin = 'round'; c.strokeStyle = '#06201a'; c.lineWidth = s * 0.26; c.strokeText(w.s, 0, 0); c.fillStyle = w.c; c.fillText(w.s, 0, 0); c.restore(); } }

  // ---- Büschel, Karte, Gerät ----
  const wackel = a => sin(a * 30) * Math.exp(-a * 8.5); // Ausschlag nach einem Schlag
  function malGras(b) {
    const p = P[b.i], s = sp.phase === 'suche' && !p.ruht ? sp.seit(b.i) : 9, a = s < RUNDE ? wackel(s) : 0, G = o.gras[b.fest], auf = p.auf ? cl((T - p.auf) / 0.3) : 0, wind = ruhig ? 0 : sin(T * 1.3 + b.i * 1.7) * 0.02;
    if (a && s < (alt[b.i] ?? 9)) { ring(p.x, p.y + U * 0.02, U * 0.86, '#dcffc0', 0.42, 3.4); laub(p.x, p.y, 4, 0.75); } alt[b.i] = s;
    G.forEach((g, j) => { const sch = a * [0.34, -0.42, 0.5][j] + wind * (j + 1), st = 1 + abs(a) * 0.1 - auf * 0.14; c.save(); c.translate(p.x + a * U * 0.06, p.y); if (auf) c.globalAlpha = 1 - auf * 0.1; c.transform(1 + auf * 0.1, 0, sch, st, 0, 0); c.drawImage(g.cv, -g.w / 2, -g.fuss, g.w, g.h); c.restore(); if (j === 1 && mon && mon.aus === b.i && mon.t < 0.3 && mon.st !== 'da') malMon(); });
  }
  const kw = () => quer() ? min(HH * 0.36, 150) : min(W * 0.46, HH * 0.25), KH = 88 / 63;
  function malMon() { // springt aus dem Büschel in die Mitte, oder läuft nach einem Fehler davon
    const { glow, mist } = root.ArenaHD.kit, m = mon, w1 = kw(), ziel = { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 - (quer() ? 6 : U * 0.16) }; let x, y, w, dreh, flach = 1;
    if (m.st === 'flieht') { const q = m.t / 1.15; w = U * 0.62; x = m.x + m.dir * q * q * (W * 0.75 + U); y = m.y - U * 0.35 - abs(sin(q * PI * 2.6)) * U * 0.75; dreh = m.dir * 0.16 + sin(q * 18) * 0.1; if (q > 1.3) { mon = null; return; } }
    else { const q = weich(m.t / 0.72); w = zw(U * 0.5, w1, q); x = zw(m.x, ziel.x, q); y = zw(m.y - U * 0.4, ziel.y, q) - sin(q * PI) * U * 0.7 + (q >= 1 && !ruhig ? sin(m.t * 2.2) * 4 : 0); dreh = (1 - q) * m.dir * 0.5 + (q >= 1 ? sin(m.t * 1.6) * 0.018 : 0); flach = cos((1 - q) * TAU); }
    const h = w * KH, k = m.bild, sch = m.st !== 'flieht' && sp.schiller; if (m.st === 'da' || m.t > 0.3) { if (m.st !== 'flieht') { const a = weich((m.t - 0.35) / 0.4); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.rotate(T * 0.12); c.globalAlpha = a * (sch ? 0.6 : 0.24); const st = (sch ? ['#ffe27a', '#ff9ad8', '#8ad8ff'] : ['#eaffc0']).map(f => { const v = c.createRadialGradient(0, 0, h * 0.3, 0, 0, h * 1.2); v.addColorStop(0, f); v.addColorStop(1, f + '00'); return v; }); for (let i = 0; i < 14; i++) { const u = i / 14 * TAU; c.fillStyle = st[i % st.length]; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(u - 0.1) * h * 1.2, sin(u - 0.1) * h * 1.2); c.lineTo(cos(u + 0.1) * h * 1.2, sin(u + 0.1) * h * 1.2); c.fill(); } c.restore(); glow(c, x, y, h * 0.95, sch ? '#ffe9a0' : '#d8ffb0', (sch ? 0.75 : 0.4) * a); } else mist(c, x, m.y, w * 0.6, w * 0.16, '#06201a', 0.5); }
    c.save(); c.translate(x, y); c.rotate(dreh); c.scale(flach, 1); c.shadowColor = 'rgba(0,20,14,.6)'; c.shadowBlur = 16 * Q; c.shadowOffsetY = 6 * Q; const r = w * 0.05; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fillStyle = '#20564a'; c.fill(); c.shadowColor = 'transparent'; c.clip(); c.imageSmoothingQuality = 'high'; if (k.complete && k.naturalWidth) c.drawImage(k, -w / 2, -h / 2, w, h);
    if (sch) { const q = (m.t * 0.55) % 1.5, g = c.createLinearGradient(-w, -h / 2, w, h / 2); for (const [d, f] of [[-0.16, 'rgba(255,255,255,0)'], [-0.06, 'rgba(255,170,230,.45)'], [0, 'rgba(255,255,255,.75)'], [0.06, 'rgba(150,220,255,.45)'], [0.16, 'rgba(255,255,255,0)']]) g.addColorStop(cl(q + d - 0.2), f); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); } c.restore();
    if (sch && m.t > 0.5 && rnd() < 0.3) add({ k: 'stern', x: x + (rnd() - 0.5) * w * 1.25, y: y + (rnd() - 0.5) * h * 1.15, z: U * (0.06 + rnd() * 0.09), e: 0.7, d: 0, c: ['#fff6c0', '#ffffff', '#ffc0ea'][fl(rnd() * 3)] });
  }
  function malRadar() {
    const { glow, lin } = root.ArenaHD.kit, { x, y, r } = R, G = o.geraet; c.drawImage(G.cv, x - G.m, y - G.m, G.m * 2, G.m * 2); const an = sp.phase === 'suche', s = an ? sp.seit(-1) : 9; if (an && sp.t >= 0 && s < (alt.r ?? 9)) { zitter(14); leuchtet = T; } alt.r = s;
    c.save(); c.beginPath(); c.arc(x, y, r * 0.72, 0, TAU); c.clip(); c.globalCompositeOperation = 'lighter';
    if (an) { // jeder Schlag schickt einen Ring nach außen, der Abstand der Ringe zeigt den Takt
      if (sp.t < 0) { const q = 1 + sp.t / VOR, w = q * TAU - PI / 2; for (let i = 0; i < 16; i++) { c.globalAlpha = (1 - i / 16) * 0.5; c.fillStyle = '#58f0a8'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.72, w - (i + 1) * 0.07, w - i * 0.07); c.fill(); } c.globalAlpha = 1; }
      else for (const z of sp.radar) for (const k of [0, 1]) { const q = (((sp.t - z) % RUNDE) + RUNDE) % RUNDE + k * RUNDE, a = sp.t - q; if (a < -0.001 || q > 1.5) continue; c.globalAlpha = (1 - q / 1.5) * 0.9; c.strokeStyle = '#8affc4'; c.lineWidth = r * 0.05 * (1 - q / 2.2); c.beginPath(); c.arc(x, y, r * (0.14 + q * 0.42), 0, TAU); c.stroke(); } c.globalAlpha = 1;
      const a = sp.t < 0 ? 0 : Math.exp(-s * 7); glow(c, x, y, r * (0.5 + a * 0.5), '#a0ffd0', 0.15 + a * 0.85); } c.restore();
    const a = an && sp.t >= 0 ? Math.exp(-s * 7) : 0; c.fillStyle = a > 0.35 ? '#f4fff8' : '#3cc088'; c.beginPath(); c.arc(x, y, r * (0.11 + a * 0.07), 0, TAU); c.fill();
    const z = an ? sp.zeit / sp.T : 0; c.lineWidth = r * 0.085; c.lineCap = 'butt'; c.strokeStyle = '#0c1214'; c.beginPath(); c.arc(x, y, r * 0.79, 0, TAU); c.stroke(); if (z > 0) { c.strokeStyle = z < 0.3 ? '#ff6a48' : '#ffd65a'; c.beginPath(); c.arc(x, y, r * 0.79, -PI / 2, -PI / 2 + TAU * z); c.stroke(); } // außen läuft die Zeit ab
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = r * 0.06; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.58, PI * 1.12, PI * 1.45); c.stroke();
  }
  function bild(dt) {
    c.setTransform(Q, 0, 0, Q, 0, 0); c.globalAlpha = 1; c.drawImage(o.bg, 0, 0, W, HH); ringe(dt); if (mon) { mon.t += dt; if (mon.st === 'kommt' && mon.t > 0.72) mon.st = 'da'; }
    for (const b of [...sp.B].sort((a, z) => P[a.i].y - P[z.i].y)) malGras(b);
    if (mon && (mon.st !== 'flieht') && mon.t > 0.2) { c.fillStyle = 'rgba(3,22,20,' + 0.5 * weich((mon.t - 0.2) / 0.5) + ')'; c.fillRect(0, 0, W, HH); } else if (!mon || mon.st === 'flieht') malRadar();
    if (mon && (mon.t >= 0.3 || mon.st === 'da')) malMon(); teilchen(dt); worte(dt);
  }

  // ---- Ablauf ----
  const pz = p => { const v = p * 100; return (v >= 100 ? '100' : v < 10 ? String(round(v * 10) / 10).replace('.', ',') : String(round(v))) + ' %'; };
  function kopf() {
    const k = sp.kette; el.querySelector('.prK').innerHTML = Array.from({ length: KETTE }, (_, i) => '<i class="' + (i < k ? 'da' : i === k && !sp.ende && !sp.schiller ? 'jetzt' : '') + (i === KETTE - 1 ? ' ziel' : '') + '"></i>').join(''); el.querySelector('.prK').setAttribute('aria-label', 'Kette ' + k + ' von ' + KETTE);
    el.querySelector('.prS').innerHTML = sp.phase === 'suche' ? '<b>Welches Büschel wackelt im Takt des Radars?</b>' : ''; el.classList.toggle('sucht', sp.phase === 'suche');
  }
  function wahl() { // nach einem Treffer: mitnehmen oder weitersuchen
    const b = el.querySelector('.prB'), s = sp.schiller; b.innerHTML = '<h3>' + (s ? 'Es schillert!' : o.name) + '</h3><p>' + (s ? 'Nach ' + sp.kette + (sp.kette === 1 ? ' Treffer' : ' Treffern') + ' am Stück' : 'Nächster Treffer: <b>' + pz(sp.chance()) + '</b> schillernd. Ein Fehler, und es ist weg.') + '</p><div class="clBtns">' + (s ? '<button class="pri" data-pr="nimm">Mitnehmen</button>' : '<button data-pr="nimm">Mitnehmen</button><button class="pri" data-pr="suche">Weitersuchen</button>') + '</div>'; el.classList.add('wahl');
  }
  function melde(k, s) {
    if (k === 'suche') { P = plaetze(s.B.length, rnd); alt = []; mon = null; el.classList.remove('wahl'); KI_T = 1.6 + rnd() * 1.6; kopf(); ring(R.x, R.y, max(W, HH) * 0.7, '#8affc4', 1, 5); }
    else if (k === 'treffer') { const p = P[s.tip]; laub(p.x, p.y, 26, 1.4); ring(p.x, p.y, U * 1.6, '#f4ffc0', 0.6, 7); p.auf = T; p.ruht = true; mon = { bild: o.im, x: p.x, y: p.y, aus: s.tip, t: 0, st: 'kommt', dir: p.x < W / 2 ? -1 : 1 }; zT = 0; zitter(s.schiller ? [40, 40, 40, 40, 120] : [30, 30, 50]); wort('Kette ' + s.kette, W / 2, B.y0 - U * 0.05, '#ffe98a', 1.1, 1.3); kopf(); o.stand(s); }
    else if (k === 'ende') { zT = 0; el.classList.remove('wahl'); kopf(); if (s.da) return; const p = P[s.ziel], f = P[s.tip]; if (f) { laub(f.x, f.y, 14, 1); f.auf = T; f.ruht = true; wort('Nichts!', f.x, f.y - U * 0.95, '#ffffff', 0.9, 1); } else wort('Zu spät!', W / 2, B.y0 + U * 0.3, '#ffffff', 1.2, 1.1); p.flucht = T + 0.75; zitter([70, 50, 70]); }
  }
  function weiter(dt) {
    T += dt; zT += dt; if (modus === 'spiel') {
      sp.schritt(dt); if (o.auto()) { if (sp.phase === 'suche' && sp.t > KI_T) sp.tipp(sp.pilotTipp()); else if (sp.phase === 'treffer' && zT > 1.9) { if (sp.schiller || sp.kette >= PILOT_STOP) sp.nehmen(); else sp.suche(); } }
      if (sp.phase === 'treffer' && zT > 0.75 && !el.classList.contains('wahl') && !o.auto()) { wahl(); if (sp.schiller) { const x = (B.x0 + B.x1) / 2, y = (B.y0 + B.y1) / 2; sterne(x, y, 34, ['#fff3a8', '#ffffff', '#ffb0e4', '#a8e0ff'], 1.5); } }
      if (sp.ende) { const p = P[sp.ziel]; if (!sp.da && p?.flucht && T > p.flucht) { p.flucht = 0; p.auf = T; p.ruht = true; laub(p.x, p.y, 20, 1.3); mon = { bild: o.im, x: p.x, y: p.y, aus: sp.ziel, t: 0, st: 'flieht', dir: p.x < W / 2 ? 1 : -1 }; wort('Da war es!', p.x, p.y - U * 1.1, '#ffb090', 1, 1.1); } if (zT > (sp.da ? 0.15 : ruhig ? 1.6 : 2.5)) { modus = 'fertig'; const s = sp; o.fertig(s); if (!el) return; } }
    } bild(dt);
  }
  function runde(now) { if (!el) return; raf = requestAnimationFrame(runde); const dt = min(0.05, (now - letzt) / 1000 || 0); letzt = now; if (!document.hidden && !halt) weiter(dt); }
  function malen() { masse(); o.bg = kulisse(); o.gras = [0, 1, 2].map(grasBild); o.geraet = geraet(); }
  function auf(e, opt) { // o: bild = Adresse der Karte, name, kette (nach einem Neuladen), extra, auto() = KI spielt, still() = ohne Bild, stand(spiel) nach jedem Treffer, fertig(spiel)
    zu(); el = e; o = { auto: () => false, still: () => false, stand() { }, fertig() { }, name: '', kette: 0, extra: 0, ...opt }; ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; modus = 'ruhe'; T = zT = 0; L = []; RI = []; TXT = []; mon = null; alt = []; halt = false;
    el.className = ''; el.hidden = false; el.innerHTML = '<canvas aria-label="Wiese mit Grasbüscheln und Pokéradar"></canvas><div class="prT"><div class="prK" role="img"></div><p class="prS"></p></div><div class="prB hf"></div><button class="prKI" data-pr="ki">KI spielt · Überspringen</button>'; cv = el.querySelector('canvas'); c = cv.getContext('2d');
    o.im = Object.assign(new Image(), { src: o.bild }); sp = new Spiel({ kette: o.kette, schiller: !!o.schiller, extra: o.extra, melde }); malen(); sp.B = [0, 1, 2, 3].map(i => ({ i, fest: i % 3 })); P = plaetze(4, root.ArenaHD.kit.rng(5));
    cv.onpointerdown = ev => { if (modus !== 'spiel' || o.auto() || sp.phase !== 'suche') return; ev.preventDefault(); const b = cv.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, d = i => hyp(P[i].x - x, (P[i].y - U * 0.42 - y) * 0.9), i = sp.B.reduce((a, q) => d(q.i) < d(a) ? q.i : a, 0); if (d(i) < U * 0.72) sp.tipp(i); };
    el.onclick = ev => { const b = ev.target.closest('[data-pr]'); if (!b || modus !== 'spiel') return; const k = b.dataset.pr; if (k === 'nimm') sp.nehmen(); else if (k === 'suche') sp.suche(); else { sp.melde = () => { }; sp.schnell(); zT = 9; } };
    letzt = performance.now(); raf = requestAnimationFrame(runde);
  }
  function los() {
    if (!el || modus !== 'ruhe') return false; modus = 'spiel'; el.classList.add('spielt'); el.classList.toggle('ki', !!o.auto()); zT = 0; if (o.still()) { sp.melde = () => { }; sp.schnell(); zT = 9; return true; }
    if (sp.kette) { mon = { bild: o.im, x: W / 2, y: B.y1, aus: -1, t: 0.3, st: 'kommt', dir: 1 }; kopf(); } else sp.suche(); return true;
  }
  function zu() { cancelAnimationFrame(raf); if (el) { el.hidden = true; el.className = ''; el.innerHTML = ''; el.onclick = null; } el = cv = c = o = sp = mon = null; L = []; }
  let gr = 0; addEventListener('resize', () => { if (!el) return; clearTimeout(gr); gr = setTimeout(() => { if (!el || el.clientWidth === W && el.clientHeight === HH) return; const a = P; malen(); P = plaetze(sp.B.length, root.ArenaHD.kit.rng(7)).map((p, i) => ({ ...a[i], ...p })); }, 200); });
  Object.defineProperties(api, { an: { get: () => !!el }, modus: { get: () => el ? modus : '' }, spiel: { get: () => sp } });
  Object.assign(api, { auf, los, zu, _: { weiter, halt: v => { halt = v; }, ort: i => ({ x: P[i].x, y: P[i].y - U * 0.42 }) } });
})(typeof self !== 'undefined' ? self : this);
