// Arenen: Aufbau (Form, Hindernisse, Geräte) und Umgebung (Env). Ohne DOM, in Node testbar.
// Grundregel wie eine kleine „Chemie“: Elemente verändern Gegenstände und andere Elemente, Gegenstände verändern sich nicht gegenseitig.
// Alles, was zufällig ist, nutzt sim.rnd (mit fester Saat immer gleich). Der Steinring (classic) hat keine Umgebung.
(function (root) {
  const TU = typeof module !== 'undefined' && module.exports ? require('./turm.js') : root.Turm; // Turm-Arena: der Turm als Bauwerk
  const JO = typeof module !== 'undefined' && module.exports ? require('./johto.js') : root.Johto; // Turmruine, See des Zorns, Dukatia City
  const FA = typeof module !== 'undefined' && module.exports ? require('./farm.js') : root.Farm; // Kuhmuh-Farm
  const AN = typeof module !== 'undefined' && module.exports ? require('./anne.js') : root.Anne; // M.S. Anne (Kanto)
  const typ = (f, k) => f.ck === k || f.ck2 === k; // LEGENDE-Karten haben zwei Typen
  const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inShape = (sh, x, y) => sh.e ? Math.hypot((x - sh.e[0]) / sh.e[2], (y - sh.e[1]) / sh.e[3]) <= 1 + 1e-9 : inPoly(sh.p, x, y);
  const inHaz = (h, x, y) => h.in ? h.in(x, y) : Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry) < 1;
  const shapeCenter = sh => sh.e ? [sh.e[0], sh.e[1]] : [sh.p.reduce((a, q) => a + q[0], 0) / sh.p.length, sh.p.reduce((a, q) => a + q[1], 0) / sh.p.length];
  const growShape = (sh, g) => {
    if (sh.e) return { e: [sh.e[0], sh.e[1], sh.e[2] + g, sh.e[3] + g] };
    const [cx, cy] = shapeCenter(sh); return { p: sh.p.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / l * g, y + (y - cy) / l * g]; }) };
  };

  // Herbstschlucht: Strom zwischen zwei Ufern (y0 … y1), zwei Hängebrücken (x0 … x1). Kanten liegen auf dem 8-px-Wegenetz. Über dem Strom = Mauer: niemand läuft hinein
  const STROM = { y0: 168, y1: 248, br: [{ x0: 16, x1: 72 }, { x0: 144, x1: 200 }] };
  const imStrom = (x, y) => y > STROM.y0 && y < STROM.y1 && !STROM.br.some(b => x >= b.x0 && x <= b.x1);

  // ---- Arenen ----
  // feet: wo die Füße stehen dürfen (e = Ellipse [cx, cy, rx, ry], p = Vieleck); edge: Absturzkante (nur bei fall); view: Bildausschnitt (3:4)
  // haz: Flächen (Lava, Wasser, Sumpf …) mit Zuständen · grass: hohes Gras · obst: Hindernisse · geys: Geysire · crumb: brüchiger Boden / Falltüren
  // pads: Sprungpilze · moon: Mondblumen
  // nets: Fischernetze · start: Startplätze je Team · powder: Anteil der Frachtkisten mit Sprengladung
  // maze: viele Mauern, die Pokémon laufen Umwege · houses: Häuser ohne Dach (Mauern mit h = Nummer des Hauses gehören dazu, d: 'v' = Mauer läuft von oben nach unten)
  // pit: tiefer Hof (Burghof): innen Ebene 0, ringsum der Wehrgang auf Ebene 1; h = Höhe der sichtbaren Mauer unter der Nordkante.
  // zone: Ebene eines Punkts aus einer Karte statt aus Rechtecken (Kanto-Garten) · spots: feste Startplätze je Team · warp: Pokémon nutzen die Teleporter für lange Wege
  // Schneelandschaft (Wunsch von Jan): zwei Eisschollen im Packeis, an einer Ecke leicht verbunden, links und rechts führt je ein Weg über zwei Trittschollen. Punktgespiegelt um (108, 182).
  // rand = sichtbarer Rand der Schollen, begehbar ist alles ab 7 Pixel dahinter; tritt = Trittschollen [x, y, Radius]
  const SCHOLLEN = (() => {
    const p1 = ([x, y, ...r]) => [216 - x, 364 - y, ...r], dreh = L => L.map(p1), OBEN = [[84, 187], [52, 178], [10, 172], [-19, 140], [-32, 96], [-12, 58], [30, 34], [84, 41], [122, 28], [166, 40], [199, 74], [194, 112], [203, 142], [172, 166], [132, 182]], UNTEN = dreh(OBEN);
    const T = [[-11, 175, 17], [8, 205, 16]], tritt = [...T, ...dreh(T)], WEG = [[15, 151], [-11, 175], [8, 205], [30, 233]], WEGE = [WEG, dreh(WEG)], R = new Uint8Array(320 * 320);
    const innen = (P, x, y) => { let m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[j], [c, d] = P[i], q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); m = Math.min(m, Math.hypot(x - a - (c - a) * q, y - b - (d - b) * q)); } return inPoly(P, x, y) ? m : -m; };
    const strecke = (L, x, y) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); m = Math.min(m, Math.hypot(x - a - (c - a) * q, y - b - (d - b) * q)); } return m; };
    const fest = (x, y) => innen(OBEN, x, y) > 7 || innen(UNTEN, x, y) > 7 || Math.abs(y - 182) < 16 && Math.abs(x - 108) < 25 + Math.max(0, Math.abs(y - 182) - 2) * 1.5 || WEGE.some(L => strecke(L, x, y) < 11) || tritt.some(([a, b, r]) => Math.hypot(x - a, y - b) < r - 3);
    const land = (x, y) => { const u = Math.floor(x) + 52, v = Math.floor(y) - 22; if (u < 0 || v < 0 || u > 319 || v > 319) return false; const i = v * 320 + u; return (R[i] || (R[i] = fest(u - 51.5, v + 22.5) ? 2 : 1)) === 2; }; // wird sehr oft gefragt: je Bildpunkt gemerkt
    let RAND = null; const ufer = (x, y) => { if (land(x, y)) return [x, y]; let nah = null, nd = 5; for (let v = Math.floor(y) - 5; v <= y + 5; v++) for (let u = Math.floor(x) - 5; u <= x + 5; u++) if (land(u, v)) { const a = Math.max(u, Math.min(u + 0.99, x)), b = Math.max(v, Math.min(v + 0.99, y)), d = Math.hypot(a - x, b - y); if (d < nd) { nd = d; nah = [a, b]; } } if (nah) return nah; /* knapp daneben: genau an die Kante, so gleitet man am Ufer entlang und bleibt nicht hängen */ if (!RAND) { RAND = []; for (let v = 24; v < 342; v += 2) for (let u = -44; u < 262; u += 2) if (land(u, v) && ![[4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => land(u + a, v + b)) && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => land(u + a, v + b))) RAND.push([u, v]); } let b = RAND[0], bd = 1e9; for (const p of RAND) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p; } } return b; };
    const aussen = [...OBEN.slice(3, 13).map(([x, y]) => { const u = x - 90, v = y - 106, l = Math.hypot(u, v); return [x + u / l * 5, y + v / l * 5]; }), [234, 138], [252, 160], [252, 194]];
    return { rand: [OBEN, UNTEN], tritt, feet: { p: [...aussen, ...dreh(aussen)] }, land, ufer };
  })();

  const EISWALL = [[[12, 74], [26, 66], [40, 63]], [[136, 78], [147, 88], [152, 102]], [[22, 130], [35, 138], [50, 140]]];

  // Heiße Quellen (Hoenn): neun runde Becken, die ineinander übergehen: [x, y, r, Art], Kreise wie im Bild gestaucht (0,83). Art: 0 Geysir, 1 warm, 2 heiß, 3 warm, 4 grün
  const BECKEN = [[108, 208, 50, 0], [72, 148, 48, 1], [144, 268, 48, 1], [152, 154, 42, 2], [64, 262, 42, 2], [26, 200, 36, 3], [190, 216, 36, 3], [112, 98, 30, 4], [104, 318, 30, 4]], QST = 0.83;
  const becken = (x, y) => { let i = 0, d = 1e9; BECKEN.forEach((b, j) => { const e = Math.hypot(x - b[0], (y - b[1]) / QST) - b[2]; if (e < d) { d = e; i = j; } }); return [d, i]; }, beckenUfer = (x, y) => { const [d, i] = becken(x, y); if (d <= -2) return [x, y]; const b = BECKEN[i], k = (b[2] - 3) / (d + b[2]); return [b[0] + (x - b[0]) * k, b[1] + (y - b[1]) * k]; };
  // Floßbrunn (Hoenn): fünf Flöße nebeneinander, jedes 44,8 breit. NAHT = Seile zwischen den äußeren und den mittleren Flößen
  const FLOSS = { x: 108, y: 212, rx: 112, ry: 108 }, flossQ = (x, y) => (Math.abs((x - FLOSS.x) / FLOSS.rx) ** 2.7 + Math.abs((y - FLOSS.y) / FLOSS.ry) ** 2.7) ** (1 / 2.7), flossUfer = (x, y) => { const q = flossQ(x, y); return q <= 0.97 ? [x, y] : [FLOSS.x + (x - FLOSS.x) / q * 0.95, FLOSS.y + (y - FLOSS.y) / q * 0.95]; }, NAHT = [40.8, 175.2], SEILE_Y = [152, 182, 212, 242, 272], DRIFT = 13, DRIFT_T = 12;
  const rundum = (x, y, a, b) => ({ p: Array.from({ length: 28 }, (_, i) => [x + Math.cos(i / 28 * 2 * Math.PI) * a, y + Math.sin(i / 28 * 2 * Math.PI) * b]) });
  // spaet: in Cardlocke erst ab der zweiten Region, im normalen Modus ab Stufe 100 (cardlocke.js: spaet, arenaDa; dort stehen auch die Arenen der Regionen). Free for all: immer · fix: immer da, wird nicht ausgelost
  // roof: Eisdecke, schwere Schläge lösen Eiszapfen
  // ports: Teleporter-Paare · slab: bewegliche Plattform · bubble: Zeitblase · sw: Schalter · levels/stairs: Ebenen · ev: Ereignisse
  const BIG = { x: -27, y: -30, w: 270, h: 360 }, HOF = { x: -72, y: -2, w: 360, h: 480 }, WEIT = { x: -54, y: -30, w: 324, h: 432 }, KRATER = { x: -42, y: -46, w: 300, h: 400 }; // HOF: Burghof, am weitesten herausgezoomt.
  const o = (x, y, r, kind, hp, more) => ({ x, y, r, kind, hp, ...more });
  // Stufenpyramide: Maße im Bild. E = Ebenen mit begehbarer Fläche (x0 … y1) auf einem Sockel: D = Breite der schrägen Seiten, H = Höhe im Bild, h = sichtbare Vorderseite (Höhe und Schräge). KOPF = Steinköpfe vor der Pyramide.
  // Die Seiten und die Vorderseite sind Mauer, hinten verdeckt die Pyramide den Boden. Seitentreppen laufen im Bild schräg: sk = um so viel liegt ihr Fuß tiefer
  const PYR = { E: [{ x0: 20, y0: 122, x1: 196, y1: 258, z: 1, D: 18, H: 42, h: 56 }, { x0: 68, y0: 154, x1: 148, y1: 202, z: 2, D: 9, H: 24, h: 31 }], KOPF: [[30, 326], [186, 326]] };
  const pyrZone = (x, y) => { const c = pyrZelle(x, y); if (c.w) { const q = pyrZelle(...c.raus); if (q.w) c.raus = q.raus; } return c; }; // raus = nächster feste Boden, falls jemand in der Mauer landet
  const pyrZelle = (x, y) => {
    for (let i = PYR.E.length - 1; i >= 0; i--) { const l = PYR.E[i], a = x < l.x0 ? l.x0 - x : x > l.x1 ? x - l.x1 : 0; if (a > l.D || y < l.y0 + (2 * l.H - l.h) * a / l.D || y > l.y1 + l.h) continue; if (!a && y <= l.y1) return { z: l.z }; return { w: true, z: l.z - 1, l, raus: a && y < l.y1 + 4 ? [x < l.x0 ? l.x0 - l.D - 2 : l.x1 + l.D + 2, y] : [x, l.y1 + l.h + 2] }; }
    for (const s of ARENAS.pyramid.stairs) if (s.sk && x > s.x0 && x < s.x1 && y > s.y1 && y <= s.y1 + s.sk) return { w: true, z: 0, raus: [x, s.y1 + s.sk + 2] }; // Wange unter der Seitentreppe
    for (const [a, b] of PYR.KOPF) if (Math.abs(x - a) < 13 && y > b - 14 && y < b + 3) return { w: true, z: 0, raus: [x, b + 5] };
    return { z: 0 };
  };
  // Windrose: Ringmauer aus vier Bögen, dazwischen oben, rechts, unten und links je ein Durchgang. hp 0 und stop = unzerstörbar, hält Geschosse und Strahlen auf. a = Winkel, end = Pfosten am Durchgang
  const RING = Array.from({ length: 40 }, (_, i) => { const a = (Math.floor(i / 10) * 90 + 18 + (i % 10) * 6) * Math.PI / 180; return o(108 + Math.cos(a) * 78, 236 + Math.sin(a) * 72, 7, 'ring', 0, { stop: true, fix: true, a, end: i % 10 === 0 || i % 10 === 9 }); });
  // Kanto-Garten: Gelände als Karte in Bildkoordinaten, je 2 px ein Feld. LOCH = See und Bach samt Felswand unter dem Nordufer (Ebene 0), HOCH = Felsplateaus (Ebene 2), alles andere Ebene 1.
  // DECK = Brücken, PLATZ = runder Platz mit der Statue. Unter jeder Südkante liegt die sichtbare Wand (H1 über dem Wasser, H2 über dem Garten). Treppen liegen im 8-px-Wegenetz.
  const GARTEN = {
    H1: 18, H2: 20, PLATZ: [108, 226, 54, 49],
    LOCH: [[-130, 176], [-60, 178], [-30, 182], [-10, 178], [0, 162], [-2, 142], [10, 124], [34, 114], [60, 118], [84, 129], [108, 131], [134, 129], [156, 119], [184, 109], [206, 100], [222, 84], [236, 62], [250, 40], [260, 10], [268, -60], [340, -60], [340, 84], [296, 88], [262, 100], [244, 112], [230, 128], [214, 144], [204, 164], [206, 186], [213, 206], [211, 230], [204, 252], [206, 276], [198, 296], [180, 312], [167, 327], [161, 346], [166, 366], [171, 386], [164, 406], [153, 422], [150, 446], [157, 470], [168, 500], [180, 560], [62, 560], [73, 520], [82, 494], [88, 464], [84, 438], [77, 416], [84, 394], [80, 374], [62, 357], [44, 340], [26, 327], [11, 313], [4, 296], [-3, 280], [2, 264], [6, 246], [0, 228], [-14, 215], [-40, 212], [-70, 216], [-130, 214]],
    HOCH: [[[250, 164], [296, 160], [340, 164], [340, 242], [304, 249], [270, 245], [251, 230], [246, 198]], [[-130, 300], [-64, 298], [-28, 302], [-16, 318], [-13, 344], [-24, 370], [-50, 377], [-90, 373], [-130, 380]]],
    DECK: { nord: [[88, 118], [128, 118], [128, 190], [88, 190]], west: [[-6, 225], [66, 225], [66, 255], [-6, 255]], suedost: [[121, 272], [152, 250], [200, 308], [169, 330]], steg: [[-62, 172], [-26, 172], [-26, 222], [-62, 222]], stamm: [[214, 50], [286, 112], [264, 138], [192, 76]] }
  };
  const TEICH = [(x, y) => x < 108 && y < 250, (x, y) => x >= 108 && y < 262 + (x - 160) * 1.1, () => true]; // Nordwest (mit Graben), Ost (mit Bach oben), Süd (mit Bach unten)
  let GZ = null; const GX = -130, GY = -60, GW = 236, GH = 310; // 0 Wasser, 1 Garten, 2 Plateau, 3 Wand über Wasser, 4 Wand über Garten; T = Teich 1–3
  function gartenKarte() {
    if (GZ) return GZ; const { H1, H2, PLATZ: [px, py, ra, rb], LOCH, HOCH, DECK } = GARTEN, Z = new Uint8Array(GW * GH), T = new Uint8Array(GW * GH), ST = ARENAS.kanto.stairs, stufe = (x, y) => ST.some(s => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1), F = new Uint8Array(GW * GH), B = new Uint8Array(GW * GH), D = Object.values(DECK);
    for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) { const x = GX + k * 2 + 1, y = GY + j * 2 + 1; F[i] = HOCH.some(p => inPoly(p, x, y)) ? 2 : Math.hypot((x - px) / ra, (y - py) / rb) <= 1 || !inPoly(LOCH, x, y) ? 1 : 0; B[i] = F[i] ? 0 : D.some(p => inPoly(p, x, y)) ? 1 : 0; }
    for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) { const x = GX + k * 2 + 1, y = GY + j * 2 + 1; let z = F[i]; if (B[i]) z = 1; else if (z < 2 && !stufe(x, y)) for (let d = 1; d * 2 <= (z ? H2 : H1) && d <= j; d++) { if (stufe(x, y - d * 2)) break; if (F[i - d * GW] > z) { z = z ? 4 : 3; break; } } Z[i] = z; if (z === 0) T[i] = 1 + TEICH.findIndex(f => f(x, y)); }
    return GZ = { Z, T, F };
  }
  const gartenFeld = (x, y) => Math.max(0, Math.min(GH - 1, Math.floor((y - GY) / 2))) * GW + Math.max(0, Math.min(GW - 1, Math.floor((x - GX) / 2)));
  const GE = [{ z: 0 }, { z: 1 }, { z: 2 }];
  function gartenZone(x, y) { const { Z } = gartenKarte(); let i = gartenFeld(x, y); const z = Z[i]; if (z < 3) return GE[z]; while (i < GW * (GH - 1) && Z[i] === z) i += GW; return { w: true, z: z - 3, l: { y1: GY + Math.floor(i / GW) * 2 - 2, h: 2 } }; }
  const imTeich = n => (x, y) => gartenKarte().T[gartenFeld(x, y)] === n;
  // Geländer und Mauerring: a = Richtung (Grad, im Bild), l = Länge eines Stücks im Bild. Alle zerstörbar, stehen vor jedem Kampf wieder
  const zaun = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => { const q = (i + 0.5) / n; return o(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 4, 'zaun', 30, { fix: true, low: true, dx: (x1 - x0) / n, dy: (y1 - y0) / n }); });
  const gmauer = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => { const q = (i + 0.5) / n; return o(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 7, 'gmauer', 70, { fix: true, dx: (x1 - x0) / n, dy: (y1 - y0) / n, end: (i === 0 ? 1 : 0) + (i === n - 1 ? 2 : 0) }); });
  const gring = [-62, -51, -40, -29, -18, -7, 4, 15, 84, 96, 108, 120, 132, 189, 200, 211, 222, 233, 243].map(w => { const a = w * Math.PI / 180, d = 6 * Math.PI / 180; return o(108 + Math.cos(a) * 49, 226 + Math.sin(a) * 44, 4.5, 'gring', 50, { fix: true, low: true, dx: -Math.sin(a) * 49 * 2 * d, dy: Math.cos(a) * 44 * 2 * d }); });
  const ARENAS = {
    classic: { n: 'Steinring', em: '🏛️', view: BIG, feet: { e: [108, 188.6, 96.8, 81.4] }, edge: { e: [108, 182, 114.4, 106.7] }, fall: true, void: true, tags: 'schwebender Ring ohne Besonderheiten', feat: ['Der Ring schwebt im Nirgendwo. Wer über den Rand gestoßen wird, fliegt hinaus und kommt nicht wieder.'] },
    volcano: { n: 'Vulkankrater', em: '🌋', fall: false, view: KRATER, feet: { p: [[16, 96], [200, 96], [228, 146], [228, 240], [196, 304], [20, 304], [-12, 240], [-12, 146]] },
      haz: [{ k: 'lava', x: 108, y: 196, rx: 34, ry: 21, dps: 0.06, fix: true }, { k: 'lava', x: 26, y: 154, rx: 16, ry: 10, dps: 0.06 }, { k: 'lava', x: 190, y: 246, rx: 16, ry: 10, dps: 0.06 }],
      slab: { x0: 88, x1: 128, y: 196, rx: 13, ry: 8, T: 9 },
      geys: [{ x: 62, y: 262, r: 16, kind: 'lava', T: 11, off: 3 }, { x: 154, y: 138, r: 16, kind: 'lava', T: 11, off: 8.5 }],
      obst: [o(70, 126, 8, 'basalt', 170), o(200, 180, 8, 'basalt', 170), o(16, 220, 8, 'basalt', 170), o(146, 274, 8, 'basalt', 170), o(44, 196, 6, 'firecr', 70, { boom: 'fire' }), o(172, 204, 6, 'firecr', 70, { boom: 'fire' }), o(110, 142, 6, 'firecr', 70, { boom: 'fire' }), o(106, 258, 6, 'firecr', 70, { boom: 'fire' })],
      ev: ['meteor', 'quake'], wx: { p: 0.1, k: ['sun'] }, tags: 'Lava, Geysire, Glutkristalle, Lavabomben',
      feat: ['Lava verbrennt. Wasser und Eis lassen sie kurz erstarren.', 'Eine Steinscholle treibt über die Lava und trägt sicher hinüber.', 'Glutkristalle explodieren, wenn sie zerbrechen.', 'Lavageysire kündigen sich mit Blubbern an.', 'Vulkanausbrüche schleudern Lavabomben. Dazu Erdbeben.'] },
    forest: { n: 'Waldlichtung', em: '🌲', fall: false, view: BIG, feet: { e: [108, 196, 116, 104] },
      grass: [{ x: 50, y: 226, rx: 28, ry: 14 }, { x: 166, y: 166, rx: 28, ry: 14 }, { x: 110, y: 270, rx: 24, ry: 12 }, { x: 106, y: 122, rx: 24, ry: 12 }],
      haz: [{ k: 'shallow', x: 172, y: 258, rx: 22, ry: 11, dps: 0, slow: true }, { k: 'shallow', x: 46, y: 134, rx: 22, ry: 11, dps: 0, slow: true }],
      obst: [o(40, 166, 8, 'tree', 130), o(176, 226, 8, 'tree', 130), o(146, 128, 8, 'tree', 130), o(70, 262, 8, 'tree', 130), o(8, 204, 8, 'tree', 130), o(208, 190, 8, 'tree', 130), o(108, 196, 7, 'berrybush', 70, { loot: 'berry' }), o(136, 232, 6, 'toxic', 80), o(80, 160, 5, 'vine', 70), o(188, 142, 9, 'rootgate', 110, { secret: 'spring', only: ['fire', 'grass', 'fighting', 'metal'] })],
      ev: ['wind', 'sunbeam'], wx: { p: 0.1, k: ['rain', 'sun', 'fog'] }, tags: 'Bäume, hohes Gras, Giftpflanze, Ranken',
      feat: ['Feuer entzündet hohes Gras und Bäume, Wasser löscht.', 'Hohes Gras versteckt: Geschosse gehen öfter daneben.', 'Bäume kippen um und treffen alle darunter.', 'Giftpflanze und Ranke greifen an, wer zu nah kommt.', 'Hinter den Wurzeln liegt eine Heilquelle (Feuer, Pflanze, Kampf oder Metall öffnet sie).'] },
    temple: { n: 'Tempelruine', em: '🗿', spaet: true, fall: true, view: BIG, feet: { p: [[48, 96], [168, 96], [216, 142], [216, 246], [168, 292], [48, 292], [0, 246], [0, 142]] },
      edge: { p: [[42, 84], [174, 84], [228, 136], [228, 252], [174, 304], [42, 304], [-12, 252], [-12, 136]] },
      obst: [o(56, 146, 7, 'pillar', 120, { topple: true }), o(160, 146, 7, 'pillar', 120, { topple: true }), o(56, 244, 7, 'pillar', 120, { topple: true }), o(160, 244, 7, 'pillar', 120, { topple: true }), o(108, 118, 8, 'statue', 180), o(108, 274, 8, 'statue', 180)],
      crumb: [{ x: 82, y: 170, r: 11 }, { x: 134, y: 170, r: 11 }, { x: 82, y: 222, r: 11 }, { x: 134, y: 222, r: 11 }],
      bubble: { x: 108, y: 194, ax: 58, ay: 40, r: 24, T: 26 },
      ev: ['quake'], wx: { p: 0.15, k: ['sandstorm', 'sun'] }, tags: 'Zeitblase, brüchiger Boden, kippende Säulen',
      feat: ['In der Zeitblase läuft alles halb so schnell.', 'Brüchige Platten brechen unter Gewicht ein.', 'Säulen kippen um, auch bei Erdbeben.'] },
    glacier: { n: 'Schneelandschaft', em: '❄️', fall: false, maze: true, kb: 1.35, view: KRATER, feet: SCHOLLEN.feet, rand: SCHOLLEN.rand, tritt: SCHOLLEN.tritt, levels: [], see: true, ufer: SCHOLLEN.ufer, zone: (x, y) => SCHOLLEN.land(x, y) ? { z: 0 } : { w: true, z: 0 },
      spots: [[[-12, 114], [44, 104], [88, 66], [130, 92], [178, 116]], [[228, 250], [172, 260], [128, 298], [86, 272], [38, 248]]],
      haz: [[88, 106], [128, 258]].map(([x, y]) => ({ k: 'lake', x, y, rx: 25, ry: 23, dps: 0.02, slow: true, st: 'ice', fix: true })),
      // Eiswälle: je drei Stücke stehen dicht an dicht und lassen sich einzeln zerschlagen. w = Richtung des Walls, v = Form
      obst: [...EISWALL.flatMap(L => [L, L.map(([x, y]) => [216 - x, 364 - y])]).flatMap((L, n) => L.map(([x, y], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(2, i + 1)]; return o(x, y, 7, 'eiswall', 90, { fix: true, w: (Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI) % Math.PI, v: ((n >> 1) * 3 + i) % 6 }); })),
        o(148, 146, 7, 'icecr', 70, { boom: 'ice' }), o(68, 218, 7, 'icecr', 70, { boom: 'ice' }), o(108, 306, 8, 'iceblk', 70, { loot: 'shield', selten: true }), o(108, 54, 9, 'icegate', 110, { secret: 'spring', only: ['fire', 'fighting', 'metal'] })],
      ev: ['icefall'], wx: { p: 0.2, k: ['blizzard', 'hail'] }, tags: 'zwei Eisschollen, Trittschollen, Eiswälle, zugefrorene Teiche',
      feat: ['Zwei Eisschollen treiben im Packeis. In der Mitte hängen sie zusammen, links und rechts führen Trittschollen außen herum.', 'Eiswälle geben Deckung und lassen sich Stück für Stück zerschlagen. Feuer schmilzt sie schneller.', 'Wer ins Meer gestoßen wird, schwimmt zurück und ist 2 s langsamer. Verbrennungen löscht das Wasser.', 'Rückstoß rutscht hier weiter.', 'Feuer schmilzt die Teiche, schwere Schläge brechen das Eis: kaltes Wasser bremst und schadet.', 'Frostkristalle zerspringen und frieren alle in der Nähe fest.', 'In einem Eisblock steckt etwas zum Einsammeln. Feuer, Kampf oder Metall öffnet die Eishöhle mit Heilquelle.', 'Eiszapfen fallen herab.'] },
    bridge: { n: 'Himmelsbrücke', em: '🌉', fall: true, view: WEIT, feet: { p: [[-42, 138], [258, 138], [258, 240], [-42, 240]] }, edge: { p: [[-58, 126], [274, 126], [274, 252], [-58, 252]] },
      obst: [o(48, 189, 6, 'lantern', 90, { boom: 'fire', small: true }), o(168, 189, 6, 'lantern', 90, { boom: 'fire', small: true }), o(-6, 160, 6, 'lantern', 90, { boom: 'fire', small: true }), o(222, 218, 6, 'lantern', 90, { boom: 'fire', small: true }), o(108, 154, 6, 'coil', 200)],
      crumb: [{ x: 18, y: 214, r: 11 }, { x: 78, y: 170, r: 11 }, { x: 108, y: 216, r: 11 }, { x: 138, y: 206, r: 11 }, { x: 198, y: 164, r: 11 }],
      ev: ['wind'], wx: { p: 0.15, k: ['storm', 'rain', 'fog'] }, tags: 'einstürzende Bohlen, Blitzableiter, Sturmböen',
      feat: ['Lockere Bohlen brechen unter Gewicht ein. Wer hindurchfällt, landet mit Schaden woanders.', 'Elektro lädt den Blitzableiter: Er trifft Gegner in der Nähe.', 'Böen schieben alle ein Stück, stoßen aber niemanden hinunter.', 'Laternen gehen in Flammen auf.', 'Wer über den Rand gestoßen wird, fällt.'] },
    graveyard: { n: 'Geisterfriedhof', em: '🪦', fall: false, view: BIG, feet: { p: [[16, 98], [170, 92], [230, 140], [229, 266], [128, 308], [24, 294], [-14, 232], [-14, 150]] },
      haz: [{ k: 'swamp', x: 170, y: 254, rx: 28, ry: 15, dps: 0.03, slow: true }],
      obst: [o(48, 142, 7, 'grave', 110, { ghost: true }), o(160, 134, 7, 'grave', 110, { ghost: true }), o(30, 246, 7, 'grave', 110, { ghost: true }), o(134, 212, 7, 'grave', 110, { ghost: true }), o(206, 208, 7, 'grave', 110, { ghost: true }), o(10, 176, 7, 'deadtree', 110, { topple: true }), o(194, 152, 7, 'deadtree', 110, { topple: true }), o(74, 268, 8, 'crypt', 110, { secret: 'loot', only: ['fairy', 'psychic', 'fighting', 'metal', 'fire'] })],
      ports: [{ a: [102, 122], b: [112, 288], c: 'ghost' }],
      ev: ['ghosts'], wx: { p: 0.2, k: ['fog', 'dark'] }, tags: 'Giftsumpf, Geisterportale, Geistergräber',
      feat: ['Feuer lässt das Sumpfgas explodieren, Eis friert den Sumpf ein.', 'Zerbrochene Gräber lassen einen Geist frei. Er jagt die Gegner dessen, der das Grab zerstört hat.', 'Zwei Geisterportale verbinden oben und unten.', 'In der Gruft liegt ein Schatz: Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Routen wie in den klassischen Spielen: Grasweg mit hohem Gras, Inselroute im Meer, Felsenhöhle
    route: { n: 'Grasweg', em: '🌾', fall: false, view: BIG, feet: { p: [[26, 52], [190, 52], [222, 92], [222, 262], [196, 300], [20, 300], [-6, 262], [-6, 92]] },
      grass: [{ x: 38, y: 256, rx: 32, ry: 16 }, { x: 180, y: 162, rx: 30, ry: 16 }, { x: 50, y: 108, rx: 28, ry: 14 }, { x: 166, y: 264, rx: 26, ry: 13 }, { x: 52, y: 206, rx: 26, ry: 13 }, { x: 158, y: 116, rx: 22, ry: 11 }, { x: 206, y: 226, rx: 20, ry: 12 }, { x: 20, y: 74, rx: 22, ry: 11 }], // hohes Gras: verdeckt die Karten unten
      obst: [o(108, 176, 7, 'berrybush', 80, { loot: 'berry' }), o(30, 182, 7, 'bush', 80), o(200, 218, 7, 'bush', 80, { loot: 'haste' }), o(166, 96, 7, 'bush', 80), o(84, 282, 7, 'berrybush', 80, { loot: 'berry' }), o(128, 72, 7, 'bush', 80), o(136, 232, 6, 'sign', 100), o(66, 150, 8, 'boulder', 200), o(12, 140, 8, 'tree', 130), o(196, 118, 9, 'crackwall', 110, { secret: 'loot', only: ['fighting', 'metal', 'dragon', 'normal'] })],
      ev: ['sunbeam', 'wind'], wx: { p: 0.1, k: ['rain', 'sun', 'storm', 'fog'] }, tags: 'hohes Gras, Beeren, versteckte Höhle',
      feat: ['Hohes Gras versteckt und brennt. Das Feuer springt auf Nachbarbüschel über.', 'Zerstörte Beerenbüsche lassen eine Beere fallen. Ein Pokémon sammelt sie ein, wenn es darüberläuft. Trägt es schon eine, isst es die neue sofort. In einem Busch steckt eine Salkabeere.', 'Die rissige Felswand verbirgt eine Höhle mit Schatz: Beeren, mit Glück auch Sonderbonbons oder ein Item (Kampf, Metall, Drache, Farblos).', 'Lichtstrahlen heilen, wer darin steht.'] },
    island: { n: 'Inselroute', em: '🏝️', fall: true, sea: true, view: BIG, feet: { p: [[30, 110], [118, 92], [190, 112], [224, 172], [214, 252], [158, 294], [60, 296], [2, 252], [-8, 180]] },
      haz: [{ k: 'shallow', x: 156, y: 250, rx: 26, ry: 13, dps: 0, slow: true }],
      obst: [o(22, 172, 7, 'palm', 110, { loot: 'berry' }), o(194, 210, 7, 'palm', 110, { loot: 'berry' }), o(40, 250, 7, 'palm', 110, { loot: 'berry' }), o(180, 136, 7, 'palm', 110, { loot: 'berry' }), o(92, 256, 7, 'rock', 160), o(124, 134, 7, 'rock', 160)],
      ev: ['tide', 'sunbeam'], wx: { p: 0.1, k: ['rain', 'sun', 'storm'] }, tags: 'Flut, Palmen, Teich',
      feat: ['Bei Flut steht der äußere Strand unter Wasser: Wer dort steht, wird langsamer.', 'Elektro setzt nasse Flächen unter Strom, Eis friert sie ein.', 'Zerstörte Palmen lassen eine Beere fallen. Ein Pokémon sammelt sie ein, wenn es darüberläuft.', 'Wer über den Rand gestoßen wird, versinkt im Meer. Wasser-Pokémon schwimmen einfach zurück an Land.'] },
    cave: { n: 'Felsenhöhle', em: '🦇', fall: false, view: KRATER, feet: { p: [[107, 88], [135, 90], [157, 95], [177, 104], [193, 116], [206, 130], [215, 148], [221, 168], [223, 194], [221, 220], [215, 240], [206, 258], [193, 272], [177, 284], [157, 293], [135, 298], [107, 300], [79, 298], [57, 293], [37, 284], [21, 272], [8, 258], [-1, 240], [-7, 220], [-9, 194], [-7, 168], [-1, 148], [8, 130], [21, 116], [37, 104], [57, 95], [79, 90]] },
      obst: [o(40, 160, 9, 'boulder', 230), o(170, 158, 9, 'boulder', 230), o(86, 268, 9, 'boulder', 230), o(18, 196, 6, 'boomcr', 80, { boom: 'electric' }), o(118, 124, 6, 'boomcr', 80, { boom: 'electric' }), o(204, 196, 6, 'boomcr', 80, { boom: 'electric' }), o(80, 186, 6, 'stalag', 90), o(134, 196, 8, 'magnet', 240), o(168, 121, 9, 'crackwall', 110, { secret: 'spring', only: ['fighting', 'metal', 'dragon'] })],
      ev: ['quake'], wx: { p: 0.1, k: ['dark'] }, tags: 'Sprengkristalle, Magnetfels, Steinschlag',
      feat: ['Sprengkristalle explodieren und zünden sich gegenseitig.', 'Elektro oder Metall lädt den Magnetfels: Er zieht alle an, Metall doppelt.', 'Hinter der rissigen Wand liegen heilende Kristalle.', 'Bei Erdbeben fallen Tropfsteine von der Decke.'] },
    dungeon: { n: 'Verlies', em: '🗝️', fall: false, view: { x: -42, y: -46, w: 300, h: 400 }, feet: { p: [[4, 106], [212, 106], [212, 292], [4, 292]] },
      haz: [{ k: 'spikes', x: 50, y: 236, rx: 18, ry: 11, dps: 0.05 }, { k: 'spikes', x: 166, y: 162, rx: 18, ry: 11, dps: 0.05 }],
      obst: [o(28, 122, 7, 'chest', 120, { loot: 'power' }), o(56, 122, 7, 'chest', 120, { loot: 'shield' }), o(198, 280, 6, 'barrel', 80, { boom: 'fire' }), o(18, 280, 6, 'barrel', 80, { boom: 'fire' }), o(204, 134, 6, 'barrel', 80, { boom: 'fire' }), o(178, 214, 7, 'mirror', 160, { mirror: true }), o(38, 184, 7, 'mirror', 160, { mirror: true }), o(176, 116, 9, 'cell', 110, { secret: 'loot', only: ['metal', 'fighting', 'electric'] })],
      crumb: [{ x: 88, y: 158, r: 12, door: true }, { x: 128, y: 246, r: 12, door: true }], sw: { x: 108, y: 206, act: 'arrows' },
      ev: ['arrows'], wx: { p: 0.1, k: ['dark'] }, tags: 'Stachelfallen, Falltüren, Schalter, Spiegel',
      feat: ['Wer auf den Schalter tritt, löst Pfeilfallen aus und fährt die Stacheln kurz ein.', 'Falltüren klappen unter Gewicht auf.', 'Pulverfässer explodieren. Feuer zündet sie sofort.', 'Spiegel werfen Angriffe zurück.', 'In Truhen und hinter der Zellentür liegen Schätze.'] },
    // Drei Ebenen als echte Pyramide (Maße: PYR). Hoch und hinunter nur über Treppen; wer über die Kante gestoßen wird, landet eine Ebene tiefer
    pyramid: { n: 'Stufenpyramide', em: '🛕', fall: false, view: { x: -57, y: -34, w: 330, h: 440 }, feet: { p: [[-26, 66], [242, 66], [252, 88], [252, 354], [238, 376], [-22, 376], [-36, 354], [-36, 88]] },
      levels: PYR.E, pyr: PYR, zone: pyrZone,
      stairs: [{ x0: 90, y0: 258, x1: 126, y1: 322, d: 's', lo: 0, hi: 1 }, { x0: 90, y0: 98, x1: 126, y1: 122, d: 'n', lo: 0, hi: 1 }, { x0: -12, y0: 172, x1: 20, y1: 200, d: 'w', lo: 0, hi: 1, sk: 42 }, { x0: 196, y0: 172, x1: 228, y1: 200, d: 'e', lo: 0, hi: 1, sk: 42 },
        { x0: 94, y0: 202, x1: 122, y1: 238, d: 's', lo: 1, hi: 2 }, { x0: 94, y0: 138, x1: 122, y1: 154, d: 'n', lo: 1, hi: 2 }],
      haz: [{ k: 'shallow', x: 230, y: 136, rx: 17, ry: 11, dps: 0, slow: true }],
      grass: [{ x: 10, y: 354, rx: 26, ry: 13 }, { x: 202, y: 84, rx: 26, ry: 12 }],
      obst: [o(108, 179, 8, 'wmachine', 0), o(34, 138, 6, 'pillar', 120, { topple: true }), o(182, 138, 6, 'pillar', 120, { topple: true }), o(34, 246, 6, 'pillar', 120, { topple: true }), o(182, 246, 6, 'pillar', 120, { topple: true }), o(-14, 148, 6, 'toxic', 80), o(210, 352, 5, 'vine', 70), o(-4, 90, 6, 'boomcr', 80, { boom: 'electric' })],
      ports: [{ a: [-18, 280], b: [234, 280], c: 'leaf' }], sw: { x: 156, y: 246, act: 'totem' },
      ev: ['quake'], wx: { p: 0.1, k: ['rain', 'sun', 'hail', 'storm'] }, tags: 'drei Ebenen mit Treppen, Wettermaschine',
      feat: ['Drei Ebenen: Boden, Terrasse, Altar. Hinauf geht es nur über Treppen.', 'Von oben 15 % mehr Schaden, von unten 10 % weniger.', 'Wer über die Kante gestoßen wird, fällt eine Ebene tiefer und nimmt Schaden.', 'Die Wettermaschine auf dem Altar: Feuer macht Sonne, Wasser Regen, Eis Hagel, Elektro Gewitter, 12 s lang. Das passende Element wird 15 % stärker.', 'Der Schalter weckt die Steinköpfe: Sie schießen auf die Gegner dessen, der draufsteht.', 'Dazu am Rand eine Ranke, eine Giftpflanze, ein Energiekristall und ein Blättertor.'] },
    // Leuchtpilzwald (v309): war die erste gemalte Arena (arena-hd.js)
    mycel: { n: 'Leuchtpilzwald', em: '🍄', fall: false, view: BIG, feet: { e: [108, 196, 116, 104] },
      grass: [{ x: 112, y: 110, rx: 24, ry: 11 }, { x: 188, y: 218, rx: 25, ry: 13 }, { x: 128, y: 284, rx: 25, ry: 11 }, { x: 28, y: 212, rx: 24, ry: 13 }],
      haz: [{ k: 'shallow', x: 158, y: 246, rx: 25, ry: 13, dps: 0, slow: true }, { k: 'shallow', x: 48, y: 144, rx: 22, ry: 11, dps: 0, slow: true }],
      obst: [o(84, 122, 7, 'gshroom', 100, { topple: true }), o(200, 178, 7, 'gshroom', 100, { topple: true }), o(16, 180, 7, 'gshroom', 100, { topple: true }), o(56, 276, 7, 'gshroom', 100, { topple: true }), o(180, 270, 7, 'gshroom', 100, { topple: true }),
        o(104, 156, 6, 'puff', 60, { boom: 'spore' }), o(164, 202, 6, 'puff', 60, { boom: 'spore' }), o(48, 234, 6, 'puff', 60, { boom: 'spore' }), o(112, 252, 6, 'puff', 60, { boom: 'spore' }),
        o(136, 130, 7, 'snapper', 90, { loot: 'heal' }), o(22, 250, 7, 'snapper', 90, { loot: 'heal' }), o(188, 138, 9, 'hollow', 110, { secret: 'loot', only: ['fairy', 'psychic', 'grass', 'fire'] })],
      pads: [{ x: 146, y: 168, r: 10 }, { x: 62, y: 192, r: 10 }, { x: 88, y: 280, r: 10 }], moon: [{ x: 108, y: 200, r: 23 }, { x: 78, y: 236, r: 23 }],
      ports: [{ a: [156, 112], b: [22, 156], c: 'fairy' }],
      ev: ['spores', 'wisps'], wx: { p: 0.1, k: ['rain', 'fog', 'dark'] }, tags: 'kippende Riesenpilze, Sprungpilze, Mondblumen',
      feat: ['Riesenpilze kippen um wie Bäume, treffen alle darunter und lassen eine Sporenwolke zurück, in der alle einschlafen (Pflanze nicht).', 'Sprungpilze schleudern dich im hohen Bogen zu deinem Gegner. Die Landung trifft alle Gegner daneben.', 'Boviste platzen und verwirren alle in der Nähe. Sie stecken sich gegenseitig an.', 'Schnappblumen beißen zu und schleudern weg. Zerstört lassen sie eine Heilbeere fallen.', 'Mondblumen heilen, solange sie blühen. Wasser und Pflanze öffnen sie sofort, Feuer lässt sie welken.', 'Leuchtfarn versteckt und brennt wie hohes Gras. Zwei Hexenringe verbinden zwei Stellen am Rand.', 'Im hohlen Baumstumpf liegt ein Schatz (Fee, Psycho, Pflanze oder Feuer öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.', 'Sporenregen lässt neue Boviste wachsen. Irrlichter geben Tempo und etwas Heilung.'] },
    // Ruinendorf (v444): Mauern in drei Stufen (ganz, rissig, Schutt), Häuser ohne Dach, Glockenturm, Dorfbrunnen. Keine Ereignisse. Grafik: arena-dorf.js
    ruins: { n: 'Ruinendorf', em: '🏚️', spaet: true, fall: false, maze: true, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { p: [[6, 92], [210, 92], [238, 122], [238, 318], [210, 346], [6, 346], [-22, 318], [-22, 122]] },
      houses: [{ x0: -12, y0: 100, x1: 62, y1: 160 }, { x0: 154, y0: 100, x1: 228, y1: 160 }, { x0: -16, y0: 237, x1: 54, y1: 298 }],
      grass: [{ x: 14, y: 184, rx: 26, ry: 12 }, { x: 212, y: 312, rx: 24, ry: 13 }, { x: 62, y: 327, rx: 27, ry: 12 }],
      obst: [...[[14, 102, 0, 'h', 1], [36, 102, 0, 'h', 2], [58, 102, 0, 'h', 0], [-12, 122, 0, 'v', 0], [64, 120, 0, 'v', 1], [158, 102, 1, 'h', 0], [180, 102, 1, 'h', 1], [202, 102, 1, 'h', 2], [228, 122, 1, 'v', 0], [152, 120, 1, 'v', 1], [-8, 239, 2, 'h', 2], [14, 239, 2, 'h', 1], [36, 239, 2, 'h', 0], [54, 256, 2, 'v', 0], [54, 273, 2, 'v', 1],
        [172, 262, -1, 'h', 0], [194, 262, -1, 'h', 3], [212, 277, -1, 'v', 0], [66, 192, -1, 'h', 3], [134, 160, -1, 'h', 3], [112, 292, -1, 'h', 0]].map(([x, y, h, d, v]) => o(x, y, 10, 'wall', 60, { h, d, v })),
        o(178, 206, 11, 'tower', 110, { topple: true }), o(108, 218, 10, 'well', 0, { low: true }), o(150, 316, 8, 'cart', 60), o(214, 184, 8, 'cart', 60)],
      ev: [], wx: { p: 0.1, k: ['rain', 'fog', 'sun'] }, tags: 'zerstörbare Mauern, Häuser, Glockenturm, Brunnen',
      feat: ['Mauern halten Laufende, Geschosse und Strahlen auf. Erst werden sie rissig, dann zerfallen sie zu Schutt. Über Schutt geht es nur langsam.', 'Schwere Schläge brechen Mauern schneller.', 'In den Häusern ohne Dach gehen Geschosse öfter daneben, je mehr Mauern noch stehen. Flächenangriffe treffen dort 20 % stärker.', 'Der Glockenturm kippt vom Angreifer weg und trifft alle darunter. Die Glocke betäubt alle in der Nähe, der Turm bleibt als Mauer liegen.', 'Der Dorfbrunnen: Wasser füllt ihn, dann heilt er. Finsternis verseucht ihn mit Gift, Elektro setzt ihn unter Strom.', 'Trockenes Gras und Holzkarren brennen.'] },
    // Eishöhle (v469): leicht eckige Höhle, Eissäulen in der Mitte, gefrorene Felsen. Alles Eis schmilzt unter Feuer schneller. Grafik: arena-eis.js
    icecave: { n: 'Eishöhle', em: '🧊', spaet: true, fall: false, maze: true, kb: 1.25, roof: true, view: { x: -36, y: -12, w: 288, h: 384 },
      feet: { p: [[20, 92], [86, 92], [108, 103], [130, 92], [196, 92], [232, 122], [236, 188], [222, 214], [236, 240], [232, 306], [198, 338], [136, 344], [80, 344], [18, 338], [-16, 306], [-20, 240], [-6, 214], [-20, 188], [-16, 122]] },
      // Aufbau: punktgespiegelt um die große Säule (108, 214), beide Teams haben gleich viel davon
      obst: [o(108, 214, 10, 'icepil', 200, { topple: true, fix: true, v: 2 }), ...[[66, 182, 0], [150, 174, 1], [150, 246, 0], [66, 254, 1]].map(([x, y, v]) => o(x, y, 8, 'icepil', 140, { topple: true, fix: true, v })),
        ...[[2, 214, 0], [214, 214, 1], [132, 106, 1], [84, 331, 0]].map(([x, y, v]) => o(x, y, 10, 'frock', 60, { fix: true, v })),
        ...[[31, 220, 0], [185, 208, 1], [161, 104, 1], [55, 332, 0], [180, 142, 0], [36, 286, 1]].map(([x, y, v]) => o(x, y, 8, 'icespk', 50, { v })),
        o(190, 106, 8, 'iceblk', 70, { loot: 'heal' }), o(26, 329, 8, 'iceblk', 70, { loot: 'heal' }), o(94, 146, 8, 'iceblk', 70, { loot: 'shield' }), o(122, 282, 8, 'iceblk', 70, { loot: 'power' }),
        o(42, 150, 6, 'icecr', 70, { boom: 'ice' }), o(174, 278, 6, 'icecr', 70, { boom: 'ice' }), o(60, 100, 9, 'icewin', 110, { secret: 'spring', only: ['fire', 'fighting', 'metal'] })],
      ports: [{ a: [6, 298], b: [210, 130], c: 'frost' }],
      ev: ['icefall', 'coldwave', 'sunbeam'], wx: { p: 0.1, k: ['fog', 'dark'] }, tags: 'Eissäulen, gefrorene Felsen, Kältewelle, Eisportale',
      feat: ['Auf dem blanken Eis rutscht man beim Rückstoß weiter.', 'Die fünf Eissäulen stehen immer da. Sie halten Angriffe auf, kippen um und treffen alle darunter. Zurück bleiben Eissplitter, die bremsen.', 'Feuer schmilzt Eis schneller. Eine geschmolzene Säule wird zur Pfütze: Elektro setzt sie unter Strom, Eis friert sie zu.', 'Gefrorene Felsen: Platzt der Eispanzer, schadet er allen daneben und friert sie 1 Sekunde ein. Der Fels darunter bleibt als Deckung stehen.', 'Wer in die Eiszacken gestoßen wird, verletzt sich.', 'In den Eisblöcken stecken Beeren. Frostkristalle zerspringen und frieren alle in der Nähe fest.', 'Kältewelle: Sie fegt quer durch die Höhle und trifft alle, die nicht hinter Eis oder Fels stehen. Eis-Pokémon macht sie nichts aus.', 'Schwere Schläge lösen Eiszapfen von der Decke.', 'Zwei Eisportale verbinden die Ecken.', 'Hinter dem rissigen Eisfenster fällt heilendes Licht herein (Feuer, Kampf oder Metall öffnet es).'] },
    // Schiffswrack (v472, größere Schiffe und weniger Hindernisse ab v664): ein Schiff liegt in zwei Hälften am Strand, beide Decks sind begehbar (Ebene 1). Links das Meer. Grafik: arena-strand.js
    // Beide Hälften liegen am oberen und unteren Rand der Fläche, damit die Mitte frei bleibt. Heckaufbau und Bugspitze ragen darüber hinaus und sind nur gemalt
    wreck: { n: 'Schiffswrack', em: '⚓', spaet: true, fall: false, maze: true, view: HOF, feet: { p: [[0, 100], [236, 100], [236, 188], [260, 196], [260, 404], [224, 436], [-12, 436], [-12, 348], [-36, 340], [-36, 132]] },
      levels: [{ x0: 84, y0: 100, x1: 236, y1: 164, z: 1, h: 24 }, { x0: -12, y0: 372, x1: 140, y1: 436, z: 1, h: 24 }], // Heck, Bug. Kanten im 8-px-Wegenetz (siehe Burghof)
      stairs: [{ x0: 60, y0: 108, x1: 84, y1: 156, d: 'w', lo: 0, hi: 1 }, { x0: 172, y0: 164, x1: 212, y1: 196, d: 's', lo: 0, hi: 1 }, { x0: 140, y0: 380, x1: 164, y1: 428, d: 'e', lo: 0, hi: 1 }, { x0: 12, y0: 340, x1: 52, y1: 372, d: 'n', lo: 0, hi: 1 }],
      start: [{ deck: [156, 136], sand: [112, 214, 12] }, { deck: [68, 400], sand: [112, 322, -12] }], // Fernkämpfer beginnen auf dem Deck ihrer Seite, Nahkämpfer auf dem Sand
      // Aufbau: punktgespiegelt um (112, 268), alles steht am Rand oder an der Bordwand. cargo: Frachtkisten, powder = Anteil mit Sprengladung
      powder: 0.4,
      obst: [...[[248, 214], [234, 226], [-24, 322], [-10, 310], [224, 116], [0, 420]].map(([x, y], i) => o(x, y, 7, 'cargo', 50, { v: i % 3 })),
        o(112, 128, 6, 'mast', 110, { topple: true, v: 0 }), o(112, 408, 6, 'mast', 110, { topple: true, v: 1 }), o(-24, 208, 6, 'barrel', 60, { boom: 'fire' }), o(248, 328, 6, 'barrel', 60, { boom: 'fire' }),
        o(240, 284, 10, 'boat', 70, { loot: 'heal' }), o(-16, 146, 9, 'rock', 180), o(240, 390, 9, 'rock', 180),
        o(120, 193, 8, 'cabin', 100, { secret: 'loot', only: ['fighting', 'metal', 'fire', 'normal'] }), o(112, 363, 7, 'chest', 90, { loot: 'mix' })],
      nets: [{ x: 24, y: 236, r: 13 }, { x: 200, y: 300, r: 13 }], crumb: [{ x: 142, y: 116, r: 10 }, { x: 82, y: 420, r: 10 }],
      grass: [{ x: 236, y: 252, rx: 20, ry: 10 }, { x: 214, y: 420, rx: 20, ry: 11 }],
      ev: ['surf', 'kraken', 'wind'], wx: { p: 0.1, k: ['rain', 'storm', 'sun', 'fog'] }, tags: 'begehbares Wrack, explosive Frachtkisten, Brandung, Krake',
      feat: ['Das Schiff ist in zwei Hälften gebrochen. Auf beide Decks führen je zwei Rampen. Fernkämpfer starten oben, Nahkämpfer auf dem Sand.', 'Von oben 15 % mehr Schaden, von unten 10 % weniger. Wer vom Deck gestoßen wird, nimmt Schaden und ist kurz betäubt.', 'Manche Frachtkisten sind mit Pulver geladen (rotes Flammenzeichen). Sie explodieren und bringen alle Kisten im Umkreis zum Platzen. In anderen Kisten stecken Beeren.', 'Masten kippen um und treffen alle darunter. Das Segel bleibt liegen und bremst.', 'Morsche Planken auf den Decks brechen unter Gewicht ein.', 'Fischernetze halten kurz fest. Feuer verbrennt sie.', 'Brandung: Eine große Welle schiebt alle den Strand hinauf und spült Beeren an. Auf den Decks und hinter Rumpf, Fels oder Kisten ist man sicher. Wasser-Pokémon macht sie nichts aus.', 'Krakenarme schlagen aus dem Meer auf die markierten Streifen.', 'In der Kapitänskajüte liegt ein Schatz (Kampf, Metall, Feuer oder Farblos bricht sie auf): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Windrose (v565): runde Warte auf dem Gipfel. Um den Kompass in der Mitte steht eine feste Ringmauer (RING) mit vier Durchgängen, außen läuft die Mauer durch. Grafik: arena-rose.js
    windrose: { n: 'Windrose', em: '🧭', spaet: true, fall: false, maze: true, view: { x: -60, y: 10, w: 336, h: 448 }, feet: { p: Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [108 + Math.cos(a) * 140, 236 + Math.sin(a) * 132]; }) },
      rose: { x: 108, y: 236 }, twist: { x: 108, y: 236, rx: 110, ry: 103 }, // Kompass, Bahn der Windhose
      // Aufbau: alles punktgespiegelt um die Mitte (108, 236)
      obst: [...RING, o(197, 151, 7, 'coil', 160), o(19, 321, 7, 'coil', 160), o(19, 151, 7, 'obel', 100, { topple: true, v: 0 }), o(197, 321, 7, 'obel', 100, { topple: true, v: 1 }), o(150, 121, 6, 'schale', 60, { boom: 'fire' }), o(66, 351, 6, 'schale', 60, { boom: 'fire' }),
        o(237, 236, 7, 'chest', 90, { loot: 'mix' }), o(-21, 236, 7, 'chest', 90, { loot: 'mix' }), o(228, 190, 9, 'gipfel', 180, { v: 0 }), o(-12, 282, 9, 'gipfel', 180, { v: 1 }),
        o(66, 121, 4, 'urne', 14, { loot: 'heal', low: true, v: 0 }), o(150, 351, 4, 'urne', 14, { loot: 'heal', low: true, v: 1 }), o(-9, 187, 4, 'urne', 14, { loot: 'haste', low: true, v: 1 }), o(225, 285, 4, 'urne', 14, { loot: 'haste', low: true, v: 0 }), o(148, 201, 4, 'urne', 14, { loot: 'power', low: true, v: 2 }), o(68, 271, 4, 'urne', 14, { loot: 'shield', low: true, v: 2 })],
      ev: ['twister', 'wind', 'sunbeam'], wx: { p: 0.15, k: ['storm', 'rain', 'fog'] }, tags: 'feste Ringmauer mit vier Durchgängen, Kompass, Windhose',
      feat: ['Um den Kompass steht eine feste Mauer. Sie hält Pokémon und Geschosse auf und geht nie kaputt. Hinein kommt man nur durch die vier Durchgänge.', 'Kompass: Wer 3 Sekunden allein (oder nur mit dem eigenen Team) darauf steht, bekommt Rückenwind: 4 Sekunden Tempo, Gegner in der Nähe werden weggeblasen.', 'Windhose: Sie läuft einmal außen um die Ringmauer und schleudert alle hoch, die sie erwischt. Drinnen am Kompass ist man sicher.', 'Blitzableiter schlagen bei Elektro auf Gegner in der Nähe zurück.', 'Wegsteine kippen um und treffen alle darunter. Feuerschalen explodieren.', 'In Urnen und Truhen stecken Beeren.'] },
    // Drachenhain (v566): bemooste Felskuppe im Nebel, Kirschbäume, in der Mitte ein steinerner Drache, der Feuerbälle spuckt. Grafik: arena-drache.js
    grove: { n: 'Drachenhain', em: '🐉', spaet: true, fall: true, maze: true, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { p: [[40, 92], [176, 92], [222, 126], [238, 180], [238, 250], [222, 304], [176, 338], [40, 338], [-6, 304], [-22, 250], [-22, 180], [-6, 126]] },
      // Aufbau: punktgespiegelt um den Drachen (108, 215), Felsen im Achteck wie auf der Vorlage des Nutzers. Am Rand entweder kein Platz oder genug zum Durchlaufen
      obst: [o(108, 215, 13, 'dragon', 0, { fix: true, low: true }),
        ...[[72, 134, 0], [144, 134, 1], [36, 174, 2], [180, 174, 0], [36, 256, 1], [180, 256, 2], [72, 296, 0], [144, 296, 1]].map(([x, y, v]) => o(x, y, 8, 'hstone', 200, { fix: true, v })),
        ...[[166, 107, 0], [50, 323, 1], [-6, 204, 1, 'heal'], [222, 226, 0, 'heal'], [12, 130, 0], [204, 300, 1]].map(([x, y, v, loot]) => o(x, y, 7, 'cherry', 90, { topple: true, fix: true, v, ...(loot ? { loot } : {}) })),
        o(108, 110, 6, 'slamp', 80, { boom: 'fire', small: true }), o(108, 320, 6, 'slamp', 80, { boom: 'fire', small: true }), o(16, 230, 6, 'slamp', 80, { boom: 'fire', small: true }), o(200, 200, 6, 'slamp', 80, { boom: 'fire', small: true }),
        o(56, 100, 9, 'dshrine', 110, { secret: 'loot', only: ['dragon', 'fire', 'fighting', 'metal'] })],
      grass: [{ x: 14, y: 286, rx: 22, ry: 11 }, { x: 202, y: 144, rx: 22, ry: 11 }, { x: 108, y: 276, rx: 22, ry: 10 }, { x: 108, y: 152, rx: 22, ry: 10 }],
      ev: ['petals', 'sunbeam'], wx: { p: 0.1, k: ['fog', 'rain', 'storm'] }, tags: 'steinerner Drache spuckt Feuerbälle, Kirschbäume',
      feat: ['In der Mitte erwacht alle paar Sekunden ein steinerner Drache und spuckt fünf Feuerbälle. Wo sie landen, zeigt vorher ein Warnkreis. Sie verbrennen und stoßen weg.', 'Feuer und Drache wecken ihn sofort: Dann spuckt er drei Feuerbälle nur auf die Gegner dessen, der ihn getroffen hat.', 'Wasser und Eis löschen sein Maul für 9 Sekunden.', 'Kirschbäume kippen um und treffen alle darunter. Feuer zündet sie an. In zwei Bäumen hängen Heilbeeren.', 'Moosige Felsen halten Angriffe auf.', 'Steinlaternen gehen in Flammen auf, hohes Gras versteckt und brennt.', 'Blütensturm: 6 Sekunden lang gehen Geschosse öfter daneben.', 'Im Drachenschrein liegt ein Schatz (Drache, Feuer, Kampf oder Metall öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.', 'Wer über den Rand gestoßen wird, stürzt in den Nebel.'] },
    // Kanto-Garten (v618): großer Garten am See mit drei Höhen (Wasser, Garten, Felsplateaus), drei Brücken zum runden Platz mit der Statue. Zäune und Mauern sind zerstörbar. Grafik: arena-kanto.js
    kanto: { n: 'Kanto-Garten', em: '🌸', spaet: true, fall: false, maze: true, warp: true, tief: true, view: { x: -96, y: -26, w: 408, h: 544 }, feet: { p: [[-76, 44], [204, 44], [292, 120], [292, 492], [-76, 492]] },
      levels: [], zone: gartenZone,
      stairs: [{ x0: -12, y0: 132, x1: 12, y1: 156, d: 'e', lo: 0, hi: 1 }, { x0: 196, y0: 180, x1: 220, y1: 204, d: 'w', lo: 0, hi: 1 }, { x0: -4, y0: 284, x1: 20, y1: 308, d: 'e', lo: 0, hi: 1 }, { x0: 76, y0: 436, x1: 100, y1: 460, d: 'e', lo: 0, hi: 1 }, { x0: 140, y0: 436, x1: 164, y1: 460, d: 'w', lo: 0, hi: 1 }, // Ufertreppen, unten die Furt durch den Bach
        { x0: 268, y0: 148, x1: 292, y1: 172, d: 'n', lo: 1, hi: 2 }, { x0: 268, y0: 236, x1: 292, y1: 260, d: 's', lo: 1, hi: 2 }, { x0: -60, y0: 284, x1: -36, y1: 308, d: 'n', lo: 1, hi: 2 }, { x0: -60, y0: 364, x1: -36, y1: 388, d: 's', lo: 1, hi: 2 }], // auf die Plateaus
      spots: [[[-40, 68], [-4, 68], [32, 68], [108, 64], [150, 68], [190, 64]], [[-40, 462], [-4, 462], [32, 462], [184, 462], [220, 462], [256, 462]]], // oben, unten
      haz: [{ k: 'shallow', x: 44, y: 180, rx: 44, ry: 42, dps: 0, slow: true, fix: true, in: imTeich(1), teich: 1 }, { k: 'shallow', x: 184, y: 190, rx: 26, ry: 60, dps: 0, slow: true, fix: true, in: imTeich(2), teich: 2 }, { k: 'shallow', x: 112, y: 340, rx: 46, ry: 74, dps: 0, slow: true, fix: true, in: imTeich(3), teich: 3 }],
      grass: [{ x: -10, y: 104, rx: 20, ry: 10 }, { x: -50, y: 246, rx: 22, ry: 11 }, { x: 34, y: 424, rx: 24, ry: 12 }, { x: 214, y: 408, rx: 24, ry: 12 }, { x: 246, y: 296, rx: 22, ry: 11 }],
      obst: [o(108, 226, 8, 'kstatue', 0, { low: true, fix: true }), ...gring,
        ...zaun(89, 126, 89, 180, 4), ...zaun(127, 126, 127, 180, 4), ...zaun(4, 225.5, 56, 225.5, 4), ...zaun(4, 254.5, 56, 254.5, 4), ...zaun(153, 254, 195, 304, 4), ...zaun(125, 278, 167, 328, 4), ...zaun(-61, 178, -61, 216, 3), ...zaun(-27, 178, -27, 216, 3), // Brücken
        ...zaun(171, 344, 180, 392, 4), ...zaun(20, 344, 56, 372, 3), // am Ufer
        ...gmauer(16, 98, 64, 98, 3), ...gmauer(150, 92, 182, 92, 2), ...gmauer(-32, 414, 16, 414, 3), ...gmauer(204, 432, 252, 432, 3), ...gmauer(222, 346, 270, 346, 3), ...gmauer(-72, 106, -40, 106, 2),
        ...[[-68, 152, 0, 'heal'], [204, 84, 1], [236, 146, 0], [226, 322, 1], [-2, 388, 0], [48, 398, 1], [282, 318, 0, 'heal'], [-26, 236, 1]].map(([x, y, v, loot]) => o(x, y, 7, 'cherry', 90, { topple: true, fix: true, v, ...(loot ? { loot } : {}) })),
        ...[[-34, 150, 0], [72, 82, 1], [230, 266, 2], [-66, 408, 1], [196, 380, 0], [62, 478, 2]].map(([x, y, v]) => o(x, y, 8, 'hstone', 200, { fix: true, v })),
        o(76, 118, 5, 'slamp', 80, { boom: 'fire', small: true }), o(140, 118, 5, 'slamp', 80, { boom: 'fire', small: true }), o(-14, 268, 5, 'slamp', 80, { boom: 'fire', small: true }), o(206, 316, 5, 'slamp', 80, { boom: 'fire', small: true }),
        o(270, 470, 9, 'dshrine', 110, { secret: 'loot', only: ['grass', 'fairy', 'water', 'fighting'] })],
      ports: [{ a: [-58, 58], b: [274, 376], c: 'cherry', fix: true }],
      ev: ['petals', 'sunbeam', 'wind'], wx: { p: 0.1, k: ['rain', 'fog', 'sun'] }, tags: 'große Karte, drei Höhen, zerstörbare Zäune und Mauern, Kirschblüten-Teleporter',
      feat: ['Drei Höhen: See, Garten und zwei Felsplateaus. Von oben 15 % mehr Schaden, von unten 10 % weniger.', 'Drei Brücken führen zum runden Platz mit der Fuchsstatue, ein Steg über den Graben und ein umgestürzter Baumstamm über den Bach.', 'Zäune und Mauern sind zerstörbar. Wer gegen einen Zaun gestoßen wird, beschädigt ihn. Ist er weg, geht es ins Wasser.', 'Wer in den See gestoßen wird, nimmt Schaden und ist kurz betäubt. Verbrennungen löscht das Wasser. Im Wasser läuft man langsamer, über Steintreppen geht es wieder hinauf.', 'Elektro setzt einen Teil des Sees unter Strom, Eis friert ihn ein.', 'Zwei Kirschblüten-Teleporter verbinden die Ecken links oben und rechts unten. Pokémon nutzen sie für lange Wege.', 'Kirschbäume kippen um und treffen alle darunter. In zwei Bäumen hängen heilende Beeren.', 'Steinlaternen gehen in Flammen auf, Farn versteckt und brennt.', 'Blütensturm: 6 Sekunden lang gehen Geschosse öfter daneben.', 'Am Steinaltar unter dem roten Torbogen liegt ein Schatz (Pflanze, Fee, Wasser oder Kampf öffnet ihn): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Herbstschlucht (Wunsch von Jan): zwei kurze Ufer, dazwischen ein reißender Strom, darüber zwei Hängebrücken mit Seilen. Alles punktgespiegelt um (108, 208). Grafik: arena-schlucht.js
    schlucht: { n: 'Herbstschlucht', em: '🍁', fall: false, maze: true, view: { x: -36, y: -4, w: 288, h: 384 }, feet: { p: [[-24, 88], [240, 88], [240, 328], [-24, 328]] }, levels: [], strom: STROM, zone: (x, y) => imStrom(x, y) ? { w: true, z: 0 } : { z: 0 },
      spots: [[[16, 104], [52, 112], [88, 102], [128, 102], [164, 112], [200, 104]], [[16, 298], [52, 290], [88, 300], [128, 300], [164, 290], [200, 298]]], // oben, unten
      obst: [...[[-10, 108, 0, 'heal'], [232, 112, 1], [108, 98, 2]].flatMap(([x, y, v, loot]) => [o(x, y, 7, 'maple', 90, { topple: true, fix: true, v, ...(loot ? { loot } : {}) }), o(216 - x, 416 - y, 7, 'maple', 90, { topple: true, fix: true, v: (v + 1) % 3, ...(loot ? { loot } : {}) })]),
        o(108, 148, 8, 'hstone', 200, { fix: true, v: 0 }), o(108, 268, 8, 'hstone', 200, { fix: true, v: 1 }),
        o(-2, 152, 5, 'slamp', 80, { boom: 'fire', small: true }), o(218, 264, 5, 'slamp', 80, { boom: 'fire', small: true }), o(218, 152, 5, 'slamp', 80, { boom: 'fire', small: true }), o(-2, 264, 5, 'slamp', 80, { boom: 'fire', small: true })],
      grass: [{ x: 172, y: 134, rx: 22, ry: 10 }, { x: 44, y: 282, rx: 22, ry: 10 }, { x: 60, y: 134, rx: 20, ry: 10 }, { x: 156, y: 282, rx: 20, ry: 10 }],
      ev: ['leaves', 'wind', 'sunbeam'], wx: { p: 0.1, k: ['rain', 'fog', 'storm'] }, tags: 'zwei Hängebrücken über einem reißenden Strom, Seile reißen und brennen',
      feat: ['Zwei Ufer, dazwischen ein reißender Strom. Hinüber geht es nur über die beiden Hängebrücken.', 'Wer in den Strom gestoßen wird, ist sofort K.o., auch Wasser-Pokémon.', 'Seile am Brückenrand fangen leichte Stöße ab. Wer mit voller Wucht dagegen kracht, reißt sie durch und stürzt.', 'Feuer verbrennt die Seile, die Flammen springen weiter. Auch andere Treffer zerreißen sie mit der Zeit. Wo sie fehlen, hält einen nichts mehr. Im nächsten Kampf hängen neue Seile.', 'Wasser und Eis löschen brennende Seile, Regen auch.', 'Ahornbäume kippen um und treffen alle darunter. Feuer zündet sie an. In zwei Bäumen hängen heilende Beeren.', 'Steinlaternen gehen in Flammen auf und stecken nahe Seile an.', 'Hohes Gras versteckt und brennt.', 'Laubsturm: 6 Sekunden lang gehen Geschosse öfter daneben.'] },
    // Rocket-Versteck: geheime Halle von Team Rocket mit Pfeilplatten und Klon-Tank. Alles punktgespiegelt um (108, 212). Eigene Regeln: Klasse Rocket. Grafik: arena-rocket.js
    // pfeile: d = Richtung, u = Richtung, solange die Pfeile umgekehrt sind · stopp: hier hält man an · duesen: Gasdüsen im Boden
    rocket: { n: 'Rocket-Versteck', em: '🚀', spaet: true, fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { p: [[12, 92], [204, 92], [230, 118], [230, 306], [204, 332], [12, 332], [-14, 306], [-14, 118]] },
      pfeile: [{ x: 56, y: 164, d: [1, 0], u: [0, 1] }, { x: 160, y: 164, d: [0, 1], u: [-1, 0] }, { x: 160, y: 260, d: [-1, 0], u: [0, -1] }, { x: 56, y: 260, d: [0, -1], u: [1, 0] }, { x: 4, y: 188, d: [1, 0], u: [0, 1] }, { x: 212, y: 236, d: [-1, 0], u: [0, -1] }],
      stopp: [{ x: 108, y: 164 }, { x: 108, y: 260 }, { x: 212, y: 188 }, { x: 4, y: 236 }],
      duesen: [[24, 142], [192, 282], [192, 142], [24, 282], [108, 116], [108, 308]],
      obst: [o(108, 212, 13, 'klontank', 260, { fix: true }),
        o(0, 152, 7, 'pult', 60, { boom: 'electric', small: true }), o(216, 272, 7, 'pult', 60, { boom: 'electric', small: true }), o(216, 152, 7, 'pult', 60, { boom: 'electric', small: true }), o(0, 272, 7, 'pult', 60, { boom: 'electric', small: true }),
        o(60, 116, 7, 'rkiste', 60, { loot: 'heal', v: 0 }), o(156, 308, 7, 'rkiste', 60, { loot: 'heal', v: 0 }), o(156, 116, 7, 'rkiste', 60, { loot: 'mix', v: 1 }), o(60, 308, 7, 'rkiste', 60, { loot: 'mix', v: 1 }),
        o(20, 112, 9, 'tresor', 110, { secret: 'loot', only: ['fighting', 'metal', 'electric', 'dark'] })],
      ev: ['laser', 'giftgas', 'kran'], wx: { p: 0.12, k: ['dark'] }, tags: 'Pfeilplatten, Klon-Tank, Sicherheitslaser',
      feat: ['Pfeilplatten: Wer darauf tritt oder gestoßen wird, dreht sich und rutscht bis zur nächsten Stopp-Platte, Wand oder Kiste. Wen er dabei rammt, der erleidet 5 % und fliegt zurück.', 'Elektro dreht 8 s lang alle Pfeile um, auch ein zerstörtes Steuerpult.', 'Klon-Tank in der Mitte: Zerbricht er, trifft eine Schockwelle alle in der Nähe (7 %, nicht Psycho). Danach heilt die Klonflüssigkeit am Boden, verlangsamt aber auch. Elektro setzt sie unter Strom.', 'Sicherheitslaser fegt durch die Halle: 6 % und gelähmt. Nur auf den grünen Streifen kommt man heil davon.', 'Giftgas strömt aus den Düsen im Boden. Feuer lässt die Wolken explodieren.', 'Der Kran lässt Kisten fallen. In allen Kisten liegen Beeren.', 'Den Tresor öffnen Kampf, Metall, Elektro oder Finsternis.', 'Elite-Pokémon, Schwebende und wer einen Schweren Ball trägt, rutschen nicht.'] },
    // Unterwasserruine: versunkener Rundplatz am Meeresgrund. Eine feste Luftkuppel steht über dem ganzen Platz, das Meer ist nur drumherum (Wunsch von Jan). Eigene Regeln: Klasse Riff. Grafik: arena-riff.js
    // quellen: Blasenquellen (Zeiten wie bei Geysiren)
    riff: { n: 'Unterwasserruine', em: '🔱', spaet: true, fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [108, 212, 112, 107] },
      quellen: [{ x: 18, y: 176, off: 0, T: 9 }, { x: 198, y: 248, off: 4.5, T: 9 }, { x: 176, y: 138, off: 2.2, T: 9 }, { x: 40, y: 286, off: 6.7, T: 9 }],
      obst: [o(50, 148, 7, 'pillar', 120, { topple: true, v: 0 }), o(166, 276, 7, 'pillar', 120, { topple: true, v: 1 }), o(150, 122, 7, 'pillar', 120, { topple: true, v: 1 }), o(66, 302, 7, 'pillar', 120, { topple: true, v: 0 }),
        o(6, 222, 7, 'koralle', 60, { v: 0 }), o(210, 202, 7, 'koralle', 60, { v: 1 }), o(86, 122, 6, 'koralle', 60, { v: 2, loot: 'heal' }), o(130, 302, 6, 'koralle', 60, { v: 2, loot: 'heal' }),
        o(22, 146, 4, 'pot', 14, { loot: 'mix', low: true, v: 0 }), o(194, 278, 4, 'pot', 14, { loot: 'mix', low: true, v: 0 }), o(196, 168, 4, 'pot', 14, { loot: 'haste', low: true, v: 1 }), o(20, 256, 4, 'pot', 14, { loot: 'haste', low: true, v: 1 }),
        o(108, 108, 9, 'siegeltor', 120, { fix: false, secret: 'loot', only: ['water', 'fighting', 'metal', 'psychic'] })],
      grass: [{ x: 62, y: 214, rx: 19, ry: 10 }, { x: 154, y: 210, rx: 19, ry: 10 }],
      ev: ['leck', 'sunbeam'], wx: { p: 0.12, k: ['dark'] }, tags: 'große Luftkuppel am Meeresgrund, federnde Wand, Wassereinbrüche',
      feat: ['Eine große Luftkuppel steht fest über dem ganzen Platz. Darin haben alle Luft, das Meer bleibt draußen.', 'Die Kuppelwand federt: Wer dagegen gestoßen wird, prallt ab und fliegt zurück.', 'Wassereinbruch: An drei Stellen schießt Wasser durch die Kuppel. Wer getroffen wird, erleidet 5 % und wird weggespült, nicht Wasser-Pokémon. Verbrennungen erlöschen.', 'Danach bleiben 12 s lang Pfützen. Elektro setzt sie unter Strom, Eis friert sie ein.', 'In der Mitte schwebt der Blaue Edelstein. Wasser-Attacken dort lassen es 8 s lang in der Kuppel regnen.', 'Blasenquellen am Boden: Wer darin steht, bekommt einen Projektilschild.', 'Säulen kippen um und treffen alle darunter. In Korallen und Amphoren liegen Beeren, Seegras versteckt.', 'Das versiegelte Tor öffnen Wasser, Kampf, Metall oder Psycho.'] },
    // ---- Hoenn (Wunsch von Jan): fünf eigene Orte. Regeln: Klassen Wueste, Baum, Moosbach, Flossbrunn, Quellen. Grafik: arena-wueste.js, arena-baumhausen.js, arena-moosbach.js, arena-flossbrunn.js, arena-quellen.js, gemeinsamer Maler arena-hoenn.js ----
    // Wüste mit Wunderturm: punktgespiegelt um (108, 216). trichter = Treibsand
    wueste: { n: 'Wüste am Wunderturm', em: '🏜️', fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [108, 216, 112, 110] }, trichter: [{ x: 44, y: 238, r: 24 }, { x: 172, y: 194, r: 24 }],
      obst: [o(46, 156, 9, 'sfels', 170, { fix: true, v: 0 }), o(170, 276, 9, 'sfels', 170, { fix: true, v: 0 }), o(176, 148, 8, 'sfels', 150, { fix: true, v: 1 }), o(40, 284, 8, 'sfels', 150, { fix: true, v: 1 }),
        o(12, 196, 6, 'kaktus', 60, { v: 0 }), o(204, 236, 6, 'kaktus', 60, { v: 0 }), o(74, 122, 6, 'kaktus', 60, { v: 1, loot: 'heal' }), o(142, 310, 6, 'kaktus', 60, { v: 1, loot: 'heal' }),
        o(202, 166, 6, 'fossil', 50, { loot: 'mix' }), o(14, 266, 6, 'fossil', 50, { loot: 'mix' }), o(146, 124, 4, 'pot', 14, { loot: 'haste', low: true }), o(70, 308, 4, 'pot', 14, { loot: 'haste', low: true }),
        o(108, 112, 9, 'ruinentor', 60, { fix: false, secret: 'loot', only: ['fighting', 'water', 'grass', 'metal'] })],
      ev: ['wunderturm', 'wind'], wx: { p: 0.2, k: ['sandstorm', 'sun'] }, tags: 'Treibsand, Kakteen, eine Luftspiegelung über den Dünen',
      feat: ['Über den Dünen flimmert der Wunderturm. Zeigt er sich ganz, gehen 8 Sekunden lang Geschosse öfter daneben. Dann zerfällt er und Sandsteinblöcke stürzen herab. Zwei Beeren bleiben zurück.', 'Treibsand zieht alle zur Mitte und bremst. Ganz innen tut er weh. Wasser macht ihn 8 Sekunden lang fest.', 'Wer gegen einen Kaktus gestoßen wird, verletzt sich.', 'In Fossilien, Krügen und blühenden Kakteen liegen Beeren.', 'Hinter dem Ruinentor liegt ein Schatz (Kampf, Wasser, Pflanze oder Metall öffnet es): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Baumhausen: große Plattform in den Baumkronen, punktgespiegelt um (108, 208). pads = Lianen
    baumhausen: { n: 'Baumhausen', em: '🌳', fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [108, 208, 110, 106] }, pads: [{ x: 30, y: 208, r: 9 }, { x: 186, y: 208, r: 9 }],
      obst: [o(34, 160, 6, 'wspiel', 0, { fix: true, low: true }), o(182, 256, 6, 'wspiel', 0, { fix: true, low: true }), o(62, 136, 8, 'rfass', 130, { fix: true, v: 0 }), o(154, 280, 8, 'rfass', 130, { fix: true, v: 1 }), o(166, 158, 8, 'rfass', 130, { fix: true, v: 1 }), o(50, 258, 8, 'rfass', 130, { fix: true, v: 0 }),
        o(148, 122, 6, 'rkelch', 36, {}), o(68, 294, 6, 'rkelch', 36, {}), o(202, 176, 7, 'beerbaum', 60, { loot: 'heal' }), o(14, 240, 7, 'beerbaum', 60, { loot: 'heal' }), o(84, 116, 5, 'korb', 24, { loot: 'mix', low: true }), o(132, 300, 5, 'korb', 24, { loot: 'mix', low: true }),
        o(108, 106, 9, 'geheimbasis', 120, { fix: false, secret: 'loot', only: ['grass', 'fire', 'fighting', 'psychic'] })],
      ev: ['platzregen', 'obstregen', 'wind'], wx: { p: 0.3, k: ['rain'] }, tags: 'Plattform hoch in den Baumkronen, Lianen, Windspiele',
      feat: ['Lianen schwingen dich im hohen Bogen zu deinem Gegner. Die Landung trifft alle Gegner daneben.', 'Windspiele: Wer sie mit einer Attacke trifft, löst eine Böe aus, die seine Gegner wegstößt.', 'Regenkelche sammeln Regenwasser. Zerbrechen sie, heilt die Pfütze 12 Sekunden lang alle, die darin stehen.', 'Aus Regenfässern läuft Wasser aus: Es bremst, Elektro setzt es unter Strom, Eis friert es ein.', 'Platzregen löscht Feuer und lässt Pfützen zurück. Früchteregen tut weh, lässt aber Beeren liegen.', 'In Körben und Beerenbäumen liegen Beeren.', 'In der Geheimbasis liegt ein Schatz (Pflanze, Feuer, Kampf oder Psycho öffnet sie): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Moosbach City: Startplatz der Rakete auf der Klippeninsel, punktgespiegelt um (108, 212)
    moosbach: { n: 'Moosbach City', em: '🚀', fall: false, view: { x: -36, y: -12, w: 288, h: 384 }, feet: { e: [108, 212, 110, 106] },
      obst: [o(16, 204, 7, 'msender', 0, { fix: true, low: true }), o(200, 220, 7, 'msender', 0, { fix: true, low: true }), o(82, 144, 9, 'mblock', 180, { fix: true, v: 0 }), o(134, 280, 9, 'mblock', 180, { fix: true, v: 0 }), o(178, 186, 8, 'mblock', 180, { fix: true, v: 1 }), o(38, 238, 8, 'mblock', 180, { fix: true, v: 1 }),
        o(164, 142, 7, 'mtank', 60, { boom: 'fire' }), o(52, 282, 7, 'mtank', 60, { boom: 'fire' }), o(44, 156, 7, 'mkiste', 60, { loot: 'mix' }), o(172, 268, 7, 'mkiste', 60, { loot: 'mix' }), o(136, 124, 5, 'mpflanze', 40, { loot: 'heal', low: true }), o(80, 300, 5, 'mpflanze', 40, { loot: 'heal', low: true }),
        o(108, 122, 9, 'mkapsel', 110, { fix: false, secret: 'loot', only: ['electric', 'metal', 'psychic', 'fighting'] })],
      ev: ['raketenstart', 'meteor'], wx: { p: 0.15, k: ['sun', 'storm'] }, tags: 'Raketenstart mit Druckwelle, Satellitenstrahl, Treibstofftanks',
      feat: ['Raketenstart: Nach einem Countdown hebt die Rakete ab. Die Druckwelle schiebt alle vom Starttisch weg, wer zu nah steht, verbrennt sich. Später landet sie wieder und bringt Beeren mit.', 'Eine Feuer-Attacke am Starttisch zündet die Rakete früher. Dann trifft sie nur die Gegner.', 'Sendeschüsseln: Elektro oder Metall ruft einen Strahl vom Satelliten auf den Gegner, der am weitesten weg steht.', 'Treibstofftanks explodieren, wenn sie zerbrechen.', 'In Frachtkisten und Pflanzkübeln liegen Beeren.', 'In der gelandeten Raumkapsel liegt ein Schatz (Elektro, Metall, Psycho oder Kampf öffnet sie): Beeren, mit Glück auch Sonderbonbons oder ein Item.'] },
    // Floßbrunn: fünf Flöße im Korallenmeer, punktgespiegelt um (108, 212)
    flossbrunn: { n: 'Floßbrunn', em: '🛶', fall: false, maze: true, view: { x: -36, y: -12, w: 288, h: 384 }, feet: rundum(108, 212, 134, 130), levels: [], see: true, ufer: flossUfer, zone: (x, y) => flossQ(x, y) > 0.985 ? { w: true, z: 0 } : { z: 0 },
      spots: [[[50, 136], [80, 124], [108, 137], [136, 124], [166, 136]], [[50, 284], [80, 296], [108, 282], [136, 296], [166, 284]]],
      obst: [o(62, 172, 8, 'fbreuse', 150, { fix: true, v: 0 }), o(154, 252, 8, 'fbreuse', 150, { fix: true, v: 0 }), o(156, 166, 8, 'fbreuse', 150, { fix: true, v: 1 }), o(60, 258, 8, 'fbreuse', 150, { fix: true, v: 1 }),
        o(22, 162, 7, 'fbfass', 110, {}), o(194, 262, 7, 'fbfass', 110, {}), o(190, 158, 7, 'fbkiste', 50, { loot: 'mix' }), o(26, 266, 7, 'fbkiste', 50, { loot: 'mix' }), o(16, 214, 6, 'fbtopf', 40, { loot: 'heal', low: true }), o(200, 210, 6, 'fbtopf', 40, { loot: 'heal', low: true }),
        o(108, 116, 9, 'fbtruhe', 110, { fix: false, secret: 'loot', only: ['water', 'grass', 'fighting', 'metal'] })],
      ev: ['wellengang', 'wind'], evGap: [17, 7], wx: { p: 0.25, k: ['rain', 'storm'] }, tags: 'schwankende Flöße, reißende Seile, Korallenmeer',
      feat: ['Fünf Flöße sind mit Seilen verbunden. Attacken neben den Knoten zerreißen sie. Sind alle Seile einer Seite gerissen, treibt das äußere Floß 12 Sekunden lang ab.', 'Dann klafft dort eine Lücke: Wer hindurch will, muss durchs Wasser und ist langsamer. Verbrennungen löscht es.', 'Wellengang: Zwei hohe Wellen lassen alles schwanken, werfen die Pokémon hin und her und zerren an den Seilen.', 'Wer ins Meer gestoßen wird, schwimmt zurück und ist 2 Sekunden langsamer.', 'Aus Wasserfässern läuft Wasser aus: Es bremst, Elektro setzt es unter Strom, Eis friert es ein.', 'In Kisten und Blumenkübeln liegen Beeren. In der Schatztruhe liegt mehr (Wasser, Pflanze, Kampf oder Metall öffnet sie): mit Glück auch Sonderbonbons oder ein Item.'] },
    // Heiße Quellen (Jans Wunsch: sehr eigene Form): neun runde Becken wie eine Blüte, punktgespiegelt um (108, 208)
    quellen: { n: 'Heiße Quellen', em: '♨️', fall: false, maze: true, view: { x: -36, y: -12, w: 288, h: 384 }, feet: rundum(108, 208, 122, 142), levels: [], see: true, ufer: beckenUfer, zone: (x, y) => becken(x, y)[0] > -1 ? { w: true, z: 0 } : { z: 0 },
      spots: [[[54, 126], [82, 118], [112, 102], [142, 126], [168, 138]], [[162, 282], [134, 288], [104, 304], [74, 280], [48, 270]]],
      obst: [o(48, 154, 8, 'qstein', 170, { fix: true, v: 0 }), o(168, 262, 8, 'qstein', 170, { fix: true, v: 0 }), o(170, 168, 8, 'qstein', 170, { fix: true, v: 1 }), o(46, 248, 8, 'qstein', 170, { fix: true, v: 1 }), o(14, 200, 7, 'qkristall', 50, { loot: 'heal' }), o(202, 216, 7, 'qkristall', 50, { loot: 'heal' }),
        o(128, 98, 5, 'qkrug', 14, { loot: 'mix', low: true }), o(88, 318, 5, 'qkrug', 14, { loot: 'mix', low: true }), o(104, 88, 8, 'qtruhe', 110, { fix: false, secret: 'loot', only: ['water', 'fire', 'fighting', 'metal'] })],
      ev: ['geysir', 'geysire', 'dampf'], evErst: 1.25, evGap: [18.75, 7.5] /* Jan, 01.01.2027: 20 % seltener, alle Abstände mal 1,25 */, wx: { p: 0.15, k: ['rain', 'sun'] }, tags: 'neun Becken wie eine Blüte, Geysir in der Mitte',
      feat: ['Türkise und grüne Becken sind angenehm warm: Wer darin steht, heilt langsam.', 'Goldene Becken sind zu heiß und tun weh, außer Feuer- und Wasser-Pokémon. Eis kühlt ein Becken 9 Sekunden lang ab, Feuer heizt ein warmes Becken 9 Sekunden lang auf.', 'In der Mitte bricht der große Geysir aus und schleudert alle hoch in die Luft, danach fallen sie herunter. Eine Wasser-Attacke dort löst ihn früher aus, dann trifft er nur die Gegner.', 'Elektro setzt das Becken unter Strom und trifft alle Gegner darin.', 'Kleine Geysire schießen überall hoch und werfen Pokémon ein Stück in die Luft. Dichter Dampf lässt Geschosse öfter danebengehen.', 'Wer über den Rand gestoßen wird, landet in den unteren Becken und ist 2 Sekunden langsamer.', 'In Kristallen und Krügen liegen Beeren. In der versinterten Truhe liegt ein Schatz (Wasser, Feuer, Kampf oder Metall öffnet sie).'] },
    // Alter Wachturm (Wunsch von Jan): ein sehr großer alter Turm in der Mitte, dahinter ein Bergsee, sodass hinter ihm niemand laufen kann. Statik, Steine und Einsturz: turm.js. Grafik: arena-turm.js
    turm: { n: 'Alter Wachturm', em: '🗼', spaet: true, fall: false, maze: true, view: WEIT, feet: { p: [[-40, 58], [256, 58], [256, 374], [-40, 374]] }, levels: [], see: true, turm: true, zone: (x, y) => TU.imSee(x, y) ? { w: true, z: 0 } : { z: 0 },
      spots: [[[-24, 78], [4, 64], [18, 88], [198, 88], [212, 64], [240, 78]], [[-20, 300], [6, 314], [36, 326], [180, 326], [210, 314], [236, 300]]], // oben, unten: gleich auf beide Seiten des Turms verteilt. Oben weit hinten, sonst gewinnt die untere Seite 55 bis 60 % (gemessen: See und Turm halten die oben auseinander)
      obst: [o(TU.CX, TU.RY, TU.RK, 'turm', 1, { fix: true, stop: true }),
        ...[[-31, 70, 0], [-32, 150, 1, 'heal']].flatMap(([x, y, v, loot]) => [o(x, y, 7, 'birke', 90, { topple: true, fix: true, v, ...(loot ? { loot } : {}) }), o(216 - x, y, 7, 'birke', 90, { topple: true, fix: true, v: v + 2, ...(loot ? { loot } : {}) })]),
        o(-2, 262, 9, 'tfels', 200, { fix: true, v: 0 }), o(218, 262, 9, 'tfels', 200, { fix: true, v: 1 })],
      grass: [{ x: -22, y: 236, rx: 18, ry: 10 }, { x: 238, y: 236, rx: 18, ry: 10 }, { x: 40, y: 340, rx: 22, ry: 10 }, { x: 176, y: 340, rx: 22, ry: 10 }],
      ev: ['wind', 'sunbeam'], wx: { p: 0.1, k: ['rain', 'fog'] }, tags: 'ein riesiger alter Turm, der nach und nach zerbricht und irgendwann einstürzt',
      feat: ['In der Mitte steht ein riesiger alter Wachturm, dahinter reicht ein Bergsee bis an den Wald. Die Wiese liegt wie ein U um beide herum, hinter dem Turm läuft niemand.', 'Der Turm hält Geschosse und Strahlen auf. Jeder spürbare Treffer schlägt sofort Steine aus der Mauer, genau an der Einschlagstelle. Sie fallen herunter, kullern weiter und tun weh.', 'Der Turm hält viele Treffer aus. Besonders starke Treffer schlagen viel mehr aus ihm heraus.', 'Der Turm repariert sich nicht. Schäden und Trümmer bleiben den ganzen Run, auch bei späteren Besuchen. Im Free for all ist er schon rissig und stürzt meist noch im selben Kampf ein.', 'Trägt die Mauer das Gewicht nicht mehr, wankt der Turm: Risse laufen hoch, unten platzen Steine heraus. Dann sackt er in sich zusammen und stürzt zur beschädigten Seite. Wer dort steht, erleidet 40 % der max. KP und wird weggeschleudert. Am Rand sind es 18 %.', 'Stürzt er in den See, trifft eine Welle alle am Ufer.', 'Danach steht nur noch der Stumpf. Geschosse fliegen darüber hinweg, große Mauerstücke bieten Deckung, und aus den Trümmern kommen zwei Beeren.', 'Wer in den See gestoßen wird, schwimmt ans Ufer zurück und ist 2 s langsamer. Verbrennungen löscht das Wasser.', 'Birken kippen um und treffen alle darunter. In zwei hängen heilende Beeren.', 'Hohes Gras versteckt und brennt.'] },
    // Burghof (v457): Hof in der Mitte, ringsum ein begehbarer Wehrgang. Grafik: arena-burghof.js
    castle: { n: 'Burghof', em: '🏰', spaet: true, fall: false, maze: true, view: HOF, feet: { p: [[-48, 66], [264, 66], [264, 410], [-48, 410]] }, levels: [], pit: { x0: -16, y0: 106, x1: 232, y1: 378, h: 22 }, // Kanten liegen mittig zwischen den Zellen des Wegenetzes (8 px ab der Ecke der Fläche), sonst laufen Pokémon an den Treppen fest
      stairs: [{ x0: 96, y0: 106, x1: 120, y1: 130, d: 's', lo: 0, hi: 1 }, { x0: -16, y0: 242, x1: 0, y1: 266, d: 'e', lo: 0, hi: 1 }, { x0: 216, y0: 242, x1: 232, y1: 266, d: 'w', lo: 0, hi: 1 }], // vorn keine Treppe: dort liegt das Burgtor
      // Aufbau (v461): Mitte frei, alles Wichtige gespiegelt um die Fahne (beide Teams haben gleich viel davon), Hohes am Rand, Niedriges innen
      obst: [o(108, 254, 5, 'flag', 0, { low: true }), o(-20, 196, 6, 'kettle', 60, { sx: 20, sy: 202 }), o(236, 312, 6, 'kettle', 60, { sx: 196, sy: 306 }), o(158, 101, 6, 'kettle', 60, { sx: 158, sy: 162 }), o(58, 384, 6, 'kettle', 60, { sx: 58, sy: 346 }),
        o(34, 140, 10, 'stall', 80, { loot: 'heal' }), o(179, 139, 8, 'rack', 70, { loot: 'power' }), o(212, 133, 8, 'armory', 90, { secret: 'loot', only: ['fighting', 'metal', 'fire', 'normal'] }), o(77, 138, 6, 'knight', 90, { topple: true }), o(139, 138, 6, 'knight', 90, { topple: true }),
        o(3, 169, 8, 'hay', 60), o(210, 350, 8, 'hay', 60), o(64, 188, 6, 'dummy', 50), o(148, 338, 6, 'dummy', 50), o(54, 222, 7, 'barr', 60), o(162, 286, 7, 'barr', 60), o(156, 214, 7, 'barr', 60), o(60, 294, 7, 'barr', 60),
        o(188, 200, 7, 'anvil', 0, { low: true }), o(28, 308, 9, 'well', 0, { low: true }), o(128, 178, 6, 'sacks', 50, { low: true }), o(38, 356, 6, 'sacks', 50, { low: true }), o(14, 230, 4, 'pot', 14, { loot: 'haste', low: true }), o(202, 278, 4, 'pot', 14, { loot: 'haste', low: true }), o(222, 224, 4, 'pot', 14, { low: true, v: 1 }), o(-6, 286, 4, 'pot', 14, { low: true, v: 1 }),
        o(214, 172, 6, 'barrel', 60, { boom: 'fire' }), o(-4, 340, 6, 'barrel', 60, { boom: 'fire' }), o(255, 356, 6, 'barrel', 60, { boom: 'fire' }), o(-39, 152, 6, 'barrel', 60, { boom: 'fire' }), o(172, 364, 7, 'crate', 60, { loot: 'heal' }), o(108, 364, 7, 'chest', 90, { loot: 'mix' }), o(244, 96, 6, 'crate', 60, { loot: 'shield' }), o(-20, 400, 6, 'crate', 60, { loot: 'shield' }),
        o(-37, 300, 5, 'bell', 0), o(253, 208, 5, 'bell', 0)],
      ev: ['siege', 'farrows', 'ram'], wx: { p: 0.1, k: ['rain', 'sun', 'storm'] }, tags: 'Wehrgang mit Treppen, Pechkessel, Brunnen, Schmiede, Belagerung',
      feat: ['Rings um den Hof läuft ein Wehrgang. Hinauf geht es über drei Treppen, hinten, links und rechts. Fernkämpfer starten oben, Nahkämpfer im Hof.', 'Von oben 15 % mehr Schaden, von unten 10 % weniger. Wer hinuntergestoßen wird, nimmt Schaden und ist kurz betäubt. Nach außen halten die Zinnen.', 'Zerbricht ein Pechkessel, läuft Pech in den Hof und bremst. Feuer zündet es an.', 'Burgfahne: Wer 3 Sekunden allein dort steht, bekommt mit seinem Team einen Schild.', 'Brunnen: Wasser füllt ihn, dann heilt er. Finsternis vergiftet ihn, Elektro setzt ihn unter Strom.', 'Amboss: Attacken oder Pokémon mit Feuer oder Metall lassen ihn 8 Sekunden glühen. Wer dann daneben steht, macht 20 % mehr Schaden.', 'Alarmglocke: Wer sie trifft, ruft die Bogenschützen der Burg auf seine Gegner.', 'Ritterstatuen kippen um und treffen alle darunter. Sperren aus Pfählen halten Geschosse auf.', 'Rüstkammer (vergittert, goldenes Schloss): Kampf, Metall, Feuer und Farblos brechen sie auf, darin liegt ein Schatz: Beeren, mit Glück auch Sonderbonbons oder ein Item. Beeren stecken auch in Kisten, Truhe, Krügen, Marktstand und Waffenständer.', 'Belagerung: Katapultsteine, Brandpfeile (zünden Heu, Holz und Pech an) und ein Rammbock am Burgtor: Er wirft alle auf der vorderen Mauer um, beim dritten Stoß fliegen Splitter in den Hof.'] }
  };
  // Stadion der Top 4 (Wunsch von Jan): nur für Kämpfe gegen die Top 4, darum nicht aufzählbar: nie ausgelost, nicht im Wegekreuz, nicht im Free for all. Grafik: arena-stadion.js
  // Je Mitglied ein eigener Boden: id = 'stadion-' + Schlüssel aus TOP4 (liga.js). deko = was an den vier Punkten steht, punktgespiegelt um (108, 212). Kein Wetter, keine Ereignisse
  // Was passiert, sobald alle vier Gegenstände zerstört sind (Ideen von Jan): [Titel, Erklärung]. Wen es trifft, steht in der Erklärung.
  const FINALE = {
    bruno: ['RING FREI!', 'Ein Boxring erscheint und schleudert alle Pokémon hinein. Wer gegen die Seile geschleudert wird, prallt ab und verliert 6 % KP'],
    herbaro: ['DER BODEN ERBLÜHT!', 'Der Boden glüht grün und heilt Herbaros Pokémon jede Sekunde um 1 %'], teresa: ['SANDSTURM AM BODEN!', 'Sand fegt über den Boden, alle Pokémon verlieren jede Sekunde 3 % KP (nicht Kampf und Metall)'],
    ignaz: ['DIE RISSE GLÜHEN!', 'Die Risse im Boden glühen, deine Pokémon verlieren jede Sekunde 1 % KP (nicht Feuer)'], lucian: ['DER BODEN SCHWEBT!', 'Bodenstücke schweben und heben deine Pokémon kurz in die Luft'],
    narcisse: ['STRUDEL!', 'Drei Strudel ziehen alle Pokémon an und verletzen sie (nicht Wasser)'], melanie: ['FINSTERNIS!', 'Nur ein großer Halbmond bleibt hell. Im Dunkeln haben Finsternis-Pokémon 20 % Ausweichchance'],
    poppy: ['DIE PLATTEN FAHREN!', 'Die Stahlplatten fahren nach links und rechts und nehmen alle Pokémon mit'], tara: ['FEENNEBEL!', 'Nebel zieht umher und verwirrt alle Pokémon (nicht Psycho und Fee)'],
    kahili: ['WIRBELWINDE!', 'Drei Wirbelwinde jagen langsam deine Pokémon'], antonia: ['DIE TOTEN ERWACHEN!', 'Antonias bis dahin besiegte Pokémon stehen einmal mit 30 % KP wieder auf'], levy: ['METEORSCHAUER!', 'Alle 2 Sekunden schlägt irgendwo ein Meteor ein und trifft alle in der Nähe'],
    willi: ['ZAUBERTRICK!', 'Alle 4 Sekunden tauscht eins deiner Pokémon den Platz mit einem von Willi und verliert dabei 5 % KP'],
    kamilla: ['SHOWTIME!', 'Alle 4 Sekunden lädt sich ein Laufsteg auf, mal längs, mal quer. Eine Sekunde später verlieren deine Pokémon darauf 5 % KP und sind 1 s gelähmt (nicht Elektro)'],
    frida: ['FROSTWELLEN!', 'Alle 4 Sekunden läuft eine Frostwelle über das Feld. Sie verlangsamt deine Pokémon und kostet sie 3 % KP (nicht Eis)'],
    cynthia: ['STERNENSTRAHL!', 'Ein Strahl trifft ein Pokémon von Cynthia, am liebsten Knakrack. Er betäubt es 0,5 s und macht es zum Elite-Pokémon: 4-fache KP, −10 % Abklingzeit, kein Rückstoß, Effekte 75 % kürzer. Sein Level bleibt gleich'], delion: ['FEUERRING!', 'Ein Ring aus Feuer zieht sich langsam zusammen. Deine Pokémon verlieren im Feuer und außerhalb jede Sekunde 3 % KP (nicht Feuer)'],
    troy: ['MEGA-STEIN!', 'Alle 3 Sekunden schießt eine zufällige der vier Säulen einen Lichtstrahl in die Mitte. Getroffene Pokémon von dir verlieren 3 % KP, Troys Pokémon erleiden danach 2 s lang 15 % weniger Schaden'],
    wassili: ['DAS WASSER STEIGT!', 'Das Becken läuft in 12 Sekunden voll. Je höher das Wasser steht, desto langsamer laufen alle Pokémon, am Ende um 40 % (nicht Wasser). Wasser-Attacken haben 30 % mehr Reichweite, Radius und Breite'], diantha: ['SPIEGELBILDER!', 'Aus zwei Spiegeln treten Kopien von Guardevoir und kämpfen mit. Sie haben 20 % der KP und verursachen 10 % des Schadens'],
    saverio: ['BIZARRORAUM!', 'Bizarroraum liegt auf dem ganzen Feld, bis zwei seiner vier Pokémon besiegt sind. Saverios langsame Pokémon laufen so schnell wie sonst flinke, deine flinken so langsam wie sonst schwere. Seine Abklingzeiten laufen 20 % schneller, deine 20 % langsamer']
  };
  const CHAMP_KO = 3; // Champion: so viele seiner Pokémon müssen besiegt sein, dann beginnt sein Effekt (Wunsch von Jan). Gegenstände gibt es dort keine
  const ELITE_LADEN = 1.4, ELITE_STUN = 0.5, feuerR = d => 128 - 60 * Math.max(0, Math.min(1, (d - 1) / 11)); // Sternenstrahl (Wunsch von Jan): lädt so lange, dann wird das Ziel zum Elite-Pokémon und ist kurz betäubt. Feuerring: Radius d Sekunden nach dem Auslösen
  // Mega-Stein (Wunsch von Jan): alle 3 s lädt der leuchtende Stein auf einem zufälligen der vier Ecktürme auf und schießt einen Strahl hinab in die Mitte, der wieder verschwindet. Linie wie im Bild, vom Stein bis zur Mitte. Schaden je Schuss, Schutz für Troys Pokémon
  const STRAHL_VON = [[-24, 21], [240, 21], [-24, 311], [240, 311]], STRAHL_B = 9, STRAHL_KP = 0.03, STRAHL_SCHUTZ = 0.85, STRAHL_TAKT = 3, STRAHL_LADEN = 1, STRAHL_DAUER = 1.3;
  const strahlTurm = (F, nr) => { const v = Math.sin((F.w0 + nr * 7.13) * 127.1) * 43758.5453; return Math.floor((v - Math.floor(v)) * 4); }; // welcher Turm schießt: aus dem Startwert, damit Bild und Regeln denselben nehmen
  const strahlPhase = (F, t) => { const e = Math.max(0, t - F.t0 - 0.4), u = e % STRAHL_TAKT, v = u - STRAHL_LADEN, nr = Math.floor(e / STRAHL_TAKT); return { nr, turm: strahlTurm(F, nr), laden: v < 0 ? u / STRAHL_LADEN : 0, weg: Math.max(0, Math.min(1, v / 0.18)), an: v >= 0 && v < STRAHL_DAUER ? Math.min(1, (STRAHL_DAUER - v) / 0.25) : 0, trifft: v >= 0.18 && v < STRAHL_DAUER - 0.1 }; };
  const imStrahl = (x, y, i) => { const [a, b] = STRAHL_VON[i], dx = 108 - a, dy = 212 - b, l = Math.hypot(dx, dy), u = ((x - a) * dx + (y - b) * dy) / l; return u > 0 && u < l + STRAHL_B && Math.abs((x - a) * dy - (y - b) * dx) / l < STRAHL_B; };
  // Wassili: Das Becken läuft in PEGEL_T Sekunden voll. pegel = 0 trocken … 1 voll, voll laufen alle außer Wasser-Pokémon um PEGEL_BREMSE langsamer
  const PEGEL_T = 12, PEGEL_BREMSE = 0.4, pegel = d => Math.max(0, Math.min(1, (d - 0.6) / PEGEL_T));
  // Diantha (Jan, 31.12.2026): zwei Kopien ihres Guardevoir treten aus den Spiegeln und kämpfen mit, 20 % der KP und 10 % des Schadens (Jan, zuerst 30 und 50 %). BILD_VOR: so lange dauert der Weg aus dem Spiegel
  const BILD_VOR = 0.9, KOPIE_HP = 0.2, KOPIE_DMG = 0.1;
  // Saverio (Jan, 01.01.2027): Bizarroraum auf dem ganzen Feld für sein Team, von Kampfbeginn an, bis die Hälfte seiner Pokémon besiegt ist, also RAUM_KO (F.ende). Bei den anderen Champions beginnt der Effekt erst dann. Abklingzeiten RAUM_ZEIT schneller oder langsamer (Jan: 20 %, halb so viel wie bei der Attacke Bizarroraum), ohne Schaden. Lauftempo umgekehrt (Rückzug 4 läuft wie Rückzug 0), aber kein Pokémon des Spielers wird dadurch schneller und keins von Saverio langsamer
  const RAUM_KO = 2, RAUM_ZEIT = 0.2, raumTempo = f => { const v = f.mspd || 20, q = (40 - v) / v; return f.team === 'p' ? Math.min(1, q) : Math.max(1, q); };
  const BAHN_V = 15, STRUDEL_R = 30, NEBEL_R = 34, WIND_R = 10, KOMET_R = 26, RING_X = 70, RING_Y = 64, SCHOLLE_R = 15, TRICK_T = 4, TRICK_KP = 0.05, FROST_T = 4, FROST_V = 70, FROST_KP = 0.03, STEG_T = 4, STEG_B = 20, STEG_KP = 0.05; // Willi: Takt und KP je Tausch · Frida: Takt, Tempo der Welle und KP
  const bahn = y => { const i = Math.floor((y - 85) / (254 / 6)); return i < 0 || i > 5 ? 0 : i % 2 ? 1 : -1; }; // Poppy: Laufrichtung der Platte
  const mondWinkel = t => 0.6 + t * 0.16, imMond = (x, y, t) => { const u = x - 108, v = (y - 212) / 0.85, a = mondWinkel(t); return Math.hypot(u, v) < 92 && Math.hypot(u - Math.cos(a) * 44, v - Math.sin(a) * 44) > 70; }; // Melanie: heller Halbmond
  const STADION = {
    herbaro: ['Wiesenstadion', '🌳', 'Bäume', 'Grüne Wiese. Die vier Bäume kippen um und treffen alle darunter, Feuer zündet sie an.'], teresa: ['Wüstenstadion', '🏜️', 'Sandsteinsäulen', 'Festgetretener Sand mit Säulen aus Sandstein.'],
    ignaz: ['Vulkanstadion', '🔥', 'Feuerschalen', 'Schwarzer Lavaboden mit glühenden Rissen und vier Feuerschalen.'], lucian: ['Psychostadion', '🔮', 'Kristalle', 'Große violette Steinplatten mit schwebenden Kristallen.'],
    bruno: ['Dojostadion', '🥊', 'Trainingspfähle', 'Holzboden wie im Dojo mit vier Trainingspfählen.'], narcisse: ['Wasserstadion', '🌊', 'Korallen', 'Flaches Wasser mit Sandufer, dazu vier Korallenfelsen.'],
    melanie: ['Nachtstadion', '🌙', 'Obelisken', 'Dunkler Boden im Mondlicht mit vier schwarzen Obelisken.'], poppy: ['Stahlstadion', '⚙️', 'Stahlpfeiler', 'Gebürsteter Stahl mit vier Stahlpfeilern.'],
    levy: ['Drachenstadion', '🐉', 'Drachenhörner', 'Steinschuppen mit Goldrand und vier Paar Drachenhörnern.'], tara: ['Feenstadion', '🧚', 'Riesenpilze', 'Rosa Blütenwiese mit vier Gruppen von Riesenpilzen.'],
    kahili: ['Gipfelstadion', '🪶', 'Marmorsäulen', 'Felsplateau hoch in den Bergen mit vier Marmorsäulen.'], antonia: ['Geisterstadion', '👻', 'Grabsteine', 'Nebliger Friedhofsrasen mit vier Grabsteinen.'],
    willi: ['Zauberstadion', '🎭', 'Zauberspiegel', 'Samtteppich mit goldenen Ranken wie auf einer Bühne, dazu vier Zauberspiegel.'],
    kamilla: ['Laufstegstadion', '💃', 'Neonsäulen', 'Schwarz glänzende Showbühne mit bunten Lichtbändern, dazu vier Neonsäulen.'],
    frida: ['Eisstadion', '❄️', 'Eiskristalle', 'Zugefrorener See mit Rissen und Schneerand, dazu vier Gruppen von Eiskristallen.']
  };
  for (const k in STADION) { const [n, em, was, boden] = STADION[k], baum = k === 'herbaro', fin = FINALE[k];
    Object.defineProperty(ARENAS, 'stadion-' + k, { value: { n, em, hd: true, stadion: k, fall: false, view: { x: -36, y: -4, w: 288, h: 384 }, feet: { p: [[14, 88], [202, 88], [212, 98], [212, 326], [202, 336], [14, 336], [4, 326], [4, 98]] },
      obst: [[32, 158], [184, 158], [32, 266], [184, 266]].map(([x, y], v) => o(x, y, 7, baum ? 'sbaum' : 'sdeko', 25, { fix: true, v, ...(baum ? { topple: true } : {}) })),
      tags: 'Stadion der Top 4', feat: ['Das Stadion der Top 4. Hier kämpfst du nur gegen sie.', boden, was + ' lassen sich zerstören und stehen im nächsten Kampf wieder.', ...(fin ? ['Sind alle vier zerstört: ' + fin[1] + '.'] : [])] } }); }
  // Champion-Stadion (Wunsch von Jan): größer und epischer als die Stadien der Top 4, nur für den Kampf gegen den Champion. Je Champion (liga.js) eigene Farben. Grafik: arena-champion.js
  // Wassili (Jan, 31.12.2026): sobald das Becken vollläuft, sind Wasser-Attacken aller Pokémon 30 % größer: Reichweite, Radius, Breite. w0: Hindernisse stoppen den Strahl wie bisher
  const FLUT_GR = 1.3, FLUT_DEF = new WeakMap(), flutDef = (d, weit) => { let e = FLUT_DEF.get(d); if (!e) { e = { ...d, flut: true, range: (d.range || weit) * FLUT_GR }; for (const k of ['w', 'r', 'sr', 'touch', 'jump']) if (typeof d[k] === 'number') e[k] = d[k] * FLUT_GR; if (d.w) e.w0 = d.w0 || d.w; FLUT_DEF.set(d, e); } return e; };
  const CHAMPION = { cynthia: 'Alter Sternentempel aus großen Steinen, in den Fugen leuchtet blaues Licht.', delion: 'Dunkler Vulkanstein mit glühenden Fugen, mittendrin ein gemeißelter Steinring.', troy: 'Sechseckige Basaltsäulen, zwischen denen grünes Licht leuchtet, mittendrin ein riesiger geschliffener Smaragd.', wassili: 'Bühne aus schimmernden Kacheln, die wie Schuppen liegen, mittendrin ein rundes Wasserbecken. Wasser fließt über die Treppen der Ränge.', diantha: 'Schlosssaal aus poliertem Marmor, mittendrin ein großes Fenster aus buntem Glas. Auf den vier Säulen stehen Spiegel.', saverio: 'Schachbrett aus violettem Stein, das sich wie in einem Strudel verdreht, mittendrin eine Uhr, die rückwärts läuft. Über den vier Säulen schweben Zylinder, um die Pokébälle kreisen.' };
  const rund = (cx, cy, a, b, r) => ({ p: [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([u, v, w]) => [0, 18, 36, 54, 72, 90].map(q => { const z = (w + q) * Math.PI / 180; return [cx + u * (a - r) + Math.cos(z) * r, cy + v * (b - r) + Math.sin(z) * r].map(n => Math.round(n * 10) / 10); })) });
  for (const k in CHAMPION) Object.defineProperty(ARENAS, 'stadion-' + k, { value: { n: 'Champion-Stadion', em: '👑', hd: true, stadion: k, champion: true, fall: false, view: { x: -78, y: -76, w: 372, h: 496 }, feet: rund(108, 212, 124, 136, 50),
    obst: [], tags: 'Stadion des Champions', feat: ['Das größte Stadion der Liga. Hier kämpfst du nur gegen den Champion.', CHAMPION[k], (k === 'saverio' ? 'Zu Beginn des Kampfes: ' : 'Sind drei Pokémon des Champions besiegt: ') + FINALE[k][1] + '.'] } });
  // Zugewachsener Weg (Wunsch von Jan): enger Hohlweg, den drei Mogelbäume versperren. Nur für diese Begegnung, darum nicht aufzählbar wie die Stadien. Grafik: arena-weg.js
  // Breite: Eine Karte ist 35 breit. Drei nebeneinander füllen den Weg von Böschung zu Böschung (Füße 60 … 156), darum 3 gegen 3. spots: oben die Sperre, unten das eigene Team
  const SPERRE = [[68, 150], [108, 150], [148, 150]];
  Object.defineProperty(ARENAS, 'weg', { value: { n: 'Zugewachsener Weg', em: '🌳', hd: true, fall: false, view: { x: -36, y: -4, w: 288, h: 384 }, feet: { p: [[62, 104], [154, 104], [160, 130], [160, 316], [154, 338], [62, 338], [56, 316], [56, 130]] },
    reihe: true, spots: [SPERRE, [[68, 290], [108, 290], [148, 290]]],
    obst: [o(57, 200, 7, 'berrybush', 70, { fix: true, loot: 'heal' }), o(159, 240, 7, 'berrybush', 70, { fix: true, loot: 'heal' }), o(158, 192, 8, 'boulder', 170, { fix: true }), o(58, 250, 8, 'boulder', 170, { fix: true })],
    tags: 'enger Weg zwischen steilen Böschungen', feat: ['Ein enger Weg zwischen steilen Böschungen. Drei Mogelbäume stehen quer darüber, außen herum kommt niemand.', 'In den beiden Beerenbüschen steckt je eine Beere.', 'Felsen am Wegrand halten Angriffe auf.'] } });
  // Beerenhain (Begegnung ab Stufe 200, Wunsch von Jan): nie ausgelost, nur für diese Begegnung (BEGEGNUNG in cardlocke.js). Vorn der Beerenbaum, dahinter die zwei Bäume, aus denen die Gegner fallen. Grafik: arena-hain.js
  // plaetze: Landeplätze der Gegner der Reihe nach · kronen: von wo sie fallen (links, rechts)
  Object.defineProperty(ARENAS, 'beerenhain', { value: { n: 'Beerenhain', em: '🫐', hd: true, fall: false, view: WEIT, feet: { e: [108, 226, 116, 114] }, kronen: [[40, 62], [176, 62]],
    plaetze: [[58, 158], [158, 158], [74, 200], [142, 200], [22, 178], [194, 178], [38, 214], [178, 214], [28, 146], [188, 146], [8, 208], [208, 208]],
    obst: [o(108, 172, 9, 'beerbaum', 0, { fix: true }), o(40, 112, 8, 'hainbaum', 0, { fix: true, v: 0 }), o(176, 112, 8, 'hainbaum', 0, { fix: true, v: 1 })], haz: [], grass: [],
    tags: 'Begegnung', feat: ['Eine Wiese mitten im Wald. Hierher kommst du nur, wenn du den Beerenbaum findest.'] } });
  // Trickhaus (Wunsch von Jan): Dojo mit drei Schiebetüren, nie ausgelost, nur für diese Begegnung (BEGEGNUNG in cardlocke.js). tueren: Mitte der drei Türen in der Rückwand. Grafik: arena-trick.js
  Object.defineProperty(ARENAS, 'trickhaus', { value: { n: 'Trickhaus', em: '🥋', hd: true, fall: false, view: { x: -36, y: -4, w: 288, h: 384 }, feet: { p: [[0, 122], [216, 122], [224, 130], [224, 340], [216, 348], [0, 348], [-8, 340], [-8, 130]] }, tueren: [30, 108, 186],
    obst: [o(30, 176, 7, 'dummy', 60, { fix: true }), o(186, 176, 7, 'dummy', 60, { fix: true }), o(30, 294, 7, 'dummy', 60, { fix: true }), o(186, 294, 7, 'dummy', 60, { fix: true })],
    tags: 'Begegnung', feat: ['Ein altes Dojo mit drei Türen in jedem Raum. Hierher kommst du nur, wenn du das Trickhaus findest.', 'Die vier Holzpuppen halten Angriffe auf, bis sie zerbrechen.'] } });
  // Groudon gegen Kyogre (Event in Hoenn): nie ausgelost, nur für diese Begegnung. Grafik: arena-urzeit.js, Regeln: urzeit.js
  Object.defineProperty(ARENAS, 'urzeit', { value: { n: 'Küste der Urzeit', em: '🌋', hd: true, fall: false, view: { x: -36, y: -4, w: 288, h: 384 }, feet: { e: [108, 220, 124, 122] }, obst: [], haz: [], grass: [],
    tags: 'Begegnung', feat: ['Links glühendes Land, rechts das Meer. Hierher kommst du nur, wenn Groudon und Kyogre streiten.'] } });
  // Versiegelte Kammern der drei Regis (Begegnung ab Hoenn, Wunsch von Jan): nie ausgelost. Derselbe Raum fürs Drücken und für den Kampf. Hinten die Statue, davor neun Felder im Boden. Grafik: arena-kammer.js
  const KAMMERN = { stein: ['Kammer aus Stein', '🪨'], eis: ['Kammer aus Eis', '🧊'], metall: ['Kammer aus Metall', '⚙️'] }, KAMMER_FELD = i => [108 + (i % 3 - 1) * 37, 206 + (Math.floor(i / 3) - 1) * 32];
  for (const a in KAMMERN) Object.defineProperty(ARENAS, 'kammer-' + a, { value: { n: KAMMERN[a][0], em: KAMMERN[a][1], hd: true, fall: false, view: { x: -36, y: -4, w: 288, h: 384 }, feet: { p: [[52, 158], [164, 158], [192, 176], [192, 306], [172, 324], [44, 324], [24, 306], [24, 176]] },
    spots: [[[72, 172], [108, 168], [144, 172]], [[44, 296], [76, 302], [108, 304], [140, 302], [172, 296]]], obst: [], haz: [], grass: [],
    tags: 'Begegnung', feat: ['Hier schläft ein uraltes Pokémon hinter neun Feldern im Boden.'] } });
  // Freie Stelle für eine Platte mit Muster (arena-kammer.js): möglichst weit am Rand, damit sie beim Kämpfen nicht stört, mit Abstand zu allem, was im Boden oder auf ihm steht. zahl: welche der guten Stellen
  const PLATZ = { wreck: [[40, 230], [190, 250]], quellen: [[90, 162], [126, 256]], schlucht: [[30, 292], [186, 124]] }; // Schiffswrack: mitten auf dem Strand statt im Wasser. Heiße Quellen: ganz in einem Becken. Schlucht: auf der Wiese statt auf der Brücke
  function plattenPlatz(id, zahl = 0) {
    const A = ARENAS[id], L = PLATZ[id] || (PLATZ[id] = (() => {
      const R = [], [cx, cy] = shapeCenter(A.feet), D = [], kreis = (x, y, r, f = 1) => D.push([x, y, r, f]);
      for (const q of A.obst || []) kreis(q.x, q.y, q.r + (q.kind === 'treasure' || q.secret ? 4 : 0)); for (const k of ['haz', 'grass', 'geys', 'crumb', 'pads', 'trichter', 'quellen', 'duesen', 'nets', 'stairs']) for (const q of Array.isArray(A[k]) ? A[k] : []) if (q.x != null) D.push([q.x, q.y, q.rx || q.r || 10, (q.ry || (q.r || 10) * 0.75) / (q.rx || q.r || 10)]);
      for (const p of A.ports || []) for (const q of [p.a, p.b]) if (q) Array.isArray(q) ? kreis(q[0], q[1], 11) : kreis(q.x, q.y, 11);
      const V = A.view, passt = (x, y) => [[0, 0], [17, 0], [-17, 0], [0, 14], [0, -14], [15, 12], [-15, 12], [15, -12], [-15, -12]].every(([p, q]) => inShape(A.feet, x + p, y + q) && !(A.zone && A.zone(x + p, y + q).w));
      for (let r = 17; r > 5 && !R.length; r -= 3) for (let x = V.x + 20; x < V.x + V.w - 20; x += 4) for (let y = V.y + 100; y < V.y + V.h - 84; y += 4) { if (!passt(x, y) || (A.obst || []).some(q => q.y > y - 6 && q.y < y + 58 && Math.abs(q.x - x) < q.r + (/palm|tree|baum|ahorn|maple|ginkgo/i.test(q.kind) ? 34 : 22))) continue; /* davor steht nichts Hohes, das sie verdeckt */ let d = 99; for (const [a, b, rr, f] of D) d = Math.min(d, Math.hypot(x - a, (y - b) / f) - rr); if (d >= r) R.push([x, y, Math.abs(x - cx) - Math.abs(y - cy) * 0.35 + Math.min(d, 24) * 0.6]); }
      R.sort((a, b) => b[2] - a[2]); const G = []; for (const q of R) if (G.length < 3 && q[2] > R[0][2] - 26 && G.every(p => Math.hypot(p[0] - q[0], p[1] - q[1]) > 40)) G.push(q); return G.map(q => [q[0], q[1]]);
    })()); return L.length ? L[zahl % L.length] : null;
  }
  // Wo die vier Gegenstände im Stadion stehen (Wunsch von Jan): jedes Mal woanders, aber immer als Quadrat oder Raute und nicht weit auseinander. Dieselbe Zahl = dieselben Plätze, damit sie vor und im Kampf gleich stehen
  function aufstellung(zahl) {
    let q = (zahl >>> 0) || 1; const r = () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const mx = 108 + (r() - 0.5) * 56, my = 212 + (r() - 0.5) * 60, n = v => Math.round(v * 10) / 10;
    if (r() < 0.5) { const a = 34 + r() * 12, b = a * 0.9; return [[-a, -b], [a, -b], [-a, b], [a, b]].map(([x, y]) => [n(mx + x), n(my + y)]); } // Quadrat
    const a = 48 + r() * 14, b = 46 + r() * 12; return [[0, -b], [a, 0], [-a, 0], [0, b]].map(([x, y]) => [n(mx + x), n(my + y)]); // Raute
  }
  Object.assign(ARENAS, JO.arenen(), FA.arenen(), AN.arenen());
  for (const id in ARENAS) ARENAS[id].hd = true; // alle Arenen sind weich gemalt (seit v317), auch Kreise, Linien und Funken im Kampf
  ARENAS.grove.edge = growShape(ARENAS.grove.feet, 10); // Drachenhain: dahinter bricht der Fels ab
  ARENAS.island.edge = growShape(ARENAS.island.feet, 9); // Inselroute: am nassen Sandrand geht's ins Meer
  ARENAS.island.swim = growShape(ARENAS.island.feet, 17); // so weit treiben Wasser-Pokémon höchstens hinaus, dann schwimmen sie zurück (sie gehen nicht unter)
  const FLUT_W = 14; // so weit läuft die Flut den Strand hinauf (bis v636: 32)

  // ---- Werte ----
  const FLAME = new Set(['tree', 'pine', 'palm', 'bush', 'berrybush', 'toxic', 'vine', 'deadtree', 'rootgate', 'barrel', 'sign', 'crate', 'gshroom', 'puff', 'snapper', 'hollow', 'cart', 'hay', 'dummy', 'rack', 'stall', 'barr', 'cargo', 'ribs', 'mast', 'boat', 'cherry', 'zaun', 'maple', 'sbaum', 'beerbaum', 'korb', 'fbkiste', 'fbreuse', 'fkiste', 'fkarre', ...AN.FLAMME]);
  const MAUER = new Set(['wall', 'tower', 'twall']); // Ruinendorf: gemauert, schwere Schläge brechen sie schneller, zurück bleibt Schutt
  const ZIER = new Set(['zaun', 'gmauer', 'gring']); // Kanto-Garten: Zäune und Mauern, ohne Schutt, der bremst
  const HOUSE_HIDE = 0.1, HOUSE_AREA = 1.2, WELL_R = 32, BELL_R = 40, BELL_STUN = 1, RUB_R = 11; // Haus: je stehender Mauer 10 % (höchstens 30 %), dass Geschosse danebengehen; Flächen +20 %
  const WEATHER = { // Wetter (v198): steht schon zu Beginn des Kampfes fest und bleibt bis zum Ende. Je Arena wx = { p: Chance, k: mögliches Wetter }, ohne wx nie Wetter (Steinring)
    // em Zeichen, d Wirkung (Anzeige), stärkeres / schwächeres Element, Reichweite, Tempo, Schaden pro Sekunde
    sun: { em: '☀️', l: 'Sonne', d: 'Feuer +15 %, Wasser −15 %', n: 'SONNENSCHEIN', up: 'fire', down: 'water' }, rain: { em: '🌧️', l: 'Regen', d: 'Wasser +15 %, Feuer −15 %, löscht Brände', n: 'REGEN', up: 'water', down: 'fire' }, hail: { em: '🧊', l: 'Hagel', d: 'Eis +15 %', n: 'HAGEL', up: 'ice' }, storm: { em: '⛈️', l: 'Gewitter', d: 'Elektro +15 %, Blitze schlagen ein', n: 'GEWITTER', up: 'electric' },
    sandstorm: { em: '🏜️', l: 'Sandsturm', d: 'Reichweite −25 %, 1 % Schaden pro Sekunde (nicht Kampf und Metall)', n: 'SANDSTURM', rng: 0.75, dps: 0.01, imm: ['fighting', 'metal'] }, blizzard: { em: '🌨️', l: 'Schneesturm', d: 'Eis +15 %, Reichweite −15 %, Tempo −10 %, 1 % Schaden pro Sekunde (nicht Eis)', n: 'SCHNEESTURM', up: 'ice', rng: 0.85, spd: 0.9, dps: 0.01, imm: ['ice'] },
    fog: { em: '🌫️', l: 'Nebel', d: 'Reichweite −20 %', n: 'NEBEL', rng: 0.8 }, dark: { em: '🌑', l: 'Dunkelheit', d: 'Reichweite −25 %', n: 'DUNKELHEIT', rng: 0.75 }
  };
  const EV_NAME = { meteor: 'METEORITEN!', icefall: 'EISZAPFEN!', quake: 'ERDBEBEN!', arrows: 'PFEILFALLE!', tide: 'FLUT!', sunbeam: 'LICHTSTRAHL', ghosts: 'GEISTERSTUNDE', wind: 'STURMBÖE', spores: 'SPORENREGEN!', wisps: 'IRRLICHTER', siege: 'KATAPULTE!', farrows: 'BRANDPFEILE!', ram: 'RAMMBOCK!', coldwave: 'KÄLTEWELLE!', surf: 'BRANDUNG!', kraken: 'KRAKENARME!', twister: 'WINDHOSE!', petals: 'BLÜTENSTURM', leaves: 'LAUBSTURM', drake: 'DRACHENFEUER!', laser: 'SICHERHEITSLASER!', giftgas: 'GIFTGAS!', kran: 'KISTEN VON OBEN!', leck: 'WASSEREINBRUCH!', wunderturm: 'DER WUNDERTURM!', platzregen: 'PLATZREGEN!', obstregen: 'FRÜCHTEREGEN!', raketenstart: 'RAKETENSTART!', wellengang: 'WELLENGANG!', geysir: 'DER GEYSIR BRICHT AUS!', geysire: 'GEYSIRE!', dampf: 'DICHTER DAMPF' };
  Object.assign(EV_NAME, JO.TITEL, FA.TITEL, AN.TITEL);
  const FLAG_R = 28, FLAG_T = 3, ANVIL_R = 26, ANVIL_DUR = 8, BELL_CD = 14; // Burghof: Umkreis der Fahne, so lange muss ein Team dort allein stehen
  // Eishöhle: Kältewelle (Vorwarnung, Dauer, Weg von Rand zu Rand), Schutz hinter allem, was hoch genug ist; Splitter, Pfütze, Pause zwischen gelösten Eiszapfen
  const EIS = new Set(['icepil', 'icespk', 'iceblk', 'frock', 'icewin', 'eiswall']), WAVE_WARN = 1.6, WAVE_DUR = 1.9, SHIELD_L = 44, POOL_T = 12, ROOF_CD = 5;
  const waveX = (w, t) => { const q = (t - w.t0 - WAVE_WARN) / WAVE_DUR; return w.dir > 0 ? -46 + q * 308 : 262 - q * 308; };
  const lee = (o, dir) => o.hp > 0 && o.kind !== 'icecr' && o.kind !== 'icewin' ? { x: o.x + dir * (o.r + 15), y: o.y } : null; // geschützte Stelle hinter einem Hindernis
  // Schiffswrack: Reichweite der Sprengkisten; Brandung zieht sich erst zurück, läuft dann bis SURF_X auf und wieder ab; Krakenarm (Vorwarnung)
  const CARGO_R = 25, SURF_WARN = 1.6, SURF_RUN = 1.5, SURF_HOLD = 0.3, SURF_BACK = 2.2, SURF_X = 186, SURF_0 = -44, ARM_WARN = 1.3;
  const surfX = (w, t) => { const q = t - w.t0; if (q < SURF_WARN) return SURF_0 - 16 * Math.sin(Math.min(1, q / SURF_WARN) * Math.PI / 2); const a = (q - SURF_WARN) / SURF_RUN; if (a < 1) return SURF_0 - 16 + (SURF_X - SURF_0 + 16) * (1 - (1 - a) * (1 - a)); const b = (q - SURF_WARN - SURF_RUN - SURF_HOLD) / SURF_BACK; return b <= 0 ? SURF_X : SURF_X + (SURF_0 - SURF_X) * Math.min(1, b * b); };
  // Windrose: Windhose (Vorwarnung, Dauer einer Runde, Umkreis), Pause des Kompasses nach dem Rückenwind
  const TW_WARN = 1.5, TW_RUN = 6.4, TW_R = 17, ROSE_CD = 9;
  const twistAt = (A, w, t) => { const q = Math.max(0, Math.min(1, (t - w.t0 - TW_WARN) / TW_RUN)), a = w.a + w.dir * q * Math.PI * 2; return { x: A.twist.x + Math.cos(a) * A.twist.rx, y: A.twist.y + Math.sin(a) * A.twist.ry, q, a }; };
  // Drachenhain: Zeit bis zum ersten Feuer und Pause (je mit Zufall), Ausholen, Flugzeit eines Feuerballs, Abstand dazwischen, Pause nach einem Treffer mit Feuer oder Drache, gelöschtes Maul, Blütensturm
  const DR_FIRST = [3.5, 2], DR_GAP = [8.5, 3], DR_ROAR = 0.8, DR_FLY = 1, DR_STEP = 0.28, DR_CD = 14, DR_WET = 9, DR_R = 19, PETAL_DUR = 6;
  // Herbstschlucht: Seile. KP je Stück, ab dieser Wucht (Weg des Stoßes in Pixeln) reißt es sofort, Brenndauer, so viel nehmen Treffer mit
  const SEIL_N = 4, SEIL_HP = 90, SEIL_HALT = 22, SEIL_BRAND = 2.4, SEIL_TREFFER = 8;
  const WX_UP = 1.15, WX_DOWN = 0.85, HIGH = 1.15, LOW = 0.9;
  const EV_FIRST = [5, 4], EV_GAP = [10, 6], GUST = 10, GUST_DUR = 3.2, MACHINE_DUR = 12;

  // ---- reine Zeitfunktionen (Bewegung hängt nur von t ab, läuft also auch im Leerlauf) ----
  const slabAt = (s, t) => { const q = (1 - Math.cos(t / s.T * Math.PI * 2)) / 2; return { x: s.x0 + (s.x1 - s.x0) * q, y: s.y, rx: s.rx, ry: s.ry, vx: (s.x1 - s.x0) / 2 * Math.sin(t / s.T * Math.PI * 2) * Math.PI * 2 / s.T }; };
  const bubbleAt = (b, t) => ({ x: b.x + Math.cos(t / b.T * Math.PI * 2) * b.ax, y: b.y + Math.sin(t / b.T * Math.PI * 2) * b.ay, r: b.r });
  const GEY_WARN = 1.3, GEY_UP = 0.9; // Geysir: 1,3 s Blubbern, 0,9 s Ausbruch
  const geyAt = (g, t) => { const p = (t + g.off) % g.T, up = g.T - GEY_UP, w = up - GEY_WARN; return p >= up ? { st: 'up', q: (p - up) / GEY_UP, n: Math.floor((t + g.off) / g.T) } : p >= w ? { st: 'warn', q: (p - w) / GEY_WARN } : { st: 'idle', q: 0 }; };

  const HOP = 0.75, PAD_CD = 2.5, WISP_DUR = 9; // Sprungpilz: Flugzeit und Pause, Irrlichter: Dauer
  const wispAt = (w, t) => { const a = w.ph + (t - w.t0) * w.v; return { x: w.x + Math.cos(a) * w.rx + Math.sin(a * 2.3 + w.ph) * 9, y: w.y + Math.sin(a * 1.4) * w.ry }; }; // Irrlicht: Bahn hängt nur von der Zeit ab

  // ---- Ebenen: wohin gehört ein Punkt? ----
  // Ergebnis: {w: true} = Mauer · {s: Treppe} · {z: Ebene}
  function cellAt(A, x, y) {
    for (const s of A.stairs || []) if (x >= s.x0 && x <= s.x1) { const v = s.sk ? y - s.sk * (s.d === 'w' ? s.x1 - x : x - s.x0) / (s.x1 - s.x0) : y; if (v >= s.y0 && v <= s.y1) return { s, z: s.lo + 0.5 }; }
    if (A.zone) return A.zone(x, y);
    if (A.pit) { const p = A.pit; return x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1 ? y < p.y0 + p.h ? { w: true, z: 0, l: { y1: p.y0, h: p.h } } : { z: 0 } : { z: 1 }; }
    for (let i = (A.levels || []).length - 1; i >= 0; i--) { const l = A.levels[i]; if (x >= l.x0 && x <= l.x1 && y >= l.y0) { if (y <= l.y1) return { z: l.z }; if (y <= l.y1 + l.h) return { w: true, z: l.z - 1, l }; } }
    return { z: 0 };
  }
  // unteres / oberes Ende einer Treppe: von dort darf man sie betreten oder verlassen
  const atLow = (s, x, y) => s.d === 's' ? y >= s.y1 - 5 : s.d === 'n' ? y <= s.y0 + 5 : s.d === 'w' ? x <= s.x0 + 5 : x >= s.x1 - 5;
  const atTop = (s, x, y) => s.d === 's' ? y <= s.y0 + 4 : s.d === 'n' ? y >= s.y1 - 4 : s.d === 'w' ? x >= s.x1 - 4 : x <= s.x0 + 4;
  function canStep(A, x0, y0, x1, y1) {
    const a = cellAt(A, x0, y0), b = cellAt(A, x1, y1);
    if (b.w) return false; if (a.w) return true;
    if (a.s && b.s) return a.s === b.s;
    if (!a.s && !b.s) return a.z === b.z;
    const s = a.s || b.s;
    const z = a.s ? b.z : a.z, x = a.s ? x1 : x0, y = a.s ? y1 : y0;
    return z === s.lo ? atLow(s, x, y) : z === s.hi ? atTop(s, x, y) : false;
  }
  function lineWalk(A, x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)); let px = x0, py = y0; for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (!canStep(A, px, py, x, y)) return false; px = x; py = y; } return true; }
  // Wegenetz: Raster aus 8-px-Zellen, Abstand per Breitensuche, je Zielzelle einmal gerechnet
  const G = 8;
  function navOf(A) {
    if (A._nav) return A._nav;
    const xs = A.feet.p.map(q => q[0]), ys = A.feet.p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.ceil((Math.max(...xs) - x0) / G), h = Math.ceil((Math.max(...ys) - y0) / G), ctr = i => [x0 + (i % w + 0.5) * G, y0 + (Math.floor(i / w) + 0.5) * G];
    const ok = new Uint8Array(w * h), nb = [];
    for (let i = 0; i < w * h; i++) { const [x, y] = ctr(i); ok[i] = inShape(A.feet, x, y) && !cellAt(A, x, y).w ? 1 : 0; }
    for (let i = 0; i < w * h; i++) {
      const L = []; nb.push(L); if (!ok[i]) continue; const [x, y] = ctr(i), cx = i % w, cy = Math.floor(i / w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (ok[j] && lineWalk(A, x, y, ...ctr(j)) && lineWalk(A, ...ctr(j), x, y)) L.push(j); }
    }
    const idx = (x, y) => { // nächste begehbare Zelle derselben Ebene
      const cx = Math.max(0, Math.min(w - 1, Math.floor((x - x0) / G))), cy = Math.max(0, Math.min(h - 1, Math.floor((y - y0) / G))), z = cellAt(A, x, y).z; let best = -1, bd = 1e9;
      for (let r = 0; r <= 4 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const nx = cx + i, ny = cy + j; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const q = ny * w + nx; if (!ok[q]) continue; const [a, b] = ctr(q); if (cellAt(A, a, b).z !== z) continue; const d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = q; } }
      return best;
    };
    const fields = new Map();
    const field = to => { let D = fields.get(to); if (D) return D; D = new Int16Array(w * h).fill(-1); D[to] = 0; const Q = [to]; for (let q = 0; q < Q.length; q++) for (const j of nb[Q[q]]) if (D[j] < 0) { D[j] = D[Q[q]] + 1; Q.push(j); } fields.set(to, D); return D; };
    return (A._nav = { idx, field, nb, ctr });
  }
  // nächster Wegpunkt von (x, y) nach (tx, ty); gerade Linie, wenn sie frei ist
  const wide = (A, x, y, tx, ty) => { const l = Math.hypot(tx - x, ty - y) || 1, px = -(ty - y) / l * 3.5, py = (tx - x) / l * 3.5; return lineWalk(A, x, y, tx, ty) && lineWalk(A, x + px, y + py, tx + px, ty + py) && lineWalk(A, x - px, y - py, tx - px, ty - py); }; // Platz für beide Schultern, sonst bleibt man an Ecken hängen
  function waypoint(A, x, y, tx, ty) {
    if (wide(A, x, y, tx, ty)) return [tx, ty];
    const N = navOf(A), to = N.idx(tx, ty); let cur = N.idx(x, y); if (to < 0 || cur < 0) return [tx, ty];
    const D = N.field(to); if (D[cur] < 0) return [tx, ty];
    let best = N.ctr(cur);
    for (let k = 0; k < 6 && D[cur] > 0; k++) { let nx = -1; for (const j of N.nb[cur]) if (D[j] >= 0 && (nx < 0 ? D[j] < D[cur] : D[j] < D[nx])) nx = j; if (nx < 0) break; cur = nx; const c = N.ctr(cur); if (k ? wide(A, x, y, ...c) : lineWalk(A, x, y, ...c)) best = c; }
    return best;
  }

  // ---- Umwege um Mauern (Ruinendorf) ----
  // Kreise wie in Sim.collide: senkrecht gestaucht. pad: Abstand, den die Linie von jedem Hindernis hält
  const clearLine = (R, x0, y0, x1, y1, pad) => { const Y0 = y0 / 0.75, dx = x1 - x0, dy = y1 / 0.75 - Y0, L = dx * dx + dy * dy || 1; for (const o of R) { const m = o.r + pad; if (m <= 0) continue; const ox = o.x - x0, oy = o.y / 0.75 - Y0, q = Math.max(0, Math.min(1, (ox * dx + oy * dy) / L)), a = ox - dx * q, b = oy - dy * q; if (a * a + b * b < m * m) return false; } return true; };
  const GRID = new Map(); // je Arena: Raster aus 8-px-Zellen innerhalb der Fläche
  function gridOf(id, sh) { let N = GRID.get(id); if (N) return N; const xs = sh.p.map(q => q[0]), ys = sh.p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.ceil((Math.max(...xs) - x0) / G), h = Math.ceil((Math.max(...ys) - y0) / G), ctr = i => [x0 + (i % w + 0.5) * G, y0 + (Math.floor(i / w) + 0.5) * G], inn = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) inn[i] = inShape(sh, ...ctr(i)) ? 1 : 0; GRID.set(id, N = { x0, y0, w, h, ctr, inn }); return N; }
  class Maze {
    constructor(sim) { this.sim = sim; this.L = !!sim.arena.levels; /* mit Ebenen: Nachbarn aus dem Wegenetz (gleiches Raster), dazu Mauern und Treppen */ this.N = gridOf(sim.arenaId, sim.arena.feet); this.sig = null; this.at = -1;
      if (sim.arena.tief) { // Winkel am Fuß der Felswände ohne Ausgang zählen nicht: Wer dort landet, steigt auf die nächste freie Stelle
        const A = sim.arena; if (!A._inn) { const nb = navOf(A).nb, I = new Uint8Array(this.N.inn.length), s = this.N.ctr, Q = [], [px, py] = A.spots[0][0]; for (let i = 0; i < I.length && !Q.length; i++) if (Math.hypot(s(i)[0] - px, s(i)[1] - py) < G) Q.push(i); I[Q[0]] = 1; for (let q = 0; q < Q.length; q++) for (const j of nb[Q[q]]) if (!I[j] && this.N.inn[j]) { I[j] = 1; Q.push(j); } A._inn = I; }
        this.N = { ...this.N, inn: A._inn };
      }
      if (sim.arena.see) { const A = sim.arena, Z = ARENAS[sim.arenaId]; this.N = { ...this.N, inn: Z._inn || (Z._inn = this.N.inn.map((v, i) => v && !cellAt(A, ...this.N.ctr(i)).w ? 1 : 0)) }; } // Bergsee: krummes Ufer, Felder im Wasser zählen nicht
    }
    // Hindernisse haben sich geändert (zerbrochen, umgekippt, neuer Brocken): Raster neu
    fresh() {
      const S = this.sim; if (this.at === S.t && this.sig != null) return; this.at = S.t; let q = S.rocks.length; for (const o of S.rocks) q = (q * 31 + Math.round(o.x * 7 + o.y * 131 + o.r * 1009)) | 0; if (q === this.sig) return; this.sig = q; this.F = new Map(); this.NB = [];
      const { x0, y0, w, h, inn } = this.N, ok = this.ok = Uint8Array.from(inn); for (const o of S.rocks) { const m = o.r + 9, n = m * 0.75; for (let j = Math.max(0, Math.floor((o.y - n - y0) / G - 0.5)), J = Math.min(h - 1, Math.ceil((o.y + n - y0) / G - 0.5)); j <= J; j++) for (let i = Math.max(0, Math.floor((o.x - m - x0) / G - 0.5)), I = Math.min(w - 1, Math.ceil((o.x + m - x0) / G - 0.5)); i <= I; i++) if (Math.hypot(x0 + (i + 0.5) * G - o.x, (y0 + (j + 0.5) * G - o.y) / 0.75) < m) ok[j * w + i] = 0; }
    }
    idx(x, y) { const { x0, y0, w, h, ctr } = this.N, cx = Math.max(0, Math.min(w - 1, Math.floor((x - x0) / G))), cy = Math.max(0, Math.min(h - 1, Math.floor((y - y0) / G))); const z0 = this.L ? cellAt(this.sim.arena, x, y).z : 0; let best = -1, bd = 1e9; for (let r = 0; r <= 5 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const nx = cx + i, ny = cy + j; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const q = ny * w + nx; if (!this.ok[q]) continue; const [a, b] = ctr(q), d = Math.hypot(a - x, b - y); if (this.L && cellAt(this.sim.arena, a, b).z !== z0) continue; if (d < bd) { bd = d; best = q; } } return best; }
    line(x0, y0, x1, y1, pad) { return clearLine(this.sim.rocks, x0, y0, x1, y1, pad) && (!this.L || this.wide(x0, y0, x1, y1)); }
    // Ebenen: liegt die ganze Linie im selben Bereich ohne Kante dazwischen, reicht ein schneller Blick auf die Endpunkte
    wide(x0, y0, x1, y1) { const A = this.sim.arena, p = A.pit; if (p) { const a = Math.min(x0, x1) - 4, b = Math.max(x0, x1) + 4, c = Math.min(y0, y1) - 4, d = Math.max(y0, y1) + 4; if (b < p.x0 || a > p.x1 || d < p.y0 || c > p.y1) return true; if (a > p.x0 + 24 && b < p.x1 - 24 && c > p.y0 + p.h + 6 && d < p.y1 - 24) return true; } return wide(A, x0, y0, x1, y1); }
    nb(i) { if (this.L) return this.NB[i] || (this.NB[i] = navOf(this.sim.arena).nb[i].filter(j => this.ok[j])); const { w, h } = this.N, ok = this.ok, x = i % w, y = (i / w) | 0, L = [], a = x > 0 && ok[i - 1], b = x < w - 1 && ok[i + 1], c = y > 0 && ok[i - w], d = y < h - 1 && ok[i + w]; if (a) L.push(i - 1); if (b) L.push(i + 1); if (c) L.push(i - w); if (d) L.push(i + w); if (a && c && ok[i - w - 1]) L.push(i - w - 1); if (b && c && ok[i - w + 1]) L.push(i - w + 1); if (a && d && ok[i + w - 1]) L.push(i + w - 1); if (b && d && ok[i + w + 1]) L.push(i + w + 1); return L; }
    field(to) { let D = this.F.get(to); if (D) return D; D = new Int16Array(this.ok.length).fill(-1); D[to] = 0; if (this.sim.arena.tief) { // Wasser kostet doppelt: Pokémon nehmen lieber die Brücke
        const A = this.sim.arena, W = this.W || (this.W = Uint8Array.from({ length: D.length }, (_, i) => cellAt(A, ...this.N.ctr(i)).z === 0 ? 2 : 1)), B = [[to]]; for (let d = 0; d < B.length; d++) for (const i of B[d] || []) if (D[i] === d) for (const j of this.nb(i)) { const e = d + W[j]; if (D[j] < 0 || e < D[j]) { D[j] = e; (B[e] || (B[e] = [])).push(j); } } this.F.set(to, D); return D;
      }
      const Q = [to]; for (let q = 0; q < Q.length; q++) for (const j of this.nb(Q[q])) if (D[j] < 0) { D[j] = D[Q[q]] + 1; Q.push(j); } this.F.set(to, D); return D; }
    // Weglänge in Feldern, -1 = kein Weg
    len(x0, y0, x1, y1) { this.fresh(); const a = this.idx(x0, y0), b = this.idx(x1, y1); return a < 0 || b < 0 ? -1 : this.field(b)[a]; }
    // nächster Wegpunkt von f nach (x, y); null = kein Weg (ringsum zu)
    way(f, x, y) {
      if (this.line(f.x, f.y, x, y, 7)) return [x, y];
      this.fresh(); const to = this.idx(x, y); let cur = this.idx(f.x, f.y); if (to < 0 || cur < 0) return null; const D = this.field(to); if (D[cur] < 0) return null;
      let best = this.N.ctr(cur); for (let k = 0; k < 9 && D[cur] > 0; k++) { let nx = -1; for (const j of this.nb(cur)) if (D[j] >= 0 && D[j] < (nx < 0 ? D[cur] : D[nx])) nx = j; if (nx < 0) break; cur = nx; const c = this.N.ctr(cur); if (this.line(f.x, f.y, c[0], c[1], 8) || (this.L && !k && lineWalk(this.sim.arena, f.x, f.y, c[0], c[1]))) best = c; }
      return best;
    }
  }

  // ---- Besuch einer Arena (v180) ----
  // Beim Betreten ist jedes Element nur mit SPAWN_P da: Geräte, Fallen, Fässer, Pflanzen, Flächen, Geysire, Tore, Schalter und Ereignisse.
  // Immer da: Form, Rand, Ebenen und Treppen, schlichte Deckung (COVER) und Flächen mit fix (Lavasee im Krater, zugefrorener See).
  // off = Kennungen der fehlenden Elemente. Cardlocke merkt sie sich für den ganzen Aufenthalt (cardlocke.js: arenaOff).
  const SPAWN_P = 0.5, COVER = new Set(['basalt', 'boulder', 'statue', 'rock', 'crystal', 'stalag', 'sign', 'gipfel']);
  const LISTS = ['haz', 'grass', 'obst', 'geys', 'crumb', 'ports', 'pads', 'moon', 'nets'], SINGLES = ['slab', 'bubble', 'sw'];
  const plain = o => COVER.has(o.kind) && !o.boom && !o.loot && !o.secret && !o.mirror && !o.topple;
  function rollOff(id, rnd) {
    const A = ARENAS[id], off = [], miss = k => { if (rnd() >= SPAWN_P) off.push(k); }; if (!A) return off;
    for (const l of LISTS) (A[l] || []).forEach((q, i) => { if (!q.fix && !(l === 'obst' && plain(q))) miss(l + i); });
    for (const s of SINGLES) if (A[s]) miss(s);
    for (const e of A.ev || []) miss('ev:' + e);
    return off;
  }
  // Wetter zu Kampfbeginn: Kennung oder null. In Cardlocke bleibt es über mehrere Kämpfe (cardlocke.js: arenaWx)
  function rollWx(id, rnd) { const W = ARENAS[id] && ARENAS[id].wx; return W && rnd() < W.p ? W.k[Math.floor(rnd() * W.k.length)] : null; }
  function visit(id, off) {
    const A = ARENAS[id]; if (id === 'classic') return A; if (A.levels) navOf(A); // Wegenetz einmal rechnen, alle Besuche teilen es
    const gone = new Set(off), V = { ...A, off: [...gone] };
    for (const l of LISTS) if (A[l]) V[l] = A[l].map((q, i) => ({ ...q, key: l + i })).filter(q => !gone.has(q.key));
    for (const s of SINGLES) if (gone.has(s)) V[s] = null;
    if (A.ev) V.ev = A.ev.filter(e => !gone.has('ev:' + e));
    return V;
  }
  // Nachwachsen zwischen den Kämpfen (Wunsch des Nutzers): Was immer da ist (fix, schlichte Deckung), steht wieder. Vom übrigen Zerstörten kommt
  // eine zufällige Hälfte zurück (aufgerundet). Rückgabe: Kennungen, die noch fehlen
  const always = (id, k) => { const m = /^obst(\d+)$/.exec(k), o = m && (ARENAS[id].obst || [])[+m[1]]; return !!o && (!!o.fix || plain(o)); };
  function regrow(id, lost, rnd) { const L = [...new Set(lost)].filter(k => !always(id, k)); for (let n = Math.ceil(L.length / 2); n > 0; n--) L.splice(Math.floor(rnd() * L.length), 1); return L; }
  // zerstörte Hindernisse (Kennungen) nach dem Kampf
  const lostKeys = sim => sim.lost || (sim.arena.obst || []).filter(o => o.key && o.hp > 0 && !sim.rocks.some(r => r.key === o.key && r.hp > 0)).map(o => o.key);

  const ell = (x, y, cx, cy) => Math.hypot(x - cx, (y - cy) / 0.75);
  // Beeren: Farben [dunkel, hell] und Mischung je Fundort (Tsitrubeere immer 1 : 10 zur Sinelbeere)
  const BERRY_COL = { berry: ['#3a6ae0', '#8ab0ff'], sitrus: ['#e8b820', '#fff08a'], lum: ['#4aa83c', '#b0f08a'], ganlon: ['#7a4ac8', '#c8a0ff'], liechi: ['#d83a3a', '#ff9a8a'], salac: ['#2ab0a0', '#9af4e0'], lansat: ['#e84a9a', '#ffb0d8'], leppa: ['#e0702a', '#ffc08a'] };
  const BERRY_P = 0.5; // Chance je Kampf, dass schon eine Beere daliegt
  const BERRY_MIX = { route: { berry: 1, sitrus: 0.1, lum: 0.6, leppa: 0.6 }, forest: { berry: 1, sitrus: 0.1, ganlon: 0.6 }, island: { berry: 0.5, sitrus: 0.05, liechi: 0.6, salac: 0.6, lansat: 0.3 } };
  // Cardlocke (v612): Was sonst sofort wirkte (heal, haste, shield, power aus Truhen, Kisten, Krügen, Schätzen …), sind dort Beeren. mix = alle Beeren, Gewichte wie im Pokémon-Center
  const LOOT_MIX = { heal: { berry: 1, sitrus: 0.1 }, haste: { salac: 1 }, shield: { ganlon: 1 }, power: { liechi: 1 }, mix: { berry: 1, sitrus: 0.1, lum: 0.6, ganlon: 0.6, liechi: 0.6, salac: 0.6, lansat: 0.3, leppa: 0.6 } };
  // Schätze hinter verschlossenen Türen (Jan, 30.12.2026): drei Fundstücke, jedes einzeln ausgelost. 10 % Item, 40 % Sonderbonbon, sonst eine zufällige Beere.
  // Item und Sonderbonbon sammeln nur eigene Pokémon ein; nach dem Sieg gehören sie einem (sim.funde, cardlocke.js: fundeRein)
  const SCHATZ = { item: 0.1, bonbon: 0.4 }, FUND_COL = { item: ['#e0a020', '#fff0a0'], bonbon: ['#4fa8f0', '#bfe6ff'] };
  const LOOT_OLD = ['heal', 'power', 'shield', 'haste']; // Free for all und Turnier: wirkt weiter sofort
  class Env {
    constructor(sim, wx, quiet, fix) { // fix: Das Wetter bleibt den ganzen Kampf, auch gegen die Wettermaschine (Elite-Rivalen Marc und Adrian)
      const A = sim.arena; this.sim = sim; this.A = A; this.wxFix = !!fix;
      this.haz = (A.haz || []).map(h => ({ ...h, st: h.st || 'norm', base: h.st || 'norm', until: 0, cd: 0 })); for (const h of this.haz) this.flag(h);
      this.grass = (A.grass || []).map(g => ({ ...g, st: 'norm', until: 0 }));
      this.crumb = (A.crumb || []).map(c => ({ ...c, st: 'ok', load: 0, until: 0 }));
      this.wx = null; this.baseWx = WEATHER[wx] ? wx : null; this.gust = null; this.q = []; this.danger = []; this.picks = []; this.ghosts = []; this.beam = null; this.tide = null; this.clouds = [];
      this.pads = (A.pads || []).map(p => ({ ...p, t0: -99 })); this.moon = (A.moon || []).map(m => ({ ...m, st: 'bud', t0: -9, until: 2 + sim.rnd() * 5 })); this.wisps = [];
      this.swT = -99; this.gey = (A.geys || []).map(() => -1);
      this.nextEv = A.ev && A.ev.length ? (EV_FIRST[0] + sim.rnd() * EV_FIRST[1]) * (A.evErst || 1) : Infinity; this.lastEv = null;
      if (A.levels) navOf(A); this.rest = []; this.flagQ = 0; this.flagOwn = null; this.flag1 = sim.rocks.find(o => o.kind === 'flag') || (A.rose ? { ...A.rose, rose: true } : null); this.twist = null; this.solid = sim.rocks.filter(o => o.kind === 'ring'); /* Windrose */ this.anvil = sim.rocks.find(o => o.kind === 'anvil') || null; this.ram = null; /* Burghof */ this.wave = null; this.roofT = 0; // Eishöhle
      this.nets = (A.nets || []).map(n => ({ ...n, st: 'ok', until: 0, t0: -9 })); this.surf = null; this.arms = []; // Schiffswrack
      if (A.powder) for (const o of sim.rocks) if (o.kind === 'cargo') { if (sim.rnd() < A.powder) { o.boom = 'fire'; o.br = CARGO_R; } else if (sim.rnd() < 0.5) o.loot = 'mix'; } // je Kampf neu gemischt
      this.drake = sim.rocks.find(o => o.kind === 'dragon') || null; if (this.drake) this.drake.next = DR_FIRST[0] + sim.rnd() * DR_FIRST[1]; this.petal = null; // Drachenhain
      this.maze = A.maze ? new Maze(sim) : null; this.rub = []; this.turm = A.turm ? new TU.Turm(this, sim.turm0) : null; this.well = sim.rocks.find(o => o.kind === 'well') || null; if (this.well) this.well.st = 'still'; // Ruinendorf: Umwege, Schutt, Brunnen
      this.seile = A.strom ? A.strom.br.flatMap((b, i) => [-1, 1].flatMap(s => Array.from({ length: SEIL_N }, (_, j) => { const h = (A.strom.y1 - A.strom.y0) / SEIL_N; return { b: i, s, j, x: s < 0 ? b.x0 : b.x1, y0: A.strom.y0 + j * h, y1: A.strom.y0 + (j + 1) * h, hp: SEIL_HP, st: 'ok', t0: -9, hitT: -9 }; }))) : []; // Herbstschlucht
      this.eig = EIGEN[sim.arenaId] ? new EIGEN[sim.arenaId](this) : null; // eigene Regeln einer Arena (Rocket-Versteck, Unterwasserruine)
      if (this.baseWx) this.weather(this.baseWx, Infinity, quiet);
      if (sim.teams && !sim.ffa && BERRY_MIX[sim.arenaId] && !quiet && sim.rnd() < BERRY_P) { // Cardlocke: eine Beere liegt schon da, am liebsten neben einem Busch oder einer Palme
        const B = (A.obst || []).filter(o => o.loot === 'berry'), o = B[Math.floor(sim.rnd() * B.length)], [x, y] = o ? [o.x + (o.x < 108 ? 16 : -16), o.y + 8] : sim.randomSpot(30);
        this.drop(this.berry(), x, y); this.picks[this.picks.length - 1].until = Infinity;
      }
    }
    ev(v, d) { this.sim.events.push({ e: 'env', v, t: this.sim.t, ...d }); }
    // Schaden als Anteil der max. KP; zählt nur dann für jemanden, wenn er dem anderen Team angehört
    foe(a, f) { return !!a && a !== f && (!this.sim.sides || a.team !== f.team); } // Free for all: jeder andere ist Gegner
    hurt(f, pct, kind, a) { this.sim.hurt(f, Math.max(1, Math.round(f.maxHp * pct)), kind, this.foe(a, f) ? a : null); }
    stun(f, s) { const t = this.sim.t; if (!f.alive) return; f.st.stun = Math.max(f.st.stun || 0, t + s); f.st.root = Math.max(f.st.root || 0, t + s); f.kb = null; f.dash = null; }
    later(at, fn) { this.q.push({ at, fn }); }
    // Warnkreis am Boden, danach Einschlag
    warn(x, y, r, dur, kind, fn) { const t = this.sim.t, d = { x, y, r, t0: t, t1: t + dur, kind }; this.danger.push(d); this.later(t + dur, () => { this.ev('impact', { x, y, r, kind }); fn(this.near(x, y, r)); }); return d; }
    near(x, y, r) { return this.sim.alive().filter(f => !f.sh && ell(f.x, f.y, x, y) <= r); }
    // wirkt die Fläche gerade? off = harmlos (erstarrt, gefroren, eingefahren)
    flag(h) { h.off = h.st === 'crust' || h.st === 'ice' || h.st === 'burnt' || h.st === 'down'; h.slick = h.st === 'ice'; }
    set(h, st, dur, a) { h.st = st; h.until = dur ? this.sim.t + dur : 0; h.a = a || null; h.cd = this.sim.t + 0.8; this.flag(h); }

    // Stahlwalze: walzt Gefahren platt. on(x, y, rx, ry) = berührt sie die Fläche, done = Meldung für die Anzeige. Verschüttetes und Gaswolken verschwinden, feste Gefahren ruhen 8 s
    crush(on, done) {
      const t = this.sim.t, ROH = { lava: ['crust', 'fire'], swamp: ['burnt', 'grass'], spikes: ['down', 'metal'] };
      for (const h of this.haz) {
        if (h.k === 'spring' || !on(h.x, h.y, h.rx, h.ry)) continue;
        if (h.die) { if (h.die > t && !h.flat) { h.flat = true; h.die = t; done(h.x, h.y, h.rx, h.st === 'burn' ? 'fire' : 'metal'); } }
        else if (ROH[h.k] && !h.off) { this.set(h, ROH[h.k][0], 8); done(h.x, h.y, h.rx, ROH[h.k][1]); }
        else if (h.st === 'charged' || h.st === 'steam') { const k = h.st === 'charged' ? 'electric' : 'water'; this.set(h, h.base); done(h.x, h.y, h.rx, k); }
      }
      for (const g of this.grass) if (g.st === 'burn' && on(g.x, g.y, g.rx, g.ry)) { g.st = 'ash'; g.until = t + 9; done(g.x, g.y, g.rx, 'fire'); }
      for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i]; if (c.until > t && on(c.x, c.y, c.r, c.r * 0.75)) { this.clouds.splice(i, 1); done(c.x, c.y, c.r, 'dark'); } }
    }

    // ---- Element trifft auf eine Stelle ----
    touch(k, x, y, r, a, d) {
      const t = this.sim.t, A = this.A, heavy = k === 'fighting' || (d && (d.quake || (d.shake || 0) >= 0.35));
      for (const h of this.haz) if (h.cd <= t && Math.hypot((x - h.x) / (h.rx + r), (y - h.y) / (h.ry + r * 0.75)) < 1) this.react(h, k, a, heavy);
      for (const g of this.grass) if (Math.hypot((x - g.x) / (g.rx + r), (y - g.y) / (g.ry + r * 0.75)) < 1) {
        if (k === 'fire' && g.st === 'norm') this.ignite(g, a);
        else if ((k === 'water' || k === 'ice') && g.st === 'burn') { g.st = 'ash'; g.until = t + 9; this.ev('douse', { x: g.x, y: g.y }); }
        else if (k === 'grass' && g.st === 'ash') { g.st = 'norm'; g.until = 0; this.ev('grow', { x: g.x, y: g.y }); }
      }
      if (k === 'fire') for (const n of this.nets) if (n.st !== 'ash' && ell(n.x, n.y, x, y) <= r + n.r) { n.st = 'ash'; n.t0 = t; this.ev('ignite', { x: n.x, y: n.y, small: true }); }
      for (const s of this.seile) if (s.st !== 'weg' && ell(s.x, Math.max(s.y0, Math.min(s.y1, y)), x, y) <= r + 3) this.seilTreffer(s, k, a, heavy);
      for (const m of this.moon) if (ell(m.x, m.y, x, y) <= r + 12) { if ((k === 'water' || k === 'grass') && m.st !== 'open') this.bloom(m, 'open', 5); else if (k === 'fire' && m.st !== 'wilt') this.bloom(m, 'wilt', 9); }
      if (k === 'fire' || k === 'water') for (const o of this.sim.rocks) if (o.hp > 0 && FLAME.has(o.kind) && ell(o.x, o.y, x, y) <= r + o.r + 2) { if (k === 'fire') this.burnObst(o, a); else if (o.burn) { o.burn = 0; this.ev('douse', { x: o.x, y: o.y }); } }
      for (const o of [...this.sim.rocks]) { const dd = ell(o.x, o.y, x, y); if (dd <= r + o.r + 6) this.device(o, k, a); else if (o.secret && o.hp > 0 && o.only.includes(k) && dd <= r + o.r + 46) this.sim.hitObst(o, 30, a, k); } // passende Attacken lassen versteckte Eingänge auch aus der Nähe bröckeln
      if (heavy && this.A.maze) for (const o of [...this.sim.rocks]) if ((MAUER.has(o.kind) || ZIER.has(o.kind)) && o.hp > 0 && !(o.hvT > t) && ell(o.x, o.y, x, y) <= r + o.r + 2) { o.hvT = t + 0.25; this.sim.hitObst(o, o.maxHp * 0.2, a, null); } // schwere Schläge brechen Mauern schneller
      if (heavy && A.roof && a && this.roofT <= t) { this.roofT = t + ROOF_CD; const [ix, iy] = this.sim.clampXY(x + (this.sim.rnd() - 0.5) * 56, y + (this.sim.rnd() - 0.5) * 42, 0.96); this.icicle(ix, iy, a); }
      if (heavy) for (const c of this.crumb) if (c.st === 'ok' && ell(c.x, c.y, x, y) <= r + c.r) c.load += 0.7;
      if (this.eig) this.eig.touch(k, x, y, r, a);
      if (this.tide && t < this.tide.until && k === 'electric' && this.inTide(x, y) && !(this.tide.ch > t)) { this.tide.ch = t + 2; this.tide.a = a; this.ev('charge', { x, y }); }
    }
    // ---- Herbstschlucht: Seile und Strom ----
    seilTreffer(s, k, a, heavy) {
      const t = this.sim.t; if (k === 'fire') { this.seilBrand(s, a); return; }
      if (k === 'water' || k === 'ice') { if (s.st === 'burn') { s.st = 'ok'; this.ev('douse', { x: s.x, y: (s.y0 + s.y1) / 2 }); } return; }
      if (s.cd > t) return; s.cd = t + 0.25; s.hitT = t; s.hp -= heavy ? SEIL_TREFFER * 2.5 : SEIL_TREFFER; if (s.hp <= 0) this.seilWeg(s);
    }
    seilBrand(s, a) { if (s.st !== 'ok' || (this.wx && this.wx.k === 'rain')) return; const t = this.sim.t; s.st = 'burn'; s.t0 = t; s.until = t + SEIL_BRAND; s.a = a || null; s.next = t + SEIL_BRAND * 0.6; this.ev('ignite', { x: s.x, y: (s.y0 + s.y1) / 2, small: true }); }
    seilWeg(s) { if (s.st === 'weg') return; const br = s.st === 'burn'; s.st = 'weg'; s.t0 = this.sim.t; this.ev('seilweg', { x: s.x, y: (s.y0 + s.y1) / 2, br }); }
    seilStep(t) {
      for (const s of this.seile) { if (s.st !== 'burn') continue; if (this.wx && this.wx.k === 'rain') { s.st = 'ok'; continue; }
        if (s.next && s.next <= t) { s.next = 0; for (const n of this.seile) if (n.b === s.b && n.s === s.s && Math.abs(n.j - s.j) === 1 && this.sim.rnd() < 0.35) this.seilBrand(n, s.a); }
        if (s.until <= t) this.seilWeg(s); }
    }
    // nächste trockene Stelle: Ufer oder Brücke
    ufer(x, y) { if (this.A.see) return (this.A.ufer || TU.ufer)(x, y); const S = this.A.strom; if (!cellAt(this.A, x, y).w) return [x, y]; const L = [[x, S.y0 - 2], [x, S.y1 + 2]]; for (const b of S.br) L.push([Math.max(b.x0 + 4, Math.min(b.x1 - 4, x)), y]); return L.sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))[0]; }
    // Stoß über die Kante: Auf der Brücke fängt das Seil leichte Stöße ab, volle Wucht reißt es. Ohne Seil und am Ufer geht es in den Strom
    kante(f, ox, oy) {
      const A = this.A, t = this.sim.t, S = A.strom; if (!cellAt(A, f.x, f.y).w || cellAt(A, ox, oy).w) return; const src = f.kb && f.kb.src;
      if (oy > S.y0 && oy < S.y1) { const l = f.x < ox ? -1 : 1, s = this.seile.find(s => s.s === l && ox >= S.br[s.b].x0 && ox <= S.br[s.b].x1 && oy >= s.y0 && oy <= s.y1);
        if (s && s.st !== 'weg') { const k = f.kb ? Math.abs(f.kb.vx) * 0.28 : 0;
          if (k < SEIL_HALT) { f.x = ox; f.y = oy; f.kb = null; s.hitT = t; s.hp -= k; this.ev('seil', { x: s.x, y: oy }); if (s.hp <= 0) this.seilWeg(s); return; } this.seilWeg(s); } }
      f.strom = true; this.ev('strom', { x: f.x, y: f.y }); this.sim.ringOut(f, src);
    }
    // Bergsee: Wer hineinfliegt, taucht kurz unter, schwimmt ans nächste Ufer, ist gelöscht und danach langsamer
    nass(f, src) { const t = this.sim.t, [x, y] = this.ufer(f.x, f.y); f.kb = null; f.dash = null; if (f.slip) return; f.slip = { x0: f.x, y0: f.y, x, y, t0: t, see: true }; f.st.burn = null; this.ev('splash', { x: f.x, y: f.y }); if (f.item !== 'boots' && !typ(f, 'water')) f.st.slow = Math.max(f.st.slow || 0, t + 2.6); }
    // Eiszapfen von der Decke: Schaden, kurz fest, dann langsamer
    icicle(x, y, a) { const S = this.sim; this.warn(x, y, 13, 1, 'icicle', L => { for (const f of L) { this.hurt(f, 0.06, 'icefall', a); if (f.alive) { f.st.root = Math.max(f.st.root || 0, S.t + 0.6); f.st.slow = Math.max(f.st.slow || 0, S.t + 2); } } this.smash(x, y, 13, 'ice'); }); }
    react(h, k, a, heavy) {
      const t = this.sim.t, s = h.st;
      if (h.k === 'lava') { if ((k === 'water' || k === 'ice') && s !== 'crust') { this.set(h, 'crust', 7); this.ev('crust', { x: h.x, y: h.y }); } else if (k === 'fire' && s === 'crust') { this.set(h, 'norm'); this.ev('flare', { x: h.x, y: h.y }); } return; }
      if (h.k === 'pitch') { if (k === 'fire') this.lightPitch(h, a); return; }
      if (h.k === 'spikes' || h.k === 'spring') return;
      if (s === 'ice') { if (k === 'fire' || (h.k === 'lake' && heavy)) { this.set(h, h.k === 'lake' ? 'water' : 'norm', h.k === 'lake' ? 9 : 0); this.ev(k === 'fire' ? 'melt' : 'icebreak', { x: h.x, y: h.y }); } return; }
      if (k === 'ice') { this.set(h, 'ice', h.base === 'ice' ? 0 : 9); this.ev('freeze', { x: h.x, y: h.y }); return; }
      if (k === 'electric' && s !== 'charged' && s !== 'burnt') { this.set(h, 'charged', 2, a); this.ev('charge', { x: h.x, y: h.y }); return; }
      if (k === 'fire' && h.k === 'swamp' && s !== 'burnt') { // Sumpfgas explodiert
        this.set(h, 'burnt', 8); this.ev('gas', { x: h.x, y: h.y, r: h.rx * 1.3 });
        for (const f of this.sim.alive()) if (Math.hypot((f.x - h.x) / (h.rx * 1.3), (f.y - h.y) / (h.ry * 1.4)) < 1) { this.hurt(f, 0.08, 'gas', a); this.push(f, h.x, h.y, 14, a); }
        return;
      }
      if (k === 'fire' && s === 'norm') { this.set(h, 'steam', 4); this.ev('steam', { x: h.x, y: h.y }); }
    }
    // Mondblume: bud = Knospe, open = blüht und heilt, wilt = verwelkt
    bloom(m, st, dur) { m.st = st; m.t0 = this.sim.t; m.until = this.sim.t + dur; m.tk = this.sim.t + 0.5; if (st !== 'bud') this.ev('bloom', { x: m.x, y: m.y, st }); }
    // Sprungpilz: im hohen Bogen zum eigenen Ziel, sonst irgendwohin; die Landung trifft Gegner daneben
    hop(f, p) {
      const S = this.sim, t = S.t, g = f.tgt && f.tgt.alive && !f.tgt.sh ? f.tgt : null, d = g ? Math.hypot(g.x - f.x, g.y - f.y) : 0; let [x, y] = S.randomSpot(24);
      if (d > 34) [x, y] = S.clampXY(g.x - (g.x - f.x) / d * 14, g.y - (g.y - f.y) / d * 11, 0.95);
      p.t0 = t; f.padT = t + 4; f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + HOP, x0: f.x, y0: f.y, x, y }; f.flyUntil = Math.max(f.flyUntil || 0, t + HOP); f.busyUntil = Math.max(f.busyUntil || 0, t + HOP); this.ev('boing', { x: p.x, y: p.y });
      this.later(t + HOP, () => { if (!f.alive) return; S.collide(f); S.clamp(f); this.ev('thump', { x: f.x, y: f.y }); for (const b of this.near(f.x, f.y, 22)) if (this.foe(f, b)) { this.hurt(b, 0.05, 'stomp', f); this.push(b, f.x, f.y, 12, f); } });
    }
    // Fontäne: schleudert f im hohen Bogen hoch (h = Höhe im Bild, dur = Flugzeit) und weit weg von (x, y). Wer sich nicht bewegen lässt, bleibt stehen
    wirf(f, x, y, weit, h, dur, a) {
      const S = this.sim, t = S.t; if (!f.alive || f.sh || f.hole || f.hop || f.elite || f.item === 'heavy' || S.magOn(f) || S.spared(f) || f.flyUntil > t || f.liftUntil > t || f.holdUntil > t || f.st.root > t) { if (f.alive) this.push(f, x, y, weit, a); return false; }
      const l = Math.hypot(f.x - x, f.y - y), w = l > 1 ? Math.atan2(f.y - y, f.x - x) : S.rnd() * Math.PI * 2; let [X, Y] = S.clampXY(f.x + Math.cos(w) * weit, f.y + Math.sin(w) * weit * 0.8, 0.95); if (this.A.ufer) [X, Y] = this.A.ufer(X, Y);
      f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + dur, x0: f.x, y0: f.y, x: X, y: Y, h }; f.flyUntil = Math.max(f.flyUntil || 0, t + dur); f.busyUntil = Math.max(f.busyUntil || 0, t + dur);
      this.later(t + dur, () => { if (!f.alive) return; S.collide(f); S.clamp(f); this.ev('platsch', { x: f.x, y: f.y, gr: h > 70 }); }); return true;
    }
    push(f, x, y, k, a) { const l = Math.hypot(f.x - x, f.y - y) || 1; this.sim.knock(f, (f.x - x) / l || 0.7, (f.y - y) / l, k, a); }
    ignite(g, a) { const t = this.sim.t; if ((this.wx && this.wx.k === 'rain')) { this.ev('douse', { x: g.x, y: g.y }); return; } g.st = 'burn'; g.t0 = t; g.until = t + 3.6; g.a = a; g.spread = t + 1.3; this.ev('ignite', { x: g.x, y: g.y }); }
    burnObst(o, a) { if (o.burn || !FLAME.has(o.kind) || (this.wx && this.wx.k === 'rain')) return; if (o.boom) { this.sim.hitObst(o, 999, a, 'fire'); return; } o.burn = this.sim.t; o.burnA = a; o.burnNext = this.sim.t + 0.5; this.ev('ignite', { x: o.x, y: o.y, small: true }); }
    // Geräte: Blitzableiter, Magnetfels, Wettermaschine
    device(o, k, a) {
      const t = this.sim.t; if ((o.devT || -99) > t) return;
      if (o.kind === 'coil' && k === 'electric') {
        o.devT = t + 5; o.actT = t; this.ev('coil', { x: o.x, y: o.y });
        const foes = (a ? this.sim.foesOf(a) : this.sim.alive()).filter(f => ell(f.x, f.y, o.x, o.y) <= 76).sort((f, g) => ell(f.x, f.y, o.x, o.y) - ell(g.x, g.y, o.x, o.y)).slice(0, 3);
        for (const f of foes) { this.ev('zap', { x0: o.x, y0: o.y - 34, x: f.x, y: f.y - 12 }); this.hurt(f, 0.06, 'shock', a); if (f.alive) this.sim.paralyze(f, 2); }
      } else if (o.kind === 'magnet' && (k === 'electric' || k === 'metal')) { o.devT = t + 7; o.actT = t; o.act = t + 2.5; this.ev('magnet', { x: o.x, y: o.y }); }
      else if (o.kind === 'wmachine' && !this.wxFix) { const w = { fire: 'sun', water: 'rain', ice: 'hail', electric: 'storm' }[k]; if (w && !(this.wx && this.wx.k === w && this.wx.until > t + 4)) { o.devT = t + 1.5; o.actT = t; this.weather(w, MACHINE_DUR); } }
      else if (o.kind === 'anvil' && (k === 'fire' || k === 'metal')) { o.devT = t + 14; o.actT = t; o.hot = t + ANVIL_DUR; this.ev('anvil', { x: o.x, y: o.y }); }
      else if (o.kind === 'bell') { // Alarmglocke: drei Pfeilsalven auf die nächsten Gegner dessen, der sie getroffen hat
        o.devT = t + BELL_CD; o.actT = t; this.ev('alarm', { x: o.x, y: o.y }); if (!a) return;
        for (let i = 0; i < 3; i++) this.later(t + 0.5 + i * 0.4, () => { const L = this.sim.foesOf(a).filter(f => !f.sh).sort((f, g) => ell(f.x, f.y, o.x, o.y) - ell(g.x, g.y, o.x, o.y)), f = L[i % Math.max(1, L.length)]; if (f) this.warn(f.x, f.y, 13, 0.9, 'volley', H => { for (const g of H) if (this.foe(a, g)) this.hurt(g, 0.05, 'arrow', a); }); });
      }
      else if (o.kind === 'dragon') { if (k === 'water' || k === 'ice') { if (!(o.wet > t + DR_WET - 1)) this.ev('quench', { x: o.x, y: o.y - 14, k }); o.wet = t + DR_WET; } else if ((k === 'fire' || k === 'dragon') && a && !(o.wakeT > t) && !(o.wet > t)) { o.wakeT = t + DR_CD; this.breathe(o, a, 3); } }
      else if (o.kind === 'well') { const st = { water: 'full', dark: 'toxic', electric: 'charged' }[k]; if (st && !(st === 'full' && o.dryT > t)) { o.devT = t + 1; if (st === 'full') o.dryT = t + 16; this.wellTo(o, st, a); } /* höchstens alle 16 s voll, sonst heilt sich ein Wasser-Pokémon dort endlos */ }
    }
    // Drachenhain: Der Steindrache holt aus und spuckt n Feuerbälle in hohem Bogen. a = wer ihn geweckt hat: Dann trifft es nur dessen Gegner
    breathe(o, a, n) {
      const S = this.sim, t = S.t, T = []; this.ev('roar', { x: o.x, y: o.y, own: !!a, n: EV_NAME.drake }); o.actT = t; o.upT = t + DR_ROAR + (n - 1) * DR_STEP + 0.5; o.next = Math.max(o.next, o.upT + 3);
      for (let i = 0; i < n; i++) this.later(t + DR_ROAR + i * DR_STEP, () => {
        if (o.wet > S.t) return; const al = (a ? S.foesOf(a) : S.alive()).filter(f => !f.sh); let L = al.filter(f => !T.includes(f)); if (!L.length) L = al; let x, y;
        if (L.length && (a || S.rnd() < 0.75)) { const f = L[Math.floor(S.rnd() * L.length)]; T.push(f); [x, y] = S.clampXY(f.x + (S.rnd() - 0.5) * 22, f.y + (S.rnd() - 0.5) * 16, 0.98); } else [x, y] = S.randomSpot(8);
        o.look = [x, y]; o.spitT = S.t; this.ev('spit', { x: o.x, y: o.y, x1: x, y1: y });
        const d = this.warn(x, y, DR_R, DR_FLY, 'drake', H => { for (const f of H) { if (a && !this.foe(a, f)) continue; this.hurt(f, a ? 0.06 : 0.08, 'meteor', a); if (!f.alive) continue; f.st.burn = { until: S.t + 2.2, src: this.foe(a, f) ? a : null }; this.push(f, x, y, 13, a); } for (const q of [...S.rocks]) if (q.hp > 0 && ell(q.x, q.y, x, y) <= DR_R * 0.7 + q.r) S.hitObst(q, 30, null, null); this.touch('fire', x, y, 14, null); }); d.x0 = o.x; d.y0 = o.y;
      });
    }
    drakeStep(o, t) { if (o.next > t) return; if (o.wet > t) { o.next = o.wet + 0.5; return; } o.next = t + DR_GAP[0] + this.sim.rnd() * DR_GAP[1]; this.breathe(o, null, 5); }
    // Pechkessel ist zerbrochen: Pech läuft in den Hof, Feuer zündet es an
    spill(o, k) { const t = this.sim.t, h = { k: 'pitch', x: o.sx, y: o.sy, rx: 24, ry: 14, dps: 0, slow: true, st: 'norm', base: 'norm', until: 0, cd: 0, t0: t, die: t + 14, ox: o.x, oy: o.y }; this.haz.push(h); this.ev('pitch', { x: h.x, y: h.y }); if (k === 'fire') this.lightPitch(h, null); }
    lightPitch(h, a) { if (h.st === 'burn') return; const t = this.sim.t; h.st = 'burn'; h.dps = 0.06; h.a = a || null; h.b0 = t; h.die = t + 5; this.ev('ignite', { x: h.x, y: h.y }); }
    // Burgfahne: steht nur ein Team (Free for all: nur einer) daran, füllt sich der Ring; voll = Schild für alle von ihnen am Mast
    flagStep(o, dt) {
      if (o.rose && o.cd > this.sim.t) return;
      const L = this.near(o.x, o.y, FLAG_R), key = f => this.sim.sides ? f.team : f, own = L.length && L.every(f => key(f) === key(L[0])) ? key(L[0]) : null;
      if (own == null) { if (!L.length) this.flagQ = Math.max(0, this.flagQ - dt / FLAG_T); return; } if (own !== this.flagOwn) { this.flagOwn = own; this.flagQ = 0; }
      this.flagQ += dt / FLAG_T; if (this.flagQ < 1) return; this.flagQ = 0; const t = this.sim.t;
      if (o.rose) { // Kompass: Rückenwind für alle darauf, Gegner in der Nähe werden weggeblasen
        o.cd = t + ROSE_CD; for (const f of L) f.st.haste = Math.max(f.st.haste || 0, t + 4); for (const f of this.near(o.x, o.y, 60)) if (this.foe(L[0], f)) this.push(f, o.x, o.y, 22, L[0]); this.ev('rose', { x: o.x, y: o.y }); return;
      }
      for (const f of L) f.st.shield = Math.max(f.st.shield || 0, t + 4); this.ev('flag', { x: o.x, y: o.y });
    }
    // Dorfbrunnen: Wasser füllt ihn (heilt), Finsternis verseucht ihn, Elektro setzt ihn unter Strom
    wellTo(o, st, a) { const t = this.sim.t; o.st = st; o.t0 = t; o.stA = a || null; o.until2 = t + (st === 'charged' ? 2.5 : 8); o.tk = t + (st === 'full' ? 0.5 : 0.3); this.ev('well', { x: o.x, y: o.y, st }); }
    wellStep(o, t) {
      if (o.st === 'still') return; if (o.until2 <= t) { o.st = 'still'; o.t0 = t; return; } if (o.tk > t) return;
      const L = this.near(o.x, o.y, WELL_R); if (o.st === 'full') { o.tk = t + 1; for (const f of L) this.sim.heal(f, Math.round(f.maxHp * 0.03)); }
      else if (o.st === 'charged') { o.tk = t + 0.6; for (const f of L) { this.hurt(f, 0.03, 'shock', o.stA); if (f.alive) this.sim.paralyze(f, 1.2); } }
      else { o.tk = t + 1.2; for (const f of L) if (!this.sim.magOn(f)) { const p = f.st.poison && f.st.poison.until > t ? f.st.poison : null, src = this.foe(o.stA, f) ? o.stA : null; f.st.poison = { until: t + 4.2, stacks: Math.min(6, (p ? p.stacks : 0) + 1), src: p ? p.src : src }; } }
    }
    // Schutt: bleibt liegen und bremst
    rubble(x, y, r = RUB_R) { this.ev('rubble', { x, y, r }); this.rub.push({ x, y, r, t0: this.sim.t }); }
    // Glockenturm ist aufgeschlagen: Glocke betäubt alle in der Nähe, Schaft und Glockenstuhl bleiben als Mauer liegen
    towerDown(p) {
      const S = this.sim, t = S.t, bx = p.x + p.dir * 46; this.ev('bell', { x: bx, y: p.y, x0: p.x, r: BELL_R }); for (const f of this.near(bx, p.y, BELL_R)) if (!S.magOn(f)) this.stun(f, BELL_STUN);
      for (const [d, v] of [[22, 0], [43, 1]]) S.rocks.push({ x: p.x + p.dir * d, y: p.y, r: 10, kind: 'twall', hp: 60, maxHp: 60, t0: t, until: Infinity, obst: true, v, dir: p.dir, h: -1 });
    }
    houseAt(x, y) { const H = this.A.houses; return H ? H.findIndex(h => x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1) : -1; }
    cover(i) { let n = 0; if (i >= 0) for (const o of this.sim.rocks) if (o.h === i && o.hp > 0) n++; return n; } // stehende Mauern dieses Hauses
    weather(k, dur, quiet) { const t = this.sim.t; this.wx = { k, t0: t, until: t + dur, next: t + 1, dir: this.sim.rnd() < 0.5 ? -1 : 1 }; if (!quiet) this.ev('weather', { k, n: WEATHER[k].n }); }

    // ---- Hindernis getroffen / zerbrochen ----
    // Rückgabe: Faktor auf den Schaden am Hindernis
    obstMul(o, k) { return o.only && k && !o.only.includes(k) ? 0.12 : EIS.has(o.kind) ? (k === 'fire' ? 1.8 : k === 'ice' ? 0.5 : 1) : 1; } // Eis: Feuer schmilzt es, Eis schadet ihm kaum
    broken(o, a, k0) {
      const t = this.sim.t, rnd = this.sim.rnd;
      if (this.A.stadion && !this.A.champion && !this.fin && FINALE[this.A.stadion] && !this.sim.rocks.some(q => q.fix && q.hp > 0)) this.finale(this.A.stadion);
      if (o.boom) {
        const k = o.boom, sp = k === 'spore', r = o.br || (o.small ? 20 : sp ? 28 : 32), pct = sp ? 0.05 : o.small ? 0.05 : 0.09; this.ev(sp ? 'puff' : 'boom', { x: o.x, y: o.y, r, k });
        for (const f of this.near(o.x, o.y, r)) { this.hurt(f, pct, sp ? 'spore' : 'blast', a); this.push(f, o.x, o.y, o.small ? 8 : 16, a); if (!f.alive) continue; if (sp) f.st.conf = true; else if (k === 'fire') f.st.burn = { until: t + 3.2, src: a || null }; else if (k === 'ice') f.st.root = Math.max(f.st.root || 0, t + 1); else this.sim.paralyze(f, 2); }
        for (const p of this.sim.rocks) if (p !== o && p.hp > 0 && ell(p.x, p.y, o.x, o.y) <= r + p.r + (o.br ? 0 : 6)) this.later(t + 0.18, () => { if (p.hp > 0) this.sim.hitObst(p, p.boom || p.kind === 'cargo' ? 999 : 60, a, k); }); // Frachtkisten platzen immer mit
        this.touch(k, o.x, o.y, r, a);
      }
      if (o.loot) this.drop(o.loot === 'berry' ? this.berry() : o.loot, o.x, o.y + 4);
      if (o.kind === 'gshroom') { const x = o.x + (o.dir || 1) * 30, y = o.y; this.later(t + 0.35, () => this.clouds.push({ kind: 'sleep', x, y, r: 24, t0: this.sim.t, until: this.sim.t + 3, next: this.sim.t + 0.2 })); } // Riesenpilz: Sporenwolke dort, wo der Hut aufschlägt
      if (this.A.pit && o.kind !== 'barrel') this.rest.push({ x: o.x, y: o.y, k: o.kind, t0: t }); if (o.kind === 'kettle') this.spill(o, k0);
      if (MAUER.has(o.kind)) this.rubble(o.x, o.y, o.kind === 'tower' ? 13 : RUB_R);
      if (o.kind === 'mast') { const [x, y] = this.sim.clampXY(o.x + (o.dir || 1) * 32, o.y + 2); this.later(t + 0.4, () => this.rub.push({ x, y, r: 15, t0: this.sim.t, sail: true, dir: o.dir || 1 })); } // Segel bleibt liegen
      if (o.kind === 'icepil') { // Eissäule: geschmolzen wird sie zur Pfütze, sonst liegen dort, wo sie aufschlägt, Splitter
        if (k0 === 'fire') { this.haz.push({ k: 'shallow', x: o.x, y: o.y, rx: o.v === 2 ? 25 : 21, ry: o.v === 2 ? 14 : 12, dps: 0, slow: true, st: 'norm', base: 'norm', until: 0, cd: t + 0.4, t0: t, die: t + POOL_T, off: false }); this.ev('melt', { x: o.x, y: o.y }); }
        else { const [x, y] = this.sim.clampXY(o.x + (o.dir || 1) * 28, o.y); this.later(t + 0.4, () => { this.ev('shards', { x, y }); this.rub.push({ x, y, r: 13, t0: this.sim.t, die: this.sim.t + 14 }); }); }
      }
      if (o.kind === 'frock') { // Eispanzer platzt ab, darunter bleibt der blanke Fels stehen (gleiche Kennung: im nächsten Kampf wieder vereist)
        this.sim.rocks.push({ ...o, kind: 'boulder', hp: 150, maxHp: 150, t0: t, hitT: null, until: Infinity, bare: true }); this.ev('burst', { x: o.x, y: o.y }); for (const f of this.near(o.x, o.y, 26)) { this.hurt(f, 0.03, 'icefall', a); this.sim.iceUp(f, 1); } // alle daneben 1 s eingefroren
      }
      if (o.ghost) this.ghost(o.x, o.y, a);
      if (this.eig) this.eig.broken(o, a, k0);
      if ((o.secret === 'loot' || o.kind === 'chest') && a && a.team === 'p') this.sim.schaetzeN = (this.sim.schaetzeN || 0) + 1; // geöffnete Schätze (Aufträge)
      if (o.secret) { // versteckter Bereich
        const [sx, sy] = this.sim.clampXY(o.x, o.y + 6, 0.93); this.ev('reveal', { x: o.x, y: o.y, s: o.secret, kind: o.kind });
        if (o.secret === 'spring') this.haz.push({ k: 'spring', x: sx, y: sy, rx: 20, ry: 12, dps: 0, st: 'norm', base: 'norm', until: 0, cd: 0, die: t + 14, off: true });
        else { const K = this.carry() ? [0, 1, 2].map(() => this.schatz()) : ['heal', 'power', 'shield']; this.drop(K[0], sx - 10, sy + 4); this.drop(K[1], sx + 10, sy + 4); this.drop(K[2], sx, sy + 12); }
      }
    }
    // Stadion der Top 4: alle vier Gegenstände sind zerstört. Champion: drei seiner Pokémon sind besiegt. L = Strudel, Nebel, Wirbelwinde oder schwebende Stücke
    finale(k) {
      const S = this.sim, t = S.t, L = [], w0 = S.rnd() * 6.28, platz = (n, r) => { for (let i = 0; i < n; i++) { const a = w0 + (S.rnd() - 0.5) * 2.4 / n + i * 6.28 / n; L.push({ x: 108 + Math.cos(a) * r, y: 212 + Math.sin(a) * r * 0.95, a: S.rnd() * 6.28, dir: S.rnd() < 0.5 ? -1 : 1, i }); } };
      this.fin = { k, t0: t, next: t + 1, L, n: S.t, w0, bilder: [] }; if (k === 'narcisse') platz(3, 62); else if (k === 'tara') platz(3, 56); else if (k === 'kahili') platz(3, 88); else if (k === 'lucian') platz(6, 64);
      this.ev('event', { k: 'finale', n: FINALE[k][0] });
      if (k === 'diantha') { // auch wenn ihr Guardevoir schon besiegt ist: Die Kopien kommen aus den Spiegeln
        const G = [...S.alive(), ...S.ko].filter(f => f.team !== 'p' && !f.kopieVon), o = G.find(f => /gardevoir/i.test(f.en || f.name || '')) || G.find(f => f.animatic) || G[0];
        if (o) for (const turm of [0, 1]) { const [x0, y0] = STRAHL_VON[turm], [x, y] = S.clampXY(x0 + (108 - x0) * 0.5, y0 + (166 - y0) * 0.62, 0.9), b = { turm, t0: t, x, y, o }; this.fin.bilder.push(b); this.later(t + BILD_VOR, () => { b.f = S.kopie(o, x, y, KOPIE_HP, KOPIE_DMG); this.ev('impact', { x, y, r: 24, kind: 'spiegel' }); }); }
      }
      if (k === 'antonia') { const tot = S.ko.filter(f => f.team !== 'p' && !f.carried); tot.forEach((f, i) => L.push({ x: f.x, y: f.y, a: i * 2, dir: 1, i })); this.later(t + 0.6, () => S.weckeAlle(0.3, tot)); } // Geister steigen sofort auf, dann stehen die bis jetzt Besiegten auf
    }
    // Cynthia: Der Strahl sucht Knakrack, sonst zufällig ein anderes ihrer Pokémon. Fällt das Ziel vorher, nimmt er das nächste. Wer gerade nicht zu sehen ist, wird erst danach getroffen
    eliteStrahl(F, t, al) {
      if (F.traf) return; const S = this.sim, L = al.filter(f => f.alive && f.team !== 'p' && !f.elite); if (!L.length) return;
      if (!L.includes(F.ziel)) F.ziel = L.find(f => /\bgarchomp\b/i.test(f.en || f.name)) || L[Math.floor(S.rnd() * L.length)];
      const f = F.ziel; if (t < F.t0 + ELITE_LADEN || f.sh || f.hole) return; F.traf = t; S.zumElite(f, ELITE_STUN); this.ev('elite', { x: f.x, y: f.y });
    }
    imRaum(f) { const F = this.fin; return !!F && F.k === 'saverio' && !F.ende && !(f.team === 'p' && this.sim.magOn(f)); }
    bizarro(F, t, dt, al) { if (!F.ende && this.sim.ko.filter(f => f.team !== 'p').length >= RAUM_KO) F.ende = t; for (const f of al) if (f.alive && this.imRaum(f)) this.sim.pauseCd(f, f.team === 'p' ? dt * RAUM_ZEIT * (f.elite ? 0.25 : 1) : -dt * RAUM_ZEIT); }
    finStep(t, dt, al) {
      const F = this.fin, S = this.sim, k = F.k, L = al.filter(f => f.alive && f.team === 'p'), luft = f => f.flyUntil > t || f.floatUntil > t, fest = f => f.item === 'heavy' || f.elite; if (k === 'bruno') this.inRing(F, t, al); if (k === 'cynthia') return this.eliteStrahl(F, t, al); if (k === 'saverio') return this.bizarro(F, t, dt, al); if (t < F.t0 + 1) return;
      const takt = F.next <= t; if (takt) F.next = t + 1;
      if (k === 'herbaro') { if (takt) for (const f of al) if (f.alive && f.team !== 'p') S.heal(f, Math.max(1, Math.round(f.maxHp * 0.01))); }
      else if (k === 'teresa') { if (takt) for (const f of al) if (f.alive && !typ(f, 'fighting') && !typ(f, 'metal')) this.hurt(f, 0.03, 'weather'); }
      else if (k === 'levy') { if (takt) { F.next = t + 2; const [x, y] = S.randomSpot(8); this.warn(x, y, KOMET_R, 1, 'komet', H => { for (const f of H) { this.hurt(f, 0.08, 'meteor'); this.push(f, x, y, 14); } }); } }
      else if (k === 'delion') { const r = feuerR(t - F.t0); for (const f of L) { const d = ell(f.x, f.y, 108, 212); if (d < r - 6) continue; if (!luft(f) && !fest(f) && d > r + 4) this.shift(f, (108 - f.x) / d * 7 * dt, (212 - f.y) / d * 7 * dt); if (takt && !typ(f, 'fire') && !luft(f)) this.hurt(f, 0.03, 'lava'); } }
      else if (k === 'troy') { const P = strahlPhase(F, t); if (P.trifft) for (const f of al) if (f.alive && f.strahlNr !== P.nr && imStrahl(f.x, f.y, P.turm)) { // jeder Schuss zählt je Pokémon einmal
        f.strahlNr = P.nr; this.ev('strahl', { x: f.x, y: f.y, p: f.team === 'p' }); if (f.team === 'p') this.hurt(f, STRAHL_KP, 'meteor'); else f.megaT = t + 2; } }
      else if (k === 'wassili') { // Tempo: speed. Hier wachsen die Wasser-Attacken, auch bei allen, die später kommen oder ihre Attacke wechseln
        const gr = m => { if (m && m.k === 'water' && m.def && !m.def.flut) { m.def = flutDef(m.def, S.trigOf({}, 'water')); m.trig = S.trigOf(m.def, 'water'); } };
        for (const f of S.alive()) { for (const m of f.moves || []) gr(m); gr(f); } }
      else if (k === 'diantha') { for (const b of F.bilder) if (b.f && !b.f.alive && !b.aus) { b.aus = true; this.ev('impact', { x: b.f.x, y: b.f.y, r: 24, kind: 'spiegel' }); } } // besiegte Kopie zerspringt
      else if (k === 'ignaz') { if (takt) for (const f of L) if (!typ(f, 'fire') && !luft(f)) this.hurt(f, 0.01, 'lava'); }
      else if (k === 'poppy') { for (const f of al) if (f.alive && !luft(f) && !fest(f)) this.shift(f, bahn(f.y) * BAHN_V * dt, 0); }
      else if (k === 'lucian') { for (const f of L) if (!(f.hebT > t) && !luft(f) && !fest(f) && F.L.some(q => ell(f.x, f.y, q.x, q.y) < SCHOLLE_R)) { f.hebT = t + 5; this.ev('hebt', { x: f.x, y: f.y }); S.float(f, 1); } }
      else if (k === 'willi') { if (takt) { const frei = f => f.alive && !luft(f) && !f.sh && !f.hole && !f.hop && !(f.liftUntil > t), P = L.filter(frei), W = al.filter(f => f.team !== 'p' && frei(f)); if (P.length && W.length) { // zwei Pokémon tauschen die Plätze. Geht es gerade nicht, 1 s später
        F.next = t + TRICK_T; const p = P[Math.floor(S.rnd() * P.length)], w = W[Math.floor(S.rnd() * W.length)], a = [p.x, p.y], b = [w.x, w.y]; S.setzen(p, b); S.setzen(w, a); this.ev('tausch', { x: a[0], y: a[1], x1: b[0], y1: b[1] }); this.hurt(p, TRICK_KP, 'spore'); } } }
      else if (k === 'kamilla') { if (takt) { F.next = t + STEG_T; F.nr = (F.nr || 0) + 1; F.steg = { t0: t, quer: F.nr % 2 === 0, los: false }; this.ev('steg', { x: 108, y: 212 }); } const s = F.steg; // eine Sekunde Vorwarnung, dann Strom auf dem ganzen Laufsteg
        if (s && !s.los && t >= s.t0 + 1) { s.los = true; for (const f of L) if (f.alive && !luft(f) && !typ(f, 'electric') && Math.abs(s.quer ? f.y - 212 : f.x - 108) < STEG_B) { this.ev('blitzer', { x: f.x, y: f.y }); this.hurt(f, STEG_KP, 'shock'); if (f.alive) S.paralyze(f, 1); } } }
      else if (k === 'frida') { if (takt) { F.next = t + FROST_T; (F.welle = F.welle || []).push({ t0: t, da: new Set() }); } F.welle = (F.welle || []).filter(w => t - w.t0 < 3); // Wellen laufen aus der Mitte nach außen, jede trifft jedes Pokémon einmal
        for (const w of F.welle) for (const f of L) if (f.alive && !w.da.has(f) && ell(f.x, f.y, 108, 212) <= (t - w.t0) * FROST_V) { w.da.add(f); if (typ(f, 'ice') || luft(f)) continue; this.ev('frost', { x: f.x, y: f.y }); this.hurt(f, FROST_KP, 'icefall'); if (f.alive) S.slow(null, f, 2); } }
      else for (const q of F.L) {
        if (k === 'kahili') { let b = null, bd = 1e9; for (const f of L) { const d = ell(f.x, f.y, q.x, q.y) + (q.last === f && q.cd > t ? 200 : 0) + F.L.filter(p => p !== q && p.z === f).length * 45; if (d < bd) { bd = d; b = f; } } q.z = b; if (!b) continue; const d = Math.hypot(b.x - q.x, b.y - q.y) || 1; if (!(q.cd > t && q.last === b)) { q.x += (b.x - q.x) / d * 9 * dt; q.y += (b.y - q.y) / d * 9 * dt; }
          for (const f of L) if (f.alive && !(f.windT2 > t) && !luft(f) && ell(f.x, f.y, q.x, q.y) < WIND_R) { f.windT2 = t + 3.5; q.last = f; q.cd = t + 2.5; this.ev('whirl', { x: f.x, y: f.y }); this.hurt(f, 0.04, 'crash'); if (f.alive && !fest(f)) S.float(f, 0.8, true); } continue; }
        q.a += dt * 0.35 * q.dir; const v = k === 'tara' ? 9 : 5; q.x += Math.cos(q.a) * v * dt; q.y += Math.sin(q.a) * v * dt; if (Math.abs(q.x - 108) > 74) { q.x = 108 + Math.sign(q.x - 108) * 74; q.a = Math.PI - q.a; } if (Math.abs(q.y - 212) > 92) { q.y = 212 + Math.sign(q.y - 212) * 92; q.a = -q.a; }
        if (k === 'tara') { if (takt) for (const f of al) if (f.alive && !typ(f, 'psychic') && !typ(f, 'fairy') && !f.st.conf && !(f.nebT > t) && !S.magOn(f) && ell(f.x, f.y, q.x, q.y) < NEBEL_R) { f.nebT = t + 3; f.st.conf = true; } }
        else for (const f of al) { if (!f.alive || typ(f, 'water') || luft(f)) continue; const d = ell(f.x, f.y, q.x, q.y); if (d > STRUDEL_R) continue; if (d > 3 && !fest(f)) { const u = 15 * (1 - d / STRUDEL_R * 0.5) * dt / d; this.shift(f, (q.x - f.x) * u - (q.y - f.y) * u * 0.7, (q.y - f.y) * u + (q.x - f.x) * u * 0.5); } if (takt && d < STRUDEL_R * 0.7) this.hurt(f, 0.02, 'lake'); }
      }
    }
    // Cardlocke: eine Beere zum Mitnehmen (Mischung je Arena); Free for all: Beere, die sofort heilt
    berry() { const M = BERRY_MIX[this.sim.arenaId]; return !this.carry() || !M ? 'heal' : this.roll(M); }
    carry() { return !!this.sim.teams && !this.sim.ffa; } // nur Cardlocke hat Beeren zum Mitnehmen
    roll(M) { let x = this.sim.rnd() * Object.values(M).reduce((a, w) => a + w, 0); for (const k in M) if ((x -= M[k]) < 0) return k; return 'berry'; }
    schatz() { const x = this.sim.rnd(); return x < SCHATZ.item ? 'item' : x < SCHATZ.item + SCHATZ.bonbon ? 'bonbon' : 'mix'; }
    drop(k, x, y) { const t = this.sim.t; if (LOOT_MIX[k]) { if (this.carry()) k = this.roll(LOOT_MIX[k]); else if (k === 'mix') k = LOOT_OLD[Math.floor(this.sim.rnd() * 4)]; } [x, y] = this.sim.clampXY(x, y, 0.95); if (this.A.strom || this.A.see) [x, y] = this.ufer(x, y); this.picks.push({ k, x, y, t0: t, until: FUND_COL[k] ? Infinity : t + (BERRY_COL[k] ? 25 : 14) }); }
    // Beerenplatz voll: die nächste wird sofort gegessen, auch ohne Nutzen. Gezielt hinlaufen lohnt dann nur, wenn sie gerade etwas bringt
    wants(f, k) { if (FUND_COL[k]) return f.team === 'p'; if (!BERRY_COL[k] || !this.full(f, k)) return true; return k === 'berry' || k === 'sitrus' ? f.hp < f.maxHp * 0.9 : k === 'lum' ? this.sim.ill(f) : true; }
    soll(f, k) { return f.team === 'p' && !!f.aufB && (f.aufB[k] || 0) > ((this.sim.aufH || {})[k] || 0); } // der Auftrag für die Beerentasche braucht sie noch
    full(f, k) { return !this.soll(f, k) && !!f.berry && (!f.twoB || !!f.berry2 || f.berry === k); } // twoB: Trainer Pepper, zwei Beerenplätze, nie zweimal die gleiche Beere
    ghost(x, y, a) { const t = this.sim.t; this.ghosts.push({ x, y, a: a || null, t0: t, until: t + 7 }); this.ev('ghost', { x, y }); }

    // ---- Ereignisse ----
    event(k) {
      if (k === 'raketenstart' && this.eig.rk.st !== 'steht') k = 'meteor'; // Rakete ist noch unterwegs
      const S = this.sim, t = S.t, rnd = S.rnd; this.lastEv = k;
      this.ev('event', { k, n: EV_NAME[k] || k });
      if (k === 'wind') { this.gust = { k: 'wind', t0: t, until: t + GUST_DUR, dir: rnd() < 0.5 ? -1 : 1 }; return; }
      const spot = () => { const al = S.alive(); if (al.length && rnd() < 0.45) { const f = al[Math.floor(rnd() * al.length)]; return S.clampXY(f.x + (rnd() - 0.5) * 26, f.y + (rnd() - 0.5) * 20, 0.98); } return S.randomSpot(8); };
      if (this.eig && this.eig.event(k, spot)) return;
      if (k === 'meteor') for (let i = 0; i < 5; i++) { const [x, y] = spot(); this.later(t + 0.3 + i * 0.45, () => this.warn(x, y, 17, 1.1, 'meteor', L => { for (const f of L) { this.hurt(f, 0.08, 'meteor'); this.push(f, x, y, 14); if (f.alive) f.st.burn = { until: S.t + 2.2, src: null }; } this.smash(x, y, 17, 'fire'); })); }
      else if (k === 'icefall') for (let i = 0; i < 6; i++) { const [x, y] = spot(); this.later(t + 0.3 + i * 0.35, () => this.icicle(x, y, null)); }
      else if (k === 'surf') this.surf = { t0: t, hit: new Set(), wet: false };
      else if (k === 'kraken') { const al = S.alive(); for (let i = 0; i < 3; i++) this.later(t + 0.2 + i * 0.8, () => { // Arm schlägt vom Meer aus auf einen Streifen, gern dort, wo jemand steht
        const L = S.alive().filter(f => f.x < 180), f = L.length && rnd() < 0.75 ? L[Math.floor(rnd() * L.length)] : null, y = Math.max(98, Math.min(440, f ? f.y + (rnd() - 0.5) * 10 : 110 + rnd() * 320)), x1 = Math.max(50, Math.min(196, f ? f.x + 22 : 60 + rnd() * 110)), at = S.t + ARM_WARN;
        this.arms.push({ y, x1, t0: S.t, at, s: i }); this.danger.push({ row: true, x: x1 / 2, x1, y, r: 10, t0: S.t, t1: at, kind: 'arm' });
        this.later(at, () => { this.ev('slam', { x: x1, y }); for (const f of S.alive()) if (!f.sh && Math.abs(f.y - y) < 11 && f.x < x1 + 4 && !(f.flyUntil > S.t) && !(f.floatUntil > S.t)) { this.hurt(f, 0.08, 'stomp'); if (f.alive) S.knock(f, 0.3, f.y < y ? -1 : 1, 14, null); } for (const o of [...S.rocks]) if (o.hp > 0 && Math.abs(o.y - y) < o.r + 6 && o.x < x1 + 4) S.hitObst(o, 40, null, null); }); }); }
      else if (k === 'twister') this.twist = { t0: t, a: Math.floor(rnd() * 8) * Math.PI / 4, dir: rnd() < 0.5 ? -1 : 1, hit: new Map() };
      else if (k === 'petals' || k === 'leaves') this.petal = { t0: t, until: t + PETAL_DUR, dir: rnd() < 0.5 ? -1 : 1 };
      else if (k === 'coldwave') this.wave = { t0: t, dir: rnd() < 0.5 ? -1 : 1, hit: new Set() };
      else if (k === 'quake') {
        this.quakeT = t; for (const f of S.alive()) f.st.slow = Math.max(f.st.slow || 0, t + 1.6);
        for (const c of this.crumb) if (c.st === 'ok' && rnd() < 0.7) c.load += 2;
        for (const o of [...S.rocks]) if (o.hp > 0 && !o.secret) S.hitObst(o, 25, null, null);
        const st = this.sim.arenaId === 'cave' ? 6 : 3; for (let i = 0; i < st; i++) { const [x, y] = spot(); this.later(t + 0.2 + i * 0.3, () => this.warn(x, y, 13, 1, 'rock', L => { for (const f of L) { this.hurt(f, 0.07, 'rockfall'); this.stun(f, 0.4); } this.smash(x, y, 13, null); })); }
      } else if (k === 'siege') for (let i = 0; i < 6; i++) { // Katapultsteine: zwei von dreien auf den Wehrgang, gern dorthin, wo jemand steht
        const up = S.alive().filter(f => f.z === 1); let [x, y] = spot(); if (i % 3) { if (up.length && rnd() < 0.6) { const f = up[Math.floor(rnd() * up.length)]; [x, y] = S.clampXY(f.x + (rnd() - 0.5) * 30, f.y + (rnd() - 0.5) * 24, 0.98); } else for (let j = 0; j < 12 && cellAt(this.A, x, y).z !== 1; j++) [x, y] = S.randomSpot(8); }
        this.later(t + 0.3 + i * 0.5, () => this.warn(x, y, 16, 1.2, 'siege', L => { for (const f of L) { this.hurt(f, 0.08, 'rockfall'); this.push(f, x, y, 14); } this.smash(x, y, 16, null); }));
      } else if (k === 'farrows') for (let i = 0; i < 9; i++) { const [x, y] = spot(); this.later(t + 0.3 + i * 0.28, () => this.warn(x, y, 11, 1, 'farrow', L => { for (const f of L) { this.hurt(f, 0.04, 'arrow'); if (f.alive) f.st.burn = { until: S.t + 1.6, src: null }; } if (i % 2 === 0) this.touch('fire', x, y, 9, null); })); } // Brandpfeile: jeder zweite steckt Heu, Holz und Pech an
      else if (k === 'ram') { const p = this.A.pit, y = p.y1 + 16; this.ram = { t0: t, T: [1.4, 2.8, 4.2] }; for (const d of this.ram.T) { this.later(t + d - 1.1, () => this.danger.push({ row: true, x: 108, y, r: 15, t0: S.t, t1: t + d, kind: 'ram' })); // Rammbock: drei Stöße gegen das Tor, wer vorn auf der Mauer steht, stürzt in den Hof
        this.later(t + d, () => { this.ev('ramhit', { x: 108, y: p.y1 + 60 }); for (const f of S.alive()) if (!f.sh && f.y > p.y1 && !(f.flyUntil > S.t) && !(f.floatUntil > S.t)) { this.hurt(f, 0.03, 'rockfall'); if (f.alive) { f.st.slow = Math.max(f.st.slow || 0, S.t + 1); S.knock(f, 0, -1, 26, null); } } for (const o of [...S.rocks]) if (o.hp > 0 && o.y > p.y1) S.hitObst(o, 25, null, null); }); }
        this.later(t + 3.1, () => this.warn(108, p.y1 - 30, 32, 1.1, 'splitter', L => { for (const f of L) { this.hurt(f, 0.07, 'rockfall'); this.push(f, 108, p.y1, 18, null); } this.smash(108, p.y1 - 30, 24, null); })); } // beim dritten Stoß fliegen Splitter durch den Durchgang in den Hof
      else if (k === 'arrows') this.arrows(null);
      else if (k === 'tide') this.tide = { t0: t, until: t + 7.5, ch: 0 };
      else if (k === 'sunbeam') { const [x, y] = S.randomSpot(30), [x2, y2] = S.randomSpot(30); this.beam = { x, y, x0: x, y0: y, x2, y2, r: 26, t0: t + 0.8, until: t + 7.5 }; }
      else if (k === 'spores') for (let i = 0; i < 6; i++) { const [x, y] = spot(); this.later(t + 0.3 + i * 0.4, () => this.warn(x, y, 14, 1.2, 'spore', L => { // Sporenregen: trifft, bremst, jede zweite Spore wird ein kleiner Bovist
        for (const f of L) if (!typ(f, 'grass')) { this.hurt(f, 0.04, 'spore'); if (f.alive) f.st.slow = Math.max(f.st.slow || 0, S.t + 2); }
        if (i % 2 === 0 && S.rocks.filter(o => o.kind === 'puff').length < 7 && this.free(x, y) && !S.rocks.some(o => ell(o.x, o.y, x, y) < o.r + 14)) S.rocks.push({ x, y, r: 5, kind: 'puff', hp: 40, maxHp: 40, t0: S.t, until: Infinity, obst: true, grow: true, boom: 'spore', small: true });
      })); }
      else if (k === 'wisps') for (let i = 0; i < 4; i++) { const [x, y] = S.randomSpot(40); this.wisps.push({ x, y, rx: 24 + rnd() * 16, ry: 18 + rnd() * 12, v: (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 0.5), ph: rnd() * 6.283, t0: t, until: t + WISP_DUR }); }
      else if (k === 'ghosts') { const G2 = S.rocks.filter(o => o.ghost); for (const o of G2.slice(0, 3)) this.ghost(o.x, o.y - 4, null); }
    }
    // Kältewelle: Wer gerade hinter Säule, Fels, Eisblock oder Zacken steht, bleibt verschont. Eis-Pokémon ebenso
    sheltered(f, dir) { return this.sim.rocks.some(o => { if (!lee(o, dir)) return false; const d = (f.x - o.x) * dir; return d > 2 && d < SHIELD_L + o.r && Math.abs(f.y - o.y) < o.r + 5; }); }
    waveStep(t, al) {
      const w = this.wave, S = this.sim, x = waveX(w, t); if (t < w.t0 + WAVE_WARN) return; if (t > w.t0 + WAVE_WARN + WAVE_DUR) { this.wave = null; return; }
      for (const h of this.haz) if (h.k === 'shallow' && h.st !== 'ice' && (x - h.x) * w.dir > 0) { this.set(h, 'ice', 9); this.ev('freeze', { x: h.x, y: h.y }); }
      for (const f of al) { if (!f.alive || w.hit.has(f) || (x - f.x) * w.dir < 0) continue; w.hit.add(f); if (typ(f, 'ice') || (f.flyUntil || 0) > t) continue; if (this.sheltered(f, w.dir)) { this.ev('lee', { x: f.x, y: f.y }); continue; }
        this.ev('chill', { x: f.x, y: f.y }); f.st.burn = null; this.hurt(f, 0.05, 'icefall'); if (!f.alive) continue; if (!S.magOn(f)) f.st.root = Math.max(f.st.root || 0, t + 0.5); f.st.slow = Math.max(f.st.slow || 0, t + 2.5); }
    }
    // Brandung: trifft jeden einmal, wenn die Front ihn erreicht. Sicher ist man auf Decks und Rampen und im Schutz des Rumpfs oder eines Hindernisses
    drySpot(f) { const c = cellAt(this.A, f.x, f.y); return c.z > 0 || (this.A.levels || []).some(l => f.x > l.x1 - 2 && f.x < l.x1 + 58 && f.y > l.y0 - 3 && f.y < l.y1 + l.h + 5) || this.sheltered(f, 1); }
    surfStep(t, al) {
      const w = this.surf, S = this.sim, q = t - w.t0, x = surfX(w, t); if (q < SURF_WARN) return; if (q > SURF_WARN + SURF_RUN + SURF_HOLD + SURF_BACK) { this.surf = null; return; }
      if (q < SURF_WARN + SURF_RUN) for (const f of al) { if (!f.alive || w.hit.has(f) || f.x > x) continue; w.hit.add(f); if (typ(f, 'water') || f.flyUntil > t || f.floatUntil > t) continue; if (this.drySpot(f)) { this.ev('lee', { x: f.x, y: f.y }); continue; }
        this.ev('splash', { x: f.x, y: f.y }); f.st.burn = null; this.hurt(f, 0.04, 'lake'); if (!f.alive) continue; f.st.slow = Math.max(f.st.slow || 0, t + 2); S.knock(f, 1, 0, 26, null); }
      for (const o of S.rocks) if (o.burn && o.x < x && !cellAt(this.A, o.x, o.y).z) { o.burn = 0; this.ev('douse', { x: o.x, y: o.y }); }
      if (!w.wet && q >= SURF_WARN + SURF_RUN) { w.wet = true; // höchster Stand: Kisten bekommen etwas ab, zwei Fundstücke bleiben liegen
        for (const o of [...S.rocks]) if (o.hp > 0 && (o.kind === 'cargo' || o.kind === 'boat') && o.x < SURF_X && !cellAt(this.A, o.x, o.y).z) S.hitObst(o, 25, null, null);
        for (let i = 0; i < 2; i++) for (let j = 0; j < 30; j++) { const [x, y] = S.randomSpot(16); if (x < 150 && !cellAt(this.A, x, y).z) { this.drop('mix', x, y); break; } } }
    }
    // Windhose: läuft einmal um die Ringmauer, schleudert jeden höchstens einmal hoch; Schwere und Elite nehmen nur Schaden
    twistStep(t, al) {
      const w = this.twist, S = this.sim; if (t < w.t0 + TW_WARN) return; if (t > w.t0 + TW_WARN + TW_RUN) { this.twist = null; return; }
      const p = twistAt(this.A, w, t), tx = -Math.sin(p.a) * w.dir, ty = Math.cos(p.a) * w.dir;
      for (const f of al) { if (!f.alive || w.hit.has(f) || f.flyUntil > t || f.floatUntil > t || ell(f.x, f.y, p.x, p.y) > TW_R) continue; w.hit.set(f, t); this.ev('whirl', { x: f.x, y: f.y }); this.hurt(f, 0.05, 'crash'); if (!f.alive || f.item === 'heavy' || f.elite) continue; S.knock(f, tx, ty, 26, null); S.float(f, 0.8, true); }
      for (const o of [...S.rocks]) if (o.hp > 0 && !w.hit.has(o) && ell(o.x, o.y, p.x, p.y) < TW_R + o.r) { w.hit.set(o, t); S.hitObst(o, 35, null, null); }
    }
    // Fischernetz: hält den Ersten fest, der hineinläuft, danach 9 s Pause
    netStep(t, al) { for (const n of this.nets) { if (n.st === 'used' && n.until <= t) { n.st = 'ok'; n.t0 = t; } if (n.st !== 'ok') continue; const f = al.find(f => f.alive && ell(f.x, f.y, n.x, n.y) < n.r - 2 && !(f.flyUntil > t) && !(f.floatUntil > t) && !(f.dash && f.dash.until > t) && !this.sim.magOn(f)); if (f && t - f.enterT > 1) { n.st = 'used'; n.t0 = t; n.until = t + 9; f.kb = null; f.st.root = Math.max(f.st.root || 0, t + 1.2); this.ev('net', { x: f.x, y: f.y }); } } }
    // Eiszacken: wer dagegen gestoßen wird, verletzt sich (höchstens einmal pro Sekunde)
    spikes(t, al) { for (const f of al) if (f.kb && f.kb.until > t && !(f.spkT > t) && Math.hypot(f.kb.vx, f.kb.vy) > 24) { const o = this.sim.rocks.find(o => o.kind === 'icespk' && o.hp > 0 && ell(f.x, f.y, o.x, o.y) < o.r + 11 && f.kb.vx * (o.x - f.x) + f.kb.vy * (o.y - f.y) > 0); if (o) { const src = f.kb.src; f.spkT = t + 1; f.kb = null; this.ev('prick', { x: f.x, y: f.y }); this.hurt(f, 0.06, 'spikes', src); this.sim.hitObst(o, 20, null, null); } } }
    // Kanto-Garten: Wer gegen einen Zaun oder den Mauerring gestoßen wird, beschädigt ihn (höchstens alle 0,3 s). Wasser löscht Verbrennungen
    garten(t, al) { for (const f of al) { if (f.st.burn && f.z === 0) f.st.burn = null; if (!(f.kb && f.kb.until > t) || f.zaunT > t || Math.hypot(f.kb.vx, f.kb.vy) < 24) continue; const o = this.sim.rocks.find(o => (o.kind === 'zaun' || o.kind === 'gring') && o.hp > 0 && ell(f.x, f.y, o.x, o.y) < o.r + 11 && f.kb.vx * (o.x - f.x) + f.kb.vy * (o.y - f.y) > 0); if (o) { f.zaunT = t + 0.3; this.sim.hitObst(o, 25, f.kb.src, null); } } }
    smash(x, y, r, k) { for (const o of [...this.sim.rocks]) if (o.hp > 0 && ell(o.x, o.y, x, y) <= r + o.r) this.sim.hitObst(o, 60, null, k); if (k) this.touch(k, x, y, r, null); }
    arrows(a) { // zwei Reihen, vorher rote Linien
      const S = this.sim, t = S.t, ys = this.A.feet.p.map(q => q[1]), y0 = Math.min(...ys) + 16, y1 = Math.max(...ys) - 12;
      for (let i = 0; i < 2; i++) { const al = S.alive(), f = al.length && S.rnd() < 0.6 ? al[Math.floor(S.rnd() * al.length)] : null, y = Math.max(y0, Math.min(y1, f ? f.y : y0 + S.rnd() * (y1 - y0))), dir = i ? -1 : 1;
        this.ev('arrowrow', { y, dir, t1: t + 1 }); this.danger.push({ row: true, x: 108, y, r: 9, t0: t, t1: t + 1, kind: 'arrow' });
        this.later(t + 1, () => { this.ev('arrowfly', { y, dir }); for (const g of S.alive()) if (Math.abs(g.y - y) < 9 && (!a || this.foe(a, g))) { this.hurt(g, 0.07, 'arrow', a); S.knock(g, dir, 0, 8, null); } }); }
    }
    totem(a) { const S = this.sim, t = S.t, foes = S.foesOf(a).sort((f, g) => ell(f.x, f.y, a.x, a.y) - ell(g.x, g.y, a.x, a.y)).slice(0, 3); this.ev('totem', { x: a.x, y: a.y });
      foes.forEach((f, i) => this.later(t + 0.5 + i * 0.25, () => { if (!f.alive) return; const [sx, sy] = PYR.KOPF[f.x < 108 ? 0 : 1]; this.ev('zap', { x0: sx, y0: sy - 16, x: f.x, y: f.y - 12, c: 'totem' }); this.hurt(f, 0.06, 'shock', a); })); }

    // ---- je Rechenschritt ----
    step(dt) {
      const S = this.sim, t = S.t, A = this.A, al = S.alive().filter(f => !f.sh); // im Boden versunken (Traumfresser): Umgebung wirkt nicht
      if (t >= this.nextEv && al.length) { const L = A.ev.length > 1 ? A.ev.filter(k => k !== this.lastEv) : A.ev, k = L[Math.floor(S.rnd() * L.length)]; if (this.eig && this.eig.faelltAus && this.eig.faelltAus(k)) this.lastEv = k; else this.event(k); const G = A.evGap || EV_GAP; this.nextEv = t + G[0] + S.rnd() * G[1]; }
      for (let i = this.q.length - 1; i >= 0; i--) if (this.q[i].at <= t) { const q = this.q.splice(i, 1)[0]; q.fn(); }
      if (this.danger.length) this.danger = this.danger.filter(d => d.t1 > t);
      if (this.surf) this.surfStep(t, al); if (this.nets.length) this.netStep(t, al); if (this.arms.length) this.arms = this.arms.filter(q => t < q.at + 1.3);
      if (this.twist) this.twistStep(t, al);
      if (this.fin) this.finStep(t, dt, al); else if (A.champion) { if (A.stadion === 'saverio') { if (S.teams) this.finale(A.stadion); } else if (S.teams && S.ko.filter(f => f.team !== 'p').length >= CHAMP_KO) this.finale(A.stadion); } else if (A.stadion && FINALE[A.stadion] && !((this.reibT || 0) > t)) { this.reibT = t + 0.5; for (const o of [...S.rocks]) if (o.fix && o.hp > 0) for (const f of al) if (o.hp > 0 && f.hitT > t - 0.5 && ell(f.x, f.y, o.x, o.y) < 40) S.hitObst(o, 9, null, null); } // wird direkt daneben gekämpft, gehen die Gegenstände schnell kaputt (Wunsch von Jan)
      if (this.eig) this.eig.step(t, dt, al);
      if (this.drake && al.length) this.drakeStep(this.drake, t); if (this.petal && this.petal.until <= t) this.petal = null;
      if (this.wave) this.waveStep(t, al); if (A.roof) this.spikes(t, al); if (A.tief) this.garten(t, al); if (this.seile.length) this.seilStep(t); if (this.turm) this.turm.step(dt, t, al);
      // Flächen: Zustände laufen ab, Strom und kaltes Wasser wirken
      for (let i = this.haz.length - 1; i >= 0; i--) {
        const h = this.haz[i]; if (h.die && h.die <= t) { this.haz.splice(i, 1); continue; }
        if (h.until && h.until <= t) { this.set(h, h.base); h.cd = t; }
        if (h.st === 'charged' && (h.zap || 0) <= t) { h.zap = t + 0.6; for (const f of al) if (f.alive && inHaz(h, f.x, f.y)) { this.hurt(f, 0.03, 'shock', h.a); if (f.alive) S.paralyze(f, 1.2); } }
        if (h.k === 'spring') { if ((h.tk || 0) <= t) { h.tk = t + 1; for (const f of al) if (f.alive && inHaz(h, f.x, f.y)) S.heal(f, Math.round(f.maxHp * 0.03)); } }
      }
      // brennendes Gras: verbrennt, wer drinsteht, springt auf Nachbarn über
      for (const g of this.grass) {
        if (g.st === 'burn') {
          for (const f of al) if (f.alive && inHaz(g, f.x, f.y) && !(f.st.burn && f.st.burn.until > t + 0.5)) f.st.burn = { until: t + 2.2, src: this.foe(g.a, f) ? g.a : null };
          if (g.spread && g.spread <= t) { g.spread = 0; for (const n of this.grass) if (n.st === 'norm' && Math.hypot(n.x - g.x, n.y - g.y) < 84) this.ignite(n, g.a); for (const o of [...S.rocks]) if (o.hp > 0 && FLAME.has(o.kind) && Math.hypot((o.x - g.x) / (g.rx + 14), (o.y - g.y) / (g.ry + 12)) < 1) this.burnObst(o, g.a); }
          if (g.until <= t) { g.st = 'ash'; g.until = t + 14; }
        } else if (g.st === 'ash' && g.until <= t) { g.st = 'norm'; g.until = 0; }
      }
      // brennende Hindernisse, Giftpflanzen, Ranken, Magnetfels
      for (const o of [...S.rocks]) {
        if (o.burn && o.burnNext <= t && o.hp > 0) { o.burnNext = t + 0.5; const a = o.burnA; for (const f of this.near(o.x, o.y, o.r + 10)) if (!(f.st.burn && f.st.burn.until > t + 0.5)) f.st.burn = { until: t + 1.6, src: this.foe(a, f) ? a : null }; S.hitObst(o, 14, a, 'fire'); if (o.hp > 0 && t - o.burn > 5) o.burn = 0; }
        if (!(o.hp > 0)) { if (o.kind !== 'wmachine') continue; }
        if (o.kind === 'toxic') { if (o.nx == null) o.nx = t + 3 + S.rnd() * 3; if (o.nx <= t) { if (this.near(o.x, o.y, 40).length) { o.nx = t + 6; o.actT = t; this.clouds.push({ x: o.x, y: o.y, r: 24, t0: t, until: t + 2.6, next: t + 0.5 }); this.ev('toxic', { x: o.x, y: o.y }); } else o.nx = t + 0.6; } }
        else if (o.kind === 'vine') { if (o.nx == null) o.nx = t + 2 + S.rnd() * 3; if (o.nx <= t) { const f = this.near(o.x, o.y, 42).filter(f => f.k !== 'grass')[0]; if (f) { o.nx = t + 5; o.actT = t; o.tg = f; this.later(t + 0.45, () => { if (!f.alive || !(o.hp > 0) || ell(f.x, f.y, o.x, o.y) > 52) return; this.ev('vine', { x: f.x, y: f.y }); this.hurt(f, 0.04, 'vine'); if (f.alive) f.st.root = Math.max(f.st.root || 0, t + 1.5); }); } else o.nx = t + 0.5; } }
        else if (o.kind === 'snapper') { if (o.nx == null) o.nx = t + 2 + S.rnd() * 3; if (o.nx <= t) { const f = this.near(o.x, o.y, 40).filter(f => f.k !== 'grass' && !(f.flyUntil > t))[0]; if (f) { o.nx = t + 5.5; o.actT = t; o.tg = f; this.later(t + 0.5, () => { if (!f.alive || !(o.hp > 0) || ell(f.x, f.y, o.x, o.y) > 50) return; this.ev('bite', { x: f.x, y: f.y }); this.hurt(f, 0.06, 'bite'); if (f.alive) this.push(f, o.x, o.y, 24, null); }); } else o.nx = t + 0.5; } } // Schnappblume
        else if (o.kind === 'magnet' && o.act > t) for (const f of al) { const d = ell(f.x, f.y, o.x, o.y); if (d > 78 || d < 20 || (f.kb && f.kb.until > t)) continue; const v = (typ(f, 'metal') ? 34 : 17) * dt / d; this.shift(f, (o.x - f.x) * v, (o.y - f.y) * v); }
      }
      for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i]; if (c.until <= t) { this.clouds.splice(i, 1); continue; } if (c.next <= t) { c.next = t + (c.kind ? 0.5 : 1); for (const f of this.near(c.x, c.y, c.r)) if (!typ(f, 'grass')) { if (c.kind === 'sleep') { if (!(c.slept = c.slept || new Set()).has(f) && S.sleep(f)) c.slept.add(f); continue; } const p = f.st.poison && f.st.poison.until > t ? f.st.poison.stacks : 0; f.st.poison = { until: t + 4.2, stacks: Math.min(6, p + 1), src: f.st.poison ? f.st.poison.src : null }; } } }
      // Geysire
      (A.geys || []).forEach((g, i) => { const s = geyAt(g, t); if (s.st === 'up' && this.gey[i] !== s.n) { this.gey[i] = s.n; this.ev('geyser', { x: g.x, y: g.y, k: g.kind }); for (const f of this.near(g.x, g.y, g.r)) { this.hurt(f, g.kind === 'lava' ? 0.07 : 0.05, 'geyser'); if (!f.alive) continue; if (g.kind === 'lava') f.st.burn = { until: t + 2.2, src: null }; else f.st.burn = null; this.push(f, g.x, g.y, 12); S.float(f, 0.7, true); } this.touch(g.kind === 'lava' ? 'fire' : 'water', g.x, g.y, g.r, null); } });
      if (this.gust) { const w = this.gust; if (w.until <= t) this.gust = null; else { const q = Math.min(1, (t - w.t0) / 0.8); for (const f of al) if (!(f.item === 'heavy' || f.elite)) this.shift(f, w.dir * GUST * q * dt, 0); } } // Sturmböe
      // Wetter
      if (this.wx) {
        const w = this.wx, W = WEATHER[w.k]; if (w.until <= t) { this.wx = null; this.ev('clear', { k: w.k }); if (this.baseWx) this.weather(this.baseWx, Infinity); } // Wettermaschine vorbei: das eigentliche Wetter kommt zurück
        else {
          if (w.next <= t) {
            w.next = t + 1;
            if (W.dps) for (const f of al) if (f.alive && !W.imm.includes(f.ck) && !W.imm.includes(f.ck2)) this.hurt(f, W.dps, 'weather');
            if (w.k === 'rain') { for (const g of this.grass) if (g.st === 'burn') { g.st = 'ash'; g.until = t + 9; this.ev('douse', { x: g.x, y: g.y }); } for (const o of S.rocks) o.burn = 0; for (const f of al) if (f.st.burn) f.st.burn = null; }
            if (w.k === 'storm' && al.length) { const f = al[Math.floor(S.rnd() * al.length)], rod = S.rocks.find(o => o.kind === 'coil' && o.hp > 0 && S.rnd() < 0.5), x = rod ? rod.x : f.x + (S.rnd() - 0.5) * 20, y = rod ? rod.y : f.y + (S.rnd() - 0.5) * 14; w.next = t + 1.5; this.warn(x, y, 12, 0.7, 'bolt', L => { for (const g of L) { this.hurt(g, 0.06, 'shock'); if (g.alive) S.paralyze(g, 1.5); } this.touch('electric', x, y, 12, f.alive ? f : null); }); }
          }
        }
      }
      if (this.tide) { const T = this.tide; if (T.until <= t) this.tide = null; else for (const f of al) if (this.inTide(f.x, f.y)) { f.st.slow = Math.max(f.st.slow || 0, t + 0.4); if (T.ch > t && (f.tideZ || 0) <= t) { f.tideZ = t + 0.6; this.hurt(f, 0.03, 'shock', T.a); } } }
      if (this.beam) { const b = this.beam; if (b.until <= t) this.beam = null; else if (t >= b.t0) { const q = (t - b.t0) / (b.until - b.t0); b.x = b.x0 + (b.x2 - b.x0) * q; b.y = b.y0 + (b.y2 - b.y0) * q; if ((b.nx || 0) <= t) { b.nx = t + 1; for (const f of this.near(b.x, b.y, b.r)) S.heal(f, Math.round(f.maxHp * 0.03)); } } }
      for (const m of this.moon) { // Mondblumen: blühen im Wechsel, heilen 3 % pro Sekunde
        if (m.until <= t) { if (m.st === 'bud') this.bloom(m, 'open', 5); else this.bloom(m, 'bud', 8 + S.rnd() * 4); }
        if (m.st === 'open' && m.tk <= t) { m.tk = t + 1; for (const f of this.near(m.x, m.y, m.r)) S.heal(f, Math.round(f.maxHp * 0.03)); }
      }
      if (this.wisps.length) this.wisps = this.wisps.filter(w => { if (w.until <= t) return false; if (t - w.t0 < 0.6) return true; const p = wispAt(w, t), f = al.find(f => f.alive && ell(f.x, f.y, p.x, p.y) < 13); if (!f) return true; this.ev('wisp', p); S.heal(f, Math.round(f.maxHp * 0.05)); f.st.haste = Math.max(f.st.haste || 0, t + 4); return false; }); // Irrlichter: wer eins berührt, bekommt Tempo und etwas Heilung
      // Geister jagen
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        const g = this.ghosts[i]; if (g.until <= t) { this.ghosts.splice(i, 1); continue; } if (t - g.t0 < 0.6) continue;
        const L = g.a && g.a.alive ? S.foesOf(g.a) : al, f = L.filter(f => f.alive).sort((p, q) => ell(p.x, p.y, g.x, g.y) - ell(q.x, q.y, g.x, g.y))[0]; if (!f) continue;
        const dx = f.x - g.x, dy = f.y - g.y, d = Math.hypot(dx, dy) || 1; g.x += dx / d * 30 * dt; g.y += dy / d * 30 * dt;
        if (d < 9) { this.ev('haunt', { x: f.x, y: f.y }); this.hurt(f, 0.05, 'ghost', g.a); if (f.alive) f.st.slow = Math.max(f.st.slow || 0, t + 3); this.ghosts.splice(i, 1); }
      }
      // brüchiger Boden
      for (const c of this.crumb) {
        if (c.st === 'ok') { let n = 0; for (const f of al) if (f.alive && ell(f.x, f.y, c.x, c.y) <= c.r) n++; if (n) c.load += dt * n; else c.load = Math.max(0, c.load - dt * 0.3); if (c.load >= 1.3) { c.st = 'crack'; c.until = t + 0.8; this.ev('crack', { x: c.x, y: c.y }); } }
        else if (c.st === 'crack') { if (c.until <= t) { c.st = 'hole'; c.t0 = t; c.until = t + 7; this.ev('collapse', { x: c.x, y: c.y, door: c.door }); } }
        else if (c.until <= t) { c.st = 'ok'; c.load = 0; this.ev('mend', { x: c.x, y: c.y }); }
        if (c.st === 'hole') for (const f of al) if (f.alive && !f.hole && !(f.dash && f.dash.until > t) && !(f.liftUntil > t) && !(f.floatUntil > t) && ell(f.x, f.y, c.x, c.y) <= c.r - 1) this.fallIn(f);
      }
      if (this.well) this.wellStep(this.well, t); if (this.flag1) this.flagStep(this.flag1, dt); if (this.anvil && !(this.anvil.devT > t)) { const f = this.near(this.anvil.x, this.anvil.y, 22).find(f => typ(f, 'fire') || typ(f, 'metal')); if (f) this.device(this.anvil, typ(f, 'fire') ? 'fire' : 'metal', f); }
      if (this.anvil && this.anvil.hot > t) for (const f of this.near(this.anvil.x, this.anvil.y, ANVIL_R)) if (!(f.st.rally && f.st.rally.mul > 1.2 && f.st.rally.until > t)) f.st.rally = { until: t + 1.5, mul: 1.2 }; if (this.ram && t > this.ram.t0 + 5) this.ram = null;
      for (const h of this.haz) if (h.k === 'pitch' && h.st === 'burn') for (const f of al) if (f.alive && inHaz(h, f.x, f.y) && !(f.st.burn && f.st.burn.until > t + 0.5)) f.st.burn = { until: t + 1.6, src: this.foe(h.a, f) ? h.a : null };
      if (A.roof && this.rub.length) this.rub = this.rub.filter(q => q.die > t); // Eissplitter schmelzen weg
      if (this.rub.length) for (const f of al) if (f.alive && !(f.flyUntil > t) && !(f.floatUntil > t) && !(f.liftUntil > t) && this.rub.some(q => ell(f.x, f.y, q.x, q.y) < q.r)) f.st.slow = Math.max(f.st.slow || 0, t + 0.2);
      // je Pokémon: Plattform, Zeitblase, Tore, Schalter, Fundstücke, Ebene
      const sl = A.slab && slabAt(A.slab, t), bb = A.bubble && bubbleAt(A.bubble, t);
      for (const f of al) {
        if (!f.alive) continue;
        if (f.slip) { const q = Math.min(1, (t - f.slip.t0) / (f.slip.see ? 0.8 : 0.4)); f.x = f.slip.x0 + (f.slip.x - f.slip.x0) * q; f.y = f.slip.y0 + (f.slip.y - f.slip.y0) * q; if (q >= 1) f.slip = null; }
        if (f.hole) { if (t >= f.hole.t1) { f.x = f.hole.x; f.y = f.hole.y; f.hole = null; f.landT = t; this.ev('land', { x: f.x, y: f.y }); this.hurt(f, 0.1, 'fallen'); if (!f.alive) continue; } else continue; }
        if (sl && inHaz(sl, f.x, f.y) && !(f.kb && f.kb.until > t)) f.x += sl.vx * dt;
        f.tslow = !!(bb && ell(f.x, f.y, bb.x, bb.y) <= bb.r); if (f.tslow && !(f.st.sleep > t)) { f.next += dt * 0.5; if (f.moves.length > 1) for (const m of f.moves) m.next += dt * 0.5; }
        if (A.ports && !(f.portT > t) && !(f.dash && f.dash.until > t)) for (const p of A.ports) { const i = ell(f.x, f.y, ...p.a) < 8 ? 1 : ell(f.x, f.y, ...p.b) < 8 ? 2 : 0; if (i) { const [x, y] = i === 1 ? p.b : p.a, s = f.tgt && f.tgt.alive ? Math.sign(f.tgt.x - x) || 1 : 1; this.ev('port', { x0: f.x, y0: f.y, x, y, c: p.c }); [f.x, f.y] = S.clampXY(x + s * 10, y + 4, 0.98); f.portT = t + 5; f.kb = null; break; } }
        if (A.sw && t - this.swT > 9 && ell(f.x, f.y, A.sw.x, A.sw.y) < 9) { this.swT = t; this.ev('switch', { x: A.sw.x, y: A.sw.y }); if (A.sw.act === 'arrows') { this.arrows(f); for (const h of this.haz) if (h.k === 'spikes') this.set(h, 'down', 5); } else this.totem(f); }
        for (let i = this.picks.length - 1; i >= 0; i--) { const p = this.picks[i]; if (p.until <= t) { this.picks.splice(i, 1); continue; } if (t - p.t0 > 0.4 && ell(f.x, f.y, p.x, p.y) < 12 && !(FUND_COL[p.k] && f.team !== 'p')) { this.picks.splice(i, 1); this.take(f, p.k); } }
        if (f.hop) { const h = f.hop, q = Math.min(1, (t - h.t0) / (h.t1 - h.t0)); f.x = h.x0 + (h.x - h.x0) * q; f.y = h.y0 + (h.y - h.y0) * q; if (q >= 1) f.hop = null; }
        else for (const p of this.pads) if (t - p.t0 > PAD_CD && !(f.padT > t) && t - f.enterT > 1 && ell(f.x, f.y, p.x, p.y) < p.r) { // Eisenkugel und Elite sind zu schwer, Schwebende und Springende berühren ihn nicht
          if (f.elite || f.item === 'heavy') { p.t0 = t; f.padT = t + 4; } else if (!(f.dash && f.dash.until > t) && !(f.liftUntil > t) && !(f.floatUntil > t) && !(f.holdUntil > t) && !(f.st.root > t) && !S.magOn(f)) this.hop(f, p); break; }
        if (A.strom || A.see) { f.z = 0; if (!f.slip && !(f.dash && f.dash.until > t) && !(f.kb && f.kb.until > t) && !f.hop && !(f.liftUntil > t) && !(f.floatUntil > t) && !(f.flyUntil > t) && cellAt(A, f.x, f.y).w) { const [x, y] = this.ufer(f.x, f.y); if (Math.hypot(x - f.x, y - f.y) < 5) { f.x = x; f.y = y; } else if (A.see) this.nass(f, null); else f.slip = { x0: f.x, y0: f.y, x, y, t0: t }; } } // nach einem Sprung über dem Strom: ans nächste Ufer. Hinein fällt nur, wer gestoßen wird
        else if (A.levels) { const c = cellAt(A, f.x, f.y); if (c.w && !(f.dash && f.dash.until > t) && !(f.kb && f.kb.until > t)) { if (c.raus) [f.x, f.y] = c.raus; else f.y = c.l.y1 + c.l.h + 2; f.z = c.z; } else f.z = c.z; }
      }
    }
    take(f, k) { const t = this.sim.t; if (BERRY_COL[k] && f.team === 'p') this.sim.beerenN = (this.sim.beerenN || 0) + 1; /* Aufträge */ if (FUND_COL[k]) { (this.sim.funde = this.sim.funde || []).push({ k, von: f.cid }); this.ev('pick', { x: f.x, y: f.y, k }); return; } if (this.soll(f, k)) { const H = this.sim.aufH = this.sim.aufH || {}; H[k] = (H[k] || 0) + 1; this.ev('pick', { x: f.x, y: f.y, k }); return; } /* Auftrag vom Aprikoko-Hersteller: die Beere geht direkt hinein */ if (BERRY_COL[k] && this.full(f, k)) { (f.snack = f.snack || []).push(k); this.sim.eat(f, k); return; } this.ev('pick', { x: f.x, y: f.y, k }); if (BERRY_COL[k]) { f[f.berry ? 'berry2' : 'berry'] = k; this.sim.nibble(f); } else if (k === 'heal') this.sim.heal(f, Math.round(f.maxHp * 0.12)); else if (k === 'haste') f.st.haste = Math.max(f.st.haste || 0, t + 4); else if (k === 'shield') f.st.shield = Math.max(f.st.shield || 0, t + 6); else f.st.rally = { until: t + 6, mul: 1.2 }; }
    fallIn(f) { const S = this.sim, t = S.t, [x, y] = S.randomSpot(24); f.kb = null; f.dash = null; f.hole = { t0: t, t1: t + 0.9, x0: f.x, y0: f.y, x, y }; f.liftUntil = Math.max(f.liftUntil || 0, t + 0.9); this.stun(f, 1.3); this.ev('fallin', { x: f.x, y: f.y }); }
    // Umgebung schiebt: nie über den Rand, nie durch Mauern
    shift(f, dx, dy) { const S = this.sim, [ox, oy] = [f.x, f.y]; f.x += dx; f.y += dy; S.clamp(f); this.walls(f, ox, oy); }
    inTide(x, y) { if (!this._in) this._in = growShape(this.A.feet, -FLUT_W); return !inShape(this._in, x, y) && inShape(this.A.feet, x, y); }

    // ---- Bewegung ----
    // Ziel über Umwege: Treppen (Ebenen) oder Tor, wenn der Weg dadurch deutlich kürzer wird
    aim(f, b) {
      const A = this.A, t = this.sim.t; if (this.eig && this.eig.aim) { const q = this.eig.aim(f, b); if (q) return q; }
      if (A.levels && !this.maze) {
        // Der Wegpunkt hängt vom Standort ab und kann an Treppenecken hin und her springen: Wer 1,2 s nicht vom Fleck kommt,
        // läuft danach stur von Zelle zu Zelle (Mauern und Gedränge zählen dabei nicht), bis der Weg zum Ziel frei ist
        if (!f.spot || Math.hypot(f.x - f.spot[0], f.y - f.spot[1]) > 6) f.spot = [f.x, f.y, t];
        else if (t - f.spot[2] > 1.2 && !(f.track > t)) { f.spot = [f.x, f.y, t]; f.track = t + 2; f.cell = null; }
        if (f.track > t) {
          const N = navOf(A), to = N.idx(b.x, b.y), D = to < 0 ? null : N.field(to), near = c => Math.hypot(c[0] - f.x, c[1] - f.y) < 3;
          if (!D || wide(A, f.x, f.y, b.x, b.y)) f.track = 0;
          else {
            if (!f.cell || near(f.cell.at) || t > f.cell.t1) {
              const at = f.cell && near(f.cell.at), cur = at ? f.cell.i : N.idx(f.x, f.y); let i = cur; if (at || (cur >= 0 && near(N.ctr(cur)))) for (const j of N.nb[cur]) if (D[j] >= 0 && (D[i] < 0 || D[j] < D[i])) i = j;
              f.cell = i >= 0 && D[i] >= 0 ? { i, at: N.ctr(i), t1: t + 1.5 } : null; f.track = f.cell ? t + 2 : 0;
            }
            if (f.cell && D[f.cell.i] > 0) return f.cell.at;
          }
        }
        return waypoint(A, f.x, f.y, b.x, b.y);
      }
      if (this.maze) {
        if (A.warp && A.ports && !(f.portT > t)) { // Teleporter: nur wenn der Weg damit deutlich kürzer wird; alle 0,5 s neu geprüft
          if (!(f.warpT > t)) { f.warpT = t + 0.5; f.warp = null; if (Math.hypot(b.x - f.x, b.y - f.y) > 130) { const d = this.maze.len(f.x, f.y, b.x, b.y); for (const p of A.ports) for (const [u, v] of [[p.a, p.b], [p.b, p.a]]) { const e = this.maze.len(f.x, f.y, ...u), g = this.maze.len(...v, b.x, b.y); if (d > 0 && e >= 0 && g >= 0 && e + g + 4 < d * 0.7) f.warp = u; } } }
          if (f.warp) return this.maze.way(f, ...f.warp) || f.warp;
        }
        const w = this.maze.way(f, b.x, b.y); f.shut = !w; if (!w || w[0] !== b.x || w[1] !== b.y) { // klemmt er 1,5 s in einer Nische zwischen Mauer und Rand, steigt er auf die nächste freie Stelle
          if (!f.spot || Math.hypot(f.x - f.spot[0], f.y - f.spot[1]) > 5) f.spot = [f.x, f.y, t]; else if (t - f.spot[2] > 1.5) { f.spot = null; let i = (this.maze.fresh(), this.maze.idx(f.x, f.y)); if (i < 0 && A.tief) { this.maze.L = false; i = this.maze.idx(f.x, f.y); this.maze.L = true; } // aus einem Winkel ohne Ausgang klettert er auch nach oben
          if (i >= 0) { const [x, y] = this.maze.N.ctr(i); if (Math.hypot(x - f.x, y - f.y) > 4) f.slip = { x0: f.x, y0: f.y, x, y, t0: t }; } }
        } else f.spot = null;
        return w || [b.x, b.y];
      } // shut: ringsum eingemauert, dann schlägt er durch die Mauer
      if (A.ports && !(f.portT > t)) { const d = Math.hypot(b.x - f.x, b.y - f.y); for (const p of A.ports) for (const [u, v] of [[p.a, p.b], [p.b, p.a]]) if (Math.hypot(u[0] - f.x, u[1] - f.y) + Math.hypot(v[0] - b.x, v[1] - b.y) + 24 < d * 0.7) return u; }
      if (this.pads.length && f.trig <= 60 && !(f.padT > t) && !f.elite && f.item !== 'heavy' && Math.hypot(b.x - f.x, b.y - f.y) > 80) for (const p of this.pads) if (t - p.t0 > PAD_CD && Math.hypot(p.x - f.x, p.y - f.y) < 40) return [p.x, p.y]; // Nahkämpfer nehmen gern den Sprungpilz
      return [b.x, b.y];
    }
    // Nahkampf reicht nicht durch Mauern
    reach(f, b) { if (this.solid.length && !f.shut && !clearLine(this.solid, f.x, f.y, b.x, b.y, -1)) return false; /* feste Mauer: auch Fernkämpfer brauchen freie Sicht */ if (this.maze) return f.trig > 60 || (this.A.levels && !lineWalk(this.A, f.x, f.y, b.x, b.y) ? false : f.shut) || (!this.A.levels || lineWalk(this.A, f.x, f.y, b.x, b.y)) && clearLine(this.sim.rocks, f.x, f.y, b.x, b.y, -3); return !this.A.levels || f.trig > 60 || lineWalk(this.A, f.x, f.y, b.x, b.y); }
    night(f) { return this.wx && this.wx.k === 'dark' && typ(f, 'dark') ? 2 : 1; } // Finsternis-Pokémon sehen im Dunkeln: doppelte statt verkürzter Reichweite
    rng(f) { if (f.trig > 60 && !(f.def && f.def.self) && this.night(f) > 1) return 2; const W = this.wx && WEATHER[this.wx.k]; return W && W.rng && f.trig > 60 ? W.rng : 1; }
    imDunkeln(f) { return !!this.fin && this.fin.k === 'melanie' && typ(f, 'dark') && this.sim.t > this.fin.t0 + 1 && !imMond(f.x, f.y, this.sim.t); } // Melanies Finsternis: 20 % Ausweichchance
    speed(f) { const W = this.wx && WEATHER[this.wx.k], F = this.fin; return (F && F.k === 'wassili' && !typ(f, 'water') && !(f.flyUntil > this.sim.t) ? 1 - PEGEL_BREMSE * pegel(this.sim.t - F.t0) : 1) * (this.imRaum(f) ? raumTempo(f) : 1) * (f.tslow ? 0.5 : 1) * (W && W.spd && !typ(f, 'ice') ? W.spd : 1) * (this.eig ? this.eig.speed(f) : 1); }
    // freier Platz: keine Mauer, keine Gefahr, kein Loch
    free(x, y) { return !cellAt(this.A, x, y).w && !this.haz.some(h => !h.off && inHaz(h, x, y)) && !this.crumb.some(c => c.st !== 'ok' && ell(x, y, c.x, c.y) < c.r + 4) && !(this.maze && this.sim.rocks.some(o => ell(x, y, o.x, o.y) < o.r + 9)); }
    // Vorsichtig (Kampfstil): kann f geradeaus dorthin zurückweichen?
    open(f, x, y) { return this.free(x, y) && (!this.A.levels || lineWalk(this.A, f.x, f.y, x, y)) && !this.sim.rocks.some(o => ell(o.x, o.y, x, y) < o.r + 9); }
    // Gefahren ausweichen: Warnkreise, Löcher, brennendes Gras; Fundstücke und Heilung anlaufen
    steer(f, vx, vy) {
      const t = this.sim.t, out = (x, y, rx, ry, w) => { const hx = (f.x - x) / rx, hy = (f.y - y) / ry, d = Math.hypot(hx, hy) || 0.01; if (d < 1) { const nx = hx / d, ny = hy / d, p = vx * nx + vy * ny; if (p < 0) { vx -= p * nx; vy -= p * ny; } vx += nx * w * (1.2 - d); vy += ny * w * (1.2 - d); } };
      for (const d of this.danger) if (d.row) { if (Math.abs(f.y - d.y) < 12 && !(d.x1 && f.x > d.x1 + 10)) vy += (f.y < d.y ? -1 : 1) * 1.1; } else out(d.x, d.y, d.r + 6, (d.r + 6) * 0.8, 1.6);
      for (const c of this.crumb) if (c.st !== 'ok') out(c.x, c.y, c.r + 8, c.r * 0.75 + 7, 1.6);
      for (const g of this.grass) if (g.st === 'burn') out(g.x, g.y, g.rx + 7, g.ry + 6, 1.4);
      for (const c of this.clouds) out(c.x, c.y, c.r + 5, c.r * 0.75 + 4, 0.9);
      for (const o of this.sim.rocks) if (o.burn) out(o.x, o.y, o.r + 16, o.r + 12, 1.1);
      if (this.twist) { const w = this.twist; for (const d of [0, 0.35, 0.7]) { const p = twistAt(this.A, w, t + d); if (t > w.t0 + 0.4) out(p.x, p.y, TW_R + 10, (TW_R + 10) * 0.8, 1.5); } } // Windhose: ihr und der Stelle davor ausweichen
      if (this.fin) for (const q of this.fin.L) { const k = this.fin.k; if (k === 'narcisse' ? !typ(f, 'water') : k === 'tara' ? !typ(f, 'psychic') && !typ(f, 'fairy') : k !== 'antonia' && f.team === 'p' && k !== 'lucian') { const r = (k === 'narcisse' ? STRUDEL_R : k === 'tara' ? NEBEL_R * 0.8 : WIND_R) + 6; out(q.x, q.y, r, r * 0.78, 0.8); } } // Stadion: Strudel, Nebel und Wirbelwinde halb ausweichen
      if (this.A.geys) for (const g of this.A.geys) if (geyAt(g, t).st === 'warn') out(g.x, g.y, g.r + 6, g.r * 0.75 + 5, 1.5);
      if (this.eig) { const q = this.eig.steer(f, vx, vy, out); if (q) { if (q[2]) return [q[0], q[1]]; vx = q[0]; vy = q[1]; } }
      const woge = this.surf || this.wave, wd = this.surf ? 1 : this.wave && this.wave.dir; // vor Kältewelle und Brandung hinter die nächste Deckung
      if (woge && !typ(f, this.surf ? 'water' : 'ice') && !woge.hit.has(f) && !(this.surf ? t > woge.t0 + SURF_WARN + SURF_RUN || f.x > SURF_X || this.drySpot(f) : this.sheltered(f, wd))) {
        let q = null, qd = 62; for (const o of this.sim.rocks) { const p = lee(o, wd), d = p ? Math.hypot(p.x - f.x, p.y - f.y) : 99; if (d < qd && inShape(this.A.feet, p.x, p.y)) { qd = d; q = p; } }
        if (q) { const w = this.maze && this.maze.way(f, q.x, q.y) || [q.x, q.y], d = Math.hypot(w[0] - f.x, w[1] - f.y) || 1; return [vx * 0.2 + (w[0] - f.x) / d * 1.2, vy * 0.2 + (w[1] - f.y) / d * 1.2]; }
      }
      if (this.A.strom) { const S = this.A.strom; if (f.y > S.y0 && f.y < S.y1) { const b = S.br.find(b => f.x >= b.x0 && f.x <= b.x1), d = b ? f.x - (b.x0 + b.x1) / 2 : 0; if (Math.abs(d) > 15) vx -= Math.sign(d) * 0.7; } else if (!S.br.some(b => f.x > b.x0 - 6 && f.x < b.x1 + 6)) { if (f.y <= S.y0 && f.y > S.y0 - 13) vy -= 0.8; else if (f.y >= S.y1 && f.y < S.y1 + 13) vy += 0.8; } } // Abstand zur Kante
      const low = f.hp < f.maxHp * 0.6;
      let g = null; const S = this.sim, wide1 = low && S.teams && f.style === 'gather' && !(f.gatherNo > t); // Sammler: bei wenig KP zählt die ganze Arena
      let gd = wide1 ? 400 : low ? 70 : 34; for (const p of this.picks) { if (!this.wants(f, p.k)) continue; const d = Math.hypot(p.x - f.x, p.y - f.y) * (BERRY_COL[p.k] && !this.full(f, p.k) ? (low ? 0.65 : 0.32) : 1); if (d < gd) { gd = d; g = p; } }
      for (const w of this.wisps) { const p = wispAt(w, t), d = Math.hypot(p.x - f.x, p.y - f.y); if (d < Math.min(gd, 40)) { gd = d; g = p; } }
      if (!g && low) for (const m of this.moon) if (m.st === 'open' && m.until > t + 1) { const d = Math.hypot(m.x - f.x, m.y - f.y); if (d < (wide1 ? 400 : 80) && d > 8) g = m; }
      if (!g && low) for (const h of this.haz) if (h.k === 'spring') { const d = Math.hypot(h.x - f.x, h.y - f.y); if (d < (wide1 ? 400 : 80) && d > 8) g = h; }
      if (!g && this.anvil && this.anvil.hot > t + 1 && !(f.st.rally && f.st.rally.until > t)) { const q = this.anvil, d = Math.hypot(q.x - f.x, q.y - f.y); if (d < 70 && d > 18) g = q; } // glühender Amboss lockt
      const W = this.well; if (W && W.st === 'full' && !g && low) { const d = Math.hypot(W.x - f.x, W.y - f.y); if (d < (wide1 ? 400 : 90) && d > 26) g = W; }
      if (W && (W.st === 'toxic' || W.st === 'charged')) out(W.x, W.y, WELL_R + 4, WELL_R * 0.75 + 4, 0.9);
      if (wide1 && !g) { // nichts liegt herum: am nächsten Beerenbusch, an der Palme oder am Schnapper rütteln, bis etwas herausfällt
        let od = 400; for (const o of S.rocks) { if (!(o.hp > 0) || !(o.loot === 'heal' || o.loot === 'berry')) continue; const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < od) { od = d; g = o; } }
        if (g && ell(f.x, f.y, g.x, g.y) < g.r + 13 && !(f.shakeT > t)) {
          f.shakeT = t + 0.5; if (g.kind !== 'palm') S.hitObst(g, g.maxHp * 0.34, f, 'normal'); else if ((g.shake = (g.shake || 0) + 1) >= 3) { const o = g; o.loot = null; this.drop(this.berry(), o.x + (f.x < o.x ? -10 : 10), o.y + 8); } else S.events.push({ e: 'ohit', o: g, t }); // Palmen kippen dabei nicht um
        }
      }
      if (wide1 && g) { // kommt er 7 s lang nicht hin, kämpft er erst einmal weiter
        if (!f.gatherT || t - f.gatherL > 1) f.gatherT = t; f.gatherL = t; if (t - f.gatherT > 7) { f.gatherNo = t + 8; f.gatherT = 0; }
        if (this.A.levels) { const w = waypoint(this.A, f.x, f.y, g.x, g.y); g = { x: w[0], y: w[1] }; }
      }
      if (g && this.maze) { const w = this.maze.way(f, g.x, g.y); if (w) g = { x: w[0], y: w[1] }; }
      if (g) { const d = Math.hypot(g.x - f.x, g.y - f.y) || 1; vx = vx * 0.35 + (g.x - f.x) / d; vy = vy * 0.35 + (g.y - f.y) / d; }
      return [vx, vy];
    }
    // steht der Punkt sicher über einer Fläche (Scholle)?
    safe(f) { if (f.hop) return true; const s = this.A.slab; return !!s && inHaz(slabAt(s, this.sim.t), f.x, f.y); }
    // nach dem Laufen: Mauern und Treppenseiten sind zu, sonst an der Kante entlanggleiten
    walls(f, ox, oy) { const A = this.A; if (!A.levels || f.track > this.sim.t || canStep(A, ox, oy, f.x, f.y)) return; const { x, y } = f; if (canStep(A, ox, oy, x, oy)) f.y = oy; else if (canStep(A, ox, oy, ox, y)) f.x = ox; else { f.x = ox; f.y = oy; } }
    // Rückstoß: von oben nach unten fällt man, von unten prallt man ab
    // Brunos Boxring (Wunsch von Jan): alle fliegen im hohen Bogen hinein, sobald er erscheint, und keiner kommt mehr hinaus. Die Aufstellung bleibt, nur enger. Wer gräbt, fliegt oder eingewechselt wird, kommt nach
    inRing(F, t, al) {
      const X = RING_X - 3, Y = RING_Y - 3; for (const f of al) {
        if (!f.alive || t - f.enterT < 0.5 || f.hole || f.sh || f.hop || f.flyUntil > t || (!f.imRing && (f.liftUntil > t || f.floatUntil > t || f.holdUntil > t))) continue;
        const u = Math.max(-X, Math.min(X, f.x - 108)), v = Math.max(-Y, Math.min(Y, f.y - 212)), weg = Math.hypot(f.x - 108 - u, f.y - 212 - v); if (!weg) { f.imRing = true; continue; }
        if (f.imRing && (weg < 14 || (f.dash && f.dash.until > t) || f.liftUntil > t || f.floatUntil > t || f.holdUntil > t)) { f.x = 108 + u; f.y = 212 + v; continue; }
        const x = 108 + Math.max(-1, Math.min(1, (f.x - 108) / 100)) * (RING_X - 16), y = 212 + Math.max(-1, Math.min(1, (f.y - 212) / 120)) * (RING_Y - 14);
        f.kb = null; f.dash = null; f.hop = { t0: t, t1: t + HOP, x0: f.x, y0: f.y, x, y }; f.flyUntil = Math.max(f.flyUntil || 0, t + HOP); f.busyUntil = Math.max(f.busyUntil || 0, t + HOP); this.ev('wurf', { x: f.x, y: f.y });
      }
    }
    // Brunos Boxring: Rückstoß über die Seile prallt zurück
    ringSeil(f, ox, oy) {
      const t = this.sim.t, kb = f.kb, drin = (x, y) => Math.abs(x - 108) < RING_X && Math.abs(y - 212) < RING_Y; if (!kb || t < this.fin.t0 + 1 || drin(ox, oy) === drin(f.x, f.y)) return;
      const quer = (Math.abs(ox - 108) < RING_X) !== (Math.abs(f.x - 108) < RING_X), s = quer ? Math.sign(f.x - 108) : Math.sign(f.y - 212); this.ev('seil', { x: quer ? 108 + s * RING_X : f.x, y: quer ? f.y : 212 + s * RING_Y, quer, s, dir: Math.sign(quer ? kb.vx : kb.vy) });
      f.x = ox; f.y = oy; f.kb = { vx: quer ? -kb.vx : kb.vx, vy: quer ? kb.vy : -kb.vy, until: Math.max(kb.until, t + 0.2), src: kb.src }; f.seilT = t; if (!(f.seilWeh > t)) { f.seilWeh = t + 1; this.hurt(f, 0.06, 'crash', kb.src); }
    }
    kbWalls(f, ox, oy) {
      if (this.eig && this.eig.wand) return this.eig.wand(f);
      if (this.fin && this.fin.k === 'bruno') return this.ringSeil(f, ox, oy);
      const A = this.A, t = this.sim.t; if (A.strom) return this.kante(f, ox, oy); if (A.see) { if (!cellAt(A, f.x, f.y).w) return; if (f.kb && !f.kb.fling && !cellAt(A, ox, oy).w && Math.hypot(f.kb.vx, f.kb.vy) < 90) { f.x = ox; f.y = oy; } else this.nass(f, f.kb && f.kb.src); return; } /* leichte Stöße enden am Ufer */ if (!A.levels || canStep(A, ox, oy, f.x, f.y)) return;
      const a = cellAt(A, ox, oy), b = cellAt(A, f.x, f.y), za = Math.ceil(a.z), zb = Math.floor(b.z);
      if (zb < za && !a.w) { if (b.raus) [f.x, f.y] = b.raus; else if (b.w) f.y = b.l.y1 + b.l.h + 3; const src = f.kb && f.kb.src; f.kb = null; f.z = zb; f.dropT = t; this.ev('drop', { x: f.x, y: f.y, y0: oy }); this.stun(f, 0.35); this.hurt(f, 0.06, 'fallen', src); }
      else { f.x = ox; f.y = oy; f.kb = null; }
    }
    // ---- Kampf ----
    dmg(a, b, k, area) { // Wetter, Höhe, Haus (Flächen hallen zwischen den Mauern)
      let m = area && a !== b && this.A.houses && this.cover(this.houseAt(b.x, b.y)) ? HOUSE_AREA : 1; const W = this.wx && WEATHER[this.wx.k]; if (W) { if (W.up === k) m *= WX_UP; if (W.down === k) m *= WX_DOWN; }
      if (this.A.levels && a !== b) { const d = (a.z || 0) - (b.z || 0); if (d >= 0.5) m *= HIGH; else if (d <= -0.5) m *= LOW; }
      return m;
    }
    kb(f) { for (const h of this.haz) if (h.slick && inHaz(h, f.x, f.y)) return 1.3; return 1; }
    hide(f) { for (const g of this.grass) if (g.st === 'norm' && inHaz(g, f.x, f.y)) return 0.2; for (const h of this.haz) if (h.st === 'steam' && inHaz(h, f.x, f.y)) return 0.3; if (this.A.houses) return Math.min(0.3, HOUSE_HIDE * this.cover(this.houseAt(f.x, f.y))); return this.petal ? 0.25 : 0; }
    // Spiegel: Angriff springt auf den nächsten anderen Gegner
    mirror(o, a, d, dmg) { const S = this.sim, f = S.foesOf(a).filter(f => dist(f, o) < 130).sort((p, q) => dist(p, o) - dist(q, o))[0]; o.actT = S.t; if (!f) return; this.ev('mirror', { x0: o.x, y0: o.y - 14, x: f.x, y: f.y - 12, k: d.k || a.k }); S.hitUnit(a, f, dmg * 0.7, d, { fx: 0.4 }); }
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ======== Eigene Regeln einzelner Arenen: E = Env. Je Klasse: touch, broken, event (true = erledigt), step, steer ([x, y, sofort?]), speed, dazu freiwillig aim und wand (Stoß gegen den Rand) ========
  // ---- Rocket-Versteck ----
  // Pfeilplatten: Umkreis, Tempo, Pause je Pokémon, so lange umgekehrt (und Pause danach), Schaden beim Rammen
  const PF_R = 9, PF_V = 175, PF_CD = 4.5, PF_UM = 8, PF_UMCD = 4, PF_HIT = 0.05;
  // Sicherheitslaser: Vorwarnung, Dauer, halbe Höhe der sicheren Streifen, Schaden · Klon-Tank: Umkreis, Schaden, so lange liegt die Flüssigkeit · Gaswolke, Kran
  const LAS_WARN = 1.8, LAS_RUN = 2.8, LAS_H = 17, LAS_HIT = 0.06, KLON_R = 62, KLON_HIT = 0.07, KLON_T = 14, GAS_R = 25, GAS_HIT = 0.07, KRAN_R = 17, KRAN_MAX = 4;
  const laserX = (w, t) => { const q = (t - w.t0 - LAS_WARN) / LAS_RUN; return w.dir > 0 ? -34 + q * 284 : 250 - q * 284; };
  // Rutschbahn ab Platte p: Punkte bis zur Stopp-Platte oder Wand. um = Pfeile umgekehrt
  const BAHNEN = new Map(), pfeilBahn = (A, p, um) => {
    const key = p.x + ',' + p.y + um; let L = BAHNEN.get(key); if (L) return L; L = []; let q = p;
    for (let n = 0; n < 5; n++) { const [dx, dy] = um ? q.u : q.d; let z = null, bd = 1e9; for (const e of [...A.pfeile, ...A.stopp]) { const a = (e.x - q.x) * dx + (e.y - q.y) * dy, b = Math.abs((e.x - q.x) * dy - (e.y - q.y) * dx); if (e !== q && a > 1 && b < 3 && a < bd) { bd = a; z = e; } }
      if (!z) { let a = 0; while (a < 320 && inShape(A.feet, q.x + dx * (a + 3), q.y + dy * (a + 3))) a += 3; L.push({ x: q.x + dx * a, y: q.y + dy * a, wand: true }); break; } L.push(z); if (!z.d || z === p) break; q = z; }
    BAHNEN.set(key, L); return L;
  };
  class Rocket {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.um = -99; this.umT = -9; this.laser = null; this.drehT = -9; }
    umkehr() { const t = this.S.t; if (t < this.um + PF_UMCD) return; this.um = t + PF_UM; this.drehT = t; this.E.ev('umkehr', { x: 108, y: 150 }); }
    get dreht() { return this.um > this.S.t; }
    touch(k, x, y, r, a) {
      const E = this.E; if (k === 'electric' && this.A.pfeile.some(p => ell(p.x, p.y, x, y) <= r + PF_R)) this.umkehr();
      if (k === 'fire') for (let i = E.clouds.length - 1; i >= 0; i--) { const c = E.clouds[i]; if (!c.gas || this.S.t - c.t0 < 0.3 || ell(c.x, c.y, x, y) > r + c.r * 0.7) continue; E.clouds.splice(i, 1); E.ev('gas', { x: c.x, y: c.y, r: c.r * 1.2 }); for (const f of E.near(c.x, c.y, c.r * 1.2)) { E.hurt(f, GAS_HIT, 'gas', a); if (f.alive) E.push(f, c.x, c.y, 14, a); } }
    }
    broken(o, a) {
      const E = this.E, t = this.S.t; if (o.kind === 'pult') return this.umkehr(); if (o.kind !== 'klontank') return;
      E.ev('klon', { x: o.x, y: o.y, r: KLON_R }); for (const f of E.near(o.x, o.y, KLON_R)) { if (!typ(f, 'psychic')) E.hurt(f, KLON_HIT, 'blast', a); if (f.alive) E.push(f, o.x, o.y, 24, a); }
      E.haz.push({ k: 'klon', x: o.x, y: o.y, rx: 34, ry: 21, dps: 0, st: 'norm', base: 'norm', until: 0, cd: t + 1, t0: t, die: t + KLON_T, tk: t + 1, off: true });
    }
    event(k, spot) {
      const E = this.E, S = this.S, t = S.t, rnd = S.rnd;
      if (k === 'laser') { const u = (rnd() - 0.5) * 30; this.laser = { t0: t, dir: rnd() < 0.5 ? -1 : 1, L: [124 + u, 212 + u, 300 + u], hit: new Set() }; return true; }
      if (k === 'giftgas') { const D = [...this.A.duesen]; for (let i = 0; i < 4; i++) { const [x, y] = D.splice(Math.floor(rnd() * D.length), 1)[0]; this.later(t + 0.2 + i * 0.5, () => { E.warn(x, y, GAS_R, 1.2, 'gas', () => E.clouds.push({ gas: true, x, y, r: GAS_R, t0: S.t, until: S.t + 5, next: S.t + 0.4 })); }); } return true; }
      if (k === 'kran') { for (let i = 0; i < 2; i++) { let p = spot(); for (let n = 0; n < 14 && !this.platz(...p); n++) p = S.randomSpot(18); if (!this.platz(...p)) continue; const [x, y] = p;
          this.later(t + 0.2 + i * 0.9, () => E.warn(x, y, KRAN_R, 1.5, 'kran', L => { for (const f of L) { E.hurt(f, 0.08, 'rockfall'); if (f.alive) { E.push(f, x, y, 14); E.stun(f, 0.3); } } if (S.rocks.filter(o => o.kran && o.hp > 0).length < KRAN_MAX) S.rocks.push({ x, y, r: 7, kind: 'rkiste', hp: 50, maxHp: 50, t0: S.t, until: Infinity, obst: true, loot: 'mix', kran: true, v: i }); })); } return true; }
      return false;
    }
    later(at, fn) { this.E.later(at, fn); }
    // freie Stelle für eine Kiste: nicht auf Platten, Tank oder anderen Kisten
    platz(x, y) { return ![...this.A.pfeile, ...this.A.stopp].some(p => ell(p.x, p.y, x, y) < 24) && !this.S.rocks.some(o => ell(o.x, o.y, x, y) < o.r + 24) && inShape(growShape(this.A.feet, -14), x, y); }
    fest(f) { const t = this.S.t; return f.elite || f.item === 'heavy' || this.S.magOn(f) || f.floatUntil > t || f.liftUntil > t || f.flyUntil > t || f.holdUntil > t || !!f.hop || !!f.hole || !!f.sh || (f.dash && f.dash.until > t); }
    ende(f, wand) { const t = this.S.t; f.rutsch = null; f.kb = null; f.pfT = t + PF_CD; this.E.ev('stopp', { x: f.x, y: f.y, wand: !!wand }); }
    step(t, dt, al) {
      const E = this.E, S = this.S, w = this.laser;
      for (const f of al) {
        if (!f.alive) { f.rutsch = null; continue; } const R = f.rutsch;
        if (R) { if (f.kb !== R.kb || this.fest(f)) { f.rutsch = null; f.pfT = t + PF_CD; continue; } // weggestoßen oder hochgehoben
          let z = R.L[R.i], d = Math.hypot(z.x - f.x, z.y - f.y); const weit = Math.hypot(f.x - R.x, f.y - R.y); R.stau = weit < PF_V * dt * 0.3 ? R.stau + dt : 0; R.x = f.x; R.y = f.y;
          if (d <= PF_V * dt * 1.1) { f.x = z.x; f.y = z.y; if (++R.i >= R.L.length) { this.ende(f, z.wand); continue; } z = R.L[R.i]; d = Math.hypot(z.x - f.x, z.y - f.y) || 1; E.ev('weiche', { x: f.x, y: f.y }); } else if (R.stau > 0.1) { this.ende(f, true); continue; } // Kiste oder Gedränge im Weg
          const ux = (z.x - f.x) / d, uy = (z.y - f.y) / d; f.kb = R.kb = { vx: ux * PF_V, vy: uy * PF_V, until: t + 0.12, src: null }; f.busyUntil = Math.max(f.busyUntil || 0, t + 0.06); f.dash = null;
          for (const b of al) if (b.alive && !R.hit.has(b) && E.foe(f, b) && ell(b.x, b.y, f.x, f.y) < 20) { R.hit.add(b); E.ev('ramm', { x: b.x, y: b.y }); E.hurt(b, PF_HIT, 'crash', f); if (b.alive && !b.rutsch) E.push(b, f.x - ux * 14, f.y - uy * 14, 14, f); }
        } else if (!(f.pfT > t) && t - f.enterT > 1 && !this.fest(f)) { const p = this.A.pfeile.find(p => ell(f.x, f.y, p.x, p.y) < PF_R); if (p) { const L = pfeilBahn(this.A, p, this.dreht), z = L[0], d = Math.hypot(z.x - f.x, z.y - f.y) || 1; if (L.length === 1 && d < 20) continue; f.rutsch = { L, i: 0, t0: t, x: f.x - 99, y: f.y, stau: 0, hit: new Set() }; f.kb = f.rutsch.kb = { vx: (z.x - f.x) / d * PF_V, vy: (z.y - f.y) / d * PF_V, until: t + 0.12, src: null }; E.ev('pfeil', { x: p.x, y: p.y }); } }
      }
      if (w) { const x = laserX(w, t); if (t > w.t0 + LAS_WARN + LAS_RUN + 0.3) this.laser = null; else if (t > w.t0 + LAS_WARN) {
          for (const f of al) if (f.alive && !w.hit.has(f) && Math.abs(f.x - x) < 7) { w.hit.add(f); if (w.L.some(y => Math.abs(f.y - y) <= LAS_H) || f.hop || f.flyUntil > t || f.floatUntil > t) continue; E.ev('laserhit', { x: f.x, y: f.y }); E.hurt(f, LAS_HIT, 'shock'); if (f.alive) S.paralyze(f, 1.5); }
          for (const o of [...S.rocks]) if (o.hp > 0 && !o.secret && !w.hit.has(o) && Math.abs(o.x - x) < 7) { w.hit.add(o); if (!w.L.some(y => Math.abs(o.y - y) <= LAS_H)) S.hitObst(o, 25, null, null); } } }
      for (const h of E.haz) if (h.k === 'klon') { if (h.st !== 'charged') h.off = true; if (h.st !== 'ice') for (const f of al) if (f.alive && f.item !== 'boots' && !E.safe(f) && inHaz(h, f.x, f.y)) f.st.slow = Math.max(f.st.slow || 0, t + 0.6); /* zäh: verlangsamt wie Wasser (Wunsch von Jan) */ if (h.st === 'norm' && h.tk <= t) { h.tk = t + 1; for (const f of al) if (f.alive && inHaz(h, f.x, f.y)) S.heal(f, Math.round(f.maxHp * 0.03)); } }
    }
    // Nahkämpfer nehmen eine Pfeilplatte, wenn sie dadurch schnell an ihr Ziel kommen
    aim(f, b) {
      const t = this.S.t; if (f.trig > 60 || f.pfT > t || f.rutsch || f.elite || f.item === 'heavy') return null; const d0 = Math.hypot(b.x - f.x, b.y - f.y); if (d0 < 74) return null;
      for (const p of this.A.pfeile) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d > 44) continue; const L = pfeilBahn(this.A, p, this.dreht), z = L[L.length - 1]; if (d + Math.hypot(b.x - z.x, b.y - z.y) + 26 < d0) return [p.x, p.y]; } return null;
    }
    speed() { return 1; }
    steer(f, vx, vy) {
      const t = this.S.t, w = this.laser; if (w && t > w.t0 + 0.35 && !w.hit.has(f)) { const x = laserX(w, t); if (t < w.t0 + LAS_WARN || (x - f.x) * w.dir < 8) { let y = 0, d = 1e9; for (const l of w.L) if (Math.abs(l - f.y) < d) { d = Math.abs(l - f.y); y = l; } if (d > LAS_H - 7) return [vx * 0.15, Math.sign(y - f.y) * 1.35, true]; return [vx, Math.abs(f.y + vy * 6 - y) > LAS_H - 7 ? 0 : vy]; } }
      if (f.hp < f.maxHp * 0.6) for (const h of this.E.haz) if (h.k === 'klon' && h.st === 'norm') { const d = Math.hypot(h.x - f.x, h.y - f.y); if (d < 84 && d > 10) return [vx * 0.35 + (h.x - f.x) / d, vy * 0.35 + (h.y - f.y) / d]; }
      return null;
    }
  }
  // ---- Unterwasserruine ----
  // Kuppelwand: kleinstes Tempo, ab dem sie federt, Mindesttempo und Dauer des Rückflugs · Wassereinbruch: Vorwarnung, Dauer, Umkreis, Schaden, so lange liegt die Pfütze · Edelstein: Umkreis, Dauer des Regens, Pause · Blasenquelle: Umkreis, Dauer des Schilds
  const WAND_AB = 30, WAND_V = 120, WAND_T = 0.32, LECK_WARN = 1.6, LECK_T = 2.4, LECK_R = 20, LECK_HIT = 0.05, LACHE_T = 12, STEIN_R = 16, STEIN_T = 8, STEIN_CD = 10, QU_R = 16, BLASE_T = 3.5;
  class Riff {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.lecks = []; this.steinT = 0; this.qn = this.A.quellen.map(() => -1); }
    touch(k, x, y, r, a) { // Wasser weckt den Blauen Edelstein: Regen in der Kuppel
      const E = this.E, t = this.S.t; if (k !== 'water' || !a || E.wxFix || this.steinT > t || ell(x, y, 108, 212) > r + STEIN_R) return;
      this.steinT = t + STEIN_T + STEIN_CD; E.ev('stein', { x: 108, y: 212 }); E.weather('rain', STEIN_T);
    }
    broken() { }
    event(k) { // Wassereinbruch: drei Löcher rings um die Kuppel, das Wasser schießt schräg nach innen
      if (k !== 'leck') return false; const E = this.E, S = this.S, t = S.t, rnd = S.rnd, a0 = rnd() * Math.PI * 2;
      for (let i = 0; i < 3; i++) { const a = a0 + (i + (rnd() - 0.5) * 0.4) * Math.PI * 2 / 3, d = 0.36 + rnd() * 0.26, x = 108 + Math.cos(a) * 118 * d, y = 212 + Math.sin(a) * 112 * d, l = Math.hypot(Math.cos(a) * 118, Math.sin(a) * 112), t0 = t + 0.05 + i * 0.4;
        const q = { a, x, y, ux: -Math.cos(a) * 118 / l, uy: -Math.sin(a) * 112 / l, t0, t1: t0 + LECK_WARN, t2: t0 + LECK_WARN + LECK_T, hit: new Set() }; this.lecks.push(q);
        E.later(t0, () => E.warn(x, y, LECK_R, LECK_WARN, 'leck', () => { q.t1 = S.t; q.t2 = S.t + LECK_T; E.ev('leck', { x, y, a }); E.touch('water', x, y, LECK_R, null); E.haz.push({ k: 'shallow', x, y, rx: 24, ry: 13, dps: 0, slow: true, st: 'norm', base: 'norm', until: 0, cd: S.t + 0.4, t0: S.t, die: S.t + LECK_T + LACHE_T, off: false }); })); }
      return true;
    }
    step(t) {
      const E = this.E, S = this.S; if (this.lecks.length) this.lecks = this.lecks.filter(q => q.t2 > t - 0.6);
      for (const q of this.lecks) if (t >= q.t1 && t < q.t2) for (const f of E.near(q.x, q.y, LECK_R)) { if (q.hit.has(f) || f.hop || f.flyUntil > t) continue; q.hit.add(f); f.st.burn = null; if (typ(f, 'water')) continue; E.ev('spuel', { x: f.x, y: f.y }); E.hurt(f, LECK_HIT, 'geyser'); if (f.alive) S.knock(f, q.ux, q.uy, 26, null); }
      this.A.quellen.forEach((q, i) => { const s = geyAt(q, t); if (s.st !== 'up') return; if (this.qn[i] !== s.n) { this.qn[i] = s.n; E.ev('quelle', { x: q.x, y: q.y }); } for (const f of E.near(q.x, q.y, QU_R)) if (!(f.st.bubble > t) && !(f.quT > t)) { f.quT = t + 5; f.st.bubble = t + BLASE_T; f.st.bubN = 1; E.ev('blase', { x: f.x, y: f.y }); } });
    }
    // Wer gegen die Kuppelwand gestoßen wird, prallt einmal ab (gespiegelt am Rand) und fliegt zurück
    wand(f) {
      const K = this.A.feet.e, kb = f.kb, t = this.S.t; if (!kb || kb.prall || Math.hypot((f.x - K[0]) / K[2], (f.y - K[1]) / K[3]) < 0.985) return;
      let nx = (f.x - K[0]) / (K[2] * K[2]), ny = (f.y - K[1]) / (K[3] * K[3]); const l = Math.hypot(nx, ny); nx /= l; ny /= l; const v = kb.vx * nx + kb.vy * ny; if (v < WAND_AB) return;
      const s = Math.hypot(kb.vx, kb.vy), w = Math.max(WAND_V, Math.min(220, s)) / s; kb.prall = true; f.kb = { vx: (kb.vx - 2 * v * nx) * w, vy: (kb.vy - 2 * v * ny) * w, until: t + WAND_T, src: kb.src, prall: true }; this.E.ev('prall', { x: f.x, y: f.y, nx, ny });
    }
    speed() { return 1; }
    steer() { return null; }
  }
  // ---- Hoenn. Alle Werte von Claude gesetzt ----
  const luftig = (f, t) => !!f.hop || f.flyUntil > t || f.floatUntil > t || f.liftUntil > t || (f.dash && f.dash.until > t);
  const pfuetze = (E, x, y, rx, ry, dur) => { const t = E.sim.t; E.haz.push({ k: 'shallow', x, y, rx, ry, dps: 0, slow: true, st: 'norm', base: 'norm', until: 0, cd: t + 0.4, t0: t, die: t + dur, off: false }); };
  // Wüste: Treibsand, Kakteen, Wunderturm
  const TR_FEST = 8, TR_ZUG = 8, TR_DPS = 0.02, WT_T = 8, WT_RUHE = 14;
  class Wueste {
    constructor(E) { this.E = E; this.S = E.sim; this.A = E.A; this.tr = this.A.trichter.map(q => ({ ...q, hart: -9 })); this.turm = null; this.weg = -9; }
    touch(k, x, y, r) { const t = this.S.t; if (k === 'water') for (const q of this.tr) if (ell(q.x, q.y, x, y) <= r + q.r) { if (!(q.hart > t)) { q.h0 = t; this.E.ev('hart', { x: q.x, y: q.y }); } q.hart = t + TR_FEST; } }
    broken() { }
    event(k, spot) { // Wunderturm: erst flimmert die Luft, dann zerfällt er
      if (k !== 'wunderturm') return false; const E = this.E, S = this.S, t = S.t; this.turm = { t0: t, until: t + WT_T }; E.petal = { t0: t, until: t + WT_T, dir: 1 };
      E.later(t + WT_T, () => { this.turm = null; this.weg = S.t + WT_RUHE; this.w0 = S.t; E.ev('turmfall', { x: 108, y: 60 }); });
      for (let i = 0; i < 5; i++) { E.later(t + WT_T + 0.2 + i * 0.35, () => { const [x, y] = spot(); E.warn(x, y, 15, 1.1, 'wblock', L => { for (const f of L) { E.hurt(f, 0.06, 'rockfall'); E.push(f, x, y, 12); } E.smash(x, y, 15, null); if (i === 1 || i === 3) E.drop('mix', x, y); }); }); }
      return true;
    }
    step(t, dt, al) {
      const E = this.E, S = this.S; for (const q of this.tr) { if (q.hart > t) continue; for (const f of al) { if (!f.alive || luftig(f, t)) continue; const d = ell(f.x, f.y, q.x, q.y); if (d > q.r) continue; f.st.slow = Math.max(f.st.slow || 0, t + 0.2); if (d > 2 && !f.elite && f.item !== 'heavy') { const u = TR_ZUG * dt / d; E.shift(f, (q.x - f.x) * u, (q.y - f.y) * u); } if (d < 8 && !(f.trT > t)) { f.trT = t + 2; E.ev('sinkt', { x: f.x, y: f.y }); E.hurt(f, TR_DPS, 'swamp'); } } }
      for (const f of al) if (f.alive && f.kb && f.kb.until > t && !(f.spkT > t) && Math.hypot(f.kb.vx, f.kb.vy) > 24) { const o = S.rocks.find(o => o.kind === 'kaktus' && o.hp > 0 && ell(f.x, f.y, o.x, o.y) < o.r + 11 && f.kb.vx * (o.x - f.x) + f.kb.vy * (o.y - f.y) > 0); if (o) { const src = f.kb.src; f.spkT = t + 1; f.kb = null; E.ev('prick', { x: f.x, y: f.y }); E.hurt(f, 0.05, 'spikes', src); S.hitObst(o, 20, null, null); } }
    }
    speed() { return 1; }
    steer() { return null; }
  }
  // Baumhausen: Windspiele, Regenkelche, Regenfässer
  const SPIEL_CD = 9, SPIEL_R = 78, KELCH_T = 12, FASS_T = 10;
  class Baum {
    constructor(E) { this.E = E; this.S = E.sim; }
    touch(k, x, y, r, a) { const E = this.E, S = this.S, t = S.t; if (!a) return; for (const o of S.rocks) if (o.kind === 'wspiel' && !(o.devT > t) && ell(o.x, o.y, x, y) <= r + o.r + 14) { const L = S.foesOf(a).filter(f => f.alive && !f.sh && ell(f.x, f.y, o.x, o.y) <= SPIEL_R); if (!L.length) continue; o.devT = t + SPIEL_CD; o.actT = t; E.ev('spiel', { x: o.x, y: o.y, r: SPIEL_R }); for (const f of L) if (!f.elite && f.item !== 'heavy') E.push(f, o.x, o.y, 24, a); } }
    broken(o) { const E = this.E, t = this.S.t; if (o.kind === 'rkelch') E.haz.push({ k: 'spring', x: o.x, y: o.y + 3, rx: 21, ry: 12, dps: 0, st: 'norm', base: 'norm', until: 0, cd: 0, t0: t, die: t + KELCH_T, off: true }); else if (o.kind === 'rfass') pfuetze(E, o.x, o.y + 3, 23, 13, FASS_T); }
    event(k, spot) {
      const E = this.E, S = this.S, t = S.t;
      if (k === 'platzregen') { if (!E.wxFix) E.weather('rain', 9, true); for (let i = 0; i < 4; i++) E.later(t + 1.2 + i * 0.6, () => { const [x, y] = S.randomSpot(26); pfuetze(E, x, y, 20, 11, 9); }); return true; }
      if (k === 'obstregen') { for (let i = 0; i < 7; i++) E.later(t + 0.3 + i * 0.4, () => { const [x, y] = spot(); E.warn(x, y, 12, 1, 'frucht', L => { for (const f of L) { E.hurt(f, 0.05, 'fallen'); if (f.alive) f.st.slow = Math.max(f.st.slow || 0, S.t + 1); } if (i % 3 === 0) E.drop('heal', x, y); }); }); return true; }
      return false;
    }
    step() { }
    speed() { return 1; }
    steer() { return null; }
  }
  // Moosbach City: Rakete, Sendeschüsseln. rk.st: steht, count (Countdown), flug, weg, landung
  const RK = { x: 108, y: 100, count: 3, flug: 2.6, weg: 10, landung: 2.4 }, SAT_CD = 12;
  class Moosbach {
    constructor(E) { this.E = E; this.S = E.sim; this.rk = { st: 'steht', t0: 0 }; }
    touch(k, x, y, r, a) {
      if (!a) return; const E = this.E, S = this.S, t = S.t; if (k === 'fire' && this.rk.st === 'steht' && ell(x, y, RK.x, RK.y + 8) <= r + 24) { E.ev('event', { k: 'raketenstart', n: EV_NAME.raketenstart }); this.start(a); }
      if (k === 'electric' || k === 'metal') for (const o of S.rocks) if (o.kind === 'msender' && !(o.devT > t) && ell(o.x, o.y, x, y) <= r + o.r + 12) {
        const L = S.foesOf(a).filter(f => f.alive && !f.sh); if (!L.length) continue; const f = L.sort((p, q) => ell(q.x, q.y, o.x, o.y) - ell(p.x, p.y, o.x, o.y))[0]; o.devT = t + SAT_CD; o.actT = t; E.ev('funk', { x: o.x, y: o.y });
        const [X, Y] = [f.x, f.y]; E.warn(X, Y, 17, 1.2, 'satstrahl', T => { for (const g of T) { if (!E.foe(a, g)) continue; E.hurt(g, 0.08, 'beam', a); E.push(g, X, Y, 12, a); } }); return; }
    }
    broken() { }
    start(a) {
      const E = this.E, S = this.S, t = S.t, rk = this.rk = { st: 'count', t0: t, a: a || null }; for (let i = 0; i < 3; i++) E.later(t + i, () => E.ev('count', { x: RK.x, y: RK.y, n: 3 - i }));
      E.later(t + RK.count, () => { rk.st = 'flug'; rk.t0 = S.t; E.ev('lift', { x: RK.x, y: RK.y }); for (const f of S.alive()) { if (f.sh || (a && !E.foe(a, f))) continue; const d = ell(f.x, f.y, RK.x, RK.y); E.push(f, RK.x, RK.y - 20, 12 + 30 * Math.max(0, 1 - d / 240), a); if (d < 62) { E.hurt(f, 0.05, 'blast', a); if (f.alive) f.st.burn = { until: S.t + 2.4, src: a || null }; } } });
      E.later(t + RK.count + RK.flug, () => { rk.st = 'weg'; rk.t0 = S.t; }); const z = t + RK.count + RK.flug + RK.weg; E.later(z, () => { rk.st = 'landung'; rk.t0 = S.t; });
      E.later(z + RK.landung, () => { rk.st = 'steht'; rk.t0 = S.t; E.ev('land', { x: RK.x, y: RK.y }); for (const f of E.near(RK.x, RK.y, 64)) E.push(f, RK.x, RK.y - 10, 14); E.drop('mix', RK.x - 24, RK.y + 34); E.drop('heal', RK.x + 24, RK.y + 34); });
    }
    event(k) { if (k !== 'raketenstart') return false; if (this.rk.st === 'steht') this.start(null); return true; }
    step() { }
    speed() { return 1; }
    steer() { return null; }
  }
  // Floßbrunn: zwei Nähte mit je fünf Seilen. Reißt das letzte, treibt das äußere Floß ab
  class Flossbrunn {
    constructor(E) { this.E = E; this.S = E.sim; this.naht = NAHT.map((x, i) => ({ x, i, seil: SEILE_Y.map(() => 0), cd: 0, weg: 0, ch: 0 })); this.welle = null; }
    riss(n, j) { const t = this.S.t; if (n.seil[j] || n.weg > t) return; n.seil[j] = t; this.E.ev('riss', { x: n.x, y: SEILE_Y[j] }); if (n.seil.every(q => q)) { n.weg = t + DRIFT_T; n.w0 = t; this.E.ev('treibt', { x: n.x, y: 212, i: n.i }); this.E.later(t + DRIFT_T, () => { n.weg = 0; n.w1 = this.S.t; n.seil.fill(0); this.E.ev('bund', { x: n.x, y: 212 }); }); } }
    drift(n, t) { if (n.weg > t) return DRIFT * Math.min(1, (t - n.w0) / 1.2, Math.max(0, n.weg - t) / 1.2); return 0; }
    touch(k, x, y, r, a) { const t = this.S.t; for (const n of this.naht) { if (Math.abs(x - n.x) > r + 9) continue; if (n.weg > t) { if (k === 'electric' && !(n.ch > t)) { n.ch = t + 2; n.chA = a; this.E.ev('charge', { x: n.x, y }); } continue; } if (n.cd > t || !a) continue; let b = -1, d = r * 0.75 + 20; SEILE_Y.forEach((q, j) => { if (!n.seil[j] && Math.abs(q - y) < d) { d = Math.abs(q - y); b = j; } }); if (b >= 0) { n.cd = t + 0.8; this.riss(n, b); } } }
    broken(o) { if (o.kind === 'fbfass') pfuetze(this.E, o.x, o.y + 3, 23, 13, 10); }
    event(k) {
      if (k !== 'wellengang') return false; const E = this.E, S = this.S, t = S.t, dir = S.rnd() < 0.5 ? -1 : 1; this.welle = { t0: t, until: t + 7.8, dir };
      for (let i = 0; i < 2; i++) { const d = i % 2 ? -dir : dir; E.later(t + 1.6 + i * 3, () => E.ev('welle', { x: 108, y: 212, dir: d })); E.later(t + 2 + i * 3, () => { for (const f of S.alive()) if (!f.sh && !luftig(f, S.t)) { S.knock(f, d, 0.15, 16, null); if (flossQ(f.x, f.y) > 0.8) { f.st.burn = null; if (!typ(f, 'water')) f.st.slow = Math.max(f.st.slow || 0, S.t + 1.2); } } for (const n of this.naht) { const L = n.seil.map((q, j) => q ? -1 : j).filter(j => j >= 0); if (L.length) this.riss(n, L[Math.floor(S.rnd() * L.length)]); } }); } return true;
    }
    step(t, dt, al) { for (const n of this.naht) { const d = this.drift(n, t); if (d < 4) continue; const x0 = n.i ? n.x : n.x - d, x1 = n.i ? n.x + d : n.x; for (const f of al) { if (!f.alive || f.x < x0 - 2 || f.x > x1 + 2 || luftig(f, t)) continue; if (!(f.lueT > t)) this.E.ev('splash', { x: f.x, y: f.y }); f.lueT = t + 1; f.st.burn = null; if (!typ(f, 'water')) f.st.slow = Math.max(f.st.slow || 0, t + 0.5); if (n.ch > t && !(f.tideZ > t)) { f.tideZ = t + 0.6; this.E.hurt(f, 0.03, 'shock', n.chA); } } } }
    speed() { return 1; }
    steer() { return null; }
  }
  // Heiße Quellen: warme und heiße Becken, Geysir in der Mitte
  const WARM_HP = 0.006, HEISS_HP = 0.012, BECKEN_T = 9, GEYSIR_CD = 22.5, GEYSIR_R = 40;
  class Quellen {
    constructor(E) { this.E = E; this.S = E.sim; this.b = BECKEN.map(b => ({ art: b[3], st: null, until: 0, ch: 0 })); this.next = 0; this.ruhe = 0; this.gey = null; }
    heiss(i, t) { const b = this.b[i]; if (!b.art) return false; return b.until > t ? b.st === 'heiss' : b.art === 2; }
    touch(k, x, y, r, a) {
      if (!a) return; const E = this.E, t = this.S.t, [d, i] = becken(x, y), b = this.b[i]; if (d > 4) return;
      if (k === 'water' && !i && this.ruhe <= t && ell(x, y, 108, 208) <= r + 16) return this.geysir(a, 0.7);
      if (i && k === 'ice' && this.heiss(i, t)) { b.st = 'kalt'; b.t0 = t; b.until = b.art === 2 ? t + BECKEN_T : t; E.ev('kuehlt', { x: BECKEN[i][0], y: BECKEN[i][1], r: BECKEN[i][2] }); }
      else if (i && k === 'fire' && !this.heiss(i, t)) { b.st = 'heiss'; b.t0 = t; b.until = b.art === 2 ? t : t + BECKEN_T; b.a = a; E.ev('kocht', { x: BECKEN[i][0], y: BECKEN[i][1], r: BECKEN[i][2] }); }
      else if (k === 'electric' && !(b.ch > t)) { b.ch = t + 4; b.chT = t; E.ev('charge', { x, y, i }); for (const f of this.S.foesOf(a)) if (f.alive && !f.sh && !luftig(f, t) && becken(f.x, f.y)[1] === i) E.hurt(f, 0.03, 'shock', a); }
    }
    broken() { }
    geysir(a, warn) { const E = this.E, S = this.S, t = S.t; this.ruhe = t + GEYSIR_CD; this.gey = { t0: t, at: t + warn, until: t + warn + 1.6 }; E.warn(108, 208, GEYSIR_R, warn, 'geysir', L => { for (const f of L) { if (a && !E.foe(a, f)) continue; E.hurt(f, 0.06, 'geyser', a); E.wirf(f, 108, 208, 34, 112, 1.25, a); } }); }
    event(k, spot) {
      const E = this.E, t = this.S.t; if (k === 'geysir') { this.geysir(null, 1.8); return true; }
      if (k === 'geysire') { for (let i = 0; i < 5; i++) E.later(t + 0.3 + i * 0.6, () => { const [x, y] = beckenUfer(...spot()); E.warn(x, y, 14, 1.1, 'geysirchen', L => { for (const f of L) { E.hurt(f, 0.05, 'geyser'); E.wirf(f, x, y, 16, 58, 0.85, null); } if (i % 3 === 0) E.drop('heal', x, y); }); }); return true; }
      if (k === 'dampf') { E.petal = { t0: t, until: t + 8, dir: 1 }; return true; } return false;
    }
    step(t, dt, al) { if (t < this.next) return; this.next = t + 1; for (const f of al) { if (!f.alive || luftig(f, t)) continue; const [d, i] = becken(f.x, f.y); if (!i || d > -2) continue; if (this.heiss(i, t)) { if (typ(f, 'fire') || typ(f, 'water')) continue; const b = this.b[i], a = b.until > t && b.st === 'heiss' ? b.a : null; if (a && !this.E.foe(a, f)) continue; this.E.hurt(f, HEISS_HP, 'lava', a); if (!(f.hsT > t)) { f.hsT = t + 3; this.E.ev('heiss', { x: f.x, y: f.y }); } } else if (f.hp < f.maxHp) { f.hp = Math.min(f.maxHp, f.hp + Math.max(1, Math.round(f.maxHp * WARM_HP))); if (!(f.wmT > t)) { f.wmT = t + 2.5; this.E.ev('warm', { x: f.x, y: f.y }); } } } }
    speed() { return 1; }
    steer() { return null; }
  }
  const EIGEN = { rocket: Rocket, riff: Riff, wueste: Wueste, baumhausen: Baum, moosbach: Moosbach, flossbrunn: Flossbrunn, quellen: Quellen, ...JO.KLASSEN, ...FA.KLASSEN, ...AN.KLASSEN };

  const api = { ARENAS, KAMMER_FELD, plattenPlatz, SCHATZ, FUND_COL, SPAWN_P, beeren: id => ((ARENAS[id] || {}).obst || []).some(o => o.secret === 'loot' || o.loot && !o.selten), schaetze: id => ((ARENAS[id] || {}).obst || []).some(o => o.secret === 'loot' || o.kind === 'chest'), rollOff, rollWx, visit, lostKeys, regrow, always, Env, inPoly, inShape, inHaz, shapeCenter, growShape, WEATHER, slabAt, bubbleAt, geyAt, wispAt, waveX, surfX, SURF_WARN, SURF_RUN, SURF_X, twistAt, TW_WARN, TW_RUN, TW_R, ROSE_CD, FLAG_T, ARM_WARN, WAVE_WARN, WAVE_DUR, DR_ROAR, DR_FLY, PETAL_DUR, cellAt, canStep, GARTEN, gartenKarte, GX, GY, GW, GH, lineWalk, waypoint, FLUT_W, typ, FLAME, BERRY_COL, BERRY_MIX, Maze, clearLine, STADION, CHAMPION, aufstellung, FINALE, bahn, BAHN_V, mondWinkel, imMond, STRUDEL_R, NEBEL_R, SCHOLLE_R, KOMET_R, ELITE_LADEN, ELITE_STUN, FROST_V, STEG_B, feuerR, CHAMP_KO, RAUM_KO, RAUM_ZEIT, raumTempo, RING_X, RING_Y, STROM, imStrom, SEIL_HP, SEIL_BRAND, TU, STRAHL_VON, STRAHL_B, STRAHL_SCHUTZ, pegel, FLUT_GR, BILD_VOR, strahlPhase, imStrahl, pfeilBahn, laserX, LAS_WARN, LAS_RUN, LAS_H, KLON_R, PF_UM, LECK_WARN, LECK_T, LACHE_T, WT_T, SPIEL_CD, BECKEN, becken, FLOSS, flossQ, NAHT, SEILE_Y, DRIFT, DRIFT_T, RK, SAT_CD, GEYSIR_R };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Arenas = api;
})(typeof self !== 'undefined' ? self : this);
