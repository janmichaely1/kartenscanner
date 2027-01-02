/* Groudon gegen Kyogre (Jan, 02.01.2027): Event in Hoenn. Die beiden kämpfen in der Mitte der Arena, man wählt vorher eine Seite, das Team hilft mit.
   Der Kampf ist vorbei, sobald einer der beiden besiegt ist. Gewonnen: 10 gewonnene Stufen lang das passende Wetter und eine starke Attacke. Ganz selten beendet Rayquaza den Streit.
   Hier: Karten, Regeln (regeln, eingehängt in cardlocke.js), Ablauf im Kampf (Streit, sim.streit), Zeichnen und Fenster. Arena: arena-urzeit.js. Zahlen von Claude, außer den 10 Stufen. */
(function (root) {
  'use strict';
  const NA = typeof module !== 'undefined' && module.exports ? require('./neue-attacken.js') : root.NeueAttacken; // Zenitstürmer
  const T = 'https://assets.tcgdex.net/de/xy/', karte = (id, kurz, type, hp, dmg, atk, atkEn, retreat, weak) => ({ id, name: kurz + ' EX', en: kurz + ' EX', kurz, img: T + id.replace('-', '/') + '/low.webp', type, hp, dmg, atk, atkEn, retreat, weak: [weak], resist: [], rarEn: 'Ultra Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: true });
  const SEITEN = {
    groudon: { n: 'Groudon', wx: 'sun', mv: 'Vulkan', sk: 'Fu', en: 'Fire', col: '#ff7a3c', x: 62, karte: karte('xy5-85', 'Groudon', 'Fighting', 180, 130, 'Riesiger Riss', 'Massive Rend', 4, 'Grass') },
    kyogre: { n: 'Kyogre', wx: 'rain', mv: 'Tsunami', sk: 'Wu', en: 'Water', col: '#3c9cff', x: 154, karte: karte('xy5-54', 'Kyogre', 'Water', 180, 140, 'Gigantischer Strudel', 'Giant Whirlpool', 4, 'Grass') }
  };
  const RAY = karte('xy6-60', 'Rayquaza', 'Dragon', 180, 130, 'Drachenhieb', 'Dragon Strike', 2, 'Fairy'), andere = k => k === 'groudon' ? 'kyogre' : 'groudon';
  const STUFEN = 10, HP_FREUND = 0.9, HP_FEIND = { groudon: 3.7, kyogre: 2.3 }, SCHADEN = 0.35, RAY_P = 0.1, RAY_T = [7, 12]; // so viele gewonnene Stufen hält das Wetter (Liste) · KP-Faktoren der beiden · Schadensfaktor des Gegners · Chance auf Rayquaza und wann es kommt (Sekunden)
  const MITTE = 206, WX_T = 8, TREU = 0.85, REIN = 0.9, RUF = 1.2, AUS = 0.8, STOSS = 0.25, HOCH = 26; // Höhe der beiden im Bild · so oft wechselt das Wetter · Anteil der Zeit, in der der Gegner auf seinen Erzfeind zielt · Rayquaza: Anflug, Ruf, Ausklang nach der Böe, Anteil der max. KP, den Zenitstürmer den beiden abzieht (nie ganz), Flughöhe

  // ---------- Regeln des Runs. h: Helfer aus cardlocke.js ----------
  function regeln(h) {
    const zug = S => ({ ...h.B.moveNamed(S.mv) }), wesen = (S, level, hpMul, dmgMul) => ({ id: S.karte.id, level, elite: true, hpMul, dmgMul, moves: [zug(S), null], sk: { [S.sk]: 1 } }); // im Kampf schon mit Armageddon und Sintflut (Jan, 02.01.2027)
    return {
      urzeitWahl(run, k, rnd) { // Seite gewählt: gleich der Kampf
        const e = run.event; if (!e || e.type !== 'urzeit' || e.lohn || !SEITEN[k] || !run.team.length) return null; const lv = h.eliteLevel(run), ray = rnd() < RAY_P ? { ray: RAY_T[0] + rnd() * (RAY_T[1] - RAY_T[0]) } : {};
        run.event = null; run.phase = 'fight'; run.urzeit = 1; return run.beg = { art: 'urzeit', seite: k, ...ray, freund: wesen(SEITEN[k], lv, HP_FREUND, 1), team: [wesen(SEITEN[andere(k)], lv, HP_FEIND[andere(k)], SCHADEN)] };
      },
      urzeitWeg(run) { if (!run.event || run.event.type !== 'urzeit' || run.event.lohn) return false; run.urzeit = 1; h.endEvent(run); return true; }, // einmal je Run, auch wenn man weitergeht
      urzeitEnde(run, won, rnd, b) { // Wetter, Skill und, wenn es da war, Rayquaza
        if (!won) return null; const S = SEITEN[b.seite]; run.urWx = { k: S.wx, bis: run.wins + STUFEN }; let nach = null;
        if (b.rayDa) { run.gast = { ...(run.gast || {}), [RAY.id]: RAY }; nach = { type: 'snatch', lati: 'rayquaza', from: RAY.kurz, leg: { id: RAY.id, level: Math.max(h.legendLevel(run.stage), h.newLevel(run)) + h.neuPlus(run), shiny: true, moves: [h.B.moveNamed('Zenitstürmer'), null] } }; }
        run.event = { type: 'urzeit', lohn: h.wachse(run, S.en, rnd) || 1, seite: b.seite, ...(nach ? { nach } : {}) }; return null;
      },
      urzeitLohn(run) { const e = run.event; if (!e || e.type !== 'urzeit' || !e.lohn) return null; h.endEvent(run); return e; } // Skill gesehen, weiter
    };
  }
  const wetter = run => run && run.urWx && run.wins < run.urWx.bis ? run.urWx.k : null, rest = run => wetter(run) ? run.urWx.bis - run.wins : 0;
  const hat = b => !!b && b.art === 'urzeit';

  // ---------- Kampf ----------
  const stell = L => { for (const f of L) { const k = Object.keys(SEITEN).find(k => SEITEN[k].karte.id === (f && f.cid) || f && f.helfer === k); if (k) { f.x = SEITEN[k].x; f.y = MITTE; f.noDrop = true; } } }; // beide stehen schon in der Mitte
  class Streit { // sim.streit
    constructor(sim, b, rayF) {
      this.sim = sim; this.b = b; this.ray = rayF || null; this.at = rayF ? b.ray : Infinity; this.art = null; this.da = false; this.freund = sim.slots.find(f => f && f.helfer); this.feind = sim.slots.find(f => f && f.team === 'e'); this.ende = null;
      this.wxAt = 0; this.wx = SEITEN[andere(b.seite)].wx; this.zielAt = 0; this.treu = true; stell(sim.slots); if (rayF) { rayF.alive = false; rayF.zuschauer = rayF.noDrop = rayF.wild = true; rayF.enterT = -9; }
    }
    ziel(a) { // der Gegner hat es meistens auf seinen Erzfeind abgesehen
      if (a !== this.feind || !this.freund.alive || this.freund.sh) return null; const t = this.sim.t; if (t >= this.zielAt) { this.zielAt = t + 3; this.treu = this.sim.rnd() < TREU; } return this.treu ? this.freund : null;
    }
    step() {
      const S = this.sim, t = S.t; if (this.ende) return;
      if (!this.feind.alive) return void (this.ende = 'p'); if (!this.freund.alive) return void (this.ende = 'e');
      if (S.limit && S.zeit >= S.limit && !this.da) { this.zeitUm = true; return void (this.ende = this.freund.hp / this.freund.maxHp >= this.feind.hp / this.feind.maxHp ? 'p' : 'e'); } // Zeit um: Es zählt, wer von den beiden noch mehr übrig hat
      if (!this.da && t >= this.wxAt && S.env) { this.wxAt = t + WX_T; S.env.weather(this.wx, Infinity); this.wx = this.wx === 'sun' ? 'rain' : 'sun'; } // Sonne und Regen ringen miteinander
      if (!this.da && t >= this.at) { this.da = true; this.t0 = t; for (const o of S.neu) o.aus = true; if (S.env) S.env.wx = null; S.events.push({ e: 'streit', art: 'ray', t }); }
      if (!this.da) return; // ab hier: Rayquaza ist da, alle halten still und niemandem passiert mehr etwas
      S.pending.length = S.shots.length = S.zones.length = S.booms.length = 0;
      for (const f of S.alive()) { f.invulnUntil = t + 0.5; f.next = Math.max(f.next, t + 0.5); for (const m of f.moves) if (m.next) m.next = Math.max(m.next, t + 0.5); f.windT = 0; }
      if (!this.ruf && t >= this.t0 + REIN) { this.ruf = true; S.events.push({ e: 'streit', art: 'ruf', t }); }
      if (!this.zug && t >= this.t0 + REIN + RUF) S.neu.push(this.zug = this.zenit(t)); // Zenitstürmer quer über die Map, mitten durch beide
      if (this.zug && this.zug.weg) { if (!this.aus) this.aus = t + AUS; if (t >= this.aus) this.ende = 'p'; }
    }
    zenit(t) { // die Bahn geht durch beide hindurch und auf beiden Seiten aus dem Bild. nur: trifft niemanden sonst, die Böe drückt den einen nach links und den anderen nach rechts
      const [a, b] = [this.freund, this.feind].sort((p, q) => p.x - q.x), l = Math.hypot(b.x - a.x, b.y - a.y), ux = l > 20 ? (b.x - a.x) / l : 1, uy = l > 20 ? (b.y - a.y) / l : 0, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, r = Math.min(170 / Math.max(0.2, ux), 260), d = NA.DEF.zenit;
      return { n: 'zenit', a: this.ray, def: d, k: d.k, t0: t, x: 108, y: MITTE, x0: 108, y0: MITTE, hit: new Set(), eigen: true, until: Infinity, nur: [this.freund, this.feind], stoss: STOSS, B: { x: mx - ux * r, y: my - uy * r, ux, uy, L: 2 * r, lx: 108, ly: MITTE } };
    }
  }

  // ---------- Zeichnen (Arena in battle.js) ----------
  const JADE = ['#4affa0', '#c8ffe0', '#ffe060'];
  function malen(A, t) { // Rayquaza über allem
    const L = A.sim.streit; if (!L || !L.da || L.zug) return; const f = L.ray, g = A.ctx, V = A.view, u = Math.min(1, (t - L.t0) / REIN), q = 1 - (1 - u) ** 3, x = 108, y = V.y - 60 + (168 - V.y + 60) * q, k = 1.55;
    g.save(); const v = g.createLinearGradient(0, V.y, 0, y); v.addColorStop(0, 'rgba(120,255,190,0)'); v.addColorStop(1, 'rgba(120,255,190,0.5)'); g.fillStyle = v; g.beginPath(); g.moveTo(x - 7, V.y - 10); g.lineTo(x + 7, V.y - 10); g.lineTo(x + 34, y - 20); g.lineTo(x - 34, y - 20); g.fill(); // Lichtsäule vom Himmel
    if (L.ruf) for (let i = 0; i < 4; i++) { const p = ((t - L.t0 - REIN) / 1.3 + i / 4) % 1; g.globalAlpha = (1 - p) * 0.85; g.strokeStyle = JADE[i % 2]; g.lineWidth = 3.4 * (1 - p) + 0.6; g.beginPath(); g.ellipse(x, MITTE, 20 + p * 140, (20 + p * 140) * 0.62, 0, 0, 6.2832); g.stroke(); }
    g.globalAlpha = 0.35; g.fillStyle = '#04140c'; g.beginPath(); g.ellipse(x, MITTE + 4, 34 * q, 9 * q, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    const h = HOCH + Math.sin(t * 3) * 2.5; g.translate(x, y - h); g.rotate(Math.sin(t * 2) * 0.03); g.scale(k, k); f.x = f.y = 0; f.alive = true; try { A.drawFighter(f, t); } finally { f.alive = false; g.restore(); }
    if (Math.random() < 0.7) A.part(x + (Math.random() - 0.5) * 90, y - h - 40 * Math.random(), (Math.random() - 0.5) * 20, 20, 0.8, JADE[Math.random() * 3 | 0], 2, 0);
  }
  function ereignis(A, ev, t) {
    if (ev.art === 'ray') { A.img(A.sim.streit.ray); A.shakeUntil = Math.max(A.shakeUntil, t + 0.5); }
    else if (ev.art === 'ruf') { A.num(108, 120, 'ZENITSTÜRMER!', JADE[0]); A.flashCol = '#c8ffe0'; A.flashUntil = t + 0.14; A.shakeUntil = Math.max(A.shakeUntil, t + 0.5); A.burst(108, 150, 40, JADE, 120, 0.9, 0); }
    if (A.opts.onStreit) A.opts.onStreit(ev);
  }

  // ---------- Fenster (app.js). o = { esc, bild(karte), level } ----------
  const wxTxt = k => root.Battle.AR.WEATHER[k];
  function fenster(o) {
    return '<div class="wegP urP" style="--ec:#ffb04a"><h3>Groudon gegen Kyogre</h3><p>Land gegen Meer! Auf wessen Seite kämpft dein Team?</p><div class="evWays">' + Object.keys(SEITEN).map(k => { const S = SEITEN[k], W = wxTxt(S.wx);
      return '<button data-urzeit="' + k + '" style="--uc:' + S.col + '">' + o.bild(S.karte) + '<b>' + S.n + '</b><span>' + W.em + ' ' + W.l + ' für ' + STUFEN + '\u00a0Stufen</span><span>Skill: ' + o.esc(root.Skills.URZEIT[S.sk].n) + '</span></button>'; }).join('') +
      '</div><p class="muted">Der andere wird dein Gegner: Level ' + o.level + '. Wird einer der beiden besiegt, ist der Kampf vorbei.</p><div class="clBtns"><button id="clUrWeg">Weitergehen</button></div></div>';
  }
  const bereit = b => '<div class="wegP urP" style="--ec:' + SEITEN[b.seite].col + '"><h3>Groudon gegen Kyogre</h3><p>Du kämpfst für ' + SEITEN[b.seite].n + '.</p><p class="muted">Gegner: ' + SEITEN[andere(b.seite)].n + ' · Level ' + b.team[0].level + '</p></div>'; // nach einem Abbruch
  const zeile = run => { const k = wetter(run), W = k && wxTxt(k), n = rest(run); return W ? '<p class="muted">' + W.em + ' ' + W.l + ' · noch ' + n + (n === 1 ? ' Stufe' : ' Stufen') + '</p>' : ''; }; // vor dem Kampf: wie lange das Wetter noch anhält
  function meldung(b, won, streit) { // nach dem Kampf
    const S = SEITEN[b.seite], G = SEITEN[andere(b.seite)], W = wxTxt(S.wx); if (b.rayDa) return '<b>Rayquaza beendet den Streit!</b><br>Groudon und Kyogre ziehen sich zurück.<br>' + W.em + ' ' + W.l + ' für ' + STUFEN + ' Stufen.';
    const z = streit && streit.zeitUm ? '<br>⏱️ Zeit um! ' + (won ? S.n : G.n) + ' hat noch mehr KP.' : ''; return won ? '<b>' + S.n + ' gewinnt!</b>' + z + '<br>' + G.n + ' zieht sich zurück.<br>' + W.em + ' ' + W.l + ' für ' + STUFEN + ' Stufen.' : '<b>' + G.n + ' gewinnt.</b>' + z + '<br>' + S.n + ' zieht sich zurück.';
  }
  root.Urzeit = { SEITEN, RAY, STUFEN, HP_FREUND, HP_FEIND, RAY_P, andere, regeln, wetter, rest, hat, stell, Streit, malen, ereignis, fenster, bereit, zeile, meldung, karten: () => [SEITEN.groudon.karte, SEITEN.kyogre.karte] };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Urzeit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
