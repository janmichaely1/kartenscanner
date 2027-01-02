// Arena „Küste der Urzeit“ für Groudon gegen Kyogre (Jan, 02.01.2027): links glühendes Land, rechts flaches Meer, dazwischen die Brandung. Nur für dieses Event, nie ausgelost.
// Ablauf: urzeit.js. Gemalt wie die übrigen Arenen mit karte() aus arena-biome.js. Keine Tiere.
(function (root) {
  const AR = root.Arenas, K = root.ArenaHD.kit, { TAU, up, h1, cl, oval, glow, mist } = K, { arena, vignette } = root.ArenaHD2, { karte, rausch } = K.BIOM, sin = Math.sin, abs = Math.abs, fl = Math.floor, fr = v => v - Math.floor(v), ID = 'urzeit';
  const LAND = ['#2a100e', '#5c2618', '#96482a', '#cc7c48', '#f4bc84'], FELS = ['#180c12', '#341c20', '#5a3430', '#8a5848', '#c49078'], SAND = ['#7c5434', '#b48450', '#e0b878', '#f8dca4', '#fff4d4'], MEER = ['#06285c', '#0c5090', '#1c84bc', '#54bcd8', '#c0f4f4'], GLUT = ['#a01c08', '#e04410', '#ff8420', '#ffc850', '#fff4b0'];
  const ufer = y => 108 + sin(y / 31) * 9 + sin(y / 13 + 1) * 3.5, adern = (x, y) => abs(rausch(x / 30 + 3, y / 24 + 9) - 0.5) * 30 + abs(rausch(x / 9, y / 9) - 0.5) * 4; // Küstenlinie, Abstand zur nächsten Lava-Ader
  const risse = (() => { const L = []; for (let i = 0; i < 4000 && L.length < 70; i++) { const x = -34 + h1(i, 1) * 130, y = 60 + h1(i, 2) * 300; if (x < ufer(y) - 26 && adern(x, y) < 0.9) L.push([x, y]); } return L; })();
  arena(ID, (c, V, r, BS) => {
    karte(c, V, BS < 3 ? 1.6 : 0.5, (x, y, o) => {
      const d = x - ufer(y) + (rausch(x / 6, y / 6) - 0.5) * 5, n = rausch(x / 14, y / 12) - 0.5, f = rausch(x / 2.4, y / 2.4) - 0.5, rand = Math.max(0, 74 - y) / 60; // rand: hinten steigen Felsen auf, rechts wird es tief
      if (d < -14) { const a = adern(x, y), s = cl((-14 - d) / 10); o.m = 0; o.m2 = 1; o.f = cl(n * 2.4 + 0.3 + rand); o.h = 3 + n * 5 + f * 1.3 + s * 1.5 + rand * (16 + n * 26); o.v = n * 0.08 + f * 0.07; if (a < 2.4 && s > 0.3) { const g = cl((2.4 - a) / 1.3); o.m2 = 2; o.f = g; o.h -= 2.6 * g; o.v = 0.05 + g * 0.3; } return; }
      if (d < 3) { o.m = 3; o.m2 = 0; o.f = cl((-8 - d) / 7); o.h = 1.6 - (d + 14) * 0.08 + f * 0.25; o.v = f * 0.07 + (d > -3 ? -0.12 : 0); return; }
      const t = cl((d - 3) / 84) + rand * 0.3, w = sin(y / 6.5 + sin(x / 15) * 1.8 + n * 7) * 0.5 + sin((x + y) / 4.4 + n * 9) * 0.3; o.m = 4; o.m2 = 3; o.f = cl(0.55 - (d - 3) / 16); o.h = w * 0.5; o.v = 0.2 - t * 0.34 + w * 0.045 + (abs(rausch(x / 11 + 40, y / 9) - 0.5) < 0.022 ? 0.13 : 0);
    }, [LAND, FELS, GLUT, SAND, MEER], { amb: [1.03, 0.98, 1], key: 0.95, lang: 20, sch: 0.4 });
    for (let i = 0; i < 9; i++) { const x = 168 + h1(i, 7) * 84, y = 30 + h1(i, 8) * 46; mist(c, x, y, 40, 9, '#0a2048', 0.3); }
    const g = c.createLinearGradient(0, V.y, 0, V.y + 90); g.addColorStop(0, 'rgba(14,10,34,0.72)'); g.addColorStop(1, 'rgba(14,10,34,0)'); c.fillStyle = g; c.fillRect(V.x, V.y, V.w, 90); vignette(c, V, '#120818', 0.3);
  });
  K.LI[ID] = [];
  K.AMB[ID] = (g, c, t) => { // Brandung läuft auf und ab, Lava pulsiert, Licht auf dem Wasser
    const V = g.view; for (let j = 0; j < 3; j++) { const q = fr(t * 0.22 + j / 3), a = sin(q * Math.PI); c.strokeStyle = 'rgba(240,255,255,' + (a * 0.75).toFixed(3) + ')'; c.lineWidth = 1 + 1.6 * a; c.beginPath(); for (let y = 40; y <= V.y + V.h; y += 5) { const x = ufer(y) + 26 - q * 30 + sin(y / 9 + j * 2 + t * 0.7) * 2.2; y === 40 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < (g.lite ? 14 : 34); i++) { const x = 134 + h1(i, 3) * 116, y = 70 + h1(i, 4) * 300, a = sin(t * 1.4 + i * 2.1); if (a > 0.2 && x > ufer(y) + 18) oval(c, x + sin(t * 0.5 + i) * 3, y, 4.5 * a, 0.7, 'rgba(226,255,255,' + (a * 0.6).toFixed(3) + ')'); }
    for (let i = 0; i < risse.length; i += g.lite ? 4 : 2) { const [x, y] = risse[i]; glow(c, x, y, 13, '#ff7a20', 0.28 + 0.16 * sin(t * 1.6 + i)); }
  };
  K.OBER[ID] = (g, c, t, V) => { for (let i = 0; i < (g.lite ? 4 : 12); i++) { const p = up(t) * (0.12 + h1(i, 2) * 0.08) + h1(i, 3), q = fr(p), n = fl(p), x = V.x + h1(i, n) * 120 + sin(t + i) * 6, y = V.y + V.h - q * V.h * 0.8; glow(c, x, y, 2.2, '#ffb050', 0.9 * sin(q * Math.PI)); } }; // Funken über dem Land
})(typeof self !== 'undefined' ? self : this);
