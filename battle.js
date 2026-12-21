// Kampfmodus: Free for all. Engine (Sim, ohne DOM, in Node testbar) + Pixel-Renderer (Arena).
(function (root) {
  // ---------- Engine ----------
  const TYPE_KEY = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'metal', Dragon: 'dragon', Colorless: 'normal', Fairy: 'fairy' };
  const COL = { fire: '#ff7a1f', water: '#3fa7ff', grass: '#4ccf4c', electric: '#ffe14d', psychic: '#d45bff', fighting: '#c8843f', dark: '#8a5dd0', metal: '#b4bccc', dragon: '#e0a030', normal: '#e8e8e8', fairy: '#ff8fd0', ice: '#9fe7ff' };
  const KB_PUSH = 0.75; // Rückstoß aller Effekte 25 % schwächer (Heranziehen bleibt)
  const SLOTS = 10, SHINY_CD = 0.85, DMG_SCALE = 0.35, LEVEL_BONUS = 0.05, EX_MALUS = 0.8;

  // Arena-Geometrie: siehe ARENAS (Steinring = classic)

  // ---- Arenen: Form der Kampffläche, Absturz ja/nein, Hindernisse (zerstörbar, halten Geschosse auf), Gefahrenzonen ----
  // feet: wo die Füße stehen dürfen (e = Ellipse [cx, cy, rx, ry], p = Vieleck); edge: Absturzkante (nur bei fall)
  const ARENAS = {
    classic: { n: 'Steinring', em: '🏛️', feet: { e: [108, 188, 88, 74] }, edge: { e: [108, 182, 104, 97] }, fall: true },
    volcano: { n: 'Vulkankrater', em: '🌋', fall: false, feet: { p: [[28, 104], [188, 104], [204, 186], [188, 268], [28, 268], [12, 186]] },
      haz: [{ k: 'lava', x: 108, y: 186, rx: 28, ry: 19, dps: 0.06 }],
      obst: [{ x: 54, y: 138, r: 8, kind: 'basalt', hp: 170 }, { x: 162, y: 138, r: 8, kind: 'basalt', hp: 170 }, { x: 108, y: 246, r: 8, kind: 'basalt', hp: 170 }] },
    forest: { n: 'Waldlichtung', em: '🌲', fall: false, feet: { e: [108, 186, 92, 80] },
      obst: [{ x: 60, y: 150, r: 8, kind: 'tree', hp: 130 }, { x: 156, y: 150, r: 8, kind: 'tree', hp: 130 }, { x: 108, y: 200, r: 8, kind: 'tree', hp: 130 }, { x: 50, y: 232, r: 8, kind: 'tree', hp: 130 }, { x: 166, y: 232, r: 8, kind: 'tree', hp: 130 }] },
    temple: { n: 'Tempelruine', em: '🗿', fall: true, feet: { p: [[58, 110], [158, 110], [194, 148], [194, 228], [158, 266], [58, 266], [22, 228], [22, 148]] },
      edge: { p: [[52, 98], [164, 98], [206, 142], [206, 234], [164, 278], [52, 278], [10, 234], [10, 142]] },
      obst: [{ x: 66, y: 152, r: 8, kind: 'statue', hp: 180 }, { x: 150, y: 152, r: 8, kind: 'statue', hp: 180 }, { x: 66, y: 226, r: 7, kind: 'pillar', hp: 120 }, { x: 150, y: 226, r: 7, kind: 'pillar', hp: 120 }] },
    glacier: { n: 'Schneelandschaft', em: '❄️', fall: false, kb: 1.35, feet: { e: [108, 190, 86, 72] }, pond: { x: 108, y: 192, rx: 30, ry: 18 },
      obst: [{ x: 52, y: 160, r: 7, kind: 'pine', hp: 120 }, { x: 166, y: 222, r: 7, kind: 'pine', hp: 120 }, { x: 158, y: 150, r: 7, kind: 'snowman', hp: 100 }, { x: 62, y: 230, r: 6, kind: 'crystal', hp: 90 }] },
    bridge: { n: 'Himmelsbrücke', em: '🌉', fall: true, view: { x: -27, y: -36, w: 270, h: 360 }, // herausgezoomt: Brücke länger, Breite gleich
      feet: { p: [[-17, 152], [233, 152], [233, 226], [-17, 226]] }, edge: { p: [[-31, 140], [247, 140], [247, 238], [-31, 238]] },
      obst: [{ x: 56, y: 189, r: 6, kind: 'lantern', hp: 90 }, { x: 160, y: 189, r: 6, kind: 'lantern', hp: 90 }] },
    graveyard: { n: 'Geisterfriedhof', em: '🪦', fall: false, feet: { p: [[36, 106], [150, 100], [202, 150], [194, 262], [72, 272], [14, 196]] },
      haz: [{ k: 'swamp', x: 146, y: 234, rx: 24, ry: 14, dps: 0.03, slow: true }],
      obst: [{ x: 60, y: 142, r: 7, kind: 'grave', hp: 110 }, { x: 150, y: 140, r: 7, kind: 'grave', hp: 110 }, { x: 66, y: 232, r: 7, kind: 'grave', hp: 110 }, { x: 112, y: 184, r: 7, kind: 'grave', hp: 110 }] },
    // Routen wie in den klassischen Spielen: Grasweg mit hohem Gras, Inselroute im Meer, Felsenhöhle
    route: { n: 'Grasweg', em: '🌾', fall: false, feet: { p: [[34, 50], [182, 50], [204, 86], [204, 238], [182, 270], [34, 270], [12, 238], [12, 86]] }, // reicht weit nach oben
      grass: [{ x: 56, y: 236, rx: 30, ry: 16 }, { x: 166, y: 152, rx: 28, ry: 15 }, { x: 62, y: 98, rx: 26, ry: 13 }], // hohes Gras: verdeckt die Karten unten
      obst: [{ x: 108, y: 160, r: 7, kind: 'bush', hp: 80 }, { x: 44, y: 166, r: 7, kind: 'bush', hp: 80 }, { x: 172, y: 228, r: 7, kind: 'bush', hp: 80 }, { x: 156, y: 84, r: 7, kind: 'bush', hp: 80 }, { x: 186, y: 108, r: 7, kind: 'bush', hp: 80 }, { x: 132, y: 238, r: 6, kind: 'sign', hp: 100 }] },
    island: { n: 'Inselroute', em: '🏝️', fall: true, sea: true, feet: { p: [[46, 118], [120, 104], [178, 120], [204, 170], [196, 236], [150, 268], [70, 270], [22, 232], [14, 168]] },
      haz: [{ k: 'shallow', x: 148, y: 230, rx: 24, ry: 12, dps: 0, slow: true }],
      obst: [{ x: 62, y: 150, r: 7, kind: 'palm', hp: 110 }, { x: 172, y: 174, r: 7, kind: 'palm', hp: 110 }, { x: 88, y: 228, r: 7, kind: 'rock', hp: 160 }] },
    cave: { n: 'Felsenhöhle', em: '🦇', fall: false, feet: { p: [[42, 112], [110, 100], [176, 114], [202, 164], [196, 238], [156, 272], [64, 272], [18, 232], [14, 160]] },
      haz: [{ k: 'shallow', x: 152, y: 236, rx: 22, ry: 11, dps: 0, slow: true }],
      obst: [{ x: 64, y: 150, r: 9, kind: 'boulder', hp: 230 }, { x: 160, y: 156, r: 9, kind: 'boulder', hp: 230 }, { x: 98, y: 228, r: 9, kind: 'boulder', hp: 230 }, { x: 50, y: 214, r: 6, kind: 'crystal', hp: 90 }] },
    dungeon: { n: 'Verlies', em: '🗝️', fall: false, feet: { p: [[24, 110], [192, 110], [192, 262], [24, 262]] },
      haz: [{ k: 'spikes', x: 62, y: 222, rx: 16, ry: 10, dps: 0.05 }],
      obst: [{ x: 44, y: 126, r: 7, kind: 'chest', hp: 120 }, { x: 72, y: 126, r: 7, kind: 'chest', hp: 120 }, { x: 176, y: 244, r: 6, kind: 'barrel', hp: 90 }] }
  };
  const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inShape = (sh, x, y) => sh.e ? Math.hypot((x - sh.e[0]) / sh.e[2], (y - sh.e[1]) / sh.e[3]) <= 1 + 1e-9 : inPoly(sh.p, x, y);
  const inHaz = (h, x, y) => Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry) < 1;
  const shapeCenter = sh => sh.e ? [sh.e[0], sh.e[1]] : [sh.p.reduce((a, q) => a + q[0], 0) / sh.p.length, sh.p.reduce((a, q) => a + q[1], 0) / sh.p.length];
  // Punkt in die Fläche ziehen (m < 1: etwas weiter nach innen)
  function clampShape(sh, x, y, m = 1) {
    if (sh.e) { const [cx, cy, rx, ry] = sh.e, e = Math.hypot((x - cx) / (rx * m), (y - cy) / (ry * m)); return e > 1 ? [cx + (x - cx) / e, cy + (y - cy) / e] : [x, y]; }
    const [cx, cy] = shapeCenter(sh);
    if (m < 1) { const q = clampShape(sh, x, y); const d = 1 - m; return [q[0] + (cx - q[0]) * d, q[1] + (cy - q[1]) * d]; }
    if (inPoly(sh.p, x, y)) return [x, y];
    let best = null, bd = 1e9;
    for (let i = 0, j = sh.p.length - 1; i < sh.p.length; j = i++) {
      const [ax, ay] = sh.p[j], [bx, by] = sh.p[i], vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1, q = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L));
      const px = ax + vx * q, py = ay + vy * q, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = [px, py]; }
    }
    const l = Math.hypot(cx - best[0], cy - best[1]) || 1; return [best[0] + (cx - best[0]) / l * 0.6, best[1] + (cy - best[1]) / l * 0.6];
  }
  // Wasser-Pokémon, die nach Eis aussehen (Eis-Typ in den Spielen): bekommen Eis-Attacken
  const ICE = new Set(['articuno', 'dewgong', 'cloyster', 'jynx', 'lapras', 'sneasel', 'swinub', 'piloswine', 'delibird', 'smoochum', 'snorunt', 'glalie', 'spheal', 'sealeo', 'walrein', 'regice',
    'snover', 'abomasnow', 'weavile', 'glaceon', 'mamoswine', 'froslass', 'vanillite', 'vanillish', 'vanilluxe', 'cubchoo', 'beartic', 'cryogonal', 'kyurem', 'amaura', 'aurorus', 'bergmite', 'avalugg',
    'crabominable', 'mr. rime', 'snom', 'frosmoth', 'eiscue', 'arctozolt', 'arctovish', 'glastrier', 'cetoddle', 'cetitan', 'frigibax', 'arctibax', 'baxcalibur', 'chien-pao', 'iron bundle',
    'alolan sandshrew', 'alolan sandslash', 'alolan vulpix', 'alolan ninetales', 'galarian darmanitan', 'galarian mr. mime', 'galarian darumaka', 'hisuian avalugg', 'hisuian sneasel', 'ice rider calyrex']);
  function isIce(name) {
    const n = String(name || '').toLowerCase().replace(/[’']s\b/g, '').replace(/[\s-]+(ex|gx|v|vmax|vstar|v-union|break|lv\.x|prime|legend|star|δ)\b.*$/i, '').replace(/^(dark|light|shining|radiant|team \w+['’]?s?|[a-z]+'s)\s+/, '').trim();
    return ICE.has(n) || ICE.has(n.split(' ').slice(-1)[0]) && !/^(alolan|galarian|hisuian|paldean)\s/.test(n);
  }
  // Reichweite (px) und Geschosstempo (px/s) der Grundangriffe je Typ
  const RANGE = { ice: 85, fighting: 30, dark: 44, normal: 55, dragon: 70, grass: 70, fairy: 75, metal: 80, fire: 90, water: 90, psychic: 110, electric: 120 };
  const PSPEED = { ice: 150, fire: 150, water: 140, grass: 120, psychic: 130, fighting: 170, dark: 160, metal: 220, dragon: 150, normal: 180, fairy: 120 };
  const HIT_R = 11, BASE_MISS = 0.05;

  // ---- 5 Angriffe pro Typ (Stufe 1 schwach … Stufe 5 stark) ----
  // arch: proj (Geschoss) · melee (Nahkampf, evtl. Sprung) · beam (Strahl in einer Linie) · aoe (Fläche)
  //       multi (mehrere Einschläge, z. B. Meteorregen) · zone (bleibende Fläche: Strudel, Sog …) · chain (Kettenblitz)
  // from: wie der Angriff anrollt (proj, sky, ground, rune, self, lift, dash) · r: Radius · knock: Rückstoß (negativ = heranziehen)
  // pull: Sog der Zone (negativ = wegdrücken) · mult: Schaden je Ziel relativ zum Kartenschaden
  // dashline: Angreifer rast in einer Linie durch alle Gegner · boulder: Felsbrocken bleibt n Sekunden als Hindernis
  // heal / selfShield: kleine Heilung (Anteil der KP) bzw. Schild (Sekunden) für den Angreifer, wenn der Angriff trifft
  // volcano: Vulkan wächst aus dem Boden (Hindernis), bricht aus, schleudert Lavabomben und hinterlässt einen Lavasee
  // storm: Gewitterwolken über einer Fläche, Blitze schlagen über die ganze Dauer verteilt ein
  // levitate: Gegner schweben n Sekunden hilflos in der Luft (keine Bewegung, kein Angriff) und knallen dann herunter (slam)
  // quake: nur diese Angriffe lassen den Bildschirm wackeln
  // cdMul: Abklingzeit-Faktor des Angriffs (sonst Stufe 4–5: +10 %)
  const ATTACKS = {
    fire: [
      { n: 'Glut', arch: 'proj', typeP: 0.5 }, // v132: 50 % Verbrennungschance
      { n: 'Flammenwurf', arch: 'beam', range: 70, w: 9, delay: 0.35, mult: 0.9, vis: 'beamFlame' },
      { n: 'Feuerwirbel', arch: 'zone', range: 90, r: 30, cdMul: 1.2, dur: 2.6, tick: 0.4, mult: 1.0, pull: 12, from: 'proj', vis: 'zFire' },
      { n: 'Inferno', arch: 'multi', range: 100, r: 30, cnt: 6, sr: 13, gap: 0.12, fall: 0.4, delay: 0.4, mult: 0.5, knock: 10, drop: 'meteor', vis: 'boom', final: { r: 32, mult: 0.7, knock: 22, vis: 'nova' }, flash: true, shake: 0.4 },
      { n: 'Vulkan', quake: true, arch: 'volcano', range: 100, r: 22, delay: 1.1, mult: 1.15, knock: 26, from: 'volcano', vis: 'erupt', dur: 4.6, cnt: 14, gap: 0.195, fall: 0.6, sr: 11, bomb: 0.4, aim: 0.35, spread: 52, lava: 1.06, lr: 20, cdMul: 2.08, shake: 0.5, flash: true }
    ],
    water: [
      { n: 'Aquaknarre', arch: 'proj', range: 140 }, // v115: Reichweite 140
      { n: 'Blubbstrahl', arch: 'beam', range: 85, w: 8, delay: 0.3, mult: 0.85, vis: 'beamBubble' },
      { n: 'Strudel', arch: 'zone', range: 90, r: 24, dur: 3, tick: 0.5, mult: 0.9, pull: 24, from: 'proj', vis: 'zWhirl' },
      { n: 'Surfer', arch: 'beam', range: 95, w: 18, delay: 0.5, mult: 0.85, knock: 24, ride: 65, vis: 'wave' },
      { n: 'Tsunami', quake: true, arch: 'beam', range: 190, w: 36, delay: 0.9, mult: 1.05, knock: 28, vis: 'wave', flood: true, shake: 0.35, flash: true, cdAdd: 0.5 } // v118 (flood: rollt über Hindernisse hinweg): Riesenwelle wie Surfer, doppelt so breit und weit, ohne Mitreiten
    ],
    // Eis (Wasser-Pokémon, die nach Eis aussehen): schwach = kleine Pulverschnee-Stürme, stark = riesige Eisspeere
    ice: [
      { n: 'Pulverschnee', arch: 'zone', range: 85, r: 13, dur: 2, tick: 0.5, mult: 1.2, slow: true, from: 'proj', vis: 'zSnow' },
      { n: 'Schneegestöber', arch: 'zone', range: 90, r: 18, dur: 2.5, tick: 0.5, mult: 1.15, slow: true, from: 'proj', vis: 'zSnow' },
      { n: 'Schneesturm', arch: 'zone', range: 95, r: 24, dur: 3, tick: 0.5, mult: 1.15, slow: true, from: 'proj', vis: 'zSnow' },
      { n: 'Eisspeer', arch: 'beam', range: 120, w: 9, delay: 0.55, mult: 1.0, knock: 20, vis: 'beamIce' },
      // v116: Blizzard (vorher Eiszeit): −20 % Schaden, +30 % Fläche und Dauer, +1 s Abklingzeit; jetzt Standard, Gletscherspeer ist die Variante
      { n: 'Blizzard', quake: true, arch: 'zone', range: 100, r: 46.8, dur: 5.2, tick: 0.5, mult: 1.032, slow: true, from: 'proj', vis: 'zSnow', cdMul: 1.8, cdAdd: 1 }
    ],
    grass: [
      { n: 'Rasierblatt', arch: 'proj', mult: 0.7, volley: 3, vgap: 0.1 }, // v127: 3 Blätter zu je 70 %
      { n: 'Rankenhieb', arch: 'melee', range: 42, mult: 1.0, knock: -16, vis: 'vineWhip', stun: 1 }, // v138: betäubt 1 s
      { n: 'Blättersturm', arch: 'aoe', range: 85, r: 24, delay: 0.6, mult: 0.8, knock: 8, from: 'proj', vis: 'leafStorm', heal: 0.05 },
      { n: 'Dornenfeld', arch: 'zone', range: 85, r: 26, dur: 3.75, tick: 0.5, mult: 1.125, root: true, from: 'ground', delay: 0.35, vis: 'zThorn' },
      // v100: riesiger Sonnenstrahl knallt leicht schräg aus dem Himmel auf eine Stelle
      { n: 'Solarstrahl', arch: 'aoe', range: 130, r: 24, delay: 0.8, mult: 1.15, knock: 16, heal: 0.15, from: 'sky', vis: 'solarFall', shake: 0.35, flash: true }
    ],
    electric: [
      { n: 'Funke', arch: 'proj' },
      { n: 'Kettenblitz', arch: 'chain', range: 110, cnt: 3, jump: 55, mult: 0.6, delay: 0.15, vis: 'chain' },
      { n: 'Donnerschlag', arch: 'aoe', range: 120, r: 22, delay: 0.45, mult: 0.9, knock: 10, from: 'sky', vis: 'thunder', shake: 0.15 },
      { n: 'Blitzgewitter', arch: 'multi', range: 120, r: 34, cnt: 7, sr: 12, gap: 0.09, fall: 0.12, delay: 0.35, mult: 0.5, knock: 8, drop: 'bolt', vis: 'thunder', final: { r: 30, mult: 0.6, knock: 16, vis: 'thunder' }, flash: true, shake: 0.3 },
      { n: 'Gewittersturm', quake: true, arch: 'zone', storm: true, range: 120, r: 40, dur: 5, tick: 0.25, bolts: 2, sr: 9, bolt: 0.187, aim: 0.3, mult: 0, move: 8, from: 'cloud', delay: 0.8, vis: 'zThunder', cdMul: 2.304 }
    ],
    psychic: [
      { n: 'Psystrahl', arch: 'proj' },
      { n: 'Gedankenwelle', arch: 'aoe', self: true, r: 32, delay: 0.35, mult: 0.8, knock: 16, from: 'self', vis: 'mindRing', selfShield: 3 },
      { n: 'Telekinese', arch: 'aoe', range: 110, r: 18, delay: 0.8, mult: 1.05, knock: 12, lift: true, from: 'lift', vis: 'slam', shake: 0.2 },
      { n: 'Schwebebann', arch: 'aoe', range: 110, r: 20, delay: 0.7, mult: 0.4, knock: 0, levitate: 2.5, slam: 0.7, from: 'rune', vis: 'levitate', cdMul: 1.5, shake: 0.15 },
      { n: 'Zukunftssicht', arch: 'aoe', range: 120, r: 34, delay: 1.1, mult: 1.2, knock: 20, from: 'rune', vis: 'pillar', flash: true, shake: 0.3 }
    ],
    fighting: [
      { n: 'Steinwurf', arch: 'proj', stun: 0.5 }, // v123: betäubt 0,5 s
      { n: 'Kraftschlag', arch: 'melee', range: 32, mult: 1.05, knock: 26, dash: true, vis: 'punch', shake: 0.15 },
      { n: 'Erdbeben', arch: 'aoe', self: true, r: 72, delay: 0.4, mult: 0.8, knock: 12, from: 'self', vis: 'quake', shake: 0.45, slowFor: 1 }, // v126: doppelte Fläche, verlangsamt 1 s
      { n: 'Felsgrab', arch: 'aoe', range: 90, r: 20, delay: 0.85, mult: 1.0, knock: 20, from: 'sky', fall: 'boulder', vis: 'quake', shake: 0.4, boulder: 3 },
      { n: 'Gigaschlag', quake: true, arch: 'aoe', self: true, dash: true, r: 32, delay: 0.45, mult: 1.2, knock: 30, from: 'dash', vis: 'gigaPunch', shake: 0.5, flash: true }
    ],
    dark: [
      { n: 'Schattenklaue', arch: 'melee', range: 34, mult: 1.0, knock: 8, vis: 'claws', dbl: 0.1 }, // v117: 10 % Chance auf doppelten Schaden; v121: Nahkampf statt Geschoss
      { n: 'Finsterpuls', arch: 'aoe', self: true, r: 45, delay: 0.35, mult: 0.8, knock: 10, from: 'self', vis: 'darkPulse' }, // v102: Fläche +50 % (r 30 → 45)
      { n: 'Schwarzes Loch', arch: 'zone', range: 90, r: 28, dur: 2.8, tick: 0.45, mult: 0.95, pull: 34, from: 'proj', vis: 'zHole' },
      { n: 'Nachtfall', arch: 'multi', range: 90, r: 40, cnt: 8, sr: 12, gap: 0.08, fall: 0.18, delay: 0.4, mult: 0.45, drop: 'claw', vis: 'claws', darken: 1.6, final: { r: 36, mult: 0.5, knock: 14, vis: 'darkPulse' }, shake: 0.25 },
      { n: 'Finsternis', quake: true, arch: 'zone', range: 100, r: 34, dur: 3.6, tick: 0.4, mult: 0.85, pull: 28, from: 'proj', delay: 0.4, vis: 'zHole', cdMul: 1.7 }
    ],
    metal: [
      { n: 'Stahlklingen', arch: 'melee', range: 34, mult: 1.2, knock: 10, vis: 'triSlash' }, // v106: Nahkampf, 120 %
      { n: 'Eisenschweif', arch: 'melee', range: 34, mult: 1.0, knock: 20, vis: 'swing', selfShield: 3 },
      { n: 'Klingenwirbel', arch: 'zone', self: true, attach: true, r: 24, dur: 2.2, tick: 0.3, mult: 1.0, delay: 0.1, vis: 'zBlades' },
      { n: 'Schwertregen', arch: 'multi', range: 90, r: 28, cnt: 7, sr: 10, gap: 0.1, fall: 0.3, delay: 0.3, mult: 0.45, knock: 6, drop: 'sword', vis: 'sparks' },
      { n: 'Titanhammer', quake: true, arch: 'aoe', range: 90, r: 34, delay: 1.0, mult: 1.2, knock: 26, from: 'sky', fall: 'hammer', vis: 'hammerHit', shake: 0.5, flash: true }
    ],
    dragon: [
      { n: 'Drachenatem', arch: 'proj', mult: 1.2 }, // v113: 120 %
      { n: 'Drachenklaue', arch: 'melee', range: 34, mult: 1.05, knock: 14, dash: true, vis: 'triSlash' },
      { n: 'Drachenpuls', arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.95, knock: 14, from: 'proj', vis: 'boom', shake: 0.2 },
      { n: 'Drachenwirbel', arch: 'zone', range: 90, r: 24, dur: 3, tick: 0.4, mult: 1.0, pull: 20, move: 22, from: 'self', delay: 0.3, vis: 'zDragon' },
      { n: 'Draco Meteor', quake: true, arch: 'multi', range: 110, r: 36, cnt: 6, sr: 32, gap: 0.14, fall: 0.45, delay: 0.45, mult: 0.66, knock: 14, drop: 'comet', vis: 'boom', flash: true, shake: 0.4 } // v129: jeder Einschlag mit 4-facher Fläche (Radius ×2), 66 % je Meteor
    ],
    normal: [
      { n: 'Sternschuss', arch: 'proj', twin: true, sure: true }, // v112: trifft immer 2 Gegner (Ziel + nächster weiterer Gegner)
      { n: 'Turbodash', arch: 'dashline', range: 70, len: 86, w: 13, delay: 0.32, mult: 0.8, knock: 14, vis: 'dashLine', shake: 0.12 },
      { n: 'Schallwelle', arch: 'aoe', self: true, r: 32, delay: 0.3, mult: 0.75, knock: 18, from: 'self', vis: 'sound' },
      { n: 'Wirbelwind', arch: 'zone', range: 80, r: 24, dur: 2.6, tick: 0.45, mult: 0.8, pull: -30, move: 25, from: 'self', delay: 0.3, vis: 'zWind' },
      { n: 'Hyperstrahl', arch: 'beam', range: 140, w: 14, delay: 0.8, mult: 1.32, knock: 36, vis: 'beamHyper', flash: true, shake: 0.35, cdMul: 1.8, cdAdd: 3 }, // v101: Schaden +10 %, Rückstoß +50 %, Abklingzeit +3 s
    ],
    fairy: [
      { n: 'Herzschuss', arch: 'proj' },
      { n: 'Feenstaub', arch: 'aoe', range: 80, r: 20, delay: 0.55, mult: 0.85, from: 'proj', vis: 'glitter' },
      { n: 'Mondglanz', arch: 'aoe', range: 100, r: 18, delay: 0.7, mult: 1.05, heal: 0.08, from: 'sky', fall: 'moon', vis: 'moonbeam' },
      { n: 'Feenring', arch: 'zone', range: 90, r: 26, dur: 3, tick: 0.5, mult: 0.9, slow: true, from: 'ground', delay: 0.3, vis: 'zFlowers' },
      { n: 'Sternenregen', arch: 'multi', range: 100, r: 36, cnt: 8, sr: 12, gap: 0.09, fall: 0.35, delay: 0.35, mult: 0.45, knock: 8, heal: 0.15, drop: 'star', vis: 'glitter', shake: 0.2 }
    ]
  };

  // Zweite Variante je Typ und Stufe (zusammen 10 Angriffe pro Typ). Jede Karte hat fest eine der beiden (varOf).
  // allyHeal: heilt dein nächstes anderes Pokémon (nie sich selbst) um diesen Anteil seiner max. KP · bubble: Projektilschild (s), blockt den nächsten Angriff ganz und platzt (50 % Schaden an Gegnern in der Nähe)
  // trap: Stachelfalle, trifft Gegner beim Hineinlaufen · para: Lähmungschance (10 s: 30 % langsamer, 30 % längere Abklingzeit)
  const VAR = {
    fire: [
      { n: 'Glutfalle', arch: 'trap', range: 80, r: 14, dur: 7, mult: 0.56, from: 'proj' },
      { n: 'Hitzewelle', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 1.04, knock: 14, from: 'self', vis: 'nova' },
      { n: 'Glutschild', arch: 'aoe', self: true, r: 34, delay: 0.3, mult: 0.7, knock: 10, from: 'self', vis: 'boom', bubble: 8, cdMul: 0.75 },
      { n: 'Flammensäule', arch: 'aoe', range: 100, r: 20, delay: 0.75, mult: 1.69, knock: 18, from: 'ground', vis: 'erupt', shake: 0.3 },
      // v98: beschwört 4 Feuerwirbel irgendwo auf der Karte, die 5 s langsam umherwandern; Abklingzeit 8 s bei Rückzug 2 (Stufe 5)
      { n: 'Feuersturm', quake: true, arch: 'zone', range: 100, r: 26, dur: 5, tick: 0.4, mult: 0.75, pull: 12, swarm: 4, wander: 14, from: 'self', delay: 0.5, vis: 'zFire', cdMul: 2.342 }
    ],
    water: [
      { n: 'Blasenschild', arch: 'proj', mult: 0.7, bubble: 8, cdMul: 1.45 },
      { n: 'Heilwasser', arch: 'beam', range: 85, w: 8, delay: 0.3, mult: 0.5, allyHeal: 0.05, cleanse: 2, vis: 'beamBubble', cdMul: 0.98 }, // v136: heilt nur noch 5 %, befreit wie Lebenstau bis zu 2 eigene Pokémon von allen Zuständen
      { n: 'Wasserfalle', arch: 'trap', range: 90, r: 18, dur: 7, mult: 1.05, slow: true, from: 'proj' },
      { n: 'Heilregen', arch: 'aoe', range: 100, r: 30, delay: 0.6, mult: 0.6, allyHeal: 0.12, from: 'ground', vis: 'glitter', cdMul: 0.84 },
      { n: 'Hydropumpe', quake: true, arch: 'beam', range: 130, w: 13, delay: 0.7, mult: 1.49, knock: 30, vis: 'beamBubble', shake: 0.35, flash: true, cdMul: 1.5 }
    ],
    ice: [
      { n: 'Eisspitzen', arch: 'trap', range: 85, r: 15, dur: 7, mult: 0.66, slow: true, from: 'proj' },
      // v137: Zapfenpanzer ersetzt Eisschild (gleiche Karten: varP 22,5 %): Eiszapfen kreisen um dich (20 % je Tick an sehr nahen Gegnern), die nächsten 3 Treffer gegen dich −30 %; endet danach oder nach 5 s; feste Abklingzeit 6 s
      { n: 'Zapfenpanzer', arch: 'zone', attach: true, range: 60, r: 16, dur: 5, tick: 0.5, mult: 0.2, perTick: true, armor: 3, armorCut: 0.3, from: 'self', delay: 0.3, vis: 'zIcicles', cdFix: 6, varP: 0.225 },
      { n: 'Frostdornen', arch: 'trap', range: 95, r: 22, dur: 8, mult: 1.17, root: 0.8, from: 'proj', cdMul: 1.2 },
      // v99: Wolken über dem Feld, 10 Einschläge zu je 80 %, Fläche 50 % größer, Einschläge 20 % länger, Abklingzeit +30 %
      { n: 'Hagelschauer', arch: 'multi', range: 100, r: 48, cnt: 10, sr: 12, gap: 0.12, fall: 0.36, delay: 0.35, mult: 0.8, knock: 6, drop: 'hail', vis: 'shatter', cloud: true, cdUp: 1.3 },
      // v97: riesiger Eiszapfen wächst langsam aus dem Boden und schiebt alles zur Seite; Abklingzeit 5 s bei Rückzug 2 (Stufe 5)
      { n: 'Gletscherspeer', quake: true, arch: 'aoe', range: 100, r: 32, delay: 1.3, mult: 1.6, knock: 34, from: 'ground', vis: 'glacier', shake: 0.6, flash: true, cdMul: 1.464 }
    ],
    grass: [
      { n: 'Dornensaat', arch: 'trap', range: 80, r: 14, dur: 7, mult: 0.58, root: 0.6, from: 'proj' },
      { n: 'Lebenstau', arch: 'beam', range: 90, w: 8, delay: 0.35, mult: 0.5, cleanse: 2, typeP: 0, vis: 'beamSolar', cdMul: 0.55 }, // v134: heilt nicht mehr, befreit bis zu 2 eigene Pokémon in Reichweite von allen Effekten
      { n: 'Blütenschild', arch: 'aoe', self: true, r: 34, delay: 0.4, mult: 0.7, knock: 10, from: 'self', vis: 'bloom', bubble: 8, cdMul: 1.34 },
      { n: 'Lianenpeitsche', arch: 'chain', range: 100, cnt: 4, jump: 55, mult: 0.59, delay: 0.2, vis: 'chain' },
      { n: 'Urwald', quake: true, arch: 'zone', range: 95, r: 34, dur: 4, tick: 0.5, mult: 1.54, root: true, from: 'ground', delay: 0.4, vis: 'zThorn', cdMul: 1.8, trees: 2 } // v124: lässt 2 Bäume wachsen, die bis Kampfende stehen
    ],
    electric: [
      { n: 'Donnerwelle', arch: 'proj', mult: 0.74, para: 1 },
      { n: 'Spannungsfalle', arch: 'trap', range: 90, r: 16, dur: 7, mult: 0.89, para: 1, from: 'proj' },
      { n: 'Lähmfeld', arch: 'zone', range: 100, r: 26, dur: 3, tick: 0.5, mult: 0.61, para: 0.5, from: 'proj', delay: 0.4, vis: 'zMagnet' },
      { n: 'Voltschild', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 0.85, knock: 14, from: 'self', vis: 'mindRing', bubble: 8, cdMul: 1.13 },
      { n: 'Blitzkanone', quake: true, arch: 'beam', range: 140, w: 12, delay: 0.8, mult: 1.8, knock: 22, para: 0.6, vis: 'beamHyper', flash: true, shake: 0.35, cdMul: 1.6, cdAdd: 0.5 } // v139: 180 %, +0,5 s Abklingzeit
    ],
    psychic: [
      { n: 'Barriere', arch: 'proj', mult: 0.6, bubble: 8, cdMul: 1.38 },
      { n: 'Heilwunsch', arch: 'proj', mult: 0.3, allyHeal: 0.1, cdMul: 0.77 },
      { n: 'Psychofalle', arch: 'trap', range: 100, r: 18, dur: 7, mult: 1.1, from: 'proj' },
      { n: 'Gedankenheilung', arch: 'aoe', range: 110, r: 26, delay: 0.6, mult: 0.6, allyHeal: 0.14, from: 'rune', vis: 'mindRing', cdMul: 1.11 },
      { n: 'Psychosturm', quake: true, arch: 'multi', range: 110, r: 36, cnt: 7, sr: 13, gap: 0.1, fall: 0.25, delay: 0.4, mult: 0.52, knock: 10, drop: 'star', vis: 'mindRing', final: { r: 34, mult: 0.62, knock: 18, vis: 'pillar' }, flash: true, shake: 0.3 }
    ],
    fighting: [
      { n: 'Spitzsteine', arch: 'trap', range: 80, r: 14, dur: 8, mult: 0.5, from: 'proj' },
      { n: 'Abwehrhaltung', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 0.7, knock: 18, from: 'self', vis: 'spinKick', bubble: 8, cdMul: 1.3 },
      { n: 'Sprungkick', arch: 'aoe', range: 70, r: 22, delay: 0.7, mult: 1.14, knock: 24, from: 'leap', leap: true, vis: 'quake', shake: 0.25 },
      { n: 'Kreuzhieb', arch: 'melee', range: 36, mult: 0.72, knock: 22, vis: 'punch', shake: 0.2 },
      { n: 'Bergsturz', quake: true, arch: 'aoe', range: 100, r: 34, delay: 1.0, mult: 2.26, knock: 26, from: 'sky', fall: 'boulder', vis: 'quake', shake: 0.45, boulder: 3, flash: true, cdMul: 1.4 },
    ],
    dark: [
      { n: 'Giftspitzen', arch: 'trap', range: 80, r: 14, dur: 8, mult: 0.6, from: 'proj' },
      // v140: Hinterhalt ersetzt Schattenschild (gleiche Karten: varP 22,5 %): verschwindet im Schatten, taucht hinter dem Ziel auf und schlägt zu; +50 % gegen Ziele unter 50 % KP
      { n: 'Hinterhalt', arch: 'melee', blink: true, range: 90, delay: 0.25, mult: 1.1, knock: 8, lowBonus: 0.5, vis: 'claws', varP: 0.225 },
      { n: 'Finsterkralle', arch: 'dashline', range: 75, len: 78, w: 11, delay: 0.3, mult: 0.97, knock: 12, vis: 'phantomDash' },
      { n: 'Seelenraub', arch: 'chain', range: 100, cnt: 3, jump: 50, mult: 0.55, delay: 0.2, allyHeal: 0.08, vis: 'chain', cdMul: 1.71 },
      // v105: 140 % Schaden; Gegner im Riss mit weniger als 10 % KP werden unter die Karte gezogen und stürzen ab
      { n: 'Abgrundriss', quake: true, arch: 'aoe', range: 90, r: 17, delay: 1.0, mult: 1.4, abyss: 0.1, root: 1.8, from: 'rift', vis: 'rift', shake: 0.55, flash: true, darken: 0.9 }
    ],
    metal: [
      { n: 'Stahlschild', arch: 'proj', mult: 0.7, bubble: 8, cdMul: 1.56 },
      // v108: Klingenwurf ersetzt Krähenfüße: blitzschnelle Klinge (0,1 s), 50 %, danach 1 s doppelt so schnell; Abklingzeit 1 s bei Rückzug 2
      { n: 'Klingenwurf', arch: 'proj', range: 80, mult: 0.5, delay: 0.1, pspeed: 320, haste: 1, cdMul: 0.34, walkCd: true },
      { n: 'Magnetbombe', arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.9, knock: 16, from: 'proj', vis: 'boom' },
      { n: 'Stahlstrahl', arch: 'beam', range: 110, w: 10, delay: 0.5, mult: 0.34, knock: 12, vis: 'beamHyper' },
      { n: 'Eisenfestung', quake: true, arch: 'aoe', self: true, r: 40, delay: 0.5, mult: 1.15, knock: 30, from: 'self', vis: 'fortress', bubble: 8, shake: 0.45, flash: true, cdMul: 1.39 } // v146: Stahlkuppel als eigene Grafik
    ],
    dragon: [
      // v135: Drachenbrüllen ersetzt Drachenschild (gleiche Karten: varP 22,5 %): Fläche um sich, 40 %, alle eigenen im Radius +20 % Schaden für 2,5 s, feste Abklingzeit 4,5 s
      { n: 'Drachenbrüllen', arch: 'aoe', self: true, r: 40, delay: 0.4, mult: 0.4, knock: 8, from: 'self', vis: 'sound', rally: 0.2, rallyDur: 2.5, cdFix: 4.5, varP: 0.225 },
      { n: 'Schuppenfalle', arch: 'trap', range: 85, r: 15, dur: 7, mult: 0.79, from: 'proj' },
      { n: 'Drachenstoß', arch: 'dashline', range: 75, len: 84, w: 13, delay: 0.35, mult: 0.5, knock: 18, vis: 'dashLine' },
      { n: 'Drachenodem', arch: 'beam', range: 110, w: 12, delay: 0.5, mult: 1.98, knock: 14, vis: 'beamFlame' },
      { n: 'Drachenzorn', arch: 'melee', range: 25, mult: 1.0, knock: 10, vis: 'bigSlash', cdMul: 0.732, rage: 0.3, haste: 1, walkCd: true } // v130: Nahkampf, wird mit jedem Einsatz im Kampf um 30 % stärker, danach 1 s doppelt so schnell; Abklingzeit 2,5 s
    ],
    normal: [
      { n: 'Fürsorge', arch: 'proj', mult: 0.3, allyHeal: 0.1, cdMul: 0.78 },
      { n: 'Schutzschild', arch: 'proj', mult: 0.7, bubble: 8, cdMul: 1.21 },
      { n: 'Lähmblick', arch: 'aoe', range: 90, r: 22, delay: 0.5, mult: 0.49, para: 0.7, from: 'proj', vis: 'sound' },
      { n: 'Krawall', arch: 'multi', range: 90, r: 28, cnt: 6, sr: 12, gap: 0.1, fall: 0.25, delay: 0.3, mult: 0.51, knock: 10, drop: 'star', vis: 'boom' },
      { n: 'Riesenstampfer', quake: true, arch: 'aoe', range: 70, r: 34, delay: 1.0, mult: 1.21, knock: 28, from: 'leap', leap: true, vis: 'quake', shake: 0.5, flash: true, cdMul: 1.5 }
    ],
    fairy: [
      { n: 'Sanftkuss', arch: 'proj', mult: 0.3, allyHeal: 0.1, cdMul: 0.72 },
      { n: 'Glitzerblase', arch: 'proj', mult: 0.7, bubble: 8, cdMul: 1.69 },
      { n: 'Feenfalle', arch: 'trap', range: 90, r: 17, dur: 7, mult: 0.46, slow: true, from: 'proj' },
      { n: 'Heilglocke', arch: 'aoe', self: true, r: 34, delay: 0.4, mult: 0.5, knock: 8, allyHeal: 0.15, from: 'self', vis: 'sound', cdMul: 0.56 },
      { n: 'Mondsegen', arch: 'multi', range: 100, r: 34, cnt: 7, sr: 12, gap: 0.1, fall: 0.35, delay: 0.35, mult: 0.45, knock: 6, allyHeal: 0.1, drop: 'star', vis: 'glitter', shake: 0.2, cdMul: 0.88 }
    ]
  };
  for (const k in VAR) for (const d of VAR[k]) { if (d.arch === 'trap') d.vis = 'zSpikes'; if (d.bubble && !d.cdMul) d.cdMul = 1.5; } // Schild-Attacken laden länger
  // Sonder-Attacken: dritte Möglichkeit je Typ und Stufe (Variante 2), bekommen EXTRA_P der Karten (je zur Hälfte aus Standard und Variante)
  // soulChain: lila Ketten fahren von links und rechts auf ein Ziel, die Karte reißt 1 s in zwei Hälften und nimmt dann pct seiner max. KP Schaden
  const EXTRA = {
    psychic: [null, null, null, null, { n: 'Seelenketten', arch: 'soulChain', range: 110, delay: 0.6, chain: 0.35, split: 1.0, pct: 0.5, from: 'rune', vis: 'soulChain', cdMul: 2.342, shake: 0.4, flash: true }]
  };
  const EXTRA_P = 0.25;
  // Angriff nach Typ, Stufe und Variante (0 = Grundangriff, 1 = zweite Variante, 2 = Sonder-Attacke)
  const atk = (k, tier, v) => (v === 2 ? EXTRA[k] : v ? VAR[k] : ATTACKS[k])?.[tier - 1];
  // Variante einer Karte: fest nach Karten-ID
  // Fallen-Varianten sind selten (TRAP_P), Schild-Varianten etwas seltener (SHIELD_P), sonst 50 % der Karten/Würfe
  const TRAP_P = 0.15, SHIELD_P = 0.3;
  const SCHILD = d => /schild/i.test(d && d.n || ''), SCHILD_P = 0.75; // v95: Attacken mit „Schild“ im Namen 25 % seltener
  function pickV(k, tier, r) { const d = VAR[k] && VAR[k][tier - 1]; if (EXTRA[k] && EXTRA[k][tier - 1] && (r % 0.5) >= 0.5 * (1 - EXTRA_P)) return 2; return r < (!d ? 0.5 : d.varP != null ? d.varP : d.arch === 'trap' ? TRAP_P : d.bubble ? SHIELD_P * (SCHILD(d) ? SCHILD_P : 1) : 0.5) ? 1 : 0; }
  function varOf(c, k, tier) { const s = String(c.cid || c.id || c.name || ''); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    const bit = (h >>> 3) & 1; if (!k) return bit;
    return pickV(k, tier, (bit ? 0 : 0.5) + ((h >>> 4) % 1000) / 2000); } // bit 1 ↔ r < 0.5: andere Karten behalten ihre Variante
  // Bäume (Laubbaum, Tanne, Palme): wenn sie zerstört werden, kippen sie zur Seite um
  const TREES = new Set(['tree', 'pine', 'palm']), TREE_FALL = 0.35, TREE_LEN = 38, TREE_DMG = 0.2, TREE_STUN = 0.5;
  const PARA_DUR = 10, PARA_SLOW = 0.7, PARA_CD = 1.3, POP_MUL = 0.5, POP_R = 30; // Lähmung 10 s; Projektilschild platzt mit 50 % Schaden
  // Stufe aus dem stärksten Angriff der echten Karte
  // ---- Signatur-Attacken nach Aussehen (2 je Typ) ----
  // Passt das Pokémon zu einer Aussehen-Liste und der Kartentyp zur Attacke, ersetzt sie die Stufen-Attacke.
  // Stärke bleibt an den Kartenschaden gebunden (mult), schwere Attacken laden länger (cdMul).
  // leap: Angreifer springt aufs Ziel · Optik angelehnt an Pixel-Effektpakete (Slashes, Impacts, Staub) von itch.io
  const SIG = {
    fireMane: { k: 'fire', n: 'Flammenmähne', arch: 'dashline', range: 70, len: 72, w: 12, delay: 0.35, mult: 0.95, knock: 16, vis: 'fireDash' },
    blaze: { k: 'fire', n: 'Lodern', arch: 'blaze', range: 200, delay: 0.5, burst: 2.5, from: 'self', r: 22, vis: 'blazeBig', cdMul: 2.72, shake: 0.4, flash: true }, // v133: verbrennt alle Gegner; schon Verbrannte erleiden 250 % und verlieren die Verbrennung (Auslodern)
    phoenix: { k: 'fire', n: 'Phönixsturz', arch: 'aoe', range: 100, r: 26, delay: 0.9, mult: 1.1, knock: 22, from: 'sky', fall: 'phoenix', vis: 'boom', shake: 0.3, cdMul: 1.25 },
    hydroCannon: { k: 'water', n: 'Hydrokanone', arch: 'aoe', range: 110, r: 22, delay: 0.7, mult: 1.1, knock: 24, from: 'proj', vis: 'boom', shake: 0.25, cdMul: 1.2 },
    tentacle: { k: 'water', n: 'Tentakelgriff', arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.9, knock: 0, root: 1.2, from: 'ground', vis: 'tentacles' },
    bloom: { k: 'grass', n: 'Riesenblüte', arch: 'aoe', self: true, r: 34, delay: 0.5, mult: 0.85, knock: 14, heal: 0.1, from: 'self', vis: 'bloom' },
    woodHammer: { k: 'grass', n: 'Holzhammer', arch: 'aoe', range: 50, r: 26, delay: 1.0, mult: 1.35, knock: 26, from: 'sky', fall: 'log', vis: 'quake', shake: 0.35, cdMul: 1.6 },
    magnet: { k: 'electric', n: 'Magnetfeld', arch: 'zone', range: 100, r: 26, dur: 2.08, tick: 0.4, mult: 0.99, pull: 26, from: 'proj', delay: 0.4, vis: 'zMagnet', cdUp: 1.1 }, // v94: Abklingzeit +10 %, Dauer −20 %, Schaden +10 %
    thunderFang: { k: 'electric', n: 'Donnerzahn', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 14, vis: 'fangs' },
    psyHammer: { k: 'psychic', n: 'Psychohammer', arch: 'aoe', self: true, r: 42, delay: 1.15, mult: 1.75, knock: 34, from: 'self', vis: 'psyHammer', cdMul: 2.3, shake: 0.35, flash: true },
    dreamMist: { k: 'psychic', n: 'Traumnebel', arch: 'zone', range: 100, r: 24, dur: 2.5, tick: 0.5, mult: 0.8, root: true, from: 'rune', delay: 0.5, vis: 'zDream' },
    spinKick: { k: 'fighting', n: 'Wirbeltritt', arch: 'aoe', self: true, r: 30, delay: 0.4, mult: 0.95, knock: 26, from: 'self', vis: 'spinKick' },
    pillar: { k: 'fighting', n: 'Pfeilerschlag', arch: 'aoe', range: 45, r: 28, delay: 1.0, mult: 1.4, knock: 28, from: 'sky', fall: 'pillar', vis: 'quake', shake: 0.4, cdMul: 1.7, column: true }, // v125: lässt eine Säule stehen, die wie ein Baum umkippt
    crows: { k: 'dark', n: 'Krähenschwarm', arch: 'multi', range: 100, r: 18, cnt: 14, sr: 12, gap: 0.09, fall: 0.45, delay: 0.3, mult: 0.4, knock: 6, drop: 'crow', vis: 'crowPeck', flock: true, cdUp: 2 }, // v131: doppelt so lange (14 Krähen), doppelte Abklingzeit, Schwarm kreist über dem Feld
    illusion: { k: 'dark', n: 'Trugbild', arch: 'dashline', range: 80, len: 80, w: 10, delay: 0.3, mult: 1.0, knock: 12, vis: 'phantomDash', evade: 0.5, evadeP: 0.5 }, // v122: bis 0,5 s nach dem Einsatz 50 % Ausweichen
    kingBlade: { k: 'metal', n: 'Königsklinge', arch: 'melee', range: 20, mult: 1.8, knock: 0, stun: 1, vis: 'bigSlash', cdMul: 1.2 }, // v109: RW 20, 180 %, kein Rückstoß, betäubt 1 s
    ram: { k: 'metal', n: 'Rammbock', arch: 'dashline', range: 75, len: 75, w: 14, delay: 0.45, mult: 1.15, knock: 30, vis: 'ramDash', shake: 0.25, cdMul: 1.15 },
    tailSweep: { k: 'dragon', n: 'Drachenschweif', arch: 'aoe', self: true, r: 36, delay: 0.55, mult: 1.05, knock: 39, from: 'self', vis: 'tailSweep' }, // v124: Rückstoß +30 %
    skyDive: { k: 'dragon', n: 'Himmelssturz', arch: 'aoe', range: 100, r: 28, delay: 0.95, mult: 2.0, knock: 26, from: 'sky', fall: 'dragonDive', vis: 'boom', shake: 0.35, cdMul: 1.3, cdAdd: 1, recoil: 0.1 }, // v103: 200 % Schaden, kostet dich 10 % deiner max. KP; v104: Abklingzeit +1 s
    bellyFlop: { k: 'normal', n: 'Bauchplatscher', arch: 'aoe', range: 70, r: 30, delay: 1.5, mult: 1.5, knock: 24, from: 'leap', leap: true, vis: 'quake', shake: 0.3, cdMul: 1.3 }, // v110: Ausholen 1,5 s, 150 %
    featherGale: { k: 'normal', n: 'Orkanfedern', arch: 'zone', range: 100, r: 24, dur: 2.4, tick: 0.4, mult: 1.2, pull: -22, from: 'proj', delay: 0.4, vis: 'zFeathers' },
    ribbons: { k: 'fairy', n: 'Schleifenband', arch: 'beam', range: 90, w: 8, delay: 0.45, mult: 0.9, knock: -18, vis: 'ribbons' },
    sugarRain: { k: 'fairy', n: 'Zuckerregen', arch: 'multi', range: 95, r: 18, cnt: 6, sr: 12, gap: 0.1, fall: 0.35, delay: 0.3, mult: 0.42, knock: 4, heal: 0.06, drop: 'candy', vis: 'glitter' }
  };
  // Flächeneffekte 10 % größer (v94): Radius von Flächen, Zonen, Fallen, Einschlägen, Schlusseinschlag, Lavasee und Lavabomben-Streuung
  const AREA_MUL = 1.1, areaUp = d => { if (!d) return; for (const f of ['r', 'sr', 'lr', 'spread']) if (typeof d[f] === 'number') d[f] = Math.round(d[f] * AREA_MUL * 10) / 10; if (d.final) areaUp(d.final); };
  for (const k in ATTACKS) ATTACKS[k].forEach(areaUp);
  for (const k in VAR) VAR[k].forEach(areaUp);
  // v128: alle Fallen betäuben 2 s, +2 s Abklingzeit, jede ausgelöste Falle verkürzt die Abklingzeit um 0,5 s; Glutfalle verbrennt immer
  for (const list of Object.values(VAR)) for (const d of list) if (d && d.arch === 'trap') { d.stunFor = 2; d.cdAdd = (d.cdAdd || 0) + 2; d.trapCdBack = 0.5; if (d.n === 'Glutfalle') d.burnAlways = true; }
  // v146: starke Signatur-Attacken bekommen die große Inszenierung wie Stufe-5-Attacken
  for (const id of ['blaze', 'phoenix', 'woodHammer', 'psyHammer', 'pillar', 'kingBlade', 'skyDive', 'bellyFlop']) if (SIG[id]) SIG[id].ult = true;
  // v114: Hammer-Attacken lähmen 2 s, dafür +1 s Abklingzeit
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/hammer/i.test(d && d.n || '')) { d.paraFix = 2; d.cdAdd = (d.cdAdd || 0) + 1; }
  // v95: Attacken mit „Schild“ im Namen: +20 % Schaden, dafür 0,5 s mehr Abklingzeit
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (SCHILD(d)) { d.mult = Math.round((d.mult == null ? 1 : d.mult) * 1.2 * 1000) / 1000; d.cdAdd = 0.5; }
  Object.values(SIG).forEach(areaUp);
  // Aussehen → Signatur-Attacke (englische Namen; eine Art kann mehrere haben, es zählt die zum Kartentyp passende)
  const LOOKS = {
    blaze: 'charmander charmeleon charizard magby magmar magmortar litwick lampent chandelure salandit salazzle sizzlipede centiskorch heatran cyndaquil quilava typhlosion',
    fireMane: 'ponyta rapidash growlithe arcanine entei houndour houndoom litleo pyroar blitzle zebstrika',
    phoenix: 'moltres ho-oh fletchling fletchinder talonflame torchic combusken blaziken oricorio',
    hydroCannon: 'squirtle wartortle blastoise clauncher clawitzer remoraid octillery horsea seadra kingdra',
    tentacle: 'tentacool tentacruel frillish jellicent mareanie toxapex grapploct clobbopus',
    bloom: 'bulbasaur ivysaur venusaur oddish gloom vileplume bellossom chikorita bayleef meganium budew roselia roserade petilil lilligant sunkern sunflora cherubi cherrim shaymin comfey florges floette flabébé',
    woodHammer: 'trevenant phantump turtwig grotle torterra exeggutor tropius grookey thwackey rillaboom seedot nuzleaf shiftry sudowoodo bonsly skiddo gogoat',
    magnet: 'magnemite magneton magnezone voltorb electrode klink klang klinklang rotom regieleki tynamo eelektrik eelektross',
    thunderFang: 'raikou electrike manectric shinx luxio luxray jolteon yamper boltund zeraora pawmi pawmo pawmot blitzle zebstrika',
    psyHammer: 'golett golurk hattrem hatterene bronzor bronzong baltoy claydol',
    dreamMist: 'drowzee hypno munna musharna cresselia darkrai',
    spinKick: 'hitmonlee hitmontop tyrogue mienfoo mienshao hawlucha meditite medicham scraggy scrafty',
    pillar: 'timburr gurdurr conkeldurr machop machoke machamp geodude graveler golem onix rhyhorn rhydon rhyperior regirock sudowoodo bonsly',
    crows: 'murkrow honchkrow vullaby mandibuzz yveltal rookidee corvisquire corviknight bombirdier',
    illusion: 'zorua zoroark purrloin liepard sneasel weavile meowth persian nickit thievul',
    kingBlade: 'honedge doublade aegislash pawniard bisharp kingambit scizor escavalier cobalion zacian',
    ram: 'aron lairon aggron steelix shieldon bastiodon cufant copperajah probopass forretress beldum metang metagross registeel',
    tailSweep: 'dratini dragonair rayquaza axew fraxure haxorus gible gabite garchomp trapinch vibrava flygon goomy sliggoo goodra dragalge dracozolt dracovish',
    skyDive: 'dragonite bagon shelgon salamence noibat noivern swablu altaria latias latios deino zweilous hydreigon druddigon reshiram zekrom charizard',
    bellyFlop: 'snorlax munchlax jigglypuff wigglytuff chansey blissey happiny slakoth vigoroth slaking lickitung lickilicky wooloo dubwool regigigas miltank skwovet greedent',
    featherGale: 'pidgey pidgeotto pidgeot spearow fearow doduo dodrio hoothoot noctowl taillow swellow starly staravia staraptor pidove tranquill unfezant rufflet braviary tornadus chatot squawkabilly',
    ribbons: 'sylveon flabébé floette florges spritzee aromatisse',
    sugarRain: 'milcery alcremie swirlix slurpuff cleffa clefairy clefable togepi togetic togekiss cottonee whimsicott igglybuff jigglypuff wigglytuff'
  };
  const LOOK = new Map(), LOOK_COUNT = {};
  for (const [id, list] of Object.entries(LOOKS)) for (const sp of list.split(' ')) { LOOK.set(sp, [...(LOOK.get(sp) || []), id]); LOOK_COUNT[id] = (LOOK_COUNT[id] || 0) + 1; }
  // Art aus dem englischen Kartennamen: ohne Besitzer, Mega/Radiant …, ohne ex/V/GX …
  function speciesKey(name) {
    return String(name || '').toLowerCase().replace(/^.*['’]s\s+/, '').replace(/^(mega|radiant|dark|light|shining|ancient)\s+/, '').replace(/[\s-]+(ex|gx|v|vmax|vstar|v-union|break|lv\.x|prime|legend|star|δ)\b.*$/i, '').trim();
  }
  function sigFor(c, k) {
    const sp = speciesKey(c.en || c.name), ids = LOOK.get(sp) || LOOK.get(sp.replace(/^(alolan|galarian|hisuian|paldean)\s+/, '')) || [];
    return ids.find(id => SIG[id].k === k) || null;
  }
  const tierOf = dmg => dmg >= 180 ? 5 : dmg >= 120 ? 4 : dmg >= 70 ? 3 : dmg >= 30 ? 2 : 1;
  // Stärkere Angriffe brauchen etwas länger, schnelle Pokémon (wenig Rückzug) weniger
  const CD_EXTRA = [0, 0, 0.05, 0.12, 0.22];

  function cdFor(base, def, retreat) {
    if (def.cdFix) return def.cdFix; // feste Abklingzeit (unabhängig von Rückzug und Stufe)
    let cd = base * (1 + CD_EXTRA[def.tier - 1] * (0.7 + 0.15 * Math.max(0, Math.min(4, retreat || 0))));
    return cd * (def.cdMul || (def.tier >= 4 ? 1.1 : 1)) * (def.cdUp || 1) + (def.cdAdd || 0); // cdAdd: feste Sekunden obendrauf; mächtige Angriffe laden länger; cdUp: zusätzlicher Aufschlag einzelner Attacken
  }
  // Auslöse-Distanz: Flächen um sich selbst = Radius, Sprungangriffe = Sprungweite, sonst Reichweite
  const trigOf = (d, k) => d.dash ? 80 : d.self && d.arch !== 'trap' ? d.r * 0.8 : (d.range || RANGE[k] || 60);
  // Typ-Effekt: kurz, ohne Erklärung der Zustände (gleich für alle Attacken eines Typs)
  const TYPE_FX = { fire: '20 % je Treffer: verbrennt', water: '20 % je Treffer: verlangsamt', ice: '20 % je Treffer: verlangsamt, friert oft kurz ein',
    grass: '20 % je Treffer: heilt dich um 25 % des Schadens', electric: '20 % je Treffer: lähmt', psychic: '20 % je Treffer: verwirrt',
    dark: '20 % je Treffer: vergiftet', metal: '20 % je Treffer: Schild für dich (−30 % Schaden)', fairy: '20 % je Treffer: heilt dich um 8 % deiner max. KP' };
  const pct = x => Math.round(x * 100) + ' %';
  const TYPE_P = 0.2;
  // Wow-Ebene: welche Attacken die große Inszenierung bekommen (Stufe 5, Sonder-Attacken und starke Signaturen)
  const isUlt = d => !!d && (d.ult || (d.tier >= 5 && !d.sig) || d.arch === 'soulChain'); // Chance, dass der Typ-Effekt bei einem Treffer eintritt
  // Lesbare Effekte einer Attacke: kurze Zeilen, einheitlich (Form, Schaden, Wirkung auf Gegner, Wirkung auf dich/Team, Typ-Effekt).
  // Abklingzeit steht nicht hier, sondern als Zahl (inkl. aller Aufschläge) neben der Attacke.
  const num = x => String(x).replace('.', ',');
  function describe(d) {
    if (!d) return [];
    if (d.metronome) return ['Metronom: jedes Mal eine zufällige Attacke irgendeines Typs und jeder Stufe'];
    const out = [], m = d.mult == null ? 1 : d.mult;
    const shape = {
      melee: d.blink ? 'Taucht hinter dem Ziel auf und schlägt zu' : d.dash ? 'Stürmt aufs Ziel zu, dann Nahkampf' : 'Nahkampf gegen ein Ziel',
      proj: d.volley ? d.volley + ' Geschosse nacheinander auf ein Ziel' : d.twin ? '2 Geschosse: aufs Ziel und den nächsten Gegner, treffen immer' : 'Geschoss auf ein Ziel',
      beam: 'Strahl: trifft alle Gegner in einer Linie',
      aoe: d.self ? 'Fläche um dich' : d.leap ? 'Sprung auf die Gegner, Fläche beim Aufprall' : 'Fläche um das Ziel',
      multi: (d.cnt || 1) + ' Einschläge in einer Fläche' + (d.final ? ', dazu ein großer Schlusseinschlag' : ''),
      zone: d.armor ? 'Eiszapfen kreisen ' + num(d.dur || 0) + ' s um dich und treffen sehr nahe Gegner' : d.swarm ? d.swarm + ' Feuerwirbel wandern ' + num(d.dur || 0) + ' s über die Karte' : d.storm ? 'Gewitterwolke für ' + num(d.dur || 0) + ' s: Blitze schlagen verteilt ein' : 'Bleibende Fläche für ' + num(d.dur || 0) + ' s',
      chain: 'Springt auf bis zu ' + (d.cnt || 1) + ' Gegner über',
      dashline: 'Rast in einer Linie durch alle Gegner',
      blaze: 'Verbrennt alle Gegner. Wer schon brennt, lodert aus: ' + pct(d.burst || 2.5) + ' Schaden, die Verbrennung endet',
      soulChain: 'Ketten reißen die Karte des Ziels ' + num(d.split || 1) + ' s in zwei Hälften (es kann nichts tun)',
      trap: 'Falle ' + (d.self ? 'unter dir ' : '') + 'für ' + num(d.dur || 0) + ' s: trifft Gegner, die hineinlaufen',
      volcano: 'Vulkan: schleudert Lavabomben und hinterlässt einen Lavasee'
    }[d.arch];
    if (shape) out.push(shape);
    // Schaden
    if (d.arch === 'soulChain') out.push(pct(d.pct || 0.5) + ' der max. KP des Ziels als Schaden');
    else if (d.arch !== 'blaze' && d.arch !== 'volcano' && !d.storm) out.push(pct(m) + ' Schaden' + (d.volley ? ' je Geschoss' : d.arch === 'zone' || d.arch === 'trap' ? ' je Treffer' : d.arch === 'multi' ? ' je Einschlag' : d.arch === 'chain' ? ' je Ziel' : ''));
    if (d.dbl) out.push(pct(d.dbl) + ' Chance auf doppelten Schaden');
    if (d.lowBonus) out.push('+' + pct(d.lowBonus) + ' Schaden gegen Ziele unter 50 % KP');
    if (d.rage) out.push('Wird mit jedem Einsatz im Kampf ' + pct(d.rage) + ' stärker');
    // Wirkung auf Gegner
    if (d.knock > 0) out.push(d.knock >= 26 ? 'Starker Rückstoß' : 'Rückstoß');
    if (d.knock < 0) out.push('Zieht Gegner heran');
    if (d.trDmg) out.push('Schwarzgurt-Lee: +' + pct(d.trDmg - 1) + ' Schaden, Rückstoß doppelt so weit');
    if (d.trW) out.push('Marinus: ' + pct(d.trW - 1) + ' breiter');
    if (d.pull > 0) out.push('Saugt Gegner in die Mitte');
    if (d.pull < 0) out.push('Drückt Gegner weg');
    if (d.root) out.push(typeof d.root === 'number' ? 'Hält ' + num(d.root) + ' s fest' : 'Hält fest');
    if (d.slow) out.push('Verlangsamt');
    if (d.slowFor) out.push('Verlangsamt ' + num(d.slowFor) + ' s');
    if (d.stun) out.push('Betäubt ' + num(d.stun) + ' s');
    if (d.stunFor) out.push('Betäubt ' + num(d.stunFor) + ' s');
    if (d.paraFix) out.push('Lähmt ' + num(d.paraFix) + ' s');
    if (d.para) out.push(d.para >= 1 ? 'Lähmt' : pct(d.para) + ' Chance: lähmt');
    if (d.burnAlways) out.push('Verbrennt immer');
    if (d.levitate) out.push('Lässt Gegner ' + num(d.levitate) + ' s schweben, dann Absturz');
    if (d.lift) out.push('Hebt Gegner an: sie nehmen mehr Schaden');
    if (d.abyss) out.push('Gegner unter ' + pct(d.abyss) + ' KP im Riss scheiden aus');
    if (d.boulder) out.push('Fels bleibt ' + num(d.boulder) + ' s als Hindernis liegen');
    if (d.column) out.push('Lässt eine Säule stehen (umgestoßen: 20 % der max. KP und 0,5 s betäubt für alle darunter)');
    if (d.trees) out.push('Lässt ' + d.trees + ' Bäume wachsen (umgestoßen: 20 % der max. KP und 0,5 s betäubt für alle darunter)');
    // Wirkung auf dich und dein Team
    if (d.ride) out.push('Du reitest auf der Welle mit');
    if (d.haste) out.push('Danach ' + num(d.haste) + ' s doppelt so schnell');
    if (d.evade) out.push('Bis ' + num(d.evade) + ' s danach: ' + pct(d.evadeP || 0.5) + ' Chance, Treffern auszuweichen');
    if (d.recoil) out.push('Kostet dich ' + pct(d.recoil) + ' deiner max. KP');
    if (d.heal) out.push('Bei Treffer: heilt dich um ' + pct(d.heal) + ' deiner max. KP');
    if (d.armor) out.push('Die nächsten ' + d.armor + ' Treffer gegen dich: −' + pct(d.armorCut || 0.3) + ' Schaden');
    if (d.selfShield) out.push('Schild für ' + num(d.selfShield) + ' s (−30 % Schaden)');
    if (d.bubble) out.push('Projektilschild: blockt den nächsten Angriff ganz, platzt dann (50 % Schaden in der Nähe)');
    if (d.rally) out.push('Eigene Pokémon im Radius (auch du): ' + num(d.rallyDur || 2.5) + ' s lang +' + pct(d.rally) + ' Schaden');
    if (d.allyHeal) out.push('Heilt dein nächstes anderes Pokémon um ' + pct(d.allyHeal) + ' seiner max. KP');
    if (d.cleanse) out.push('Befreit bis zu ' + d.cleanse + ' eigene Pokémon (auch dich) von allen Zuständen');
    if (d.trapCdBack) out.push('Jedes Auslösen verkürzt die Abklingzeit um ' + num(d.trapCdBack) + ' s');
    if (TYPE_FX[d.k] && d.arch !== 'blaze' && d.typeP !== 0) out.push(d.typeP ? TYPE_FX[d.k].replace('20 %', pct(d.typeP)) : TYPE_FX[d.k]);
    return out;
  }
  // c: {id, name, img, type (EN), hp, dmg, retreat, weak[], resist[], level, owner, atk, stars (0/1/2), ex}
  // Seltenheit → Rahmenstufe: 0 grau, 1 grün, 2 blau, 3 gelb, 4 lila, 5 gold
  function rarTier(r) {
    r = String(r || '').toLowerCase();
    if (/special illustration|hyper|secret|rainbow|gold|futuristic|futuristisch/.test(r)) return 5;
    if (/mega attack|illustration|ultra|shiny/.test(r)) return 4;
    if (/double|ace spec|radiant|holo (v|ex|gx|lv|break|prime|star)|vmax|vstar|\bex\b|\bgx\b|amazing|prism|legend/.test(r)) return 3;
    if (/rare/.test(r)) return 2;
    if (/uncommon/.test(r)) return 1;
    return 0;
  }
  // Super Art Rares der Schwert-&-Schild-Ära: Alternate Arts von V, VMAX (besonderes Artwork, z. B. Giratina V 186).
  // TCGdex führt sie nur als „Ultra Rare“ / „Secret Rare“ wie die normalen Full Arts, daher fest nach Karten-ID (Set → Nummern).
  const SAR_ALT = {
    swsh5: [146, 151, 153, 155, 168, 170], // Kampfstile
    swsh6: [164, 166, 168, 170, 172, 174, 177, 179, 183, 185, 201, 203, 205], // Schaurige Herrschaft
    swsh7: [167, 175, 180, 182, 184, 186, 189, 192, 194, 196, 198, 205, 209, 212, 215, 218, 220], // Drachenwandel
    swsh8: [245, 251, 252, 255, 257, 266, 269, 270, 271], // Fusionsangriff
    swsh9: [154, 156, 162, 166], // Strahlende Sterne
    swsh10: [161, 163, 167, 172, 175, 177], // Astralglanz
    'swsh10.5': [72, 74], // Pokémon GO
    swsh11: [177, 180, 184, 186], // Verlorener Ursprung
    swsh12: [177, 181, 184, 186], // Silberne Sturmwinde
    swshp: ['SWSH179', 'SWSH180', 'SWSH181', 'SWSH182', 'SWSH183', 'SWSH184'] // Promos (Evoli-Entwicklungen)
  };
  const SAR_SET = new Set(Object.entries(SAR_ALT).flatMap(([s, l]) => l.map(n => s + '-' + String(n).toUpperCase())));
  const SAR_RAR = 'Special Illustration Rare';
  function isSarId(id) {
    id = String(id || ''); const i = id.lastIndexOf('-'); if (i < 0) return false;
    const loc = id.slice(i + 1), n = /^\d+$/.test(loc) ? String(parseInt(loc, 10)) : loc.toUpperCase();
    return SAR_SET.has(id.slice(0, i) + '-' + n);
  }
  // Karte (Pool-Datensatz oder Kämpfer) als Super Art Rare markieren: 2 Sterne, Seltenheit Gold
  function sarFix(c) {
    if (!c || !isSarId(c.id)) return c;
    c.stars = 2; c.sarAlt = true;
    if ('rar' in c) c.rar = SAR_RAR;
    if ('rarEn' in c || !('rar' in c)) c.rarEn = SAR_RAR;
    return c;
  }
  // Seltenheit → Basis-Bonus auf KP und Schaden: Super Art Rare (Special Illustration Rare) +54 % (v94: 1,4 × 1,1), Gold (Hyper, Mega Hyper, Gold, Futuristic) +35 %,
  // Art Rare (Illustration Rare) +35 %, Mega Attack Rare +25 %, andere Full Arts (Ultra Rare, Full Art) +10 %
  const SAR_MUL = 1.54;
  function rarMul(c) {
    const r = String((c && (c.rar || c.rarEn || c.rarity)) || '').toLowerCase(), st = (c && c.stars) || 0;
    if (st >= 2 || /special illustration|spezial-?illustration/.test(r)) return SAR_MUL;
    if (/hyper|gold|futuristic|futuristisch/.test(r)) return 1.35;
    if (st === 1 || /illustration/.test(r)) return 1.35;
    if (/mega attack/.test(r)) return 1.25;
    if (/ultra|full art/.test(r)) return 1.1;
    return 1;
  }
  // Karten ohne oder mit sehr wenig Schaden: Schaden passend zu KP und Seltenheit (unter 60 % des Erwartungswerts → Erwartungswert)
  const DMG_RATIO = 0.45, TIER_DMG = [1, 1, 1.05, 1.1, 1.15, 1.2];
  function effDmg(c) {
    const hp = c.hp > 0 ? c.hp : 60, exp = Math.round(hp * DMG_RATIO * TIER_DMG[rarTier(c.rar || c.rarEn || c.rarity)]), d = c.dmg > 0 ? c.dmg : 0;
    return d < exp * 0.6 ? exp : d;
  }
  const MEW_CD = 0.8; // Mew: alle Abklingzeiten −20 % (kann dafür keine Attacken lernen)
  // Items (jedes Pokémon trägt höchstens eins); n = Name, d = Wirkung
  const ITEMS = {
    claw: { n: 'Klaue', d: '+10 % Schaden' },
    armor: { n: 'Panzerschutz', d: 'Startet mit einem Schild aus 10 % der max. KP' },
    leftovers: { n: 'Überreste', d: 'Heilt jede Sekunde 2 % der max. KP' },
    heart: { n: 'Herz', d: 'Ein zusätzliches Leben (nicht bei Nuzlocke)', life: true },
    focus: { n: 'Fokusband', d: 'Übersteht einmal pro Kampf einen tödlichen Treffer mit 1 KP und nimmt danach 3 s keinen Schaden' },
    quickclaw: { n: 'Flinkklaue', d: '−10 % Abklingzeit' },
    berry: { n: 'Sinelbeere', d: 'Heilt einmal pro Kampf 25 % der KP, wenn die KP unter 30 % fallen' },
    lifeorb: { n: 'Lebensorb', d: '+20 % Schaden, jede eigene Attacke kostet 2 % der max. KP' },
    belt: { n: 'Expertengurt', d: '+20 % Schaden gegen Gegner, die schwach gegen den eigenen Typ sind' },
    luckyegg: { n: 'Glücks-Ei', d: 'K.O.s zählen doppelt für das Level-up' },
    helmet: { n: 'Dornenhelm', d: 'Nahkämpfer, die den Träger treffen, nehmen 10 % ihres Schadens selbst' },
    heavy: { n: 'Schwerer Ball', d: 'Kein Rückstoß gegen den Träger, also kein Runterfallen vom Rand' },
    scope: { n: 'Fernglas', d: '+15 % Reichweite' }
  };
  const ITEM_DMG = { claw: 1.1, lifeorb: 1.2 }, SCOPE = 1.15, BURN_PCT = 0.05, POISON_DMG = 2; // Verbrennung 5 % max. KP/s; Gift 2 pro Stapel/s
  const ELITE_SHINE = { band: ['#ff9a9a', '#ff2a3c', '#ffd0d0'], star: '#ffd6d6', dots: ['#ff3b4e', '#ff9aa4', '#ffffff'] }; // roter Schimmer der Elite
  const pick2 = a => a[Math.floor(Math.random() * a.length)];
  // Attacke für einen Kämpfer anpassen: Fernglas (Reichweite) und Trainer-Effekte (Marinus: breitere Wellen, Schwarzgurt-Lee: Rückstoß-Attacken)
  const WAVES = new Set(['Surfer', 'Tsunami']), hasKnock = d => d.knock > 0 || !!(d.final && d.final.knock > 0);
  function scoped(d, k, c) {
    if (c.item === 'scope' && !d.self && !d.dash) d = { ...d, range: (d.range || RANGE[k] || 60) * SCOPE };
    if (c.waveW && WAVES.has(d.n)) d = { ...d, w: d.w * c.waveW, w0: d.w, trW: c.waveW };
    if (c.knockUp && hasKnock(d)) d = { ...d, trDmg: c.knockUp.dmg };
    return d;
  }
  // Kettenblitz, den Trainer Volkner bei Treffern auslöst
  const BONUS_CHAIN = { tier: 3, k: 'electric', ...ATTACKS.electric.find(d => d.n === 'Kettenblitz'), bonusChain: true };
  function makeFighter(c) {
    const lv = Math.max(1, c.level || 1), k0 = TYPE_KEY[c.type] || 'normal', k = k0 === 'water' && isIce(c.en || c.name) ? 'ice' : k0;
    // Basiswerte (KP, Schaden): Bonus nach Seltenheit (rarMul), ex-Karten −20 %, dazu +5 % pro Level
    const d0 = effDmg(c);
    const mul = rarMul(c) * (c.ex ? EX_MALUS : 1) * (1 + LEVEL_BONUS * (lv - 1)); // Seltenheit = Basiswert, dann ex und Level
    let dmg = d0 * mul * (ITEM_DMG[c.item] || 1) * (c.dmgMul || 1) * DMG_SCALE, cd = 2.1 + 0.35 * Math.min(4, c.retreat || 0);
    if (k === 'normal') cd *= 0.85;
    let tier = tierOf(d0), sid = sigFor(c, k), def0 = sid ? { tier, sig: true, ...SIG[sid] } : { tier, k, ...atk(k, tier, varOf(c, k, tier)) }, cdBase = cd;
    // Relaxo (alle Varianten): Bauchplatscher mit doppelter Aufprallfläche und doppeltem Schaden
    const def = sid === 'bellyFlop' && speciesKey(c.en || c.name) === 'snorlax' ? { ...def0, r: def0.r * 2, mult: def0.mult * 2, snorlax: true } : def0;
    // Schillernd: alle Abklingzeiten −15 %
    const sh = (c.shiny ? SHINY_CD : 1) * (c.mew ? MEW_CD : 1) * (c.item === 'quickclaw' ? 0.9 : 1) * (c.elite ? 0.9 : 1) * (c.pika ? 0.75 : 1); // Elite: −10 % Abklingzeit; Kugelblitz (Pikachu): −25 %
    cd = cdFor(cdBase, def, c.retreat) * sh;
    // Bis zu 2 Attacken mit eigener Abklingzeit: null = eigene Attacke, {k, tier} = gelernte
    const moves = (c.moves && c.moves.length ? c.moves : [null]).slice(0, 2).map(m => {
      if (!m || !atk(m.k, m.tier, m.v)) return { own: true, k, def: c.mew ? { ...scoped(def, k, c), n: 'Metronom', metronome: true } : scoped(def, k, c), cd }; // Mew: Metronom
      const d2 = scoped({ tier: m.tier, k: m.k, ...atk(m.k, m.tier, m.v) }, m.k, c);
      return { own: false, k: m.k, def: d2, cd: cdFor(cdBase, d2, c.retreat) * sh };
    });
    const maxHp = Math.round((c.hp > 0 ? c.hp : 60) * mul * (c.hpMul || 1)); // Elite und Trainer Christoph: doppelte KP
    const barrier = c.item === 'armor' ? Math.round(maxHp * 0.1) : 0;
    return { ...c, level: lv, k, ck: k, tier, def: moves[0].def, cdBase, cdK: sh, maxHp, hp: maxHp, barrier, barrierMax: barrier, dmg, cd: moves[0].cd, moves, st: {}, alive: true, slot: -1, weak: c.weak || [], resist: c.resist || [] };
  }
  const DOT_KINDS = new Set(['tree', 'burn', 'poison', 'lava', 'swamp', 'spikes']);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ell = (x, y, cx, cy) => Math.hypot(x - cx, (y - cy) / 0.75); // Bodenabstand (Fläche ist perspektivisch gestaucht)

  class Sim {
    // opts.teams: zwei Teams (Karte.team 'p' / 'e'), kein Schaden im eigenen Team, alle sofort im Ring
    constructor(cards, rnd = Math.random, opts = {}) {
      this.rnd = rnd; this.t = 0; this.events = []; this.pending = []; this.refill = []; this.ko = []; this.zones = []; this.rocks = [];
      this.teams = !!opts.teams;
      this.arenaId = ARENAS[opts.arena] ? opts.arena : 'classic'; this.arena = ARENAS[this.arenaId];
      for (const o of this.arena.obst || []) this.rocks.push({ ...o, maxHp: o.hp, t0: -9, until: Infinity, obst: true }); // feste Hindernisse
      this.queue = cards.map(makeFighter);
      if (!this.teams) for (let i = this.queue.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]]; }
      this.total = this.queue.length;
      const n = this.teams ? this.queue.length : SLOTS;
      this.slots = new Array(n).fill(null);
      if (this.teams) {
        // eigene unten, Gegner oben, jeweils gleichmäßig auf einem Bogen
        const by = { p: this.queue.filter(f => f.team === 'p'), e: this.queue.filter(f => f.team !== 'p') };
        let i = 0;
        for (const [tm, list] of Object.entries(by)) list.forEach((f, j) => {
          const u = (j + 1) / (list.length + 1), ang = tm === 'p' ? Math.PI * (0.85 - 0.7 * u) : -Math.PI * (0.15 + 0.7 * u);
          this.queue.splice(this.queue.indexOf(f), 1); this.queue.unshift(f); this.enter(i++, null, ang);
        });
      } else for (let i = 0; i < SLOTS && this.queue.length; i++) this.enter(i, i);
      this.done = false; this.ranking = null; this.winTeam = null;
    }
    enter(i, k, ang0) {
      const f = this.queue.shift(); if (!f) { this.slots[i] = null; return; }
      const ang = ang0 != null ? ang0 : k != null ? -Math.PI / 2 + k * 2 * Math.PI / SLOTS : this.rnd() * Math.PI * 2;
      const rr = ang0 != null ? 0.75 : 0.85;
      [f.x, f.y] = this.spawnPos(ang, rr);
      if (f.mew) this.mewRoll(f);
      f.trig = trigOf(f.def, f.k);
      f.mspd = 26 * (2.4 / (f.def && f.def.cdFix ? (f.cdBase || 2.8) * (f.cdK || 1) : f.def && f.def.walkCd && f.def.cdMul ? f.cd / f.def.cdMul : f.cd)); // feste oder sehr kurze Abklingzeiten ändern das Lauftempo nicht // walkCd: kurze Abklingzeit macht nicht schneller f.tgt = null; f.retgt = 0;
      f.slot = i; f.enterT = this.t; f.next = this.t + 0.8 + this.rnd() * 1.6; f.tick = this.t + 1;
      if (f.moves.length > 1) f.moves.forEach((m, j) => { m.trig = trigOf(m.def, m.k); m.next = f.next + j * 0.6 * m.cd; });
      this.slots[i] = f; this.events.push({ e: 'enter', f, t: this.t });
    }
    // Startplatz: auf einem Bogen der Fläche, nicht in Hindernissen oder Gefahrenzonen
    spawnPos(ang, rr) {
      const sh = this.arena.feet, [cx, cy] = shapeCenter(sh);
      let rx = 88, ry = 74;
      if (sh.e) { rx = sh.e[2]; ry = sh.e[3]; } else { const xs = sh.p.map(q => q[0]), ys = sh.p.map(q => q[1]); rx = (Math.max(...xs) - Math.min(...xs)) / 2; ry = (Math.max(...ys) - Math.min(...ys)) / 2; }
      let [x, y] = clampShape(sh, cx + Math.cos(ang) * rx * rr, cy + Math.sin(ang) * ry * rr, 0.92);
      for (let k = 0; k < 40; k++) {
        const o = this.rocks.find(o => Math.hypot(x - o.x, (y - o.y) / 0.75) < o.r + 7), h = (this.arena.haz || []).find(h => Math.hypot((x - h.x) / (h.rx + 6), (y - h.y) / (h.ry + 6)) < 1);
        if (!o && !h) break;
        const c = o || h, dx = x - c.x || 0.5, dy = y - c.y || 0.5, l = Math.hypot(dx, dy) || 1; x += dx / l * 3; y += dy / l * 3; [x, y] = clampShape(sh, x, y, 0.95);
      }
      return [x, y];
    }
    clampXY(x, y, m = 1) { return clampShape(this.arena.feet, x, y, m); }
    offEdge(f) { return this.arena.fall && !inShape(this.arena.edge || this.arena.feet, f.x, f.y); }
    // Hindernis nimmt Schaden; bei 0 KP bricht es (Felsgrab-Brocken ohne KP bleiben ganz)
    hitObst(o, d) {
      if (!(o.hp > 0) || o.until <= this.t) return;
      o.hp -= Math.max(1, Math.round(d)); o.hitT = this.t; this.events.push({ e: 'ohit', o, t: this.t });
      if (o.hp <= 0) {
        o.hp = 0; o.until = this.t;
        if (TREES.has(o.kind) || o.topple) { // Baum (oder Säule von Pfeilerschlag) kippt um: trifft alle, auf die er fällt
          const dir = this.rnd() < 0.5 ? -1 : 1;
          this.events.push({ e: 'treefall', o: { ...o }, dir, t: this.t });
          this.pending.push({ treeHit: true, at: this.t + TREE_FALL, x: o.x, y: o.y, dir, stone: o.kind === 'pillar' });
        } else this.events.push({ e: 'break', kind: o.kind, x: o.x, y: o.y, t: this.t });
      }
    }
    alive() { return this.slots.filter(f => f && f.alive); }
    foesOf(a) { return this.alive().filter(x => x !== a && (!this.teams || x.team !== a.team)); }
    pickTarget(a) {
      const foes = this.foesOf(a); if (!foes.length) return null;
      if (this.rnd() < 0.6) return foes.reduce((m, x) => dist(x, a) < dist(m, a) ? x : m);
      return foes[Math.floor(this.rnd() * foes.length)];
    }
    // Felsbrocken: niemand läuft hindurch
    collide(f) {
      for (const o of this.rocks) { const dx = f.x - o.x, dy = (f.y - o.y) / 0.75, d = Math.hypot(dx, dy), m = o.r + 9; if (d < m) { const k = d ? m / d : 1; f.x = o.x + (d ? dx * k : m); f.y = o.y + (d ? dy * k : 0) * 0.75; } }
    }
    clamp(f) { [f.x, f.y] = clampShape(this.arena.feet, f.x, f.y); }
    // zufällige Stelle in der Arena (m: Abstand zum Rand)
    randomSpot(m = 0) {
      const sh = this.arena.feet, pts = sh.e ? [[sh.e[0] - sh.e[2], sh.e[1] - sh.e[3]], [sh.e[0] + sh.e[2], sh.e[1] + sh.e[3]]] : sh.p;
      const x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0])), y0 = Math.min(...pts.map(q => q[1])), y1 = Math.max(...pts.map(q => q[1]));
      for (let i = 0; i < 40; i++) {
        const x = x0 + m + this.rnd() * Math.max(1, x1 - x0 - 2 * m), y = y0 + m + this.rnd() * Math.max(1, y1 - y0 - 2 * m);
        if (inShape(sh, x, y) && inShape(sh, x + m, y) && inShape(sh, x - m, y) && inShape(sh, x, y + m) && inShape(sh, x, y - m)) return [x, y];
      }
      return clampShape(sh, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    move(f, dt) {
      const t = this.t;
      if (t - f.enterT < 0.5) return;
      // Rückstoß und Sprung haben Vorrang
      if (f.kb && f.kb.until > t) { f.x += f.kb.vx * dt; f.y += f.kb.vy * dt; this.collide(f); if (this.offEdge(f)) this.ringOut(f, f.kb.src); else if (!this.arena.fall) this.clamp(f); f.moving = true; return; }
      if (f.dash && f.dash.until > t) { const r = Math.min(1, dt / Math.max(0.01, f.dash.until - t)); f.x += (f.dash.x - f.x) * r; f.y += (f.dash.y - f.y) * r; this.clamp(f); f.moving = true; return; }
      if (f.st.root > t || f.liftUntil > t) { f.moving = false; return; }
      if (!f.tgt || !f.tgt.alive || t > f.retgt) { f.tgt = this.pickTarget(f); f.retgt = t + 3 + this.rnd() * 3; }
      let vx = 0, vy = 0;
      const b = f.tgt;
      if (f.dodgeUntil > t) { vx = f.dodgeX * 2.6; vy = f.dodgeY * 2.6; }
      else if (b) {
        const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        if (d > f.trig * 0.85) { vx = ux; vy = uy; }
        else if (f.trig > 60 && d < f.trig * 0.45 && !this.teams) { vx = -ux * 0.5; vy = -uy * 0.5; } // im Teamkampf kein Wegrennen (sonst endloses Ausweichen 1 gegen 1)
        else { const s = Math.sin(t * 0.9 + f.slot * 1.7) > 0 ? 1 : -1; vx = -uy * 0.35 * s; vy = ux * 0.35 * s; }
      }
      for (const o of this.slots) {
        if (!o || o === f || !o.alive) continue;
        if (this.teams && o === f.tgt) continue; // Teamkampf: zum eigenen Ziel darf man nah heran (Nahkampf, Flächen um sich)
        const dx = (f.x - o.x) / 34, dy = (f.y - o.y) / 30, d = Math.hypot(dx, dy);
        if (d < 1 && d > 0) { vx += dx / d * (1 - d) * 2.2; vy += dy / d * (1 - d) * 2.2; }
        else if (d === 0) vx += this.rnd() - 0.5;
      }
      for (const h of this.arena.haz || []) { // Gefahrenzonen meiden: hinaus laufen, nicht hinein
        const hx = (f.x - h.x) / (h.rx + 8), hy = (f.y - h.y) / (h.ry + 8), hd = Math.hypot(hx, hy) || 0.01, nx = hx / hd, ny = hy / hd;
        if (hd < 1) { const out = vx * nx + vy * ny; if (out < 0) { vx -= out * nx; vy -= out * ny; } vx += nx * (1.2 - hd); vy += ny * (1.2 - hd); }
      }
      const sp = f.mspd * (f.st.haste > t ? 2 : 1) * (f.st.slow > t ? 0.55 : 1) * (f.st.para > t ? PARA_SLOW : 1); // Lähmung: 30 % langsamer
      f.x += vx * sp * dt; f.y += vy * sp * dt; this.collide(f); this.clamp(f);
      f.moving = Math.hypot(vx, vy) > 0.2;
    }
    step(dt) {
      if (this.done) return;
      this.t += dt; const t = this.t;
      for (const f of this.slots) {
        if (!f || !f.alive) continue;
        if (f.tick <= t) {
          f.tick = t + 1;
          if (f.st.burn && f.st.burn.until > t) this.hurt(f, Math.max(1, Math.round(f.maxHp * BURN_PCT)), 'burn', f.st.burn.src);
          if (f.alive && f.st.poison && f.st.poison.until > t) this.hurt(f, POISON_DMG * f.st.poison.stacks, 'poison', f.st.poison.src);
          if (f.alive && f.item === 'leftovers') this.heal(f, Math.round(f.maxHp * 0.02)); // Überreste
        }
        for (const h of this.arena.haz || []) if (f.alive && inHaz(h, f.x, f.y)) { // Lava / Sumpf: Schaden alle 0,5 s
          if (h.slow) f.st.slow = Math.max(f.st.slow || 0, t + 0.6);
          if (h.dps > 0) f.hz = (f.hz || 0) + dt; if (f.hz >= 0.5) { f.hz -= 0.5; this.hurt(f, Math.max(1, Math.round(f.maxHp * h.dps * 0.5)), h.k, null); }
        }
        if (!f.alive) continue;
        this.move(f, dt);
        if (f.moves.length > 1) this.pickMove(f);
        if (t >= f.next && t - f.enterT > 0.5 && !(f.liftUntil > t) && !(f.splitUntil > t) && !(f.st.stun > t) && f.tgt && f.tgt.alive && dist(f.tgt, f) <= f.trig) { this.attack(f); if (f.cur) f.cur.next = f.next; }
      }
      this.updateZones(dt);
      for (let i = this.rocks.length - 1; i >= 0; i--) if (this.rocks[i].until <= t) { const o = this.rocks.splice(i, 1)[0]; if (!o.obst) this.events.push({ e: 'crumble', x: o.x, y: o.y, t }); }
      for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].at <= t) { const p = this.pending.splice(i, 1)[0]; this.resolve(p); }
      for (let i = this.refill.length - 1; i >= 0; i--) if (this.refill[i].at <= t) { const r = this.refill.splice(i, 1)[0]; this.enter(r.slot); }
      const teamEnd = this.teams && new Set(this.alive().map(f => f.team)).size <= 1;
      if (teamEnd || (!this.teams && !this.queue.length && !this.refill.length && !this.pending.length && this.alive().length <= 1)) {
        const w = this.alive()[0] || this.ko[this.ko.length - 1];
        if (this.teams) { this.winTeam = this.alive()[0] ? this.alive()[0].team : 'e'; this.pending.length = 0; this.refill.length = 0; }
        for (const f of [...this.alive(), ...this.ko]) f.ringTime = (f.alive ? t : f.koT) - f.enterT; // Zeit im Ring ab Betreten
        this.ranking = [w, ...this.ko.filter(f => f !== w).reverse()];
        this.zones.length = 0; this.rocks.length = 0;
        this.done = true; this.events.push({ e: 'end', winner: w, t });
      }
    }
    updateZones(dt) {
      const t = this.t;
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i], d = z.def, a = z.a;
        if (t > z.until || (z.attach && !a.alive)) { this.zones.splice(i, 1); continue; }
        if (z.attach) { z.x = a.x; z.y = a.y; }
        if (z.vx != null) { // wandernder Wirbel: prallt am Arenarand ab und schlägt eine neue Richtung ein
          const nx = z.x + z.vx * dt, ny = z.y + z.vy * dt;
          if (inShape(this.arena.feet, nx, ny)) { z.x = nx; z.y = ny; }
          else { const [cx, cy] = this.randomSpot(20), l = Math.hypot(cx - z.x, cy - z.y) || 1, sp = d.wander || 14; z.vx = (cx - z.x) / l * sp; z.vy = (cy - z.y) / l * sp; }
        }
        if (z.trap) {
          for (const f of this.foesOf(a)) {
            const inn = ell(f.x, f.y, z.x, z.y) <= z.r;
            if (inn && !z.inside.has(f)) {
              z.inside.add(f); this.events.push({ e: 'trap', z, f, t, x: f.x, y: f.y });
              const hd = this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.5, small: true });
              if (d.root) f.st.root = Math.max(f.st.root || 0, t + d.root);
              if (hd > 0 && f.alive) {
                if (d.stunFor) { f.st.stun = Math.max(f.st.stun || 0, t + d.stunFor); f.st.root = Math.max(f.st.root || 0, t + d.stunFor); f.kb = null; f.dash = null; } // Falle betäubt
                if (d.burnAlways) f.st.burn = { until: t + 3.2, src: a }; // Glutfalle: verbrennt immer
              }
              if (d.trapCdBack && a.alive) { // ausgelöste Falle: Abklingzeit der Fallen-Attacke wird kürzer
                const m = a.moves.find(x => x.def === d || (x.def && x.def.n === d.n));
                if (m) { m.next -= d.trapCdBack; if (a.cur === m || a.moves.length === 1) a.next -= d.trapCdBack; } else a.next -= d.trapCdBack;
              }
              if (d.slow) f.st.slow = Math.max(f.st.slow || 0, t + 3);
            } else if (!inn) z.inside.delete(f);
          }
          continue;
        }
        if (d.move && a.tgt && a.tgt.alive) { const dx = a.tgt.x - z.x, dy = a.tgt.y - z.y, l = Math.hypot(dx, dy) || 1; z.x += dx / l * d.move * dt; z.y += dy / l * d.move * dt; }
        const foes = this.foesOf(a);
        if (d.pull) for (const f of foes) {
          const dd = ell(f.x, f.y, z.x, z.y); if (dd > z.r * 1.5 || dd < 2) continue;
          const ux = (z.x - f.x) / (Math.hypot(z.x - f.x, z.y - f.y) || 1), uy = (z.y - f.y) / (Math.hypot(z.x - f.x, z.y - f.y) || 1);
          f.x += ux * d.pull * dt; f.y += uy * d.pull * dt;
          if (d.pull < 0 && this.offEdge(f)) this.ringOut(f, a); else if (!(f.kb && f.kb.until > t)) this.clamp(f);
        }
        if (t >= z.next) {
          z.next += d.tick;
          const per = d.perTick ? a.dmg * d.mult : a.dmg * d.mult / Math.max(1, d.dur / d.tick), inside = foes.filter(f => ell(f.x, f.y, z.x, z.y) <= z.r);
          if (d.storm) { // Gewittersturm: mehrere Blitze pro Takt, manche gezielt auf Gegner im Feld
            for (let i = 0; i < d.bolts; i++) {
              let px, py;
              if (inside.length && this.rnd() < d.aim) { const f = inside[Math.floor(this.rnd() * inside.length)]; px = f.x + (this.rnd() - 0.5) * 8; py = f.y + (this.rnd() - 0.5) * 6; }
              else { const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * z.r; px = z.x + Math.cos(ang) * rr; py = z.y + Math.sin(ang) * rr * 0.75; }
              this.events.push({ e: 'zstrike', storm: true, z, k: d.k, x: px, y: py, t });
              for (const f of foes) if (ell(f.x, f.y, px, py) <= d.sr) this.hitUnit(a, f, a.dmg * d.bolt, d, { fx: 0.15, small: true });
            }
          } else if (d.strike) { // Gewitter: ein Blitz trifft einen zufälligen Gegner im Feld (oder den Boden)
            const f = inside[Math.floor(this.rnd() * inside.length)];
            const px = f ? f.x : z.x + (this.rnd() - 0.5) * z.r * 1.6, py = f ? f.y : z.y + (this.rnd() - 0.5) * z.r;
            this.events.push({ e: 'zstrike', k: d.k, x: px, y: py, t });
            if (f) this.hitUnit(a, f, per * 2.2, d, { fx: 0.4, small: true });
          } else for (const f of inside) {
            this.hitUnit(a, f, per, d, { fx: 0.25, small: true, quiet: true });
            if (d.root) f.st.root = Math.max(f.st.root || 0, t + 0.6);
            if (d.slow) f.st.slow = Math.max(f.st.slow || 0, t + 1);
          }
        }
      }
    }
    // Zwei Attacken: die bereite (in Reichweite) bevorzugen, sonst die als Nächstes bereite; Werte auf den Kämpfer legen
    pickMove(f) {
      const t = this.t, d = f.tgt && f.tgt.alive ? dist(f, f.tgt) : Infinity;
      let m = f.moves.find(x => x.next <= t && d <= x.trig);
      if (!m) m = f.moves.reduce((a, b) => b.next < a.next ? b : a);
      f.cur = m; f.next = m.next;
      if (m.own && f.mew) return; // Mew würfelt seine eigene Attacke selbst
      f.k = m.k; f.def = m.def; f.cd = m.cd; f.trig = m.trig; f.tier = m.def.tier;
    }
    // Mew: vor jedem Angriff eine zufällige Attacke aus allen Typen und Stufen
    mewRoll(f) {
      const ks = Object.keys(ATTACKS), k = ks[Math.floor(this.rnd() * ks.length)], ti = Math.floor(this.rnd() * 5);
      f.k = k; f.tier = ti + 1; f.def = scoped({ tier: ti + 1, k, ...atk(k, ti + 1, pickV(k, ti + 1, this.rnd())) }, k, f);
      f.cd = cdFor(f.cdBase, f.def, f.retreat) * (f.cdK || 1); f.trig = trigOf(f.def, k); f.mewReady = true;
    }
    attack(a) {
      const t = this.t, rnd = this.rnd;
      if (a.mew && !a.mewReady && (!a.cur || a.cur.own)) { this.mewRoll(a); if (!a.tgt || dist(a, a.tgt) > a.trig) return; } // erst in Reichweite der neuen Attacke
      a.mewReady = false;
      const d = a.def;
      let b = a.tgt;
      a.next = t + a.cd * (a.st.slow > t ? 1.4 : 1) * (a.st.para > t ? PARA_CD : 1) * (0.85 + rnd() * 0.3); // Lähmung: 30 % längere Abklingzeit
      a.lungeT = t; a.castN = (a.castN || 0) + 1;
      if (a.st.conf) { a.st.conf = false; if (rnd() < 0.5) { this.events.push({ e: 'confused', a, t }); this.hitUnit(a, a, a.dmg * 0.5, d, { fx: 0, self: true }); return; } }
      const aimX = d.self ? a.x : b.x, aimY = d.self ? a.y : b.y, dd = Math.hypot(aimX - a.x, aimY - a.y);
      const bd = Math.hypot(b.x - a.x, b.y - a.y), ux = bd ? (b.x - a.x) / bd : 1, uy = bd ? (b.y - a.y) / bd : 0; // Richtung zum Ziel (auch bei Flächen um sich selbst, z. B. Gigaschlag)
      let delay;
      if (d.arch === 'proj' && d.pspeed) delay = (d.delay || 0.1) + dd / d.pspeed; // eigenes Tempo (z. B. Klingenwurf)
      else if (d.arch === 'proj') delay = a.k === 'electric' ? 0.15 : a.k === 'fighting' ? 0.25 + dd / PSPEED.fighting : 0.12 + dd / (PSPEED[a.k] || 150);
      else if (d.from === 'proj') delay = 0.15 + dd / 140;
      else if (d.arch === 'melee') delay = d.dash ? 0.3 : 0.18;
      else delay = d.delay || 0.3;
      if (d.blink && b) { // Hinterhalt: sofort hinter das Ziel (von dir aus gesehen) teleportieren
        const [nx, ny] = this.clampXY(b.x + ux * 13, b.y + uy * 10, 0.97);
        this.events.push({ e: 'blink', x0: a.x, y0: a.y, x1: nx, y1: ny, t });
        a.x = nx; a.y = ny; a.dash = null; a.kb = null;
      }
      if (d.dash) { const stop = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - 16); a.dash = { x: a.x + ux * stop, y: a.y + uy * stop, until: t + Math.min(delay, 0.28) }; }
      if (d.lift && b) { b.liftUntil = Math.max(b.liftUntil || 0, t + delay); }
      if (d.leap) { const stop = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - 10); a.dash = { x: a.x + ux * stop, y: a.y + uy * stop, until: t + delay }; a.leapT0 = t; a.leapT1 = t + delay; } // Sprung aufs Ziel
      let ex, ey;
      if (d.arch === 'dashline') { // durch das Ziel hindurch rasen, im Ring bleiben
        ex = a.x + ux * d.len; ey = a.y + uy * d.len;
        [ex, ey] = this.clampXY(ex, ey);
        a.dash = { x: ex, y: ey, until: t + delay };
      }
      a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
      if (d.haste) a.st.haste = t + d.haste;
      if (d.rage) a.rageN = (a.rageN || 0) + 1; // Drachenzorn: zählt Einsätze in diesem Kampf
      if (d.evade) a.st.evade = { until: t + delay + d.evade, p: d.evadeP || 0.5 }; // Trugbild: weicht während und kurz nach dem Einsatz oft aus // Klingenwurf: kurz doppelt so schnell
      if (d.bubble) { a.st.bubble = t + d.bubble; this.events.push({ e: 'bubble', f: a, t }); } // Projektilschild
      this.events.push({ e: 'cast', a, b, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: aimX, by: aimY, ux, uy, t0: t, t1: t + delay });
      if (a.item === 'lifeorb') { const r = Math.max(1, Math.round(a.maxHp * 0.02)); a.orbLost = (a.orbLost || 0) + Math.min(r, a.hp); this.hurt(a, r, 'orb', a); } // Lebensorb-Rückstoß
      this.pending.push({ at: t + delay, a, b, def: d, x: aimX, y: aimY, ax: a.x, ay: a.y, ux, uy, ex, ey });
      for (let i = 1; i < (d.volley || 0); i++) { // Salve: weitere Geschosse kurz nacheinander aufs selbe Ziel
        const t0 = t + i * (d.vgap || 0.1);
        this.events.push({ e: 'cast', a, b, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: aimX, by: aimY, ux, uy, t0, t1: t0 + delay });
        this.pending.push({ at: t0 + delay, a, b, def: d, x: aimX, y: aimY, ax: a.x, ay: a.y, ux, uy });
      }
      if (d.twin) { // zweiter Stern auf den nächsten anderen Gegner
        const c2 = this.foesOf(a).filter(f => f !== b).sort((f, g) => dist(f, a) - dist(g, a))[0];
        if (c2) {
          const dd2 = Math.hypot(c2.x - a.x, c2.y - a.y), del2 = 0.12 + dd2 / (PSPEED[a.k] || 150), u2x = dd2 ? (c2.x - a.x) / dd2 : 1, u2y = dd2 ? (c2.y - a.y) / dd2 : 0;
          this.events.push({ e: 'cast', a, b: c2, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: c2.x, by: c2.y, ux: u2x, uy: u2y, t0: t, t1: t + del2 });
          this.pending.push({ at: t + del2, a, b: c2, def: d, x: c2.x, y: c2.y, ax: a.x, ay: a.y, ux: u2x, uy: u2y });
        }
      }
      // Ziel weicht evtl. seitlich aus: je schneller, desto öfter (nicht bei Flächen um den Angreifer)
      if (!d.self && !(b.st.para > t) && !(b.st.root > t) && !(b.liftUntil > t) && rnd() < Math.min(0.55, 0.28 * b.mspd / 26)) {
        const sd = rnd() < 0.5 ? 1 : -1;
        b.dodgeUntil = t + 0.12 + rnd() * 0.1 + Math.min(0.3, delay * 0.6); b.dodgeX = -uy * sd; b.dodgeY = ux * sd;
      }
    }
    knock(b, ux, uy, k, src) { if (!k || !b.alive || b.floatUntil > this.t || b.item === 'heavy') return; k *= (this.arena.kb || 1) * (k > 0 ? KB_PUSH * (src && src.knockUp ? src.knockUp.push : 1) : 1); b.kb = { vx: ux * k / 0.28, vy: uy * k / 0.28, until: this.t + 0.28, src }; }
    ringOut(f, src) {
      if (!f.alive) return;
      f.fallT = this.t; f.kb = null;
      if (src && src !== f) src.rings = (src.rings || 0) + 1;
      this.events.push({ e: 'ringout', f, a: src, x: f.x, y: f.y, t: this.t, abyss: f.abyssT === this.t });
      this.hurt(f, f.hp, 'fall', src);
    }
    hitUnit(a, b, base, def, o = {}) {
      if (!b.alive) return 0;
      const t = this.t, rnd = this.rnd;
      if (!o.self && !o.pop && a !== b && b.st.bubble > t) { // Projektilschild blockt den Angriff ganz und platzt
        b.st.bubble = 0; this.events.push({ e: 'pop', f: b, t, x: b.x, y: b.y });
        for (const f of this.foesOf(b)) if (ell(f.x, f.y, b.x, b.y) <= POP_R) this.hitUnit(b, f, b.dmg * POP_MUL, { k: b.k, tier: 1 }, { pop: true, small: true });
        return 0;
      }
      if (!o.self && a !== b && b.st.evade && b.st.evade.until > t && rnd() < b.st.evade.p) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); return 0; } // ausgewichen: kein Schaden
      let d = base * (0.9 + rnd() * 0.2), crit = false, weak = false;
      if (!o.self) {
        if (b.weak.includes(a.type)) { d *= 1.5 * (a.item === 'belt' ? 1.2 : 1); weak = true; }
        if (b.resist.includes(a.type)) d *= 0.8;
        if ((def.k || a.k) === 'fighting' && rnd() < 0.2) { d *= 1.6; crit = true; }
        if (def.dbl && rnd() < def.dbl) { d *= 2; crit = true; } // z. B. Schattenklaue: Chance auf doppelten Schaden
        if (a.st && a.st.rally && a.st.rally.until > t) d *= a.st.rally.mul; // Drachenbrüllen
        if (a.boostK && a.boostK[def.k || a.k]) d *= 1 + a.boostK[def.k || a.k]; // Energie-Booster: +10 % je Energie auf Attacken ihres Typs
      }
      if (!o.self && def.trDmg) d *= def.trDmg; // Schwarzgurt-Lee: Attacken mit Rückstoß
      if (b.guard) d *= b.guard; // Jarry: Teamplatz 2 nimmt weniger Schaden
      if (b.st.shield > t) d *= 0.7;
      const ia = b.st.iceArmor; // Zapfenpanzer: die nächsten Treffer schwächer, dann zerbricht er
      if (!o.self && a !== b && ia && ia.until > t && ia.n > 0) { d *= 1 - ia.cut; if (--ia.n <= 0) { ia.z.until = t; b.st.iceArmor = null; this.events.push({ e: 'armorBreak', f: b, t, x: b.x, y: b.y }); } }
      d = Math.max(1, Math.round(d));
      this.events.push({ e: 'hit', a, b, k: a.k, d, crit, weak, self: !!o.self, small: !!o.small, quiet: !!o.quiet, tier: def.tier, t, x: b.x, y: b.y });
      this.hurt(b, d, crit ? 'crit' : 'hit', a);
      if (!o.self && o.fx) this.typeEffect(a, b, d, o.fx, def.k || a.k, def.typeP);
      if (!o.self && def.para && b.alive && rnd() < def.para) this.paralyze(b);
      if (a.chainP && !o.self && !o.pop && a !== b && !def.bonusChain && a.alive && a.chainCast !== a.castN && rnd() < a.chainP) { // Volkner: höchstens ein Kettenblitz pro Attacke
        const g = b.alive ? b : this.foesOf(a).sort((x, y) => dist(x, b) - dist(y, b))[0];
        if (g) { a.chainCast = a.castN; this.pending.push({ at: t + 0.15, a, b: g, def: BONUS_CHAIN, x: g.x, y: g.y, ax: a.x, ay: a.y, ux: 1, uy: 0 }); }
      }
      if (b.item === 'helmet' && !o.self && a !== b && a.alive && (def.arch === 'melee' || def.arch === 'dashline' || def.dash)) { const r = Math.max(1, Math.round(d * 0.1)); this.events.push({ e: 'thorns', a, b, d: r, t }); this.hurt(a, r, 'thorns', b); } // Dornenhelm
      return d;
    }
    // Befreit bis zu n eigene Pokémon (auch sich selbst) in Reichweite von allen Zuständen; betroffene zuerst, dann die nächsten
    cleanse(a, n, range) {
      const t = this.t, bad = f => (f.st.burn && f.st.burn.until > t) || (f.st.poison && f.st.poison.until > t) || f.st.slow > t || f.st.para > t || f.st.root > t || f.st.stun > t || f.st.conf;
      const own = this.alive().filter(f => (f === a || (this.teams && f.team === a.team)) && dist(f, a) <= range && bad(f));
      own.sort((f, g) => dist(f, a) - dist(g, a));
      for (const f of own.slice(0, n)) {
        f.st.burn = null; f.st.poison = null; f.st.slow = 0; f.st.para = 0; f.st.root = 0; f.st.stun = 0; f.st.conf = false;
        this.events.push({ e: 'cleanse', f, t, x: f.x, y: f.y });
      }
    }
    paralyze(b, dur = PARA_DUR) { const t = this.t; if (!(b.st.para > t)) this.events.push({ e: 'para', f: b, t }); b.st.para = Math.max(b.st.para || 0, t + dur); } // dur: kürzere Lähmung (z. B. Hammer 2 s)
    // Heilt das nächste andere eigene Pokémon (nie sich selbst; ohne Verbündete: nur Schaden)
    allyHeal(a, pct) {
      const al = this.alive().filter(f => f !== a && (this.teams ? f.team === a.team : false));
      if (!al.length) return;
      const f = al.reduce((m, x) => dist(x, a) < dist(m, a) ? x : m);
      this.events.push({ e: 'allyHeal', a, f, t: this.t });
      this.heal(f, Math.round(f.maxHp * pct));
    }
    // v120: Typ-Effekte treten bei jedem Treffer zu genau TYPE_P (20 %) ein, dann in voller Stärke (Einfrieren bei Eis: 60 % davon)
    typeEffect(a, b, d, ch, k = a.k, p = TYPE_P) {
      const t = this.t, rnd = this.rnd;
      if (!(ch > 0) || rnd() >= (p ?? TYPE_P)) return; // p: eigene Chance einer Attacke (z. B. Glut 50 %)
      ch = 1;
      switch (k) {
        case 'fire': if (b.alive) b.st.burn = { until: t + 3.2, src: a }; break; // Verbrennung: 5 % max. KP pro Sekunde, erneut = nur länger
        case 'water': b.st.slow = t + 4; break;
        case 'ice': b.st.slow = t + 4; if (b.alive && rnd() < 0.6) b.st.root = Math.max(b.st.root || 0, t + 0.4); break; // kann kurz einfrieren (0,4 s)
        case 'grass': this.heal(a, Math.round(d * 0.25 * ch)); break;
        case 'electric': if (b.alive) this.paralyze(b); break; // Lähmung 10 s
        case 'psychic': b.st.conf = true; break;
        case 'dark': if (b.alive) { const p = b.st.poison && b.st.poison.until > t ? b.st.poison.stacks : 0; b.st.poison = { until: t + 5.2, stacks: p + 1, src: a }; } break; // Vergiftung stapelt: 2 Schaden pro Stapel und Sekunde
        case 'metal': a.st.shield = t + 4; break;
        case 'fairy': this.heal(a, Math.round(a.maxHp * 0.08 * ch)); break;
      }
    }
    // Fläche: alle Gegner im Radius, Schaden fällt zum Rand ab, Rückstoß nach außen
    area(a, x, y, r, mult, knock, def, extra = {}) {
      let n = 0;
      for (const o of this.rocks) if (o.hp > 0 && Math.hypot(o.x - x, (o.y - y) / 0.75) <= r + o.r) this.hitObst(o, a.dmg * mult * 0.8); // Flächen beschädigen Hindernisse
      for (const f of this.foesOf(a)) {
        const dd = ell(f.x, f.y, x, y); if (dd > r) continue;
        const fall = 1 - 0.4 * (dd / r), m = extra.lifted === f ? 1.25 : 1;
        this.hitUnit(a, f, a.dmg * mult * fall * m, def, { fx: 0.5, small: true });
        const l = Math.hypot(f.x - x, f.y - y) || 1; this.knock(f, (f.x - x) / l || (this.rnd() - 0.5), (f.y - y) / l, knock || 0, a);
        if (def.root) f.st.root = this.t + (typeof def.root === 'number' ? def.root : 0.6);
        if (def.paraFix && f.alive) this.paralyze(f, def.paraFix);
        if (def.slowFor && f.alive) f.st.slow = Math.max(f.st.slow || 0, this.t + def.slowFor); // z. B. Erdbeben: kurz verlangsamt // Hammer-Attacken: lähmen sicher für kurze Zeit
        if (def.levitate && f.alive) { // Schwebebann: hochheben, festhalten, nach Ablauf herunterschmettern
          f.floatT0 = this.t; f.floatUntil = f.liftUntil = this.t + def.levitate; f.kb = null; f.dash = null;
          this.pending.push({ slamUnit: f, at: f.floatUntil, a, def });
        }
        n++;
      }
      return n;
    }
    resolve(p) {
      if (p.treeHit) { // umgestürzter Baum: 20 % der max. KP Schaden und 0,5 s betäubt, egal welches Team
        const t = this.t;
        for (const f of this.alive()) {
          const along = (f.x - p.x) * p.dir; if (along < -4 || along > TREE_LEN || Math.abs(f.y - p.y) > 11) continue;
          const dmg = Math.max(1, Math.round(f.maxHp * TREE_DMG)); this.hurt(f, dmg, 'tree', null);
          if (f.alive) { f.st.stun = Math.max(f.st.stun || 0, t + TREE_STUN); f.st.root = Math.max(f.st.root || 0, t + TREE_STUN); f.kb = null; f.dash = null; }
        }
        this.events.push({ e: 'treeland', x: p.x + p.dir * TREE_LEN * 0.6, y: p.y, t, stone: !!p.stone });
        return;
      }
      const { a, b, def: d } = p, t = this.t;
      if (p.slamUnit) { const u = p.slamUnit; if (!u.alive) return; this.events.push({ e: 'strike', def: d, vis: 'slam', k: d.k, x: u.x, y: u.y, r: 14, t, small: true }); this.hitUnit(a, u, a.dmg * d.slam, d, { fx: 0.5 }); u.st.root = t + 0.5; return; }
      if (p.soul) { // Seelenketten: Karte fügt sich zusammen, Ziel verliert einen festen Anteil seiner max. KP
        if (!b.alive) return;
        let dmg = b.maxHp * d.pct; if (b.st.shield > t) dmg *= 0.7; if (b.guard) dmg *= b.guard;
        dmg = Math.max(1, Math.round(dmg));
        this.events.push({ e: 'strike', def: d, vis: 'soulSnap', k: d.k, x: b.x, y: b.y, r: 16, t, big: true, shake: d.shake, flash: d.flash });
        this.events.push({ e: 'hit', a, b, k: a.k, d: dmg, crit: false, weak: false, self: false, small: false, quiet: false, tier: d.tier, t, x: b.x, y: b.y });
        this.hurt(b, dmg, 'hit', a);
        if (b.alive) this.typeEffect(a, b, dmg, 1, 'psychic');
        return;
      }
      if (p.sub) { // einzelner Einschlag eines Regens
        this.events.push({ e: 'strike', def: d, vis: p.vis || d.vis, k: d.k, x: p.x, y: p.y, r: d.sr, t, small: true });
        this.area(a, p.x, p.y, d.sr, p.mult ?? d.mult, p.knock ?? d.knock, d);
        return;
      }
      if (p.final) {
        const f = d.final;
        this.events.push({ e: 'strike', def: d, vis: f.vis, k: d.k, x: p.x, y: p.y, r: f.r, t, big: true, shake: d.shake, flash: d.flash });
        const n = this.area(a, p.x, p.y, f.r, f.mult, f.knock, d);
        if (d.heal && n) this.heal(a, Math.round(a.maxHp * d.heal));
        return;
      }
      if (!a.alive && d.arch !== 'multi') return;
      let hits = 0;
      switch (d.arch) {
        case 'proj': {
          const rock = this.rocks.find(o => { const vx = p.x - p.ax, vy = p.y - p.ay, L = vx * vx + vy * vy || 1, q = Math.max(0, Math.min(1, ((o.x - p.ax) * vx + (o.y - p.ay) * vy) / L)); return Math.hypot(p.ax + vx * q - o.x, p.ay + vy * q - o.y) < o.r; });
          if (rock) { this.events.push({ e: 'blocked', k: a.k, x: rock.x, y: rock.y, t }); this.hitObst(rock, a.dmg); return; }
          if (!b.alive || (!d.sure && (Math.hypot(b.x - p.x, b.y - p.y) > HIT_R || this.rnd() < BASE_MISS))) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; }
          const hd = this.hitUnit(a, b, a.dmg * (d.mult ?? 1), d, { fx: 1 }); hits = 1;
          if (d.stun && hd > 0 && b.alive) { b.st.stun = Math.max(b.st.stun || 0, t + d.stun); b.st.root = Math.max(b.st.root || 0, t + d.stun); b.kb = null; b.dash = null; } // betäubt (z. B. Steinwurf)
          break;
        }
        case 'melee': {
          if (!b.alive || dist(a, b) > (d.range || 34) + 16 || this.rnd() < BASE_MISS) { this.events.push({ e: 'miss', a, b, k: a.k, x: b.x, y: b.y, t }); return; }
          const l = dist(a, b) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: b.x, y: b.y, ax: a.x, ay: a.y, ux, uy, r: 12, t, shake: d.shake });
          this.hitUnit(a, b, a.dmg * d.mult * (d.lowBonus && b.hp < b.maxHp * 0.5 ? 1 + d.lowBonus : 1) * (d.rage ? 1 + d.rage * Math.max(0, (a.rageN || 1) - 1) : 1), d, { fx: 1 }); this.knock(b, ux, uy, d.knock, a); hits = 1;
          if (d.stun && b.alive) { b.st.stun = Math.max(b.st.stun || 0, t + d.stun); b.st.root = Math.max(b.st.root || 0, t + d.stun); b.dash = null; } // betäubt: kann sich nicht bewegen und nicht angreifen (Rück- oder Heranziehen läuft noch aus)
          break;
        }
        case 'beam': {
          let len = d.range; // Hindernisse stoppen den Strahl
          if (!d.flood) for (const o of this.rocks) { if (!(o.hp > 0)) continue; const rx = o.x - p.ax, ry = o.y - p.ay, al = rx * p.ux + ry * p.uy, pe = Math.abs(rx * p.uy - ry * p.ux); if (al > 0 && al < len && pe < (d.w0 || d.w || 8) + o.r) { len = al; this.hitObst(o, a.dmg * (d.mult || 1)); } }
          const x2 = p.ax + p.ux * len, y2 = p.ay + p.uy * len;
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: p.ax, y: p.ay, x2, y2, w: d.w, ux: p.ux, uy: p.uy, t, shake: d.shake, flash: d.flash, big: d.tier >= 4 });
          for (const f of this.foesOf(a)) {
            const rx = f.x - p.ax, ry = f.y - p.ay, along = rx * p.ux + ry * p.uy, perp = Math.abs(rx * p.uy - ry * p.ux);
            if (along < 0 || along > len || perp > d.w) continue;
            this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.6, small: true }); this.knock(f, p.ux, p.uy, d.knock || 0, a); hits++;
          }
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x: x2 - p.ux * len * 0.4, y: y2 - p.uy * len * 0.4, t, quiet: true });
          if (d.cleanse) this.cleanse(a, d.cleanse, d.range || 90);
          if (d.ride) { // Surfer: der Angreifer reitet auf der Welle mit (so schnell wie die Wellenfront)
            let ex = a.x + p.ux * d.ride, ey = a.y + p.uy * d.ride;
            [ex, ey] = this.clampXY(ex, ey, 0.95);
            const dur = 0.55 * Math.hypot(ex - a.x, ey - a.y) / len;
            a.dash = { x: ex, y: ey, until: t + dur }; a.surfUntil = t + dur + 0.1; a.kb = null;
          }
          break;
        }
        case 'dashline': {
          const sx = p.ax, sy = p.ay, vx = p.ex - sx, vy = p.ey - sy, L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L;
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: sx, y: sy, x2: p.ex, y2: p.ey, ux, uy, w: d.w, t, shake: d.shake });
          for (const f of this.foesOf(a)) {
            const rx = f.x - sx, ry = f.y - sy, along = rx * ux + ry * uy, perp = rx * uy - ry * ux;
            if (along < -6 || along > L + 6 || Math.abs(perp) > d.w) continue;
            this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.8, small: true });
            const side = perp >= 0 ? 1 : -1; this.knock(f, uy * side, -ux * side, d.knock, a); hits++; // zur Seite schleudern
          }
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x: p.ex, y: p.ey, t });
          break;
        }
        case 'aoe': {
          const x = d.self ? a.x : p.x, y = d.self ? a.y : p.y;
          if (d.darken) this.events.push({ e: 'darken', t, dur: d.darken });
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x, y, r: d.r, t, shake: d.shake, flash: d.flash, big: d.tier >= 4 });
          hits = this.area(a, x, y, d.r, d.mult, d.knock, d, { lifted: d.lift ? b : null });
          if (d.rally) for (const f of this.alive()) if ((f === a || (this.teams && f.team === a.team)) && ell(f.x, f.y, x, y) <= d.r) { f.st.rally = { until: t + (d.rallyDur || 2.5), mul: 1 + d.rally }; this.events.push({ e: 'rally', f, t, x: f.x, y: f.y, p: d.rally }); } // Drachenbrüllen: Team im Radius macht mehr Schaden
          if (d.column) { const [cx, cy] = clampShape(this.arena.feet, x, y, 0.92); this.rocks.push({ x: cx, y: cy, r: 8, kind: 'pillar', hp: 1, maxHp: 1, t0: t, until: Infinity, obst: true, topple: true }); } // Pfeilerschlag: Säule bleibt stehen
          if (d.boulder) { this.rocks.push({ x, y, r: 10, t0: t, until: t + d.boulder }); this.events.push({ e: 'rock', x, y, t }); }
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x, y, t, quiet: true });
          if (d.abyss) for (const f of this.foesOf(a)) if (f.alive && ell(f.x, f.y, x, y) <= d.r && f.hp < f.maxHp * d.abyss) { f.abyssT = t; this.ringOut(f, a); } // Abgrund verschlingt schwache Gegner
          if (d.recoil && a.alive) this.hitUnit(a, a, a.maxHp * d.recoil, d, { fx: 0, self: true, small: true }); // Rückschlag: kostet den Anwender einen Teil seiner max. KP
          break;
        }
        case 'multi': {
          if (d.darken) this.events.push({ e: 'darken', t, dur: d.darken + d.cnt * d.gap });
          if (d.flock) this.events.push({ e: 'flock', x: p.x, y: p.y, r: d.r, t0: t, t1: t + d.cnt * d.gap + d.fall + 0.6 }); // Krähen kreisen über dem Feld
          if (d.cloud) this.events.push({ e: 'cloud', x: p.x, y: p.y, r: d.r, t0: t, t1: t + d.cnt * d.gap + d.fall + 0.5 }); // Hagelwolken über dem Feld
          for (let i = 0; i < d.cnt; i++) {
            const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * d.r, x = p.x + Math.cos(ang) * rr, y = p.y + Math.sin(ang) * rr * 0.75;
            const at = t + i * d.gap + d.fall;
            this.events.push({ e: 'drop', def: d, k: a.k, drop: d.drop, x, y, t0: t + i * d.gap, t1: at });
            this.pending.push({ sub: true, at, a, def: d, x, y });
          }
          if (d.final) this.pending.push({ final: true, at: t + d.cnt * d.gap + d.fall + 0.12, a, def: d, x: p.x, y: p.y });
          if (d.heal && !d.final) this.heal(a, Math.round(a.maxHp * d.heal));
          if (d.allyHeal) this.allyHeal(a, d.allyHeal);
          return;
        }
        case 'volcano': {
          const x = p.x, y = p.y;
          this.rocks.push({ x, y, r: 12, t0: t, until: t + d.dur, kind: 'volcano' });
          this.events.push({ e: 'volcano', k: a.k, x, y, t, dur: d.dur });
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x, y, r: d.r, t, shake: d.shake, flash: d.flash, big: true });
          hits = this.area(a, x, y, d.r, d.mult, d.knock, d);
          const near = this.foesOf(a).filter(f => ell(f.x, f.y, x, y) <= d.spread);
          for (let i = 0; i < d.cnt; i++) { // Lavabomben fliegen aus dem Krater, ein Teil gezielt auf Gegner in der Nähe
            const ang = this.rnd() * Math.PI * 2, rr = 14 + Math.sqrt(this.rnd()) * (d.spread - 14), f = near.length && this.rnd() < d.aim ? near[Math.floor(this.rnd() * near.length)] : null;
            let bx = f ? f.x + (this.rnd() - 0.5) * 10 : x + Math.cos(ang) * rr, by = f ? f.y + (this.rnd() - 0.5) * 8 : y + Math.sin(ang) * rr * 0.75;
            [bx, by] = this.clampXY(bx, by, 0.98);
            const t0 = t + 0.2 + i * d.gap, at = t0 + d.fall;
            this.events.push({ e: 'drop', def: d, k: a.k, drop: 'lava', sx: x, sy: y - 26, x: bx, y: by, t0, t1: at });
            this.pending.push({ sub: true, at, a, def: d, x: bx, y: by, mult: d.bomb, knock: 6, vis: 'boom' });
          }
          const lz = { ...d, arch: 'zone', dur: d.dur - 0.4, tick: 0.5, mult: d.lava, vis: 'zLava', under: true, knock: 0 };
          this.zones.push({ def: lz, a, x, y: y + 2, r: d.lr, t0: t, until: t + lz.dur, next: t + 0.4 });
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x, y, t, quiet: true });
          break;
        }
        case 'blaze': { // Lodern: alle Gegner im Spiel brennen; wer schon brennt, lodert aus (250 %, Verbrennung endet)
          for (const f of this.foesOf(a)) {
            if (f.st.burn && f.st.burn.until > t) {
              f.st.burn = null;
              this.events.push({ e: 'strike', def: d, vis: 'blazeBig', k: a.k, x: f.x, y: f.y, r: 14, t, big: true, shake: d.shake, flash: d.flash });
              this.hitUnit(a, f, a.dmg * d.burst, d, { fx: 0 });
            } else {
              f.st.burn = { until: t + 3.2, src: a };
              this.events.push({ e: 'strike', def: d, vis: 'blazeSmall', k: a.k, x: f.x, y: f.y, r: 8, t, small: true });
            }
            hits++;
          }
          break;
        }
        case 'soulChain': { // Ketten greifen das Ziel, Karte reißt auf; Schaden erst beim Zusammenfügen
          if (!b || !b.alive) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t, quiet: true }); return; }
          const end = t + d.chain + d.split;
          b.chainT = t; b.splitT = t + d.chain; b.splitUntil = end; b.kb = null; b.dash = null;
          b.st.root = Math.max(b.st.root || 0, end);
          this.events.push({ e: 'strike', def: d, vis: 'soulChain', k: a.k, x: b.x, y: b.y, f: b, r: 14, t, shake: d.shake });
          this.pending.push({ soul: true, at: end, a, b, def: d });
          return;
        }
        case 'zone': {
          if (d.swarm) { // mehrere Wirbel an zufälligen Stellen der Arena, jeder wandert langsam in eine eigene Richtung
            for (let i = 0; i < d.swarm; i++) {
              const [zx, zy] = this.randomSpot(10), ang = this.rnd() * Math.PI * 2;
              const z = { def: d, a, x: zx, y: zy, r: d.r, t0: t + i * 0.12, until: t + d.dur, next: t + 0.05 + i * 0.1, vx: Math.cos(ang) * d.wander, vy: Math.sin(ang) * d.wander * 0.75 };
              this.zones.push(z); this.events.push({ e: 'zone', z, t });
            }
            return;
          }
          const z = { def: d, a, x: d.self ? a.x : p.x, y: d.self ? a.y : p.y, r: d.r, t0: t, until: t + d.dur, next: t + 0.05, attach: !!d.attach };
          this.zones.push(z); this.events.push({ e: 'zone', z, t });
          if (d.armor) { a.st.iceArmor = { n: d.armor, cut: d.armorCut || 0.3, until: z.until, z }; this.events.push({ e: 'armor', f: a, t, x: a.x, y: a.y }); } // Zapfenpanzer
          if (d.trees) for (let i = 0; i < d.trees; i++) { // Urwald: Bäume wachsen aus dem Boden und bleiben stehen (ein Treffer fällt sie)
            const ang = (i / d.trees) * Math.PI * 2 + this.rnd() * 1.2, [tx, ty] = clampShape(this.arena.feet, z.x + Math.cos(ang) * d.r * 0.7, z.y + Math.sin(ang) * d.r * 0.45, 0.9);
            this.rocks.push({ x: tx, y: ty, r: 8, kind: 'tree', hp: 1, maxHp: 1, t0: t, until: Infinity, obst: true, grow: true });
          }
          return;
        }
        case 'trap': { // Stachelfalle: bleibt liegen, trifft Gegner beim Hineinlaufen
          const mine = this.zones.filter(o => o.trap && o.a === a); // höchstens 2 Fallen je Pokémon: die älteste verschwindet
          if (mine.length >= 2) this.zones.splice(this.zones.indexOf(mine[0]), 1);
          const z = { def: d, a, x: d.self ? a.x : p.x, y: d.self ? a.y : p.y, r: d.r, t0: t, until: t + d.dur, next: Infinity, trap: true, inside: new Set() };
          this.zones.push(z); this.events.push({ e: 'zone', z, t });
          return;
        }
        case 'chain': {
          const pts = [{ x: a.x, y: a.y }], done = new Set([a]);
          let cur = b, m = d.mult;
          if (!b.alive || Math.hypot(b.x - p.x, b.y - p.y) > HIT_R * 1.6) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; }
          for (let i = 0; i < d.cnt && cur; i++) {
            pts.push({ x: cur.x, y: cur.y }); done.add(cur);
            this.hitUnit(a, cur, a.dmg * m, d, { fx: 0.7, small: i > 0 }); m *= 0.75; hits++;
            const from = cur; cur = this.alive().filter(f => !done.has(f) && (!this.teams || f.team !== a.team) && dist(f, from) <= d.jump).sort((x, y) => dist(x, from) - dist(y, from))[0];
          }
          this.events.push({ e: 'strike', def: d, vis: 'chain', k: a.k, pts, t });
          break;
        }
      }
      if (d.heal && hits) this.heal(a, Math.round(a.maxHp * d.heal));
      if (d.allyHeal && hits && a.alive) this.allyHeal(a, d.allyHeal);
      if (d.selfShield && hits && a.alive) { a.st.shield = t + d.selfShield; this.events.push({ e: 'shield', f: a, t }); }
    }
    hurt(b, d, kind, a) {
      if (!b.alive) return;
      if (b.guard && DOT_KINDS.has(kind)) d = Math.max(1, Math.round(d * b.guard)); // Jarry: auch Verbrennung, Gift, Bäume und Gefahren (Treffer rechnet hitUnit)
      if (b.invulnUntil > this.t) return; // Fokusband: kurz unverwundbar
      if (b.barrier > 0 && kind !== 'fall') { const s = Math.min(b.barrier, d); b.barrier -= s; d -= s; this.events.push({ e: 'barrier', f: b, d: s, t: this.t }); if (d <= 0) return; } // Panzerschutz schluckt zuerst
      if (b.item === 'focus' && !b.focusUsed && d >= b.hp && kind !== 'fall') { b.focusUsed = true; d = b.hp - 1; b.invulnUntil = this.t + 3; this.events.push({ e: 'focus', f: b, t: this.t }); }
      // Statistik: echter Schaden (nicht mehr als die restlichen KP) und besiegte Gegner
      if (a && a !== b && kind !== 'fall') a.dealt = (a.dealt || 0) + Math.min(d, b.hp);
      b.hp -= d; b.hitT = this.t;
      if (b.item === 'berry' && !b.berryUsed && b.hp > 0 && b.hp < b.maxHp * 0.3) { b.berryUsed = true; this.heal(b, Math.round(b.maxHp * 0.25)); this.events.push({ e: 'berry', f: b, t: this.t }); }
      if (DOT_KINDS.has(kind)) this.events.push({ e: 'dot', b, d, kind, t: this.t });
      if (b.hp <= 0) {
        b.hp = 0; b.alive = false; b.koT = this.t; b.killer = a; this.ko.push(b);
        if (a && a !== b) a.kills = (a.kills || 0) + 1;
        this.events.push({ e: 'ko', b, a, t: this.t, fall: kind === 'fall' });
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
  const W = 216, H = 288, CX = 108, CY = 182, RX = 106, RY = 100; // Kampffläche: großer Steinring, Mauer nur oben
  const PILLARS = [8, 54, 162, 208];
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
      const merlonGap = y < 28 && y >= 22 && (x % 14) >= 8;
      if (y < 22 || merlonGap) {
        const v = Math.min(2.999, (y / 28) * 3), i = Math.floor(v), f = v - i;
        let c = f > b ? SKY[i + 1] : SKY[i];
        const h = hash(x, y);
        if (h > 0.996) c = C.star; else if (h > 0.99) c = C.star2;
        set(x, y, c); continue;
      }
      if (y < 64) {
        const yy = y - 22, row = Math.floor(yy / 6), off = (row % 2) * 6;
        let c = (yy % 6 === 5 || (x + off) % 12 === 11) ? C.mortar : (hash(Math.floor((x + off) / 12), row) > 0.5 ? C.brickA : C.brickB);
        if (y >= 60) c = (y + x) % 2 ? C.wallShadow : C.mortar;
        set(x, y, c); continue;
      }
      const dx = (x - CX) / RX, dy = (y - CY) / RY, d = dx * dx + dy * dy;
      if (d > 1) { set(x, y, hash(x, y) > 0.85 ? C.ground2 : C.ground); continue; }
      if (d > 0.86) { set(x, y, d > 0.95 ? C.rimD : (dy < 0 ? C.rimL : C.rim)); continue; }
      const rdx = (x - CX) / 44, rdy = (y - CY) / 40, rd = rdx * rdx + rdy * rdy;
      if (rd > 0.82 && rd < 1.0) { set(x, y, C.rune); continue; }
      const tx = Math.floor((x - CX + 400) / 11), ty = Math.floor((y - CY + 400) / 9);
      const line = (x - CX + 400) % 11 === 0 || (y - CY + 400) % 9 === 0;
      set(x, y, line ? C.tileLine : ((tx + ty) % 2 ? C.tileA : C.tileB));
    }
    ctx.putImageData(im, 0, 0);
    // Säulen mit Fackelschalen
    for (const x0 of PILLARS) {
      const x = x0 - 5;
      ctx.fillStyle = '#7a7298'; ctx.fillRect(x - 1, 18, 12, 4); ctx.fillRect(x - 1, 62, 12, 4);
      ctx.fillStyle = '#57506e'; ctx.fillRect(x, 22, 10, 40);
      ctx.fillStyle = '#6b6388'; ctx.fillRect(x, 22, 2, 40);
      ctx.fillStyle = '#3d3754'; ctx.fillRect(x + 8, 22, 2, 40);
      ctx.fillStyle = '#4a4360'; for (let y = 27; y < 60; y += 9) ctx.fillRect(x + 2, y, 6, 1);
      ctx.fillStyle = '#5b4a3a'; ctx.fillRect(x + 1, 15, 8, 3); ctx.fillStyle = '#3a2e24'; ctx.fillRect(x + 2, 18, 6, 1);
    }
    // Mond
    ctx.fillStyle = '#f2ecc0';
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 25) ctx.fillRect(132 + x, 9 + y, 1, 1);
    ctx.fillStyle = '#d6cf9c'; ctx.fillRect(129, 7, 2, 2); ctx.fillRect(134, 11, 2, 1); ctx.fillRect(133, 5, 1, 1);
    return cv;
  }


  // ---- Arena-Hintergründe (einmal je Arena gemalt) ----
  const growShape = (sh, g) => {
    if (sh.e) return { e: [sh.e[0], sh.e[1], sh.e[2] + g, sh.e[3] + g] };
    const [cx, cy] = shapeCenter(sh); return { p: sh.p.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / l * g, y + (y - cy) / l * g]; }) };
  };
  ARENAS.island.edge = growShape(ARENAS.island.feet, 9); // Inselroute: am nassen Sandrand geht's ins Meer
  const THEME = {
    volcano: { sky: ['#1a0606', '#3a0c08', '#6a1a0c', '#a8340f'], floorA: '#2e2a2c', floorB: '#383236', line: '#1e1a1c', crack: '#c8401a', rim: '#5a4a48', rimD: '#3a2e2c', out: '#1a1214', out2: '#2a1a16', outGlow: '#8a2a0a' },
    forest: { sky: ['#06141a', '#0a2026', '#10302e', '#1a4032'], floorA: '#2f6a2a', floorB: '#3a7a30', line: '#2a5e26', crack: '#e8d84a', rim: '#1f4a1c', rimD: '#163a16', out: '#0f2a12', out2: '#173a18', outGlow: '#0a1e0c' },
    temple: { sky: ['#2a1030', '#5a2040', '#a8482e', '#e8883a'], floorA: '#b89a6a', floorB: '#c8aa78', line: '#8a7048', crack: '#6a5434', rim: '#8a7048', rimD: '#5a4630', out: '#0a0812', out2: '#120e1c', outGlow: '#2a1a3a' },
    glacier: { sky: ['#06102a', '#0e1e44', '#16305a', '#1e4a6a'], floorA: '#cfeeff', floorB: '#e6f8ff', line: '#9fd0ec', crack: '#7ab8de', rim: '#f4fcff', rimD: '#9fd0ec', out: '#0e3a5e', out2: '#164a72', outGlow: '#2a6a9a' },
    bridge: { sky: ['#2a6ad8', '#4a8ae8', '#7ab0f4', '#a8d0ff'], floorA: '#8a5a30', floorB: '#9a6838', line: '#5a3a1c', crack: '#6a4626', rim: '#d8c8a8', rimD: '#8a7a5a', out: '#a8d0ff', out2: '#bcdcff', outGlow: '#ffffff' },
    graveyard: { sky: ['#0a0816', '#16102a', '#24183e', '#342452'], floorA: '#2a3424', floorB: '#33402a', line: '#222a1c', crack: '#4a3a2a', rim: '#3a3a44', rimD: '#26262e', out: '#120e18', out2: '#1a1622', outGlow: '#2a2438' }
  };

  // Schneelandschaft in der Abenddämmerung: Berge, Tannenwald, Hütte, Schneewehen, zugefrorener Teich
  function paintSnow() {
    const def = ARENAS.glacier, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), px = im.data;
    const set = (x, y, c) => { const o = (y * W + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
    const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    const SKY = ['#141c46', '#2a3470', '#5a5a9a', '#a88ab8', '#f0b8b0', '#ffd8a8'].map(hex);
    const [cx, cy, rx0, ry0] = def.feet.e, pd = def.pond, HOR = 70;
    const noise = (x, y, s) => (Math.sin(x / s + Math.sin(y / (s * 1.7))) + Math.sin(y / (s * 0.8) - x / (s * 2.3)) + Math.sin((x + y) / (s * 1.3))) / 3;
    // Berge: zwei Ketten, Licht von links
    const ridge = (x, base, amp, f, ph) => base - amp * (0.55 + 0.45 * Math.sin(x * f + ph)) - amp * 0.35 * Math.abs(Math.sin(x * f * 2.7 + ph * 1.3));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
      // Kampffeld mit Schneewehe als Rand
      const ang = Math.atan2(y - cy, x - cx), edgeN = 1 + 0.035 * Math.sin(ang * 7 + 1) + 0.025 * Math.sin(ang * 13), r = Math.hypot((x - cx) / (rx0 + 10), (y - cy) / (ry0 + 9));
      if (y >= HOR) {
        if (Math.hypot((x - pd.x) / pd.rx, (y - pd.y) / pd.ry) < 1) { // zugefrorener Teich
          const pr = Math.hypot((x - pd.x) / pd.rx, (y - pd.y) / pd.ry), refl = Math.sin((x - y * 0.6) * 0.35) > 0.85 && pr < 0.8;
          let c = mix(hex('#bfe6f8'), hex('#6ab4dc'), Math.min(1, pr * 0.9 + (y - pd.y) / pd.ry * 0.15));
          if (refl) c = hex('#f2fbff');
          const crack = Math.abs(Math.sin(x * 0.21 + y * 0.09) * Math.cos(y * 0.17 - x * 0.05)) < 0.04 && h > 0.3;
          if (crack) c = hex('#e8f7ff'); if (pr > 0.9) c = hex('#e8f4fb');
          set(x, y, c); continue;
        }
        if (r < edgeN) { // festgetretener Schnee mit bläulichen Schatten, Spuren und Glitzern
          const n = noise(x, y, 9), v = 0.5 + 0.5 * n;
          let c = v + (b - 0.5) * 0.25 > 0.62 ? hex('#ffffff') : v + (b - 0.5) * 0.25 > 0.38 ? hex('#eef4fb') : hex('#d6e2f2');
          const track = Math.abs(((x + y * 0.35) % 26) - 13) < 0.9 && Math.abs(noise(x * 0.3, y, 20)) < 0.25; // Schlittenspur
          if (track) c = hex('#c8d6ea');
          if ((Math.floor(x / 5) + Math.floor(y / 4)) % 9 === 0 && hash(Math.floor(x / 5), Math.floor(y / 4)) > 0.7 && (x % 5 === 1 || x % 5 === 3) && y % 4 < 2) c = hex('#b8c8e0'); // Fußspuren
          if (r > edgeN - 0.06) c = y > cy ? hex('#c4d4ea') : hex('#ffffff'); // Kante der Wehe
          if (h > 0.996) c = hex('#ffffff');
          if (h > 0.993 && h <= 0.996) c = hex('#bfe8ff');
          set(x, y, c); continue;
        }
        if (r < edgeN + 0.1) { // Schneewehe: hoch, Schatten unten
          const f = (r - edgeN) / 0.1, top = y < cy;
          set(x, y, f < 0.35 ? hex('#ffffff') : top ? (f + b * 0.3 > 0.8 ? hex('#dfe8f6') : hex('#f4f8fd')) : (f + b * 0.3 > 0.6 ? hex('#9fb4d4') : hex('#c4d2e8'))); continue;
        }
        // Schneelandschaft außerhalb: Dünen mit weichen Schatten
        const n = noise(x, y, 14), d = 0.5 + 0.5 * n + (y - HOR) / 600;
        let c = d + (b - 0.5) * 0.3 > 0.7 ? hex('#f6f9fd') : d + (b - 0.5) * 0.3 > 0.45 ? hex('#dde7f4') : hex('#bccbe2');
        if (h > 0.995) c = hex('#ffffff');
        set(x, y, c); continue;
      }
      // Himmel und Berge
      const r1 = ridge(x, 70, 30, 0.035, 0.6), r2 = ridge(x, 72, 18, 0.06, 2.1);
      if (y >= r2) { // vordere Kette
        const lit = Math.sin(x * 0.06 + 2.1 + 0.5) > 0 || (y - r2) < 3; let c = lit ? hex('#d8e4f4') : hex('#8a9cc4');
        if (y - r2 > 9) c = mix(c, hex('#6a7aa8'), Math.min(1, (y - r2 - 9) / 10)); set(x, y, c); continue;
      }
      if (y >= r1) { const slope = Math.cos(x * 0.035 + 0.6); let c = slope > 0 ? hex('#b8c4e4') : hex('#6a74a8'); if (y - r1 < 4) c = hex('#f4f6ff'); set(x, y, mix(c, hex('#5a5a9a'), 0.25)); continue; }
      const v = Math.min(3.999, (y / HOR) * 4), i = Math.floor(v), f = v - i;
      let c = f > b ? SKY[i + 1] : SKY[i];
      if (y < 34 && h > 0.994) c = hex('#ffffff');
      set(x, y, c);
    }
    ctx.putImageData(im, 0, 0);
    const R = (c, x, y, w = 1, hh = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, hh); };
    // Mond, Tannenwald am Horizont mit Schnee, Hütte mit Licht
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j <= 16) R(i * i + j * j <= 9 ? '#fff6e0' : '#ffe8c0', 40 + i, 16 + j);
    const pine = (x, y, hgt, col, snow) => { for (let j = 0; j < hgt; j++) { const w = Math.max(1, Math.round((j % 5 + j * 0.45) * 0.9)); R(col, x - w, y - hgt + j, w * 2 + 1, 1); if (j % 5 === 0 && j > 1) R(snow, x - w, y - hgt + j, w * 2 + 1, 1); } R('#3a2a2a', x, y, 1, 2); R(snow, x, y - hgt, 1, 1); };
    for (let i = 0; i < 26; i++) { const x = i * 9 - 4 + hash(i, 7) * 5; if (x > 120 && x < 150) continue; pine(x, HOR + 1 + hash(i, 8) * 3, 10 + hash(i, 9) * 9, i % 2 ? '#1f3a4a' : '#24445a', '#e8f2ff'); }
    // Hütte
    R('#5a3a2a', 124, 56, 20, 14); R('#7a5238', 124, 56, 20, 2); R('#3a241a', 124, 69, 20, 1);
    for (let j = 0; j < 8; j++) R('#f4f8ff', 122 + j, 55 - j, 24 - j * 2, 1); R('#dde6f4', 130, 47, 8, 1);
    R('#ffd46a', 129, 60, 4, 4); R('#ffb03a', 129, 62, 4, 2); R('#3a241a', 130, 60, 1, 4); R('#3a241a', 129, 61, 4, 1);
    R('#2a1a14', 137, 61, 4, 9); R('#7a6a6a', 139, 42, 3, 8);
    ctx.globalAlpha = 0.25; for (let j = 0; j < 6; j++) R('#ffd46a', 126 - j, 70 + j, 10 + j * 2, 1); ctx.globalAlpha = 1; // Lichtschein im Schnee
    // Tannen und Felsen am Rand der Landschaft
    for (const [x, y, hh] of [[10, 110, 22], [24, 96, 16], [200, 104, 24], [190, 122, 16], [8, 268, 26], [206, 262, 22], [194, 284, 18], [22, 286, 16]]) pine(x, y, hh, '#1f4a3e', '#f4f8ff');
    for (const [x, y] of [[36, 278], [182, 92], [204, 180], [12, 186]]) { R('#6a7488', x - 4, y - 3, 9, 4); R('#8a94a8', x - 3, y - 4, 6, 1); R('#ffffff', x - 4, y - 5, 8, 2); }
    return cv;
  }

  // Waldlichtung am Nachmittag: gestaffelter Wald, Sonnenstrahlen, Blumenwiese, Bach, Pfad, Pilze
  function paintForest() {
    const def = ARENAS.forest, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), px = im.data;
    const set = (x, y, c) => { const o = (y * W + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
    const [cx, cy, rx0, ry0] = def.feet.e;
    const noise = (x, y, s) => (Math.sin(x / s + Math.sin(y / (s * 1.7))) + Math.sin(y / (s * 0.8) - x / (s * 2.3)) + Math.sin((x + y) / (s * 1.3))) / 3;
    const brook = y => 150 + Math.sin(y * 0.045) * 26 + Math.sin(y * 0.11) * 6; // Bach schlängelt sich rechts durch die Lichtung
    const GR = ['#2f7a2a', '#3a8a30', '#48a03a', '#5ab446', '#74c856'].map(hex);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
      const ang = Math.atan2(y - cy, x - cx), edgeN = 1 + 0.05 * Math.sin(ang * 9 + 2) + 0.03 * Math.sin(ang * 17), r = Math.hypot((x - cx) / (rx0 + 10), (y - cy) / (ry0 + 9));
      if (y > 74 && r < edgeN) { // Lichtung
        const bx = brook(y);
        if (Math.abs(x - bx) < 5 && y > 150) { // Bach mit Glanz und Ufer
          const d = Math.abs(x - bx); let c = d > 3.5 ? hex('#6a5a3a') : (Math.sin(y * 0.5 + x * 0.3) > 0.7 ? hex('#cfefff') : d < 1.5 ? hex('#5ab8e8') : hex('#3a90c8'));
          if (d < 3.5 && (y % 17 === 0 || y % 17 === 1) && Math.abs(x - bx) < 2.5) c = hex('#8a8a92'); // Trittsteine
          set(x, y, c); continue;
        }
        const path = Math.abs(x - (60 + (y - 100) * 0.35 + Math.sin(y * 0.06) * 8)) < 6 + Math.sin(y * 0.2) * 1.5; // Trampelpfad
        if (path) { set(x, y, h > 0.7 ? hex('#a8845a') : h > 0.3 ? hex('#b8946a') : hex('#c8a47a')); continue; }
        const n = noise(x, y, 7), sun = noise(x + 40, y - 10, 22) > 0.25; // Lichtflecken
        let i = Math.max(0, Math.min(4, Math.floor((0.5 + 0.5 * n) * 3.2 + b * 0.9 + (sun ? 1.2 : 0))));
        let c = GR[i];
        if ((x + Math.floor(y * 0.5)) % 4 === 0 && h > 0.6) c = GR[Math.min(4, i + 1)]; // Grashalme
        const fp = noise(x - 90, y + 30, 11); // Blumenwiesen
        if (fp > 0.55 && h > 0.86) c = hex(['#ff5a6a', '#ffd84a', '#ffffff', '#b56bff'][Math.floor(hash(x >> 3, y >> 3) * 4)]);
        if (r > edgeN - 0.05) c = hex('#2a6a26');
        set(x, y, c); continue;
      }
      if (y > 74 && r < edgeN + 0.12) { // Buschrand: Blätterbüschel
        const leaf = hash(x >> 1, y >> 1), top = y < cy;
        set(x, y, leaf > 0.75 ? hex('#5ab446') : leaf > 0.45 ? hex(top ? '#2f7a2a' : '#245e22') : leaf > 0.2 ? hex('#1f5220') : hex('#173e18')); continue;
      }
      if (y >= 74) { // Waldboden außerhalb: dunkler, Farne, Laub
        const n = noise(x, y, 6), l = hash(x >> 1, y >> 1);
        let c = n > 0.3 ? hex('#1f4a1c') : n > -0.2 ? hex('#173a16') : hex('#10280f');
        if (l > 0.985) c = hex('#8a6a2a'); else if (l > 0.975) c = hex('#a8742a'); // vereinzeltes Laub
        set(x, y, c); continue;
      }
      // Hintergrund: Himmel durch die Kronen, gestaffelte Baumreihen
      const sky = mixC(hex('#e8f4c8'), hex('#9ad0e8'), y / 74);
      const far = 38 + Math.sin(x * 0.12) * 6 + Math.sin(x * 0.31) * 3, mid = 50 + Math.sin(x * 0.09 + 1) * 8 + Math.abs(Math.sin(x * 0.23)) * 6;
      let c = sky;
      if (y > far) c = (b + noise(x, y, 4) * 0.3 > 0.5) ? hex('#8ab88a') : hex('#7aa87e');
      if (y > mid) c = (b + noise(x, y, 3) * 0.4 > 0.5) ? hex('#3a7a3a') : hex('#2f6a30');
      if (y > 68) c = hex('#1f4a1c');
      set(x, y, c);
    }
    ctx.putImageData(im, 0, 0);
    const R = (c, x, y, w = 1, hh = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, hh); };
    const blob = (x, y, r, c, ry = r) => { ctx.fillStyle = c; for (let j = -Math.ceil(ry); j <= ry; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); ctx.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } };
    // große Stämme im Vordergrund des Hintergrunds, mit Rinde und Wurzeln
    for (const [x, w] of [[14, 10], [58, 7], [96, 6], [170, 9], [204, 12]]) {
      R('#3a2414', x - w / 2, 0, w, 76); R('#5a3a22', x - w / 2, 0, Math.max(2, w / 3), 76); R('#24160c', x + w / 2 - 2, 0, 2, 76);
      for (let y = 6; y < 72; y += 7) R('#24160c', x - w / 2 + 1 + (y % 3), y, 2, 3);
      R('#3a2414', x - w / 2 - 4, 72, w + 8, 4); R('#3a2414', x - w / 2 - 7, 75, 4, 3); R('#3a2414', x + w / 2 + 3, 75, 4, 3);
    }
    // Blätterdach oben
    for (let i = 0; i < 40; i++) blob(hash(i, 1) * W, hash(i, 2) * 14 - 2, 7 + hash(i, 3) * 9, ['#1f5a22', '#2a6e28', '#3a8a30'][i % 3], 4 + hash(i, 4) * 5);
    // Farne außerhalb, Baumstumpf, Moossteine, Pilze in der Lichtung
    const fern = (x, y, s) => { for (let k = -2; k <= 2; k++) for (let j = 0; j < 7 * s; j++) R(j % 2 ? '#3a8a30' : '#2a6e28', x + k * j * 0.5, y - j * (1.1 - Math.abs(k) * 0.15), 1, 1); };
    for (const [x, y] of [[10, 120], [24, 106], [200, 112], [190, 96], [8, 250], [204, 256], [30, 278], [186, 282], [100, 284], [140, 280]]) fern(x, y, 1.2);
    R('#5a3a22', 36, 186, 12, 7); R('#8a6a42', 36, 185, 12, 2); R('#c8a87a', 39, 185, 6, 1); R('#2a6e28', 34, 192, 3, 2); // Stumpf
    for (const [x, y] of [[178, 252], [44, 252], [128, 116]]) { blob(x, y, 6, '#6a6a72', 4); blob(x - 1, y - 2, 5, '#8a8a92', 3); blob(x - 2, y - 4, 4, '#4aa03a', 2); }
    for (const [x, y, c] of [[80, 128, '#d83a3a'], [86, 131, '#d83a3a'], [140, 250, '#e8a03a'], [70, 256, '#d83a3a'], [176, 166, '#e8a03a']]) { R('#f4ecd8', x, y, 2, 3); blob(x + 0.5, y - 1, 3, c, 2); R('#ffffff', x - 1, y - 2, 1, 1); R('#ffffff', x + 2, y - 1, 1, 1); }
    // Sonnenstrahlen
    ctx.globalAlpha = 0.09; for (const [x0, w] of [[40, 16], [92, 10], [150, 20]]) for (let y = 0; y < H; y++) R('#fff6c0', x0 + y * 0.45, y, w, 1); ctx.globalAlpha = 1;
    return cv;
  }
  const mixC = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

  // Gemeinsame Malhilfen für die detaillierten Arenen
  function canvasKit(w = W, h = H) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(w, h), px = im.data;
    const set = (x, y, c) => { const o = (y * w + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
    const R = (c, x, y, w = 1, hh = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, hh); };
    const blob = (x, y, r, c, ry = r) => { ctx.fillStyle = c; for (let j = -Math.ceil(ry); j <= ry; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); ctx.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } };
    return { cv, ctx, im, set, R, blob, flush: () => ctx.putImageData(im, 0, 0) };
  }
  const nz = (x, y, s) => (Math.sin(x / s + Math.sin(y / (s * 1.7))) + Math.sin(y / (s * 0.8) - x / (s * 2.3)) + Math.sin((x + y) / (s * 1.3))) / 3;
  const pick = (v, b, cols) => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(v * cols.length + (b - 0.5) * 0.9)))];
  const PAINT = {
    // Vulkankrater bei Nacht: ausbrechender Vulkan, Aschewolken, Basaltplatten mit glühenden Fugen, Magmasee außen
    volcano() {
      const K = canvasKit(), def = ARENAS.volcano, lv = def.haz[0], HOR = 72;
      const G8 = growShape(def.feet, 6), G14 = growShape(def.feet, 13), G34 = growShape(def.feet, 34); // Geröllkante, Felsgrat, Kraterboden
      const SKY = ['#120406', '#2a0808', '#4a1010', '#7a1e10', '#a8340f'].map(hex);
      const cone = x => HOR - Math.max(0, 54 - Math.abs(x - 132) * 0.62) - 4;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
        const jx = nz(x, y, 5) * 4, jy = nz(y, x, 6) * 3; // unregelmäßige Kanten
        if (y >= 92 && inShape(def.feet, x, y) && !(nz(x, y, 4) > 0.25 && !inShape(growShape(def.feet, -10), x, y))) { // Basalt-Sechsecke, zum Rand hin bröckelnd
          if (Math.hypot((x - lv.x) / (lv.rx + 4), (y - lv.y) / (lv.ry + 3)) < 1) { K.set(x, y, hex('#3a1a10')); continue; }
          const q = x / 11, rr = (y - x * 0.0) / 9.5, col = Math.floor(q), off = col % 2 ? 0.5 : 0, row = Math.floor(rr + off), fx = q - col, fy = rr + off - row;
          const edge = fx < 0.08 || fx > 0.92 || fy < 0.1 || fy > 0.9, glow = hash(col, row) > 0.8 && nz(x, y, 14) > -0.1; // nur einzelne Fugen glühen
          let c = edge ? (glow ? (h > 0.5 ? hex('#ff6a1f') : hex('#c8401a')) : hex('#141012')) : pick(0.5 + 0.5 * nz(x, y, 5) * 0.8 + (fy < 0.3 ? 0.15 : -0.05), b, ['#221c1e', '#2e2629', '#3a3134', '#463c3f'].map(hex));
          if (!edge && hash(col * 3, row * 7) > 0.8 && h > 0.7) c = hex('#5a4a4c');
          const scorch = nz(x + 30, y, 9) > 0.55; if (scorch && !edge) c = hex('#161012');
          K.set(x, y, c); continue;
        }
        if (y >= 80 && inShape(G8, x + jx, y + jy)) { K.set(x, y, pick(0.5 + 0.5 * nz(x, y, 2.5), b, ['#1e1a1c', '#2a2426', '#3a3134'].map(hex))); continue; } // Geröll
        if (y >= 76 && inShape(G14, x + jx, y + jy)) { // Felsgrat: oben Licht, unten Schatten
          const up = !inShape(G14, x + jx, y + jy - 2), dn = !inShape(G14, x + jx, y + jy + 2);
          K.set(x, y, up ? hex('#8a7470') : dn ? hex('#1a1214') : pick(0.5 + 0.5 * nz(x, y, 3), b, ['#3a2e2e', '#4a3c3a', '#5a4846'].map(hex))); continue;
        }
        if (y >= HOR && inShape(G34, x + jx * 2, y + jy * 2)) { // Kraterboden mit Brocken und Lavarinnen
          const ch = Math.abs(nz(x * 1.4, y * 0.9, 9)) < 0.04;
          let c = ch ? (h > 0.4 ? hex('#ff6a1f') : hex('#ffb02e')) : pick(0.5 + 0.5 * nz(x, y, 4), b, ['#1a1214', '#241a1a', '#2e2220', '#3a2a26'].map(hex));
          if (!ch && hash(x >> 2, y >> 2) > 0.92) c = (y % 4 === 0) ? hex('#5a4846') : hex('#14100f');
          K.set(x, y, c); continue;
        }
        if (y >= HOR) { // Magmasee mit Krustenschollen
          const flow = nz(x * 0.8 + y * 0.3, y, 6), crust = nz(x, y * 1.3, 8) > 0.2;
          let c = crust ? pick(0.5 + 0.5 * nz(x, y, 3), b, ['#1a1214', '#2a1a16', '#3a2018'].map(hex)) : pick(0.5 + 0.5 * flow, b, ['#8a1a0a', '#c8401a', '#ff6a1f', '#ffa82a', '#ffe36b'].map(hex));
          if (crust && Math.abs(nz(x, y * 1.3, 8) - 0.2) < 0.03) c = hex('#ff7a1f');
          K.set(x, y, c); continue;
        }
        if (y >= cone(x)) { // Vulkankegel mit Lavaströmen
          const lava = Math.abs(x - 132 - Math.sin(y * 0.3) * 3 - (y - 20) * 0.15) < 1.4 || Math.abs(x - 118 + (y - 30) * 0.5 - Math.sin(y * 0.4) * 2) < 1.1;
          let c = lava && y > 24 ? (h > 0.5 ? hex('#ff8a2a') : hex('#ffd04d')) : (x < 132 ? pick(0.5 + 0.4 * nz(x, y, 3), b, ['#2a1414', '#3a1c18'].map(hex)) : pick(0.5 + 0.4 * nz(x, y, 3), b, ['#180a0a', '#241010'].map(hex)));
          K.set(x, y, c); continue;
        }
        const v = Math.min(3.999, (y / HOR) * 4), i = Math.floor(v), f = v - i, smoke = nz(x * 0.7 - y * 0.4, y, 7) > 0.3 && y < 50;
        let c = f > b ? SKY[i + 1] : SKY[i];
        if (smoke) c = mixC(c, hex('#3a2a2a'), 0.6);
        if (h > 0.996 && y < 30) c = hex('#ffb070');
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob } = K;
      // Lavasee in der Mitte: helle Mitte, Krustenschollen
      blob(lv.x, lv.y, lv.rx + 2, '#5a1a0c', lv.ry + 2); blob(lv.x, lv.y, lv.rx, '#c8401a', lv.ry); blob(lv.x, lv.y, lv.rx - 4, '#ff6a1f', lv.ry - 3); blob(lv.x - 3, lv.y - 2, lv.rx - 11, '#ffa82a', lv.ry - 8); blob(lv.x - 5, lv.y - 3, lv.rx - 19, '#ffe36b', lv.ry - 13);
      for (const [x, y, w] of [[-14, 4, 6], [10, -6, 5], [16, 6, 4], [-8, -9, 3]]) { R('#2a1a16', lv.x + x, lv.y + y, w, 2); R('#3a2420', lv.x + x, lv.y + y, w, 1); }
      // Gipfel glüht, Aschesäule
      blob(132, 22, 6, '#ff6a1f', 2); blob(132, 21, 3, '#ffe36b', 1);
      for (let i = 0; i < 9; i++) blob(132 + Math.sin(i * 1.7) * 6 + i * 2, 14 - i * 2.2, 5 + i, i % 2 ? '#2a1616' : '#3a1e1a', 3 + i * 0.6);
      return K.cv;
    },
    // Schwebende Tempelruine bei Sonnenuntergang: Wolkenmeer, Sonnenscheibe, schwebende Inseln, Mosaik-Plattform mit Felsunterseite
    temple() {
      const K = canvasKit(), def = ARENAS.temple, plat = growShape(def.feet, 8), rim = growShape(def.feet, 12);
      const SKY = ['#2a1440', '#5a2050', '#a83a4a', '#e8703a', '#ffb050', '#ffe0a0'].map(hex), [cx, cy] = shapeCenter(def.feet);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
        if (inShape(plat, x, y)) { // Plattform: Steinplatten, Mosaik in der Mitte
          const dx = x - cx, dy = (y - cy) * 1.15, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
          let c;
          if (d < 34) { // Sonnenmosaik
            const ring = d > 30 || (d > 18 && d < 20.5) || d < 6;
            c = ring ? (h > 0.4 ? hex('#ffd04d') : hex('#e8a82a')) : (Math.floor((a + Math.PI) / (Math.PI / 8)) % 2 ? hex('#c8a87a') : hex('#a8865a'));
            if (d >= 20.5 && d < 30 && Math.abs(Math.sin(a * 8)) < 0.12) c = hex('#ffd04d');
          } else {
            const tx = Math.floor((x + 3) / 13), ty = Math.floor((y + 1) / 10), ln = (x + 3) % 13 === 0 || (y + 1) % 10 === 0, wear = hash(tx, ty);
            c = ln ? hex('#7a6040') : pick(0.5 + 0.5 * nz(x, y, 4) * 0.6 + (wear - 0.5) * 0.5, b, ['#a8865a', '#b8966a', '#c8a87a', '#d8bc8a'].map(hex));
            if (ln && hash(x, y >> 1) > 0.6) c = hex('#4a8a3a'); // Moos in Fugen
            if (wear > 0.9 && h > 0.5) c = hex('#8a6a48');
          }
          K.set(x, y, c); continue;
        }
        if (inShape(rim, x, y)) { K.set(x, y, y < cy ? (h > 0.5 ? hex('#e8c890') : hex('#d8b47a')) : (y % 3 === 0 ? hex('#ffd04d') : hex('#8a6a48'))); continue; }
        // Felsunterseite der schwebenden Plattform
        if (y > cy + 50 && y < cy + 50 + Math.max(0, 40 - Math.abs(x - cx) * 0.45) && Math.abs(x - cx) < 90) { K.set(x, y, pick(0.5 + 0.5 * nz(x, y, 3), b, ['#3a2a2a', '#4a3430', '#5a4038'].map(hex))); continue; }
        // Himmel bis tief unten, Wolkenmeer unten
        const v = Math.min(5.999, (Math.min(y, 120) / 120) * 6), i = Math.floor(v), f = v - i;
        let c = f > b ? (SKY[i + 1] || SKY[5]) : SKY[i];
        if (y > 200) { const cl = nz(x, y * 2, 8) + (y - 200) / 120; c = cl + b * 0.3 > 0.6 ? hex('#ffd8b0') : cl + b * 0.3 > 0.3 ? hex('#f0a888') : hex('#c87878'); }
        if (y < 40 && h > 0.996) c = hex('#ffffff');
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob } = K;
      blob(108, 74, 18, '#ffe8b0', 18); blob(108, 74, 14, '#fff4d0', 14); // Sonne hinter der Plattform
      for (const [x, y, w] of [[20, 60, 50], [150, 50, 60], [60, 34, 40], [180, 84, 40]]) { R('#ffb890', x, y, w, 2); R('#e88870', x + 6, y + 2, w - 12, 2); } // Wolkenbänder
      for (const [x, y, w, hh] of [[26, 44, 26, 10], [178, 36, 30, 12]]) { // schwebende Inseln mit Säulenresten
        for (let j = 0; j < hh; j++) R(j < 2 ? '#6aa04a' : '#5a4038', x + j * 0.9, y + j, w - j * 1.8, 1);
        R('#d8bc8a', x + 5, y - 14, 4, 14); R('#d8bc8a', x + w - 9, y - 10, 4, 10); R('#e8c890', x + 3, y - 16, 8, 2);
        ctx_fall(K, x + w / 2, y + hh, 70);
      }
      return K.cv;
    },
    // Himmelsbrücke: Morgenhimmel mit Sonnenstrahlen und Regenbogen, ferne und nahe Schwebeinseln mit Wasserfällen, Wolkenmeer unten,
    // Holzbrücke mit Maserung, Moos, Eisenbeschlägen, doppelten Seilen, geschnitzten Pfosten und Ranken darunter
    bridge() {
      const def = ARENAS.bridge, V = def.view, K = canvasKit(V.w, V.h), top = 146, bot = 232, X0 = V.x, X1 = V.x + V.w; // Bild in Weltkoordinaten (herausgezoomt)
      const SKY = ['#2a5ad0', '#3a74e0', '#5a92ee', '#80b2f6', '#a8d0fc', '#d0e8ff', '#f4e8d8'].map(hex), SEA = 262;
      for (let sy = 0; sy < V.h; sy++) for (let sx = 0; sx < V.w; sx++) {
        const x = sx + V.x, y = sy + V.y, b = BAYER[(sy % 4) * 4 + (sx % 4)] / 16, h = hash(sx, sy);
        if (y >= top && y <= bot) { // Bohlen quer, Maserung, Moos, Eisenbänder, Nägel
          const pl = Math.floor(x / 9), fx = ((x % 9) + 9) % 9, shade = hash(pl + 50, 1), py = y - top;
          let c = fx === 0 ? hex('#2e1c0c') : pick(0.3 + shade * 0.5 + 0.2 * Math.sin(y * 0.5 + pl * 3 + Math.sin(y * 0.11) * 3), b, ['#5e3c1e', '#6e4828', '#7e5430', '#8e6038', '#9e6c42'].map(hex));
          if (fx === 1) c = mixC(c, hex('#000000'), 0.28); if (fx === 8) c = mixC(c, hex('#ffe0b0'), 0.12);
          if (Math.abs(Math.sin(y * 0.9 + pl * 7)) > 0.985 && fx > 1) c = mixC(c, hex('#2e1c0c'), 0.5); // Maserlinien
          if (nz(x, y, 6) > 0.55 && (py < 14 || py > bot - top - 14) && h > 0.35) c = h > 0.75 ? hex('#6a9a3a') : hex('#4a7a2a'); // Moos an den Rändern
          if (py === 12 || py === bot - top - 12) c = fx === 4 ? hex('#d8d8e0') : hex('#3a3a46'); // Eisenband quer
          if (py === 13 || py === bot - top - 11) c = hex('#1c1c24');
          if (hash(pl + 50, Math.floor(y / 30)) > 0.93 && Math.abs(fx - 4) < 2 && (y % 30) < 3) c = hex('#2a1a0c'); // Astloch
          if (y < top + 4 || y > bot - 4) c = y === top || y === bot ? hex('#1c1008') : (y === top + 1 ? hex('#8a6038') : hex('#4a2e18')); // Längsbalken
          K.set(sx, sy, c); continue;
        }
        if (y > bot && y < bot + 10) { K.set(sx, sy, mixC(hex('#2a3a7a'), hex('#1c1008'), 0.6 - (y - bot) * 0.05)); continue; } // Unterseite der Brücke
        let c;
        if (y < SEA) { const v = Math.max(0, Math.min(5.999, ((y - V.y) / (SEA - V.y)) * 6)), i = Math.floor(v); c = v - i > b ? SKY[i + 1] : SKY[i]; }
        else { // Wolkenmeer: Wolkenballen mit Licht oben, Schatten unten
          const n = nz(x, y * 1.6, 11) + nz(x * 0.5, y, 5) * 0.4 + (y - SEA) / 70, sun = Math.max(0, 1 - Math.hypot((x - 200) / 90, (y - 300) / 40));
          c = n + b * 0.25 > 0.75 ? hex('#ffffff') : n + b * 0.25 > 0.45 ? hex('#f0f4ff') : n + b * 0.25 > 0.2 ? hex('#d4def8') : hex('#b8c8f0');
          if (sun > 0.3 && n > 0.3) c = mixC(c, hex('#ffe8c0'), sun * 0.6);
        }
        if (y < 60 && h > 0.997) c = hex('#ffffff');
        K.set(sx, sy, c);
      }
      K.flush(); K.ctx.translate(-V.x, -V.y); // ab hier in Weltkoordinaten zeichnen
      const { R, blob, ctx } = K;
      // Sonne mit Strahlen und Regenbogen
      ctx.globalAlpha = 0.08; for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.32; ctx.beginPath(); ctx.moveTo(206, -6); ctx.lineTo(206 + Math.cos(a) * 340, -6 + Math.sin(a) * 340); ctx.lineTo(206 + Math.cos(a + 0.09) * 340, -6 + Math.sin(a + 0.09) * 340); ctx.closePath(); ctx.fillStyle = '#fff8d0'; ctx.fill(); } ctx.globalAlpha = 1;
      for (const [r, c] of [[22, '#fff4d0'], [16, '#fff8e0'], [11, '#ffffff']]) { ctx.globalAlpha = r > 15 ? 0.35 : 1; blob(206, -6, r, c); } ctx.globalAlpha = 1;
      ctx.globalAlpha = 0.18; for (const [i, c] of ['#ff5a5a', '#ffa84a', '#ffe84a', '#6ad85a', '#4aa8ff', '#8a6aff'].entries()) { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(40, 150, 120 - i * 2, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke(); } ctx.globalAlpha = 1;
      const cloud = (x, y, r, sh = '#b8cce8', mid = '#eef6ff') => { blob(x, y + r * 0.35, r * 1.1, sh, r * 0.45); for (const [dx, dy, f] of [[-r * 0.7, 0, 0.6], [0, -r * 0.25, 0.8], [r * 0.7, 0, 0.6], [r * 0.3, -r * 0.4, 0.5]]) blob(x + dx, y + dy, r * f, mid, r * f * 0.75); blob(x - r * 0.2, y - r * 0.35, r * 0.4, '#ffffff', r * 0.3); };
      // ferne Inseln (blass), Wolkenbänder
      const island = (x, y, w, far) => { // Schwebeinsel: Grasdecke, Felskegel mit Wurzeln, Baum, Wasserfall
        const G = far ? ['#8ab8d8', '#9ac4e0'] : ['#4aa83a', '#6ac84a'], Rk = far ? ['#a0b4d4', '#8a9ec4', '#7a8eb8'] : ['#7a5a4a', '#5a4038', '#3e2c28'];
        for (let j = 0; j < w * 0.6; j++) { const ww = w - j * 1.7; if (ww <= 2) break; R(Rk[Math.min(2, Math.floor(j / (w * 0.2)))], x - ww / 2 + Math.sin(j) * 1.5, y + 3 + j, ww, 1); }
        if (!far) { for (let k = 0; k < 5; k++) { const rx = x - w / 3 + k * w / 6; for (let j = 0; j < 6 + k % 3 * 3; j++) R('#5a3a24', rx + Math.round(Math.sin(j * 0.7 + k)), y + w * 0.35 + j, 1, 1); } }
        blob(x, y + 1, w / 2 + 1, G[0], 3); blob(x - 1, y, w / 2 - 1, G[1], 2);
        if (!far) { R('#5a3a1e', x + w / 5, y - 9, 2, 9); blob(x + w / 5 + 1, y - 11, 5, '#2a7a30', 4); blob(x + w / 5, y - 12, 3, '#4aa03a', 2); R('#d8c8a8', x - w / 4, y - 7, 3, 7); R('#d8c8a8', x - w / 4 + 7, y - 7, 3, 7); R('#e8dcc0', x - w / 4 - 1, y - 9, 12, 2); } // Baum, Ruinenbogen
        for (let j = 0; j < (far ? 30 : 70); j++) { ctx.globalAlpha = (far ? 0.4 : 0.7) * (1 - j / (far ? 30 : 70)); R('#e8f6ff', x - w / 2 + 3 + Math.round(Math.sin(j * 0.4)), y + 2 + j, 2, 1); } ctx.globalAlpha = 1; // Wasserfall
      };
      island(8, 52, 26, true); island(150, 34, 30, true); island(232, 70, 22, true);
      for (const [x, y, r] of [[-10, 96, 14], [60, 110, 12], [120, 100, 16], [196, 118, 14], [250, 104, 12]]) cloud(x, y, r, '#c4d6f0', '#f4f9ff');
      island(42, 76, 40, false); island(208, 112, 32, false);
      for (const [x, y, r] of [[34, 6, 16], [110, -14, 12], [-16, 30, 10], [150, 70, 9]]) cloud(x, y, r);
      // Vögel-Silhouetten in der Ferne
      for (const [x, y] of [[96, 40], [104, 36], [110, 42], [170, 8]]) { R('#5a6a9a', x - 2, y, 2, 1); R('#5a6a9a', x + 1, y, 2, 1); R('#5a6a9a', x, y + 1, 1, 1); }
      // Ranken und Seile unter der Brücke
      for (let x = X0 + 4; x < X1; x += 13) { const L = 6 + Math.round(hash(x + 99, 2) * 18); for (let j = 0; j < L; j++) { R(j % 4 === 3 ? '#6ac84a' : '#2a7a2a', x + Math.round(Math.sin(j * 0.5 + x) * 1.2), bot + 6 + j, 1, 1); if (j % 5 === 2) R('#4aa83a', x + 1, bot + 6 + j, 2, 1); } }
      for (let x = X0 + 18; x < X1; x += 36) for (let j = 0; j < 40; j++) R('#a8844a', x + Math.round(j * 0.15), bot + 8 + j, 1, 1); // Haltetaue in die Tiefe
      // Wolken unten über dem Wolkenmeer
      for (const [x, y, r] of [[4, 268, 20], [74, 286, 16], [150, 266, 22], [224, 282, 16], [44, 308, 14], [190, 306, 18], [-14, 296, 12], [118, 316, 14]]) cloud(x, y, r);
      // Seile (doppelt, durchhängend) und geschnitzte Pfosten mit Goldkappe, an beiden Seiten
      for (const yy of [top - 7, bot + 3]) {
        for (const [dy, col] of [[0, '#c8a46a'], [5, '#a8844a']]) for (let x = X0; x < X1; x++) { const q = ((((x - 6) % 36) + 36) % 36) / 36, sag = Math.round(Math.sin(q * Math.PI) * (dy ? 2 : 3)); R(col, x, yy + dy + sag, 1, 1); if (x % 3 === 0) R('#7a5a30', x, yy + dy + sag + 1, 1, 1); }
        for (let x = 6 - 36; x < X1; x += 36) {
          R('#2a1a0c', x - 1, yy - 7, 6, 16); R('#5a3a1e', x, yy - 6, 4, 14); R('#7a5030', x, yy - 6, 1, 14); R('#3a2410', x + 3, yy - 6, 1, 14);
          R('#3a2410', x, yy - 2, 4, 1); R('#3a2410', x, yy + 3, 4, 1); // Kerben
          R('#8a6a1a', x - 1, yy - 9, 6, 3); R('#ffd04d', x, yy - 10, 4, 2); R('#fff4a0', x, yy - 10, 2, 1); // Goldkappe
          R('#d8c890', x - 1, yy, 6, 2); R('#d8c890', x - 1, yy + 5, 6, 2); // Knoten
        }
      }
      return K.cv;
    },
    // Geisterfriedhof bei Vollmond: Mausoleum mit Licht, knorrige Bäume, Eisenzaun, Kopfsteinweg, Sumpf mit Seerosen und Schilf
    graveyard() {
      const K = canvasKit(), def = ARENAS.graveyard, sw = def.haz[0], HOR = 66;
      const WALL_IN = growShape(def.feet, 7), WALL_OUT = growShape(def.feet, 12);
      const SKY = ['#06060f', '#0e0c22', '#1a1636', '#2a2248', '#3a2e5a'].map(hex), floor = growShape(def.feet, 8);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
        const jx = nz(x, y, 7) * 3, jy = nz(y, x, 8) * 2, inWall = inShape(WALL_OUT, x + jx, y + jy) && !inShape(WALL_IN, x + jx, y + jy);
        if (y >= HOR && inWall) { // niedrige Friedhofsmauer, bemoost
          const bx = Math.floor((x + (Math.floor(y / 3) % 2) * 3) / 6), top = !inShape(WALL_OUT, x + jx, y + jy - 2), joint = (x + (Math.floor(y / 3) % 2) * 3) % 6 === 0 || y % 3 === 0;
          K.set(x, y, top ? (hash(bx, 2) > 0.5 ? hex('#4a7a3a') : hex('#8a8898')) : joint ? hex('#2a2832') : hash(bx, Math.floor(y / 3)) > 0.5 ? hex('#5a5866') : hex('#4a4856')); continue;
        }
        if (y > 90 && inShape(floor, x, y)) {
          if (Math.hypot((x - sw.x) / (sw.rx + 3), (y - sw.y) / (sw.ry + 3)) < 1) { K.set(x, y, hex('#1a2414')); continue; }
          const path = Math.abs(y - (186 + Math.sin(x * 0.05) * 10)) < 6; // Kopfsteinweg quer
          if (path) { const st = hash(Math.floor(x / 4), Math.floor(y / 3)), e = x % 4 === 0 || y % 3 === 0; K.set(x, y, e ? hex('#2a2830') : st > 0.5 ? hex('#5a5866') : hex('#4a4856')); continue; }
          let c = pick(0.5 + 0.5 * nz(x, y, 6), b, ['#1e2a1c', '#263424', '#2e3e2a', '#3a4a30'].map(hex));
          if (nz(x + 50, y, 10) > 0.45) c = pick(0.5 + 0.5 * nz(x, y, 3), b, ['#2a2218', '#33291e'].map(hex)); // Erde
          if (h > 0.985) c = hex('#6a5a3a'); if (h > 0.997) c = hex('#c8c0a8');
          K.set(x, y, c); continue;
        }
        if (y >= HOR) { // Gras und Erde bis zum Rand, nach außen etwas dunkler
          const [fcx, fcy] = shapeCenter(def.feet), vig = Math.min(1, Math.hypot((x - fcx) / 120, (y - fcy) / 120));
          let c = pick(0.5 + 0.5 * nz(x, y, 6) - vig * 0.35, b, ['#141c14', '#1a2418', '#202c1c', '#283424'].map(hex));
          if (nz(x + 50, y, 10) > 0.45) c = pick(0.5 + 0.5 * nz(x, y, 3) - vig * 0.3, b, ['#1e1812', '#261e16'].map(hex));
          if (h > 0.99) c = hex('#4a3a26');
          K.set(x, y, c); continue;
        }
        const v = Math.min(3.999, (y / HOR) * 4), i = Math.floor(v), f = v - i;
        let c = f > b ? SKY[i + 1] : SKY[i];
        const dm = Math.hypot(x - 160, y - 24); if (dm < 22) c = mixC(c, hex('#5a5a8a'), (1 - dm / 22) * 0.6); // Mondhof
        if (h > 0.994) c = hex('#d8d4ff');
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob } = K;
      blob(160, 24, 10, '#f4f0d8'); blob(157, 21, 3, '#dcd6b8'); blob(164, 28, 2, '#dcd6b8'); blob(162, 19, 1.5, '#dcd6b8');
      // Mausoleum
      R('#1a1626', 86, 34, 40, 32); for (let j = 0; j < 12; j++) R('#1a1626', 82 + j * 1.6, 34 - j, 48 - j * 3.2, 1); R('#22202e', 104, 14, 4, 10); R('#22202e', 100, 17, 12, 3);
      R('#ffd46a', 102, 46, 8, 12); R('#ffb03a', 102, 52, 8, 6); R('#1a1626', 105, 46, 2, 12); R('#2a2638', 90, 40, 4, 26); R('#2a2638', 118, 40, 4, 26);
      ctx_glow(K, 106, 52, 10, '#ffd46a');
      // knorrige Bäume
      const tree = (x, y, hh, dir) => { for (let j = 0; j < hh; j++) R('#0a0810', x + Math.round(Math.sin(j * 0.15) * 2 * dir), y - j, 3, 1); for (const [by, len, d] of [[0.55, 12, -1], [0.7, 10, 1], [0.85, 8, -1], [0.4, 9, 1]]) { const bx = x + Math.round(Math.sin(hh * by * 0.15) * 2 * dir); for (let k = 0; k < len; k++) R('#0a0810', bx + k * d * dir, y - hh * by - k * 0.6 - (k > len * 0.6 ? (k - len * 0.6) * 0.8 : 0), 1, 1); } };
      tree(18, 66, 44, 1); tree(190, 66, 40, -1); tree(52, 66, 26, -1);
      // Eisenzaun mit Spitzen
      for (let x = 2; x < W; x += 7) { R('#2a2632', x, 52, 2, 14); R('#4a4658', x, 50, 2, 2); R('#4a4658', x + 0.5, 49, 1, 1); } R('#2a2632', 0, 55, W, 1); R('#2a2632', 0, 62, W, 1);
      // Gräber, tote Büsche und Laternenpfähle außerhalb der Mauer
      for (const [x, y, k] of [[12, 122, 0], [200, 128, 1], [10, 240, 1], [206, 224, 0], [42, 284, 0], [176, 286, 1], [24, 94, 1], [190, 98, 0], [120, 284, 0], [196, 176, 1]]) {
        if (k) { R('#3a3a46', x - 1, y - 14, 3, 14); R('#3a3a46', x - 5, y - 10, 11, 3); R('#4a4a58', x - 1, y - 14, 1, 14); }
        else { R('#34343e', x - 4, y - 10, 8, 10); blob(x, y - 10, 4, '#34343e', 3); R('#44444e', x - 4, y - 10, 1, 10); R('#22222a', x - 2, y - 7, 4, 1); }
        R('#2a3a22', x - 5, y, 10, 1);
      }
      for (const [x, y] of [[30, 140], [184, 252], [16, 186], [92, 290]]) for (let k = 0; k < 6; k++) { R('#1a1410', x + k - 3, y - Math.abs(k - 3) * 2, 1, 1); R('#1a1410', x, y - k, 1, 1); R('#1a1410', x - k * 0.7, y - 4 - k * 0.6, 1, 1); R('#1a1410', x + k * 0.7, y - 3 - k * 0.6, 1, 1); }
      for (const x of [4, 210]) { R('#1a1626', x, 150, 2, 40); R('#1a1626', x - 2, 148, 6, 2); R('#ffd46a', x - 1, 144, 4, 4); ctx_glow(K, x + 1, 146, 8, '#ffd46a'); }
      // Sumpf mit Seerosen und Schilf
      blob(sw.x, sw.y, sw.rx, '#2a4a22', sw.ry); blob(sw.x + 2, sw.y + 1, sw.rx - 4, '#3a5a2a', sw.ry - 3); blob(sw.x - 4, sw.y - 2, sw.rx - 12, '#4a6e30', sw.ry - 7);
      for (const [x, y] of [[-10, -3], [8, 4], [14, -4], [-2, 6]]) { blob(sw.x + x, sw.y + y, 3, '#5a9a3a', 2); R('#ff9ad8', sw.x + x, sw.y + y - 1, 1, 1); }
      for (const [x, y] of [[-22, -6], [-20, -4], [21, 2], [23, 0], [18, -8]]) { R('#4a6a2a', sw.x + x, sw.y + y - 8, 1, 9); R('#6a4a2a', sw.x + x, sw.y + y - 10, 1, 3); }
      return K.cv;
    },
    // Grasweg wie eine klassische Route: Baumreihen oben, Sandweg durch die Mitte, hohes Gras, Blumen, Hecke, Felsvorsprung unten
    route() {
      const K = canvasKit(), def = ARENAS.route, LEDGE = 277, G = ['#5aa83a', '#68b844', '#78c850', '#88d45c'].map(hex);
      const tallAt = (x, y) => def.grass.some(g => inHaz(g, x, y)), pathX = y => 108 + Math.sin(y * 0.045) * 6;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y), pd = Math.abs(x - pathX(y)) - (12 + nz(x, y, 5) * 2);
        let c;
        if (y >= LEDGE && y < LEDGE + 6) c = y === LEDGE ? hex('#b8e080') : y < LEDGE + 4 ? ((x + (y % 2)) % 4 === 0 ? hex('#6a4a26') : hex('#8a6a3a')) : hex('#3a7a2a'); // Felsvorsprung
        else if (tallAt(x, y)) { // hohes Gras: Halme in Kacheln
          const tx = (x + ((y >> 3) % 2) * 4) % 8, ty = y % 8, blade = ty >= 2 && Math.abs(tx - 3.5) <= (ty - 2) * 0.55;
          c = blade ? (ty < 4 ? hex('#7ad058') : hex('#2a7a2a')) : (ty === 7 ? hex('#1e5a22') : hex('#3a9a34'));
        } else if (pd < 0 && y < LEDGE) { // Sandweg mit Kieseln, Rand dunkler
          c = pick(0.5 + 0.5 * nz(x, y, 4) * 0.7, b, ['#c8a468', '#d8b878', '#e4c88c'].map(hex)); if (pd > -2) c = hex('#b08c50'); if (h > 0.985) c = hex('#9a7a4a'); if (h < 0.008) c = hex('#f4e0b0');
        } else { c = pick(0.5 + 0.4 * nz(x, y, 6), b, G); if (h > 0.975) c = hex('#a0e070'); else if (h < 0.02) c = hex('#4a9a32'); }
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob } = K;
      const tree = (x, y, s) => { // klassischer runder Routenbaum
        R('#3a2410', x - 2, y + s - 3, 5, 5); R('#6a4424', x - 1, y + s - 3, 2, 4);
        blob(x, y, s + 1, '#123a18', s); blob(x, y, s, '#1e5a26', s - 1); blob(x - 1, y - 1, s - 2, '#2a7a30', s - 3); blob(x - 3, y - 3, s - 5, '#3a9a3a', s - 6); R('#5ab84a', x - 5, y - 5, 3, 1); R('#5ab84a', x - 3, y - 6, 2, 1);
      };
      for (let row = 0; row < 2; row++) for (let x = -8 + (row % 2) * 9; x < W + 16; x += 18) { if (Math.abs(x - pathX(row * 19)) < 17) continue; tree(x, -6 + row * 17, 10); }
      for (let y = 52; y < 272; y += 20) { tree(-2, y, 10); tree(W + 2, y + 9, 10); }
      // Deko: Grasbüschel, Steinchen, Baumstumpf, Pilze, Zaun am Weg, Pfütze
      for (let i = 0; i < 150; i++) { const x = Math.round(hash(i, 71) * W), y = Math.round(40 + hash(i, 72) * 244); if (tallAt(x, y) || Math.abs(x - pathX(y)) < 15 || (y >= LEDGE - 3 && y < LEDGE + 7)) continue; R('#3a8a2c', x, y, 1, 2); R('#3a8a2c', x + 2, y, 1, 2); R('#4a9a34', x + 1, y - 1, 1, 2); }
      for (const [x, y] of [[30, 200], [186, 186], [120, 262], [80, 140], [200, 60], [24, 64]]) { blob(x, y + 1, 3, '#2a5a1e', 2); blob(x, y, 3, '#8a8a96', 2); R('#b8b8c4', x - 2, y - 1, 2, 1); }
      for (const [x, y] of [[190, 252], [26, 120]]) { blob(x, y + 2, 6, '#2a5a1e', 3); R('#5a3a1e', x - 5, y - 4, 10, 6); blob(x, y - 4, 5, '#c8945a', 2); blob(x, y - 4, 3, '#a8743a', 1.5); R('#7a4e26', x - 5, y - 2, 1, 4); R('#7a4e26', x + 4, y - 2, 1, 4); } // Baumstümpfe
      for (const [x, y] of [[196, 254], [32, 116], [140, 70]]) { R('#f4ead8', x, y - 1, 1, 3); blob(x, y - 3, 2, '#d83a3a', 1); R('#ffffff', x - 1, y - 4, 1, 1); }
      for (const side of [-1, 1]) for (let y = 34; y < 50; y += 1) { const x = Math.round(pathX(y) + side * 17); if (y % 6 === 0) { R('#5a3a1e', x - 1, y - 4, 3, 6); R('#8a5e36', x - 1, y - 4, 1, 6); } if (y % 6 === 2) R('#a87a44', x - 1, y - 2, 3, 1); } // Zaun am Weg
      blob(pathX(196) + 2, 196, 7, '#9a7a4a', 3); blob(pathX(196) + 2, 196, 5, '#7ab0e0', 2); R('#d8f0ff', pathX(196) - 1, 195, 3, 1); // Pfütze auf dem Weg
      const hedge = growShape(def.feet, 9).p; // Hecke rund um den Platz, Lücken für den Weg
      for (let i = 0; i < hedge.length; i++) { const [x0, y0] = hedge[i], [x1, y1] = hedge[(i + 1) % hedge.length], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7);
        for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (y > 262 || (Math.abs(x - pathX(y)) < 16 && y < 62)) continue; blob(x, y + 1, 6, '#1a4a1e', 4); blob(x, y, 5, '#2a7a2c', 4); blob(x - 2, y - 2, 2, '#58b040', 1); } }
      for (const [x, y, r] of [[8, 44, 9], [208, 40, 9], [6, 276, 8], [210, 274, 8], [28, 34, 6], [190, 30, 6]]) { blob(x, y + 2, r + 1, '#123a18', r); blob(x, y, r, '#2a7a2c', r - 1); blob(x - 2, y - 2, r - 3, '#4aa03a', r - 4); R('#7ad058', x - 3, y - 4, 2, 1); } // große Büsche in den Ecken
      for (let i = 0; i < 46 + 30; i++) { // Blumen
        const x = Math.round(hash(i, 11) * (W - 8) + 4), y = Math.round(44 + hash(i, 12) * 240); if (tallAt(x, y) || Math.abs(x - pathX(y)) < 16 || (y >= LEDGE - 2 && y < LEDGE + 7)) continue;
        const col = ['#ff5a5a', '#ffffff', '#ffd84a', '#ff9ad0'][i % 4]; R(col, x - 1, y, 3, 1); R(col, x, y - 1, 1, 3); R('#ffe08a', x, y, 1, 1); R('#2a7a2a', x, y + 2, 1, 1);
      }
      return K.cv;
    },
    // Inselroute: Sandbank mitten im Meer, Gezeitentümpel, Felsen im Wasser, Horizont mit ferner Insel und Leuchtturm
    island() {
      const K = canvasKit(), def = ARENAS.island, HOR = 40, sand = growShape(def.feet, 4), wet = growShape(def.feet, 9), shal = growShape(def.feet, 24), pool = def.haz[0];
      const SKY = ['#4aa4ec', '#6ab8f2', '#8acaf6', '#b4e0fc', '#d8f0ff'].map(hex), rim = { ...pool, rx: pool.rx + 3, ry: pool.ry + 2 };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y), jx = nz(x, y, 6) * 2, jy = nz(y, x, 7) * 2;
        let c;
        if (y < HOR) { const v = Math.min(3.999, (y / HOR) * 4), i = Math.floor(v); c = v - i > b ? SKY[i + 1] : SKY[i]; }
        else if (inHaz(pool, x, y)) { c = pick(0.5 + 0.5 * nz(x, y, 3) * 0.6, b, ['#38b0c8', '#4ac4d4', '#62d4dc'].map(hex)); if (h > 0.985) c = hex('#e8ffff'); }
        else if (inHaz(rim, x, y)) c = hex('#b89c68');
        else if (inShape(sand, x + jx, y + jy)) { // trockener Sand mit Rippeln, Muscheln
          c = pick(0.5 + 0.5 * nz(x, y, 5) * 0.7, b, ['#e8d090', '#f0dca0', '#f8e8b8'].map(hex)); if (Math.sin(x * 0.35 + y * 0.9 + nz(x, y, 6) * 4) > 0.93) c = hex('#dcc484');
          if (h > 0.997) c = hex('#ffffff'); else if (h < 0.002) c = hex('#ff9ab0');
        } else if (inShape(wet, x + jx, y + jy)) c = b > 0.5 ? hex('#c8b078') : hex('#bca470'); // nasser Sand
        else { // Meer: flach am Ufer, nach unten tiefer, Wellenkacheln
          const s = inShape(shal, x + jx * 2, y + jy * 2), d = Math.min(1, (y - HOR) / 240);
          c = s ? pick(0.55 + nz(x, y, 4) * 0.3, b, ['#3aa8cc', '#4ab8d4', '#5ac6dc'].map(hex)) : pick(0.75 - d * 0.5 + nz(x, y, 9) * 0.2, b, ['#1a5aa8', '#226ab8', '#2a7ac8', '#3a8ad8'].map(hex));
          if (y % 7 === 0 && (x + Math.floor(y / 7) * 5) % 16 < 4) c = s ? hex('#a8ecf4') : hex('#7ab8ec');
          if (y === HOR) c = hex('#e8f8ff');
        }
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob } = K;
      blob(186, 14, 9, '#fff8d0'); blob(186, 14, 6, '#ffffff');
      for (const [x, y, r] of [[40, 12, 10], [120, 22, 7], [210, 30, 6]]) { blob(x, y, r + 4, '#ffffff', r * 0.6); blob(x - r, y + 2, r, '#f0f8ff', r * 0.5); blob(x + r, y + 2, r, '#f0f8ff', r * 0.5); }
      for (let j = 0; j < 6; j++) R(j < 2 ? '#5ab84a' : '#c8b078', 22 - j * 2, HOR - 6 + j, 30 + j * 4, 1); // ferne Insel
      R('#ffffff', 44, HOR - 18, 4, 12); R('#d83a3a', 44, HOR - 14, 4, 2); R('#d83a3a', 44, HOR - 9, 4, 2); R('#3a3a4a', 43, HOR - 20, 6, 2); R('#ffe36b', 45, HOR - 19, 2, 1); // Leuchtturm
      R('#7a5a3a', 30, HOR - 14, 1, 8); blob(30, HOR - 15, 4, '#2a8a3a', 2);
      for (const [x, y, r] of [[18, 92, 7], [200, 84, 8], [204, 270, 7], [12, 276, 6], [118, 62, 5]]) { blob(x, y + 2, r + 3, '#e8f8ff', r * 0.5); blob(x, y, r, '#5a5a66', r * 0.75); blob(x - 1, y - 1, r - 2, '#7a7a88', r * 0.55); R('#9a9aa8', x - 3, y - 3, 2, 1); }
      return K.cv;
    },
    // Felsenhöhle: Felswände mit Stalaktiten, Leiter nach oben, Lichtschacht, leuchtende Kristalle, Wasserloch
    cave() {
      const K = canvasKit(), def = ARENAS.cave, floor = growShape(def.feet, 6), rim = growShape(def.feet, 10), [cx, cy] = shapeCenter(def.feet), pool = def.haz[0];
      const prim = { ...pool, rx: pool.rx + 3, ry: pool.ry + 2 };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y), jx = nz(x, y, 5) * 3, jy = nz(y, x, 6) * 2, v = Math.hypot((x - cx) / 120, (y - cy) / 140);
        const lit = Math.max(0, 1 - Math.hypot((x - 108) / 46, (y - 178) / 34)); // Lichtkegel aus dem Schacht
        let c;
        if (inHaz(pool, x, y)) { c = pick(0.4 + 0.4 * nz(x, y, 3), b, ['#122a44', '#1a3a5a', '#24486a'].map(hex)); if (h > 0.99) c = hex('#7ab0e0'); }
        else if (inHaz(prim, x, y)) c = hex('#3a3a44');
        else if (inShape(floor, x + jx, y + jy)) {
          c = pick(0.45 + 0.35 * nz(x, y, 5) - v * 0.35 + lit * 0.4, b, ['#3a2e26', '#4a3a30', '#5a4838', '#6a5642', '#7a644c'].map(hex));
          if (Math.abs(nz(x, y, 9)) < 0.018) c = hex('#2a201a'); if (h > 0.986) c = hex('#8a7a68'); else if (h < 0.006) c = hex('#2a201a');
        } else if (inShape(rim, x + jx, y + jy) && y < cy + 30) c = (y + (x >> 2)) % 3 ? hex('#5a4a40') : hex('#4a3c34'); // Felskante
        else { // Felswand: Brocken, Schichten, Dunkel zu den Rändern
          const r = nz(x, y, 6) + nz(y, x, 3) * 0.5 + (y < 96 ? Math.sin(y * 0.4 + nz(x, y, 12) * 3) * 0.25 : 0);
          c = pick(0.45 + r * 0.35 - v * 0.25, b, ['#141014', '#1e181c', '#2a2024', '#3a2e30', '#4a3c3a'].map(hex)); if (h > 0.994) c = hex('#5a4c48');
        }
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob, ctx } = K;
      ctx.globalAlpha = 0.07; for (let y = 0; y < 182; y++) { const w = 12 + y * 0.3; R('#fff0c0', 108 - w / 2 + Math.round(y * 0.05), y, w, 1); } ctx.globalAlpha = 1; // Lichtschacht
      R('#0a080a', 98, 0, 22, 3); R('#3a3030', 96, 3, 26, 1);
      for (let i = 0; i < 18; i++) { const x = Math.round(hash(i, 21) * W), l = 8 + Math.round(hash(i, 22) * 20); if (Math.abs(x - 109) < 16) continue; for (let j = 0; j < l; j++) { const w = Math.max(1, Math.round((1 - j / l) * 4)); R('#1a1418', x - w, j, w * 2 + 1, 1); R('#4a3c3a', x - w, j, 1, 1); } }
      for (let j = 0; j < 72; j++) { R('#6a4424', 26, 14 + j, 2, 1); R('#6a4424', 36, 14 + j, 2, 1); if (j % 6 === 0) R('#8a5e36', 26, 14 + j, 12, 2); } // Leiter
      const shard = (x, y, hh, c1, c2) => { for (let j = 0; j < hh; j++) { const w = Math.round((1 - j / hh) * 2); R(c1, x - w, y - j, w * 2 + 1, 1); R(c2, x - w, y - j, 1, 1); } };
      for (const [x, y, c1, c2, g] of [[12, 134, '#9a6aef', '#d8b8ff', '#b07aff'], [204, 122, '#5ab0ef', '#c8ecff', '#7ad0ff'], [198, 252, '#9a6aef', '#d8b8ff', '#b07aff'], [18, 262, '#5ab0ef', '#c8ecff', '#7ad0ff'], [160, 70, '#9a6aef', '#d8b8ff', '#b07aff']]) {
        ctx_glow(K, x, y - 6, 14, g); shard(x, y, 12, c1, c2); shard(x - 4, y + 1, 8, c1, c2); shard(x + 4, y + 2, 7, c1, c2);
      }
      for (const [x, y, hh] of [[8, 288, 22], [30, 290, 14], [208, 288, 26], [188, 292, 12], [6, 200, 16], [212, 196, 18]]) for (let j = 0; j < hh; j++) { const w = Math.max(1, Math.round((1 - j / hh) * 5)); R('#2a2024', x - w, y - j, w * 2 + 1, 1); R('#4a3c3a', x - w, y - j, 1, 1); } // Stalagmiten
      return K.cv;
    },
    // Verlies: Steinraum von schräg oben, Mauer mit Fackeln, Holztür mit Schloss, Zelle mit Gittern, Seitentüren, Steinboden mit Erdflecken, Stachelfalle
    dungeon() {
      const K = canvasKit(), def = ARENAS.dungeon, sp = def.haz[0], X0 = 8, X1 = 208, YT = 54, YF = 100, YB = 268;
      const inRoom = (x, y) => x >= X0 && x < X1 && y >= YT && y < 284, corr = (x, y) => x >= 86 && x < 130 && y < YT + 8, sideDoor = y => y >= 158 && y < 190;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
        let c = hex('#140c18'); // Dunkel außerhalb
        const cap = (u, v) => { const blk = (u % 12 === 0) || (v % 6 === 0); return blk ? hex('#5a5662') : (hash(u >> 2, v >> 2) > 0.5 ? hex('#a8a4b0') : hex('#9894a0')); };
        if (corr(x, y)) { // Gang nach oben
          if (x < 92 || x >= 124) c = cap(x, y); else c = pick(0.4 + 0.3 * nz(x, y, 4), b, ['#26243a', '#2e2c44', '#36344e'].map(hex));
        } else if ((x < X0 || x >= X1) && sideDoor(y) && y < 186) { c = y < 162 || y >= 182 ? cap(x, y) : pick(0.5, b, ['#26243a', '#2e2c44'].map(hex)); } // Seitengänge
        else if (inRoom(x, y)) {
          if (y < YT + 8) c = cap(x, y); // Mauerkrone oben
          else if (y < YF) { // Mauerfläche: Ziegel
            const row = Math.floor((y - YT - 8) / 6), bx = (x + (row % 2) * 6) % 12, mort = (y - YT - 8) % 6 === 0 || bx === 0;
            c = mort ? hex('#1c1a26') : pick(0.4 + 0.3 * nz(x, y, 5) + (hash(Math.floor((x + (row % 2) * 6) / 12), row) - 0.5) * 0.5, b, ['#34324a', '#3e3c54', '#4a4862'].map(hex));
            if (y === YF - 1) c = hex('#1c1a26');
          } else if (x < X0 + 12 || x >= X1 - 12) c = sideDoor(y) ? (x < X0 + 4 || x >= X1 - 4 ? cap(x, y) : hex('#6a4424')) : cap(y, x); // Seitenmauern
          else if (y >= YB) { const tall = Math.floor(x / 12) % 3 === 1; c = y < YB + (tall ? 2 : 5) ? hex('#140c18') : cap(x, y); if (y >= 280) c = hex('#5a5662'); } // Mauer unten, unregelmäßige Blöcke
          else { // Boden: Schieferplatten, Erdflecken mit Kopfsteinen
            const tx = x % 10, ty = y % 8, dirt = nz(x * 0.7, y, 9) + nz(y, x, 14) * 0.6 > 0.25 && x > 34 && x < 186;
            if (dirt) { const cs = (Math.floor(x / 5) + Math.floor(y / 4)) % 2, edge = x % 5 === 0 || y % 4 === 0; c = edge && h > 0.3 ? hex('#4a3e46') : cs ? hex('#6a5a58') : hex('#5e4e50'); if (h > 0.97) c = hex('#7a6a66'); }
            else { c = pick(0.45 + 0.25 * nz(x, y, 6) + (hash(Math.floor(x / 10), Math.floor(y / 8)) - 0.5) * 0.3, b, ['#34344e', '#3c3c58', '#444462'].map(hex)); if (tx === 0 || ty === 0) c = mixC(c, hex('#1c1a26'), 0.35); if (Math.abs(nz(x, y, 7)) < 0.012) c = hex('#24223a'); }
            if (y < YF + 4) c = mixC(c, hex('#0a0810'), 0.45 - (y - YF) * 0.1); // Schatten unter der Mauer
          }
        }
        K.set(x, y, c);
      }
      K.flush();
      const { R, blob, ctx } = K;
      // Holztür oben mit Eisenbändern, Schloss im Gang
      R('#1c1a26', 94, 66, 28, 34); for (let i = 0; i < 6; i++) R(i % 2 ? '#7a4e26' : '#8a5a2e', 96 + i * 4, 68, 4, 32); R('#5a5662', 96, 74, 24, 2); R('#5a5662', 96, 90, 24, 2); R('#c8a040', 112, 82, 2, 3); R('#3a3848', 95, 66, 26, 2);
      R('#5a5662', 102, 30, 12, 10); R('#8a8694', 103, 31, 10, 8); R('#2a2834', 107, 34, 2, 3); for (let j = 0; j < 5; j++) R('#8a8694', 104 + (j === 0 || j === 4 ? 0 : 0), 24 + j, 1, 1), R('#8a8694', 111, 24 + j, 1, 1); R('#8a8694', 104, 23, 8, 1);
      // Seitentüren mit Schloss
      for (const x of [X0 + 3, X1 - 9]) { R('#8a5a2e', x, 164, 6, 22); R('#7a4e26', x + 3, 164, 1, 22); R('#5a5662', x, 170, 6, 1); R('#5a5662', x, 180, 6, 1); R('#c8a040', x + 2, 174, 2, 2); }
      // Zelle mit Gittern, Wandplaketten
      R('#0a0810', 158, 70, 30, 30); for (let x = 159; x < 188; x += 4) { R('#6a6878', x, 70, 2, 30); R('#9a98a8', x, 70, 1, 30); } R('#6a6878', 158, 70, 30, 2); R('#6a6878', 158, 84, 30, 1); R('#d8d4c8', 170, 94, 4, 3); R('#d8d4c8', 175, 96, 3, 1);
      for (const x of [30, 72, 138, 196 - 4]) { R('#5a5662', x - 5, 72, 10, 10); R('#8a8694', x - 4, 73, 8, 8); R('#3a3848', x - 2, 75, 4, 4); R('#5a5662', x - 3, 82, 6, 4); }
      // Truhen-Ecke Deko: Schlüssel, Münze, Knochen, Felszacken
      const key = (x, y) => { R('#8a6a1a', x, y, 5, 4); R('#ffd04d', x + 1, y + 1, 3, 2); R('#ffd04d', x + 5, y + 2, 6, 1); R('#ffd04d', x + 9, y + 3, 1, 2); R('#ffd04d', x + 7, y + 3, 1, 1); };
      key(154, 112); key(36, 150); R('#c8a040', 112, 124, 4, 4); R('#ffe08a', 113, 125, 2, 2);
      for (const [x, y] of [[176, 214], [44, 250]]) { R('#d8d4c8', x, y, 7, 1); R('#d8d4c8', x - 1, y - 1, 2, 3); R('#d8d4c8', x + 6, y - 1, 2, 3); R('#b8b4a8', x + 2, y + 2, 4, 1); }
      for (const [x, y] of [[44, 196], [52, 192], [48, 200]]) { R('#c8c4cc', x, y - 6, 1, 6); R('#8a8694', x + 1, y - 4, 1, 4); R('#2a2834', x - 1, y, 3, 1); }
      // Stachelfalle
      R('#1c1a26', sp.x - sp.rx, sp.y - sp.ry, sp.rx * 2, sp.ry * 2); R('#3a3848', sp.x - sp.rx + 1, sp.y - sp.ry + 1, sp.rx * 2 - 2, sp.ry * 2 - 2);
      for (let yy = sp.y - sp.ry + 3; yy < sp.y + sp.ry - 1; yy += 4) for (let xx = sp.x - sp.rx + 3; xx < sp.x + sp.rx - 1; xx += 4) R('#14121c', xx, yy, 2, 2);
      return K.cv;
    },
  };
  // Wasserfall von einer schwebenden Insel, Lichtschein
  function ctx_fall(K, x, y, len) { for (let j = 0; j < len; j++) { K.ctx.globalAlpha = 0.5 * (1 - j / len); K.R('#e8f4ff', x - 1 + Math.round(Math.sin(j * 0.5)), y + j, 2, 1); } K.ctx.globalAlpha = 1; }
  function ctx_glow(K, x, y, r, c) { for (let k = r; k > 0; k -= 2) { K.ctx.globalAlpha = 0.06; K.blob(x, y, k, c, k * 0.8); } K.ctx.globalAlpha = 1; }
  const bgCache = {};
  function buildArenaBg(id) {
    if (bgCache[id]) return bgCache[id];
    if (id === 'glacier') return (bgCache[id] = paintSnow());
    if (id === 'forest') return (bgCache[id] = paintForest());
    if (PAINT[id]) return (bgCache[id] = PAINT[id]());
    const def = ARENAS[id], T = THEME[id];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), px = im.data;
    const set = (x, y, c) => { const o = (y * W + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
    const C = {}; for (const k of Object.keys(T)) if (k !== 'sky') C[k] = hex(T[k]);
    const SKY = T.sky.map(hex), floor = growShape(def.feet, 9), rim = growShape(def.feet, 14), [fcx, fcy] = shapeCenter(def.feet);
    const skyTo = id === 'bridge' ? H : 64;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const b = BAYER[(y % 4) * 4 + (x % 4)] / 16, h = hash(x, y);
      if (inShape(floor, x, y)) { // Boden
        let c;
        if (id === 'bridge') { const pl = Math.floor(x / 7); c = x % 7 === 0 ? C.line : (hash(pl, 3) > 0.5 ? C.floorA : C.floorB); if (h > 0.985) c = C.crack; }
        else if (id === 'forest' || id === 'graveyard') { c = h > 0.55 ? C.floorB : C.floorA; if (h > 0.985) c = C.crack; if (id === 'graveyard' && hash(x >> 2, y >> 2) > 0.8) c = C.line; }
        else { const tx = Math.floor((x + 400) / 12), ty = Math.floor((y + 400) / 10), ln = (x + 400) % 12 === 0 || (y + 400) % 10 === 0; c = ln ? C.line : ((tx + ty) % 2 ? C.floorA : C.floorB); if (hash(tx, ty) > 0.86 && h > 0.6) c = C.crack; }
        set(x, y, c); continue;
      }
      if (inShape(rim, x, y)) { set(x, y, y < fcy ? C.rim : C.rimD); continue; }
      if (y < skyTo) { const v = Math.min(2.999, (y / skyTo) * 3), i = Math.floor(v), f = v - i; let c = f > b ? SKY[i + 1] : SKY[i]; if (id !== 'bridge' && h > 0.995) c = hex('#e8e4ff'); set(x, y, c); continue; }
      // außerhalb der Kampffläche
      let c = h > 0.8 ? C.out2 : C.out;
      if (id === 'volcano' && Math.abs(Math.sin(x * 0.07 + y * 0.05) + Math.sin(x * 0.03 - y * 0.09)) < 0.06) c = C.outGlow;
      if (id === 'glacier' && (y + Math.round(Math.sin(x * 0.2) * 2)) % 9 === 0) c = C.outGlow;
      if (id === 'temple') { const v = Math.min(1, (y - 64) / 200); c = v + b * 0.3 > 0.7 ? C.out : C.out2; if (h > 0.997) c = hex('#8a7ab8'); }
      if (id === 'bridge') { const v = Math.min(2.999, (y / H) * 3), i = Math.floor(v); c = SKY[i + 1] || SKY[3]; }
      set(x, y, c);
    }
    ctx.putImageData(im, 0, 0);
    const R = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    const blob = (x, y, r, c, ry = r) => { ctx.fillStyle = c; for (let j = -Math.ceil(ry); j <= ry; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); ctx.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } };
    // Gefahrenzonen
    for (const hz of def.haz || []) {
      if (hz.k === 'lava') { blob(hz.x, hz.y, hz.rx + 3, '#3a1a10', hz.ry + 3); blob(hz.x, hz.y, hz.rx, '#c8401a', hz.ry); blob(hz.x, hz.y, hz.rx - 4, '#ff7a1f', hz.ry - 3); blob(hz.x - 4, hz.y - 2, hz.rx - 12, '#ffc83a', hz.ry - 8); }
      else { blob(hz.x, hz.y, hz.rx + 2, '#1a2414', hz.ry + 2); blob(hz.x, hz.y, hz.rx, '#3a5a2a', hz.ry); blob(hz.x + 3, hz.y + 1, hz.rx - 6, '#4a6e30', hz.ry - 4); }
    }
    // Kulisse oben
    if (id === 'volcano') { ctx.fillStyle = '#140808'; for (let x = 0; x < W; x++) { const hh = Math.max(0, 40 - Math.abs(x - 140) * 0.55) + 8 + Math.sin(x * 0.3) * 2; ctx.fillRect(x, 64 - hh, 1, hh); } R('#ff6a1f', 136, 24, 9, 2); R('#ffb02e', 138, 23, 5, 1); }
    if (id === 'forest') { for (let i = 0; i < 18; i++) { const x = i * 13 - 4 + hash(i, 1) * 6, hh = 30 + hash(i, 2) * 22; ctx.fillStyle = i % 2 ? '#0a1a12' : '#0d2216'; for (let j = 0; j < hh; j++) ctx.fillRect(Math.round(x + 7 - j * 0.32), Math.round(64 - j), Math.max(1, Math.round(j * 0.64)), 1); } }
    if (id === 'temple') { for (const [x, hh] of [[14, 36], [44, 22], [170, 30], [198, 40]]) { R('#3a2030', x - 6, 64 - hh, 12, hh); R('#4a2a3a', x - 8, 64 - hh - 3, 16, 3); } blob(108, 30, 10, '#ffd08a'); }
    if (id === 'glacier') { for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.35; R(['#4affb0', '#8a6aff', '#4ac8ff'][i], 0, 14 + i * 7, W, 3); } ctx.globalAlpha = 1; for (const [x, w, hh] of [[30, 40, 20], [150, 54, 26], [98, 24, 12]]) { ctx.fillStyle = '#d4f0ff'; for (let j = 0; j < hh; j++) ctx.fillRect(x - w / 2 + j * 0.7, 64 - j, Math.max(1, w - j * 1.4), 1); } }
    if (id === 'bridge') { for (const [x, y, r] of [[30, 30, 12], [52, 34, 9], [160, 20, 14], [184, 26, 9], [20, 262, 16], [64, 270, 12], [170, 258, 18], [200, 248, 10], [110, 120, 9], [180, 112, 8], [40, 118, 10]]) { blob(x, y + 2, r, '#d8ecff', r * 0.6); blob(x, y, r, '#ffffff', r * 0.55); }
      for (const yy of [148, 228]) { R('#6a4626', 0, yy, W, 2); for (let x = 4; x < W; x += 24) { R('#4a2e18', x, yy - 6, 3, 9); R('#8a6a46', x, yy - 7, 3, 1); } } }
    if (id === 'graveyard') { blob(160, 22, 9, '#e8e4c8'); blob(163, 20, 8, '#342452'); ctx.fillStyle = '#0c0a14'; for (const x0 of [20, 70, 196]) { R('#0c0a14', x0, 30, 3, 34); for (let j = 0; j < 4; j++) R('#0c0a14', x0 + (j % 2 ? 2 : -6 - j), 32 + j * 6, 7, 1); }
      for (let x = 2; x < W; x += 9) { R('#2a2632', x, 54, 2, 10); R('#3a3644', x, 53, 2, 1); } R('#2a2632', 0, 57, W, 1); }
    return (bgCache[id] = cv);
  }
  const HEART = ['01010', '11111', '01110', '00100'];
  const STAR = ['00100', '11111', '01110', '01010', '10001'];
  // Farbpaletten je Typ: hell → dunkel
  const PAL = {
    fire: ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f'], water: ['#e6f7ff', '#8fd3ff', '#3fa7ff', '#1f4fa8'], grass: ['#e8ffb0', '#a6f08a', '#4ccf4c', '#1f7a2e'],
    electric: ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'], psychic: ['#ffe0ff', '#f5a3ff', '#d45bff', '#6a2a9a'], fighting: ['#f0d0a0', '#c8843f', '#8a5a34', '#4a3020'],
    dark: ['#c9a8ff', '#8a4dff', '#4a2280', '#150820'], metal: ['#ffffff', '#d8dde8', '#8c94a8', '#4a5060'], dragon: ['#ffd27a', '#ff9a3c', '#8a4dff', '#3a1a7a'],
    normal: ['#ffffff', '#f0f0f0', '#c8c8d0', '#808090'], fairy: ['#ffffff', '#ffc2e8', '#ff8fd0', '#c04890'], ice: ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8']
  };
  const SWORD = ['..e..', '..e..', 'ddddd', '.aba.', '.aba.', '.aba.', '.aba.', '.aba.', '.abc.', '.abc.', '..b..'];
  const SWORD_S = ['..a..', '.aba.', '.abc.', '.abc.', '..c..'];
  const STAR5 = ['..a..', '.aba.', 'abbba', '.aba.', 'a...a'];
  const HAMMER = ['........dd........', '........dd........', '........ee........', '........dd........', '........dd........', '........dd........', '.bbbbbbbbbbbbbbbb.', 'baaaaaaaaaaaaaaaab', 'baaaaaaaaaaaaaaaab', 'bbbbbbbbbbbbbbbbbb', '.cccccccccccccccc.'];
  const FIST = ['...bbbbbbbbb....', '..baacaacaacb...', '..baaaaaaaaaab..', '.bdaaaaaaaaaab..', '.baaaaaaaaaaab..', '.baaaaaaaaaab...', '..baaaaaaaab....', '...ccccccccc....'];
  // Trümmer/Teilchen, die bei Treffern herumfliegen und zu Boden fallen
  const DEBRIS = {
    fire: ['#ffb02e', '#ff6a1f', '#3a1a10'], water: ['#8fd3ff', '#3fa7ff', '#e6f7ff'], grass: ['#4ccf4c', '#2e9b3c', '#5a3a1a'], electric: ['#ffe14d', '#ffffff', '#4a4030'],
    psychic: ['#f5a3ff', '#d45bff', '#ffe0ff'], fighting: ['#8a6a4a', '#5a4a3a', '#b0906a'], dark: ['#4a2280', '#150820', '#8a4dff'], metal: ['#ffffff', '#c8d0e0', '#5a6074'],
    dragon: ['#ff9a3c', '#8a4dff', '#ffd27a'], normal: ['#ffffff', '#c8c8d0', '#6a6480'], fairy: ['#ffffff', '#ff8fd0', '#ffc2e8'], ice: ['#ffffff', '#d4f6ff', '#9fe7ff']
  };
  const BOULDER = ['....bbbbb.....', '..bbaaaabbb...', '.baaaeaaaaab..', 'baaaaaaacaabb.', 'baacaaaaaaaab.', 'baaaacaaaeaabb', 'bbaaaaaaaaaabb', '.bbaaacaaabbb.', '..bbbbbbbbbb..'];
  const BCOL = { a: '#8a7a6a', b: '#4e4036', c: '#2e241e', e: '#b8a894' };
  // Signatur-Attacken: kleine Pixel-Sprites
  const GHOST = ['...aaaa...', '..aaaaaa..', '.aaaaaaaa.', '.acaaaaca.', '.acaaaaca.', 'aaaaaaaaab', 'aaaaccaaab', 'aaaaaaaabb', 'aaaaaaaabb', 'ab.ab.ab.b'];
  const CROW = ['..aa....', '.abaa...', 'aaaaaaa.', '..aaaaaa', '...a.a..'];
  const CANDY = ['.a.....a.', 'aabbbbbaa', '.bcbcbcb.', 'aabbbbbaa', '.a.....a.'];
  const PHOENIX = ['a.......a', 'ab.....ba', 'abb...bba', '.abbcbba.', '..bcdcb..', '...cdc...', '....c....'];
  const RUNE = ['101010101', '010111010', '111101111', '110011110', '011110011', '100111001', '111010111', '101101101'];

  class Arena {
    constructor(canvas, sim, opts = {}) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      // Logisch 216×288 Pixelart, gezeichnet in Bildschirmauflösung (Kartenbilder scharf)
      const cssW = canvas.clientWidth || 400, V = this.view = (sim.arena && sim.arena.view) || { x: 0, y: 0, w: W, h: H }; // Bildausschnitt (Brücke: herausgezoomt)
      this.S = Math.max(2, Math.min(6, Math.round(cssW * (root.devicePixelRatio || 1) / V.w)));
      canvas.width = V.w * this.S; canvas.height = V.h * this.S;
      this.ctx.imageSmoothingEnabled = false;
      this.sim = sim; this.opts = opts; this.speed = 1; this.bg = sim.arenaId && sim.arenaId !== 'classic' ? buildArenaBg(sim.arenaId) : buildStatic(); this.ghosts = [];
      this.fx = []; this.impacts = []; this.parts = []; this.nums = []; this.imgs = new Map();
      this.casts = []; this.strikes = []; this.drops = []; this.clouds = []; this.felled = []; this.flocks = []; this.banners = []; this.trails = new Map(); this.darkUntil = 0; this.flashCol = '#fffbe0';
      this.decals = []; this.glows = []; this.stopUntil = 0; this.shakeAmp = 2;
      this.cutins = []; this.rays = []; this.cracks = []; this.stamps = []; this.focus = null; this.zoom = null; this.impF = null; this.slowUntil = 0; this.slowK = 1; this.lastIF = -1e9; this.lastRay = -1e9; this.lastUltHit = -1e9; this._bt = new Map(); // Wow-Ebene // Bodenspuren, Lichtschein, Treffer-Stopp, Wackelstärke
      this.shakeUntil = 0; this.quakeUntil = 0; this.flashUntil = 0; this.running = false;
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
        if (this.opts.idle && (this.fc = (this.fc || 0) + 1) % 2) { requestAnimationFrame(loop); return; } // Leerlauf: halbe Bildrate reicht, schont den Akku
        const real = Math.min(0.05, (now - last) / 1000); last = now;
        this.tick(real, now);
        if (!this.opts.idle && this.sim.done && !this.ended) { this.ended = true; setTimeout(() => this.opts.onEnd?.(this.sim), 1200); }
        this.opts.onFrame?.(this.sim);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    // ein Bild weiterrechnen und zeichnen; Treffer-Stopp und Zeitlupe laufen in Echtzeit
    tick(real, now) {
      this.now = now;
      const dt = real * this.speed * (now < this.slowUntil ? this.slowK : 1), frozen = now < this.stopUntil;
      if (this.opts.idle) this.sim.t += real; // Leerlauf (Cardlocke zwischen Kämpfen): nur Zeit für Animationen, kein Kampf
      else if (!frozen) { const n = Math.max(1, Math.ceil(dt / 0.034)); for (let i = 0; i < n; i++) this.sim.step(dt / n); } // bei ×2/×3 in kleinen Schritten rechnen
      this.consume(); this.update(frozen ? dt * 0.25 : dt); this.draw();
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
        if (ev.e === 'cast') this.castFx(ev);
        else if (ev.e === 'strike') this.strikeFx(ev);
        else if (ev.e === 'drop') this.drops.push(ev);
        else if (ev.e === 'cloud') this.clouds.push(ev);
        else if (ev.e === 'flock') this.flocks.push(ev);
        else if (ev.e === 'zstrike' && ev.storm) this.stormBolt(ev);
        else if (ev.e === 'zstrike') this.strikeFx({ vis: 'bolt', k: ev.k, x: ev.x, y: ev.y, r: 8 });
        else if (ev.e === 'zone' && ev.z.def.storm) { this.flashUntil = t + 0.12; this.flashCol = '#d8d4ff'; this.shakeUntil = Math.max(this.shakeUntil, t + 0.2); if (ev.z.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + 0.2); }
        else if (ev.e === 'volcano') { this.decal('fire', ev.x, ev.y + 2, 30, ev.dur + 4); for (let i = 0; i < 30; i++) this.part(ev.x + (Math.random() - 0.5) * 30, ev.y, (Math.random() - 0.5) * 90, -30 - Math.random() * 60, 0.7, ['#5a3a2a', '#3a2418', '#8a5a34', '#ff6a1f'][i % 4], i % 3 ? 1 : 2, 160); }
        else if (ev.e === 'darken') this.darkUntil = Math.max(this.darkUntil, t + ev.dur);
        else if (ev.e === 'rock') this.burst(ev.x, ev.y, 18, ['#8a7a6a', '#5a4a3e', '#b0906a'], 45, 0.5, 60);
        else if (ev.e === 'crumble') { for (let i = 0; i < 22; i++) this.part(ev.x + (Math.random() - 0.5) * 22, ev.y - Math.random() * 16, (Math.random() - 0.5) * 50, -Math.random() * 40, 0.7, ['#8a7a6a', '#5a4a3e', '#2e241e', '#b8a894'][i % 4], i % 3 ? 1 : 2, 120); }
        else if (ev.e === 'blocked') { this.burst(ev.x, ev.y - 10, 10, ['#b8a894', '#8a7a6a', '#ffffff'], 40, 0.35); this.num(ev.x, ev.y - 30, 'BLOCK', '#d8c8b0'); }
        else if (ev.e === 'shield') { const A = this.center(ev.f); this.strikes.push({ vis: 'shieldUp', k: 'metal', x: A.x, y: A.y, t0: t, dur: 0.45 }); }
        else if (ev.e === 'confused') { const A = this.center(ev.a); this.num(A.x, A.y - 14, '???', '#f5a3ff'); }
        else if (ev.e === 'hit') {
          const B = this.center(ev.b);
          if (!ev.small) this.impact(ev.k, B.x, B.y, t, ev);
          else this.burst(B.x, B.y, 4, this.P(ev.k).slice(0, 3), 30, 0.3);
          this.num(B.x + (ev.quiet ? (Math.random() - 0.5) * 10 : 0), B.y - 12, String(ev.d) + (ev.crit ? '!' : ''), ev.crit || ev.weak ? '#ff5a5a' : ev.quiet ? '#d8d4e8' : '#ffffff');
        } else if (ev.e === 'blink') { // Hinterhalt: Schattenrauch am Start und am Ziel
          this.burst(ev.x0, ev.y0 - 12, 16, ['#150820', '#2b1240', '#5a2a8a'], 30, 0.5, -10, 2);
          this.burst(ev.x1, ev.y1 - 12, 16, ['#150820', '#2b1240', '#8a4dff'], 30, 0.5, -10, 2);
        } else if (ev.e === 'armor') {
          this.burst(ev.x, ev.y - 12, 14, ['#ffffff', '#d4f6ff', '#9fe7ff'], 30, 0.5, 0); this.num(ev.x, ev.y - 30, 'ZAPFENPANZER', '#9fe7ff');
        } else if (ev.e === 'armorBreak') {
          this.burst(ev.x, ev.y - 12, 26, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 60, 0.6, 100, 2); this.num(ev.x, ev.y - 30, 'ZERBROCHEN', '#d4f6ff');
        } else if (ev.e === 'rally') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 10, ['#ff9a3c', '#ffd27a', '#8a4dff'], 30, 0.5, -20); this.num(x, y - 30, '+' + Math.round(ev.p * 100) + ' %', '#ffb030');
        } else if (ev.e === 'cleanse') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 14, ['#ffffff', '#c8ffb0', '#7ad84a', '#aef0ff'], 30, 0.6, -30); this.num(x, y - 30, 'GEREINIGT', '#a6f08a');
        } else if (ev.e === 'evade') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 8, ['#2b1240', '#8a4dff', '#d4c8ff'], 25, 0.35, 0); this.num(x, y - 30, 'AUSGEWICHEN', '#c8a8ff');
        } else if (ev.e === 'miss') {
          if (ev.quiet) continue;
          const x = Math.round(ev.x), y = Math.round(ev.y);
          this.burst(x, y - 2, 8, ['#8a7f9e', '#5d5470', '#b0a8c4'], 22, 0.4, 30); this.decal('normal', x, y + 2, 5, 2.5);
          if (ev.k === 'electric') { this.impacts.push({ k: 'electric', x, y: y - 6, t0: t, dur: 0.2, seed: Math.random() * 100 }); }
          this.num(x, y - 26, 'DANEBEN', '#b9b3cc');
        } else if (ev.e === 'dot') {
          const B = this.center(ev.b); this.num(B.x + 6, B.y - 8, String(ev.d), ev.kind === 'burn' || ev.kind === 'lava' ? '#ff9a3c' : ev.kind === 'swamp' ? '#8ac84a' : ev.kind === 'spikes' ? '#e8e8f4' : ev.kind === 'tree' ? '#ffcc33' : '#c77dff');
        } else if (ev.e === 'treefall') { // Baum kippt um
          this.felled.push({ o: ev.o, dir: ev.dir, t0: this.sim.t });
          const stone = ev.o.kind === 'pillar';
          this.burst(ev.o.x, ev.o.y - 4, 10, stone ? ['#b89a6a', '#d8c08a', '#8a7048'] : ['#5a3a1c', '#8a5a2c', '#2a6e24'], 30, 0.5, 60); this.num(ev.o.x, ev.o.y - 40, stone ? 'KRACH!' : 'TIMBER!', '#ffcc33');
        } else if (ev.e === 'treeland') { // Baum schlägt auf
          this.burst(ev.x, ev.y - 2, 22, ev.stone ? ['#b89a6a', '#d8c08a', '#8a7048', '#c8b890'] : ['#2a6e24', '#5aaa3a', '#8a7a5a', '#c8b890'], 50, 0.6, 80, 2); this.shakeUntil = this.quakeUntil = this.sim.t + 0.25;
        } else if (ev.e === 'break') { // Hindernis zerbricht
          const cols = { tree: ['#2a6e24', '#5a3a1c', '#5aaa3a'], basalt: ['#3a3436', '#c8401a', '#1e1a1c'], statue: ['#9a92a0', '#6a6270', '#b8b0c0'], pillar: ['#b89a6a', '#d8c08a', '#8a7048'], crystal: ['#9fe7ff', '#e6f8ff', '#3a8ab8'], pine: ['#1f4a3e', '#f4f8ff', '#4a2e1e'], snowman: ['#ffffff', '#dfe8f4', '#ff8a2a'], lantern: ['#ffd04d', '#3a2a1a', '#ff9a3c'], grave: ['#4a4a56', '#6a6a78', '#2a2a34'] }[ev.kind] || ['#888', '#aaa', '#555'];
          this.burst(ev.x, ev.y - 10, 26, cols, 60, 0.8, 90, 2); this.num(ev.x, ev.y - 30, 'KRACH!', '#ffcc33'); this.shakeUntil = this.quakeUntil = this.sim.t + 0.2;
        } else if (ev.e === 'ohit') {
          if (Math.random() < 0.6) this.burst(ev.o.x, ev.o.y - 10, 4, ['#ffffff', '#bbbbbb'], 30, 0.3, 60);
        } else if (ev.e === 'focus') { // Items
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'FOKUSBAND!', '#ffd84a'); this.burst(A.x, A.y, 16, ['#ffffff', '#ffe98a', '#ffb300'], 40, 0.6, -20);
        } else if (ev.e === 'berry') {
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'BEERE!', '#ff7ab8'); this.burst(A.x, A.y - 4, 10, ['#ff7ab8', '#7dff8a', '#ffffff'], 26, 0.5, -30);
        } else if (ev.e === 'thorns') {
          const A = this.center(ev.a); this.num(A.x + 6, A.y - 8, String(ev.d), '#c8b48a'); this.burst(A.x, A.y, 6, ['#c8b48a', '#8a7a5a'], 24, 0.35, 0);
        } else if (ev.e === 'barrier') {
          const A = this.center(ev.f); this.num(A.x - 4, A.y - 8, '◇' + ev.d, '#9fe7ff');
        } else if (ev.e === 'pop') { // Projektilschild platzt
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'PLOPP!', '#bfefff'); this.burst(A.x, A.y - 4, 18, ['#e8fbff', '#9fe7ff', '#ffffff'], 55, 0.45, 0);
          this.strikes.push({ vis: 'shieldUp', k: ev.f.k, x: A.x, y: A.y, t0: this.sim.t, dur: 0.35 });
        } else if (ev.e === 'trap') { const P = this.P(ev.z.def.k); this.burst(ev.x, ev.y - 3, 10, [P[0], P[1], '#ffffff'], 34, 0.4, 40);
        } else if (ev.e === 'allyHeal') { const A = this.center(ev.f); this.burst(A.x, A.y - 4, 9, ['#6dff7a', '#c8ffc8', '#ffffff'], 22, 0.6, -30);
        } else if (ev.e === 'para') { const A = this.center(ev.f); this.num(A.x, A.y - 24, 'GELÄHMT', '#ffe14d'); this.burst(A.x, A.y - 4, 8, ['#ffe14d', '#ffffff'], 30, 0.35, 0);
        } else if (ev.e === 'heal') {
          const A = this.center(ev.f); this.num(A.x - 6, A.y - 10, '+' + ev.h, '#6dff7a');
        } else if (ev.e === 'ringout') {
          if (ev.abyss) { this.burst(ev.x, ev.y, 22, ['#8a4dff', '#2b1240', '#d45bff', '#150820'], 35, 0.7, -20); this.num(ev.x, ev.y - 34, 'VERSCHLUNGEN!', '#d45bff'); }
          else { this.burst(ev.x, ev.y, 14, ['#8a7f9e', '#5d5470', '#b0a8c4'], 30, 0.5, 60); this.num(ev.x, ev.y - 34, 'ABSTURZ!', '#ffcc33'); }
        } else if (ev.e === 'ko') {
          const B = this.center(ev.b);
          if ((this.now || 0) - this.lastUltHit < 500 && !this.stamps.some(s => this.now - s.t0 < 350)) { this.slowUntil = this.now + 650; this.slowK = 0.3; this.stamps.push({ s: 'K.O.!', x: B.x, y: B.y - 10, t0: this.now, c: '#ff4d4d' }); } if (!ev.fall) this.burst(B.x, B.y, 16, ['#ffffff', '#bbbbbb', '#777777'], 30, 0.6, 20);
          if (this.opts.ghosts && ev.b.team === 'p') this.ghosts.push({ x: B.x, y: B.y - 6, t0: this.sim.t, ph: Math.random() * 6 }); // Nuzlocke: Geist verlässt das Feld
          this.opts.onKo?.(ev);
        } else if (ev.e === 'enter') {
          const p = { x: ev.f.x, y: ev.f.y }; this.img(ev.f);
          setTimeout(() => this.burst(p.x, p.y, 10, ['#8a7f9e', '#5d5470'], 25, 0.4, 30), 0);
        }
      }
      this.sim.events.length = 0;
      this.fx = this.fx.filter(f => t <= f.t1 + 0.05);
      this.casts = this.casts.filter(c => t <= c.t1);
      this.strikes = this.strikes.filter(s => t <= s.t0 + s.dur);
      this.drops = this.drops.filter(d => t <= d.t1); this.clouds = this.clouds.filter(c => t <= c.t1); this.flocks = this.flocks.filter(c => t <= c.t1);
      this.banners = this.banners.filter(b => t <= b.t0 + 1.2);
      this.decals = this.decals.filter(d => t <= d.t0 + d.life);
      this.glows = this.glows.filter(g => t <= g.t0 + g.dur);
      this.impacts = this.impacts.filter(f => t <= f.t0 + f.dur);
      this.nums = this.nums.filter(n => t <= n.t0 + 0.9);
    }
    num(x, y, s, c) { this.nums.push({ x, y, s, c, t0: this.sim.t }); }
    impact(k, x, y, t, ev) {
      const I = d => this.impacts.push({ k, x, y, t0: t, dur: d, seed: Math.random() * 100 });
      this.strikes.push({ vis: 'spark', k, x, y, t0: t, dur: 0.16, seed: Math.random() * 6 });
      if (ev.b) this.decal(k, ev.b.x + (Math.random() - 0.5) * 6, ev.b.y + 2, ev.tier >= 2 ? 7 : 5, 3.5);
      for (let i = 0; i < 6; i++) this.part(x + (Math.random() - 0.5) * 6, y, (Math.random() - 0.5) * 70, -30 - Math.random() * 50, 0.5 + Math.random() * 0.3, DEBRIS[k][i % DEBRIS[k].length], 1, 230);
      this.glows.push({ x, y, r: 7, c: this.P(k)[2], c2: this.P(k)[0], t0: t, dur: 0.2 });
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
        case 'ice': I(0.4); this.burst(x, y, 16, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 60, 0.45, 40, 1); break;
      }
    }
    update(dt) {
      for (const p of this.parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      this.parts = this.parts.filter(p => p.life > 0);
      if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
      for (const a of this.amb) { a.y -= a.v * dt; if (a.y < 24) { a.y = 280; a.x = Math.random() * W; } }
      // Status-Partikel und Spuren
      const t = this.sim.t;
      for (const f of this.sim.slots) {
        if (!f || !f.alive) continue;
        const c = this.center(f);
        if (f.st.burn && f.st.burn.until > t && Math.random() < dt * 8) this.part(c.x + (Math.random() - 0.5) * 20, c.y + 4, 0, -18, 0.5, Math.random() < 0.5 ? '#ff9a3c' : '#ffd04d', 1, 0);
        if (f.st.poison && f.st.poison.until > t && Math.random() < dt * 5) this.part(c.x + (Math.random() - 0.5) * 20, c.y + 6, 0, -10, 0.8, '#b45cff', 1, 0);
        // Rückstoß: Staub an den Füßen · Sprung: Nachbilder
        if (f.kb && f.kb.until > t && Math.random() < dt * 40) this.part(f.x + (Math.random() - 0.5) * 16, f.y, -f.kb.vx * 0.1, -6, 0.4, Math.random() < 0.5 ? '#8a7f9e' : '#5d5470', 1, 20);
        const tr = this.trails.get(f) || []; if (f.dash && f.dash.until > t) { tr.push({ x: f.x, y: f.y, t }); } this.trails.set(f, tr.filter(p => t - p.t < 0.18));
      }
      for (const f of this.fx) {
        if (t < f.t0 || t > f.t1) continue;
        const p = (t - f.t0) / (f.t1 - f.t0), x = f.ax + (f.bx - f.ax) * p, y = f.ay + (f.by - f.ay) * p;
        const r = Math.random();
        if (f.k === 'fire' && r < dt * 60) this.part(x, y - Math.sin(p * Math.PI) * 10, (Math.random() - 0.5) * 10, -8, 0.3, r < dt * 30 ? '#ff6a1f' : '#ffb02e', 1, 0);
        if (f.k === 'water' && r < dt * 30) this.part(x, y, 0, 0, 0.4, '#8fd3ff', 1, 60);
        if (f.k === 'dark' && r < dt * 40) this.part(x, y, (Math.random() - 0.5) * 6, -4, 0.35, '#3a1a5a', 2, 0);
        if (f.k === 'dragon' && r < dt * 90) this.part(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, 0, 0, 0.35, Math.random() < 0.5 ? '#8a4dff' : '#ff9a3c', 2, 0);
        if (f.k === 'grass' && r < dt * 35) this.part(x, y, (Math.random() - 0.5) * 20, -5, 0.6, Math.random() < 0.5 ? '#4ccf4c' : '#a6f08a', 1, 40);
        if (f.k === 'electric' && r < dt * 60) this.part(x + (Math.random() - 0.5) * 4, y + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.12, Math.random() < 0.5 ? '#ffffff' : '#ffe14d', 1);
        if (f.k === 'psychic' && r < dt * 40) this.part(x + (Math.random() - 0.5) * 5, y + (Math.random() - 0.5) * 5, 0, -12, 0.45, Math.random() < 0.5 ? '#f5a3ff' : '#ffe0ff', 1);
        if (f.k === 'fighting' && r < dt * 25) this.part(x, y - Math.sin(p * Math.PI) * 24, (Math.random() - 0.5) * 10, 0, 0.4, '#8a6a4a', 1, 120);
        if (f.k === 'metal' && r < dt * 40) this.part(x, y, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, 0.2, '#ffffff', 1);
        if (f.k === 'normal' && r < dt * 35) this.part(x, y - Math.sin(p * Math.PI) * 5, 0, 0, 0.3, Math.random() < 0.5 ? '#ffffff' : '#fff8c0', 1);
        if (f.k === 'ice' && r < dt * 30) this.part(x + (Math.random() - 0.5) * 10, y - 6, (Math.random() - 0.5) * 6, 8, 0.7, Math.random() < 0.5 ? '#ffffff' : '#d4f6ff', 1, 0);
        if (f.k === 'fairy' && r < dt * 50) this.part(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 8, 0, 6, 0.5, Math.random() < 0.5 ? '#ffffff' : '#ff8fd0', 1, 0);
      }
    }
    // ---- Zeichnen ----
    draw() {
      const ctx = this.ctx, t = this.sim.t;
      const V = this.view; ctx.save(); ctx.setTransform(this.S, 0, 0, this.S, -V.x * this.S, -V.y * this.S); ctx.imageSmoothingEnabled = false;
      const now = this.now || 0;
      if (this.zoom) { const q = (now - this.zoom.t0) / this.zoom.dur; if (q >= 1) this.zoom = null; else { const z = 1 + this.zoom.amt * (1 - q) * (1 - q); ctx.translate(this.zoom.x, this.zoom.y); ctx.scale(z, z); ctx.translate(-this.zoom.x, -this.zoom.y); } } // Kamera-Ruck zum Einschlag
      if (t < this.shakeUntil && t < this.quakeUntil) { const A = this.shakeAmp; ctx.translate(Math.round((Math.random() - 0.5) * 2 * A), Math.round((Math.random() - 0.5) * 1.5 * A)); } else this.shakeAmp = 2;
      ctx.drawImage(this.bg, V.x, V.y);
      if (this.sim.arenaId === 'classic' || !this.sim.arenaId) { this.drawTorches(t); this.drawRunes(t); } else this.drawArenaAnim(t);
      for (const d of this.decals) { const left = d.t0 + d.life - t; ctx.globalAlpha = Math.max(0, Math.min(0.9, left / 1.5, (t - d.t0) * 8)); ctx.drawImage(d.cv, Math.round(d.x - d.cv.width / 2), Math.round(d.y - d.cv.height / 2)); }
      ctx.globalAlpha = 1;
      ctx.globalAlpha = 1;
      for (const a of this.amb) { if (Math.sin(t * 3 + a.ph) > -0.3) { ctx.fillStyle = a.c; ctx.fillRect(Math.round(a.x), Math.round(a.y), 1, 1); } }
      this.drawCracks(t);
      if (t < this.darkUntil) {
        const F = this.focus && t < this.focus.t1 + 0.2 ? this.focus : null;
        ctx.globalAlpha = Math.min(F ? 0.7 : 0.55, (this.darkUntil - t) * 1.5); ctx.fillStyle = '#0a0414';
        if (F) { ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.ellipse(F.f.x, F.f.y - 12, 30, 28, 0, 0, Math.PI * 2); ctx.fill('evenodd'); } // Scheinwerfer auf den Angreifer
        else ctx.fillRect(V.x, V.y, V.w, V.h);
        ctx.globalAlpha = 1;
      }
      for (const z of this.sim.zones) this.drawZone(z, t, 'under');
      const fs = [...this.sim.slots.filter(Boolean), ...this.sim.rocks.map(o => ({ rock: o, y: o.y }))].sort((a, b) => a.y - b.y);
      for (const f of fs) {
        if (f.rock) { this.drawRock(f.rock, t); continue; }
        for (const g of this.trails.get(f) || []) { ctx.globalAlpha = 0.35 * (1 - (t - g.t) / 0.18); ctx.fillStyle = COL[f.k]; ctx.fillRect(Math.round(g.x) - 16, Math.round(g.y) - 27, 32, 25); }
        ctx.globalAlpha = 1;
        if (f.alive && f.splitUntil > t && t >= f.splitT) this.drawSplit(f, t); else this.drawFighter(f, t);
      }
      for (const z of this.sim.zones) this.drawZone(z, t, 'over');
      this.drawGhosts(t);
      for (const c of this.casts) this.drawCast(c, t);
      for (const s of this.strikes) this.drawStrike(s, t);
      this.felled = this.felled.filter(f => t - f.t0 < 1.4);
      for (const f of this.felled) { // umstürzende Bäume: drehen sich um den Fuß, liegen kurz, verblassen
        const q = Math.min(1, (t - f.t0) / TREE_FALL), ang = q * q * Math.PI / 2 * f.dir, fade = t - f.t0 > 0.9 ? 1 - (t - f.t0 - 0.9) / 0.5 : 1, g = this.ctx, ga = g.globalAlpha;
        g.save(); g.globalAlpha = ga * Math.max(0, fade); g.translate(f.o.x, f.o.y); g.rotate(ang); g.translate(-f.o.x, -f.o.y); this.drawObstacle({ ...f.o, hitT: null, hp: 1, grow: false }, t); g.restore();
      }
      for (const c of this.flocks) { // Krähenschwarm: Vögel ziehen Kreise über dem Ziel, fliegen am Ende davon
        const life = Math.min(1, (t - c.t0) / 0.3), away = Math.max(0, (t - (c.t1 - 0.5)) / 0.5);
        for (let i = 0; i < 6; i++) {
          const a = t * 2.4 + i * 1.047, rr = c.r * 1.6 + (i % 2) * 6, cx = c.x + Math.cos(a) * rr + away * (i % 2 ? 120 : -120), cy = c.y - 44 - (i % 3) * 5 + Math.sin(a) * rr * 0.35 - away * 60;
          this.crowPx(cx, cy - (1 - life) * 40, Math.sin(a) < 0 ? 1 : -1, t * 14 + i, 1);
        }
      }
      for (const c of this.clouds) this.hailCloud(c.x, c.y, c.r, Math.min(1, (t - c.t0) / 0.2, (c.t1 - t) / 0.4), t);
      for (const d of this.drops) { const q = (t - d.t0) / (d.t1 - d.t0); if (q < 0) continue; if (d.drop === 'lava') this.drawLavaBomb(d, Math.min(1, q), t); else this.drawFall(d.drop, d.x, d.y, Math.min(1, q), this.P(d.k), t); }
      this.drawRays(t); this.drawFocus(t);
      for (const f of this.impacts) this.drawImpact(f, t);
      for (const f of this.fx) this.drawFx(f, t);
      ctx.globalCompositeOperation = 'lighter';
      for (const g of this.glows) { const p = (t - g.t0) / g.dur; if (p < 0 || p > 1) continue; ctx.globalAlpha = (1 - p) * 0.45; this.disc(g.x, g.y, g.r * (0.8 + p * 0.5), g.c, g.r * (0.8 + p * 0.5) * 0.7); ctx.globalAlpha = (1 - p) * 0.6; this.disc(g.x, g.y, g.r * 0.4, g.c2, g.r * 0.3); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      for (const p of this.parts) { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
      for (const n of this.nums) { const p = (t - n.t0) / 0.9; text(ctx, n.s, n.x - textW(n.s) / 2, n.y - p * 12, n.c); }
      for (const b of this.banners) { // Name der starken Angriffe über dem Angreifer
        const p = (t - b.t0) / 1.2, s = b.s; if (Math.floor(t * 12) % 2 && p > 0.85) continue;
        const bx = Math.round(b.f.x - textW(s) / 2), by = Math.round(b.f.y - 46 - p * 6);
        ctx.fillStyle = '#000a'; ctx.fillRect(bx - 3, by - 2, textW(s) + 6, 9); ctx.fillStyle = b.c2; ctx.fillRect(bx - 3, by + 7, textW(s) + 6, 1);
        text(ctx, s, bx, by, b.c);
      }
      if (t < this.flashUntil) { ctx.globalAlpha = 0.35; ctx.fillStyle = this.flashCol || '#fffbe0'; ctx.fillRect(V.x, V.y, V.w, V.h); ctx.globalAlpha = 1; }
      this.drawStamps(now); this.drawCutins(now); this.drawImpactFrame(now);
      ctx.restore();
    }
    drawTorches(t) {
      const ctx = this.ctx;
      for (let i = 0; i < PILLARS.length; i++) {
        const x = PILLARS[i], fl = Math.sin(t * 9 + i * 2) * 0.5 + Math.sin(t * 23 + i) * 0.5;
        ctx.globalAlpha = 0.12 + 0.04 * fl; ctx.fillStyle = '#ff9a3c';
        ctx.beginPath(); ctx.arc(x, 10, 11 + fl * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        const cols = ['#d8341a', '#ff6a1f', '#ffb02e', '#fff36b'];
        for (let j = -3; j <= 2; j++) {
          const h = Math.max(1, Math.round(5 + Math.sin(t * 14 + j * 1.7 + i) * 2 - Math.abs(j + 0.5) * 1.3));
          for (let k = 0; k < h; k++) { ctx.fillStyle = cols[Math.min(3, Math.floor(k / h * 4 + (Math.abs(j + 0.5) < 1.5 ? 0.6 : 0)))]; ctx.fillRect(x + j, 14 - k, 1, 1); }
        }
        if (Math.random() < 0.15) { ctx.fillStyle = '#ffd04d'; ctx.fillRect(x + Math.round((Math.random() - 0.5) * 6), 6 - Math.round(Math.random() * 5), 1, 1); }
      }
    }
    drawRunes(t) {
      const ctx = this.ctx, keys = Object.keys(COL), ci = Math.floor(t / 2.5) % keys.length;
      const col = COL[keys[ci]], pulse = 0.35 + 0.25 * Math.sin(t * 2.2);
      ctx.globalAlpha = pulse; ctx.fillStyle = col;
      for (let a = 0; a < Math.PI * 2; a += 0.035) ctx.fillRect(Math.round(CX + 43 * Math.cos(a)), Math.round(CY + 39 * Math.sin(a)), 1, 1);
      ctx.globalAlpha = Math.min(1, pulse + 0.35);
      for (let i = 0; i < 8; i++) {
        const a = t * 0.25 + i * Math.PI / 4, rx = Math.round(CX + 35 * Math.cos(a)) - 1, ry = Math.round(CY + 31 * Math.sin(a)) - 1, g = RUNE[i];
        for (let p = 0; p < 9; p++) if (g[p] === '1') ctx.fillRect(rx + (p % 3), ry + ((p / 3) | 0), 1, 1);
      }
      ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 2.2); ctx.beginPath(); ctx.ellipse(CX, CY, 28, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Nuzlocke-Geist: steigt wabernd aus der K.o.-Stelle auf und verlässt oben das Bild
    drawGhosts(t) {
      const ctx = this.ctx, G = GHOST, C = { a: '#f4f0ff', b: '#c9bff0', c: '#2a1a4a' };
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        const g = this.ghosts[i], age = t - g.t0, up = age < 0.5 ? age * 10 : 5 + (age - 0.5) * 42;
        const y = Math.round(g.y - up), x = Math.round(g.x + Math.sin(age * 4 + g.ph) * 5);
        if (y < -20) { this.ghosts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(0.85, age * 3);
        for (let r = 0; r < G.length; r++) for (let q = 0; q < G[r].length; q++) { const ch = G[r][q]; if (ch === '.') continue; ctx.fillStyle = C[ch]; ctx.fillRect(x - 10 + q * 2, y - 12 + r * 2 + (r >= 9 ? Math.round(Math.sin(t * 10 + q) * 1.2) : 0), 2, 2); } // doppelt groß
        ctx.globalAlpha = 1;
      }
    }
    torchAt(x, y, t) { // Wandfackel mit Lichtschein
      const ctx = this.ctx, fl = Math.sin(t * 9 + x) * 0.5 + Math.sin(t * 23 + y) * 0.5;
      ctx.globalCompositeOperation = 'lighter'; for (const [r, al] of [[16, 0.05], [11, 0.06], [6, 0.08]]) { ctx.globalAlpha = al + 0.02 * fl; this.disc(x, y - 3, r + fl, '#ff8a2c', (r + fl) * 0.85); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      this.R('#3a2410', x - 1, y, 3, 6); this.R('#5a5662', x - 2, y, 5, 1);
      const cols = ['#d8341a', '#ff6a1f', '#ffb02e', '#fff36b'];
      for (let j = -2; j <= 2; j++) { const hh = Math.max(1, Math.round(4 + Math.sin(t * 14 + j * 1.7 + x) * 1.5 - Math.abs(j) * 1.2)); for (let k = 0; k < hh; k++) this.R(cols[Math.min(3, Math.floor(k / hh * 4 + (Math.abs(j) < 1 ? 0.6 : 0)))], x + j, y - 1 - k, 1, 1); }
    }
    grassOver(x, yb, w, t, seed) {
      const ctx = this.ctx;
      for (let i = -1; i <= w; i += 2) { const hg = 5 + Math.abs((i * 7 + (seed || 0) * 3) % 4), sw = Math.round(Math.sin(t * 2.5 + i * 0.6 + (seed || 0)) * 1);
        ctx.fillStyle = (i >> 1) % 2 ? '#2a7a2a' : '#3a9a34'; ctx.fillRect(x + i, yb - hg + 2, 2, hg); ctx.fillStyle = '#7ad058'; ctx.fillRect(x + i + sw, yb - hg + 1, 1, 2); }
    }
    // Elite-Aura: pulsierender roter Rahmen mit Glut, Funken steigen auf
    eliteAura(x, y, w, h, t) {
      const ctx = this.ctx, p = (Math.sin(t * 4) + 1) / 2;
      for (let i = 4; i >= 1; i--) {
        ctx.globalAlpha = (0.3 + 0.35 * p) * (5 - i) / 4; ctx.fillStyle = i > 2 ? '#ff1a2e' : '#ff5a68';
        ctx.fillRect(x - i, y - i, w + 2 * i, 1); ctx.fillRect(x - i, y + h + i - 1, w + 2 * i, 1); ctx.fillRect(x - i, y - i, 1, h + 2 * i); ctx.fillRect(x + w + i - 1, y - i, 1, h + 2 * i);
      }
      ctx.globalAlpha = 1;
      if (Math.random() < 0.4) this.part(x + Math.random() * w, y + h * Math.random(), (Math.random() - 0.5) * 6, -14 - Math.random() * 10, 0.7, pick2(ELITE_SHINE.dots), 1);
    }
    // Glanzstreifen (gelb → hellblau → rosa) wandert schräg übers Bild, Stern funkelt oben rechts, Glitzer
    drawShine(x, y, w, h, t, seed, pal) {
      const ctx = this.ctx, span = w + h + 16, pos = ((t * 0.45 + (seed || 0) * 0.23) % 1.6) / 1.2 * span - 8, cols = pal ? pal.band : ['#fff0a0', '#a0e8ff', '#ffb0ec'];
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < h; j++) for (let k = -4; k <= 4; k++) {
        const xx = Math.round(pos - j * 0.7 + k); if (xx < 0 || xx >= w) continue;
        ctx.globalAlpha = 0.55 * (1 - Math.abs(k) / 5); ctx.fillStyle = cols[(k + 4) % 3 === 0 ? 0 : k < 0 ? 0 : k < 3 ? 1 : 2]; ctx.fillRect(x + xx, y + j, 1, 1);
      }
      ctx.restore();
      const tw = (Math.sin(t * 5 + (seed || 0)) + 1) / 2, sx = x + w - 5, sy = y + 3; // Funkelstern
      ctx.globalAlpha = 0.4 + 0.6 * tw; ctx.fillStyle = pal ? pal.star : '#fffbe0';
      ctx.fillRect(sx, sy - 2, 1, 5); ctx.fillRect(sx - 2, sy, 5, 1); if (tw > 0.6) { ctx.fillRect(sx - 1, sy - 1, 3, 3); }
      ctx.globalAlpha = 1;
      if (Math.random() < 0.3) this.part(x + Math.random() * w, y + Math.random() * h, 0, -8, 0.5, pal ? pick2(pal.dots) : Math.random() < 0.5 ? '#ffffff' : '#ffe98a', 1);
    }
    // Animatic: Bildausschnitt atmet (Zoom und Schwenk) und wogt in feinen Streifen, darüber wandert ein Polarlicht-Schimmer
    drawAlive(im, sx, sy, sw, sh, dx, dy, dw, dh, t, seed) {
      const ctx = this.ctx, s = seed || 0, z = 0.95 + 0.03 * Math.sin(t * 1.1 + s), w = sw * z, h = sh * z;
      const cx = sx + sw / 2 + Math.sin(t * 0.63 + s * 1.7) * sw * 0.04, cy = sy + sh / 2 + Math.cos(t * 0.81 + s) * sh * 0.035;
      const x0 = Math.max(0, Math.min(im.naturalWidth - w, cx - w / 2)), y0 = Math.max(0, Math.min(im.naturalHeight - h, cy - h / 2));
      ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
      const n = Math.max(8, Math.round(dh * 2)), rh = h / n, dr = dh / n;
      for (let j = 0; j < n; j++) {
        const off = Math.sin(t * 2.7 + j * 0.38 + s) * 0.7 + Math.sin(t * 1.3 - j * 0.15) * 0.35;
        try { ctx.drawImage(im, x0, y0 + j * rh, w, rh, dx - 1.5 + off, dy + j * dr, dw + 3, dr + 0.08); } catch (e) { }
      }
      // v94: kein Regenbogen-Schimmer mehr über dem Bild
      const p = (t * 0.35 + s * 0.17) % 1, ly = dy + p * dh * 1.6 - dh * 0.3; // Lichtwelle läuft langsam von oben nach unten
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 * Math.sin(p * Math.PI); ctx.fillStyle = '#fff6d0'; ctx.fillRect(dx, Math.round(ly), dw, 2);
      ctx.restore();
    }
    // Animatic: Regenbogenrand läuft um die Karte, bunte Funken steigen auf, ab und zu ein Funkelstern
    aniFx(x, y, w, h, t, seed) {
      const ctx = this.ctx, per = 2 * (w + h) + 4, a0 = ctx.globalAlpha, sp = t * 220 + (seed || 0) * 50;
      const px = (i, d) => { const W = w + 2 * d, H = h + 2 * d; if (i < W) return [x - d + i, y - d]; i -= W; if (i < H) return [x + w - 1 + d, y - d + i]; i -= H; if (i < W) return [x + w - 1 + d - i, y + h - 1 + d]; i -= W; return [x - d, y + h - 1 + d - i]; };
      for (let ring = 1; ring <= 2; ring++) {
        const W = w + 2 * ring, H = h + 2 * ring, n = 2 * (W + H);
        ctx.globalAlpha = a0 * (ring === 1 ? 0.95 : 0.35 + 0.15 * Math.sin(t * 4 + (seed || 0)));
        for (let i = 0; i < n; i++) { const [qx, qy] = px(i, ring); ctx.fillStyle = 'hsl(' + Math.round((i * 360 / per + sp) % 360) + ',100%,' + (ring === 1 ? 62 : 70) + '%)'; ctx.fillRect(qx, qy, 1, 1); }
      }
      ctx.globalAlpha = a0;
      if (Math.random() < 0.4) this.part(x + Math.random() * w, y + h * (0.3 + Math.random() * 0.7), (Math.random() - 0.5) * 8, -12 - Math.random() * 14, 0.8 + Math.random() * 0.5, 'hsl(' + Math.round(Math.random() * 360) + ',100%,72%)', 1);
      const tw = (Math.sin(t * 3.1 + (seed || 0) * 2) + 1) / 2;
      if (tw > 0.55) { // Funkelstern wandert an eine neue Ecke
        const k = Math.floor(t * 3.1 / (Math.PI * 2) + (seed || 0)) % 4, sx = k % 2 ? x + w + 1 : x - 2, sy = k < 2 ? y - 2 : y + h + 1;
        ctx.globalAlpha = a0 * (tw - 0.55) / 0.45; ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy - 2, 1, 5); ctx.fillRect(sx - 2, sy, 5, 1); ctx.globalAlpha = a0;
      }
    }
    // Seelenketten: Karte als zwei Hälften, die auseinanderreißen, zittern und am Ende zurückschnappen
    drawSplit(f, t) {
      const ctx = this.ctx, q = (t - f.splitT) / Math.max(0.01, f.splitUntil - f.splitT), open = q < 0.15 ? q / 0.15 : q > 0.85 ? (1 - q) / 0.15 : 1;
      const gap = Math.round(7 * open), cx = Math.round(f.x), j = Math.round(Math.sin(t * 50) * open);
      for (const side of [-1, 1]) {
        ctx.save(); ctx.beginPath();
        // gezackte Risskante in der Kartenmitte
        const top = f.y - 60, bot = f.y + 10; ctx.moveTo(cx + side * 999, top); ctx.lineTo(cx, top);
        for (let yy = top; yy <= bot; yy += 4) ctx.lineTo(cx + ((yy / 4) % 2 ? 1.5 : -1.5), yy);
        ctx.lineTo(cx + side * 999, bot); ctx.closePath(); ctx.clip();
        ctx.translate(side * gap, side > 0 ? j : -j); ctx.rotate(side * 0.05 * open);
        this.drawFighter(f, t); ctx.restore();
      }
      if (open > 0.2) { const ga = ctx.globalAlpha; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 20); this.R('#d45bff', cx - 1, f.y - 32, 2, 30); this.R('#ffe0ff', cx, f.y - 30, 1, 26); ctx.globalAlpha = ga; }
    }
    // Kette aus Gliedern von (x1, y1) nach (x2, y2), sichtbar bis zum Anteil q
    chainPx(x1, y1, x2, y2, q, t) {
      const L = Math.hypot(x2 - x1, y2 - y1) * q, ux = (x2 - x1) / (Math.hypot(x2 - x1, y2 - y1) || 1), uy = (y2 - y1) / (Math.hypot(x2 - x1, y2 - y1) || 1);
      for (let k = 0, i = 0; k < L; k += 4, i++) {
        const x = x1 + ux * k, y = y1 + uy * k + Math.sin(k * 0.15 + t * 10) * 0.8;
        if (i % 2) { this.R('#5a2a8a', x - 1, y - 2, 3, 4); this.R('#d45bff', x, y - 1, 1, 2); }
        else { this.R('#5a2a8a', x - 2, y - 1, 4, 3); this.R('#e8a8ff', x - 1, y, 2, 1); }
      }
      if (q < 1) { const hx = x1 + ux * L, hy = y1 + uy * L; this.R('#ffe0ff', hx - 2, hy - 2, 4, 4); this.R('#d45bff', hx - 1, hy - 1, 2, 2); }
    }
    drawFighter(f, t) {
      // Kartenfenster 35×28, Bild in hoher Auflösung, Rest Pixelart
      const ctx = this.ctx, P = { x: Math.round(f.x), y: Math.round(f.y) }, FW = f.elite ? 53 : 35, FH = f.elite ? 42 : 28, IW = FW - 2, IH = FH - 2; // Elite: Karte 1,5× so groß
      let x = P.x - Math.floor(FW / 2), y = P.y - FH - 2;
      const ent = t - f.enterT; if (ent < 0.5 && !f.noDrop) { const e = ent / 0.5; y -= Math.round((1 - e) * (1 - e) * 70); } // noDrop: stand schon im Ring (Cardlocke)
      if (f.alive) y += Math.round(Math.sin(t * 2.4 + f.slot) * 0.8);
      if (f.alive && f.surfUntil > t) y -= 13 + Math.round(Math.sin(t * 24)); // reitet oben auf der Welle
      if (f.alive && f.floatUntil > t) { // schwebt hilflos, sinkt am Ende schnell herab
        const up = Math.min(1, (t - f.floatT0) / 0.4), down = Math.min(1, (f.floatUntil - t) / 0.12), h = 18 * up * down;
        y -= Math.round(h + Math.sin(t * 5 + f.slot) * 1.5); x += Math.round(Math.sin(t * 3.3 + f.slot) * 1.2);
        const g = ctx; g.globalAlpha = 0.5; this.disc(P.x, P.y + 1, 9 - h * 0.2, '#150820', 3); g.globalAlpha = 1;
        this.ringPx(P.x, P.y + 1, 11 + Math.sin(t * 8) * 1.5, 4.5, '#d45bff'); this.ringPx(P.x, y + FH + 3, 14, 4, '#f5a3ff', 0.7);
        if (Math.random() < 0.3) this.part(P.x + (Math.random() - 0.5) * 30, y + FH + 2, 0, -12 - Math.random() * 10, 0.6, Math.random() < 0.5 ? '#f5a3ff' : '#ffe0ff', 1);
      } else if (f.alive && f.liftUntil > t) y -= Math.round(Math.min(14, (14 - (f.liftUntil - t) * 10)) + Math.sin(t * 20));
      if (f.alive && f.leapT1 > t && t >= f.leapT0) y -= Math.round(Math.sin((t - f.leapT0) / (f.leapT1 - f.leapT0) * Math.PI) * 34); // Bauchplatscher: Sprung
      if (f.lungeT && t - f.lungeT < 0.18) { x += (f.lungeX || 0) * 2; y += (f.lungeY || 0) * 2; }
      else if (f.alive && f.moving) y -= Math.floor(t * 8 + f.slot) % 2; // Laufschritt
      if (f.hitT && t - f.hitT < 0.15 && f.alive) x += Math.round(Math.sin(t * 90) * 1.5);
      let ko = 0;
      if (!f.alive) {
        ko = Math.min(1, (t - f.koT) / 0.85); if (ko >= 1) return;
        if (f.fallT && this.sim.arena.sea) { y += Math.round(ko * 12); this.ringPx(P.x, P.y + 1, 4 + ko * 16, 2 + ko * 6, '#ffffff', 0.8); this.ringPx(P.x, P.y + 1, ko * 9, ko * 3, '#e8ffff', 0.6); ctx.globalAlpha = 1 - ko; } // versinkt im Meer
        else if (f.abyssT) { // in den Abgrundriss gezogen: Karte sinkt in den Boden, Schattenranken ziehen
          y += Math.round(ko * 30); x += Math.round(Math.sin(ko * 20) * 1.5 * (1 - ko)); ctx.globalAlpha = 1 - ko * 0.8;
          const g2 = ctx.globalAlpha; ctx.globalAlpha = 0.7 * (1 - ko); this.disc(P.x, P.y + 1, 10 + ko * 6, '#150820', 4); ctx.globalAlpha = g2;
          for (let i = 0; i < 4; i++) { const hx = P.x - 12 + i * 8, hh = 10 + 6 * Math.sin(ko * 6 + i); this.linePx(hx, P.y + 1, hx + Math.sin(i + ko * 8) * 3, P.y - hh * (1 - ko), '#2b1240', 2); this.R('#d45bff', hx, P.y - hh * (1 - ko), 1, 1); }
        }
        else if (f.fallT) { y += Math.round(ko * ko * 70); x += Math.round(Math.sin(ko * 9) * 2); ctx.globalAlpha = 1 - ko * 0.6; } // stürzt in die Tiefe
        else { y += Math.round(ko * 6); ctx.globalAlpha = 1 - ko; }
      }
      ctx.fillStyle = '#0007'; ctx.fillRect(P.x - 13, P.y + 1, 26, 2); ctx.fillRect(P.x - 9, P.y + 3, 18, 1);
      if (this.sim.teams && f.alive) this.ringPx(P.x, P.y + 2, f.elite ? 20 : 13, f.elite ? 6.5 : 4.5, f.team === 'p' ? '#3fa7ff' : '#ff4d4d', 0.85); // Team-Ring
      if (f.elite && f.alive) this.eliteAura(x, y, FW, FH, t); // Elite: rotes Leuchten um die Karte
      ctx.fillStyle = f.alive ? (f.elite ? (Math.sin(t * 4) > 0 ? '#ff2a3c' : '#c8102a') : COL[f.ck || f.k]) : '#666'; ctx.fillRect(x, y, FW, FH); // Elite: roter Rahmen
      ctx.fillStyle = '#000'; ctx.fillRect(x + 1, y + 1, IW, IH);
      const im = this.img(f);
      if (im.complete && im.naturalWidth) {
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        // Full Arts (Bild über die ganze Karte): weiter herausgezoomt; sonst nur das Bildfenster der Karte
        const full = f.fullArt ?? (f.fullArt = (f.stars || 0) > 0 || rarTier(f.rar || f.rarEn) >= 4), sw = full ? 0.96 : 0.66, sx = (1 - sw) / 2, sy = full ? 0.07 : 0.115; // normale Karten: nur das Bildfenster
        const sh = im.naturalWidth * sw * IH / IW;
        if (f.animatic && f.alive) this.drawAlive(im, im.naturalWidth * sx, im.naturalHeight * sy, im.naturalWidth * sw, Math.min(sh, im.naturalHeight * (1 - sy)), x + 1, y + 1, IW, IH, t, f.slot); // Animatic: Bild lebt
        else try { ctx.drawImage(im, im.naturalWidth * sx, im.naturalHeight * sy, im.naturalWidth * sw, Math.min(sh, im.naturalHeight * (1 - sy)), x + 1, y + 1, IW, IH); } catch (e) { }
        ctx.imageSmoothingEnabled = false;
      } else { ctx.fillStyle = COL[f.k]; const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.5; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = ga; text(ctx, f.name.slice(0, 1), x + FW / 2 - 1, y + 10, '#fff'); }
      if (f.shiny && f.alive) this.drawShine(x + 1, y + 1, IW, IH, t, f.slot); // Schillernd: Glanz läuft übers Bild wie auf der Karte
      if (f.animatic && f.alive) this.aniFx(x, y, FW, FH, t, f.slot); // Animatic: Regenbogenrand und Funken
      if (f.elite && f.alive) { ctx.globalAlpha = 0.14 + 0.1 * Math.sin(t * 4); ctx.fillStyle = '#ff1a2e'; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = 1; this.drawShine(x + 1, y + 1, IW, IH, t, f.slot, ELITE_SHINE); } // Elite: rot getönt + roter Schimmer
      if (f.alive && this.sim.arena.grass && !(f.floatUntil > t) && !(f.liftUntil > t) && !(f.surfUntil > t) && !(f.leapT1 > t && t >= f.leapT0) && this.sim.arena.grass.some(g => inHaz(g, f.x, f.y))) this.grassOver(x, y + FH, FW, t, f.slot); // hohes Gras verdeckt die Karte unten
      if (!f.alive) { ctx.fillStyle = '#5558'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.hitT && t - f.hitT < 0.08) { ctx.fillStyle = '#ffffffcc'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.stun > t) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.09, sx = Math.round(P.x + Math.cos(a) * 9), sy = Math.round(y - 4 + Math.sin(a) * 3); ctx.fillStyle = i % 2 ? '#fff6a0' : '#ffd84a'; ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); } // Betäubung: Sterne kreisen über der Karte
      if (f.alive && f.st.slow > t) { ctx.fillStyle = '#3fa7ff44'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.shield > t && Math.floor(t * 6) % 2) { ctx.fillStyle = '#e6ecff'; ctx.fillRect(x - 2, y - 2, FW + 4, 1); ctx.fillRect(x - 2, y + FH + 1, FW + 4, 1); ctx.fillRect(x - 2, y - 2, 1, FH + 4); ctx.fillRect(x + FW + 1, y - 2, 1, FH + 4); }
      if (f.alive && f.st.bubble > t) { // Projektilschild: schillernde Blase um die Karte
        const cx = x + FW / 2, cy = y + FH / 2, rx = FW / 2 + 5 + Math.sin(t * 5) * 0.6, ry = FH / 2 + 5; const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * 0.16; ctx.fillStyle = '#9fe7ff'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a0 * 0.85; this.ringPx(cx, cy, rx, ry, '#d8f6ff', 0.6); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(cx - rx * 0.55), Math.round(cy - ry * 0.7), 3, 1); ctx.fillRect(Math.round(cx - rx * 0.65), Math.round(cy - ry * 0.55), 1, 2); ctx.globalAlpha = a0;
      }
      if (f.alive && f.barrier > 0) { // Panzerschutz: blaue Hülle, dünner je weniger übrig
        ctx.fillStyle = '#9fe7ff'; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (0.35 + 0.5 * f.barrier / (f.barrierMax || 1));
        ctx.fillRect(x - 3, y - 3, FW + 6, 1); ctx.fillRect(x - 3, y + FH + 2, FW + 6, 1); ctx.fillRect(x - 3, y - 3, 1, FH + 6); ctx.fillRect(x + FW + 2, y - 3, 1, FH + 6); ctx.globalAlpha = a0;
      }
      if (f.alive && f.invulnUntil > t && Math.floor(t * 10) % 2) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 2, y - 2, FW + 4, 2); ctx.fillRect(x - 2, y + FH, FW + 4, 2); ctx.fillRect(x - 2, y - 2, 2, FH + 4); ctx.fillRect(x + FW, y - 2, 2, FH + 4); } // Fokusband: unverwundbar
      if (f.alive && f.st.para > t) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) ctx.fillRect(x + Math.floor(Math.random() * FW), y + Math.floor(Math.random() * FH), 1, 1); }
      if (f.alive && f.st.poison && f.st.poison.until > t && f.st.poison.stacks > 1) { const lb = 'X' + f.st.poison.stacks, lw = textW(lb) + 3; ctx.fillStyle = '#2a0a3acc'; ctx.fillRect(x + FW - lw - 1, y + 1, lw, 7); text(ctx, lb, x + FW - lw + 1, y + 2, '#d89aff'); } // Giftstapel
      if (f.alive && f.st.conf) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.fillRect(Math.round(x + FW / 2 + Math.cos(a) * 8), Math.round(y - (this.sim.teams && f.team !== 'p' ? 10 : 3) + Math.sin(a) * 2), 1, 1); } }
      const r = f.hp / f.maxHp, foeTop = this.sim.teams && f.team !== 'p', up = foeTop ? 6 : 0; // Teamkampf: Gegner roter Balken über der Karte
      if (!f.hud || foeTop) { // f.hud: KP stehen schon im HUD unten, kein Balken auf dem Feld
        const by = foeTop ? y - 6 : y + FH + 1;
        ctx.fillStyle = '#000'; ctx.fillRect(x, by, FW, 4);
        ctx.fillStyle = '#3a3a3a'; ctx.fillRect(x + 1, by + 1, FW - 2, 2);
        ctx.fillStyle = foeTop ? '#ff3b3b' : r > 0.5 ? '#3ddc84' : r > 0.2 ? '#ffcc33' : '#ff4d4d'; ctx.fillRect(x + 1, by + 1, Math.max(0, Math.round((FW - 2) * r)), 2);
      }
      // Level als Plakette im Bild unten links
      const lv = 'LV' + (f.level || 1), lw = textW(lv) + 3;
      ctx.fillStyle = '#000c'; ctx.fillRect(x + 1, y + FH - 8, lw, 7); text(ctx, lv, x + 3, y + FH - 7, f.level > 1 ? '#ffe14d' : '#e8e8f0');
      if (f.elite && f.alive) { const lb = 'ELITE'; ctx.fillStyle = '#000c'; ctx.fillRect(x + FW / 2 - textW(lb) / 2 - 2, y - 8 - up, textW(lb) + 4, 7); text(ctx, lb, x + FW / 2 - textW(lb) / 2, y - 7 - up, Math.floor(t * 4) % 2 ? '#ff4d5e' : '#ffb3b8'); }
      if (f.owner) { const lbl = f.owner.slice(0, 4); text(ctx, lbl, x + FW / 2 - textW(lbl) / 2, y - 7 - up, '#d0d0e0'); }
      if (this.sim.teams && f.team === 'p' && f.alive) { // eigenes Pokémon: kleiner blauer Pfeil darüber
        const ay = y - 8 + Math.round(Math.sin(t * 4 + f.slot) * 1.2), ax = x + FW / 2;
        ctx.fillStyle = '#0a1a3a'; for (let i = 0; i < 5; i++) ctx.fillRect(ax - 5 + i, ay - 1 + i, 11 - 2 * i, 1);
        ctx.fillStyle = '#3fa7ff'; for (let i = 0; i < 4; i++) ctx.fillRect(ax - 4 + i, ay + i - 1 + 1, 9 - 2 * i, 1);
        ctx.fillStyle = '#bfe3ff'; ctx.fillRect(ax - 3, ay, 3, 1);
      }
      for (let i = 0; i < (f.stars || 0); i++) {
        const sx = x + FW - 7 - i * 7, sy = y + FH - 7;
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 5; q++) if (STAR[rr][q] === '1') { ctx.fillStyle = '#3a2a00'; ctx.fillRect(sx + q + ox, sy + rr + oy, 1, 1); }
        for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 5; q++) if (STAR[rr][q] === '1') { ctx.fillStyle = rr < 2 && q === 2 ? '#fff3a8' : '#ffc928'; ctx.fillRect(sx + q, sy + rr, 1, 1); }
      }
      if (!f.alive) text(ctx, f.fallT ? 'RAUS!' : 'K.O.', x + FW / 2 - textW(f.fallT ? 'RAUS!' : 'K.O.') / 2, y + 10, f.fallT ? '#ffcc33' : '#ff4d4d');
      ctx.globalAlpha = 1;
    }
    // ======== Angriffs-Effekte (Stufe 2–5) ========
    P(k) { return PAL[k] || PAL.normal; }
    R(c, x, y, w = 1, h = 1) { this.ctx.fillStyle = c; this.ctx.fillRect(Math.round(x), Math.round(y), w, h); }
    disc(x, y, r, c, ry = r) { if (r < 0.5) return; this.ctx.fillStyle = c; x = Math.round(x); y = Math.round(y); const R2 = Math.ceil(ry); for (let j = -R2; j <= R2; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); if (w > 0) this.ctx.fillRect(x - w, y + j, w * 2 + 1, 1); } }
    ringPx(x, y, rx, ry, c, dens = 1) { if (rx < 1) return; const n = Math.max(12, Math.round(rx * 4 * dens)); this.ctx.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.ctx.fillRect(Math.round(x + rx * Math.cos(a)), Math.round(y + ry * Math.sin(a)), 1, 1); } }
    orb(x, y, s, P) { this.disc(x, y, s + 1, P[3]); this.disc(x, y, s, P[2]); this.disc(x, y, Math.max(1, s - 1), P[1]); this.R(P[0], x - 1, y - 1, 2, 2); }
    linePx(x0, y0, x1, y1, c, w = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) this.R(c, x0 + (x1 - x0) * i / n - (w >> 1), y0 + (y1 - y0) * i / n - (w >> 1), w, w); }
    boltPx(x0, y0, x1, y1, P, thick, seed) {
      const pts = [[x0, y0]], n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9));
      let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let i = 1; i < n; i++) { const q = i / n; pts.push([x0 + (x1 - x0) * q + (rnd() - 0.5) * 12, y0 + (y1 - y0) * q + (rnd() - 0.5) * 4]); }
      pts.push([x1, y1]);
      for (let i = 1; i < pts.length; i++) this.linePx(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], P[2], thick + 2);
      for (let i = 1; i < pts.length; i++) this.linePx(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], P[0], thick);
    }
    sprite(pat, x, y, cols, sc = 1) { for (let r = 0; r < pat.length; r++) for (let q = 0; q < pat[r].length; q++) { const ch = pat[r][q]; if (ch !== '.' && ch !== '0' && cols[ch]) this.R(cols[ch], x + q * sc, y + r * sc, sc, sc); } }
    // Psycho-Hammer: Stiel + großer Kopf mit Psycho-Glühen, ang = Winkel, len = Stiellänge
    psyHammerPx(x, y, ang, len, P, t, glow) {
      const ux = Math.cos(ang), uy = Math.sin(ang) * 0.75, hx = x + ux * len, hy = y + uy * len;
      this.linePx(x, y, hx, hy, '#4a3a2a', 3); this.linePx(x, y, hx, hy, '#a8906a', 1);
      if (glow) { const g = this.ctx, ga = g.globalAlpha; g.globalAlpha = ga * (0.35 + 0.15 * Math.sin(t * 20)); this.disc(hx, hy, 20, P[1], 15); g.globalAlpha = ga; }
      const px = -uy, py = ux; // Kopf quer zum Stiel
      for (let j = -14; j <= 14; j++) for (let k = -8; k <= 8; k++) { const cx = hx + px * j + ux * k, cy = hy + py * j * 0.75 + uy * k; this.R(Math.abs(j) > 12 || Math.abs(k) > 6 ? P[3] : Math.abs(j) > 10 ? '#6a5a4a' : (j * 3 + k) % 7 === 0 ? P[0] : P[2], cx, cy, 2, 2); }
    }
    marker(x, y, r, P, t, p) { // blinkender Zielkreis am Boden
      if (Math.floor(t * 10) % 2 && p < 0.85) return;
      this.ringPx(x, y, r, r * 0.6, P[2]); this.ringPx(x, y, r * (1 - p * 0.7), r * 0.6 * (1 - p * 0.7), P[1]);
    }
    // ---- Bodenspuren (bleiben ein paar Sekunden liegen) ----
    decal(k, x, y, r, life) {
      r = Math.max(3, Math.round(r)); const ry = Math.max(2, Math.round(r * 0.55)), w = r * 2 + 4, h = ry * 2 + 4;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), cx = w / 2, cy = h / 2;
      const px = (c, x, y, ww = 1, hh = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), ww, hh); };
      const sd = Math.random() * 1000, noise = (x, y) => hash(Math.round(x + sd), Math.round(y + sd * 0.7));
      const inside = (x, y, f = 1) => ((x - cx) / (r * f)) ** 2 + ((y - cy) / (ry * f)) ** 2;
      const blob = (cols, edgeNoise = 0.35) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = inside(x, y); if (d > 1 + (noise(x, y) - 0.5) * edgeNoise * 2) continue; const n = noise(x * 3, y * 3); px(d < 0.35 ? cols[0] : d < 0.7 ? cols[1] : (n > 0.45 ? cols[2] : cols[1]), x, y); } };
      const cracks = (n, col, hl) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + sd; let x = cx, y = cy; for (let k = 0; k < r * 1.1; k++) { x += Math.cos(a + Math.sin(k * 0.6 + i) * 0.5); y += Math.sin(a + Math.sin(k * 0.6 + i) * 0.5) * 0.55; if (inside(x, y, 1.15) > 1) break; px(col, x, y); if (hl && k % 3 === 0) px(hl, x, y - 1); } } };
      switch (k) {
        case 'fire': case 'dragon': blob(k === 'fire' ? ['#120806', '#2a120a', '#4a2412'] : ['#0e0618', '#24103e', '#5a2a1a']); for (let i = 0; i < r; i++) { const a = noise(i, 1) * 6.3, rr = noise(i, 2) * r * 0.8; px(i % 2 ? (k === 'fire' ? '#ff6a1f' : '#8a4dff') : '#ffb02e', cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.55); } break;
        case 'water': blob(['#1f4fa8', '#2a63bf', '#3fa7ff'], 0.5); for (let i = 0; i < r / 2; i++) px('#bfe6ff', cx - r * 0.5 + noise(i, 3) * r, cy - ry * 0.4 + noise(i, 4) * ry * 0.5, 2, 1); break;
        case 'grass': for (let i = 0; i < r * 2; i++) { const a = noise(i, 5) * 6.3, rr = Math.sqrt(noise(i, 6)) * r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.55; px(i % 3 ? '#1f7a2e' : '#2e9b3c', x, y, 2, 1); if (i % 4 === 0) { px('#4ccf4c', x, y - 1); px('#a6f08a', x, y - 2); } } break;
        case 'electric': blob(['#1a1610', '#221c12', '#2a2418'], 0.6); cracks(7, '#0e0c08', '#ffe14d'); break;
        case 'psychic': for (let a = 0; a < Math.PI * 2; a += 0.12) px('#6a2a9a', cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * ry * 0.85); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, gx = cx + Math.cos(a) * r * 0.55 - 1, gy = cy + Math.sin(a) * ry * 0.55 - 1, gl = RUNE[i]; for (let q = 0; q < 9; q++) if (gl[q] === '1') px('#d45bff', gx + q % 3, gy + ((q / 3) | 0)); } break;
        case 'fighting': blob(['#1a120c', '#2a1e14', '#3a2a1c']); for (let a = 0; a < Math.PI * 2; a += 0.08) { if (noise(a * 10, 7) > 0.3) px(a > Math.PI ? '#7a6a54' : '#4a3a2a', cx + Math.cos(a) * r, cy + Math.sin(a) * ry, 2, 1); } cracks(6, '#0e0a06'); break;
        case 'dark': blob(['#06020c', '#150820', '#2b1240'], 0.7); cracks(5, '#150820', '#4a2280'); break;
        case 'metal': for (let i = 0; i < 3; i++) { const o = (i - 1) * 4; for (let q = -r * 0.8; q < r * 0.8; q++) { px('#16161e', cx + q, cy + o + q * 0.25); px('#8c94a8', cx + q, cy + o + q * 0.25 - 1); } } break;
        case 'fairy': for (let i = 0; i < r * 0.8; i++) { const a = noise(i, 8) * 6.3, rr = Math.sqrt(noise(i, 9)) * r, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.55; px('#2e9b3c', x, y + 1); const c = i % 3 ? '#ff8fd0' : '#ffffff'; px(c, x - 1, y); px(c, x + 1, y); px(c, x, y - 1); px('#fff36b', x, y); } break;
        default: for (let a = 0; a < Math.PI * 2; a += 0.1) if (noise(a * 9, 10) > 0.35) px('#4a4462', cx + Math.cos(a) * r * (0.7 + noise(a, 11) * 0.3), cy + Math.sin(a) * ry * (0.7 + noise(a, 12) * 0.3), 2, 1);
      }
      this.decals.push({ cv, x, y, t0: this.sim.t, life, k, r });
      if (this.decals.length > 45) this.decals.shift();
    }
    // Wucht eines Einschlags: Lichtschein, Wackeln, Treffer-Stopp, bei Stufe 5 Druckwelle durch die Arena
    impactPunch(k, x, y, r, tier, big) {
      const t = this.sim.t, P = this.P(k);
      this.glows.push({ x, y: y - 6, r: r * (tier >= 4 ? 1.5 : 1.1), c: P[2], c2: P[0], t0: t, dur: tier >= 4 ? 0.45 : 0.3 });
      if (tier >= 3) { this.shakeAmp = Math.max(this.shakeAmp, tier >= 5 ? 5 : tier >= 4 ? 3.5 : 2.5); this.shakeUntil = Math.max(this.shakeUntil, t + (tier >= 5 ? 0.45 : 0.25)); }
      if (tier >= 4 || big) this.stopUntil = performance.now() + (tier >= 5 ? 140 : 90);
      if (tier >= 5) {
        this.strikes.push({ vis: 'shock', k, x, y, t0: t, dur: 0.7, seed: 0 });
        for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; this.part(x + Math.cos(a) * 14, y + Math.sin(a) * 8, Math.cos(a) * 130, Math.sin(a) * 75, 0.55, i % 3 ? '#6a6086' : '#9a90b4', i % 4 ? 1 : 2, -10); }
      }
      // Trümmer, die herunterfallen
      const n = Math.round(4 + tier * 3 + r * 0.3);
      for (let i = 0; i < n; i++) this.part(x + (Math.random() - 0.5) * r, y - 4, (Math.random() - 0.5) * (40 + r * 3), -40 - Math.random() * (40 + tier * 20), 0.5 + Math.random() * 0.5, DEBRIS[k][i % DEBRIS[k].length], tier >= 4 && i % 3 === 0 ? 2 : 1, 220);
    }
    // ---- Wow-Ebene (v146): Ankündigung, Einschlag, Lichtstrahlen, Bodenrisse, Impact-Frame, K.o.-Stempel ----
    ultCast(ev) {
      const d = ev.def, t = this.sim.t, now = this.now || performance.now();
      this.cutins.push({ s: d.n, k: ev.k, f: ev.a, t0: now, dur: 1000 });
      this.focus = { f: ev.a, k: ev.k, t0: t, t1: t + Math.max(0.55, (ev.t1 || t) - t + 0.05) };
      this.darkUntil = Math.max(this.darkUntil, this.focus.t1 + 0.15);
      this.slowUntil = now + 280; this.slowK = 0.35; this.ifArmed = true;
    }
    ultHit(k, x, y, r, ground, sub) {
      const t = this.sim.t, now = this.now || performance.now();
      this.lastUltHit = now;
      if (this.ifArmed && now - this.lastIF > 700) { this.ifArmed = false; this.lastIF = now; this.impF = { t0: now, x, y: y - 8 }; this.zoom = { t0: now, dur: 420, x, y: y - 10, amt: 0.12 }; this.stopUntil = Math.max(this.stopUntil, now + 170); if (ground) this.addCracks(k, x, y, Math.max(22, r * 1.6)); }
      if (now - this.lastRay > 110) { this.lastRay = now; this.rays.push({ x, y: y - 8, k, t0: t, dur: sub ? 0.6 : 0.85, seed: Math.random() * 6, a: sub ? 0.5 : 1 }); }
      this.focus = null;
      const P = this.P(k);
      for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 160; this.part(x, y - 8, Math.cos(a) * v, Math.sin(a) * v * 0.6, 0.35 + Math.random() * 0.3, i % 3 ? P[0] : '#ffffff', i % 4 ? 1 : 2, 0); }
    }
    bigHit(k, x, y) { // Stufe 4: kleinere Version
      const t = this.sim.t, now = this.now || performance.now();
      if (now - this.lastRay > 150) { this.lastRay = now; this.rays.push({ x, y: y - 8, k, t0: t, dur: 0.55, seed: Math.random() * 6, a: 0.55 }); }
      if (!this.zoom) this.zoom = { t0: now, dur: 260, x, y: y - 10, amt: 0.05 };
    }
    addCracks(k, x, y, L) {
      const lines = [];
      for (let i = 0; i < 8; i++) {
        let a = i / 8 * Math.PI * 2 + Math.random() * 0.5, px = x, py = y; const pts = [[px, py]], len = L * (0.6 + Math.random() * 0.6);
        for (let d = 0; d < len; d += 4) { a += (Math.random() - 0.5) * 0.9; px += Math.cos(a) * 4; py += Math.sin(a) * 4 * 0.6; pts.push([px, py]); }
        lines.push(pts);
      }
      this.cracks.push({ lines, k, t0: this.sim.t, life: 2.4 });
    }
    drawCracks(t) {
      this.cracks = this.cracks.filter(c => t - c.t0 < c.life);
      for (const c of this.cracks) {
        const age = t - c.t0, a = Math.min(1, (c.life - age) / 0.8), grow = Math.min(1, age / 0.15), P = this.P(c.k), g = this.ctx;
        for (const pts of c.lines) {
          const n = Math.max(1, Math.round((pts.length - 1) * grow));
          for (let i = 0; i < n; i++) {
            const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
            g.globalAlpha = a * 0.9; this.linePx(x1, y1, x2, y2, '#0c0610', 1);
            if (age < 1.2 && i % 2 === 0) { g.globalAlpha = a * (1 - age / 1.2); this.R(i < 3 ? '#ffffff' : P[0], Math.round(x1), Math.round(y1) - 1, 1, 1); }
          }
        }
      }
      this.ctx.globalAlpha = 1;
    }
    drawRays(t) {
      this.rays = this.rays.filter(r => t - r.t0 < r.dur);
      const g = this.ctx; g.globalCompositeOperation = 'lighter';
      for (const r of this.rays) {
        const p = (t - r.t0) / r.dur, P = this.P(r.k), L = 30 + 190 * Math.min(1, p * 4), n = 12;
        for (let i = 0; i < n; i++) {
          const a = r.seed + i * Math.PI * 2 / n + p * 0.35, w = 0.05 + 0.04 * ((i * 7) % 3) / 2;
          g.globalAlpha = r.a * (1 - p) * (i % 2 ? 0.28 : 0.42); g.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 ? P[1] : P[0];
          g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x + Math.cos(a - w) * L, r.y + Math.sin(a - w) * L * 0.7); g.lineTo(r.x + Math.cos(a + w) * L, r.y + Math.sin(a + w) * L * 0.7); g.closePath(); g.fill();
        }
        g.globalAlpha = r.a * (1 - p) * 0.8; this.disc(r.x, r.y, 10 * (1 - p) + 3, '#ffffff', 7 * (1 - p) + 2);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    drawFocus(t) { // Aufladen: Aura am Angreifer und Speedlines, die auf ihn zulaufen
      const F = this.focus; if (!F || t > F.t1 || !F.f.alive) return;
      const g = this.ctx, P = this.P(F.k), q = Math.min(1, (t - F.t0) / Math.max(0.01, F.t1 - F.t0)), cx = F.f.x, cy = F.f.y - 14;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.3 + 0.25 * q + 0.1 * Math.sin(t * 40); this.disc(cx, F.f.y - 2, 16 + 8 * q, P[1], 8 + 4 * q);
      g.globalAlpha = 0.5; this.ringPx(cx, F.f.y - 2, 26 * (1 - q) + 10, (26 * (1 - q) + 10) * 0.55, P[0], 1);
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 30; i++) {
        const a = Math.random() * Math.PI * 2, R0 = 34 + Math.random() * 24, R1 = R0 + 40 + Math.random() * 110;
        g.globalAlpha = 0.25 + Math.random() * 0.35; this.linePx(cx + Math.cos(a) * R1, cy + Math.sin(a) * R1, cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, i % 3 ? '#ffffff' : P[0], 1);
      }
      g.globalAlpha = 1;
      if (Math.random() < 0.9) for (let i = 0; i < 2; i++) this.part(cx + (Math.random() - 0.5) * 30, F.f.y + 2, (Math.random() - 0.5) * 10, -40 - Math.random() * 40, 0.5, Math.random() < 0.5 ? P[0] : P[1], Math.random() < 0.3 ? 2 : 1, -20);
    }
    bigText(s, x, y, col, sc) { // Pixel-Schrift vergrößert (zwischengespeichert)
      const key = s + '|' + col; let cv = this._bt.get(key);
      if (!cv) { cv = document.createElement('canvas'); cv.width = textW(s) + 2; cv.height = 7; text(cv.getContext('2d'), s, 1, 1, col); this._bt.set(key, cv); }
      this.ctx.drawImage(cv, Math.round(x), Math.round(y), cv.width * sc, cv.height * sc);
      return cv.width * sc;
    }
    drawCutins(now) { // Einblendung quer übers Bild: Kartenbild und Name der Attacke
      this.cutins = this.cutins.filter(c => now - c.t0 < c.dur);
      const g = this.ctx, V = this.view;
      for (const c of this.cutins) {
        const q = (now - c.t0) / c.dur, P = this.P(c.k), inn = Math.min(1, q / 0.12), out = q > 0.82 ? (q - 0.82) / 0.18 : 0;
        const off = (1 - inn) * (1 - inn) * -V.w + out * out * V.w * 1.1, bh = 30, by = Math.round(V.y + V.h * 0.07), bx = V.x + off;
        g.globalAlpha = 0.82; g.fillStyle = '#07040c'; g.fillRect(bx, by, V.w, bh);
        g.globalAlpha = 0.55; g.fillStyle = P[2]; // schräge Streifen, die durchlaufen
        for (let i = -2; i < 14; i++) { const sx = bx + ((i * 18 + now * 0.08) % (V.w + 36)) - 18; g.beginPath(); g.moveTo(sx, by + bh); g.lineTo(sx + 8, by + bh); g.lineTo(sx + 18, by); g.lineTo(sx + 10, by); g.closePath(); g.fill(); }
        g.globalAlpha = 1; g.fillStyle = P[0]; g.fillRect(bx, by - 2, V.w, 2); g.fillRect(bx, by + bh, V.w, 2); g.fillStyle = '#ffffff'; g.fillRect(bx, by - 3, V.w, 1); g.fillRect(bx, by + bh + 2, V.w, 1);
        const im = this.img(c.f), px = bx + 8, py = by + 2;
        g.fillStyle = P[0]; g.fillRect(px - 1, py - 1, 46, bh - 2);
        if (im && im.complete && im.naturalWidth) g.drawImage(im, im.naturalWidth * 0.08, im.naturalHeight * 0.11, im.naturalWidth * 0.84, im.naturalHeight * 0.37, px, py, 44, bh - 4);
        else { g.fillStyle = COL[c.k] || '#888'; g.fillRect(px, py, 44, bh - 4); }
        const sc = textW(c.s) * 2 + 2 > V.w - 64 ? 1 : 2, tx = px + 52, ty = by + Math.round((bh - 7 * sc) / 2);
        this.bigText(c.s, tx + 1, ty + 1, '#000000', sc); this.bigText(c.s, tx, ty, Math.floor(now / 70) % 2 ? P[0] : '#ffffff', sc);
      }
    }
    drawImpactFrame(now) { // 1–2 Bilder Negativ, dann kurz Schwarz-Weiß: der „Impact-Frame“ aus Anime-Kämpfen
      const F = this.impF; if (!F) return; const age = now - F.t0; if (age > 130) { this.impF = null; return; }
      const g = this.ctx, V = this.view;
      if (age < 55) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.fillRect(V.x, V.y, V.w, V.h); }
      else { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(V.x, V.y, V.w, V.h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.85; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + Math.random() * 0.1, R0 = 18 + Math.random() * 20; this.linePx(F.x + Math.cos(a) * R0, F.y + Math.sin(a) * R0, F.x + Math.cos(a) * 300, F.y + Math.sin(a) * 300, '#000000', 2); } }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    drawStamps(now) { // großes „K.O.!“ nach einem Treffer der starken Attacke
      this.stamps = this.stamps.filter(s => now - s.t0 < 1100);
      for (const s of this.stamps) {
        const q = (now - s.t0) / 1100, sc = q < 0.1 ? 4 : 3, w = (textW(s.s) + 2) * sc, x = s.x - w / 2 + (q < 0.15 ? (Math.random() - 0.5) * 4 : 0), y = s.y - 20 - q * 8;
        if (q > 0.8 && Math.floor(now / 60) % 2) continue;
        this.bigText(s.s, x, y, q < 0.08 ? '#ffffff' : s.c, sc);
      }
    }
    castFx(ev) {
      const d = ev.def, t = this.sim.t;
      if (isUlt(d) && !this.opts.idle) this.ultCast(ev);
      else if (d.tier >= 4) this.banners.push({ f: ev.a, s: d.n, t0: t, c: this.P(ev.k)[0], c2: this.P(ev.k)[2] });
      if (d.arch === 'proj') { const P = this.P(ev.k), mx = ev.ax + ev.ux * 10, my = ev.ay - 14 + ev.uy * 8; for (let i = 0; i < 7; i++) this.part(mx, my, ev.ux * (30 + Math.random() * 40) + (Math.random() - 0.5) * 25, ev.uy * (30 + Math.random() * 40) + (Math.random() - 0.5) * 25, 0.18, P[i % 3], 1); this.glows.push({ x: mx, y: my, r: 5, c: P[2], c2: P[0], t0: this.sim.t, dur: 0.15 }); }
      if (d.arch === 'proj') return this.fx.push({ k: ev.k, ax: Math.round(ev.ax), ay: Math.round(ev.ay) - 14, bx: Math.round(ev.bx), by: Math.round(ev.by) - 14, t0: ev.t0, t1: ev.t1, seed: Math.random() * 100 });
      this.casts.push({ ...ev, seed: Math.random() * 100 });
    }
    drawCast(c, t) {
      if (t > c.t1) return;
      const d = c.def, P = this.P(c.k), p = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0 || 1)));
      const A = { x: c.a.x, y: c.a.y - 14 }, bx = c.bx, by = c.by;
      if (d.arch === 'beam') { // Aufladen am Angreifer
        const s = 1 + p * (d.tier >= 4 ? 4 : 2); this.orb(A.x + c.ux * 8, A.y + c.uy * 6, s, P);
        if (d.vis === 'beamIce') { const L = 6 + p * 14, sx = A.x - c.ux * 4, sy = A.y - 8 - p * 4; for (let k = 0; k < L; k++) { const q = k / L; this.R(q > 0.75 ? '#ffffff' : '#9fe7ff', sx + c.ux * k, sy + c.uy * k * 0.6, q > 0.75 ? 1 : 2, 1); } if (Math.random() < 0.5) this.part(sx, sy, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, 0.3, '#ffffff', 1); }
        if (d.vis === 'wave') { for (let i = -6; i <= 6; i++) this.R(i % 2 ? P[1] : P[2], A.x + i, c.a.y + 2 - p * 6 - Math.abs(Math.sin(t * 12 + i)) * 2, 1, 2); }
        return;
      }
      if (d.arch === 'melee' || d.arch === 'chain') { if (!d.dash) this.orb(A.x + c.ux * 6, A.y + c.uy * 4, 1 + p * 1.5, P); return; }
      if (d.arch === 'multi' && d.cloud) { this.marker(bx, by, d.r, P, t, p); this.hailCloud(bx, by, d.r, p, t); return; } // Hagelwolken ziehen auf
      if (d.arch === 'multi') { this.marker(bx, by, d.r, P, t, p); this.orb(A.x, A.y - 10 - p * 6, 1 + p * 3, P); return; }
      switch (d.from) {
        case 'proj': { const x = A.x + (bx - A.x) * p, y = A.y + (by - 14 - A.y) * p - Math.sin(p * Math.PI) * 12; this.orb(x, y, 2 + Math.floor(d.tier / 2), P); break; }
        case 'sky': {
          this.marker(bx, by, d.r, P, t, p);
          if (d.vis === 'thunder') { const w = 6 + p * d.r; this.disc(bx, 22, w, '#2a2440', 6); this.disc(bx - w * 0.4, 20, w * 0.5, '#3a3456', 4); if (Math.random() < 0.1) this.linePx(bx + (Math.random() - 0.5) * w, 26, bx + (Math.random() - 0.5) * w, 34, P[1]); }
          if (d.vis === 'solarFall') this.solarRay(bx, by, 2 + p * 3, 0.25 + 0.5 * p, t, true); // Sonnenlicht bündelt sich
          const q = (t - (c.t1 - 0.45)) / 0.45; if (q > 0 && d.fall) this.drawFall(d.fall, bx, by, q, P, t);
          break;
        }
        case 'ground': if (d.vis === 'glacier') { this.glacierRise(bx, by, d.r || 32, p, t); break; } this.marker(bx, by, d.r || 16, P, t, p); for (let i = 0; i < 3; i++) this.R(P[1], bx + (Math.random() - 0.5) * (d.r || 16) * 1.6, by - Math.random() * 10 * p); break;
        case 'rune': {
          const r = d.r * (0.4 + 0.6 * p), g = this.ctx; g.globalAlpha = 0.5 + 0.5 * p;
          this.ringPx(bx, by, r, r * 0.6, P[2]); this.ringPx(bx, by, r * 0.8, r * 0.48, P[1]);
          for (let i = 0; i < 8; i++) { const a = t * 2 + i * Math.PI / 4, gx = Math.round(bx + r * 0.9 * Math.cos(a)) - 1, gy = Math.round(by + r * 0.54 * Math.sin(a)) - 1; for (let q = 0; q < 9; q++) if (RUNE[i][q] === '1') this.R(P[0], gx + q % 3, gy + ((q / 3) | 0)); }
          g.globalAlpha = 1; break;
        }
        case 'rift': {
          const g = this.ctx; g.globalAlpha = 0.35 * p; this.disc(bx, by, d.r * 1.6 * p + 2, '#8a4dff', (d.r * 1.6 * p + 2) * 0.55); g.globalAlpha = 1;
          for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI * 2 + c.seed, L = d.r * 1.8 * p; let cx = bx, cy = by; for (let k = 0; k < L; k += 1.5) { cx += Math.cos(a0 + Math.sin(k * 0.5 + i) * 0.6) * 1.5; cy += Math.sin(a0 + Math.sin(k * 0.5 + i) * 0.6) * 0.9; this.R('#0a0414', cx, cy, 2, 1); if ((k + i) % 4 < 1) this.R('#b07bff', cx, cy - 1); } }
          if (Math.random() < 0.5) this.part(bx + (Math.random() - 0.5) * d.r * 2, by, 0, -20 - Math.random() * 20, 0.5, Math.random() < 0.5 ? '#8a4dff' : '#2b1240', 1);
          break;
        }
        case 'cloud': { // Wolken ziehen sich zusammen
          const cy = Math.max(12, by - 66), w = d.r * (0.3 + 0.9 * p), g = this.ctx;
          g.globalAlpha = 0.25 * p; this.disc(bx, by, d.r * p, '#0a0820', d.r * p * 0.6); g.globalAlpha = 1;
          for (let i = 0; i < 5; i++) { const ox = Math.cos(i * 1.3 + c.seed) * w * 0.7 * (1.6 - p), oy = Math.sin(i * 2.1) * 3; this.disc(bx + ox, cy + oy, 4 + p * 7, i % 2 ? '#3a3456' : '#2a2440', 3 + p * 3); }
          for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 3, rr = d.r * (1.4 - ((t * 2 + i * 0.17) % 1)); this.R('#8a84a8', bx + Math.cos(a) * rr, cy + Math.sin(a) * 6, 3, 1); }
          if (p > 0.6 && Math.random() < 0.15) this.boltPx(bx + (Math.random() - 0.5) * w, cy - 2, bx + (Math.random() - 0.5) * w, cy + 4, PAL.electric, 1, Math.random() * 99);
          break;
        }
        case 'volcano': { // Boden reißt auf, Kegel wächst heraus
          this.marker(bx, by, d.r, P, t, p);
          for (let i = 0; i < 7; i++) { const a0 = i / 7 * Math.PI * 2 + c.seed, L = 26 * Math.min(1, p * 1.6); let cx = bx, cy = by; for (let k = 0; k < L; k += 1.5) { cx += Math.cos(a0 + Math.sin(k * 0.4 + i) * 0.5) * 1.5; cy += Math.sin(a0 + Math.sin(k * 0.4 + i) * 0.5) * 0.9; this.R((k + i + Math.floor(t * 12)) % 5 < 2 ? '#ffb02e' : '#ff6a1f', cx, cy, 1, 1); } }
          const q = (p - 0.55) / 0.45; if (q > 0) this.drawCone(bx, by, 26 * q, t, q * 0.6);
          if (Math.random() < 0.6) this.part(bx + (Math.random() - 0.5) * 24, by, (Math.random() - 0.5) * 20, -10 - Math.random() * 20, 0.5, Math.random() < 0.5 ? '#8a5a34' : '#5a3a2a', 1, 60);
          this.shakeAmp = Math.max(this.shakeAmp, 1 + p * 1.5); this.shakeUntil = Math.max(this.shakeUntil, t + 0.05); if (d.quake) this.quakeUntil = Math.max(this.quakeUntil, t + 0.05);
          break;
        }
        case 'self':
          this.ringPx(c.a.x, c.a.y - 4, (d.r || 20) * (1 - p) + 4, ((d.r || 20) * (1 - p) + 4) * 0.6, P[1]);
          if (d.vis === 'psyHammer') this.psyHammerPx(c.a.x, c.a.y - 22, -1.9 - p * 0.9, 10 + p * 18, P, t, 1); // Hammer wird hoch über den Kopf gehoben
          if (d.vis === 'bloom') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * 2; this.R(P[1], c.a.x + Math.cos(a) * 8 * p, c.a.y - 14 + Math.sin(a) * 4 * p, 2, 2); }
          break;
        case 'leap': this.marker(bx, by, d.r, P, t, p); break;
        case 'lift': if (c.b && c.b.alive) { const r = 14 + Math.sin(t * 20) * 2; this.ringPx(c.b.x, c.b.y - 14 - p * 12, r, r * 0.7, P[2]); this.ringPx(c.b.x, c.b.y + 2, 10, 4, P[1]); } break;
      }
    }
    // Belebte Kulisse der neuen Arenen
    drawArenaAnim(t) {
      const id = this.sim.arenaId, ctx = this.ctx, def = this.sim.arena;
      for (const hz of def.haz || []) { // Lava blubbert, Sumpf brodelt, Flachwasser kräuselt sich
        if (hz.k === 'spikes') { const up = (Math.sin(t * 2.2) + 1) / 2, hh = 1 + Math.round(up * 3);
          for (let yy = hz.y - hz.ry + 3; yy < hz.y + hz.ry - 1; yy += 4) for (let xx = hz.x - hz.rx + 3; xx < hz.x + hz.rx - 1; xx += 4) { this.R('#9a98a8', xx, yy + 1 - hh, 2, hh); this.R('#e8e8f4', xx, yy + 1 - hh, 1, 1); }
          continue; }
        if (hz.k === 'shallow') { for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1, a = hash(i, Math.floor(t * 0.6 + i / 3)) * Math.PI * 2, rr = 0.5 * hash(i + 7, Math.floor(t * 0.6 + i / 3)); ctx.globalAlpha = 0.7 * (1 - ph); this.ringPx(hz.x + Math.cos(a) * hz.rx * rr, hz.y + Math.sin(a) * hz.ry * rr, 2 + ph * 8, 1 + ph * 3, '#e8ffff'); } ctx.globalAlpha = 1; continue; }
        for (let i = 0; i < 6; i++) { const a = hash(i, Math.floor(t * 2 + i * 0.37)) * Math.PI * 2, rr = Math.sqrt(hash(i + 9, Math.floor(t * 2 + i * 0.37))), x = hz.x + Math.cos(a) * hz.rx * 0.8 * rr, y = hz.y + Math.sin(a) * hz.ry * 0.8 * rr, ph = (t * 2 + i * 0.37) % 1;
          ctx.globalAlpha = 1 - ph; this.disc(x, y - ph * 3, 1 + ph * 2, hz.k === 'lava' ? '#ffe36b' : '#7a9a4a', (1 + ph * 2) * 0.7); }
        ctx.globalAlpha = 1;
        if (hz.k === 'lava' && Math.random() < 0.3) this.part(hz.x + (Math.random() - 0.5) * hz.rx * 1.6, hz.y + (Math.random() - 0.5) * hz.ry, (Math.random() - 0.5) * 6, -16 - Math.random() * 10, 0.9, Math.random() < 0.5 ? '#ff9a3c' : '#ffd04d', 1);
      }
      if (id === 'volcano') { // Glut steigt auf, Gipfel spuckt Funken, Magma pulsiert
        if (Math.random() < 0.3) this.part(Math.random() * W, H, (Math.random() - 0.5) * 8, -30 - Math.random() * 20, 2.5, Math.random() < 0.5 ? '#ff6a1f' : '#ffb02e', 1);
        if (Math.random() < 0.5) this.part(132 + (Math.random() - 0.5) * 6, 20, (Math.random() - 0.5) * 30, -20 - Math.random() * 30, 1.2, Math.random() < 0.5 ? '#ffe36b' : '#ff6a1f', 1, 40);
        ctx.globalAlpha = 0.08 + 0.06 * Math.sin(t * 2.3); this.R('#ff6a1f', 0, 72, W, 20); this.R('#ff6a1f', 0, 270, W, 18); ctx.globalAlpha = 1;
        for (let i = 0; i < 4; i++) { const ph = (t * 0.12 + i / 4) % 1; ctx.globalAlpha = 0.22 * Math.sin(ph * Math.PI); this.disc(132 + ph * 60 + i * 4, 18 - ph * 20, 6 + ph * 10, '#3a2222', 3 + ph * 5); } ctx.globalAlpha = 1;
      }
      if (id === 'temple') { // Wolkenfetzen ziehen unten durch, Vögel, Staub im Licht
        for (let i = 0; i < 5; i++) { const x = ((t * (4 + i * 1.5) + i * 50) % (W + 60)) - 30, y = 236 + i * 10; ctx.globalAlpha = 0.5; this.disc(x, y, 14 + i * 2, '#ffe0c0', 3); ctx.globalAlpha = 1; }
        for (let i = 0; i < 3; i++) { const x = ((t * 14 + i * 80) % (W + 30)) - 15, y = 46 + i * 8 + Math.sin(t * 2 + i) * 3, w = Math.sin(t * 10 + i) > 0; this.R('#3a1a2a', Math.round(x) - 2, Math.round(y) - (w ? 1 : 0), 2, 1); this.R('#3a1a2a', Math.round(x) + 1, Math.round(y) - (w ? 1 : 0), 2, 1); this.R('#3a1a2a', Math.round(x), Math.round(y), 1, 1); }
      }
      const V = this.view;
      if (id === 'bridge') for (let i = 0; i < 3; i++) { const x = ((t * (10 + i * 3) + i * 70) % (V.w + 30)) - 15 + V.x, y = 40 + i * 14 + Math.sin(t * 1.5 + i) * 4, w = Math.sin(t * 9 + i * 2) > 0; this.R('#2a2a3a', Math.round(x) - 3, Math.round(y) - (w ? 2 : 0), 3, 1); this.R('#2a2a3a', Math.round(x) + 1, Math.round(y) - (w ? 2 : 0), 3, 1); this.R('#2a2a3a', Math.round(x), Math.round(y) - 1, 1, 2); }
      if (id === 'graveyard') { // Nebelschwaden und Fledermäuse
        for (let i = 0; i < 4; i++) { const x = ((t * (5 + i * 2) + i * 70) % (W + 80)) - 40, y = 120 + i * 40; ctx.globalAlpha = 0.12; this.disc(x, y, 40, '#b8b4d8', 6); ctx.globalAlpha = 1; }
        for (let i = 0; i < 3; i++) { const x = 108 + Math.sin(t * 0.7 + i * 2) * 90, y = 30 + Math.sin(t * 1.3 + i) * 14 + i * 6, w = Math.sin(t * 16 + i) > 0; this.R('#06040a', Math.round(x) - 3, Math.round(y) - (w ? 1 : -1), 3, 1); this.R('#06040a', Math.round(x) + 1, Math.round(y) - (w ? 1 : -1), 3, 1); this.R('#06040a', Math.round(x), Math.round(y), 1, 2); }
      }
      if (id === 'forest') { // schimmernde Strahlen, Schmetterlinge, fallende Blätter, Pollen
        ctx.globalAlpha = 0.05 + 0.04 * Math.sin(t * 0.8); for (const [x0, w] of [[40, 16], [150, 20]]) for (let y = 0; y < H; y += 2) this.R('#fff6c0', x0 + y * 0.45 + Math.sin(t * 0.5) * 3, y, w, 2); ctx.globalAlpha = 1;
        for (let i = 0; i < 3; i++) { const x = 108 + Math.sin(t * 0.31 + i * 2.2) * 80, y = 130 + Math.sin(t * 0.47 + i * 1.3) * 60 + Math.sin(t * 6 + i) * 2, open = Math.sin(t * 14 + i * 3) > 0, c = ['#ffd84a', '#ff8ad8', '#8ad8ff'][i];
          this.R(c, Math.round(x) - (open ? 2 : 1), Math.round(y) - 1, open ? 2 : 1, 2); this.R(c, Math.round(x) + 1, Math.round(y) - 1, open ? 2 : 1, 2); this.R('#2a1a10', Math.round(x), Math.round(y) - 1, 1, 3); }
        for (let i = 0; i < 6; i++) { const y = (hash(i, 9) * H + t * (9 + i)) % H, x = (hash(i, 8) * W + Math.sin(t * 1.5 + i) * 10) % W; this.R(['#c8a02a', '#d8782a', '#8ab83a'][i % 3], Math.round(x), Math.round(y), 2, 1); }
        for (let i = 0; i < 12; i++) { const x = (hash(i, 5) * W + Math.sin(t * 0.4 + i) * 12) % W, y = 80 + (hash(i, 6) * 200 + Math.sin(t * 0.6 + i * 2) * 8); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + i); this.R('#fff6c0', Math.round(x), Math.round(y), 1, 1); ctx.globalAlpha = 1; }
      }
      if (id === 'graveyard') for (let i = 0; i < 7; i++) { // Glühwürmchen / Irrlichter
        const x = 108 + Math.sin(t * 0.37 + i * 1.9) * 96, y = 150 + Math.sin(t * 0.53 + i * 2.7) * 100, on = Math.sin(t * 3 + i * 2) > 0.2;
        if (on) { ctx.globalAlpha = 0.85; this.R('#8ad8ff', Math.round(x), Math.round(y), 1, 1); ctx.globalAlpha = 0.25; this.disc(x, y, 2, '#8ad8ff', 2); ctx.globalAlpha = 1; } }
      if (id === 'glacier') { // Schneefall mit Wind, Glitzern, Rauch aus der Hütte
        for (let i = 0; i < 46; i++) { const big = i % 5 === 0, sp = big ? 22 : 12 + hash(i, 3) * 8, x = ((hash(i, 1) * W + t * (8 + hash(i, 4) * 6) + Math.sin(t * 1.3 + i) * 5) % (W + 4) + W + 4) % (W + 4) - 2, y = (hash(i, 2) * H + t * sp) % H;
          ctx.globalAlpha = big ? 0.95 : 0.7; this.R('#ffffff', Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1); }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 8; i++) { const ph = (t * 0.7 + hash(i, 6)) % 1, x = Math.round(hash(i, Math.floor(t * 0.7 + hash(i, 6))) * W), y = 90 + Math.round(hash(i + 3, Math.floor(t * 0.7 + hash(i, 6))) * 180); if (ph < 0.3) { this.R('#ffffff', x, y, 1, 1); if (ph < 0.15) { this.R('#e8f8ff', x - 1, y, 3, 1); this.R('#e8f8ff', x, y - 1, 1, 3); } } }
        for (let i = 0; i < 5; i++) { const ph = (t * 0.25 + i / 5) % 1; ctx.globalAlpha = 0.35 * (1 - ph); this.disc(140 + Math.sin(ph * 6 + i) * 3 + ph * 8, 41 - ph * 26, 1.5 + ph * 3, '#e8e8f0', 1 + ph * 2); }
        ctx.globalAlpha = 1;
      }
      if (id === 'temple') for (let i = 0; i < 14; i++) { const x = (hash(i, 4) * W + Math.sin(t * 0.4 + i) * 8) % W, y = H - ((hash(i, 5) * H + t * 5) % (H - 70)); ctx.globalAlpha = 0.5; this.R('#ffd08a', Math.round(x), Math.round(y), 1, 1); ctx.globalAlpha = 1; }
      if (id === 'dungeon') { // Fackeln flackern, Schlüssel glitzern, Ratten huschen
        for (const [x, y] of [[54, 76], [150, 76], [14, 128], [14, 226], [202, 128], [202, 226]]) this.torchAt(x, y, t);
        for (const [x, y] of [[158, 113], [40, 151], [114, 126]]) if (Math.sin(t * 3 + x) > 0.85) { this.R('#ffffff', x, y - 1, 1, 3); this.R('#ffffff', x - 1, y, 3, 1); }
        for (let i = 0; i < 2; i++) { const L = 150, ph = (t * (18 + i * 7) + i * 70) % (L * 2), dir = ph < L ? 1 : -1, px = ph < L ? ph : L * 2 - ph, x = 34 + px, y = i ? 258 : 108, step = Math.floor(t * 14) % 2;
          this.R('#6a6a78', Math.round(x) - 3, y - 3, 7, 3); this.R('#8a8a98', Math.round(x) - 2, y - 4, 4, 1); this.R('#4a4a56', Math.round(x) - 3 + (dir > 0 ? 6 : 0), y - 3, 1, 1); this.R('#e89ab0', Math.round(x) + (dir > 0 ? -6 : 4), y - 2 + step, 3, 1); this.R('#e89ab0', Math.round(x) + (dir > 0 ? 3 : -4), y - 4, 1, 1); }
      }
      if (id === 'route') { // hohes Gras wiegt, Schmetterlinge, Vögel
        for (const g of def.grass) for (let i = 0; i < 26; i++) { const a = hash(i, 31) * Math.PI * 2, rr = Math.sqrt(hash(i, 32)) * 0.85, x = Math.round(g.x + Math.cos(a) * g.rx * rr), y = Math.round(g.y + Math.sin(a) * g.ry * rr), sw = Math.round(Math.sin(t * 2.2 + x * 0.3) * 1);
          this.R('#2a7a2a', x, y - 3, 1, 3); this.R('#58b040', x + sw, y - 5, 1, 2); this.R('#7ad058', x + sw, y - 5, 1, 1); }
        for (let i = 0; i < 2; i++) { const x = 30 + i * 140 + Math.sin(t * 0.7 + i * 3) * 26, y = 130 + i * 80 + Math.sin(t * 1.3 + i) * 14, w = Math.sin(t * 16 + i) > 0, c = i ? '#ffffff' : '#ffd84a'; this.R(c, Math.round(x) - 2, Math.round(y) - (w ? 1 : 0), 2, w ? 2 : 1); this.R(c, Math.round(x) + 1, Math.round(y) - (w ? 1 : 0), 2, w ? 2 : 1); this.R('#2a2a2a', Math.round(x), Math.round(y), 1, 2); }
        for (let i = 0; i < 2; i++) { const x = ((t * (16 + i * 5) + i * 120) % (W + 40)) - 20, y = 20 + i * 22 + Math.sin(t * 2 + i) * 3, w = Math.sin(t * 10 + i) > 0; this.R('#8a5a2a', Math.round(x) - 3, Math.round(y) - (w ? 2 : 0), 3, 1); this.R('#8a5a2a', Math.round(x) + 1, Math.round(y) - (w ? 2 : 0), 3, 1); this.R('#c89a5a', Math.round(x), Math.round(y) - 1, 2, 2); }
      }
      if (id === 'island') { // Wellenglitzern, Brandung am Ufer, Möwen
        const sh = def.edge.p;
        for (let i = 0; i < 34; i++) { const x = (hash(i, 41) * W + t * (4 + hash(i, 42) * 5)) % W, y = 46 + hash(i, 43) * 236; if (inShape(def.edge, x, y)) continue; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i); this.R('#e8f8ff', Math.round(x), Math.round(y), 3, 1); }
        ctx.globalAlpha = 1;
        for (let i = 0; i < sh.length; i++) { const [x0, y0] = sh[i], [x1, y1] = sh[(i + 1) % sh.length], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3), [ccx, ccy] = shapeCenter(def.edge);
          for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, l = Math.hypot(x - ccx, y - ccy) || 1, o = 1.5 + Math.sin(t * 1.6 + (i * n + k) * 0.5) * 1.5; ctx.globalAlpha = 0.85; this.R('#ffffff', Math.round(x + (x - ccx) / l * o), Math.round(y + (y - ccy) / l * o), 2, 1); } }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 2; i++) { const a = t * (0.5 + i * 0.2) + i * 3, x = 108 + Math.cos(a) * (90 - i * 20), y = 70 + i * 16 + Math.sin(a) * 18, w = Math.sin(t * 8 + i) > 0; this.R('#ffffff', Math.round(x) - 3, Math.round(y) - (w ? 2 : 0), 3, 1); this.R('#ffffff', Math.round(x) + 1, Math.round(y) - (w ? 2 : 0), 3, 1); this.R('#9aa8b8', Math.round(x) - 3, Math.round(y) - (w ? 2 : 0), 1, 1); this.R('#ffffff', Math.round(x), Math.round(y) - 1, 1, 2); this.R('#ffb02e', Math.round(x) + 1, Math.round(y) - 1, 1, 1); }
      }
      if (id === 'cave') { // Fledermäuse, Tropfen, Staub im Lichtschacht, Kristalle pulsieren
        for (let i = 0; i < 3; i++) { const x = ((t * (22 + i * 6) + i * 90) % (W + 40)) - 20, y = 40 + i * 30 + Math.sin(t * 3 + i * 2) * 10, w = Math.floor(t * 12 + i) % 2;
          this.R('#5a3a8a', Math.round(x) - 1, Math.round(y), 3, 2); this.R('#8a5ab8', Math.round(x) - (w ? 5 : 4), Math.round(y) - (w ? 2 : -1), 4, 1); this.R('#8a5ab8', Math.round(x) + 2, Math.round(y) - (w ? 2 : -1), 4, 1); this.R('#ff6aa0', Math.round(x), Math.round(y) + 1, 1, 1); }
        for (let i = 0; i < 5; i++) { const x = Math.round(hash(i * 3 + 1, 21) * W), ph = (t * 0.5 + hash(i, 51)) % 1; if (Math.abs(x - 109) < 16) continue; this.R('#8ab8e0', x, Math.round(20 + ph * 150), 1, 2); }
        ctx.globalAlpha = 0.6; for (let i = 0; i < 10; i++) { const x = 108 + Math.sin(t * 0.4 + i * 1.7) * (10 + i * 2), y = (hash(i, 61) * 170 + t * 4) % 175; this.R('#fff4c8', Math.round(x), Math.round(y), 1, 1); } ctx.globalAlpha = 1;
        for (const [x, y, c] of [[12, 128, '#b07aff'], [204, 116, '#7ad0ff'], [198, 246, '#b07aff'], [18, 256, '#7ad0ff'], [160, 64, '#b07aff']]) { ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 2 + x); this.disc(x, y, 9, c, 8); } ctx.globalAlpha = 1;
      }
      if (id === 'bridge') { // Wimpel auf den Pfosten, Blätter im Wind, Funkeln
        const top = 146, cols = ['#e83a3a', '#3a7ae8', '#ffd04d'];
        for (let x = 6 - 36 * 1, k = 0; x < V.x + V.w; x += 72, k++) { const px = x + 1, py = top - 17; this.R('#3a2410', px, py - 8, 1, 9);
          for (let j = 0; j < 9; j++) { const wv = Math.round(Math.sin(t * 6 - j * 0.6 + k) * (j / 4)), hh = Math.max(1, 5 - Math.floor(j / 2)); this.R(cols[k % 3], px + 1 + j, py - 8 + wv, 1, hh); if (j < 2) this.R('#ffffff', px + 1 + j, py - 8 + wv, 1, 1); } }
        for (let i = 0; i < 6; i++) { const x = ((t * (26 + i * 5) + i * 61) % (V.w + 40)) - 20 + V.x, y = 120 + i * 24 + Math.sin(t * 2.2 + i * 2) * 8, r = Math.floor(t * 6 + i) % 2; this.R(i % 2 ? '#6ac84a' : '#c8a43a', Math.round(x), Math.round(y), r ? 2 : 1, r ? 1 : 2); }
        for (let i = 0; i < 8; i++) { const ph = (t * 0.5 + hash(i, 81)) % 1, x = V.x + hash(i, Math.floor(t * 0.5 + hash(i, 81))) * V.w, y = V.y + 10 + hash(i + 3, Math.floor(t * 0.5 + hash(i, 81))) * 120; if (ph > 0.3) continue; ctx.globalAlpha = 1 - ph / 0.3; this.R('#ffffff', Math.round(x), Math.round(y) - 1, 1, 3); this.R('#ffffff', Math.round(x) - 1, Math.round(y), 3, 1); } ctx.globalAlpha = 1;
      }
      if (id === 'bridge') for (let i = 0; i < 7; i++) { const x = ((t * (5 + i * 2) + i * 55) % (V.w + 50)) - 25 + V.x, y = 244 + i * 11; ctx.globalAlpha = 0.75; this.disc(x, y, 12 + i * 2, '#ffffff', 4); this.disc(x + 6, y - 2, 7, '#ffffff', 3); ctx.globalAlpha = 1; }
    }
    // Hindernisse der Arenen (Baum, Basalt, Statue, Säule, Kristall, Laterne, Grabstein): wackeln bei Treffern, Risse ab halber Kraft
    drawObstacle(o, t) {
      const ctx = this.ctx, hit = o.hitT != null && t - o.hitT < 0.15, x = Math.round(o.x) + (hit ? Math.round(Math.sin(t * 80) * 1.5) : 0), y = Math.round(o.y), R = (c, a, b, w = 1, h = 1) => this.R(c, x + a, y + b, w, h);
      this.disc(o.x, o.y + 1, o.r + 3, this.sim.arenaId === 'glacier' ? '#7a90c055' : '#0007', 3); // auf Schnee weicher, bläulicher Schatten
      const k = o.kind;
      if (k === 'tree') { // Laubbaum: Stamm mit Wurzeln, Krone in Schichten, Licht von links oben
        R('#4a2e16', -3, -14, 6, 14); R('#6a4424', -3, -14, 2, 14); R('#2a1a0c', 2, -14, 1, 14); R('#4a2e16', -5, -2, 2, 2); R('#4a2e16', 3, -2, 3, 2); R('#2a1a0c', -1, -9, 1, 2);
        for (const [cx, cy, r, c] of [[0, -22, 12, '#1a4a18'], [-7, -19, 8, '#1f5a1c'], [7, -20, 8, '#1f5a1c'], [-3, -27, 9, '#2a6e24'], [4, -26, 8, '#2a6e24'], [-4, -30, 6, '#3a8a2e'], [1, -33, 4, '#4aa03a'], [-6, -29, 3, '#5ab446']]) this.disc(x + cx, y + cy, r, c, r * 0.8);
        R('#74c856', -6, -32, 2, 1); R('#74c856', -2, -35, 2, 1); R('#d83a3a', 5, -24, 1, 1); R('#d83a3a', -8, -21, 1, 1); }
      else if (k === 'basalt') { // Basaltsäule mit glühenden Adern
        R('#1a1416', -7, -24, 14, 24); R('#3a3134', -6, -24, 4, 24); R('#2a2224', -2, -24, 4, 24); R('#141012', 4, -24, 3, 24); R('#4a3f42', -7, -27, 14, 3); R('#5a4e50', -6, -27, 6, 1);
        const gl = 0.6 + 0.4 * Math.sin(t * 3 + o.x); this.ctx.globalAlpha = gl; R('#ff6a1f', 1, -18, 1, 6); R('#ff6a1f', 2, -13, 1, 4); R('#ffb02e', 1, -16, 1, 2); R('#ff6a1f', -4, -9, 1, 5); this.ctx.globalAlpha = 1; }
      else if (k === 'statue') { // Wächterstatue mit Speer auf Sockel, Gold-Akzenten
        R('#8a7a5a', -8, -6, 16, 6); R('#b8a07a', -8, -7, 16, 1); R('#ffd04d', -8, -4, 16, 1);
        R('#c8b89a', -4, -24, 8, 18); R('#e0d4b8', -4, -24, 2, 18); R('#9a8a6a', 3, -24, 1, 18); R('#b8a888', -5, -14, 10, 2);
        this.disc(x, y - 27, 3, '#c8b89a', 3); R('#ffd04d', -3, -31, 6, 1); R('#5a4a3a', 6, -34, 1, 28); R('#ffd04d', 5, -36, 3, 2); R('#e0d4b8', -6, -21, 2, 6); R('#3a8a3a', -3, -2, 2, 1); }
      else if (k === 'pillar') { // Säule mit Kannelierung, abgebrochener Kopf, Efeu
        R('#9a8460', -7, -3, 14, 3); R('#b89a6a', -5, -28, 10, 25); for (let i = -4; i <= 4; i += 2) R('#d8c08a', i, -28, 1, 25); R('#8a7048', 4, -28, 1, 25);
        R('#c8aa78', -6, -31, 12, 3); R('#c8aa78', -6, -33, 5, 2); R('#4a8a3a', -5, -20, 2, 3); R('#4a8a3a', -4, -15, 2, 4); R('#5aa04a', -3, -10, 2, 3); }
      else if (k === 'crystal') { const g = this.ctx.globalAlpha; this.ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 3); this.disc(x, y - 10, 10, '#9fe7ff', 10); this.ctx.globalAlpha = g;
        for (const [a, b2, w, hh] of [[-7, -9, 3, 9], [-3, -20, 5, 20], [3, -14, 4, 14], [-1, -6, 3, 6]]) { R('#7ccbf0', a, b2, w, hh); R('#e6f8ff', a, b2, 1, hh); R('#2a7ab0', a + w - 1, b2 + 1, 1, hh - 1); R('#ffffff', a + (w >> 1), b2, 1, 1); }
        if (Math.floor(t * 2) % 3 === 0) R('#ffffff', 1, -19, 1, 1); }
      else if (k === 'pine') { R('#4a2e1e', -1, -4, 3, 4); for (let j = 0; j < 22; j++) { const w = Math.round((j % 6) * 0.9 + j * 0.28); R(j % 6 < 2 ? '#f4f8ff' : (j % 2 ? '#1f4a3e' : '#2a5a48'), -w, -26 + j, w * 2 + 1, 1); } R('#ffffff', 0, -27, 1, 1); R('#ffffff', -1, -26, 3, 1); }
      else if (k === 'snowman') { this.disc(x, y - 5, 7, '#dfe8f4', 6); this.disc(x - 1, y - 6, 6, '#ffffff', 5); this.disc(x, y - 15, 5, '#dfe8f4', 5); this.disc(x - 1, y - 16, 4, '#ffffff', 4); this.disc(x, y - 23, 4, '#ffffff', 4);
        R('#1a1a24', -2, -24, 1, 1); R('#1a1a24', 1, -24, 1, 1); R('#ff8a2a', 0, -23, 3, 1); R('#c83a3a', -4, -19, 9, 2); R('#c83a3a', 2, -17, 2, 3); R('#1a1a24', 0, -15, 1, 1); R('#1a1a24', 0, -12, 1, 1);
        R('#5a3a24', -9, -17, 4, 1); R('#5a3a24', 6, -16, 4, 1); R('#1a1a24', -4, -29, 8, 1); R('#1a1a24', -3, -33, 6, 4); }
      else if (k === 'lantern') { // Holzpfosten mit Papierlaterne und Wimpel
        R('#4a2e18', -1, -26, 3, 26); R('#6a4424', -1, -26, 1, 26); R('#4a2e18', 0, -27, 7, 2); R('#2a1a0c', 5, -25, 1, 2);
        const sw = Math.round(Math.sin(t * 2 + o.x) * 1); R('#c83a3a', 3 + sw, -23, 5, 8); R('#ff6a5a', 3 + sw, -23, 2, 8); R('#ffd04d', 4 + sw, -21, 3, 4); R('#2a1a0c', 3 + sw, -24, 5, 1); R('#2a1a0c', 3 + sw, -15, 5, 1);
        const g = this.ctx.globalAlpha; this.ctx.globalAlpha = 0.22 + 0.1 * Math.sin(t * 4); this.disc(x + 5 + sw, y - 19, 8, '#ffd04d', 7); this.ctx.globalAlpha = g;
        R('#3a7ae8', -1, -26 + 0, 1, 1); for (let i = 0; i < 4; i++) R(i % 2 ? '#ffd04d' : '#3a7ae8', -2 - i, -25 + Math.round(Math.sin(t * 6 + i) * 0.8), 1, 2); }
      else if (k === 'grave') { // verwitterter Grabstein: Kreuz oder Rundbogen, Moos, Kerze
        const cross = o.x % 2 < 1;
        if (cross) { R('#5a5a68', -2, -22, 4, 22); R('#5a5a68', -7, -17, 14, 4); R('#7a7a88', -2, -22, 1, 22); R('#7a7a88', -7, -17, 14, 1); R('#3a3a46', 1, -22, 1, 22); }
        else { R('#4a4a56', -6, -14, 12, 14); this.disc(x, y - 14, 6, '#4a4a56', 4); R('#6a6a78', -6, -14, 2, 14); R('#2a2a34', -3, -11, 6, 1); R('#2a2a34', -3, -8, 6, 1); R('#2a2a34', -2, -5, 4, 1); }
        R('#3a6a2a', -6, -2, 4, 2); R('#4a7a32', 3, -3, 3, 3); R('#3a6a2a', cross ? -2 : -6, -7, 2, 2);
        R('#e8e0c8', 6, -4, 2, 4); R('#ffd46a', 6 + Math.round(Math.sin(t * 9)), -6, 2, 2); const g = this.ctx.globalAlpha; this.ctx.globalAlpha = 0.2; this.disc(x + 7, y - 5, 4, '#ffd46a', 3); this.ctx.globalAlpha = g; }
      else if (k === 'bush') { // kleiner Baum wie zum Zerschneiden
        R('#5a3a1e', -1, -4, 3, 4); this.disc(x, y - 10, 8, '#164a1a', 7); this.disc(x, y - 10, 7, '#1e5a22', 6); this.disc(x - 1, y - 11, 6, '#2a7a2c', 5); this.disc(x - 2, y - 13, 3, '#4aa03a', 2);
        for (let i = -6; i <= 6; i += 3) R('#164a1a', i, -18 - (Math.abs(i) % 2), 1, 2); R('#7ad058', -4, -15, 2, 1); R('#7ad058', -1, -17, 2, 1); }
      else if (k === 'sign') { // Holzschild am Weg
        R('#3a2410', -1, -12, 3, 12); R('#5a3a1e', -1, -12, 1, 12); R('#2a1a0c', -8, -21, 16, 11); R('#c89858', -7, -20, 14, 9); R('#e0b878', -7, -20, 14, 1); R('#6a4424', -5, -17, 10, 1); R('#6a4424', -5, -14, 7, 1); R('#2a1a0c', -7, -12, 14, 1); }
      else if (k === 'palm') { // Palme mit Kokosnüssen, Wedel wiegen im Wind
        const dir = o.x < 108 ? 1 : -1; let tx = 0;
        for (let j = 0; j < 24; j++) { tx = Math.round(Math.sin(j / 24 * 1.3) * 5 * dir); R(j % 3 === 0 ? '#7a5a30' : '#a8844a', tx - 1, -j - 1, 3, 1); R('#c8a468', tx - 1, -j - 1, 1, 1); }
        const sw = Math.sin(t * 1.8 + o.x) * 0.15;
        for (const a0 of [-2.9, -2.3, -1.6, -0.9, -0.25]) for (let q = 0; q < 13; q++) { const a = a0 + sw, px = tx + Math.cos(a) * q, py = -25 + Math.sin(a) * q * 0.55 + q * q * 0.045; R(q % 2 ? '#2a8a32' : '#3aa83a', px, py, 1, 2); if (q > 3 && q % 2) R('#1e6a26', px, py + 2, 1, 1); }
        R('#5a3a1e', tx - 2, -24, 2, 2); R('#6a4a2a', tx + 1, -23, 2, 2); }
      else if (k === 'rock') { this.disc(x, y - 5, 8, '#4a4a54', 6); this.disc(x - 1, y - 6, 7, '#6a6a76', 5); this.disc(x - 2, y - 8, 4, '#8a8a96', 3); R('#a8a8b4', -4, -11, 2, 1); R('#3a3a44', 2, -4, 4, 1); R('#3a3a44', 4, -7, 1, 2); }
      else if (k === 'boulder') { // schwerer Felsbrocken
        this.disc(x, y - 8, 10, '#2a221c', 9); this.disc(x, y - 8, 9, '#4a3e36', 8); this.disc(x - 1, y - 9, 8, '#6a5a4c', 7); this.disc(x - 3, y - 11, 4, '#8a7864', 3);
        R('#a8967e', -6, -15, 2, 1); R('#a8967e', -4, -16, 2, 1); R('#2a221c', 3, -12, 1, 3); R('#2a221c', 4, -9, 1, 2); R('#2a221c', 2, -6, 2, 1); R('#2a221c', -5, -4, 3, 1); }
      else if (k === 'chest') { // Holztruhe mit Goldbeschlägen
        R('#2a1a0c', -8, -13, 16, 13); R('#8a5a2a', -7, -8, 14, 7); R('#a86a32', -7, -12, 14, 4); R('#c8844a', -7, -12, 14, 1); R('#5a3a1a', -7, -8, 14, 1);
        R('#c8a040', -5, -12, 2, 11); R('#c8a040', 3, -12, 2, 11); R('#ffd04d', -1, -9, 2, 3); R('#8a6a1a', -1, -7, 2, 1); }
      else if (k === 'barrel') { this.disc(x, y - 6, 6, '#3a2410', 7); R('#7a4e26', -5, -12, 10, 12); R('#8a5a2e', -3, -12, 2, 12); R('#5a5662', -5, -10, 10, 1); R('#5a5662', -5, -3, 10, 1); R('#a86a32', -4, -13, 8, 2); }
      if (o.hp < o.maxHp * 0.5) { const c = k === 'crystal' ? '#ffffff' : '#140c0c'; R(c, -2, -10, 1, 3); R(c, -1, -8, 1, 1); R(c, 1, -14, 1, 3); R(c, 2, -12, 1, 2); } // Risse
      if (hit) { const g = this.ctx.globalAlpha; this.ctx.globalAlpha = 0.5; R('#ffffff', -o.r, -18, o.r * 2, 18); this.ctx.globalAlpha = g; }
    }
    drawRock(o, t) {
      if (o.obst && o.grow && t - o.t0 < 0.6) { // wächst aus dem Boden
        const q = Math.max(0.05, (t - o.t0) / 0.6), e = 1 - (1 - q) * (1 - q), g = this.ctx;
        g.save(); g.translate(o.x, o.y); g.scale(0.5 + 0.5 * e, e); g.translate(-o.x, -o.y); this.drawObstacle(o, t); g.restore();
        if (Math.random() < 0.4) this.part(o.x + (Math.random() - 0.5) * 12, o.y, (Math.random() - 0.5) * 20, -10 - Math.random() * 15, 0.4, '#8a6a42', 1, 80);
        return;
      }
      if (o.obst) return this.drawObstacle(o, t);
      if (o.kind === 'volcano') return this.drawVolcano(o, t);
      const drop = Math.min(1, (t - o.t0) / 0.12), left = o.until - t, x = Math.round(o.x), y = Math.round(o.y);
      if (left < 0.4 && Math.floor(t * 16) % 2) return; // blinkt kurz vor dem Zerfallen
      this.disc(x, y + 1, 14, '#0007', 4);
      this.sprite(BOULDER, x - 14 + (left < 0.4 ? Math.round(Math.sin(t * 60)) : 0), y - 17 - (1 - drop) * 20, BCOL, 2);
    }
    // Vulkankegel: h = Höhe (0…26), heat = Glut im Krater (0…1)
    drawCone(x, y, h, t, heat) {
      x = Math.round(x); y = Math.round(y); if (h < 1) return;
      this.disc(x, y + 1, 19, '#0008', 5);
      for (let j = 0; j < h; j++) {
        const w = Math.round(18 * (1 - (j / 26) * 0.74)), yy = y - j;
        this.R('#2a160e', x - w - 1, yy, w * 2 + 3, 1);
        this.R('#5a3424', x - w, yy, w * 2 + 1, 1);
        this.R('#7a4a30', x - w, yy, Math.max(1, Math.round(w * 0.55)), 1); // Licht von links
        this.R('#3e2418', x + Math.round(w * 0.45), yy, Math.round(w * 0.55) + 1, 1);
        if ((j * 7 + x) % 5 === 0) this.R('#2a160e', x - w + ((j * 13) % (w * 2 + 1)), yy, 2, 1); // Gestein
      }
      const top = y - h, cw = Math.round(18 * (1 - (h / 26) * 0.74));
      if (heat > 0) {
        for (let s = 0; s < 3; s++) { // Lavaströme laufen die Flanken hinunter
          const off = (s - 1) * cw * 0.7, len = Math.min(h, (h * 0.9) * Math.min(1, heat * 1.4));
          for (let k = 0; k < len; k++) { const wobble = Math.round(Math.sin((k + s * 5) * 0.5) * 1.2), xx = x + off + off * k / 26 * 0.9 + wobble, flick = (k + Math.floor(t * 14) + s * 3) % 6;
            this.R(flick < 2 ? '#ffb02e' : flick < 4 ? '#ff6a1f' : '#a8240f', xx, top + k, 2, 1); }
        }
        this.R('#a8240f', x - cw, top - 1, cw * 2 + 1, 2); this.R('#ff6a1f', x - cw + 1, top - 1, cw * 2 - 1, 1);
        if (heat > 0.5) this.R('#fff36b', x - Math.max(1, cw - 2), top - 1, Math.max(2, cw * 2 - 3), 1);
      }
    }
    drawVolcano(o, t) {
      const age = t - o.t0, left = o.until - t, h = 26 * Math.min(1, left / 0.5), heat = Math.min(1, left / 1.2);
      const sx = left < 0.5 ? Math.round(Math.sin(t * 60)) : 0;
      this.drawCone(o.x + sx, o.y, h, t, heat);
      const top = o.y - h - 2;
      if (heat > 0.2 && Math.random() < 0.5) this.part(o.x + (Math.random() - 0.5) * 6, top, (Math.random() - 0.5) * 30, -40 - Math.random() * 50, 0.6, ['#ffb02e', '#ff6a1f', '#fff36b'][Math.floor(Math.random() * 3)], 1, 120);
      if (Math.random() < 0.35) this.part(o.x + (Math.random() - 0.5) * 8, top - 2, (Math.random() - 0.5) * 8, -14 - Math.random() * 10, 1.4, Math.random() < 0.5 ? '#4a4048' : '#6a6070', 2, -4); // Rauch
      if (age < 0.25) { const g = this.ctx; g.globalAlpha = 0.6 * (1 - age / 0.25); this.disc(o.x, top, 10, '#fff36b', 6); g.globalAlpha = 1; }
    }
    drawLavaBomb(d, q, t) {
      const H = 44 + (d.x % 7) * 2, x = d.sx + (d.x - d.sx) * q, y = d.sy + (d.y - d.sy) * q - Math.sin(q * Math.PI) * H;
      const sh = 1 + q * 4; this.disc(d.x, d.y + 1, sh, '#0006', sh * 0.45);
      for (let i = 4; i >= 1; i--) { const qq = Math.max(0, q - i * 0.05), tx = d.sx + (d.x - d.sx) * qq, ty = d.sy + (d.y - d.sy) * qq - Math.sin(qq * Math.PI) * H; this.R(i > 2 ? '#4a4048' : '#a8240f', tx - 1, ty - 1, 2, 2); }
      this.disc(x, y, 3, '#3a1a10'); this.disc(x, y, 2, '#ff6a1f'); this.R('#fff36b', x - 1, y - 1, 2, 1);
    }
    stormBolt(ev) {
      const t = this.sim.t, P = this.P('electric'), z = ev.z, cy = Math.max(12, z.y - 66);
      z.flick = t;
      this.strikes.push({ vis: 'stormBolt', k: 'electric', x: ev.x, y: ev.y, cy, cx: ev.x + (Math.random() - 0.5) * z.r, t0: t, dur: 0.3, seed: Math.random() * 1000 });
      this.decal('electric', ev.x, ev.y, 6, 3.5);
      this.glows.push({ x: ev.x, y: ev.y - 6, r: 10, c: P[2], c2: P[0], t0: t, dur: 0.22 });
      this.burst(ev.x, ev.y - 3, 7, [P[0], P[1], '#ffffff'], 60, 0.25);
      this.shakeAmp = Math.max(this.shakeAmp, 1.5); this.shakeUntil = Math.max(this.shakeUntil, t + 0.08); if (z.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + 0.08);
      if (Math.random() < 0.12) { this.flashUntil = t + 0.05; this.flashCol = '#e8e4ff'; }
    }
    // Schräger Sonnenstrahl vom Himmel auf (x, y): hw = halbe Breite am Boden, a = Deckkraft; thin: nur Zielstrahl
    solarRay(x, y, hw, a, t, thin) {
      const g = this.ctx, ga = g.globalAlpha, sx = x + 48, sy = y - 230;
      for (let yy = Math.max(sy, -10); yy <= y; yy++) {
        const f = (yy - sy) / (y - sy), cx = Math.round(sx + (x - sx) * f), w = hw * (0.75 + 0.25 * f) * (1 + 0.06 * Math.sin(t * 40 + yy * 0.3));
        if (!thin) { g.globalAlpha = ga * a * 0.35; this.R('#fff3a0', Math.round(cx - w * 1.5), yy, Math.max(1, Math.round(w * 3)), 1); }
        g.globalAlpha = ga * a * 0.85; this.R('#ffd84a', Math.round(cx - w), yy, Math.max(1, Math.round(w * 2)), 1);
        g.globalAlpha = ga * a; this.R('#ffffff', Math.round(cx - w * 0.45), yy, Math.max(1, Math.round(w * 0.9)), 1);
      }
      g.globalAlpha = ga;
    }
    // Krähe aus Pixeln: dir 1 = Blick nach rechts, flap = Flügelphase, s = Größe (1 oder 2)
    crowPx(x, y, dir, flap, s = 1) {
      x = Math.round(x); y = Math.round(y);
      const R = (c, a, b, w = 1, h = 1) => this.R(c, dir > 0 ? x + a * s : x - (a + w) * s + s, y + b * s, w * s, h * s), up = Math.sin(flap) > 0;
      R('#150820', -3, -1, 6, 3); R('#150820', -5, 0, 2, 1); R('#150820', -6, 1, 2, 1); // Rumpf und Schwanz
      R('#150820', 2, -3, 3, 3); R('#ff4d4d', 3, -2); R('#ffb030', 5, -2, 2, 1); // Kopf, rotes Auge, Schnabel
      if (up) { R('#2b1240', -2, -4, 4, 1); R('#2b1240', -3, -6, 3, 2); R('#150820', -4, -7, 2, 1); } // Flügel oben
      else { R('#2b1240', -2, 2, 4, 1); R('#2b1240', -3, 3, 3, 2); R('#150820', -4, 5, 2, 1); } // Flügel unten
      R('#3a2a50', -1, 0, 2, 1); // Glanz
    }
    // Graue Hagelwolke über dem Feld (a: Deckkraft 0–1), wabert leicht
    hailCloud(x, y, r, a, t) {
      if (a <= 0) return;
      const g = this.ctx, ga = g.globalAlpha, cy = y - 64, w = r * 1.05;
      g.globalAlpha = ga * 0.25 * a; this.disc(x, y, r, '#1a2a44', r * 0.6); // Schatten am Boden
      g.globalAlpha = ga * 0.92 * a;
      for (let i = 0; i < 7; i++) { const q = i / 6 - 0.5, px = x + q * w * 1.7 + Math.sin(t * 1.3 + i) * 2, rr = w * (0.32 + 0.12 * Math.cos(i * 1.9)); this.disc(px, cy - Math.abs(Math.sin(i * 2.3)) * 4, rr, '#5a6478', rr * 0.55); }
      for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5, px = x + q * w * 1.3 + Math.sin(t * 1.7 + i * 2) * 2, rr = w * 0.26; this.disc(px, cy - 6, rr, '#8a94a8', rr * 0.5); this.disc(px - rr * 0.3, cy - 8, rr * 0.5, '#b8c2d4', rr * 0.25); }
      g.globalAlpha = ga;
    }
    drawFall(kind, x, y, q, P, t) {
      if (kind === 'hail') { // Hagelkorn fällt fast senkrecht aus der Wolke
        const hx = x - 6 * (1 - q), hy = y - 58 * (1 - q), sh = 1 + q * 3;
        this.disc(x, y + 1, sh, '#0005', sh * 0.4);
        for (let i = 1; i < 4; i++) this.R('#d4f6ff', hx - i * 0.6, hy - i * 3, 1, 2);
        this.R('#3a8ab8', hx - 2, hy - 1, 4, 4); this.R('#9fe7ff', hx - 1, hy - 1, 3, 3); this.R('#ffffff', hx - 1, hy - 1, 1, 1);
        return;
      }
      const fx = x - 50 * (1 - q), fy = y - 190 * (1 - q), sh = 2 + q * 8;
      this.disc(x, y + 1, sh, '#0006', sh * 0.4);
      switch (kind) {
        case 'meteor': case 'comet': { // v146: glühender Brocken mit langem, leuchtendem Schweif und Funken
          const C = kind === 'comet' ? PAL.dragon : P, g = this.ctx, dx = 50 / 190 * 2 * 3.5 / 7;
          g.globalCompositeOperation = 'lighter';
          for (let i = 14; i >= 1; i--) { g.globalAlpha = 0.9 * (1 - i / 15); this.disc(fx - i * 3.5 * dx * 2, fy - i * 5, Math.max(1, 6 - i * 0.38), i > 9 ? C[3] : i > 4 ? (kind === 'comet' && i % 2 ? '#8a4dff' : C[2]) : C[1]); }
          g.globalAlpha = 0.5; this.disc(fx, fy, 9, C[1], 7); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
          this.orb(fx, fy, 4, C); this.disc(fx - 1, fy - 1, 2, '#ffffff');
          if (Math.random() < 0.6) this.part(fx + (Math.random() - 0.5) * 6, fy - 4, (Math.random() - 0.5) * 30, -10 - Math.random() * 20, 0.35, Math.random() < 0.5 ? C[0] : '#ffffff', 1, 40);
          break;
        }
        case 'rock': { const s = Math.floor(t * 16) % 2, ry = y - 6 - 190 * (1 - q); this.disc(x, ry, 6, '#3a2418'); this.disc(x - s, ry - 1, 5, '#8a5a34'); this.disc(x - 1 - s, ry - 2, 2, '#b07a4a'); this.R('#4a3020', x + 1, ry + 1, 3, 1); break; }
        case 'sword': { const sy = y - 190 * (1 - q) - 22; this.sprite(SWORD, x - 5, sy, { a: '#ffffff', b: '#c8d0e0', c: '#6a7088', d: '#ffd23f', e: '#7a4a20' }, 2); break; }
        case 'star': { // v146: größerer Stern mit Glitzerschweif und Lichthof
          const sy = y - 190 * (1 - q), g = this.ctx;
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; this.disc(x, sy, 7, P[1], 6); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
          for (let i = 1; i < 9; i++) { if ((i + Math.floor(t * 20)) % 3 === 0) continue; this.R(i < 4 ? '#ffffff' : P[1], x + Math.round(Math.sin(i + t * 10)), sy - i * 4, i < 3 ? 2 : 1, i < 3 ? 2 : 1); }
          this.sprite(STAR5, x - 5, sy - 5, { a: '#ffffff', b: P[2] }, 2);
          break;
        }
        case 'hammer': { const sy = y - 22 - 200 * (1 - q); this.sprite(HAMMER, x - 18, sy, { a: '#e8ecf4', b: '#aab2c4', c: '#5a6074', d: '#7a4a20', e: '#ffd23f' }, 2); break; }
        case 'moon': { const sy = 20 + (y - 60) * q * 0.3; this.disc(x, sy, 7, '#fff6c8'); this.disc(x + 3, sy - 2, 6, '#0a0a22'); break; }
        case 'claw': { this.ringPx(x, y, 6, 3, P[1]); break; }
        case 'boulder': { const sy = y - 17 - 200 * (1 - q); this.sprite(BOULDER, x - 14, sy, BCOL, 2); for (let i = 1; i < 4; i++) this.R('#8a7a6a', x - 6 + i * 3, sy - i * 6); break; }
        case 'phoenix': { // Feuervogel stürzt im Sturzflug herab
          const fx = x - 70 * (1 - q), fy = y - 14 - 180 * (1 - q);
          for (let i = 1; i < 7; i++) this.disc(fx - i * 4 * 70 / 180 * 2.2, fy - i * 9, Math.max(1, 4 - i * 0.5), i % 2 ? '#ff6a1f' : '#ffb02e');
          this.sprite(PHOENIX, fx - 9, fy - 7, { a: '#a8240f', b: '#ff6a1f', c: '#ffb02e', d: '#fff36b' }, 2);
          break;
        }
        case 'log': { // Baumstamm als Holzhammer
          const sy = y - 30 - 200 * (1 - q), w = 26, h = 12;
          this.R('#3a2418', x - w / 2 - 1, sy - 1, w + 2, h + 2); this.R('#7a4a26', x - w / 2, sy, w, h); this.R('#a8723e', x - w / 2, sy + 2, w, 2); this.R('#5a3418', x - w / 2, sy + h - 3, w, 2);
          this.disc(x + w / 2, sy + h / 2, 4, '#c89a60', 6); this.ringPx(x + w / 2, sy + h / 2, 2, 3, '#7a4a26'); this.R('#2e9b3c', x - 6, sy - 3, 4, 3); this.R('#4ccf4c', x - 5, sy - 4, 2, 2);
          break;
        }
        case 'pillar': { // Betonpfeiler
          const sy = y - 44 - 200 * (1 - q);
          this.R('#4a4652', x - 7, sy - 1, 14, 46); this.R('#8a8694', x - 6, sy, 12, 44); this.R('#b4b0bc', x - 6, sy, 3, 44);
          for (let k = 6; k < 44; k += 9) this.R('#6a6674', x - 6, sy + k, 12, 1);
          this.R('#c87a3a', x - 3, sy + 40, 2, 4); this.R('#c87a3a', x + 2, sy + 40, 2, 4);
          break;
        }
        case 'crow': { // Krähe stößt im Bogen aus dem Schwarm herab, Krallen voran
          const side = (Math.round(x) % 2) ? 1 : -1, e = 1 - q, cx = x - side * 46 * e, cy = y - 8 - 50 * e * e - Math.sin(q * Math.PI) * 6;
          this.crowPx(cx, cy, side, t * 22 + x, 2);
          if (q > 0.75) { this.R('#ffb030', cx - 2, cy + 6, 1, 2); this.R('#ffb030', cx + 2, cy + 6, 1, 2); } // Krallen ausgefahren
          break;
        }
        case 'candy': { const sy = y - 160 * (1 - q); this.sprite(CANDY, x - 9, sy - 5, { a: '#ffc2e8', b: '#ff8fd0', c: '#ffffff' }, 2); break; }
        case 'dragonDive': { // geflügelter Drache im Sturzflug
          const fx = x - 60 * (1 - q), fy = y - 16 - 190 * (1 - q);
          for (let i = 1; i < 6; i++) this.R(i % 2 ? '#8a4dff' : '#ff9a3c', fx - i * 5, fy - i * 9, 2, 2);
          this.disc(fx, fy, 5, '#3a1a7a', 4); this.disc(fx, fy, 4, '#ff9a3c', 3);
          const wf = Math.sin(t * 30) * 3; this.linePx(fx - 3, fy - 2, fx - 14, fy - 9 + wf, '#8a4dff', 2); this.linePx(fx + 3, fy - 2, fx + 14, fy - 9 + wf, '#8a4dff', 2); this.R('#ffd27a', fx - 1, fy + 3, 3, 3);
          break;
        }
        case 'spear': { // riesiger Eisspeer stürzt senkrecht herab
          const tip = y - 210 * (1 - q) - 2, L = 46;
          for (let k = 0; k < L; k++) { const yy = tip - k, w = k < 8 ? 1 + k * 0.6 : k > L - 6 ? 2 : 5; this.R('#3a8ab8', x - w, yy, 1, 1); this.R('#3a8ab8', x + w, yy, 1, 1); this.R(k < 8 ? '#ffffff' : '#9fe7ff', x - w + 1, yy, Math.max(1, w * 2 - 1), 1); this.R('#ffffff', x - 1, yy, 1, 1); }
          for (let i = 0; i < 3; i++) this.R('#d4f6ff', x + (Math.random() - 0.5) * 10, tip - L - Math.random() * 20, 1, 2);
          break;
        }
        case 'bolt': { if (q > 0.6) { const g = this.ctx; g.globalAlpha = 0.6; this.boltPx(x + 4, 0, x, y - 4, P, 1, x); g.globalAlpha = 1; } break; }
      }
    }
    strikeFx(ev) {
      const t = this.sim.t, P = this.P(ev.k), x = ev.x, y = ev.y, r = ev.r || 12;
      const DUR = { fortress: 1.0, blazeBig: 0.9, blazeSmall: 0.6, crowPeck: 0.45, soulChain: 1.35, soulSnap: 0.5, solarFall: 0.75, glacier: 1.4, levitate: 0.8, erupt: 0.9, rift: 1.2, dashLine: 0.35, boom: 0.55, nova: 0.7, tsunami: 0.8, thunder: 0.4, bolt: 0.25, mindRing: 0.5, sound: 0.5, darkPulse: 0.55, slam: 0.45, pillar: 0.7, quake: 0.7, dust: 0.45, gigaPunch: 0.65, hands: 0.8, claws: 0.4, sparks: 0.5, hammerHit: 0.7, glitter: 0.7, moonbeam: 0.7, leafStorm: 0.7, vineWhip: 0.35, punch: 0.4, swing: 0.3, triSlash: 0.4, tackle: 0.35, beamFlame: 0.45, beamBubble: 0.5, beamSolar: 0.55, beamHyper: 0.55, wave: 0.55, chain: 0.32, beamIce: 0.6, shatter: 1.0, fireDash: 0.5, phantomDash: 0.55, ramDash: 0.5, tentacles: 1.1, bloom: 0.8, psyHammer: 0.75, fangs: 0.35, spinKick: 0.45, bigSlash: 0.4, tailSweep: 0.5, ribbons: 0.6 };
      const s = { ...ev, t0: t, dur: DUR[ev.vis] || 0.5, seed: Math.random() * 1000 };
      this.strikes.push(s);
      if (ev.shake) this.shakeUntil = Math.max(this.shakeUntil, t + ev.shake);
      if (ev.def && ev.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + Math.max(0.45, ev.shake || 0));
      const tier = ev.def ? ev.def.tier : 2;
      if (!['shieldUp', 'chain', 'soulChain'].includes(ev.vis)) {
        if (ev.vis && ev.vis.startsWith('beam') || ['wave', 'dashLine', 'fireDash', 'phantomDash', 'ramDash', 'ribbons'].includes(ev.vis)) { // Linie: Spuren entlang des Strahls
          const L = Math.hypot(ev.x2 - ev.x, ev.y2 - ev.y); for (let q = 14; q < L; q += 14) this.decal(ev.k, ev.x + ev.ux * q, ev.y + ev.uy * q, Math.max(4, (ev.w || 8) * 0.6), 3 + tier);
          this.impactPunch(ev.k, ev.x2, ev.y2, ev.w || 10, tier, ev.big);
        } else {
          this.decal(ev.k, x, y, ev.small ? r * 0.8 : r * (tier >= 4 ? 1.1 : 0.9), ev.small ? 3 : 3 + tier * 1.4);
          this.impactPunch(ev.k, x, y, r, ev.small ? Math.min(tier, 3) : tier, ev.big && !ev.small);
        }
      }
      if (ev.flash) { this.flashUntil = t + 0.16; this.flashCol = P[0]; }
      if (ev.def && (!ev.small || (isUlt(ev.def) && ev.def.arch === 'multi')) && !['shieldUp', 'chain', 'soulChain', 'blazeSmall'].includes(ev.vis)) {
        const lineHit = ev.x2 != null && (String(ev.vis).startsWith('beam') || ['wave', 'dashLine', 'fireDash', 'phantomDash', 'ramDash', 'ribbons'].includes(ev.vis));
        if (isUlt(ev.def)) this.ultHit(ev.k, lineHit ? ev.x2 : x, lineHit ? ev.y2 : y, r, !lineHit, !!ev.small);
        else if (tier >= 4) this.bigHit(ev.k, lineHit ? ev.x2 : x, lineHit ? ev.y2 : y);
      }
      const n = Math.round(6 + r * 0.8);
      switch (ev.vis) {
        case 'boom': case 'nova': this.burst(x, y - 6, n * 2, [P[0], P[1], P[2], P[3], '#4a3a3a'], 40 + r * 2, 0.6, -20); break;
        case 'tsunami': for (let i = 0; i < 40; i++) this.part(x + (Math.random() - 0.5) * r, y, (Math.random() - 0.5) * 120, -40 - Math.random() * 110, 0.9, i % 3 ? P[2] : P[0], i % 5 ? 1 : 2, 160); break;
        case 'thunder': case 'bolt': this.burst(x, y - 4, n, [P[0], P[1], P[2]], 70, 0.3); break;
        case 'quake': case 'hammerHit': case 'gigaPunch': case 'slam': case 'dust': for (let i = 0; i < n * 1.5; i++) this.part(x + (Math.random() - 0.5) * r, y, (Math.random() - 0.5) * r * 5, -Math.random() * 40, 0.6, ['#8a6a4a', '#6a5a4a', '#b0906a', '#4a3a2a'][i % 4], i % 4 ? 1 : 2, 70); break;
        case 'levitate': this.burst(x, y - 10, 18, [P[0], P[1], P[2]], 40, 0.8, -30); break;
        case 'erupt': for (let i = 0; i < 60; i++) this.part(x + (Math.random() - 0.5) * 8, y - 28, (Math.random() - 0.5) * 130, -60 - Math.random() * 120, 0.9 + Math.random() * 0.5, ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f', '#4a4048'][i % 5], i % 4 ? 1 : 2, 200); break;
        case 'rift': this.burst(x, y - 4, 30, ['#5a4a3e', '#2e241e', '#8a4dff', '#150820'], 70, 0.7, 80, 2); break;
        case 'dashLine': this.burst(ev.x2, ev.y2 - 12, 12, [P[0], P[1], '#ffffff'], 50, 0.3); break;
        case 'fortress': for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 110; this.part(x, y - 10, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 30, 0.6 + Math.random() * 0.4, ['#ffffff', '#c8d0e0', '#ffd23f', '#6a7088'][i % 4], i % 3 ? 1 : 2, 160); } break;
        case 'blazeBig': for (let i = 0; i < 50; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 60 + Math.random() * 120; this.part(x, y - 6, Math.cos(a) * v, Math.sin(a) * v, 0.6 + Math.random() * 0.5, ['#ffffff', '#ffe27a', '#ffb030', '#ff5a1a', '#c8401a'][i % 5], i % 3 ? 1 : 2, 60); } this.num(x, y - 46, 'AUSLODERN!', '#ff7a1a'); break;
        case 'blazeSmall': for (let i = 0; i < 8; i++) this.part(x + (Math.random() - 0.5) * 8, y - 6, (Math.random() - 0.5) * 20, -20 - Math.random() * 25, 0.5, i % 2 ? '#ffb030' : '#ff5a1a', 1, -10); break;
        case 'crowPeck': for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50; this.part(x, y - 12, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 25, 0.9 + Math.random() * 0.4, ['#150820', '#2b1240', '#3a2a50', '#ff4d4d'][i % 4], i % 5 ? 1 : 2, 30); } break; // schwarze Federn stieben
        case 'darkPulse': case 'claws': case 'hands': for (let i = 0; i < n; i++) this.part(x + (Math.random() - 0.5) * r * 1.5, y, (Math.random() - 0.5) * 10, -15 - Math.random() * 25, 0.8, i % 2 ? '#2b1240' : '#8a4dff', 1); break;
        case 'glitter': case 'moonbeam': this.burst(x, y - 6, n, ['#ffffff', P[1], P[2]], 30, 0.8, -15); break;
        case 'sparks': case 'swing': this.burst(x, y - 8, 12, ['#ffffff', '#fff3b0', '#c8d0e0'], 80, 0.25); break;
        case 'leafStorm': this.burst(x, y - 6, n, [P[1], P[2], P[3]], 40, 0.7, 20); break;
        case 'sound': case 'mindRing': this.burst(x, y - 6, 8, [P[0], P[1]], 50, 0.4); break;
        case 'pillar': this.burst(x, y - 6, n, [P[0], P[1], P[2]], 50, 0.6, -40); break;
        case 'punch': case 'tackle': case 'triSlash': this.burst(x, y - 12, 10, [P[0], P[1], '#ffffff'], 55, 0.35); break;
        case 'fireDash': for (let i = 0; i < 24; i++) { const q = Math.random(); this.part(ev.x + (ev.x2 - ev.x) * q, ev.y - 4 + (ev.y2 - ev.y) * q, (Math.random() - 0.5) * 20, -20 - Math.random() * 30, 0.6, ['#fff36b', '#ffb02e', '#ff6a1f'][i % 3], 1, -10); } break;
        case 'ramDash': this.burst(ev.x2, ev.y2 - 10, 20, ['#ffffff', '#fff3b0', '#c8d0e0', '#8c94a8'], 90, 0.35, 60); break;
        case 'phantomDash': this.burst(ev.x2, ev.y2 - 12, 14, ['#c9a8ff', '#8a4dff', '#150820'], 45, 0.45); break;
        case 'psyHammer': for (let i = 0; i < 50; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110; this.part(x, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.5 - 20, 0.7, ['#ffe0ff', '#f5a3ff', '#d45bff', '#6a5a4a'][i % 4], i % 3 ? 1 : 2, 120); } break;
        case 'bloom': for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50; this.part(x, y - 8, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 15, 1.0, ['#ffc2e8', '#ff8fd0', '#ffffff', '#a6f08a'][i % 4], 1, 25); } break;
        case 'tentacles': this.burst(x, y, 18, ['#3fa7ff', '#8fd3ff', '#1f4fa8'], 40, 0.5, 80); break;
        case 'spinKick': case 'tailSweep': for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; this.part(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.35, Math.cos(a) * 80, Math.sin(a) * 45, 0.35, i % 2 ? P[0] : '#d8d0c0', 1, 20); } break;
        case 'fangs': case 'bigSlash': this.burst(x, y - 12, 16, ['#ffffff', P[0], P[1]], 75, 0.3); break;
        case 'ribbons': this.burst(ev.x2, ev.y2 - 12, 10, ['#ffffff', '#ffc2e8', '#ff8fd0'], 40, 0.5, -10); break;
        case 'beamIce': for (let i = 0; i < 26; i++) this.part(ev.x2, ev.y2 - 12, (Math.random() - 0.5) * 110, -20 - Math.random() * 70, 0.6, ['#ffffff', '#d4f6ff', '#9fe7ff'][i % 3], i % 4 ? 1 : 2, 180); break;
        case 'soulSnap': for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 90; this.part(x, y - 14, Math.cos(a) * v, Math.sin(a) * v * 0.6, 0.6, ['#ffe0ff', '#f5a3ff', '#d45bff', '#5a2a8a'][i % 4], i % 3 ? 1 : 2, 40); } break;
        case 'soulChain': break;
        case 'solarFall': for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110; this.part(x, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 35, 0.6 + Math.random() * 0.5, ['#ffffff', '#fff3a0', '#ffd84a', '#7ad84a'][i % 4], i % 3 ? 1 : 2, 120); } break;
        case 'glacier': for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 140; this.part(x, y - 6, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 30, 0.8 + Math.random() * 0.5, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'][i % 4], i % 3 ? 1 : 2, 200); } break;
        case 'shatter': for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 120; this.part(x, y - 10, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 40, 0.7 + Math.random() * 0.5, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'][i % 4], i % 3 ? 1 : 2, 200); } break;
        case 'beamSolar': case 'beamHyper': case 'beamFlame': case 'beamBubble': for (let i = 0; i < 16; i++) { const q = Math.random(); this.part(ev.x + (ev.x2 - ev.x) * q, ev.y - 12 + (ev.y2 - ev.y) * q, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 0.5, [P[0], P[1], P[2]][i % 3]); } break;
      }
    }
    // Eiszapfen aus Pixeln: breiter Fuß, spitz nach oben, Lichtkante links, Schatten rechts
    icicle(x, y, h, w) {
      x = Math.round(x); y = Math.round(y);
      for (let k = 0; k < h; k++) {
        const q = k / h, hw = Math.max(0.5, w * Math.pow(1 - q, 0.85)), L = Math.round(x - hw), W = Math.max(1, Math.round(hw * 2));
        this.R('#2f6f9a', L - 1, y - k, 1, 1); this.R('#2f6f9a', L + W, y - k, 1, 1);
        this.R(q > 0.85 ? '#ffffff' : '#9fe7ff', L, y - k, W, 1);
        if (W > 3) { this.R('#ffffff', L + 1, y - k, 1, 1); this.R('#5ab4e0', L + W - 2, y - k, 2, 1); }
        if (W > 8 && (k % 7) === 3) this.R('#d4f6ff', x - 1, y - k, 3, 1);
      }
    }
    // Gletscherspeer beim Ausholen: Boden friert und reißt auf, die Spitze schiebt sich langsam heraus
    glacierRise(x, y, r, p, t) {
      const g = this.ctx;
      g.globalAlpha = 0.25 + 0.35 * p; this.disc(x, y, r * (0.3 + 0.7 * p), '#d4f6ff', r * 0.6 * (0.3 + 0.7 * p)); g.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.4, L = r * 0.9 * p; this.linePx(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.55, '#7ab8de', 1); }
      const h = 22 * p * p, j = Math.sin(t * 40) * (p > 0.6 ? 1 : 0);
      if (h > 1) this.icicle(x + j, y, h, 5 + 9 * p);
      if (Math.random() < 0.3 + 0.5 * p) this.part(x + (Math.random() - 0.5) * r, y, (Math.random() - 0.5) * 30, -15 - Math.random() * 25, 0.5, Math.random() < 0.5 ? '#d4f6ff' : '#ffffff', 1, 120);
    }
    drawStrike(s, t) {
      const p = (t - s.t0) / s.dur; if (p < 0 || p > 1) return;
      const P = this.P(s.k), x = s.x, y = s.y, r = s.r || 12, g = this.ctx, inv = 1 - p;
      switch (s.vis) {
        case 'boom': {
          if (p < 0.55) { const q = p / 0.55; this.disc(x, y - 4, r * (0.3 + q * 0.9), q < 0.5 ? P[1] : P[2], r * (0.3 + q * 0.9) * 0.75); this.disc(x, y - 4, r * (0.2 + q * 0.5) * (1 - q), P[0], r * 0.5 * (1 - q)); }
          this.ringPx(x, y, r * (0.4 + p * 0.8), r * (0.4 + p * 0.8) * 0.6, p < 0.5 ? P[0] : P[3], 1.2);
          if (p > 0.4) { for (let i = 0; i < 18; i++) { const a = i * 2.4 + s.seed, rr = r * 0.6 * ((i % 5) / 5 + 0.3); if ((i + Math.floor(t * 12)) % 3) this.R(i % 2 ? '#4a3a3a' : '#2e2630', x + Math.cos(a) * rr, y - 6 - (p - 0.4) * 30 + Math.sin(a) * rr * 0.5, 2, 2); } }
          break;
        }
        case 'nova': {
          const rr = r * (0.2 + p * 1.1); this.disc(x, y - 4, rr * 0.7 * inv, P[0], rr * 0.5 * inv);
          for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, fx = x + Math.cos(a) * rr, fy = y + Math.sin(a) * rr * 0.6, h = 2 + ((i * 7 + Math.floor(t * 20)) % 4); for (let k = 0; k < h; k++) this.R([P[3], P[2], P[1], P[0]][Math.min(3, k)], fx, fy - k); }
          break;
        }
        case 'tsunami': {
          if (p < 0.55) { const q = p / 0.55, h = 55 * q, w = r * 0.9; for (let i = -w; i <= w; i++) { const hh = h * (1 - Math.abs(i / w) ** 2) + Math.sin(i * 0.5 + t * 20) * 2; this.R(P[2], x + i, y - hh, 1, hh); this.R(P[0], x + i, y - hh, 1, 2); this.R(P[3], x + i, y - 2, 1, 2); } }
          else { const q = (p - 0.55) / 0.45; this.ringPx(x, y, r * (0.5 + q), r * (0.5 + q) * 0.6, P[0], 1.4); this.ringPx(x, y, r * (0.3 + q * 0.8), r * (0.3 + q * 0.8) * 0.6, P[2], 1.2); this.disc(x, y, r * 0.8 * (1 - q), P[2] + '88', r * 0.5 * (1 - q)); }
          break;
        }
        case 'erupt': { // Lavafontäne aus dem Krater, Druckring am Boden
          const top = y - 28;
          if (p < 0.65) { const q = Math.min(1, p / 0.15), hh = 70 * q * (1 - Math.max(0, p - 0.4) / 0.25 * 0.6); for (let k = 0; k < hh; k++) { const w = 3 + k * 0.08 + Math.sin(k * 0.5 + t * 30); for (let qq = -w; qq <= w; qq++) { const a = Math.abs(qq) / w; this.R(a < 0.3 ? '#fff36b' : a < 0.7 ? '#ffb02e' : '#ff6a1f', x + qq, top - k); } } this.disc(x, top - hh, 6 * (1 - p), '#fff36b', 4 * (1 - p)); }
          this.ringPx(x, y, r * (0.5 + p * 1.2), r * (0.5 + p * 1.2) * 0.6, p < 0.4 ? '#ffb02e' : '#a8240f', 1.3);
          break;
        }
        case 'levitate': { // Ringe steigen vom Boden auf, Lichtsäule
          for (let i = 0; i < 4; i++) { const q = (p * 1.4 + i * 0.25) % 1, rr = r * (1 - q * 0.5); this.ringPx(x, y - q * 40, rr, rr * 0.5, i % 2 ? P[1] : P[0], 1.2); }
          if (p < 0.5) { const g = this.ctx; g.globalAlpha = 0.35 * (1 - p * 2); this.R(P[1], x - r * 0.6, y - 46, r * 1.2, 46); g.globalAlpha = 1; }
          break;
        }
        case 'stormBolt': {
          if (p < 0.55 && Math.floor(t * 40) % 3) { this.boltPx(s.cx, s.cy + 4, x, y - 4, P, 2, s.seed + Math.floor(t * 25)); if (p < 0.2) this.boltPx(s.cx + 6, s.cy + 4, x + (s.seed % 8) - 4, (s.cy + y) / 2, P, 1, s.seed + 3); }
          this.ringPx(x, y, 9 * p + 2, (9 * p + 2) * 0.55, P[1], 1.2);
          if (p < 0.25) this.disc(x, y - 3, 5 * (1 - p / 0.25), '#ffffff', 3);
          break;
        }
        case 'thunder': case 'bolt': {
          if (p < 0.6 && Math.floor(t * 30) % 3) this.boltPx(x + Math.sin(s.seed) * 10, 0, x, y - 6, P, s.vis === 'thunder' ? 3 : 1, s.seed + Math.floor(t * 20));
          this.ringPx(x, y, r * p * 1.2, r * p * 0.7, P[1], 1.2);
          if (s.vis === 'thunder' && p < 0.3) this.disc(x, y - 4, 6 * (1 - p / 0.3), P[0], 4);
          break;
        }
        case 'mindRing': case 'sound': case 'darkPulse': {
          if (s.vis === 'darkPulse') { g.globalAlpha = 0.45 * inv; this.disc(x, y - 2, r * p, '#150820', r * p * 0.6); g.globalAlpha = 1; }
          for (let i = 0; i < 3; i++) { const q = p * 1.4 - i * 0.2; if (q <= 0 || q > 1) continue; this.ringPx(x, y - 4, r * q, r * q * 0.62, i % 2 ? P[1] : P[2], 1.3); }
          if (s.vis === 'sound') for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + p; for (let k = -2; k <= 2; k++) this.R(P[0], x + Math.cos(a + k * 0.08) * r * p * 0.8, y - 4 + Math.sin(a + k * 0.08) * r * p * 0.5); }
          break;
        }
        case 'slam': case 'hammerHit': case 'quake': case 'dust': case 'gigaPunch': {
          const big = s.vis !== 'dust';
          this.ringPx(x, y, r * (0.3 + p), r * (0.3 + p) * 0.55, '#b0906a', 1.2);
          if (big) this.ringPx(x, y, r * (0.15 + p * 0.7), r * (0.15 + p * 0.7) * 0.55, s.vis === 'slam' ? P[1] : '#e8dcc0', 1);
          if (big && p < 0.8) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + (s.seed % 6), L = r * Math.min(1, p * 2.5); let cx = x, cy = y; for (let k = 0; k < L; k += 2) { cx += Math.cos(a + Math.sin(k + i) * 0.4) * 2; cy += Math.sin(a + Math.sin(k + i) * 0.4) * 1.2; this.R('#1a1420', cx, cy); } }
          if (s.vis === 'hammerHit' && p < 0.5) this.sprite(HAMMER, x - 18, y - 22, { a: '#e8ecf4', b: '#aab2c4', c: '#5a6074', d: '#7a4a20', e: '#ffd23f' }, 2);
          if (s.vis === 'gigaPunch' && p < 0.55) this.sprite(FIST, x - 16, y - 34 - (1 - p) * 6, { a: '#ffe0b0', b: '#c8843f', c: '#6a3a1a', d: '#ffffff' }, 2);
          break;
        }
        case 'pillar': case 'moonbeam': {
          const w = r * (s.vis === 'pillar' ? 0.7 : 0.6) * (p < 0.6 ? 1 : (1 - p) / 0.4);
          g.globalAlpha = 0.85; this.R(P[2], x - w, 0, w * 2, y); this.R(P[1], x - w * 0.6, 0, w * 1.2, y); this.R(P[0], x - w * 0.25, 0, Math.max(1, w * 0.5), y); g.globalAlpha = 1;
          this.ringPx(x, y, r * (0.6 + p * 0.6), r * (0.6 + p * 0.6) * 0.6, P[0], 1.2);
          if (s.vis === 'moonbeam') { this.disc(x, 16, 7, '#fff6c8'); this.disc(x + 3, 14, 6, '#0a0a22'); }
          break;
        }
        case 'hands': {
          for (let i = 0; i < 4; i++) { const hx = x - 10 + i * 7 + Math.sin(i * 3 + s.seed) * 2, h = Math.min(1, p * 3) * (12 + i % 2 * 4) * (p > 0.75 ? (1 - p) / 0.25 : 1); if (h < 1) continue;
            this.R('#150820', hx, y - h, 3, h); this.R('#4a2280', hx + 1, y - h, 1, h); this.R('#150820', hx - 1, y - h - 2, 1, 3); this.R('#150820', hx + 1, y - h - 3, 1, 3); this.R('#150820', hx + 3, y - h - 2, 1, 3); this.R('#c9a8ff', hx + 1, y - h - 3); }
          this.ringPx(x, y, r, r * 0.5, '#4a2280');
          break;
        }
        case 'crowPeck': case 'claws': {
          for (let i = 0; i < 3; i++) { const q = Math.min(1, p * 3 - i * 0.35); if (q <= 0) continue; const x0 = x - 11 + i * 7, y0 = y - 28; for (let k = 0; k < q * 26; k++) { this.R('#150820', x0 + k * 0.6 - 1, y0 + k, 4, 1); this.R('#8a4dff', x0 + k * 0.6, y0 + k, 2, 1); this.R('#e0ccff', x0 + k * 0.6 + 1, y0 + k); } }
          break;
        }
        case 'sparks': { if (p < 0.8) this.sprite(SWORD, x - 5, y - 20, { a: '#ffffff', b: '#c8d0e0', c: '#6a7088', d: '#ffd23f', e: '#7a4a20' }, 2); this.ringPx(x, y, 6 * p + 2, 3 * p + 1, '#c8d0e0'); break; }
        case 'glitter': {
          for (let i = 0; i < 14; i++) { const a = i * 2.39 + s.seed, rr = r * Math.sqrt((i + 1) / 14), sx = x + Math.cos(a) * rr, sy = y - 6 + Math.sin(a) * rr * 0.6 - p * 10; if ((i + Math.floor(t * 14)) % 3 === 0) continue; this.R(i % 3 ? P[1] : '#ffffff', sx, sy); if (i % 4 === 0) { this.R(P[0], sx - 1, sy); this.R(P[0], sx + 1, sy); this.R(P[0], sx, sy - 1); this.R(P[0], sx, sy + 1); } }
          for (let i = 0; i < 3; i++) this.sprite(HEART, x - 10 + i * 8, y - 14 - p * 18 - i * 2, { 1: '#ff6fc0' });
          break;
        }
        case 'leafStorm': {
          for (let i = 0; i < 22; i++) { const a = t * 9 + i * 0.9, rr = r * (0.3 + (i % 7) / 9), lx = x + Math.cos(a) * rr, ly = y - 6 - (i % 5) * 3 + Math.sin(a) * rr * 0.5; this.R(i % 2 ? P[2] : P[1], lx, ly, 2, 1); this.R(P[3], lx + 1, ly + 1); }
          break;
        }
        case 'vineWhip': {
          const ax = s.ax, ay = s.ay - 10, L = Math.min(1, p * 2.5) * Math.hypot(x - ax, y - 10 - ay), ux = s.ux, uy = s.uy;
          for (let k = 0; k < L; k++) { const wx = ax + ux * k + -uy * Math.sin(k * 0.4 + t * 30) * 2, wy = ay + uy * k + ux * Math.sin(k * 0.4 + t * 30) * 2; this.R(P[3], wx, wy, 2, 2); if (k % 5 === 2) this.R(P[1], wx + 1, wy - 1, 2, 1); }
          break;
        }
        case 'punch': case 'tackle': {
          if (p < 0.5 && s.vis === 'punch') this.sprite(FIST, x - 8 - s.ux * 6, y - 22, { a: '#ffe0b0', b: '#c8843f', c: '#6a3a1a', d: '#ffffff' });
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l0 = 6 + p * 8, l1 = l0 + 5; this.linePx(x + Math.cos(a) * l0, y - 12 + Math.sin(a) * l0, x + Math.cos(a) * l1, y - 12 + Math.sin(a) * l1, i % 2 ? P[0] : '#ffffff'); }
          this.ringPx(x, y - 12, 4 + p * 12, 3 + p * 8, P[1]);
          break;
        }
        case 'swing': { for (let k = 0; k < 14; k++) { const a = -2.2 + (k / 14) * 2.4 * Math.min(1, p * 3) , rr = 14; this.R(k > 10 ? '#ffffff' : P[1], x + Math.cos(a) * rr, y - 12 + Math.sin(a) * rr * 0.8, 2, 1); } break; }
        case 'triSlash': {
          for (let i = 0; i < 3; i++) { const q = Math.min(1, p * 3.5 - i * 0.3); if (q <= 0) continue; const x0 = x - 9 + i * 6, y0 = y - 24; for (let k = 0; k < q * 20; k++) { this.R(i % 2 ? '#ff9a3c' : '#8a4dff', x0 + k * 0.5 - 1, y0 + k, 3, 1); this.R('#ffd27a', x0 + k * 0.5, y0 + k); } }
          break;
        }
        case 'beamFlame': case 'beamBubble': case 'beamSolar': case 'beamHyper': {
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y), ux = s.ux, uy = s.uy, ox = s.x, oy = s.y - 12, fade = p < 0.7 ? 1 : (1 - p) / 0.3;
          for (let k = 4; k < L; k += 1) {
            const cx = ox + ux * k, cy = oy + uy * k;
            if (s.vis === 'beamFlame') { const w = (1.5 + (k / L) * s.w * 1.2) * fade + Math.sin(k * 0.7 + t * 40) * 1.2; for (let q = -w; q <= w; q += 1) { const a = Math.abs(q) / (w || 1); if (Math.random() < a * 0.35) continue; this.R(a < 0.3 ? P[0] : a < 0.6 ? P[1] : a < 0.85 ? P[2] : P[3], cx - uy * q, cy + ux * q - (k / L) * 3 * Math.sin(t * 30 + q)); } }
            else if (s.vis === 'beamBubble') { if ((k + Math.floor(t * 40)) % 7 === 0) { const off = Math.sin(k + s.seed) * s.w * 0.6; this.ringPx(cx - uy * off, cy + ux * off, 2, 2, P[0]); this.R(P[1], cx - uy * off, cy + ux * off); } }
            else { const w = s.w * 0.5 * fade * (1 + Math.sin(k * 0.3 + t * 30) * 0.1); this.R(P[3], cx - uy * w, cy + ux * w, 1, 1); this.R(P[3], cx + uy * w, cy - ux * w, 1, 1); for (let q = -w * 0.8; q <= w * 0.8; q += 1) this.R(Math.abs(q) < w * 0.3 ? P[0] : P[1], cx - uy * q, cy + ux * q); if (s.vis === 'beamHyper' && k % 14 === Math.floor(t * 60) % 14) this.ringPx(cx, cy, w + 2, w + 2, '#ffffff'); }
          }
          break;
        }
        case 'fireDash': case 'phantomDash': case 'ramDash': { // Sturmangriff: Spur, Nachbilder, Speedlines
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y), ux = s.ux, uy = s.uy, fade = 1 - p;
          if (s.vis === 'fireDash') for (let k = 0; k < L; k += 2) { const h = (6 + Math.sin(k * 0.5 + t * 30) * 3) * fade * (0.4 + 0.6 * k / L); for (let j = 0; j < h; j++) this.R(j < h * 0.3 ? '#ffb02e' : j < h * 0.7 ? '#ff6a1f' : '#a8240f', s.x + ux * k - uy * Math.sin(k + j) * 2, s.y + uy * k - j, 1, 1); }
          if (s.vis === 'phantomDash') for (let i = 0; i < 4; i++) { const q = (i + 1) / 5, gx = s.x + ux * L * q, gy = s.y - 12 + uy * L * q; const g2 = this.ctx; g2.globalAlpha = 0.45 * fade * (1 - i * 0.15); this.R('#8a4dff', gx - 15, gy - 12, 30, 24); this.R('#150820', gx - 13, gy - 10, 26, 20); g2.globalAlpha = 1; }
          if (s.vis === 'ramDash') { for (let k = 0; k < L; k += 3) this.R(k % 6 ? '#8c94a8' : '#ffffff', s.x + ux * k, s.y + uy * k + 1, 2, 1); this.ringPx(s.x2, s.y2 - 10, 6 + p * 16, (6 + p * 16) * 0.7, '#ffffff', 1.2); }
          for (let i = 0; i < 7; i++) { const q = (i * 0.143 + p * 0.6) % 1, off = (i % 3 - 1) * s.w, cx = s.x + ux * L * q - uy * off, cy = s.y - 12 + uy * L * q + ux * off; this.linePx(cx, cy, cx - ux * 12, cy - uy * 12, s.vis === 'phantomDash' ? '#c9a8ff' : '#ffffff'); }
          break;
        }
        case 'tentacles': { // Tentakel schießen aus dem Boden und umschlingen
          const rise = p < 0.25 ? p / 0.25 : p > 0.8 ? (1 - p) / 0.2 : 1;
          this.disc(x, y, r * 0.8, '#1f4fa8', r * 0.4);
          for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + s.seed, bx = x + Math.cos(a) * r * 0.7, by = y + Math.sin(a) * r * 0.35, h = rise * (16 + (i % 3) * 5);
            for (let k = 0; k < h; k++) { const sw = Math.sin(k * 0.3 + t * 8 + i) * (3 + k * 0.15) * (1 - k / (h + 1) * 0.3), tx = bx + sw - Math.cos(a) * k * 0.25, ty = by - k; this.R('#1f4fa8', tx - 1, ty, 4, 1); this.R(k % 4 < 2 ? '#3fa7ff' : '#8fd3ff', tx, ty, 2, 1); if (k % 5 === 2) this.R('#e6f7ff', tx + 2, ty); } }
          break;
        }
        case 'bloom': { // Riesenblüte öffnet sich
          const o = Math.min(1, p / 0.35), wil = p > 0.75 ? (1 - p) / 0.25 : 1, R0 = r * 0.75 * o;
          for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + p * 0.6; for (let k = 0; k < R0; k++) { const w = Math.sin(k / R0 * Math.PI) * 5 * wil; for (let j = -w; j <= w; j++) this.R(k > R0 * 0.7 ? '#ffc2e8' : '#ff8fd0', x + Math.cos(a) * k - Math.sin(a) * j, y - 6 + (Math.sin(a) * k + Math.cos(a) * j) * 0.55); } }
          this.disc(x, y - 6, 5 * o, '#fff36b', 3 * o); this.disc(x, y - 6, 2 * o, '#ffb02e', 1.5 * o);
          break;
        }
        case 'psyHammer': { // riesiger Psycho-Hammer schwingt einmal ringsum und kracht auf den Boden
          const sw = Math.min(1, p / 0.45), ang = -2.8 + sw * Math.PI * 2.1, len = 14 + r * 0.8;
          if (p < 0.55) { this.psyHammerPx(x, y - 16, ang, len, P, t, 1); for (let k = 1; k < 6; k++) { const g2 = this.ctx; g2.globalAlpha = 0.18 * (6 - k) / 6; this.psyHammerPx(x, y - 16, ang - k * 0.22, len, P, t, 0); g2.globalAlpha = 1; } }
          else { const q = (p - 0.55) / 0.45; this.psyHammerPx(x, y - 16, 0.25, len, P, t, 1); this.ringPx(x + len * 0.9, y + 2, 6 + q * r, (6 + q * r) * 0.55, q < 0.5 ? '#ffffff' : P[2], 1.4); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + s.seed; this.linePx(x + len * 0.9, y + 2, x + len * 0.9 + Math.cos(a) * 14 * q, y + 2 + Math.sin(a) * 7 * q, '#4a3a2a'); } }
          this.ringPx(x, y, r * sw, r * sw * 0.6, P[1], 0.8);
          break;
        }
        case 'fangs': { // Kiefer aus Blitzen schnappen zu
          const c = Math.min(1, p / 0.4), gap = 10 * (1 - c);
          for (let i = -3; i <= 3; i++) { const fx = x + i * 3; this.linePx(fx, y - 24 - gap, fx + (i % 2), y - 18 - gap, '#fff8b0'); this.linePx(fx, y - 4 + gap, fx + (i % 2), y - 10 + gap, '#fff8b0'); }
          this.R('#ffe14d', x - 11, y - 25 - gap, 22, 2); this.R('#ffe14d', x - 11, y - 4 + gap, 22, 2);
          if (c >= 1) this.boltPx(x - 12, y - 14, x + 12, y - 14, PAL.electric, 1, s.seed);
          break;
        }
        case 'spinKick': case 'tailSweep': { // Drehkick bzw. Schweif fegt im Kreis, Speedlines
          const a = s.seed + p * Math.PI * 3, rr = r * 0.7, col = s.vis === 'tailSweep' ? ['#ff9a3c', '#8a4dff'] : ['#ffffff', '#c8843f'];
          for (let k = 0; k < 16; k++) { const b = a - k * 0.09, q = 1 - k / 16; this.R(k < 3 ? col[0] : col[1], x + Math.cos(b) * rr, y - 6 + Math.sin(b) * rr * 0.45, q > 0.5 ? 3 : 2, 2); }
          this.ringPx(x, y, rr, rr * 0.45, '#ffffff55', 0.7);
          if (s.vis === 'tailSweep') { const tx = x + Math.cos(a) * rr, ty = y - 6 + Math.sin(a) * rr * 0.45; this.disc(tx, ty, 3, '#ff9a3c'); this.R('#ffd27a', tx - 1, ty - 1, 2, 2); }
          break;
        }
        case 'bigSlash': { // riesiger Halbmond-Schnitt (wie Slash-VFX)
          const c = Math.min(1, p / 0.3), fade = p > 0.5 ? (1 - p) / 0.5 : 1;
          for (let k = 0; k < 30 * c; k++) { const b = -2.4 + k / 30 * 2.8, w = Math.sin(k / 30 * Math.PI) * 4 * fade; for (let j = 0; j <= w; j++) this.R(j < w * 0.4 ? '#ffffff' : j < w * 0.8 ? '#d8dde8' : '#8c94a8', x + Math.cos(b) * (18 - j), y - 12 + Math.sin(b) * (14 - j)); }
          break;
        }
        case 'ribbons': { // Schleifenbänder wickeln sich ums Ziel und ziehen es heran
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y), q = Math.min(1, p * 2);
          for (let b = 0; b < 2; b++) for (let k = 4; k < L * q; k++) { const w = Math.sin(k * 0.25 + t * 12 + b * Math.PI) * 4; this.R(b ? '#ffc2e8' : '#ff8fd0', s.x + s.ux * k - s.uy * w, s.y - 12 + s.uy * k + s.ux * w, 2, 1); }
          if (q >= 1) { const ex = s.x2, ey = s.y2 - 12; this.R('#ff8fd0', ex - 5, ey - 3, 4, 3); this.R('#ff8fd0', ex + 1, ey - 3, 4, 3); this.R('#ffffff', ex - 1, ey - 2, 2, 2); }
          break;
        }
        case 'beamIce': { // Eisspeer fliegt die Linie entlang, Frostspur dahinter
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y), ux = s.ux, uy = s.uy, q = Math.min(1, p * 1.7), hx = s.x + ux * L * q, hy = s.y - 12 + uy * L * q;
          for (let k = 6; k < L * q; k += 2) if ((k + Math.floor(t * 30)) % 6 < 3) this.R(k % 4 ? '#d4f6ff' : '#9fe7ff', s.x + ux * k + Math.sin(k) * 2, s.y - 12 + uy * k + Math.cos(k) * 2);
          if (q < 1) for (let k = 0; k < 26; k++) { const w = k < 6 ? k * 0.5 : k > 22 ? 1 : 2.5, px = hx - ux * k, py = hy - uy * k; for (let j = -w; j <= w; j++) this.R(k < 6 || Math.abs(j) < 1 ? '#ffffff' : Math.abs(j) >= w - 0.5 ? '#3a8ab8' : '#9fe7ff', px - uy * j, py + ux * j); }
          else { const z = (p - 1 / 1.7) / (1 - 1 / 1.7); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + s.seed, rr = 3 + z * 14; this.R('#d4f6ff', s.x2 + Math.cos(a) * rr, s.y2 - 12 + Math.sin(a) * rr * 0.6, 2, 2); } }
          break;
        }
        case 'blazeBig': { // krasse Stichflamme: schießt hoch, flackert, fällt in sich zusammen
          const up = Math.min(1, p / 0.18), down = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1, H = 78 * up * down, W = 11;
          g.globalAlpha = 0.5 * down; this.disc(x, y, 18, '#ff7a1a', 9); g.globalAlpha = 1;
          for (let k = 0; k < H; k++) {
            const q = k / Math.max(1, H), w = W * (1 - q * 0.75) * (1 + 0.25 * Math.sin(t * 40 + k * 0.5)), sway = Math.sin(t * 18 + k * 0.15) * 2 * q;
            const L = Math.round(x + sway - w), Wd = Math.max(1, Math.round(w * 2)), yy = Math.round(y - k);
            this.R(q > 0.7 ? '#c8401a' : '#ff5a1a', L, yy, Wd, 1);
            if (w > 2) this.R(q > 0.55 ? '#ff9a3c' : '#ffb030', L + 1, yy, Math.max(1, Wd - 2), 1);
            if (w > 4 && q < 0.6) this.R(q < 0.25 ? '#ffffff' : '#ffe27a', Math.round(x + sway - w * 0.35), yy, Math.max(1, Math.round(w * 0.7)), 1);
          }
          if (Math.random() < 0.8) this.part(x + (Math.random() - 0.5) * 14, y - H * Math.random(), (Math.random() - 0.5) * 30, -40 - Math.random() * 40, 0.6, Math.random() < 0.5 ? '#ffb030' : '#ff5a1a', 1, -20);
          break;
        }
        case 'blazeSmall': { // kleine Flamme an der Karte
          const H = 14 * Math.min(1, p / 0.2) * (p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1);
          for (let k = 0; k < H; k++) { const q = k / Math.max(1, H), w = 3.5 * (1 - q * 0.7) * (1 + 0.3 * Math.sin(t * 40 + k)); this.R(q > 0.6 ? '#ff5a1a' : '#ffb030', Math.round(x - w), Math.round(y - 2 - k), Math.max(1, Math.round(w * 2)), 1); if (q < 0.4) this.R('#ffe27a', Math.round(x - 1), Math.round(y - 2 - k), 2, 1); }
          break;
        }
        case 'soulChain': { // Ketten fahren von links und rechts ins Bild auf die Karte, halten sie, lösen sich am Ende
          const f = s.f, d = s.def || {}, tot = (d.chain || 0.35) + (d.split || 1), now = p * tot;
          if (!f) break;
          const tx = f.x, ty = f.y - 16, V = this.view || { x: 0, w: 216 }, in1 = Math.min(1, now / (d.chain || 0.35)), out = now > tot - 0.15 ? (tot - now) / 0.15 : 1;
          const gap = now > (d.chain || 0.35) ? 7 : 0;
          g.globalAlpha = Math.max(0, out);
          this.chainPx(V.x - 4, ty - 30, tx - 4 - gap, ty, in1, t); this.chainPx(V.x + V.w + 4, ty - 26, tx + 4 + gap, ty, in1, t);
          this.chainPx(V.x - 4, ty + 24, tx - 4 - gap, ty + 6, in1, t + 1); this.chainPx(V.x + V.w + 4, ty + 28, tx + 4 + gap, ty + 6, in1, t + 1);
          if (in1 >= 1) { g.globalAlpha = 0.35 * out; this.disc(tx, f.y, 16, '#8a2aff', 9); }
          g.globalAlpha = 1;
          break;
        }
        case 'soulSnap': { // Karte schnappt zusammen: lila Schockwelle
          this.ringPx(x, y - 14, 4 + p * 26, (4 + p * 26) * 0.7, p < 0.5 ? '#ffe0ff' : '#d45bff', 1.4);
          if (p < 0.3) { g.globalAlpha = 1 - p / 0.3; this.disc(x, y - 14, 10, '#f5a3ff', 8); g.globalAlpha = 1; }
          break;
        }
        case 'fortress': { // Eisenfestung: Stahlplatten schießen aus dem Boden, schließen sich zur Kuppel, Lichtreflex läuft drüber, dann fliegen sie auseinander
          const rise = Math.min(1, p / 0.25), burst = p > 0.7 ? (p - 0.7) / 0.3 : 0, n = 10, R0 = r * 0.75;
          this.ringPx(x, y, r * (0.4 + p), r * (0.4 + p) * 0.55, '#b0b8c8', 1.2);
          for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, back = Math.sin(a) < 0, rr = R0 * (1 + burst * 1.4), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.5, h = Math.round(26 * rise * (1 - burst * 0.6)), lean = Math.round(-Math.cos(a) * 6 * rise * (1 - burst));
            if (h < 1) continue;
            g.globalAlpha = (back ? 0.65 : 1) * (1 - burst);
            for (let k = 0; k < h; k++) { const q = k / h, xx = Math.round(px + lean * q); this.R('#4a5064', xx - 4, Math.round(py - k), 8, 1); this.R(q > 0.85 ? '#ffffff' : '#c8d0e0', xx - 3, Math.round(py - k), 6, 1); if (k % 6 === 3) this.R('#6a7088', xx - 3, Math.round(py - k), 6, 1); }
            const sweep = (p * 3 + i / n) % 1; if (sweep < 0.15) this.R('#ffffff', Math.round(px + lean) - 2, Math.round(py - h * (1 - sweep / 0.15)), 4, 3);
          }
          g.globalAlpha = 1;
          break;
        }
        case 'solarFall': { // riesiger Strahl knallt herab, Lichtsäule wird breit und verblasst, Glutfleck am Boden
          const up = Math.min(1, p / 0.12), fade = p > 0.45 ? 1 - (p - 0.45) / 0.55 : 1;
          g.globalAlpha = 0.55 * fade; this.disc(x, y, r * (0.8 + 0.5 * up), '#fff3a0', r * 0.6 * (0.8 + 0.5 * up)); g.globalAlpha = 1;
          this.ringPx(x, y, r * (0.4 + p * 1.2), r * (0.4 + p * 1.2) * 0.6, p < 0.4 ? '#ffffff' : '#ffd84a', 1.4);
          if (fade > 0) this.solarRay(x, y, r * 0.55 * up * (0.6 + 0.4 * fade), fade, t, false);
          break;
        }
        case 'glacier': { // riesiger Eiszapfen schiebt sich ganz heraus, steht kurz und zerbricht
          const up = Math.min(1, p / 0.3), e = 1 - (1 - up) * (1 - up), brk = p > 0.75 ? (p - 0.75) / 0.25 : 0;
          g.globalAlpha = 0.5 * (1 - brk); this.disc(x, y, r * (0.6 + 0.5 * e), '#d4f6ff', r * 0.6 * (0.6 + 0.5 * e)); g.globalAlpha = 1;
          this.ringPx(x, y, r * (0.4 + p * 1.1), r * (0.4 + p * 1.1) * 0.6, p < 0.4 ? '#ffffff' : '#9fe7ff', 1.4);
          if (brk < 1) { g.globalAlpha = 1 - brk; this.icicle(x, y + brk * 10, (24 + 50 * e) * (1 - brk * 0.4), 13 + 3 * e); g.globalAlpha = 1; }
          for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + s.seed, rr = r * (0.55 + 0.25 * e), h = (6 + (i % 3) * 4) * e * (1 - brk); this.icicle(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.55, h, 2 + (i % 2)); }
          break;
        }
        case 'shatter': { // Einschlag: Eiszapfen schießen aus dem Boden, Frostring breitet sich aus
          const grow = Math.min(1, p / 0.2), melt = p > 0.75 ? (1 - p) / 0.25 : 1;
          g.globalAlpha = 0.45 * melt; this.disc(x, y, r * (0.5 + 0.5 * grow), '#d4f6ff', r * 0.55 * (0.5 + 0.5 * grow)); g.globalAlpha = 1;
          this.ringPx(x, y, r * (0.3 + p * 0.9), r * (0.3 + p * 0.9) * 0.6, p < 0.5 ? '#ffffff' : '#9fe7ff', 1.2);
          for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2 + s.seed, rr = r * (0.35 + (i % 3) * 0.2), sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr * 0.55, h = (8 + (i % 4) * 5) * grow * melt;
            for (let k = 0; k < h; k++) { const w = Math.max(0, 2 - k / h * 2); this.R(k > h - 3 ? '#ffffff' : '#9fe7ff', sx - w, sy - k, Math.max(1, w * 2), 1); this.R('#3a8ab8', sx - w - 1, sy - k, 1, 1); }
          }
          if (p < 0.3) { const sh = (0.3 - p) / 0.3; this.disc(x, y - 18, 6 * sh, '#ffffff', 4 * sh); }
          break;
        }
        case 'wave': {
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y), ux = s.ux, uy = s.uy, along = L * p, cx = s.x + ux * along, cy = s.y + uy * along, w = s.w;
          for (let bk = 10; bk >= 0; bk--) for (let q = -w; q <= w; q++) {
            const px = cx - ux * bk - uy * q, py = cy - uy * bk + ux * q, h = (14 + Math.sin(q * 0.4 + t * 18) * 3) * (1 - bk / 12) * (bk < 2 ? 0.9 : 1);
            this.R(bk > 6 ? P[3] : P[2], px, py - h, 1, h); if (bk === 1) { this.R(P[0], px, py - h - 1, 1, 2); if ((q + Math.floor(t * 30)) % 4 === 0) this.R('#ffffff', px + ux * 2, py - h - 3); }
          }
          for (let k = 0; k < along; k += 3) for (let q = -w; q <= w; q += 4) if ((k + q + Math.floor(t * 20)) % 5 === 0) this.R(P[1], s.x + ux * k - uy * q, s.y + uy * k + ux * q - 1);
          break;
        }
        case 'rift': { // Boden reißt auf, riesige Schattenhände greifen heraus
          const open = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1, hr = r * 1.1 * open;
          this.disc(x, y, hr + 2, '#b07bff', (hr + 2) * 0.5); this.disc(x, y, hr, '#150820', hr * 0.5); this.disc(x, y + 1, hr * 0.7, '#000000', hr * 0.32);
          for (let i = 0; i < 8; i++) { const a0 = i / 8 * Math.PI * 2 + s.seed; for (let k = 0; k < r * 1.6; k += 2) this.R(k % 6 < 2 ? '#8a4dff' : '#150820', x + Math.cos(a0) * (hr + k), y + Math.sin(a0) * (hr + k) * 0.5, 2, 1); }
          const rise = Math.min(1, p / 0.35) * (p > 0.75 ? Math.max(0, (1 - p) / 0.25) : 1);
          for (let i = 0; i < 5; i++) {
            const hx = x - 16 + i * 8 + Math.sin(i * 2.3 + s.seed) * 2, h = rise * (22 + (i % 2) * 14 + (i === 2 ? 10 : 0)), bend = Math.sin(t * 6 + i) * 2 * rise; if (h < 2) continue;
            for (let k = 0; k < h; k++) { const wx = hx + bend * (k / h); this.R('#0a0414', wx - 1, y - k, 5, 1); this.R(k % 3 ? '#2b1240' : '#4a2280', wx, y - k, 3, 1); }
            const tx = hx + bend, ty = y - h; // Hand mit Krallen
            this.R('#0a0414', tx - 3, ty - 3, 9, 4); for (let f = 0; f < 4; f++) { this.R('#0a0414', tx - 3 + f * 2.5, ty - 8, 2, 6); this.R('#c9a8ff', tx - 3 + f * 2.5, ty - 9, 1, 1); } this.R('#8a4dff', tx, ty - 2, 3, 1);
          }
          if (p < 0.5) for (let i = 0; i < 2; i++) this.part(x + (Math.random() - 0.5) * hr * 2, y, (Math.random() - 0.5) * 40, -40 - Math.random() * 50, 0.6, ['#5a4a3e', '#2e241e', '#8a4dff'][i % 3], 2, 120);
          break;
        }
        case 'dashLine': {
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y), fade = 1 - p, ux = s.ux, uy = s.uy;
          for (let k = 0; k < L; k += 1) { const cx = s.x + ux * k, cy = s.y - 12 + uy * k, w = (s.w * 0.45) * fade * (k / L); for (let q = -w; q <= w; q += 1) this.R(Math.abs(q) < w * 0.4 ? P[0] : P[2], cx - uy * q, cy + ux * q); }
          for (let i = 0; i < 6; i++) { const q = (i * 0.17 + p * 0.5) % 1, off = (i % 3 - 1) * s.w * 0.8, cx = s.x + ux * L * q - uy * off, cy = s.y - 12 + uy * L * q + ux * off; this.linePx(cx, cy, cx - ux * 10, cy - uy * 10, '#ffffff'); }
          break;
        }
        case 'spark': { const L = 3 + (1 - p) * 5, a0 = s.seed; for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; this.linePx(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, i % 2 ? P[0] : '#ffffff'); } this.R('#ffffff', x - 1, y - 1, 3, 3); break; }
        case 'shock': { const rr = 14 + p * 130; this.ringPx(x, y, rr, rr * 0.6, p < 0.4 ? P[0] : P[2], 0.9); this.ringPx(x, y, rr * 0.93, rr * 0.56, '#ffffff55', 0.6); break; }
        case 'shieldUp': { this.ringPx(x, y, 14 + p * 6, 11 + p * 4, p < 0.5 ? '#ffffff' : '#c8d0e0', 1.3); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + p * 2; this.R('#e6ecff', x + Math.cos(a) * (16 + p * 6), y + Math.sin(a) * (12 + p * 4)); } break; }
        case 'chain': { if (Math.floor(t * 30) % 4 === 0 && p > 0.3) break; for (let i = 1; i < s.pts.length; i++) this.boltPx(s.pts[i - 1].x, s.pts[i - 1].y - 14, s.pts[i].x, s.pts[i].y - 14, P, 1, s.seed + i + Math.floor(t * 25)); break; }
      }
    }
    drawZone(z, t, layer = 'over') {
      const d = z.def, P = this.P(d.k), x = z.x, y = z.y, r = z.r, g = this.ctx;
      const life = Math.min(1, (t - z.t0) / 0.3, (z.until - t) / 0.3); if (life <= 0) return;
      if (layer === 'under' ? !['zLava', 'zThunder'].includes(d.vis) : d.vis === 'zLava') return;
      g.globalAlpha = Math.max(0.2, life);
      if (layer === 'under') {
        if (d.vis === 'zLava') { // Lavasee mit Kruste und blubbernden Stellen
          g.globalAlpha = 0.85 * life; this.disc(x, y, r, '#3a1a10', r * 0.55); this.disc(x, y, r * 0.85, '#a8240f', r * 0.45);
          for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = r * 0.75 * Math.sqrt((i + 1) / 14), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.55, b = Math.sin(t * 5 + i * 1.7); this.disc(px, py, b > 0.3 ? 3 : 2, b > 0.3 ? '#ffb02e' : '#ff6a1f', 1.5); if (b > 0.9) this.R('#fff36b', px, py - 2); }
          for (let i = 0; i < 6; i++) { const a = i * 1.1 + z.t0, px = x + Math.cos(a) * r * 0.55, py = y + Math.sin(a) * r * 0.3; this.R('#2a160e', px - 2, py, 4, 1); }
          if (Math.random() < 0.25) this.part(x + (Math.random() - 0.5) * r * 1.4, y + (Math.random() - 0.5) * r * 0.6, 0, -15 - Math.random() * 15, 0.5, Math.random() < 0.5 ? '#ffb02e' : '#4a4048', 1, -5);
        } else { g.globalAlpha = 0.38 * life; this.disc(x, y, r * 1.05, '#0a0820', r * 0.62); }
        g.globalAlpha = 1; return;
      }
      switch (d.vis) {
        case 'zIcicles': { // Eiszapfen kreisen um das Pokémon, hinten halb durchsichtig
          const ia = z.a && z.a.st.iceArmor, n = 6;
          g.globalAlpha = 0.25 * life; this.ringPx(x, y, r, r * 0.55, '#d4f6ff', 1); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < n; i++) {
            const a = t * 3 + i * Math.PI * 2 / n, px = x + Math.cos(a) * r, py = y - 10 + Math.sin(a) * r * 0.45, back = Math.sin(a) < 0;
            g.globalAlpha = life * (back ? 0.5 : 1); this.icicle(px, py + 4, 9, 2);
          }
          if (ia) for (let i = 0; i < ia.n; i++) this.R('#9fe7ff', x - 4 + i * 4, y - 36, 2, 2); // verbleibende Panzer-Ladungen
          g.globalAlpha = 1; break;
        }
        case 'zThunder': { // Gewitterwolke über der Fläche, Regen, Wetterleuchten
          const cy = Math.max(12, y - 66), lit = z.flick && t - z.flick < 0.08;
          for (let i = 0; i < 30; i++) { const ang = i * 2.4, rr = r * Math.sqrt(((i * 7) % 30 + 1) / 30), gx = x + Math.cos(ang) * rr, gy = y + Math.sin(ang) * rr * 0.6, fall = ((t * 1.8 + i * 0.137) % 1), ry = cy + 6 + (gy - cy - 6) * fall; this.R('#8fa8ff', gx - fall * 3, ry, 1, 3); if (fall > 0.9) this.R('#c8d4ff', gx - 1, gy, 3, 1); }
          for (let i = 0; i < 9; i++) { const ox = (i / 8 - 0.5) * r * 2.1 + Math.sin(t * 0.8 + i) * 2, oy = Math.sin(i * 2.3) * 3, rr = 6 + ((i * 5) % 4) + Math.sin(t * 1.3 + i) * 0.8; this.disc(x + ox, cy + oy + 2, rr, '#1c1830', rr * 0.7); }
          for (let i = 0; i < 9; i++) { const ox = (i / 8 - 0.5) * r * 2.1 + Math.sin(t * 0.8 + i) * 2, oy = Math.sin(i * 2.3) * 3, rr = 6 + ((i * 5) % 4) + Math.sin(t * 1.3 + i) * 0.8; this.disc(x + ox, cy + oy, rr - 1, lit ? '#9a92d8' : i % 2 ? '#3a3456' : '#2e2848', (rr - 1) * 0.7); this.R(lit ? '#ffffff' : '#5a5478', x + ox - 2, cy + oy - rr * 0.6, 4, 1); }
          this.ringPx(x, y, r, r * 0.6, P[3], 0.6);
          break;
        }
        case 'zFire': case 'zDragon': {
          const cols = d.vis === 'zDragon' ? ['#3a1a7a', '#8a4dff', '#ff9a3c', '#ffd27a'] : [P[3], P[2], P[1], P[0]];
          g.globalAlpha *= 0.4; this.disc(x, y, r, cols[1], r * 0.55); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < 14; i++) { const hy = i * 3, rr = r * (0.3 + 0.7 * i / 14) * 0.8; for (let j = 0; j < 9; j++) { const a = t * 7 + i * 0.5 + j * 0.7; this.R(cols[Math.min(3, Math.floor((j + i) % 4))], x + Math.cos(a) * rr, y - hy + Math.sin(a) * rr * 0.35, 2, 1); } }
          break;
        }
        case 'zWhirl': case 'zGravity': case 'zHole': {
          const c1 = d.vis === 'zWhirl' ? P[2] : '#4a2280', c2 = d.vis === 'zWhirl' ? P[0] : P[1];
          g.globalAlpha *= 0.35; this.disc(x, y, r, d.vis === 'zWhirl' ? P[3] : '#150820', r * 0.6); g.globalAlpha = Math.max(0.2, life);
          for (let arm = 0; arm < 4; arm++) for (let q = 0; q < 1; q += 0.03) { const a = -t * 5 + arm * Math.PI / 2 + q * 6, rr = r * (1 - q); this.R(q < 0.3 ? c2 : c1, x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6); }
          if (d.vis === 'zHole') { this.disc(x, y - 2, r * 0.32, '#000000', r * 0.22); this.ringPx(x, y - 2, r * 0.36, r * 0.25, '#c9a8ff'); }
          if (d.vis === 'zWhirl') for (let i = 0; i < 6; i++) { const a = -t * 6 + i; this.R('#ffffff', x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.5); }
          break;
        }
        case 'zSpikes': { // Stachelfalle: spitze Zacken in Typfarbe (Eis: weiß-blau)
          const ice = d.k === 'ice', c1 = ice ? '#e8fbff' : P[0], c2 = ice ? '#7fd4ff' : P[1], c3 = ice ? '#3a7ab8' : P[3];
          g.globalAlpha *= 0.3; this.disc(x, y, r, c3, r * 0.6); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < 16; i++) { const a = i * 2.4 + z.t0 * 3, rr = r * 0.9 * Math.sqrt((i + 1) / 16), sx = Math.round(x + Math.cos(a) * rr), sy = Math.round(y + Math.sin(a) * rr * 0.6), h = 4 + (i % 3) * 2 + (t - z.t0 < 0.25 ? -4 * (1 - (t - z.t0) / 0.25) : 0);
            if (h <= 0) continue; for (let j = 0; j < h; j++) { const w = Math.max(0, Math.round((h - j) / h * 2)); this.R(j > h * 0.6 ? c1 : c2, sx - w, sy - j, w * 2 + 1, 1); } this.R(c3, sx - 2, sy, 5, 1); if ((i + Math.floor(t * 4)) % 9 === 0) this.R('#ffffff', sx, sy - h); }
          break;
        }
        case 'zThorn': {
          g.globalAlpha *= 0.35; this.disc(x, y, r, P[3], r * 0.6); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < 20; i++) { const a = i * 2.4 + z.t0, rr = r * Math.sqrt((i + 1) / 20), sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr * 0.6, h = 5 + Math.abs(Math.sin(t * 6 + i)) * 10; this.R(P[3], sx - 1, sy - h * 0.5, 3, h * 0.5); this.R(P[3], sx, sy - h, 1, h); this.R(P[2], sx - 1, sy - h * 0.6); this.R(P[2], sx + 1, sy - h * 0.3); this.R('#f0e0a0', sx, sy - h - 1); }
          break;
        }
        case 'zStorm': {
          this.disc(x, y - 50, r * 1.1, '#2a2440', 7); this.disc(x - r * 0.4, y - 53, r * 0.6, '#3a3456', 5); this.disc(x + r * 0.5, y - 52, r * 0.5, '#332d4c', 5);
          for (let i = 0; i < 16; i++) { const rx = x + ((i * 37 + Math.floor(t * 30) * 13) % (r * 2)) - r, ry = y - 44 + ((t * 120 + i * 9) % 46); this.R('#8fa8ff', rx, ry, 1, 2); }
          this.ringPx(x, y, r, r * 0.6, P[3]);
          break;
        }
        case 'zBlades': { for (let i = 0; i < 4; i++) { const a = t * 9 + i * Math.PI / 2, bx = x + Math.cos(a) * r * 0.85, by = y - 8 + Math.sin(a) * r * 0.5; this.sprite(SWORD_S, bx - 5, by - 5, { a: '#ffffff', b: '#c8d0e0', c: '#6a7088' }, 2); } this.ringPx(x, y, r * 0.85, r * 0.5, '#8c94a8'); break; }
        case 'zWind': { for (let arm = 0; arm < 5; arm++) for (let q = 0.2; q < 1; q += 0.05) { const a = t * 8 + arm * 1.26 + q * 3, rr = r * q; this.R(q > 0.7 ? '#ffffff' : '#c8c8d0', x + Math.cos(a) * rr, y - 6 + Math.sin(a) * rr * 0.5 - q * 6); } break; }
        case 'zMagnet': { // Magnetfeld: Feldlinien ziehen nach innen, Funken kreisen
          this.ringPx(x, y, r, r * 0.6, '#ffe14d', 0.6);
          for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = (t * 1.6 + i * 0.13) % 1, rr = r * (1 - q); this.R(i % 2 ? '#ff4d4d' : '#3fa7ff', x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6 - 4, 2, 2); }
          for (let i = 0; i < 4; i++) { const a = t * 4 + i * Math.PI / 2; this.R('#ffffff', x + Math.cos(a) * r * 0.5, y - 6 + Math.sin(a) * r * 0.3, 1, 1); }
          this.sprite(['aab.bcc', 'a.....c', 'a.....c'], x - 7, y - 16 + Math.sin(t * 6), { a: '#ff4d4d', b: '#c8d0e0', c: '#3fa7ff' }, 2);
          break;
        }
        case 'zDream': { // Traumnebel: rosa Nebel, Blasen, Zzz
          g.globalAlpha *= 0.35; this.disc(x, y - 2, r, '#f5a3ff', r * 0.6); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < 7; i++) { const q = (t * 0.5 + i * 0.143) % 1, bx = x + Math.sin(i * 2.1 + t) * r * 0.6, by = y - q * 26; this.ringPx(bx, by, 2 + i % 3, 2 + i % 3, '#ffe0ff'); }
          const zq = (t * 0.7) % 1; text(this.ctx, 'Z', x + 4 + zq * 6, y - 16 - zq * 12, '#ffffff'); text(this.ctx, 'Z', x - 6 + ((zq + 0.5) % 1) * 6, y - 12 - ((zq + 0.5) % 1) * 12, '#ffe0ff');
          break;
        }
        case 'zFeathers': { // Orkanfedern: Wind drückt nach außen, Federn wirbeln
          for (let arm = 0; arm < 4; arm++) for (let q = 0.15; q < 1; q += 0.07) { const a = -t * 7 + arm * 1.57 + q * 2.5, rr = r * q; this.R(q > 0.75 ? '#ffffff' : '#d8d4e8', x + Math.cos(a) * rr, y - 6 + Math.sin(a) * rr * 0.5); }
          for (let i = 0; i < 6; i++) { const a = t * 3 + i * 1.05, rr = r * (0.4 + (i % 3) * 0.25), fx = x + Math.cos(a) * rr, fy = y - 8 + Math.sin(a) * rr * 0.5; this.R('#c8843f', fx, fy, 3, 1); this.R('#f0d0a0', fx + 1, fy - 1, 2, 1); }
          break;
        }
        case 'zSnow': { // Pulverschnee: Frostfläche, wirbelnde Flocken
          g.globalAlpha *= 0.35; this.disc(x, y, r, '#d4f6ff', r * 0.6); g.globalAlpha = Math.max(0.2, life);
          this.ringPx(x, y, r, r * 0.6, '#9fe7ff', 0.7);
          for (let i = 0; i < 6 + r; i++) { const a = t * 3 + i * 2.39, rr = r * (0.2 + ((i * 37) % 10) / 12), fall = (t * 0.9 + i * 0.173) % 1, fx = x + Math.cos(a) * rr, fy = y + Math.sin(a) * rr * 0.55 - 22 * (1 - fall); this.R(i % 3 ? '#ffffff' : '#9fe7ff', fx, fy, i % 5 ? 1 : 2, 1); }
          break;
        }
        case 'zFlowers': {
          g.globalAlpha *= 0.3; this.disc(x, y, r, P[2], r * 0.6); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + t * 0.6, fx = x + Math.cos(a) * r, fy = y + Math.sin(a) * r * 0.6; this.R('#2e9b3c', fx, fy, 1, 3); this.R(P[2], fx - 1, fy - 1); this.R(P[2], fx + 1, fy - 1); this.R(P[2], fx, fy - 2); this.R('#fff36b', fx, fy - 1); }
          break;
        }
      }
      g.globalAlpha = 1;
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

  const api = { VAR, atk, varOf, pickV, TRAP_P, SHIELD_P, PARA_DUR, Sim, simulate, makeFighter, Arena, TYPE_KEY, COL, SHINY_CD, DMG_SCALE, isIce, SIG, LOOK_COUNT, speciesKey, LEVEL_BONUS, ATTACKS, describe, tierOf, rarTier, rarMul, SAR_MUL, isSarId, sarFix, effDmg, cdFor, MEW_CD, ITEMS, ARENAS, inShape, inHaz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(typeof self !== 'undefined' ? self : this);
