/* Eiseninsel mit Urs (Sinnoh-Event, Idee von Claude, Jan am 02.01.2027: „Bau alle events mal“): Urs und sein Lucario helfen in den nächsten drei normalen Kämpfen. Steht Lucario danach noch, schenkt Urs ein Ei, aus dem ein Riolu schlüpft.
   Abgeschaltet, bis es Sinnoh gibt: kommt erst ab run.region 4. Hier: Werte, Karten, Regeln und die gemalte Insel. Eingehängt in cardlocke.js (BEGEGNUNG.urs, popFind, eiSchlupf), battle.js (f.begleiter) und app.js (clUrs…).
   Jan (02.01.2027): doppelte KP, Lucario heilt sich nicht (auch nicht zwischen den Kämpfen), und der Gegner hat in diesen Kämpfen ein Pokémon mehr.
   run.urs = { n: so viele Kämpfe noch, kp: Anteil der KP, der Lucario geblieben ist, tot: Lucario wurde besiegt, ei: Urs wartet mit dem Ei, rio: Sieg, bei dem Riolu schlüpft } */
(function (root) {
  'use strict';
  const T = 'https://assets.tcgdex.net/de/', AB = 4, RATE = 0.03, N = 3, HP = 2, MEHR = 1, EI = [5, 20]; // Region, Chance je freier Stufe, Kämpfe, KP-Faktor von Lucario, zusätzliche Gegner je Kampf, Siege bis zum Schlüpfen
  const karte = (id, bild, name, x) => ({ id, name, en: name, img: T + bild + '/low.webp', type: 'Fighting', weak: ['Psychic'], resist: [], stars: 0, ex: false, ...x });
  const LUCARIO = karte('30th-083', 'me/30th/083', 'Lucario', { hp: 120, dmg: 100, atk: 'Aurasphäre', atkEn: 'Aura Sphere', retreat: 2, rarEn: 'Common', stage: 'Stage1', evolveFrom: 'Riolu' });
  const RIOLU = [
    karte('sv01-215', 'sv/sv01/215', 'Riolu', { hp: 70, dmg: 50, atk: 'Waghalsiger Sturmangriff', atkEn: 'Reckless Charge', retreat: 1, rarEn: 'Illustration rare', stars: 1, stage: 'Basic', evolveFrom: '' }),
    karte('sv01-113', 'sv/sv01/113', 'Riolu', { hp: 70, dmg: 50, atk: 'Waghalsiger Sturmangriff', atkEn: 'Reckless Charge', retreat: 1, rarEn: 'Common', stage: 'Basic', evolveFrom: '' })
  ];
  const BILD = T + 'swsh/swsh11/166/high.webp'; // Urs

  const kommt = run => (run.region || 1) >= AB && !run.urs; // einmal je Run. Wer ablehnt, kann ihn wieder treffen
  const start = run => { run.urs = { n: N }; };
  const aktiv = run => !!(run && run.urs && run.urs.n > 0 && !run.urs.tot);
  const level = run => Math.max(1, ...(run.team || []).map(m => m.level || 1)); // so hoch wie dein stärkstes Pokémon
  const kp = run => run.urs && run.urs.kp != null ? run.urs.kp : 1;
  const merke = (run, f) => { if (run.urs && f.alive && f.hp > 0) run.urs.kp = Math.min(1, f.hp / f.maxHp); }; // als Anteil, weil sein Level mit deinem Team steigt
  const kaempfer = run => ({ ...LUCARIO, id: 'pU:' + LUCARIO.id, cid: 'urs', owner: '', team: 'p', level: level(run), hpMul: HP, moves: [null], begleiter: true, kpRest: kp(run) });
  function ende(run, lebt) { // nach einem Kampf mit Lucario, auch nach einer Niederlage: 'weg', 'weiter' oder 'ei'
    if (!aktiv(run) && !(run.urs && run.urs.tot && run.urs.n > 0)) return null;
    if (!lebt || run.urs.tot) { run.urs = { n: 0 }; return 'weg'; }
    if (--run.urs.n > 0) return 'weiter'; run.urs.ei = true; return 'ei';
  }

  // ---------- Die Eiseninsel (Hintergrund der Szene) ----------
  const zufall = a => () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  function malen(cv, breit) {
    const W = cv.width = breit ? 1200 : 780, H = cv.height = breit ? 675 : 1560, g = cv.getContext('2d'), z = zufall(11), see = H * (breit ? 0.66 : 0.57), mx = W * (breit ? 0.24 : 0.5), k = breit ? 0.8 : 1;
    const lauf = (y0, y1, ...c) => { const v = g.createLinearGradient(0, y0, 0, y1); c.forEach((f, i) => v.addColorStop(i / (c.length - 1), f)); return v; };
    const schein = (x, y, r, f, a) => { const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, f); v.addColorStop(1, f.slice(0, 7) + '00'); g.globalAlpha = a; g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
    g.fillStyle = lauf(0, see, '#1b2b4e', '#4b5e86', '#c98d74', '#f4c48d'); g.fillRect(0, 0, W, see + 2); schein(W * 0.84, see - 30, 330 * k, '#ffe2a8', 0.9);
    for (let i = 0; i < 9; i++) { const y = see * (0.1 + 0.75 * z()), x = W * z(), b = 130 + 220 * z(); g.fillStyle = y > see * 0.5 ? '#ffd9b055' : '#8fa0c244'; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + (j - 2) * b * 0.28, y + (z() - 0.5) * 12, b * 0.3, 7 + 8 * z(), 0, 0, 6.3); g.fill(); } }
    g.fillStyle = lauf(see, H, '#d49a78', '#4f6f8c', '#1d3a58', '#0c1c30'); g.fillRect(0, see, W, H - see);
    for (let i = 0; i < 260; i++) { const u = z(), y = see + 4 + (H - see) * u * u, b = 14 + 90 * u; g.fillStyle = z() < 0.5 ? '#ffe0b82e' : '#0a203a33'; g.beginPath(); g.ellipse(W * z(), y, b, 1.2 + 3 * u, 0, 0, 6.3); g.fill(); }
    // Berg: gezackter Umriss, dann Felsplatten mit Licht von rechts
    const fuss = see + 46 * k, hoch = breit ? see * 0.78 : 690, br = (breit ? 330 : 385), R = []; for (let i = 0; i <= 26; i++) { const u = i / 26 * 2 - 1, h = Math.pow(1 - Math.abs(u), 0.72) * (1 - 0.18 * (Math.abs(u) < 0.14 ? 1 : 0)); R.push([mx + u * br, fuss - hoch * h - (Math.abs(u) < 0.97 ? (z() - 0.5) * 52 * k : 0)]); }
    const berg = () => { g.beginPath(); g.moveTo(mx - br, fuss); for (const [x, y] of R) g.lineTo(x, y); g.lineTo(mx + br, fuss); g.closePath(); };
    berg(); g.fillStyle = lauf(fuss - hoch, fuss, '#8a6a62', '#6b4a44', '#3a2a2e'); g.fill(); g.save(); berg(); g.clip();
    for (let i = 0; i < 210; i++) { const x = mx + (z() * 2 - 1) * br, y = fuss - hoch * z(), s = (16 + 44 * z()) * k, hell = (x - mx) / br * 0.5 + 0.5 > z(); g.fillStyle = hell ? (z() < 0.25 ? '#e0a07a66' : '#b27f6a4d') : '#24181f4d'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y - s * 0.35); g.lineTo(x + s * 0.8, y + s * 0.75); g.lineTo(x - s * 0.2, y + s * 0.9); g.fill(); }
    for (let i = 0; i < 16; i++) { let x = mx + (z() * 2 - 1) * br * 0.8, y = fuss - hoch * (0.25 + 0.6 * z()); g.strokeStyle = z() < 0.5 ? '#c65f3a77' : '#1c1218aa'; g.lineWidth = 2 + 3 * z(); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) g.lineTo(x += (z() - 0.5) * 34, y += 16 + 14 * z()); g.stroke(); } // Eisenadern
    g.restore();
    // Stollen mit Balken, Laternen und Gleisen zum Steg. Hochkant liegen die Karten über dem Gipfel, darum sitzt er groß am Fuß
    const stollen = (x, y, s) => {
      g.fillStyle = '#0c0809'; g.beginPath(); g.moveTo(x - 46 * s, y); g.lineTo(x - 46 * s, y - 60 * s); g.quadraticCurveTo(x, y - 116 * s, x + 46 * s, y - 60 * s); g.lineTo(x + 46 * s, y); g.fill(); schein(x, y - 24 * s, 64 * s, '#ffb45a', 0.75);
      for (const [a, b, c, d] of [[-54, -72, 13, 72], [41, -72, 13, 72], [-64, -86, 128, 15]]) { g.fillStyle = '#6d4526'; g.fillRect(x + a * s, y + b * s, c * s, d * s); g.fillStyle = '#a9713f'; g.fillRect(x + a * s, y + b * s, c * s, 4 * s); }
      for (const q of [-66, 66]) { g.fillStyle = '#2a1b14'; g.fillRect(x + q * s - 2, y - 80 * s, 4, 15 * s); schein(x + q * s, y - 58 * s, 50 * s, '#ffc86a', 0.95); g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(x + q * s, y - 58 * s, 6 * s, 0, 6.3); g.fill(); }
    };
    const ufer = () => { g.fillStyle = '#4a363a'; g.beginPath(); g.moveTo(mx - br * 1.1, fuss + 10); for (let i = 0; i <= 22; i++) g.lineTo(mx - br * 1.1 + br * 2.2 * i / 22, fuss - 12 * k + (z() - 0.5) * 16); g.lineTo(mx + br * 1.1, fuss + 14); g.quadraticCurveTo(mx, fuss + 54 * k, mx - br * 1.1, fuss + 10); g.fill(); g.strokeStyle = '#ffe9d088'; g.lineWidth = 3; g.beginPath(); g.moveTo(mx - br * 1.12, fuss + 14); g.quadraticCurveTo(mx, fuss + 62 * k, mx + br * 1.12, fuss + 17); g.stroke(); };
    ufer(); const sx = mx + (breit ? 190 : 0), sy = fuss + 8, s = breit ? 0.85 : 1.25; stollen(sx, sy, s);
    const ex = sx + (breit ? 32 : 70), ey = sy + (breit ? 100 : 170); g.fillStyle = '#5b3d26'; g.beginPath(); g.moveTo(sx - 26 * s, sy); g.lineTo(sx + 26 * s, sy); g.lineTo(ex + 62 * k, ey); g.lineTo(ex - 62 * k, ey); g.fill(); // Steg
    for (let i = 0; i <= 9; i++) { const u = i / 9, y = sy + (ey - sy) * u, h = 26 * s + (62 * k - 26 * s) * u, x = sx + (ex - sx) * u; g.fillStyle = i % 2 ? '#7d5635' : '#936a43'; g.fillRect(x - h, y, 2 * h, 5 + 6 * u); }
    for (const q of [-1, 1]) { g.strokeStyle = '#c9ccd4'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx + q * 12 * s, sy); g.lineTo(ex + q * 30 * k, ey); g.stroke(); g.fillStyle = '#33221a'; g.fillRect(ex + q * 56 * k - 6, ey - 14, 12, 54); }
    for (const [x, y, r] of [[W * 0.13, see * 0.24, 15], [W * 0.22, see * 0.19, 10], [W * 0.8, see * 0.3, 12]]) { g.strokeStyle = '#1a2038cc'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r, y - r * 0.4); g.quadraticCurveTo(x - r * 0.4, y - r * 0.7, x, y); g.quadraticCurveTo(x + r * 0.4, y - r * 0.7, x + r, y - r * 0.4); g.stroke(); } // Wingull
  }
  function szene(bg, an, breit) { // an: Szene offen. Die Insel liegt in #evBg, unter dem Verlauf für den Text
    let c = bg.querySelector('.ursIn'); if (!an) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('canvas'); c.className = 'ursIn'; bg.insertBefore(c, bg.querySelector('.b')); } if (c.dataset.b !== '' + breit) { c.dataset.b = '' + breit; malen(c, breit); }
  }
  root.Urs = { AB, RATE, N, HP, MEHR, EI, LUCARIO, RIOLU, BILD, kommt, start, aktiv, level, kp, merke, kaempfer, ende, malen, szene };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Urs;
})(typeof globalThis !== 'undefined' ? globalThis : this);
