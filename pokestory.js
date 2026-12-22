// Pokestory: Erzählregie. Reine Spiellogik ohne Oberfläche.
// Ein Kapitel hat Konflikt, Figuren mit Geheimnis (w1/w2) und Ort. Die Regie wählt je Schritt eine passende Szene.
// Szenen stehen als Text in ps-kapitel1.js, ps-kapitel2.js und ps-szenen.js (Format siehe parse()).
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  if (node) { require('./ps-wesen.js'); require('./ps-daten.js'); require('./ps-kapitel1.js'); require('./ps-kapitel2.js'); require('./ps-szenen.js'); }
  const WESEN = root.PS_WESEN, D = root.PS_DATEN;
  const MAX_TEAM = 6;

  // ---------- Szenen einlesen ----------
  // # id a=1 if=w1,spur2 wo=d img=P th=lo w=2   Kopf (Art = Teil vor dem Punkt)
  // @ziel Aufgabe                                neue Aufgabe
  // Text, Leerzeile = Absatz                     {A} {A.er} {W} {P.tut} {O} … Platzhalter, {x|y|z} Varianten
  // > <Bedingung> Antwort                        „>?“ = Wagnis: 1. Ergebnis gelingt, 2. misslingt
  // : Ergebnis [Wirkungen]
  // ~A du etwas getan hast                       Figur merkt sich das (~W: Erinnerung des Partners)
  function parse(raw) {
    const out = []; let s = null, o = null, neu = true;
    for (const z of raw.split('\n')) {
      const l = z.trim();
      if (l.startsWith('# ')) {
        const [id, ...kv] = l.slice(2).split(/\s+/);
        s = { id, k: id.split('.')[0], a: 0, w: 1, if: [], wo: '', img: '', th: '', t: [], o: [] };
        for (const x of kv) { const i = x.indexOf('='), k = x.slice(0, i), v = x.slice(i + 1); s[k] = k === 'if' ? v.split(',') : k === 'a' || k === 'w' ? +v : v; }
        out.push(s); o = null; neu = true;
      } else if (!s || l.startsWith('//')) continue;
      else if (l.startsWith('@ziel ')) s.ziel = l.slice(6);
      else if (/^>\??\s/.test(l)) {
        const m = /^>(\??)\s+(?:<([^>]*)>\s*)?(.+)$/.exec(l);
        o = { l: m[3], need: m[2] ? m[2].split(',') : [], risk: !!m[1], r: [] }; s.o.push(o);
      } else if (l.startsWith(': ')) {
        const m = /^(.*?)(?:\s*\[([^\[\]]*)\])?$/.exec(l.slice(2));
        o.r.push({ t: m[1].trim(), e: m[2] ? m[2].trim().split(/\s+/) : [], m: [] });
      } else if (/^~[AVGHW] /.test(l)) o.r[o.r.length - 1].m.push({ wer: l[1], t: l.slice(3) });
      else if (!l) neu = true;
      else if (neu) { s.t.push(l); neu = false; } else s.t[s.t.length - 1] += ' ' + l;
    }
    return out;
  }
  const SZENEN = (root.PS_ROH || []).flatMap(parse), NACH_ID = Object.fromEntries(SZENEN.map(s => [s.id, s]));
  const NACH_ART = {}; for (const s of SZENEN) (NACH_ART[s.k] = NACH_ART[s.k] || []).push(s);

  // ---------- Hilfen ----------
  const eins = (a, r) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  function einsNeu(st, a, r) { // kurze Bausteine: die zuletzt benutzten meiden
    const z = st.zul || (st.zul = []), l = a.filter(x => !z.includes(x)), x = eins(l.length ? l : a, r);
    z.push(x); if (z.length > 22) z.shift(); return x;
  }
  function gewichtet(list, gew, r) {
    const w = list.map(gew); let n = w.reduce((a, b) => a + b, 0); if (!(n > 0)) return list.length ? eins(list, r) : null;
    n *= r(); for (let i = 0; i < list.length; i++) { n -= w[i]; if (n <= 0) return list[i]; } return list[list.length - 1];
  }

  // ---------- Pokémon ----------
  const norm = s => String(s || '').toLowerCase().replace(/[’`´]/g, "'").replace(/\s*([♀♂])/g, '$1').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim();
  const ART = new Map(WESEN.map(w => [norm(w.en), w]));
  function artVon(en) { // englischer Kartenname → Wesen
    const t = norm(String(en).split('&')[0]).split(' ');
    for (let n = Math.min(3, t.length); n > 0; n--) for (let i = 0; i + n <= t.length; i++) { const w = ART.get(t.slice(i, i + n).join(' ')); if (w) return w; }
    return null;
  }
  // rec: Kartenwerte der App → Pokémon der Geschichte (ohne jede Erwähnung der Karte)
  function wesenVon(rec, scan) {
    const w = artVon(rec.en || rec.name); if (!w) return null;
    return { id: rec.id, dex: w.dex, name: w.de, en: w.en, th: w.th, tut: w.tut, spur: w.spur, typ: rec.type || 'Colorless', hp: rec.hp || 60, weak: rec.weak || [], img: rec.img, von: rec.evolveFrom || '', scan: scan || 0, stars: rec.stars || 0 };
  }
  const TAG_TYP = { Fire: 'licht', Lightning: 'licht', Water: 'wasser', Grass: 'natur', Psychic: 'geist', Fighting: 'kraft', Darkness: 'list', Metal: 'kraft', Fairy: 'heil', Dragon: 'kraft', Colorless: 'jagd' };
  const TAG_TH = { f: 'licht', e: 'licht', w: 'wasser', u: 'natur', t: 'geist', o: 'geist', b: 'kraft', l: 'list', s: 'heil', k: 'klang', j: 'jagd', h: 'jagd', r: 'jagd', g: 'natur', m: 'kraft' };
  const TAGS = ['licht', 'wasser', 'natur', 'geist', 'kraft', 'list', 'heil', 'klang', 'jagd'];
  const kann = (p, tag) => TAG_TYP[p.typ] === tag || TAG_TH[p.th] === tag;
  const stark = p => p.hp + (p.lv || 0) * 8 + (p.v || 0) * 5 - (p.z || 0) * 25;
  const da = st => st.team.filter(p => !p.weg);
  const fit = st => da(st).filter(p => p.z < 3);
  function ziehen(st, pool, r, f = {}) {
    const nr = st.nr || 1, oben = f.oben || 90 + nr * 22, unten = f.unten || 0;
    let l = pool.filter(p => p.hp <= oben && p.hp >= unten && (!f.th || f.th.includes(p.th)) && (f.sage || p.th !== 'm' || p.hp < 100) && (!f.ohne || !f.ohne.includes(p.dex)));
    if (l.length < 3 && f.th) l = pool.filter(p => f.th.includes(p.th) && p.hp >= unten);
    if (l.length < 3) l = pool.filter(p => p.hp <= oben + 60 && (!f.ohne || !f.ohne.includes(p.dex)));
    if (!l.length) l = pool;
    const zahl = {}; for (const p of l) zahl[p.dex] = (zahl[p.dex] || 0) + 1;
    const bek = new Set(st.team.map(p => p.dex));
    return gewichtet(l, p => (1 + 3 * Math.min(2, p.scan)) / zahl[p.dex] * (st.gesehen[p.dex] ? .25 : 1) * (bek.has(p.dex) ? .1 : 1), r);
  }
  const merkP = (st, p) => { st.gesehen[p.dex] = (st.gesehen[p.dex] || 0) + 1; return p; };

  // ---------- Figuren, Orte ----------
  function figur(st, r, alt) {
    const g = r() < .5 ? 'm' : 'f', weg = new Set(st.fig.map(f => f.name));
    let namen = D.namen[g].filter(n => !weg.has(n)); if (!namen.length) namen = D.namen[g];
    const f = { n: st.fig.length, name: eins(namen, r), g, amt: eins(D.amt, r)[g === 'm' ? 0 : 1], ort: st.kap ? st.kap.ort : '', bez: 0, m: '', tot: false, nr: 0 };
    st.fig.push(f); return f;
  }
  const PRON = { m: { er: 'er', ihn: 'ihn', ihm: 'ihm', sein: 'sein', der: 'der', den: 'den', dem: 'dem', ein: 'ein', einen: 'einen', mensch: 'Mann' }, f: { er: 'sie', ihn: 'sie', ihm: 'ihr', sein: 'ihr', der: 'die', den: 'die', dem: 'der', ein: 'eine', einen: 'eine', mensch: 'Frau' } };
  const figRolle = (st, x) => st.fig[st.kap?.rollen?.[x]];
  const ortVon = n => D.orte.find(o => o[0] === n) || D.orte[0];

  // ---------- Platzhalter füllen ----------
  const gross = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const KLEIN = /Feder|Zahn|Faden|Löffel|Münze|Nagel,|Krallenabdr|Haut|Perlmutt|Stoff|bissenen Kristall|Stiefel|angekohlten Zweig|vernähtes Blatt|Apfel|Splitter|splitter|Blumenkranz|Pfotenabdr|Tropfen|Schleimspur|Brandflecken|Abdruck eines Schlüssels|Kuchen|Tasse|Beutel|Schwertgriff|Sporen|Tang|Vorräte|Brandlöcher/;
  function pokSlot(p, f) {
    if (!p) return 'Wesen';
    if (!f) return p.name;
    if (f === 'tut') return p.tut;
    if (f === 'spur') return p.spur || D.spurTyp[p.typ] || 'eine frische Fährte';
    if (f === 'fund') return KLEIN.test(p.spur || '') ? p.spur : D.fundTyp[p.typ] || D.fundTyp.Colorless; // passt auch auf ein Fensterbrett
    if (f === 'zeichen') return D.typZeichen[p.typ] || D.typZeichen.Colorless;
    return p.name;
  }
  function fuell(st, ctx, t, r) {
    const k = st.kap || {};
    let s = t.replace(/\{([A-ZÄÖÜa-z][A-Za-z0-9]*)(?:\.([A-Za-z]+))?\}/g, (g, a, f) => {
      const F = 'AVGH'.includes(a) && a.length === 1 ? figRolle(st, a) : null;
      if (F) {
        F.k = st.nr; // in diesem Kapitel schon vorgekommen
        if (!f) return F.name;
        if (f === 'amt') return F.amt; if (f === 'titel') return F.amt + ' ' + F.name; if (f === 'ort') return F.ort || k.ort; if (f === 'merk') return F.m;
        if (f === 'mon') return F.mon ? F.mon.name : 'Wesen'; if (f === 'montut') return F.mon ? F.mon.tut : 'wartet';
        const lo = f[0].toLowerCase() + f.slice(1), v = PRON[F.g][lo]; return v == null ? g : f[0] === lo[0] ? v : gross(v);
      }
      if (a === 'N') return st.name;
      if (a === 'O') return k.ort || 'der Stadt';
      if (a === 'Z') return ctx.Z || '';
      if (a === 'W') return pokSlot(ctx.W, f);
      if (a === 'W2') return pokSlot(ctx.W2 || ctx.W, f);
      if (a === 'P') return pokSlot(ctx.P, f);
      if (a === 'B') return pokSlot(k.B, f);
      if (a === 'F') return pokSlot(st.kampf?.f || ctx.F, f);
      if (a === 'D') { const d = D.dinge[k.D || 0]; return d[{ dem: 1, es: 2, ihm: 3, Es: 2 }[f] || 0]; }
      if (a === 'X') { const x = (D.x[k.art] || [])[k.X || 0]; return x ? fuell(st, ctx, x[f] || '', r) : ''; }
      return g;
    });
    s = s.replace(/\{([^{}]*\|[^{}]*)\}/g, (g, v) => eins(v.split('|'), r));
    return s.replace(/(^|[.!?]\s+|(?:^|[.!?:“]\s+)„)([a-zäöü])/g, (g, v, c) => v + c.toUpperCase());
  }

  // ---------- Bedingungen ----------
  function gilt(st, ctx, c) {
    if (c[0] === '!') return !gilt(st, ctx, c.slice(1));
    const k = st.kap || {}, fl = k.fl || {};
    if (TAGS.includes(c)) return fit(st).some(p => kann(p, c));
    let m;
    if ((m = /^i:(.+)$/.exec(c))) return st.beutel.some(i => i.k === m[1]);
    if ((m = /^f:(.+)$/.exec(c))) return !!fl[m[1]];
    if ((m = /^wf:(.+)$/.exec(c))) return !!st.wf[m[1]];
    if ((m = /^th:(.+)$/.exec(c))) return !!ctx.P && m[1].includes(ctx.P.th);
    if ((m = /^typ:(.+)$/.exec(c))) return !!ctx.P && ctx.P.typ === m[1];
    if ((m = /^spur(\d)$/.exec(c))) return (k.spur || 0) >= +m[1];
    if ((m = /^uhr(\d)$/.exec(c))) return (k.uhr || 0) >= +m[1];
    if ((m = /^team(\d)$/.exec(c))) return da(st).length >= +m[1];
    if ((m = /^nr(\d)$/.exec(c))) return st.nr >= +m[1];
    if ((m = /^s(\d+)$/.exec(c))) return st.silber >= +m[1];
    if ((m = /^b(\d)$/.exec(c))) return !!ctx.W && ctx.W.v >= +m[1];
    if ((m = /^(mut|gnade|list)(\d)$/.exec(c))) return st.ruf[m[1]] >= +m[2];
    if ((m = /^w([12])$/.exec(c))) return k.wahr === +m[1];
    if ((m = /^([AVGH])([+-])$/.exec(c))) { const f = figRolle(st, m[1]); return !!f && (m[2] === '+' ? f.bez >= 1 : f.bez <= -1); }
    if ((m = /^([AVGH])alt$/.exec(c))) { const f = figRolle(st, m[1]); return !!f && !!f.m; }
    if ((m = /^fa:(.+)$/.exec(c))) return st.faden.some(x => x.k === m[1]);
    switch (c) {
      case 'verletzt': return da(st).some(p => p.z > 0);
      case 'heil0': return !da(st).some(p => p.z > 0);
      case 'platz': return da(st).length < MAX_TEAM;
      case 'sieg': return !!fl.sieg;
      case 'nied': return !!fl.nied;
      case 'wild': return !!st.kampf && !st.kampf.hi;
      case 'gef': return !!st.kampf && !!st.kampf.hi;
      case 'vorn': return !!st.kampf && st.kampf.mom >= 1.5;
      case 'hinten': return !!st.kampf && st.kampf.mom <= -1.5;
      case 'erst': return !!st.kampf && st.kampf.n === 0;
      case 'tote': return st.tote.length > 0;
      case 'neu': return st.nr <= 1;
    }
    return false;
  }

  // ---------- Neue Geschichte ----------
  function neu(name, pool, r = Math.random) {
    const st = { v: 1, name: String(name || '').trim().slice(0, 24) || 'Fremder', nr: 0, schritt: 0, silber: 4, ruf: { mut: 0, gnade: 0, list: 0 }, team: [], tote: [], beutel: [], fig: [], faden: [], wf: {}, gesehen: {}, seen: {}, orte: [], arten: [], chronik: [], u: 1, bad: 0, wo: '', folge: '', kap: null, kampf: null, tod: null, voll: null, letztX: [], plan: ['start.herkunft', 'start.makel', 'start.partner'] };
    st.kap = { art: 'start', titel: 'Prolog', ort: eins(D.orte, r)[0], rollen: {}, fl: {}, plan: [], ziel: 'Finde heraus, wer du bist.' };
    st.wahl = [0, 1, 2].map(() => null);
    const drei = []; for (let i = 0; i < 3; i++) { const p = ziehen(st, pool, r, { oben: 90, ohne: drei.map(x => x.dex) }); if (p) { drei.push(p); } }
    st.wahl = drei;
    return weiter(st, pool, r);
  }

  // ---------- Kapitel ----------
  function kapitelWahl(st, r) { // drei Wege zu neuen Kapiteln, lange nicht gespielte zuerst
    const alle = Object.keys(D.kapitel), alter = a => { const i = st.arten.lastIndexOf(a); return i < 0 ? 99 : st.arten.length - i; };
    const l = alle.map(a => ({ a, w: alter(a) + r() * 3 })).sort((x, y) => y.w - x.w).slice(0, st.arten.length < 9 ? 6 : 4), wahl = [];
    while (wahl.length < 3 && l.length) wahl.push(l.splice(Math.floor(r() * l.length), 1)[0].a);
    const neueOrte = D.orte.map(o => o[0]).filter(o => o !== st.kap.ort && !st.orte.includes(o)), orte = neueOrte.length >= 3 ? neueOrte : D.orte.map(o => o[0]).filter(o => o !== st.kap.ort), out = [];
    for (const a of wahl) { const o = orte.splice(Math.floor(r() * orte.length), 1)[0]; out.push({ art: a, ort: o, l: D.kapitel[a].weg.replace('{Z}', o) }); }
    return out;
  }
  function besetze(st, pool, r, rolle, k) {
    const benutzt = new Set(Object.values(k.rollen)), alt = st.fig.filter(f => !f.tot && f.m && !benutzt.has(f.n) && f.nr < st.nr - 0 && (rolle === 'G' ? f.bez <= -1 : rolle === 'A' || rolle === 'H' ? f.bez >= 0 : true));
    let f = alt.length && r() < .42 ? eins(alt, r) : null;
    if (!f) { f = figur(st, r); f.ort = k.ort; }
    if (rolle === 'G' && !f.mon) f.mon = merkP(st, ziehen(st, pool, r, { unten: 50 + st.nr * 8, oben: 120 + st.nr * 24 }));
    k.rollen[rolle] = f.n; f.nr = st.nr; return f;
  }
  function kapitelStart(st, pool, r, art, ort) {
    st.nr++; st.nachKampf = 0; st.arten.push(art); if (!st.orte.includes(ort)) st.orte.push(ort);
    const d = D.kapitel[art];
    const k = st.kap = { art, ort, rollen: {}, fl: {}, spur: 0, uhr: 0, wahr: r() < .5 ? 1 : 2, D: Math.floor(r() * D.dinge.length), X: Math.floor(r() * (D.x[art] || [0]).length), ziel: '', i: 0 };
    for (const x of ['A', 'V', 'G', 'H']) besetze(st, pool, r, x, k);
    k.B = merkP(st, { ...ziehen(st, pool, r, { th: d.B, sage: true, unten: art === 'sage' ? 110 : 60, oben: art === 'sage' ? 999 : 130 + st.nr * 25 }) });
    k.titel = fuell(st, {}, eins(d.titel, r), r);
    st.plan = ['a1', 'a2', 'x', 'a2', 'x', 'a2', ...(r() < .55 ? ['x'] : []), 'a3', ...(r() < .6 ? ['x'] : []), 'a4', 'a5', 'a6', 'zwischen'];
    if (art === 'traum') st.plan = ['a1', 'a2', 'a2', 'a2', 'a2', 'a3', 'a4', 'a5', 'a6', 'zwischen']; // der Traum lässt niemanden hinaus
    st.wo = ''; st.verlauf = [];
  }

  // ---------- Regie: nächste Szene ----------
  function frisch(st, s) { const n = st.seen[s.id]; if (n == null) return 1; return klemm((st.schritt - n) / 500, .02, .8); }
  function finde(st, ctx, art, r, akt) {
    const fern = !akt && FERN.has(st.kap?.art);
    const l = (NACH_ART[art] || []).filter(s => (!akt || s.a === akt) && !(fern && s.wo === 'o') && s.w > 0 && (!s.th || (ctx.P && s.th.includes(ctx.P.th))) && s.if.every(c => gilt(st, ctx, c)));
    if (!l.length) return null;
    const inKap = l.filter(s => !(akt && st.kap.gez?.includes(s.id)));
    return gewichtet(inKap.length ? inKap : l, s => s.w * frisch(st, s) * (s.th ? 2.2 : 1) * (s.if.length ? 1.6 : 1), r);
  }
  const FERN = new Set(['karawane', 'sage', 'traum']);
  function xArt(st, r) { // Füllszene: Kontrast zur letzten, reife Fäden zuerst
    const team = da(st).length, letzt = st.letztX[st.letztX.length - 1];
    if (!team) return 'begegnung';
    if (st.wandel !== st.nr && r() < .5 && da(st).some(p => p.v >= 3 && p.neuId)) return 'wandel';
    if (letzt !== 'faden' && st.faden.some(f => st.schritt - f.s > 6 && (f.f == null || !st.fig[f.f].tot)) && r() < .55) return 'faden';
    if (letzt !== 'lager' && (da(st).some(p => p.z >= 2) || st.nachKampf)) return 'lager';
    if (team < 2 && letzt !== 'begegnung') return 'begegnung';
    const w = { begegnung: team >= MAX_TEAM ? 1 : 3, weg: 2, ort: FERN.has(st.kap.art) ? 0 : 2, lager: 1.2 };
    for (const a of st.letztX.slice(-2)) w[a] = (w[a] || 0) * .15;
    return gewichtet(Object.keys(w), a => w[a], r);
  }
  function weiter(st, pool, r) {
    st.schritt++;
    if (st.tod) return bau(st, NACH_ID[st.tod.ok ? 'tod.abschied' : eins(['tod.warnung1', 'tod.warnung2', 'tod.warnung3'], r)], { W: st.team.find(p => p.u === st.tod.u) || st.tod.p }, pool, r);
    if (st.voll) return bauVoll(st, r);
    if (st.kampf) return kampfSzene(st, pool, r);
    if (st.go) { const g = st.go; st.go = null; if (NACH_ID[g]) return bau(st, NACH_ID[g], {}, pool, r); }
    if (!da(st).length && st.nr > 0) { const P = merkP(st, ziehen(st, pool, r)); return bau(st, finde(st, { P }, 'allein', r), { P }, pool, r); }
    const b = st.plan.shift() || 'zwischen';
    if (NACH_ID[b]) return bau(st, NACH_ID[b], {}, pool, r);
    if (b === 'zwischen') return bauZwischen(st, pool, r);
    if (b === 'x') {
      st.bad = 0; let art = xArt(st, r), ctx = {};
      if (art === 'faden') { const f = eins(st.faden.filter(f => st.schritt - f.s > 6 && (f.f == null || !st.fig[f.f].tot)), r); const s = eins((NACH_ART.faden || []).filter(s => s.id.startsWith('faden.' + f.k) && !(FERN.has(st.kap.art) && s.wo === 'o')), r); if (s) { ctx = { P: f.p || merkP(st, ziehen(st, pool, r)), faden: f }; if (f.f != null) st.kap.rollen.H = f.f; st.letztX.push('faden'); return bau(st, s, ctx, pool, r); } art = 'weg'; }
      ctx.nachKampf = st.schritt - st.nachKampf < 4; st.nachKampf = 0; st.letztX.push(art); if (st.letztX.length > 6) st.letztX.shift();
      if (art === 'wandel') { ctx.W = eins(da(st).filter(p => p.v >= 3 && p.neuId), r); st.wandel = st.nr; }
      ctx.P = merkP(st, ziehen(st, pool, r)); const s = finde(st, ctx, art, r) || finde(st, ctx, 'weg', r); return bau(st, s, ctx, pool, r);
    }
    const akt = +b[1]; if (akt !== 5) st.bad = 0;
    const ctx = { P: merkP(st, ziehen(st, pool, r)) }, s = finde(st, ctx, st.kap.art, r, akt);
    if (!s) return weiter(st, pool, r);
    return bau(st, s, ctx, pool, r);
  }

  // ---------- Szene aufbauen ----------
  const woerter = a => a.join(' ').split(/\s+/).length;
  function partnerFuer(st, r) { const l = fit(st).length ? fit(st) : da(st); return l.length ? gewichtet(l, p => 1 + p.v, r) : null; }
  function bau(st, s, ctx, pool, r) {
    if (!s) return weiter(st, pool, r);
    ctx.W = ctx.W || partnerFuer(st, r); ctx.W2 = ctx.W2 || eins(da(st).filter(p => p !== ctx.W), r) || ctx.W;
    if (s.ziel) st.kap.ziel = fuell(st, ctx, s.ziel, r);
    st.seen[s.id] = st.schritt; if (s.a) (st.kap.gez = st.kap.gez || []).push(s.id);
    const bekannt = s.a ? ['V', 'G', 'H'].filter(x => { const f = figRolle(st, x); return f && f.m && f.mnr < st.nr && f.k !== st.nr; }) : [];
    const ue = uebergang(st, s, ctx, r), text = s.t.map(t => fuell(st, ctx, t, r));
    if (ue) text[0] = ue + ' ' + text[0];
    if (s.wo) st.wo = s.wo; st.vorher = s.a ? 'a' : s.k;
    const wieder = bekannt.find(x => figRolle(st, x).k === st.nr), A = s.a === 1 && figRolle(st, 'A'); // zum ersten Mal in diesem Kapitel erwähnt: ihr habt eine Vorgeschichte
    if (A && A.m && A.bez) text.push(fuell(st, ctx, eins(A.bez > 0 ? D.kenntGut : D.kenntBoese, r), r));
    else if (wieder) text.push(fuell(st, ctx, eins(D.kenntAndere, r).replace(/\{H/g, '{' + wieder), r));
    else regung(st, s, ctx, text, r);
    const opts = antworten(st, s, ctx, r);
    if (s.k === 'start' && s.id === 'start.partner') opts.splice(0, opts.length, ...st.wahl.map((p, i) => ({ l: fuell(st, { P: p }, eins(D.ersterPartner, r), r), b: 'erster', i, bild: p.id, p: { img: p.img, name: p.name } })));
    setze(st, s, ctx, text, opts); return st;
  }
  // Verbindet die Folge der letzten Antwort mit der neuen Szene; der Satz steht vor deren erstem Satz
  const OHNE = new Set(['start', 'tod', 'kampf', 'auftakt', 'wechsel', 'siegwild', 'siegfig', 'nieder', 'wandel', 'allein', 'zwischen']), WEG = new Set(['lager.11', 'lager.12']);
  const SCHON = /^(Weil|Nachdem|Wenn|Seit|Als|Dann|Am Ende|Endlich|Zurück|Der Name|Inzwischen|Während|Danach|Auf dem Rückweg|Gegen Mittag|Dein erster|Der Weg hat|Du bist \{V\}) /; // Szene schließt selbst an
  function satzAus(st, ctx, l, r) { const a = da(st).length ? l : l.filter(x => !/(^|[^a-zäöüß])(ihr|euch|eure?r?|deine[nr]? Gefährten)([^a-zäöüß]|$)/i.test(x)); return a.length ? fuell(st, ctx, einsNeu(st, a, r), r) : ''; }
  function uebergang(st, s, ctx, r) {
    const art = st.kap.art, p = l => satzAus(st, ctx, l, r), fern = FERN.has(art), e = D.wechselOrt[art], schon = SCHON.test(s.t[0]), anders = !!st.wo && !!s.wo && st.wo !== s.wo;
    if (OHNE.has(s.k) || s.a >= 5) return '';
    if (s.a === 1) return D.anfang[art] ? p(D.anfang[art]) : fuell(st, ctx, ortVon(st.kap.ort)[1], r);
    if (s.a) {
      if (anders && !fern) return s.wo === 'o' && !/^(Zurück|Auf dem Rückweg) /.test(s.t[0]) ? p(e ? e[1] : D.zurueck) : '';
      if (schon || s.a === 4) return '';
      if (s.a === 3) return r() < .6 ? p(D.wende) : '';
      if (st.vorher !== 'a' && !fern && r() < .5) return p(D.zurSache);
      const l = D.suche[art]; if (!st.kap.fl.suche) { st.kap.fl.suche = 1; return fuell(st, ctx, l[0], r); } return p(l.slice(1));
    }
    if (s.k === 'lager' && !WEG.has(s.id) && !(e && anders)) return p(ctx.nachKampf ? D.abendKampf : D.abend);
    if (fern) return schon || !D.unterwegs[art] ? '' : p(D.unterwegs[art]);
    if (s.wo === 'd') return st.wo === 'o' ? p(e ? e[0] : D.hinaus) : schon ? '' : p(D.weiter);
    return st.wo === 'd' ? p(e ? e[1] : D.zurueck) : schon || s.k === 'faden' ? '' : p(D.stadt);
  }
  function regung(st, s, ctx, text, r) { // ein Gefährte zeigt sich kurz vor der Entscheidung
    const p = ctx.W && da(st).includes(ctx.W) ? ctx.W : null, n = woerter(text), letzt = text[text.length - 1];
    if (!p || letzt.endsWith('“') || st.schritt - (st.regS || -9) < 3 || OHNE.has(s.k) || s.t.join(' ').includes('{W') || n > 100 || r() > (p.z >= 2 ? .6 : n < 82 ? .45 : 0)) return; st.regS = st.schritt;
    const l = p.z >= 2 ? D.regung.verletzt : p.v <= 0 ? D.regung.fremd : r() < .3 && D.regung[p.th] || (p.v >= 3 ? D.regung.vertraut : D.regung.normal);
    text[text.length - 1] = letzt + ' ' + fuell(st, ctx, einsNeu(st, l, r), r);
  }
  function antworten(st, s, ctx, r) {
    const ok = [];
    s.o.forEach((o, n) => {
      const tag = o.need.find(c => TAGS.includes(c)); let w = ctx.W;
      if (tag) w = eins(fit(st).filter(p => kann(p, tag)).sort((a, b) => b.v - a.v).slice(0, 2), r);
      const c = { ...ctx, W: w };
      if (!o.need.every(x => gilt(st, c, x))) return;
      const it = o.need.find(x => x.startsWith('i:'));
      ok.push({ l: fuell(st, c, o.l, r), n, w: w ? w.u : 0, zeig: tag ? 'w' : it ? 'i' : '', it: it ? it.slice(2) : '', c: o.need.length > 0 });
    });
    while (ok.length > 4) { const i = ok.map(o => o.c).lastIndexOf(false); if (i < 0) ok.pop(); else ok.splice(i, 1); }
    if (s.k === 'kampf' || s.k === 'tod' || s.a === 4) for (let i = ok.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ok[i], ok[j]] = [ok[j], ok[i]]; } // keine feste Stelle für die gute Antwort
    return ok;
  }
  function setze(st, s, ctx, text, opts, extra) {
    const bild = s.img === 'P' || s.k === 'begegnung' || (s.k === 'weg' || s.k === 'ort') && !s.img && s.t.join(' ').includes('{P}') ? ctx.P : s.img === 'B' ? st.kap.B : s.img === 'G' ? figRolle(st, 'G')?.mon : s.img === 'W' ? ctx.W : s.img === 'F' ? st.kampf?.f : null;
    let img = bild ? { id: bild.id, img: bild.img, name: bild.name } : null;
    const zuletzt = st.bilder || (st.bilder = { s: -9, l: {} });
    if (img && s.img !== 'W' && ((st.schritt - zuletzt.s < 2 && s.k !== 'allein' && !extra?.immer) || (zuletzt.l[img.id] && st.schritt - zuletzt.l[img.id] < 9))) img = null;
    if (img) { zuletzt.s = st.schritt; zuletzt.l[img.id] = st.schritt; }
    st.szene = { id: s.id, text, opts, img, W: ctx.W ? ctx.W.u : 0, W2: ctx.W2 ? ctx.W2.u : 0, P: ctx.P || null, F: ctx.F || null, faden: ctx.faden || null, folge: st.folge, kopf: s.a === 1 };
    st.folge = ''; return st;
  }

  // ---------- Zwischen den Kapiteln ----------
  function bauZwischen(st, pool, r) {
    const ctx = { P: merkP(st, ziehen(st, pool, r)) }, s = finde(st, ctx, 'zwischen', r), k = st.kap;
    if (st.nr > 0) { st.chronik.push({ nr: st.nr, titel: k.titel, ort: k.ort, satz: k.schluss || '' }); if (st.chronik.length > 60) st.chronik.shift(); if (st.faden.length > 14) st.faden.splice(0, st.faden.length - 14); }
    for (const p of da(st)) if (p.z > 0) p.z--;
    for (const f of st.fig) if (!f.m) f.mon = null; // wen niemand wiedersieht, muss nichts behalten
    ctx.W = partnerFuer(st, r); const text = s.t.map(t => fuell(st, ctx, t, r)), ue = satzAus(st, ctx, st.nr ? D.abschied : D.abschiedProlog, r); st.wo = '';
    if (ue) text[0] = ue + ' ' + text[0];
    k.ziel = 'Such dir deinen Weg.';
    return setze(st, s, ctx, text, kapitelWahl(st, r).map(w => ({ l: w.l, b: 'weg', art: w.art, ort: w.ort })));
  }
  function bauVoll(st, r) {
    const p = st.voll, l = da(st).slice().sort((a, b) => a.v - b.v).slice(0, 3);
    return setze(st, { id: 'voll', img: '' }, { P: p }, [`Sechs Gefährten sind genug für jeden Lagerplatz und mehr als genug für jeden Vorrat, aber nun steht auch noch ${p.name} vor dir und wartet. Wenn es mitkommen soll, muss einer der anderen hier zurückbleiben, wo es wenigstens Wasser gibt und Schutz.`, 'Keiner von ihnen sieht dich an, und daran merkst du, dass sie alle wissen, worüber du gerade nachdenkst.'],
      [...l.map(x => ({ l: `Du lässt ${x.name} in Freiheit zurück.`, b: 'tausch', w: x.u, zeig: 'w' })), { l: `Du lässt ${p.name} allein weiterziehen.`, b: 'nein' }]);
  }

  // ---------- Kampf ----------
  const vorteil = (a, b) => (b.weak || []).includes(a.typ) ? 1 : (a.weak || []).includes(b.typ) ? -1 : 0;
  function kampfStart(st, f, hi, wichtig, r) {
    st.kampf = { f, hi: hi || '', wichtig: !!wichtig, mom: 0, n: 0, max: 3 + Math.floor(r() * 2) + (wichtig ? 1 : 0), w: 0, gez: [] }; delete st.kap.fl.sieg; delete st.kap.fl.nied;
  }
  const kaempfer = st => st.team.find(p => p.u === st.kampf?.w && !p.weg);
  function kampfSzene(st, pool, r) {
    const K = st.kampf, l = fit(st);
    if (!l.length) { return kampfEnde(st, false, pool, r); }
    if (!kaempfer(st) || kaempfer(st).z >= 3) {
      if (l.length === 1) K.w = l[0].u;
      else {
        const erst = K.n === 0, s = finde(st, {}, erst ? 'auftakt' : 'wechsel', r), ctx = { W: l[0] };
        const text = s.t.map(t => fuell(st, ctx, t, r));
        const top = l.slice().sort((a, b) => (vorteil(b, K.f) * 40 + stark(b)) - (vorteil(a, K.f) * 40 + stark(a))).slice(0, 4).sort((a, b) => a.u - b.u);
        return setze(st, { ...s, img: erst ? 'F' : '' }, ctx, text, top.map(p => ({ l: fuell(st, { W: p }, eins(p.z >= 2 ? D.schickVerletzt : D.schick, r), r), b: 'kaempfer', w: p.u, zeig: 'w' })), { immer: true });
      }
    }
    const W = kaempfer(st), ctx = { W, P: K.f };
    const cand = (NACH_ART.kampf || []).filter(s => !K.gez.includes(s.id) && (!s.th || s.th.includes(K.f.th)) && s.if.every(c => gilt(st, ctx, c)));
    const s = gewichtet(cand.length ? cand : NACH_ART.kampf, s => frisch(st, s) * (s.th ? 2 : 1) * (s.if.length ? 1.7 : 1), r);
    K.gez.push(s.id); st.seen[s.id] = st.schritt;
    const text = s.t.map(t => fuell(st, ctx, t, r)); if (K.n > 0 && s.id !== 'kampf.28') text[0] = fuell(st, ctx, einsNeu(st, W.z >= 2 ? D.stand.wund : K.mom >= 1.5 ? D.stand.vorn : K.mom <= -1.5 ? D.stand.hinten : D.stand.gleich, r), r) + ' ' + text[0];
    const opts = antworten(st, s, ctx, r); while (opts.length > 3) { const i = opts.map(o => o.c).lastIndexOf(false); opts.splice(i < 0 ? 3 : i, 1); }
    const besser = l.filter(p => p !== W && (vorteil(p, K.f) > vorteil(W, K.f) || (W.z >= 2 && p.z < W.z)));
    const item = st.beutel.find(i => D.kampfDing[i.k]);
    const mehr = [];
    if (besser.length) { const p = besser.sort((a, b) => stark(b) - stark(a))[0]; mehr.push({ l: `Du rufst ${W.name} zurück und lässt ${p.name} übernehmen.`, b: 'tauschK', w: p.u, zeig: 'w' }); }
    if (item) mehr.push({ l: fuell(st, ctx, D.kampfDing[item.k][0], r), b: 'ding', it: item.k, zeig: 'i' });
    if (K.n > 0) mehr.push({ l: K.hi ? 'Du gibst den Kampf verloren und gehst.' : `Du ziehst dich mit ${W.name} langsam zurück.`, b: 'flucht' });
    if (mehr.length) opts.push(mehr.length > 1 && r() < .35 ? mehr[1] : mehr[0]);
    return setze(st, { ...s, img: K.n === 0 ? 'F' : '' }, ctx, text, opts, { immer: K.n === 0 });
  }
  function schlag(st, q, r) { // q: Güte der Entscheidung −2…2; Rest zählt verdeckt
    const K = st.kampf, W = kaempfer(st), d = q * 1.05 + vorteil(W, K.f) * .9 + klemm((stark(W) - stark(K.f)) / 70, -1, 1) * 1.05 + (r() * 2 - 1) * 1.15;
    K.mom += d; K.n++;
    if (q <= -2) st.bad++; else if (d <= -2) st.bad += .5;
    let satz = '';
    if (d <= -1.5) {
      if (W.z >= 2 && st.bad >= 2) { W.z = 3; st.tod = { u: W.u }; }
      else { W.z = Math.min(3, W.z + 1); satz = eins(W.z >= 3 ? D.faellt : D.getroffen, r); }
    } else if (q > 0 && d < .4) satz = eins(D.richtigAber, r); else if (q < 0 && d > -.2) satz = eins(D.falschAber, r);
    return satz ? ' ' + fuell(st, { W }, satz, r) : '';
  }
  function kampfFertig(st) { const K = st.kampf; return K.mom >= 3.2 || K.mom <= -3.4 || K.n >= K.max; }
  function kampfEnde(st, sieg, pool, r, flucht) {
    const K = st.kampf, W = kaempfer(st) || da(st)[0], fl = st.kap.fl; st.nachKampf = st.schritt;
    if (sieg) { fl.sieg = 1; if (W) { W.lv++; W.v = Math.min(5, W.v + 1); if (K.wichtig) erinnere(W, `hat in ${st.kap.ort} gegen ${K.f.name} standgehalten`); } st.ruf.mut++; }
    else { fl.nied = 1; if (!flucht && W) W.z = Math.max(W.z, 1); }
    const ctx = { W, P: K.f, F: K.f }, art = sieg ? (K.hi ? 'siegfig' : 'siegwild') : flucht ? null : 'nieder';
    if (K.hi) st.kap.rollen.G2 = st.kap.rollen[K.hi];
    st.kampf = null;
    const s = art && finde(st, ctx, art, r); if (!s) return weiter(st, pool, r);
    return bau(st, s, ctx, pool, r);
  }
  const erinnere = (p, t) => { p.m.unshift(t); p.m.length = Math.min(p.m.length, 4); };

  // ---------- Wirkungen ----------
  function gewinne(st, p, r, pool) {
    if (!p || st.team.some(x => !x.weg && x.id === p.id)) return;
    if (da(st).length >= MAX_TEAM) { st.voll = p; return; }
    for (const f of st.fig) if (f.mon && f.mon.id === p.id) f.mon = pool ? ziehen(st, pool, r, { ohne: [p.dex] }) : null;
    const { scan, ...rest } = p; const n = { ...rest, u: st.u++, lv: 0, v: 1, z: 0, m: [`ist dir bei ${st.kap.ort} gefolgt`], wo: st.kap.ort, seit: st.nr };
    st.team.push(n); entwicklung(st, pool); return n;
  }
  function entwicklung(st, pool) { // merkt, wer sich mit den vorhandenen Pokémon verwandeln könnte
    if (!pool) return;
    for (const p of da(st)) { const z = pool.filter(q => q.von && norm(q.von) === norm(p.en) && q.hp > p.hp && q.dex !== p.dex); p.neuId = z.length ? z.sort((a, b) => b.scan - a.scan || a.hp - b.hp)[0].id : ''; }
  }
  const nimm = (st, k) => { const i = st.beutel.findIndex(x => x.k === k); if (i >= 0) st.beutel.splice(i, 1); };
  function wirke(st, ctx, e, pool, r) {
    let m; const k = st.kap, fl = k.fl;
    if ((m = /^([AVGH])([+-]\d)$/.exec(e))) { const f = figRolle(st, m[1]); if (f) f.bez = klemm(f.bez + +m[2], -3, 3); return; }
    if ((m = /^(mut|gnade|list)([+-]\d)$/.exec(e))) { st.ruf[m[1]] += +m[2]; return; }
    if ((m = /^s([+-]\d+)$/.exec(e))) { st.silber = Math.max(0, st.silber + +m[1]); return; }
    if ((m = /^i([+-])(.+)$/.exec(e))) { if (m[1] === '-') nimm(st, m[2]); else if (!st.beutel.some(x => x.k === m[2])) st.beutel.push({ k: m[2], ort: k.ort, nr: st.nr }); return; }
    if ((m = /^f:(.+)$/.exec(e))) { fl[m[1]] = 1; return; }
    if ((m = /^wf:(.+)$/.exec(e))) { st.wf[m[1]] = st.nr; return; }
    if ((m = /^(spur|uhr)([+-]\d)$/.exec(e))) { k[m[1]] = Math.max(0, (k[m[1]] || 0) + +m[2]); return; }
    if ((m = /^b([+-]\d)$/.exec(e))) { if (ctx.W) ctx.W.v = klemm(ctx.W.v + +m[1], -1, 5); return; }
    if ((m = /^v([+-]\d)$/.exec(e))) { if (ctx.W) ctx.W.z = klemm(ctx.W.z + +m[1], 0, 3); return; }
    if ((m = /^alle([+-]\d)$/.exec(e))) { for (const p of da(st)) p.v = klemm(p.v + +m[1], -1, 5); return; }
    if ((m = /^k:([PBGV])(!?)$/.exec(e))) {
      const F = 'GV'.includes(m[1]) ? figRolle(st, m[1]) : null; if (F && !F.mon) F.mon = merkP(st, ziehen(st, pool, r));
      kampfStart(st, (F ? F.mon : m[1] === 'B' ? k.B : ctx.P) || ziehen(st, pool, r), F ? m[1] : '', !!m[2], r); return;
    }
    if ((m = /^F:(dank|schuld|rache|geheim)(?::([AVGH]))?$/.exec(e))) { st.faden.push({ k: m[1], f: m[2] ? k.rollen[m[2]] : null, s: st.schritt, ort: k.ort }); return; }
    if ((m = /^tot:([AVGH])$/.exec(e))) { const f = figRolle(st, m[1]); if (f) f.tot = true; return; }
    if ((m = /^go:(.+)$/.exec(e))) { st.go = m[1]; return; }
    if ((m = /^q([+-]\d)$/.exec(e))) { ctx.q = +m[1]; return; }
    switch (e) {
      case 'h': for (const p of da(st)) p.z = Math.max(0, p.z - 1); return;
      case 'hh': for (const p of da(st)) p.z = 0; return;
      case 'p+': gewinne(st, ctx.P, r, pool); return;
      case 'B+': gewinne(st, k.B, r, pool); return;
      case 'p~': st.faden.push({ k: 'wildfreund', p: ctx.P, s: st.schritt, ort: k.ort }); return;
      case 'p!': st.faden.push({ k: 'wildfeind', p: ctx.P, s: st.schritt, ort: k.ort }); return;
      case 'bad': st.bad++; return;
      case 'gefahr': if (ctx.W) { if (st.bad >= 2) { ctx.W.z = 3; st.tod = { u: ctx.W.u }; } else ctx.W.z = Math.min(3, ctx.W.z + 1); } return;
      case 'geht': if (ctx.W) { ctx.W.weg = st.nr; st.faden.push({ k: 'verlassen', p: { ...ctx.W }, u: ctx.W.u, s: st.schritt, ort: k.ort }); st.team = st.team.filter(p => p !== ctx.W); } return;
      case 'zurueck': { const f = st.szene.faden; if (f) { const n = gewinne(st, f.p, r, pool); if (n) { n.v = 2; n.lv = f.p.lv || 0; n.m = f.p.m || []; } } return; }
      case 'stirbt': { const p = st.team.find(x => x.u === (st.tod ? st.tod.u : ctx.W?.u)); if (p) { p.tot = true; st.tote.push({ name: p.name, id: p.id, img: p.img, ort: k.ort, nr: st.nr, m: p.m, wie: st.kampf ? `fiel in ${k.ort} im Kampf gegen ${st.kampf.f.name}` : `starb in ${k.ort}, weil du zu lange nicht umgekehrt bist` }); st.team = st.team.filter(x => x !== p); st.tod = { ok: 1, p }; fl.verlust = 1; for (const q of da(st)) q.v = klemm(q.v - 1, -1, 5); } if (st.kampf) { st.kampf = null; fl.nied = 1; } return; }
      case 'gerettet': { const p = st.tod && st.team.find(x => x.u === st.tod.u); if (p) { p.z = 2; erinnere(p, `wäre in ${k.ort} beinahe gestorben`); } st.tod = null; st.bad = 0; if (st.kampf) { st.kampf = null; fl.nied = 1; } return; }
      case 'vorbei': st.tod = null; return;
      case 'wandel': { const q = pool.find(x => x.id === ctx.W?.neuId); if (q) { const alt = ctx.W.name; Object.assign(ctx.W, { id: q.id, dex: q.dex, name: q.name, en: q.en, th: q.th, tut: q.tut, spur: q.spur, typ: q.typ, hp: q.hp, weak: q.weak, img: q.img, von: q.von }); erinnere(ctx.W, `war einmal ein ${alt}`); ctx.neu = q; entwicklung(st, pool); } return; }
      case 'fadenweg': if (st.szene.faden) st.faden = st.faden.filter(f => !(f.k === st.szene.faden.k && f.s === st.szene.faden.s)); return;
    }
  }

  // ---------- Eine Antwort wählen ----------
  function waehle(st, i, pool, r = Math.random) {
    const sz = st.szene, a = sz.opts[i]; if (!a) return st;
    // Antwort und Folge ergeben zusammen einen Absatz; alte Spielstände haben noch Stichworte statt Sätze
    let satz = /^(Du |„)/.test(a.l) ? a.l + ' ' : a.b === 'kaempfer' || a.b === 'tauschK' ? `Du schickst ${st.team.find(p => p.u === a.w)?.name} nach vorn. ` : '';
    st.verlauf = [...(st.verlauf || []), sz.folge, ...sz.text].filter(Boolean).slice(-16);
    const wer = u => st.team.find(p => p.u === u) || null;
    const ctx = { W: wer(a.w || sz.W) || partnerFuer(st, r), W2: wer(sz.W2), P: sz.P, F: sz.F }; st.folge = '';
    if (a.b) {
      if (a.b === 'erster') { const p = st.wahl[a.i], n = gewinne(st, p, r, pool); n.v = 2; n.m = ['war von Anfang an dabei']; merkP(st, p); delete st.wahl; st.folge = fuell(st, { W: n }, eins(D.ersterFolge, r), r); st.plan = ['zwischen']; }
      else if (a.b === 'weg') { kapitelStart(st, pool, r, a.art, a.ort); st.folge = satzAus(st, ctx, D.reiseArt[a.art] || D.reise, r); }
      else if (a.b === 'tausch') { const p = wer(a.w); st.team = st.team.filter(x => x !== p); st.faden.push({ k: 'verlassen', p: { ...p }, s: st.schritt, ort: st.kap.ort }); const q = st.voll; st.voll = null; gewinne(st, q, r, pool); st.folge = 'Es bleibt noch eine Weile stehen und sieht euch nach, und als du dich das nächste Mal umdrehst, ist es fort.'; }
      else if (a.b === 'nein') { st.folge = 'Es versteht dich schneller, als dir lieb ist, und geht, ohne sich noch einmal umzusehen.'; st.voll = null; }
      else if (a.b === 'kaempfer') { st.kampf.w = a.w; st.folge = fuell(st, { W: wer(a.w) }, eins(vorteil(wer(a.w), st.kampf.f) > 0 ? D.trittGut : vorteil(wer(a.w), st.kampf.f) < 0 ? D.trittSchlecht : D.tritt, r), r); }
      else if (a.b === 'tauschK') { st.kampf.w = a.w; st.folge = fuell(st, { W: wer(a.w) }, eins(vorteil(wer(a.w), st.kampf.f) > 0 ? D.trittGut : D.tritt, r), r); st.kampf.mom += .6; st.kampf.n++; st.folge = satz + st.folge; satz = ''; if (kampfFertig(st)) return kampfEnde(st, st.kampf.mom >= 0, pool, r); }
      else if (a.b === 'ding') { const d = D.kampfDing[a.it]; nimm(st, a.it); const W = kaempfer(st); st.folge = fuell(st, { W }, d[1], r); if (d[3]) W.z = Math.max(0, W.z - d[3]); st.folge = satz + st.folge + schlag(st, d[2], r); satz = ''; if (!st.tod && kampfFertig(st)) return kampfEnde(st, st.kampf.mom >= 0, pool, r); }
      else if (a.b === 'flucht') { st.folge = satz + fuell(st, ctx, eins(D.flucht, r), r); return kampfEnde(st, false, pool, r, true); }
      st.folge = satz + st.folge; return weiter(st, pool, r);
    }
    const s = NACH_ID[sz.id], o = s.o[a.n]; let erg = o.r[0]; if (!satz) satz = fuell(st, ctx, o.l, r) + ' ';
    if (o.risk && o.r[1]) { const c = .56 + (ctx.W ? ctx.W.v * .03 : 0) - st.kap.uhr * .03; if (r() > c) erg = o.r[1]; }
    const inK = !!st.kampf; ctx.q = null;
    if (a.it && erg.e.includes('i-')) nimm(st, a.it);
    st.folge = satz + fuell(st, ctx, erg.t, r); // Text vor den Wirkungen, damit Namen noch stimmen
    for (const m of erg.m) { let t = fuell(st, ctx, m.t, r); if (/^([a-zäöü]|\{\w\.)/.test(m.t)) t = t[0].toLowerCase() + t.slice(1); /* Nebensatz, kein Satzanfang */ if (m.wer === 'W') { if (ctx.W) erinnere(ctx.W, t); } else { const f = figRolle(st, m.wer); if (f) { f.m = t; f.ort = st.kap.ort; f.mnr = st.nr; } } }
    for (const e of erg.e) wirke(st, ctx, e, pool, r);
    if (ctx.neu) st.folge = satz + fuell(st, ctx, erg.t.replace(/\{ALT\}/g, ctx.W.m[0].slice(15)), r);
    if (s.a === 5) st.kap.schluss = st.folge;
    if (inK && st.kampf && ctx.q != null) { st.folge += schlag(st, ctx.q, r); if (!st.tod && kampfFertig(st)) return kampfEnde(st, st.kampf.mom >= 0, pool, r); }
    return weiter(st, pool, r);
  }
  // Heilendes aus dem Beutel, jederzeit
  const HEIL = { salbe: 2, beeren: 1, gegengift: 1 };
  function heile(st, k, u) { const p = st.team.find(x => x.u === u); if (!p || !HEIL[k] || !p.z || !st.beutel.some(i => i.k === k)) return false; nimm(st, k); p.z = Math.max(0, p.z - HEIL[k]); p.v = Math.min(5, p.v + 1); return true; }

  root.Pokestory = { neu, waehle, wesenVon, artVon, heile, HEIL, SZENEN, NACH_ID, parse, gilt, kann, TAGS, da, D, erinnere, entwicklung };
  if (node) module.exports = root.Pokestory;
})(typeof self !== 'undefined' ? self : globalThis);
