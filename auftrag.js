// Aufträge: 1 von 3 Aufgaben. Nach jeder geschafften Stufe kommen zu 5 % neue Aufträge, der alte ist dann weg. In den ersten 5 Stufen nach einem neuen Auftrag kommt sicher keiner (Wunsch des Nutzers). Regeln ohne DOM, in Node testbar. Prüfen: node tools/auftrag-pruefen.js
// run.auf = { neu: neue Aufträge stehen an, b: Bonusauftrag vom Glücksautomaten (läuft neben a und verfällt nicht), t: Auftrag für die Beerentasche (Aprikoko-Hersteller, läuft daneben, wird nie überschrieben), mehr: [weitere geschaffte, ihr Lohn kommt danach], ruhe: so viele geschaffte Stufen kommt noch keiner, w: geschaffte Stufen seit der Ruhe ohne neue Aufträge, wahl: [3 Aufträge] | fehlt, a: laufender Auftrag, lohn: geschaffter Auftrag, dessen Belohnung noch aussteht }
// run.aufZ = { voll, heim, brand, gift, … }: wie oft das je Kampf zuletzt gelang (gleitendes Mittel). Danach richten sich Angebot und Ziel, damit das Team es schaffen kann
// Auftrag = { k: Art, n: Ziel, p: Stand, t: Typ (nur 'typ'), e: Effekt (nur 'fx'), en: Energietyp als Lohn, lv: Level als Lohn, sk: Zahl zufälliger Skills als Lohn, plan: 1 = Trainingsplan als Lohn, lt: 1 = leichte Variante, fo: 1 = Fossil-Teil als Lohn, pk: 'pack' | 'gold' = Booster oder Premium-Booster als Lohn }
(function (root) {
  'use strict';
  const CHANCE = 0.01 /* erste Stufe nach der Ruhe (Jan, 31.12.2026, vorher 5 %) */, MEHR = 0.01 /* je Stufe ohne neue Aufträge kommt so viel Chance dazu (Jan, 30.12.2026) */, RUHE = 5, SCHNELL = 20, LEICHT = { lv: 2 }, MITTEL = { en: 1 }, HART = { en: 1, lv: 1 } /* Lohn der Varianten */, SKILLS = 0.1, FOTEIL = 0.2 /* So oft bringt einer der 3 Aufträge ein Fossil-Teil statt seines normalen Lohns (Jan, 01.01.2027: „Aufträge können einem auch ein Fossilteil geben“) */, PACK = 0.185, GOLD = 0.027 /* Jan, 01.01.2027: selten ein Booster, sehr selten ein Premium-Booster. Werte von Claude: So kommt in rund 10 % der Angebote ein Booster vor, in rund 2 % ein Premium-Booster */, PLAN = 0.05 /* ganz selten: So oft bringt einer der 3 Aufträge den Trainingsplan statt seines normalen Lohns (Jan, 31.12.2026) */; // SKILLS: So oft bringt einer der 3 Aufträge 2 zufällige Skills statt seines normalen Lohns
  // Texte: „Besiege X Gegner …“, wenn Besiegte zählen, „Gewinne X Kämpfe …“, wenn Siege zählen
  const mal = n => n === 1 ? '1 Kampf' : n + ' Kämpfe';
  const FX = { brand: ['Feuerteufel', 'Verbrenne'], gift: ['Giftmischer', 'Vergifte'], para: ['Unter Strom', 'Lähme'], slow: ['Zeitlupe', 'Verlangsame'], frost: ['Eiszeit', 'Friere'], conf: ['Durcheinander', 'Verwirre'], stun: ['Sternchen sehen', 'Betäube'], schlaf: ['Gute Nacht', 'Versetze'], fest: ['Festgewachsen', 'Halte'], float: ['Schwerelos', 'Lass'], angst: ['Buh!', 'Jage'] };
  const FX_E = { frost: ' einen Gegner ein', schlaf: ' einen Gegner in Schlaf', fest: ' einen Gegner fest', float: ' einen Gegner schweben', angst: ' einem Gegner Angst ein' };
  const rund5 = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(x / 5) * 5)), KAEMPFE = 8; // Ziel: so viele Kämpfe beim jetzigen Schnitt
  const gutFx = z => Object.keys(FX).filter(k => (z[k] || 0) * 12 >= 10);
  // Lohn (Jan, 30.12.2026): höchstens 1 Energie, nie 2. Schwere Aufträge geben dazu Level (Sonderbonbons), leichte nur 1 oder 2 Level
  // ziel(c): c.z = run.aufZ, c.f = Gegner je Kampf im Vergleich zu 5, c.n = Pokémon dieses Typs im Team, c.st = Stufe. kampf(q, a): Fortschritt durch einen Kampf. Ziele gemessen, damit rund 6 von 10 gelingen
  // var(c): Varianten von leicht nach schwer (Jan, 01.01.2027: „die Werte minimal variieren lassen“), jede mit Ziel n und eigenem Lohn; eine davon wird ausgelost. Leichte tragen lt: 1
  const ketten = (T, m, s) => { let n = 0; for (let i = 0; i + m - 1 < T.length;) if (T[i + m - 1] - T[i] <= s) { n++; i += m; } else i++; return n; }; // jeder Besiegte zählt nur einmal
  const ART = {
    typ: { n: a => ({ Fire: 'Feuerprobe', Water: 'Flutwelle', Grass: 'Wildwuchs', Lightning: 'Hochspannung', Psychic: 'Gedankenspiel', Fighting: 'Faustrecht', Darkness: 'Nachtschicht', Metal: 'Eisenhart', Dragon: 'Drachenwut', Colorless: 'Ganz normal', Fairy: 'Feenstaub' })[a.t] || 'Typprobe', d: (a, w) => 'Besiege ' + a.n + ' Gegner mit deinen eigenen ' + w(a.t) + '-Pokémon.', ziel: c => Math.round((7 + 3 * (c.n - 1)) * c.f), lohn: { en: 1 }, kampf: (q, a) => q.mine.reduce((s, m) => s + (m.typen.includes(a.t) ? m.k : 0), 0) },
    klein: { n: () => 'Der Kleinste zuerst', d: a => 'Besiege ' + a.n + ' Gegner mit deinem Pokémon mit dem niedrigsten Level.', ziel: c => Math.round(6 * c.f), ok: c => c.team > 1, lohn: { lv: 2 }, kampf: q => { const lv = Math.min(...q.mine.map(m => m.level)); return Math.max(0, ...q.mine.filter(m => m.level === lv).map(m => m.k)); } },
    trainer: { n: () => 'Trainerduell', d: a => 'Gewinne ' + mal(a.n) + ' gegen Arenaleiter, Rivalen oder Team Rocket.', ziel: () => 1, ok: c => c.st >= 10, lohn: { en: 1, lv: 1 }, kampf: q => +(q.won && q.duell) },
    heil: { n: () => 'Ohne Kratzer', d: a => 'Gewinne ' + mal(a.n) + ', ohne dass ein eigenes Pokémon besiegt wird.', ziel: () => 5, lohn: { en: 1, lv: 1 }, kampf: q => +(q.won && !q.mine.some(m => m.ko)) },
    // gemessen: gegen 5 Gegner braucht es 15 Level Vorsprung für die Hälfte der Kämpfe, gegen 7 ist es kaum zu schaffen, darum kommt er dann nicht mehr
    schnell: { n: () => 'Schnelle Nummer', d: a => 'Gewinne ' + mal(a.n) + ' in jeweils unter ' + SCHNELL + ' Sekunden.', ziel: () => 4, ok: c => c.f <= 1, lohn: { en: 1, lv: 2 }, kampf: q => +(q.won && q.t < SCHNELL) },
    solo: { n: () => 'Alleingang', d: a => 'Besiege in ' + a.n + ' Kämpfen jeweils 3 Gegner mit einem einzigen Pokémon.', ziel: c => c.f > 1 ? 5 : 4, ok: c => c.f >= 1, lohn: { en: 1 }, kampf: q => +q.mine.some(m => m.k >= 3) },
    bunt: { n: () => 'Teamarbeit', d: a => 'Gewinne ' + mal(a.n) + ', in denen 3 deiner Pokémon Gegner besiegen.', ziel: () => 8, ok: c => c.team >= 4 && c.f >= 1, lohn: { lv: 2 }, kampf: q => +(q.won && q.mine.filter(m => m.k > 0).length >= 3) },
    evo: { n: () => 'Neue Gestalt', d: () => 'Entwickle ein Pokémon.', ziel: () => 1, ok: c => c.evo, lohn: { en: 1 } },
    stark: { n: () => 'Aufstieg', d: a => 'Steigere ein Pokémon um ' + a.n + ' Level.', ziel: () => 10, lohn: { en: 1 } },
    voll: { n: () => 'Volltreffer', d: a => 'Lande ' + a.n + ' Volltreffer.', ziel: c => rund5(c.z.voll * KAEMPFE, 10, 60), ok: c => (c.z.voll || 0) * 12 >= 10, lohn: { lv: 2 }, kampf: q => q.mine.reduce((s, m) => s + (m.voll || 0), 0) },
    fx: { n: a => FX[a.e][0], d: a => FX[a.e][1] + ' ' + a.n + '-mal' + (FX_E[a.e] || ' einen Gegner') + '.', ziel: c => rund5(c.z[c.e] * KAEMPFE, 10, 60), ok: c => gutFx(c.z).length > 0, lohn: { en: 1 }, kampf: (q, a) => (q.fx || {})[a.e] || 0 },
    heim: { n: () => 'Heimspiel', d: a => 'Besiege ' + a.n + ' Gegner mit einem Pokémon, gegen dessen Typ sie schwach sind.', ziel: c => Math.max(5, Math.min(15, Math.round(c.z.heim * KAEMPFE))), ok: c => (c.z.heim || 0) * 12 >= 5, lohn: { en: 1 }, kampf: q => q.mine.reduce((s, m) => s + (m.heim || 0), 0) },
    beeren: { n: () => 'Beerenhunger', d: a => 'Sammle ' + a.n + ' Beeren, egal woher.', ziel: () => 6, ok: c => c.beeren, lohn: { en: 1, lv: 1 }, live: q => q.beeren || 0 }, // Kämpfe, Events, Pokémon-Center: run.beerN
    tasche: { n: () => 'Beerentasche', d: a => 'Finde diese ' + a.n + ' Beeren.', ziel: () => 5, ok: () => false, live: q => Object.values(q.auf || {}).reduce((s, n) => s + n, 0) }, // nur vom Aprikoko-Hersteller (run.auf.t, apri… in cardlocke.js), nie im Angebot
    beeren2: { n: () => 'Voller Korb', d: a => 'Sammle ' + a.n + ' Beeren in Kämpfen ein.', ziel: () => 4, ok: c => c.beeren, lohn: { en: 1 }, kampf: q => q.beeren || 0 },
    schatz: { n: () => 'Schatzsucher', d: a => 'Öffne ' + a.n + ' Schätze in der Arena, zum Beispiel Truhen.', ziel: () => 2, ok: c => c.schaetze, lohn: { en: 1, lv: 1 }, kampf: q => q.schaetze || 0 },
    neu: { n: () => 'Frischling', d: a => 'Besiege ' + a.n + ' Gegner mit dem neuesten Pokémon in deinem Team.', ziel: () => 5, ok: c => c.team >= 3, lohn: { lv: 2 }, kampf: q => q.mine.reduce((s, m) => s + (m.id === q.neu ? m.k : 0), 0) },
    truppe: { n: () => 'Bunte Truppe', d: a => 'Gewinne ' + mal(a.n) + ' mit 5 verschiedenen Typen im Team.', ziel: () => 5, ok: c => c.alle >= 5, lohn: { lv: 1 }, kampf: q => +(q.won && new Set(q.mine.flatMap(m => m.typen)).size >= 5) },
    doppel: { n: () => 'Doppelschlag', d: a => 'Besiege ' + (a.n > 1 ? a.n + '-mal ' : '') + '2 Gegner mit ein und demselben Angriff.', var: c => { const z = c.z.doppel || 0, n = Math.max(1, Math.min(4, Math.round(z * 6))); return z < 0.09 ? [] : [{ n, lohn: LEICHT }, { n: n + 1, lohn: MITTEL }, { n: n + 2, lohn: HART }]; }, kampf: q => q.mine.reduce((s, m) => s + (m.doppel || 0), 0) }, // gemessen nur 0,1 bis 0,3 je Kampf, darum nach dem eigenen Schnitt
    diaet: { n: () => 'Diät', d: a => 'Gewinne ' + mal(a.n) + ', ohne dass deine Pokémon eine Beere fressen.', var: () => [{ n: 4, lohn: { lv: 1 } }, { n: 6, lohn: LEICHT }, { n: 8, lohn: MITTEL }], ok: c => c.beeren || c.futter, kampf: q => +(q.won && !q.mine.some(m => m.ate)) }, // nur, wenn es gerade Beeren gibt, sonst wäre er geschenkt
    messer: { n: () => 'Auf Messers Schneide', d: a => 'Gewinne ' + mal(a.n) + ', nach denen ein eigenes Pokémon weniger als ' + a.q + ' % KP übrig hat.', var: () => [{ q: 20, n: 4, lohn: HART } /* schwer (Jan, 01.01.2027: „nicht so easy“) */, { q: 10, n: 2, lohn: MITTEL }, { q: 10, n: 3, lohn: HART }], kampf: (q, a) => +(q.won && q.mine.some(m => !m.ko && m.kp * 100 < a.q)) }, // Idee war „dein letztes Pokémon unter 20 %“: gelingt gemessen nur in 1 bis 6 % der Kämpfe
    kette: { n: () => 'Kettenreaktion', d: a => 'Besiege ' + (a.n > 1 ? a.n + '-mal ' : '') + a.m + ' Gegner innerhalb von ' + a.s + ' Sekunden.', var: c => [{ m: 2, s: 2, n: 4, lohn: LEICHT }, { m: 3, s: 3, n: 2, lohn: MITTEL }, { m: 3, s: 2, n: c.f < 1 ? 1 : 2, lohn: HART }].filter(v => c.f >= 0.6 || v.m < 3), kampf: (q, a) => ketten(q.kt || [], a.m, a.s) },
    blitz: { n: () => 'Blitzstart', d: a => 'Besiege in ' + a.n + ' Kämpfen den ersten Gegner in den ersten ' + a.s + ' Sekunden.', var: c => [{ s: 10, n: 3, lohn: MITTEL }, { s: 8, n: 2, lohn: HART }, { s: 5, n: 3, lohn: { en: 1, lv: 2 } }].filter(v => c.z.dn >= 3 && (c.z['b' + v.s] || 0) * 10 >= v.n), kampf: (q, a) => +((q.kt || [])[0] <= a.s) }, // nur, was das Team beim jetzigen Schnitt schafft. 5 s ist Jans Wert: gemessen ohne Items und Skills in 0 bis 4 % der Kämpfe
    letzt: { n: () => 'Letzter Mann', d: a => 'Gewinne ' + mal(a.n) + ' mit nur noch einem Pokémon im Ring. Du startest mit mindestens 3.', ziel: () => 1, ok: c => c.team >= 3 && !c.nuz && c.skills, lohn: { sk: 2 }, kampf: q => +(q.won && q.mine.length >= 3 && q.mine.filter(m => !m.ko).length === 1) }
  };
  const mix = (L, rnd) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const dran = run => !!run && run.phase !== 'over' && !run.start && !!(run.team || []).length && !!run.auf && !!run.auf.neu && !run.auf.wahl && !run.auf.lohn; // der Lohn für den alten kommt zuerst
  function stufe(run, rnd) { if (run.auf && run.auf.ruhe > 0) { run.auf.ruhe--; return; } const A = run.auf = run.auf || {}, w = A.w || 0; if (rnd() < CHANCE + MEHR * w) { A.neu = true; delete A.w; } else A.w = w + 1; } // nach jeder geschafften Stufe
  const laufend = run => [run.auf && run.auf.a, run.auf && run.auf.b, run.auf && run.auf.t].filter(Boolean);
  // o = { typen: [[Typen je Teammitglied]], energie(): passender Typ oder null, offen(Typ): Zweig braucht noch Energien, gegner: Gegner je Kampf, alle: Zahl der Typen aller eigenen Pokémon, evo: Es kann sich eins entwickeln, skills: 2 Skills sind noch frei, nuz: Nuzlocke, beeren/schaetze: gibt es in dieser Arena }
  function werk(run, o, rnd) {
    const c = { f: o.gegner / 5, st: run.stage, team: run.team.length, z: run.aufZ || {}, alle: o.alle, evo: o.evo, skills: o.skills, nuz: o.nuz, beeren: o.beeren, futter: o.futter, schaetze: o.schaetze }, T = mix([...new Set(o.typen.flat())].filter(o.offen), rnd), E = mix(gutFx(c.z), rnd);
    const V = {}; for (const k in ART) if (ART[k].var) { const L = ART[k].var(c), i = Math.floor(rnd() * L.length); if (L.length) V[k] = { ...L[i], ...(i || L[i].lohn === HART ? {} : { lt: 1 }) }; }
    const lohn = k => V[k] ? V[k].lohn : ART[k].lohn || {}, kann = k => k === 'typ' ? T.length > 0 : (!ART[k].var || !!V[k]) && (!ART[k].ok || !!ART[k].ok(c));
    const mach = k => { const d = ART[k], l = lohn(k), { lohn: _, ...v } = V[k] || {}; if (V[k]) { const a = { k, p: 0, ...v }; if (l.en) { a.en = o.energie(); if (!a.en) a.lv = 2; } if (l.lv) a.lv = (a.lv || 0) + l.lv; return a; } const x = k === 'typ' ? { t: T[0] } : k === 'fx' ? { e: E[0] } : {}, a = { k, p: 0, ...x, n: Math.max(1, d.ziel({ ...c, ...x, n: x.t ? o.typen.filter(L => L.includes(x.t)).length : 0 })) }; if (d.lohn.en) { a.en = x.t || o.energie(); if (!a.en) a.lv = 2; } if (d.lohn.lv) a.lv = (a.lv || 0) + d.lohn.lv; if (d.lohn.sk) a.sk = d.lohn.sk; return a; };
    return { kann, mach, lohn };
  }
  const SCHWER = new Set(['typ', 'klein', 'heil', 'schnell', 'solo', 'bunt', 'voll', 'fx', 'heim', 'beeren', 'beeren2', 'schatz', 'neu', 'doppel', 'messer', 'kette', 'blitz']); // nur hier kann der Lohn 2 Skills sein
  const schwer = a => SCHWER.has(a.k) && !a.lt;
  const mitSkills = a => { delete a.en; delete a.lv; a.sk = 2; }, mitPlan = a => { delete a.en; delete a.lv; a.plan = 1; }, mitTeil = a => { delete a.en; delete a.lv; a.fo = 1; }, mitPack = (a, pk) => { delete a.en; delete a.lv; a.pk = pk; };
  // Neues Angebot: immer mindestens eine Energie und einmal Level, keiner wie der Bonusauftrag. Rückgabe: der alte Auftrag, wenn er nicht geschafft wurde
  function angebot(run, o, rnd) {
    const A = run.auf = run.auf || {}, alt = A.a || null, { kann, mach, lohn } = werk(run, o, rnd), frei = k => kann(k) && !(A.b && A.b.k === k); delete A.neu; delete A.z; delete A.a;
    const L = [], nimm = k => { if (k && L.length < 3 && !L.some(a => a.k === k)) L.push(mach(k)); }, K = mix(Object.keys(ART).filter(frei), rnd);
    nimm(K.find(k => lohn(k).en)); nimm(K.find(k => lohn(k).lv && !lohn(k).en)); K.forEach(nimm); mix(Object.keys(ART).filter(kann), rnd).forEach(nimm);
    const S = L.filter(a => schwer(a)); if (o.skills && S.length && rnd() < SKILLS) mitSkills(S[Math.floor(rnd() * S.length)]);
    const T = S.filter(a => !a.sk); if (o.plan && T.length && rnd() < PLAN) mitPlan(T[Math.floor(rnd() * T.length)]);
    const rest = () => L.filter(a => !a.sk && !a.plan && !a.fo && !a.pk && L.some(b => b !== a && b.en) && L.some(b => b !== a && b.lv && !b.en)), dazu = (p, F, f) => { if (F.length && rnd() < p) f(F[Math.floor(rnd() * F.length)]); }; // Energie und Level stehen weiter zur Wahl
    dazu(GOLD, rest().filter(a => schwer(a)), a => mitPack(a, 'gold')); if (o.fossil) dazu(FOTEIL, rest(), mitTeil); dazu(PACK, rest(), a => mitPack(a, 'pack'));
    A.wahl = mix(L, rnd); return alt;
  }
  // Was außerhalb der Kämpfe zählt (Entwicklungen, Level), beginnt beim Annehmen bei 0
  const eigene = run => [...(run.team || []), ...(run.bank || [])];
  // Wer zuletzt dazukam: Jedes neue Pokémon bekommt eine laufende Nummer (m.nr), gerufen vor jedem Zeichnen
  function zaehlNeu(run) { const L = eigene(run); let n = Math.max(0, ...L.map(m => m.nr || 0)); for (const m of L) if (!m.nr) m.nr = ++n; }
  function neuestes(run) { zaehlNeu(run); return run.team.length ? run.team.reduce((a, b) => (b.nr > a.nr ? b : a)).id : null; }
  const ZAHL = { evo: 'evoN', beeren: 'beerN' }; // Zähler im Run, die auch zwischen den Kämpfen steigen
  function start(run, a) { if (ZAHL[a.k]) a.ab = run[ZAHL[a.k]] || 0; if (a.k === 'stark') for (const m of eigene(run)) m.auf0 = m.level; return a; }
  function nimm(run, i) { const A = run.auf; if (!A || !A.wahl || !A.wahl[i]) return null; A.a = start(run, A.wahl[i]); A.ruhe = RUHE; delete A.w; delete A.neu; delete A.wahl; return A.a; }
  // Glücksautomat: ein zufälliger Bonusauftrag, der neben dem normalen läuft. Nur einer zur Zeit, anders als der normale
  function bonus(run, o, rnd) {
    const A = run.auf = run.auf || {}; if (A.b) return null; const { kann, mach } = werk(run, o, rnd), a = mach(mix(Object.keys(ART).filter(k => kann(k) && !(A.a && A.a.k === k)), rnd)[0]);
    if (o.skills && schwer(a) && rnd() < SKILLS / 3) mitSkills(a); else if (o.plan && schwer(a) && rnd() < PLAN / 3) mitPlan(a); else if (schwer(a) && rnd() < GOLD / 3) mitPack(a, 'gold'); else if (!a.sk && rnd() < PACK / 3) mitPack(a, 'pack'); else if (o.fossil && !a.sk && rnd() < FOTEIL / 3) mitTeil(a); return A.b = start(run, a);
  }
  function ab(run, s) { const A = run.auf, a = A[s]; delete A[s]; const l = { ...a, bon: a.lv || 0 }; if (A.lohn) (A.mehr = A.mehr || []).push(l); else A.lohn = l; return l; } // geschafft: Lohn steht an
  function weiter(run) { const A = run.auf; delete A.lohn; if (A.mehr && A.mehr.length) A.lohn = A.mehr.shift(); if (A.mehr && !A.mehr.length) delete A.mehr; } // Lohn abgeholt
  // Nach jedem Kampf. q = { won, t: Sekunden, duell, fx: Sim.fxN, beeren: Sim.beerenN, schaetze: Sim.schaetzeN, kt: Sekunden, zu denen Gegner fielen (koZeit), neu: Karten-ID (neuestes), mine: [{ id, k: Besiegte, ko, level, typen, voll, heim, doppel: Doppel-K.o. mit einem Einsatz, ate: gefressene Beeren, kp: Anteil der KP }] }. Rückgabe: [{ a, plus, fertig, l: Lohn }] je laufendem Auftrag
  function kampf(run, q) {
    if (!run.auf || !q.mine.length) return [];
    return ['a', 'b'].filter(s => run.auf[s] && ART[run.auf[s].k].kampf).map(s => { const a = run.auf[s], vor = a.p; a.p = Math.min(a.n, a.p + ART[a.k].kampf(q, a)); const fertig = a.p >= a.n; return { a, plus: a.p - vor, fertig, l: fertig ? ab(run, s) : null }; });
  }
  // Schnitt je Kampf merken: der neue Kampf zählt 30 %
  function merke(run, q) {
    if (!q.mine.length) return; { const z = run.aufZ = run.aufZ || { n: 0 }, d = q.mine.reduce((s, m) => s + (m.doppel || 0), 0), w = Math.max(0.08, 1 / (z.dn = Math.min(13, (z.dn || 0) + 1) + 1)); const mit = (k, x) => { z[k] = Math.round(((z[k] || 0) * (1 - w) + x * w) * 1000) / 1000; }; mit('doppel', d); for (const s of [5, 8, 10]) mit('b' + s, +((q.kt || [])[0] <= s)); } // selten, darum über mehr Kämpfe gemittelt
    const z = run.aufZ, w = z.n++ ? 0.3 : 1, neu = { voll: 0, heim: 0, ...Object.fromEntries(Object.keys(FX).map(k => [k, (q.fx || {})[k] || 0])) }; for (const m of q.mine) { neu.voll += m.voll || 0; neu.heim += m.heim || 0; } for (const k in neu) { const x = (z[k] || 0) * (1 - w) + neu[k] * w; if (x < 0.02) delete z[k]; else z[k] = Math.round(x * 100) / 100; }
  }
  // Entwicklungen und Level zählen auch zwischen den Kämpfen. Rückgabe: Löhne gerade geschaffter Aufträge
  function stand(run) {
    zaehlNeu(run); const out = []; for (const s of ['a', 'b']) {
      const a = run.auf && run.auf[s]; if (!a || ART[a.k].kampf) continue;
      if (ZAHL[a.k]) a.p = Math.max(0, Math.min(a.n, (run[ZAHL[a.k]] || 0) - a.ab)); else { for (const m of eigene(run)) if (m.auf0 == null) m.auf0 = m.level; a.p = Math.min(a.n, Math.max(0, ...eigene(run).map(m => m.level - m.auf0))); }
      if (a.p >= a.n) out.push(ab(run, s));
    } return out;
  }
  const koZeit = ko => ({ kt: ko.filter(f => f.team === 'e' && f.killer && f.killer.team === 'p').map(f => f.koZ ?? f.koT).sort((a, b) => a - b) }); // wann eigene Pokémon Gegner besiegt haben (Kettenreaktion, Blitzstart)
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
  const api = { pergament, koZeit, CHANCE, MEHR, RUHE, SKILLS, PLAN, FOTEIL, PACK, GOLD, FX, stufe, merke, stand, neuestes, bonus, weiter, laufend, SCHNELL, ART, dran, angebot, nimm, kampf, name, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Auftrag = api;
})(typeof self !== 'undefined' ? self : this);
