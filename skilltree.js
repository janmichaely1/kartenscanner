// Skilltree (Cardlocke): Aufbau des Baums. Je Energie ein Zweig mit rund 67 Skills auf 7 Ebenen, in jedem Run neu ausgelost.
(function (root) {
  const SK = typeof module !== 'undefined' && module.exports ? require('./skills.js') : root.Skills;
  const TYPES = ['Fire', 'Lightning', 'Fighting', 'Dragon', 'Grass', 'Metal', 'Water', 'Colorless', 'Fairy', 'Psychic', 'Darkness']; // Reihenfolge im Kreis: benachbarte Farben gut zu unterscheiden
  // Besondere Skills, die erst ab Ebene 4 kommen (gemessen am 27.12.2026); alle anderen ab Ebene 3
  const AB4 = new Set('Fc Fa Fd Fb F8 F7 F2 F3 Wd W9 Wc Wb W7 W3 Wa W5 P9 Pd P3 Pb Pa P6 Pc P1 Ea Ed E6 Ec Eb E8 E4 E9 Yb Yd Ya Yc Y8 Y6 Y5 Y9 Kd Ka K8 Kb Kc K9 K5 K7 Da Dd Db D5 D2 D8 Dc D9 Ma Md M9 Mc M7 Mb M1 M5 Rd Rc Rb R9 R8 R7 Ra R2 Cd Ca C7 Cb C9 C8 C6 C4 Aa A3 A9 A8 Ad A7 A1 Ac We Ce Fe Pf De Cf Mf'.split(' ')); // We, Ce: gemessen am 28.12.2026; Fe, Pf, De, Cf, Mf am 29.12.2026
  const PLATZ = { 3: 3, 4: 4, 5: 6 }, EXTRA = 9, OHNE_SCHILD = new Set(['Darkness', 'Dragon']);
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Ein Zweig: Liste von { p: Vorgänger (−1 = Startkugel), l: Ebene, s: Skill }
  function branch(type, seed) {
    const R = rng(seed + TYPES.indexOf(type) * 7919 + 1), sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const N = [{ p: -1, l: 1, k: [] }], add = p => { const i = N.length; N.push({ p, l: N[p].l + 1, k: [] }); N[p].k.push(i); return i; };
    let L = [0]; for (let l = 2; l <= 5; l++) { const M = []; for (const p of L) M.push(add(p), add(p)); L = M; }
    let left = EXTRA; for (const p of sh(N.map((n, i) => i).filter(i => N[i].l >= 2 && N[i].l <= 4))) { if (!left) break; const t = add(p); left--; if (left && N[t].l < 5 && R() < 0.5) { add(t); left--; } }
    for (const n of N) sh(n.k); // der dritte Nachfolger liegt nicht immer am Rand
    const own = Object.keys(SK.LIST).filter(k => SK.LIST[k].t === type && !SK.LIST[k].g), std = Object.keys(SK.STD).filter(k => k !== 'S5' || !OHNE_SCHILD.has(type));
    for (let v = 0; v < 200; v++) {
      for (const n of N) n.s = null; N[0].s = 'S1'; const K = sh([...own]); let ok = true;
      for (let l = 3; l <= 5; l++) for (const n of sh(N.filter(n => n.l === l)).slice(0, PLATZ[l])) { const i = K.findIndex(k => l >= 4 || !AB4.has(k)); if (i < 0) { ok = false; break; } n.s = K.splice(i, 1)[0]; }
      if (!ok || K.length) continue;
      const D = []; for (const k of std) for (let i = k === 'S1' ? 1 : 0; i < 3; i++) D.push(k); while (D.length < 26) D.push(std[Math.floor(R() * std.length)]); sh(D);
      for (const n of N) if (!n.s) { const i = D.findIndex(k => !N[n.p].k.some(j => N[j].s === k)); if (i < 0) { ok = false; break; } n.s = D.splice(i, 1)[0]; }
      if (ok) return N;
    }
    return N;
  }
  // Mutation: Selten führt von einem Skill der Ebene 3 ein Strang zu einem besonderen Skill der Ebene 4 im Zweig nebenan. Der hat dann zwei Ursprünge:
  // aufgedeckt über jeden der beiden, freizuschalten mit jeder der beiden Energien, wirkt bei Pokémon beider Typen (wirkt). m am Ausgangspunkt: [Typ, Nummer] des Ziels, q am Ziel: [Typ, Nummer] des Ausgangspunkts
  const MUT_P = 0.5;
  function mutate(tree, seed) {
    const R = rng(seed + 424243), reihe = N => { const O = []; (function go(i) { O.push(i); N[i].k.forEach(go); })(0); return O; }, eine = L => L[Math.floor(R() * L.length)];
    TYPES.forEach((a, x) => {
      const b = TYPES[(x + 1) % TYPES.length], hin = R() < 0.5, los = R() < MUT_P; if (!los) return;
      // nur vom Rand zum Rand, damit der Strang nicht quer über die Zweige läuft
      const am = (t, l, letzte, n) => { const L = reihe(tree[t]).filter(i => tree[t][i].l === l); return letzte ? L.slice(-n) : L.slice(0, n); };
      const [v, z] = hin ? [a, b] : [b, a], S = am(v, 3, hin, 4).filter(i => tree[v][i].k.length === 2 && !tree[v][i].m), Z = am(z, 4, !hin, 6).filter(i => SK.LIST[tree[z][i].s] && !tree[z][i].q);
      if (!S.length || !Z.length) return; const i = eine(S), j = eine(Z); tree[v][i].m = [z, j]; tree[z][j].q = [v, i];
    });
    return tree;
  }
  // Neutrale Skills: jeder genau einmal, an einem zufälligen Skill der Ebenen 2 bis 5 (jede Ebene gleich oft). Sackgasse, zählt nicht als eigene Ebene (l ist nur der Ring in der Zeichnung). n: neutral
  function neutral(tree, seed, g = 1) {
    const R = rng(seed + 777767 * g), L = Object.keys(SK.NEUT).filter(k => (SK.NEUT[k].g || 1) === g); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const nah = (t, d) => [-1, 0, 1].some(q => tree[TYPES[(TYPES.indexOf(t) + q + TYPES.length) % TYPES.length]].some(n => n.n && SK.NEUT[n.s].fern && SK.NEUT[n.s].d === d)); // fern: Abstand zu gleichen Skills
    for (const s of L) {
      const l = 2 + Math.floor(R() * 4), auf = l => TYPES.filter(t => !SK.NEUT[s].fern || !nah(t, SK.NEUT[s].d)).flatMap(t => tree[t].map((n, i) => [t, i])).filter(([t, i]) => { const n = tree[t][i]; return !n.n && n.l === l && !n.m && n.s !== 'Qm' && !n.k.some(j => tree[t][j].n); }), da = [l, 5, 4, 3, 2].map(auf).find(L => L.length) /* ganz selten ist auf der Ebene kein Platz mehr, dann eine andere */, [t, i] = da[Math.floor(R() * da.length)], N = tree[t], k = N[i].k;
      N.push({ p: i, l: l + 1, k: [], s, n: 1 }); k.splice(Math.floor(R() * (k.length + 1)), 0, N.length - 1);
    }
    return tree;
  }
  // Später dazugekommene besondere Skills (g in LIST): Jeder ersetzt in seinem Zweig einen Standard-Skill auf einer erlaubten Ebene. So bleibt die Zahl der Skills gleich, und alles andere im Baum bleibt gleich
  function spaeter(tree, seed) {
    Object.keys(SK.LIST).filter(k => SK.LIST[k].g).forEach(s => { const N = tree[SK.LIST[s].t], R = rng(seed + 131071 * (s.charCodeAt(0) * 128 + s.charCodeAt(1))), da = N.filter(n => n.l >= (AB4.has(s) ? 4 : 3) && SK.STD[n.s]), l = da.map(n => n.l), e = [3, 4, 5].filter(q => l.includes(q)), z = e[Math.floor(R() * e.length)], P = da.filter(n => n.l === z); P[Math.floor(R() * P.length)].s = s; });
    return tree;
  }
  // Ebene 6 (v608): 5 Standard-Skills je Zweig, alle verschieden, jeder hinter einem anderen Skill der Ebene 5. Kommt ganz zum Schluss dazu, damit die Nummern in den Bäumen laufender Runs gleich bleiben
  const TIEF = 5;
  function ebene6(tree, seed) {
    TYPES.forEach((t, x) => {
      const N = tree[t], R = rng(seed + 606061 + x * 7919), zieh = L => L.splice(Math.floor(R() * L.length), 1)[0], P = N.map((n, i) => i).filter(i => N[i].l === 5 && !N[i].n), S = Object.keys(SK.STD).filter(k => k !== 'S5' || !OHNE_SCHILD.has(t));
      for (let v = 0; v < TIEF; v++) { const p = zieh(P), k = N[p].k; N.push({ p, l: 6, k: [], s: zieh(S) }); k.splice(Math.floor(R() * (k.length + 1)), 0, N.length - 1); }
    });
    return tree;
  }
  // Mutationsknospe: in 5 zufälligen Zweigen liegt sie auf Ebene 3, dahinter genau 2 gewöhnliche Skills (kein neutraler, kein Ziel einer Mutation). Lag dort ein besonderer Skill, rückt er an die Stelle eines Standard-Skills der Ebenen 4 und 5. So fällt immer nur ein Standard-Skill weg. Nur in Runs ab v = 1, damit sich laufende Runs nicht verändern
  const KNOSPEN = 5;
  function knospen(tree, seed) {
    const R = rng(seed + 515151), Z = [...TYPES]; let left = KNOSPEN;
    while (left && Z.length) {
      const N = tree[Z.splice(Math.floor(R() * Z.length), 1)[0]], da = N.filter(n => n.l === 3 && !n.n && !n.m && !n.q && n.k.length === 2 && n.k.every(j => !N[j].n && !N[j].q)); if (!da.length) continue;
      const q = da[Math.floor(R() * da.length)]; if (!SK.STD[q.s]) { const L = N.filter(n => (n.l === 4 || n.l === 5) && !n.n && SK.STD[n.s]); if (!L.length) continue; L[Math.floor(R() * L.length)].s = q.s; }
      q.s = 'Qm'; left--;
    }
    return tree;
  }
  // 3 Standard-Skills mehr je Zweig (Jan, 01.01.2027): auf Ebene 3, 4 und 5, alle verschieden. Nur hinter Skills mit höchstens 2 Nachfolgern, damit vor Ebene 6 selten 4 auf einmal aufgehen; ist auf einer Ebene keiner frei, eine Ebene weiter außen.
  // Kommt nach allem anderen, damit die Nummern in den Bäumen laufender Runs gleich bleiben. z: nachträglich angehängt
  function dazu(N, p, S, R) { const k = N[p].k, da = S.filter(s => !k.some(j => N[j].s === s)), s = da[Math.floor(R() * da.length)]; N.push({ p, l: N[p].l + 1, k: [], s, z: 1 }); k.splice(Math.floor(R() * (k.length + 1)), 0, N.length - 1); return s; }
  const stdVon = t => Object.keys(SK.STD).filter(k => k !== 'S5' || !OHNE_SCHILD.has(t));
  function mehrStd(tree, seed) {
    TYPES.forEach((t, x) => {
      const N = tree[t], R = rng(seed + 909091 + x * 7919); let S = stdVon(t);
      for (const l of [2, 3, 4]) { const P = [l, 4, 3, 5].map(l => N.map((n, i) => i).filter(i => { const n = N[i]; return n.l === l && !n.n && !n.m && !n.z && n.s !== 'Qm' && n.k.length < (l > 4 ? 2 : 3); })).find(L => L.length), s = dazu(N, P[Math.floor(R() * P.length)], S, R); S = S.filter(k => k !== s); }
    });
    return tree;
  }
  // Ebenen 6 und 7 (Jan, 01.01.2027): Jeder zweite Skill der Ebene 5 hat 1 bis 3 Standard-Skills hinter sich (neutrale zählen nicht mit), die 5 von v608 eingerechnet. Hinter manchen davon liegt noch ein einzelner auf Ebene 7, dann ist Schluss
  const ZAHL6 = [1, 1, 2, 2, 3], P7 = 0.2; // Anteile von Claude: 40 % einer, 40 % zwei, 20 % drei
  function aussen(tree, seed) {
    TYPES.forEach((t, x) => {
      const N = tree[t], R = rng(seed + 313137 + x * 7919), S = stdVon(t), L = N.filter(n => n.l === 5 && !n.n), da = n => n.k.filter(j => !N[j].n).length, hat = L.filter(da), frei = L.filter(n => !da(n));
      while (hat.length < Math.round(L.length / 2)) hat.push(frei.splice(Math.floor(R() * frei.length), 1)[0]);
      for (const n of hat) { const z = ZAHL6[Math.floor(R() * ZAHL6.length)]; while (da(n) < z) dazu(N, N.indexOf(n), S, R); }
      for (const n of N.filter(n => n.l === 6 && !n.n)) if (R() < P7) dazu(N, N.indexOf(n), S, R);
    });
    return tree;
  }
  // g: 3 kommt fast zum Schluss dazu, danach g: 4, g: 5 und g: 6 als Allerletztes, damit die Bäume laufender Runs sonst gleich bleiben
  // Skills, die erst im Run an einen Zweig wachsen (Groudon gegen Kyogre): u = { Typ: [Nummer des Skills, an dem er hängt, eigene Nummer] }. Sie stehen immer ganz hinten.
  // Kommen mit einem Update Skills in den Baum dazu, rückt die eigene Nummer nach: richte() stellt sie in have um
  const WUCHS = Object.fromEntries(Object.entries(SK.URZEIT).map(([k, o]) => [o.t, k])), traegt = (tree, t, i) => { const n = tree[t][i]; return !!n && !n.n && !n.u && n.s !== 'Qm' && n.l < 6; }; // darf an diesem Skill etwas wachsen?
  function gewachsen(tree, u) {
    for (const t in u || {}) if (WUCHS[t]) { const N = tree[t], p = traegt(tree, t, u[t][0]) ? u[t][0] : 0; N[p].k.push(N.length); N.push({ p, l: N[p].l + 1, k: [], s: WUCHS[t], u: 1 }); }
    return tree;
  }
  function richte(tree, u, have) { for (const t in u || {}) { const i = WUCHS[t] ? tree[t].length - 1 : -1; if (i >= 0 && u[t][1] !== i) { if (have[t]) have[t] = have[t].map(j => j === u[t][1] ? i : j); u[t] = [u[t][0], i]; } } }
  const build = (seed, v = 0, u) => { const T = ebene6(neutral(neutral(spaeter(mutate(Object.fromEntries(TYPES.map(t => [t, branch(t, seed)])), seed), seed), seed), seed, 2), seed); return gewachsen(neutral(neutral(neutral(aussen(mehrStd(neutral(v ? knospen(T, seed) : T, seed, 3), seed), seed), seed, 4), seed, 5), seed, 6), u); };
  // have = { Typ: [Nummern der freigeschalteten Skills] }
  const hat = (have, t, i) => (have[t] || []).includes(i);
  const open = (tree, have, t) => tree[t].map((n, i) => i).filter(i => { const n = tree[t][i]; return !hat(have, t, i) && (n.p < 0 || n.u || hat(have, t, n.p) || !!n.q && hat(have, ...n.q)); }); // aufgedeckt, noch grau
  const pays = (tree, t, i) => tree[t][i].q ? [t, tree[t][i].q[0]] : [t]; // mit welchen Energien man den Skill freischalten kann
  // Was man mit einer Energie des Typs t gerade freischalten kann: [Zweig, Nummer]. Dazu gehören auch Mutationen in den Nachbarzweigen
  const options = (tree, have, t) => TYPES.flatMap(z => open(tree, have, z).filter(i => pays(tree, z, i).includes(t)).map(i => [z, i]));
  // Welche freigeschalteten Skills bei einem Pokémon mit den Typen T wirken: [Zweig, Nummer]. Alle aus den eigenen Zweigen, dazu Mutationen, die aus einem dieser Typen stammen
  const wirkt = (tree, have, T) => [...T, ...TYPES.filter(t => !T.includes(t))].flatMap(t => (have[t] || []).filter(i => { const n = tree[t][i]; return n && (T.includes(t) || !!n.q && T.includes(n.q[0])); }).map(i => [t, i]));
  const info = k => SK.STD[k] || SK.LIST[k] || SK.NEUT[k] || SK.KNOSPE[k] || SK.URZEIT[k];
  const api = { TYPES, AB4, WUCHS, traegt, richte, NEUT: SK.NEUT, branch, build, hat, open, pays, options, wirkt, info, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Skilltree = api;
})(typeof self !== 'undefined' ? self : this);
