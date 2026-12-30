// Aufträge: 1 von 3 Aufgaben, ohne Frist. Einen neuen gibt es erst, wenn der alte geschafft ist, höchstens einen je 10 gewonnene Stufen (Wunsch des Nutzers). Regeln ohne DOM, in Node testbar. Prüfen: node tools/auftrag-pruefen.js
// run.auf = { z: letztes Angebot (Siege / 10), wahl: [3 Aufträge] | fehlt, a: laufender Auftrag, lohn: geschaffter Auftrag, dessen Belohnung noch aussteht }
// Auftrag = { k: Art, n: Ziel, p: Stand, t: Typ (nur 'typ'), en: Energietyp als Lohn, lv: Level als Lohn }
(function (root) {
  'use strict';
  const ALLE = 10, SCHNELL = 20;
  // Texte: „Besiege X Gegner …“, wenn Besiegte zählen, „Gewinne X Kämpfe …“, wenn Siege zählen
  const mal = n => n === 1 ? '1 Kampf' : n + ' Kämpfe';
  // ziel(c): c.f = Gegner je Kampf im Vergleich zu 5, c.n = Pokémon dieses Typs im Team, c.st = Stufe. kampf(q, a): Fortschritt durch einen Kampf. Ziele gemessen, damit rund 6 von 10 gelingen
  const ART = {
    typ: { n: a => ({ Fire: 'Feuerprobe', Water: 'Flutwelle', Grass: 'Wildwuchs', Lightning: 'Hochspannung', Psychic: 'Gedankenspiel', Fighting: 'Faustrecht', Darkness: 'Nachtschicht', Metal: 'Eisenhart', Dragon: 'Drachenwut', Colorless: 'Ganz normal', Fairy: 'Feenstaub' })[a.t] || 'Typprobe', d: (a, w) => 'Besiege ' + a.n + ' Gegner mit ' + w(a.t) + '-Pokémon.', ziel: c => Math.round((7 + 3 * (c.n - 1)) * c.f), lohn: { en: 1 }, kampf: (q, a) => q.mine.reduce((s, m) => s + (m.typen.includes(a.t) ? m.k : 0), 0) },
    klein: { n: () => 'Der Kleinste zuerst', d: a => 'Besiege ' + a.n + ' Gegner mit deinem Pokémon vom niedrigsten Level.', ziel: c => Math.round(6 * c.f), ok: c => c.team > 1, lohn: { en: 1 }, kampf: q => { const lv = Math.min(...q.mine.map(m => m.level)); return Math.max(0, ...q.mine.filter(m => m.level === lv).map(m => m.k)); } },
    trainer: { n: () => 'Trainerduell', d: a => 'Gewinne ' + mal(a.n) + ' gegen Arenaleiter, Rivalen oder Team Rocket.', ziel: () => 1, ok: c => c.st >= 10, lohn: { en: 1, lv: 1 }, kampf: q => +(q.won && q.duell) },
    heil: { n: () => 'Ohne Kratzer', d: a => 'Gewinne ' + mal(a.n) + ', ohne dass ein eigenes Pokémon besiegt wird.', ziel: () => 5, lohn: { lv: 2 }, kampf: q => +(q.won && !q.mine.some(m => m.ko)) },
    // gemessen: gegen 5 Gegner braucht es 15 Level Vorsprung für die Hälfte der Kämpfe, gegen 7 ist es kaum zu schaffen, darum kommt er dann nicht mehr
    schnell: { n: () => 'Schnelle Nummer', d: a => 'Gewinne ' + mal(a.n) + ' in jeweils unter ' + SCHNELL + ' Sekunden.', ziel: () => 4, ok: c => c.f <= 1, lohn: { lv: 2 }, kampf: q => +(q.won && q.t < SCHNELL) },
    solo: { n: () => 'Alleingang', d: a => 'Besiege in ' + a.n + ' Kämpfen jeweils 3 Gegner mit einem einzigen Pokémon.', ziel: c => c.f > 1 ? 5 : 4, ok: c => c.f >= 1, lohn: { lv: 2 }, kampf: q => +q.mine.some(m => m.k >= 3) },
    bunt: { n: () => 'Teamarbeit', d: a => 'Gewinne ' + mal(a.n) + ', in denen 3 deiner Pokémon Gegner besiegen.', ziel: () => 8, ok: c => c.team >= 4 && c.f >= 1, lohn: { lv: 2 }, kampf: q => +(q.won && q.mine.filter(m => m.k > 0).length >= 3) }
  };
  const mix = (L, rnd) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const dran = run => !!run && run.phase !== 'over' && !run.start && !!(run.team || []).length && !(run.auf && (run.auf.a || run.auf.wahl || run.auf.lohn)) && Math.floor((run.wins || 0) / ALLE) > ((run.auf || {}).z || 0);
  // Kein Pokémon des verlangten Typs mehr (Team, Pokéball, Pension): Der Auftrag ist nicht mehr zu schaffen, es gibt gleich einen neuen. typen(m) = Typen eines Pokémon, L = alle eigenen
  const unmoeglich = (run, L, typen) => { const a = run.auf && run.auf.a; return !!a && a.k === 'typ' && !L.some(m => typen(m).includes(a.t)); };
  // Abgeben: Der nächste Auftrag kommt frühestens nach 10 weiteren Siegen
  function weg(run) { const A = run.auf, a = A && A.a; if (!a) return null; delete A.a; A.z = Math.ceil((run.wins || 0) / ALLE); return a; }
  // Neues Angebot: immer mindestens eine Energie und einmal Level. o = { typen: [[Typen je Teammitglied]], energie(): passender Typ oder null, offen(Typ): Zweig braucht noch Energien, gegner: Gegner je Kampf }
  // Rückgabe: der alte Auftrag, wenn er nicht geschafft wurde
  function angebot(run, o, rnd) {
    const A = run.auf = run.auf || {}, alt = A.a || null, st = run.stage, f = o.gegner / 5, c = { f, st, team: run.team.length }; A.z = Math.floor(run.wins / ALLE); delete A.a;
    const mach = (k, x = {}) => { const d = ART[k], a = { k, p: 0, ...x, n: Math.max(1, d.ziel({ ...c, n: x.t ? o.typen.filter(L => L.includes(x.t)).length : 0 })) }; if (d.lohn.en) { a.en = x.t || o.energie(); if (!a.en) a.lv = 2; } if (d.lohn.lv) a.lv = (a.lv || 0) + d.lohn.lv; return a; };
    const T = mix([...new Set(o.typen.flat())].filter(o.offen), rnd), kann = k => k === 'typ' ? T.length : !ART[k].ok || ART[k].ok(c);
    const en = mix(Object.keys(ART).filter(k => ART[k].lohn.en && kann(k)), rnd), lv = mix(Object.keys(ART).filter(k => !ART[k].lohn.en && kann(k)), rnd), L = [];
    const nimm = k => { if (k && !L.some(a => a.k === k)) L.push(mach(k, k === 'typ' ? { t: T[0] } : {})); };
    nimm(T.length && rnd() < 0.7 ? 'typ' : en[0]); nimm(lv[0]); for (const k of mix([...en, ...lv], rnd)) if (L.length < 3) nimm(k);
    A.wahl = mix(L, rnd); return alt;
  }
  function nimm(run, i) { const A = run.auf; if (!A || !A.wahl || !A.wahl[i]) return null; A.a = A.wahl[i]; A.a.ab = run.wins || 0; delete A.wahl; return A.a; }
  // Nach jedem Kampf. q = { won, t: Sekunden, duell, mine: [{ id, k: Besiegte, ko, level, typen }] }. Rückgabe: { a, plus, fertig } oder null
  function kampf(run, q) {
    const A = run.auf, a = A && A.a; if (!a || !q.mine.length) return null;
    const plus = ART[a.k].kampf(q, a), vor = a.p; a.p = Math.min(a.n, a.p + plus); const fertig = a.p >= a.n;
    if (fertig) { delete A.a; A.lohn = { ...a, bon: a.lv || 0 }; } return { a, plus: a.p - vor, fertig };
  }
  const name = a => ART[a.k].n(a), text = (a, w = x => x) => ART[a.k].d(a, w);

  // ---------- Pergament malen ----------
  // Unregelmäßig gerissener, dunkel verbrannter Rand, Flecken, Fasern und Falten. Jede Fläche in ihrer echten Größe, dadurch scharf und nie verzerrt
  const hz = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const korn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return (hz(i, j, s) * (1 - f) + hz(i + 1, j, s) * f) * (1 - g) + (hz(i, j + 1, s) * (1 - f) + hz(i + 1, j + 1, s) * f) * g; };
  function pergament(cv, w, h, s) { // w, h in CSS-Pixeln, s = Zufallszahl: gleiche Zahl, gleiches Blatt
    const q = Math.min(2, Math.sqrt(420000 / (w * h))), W = cv.width = Math.max(8, Math.round(w * q)), H = cv.height = Math.max(8, Math.round(h * q)), g = cv.getContext('2d'), B = g.createImageData(W, H), D = B.data;
    const falz = [0.3 + hz(1, 1, s) * 0.1, 0.64 + hz(2, 1, s) * 0.08].map(k => k * w), quer = h > 90 ? (0.44 + hz(3, 1, s) * 0.12) * h : -99, fl = Array.from({ length: 3 }, (_, i) => [hz(i, 5, s) * w, hz(i, 6, s) * h, 9 + hz(i, 7, s) * Math.min(w, h) * 0.3]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / q, v = y / q, o = (y * W + x) * 4, rand = Math.min(u, v, w - u, h - v); let e = 99;
      if (rand < 68) e = rand - 1.2 - korn(u / 21, v / 21, s + 1) * 5.5 - korn(u / 6, v / 6, s + 2) * 2.8 - korn(u / 1.7, v / 1.7, s + 3) * 1.3; // Abstand zum gerissenen Rand
      if (e <= -0.5) continue;
      const wo = korn(u / 46, v / 46, s + 4) * 0.6 + korn(u / 17, v / 17, s + 5) * 0.4, fa = korn(u / 9, v / 1.1, s + 6) * 0.5 + korn(u / 1.3, v / 11, s + 7) * 0.5, ko = hz(x, y, s + 8);
      let l = 0.86 + wo * 0.2 + (fa - 0.5) * 0.085 + (ko - 0.5) * 0.045, br = Math.max(0, 0.62 - wo) * 0.55;
      for (const [a, b, r] of fl) { const d = Math.hypot(u - a, v - b) + (korn(u / 7, v / 7, s + 9) - 0.5) * 7; if (d < r) br += 0.05; if (Math.abs(d - r) < 1.5) br += 0.12 * (1 - Math.abs(d - r) / 1.5); } // Ränder alter Tropfen
      for (const k of falz) { const d = u - k + (korn(v / 13, 3, s) - 0.5) * 1.6; if (d > -4 && d < 4) l += d < 0 ? 0.045 * (1 + d / 4) : -0.085 * (1 - d / 4); }
      { const d = v - quer + (korn(u / 15, 4, s) - 0.5) * 1.6; if (d > -4 && d < 4) l += d < 0 ? 0.04 * (1 + d / 4) : -0.075 * (1 - d / 4); }
      const kohle = Math.exp(-Math.max(0, e) / 2.1), glut = Math.exp(-Math.max(0, e) / (7 + korn(u / 30, v / 30, s + 10) * 9)); // schwarzer Saum, dahinter braun
      let r = 233 * l, gr = 208 * l, b = 158 * l; br = Math.min(0.75, br + glut * 0.62);
      r += (150 * l - r) * br; gr += (100 * l - gr) * br; b += (52 * l - b) * br; const k = 1 - kohle * 0.8;
      D[o] = r * k; D[o + 1] = gr * k; D[o + 2] = b * k; D[o + 3] = 255 * Math.min(1, e + 0.5);
    }
    g.putImageData(B, 0, 0);
  }
  const api = { pergament, unmoeglich, weg, ALLE, SCHNELL, ART, dran, angebot, nimm, kampf, name, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Auftrag = api;
})(typeof self !== 'undefined' ? self : this);
