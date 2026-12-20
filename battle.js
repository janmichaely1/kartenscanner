// Kampfmodus: Free for all. Engine (Sim, ohne DOM, in Node testbar) + Pixel-Renderer (Arena).
(function (root) {
  // ---------- Engine ----------
  const TYPE_KEY = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'metal', Dragon: 'dragon', Colorless: 'normal', Fairy: 'fairy' };
  const COL = { fire: '#ff7a1f', water: '#3fa7ff', grass: '#4ccf4c', electric: '#ffe14d', psychic: '#d45bff', fighting: '#c8843f', dark: '#8a5dd0', metal: '#b4bccc', dragon: '#e0a030', normal: '#e8e8e8', fairy: '#ff8fd0' };
  const SLOTS = 10, DMG_SCALE = 0.42, LEVEL_BONUS = 0.05, STAR_BONUS = [1, 1.2, 1.35], EX_MALUS = 0.8;

  // c: {id, name, img, type (EN), hp, dmg, retreat, weak[], resist[], level, owner, atk, stars (0/1/2)}
  function makeFighter(c) {
    const lv = Math.max(1, c.level || 1), k = TYPE_KEY[c.type] || 'normal';
    // Basiswerte (KP, Schaden): Art Rare +20 %, Super Art Rare +35 %, ex-Karten −20 %, dazu +5 % pro Level
    const mul = (STAR_BONUS[c.stars || 0] || 1) * (c.ex ? EX_MALUS : 1) * (1 + LEVEL_BONUS * (lv - 1));
    let dmg = (c.dmg > 0 ? c.dmg : 20) * mul * DMG_SCALE, cd = 2.1 + 0.35 * Math.min(4, c.retreat || 0);
    if (k === 'dragon') { dmg *= 1.25; cd *= 1.2; }
    if (k === 'normal') cd *= 0.85;
    const maxHp = Math.round((c.hp > 0 ? c.hp : 60) * mul);
    return { ...c, level: lv, k, maxHp, hp: maxHp, dmg, cd, st: {}, alive: true, slot: -1, weak: c.weak || [], resist: c.resist || [] };
  }

  // Arena-Geometrie (logische Pixel). Füße der Kämpfer bleiben in dieser Ellipse.
  const AX = 108, AY = 204, ARX = 86, ARY = 60;
  // Reichweite (px) und Geschosstempo (px/s) je Typ
  const RANGE = { fighting: 30, dark: 44, normal: 55, dragon: 70, grass: 70, fairy: 75, metal: 80, fire: 90, water: 90, psychic: 110, electric: 120 };
  const PSPEED = { fire: 150, water: 140, grass: 120, psychic: 130, fighting: 170, dark: 160, metal: 220, dragon: 150, normal: 180, fairy: 120 };
  const HIT_R = 11, BASE_MISS = 0.05;

  class Sim {
    constructor(cards, rnd = Math.random) {
      this.rnd = rnd; this.t = 0; this.events = []; this.pending = []; this.refill = []; this.ko = [];
      this.queue = cards.map(makeFighter);
      for (let i = this.queue.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]]; }
      this.total = this.queue.length;
      this.slots = new Array(SLOTS).fill(null);
      for (let i = 0; i < SLOTS && this.queue.length; i++) this.enter(i, i);
      this.done = false; this.ranking = null;
    }
    enter(i, k) {
      const f = this.queue.shift(); if (!f) { this.slots[i] = null; return; }
      // Startpunkt: am Rand der Arena verteilt (beim Start gleichmäßig, später zufällig)
      const ang = k != null ? -Math.PI / 2 + k * 2 * Math.PI / SLOTS : this.rnd() * Math.PI * 2;
      f.x = AX + Math.cos(ang) * ARX * 0.85; f.y = AY + Math.sin(ang) * ARY * 0.85;
      f.range = RANGE[f.k] || 60; f.mspd = 26 * (2.4 / f.cd); f.tgt = null; f.retgt = 0;
      f.slot = i; f.enterT = this.t; f.next = this.t + 0.8 + this.rnd() * 1.6; f.tick = this.t + 1;
      this.slots[i] = f; this.events.push({ e: 'enter', f, t: this.t });
    }
    alive() { return this.slots.filter(f => f && f.alive); }
    pickTarget(a) {
      const foes = this.alive().filter(x => x !== a); if (!foes.length) return null;
      if (this.rnd() < 0.6) return foes.reduce((m, x) => Math.hypot(x.x - a.x, x.y - a.y) < Math.hypot(m.x - a.x, m.y - a.y) ? x : m);
      return foes[Math.floor(this.rnd() * foes.length)];
    }
    move(f, dt) {
      const t = this.t;
      if (t - f.enterT < 0.5 || f.st.para > t) return;
      if (!f.tgt || !f.tgt.alive || t > f.retgt) { f.tgt = this.pickTarget(f); f.retgt = t + 3 + this.rnd() * 3; }
      let vx = 0, vy = 0;
      const b = f.tgt;
      if (f.dodgeUntil > t) { vx = f.dodgeX * 2.6; vy = f.dodgeY * 2.6; } // Ausweichschritt
      else if (b) {
        const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        if (d > f.range * 0.85) { vx = ux; vy = uy; }                        // ran an das Ziel
        else if (f.range > 60 && d < f.range * 0.45) { vx = -ux * 0.5; vy = -uy * 0.5; } // Fernkämpfer halten Abstand
        else { const s = Math.sin(t * 0.9 + f.slot * 1.7) > 0 ? 1 : -1; vx = -uy * 0.35 * s; vy = ux * 0.35 * s; } // seitlich ausweichen
      }
      // Abstand zu den anderen halten
      for (const o of this.slots) {
        if (!o || o === f || !o.alive) continue;
        const dx = (f.x - o.x) / 34, dy = (f.y - o.y) / 30, d = Math.hypot(dx, dy);
        if (d < 1 && d > 0) { vx += dx / d * (1 - d) * 2.2; vy += dy / d * (1 - d) * 2.2; }
        else if (d === 0) vx += this.rnd() - 0.5;
      }
      const sp = f.mspd * (f.st.slow > t ? 0.55 : 1);
      f.x += vx * sp * dt; f.y += vy * sp * dt;
      // in der Arena bleiben
      const ex = (f.x - AX) / ARX, ey = (f.y - AY) / ARY, e = Math.hypot(ex, ey);
      if (e > 1) { f.x = AX + ex / e * ARX; f.y = AY + ey / e * ARY; }
      f.vx = vx; f.moving = Math.hypot(vx, vy) > 0.2;
    }
    step(dt) {
      if (this.done) return;
      this.t += dt; const t = this.t;
      for (const f of this.slots) {
        if (!f || !f.alive) continue;
        if (f.tick <= t) {
          f.tick = t + 1;
          if (f.st.burn && f.st.burn.until > t) this.hurt(f, f.st.burn.dps, 'burn', null);
          if (f.alive && f.st.poison && f.st.poison.until > t) this.hurt(f, f.st.poison.dps, 'poison', null);
        }
        if (!f.alive) continue;
        this.move(f, dt);
        if (t >= f.next && t - f.enterT > 0.5 && f.tgt && f.tgt.alive && Math.hypot(f.tgt.x - f.x, f.tgt.y - f.y) <= f.range) this.attack(f);
      }
      for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].at <= t) { const p = this.pending.splice(i, 1)[0]; this.resolve(p); }
      for (let i = this.refill.length - 1; i >= 0; i--) if (this.refill[i].at <= t) { const r = this.refill.splice(i, 1)[0]; this.enter(r.slot); }
      if (!this.queue.length && !this.refill.length && !this.pending.length && this.alive().length <= 1) {
        const w = this.alive()[0] || this.ko[this.ko.length - 1];
        this.ranking = [w, ...this.ko.filter(f => f !== w).reverse()];
        this.done = true; this.events.push({ e: 'end', winner: w, t });
      }
    }
    attack(a) {
      const t = this.t, rnd = this.rnd;
      if (a.st.para > t) { a.next = a.st.para; return; }
      let b = a.tgt, self = false;
      if (a.st.conf) { a.st.conf = false; if (rnd() < 0.5) { b = a; self = true; } }
      // Ziel wird dort anvisiert, wo es gerade steht. Läuft es weg, geht der Angriff daneben.
      const aimX = b.x, aimY = b.y, dist = Math.hypot(aimX - a.x, aimY - a.y);
      const travel = self ? 0.3 : a.k === 'electric' ? 0.15 : a.k === 'fighting' ? 0.25 + dist / PSPEED.fighting : 0.12 + dist / (PSPEED[a.k] || 150);
      this.events.push({ e: 'atk', a, b, k: a.k, t0: t, t1: t + travel, self, ax: a.x, ay: a.y, bx: aimX, by: aimY });
      this.pending.push({ at: t + travel, a, b, self, aimX, aimY });
      a.next = t + a.cd * (a.st.slow > t ? 1.4 : 1) * (0.85 + rnd() * 0.3);
      a.lungeT = t; a.lungeX = Math.sign(aimX - a.x); a.lungeY = Math.sign(aimY - a.y);
      // Ziel weicht evtl. seitlich aus: je schneller (Tempo), desto öfter
      if (!self && !(b.st.para > t) && rnd() < Math.min(0.55, 0.28 * b.mspd / 26)) {
        const ux = (aimX - a.x) / (dist || 1), uy = (aimY - a.y) / (dist || 1), sd = rnd() < 0.5 ? 1 : -1;
        b.dodgeUntil = t + 0.12 + rnd() * 0.1 + Math.min(0.3, travel * 0.6); b.dodgeX = -uy * sd; b.dodgeY = ux * sd;
      }
    }
    resolve({ a, b, self, aimX, aimY }) {
      const t = this.t, rnd = this.rnd;
      if (!self && (!b.alive || Math.hypot(b.x - aimX, b.y - aimY) > HIT_R || rnd() < BASE_MISS)) {
        this.events.push({ e: 'miss', a, b, k: a.k, x: aimX, y: aimY, t }); return;
      }
      if (!b.alive) return;
      let d = a.dmg * (0.9 + rnd() * 0.2), crit = false, weak = false;
      if (self) d *= 0.5;
      else {
        if (b.weak.includes(a.type)) { d *= 1.5; weak = true; }
        if (b.resist.includes(a.type)) d *= 0.8;
      }
      if (a.k === 'fighting' && rnd() < 0.25) { d *= 1.6; crit = true; }
      if (b.st.shield > t) d *= 0.7;
      d = Math.max(1, Math.round(d));
      this.events.push({ e: 'hit', a, b, k: a.k, d, crit, weak, self, t, x: b.x, y: b.y });
      this.hurt(b, d, crit ? 'crit' : 'hit', a);
      if (self) return;
      switch (a.k) {
        case 'fire': if (b.alive) b.st.burn = { until: t + 3.2, dps: Math.max(1, Math.round(a.dmg * 0.12)) }; break;
        case 'water': b.st.slow = t + 4; break;
        case 'grass': this.heal(a, Math.round(d * 0.25)); break;
        case 'electric': if (rnd() < 0.3 && b.alive) { b.st.para = t + 2; b.next = Math.max(b.next, t + 2); } break;
        case 'psychic': if (rnd() < 0.35) b.st.conf = true; break;
        case 'dark': if (b.alive) b.st.poison = { until: t + 5.2, dps: Math.max(1, Math.round(a.dmg * 0.08)) }; break;
        case 'metal': a.st.shield = t + 4; break;
        case 'fairy': this.heal(a, Math.round(a.maxHp * 0.08)); break;
      }
    }
    hurt(b, d, kind, a) {
      if (!b.alive) return;
      b.hp -= d; b.hitT = this.t;
      if (kind === 'burn' || kind === 'poison') this.events.push({ e: 'dot', b, d, kind, t: this.t });
      if (b.hp <= 0) {
        b.hp = 0; b.alive = false; b.koT = this.t; b.killer = a; this.ko.push(b);
        this.events.push({ e: 'ko', b, a, t: this.t });
        this.refill.push({ slot: b.slot, at: this.t + 0.9 });
      }
    }
    heal(a, h) {
      if (!a.alive || h <= 0 || a.hp >= a.maxHp) return;
      a.hp = Math.min(a.maxHp, a.hp + h); this.events.push({ e: 'heal', f: a, h, t: this.t });
    }
  }
  function simulate(cards, rnd) {
    const s = new Sim(cards, rnd); let n = 0;
    while (!s.done && n++ < 200000) { s.step(0.05); s.events.length = 0; }
    return s;
  }

  // ---------- Pixel-Schrift 3×5 ----------
  const G = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
    '.': '000000000000010', '!': '010010010000010', '?': '110001010000010', '+': '000010111010000', '-': '000000111000000', ' ': '000000000000000',
    '×': '000101010101000', ':': '000010000010000'
  };
  const norm = s => String(s).toUpperCase().replace(/ß/g, 'SS').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function textW(s) { return norm(s).length * 4 - 1; }
  function text(ctx, s, x, y, col, outline = '#000') {
    s = norm(s); x = Math.round(x); y = Math.round(y);
    const draw = (ox, oy, c) => {
      ctx.fillStyle = c;
      for (let i = 0; i < s.length; i++) {
        const g = G[s[i]] || G['?'];
        for (let p = 0; p < 15; p++) if (g[p] === '1') ctx.fillRect(x + i * 4 + (p % 3) + ox, y + ((p / 3) | 0) + oy, 1, 1);
      }
    };
    if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) draw(ox, oy, outline);
    draw(0, 0, col);
  }

  // ---------- Arena (Renderer) ----------
  const W = 216, H = 288, CX = 108, CY = 196, RX = 106, RY = 84;
  const PILLARS = [8, 54, 152, 198];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  function buildStatic() {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), px = im.data;
    const SKY = ['#0a0a22', '#121034', '#1b1540', '#271c4d'].map(hex);
    const set = (x, y, c) => { const o = (y * W + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
    const C = {
      brickA: hex('#3d3656'), brickB: hex('#443c5f'), mortar: hex('#231f36'), wallShadow: hex('#1e1a2e'),
      ground: hex('#17131f'), ground2: hex('#1c1726'), rimL: hex('#6a6286'), rim: hex('#4f4868'), rimD: hex('#3a3452'),
      tileA: hex('#2e2942'), tileB: hex('#342e4b'), tileLine: hex('#262138'), rune: hex('#40366a'), star: hex('#d8d4ff'), star2: hex('#8a84c0')
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const b = BAYER[(y % 4) * 4 + (x % 4)] / 16;
      const merlonGap = y < 62 && y >= 54 && (x % 14) >= 8;
      if (y < 54 || merlonGap) {
        const v = Math.min(2.999, (y / 62) * 3), i = Math.floor(v), f = v - i;
        let c = f > b ? SKY[i + 1] : SKY[i];
        const h = hash(x, y);
        if (h > 0.996) c = C.star; else if (h > 0.99) c = C.star2;
        set(x, y, c); continue;
      }
      if (y < 108) {
        const yy = y - 54, row = Math.floor(yy / 6), off = (row % 2) * 6;
        let c = (yy % 6 === 5 || (x + off) % 12 === 11) ? C.mortar : (hash(Math.floor((x + off) / 12), row) > 0.5 ? C.brickA : C.brickB);
        if (y >= 103) c = (y + x) % 2 ? C.wallShadow : C.mortar;
        set(x, y, c); continue;
      }
      const dx = (x - CX) / RX, dy = (y - CY) / RY, d = dx * dx + dy * dy;
      if (d > 1) { set(x, y, hash(x, y) > 0.85 ? C.ground2 : C.ground); continue; }
      if (d > 0.86) { set(x, y, d > 0.95 ? C.rimD : (dy < 0 ? C.rimL : C.rim)); continue; }
      const rdx = (x - CX) / 38, rdy = (y - CY) / 28, rd = rdx * rdx + rdy * rdy;
      if (rd > 0.82 && rd < 1.0) { set(x, y, C.rune); continue; }
      const tx = Math.floor((x - CX + 400) / 10), ty = Math.floor((y - CY + 400) / 7);
      const line = (x - CX + 400) % 10 === 0 || (y - CY + 400) % 7 === 0;
      set(x, y, line ? C.tileLine : ((tx + ty) % 2 ? C.tileA : C.tileB));
    }
    ctx.putImageData(im, 0, 0);
    // Säulen mit Fackelschalen
    for (const x0 of PILLARS) {
      const x = x0 - 5;
      ctx.fillStyle = '#7a7298'; ctx.fillRect(x - 1, 44, 12, 4); ctx.fillRect(x - 1, 108, 12, 4);
      ctx.fillStyle = '#57506e'; ctx.fillRect(x, 48, 10, 60);
      ctx.fillStyle = '#6b6388'; ctx.fillRect(x, 48, 2, 60);
      ctx.fillStyle = '#3d3754'; ctx.fillRect(x + 8, 48, 2, 60);
      ctx.fillStyle = '#4a4360'; for (let y = 52; y < 106; y += 9) ctx.fillRect(x + 2, y, 6, 1);
      ctx.fillStyle = '#5b4a3a'; ctx.fillRect(x + 1, 41, 8, 3); ctx.fillStyle = '#3a2e24'; ctx.fillRect(x + 2, 44, 6, 1);
    }
    // Mond
    ctx.fillStyle = '#f2ecc0';
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y <= 36) ctx.fillRect(184 + x, 22 + y, 1, 1);
    ctx.fillStyle = '#d6cf9c'; ctx.fillRect(181, 20, 2, 2); ctx.fillRect(186, 24, 2, 1); ctx.fillRect(185, 18, 1, 1);
    return cv;
  }

  const HEART = ['01010', '11111', '01110', '00100'];
  const STAR = ['00100', '11111', '01110', '01010', '10001'];
  const RUNE = ['101010101', '010111010', '111101111', '110011110', '011110011', '100111001', '111010111', '101101101'];

  class Arena {
    constructor(canvas, sim, opts = {}) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      // Logisch 216×288 Pixelart, gezeichnet in Bildschirmauflösung (Kartenbilder scharf)
      const cssW = canvas.clientWidth || 400;
      this.S = Math.max(2, Math.min(6, Math.round(cssW * (root.devicePixelRatio || 1) / W)));
      canvas.width = W * this.S; canvas.height = H * this.S;
      this.ctx.imageSmoothingEnabled = false;
      this.sim = sim; this.opts = opts; this.speed = 1; this.bg = buildStatic();
      this.fx = []; this.impacts = []; this.parts = []; this.nums = []; this.imgs = new Map();
      this.shakeUntil = 0; this.flashUntil = 0; this.running = false;
      this.amb = Array.from({ length: 22 }, () => ({ x: Math.random() * W, y: 60 + Math.random() * 220, v: 3 + Math.random() * 6, c: Math.random() < 0.5 ? '#ffe9a8' : '#c9a8ff', ph: Math.random() * 6 }));
    }
    img(f) {
      if (this.imgs.has(f.id)) return this.imgs.get(f.id);
      const im = new Image(); im.decoding = 'async'; im.src = String(f.img || '').replace('/low.webp', '/high.webp'); this.imgs.set(f.id, im); return im;
    }
    start() {
      this.running = true; let last = performance.now();
      const loop = now => {
        if (!this.running) return;
        const real = Math.min(0.05, (now - last) / 1000); last = now;
        const dt = real * this.speed;
        this.sim.step(dt); this.consume(); this.update(dt); this.draw();
        if (this.sim.done && !this.ended) { this.ended = true; setTimeout(() => this.opts.onEnd?.(this.sim), 1200); }
        this.opts.onFrame?.(this.sim);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    stop() { this.running = false; }
    center(f) { return { x: Math.round(f.x), y: Math.round(f.y) - 14 }; }
    // ---- Partikel ----
    part(x, y, vx, vy, life, c, s = 1, g = 0) { this.parts.push({ x, y, vx, vy, life, max: life, c, s, g }); }
    burst(x, y, n, cols, sp = 40, life = 0.5, g = 0, s = 1) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random() * 0.7); this.part(x, y, Math.cos(a) * v, Math.sin(a) * v, life * (0.6 + Math.random() * 0.6), cols[i % cols.length], s, g); }
    }
    consume() {
      const t = this.sim.t;
      for (const ev of this.sim.events) {
        if (ev.e === 'atk') {
          this.fx.push({ k: ev.k, ax: Math.round(ev.ax), ay: Math.round(ev.ay) - 14, bx: Math.round(ev.bx), by: Math.round(ev.by) - 14, t0: ev.t0, t1: ev.t1, seed: Math.random() * 100 });
        } else if (ev.e === 'hit') {
          const B = this.center(ev.b); this.impact(ev.k, B.x, B.y, t, ev);
          this.num(B.x, B.y - 12, String(ev.d) + (ev.crit ? '!' : ''), ev.crit || ev.weak ? '#ff5a5a' : '#ffffff');
        } else if (ev.e === 'miss') {
          const x = Math.round(ev.x), y = Math.round(ev.y);
          this.burst(x, y - 2, 8, ['#8a7f9e', '#5d5470', '#b0a8c4'], 22, 0.4, 30);
          if (ev.k === 'electric') { this.impacts.push({ k: 'electric', x, y: y - 6, t0: t, dur: 0.2, seed: Math.random() * 100 }); }
          this.num(x, y - 26, 'DANEBEN', '#b9b3cc');
        } else if (ev.e === 'dot') {
          const B = this.center(ev.b); this.num(B.x + 6, B.y - 8, String(ev.d), ev.kind === 'burn' ? '#ff9a3c' : '#c77dff');
        } else if (ev.e === 'heal') {
          const A = this.center(ev.f); this.num(A.x - 6, A.y - 10, '+' + ev.h, '#6dff7a');
        } else if (ev.e === 'ko') {
          const B = this.center(ev.b); this.burst(B.x, B.y, 16, ['#ffffff', '#bbbbbb', '#777777'], 30, 0.6, 20);
          this.opts.onKo?.(ev);
        } else if (ev.e === 'enter') {
          const p = { x: ev.f.x, y: ev.f.y }; this.img(ev.f);
          setTimeout(() => this.burst(p.x, p.y, 10, ['#8a7f9e', '#5d5470'], 25, 0.4, 30), 0);
        }
      }
      this.sim.events.length = 0;
      this.fx = this.fx.filter(f => t <= f.t1 + 0.05);
      this.impacts = this.impacts.filter(f => t <= f.t0 + f.dur);
      this.nums = this.nums.filter(n => t <= n.t0 + 0.9);
    }
    num(x, y, s, c) { this.nums.push({ x, y, s, c, t0: this.sim.t }); }
    impact(k, x, y, t, ev) {
      const I = d => this.impacts.push({ k, x, y, t0: t, dur: d, seed: Math.random() * 100 });
      switch (k) {
        case 'fire': I(0.35); this.burst(x, y, 22, ['#fff36b', '#ffb02e', '#ff6a1f', '#d8341a', '#5a3a3a'], 55, 0.55, -30, 1); break;
        case 'water': I(0.45); for (let i = 0; i < 18; i++) this.part(x + (Math.random() - 0.5) * 6, y + 6, (Math.random() - 0.5) * 70, -30 - Math.random() * 50, 0.7, i % 3 ? '#3fa7ff' : '#bfe6ff', 1, 140); break;
        case 'grass': I(0.6); this.burst(x, y, 10, ['#5fd35a', '#2e9b3c', '#a6f08a'], 35, 0.6, 30, 1); break;
        case 'electric': I(0.28); this.flashUntil = t + 0.12; this.burst(x, y, 14, ['#fff8b0', '#ffe14d', '#ffffff'], 70, 0.3, 0, 1); break;
        case 'psychic': I(0.6); this.burst(x, y, 10, ['#f5a3ff', '#d45bff'], 25, 0.6, -10, 1); break;
        case 'fighting': I(0.4); this.shakeUntil = t + (ev.crit ? 0.35 : 0.22); for (let i = 0; i < 16; i++) this.part(x, y + 8, (Math.random() - 0.5) * 90, -Math.random() * 25, 0.5, ['#8a6a4a', '#6a5a4a', '#b0906a'][i % 3], i % 4 ? 1 : 2, 60); break;
        case 'dark': I(0.45); for (let i = 0; i < 12; i++) this.part(x + (Math.random() - 0.5) * 20, y + 6, (Math.random() - 0.5) * 8, -15 - Math.random() * 20, 0.8, i % 2 ? '#2b1240' : '#8a4dff', 1, 0); break;
        case 'metal': I(0.3); this.burst(x, y, 16, ['#ffffff', '#fff3b0', '#c8d0e0'], 85, 0.25, 0, 1); break;
        case 'dragon': I(0.4); this.shakeUntil = t + 0.15; this.burst(x, y, 24, ['#8a4dff', '#ff9a3c', '#ffd27a', '#5a2dbf'], 60, 0.55, 0, 1); break;
        case 'normal': I(0.35); this.burst(x, y, 10, ['#ffffff', '#e8e8e8'], 45, 0.4, 0, 1); break;
        case 'fairy': I(0.9); this.burst(x, y, 14, ['#ffffff', '#ffc2e8', '#ff8fd0'], 35, 0.6, -10, 1); break;
      }
    }
    update(dt) {
      for (const p of this.parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      this.parts = this.parts.filter(p => p.life > 0);
      if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
      for (const a of this.amb) { a.y -= a.v * dt; if (a.y < 56) { a.y = 280; a.x = Math.random() * W; } }
      // Status-Partikel und Spuren
      const t = this.sim.t;
      for (const f of this.sim.slots) {
        if (!f || !f.alive) continue;
        const c = this.center(f);
        if (f.st.burn && f.st.burn.until > t && Math.random() < dt * 8) this.part(c.x + (Math.random() - 0.5) * 20, c.y + 4, 0, -18, 0.5, Math.random() < 0.5 ? '#ff9a3c' : '#ffd04d', 1, 0);
        if (f.st.poison && f.st.poison.until > t && Math.random() < dt * 5) this.part(c.x + (Math.random() - 0.5) * 20, c.y + 6, 0, -10, 0.8, '#b45cff', 1, 0);
      }
      for (const f of this.fx) {
        if (t < f.t0 || t > f.t1) continue;
        const p = (t - f.t0) / (f.t1 - f.t0), x = f.ax + (f.bx - f.ax) * p, y = f.ay + (f.by - f.ay) * p;
        const r = Math.random();
        if (f.k === 'fire' && r < dt * 60) this.part(x, y - Math.sin(p * Math.PI) * 10, (Math.random() - 0.5) * 10, -8, 0.3, r < dt * 30 ? '#ff6a1f' : '#ffb02e', 1, 0);
        if (f.k === 'water' && r < dt * 30) this.part(x, y, 0, 0, 0.4, '#8fd3ff', 1, 60);
        if (f.k === 'dark' && r < dt * 40) this.part(x, y, (Math.random() - 0.5) * 6, -4, 0.35, '#3a1a5a', 2, 0);
        if (f.k === 'dragon' && r < dt * 90) this.part(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, 0, 0, 0.35, Math.random() < 0.5 ? '#8a4dff' : '#ff9a3c', 2, 0);
        if (f.k === 'fairy' && r < dt * 50) this.part(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8, 0, 6, 0.5, Math.random() < 0.5 ? '#ffffff' : '#ff8fd0', 1, 0);
      }
    }
    // ---- Zeichnen ----
    draw() {
      const ctx = this.ctx, t = this.sim.t;
      ctx.save(); ctx.setTransform(this.S, 0, 0, this.S, 0, 0); ctx.imageSmoothingEnabled = false;
      if (t < this.shakeUntil) ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 3));
      ctx.drawImage(this.bg, 0, 0);
      this.drawTorches(t); this.drawRunes(t);
      ctx.globalAlpha = 1;
      for (const a of this.amb) { if (Math.sin(t * 3 + a.ph) > -0.3) { ctx.fillStyle = a.c; ctx.fillRect(Math.round(a.x), Math.round(a.y), 1, 1); } }
      const fs = this.sim.slots.filter(Boolean).slice().sort((a, b) => a.y - b.y);
      for (const f of fs) this.drawFighter(f, t);
      for (const f of this.impacts) this.drawImpact(f, t);
      for (const f of this.fx) this.drawFx(f, t);
      for (const p of this.parts) { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
      for (const n of this.nums) { const p = (t - n.t0) / 0.9; text(ctx, n.s, n.x - textW(n.s) / 2, n.y - p * 12, n.c); }
      if (t < this.flashUntil) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#fffbe0'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    drawTorches(t) {
      const ctx = this.ctx;
      for (let i = 0; i < PILLARS.length; i++) {
        const x = PILLARS[i], fl = Math.sin(t * 9 + i * 2) * 0.5 + Math.sin(t * 23 + i) * 0.5;
        ctx.globalAlpha = 0.12 + 0.04 * fl; ctx.fillStyle = '#ff9a3c';
        ctx.beginPath(); ctx.arc(x, 36, 13 + fl * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        const cols = ['#d8341a', '#ff6a1f', '#ffb02e', '#fff36b'];
        for (let j = -3; j <= 2; j++) {
          const h = Math.max(1, Math.round(5 + Math.sin(t * 14 + j * 1.7 + i) * 2 - Math.abs(j + 0.5) * 1.3));
          for (let k = 0; k < h; k++) { ctx.fillStyle = cols[Math.min(3, Math.floor(k / h * 4 + (Math.abs(j + 0.5) < 1.5 ? 0.6 : 0)))]; ctx.fillRect(x + j, 40 - k, 1, 1); }
        }
        if (Math.random() < 0.15) { ctx.fillStyle = '#ffd04d'; ctx.fillRect(x + Math.round((Math.random() - 0.5) * 6), 32 - Math.round(Math.random() * 6), 1, 1); }
      }
    }
    drawRunes(t) {
      const ctx = this.ctx, keys = Object.keys(COL), ci = Math.floor(t / 2.5) % keys.length;
      const col = COL[keys[ci]], pulse = 0.35 + 0.25 * Math.sin(t * 2.2);
      ctx.globalAlpha = pulse; ctx.fillStyle = col;
      for (let a = 0; a < Math.PI * 2; a += 0.045) ctx.fillRect(Math.round(CX + 37 * Math.cos(a)), Math.round(CY + 27 * Math.sin(a)), 1, 1);
      ctx.globalAlpha = Math.min(1, pulse + 0.35);
      for (let i = 0; i < 8; i++) {
        const a = t * 0.25 + i * Math.PI / 4, rx = Math.round(CX + 30 * Math.cos(a)) - 1, ry = Math.round(CY + 21 * Math.sin(a)) - 1, g = RUNE[i];
        for (let p = 0; p < 9; p++) if (g[p] === '1') ctx.fillRect(rx + (p % 3), ry + ((p / 3) | 0), 1, 1);
      }
      ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 2.2); ctx.beginPath(); ctx.ellipse(CX, CY, 24, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    drawFighter(f, t) {
      // Kartenfenster 15 % größer (32×25), Bild in hoher Auflösung, Rest Pixelart
      const ctx = this.ctx, P = { x: Math.round(f.x), y: Math.round(f.y) }, FW = 32, FH = 25, IW = FW - 2, IH = FH - 2;
      let x = P.x - FW / 2, y = P.y - FH - 2;
      const ent = t - f.enterT; if (ent < 0.5) { const e = ent / 0.5; y -= Math.round((1 - e) * (1 - e) * 70); }
      if (f.alive) y += Math.round(Math.sin(t * 2.4 + f.slot) * 0.8);
      if (f.lungeT && t - f.lungeT < 0.18) { x += (f.lungeX || 0) * 2; y += (f.lungeY || 0) * 2; }
      else if (f.alive && f.moving) y -= Math.floor(t * 8 + f.slot) % 2; // Laufschritt
      if (f.hitT && t - f.hitT < 0.15 && f.alive) x += Math.round(Math.sin(t * 90) * 1.5);
      let ko = 0;
      if (!f.alive) { ko = Math.min(1, (t - f.koT) / 0.85); if (ko >= 1) return; y += Math.round(ko * 6); ctx.globalAlpha = 1 - ko; }
      ctx.fillStyle = '#0007'; ctx.fillRect(P.x - 13, P.y + 1, 26, 2); ctx.fillRect(P.x - 9, P.y + 3, 18, 1);
      ctx.fillStyle = f.alive ? COL[f.k] : '#666'; ctx.fillRect(x, y, FW, FH);
      ctx.fillStyle = '#000'; ctx.fillRect(x + 1, y + 1, IW, IH);
      const im = this.img(f);
      if (im.complete && im.naturalWidth) {
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        try { ctx.drawImage(im, im.naturalWidth * 0.09, im.naturalHeight * 0.11, im.naturalWidth * 0.82, im.naturalHeight * 0.38, x + 1, y + 1, IW, IH); } catch (e) { }
        ctx.imageSmoothingEnabled = false;
      } else { ctx.fillStyle = COL[f.k]; const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.5; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = ga; text(ctx, f.name.slice(0, 1), x + FW / 2 - 1, y + 10, '#fff'); }
      if (!f.alive) { ctx.fillStyle = '#5558'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.hitT && t - f.hitT < 0.08) { ctx.fillStyle = '#ffffffcc'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.slow > t) { ctx.fillStyle = '#3fa7ff44'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.shield > t && Math.floor(t * 6) % 2) { ctx.fillStyle = '#e6ecff'; ctx.fillRect(x - 2, y - 2, FW + 4, 1); ctx.fillRect(x - 2, y + FH + 1, FW + 4, 1); ctx.fillRect(x - 2, y - 2, 1, FH + 4); ctx.fillRect(x + FW + 1, y - 2, 1, FH + 4); }
      if (f.alive && f.st.para > t) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) ctx.fillRect(x + Math.floor(Math.random() * FW), y + Math.floor(Math.random() * FH), 1, 1); }
      if (f.alive && f.st.conf) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.fillRect(Math.round(x + FW / 2 + Math.cos(a) * 8), Math.round(y - 3 + Math.sin(a) * 2), 1, 1); } }
      const r = f.hp / f.maxHp;
      ctx.fillStyle = '#000'; ctx.fillRect(x, y + FH + 1, FW, 4);
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(x + 1, y + FH + 2, FW - 2, 2);
      ctx.fillStyle = r > 0.5 ? '#3ddc84' : r > 0.2 ? '#ffcc33' : '#ff4d4d'; ctx.fillRect(x + 1, y + FH + 2, Math.max(0, Math.round((FW - 2) * r)), 2);
      const lbl = (f.level > 1 ? 'LV' + f.level : '') + (f.owner ? (f.level > 1 ? ' ' : '') + f.owner.slice(0, 4) : '');
      if (lbl) text(ctx, lbl, x + FW / 2 - textW(lbl) / 2, y - 7, f.level > 1 ? '#ffe14d' : '#d0d0e0');
      for (let i = 0; i < (f.stars || 0); i++) {
        const sx = x + FW - 7 - i * 7, sy = y + FH - 7;
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 5; q++) if (STAR[rr][q] === '1') { ctx.fillStyle = '#3a2a00'; ctx.fillRect(sx + q + ox, sy + rr + oy, 1, 1); }
        for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 5; q++) if (STAR[rr][q] === '1') { ctx.fillStyle = rr < 2 && q === 2 ? '#fff3a8' : '#ffc928'; ctx.fillRect(sx + q, sy + rr, 1, 1); }
      }
      if (!f.alive) text(ctx, 'K.O.', x + FW / 2 - textW('K.O.') / 2, y + 10, '#ff4d4d');
      ctx.globalAlpha = 1;
    }
    drawFx(f, t) {
      if (t < f.t0 || t > f.t1) return;
      const ctx = this.ctx, p = (t - f.t0) / (f.t1 - f.t0);
      let x = f.ax + (f.bx - f.ax) * p, y = f.ay + (f.by - f.ay) * p;
      const R = (c, xx, yy, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(xx), Math.round(yy), w, h); };
      switch (f.k) {
        case 'fire': y -= Math.sin(p * Math.PI) * 10; R('#ff6a1f', x - 2, y - 1, 5, 3); R('#ff6a1f', x - 1, y - 2, 3, 5); R('#ffb02e', x - 1, y - 1, 3, 3); R('#fff36b', x, y, 1, 1); break;
        case 'water': y -= Math.sin(p * Math.PI) * 6; R('#1f6fd8', x - 2, y - 1, 4, 3); R('#1f6fd8', x - 1, y - 2, 2, 5); R('#3fa7ff', x - 1, y - 1, 2, 2); R('#ffffff', x - 1, y - 1); break;
        case 'grass':
          for (let i = 0; i < 6; i++) { const a = p * 14 + i * 1.05, rr = 6 * (1 - p) + 2; R(i % 2 ? '#5fd35a' : '#2e9b3c', x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7, 2, 1); R('#a6f08a', x + Math.cos(a) * rr + 1, y + Math.sin(a) * rr * 0.7 - 1); }
          break;
        case 'electric': R('#ffe14d', f.ax - 1, f.ay - 1, 3, 3); R('#ffffff', f.ax, f.ay); break;
        case 'psychic': { y -= Math.sin(p * Math.PI) * 4; const s = Math.sin(t * 30) > 0 ? 1 : 0; R('#d45bff', x - 2 - s, y - 2 - s, 5 + 2 * s, 5 + 2 * s); R('#f5a3ff', x - 1, y - 1, 3, 3); for (let i = 0; i < 2; i++) { const a = t * 18 + i * Math.PI; R('#ffffff', x + Math.cos(a) * 5, y + Math.sin(a) * 3); } break; }
        case 'fighting': { y -= Math.sin(p * Math.PI) * 24; const s = Math.floor(t * 20) % 2; R('#5a3a22', x - 2, y - 2, 5, 5); R('#8a5a34', x - 2 + s, y - 2, 4, 4); R('#b07a4a', x - 1 + s, y - 1); break; }
        case 'dark': R('#8a4dff', x - 3, y - 2, 6, 4); R('#8a4dff', x - 2, y - 3, 4, 6); R('#2b1240', x - 2, y - 2, 4, 4); R('#c9a8ff', x - 1, y - 1); break;
        case 'metal':
          for (let i = 0; i < 3; i++) { const q = p * 1.3 - i * 0.15; if (q < 0 || q > 1) continue; const xx = f.ax + (f.bx - f.ax) * q, yy = f.ay + (f.by - f.ay) * q + (i - 1) * 3, s = Math.floor(t * 24 + i) % 2;
            if (s) { R('#d8dde8', xx - 1, yy, 3, 1); R('#d8dde8', xx, yy - 1, 1, 3); } else { R('#d8dde8', xx - 1, yy - 1); R('#d8dde8', xx + 1, yy + 1); R('#d8dde8', xx + 1, yy - 1); R('#d8dde8', xx - 1, yy + 1); }
            R('#8c94a8', xx, yy); }
          break;
        case 'dragon': R('#5a2dbf', x - 3, y - 3, 7, 7); R('#ff9a3c', x - 2, y - 2, 5, 5); R('#ffd27a', x - 1, y - 1, 3, 3); break;
        case 'normal': { y -= Math.sin(p * Math.PI) * 5; const s = Math.floor(t * 16) % 2; if (s) { R('#ffffff', x - 2, y, 5, 1); R('#ffffff', x, y - 2, 1, 5); } else { for (const [a, b] of [[-2, -2], [-1, -1], [1, 1], [2, 2], [2, -2], [1, -1], [-1, 1], [-2, 2]]) R('#ffffff', x + a, y + b); } R('#fff8c0', x, y); break; }
        case 'fairy': for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) if (HEART[r][c] === '1') R(r === 0 && c === 1 ? '#ffffff' : '#ff6fc0', x - 2 + c, y - 2 + r); break;
      }
    }
    drawImpact(f, t) {
      const ctx = this.ctx, p = (t - f.t0) / f.dur; if (p < 0 || p > 1) return;
      const R = (c, xx, yy, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(xx), Math.round(yy), w, h); };
      const ring = (rx, ry, c, step = 0.12) => { for (let a = 0; a < Math.PI * 2; a += step) R(c, f.x + rx * Math.cos(a), f.y + ry * Math.sin(a)); };
      switch (f.k) {
        case 'fire': { const r = 2 + p * 10; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff36b'; ctx.beginPath(); ctx.arc(f.x, f.y, r * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; break; }
        case 'water': ring(2 + p * 16, 1 + p * 5, p < 0.6 ? '#bfe6ff' : '#3fa7ff', 0.1); ring(p * 9, p * 3, '#3fa7ff', 0.2); break;
        case 'grass':
          for (let i = -1; i <= 1; i++) { const gx = f.x + i * 7, base = f.y + 12, h = Math.min(1, p * 2.2) * (14 + i * i * -3); if (p > 0.8 && Math.floor(t * 20) % 2) continue;
            for (let k = 0; k < h; k++) { const wx = gx + Math.round(Math.sin(k * 0.6 + i) * 1.5); R(k % 4 === 2 ? '#5fd35a' : '#1f7a2e', wx, base - k); if (k % 4 === 2) R('#a6f08a', wx + (k % 8 === 2 ? 1 : -1), base - k); } }
          break;
        case 'electric': {
          if (Math.floor(t * 30) % 3 === 0 && p > 0.6) break;
          let px = f.x + Math.sin(f.seed + Math.floor(t * 20)) * 8, py = 0; ctx.fillStyle = '#ffe14d';
          const pts = [[px, py]]; while (py < f.y) { py = Math.min(f.y, py + 8 + Math.random() * 6); px = (py >= f.y ? f.x : px + (Math.random() - 0.5) * 12); pts.push([px, py]); }
          for (const [w, c] of [[3, '#ffe14d'], [1, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'square'; ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(Math.round(a) + 0.5, Math.round(b) + 0.5) : ctx.moveTo(Math.round(a) + 0.5, Math.round(b) + 0.5)); ctx.stroke(); }
          break; }
        case 'psychic': for (let i = 0; i < 3; i++) { const q = p * 1.4 - i * 0.2; if (q <= 0 || q > 1) continue; ring(q * 18, q * 12, i % 2 ? '#f5a3ff' : '#d45bff', 0.09); } break;
        case 'fighting': ring(p * 18, p * 5 + 1, '#b0906a', 0.08); if (p < 0.4) { R('#2a2018', f.x - 6, f.y + 12, 4, 1); R('#2a2018', f.x + 2, f.y + 13, 5, 1); R('#2a2018', f.x - 1, f.y + 14, 3, 1); } break;
        case 'dark':
          for (let i = 0; i < 3; i++) { const q = Math.min(1, p * 3 - i * 0.35); if (q <= 0) continue; const x0 = f.x - 8 + i * 6, y0 = f.y - 10;
            for (let k = 0; k < q * 16; k++) { R('#2b1240', x0 + k * 0.6 - 1, y0 + k, 3, 1); R('#c9a8ff', x0 + k * 0.6, y0 + k); } }
          break;
        case 'metal': if (p < 0.5) { R('#ffffff', f.x - 6, f.y, 13, 1); R('#ffffff', f.x, f.y - 6, 1, 13); } break;
        case 'dragon': ring(p * 16, p * 11, '#ff9a3c', 0.09); ring(p * 11, p * 8, '#8a4dff', 0.12); break;
        case 'normal': ring(p * 15, p * 10, p < 0.5 ? '#ffffff' : '#bbbbbb', 0.1); break;
        case 'fairy':
          for (let i = 0; i < 3; i++) { const hx = f.x - 8 + i * 8, hy = f.y - 4 - p * 16 - i * 2 + Math.sin(t * 6 + i) * 1.5; if (p > 0.85 && Math.floor(t * 20) % 2) continue;
            for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) if (HEART[r][c] === '1') R('#ff8fd0', hx + c - 2, hy + r); }
          break;
      }
    }
  }

  const api = { Sim, simulate, makeFighter, Arena, TYPE_KEY, COL, LEVEL_BONUS, STAR_BONUS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(typeof self !== 'undefined' ? self : this);
