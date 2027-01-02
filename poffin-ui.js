// Event „Knurspe kochen“ (Regeln und Bild: poffin.js): Fenster, Rühren mit dem Finger, Verfüttern. app.js reicht seine Helfer und Variablen als A0 herein (clPo)
window.PoffinUI = A0 => {
  const { $, esc, save, CL, clFighter, clEvScene, clEvTeam, clRender, clLog, clOn } = A0;
  const CL_PO_ART = { kp: ['max. KP', '#8fe08a'], dmg: ['Schaden', '#ff9a7a'], tempo: ['Lauftempo', '#8fd8ff'] }, CL_PO_SATZ = ['Angebrannt', 'Gut', 'Lecker', 'Perfekt'];
  const clPoPz = (k, q) => '+' + (k === 'tempo' ? Poffin.WERT.tempo[q] : Math.round(Poffin.WERT[k][q] * 100)) + '\u00a0%';
  // Werte, aus denen sich der Bonus rechnet: ohne Items und frühere feste Boni, damit man nichts umhängen muss
  const clPoGrund = (s, m) => { const f = clFighter(s, { ...m, item: null, hpUp: 0, dmgUp: 0 }); return f && { hp: f.maxHp, dmg: f.dmg / Battle.DMG_SCALE }; };
  const clPoPlus = w => w.k === 'tempo' ? '+' + w.n + '\u00a0% Lauftempo' : '+' + w.n + '\u00a0' + CL_PO_ART[w.k][0];
  const clPoWert = m => m.walkP ? '<div><dt>Knursp</dt><dd>+' + m.walkP + '\u00a0% Lauftempo</dd></div>' : ''; // Karteninfos: KP und Schaden stecken schon in den Werten
  let clPoAn = null; // laufendes Rühren: { e, cv, z, los, i, t, gut, W = [[Zeit, Drehung]], hand }
  function clPoScene(s, r, P, e, art, no) {
    if (!e.K) { Poffin.start(e, Math.random); save(); }
    if (!e.b) return clEvScene('poffin', '#e8a0b8', art(), 'Knurspe kochen', 'Im Knursp-Haus von Herzhofen steht ein Topf für dich bereit.', 'Je besser du rührst, desto stärker der Bonus für ein Pokémon. Er bleibt für immer.',
      '<div class="poB">' + e.K.map((b, i) => { const [n, c] = CL_PO_ART[Poffin.artVon(b)]; return '<button data-pob="' + i + '" style="--c:' + c + '">' + ClArt.itemIcon(b) + '<b>' + esc(CL.ITEMS[b].n) + '</b><small>Mehr ' + n + '</small></button>'; }).join('') + '</div>' + no('Weitergehen'));
    if (e.q == null) return clEvScene('poffin', '#e8a0b8', '<canvas class="poT" data-po="topf" tabindex="0" role="button" aria-label="Topf, im Kreis rühren"></canvas>', '', '', '',
      '<div class="smM poM">' + Array.from({ length: Poffin.RUNDEN }, (_, i) => '<span>Runde ' + (i + 1) + '</span>').join('') + '</div><p class="evKey poS" aria-live="polite">Rühr mit dem Finger im Kreis.</p><div class="smL poL" aria-hidden="true"><i class="gut"></i><b></b></div><div class="poU"><span>Zu langsam</span><span>Genau richtig</span><span>Zu schnell</span></div>').replace('class="evx"', 'class="evx pox"').replace('<h3></h3>', '');
    const k = Poffin.artVon(e.b); return clEvScene('poffin', e.q > 2 ? '#ffd257' : '#e8a0b8', '<canvas class="poK" role="img" aria-label="' + Poffin.GUETE[e.q] + '"></canvas>', Poffin.GUETE[e.q], '<b>' + clPoPz(k, e.q) + ' ' + CL_PO_ART[k][0] + '</b> für immer. Wer darf ihn fressen?', '', clEvTeam(s, 'data-pog', null, m => { const g = clPoGrund(s, m); return g ? clPoPlus(Poffin.wert(e, g)) : ''; }), e.q > 2 ? 'glow' : 'poffin');
  }
  function clPoMal(s, r) { // nach jedem Aufbau des Fensters
    const e = r.event, pop = $('clPop'), K = pop.querySelector('.poK'); if (K && !K.dataset.an) { K.dataset.an = 1; K.width = K.height = 800; Poffin.knursp(K, e.b, e.q); }
    const cv = pop.querySelector('.poT'); if (!cv || cv.dataset.an) return; cv.dataset.an = 1; const px = Math.min(900, Math.round(Math.max(200, cv.getBoundingClientRect().width) * Math.min(2, devicePixelRatio || 1))); cv.width = cv.height = px;
    const z = Poffin.neuBild(e.b), A = clPoAn = { e, cv, z, los: false, i: e.s.length, t: 0, gut: 0, W: [], hand: null, v: 0 }; z.mix = A.i / Poffin.RUNDEN; z.dir = e.d[A.i]; clPoZeig(A, true);
    cv.onpointerdown = ev => { if (KI.an) return; const a = Poffin.winkel(cv, ev.clientX, ev.clientY); try { cv.setPointerCapture(ev.pointerId); } catch (x) { } A.hand = { id: ev.pointerId, a }; };
    cv.onpointermove = ev => { if (!A.hand || A.hand.id !== ev.pointerId || KI.an) return; const a = Poffin.winkel(cv, ev.clientX, ev.clientY); if (a == null) return; if (A.hand.a != null) { const q = Math.atan2(Math.sin(a - A.hand.a), Math.cos(a - A.hand.a)); z.a = a; clPoDreh(A, q); } A.hand.a = a; };
    cv.onpointerup = cv.onpointercancel = () => { A.hand = null; };
    cv.onclick = () => { if (KI.an) clPoKnopf(s, r, { po: 'topf' }); }; // kein Knopf: Der Mensch rührt mit dem Finger, hier klickt nur die KI
    let vor = performance.now(); const bild = now => { if (clPoAn !== A || !cv.isConnected || r.event !== e) { if (clPoAn === A) clPoAn = null; return; } const dt = Math.min(0.05, Math.max(0, now - vor) / 1000); vor = now; if (!document.hidden) clPoTick(s, r, A, dt, now); Poffin.topf(cv, z); requestAnimationFrame(bild); }; requestAnimationFrame(bild);
  }
  function clPoDreh(A, q) { A.z.sw += q * 0.7; A.W.push([performance.now(), q]); if (!A.los && A.z.rein > 1.3 && (A.weg = (A.weg || 0) + Math.abs(q)) > 0.5) A.los = true; }
  function clPoZeig(A, neu) { // Runden, Ansage, Zone am Balken
    const B = $('clPop').querySelector('.evx.pox .evBody'), e = A.e; if (!B) return; const i = Math.min(A.i, Poffin.RUNDEN - 1), T = Poffin.TOL[i];
    if (neu) { [...B.querySelectorAll('.poM span')].forEach((x, j) => { const q = e.s[j], g = q == null ? -1 : Poffin.AB.reduce((a, v, k) => q >= v ? k : a, 0); x.className = g < 0 ? j === A.i ? 'dran' : '' : ['weg', 'gut', 'gut', 'perf'][g]; x.textContent = g < 0 ? 'Runde ' + (j + 1) : CL_PO_SATZ[g]; }); const g = B.querySelector('.poL .gut'); g.style.left = (1 - T) * 50 + '%'; g.style.width = T * 100 + '%'; }
    const pfeil = e.d[i] > 0 ? '↻' : '↺', x = A.x, vor = A.los && A.t < Poffin.VOR, S = B.querySelector('.poS'), t = !A.los ? pfeil + ' Rühr im Kreis und folge dem Pfeil.' : vor ? pfeil + (A.i ? ' Andersherum, und schneller!' : ' Folge dem Pfeil!') : x < 0.1 ? x < -0.1 ? pfeil + ' Falsche Richtung!' : pfeil + ' Weiterrühren!' : Poffin.passt(i, x) ? 'Genau richtig!' : x < 1 ? 'Zu langsam, es brennt an!' : 'Zu schnell, es spritzt!';
    if (S.textContent !== t && (neu || vor || !(A.satz > performance.now()))) { S.textContent = t; A.satz = performance.now() + 350; } const b = B.querySelector('.poL b'); b.style.left = Math.max(1, Math.min(99, (x || 0) * 50)) + '%';
  }
  function clPoTick(s, r, A, dt, now) {
    const { e, z } = A, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, i = A.i; Poffin.weiter(z, dt); if (i >= Poffin.RUNDEN) return;
    if (KI.an && A.los) { const q = e.d[i] * Poffin.TEMPO[i] * (1 + 0.24 * Math.sin(z.t * 2.3) + 0.2 * Math.sin(z.t * 5.1 + 1)) * Math.PI * 2 * dt; z.a += q; clPoDreh(A, q); } // die KI rührt so gut wie ein geübter Mensch
    while (A.W.length && A.W[0][0] < now - 400) A.W.shift(); A.v += (A.W.reduce((a, w) => a + w[1], 0) / 0.4 / (Math.PI * 2) - A.v) * Math.min(1, dt * 14); A.x = Poffin.lage(e, i, A.v);
    const gut = Poffin.passt(i, A.x); z.dir = e.d[i]; z.gut = A.los && gut; z.ziel = z.rein > 1.2 ? { a: (z.ziel ? z.ziel.a : -Math.PI / 2) + e.d[i] * Poffin.TEMPO[i] * Math.PI * 2 * dt * (A.los ? 1 : 0.6), d: e.d[i] } : null;
    if (A.los) { A.t += dt; if (A.t > Poffin.VOR) { if (gut) A.gut += dt; z.glut = Math.max(0, Math.min(1, z.glut + dt * (A.x < 1 - Poffin.TOL[i] ? 0.16 : gut ? -0.05 : 0))); z.mix = Math.min(1, (i + (A.t - Poffin.VOR) / Poffin.DAUER) / Poffin.RUNDEN); if (!ruhig && A.x > 1 + Poffin.TOL[i] && Math.random() < dt * 14) Poffin.spritzer(z, 2); }
      if (A.t >= Poffin.VOR + Poffin.DAUER) { Poffin.runde(e, A.gut / Poffin.DAUER); navigator.vibrate?.(25); A.i++; A.t = A.gut = 0; if (e.q != null) { delete e.seen; clLog(Poffin.GUETE[e.q] + ' gekocht.', 'gain'); save(); clPoZeig(A, true); A0.bis = Date.now() + 800; return void setTimeout(() => clOn() && A0.cur === s && r.event === e && clRender(), 750); } save(); clPoZeig(A, true); } }
    clPoZeig(A); if (KI.an && A.los) A0.bis = Date.now() + 400;
  }
  function clPoKnopf(s, r, d, P) {
    const e = r.event; if (d.pob != null) { if (!Poffin.beere(e, +d.pob, Math.random)) return; save(); return clRender(); }
    if (d.po) { // Topf angetippt: Der Mensch rührt mit dem Finger, die KI legt los
      if (!KI.an || !clPoAn || clPoAn.los) return; if (matchMedia('(prefers-reduced-motion: reduce)').matches || A0.tempo === 2) { while (e.q == null) Poffin.runde(e, 0.5 + Math.random() * 0.45); delete e.seen; clPoAn = null; save(); return clRender(); } clPoAn.los = true; A0.bis = Date.now() + 400; return; }
    const m = CL.at(r, +d.pog), g = m && clPoGrund(s, m), w = g && Poffin.fuettern(e, m, g); if (!w) return; const n = esc(P[m.id]?.name || '');
    A0.msg = { html: ClArt.itemIcon(e.b, 'msgIco') + ' ' + n + ' schmeckt der Knursp: <b>' + clPoPlus(w) + '</b>.' }; CL.endEvent(r); save(); clRender();
  }
  return { scene: clPoScene, mal: clPoMal, knopf: clPoKnopf, wert: clPoWert };
};
document.head.insertAdjacentHTML('beforeend', '<style>#clx .evx.pox{grid-template-rows:minmax(0,1fr) auto}#clx .poT{--w:min(100cqw,100cqh,560px);width:var(--w);height:var(--w);flex:none;box-sizing:border-box;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;outline-offset:-4px;box-shadow:0 0 0 2px #0d0a10,0 0 0 4px #c9923c,0 14px 30px #000b}#clx .poT:active{cursor:grabbing}#clx .poK{--w:min(100cqw,100cqh,380px);width:var(--w);height:var(--w);flex:none;animation:poHo .5s cubic-bezier(.2,1.5,.4,1)}@keyframes poHo{from{transform:scale(.4);opacity:0}}' +
  '#clx .poB{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#clx #clPop .poB button{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;height:auto;padding:10px 3px;text-align:center;background:rgba(10,8,14,.66);border:1px solid var(--c);border-image:none;box-shadow:none}#clx .poB svg{width:52px;height:52px}#clx #clPop .poB b{font-size:clamp(10.5px,3.4vw,14px);line-height:1.15;color:#fff}#clx .poB small{font-size:12.5px;line-height:1.2;color:var(--c)}#clx .poU{display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font:500 12px/1.2 Archivo,system-ui,sans-serif;color:#cfc6b2}#clx .poU span:first-child{text-align:left}#clx .poU span:last-child{text-align:right}#clx #clPop .evBody .poS{min-height:1.35em;font-size:clamp(13px,4.4vw,18px);white-space:nowrap;color:#fff}' +
  '#clx.wide .evx.pox.pox{grid-template-columns:minmax(0,1fr) minmax(0,.9fr)}#clx.wide .evx.pox .evHero{justify-content:flex-end}@media (max-height:620px){#clx:not(.wide) .poB svg{width:40px;height:40px}#clx:not(.wide) #clPop .poB button{padding:6px 3px}}@media (prefers-reduced-motion:reduce){#clx .poK{animation:none}}</style>');
