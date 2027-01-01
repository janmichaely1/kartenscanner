/* Gewinn-Auftritt des Glücksautomaten (v454): läuft über den ganzen Bildschirm, wenn 3 gleiche Symbole in der Mitte stehen.
   Jackpot.play(el, o) startet ihn, Jackpot.stop() bricht ab (Tippen). o:
   k = Symbol (rip, swap, tm, shiny, up2, neulv, hp, dmg, item, pack, energy, tree, gold, egg, auftrag, anim, foteil, kugel), col = Farbe, win = Rechteck der Walzen, from = Rechteck der Karte im Automaten (beide relativ zu el),
   alt / neu = Karte vorher / nachher (HTML; bei pack, gold und egg ist alt die Tüte oder das Ei, es kommt aus den Walzen), icon = Symbol, das in die Karte einschlägt (HTML), title, sub = Text,
   machine = Automat (wackelt), go() = Bühne umschalten (Hintergrund), back() = Bühne zurück, end() = fertig.
   Teilchen malt ein 2D-Canvas aus fertigen kleinen Bildern, alles andere bewegt sich nur per transform und opacity. */
(function (root) {
  'use strict';
  const KICK = 520, HOLD = 3750, BACK = 380, TREE = 2700, JACK = 7200; // ms: Energien aus den Walzen, dann die Bühne, dann zurück in den Automaten. TREE: 2 Skills, kürzer und ohne Rückweg, es geht gleich zum Skilltree (nicht in der Kette eines Jackpots, o.kette). JACK: der große Auftritt des Jackpots (k = jackpot), danach kommen die drei Gewinne einzeln
  const BOOM = { jackpot: 1150, rip: 1500, swap: 1620, tm: 1330, shiny: 1250, up2: 1200, neulv: 1330, hp: 1200, dmg: 1330, item: 1330, energy: 1330, tree: 1330, pack: 1450, gold: 1600, egg: 1500, auftrag: 1330, anim: 1450, foteil: 1330, kugel: 1330 };
  const PAL = { jackpot: ['#ffc52e', '#fff0a0', '#ff3fa8', '#4fd8ff', '#ffffff'], rip: ['#ff2f4a', '#ff8a5a', '#7a0418'], swap: ['#ff7ae0', '#8a7bff', '#ffffff'], tm: null, shiny: ['#ff6ad5', '#ffe14a', '#5af0ff', '#8dff86', '#ffffff'], up2: ['#5dff6a', '#d6ff7a', '#ffffff'], neulv: ['#4fb4ff', '#8dff86', '#ffffff'], hp: ['#ff6f93', '#ffb5c6', '#ffffff'], dmg: ['#ff5a1f', '#ffb02a', '#fff0a0'], item: ['#ffd84a', '#ff9f2a', '#fff6c0'], pack: ['#5aa2f2', '#bfe0ff', '#ffe27a'], tree: ['#2fd6b8', '#c9a2ff', '#ffffff'], gold: ['#ffc52e', '#fff0a0', '#ff9a1f'], egg: ['#6fe07a', '#fff6dc', '#5fe8d2'], auftrag: ['#e8bd78', '#fff0c8', '#d8483a'], anim: ['#ff4fd8', '#ffcf3f', '#5dffb0', '#4fb4ff', '#ffffff'], foteil: ['#e8cf9a', '#7df4ff', '#a08a6c'], kugel: ['#ff4a4a', '#ffffff', '#ffc62e'] };
  let el = null, cv = null, g = null, raf = 0, W = 0, H = 0, dpr = 1, L = [], rings = [], bolts = [], streams = [], last = 0, T = [], run = 0, o = null, ends = 0, slow = 0;
  const pics = {}, R = Math.random, pick = a => a[Math.floor(R() * a.length)], at = (ms, f) => { const n = run; T.push(setTimeout(() => { if (n === run) f(); }, ms)); };
  const EN = () => Object.keys(root.ClArt.EN_COL), energie = () => pic('energy', o && o.en || pick(EN())); // gewinnt man eine Energie, fliegt nur dieser Typ
  // ---- kleine Bilder, einmal gemalt ----
  function pic(name, col) {
    const id = name + col; if (pics[id]) return pics[id];
    const c = document.createElement('canvas'), S = 64; c.width = c.height = S; const x = c.getContext('2d'); x.translate(32, 32);
    const path = (P, f, st, w) => { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = f; x.fill(); if (st) { x.strokeStyle = st; x.lineWidth = w || 3; x.lineJoin = 'round'; x.stroke(); } };
    if (name === 'glow') { const q = x.createRadialGradient(0, 0, 0, 0, 0, 32); q.addColorStop(0, '#fff'); q.addColorStop(.18, col); q.addColorStop(.5, col + '55'); q.addColorStop(1, col + '00'); x.fillStyle = q; x.fillRect(-32, -32, 64, 64); }
    else if (name === 'star') { const P = []; for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 30, a = i * Math.PI / 4; P.push([Math.sin(a) * r, -Math.cos(a) * r]); } path(P, col); path(P.map(([a, b]) => [a * .55, b * .55]), '#fff'); }
    else if (name === 'energy') { const im = new Image(); im.onload = () => x.drawImage(im, -31, -31, 62, 62); im.src = 'data:image/svg+xml,' + encodeURIComponent(root.ClArt.energy(col).replace('<svg ', '<svg width="128" height="128" ')); } // Energie-Scheibe des Typs col; Jackpot.warm() lädt alle vorher
    else if (name === 'arrow') path([[0, -28], [24, 0], [10, 0], [10, 28], [-10, 28], [-10, 0], [-24, 0]], col, '#0c4a1c', 4);
    else if (name === 'plus') path([[-9, -26], [9, -26], [9, -9], [26, -9], [26, 9], [9, 9], [9, 26], [-9, 26], [-9, 9], [-26, 9], [-26, -9], [-9, -9]], col, '#7a1230', 4);
    else if (name === 'shred') { path([[-22, -14], [4, -24], [24, -6], [10, 6], [16, 20], [-10, 22], [-6, 6]], col, '#3a2400', 2); path([[-14, -9], [2, -16], [8, -4], [-6, 2]], '#ffffff88'); }
    else if (name === 'coin') { const q = x.createLinearGradient(-22, -26, 22, 26); q.addColorStop(0, '#fff6bf'); q.addColorStop(.45, '#ffcb2e'); q.addColorStop(1, '#c97a08'); x.beginPath(); x.arc(0, 0, 28, 0, 7); x.fillStyle = q; x.fill(); x.lineWidth = 3; x.strokeStyle = '#8a4b00'; x.stroke(); x.beginPath(); x.arc(0, 0, 20, 0, 7); x.lineWidth = 2.5; x.strokeStyle = '#a86205'; x.stroke(); x.beginPath(); x.moveTo(-20, 0); x.lineTo(20, 0); x.stroke(); x.beginPath(); x.arc(0, 0, 6.5, 0, 7); x.fillStyle = '#fff6cf'; x.fill(); x.stroke(); } // Goldmünze mit Pokéball
    else if (name === 'conf') path([[-20, -12], [20, -12], [20, 12], [-20, 12]], col);
    return pics[id] = c;
  }
  // ---- Teilchen ---- x, y, vx, vy in Pixeln (pro s); g = Schwerkraft; d = Bremsen; z = Größe; e = Lebenszeit; flip = dreht sich um die Hochachse
  const add = p => { if (L.length < (slow > 8 ? 150 : o && o.k === 'jackpot' ? 560 : 340)) L.push({ t: 0, g: 0, d: 0, r: R() * 6.3, w: (R() - .5) * 8, z: 20, e: 1, ...p }); };
  function burst(n, x, y, v, f) { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, s = v * (.25 + .75 * R()); add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, ...f(i) }); } }
  const ring = (x, y, col, v, w) => rings.push({ x, y, col, v, w, t: 0 });
  function bolt(x, y, col) { // Blitz vom Rand in die Karte
    const a = R() * Math.PI * 2, D = Math.max(W, H) * .75, P = [[x, y]]; for (let i = 1; i <= 9; i++) { const q = i / 9 * D; P.push([x + Math.cos(a) * q + (R() - .5) * 46, y + Math.sin(a) * q + (R() - .5) * 46]); }
    bolts.push({ P, col, t: 0 });
  }
  function frame(now) {
    raf = 0; if (!el) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000); if (last && now - last > 45) slow++; last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const s of streams) if ((s.n -= dt) > 0) for (s.q += dt * s.rate * (slow > 8 ? .5 : 1); s.q >= 1; s.q--) s.f();
    streams = streams.filter(s => s.n > 0);
    g.globalCompositeOperation = 'lighter';
    for (const b of bolts) { b.t += dt; const q = 1 - b.t / .22; if (q <= 0) continue; g.globalAlpha = q; g.lineJoin = 'round'; for (const [w, c] of [[9, b.col], [3, '#fff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); b.P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } }
    bolts = bolts.filter(b => b.t < .22);
    for (const r of rings) { r.t += dt; const q = 1 - r.t / .75; if (q <= 0) continue; g.globalAlpha = q * q; g.strokeStyle = r.col; g.lineWidth = r.w * q; g.beginPath(); g.arc(r.x, r.y, 20 + r.v * (1 - Math.pow(1 - r.t / .75, 2.4)), 0, 7); g.stroke(); }
    rings = rings.filter(r => r.t < .75);
    for (const p of L) {
      p.t += dt; const q = p.t / p.e; if (q >= 1) continue;
      if (p.pull) { const dx = p.pull.x - p.x, dy = p.pull.y - p.y, m = Math.hypot(dx, dy) || 1, k = p.pull.f * dt; p.vx += (dx / m - dy / m * .8) * k; p.vy += (dy / m + dx / m * .8) * k; if (m < 26) p.t = p.e; }
      const b = Math.max(0, 1 - p.d * dt); p.vx *= b; p.vy = p.vy * b + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt;
      g.globalCompositeOperation = p.solid ? 'source-over' : 'lighter'; g.globalAlpha = Math.min(1, (1 - q) * (p.solid ? 4 : 1.6)) * (p.blink ? .45 + .55 * Math.abs(Math.sin(p.t * 9 + p.r)) : 1);
      const z = p.z * (p.grow ? .4 + .6 * Math.min(1, q * 5) : 1); g.save(); g.translate(p.x, p.y); g.rotate(p.up ? 0 : p.r); if (p.flip) g.scale(Math.max(.06, Math.abs(Math.cos(p.t * p.flip + p.r))), 1); g.drawImage(p.s, -z / 2, -z / 2, z, z); g.restore();
    }
    L = L.filter(p => p.t < p.e); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(frame);
  }
  const stream = (sec, rate, f) => streams.push({ n: sec, rate, q: 0, f });
  const an = (n, K, opt) => n && n.animate(K, { fill: 'both', ...opt });
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
  function flash(col, a, ms) { const f = el.querySelector('.jpF'); f.style.background = col; an(f, [{ opacity: a }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); }
  function shake(n, px, ms) { const K = [{ transform: 'none' }]; for (let i = 1; i < 10; i++) { const q = px * (1 - i / 10); K.push({ transform: 'translate(' + ((R() - .5) * 2 * q).toFixed(1) + 'px,' + ((R() - .5) * 2 * q).toFixed(1) + 'px) rotate(' + ((R() - .5) * q * .22).toFixed(2) + 'deg)' }); } K.push({ transform: 'none' }); an(n, K, { duration: ms, fill: 'none' }); }
  function play(root2, opt) {
    stop(true); const n = ++run; el = root2; o = opt; slow = 0; L = []; rings = []; bolts = []; streams = []; last = 0;
    const C = PAL[o.k] || [o.col, '#ffffff'], esc = (z => o.title.split(' ').map(w => '<span>' + [...w].map(ch => '<i style="--i:' + z++ + '">' + ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[ch] || ch) + '</i>').join('') + '</span>').join(' '))(0);
    const text = '<div class="jpT' + (o.title.length > 13 ? ' lang' : '') + '"><b>' + esc + '</b><p>' + o.sub + '</p></div>'; // steht zweimal: hinten als Platzhalter, vorn lesbar über allen Teilchen
    el.className = 'k-' + o.k; el.style.setProperty('--jc', o.col); el.hidden = false;
    el.innerHTML = (o.k === 'jackpot' ? '<div class="jpR"><i></i><i></i></div>' : '') + '<i class="jpF"></i><div class="jpS"><div class="jpK"><div class="jpA">' + o.alt + '</div>' + (o.neu ? '<div class="jpN">' + o.neu + '</div>' : '') + (o.k === 'rip' ? '<div class="jpH l">' + o.alt + '</div><div class="jpH r">' + o.alt + '</div>' : '') + '<i class="jpG"></i>' + (o.icon ? '<div class="jpI">' + o.icon + '</div>' : '') + '</div>' + text + '</div><canvas class="jpC"></canvas><div class="jpS vorn"><div class="jpK"></div>' + text + '</div>';
    for (const S of el.querySelectorAll('.jpS')) { const b = S.querySelector('.jpT b'), mx = Math.max(...[...b.children].map(e => e.offsetWidth)), pl = getComputedStyle(S).flexDirection === 'row' ? S.querySelector('.jpT').clientWidth : S.clientWidth; if (mx > pl - 8) b.style.fontSize = Math.floor(parseFloat(getComputedStyle(b).fontSize) * (pl - 8) / mx) + 'px'; } // sehr lange Namen kleiner
    W = el.clientWidth; H = el.clientHeight; dpr = Math.min(root.devicePixelRatio || 1, 1.5); cv = el.querySelector('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g = cv.getContext('2d'); if (!raf) raf = requestAnimationFrame(frame);
    const q = s => el.querySelector(s), K = q('.jpK'), S = q('.jpS'), box = K.getBoundingClientRect(), E = el.getBoundingClientRect(), x = box.left - E.left + box.width / 2, y = box.top - E.top + box.height / 2, big = Math.min(W, H);
    const to0 = 'translate(' + (o.from.x + o.from.w / 2 - x) + 'px,' + (o.from.y + o.from.h / 2 - y) + 'px) scale(' + o.from.h / box.height + ')', wx = o.win.x + o.win.w / 2, wy = o.win.y + o.win.h / 2, bad = o.k === 'rip';
    // 1. Automat: Blitz, Wackeln, Energien schießen aus der Mittelreihe (beim Zerreißen rote Funken)
    flash(bad ? '#ff2038' : '#fff3c0', .3, 420); shake(o.machine, o.k === 'jackpot' ? 24 : 13, KICK); buzz([40, 30, 40, 30, 90]); ring(wx, wy, bad ? '#ff2f4a' : '#ffe27a', big * .8, 16);
    for (let i = 0; i < 60; i++) { const vx = (R() - .5) * W * 1.7, vy = -H * (.35 + .75 * R()); add(bad ? { x: wx + (R() - .5) * o.win.w, y: wy, vx, vy: vy * .7, g: H * 1.5, z: 12 + R() * 16, e: 1 + R(), s: pic('glow', pick(C)) } : { x: wx + (R() - .5) * o.win.w, y: wy, vx, vy, g: H * 1.9, z: 24 + R() * 22, e: 1.7 + R() * .7, solid: true, flip: R() < .5 ? 4 + R() * 6 : 0, w: (R() - .5) * 5, r: (R() - .5) * 1.2, s: energie() }); }
    // 2. Bühne: Karte fliegt groß in die Mitte
    at(KICK, () => {
      el.classList.add('go'); o.go(x / W, y / H, box.height / big); flash('#ffffff', .8, 520); ring(x, y, C[0], big * 1.1, 22);
      an(K, [{ transform: 'perspective(1100px) ' + to0 }, { transform: 'perspective(1100px) rotateY(360deg)' }], { duration: 560, easing: 'cubic-bezier(.2,.75,.25,1)' });
    });
    let knall = 0; const B = BOOM[o.k], boom = (z, px) => { flash(C[0], knall++ ? .18 : bad ? .4 : .6, 520); /* nur der erste Einschlag blitzt stark */ shake(S, px, 520); ring(x, y, '#ffffff', big * .95, 26); ring(x, y, C[0], big * 1.35, 40); at(90, () => ring(x, y, C[1], big * 1.1, 14)); an(q('.jpG'), [{ opacity: 1, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(1.9)' }], { duration: 700, easing: 'ease-out' }); an(K, [{ transform: 'scale(' + z + ')' }, { transform: 'scale(.95)', offset: .55 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); buzz([90, 40, 140]); };
    const sparks = (n, v) => burst(n, x, y, v || big * 1.7, () => ({ z: 14 + R() * 30, e: .6 + R() * .9, d: 2.1, g: H * .25, s: pic('glow', pick(C)) }));
    // 3. Einschlag je Symbol
    if (bad) {
      at(1080, () => { const Z = []; for (let i = 0; i <= 14; i++) Z.push({ transform: 'translate(' + (i % 2 ? 1 : -1) * i * .55 + 'px,0) rotate(' + (i % 2 ? 1 : -1) * i * .22 + 'deg)' }); an(K, Z, { duration: B - 1080 }); });
      at(B, () => {
        boom(1.12, 22); sparks(46); q('.jpA').style.visibility = 'hidden';
        for (const [s, d] of [['.l', -1], ['.r', 1]]) { const h = q('.jpH' + s); h.style.visibility = 'visible'; an(h, [{ transform: 'none' }, { transform: 'translate(' + d * 26 + '%,-9%) rotate(' + d * 13 + 'deg)', offset: .16, easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: 'translate(' + d * 62 + '%,' + Math.round(H / box.height * 110) + '%) rotate(' + d * 95 + 'deg)' }], { duration: 1900 }); }
        burst(52, x, y, big * 1.25, () => ({ z: 12 + R() * 24, e: 1.3 + R() * 1.3, d: 1.3, g: H * .75, solid: true, flip: 4 + R() * 8, s: pic('shred', pick(['#f3d255', '#5fa8e8', '#fff6dc', '#e0b83a'])) }));
      });
    }
    if (o.k === 'swap') {
      at(1060, () => { an(K, [{ transform: 'perspective(1100px)' }, { transform: 'perspective(1100px) rotateY(1260deg) rotateZ(200deg) scale(.03)' }], { duration: B - 1060, easing: 'cubic-bezier(.6,0,.9,.5)' }); for (let i = 0; i < 90; i++) { const a = R() * 6.3, r = big * (.5 + R() * .6); add({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.sin(a) * 260, vy: Math.cos(a) * 260, z: 10 + R() * 22, e: 1, pull: { x, y, f: 2600 }, s: pic('glow', pick(C)) }); } });
      at(B, () => { boom(1, 14); q('.jpA').style.visibility = 'hidden'; q('.jpN').style.visibility = 'visible'; an(K, [{ transform: 'perspective(1100px) rotateY(-1080deg) scale(.03)' }, { transform: 'perspective(1100px) rotateY(0) scale(1.14)', offset: .75 }, { transform: 'perspective(1100px)' }], { duration: 760, easing: 'cubic-bezier(.15,.7,.3,1)' }); sparks(80, big * 2); burst(26, x, y, big * 1.3, () => ({ z: 18 + R() * 30, e: .9 + R(), d: 1.8, blink: true, s: pic('star', pick(C)) })); });
    }
    if (o.icon) an(q('.jpI'), [{ opacity: 0, transform: 'translateY(' + -Math.round(H * .75) + 'px) scale(2.6) rotate(-540deg)' }, { opacity: 1, offset: .2 }, { opacity: 1, transform: 'none' }], { duration: 420, delay: B - 420, easing: 'cubic-bezier(.6,0,1,.7)' });
    if (o.k === 'tm') {
      at(B, () => { boom(1.2, 18); sparks(80, big * 2); an(q('.jpI'), [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.35)', opacity: 1, offset: .25 }, { transform: 'scale(.1) rotate(360deg)', opacity: 0 }], { duration: 620, easing: 'ease-in' }); });
      for (const d of [0, 70, 160, 330, 600, 980, 1400, 1850]) at(B + d, () => { bolt(x, y, C[0]); if (d < 200) bolt(x, y, C[0]); });
      at(B, () => stream(2, 26, () => { const a = R() * 6.3; add({ x: x + Math.cos(a) * box.width * .6, y: y + Math.sin(a) * box.height * .55, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90 - 60, z: 10 + R() * 20, e: .8, s: pic('glow', C[0]) }); }));
    }
    if (o.k === 'shiny' || o.k === 'anim') at(B, () => {
      boom(o.k === 'anim' ? 1.26 : 1.14, o.k === 'anim' ? 20 : 9); q('.jpA').style.visibility = 'hidden'; q('.jpN').style.visibility = 'visible'; sparks(60, big * 1.9); burst(46, x, y, big * 1.5, () => ({ z: 16 + R() * 40, e: 1 + R() * 1.3, d: 1.7, blink: true, s: pic('star', pick(C)) }));
      stream(2.2, 40, () => add({ x: x + (R() - .5) * box.width * 1.7, y: y + (R() - .5) * box.height * 1.35, vx: 0, vy: -24, z: 14 + R() * 34, e: .7 + R() * .5, blink: true, grow: true, s: pic('star', pick(C)) }));
    });
    if (o.k === 'up2') {
      const hop = i => { boom(1.12 + i * .1, 9 + i * 7); sparks(36 + i * 20); burst(16, x, y, big, () => ({ z: 22 + R() * 26, e: 1 + R() * .5, d: 1.5, up: true, s: pic('arrow', '#8dff86'), solid: true, vy: -H * (.5 + R() * .7) })); };
      at(B, () => hop(0)); at(B + 430, () => hop(1)); at(B - 150, () => stream(2.4, 30, () => add({ x: R() * W, y: H + 20, vx: 0, vy: -H * (.7 + R() * .9), z: 16 + R() * 34, e: 1.5, up: true, solid: R() < .5, s: pic(R() < .6 ? 'arrow' : 'glow', '#7dff7a') })));
    }
    if (o.k === 'hp') {
      const beat = i => { boom(1.13 + i * .05, 6); sparks(26); burst(22, x, y, big * 1.2, () => ({ z: 18 + R() * 28, e: 1.1 + R() * .7, d: 1.7, solid: true, up: true, s: pic('plus', pick(['#ff7f9a', '#ffc2d0'])) })); };
      at(B, () => beat(0)); at(B + 330, () => beat(1)); at(B + 1050, () => beat(0)); at(B, () => stream(2.2, 22, () => add({ x: x + (R() - .5) * box.width * 1.8, y: y + box.height * .55, vx: (R() - .5) * 30, vy: -H * (.25 + R() * .3), z: 14 + R() * 24, e: 1.5, up: true, solid: true, grow: true, s: pic('plus', pick(['#ff7f9a', '#ffc2d0', '#ffffff'])) })));
    }
    if (o.k === 'dmg') {
      at(B, () => { boom(1.28, 30); flash('#fff2c0', .75, 480); sparks(110, big * 2.4); burst(26, x, y, big * 1.9, () => ({ z: 60 + R() * 70, e: .5 + R() * .4, d: 3, s: pic('glow', pick(['#ff5a1f', '#ff8a2a'])) })); an(q('.jpI'), [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 1, offset: .3 }, { transform: 'scale(2.1)', opacity: 0 }], { duration: 560 }); });
      for (const d of [420, 760]) at(B + d, () => { const px = x + (R() - .5) * box.width, py = y + (R() - .5) * box.height; ring(px, py, '#ffb02a', big * .5, 16); shake(S, 11, 300); burst(26, px, py, big * 1.2, () => ({ z: 14 + R() * 30, e: .5 + R() * .5, d: 2.4, s: pic('glow', pick(C)) })); });
      at(B, () => stream(2.2, 34, () => add({ x: R() * W, y: H + 10, vx: (R() - .5) * 60, vy: -H * (.4 + R() * .6), z: 8 + R() * 16, e: 1.5, blink: true, s: pic('glow', pick(C)) })));
    }
    if (o.k === 'item' || o.k === 'energy' || o.k === 'tree' || o.k === 'neulv' || o.k === 'auftrag' || o.k === 'foteil' || o.k === 'kugel') {
      at(B, () => { boom(1.12, 14); sparks(56); an(q('.jpI'), [{ transform: 'scale(1.7)' }, { transform: 'scale(.9)', offset: .5 }, { transform: 'none' }], { duration: 420 }); burst(30, x, y, big * 1.4, () => ({ z: 16 + R() * 32, e: 1 + R(), d: 1.7, blink: true, s: pic('star', pick(C)) })); });
    }
    if (o.k === 'neulv') at(B, () => stream(2.2, 22, () => add({ x: R() * W, y: H + 20, vx: 0, vy: -H * (.6 + R() * .8), z: 16 + R() * 30, e: 1.5, up: true, solid: true, s: pic('arrow', '#8dff86') })));
    if (o.k === 'pack' || o.k === 'gold' || o.k === 'egg') { // Tüte oder Ei zittert, saugt Energien an, dann platzt das Licht heraus
      const G = o.k === 'gold';
      at(1040, () => { const Z = []; for (let i = 0; i <= 16; i++) Z.push({ transform: 'translate(' + (i % 2 ? 1 : -1) * i * .4 + 'px,0) rotate(' + (i % 2 ? 1 : -1) * i * .24 + 'deg) scale(' + (1 - i * .006) + ')' }); an(K, Z, { duration: B - 1040 }); for (let i = 0; i < (G ? 60 : 44); i++) { const a = R() * 6.3, r = big * (.55 + R() * .5), en = i % 3 === 0; add({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.sin(a) * 240, vy: Math.cos(a) * 240, z: en ? 26 + R() * 12 : 10 + R() * 20, e: .9, pull: { x, y, f: 2700 }, solid: en, up: en, s: en ? energie() : pic('glow', pick(C)) }); } });
      const auf = i => { boom(1.16 + i * .08, 14 + i * 8); sparks(G ? 70 : 50, big * 2); burst(G ? 34 : 28, x, y, big * 1.7, () => ({ z: 28 + R() * 26, e: 1.2 + R() * .8, d: 1.5, g: H * .35, solid: true, r: (R() - .5) * 1.2, w: (R() - .5) * 4, s: energie() })); if (G) burst(34, x, y, big * 1.6, () => ({ z: 18 + R() * 40, e: 1 + R() * 1.2, d: 1.7, blink: true, s: pic('star', pick(C)) })); };
      at(B, () => auf(0)); if (G) at(B + 460, () => auf(1));
      at(B, () => stream(2, G ? 34 : 18, () => add({ x: x + (R() - .5) * box.width * 1.8, y: y + (R() - .5) * box.height * 1.4, vx: 0, vy: -30, z: 14 + R() * 30, e: .7 + R() * .5, blink: true, grow: true, s: pic('star', pick(C)) })));
    }
    if (o.k === 'jackpot') { // volle Eskalation: drei Explosionen, Feuerwerk, Blitze, Münzfontänen. Nur die drei Explosionen blitzen, damit es nicht flackert
      const J = el.querySelector('.jpR'), muenze = f => ({ z: 24 + R() * 22, e: 1.9 + R() * .7, solid: true, flip: 5 + R() * 7, w: (R() - .5) * 3, r: (R() - .5), s: pic('coin', ''), ...f });
      const knallt = (i, px) => { boom(1.2 + i * .12, px); shake(J, px, 620); sparks(70 + i * 20, big * (2.1 + i * .3)); burst(44, x, y, big * (1.9 + i * .3), () => muenze({ d: 1, g: H * 1.1 })); burst(26, x, y, big * 1.8, () => ({ z: 24 + R() * 46, e: 1.1 + R(), d: 1.6, blink: true, s: pic('star', pick(C)) })); for (let b = 0; b < 4 + i * 2; b++) bolt(x, y, pick(C)); };
      at(B, () => { el.classList.add('bumm'); knallt(0, 26); });
      for (let i = 0; i < 8; i++) at(B + 260 + i * 120, () => { shake(S, 9 + i, 110); ring(x, y, C[i % 4], big * .9, 12); buzz(18); }); // jeder Buchstabe schlägt ein
      at(B + 1900, () => knallt(1, 32)); at(B + 3900, () => { knallt(2, 40); flash('#fff6c8', .7, 700); ring(x, y, '#ff3fa8', big * 2, 60); });
      for (let t = 700; t < 5400; t += 290) at(B + t, () => { const fx = W * (.08 + .84 * R()), fy = H * (.06 + .6 * R()), c = pick(['#ff4f7a', '#ffd23f', '#5dffb0', '#4fb4ff', '#d28bff', '#ff9a3f']); ring(fx, fy, c, big * .38, 9); burst(22, fx, fy, big * .85, () => ({ z: 12 + R() * 20, e: .8 + R() * .6, d: 2, g: H * .3, s: pic('glow', c) })); });
      for (let t = 420; t < 5200; t += 640) at(B + t, () => bolt(x, y, pick(C)));
      at(B, () => { for (const d of [0, 1]) stream(5.1, 36, () => add(muenze({ x: d ? W + 10 : -10, y: H * .98, vx: (d ? -1 : 1) * W * (.25 + R() * .75), vy: -H * (.95 + R() * .6), g: H * 1.25 }))); stream(5.1, 18, () => add({ x: R() * W, y: -24, vx: (R() - .5) * 90, vy: H * (.3 + R() * .3), g: H * .25, z: 24 + R() * 20, e: 2, solid: true, flip: R() < .5 ? 0 : 5, r: (R() - .5) * 1.2, w: (R() - .5) * 4, s: R() < .6 ? energie() : pic('conf', pick(C)) })); });
    }
    // Regen bei allem Guten: Energien, dazu Konfetti in den Farben des Symbols (bei Item und Boostern nur Energien)
    const nurEn = ['item', 'pack', 'energy', 'tree', 'gold'].includes(o.k);
    if (!bad && o.k !== 'dmg' && o.k !== 'jackpot') at(B, () => stream(1.9, 30, () => { const en = nurEn || R() < .5; add({ x: R() * W, y: -24, vx: (R() - .5) * 90, vy: H * (.3 + R() * .3), g: H * .2, z: en ? 24 + R() * 18 : 9 + R() * 11, e: 2.1, solid: true, flip: en && R() < .5 ? 0 : 4 + R() * 6, r: (R() - .5) * 1.2, w: (R() - .5) * 4, s: en ? energie() : pic('conf', pick(C)) }); }));
    at(B + 60, () => el.classList.add('txt'));
    if (o.k === 'tree' && !o.kette) { at(TREE, () => stop()); ends = performance.now() + TREE; return TREE; }
    const halt = o.k === 'jackpot' ? JACK : HOLD; at(halt, () => finish(n, bad ? null : to0, K));
    ends = performance.now() + halt + BACK; return halt + BACK;
  }
  function finish(n, to0, K) { // zurück in den Automaten
    streams = []; el.classList.add('aus'); const f = o; f.back();
    if (to0) an(K, [{ transform: 'none' }, { transform: to0 }], { duration: BACK, easing: 'cubic-bezier(.5,0,.3,1)' });
    at(BACK, () => { if (n === run) stop(); });
  }
  function stop(quiet) { // Ende oder Tippen
    run++; T.forEach(clearTimeout); T = []; cancelAnimationFrame(raf); raf = 0; const f = o; o = null;
    if (el) { el.hidden = true; el.className = ''; el.innerHTML = ''; } el = cv = g = null; L = []; streams = [];
    if (f && !quiet) { f.back(); f.end(); } else if (f) f.back();
  }
  root.Jackpot = { play, stop, warm: () => EN().forEach(t => pic('energy', t)), get an() { return !!o; }, ms: HOLD + BACK, jackMs: JACK + BACK };
})(typeof window !== 'undefined' ? window : globalThis);
