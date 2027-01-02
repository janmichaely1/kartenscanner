// Pandirs Tanz, Oberfläche (Regeln: tanz.js). app.js ruft TanzUI(H) einmal auf und gibt seine Helfer mit: H.cur() Session, H.tempo() 2 = doppelt, H.pause(ms) hält die KI so lange an
// Das HTML bleibt während des ganzen Tanzes gleich, damit beim Neuzeichnen nichts von vorn anfängt. Was sich ändert (Runde, Punkte, Ansage), setzt zeige()
window.TanzUI = H => {
  const { $, CL, clEvScene, clEvArt, clImg, clPoolMap, save, clOn, clRender, clLog } = H;
  const SPOT = [['#e8483f', '#ff9a86', 'Herz'], ['#e9a91c', '#ffe58a', 'Stern'], ['#2f7fe0', '#9fd4ff', 'Mond'], ['#2fa653', '#a8f0a8', 'Blatt']], ORT = [[23, 45], [77, 45], [22, 80], [78, 80]], MITTE = [50, 71]; // Felder und Mitte in % der Bühne: dort stehen die Füße
  const ZEICHEN = ['<path d="M0 21C-30 2-25-20-12-20-5-20-1-15 0-11 1-15 5-20 12-20 25-20 30 2 0 21z"/>', '<path d="M0-23l6.800 14.300 15.600 1.900-11.500 10.800 3 15.500L0 11l-13.900 7.500 3-15.500-11.500-10.800 15.600-1.900z"/>', '<path d="M7-21A21.500 21.500 0 1 0 20 9 17.500 17.500 0 0 1 7-21z"/>', '<path d="M-19 18C-25-10-3-23 21-20 23 4 11 22-11 15l-6 7z"/>'];
  // Boden: helle Scheibe mit Pandirs roter Spirale, ringsum Lämpchen, darüber Laternen. Maße 400 × 400
  const spirale = () => { let d = ''; for (let i = 0; i <= 150; i++) { const a = i / 150 * 6.283 * 2.6, r = 6 + i / 150 * 142; d += (i ? 'L' : 'M') + (200 + Math.cos(a) * r).toFixed(1) + ' ' + (250 + Math.sin(a) * r * .66).toFixed(1); } return d; };
  const BODEN = '<svg class="tzB" viewBox="0 0 400 400" aria-hidden="true"><defs>' +
    '<radialGradient id="tzF" cx=".5" cy=".38" r=".68"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#f3e2c8"/><stop offset="1" stop-color="#cfae8b"/></radialGradient>' +
    '<linearGradient id="tzH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a2018"/><stop offset=".3" stop-color="#a8503a"/><stop offset=".5" stop-color="#c96a4c"/><stop offset=".75" stop-color="#8d3f2e"/><stop offset="1" stop-color="#3a1712"/></linearGradient>' +
    '<linearGradient id="tzR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a04a36"/><stop offset="1" stop-color="#dc8060"/></linearGradient>' +
    '<radialGradient id="tzL"><stop offset="0" stop-color="#fff3c0"/><stop offset=".35" stop-color="#ffc860"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse cx="200" cy="274" rx="199" ry="124" fill="#000" opacity=".45"/><path d="M4 250v20a196 129 0 0 0 392 0v-20z" fill="url(#tzH)" stroke="#1c0b08" stroke-width="2.500"/><ellipse cx="200" cy="250" rx="196" ry="129" fill="url(#tzR)" stroke="#1c0b08" stroke-width="2.500"/>' +
    '<ellipse cx="200" cy="250" rx="176" ry="115" fill="url(#tzF)" stroke="#5f2a1e" stroke-width="3"/><path d="' + spirale() + '" fill="none" stroke="#d9654f" stroke-width="13" stroke-linecap="round" opacity=".5"/>' +
    Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.283, x = 200 + Math.cos(a) * 186, y = 250 + Math.sin(a) * 122; return '<g class="tzl" style="--i:' + i % 2 + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10" fill="url(#tzL)"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3" fill="#fff8dc"/></g>'; }).join('') +
    '<path d="M-6 14Q96 66 200 30 304 66 406 14" fill="none" stroke="#2a1713" stroke-width="2.500"/>' +
    [[40, 34, 1], [104, 47, 0], [296, 47, 2], [360, 34, 3]].map(([x, y, k]) => '<g class="tzLa" style="transform-origin:' + x + 'px ' + y + 'px;--i:' + k + '"><circle cx="' + x + '" cy="' + (y + 20) + '" r="34" fill="' + SPOT[k][0] + '" opacity=".16"/><path d="M' + (x - 7) + ' ' + y + 'h14v5h-14zM' + (x - 7) + ' ' + (y + 36) + 'h14v5h-14z" fill="#2a1713"/><path d="M' + (x - 8) + ' ' + (y + 5) + 'c-12 7-12 24 0 31h16c12-7 12-24 0-31z" fill="' + SPOT[k][0] + '"/><path d="M' + (x - 3) + ' ' + (y + 5) + 'c-5 9-5 22 0 31h6c5-9 5-22 0-31z" fill="' + SPOT[k][1] + '" opacity=".85"/></g>').join('') + '</svg>';
  const feld = k => '<button data-tanz="' + k + '" aria-label="' + SPOT[k][2] + '" style="left:' + ORT[k][0] + '%;top:' + ORT[k][1] + '%;--c:' + SPOT[k][0] + ';--h:' + SPOT[k][1] + '"><svg viewBox="-64 -44 128 92" aria-hidden="true"><ellipse cy="7" rx="59" ry="38" class="ka"/><ellipse rx="59" ry="38" class="fl"/><ellipse rx="49" ry="30.500" class="ri"/><g transform="scale(1 .68)" class="ze">' + ZEICHEN[k] + '</g></svg></button>';
  const EP = n => n + '\u00a0EP', $w = () => $('clPop').querySelector('.tzW');
  let lauf = 0, frei = false, ort = MITTE; // lauf: Nummer der laufenden Vorführung, frei: man darf tippen, ort: wo Pandir steht
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches, tempo = () => KI.an && H.tempo() === 2 ? .45 : 1, warte = ms => new Promise(f => setTimeout(f, ms));

  function scene(s, r, P, e, art, next, no) {
    const c = '#ff8a70', S = (h, t, key, sub, b, fx) => clEvScene('tanz', c, h, t, key, sub, b, fx);
    if (!e.f) return S(art(), 'Pandirs Tanz', 'Pandir torkelt dir Schritte vor. <b>Tanz sie nach!</b>', 'Jede Runde kommt ein Schritt dazu. Je weiter du kommst, desto mehr Erfahrung bekommen alle. Ein falscher Schritt beendet den Tanz.', '<button class="pri" id="clTzGo">Mittanzen</button>' + no('Weitergehen'));
    if (!e.ende) return S('<div class="tzW">' + BODEN + [0, 1, 2, 3].map(feld).join('') + '<div class="tzS"></div><div class="tzP"><div class="tzK">' + clEvArt(e) + '</div></div></div>', '', '', '', '<p class="tzT" role="status"></p><div class="tzQ" aria-hidden="true"></div><ol class="tzE">' + Tanz.EP.slice(1).map((n, i) => '<li aria-label="Runde ' + (i + 1) + ': ' + n + ' EP">' + n + '</li>').join('') + '</ol><p class="evSub">EP für alle, je nachdem, wie weit du kommst.</p>').replace('class="evx"', 'class="evx tzx"').replace('<h3></h3>', '');
    const n = Tanz.EP[e.n], alle = [...r.team, ...(r.bank || [])], L = (e.up || []).filter(([id]) => P[id]);
    return S(art(), e.ende === 'klar' ? 'Pandir ist begeistert!' : e.n ? 'Gestolpert!' : 'Gleich gestolpert!', n ? '<b>+' + EP(n) + '</b> für alle' : 'Dafür gibt es noch keine Erfahrung.', e.ende === 'klar' ? 'Alle ' + Tanz.RUNDEN + ' Runden geschafft.' : e.n ? e.n + ' von ' + Tanz.RUNDEN + ' Runden geschafft.' : '',
      (n ? '<div class="tzL" style="--n:' + (L.length < 5 ? Math.max(3, L.length) : Math.min(5, Math.ceil(L.length / (L.length > 10 ? 3 : 2)))) + '">' + L.map(([id, ep, a, b]) => { const m = alle.find(m => m.id === id) || { id }; return '<div' + (b > a ? ' class="up"' : '') + '><span class="evT">' + clImg(P[id], m.shiny, false, m.animatic) + '</span><b>Lv ' + b + '</b><small>' + (b > a ? '▲ ' + (b - a) + ' Level' : '+' + EP(String(ep).replace('.', ','))) + '</small></div>'; }).join('') + '</div>' : '') + next, n ? 'tanzUp' : 'tanz');
  }
  function zeige(e, txt, cls) { // Ansage, Schritte dieser Runde, Leiste der Runden
    const p = $('clPop'), T = p.querySelector('.tzT'); if (!T) return; T.textContent = txt; T.className = 'tzT ' + (cls || '');
    p.querySelector('.tzQ').innerHTML = cls === 'gut' ? p.querySelector('.tzQ').innerHTML : Array.from({ length: Tanz.schritte(e) }, (_, i) => '<i' + (i < e.i ? ' style="--c:' + SPOT[e.f[i]][0] + '"' : '') + '></i>').join('');
    p.querySelectorAll('.tzE li').forEach((l, i) => { l.className = i < e.n ? 'da' : i === e.n ? 'dran' : ''; });
  }
  const stell = (x, y) => 'translate(' + x + 'cqw,' + y + 'cqw)';
  function hopp(W, k, ms) { // Pandir torkelt aufs Feld k (null: zurück in die Mitte), das Feld leuchtet auf
    const nach = k == null ? MITTE : ORT[k], von = ort, K = W.querySelector('.tzP'), Sch = W.querySelector('.tzS'), q = (nach[0] - von[0]) / 54, hin = ruhig() ? 1 : ms * .5; ort = nach;
    const neig = (Math.sign(q) || (Math.random() < .5 ? -1 : 1)) * 15, hoch = Math.min(von[1], nach[1]) - 9;
    K.animate([{ transform: stell(...von) + ' rotate(0deg)' }, { transform: stell((von[0] + nach[0]) / 2, hoch) + ' rotate(' + neig + 'deg)', offset: .5, easing: 'ease-in' }, { transform: stell(...nach) + ' rotate(' + -neig * .8 + 'deg) scale(1.04,.95)', offset: .86 }, { transform: stell(...nach) + ' rotate(0deg)' }], { duration: hin, easing: 'ease-out', fill: 'forwards' });
    Sch.animate([{ transform: stell(...von) }, { transform: stell(...nach) }], { duration: hin, fill: 'forwards' });
    if (k != null) setTimeout(() => leucht(W, k, ms * .62), hin * .6);
  }
  function leucht(W, k, ms, cls = 'an') { const b = W.querySelector('[data-tanz="' + k + '"]'); if (!b) return; b.classList.remove('an', 'weg'); void b.offsetWidth; b.classList.add(cls); clearTimeout(b.tz); b.tz = setTimeout(() => b.classList.remove(cls), ms); }
  const verdeckt = () => document.hidden || !$('clSheet').hidden || $('clPop').hidden; // dann sieht man die Schritte nicht: später von vorn zeigen
  async function vor(s, e, W) { // die Schritte dieser Runde vormachen, danach darf man tippen
    const id = ++lauf, da = () => id === lauf && W.isConnected && H.cur() === s && s.cardlocke?.event === e && !e.ende; frei = false; e.i = 0; W.classList.remove('dran'); zeige(e, 'Schau gut zu!');
    const t = Tanz.TEMPO[e.n] * tempo(), n = Tanz.schritte(e); H.pause(800 + (n + 1) * t); if (ort !== MITTE) hopp(W, null, 500); await warte(900 * tempo());
    for (let i = 0; i < n; i++) {
      if (!da()) return; if (verdeckt()) { while (da() && verdeckt()) { H.pause(900); await warte(400); } return da() && vor(s, e, W); }
      hopp(W, e.f[i], t); await warte(t);
    }
    if (!da()) return; hopp(W, null, t); await warte(t * .6); if (!da()) return; frei = true; W.classList.add('dran'); zeige(e, 'Jetzt du!', 'du'); H.pause(0);
  }
  function los() { // nach jedem Zeichnen: Vorführung einmal je Aufbau starten
    const W = $w(), s = H.cur(), e = s?.cardlocke?.event; if (!W || W.dataset.an || !e?.f || e.ende) return; W.dataset.an = 1; ort = MITTE;
    for (const q of ['.tzP', '.tzS']) W.querySelector(q).style.transform = stell(...MITTE); vor(s, e, W);
  }
  function tipp(k) {
    const s = H.cur(), r = s?.cardlocke, e = r?.event, W = $w(); if (!W || !frei || e?.type !== 'tanz') return;
    if (KI.an && Math.random() < .025) k = (k + 1) % Tanz.FELDER; // Claude vertritt sich auch mal
    const soll = e.f[e.i], z = CL.tanzTipp(r, k, CL.xpUpOf(r, clPoolMap(s))); if (!z) return; save(); navigator.vibrate?.(z === 'aus' ? 120 : 14); hopp(W, k, 300);
    if (z === 'ja') return zeige(e, 'Jetzt du!', 'du');
    frei = false; W.classList.remove('dran'); const ms = (z === 'aus' ? 1700 : z === 'klar' ? 1900 : 1100) * tempo(); H.pause(ms);
    if (z === 'aus') { W.classList.add('aus'); zeige(e, 'Falscher Schritt!', 'weg'); leucht(W, k, ms, 'weg'); setTimeout(() => W.isConnected && leucht(W, soll, 900), 600 * tempo()); }
    else { const p = $('clPop').querySelectorAll('.tzQ i'); p[p.length - 1].style.setProperty('--c', SPOT[k][0]); zeige(e, z === 'klar' ? 'Perfekt getanzt!' : 'Richtig! Ein Schritt mehr …', 'gut'); setTimeout(() => { if (!W.isConnected) return; W.classList.add('jubel'); setTimeout(() => W.classList.remove('jubel'), 800); }, 260); navigator.vibrate?.([14, 60, 30]); }
    if (e.ende) { delete e.seen; clLog('Pandirs Tanz: ' + (e.n ? e.n + ' von ' + Tanz.RUNDEN + ' Runden, +' + EP(Tanz.EP[e.n]) + ' für alle.' : 'gleich gestolpert.'), e.n ? 'gain' : ''); save(); }
    const id = lauf; setTimeout(() => { if (!clOn() || H.cur() !== s || id !== lauf || r.event !== e) return; if (e.ende) clRender(); else if (W.isConnected) vor(s, e, W); }, ms);
  }
  // Felder zählen schon beim Berühren. Der Klick danach zählt nur von Tastatur und KI (detail 0)
  const pop = document.getElementById('clPop'), ziel = ev => ev.target.closest?.('[data-tanz]');
  pop.addEventListener('pointerdown', ev => { const b = ziel(ev); if (b && !ev.button && !KI.an) tipp(+b.dataset.tanz); });
  pop.addEventListener('click', ev => { const b = ziel(ev); if (!b) return; ev.stopPropagation(); ev.preventDefault(); if (!ev.detail) tipp(+b.dataset.tanz); }, true);
  return { scene, los, get frei() { return frei; } };
};
