// KI für Cardlocke (Knopf neben dem Stufen-Lineal): spielt den eigenen Run weiter. Teil 1: Probekämpfe und Entscheidungen (ohne DOM, in Node testbar). Teil 2: Taktgeber, der die echten Knöpfe drückt.
// Die KI weiß nicht mehr als ein Spieler: Gegner, die das Spiel nicht zeigt, würfelt sie für ihre Probekämpfe selbst aus. Teams von Arenaleiter, Rivale und Team Rocket kennt sie, die zeigt auch der Team-Knopf.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const B = node ? require('./battle.js') : root.Battle, CL = node ? require('./cardlocke.js') : root.Cardlocke, GR = node ? require('./grabung.js') : root.Grabung, AL = node ? require('./alph.js') : root.Alph, AN = node ? require('./angeln.js') : root.Angeln, BAS = node ? require('./basis.js') : root.Basis;

  // ---------- Probekämpfe ----------
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const T_MAX = 60; // wie im echten Kampf (FIGHT_MAX in cardlocke.js): danach zählen Pokémon, dann KP
  function kampf(own, foes, x, seed) {
    const rnd = rng(seed), mk = c => ({ ...c, pick: c.pick == null ? (rnd() < 0.5 ? 0 : 1) : c.pick }); // Attacke noch unbekannt: auslosen
    const s = new B.Sim([...own.map(mk), ...foes.map(mk)], rnd, { teams: true, arena: x.arena || 'classic', off: x.off || [], deko: x.deko || 0, turm: x.turm || null, wx: x.wx || null, wxFix: !!x.wxFix, limit: T_MAX });
    while (!s.done && s.t < T_MAX + 1) { s.step(0.05); s.events.length = 0; }
    let hp = 0, lebt = 0, fhp = foes.length;
    for (const f of s.alive()) if (f.team === 'p') { hp += f.hp / f.maxHp; lebt++; }
    for (const f of s.ko) if (f.team === 'e') fhp--;
    for (const f of s.alive()) if (f.team === 'e') fhp -= 1 - f.hp / f.maxHp;
    hp = Math.min(1, hp / own.length); fhp = Math.max(0, Math.min(1, fhp / foes.length)); lebt = Math.min(1, lebt / own.length);
    const win = s.done ? s.winTeam === 'p' : hp > fhp;
    return { win: win ? 1 : 0, w: x.nuz ? (win ? 0.55 : 0) + 0.25 * lebt + 0.2 * (hp - fhp + 1) / 2 : (win ? 0.6 : 0) + 0.4 * (hp - fhp + 1) / 2 };
  }
  // Auftrag: opts = Möglichkeiten {own | lists (je Runde eine), arena?}, sets = Gegnerteams. Jede Runde treten alle Möglichkeiten gegen dasselbe Team an.
  function rechne(job) {
    const t0 = Date.now(), res = job.opts.map(() => ({ win: 0, w: 0 })); let n = 0;
    for (let k = 0; k < (job.max || 12); k++) {
      if (n >= (job.min || 3) && Date.now() - t0 > (job.ms || 1800)) break;
      if (Date.now() - t0 > 9000) break;
      const s = job.sets[k % job.sets.length];
      job.opts.forEach((o, i) => { const r = kampf(o.lists ? o.lists[k % o.lists.length] : o.own, s.foes, { ...s, arena: o.arena || s.arena, off: o.arena ? [] : s.off, wx: o.arena ? null : s.wx, nuz: job.nuz }, 7919 * (k + 1)); res[i].win += r.win; res[i].w += r.w; });
      n++;
    }
    for (const r of res) { r.win /= n || 1; r.w /= n || 1; }
    return { n, res };
  }

  // ---------- Entscheidungen ----------
  // x = {run, P: Karten-Map, ranked, rechne(job) → Promise, sicht: {pick, learn, tmRepl, swap}, plan: Merker der letzten Entscheidung}
  // Ergebnis: {sel: Knopf, txt: was, why: warum, open?: Info-Fenster, quick?, min?}
  const clone = r => JSON.parse(JSON.stringify({ ...r, log: undefined }));
  const pct = v => Math.round(v * 100) + ' %';
  const isMew = c => CL.isMew(c);
  const isPika = c => /\bpikachu\b/i.test(String(c && (c.en || c.name) || ''));
  function own(r, P, list) {
    const poisonAdd = CL.poisonBoost(r), pika = CL.hasBoost(r, 'pika'), tn = CL.tonics(r), walkUp = CL.walkBoost(r), cdTeam = CL.rainbow(r, P);
    const pl = CL.formPlaetze(r, list || r.team);
    return (list || r.team).map((m, i) => { const c = B.mitTafel(P[m.id], m.item); return c ? { ...c, ...(pl ? { pl: pl[i] } : {}), id: 'p' + i + ':' + m.id, cid: m.id, owner: '', mew: isMew(c), pick: r.atk ? r.atk[m.id] : null, ...CL.trainerMods(r, c, r.team.findIndex(t => t.id === m.id)), ...CL.rarV(m), team: 'p', level: m.level, shiny: m.shiny, animatic: !!m.animatic, moves: m.moves, item: m.item, berry: m.berry, berry2: m.berry2, hpUp: m.hpUp, dmgUp: m.dmgUp, style: m.style, wid: m.wid, ward: m.ward, ...CL.skillsFor(r, c, P), poisonAdd, potion: tn.potion, potAuf: tn.potAuf, cures: tn.cures, walkUp, cdTeam, pika: pika && isPika(c) } : null; }).filter(Boolean);
  }
  function gegner(r, x, stufe, art) { // ein zufälliges Gegnerteam, wie es auf dieser Stufe kommen kann
    const R = { ...r, stage: stufe }, da = art === 'geist' ? r.geist : art === 'rival' || art === 'rocket' ? r[art] || r.event : art === 'gym' ? r.gym : null; let l;
    if (da && da.team && da.team.length) l = da.team; // steht schon fest und ist für den Spieler sichtbar
    else if (art === 'rival') l = CL.rivalTeam(R, x.ranked, (r.rival || r.event).tr, Math.random);
    else if (art === 'rocket') l = CL.rocketTeam(R, x.ranked, Math.random);
    else l = CL.enemies({ ...R, geist: null, rival: null, rocket: null, gym: art === 'gym' ? { ...r.gym, team: null } : null, elite: art === 'elite' }, x.ranked, Math.random);
    const rv = art === 'geist' ? { trainer: r.geist.tr } : art === 'rival' ? { trainer: (r.rival || r.event).tr } : art === 'gym' && r.gym && { trainer: CL.gymOf(r.gym).tr };
    return l.map((e, i) => { const c = x.P[e.id] || (rv && (CL.trainerCards(rv.trainer).find(q => q.id === e.id) || CL.trainerCards(rv.trainer)[0])); if (!c || (rv && c.id !== e.id && !x.P[e.id])) return null; const md = rv ? CL.trainerMods({ ...rv, team: l }, B.mitTafel(c, e.item), i) : {};
      return { ...c, id: 'e' + i + ':' + e.id, cid: e.id, owner: '', mew: isMew(c), pick: r.atk ? r.atk[e.id] : null, ...md, ...CL.regionMods(r, c), team: 'e', level: e.level, shiny: !!e.shiny, animatic: !!e.animatic, moves: e.moves || null, style: e.style, elite: !!e.elite, hpMul: (e.hpMul || 1) * (md.hpMul || 1), dmgMul: (e.dmgMul || 1) * (md.dmgMul || 1), item: e.item || null, berry: e.berry || null, ...(art === 'geist' ? CL.geistExtra(e) : {}) }; }).filter(Boolean);
  }
  function lagen(r, x, n, art) { // Gegnerteams für die Bewertung: nächste Stufe und ein Blick voraus
    const st = art === 'gym' && r.gym && (r.gym.top || r.gym.champ), beg = !st && CL.begVon(r), off = (!st && !beg && r.arenaUp && r.arenaUp.off) || [], el = art === 'rival' && CL.ELITE_RIVALS[(r.rival || r.event).tr], wxFix = !!(el && el.wx), wx = wxFix ? el.wx : st || beg ? null : CL.curWx(r), out = [];
    for (let i = 0; i < n; i++) { const foes = gegner(r, x, r.stage + (art ? 0 : (x.merk.vor || 0) + [1, 3, 6][i % 3]), art); if (foes.length) out.push({ foes, arena: st ? 'stadion-' + st : beg ? beg.arena : r.arena || 'classic', deko: st ? r.gym.deko || 0 : 0, turm: r.turm || null, off, wx, wxFix }); }
    return out;
  }
  async function werte(x, opts, o = {}) {
    const sets = lagen(x.run, x, o.max || 12, o.art); if (!sets.length || opts.some(p => !(p.lists ? p.lists[0] : p.own).length)) return { n: 0, res: opts.map(() => ({ win: 0, w: 0 })) };
    const vor = x.merk.vor || 0, q = await x.rechne({ opts, sets, nuz: x.run.mode === 'nuzlocke', min: o.min || 4, max: o.max || 12, ms: o.ms || 1800 }); q.st = o.art ? null : x.run.stage + vor;
    // Proben zu leicht oder zu schwer sagen nichts: nächstes Mal weiter vorausschauen oder näher heran
    if (!o.art && q.n) { const m = Math.max(...q.res.map(e => e.win)); x.merk.vor = Math.max(0, Math.min(90, vor + (m > 0.97 ? 10 : m > 0.85 ? 5 : m < 0.35 ? -5 : 0))); }
    return q;
  }
  // Stärke der eigenen Karten: jede einzeln gegen dieselben Gegner; gemerkt, bis sich Karte oder Stufe ändern
  async function staerken(x, ms) {
    const r = x.run, key = m => [m.id, m.level, m.item || '', m.berry || '', m.berry2 || '', m.shiny ? 1 : 0, m.animatic ? 1 : 0, JSON.stringify(m.moves), r.stage, (r.boosts || []).length, CL.itemStufe(r, 'potion'), CL.itemStufe(r, 'cure')].join('|');
    const C = x.merk.st = x.merk.st || {}, neu = ms.filter(m => x.P[m.id] && C[key(m)] == null);
    if (neu.length) {
      const mitte = ms.filter(m => !neu.includes(m)); if (mitte.length) neu.push(...mitte); // alle zusammen messen, sonst sind die Werte nicht vergleichbar
      const sets = lagen({ ...r }, x, 9).map(s => ({ ...s, foes: s.foes.slice(0, 1) }));
      const q = sets.length ? await x.rechne({ opts: neu.map(m => ({ own: own(r, x.P, [m]) })), sets, min: 5, max: 9, ms: 1200 }) : { res: neu.map(() => ({ w: 0.5 })) };
      neu.forEach((m, i) => { C[key(m)] = q.res[i].w; });
    }
    return ms.map(m => C[key(m)] ?? 0);
  }
  // Kämpferwahl gegen ein bekanntes Team: jede Karte einzeln gegen jeden Gegner, dann die besten Aufstellungen im ganzen Kampf vergleichen
  async function aufstellung(x, need, art) {
    const r = x.run, L = alle(r).map(l => l[0]).filter(m => x.P[m.id]); if (L.length <= need) return L.map(m => m.id);
    const basis = lagen(r, x, 1, art)[0]; if (!basis) return L.slice(0, need).map(m => m.id);
    const q = await x.rechne({ opts: L.map(m => ({ own: own(r, x.P, [m]) })), sets: basis.foes.map(f => ({ ...basis, foes: [f] })), min: basis.foes.length, max: basis.foes.length * 2, ms: 1500 });
    const T = L.map((m, i) => ({ m, v: q.res[i].w })).sort((a, b) => b.v - a.v).map(t => t.m), K = [T.slice(0, need)];
    for (const raus of [need - 1, need - 2]) for (const rein of [need, need + 1]) if (raus >= 0 && T[rein]) K.push([...T.slice(0, need).filter((m, i) => i !== raus), T[rein]]);
    const w = await werte(x, K.map(k => ({ own: own(r, x.P, k) })), { art, min: 6, max: 14, ms: 1800 });
    return K[w.res.reduce((b, e, i) => (e.w > w.res[b].w + 0.005 ? i : b), 0)].map(m => m.id);
  }
  const alle = r => [...r.team.map((m, j) => [m, j]), ...(r.bank || []).map((m, b) => [m, -1 - b])];
  async function sortiert(x, list) { const s = await staerken(x, list.map(l => l[0])); return list.map((l, i) => ({ m: l[0], j: l[1], s: s[i] })).sort((a, b) => b.s - a.s); }
  const best = a => a.reduce((x, y) => (y.v > x.v ? y : x));
  const name = (x, id) => (x.P[id] && x.P[id].name) || '?';
  const move = mv => { const d = mv && B.atk(mv.k, mv.tier, mv.v); return d ? d.n : 'die eigene Attacke'; };
  const proben = q => q.n + ' Probekämpfe' + (q.st ? ' auf Stufe ' + (q.st + 1) + '–' + (q.st + 6) : '');
  const vergleich = (q, i, b) => b != null && Math.abs(q.res[i].win - q.res[b].win) < 0.005 ? 'Siegchance bleibt bei ' + pct(q.res[i].win) + (q.res[i].w > q.res[b].w ? ', aber es bleiben mehr KP übrig' : '') + ' (' + proben(q) + ')' : 'Siegchance ' + pct(q.res[i].win) + (b != null ? ' statt ' + pct(q.res[b].win) : '') + ' (' + proben(q) + ')';
  // Team, in dem die Karte j sicher mitkämpft (aus dem Pokéball: statt des letzten Teammitglieds)
  const mitKarte = (R, j) => { const m = CL.at(R, j); return j >= 0 || !m ? R.team : R.team.length < CL.MAX_TEAM ? [...R.team, m] : [...R.team.slice(0, -1), m]; };

  // Attacke lernen: jede erlaubte Karte und jede Ersetzung ausprobieren
  async function lernen(x, mv, ziele, pflicht) {
    const r = x.run, opts = [{ v: 0, j: null }]; const list = [{ own: own(r, x.P) }];
    for (const j of ziele) for (const i of ((CL.at(r, j).moves || [null]).length < 2 ? [null] : CL.festMove(r, x.P[CL.at(r, j).id]) ? [1] : [0, 1])) { const R = clone(r); CL.learn(R, j, mv, i, x.P); opts.push({ j, i }); list.push({ own: own(R, x.P, mitKarte(R, j)) }); }
    const q = await werte(x, list); q.res.forEach((e, i) => { opts[i].v = e.w; opts[i].n = i; });
    const b = best(pflicht ? opts.slice(1) : opts.map((o, i) => (i ? { ...o, v: o.v - 0.004 } : o))); return { ...b, q };
  }

  async function entscheide(x) {
    const r = x.run, P = x.P, S = x.sicht, plan = x.merk, voll = r.team.length >= CL.MAX_TEAM, bk = r.bank || [], nuz = r.mode === 'nuzlocke';
    if (S.vgl) return { sel: '#clMvBack', txt: 'Schaut noch mal hin', why: '', quick: true }; // offener Attacken-Vergleich: neu wählen
    if (r.fusion) return { sel: '#clFusOk', txt: name(x, r.fusion.id) + ' ist jetzt eine Karte', why: 'Beide Hälften der LEGENDE sind verschmolzen.' };
    // neue Attacke nach einem Level-up
    if (r.learnQ && r.learnQ.length && !(['event', 'pick'].includes(r.phase) && r.event && ['slot', 'wheel'].includes(r.event.type))) { // an Automat und Rad erst danach
      const q = r.learnQ[0], a = alle(r).find(l => l[0].id === q.id); if (!a) return { sel: '[data-lrn="-1"]', txt: 'Lehnt die Attacke ab', why: '' };
      const b = await lernen(x, q.move, [a[1]]), nm = name(x, q.id), mn = move(q.move);
      if (b.j == null) return { sel: '[data-lrn="-1"]', txt: nm + ' lernt ' + mn + ' nicht', why: 'Mit den alten Attacken schneidet das Team in den Probekämpfen besser ab.' };
      return { sel: '[data-lrn="' + (b.i == null ? 'add' : b.i) + '"]', txt: nm + ' lernt ' + mn + (b.i == null ? '' : ' statt ' + (CL.at(r, b.j).moves[b.i] ? move(CL.at(r, b.j).moves[b.i]) : 'der eigenen Attacke')), why: vergleich(b.q, b.n, 0) };
    }
    if (r.taNeu) return { sel: '#clTaOk', txt: 'Nimmt die Beerentasche', why: '' };
    if (r.auf && r.auf.lohn) { // Auftrag geschafft: Level für das stärkste Pokémon
      if (r.auf.lohn.plan) { const z = CL.planZiel(r), L = alle(r).filter(l => CL.planOk(r, l[1])), T = L.filter(l => l[1] >= 0), t = (T.length ? T : L).reduce((a, b) => (b[0].level < a[0].level ? b : a)); return { sel: '[data-aufp="' + t[1] + '"]', txt: name(x, t[0].id) + ' steigt auf Level ' + z, why: 'Der Trainingsplan bringt ihm die meisten Level.' }; }
      if (!(r.auf.lohn.bon > 0)) return { sel: '#clAufOk', txt: 'Nimmt den Lohn für den Auftrag', why: '' };
      const t = (await sortiert(x, alle(r)))[0]; return { sel: '[data-aufb="' + t.j + '"]', txt: name(x, t.m.id) + ' bekommt ein Level', why: 'Der Auftrag ist geschafft, und es ist das stärkste Pokémon.' };
    }
    if (r.auf && r.auf.wahl && r.auf.alt) return { sel: '#clAufNeu', txt: 'Schaut sich die neuen Aufträge an', why: 'Der alte wurde nicht rechtzeitig fertig.' };
    if (r.auf && r.auf.wahl) { // Energien sind selten, sonst zählt die Zahl der Level
      const w = a => a.k === 'letzt' || a.k === 'schnell' ? 1 : (a.sk ? 6 : 0) + (a.plan ? 5 : 0) + (a.en ? 3 : 0) + (a.fo ? 2 : 0) + (a.pk ? a.pk === 'gold' ? 5 : 2 : 0) + (a.lv || 0), i = r.auf.wahl.reduce((b, a, i, L) => (w(a) > w(L[b]) ? i : b), 0), a = r.auf.wahl[i];
      return { sel: '[data-auf="' + i + '"]', txt: 'Nimmt einen Auftrag an', why: a.sk ? 'Er bringt 2 Skills.' : a.plan ? 'Er bringt einen Trainingsplan.' : a.en ? 'Er bringt eine Energie für den Skilltree.' : a.fo ? 'Er bringt ein Fossil-Teil.' : a.pk ? a.pk === 'gold' ? 'Er bringt einen Premium-Booster.' : 'Er bringt ein Booster.' : 'Er bringt ' + a.lv + ' Level.' };
    }
    if (CL.skillFree(r).length && !(['event', 'pick'].includes(r.phase) && r.event && ['slot', 'wheel', 'plant', 'dig', 'jirachi', 'fossil'].includes(r.event.type))) { const q = await skillwahl(x); if (q) return q; }
    if (S.frage) return { sel: '#clRelBack', txt: 'Schaut noch mal hin', why: '', quick: true }; // offene Rückfrage beim Ersetzen: neu wählen
    if (r.phase === 'pick') return kartenwahl(x);
    if (r.phase === 'boost' && r.boost) return booster(x);
    if (r.phase === 'event' && r.event) return ereignis(x);
    if (r.phase !== 'fight') return null;
    if (CL.reiseDran(r)) return { sel: '#clReise', txt: 'Reist weiter nach ' + CL.REGIONEN[CL.reiseZiel(r)], why: 'Der Champion ist besiegt.' };
    if (r.ankunft) return { sel: '#clAnkunft', txt: 'Kommt in ' + CL.REGIONEN[r.ankunft.n] + ' an', why: r.ankunft.n > 1 ? 'Das Team hat 60 % seiner Level verloren, die Gegner 50 %.' : 'Hier beginnt der Run.' };
    if (r.arenaChoice) {
      if (r.arenaChoice.includes('dig')) return { sel: '[data-arena="dig"]', txt: 'Geht in den Untergrund', why: 'Dort stecken Energien und Sonderbonbons.' };
      const q = await werte(x, r.arenaChoice.map(id => ({ own: own(r, P), arena: id }))), i = q.res[1] && q.res[1].w > q.res[0].w ? 1 : 0;
      return { sel: '[data-arena="' + r.arenaChoice[i] + '"]', txt: 'Geht zur Arena ' + B.ARENAS[r.arenaChoice[i]].n, why: vergleich(q, i, 1 - i) };
    }
    // ---- vor dem Kampf: Team ordnen ----
    if (S.swap != null) { const w = plan.raus && r.team.findIndex(m => m.id === plan.raus); return { sel: '[data-pj="' + (w >= 0 ? w : r.team.length - 1) + '"]', txt: name(x, r.team[w >= 0 ? w : r.team.length - 1].id) + ' geht dafür in den Pokéball', why: '', quick: true }; }
    if (!voll && bk.length) return { sel: '[data-frombank="0"]', open: { k: 'bank' }, txt: 'Holt ' + name(x, bk[0].id) + ' aus dem Pokéball ins Team', why: 'Im Team ist noch Platz.' };
    for (const [m, j] of alle(r)) for (const [t, n] of Object.entries(r.bag || {})) if (n > 0 && P[m.id] && P[m.id].type === t && CL.stoneTargets(r, j, P).length) // Stein einsetzen
      return { sel: '[data-stone="' + t + ':' + j + '"]', open: { k: 'bag' }, txt: 'Entwickelt ' + name(x, m.id) + ' mit dem ' + CL.STONES[t], why: 'Die nächste Entwicklungsstufe hat fast immer mehr KP und Schaden.' };
    for (const [i, k] of (r.beeren || []).entries()) { const t = r.team.findIndex((m, j) => !CL.heldFor(r, j, k) && CL.canGive(r, j, k)); if (t >= 0 && CL.canMove(r)) return { sel: '[data-tagib="' + t + '"]', open: { k: 'beeren', ta: i }, txt: 'Gibt ' + name(x, r.team[t].id) + ' die ' + CL.ITEMS[k].n + ' aus der Beerentasche', why: 'Der Beerenplatz ist leer.' }; }
    const du = CL.duel(r), art = r.geist ? 'geist' : r.rival ? 'rival' : r.rocket ? 'rocket' : r.gym ? 'gym' : r.elite ? 'elite' : null, st = r.stage + ':' + r.wins + ':' + r.losses;
    if (!du && voll && bk.length && plan.tausch !== st) { // stärkere Karte im Pokéball?
      plan.tausch = st; const T = await sortiert(x, alle(r)), b = T.find(t => t.j < 0), w = [...T].reverse().find(t => t.j >= 0);
      if (b.s > w.s + 0.02) {
        const R = clone(r); CL.fromBank(R, -1 - b.j, w.j); const q = await werte(x, [{ own: own(r, P) }, { own: own(R, P) }]);
        if (q.res[1].w > q.res[0].w + 0.008) { plan.raus = w.m.id; return { sel: '[data-frombank="' + (-1 - b.j) + '"]', open: { k: 'bank' }, txt: 'Tauscht ' + name(x, b.m.id) + ' gegen ' + name(x, w.m.id) + ' ein', why: vergleich(q, 1, 0) }; }
      }
    }
    if (r.trainer === 'duo' && r.team.length > 1 && plan.platz !== st) { // Larrys Platz macht 20 % mehr Schaden
      plan.platz = st; const T = await sortiert(x, r.team.map((m, j) => [m, j]));
      if (T[0].j !== 0) return { sel: '[data-slot="' + T[0].j + ':0"]', open: { k: 'card', j: T[0].j }, txt: 'Stellt ' + name(x, T[0].m.id) + ' auf Larrys Platz', why: 'Dort macht die stärkste Karte 20 % mehr Schaden.' };
    }
    let kaempfer = null;
    if (du) { // Kämpferwahl: die stärksten Karten aus Team und Pokéball
      const need = CL.gymNeed(r), key = 'd' + st + need; if (plan.duKey !== key) { plan.duKey = key; plan.du = await aufstellung(x, need, art); }
      const pk = du.pick || [], weg = pk.find(id => !plan.du.includes(id)), hin = plan.du.find(id => !pk.includes(id));
      if (weg || (hin && pk.length < need)) return { sel: '[data-gympick="' + (weg || hin) + '"]', quick: true, txt: weg ? 'Nimmt ' + name(x, weg) + ' wieder heraus' : 'Wählt ' + name(x, hin) + ' (' + (pk.length + 1) + '/' + need + ')', why: 'Diese Aufstellung schneidet gegen das gegnerische Team am besten ab.' };
      kaempfer = pk.map(id => alle(r).map(l => l[0]).find(m => m.id === id)).filter(Boolean);
    }
    if (!r.team.length) return null;
    const q = await werte(x, [{ own: own(r, P, kaempfer) }], { art: art || 'stufe', max: 16, min: 6, ms: 1200 });
    if (art === 'gym' && CL.gymFrei(r) && q.n && q.res[0].win < (r.mode === 'nuzlocke' ? 0.6 : 0.35)) return { sel: '#clGymNo', txt: 'Lässt ' + CL.gymOf(r.gym).name + ' aus', why: 'Geschätzte Siegchance nur ' + pct(q.res[0].win) + '. Arenaleiter sind freiwillig.' };
    return { sel: '#clGo', txt: 'Startet den Kampf', why: q.n ? 'Geschätzte Siegchance: ' + pct(q.res[0].win) + ' (' + q.n + ' Probekämpfe)' : '', chance: q.n ? q.res[0].win : null };
  }

  const NEUT_V = { Nlv: 0.06, Nal: 0.045, New: 0.045, Nat: 0.04, Nxp: 0.04, Nri: 0.035, Nsh: 0.035, Ns2: 0.035, Nev: 0.035, Ne2: 0.035, Nko: 0.05, N3l: 0.01, Nnz: 0.02, Nsc: 0.012, Nan: 0.008, Nbe: 0.02, Nbb: 0.015, Nei: 0.008, Nug: 0.01, Ntr: 0.02, Nt2: 0.02, Nt3: 0.02, Nt4: 0.02 }; // neutrale Skills: was Probekämpfe nicht zeigen (geschätzt)
  // Skilltree: alle offenen Skills in den Zweigen mit freier Energie ausprobieren (gleiche Skills nur einmal, und zwar dort, wo es dahinter am meisten weitergeht)
  async function skillwahl(x) {
    const r = x.run, P = x.P, O = [], L = [{ own: own(r, P) }], tree = CL.skillTree(r); if (!r.team.length) return null;
    const g = {}; for (const [t, i] of CL.skillFree(r).flatMap(e => CL.skillOpts(r, e))) { const n = tree[t][i], k = t + n.s; if (!g[k] || g[k].k < n.k.length) g[k] = { t, i, s: n.s, k: n.k.length, extra: n.k.length * 0.003 + (n.n ? NEUT_V[n.s] || (n.s.startsWith('Nr') && n.s.length > 3 ? 0.012 : 0.025) : n.s === 'C2' ? 0.02 : n.s === 'Qm' ? 0.04 : 0) }; } O.push(...Object.values(g));
    if (!O.length) return null; if (O.length > 14) { O.sort(() => Math.random() - 0.5); O.length = 14; }
    for (const o of O) { const R = clone(r); if (o.s !== 'Qm') CL.unlockSkill(R, o.t, o.i); /* was hinter einer Mutationsknospe liegt, weiß auch die KI nicht */ L.push({ own: own(R, P) }); }
    const q = await werte(x, L, { max: 12, min: 4, ms: 2600 }); O.forEach((o, i) => { o.v = q.res[i + 1].w + o.extra; o.n = i + 1; }); const b = best(O);
    return { sel: '#sktGo', skt: { t: b.t, i: b.i }, txt: 'Schaltet einen Skill frei: ' + CL.skillInfo(b.s).d, why: vergleich(q, b.n, 0) };
  }

  async function kartenwahl(x) {
    const r = x.run, P = x.P, S = x.sicht, plan = x.merk, bk = r.bank || [];
    if (S.pick != null) { // zweiter Schritt: Team ist voll
      const o = r.offer[S.pick], z = plan.ziel && plan.ziel.id === o.id ? plan.ziel : null, nm = name(x, o.id);
      if (z && z.bank && bk.length < CL.maxBank(r)) return { sel: '#clToBank', txt: 'Legt ' + nm + ' in den Pokéball', why: 'Als Reserve, zum Beispiel für Arenakämpfe.', quick: true };
      let j = z && z.rel != null && r.team[z.rel] ? z.rel : (await sortiert(x, r.team.map((m, i) => [m, i]))).pop().j;
      return { sel: '[data-rel="' + j + '"]', txt: 'Gibt dafür ' + name(x, r.team[j].id) + ' ab', why: 'Die schwächste Karte im Team.', quick: true };
    }
    if (r.start && r.start.all) return { sel: '#clTake', txt: 'Nimmt alle drei ins Team', why: 'So beginnt der Züchter.' };
    const O = [], L = [], basis = r.team.length ? 0 : null; if (basis === 0) { const R = clone(r); CL.skipPick(R); O.push({ v: 0 }); L.push({ own: own(R, P) }); } // ohne Karte: trainieren
    const T = r.team.length >= CL.MAX_TEAM ? (await sortiert(x, r.team.map((m, i) => [m, i]))).reverse() : [];
    r.offer.forEach((o, i) => {
      const plus = (o.ani ? 0.05 : 0) + (o.shiny ? 0.01 : 0), hat = [...r.team, ...bk, ...CL.careMembers(r)].some(m => CL.gleicheKarte(m.id, o.id));
      const add = (rel, bank, extra, info) => { const R = clone(r); CL.applyPick(R, o, rel, bank, null, P); O.push({ i, id: o.id, rel, bank, extra: extra + plus, ...info }); L.push({ own: own(R, P) }); };
      if (hat) add(null, false, 0.012, { up: true, sel: CL.previewPick(r, o).tausch });
      else if (CL.entwicklungVon(r, o.id, P)) add(null, false, 0.012, { up: true, evo: CL.entwicklungVon(r, o.id, P).id });
      else if (CL.vorstufeVon(r, o.id, P)) add(null, false, 0.012, { up: true, fuer: CL.vorstufeVon(r, o.id, P).id });
      else if (r.start || r.team.length < CL.MAX_TEAM) add(null, false, r.team.length && !r.start ? 0.05 : 0, {}); // mehr Köpfe im Team lohnen sich fast immer
      else { for (const w of T.slice(0, 2)) add(w.j, false, bk.length < CL.maxBank(r) ? 0.006 : 0, { statt: w.m.id }); if (bk.length < CL.maxBank(r)) add(null, true, 0.004, {}); }
    });
    const q = await werte(x, L, { max: 12, min: 4, ms: 2400 });
    O.forEach((o, i) => { o.n = i; o.v = q.res[i].w + (o.extra || 0); });
    const b = best(O);
    if (CL.canReroll(r) && basis === 0 && b.v - O[0].v < 0.02) return { sel: '#clReroll', txt: 'Zieht neue Karten (' + r.rerolls + ' übrig)', why: 'Keine der Karten macht das Team in den Probekämpfen spürbar stärker.' };
    if (b.i == null) return { sel: '#clSkip', txt: r.only ? 'Nimmt keine Karte' : 'Trainiert, statt eine Karte zu nehmen', why: 'Keine der Karten macht das Team besser.' + (r.only ? '' : ' Alle bekommen ' + CL.trainXp(r) + ' Erfahrung.') };
    plan.ziel = b; const nm = name(x, b.id), erste = basis == null;
    return { sel: '[data-pick="' + b.i + '"]', txt: b.evo ? 'Entwickelt ' + name(x, b.evo) + ' zu ' + nm : b.up ? 'Nimmt ' + nm + (b.sel ? ': ein Upgrade' : b.fuer ? ': ein Level für ' + name(x, b.fuer) : ': ein Level mehr') : 'Nimmt ' + nm + (b.bank ? ' als Reserve' : b.statt ? ' für ' + name(x, b.statt) : ' ins Team'), why: b.bank ? 'Fürs Team gerade nicht stärker, aber gut als Reserve für Arenakämpfe.' : (erste ? 'Am besten von allen: ' : '') + vergleich(q, b.n, erste ? null : 0) };
  }

  async function booster(x) {
    const r = x.run, P = x.P, S = x.sicht, bs = r.boost, plan = x.merk;
    if (bs.candy) { const frei = alle(r).filter(l => CL.candyOk(r, l[1])), t = (await sortiert(x, frei.some(l => l[1] >= 0) ? frei.filter(l => l[1] >= 0) : frei))[0]; if (plan.bonbon == null || !CL.candyOk(r, plan.bonbon)) plan.bonbon = t.j; const j = plan.bonbon; if (bs.candy <= 1) plan.bonbon = null; return { sel: '[data-candy="' + j + '"]', quick: bs.candy < 3, txt: 'Gibt ' + name(x, CL.at(r, j).id) + ' ein Sonderbonbon', why: bs.fund ? 'Level bringen der stärksten Karte am meisten.' : 'Es ist das stärkste Pokémon, das noch keins hat.' }; }
    if (bs.tm) {
      if (S.tmRepl != null) { const m = CL.at(r, S.tmRepl), i = plan.tmI === 0 || plan.tmI === 1 ? plan.tmI : 1; return { sel: '[data-tmrepl="' + i + '"]', txt: name(x, m.id) + ' vergisst ' + (m.moves[i] ? move(m.moves[i]) : 'die eigene Attacke'), why: '', quick: true }; }
      const z = alle(r).map(l => l[1]).filter(j => CL.canLearn(r, j, P, bs.tm)), b = z.length ? await lernen(x, bs.tm, z.filter(j => j >= 0).length ? z.filter(j => j >= 0) : z, true) : null; if (!b) return z.length ? null : { sel: '#clTmNo', txt: 'Niemand kann die Attacke lernen', why: '' };
      plan.tmI = b.i; return { sel: '[data-tmlearn="' + b.j + '"]', txt: name(x, CL.at(r, b.j).id) + ' lernt ' + move(bs.tm), why: vergleich(b.q, b.n, 0) };
    }
    const rang = r.team.length ? (await sortiert(x, r.team.map((m, j) => [m, j]))).map(q => q.j) : [0], stark = rang[0], L = [{ own: own(r, P) }], O = [];
    for (const [i, o] of bs.offer.entries()) {
      const R = clone(r); let e = { i, o, extra: 0 }; if (o.k === 'energy') { CL.giveEnergy(R, o.t); const L = CL.skillOpts(R, o.t); if (L.length) CL.unlockSkill(R, ...L[Math.floor(Math.random() * L.length)], o.t); e.extra = [...r.team, ...(r.bank || [])].some(m => B.hasType(P[m.id], o.t)) ? 0.015 : 0.003; } else CL.addBoost(R, o); // Energie: mit irgendeinem der offenen Skills, dazu wächst der Baum weiter (zählt kaum, wenn niemand den Typ hat)
      if (o.k === 'candy' && R.team[stark]) { const W = [...rang, ...(r.bank || []).map((m, b) => -1 - b)]; for (let n = 0; n < CL.candyN(r); n++) CL.at(R, W[n % W.length]).level++; } // reihum, erst das Team
      if (o.k === 'tm' && CL.canLearn(R, stark, P, o.move)) { if ((R.team[stark].moves || [null]).length < 2) CL.learn(R, stark, o.move, null, P); else CL.learn(R, stark, o.move, 1, P); }
      if (o.k === 'pin') e.extra = 0.012; if (o.k === 'share') e.extra = 0.012; if (o.k === 'lball') e.extra = 0.012; if (o.k === 'cross') e.extra = 0.006; if (o.k === 'ball') e.extra = 0.008; if (o.k === 'radar') e.extra = 0.01; if (o.k === 'helm') e.extra = 0.006; if (o.k === 'bonus') e.extra = 0.02; if (o.k === 'rball') e.extra = 0.025; // was Probekämpfe nicht zeigen
      O.push(e); L.push({ own: own(R, P) });
    }
    const q = await werte(x, L); O.forEach((o, i) => { o.v = q.res[i + 1].w + o.extra; }); const b = best(O), bn = { energy: 'die Energie', candy: 'die Sonderbonbons', pika: 'den Kugelblitz', tm: 'die TM ' + (b.o.move ? move(b.o.move) : ''), toxin: 'das Toxinrezept', share: 'den EP-Teiler', potion: (CL.stufeVon(b.o) === 5 ? 'die ' : 'den ') + B.TRANK[Math.max(0, CL.stufeVon(b.o) - 1)].n, cure: 'den Hyperheiler', ball: 'den Pokéball', radar: 'das Itemradar', power: 'Premium Power Pro', rball: 'Team Rockets Superball', helm: 'den Glückshelm', rainbow: 'den Regenbogenorden', bonus: 'die Bonuskarte', pin: 'den Schillerpin', lball: 'den Levelball', cross: 'das Wegekreuz' }[b.o.k];
    return { sel: '[data-boost="' + b.i + '"]', txt: 'Nimmt ' + bn, why: vergleich(q, b.i + 1, 0) };
  }

  async function ereignis(x) {
    const r = x.run, P = x.P, S = x.sicht, e = r.event, plan = x.merk, nuz = r.mode === 'nuzlocke', A = alle(r), weiter = { sel: '#clNext', txt: 'Weiter', why: '' };
    if (e.swap != null && (e.pick || e.berries)) return { sel: '[data-swap="1"]', txt: 'Tauscht das Item', why: '', quick: true }; // Rückfrage: beim Wählen schon verglichen
    if (e.type === 'choice') { // Urlauberin: das Event nehmen, das im Schnitt am meisten bringt
      const W = ['legend', 'safari', 'angeln', 'alph', 'fossil', 'plant', 'apri', 'schmiede', 'basis', 'tanz', 'daycare', 'trick', 'urzeit', 'shop', 'find', 'attack', 'berries', 'slot', 'wheel', 'rival', 'booster', 'wonder', 'trader', 'stone', 'rocket', 'weg', 'flunschlik'], i = W.indexOf(e.opts[0]) <= W.indexOf(e.opts[1]) ? 0 : 1;
      return { sel: '[data-evpick="' + i + '"]', txt: 'Wählt eins von zwei Events', why: 'Dieses Event bringt meistens mehr.' };
    }
    if (e.type === 'alph') {
      if (!e.b) return { sel: '#clAlGo', txt: 'Sieht sich das Steinbild an', why: 'Die Icognito helfen dem ganzen Team.' };
      if (e.wort || e.ende === 'zu') return weiter;
      if (e.ende) { const w = ['KRAFT', 'LEBEN', 'SCHUTZ', 'TEMPO', 'HEILUNG', 'WISSEN'].find(w => e.w.includes(w)); return { sel: '[data-alwort="' + w + '"]', txt: 'Wählt das Wort ' + w, why: 'Es hilft dem ganzen Team ' + AL.lang(e) + '.' }; }
      const i = AL.rat(e); return i == null ? null : { sel: '[data-alph="' + e.b[i] + '"]', txt: 'Schiebt das Steinbild zusammen', why: '', quick: true };
    }
    if (e.type === 'apri') return { sel: '#clApJa', txt: 'Nimmt den Auftrag vom Aprikoko-Hersteller an', why: 'Dafür gibt es die Beerentasche.' };
    if (e.type === 'angeln' && !e.leg) {
      if (!e.w) return { sel: '#clAnGo', txt: 'Geht angeln', why: 'Barschwa wird später zu Milotic.' }; if (e.ende) return weiter;
      return { sel: '[data-angel="' + AN.rat(e) + '"]', txt: 'Wirft die Angel aus', why: 'Das Feld passt zu allen Hinweisen.' };
    }
    if (e.type === 'tanz') return !e.f ? { sel: '#clTzGo', txt: 'Tanzt mit Pandir', why: 'Alle bekommen Erfahrung.' } : e.ende ? weiter : { sel: '[data-tanz="' + e.f[e.i] + '"]', txt: 'Tanzt die Schritte nach', why: '', quick: true };
    if (e.type === 'basis') {
      const nein = { sel: '#clNo', txt: 'Lässt die Geheimbasis, wie sie ist', why: 'Dort steht schon etwas Besseres.' };
      if (e.da) return weiter; if (e.fund && !e.w && BAS.rat(r, e.m) == null) return nein;
      if (!e.w) return { sel: '#clBaGo', txt: 'Geht in die Geheimbasis', why: '' };
      if (e.z != null) return { sel: '#clBaJa', txt: 'Tauscht ein Möbelstück aus', why: BAS.MOEBEL[e.m].d + '.', quick: true };
      if (e.m) { const p = BAS.rat(r, e.m); return p == null ? nein : { sel: '[data-baplatz="' + p + '"]', txt: 'Stellt es in die Höhle', why: '', quick: true }; }
      const k = BAS.RANG.find(k => e.w.includes(k) && BAS.rat(r, k) != null); return k ? { sel: '[data-bamoebel="' + k + '"]', txt: 'Nimmt das Möbelstück ' + BAS.MOEBEL[k].n, why: BAS.MOEBEL[k].d + '.' } : nein;
    }
    if (e.type === 'dig') {
      if (!e.T) return { sel: '#clDigGo', txt: 'Geht auf Expedition', why: 'Hinter der Wand stecken Energien und Sonderbonbons.' };
      if (e.ende && !(e.bon > 0)) return weiter;
      if (e.ende) { const t = (await sortiert(x, A))[0]; return { sel: '[data-digb="' + t.j + '"]', txt: name(x, t.m.id) + ' bekommt ein Sonderbonbon', why: 'Es ist das stärkste Pokémon.' }; }
      const b = GR.rat(e); if (!b) return null;
      return e.w !== b.w ? { sel: '[data-digw="' + b.w + '"]', txt: 'Nimmt ' + (b.w === 'hammer' ? 'den Hammer' : 'die Spitzhacke'), why: '', quick: true } : { sel: '[data-dig="' + b.i + '"]', txt: 'Schlägt auf die Wand', why: '', quick: true };
    }
    if (e.type === 'jirachi' && !e.wz) { // Wunsch, danach unten: Jirachi mitnehmen
      const w = e.w; if (!w) return { sel: '#clJiGo', txt: 'Wünscht sich etwas', why: 'Der Zufall entscheidet, was in Erfüllung geht.' };
      if (w.items) return { sel: '[data-jii]', txt: 'Wünscht sich ein Item', why: '', quick: true };
      if (w.L) { const n = t => A.filter(l => B.hasType(P[l[0].id], t)).length, i = w.L[1] && n(w.L[1]) > n(w.L[0]) ? 1 : 0; return { sel: '[data-jie="' + i + '"]', txt: 'Nimmt die Energie', why: 'Sie passt am besten zum Team.' }; }
      return weiter;
    }
    if (e.type === 'schmiede' && e.wer === 'gran') {
      if (e.ende) return weiter; if (e.t) return { sel: '[data-sm="schlag"]', txt: 'Schlägt mit dem Hammer zu', why: '', quick: true };
      const L = e.mit ? [e.mit] : Object.keys(r.bag || {}).filter(t => r.bag[t] > 0 && CL.typOffen(r, t)), n = t => A.filter(l => B.hasType(P[l[0].id], t)).length, t = L.sort((a, b) => n(b) - n(a))[0];
      return t ? { sel: '[data-smst="' + t + '"]', txt: 'Legt den ' + CL.STONES[t] + ' auf den Amboss', why: 'Die Energie passt am besten zum Team.' } : { sel: '#clNo', txt: 'Geht weiter', why: '' };
    }
    if (e.type === 'schmiede') { const i = (e.w || []).findIndex((t, i) => !e.ab[i] && r.bag[t] > 0); return i >= 0 ? { sel: '[data-smgib="' + i + '"]', txt: 'Gibt Zobiris den ' + CL.STONES[e.w[i]], why: 'Dafür gibt es eine Energie.' } : e.ab && e.ab.some(Boolean) ? weiter : { sel: '#clNo', txt: 'Geht weiter', why: 'Kein passender Stein im Beutel.' }; }
    if (e.type === 'hain') { const z = r.beg ? r.beg.z : 0, n = nuz ? 3 : r.team.length + 1; if (!r.beg || z >= CL.HAIN_N) return null; return z < n ? { sel: '#clHainR', txt: 'Rüttelt am Baum', why: 'Mit etwas Glück fällt eine Beere herunter.', quick: z > 0 } : { sel: '#clHainWeg', txt: 'Hört auf zu rütteln', why: 'Mehr Gegner wären zu gefährlich.' }; }
    if (e.type === 'urzeit' && e.lohn) return { sel: '#clUrLohn', txt: 'Nimmt den neuen Skill', why: '' };
    if (e.type === 'urzeit') { const n = t => A.filter(l => B.hasType(P[l[0].id], t)).length, k = n('Water') > n('Fire') ? 'kyogre' : 'groudon'; return nuz && r.team.length < 3 ? { sel: '#clUrWeg', txt: 'Hält sich aus dem Streit heraus', why: 'Der Kampf wäre jetzt zu gefährlich.' } : { sel: '[data-urzeit="' + k + '"]', txt: 'Hilft ' + (k === 'kyogre' ? 'Kyogre' : 'Groudon'), why: 'Das Wetter danach passt besser zum Team.' }; }
    if (e.type === 'trick') { const b = r.beg; if (!b || b.team) return null; const zu = [0, 1, 2].filter(i => !b.auf.includes(i)), i = b.raum === 2 || !zu.includes(b.tipp) ? zu[0] : b.tipp; return nuz && r.team.length < 2 && b.raum < 2 ? { sel: '#clTrickWeg', txt: 'Verlässt das Trickhaus', why: 'Ein Kampf wäre jetzt zu gefährlich.' } : { sel: '[data-trick="' + i + '"]', txt: 'Öffnet eine Tür', why: b.raum === 2 ? 'Hinter jeder liegt ein Schatz.' : 'Der Trickmeister sagt öfter die Wahrheit, als er schwindelt.' }; }
    if (e.type === 'kammer') { const m = r.beg && r.regi && r.regi[r.beg.regi] && r.regi[r.beg.regi].m, i = m ? [...m].findIndex((q, j) => q !== r.beg.an[j]) : -1; if (!m) return null; return i < 0 ? { sel: '#clKamGo', txt: 'Öffnet die Kammer', why: 'Das ist das Muster von der Platte.' } : { sel: '[data-kam="' + i + '"]', txt: 'Drückt das Muster', why: 'So stand es auf der Platte.', quick: true }; }
    if (e.type === 'weg') return !r.beg ? null : S.nass ? { sel: '#clWegNass', txt: 'Gießt die Bäume', why: 'Mit einer Wasser-Attacke kommt man ohne Kampf vorbei.' } : { sel: '#clWegGo', txt: 'Schlägt sich durch', why: 'Ohne Wasser-Attacke bleibt nur der Kampf.' };
    if (e.type === 'plant') return e.t ? { ...weiter, txt: e.t2 ? 'Nimmt beide Energien mit' : 'Nimmt die Energie mit', min: e.t2 ? 3400 : 2600, eilig: true } : { sel: '#clPlant', txt: 'Schaltet im Kraftwerk den Strom ein', why: 'Dort wartet eine Energie für den Skilltree.' };
    if (e.type === 'booster') return { sel: '#clBoosterOpen', txt: e.pk ? e.pk === 'gold' ? 'Öffnet den Premium-Booster' : 'Öffnet das Booster' : 'Öffnet das gefundene Booster', why: 'Eine Karte mehr zur Auswahl schadet nie.' };
    if (e.ei) return (r.bank || []).length < CL.maxBank(r) ? { sel: '#clEiGo', txt: 'Nimmt das Ei mit', why: 'Im Pokéball ist Platz, und es schlüpft etwas Seltenes.' } : { sel: '#clNo', txt: 'Lässt das Ei liegen', why: 'Der Pokéball ist voll.' };
    if (e.type === 'egg' && !e.auf) return e.leg ? { sel: '#clEiAuf', txt: 'Sieht nach dem Ei', why: '' } : weiter;
    if (e.type === 'safari') {
      if (!e.mons) return null; if (!e.ende) return { sel: '#clSafGo', txt: 'Geht in die Safari-Zone', why: 'Eins der gefangenen Pokémon darf mitkommen.' };
      const L = CL.safariDa(e); if (!L.length) return weiter; if (plan.saf !== r.wins) { // das stärkste der gefangenen
        const st = await staerken(x, L.map(i => ({ ...e.mons[i], moves: [null, e.mons[i].mv].filter((m, j) => !j || m), animatic: e.mons[i].ani }))), b = L[st.indexOf(Math.max(...st))]; plan.saf = r.wins; if (b !== e.wahl) return { sel: '[data-saf="' + b + '"]', txt: 'Vergleicht die gefangenen Pokémon', why: name(x, e.mons[b].id) + ' ist das stärkste.', quick: true }; }
    }
    if (e.type === 'fossil' && !e.leg) { if (e.k != null) return { sel: '#clFoGo', txt: 'Macht im Fossil-Labor weiter', why: '' }; return { sel: '[data-fo]', txt: 'Erweckt ein Fossil', why: 'Ein Urzeit-Pokémon gibt es nur hier.' }; }
    if (e.type === 'legend' || e.type === 'snatch' || e.type === 'egg' || e.type === 'jirachi' || e.type === 'fossil' || e.type === 'safari' || e.type === 'angeln') { // auch die Beute des Superballs und das Pokémon aus dem Ei
      const o = e.leg; if (!o) return null; if (e.type !== 'legend' && !P[o.id]) return weiter;
      const nm = name(x, o.id), nein = { sel: '#clNo', txt: 'Lässt ' + nm + ' ziehen', why: 'Es macht das Team in den Probekämpfen nicht stärker.' }, ja = why => ({ sel: '[data-pick="0"]', txt: 'Nimmt ' + nm + ' mit', why });
      if (r.team.length < CL.MAX_TEAM) return ja('Im Team ist noch Platz.');
      if ((r.bank || []).length < CL.maxBank(r)) { const w = (await sortiert(x, r.team.map((m, j) => [m, j]))).pop(); plan.ziel = { id: o.id, rel: w.j }; const R = clone(r); CL.takeLegend(R); CL.applyPick(R, o, w.j); const q = await werte(x, [{ own: own(r, P) }, { own: own(R, P) }]); if (q.res[1].w > q.res[0].w) return ja(vergleich(q, 1, 0)); plan.ziel = { id: o.id, bank: true }; return ja('Als Reserve für den Pokéball.'); }
      const w = (await sortiert(x, r.team.map((m, j) => [m, j]))).pop(), R = clone(r); CL.takeLegend(R); CL.applyPick(R, o, w.j);
      const q = await werte(x, [{ own: own(r, P) }, { own: own(R, P) }]); if (q.res[1].w <= q.res[0].w + 0.01) return nein;
      plan.ziel = { id: o.id, rel: w.j }; return ja(vergleich(q, 1, 0));
    }
    if (e.type === 'berries') { // stärkste Pokémon ohne Beere zuerst
      if (e.berries && e.berries.every((k, i) => (e.given || [])[i])) return weiter;
      const T = (await sortiert(x, A.filter(l => CL.berryFree(r, l[1])))), bk = (e.berries || [])[e.sel || 0], frei = t => !CL.heldFor(r, t.j, bk), t = T.find(t => t.j >= 0 && frei(t)) || T.find(frei); if (!t && e.berries && CL.tascheFrei(r) > 0) return { sel: '[data-intasche]', txt: 'Steckt die ' + CL.ITEMS[bk].n + ' in die Beerentasche', why: 'Auf den Beerenplätzen ist nichts mehr frei.' }; if (!t || !e.berries) return { sel: '#clNo', txt: 'Lässt den Rest hängen', why: 'Auf den Beerenplätzen ist nichts mehr frei.' };
      return { sel: '[data-beer="' + t.j + '"]', txt: 'Gibt ' + name(x, t.m.id) + ' ' + CL.ITEMS[e.berries[e.sel || 0]].n, why: 'Das stärkste Pokémon mit freiem Beerenplatz.', quick: (e.given || []).some(Boolean) };
    }
    if (e.type === 'trader') {
      const o = e.offer; if (!o || !r.team[o.give]) return weiter;
      const R = clone(r); CL.acceptTrade(R, o); const q = await werte(x, [{ own: own(r, P) }, { own: own(R, P) }]), ja = q.res[1].w > q.res[0].w + 0.01;
      return { sel: ja ? '#clYes' : '#clNo', txt: ja ? 'Tauscht ' + name(x, r.team[o.give].id) + ' gegen ' + name(x, o.get) : 'Lehnt den Tausch ab', why: ja ? vergleich(q, 1, 0) : 'Mit ' + name(x, o.get) + ' wäre das Team nicht stärker (' + pct(q.res[1].win) + ' statt ' + pct(q.res[0].win) + ').' };
    }
    if (e.type === 'attack') {
      if (S.learn != null) { const i = plan.lernI === 0 || plan.lernI === 1 ? plan.lernI : 1, m = CL.at(r, S.learn); return { sel: '[data-repl="' + i + '"]', txt: name(x, m.id) + ' vergisst ' + (m.moves[i] ? move(m.moves[i]) : 'die eigene Attacke'), why: '', quick: true }; }
      const b = await lernen(x, e.move, r.team.map((m, j) => j).filter(j => CL.canLearn(r, j, P, e.move)));
      if (b.j == null) return { sel: '#clNo', txt: 'Lehnt ' + move(e.move) + ' ab', why: 'Bei keiner Karte macht die Attacke das Team stärker.' };
      plan.lernI = b.i; return { sel: '[data-learn="' + b.j + '"]', txt: name(x, r.team[b.j].id) + ' lernt ' + move(e.move), why: vergleich(b.q, b.n, 0) };
    }
    if (e.type === 'wonder') {
      if (e.result) return { ...weiter, txt: 'Freut sich über ' + name(x, e.result.id) };
      if (!r.team.length) return { sel: '#clNo', txt: 'Lehnt ab', why: '' };
      const w = (await sortiert(x, r.team.map((m, j) => [m, j]))).pop(), ids = new Set(A.map(l => l[0].id)), pool = x.ranked.filter(c => !ids.has(c.id)); if (!pool.length) return { sel: '#clNo', txt: 'Lehnt ab', why: '' };
      const lists = Array.from({ length: 12 }, () => { const R = clone(r), c = CL.pickSelten(pool, Math.random, r); R.team[w.j] = { id: c.id, level: w.m.level, moves: [null] }; return own(R, P); });
      const q = await werte(x, [{ own: own(r, P) }, { lists }], { min: 8 }), ja = q.res[1].w > q.res[0].w + 0.01;
      return ja ? { sel: '[data-wonder="' + w.j + '"]', txt: 'Gibt ' + name(x, w.m.id) + ' in den Wundertausch', why: 'Eine zufällige Karte wäre im Schnitt besser: ' + vergleich(q, 1, 0) } : { sel: '#clNo', txt: 'Lehnt den Wundertausch ab', why: 'Eine zufällige Karte wäre im Schnitt nicht besser als die schwächste im Team.' };
    }
    if (e.type === 'slot') { // Glücksautomat: schwächste Karte im Team hinein, dann alle Drehungen nutzen
      const n = CL.slotN(r) - (e.n || 0), min = e.spin ? e.spin.win === 'jackpot' ? 28500 : e.spin.win ? 9000 : 4800 : 0, eilig = true; // so lange laufen Walzen und Gewinn-Auftritt; auf Tempo ×2 ohne Animation
      if (e.ask) { const R = clone(r); CL.slotSwap(R, true); const q = await werte(x, [{ own: own(r, P) }, { own: own(R, P) }]), ja = q.res[1].w > q.res[0].w; return { sel: '[data-swap="' + (ja ? 1 : 0) + '"]', txt: ja ? 'Tauscht: ' + CL.ITEMS[e.spin.item].n + ' statt ' + CL.ITEMS[e.ask].n : 'Behält ' + CL.ITEMS[e.ask].n, why: ja ? vergleich(q, 1, 0) : 'Das alte Item hilft mehr.', min, eilig }; }
      if (e.tm) { const j = CL.idxOf(r, e.card), b = await lernen(x, e.tm, [j]); return { sel: '[data-slotrepl="' + (b && b.j != null && b.i != null ? b.i : -1) + '"]', txt: b && b.j != null ? name(x, e.card) + ' lernt ' + move(e.tm) : 'Lehnt ' + move(e.tm) + ' ab', why: '', min, eilig }; }
      if (e.pack) return { sel: '#clSlotPack', txt: e.pack === 'gold' ? 'Öffnet den Premium-Booster' : 'Öffnet das Booster', why: '', quick: true, min, eilig };
      if (n <= 0) return { ...weiter, min, eilig };
      if (A.length < 3) return { sel: '#clNo', txt: 'Lässt den Glücksautomaten stehen', why: 'Mit nur ' + A.length + (A.length === 1 ? ' Karte' : ' Karten') + ' wäre eine zerrissene Karte zu schlimm.', min, eilig };
      if (e.card && !e.wahl) return { sel: '[data-lever]', txt: 'Zieht den Hebel (noch ' + n + '-mal)', why: 'Fast alle Symbole helfen.', quick: true, min, eilig };
      if (e.spin && !e.wahl) return { sel: '#clSlotCard', txt: 'Steckt eine andere Karte ein', why: '', quick: true, min, eilig };
      const w = (await sortiert(x, r.team.map((m, j) => [m, j]))).pop(); if (!w) return { sel: '#clNo', txt: 'Hört auf', why: '' };
      return { sel: '[data-slot="' + w.j + '"]', txt: 'Steckt ' + name(x, w.m.id) + ' in den Glücksautomaten', why: 'Fast alle Symbole helfen, eins zerreißt die Karte. Deshalb die schwächste.' };
    }
    if (e.type === 'wheel') {
      const min = 8600, eilig = true; // so lange laufen Rad und Auftritt; auf Tempo ×2 ohne Animation
      if (e.spin && e.spin.ask) { // gewonnenes Item gegen das alte?
        const l = A.find(l => l[0].id === e.spin.id); if (!l) return { sel: '[data-swap="0"]', txt: 'Behält das alte Item', why: '', min, eilig };
        const R = clone(r); CL.putItem(CL.at(R, l[1]), e.spin.item, R); const q = await werte(x, [{ own: own(r, P) }, { own: own(R, P) }]), ja = q.res[1].w > q.res[0].w;
        return { sel: '[data-swap="' + (ja ? 1 : 0) + '"]', txt: ja ? 'Tauscht: ' + CL.ITEMS[e.spin.item].n + ' statt ' + CL.ITEMS[e.spin.ask].n : 'Behält ' + CL.ITEMS[e.spin.ask].n, why: ja ? vergleich(q, 1, 0) : 'Das alte Item hilft mehr.', min, eilig };
      }
      if (e.spin && e.spin.res === 'x2' && A.some(l => l[0].id === e.card)) return { sel: '[data-dreh]', txt: 'Dreht nochmal, alles zählt ×' + e.mal, why: '', min, eilig };
      if (e.spin && e.spin.res !== 'x2') return { ...weiter, min, eilig };
      if (e.card && !e.spin) return { sel: '[data-dreh]', txt: 'Dreht das Glücksrad', why: '', quick: true };
      if (A.length < 3 && !e.spin) return { sel: '#clNo', txt: 'Dreht nicht am Glücksrad', why: 'Mit nur ' + A.length + (A.length === 1 ? ' Karte' : ' Karten') + ' ist der Totenkopf zu riskant.' };
      const w = (await sortiert(x, A)).pop();
      return { sel: '[data-wheel="' + w.j + '"]', txt: 'Setzt ' + name(x, w.m.id) + ' aufs Glücksrad', why: '6 von 14 Feldern bringen Level, 4 eine Energie, eins ein Ei, eins verdoppelt, eins ist der Totenkopf. Deshalb die schwächste Karte.' };
    }
    if (e.type === 'shop' || e.type === 'find') {
      if (e.type === 'find' && e.bon > 0) { const t = (await sortiert(x, A))[0]; return { sel: '[data-digb="' + t.j + '"]', txt: name(x, t.m.id) + ' bekommt ein Sonderbonbon', why: 'Es ist das stärkste Pokémon.' }; }
      if (e.type === 'find' && e.ende) return { ...weiter, txt: 'Steckt den Fund ein' };
      const traeger = async k => { const T = (await sortiert(x, r.team.map((m, j) => [m, j]))), frei = T.filter(t => !CL.heldFor(r, t.j, k)); return (frei.length ? frei : T).slice(0, 2).map(t => t.j); };
      const mit = (k, j) => { const R = clone(r); CL.putItem(CL.at(R, j), k, R); return { own: own(R, P) }; };
      if (CL.apriPick(r)) return { sel: '[data-inauf]', txt: 'Legt die ' + CL.ITEMS[e.pick].n + ' in den Auftrag', why: 'Der Aprikoko-Hersteller braucht sie.' };
      if (e.pick) {
        const js = plan.item === e.pick && plan.itemJ != null && r.team[plan.itemJ] ? [plan.itemJ] : await traeger(e.pick), q = await werte(x, [{ own: own(r, P) }, ...js.map(j => mit(e.pick, j))]), i = js.length > 1 && q.res[2].w > q.res[1].w ? 1 : 0, j = js[i];
        if ((e.rocket || e.found || e.type === 'find') && CL.heldFor(r, j, e.pick) && q.res[i + 1].w < q.res[0].w) return { sel: '#clNo', txt: e.found === 'erbe' ? 'Wirft ' + CL.ITEMS[e.pick].n + ' weg' : 'Lässt das Item liegen', why: 'Alle Karten tragen schon etwas Besseres.' };
        return { sel: '[data-buy="' + j + '"]', txt: name(x, r.team[j].id) + ' trägt: ' + CL.ITEMS[e.pick].n, why: vergleich(q, i + 1, 0), quick: plan.item === e.pick };
      }
      const O = [], L = [{ own: own(r, P) }];
      for (const k of e.items || []) { if (CL.ITEMS[k].life) { O.push({ k, fest: 0.035 + 0.03 * r.losses }); continue; } for (const j of await traeger(k)) { O.push({ k, j, n: L.length, extra: k === 'luckyegg' ? 0.012 : 0 }); L.push(mit(k, j)); } }
      const q = await werte(x, L, { ms: 2400 }); for (const o of O) o.v = o.fest != null ? o.fest : q.res[o.n].w - q.res[0].w + o.extra; const b = best(O);
      if (b.v < -0.01) return { sel: '#clNo', txt: 'Nimmt nichts', why: 'Kein Item hilft dem Team weiter.' };
      plan.item = b.k; plan.itemJ = b.j; return { sel: '[data-item="' + b.k + '"]', txt: 'Nimmt im Pokémon-Center: ' + CL.ITEMS[b.k].n, why: b.fest != null ? 'Ein Leben mehr verlängert den ganzen Run.' : 'Für ' + name(x, r.team[b.j].id) + '. ' + vergleich(q, b.n, 0) };
    }
    if (e.type === 'daycare') {
      if (e.gone) return weiter;
      const B2 = A.filter(l => l[1] < 0);
      if (B2.length) { const t = (await sortiert(x, B2))[0]; return { sel: '[data-care="' + t.j + '"]', txt: 'Gibt ' + name(x, t.m.id) + ' in die Pension', why: 'Die Karte sitzt sonst nur im Pokéball und kommt stärker zurück.' }; }
      if (r.team.length >= 4) {
        const w = (await sortiert(x, r.team.map((m, j) => [m, j]))).pop(), q = await werte(x, [{ own: own(r, P) }, { own: own(r, P, r.team.filter((m, j) => j !== w.j)) }]);
        if (q.res[1].win >= q.res[0].win - 0.1 && q.res[1].win >= 0.5 && CL.careOk(r, w.j)) return { sel: '[data-care="' + w.j + '"]', txt: 'Gibt ' + name(x, w.m.id) + ' in die Pension', why: 'Auch ohne diese Karte: ' + vergleich(q, 1, 0) + '.' };
      }
      return { sel: '#clNo', txt: 'Gibt niemanden in die Pension', why: 'Das Team braucht gerade jede Karte.' };
    }
    if (e.type === 'rival' || e.type === 'rocket') {
      const riv = e.type === 'rival', T = await sortiert(x, A), q = await werte(x, [{ own: own(r, P, T.slice(0, (e.team || []).length || 2).map(t => t.m)) }], { art: e.type, max: 16, min: 6 }), p = q.res[0].win, ab = nuz ? 0.8 : riv ? 0.4 : 0.35;
      const wer = riv ? CL.rivalOf(e.tr).n : 'Team Rocket', beute = !riv && e.loot && CL.lootThere(r, e.loot);
      if (p >= ab || (!riv && !nuz && !beute)) return { sel: riv ? '#clRivalGo' : '#clRocketGo', txt: 'Kämpft gegen ' + wer, why: 'Geschätzte Siegchance: ' + pct(p) + (nuz ? '' : '. Eine Niederlage kostet hier kein Leben.') };
      return { sel: beute ? '#clRocketGive' : '#clNo', txt: riv ? 'Lehnt die Herausforderung ab' : beute ? 'Gibt die Beute her' : 'Läuft weg', why: 'Geschätzte Siegchance nur ' + pct(p) + '.' };
    }
    if (e.type === 'stone') return { ...weiter, txt: 'Steckt den ' + (CL.STONES[e.stone] || 'Stein') + ' ein' };
    if (e.type === 'flunschlik') return { ...weiter, txt: e.lost && e.lost.id ? 'Verabschiedet sich von ' + name(x, e.lost.id) : 'Weiter', why: 'Dagegen kann auch die KI nichts tun.' };
    return weiter;
  }
  // Trainerwahl: mit jedem freien Trainer mehrere Starts durchspielen und die Teams kämpfen lassen, die 4 besten noch einmal genauer.
  // Fähigkeiten, die nicht im Kampf wirken, bekommen einen festen Bonus
  const TR_PLUS = { angler: 0.05, flo: 0.03, breeder: 0.03, giovanni: 0.03, tourist: 0.03, oak: 0.03, collector: 0.02 };
  function startTeam(x, k, mode) {
    const R = CL.newRun(mode, k), rang = new Map(x.ranked.map(c => [c.id, c.rank]));
    for (let i = 0; i < 9 && R.team.length < 4; i++) {
      if (!R.start) { R.phase = 'pick'; R.stage = 1 + R.team.length; } R.offer = null; CL.makeOffer(R, x.ranked, Math.random);
      if (R.start && R.start.all) { CL.applyPick(R, R.offer[0]); continue; }
      const o = best(R.offer.map(o => { const m = CL.trainerMods(R, x.P[o.id], -1); return { o, v: (rang.get(o.id) || 0) + (Object.keys(m).length ? 0.1 : 0) }; })).o; CL.applyPick(R, o);
    }
    return own(R, x.P);
  }
  async function trainerwahl(x) {
    const n = x.sicht.neu, zu = new Set(n.zu || []), ks = Object.keys(CL.TRAINERS).filter(k => !zu.has(k) && CL.startCount(k, x.ranked) >= 3); if (!ks.length) return null;
    if (ks.length === 1) return { k: ks[0], why: 'Der einzige freigeschaltete Trainer.' };
    const P = { ...x.P }; for (const t in CL.TRAINERS) for (const c of CL.trainerCards(t)) if (!P[c.id]) P[c.id] = c;
    const y = { ...x, P, run: { ...CL.newRun(n.mode), stage: 3 }, merk: {} };
    const runde = async (ks, o) => { const q = await werte(y, ks.map(k => ({ lists: Array.from({ length: o.max }, () => startTeam(y, k, n.mode)) })), o); y.merk = {}; return ks.map((k, i) => ({ k, win: q.res[i].win, v: q.res[i].w + (TR_PLUS[k] || 0) })).sort((a, b) => b.v - a.v); };
    const T = await runde(ks, { min: 4, max: 6, ms: 2500 }), b = (await runde(T.slice(0, 4).map(t => t.k), { min: 8, max: 14, ms: 2000 }))[0];
    return { k: b.k, why: 'Bester Start von ' + ks.length + ' freien Trainern: gewinnt ' + pct(b.win) + ' der Probekämpfe.' };
  }

  const api = { rechne, entscheide, trainerwahl, kampf, own };
  if (node) { module.exports = api; return; }
  root.KI = api;
  if (typeof document === 'undefined') return; // Hintergrund-Rechner

  // ---------- Teil 2: Taktgeber ----------
  // Ablauf je Schritt: Lage lesen → denken → Knopf markieren → kurz warten → drücken. Der KI-Knopf schaltet an und aus. Kämpfe laufen von selbst weiter
  const $ = id => document.getElementById(id);
  const K = { an: false, plan: null, key: '', tok: 0, denkt: false, rest: 0, letzt: 0, gleich: 0, eigen: false, merk: {}, to: 0, wake: null };
  let A = null, W = null, wId = 0; const wWarte = new Map();
  function worker() { // Hintergrund-Rechner; geht das nicht, rechnet die Seite selbst
    if (W !== null) return W;
    try {
      W = new Worker('ki-worker.js?v=2'); const src = n => [...document.scripts].map(s => s.src).find(s => new RegExp('/' + n + '\\.js(\\?|$)').test(s));
      W.postMessage({ load: ['orden', 'fit', 'typen', 'turm', 'johto', 'farm', 'anne', 'arenas', 'alter', 'schwaechen', 'skills', 'neue-attacken', 'trio', 'lati', 'urzeit', 'battle', 'evo', 'liga', 'legende', 'skilltree', 'grabung', 'schmiede', 'alph', 'basis', 'tanz', 'fossil', 'fossil-daten', 'auftrag', 'safari', 'angeln', 'cardlocke', 'ki'].map(src) });
      W.onmessage = e => { const f = wWarte.get(e.data.id); wWarte.delete(e.data.id); f && f.ok(e.data.res); };
      W.onerror = () => { W = false; for (const f of wWarte.values()) f.ok(rechne({ ...f.job, min: 2, max: 4, ms: 300 })); wWarte.clear(); };
    } catch (e) { W = false; }
    return W;
  }
  const auftrag = job => new Promise(ok => { const w = worker(); if (!w) return setTimeout(() => ok(rechne({ ...job, min: 2, max: 4, ms: 300 })), 0); const id = ++wId; wWarte.set(id, { ok, job }); w.postMessage({ id, job }); });

  const lage = () => { const r = A.run, S = A.sicht; if (!r) return 'kein'; const e = r.event;
    return JSON.stringify([r.phase, r.stage, r.wins, r.beg && [r.beg.z, r.beg.raum, r.beg.auf, r.beg.T, r.beg.an], r.losses, r.team, r.bank, r.bag, r.offer && r.offer.map(o => o.id), r.rerolls, r.start, e && [e.type, e.opts, e.offer, e.move, e.result, e.spin, e.items, e.pick, e.gone, e.stone, e.lost, e.t, e.leg, e.berries, e.sel, e.given, e.swap, e.ask, e.pack, e.card, e.n, e.tm, e.wahl, e.tr, !!e.team, e.k, e.w, e.bon, e.ende, e.T, e.k != null && e.s, !!e.mons, e.i], r.auf, r.taNeu, r.beeren, r.boost && [r.boost.candy, r.boost.tm, r.boost.offer, !!r.boost.zwei], r.arenaChoice, r.fusion && r.fusion.id, r.skill, [r.geist, r.rival, r.rocket, r.gym].map(g => g && g.pick), (r.learnQ || []).length, S]); };
  const PAUSE = { 1: 2000, 1.5: 1200, 2: 600 }; // so lange ist die Wahl vor dem Drücken zu sehen, je nach Tempo ×1/×1,5/×2
  const wartezeit = p => Math.max(p.eilig && A.tempo === 2 ? 0 : p.min || 0, (PAUSE[A.tempo] || 1200) * (p.quick ? 0.45 : 1));
  const wahlDran = () => { const r = A.run; return (!r || r.phase === 'over') && !A.sicht.neu; }; // Normal oder Nuzlocke wählt der Mensch

  function marke(el) { document.querySelectorAll('.kiPick').forEach(x => x !== el && x.classList.remove('kiPick')); if (el && !el.classList.contains('kiPick')) { el.classList.add('kiPick'); el.scrollIntoView({ block: 'nearest' }); } }
  const knopf = p => { for (const id of p.open ? ['clSheet', 'clParty'] : p.skt ? ['clSkt'] : ['clPop', 'clParty', 'clSheet', 'clKam']) { const el = $(id).querySelector(p.sel); if (el) return el; } return null; };
  const licht = () => { const b = $('kiBtn'); b.classList.toggle('on', K.an); b.classList.toggle('denkt', K.an && K.denkt); b.setAttribute('aria-pressed', String(K.an)); b.setAttribute('aria-label', K.an ? 'KI spielt, antippen und selbst weiterspielen' : 'KI spielen lassen'); };

  async function denke(tok) {
    K.denkt = true; let p = null;
    try {
      const x = { run: A.run && clone(A.run), P: A.P, ranked: A.ranked, rechne: auftrag, sicht: A.sicht, merk: K.merk }, n = x.sicht.neu;
      if (n) { // Trainerwahl
        if (!n.tr) n.k = await trainerwahl(x);
        p = n.tr ? { sel: '#clTrGo', txt: 'Startet den Run mit ' + CL.TRAINERS[n.tr].n, why: '' } : n.k ? { sel: '[data-tr="' + n.k.k + '"]', txt: 'Wählt den Trainer ' + CL.TRAINERS[n.k.k].n, why: n.k.why } : { sel: '#clTrGo', txt: 'Startet ohne Trainer', why: '' };
      } else p = await entscheide(x);
    } catch (e) { console.error('KI', e); }
    if (tok !== K.tok || !K.an) return; // Lage hat sich inzwischen geändert
    K.denkt = false; if (!p) return haenger();
    K.plan = p; K.rest = wartezeit(p); K.letzt = performance.now(); if (p.open) { K.eigen = true; A.fenster(p.open); } if (p.skt) A.skt(p.skt);
  }
  function haenger() { ende(); A.melde('Hier kommt die KI nicht weiter. Du bist dran.', ''); }
  async function wach(an) { try { if (an && !K.wake) K.wake = await navigator.wakeLock?.request('screen') || null; else if (!an && K.wake) { const w = K.wake; K.wake = null; await w.release(); } } catch (e) { K.wake = null; } } // Bildschirm bleibt beim Zuschauen an

  function drueck() {
    const p = K.plan, el = knopf(p); if (!el || el.disabled) { K.key = ''; K.plan = null; if (++K.gleich > 4) haenger(); return; }
    const vor = lage(), zu = K.eigen; if (!p.quick && p.sel !== '#clNext') A.melde('KI: ' + p.txt, p.why);
    K.plan = null; K.key = ''; K.tok++; marke(null); el.dataset.now = '1'; el.click(); // now: Karte direkt nehmen statt erst ihre Werte zeigen
    if (zu && A.sicht.swap == null) { K.eigen = false; A.fenster(null); }
    K.gleich = !A.kampf && lage() === vor ? K.gleich + 1 : 0; if (K.gleich > 4) haenger();
  }
  function ruhe() { if (K.plan || K.denkt) K.tok++; K.plan = null; K.key = ''; K.denkt = false; marke(null); }
  function takt() {
    if (!K.an) return; if (!A.da) return ende();
    const now = performance.now(), dt = Math.min(400, now - K.letzt); K.letzt = now; if (document.hidden) return;
    if (A.kampf) { K.eigen = false; ruhe(); return licht(); }
    if (wahlDran() || !A.bereit || $('clPop').hidden) { ruhe(); return licht(); }
    if (A.sheet && !K.eigen) return licht(); // der Mensch schaut gerade etwas nach
    if (!A.sheet) { if (K.eigen && K.plan && K.plan.open) return ende(); K.eigen = false; } // Mensch hat das Fenster der KI geschlossen: er übernimmt
    const key = lage();
    if (key !== K.key) { K.key = key; K.plan = null; K.tok++; marke(null); denke(K.tok); }
    if (K.plan) { marke(knopf(K.plan)); if (!A.packt) K.rest -= dt; if (K.rest <= 0) drueck(); }
    licht();
  }
  function start() { if (K.an) return; Object.assign(K, { an: true, plan: null, key: '', denkt: false, eigen: false, merk: {}, gleich: 0, letzt: performance.now() }); K.tok++; worker(); clearInterval(K.to); K.to = setInterval(takt, 100); wach(true); takt(); licht(); }
  function ende() { if (!K.an) return; const zu = K.eigen; K.an = K.denkt = K.eigen = false; K.plan = null; clearInterval(K.to); K.tok++; marke(null); wach(false); licht(); if (zu && A.sheet) A.fenster(null); }
  function init(a) {
    A = a; licht();
    $('kiBtn').onclick = e => { e.stopPropagation(); K.an ? ende() : start(); };
    // Tippt der Mensch ins Pop-up, während die KI spielt, übernimmt er: Der erste Tipp schaltet sie nur aus, damit nichts aus Versehen gewählt wird
    $('clPop').addEventListener('click', e => { if (!K.an || !e.isTrusted || wahlDran() || e.target.closest('[data-exit]')) return; e.stopPropagation(); e.preventDefault(); ende(); }, true);
    document.addEventListener('visibilitychange', () => { if (K.an && !document.hidden) { K.wake = null; wach(true); } });
  }
  Object.assign(api, { init, start, ende, _K: K }); Object.defineProperty(api, 'an', { get: () => K.an });
})(typeof self !== 'undefined' ? self : this);
