// Arenen, gemeinsamer Teil: Zwischenspeicher der Hintergründe, Verteilung auf die gemalten Arenen, Ereignisse (Partikel, Texte, Wackeln) und Ereignisname.
// Gemalt wird seit v317 in arena-hd.js (Leuchtpilzwald, Grundbausteine), arena-hd2.js (Hintergründe) und arena-hd3.js (Bewegtes, Objekte, Wetter).
// Wird von battle.js (Arena) benutzt; g = Arena-Zeichner mit R, disc, ringPx, linePx, boltPx, part, burst, num.
(function (root) {
  const AR = root.Arenas, H = root.ArenaHD, H3 = root.ArenaHD3, mycel = g => g.sim.arenaId === 'mycel';
  // höchstens zwei große Hintergründe im Speicher (je rund 6 MB), Vorschaubilder klein und dauerhaft
  const BIG = new Map(), SMALL = {}, VOR = new Map(); // VOR: im Voraus gemalt, noch nicht gebraucht
  function bg(id, small) { if (small) return SMALL[id] || (SMALL[id] = H.bg(id, true)); let b = BIG.get(id); if (b) BIG.delete(id); else { b = VOR.get(id) || H.bg(id); VOR.delete(id); } BIG.set(id, b); if (BIG.size > 2) BIG.delete(BIG.keys().next().value); return b; }
  // Hintergrund im Voraus malen (arena-worker.js), damit das Spiel beim Betreten nicht stehen bleibt. Ergebnis true = liegt bereit; false = geht hier nicht, bg malt dann wie immer sofort
  const DATEIEN = ['turm', 'johto', 'nevaio', 'arenas', 'arena-hd', 'arena-hd2', 'arena-hd3', 'arena-dorf', 'arena-burg', 'arena-eis', 'arena-wrack', 'arena-rose', 'arena-drache', 'arena-biome', 'arena-kanto', 'arena-wald', 'arena-hain', 'arena-insel', 'arena-strand', 'arena-schlucht', 'arena-turm', 'arena-himmel', 'arena-stadion', 'arena-champion', 'arena-tempel', 'arena-vulkan', 'arena-hoehle', 'arena-rocket', 'arena-riff', 'arena-johto', 'arena-zornsee', 'arena-dukatia', 'arena-hoenn', 'arena-nevaio', 'arena-weg', 'attack-fx'], da = id => BIG.has(id) || VOR.has(id), JOBS = new Map();
  let W = null, aus = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap, ruhe = 0;
  const ende = () => { if (W) W.terminate(); W = null; const L = [...JOBS.values()]; JOBS.clear(); for (const j of L) { clearTimeout(j.to); j.ok(false); } };
  // Aufwendige Modelle einer Arena (K.WARM) nacheinander in Pausen rechnen, damit der Kampf ohne Ruckler beginnt
  const bildId = sim => (sim.arenaId || 'classic') + (sim.jahr != null && (AR.ARENAS[sim.arenaId] || {}).jahre ? '@' + sim.jahr : ''); // Arenen mit Jahreszeiten haben je Jahreszeit ein eigenes Bild
  const warm = bild => { const [id, jahr] = bild.split('@'), f = H.kit.WARM[id], wand = (AR.ARENAS[id].obst || []).some(o => o.kind === 'crackwall') && H.kit.WANDWARM; if (!f && !wand) return; const S = Math.max(2, Math.min(6, Math.round(innerWidth * (root.devicePixelRatio || 1) / AR.ARENAS[id].view.w))), L = [...(f ? f(S, jahr) : []), ...(wand ? wand(id, S) : [])], los = root.requestIdleCallback ? fn => root.requestIdleCallback(fn, { timeout: 1500 }) : fn => setTimeout(fn, 60), weiter = () => { const m = L.shift(); if (!m) return; try { m(); } catch (e) { return; } los(weiter); }; los(weiter); };
  function vor(id) {
    if (da(id)) return Promise.resolve(true); const A = AR.ARENAS[id.split('@')[0]]; if (aus || !A || A.jahre && !id.includes('@')) return Promise.resolve(false);
    if (JOBS.has(id)) return JOBS.get(id).p;
    const j = {}; j.p = new Promise(ok => { j.ok = ok; }); j.to = setTimeout(() => { aus = true; ende(); }, 15000); JOBS.set(id, j); clearTimeout(ruhe);
    try {
      if (!W) {
        const src = n => [...document.scripts].map(s => s.src).find(s => new RegExp('/' + n + '\\.js(\\?|$)').test(s));
        W = new Worker('arena-worker.js?v=1'); W.onerror = () => { aus = true; ende(); };
        W.onmessage = e => { const { id, bild } = e.data, q = JOBS.get(id); if (!q) return; JOBS.delete(id); clearTimeout(q.to);
          if (bild && !da(id)) { VOR.set(id, bild); if (VOR.size > 2) VOR.delete(VOR.keys().next().value); warm(id); } q.ok(!!bild); if (!JOBS.size) ruhe = setTimeout(ende, 20000); };
        W.postMessage({ load: DATEIEN.map(src) });
      }
      W.postMessage({ id });
    } catch (e) { aus = true; ende(); }
    return j.p;
  }
  // Hintergrund zu Kampfbeginn. Hat die Jahreszeit gewechselt (sim.jahrAlt), bleibt das Bild davor in g.altBg, arena-nevaio.js blendet um. Ist das neue noch nicht gemalt, steht solange das alte da (g.wartBg), der Wechsel beginnt dann bei g.bgT0
  function bgVon(g) {
    const S = g.sim, id = bildId(S), alt = S.jahrAlt != null && id.includes('@') ? S.arenaId + '@' + S.jahrAlt : ''; g.bgT0 = 0; if (!alt || !da(alt)) return bg(id);
    g.altBg = bg(alt); if (da(id) || aus) return bg(id); g.wartBg = true; vor(id).then(() => { g.bg = bg(id); if (g.hd) g.bg = H.fit(g.bg, g.view, g.S); g.wartBg = false; g.bgT0 = Math.max(0, S.t); }); return g.altBg;
  }
  // unter den Karten: Kulisse, Flächen, Geräte im Boden, Warnkreise
  function under(g, t) { if (!g.sim.env || g.sim.arenaId === 'classic') return H3.classic(g, t); /* Steinring hat nur mit festem Wetter eine Umgebung */ if (mycel(g)) { H.under(g, t); H3.boden(g, t); } else H3.under(g, t); }
  // über den Karten: Ausbrüche, Geister, Fundstücke, Wetter, Ereignisname
  function over(g, t) {
    const E = g.sim.env, V = g.view, ctx = g.ctx; if (!E) return; H3.over(g, t); if (mycel(g)) H.over(g, t);
    const KL = H.kit.KLIPP, klipp = KL && E.wx && E.wx.k !== 'dark' && KL[g.sim.arenaId]; if (klipp) { ctx.save(); klipp(g, ctx); } // Wetter nur in einem Teil des Bildes (Luftkuppel der Unterwasserruine)
    if (E.wx && !H.weather(g, E.wx, t, V)) H3.weather(g, E.wx, t, V); if (klipp) ctx.restore(); if (E.gust) H3.weather(g, E.gust, t, V);
    if (g.title && t - g.title.t0 < 2) { const q = (t - g.title.t0) / 2, s = g.title.s, w = g.titelW(s, 11, V.w - 40), x = V.x + V.w / 2, y = g.titelY(), k = Math.min(1, q * 8), fo = Math.min(1, (1 - q) * 6), hw = (w / 2 + 14) * k; al(g, 0.72 * fo, () => { g.R('#0c0814', x - hw, y - 5, hw * 2, 20); g.R(g.title.c, x - hw, y - 6, hw * 2, 1); g.R(g.title.c, x - hw, y + 15, hw * 2, 1); }); if (k > 0.9) al(g, fo, () => g.titel(s, x, y + 5, 11, '#ffffff', V.w - 40, true)); }
  }
  const al = (g, v, fn) => { const o = g.ctx.globalAlpha; g.ctx.globalAlpha = o * v; fn(); g.ctx.globalAlpha = o; };
  const smoke = (g, x, y, n, c = ['#d8d4e0', '#a8a4b4']) => { for (let i = 0; i < n; i++) g.part(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 26, -8 - Math.random() * 22, 0.7 + Math.random() * 0.5, c[i % c.length], 2); };
  const ICON = { heal: ['#ff5a7a', '#ffd0d8'], haste: ['#5ad8ff', '#e0f8ff'], shield: ['#8aa8d8', '#ffffff'], power: ['#ffb02e', '#fff4b0'], ...AR.FUND_COL };
  const PORT = { sun: ['#fff4b0', '#ffd04d', '#e8862a', '#8a4a14'], ghost: ['#e8d8ff', '#a86aff', '#5a2aa8', '#1a0a30'], leaf: ['#e0ffc0', '#8ae85a', '#2aa84a', '#0c3a1a'], cherry: ['#fff0f4', '#ffb4cc', '#f06a9c', '#8a2450'], fairy: ['#ffe0fc', '#c89aff', '#7a3ae0', '#1a0c44'], frost: ['#ffffff', '#8af0ff', '#2a9ae0', '#0c3468'] };

  // ======== Ereignisse der Simulation → Partikel, Texte, Wackeln ========
  const TITLE_C = { finale: '#ffe28a', meteor: '#ff6a1f', quake: '#c8a070', icefall: '#9fe7ff', arrows: '#ff5a4a', tide: '#3ab0d4', sunbeam: '#ffe88a', ghosts: '#a88aff', sun: '#ffb02e', rain: '#3fa7ff', hail: '#c8f4ff', storm: '#ffe14d', sandstorm: '#e8b85a', blizzard: '#d4ecff', fog: '#b8b4d8', dark: '#6a5a9a', wind: '#e8f8ff', spores: '#ff9cf0', wisps: '#8affe0', siege: '#ffb04a', farrows: '#ff8a3a', ram: '#ffb04a', coldwave: '#a8ecff', surf: '#7ae0e8', twister: '#e4eefc', kraken: '#e06a9a', petals: '#ff9cc4', leaves: '#ffb04a', laser: '#ff5a6a', giftgas: '#c88aff', kran: '#ffcf48', leck: '#8cdcff', ...root.Johto.FARBEN, ...root.Nevaio.FARBEN };
  const RUB = { rootgate: ['#5a3a22', '#7a5434', '#3a8a30'], icegate: ['#ffffff', '#bfe6f8', '#6ab0d8'], icewin: ['#ffffff', '#d4f2ff', '#8cccf0'], cabin: ['#8a5a3c', '#d8a470', '#ffd95a'], crypt: ['#5a5668', '#3a3848', '#8a88a0'], cell: ['#8a869a', '#b0aec4', '#5a5668'], hollow: ['#6a4c64', '#a8849a', '#4cb486'] };
  function event(g, ev) {
    const FX = H.kit.FX[g.sim.arenaId], brk = g.brk, wfx = g.wfx; if (FX && FX(g, ev)) { if (ev.v === 'reveal' && ev.kind === 'crackwall') { g.brk = brk; g.wfx = wfx; } return; } // Arena mit eigenen Effekten; Trümmer und Staub der rissigen Wand kommen schon aus K.WAND
    const t = g.sim.t, x = ev.x, y = ev.y, shake = (d, a) => { g.shakeUntil = Math.max(g.shakeUntil, t + d); g.quakeUntil = Math.max(g.quakeUntil, t + d); g.shakeAmp = Math.max(g.shakeAmp, a || 2); }, glow = (r, c, c2, d = 0.4) => g.glows.push({ x, y: y - 6, r, c, c2, t0: t, dur: d }), B = (P, dur = 0.3, bolt) => (g.beams = (g.beams || []).filter(b => t - b.t0 < b.dur)).push({ x0: ev.x0, y0: ev.y0, x, y, P, t0: t, dur, bolt, seed: Math.random() * 99 });
    const EL = ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'];
    switch (ev.v) {
      case 'event': case 'weather': g.title = { s: ev.n, t0: t, c: TITLE_C[ev.k] || '#ffffff' }; if (ev.k === 'quake') { shake(1.4, 3); } if (ev.k === 'spores') g.sporeT = t; break;
      case 'impact': {
        const k = ev.kind; if (k === 'meteor') { shake(0.3, 4); glow(24, '#ff6a1f', '#fff36b', 0.45); g.decal('fire', x, y + 2, 16, 6); g.burst(x, y - 4, 34, ['#ffb02e', '#ff6a1f', '#3a1a10', '#fff36b'], 90, 0.8, 120, 2); }
        else if (k === 'icicle') { glow(15, '#9fe7ff', '#ffffff'); g.burst(x, y - 6, 26, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 70, 0.6, 130, 2); shake(0.12, 2); }
        else if (k === 'rock') { g.burst(x, y - 4, 24, ['#8a7868', '#5a4a40', '#2a211c', '#c8b8a0'], 60, 0.7, 140, 2); shake(0.18, 2); g.decal('fighting', x, y + 2, 10, 5); }
        else if (k === 'volley' || k === 'farrow') { g.pfeile = (g.pfeile || []).filter(p => t - p.t0 < 1.6); for (let i = 0; i < (k === 'volley' ? 4 : 2); i++) g.pfeile.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 9, t0: t }); g.burst(x, y - 3, 10, k === 'farrow' ? ['#ffb02e', '#ff6a1f', '#fff36b'] : ['#d8c4a0', '#ffffff'], 40, 0.4, 60); }
        else if (k === 'splitter') { shake(0.3, 4); smoke(g, x, y + 16, 18, ['#d8ccb8', '#a49a90']); if (H.kit.truemmer) H.kit.truemmer(g, x, y, 26, 1.5, 'holz'); }
        else if (k === 'siege') { shake(0.28, 4); glow(18, '#ffd8a0', '#ffffff', 0.3); if (H.kit.truemmer) H.kit.truemmer(g, x, y, 13, 1.2); smoke(g, x, y - 4, 16, ['#d8ccb8', '#a49a90', '#7c7684']); g.decal('fighting', x, y + 2, 12, 6); }
        else if (k === 'spore') { glow(17, '#ff7ae0', '#ffffff', 0.45); g.burst(x, y - 4, 24, ['#ffffff', '#ffc4f0', '#ff7ae0', '#a8fff0'], 55, 0.8, -10, 2); }
        else if (k === 'bolt') { g.beams = g.beams || []; g.beams.push({ x0: x + (Math.random() - 0.5) * 40, y0: g.view.y, x, y, P: EL, t0: t, dur: 0.28, bolt: true, seed: Math.random() * 99 }); glow(18, '#ffe14d', '#ffffff'); g.flashUntil = t + 0.06; g.flashCol = '#fffbe0'; g.burst(x, y - 4, 16, ['#ffe14d', '#ffffff'], 70, 0.4, 40); g.decal('electric', x, y + 2, 10, 4); }
        break; }
      case 'arrowfly': g.rows = (g.rows || []).filter(r => t - r.t0 < 0.5); g.rows.push({ y: ev.y, dir: ev.dir, t0: t }); break;
      case 'boom': { const P = { fire: ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f'], ice: ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], electric: EL }[ev.k]; shake(0.28, 3); glow(ev.r, P[2], P[0], 0.4); g.burst(x, y - 8, 40, P, 100, 0.7, 60, 2); g.strikes.push({ vis: 'boom', k: ev.k, x, y, r: ev.r, t0: t, dur: 0.5 }); g.decal(ev.k, x, y + 2, ev.r * 0.7, 6); g.num(x, y - 34, 'BUMM!', P[1]); break; }
      case 'puff': shake(0.18, 2); glow(ev.r, '#ff7ae0', '#ffffff', 0.55); g.burst(x, y - 8, 46, ['#ffffff', '#ffc4f0', '#ff7ae0', '#ffe89a'], 74, 1, -12, 2); g.num(x, y - 28, 'PUFF!', '#ffb0ec'); break;
      case 'bloom': if (ev.st === 'open') { glow(26, '#a8c8ff', '#ffffff', 0.8); g.burst(x, y - 4, 18, ['#ffffff', '#cfe0ff', '#b0ffcf'], 34, 0.9, -24); } else { g.burst(x, y - 6, 14, ['#7a6248', '#4a3a34', '#ff9a3c'], 28, 0.7, 40); g.num(x, y - 20, 'VERWELKT', '#c8a88a'); } break;
      case 'boing': glow(18, '#ffb040', '#ffffff', 0.4); g.burst(x, y - 4, 18, ['#ffe28a', '#ffffff', '#ffb947'], 60, 0.5, 60); g.num(x, y - 22, 'BOING!', '#ffd05a'); break;
      case 'thump': shake(0.16, 3); glow(20, '#ffe28a', '#ffffff', 0.35); g.burst(x, y, 24, ['#6cd0a0', '#2f8a7a', '#ffe28a', '#ffffff'], 62, 0.6, 90, 2); g.decal('fighting', x, y + 2, 10, 4); g.num(x, y - 34, 'RUMMS!', '#ffcc33'); break;
      case 'bite': shake(0.12, 2); g.burst(x, y - 12, 20, ['#ff5a94', '#ffffff', '#9affb8'], 64, 0.5, 60, 2); g.num(x, y - 34, 'HAPPS!', '#ff8ab4'); break;
      case 'wisp': glow(18, '#8affe0', '#ffffff', 0.5); g.burst(x, y - 12, 20, ['#ffffff', '#8affe0', '#9ad8ff'], 46, 0.7, -24); g.num(x, y - 34, 'IRRLICHT!', '#a8fff0'); break;
      case 'reveal': if (ev.kind === 'crackwall') shake(0.25, 2); else shake(0.4, 3), g.burst(x, y - 12, 44, RUB[ev.kind] || ['#8a8a8a', '#5a5a5a', '#bababa'], 80, 0.9, 130, 2); glow(ev.kind === 'crackwall' ? 16 : 26, '#ffe88a', '#ffffff', 0.9); g.title = { s: ev.kind === 'icewin' ? 'LICHT BRICHT HEREIN!' : ev.s === 'spring' ? 'HEILQUELLE ENTDECKT!' : 'SCHATZ ENTDECKT!', t0: t, c: '#ffe88a' }; break;
      case 'ignite': g.burst(x, y - 6, ev.small ? 10 : 20, ['#fff36b', '#ffb02e', '#ff6a1f'], 40, 0.6, -30); if (!ev.small) g.num(x, y - 22, 'ES BRENNT!', '#ff9a3c'); break;
      case 'douse': smoke(g, x, y - 6, 14); g.burst(x, y - 6, 10, ['#8fd3ff', '#e6f7ff'], 40, 0.4, 80); break;
      case 'grow': g.burst(x, y - 4, 16, ['#7ad84a', '#c8ffb0', '#3a9a34'], 30, 0.6, -20); break;
      case 'crust': smoke(g, x, y - 4, 24, ['#d8d4e0', '#8a8490', '#ffffff']); g.num(x, y - 20, 'ERSTARRT', '#c8c0c8'); break;
      case 'flare': glow(26, '#ff6a1f', '#fff36b'); g.burst(x, y - 4, 24, ['#ffb02e', '#ff6a1f', '#fff36b'], 60, 0.6, 60); break;
      case 'melt': smoke(g, x, y - 4, 20); g.num(x, y - 20, 'GESCHMOLZEN', '#8fd3ff'); break;
      case 'icebreak': shake(0.25, 3); g.burst(x, y - 4, 36, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 80, 0.7, 120, 2); g.num(x, y - 20, 'EIS BRICHT!', '#9fe7ff'); break;
      case 'freeze': g.burst(x, y - 4, 24, ['#ffffff', '#d4f6ff', '#9fe7ff'], 40, 0.6, 0); g.num(x, y - 20, 'GEFROREN', '#d4f6ff'); break;
      case 'charge': glow(26, '#ffe14d', '#ffffff'); g.num(x, y - 20, 'UNTER STROM!', '#ffe14d'); break;
      case 'gas': shake(0.3, 3); glow(34, '#a8e04a', '#fff36b', 0.5); g.burst(x, y - 6, 46, ['#c8f04a', '#ffb02e', '#ff6a1f', '#4a6a2a'], 90, 0.8, 20, 2); g.num(x, y - 26, 'GASEXPLOSION!', '#c8f04a'); break;
      case 'gate': shake(0.3, ev.on ? 4 : 2); if (ev.on) { g.num(108, 206, 'FALLGITTER!', '#ffb04a'); for (const v of [131]) g.burst(108, v, 18, ['#ffe9a0', '#aab2c8', '#d8c4a0'], 60, 0.5, 60, 2); } break;
      case 'anvil': glow(24, '#ff9a3c', '#fff36b', 0.5); g.burst(x, y - 12, 30, ['#fff36b', '#ffb02e', '#ffffff'], 80, 0.5, 90, 2); g.num(x, y - 30, 'GLÜHT!', '#ffb04a'); break;
      case 'alarm': shake(0.14, 2); glow(26, '#ffe89a', '#ffffff', 0.45); g.num(x, y - 34, 'ALARM!', '#ffd95a'); break;
      case 'ramhit': shake(0.5, 6); g.ramT = t; smoke(g, 92, y - 6, 14, ['#d8ccb8', '#a49a90']); smoke(g, 124, y - 6, 14, ['#d8ccb8', '#a49a90']); g.burst(108, y - 14, 30, ['#d8a470', '#ffe9a0', '#a49a90'], 80, 0.6, 90, 2); g.num(108, y - 34, 'RUMMS!', '#ffcc33'); break;
      case 'pitch': shake(0.2, 3); g.burst(x, y - 4, 26, ['#1c1420', '#4a3a44', '#ff9a3c'], 60, 0.6, 90, 2); g.num(x, y - 22, 'PECH!', '#ffb04a'); break;
      case 'flag': glow(30, '#ffe89a', '#ffffff', 0.6); g.burst(x, y - 30, 30, ['#ffe89a', '#ffffff', '#8ab0ff'], 56, 0.8, 20, 2); g.num(x, y - 62, 'SCHILD!', '#cfe0ff'); break;
      case 'rubble': shake(0.22, 3); if (H.kit.truemmer) H.kit.truemmer(g, x, y, ev.r > 11 ? 24 : 15, ev.r > 11 ? 1.3 : 1); smoke(g, x, y - 4, 16, ['#f0dcb8', '#c8a884', '#a08070']); break;
      // Eishöhle
      case 'shards': shake(0.24, 4); if (H.kit.truemmer) H.kit.truemmer(g, x, y, 18, 1.1, 'eis'); g.burst(x, y - 4, 24, ['#ffffff', '#d4f2ff', '#8cccf0'], 70, 0.6, 120, 2); break;
      case 'burst': shake(0.16, 2); glow(26, '#a8ecff', '#ffffff', 0.35); if (H.kit.truemmer) H.kit.truemmer(g, x, y - 6, 16, 1.2, 'eis'); break;
      case 'prick': shake(0.14, 3); g.burst(x, y - 10, 16, ['#ffffff', '#bfe6fa', '#4a90c4'], 80, 0.4, 80, 2); g.num(x, y - 34, 'AUTSCH!', '#d4f2ff'); break;
      case 'chill': g.burst(x, y - 10, 16, ['#ffffff', '#d4f2ff', '#8cdcff'], 46, 0.6, 20, 2); g.num(x, y - 34, 'BRRR!', '#a8ecff'); break;
      case 'lee': g.num(x, y - 34, 'GESCHÜTZT', '#c8ffe0'); break;
      // Schiffswrack
      case 'net': g.burst(x, y - 4, 12, ['#f0e0b8', '#a88a64', '#ffffff'], 34, 0.4, 40); g.num(x, y - 34, 'GEFANGEN!', '#f0e0b8'); break;
      case 'splash': g.burst(x, y - 6, 26, ['#ffffff', '#b4f0de', '#33a0be'], 74, 0.6, 110, 2); g.num(x, y - 34, 'PLATSCH!', '#8af0ff'); break;
      case 'slam': shake(0.3, 5); for (let i = 0; i < 5; i++) g.burst(x - i * 34, y, 10, ['#f1d6a4', '#d2a672', '#ffffff'], 60, 0.5, 90, 2); smoke(g, x - 20, y, 10, ['#ecce9a', '#d2a672']); break;
      case 'bell': shake(0.6, 5); g.dong = { x, y, r: ev.r, t0: t }; glow(36, '#ffd060', '#ffffff', 0.6); g.burst(x, y - 8, 40, ['#ffe9a0', '#ffd060', '#ffffff', '#c8a884'], 90, 0.8, 40, 2); if (H.kit.truemmer) for (const u of [-34, -18, -4]) H.kit.truemmer(g, x + u * Math.sign(x - (ev.x0 || x - 1)), y, 12, 1.2); g.num(x, y - 34, 'DONG!', '#ffe08a'); break;
      case 'well': { const [s, k] = { full: ['BRUNNEN VOLL!', '#8af0ff'], toxic: ['VERSEUCHT!', '#c98aff'], charged: ['UNTER STROM!', '#ffe14d'] }[ev.st]; glow(28, k, '#ffffff', 0.5); g.burst(x, y - 8, 26, [k, '#ffffff', '#6ac8f0'], 60, 0.7, 60, 2); g.num(x, y - 46, s, k); break; }
      case 'steam': smoke(g, x, y - 4, 18, ['#ffffff', '#d8e4f0']); break;
      case 'coil': glow(20, '#7ad0ff', '#ffffff'); break;
      case 'zap': B(ev.c === 'totem' ? ['#ffffff', '#8affe0', '#2ab8a0', '#0a4a40'] : ['#ffffff', '#c8f0ff', '#7ad0ff', '#2a5a8a'], 0.3, ev.c !== 'totem'); g.burst(x, y, 10, ev.c === 'totem' ? ['#8affe0', '#ffffff'] : ['#c8f0ff', '#ffffff'], 40, 0.35); break;
      case 'totem': g.totemT = t; g.num(108, 112, 'STEINKÖPFE!', '#8affe0'); break;
      case 'magnet': g.num(x, y - 32, 'MAGNETFELD', '#a8a0ff'); break;
      case 'mirror': B(g.P(ev.k), 0.32); g.num(ev.x0, ev.y0 - 18, 'GESPIEGELT!', '#c8f0ff'); break;
      case 'toxic': g.burst(x, y - 18, 18, ['#c88aff', '#7a3ab0', '#c8f04a'], 34, 0.8, -10, 2); break;
      case 'vine': g.burst(x, y - 8, 12, ['#3a9a3a', '#7ad85a', '#ff5a8a'], 36, 0.5, 60); g.num(x, y - 34, 'GEFESSELT', '#7ad85a'); break;
      case 'geyser': shake(0.2, 2); break;
      case 'crash': shake(0.15, 3); g.burst(x, y - 10, 16, ['#ffe36b', '#ffffff', '#8a8aa0'], 80, 0.4, 80, 2); g.num(x, y - 34, 'RUMMS!', '#ffcc33'); break;
      case 'crack': g.burst(x, y, 6, ['#8a7a6a', '#c8b89a'], 20, 0.4, 40); break;
      case 'collapse': shake(0.12, 2); g.burst(x, y, 22, ev.door ? ['#8a5a30', '#6a4424', '#8a88a0'] : ['#c0a070', '#8a6a48', '#e8cc98', '#5a3e22'], 46, 0.7, 150, 2); break;
      case 'fallin': g.num(x, y - 26, 'AAAH!', '#ffcc33'); break;
      case 'land': case 'drop': shake(0.12, 2); g.burst(x, y, 14, ['#b8a894', '#8a7a6a', '#d8ccb8'], 40, 0.45, 40); break;
      case 'port': for (const [a, b] of [[ev.x0, ev.y0], [x, y]]) g.burst(a, b - 10, 18, PORT[ev.c], 44, 0.5, -20, 2); break;
      case 'switch': g.num(x, y - 14, 'KLICK!', '#5aff9a'); g.burst(x, y - 2, 10, ['#5aff9a', '#ffffff'], 30, 0.4); break;
      case 'pick': if (AR.BERRY_COL[ev.k]) { const c = AR.BERRY_COL[ev.k]; g.num(x, y - 34, 'BEERE!', c[1]); g.burst(x, y - 14, 14, [...c, '#ffffff'], 34, 0.6, -20); break; } g.num(x, y - 34, { heal: 'BEERE!', haste: 'TEMPO!', shield: 'SCHILD!', power: 'KRAFT!', item: 'ITEM!', bonbon: 'SONDERBONBON!' }[ev.k], ICON[ev.k][0]); g.burst(x, y - 14, 16, [...ICON[ev.k], '#ffffff'], 36, 0.6, -20); break;
      case 'ghost': g.burst(x, y - 8, 20, ['#e8e0ff', '#9a8aff', '#3a2a6a'], 34, 0.8, -20, 2); break;
      case 'haunt': g.burst(x, y - 12, 20, ['#e8e0ff', '#9a8aff', '#ff5aa0'], 50, 0.5, 0, 2); g.num(x, y - 34, 'BUH!', '#c8b8ff'); break;
    }
  }
  root.ArenaArt = { bg, bgVon, vor, da, bildId, under, over, object: H.object, event };
})(typeof self !== 'undefined' ? self : this);
