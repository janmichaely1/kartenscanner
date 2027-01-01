/* Die falsche Karte (Event für Einall, Jan, 01.01.2027): Ein Zorua hat sich als eins deiner Pokémon verkleidet, die Karte liegt doppelt da.
   Zorua.spiel(el, o) = Suchspiel über den ganzen Bildschirm: 20 s lang drei Fehler antippen (egal auf welcher Karte), danach auf die Fälschung tippen.
   Die Fehler werden auf das echte Kartenbild gemalt (Zorua.faelschen). Schwanz, Haarbüschel und Figuren sind aus echten Karten freigestellt (sv06.5-031, xy1-72; verdeckte Stellen ergänzt).
   Maße auf der Karte: 0 bis 1 in Breite und Höhe. Prüfen: node tools/zorua-pruefen.js */
(function (root) {
  'use strict';
  const ZEIT = 20, FEHLER = 3, STRAFE = 2, W = 600, H = 825, M = 70; // Sekunden · Fehler je Karte · Sekunden weniger bei einem Tipp daneben · Kartenbild in Pixeln · Rand der Zeichenfläche
  const TAU = Math.PI * 2, ALT = /^(base|gym|neo|ecard|lc|si)/;
  const blatt = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  const laden = (src, cors) => new Promise(ok => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  // Wo was auf der Karte steht: alte Karten haben Name, KP und Typ etwas tiefer, Full Arts haben kein Bildfenster
  function lage(id, art) {
    const alt = ALT.test(id), basis = /^(base|gym|lc)/.test(id);
    return { typ: basis ? [0.88, 0.08] : alt ? [0.92, 0.075] : [0.914, 0.06], kp: alt ? [0.64, 0.056, 0.225, 0.048] : [0.7, 0.036, 0.168, 0.048], name: alt ? [0.2, 0.058, 0.34, 0.048] : [0.17, 0.037, 0.34, 0.05],
      bild: art === 'voll' ? [0.03, 0.14, 0.94, 0.4] : art === 'weit' ? [0.05, 0.12, 0.9, 0.38] : alt ? [0.115, 0.13, 0.77, 0.35] : [0.08, 0.115, 0.84, 0.34] };
  }
  function kartenform(g) { g.beginPath(); if (g.roundRect) g.roundRect(0, 0, W, H, W * 0.043); else g.rect(0, 0, W, H); }
  // Stück der Karte gespiegelt (sx, sy = −1) wieder einsetzen, mit weichem Rand
  function spiegeln(g, im, [x, y, w, h], sx, sy, hart) {
    x *= W; w *= W; y *= H; h *= H; const c = blatt(w, h), q = c.getContext('2d'); q.save(); q.translate(sx < 0 ? w : 0, sy < 0 ? h : 0); q.scale(sx, sy); q.drawImage(im, x * im.naturalWidth / W, y * im.naturalHeight / H, w * im.naturalWidth / W, h * im.naturalHeight / H, 0, 0, w, h); q.restore();
    if (!hart) { q.globalCompositeOperation = 'destination-in'; for (const L of [q.createLinearGradient(0, 0, w, 0), q.createLinearGradient(0, 0, 0, h)]) { L.addColorStop(0, '#0000'); L.addColorStop(0.06, '#000'); L.addColorStop(0.94, '#000'); L.addColorStop(1, '#0000'); q.fillStyle = L; q.fillRect(0, 0, w, h); } }
    g.drawImage(c, x, y, w, h);
  }
  const mitte = ([x, y, w, h]) => ({ x: x + w / 2, y: y + h / 2, w: w / 2, h: h / 2 });
  // Jeder Fehler: n = Ansage, schwer 0 bis 2 (je Spiel einer von jeder Stufe), ort(L, z, px) = wo er sitzt (null = geht auf dieser Karte nicht), mal(g, o) malt ihn. hinter: unter der Karte
  const ARTEN = {
    schwanz: { n: 'Da guckt ein Schwanz raus!', schwer: 0, ort: (L, z) => { const re = z() < 0.5, [x, y, w, h] = L.bild, b = 0.15, yy = y + h * (0.62 + 0.3 * z()); return { re, x: re ? x + w - b * 0.45 : x + b * 0.45, y: yy - 0.07, w: 0.085, h: 0.085, kante: re ? x + w : x, fuss: yy }; },
      mal: (g, o, d) => { const im = d.schwanz; if (!im) return; const [x, y, w, h] = d.L.bild, b = 0.19 * W, k = b / im.naturalWidth; g.save(); g.beginPath(); g.rect(x * W, y * H, w * W, h * H); g.clip(); g.translate(o.kante * W, o.fuss * H); g.scale(o.re ? -1 : 1, 1); g.rotate(0.14); g.shadowColor = 'rgba(10,0,24,.6)'; g.shadowBlur = 8; g.drawImage(im, -b * 0.16, -im.naturalHeight * k, b, im.naturalHeight * k); g.restore(); } },
    haare: { n: 'Da oben gucken Haare raus!', schwer: 0, hinter: true, ort: (L, z) => ({ x: 0.28 + 0.44 * z(), y: -0.02, w: 0.1, h: 0.055 }),
      mal: (g, o, d) => { const im = d.figur; if (!im) return; const b = 0.22 * W, k = im.naturalWidth / 478; g.drawImage(im, 62 * k, 0, 186 * k, 190 * k, o.x * W - b / 2, -0.078 * H, b, b * 190 / 186); } },
    typ: { n: 'Falsches Typsymbol!', schwer: 1, ort: L => ({ x: L.typ[0], y: L.typ[1], w: 0.05, h: 0.036 }), mal: (g, o, d) => { const r = 0.049 * W; if (d.symbol) g.drawImage(d.symbol, o.x * W - r, o.y * H - r, r * 2, r * 2); } },
    ecke: { n: 'Die Ecke ist verdreht!', schwer: 1, ort: (L, z) => z() < 0.5 ? { x: 0.065, y: 0.048, w: 0.065, h: 0.048 } : { x: 0.935, y: 0.952, w: 0.065, h: 0.048 }, mal: (g, o, d) => spiegeln(g, d.im, [o.x - o.w, o.y - o.h, o.w * 2, o.h * 2], -1, -1, true), probe: 12 },
    farbe: { n: 'Hier stimmt die Farbe nicht!', schwer: 1, ort: (L, z) => { const [x, y, w, h] = L.bild; return { x: x + w * (0.2 + 0.6 * z()), y: y + h * (0.25 + 0.5 * z()), w: 0.12, h: 0.09 }; },
      mal: (g, o, d) => { const r = o.w * W * 1.15, f = d.gegen(o), v = g.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, 'rgba(' + f + ',.95)'); v.addColorStop(0.72, 'rgba(' + f + ',.9)'); v.addColorStop(1, 'rgba(' + f + ',0)'); g.save(); g.globalCompositeOperation = 'color'; g.translate(o.x * W, o.y * H); g.fillStyle = v; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }, probe: 11 },
    pfote: { n: 'Ein Pfotenabdruck!', schwer: 1, ort: (L, z) => ({ x: 0.2 + 0.6 * z(), y: 0.6 + 0.14 * z(), w: 0.065, h: 0.05, a: (z() - 0.5) * 1.2 }),
      mal: (g, o) => { const r = 0.034 * W; g.save(); g.translate(o.x * W, o.y * H); g.rotate(o.a); g.fillStyle = 'rgba(70,30,80,.62)'; g.beginPath(); g.ellipse(0, r * 0.5, r, r * 0.82, 0, 0, TAU); for (const [x, y, a] of [[-1.05, -0.55, -0.4], [-0.38, -1.12, -0.1], [0.38, -1.12, 0.1], [1.05, -0.55, 0.4]]) { g.moveTo(r * x, r * y); g.ellipse(r * x, r * y, r * 0.3, r * 0.44, a, 0, TAU); } g.fill(); g.restore(); } },
    kp: { n: 'KP in Spiegelschrift!', schwer: 2, ort: L => mitte(L.kp), mal: (g, o, d) => spiegeln(g, d.im, d.L.kp, -1, 1), probe: 7 },
    name: { n: 'Der Name steht verkehrt herum!', schwer: 2, ort: L => mitte(L.name), mal: (g, o, d) => spiegeln(g, d.im, d.L.name, -1, -1), probe: 7 },
    text: { n: 'Der Text ist gespiegelt!', schwer: 2, ort: (L, z, px) => { const y = px && px.zeile(); return y ? { x: 0.5, y: y + 0.0185, w: 0.22, h: 0.0185 } : null; }, mal: (g, o, d) => spiegeln(g, d.im, [o.x - o.w, o.y - o.h, o.w * 2, o.h * 2], -1, 1), probe: 9 },
    fuss: { n: 'Unten steht etwas auf dem Kopf!', schwer: 2, ort: () => ({ x: 0.26, y: 0.94, w: 0.2, h: 0.026 }), mal: (g, o, d) => spiegeln(g, d.im, [o.x - o.w, o.y - o.h, o.w * 2, o.h * 2], -1, -1), probe: 7 }
  };
  const nah = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) * 1.15 + 0.03 && Math.abs(a.y - b.y) < (a.h + b.h) * 1.15 + 0.03; // zu dicht: Beim Antippen wäre unklar, welcher gemeint ist
  // Lesbare Pixel des Kartenbilds. Bilder von Ersatzquellen erlauben das nicht immer, dann null
  function pixel(im) {
    const w = 150, h = 206, c = blatt(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); let D; try { D = g.getImageData(0, 0, w, h).data; } catch (e) { return null; }
    const hell = (x, y) => { const i = (y * w + x) * 4; return D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11; };
    return { mittel(o) { const s = [0, 0, 0]; let n = 0; for (let y = Math.max(0, (o.y - o.h) * h | 0); y < Math.min(h, (o.y + o.h) * h); y++) for (let x = Math.max(0, (o.x - o.w) * w | 0); x < Math.min(w, (o.x + o.w) * w); x++, n++) for (let k = 0; k < 3; k++) s[k] += D[(y * w + x) * 4 + k]; return s.map(v => v / (n || 1)); },
      zeile() { let b = null, v = 9; for (let y = Math.round(0.54 * h); y < 0.78 * h; y += 2) { let s = 0, n = 0; for (let q = y; q < y + 0.037 * h; q++) for (let x = Math.round(0.28 * w); x < 0.72 * w; x++, n++) s += Math.abs(hell(x, q) - hell(x + 1, q)); if (s / n > v) { v = s / n; b = y / h; } } return b; } }; // Zeile mit der meisten Schrift
  }
  const FARBEN = [[40, 200, 90], [235, 60, 190], [30, 160, 240], [245, 150, 20], [150, 70, 240]]; // für „Hier stimmt die Farbe nicht“: die am wenigsten ähnliche
  const farbton = ([r, g, b]) => { const m = Math.max(r, g, b), d = m - Math.min(r, g, b); return d < 12 ? null : ((m === r ? (g - b) / d + 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360; };
  // Malt echte Karte (cv.echt) und Fälschung (cv.falsch). o: im, id, art, rnd, symbol, schwanz, figur, nur (Prüfung: genau diese Fehler). Ergebnis: [{ k, n, x, y, w, h }]
  function faelschen(cv, o) {
    const z = o.rnd || Math.random, L = lage(o.id, o.art), px = pixel(o.im), d = { ...o, L, gegen: p => { const t = px && farbton(px.mittel(p)); return (t == null ? FARBEN[1] : FARBEN.map(f => [f, Math.abs((farbton(f) - t + 540) % 360 - 180)]).sort((a, b) => b[1] - a[1])[0][0]).join(); } };
    const grund = (c, F) => { c.width = W + 2 * M; c.height = H + 2 * M; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.translate(M, M); for (const f of F) if (ARTEN[f.k].hinter) ARTEN[f.k].mal(g, f, d); g.save(); kartenform(g); g.clip(); g.drawImage(o.im, 0, 0, W, H); for (const f of F) if (!ARTEN[f.k].hinter) ARTEN[f.k].mal(g, f, d); g.restore(); return g; };
    const gE = grund(cv.echt, []), F = []; let probe = null;
    const sichtbar = f => { const m = ARTEN[f.k].probe; if (!m || !px) return true; probe = probe || blatt(1, 1); const g = grund(probe, [f]), b = [Math.max(0, (f.x - f.w) * W) + M, Math.max(0, (f.y - f.h) * H) + M, f.w * 2 * W, f.h * 2 * H].map(Math.round), A = gE.getImageData(...b).data, B = g.getImageData(...b).data; let s = 0, n = 0; for (let i = 0; i < A.length; i += 16, n++) s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); return s / n / 3 > m; };
    const dazu = k => { for (let i = 0; i < 12; i++) { const p = ARTEN[k].ort(L, z, px); if (!p) return false; const f = { k, n: ARTEN[k].n, ...p }; if (!F.some(q => nah(f, q)) && sichtbar(f)) { F.push(f); return true; } } return false; };
    const misch = l => l.map(k => [z(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]), geht = k => (k !== 'typ' || o.symbol) && (k !== 'schwanz' || o.schwanz) && (k !== 'haare' || o.figur), alle = Object.keys(ARTEN).filter(geht);
    if (o.nur) o.nur.forEach(dazu); else { for (const s of [0, 1, 2]) misch(alle.filter(k => ARTEN[k].schwer === s)).some(dazu); for (const k of misch(alle)) if (F.length < FEHLER && !F.some(f => f.k === k)) dazu(k); } // fehlt eine Stufe, springt irgendeiner ein
    grund(cv.falsch, F); return F;
  }
  function treffer(F, x, y) { let best = -1, bd = 1; F.forEach((f, i) => { const q = Math.max(Math.abs(x - f.x) / (f.w + 0.035), Math.abs(y - f.y) / (f.h + 0.03)); if (q <= bd) { bd = q; best = i; } }); return best; }

  // Unterlage: dunkle Spielmatte mit Naht und Pokéball
  function matte(c, w, h) {
    const D = Math.min(2, root.devicePixelRatio || 1); c.width = w * D; c.height = h * D; const g = c.getContext('2d'); g.scale(D, D);
    const v = g.createRadialGradient(w / 2, h * 0.46, 0, w / 2, h * 0.46, Math.hypot(w, h) * 0.6); v.addColorStop(0, '#5b3a86'); v.addColorStop(0.5, '#33204f'); v.addColorStop(1, '#120a20'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.05; for (let y = 0; y < h; y += 3) { g.fillStyle = y % 2 ? '#fff' : '#000'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { g.fillStyle = x % 2 ? '#fff' : '#000'; g.fillRect(x, 0, 1, h); } g.globalAlpha = 1;
    const r = Math.min(w, h) * 0.43, x = w / 2, y = h * 0.53; g.strokeStyle = 'rgba(214,176,255,.17)'; g.lineWidth = r * 0.055; g.beginPath(); g.arc(x, y, r, 0, TAU); g.moveTo(x - r, y); g.lineTo(x - r * 0.3, y); g.moveTo(x + r * 0.3, y); g.lineTo(x + r, y); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.14, 0, TAU); g.stroke();
    g.setLineDash([9, 6]); g.lineWidth = 2; g.strokeStyle = 'rgba(226,190,255,.4)'; g.strokeRect(9, 9, w - 18, h - 18); g.setLineDash([]);
  }

  // o: bild, id, art, symbol (Adresse), figur, lacht, schwanz (Adressen), rueck (HTML der Rückseite), beute (HTML des Items oder ''), ruhig, ki, rnd, wahl(richtig, alle) sofort beim Tippen, ende() nach dem Auftritt, weg() Ansicht verlassen
  function spiel(el, o) {
    const z = o.rnd || Math.random, $ = s => el.querySelector(s), links = z() < 0.5 ? 0 : 1, K = [...el.querySelectorAll('.zoK')], T = $('.zoT'), Z = $('.zoZ i'), LU = [...el.querySelectorAll('.zoL i')];
    let aus = false, ph = 'laden', pt = 0, vor = 0, rest = ZEIT, F = [], kiT = 0, los = 0; const da = new Set();
    const sag = (t, c) => { T.textContent = t; T.className = 'zoT ' + (c || ''); void T.offsetWidth; T.classList.add('da'); }, phase = p => { ph = p; pt = 0; el.dataset.ph = p; }, vib = v => { try { navigator.vibrate?.(v); } catch { } };
    const w = el.clientWidth, h = el.clientHeight, Q = w > h && h < 560, oben = ($('.zoH').offsetHeight || 84) + 4, hh = h - oben - 14, A = W / H;
    const neben = Math.min((w - 36) / 2, (hh - 8) * A), unter = Math.min(w - 30, (hh - 22) / 2 * A), st = unter > neben, kw = Math.min(360, st ? unter : neben), kh = kw / A; // so groß wie möglich: nebeneinander oder untereinander
    matte($('.zoM'), w, h); const ver = st ? Math.min((w - kw) / 2 - 8, kw * 0.14) : 0;
    K.forEach((k, i) => { const x = st ? w / 2 + (i ? ver : -ver) : w / 2 + (i ? 1 : -1) * (kw / 2 + Math.min(16, (w - 2 * kw) / 6)), y = oben + (st ? kh / 2 + 6 + i * (kh + 12) : hh / 2); k.style.cssText = 'width:' + kw + 'px;height:' + kh + 'px;left:' + (x - kw / 2) + 'px;top:' + (y - kh / 2) + 'px'; k._x = x; k._y = y; });
    const anim = (e, k, t) => e.animate(k, { duration: o.ruhig ? 1 : t.d, delay: o.ruhig ? 0 : t.w || 0, easing: t.e || 'ease-out', fill: t.f || 'both' });
    function rauch(k, n = 16) { if (o.ruhig) return; for (let i = 0; i < n; i++) { const p = document.createElement('i'), a = z() * TAU, r = kw * (0.15 + 0.5 * z()), s = kw * (0.3 + 0.35 * z()); p.className = 'zoW'; p.style.cssText = 'left:' + (k._x - s / 2) + 'px;top:' + (k._y - s / 2) + 'px;width:' + s + 'px;height:' + s + 'px'; el.append(p); p.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'translate(' + Math.cos(a) * r * 0.5 + 'px,' + Math.sin(a) * r * 0.6 + 'px) scale(1)', opacity: 0.95, offset: 0.3 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r - kw * 0.2) + 'px) scale(1.35)', opacity: 0 }], { duration: 650 + 450 * z(), easing: 'ease-out', fill: 'both' }).onfinish = () => p.remove(); } }
    function gefunden(i) {
      const f = F[i]; da.add(i); LU[da.size - 1]?.classList.add('da'); vib(20); sag(f.n, 'gut');
      for (const k of K) { const r = document.createElement('i'); r.className = 'zoR'; const b = Math.max(f.w * 2, f.h * 2 / A) * 1.12 + 0.05; r.style.cssText = 'width:' + b * 100 + '%;left:' + (f.x - b / 2) * 100 + '%;top:' + (f.y - b * A / 2) * 100 + '%'; k.firstElementChild.append(r); }
      if (da.size >= F.length) phase('alle');
    }
    function tipp(k, x, y) { // x, y in px
      const q = k.getBoundingClientRect(), i = treffer(F, (x - q.left) / q.width, (y - q.top) / q.height); if (i >= 0) { if (!da.has(i)) gefunden(i); return; }
      rest = Math.max(0, rest - STRAFE); vib([20, 30, 20]); const m = document.createElement('b'), e = el.getBoundingClientRect(); m.className = 'zoX'; m.textContent = '−' + STRAFE + ' s'; m.style.cssText = 'left:' + (x - e.left) + 'px;top:' + (y - e.top) + 'px'; el.append(m); setTimeout(() => m.remove(), 800);
    }
    function wahl(i) {
      if (ph !== 'wahl') return; const ok = i === links, alle = da.size >= F.length; phase(ok ? 'richtig' : 'falsch'); K.forEach(k => { k.disabled = true; }); o.wahl(ok, alle); los = 0;
      const k = K[i]; anim(k, [{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'scale(1.03) rotate(-2deg)' }, { transform: 'scale(1.03) rotate(2deg)' }, { transform: 'scale(1.03) rotate(-2deg)' }, { transform: 'none' }], { d: 620 }); sag('Ist das die Fälschung?', 'frage');
    }
    function verwandeln(ok) { // Die falsche Karte verpufft, Zorua steht da
      const k = K[links], e = K[1 - links]; rauch(k); k.classList.add('weg'); e.classList.remove('zu'); const im = document.createElement('img'); im.alt = ''; im.src = ok ? o.figur : o.lacht; im.className = 'zoF'; const b = Math.min(kw * 1.02, kh * 0.95); im.style.cssText = 'width:' + b + 'px;left:' + (k._x - b / 2) + 'px;top:' + (k._y - b * 0.55) + 'px'; el.append(im); vib(ok ? 40 : [60, 40, 60]);
      anim(im, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { d: 420, w: 120 });
      if (ok) { sag('Erwischt!', 'gut'); if (!o.ruhig) im.animate([{ translate: '0 0' }, { translate: '0 -18px' }, { translate: '0 0' }], { duration: 420, delay: 600, iterations: 2, easing: 'ease-in-out' }); return; }
      sag('Hihihi! Reingefallen!', 'schlecht'); if (!o.ruhig) im.animate([{ rotate: '-4deg', translate: '0 0' }, { rotate: '4deg', translate: '0 -9px' }, { rotate: '-4deg', translate: '0 0' }], { duration: 230, delay: 500, iterations: 5 });
      if (o.beute) { const t = document.createElement('span'); t.className = 'zoB'; t.innerHTML = o.beute; t.style.cssText = 'left:' + (e._x - 30) + 'px;top:' + (e._y - 30) + 'px'; el.append(t); anim(t, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1, offset: 0.5 }, { transform: 'translate(' + (k._x - e._x - b * 0.32) + 'px,' + (k._y - e._y + b * 0.12) + 'px)', opacity: 1 }], { d: 800, w: 500, e: 'ease-in-out' }); verwandeln.b = t; }
      verwandeln.im = im;
    }
    function ablauf(dt) {
      pt += dt;
      if (ph === 'auf') { if (!los && pt > 0.75) { los = 1; rauch(K[1], 10); anim(K[1], [{ transform: 'translate(' + (K[0]._x - K[1]._x) + 'px,' + (K[0]._y - K[1]._y) + 'px)', opacity: 1 }, { transform: 'none', opacity: 1 }], { d: 560, e: 'cubic-bezier(.3,1.25,.5,1)' }); sag('Zwei davon?', 'frage'); } if (pt > 1.9) { phase('such'); sag('Finde ' + F.length + ' Unterschiede!'); kiT = 1.4; } }
      else if (ph === 'such') { rest -= dt; Z.style.transform = 'scaleX(' + Math.max(0, rest / ZEIT) + ')'; Z.classList.toggle('knapp', rest < 6); if (o.ki && pt > kiT) { kiT = pt + 1.6 + 1.6 * z(); const i = F.findIndex((f, i) => !da.has(i)); if (i >= 0 && z() < 0.8) gefunden(i); } if (ph === 'such' && rest <= 0) { phase('um'); sag('Zeit um!', 'schlecht'); vib(60); if (da.size < F.length) K.forEach(k => k.classList.add('zu')); } }
      else if (ph === 'alle' || ph === 'um') { if (pt > (ph === 'alle' ? 0.9 : 1.1)) { phase('wahl'); K.forEach(k => { k.disabled = false; }); sag('Tipp auf die Fälschung!', 'frage'); kiT = 1; } }
      else if (ph === 'wahl') { if (o.ki && pt > kiT) wahl(z() < (da.size ? 0.95 : 0.5) ? links : 1 - links); }
      else if (ph === 'richtig') { if (!los && pt > 0.7) { los = 1; verwandeln(true); } if (pt > 2.7) fertig(); }
      else if (ph === 'falsch') { if (!los && pt > 0.7) { los = 1; verwandeln(false); } if (los === 1 && pt > 2.7) { los = 2; for (const e of [verwandeln.im, verwandeln.b]) if (e) e.animate([{ translate: '0 0' }, { translate: w * 0.15 + 'px -46px', offset: 0.3 }, { translate: w * 0.5 + 'px 0', offset: 0.6 }, { translate: w * 1.2 + 'px -40px' }], { duration: o.ruhig ? 1 : 750, easing: 'ease-in', fill: 'both' }); } if (pt > 3.5) fertig(); }
    }
    const fertig = () => { zu(); o.ende(); };
    const runter = e => { if (aus || ph !== 'such' || !e.isPrimary || o.ki) return; const k = e.target.closest?.('.zoK') || K.find(k => { const q = k.getBoundingClientRect(); return treffer(F, (e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height) >= 0; }); if (k) { e.preventDefault(); tipp(k, e.clientX, e.clientY); } }, klick = e => { const k = e.target.closest?.('.zoK'); if (k && !aus && !o.ki && pt > 0.15) wahl(K.indexOf(k)); };
    el.addEventListener('pointerdown', runter); el.addEventListener('click', klick);
    const zu = () => { if (aus) return; aus = true; el.removeEventListener('pointerdown', runter); el.removeEventListener('click', klick); };
    function rahmen(now) { if (aus) return; if (!el.isConnected || !el.offsetParent) { zu(); o.weg?.(); return; } const dt = Math.min(0.1, vor ? (now - vor) / 1000 : 0); vor = now; if (ph !== 'laden') ablauf(dt); if (!aus) requestAnimationFrame(rahmen); }
    Promise.all([laden(o.bild, true).then(im => im || laden(o.bild)), o.symbol ? laden(o.symbol) : null, laden(o.schwanz), laden(o.figur), laden(o.lacht)]).then(([im, symbol, schwanz, figur]) => {
      if (aus) return; if (!im) { zu(); o.weg?.(true); return; } // ohne Kartenbild kein Spiel
      const C = K.map(k => k.querySelector('canvas')); F = faelschen({ echt: C[1 - links], falsch: C[links] }, { im, id: o.id, art: o.art, rnd: z, symbol, schwanz, figur, nur: o.nur }); LU.forEach((l, i) => { l.hidden = i >= F.length; });
      anim(K[0], [{ transform: 'translateY(-' + h + 'px) rotate(-14deg)', opacity: 1 }, { transform: 'none', opacity: 1 }], { d: 620, e: 'cubic-bezier(.2,1,.4,1)' }); sag(o.name || ''); phase('auf');
    });
    requestAnimationFrame(rahmen); zu.stand = () => ({ ph, rest, F, da: da.size, links }); return zu;
  }
  root.Zorua = { ZEIT, FEHLER, ARTEN, faelschen, treffer, laden, spiel };
})(typeof self !== 'undefined' ? self : this);
