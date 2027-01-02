// Event „Geheimbasis“ (Hoenn): eine Höhle, in die man bei jedem Besuch ein Möbelstück stellt. Jedes gibt dem ganzen Team einen kleinen Bonus, der in Hoenn bleibt. Mit der Weiterreise ist die Höhle samt Boni weg, das steht absichtlich nicht im Spiel (Jan, 02.01.2027).
// Oben die Regeln (ohne DOM, in Node testbar), dann die gemalte Höhle und die Möbel, unten die Szenen. Prüfen: node tools/basis-pruefen.js
// run.basis = [{ k: Möbel, p: Platz }] in der Reihenfolge der Besuche
// e = run.event: w = drei Möbel zur Wahl, m = gewähltes Möbel (sucht noch einen Platz), z = belegter Platz, der dafür getauscht würde (Rückfrage), da = aufgestellt
// Jan, 02.01.2027: Möbel dürfen mehrfach stehen und sich austauschen lassen. Ab dem ersten Besuch bis zum Ende von Hoenn liegen sie auch am Wegesrand (e.fund = 'weg') und auf dem Glücksautomaten (run.moebel wartet, dann e.fund = 'slot')
(function (root) {
  'use strict';
  const WAHL = 3;
  // wand: hängt an der Wand. mods: Werte wie in trainerMods (cardlocke.js) · xp, lauf, schiller: Faktoren für Erfahrung, Lauftempo und schillernde neue Pokémon
  const MOEBEL = {
    banner: { n: 'Kampfbanner', d: '+4 % Schaden', wand: true, mods: { dmgMul: 1.04 } },
    uhr: { n: 'Wanduhr', d: '−3 % Abklingzeit', wand: true, mods: { cdTrain: 0.97 } },
    schild: { n: 'Wandschild', d: '−4 % erlittener Schaden', wand: true, mods: { guard: 0.96 } },
    bett: { n: 'Kuschelbett', d: '+4 % max. KP', mods: { hpMul: 1.04 } },
    puppe: { n: 'Relaxo-Puppe', d: '+4 % max. KP', mods: { hpMul: 1.04 } },
    sack: { n: 'Sandsack', d: '+4 % Schaden', mods: { dmgMul: 1.04 } },
    pflanze: { n: 'Topfpflanze', d: '−3 % Abklingzeit', mods: { cdTrain: 0.97 } },
    regal: { n: 'Bücherregal', d: '+10 % Erfahrung', xp: 1.1 },
    teppich: { n: 'Pokéball-Teppich', d: '+5 % Lauftempo', lauf: 1.05 },
    kristall: { n: 'Glitzerkristall', d: 'Neue Pokémon schillern 50 % öfter', schiller: 1.5 }
  };
  const ALLE = Object.keys(MOEBEL);
  // Anteil an den Events (Jan, 02.01.2027): in Hoenn erst 30 %, nach jedem Erscheinen (run.basisN) halb so viel, auf zwei Kommastellen aufgerundet: 30, 15, 7,5, 3,75, 1,88, 0,94 … Die übrigen Events teilen sich den Rest
  const REGION = 3, ANTEIL = 30;
  const anteil = run => { if (!run || run.region !== REGION) return 0; let p = ANTEIL * 100; for (let i = run.basisN || 0; i > 0; i--) p = Math.ceil(p / 2); return p / 100; };
  // Plätze in der Höhle [x, y] auf 1000 × 900: drei an der Wand (Mitte), sieben am Boden (Unterkante)
  const PLATZ = [[268, 206], [500, 184], [732, 206], [232, 492], [500, 480], [768, 492], [166, 704], [384, 734], [616, 734], [834, 704]], WAND = 3;
  const habe = run => run && run.basis || [], an = (run, p) => habe(run).find(q => q.p === p), zufall = rnd => ALLE[Math.floor(rnd() * ALLE.length)];
  const offen = run => !!run && run.region === REGION && habe(run).length > 0; // ab dem ersten Besuch bis zum Ende von Hoenn
  const FUND = 0.15; // so viele Funde am Wegesrand (ohne Ei) sind dann ein Möbelstück, Wert von Claude
  const voll = run => habe(run).length >= PLATZ.length;
  const passt = (run, k) => MOEBEL[k] ? PLATZ.map((_, i) => i).filter(i => i < WAND === !!MOEBEL[k].wand) : []; // alle Plätze, an denen k stehen darf, auch belegte
  const frei = (run, k) => passt(run, k).filter(i => !an(run, i));
  const ev = run => run && run.event && run.event.type === 'basis' ? run.event : null;
  function start(run, rnd) { const e = ev(run); if (!e || e.w) return false; if (e.fund) { e.w = [e.m]; return true; } const L = ALLE.slice(); e.w = []; while (e.w.length < WAHL) e.w.push(L.splice(Math.floor(rnd() * L.length), 1)[0]); return true; }
  function waehl(run, k) { const e = ev(run); if (!e || e.da || !(e.w || []).includes(k)) return false; e.m = k; return true; }
  function zurueck(run) { const e = ev(run); if (!e || e.da || !e.m) return false; if (e.z != null) { delete e.z; return true; } if (e.fund) return false; delete e.m; return true; }
  function stell(run, p) { const e = ev(run); if (!e || !e.w || e.da || !e.m || !passt(run, e.m).includes(p)) return false; if (an(run, p)) { e.z = p; return true; } run.basis = [...habe(run), { k: e.m, p }]; delete e.z; e.p = p; e.da = true; return true; }
  function tausch(run) { const e = ev(run); if (!e || e.da || e.z == null) return false; run.basis = habe(run).filter(q => q.p !== e.z); return stell(run, e.z); } // das alte ist weg
  // Autoplay: bester Platz für k, erst ein freier, sonst der mit dem schwächsten Möbelstück. null = lohnt nicht
  const RANG = ['sack', 'banner', 'bett', 'puppe', 'schild', 'uhr', 'pflanze', 'regal', 'teppich', 'kristall'];
  function rat(run, k) { const F = frei(run, k); if (F.length) return F[0]; const r = p => RANG.indexOf(an(run, p).k), p = passt(run, k).sort((a, b) => r(b) - r(a))[0]; return r(p) > RANG.indexOf(k) ? p : null; }
  // Boni zu den Werten des Trainers dazurechnen (malgenommen)
  function mods(run, m) { const L = habe(run); if (!L.length) return m; const o = { ...m }; for (const q of L) { const M = (MOEBEL[q.k] || {}).mods; for (const k in M) o[k] = (o[k] || 1) * M[k]; } return o; }
  const wert = (run, f) => habe(run).reduce((a, q) => a * ((MOEBEL[q.k] || {})[f] || 1), 1);

  // ---------- Höhle ----------
  const W = 1000, H = 900, TAU = Math.PI * 2;
  const hz = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const korn = (x, y, s, q) => { const u = x / q, v = y / q, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return (hz(i, j, s) * (1 - f) + hz(i + 1, j, s) * f) * (1 - g) + (hz(i, j + 1, s) * (1 - f) + hz(i + 1, j + 1, s) * f) * g; };
  const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Felsbrocken: Abstand zur nächsten und zweitnächsten Mitte
  const brocken = (x, y, q, s) => { const u = x / q, v = y / q, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const X = i + m, Y = j + n, dx = X + 0.15 + hz(X, Y, s) * 0.7 - u, dy = Y + 0.15 + hz(X, Y, s + 1) * 0.7 - v, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; id = hz(X, Y, s + 2); } else if (d < b) b = d; } return [a, b - a, id]; };
  const fuss = x => 352 + 92 * Math.pow(Math.abs(x - 500) / 440, 2.6); // hier trifft die Wand auf den Boden
  let hoehleBild = null;
  function hoehle() {
    if (hoehleBild) return hoehleBild; const q = 0.72, w = Math.round(W * q), h = Math.round(H * q), z = new Float32Array(w * h), art = new Uint8Array(w * h), ab = new Float32Array(w * h), id = new Float32Array(w * h);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px, x = px / q, y = py / q, wob = (korn(x, y, 1, 90) - 0.5) * 34 + (korn(x, y, 2, 30) - 0.5) * 12, dx = Math.abs(x - 500) / 462, dy = (y - 455) / (y < 455 ? 395 : 372);
      let d = (1 - Math.pow(dx ** 3.2 + Math.abs(dy) ** 3.2, 1 / 3.2)) * 400 + wob; if (y > 700) d = Math.max(d, Math.min(96 - Math.abs(x - 500) + wob * 0.6, 60)); // innen > 0, unten der Eingang
      const f = fuss(x) + (korn(x, 7, 3, 46) - 0.5) * 16; ab[i] = d;
      if (d <= 0) { const [, k, n] = brocken(x + wob, y + wob, 118, 11), [, k2] = brocken(x, y, 44, 15); art[i] = 0; id[i] = n; z[i] = 60 + Math.min(1, k * 2.6) * 26 + Math.min(1, k2 * 2.5) * 6 + korn(x, y, 4, 9) * 3 - Math.exp(d / 9) * 16; }
      else if (y < f) { const [, k, n] = brocken(x + wob * 0.5, y * 1.75 + wob, 96, 21), [, k2] = brocken(x, y * 1.5, 34, 25); art[i] = 1; id[i] = n; z[i] = Math.min(1, k * 2.4) * 20 + Math.min(1, k2 * 2.2) * 5 + korn(x, y, 5, 8) * 2.4; ab[i] = Math.min(d, 999); }
      else { const [a, , n] = brocken(x, y * 1.5, 62, 31), st = n > 0.86 ? Math.max(0, 1 - a * (5 + n * 4)) : 0; art[i] = 2; id[i] = n; z[i] = korn(x, y * 1.4, 6, 40) * 5 + korn(x, y * 1.4, 7, 11) * 1.6 + korn(x, y, 8, 3) * 0.5 + Math.sqrt(st) * 9; }
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), B = g.createImageData(w, h), D = B.data, at = (x, y) => z[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = py * w + px, o = i * 4, x = px / q, y = py / q, a = art[i], s = a === 2 ? 0.34 : 0.3, nx = (at(px - 1, py) - at(px + 1, py)) * s, ny = (at(px, py - 1) - at(px, py + 1)) * s, l = Math.max(0, (nx * -0.5 + ny * -0.62 + 0.62) / Math.sqrt(nx * nx + ny * ny + 1)), d = ab[i], f = fuss(x), v0 = 0.9 + (korn(x, y, 9, 150) - 0.5) * 0.25;
      let r, G, b, v; const sonne = Math.exp(-((x - 500) ** 2 / 30000 + (y - 905) ** 2 / 26000)), lampe = Math.exp(-((x - 500) ** 2 / 150000 + (y - 420) ** 2 / 110000));
      if (a === 0) { v = (0.28 + l * 0.82) * v0 * (0.9 + id[i] * 0.2) * (0.62 + 0.38 * glatt(0, 90, -d)); r = 126; G = 98; b = 84; v += glatt(-16, -2, d) * 0.22; const g2 = korn(x, y, 41, 70); if (g2 > 0.6 && y < 420) { const m = glatt(0.6, 0.72, g2); r += (104 - r) * m; G += (138 - G) * m; b += (66 - b) * m; } }
      else if (a === 1) { v = (0.3 + l * 0.95) * v0 * (0.9 + id[i] * 0.2) * (0.55 + 0.45 * glatt(0, 70, d)) * (1 - 0.28 * glatt(f - 60, f, y)); r = 196; G = 158; b = 122; }
      else { v = (0.42 + l * 0.86) * v0 * (0.55 + 0.45 * glatt(0, 75, d)) * (1 - 0.34 * (1 - glatt(0, 42, y - f))); r = id[i] > 0.86 && at(px, py) > 9 ? 200 : 240; G = id[i] > 0.86 && at(px, py) > 9 ? 176 : 200; b = id[i] > 0.86 && at(px, py) > 9 ? 152 : 148; }
      v *= a ? 0.74 + lampe * 0.36 + sonne * 0.5 : 0.72 + sonne * 0.25; D[o] = r * v * (1 + lampe * 0.05); D[o + 1] = G * v; D[o + 2] = b * v * (1 - lampe * 0.06 * (a ? 1 : 0)); D[o + 3] = 255;
    }
    g.putImageData(B, 0, 0); g.scale(q, q);
    // Tageslicht, das durch den Eingang hereinfällt
    g.globalCompositeOperation = 'screen'; const L = g.createLinearGradient(0, 900, 0, 610); L.addColorStop(0, 'rgba(255,246,205,.75)'); L.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = L; g.filter = 'blur(12px)'; g.beginPath(); g.moveTo(420, 920); g.lineTo(580, 920); g.lineTo(665, 610); g.lineTo(335, 610); g.fill(); g.filter = 'none'; g.globalCompositeOperation = 'source-over';
    // Zwei Laternen an der Wand
    for (const X of [384, 616]) { const Y = 180, G2 = g.createRadialGradient(X, Y, 4, X, Y, 130); G2.addColorStop(0, 'rgba(255,214,120,.62)'); G2.addColorStop(1, 'rgba(255,190,90,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = G2; g.fillRect(X - 130, Y - 130, 260, 260); g.globalCompositeOperation = 'source-over'; laterne(g, X, Y); }
    return hoehleBild = c;
  }
  const pfad = d => new Path2D(d), verl = (g, a, b, c, d, ...F) => { const G = g.createLinearGradient(a, b, c, d); F.forEach((f, i) => G.addColorStop(i / (F.length - 1), f)); return G; }, rund = (g, x, y, r, ...F) => { const G = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r); F.forEach((f, i) => G.addColorStop(i / (F.length - 1), f)); return G; };
  const form = (g, p, f, s, b = 3) => { p = typeof p === 'string' ? pfad(p) : p; if (f) { g.fillStyle = f; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = b; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } return p; };
  const kasten = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }, oval = (x, y, a, b, w = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, w, 0, TAU); return p; };
  const schatten = (g, x, y, a, b, k = 0.5) => { g.save(); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(58,32,20,' + k + ')'; g.fill(oval(x, y, a, b)); g.restore(); };
  const innen = (g, p, f) => { g.save(); g.clip(typeof p === 'string' ? pfad(p) : p); f(); g.restore(); };
  function maserung(g, x, y, w, h, s, hoch) { g.save(); g.globalAlpha = 0.22; g.strokeStyle = '#5a2f14'; g.lineWidth = 1.3; for (let i = 0; i < (hoch ? w : h) / 7; i++) { const t = 3 + i * 7 + hz(i, s, 3) * 3; g.beginPath(); for (let k = 0; k <= 8; k++) { const u = k / 8 * (hoch ? h : w), v = t + (korn(u, i * 31, s, 26) - 0.5) * 5; hoch ? g.lineTo(x + v, y + u) : g.lineTo(x + u, y + v); } g.stroke(); } g.restore(); }
  function laterne(g, x, y) { g.save(); g.translate(x, y); form(g, 'M-14 -38Q0 -56 14 -38', null, '#4a3022', 5); form(g, kasten(-17, -32, 34, 50, 8), verl(g, -17, 0, 17, 0, '#fff3b8', '#ffd061', '#f09a2c'), '#5b3a24', 4); form(g, 'M0 -18C10 -4 9 8 0 11-9 8-10 -4 0 -18Z', '#fffbe4'); form(g, kasten(-21, -38, 42, 10, 4), '#8a5a35', '#4a3022', 3); form(g, kasten(-21, 14, 42, 9, 4), '#8a5a35', '#4a3022', 3); g.restore(); }
  function ball(g, x, y, r, k = 1) { g.save(); g.translate(x, y); g.scale(1, k); const p = oval(0, 0, r, r); g.fillStyle = rund(g, 0, 0, r, '#ffffff', '#f4efe6', '#c9bfb4'); g.fill(p); innen(g, p, () => { g.fillStyle = rund(g, 0, 0, r, '#ff8f78', '#e63d33', '#a91e22'); g.fillRect(-r, -r, 2 * r, r); g.fillStyle = '#3a2420'; g.fillRect(-r, -r * 0.1, 2 * r, r * 0.2); }); form(g, p, null, '#3a2420', r * 0.1); form(g, oval(0, 0, r * 0.3, r * 0.3), '#fff', '#3a2420', r * 0.12); g.restore(); }

  // ---------- Möbel ---------- je auf 240 × 240. Am Boden: Unterkante bei y = 214, an der Wand: Mitte bei 120, 120
  const MAL = {
    banner(g) {
      const p = pfad('M52 48H188V176L154 196 120 210 86 196 52 176Z'); g.save(); g.translate(7, 9); g.filter = 'blur(4px)'; g.fillStyle = 'rgba(50,26,16,.5)'; g.fill(p); g.restore();
      form(g, p, verl(g, 52, 0, 188, 0, '#c42b34', '#ef5a4c', '#cf3039', '#ee5548', '#a81f2c'), '#6b1420', 4);
      innen(g, p, () => { g.strokeStyle = '#ffd772'; g.lineWidth = 7; g.stroke(pfad('M62 48V171L90 186 120 198 150 186 178 171V48')); g.fillStyle = 'rgba(70,8,20,.22)'; g.fillRect(52, 48, 136, 13); });
      form(g, 'M78 196V216M92 201V221M106 207V225M134 207V225M148 201V221M162 196V216', null, '#f2bd4a', 5); ball(g, 120, 122, 36);
      form(g, kasten(36, 34, 168, 15, 7), verl(g, 0, 34, 0, 49, '#e2a765', '#a9683a', '#74401f'), '#4a2815', 3); for (const x of [36, 204]) form(g, oval(x, 41, 11, 11), rund(g, x, 41, 11, '#fff0b0', '#f0b43c', '#a86a18'), '#5a3510', 3);
    },
    uhr(g) {
      g.save(); g.translate(7, 9); g.filter = 'blur(4px)'; g.fillStyle = 'rgba(50,26,16,.5)'; g.fill(oval(120, 104, 72, 72)); g.restore();
      form(g, 'M120 170V206', null, '#b98132', 6); form(g, oval(120, 212, 15, 15), rund(g, 120, 212, 15, '#fff3b8', '#f0b43c', '#a86a18'), '#5a3510', 3);
      form(g, 'M62 62 84 36M178 62 156 36', null, '#6e3d1e', 13); form(g, oval(120, 104, 71, 71), rund(g, 120, 104, 74, '#e8b176', '#b5733f', '#70401f'), '#452412', 4); form(g, oval(120, 104, 54, 54), rund(g, 120, 104, 56, '#fffdf2', '#f8edd0', '#dcc698'), '#5a3018', 4);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 45 : 41; g.strokeStyle = i % 3 ? '#a08258' : '#5a3018'; g.lineWidth = i % 3 ? 3 : 6; g.beginPath(); g.moveTo(120 + Math.sin(a) * r, 104 - Math.cos(a) * r); g.lineTo(120 + Math.sin(a) * 48, 104 - Math.cos(a) * 48); g.stroke(); }
      form(g, 'M120 104 97 84', null, '#3a2420', 8); form(g, 'M120 104 146 76', null, '#3a2420', 5); ball(g, 120, 104, 10);
    },
    schild(g) {
      const p = pfad('M120 26C142 42 170 48 196 46 200 112 180 172 120 212 60 172 40 112 44 46 70 48 98 42 120 26Z'), q = pfad('M120 48C138 60 158 65 178 65 179 116 164 160 120 190 76 160 61 116 62 65 82 65 102 60 120 48Z');
      g.save(); g.translate(8, 10); g.filter = 'blur(4px)'; g.fillStyle = 'rgba(50,26,16,.5)'; g.fill(p); g.restore();
      form(g, p, verl(g, 44, 30, 196, 200, '#ffffff', '#c3cede', '#8191aa', '#55637e'), '#2e3850', 4); form(g, q, verl(g, 62, 50, 178, 190, '#6fb6ff', '#3a7ddd', '#234f9f'), '#2a3a66', 4);
      innen(g, q, () => { g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(pfad('M40 30H112L70 210H40Z')); }); ball(g, 120, 112, 34);
      for (const [x, y] of [[56, 60], [184, 60], [58, 112], [182, 112], [84, 168], [156, 168]]) form(g, oval(x, y, 5, 5), rund(g, x, y, 5, '#fff', '#dfe6f0', '#8593ab'), '#3b4660', 1.5);
    },
    bett(g) {
      schatten(g, 128, 208, 100, 16); const holz = (x, y, w, h, r) => { const p = kasten(x, y, w, h, r); form(g, p, verl(g, 0, y, 0, y + h, '#e5ab6c', '#bd7a43', '#8a5029'), '#4e2a15', 3.5); innen(g, p, () => maserung(g, x, y, w, h, 5)); };
      holz(30, 30, 180, 62, 20); form(g, kasten(36, 66, 168, 136, 14), verl(g, 36, 0, 204, 0, '#fffdf6', '#efe4d2', '#cdbba4'), '#6b4a34', 3);
      for (const x of [50, 124]) form(g, kasten(x, 62, 66, 38, 15), rund(g, x + 33, 80, 40, '#ffffff', '#fbf4e8', '#d8c8b2'), '#8d7560', 2.5);
      const d = pfad('M34 114Q120 102 206 114L208 196Q120 208 32 196Z'); form(g, d, verl(g, 32, 0, 208, 0, '#4fb7a4', '#74d8c0', '#43a895', '#2b8273'), '#175248', 3.5);
      innen(g, d, () => { g.fillStyle = '#fff6dc'; g.fill(pfad('M30 112Q120 100 210 112V130Q120 118 30 130Z')); g.globalAlpha = 0.9; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) ball(g, 42 + x * 33 + y % 2 * 16, 148 + y * 21, 6.5); g.globalAlpha = 1; g.fillStyle = 'rgba(10,50,45,.25)'; g.fill(pfad('M30 184Q120 196 210 184V210H30Z')); });
      holz(28, 180, 184, 32, 12);
    },
    puppe(g) {
      schatten(g, 126, 206, 92, 17); const f = (x, y, r) => rund(g, x, y, r, '#4d8d94', '#2f6a74', '#173e48'), k = '#0f2c35';
      for (const s of [-1, 1]) { form(g, s < 0 ? 'M72 62 58 18 104 44Z' : 'M168 62 182 18 136 44Z', f(120, 46, 60), k, 4); form(g, oval(120 + s * 78, 132, 22, 34, s * -0.5), f(120 + s * 78, 132, 34), k, 4); }
      form(g, oval(120, 142, 86, 68), f(120, 142, 88), k, 4); form(g, oval(120, 152, 64, 53), rund(g, 120, 150, 66, '#fff7e0', '#f6e3bd', '#d5b787'), '#a98c62', 2.5);
      form(g, oval(120, 74, 62, 46), f(120, 74, 62), k, 4); form(g, 'M120 54C140 36 176 50 174 80 170 108 146 114 120 114 94 114 70 108 66 80 64 50 100 36 120 54Z', rund(g, 120, 78, 56, '#fff7e0', '#f8e6c2', '#dabd8f'), '#a98c62', 2.5);
      form(g, 'M84 78Q94 85 105 79M135 79Q146 85 156 78', null, k, 5); form(g, 'M104 97Q120 104 136 97', null, k, 4.5); form(g, 'M106 97 109 89 113 99ZM134 97 131 89 127 99Z', '#fff', '#8b7a60', 1.5); g.fillStyle = 'rgba(240,120,110,.35)'; g.fill(oval(84, 92, 9, 6)); g.fill(oval(156, 92, 9, 6));
      for (const s of [-1, 1]) { const x = 120 + s * 52; form(g, oval(x, 188, 32, 27, s * 0.2), rund(g, x, 188, 32, '#fff3d6', '#eed9b0', '#c6a674'), '#7c6444', 3.5); form(g, oval(x, 194, 13, 11), '#b98660'); for (const t of [-17, 0, 17]) form(g, 'M' + (x + t - 6) + ' 168 ' + (x + t) + ' 155 ' + (x + t + 6) + ' 168Z', '#fffdf4', '#7c6444', 2.5); }
     
    },
    sack(g) {
      schatten(g, 118, 208, 86, 15); const holz = (d, b) => { form(g, d, null, '#4e2a15', b + 6); form(g, d, null, '#a9683a', b); g.save(); g.translate(-b * 0.2, -b * 0.15); form(g, d, null, '#dfa265', b * 0.3); g.restore(); };
      holz('M46 206H196', 15); holz('M62 204V34', 15); holz('M62 76 102 36', 9); holz('M54 32H166', 15); form(g, 'M62 52H62M62 190H62', null, '#f0c060', 7);
      form(g, 'M148 40V60M134 74 148 58 162 74', null, '#4f3a30', 8); form(g, 'M148 40V60M134 74 148 58 162 74', null, '#c8b79c', 4);
      const p = kasten(114, 70, 68, 122, 24); form(g, p, verl(g, 114, 0, 182, 0, '#f2785a', '#e2463e', '#b82832', '#7e1826'), '#4d0e18', 4);
      innen(g, p, () => { g.fillStyle = verl(g, 114, 0, 182, 0, '#fffdf4', '#f0e4d0', '#bda992'); g.fillRect(114, 112, 68, 34); g.fillStyle = 'rgba(70,8,20,.35)'; g.fillRect(114, 108, 68, 4); g.fillRect(114, 146, 68, 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(kasten(123, 80, 9, 98, 5)); }); ball(g, 150, 129, 13);
      form(g, 'M158 164 172 160M157 172 171 170M164 157 167 177', null, '#ffd9b0', 2.5);
    },
    pflanze(g) {
      schatten(g, 128, 208, 62, 14); const B = [[-64, -66, 0.9], [64, -62, 0.95], [-84, -18, 0.8], [84, -14, 0.8], [-34, -104, 1], [38, -102, 1], [0, -122, 1.1], [-48, -34, 0.8], [50, -32, 0.8], [0, -66, 0.95]];
      B.forEach(([x, y, s], i) => { const X = 120 + x * 0.25, Y = 146, a = Math.atan2(y, x), l = Math.hypot(x, y) + 14; g.save(); g.translate(X, Y); g.rotate(a); const w = 23 * s, p = pfad('M0 0C' + l * 0.25 + ' ' + -w + ' ' + l * 0.7 + ' ' + -w * 1.15 + ' ' + l + ' 0 ' + l * 0.7 + ' ' + w * 1.15 + ' ' + l * 0.25 + ' ' + w + ' 0 0Z'), hell = y < -60 || x < 0; form(g, p, verl(g, 0, -w, 0, w, ...(x < 0 ? ['#2f8a3c', '#58b94a', '#a5e364'] : ['#a5e364', '#4fb046', '#256f36'])), '#17502a', 3); form(g, 'M6 0H' + l * 0.9 + [0.3, 0.5, 0.7].map(k => 'M' + l * k + ' 0L' + l * (k + 0.13) + ' ' + -w * 0.55 + 'M' + l * k + ' 0L' + l * (k + 0.13) + ' ' + w * 0.55).join(''), null, hell ? '#d6f59a' : '#a9dc76', 1.8); g.restore(); });
      for (const [x, y] of [[92, 62], [156, 82], [72, 104]]) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - 0.3; form(g, oval(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6.5, 5, a), '#ff9fc0', '#b8446e', 1.5); } form(g, oval(x, y, 4.5, 4.5), '#ffe27a', '#b07a1c', 1.2); }
      const p = pfad('M82 152H158L148 204Q120 214 92 204Z'); form(g, p, verl(g, 82, 0, 158, 0, '#f0a06a', '#d97444', '#a84c28', '#7c3319'), '#4f1f0e', 3.5); form(g, kasten(74, 142, 92, 20, 8), verl(g, 74, 0, 166, 0, '#ffb884', '#e5844f', '#a84c28'), '#4f1f0e', 3.5); innen(g, p, () => form(g, 'M84 180Q120 192 156 180', null, '#ffe0b8', 5));
    },
    regal(g) {
      schatten(g, 130, 209, 96, 13); const p = kasten(34, 32, 172, 180, 8); form(g, p, verl(g, 34, 0, 206, 0, '#d0935a', '#b5733f', '#8a5029'), '#4e2a15', 4); innen(g, p, () => maserung(g, 34, 32, 172, 180, 9, true));
      const F = ['#d9473f', '#3f7fd0', '#f0b43c', '#4caf6a', '#8a5fc8', '#e88a4a', '#4bb5b0', '#e9dcc0'];
      [48, 104, 158].forEach((y, r) => { const h = r === 2 ? 44 : 46; form(g, kasten(46, y, 148, h, 3), verl(g, 0, y, 0, y + h, '#3a1d10', '#6a3c20')); let x = 50, i = 0;
        while (x < 180) { const w = 10 + Math.floor(hz(i, r, 51) * 8), t = 30 + Math.floor(hz(i, r, 52) * 12); if (r === 1 && x > 112 && x < 156) { x = 158; i++; continue; } if (x + w > 192) break; const c = F[Math.floor(hz(i, r, 53) * F.length)]; form(g, kasten(x, y + h - t, w, t, 2), c, '#2c150c', 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2.5, y + h - t + 2, 2.5, t - 4); g.fillStyle = 'rgba(255,236,180,.85)'; g.fillRect(x + 2, y + h - t + 7, w - 4, 3); x += w + 1; i++; }
        g.fillStyle = verl(g, 0, y + h, 0, y + h + 9, '#f0bd80', '#a9683a'); g.fillRect(40, y + h, 160, 8); }); ball(g, 135, 135, 15);
      form(g, kasten(26, 22, 188, 17, 6), verl(g, 0, 22, 0, 39, '#f2c088', '#b5733f'), '#4e2a15', 3.5);
    },
    teppich(g) {
      const k = 0.5, y = 150; schatten(g, 122, y + 7, 112, 56, 0.4); g.save(); g.translate(120, y); g.scale(1, k); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; g.strokeStyle = '#f4e4c0'; g.lineWidth = 5; g.beginPath(); g.moveTo(Math.cos(a) * 104, Math.sin(a) * 104); g.lineTo(Math.cos(a) * 115, Math.sin(a) * 115); g.stroke(); }
      const p = oval(0, 0, 106, 106); g.fillStyle = '#f6ecd8'; g.fill(p); innen(g, p, () => { g.fillStyle = verl(g, 0, -106, 0, 0, '#c8323a', '#e9564a'); g.fillRect(-106, -106, 212, 106); g.fillStyle = '#46302c'; g.fillRect(-106, -11, 212, 22); g.strokeStyle = 'rgba(80,30,20,.13)'; g.lineWidth = 3; for (let r = 12; r < 106; r += 9) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } });
      form(g, p, null, '#7a2a2c', 6); form(g, oval(0, 0, 90, 90), null, 'rgba(255,215,120,.8)', 5); form(g, oval(0, 0, 32, 32), '#fffaf0', '#46302c', 11); form(g, oval(0, 0, 14, 14), '#f0e2c8', '#b49a7c', 4); g.restore();
    },
    kristall(g) {
      const G = g.createRadialGradient(120, 120, 10, 120, 120, 118); G.addColorStop(0, 'rgba(150,230,255,.6)'); G.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 240, 240); schatten(g, 126, 207, 76, 14);
      const K = (x, w, o, s, F) => { g.save(); g.translate(x, 190); g.rotate(s); form(g, 'M' + -w + ' 0V' + -(o - w * 1.3) + 'L0 ' + -o + ' ' + w + ' ' + -(o - w * 1.3) + 'V0Z', F[1], '#2b3f86', 3.5); g.fillStyle = F[0]; g.fill(pfad('M' + -w + ' 0V' + -(o - w * 1.3) + 'L0 ' + -o + ' ' + -w * 0.25 + ' ' + -(o - w * 1.7) + 'V0Z')); g.fillStyle = F[2]; g.fill(pfad('M' + w + ' 0V' + -(o - w * 1.3) + 'L0 ' + -o + ' ' + w * 0.45 + ' ' + -(o - w * 1.6) + 'V0Z')); form(g, 'M' + -w * 0.62 + ' -14V' + -(o - w * 1.9), null, 'rgba(255,255,255,.85)', 3); g.restore(); };
      const a = ['#d8f6ff', '#7fd0f8', '#4c86dc'], b = ['#f2dcff', '#c39af2', '#7f58c8']; K(82, 17, 96, -0.42, b); K(160, 18, 104, 0.4, b); K(98, 20, 138, -0.14, a); K(142, 17, 120, 0.15, a); K(120, 24, 168, 0.02, a); K(66, 11, 52, -0.6, a); K(178, 11, 56, 0.62, a);
      form(g, 'M44 202Q48 180 74 178 92 168 116 178 140 166 164 178 192 178 198 202 160 216 120 215 78 215 44 202Z', verl(g, 0, 170, 0, 214, '#c4a184', '#8d6a52', '#5c4133'), '#3c281e', 3.5); form(g, 'M80 186 92 200M128 182 122 196M168 186 160 200', null, '#5c4133', 3);
      for (const [x, y, r] of [[60, 74, 12], [186, 62, 15], [152, 26, 9]]) form(g, 'M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' ' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' ' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' ' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z', '#fff');
    }
  };
  // Der Eingang: eine überwucherte Felswand mit dunklem Loch, aus dem warmes Licht fällt
  let eingangBild = null;
  function eingang() {
    if (eingangBild) return eingangBild; const S = 640, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), z = new Float32Array(S * S), id = new Float32Array(S * S), loch = new Float32Array(S * S), B = g.createImageData(S, S), D = B.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, wob = (korn(x, y, 61, 60) - 0.5) * 30, [, k, n] = brocken(x + wob, y * 1.15 + wob, 104, 62), [, k2] = brocken(x, y, 38, 65), dx = (x - 320) / 118, dy = y < 400 ? (y - 400) / 168 : 0; loch[i] = (1 - Math.hypot(dx, dy)) * 118 + wob * 0.5; id[i] = n; z[i] = Math.min(1, k * 2.4) * 24 + Math.min(1, k2 * 2.4) * 6 + korn(x, y, 66, 8) * 3; }
    const at = (x, y) => z[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, o = i * 4, nx = (at(x - 1, y) - at(x + 1, y)) * 0.34, ny = (at(x, y - 1) - at(x, y + 1)) * 0.34, l = Math.max(0, (nx * -0.5 + ny * -0.62 + 0.62) / Math.sqrt(nx * nx + ny * ny + 1)); let R = 190, G = 152, b = 120, v = (0.34 + l * 0.95) * (0.88 + id[i] * 0.22) * (1.06 - y / S * 0.25); const d = loch[i];
      if (y > 540 + (korn(x, 3, 67, 60) - 0.5) * 26) { const t = korn(x, y * 2, 68, 12); R = 120; G = 170; b = 78; v = 0.7 + t * 0.4; if (Math.abs(x - 320) < 92 + (y - 540) * 0.8 + (korn(x, y, 69, 30) - 0.5) * 40) { R = 214; G = 178; b = 124; } }
      else if (d > 0) { const t = glatt(0, 46, d), w = Math.exp(-((x - 320) ** 2 / 9000 + (y - 520) ** 2 / 16000)); R = 60 + 180 * w; G = 34 + 116 * w; b = 26 + 40 * w; v = (0.5 + w * 0.7) * (1 - t * 0.35); } else v *= 0.55 + 0.45 * glatt(0, 26, -d);
      D[o] = R * v; D[o + 1] = G * v; D[o + 2] = b * v; D[o + 3] = 255; }
    g.putImageData(B, 0, 0);
    const blatt = (x, y, s, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); form(g, 'M0 0C5 -9 17 -10 24 0 17 10 5 9 0 0Z', f, '#1f5a2c', 1.6); g.restore(); };
    const F = ['#4fae46', '#7fd052', '#378a3e', '#a4e062']; for (let r = 0; r < 15; r++) { const X = 168 + r * 22 + hz(r, 1, 71) * 12, lang = (70 + hz(r, 2, 71) * 110) * (1 - 0.35 * Math.cos((r - 7) / 7 * 1.5)), oben = 176 + Math.abs(r - 7) * 6; g.strokeStyle = '#2c6a30'; g.lineWidth = 3; g.beginPath(); for (let t = 0; t <= lang; t += 8) g.lineTo(X + Math.sin(t * 0.045 + r) * 6, oben + t); g.stroke(); for (let t = 0; t <= lang; t += 11) for (const s of [-1, 1]) blatt(X + Math.sin(t * 0.045 + r) * 6, oben + t, 0.85 + hz(r, t, 72) * 0.5, (s < 0 ? Math.PI - 0.6 : 0.6) + (hz(r, t, 73) - 0.5), F[Math.floor(hz(r, t, s + 75) * 4)]); }
    for (let i = 0; i < 420; i++) { const x = hz(i, 1, 81) * S, y = 30 + hz(i, 2, 81) * 150 + Math.abs(x - 320) * 0.06; blatt(x, y, 1.1 + hz(i, 3, 81) * 0.8, hz(i, 4, 81) * TAU, F[Math.floor(hz(i, 5, 81) * 4)]); }
    for (let i = 0; i < 150; i++) { const x = hz(i, 1, 91) * S, y = 548 + hz(i, 2, 91) * 84; if (Math.abs(x - 320) < 108 + (y - 540) * 0.9) continue; for (const a of [-2, -1.57, -1.1]) blatt(x, y, 0.9, a, F[i % 4]); }
    const r = g.createRadialGradient(320, 300, 190, 320, 320, 440); r.addColorStop(0, 'rgba(10,16,14,0)'); r.addColorStop(1, 'rgba(10,16,14,.55)'); g.fillStyle = r; g.fillRect(0, 0, S, S); return eingangBild = c;
  }
  const bilder = {};
  function moebel(k) { if (bilder[k]) return bilder[k]; const c = document.createElement('canvas'); c.width = c.height = 480; const g = c.getContext('2d'); g.scale(2, 2); MAL[k](g); return bilder[k] = c; }
  // Alle noch leeren Bilder unter el malen: data-ba = 'hoehle' | 'eingang' | Möbel
  function mal(el) { if (el) for (const c of el.querySelectorAll('canvas[data-ba]')) { if (c.dataset.da) continue; c.dataset.da = 1; const b = c.dataset.ba === 'hoehle' ? hoehle() : c.dataset.ba === 'eingang' ? eingang() : moebel(c.dataset.ba); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); } }

  // ---------- Szenen ----------
  const bild = k => '<canvas data-ba="' + k + '" aria-hidden="true"></canvas>', GR = 214; // Breite eines Möbelstücks in der Höhle (von 1000)
  const lage = (p, w) => { const [x, y] = PLATZ[p], o = p < WAND ? y - w / 2 : y - w * 214 / 240; return 'left:' + (x - w / 2) / W * 100 + '%;top:' + o / H * 100 + '%;width:' + w / W * 100 + '%;z-index:' + (p < WAND ? 1 : Math.round(y)); };
  // Die eingerichtete Höhle. neu: dieses Möbelstück fällt gerade an seinen Platz, platz: für dieses leuchten die freien Plätze
  function raum(run, { neu, platz, z } = {}) {
    const L = habe(run), da = L.map(q => MOEBEL[q.k].n).join(', ');
    return '<div class="baW"' + (platz ? '' : ' role="img" aria-label="Deine Geheimbasis' + (da ? ' mit ' + da : ', noch leer') + '"') + '>' + bild('hoehle') + L.map(q => '<i class="baM' + (q.p === neu ? ' neu' : '') + (q.p === z ? ' alt' : '') + '" style="' + lage(q.p, GR) + '">' + bild(q.k) + '</i>').join('') +
      (platz ? passt(run, platz).map((p, i) => '<button class="baP' + (an(run, p) ? ' voll' : '') + '" data-baplatz="' + p + '" aria-label="' + (p < WAND ? 'Wand, Platz ' + (p + 1) : 'Boden, Platz ' + (p - WAND + 1)) + (an(run, p) ? ', tauschen gegen ' + MOEBEL[an(run, p).k].n : '') + '" style="' + lage(p, GR) + ';--i:' + i + '">' + (an(run, p) ? TAUSCH : bild(platz)) + '</button>').join('') : '') + '</div>';
  }
  const TAUSCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9a7.500 7.500 0 0 1 13-2M19 15a7.500 7.500 0 0 1-13 2M18.500 2.500V7H14M5.500 21.500V17H10" fill="none" stroke="#3a1d10" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const COL = '#e8b46a';
  function szene(run, e, S, next, no) { // S = clEvScene aus app.js
    const B = (...a) => S('basis', COL, ...a).replace('class="evx"', 'class="evx bax"'), L = habe(run), alle = voll(run);
    if (e.fund === 'weg' && !e.w) return S('basis', COL, '<figure class="evFig evItemFig baF">' + bild(e.m) + '</figure>', MOEBEL[e.m].n + '!', '<b>' + MOEBEL[e.m].d + '</b>', 'Ein Möbelstück für deine Geheimbasis.', '<button class="pri" id="clBaGo">In die Geheimbasis</button>' + no('Liegen lassen'));
    if (!e.w) return S('basis', COL, '<div class="baE">' + bild('eingang') + '</div>', L.length ? 'Deine Geheimbasis' : 'Ein versteckter Eingang', alle ? 'Alles ist voll, aber du kannst <b>ein Möbelstück austauschen</b>.' : L.length ? 'Hier ist noch <b>Platz für ein Möbelstück</b>.' : 'Dahinter liegt <b>eine leere Höhle</b>, nur für dich.', L.length ? L.length + ' von ' + PLATZ.length + ' Plätzen sind belegt.' : 'Jedes Möbelstück hilft deinem Team.', '<button class="pri" id="clBaGo">Eintreten</button>');
    if (e.da) { const M = MOEBEL[e.m]; return B(raum(run, { neu: e.p }), M.n, '<b>' + M.d + '</b>', 'Hilft deinem ganzen Team. Deine Basis findest du im Beutel.', next); }
    if (e.m && e.z != null) { const a = MOEBEL[an(run, e.z).k], n = MOEBEL[e.m]; return B(raum(run, { z: e.z }), 'Austauschen?', '<b>' + n.n + '</b> (' + n.d + ') statt <b>' + a.n + '</b> (' + a.d + ')', 'Das alte Möbelstück ist dann weg.', '<div class="evBtns"><button class="pri" id="clBaJa">Austauschen</button>' + no('Anderer Platz', 'clBaZu') + '</div>'); }
    if (e.m) return B(raum(run, { platz: e.m }), 'Wohin damit?', '<b>' + MOEBEL[e.m].n + '</b>: ' + MOEBEL[e.m].d, MOEBEL[e.m].wand ? 'Tipp auf einen Platz an der Wand.' : 'Tipp auf einen Platz am Boden.', e.fund ? no(e.fund === 'weg' ? 'Liegen lassen' : 'Nicht aufstellen') : no('Anderes Möbelstück', 'clBaZu'));
    return B(raum(run), 'Such dir ein Möbelstück aus', '', '', '<div class="baL">' + e.w.map(k => '<button data-bamoebel="' + k + '">' + bild(k) + '<b>' + MOEBEL[k].n.replace(/^(Kampf|Topf|Bücher|Glitzer|Kuschel|Wand|Sand)(?=[a-z])/, '$1\u00ad') + '</b><span>' + MOEBEL[k].d + '</span></button>').join('') + '</div>' + (e.w.every(k => !frei(run, k).length) ? no('Alles so lassen') : ''));
  }
  // Ansicht im Beutel
  const beutel = run => { const L = habe(run), K = ALLE.filter(k => L.some(q => q.k === k)); return !L.length ? '' : '<h4>Geheimbasis</h4><div class="baS">' + raum(run) + '</div><div class="baT">' + K.map(k => { const n = L.filter(q => q.k === k).length; return '<div>' + bild(k) + '<span><b>' + MOEBEL[k].n + (n > 1 ? ' ×' + n : '') + '</b><small>' + (n > 1 ? 'je ' : '') + MOEBEL[k].d.replace(/(\d) %/g, '$1\u00a0%') + '</small></span></div>'; }).join('') + '</div>'; };
  const vorschau = () => '<span class="baV">' + bild('eingang') + '</span>'; // Auswahl der Urlauberin
  // Tippen: true = etwas hat sich geändert
  function klick(run, id, d, rnd) { return id === 'clBaGo' ? start(run, rnd) : id === 'clBaZu' ? zurueck(run) : id === 'clBaJa' ? tausch(run) : d.bamoebel ? waehl(run, d.bamoebel) : d.baplatz != null ? stell(run, +d.baplatz) : false; }

  const CSS = '#clx .evx.bax{grid-template-rows:minmax(0,1fr) auto}.baW{position:relative;aspect-ratio:10/9;overflow:hidden;border-radius:10px;box-shadow:0 0 0 2px #1a100a,0 0 0 4px #8a6238,0 14px 30px #000b;isolation:isolate}.baW canvas{display:block;width:100%;height:auto}.baW>canvas{position:absolute;inset:0;height:100%}#clx .baW{width:min(100cqw - 8px,(100cqh - 8px)*10/9,720px);flex:none}' +
    '.baM{position:absolute;display:block}.baM.neu{animation:baFall .75s .25s cubic-bezier(.3,0,.5,1) backwards;transform-origin:50% 89%}.baM.neu::after{content:"";position:absolute;inset:-22%;border-radius:50%;background:radial-gradient(circle,#fff6c8cc,#ffd76a66 38%,transparent 68%);opacity:0;animation:baGlanz .9s .68s ease-out}@keyframes baFall{0%{opacity:0;transform:translateY(-120%)}55%{opacity:1;transform:none}68%{transform:scale(1.13,.84)}84%{transform:scale(.95,1.06)}to{transform:none}}@keyframes baGlanz{0%{opacity:0;transform:scale(.4)}35%{opacity:1}to{opacity:0;transform:scale(1.35)}}' +
    '#clx #clPop button.baP{position:absolute;height:auto;aspect-ratio:1;min-width:0;min-height:0;margin:0;padding:0;border:0;border-image:none;border-radius:16px;clip-path:none;background:radial-gradient(circle,#fff3b866,#ffd76a2b 62%,transparent 72%);box-shadow:none;outline:3px dashed #fff0b0;outline-offset:-5px;animation:baPuls 1.5s calc(var(--i)*-.18s) ease-in-out infinite alternate}#clx .baP canvas{opacity:.42}#clx #clPop .baP:hover canvas,#clx #clPop .baP:focus-visible canvas,#clx #clPop .baP:active canvas{opacity:.95}#clx #clPop button.baP.voll{background:none}#clx .baP.voll svg{position:absolute;right:4%;bottom:8%;width:38%;padding:5%;border-radius:50%;background:#ffe08a;box-shadow:0 2px 6px #0009}.baM.alt{filter:drop-shadow(0 0 7px #ffd76a) drop-shadow(0 0 3px #fff0b0)}#clx .baF canvas{display:block;width:min(100cqh - 24px,54cqw,230px);height:auto;filter:drop-shadow(0 6px 8px #0007)}@keyframes baPuls{from{filter:brightness(.9)}to{filter:brightness(1.25)}}' +
    '#clx .baE{width:min(100cqw - 20px,100cqh - 10px,400px);aspect-ratio:1;flex:none;overflow:hidden;border-radius:12px;box-shadow:0 0 0 2px #1a100a,0 0 0 4px #8a6238,0 14px 30px #000b}.baE canvas{display:block;width:100%;height:100%}' +
    '#clx .baL{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));justify-content:center;gap:8px}#clx #clPop .baL button{display:flex;flex-direction:column;align-items:center;gap:3px;height:auto;min-width:0;padding:8px 5px 10px;text-align:center;font-size:13px;line-height:1.25}#clx .baL canvas{width:min(100%,104px);height:auto}#clx .baL b{font-size:14px;line-height:1.15;color:#fff3cf;hyphens:manual}#clx .baL span{font-weight:500;color:#f0e0bd}' +
    '#clx .baS{container-type:inline-size;margin:6px 0 10px}#clx .baS .baW{width:calc(100cqw - 8px);margin:4px auto}.baT{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}.baT>div{display:flex;align-items:center;gap:7px;min-width:0}.baT canvas{flex:none;width:42px;height:42px}.baT b,.baT small{display:block;line-height:1.25}.baT b{font-size:13px}.baT small{font-size:12px;opacity:.85}.baV,.baV canvas{display:block;width:100%;height:100%;object-fit:cover}' +
    '#clx.wide .evx.bax.bax{grid-template-columns:minmax(0,1fr) minmax(0,.95fr)}@media (max-height:480px){#clx .baL canvas{width:58px}}@media (max-height:620px) and (orientation:portrait){#clx .baL canvas{width:50px}#clx .bax h3{font-size:22px}}@media (prefers-reduced-motion:reduce){.baM.neu,.baM.neu::after,#clx #clPop button.baP{animation:none}}';
  if (typeof document !== 'undefined') { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const api = { REGION, ANTEIL, FUND, anteil, offen, zufall, passt, tausch, rat, RANG, WAHL, MOEBEL, ALLE, PLATZ, WAND, habe, voll, frei, start, waehl, zurueck, stell, mods, wert, mal, raum, szene, beutel, vorschau, klick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Basis = api;
})(typeof self !== 'undefined' ? self : this);
