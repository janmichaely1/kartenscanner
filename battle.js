// Kampfmodus: Free for all. Engine (Sim, ohne DOM, in Node testbar) + Pixel-Renderer (Arena).
(function (root) {
  // ---------- Engine ----------
  const TYPE_KEY = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'metal', Dragon: 'dragon', Colorless: 'normal', Fairy: 'fairy' };
  const COL = { fire: '#ff7a1f', water: '#3fa7ff', grass: '#4ccf4c', electric: '#ffe14d', psychic: '#d45bff', fighting: '#c8843f', dark: '#8a5dd0', metal: '#b4bccc', dragon: '#e0a030', normal: '#e8e8e8', fairy: '#ff8fd0', ice: '#9fe7ff' };
  const KB_PUSH = 0.75; // Rückstoß aller Effekte 25 % schwächer (Heranziehen bleibt)
  const RIP_DUR = 0.95; // s, so lange fliegen die Fetzen, wenn die Seelenketten eine Karte in der Luft zerreißen
  const SWALLOW = 2.6; // s, so lange zieht der Abgrundriss eine besiegte Karte unter die Arena
  const SLOTS = 10, SHINY_CD = 0.85, DMG_SCALE = 0.35, LEVEL_BONUS = 0.04;

  // Arenen (Form, Hindernisse, Geräte) und Umgebung: arenas.js
  const AR = typeof module !== 'undefined' && module.exports ? require('./arenas.js') : root.Arenas;
  const FIT = typeof module !== 'undefined' && module.exports ? require('./fit.js') : root.Fit; // welche Attacke zu welchem Pokémon passt
  const ALTER = typeof module !== 'undefined' && module.exports ? require('./alter.js') : root.Alter; // Altersbonus nach Erscheinungsjahr
  const SW = typeof module !== 'undefined' && module.exports ? require('./schwaechen.js') : root.Schwaechen; // Schwächen und Resistenzen, die im Kartendatensatz fehlen
  const SK = typeof module !== 'undefined' && module.exports ? require('./skills.js') : root.Skills; // Skilltree: Wirkung der Skills (skills.js)
  const NEU = typeof module !== 'undefined' && module.exports ? require('./neue-attacken.js') : root.NeueAttacken; // zwei neue Attacken je Typ: Werte, Texte, Verhalten (neue-attacken.js)
  NEU.fit(FIT);
  const { ARENAS, inPoly, inShape, inHaz, shapeCenter } = AR;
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
  // wide: Gebiet so viel breiter als sonst (oval), Höhe bleibt (v381, nur Gewittersturm)
  // storm: Gewitterwolken über einer Fläche, Blitze schlagen über die ganze Dauer verteilt ein
  // levitate: Gegner schweben n Sekunden hilflos in der Luft (keine Bewegung, kein Angriff) und knallen dann herunter (slam)
  // quake: nur diese Angriffe lassen den Bildschirm wackeln · ruhig: trotzdem nicht (quake zählt auch für Bäume und Hindernisse)
  // cdMul: Abklingzeit-Faktor des Angriffs (sonst Stufe 4–5: +10 %)
  const SLEEP_T = 2; // Schlaf: so viele Sekunden (Traumnebel, Finsternis, Sporenwolke); Regeln stehen bei sleep()
  const ATTACKS = {
    fire: [
      { n: 'Glut', arch: 'proj', typeP: 0.5 }, // v132: 50 % Verbrennungschance
      { n: 'Flammenwurf', arch: 'beam', range: 105, w: 13, delay: 0.5, mult: 0.95, vis: 'beamFlame' },
      { n: 'Feuerwirbel', arch: 'zone', range: 90, r: 27.27, cdFix: 5.3, dur: 2, tick: 0.4, mult: 0.9, pull: 12, from: 'proj', vis: 'zFire' },
      { n: 'Inferno', arch: 'multi', range: 75, r: 30, cnt: 6, sr: 13, gap: 0.12, fall: 0.4, delay: 0.4, mult: 0.5, knock: 10, drop: 'meteor', vis: 'boom', final: { r: 32, mult: 1.2, knock: 22, vis: 'nova' }, flash: true, shake: 0.4, cdFix: 5 },
      { n: 'Vulkan', quake: true, arch: 'volcano', range: 100, r: 31.8, delay: 1.5, mult: 1.15, knock: 26, from: 'volcano', vis: 'erupt', dur: 4.4, cnt: 16, vary: 4, fall: 0.75, sr: 11, bomb: 0.5, aim: 0.35, spread: 80, lava: 1.06, lr: 22.7, cdFix: 9, shake: 0.5, flash: true }
    ],
    water: [
      { n: 'Aquaknarre', arch: 'proj', range: 140, mult: 0.9, cdFix: 2.66 }, // v115: Reichweite 140
      { n: 'Blubbstrahl', cdFix: 3.3, arch: 'beam', range: 85, w: 11, glide: 190, chargeT: 0.3, delay: 0.2, mult: 0.85, vis: 'bubbles' }, // glide (v640): so schnell fliegen die Blasen nach vorn, jeder wird erst getroffen, wenn sie bei ihm ankommen. Dafür breiter (vorher 8)
      { n: 'Strudel', arch: 'zone', range: 90, r: 24, dur: 3, tick: 0.5, mult: 0.9, cdAdd: 1.2, pull: 24, from: 'proj', vis: 'zWhirl' },
      { n: 'Surfer', cdAdd: -0.24, arch: 'beam', range: 95, w: 18, delay: 0.5, mult: 0.7, knock: 24, ride: 65, vis: 'wave' },
      { n: 'Tsunami', quake: true, arch: 'beam', range: 190, w: 36, delay: 2, mult: 1.1, knock: 28, vis: 'wave', flood: true, shake: 0.35, flash: true, roll: 1.1 / 0.7, cdFix: 7 } // roll (v356): so lange rollt die Welle, seit v544 halb so schnell wie vorher; trifft jeden erst, wenn sie bei ihm ankommt. v118 (flood: rollt über Hindernisse hinweg): Riesenwelle wie Surfer, doppelt so breit und weit, ohne Mitreiten
    ],
    // Eis (Wasser-Pokémon, die nach Eis aussehen): schwach = kleine Pulverschnee-Stürme, stark = riesige Eisspeere
    ice: [
      // v225: Schneestoß in einem kurzen Kegel vor dem Anwender: trifft sofort alle darin, verlangsamt 2 s
      { n: 'Pulverschnee', arch: 'cone', range: 62, len: 77, ang: 0.56, delay: 0.2, mult: 0.75, slowFor: 2, vis: 'snowCone', cdFix: 3.14 },
      { n: 'Schneegestöber', arch: 'zone', range: 90, r: 18, dur: 2.5, tick: 0.5, mult: 1.15, slow: true, from: 'proj', vis: 'zSnow' },
      { n: 'Schneesturm', arch: 'zone', range: 95, r: 24, dur: 4 / 1.1, tick: 0.5, mult: 1.2, slow: true, iceFirst: 1.5, from: 'proj', vis: 'zSnow', cdAdd: 1.8 }, // v337: 4 s (Eis-Zonen × 1,1), 120 %, friert jeden Gegner beim ersten Treffer 1,5 s ein, Abklingzeit +1,5 s
      { n: 'Eisspeer', cdFix: 3.6, arch: 'sphere', pierce: true, spear: true, drag: true, range: 120, r: 11, fly: 0.75, speed: 190, chargeT: 0.7, delay: 0.05, mult: 0.4, pop: { r: 8, mult: 0.6 }, vis: 'spear2' }, // v373: im Flug 50 %, platzt am Ende (pop: Radius im Spiel, Schaden)
      // v116: Blizzard (vorher Eiszeit): −20 % Schaden, +30 % Fläche und Dauer, +1 s Abklingzeit; jetzt Standard, Gletscherspeer ist die Variante
      { n: 'Blizzard', quake: true, arch: 'zone', range: 100, r: 15.5, lane: 0.9, laneMax: 0.85, w: 22.1, dur: 5.4546, tick: 0.5, mult: 1.1, slow: true, from: 'lane', delay: 0.6, vis: 'zBlizzard', cdMul: 1.62, cdAdd: 3.06 } // v357: fegt in lane Sekunden geradlinig durch das Ziel (w = halbe Breite wie bei Strahlen) und weht dort weiter; v370: höchstens laneMax des Arenadurchmessers lang
    ],
    grass: [
      { n: 'Rasierblatt', arch: 'proj', range: 90, mult: 0.65, full: 0.1, fullEach: true, volley: 3, vgap: 0.3, pspeed: 216, cdFix: 3.9 }, // 3 Blätter nacheinander, jedes würfelt den Volltreffer selbst
      { n: 'Rankenhieb', arch: 'melee', range: 50, mult: 0.95, knock: -16, vis: 'vineWhip', stun: 1, cdFix: 2.64 }, // v138: betäubt 1 s; v298: 2,2 s Abklingzeit
      { n: 'Dornenfeld', cdFix: 5.4, arch: 'zone', range: 85, r: 28.6, dur: 3.75, tick: 0.5, mult: 1.1, root: true, from: 'ground', delay: 0.35, vis: 'zThorn' },
      // v213: großer Blätterwirbel (Radius × 3), wandert 4 s langsam über die Karte; Schaden verteilt auf die 4 s, Typ-Effekt Pflanze wirkt (v396), Abklingzeit 7,5 s bei Rückzug 2
      { n: 'Blättersturm', arch: 'zone', range: 85, r: 54.55, delay: 0.4, dur: 4, tick: 0.4, mult: 1.05, pull: 12, wander: 20, from: 'proj', vis: 'zLeafStorm', cdFix: 9 },
      // v100: riesiger Sonnenstrahl knallt leicht schräg aus dem Himmel auf eine Stelle
      { n: 'Solarstrahl', cdFix: 6.7, sunCd: 3.6, arch: 'aoe', range: 130, r: 30.9, delay: 0.8, mult: 1.8, knock: 16, from: 'sky', vis: 'solarFall', shake: 0.35, flash: true }
    ],
    electric: [
      { n: 'Funke', arch: 'proj', range: 100, mult: 0.6, cdFix: 2.24 },
      { n: 'Kettenblitz', arch: 'chain', zip: 280, range: 110, cnt: 3, jump: 55, mult: 0.35, delay: 0.15, cdFix: 2.5, vis: 'chain' },
      { n: 'Lähmfeld', arch: 'zone', range: 100, r: 30, dur: 3, tick: 0.5, mult: 0.61, para: 0.5, from: 'proj', delay: 0.4, vis: 'zMagnet' },
      // v226 (vorher Donnerschlag, Fläche): Nahkampf-Hieb, zu Kampfbeginn sofort bereit (ready, bis v572 stattdessen 2 Aufladungen); betäubt 1 s, starker Rückstoß, lähmt weiter zu 40 %
      { n: 'Blitzfäuste', arch: 'melee', range: 36, dash: true, ready: true, mult: 0.75, knock: 28, stun: 1, typeP: 0.4, vis: 'thunderSlash', shake: 0.22, cdFix: 2.88 },
      { n: 'Gewittersturm', quake: true, arch: 'zone', storm: true, range: 120, r: 64.5, wide: 1.2, dur: 5, tick: 5 / 15, bolts: 1, sr: 9, bolt: 0.6, boltStun: 0.1, aim: 0.3, mult: 0, move: 8, from: 'cloud', delay: 1.5, vis: 'zThunder', cdFix: 9 }
    ],
    psychic: [
      { n: 'Psystrahl', cdFix: 3.6, arch: 'beam', range: 85, w: 7, chargeT: 0.3, delay: 0.2, mult: 1.0, vis: 'beamPsy' },
      { n: 'Gedankenwelle', arch: 'aoe', self: true, r: 32, delay: 0.35, mult: 0.8 / 1.15, cdPlus: 1.5, knock: 8, typeP: 0.3, from: 'self', vis: 'mindRing', selfShield: 3 },
      { n: 'Telekinese', cdFix: 4.1, arch: 'aoe', range: 110, r: 22.55, delay: 0.8, mult: 0.7, knock: 0, lift: true, from: 'lift', vis: 'slam', shake: 0.2 },
      { n: 'Schwebebann', arch: 'aoe', range: 110, r: 20, delay: 0.7, mult: 0.4, knock: 0, levitate: 2, slam: 0.7, from: 'rune', vis: 'levitate', cdMul: 1.35, shake: 0.15 },
      { n: 'Zukunftssicht', arch: 'aoe', range: 120, r: 34, delay: 1.1, mult: 1.3, knock: 0, floatFor: 0.5, cdFix: 5.4, from: 'rune', vis: 'pillar', flash: true, shake: 0.3 }
    ],
    fighting: [
      { n: 'Steinwurf', arch: 'proj', range: 65, air: 0.25, stun: 0.5, fat: 2, mult: 1.3, cdFix: 2.5 }, // betäubt 0,5 s; air = fliegt so viele Sekunden länger; fat = Stein so viel größer, trifft auch so viel weiter
      { n: 'Kraftschlag', arch: 'melee', range: 32, mult: 1.2, full: 0.4, knock: 26, vis: 'punch', shake: 0.15 },
      { n: 'Felsgrab', cdFix: 3.6, arch: 'aoe', range: 90, r: 20, stones: 3, stun: 2, delay: 0.85, mult: 0.9, knock: 20, from: 'sky', fall: 'boulder', vis: 'quake', shake: 0.4, boulder: 3 }, // v292: 3 Felsen (einer aufs Ziel, zwei daneben), jeder Gegner wird höchstens einmal getroffen
      { n: 'Erdbeben', arch: 'aoe', self: true, r: 77.3, delay: 0.4, mult: 0.8, multMax: 1.2, from: 'self', vis: 'quake', shake: 0.45, slowFor: 1, cdFix: 5.8 }, // multMax: Schaden je Einsatz zufällig zwischen mult und multMax; v126: doppelte Fläche, verlangsamt 1 s
      { n: 'Gigaschlag', quake: true, arch: 'aoe', self: true, dash: true, r: 32, delay: 0.75, mult: 1.5, knock: 30, from: 'dash', vis: 'gigaPunch', shake: 0.5, flash: true, cdFix: 4.8 }
    ],
    dark: [
      { n: 'Schattenklaue', cdFix: 2.9, arch: 'melee', range: 34, mult: 1, full: 0.3, knock: 8, vis: 'claws' }, // v903: 30 % Volltreffer statt 10 % doppeltem Schaden; v121: Nahkampf statt Geschoss
      { n: 'Finsterpuls', arch: 'aoe', self: true, r: 45, delay: 0.35, mult: 0.8, paraFix: 2, knock: 10, from: 'self', vis: 'darkPulse' }, // v102: Fläche +50 % (r 30 → 45)
      { n: 'Schwarzes Loch', arch: 'zone', range: 40, r: 31.82, dur: 3, tick: 3 / 7, mult: 0.9, pull: 51, from: 'proj', vis: 'zHole', cdFix: 8 }, // 7 Treffer
      { n: 'Seelenraub', arch: 'chain', range: 100, cnt: 3, jump: 50, mult: 1, half: true, delay: 0.2, drain: 0.15, soulUp: 0.5, vis: 'chain', cdMul: 1.728 }, // half: Schaden halbiert sich mit jedem weiteren Ziel (100, 50, 25 %); heilt sich um 15 % des Schadens statt Teamkollegen
      { n: 'Finsternis', quake: true, arch: 'zone', self: true, r: 54.55, dur: 5.5, grow: 2.5, tick: 0.375, mult: 0.8, sleep: SLEEP_T, sleepNot: 'dark', from: 'self', delay: 0.4, gloom: 0.2, gloomEvade: 0.2, vis: 'zGloom', cdFix: 10.5 } // v370: geht vom Anwender aus, wächst in 2,5 s auf Radius 60, liegt dann 3 s; Finsternis-Pokémon darin (beider Seiten): +30 % Schaden und Ausweichen
    ],
    metal: [
      { n: 'Stahlklingen', arch: 'melee', range: 34, mult: 1.2, knock: 10, vis: 'triSlash' }, // v106: Nahkampf, 120 %
      { n: 'Eisenschweif', cdFix: 4, arch: 'melee', range: 34, mult: 1.2, knock: 20, fling: 0.2, vis: 'swing', selfShield: 3 },
      { n: 'Klingenwirbel', arch: 'zone', self: true, attach: true, r: 24, dur: Infinity, tick: 0.4, blades: 4, bladeCut: 0.1, bladeSpd: 0.1, mult: 0.6, delay: 0.1, vis: 'zBlades', cdFix: 3.1 }, // v163: Klingen kreisen, jeder Treffer (60 %, bis v331 70 %) verbraucht eine; solange welche kreisen −10 % erlittener Schaden (vorher 15 %) und 10 % schneller; Abklingzeit (fest 2 s) startet erst nach der letzten Klinge
      { n: 'Schwertregen', cdFix: 3.92, full: 0.25, fullEach: true, arch: 'multi', range: 90, r: 31.8, cnt: 9, sr: 14.55, gap: 0.125, fall: 0.3, delay: 0.3, mult: 0.6, knock: 6, drop: 'sword', vis: 'sparks' },
      { n: 'Titanhammer', quake: true, arch: 'aoe', range: 90, r: 34, delay: 1.75, mult: 1.5, knock: 26, from: 'sky', fall: 'hammer', vis: 'hammerHit', shake: 0.5, flash: true, boulder: 2.5, rest: 'hammer' }
    ],
    dragon: [
      { n: 'Drachenatem', arch: 'proj', range: 77, mult: 1.32, cdFix: 3.12 }, // v418: 132 % (vorher 120 %), Reichweite 77 (vorher 70)
      { n: 'Drachenklaue', arch: 'melee', range: 34, mult: 1.2, full: 0.3, vis: 'triSlash' }, // v903: kein Ansturm mehr
      { n: 'Drachenpuls', cdFix: 3.6, arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 1.15, knock: 14, from: 'proj', vis: 'boom', shake: 0.2 },
      { n: 'Drachenwirbel', arch: 'zone', range: 90, r: 24, dur: 3, tick: 0.375, mult: 1.2, pull: 20, move: 22, from: 'self', delay: 0.3, vis: 'zDragon' },
      { n: 'Draco Meteor', quake: true, arch: 'multi', range: 110, r: 36, cnt: 5, sr: 32, gap: 0.14, fall: 0.45, delay: 0.5, mult: 0.66, knock: 14, drop: 'comet', vis: 'boom', flash: true, shake: 0.4, cdFix: 6, cdGrow: 1.8 } // v129: jeder Einschlag mit 4-facher Fläche (Radius ×2), 66 % je Meteor; v162: +1 s Abklingzeit
    ],
    normal: [
      { n: 'Sternschuss', arch: 'proj', twin: true, sure: true, mult: 0.55 }, // v112: trifft immer 2 Gegner (Ziel + nächster weiterer Gegner)
      { n: 'Turbodash', arch: 'dashline', range: 70, len: 86, w: 13, delay: 0.32, mult: 0.8, knock: 14, vis: 'dashLine', shake: 0.12 },
      { n: 'Schallwelle', arch: 'aoe', self: true, r: 35.55, delay: 0.2, mult: 1.1304, cdFix: 3.5, knock: 18, from: 'self', vis: 'sound' },
      { n: 'Wirbelwind', arch: 'zone', range: 80, r: 30.36, dur: 2.6, tick: 0.45, mult: 1, move: 27.5, cdAdd: 0.5, from: 'self', delay: 0.3, vis: 'zWind' },
      { n: 'Hyperstrahl', arch: 'beam', range: 168, w: 21, delay: 1.0, mult: 1.5, knock: 36, vis: 'beamHyper', flash: true, shake: 0.35, cdMul: 1.8, cdAdd: 3.6 }, // v189: 50 % breiter, 20 % weiter, 1 s Aufladen · v101: Schaden +10 %, Rückstoß +50 %, Abklingzeit +3 s
    ],
    fairy: [
      { n: 'Herzschuss', arch: 'proj', mult: 0.75, full: 0.15, drain: 0.2, cdFix: 2.8 },
      { n: 'Feenstaub', cdFix: 3.66, arch: 'aoe', range: 80, r: 20, delay: 0.55, mult: 0.8, sleepAim: SLEEP_T, from: 'proj', vis: 'glitter' },
      { n: 'Mondglanz', cdFix: 3.6, arch: 'aoe', range: 100, r: 18, delay: 0.7, mult: 1.05, heal: 0.08, from: 'sky', fall: 'moon', vis: 'moonbeam' },
      { n: 'Feenringe', arch: 'rings', range: 90, cnt: 2, delay: 0.35, fly: 150, dur: 3.5, ticks: 7, mult: 0.3, pop: 1.2, cut: 0.5, from: 'rings', vis: 'ringPop', cdFix: 6.6 }, // v414 (ersetzt Feenring): je ein Ring legt sich um bis zu 2 Gegner; greift der Gegner an, halbiert der Ring diesen Schaden und löst sich auf (cut), sonst platzt er nach dur (pop)
      { n: 'Sternenregen', arch: 'multi', range: 100, r: 54.55, cnt: 10, sr: 15.45, gap: 0.183, fall: 0.35, delay: 0.35, mult: 0.5, knock: 8, heal: 0.15, starLuck: 0.25, starDur: 2, drop: 'star', vis: 'glitter', shake: 0.2, cdFix: 5 }
    ]
  };

  // Zweite Variante je Typ und Stufe (zusammen 10 Angriffe pro Typ). Jede Karte hat fest eine der beiden (varOf).
  // allyHeal: heilt dein nächstes anderes Pokémon (nie sich selbst) um diesen Anteil seiner max. KP · bubble: Projektilschild (s), blockt den nächsten Angriff ganz und platzt (50 % Schaden an Gegnern in der Nähe)
  // trap: Stachelfalle, löst einmal beim ersten Gegner aus (Dauer, Schaden, Reichweite: siehe v241) · para: Lähmungschance (3 s: 30 % langsamer, 30 % längere Abklingzeit)
  const VAR = {
    fire: [
      { n: 'Glutfalle', arch: 'trap', cdFix: 8.5, range: 80, r: 18.18, dur: 7, mult: 0.8, from: 'proj' },
      { n: 'Hitzewelle', arch: 'aoe', self: true, r: 30.04, delay: 0.35, mult: 0.9565, knock: 14, from: 'self', vis: 'nova' },
      { n: 'Glutschild', arch: 'aoe', self: true, r: 34, delay: 0.3, mult: 0.3333, knock: 10, from: 'self', vis: 'boom', bubble: 8, cdFix: 3.5 },
      // v350: Loderklinge ersetzt Flammensäule: lädt chargeT auf, rast dann höchstens len weit bis vor das Ziel (delay, Breite w, mult, verbrennt), am Ende Hieb im Halbkreis nach vorn (r, slash)
      { n: 'Loderklinge', arch: 'runblade', range: 60.5, len: 55, w: 10, r: 13.6, chargeT: 1, delay: 0.2, mult: 0.3, slash: 1.5, knock: 8, burnAlways: true, typeP: 0, vis: 'emberCut', shake: 0.2, cdFix: 6.6 },
      // v98: beschwört 4 Feuerwirbel irgendwo auf der Karte, die 5 s langsam umherwandern; Abklingzeit 8 s bei Rückzug 2 (Stufe 5)
      { n: 'Feuersturm', quake: true, arch: 'zone', range: 100, r: 13, dur: 6, tick: 0.4, mult: 0.9, pull: 12, swarm: 6, wander: 16.8, from: 'self', delay: 0.5, vis: 'zFire', cdMul: 1.952 }
    ],
    water: [
      { n: 'Blasenschild', arch: 'proj', mult: 0.625, bubble: 8, cdFix: 4.2, wash: 0.05 }, // v387: wash = löscht beim Einsatz die eigene Verbrennung und heilt so viel der eigenen max. KP
      { n: 'Heilwasser', cdFix: 3.5, arch: 'beam', range: 85, w: 13, delay: 0.5, mult: 0.5, allyHeal: 0.05, cleanse: 2, vis: 'beamBubble' }, // v136: heilt nur noch 5 %, befreit wie Lebenstau bis zu 2 eigene Pokémon von allen Zuständen
      { n: 'Wasserfalle', arch: 'trap', cdFix: 5.71, range: 90, r: 18.18, dur: 7, mult: 0.9333, slow: true, from: 'proj' },
      { n: 'Heilregen', arch: 'aoe', range: 100, r: 30, delay: 0.6, mult: 0.5, allyHeal: 0.12, from: 'ground', vis: 'glitter', cdMul: 0.84 },
      { n: 'Hydropumpe', cdAdd: 0.6, quake: true, arch: 'beam', range: 160, w: 13, delay: 1.3, mult: 1.5, knock: 30, vis: 'beamBubble', shake: 0.35, flash: true, cdMul: 1.5 }
    ],
    ice: [
      { n: 'Eisspitzen', arch: 'trap', cdFix: 6, range: 85, r: 18.18, dur: 7, mult: 1, slow: true, iceAfter: 1.5, from: 'proj' },
      { n: 'Zapfenpanzer', arch: 'zone', attach: true, range: 60, r: 22.75, dur: Infinity, tick: 0.5, blades: 6, bladeCut: 0, ward: 2, wardP: 0.2, spin: 0.9, typeP: 0, mult: 0.55, boost: 1, from: 'self', delay: 0.3, vis: 'zIcicles', cdFix: 2, varP: 0.225 }, // v424: Zapfen (seit v427 6) kreisen wie beim Klingenwirbel; jeder trifft einmal (42 %) oder wehrt einen Angriff ganz ab und ist dann weg; ward: getroffene Gegner und abgewehrte Nahkämpfer frieren mit Chance wardP so lange ein; spin: Tempo beim Kreisen
      { n: 'Frostdornen', arch: 'trap', cdFix: 6, range: 95, r: 18.18, dur: 8, mult: 1, iceAfter: 2, from: 'proj' },
      // v99: Wolken über dem Feld, 10 Einschläge zu je 80 %, Fläche 50 % größer, Einschläge 20 % länger, Abklingzeit +30 %
      { n: 'Hagelschauer', arch: 'multi', range: 100, r: 63.7, cnt: 15, vary: 3, stun: 0.2, sr: 16.55, gap: 0.22, drift: 18, fall: 0.36, delay: 0.35, mult: 0.8, drop: 'hail', vis: 'hailHit', cloud: true, cdUp: 1.3 },
      // v97: riesiger Eiszapfen wächst langsam aus dem Boden und schiebt alles zur Seite; Abklingzeit 5 s bei Rückzug 2 (Stufe 5)
      { n: 'Gletscherspeer', quake: true, arch: 'aoe', range: 100, r: 32, delay: 1.3, mult: 0.8, core: 13 / 35.2, coreMult: 2.5, knock: 34, from: 'ground', vis: 'glacier', shake: 0.6, flash: true, cdFix: 7.2 } // Mitte: 13 im Spiel (core = Anteil des Radius, 32 × 1,1 = 35,2) 250 %, außenrum überall 80 %
    ],
    grass: [
      { n: 'Dornensaat', arch: 'trap', trapRange: 52, r: 18.18, dur: 7, mult: 0.6667, root: 1.5, rootAfter: true, cdFix: 5.2, from: 'proj' },
      { n: 'Lebenstau', arch: 'beam', range: 90, w: 8, delay: 0.35, mult: 0.5, cleanseOne: 1, typeP: 0, vis: 'beamSolar', cdMul: 0.55 }, // v407: befreit sich selbst und ein anderes eigenes Pokémon in Reichweite von je einem Effekt (dem schlimmsten)
      { n: 'Blütenschild', arch: 'aoe', self: true, r: 34, delay: 0.4, mult: 0.625, knock: 10, from: 'self', vis: 'bloom', bubble: 8, cdFix: 4.56 },
      { n: 'Lianenpeitsche', arch: 'chain', range: 100, cnt: 4, jump: 55, mult: 0.59, delay: 0.2, vis: 'chain', stun: 1, cdAdd: 0.6 },
      { n: 'Urwald', quake: true, arch: 'zone', range: 95, r: 51, dur: 4, tick: 0.5, mult: 1.1, root: true, from: 'ground', delay: 0.4, vis: 'zThorn', cdFix: 8.5, trees: 3 } // lässt 3 Bäume wachsen, die bis Kampfende stehen; hält 4 s fest
    ],
    electric: [
      { n: 'Donnerwelle', cdFix: 3.9, arch: 'proj', range: 150, mult: 0.8 / 1.15, para: 1, stun: 0.5, stunToo: true }, // 80 % im Spiel („Welle“ × 1,15); stunToo: betäubt und lähmt
      { n: 'Spannungsfalle', arch: 'trap', cdFix: 5.74, range: 90, r: 18.18, dur: 7, mult: 0.8, para: 1, from: 'proj' },
      { n: 'Voltschild', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 0.75, knock: 14, from: 'self', vis: 'mindRing', bubble: 8, cdFix: 4.2 },
      // v358 (ersetzt Blitzgewitter): rast im Z durch die Gegner (3 Bahnen, a = Länge, b = Versatz, je Bahn leg Sekunden), jeder Gegner höchstens ein Treffer; kostet 15 % der max. KP (Wunsch von Jan, 1.1.2027, vorher 10 %), danach selfPara Sekunden selbst gelähmt
      { n: 'Volttackle', arch: 'zigzag', range: 60, a: 87, b: 51, w: 10, leg: 0.165, delay: 0.3, mult: 1.15, knock: 10, stun: 0.75, recoil: 0.15, selfPara: 5, vis: 'voltLeg', shake: 0.12, cdFix: 6.4 },
      { n: 'Blitzkanone', quake: true, arch: 'beam', range: 140, w: 12, chargeT: 1.2, delay: 0.8, mult: 1.8, knock: 22, para: 0.6, vis: 'beamHyper', flash: true, shake: 0.35, cdMul: 1.6, cdAdd: 0.6 } // v139: 180 %, +0,5 s Abklingzeit
    ],
    psychic: [
      { n: 'Barriere', arch: 'proj', mult: 0.6, bubble: 8, cdMul: 1.38 },
      { n: 'Heilwunsch', arch: 'proj', mult: 0.3, allyHeal: 0.1, cdFix: 2.28 },
      { n: 'Psychofalle', arch: 'trap', cdFix: 6, range: 100, r: 18.18, dur: 7, mult: 0.7333, floatAfter: 2, from: 'proj' },
      { n: 'Gedankenheilung', arch: 'aoe', range: 110, r: 26, delay: 0.6, mult: 0.6, allyHeal: 0.14, from: 'rune', vis: 'mindRing', cdMul: 1.11 },
      { n: 'Psychosturm', quake: true, ruhig: true, arch: 'multi', range: 110, r: 36, cnt: 7, sr: 13, gap: 0.1, fall: 0.25, delay: 0.4, mult: 0.52, knock: 10, drop: 'star', vis: 'mindRing', final: { r: 34, mult: 0.62, knock: 18, vis: 'pillar' }, flash: true, shake: 0.3 }
    ],
    fighting: [
      { n: 'Spitzsteine', arch: 'trap', cdFix: 6, range: 80, r: 18.18, dur: 8, mult: 0.8, toss: 40, tossHp: 0.05, from: 'proj' },
      { n: 'Abwehrhaltung', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 0.7, knock: 18, from: 'self', vis: 'spinKick', bubble: 8, cdMul: 1.25, trCd: 0.9615 },
      { n: 'Sprungkick', cdFix: 4, full: 0.2, arch: 'aoe', range: 70, r: 22, delay: 0.7, mult: 1.2, knock: 24, from: 'leap', leap: true, vis: 'quake', shake: 0.25 },
      { n: 'Kreuzhieb', arch: 'melee', range: 36, trCd: 0.7, cdAll: 0.7, mult: 0.72, dbl: 0.5, knock: 22, vis: 'punch', shake: 0.2 },
      { n: 'Bergsturz', quake: true, arch: 'aoe', range: 100, r: 34, delay: 1.0, mult: 1.7, fallT: 0.5625, knock: 26, from: 'sky', fall: 'boulder', vis: 'quake', shake: 0.45, boulder: 3, flash: true, cdFix: 7.2 },
    ],
    dark: [
      { n: 'Giftspitzen', arch: 'trap', cdFix: 6.5, range: 80, r: 18.18, dur: 8, mult: 0.4667, gifts: 5, typeP: 0, from: 'proj' }, // gifts: Stapel Gift beim Auslösen (statt des zufälligen Typ-Effekts)
      // v140: Hinterhalt ersetzt Schattenschild (gleiche Karten: varP 22,5 %): verschwindet im Schatten, taucht hinter dem Ziel auf und schlägt zu; +50 % gegen Ziele unter 50 % KP
      { n: 'Hinterhalt', arch: 'melee', blink: true, range: 90, delay: 0.25, mult: 1, knock: 8, lowBonus: 0.5, vis: 'claws', varP: 0.225 },
      { n: 'Finsterkralle', cdFix: 3.6, arch: 'dashline', range: 75, len: 78, w: 11, delay: 0.3, mult: 0.85, full: 0.1, knock: 0, stun: 1, stunP: 0.1, vis: 'phantomDash' },
      { n: 'Schattenfesseln', arch: 'bonds', range: 999, delay: 0.45, wait: 3, dur: 3, tick: 1, w: 6, gap: 50, mult: 0.84, field: 0.3, stun: 0.5, knock: 0, from: 'self', vis: 'bondNova', cdFix: 7.2 }, // v338 (ersetzt Nachtfall): 3 zufällige Punkte in der Arena, nach 3 s schießt von jedem ein Strahl zum nächsten (Dreieck), 1 Takt je Sekunde; field = Schaden je Takt für alle im Dreieck, die gerade kein Strahl trifft (v373); w = halbe Breite wie bei allen Strahlen; gap = Mindestabstand der Punkte
      // v105: 140 % Schaden; Gegner im Riss mit weniger als 10 % KP werden unter die Karte gezogen und stürzen ab
      { n: 'Abgrundriss', quake: true, arch: 'aoe', range: 90, r: 27.5, delay: 1.0, mult: 1.5, cdFix: 6.6, abyss: 0.1, root: 3, from: 'rift', vis: 'rift', shake: 0.55, flash: true, darken: 0.9 }
    ],
    metal: [
      { n: 'Stahlschild', cdFix: 4.2, arch: 'proj', mult: 0.8 / 1.2, bubble: 8 },
      // v108: Klingenwurf ersetzt Krähenfüße: blitzschnelle Klinge (0,1 s), 50 %, danach 1 s doppelt so schnell; Abklingzeit 1 s bei Rückzug 2
      { n: 'Klingenwurf', cdFix: 1.8, arch: 'proj', range: 80, mult: 0.6, delay: 0.1, pspeed: 320, boost: 1 },
      { n: 'Magnetbombe', cdFix: 4, arch: 'aoe', range: 90, r: 20, sog: { r: 30, t: 0.5, v: 60 }, typeP: 0, delay: 0.6, mult: 1.1, knock: 16, from: 'proj', vis: 'boom' }, // sog: zieht erst t Sekunden lang alle im Radius r zur Mitte (v = Tempo), dann die Explosion
      { n: 'Stahlstrahl', cdFix: 5.5, arch: 'beam', range: 140, w: 14, delay: 0.5, mult: 1, shieldUp: 0.5, knock: 12, vis: 'beamHyper' }, // shieldUp: so viel mehr Schaden, wenn der Anwender beim Abfeuern einen Schild, Projektilschild oder Stahlpanzer hat
      { n: 'Eisenfestung', quake: true, ruhig: true, arch: 'aoe', self: true, r: 40, delay: 0.5, mult: 1.5, knock: 30, from: 'self', vis: 'fortress', fort: { n: 3, dur: 5, rad: 24, bounce: 1, cut: 0.5, slow: 0.5 }, shake: 0.45, flash: true, cdFix: 8 } // v146: Stahlkuppel als eigene Grafik; v335: wirft 5 s lang alle Projektile zurück (voller Schaden), solange 50 % weniger erlittener Schaden und 50 % langsamer; 150 % Schaden, 8 s Abklingzeit; n = Schildplatten im Bild
    ],
    dragon: [
      // v135: Drachenbrüllen ersetzt Drachenschild (gleiche Karten: varP 22,5 %): Fläche um sich, 40 %, alle eigenen im Radius +20 % Schaden für 2,5 s, feste Abklingzeit 4,5 s
      { n: 'Drachenbrüllen', arch: 'aoe', self: true, r: 54.55, delay: 0.5, mult: 0.7, knock: 0, from: 'roar', vis: 'dragonRoar', shake: 0.5, fear: 2, rally: 0.25, rallyDur: 3, cdFix: 5, varP: 0.225 }, // v418: Drachengeist brüllt; fear: Getroffene fliehen und greifen so lange nicht an
      { n: 'Schuppenfalle', arch: 'trap', cdFix: 6, range: 85, r: 18.18, dur: 7, mult: 1, from: 'proj' },
      { n: 'Drachenstoß', cdFix: 3.6, arch: 'dashline', range: 75, len: 84, w: 13, delay: 0.35, mult: 0.7, knock: 28, vis: 'dashLine' },
      { n: 'Drachenodem', cdFix: 4.2, arch: 'beam', range: 110, w: 7, delay: 0.5, mult: 1.5, knock: 14, vis: 'beamFlame' },
      { n: 'Drachenzorn', arch: 'melee', range: 25, mult: 0.9, knock: 10, vis: 'bigSlash', cdFix: 3, full: 0.3, rage: 0.3, haste: 1, walkCd: true } // v130: Nahkampf, wird mit jedem Einsatz im Kampf um 30 % stärker, danach 1 s doppelt so schnell; Abklingzeit 2,5 s, 30 % Volltreffer (v411)
    ],
    normal: [
      { n: 'Fürsorge', arch: 'proj', range: 65, mult: 0.25, allyHeal: 0.1, cdFix: 1.5 },
      { n: 'Schutzschild', arch: 'proj', mult: 0.7, bubble: 8, cdMul: 1.21 },
      { n: 'Lähmblick', arch: 'aoe', range: 90, r: 22, delay: 0.5, mult: 0.5, para: 1, cdAdd: -0.5, from: 'proj', vis: 'sound' },
      { n: 'Überschallknall', arch: 'boom', self: true, r: 50, delay: 0.5, waves: 3, lastR: 2, gap: 0.4, grow: 0.45, mult: 0.35, knock: 40, from: 'self', vis: 'sound', cdFix: 8.61 }, // v342 (ersetzt Krawall): 3 Schallringe laufen nacheinander nach außen und treffen, wenn sie den Gegner erreichen; nur der letzte stößt weg
      { n: 'Riesenstampfer', quake: true, arch: 'aoe', range: 70, r: 34, delay: 1.0, mult: 1.3, knock: 28, from: 'leap', leap: true, vis: 'quake', shake: 0.5, flash: true, cdMul: 1.5, cdAdd: -0.5, trCd: 0.904 }
    ],
    fairy: [
      { n: 'Sanftkuss', cdFix: 2.64, arch: 'proj', mult: 0.3, confuse: 1, allyHeal: 0.1 },
      { n: 'Glitzerblase', arch: 'proj', mult: 0.55, bubble: 8, bubbleAlly: 1, cdFix: 6 }, // bubbleAlly: das nächste eigene Pokémon bekommt den Projektilschild auch
      { n: 'Glücksduft', arch: 'zone', self: true, r: 68.2, dur: 4, tick: 1, mult: 0.35, luck: 0.1, charm: 0.5, delay: 0.4, from: 'self', vis: 'zScent', cdFix: 9.6 }, // v406 (ersetzt Feenfalle): duftender Glitzernebel, bleibt am Startpunkt liegen; luck: Volltrefferchance für eigene Pokémon darin, charm: Chance je Gegner (ein Wurf je Einsatz) auf verwirrt und gelähmt
      { n: 'Heilglocke', arch: 'zone', self: true, attach: true, r: 72.73, dur: 3, tick: 1, perTick: true, mult: 0.1, teamHeal: 0.05, typeP: 0, delay: 0.4, from: 'self', vis: 'zBell', cdFix: 9 }, // v295: Zone um dich, 3 Schläge (1 je s): Gegner 10 %, eigene Pokémon (auch du) +5 % der max. KP
      { n: 'Mondsegen', arch: 'aoe', range: 130, r: 45.45, delay: 0.5, mult: 1, cleanseAll: true, from: 'sky', vis: 'moonRay', shake: 0.35, flash: true, cdFix: 6.5 }
    ]
  };
  for (const k in VAR) for (const d of VAR[k]) { if (d.arch === 'trap') d.vis = 'zSpikes'; if (d.bubble && !d.cdMul) d.cdMul = 1.5; } // Schild-Attacken laden länger
  // Sonder-Attacken: dritte Möglichkeit je Typ und Stufe (Variante 2), bekommen EXTRA_P der Karten (je zur Hälfte aus Standard und Variante)
  // soulChain: lila Ketten fahren von links und rechts auf ein Ziel, die Karte reißt 1 s in zwei Hälften und nimmt dann pct seiner max. KP Schaden
  const EXTRA = {
    psychic: [null, null, null, null, { n: 'Seelenketten', arch: 'soulChain', range: 110, delay: 0.6, chain: 0.35, split: 1.0, pct: 0.66, from: 'rune', vis: 'soulChain', cdMul: 2.108, cdAdd: 1, shake: 0.4, flash: true }]
  };
  const EXTRA_P = 0.25;
  // Angriff nach Typ, Stufe und Variante (0 = Grundangriff, 1 = zweite Variante, 2 = Sonder-Attacke)
  // v als Text = Aussehen-Attacke (SIG)
  const atk = (k, tier, v) => typeof v === 'string' ? SIG[v] : (v === 2 ? EXTRA[k] : v ? VAR[k] : ATTACKS[k])?.[tier - 1];
  // Variante einer Karte: fest nach Karten-ID
  // Fallen-Varianten sind selten (TRAP_P), Schild-Varianten etwas seltener (SHIELD_P), sonst 50 % der Karten/Würfe
  const TRAP_P = 0.15, SHIELD_P = 0.3;
  const SCHILD = d => /schild/i.test(d && d.n || ''), SCHILD_P = 0.75; // v95: Attacken mit „Schild“ im Namen 25 % seltener
  function pickV(k, tier, r) { const d = VAR[k] && VAR[k][tier - 1]; if (EXTRA[k] && EXTRA[k][tier - 1] && (r % 0.5) >= 0.5 * (1 - EXTRA_P)) return 2; return r < (!d ? 0.5 : d.varP != null ? d.varP : d.arch === 'trap' ? TRAP_P : d.bubble || d.fort ? SHIELD_P * (SCHILD(d) ? SCHILD_P : 1) : 0.5) ? 1 : 0; }
  function varOf(c, k, tier) { const s = String(c.cid || c.id || c.name || ''); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    const bit = (h >>> 3) & 1; if (!k) return bit;
    return pickV(k, tier, (bit ? 0 : 0.5) + ((h >>> 4) % 1000) / 2000); } // bit 1 ↔ r < 0.5: andere Karten behalten ihre Variante
  // Bäume (Laubbaum, Tanne, Palme): wenn sie zerstört werden, kippen sie zur Seite um
  const TREES = new Set(['tree', 'pine', 'palm', 'deadtree']), TREE_FALL = 0.35, TREE_LEN = 38, TREE_DMG = 0.2, TREE_STUN = 0.5, TOWER_FALL = 0.8, TOWER_LEN = 54; // Glockenturm (Ruinendorf): fällt langsamer und reicht weiter
  // Tränke (Traineritem, Jan, 31.12.2026): f.potion = Stufe 1 bis 5. n Name, heal Anteil der max. KP, c Farbe. Die Top-Genesung befreit auch von allen Zuständen
  const TRANK = [{ n: 'Trank', heal: 0.2, c: '#a06cf0' }, { n: 'Supertrank', heal: 0.35, c: '#f08a3c' }, { n: 'Hypertrank', heal: 0.5, c: '#f0508c' }, { n: 'Top-Trank', heal: 0.75, c: '#3f9cf0' }, { n: 'Top-Genesung', heal: 1, c: '#2fbf86', frei: true }];
  const CURE_EVERY = 3; // Hyperheiler: Sekunden zwischen zwei Heilungen
  const PARA_DUR = 3, PARA_LONG = 5, PARA_SLOW = 0.7, PARA_CD = 1.3, SLOW_TEMPO = 0.5, POP_MUL = 0.5, POP_R = 30; // Lähmung ohne Zeitangabe 3 s (v701, vorher 5), mit Skill E2 5 s; Verlangsamung bremst nur das Laufen (v701); Projektilschild platzt mit 50 % Schaden
  // Temposchub (`boost: 1` bei einer Attacke): danach 1 s lang 75 % mehr Lauftempo (bis v418: 2 s, 25 %); erneuert sich, stapelt nicht mit sich selbst, wirkt zusätzlich zu anderem Tempo
  // Schild −30 % Schaden, Stahlpanzer (Typ-Effekt Metall) −15 %; beide zusammen: nur der stärkere zählt
  const steelCut = f => f.sk && f.sk.M1 ? STEEL_M1 : STEEL_CUT, schildCut = (f, t) => f.st.lingan > t ? 0.5 : f.st.shield > t ? 0.3 : 0, shieldCut = (f, t) => STEEL_ADD ? 1 - schildCut(f, t) - (f.st.steel > t ? steelCut(f) : 0) : f.st.shield > t ? 1 - schildCut(f, t) : f.st.steel > t ? 1 - steelCut(f) : 1;
  const BOOST = { mul: 1.75, dur: 1 }, boosted = (f, t) => !!f.st.boost && t >= f.st.boost.from && t < f.st.boost.until;
  // Stufe aus dem stärksten Angriff der echten Karte
  // ---- Signatur-Attacken nach Aussehen (2 je Typ) ----
  // Passt das Pokémon zu einer Aussehen-Liste und der Kartentyp zur Attacke, ersetzt sie die Stufen-Attacke.
  // Stärke bleibt an den Kartenschaden gebunden (mult), schwere Attacken laden länger (cdMul).
  // leap: Angreifer springt aufs Ziel · Optik angelehnt an Pixel-Effektpakete (Slashes, Impacts, Staub) von itch.io
  const SIG = {
    fireMane: { k: 'fire', n: 'Flammenmähne', arch: 'zone', attach: true, aura: true, range: 60, r: 25, dur: 5, tick: 0.5, perTick: true, mult: 0.3, burnAlways: true, typeP: 0, swift: 1.6, delay: 0.25, from: 'self', vis: 'zMane', cdFix: 8.5 }, // v383: Flammen hängen 5 s am Körper (r im Spiel 27,5 = halbe Kartenbreite + 10), alle 0,5 s 30 % und Verbrennung für alle Berührten; die andere Attacke läuft weiter
    blaze: { k: 'fire', n: 'Lodern', arch: 'blaze', range: 200, delay: 0.5, burst: 1.4, from: 'self', r: 22, vis: 'blazeBig', cdFix: 9, noRays: true, shake: 0.4, flash: true }, // v154: keine Lichtstreifen über die Arena, +1 s Abklingzeit, Flamme an jedem Gegner · v133: verbrennt alle Gegner; schon Verbrannte erleiden 250 % und verlieren die Verbrennung (Auslodern)
    phoenix: { k: 'fire', n: 'Phönixsturz', arch: 'aoe', range: 100, r: 26, delay: 0.9, mult: 1.1, knock: 22, from: 'sky', fall: 'phoenix', vis: 'boom', shake: 0.3, cdMul: 1.25 },
    // v304: 3 Wasserbälle nacheinander, vor jedem 0,5 s aufladen; jeder platzt am ersten Gegner oder Gegenstand (touch: Größe des Balls = 66 % vom Spukball)
    hydroCannon: { k: 'water', n: 'Hydrokanone', arch: 'sphere', salvo: 3, water: true, touch: 10, range: 200, r: 10.9, delay: 1, reload: 0.5, speed: 170, mult: 0.7, flat: true, knock: 12, vis: 'waterPop', shake: 0.12, cdFix: 7.35 },
    tentacle: { k: 'water', n: 'Tentakelgriff', cdFix: 3.6, arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.9, knock: 0, root: 2, from: 'ground', vis: 'tentacles' },
    bloom: { k: 'grass', n: 'Riesenblüte', arch: 'aoe', self: true, r: 34, sunR: 1.5, delay: 0.5, mult: 1, knock: 0, healPer: 0.07, stun: 0.5, from: 'self', vis: 'bloom', cdFix: 3.5 },
    woodHammer: { k: 'grass', n: 'Holzhammer', arch: 'aoe', range: 50, front: 15, r: 39, delay: 1.0, mult: 1.5, knock: 26, from: 'wood', vis: 'woodSlam', shake: 0.45, cdFix: 7.8 }, // v373: schlägt 15 px vor sich auf den Boden (front), 50 % größer, 150 %
    magnet: { k: 'electric', n: 'Magnetfeld', cdFix: 6.5, arch: 'zone', range: 100, r: 26, dur: 2.08, tick: 0.416, mult: 1.1, pull: 26, from: 'proj', delay: 0.4, vis: 'zMagnet', cdUp: 1.1 }, // v94: Abklingzeit +10 %, Dauer −20 %, Schaden +10 %
    thunderFang: { k: 'electric', n: 'Donnerzahn', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 14, vis: 'fangs' },
    psyHammer: { k: 'psychic', n: 'Psychohammer', arch: 'aoe', self: true, r: 42, delay: 1, mult: 1.75, knock: 34, from: 'self', vis: 'psyHammer', cdFix: 9, shake: 0.35, flash: true },
    dreamMist: { k: 'psychic', n: 'Traumnebel', cdFix: 5.1, arch: 'zone', range: 100, r: 24, dur: 2.5, tick: 0.5, mult: 0.8, sleep: SLEEP_T, from: 'rune', delay: 0.5, vis: 'zDream' },
    spinKick: { k: 'fighting', n: 'Wirbeltritt', arch: 'aoe', self: true, r: 31.8, delay: 0.2, mult: 1.05, knock: 26, cdFix: 2.7, full: 0.2, from: 'self', vis: 'spinKick' },
    pillar: { k: 'fighting', n: 'Pfeilerschlag', arch: 'aoe', range: 45, r: 36.36, delay: 1.0, mult: 1.6, knock: 28, from: 'sky', fall: 'pillar', vis: 'quake', shake: 0.4, cdFix: 5, column: true }, // v125: lässt eine Säule stehen, die wie ein Baum umkippt
    // v188: Aurasphäre (Lucario): 1 s aufladen, dann fliegt eine blaue Kugel geradeaus durch die Arena und platzt am ersten Gegner oder Gegenstand; volle 200 % für alle im Umkreis
    auraSphere: { k: 'fighting', n: 'Aurasphäre', arch: 'sphere', range: 150, r: 27.27, delay: 1.0, speed: 150, mult: 2.0, flat: true, knock: 14, vis: 'aura', shake: 0.2, cdFix: 5.9 },
    // v275: Magnetsalve: steht 4 s still, zieht gegnerische Geschosse, Kugeln, Strahlen und Ketten im Radius auf sich (−40 % Schaden, keine Zustände) und schleudert dann eine Kugel zurück. v636: Dreifachsalve, 3 Kugeln auf 3 Gegner mit je 60 % (balls, share; mult ist schon je Kugel).
    // Kugel und Explosion wachsen in 10 Stufen je 10 % der max. KP an Schaden in der Zeit, vor der Abschwächung durch cut gerechnet (ball: Radius, boom: Explosionsradius, je kleinste und größte Stufe)
    magSalve: { k: 'metal', n: 'Magnetsalve', arch: 'magsalve', range: 170, hold: 3.5, field: 0.33, cut: 0.4, ball: [7.7, 25], boom: [30, 50], speed: 150, balls: 3, share: 0.6, mult: 0.54, flat: true, knock: 16, vis: 'magBoom', shake: 0.3, cdFix: 10 },
    // v275: Spiegelblase: 3 s lang prallen gegnerische Geschosse, Kugeln und Strahlen im echten Winkel ab und gehören dann dir; am Ende platzt sie
    mirrorBubble: { k: 'psychic', n: 'Spiegelblase', arch: 'mirror', range: 110, dur: 4, rad: 60, bounce: 1.5, bounceMax: 5, mult: 0.75, knock: 8, cdFix: 8 },
    // v276: Konter: 3,5 s aufladen (halbes Lauftempo), dann Schlag vor sich: 50 % + alle KP, die in der Zeit verloren gingen
    counter: { k: 'fighting', n: 'Konter', arch: 'cone', range: 48, len: 60, ang: 0.8, wind: 3, windSlow: 0.7, mult: 0.5, knock: 24, vis: 'counterHit', shake: 0.3, cdFix: 5.5 },
    // v275: Verhöhner: alle Gegner im Radius 40 greifen 3 s lang nur dich an und bekommen 2 Gift; du bist solange viel schneller und weichst oft aus
    taunt: { k: 'dark', n: 'Verhöhner', arch: 'taunt', self: true, r: 59.1, dur: 3, swift: 2.5, evadeP: 0.33, poison: 2, typeP: 0, cdFix: 6 },
    // v283: Bärenfalle, nur Flunschlik (alle Kartentypen): Falle, 10 % Chance auf 50 % der max. KP (bigP, big); mawP: ganz selten verschlingt ein riesiges Maul das Ziel (steht auf Wunsch in keiner Beschreibung)
    bearTrap: { k: 'electric', n: 'Bärenfalle', arch: 'trap', range: 40, r: 18.18, dur: 12, mult: 0.9, stunFor: 2, trapCdBack: 0.5, bigP: 0.1, big: 0.5, mawP: 0.01, from: 'proj', vis: 'zBear', cdFix: 4.44 },
    crows: { k: 'dark', n: 'Krähenschwarm', arch: 'multi', range: 100, r: 18, cnt: 14, sr: 12, gap: 0.09, fall: 0.45, delay: 0.3, mult: 0.4, knock: 6, drop: 'crow', vis: 'crowPeck', flock: true, cdUp: 2 }, // v131: doppelt so lange (14 Krähen), doppelte Abklingzeit, Schwarm kreist über dem Feld
    illusion: { k: 'dark', n: 'Trugbild', cdFix: 3.6, arch: 'dashline', range: 80, len: 80, w: 10, delay: 0.3, mult: 1.0, knock: 12, vis: 'phantomDash', evade: 0.5, evadeP: 0.5 }, // v122: bis 0,5 s nach dem Einsatz 50 % Ausweichen
    kingBlade: { k: 'metal', n: 'Königsklinge', arch: 'melee', range: 22, mult: 1.8, knock: 0, stun: 1, vis: 'bigSlash', cdMul: 1.2, cdAdd: -0.2 }, // v109: RW 22, 180 %, kein Rückstoß, betäubt 1 s
    ram: { k: 'metal', n: 'Rammbock', arch: 'dashline', range: 75, len: 75, w: 18, delay: 0.45, hpDmg: 0.5, hpMin: 0.1, knock: 30, vis: 'ramDash', shake: 0.25, cdFix: 7.4 }, // v379: Schaden = Hälfte der eigenen aktuellen KP, mindestens 10 % der max. KP (Elite: davon ein Viertel, sie haben vierfache KP)
    // Stahlwalze (v585): rollt vom Anwender geradeaus (roll: Sekunden für die ganze Strecke), überrollt Hindernisse und beendet, was sie berührt (crush): gegnerische Zonen, Fallen, stehende Schattenfesseln und Gefahren der Arena. Nicht, was am Körper eines Pokémon hängt
    steelRoller: { k: 'metal', n: 'Stahlwalze', quake: true, ruhig: true, arch: 'beam', range: 140, w: 17, delay: 0.7, mult: 1.1, knock: 28, slowFor: 2, vis: 'steelRoll', flood: true, shake: 0.3, roll: 1.5, crush: true, cdFix: 6.5 },
    tailSweep: { k: 'dragon', n: 'Drachenschweif', cdFix: 3.6, full: 0.2, fling: 0.2, para: 0.2, stun: 1, stunP: 0.2, arch: 'aoe', self: true, r: 36, delay: 0.6, mult: 1.2, knock: 39, from: 'self', vis: 'tailSweep' }, // v124: Rückstoß +30 %
    skyDive: { k: 'dragon', n: 'Himmelssturz', arch: 'aoe', range: 999, arenaR: 0.9, r: 36.36, chargeT: 2, hover: true, plunge: true, delay: 0.45, mult: 2.2, stun: 0.75, knock: 26, from: 'leap', vis: 'diveCrash', shake: 0.5, cdFix: 7.8, recoil: 0.1 }, // v290: schwebt 2 s beim Aufladen, zielt dann und stürzt sich selbst auf das Ziel (plunge, v430); Reichweite 90 % der Arenabreite (arenaR) · // v103: 200 % Schaden, kostet dich 10 % deiner max. KP; v104: Abklingzeit +1 s
    bellyFlop: { k: 'normal', n: 'Bauchplatscher', arch: 'aoe', range: 70, r: 30, delay: 1.5, mult: 1.5, knock: 24, from: 'leap', leap: true, vis: 'quake', shake: 0.3, cdFix: 4.9 }, // v190: Abklingzeit 4,5 s bei Rückzug 2 · v110: Ausholen 1,5 s, 150 %
    featherGale: { k: 'normal', n: 'Orkanfedern', arch: 'zone', range: 100, r: 24, dur: 3.4, tick: 0.4, mult: 1.7, pull: -22, move: 20, from: 'proj', delay: 0.4, vis: 'zFeathers', cdAdd: 1.2 }, // v330: 1 s länger (je Treffer so stark wie vorher: 120 % auf 2,4 s = 170 % auf 3,4 s), folgt dem Ziel, +1 s Abklingzeit
    ribbons: { k: 'fairy', n: 'Schleifenband', arch: 'zone', self: true, attach: true, lash: true, r: 36.4, dur: 3, tick: 0.5, perTick: true, mult: 0.3, delay: 0.25, from: 'self', vis: 'zRibbons', cdFix: 8.4 },
    // v682: Platscher (nur Karpador, Wasser- und Metall-Karten): absichtlich schwach, immer 1 Stern (tier). Hüpft hops-mal fast auf der Stelle; jedes Aufkommen trifft alle, die nah dran sind. flat: überall im Radius gleich viel Schaden
    splash: { k: 'water', n: 'Platscher', tier: 1, arch: 'aoe', self: true, hops: 3, r: 42, delay: 0.3, mult: 0.1, flat: true, knock: 8, typeP: 0, from: 'hop', vis: 'splash', cdFix: 1.5, cdAbs: true },
    // v177: Lücken geschlossen: Käfer, Gift, Geister, Feen (Psycho) und Beißer/Kratzer hatten keine Attacke, die zu ihrem Körper passt
    bugBite: { k: 'grass', n: 'Käferbiss', arch: 'melee', range: 34, dash: true, mult: 1.0, knock: 0, vis: 'jaws' },
    webShot: { k: 'grass', n: 'Fadenschuss', cdFix: 3.6, arch: 'zone', range: 95, r: 22, dur: 2.6, tick: 0.5, mult: 0.85, root: true, from: 'proj', vis: 'zWeb' },
    scaleWind: { k: 'grass', n: 'Silberhauch', cdFix: 4.5, arch: 'zone', range: 90, r: 32.73, dur: 3, tick: 0.5, perTick: true, mult: 0.2, slow: true, typeP: 0, from: 'proj', delay: 0.35, vis: 'zScales' },
    hornRush: { k: 'grass', n: 'Vielender', arch: 'dashline', range: 72, len: 76, w: 13, delay: 0.4, mult: 1.3, knock: 0, drag: true, vis: 'dashLine', shake: 0.2, cdMul: 1.1, cdAdd: 1.2 }, // v179: zieht Getroffene bis ans Ende mit (statt Rückstoß), +1 s Abklingzeit
    xScissor: { k: 'grass', n: 'Kreuzschere', cdFix: 3.6, arch: 'melee', range: 36, mult: 1.2, dbl: 0.1, knock: 10, vis: 'bigSlash' },
    // v220: Giftklumpen fliegt langsam im Bogen (70 px/s), platzt am Aufprallort: 90 %, vergiftet immer; hinterlässt 2,5 s eine Lache, die Gegner darin jede Sekunde um 1 Gift stärker vergiftet
    sludge: { k: 'dark', n: 'Matschbombe', arch: 'aoe', range: 95, r: 22, delay: 0.6, lob: 70, mult: 0.55, poisonAll: true, slowFor: 2.5, typeP: 0, puddle: 2.5, puddleN: 2, puddleR: 1.4375, from: 'proj', vis: 'sludge', cdFix: 6.72 },
    venomFang: { k: 'dark', n: 'Giftzahn', cdFix: 3.24, arch: 'melee', range: 34, dash: true, mult: 1.1, knock: 8, gifts: 1, typeP: 0, vis: 'jaws' },
    // v215: pulsierende Geisterkugel, fliegt wie Aurasphäre geradeaus, platzt aber nicht: durch Gegner und Hindernisse hindurch bis aus der Arena; jeder Gegner wird einmal getroffen, 130 %, 1,5 s betäubt
    // v221: Urteilskraft (nur Arceus, immer als zweite Attacke, Typ = Kartentyp, deshalb ohne k): ein goldweißes Licht steigt in den Himmel, danach fallen 10 s lang 15 bis 25 (je Einsatz zufällig) Lichter auf zufällige Stellen der ganzen Arena. Startet mit voller Abklingzeit (12 s)
    judgment: { n: 'Urteilskraft', arch: 'judgment', range: 999, sr: 30, delay: 1.1, cnt: 20, vary: 5, dur: 10, fall: 0.6, mult: 0.33, healHit: 0.02, flat: true, charge: true, ult: true, vis: 'judgeHit', cdFix: 18, cdAbs: true },
    // v216: Traumfresser (Darkrai): versinkt 1,5 s als Schatten im Boden (nicht angreifbar), ein kleiner Schatten erscheint hinter dem Ziel, trifft und versinkt wieder; heilt um die Hälfte des Schadens
    // Schemenriss (nur Giratina, auch als Drachen-Karte eine Psycho-Attacke): reißt den Boden vor sich auf (delay), verschwindet darin (gone), rast an anderer Stelle durch die Gegner heraus (len, w, rush: Dauer), am Ende Klauenhieb um sich (r, slash)
    phantomRift: { k: 'psychic', n: 'Schemenriss', arch: 'phantom', range: 999, len: 82.5, w: 13.2, r: 13.6, delay: 0.75, gone: 0.2, rush: 0.2, mult: 0.6, slash: 1.5, flat: true, knock: 18, vis: 'riftClaw', cdFix: 8 },
    // v691: Zeitenlärm (nur Dialga, Drachen- und Metall-Karten): lädt sehr lange auf, dann ein Strahl wie Hyperstrahl, aber breiter; Getroffene warten bei allen Attacken 3 s länger (cdPlus). rend: geht durch Hindernisse. kreis: solange er lädt, läuft der ganze Kampf mit Faktor slow (Sim.zeitK), auch das eigene Team, nur die Kampfzeit oben nicht (Sim.zeit); r ist nur noch die Größe der Uhr im Bild. chargeT und delay sind echte Sekunden
    timeRoar: { k: 'dragon', n: 'Zeitenlärm', quake: true, ult: true, arch: 'beam', range: 220, w: 28, glide: 700, kreis: { r: 66, slow: 0.5 }, chargeT: 2.7, delay: 0.8, mult: 1.7, stun: 1, cdPlus: 3, rend: true, vis: 'beamTime', flash: true, shake: 0.5, cdFix: 10 },
    // v733: Raumschlag (nur Palkia, Drachen- und Wasser-Karten): Sichel fliegt quer durch die Arena (roll: Sekunden für die Strecke), schneidet durch Hindernisse (rend) und trifft jeden, wenn sie ankommt. Die Schneise bleibt noch kurz verzerrt (nur Bild). tear: durchbricht und beendet Schilde, gegnerische Flächen, Fallen, Kugeln und Gefahren der Arena
    spaceRend: { k: 'dragon', n: 'Raumschlag', quake: true, ult: true, arch: 'beam', range: 600, tempo: 200, w: 27, delay: 1.2, mult: 1, full: 0.5, warp: 0.2, tear: true, vis: 'spaceRend', flood: true, rend: true, roll: 1.25, shake: 0.3, cdFix: 7.5 },
    dreamEater: { k: 'dark', n: 'Traumfresser', arch: 'dream', range: 100, delay: 0.8, vanish: 1.5, mult: 1.5, drain: 0.5, asleep: 2, vis: 'claws', cdFix: 6 }, // asleep: Schaden mal so viel gegen Schlafende (st.sleep)
    shadowBall: { k: 'psychic', n: 'Spukball', arch: 'sphere', pierce: true, range: 110, r: 14, delay: 0.8, speed: 67, mult: 1.3, stun: 1.5, vis: 'darkPulse', cdFix: 5.5 }, // v330: 20 % langsamer, lädt 0,2 s länger, +0,2 s Abklingzeit
    moonForce: { k: 'psychic', n: 'Mondgewalt', arch: 'aoe', range: 105, r: 26.4, delay: 0.7, mult: 1.4, knock: 0, floatFor: 2, floatCh: 0.2, cdAdd: 1.44, from: 'sky', fall: 'moonHigh', vis: 'moonForce' },
    jawWater: { k: 'water', n: 'Kiemenbiss', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 12, vis: 'jaws' },
    crab: { k: 'water', n: 'Krabbhammer', arch: 'melee', range: 37.5, mult: 1.6, cdAdd: -0.23, full: 0.1, knock: 24, vis: 'punch', shake: 0.25 },
    hyperFang: { k: 'normal', n: 'Hyperzahn', arch: 'melee', range: 34, dash: true, mult: 1.0, knock: 12, vis: 'jaws' },
    bugBuzz: { k: 'grass', n: 'Käfergebrumm', cdFix: 4, arch: 'aoe', self: true, r: 38.18, delay: 0.35, mult: 0.85, cdPlus: 1, para: 1, typeP: 0, from: 'self', vis: 'sound' },
    uTurn: { k: 'grass', n: 'Kehrtwende', cdFix: 3.6, arch: 'melee', range: 36, dash: true, rush: 0.18, back: 0.26, mult: 0.95, knock: 10, boost: 1, vis: 'punch' }, // v387: danach Temposchub; v219: rast auf ein Ziel zu (0,18 s), trifft und fliegt sofort im Bogen an die alte Stelle zurück (0,26 s)
    leafBlade: { k: 'grass', n: 'Laubklinge', fullP: 0.35, cdFix: 3.6, arch: 'melee', range: 36, dash: true, mult: 0.95, dbl: 0.3, knock: 10, vis: 'bigSlash' }, // v179: 95 % (vorher 115 %), 30 % Chance auf doppelten Schaden
    psyBlade: { k: 'psychic', n: 'Psychoklinge', cdFix: 3.6, arch: 'melee', range: 36, dash: true, mult: 1.15, dbl: 0.1, knock: 10, vis: 'bigSlash' },
    crunch: { k: 'dark', n: 'Knirscher', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 0, vis: 'jaws' },
    razorShell: { k: 'water', n: 'Kalkklinge', cdFix: 3.9, arch: 'melee', range: 36, dash: true, mult: 1.05, knock: 10, vis: 'bigSlash' },
    firePunch: { k: 'fire', n: 'Feuerschlag', cdFix: 3.6, arch: 'melee', range: 32, dash: true, mult: 1.0, knock: 20, vis: 'punch', shake: 0.15 },
    blazeKick: { k: 'fire', n: 'Feuerfeger', cdFix: 4.1, arch: 'cone', range: 32, len: 40, ang: 0.8, delay: 0.35, mult: 1.1, full: 0.5, knock: 30, typeP: 1, from: 'sweep', vis: 'fireSweep', shake: 0.2 }, // v178: verbrennt immer; seit v486 Kegel vor sich
    iceFang: { k: 'ice', n: 'Eiszahn', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 10, vis: 'jaws' },
    steelWing: { k: 'metal', n: 'Stahlflügel', cdFix: 3.96, arch: 'dashline', range: 110, len: 113, w: 13, delay: 0.35, mult: 0.9, knock: 16, vis: 'ramDash', selfShield: 2 }, // v338: Reichweite 110 (vorher 75, Strecke wächst mit), nach einem Treffer 2 s −30 % erlittener Schaden
    steelBite: { k: 'metal', n: 'Stahlbiss', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 12, vis: 'jaws' },
    furySwipes: { k: 'normal', n: 'Kratzfurie', cdFix: 5.2, full: 0.3, fullEach: true, arch: 'melee', range: 34, claw: [3, 5], mult: 0.35, knock: 0, vis: 'triSlash' },
    sugarRain: { k: 'fairy', n: 'Zuckerregen', cdFix: 3.6, arch: 'multi', range: 95, r: 18, cnt: 6, sr: 12, gap: 0.1, fall: 0.35, delay: 0.3, mult: 0.42, knock: 4, heal: 0.06, drop: 'candy', vis: 'glitter' }
  };
  // Gift-Pokémon gibt es als Finsternis-, Psycho- und Pflanzen-Karten: gleiche Attacke, Typ der Karte
  for (const [suf, k] of [['P', 'psychic'], ['G', 'grass']]) for (const id of ['sludge', 'venomFang']) SIG[id + suf] = { ...SIG[id], k };
  for (const id of ['sludgeP', 'sludgeG', 'venomFangP', 'venomFangG']) delete SIG[id].typeP; // Psycho und Pflanze behalten zusätzlich ihren Typ-Effekt
  SIG.illusionP = { ...SIG.illusion, k: 'psychic' }; SIG.illusionN = { ...SIG.illusion, k: 'normal' }; // Hisui-Zorua und Hisui-Zoroark: Psycho- und Farblos-Karten
  SIG.auraSphereM = { ...SIG.auraSphere, k: 'metal' }; // Lucario gibt es auch als Metall-Karte
  SIG.bearTrapF = { ...SIG.bearTrap, k: 'fighting' }; SIG.bearTrapM = { ...SIG.bearTrap, k: 'metal' }; // Flunschlik gibt es als Elektro-, Kampf- und Metall-Karte
  // Rechte Hand (nur Pummeluff und Famieps von Trainerin Henri, kommt über second als zweite Attacke dazu, siehe moveNamed): weiße Hand schwebt zu einem eigenen Pokémon, heilt es und verdoppelt den Schaden seiner nächsten Attacke
  SIG.rightHand = { k: 'normal', n: 'Rechte Hand', arch: 'hand', range: 70, mult: 0, handMul: 2, handHeal: 0.2, handWalk: 0.25, typeP: 0, cdFix: 9.6 };
  for (const id in SIG) SIG[id].sig = true;
  // Flächeneffekte 10 % größer (v94): Radius von Flächen, Zonen, Fallen, Einschlägen, Schlusseinschlag, Lavasee und Lavabomben-Streuung
  const AREA_MUL = 1.1, areaUp = d => { if (!d) return; for (const f of ['r', 'sr', 'lr', 'spread']) if (typeof d[f] === 'number') d[f] = Math.round(d[f] * AREA_MUL * 10) / 10; if (d.final) areaUp(d.final); };
  for (const k in ATTACKS) ATTACKS[k].forEach(areaUp);
  for (const k in VAR) VAR[k].forEach(areaUp);
  // v128: alle Fallen betäuben 2 s, +2 s Abklingzeit, jede ausgelöste Falle verkürzt die Abklingzeit um 0,5 s; Glutfalle verbrennt immer
  for (const list of Object.values(VAR)) for (const d of list) if (d && d.arch === 'trap') { d.stunFor = 2; d.trapCdBack = 0.5; if (d.n === 'Glutfalle') d.burnAlways = true; }
  // v146: starke Signatur-Attacken bekommen die große Inszenierung wie Stufe-5-Attacken
  for (const id of ['blaze', 'psyHammer']) if (SIG[id]) SIG[id].ult = true; // v152: nur noch die zwei mit rund 8 s Abklingzeit bekommen die große Inszenierung
  // v114: Hammer-Attacken lähmen 2 s, dafür +1 s Abklingzeit; v373: betäuben 2 s statt zu lähmen
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/hammer/i.test(d && d.n || '')) {
    d.stun = 2; d.cdAdd = (d.cdAdd || 0) + 1.2; d.fling = 0.25; // v370: Wegschleudern, seit v545 25 %
    // v218: Radius +20 % (Krabbhammer: Reichweite), Rückstoß +30 %, 0,5 s länger ausholen
    if (d.r) d.r = Math.round(d.r * 12) / 10; else d.range = Math.round(d.range * 1.2);
    d.knock = Math.round(d.knock * 13) / 10; if (d.arch === 'melee') d.windup = 0.5; else d.delay = Math.round((d.delay + 0.5) * 100) / 100;
  }
  // v217: Klingen-Attacken: 25 % Chance auf Volltreffer (statt doppeltem Schaden), einmal je Einsatz gewürfelt: +50 % Schaden, Abklingzeit der Attacke −1 s, sobald sie trifft
  const FLING = { push: 3, dmg: 0.3, stun: 2 }; // Wegschleudern: dreifacher Rückstoß, Aufprall auf Hindernis oder Arenarand kostet 30 % vom Kartenschaden des Angreifers
  const VT = { p: 0.25, dmg: 1.5, cd: 1 };
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/klinge/i.test(d && d.n || '')) { delete d.dbl; d.full = d.fullP || VT.p; } // fullP: eigene Chance (Laubklinge 35 %)
  // v181: Schlag-Attacken lösen den Typ-Effekt öfter aus (40 %): Feuerschlag, dazu Blitzfäuste (typeP oben) (der Kampf-Effekt wirkt immer, keine Chance)
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/schlag$/i.test(d && d.n || '') && d.k !== 'fighting' && !ATTACKS.fighting.includes(d)) d.typeP = 0.4;
  // v184: Typ-Effekt Kampf: Rückstoß aller Kampf-Attacken 30 % stärker (vorher 20 % Chance auf 60 % mehr Schaden)
  for (const d of [...ATTACKS.fighting, ...VAR.fighting, ...Object.values(SIG).filter(d => d.k === 'fighting')]) if (d.knock > 0) d.knock = Math.round(d.knock * 13) / 10;
  // v187: bleibende Eis-Zonen (Pulverschnee, Schneegestöber, Schneesturm, Blizzard) halten 10 % länger
  for (const d of [...ATTACKS.ice, ...VAR.ice]) if (d.arch === 'zone' && !d.attach) d.dur = Math.round(d.dur * 110) / 100;
  // v194: alle Elektro-Attacken +10 % Abklingzeit (cdAll: auf die ganze Abklingzeit)
  for (const d of [...ATTACKS.electric, ...VAR.electric, ...Object.values(SIG).filter(d => d.k === 'electric')]) d.cdAll = 1.1;
  // v241: Fallen lösen genau einmal aus (frühestens TRAP_ARM s nach dem Platzieren), liegen 12 s, beliebig viele je Pokémon; Schaden +50 %, Abklingzeit +30 %, geringe Reichweite
  const HOP_W = 6; // Platscher: so weit (px) liegen die drei Stellen auseinander
  const TRAP_ARM = 1, TRAP_RANGE = 40;
  for (const list of Object.values(VAR)) for (const d of list) if (d && d.arch === 'trap') { d.dur = 12; d.mult = Math.round(d.mult * 1500) / 1000; d.cdAll = Math.round((d.cdAll || 1) * 1300) / 1000; d.range = d.trapRange || TRAP_RANGE; d.startN = 2; }
  SIG.bearTrap.startN = SIG.bearTrapF.startN = SIG.bearTrapM.startN = 2; // v321: Fallen haben zu Kampfbeginn 2 Aufladungen (startN), danach normale Abklingzeit; nie zwei Fallen übereinander (trapSpot)
  // v266: Strahl-Attacken (Blubb-, Solar-, Psy-, Hyper-, Stahlstrahl) und Hydropumpe laden vorher 0,5 s sichtbar auf; gezielt wird erst danach
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (d && (/strahl$/i.test(d.n || '') || ['Hydropumpe', 'Flammenwurf', 'Eisspeer', 'Drachenodem', 'Blitzkanone'].includes(d.n))) d.chargeT = d.chargeT || 0.5; // v267: auch Flammenwurf, Eisspeer, Drachenodem, Blitzkanone
  // v180: alle Biss-Attacken betäuben 0,35 s (v403, vorher 0,75 s gelähmt) (Käferbiss, Giftzahn, Knirscher, Kiemenbiss, Hyperzahn, Eiszahn, Stahlbiss, Donnerzahn)
  for (const d of Object.values(SIG)) if (d.vis === 'jaws' || d.vis === 'fangs') { d.stun = 0.35; d.stunToo = true; d.mult = Math.round(d.mult * 810) / 1000; d.cdAdd = (d.cdAdd || 0) - 0.6; } // v223: −10 % Schaden, −0,5 s Abklingzeit; v414: noch einmal −10 % Schaden
  // v95: Attacken mit „Schild“ im Namen: +20 % Schaden, dafür 0,5 s mehr Abklingzeit
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (SCHILD(d)) { d.mult = Math.round((d.mult == null ? 1 : d.mult) * 1.2 * 1000) / 1000; d.cdAdd = 0.6; }
  Object.values(SIG).forEach(areaUp);
  // v373: Elektro-Attacken lähmen (`PARA_DUR`), statt zu betäuben: Blitzfäuste, Volttackle. Fallen betäuben weiter (Spannungsfalle: beides)
  for (const d of [...ATTACKS.electric, ...VAR.electric, ...Object.values(SIG).filter(d => d.k === 'electric')]) if (d.stun && !d.stunToo) { delete d.stun; d.para = 1; }
  // v229: Attacken mit „Welle“ im Namen (Hitzewelle, Gedankenwelle, Schallwelle, Donnerwelle): Schaden und Radius +15 % (Donnerwelle ist ein Geschoss ohne Radius)
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/welle/i.test(d && d.n || '')) { d.mult = Math.round((d.mult == null ? 1 : d.mult) * 1150) / 1000; if (d.r) d.r = Math.round(d.r * 11.5) / 10; }
  Object.assign(SIG, NEU.DEF); // erst hier: Die Aufschläge oben gelten für sie nicht
  // Aussehen → Signatur-Attacke (englische Namen; eine Art kann mehrere haben, es zählt die zum Kartentyp passende)
  const LOOKS = {
    auraSphere: 'lucario',
    auraSphereM: 'lucario',
    bearTrap: 'stunfisk',
    bearTrapF: 'stunfisk',
    bearTrapM: 'stunfisk',
    dreamEater: 'darkrai',
    phantomRift: 'giratina',
    timeRoar: 'dialga',
    spaceRend: 'palkia',
    splash: 'magikarp',
    blaze: 'charmander charmeleon charizard magby magmar magmortar litwick lampent chandelure salandit salazzle sizzlipede centiskorch heatran cyndaquil quilava typhlosion',
    fireMane: 'ponyta rapidash growlithe arcanine entei houndour houndoom litleo pyroar blitzle zebstrika',
    phoenix: 'moltres ho-oh fletchling fletchinder talonflame torchic combusken blaziken oricorio',
    hydroCannon: 'squirtle wartortle blastoise clauncher clawitzer remoraid octillery horsea seadra kingdra',
    tentacle: 'tentacool tentacruel frillish jellicent mareanie toxapex grapploct clobbopus',
    bloom: 'bulbasaur ivysaur venusaur oddish gloom vileplume bellossom chikorita bayleef meganium budew roselia roserade petilil lilligant sunkern sunflora cherubi cherrim shaymin comfey florges floette flabébé',
    woodHammer: 'trevenant phantump turtwig grotle torterra exeggutor tropius grookey thwackey rillaboom seedot nuzleaf shiftry ogerpon sudowoodo bonsly skiddo gogoat',
    magnet: 'magnemite magneton magnezone voltorb electrode klink klang klinklang rotom regieleki tynamo eelektrik eelektross',
    thunderFang: 'raikou electrike manectric shinx luxio luxray jolteon yamper boltund zeraora pawmi pawmo pawmot blitzle zebstrika',
    psyHammer: 'golett golurk tinkatink tinkatuff tinkaton hattrem hatterene bronzor bronzong baltoy claydol',
    dreamMist: 'drowzee hypno munna musharna cresselia darkrai',
    spinKick: 'hitmonlee hitmontop tyrogue mienfoo mienshao hawlucha meditite medicham scraggy scrafty',
    pillar: 'timburr gurdurr conkeldurr machop machoke machamp geodude graveler golem onix rhyhorn rhydon rhyperior regirock sudowoodo bonsly',
    crows: 'murkrow honchkrow vullaby mandibuzz yveltal rookidee corvisquire corviknight bombirdier',
    illusionP: 'zorua zoroark', illusionN: 'zorua zoroark',
    illusion: 'zorua zoroark purrloin liepard sneasel weavile meowth persian nickit thievul',
    magSalve: 'magnemite magneton magnezone nosepass probopass beldum metang metagross klink klang klinklang',
    mirrorBubble: 'wobbuffet wynaut espeon natu xatu',
    kingBlade: 'honedge doublade aegislash pawniard bisharp kingambit scizor escavalier cobalion zacian',
    ram: 'aron lairon aggron steelix shieldon bastiodon cufant copperajah probopass forretress beldum metang metagross registeel',
    steelRoller: 'steelix aggron metagross bronzong copperajah cufant duraludon archaludon melmetal ferrothorn stakataka',
    tailSweep: 'dratini dragonair rayquaza axew fraxure haxorus gible gabite garchomp trapinch vibrava flygon goomy sliggoo goodra dragalge dracozolt dracovish',
    skyDive: 'dragonite bagon salamence noibat noivern swablu altaria latias latios hydreigon druddigon reshiram zekrom charizard',
    bellyFlop: 'snorlax munchlax jigglypuff wigglytuff chansey blissey happiny slakoth vigoroth slaking lickitung lickilicky wooloo dubwool regigigas miltank skwovet greedent',
    featherGale: 'pidgey pidgeotto pidgeot spearow fearow doduo dodrio hoothoot noctowl taillow swellow starly staravia staraptor pidove tranquill unfezant rufflet braviary tornadus chatot squawkabilly',
    ribbons: 'sylveon flabébé floette florges spritzee aromatisse',
    sugarRain: 'milcery alcremie swirlix slurpuff cleffa clefairy clefable togepi togetic togekiss cottonee whimsicott igglybuff jigglypuff wigglytuff'
  };
  for (const [id, L] of Object.entries(NEU.looks(FIT.DATA))) LOOKS[id] = L.join('|');
  const LOOK = new Map(), LOOK_COUNT = {};
  for (const [id, list] of Object.entries(LOOKS)) for (const sp of list.split(list.includes('|') ? '|' : ' ')) { LOOK.set(sp, [...(LOOK.get(sp) || []), id]); LOOK_COUNT[id] = (LOOK_COUNT[id] || 0) + 1; }
  // Art aus dem englischen Kartennamen: ohne Besitzer, Mega/Radiant …, ohne ex/V/GX …
  function speciesKey(name) {
    return String(name || '').toLowerCase().replace(/^.*['’]s\s+/, '').replace(/^(mega|radiant|dark|light|shining|ancient)\s+/, '').replace(/[\s-]+(ex|gx|v|vmax|vstar|v-union|break|lv\.x|prime|legend|star|δ)\b.*$/i, '').trim();
  }
  // ---- Die zwei Attacken, die am besten zu einem Pokémon passen (fit.js) ----
  // Im Free for all hat es beide (duo), in Cardlocke wird je Run eine davon ausgelost (pick).
  // Name → Art wie in fit.js: ohne Mega, Formen, Zweitnamen von Tag-Teams …; Regionalformen bleiben
  function fitKey(name) {
    return speciesKey(name).split(' & ')[0].replace(/^(m|primal|black|white|dusk mane|dawn wings|ultra|origin forme|rapid strike|single strike|special delivery|shadow rider|ice rider|surfing|flying|cool|ash|detective|mow|fan|heat|frost|wash|\w+ mask)\s+/, '')
      .replace(/^(unown|deoxys|castform|burmy|wormadam|shellos|gastrodon)\s.*$/, '$1').replace(/(\s+(on the ball|fb|e4|gl?|c|x|y|☆|★|◇|δ))+$/, '').replace(/’/g, "'").replace(/\s+(?=[♀♂])/g, '').trim();
  }
  const FIT_TIER = 1.1, FIT_WORD = 2.5, SOFT = d => !!(d.arch === 'trap' || d.allyHeal || d.teamHeal || d.cleanse || d.cleanseOne || d.bubble || d.fort);
  // Alle passenden Attacken einer Karte, beste zuerst. lo: Mindeststufe (Lernen, Animatic: alle Stufen darüber), solo: ohne Team (Heilung für andere zählt nicht)
  function fitList(c, k, o = {}) {
    const own = tierOf(effDmg(c)), key = fitKey(c.en || c.name), base = key.replace(/^(alolan|galarian|hisuian|paldean)\s+/, ''), row = (FIT.DATA[key] || {})[k] || (FIT.DATA[base] || {})[k];
    const looks = LOOK.get(key) || LOOK.get(base) || [], words = ((c.atkEn || '') + ' | ' + (c.atk || '')).toLowerCase().replace(/-/g, ' '), id0 = String(c.cid || c.id || key), out = [];
    (FIT.IDS[k] || []).forEach((id, i) => {
      const m = /^([svx])([1-5])$/.exec(id), ch = row ? row[i] : m ? (m[1] === 's' ? '4' : m[1] === 'v' ? '3' : '1') : looks.includes(id) ? '9' : '-';
      if (ch === '-' || (id === 'splash' && /&/.test(c.en || c.name || '')) || (id === 'furySwipes' && /^hisui(an |-)zoroark[ -]v/i.test(c.en || c.name || ''))) return; // Tag-Team Karpador & Wailord: kein Platscher · Hisui-Zoroark V und VSTAR: Überschallknall statt Kratzfurie
      const fix = !m && SIG[id] && SIG[id].tier, tier = m ? +m[2] : fix || Math.max(own, o.lo || 1), v = m ? 'svx'.indexOf(m[1]) : id, d = atk(k, tier, v), diff = fix ? 0 : Math.abs(tier - own), top = ch === '9'; // Paradeattacke darf 2 Stufen abweichen
      if (!d || (o.lo ? tier < o.lo : diff > (top ? 2 : 1)) || (m && m[1] === 'x' && own < 5)) return;
      let h = 7; for (const q of id0 + id) h = (h * 31 + q.charCodeAt(0)) >>> 0;
      out.push({ k, tier, v, d, s: +ch - (o.lo ? 0 : FIT_TIER * diff * (top ? 0.6 : 1)) + (FIT.WORDS[k][i] && FIT.WORDS[k][i].test(words) ? FIT_WORD : 0) - (o.solo && (d.allyHeal || d.teamHeal) ? 6 : 0) + (h >>> 5) % 100 / 160 }); // kleiner fester Zufall je Karte
    });
    return out.sort((a, b) => b.s - a.s);
  }
  function pairOf(c, k, solo) {
    const L = fitList(c, k, { solo }), a = L.shift(); if (!a) { const tier = tierOf(effDmg(c)); return [{ k, tier, v: 0 }, { k, tier, v: 1 }]; }
    const w = x => x.s - (x.d.arch === a.d.arch && !!x.d.self === !!a.d.self ? 0.8 : 0) - (SOFT(x.d) && SOFT(a.d) ? 3 : 0); // zwei verschiedene Angriffsarten, höchstens eine reine Hilfe
    const b = L.sort((x, y) => w(y) - w(x))[0] || a;
    return [a, b].map(({ k, tier, v }) => ({ k, tier, v }));
  }
  // Die eine Attacke in Cardlocke (pick: Los 0/1). Spiegelblase allein könnte nicht angreifen: dann die andere, die Blase lernt man dazu
  const onlyMove = (pair, pick) => { const i = pick === 1 ? 1 : 0, d = atk(pair[i].k, pair[i].tier, pair[i].v), own = pair.find(m => /^(bearTrap|phantomRift|timeRoar|spaceRend|sanktionskern|splash)/.test(m.v) || (m.v === 'ankerschuss' && m.k !== 'metal')); if (own) return own; return pair[d && d.arch === 'mirror' ? 1 - i : i]; }; // Flunschlik hat immer seine Bärenfalle, Giratina seinen Schemenriss, Dialga Zeitenlärm, Palkia Raumschlag, Zygarde Sanktionskern, Karpador Platscher
  // Zeitenlärm und Raumschlag gibt es erst ab Level 17, bei eigenen Pokémon und Gegnern (Jan, 01.01.2027). Bis dahin nutzen Dialga und Palkia ihre am besten passende andere Attacke.
  // Der Spielstand merkt sich weiter die echte Attacke (null oder fest eingetragen), ab Level 17 kommt sie von selbst. Free for all hat keine Level in diesem Sinn und bleibt, wie es ist
  const AB_LEVEL = { timeRoar: 17, spaceRend: 17 }, zuFrueh = (m, lv) => !!m && (lv || 1) < (AB_LEVEL[m.v] || 0);
  // Die Attacke für die Zeit davor. moves: Attacken im Spielstand, damit nie zweimal dieselbe herauskommt
  function vorher(c, k, moves) {
    if (c.type2) c = halb(c, kindOf(halb(c, 1)) === k ? 1 : 0);
    const da = (moves || []).filter(Boolean).map(m => atk(m.k, m.tier, m.v)?.n), L = fitList(c, k).filter(x => !AB_LEVEL[x.v] && x.d.arch !== 'mirror'), x = L.find(x => !da.includes(x.d.n)) || L[0], tier = tierOf(effDmg(c));
    return x ? { k, tier: x.tier, v: x.v } : { k, tier, v: 0 };
  }
  // Verschmolzene LEGENDE-Karten (legende.js) haben zwei feste Typen: type und type2, art = das Pokémon zu jedem Typ
  const kind2 = c => c.type2 ? kindOf({ ...c, type: c.type2, type2: null, en: (c.art || [])[1] || c.en }) : null, typesOf = c => !c ? [] : c.type2 ? [c.type, c.type2] : [c.type], hasType = (c, t) => !!c && (c.type === t || c.type2 === t);
  const halb = (c, i) => c.type2 ? { ...c, type: i ? c.type2 : c.type, type2: null, en: (c.art || [])[i] || c.en, name: (c.art || [])[i] || c.name } : c; // dieselben Werte, aber nur eins der beiden Pokémon (für die Wahl der Attacken)
  const kindOf = c => { const k = TYPE_KEY[c.type] || 'normal'; return k === 'water' && isIce(c.en || c.name) ? 'ice' : k; }; // Attackentyp einer Karte
  const tierOf = dmg => dmg >= 180 ? 5 : dmg >= 120 ? 4 : dmg >= 70 ? 3 : dmg >= 30 ? 2 : 1;
  // Stärkere Angriffe brauchen etwas länger, schnelle Pokémon (wenig Rückzug) weniger
  const CD_EXTRA = [0, 0, 0.05, 0.12, 0.22];

  const CD_GRUND = 3.36; // Grund-Abklingzeit einer Attacke in Sekunden, wie im Spiel. Die +20 % vom 27.12.2026 stecken fest in allen Werten (cdFix, cdAdd, sunCd, cdGrow, hier), es gibt keinen Aufschlag mehr obendrauf
  const retreatCd = r => 1 + 0.05 * (Math.max(0, Math.min(4, r || 0)) - 2); // Rückzug 0 bis 4: −10, −5, 0, +5, +10 % (Wunsch des Nutzers, 27.12.2026; vorher −25 bis +25 %)
  const walkSpeed = r => 25 - 2.5 * Math.max(0, Math.min(4, r || 0)); // Lauftempo hängt nur am Rückzug der Karte: 0 bis 4 ergibt 25, 22,5, 20, 17,5, 15 (Wunsch des Nutzers, 30.12.2026). Attacke, Typ und Abklingzeit zählen nicht
  function cdFor(base, def, retreat) {
    if (def.cdAbs) return def.cdFix; // Urteilskraft: immer genau 15 s, egal welcher Rückzug
    if (def.cdFix) return def.cdFix * retreatCd(retreat); // v192: genannter Wert gilt bei Rückzug 2, mehr oder weniger Rückzug verschiebt ihn wie bei allen Attacken
    let cd = base * (1 + CD_EXTRA[def.tier - 1]);
    return (cd * (def.cdMul || (def.tier >= 4 ? 1.1 : 1)) * (def.cdUp || 1) + (def.cdAdd || 0) * retreatCd(retreat)) * (def.cdAll || 1); // cdAdd: feste Sekunden obendrauf; mächtige Angriffe laden länger; cdUp: zusätzlicher Aufschlag einzelner Attacken
  }
  const DASH_TRIG = 65; // Ansturm startet ab dieser Entfernung (v390, vorher 80)
  // Auslöse-Distanz: Flächen um sich selbst = Radius, Sprungangriffe = Sprungweite, sonst Reichweite
  const trigOf = (d, k) => d.dash ? DASH_TRIG + (d.dashUp || 0) : d.self && d.arch !== 'trap' ? d.r * (d.hops ? 0.7 : 0.8) : (d.range || RANGE[k] || 60);
  // Typ-Effekt: kurz, ohne Erklärung der Zustände (gleich für alle Attacken eines Typs)
  const TYPE_FX = { fire: 'verbrennt', water: 'verlangsamt', ice: 'verlangsamt und friert oft kurz ein', grass: 'heilt dich um 10 % des Schadens', electric: 'lähmt', psychic: 'verwirrt',
    dark: 'vergiftet', metal: 'Metall-Pokémon: Stahlpanzer in den ersten 4 s im Ring', fairy: 'heilt dich um 5 % deiner max. KP', normal: 'Farblos-Pokémon: +10 % Schaden', fighting: 'Kampf-Pokémon: 30 % stärkerer Rückstoß' };
  const BOMB_T = 2.6; // Vulkan: so lange fliegen Lavabomben
  const CLAW_GAP = 0.13; // Kratzfurie: Sekunden zwischen zwei Hieben
  const pct = x => num(Math.round(x * 1000) / 10) + ' %';
  const MAG_STEP = (dmg, max) => Math.max(0, Math.min(9, Math.floor(dmg / max * 10 + 1e-6))); // Magnetsalve: Größenstufe 0–9 (je 10 % der max. KP)
  const WARD_OPEN = new Set(['zone', 'aoe', 'multi', 'volcano', 'trap', 'boom', 'bonds', 'blaze', 'judgment']); // Zapfenpanzer: Zonen und Flächen gehen durch und kosten keinen Zapfen
  const BLADE_SPIN = 5, bladeAng = (t, i, n, spin = 1) => t * BLADE_SPIN * spin + i * Math.PI * 2 / n; // Klingenwirbel: Winkel der Klinge i (Treffer und Bild gleich)
  const ANIMATIC_CD = 0.7; // Animatic-Karten: 30 % kürzere Abklingzeit
  // v390: Zufalls-Effekte treten zu 33 % ein; Pflanze, Metall und Fee wirken bei jedem Treffer (dafür schwächer)
  const TYPE_P = 0.33, TYPE_ALWAYS = { grass: 1, metal: 1, fairy: 1 }, GRASS_HEAL = 0.1, GRASS_P1 = 0.15, FAIRY_HEAL = 0.05, STEEL_CUT = 0.3, STEEL_M1 = 0.45, STEEL_ADD = true, STEEL_START = true, BURN_T = 3.05, BLAZE_GAP = 1.5; // seit dem Skilltree: Metall startet mit Stahlpanzer (−30 %), Schild und Stahlpanzer addieren sich, Verbrennung 3 s
  const typeChance = (k, p) => p === 0 ? 0 : TYPE_ALWAYS[k] ? 1 : p ?? TYPE_P; // p: eigene Chance einer Attacke (z. B. Glut 50 %, 0 = kein Typ-Effekt)
  // Wow-Ebene: welche Attacken die große Inszenierung bekommen (Stufe 5, Seelenketten, Lodern, Psychohammer)
  const CALM = new Set(['Drachenzorn']); // Stufe 5, aber schwach und alle 2,5–3 s: ohne große Inszenierung
  const isUlt = d => !!d && (d.ult || (d.tier >= 5 && !d.sig && !CALM.has(d.n)) || d.arch === 'soulChain'); // Effekte über die ganze Arena nur für diese Attacken
  // Lesbare Effekte einer Attacke: kurze Zeilen, einheitlich (Form, Schaden, Wirkung auf Gegner, Wirkung auf dich/Team, Typ-Effekt).
  // Schreibweise: „X % Chance: betäubt 2 s“, „X % Chance auf Volltreffer“, Wirkung auf Gegner ohne „Gegner“, du/dich für den Anwender, „eigene Pokémon (auch du)“ fürs Team,
  // „max. KP“, wenn der Anteil von den vollen KP zählt, „5 s lang: …“ für Boni auf Zeit. Was ein Effektwort bedeutet, erklärt effekte.js beim Antippen und steht hier nicht noch einmal.
  // Abklingzeit steht nicht hier, sondern als Zahl (inkl. aller Aufschläge) neben der Attacke.
  const num = x => String(x).replace('.', ',');
  // Schaden über Zeit (v714): wie oft eine Zone trifft und wie viel je Treffer, gerechnet wie in updateZones. Der erste Treffer kommt nach first s, danach alle tick s; die Summe gilt für Gegner, die die ganze Zeit darin stehen
  // Blizzard (lane): Vorne läuft der Schnee durch, hinten zieht er ab, deshalb steht niemand die ganze Dauer darin
  const hitsOf = (d, first = 0.05) => Math.floor((d.dur - (d.lane ? d.lane * 0.7 : 0) - first) / d.tick + 1e-6) + 1;
  const sec = x => num(Math.round(x * 10) / 10), sum = x => Math.round(x * 100) + ' %';
  function dotOf(d) {
    const m = d.mult ?? 1, T = (n, per, dur) => ({ n, per, sum: n * per, dur: num(Math.round(dur * 100) / 100) + ' s' });
    if (d.arch === 'rings') return T(d.ticks, m / d.ticks, d.dur);
    if (d.arch === 'bonds') return T(Math.round(d.dur / d.tick), m, d.dur);
    if (d.arch === 'volcano') { const z = { dur: d.dur - 0.4, tick: 0.5 }; return T(hitsOf(z, 0.4), d.lava / (z.dur / z.tick), z.dur); } // Lavasee
    if (d.arch === 'zone' && !d.blades && !d.storm && isFinite(d.dur)) return T(hitsOf(d), d.perTick ? m : m / Math.max(1, d.dur / d.tick), d.dur);
    return null;
  }
  const dotTxt = q => 'bis zu ' + sum(q.sum) + ' Schaden in ' + q.dur + ': ' + q.n + ' Treffer mit je ' + pct(q.per), dotKurz = q => 'bis ' + sum(q.sum) + ' in ' + q.dur + ': ' + q.n + ' Treffer mit je ' + pct(q.per);
  const up1 = t => t[0].toUpperCase() + t.slice(1);
  // mehrere Einschläge: Zeit vom ersten bis zum letzten
  const multiT = d => { const [a, b] = [d.cnt - (d.vary || 0), d.cnt + (d.vary || 0)].map(n => sec((n - 1) * d.gap)); return (a === b ? a : a + ' bis ' + b) + ' s'; };
  // mehrere Treffer auf dasselbe Ziel: alles zusammen
  const allTxt = d => { const n = d.hops || d.volley || d.salvo || d.blades || (d.arch === 'boom' ? d.waves : 0), m = d.mult ?? 1; return n ? ', zusammen bis zu ' + sum(n * m) : ''; };
  function describe(d) {
    if (!d) return [];
    if (d.neu) return typLine(d, NEU.lang(d, pct, num));
    if (d.metronome) return ['Metronom: jedes Mal eine zufällige Attacke irgendeines Typs und jeder Stufe', ...(d.rgb ? ['RGB-Mew: 30 % kürzere Abklingzeit'] : [])];
    const out = [], m = d.mult == null ? 1 : d.mult;
    const shape = {
      melee: d.back ? 'Rast auf ein Ziel zu, trifft es im Nahkampf und fliegt sofort zurück' : d.blink ? 'Taucht hinter dem Ziel auf, dann Nahkampf' : d.dash ? 'Stürmt auf ein Ziel zu, dann Nahkampf' : 'Nahkampf gegen ein Ziel',
      proj: d.volley ? d.volley + ' Geschosse in ' + sec((d.volley - 1) * (d.vgap || 0.1)) + ' s auf ein Ziel' : d.twin ? '2 Geschosse auf das Ziel und den nächsten Gegner, treffen immer' : 'Geschoss auf ein Ziel',
      cone: d.wind ? 'Holt ' + num(d.wind) + ' s lang aus (dabei ' + pct(1 - d.windSlow) + ' langsamer), dann Schlag: trifft alle Gegner vor dir' : 'Kurzer Kegel: trifft alle Gegner vor dir',
      beam: d.rend && !d.flood ? 'Strahl: geht durch Hindernisse und trifft alle Gegner in einer Linie' : d.rend ? 'Sichel: fliegt durch die ganze Arena und durch Hindernisse, trifft alle Gegner auf ihrem Weg' : d.crush ? 'Walze: rollt geradeaus durch die Arena, trifft alle Gegner auf ihrem Weg' : 'Strahl: trifft alle Gegner in einer Linie',
      aoe: d.hops ? d.hops + ' Hüpfer in ' + sec(d.hops * d.delay) + ' s fast auf der Stelle, Fläche um dich bei jedem Aufkommen' : d.self ? 'Fläche um dich' : d.plunge ? 'Sturz aus der Luft auf das Ziel, Fläche beim Aufprall' : d.front ? 'Schlag auf den Boden, Fläche um dich' : d.leap ? 'Sprung auf die Gegner, Fläche beim Aufprall' : 'Fläche um das Ziel',
      boom: d.waves + ' Schallringe laufen in ' + sec((d.waves - 1) * d.gap + d.grow) + ' s nacheinander von dir nach außen und treffen alle Gegner, die sie erreichen',
      bonds: 'Setzt 3 zufällige Punkte in die Arena, für Gegner unsichtbar. Nach ' + num(d.wait) + ' s verbinden sie sich ' + num(d.dur) + ' s lang mit Strahlen',
      multi: (d.vary ? d.cnt - d.vary + ' bis ' + (d.cnt + d.vary) : d.cnt || 1) + ' Einschläge in ' + multiT(d) + ', verteilt über eine Fläche' + (d.drift ? ', die langsam weiterzieht' : '') + (d.final ? ', dazu ein großer Schlusseinschlag mit ' + pct(d.final.mult) + ' Schaden' : ''),
      zone: d.lane ? 'Schneesturm: fegt ' + num(d.dur) + ' s lang geradeaus durch das Ziel, bis zu ' + pct(d.laneMax) + ' der Arena weit' : d.lash ? 'Zwei lange Bänder treffen ' + num(d.dur) + ' s lang alle Gegner in der Nähe' : d.blades ? d.blades + (d.ward ? ' Eiszapfen kreisen' : ' Klingen wirbeln') + ' um dich und treffen Gegner nah bei dir' : d.aura ? 'Dein Körper steht ' + num(d.dur) + ' s in Flammen und trifft alle Gegner nah bei dir. Andere Attacken laufen weiter' : d.wander && !d.swarm ? 'Großer Wirbel, der ' + num(d.dur || 0) + ' s lang durch die Arena wandert' : d.swarm ? d.swarm + ' Feuerwirbel, die ' + num(d.dur || 0) + ' s lang durch die Arena wandern' : d.storm ? 'Gewitterwolke für ' + num(d.dur || 0) + ' s: ' + hitsOf(d) * d.bolts + ' Blitze schlagen verteilt ein' : d.move ? 'Wirbel, der ' + num(d.dur || 0) + ' s lang dem Ziel folgt' : 'Bleibende Fläche für ' + num(d.dur || 0) + ' s',
      chain: d.zip ? 'Blitzkugel: springt auf bis zu ' + (d.cnt || 1) + ' Gegner über' : 'Springt auf bis zu ' + (d.cnt || 1) + ' Gegner über',
      dashline: 'Rast in einer Linie durch alle Gegner',
      blaze: 'Verbrennt alle Gegner. Wer schon brennt, lodert aus: ' + pct(d.burst || 2.5) + ' Schaden, danach endet die Verbrennung',
      soulChain: 'Ketten reißen die Karte des Ziels ' + num(d.split || 1) + ' s in zwei Hälften (es kann nichts tun)',
      judgment: (d.cnt - d.vary) + ' bis ' + (d.cnt + d.vary) + ' Lichter fallen ' + num(d.dur || 10) + ' s lang auf zufällige Stellen der ganzen Arena',
      zigzag: 'Rast im Zickzack durch alle Gegner, trifft jeden einmal',
      runblade: 'Rast durch alle Gegner auf das Ziel zu, am Ende ein Hieb im Halbkreis vor dir',
      phantom: 'Reißt ' + num(d.delay) + ' s lang den Boden auf und verschwindet ' + num(d.gone || 0) + ' s darin (nicht angreifbar). Rast an anderer Stelle durch die Gegner wieder heraus, am Ende ein Klauenhieb um dich',
      dream: 'Versinkt ' + num(d.vanish || 1.5) + ' s als Schatten im Boden (nicht angreifbar). Ein kleiner Schatten greift das Ziel von hinten an',
      trap: 'Falle ' + (d.self ? 'unter dir ' : '') + 'für ' + num(d.dur || 0) + ' s, für Gegner unsichtbar. Löst einmal aus, wenn ein Gegner darauf tritt (frühestens nach ' + num(TRAP_ARM) + ' s)',
      sphere: d.spear ? 'Eisspeer: fliegt bis zu ' + pct(d.fly) + ' der Arena weit, trifft alle Gegner auf seinem Weg. Am Ende platzt er: ' + pct(d.pop.mult) + ' Schaden für alle direkt daneben' : d.pierce ? 'Lädt ' + num(d.delay || 1) + ' s auf, dann fliegt eine Kugel quer durch die Arena und trifft alle Gegner auf ihrem Weg' : d.salvo ? 'Schießt ' + d.salvo + ' Wasserbälle quer durch die Arena und lädt vor dem ersten ' + num(d.delay) + ' s auf, vor jedem weiteren ' + num(d.reload || d.delay) + ' s. Jeder platzt am ersten Gegner oder Hindernis und trifft alle direkt daneben' : 'Lädt ' + num(d.delay || 1) + ' s auf, dann fliegt eine Kugel quer durch die Arena. Sie platzt am ersten Gegner oder Hindernis und trifft alle direkt daneben',
      magsalve: 'Steht ' + num(d.hold || 4) + ' s still und lenkt gegnerische Geschosse, Kugeln, Strahlen und Ketten in der Nähe auf sich. Dann fliegen ' + (d.balls || 1) + ' Magnetkugeln auf bis zu ' + (d.balls || 1) + ' Gegner, zuerst auf die stärksten Angreifer. Jede explodiert und trifft alle in der Nähe',
      mirror: 'Blase um dich für ' + num(d.dur) + ' s: gegnerische Geschosse, Kugeln und Strahlen prallen ab und treffen deine Gegner. Nahkampf und Flächen gehen durch',
      rings: 'Bis zu ' + d.cnt + ' Ringe schweben zu verschiedenen Gegnern und legen sich ' + num(d.dur) + ' s um sie',
      hand: 'Eine weiße Hand schwebt zu einem eigenen Pokémon in der Nähe und bleibt bis zu dessen nächster Attacke. Ist keins in der Nähe, hilft sie dir',
      taunt: 'Provoziert alle Gegner in der Nähe: Sie greifen ' + num(d.dur) + ' s lang nur dich an',
      volcano: 'Vulkan: schleudert ' + num(BOMB_T) + ' s lang ' + (d.cnt - d.vary) + ' bis ' + (d.cnt + d.vary) + ' Lavabomben ' + (d.ganz ? 'über die ganze' : 'durch die') + ' Arena und hinterlässt einen Lavasee'
    }[d.arch];
    if (shape) out.push(shape);
    // Schaden
    if (d.arch === 'soulChain') out.push(pct(d.pct || 0.5) + ' der max. KP des Ziels als Schaden');
    else if (d.arch === 'runblade') out.push(pct(m) + ' Schaden beim Durchrasen, ' + pct(d.slash) + ' beim Hieb');
    else if (d.arch === 'phantom') out.push(pct(m) + ' Schaden beim Durchrasen, ' + pct(d.slash) + ' beim Klauenhieb');
    else if (d.arch === 'hand') out.push('Diese Attacke macht ' + (d.handMul === 2 ? 'doppelten' : num(d.handMul) + '-fachen') + ' Schaden', 'Heilt das Pokémon sofort um ' + pct(d.handHeal) + ' seiner max. KP', 'Im ganzen Kampf: Du bekommst +' + pct(d.handWalk) + ' Lauftempo');
    else if (d.hpDmg) out.push('Schaden: ' + pct(d.hpDmg) + ' deiner aktuellen KP, mindestens ' + pct(d.hpMin) + ' deiner max. KP');
    else if (d.storm) out.push(pct(d.bolt) + ' Schaden je Blitz', 'Jeder Treffer betäubt ' + num(d.boltStun) + ' s');
    else if (d.multMax) out.push(pct(m) + ' bis ' + pct(d.multMax) + ' Schaden (je Einsatz zufällig)');
    else if (d.core) out.push(pct(d.coreMult) + ' Schaden in der Mitte, ' + pct(m) + ' außen');
    else if (d.arch === 'volcano') out.push(pct(m) + ' Schaden beim Ausbruch, ' + pct(d.bomb) + ' je Lavabombe', 'Lavasee: ' + dotTxt(dotOf(d)));
    else if (d.arch === 'bonds') out.push('Je Strahl: ' + dotTxt(dotOf(d)), 'Feld dazwischen: ' + dotTxt(dotOf({ ...d, mult: d.field })));
    else if (dotOf(d)) out.push((d.swarm ? 'Je Wirbel ' : d.arch === 'rings' ? 'Je Ring ' : '') + (d.swarm || d.arch === 'rings' ? dotTxt(dotOf(d)) : up1(dotTxt(dotOf(d)))));
    else if (d.arch !== 'blaze' && d.arch !== 'taunt') out.push(pct(m) + ' Schaden' + (d.hops ? ' je Hüpfer' : d.volley ? ' je Geschoss' : d.salvo ? ' je Ball' : d.twin ? ' je Geschoss' : d.arch === 'magsalve' ? ' je Kugel' : d.arch === 'mirror' ? ', wenn die Blase am Ende platzt' : d.ward ? ' je Zapfen' : d.blades ? ' je Klinge, jeder Treffer verbraucht eine' : d.arch === 'judgment' ? ' je Licht' : d.arch === 'multi' ? ' je Einschlag' : d.arch === 'boom' ? ' je Ring' : d.half ? ', halbiert sich mit jedem weiteren Ziel' : d.arch === 'chain' ? ' je Ziel' : d.claw ? ' je Hieb, ' + d.claw[0] + ' bis ' + d.claw[1] + ' Hiebe in ' + sec((d.claw[0] - 1) * CLAW_GAP) + ' bis ' + sec((d.claw[1] - 1) * CLAW_GAP) + ' s, zusammen ' + sum(d.claw[0] * m) + ' bis ' + sum(d.claw[1] * m) : '') + allTxt(d));
    if (d.arch === 'chain' && !d.half) out.push('Jeder Sprung macht 25 % weniger Schaden');
    if (d.arch === 'rings') out.push('Setzt der Gegner eine Attacke ein, macht sie nur ' + pct(d.cut) + ' Schaden und der Ring löst sich auf', 'Sonst platzt der Ring am Ende: ' + pct(d.pop) + ' Schaden');
    if (d.arch === 'magsalve') out.push('Dazu ' + pct(d.share) + ' des Schadens, der dich dabei trifft. Je mehr, desto größer die Explosionen', num(d.hold || 4) + ' s lang: Du erleidest ' + pct(d.cut) + ' weniger Schaden, keine Zustände und keinen Rückstoß');
    if (d.wind) out.push('Dazu der Schaden, den du beim Ausholen erleidest');
    if (d.arch === 'taunt') out.push('Vergiftet ' + d.poison + '-fach, sonst kein Schaden', num(d.dur) + ' s lang: Du bekommst +' + pct(d.swift - 1) + ' Lauftempo und ' + pct(d.evadeP) + ' Ausweichchance');
    if (d.arch === 'mirror') out.push('Abgeprallte Angriffe machen ' + pct(d.bounce) + ' ihres Schadens');
    if (d.chargeT) out.push('Lädt ' + num(Math.round((d.chargeT + (d.arch === 'proj' || d.arch === 'runblade' ? 0 : d.delay || 0.3)) * 100) / 100) + ' s auf');
    else if (d.delay >= 1 && ['aoe', 'beam', 'zone', 'volcano'].includes(d.arch)) out.push('Trifft erst nach ' + num(d.delay) + ' s');
    if (d.hover) out.push('Beim Aufladen in der Luft: kein Rückstoß');
    if (d.charge) out.push('Zu Beginn des Kampfes halbe Abklingzeit');
    if (d.drain) out.push('Heilt dich um ' + pct(d.drain) + ' des Schadens');
    if (d.charges) out.push(d.charges + ' Aufladungen: 2 Einsätze kurz nacheinander, jede lädt einzeln nach');
    if (d.ready) out.push('Zu Beginn des Kampfes sofort bereit');
    if (d.startN) out.push('Zu Beginn des Kampfes ' + d.startN + ' Aufladungen' + (d.arch === 'trap' ? ': legt 2 Fallen kurz nacheinander' : ''));
    if (d.full) out.push(pct(d.full) + ' Chance ' + (d.fullEach ? d.claw ? 'je Hieb ' : d.volley ? 'je Geschoss ' : d.ward ? 'je Zapfen ' : 'je Einschlag ' : '') + 'auf Volltreffer');
    if (d.dbl) out.push(pct(d.dbl) + ' Chance auf doppelten Schaden');
    if (d.bigP) out.push(pct(d.bigP) + ' Chance: stattdessen Schaden in Höhe von ' + pct(d.big) + ' der max. KP des Ziels');
    if (d.shieldUp) out.push('+' + pct(d.shieldUp) + ' Schaden, solange du einen Schild, Projektilschild oder Stahlpanzer hast');
    if (d.lowBonus) out.push('+' + pct(d.lowBonus) + ' Schaden gegen Gegner unter 50 % KP');
    if (d.sunCd) out.push('Bei Sonne: −' + num(d.sunCd) + ' s Abklingzeit');
    if (d.sunR) out.push('Bei Sonne: Radius ' + pct(d.sunR - 1) + ' größer');
    if (d.cdGrow) out.push('Jeder Einsatz: +' + num(d.cdGrow) + ' s Abklingzeit bis zum Ende des Kampfes');
    if (d.soulUp) out.push('Bei einem K.o.: einmalig +' + pct(d.soulUp) + ' Schaden bis zum Ende des Kampfes');
    if (d.rage) out.push('Jeder Einsatz: +' + pct(d.rage) + ' Schaden bis zum Ende des Kampfes');
    // Wirkung auf Gegner
    if (d.lastR) out.push('Letzter Ring: ' + (d.lastR === 2 ? 'doppelter' : num(d.lastR) + '-facher') + ' Radius');
    if (d.knock > 0) out.push(d.waves ? 'Letzter Ring: ' + (d.knock >= 26 ? 'starker Rückstoß' : 'Rückstoß') : d.knock >= 26 ? 'Starker Rückstoß' : d.hops ? 'Leichter Rückstoß' : 'Rückstoß');
    if (d.fling) out.push(pct(d.fling) + ' Chance auf Wegschleudern');
    if (d.knock < 0) out.push('Zieht Gegner heran');
    if (d.drag) out.push('Zieht Gegner mit');
    if (d.trFling) out.push('Trainer: ' + pct(d.trFling) + ' Chance auf Wegschleudern');
    if (d.sleep) out.push('Jeder Gegner darin schläft einmal ' + num(d.sleep) + ' s ein' + (d.sleepNot === 'dark' ? ' (Finsternis-Pokémon nicht)' : ''));
    if (d.sleepAim) out.push('Ziel schläft ' + num(d.sleepAim) + ' s ein');
    if (d.asleep) out.push((d.asleep === 2 ? 'Doppelter' : num(d.asleep) + '-facher') + ' Schaden gegen Schlafende');
    if (d.trAqua) out.push(d.trAquaCd === d.trAqua ? 'Trainer: Größe, Reichweite, Schaden und Abklingzeit +' + pct(d.trAqua - 1) : 'Trainer: Größe, Reichweite und Schaden +' + pct(d.trAqua - 1) + ', Abklingzeit +' + pct(d.trAquaCd - 1));
    if (d.sog) out.push('Zieht Gegner erst ' + num(d.sog.t) + ' s lang in die Mitte, dann Explosion');
    if (d.pull > 0) out.push('Zieht Gegner in die Mitte');
    if (d.pull < 0) out.push('Drückt Gegner weg');
    if (d.root) out.push(typeof d.root === 'number' ? (d.rootAfter ? 'Hält nach der Betäubung noch ' : 'Hält ') + num(d.root) + ' s fest' : 'Hält fest, solange Gegner darin sind');
    if (d.iceAfter) out.push('Friert nach der Betäubung noch ' + num(d.iceAfter) + ' s ein');
    if (d.floatAfter) out.push('Lässt nach der Betäubung noch ' + num(d.floatAfter) + ' s schweben');
    if (d.toss) out.push('Schleudert weg, beim Aufprall ' + pct(d.tossHp) + ' der max. KP als Schaden');
    if (d.iceFirst) out.push('Friert beim ersten Treffer ' + num(d.iceFirst) + ' s ein');
    if (d.slow) out.push('Verlangsamt');
    if (d.crush) out.push('Beendet gegnerische Zonen, Fallen und Gefahren der Arena, die sie berührt');
    if (d.tear) out.push('Durchbricht Schilde und Schutz-Attacken getroffener Gegner und beendet sie', 'Beendet gegnerische Zonen, Fallen und Geschosse sowie Gefahren der Arena, die sie berührt');
    if (d.slowFor) out.push('Verlangsamt ' + num(d.slowFor) + ' s');
    if (d.stun) out.push(d.stunP ? pct(d.stunP) + ' Chance: betäubt ' + num(d.stun) + ' s' : 'Betäubt ' + num(d.stun) + ' s');
    if (d.stunFor) out.push('Betäubt ' + num(d.stunFor) + ' s');
    if (d.paraFix) out.push('Lähmt ' + num(d.paraFix) + ' s');
    if (d.para) out.push(d.para >= 1 ? 'Lähmt' : pct(d.para) + ' Chance: lähmt');
    if (d.burnAlways) out.push('Verbrennt immer');
    if (d.warp) out.push(pct(d.warp) + ' Chance: teleportiert an eine zufällige Stelle der Arena');
    if (d.kreis) out.push('Beim Aufladen: Der ganze Kampf läuft ' + pct(1 - d.kreis.slow) + ' langsamer, auch dein Team. Nur die Kampfzeit läuft normal weiter');
    if (d.cdPlus) out.push('Verlängert alle Abklingzeiten getroffener Gegner um ' + num(d.cdPlus) + ' s');
    if (d.poisonAll) out.push('Vergiftet immer');
    if (d.confuse) out.push('Verwirrt');
    if (d.gifts) out.push(d.gifts > 1 ? 'Vergiftet ' + d.gifts + '-fach' : 'Vergiftet immer');
    if (d.puddle) out.push('Hinterlässt ' + num(d.puddle) + ' s lang eine Giftlache: verlangsamt und vergiftet ' + Math.ceil(d.puddle - 0.5) + '-mal' + (d.puddleN > 1 ? ', jedes Mal ' + d.puddleN + '-fach' : ''));
    if (d.floatFor) out.push((d.floatCh ? pct(d.floatCh) + ' Chance: lässt' : 'Lässt') + ' Gegner ' + num(d.floatFor) + ' s schweben');
    if (d.levitate) out.push('Lässt Gegner ' + num(d.levitate) + ' s schweben, dann Absturz');
    if (d.lift) out.push('Lässt das Ziel ' + num(d.delay) + ' s schweben, dann Absturz mit +25 % Schaden');
    if (d.abyss) out.push('Besiegt Gegner unter ' + pct(d.abyss) + ' KP sofort');
    if (d.stones) out.push(d.stones + ' Felsen fallen nebeneinander, jeder Gegner wird nur einmal getroffen');
    if (d.boulder) out.push((d.stones ? 'Felsen bleiben ' : d.rest ? 'Hammer bleibt ' : 'Fels bleibt ') + num(d.boulder) + ' s als Hindernis liegen');
    if (d.column) out.push('Lässt eine Säule stehen (umgestoßen: 20 % der max. KP als Schaden und 0,5 s betäubt)');
    if (d.trees) out.push('Lässt ' + d.trees + ' Bäume wachsen (umgestoßen: 20 % der max. KP als Schaden und 0,5 s betäubt)');
    // Wirkung auf dich und dein Team
    if (d.ride) out.push('Du reitest auf der Welle mit');
    if (d.haste) out.push('Danach ' + num(d.haste) + ' s lang: +100 % Lauftempo');
    if (d.boost) out.push('Danach Temposchub');
    if (d.evade) out.push('Danach ' + num(d.evade) + ' s lang: ' + pct(d.evadeP || 0.5) + ' Ausweichchance');
    if (d.recoil) out.push('Kostet dich ' + pct(d.recoil) + ' deiner max. KP');
    if (d.selfPara) out.push('Danach bist du selbst ' + num(d.selfPara) + ' s gelähmt');
    if (d.selfStun) out.push('Danach bist du selbst ' + num(d.selfStun) + ' s betäubt');
    if (d.healHit) out.push('Jedes Licht, das trifft, heilt dich um ' + pct(d.healHit) + ' deiner max. KP');
    if (d.wash) out.push('Beim Einsatz: beendet deine Verbrennung und heilt dich um ' + pct(d.wash) + ' deiner max. KP');
    if (d.healPer) out.push('Jeder getroffene Gegner heilt dich um ' + pct(d.healPer) + ' deiner max. KP');
    if (d.heal) out.push('Trifft sie, heilt sie dich um ' + pct(d.heal) + ' deiner max. KP');
    if (d.aura) out.push(num(d.dur) + ' s lang: Du bekommst +' + pct(d.swift - 1) + ' Lauftempo');
    if (d.ward) out.push(pct(d.wardP) + ' Chance je Zapfen: friert ' + num(d.ward) + ' s ein', 'Jeder Zapfen wirkt einmal: Er trifft oder wehrt einen Angriff ganz ab (nicht Flächen und Zonen). Nahkämpfer frieren dabei zu ' + pct(d.wardP) + ' ein', 'Abklingzeit beginnt erst, wenn alle Zapfen weg sind');
    if (d.blades && !d.ward) { out.push('Solange Klingen wirbeln: Du erleidest ' + pct(d.bladeCut) + ' weniger Schaden und bekommst +' + pct(d.bladeSpd) + ' Lauftempo'); out.push('Abklingzeit beginnt erst, wenn alle Klingen weg sind'); }
    if (d.selfShield) out.push('Schild für ' + num(d.selfShield) + ' s: Du erleidest 30 % weniger Schaden');
    if (d.fort) out.push('Wirft ' + num(d.fort.dur) + ' s lang gegnerische Geschosse, Kugeln, Strahlen und Ketten zurück. Nahkampf und Flächen gehen durch', num(d.fort.dur) + ' s lang: Du erleidest ' + pct(d.fort.cut) + ' weniger Schaden, bekommst aber −' + pct(d.fort.slow) + ' Lauftempo');
    if (d.bubble) out.push('Projektilschild' + (d.bubbleAlly ? ' für dich und dein nächstes anderes Pokémon' : ' für dich') + (d.bubbleN > 1 ? ': blockt ' + d.bubbleN + ' Angriffe' : ''));
    if (d.charm) out.push(pct(d.charm) + ' Chance: verwirrt und lähmt');
    if (d.starLuck) out.push('Eigene Pokémon darin (auch du): ' + num(d.starDur) + ' s lang +' + pct(d.starLuck) + ' Volltrefferchance');
    if (d.luck) out.push('Eigene Pokémon darin (auch du): +' + pct(d.luck) + ' Volltrefferchance');
    if (d.gloom) out.push('Breitet sich ' + num(d.grow) + ' s lang aus', 'Alle Finsternis-Pokémon darin (auch gegnerische): +' + pct(d.gloom) + ' Schaden und ' + pct(d.gloomEvade) + ' Ausweichchance');
    if (d.fear) out.push('Macht ' + num(d.fear) + ' s Angst');
    if (d.rally) out.push('Eigene Pokémon darin (auch du): ' + num(d.rallyDur || 2.5) + ' s lang +' + pct(d.rally) + ' Schaden');
    if (d.teamHeal) out.push('Heilt eigene Pokémon darin (auch dich) jede Sekunde um ' + pct(d.teamHeal) + ' ihrer max. KP');
    if (d.allyHeal) out.push('Heilt dein nächstes anderes Pokémon um ' + pct(d.allyHeal) + ' seiner max. KP');
    if (d.cleanseAll) out.push('Trifft sie, befreit sie alle eigenen Pokémon (auch dich) von allen Zuständen');
    if (d.cleanseOne) out.push('Befreit dich und ein anderes eigenes Pokémon von je einem Zustand');
    if (d.cleanse) out.push('Befreit bis zu ' + d.cleanse + ' eigene Pokémon (auch dich) von allen Zuständen');
    if (d.trapCdBack) out.push('Beim Auslösen: −' + num(d.trapCdBack) + ' s Abklingzeit');
    typLine(d, out);
    return out;
  }
  // Zeile zum Typ-Effekt am Ende der Beschreibung
  function typLine(d, out) {
    if (TYPE_FX[d.k] && !(d.k === 'fighting' && !(d.knock > 0)) && d.arch !== 'blaze' && d.typeP !== 0 && !(d.k === 'electric' && d.para === 1) && !(d.k === 'fire' && d.burnAlways)) out.push((d.k === 'normal' || d.k === 'fighting' || d.k === 'metal' ? '' : d.typeP === 1 && !TYPE_ALWAYS[d.k] ? 'Immer: ' : typeChance(d.k, d.typeP) === 1 ? (d.arch === 'rings' ? 'Anlegen und Platzen: ' : 'Jeder Treffer ') : pct(typeChance(d.k, d.typeP)) + ' Chance je Treffer: ') + TYPE_FX[d.k]), d.tm && d.typeP !== 1 && (out[out.length - 1] += ' (nur Pokémon vom selben Typ)');
    return out;
  }
  // Kurzfassung für TMs: wen sie trifft, wie viel Schaden, höchstens 3 Effekte (das Besondere zuerst). Alles Weitere steht in describe
  const TYPE_SHORT = { fire: 'verbrennt', water: 'verlangsamt', ice: 'verlangsamt', grass: 'heilt dich', electric: 'lähmt', psychic: 'verwirrt', dark: 'vergiftet', fairy: 'heilt dich' };
  function brief(d, n = 3) { // n: höchstens so viele Effekte (Vergleich vor dem Ersetzen: alle)
    if (d.neu) { const [hit, dmg, fx] = NEU.kurz(d, pct, x => num(Math.round((x || 0) * 100) / 100) + ' s'), p = typeChance(d.k, d.typeP); if (TYPE_SHORT[d.k] && d.typeP !== 0 && !((d.k === 'water' || d.k === 'ice') && d.slowFor)) fx.push((p === 1 ? '' : pct(p) + ': ') + TYPE_SHORT[d.k] + (d.tm ? ' (nur gleicher Typ)' : '')); if (d.knock > 0) fx.push('Rückstoß'); return { hit, dmg, fx: fx.slice(0, n) }; }
    const s = x => num(Math.round((x || 0) * 100) / 100) + ' s', m = d.mult == null ? 1 : d.mult, fx = [], F = (c, t) => { if (c) fx.push(t); };
    const hit = {
      melee: 'ein Ziel, Nahkampf', proj: d.volley ? 'ein Ziel, ' + d.volley + ' Geschosse' : d.twin ? '2 Ziele' : 'ein Ziel', cone: 'alle vor dir', beam: 'alle in einer Linie', dashline: 'alle in einer Linie',
      aoe: d.hops ? 'alle nah bei dir, ' + d.hops + ' Hüpfer' : d.self || d.front ? 'alle um dich' : 'alle um das Ziel', multi: 'Fläche, ' + (d.vary ? d.cnt - d.vary + ' bis ' + (d.cnt + d.vary) : d.cnt || 1) + ' Einschläge in ' + multiT(d), boom: 'alle um dich, ' + d.waves + ' Ringe', bonds: '3 Strahlen und das Feld dazwischen, ' + s(d.dur || 3), chain: 'bis zu ' + (d.cnt || 1) + ' Gegner',
      zone: d.lane ? 'gerade Bahn durch die Arena, ' + s(d.dur) : d.lash ? 'alle in der Nähe, ' + s(d.dur) : d.blades ? 'alle nah bei dir' : d.aura ? 'alle nah bei dir, ' + s(d.dur) : d.wander || d.swarm ? 'wandernder Wirbel, ' + s(d.dur) : d.storm ? hitsOf(d) * d.bolts + ' Blitze ringsum in ' + s(d.dur) : d.move ? 'folgt dem Ziel, ' + s(d.dur) : 'Fläche, ' + s(d.dur),
      blaze: 'alle Gegner', soulChain: 'ein Ziel', judgment: 'ganze Arena, ' + s(d.dur || 10), dream: 'ein Ziel, von hinten', phantom: 'alle auf dem Weg', runblade: 'alle auf dem Weg und vor dir', zigzag: 'alle auf dem Zickzackweg', trap: 'wer in die Falle tritt', sphere: d.salvo ? d.salvo + ' Bälle, platzen bei Kontakt' : d.spear ? 'alle auf der Flugbahn, platzt am Ende (' + pct(d.pop.mult) + ')' : d.pierce ? 'alle auf der Flugbahn' : 'alle beim Aufprall',
      rings: 'bis zu ' + d.cnt + ' Gegner, ' + s(d.dur), magsalve: 'bis zu ' + d.balls + ' Gegner', mirror: 'alle um dich', taunt: 'alle in der Nähe', hand: 'ein eigenes Pokémon', volcano: 'alle um den Vulkan'
    }[d.arch] || '';
    const dmg = d.multMax ? pct(m) + ' bis ' + pct(d.multMax) : d.core ? pct(d.coreMult) + ' Mitte, ' + pct(m) + ' außen' : d.arch === 'runblade' ? pct(m) + ' + Hieb ' + pct(d.slash) : d.arch === 'phantom' ? pct(m) + ' + Klauenhieb ' + pct(d.slash) : d.hpDmg ? pct(d.hpDmg) + ' deiner aktuellen KP' : d.arch === 'soulChain' ? pct(d.pct || 0.5) + ' der max. KP' : d.arch === 'blaze' ? pct(d.burst || 2.5) + ', wenn sie brennen' : d.arch === 'hand' ? 'keiner' : d.arch === 'taunt' ? 'nur Gift' : d.storm ? pct(d.bolt) + ' je Blitz' : d.arch === 'volcano' ? 'Ausbruch ' + pct(m) + ', ' + pct(d.bomb) + ' je Lavabombe, Lavasee ' + dotKurz(dotOf(d)) : d.arch === 'bonds' ? 'je Strahl ' + dotKurz(dotOf(d)) + ', Feld ' + dotKurz(dotOf({ ...d, mult: d.field })) : dotOf(d) ? (d.swarm ? 'je Wirbel ' : d.arch === 'rings' ? 'je Ring ' : '') + dotKurz(dotOf(d)) :
      pct(m) + (d.hops ? ' je Hüpfer' : d.volley || d.twin ? ' je Geschoss' : d.arch === 'magsalve' ? ' je Kugel' : d.salvo ? ' je Ball' : d.ward ? ' je Zapfen' : d.blades ? ' je Klinge' : d.arch === 'judgment' ? ' je Licht' : d.arch === 'multi' ? ' je Einschlag' : d.arch === 'boom' ? ' je Ring' : d.half ? ', halbiert sich je Ziel' : d.arch === 'chain' ? ' je Ziel' : d.claw ? ' je Hieb, ' + d.claw[0] + ' bis ' + d.claw[1] + ' Hiebe' : '') + allTxt(d).replace('bis zu', 'bis');
    // das Besondere der Attacke
    F(d.bigP, pct(d.bigP || 0) + ': ' + pct(d.big || 0) + ' der max. KP');
    if (d.arch === 'hand') fx.push('nächste Attacke: ' + d.handMul + '-facher Schaden', 'heilt es um ' + pct(d.handHeal) + ' KP', 'du: +' + pct(d.handWalk) + ' Lauftempo');
    F(d.arch === 'rings', 'platzt am Ende: ' + pct(d.pop && !d.pop.mult ? d.pop : 0)); F(d.arch === 'rings', 'halbiert den nächsten Angriff');
    F(d.arch === 'mirror', 'Geschosse prallen ' + s(d.dur) + ' lang ab'); F(d.arch === 'taunt', 'Gegner greifen ' + s(d.dur) + ' nur dich an'); F(d.arch === 'magsalve', 'gibt erlittenen Schaden zurück'); F(d.arch === 'blaze', 'verbrennt alle anderen'); F(d.arch === 'soulChain', 'Ziel ' + s(d.split || 1) + ' hilflos');
    F(d.arch === 'volcano', 'hinterlässt einen Lavasee'); F(d.wind, 'gibt erlittenen Schaden zurück'); F(d.abyss, 'unter ' + pct(d.abyss) + ' KP: sofort besiegt'); F(d.teamHeal, 'heilt eigene Pokémon ' + pct(d.teamHeal || 0) + ' KP je Sekunde'); F(d.allyHeal, 'heilt ein anderes Pokémon um ' + pct(d.allyHeal) + ' KP'); F(d.healPer, 'heilt dich je Treffer um ' + pct(d.healPer) + ' KP'); F(d.heal, 'heilt dich um ' + pct(d.heal) + ' KP'); F(d.healHit, 'heilt dich je Licht um ' + pct(d.healHit) + ' KP'); F(d.drain, 'heilt dich um ' + pct(d.drain) + ' des Schadens');
    F(d.charm, pct(d.charm || 0) + ': verwirrt und lähmt'); F(d.starLuck, 'Team darin: +' + pct(d.starLuck || 0) + ' Volltrefferchance für ' + s(d.starDur || 3)); F(d.luck, 'Team darin: +' + pct(d.luck || 0) + ' Volltrefferchance'); F(d.gloom, 'Finsternis-Pokémon darin: +' + pct(d.gloom || 0) + ' Schaden, ' + pct(d.gloomEvade || 0) + ' Ausweichchance'); F(d.cleanse || d.cleanseAll, (d.cleanseAll ? 'bei Treffer: ' : '') + 'entfernt Zustände im Team'); F(d.cleanseOne, 'entfernt je einen Zustand bei dir und einem anderen'); F(d.rally, 'Team: +' + pct(d.rally || 0) + ' Schaden für ' + s(d.rallyDur || 2.5)); F(d.recoil, 'kostet dich ' + pct(d.recoil) + ' KP');
    // hält Gegner auf
    F(d.sleep, 'Gegner schlafen ' + s(d.sleep)); F(d.sleepAim, 'Ziel schläft ' + s(d.sleepAim)); F(d.sog, 'zieht Gegner in die Mitte'); F(d.fear, 'macht ' + s(d.fear) + ' Angst'); F(d.stun, (d.stunP ? pct(d.stunP) + ': ' : '') + 'betäubt ' + s(d.stun)); F(d.stunFor, 'betäubt ' + s(d.stunFor)); F(d.boltStun, 'betäubt ' + s(d.boltStun)); F(d.root, typeof d.root === 'number' ? 'hält ' + s(d.root) + ' fest' : 'hält fest'); F(d.floatFor || d.levitate || d.lift, (d.floatCh ? pct(d.floatCh) + ': ' : '') + 'lässt Gegner ' + s(d.floatFor || d.levitate || d.delay) + ' schweben'); F(d.paraFix || d.para, (d.para && d.para < 1 ? pct(d.para) + ': ' : '') + 'lähmt' + (d.paraFix ? ' ' + s(d.paraFix) : '')); F(d.warp, pct(d.warp || 0) + ': teleportiert'); F(d.kreis, 'bremst beim Aufladen den ganzen Kampf'); F(d.cdPlus, 'Abklingzeit der Gegner +' + s(d.cdPlus)); F(d.burnAlways, 'verbrennt immer'); F(d.poisonAll, 'vergiftet immer'); F(d.gifts, d.gifts > 1 ? 'vergiftet ' + d.gifts + '-fach' : 'vergiftet immer'); F(d.confuse, 'verwirrt'); F(d.puddle, 'hinterlässt eine Giftlache');
    // Schaden und Schutz
    F(d.tear, 'durchbricht Schilde'); F(d.tear, 'beendet Zonen und Fallen');
    F(d.full, pct(d.full) + ': Volltreffer'); F(d.dbl, pct(d.dbl) + ': doppelter Schaden'); F(d.asleep, (d.asleep === 2 ? 'doppelter' : num(d.asleep || 0) + '-facher') + ' Schaden gegen Schlafende'); F(d.lowBonus, '+' + pct(d.lowBonus) + ' Schaden unter 50 % KP'); F(d.shieldUp, '+' + pct(d.shieldUp) + ' Schaden mit eigenem Schild'); F(d.crush, 'beendet Zonen und Fallen'); F(d.sunR, 'bei Sonne ' + pct(d.sunR - 1) + ' größer'); F(d.soulUp, 'bei K.o.: +' + pct(d.soulUp) + ' Schaden'); F(d.rage, 'je Einsatz +' + pct(d.rage) + ' Schaden'); F(d.cdGrow, 'Abklingzeit je Einsatz +' + s(d.cdGrow)); F(d.charges, d.charges + ' Aufladungen'); F(d.ready, 'zu Beginn sofort bereit'); F(d.startN, 'zu Beginn ' + d.startN + ' Aufladungen'); F(d.ward, pct(d.wardP || 0) + ': friert ' + s(d.ward) + ' ein'); F(d.ward, 'wehrt Angriffe ab'); F(d.aura, '+' + pct(d.swift - 1) + ' Lauftempo'); F(d.blades && !d.ward, pct(d.bladeCut) + ' weniger Schaden für dich'); F(d.blades && !d.ward, '+' + pct(d.bladeSpd) + ' Lauftempo'); F(d.selfShield, 'Schild für ' + s(d.selfShield)); F(d.bubble, d.bubbleAlly ? 'Projektilschild für dich und ein anderes Pokémon' : 'Projektilschild'); if (d.fort) { F(1, 'wirft ' + s(d.fort.dur) + ' Projektile zurück'); F(1, pct(d.fort.cut) + ' weniger Schaden für dich'); F(1, '−' + pct(d.fort.slow) + ' Lauftempo'); } F(d.evade, pct(d.evadeP || 0.5) + ' Ausweichchance'); F(d.haste, '+100 % Lauftempo'); F(d.boost, 'Temposchub'); F(d.wash, 'heilt dich um ' + pct(d.wash || 0) + ' KP'); F(d.wash, 'beendet deine Verbrennung');
    F(d.iceAfter, 'friert ' + num(d.iceAfter || 0) + ' s ein'); F(d.floatAfter, 'lässt Gegner ' + s(d.floatAfter) + ' schweben'); F(d.toss, 'schleudert weg'); F(d.iceFirst, 'friert ' + num(d.iceFirst || 0) + ' s ein'); F(d.slow || d.slowFor, 'verlangsamt' + (d.slowFor ? ' ' + s(d.slowFor) : ''));
    const own = d.k === 'fire' ? d.burnAlways : d.k === 'dark' ? d.poisonAll : d.k === 'electric' ? d.paraFix || d.para : d.k === 'water' || d.k === 'ice' ? d.slow || d.slowFor : 0; // steht schon da
    if (TYPE_SHORT[d.k] && !own && d.arch !== 'blaze' && d.typeP !== 0) fx.push(d.typeP === 1 ? TYPE_SHORT[d.k] + ' immer' : (typeChance(d.k, d.typeP) === 1 ? '' : pct(typeChance(d.k, d.typeP)) + ': ') + TYPE_SHORT[d.k] + (d.tm ? ' (nur gleicher Typ)' : ''));
    F(d.pull > 0 || d.knock < 0 || d.drag, 'zieht Gegner mit'); F(d.pull < 0 || d.knock > 0, d.knock >= 26 ? 'starker Rückstoß' : d.hops ? 'leichter Rückstoß' : 'Rückstoß'); F(d.fling, pct(d.fling) + ': schleudert weg'); F(d.boulder || d.column || d.trees, 'lässt ' + (d.trees ? 'Bäume' : d.column ? 'eine Säule' : d.stones ? 'Felsen' : d.rest ? 'den Hammer' : 'einen Fels') + ' stehen');
    return { hit: dotOf(d) ? hit.replace(/, [0-9,]+ s$/, '') : hit, dmg, fx: [...new Set(fx)].slice(0, n) };
  }
  // c: {id, name, img, type (EN), hp, dmg, retreat, weak[], resist[], level, owner, atk, stars (0/1/2), ex}
  // Seltenheit → Rahmenstufe: 0 grau, 1 grün, 2 blau, 3 gelb, 4 lila, 5 gold
  // Black White Rare (rotes Victini, weißes Reshiram-ex, schwarzes Zekrom-ex) und RGB Rare (Mew in Rot, Grün, Blau): Rahmen wie Gold, in Cardlocke so selten wie Super Art Rares (RGB-Mew halb so oft)
  const isBwr = r => /black\s*(&|and)?\s*white|schwarz[\s-]*wei(ß|ss)|\brgb\b/i.test(String(r || ''));
  // v170: Secret Rares wie Super Art Rares; Classic Collection (Celebrations) wie Gold; Shiny Rares sind im Kampf immer schillernd
  // v173: Goldkarten der Mega-Ära (Mega Hyper, Futuristic), Black White Rares und RGB-Mew ebenfalls wie Super Art Rares (RGB-Mew seit v638 mit eigenem Bonus und halber Häufigkeit)
  const isSarRar = r => isBwr(r) || /secret|mega hyper|futuristi[cs]/i.test(String(r || '')), isClassic = r => /classic collection/i.test(String(r || '')), isShinyRar = c => /\bshiny\b/i.test(String((c && (c.rar || c.rarEn || c.rarity)) || ''));
  function rarTier(r) {
    if (isBwr(r) || isClassic(r)) return 5;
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
    swsh12: [177, 181, 184, 186] // Silberne Sturmwinde
  };
  const SAR_SET = new Set(Object.entries(SAR_ALT).flatMap(([s, l]) => l.map(n => s + '-' + String(n).toUpperCase())));
  // Goldstar-Karten der EX-Ära (Pokémon ☆, alle 27): zählen wie Super Art Rares, also Goldrahmen, +66 % und genauso selten (v687, Wunsch des Nutzers). TCGdex führt sie nur als „Rare“
  const GOLDSTAR = { ex7: [107, 108, 109], ex8: [105, 106, 107], ex10: [113, 114, 115], ex11: [111, 112, 113], ex12: [90, 91, 92], ex13: [102, 103, 104], ex14: [99, 100], ex15: [100, 101], ex16: [100, 101, 102], pop5: [16, 17] };
  const GOLDSTAR_SET = new Set(Object.entries(GOLDSTAR).flatMap(([s, l]) => l.map(n => s + '-' + n))), isGoldStar = id => GOLDSTAR_SET.has(String(id || ''));
  // Delta-Species-Pokémon (δ hinter dem Namen, alle Karten außer den Goldstars): zählen wie Art Rares, also lila Rahmen, +50 % und genauso selten (v735, Wunsch des Nutzers). TCGdex führt sie nur als Common, Uncommon und Rare
  const DELTA_TAB = { ex11: '1-19 24 27 30 41-42 49 51 53-54 57-59 65-66 68 73', ex12: '93', ex13: '1-17 19 21-22 24 26 35 37 41-43 48-50 52-54 57 61 65-71 73-74 76-77 79 81 84', ex14: '2 4 6 15 18-19 22 26 30 49 68 96', ex15: '1-31 33-50 52-57 59 61-71 90-99', np: '35', pop4: '1-2 15', pop5: '3 5 10-11 13-15' };
  const DELTA = new Set(Object.entries(DELTA_TAB).flatMap(([s, l]) => l.split(' ').flatMap(t => { const [a, b = a] = t.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => s + '-' + (a + i)); }))), isDelta = id => DELTA.has(String(id || ''));
  const SAR_RAR = 'Special Illustration Rare';
  function isSarId(id) {
    id = String(id || ''); const i = id.lastIndexOf('-'); if (i < 0) return false;
    const loc = id.slice(i + 1), n = /^\d+$/.test(loc) ? String(parseInt(loc, 10)) : loc.toUpperCase();
    return SAR_SET.has(id.slice(0, i) + '-' + n);
  }
  // v230: Promos stehen im Kartendatensatz fast alle nur als „Promo“ oder „Common“. Hier zählen sie so wie die gleiche Kartenart in den normalen Sets
  // (Bilder aller Promos ab Schwarz & Weiß einzeln durchgesehen, Nachdrucke über Name, KP und Attacken abgeglichen). Set → Seltenheit → Nummern
  const PROMO_TAB = {
    basep: { 'Common': '1-2 4 7 15 19-20 26-27 29-32 35-39 44-46 49', 'Rare': '3 5 8-14 17-18 21-25 28 34 43 47-48 50 52-53', 'Uncommon': '6 33 51' },
    np: { 'Common': '3 5-8 10 12-13 16-19 24', 'Rare': '1-2 14-15 20-21 23 25 29-35 37-40', 'Uncommon': '4 9 11 22' },
    dpp: { 'Common': '1-3 6 14-16 22-23', 'Rare': '4 13 20-21 24 26-27 32-36 40-44 49-52', 'Rare Holo LV.X': '9-12 17-19 28-31 37-39 45-47 53 56', 'Uncommon': '7-8' },
    hgssp: { 'Common': '24-25', 'Rare': '1-15 19-23', 'Uncommon': '16-17' },
    bwp: { 'Common': '1-3 6-8 10-18 25-27 33 35 52 54-55 65 77 94 97', 'Illustration rare': '43 73-74', 'Rare': '4-5 9 19-24 32 36-38 40-42 44-48 51 53 56-64 66-72 75-76 78-87 90 92 96 98-99 101', 'Uncommon': '34 49 88-89 91 93' },
    xyp: { 'Common': '1-3 11-12 36-38 40 88-89 92 95 131-132 138 143 202', 'Illustration rare': '74-83 110-120 185-186 67a', 'Rare': '5-6 10 13-16 21-24 26 31-32 39 46 49-52 56 59-60 64-65 67-68 90 93-94 96 100-101 109 127-130 137 140-142 144-147 152-153 156 160 162-165 178-179 184 187-197', 'Special illustration rare': '121-126 150a', 'Ultra Rare': '7-9 17-20 25 28-30 34-35 41-45 53-55 61-63 66 69-73 84-87 97-98 102-104 106-108 133-136 148-151 154-155 157-158 166-168 170-171 173-175 180-183 198 200 198a 200a', 'Uncommon': '4 47-48 57-58 139 161' },
    smp: { 'Common': '1-4 6-9 22-24 29 40 42-44 51 76 81 83 86 98 108-114 119-120 153-154 157 162-163 177 183-184 190 194 198-200 206 227 234-235 244', 'Illustration rare': '228', 'Rare': '10-11 13 15 18-21 25-28 30-31 45 47-49 52-55 61 64-65 72-75 77 85 87-89 92-96 99 105-107 115-118 123-124 127-132 135-136 140 142-145 149-152 158-161 164-165 170 179-182 185-186 202-205 207-209 214-215 218-226 237-238 243', 'Secret Rare': '80 155-156 247-248', 'Special illustration rare': '210', 'Ultra Rare': '5 14 16-17 32-39 50 56-60 62-63 66-71 79 82 84 90-91 100-104 121-122 125-126 133-134 137-139 141 146-147 166-169 171-176 178 187-189 191-193 195-197 201 211-213 216-217 229-230 232-233 236 239-242', 'Uncommon': '12 41 46 97 245' },
    swshp: { 'Common': '12 40 82 92-93 117 153 173 175 190 212 231-232 234 303', 'Holo Rare V': '4 14-19 21 30 43 49 55-57 61 63-65 78 83 100-101 104-111 130-131 133-134 139-143 147-151 154-166 176 194 196 198-203 215-219 223-225 235 237-239 250 252 257-259 263 266 280-281 285 287-290 294-295 299-301 306', 'Holo Rare VMAX': '5 45 62 87 102-103 261 264 267 286', 'Holo Rare VSTAR': '195 197 214 236 249 254 256 265 268 291 298 307', 'Illustration rare': '20 282-284', 'Radiant Rare': '230', 'Rare': '1-3 6-11 13 22-25 27-29 31-39 41-42 47-48 51-54 58-60 66-75 79 89-91 94-95 112-116 118-119 123-129 136-138 168-172 177 185-189 191-193 205-211 220-222 233 240-247 269 271-279 304-305', 'Rare Holo LV.X': '135', 'Rare Holo Star': '144', 'Rare PRIME': '132', 'Secret Rare': '76-77 145', 'Shiny rare V': '84-86 96 98 292-293', 'Shiny rare VMAX': '97 99', 'Special illustration rare': '179-184 204 260 262', 'Ultra Rare': '44 50 213 229 248 253 255 297', 'Uncommon': '26 46 80-81 88 122 174 270' },
    svp: { 'Common': '23-24 26 47 61 90 101-102 107 111 115 137-138 190-191 200 214 225 500', 'Double rare': '4 16-18 28-35 49-50 54-55 67-68 86-87 100 103-106 110 126-128 142-147 160-162 177-180 193 196-198 205 215-218', 'Hyper rare': '163-164', 'Illustration rare': '13-14 27 44 51-52 65-66 75 85 88 97-98 123 129-130 141 159 173 189 203 206-212', 'Rare': '1-3 5-12 19-22 25 36-43 46 48 57 59-60 62-64 89 91-96 99 109 112-113 116-117 119-122 133 136 139-140 148-149 151-152 155-158 167-169 182-188 192 199 201-202 213', 'Shiny Ultra Rare': '72-74 78 81 84', 'Shiny rare': '69-71 76-77 79-80 82-83', 'Special illustration rare': '53 131-132', 'Ultra Rare': '56 125 165-166 174-176 194-195 204', 'Uncommon': '15 58 108 118 134-135 153-154 170-172 181' },
    mep: { 'Common': '67-69 78-79 87 94-98 111 115-116', 'Double rare': '11-13 25 29-30 34-36 71-73 81 89-91 99-100', 'Illustration rare': '9-10 22 26-27 31 37-63 70 80 88 101-103 106 117', 'Mega Attack Rare': '23 32-33', 'Rare': '1 3-7 15-21 64 66 74-77 82 85-86 93 104-105 112 114', 'Special illustration rare': '24 107-110', 'Uncommon': '2 8 14 65 83-84 113' },
    miscp: { 'Rare': '1' }
  };
  const PROMO = new Map();
  for (const s in PROMO_TAB) for (const r in PROMO_TAB[s]) for (const t of PROMO_TAB[s][r].split(' ')) {
    const m = /^(\d+)-(\d+)$/.exec(t);
    if (m) for (let i = +m[1]; i <= +m[2]; i++) PROMO.set(s + '-' + i, r); else PROMO.set(s + '-' + t, r);
  }
  const promoRar = id => { const m = /^(\w+)-(?:SWSH|SM|XY|BW|HGSS|DP)?0*(\d+[a-z]?)$/.exec(String(id || '')); return (m && PROMO.get(m[1] + '-' + m[2])) || ''; };
  // Karte (Pool-Datensatz oder Kämpfer) als Super Art Rare markieren: 2 Sterne, Seltenheit Gold
  // 30th Classic Collection: TCGdex führt alle 30 Karten mit Seltenheit „None“, sie zählen wie die Classic Collection aus Celebrations (Gold)
  const isCc30 = id => /^30th-c-/i.test(String(id || '')), CC_RAR = 'Classic Collection';
  // Trainer-Galerie (TG) und Galar-Galerie (GG, Zenit der Könige): im Kartendatensatz nur Rare, Holo oder Ultra Rare, zählen wie Art Rares (v207). 
  const AR_RAR = 'Illustration rare', isGallery = c => !!c && /^swsh[\d.]+(tg|gg)?-(TG|GG)\d+$/i.test(String(c.id || ''));
  // v208: Die Alt Arts der Galerien (V, VMAX, VSTAR) und die goldenen Secret Rares zählen wie Super Art Rares
  function sarFix(c) {
    SW.fix(c); // fehlende Schwäche und Resistenz ergänzen
    const pr = c && promoRar(c.id); // Promo: echte Seltenheit statt „Promo“
    if (pr) { c.stars = /special illustration/i.test(pr) ? 2 : /illustration/i.test(pr) ? 1 : 0; if ('rar' in c) c.rar = pr; if ('rarEn' in c || !('rar' in c)) c.rarEn = pr; }
    const gal = isGallery(c), galSar = gal && (isV(c) || isSarRar(c.rarEn || c.rar) || (c.stars || 0) >= 2);
    if ((gal && !galSar) || (c && isDelta(c.id))) { c.stars = 1; if ('rar' in c) c.rar = AR_RAR; if ('rarEn' in c || !('rar' in c)) c.rarEn = AR_RAR; return c; }
    if (c && isCc30(c.id)) { if ('rar' in c) c.rar = CC_RAR; if ('rarEn' in c || !('rar' in c)) c.rarEn = CC_RAR; return c; }
    if (!c || !(galSar || isSarId(c.id) || isGoldStar(c.id) || isSarRar(c.rarEn || c.rar))) return c;
    c.stars = 2; c.sarAlt = true;
    if ('rar' in c) c.rar = SAR_RAR;
    if ('rarEn' in c || !('rar' in c)) c.rarEn = SAR_RAR;
    return c;
  }
  // Seltenheit → Basis-Bonus auf KP und Schaden: Super Art Rare (Special Illustration Rare), Secret, Mega Hyper, Futuristic, Black White Rare und Goldstar +66 % (v171, vorher +54 %), RGB-Mew +300 % (v895, Jan, 01.01.2027, vorher +100 %), Gold (Hyper, Gold, Classic Collection) +40 % (v172, vorher +35 %),
  // Art Rare (Illustration Rare) und Delta Species +50 % (v638, vorher +35 %), Mega Attack Rare +25 %, andere Full Arts (Ultra Rare, Full Art) +10 %
  const SAR_MUL = 1.66, AR_MUL = 1.5, RGB_MUL = 4;
  // V, VMAX, VSTAR, V-UNION (Icognito V ist nur ein Buchstabe)
  const isV = c => { const n = String(c.en || c.name || '').trim(); return /[\s-](V|VMAX|VSTAR|V-UNION)$/.test(n) && !/^(unown|icognito)\b/i.test(n); };
  const isRegel = c => !!c.ex || isV(c) || /[\s-](ex|EX|GX)$/.test(String(c.en || c.name || '').trim()); // Reif der Tapferkeit: ex, GX und alle Arten von V
  function rarMul(c) {
    const r = String((c && (c.rar || c.rarEn || c.rarity)) || '').toLowerCase(), st = (c && c.stars) || 0;
    if (c && isRgbMew(c)) return RGB_MUL;
    if (st >= 2 || isSarRar(r) || /special illustration|spezial-?illustration/.test(r)) return SAR_MUL;
    if (isClassic(r) || /hyper|gold/.test(r)) return 1.4;
    if (st === 1 || /illustration/.test(r)) return AR_MUL;
    if (/mega attack/.test(r)) return 1.25;
    if (/ultra|full art/.test(r)) return 1.1;
    return 1;
  }
  // Karten ohne oder mit sehr wenig Schaden: Schaden passend zu KP und Seltenheit (unter 60 % des Erwartungswerts → Erwartungswert)
  const DMG_RATIO = 0.45, TIER_DMG = [1, 1, 1.05, 1.1, 1.15, 1.2];
  function effDmg(c) {
    const hp = c.hp > 0 ? c.hp : 60, exp = Math.round(hp * DMG_RATIO * TIER_DMG[rarTier(c.rar || c.rarEn || c.rarity)]), d = c.dmg > 0 ? c.dmg : 0;
    return ((d < exp * 0.6 ? exp : d) + ALTER.plus(c)) * ALTER.mul(c); // Altersbonus (feste Punkte vor 2010, dann Prozent) zählt zum Basiswert: alles Weitere (Seltenheit, Level, Items, Attackenstufe) rechnet damit
  }
  const RETREAT_HP = 5; // je Rückzugspunkt 5 KP mehr auf den Basiswert, alle Prozente rechnen darauf (Wunsch des Nutzers, 30.12.2026)
  const effHp = c => ((c.hp > 0 ? c.hp : 60) + RETREAT_HP * Math.max(0, c.retreat || 0) + ALTER.plus(c)) * ALTER.mul(c); // KP der Karte mit Rückzug und Altersbonus
  const RGB_CD = 0.7, isRgbMew = c => /^30th-[rgb]$/i.test(String(c.cid || c.id || '')) || /\brgb\b/i.test(String(c.rar || c.rarEn || c.rarity || '')); // Mew in Rot, Grün, Blau: Abklingzeit zusätzlich −30 % (v205; nach Karten-ID, denn sarFix überschreibt die Seltenheit; v638: cid, weil Kämpfer in Cardlocke „p0:30th-R“ heißen)
  const MEW_CD = 0.8; // Mew: alle Abklingzeiten −20 % (kann dafür keine Attacken lernen)
  // Items (jedes Pokémon trägt höchstens eins); n = Name, d = Wirkung
  const ITEMS = {
    claw: { n: 'Klaue', d: '+10 % Schaden' },
    armor: { n: 'Panzerschutz', d: 'Startet mit einem Schild aus 10 % der max. KP' },
    leftovers: { n: 'Überreste', d: 'Heilt jede Sekunde 2 % der max. KP' },
    heart: { n: 'Herz', d: 'Ein zusätzliches Leben (nicht bei Nuzlocke)', life: true },
    focus: { n: 'Fokusband', d: 'Übersteht einen tödlichen Treffer mit 1 KP und nimmt danach 2 s keinen Schaden. Wird dabei verbraucht', weg: true }, // weg: nach dem Auslösen für immer weg (spend)
    quickclaw: { n: 'Flinkklaue', d: '−10 % Abklingzeit' },
    // Beeren (berry: true): wirken von selbst, einmal, dann sind sie für immer weg. w = Gewicht beim Auslosen (sonst 1), min = KP-Schwelle
    berry: { n: 'Sinelbeere', d: 'Unter 30 % KP: heilt 20 % der max. KP. Wird dabei verbraucht', berry: true, min: 0.3 },
    sitrus: { n: 'Tsitrubeere', d: 'Unter 40 % KP: heilt 30 % der max. KP. Wird dabei verbraucht', berry: true, min: 0.4, w: 0.1 },
    lum: { n: 'Prunusbeere', d: 'Entfernt alle Zustände bei Verbrennung, Gift, Lähmung, Verwirrung oder Einfrieren. Wird dabei verbraucht', berry: true, w: 0.6 },
    ganlon: { n: 'Linganbeere', d: 'Unter 50 % KP: Schild für 3 s (−50 % erlittener Schaden). Wird dabei verbraucht', berry: true, min: 0.5, w: 0.6 },
    liechi: { n: 'Lydzibeere', d: 'Unter 30 % KP: +50 % Schaden für 5 s. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.6 },
    salac: { n: 'Salkabeere', d: 'Unter 30 % KP: +100 % Lauftempo für 6 s. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.6 },
    lansat: { n: 'Lansatbeere', d: 'Unter 30 % KP: Die nächsten 3 Angriffe sind Volltreffer. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.3 },
    leppa: { n: 'Jonagobeere', d: 'Unter 30 % KP: Alle Attacken sind sofort wieder bereit. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.6 },
    lifeorb: { n: 'Lebensorb', d: '+20 % Schaden, jede eigene Attacke kostet den Träger 2 % der max. KP' },
    belt: { n: 'Expertengurt', d: '+20 % Schaden gegen Gegner, die schwach gegen den eigenen Typ sind' },
    luckyegg: { n: 'Glücks-Ei', d: '+1 Erfahrung je K.o.' },
    helmet: { n: 'Dornenhelm', d: 'Nahkämpfer, die den Träger treffen, erleiden 10 % ihres Schadens selbst' },
    heavy: { n: 'Schwerer Ball', d: 'Kein Rückstoß gegen den Träger, also kein Runterfallen vom Rand. Nichts unterbricht sein Ausholen' },
    scope: { n: 'Fernglas', d: '+20 Reichweite für Geschosse, Kugeln und Strahlen' },
    barb: { n: 'Giftstich', d: 'Treffer mit Schaden vergiften zu 50 %, bei Flächen zu 25 %, bei Zonen und Feenringen zu 5 % je Tick' },
    cloak: { n: 'Düsterumhang', d: '+10 % Ausweichchance' },
    metronome: { n: 'Metronom', d: '+5 % Schaden je eingesetzter Attacke, bis der Kampf endet' },
    lens: { n: 'Scope-Linse', d: '+5 % Volltrefferchance, bei Strahlen +10 %' },
    areaguard: { n: 'Flächenschutz', d: '−33 % erlittener Schaden durch Flächen, Einschläge und Zonen' },
    boots: { n: 'Turbotreter', d: '+100 % Lauftempo, kann nicht verlangsamt werden' },
    bigroot: { n: 'Großwurzel', d: '+30 % Heilung, erhaltene und gewirkte' },
    bomb: { n: 'Tremendous Bomb', d: 'Treffer mit Schaden: 10 % Chance auf eine Explosion mit 30 % Schaden, die alle Getroffenen verbrennt. Bei Zonen und Feenringen 5 % je Tick' },
    hammer: { n: 'Schmetterhammer', d: '+20 % Schaden mit Hammer-Attacken (Holzhammer, Krabbhammer, Psychohammer, Titanhammer)' },
    plate: { n: 'Steinbrustpanzer', d: '−20 % erlittener Schaden (nicht bei Gift und Verbrennung), −10 % Lauftempo' },
    eject: { n: 'Fluchtknopf', d: 'Unter 30 % KP: springt einmal pro Kampf ans andere Ende der Arena' },
    souldew: { n: 'Seelentau', d: 'Jedes K.o. heilt den Träger um 15 % der max. KP' },
    glove: { n: 'Kampfhandschuh', d: '+20 % Schaden mit Schlag-Attacken (Blitzfäuste, Feuerschlag, Gigaschlag, Kraftschlag, Pfeilerschlag)' },
    smoke: { n: 'Rauchball', d: 'Wird in den ersten 3,5 s nicht angegriffen. Flächen können trotzdem treffen' },
    bond: { n: 'Freundschaftsband', d: '−10 % erlittener Schaden für das nächste andere eigene Pokémon (nicht bei Gift und Verbrennung)' },
    bait: { n: 'Klebeköder', d: 'Lockt Gegner an. Wer den Träger im Nahkampf trifft, wird 3 s verlangsamt' },
    doll: { n: 'Poképuppe', d: 'Unter 30 % KP: setzt einmal pro Kampf eine Puppe vor sich. Sie übernimmt den nächsten Angriff und fängt 4 s lang Projektile ab' },
    choice: { n: 'Wahlband', d: '+40 % Schaden, der Träger setzt aber nur noch seine erste Attacke ein' },
    dice: { n: 'Gezinkter Würfel', d: 'Attacken mit mehreren Treffern oder Einschlägen haben 2 Treffer mehr' },
    evolith: { n: 'Evolith', d: '+25 % KP, solange sich das Pokémon noch entwickeln kann' },
    vest: { n: 'Offensivweste', d: '−25 % erlittener Schaden durch Geschosse, Kugeln und Strahlen' },
    shell: { n: 'Seegesang', d: 'Heilt den Träger um 5 % des Schadens, den er verursacht' },
    wide: { n: 'Großlinse', d: 'Flächen, Einschläge und Zonen sind 20 % größer' },
    glass: { n: 'Brennglas', d: '+50 % Schaden mit Strahlen, sie sind 20 % breiter, laden aber doppelt so lange auf' },
    valor: { n: 'Reif der Tapferkeit', d: '+30 % Schaden gegen ex, GX und V. Wirkt nur, wenn der Träger selbst keins davon ist' },
    luxbomb: { n: 'Luxusbombe', d: 'Der erste Nahkampftreffer auf den Träger löst eine Explosion aus: Der Angreifer verliert 15 % seiner max. KP und wird weggestoßen. Wird dabei verbraucht', weg: true },
    stretcher: { n: 'Nachttrage', d: 'Bei 10 % KP oder weniger wird der Träger auf die Bank getragen und kämpft in diesem Kampf nicht mehr mit. Er gilt nicht als besiegt. Wirkt nicht beim letzten Pokémon im Kampf' }
  };
  // Tafeln (Jan, 30.12.2026): eine je Kartentyp, +12 % Schaden mit Attacken dieses Typs. Eis zählt wie überall zu Wasser. Trägt Arceus eine, bekommen es und Urteilskraft ihren Typ (mitTafel)
  // w: Alle elf zusammen kommen beim Auslosen gut doppelt so oft wie ein normales Item, damit sie die anderen nicht verdrängen
  const TAFEL_MUL = 1.12, TAFEL_W = 0.2, TAFEL_N = { Fire: ['Feuer'], Water: ['Wasser', 'Wasser- und Eis'], Grass: ['Pflanzen'], Lightning: ['Elektro'], Psychic: ['Psycho'], Fighting: ['Kampf'], Darkness: ['Finsternis'], Metal: ['Metall'], Dragon: ['Drachen'], Colorless: ['Farblos'], Fairy: ['Feen'] };
  for (const [t, [n, a = n]] of Object.entries(TAFEL_N)) ITEMS['tafel' + t] = { n: n + 'tafel', d: '+12 % Schaden mit ' + a + '-Attacken. Trägt Arceus sie, bekommen es und Urteilskraft diesen Typ', tafel: t, atk: a, w: TAFEL_W };
  const POISON_P = 0.5, POISON_AREA = 0.25, TICK_P = 0.05, CLOAK_P = 0.1, METRO_UP = 0.05, LENS_P = 0.05, LENS_BEAM = 0.1, AREA_CUT = 0.67, ROOT_HEAL = 1.3, BOMB_P = 0.1, HAMMER_MUL = 1.2, PLATE_CUT = 0.8, PLATE_SPD = 0.9, EJECT_AT = 0.3, DEW_HEAL = 0.15, GLOVE_MUL = 1.2, SMOKE_T = 3.5, BOND_CUT = 0.9, BAIT_UP = 0.3, BAIT_SLOW = 3, DOLL_AT = 0.3, DOLL_T = 4, DOLL_R = 14, DOLL_GAP = 24; // Puppe: so groß wie ein Pokémon, steht DOLL_GAP vor dem Träger
  const BOMB = { n: 'Tremendous Bomb', k: 'fire', tier: 2, arch: 'bomb', r: 20, mult: 0.3, flat: true, typeP: 0, burnHit: true, vis: 'boom', shake: 0.15 }; // Explosion: verbrennt jeden Getroffenen
  const isBeam = d => d.arch === 'beam' || /strahl/i.test(d.n || ''); // Scope-Linse: Form Strahl und alles, was „strahl“ heißt (Solarstrahl)
  const isShot = d => d.arch === 'proj' || d.arch === 'sphere' || d.arch === 'magsalve' || (isBeam(d) && !d.flood && !d.ride); // Offensivweste: Geschosse, Kugeln, Strahlen, keine Wellen und Ketten
  const START_CD = 0.5; // v566: Anteil der Abklingzeit, den Attacken zu Kampfbeginn warten; 0 = wie bis v565 (erster Einsatz nach 0,8 bis 2,4 s)
  const CHARGE_GAP = 0.6; // Pause zwischen zwei Aufladungen
  const ITEM_DMG = { claw: 1.1, lifeorb: 1.2, choice: 1.4 }, DICE = 2, EVO_HP = 1.25, VEST_CUT = 0.75, SHELL_HEAL = 0.05, WIDE = 1.2, GLASS = { mult: 1.5, w: 1.2, t: 2 }, SCOPE = 20, FOCUS_T = 2, VALOR = 1.3, LUX = { pct: 0.15, knock: 45 }, CARRY_AT = 0.1, BURN_PCT = 0.04, POISON_PCT = 0.01; // Verbrennung 4 % max. KP/s; Gift 1 % pro Stapel/s (Jan, 01.01.2027, vorher feste 2 KP)
  const ELITE_SHINE = { band: ['#ff9a9a', '#ff2a3c', '#ffd0d0'], star: '#ffd6d6', dots: ['#ff3b4e', '#ff9aa4', '#ffffff'] }; // roter Schimmer der Elite
  const pick2 = a => a[Math.floor(Math.random() * a.length)];
  // Attacke für einen Kämpfer anpassen: Fernglas (Reichweite) und Trainer-Effekte (Marinus: größere, stärkere Wasser-Attacken, Arenaleiter Mastrich: Rückstoß-Attacken schleudern weg)
  const hasKnock = d => d.knock > 0 || !!(d.final && d.final.knock > 0);
  // Arceus (alle Varianten, auch im Tag Team): zweite Attacke ist immer Urteilskraft
  const isArceus = c => /\barceus\b/i.test(String((c && (c.en || c.name)) || ''));
  // Arceus mit Tafel: hat deren Typ, auch für Skills, Trainer und Schwächen der Gegner. typ0 = Typ der Karte, daran hängt weiter seine eigene Attacke. Schwäche und Resistenz bleiben wie auf der Karte
  const mitTafel = (c, item = c && c.item) => { const T = item && ITEMS[item] && ITEMS[item].tafel; return T && c && !c.mew && isArceus(c) ? { ...c, type: T, typ0: c.typ0 || c.type } : c; };
  const tafelKey = item => item && ITEMS[item] && ITEMS[item].tafel ? TYPE_KEY[ITEMS[item].tafel] : null; // Attackentyp, den die Tafel stärkt
  // v375: Typ-Effekte (verbrennen, lähmen, 30 % mehr Rückstoß bei Kampf …) wirken nur, wenn das Pokémon den Typ der Attacke hat.
  // Eis und Wasser zählen gleich (auf den Karten beides Wasser). typeP 1 gehört fest zur Attacke und wirkt immer (Feuerfeger)
  const FX_K = ['brand', 'gift', 'para', 'slow', 'frost', 'conf', 'stun', 'schlaf', 'fest', 'float', 'angst']; // Zustände, die Aufträge zählen (Sim.fxN)
  const weakTo = (b, a) => typesOf(a).some(t => b.weak.includes(t)), resists = (b, a) => typesOf(a).every(t => b.resist.includes(t)); // zwei Typen: Schwäche zählt bei einem, Resistenz nur bei beiden
  const sameType = (a, b) => (a === 'ice' ? 'water' : a) === (b === 'ice' ? 'water' : b);
  function typed(d, k, c) {
    if (d.art && !d.fuer) { const e = d.art[fitKey(c.en || c.name)]; if (e) d = { ...d, ...e }; } // Ankerschuss: bei Moruda stärker
    if (d.lade && d.rz == null) d = NEU.nachRueckzug(d, c.retreat); // Elektroball: Tempo, Größe und Aufladen hängen am Rückzug
    k = d.k || k; const k2 = c.ck2 || kind2(c); if (sameType(k, c.ck || kindOf(c)) || (k2 && sameType(k, k2)) || (c.sk && c.sk[SK.TYP_SK[k]])) return d;
    if (k === 'fighting') return d.knock > 0 ? { ...d, typeP: 0, knock: Math.round(d.knock / 0.13) / 10 } : d;
    return d.typeP === 1 ? d : { ...d, typeP: 0 };
  }
  // Gezinkter Würfel: 2 Treffer, Einschläge, Klingen, Ringe oder Sprünge mehr (diced: für die Anzeige, ob er etwas bringt)
  function diced(d) {
    const o = {}; if (d.cnt && ['multi', 'volcano', 'judgment', 'chain'].includes(d.arch)) o.cnt = d.cnt + DICE;
    for (const f of ['volley', 'salvo', 'blades', 'waves', 'stones']) if (d[f]) o[f] = d[f] + DICE;
    if (d.claw) o.claw = d.claw.map(n => n + DICE);
    if (d.bolts) o.tick = d.dur / (d.dur / d.tick + DICE / d.bolts); // Gewittersturm: Blitze schneller nacheinander
    return Object.keys(o).length ? { ...d, ...o, diced: true } : d;
  }
  // Großlinse: Flächen, Einschläge und Zonen (wie beim Flächenschutz, also ohne Klingen am Körper) samt Lavasee und Schlusstreffer
  function widened(d) {
    if (!['aoe', 'zone', 'multi', 'volcano', 'boom', 'judgment'].includes(d.arch) || d.blades) return d;
    const o = { gross: true }; for (const f of ['r', 'sr', 'lr', ...(d.lane ? ['w'] : [])]) if (d[f]) o[f] = d[f] * WIDE;
    if (d.final) o.final = { ...d.final, r: d.final.r * WIDE };
    return { ...d, ...o };
  }
  // Brennglas: Strahlen (auch Solarstrahl, keine Wellen). Aufladen und Zielen dauern beide doppelt so lang. w0: Hindernisse stoppen den Strahl wie bisher
  function focused(d) {
    if (!isBeam(d) || d.flood || d.ride) return d;
    const o = { fokus: true, mult: (d.mult == null ? 1 : d.mult) * GLASS.mult, delay: (d.delay || 0.3) * GLASS.t }; if (d.chargeT) o.chargeT = d.chargeT * GLASS.t;
    if (d.w) { o.w = d.w * GLASS.w; o.w0 = d.w0 || d.w; } else if (d.r) o.r = d.r * GLASS.w;
    return { ...d, ...o };
  }
  function scoped(d, k, c) {
    d = typed(d, k, c); if (c.sk) d = SK.def(d, d.k || k, c); if (d.rangeUp) d = { ...d, range: (d.range || RANGE[k] || 60) + d.rangeUp, ...(d.arch === 'cone' ? { len: d.len + d.rangeUp } : {}) }; // Kegel wachsen mit, sonst schlagen sie ins Leere
    if (c.item === 'dice') d = diced(d);
    if (c.item === 'scope' && !d.self && isShot(d)) d = { ...d, range: (d.range || RANGE[k] || 60) + SCOPE, weit: true }; // v591: nur Geschosse, Kugeln und Strahlen (weit: für die Anzeige, ob es etwas bringt)
    if (c.aqua && k === 'water') { // Marinus: Breite, Radius, Reichweite, Schaden und Abklingzeit aller Wasser-Attacken (w0: Hindernisse stoppen den Strahl wie bisher)
      const q = c.aqua, cq = c.aquaCd || q, up = { trAqua: q, trAquaCd: cq, range: (d.range || RANGE[k]) * q, mult: Math.round((d.mult == null ? 1 : d.mult) * q * 1000) / 1000 };
      if (d.w) { up.w = d.w * q; up.w0 = d.w; } if (d.r) up.r = d.r * q; if (d.sr) up.sr = d.sr * q;
      if (d.cdFix) up.cdFix = d.cdFix * cq; else up.cdAll = (d.cdAll || 1) * cq; // aquaCd: Arenaleiterin Kate, Abklingzeit nur +10 %
      d = { ...d, ...up };
    }
    if (c.item === 'wide') d = widened(d); else if (c.item === 'glass') d = focused(d);
    if (c.plainCd && k === 'normal') d = d.cdFix ? { ...d, cdFix: d.cdFix * c.plainCd } : { ...d, trCd: c.plainCd, cdAll: (d.cdAll || 1) * c.plainCd }; // Arenaleiter Norbert: farblose Attacken
    if (c.flingP && k === 'fighting') d = { ...d, trFling: c.flingP }; // Schwarzgurt-Lee (gewürfelt wird in hit)
    if (c.flingKb && hasKnock(d)) d = { ...d, trFling: c.flingKb }; // Arenaleiter Mastrich (gewürfelt wird in hitUnit)
    if (c.bubbleN && d.bubble) d = { ...d, bubbleN: c.bubbleN }; // Rocko: Projektilschild hält mehr Angriffe aus
    if (c.trapUp && d.arch === 'trap') d = { ...d, dur: d.dur * c.trapUp.dur, stunFor: d.stunFor && c.trapUp.stun }; // Koga
    return d;
  }
  // Kettenblitz, den Trainer Volkner bei Treffern auslöst
  const BONUS_CHAIN = { tier: 3, k: 'electric', ...ATTACKS.electric.find(d => d.n === 'Kettenblitz'), bonusChain: true };
  const FREEZE_T = 1.5; // Grusha: so lange eingefroren (keine Bewegung, kein Angriff)
  // Geister-Pokémon (in den Spielen Typ Geist, auf den Karten meist Psycho): Trainer Nio
  const GHOSTS = new Set(('gastly haunter gengar misdreavus mismagius shuppet banette duskull dusclops dusknoir sableye drifloon drifblim spiritomb froslass rotom giratina yamask cofagrigus runerigus frillish jellicent ' +
    'litwick lampent chandelure golett golurk phantump trevenant pumpkaboo gourgeist honedge doublade aegislash hoopa sandygast palossand mimikyu dhelmise lunala marshadow decidueye blacephalon sinistea polteageist cursola ' +
    'dreepy drakloak dragapult spectrier shedinja basculegion annihilape greavard houndstone skeledirge gimmighoul gholdengo bramblin brambleghast ceruledge poltchageist sinistcha').split(' '));
  const isGhost = c => { const n = String((c && (c.en || c.name)) || '').toLowerCase(); return /flutter mane/.test(n) || n.split(/[^a-zé]+/).some(w => GHOSTS.has(w)); };
  const hasBubble = c => { const k = kindOf(c); return pairOf(c, k).findIndex(m => { const d = atk(k, m.tier, m.v); return !!d && !!d.bubble; }); }; // Rocko: Platz der Attacke mit Projektilschild, sonst −1
  const hasTrap = c => { const k = kindOf(c); return pairOf(c, k).findIndex(m => { const d = atk(k, m.tier, m.v); return !!d && d.arch === 'trap'; }); }; // Platz der Fallen-Attacke unter den zwei eigenen, sonst −1
  // Stärkere Fassungen nur für zwei Elite-Rivalen (Wunsch des Nutzers): Feld up an der gelernten Attacke, die normale Attacke bleibt unverändert
  const BOSS_UP = {
    adrian: d => ({ ...d, w: d.w * 2 }), // Tsunami von Adrians Kyogre: doppelt so breit
    marc: d => ({ ...d, r: d.r * 1.3, lr: d.lr * 1.3, big: 1.3, cnt: d.cnt + 5, spread: d.spread * 2, sr: d.sr * 2, bombBig: 2 }) // Vulkan von Marcs Groudon: 30 % größer (Ausbruch, Lavasee, Berg), 5 Lavabomben mehr, die doppelt so weit fliegen und doppelt so großen Radius haben
  };
  // Attacke nach ihrem Namen (Trainerin Henri: Rechte Hand) als { k, tier, v }, null = gibt es nicht
  function moveNamed(n) {
    for (const v in SIG) if (SIG[v].n === n) return { k: SIG[v].k || 'normal', tier: SIG[v].tier || 3, v };
    for (const [v, T] of [[0, ATTACKS], [1, VAR], [2, EXTRA]]) for (const k in T) { const i = T[k].findIndex(d => d && d.n === n); if (i >= 0) return { k, tier: i + 1, v }; }
    return null;
  }
  const BELLY_BIG = 2; // Bauchplatscher von Relaxo
  function makeFighter(c) {
    if (c.sk) c = SK.card(c); // Skilltree
    if (!c.shiny && isShinyRar(c)) c = { ...c, shiny: true };
    c = mitTafel(c); const lv = Math.max(1, c.level || 1), ck = kindOf(c), k = c.typ0 ? kindOf({ ...c, type: c.typ0 }) : ck; // k: Typ der eigenen Attacke, ck: Typ des Pokémon (nur bei Arceus mit Tafel verschieden)
    // Basiswerte (KP, Schaden) samt Altersbonus (effHp, effDmg): Bonus nach Seltenheit (rarMul), kein Abzug mehr für ex und V (v699, vorher −10 %), dazu +4 % pro Level (Jan, 01.01.2027, vorher 5 %)
    const d0 = effDmg(c);
    const mul = rarMul(c) * (1 + (c.lvBonus || LEVEL_BONUS) * (Math.max(lv, c.lvTo || 0) - 1)); // lvBonus: Trainer Christoph, 8 % statt 4 % pro Level · lvTo: Trainer Achromas, Stärke eines höheren Levels · Seltenheit = Basiswert, dann Level
    let dmg = d0 * mul * (ITEM_DMG[c.item] || 1) * (c.dmgMul || 1) * DMG_SCALE + (c.dmgUp || 0) * DMG_SCALE, cd = CD_GRUND * retreatCd(c.retreat);
    if (k === 'normal') cd *= 0.85;
    // Eigene Attacken: die zwei passendsten. duo (Free for all): beide, sonst die für diesen Run ausgeloste (pick)
    const arc = !c.mew && isArceus(c), cdBase = cd, duo = !!c.duo && !c.mew && !arc, pair = pairOf(c, k, duo || (arc && !!c.duo)), fest = c.ownMv && !c.mew && !arc && !duo ? moveNamed(c.ownMv) : null, big = !!fest || speciesKey(c.en || c.name) === 'snorlax'; // ownMv: eigene Attacke vom Trainer festgelegt (Flos Relaxo: Bauchplatscher)
    // Relaxo (alle Varianten): Bauchplatscher mit doppelter Aufprallfläche und 200 % Schaden (Wunsch des Nutzers, 29.12.2026, vorher 300 %)
    const ownDef = m => { const d = { tier: m.tier, k, ...atk(k, m.tier, m.v) }; return m.v === 'bellyFlop' && big ? { ...d, r: d.r * 2, mult: BELLY_BIG, snorlax: true } : d; };
    const frei = m => !duo && zuFrueh(m, lv) ? vorher(c, m.k, c.moves) : m; // Dialga und Palkia unter Level 17
    const def = ownDef(fest || (duo ? pair[c.pick === 1 ? 1 : 0] : frei(onlyMove(pair, c.pick)))), tier = def.tier;
    // Schillernd: alle Abklingzeiten −15 %
    const sh = (c.shiny ? SHINY_CD : 1) * (c.mew ? MEW_CD : 1) * (isRgbMew(c) ? RGB_CD : 1) * (c.item === 'quickclaw' ? 0.9 : 1) * (c.elite && c.team !== 'w' ? ELITE_CD : 1) * (c.animatic ? ANIMATIC_CD : 1) * (c.pika ? 0.75 : 1) * (c.cdTeam || 1) * (c.cdTrain || 1); // cdTrain: Top 4 Levy (ändert das Lauftempo nicht) · cdTeam: Regenbogenorden · Animatic: −30 % (v195) · // Elite: −10 % Abklingzeit, nicht für Raikou, Entei und Suicune (Jan: normaler Schaden); Kugelblitz (Pikachu): −25 %
    cd = cdFor(cdBase, def, c.retreat) * sh;
    // Bis zu 2 Attacken mit eigener Abklingzeit: null = eigene Attacke, {k, tier} = gelernte. Mew hat immer nur Metronom
    const second = c.second && !c.mew && !arc ? moveNamed(c.second) : null; // zweite Attacke vom Trainer (Henri)
    const moves = duo ? pair.map(m => { const d = scoped(ownDef(m), k, c); return { own: true, k, def: d, cd: cdFor(cdBase, d, c.retreat) * sh }; }) : (arc ? [(c.moves && c.moves[0]) || null, { k: ck, tier, v: 'judgment' }] : second ? [(c.moves && c.moves[0]) || null, second] : !c.mew && c.moves && c.moves.length ? c.moves : [null]).slice(0, c.item === 'choice' ? 1 : 2).map(m => { // Wahlband: nur die erste Attacke
      m = frei(m);
      if (!m || !atk(m.k, m.tier, m.v)) return { own: true, k, def: c.mew ? { ...scoped(def, k, c), n: 'Metronom', metronome: true, rgb: isRgbMew(c) } : scoped(def, k, c), cd: c.mew ? cd : cdFor(cdBase, scoped(def, k, c), c.retreat) * sh }; // Mew: Metronom
      const d1 = { tier: m.tier, k: m.k, ...atk(m.k, m.tier, m.v) }, d2 = scoped(BOSS_UP[m.up] ? BOSS_UP[m.up](d1) : d1, m.k, c);
      return { own: false, k: m.k, def: d2, cd: cdFor(cdBase, d2, c.retreat) * sh };
    });
    const maxHp = Math.round(effHp(c) * mul * (c.hpMul || 1) * (c.item === 'evolith' && c.canEvo ? EVO_HP : 1)) + (c.hpAdd || 0) + (c.hpUp || 0); // hpUp, dmgUp: feste Werte aus dem Glücksautomaten · Elite: vierfache KP; hpAdd: Wanderer, feste KP obendrauf
    const barrier = c.item === 'armor' ? Math.round(maxHp * 0.1) : 0;
    return { ...c, duo, level: lv, k, ck, ck2: kind2(c), tafel: tafelKey(c.item), tier, def: moves[0].def, cdBase, cdK: sh, maxHp, hp: maxHp, barrier, barrierMax: barrier, dmg, cd: moves[0].cd, moves, st: {}, alive: true, slot: -1, ...SW.fix({ cid: c.cid, id: c.id, weak: c.weak || [], resist: c.resist || [] }) };
  }
  // Elite (v308): nichts verschiebt sie, und alle Zustände halten nur ein Viertel so lang. Ihr st kürzt die Dauer beim Setzen selbst, damit das für jede Quelle gilt (Attacken, Trainer, Arena).
  // Verwirrung hat keine Dauer (sie wirkt beim nächsten Angriff): Bei Elite verfliegt sie nach einem Viertel der Abklingzeit
  const STRAHL_KP = 2, ELITE_CD = 0.9, ELITE_FX = 0.25, fxOf = f => (f.elite ? ELITE_FX : 1) * (f.fxMul || 1), fxDur = (f, s) => s * fxOf(f), // fxMul: Siegfried und Dracena, Drachen-Pokémon 0,5
    newSt = (f, sim) => fxOf(f) < 1 ? eliteSt(f, sim) : {}, unmoved = f => !!f.elite || f.item === 'heavy' || !!(f.sk && f.sk.M3),
    steady = (f, t) => f.item === 'heavy' && Math.max(f.castEnd || 0, f.busyUntil || 0) > t; // Schwerer Ball: Betäuben, Schlaf, Festhalten, Hochheben und Angst halten das Ausholen nicht auf, sie wirken erst danach
  function eliteSt(f, sim) {
    const st = {}, v = {}, mul = fxOf(f), cut = u => sim.t + (u - sim.t) * mul;
    for (const k of ['slow', 'para', 'root', 'stun', 'sleep', 'frost', 'iced']) Object.defineProperty(st, k, { enumerable: true, get: () => v[k], set: x => { if (x !== v[k]) v[k] = x > sim.t ? Math.max(v[k] || 0, cut(x)) : x; } });
    for (const k of ['burn', 'poison', 'fluch']) Object.defineProperty(st, k, { enumerable: true, get: () => v[k], set: o => { v[k] = o && { ...o, until: Math.max((v[k] && v[k].until) || 0, cut(o.until)) }; } });
    Object.defineProperty(st, 'conf', { enumerable: true, get: () => v.conf > sim.t, set: x => { v.conf = x ? sim.t + f.cd * mul : 0; } });
    return st;
  }
  // Arenaleiter und Top 4 aus Johto und Hoenn (31.12.2026, Zahlen von Claude). FLUCH_T: Jens, etwas über 4 s, damit es vier Mal KP kostet · TELE_NAH: Willi, so nah gilt ein Gegner als Gefahr
  const FLUCH_T = 4.05, STROM_T = 10, STROM_PARA = 2, TELE_NAH = 48, FROST_SLOW = 2, FROST_ICE = 1, RAMPE_T = 6;
  const TIRED = 0.5; // Top 4 Tara: so viel ihres Schadens machen Getroffene noch
  const poisonT = a => (a && a.sk && a.sk.D2 ? 60 : 5.2); // Finsternis-Skill: Gift hält den ganzen Kampf
  const RES_CUT = 0.9;
  const STAND = 0.5; // Standfest (Skilltree): Schaden beim Ausholen
  const DOT_KINDS = new Set(['seed', 'tree', 'burn', 'poison', 'lava', 'swamp', 'spikes', 'lake', 'gas', 'blast', 'shock', 'meteor', 'icefall', 'rockfall', 'arrow', 'vine', 'geyser', 'weather', 'ghost', 'fallen', 'spore', 'bite', 'stomp', 'crash', 'shatter', 'fluch']); // Zustände und Umgebung (arenas.js)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ell = (x, y, cx, cy) => Math.hypot(x - cx, (y - cy) / 0.75); // Bodenabstand (Fläche ist perspektivisch gestaucht)

  // Tag-Team (Free for all): Bodenring je Paar, damit man die Partner erkennt
  // Kampfstile (Cardlocke): Karte.style ändert nur Zielwahl und Bewegung, keine Werte. Ohne style: Ausgewogen, sucht sein Ziel meist zufällig.
  // re: Sekunden bis zur nächsten Zielwahl
  const STYLES = {
    aggro: { n: 'Aggressiv', d: 'Setzt nahen Gegnern nach, am liebsten während ihre Attacke lädt. Bleibt dicht dran und weicht dort nicht aus.', re: 1.5 },
    careful: { n: 'Vorsichtig', d: 'Greift aus größter Entfernung an und weicht zurück, wenn ihm jemand zu nahe kommt.', re: 1 },
    effect: { n: 'Effektivität', d: 'Sucht Ziele, bei denen es am meisten Schaden macht: Schwäche, bei Flächen möglichst viele Gegner.', re: 2 },
    assassin: { n: 'Assassine', d: 'Wartet, bis vorne gekämpft wird, und läuft dann zu den Gegnern, die sich hinten halten.', re: 0.5 },
    guard: { n: 'Beschützer', d: 'Bleibt bei seinem Schützling, lenkt dessen Angreifer auf sich und greift sie an.', re: 0.6 },
    finisher: { n: 'Vollstrecker', d: 'Jagt Gegner, die es mit den wenigsten Treffern besiegen kann.', re: 0.6 },
    pack: { n: 'Rudel', d: 'Greift dasselbe Ziel an wie die Teamkollegen und kreist es ein.', re: 0.6 },
    gather: { n: 'Sammler', d: 'Holt sich bei wenig KP zuerst Beeren und Heilung in der Arena. Kämpft sonst ausgewogen.', re: 0 },
  };
  const PAIR_COL = ['#ff5a5a', '#3fa7ff', '#3ddc84', '#ffcc33', '#d45bff', '#ff9a3c', '#7ff0ff'];
  const KING_KEEP = new Set(['kills', 'dealt', 'rings', 'xpPlus', 'ringSum', 'enterT', 'wait']); // Kill-King: das bleibt, wenn ein Pokémon den Ring verlässt

  class Sim {
    // opts.teams: zwei Teams (Karte.team 'p' / 'e'), kein Schaden im eigenen Team, alle sofort im Ring
    constructor(cards, rnd = Math.random, opts = {}) {
      this.rnd = rnd; this.t = 0; this.plus = 0; this.events = []; this.pending = []; this.refill = []; this.ko = []; this.zones = []; this.shots = []; this.judg = []; this.bonds = []; this.rings = []; this.booms = []; this.rocks = []; this.dolls = []; this.neu = [];
      // Turnier (Free for all): ffa = Teamkampf ohne die Cardlocke-Beeren, tag = Paare (Karte.team = Nummer des Paars), king = Kill-King
      this.tag = !!opts.tag; this.king = !!opts.king; this.sides = !!opts.teams || this.tag; this.ffa = !opts.teams || !!opts.ffa;
      this.skOn = cards.some(c => c.sk) || !!(opts.reserve && opts.reserve.sk); this.reserve = opts.reserve || null; /* Einwechseln (Skilltree): springt ein, wenn das erste eigene Pokémon fällt */ if (this.skOn && !opts.wx && cards.some(c => c.sk && c.sk.W5) && rnd() < 0.2) opts = { ...opts, wx: 'rain', wxFix: true }; // Regenmacher
      this.teams = !!opts.teams; this.limit = opts.limit || 0; // limit: höchste Kampfdauer in Sekunden (Cardlocke), 0 = ohne
      this.arenaId = ARENAS[opts.arena] ? opts.arena : 'classic'; this.arena = AR.visit(this.arenaId, opts.off || AR.rollOff(this.arenaId, rnd)); // off: was in dieser Arena gerade fehlt; ohne Angabe frisch ausgelost (Free for all)
      if (this.arena.stadion && opts.deko) { const P = AR.aufstellung(opts.deko); this.arena = { ...this.arena, obst: this.arena.obst.map((o, i) => ({ ...o, x: P[i][0], y: P[i][1] })) }; } // Stadion der Top 4: Gegenstände jedes Mal woanders
      for (const o of this.arena.obst || []) this.rocks.push({ ...o, maxHp: o.hp, t0: -9, until: Infinity, obst: true }); // feste Hindernisse
      this.turm0 = opts.turm || null; this.turm = null; this.hitP = null; // Turm-Arena: Stand aus früheren Kämpfen
      this.env = this.arenaId !== 'classic' || (opts.wxFix && opts.wx) ? new AR.Env(this, opts.wx === undefined ? AR.rollWx(this.arenaId, rnd) : opts.wx, opts.wxQuiet, opts.wxFix) : null; this.haz = this.env ? this.env.haz : (this.arena.haz || []); // lebendige Umgebung (Steinring: keine)
      this.queue = cards.map(makeFighter); this.karten = cards;
      if (this.tag) { // Paare bleiben beisammen, ihre Reihenfolge ist zufällig
        const by = new Map(); for (const f of this.queue) by.set(f.team, [...(by.get(f.team) || []), f]);
        const L = [...by.values()]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
        this.queue = L.flat(); this.pairs = L;
      } else if (!this.teams) for (let i = this.queue.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]]; }
      this.total = this.queue.length; if (this.king) this.base = new Map(this.queue.map(f => [f, { ...f }]));
      const n = this.tag ? 0 : this.teams ? this.queue.length : SLOTS;
      this.slots = new Array(n).fill(null);
      if (this.teams) {
        // eigene unten, Gegner oben, jeweils gleichmäßig auf einem Bogen
        const by = { p: this.queue.filter(f => f.team === 'p'), e: this.queue.filter(f => f.team !== 'p') };
        let i = 0;
        for (const [tm, list] of Object.entries(by)) list.forEach((f, j) => {
          const u = (j + 1) / (list.length + 1), ang = tm === 'p' ? Math.PI * (0.85 - 0.7 * u) : -Math.PI * (0.15 + 0.7 * u);
          this.queue.splice(this.queue.indexOf(f), 1); this.queue.unshift(f); this.enter(i++, null, ang);
        });
        this.formation(by.p);
      } else if (this.tag) for (let i = 0, m = Math.min(SLOTS / 2, this.pairs.length); i < m; i++) this.enterPair(-Math.PI / 2 + i * 2 * Math.PI / m);
      else for (let i = 0; i < SLOTS && this.queue.length; i++) this.enter(i, i);
      this.done = false; this.ranking = null; this.winTeam = null; this.potUsed = []; this.cureN = 0; this.cureAt = CURE_EVERY; this.stromAt = this.slots.some(f => f && f.strom) ? STROM_T : Infinity; if (this.slots.some(f => f && f.rampe) || this.refill.some(f => f && f.rampe)) this.rampeAt = 2; /* Kamilla */ // Trank, Hyperheiler (Cardlocke)
    }
    enter(i, k, ang0) {
      const f = this.queue.shift(); if (!f) { this.slots[i] = null; return; }
      if (f.wait) { f.wait = false; f.alive = true; } // Kill-King: wieder da
      const ang = ang0 != null ? ang0 : k != null ? -Math.PI / 2 + k * 2 * Math.PI / SLOTS : this.rnd() * Math.PI * 2;
      const rr = ang0 != null ? 0.75 : 0.85;
      [f.x, f.y] = this.spawnPos(ang, rr, f);
      if (fxOf(f) < 1) f.st = eliteSt(f, this); else if (f.sk) this.skState(f);
      if (STEEL_START && (f.ck === 'metal' || f.ck2 === 'metal')) this.skSteel(f);
      if (f.mew) this.mewRoll(f);
      if (f.duo) this.rollMove(f);
      f.trig = this.trigOf(f.def, f.k);
      f.mspd = walkSpeed(f.retreat);
      f.handWalk = 1 + Math.max(0, ...f.moves.map(m => m.def.handWalk || 0)); // Rechte Hand: wer sie hat, läuft den ganzen Kampf schneller
      f.slot = i; f.enterT = this.t; f.next = this.t + 0.8 + this.rnd() * 1.6; f.tick = this.t + 1;
      if (f.moves.length > 1) f.moves.forEach((m, j) => { m.trig = this.trigOf(m.def, m.k); m.next = m.def.charge ? this.t + m.cd * 0.5 : m.def.arch === 'hand' ? f.next : f.next + j * 0.6 * m.cd; }); // charge: Urteilskraft startet mit halber Abklingzeit
      if (START_CD && !this.t) { // v566: zu Kampfbeginn wartet jede Attacke erst START_CD ihrer Abklingzeit; nicht Fallen und Blitzfäuste, nicht wer später dazukommt
        const w = m => Math.max(0.8, m.cd * START_CD * (0.95 + this.rnd() * 0.1)), frei = d => d.charges || d.startN || d.charge || d.ready;
        if (!frei(f.def)) f.next = w(f); else if (f.def.ready) f.next = 0.8; // ready: Blitzfäuste, sofort bereit
        if (f.moves.length > 1) for (const m of f.moves) if (!frei(m.def)) m.next = w(m); else if (!m.def.charge) m.next = m.def.ready ? 0.8 : 0.8 + this.rnd() * 1.6;
      }
      if (f.cdStart) { f.next = this.t + f.cd; if (f.moves.length > 1) for (const m of f.moves) m.next = this.t + m.cd; } // Top 4 Levy: alle Attacken müssen erst laden
      this.slots[i] = f; this.events.push({ e: 'enter', f, t: this.t });
    }
    // Tag-Team: das nächste Paar betritt nebeneinander den Ring (bei ungerader Zahl gibt es ein Dreierteam)
    enterPair(ang = this.rnd() * Math.PI * 2) {
      const tm = this.queue[0]; if (!tm) return;
      const L = []; for (const f of this.queue) { if (f.team !== tm.team) break; L.push(f); }
      const on = this.alive(), busy = new Set(on.map(f => f.team)), used = new Set(on.map(f => f.tcol)), col = PAIR_COL.find(c => !used.has(c)) || PAIR_COL[0];
      L.forEach((f, j) => {
        let i = this.slots.findIndex(x => !x || (!x.alive && !busy.has(x.team) && x.team !== f.team)); if (i < 0) i = this.slots.push(null) - 1;
        f.tcol = col; this.enter(i, null, ang + (j - (L.length - 1) / 2) * 0.55);
      });
    }
    // Kill-King: wer jemanden besiegt hat, verlässt den Ring, wird geheilt und stellt sich hinten an. Sind nur noch 10 übrig, bleiben alle.
    kingOut(i) {
      const f = this.slots[i]; f.toQueue = false;
      if (this.left() <= SLOTS) return;
      if (f.sh) this.surface(f);
      f.ringSum = this.ringT(f); this.events.push({ e: 'king', f, x: f.x, y: f.y, t: this.t });
      this.pending = this.pending.filter(p => p.a !== f && p.b !== f);
      for (const k of Object.keys(f)) if (!(k in this.base.get(f)) && !KING_KEEP.has(k)) delete f[k];
      Object.assign(f, this.base.get(f), { st: {}, alive: false, wait: true, slot: -1 });
      this.slots[i] = null; this.queue.push(f); this.refill.push({ slot: i, at: this.t + 0.9 });
    }
    left() { return this.alive().length + this.queue.length; } // noch nicht besiegt: im Ring und in der Warteschlange
    // Zeit im Ring; beim Kill-King alle Auftritte zusammen
    ringT(f) { return (f.ringSum || 0) + (f.wait || f.enterT == null ? 0 : (f.alive ? this.t : f.koT) - f.enterT); }
    // Startplatz: auf einem Bogen der Fläche, nicht in Hindernissen oder Gefahrenzonen
    spawnPos(ang, rr, f) {
      const sh = this.arena.feet, [cx, cy] = shapeCenter(sh);
      let rx = 88, ry = 74;
      if (sh.e) { rx = sh.e[2]; ry = sh.e[3]; } else { const xs = sh.p.map(q => q[0]), ys = sh.p.map(q => q[1]); rx = (Math.max(...xs) - Math.min(...xs)) / 2; ry = (Math.max(...ys) - Math.min(...ys)) / 2; }
      let [x, y] = clampShape(sh, cx + Math.cos(ang) * rx * rr, cy + Math.sin(ang) * ry * rr, 0.92);
      if (this.arena.pit) { // Burghof: Fernkämpfer starten auf dem Wehrgang, Nahkämpfer im Hof
        const p = this.arena.pit, n = this.spawnN = (this.spawnN || 0) + 1, s = Math.sin(ang) > 0, u = Math.cos(ang), mx = (p.x0 + p.x1) / 2; if (f && this.trigOf(f.def, f.k) > 60) { const w = Math.abs(u); x = u < 0 ? p.x0 - 18 - (n % 2) * 6 : p.x1 + 18 + (n % 2) * 6; y = (p.y0 + p.h + p.y1) / 2 + (s ? 1 : -1) * (46 + (1 - w) * 84); /* links und rechts oben, je Team auf seiner Hälfte: gleich weit zu den Seitentreppen (vorn gibt es keine) */ } else { x = mx + u * 92; y = s ? p.y1 - 32 - (n % 2) * 24 : p.y0 + p.h + 34 + (n % 2) * 24; if (Math.abs(x - mx) < 24) x = mx + (x < mx ? -24 : 24); }
      } else if (this.arena.spots) { // Kanto-Garten: feste Startplätze am Nord- und Südufer
        const L = this.arena.spots[Math.sin(ang) > 0 ? 1 : 0], n = this.spawnN = (this.spawnN || 0) + 1; [x, y] = L[Math.min(L.length - 1, Math.floor((Math.cos(ang) + 1) / 2 * L.length))]; if (!this.arena.reihe) { x += (n % 3 - 1) * 5; y += (n % 2) * 14; } // reihe: genau nebeneinander (Sperre auf dem zugewachsenen Weg)
      } else if (this.arena.start) { // Schiffswrack: Fernkämpfer auf dem Deck ihrer Hälfte, Nahkämpfer davor auf dem Sand
        const s = this.arena.start[Math.sin(ang) > 0 ? 1 : 0], n = this.spawnN = (this.spawnN || 0) + 1, u = Math.cos(ang); if (f && this.trigOf(f.def, f.k) > 60) { x = s.deck[0] + u * 46; y = s.deck[1] + (n % 2 ? 9 : -9); } else { x = s.sand[0] + u * 104; y = s.sand[1] + (n % 2) * s.sand[2]; }
      } else if (this.arena.levels) { const ys = sh.p.map(q => q[1]), n = this.spawnN = (this.spawnN || 0) + 1; y = Math.sin(ang) > 0 ? Math.max(...ys) - 22 - (n % 2) * 20 : Math.min(...ys) + 12 + (n % 2) * 16; } // Ebenen: beide Teams starten unten auf dem Boden
      for (let k = 0; k < 40; k++) {
        const o = this.rocks.find(o => Math.hypot(x - o.x, (y - o.y) / 0.75) < o.r + 7), h = this.haz.find(h => !h.in && Math.hypot((x - h.x) / (h.rx + 6), (y - h.y) / (h.ry + 6)) < 1) || (this.env && this.env.crumb.find(c => Math.hypot(x - c.x, (y - c.y) / 0.75) < c.r + 6));
        if (!o && !h) break;
        const c = o || h, dx = x - c.x || 0.5, dy = y - c.y || 0.5, l = Math.hypot(dx, dy) || 1; x += dx / l * 3; y += dy / l * 3; [x, y] = clampShape(sh, x, y, 0.95);
      }
      return [x, y];
    }
    // Startformation (Jan, 02.01.2027): f.pl = Feld 0 … 14 im Raster, 5 Spalten von links nach rechts, 3 Reihen von vorn (beim Gegner) nach hinten. Ohne pl bleibt der Bogen
    formation(L) {
      if (this.arena.reihe || !L.some(f => f.pl != null)) return; // Sperre auf dem zugewachsenen Weg: feste Plätze
      const da = new Set(L.map(f => f.pl)), frei = [12, 11, 13, 10, 14, 7, 6, 8, 5, 9, 2, 1, 3, 0, 4].filter(p => !da.has(p)), steht = [];
      for (const f of L) { if (f.pl == null) f.pl = frei.shift() ?? 12; } // Helfer ohne eigenen Platz
      for (const f of [...L].sort((a, b) => a.pl - b.pl)) { [f.x, f.y] = this.formPlatz(f.pl, steht); steht.push(f); }
    }
    formPlatz(pl, steht) {
      const A = this.arena, sh = A.feet, c = pl % 5, r = Math.floor(pl / 5), u = (c - 2) / 2, [cx, cy] = shapeCenter(sh), ys = sh.e ? [sh.e[1] - sh.e[3], sh.e[1] + sh.e[3]] : [Math.min(...sh.p.map(q => q[1])), Math.max(...sh.p.map(q => q[1]))], xs = sh.e ? [sh.e[0] - sh.e[2], sh.e[0] + sh.e[2]] : [Math.min(...sh.p.map(q => q[0])), Math.max(...sh.p.map(q => q[0]))];
      let x, y;
      if (A.pit) { const p = A.pit; x = (p.x0 + p.x1) / 2 + u * 92; y = p.y1 - 76 + r * 24; } // Burghof: alle drei Reihen im Hof, der Wehrgang hat hinten keinen Platz
      else if (A.start) { const s = A.start[1]; if (r === 2) { x = s.deck[0] + u * 46; y = s.deck[1]; } else { x = s.sand[0] + u * 104; y = s.sand[1] - (r ? 0 : 24); } } // Schiffswrack: hinten ist das Deck
      else if (A.spots) { const S = [...A.spots[1]].sort((a, b) => a[0] - b[0]), q = S[Math.round(c / 4 * (S.length - 1))]; x = q[0]; y = q[1] + (r - 1) * 20; } // Ufer und Inseln: Spalten an den festen Startplätzen
      else {
        y = (A.levels ? ys[1] - 26 - (2 - r) * 22 : cy + (ys[1] - ys[0]) / 2 * (0.32 + r * 0.22)); let a = cx, b = cx; // so breit, wie die Fläche dort ist
        while (a > xs[0] && AR.inShape(sh, a - 2, y)) a -= 2; while (b < xs[1] && AR.inShape(sh, b + 2, y)) b += 2; x = (a + b) / 2 + u * Math.min((b - a) / 2 - 12, 92);
      }
      // nächste freie Stelle: auf der Fläche und der gleichen Ebene, nicht in Hindernis, Gefahr oder auf einem anderen
      const eb = A.maze || A.levels ? (q => q.w ? null : q.z)(AR.cellAt(A, ...(A.spots && !A.pit ? [...A.spots[1]].sort((a, b) => a[0] - b[0])[Math.round(c / 4 * (A.spots[1].length - 1))] : [x, y]))) : null;
      const geht = (x, y) => AR.inShape(sh, x, y) && AR.inShape(sh, x - 6, y) && AR.inShape(sh, x + 6, y) && AR.inShape(sh, x, y + 5) && (eb == null || (q => !q.w && q.z === eb)(AR.cellAt(A, x, y))) && !steht.some(f => Math.hypot(f.x - x, (f.y - y) / 0.75) < 17) &&
        !this.rocks.some(o => Math.hypot(x - o.x, (y - o.y) / 0.75) < o.r + 7) && !this.haz.some(h => !h.in && Math.hypot((x - h.x) / (h.rx + 6), (y - h.y) / (h.ry + 6)) < 1) && !(this.env && this.env.crumb.some(c => Math.hypot(x - c.x, (y - c.y) / 0.75) < c.r + 6));
      for (let d = 0; d <= 80; d += 4) for (let i = 0, n = d ? 16 : 1; i < n; i++) { const w = i * Math.PI * 2 / n, X = x + Math.cos(w) * d, Y = y + Math.sin(w) * d; if (Y > cy + 4 && geht(X, Y)) return [X, Y]; }
      return clampShape(sh, x, y, 0.92);
    }
    clampXY(x, y, m = 1) { return clampShape(this.arena.feet, x, y, m); }
    swims(f) { return !!this.arena.swim && AR.typ(f, 'water'); } // Inselroute: Wasser-Pokémon gehen am Rand nicht unter
    offEdge(f) { return this.arena.fall && !this.swims(f) && !inShape(this.arena.edge || this.arena.feet, f.x, f.y); }
    // Hindernis nimmt Schaden; bei 0 KP bricht es (Felsgrab-Brocken ohne KP bleiben ganz)
    hitObst(o, d, a, k) {
      if (!(o.hp > 0) || o.until <= this.t) return;
      if (o.kind === 'turm') { this.turm.schaden(d, a, k); return; } // jeder Stein hat eigene KP (turm.js)
      if (this.env) d *= this.env.obstMul(o, k);
      o.hp -= Math.max(1, Math.round(d)); o.hitT = this.t; this.events.push({ e: 'ohit', o, t: this.t });
      if (o.hp <= 0) {
        o.hp = 0; o.until = this.t;
        if ((TREES.has(o.kind) || o.topple) && !(o.kind === 'icepil' && k === 'fire')) { /* geschmolzene Eissäule kippt nicht */ // Baum (oder Säule von Pfeilerschlag) kippt um: trifft alle, auf die er fällt
          const tower = o.kind === 'tower', dir = o.dir = tower && a && Math.abs(o.x - a.x) > 0.5 ? Math.sign(o.x - a.x) : this.rnd() < 0.5 ? -1 : 1; // Glockenturm: kippt vom Angreifer weg
          this.events.push({ e: 'treefall', o: { ...o }, dir, t: this.t });
          this.pending.push({ treeHit: true, at: this.t + (tower ? TOWER_FALL : TREE_FALL), x: o.x, y: o.y, dir, tower, stone: tower || o.kind === 'pillar' || o.kind === 'obel' || o.kind === 'knight', ice: o.kind === 'icepil', len: o.kind === 'mast' ? 50 : TREE_LEN, wood: o.kind === 'mast', shroom: o.kind === 'gshroom' });
        } else if (!o.still) this.events.push({ e: 'break', kind: o.kind, x: o.x, y: o.y, t: this.t, boom: !!o.boom }); // still: die Arena zeigt es selbst
        if (this.env) this.env.broken(o, a, k);
      }
    }
    alive() { return this.slots.filter(f => f && f.alive); }
    // Live-Liste (Free for all): Lebende zuerst, dann nach K.o.s, bei Gleichstand nach Schaden; time = Zeit im Ring, bleibt beim K.o. stehen
    liveList() { const on = x => +!!(x.f.alive || x.f.wait); return [...this.alive(), ...(this.king ? this.queue.filter(f => f.wait) : []), ...this.ko].map(f => ({ f, k: f.kills || 0, d: Math.round(f.dealt || 0), time: this.ringT(f) })).sort((a, b) => on(b) - on(a) || b.k - a.k || b.d - a.d || b.time - a.time); }
    foesOf(a) { return this.alive().filter(x => x !== a && !x.sh && (!this.sides || x.team !== a.team)); }
    // Ziel wählen. Rauchball: in den ersten 3,5 s kein Ziel (gibt es kein anderes, wartet der Gegner)
    // Klebeköder: Gegner gehen 30 % öfter auf den Träger. Gewürfelt wird höchstens alle 3 s, der Anteil stimmt im Schnitt über alle Stile. Die Zahl steht absichtlich nicht im Spiel
    pickTarget(a) {
      { const z = this.streit && this.streit.ziel(a); if (z) return z; } // Groudon und Kyogre haben es aufeinander abgesehen
      const t = this.t, foes = this.foesOf(a).filter(f => f.item !== 'smoke' || t - f.enterT >= SMOKE_T), L = foes.filter(f => f.item === 'bait'), k = L.length, n = foes.length, g = this.chooseTarget(a, foes); a.nat = g;
      if (k && k < n) {
        if (!(a.baitT > t)) { a.baitT = t + 3; a.baitBy = this.rnd() < BAIT_UP * k / (n - k) ? L[Math.floor(this.rnd() * k)] : null; }
        if (a.baitBy && foes.includes(a.baitBy)) return a.baitBy;
      }
      return g;
    }
    lured(f) { return !!f.tgt && (f.tgt === f.baitBy || f.tgt === f.divBy); } // folgt gerade Klebeköder oder Beschützer statt dem eigenen Ziel
    ownTgt(f) { return this.lured(f) ? f.nat : f.tgt; } // Ziel ohne Klebeköder und Beschützer: danach richten sich die Kampfstile, sonst liefe das ganze Rudel dauerhaft hinterher
    chooseTarget(a, foes) {
      if (!foes.length) return null;
      if (this.teams && a.style) { const g = this.styleTarget(a, foes); if (g) return g; }
      if (this.rnd() < (this.teams && !this.ffa ? 0.4 : 0.6)) return foes.reduce((m, x) => dist(x, a) < dist(m, a) ? x : m);
      return foes[Math.floor(this.rnd() * foes.length)];
    }
    // Kampfstil: Ziel wählen (null = wie ohne Stil)
    styleTarget(a, foes) {
      const best = (L, v) => L.reduce((m, x) => { const q = v(x); return !m || q > m.q ? { x, q } : m; }, null).x, near = () => best(foes, x => -dist(x, a));
      switch (a.style) {
        case 'careful': return near();
        case 'aggro': // nah dran, am liebsten einer, dessen Attacke noch lädt, wenn er ankommt; Angeschlagene etwas lieber
          return this.goFor(a, best(foes, x => -dist(x, a) + (Math.max(x.next === Infinity ? 0 : x.next, x.holdUntil || 0) - this.t > Math.max(0, dist(x, a) - a.trig) / Math.max(8, a.mspd) ? 60 : 0) + 40 * (1 - x.hp / x.maxHp) + (x === this.goal(a) ? 12 : 0)), near());
        case 'finisher': { // wenigste Treffer bis zum K.o., dann kurzer Weg; wen ein Teamkollege gleich besiegt, den lässt er ihm
          const hit = (f, x) => f.dmg * (f.def.mult || 1) * (weakTo(x, f) ? 1.5 : 1) * (resists(x, f) ? 0.8 : 1), kp = x => x.hp + (x.barrier || 0);
          const free = foes.filter(x => !this.alive().some(f => f !== a && f.team === a.team && f.tgt === x && f.next - this.t < 0.8 && dist(f, x) <= f.trig && kp(x) <= hit(f, x)));
          return this.goFor(a, best(free.length ? free : foes, x => -45 * Math.ceil(kp(x) / Math.max(1, hit(a, x))) - Math.max(0, dist(x, a) - a.trig) - 0.1 * dist(x, a) + (x === this.goal(a) ? 15 : 0)), near());
        }
        case 'effect': return best(foes, x => (weakTo(x, a) ? 1.5 : 1) * (resists(x, a) ? 0.8 : 1) * this.crowd(a, x, foes) * (x === this.ownTgt(a) ? 1.1 : 1) / (1 + Math.max(0, dist(x, a) - a.trig) / 200));
        case 'assassin': { // wer weit reicht und weit weg vom eigenen Team steht, abzüglich Weg; kommt es 4 s nicht zum Schlag, erst einmal den nächsten
          const t = this.t, n = near(); if (this.waits(a) || t - Math.max(a.enterT, a.lungeT || 0) > 4) { a.goalT = null; return n; }
          if (this.goal(a) && t < a.goalU) return this.goFor(a, a.goalT, n);
          const own = this.alive().filter(f => f.team === a.team), cx = own.reduce((s, f) => s + f.x, 0) / own.length, cy = own.reduce((s, f) => s + f.y, 0) / own.length; a.goalU = t + 5;
          return this.goFor(a, best(foes, x => Math.min(150, x.trig) + 0.6 * Math.hypot(x.x - cx, x.y - cy) - 0.7 * Math.max(0, dist(x, a) - a.trig)), n);
        }
        case 'guard': { // erst wer den Schützling angreift, sonst wer ihm am nächsten ist; unterwegs trifft er jeden in Reichweite
          const w = this.ward(a); a.goalT = null; if (!w) return null; this.divert(a, w, foes); const hunt = foes.filter(x => x.tgt === w || (x.divBy === a && x.tgt === a && x.nat === w)), L = hunt.length ? hunt : foes;
          return this.goFor(a, best(L, x => -dist(x, w) - Math.max(0, dist(x, a) - a.trig) + (x === this.goal(a) ? 12 : 0)), near());
        }
        case 'pack': { // Ziel mit den meisten Teamkollegen, dann kurzer Weg und Angeschlagene
          const n = x => this.alive().filter(f => f !== a && f.team === a.team && (this.goal(f) || this.ownTgt(f)) === x).length;
          return this.goFor(a, best(foes, x => n(x) * 60 + (x === this.goal(a) ? 40 : 0) - Math.max(0, dist(x, a) - a.trig) - 0.1 * dist(x, a) + 20 * (1 - x.hp / x.maxHp)), near());
        }
      }
      return null;
    }
    // goalT: eigentliches Ziel des Kampfstils. Ist die Attacke bereit und er noch unterwegs, trifft er, wer gerade in Reichweite steht, und läuft weiter
    goal(a) { const g = a.goalT; return g && g.alive && !g.sh ? g : null; }
    goFor(a, g, n) { a.goalT = g; return a.next <= this.t + 0.1 && dist(g, a) > a.trig && dist(n, a) <= a.trig * 0.95 ? n : g; }
    // Assassine: höchstens 6 s warten, bis mindestens die Hälfte der Gegner mit anderen beschäftigt ist
    waits(a) {
      if (this.t - a.enterT > 6 || !this.alive().some(f => f !== a && f.team === a.team)) return false;
      const fo = this.foesOf(a); return fo.filter(x => x.castN && x.tgt !== a).length < fo.length / 2;
    }
    // Mehrere am selben Ziel: aus verschiedenen Richtungen heran (null = geradeaus)
    flank(f, b, trig, stop) {
      const d = dist(f, b) || 1; if (d > trig + 60 || (this.env && (this.arena.levels || !this.env.reach(f, b)))) return null;
      const w = Math.atan2(f.y - b.y, f.x - b.x); let p = 0;
      for (const o of this.alive()) { if (o === f || o.team !== f.team || o.tgt !== b) continue; let q = w - Math.atan2(o.y - b.y, o.x - b.x); q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) < 1.3) p += (q || (f.slot > o.slot ? 0.1 : -0.1)) > 0 ? 1 : -1; }
      if (!p) return null; const s = Math.sign(p), far = d > stop, k = far ? 0.5 : 0.7, i = far ? 0.87 : 0;
      return { x: -Math.cos(w) * i - Math.sin(w) * s * k, y: -Math.sin(w) * i + Math.cos(w) * s * k };
    }
    // Beschützer: der gewählte Teamkollege (a.ward = wid der Karte). Ohne Wahl, oder wenn er fehlt oder K.o. ist: der mit den wenigsten KP (kein anderer Beschützer, sonst warten beide aufeinander)
    // Ablenken: Steht der Beschützer nah beim Schützling, wechselt ein Angreifer manchmal für ein paar Sekunden auf ihn. Je Angreifer höchstens alle 3 s gewürfelt; Melanie, Verhöhner und Klebeköder gehen vor
    divert(a, w, foes) {
      const t = this.t; if (dist(a, w) > 100) return;
      for (const x of foes) {
        if (x.tgt !== w || x.taunt || x.tgt === x.baitBy || x.divT > t) continue; x.divT = t + 3;
        if (this.rnd() < 0.6) { x.divBy = a; x.nat = w; x.tgt = a; x.retgt = t + 3; }
      }
    }
    ward(a) { const c = a.ward && this.alive().find(f => f !== a && f.team === a.team && f.wid === a.ward && !f.sh); if (c) return c;
      return this.alive().filter(f => f !== a && f.team === a.team && f.style !== 'guard' && !f.sh).reduce((m, x) => !m || x.hp < m.hp ? x : m, null); }
    // Wie viele Gegner träfe die Attacke ungefähr, wenn sie auf x geht? (weitere Gegner zählen etwas weniger, sie laufen weg)
    crowd(a, x, foes) {
      const d = a.def, line = d.arch === 'beam' || d.arch === 'dashline' || d.arch === 'cone', r = d.r || 0; if (!line && !r) return 1;
      const l = dist(x, a) || 1, ux = (x.x - a.x) / l, uy = (x.y - a.y) / l; let n = 1;
      for (const f of foes) { if (f === x) continue; const rx = f.x - a.x, ry = f.y - a.y; if (line ? rx * ux + ry * uy > 0 && Math.hypot(rx, ry) <= Math.max(a.trig, l) && Math.abs(rx * uy - ry * ux) < (d.arch === 'cone' ? 24 : 12) : dist(f, x) <= r) n += 0.7; }
      return n;
    }
    // Vorsichtig: Laufrichtung mit dem größten Abstand zu allen Gegnern, nicht in Sackgassen, Mauern oder an den Abgrund
    fleeDir(f) {
      const c = f.flee; if (c && c.until > this.t) return c;
      const foes = this.foesOf(f), S = 22, m = this.arena.fall ? 0.8 : 0.93; let b = null;
      const score = (x, y) => { let q = Infinity, s = 0; for (const o of foes) { const d = Math.hypot(o.x - x, o.y - y); if (d < q) q = d; s += Math.min(d, 160); } const [px, py] = this.clampXY(x, y, m); return q + 0.25 * s / (foes.length || 1) - Math.hypot(px - x, py - y) * 2.5; };
      const here = score(f.x, f.y);
      for (let i = 0; i < 12; i++) {
        const w = i * Math.PI / 6, x = Math.cos(w), y = Math.sin(w), tx = f.x + x * S, ty = f.y + y * S; if (this.env && !this.env.open(f, tx, ty)) continue;
        const q = score(tx, ty) + (c ? (c.x * x + c.y * y) * 4 : 0); if (!b || q > b.q) b = { q, x, y };
      }
      return f.flee = b && b.q > here + 1 ? { x: b.x, y: b.y, until: this.t + 0.2 } : { x: 0, y: 0, until: this.t + 0.2 }; // schon am besten Platz: stehen bleiben
    }
    // Kampfstil: Bewegung. to/stop: wohin und bis auf welchen Abstand · vx, vy: feste Richtung (null = wie ohne Stil)
    styleMove(f, b, trig) {
      if (f.taunt) return null; // Verhöhner geht vor
      if (!this.lured(f) && !(f.style === 'assassin' && this.waits(f))) b = f.goalT && this.goal(f) || b; // Klebeköder geht vor
      if (f.style === 'aggro' || f.style === 'pack') { const stop = f.style === 'pack' ? trig * 0.85 : trig < 60 ? Math.min(trig * 0.85, 22) : trig * 0.35; return this.flank(f, b, trig, stop) || { to: b, stop }; }
      if (f.style === 'finisher') return { to: b, stop: trig * 0.85 };
      if (f.style === 'assassin') return { to: b, stop: trig * (b === f.goalT ? 0.85 : 0.95) };
      if (f.style === 'careful') {
        const l = f.lastD; if (f.next === Infinity || (l && l.self && l.dur && this.t < (f.lungeT || 0) + l.dur)) return null; // Flächen, die mitlaufen, müssen am Gegner bleiben
        const d = dist(f, b), back = Math.max(0, d - trig * 0.95) / Math.max(8, f.mspd); // so lange dauert der Weg zurück in Reichweite
        if (f.next - this.t > back + 0.15 && this.foesOf(f).some(o => dist(o, f) < 45)) return this.fleeDir(f); // erst zurück, wenn ihm jemand zu nahe kommt
        return { to: b, stop: trig * 0.95 };
      }
      if (f.style === 'guard') { // zu weit weg vom Schützling: vor ihn stellen, zwischen ihn und den Gegner
        const w = this.ward(f), d = w ? dist(b, w) : 0;
        if (w && w.style !== 'guard' && d > trig + 40 && dist(f, b) > trig * 0.85) { const k = Math.min(0.5, 30 / d); return { to: { x: w.x + (b.x - w.x) * k, y: w.y + (b.y - w.y) * k }, stop: 8 }; }
        return { to: b, stop: trig * 0.85 };
      }
      return null;
    }
    // Felsbrocken: niemand läuft hindurch
    collide(f) {
      for (const o of this.rocks) { const dx = f.x - o.x, dy = (f.y - o.y) / 0.75, d = Math.hypot(dx, dy), m = o.r + 9; if (d < m) { const k = d ? m / d : 1; f.x = o.x + (d ? dx * k : m); f.y = o.y + (d ? dy * k : 0) * 0.75; } }
    }
    clamp(f) { [f.x, f.y] = clampShape(f.swim ? this.arena.swim : this.arena.feet, f.x, f.y); }
    // über den Rand ins Wasser gestoßen: schwimmt, bis wieder Sand unter den Füßen ist
    swimIn(f) { if (f.swim || !this.swims(f) || inShape(this.arena.edge, f.x, f.y)) return; f.swim = this.t; if (this.env) this.env.ev('swim', { x: f.x, y: f.y }); }
    swimBack(f, dt) { const [x, y] = clampShape(this.arena.feet, f.x, f.y, 0.98), dx = x - f.x, dy = y - f.y, l = Math.hypot(dx, dy), s = 26 * dt; if (l <= s || inShape(this.arena.feet, f.x, f.y)) { f.swim = 0; this.clamp(f); return; } f.x += dx / l * s; f.y += dy / l * s; f.moving = true; }
    // Vielender: Wen der Angreifer unterwegs berührt, den schiebt er bis zum Ende der Strecke vor sich her (nie über den Rand)
    dragAlong(a) {
      const g = a.drag, t = this.t; if (!a.alive || t > g.until + 0.1) { a.drag = null; return; }
      for (const f of this.foesOf(a)) {
        const rx = f.x - a.x, ry = f.y - a.y, perp = rx * g.uy - ry * g.ux;
        if (!g.on.has(f)) { // Eisenkugel, Schwebende und Projektilschild lassen sich nicht mitnehmen
          if (Math.hypot(rx, ry) > g.w + 3 || unmoved(f) || this.magOn(f) || f.floatUntil > t || f.st.bubble > t) continue;
          g.on.set(f, Math.max(-g.w * 0.6, Math.min(g.w * 0.6, perp)));
        }
        const q = g.on.get(f); f.kb = null; f.dash = null; f.st.root = Math.max(f.st.root || 0, t + 0.1);
        f.x = a.x + g.ux * 6 + g.uy * q; f.y = a.y + g.uy * 6 - g.ux * q; this.clamp(f);
      }
    }
    // zufällige Stelle in der Arena (m: Abstand zum Rand)
    randomSpot(m = 0) {
      const sh = this.arena.feet, pts = sh.e ? [[sh.e[0] - sh.e[2], sh.e[1] - sh.e[3]], [sh.e[0] + sh.e[2], sh.e[1] + sh.e[3]]] : sh.p;
      const x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0])), y0 = Math.min(...pts.map(q => q[1])), y1 = Math.max(...pts.map(q => q[1]));
      for (let i = 0; i < 40; i++) {
        const x = x0 + m + this.rnd() * Math.max(1, x1 - x0 - 2 * m), y = y0 + m + this.rnd() * Math.max(1, y1 - y0 - 2 * m);
        if (inShape(sh, x, y) && inShape(sh, x + m, y) && inShape(sh, x - m, y) && inShape(sh, x, y + m) && inShape(sh, x, y - m) && (!this.env || this.env.free(x, y))) return [x, y];
      }
      return clampShape(sh, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    move(f, dt) {
      const t = this.t, env = this.env, ox = f.x, oy = f.y;
      if (t - f.enterT < 0.5 || f.hole || f.hop || f.sh) return; // hop: fliegt gerade vom Sprungpilz (arenas.js)
      // Rückstoß und Sprung haben Vorrang
      if (f.kb && f.kb.until > t) {
        const kb = f.kb, nx = f.x += kb.vx * dt, ny = f.y += kb.vy * dt; this.collide(f); if (kb.fling) this.clamp(f); if (this.offEdge(f)) this.ringOut(f, kb.src); else { this.swimIn(f); if (!this.arena.fall || f.swim) this.clamp(f); if (env) env.kbWalls(f, ox, oy); }
        if (kb.fling && !kb.prall && f.alive && f.dropT !== t && f.seilT !== t && Math.hypot(f.x - nx, f.y - ny) > 0.5) { if (this.turm) this.turm.prall(f); f.kb = null; this.events.push({ e: 'crash', f, x: f.x, y: f.y, t }); this.hurt(f, kb.fling, 'crash', kb.src); if (f.alive && !this.magOn(f)) { const u = Math.max(t, f.st.stun || 0) + FLING.stun; f.st.stun = u; f.st.root = Math.max(f.st.root || 0, u); } } // weggeschleudert: prallt gegen Hindernis, Mauer oder Arenarand, fliegt aber nie hinaus
        f.moving = true; return;
      }
      if (f.holdUntil > t) { f.moving = false; return; }
      if (f.item === 'heavy') { if (f.dash && f.dash.until > t) f.ownDash = f.dash; else if (f.ownDash && f.ownDash.until > t) f.dash = f.ownDash; } // Schwerer Ball: ein Treffer stoppt den eigenen Sprung nicht
      if (f.dash && f.dash.until > t) { const r = Math.min(1, dt / Math.max(0.01, f.dash.until - t)); f.x += (f.dash.x - f.x) * r; f.y += (f.dash.y - f.y) * r; this.clamp(f); f.moving = true; return; }
      const firm = steady(f, t);
      if (!firm && (f.st.root > t || f.st.sleep > t || f.liftUntil > t) || (fxOf(f) < 1 && f.splitUntil > t)) { f.moving = false; return; }
      if (f.swim) return this.swimBack(f, dt);
      if (f.taunt) { if (f.taunt.until > t && f.taunt.by.alive && !f.taunt.by.sh) { f.tgt = f.taunt.by; f.retgt = f.taunt.until; } else f.taunt = null; } // Verhöhner
      if (!f.tgt || !f.tgt.alive || f.tgt.sh || t > f.retgt) { f.tgt = this.pickTarget(f); f.retgt = t + (this.teams && f.style && STYLES[f.style] && STYLES[f.style].re || 3 + this.rnd() * 3); }
      let vx = 0, vy = 0;
      const trig = f.trig * (env ? env.rng(f) : 1), au = f.auraOn && f.auraOn.until > t ? f.auraOn : null, sm = this.teams && f.style && f.tgt && !au ? this.styleMove(f, f.tgt, trig) : null; // au: Flammenmähne brennt, er rennt dicht an die Gegner heran
      const b = sm && sm.to || f.tgt, stop = sm && sm.to ? sm.stop : au ? Math.min(trig * 0.85, au.r * 0.7) : trig * 0.85, way = env && b && !(sm && !sm.to) ? env.aim(f, b) : null, far = way && (way[0] !== b.x || way[1] !== b.y);
      const fear = !firm && f.st.fear && f.st.fear.until > t && f.st.fear.by !== f ? f.st.fear : null;
      if (fear) { const dx = f.x - fear.by.x, dy = f.y - fear.by.y, l = Math.hypot(dx, dy) || 1; vx = dx / l * 1.5; vy = dy / l * 1.5; } // Drachenbrüllen: läuft weg
      else if (f.dodgeUntil > t) { vx = f.dodgeX * 2.6; vy = f.dodgeY * 2.6; }
      else if (sm && !sm.to) { vx = sm.x; vy = sm.y; } // Vorsichtig: zurückweichen
      else if (b) {
        const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        if (far && (d > stop || !env.reach(f, b))) { const l = Math.hypot(way[0] - f.x, way[1] - f.y) || 1; vx = (way[0] - f.x) / l; vy = (way[1] - f.y) / l; } // Umweg über Treppe oder Tor
        else if (d > stop) { vx = ux; vy = uy; }
        else if (f.trig > 60 && d < f.trig * 0.45 && !this.teams && !au) { vx = -ux * 0.5; vy = -uy * 0.5; } // im Teamkampf kein Wegrennen (sonst endloses Ausweichen 1 gegen 1)
        else { const s = Math.sin(t * 0.9 + f.slot * 1.7) > 0 ? 1 : -1; vx = -uy * 0.35 * s; vy = ux * 0.35 * s; }
      }
      if (this.teams && f.style === 'assassin' && b && b === f.goalT && !(f.track > t)) for (const o of this.foesOf(f)) { // Assassine: im Bogen um die vorderen Gegner herum
        if (o === b || dist(f, b) <= trig * 0.85) continue;
        const dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy) || 1; if (d > 52 || dx * vx + dy * vy <= 0) continue;
        const q = (1 - d / 52) * 1.5, s = vx * dy - vy * dx > 0 ? 1 : -1; vx += dy / d * q * s; vy -= dx / d * q * s;
      }
      if (!(f.track > t)) for (const o of this.slots) { // track: hing auf einer Treppe fest und läuft gerade stur den Weg ab (arenas.js)
        if (!o || o === f || !o.alive || o.sh) continue;
        if ((this.teams || au) && o === f.tgt) continue; // Teamkampf: zum eigenen Ziel darf man nah heran (Nahkampf, Flächen um sich)
        const dx = (f.x - o.x) / 34, dy = (f.y - o.y) / 30, d = Math.hypot(dx, dy);
        if (d < 1 && d > 0) { vx += dx / d * (1 - d) * 2.2; vy += dy / d * (1 - d) * 2.2; }
        else if (d === 0) vx += this.rnd() - 0.5;
      }
      for (const h of this.haz) { // Gefahrenzonen meiden: hinaus laufen, nicht hinein
        if (h.off || h.in) continue; // erstarrt, gefroren, eingefahren: harmlos
        const hx = (f.x - h.x) / (h.rx + 8), hy = (f.y - h.y) / (h.ry + 8), hd = Math.hypot(hx, hy) || 0.01, nx = hx / hd, ny = hy / hd;
        if (hd < 1) { const out = vx * nx + vy * ny; if (out < 0) { vx -= out * nx; vy -= out * ny; } vx += nx * (1.2 - hd); vy += ny * (1.2 - hd); }
      }
      if (env) [vx, vy] = env.steer(f, vx, vy);
      const fast = f.item === 'boots', sp = f.mspd * (fast ? 2 : 1) * (f.lastOn ? 1 + f.lastUp : 1) * (f.walkUp || 1) * f.handWalk * (f.item === 'plate' ? PLATE_SPD : 1) * (env ? Math.max(fast ? 1 : 0, env.speed(f)) : 1) * Math.max(f.st.haste > t ? 2 : 1, f.st.swift && f.st.swift.until > t ? f.st.swift.mul : 1) * (f.st.slow > t ? SLOW_TEMPO : 1) * (f.ctr ? f.ctr.d.windSlow : 1) * this.bladeSpeed(f) * (boosted(f, t) ? BOOST.mul : 1) * (f.st.para > t ? PARA_SLOW : 1) * (this.skOn ? this.skSpeed(f) : 1); // Lähmung: 30 % langsamer
      f.x += vx * sp * dt; f.y += vy * sp * dt; this.collide(f);
      { const l = Math.hypot(vx, vy); if (l > 0.5 && this.rocks.length && Math.hypot(f.x - ox, f.y - oy) < l * sp * dt * 0.25) { const q = f.slot % 2 ? 1 : -1; f.x += -vy / l * sp * dt * q; f.y += vx / l * sp * dt * q; this.collide(f); } } // steckt frontal an einem Hindernis fest: seitlich herum
      this.clamp(f); if (env) env.walls(f, ox, oy);
      f.moving = Math.hypot(vx, vy) > 0.2;
    }
    step(dt) {
      if (this.done) return;
      { const k = this.zeitK(); if (k < 1) { this.plus += dt * (1 - k); dt *= k; } } // Zeitenlärm lädt: alles läuft langsamer, this.zeit nicht
      this.t += dt; const t = this.t;
      if (this.teams && t >= this.cureAt) this.autoCure();
      if (t >= this.stromAt) this.stromschlag(); // Enigmara
      if (this.rampeAt != null) this.rampenlicht(); // Kamilla
      if (this.skOn) this.skTick();
      for (const f of this.slots) {
        if (!f || !f.alive) continue;
        if (f.item || f.berry) this.nibble(f);
        if (f.hideAt && f.hp < f.maxHp * f.hideAt) this.hide(f); // Lola
        if (this.skOn) { this.skStep(f); if (!f.alive) continue; }
        if (f.lastUp && this.sides && !f.lastOn && !this.slots.some(o => o && o !== f && o.alive && o.team === f.team)) { f.lastOn = true; this.events.push({ e: 'last', f, t }); } // Bromley: steht allein im Ring (auch wenn es allein angetreten ist)
        if (f.tele) this.teleport(f); // Willi
        if (f.item === 'eject' && !f.ejected && f.hp < f.maxHp * EJECT_AT) this.eject(f);
        if (f.item === 'doll' && !f.dolled && f.hp < f.maxHp * DOLL_AT) this.putDoll(f);
        if (f.item === 'smoke' && t - f.enterT < SMOKE_T && !(f.puffT > t)) { f.puffT = t + 0.3; this.events.push({ e: 'smoke', f, t }); }
        if (this.magOn(f)) { const q = f.st; q.burn = null; q.poison = null; q.fluch = null; q.fear = null; q.slow = q.para = q.root = q.stun = q.sleep = q.frost = q.iced = 0; q.conf = false; f.kb = null; f.dash = null; f.floatUntil = f.liftUntil = 0; } // Magnetsalve: keine Zustände
        if (f.mir && t >= f.mir.until) { if (f.mir.n) f.mir = null; else this.mirPop(f); }
        if (f.sh) { if (f.sh.until > t) { if (f.tick <= t) f.tick = t + 1; continue; } this.surface(f); } // Traumfresser: im Boden, nichts trifft und nichts geschieht
        if (f.st.fluch && f.st.fluch.at <= t) { const q = f.st.fluch; q.at++; if (q.until > t - 0.1) this.hurt(f, Math.max(1, Math.round(f.maxHp * q.p)), 'fluch', q.src); if (!f.alive) continue; if (q.at > q.until) f.st.fluch = null; } // Jens: 1, 2, 3 und 4 s nach dem K.o.
        if (f.tick <= t) {
          f.tick = t + 1;
          if (f.st.burn && f.st.burn.until > t) this.hurt(f, Math.max(1, Math.round(f.maxHp * ((f.st.burn.src && f.st.burn.src.burnPct) || BURN_PCT))), 'burn', f.st.burn.src);
          if (f.alive && f.st.poison && f.st.poison.until > t) { const q = f.st.poison.src; this.hurt(f, Math.max(1, Math.round(f.maxHp * POISON_PCT * (f.elite ? f.kpTeil || 0.25 : 1) * (1 + ((q && q.poisonAdd) || 0)) * f.st.poison.stacks * ((q && q.poisonMul) || 1))), 'poison', q); } // Elite ein Viertel, wie bei Egelsamen; Toxinrezept: +50 % je Rezept; Janina: doppelter Giftschaden
          if (f.alive && f.regen) this.heal(f, Math.max(1, Math.round(f.maxHp * f.regen))); // Top 4 Herbaro
          for (const s of ['item', 'item2']) if (f.alive && f[s] === 'leftovers') this.heal(f, Math.round(f.maxHp * 0.02)); // Überreste (item2: Trainer Flo)
        }
        for (const h of this.haz) if (f.alive && !h.off && inHaz(h, f.x, f.y) && !(this.env && (f.hole || this.env.safe(f)))) { // Lava / Sumpf: Schaden alle 0,5 s
          if (h.slow && f.item !== 'boots') f.st.slow = Math.max(f.st.slow || 0, t + 0.6);
          if (h.dps > 0) f.hz = (f.hz || 0) + dt; if (f.hz >= 0.5) { f.hz -= 0.5; this.hurt(f, Math.max(1, Math.round(f.maxHp * h.dps * 0.5)), h.k, null); }
        }
        if (!f.alive) continue;
        if (f.st.sleep > t) this.pauseCd(f, dt);
        const x0 = f.x, y0 = f.y; this.move(f, dt);
        if (!(f.kb && f.kb.until > t) && !(f.dash && f.dash.until > t)) { const q = Math.min(1, dt * 6); f.vx = (f.vx || 0) + ((f.x - x0) / dt - (f.vx || 0)) * q; f.vy = (f.vy || 0) + ((f.y - y0) / dt - (f.vy || 0)) * q; } // geglättetes Tempo (Matschbombe zielt voraus)
        if (f.moves.length > 1 && !f.duo) { this.pickMove(f); for (const m of f.moves) if (m.def.arch === 'hand' && t >= m.next) this.giveHand(f, m); }
        if (t >= f.next && t - f.enterT > 0.5 && !(f.liftUntil > t) && !(f.splitUntil > t) && !(f.st.stun > t) && !(f.st.sleep > t) && !(f.st.fear && f.st.fear.until > t) && !(f.busyUntil > t) && f.tgt && f.tgt.alive && !f.tgt.sh && (f.def.arch === 'mirror' || dist(f.tgt, f) <= f.trig * (this.env ? this.env.rng(f) : 1) && (!this.env || this.env.reach(f, f.tgt)))) { /* Spiegelblase: kommt auf den Anwender selbst, egal wie weit der Gegner weg ist */ this.attack(f); if (f.duo) { if (!f.keepMove) this.rollMove(f); } else if (f.cur) f.cur.next = f.next; }
      }
      for (const a of this.slots) if (a && a.drag) this.dragAlong(a);
      if (this.env) this.env.step(dt);
      if (this.dolls.length) this.updateDolls();
      this.updateZones(dt); if (this.slots.some(f => f && f.alive && (f.mag || f.mir))) this.bendProj(); if (this.shots.length) this.updateShots(dt);
      for (let i = this.judg.length - 1; i >= 0; i--) { // Urteilskraft: Lichter fallen, auch wenn Arceus inzwischen besiegt ist
        const j = this.judg[i], d = j.def;
        while (j.at.length && j.at[0] <= t) { j.at.shift(); const [x, y] = this.randomSpot(4); this.events.push({ e: 'drop', def: d, k: j.k, drop: 'judge', x, y, t0: t, t1: t + d.fall }); this.pending.push({ sub: true, at: t + d.fall, a: j.a, def: d, x, y }); }
        if (!j.at.length) this.judg.splice(i, 1);
      }
      if (this.neu.length || this.schub) this.updateNeu(dt);
      if (this.bonds.length) this.updateBonds();
      if (this.rings.length) this.updateRings();
      if (this.booms.length) this.updateBooms();
      for (let i = this.rocks.length - 1; i >= 0; i--) if (this.rocks[i].until <= t) { const o = this.rocks.splice(i, 1)[0]; if (!o.obst) this.events.push({ e: 'crumble', x: o.x, y: o.y, kind: o.kind, t }); }
      for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].at <= t) { const p = this.pending.splice(i, 1)[0]; this.resolve(p); }
      if (this.king) for (let i = 0; i < this.slots.length; i++) if (this.slots[i] && this.slots[i].toQueue) { if (this.slots[i].alive) this.kingOut(i); else this.slots[i].toQueue = false; }
      for (let i = this.refill.length - 1; i >= 0; i--) if (this.refill[i].at <= t) { const r = this.refill.splice(i, 1)[0]; if (r.pair) this.enterPair(); else this.enter(r.slot); }
      if (this.teams) this.zaehlFx();
      for (const f of this.slots) if (f && f.item === 'boots' && f.st.slow) f.st.slow = 0; // Turbotreter: auch die Arena (Flut, Beben, Sporen) verlangsamt nicht
      const one = this.tag ? new Set(this.alive().map(f => f.team)).size <= 1 : this.alive().length <= 1; // nur noch einer (oder ein Paar) im Ring
      if (one) for (const f of this.alive()) if ((f.mag || f.ctr) && !this.queue.length && !this.refill.length) { f.mag = f.ctr = null; f.holdUntil = 0; this.pending = this.pending.filter(p => !p.magEnd && !p.ctrEnd); } // niemand mehr da: nicht weiter warten
      if (this.gast) this.gast.step(); // Raikou, Entei oder Suicune platzt herein (trio.js)
      if (this.streit) this.streit.step(); // Groudon gegen Kyogre (urzeit.js)
      if (this.lati) this.lati.step(); // Latias oder Latios schaut zu und fliegt über die Map (lati.js)
      const teamEnd = this.streit ? !!this.streit.ende : this.teams && new Set([...this.alive(), ...this.queue].filter(f => !f.wild).map(f => f.team)).size <= 1;
      if (this.teams && this.limit && !teamEnd && !this.streit && this.zeit >= this.limit) this.timeUp = this.standing();
      if ((teamEnd || this.timeUp) && this.gast && this.gast.halt()) return; // erst flieht der wilde Gast
      if (teamEnd || this.timeUp || (!this.teams && !this.queue.length && !this.refill.length && !this.pending.length && one)) {
        const w = this.alive()[0] || this.ko[this.ko.length - 1];
        if (this.teams) { this.winTeam = this.streit ? this.streit.ende : this.timeUp ? this.timeUp.win : this.alive()[0] ? this.alive()[0].team : 'e'; this.pending.length = 0; this.refill.length = 0; }
        for (const f of this.alive()) if (f.sh) this.surface(f);
        for (const f of [...this.alive(), ...this.ko]) f.ringTime = this.ringT(f); // Zeit im Ring ab Betreten
        this.ranking = [w, ...this.ko.filter(f => f !== w).reverse()];
        if (this.teams && this.ffa) this.ranking = [...this.alive(), ...this.ko.slice().reverse()]; // Teamturnier: alle, die noch stehen, zählen mit
        if (this.tag) { // Paare nach dem Zeitpunkt, an dem der letzte Partner fiel
          const end = L => L[0].team === w.team ? Infinity : Math.max(...L.map(f => f.koT)); this.pairRank = this.pairs.slice().sort((a, b) => end(b) - end(a));
          this.ranking = this.pairRank.flatMap(L => L.slice().sort((a, b) => b.alive - a.alive || b.koT - a.koT));
        }
        this.lost = AR.lostKeys(this); if (this.turm) this.turmEnde = this.turm.stand(); /* vor dem Aufräumen merken, sonst gälte alles als zerstört */ this.zones.length = 0; this.rocks.length = 0; this.bonds.length = 0; this.rings.length = 0; this.booms.length = 0; this.dolls.length = 0; this.neu.length = 0;
        this.done = true; this.events.push({ e: 'end', winner: w, t });
      }
    }
    // Zeit um: mehr Pokémon gewinnt, bei Gleichstand mehr KP zusammen (ganz gleich: der Spieler)
    standing() {
      const q = tm => { const L = this.alive().filter(f => !f.wild && (f.team === 'p') === tm); return { n: L.length, hp: Math.round(L.reduce((s, f) => s + Math.max(0, f.hp), 0)) }; }, p = q(true), e = q(false);
      return { p, e, win: p.n !== e.n ? (p.n > e.n ? 'p' : 'e') : p.hp >= e.hp ? 'p' : 'e' };
    }
    // Magnetsalve und Spiegelblase: Felder, die gegnerische Schüsse umlenken oder abprallen lassen
    fields(a, kind) { const t = this.t; return this.slots.filter(f => f && f.alive && !f.sh && this.isFoe(a, f) && f[kind] && f[kind].until > t); }
    // Etwas prallt an Spiegelblase oder Eisenfestung ab
    mirHit(f, x, y) { const m = f.mir, t = this.t; if (m) m.hitT = t; this.events.push({ e: 'mirHit', f, x, y, t, fort: !!(m && m.n) }); }
    outside(f, x, y) { return !!f.mir.n || ell(x, y, f.x, f.y) > f.mir.r; } // Spiegelblase: nur, was von außen kommt; Festung: auch aus nächster Nähe
    // Abprallen am echten Winkel (in Bodenkoordinaten, die Fläche ist gestaucht); null, wenn der Schuss nicht hineinfliegt
    bounceDir(m, x, y, ux, uy) {
      let nx = x - m.x, ny = (y - m.y) / 0.75; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const vx = ux, vy = uy / 0.75, dot = vx * nx + vy * ny; if (dot >= 0) return null;
      const rx = vx - 2 * dot * nx, ry = (vy - 2 * dot * ny) * 0.75, l = Math.hypot(rx, ry) || 1; return [rx / l, ry / l];
    }
    // Einfache Geschosse unterwegs: erreichen sie ein Feld, werden sie zur frei fliegenden Kugel (umgelenkt oder abgeprallt)
    bendProj() {
      const t = this.t;
      for (let i = this.pending.length - 1; i >= 0; i--) {
        const p = this.pending[i], d = p.def; if (!d || d.arch !== 'proj' || p.t0 == null || t < p.t0 || !p.a.alive) continue;
        const mags = this.fields(p.a, 'mag'), mirs = this.fields(p.a, 'mir'); if (!mags.length && !mirs.length) continue;
        const q = Math.min(1, (t - p.t0) / (p.at - p.t0 || 1)), x = p.ax + (p.x - p.ax) * q, y = p.ay + (p.y - p.ay) * q;
        const l = Math.hypot(p.x - p.ax, p.y - p.ay) || 1, s = { free: true, a: p.a, def: d, k: d.k || p.k, x, y, ox: p.ax, oy: p.ay, ux: (p.x - p.ax) / l, uy: (p.y - p.ay) / l, t0: t, dmg: p.a.dmg * (d.mult ?? 1), sp: d.pspeed || PSPEED[d.k || p.k] || 150, left: 260 };
        const m = mirs.find(f => ell(x, y, f.x, f.y) <= f.mir.r && this.outside(f, p.ax, p.ay)), dir = m && this.bounceDir(m, x, y, s.ux, s.uy);
        const g = !dir && mags.find(f => ell(x, y, f.x, f.y) <= f.mag.r);
        if (!dir && !g) continue;
        this.pending.splice(i, 1); this.events.push({ e: 'shotCut', c: p.c });
        if (dir) this.bounced(s, m, dir);
        this.shots.push(s);
      }
    }
    // Poképuppe: steht zwischen Träger und nächstem Gegner, übernimmt den nächsten Angriff auf ihn (der ganze Einsatz, auch Flächen und Nahkampf) und fängt DOLL_T s lang alle gegnerischen Projektile ab (Geschosse, Kugeln, Strahlen, Blitze). Niemand stößt an ihr an
    putDoll(f) {
      const t = this.t; if (f.sh || f.hole || f.hop || f.liftUntil > t || f.flyUntil > t) return; // nicht im Boden oder in der Luft
      const g = this.foesOf(f).sort((p, q) => dist(p, f) - dist(q, f))[0], l = g ? dist(g, f) || 1 : 1, ux = g ? (g.x - f.x) / l : 1, uy = g ? (g.y - f.y) / l : 0; let x = f.x, y = f.y; const gap = g ? Math.min(DOLL_GAP, l * 0.6) : DOLL_GAP; // steht der Gegner dicht davor: dazwischen, nicht hinter ihm
      for (const k of [1, 0.6, 0.3]) { const X = f.x + ux * gap * k, Y = f.y + uy * gap * k; if (inShape(this.arena.feet, X, Y) && (!this.env || this.env.open(f, X, Y))) { x = X; y = Y; break; } }
      f.dolled = true; const D = { f, x, y, r: DOLL_R, t0: t, until: t + DOLL_T, took: null }; this.dolls.push(D); this.events.push({ e: 'doll', f, x, y, t });
    }
    updateDolls() {
      const t = this.t;
      for (let i = this.dolls.length - 1; i >= 0; i--) if (this.dolls[i].until <= t) { const D = this.dolls.splice(i, 1)[0]; this.events.push({ e: 'dollEnd', x: D.x, y: D.y, t }); }
      if (this.dolls.length) for (let i = this.pending.length - 1; i >= 0; i--) { // einfache Geschosse unterwegs
        const p = this.pending[i], d = p.def; if (!d || d.arch !== 'proj' || p.t0 == null || t < p.t0) continue;
        const q = Math.min(1, (t - p.t0) / (p.at - p.t0 || 1)), D = this.dollAt(p.a, p.ax + (p.x - p.ax) * q, p.ay + (p.y - p.ay) * q); if (!D) continue;
        this.pending.splice(i, 1); this.events.push({ e: 'shotCut', c: p.c }); this.dollHit(D);
      }
    }
    dollAt(a, x, y, pad = 0) { const t = this.t; return this.dolls.find(D => D.until > t && this.isFoe(a, D.f) && ell(x, y, D.x, D.y) <= D.r + pad); }
    dollOn(a, x, y, x2, y2, w = 0) { // erste gegnerische Puppe auf der Strecke: { D, q = Weg bis zu ihr }
      const L = Math.hypot(x2 - x, y2 - y) || 1, ux = (x2 - x) / L, uy = (y2 - y) / L; let b = null;
      for (const D of this.dolls) { if (!(D.until > this.t) || !this.isFoe(a, D.f)) continue; const rx = D.x - x, ry = D.y - y, q = rx * ux + ry * uy; if (q > 0 && q < L && Math.abs(rx * uy - ry * ux) < D.r + w && (!b || q < b.q)) b = { D, q }; }
      return b;
    }
    dollHit(D, take) { D.hitT = this.t; this.events.push({ e: 'dollHit', D, x: D.x, y: D.y, take: !!take, t: this.t }); }
    // Übernimmt die Puppe von b diesen Angriff? Weitere Treffer desselben Einsatzes gehören dazu
    dollTakes(a, b) {
      const D = this.dolls.find(D => D.f === b && D.until > this.t); if (!D) return false;
      if (D.took ? D.took.a !== a || D.took.n !== a.castN : false) return false;
      if (!D.took) { D.took = { a, n: a.castN }; this.dollHit(D, true); }
      b.dollT = this.t; return true;
    }
    spared(f) { return f.dollT === this.t; } // eben hat die Puppe den Treffer übernommen: auch Rückstoß und Zustände kommen nicht an
    // Schuss prallt ab: gehört jetzt m, macht weniger Schaden, höchstens 3-mal (Spiegelblase: bounceMax)
    canBounce(f, n) { return (n || 0) < (f.mir.d.bounceMax || 3); }
    bounced(s, m, dir, part = m.mir.d.bounce) { // part: so viel Schaden trägt der Schuss danach, ein Aufschlag über 100 % gilt je Schuss nur einmal
      if (part > 1) { if (s.up) part = 1; s.up = true; }
      s.base = s.base != null ? s.base : s.a.dmg; s.mul = (s.mul || 1) * part; if (s.free) s.dmg *= part;
      s.a = m; [s.ux, s.uy] = dir; s.ox = s.x; s.oy = s.y; if (typeof s.n === 'string') s.abN = (s.abN || 0) + 1; else s.n = (s.n || 0) + 1; s.hit = new Set(); s.on = new Map(); /* n ist bei den neuen Attacken ihr Name (neue-attacken.js) */ s.left = Math.max(s.left || 0, 60);
      if (m.parryP && !(m.mir && m.mir.until > this.t)) this.parried(m); else this.mirHit(m, s.x, s.y);
    }
    // Top 4 Poppy: Projektile (Geschosse, Kugeln, Strahlen, Kettenblitz) prallen mit der Chance f.parryP ab und fliegen mit vollem Schaden zurück. Je Projektil und Ziel wird einmal gewürfelt
    parry(f, p) { if (!f.parryP || !f.alive || f.sh) return false; const L = p.par = p.par || new Set(); if (L.has(f)) return false; L.add(f); return this.rnd() < f.parryP; }
    backTo(x, y, a) { const dx = a.x - x, dy = a.y - y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; } // zurück zum Absender
    parried(f) { this.events.push({ e: 'deflect', f, t: this.t, x: f.x, y: f.y }); }
    parryShot(s, d) {
      if ((s.abN || s.n) >= 3) return; const R = s.free ? 10 : d.spear || d.pierce ? d.r : d.touch || Math.max(12, (s.ball || 0) * 0.8 + 5);
      const f = this.foesOf(s.a).find(f => f.parryP && !(s.hit && s.hit.has(f)) && ell(f.x, f.y, s.x, s.y) <= R && this.parry(f, s)); if (!f) return;
      this.bounced(s, f, this.backTo(s.x, s.y, s.a), 1);
    }
    bendShot(s, q) {
      const m = this.fields(s.a, 'mir').find(f => this.canBounce(f, s.n) && ell(s.x, s.y, f.x, f.y) <= f.mir.r && this.outside(f, s.ox ?? s.x, s.oy ?? s.y));
      if (m) { const dir = this.bounceDir(m, s.x, s.y, s.ux, s.uy); if (dir) { this.bounced(s, m, dir); return; } }
      const g = this.fields(s.a, 'mag').filter(f => !(s.hit && s.hit.has(f)) && ell(s.x, s.y, f.x, f.y) <= f.mag.r).sort((a, b) => dist(a, s) - dist(b, s))[0];
      if (g) { const dx = g.x - s.x, dy = g.y - s.y, l = Math.hypot(dx, dy) || 1, w = Math.min(1, q * (0.05 + 1.6 / Math.max(4, l))), ux = s.ux * (1 - w) + dx / l * w, uy = s.uy * (1 - w) + dy / l * w, n = Math.hypot(ux, uy) || 1; s.ux = ux / n; s.uy = uy / n; }
    }
    // Strahl: erstes Feld auf dem Weg. Ergebnis: Strecke bis dorthin und wie es weitergeht
    beamField(p, d, len) {
      if (d.flood || d.ride) return null; const lim = p.bent >= 3; // ab dem 3. Mal lenkt nur noch die Spiegelblase um
      const entry = (f, r) => { const X = p.ax - f.x, Y = (p.ay - f.y) / 0.75, vx = p.ux, vy = p.uy / 0.75, A = vx * vx + vy * vy, B = X * vx + Y * vy, C = X * X + Y * Y - r * r, D = B * B - A * C; if (D < 0) return null; const q = (-B - Math.sqrt(D)) / A; return C <= 0 ? -1 : q > 0 ? q : null; };
      let best = null;
      for (const f of this.fields(p.a, 'mir')) { if (!this.canBounce(f, p.bent)) continue; let q = entry(f, f.mir.r); if (q === -1 && f.mir.n && this.bounceDir(f, p.ax, p.ay, p.ux, p.uy)) q = Math.min(4, len * 0.5); if (q != null && q >= 0 && q < len && (!best || q < best.q)) best = { q, f, mir: true }; }
      if (!lim) for (const f of this.foesOf(p.a)) if (f.parryP) { const rx = f.x - p.ax, ry = f.y - p.ay, al = rx * p.ux + ry * p.uy, q = Math.max(0, al - 8); if (al > 0 && al < len && Math.abs(rx * p.uy - ry * p.ux) <= d.w && !(p.skip && p.skip.has(f)) && (!best || q < best.q) && this.parry(f, p)) best = { q, f, mir: true, par: true }; }
      if (!p.mag && !lim) for (const f of this.fields(p.a, 'mag')) {
        const rx = f.x - p.ax, ry = f.y - p.ay, al = rx * p.ux + ry * p.uy; if (al > 0 && al < len && Math.abs(rx * p.uy - ry * p.ux) <= d.w) continue; // trifft ihn ohnehin
        let q = entry(f, f.mag.r); if (q === -1) q = Math.min(12, len * 0.3); if (q != null && q < len && (!best || q < best.q)) best = { q, f };
      }
      return best;
    }
    // Magnetsalve loslassen
    magFire(a, d) {
      const m = a.mag, t = this.t; a.mag = null; if (!m) return;
      const foes = this.foesOf(a); if (!foes.length) return;
      // Dreifachsalve: je eine Kugel auf die stärksten Angreifer, sonst auf die nächsten Gegner
      const by = f => m.by.get(f) || 0, goals = foes.sort((x, y) => by(y) - by(x) || dist(x, a) - dist(y, a)).slice(0, d.balls);
      const got = m.dmg * d.share, st = MAG_STEP(got, a.maxHp), at = q => q[0] + (q[1] - q[0]) * st / 9; a.lungeT = t; a.lungeX = Math.sign(goals[0].x - a.x); a.lungeY = 0;
      for (const g of goals) { const l = Math.hypot(g.x - a.x, g.y - a.y) || 1; this.shots.push({ ball: at(d.ball), boom: at(d.boom), step: st, total: a.dmg * d.mult + got, a, def: d, k: d.k, x: a.x, y: a.y, ox: a.x, oy: a.y, ux: (g.x - a.x) / l, uy: (g.y - a.y) / l, t0: t }); }
      this.events.push({ e: 'magFire', f: a, r: at(d.ball), t });
    }
    // Spiegelblase platzt am Ende der Zeit
    mirPop(f) {
      const m = f.mir; f.mir = null; this.events.push({ e: 'mirPop', x: f.x, y: f.y, r: m.r, t: this.t });
      for (const g of this.foesOf(f)) if (ell(g.x, g.y, f.x, f.y) <= m.r + 8) { this.hitUnit(f, g, f.dmg * m.d.mult, m.d, { fx: 0.5, small: true, area: true }); const l = Math.hypot(g.x - f.x, g.y - f.y) || 1; this.knock(g, (g.x - f.x) / l, (g.y - f.y) / l, m.d.knock, f); }
    }
    // Fliegende Kugeln: weiter, bis sie etwas berühren oder die Arena verlassen
    updateShots(dt) {
      const V = this.arena.view || { x: 0, y: 0, w: W, h: H };
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i], d = s.def, sp = s.sp || d.speed, n = Math.max(1, Math.ceil(sp * dt / 5)), q = sp * dt / n; let hit = false, gone = false, doll = null;
        if (s.ox == null) { s.ox = s.x; s.oy = s.y; }
        for (let j = 0; j < n && !hit; j++) {
          s.x += s.ux * q; s.y += s.uy * q; this.bendShot(s, q); this.parryShot(s, d);
          if (this.dolls.length && (doll = this.dollAt(s.a, s.x, s.y, s.free ? 0 : 2))) break; // Poképuppe schluckt die Kugel ganz
          if (s.free) { // umgelenktes oder abgepralltes Geschoss: trifft den ersten Gegner
            const o = this.rocks.find(o => o.until > this.t && !o.low && (o.kind === 'turm' ? this.hitP = this.turm.imWeg(s.x, s.y, s.uy) : Math.hypot(o.x - s.x, (o.y - s.y) / 0.75) <= o.r + 2)), f = this.foesOf(s.a).find(f => ell(f.x, f.y, s.x, s.y) <= 10 + (d.fat || 0)); s.left -= q;
            if (f) { const hd = this.hitUnit(s.a, f, s.dmg, d, { fx: 1 }), t = this.t; if (d.stun && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); if (!this.flung(f)) f.kb = null; f.dash = null; } }
            else if (o) this.hitObst(o, s.dmg, s.a, s.k);
            if (f || o || s.left <= 0) { gone = true; break; } continue;
          }
          if (d.spear) { this.spearMove(s, d, q); if (s.left <= 0) break; continue; }
          if (d.pierce) { this.pierceHits(s, d); continue; }
          hit = this.foesOf(s.a).some(f => ell(f.x, f.y, s.x, s.y) <= (d.touch || Math.max(12, (s.ball || 0) * 0.8 + 5))) || this.rocks.some(o => o.until > this.t && !o.low && (o.kind === 'turm' ? s.wand = this.turm.imWeg(s.x, s.y, s.uy) : Math.hypot(o.x - s.x, (o.y - s.y) / 0.75) <= o.r + 4));
        }
        if (doll) { this.dollHit(doll); this.shots.splice(i, 1); continue; }
        const R = s.boom || d.r, mul = (s.total != null ? s.total / s.a.dmg : d.mult * (s.base != null ? s.base / s.a.dmg : 1)) * (s.mul || 1); // abgeprallt: Schaden des ursprünglichen Schützen
        if (hit) {
          if (s.ball) { const f = this.foesOf(s.a).filter(f => ell(f.x, f.y, s.x, s.y) <= Math.max(12, s.ball * 0.8 + 5)).sort((f, g) => ell(f.x, f.y, s.x, s.y) - ell(g.x, g.y, s.x, s.y))[0]; if (f) { s.x = f.x; s.y = f.y; } } // Magnetsalve: explodiert um das getroffene Pokémon herum
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: s.k, x: s.x, y: s.y, r: R, t: this.t, shake: d.shake, big: true });
          if (s.wand) { this.hitP = s.wand; this.hitObst(this.turm.fels, s.a.dmg * mul, s.a, s.k); this.wandT = this.t; } this.area(s.a, s.x, s.y, R, mul, d.knock, d); this.wandT = -1;
        } else if (d.spear) { if (s.left > 0) continue; this.spearPop(s, d); }
        else if (!gone && s.x > V.x - 20 && s.x < V.x + V.w + 20 && s.y > V.y - 20 && s.y < V.y + V.h + 30) continue;
        this.shots.splice(i, 1);
      }
    }
    // Eisspeer: trifft jeden im Weg einmal und zieht ihn mit bis zum Ende des Flugs (nie über den Rand); wer hängen bleibt, wird losgelassen
    spearMove(s, d, q) {
      const t = this.t; s.on = s.on || new Map(); s.hit = s.hit || new Set(); s.left -= q; s.way = (s.way || 0) + q;
      if (s.way > 12 && !inShape(this.arena.feet, s.x, s.y)) s.left = 0; // am Arenarand ist Schluss: er platzt dort
      if (this.env && (s.tq = (s.tq || 0) + q) >= 16) { s.tq = 0; this.env.touch(s.k, s.x, s.y, d.r, s.a, d); }
      for (const o of [...this.rocks]) if (!s.hit.has(o) && o.hp > 0 && Math.hypot(o.x - s.x, (o.y - s.y) / 0.75) <= o.r + 5) { s.hit.add(o); this.hitObst(o, s.a.dmg * d.mult, s.a, s.k); }
      for (const f of this.foesOf(s.a)) {
        if (s.hit.has(f) || ell(f.x, f.y, s.x, s.y) > d.r) continue;
        s.hit.add(f); this.events.push({ e: 'spearHit', x: f.x, y: f.y, t });
        const hd = this.hitUnit(s.a, f, (s.base ?? s.a.dmg) * d.mult * (s.mul || 1), d, { fx: 1 });
        if (hd > 0 && f.alive && !unmoved(f) && !this.magOn(f) && !(f.floatUntil > t)) s.on.set(f, Math.max(-7, Math.min(7, (f.x - s.x) * s.uy - (f.y - s.y) * s.ux)));
      }
      for (const [f, off] of s.on) {
        if (!f.alive || f.sh || f.floatUntil > t) { s.on.delete(f); continue; }
        const ox = f.x, oy = f.y; f.kb = null; f.dash = null; f.st.root = Math.max(f.st.root || 0, t + 0.1);
        f.x = s.x + s.ux * 4 + s.uy * off; f.y = s.y + s.uy * 4 - s.ux * off; this.clamp(f); if (this.env) this.env.walls(f, ox, oy);
        if (Math.hypot(f.x - s.x, f.y - s.y) > 18) s.on.delete(f); // Rand oder Mauer
      }
    }
    // Eisspeer platzt am Ende des Flugs: trifft alle, die noch an ihm hängen, und jeden im Radius
    spearPop(s, d) {
      this.events.push({ e: 'spearEnd', x: s.x, y: s.y, r: d.pop.r, t: this.t }); if (this.env) this.env.touch(s.k, s.x, s.y, d.pop.r, s.a, d);
      const m = d.pop.mult * (s.mul || 1), B = s.base ?? s.a.dmg;
      for (const o of [...this.rocks]) if (o.hp > 0 && Math.hypot(o.x - s.x, (o.y - s.y) / 0.75) <= o.r + d.pop.r) this.hitObst(o, B * m, s.a, s.k);
      for (const f of this.foesOf(s.a)) if ((s.on && s.on.has(f)) || ell(f.x, f.y, s.x, s.y) <= d.pop.r) this.hitUnit(s.a, f, B * m, d, { fx: 0.5, area: true });
    }
    trigOf(d, k) { return d.arenaR ? d.arenaR * this.arenaWidth() : trigOf(d, k); }
    arenaWidth() { const e = this.arena.feet; if (e.e) return e.e[2] * 2; const x = e.p.map(q => q[0]); return Math.max(...x) - Math.min(...x); }
    // Spukball: trifft jeden Gegner im Weg genau einmal und betäubt ihn
    pierceHits(s, d) {
      const t = this.t; s.hit = s.hit || new Set();
      for (const f of this.foesOf(s.a)) {
        if (!f.alive || s.hit.has(f) || ell(f.x, f.y, s.x, s.y) > d.r) continue;
        s.hit.add(f); this.events.push({ e: 'strike', def: d, vis: d.vis, k: s.k, x: f.x, y: f.y, r: d.r, t, small: true });
        const hd = this.hitUnit(s.a, f, (s.base ?? s.a.dmg) * d.mult * (s.mul || 1), d, { fx: 1 });
        if (hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); if (!this.flung(f)) f.kb = null; f.dash = null; }
        if (this.env) this.env.touch(s.k, f.x, f.y, d.r, s.a, d);
      }
    }
    // Schattenfesseln: 3 Punkte mit Abstand; nach der Wartezeit verbinden Strahlen sie zum Dreieck. Läuft weiter, auch wenn der Anwender besiegt ist
    bondSpots(gap) {
      let best = null, bd = -1;
      for (let i = 0; i < 600 && bd < gap; i++) { const P = [this.randomSpot(6), this.randomSpot(6), this.randomSpot(6)], m = Math.min(...[0, 1, 2].map(j => Math.hypot(P[j][0] - P[(j + 1) % 3][0], P[j][1] - P[(j + 1) % 3][1]))); if (m > bd) { bd = m; best = P; } }
      return best;
    }
    // Feenringe: je Gegner ein Ring, am liebsten einer ohne Ring; das Ziel des Angriffs zuerst
    throwRings(a, b, d) {
      const t = this.t, has = f => this.rings.some(q => q.f === f) ? 1 : 0, l = this.foesOf(a).filter(f => !f.sh && !this.magOn(f) && (f === b || dist(f, a) <= d.range * (this.env ? this.env.rng(a) : 1) * 1.15));
      l.sort((f, g) => has(f) - has(g) || (g === b) - (f === b) || dist(f, a) - dist(g, a));
      l.slice(0, d.cnt).forEach((f, i) => this.rings.push({ a, f, def: d, k: d.k || a.k, i, t0: t, x0: a.x, y0: a.y, land: t + 0.25 + dist(a, f) / d.fly, n: 0 }));
      return l.length;
    }
    updateRings() {
      const t = this.t;
      for (const q of [...this.rings]) {
        const { a, f, def: d } = q, off = () => { const i = this.rings.indexOf(q); if (i >= 0) this.rings.splice(i, 1); };
        if (!f.alive) { off(); continue; }
        if (t < q.land || f.sh) continue;
        if (!q.on) { // legt sich um das Ziel; Projektilschild oder Ausweichen wehren den Ring ab
          if (this.env) this.env.touch(q.k, f.x, f.y, 6, a, d);
          const hd = this.hitUnit(a, f, a.dmg * d.mult / d.ticks, d, { fx: 1, small: true, quiet: true, land: true, tick: true });
          if (!(hd > 0) || !f.alive) { off(); continue; }
          q.on = t; q.n = 1; q.until = t + d.dur; q.next = t + d.dur / d.ticks; this.events.push({ e: 'ringOn', f, t }); continue;
        }
        if (t >= q.until - 1e-6) { off(); this.events.push({ e: 'ringPop', f, x: f.x, y: f.y, t }); this.hitUnit(a, f, a.dmg * d.pop, d, { fx: 1 }); continue; }
        if (q.n < d.ticks && t >= q.next) { q.n++; q.next += d.dur / d.ticks; this.hitUnit(a, f, a.dmg * d.mult / d.ticks, d, { fx: 0, small: true, quiet: true, tick: true }); }
      }
    }
    // Der Träger greift an: alle Ringe um ihn lösen sich auf, der Schaden dieses Einsatzes sinkt (nur einmal)
    breakRings(a) {
      const l = this.rings.filter(q => q.f === a && q.on); if (!l.length) return 0;
      this.rings = this.rings.filter(q => !l.includes(q)); this.events.push({ e: 'ringBreak', f: a, x: a.x, y: a.y, t: this.t }); return l[0].def.cut;
    }
    updateBonds() {
      const t = this.t;
      for (let i = this.bonds.length - 1; i >= 0; i--) {
        const q = this.bonds[i], d = q.def, a = q.a; this.flaeche = q;
        if (t >= q.t1 && !q.lit) { q.lit = true; for (const [x, y] of q.pts) this.events.push({ e: 'strike', def: d, vis: d.vis, k: q.k, x, y, r: 16, t, shake: 0.5 }); }
        if (q.n > 0 && t >= q.next) {
          q.next += d.tick; q.n--; const met = new Set();
          for (let j = 0; j < 3; j++) {
            const [x, y] = q.pts[j], [X, Y] = q.pts[(j + 1) % 3], L = Math.hypot(X - x, Y - y) || 1, ux = (X - x) / L, uy = (Y - y) / L;
            const inn = (o, m = 0) => { const rx = o.x - x, ry = o.y - y, al = rx * ux + ry * uy; return al >= -6 && al <= L + 6 && Math.abs(rx * uy - ry * ux) <= d.w + m; };
            if (this.env) for (let k = 8; k <= L; k += 20) this.env.touch(d.k || q.k, x + ux * k, y + uy * k, d.w, a, d);
            for (const o of [...this.rocks]) if (o.hp > 0 && inn(o, o.r)) this.hitObst(o, a.dmg * d.mult, a, d.k || q.k);
            for (const f of this.foesOf(a)) if (inn(f)) { met.add(f);
              const hd = this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.5, small: true, tick: true });
              if (d.stun && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); if (!this.flung(f)) f.kb = null; f.dash = null; } // jeder Treffer betäubt
            }
          }
          // Feld im Dreieck: schwächer, ohne Betäubung, trifft nur, wen gerade kein Strahl trifft
          const [A, B, C] = q.pts, sd = (P, Q, o) => (Q[0] - P[0]) * (o.y - P[1]) - (Q[1] - P[1]) * (o.x - P[0]), inside = o => { const u = sd(A, B, o), v = sd(B, C, o), w = sd(C, A, o); return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0); };
          if (d.field) for (const f of this.foesOf(a)) if (!met.has(f) && inside(f)) this.hitUnit(a, f, a.dmg * d.field, d, { fx: 0.5, small: true, area: true, tick: true });
          this.events.push({ e: 'bondTick', t });
        }
        if (t > q.until) this.bonds.splice(i, 1);
      }
      this.flaeche = null;
    }
    // Überschallknall: jeder Ring startet beim Anwender und trifft jeden Gegner einmal, sobald er ihn erreicht
    updateBooms() {
      const t = this.t;
      for (let i = this.booms.length - 1; i >= 0; i--) {
        const w = this.booms[i], d = w.def, a = w.a; if (t < w.t0) continue;
        if (!w.on) { if (!a.alive || a.sh) { this.booms.splice(i, 1); continue; } w.on = true; w.x = a.x; w.y = a.y; this.events.push({ e: 'boomWave', w, t }); if (this.env) this.env.touch(w.k, w.x, w.y, w.r * 0.8, a, d); }
        const R = w.r * Math.min(1, (t - w.t0) / d.grow);
        for (const o of [...this.rocks]) if (o.hp > 0 && !w.hit.has(o) && ell(o.x, o.y, w.x, w.y) <= R + o.r) { w.hit.add(o); this.hitObst(o, a.dmg * d.mult, a, w.k); }
        for (const f of this.foesOf(a)) if (!w.hit.has(f) && ell(f.x, f.y, w.x, w.y) <= R) {
          w.hit.add(f); this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.5, small: !w.last, area: true });
          if (w.last && f.alive) { const l = Math.hypot(f.x - w.x, f.y - w.y) || 1; this.knock(f, (f.x - w.x) / l, (f.y - w.y) / l, d.knock, a); }
        }
        if (t > w.t0 + d.grow + 0.2) this.booms.splice(i, 1);
      }
    }
    // Finsternis: liegt dieses Pokémon in der dunklen Fläche? (nicht stapelbar)
    gloomAt(f) { return f.ck === 'dark' || f.ck2 === 'dark' ? this.zones.find(z => z.def.gloom && z.until >= this.t && ell(f.x, f.y, z.x, z.y) <= z.r) : null; }
    // Glücksduft: steht dieses Pokémon in einer Duftwolke des eigenen Teams? (nicht stapelbar)
    luckAt(f) { let q = 0; for (const z of this.zones) if (z.def.luck > q && z.until >= this.t && (z.a === f || (this.sides && z.a.team === f.team)) && ell(f.x, f.y, z.x, z.y) <= z.r) q = z.def.luck; return q + (f.st.star && f.st.star.until > this.t ? f.st.star.p : 0); }
    // Sternenregen: eigene Pokémon, die während des Regens im Gebiet stehen, haben danach starDur s lang mehr Volltrefferchance (stapelt nicht)
    starlight(a, d, x, y) { for (const f of this.alive()) if ((f === a || (this.sides && f.team === a.team)) && ell(f.x, f.y, x, y) <= d.r) { if (!(f.st.star && f.st.star.until > this.t)) this.events.push({ e: 'starUp', f, t: this.t, x: f.x, y: f.y }); f.st.star = { until: this.t + d.starDur, p: d.starLuck }; } }
    // Blizzard: Bahn von Rand zu Rand durch (x, y). Richtung: die meisten Gegner, bei Gleichstand möglichst die Blickrichtung des Anwenders
    laneFor(a, x, y, d) {
      const w = d.w;
      const base = Math.atan2(y - a.y, x - a.x), foes = this.foesOf(a), sh = this.arena.feet; let best = null;
      for (let i = 0; i < 12; i++) {
        const an = base + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 12, ux = Math.cos(an), uy = Math.sin(an), end = m => { let e = 0; for (let q = 4; q <= 260; q += 4) if (inShape(sh, x + ux * q * m, y + uy * q * m)) e = q; return e + 6; };
        const v = foes.filter(f => Math.abs((f.x - x) * uy - (f.y - y) * ux) <= w * 0.8).length - i * 0.01; if (best && v <= best.v) continue;
        const b = end(-1), f = end(1), L = Math.min(b + f, this.arenaWidth() * (d.laneMax || 1)), over = b + f - L; let o = 0, n = -1; // zu lange Bahn: das Stück mit Ziel und den meisten Gegnern
        for (const q of [0, over / 2, over]) { const c = (b >= q && b <= q + L ? 1 : 0) + foes.filter(g => { const e = (g.x - x) * ux + (g.y - y) * uy + b; return e >= q && e <= q + L && Math.abs((g.x - x) * uy - (g.y - y) * ux) <= w * 0.8; }).length; if (c > n) { n = c; o = q; } }
        best = { v, x: x + ux * (o - b), y: y + uy * (o - b), ux, uy, L };
      }
      return best;
    }
    // von wo bis wo der Schnee gerade weht: vorn läuft er in lane Sekunden durch, am Ende zieht der Rest hinterher
    laneSpan(z) { const T = z.def.lane, L = z.lane.L; return [L * Math.max(0, 1 - (z.until - this.t) / (T * 0.7)), L * Math.min(1, (this.t - z.t0) / T)]; }
    inLane(z, f) { const l = z.lane, rx = f.x - l.x, ry = f.y - l.y, q = rx * l.ux + ry * l.uy, [q0, q1] = this.laneSpan(z); return q >= q0 - 4 && q <= q1 + 4 && Math.abs(rx * l.uy - ry * l.ux) <= z.def.w; }
    updateZones(dt) {
      const t = this.t;
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i], d = z.def, a = z.a; this.flaeche = z;
        if (t > z.until || (z.attach && !a.alive)) { this.zones.splice(i, 1); continue; }
        if (z.attach) { z.x = a.x; z.y = a.y; }
        if (d.grow) z.r = Math.max(3, d.r * Math.min(1, (t - z.t0) / d.grow)); // Finsternis breitet sich vom Mittelpunkt aus
        if (z.vx != null) { // wandernder Wirbel: prallt am Arenarand ab und schlägt eine neue Richtung ein
          const nx = z.x + z.vx * dt, ny = z.y + z.vy * dt;
          if (inShape(this.arena.feet, nx, ny)) { z.x = nx; z.y = ny; }
          else { const [cx, cy] = this.randomSpot(20), l = Math.hypot(cx - z.x, cy - z.y) || 1, sp = d.wander || 14; z.vx = (cx - z.x) / l * sp; z.vy = (cy - z.y) / l * sp; }
        }
        if (z.trap) {
          if (t < z.armT) continue; // erst nach TRAP_ARM scharf
          let f = null, fd = z.r; // löst einmal aus: beim Gegner, der am nächsten an der Mitte steht
          for (const o of this.foesOf(a)) { const q = ell(o.x, o.y, z.x, z.y); if (q <= fd) { f = o; fd = q; } }
          if (!f) continue;
          this.zones.splice(i, 1); this.events.push({ e: 'trap', z, f, t, x: f.x, y: f.y });
          const luck = d.bigP ? this.rnd() : 1;
          if (this.dolls.length && this.dollTakes(a, f)) continue; // Poképuppe
          if (d.mawP && luck < d.mawP) { // Bärenfalle: das Maul steigt aus dem Boden und schnappt nach 0,75 s zu
            f.st.stun = Math.max(f.st.stun || 0, t + 1); f.st.root = Math.max(f.st.root || 0, t + 1); f.kb = null; f.dash = null;
            this.events.push({ e: 'maw', f, x: f.x, y: f.y, t }); this.pending.push({ maw: true, at: t + 0.75, a, b: f, def: d }); continue;
          }
          const big = d.bigP && luck < d.mawP + d.bigP;
          if (d.bigP) this.events.push({ e: 'bearSnap', f, big, x: f.x, y: f.y, t });
          const hd = this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.5, small: !big, fix: big ? f.maxHp * d.big : 0 });
          if (d.root) f.st.root = Math.max(f.st.root || 0, t + d.root);
          if (hd > 0 && f.alive) {
            if (d.stunFor) { f.st.stun = Math.max(f.st.stun || 0, t + d.stunFor); f.st.root = Math.max(f.st.root || 0, t + d.stunFor + (d.rootAfter ? d.root : 0)); if (!this.flung(f)) f.kb = null; f.dash = null; } // Falle betäubt; rootAfter (Dornensaat): Ranken halten danach noch fest
            if (d.floatAfter || d.iceAfter) this.pending.push({ trapThen: f, at: t + fxDur(f, d.stunFor || 0), a, def: d }); // Psychofalle, Eisspitzen: nach der Betäubung
            if (d.toss) this.tossUp(a, f, d, z);
            if (d.burnAlways) this.burnUp(f, a); // Glutfalle: verbrennt immer
            if (d.gifts && !this.magOn(f)) for (let q = 0; q < d.gifts; q++) this.addPoison(a, f); // Giftspitzen
          }
          if (d.trapCdBack && a.alive && (!a.duo || a.lastD === d)) { // ausgelöste Falle: Abklingzeit der Fallen-Attacke wird kürzer (Free for all: nur die Pause nach der Falle selbst)
            const m = a.moves.find(x => x.def === d || (x.def && x.def.n === d.n));
            if (m && !a.duo) { m.next -= d.trapCdBack; if (a.cur === m || a.moves.length === 1) a.next -= d.trapCdBack; } else a.next -= d.trapCdBack;
          }
          if (d.slow) this.slow(a, f, 3);
          if (d.sx) this.skTrap(a, f, d, z);
          continue;
        }
        if (d.move && a.tgt && a.tgt.alive) { const dx = a.tgt.x - z.x, dy = a.tgt.y - z.y, l = Math.hypot(dx, dy) || 1; z.x += dx / l * d.move * dt; z.y += dy / l * d.move * dt; }
        const foes = this.foesOf(a);
        if (d.sx === 'spur') this.skSpur(z); else if (d.spur) { this.skSpurHit(z, foes); continue; } // Flammenspur
        if (d.blades) { this.bladeHits(z, foes); if (!(z.left > 0)) { this.zones.splice(this.zones.indexOf(z), 1); continue; } }
        if (d.pull) for (const f of foes) {
          if (f.elite) continue;
          const dd = ell(f.x, f.y, z.x, z.y); if (dd > z.r * (d.eng ? 1 : 1.5) || dd < 2) continue;
          const ux = (z.x - f.x) / (Math.hypot(z.x - f.x, z.y - f.y) || 1), uy = (z.y - f.y) / (Math.hypot(z.x - f.x, z.y - f.y) || 1);
          const ox = f.x, oy = f.y; f.x += ux * d.pull * dt; f.y += uy * d.pull * dt; if (this.env) this.env.walls(f, ox, oy);
          if (d.pull < 0 && this.offEdge(f)) this.ringOut(f, a); else if (d.pull < 0 && this.swims(f) && (this.swimIn(f), f.swim)) this.clamp(f); else if (!(f.kb && f.kb.until > t)) this.clamp(f);
        }
        if (t >= z.next) {
          z.next += d.tick;
          if (this.env && z.lane) { const l = z.lane, [q0, q1] = this.laneSpan(z); for (let q = q0; q <= q1; q += 18) this.env.touch(d.k || a.k, l.x + l.ux * q, l.y + l.uy * q, d.w * 0.9, a); }
          else if (this.env) this.env.touch(d.k || a.k, z.x, z.y, z.r * 0.8, a);
          if (d.teamHeal) { z.ring = t; for (const f of this.alive()) if ((f === a || (this.sides && f.team === a.team)) && !f.sh && f.hp < f.maxHp && ell(f.x, f.y, z.x, z.y) <= z.r) { this.heal(f, Math.max(1, Math.round(f.maxHp * d.teamHeal)), a); this.events.push({ e: 'allyHeal', a, f, t }); } } // Heilglocke
          const per = d.perTick ? a.dmg * d.mult : a.dmg * d.mult / Math.max(1, d.dur / d.tick), inside = foes.filter(f => z.lane ? this.inLane(z, f) : ell(z.x + (f.x - z.x) / (d.wide || 1), f.y, z.x, z.y) <= z.r);
          if (d.dustOnly) { for (const f of inside) f.dust = t + 0.7; continue; } // Feenstaub bleibt liegen
          if (d.pool) { for (const f of inside) { for (let i = 0; i < (d.gift || 1); i++) this.addPoison(a, f); this.slow(a, f, 1.2); this.events.push({ e: 'poolTick', f, x: f.x, y: f.y, t }); } continue; } // Giftlache: nur Gift
          if (d.blades) continue; // Klingen treffen einzeln (bladeHits)
          if (d.storm) { // Gewittersturm: mehrere Blitze pro Takt, manche gezielt auf Gegner im Feld
            for (let i = 0; i < d.bolts; i++) {
              let px, py;
              if (inside.length && this.rnd() < d.aim) { const f = inside[Math.floor(this.rnd() * inside.length)]; px = f.x + (this.rnd() - 0.5) * 8; py = f.y + (this.rnd() - 0.5) * 6; }
              else { const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * z.r; px = z.x + Math.cos(ang) * rr * (d.wide || 1); py = z.y + Math.sin(ang) * rr * 0.75; }
              this.events.push({ e: 'zstrike', storm: true, z, k: d.k, x: px, y: py, t });
              for (const f of foes) if (ell(f.x, f.y, px, py) <= d.sr && this.hitUnit(a, f, a.dmg * d.bolt, d, { fx: 0.15, small: true, area: true, tick: true }) > 0 && f.alive && !this.magOn(f)) { const u = t + d.boltStun; f.st.stun = Math.max(f.st.stun || 0, u); f.st.root = Math.max(f.st.root || 0, u); } // jeder Blitz betäubt ganz kurz
            }
          } else if (d.strike) { // Gewitter: ein Blitz trifft einen zufälligen Gegner im Feld (oder den Boden)
            const f = inside[Math.floor(this.rnd() * inside.length)];
            const px = f ? f.x : z.x + (this.rnd() - 0.5) * z.r * 1.6, py = f ? f.y : z.y + (this.rnd() - 0.5) * z.r;
            this.events.push({ e: 'zstrike', k: d.k, x: px, y: py, t });
            if (f) this.hitUnit(a, f, per * 2.2, d, { fx: 0.4, small: true, area: true, tick: true });
          } else for (const f of inside) {
            const hd = this.hitUnit(a, f, per, d, { fx: 0.25, small: true, quiet: !d.lash, area: true, tick: true }); if (d.lash) this.events.push({ e: 'lash', x: f.x, y: f.y, t });
            if (d.burnAlways && hd > 0 && f.alive && !this.magOn(f)) this.burnUp(f, a); // Flammenmähne
            if (d.root) f.st.root = Math.max(f.st.root || 0, t + (d.rootT || 0.6));
            if (d.sleep && hd > 0 && !(d.sleepNot && (f.ck === d.sleepNot || f.ck2 === d.sleepNot)) && !(z.slept = z.slept || new Set()).has(f) && this.sleep(f, d.sleep, a)) z.slept.add(f); // Traumnebel, Finsternis: jeden Gegner einmal (sleepNot: dieser Typ schläft nicht ein)
            if (d.charm && hd > 0 && f.alive && !this.magOn(f) && !(z.met = z.met || new Set()).has(f)) { z.met.add(f); if (this.rnd() < d.charm) { f.st.conf = true; this.paralyze(f); } } // Glücksduft
            if (d.iceFirst && hd > 0 && f.alive && !this.magOn(f) && !(z.iced = z.iced || new Set()).has(f)) { // Schneesturm: friert jeden Gegner einmal ein
              z.iced.add(f); const u = t + d.iceFirst, q = f.st; q.stun = Math.max(q.stun || 0, u); q.root = Math.max(q.root || 0, u); q.frost = Math.max(q.frost || 0, u); q.iced = Math.max(q.iced || 0, u); this.iceFrom(f, a); f.dash = null; this.events.push({ e: 'freeze', f, x: f.x, y: f.y, t });
            }
            if (d.slow) this.slow(a, f, 1);
          }
        }
      }
      this.flaeche = null;
    }
    // Klingenwirbel: eine Klinge trifft, wenn sie am Gegner vorbeikommt; macht sie Schaden, ist sie weg
    bladeHits(z, foes) {
      const t = this.t, d = z.def, a = z.a, n = d.blades;
      if (t - z.t0 >= 0.35) for (const f of foes) { // erst alle Klingen zeigen, dann treffen sie
        if (!(z.left > 0) || !a.alive) break;
        if (!f.alive || ell(f.x, f.y, z.x, z.y) > z.r || t - (z.last.get(f) ?? -9) < 0.2 ) continue;
        const ang = Math.atan2((f.y - z.y) / 0.55, f.x - z.x);
        const i = z.on.findIndex((on, j) => { if (!on) return false; const q = bladeAng(t, j, n, d.spin) - ang; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < 0.35; });
        if (i < 0) continue;
        z.last.set(f, t);
        const hit = d.fullEach && !d.vt && this.rnd() < d.full ? { ...d, vt: true, vtc: z.vtc = z.vtc || {} } : d; // Zapfen: jeder würfelt selbst, die Abklingzeit sinkt je Einsatz nur einmal
        if (!(this.hitUnit(a, f, a.dmg * d.mult, hit, { fx: 0.25, small: true }) > 0)) continue; // geblockt oder ausgewichen: Klinge bleibt
        z.on[i] = false; z.left--;
        this.events.push({ e: 'blade', ice: !!d.ward, x: (f.x + z.x) / 2, y: (f.y + z.y) / 2, t }); if (d.ward && this.rnd() < d.wardP) this.iceUp(f, d.ward, z.a);
      }
      if (z.left > 0 || !a.alive) return;
      const { cd, m } = z.cd, nx = t + cd * (a.st.para > t ? PARA_CD : 1) * (0.95 + this.rnd() * 0.1);
      if (m && a.moves.length > 1 && !a.duo) { m.next = nx; if (a.cur === m) a.next = nx; } else a.next = nx;
    }
    // friert fest ein: keine Bewegung, kein Angriff
    iceFrom(f, a) { if (this.skOn && a && (!f.iceBy || (a.sk && a.sk.Wf))) f.iceBy = a; } // Splittereis: wer eingefroren hat
    iceUp(f, s, by) {
      if (!f.alive || f.sh || this.magOn(f)) return;
      const t = this.t, u = t + s, q = f.st; // st kürzt bei Elite und Siegfrieds Drachen selbst
      for (const k of ['stun', 'root', 'frost', 'iced']) q[k] = Math.max(q[k] || 0, u); this.iceFrom(f, by); f.dash = null; this.events.push({ e: 'freeze', f, x: f.x, y: f.y, t });
    }
    // Zapfenpanzer: der Zapfen auf der Seite des Angreifers fängt den Angriff ganz ab und zerspringt; Nahkämpfer frieren vielleicht ein
    wardOff(a, b, def) {
      const z = this.zones.find(z => z.a === b && z.def.ward && z.left > 0); if (!z) return false;
      const t = this.t, n = z.def.blades, ang = Math.atan2((a.y - b.y) / 0.55, a.x - b.x), off = j => { const q = bladeAng(t, j, n, z.def.spin) - ang; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); };
      const i = z.on.map((on, j) => (on ? j : -1)).filter(j => j >= 0).sort((j, k) => off(j) - off(k))[0]; z.on[i] = false; z.left--;
      this.events.push({ e: 'ward', f: b, x: b.x + Math.cos(ang) * z.r * 0.8, y: b.y + Math.sin(ang) * z.r * 0.5, t });
      if (a.alive && (def.arch === 'melee' || def.arch === 'dashline' || def.arch === 'runblade' || def.arch === 'zigzag' || def.dash) && this.rnd() < z.def.wardP) this.iceUp(a, z.def.ward, b);
      return true;
    }
    // Zeitenlärm: solange ein Dialga auflädt, läuft die Zeit im Kampf (this.t) nur mit diesem Faktor. Alles hängt an this.t: Laufen, Attacken, Abklingzeiten, Zustände, Flächen, Arena
    zeitK() { if (!(this.kreisT > this.t)) return 1; let k = 1; for (const a of this.slots) if (a && a.alive && a.kreis && a.kreis.until > this.t) k = Math.min(k, a.kreis.slow); return k; }
    get zeit() { return this.t + this.plus; } // Kampfzeit wie oben angezeigt, wird von Zeitenlärm nicht gebremst
    // Uhr zerstört (Raumschlag), Dialga lädt weiter: der Rest dauert gleich viele echte Sekunden, läuft der Kampf wieder normal, also entsprechend mehr Kampfzeit
    uhrWeg(f) {
      const t = this.t, k = f.kreis.slow; f.kreis.until = t; if (this.zeitK() < 1) return; // ein anderes Dialga bremst noch
      const um = x => x > t ? t + (x - t) / k : x; for (const p of this.pending) if (p.a === f && p.def && p.def.kreis && !p.tide) p.at = um(p.at);
      f.holdUntil = um(f.holdUntil); f.busyUntil = um(f.busyUntil); f.windT = um(f.windT); f.castEnd = um(f.castEnd); this.events.push({ e: 'uhrWeg', a: f, um });
    }
    bladeSpeed(f) { const fo = this.fortOn(f); if (fo) return 1 - fo.slow; for (const z of this.zones) if (z.a === f && z.left > 0) return 1 + (z.def.bladeSpd || 0); return 1; } // Klingenwirbel: schneller, solange Klingen kreisen; Eisenfestung: langsamer, solange sie steht
    // Faktor für erlittenen Schaden: Jarry (Teamplatz 2) und Klingenwirbel (solange Klingen kreisen)
    fortOn(f) { return f.mir && f.mir.n && f.mir.until > this.t ? f.mir.d : null; } // Eisenfestung steht
    // Freundschaftsband: schützt immer nur das eigene Pokémon, das dem Träger gerade am nächsten ist
    bondOf(a) { return this.sides ? this.alive().filter(f => f !== a && f.team === a.team && !f.sh).reduce((m, f) => !m || dist(f, a) < dist(m, a) ? f : m, null) : null; }
    bonded(b) { return this.sides && this.slots.some(a => a && a.alive && a !== b && a.item === 'bond' && a.team === b.team && this.bondOf(a) === b); }
    resOf(b, k) { if (k === 'ice') k = 'water'; return (b.res && b.res.includes(k) ? RES_CUT : 1) * (b.reg && b.reg.k[k] || 1); } // reg: Resistenzen der Region (cardlocke.js: regionMods) // Resistenz gegen einen Typ (neutrale Skills in Cardlocke), Eis zählt zu Wasser
    guardOf(b, kind) { // kind: Schadensart außerhalb von Treffern; Steinbrustpanzer und Teresa (guardHit) helfen nicht gegen Gift und Verbrennung
      let g = (b.guard || 1) * (kind !== 'poison' && kind !== 'burn' ? b.guardHit || 1 : 1) * (b.item === 'plate' && kind !== 'poison' && kind !== 'burn' && kind !== 'seed' ? PLATE_CUT : 1) * (kind !== 'poison' && kind !== 'burn' && this.bonded(b) ? BOND_CUT : 1); if (b.st.brace && this.t >= b.st.brace.from && this.t < b.st.brace.until) g *= b.fightUp || 1; if (b.windT > this.t) g *= STAND; if (b.megaT > this.t) g *= AR.STRAHL_SCHUTZ; const fo = this.fortOn(b); if (fo) g *= 1 - fo.cut;
      for (const z of this.zones) if (z.a === b && z.left > 0) { g *= 1 - z.def.bladeCut; break; }
      if (this.magOn(b)) g *= 1 - b.mag.d.cut; // Magnetsalve
      return g;
    }
    magOn(f) { return !!f.mag && f.alive && f.mag.until > this.t; }
    isFoe(a, b) { return a !== b && (!this.sides || a.team !== b.team); }
    // Zwei Attacken: die bereite (in Reichweite) bevorzugen, sonst die als Nächstes bereite; Werte auf den Kämpfer legen
    pickMove(f) {
      const t = this.t, d = f.tgt && f.tgt.alive ? dist(f, f.tgt) : Infinity;
      const L = f.moves.filter(x => x.def.arch !== 'hand'); // Rechte Hand läuft für sich (giveHand)
      let m = L.find(x => x.next <= t && (d <= x.trig || x.def.arch === 'mirror'));
      if (!m) m = L.reduce((a, b) => b.next < a.next ? b : a);
      f.cur = m; f.next = m.next;
      if (m.own && f.mew) return; // Mew würfelt seine eigene Attacke selbst
      f.k = m.k; f.def = m.def; f.cd = m.cd; f.trig = m.trig; f.tier = m.def.tier;
    }
    // Rechte Hand: das andere eigene Pokémon in Reichweite, bei dem Schaden und Heilung am meisten bringen; ist keins da, sie selbst
    giveHand(a, m) {
      const t = this.t, d = m.def; if (!this.teams || t - a.enterT <= 0.5 || a.liftUntil > t || a.splitUntil > t || a.st.stun > t || a.st.sleep > t || (a.st.fear && a.st.fear.until > t) || a.busyUntil > t || !this.foesOf(a).length) return;
      const free = f => !f.hand && !f.handIn && !f.sh, L = this.alive().filter(f => f !== a && f.team === a.team), near = L.filter(f => dist(f, a) <= d.range * (this.env ? this.env.rng(a) : 1));
      const val = f => f.dmg * (f.def.mult || 1) + Math.min(f.maxHp - f.hp, f.maxHp * d.handHeal), b = near.length ? near.filter(free).sort((f, g) => val(g) - val(f))[0] : free(a) ? a : null;
      if (!b) return;
      m.next = t + m.cd * (a.st.para > t ? PARA_CD : 1) * (0.95 + this.rnd() * 0.1);
      a.castN = (a.castN || 0) + 1; a.lungeT = t; a.lungeX = Math.sign(b.x - a.x); a.lungeY = 0; a.busyUntil = t + 0.45; // danach erst die nächste Attacke
      b.handIn = { t0: t, t1: t + 0.45 + dist(a, b) / 160, x: a.x, y: a.y }; this.pending.push({ hand: true, at: b.handIn.t1, a, b, def: d });
      this.events.push({ e: 'hand', a, f: b, t });
    }
    // Free for all: nach jedem Einsatz (und dessen Abklingzeit) entscheidet der Zufall, welche der beiden Attacken kommt
    rollMove(f) {
      let m = f.moves[this.rnd() < 0.5 ? 0 : 1]; if ((m.def.arch === 'mirror' || m.def.arch === 'taunt' || m.def.aura) && f.mirNext > this.t + 0.6) m = f.moves.find(x => x !== m) || m;
      f.cur = m; f.k = m.k; f.def = m.def; f.cd = m.cd; f.trig = this.trigOf(m.def, m.k); f.tier = m.def.tier;
    }
    // Mew: vor jedem Angriff eine zufällige Attacke aus allen Typen und Stufen
    mewRoll(f) {
      const ks = Object.keys(ATTACKS), k = ks[Math.floor(this.rnd() * ks.length)], ti = Math.floor(this.rnd() * 5);
      f.k = k; f.tier = ti + 1; f.def = scoped({ tier: ti + 1, k, ...atk(k, ti + 1, pickV(k, ti + 1, this.rnd())) }, k, f);
      f.cd = cdFor(f.cdBase, f.def, f.retreat) * (f.cdK || 1); f.trig = this.trigOf(f.def, k); f.mewReady = true;
    }
    attack(a) {
      const t = this.t, rnd = this.rnd;
      if (a.mew && !a.mewReady && (!a.cur || a.cur.own)) { this.mewRoll(a); if (!a.tgt || dist(a, a.tgt) > a.trig) return; } // erst in Reichweite der neuen Attacke
      a.mewReady = false;
      let d = (a.def.full && !a.def.fullEach && rnd() < a.def.full) || (this.luckAt(a) > 0 && rnd() < this.luckAt(a)) /* Sternenregen und Glücksduft addieren sich */ || a.vtN > 0 || (a.item === 'lens' && rnd() < (isBeam(a.def) ? LENS_BEAM : LENS_P)) ? { ...a.def, vt: true } : a.def; if (a.vtN > 0) a.vtN--; // Lansatbeere: vtN Angriffe sicher // vt: dieser Einsatz ist ein Volltreffer
      if (a.golf && (a.castN || 0) % 2 === 0 && d.arch !== 'taunt') { d = { ...d, abschlag: a.golf }; this.events.push({ e: 'abschlag', a, x: a.x, y: a.y, t }); } // Top 4 Kahili: die 1., 3., 5. … Attacke ist ein Abschlag, der Schaden gilt für jeden Treffer dieses Einsatzes
      if (d.multMax) d = { ...d, mult: d.mult + rnd() * (d.multMax - d.mult) }; // Erdbeben: ein Wurf je Einsatz, gilt für alle Getroffenen
      if (this.rings.length && d.arch !== 'taunt') { const c = this.breakRings(a); if (c) d = { ...d, ringCut: 1 - c }; } // Feenringe
      if (a.hand && d.arch !== 'taunt') { d = { ...d, hand: a.hand.mul }; a.hand = null; a.handOut = t; this.events.push({ e: 'handUse', f: a, t }); } // Rechte Hand: gilt für jeden Treffer dieses Einsatzes (Verhöhner macht keinen Schaden und verbraucht sie nicht)
      if (a.cdHit && (d.k || a.k) === 'psychic') d = { ...d, late: new Set() }; // Top 4 Lucian: je Einsatz jedes Ziel nur einmal
      if (d.sunR && this.env && this.env.wx && this.env.wx.k === 'sun') d = { ...d, r: d.r * d.sunR, vis: 'bloomSun' }; // Riesenblüte: bei Sonne größer, blüht prächtiger
      if (d.wetterT && this.env && this.env.wx && /^(rain|storm)$/.test(this.env.wx.k)) d = { ...d, chargeT: d.wetterT }; // Donner: bei Regen und Gewitter schneller geladen
      if (a.sk) d = this.skCast(a, d);
      let b = a.tgt; a.lastD = a.def; (a.einsatz = a.einsatz || {})[d.n] = 0; // so viele Gegner hat dieser Einsatz schon besiegt (Auftrag Doppelschlag)
      let more = 0; if (d.cdGrow) { const N = a.castsOf = a.castsOf || {}; more = d.cdGrow * (N[d.n] || 0); N[d.n] = (N[d.n] || 0) + 1; } // Draco Meteor: jeder Einsatz im Kampf verlängert die nächste Abklingzeit
      if (d.sunCd && this.env && this.env.wx && this.env.wx.k === 'sun') more -= Math.min(d.sunCd, a.cd - 1); // Solarstrahl: bei Sonne kürzer
      a.next = t + (a.cd + more) * (a.sk ? this.skCd(a) : 1) * (a.st.para > t ? PARA_CD : 1) * (0.95 + rnd() * 0.1); // Lähmung: 30 % längere Abklingzeit
      a.keepMove = false;
      if (d.charges && !(a.mew && (!a.cur || a.cur.own))) { // Aufladungen: gespeicherte Einsätze, jede lädt für sich nach (tat = Zeitpunkt, an dem alle wieder voll sind)
        const cd = a.next - t, T = a.tat = a.tat || {}; T[d.n] = Math.max(t, T[d.n] || 0) + cd; a.next = Math.max(t + CHARGE_GAP, T[d.n] - cd * (d.charges - 1)); a.keepMove = a.next < t + CHARGE_GAP + 0.01; // Free for all: die zweite Aufladung folgt direkt
      }
      if (d.startN && !(a.mew && (!a.cur || a.cur.own))) { // Fallen: zu Kampfbeginn 2 Aufladungen, die zweite folgt direkt
        const N = a.startUsed = a.startUsed || {}; N[d.n] = (N[d.n] || 0) + 1;
        if (N[d.n] < d.startN) { a.next = t + CHARGE_GAP; a.keepMove = true; }
      }
      if (this.skOn) this.skSpark(a, d);
      if (d.aura && a.duo) { a.mirNext = a.next; a.next = t + 0.6; } // Flammenmähne, Free for all: die andere Attacke geht weiter
      a.lungeT = t; a.castN = (a.castN || 0) + 1;
      if (a.st.conf) { a.st.conf = false; if (rnd() < (this.skOn ? this.skConf(a) : 0.5)) { this.events.push({ e: 'confused', a, t }); this.hitUnit(a, this.skOn ? this.skConfAt(a) : a, a.dmg * 0.5, d, { fx: 0, self: true }); return; } }
      if (d.blades) { a.bladeCd = { cd: a.cd, m: a.cur }; a.next = Infinity; } // Klingenwirbel: Abklingzeit startet erst nach der letzten Klinge
      if (d.arch === 'magsalve') {
        a.mag = { t0: t, until: t + d.hold, r: d.field * this.arenaWidth(), dmg: 0, by: new Map(), d }; a.holdUntil = t + d.hold; a.busyUntil = t + d.hold + 0.1; a.kb = null; a.dash = null;
        this.events.push({ e: 'magStart', f: a, t }); this.pending.push({ magEnd: true, at: t + d.hold, a, b, def: d }); return;
      }
      if (d.wind) { // Konter: ausholen und verlorene KP zählen
        if (a.fightUp && (d.k || a.k) === 'fighting') this.fightBoost(a, t + d.wind);
        if (a.sk && a.sk.Kf) a.windT = t + d.wind;
        a.ctr = { t0: t, until: t + d.wind, lost: 0, d }; a.busyUntil = t + d.wind + 0.1; this.events.push({ e: 'ctrStart', f: a, t });
        this.pending.push({ ctrEnd: true, at: t + d.wind, a, b, def: d, k: a.k }); return;
      }
      if (d.arch === 'taunt') {
        a.st.swift = { until: t + d.dur, mul: d.swift }; a.st.evade = { until: t + d.dur, p: d.evadeP }; let n = 0;
        for (const f of this.foesOf(a)) if (ell(f.x, f.y, a.x, a.y) <= d.r && !this.magOn(f)) { f.taunt = { by: a, until: t + fxDur(f, d.dur) }; f.tgt = a; f.retgt = f.taunt.until; for (let i = 0; i < d.poison; i++) this.addPoison(a, f); n++; }
        this.events.push({ e: 'taunt', f: a, r: d.r, n, t }); if (this.env) this.env.touch(d.k, a.x, a.y, d.r, a, d);
        if (a.duo) { a.mirNext = a.next; a.next = t + 0.6; } // wie Spiegelblase: die andere Attacke geht weiter
        return;
      }
      if (d.arch === 'mirror') {
        a.mir = { t0: t, until: t + d.dur, r: d.rad, d }; this.events.push({ e: 'mirStart', f: a, t });
        if (a.duo) { a.mirNext = a.next; a.next = t + 0.6; } // Free for all: die andere Attacke geht weiter, die Blase lädt für sich nach
        return;
      }
      if (d.chargeT) { // erst aufladen (steht still), dann zielen und schießen
        const zk = d.kreis ? d.kreis.slow : 1, lade = d.chargeT * zk; // Zeitenlärm bremst auch sich selbst: so bleiben es echte Sekunden
        if (a.sk && a.sk.Kf) a.windT = t + lade;
        const hold = t + lade + (d.arch === 'beam' ? (d.delay || 0.3) * zk : 0);
        a.holdUntil = hold; a.busyUntil = t + lade;
        if (d.hover) { a.hovT0 = t; a.holdUntil = a.hovT1 = a.flyUntil = t + d.chargeT + d.delay; a.kb = null; a.dash = null; } // Himmelssturz: hoch in der Luft, kein Rückstoß
        if (d.kreis) { a.kreis = { ...d.kreis, t0: t, until: hold }; this.kreisT = Math.max(this.kreisT || 0, a.kreis.until); }
        this.events.push({ e: 'charge', a, def: d, k: d.k || a.k, t0: t, t1: hold, tc: t + lade });
        this.pending.push({ chargeEnd: true, at: t + lade, a, b, def: d, k: a.k });
        return;
      }
      this.launch(a, b, d);
    }
    // Fallen liegen nie übereinander (egal von wem, auch noch fliegende zählen): nächste freie Stelle neben dem Ziel, am liebsten in dessen Laufrichtung
    trapHits(x, y, r, l) { return l.filter(q => ell(x, y, q.x, q.y) < q.r + r - 0.01); }
    trapSpot(x, y, r, b) {
      const l = [...this.zones.filter(z => z.trap), ...this.pending.filter(p => p.def && p.def.arch === 'trap').map(p => ({ x: p.x, y: p.y, r: p.def.r }))];
      if (!this.trapHits(x, y, r, l).length) return [x, y];
      const sh = this.arena.feet, bad = (px, py) => !inShape(sh, px, py) || this.rocks.some(o => ell(px, py, o.x, o.y) < o.r) || this.haz.some(h => inHaz(h, px, py)) || (this.env && this.env.crumb.some(c => ell(px, py, c.x, c.y) < c.r));
      for (let q = 2, w0 = this.rnd() * 6.28; q < 220; q += 2) {
        let best = null, bs = -Infinity;
        for (let i = 0; i < 24; i++) {
          const w = w0 + i * Math.PI / 12, px = x + Math.cos(w) * q, py = y + Math.sin(w) * q * 0.75; if (bad(px, py) || this.trapHits(px, py, r, l).length) continue;
          const s = Math.cos(w) * ((b && b.vx) || 0) + Math.sin(w) * ((b && b.vy) || 0); if (s > bs) { bs = s; best = [px, py]; }
        }
        if (best) return best;
      }
      return [x, y]; // Arena voll: ersetzt beim Landen die alte Falle
    }
    // Holzhammer: Einschlag d.front px vor dem Angreifer in Richtung Ziel
    frontOf(a, b, d) { const l = Math.hypot(b.x - a.x, b.y - a.y); return this.clampXY(a.x + (l ? (b.x - a.x) / l : 1) * d.front, a.y + (l ? (b.y - a.y) / l : 0) * d.front, 0.99); }
    // Zielen und auslösen (bei Strahl-Attacken erst nach dem Aufladen)
    launch(a, b, d) {
      if (d.neu === 'imitator' && this.neuCopy(a, b, d)) return;
      const t = this.t, rnd = this.rnd;
      let aimX = d.self ? a.x : b.x, aimY = d.self ? a.y : b.y;
      if (d.front) [aimX, aimY] = this.frontOf(a, b, d);
      if (d.lob) { const T = 0.15 + Math.hypot(b.x - a.x, b.y - a.y) / d.lob; [aimX, aimY] = this.clampXY(b.x + (b.vx || 0) * T * 0.8, b.y + (b.vy || 0) * T * 0.8, 0.97); } // langsamer Wurf: dorthin, wo das Ziel gleich ist
      if (d.arch === 'trap') [aimX, aimY] = this.trapSpot(aimX, aimY, d.r, b);
      const wand = this.turm && d.arch === 'proj' ? this.turm.halt(a.x, a.y, aimX, aimY) : null; if (wand) { aimX = wand.x; aimY = wand.y; } // Turm-Arena: Das Geschoss endet an der Mauer
      const dd = Math.hypot(aimX - a.x, aimY - a.y);
      const bd = Math.hypot(b.x - a.x, b.y - a.y), ux = bd ? (b.x - a.x) / bd : 1, uy = bd ? (b.y - a.y) / bd : 0; // Richtung zum Ziel (auch bei Flächen um sich selbst, z. B. Gigaschlag)
      let delay;
      if (d.arch === 'proj' && d.pspeed) delay = (d.delay || 0.1) + dd / d.pspeed; // eigenes Tempo (z. B. Klingenwurf)
      else if (d.arch === 'proj') delay = a.k === 'electric' ? 0.15 : a.k === 'fighting' ? 0.25 + dd / PSPEED.fighting : 0.12 + dd / (PSPEED[a.k] || 150);
      else if (d.from === 'proj') delay = 0.15 + dd / (d.lob || 140);
      else if (d.arch === 'melee') delay = d.rush || (d.dash ? 0.3 : 0.18) + (d.windup || 0);
      else delay = (d.delay || 0.3) * (d.kreis && a.kreis && a.kreis.until > t ? d.kreis.slow : 1);
      const wind = t + (d.arch === 'proj' ? d.pspeed ? d.delay || 0.1 : a.k === 'electric' ? 0.15 : a.k === 'fighting' ? 0.25 : 0.12 : d.from === 'proj' ? 0.15 : delay); a.castEnd = wind; // nur das Ausholen, nicht der Flug
      if (a.sk && a.sk.Kf) a.windT = Math.max(a.windT || 0, wind); // Standfest
      if (d.air) delay += d.air; // Steinwurf: längere Flugzeit
      if (d.blink && b) { // Hinterhalt: sofort hinter das Ziel (von dir aus gesehen) teleportieren
        const [nx, ny] = this.clampXY(b.x + ux * 13, b.y + uy * 10, 0.97);
        this.events.push({ e: 'blink', x0: a.x, y0: a.y, x1: nx, y1: ny, t });
        a.x = nx; a.y = ny; a.dash = null; a.kb = null;
      }
      if (d.dash) { const stop = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - 16); a.dash = { x: a.x + ux * stop, y: a.y + uy * stop, until: t + Math.min(delay, 0.28) }; }
      if (d.lift && b) this.float(b, delay); // Telekinese: Ziel schwebt bis zum Aufprall
      if (d.plunge) { const [x, y] = this.clampXY(aimX, aimY, 0.98); aimX = x; aimY = y; a.holdUntil = 0; a.hovT1 = t; a.kb = null; a.st.root = 0; a.dash = { x, y, until: t + delay }; a.diveT0 = t; a.diveT1 = a.flyUntil = t + delay; a.diveX = ux; a.busyUntil = t + delay + 0.15; } // Himmelssturz: das Pokémon stürzt selbst auf die Stelle
      const hop = d.hops ? { n: 0, w: rnd() < 0.5 ? -1 : 1 } : null; if (hop) { a.busyUntil = t + delay * d.hops; this.hopOn(a, d, hop); } // Platscher
      if (d.leap) { const stop = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - 10); a.dash = { x: a.x + ux * stop, y: a.y + uy * stop, until: t + delay }; a.leapT0 = t; a.leapT1 = t + delay; } // Sprung aufs Ziel
      let ex, ey;
      if (d.arch === 'dashline') { // durch das Ziel hindurch rasen, im Ring bleiben
        const far = d.len * (this.env ? this.env.night(a) : 1); ex = a.x + ux * far; ey = a.y + uy * far;
        [ex, ey] = this.clampXY(ex, ey);
        a.dash = { x: ex, y: ey, until: t + delay };
        if (d.drag) a.drag = { until: t + delay, w: d.w, ux, uy, on: new Map() }; // Vielender: nimmt Gegner auf den Hörnern mit
      }
      if (d.arch === 'runblade') { // Loderklinge: bis kurz vor das Ziel, höchstens len weit
        const L = Math.min(d.len, Math.max(1, bd - 6)); [ex, ey] = this.clampXY(a.x + ux * L, a.y + uy * L);
        a.kb = null; a.dash = { x: ex, y: ey, until: t + delay }; a.busyUntil = t + delay + 0.2;
      }
      if (d.arch === 'zigzag') { a.kb = null; a.dash = null; a.holdUntil = t + delay; a.busyUntil = t + delay + (d.leg || 0) * 3 + 0.05; if (d.rolle) { a.rolleT0 = t; a.rolleT1 = t + delay; } else if (d.neu) { a.steigT0 = t; a.steigT1 = t + delay; } } // Drachenflug: steigt erst auf
      a.ownDash = a.dash;
      a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
      if (d.arch === 'sphere' || d.arch === 'judgment' || d.arch === 'phantom') a.holdUntil = t + delay; if (d.arch === 'phantom') a.busyUntil = t + delay + d.gone + d.rush + 0.2; if (d.arch === 'judgment' || d.salvo) a.busyUntil = t + delay; // bleibt zum Aufladen stehen
      if (d.haste) a.st.haste = t + d.haste;
      if (a.fightUp && (d.k || a.k) === 'fighting') this.fightBoost(a, t + delay + (d.back || 0));
      if (d.boost) { const from = t + delay + (d.back || 0); a.st.boost = { from: boosted(a, t) ? a.st.boost.from : from, until: from + BOOST.dur }; } // Temposchub: zählt ab dem Ende der Attacke (Kehrtwende: ab der Landung)
      if (d.rage) a.rageN = (a.rageN || 0) + 1; // Drachenzorn: zählt Einsätze in diesem Kampf
      if (d.evade) a.st.evade = { until: t + delay + d.evade, p: d.evadeP || 0.5 }; // Trugbild: weicht während und kurz nach dem Einsatz oft aus // Klingenwurf: kurz doppelt so schnell
      if (d.fort) { a.mir = { t0: t, until: t + d.fort.dur, r: d.fort.rad, d: d.fort, n: d.fort.n }; this.events.push({ e: 'fortStart', f: a, t }); } // Eisenfestung: wie die Spiegelblase, aber ohne Platzen
      if (d.bubble) { a.st.bubble = t + d.bubble; a.st.bubN = d.bubbleN || 1; if (d.bubMir) a.st.bubMir = a.st.bubble; this.events.push({ e: 'bubble', f: a, t }); } // Projektilschild · bubN: so viele Angriffe hält er noch (Rocko: 2)
      if (d.bubbleAlly && this.sides) { const al = this.alive().filter(f => f !== a && f.team === a.team); if (al.length) { const f = al.reduce((m, x) => dist(x, a) < dist(m, a) ? x : m); f.st.bubN = Math.max(f.st.bubble > t ? f.st.bubN || 1 : 1, d.bubbleN || 1); f.st.bubble = Math.max(f.st.bubble || 0, t + d.bubble); this.events.push({ e: 'bubble', f, t }); } } // Glitzerblase
      if (d.wash) { a.st.burn = null; this.heal(a, Math.round(a.maxHp * d.wash)); } // Blasenschild
      let at = null; if (d.stones) { const w = rnd() * Math.PI; at = [[aimX, aimY]]; for (let i = 1; i < d.stones; i++) { const q = w + (i - 1) * 2 * Math.PI / (d.stones - 1) + (rnd() - 0.5) * 0.9; at.push(this.clampXY(aimX + Math.cos(q) * 30, aimY + Math.sin(q) * 22, 0.95)); } } // Felsgrab: wo die Felsen fallen
      const castEv = { e: 'cast', at, a, b, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: aimX, by: aimY, ux, uy, t0: t, t1: t + delay }; this.events.push(castEv);
      if (a.item === 'lifeorb') { const r = Math.max(1, Math.round(a.maxHp * 0.02)); a.orbLost = (a.orbLost || 0) + Math.min(r, a.hp); this.hurt(a, r, 'orb', a); } // Lebensorb-Rückstoß
      if (d.vanish && a.alive) { a.sh = { t0: t, until: t + d.vanish, hit: t + delay, x: a.x, y: a.y, b, side: ux < 0 ? -1 : 1, heal: 0 }; a.kb = null; a.dash = null; a.moving = false; } // versinkt im Boden
      const vtc = d.volley && d.fullEach ? {} : null;
      if (d.prism) for (const s of [-1, 1]) { const c = Math.cos(d.prism * s), q = Math.sin(d.prism * s), u = ux * c - uy * q, v = ux * q + uy * c, D = { ...d, prism: 0, mult: (d.mult ?? 1) * 0.5 }; this.pending.push({ at: t + delay, t0: t, a, b, def: D, k: a.k, x: aimX, y: aimY, ax: a.x, ay: a.y, ux: u, uy: v }); } // Prisma
      this.pending.push({ wand, vtc, hop3: hop, spots: at, at: t + delay, t0: t, c: castEv, a, b, def: d, k: a.k, x: aimX, y: aimY, ax: a.x, ay: a.y, ux, uy, ex, ey });
      for (let i = 1; i < (d.volley || 0); i++) { // Salve: weitere Geschosse kurz nacheinander aufs selbe Ziel
        const t0 = t + i * (d.vgap || 0.1);
        this.events.push({ e: 'cast', a, b, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: aimX, by: aimY, ux, uy, t0, t1: t0 + delay });
        this.pending.push({ wand, vtc, at: t0 + delay, t0, c: this.events[this.events.length - 1], a, b, def: d, k: a.k, x: aimX, y: aimY, ax: a.x, ay: a.y, ux, uy });
      }
      if (d.twin) { // zweiter Stern auf den nächsten anderen Gegner
        const c2 = this.foesOf(a).filter(f => f !== b).sort((f, g) => dist(f, a) - dist(g, a))[0];
        if (c2) {
          const dd2 = Math.hypot(c2.x - a.x, c2.y - a.y), del2 = 0.12 + dd2 / (PSPEED[a.k] || 150), u2x = dd2 ? (c2.x - a.x) / dd2 : 1, u2y = dd2 ? (c2.y - a.y) / dd2 : 0;
          this.events.push({ e: 'cast', a, b: c2, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: c2.x, by: c2.y, ux: u2x, uy: u2y, t0: t, t1: t + del2 });
          this.pending.push({ at: t + del2, t0: t, c: this.events[this.events.length - 1], k: a.k, a, b: c2, def: d, x: c2.x, y: c2.y, ax: a.x, ay: a.y, ux: u2x, uy: u2y });
        }
      }
      // Ziel weicht evtl. seitlich aus: je schneller, desto öfter (nicht bei Flächen um den Angreifer)
      if (!d.self && !d.lob && d.arch !== 'judgment' && d.arch !== 'bonds' && d.arch !== 'rings' && !(b.st.para > t) && !(b.st.root > t) && !(b.st.sleep > t) && !(b.liftUntil > t) && !(this.teams && b.style === 'aggro' && b.tgt && dist(b, b.tgt) <= b.trig) && rnd() < Math.min(0.55, 0.28 * b.mspd / 26)) {
        const sd = rnd() < 0.5 ? 1 : -1;
        b.dodgeUntil = t + 0.12 + rnd() * 0.1 + Math.min(0.3, delay * 0.6); b.dodgeX = -uy * sd; b.dodgeY = ux * sd;
      }
    }
    // Platscher: ein Hüpfer zu einer von drei Stellen dicht nebeneinander (rechts, links, Mitte), nie in eine Gefahr der Arena
    hopOn(a, d, h) {
      const t = this.t, T = d.delay, q = h.w * [HOP_W, -2 * HOP_W, HOP_W][h.n % 3], [x, y] = this.clampXY(a.x + q, a.y, 0.97), ok = !this.haz.some(z => inHaz(z, x, y)) && !this.rocks.some(o => ell(x, y, o.x, o.y) < o.r);
      a.dash = { x: ok ? x : a.x, y: ok ? y : a.y, until: t + T }; a.hopT0 = t; a.hopT1 = t + T; a.hopW = q;
    }
    // Schweben (v191: gilt für alles, was hochhebt): kann nicht laufen, nicht angreifen, nicht weggestoßen oder mitgezogen werden, nimmt weiter Schaden
    float(f, dur, keep) { const t = this.t; if (!f.alive || f.sh || this.magOn(f)) return; dur = fxDur(f, dur); if (!(f.floatUntil > t)) f.floatT0 = t; f.floatUntil = Math.max(f.floatUntil || 0, t + dur); f.liftUntil = Math.max(f.liftUntil || 0, f.floatUntil); if (!keep) f.kb = null; f.dash = null; }
    // Rückstoß eines Treffers, bei Hammer-Attacken manchmal Wegschleudern (hd: angerichteter Schaden, abgewehrte Treffer schleudern nicht)
    knockHit(b, ux, uy, k, a, d, hd) {
      if (this.flung(b)) return; // eben von Lee weggeschleudert: der normale Rückstoß desselben Treffers überschreibt das nicht
      const w = d.fling && k > 0 && hd > 0 && b.alive && this.rnd() < d.fling; this.knock(b, ux, uy, w ? k * FLING.push : k, a);
      if (w && b.kb && b.kb.src === a) { b.kb.fling = Math.max(1, Math.round(a.dmg * FLING.dmg)); this.events.push({ e: 'fling', f: b, x: b.x, y: b.y, t: this.t }); }
    }
    // Spitzsteine: katapultieren das Ziel in hohem Bogen d.toss weit weg von der Falle (nicht Elite und Eisenkugel). Der Aufprall kostet einen Teil der max. KP
    tossUp(a, f, d, z) {
      const t = this.t; if (unmoved(f) || f.sh || this.magOn(f) || f.floatUntil > t || this.spared(f)) return;
      let ux = f.x - z.x, uy = f.y - z.y, l = Math.hypot(ux, uy); if (l < 2) { ux = f.x - a.x; uy = f.y - a.y; l = Math.hypot(ux, uy) || 1; } ux /= l; uy /= l;
      let best = null; for (const w of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const c = Math.cos(w), s = Math.sin(w), gx = f.x + (ux * c - uy * s) * d.toss, gy = f.y + (ux * s + uy * c) * d.toss, [x, y] = this.clampXY(gx, gy, 0.95), q = Math.hypot(x - f.x, y - f.y); if (this.env && !this.env.free(x, y)) continue; if (!best || q > best.q + 4) best = { x, y, q }; if (q > d.toss * 0.9) break; } // am Rand in eine freie Richtung
      if (!best) best = { x: f.x, y: f.y };
      const T = 0.55, st = f.st.stun || t; f.kb = null; f.st.root = 0; f.holdUntil = 0; f.dash = { x: best.x, y: best.y, until: t + T }; f.leapT0 = t; f.leapT1 = f.flyUntil = t + T;
      this.pending.push({ tossEnd: f, at: t + T, a, def: d, stun: st }); this.events.push({ e: 'toss', f, x: f.x, y: f.y, t });
    }
    flung(f) { return !!(f.kb && f.kb.hold === this.t); } // gerade eben von Lee weggeschleudert: Betäubung desselben Treffers stoppt den Flug nicht
    // Schwarzgurt-Lee: Kampf-Attacke schleudert weg, auch ohne eigenen Rückstoß (dann wie ein starker)
    flingAway(b, a, d) {
      const l = dist(a, b), ux = l > 0.5 ? (b.x - a.x) / l : 1, uy = l > 0.5 ? (b.y - a.y) / l : 0, alt = b.kb;
      this.knock(b, ux, uy, Math.max(30, d.knock || 0) * FLING.push, a);
      if (b.kb && b.kb !== alt) { b.kb.hold = this.t; b.kb.fling = Math.max(1, Math.round(a.dmg * FLING.dmg)); this.events.push({ e: 'fling', f: b, x: b.x, y: b.y, t: this.t }); }
    }
    knock(b, ux, uy, k, src) { if (src && src.flingKb && this.flung(b)) return; if (!k || this.spared(b) || !b.alive || b.sh || b.flyUntil > this.t || b.floatUntil > this.t || unmoved(b) || this.magOn(b)) return; k *= (this.arena.kb || 1) * (this.env ? this.env.kb(b) : 1) * (k > 0 ? KB_PUSH : 1); b.kb = { vx: ux * k / 0.28, vy: uy * k / 0.28, until: this.t + 0.28, src }; }
    // Volltreffer: Abklingzeit der Attacke sinkt um 1 s (Klingenwirbel: die Pause nach der letzten Klinge)
    // Aufträge: wie oft Gegner (Team e) in einen Zustand geraten sind. fxN = { brand: 3, … }, Schlüssel wie in effekte.js. Ändert am Kampf nichts
    zaehlFx() {
      const t = this.t, N = this.fxN = this.fxN || {};
      for (const f of this.slots) {
        if (!f || f.team !== 'e' || !f.alive) continue;
        const q = f.st, frost = q.frost > t, stun = q.stun > t && !frost, on = [q.burn && q.burn.until > t, q.poison && q.poison.until > t, q.para > t, q.slow > t + 1 /* Sumpf zählt nicht */, frost, q.conf, stun, q.sleep > t, q.root > t + 0.2 && !frost && !stun, f.liftUntil > t || f.floatUntil > t, q.fear && q.fear.until > t], alt = f.fxM || 0; let m = 0;
        for (let i = 0; i < 11; i++) if (on[i]) { m |= 1 << i; if (!(alt & 1 << i)) N[FX_K[i]] = (N[FX_K[i]] || 0) + 1; }
        f.fxM = m;
      }
    }
    fullHit(a, b, def) {
      a.vollN = (a.vollN || 0) + 1; // Volltreffer in diesem Kampf (Aufträge)
      this.events.push({ e: 'full', a, b, x: b.x, y: b.y, t: this.t });
      if (def.blades) { const z = this.zones.find(z => z.def === def || (z.a === a && z.def.n === def.n)); if (z && z.cd) z.cd.cd = Math.max(0.2, z.cd.cd - VT.cd); return; }
      if (a.duo || a.moves.length < 2) { if (a.lastD && a.lastD.n === def.n) a.next -= VT.cd; return; }
      const m = a.moves.find(x => x.def && x.def.n === def.n); if (m) { m.next -= VT.cd; if (a.cur === m) a.next = m.next; }
    }
    // Verlangsamen. Trainer Grusha: 33 % Chance, den Gegner stattdessen einzufrieren (einmal pro Attacke und Ziel ausgelost)
    slow(a, f, dur) {
      const t = this.t; if (!f.alive) return;
      if (a && a.freezeP && a !== f && this.once(a, 'frz', f) && this.rnd() < a.freezeP) {
        const u = t + FREEZE_T; f.st.stun = Math.max(f.st.stun || 0, u); f.st.root = Math.max(f.st.root || 0, u); f.st.frost = Math.max(f.st.frost || 0, u); f.st.iced = u; this.iceFrom(f, a); f.dash = null;
        this.events.push({ e: 'freeze', f, x: f.x, y: f.y, t }); return;
      }
      if (f.st.iced > t || f.item === 'boots') return; // gerade eingefroren statt verlangsamt; Turbotreter
      f.st.slow = Math.max(f.st.slow || 0, t + dur);
    }
    // Top 4 Bruno: nach einer Kampf-Attacke Temposchub und so lange (1 s) weniger Schaden
    fightBoost(a, from) { const t = this.t; a.st.boost = { from: boosted(a, t) ? a.st.boost.from : from, until: from + BOOST.dur }; a.st.brace = { from, until: from + BOOST.dur }; }
    // Trainer-Chancen: je Attacke und Ziel nur einmal würfeln (Zonen treffen sonst viel öfter als ein Geschoss)
    once(a, k, f) { const o = a[k]; if (!o || o.n !== a.castN) a[k] = { n: a.castN, s: new Set() }; if (a[k].s.has(f)) return false; a[k].s.add(f); return true; }
    // Seelenketten: Schaden, ob er das Ziel besiegt, und der Platz oben in der Luft, an dem es dann zerrissen wird (nur Aussehen, ändert Zeiten und Schaden nicht)
    soulDmg(a, b, d, t) { let q = b.maxHp * d.pct * (d.hand || 1) * (d.ringCut || 1); q *= shieldCut(b, t); q *= this.guardOf(b) * this.resOf(b, 'psychic'); if (a.st && a.st.tired > t) q *= TIRED; return Math.max(1, Math.round(q)); }
    soulKills(a, b, d, t) { return !(b.deflect && !b.deflected) && !(b.invulnUntil > t) && b.item !== 'focus' && !(b.revive && !b.revived) && this.soulDmg(a, b, d, t) - (b.barrier || 0) >= b.hp; }
    soulLift(b, t0) {
      const V = this.arena.view || { x: 0, y: 0, w: 216, h: 288 }, n = this.slots.filter(f => f && f !== b && f.exec && !f.exec.back && this.t < f.exec.t1 + 1.4).length;
      b.exec = { t0, t1: t0 + 0.5, x: V.x + V.w / 2 + [0, -62, 62][n % 3], y: V.y + V.h * 0.23 };
    }
    lateHit(a, b, d) { if (a.cdHit && d.late && a !== b && b.alive && !d.late.has(b)) { d.late.add(b); this.delayAll(b, a.cdHit); } } // Top 4 Lucian
    // Gedankenwelle: alle Abklingzeiten des Ziels verlängern sich; bereite Attacken müssen neu warten
    delayAll(f, s, still, zeit) { const t = this.t; s = Math.round(fxDur(f, s) * 10) / 10; f.pushN = (f.pushN || 0) + 1; f.next = Math.max(f.next, t) + s; if (f.moves.length > 1 && !f.duo) for (const m of f.moves) m.next = Math.max(m.next, t) + s; if (!still) this.events.push({ e: 'delay', f, s, zeit, x: f.x, y: f.y, t }); }
    burnUp(f, a, kurz) { f.st.burn = { until: this.t + (!kurz && a && a.sk && a.sk.F2 ? 5.05 : BURN_T), src: a }; } // Verbrennung
    // 1 Stapel Gift mehr (wie der Typ-Effekt von Finsternis)
    addPoison(a, b) { const t = this.t; if (!b.alive) return; const p = b.st.poison && b.st.poison.until > t ? b.st.poison.stacks : 0; b.st.poison = { until: t + poisonT(a), stacks: p + 1, src: a }; if (a && a.giftSlow) this.slow(a, b, fxDur(b, poisonT(a))); } // giftSlow: Arenaleiter Astor, Gift verlangsamt, solange es wirkt
    // Traumfresser: taucht genau dort wieder auf, wo es verschwunden ist, und heilt sich dabei
    surface(f) { const s = f.sh; f.sh = null; f.x = s.x; f.y = s.y; f.riseT = this.t; f.kb = null; f.dash = null; if (s.heal > 0) this.heal(f, s.heal); if (s.lola) { this.clearSt(f); this.ready(f); } this.events.push({ e: 'rise', f, x: f.x, y: f.y, t: this.t }); }
    // Lola: Das erste Pokémon des Teams mit wenig KP verschwindet kurz im Schatten, danach im selben Kampf keins mehr (hidBy; Nutzer, 29.12.2026). Läuft über f.sh wie bei Traumfresser. Es kommt ohne Zustände und mit bereiten Attacken zurück. Gerade in der Luft oder gefangen: sobald es wieder steht
    hide(f) {
      const t = this.t, H = this.hidBy = this.hidBy || new Set(), k = f.team || f; if (H.has(k) || !f.alive || f.sh || f.hole || f.hop || f.flyUntil > t || (f.liftUntil > t && !(f.floatUntil > t))) return;
      H.add(k); this.clearSt(f); f.sh = { t0: t, until: t + f.hideT, x: f.x, y: f.y, heal: 0, lola: true }; f.moving = false; this.events.push({ e: 'hide', f, x: f.x, y: f.y, t });
    }
    clearSt(f) { const q = f.st; q.burn = null; q.poison = null; q.fluch = null; q.fear = null; q.slow = q.para = q.root = q.stun = q.sleep = q.tired = q.frost = q.iced = 0; q.conf = false; f.taunt = null; f.kb = null; f.dash = null; f.floatUntil = f.liftUntil = 0; }
    ready(f) { const t = this.t; f.tat = null; if (f.next < Infinity) f.next = Math.min(f.next, t); for (const m of f.moves) if (m.next < Infinity) m.next = Math.min(m.next, t); } // alle Attacken sofort bereit
    // Kettenblitz: eine Blitzkugel (zip: Tempo) springt von Gegner zu Gegner, Schaden erst beim Ankommen
    zipTo(z, g) {
      const t = this.t, { a, def: d } = z, dl = this.dolls.length && this.dollOn(a, z.x, z.y, g.x, g.y), mr = !dl && this.fields(a, 'mir').find(f => ell(g.x, g.y, f.x, f.y) <= f.mir.r && this.outside(f, z.x, z.y));
      if (dl) g = { x: dl.D.x, y: dl.D.y, doll: dl.D }; // endet an der Poképuppe
      else if (mr) { const l = Math.hypot(z.x - mr.x, (z.y - mr.y) / 0.75) || 1; g = { x: mr.x + (z.x - mr.x) / l * mr.mir.r, y: mr.y + (z.y - mr.y) / l * mr.mir.r, mr }; } // endet an der Spiegelblase
      else { const mg = !this.magOn(g) && this.fields(a, 'mag').find(f => !z.done.includes(f) && ell(g.x, g.y, f.x, f.y) <= f.mag.r); if (mg) g = mg; } // Magnetsalve zieht den Blitz an
      const dur = Math.max(0.12, Math.hypot(g.x - z.x, g.y - z.y) / d.zip); this.events.push({ e: 'zip', k: z.k, x: z.x, y: z.y, to: g, dur, t });
      this.pending.push({ hop: z, at: t + dur, a, b: g, def: d, x: g.x, y: g.y, ax: z.x, ay: z.y, ux: 1, uy: 0 });
    }
    zipHit(p) {
      const t = this.t, z = p.hop, g = p.b, { a, def: d } = z; if (g.doll) { this.dollHit(g.doll); return; } if (g.mr) {
        const f = g.mr, back = f.mir && f.mir.n; this.mirHit(f, g.x, g.y); if (back && f.alive && a.alive && !a.sh) { z.a = f; z.m *= a.dmg / f.dmg; z.done = [f]; z.x = g.x; z.y = g.y; this.zipTo(z, a); } return; } // Eisenfestung: springt zum Absender zurück
      z.done.push(g); z.x = g.x; z.y = g.y; this.events.push({ e: 'zipHit', k: z.k, x: g.x, y: g.y, t });
      if (a.alive && !a.sh && this.isFoe(a, g) && this.parry(g, z)) { this.parried(g); z.a = g; z.m *= a.dmg / g.dmg; z.done = [g]; this.zipTo(z, a); return; } // Poppy: springt zum Absender zurück
      if (g.alive && !g.sh) { const k = a.k; a.k = z.k; this.hitUnit(a, g, a.dmg * z.m, d, { fx: 0.7, small: true }); a.k = k; } // a.k: Attacke des Abschusses
      if (this.env) this.env.touch(d.k || z.k, z.x, z.y, 8, a, d);
      z.m *= 0.75; if (++z.n >= d.cnt) return;
      const nx = this.foesOf(a).filter(f => !f.sh && (d.zurueck ? f !== g : !z.done.includes(f)) && dist(f, z) <= d.jump).sort((x, y) => dist(x, z) - dist(y, z))[0]; if (nx) this.zipTo(z, nx);
    }
    // Volttackle: Z aus drei Bahnen (hin, schräg zurück, wieder hin); Richtung und Seite mit den meisten Treffern, bei Gleichstand erste Bahn durch das Ziel
    zPath(a, b, d) {
      const foes = this.foesOf(a); let best = null;
      for (const g of [b, ...foes.filter(f => f !== b)]) for (const m of [1, -1]) {
        const l = dist(g, a) || 1, ux = (g.x - a.x) / l, uy = (g.y - a.y) / l, q = (x, y, k, o) => this.clampXY(x + ux * k - uy * o * m, y + uy * k + ux * o * m), A = Math.max(d.a, Math.min(d.a * 1.345, l + 12)), P = [[a.x, a.y]]; // steht das Ziel weiter weg, werden die Bahnen etwas länger
        P.push(q(...P[0], A, 0)); P.push(q(...P[1], -A * 0.85, d.b)); P.push(q(...P[2], A, 0));
        const v = foes.filter(f => [0, 1, 2].some(i => this.onLeg(f, P[i], P[i + 1], d.w))).length + (g === b ? 0.1 : 0) + [0, 1, 2].reduce((n, i) => n + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), 0) / 1e4; if (!best || v > best.v) best = { v, P }; // sonst die Seite, auf der das Z nicht am Rand abgeschnitten wird
      }
      return best.P;
    }
    onLeg(f, A, B, w) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return this.onRun(f, A[0], A[1], (B[0] - A[0]) / L, (B[1] - A[1]) / L, L, w); }
    zigzag(p) {
      const { a, b, def: d, k } = p, t = this.t; if (!a.alive || a.sh) return;
      const i = p.step || 0, P = p.path || this.zPath(a, b, d), met = p.met || new Set();
      if (i > 0) { // Bahn i zu Ende
        const A = P[i - 1], B = P[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L; a.x = B[0]; a.y = B[1]; a.dash = null;
        if (this.env) for (let q = 8; q <= L; q += 16) this.env.touch(k, A[0] + ux * q, A[1] + uy * q, d.w, a, d);
        for (const f of this.foesOf(a)) if (!met.has(f) && this.onLeg(f, A, B, d.w)) {
          met.add(f); const hd = this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.8, small: true });
          if (d.stun && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); f.dash = null; }
          this.knock(f, ux, uy, d.knock, a);
        }
        if (!a.alive) return;
      }
      if (i < 3) {
        const A = P[i], B = P[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
        a.x = A[0]; a.y = A[1]; a.kb = null; a.st.root = 0; a.holdUntil = 0; a.dash = { x: B[0], y: B[1], until: t + d.leg, bolt: true }; a.flyUntil = t + d.leg; a.lungeT = t; a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
        this.events.push({ e: 'strike', def: d, vis: d.vis, k, x: A[0], y: A[1], x2: B[0], y2: B[1], ux, uy, w: d.w, rush: d.leg, leg: i, f: a, t, small: true, shake: d.shake });
        this.pending.push({ ...p, step: i + 1, path: P, met, at: t + d.leg }); return;
      }
      if (!met.size) this.events.push({ e: 'miss', a, b, k, x: a.x, y: a.y, t });
      if (d.recoil) this.hitUnit(a, a, a.maxHp * d.recoil, d, { fx: 0, self: true, small: true });
      if (a.alive && d.selfPara) this.paralyze(a, d.selfPara);
      if (a.alive && d.selfStun) { a.st.stun = Math.max(a.st.stun || 0, t + d.selfStun); a.st.root = Math.max(a.st.root || 0, t + d.selfStun); a.dash = null; }
    }
    // Loderklinge: Richtung mit den meisten Treffern (der Hieb am Ende zählt fünfmal so viel), bei Gleichstand die weitere Bahn
    runAim(a, d) {
      const foes = this.foesOf(a); let best = null;
      for (const g of foes) {
        const l = dist(g, a) || 1, ux = (g.x - a.x) / l, uy = (g.y - a.y) / l, L = Math.min(d.len, Math.max(1, l - 6)); let v = l - 6 > d.len ? -l / 1000 : L / 1000;
        for (const f of foes) { v += this.onRun(f, a.x, a.y, ux, uy, L, d.w) ? d.mult : 0; v += this.inCut(f, a.x + ux * L, a.y + uy * L, ux, uy, d.r) ? d.slash : 0; }
        if (!best || v > best.v) best = { v, g };
      }
      return best && best.g;
    }
    onRun(f, x, y, ux, uy, L, w) { const rx = f.x - x, ry = f.y - y, q = rx * ux + ry * uy; return q >= -6 && q <= L + 8 && Math.abs(rx * uy - ry * ux) <= w; }
    inCut(f, x, y, ux, uy, r) { return ell(f.x, f.y, x, y) <= r && (f.x - x) * ux + (f.y - y) * uy >= -2; }
    runblade(p) {
      const { a, b, def: d, k } = p, t = this.t; if (!a.alive || a.sh) return; let n = 0;
      const burn = f => { if (f.alive && !this.magOn(f)) this.burnUp(f, a); };
      if (!p.cut) { // Ende der Bahn
        const vx = p.ex - p.ax, vy = p.ey - p.ay, L = Math.hypot(vx, vy);
        a.x = p.ex; a.y = p.ey; a.dash = null; this.events.push({ e: 'strike', def: d, vis: 'fireDash', k, x: p.ax, y: p.ay, x2: p.ex, y2: p.ey, ux: p.ux, uy: p.uy, w: d.w, t, small: true });
        if (this.env) for (let q = 8; q <= L; q += 16) this.env.touch(k, p.ax + p.ux * q, p.ay + p.uy * q, d.w, a, d);
        for (const f of this.foesOf(a)) if (this.onRun(f, p.ax, p.ay, p.ux, p.uy, L, d.w)) { n++; if (this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0, small: true }) > 0) burn(f); if (!this.inCut(f, a.x, a.y, p.ux, p.uy, d.r)) this.knock(f, p.ux, p.uy, d.knock, a); } // wer gleich vom Hieb getroffen wird, fliegt erst danach
        this.pending.push({ ...p, cut: true, n, at: t + 0.05 }); return;
      }
      const x = p.ex, y = p.ey; this.events.push({ e: 'strike', def: d, vis: d.vis, k, x, y, ux: p.ux, uy: p.uy, r: d.r, t, shake: d.shake });
      if (this.env) this.env.touch(k, x + p.ux * d.r * 0.5, y + p.uy * d.r * 0.5, d.r * 0.6, a, d);
      for (const o of [...this.rocks]) if (o.hp > 0 && Math.hypot(o.x - x, (o.y - y) / 0.75) <= d.r + o.r && (o.x - x) * p.ux + (o.y - y) * p.uy >= 0) this.hitObst(o, a.dmg * d.slash * 0.8, a, k);
      for (const f of this.foesOf(a)) if (this.inCut(f, x, y, p.ux, p.uy, d.r)) { n++; if (this.hitUnit(a, f, a.dmg * d.slash, d, { fx: 0, area: true }) > 0) burn(f); this.knock(f, p.ux, p.uy, d.knock, a); }
      if (!p.n && !n) this.events.push({ e: 'miss', a, b, k, x, y, t });
    }
    // Schemenriss: 0 im Riss verschwinden, 1 irgendwo herausrasen, 2 Treffer auf der Bahn, 3 Klauenhieb
    phantom(p) {
      const { a, b, def: d } = p, t = this.t, st = p.stage || 0, next = (at, o) => this.pending.push({ ...p, ...o, at, stage: st + 1 }); if (!a.alive) return;
      if (st === 0) {
        if (a.sh) return; const rx = p.ax + p.ux * 21, ry = p.ay + p.uy * 16 + 2;
        a.sh = { t0: t, until: t + d.gone + 0.1, x: a.x, y: a.y, rift: [rx, ry], heal: 0 }; a.kb = null; a.dash = null; a.moving = false; a.floatUntil = a.liftUntil = 0;
        this.events.push({ e: 'phantom', st, x: rx, y: ry, t }); next(t + d.gone); return;
      }
      if (st === 1) {
        const foes = this.foesOf(a); a.sh = null; if (!foes.length) { a.busyUntil = t; return; }
        const g = foes.includes(b) ? b : foes[Math.floor(this.rnd() * foes.length)]; let best = null;
        for (let i = 0; i < 36; i++) { // irgendwo: zufällige Bahnen durch das Ziel, das kurz vor dem Ende liegt; am liebsten durch viele Gegner und ganz in der Arena
          const w = this.rnd() * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), off = d.len - 4 - this.rnd() * 7, sx = g.x - c * off, sy = g.y - s * off, ex = sx + c * d.len, ey = sy + s * d.len, A = this.clampXY(sx, sy, 0.97), E = this.clampXY(ex, ey, 0.97);
          const lost = Math.hypot(A[0] - sx, A[1] - sy) + Math.hypot(E[0] - ex, E[1] - ey), n = foes.filter(f => { const q = (f.x - sx) * c + (f.y - sy) * s; return q > 4 && q < d.len + 4 && Math.abs((f.x - sx) * s - (f.y - sy) * c) <= d.w; }).length, v = n * 30 - lost * 2 + this.rnd() * 25;
          if (!best || v > best.v) best = { v, A, E };
        }
        const [sx, sy] = best.A, [ex, ey] = best.E, L = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / L, uy = (ey - sy) / L;
        a.x = sx; a.y = sy; a.st.root = 0; a.kb = null; a.dash = { x: ex, y: ey, until: t + d.rush }; a.flyUntil = t + d.rush; a.lungeT = t; a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
        this.events.push({ e: 'phantom', st, a, x: sx, y: sy, x2: ex, y2: ey, ux, uy, w: d.w, rush: d.rush, t }); next(t + d.rush, { ax: sx, ay: sy, ex, ey, ux, uy, L }); return;
      }
      if (st === 2) {
        a.x = p.ex; a.y = p.ey; a.dash = null; let n = 0; if (this.env) for (let q = 8; q <= p.L; q += 16) this.env.touch(d.k, p.ax + p.ux * q, p.ay + p.uy * q, d.w, a, d);
        for (const f of this.foesOf(a)) {
          const rx = f.x - p.ax, ry = f.y - p.ay, along = rx * p.ux + ry * p.uy, perp = rx * p.uy - ry * p.ux; if (along < -6 || along > p.L + 6 || Math.abs(perp) > d.w) continue;
          this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.8, small: true }); n++;
          if (ell(f.x, f.y, p.ex, p.ey) > d.r) { const side = perp >= 0 ? 1 : -1; this.knock(f, p.uy * side, -p.ux * side, d.knock, a); } // wer am Ende steht, wird erst vom Klauenhieb weggeschleudert
        }
        next(t + 0.08, { n }); return;
      }
      this.events.push({ e: 'strike', def: d, vis: d.vis, k: d.k, x: p.ex, y: p.ey, r: d.r, t, shake: 0.22 });
      if (!this.area(a, p.ex, p.ey, d.r, d.slash, d.knock, d) && !p.n) this.events.push({ e: 'miss', a, b, k: d.k, x: p.ex, y: p.ey, t });
    }
    ringOut(f, src) {
      if (!f.alive || f.sh) return;
      if (this.env && this.env.eig && this.env.eig.rettet && f.abyssT !== this.t && this.env.eig.rettet(f, src)) return; // M.S. Anne: ein Rettungsring zieht ihn zurück
      f.fallT = this.t; f.kb = null;
      if (src && src !== f) src.rings = (src.rings || 0) + 1;
      this.events.push({ e: 'ringout', f, a: src, x: f.x, y: f.y, t: this.t, abyss: f.abyssT === this.t });
      this.hurt(f, f.hp, 'fall', src);
    }
    hitUnit(a, b, base, def, o = {}) {
      if (!b.alive || b.sh) return 0; if (def && def.kopie) base *= def.kopie; // Imitator: nachgemacht ist schwächer
      const t = this.t, rnd = this.rnd;
      if (this.dolls.length && !o.self && !o.pop && a !== b && this.dollTakes(a, b)) return 0; // Poképuppe
      if (b.st.spiegel > t && !o.self && !o.pop && a !== b && a.alive) return this.neuSpiegel(a, b, base, def); // Seitenwechsel
      if (!o.self && !o.pop && a !== b && b.st.bubble > t && !def.pierceSh) { // Projektilschild blockt den Angriff ganz und platzt
        if (b.st.bubN > 1) { b.st.bubN--; this.events.push({ e: 'bubHit', f: b, t }); return 0; } // Rocko: hält noch
        b.st.bubble = 0; this.events.push({ e: 'pop', f: b, t, x: b.x, y: b.y });
        if (b.st.bubMir > t && !o.xs) { b.st.bubMir = 0; this.hitUnit(b, a, base, def.sx ? { ...def, sx: null } : def, { pop: true, xs: true }); } // Spiegelwand
        for (const f of this.foesOf(b)) if (ell(f.x, f.y, b.x, b.y) <= POP_R) this.hitUnit(b, f, b.dmg * POP_MUL, { k: b.k, tier: 1 }, { pop: true, small: true, area: true });
        return 0;
      }
      if (!o.self && a !== b && b.st.evade && b.st.evade.until > t && rnd() < b.st.evade.p) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); if (b.sk) this.skEvaded(b); return 0; } // ausgewichen: kein Schaden
      const ge = !o.self && a !== b && this.gloomAt(b); if (ge && rnd() < ge.def.gloomEvade) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); if (b.sk) this.skEvaded(b); return 0; } // Finsternis
      if (!o.self && a !== b && this.env && this.env.imDunkeln(b) && rnd() < 0.2) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); if (b.sk) this.skEvaded(b); return 0; } // Melanies Finsternis im Stadion
      if (b.item === 'cloak' && !o.self && a !== b && rnd() < CLOAK_P) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); if (b.sk) this.skEvaded(b); return 0; } // Düsterumhang
      if (b.sk && !o.self && a !== b && this.skEvade(b)) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); this.skEvaded(b); return 0; } // Skilltree
      if (def.miss && !o.self && !o.xs && a !== b && rnd() < def.miss) { this.events.push({ e: 'miss', a, b, k: a.k, x: b.x, y: b.y, t }); return 0; } // Wilde Krallen
      if (!o.self && a !== b && b.deflect && !b.deflected) { b.deflected = true; this.events.push({ e: 'deflect', f: b, t, x: b.x, y: b.y }); return 0; } // Jasmin: erster Treffer prallt ab
      if (!o.self && a !== b && this.zones.length && !o.area && !WARD_OPEN.has(def.arch) && (def.arch !== 'rings' || o.land) && this.wardOff(a, b, def)) return 0; // Zapfenpanzer
      let d = base * (0.9 + rnd() * 0.2), crit = false, weak = false;
      if (!o.self) {
        if ((a.ck === 'normal' || a.ck2 === 'normal') && (def.k || a.k) === 'normal') d *= 1.1; // v182: Farblos-Pokémon mit Farblos-Attacke +10 %
        const gz = this.gloomAt(a); if (gz) d *= 1 + gz.def.gloom; // Finsternis: Finsternis-Pokémon in der Fläche
        if (weakTo(b, a)) { d *= 1.5 * (a.item === 'belt' ? 1.2 : 1); weak = true; }
        if (resists(b, a)) d *= 0.8;
        if (def.vt) { d *= VT.dmg + (a.sk ? this.skVt(a) : 0) + (def.vtUp || 0); crit = true; const o = def.vtc || def; if (!o.vtDone) { o.vtDone = true; this.fullHit(a, b, def); } }
        if (def.hand) { d *= def.hand; crit = true; } // Rechte Hand
        if (def.abschlag) { d *= def.abschlag; crit = true; } // Kahili: Abschlag
        if (a.trotz && a !== b && b.hp > a.hp) d *= a.trotz; // Top 4 Melanie: stark oder schwach ist ihr gleich
        if (a.rampe && a !== b && this.star === a) d *= 1 + a.rampe; // Kamilla
        if (def.dbl && rnd() < def.dbl) { d *= 2; crit = true; } // z. B. Kreuzhieb: Chance auf doppelten Schaden
        if (def.asleep && b.st.sleep > t) { d *= def.asleep; crit = true; } // Traumfresser: gegen Schlafende
        if (a.st && a.st.rally && a.st.rally.until > t) d *= a.st.rally.mul; // Drachenbrüllen
        if (a.st && a.st.power && a.st.power.until > t) d *= a.st.power.mul; // Lydzibeere
      }
      if (!o.self && this.env) d *= this.env.dmg(a, b, def.k || a.k, o.area); // Wetter, Höhe, Haus
      if (!o.self && a.item === 'hammer' && /hammer/i.test(def.n || '')) d *= HAMMER_MUL; // Schmetterhammer
      if (!o.self && a.item === 'glove' && /schlag|fäust/i.test(def.n || '')) d *= GLOVE_MUL; // Kampfhandschuh
      if (!o.self && a.tafel && sameType(def.k || a.k, a.tafel)) d *= TAFEL_MUL; // Tafel
      if (!o.self && a.item === 'valor' && isRegel(b) && !isRegel(a)) d *= VALOR; // Reif der Tapferkeit
      if (!o.self && a.item === 'metronome') d *= 1 + METRO_UP * (a.castN || 0); // Metronom: zählt jede eingesetzte Attacke dieses Kampfes
      if (!o.self && a.lastOn) d *= 1 + a.lastUp; // Bromley: letztes stehendes Pokémon
      if (!o.self && a.rage) d *= 1 + a.rage; // Siegfried: Bonus aus K.o.s dieses Kampfes
      if (this.skOn && !o.self && a !== b) d *= this.skDmg(a, b, def, o);
      if (o.fix > d) { d = o.fix; crit = true; } // Bärenfalle: fester Anteil der max. KP
      if (def.ringCut) d *= def.ringCut; // Feenringe um den Angreifer
      if (!o.self && a.st && a.st.tired > t) d *= TIRED; // von Taras Fee-Attacke getroffen
      d *= this.guardOf(b); // Jarry, Klingenwirbel
      if (!o.self && a !== b) d *= this.resOf(b, def.k || a.k);
      if (o.area && b.item === 'areaguard') d *= AREA_CUT; // Flächenschutz
      if (!o.self && b.item === 'vest' && isShot(def)) d *= VEST_CUT; // Offensivweste
      if (!def.pierceSh) d *= shieldCut(b, t);
      d = Math.max(1, Math.round(d));
      this.events.push({ e: 'hit', a, b, k: a.k, d, crit, weak, self: !!o.self, small: !!o.small, quiet: !!o.quiet, tier: def.tier, t, x: b.x, y: b.y });
      const had = b.hp + (b.barrier || 0), cut = this.hitDef, fl = this.hitArea, tk = this.hitTick; this.hitDef = def; this.hitArea = !!o.area; this.hitTick = !!o.tick; this.hurt(b, d, crit ? 'crit' : 'hit', a); this.hitDef = cut; this.hitArea = fl; this.hitTick = tk;
      if (this.neu.length && !o.self && a !== b) this.neuHit(a, b, d, def); // Blasenkäfig
      if (!o.self) { // ein Treffer weckt, bei liegenden Flächen nur ihr erster auf diesen Gegner
        const z = this.flaeche && this.flaeche.a === a ? this.flaeche : null, W = z && (z.traf = z.traf || new Set());
        if (!W || !W.has(b)) { if (b.st.sleep > t) b.st.sleep = 0; if (W) W.add(b); }
      }
      if (def.drain && def.arch === 'proj' && !o.self && !o.pop && a !== b && a.alive) this.heal(a, Math.max(1, Math.round(Math.min(d, had) * def.drain))); // Herzschuss: heilt sich um einen Teil des Schadens
      if (def.soulUp && !b.alive && a.alive && !a.soulUp && a !== b) { a.soulUp = true; a.rage = (a.rage || 0) + def.soulUp; this.events.push({ e: 'soulUp', f: a, b, x: a.x, y: a.y, bx: b.x, by: b.y, p: def.soulUp, t }); } // Seelenraub: K.o. damit macht bis zum Kampfende stärker, höchstens einmal
      if (!o.self && !o.pop && a !== b) { // Fähigkeiten der Top 4 bei Treffern
        if (a.leech && a.alive && (def.k || a.k) === 'water') { const q = (a.leechQ || 0) + Math.max(0, had - b.hp - (b.barrier || 0)) * a.leech, h = Math.floor(q + 1e-9); a.leechQ = q - h; if (h) this.heal(a, h); } // Narcisse (Bruchteile sammeln sich an)
        this.lateHit(a, b, def);
        if (a.weaken && (def.k || a.k) === 'fairy' && b.alive && !this.magOn(b)) { if (!(b.st.tired > t)) this.events.push({ e: 'tired', f: b, t, x: b.x, y: b.y }); b.st.tired = Math.max(b.st.tired || 0, t + fxDur(b, a.weaken)); } // Tara
      }
      if (!o.self && o.fx) this.typeEffect(a, b, d, o.fx, def.k || a.k, def.typeP);
      if (!o.self && def.para && b.alive && rnd() < def.para) this.paralyze(b, undefined, a);
      if (!o.self && def.confuse && b.alive && !this.magOn(b)) b.st.conf = true; // Sanftkuss: verwirrt immer
      if (!o.self && def.gifts && def.arch !== 'trap' && b.alive && !this.magOn(b)) for (let q = 0; q < def.gifts; q++) this.addPoison(a, b); // Giftzahn
      if (a.frostN && !o.self && !o.pop && a !== b && b.alive && this.once(a, 'fro', b)) { a.frostZ = (a.frostZ || 0) + 1; if (a.frostZ % a.frostN) this.slow(null, b, fxDur(b, FROST_SLOW)); else this.iceUp(b, FROST_ICE, a); } // Top 4 Frida: je Attacke und Ziel ein Treffer
      if (a.floatP && !o.self && !o.pop && a !== b && b.alive && this.once(a, 'flt', b) && rnd() < a.floatP) { this.float(b, 1.5); this.events.push({ e: 'lifted', f: b, t, x: b.x, y: b.y }); } // Sabrina
      if (a.floatDuo && !o.self && !o.pop && a !== b && b.alive && this.once(a, 'fld', b) && this.alive().some(f => f.team === a.team && f.duoN && f.duoN !== a.duoN)) { this.float(b, a.floatDuo); this.events.push({ e: 'lifted', f: b, t, x: b.x, y: b.y }); } // Ben & Svenja: Lunastein und Sonnfel, solange beide stehen
      if (a.flingP && !o.self && !o.pop && a !== b && b.alive && (def.k || a.k) === 'fighting' && this.once(a, 'flg', b) && rnd() < a.flingP) this.flingAway(b, a, def); // Schwarzgurt-Lee
      if (a.flingKb && hasKnock(def) && !o.self && !o.pop && a !== b && b.alive && this.once(a, 'flk', b) && rnd() < a.flingKb) this.flingAway(b, a, def); // Mastrich
      if (def.abschlag && !o.self && !o.pop && a !== b && b.alive && this.once(a, 'abs', b)) this.flingAway(b, a, def); // Kahili
      if (!o.self && def.paraFix && def.arch === 'melee' && b.alive) this.paralyze(b, def.paraFix); // Bisse, Krabbhammer (Flächen: area)
      if (a.chainP && !o.self && !o.pop && a !== b && !def.bonusChain && a.alive && a.chainCast !== a.castN && rnd() < a.chainP) { // Volkner: höchstens ein Kettenblitz pro Attacke
        const g = b.alive ? b : this.foesOf(a).sort((x, y) => dist(x, b) - dist(y, b))[0];
        if (g) { a.chainCast = a.castN; this.pending.push({ at: t + 0.15, a, b: g, def: BONUS_CHAIN, x: g.x, y: g.y, ax: a.x, ay: a.y, ux: 1, uy: 0 }); }
      }
      if (b.item === 'helmet' && !o.self && a !== b && a.alive && (def.arch === 'melee' || def.arch === 'dashline' || def.arch === 'runblade' || def.arch === 'zigzag' || def.dash)) { const r = Math.max(1, Math.round(d * 0.1)); this.events.push({ e: 'thorns', a, b, d: r, t }); this.hurt(a, r, 'thorns', b); } // Dornenhelm
      if (b.item === 'luxbomb' && !o.self && a !== b && a.alive && (def.arch === 'melee' || def.arch === 'dashline' || def.arch === 'runblade' || def.arch === 'zigzag' || def.dash)) this.luxBoom(b, a); // Luxusbombe
      if (b.item === 'bait' && !o.self && a !== b && a.alive && (def.arch === 'melee' || def.arch === 'dashline' || def.arch === 'runblade' || def.arch === 'zigzag' || def.dash) && !this.magOn(a)) this.slow(null, a, BAIT_SLOW); // Klebeköder
      if (this.skOn && !o.self && !o.pop && a !== b) this.skHit(a, b, d, def, o);
      return d;
    }
    // Befreit bis zu n eigene Pokémon (auch sich selbst) in Reichweite von allen Zuständen; betroffene zuerst, dann die nächsten
    cleanse(a, n, range) {
      const t = this.t, bad = f => (f.st.burn && f.st.burn.until > t) || (f.st.poison && f.st.poison.until > t) || (f.st.fluch && f.st.fluch.until > t) || f.st.slow > t || f.st.para > t || f.st.root > t || f.st.stun > t || f.st.sleep > t || f.st.tired > t || (f.st.fear && f.st.fear.until > t) || f.st.conf;
      const own = this.alive().filter(f => (f === a || (this.sides && f.team === a.team)) && dist(f, a) <= range && bad(f));
      own.sort((f, g) => dist(f, a) - dist(g, a));
      for (const f of own.slice(0, n)) {
        f.st.burn = null; f.st.poison = null; f.st.fluch = null; f.st.fear = null; f.st.slow = 0; f.st.para = 0; f.st.root = 0; f.st.stun = 0; f.st.sleep = 0; f.st.tired = 0; f.st.conf = false;
        this.events.push({ e: 'cleanse', f, t, x: f.x, y: f.y });
      }
    }
    // Raumschlag: versetzt den Getroffenen an eine zufällige freie Stelle. Nicht im Boden, in der Luft oder schwebend
    warp(f) {
      const t = this.t; if (!f.alive || this.magOn(f) || f.sh || f.hole || f.hop || f.liftUntil > t || f.flyUntil > t) return; let b = null;
      for (let i = 0; i < 8; i++) { b = this.randomSpot(12); if (!this.rocks.some(o => ell(b[0], b[1], o.x, o.y) < (o.r || 0) + 9)) break; }
      this.events.push({ e: 'warp', f, x0: f.x, y0: f.y, x1: b[0], y1: b[1], t }); f.x = b[0]; f.y = b[1]; f.dash = null; f.kb = null; f.swim = 0; f.cell = null; f.track = 0; f.flee = null; f.retgt = 0; this.clamp(f); for (const o of this.foesOf(f)) if (o.tgt === f && !o.taunt) o.retgt = 0; // alle suchen sich neu ein Ziel
    }
    // Kamilla: Eins ihrer Pokémon steht im Rampenlicht, alle 6 s ein anderes. Ist es besiegt, wechselt das Licht sofort
    rampenlicht() {
      const t = this.t, alt = this.star; if (t < this.rampeAt && !(alt && !alt.alive)) return;
      const L = this.alive().filter(f => f.rampe), W = L.length > 1 ? L.filter(f => f !== alt) : L; this.star = W.length ? W[Math.floor(this.rnd() * W.length)] : null; this.rampeAt = t + RAMPE_T;
      if (this.star && this.star !== alt) this.events.push({ e: 'rampe', f: this.star, x: this.star.x, y: this.star.y, t });
    }
    // Enigmara: alle 10 s ein Stromschlag auf einen zufälligen Gegner, solange eins ihrer Pokémon steht
    stromschlag() {
      this.stromAt += STROM_T; const a = this.alive().find(f => f.strom); if (!a) return;
      const L = this.foesOf(a).filter(f => !(f.invulnUntil > this.t)); if (!L.length) return; const f = L[Math.floor(this.rnd() * L.length)];
      this.events.push({ e: 'strom', f, x: f.x, y: f.y, t: this.t }); this.hurt(f, Math.max(1, Math.round(f.maxHp * a.strom)), 'shock', a); if (f.alive) this.paralyze(f, fxDur(f, STROM_PARA));
    }
    // Willi: höchstens alle 8 s, sobald ein Gegner nah ist oder es eben getroffen wurde, an die freie Stelle, die am weitesten von allen Gegnern weg ist
    teleport(f) {
      const t = this.t; if (f.teleAt == null) f.teleAt = f.enterT + f.tele; if (t < f.teleAt || f.sh || f.hole || f.hop || f.liftUntil > t || f.flyUntil > t || f.busyUntil > t || f.st.stun > t || f.st.sleep > t) return;
      const foes = this.foesOf(f), nah = (x, y) => foes.reduce((m, o) => Math.min(m, Math.hypot(x - o.x, y - o.y)), 200); if (!foes.length || nah(f.x, f.y) > TELE_NAH && !(t - f.hitT < 0.5)) return;
      let b = null, q = nah(f.x, f.y) + 10; for (let i = 0; i < 16; i++) { const [x, y] = this.randomSpot(12), v = nah(x, y); if (v > q) { q = v; b = [x, y]; } } if (!b) { f.teleAt = t + 0.5; return; }
      f.teleAt = t + f.tele; this.events.push({ e: 'tele', f, x0: f.x, y0: f.y, x1: b[0], y1: b[1], t }); this.setzen(f, b);
    }
    // stellt ein Pokémon woandershin, alle suchen sich neu ein Ziel
    setzen(f, [x, y]) { f.x = x; f.y = y; f.kb = null; f.dash = null; f.cell = null; f.track = 0; f.flee = null; f.retgt = 0; for (const o of this.foesOf(f)) if (o.tgt === f && !o.taunt) o.retgt = 0; }
    // Fluchtknopf: von mehreren freien Stellen die, die am weitesten weg ist, von hier und von den Gegnern. Nicht im Boden, in der Luft oder schwebend
    eject(f) {
      const t = this.t; if (f.sh || f.hole || f.hop || f.liftUntil > t || f.flyUntil > t || f.busyUntil > t) return;
      const foes = this.foesOf(f); let b = null, q = -1;
      for (let i = 0; i < 24; i++) { const [x, y] = this.randomSpot(12), v = Math.hypot(x - f.x, y - f.y) + 0.5 * foes.reduce((m, o) => Math.min(m, Math.hypot(x - o.x, y - o.y)), 200); if (v > q) { q = v; b = [x, y]; } }
      f.ejected = true; this.events.push({ e: 'eject', f, x0: f.x, y0: f.y, x1: b[0], y1: b[1], t });
      [f.x, f.y] = b; f.kb = null; f.dash = null; f.cell = null; f.track = 0; f.flee = null; f.retgt = 0; for (const o of foes) if (o.tgt === f && !o.taunt) o.retgt = 0; // Gegner suchen sich neu ein Ziel
    }
    // Hyperheiler (Traineritem, f.cures = Aufladungen zu Kampfbeginn): alle 3 s das eigene Pokémon mit dem schlimmsten Zustand. Trifft es niemanden, wartet er
    // Von Hand (Jan, 31.12.2026): this.hand = {potion, cure} schaltet das Selbstauslösen ab, dafür ruft die Oberfläche nutze(k, f) auf
    trankDa(f) { return !!f.potion && this.potUsed.length < (f.potAuf || 1); } // f.potAuf = Aufladungen des Tranks zu Kampfbeginn (Center-Dame 2), potUsed = wer getrunken hat
    zustand(f) { // schlimmster Zustand von f als Zahl, 0 = am schlimmsten, −1 = keiner
      const t = this.t, q = f.st; return [q.stun > t, q.sleep > t, q.fear && q.fear.until > t, q.poison && q.poison.until > t, q.burn && q.burn.until > t, q.conf, q.para > t, q.root > t, q.slow > t + 1].findIndex(Boolean); // Sumpf (0,6 s, solange man darin steht) zählt nicht
    }
    kannNutzen(k, f) { return !this.done && f.alive && f.hp > 0 && !f.sh && (k === 'potion' ? this.trankDa(f) && f.hp < f.maxHp : f.cures > this.cureN && this.zustand(f) >= 0); }
    nutze(k, f) { if (!this.kannNutzen(k, f)) return false; if (k === 'potion') this.trinke(f); else this.heile(f); return true; }
    trinke(b) { // Trank bis Top-Genesung
      const T = TRANK[b.potion - 1]; this.potUsed.push(b.cid || b.id); this.events.push({ e: 'tonic', k: 'potion', f: b, t: this.t, T }); this.heal(b, Math.round(b.maxHp * T.heal));
      if (T.frei) { this.cleanse(b, 1, 0); b.st.frost = b.st.iced = 0; }
    }
    heile(b) { this.cureN++; this.cureAt = this.t + CURE_EVERY; this.events.push({ e: 'tonic', k: 'cure', f: b, t: this.t }); this.cleanse(b, 1, 0); b.st.frost = b.st.iced = 0; }
    autoCure() {
      if (this.hand && this.hand.cure) return;
      const own = this.alive().filter(f => f.cures > this.cureN && !f.sh); let b = null, w = 9;
      for (const f of own) {
        const i = this.zustand(f);
        if (i >= 0 && (i < w || (i === w && f.hp / f.maxHp < b.hp / b.maxHp))) { b = f; w = i; }
      }
      if (b) this.heile(b);
    }
    // Lebenstau: sich selbst und das nächste andere eigene Pokémon mit einem Zustand von je einem Zustand befreien. Reihenfolge: der schlimmste zuerst
    cleanseOne(a, range) {
      const t = this.t, one = f => {
        const q = f.st, on = k => (k === 'burn' || k === 'poison' || k === 'fear' ? !!q[k] && q[k].until > t : k === 'conf' ? !!q.conf : q[k] > t), k = ['stun', 'sleep', 'fear', 'poison', 'burn', 'conf', 'para', 'root', 'slow'].find(on);
        if (!k) return false;
        if (k === 'burn' || k === 'poison' || k === 'fear') q[k] = null; else if (k === 'conf') q.conf = false; else q[k] = 0;
        if (k === 'stun') q.root = q.frost = q.iced = 0; // Betäuben und Einfrieren halten zugleich fest
        this.events.push({ e: 'cleanse', f, t, x: f.x, y: f.y }); return true;
      };
      one(a);
      if (this.sides) this.alive().filter(f => f !== a && f.team === a.team && dist(f, a) <= range).sort((f, g) => dist(f, a) - dist(g, a)).some(one);
    }
    // Schlaf: bleibt an Ort und Stelle, setzt keine Attacken ein, Abklingzeiten laufen nicht weiter. Ein Treffer weckt, bei Flächen nur ihr erster (hitUnit), Gift und Verbrennung nicht. Wer gerade eine Attacke ausführt, schläft noch nicht ein
    sleep(f, dur = SLEEP_T, by) {
      const t = this.t; if (!f.alive || f.sh || f.hole || f.hop || this.magOn(f) || f.busyUntil > t || (f.dash && f.dash.until > t) || this.pending.some(p => p.a === f && p.c)) return false;
      if (!(f.st.sleep > t)) this.events.push({ e: 'sleep', f, by, t });
      f.st.sleep = Math.max(f.st.sleep || 0, t + dur); f.dodgeUntil = 0; return true;
    }
    // Abklingzeiten anhalten: alles, was noch lädt, rückt um dt nach hinten
    pauseCd(f, dt) {
      f.next += dt; if (f.mirNext) f.mirNext += dt; if (f.tat) for (const k in f.tat) f.tat[k] += dt;
      for (const m of f.moves) if (m.next != null) m.next += dt;
    }
    paralyze(b, dur, by) { const t = this.t; dur = dur ?? (by && by.sk && by.sk.E2 ? PARA_LONG : PARA_DUR); if (this.magOn(b)) return; if (!(b.st.para > t)) this.events.push({ e: 'para', f: b, t }); b.st.para = Math.max(b.st.para || 0, t + dur); } // dur: kürzere Lähmung (z. B. Hammer 2 s)
    // Heilt das nächste andere eigene Pokémon (nie sich selbst; ohne Verbündete: nur Schaden)
    allyHeal(a, pct, d) {
      const al = this.alive().filter(f => f !== a && (this.sides ? f.team === a.team : false));
      if (!al.length) return;
      if (d && d.allyN > 1) { // Fürsorge mit Skill: die nächsten allyN; mit A3 die mit den wenigsten KP (auch sich selbst)
        const low = a.sk && a.sk.A3, L = (low ? [...al, a].filter(f => !f.sh).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp) : al.sort((x, y) => dist(x, a) - dist(y, a))).slice(0, d.allyN);
        for (const f of L) { this.events.push({ e: 'allyHeal', a, f, t: this.t }); this.heal(f, Math.round(f.maxHp * pct), a, true); } return;
      }
      const f = al.reduce((m, x) => dist(x, a) < dist(m, a) ? x : m);
      this.events.push({ e: 'allyHeal', a, f, t: this.t });
      this.heal(f, Math.round(f.maxHp * pct), a);
    }
    // Typ-Effekte: Chance je Treffer siehe typeChance, dann in voller Stärke (Einfrieren bei Eis: 60 % davon)
    typeEffect(a, b, d, ch, k = a.k, p) {
      const t = this.t, rnd = this.rnd;
      if (p !== 1 && !sameType(a.ck, k) && !(a.ck2 && sameType(a.ck2, k)) && !(a.sk && a.sk[SK.TYP_SK[k]])) return; // nur beim eigenen Typ, mit Mutation auch beim Typ des Skills
      if (!(ch > 0) || rnd() >= typeChance(k, p) + (a.sk && a.sk[SK.TYP_SK[k]] && p !== 0 ? 0.17 : 0)) return;
      ch = 1; if (this.magOn(b) && ['fire', 'water', 'ice', 'electric', 'psychic', 'dark'].includes(k)) return;
      switch (k) {
        case 'fire': if (b.alive) this.burnUp(b, a); break; // Verbrennung: 4 % max. KP pro Sekunde, erneut = nur länger
        case 'water': this.slow(a, b, 4); break;
        case 'ice': this.slow(a, b, 4); if (b.alive && rnd() < 0.6) { b.st.root = Math.max(b.st.root || 0, t + 0.4); b.st.frost = Math.max(b.st.frost || 0, t + 0.4); } break; // kann kurz einfrieren (0,4 s)
        case 'grass': { const q = (a.sap || 0) + d * (a.sk && a.sk.P1 ? GRASS_P1 : GRASS_HEAL), h = Math.floor(q + 1e-9); a.sap = q - h; if (h) this.heal(a, h); break; } // Bruchteile kleiner Treffer sammeln sich an
        case 'electric': if (b.alive) this.paralyze(b, undefined, a); break; // `PARA_DUR`
        case 'psychic': b.st.conf = true; break;
        case 'dark': this.addPoison(a, b); break; // Vergiftung stapelt: 1 % der max. KP pro Stapel und Sekunde
        case 'metal': if (!STEEL_START) a.st.steel = t + 4; break; // seit dem Skilltree startet Metall mit Stahlpanzer
        case 'fairy': this.heal(a, Math.max(1, Math.round(a.maxHp * (a.sk && a.sk.A1 ? 0.07 : FAIRY_HEAL))), a); break;
      }
    }
    // Fläche: alle Gegner im Radius, Schaden fällt zum Rand ab, Rückstoß nach außen
    area(a, x, y, r, mult, knock, def, extra = {}) {
      let n = 0; if (a.sk && a.sk.A6) this.skWipe(a, x, y, r);
      if (this.env) this.env.touch(def.k || a.k, x, y, r, a, def);
      if (this.turm && this.wandT !== this.t) this.hitP = { x, y, t: this.t };
      for (const o of [...this.rocks]) if (o.hp > 0 && !(o.kind === 'turm' && this.wandT === this.t) && Math.hypot(o.x - x, (o.y - y) / 0.75) <= r + o.r) this.hitObst(o, a.dmg * mult * 0.8, a, def.k || a.k); // Flächen beschädigen Hindernisse
      for (const f of this.foesOf(a)) {
        const dd = ell(f.x, f.y, x, y); if (dd > r) continue; if (extra.seen) { if (extra.seen.has(f)) continue; extra.seen.add(f); }
        const fall = def.core ? (dd <= r * def.core ? def.coreMult / def.mult : 1) : def.flat ? 1 : 1 - 0.4 * (dd / r), m = extra.lifted === f ? 1.25 : 1;
        const hd = this.hitUnit(a, f, a.dmg * mult * fall * m, def, { fx: 0.5, small: true, area: true }); if (this.spared(f)) { n++; continue; } if (def.burnHit && hd > 0 && f.alive && !this.magOn(f)) this.burnUp(f, a); if (def.poisonAll && hd > 0) this.addPoison(a, f); if (def.cdPlus && hd > 0 && f.alive) this.delayAll(f, def.cdPlus);
        const l = Math.hypot(f.x - x, f.y - y) || 1; this.knockHit(f, (f.x - x) / l || (this.rnd() - 0.5), (f.y - y) / l, knock || 0, a, def, hd);
        if (def.stun && (def.arch === 'aoe' || def.arch === 'multi') && (!def.stunP || this.rnd() < def.stunP) && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, this.t + def.stun); f.st.root = Math.max(f.st.root || 0, this.t + def.stun); f.dash = null; } // Felsgrab: betäubt, der Rückstoß läuft noch aus
        if (def.sleepAim && extra.aim === f && hd > 0) this.sleep(f, def.sleepAim, a); // Feenstaub: nur das Ziel
        if (def.fear && hd > 0 && f.alive && !this.magOn(f)) { f.st.fear = { until: this.t + fxDur(f, def.fear), by: a }; this.events.push({ e: 'fear', f, t: this.t }); }
        if (def.root) f.st.root = this.t + (typeof def.root === 'number' ? def.root : 0.6);
        if (def.paraFix && f.alive) this.paralyze(f, def.paraFix);
        if (def.slowFor && f.alive) this.slow(a, f, def.slowFor); // z. B. Erdbeben: kurz verlangsamt // Hammer-Attacken: lähmen sicher für kurze Zeit
        if (def.floatFor && hd > 0 && f.alive && (!def.floatCh || this.rnd() < def.floatCh)) { this.float(f, def.floatFor); this.events.push({ e: 'lifted', f, t: this.t, x: f.x, y: f.y }); } // Zukunftssicht: kurz schweben, ohne Absturzschaden; Mondgewalt nur mit 20 % Chance (floatCh, je Gegner)
        if (def.levitate && f.alive) { // Schwebebann: hochheben, festhalten, nach Ablauf herunterschmettern
          this.float(f, def.levitate);
          this.pending.push({ slamUnit: f, at: f.floatUntil, a, def });
        }
        n++;
      }
      return n;
    }
    // Strahl an Spiegelblase oder Magnetsalve: abgeprallt oder abgebogen geht er mit der Reststrecke weiter
    beamTurn(p, F, { d, pk, base, len, full, x2, y2 }) {
      const { a, b } = p, t = this.t;
      if (F.mir) { // abgeprallt: Reststrecke, gehört jetzt der Blase
        const dir = F.par ? this.backTo(x2, y2, a) : this.bounceDir(F.f, x2, y2, p.ux, p.uy) || [-p.ux, -p.uy]; const bn = F.par || p.up && F.f.mir.d.bounce > 1 ? 1 : F.f.mir.d.bounce; if (F.par) this.parried(F.f); else this.mirHit(F.f, x2, y2);
        this.pending.push({ at: t, a: F.f, b: a, def: d, k: pk, ax: x2, ay: y2, ux: dir[0], uy: dir[1], x: a.x, y: a.y, len: F.par ? full : Math.max(50, full - len), base: base * bn, up: p.up || bn > 1, bent: (p.bent || 0) + 1 });
      } else { const l = Math.hypot(F.f.x - x2, F.f.y - y2) || 1; this.pending.push({ at: t, a, b: F.f, def: d, k: pk, ax: x2, ay: y2, ux: (F.f.x - x2) / l, uy: (F.f.y - y2) / l, x: F.f.x, y: F.f.y, len: l + 6, base, up: p.up, bent: (p.bent || 0) + 1, mag: true, skip: F.hit }); }
    }
    // Tsunami: die Wellenfront rollt über das Feld und trifft jeden einmal, sobald sie ihn erreicht. Rollt weiter, auch wenn der Anwender besiegt ist
    tide(p) {
      const { a, def: d } = p, t = this.t, q = Math.min(1, (t - p.tide) / (d.glide ? Math.max(0.05, p.len / d.glide) : d.tempo ? p.len / d.tempo : d.roll)), front = q * p.len, k = a.k; a.k = p.k;
      if (d.tear) this.crush(p, front);
      for (const f of this.foesOf(a)) {
        const rx = f.x - p.ax, ry = f.y - p.ay, along = rx * p.ux + ry * p.uy; if (p.met.has(f) || along < Math.max(0, front - (d.glide ? 45 : 20)) || along > Math.min(p.len, front + 6) || Math.abs(rx * p.uy - ry * p.ux) > d.w) continue;
        p.met.add(f); if (d.tear) this.unshield(f); const hd = this.hitUnit(a, f, p.base * d.mult, d, { fx: 0.6, small: true }); this.knock(f, p.ux, p.uy, d.knock || 0, a); if (d.slowFor && hd > 0 && f.alive) this.slow(a, f, d.slowFor); if (d.cdPlus && hd > 0 && f.alive) this.delayAll(f, d.cdPlus, false, d.vis === 'beamTime');
        if (d.stun && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); f.dash = null; } // Zeitenlärm: betäubt kurz
        if (d.warp && hd > 0 && f.alive && this.rnd() < d.warp) this.warp(f);
      }
      if (d.crush) this.crush(p, front);
      if (d.rend) { const seen = p.obst = p.obst || new Set(); for (const o of [...this.rocks]) { const rx = o.x - p.ax, ry = o.y - p.ay, al = rx * p.ux + ry * p.uy; if (!(o.hp > 0) || seen.has(o) || al < 0 || al > front || Math.abs(rx * p.uy - ry * p.ux) > d.w + o.r) continue; seen.add(o); this.hitObst(o, p.base * d.mult, a, d.k); } } // Raumschlag und Zeitenlärm gehen durch Hindernisse und beschädigen sie dabei
      if (d.glide && q >= 1) this.glideEnd(p);
      a.k = k;
      if (q < 1) this.pending.push({ ...p, at: t });
      else if (!p.met.size && !p.F && !p.dl && !p.bent) this.events.push({ e: 'miss', a, b: p.b, k: p.k, x: p.ax + p.ux * Math.min(150, p.len * 0.6), y: p.ay + p.uy * Math.min(150, p.len * 0.6), t, quiet: true });
    }
    // Blubbstrahl: die Blasen sind am Ende der Strecke angekommen und treffen, was sie dort aufhält
    glideEnd(p) {
      const { a, def: d, F, len } = p, dmg = p.base * (d.mult || 1), x2 = p.ax + p.ux * len, y2 = p.ay + p.uy * len;
      for (const [o, wand] of p.late) { if (!this.rocks.includes(o)) continue; if (wand) { wand.t = this.t; this.hitP = wand; } if (this.env && o.mirror) this.env.mirror(o, a, d, dmg); this.hitObst(o, dmg, a, d.k || p.k); }
      if (p.dl) this.dollHit(p.dl.D);
      if (d.vis === 'beamTime') this.events.push({ e: 'strike', def: d, vis: 'timeHit', k: p.k, x: x2, y: y2, r: d.w, t: this.t, shake: d.shake, flash: d.flash }); // der große Einschlag kommt erst, wenn der Strahl da ist
      if (!F || F.mir && !F.par && !F.f.mir) return; // Spiegelblase ist inzwischen weg
      F.hit = p.met; this.beamTurn(p, F, { d, pk: p.k, base: p.base, len, full: p.full, x2, y2 });
    }
    // Stahlwalze und Raumschlag (tear): beendet, was die Front gerade berührt (front = Weg bis hierher). Raumschlag auch, was am Körper hängt, Spiegelblasen und fliegende Schüsse
    crush(p, front) {
      const { a, def: d } = p, t = this.t, on = (x, y, rx, ry) => { const q = Math.max(Math.max(0, front - 14), Math.min(front, (x - p.ax) * p.ux + (y - p.ay) * p.uy)); return Math.hypot((x - p.ax - p.ux * q) / (rx + d.w), (y - p.ay - p.uy * q) / (ry + d.w * 0.75)) < 1; };
      const done = (x, y, r, k, quiet) => this.events.push({ e: 'crush', x, y, r, k, t, tear: !!d.tear, quiet: !!quiet });
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i], D = z.def; if (!this.isFoe(a, z.a) || (z.attach || D.blades) && !d.tear) continue;
        let hit = false, x = z.x, y = z.y; if (z.lane) { const l = z.lane, [q0, q1] = this.laneSpan(z); for (let q = q0; q <= q1 && !hit; q += 10) { x = l.x + l.ux * q; y = l.y + l.uy * q; hit = on(x, y, D.w, D.w); } } else hit = on(x, y, z.r * (D.wide || 1), z.r * 0.75);
        if (hit) { this.zones.splice(i, 1); this.unzone(z); done(x, y, z.lane ? D.w : z.r, D.k || z.a.k); }
      }
      if (this.neu.length) this.neuCrush(a, on, done, !!d.tear);
      for (let i = this.bonds.length - 1; i >= 0; i--) { // Schattenfesseln: sobald das Dreieck steht
        const q = this.bonds[i]; if (!q.lit || !this.isFoe(a, q.a)) continue; let at = null;
        for (let j = 0; j < 3 && !at; j++) { const [x, y] = q.pts[j], [X, Y] = q.pts[(j + 1) % 3]; for (let u = 0; u <= 1; u += 0.08) if (on(x + (X - x) * u, y + (Y - y) * u, q.def.w, q.def.w)) { at = [x + (X - x) * u, y + (Y - y) * u]; break; } }
        if (at) { this.bonds.splice(i, 1); done(at[0], at[1], 24, 'dark'); }
      }
      if (this.env) { this.env.crush(on, done); if (!d.tear && !(p.tq > front - 14)) { p.tq = front; this.env.touch(d.k, p.ax + p.ux * front, p.ay + p.uy * front, d.w, a); } } // ohne def: sonst bräche ihr Gewicht das Eis im Gletscher zu kaltem Wasser
      if (d.tear) {
        for (const f of this.foesOf(a)) {
          if (f.mir && on(f.x, f.y, f.mir.r, f.mir.r * 0.75)) this.unmirror(f);
          if (f.kreis && f.kreis.until > t && on(f.x, f.y, f.kreis.r, f.kreis.r * 0.52)) this.uhrWeg(f); // Uhr von Zeitenlärm
        }
        for (let i = this.dolls.length - 1; i >= 0; i--) { const D = this.dolls[i]; if (this.isFoe(a, D.f) && on(D.x, D.y, D.r, D.r)) { this.dolls.splice(i, 1); this.events.push({ e: 'dollEnd', x: D.x, y: D.y, t }); } }
        for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; if (this.isFoe(a, s.a) && on(s.x, s.y, 5, 5)) { this.shots.splice(i, 1); done(s.x, s.y, 14, s.k || s.a.k, true); } }
        for (const q of this.pending) { // einfache Geschosse unterwegs
          if (!q.def || q.def.arch !== 'proj' || q.t0 == null || t < q.t0 || q.at <= t || !this.isFoe(a, q.a)) continue; const u = (t - q.t0) / (q.at - q.t0 || 1), x = q.ax + (q.x - q.ax) * u, y = q.ay + (q.y - q.ay) * u;
          if (on(x, y, 3, 3)) { q.torn = true; this.events.push({ e: 'shotCut', c: q.c }); done(x, y, 14, q.k || q.a.k, true); }
        }
        return;
      }
      const seen = p.obst = p.obst || new Set(); for (const o of [...this.rocks]) if (o.hp > 0 && !seen.has(o) && on(o.x, o.y, o.r, o.r)) { seen.add(o); this.hitObst(o, p.base * d.mult, a, d.k); }
    }
    // Nachspiel einer vorzeitig beendeten Fläche, die am Anwender hängt: Klingen laden ab jetzt nach, die Flammenmähne treibt nicht mehr an
    unzone(z) {
      const a = z.a, t = this.t, d = z.def;
      if (d.aura) { a.auraOn = null; if (a.st.swift && a.st.swift.fire) a.st.swift = null; }
      if (d.blades && a.alive) { z.left = 0; this.bladeHits(z, []); }
    }
    unmirror(f) { const m = f.mir; f.mir = null; this.events.push(m.n ? { e: 'crush', x: f.x, y: f.y, r: m.r, k: 'metal', t: this.t, tear: true } : { e: 'mirPop', x: f.x, y: f.y, r: m.r, t: this.t }); } // ohne den Schaden vom Platzen
    // Raumschlag: beendet alles, was diesen Gegner gerade schützt, bevor der Treffer zählt. Dauerhafter Schutz (Items, Resistenz) und Ausweichen bleiben
    unshield(f) {
      const t = this.t, q = f.st; let n = 0;
      for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i]; if (z.a === f && (z.attach || z.def.blades)) { this.zones.splice(i, 1); this.unzone(z); n++; } }
      if (f.mir) { this.unmirror(f); n++; }
      if (this.magOn(f)) { f.mag = null; f.holdUntil = f.busyUntil = t; n++; } // Magnetsalve: die Kugeln kommen nicht mehr
      for (const s of ['bubble', 'bubMir', 'shield', 'lingan', 'steel', 'spiegel']) if (q[s] > t) { q[s] = 0; n++; }
      if (f.barrier > 0) { f.barrier = 0; f.rausch = 0; n++; }
      if (f.deflect && !f.deflected) { f.deflected = true; n++; }
      this.dolls = this.dolls.filter(D => { if (D.f !== f) return true; n++; this.events.push({ e: 'dollEnd', x: D.x, y: D.y, t }); return false; });
      if (n) this.events.push({ e: 'unshield', f, t, x: f.x, y: f.y });
    }
    resolve(p) {
      if (p.torn) return; // Geschoss vom Raumschlag zerschnitten
      if (p.sk) return this.skResolve(p);
      if (p.tide) return this.tide(p);
      if (p.def && p.def.neu && this.neuResolve(p)) return;
      if (p.maw) { // Bärenfalle: verschlungen, auch durch Fokusband und Schilde hindurch ('fall')
        const f = p.b; if (!f.alive) return;
        f.mawT = this.t; f.invulnUntil = 0; f.sh = null; this.hurt(f, f.hp, 'fall', p.a); return;
      }
      if (p.hand) { // Rechte Hand kommt an: heilt sofort, der doppelte Schaden wartet auf die nächste Attacke
        const f = p.b; f.handIn = null; if (!f.alive) return;
        f.hand = { t0: this.t, mul: p.def.handMul, a: p.a }; this.events.push({ e: 'handOn', f, t: this.t }); this.heal(f, Math.max(1, Math.round(f.maxHp * p.def.handHeal)), p.a); return;
      }
      if (p.treeHit) { // umgestürzter Baum: 20 % der max. KP Schaden und 0,5 s betäubt, egal welches Team
        const t = this.t;
        for (const f of this.alive()) {
          const along = (f.x - p.x) * p.dir; if (along < -4 || along > (p.tower ? TOWER_LEN : p.len || TREE_LEN) || Math.abs(f.y - p.y) > (p.tower ? 13 : 11)) continue;
          const dmg = Math.max(1, Math.round(f.maxHp * TREE_DMG)); this.hurt(f, dmg, 'tree', null);
          if (f.alive) { f.st.stun = Math.max(f.st.stun || 0, t + TREE_STUN); f.st.root = Math.max(f.st.root || 0, t + TREE_STUN); f.kb = null; f.dash = null; }
        }
        this.events.push({ e: 'treeland', x: p.x + p.dir * TREE_LEN * 0.6, y: p.y, t, stone: !!p.stone, ice: !!p.ice, wood: !!p.wood, shroom: !!p.shroom, tower: !!p.tower });
        if (p.tower && this.env) this.env.towerDown(p);
        return;
      }
      const { a, b, def: d } = p, t = this.t;
      if (p.bomb) { // Tremendous Bomb: Explosion an der Trefferstelle, löst selbst keine weitere aus
        this.events.push({ e: 'strike', def: d, vis: d.vis, k: d.k, x: p.x, y: p.y, r: d.r, t, shake: d.shake });
        this.bombing = true; this.area(a, p.x, p.y, d.r, d.mult, 0, d); this.bombing = false; return;
      }
      if (d.arch === 'phantom') return this.phantom(p);
      if (p.hop) return this.zipHit(p);
      if (p.chargeEnd) { // fertig aufgeladen: aufs Ziel, ist es weg, auf den nächsten Gegner
        if (!a.alive || a.sh) return;
        const g = d.arch === 'runblade' ? this.runAim(a, d) : b.alive && !b.sh ? b : this.foesOf(a).sort((x, y) => dist(x, a) - dist(y, a))[0]; if (!g) return;
        const k = a.k; a.k = p.k; a.lungeT = t; this.launch(a, g, d); a.k = k; return; // a.k: Attacke des Aufladens, nicht die inzwischen gewählte
      }
      if (d.arch === 'zigzag') { const k = a.k; a.k = p.k; this.zigzag(p); a.k = k; return; }
      if (d.arch === 'runblade') { const k = a.k; a.k = p.k; this.runblade(p); a.k = k; return; } // a.k: Attacke des Aufladens
      if (p.trapThen) { const f = p.trapThen; if (!f.alive || f.sh || this.magOn(f)) return;
        if (d.floatAfter) this.float(f, d.floatAfter);
        if (d.iceAfter) { const u = t + d.iceAfter, q = f.st; q.stun = Math.max(q.stun || 0, u); q.root = Math.max(q.root || 0, u); q.frost = Math.max(q.frost || 0, u); q.iced = Math.max(q.iced || 0, u); this.iceFrom(f, a); f.kb = null; f.dash = null; this.events.push({ e: 'freeze', f, x: f.x, y: f.y, t }); }
        return; }
      if (p.tossEnd) { const f = p.tossEnd; if (!f.alive || f.fallT) return; f.dash = null; f.st.root = Math.max(f.st.root || 0, p.stun); this.events.push({ e: 'crash', f, x: f.x, y: f.y, t }); this.hurt(f, Math.max(1, Math.round(f.maxHp * d.tossHp)), 'crash', a); return; } // Spitzsteine: Aufprall
      if (p.slamUnit) { const u = p.slamUnit; if (!u.alive) return; this.events.push({ e: 'strike', def: d, vis: 'slam', k: d.k, x: u.x, y: u.y, r: 14, t, small: true }); this.hitUnit(a, u, a.dmg * d.slam, d, { fx: 0.5, area: true }); u.st.root = t + 0.5; if (d.slamR) for (const f of this.foesOf(a)) if (f !== u && ell(f.x, f.y, u.x, u.y) <= d.slamR) this.hitUnit(a, f, a.dmg * d.slam, d, { fx: 0.5, area: true, xs: true }); return; }
      if (p.soul) { // Seelenketten: Karte fügt sich zusammen, Ziel verliert einen festen Anteil seiner max. KP
        if (!b.alive) return;
        if (b.deflect && !b.deflected) { b.deflected = true; this.events.push({ e: 'deflect', f: b, t, x: b.x, y: b.y }); return; }
        const dmg = this.soulDmg(a, b, d, t);
        if (this.soulKills(a, b, d, t)) { if (!b.exec) this.soulLift(b, t); } // tödlich: wird in der Luft zerrissen (drawExec)
        else { if (b.exec) b.exec.back = t; this.events.push({ e: 'strike', def: d, vis: 'soulSnap', k: d.k, x: b.x, y: b.y, r: 16, t, big: true, shake: d.shake, flash: d.flash }); }
        this.events.push({ e: 'hit', a, b, k: a.k, d: dmg, crit: false, weak: false, self: false, small: false, quiet: false, tier: d.tier, t, x: b.x, y: b.y });
        this.hurt(b, dmg, 'hit', a);
        if (b.alive) this.typeEffect(a, b, dmg, 1, 'psychic'); this.lateHit(a, b, d);
        return;
      }
      if (p.sub) { // einzelner Einschlag eines Regens
        this.events.push({ e: 'strike', def: d, vis: p.vis || d.vis, k: d.k, x: p.x, y: p.y, r: d.sr, t, small: true }); if (d.starLuck && p.c) this.starlight(a, d, p.c.x, p.c.y);
        const n = this.area(a, p.x, p.y, d.sr, p.mult ?? d.mult, p.knock ?? d.knock, d);
        if (d.healHit && n) this.heal(a, Math.max(1, Math.round(a.maxHp * d.healHit))); // Urteilskraft: jedes Licht, das trifft, heilt Arceus
        return;
      }
      if (p.final) {
        const f = d.final;
        this.events.push({ e: 'strike', def: d, vis: f.vis, k: d.k, x: p.x, y: p.y, r: f.r, t, big: true, shake: d.shake, flash: d.flash });
        const n = this.area(a, p.x, p.y, f.r, f.mult, f.knock, d);
        if (d.heal && n) this.heal(a, Math.round(a.maxHp * d.heal), a);
        return;
      }
      if (p.ctrEnd) {
        const lost = a.ctr ? a.ctr.lost : 0; a.ctr = null; if (!a.alive || a.sh) return;
        const near = this.foesOf(a).sort((x, y) => dist(x, a) - dist(y, a))[0], g = b.alive && !b.sh && dist(b, a) <= d.len ? b : near; if (!g) return;
        const l = Math.hypot(g.x - a.x, g.y - a.y) || 1, k = a.k; a.lungeT = t; a.lungeX = Math.sign(g.x - a.x); a.lungeY = Math.sign(g.y - a.y); a.k = p.k;
        this.resolve({ a, b: g, def: d, k: p.k, x: g.x, y: g.y, ax: a.x, ay: a.y, ux: (g.x - a.x) / l, uy: (g.y - a.y) / l, total: a.dmg * d.mult + lost, lost: Math.min(1, lost / a.maxHp) }); a.k = k; return;
      }
      if (p.magEnd) { if (a.alive) this.magFire(a, d); a.mag = null; return; }
      if (!a.alive && d.arch !== 'multi') return;
      let hits = 0;
      switch (d.arch) {
        case 'proj': {
          const wand = this.turm && (p.wand || this.turm.halt(p.ax, p.ay, p.x, p.y)); if (wand) { wand.t = t; this.hitP = wand; this.hitObst(this.turm.fels, a.dmg * (d.mult ?? 1), a, d.k || a.k); return; } // Turm-Arena: Die Mauer fängt es ab
          const rock = this.rocks.find(o => { if (o.low || o.kind === 'turm') return false; /* niedrig (Brunnen): Geschosse fliegen darüber */ const vx = p.x - p.ax, vy = p.y - p.ay, L = vx * vx + vy * vy || 1, q = Math.max(0, Math.min(1, ((o.x - p.ax) * vx + (o.y - p.ay) * vy) / L)); return Math.hypot(p.ax + vx * q - o.x, p.ay + vy * q - o.y) < o.r; });
          if (rock) { this.events.push({ e: 'blocked', k: a.k, x: rock.x, y: rock.y, t }); if (this.env) { this.env.touch(d.k || a.k, rock.x, rock.y, 4, a, d); if (rock.mirror) this.env.mirror(rock, a, d, a.dmg * (d.mult ?? 1)); } this.hitObst(rock, a.dmg, a, d.k || a.k); return; }
          if (this.env) { this.env.touch(d.k || a.k, p.x, p.y, 6, a, d); if (b.alive && this.rnd() < this.env.hide(b)) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; } } // hohes Gras und Dampf verstecken
          if (!b.alive || (!d.sure && (Math.hypot(b.x - p.x, b.y - p.y) > HIT_R + (d.fat || 0) || this.rnd() < BASE_MISS))) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; }
          if (this.parry(b, p)) { // Poppy
            const l = Math.hypot(p.x - p.ax, p.y - p.ay) || 1, ux = (p.x - p.ax) / l, uy = (p.y - p.ay) / l, x = b.x - ux * 6, y = b.y - uy * 6, s = { free: true, a, def: d, k: d.k || p.k, x, y, ox: p.ax, oy: p.ay, ux, uy, t0: t, dmg: a.dmg * (d.mult ?? 1), sp: d.pspeed || PSPEED[d.k || p.k] || 150, left: 260 };
            this.bounced(s, b, this.backTo(x, y, a), 1); this.shots.push(s); return;
          }
          const shot = d.volley && d.fullEach && !d.vt && this.rnd() < d.full ? { ...d, vt: true, vtc: p.vtc } : d; // Rasierblatt: jedes Blatt würfelt selbst, die Abklingzeit sinkt je Einsatz nur einmal
          const hd = this.hitUnit(a, b, a.dmg * (d.mult ?? 1), shot, { fx: 1 }); hits = 1;
          if (d.stun && hd > 0 && b.alive) { b.st.stun = Math.max(b.st.stun || 0, t + d.stun); b.st.root = Math.max(b.st.root || 0, t + d.stun); if (!this.flung(b)) b.kb = null; b.dash = null; } // betäubt (z. B. Steinwurf)
          break;
        }
        case 'melee': {
          if (d.back && a.alive && (a.item === 'heavy' || !(a.st.stun > t))) { a.kb = null; a.dash = { x: p.ax, y: p.ay, until: t + d.back }; a.leapT0 = t; a.leapT1 = a.flyUntil = t + d.back; } // Kehrtwende: zurück durch die Luft, auch wenn der Treffer danebengeht
          if (!b.alive || dist(a, b) > (d.range || 34) + 16 || (!p.nth && this.rnd() < BASE_MISS)) { this.events.push({ e: 'miss', a, b, k: a.k, x: b.x, y: b.y, t }); return; }
          if (d.claw && !p.vtc) p.vtc = {}; // jeder Hieb würfelt den Volltreffer selbst, die Abklingzeit sinkt je Einsatz nur einmal
          const hitDef = d.claw && d.fullEach && !d.vt && this.rnd() < d.full ? { ...d, vt: true, vtc: p.vtc } : d;
          const nth = p.nth || 0, cn = d.claw ? p.cn || d.claw[0] + Math.floor(this.rnd() * (d.claw[1] - d.claw[0] + 1)) : 1; if (nth + 1 < cn) this.pending.push({ ...p, at: t + CLAW_GAP, nth: nth + 1, cn }); // Kratzfurie: 3 bis 5 Hiebe, Rückstoß erst beim letzten
          const l = dist(a, b) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: b.x, y: b.y, ax: a.x, ay: a.y, ux, uy, alt: ((a.castN || 0) + nth) % 2, r: 12, t, shake: d.shake });
          const hd = this.hitUnit(a, b, a.dmg * d.mult * (d.lowBonus && b.hp < b.maxHp * 0.5 ? 1 + d.lowBonus : 1) * (d.rage ? 1 + d.rage * Math.max(0, (a.rageN || 1) - 1) : 1), hitDef, { fx: 1, small: !!d.claw }); if (nth + 1 >= cn) this.knockHit(b, ux, uy, d.knock, a, d, hd); hits = 1; if (this.env) this.env.touch(d.k || a.k, b.x, b.y, 8, a, d);
          if (d.stun && b.alive && !this.spared(b)) { b.st.stun = Math.max(b.st.stun || 0, t + d.stun); b.st.root = Math.max(b.st.root || 0, t + d.stun); b.dash = null; } // betäubt: kann sich nicht bewegen und nicht angreifen (Rück- oder Heranziehen läuft noch aus)
          break;
        }
        case 'beam': {
          const pk = p.k || a.k, base = p.base ?? a.dmg * (d.shieldUp && (a.st.shield > t || a.st.steel > t || a.st.bubble > t) ? 1 + d.shieldUp : 1); let len = p.len ?? d.range * (this.env ? this.env.night(a) : 1); const full = len, late = []; // Hindernisse stoppen den Strahl
          const wand = this.turm && !d.flood && !d.rend ? this.turm.halt(p.ax, p.ay, p.ax + p.ux * len, p.ay + p.uy * len) : null; if (wand) { len *= wand.q; wand.t = t; if (d.glide) late.push([this.turm.fels, wand]); else { this.hitP = wand; this.hitObst(this.turm.fels, a.dmg * (d.mult || 1), a, d.k || a.k); } } // Turm-Arena
          if (!d.flood && !d.rend) for (const o of this.rocks) { if ((!(o.hp > 0) && !o.stop) || o.kind === 'turm') continue; const rx = o.x - p.ax, ry = o.y - p.ay, al = rx * p.ux + ry * p.uy, pe = Math.abs(rx * p.uy - ry * p.ux); if (al > 0 && al < len && pe < (d.w0 || d.w || 8) + o.r) { len = al; if (d.glide) { late.push([o]); continue; } if (this.env && o.mirror) this.env.mirror(o, a, d, a.dmg * (d.mult || 1)); this.hitObst(o, a.dmg * (d.mult || 1), a, d.k || a.k); } }
          const dl = this.dolls.length && !d.flood && !d.rend && !d.ride && this.dollOn(a, p.ax, p.ay, p.ax + p.ux * len, p.ay + p.uy * len, d.w || 8); if (dl) { len = dl.q; if (!d.glide) this.dollHit(dl.D); } // Poképuppe stoppt den Strahl
          const F = this.beamField(p, d, len); if (F) len = F.q; // Magnetsalve biegt ihn ab, Spiegelblase wirft ihn zurück
          const x2 = p.ax + p.ux * len, y2 = p.ay + p.uy * len;
          if (this.env && !d.crush) for (let q = 12; q <= len; q += 16) this.env.touch(d.k || a.k, p.ax + p.ux * q, p.ay + p.uy * q, d.w || 8, a, d);
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: pk, x: p.ax, y: p.ay, x2, y2, w: d.w, ux: p.ux, uy: p.uy, t, shake: d.shake, flash: d.flash, big: d.tier >= 4 });
          if (d.roll) { this.pending.push({ ...p, at: t, k: pk, base, tide: t, len, met: new Set() }); break; }
          if (d.glide) { this.pending.push({ ...p, at: t, k: pk, base, tide: t, len, met: new Set(p.skip || []), F, full, late, dl }); break; }
          const line = this.foesOf(a); if (d.pileUp) line.sort((u, v) => (u.x - v.x) * p.ux + (u.y - v.y) * p.uy); // Hydropumpe: der Reihe nach
          for (const f of line) {
            const rx = f.x - p.ax, ry = f.y - p.ay, along = rx * p.ux + ry * p.uy, perp = Math.abs(rx * p.uy - ry * p.ux);
            if (along < 0 || along > len || (perp > d.w && !(d.sweep && Math.atan2(perp, along) <= d.sweep && Math.hypot(rx, ry) <= len)) || (p.skip && p.skip.has(f))) continue;
            if (F) (F.hit = F.hit || new Set(p.skip || [])).add(f);
            const hd = this.hitUnit(a, f, base * d.mult * (d.pileUp ? 1 + d.pileUp * hits : 1), d, { fx: 0.6, small: true }); this.knock(f, p.ux, p.uy, d.knock || 0, a); hits++; if (d.cdPlus && hd > 0 && f.alive) this.delayAll(f, d.cdPlus, false, d.vis === 'beamTime');
          }
          if (F) this.beamTurn(p, F, { d, pk, base, len, full, x2, y2 });
          if (!hits && !F && !dl && !p.bent) this.events.push({ e: 'miss', a, b, k: a.k, x: x2 - p.ux * len * 0.4, y: y2 - p.uy * len * 0.4, t, quiet: true });
          if (d.cleanse && !p.bent) this.cleanse(a, d.cleanse, d.range || 90);
          if (d.cleanseOne && !p.bent) this.cleanseOne(a, d.range || 90);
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
          if (this.env) for (let q = 8; q <= L; q += 16) this.env.touch(d.k || a.k, sx + ux * q, sy + uy * q, d.w || 8, a, d);
          for (const f of this.foesOf(a)) {
            const rx = f.x - sx, ry = f.y - sy, along = rx * ux + ry * uy, perp = rx * uy - ry * ux;
            if (!(d.drag && a.drag && a.drag.on.has(f)) && (along < -6 || along > L + 6 || Math.abs(perp) > d.w)) continue;
            const hd = this.hitUnit(a, f, d.hpDmg ? Math.max(a.maxHp * d.hpMin / 0.9, a.hp * d.hpDmg) * (a.elite ? a.kpTeil || 0.25 : 1) : a.dmg * d.mult * (d.stoss ? 1 + d.stoss * hits : 1), d, { fx: 0.8, small: true });
            if (d.stunP && hd > 0 && f.alive && this.rnd() < d.stunP) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); if (!this.flung(f)) f.kb = null; f.dash = null; } // Finsterkralle: betäubt manchmal
            const side = perp >= 0 ? 1 : -1; if (d.stoss) this.knockHit(f, uy * side, -ux * side, d.knock, a, { ...d, fling: 1 }, hd); else this.knock(f, uy * side, -ux * side, d.knock, a); hits++; // zur Seite schleudern
          }
          if (d.drag) a.drag = null;
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x: p.ex, y: p.ey, t });
          break;
        }
        case 'aoe': {
          if (d.plunge && !a.alive) return;
          const [x, y] = d.plunge ? [a.x, a.y] : d.front ? this.frontOf(a, b, d) : d.self ? [a.x, a.y] : [p.x, p.y];
          if (d.sog && !p.sog) { // Magnetbombe: erst der Sog, dann dieselbe Stelle noch einmal als Explosion
            const z = { def: { n: d.n, k: d.k || a.k, tier: d.tier, arch: 'zone', eng: true, pull: d.sog.v, dur: d.sog.t, tick: d.sog.t, mult: 0, vis: 'zMagnet' }, a, x, y, r: d.sog.r, t0: t, until: t + d.sog.t, next: Infinity }; this.zones.push(z); this.events.push({ e: 'zone', z, t });
            this.pending.push({ ...p, sog: true, c: null, t0: t, at: t + d.sog.t }); return;
          }
          if (d.darken) this.events.push({ e: 'darken', def: d, t, dur: d.darken });
          const seen = p.spots ? new Set() : null;
          for (const [sx, sy] of p.spots || [[x, y]]) {
            this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, by: a, x: sx, y: sy, side: b.x < a.x ? -1 : 1, r: d.r, t, shake: d.shake, flash: d.flash, big: d.tier >= 4 });
            hits += this.area(a, sx, sy, d.r, d.mult, d.knock, d, { lifted: d.lift ? b : null, seen, aim: b });
          }
          if (p.hop3 && p.hop3.n + 1 < d.hops && (a.item === 'heavy' || !(a.st.stun > t) && !(a.st.sleep > t) && !(a.liftUntil > t)) && !a.sh) { const h = { ...p.hop3, n: p.hop3.n + 1 }; this.hopOn(a, d, h); this.pending.push({ ...p, hop3: h, c: null, t0: t, at: t + d.delay }); } // nächster Hüpfer; betäubt, schlafend oder in der Luft ist Schluss (nicht mit Schwerem Ball)
          if (d.rally) for (const f of this.alive()) if ((f === a || (this.sides && f.team === a.team)) && (d.rallyAll || ell(f.x, f.y, x, y) <= d.r)) { f.st.rally = { until: t + (d.rallyDur || 2.5), mul: 1 + d.rally }; this.events.push({ e: 'rally', f, t, x: f.x, y: f.y, p: d.rally }); } // Drachenbrüllen: Team im Radius macht mehr Schaden
          if (d.column) { const [cx, cy] = clampShape(this.arena.feet, x, y, 0.92); const o = { x: cx, y: cy, r: d.kipp ? 10.4 : 8, kind: 'pillar', hp: 1, maxHp: 1, t0: t, until: Infinity, obst: true, topple: true }; this.rocks.push(o); if (d.kipp) this.pending.push({ sk: 'kipp', at: t + 2, a, o, def: d }); } // Pfeilerschlag: Säule bleibt stehen
          if (d.puddle) { const z = { def: { n: d.n, k: d.k, tier: d.tier, arch: 'zone', pool: true, gift: d.puddleN, dur: d.puddle, tick: 1, mult: 0, vis: 'zSludge' }, a, x, y, r: d.r * (d.puddleR || 1), t0: t, until: t + d.puddle, next: t + 0.5 }; this.zones.push(z); this.events.push({ e: 'zone', z, t }); } // Giftlache
          if (d.boulder) for (const [sx, sy] of p.spots || [[x, y]]) { this.rocks.push({ x: sx, y: sy, r: d.rest ? 13 : 10, kind: d.rest, stop: true, t0: t, until: t + d.boulder }); if (!d.rest) this.events.push({ e: 'rock', x: sx, y: sy, t }); }
          if (d.cleanseAll && hits) this.cleanse(a, 99, Infinity); // Mondsegen: nur, wenn mindestens ein Gegner getroffen wurde
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x, y, t, quiet: true });
          if (d.abyss) for (const f of this.foesOf(a)) if (f.alive && ell(f.x, f.y, x, y) <= d.r && f.hp < f.maxHp * d.abyss) { f.abyssT = t; this.ringOut(f, a); } // Abgrund verschlingt schwache Gegner
          if (this.skOn) this.skArea(a, b, d, p, x, y, hits);
          if (d.recoil && a.alive) this.hitUnit(a, a, a.maxHp * d.recoil, d, { fx: 0, self: true, small: true }); // Rückschlag: kostet den Anwender einen Teil seiner max. KP
          break;
        }
        case 'multi': {
          const cnt = d.cnt + (d.vary ? Math.floor(this.rnd() * (2 * d.vary + 1)) - d.vary : 0); // Hagelschauer: 12 bis 18
          if (d.darken) this.events.push({ e: 'darken', def: d, t, dur: d.darken + cnt * d.gap });
          const hc = { x: p.x, y: p.y }, vtc = {}; // Schwertregen: jedes Schwert würfelt den Volltreffer selbst, die Abklingzeit sinkt je Einsatz nur einmal
          if (d.flock) this.events.push({ e: 'flock', x: p.x, y: p.y, c: d.hunt ? hc : null, r: d.r, t0: t, t1: t + cnt * d.gap + d.fall + 0.6 }); // Krähen kreisen über dem Feld
          let vx = 0, vy = 0; // drift (v223): die Hagelwolke zieht langsam weiter, möglichst dorthin, wohin das Ziel läuft
          if (d.drift) { const l = b && b.alive ? Math.hypot(b.vx || 0, b.vy || 0) : 0, ang = l > 4 ? Math.atan2(b.vy, b.vx) : this.rnd() * Math.PI * 2; vx = Math.cos(ang) * d.drift; vy = Math.sin(ang) * d.drift * 0.75; }
          if (d.cloud) this.events.push({ e: 'cloud', x: p.x, y: p.y, vx, vy, r: d.r, t0: t, t1: t + cnt * d.gap + d.fall + 0.5 }); // Hagelwolken über dem Feld
          for (let i = 0; i < cnt; i++) {
            if (d.hunt || (d.seek && i % Math.floor(cnt / d.seek) === 0 && i / Math.floor(cnt / d.seek) < d.seek)) { this.pending.push({ sk: 'drop', at: t + i * d.gap, a, def: d, k: a.k, i, x: p.x, y: p.y, c: hc, vtc }); continue; } // Skilltree: sucht sich Gegner
            const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * d.r, at = t + i * d.gap + d.fall, [mx, my] = d.drift ? this.clampXY(p.x + vx * (at - t), p.y + vy * (at - t)) : [p.x, p.y], x = mx + Math.cos(ang) * rr, y = my + Math.sin(ang) * rr * 0.75;
            this.events.push({ e: 'drop', def: d, k: a.k, drop: d.drop, x, y, t0: t + i * d.gap, t1: at });
            this.pending.push({ sub: true, at, a, def: d.fullEach && !d.vt && this.rnd() < d.full ? { ...d, vt: true, vtc } : d, x, y, c: d.starLuck ? hc : null });
          }
          if (d.starLuck) this.starlight(a, d, p.x, p.y);
          if (d.final) this.pending.push({ final: true, at: t + cnt * d.gap + d.fall + 0.12, a, def: d, x: p.x, y: p.y });
          if (d.heal && !d.final) this.heal(a, Math.round(a.maxHp * d.heal), a);
          if (d.allyHeal) this.allyHeal(a, d.allyHeal, d);
          return;
        }
        case 'volcano': {
          const x = p.x, y = p.y;
          this.rocks.push({ x, y, r: 12 * (d.big || 1), t0: t, until: t + d.dur, kind: 'volcano', big: d.big });
          this.events.push({ e: 'volcano', k: a.k, x, y, t, dur: d.dur });
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x, y, r: d.r, t, shake: d.shake, flash: d.flash, big: true });
          hits = this.area(a, x, y, d.r, d.mult, d.knock, d);
          const near = this.foesOf(a).filter(f => { const q = ell(f.x, f.y, x, y); return q >= d.r && (d.ganz || q <= d.spread); }), n = d.cnt - d.vary + Math.floor(this.rnd() * (2 * d.vary + 1)), gap = BOMB_T / n; // 12 bis 20 Bomben, landen alle außerhalb des Ausbruchs
          for (let i = 0; i < n; i++) { // Lavabomben fliegen weit aus dem Krater, ein Teil gezielt auf Gegner weiter weg
            const f = near.length && this.rnd() < d.aim ? near[Math.floor(this.rnd() * near.length)] : null;
            let bx, by;
            for (let q = 0; q < 12; q++) { // neu würfeln, wenn die Bombe außerhalb der Arena landen würde
              const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(d.r * d.r + this.rnd() * (d.spread * d.spread - d.r * d.r));
              const wx = f ? f.x + (this.rnd() - 0.5) * 10 : x + Math.cos(ang) * rr, wy = f ? f.y + (this.rnd() - 0.5) * 8 : y + Math.sin(ang) * rr * 0.75;
              [bx, by] = this.clampXY(wx, wy, 0.98);
              if (d.ganz && !f) { [bx, by] = this.randomSpot(4); if (ell(bx, by, x, y) >= d.r) break; continue; } // Armageddon: irgendwo in der Arena
              if (f || Math.hypot(bx - wx, by - wy) < 1) break;
            }
            const t0 = t + 0.2 + i * gap, at = t0 + d.fall;
            this.events.push({ e: 'drop', def: d, k: a.k, drop: 'lava', sx: x, sy: y - 26 * (d.big || 1), x: bx, y: by, t0, t1: at });
            this.pending.push({ sub: true, at, a, def: d, x: bx, y: by, mult: d.bomb, knock: 6, vis: 'boom' });
          }
          const lz = { ...d, arch: 'zone', dur: d.dur - 0.4, tick: 0.5, mult: d.lava, vis: 'zLava', under: true, knock: 0 };
          this.zones.push({ def: lz, a, x, y: y + 2, r: d.lr, t0: t, until: t + lz.dur, next: t + 0.4 });
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x, y, t, quiet: true });
          break;
        }
        case 'blaze': { // Lodern: alle Gegner im Spiel brennen; wer schon brennt, lodert aus (burst, Verbrennung endet)
          const lit = new Set(this.foesOf(a).filter(f => f.st.burn && f.st.burn.until > t && !(t - f.st.burn.lodern < BLAZE_GAP))); // vorher festhalten: überspringendes Feuer (Feuerspucker) zählt erst beim nächsten Lodern
          for (const f of this.foesOf(a)) {
            if (lit.has(f)) {
              this.events.push({ e: 'strike', def: d, vis: 'blazeBig', f, k: a.k, x: f.x, y: f.y, r: 14, t, big: true, shake: d.shake, flash: d.flash });
              this.hitUnit(a, f, a.dmg * d.burst, d, { fx: 0 }); f.st.burn = null; // erst danach löschen, damit das Feuer bei einem K.o. überspringen kann
            } else {
              const seit = f.st.burn && t - f.st.burn.lodern < BLAZE_GAP ? f.st.burn.lodern : t; this.burnUp(f, a); if (f.st.burn) f.st.burn.lodern = seit; // frisch von Lodern entzündet: ein zweites Lodern kurz danach lässt nicht sofort auslodern
              this.events.push({ e: 'strike', def: d, vis: 'blazeSmall', f, k: a.k, x: f.x, y: f.y, r: 8, t, small: true });
            }
            hits++;
          }
          for (const f of lit) f.st.burn = null; // auch wenn in diesem Moment Feuer von einem anderen übergesprungen ist
          break;
        }
        case 'sphere': { // Aurasphäre losschicken: Richtung zum Ziel (oder nächsten Gegner) in diesem Moment
          if (!a.alive) return;
          const c = b && b.alive ? b : this.foesOf(a).sort((f, g) => dist(f, a) - dist(g, a))[0], l = c ? Math.hypot(c.x - a.x, c.y - a.y) || 1 : 1;
          this.shots.push({ a, def: d, k: d.k || a.k, x: a.x, y: a.y, ux: c ? (c.x - a.x) / l : p.ux, uy: c ? (c.y - a.y) / l : p.uy, t0: t, left: d.fly ? d.fly * this.arenaWidth() : 0 });
          const nth = (p.nth || 0) + 1;
          if (d.salvo && nth < d.salvo && c) { // Hydrokanone: gleich für den nächsten Ball aufladen, gezielt wird erst beim Schuss
            const at = t + (d.reload || d.delay), ux = (c.x - a.x) / l, uy = (c.y - a.y) / l; a.holdUntil = a.busyUntil = at; a.lungeT = t; a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
            const castEv = { e: 'cast', a, b: c, def: d, k: p.k || a.k, tier: d.tier, ax: a.x, ay: a.y, bx: c.x, by: c.y, ux, uy, t0: t, t1: at }; this.events.push(castEv);
            this.pending.push({ ...p, at, t0: t, c: castEv, b: c, ux, uy, nth });
          }
          return;
        }
        case 'cone': { // Kegel vor dem Anwender, zeigt zum Ziel
          const c = b && b.alive && !b.sh ? b : null, dx = c ? c.x - a.x : p.ux, dy = c ? (c.y - a.y) / 0.75 : p.uy, dir = Math.atan2(dy, dx), ux = Math.cos(dir), uy = Math.sin(dir) * 0.75;
          const inn = (x, y, m = 0) => { const ex = x - a.x, ey = (y - a.y) / 0.75, l = Math.hypot(ex, ey); if (l > d.len + m) return false; const q = Math.atan2(ey, ex) - dir; return l < 12 || Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) <= d.ang + Math.min(0.5, (6 + m) / l); };
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: a.x + ux * d.len * 0.6, y: a.y + uy * d.len * 0.6, ax: a.x, ay: a.y, dir, len: d.len, ang: d.ang, r: d.len * 0.35, t, lost: p.lost, shake: d.shake });
          if (this.env) for (const q of [0.4, 0.8]) this.env.touch(d.k || a.k, a.x + ux * d.len * q, a.y + uy * d.len * q, d.len * q * 0.5, a, d);
          for (const o of [...this.rocks]) if (o.hp > 0 && inn(o.x, o.y, o.r)) this.hitObst(o, (p.total ?? a.dmg * d.mult) * 0.8, a, d.k || a.k);
          for (const f of this.foesOf(a)) if (inn(f.x, f.y)) { const hd = this.hitUnit(a, f, p.total ?? a.dmg * d.mult, d, { fx: 1, small: !d.wind }); hits++; if (d.knock) { const l = Math.hypot(f.x - a.x, f.y - a.y) || 1; this.knock(f, (f.x - a.x) / l, (f.y - a.y) / l, d.knock, a); } if (hd > 0 && f.alive && d.slowFor) this.slow(a, f, d.slowFor); }
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x: a.x + ux * d.len, y: a.y + uy * d.len, t, quiet: true });
          break;
        }
        case 'boom': // Überschallknall: steht, bis der letzte Ring draußen ist
          for (let i = 0; i < d.waves; i++) this.booms.push({ a, def: d, k: d.k || a.k, t0: t + i * d.gap, i, last: i === d.waves - 1, r: d.r * (i === d.waves - 1 && d.lastR || 1), hit: new Set(), on: false });
          a.holdUntil = Math.max(a.holdUntil || 0, t + (d.waves - 1) * d.gap + 0.1); a.busyUntil = Math.max(a.busyUntil || 0, a.holdUntil); return;
        case 'rings': if (!this.throwRings(a, b, d)) this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t, quiet: true }); return; // Feenringe
        case 'bonds': { const t1 = t + d.wait; this.bonds.push({ a, def: d, k: d.k || a.k, pts: this.bondSpots(d.gap), t0: t, t1, until: t1 + d.dur, next: t1 + 0.15, n: Math.round(d.dur / d.tick) }); return; } // Schattenfesseln
        case 'judgment': { // Licht steigt auf; nach 0,6 s öffnet sich der Himmel, dann verteilen sich die Einschläge über 10 s
          const cnt = d.cnt - d.vary + Math.floor(this.rnd() * (2 * d.vary + 1)), at = [], step = d.dur / cnt; for (let i = 0; i < cnt; i++) at.push(t + 0.6 + (i + this.rnd() * 0.9) * step);
          const j = { a, def: d, k: d.k || a.k, at, x: a.x, y: a.y, t0: t, until: t + 0.6 + d.dur + d.fall };
          this.judg.push(j); this.events.push({ e: 'judgment', j, t });
          return;
        }
        case 'dream': { // Traumfresser: der Schatten hinter dem Ziel schlägt zu; Heilung erst beim Auftauchen
          const c = b && b.alive && !b.sh ? b : this.foesOf(a).filter(f => Math.hypot(f.x - p.x, f.y - p.y) < 70).sort((f, g) => Math.hypot(f.x - p.x, f.y - p.y) - Math.hypot(g.x - p.x, g.y - p.y))[0];
          if (!c) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t, quiet: true }); return; }
          if (a.sh) a.sh.b = c;
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: d.k, x: c.x, y: c.y, r: 14, t });
          const had = c.hp + (c.barrier || 0), hd = Math.min(had, this.hitUnit(a, c, a.dmg * d.mult, d, { fx: 1 })), h = Math.round(hd * d.drain);
          if (hd > 0 && this.env) this.env.touch(d.k || a.k, c.x, c.y, 8, a, d);
          if (h > 0) { this.events.push({ e: 'dreamDrain', a, x: c.x, y: c.y, t }); if (a.sh) a.sh.heal = h; else this.heal(a, h); }
          return;
        }
        case 'soulChain': { // Ketten greifen das Ziel, Karte reißt auf; Schaden erst beim Zusammenfügen
          if (!b || !b.alive || b.sh) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t, quiet: true }); return; }
          if (this.dolls.length && this.dollTakes(a, b)) return; // Poképuppe
          const end = t + d.chain + fxDur(b, d.split);
          b.chainT = t; b.splitT = t + d.chain; b.splitUntil = end; b.kb = null; b.dash = null;
          b.st.root = Math.max(b.st.root || 0, end);
          this.events.push({ e: 'strike', def: d, vis: 'soulChain', k: a.k, x: b.x, y: b.y, f: b, r: 14, t, shake: d.shake });
          b.exec = null; if (end - b.splitT >= 0.9 && this.soulKills(a, b, d, end)) this.soulLift(b, b.splitT); // reicht der Schaden schon jetzt, ziehen ihn die Ketten gleich nach oben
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
          const z = { def: d, a, x: d.self ? a.x : p.x, y: d.self ? a.y : p.y, r: d.grow ? 3 : d.r, t0: t, until: t + d.dur, next: t + 0.05, attach: !!d.attach };
          if (d.lane) z.lane = this.laneFor(a, z.x, z.y, d);
          if (d.wander) { const ang = this.rnd() * Math.PI * 2; z.vx = Math.cos(ang) * d.wander; z.vy = Math.sin(ang) * d.wander * 0.75; } // Blättersturm: ein einzelner Wirbel wandert
          this.zones.push(z); this.events.push({ e: 'zone', z, t }); if (a.sk && a.sk.A6) this.skWipe(a, z.x, z.y, d.r);
          if (d.aura) { a.auraOn = { until: z.until, r: d.r }; a.st.swift = { until: z.until, mul: d.swift, fire: true }; }
          if (d.blades) { z.left = d.blades; z.on = Array(d.blades).fill(true); z.last = new Map(); z.cd = a.bladeCd || { cd: a.cd, m: a.cur }; } // Klingenwirbel
          if (d.trees) for (let i = 0; i < d.trees; i++) { // Urwald: Bäume wachsen aus dem Boden und bleiben stehen (ein Treffer fällt sie)
            const ang = (i / d.trees) * Math.PI * 2 + this.rnd() * 1.2, [tx, ty] = clampShape(this.arena.feet, z.x + Math.cos(ang) * d.r * 0.7, z.y + Math.sin(ang) * d.r * 0.45, 0.9);
            this.rocks.push({ x: tx, y: ty, r: 8, kind: 'tree', hp: 1, maxHp: 1, t0: t, until: Infinity, obst: true, grow: true, art: i });
          }
          return;
        }
        case 'trap': { // Stachelfalle: bleibt liegen, löst einmal aus; beliebig viele je Pokémon
          const z = { def: d, a, x: d.self ? a.x : p.x, y: d.self ? a.y : p.y, r: d.r, t0: t, until: t + d.dur, next: Infinity, trap: true, armT: t + TRAP_ARM };
          for (const o of this.trapHits(z.x, z.y, z.r, this.zones.filter(q => q.trap))) this.zones.splice(this.zones.indexOf(o), 1); // kein Platz mehr frei: die alte Falle verschwindet
          this.zones.push(z); this.events.push({ e: 'zone', z, t });
          if (d.zwei) { const [x, y] = this.trapSpot(z.x, z.y, d.r, b), z2 = { ...z, x, y }; this.zones.push(z2); this.events.push({ e: 'zone', z: z2, t }); } // Aussaat
          return;
        }
        case 'chain': {
          const pts = [{ x: a.x, y: a.y }], done = new Set([a]);
          let cur = b, m = d.mult, dealt = 0;
          if (!b.alive || Math.hypot(b.x - p.x, b.y - p.y) > HIT_R * 1.6) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; }
          if (d.zip) { this.zipTo({ a, k: a.k, def: d, done: [a], x: a.x, y: a.y, m: d.mult, n: 0 }, b); return; }
          for (let i = 0; i < d.cnt && cur; i++) {
            const from0 = pts[pts.length - 1], dl = this.dolls.length && this.dollOn(a, from0.x, from0.y, cur.x, cur.y); if (dl) { pts.push({ x: dl.D.x, y: dl.D.y }); this.dollHit(dl.D); break; } // Kette endet an der Poképuppe
            const mr = this.fields(a, 'mir').find(f => ell(cur.x, cur.y, f.x, f.y) <= f.mir.r && !f.mir.n && ell(from0.x, from0.y, f.x, f.y) > f.mir.r);
            if (mr) { const l = Math.hypot(from0.x - mr.x, (from0.y - mr.y) / 0.75) || 1, x = mr.x + (from0.x - mr.x) / l * mr.mir.r, y = mr.y + (from0.y - mr.y) / l * mr.mir.r; pts.push({ x, y }); this.mirHit(mr, x, y); break; } // Kette endet an der Spiegelblase
            const mg = !this.magOn(cur) && this.fields(a, 'mag').find(f => !done.has(f) && ell(cur.x, cur.y, f.x, f.y) <= f.mag.r); if (mg) cur = mg; // Magnetsalve zieht den Blitz an
            pts.push({ x: cur.x, y: cur.y }); done.add(cur);
            const had = cur.hp + (cur.barrier || 0), hd = this.hitUnit(a, cur, a.dmg * m, d, { fx: 0.7, small: i > 0 }); m *= d.half ? 0.5 : 0.75; hits++; dealt += Math.min(had, hd);
            if (d.stun && hd > 0 && cur.alive) { cur.st.stun = Math.max(cur.st.stun || 0, t + d.stun); cur.st.root = Math.max(cur.st.root || 0, t + d.stun); if (!this.flung(cur)) cur.kb = null; cur.dash = null; } // Lianenpeitsche: betäubt jedes getroffene Ziel
            const from = cur; cur = this.alive().filter(f => !f.sh && !done.has(f) && (!this.sides || f.team !== a.team) && dist(f, from) <= d.jump).sort((x, y) => dist(x, from) - dist(y, from))[0];
          }
          this.events.push({ e: 'strike', def: d, vis: 'chain', k: a.k, pts, t }); if (this.env) for (const q of pts.slice(1)) this.env.touch(d.k || a.k, q.x, q.y, 8, a, d);
          if (d.drain && a.alive && dealt > 0) { for (const q of pts.slice(1)) this.events.push({ e: 'dreamDrain', a, x: q.x, y: q.y, t }); this.heal(a, Math.round(dealt * d.drain)); } // Seelenraub
          break;
        }
      }
      if (this.skOn && a.sk && a.sk.Ye && (d.k || a.k) === 'psychic') this.band = a;
      if (d.heal && hits) this.heal(a, Math.round(a.maxHp * d.heal), a);
      if (d.healPer && hits) this.heal(a, Math.round(a.maxHp * d.healPer * hits)); // Riesenblüte: je getroffenem Gegner
      if (d.allyHeal && hits && a.alive) this.allyHeal(a, d.allyHeal, d); this.band = null;
      if (d.selfShield && hits && a.alive) { a.st.shield = Math.max(a.st.shield || 0, t + d.selfShield); this.events.push({ e: 'shield', f: a, t }); }
    }
    hurt(b, d, kind, a) {
      if (!b.alive || b.sh) return;
      if (b.wild && kind === 'fall') return this.gast.flieh(); // wilder Gast: hinausgestoßen flieht er nur
      if (DOT_KINDS.has(kind)) { const g = this.guardOf(b, kind) * (kind === 'burn' ? this.resOf(b, 'fire') : kind === 'poison' ? this.resOf(b, 'dark') : 1); if (g !== 1) d = Math.max(1, Math.round(d * g)); } // Jarry, Klingenwirbel, Steinbrustpanzer: auch Verbrennung, Gift, Bäume und Gefahren (Treffer rechnet hitUnit)
      else if (kind === 'thorns' && b.item === 'plate') d = Math.max(1, Math.round(d * PLATE_CUT));
      if (b.invulnUntil > this.t) return; // Fokusband: kurz unverwundbar
      if (a && a.ke === 1 && this.isFoe(a, b)) this.skCalm(a); // Kampfrausch
      if (b.barrier > 0 && kind !== 'fall') { const s = Math.min(b.barrier, d); b.barrier -= s; if (b.rausch > 0) b.rausch = Math.max(0, b.rausch - s); d -= s; this.events.push({ e: 'barrier', f: b, d: s, t: this.t }); if (d <= 0) return; } // Panzerschutz schluckt zuerst
      if (b.sk && b.sk.Me && kind !== 'fall' && kind !== 'late') { d = this.skLate(b, d, a); if (d <= 0) return; } // Rückstau
      if (b.item === 'focus' && d >= b.hp && kind !== 'fall') { this.spend(b); d = b.hp - 1; b.invulnUntil = this.t + FOCUS_T; this.events.push({ e: 'focus', f: b, t: this.t }); }
      if (b.wild && d >= b.hp && !(a && a.team === 'p')) { d = b.hp - 1; if (d <= 0) return; } // besiegen kann ihn nur der Spieler
      // Statistik: echter Schaden (nicht mehr als die restlichen KP) und besiegte Gegner
      if (a && a !== b && kind !== 'fall') a.dealt = (a.dealt || 0) + Math.min(d, b.hp);
      if (a && a !== b && a.item === 'shell' && a.alive && kind !== 'fall') { const q = (a.shellQ || 0) + Math.min(d, b.hp) * SHELL_HEAL, h = Math.floor(q + 1e-9); a.shellQ = q - h; if (h) this.heal(a, h); } // Seegesang (Bruchteile sammeln sich an)
      b.hp -= d; b.hitT = this.t;
      if (a && a !== b && a.item && (kind === 'hit' || kind === 'crit')) { // Items bei Treffern, die wirklich KP kosten
        if (a.item === 'barb' && b.hp > 0 && !this.magOn(b) && this.rnd() < (this.hitTick ? TICK_P : this.hitArea ? POISON_AREA : POISON_P)) this.addPoison(a, b); // Giftstich: Flächen und Einschläge (wie beim Flächenschutz) nur 25 %, je Tick nur 5 % (Vorgabe des Nutzers)
        else if (a.item === 'bomb' && !this.bombing && this.rnd() < (this.hitTick ? TICK_P : BOMB_P)) this.pending.push({ bomb: true, at: this.t + 0.12, a, def: BOMB, x: b.x, y: b.y });
      }
      if (b.ctr) b.ctr.lost += Math.min(d, b.hp + d) / (b.windT > this.t && (kind === 'hit' || kind === 'crit' || DOT_KINDS.has(kind)) ? STAND : 1); // Konter; mit Standfest zählt der Schaden vor dem Halbieren
      if (this.magOn(b)) { const v = kind === 'hit' || kind === 'crit' || DOT_KINDS.has(kind) ? d / (1 - b.mag.d.cut) : d; b.mag.dmg += v; if (a && this.isFoe(a, b)) b.mag.by.set(a, (b.mag.by.get(a) || 0) + v); } // Magnetsalve speichert den Schaden, wie er ohne ihre eigene Abschwächung (cut) gewesen wäre
      this.nibble(b);
      if (b.hideAt && b.hp > 0 && b.hp < b.maxHp * b.hideAt) this.hide(b); // Lola
      if (DOT_KINDS.has(kind) || kind === 'late') this.events.push({ e: 'dot', b, d, kind, t: this.t });
      if (b.hp > 0 && b.rescue && b.hp < b.maxHp * 0.25 && !(this.rescued = this.rescued || {})[b.team]) { this.rescued[b.team] = true; this.events.push({ e: 'rescue', f: b, t: this.t }); this.heal(b, Math.round(b.maxHp * b.rescue)); } // Violette und die Center-Dame als Gegnerin: das erste Pokémon unter 25 % KP, einmal voll
      if (b.hp > 0 && this.trankDa(b) && b.hp < b.maxHp * 0.25 && !(this.hand && this.hand.potion)) this.trinke(b); // Trank bis Top-Genesung (Traineritem)
      if (b.item === 'stretcher' && b.hp > 0 && b.hp <= b.maxHp * CARRY_AT && this.carry(b)) return; // Nachttrage: erst nach Beeren, Center-Dame und Trank
      if (b.hp <= 0 && b.revive && !b.revived) { // Nio: Geister stehen einmal pro Kampf wieder auf
        b.revived = true; b.hp = Math.max(1, Math.round(b.maxHp * b.revive)); b.st = newSt(b, this); b.kb = null; b.dash = null; b.mag = null; b.mir = null; b.ctr = null; b.late = null; b.iceBy = null; b.invulnUntil = this.t + 1;
        if (kind === 'fall') { b.fallT = null; [b.x, b.y] = this.randomSpot(20); }
        this.events.push({ e: 'revive', f: b, x: b.x, y: b.y, t: this.t }); return;
      }
      if (b.hp <= 0) {
        b.hp = 0; b.alive = false; b.koT = this.t; b.koZ = this.zeit; b.killer = a; this.ko.push(b);
        if (a && a !== b) { a.kills = (a.kills || 0) + 1; a.xpPlus = (a.xpPlus || 0) + Math.floor((b.level || 0) / 10); if (weakTo(b, a)) a.heimN = (a.heimN || 0) + 1; const E = a.einsatz, n = (kind === 'hit' || kind === 'crit') && this.hitDef && this.hitDef.n; if (E && n in E && this.isFoe(a, b) && ++E[n] % 2 === 0) a.doppelN = (a.doppelN || 0) + 1; } // xpPlus: +1 Erfahrung je volle 10 Level des Besiegten (Cardlocke)
        if (a && a !== b && a.item === 'souldew' && a.alive) this.heal(a, Math.round(a.maxHp * DEW_HEAL)); // Seelentau
        if (a && a !== b && a.koRage) { a.rage = (a.rage || 0) + a.koRage; this.events.push({ e: 'rally', x: a.x, y: a.y, p: a.rage, t: this.t }); } // früher Siegfried (bis v318), derzeit ungenutzt
        if (b.mourn && this.sides) for (const f of this.alive()) if (f.team === b.team) { f.rage = (f.rage || 0) + b.mourn; this.events.push({ e: 'rally', x: f.x, y: f.y, p: f.rage, t: this.t }); } // Elite-Rivale N: alle anderen werden stärker
        const bs = b.st.burn && b.st.burn.until > this.t && b.st.burn.src; // Feuerspucker: das Feuer springt auf die 2 nächsten Gegner über
        if (bs && bs.burnJump) for (const f of this.foesOf(bs).filter(f => f !== b).sort((x, y) => dist(x, b) - dist(y, b)).slice(0, bs.burnJump)) { this.burnUp(f, bs); this.events.push({ e: 'burnJump', x0: b.x, y0: b.y, x: f.x, y: f.y, t: this.t }); }
        if (b.koBomb) this.pending.push({ bomb: true, at: this.t + 0.12, a: b, def: BOMB, x: b.x, y: b.y }); // Arenaleiter Glutfried: seine besiegten Pokémon explodieren wie bei Tremendous Bomb
        this.events.push({ e: 'ko', b, a, t: this.t, fall: kind === 'fall' });
        if (b.fluch && a && a.alive && this.isFoe(a, b) && !this.magOn(a)) { a.st.fluch = { until: this.t + fxDur(a, FLUCH_T), at: this.t + 1, p: b.fluch, src: b }; this.events.push({ e: 'fluch', f: a, x0: b.x, y0: b.y, x: a.x, y: a.y, t: this.t }); } // Jens
        if (this.reserve && b.team === 'p' && this.teams) { const f = makeFighter(this.reserve); this.reserve = null; this.queue.push(f); this.total++; this.reserveIn = f; this.events.push({ e: 'reserve', f, b, t: this.t }); }
        if (this.skOn) this.skKo(b, a, kind, this.hitDef);
        if (this.king && a && a !== b && a.alive) a.toQueue = true; // geht am Ende dieses Schritts (kingOut)
        if (b.wild) { /* sein Platz bleibt leer */ } else if (!this.tag) this.refill.push({ slot: b.slot, at: this.t + 0.9 });
        else if (!this.alive().some(f => f.team === b.team)) this.refill.push({ pair: true, at: this.t + 0.9 }); // erst wenn beide Partner besiegt sind
      }
    }
    // Item verbraucht: ab jetzt weg, nach dem Kampf auch von der Karte (keepBerries in cardlocke.js)
    spend(f) { f.spent = f.item; f.item = null; }
    // Luxusbombe: der Angreifer verliert einen Teil seiner max. KP (Elite ein Viertel davon, wie bei Egelsamen) und fliegt weg
    luxBoom(b, a) {
      const l = dist(a, b), ux = l > 0.5 ? (a.x - b.x) / l : 1, uy = l > 0.5 ? (a.y - b.y) / l : 0, d = Math.max(1, Math.round(a.maxHp * LUX.pct * (a.elite ? a.kpTeil || 0.25 : 1)));
      this.spend(b); this.events.push({ e: 'lux', a, b, d, x: a.x, y: a.y, t: this.t }); if (!unmoved(a)) a.dash = null; this.knock(a, ux, uy, LUX.knock, b); this.hurt(a, d, 'thorns', b);
    }
    // Champion Cynthia: wird mitten im Kampf zum Elite-Pokémon, mit denselben Werten wie ein Elite-Gegner, aber doppelten statt vierfachen KP (Jan, 01.01.2027). kpTeil: gleicht bei Schaden nach max. KP die Elite-KP aus, sonst ein Viertel. Das Level bleibt, der Anteil der KP auch. stun: so lange betäubt, ungekürzt
    zumElite(f, stun) {
      if (f.elite || !f.alive) return; const t = this.t, alt = f.st;
      f.elite = true; f.eliteT = t; f.kpTeil = 1 / STRAHL_KP; for (const k of ['maxHp', 'hp', 'barrier', 'barrierMax']) f[k] *= STRAHL_KP;
      f.cdK *= ELITE_CD; f.cd *= ELITE_CD; for (const m of f.moves) m.cd *= ELITE_CD;
      f.st = Object.assign(eliteSt(f, this), alt); f.st.stun = f.st.root = t + stun / fxOf(f); f.kb = f.dash = null;
    }
    // Geisterstadion (Top 4 Antonia): ihre bisher Besiegten stehen wieder auf, wo sie gefallen sind. Wer auf die Bank getragen wurde, bleibt dort. Plätze für Einwechsler bleiben frei
    weckeAlle(pct, wer) {
      for (const f of this.ko.filter(f => !f.carried && wer.includes(f))) {
        const frei = this.slots.map((s, i) => i).filter(i => !this.slots[i] || !this.slots[i].alive); if (frei.length <= this.queue.length) break;
        const i = this.slots[f.slot] === f ? f.slot : frei[frei.length - 1]; this.refill = this.refill.filter(r => r.slot !== i); if (this.queue.length && !this.refill.length) this.refill.push({ slot: frei.find(j => j !== i), at: this.t + 0.5 });
        this.ko.splice(this.ko.indexOf(f), 1); this.slots[i] = f; f.slot = i; f.alive = true; f.hp = Math.max(1, Math.round(f.maxHp * pct)); f.ringSum = (f.ringSum || 0) + (f.enterT == null ? 0 : f.koT - f.enterT); f.enterT = this.t; f.koT = null; f.killer = null; f.st = newSt(f, this); f.kb = f.dash = f.mag = f.mir = f.ctr = f.late = f.iceBy = f.exec = f.hole = f.slip = f.fallT = null; f.floatUntil = f.liftUntil = f.flyUntil = f.holdUntil = f.busyUntil = 0; f.tgt = null; f.retgt = 0; f.invulnUntil = this.t + 1;
        f.next = Math.max(f.next || 0, this.t + 0.8); f.tick = this.t + 1; [f.x, f.y] = this.clampXY(f.x, f.y, 0.94); this.events.push({ e: 'revive', f, x: f.x, y: f.y, t: this.t });
      }
    }
    // Champion Diantha: eine Kopie von o kämpft mit, mit einem Teil der KP und des Schadens, ohne Item
    kopie(o, x, y, hp, dmg) {
      const c = this.karten.find(c => c.id === o.id) || o, n = this.kopien = (this.kopien || 0) + 1, f = makeFighter({ ...c, id: o.id + '-k' + n, item: null });
      Object.assign(f, { maxHp: Math.max(1, Math.round(o.maxHp * hp)), dmg: o.dmg * dmg, name: o.name + ' (Kopie)', kopieVon: o, noDrop: true }); f.hp = f.maxHp;
      this.queue.unshift(f); this.total++; this.enter(this.slots.push(null) - 1, null, 0); [f.x, f.y] = this.clampXY(x, y, 0.94); return f;
    }
    // Nachttrage: verlässt den Kampf, ohne besiegt zu sein (carried). Nur, solange noch ein anderes eigenes Pokémon kämpft, sonst wäre der Kampf sofort verloren
    carry(f) {
      if (!this.teams || ![...this.alive(), ...this.queue].some(o => o !== f && o.team === f.team)) return false;
      f.alive = false; f.carried = true; f.koT = this.t; this.ko.push(f); this.refill.push({ slot: f.slot, at: this.t + 0.9 }); this.events.push({ e: 'carry', f, x: f.x, y: f.y, t: this.t }); return true;
    }
    // Beeren: eigener Beerenplatz (berry); auf dem Itemplatz (item) nur noch in älteren Runs. Wirken, sobald die Bedingung erfüllt ist, und sind dann verbraucht
    nibble(f) {
      if (!f.item && !f.berry) return;
      for (const s of ['item', 'berry', 'berry2']) { // berry2: Trainer Pepper
        const k = f[s], I = k && ITEMS[k]; if (!I || !I.berry || !f.alive || !(f.hp > 0)) continue;
        if (!(f.eatAt && f.hp < f.maxHp * f.eatAt) && (I.min ? f.hp >= f.maxHp * I.min : !this.ill(f))) continue; // eatAt: Trainer Flo
        f[s] = null; this.eat(f, k);
      }
      if (!f.berry && f.berry2) { f.berry = f.berry2; f.berry2 = null; }
    }
    ill(f) { const t = this.t, st = f.st; return !!((st.burn && st.burn.until > t) || (st.poison && st.poison.until > t) || (st.fluch && st.fluch.until > t) || st.para > t || st.conf || st.frost > t); } // Zustand, den die Prunusbeere heilt
    eat(f, k) { // Wirkung einer Beere, ohne Bedingung (auch direkt vom Boden, wenn der Beerenplatz schon voll ist)
      const t = this.t, st = f.st; f.ate = (f.ate || 0) + 1; this.events.push({ e: 'berry', f, k, t });
      if (k === 'berry') this.heal(f, Math.round(f.maxHp * 0.2));
      else if (k === 'sitrus') this.heal(f, Math.round(f.maxHp * 0.3));
      else if (k === 'lum') this.cleanse(f, 1, 1);
      else if (k === 'ganlon') { st.shield = Math.max(st.shield || 0, t + 3); st.lingan = t + 3; this.events.push({ e: 'shield', f, t }); } // lingan: solange hält der Schild 50 statt 30 % ab
      else if (k === 'liechi') st.power = { until: t + 5, mul: 1.5 };
      else if (k === 'salac') st.haste = Math.max(st.haste || 0, t + 6);
      else if (k === 'lansat') f.vtN = 3;
      else if (k === 'leppa') this.ready(f);
    }
    heal(a, h, by, all) { // by: wer heilt (sonst das Pokémon selbst) · all: gilt schon dem ganzen Team
      if (this.skOn && h > 0 && by && by.sk && !all) a = this.skHealTo(a, by);
      if (this.skOn && a.alive && h > 0 && (a.sk || (by && by.sk))) this.skHealed(a, h, by);
      if (!a.alive || h <= 0 || a.hp >= a.maxHp) return;
      if (a.item === 'bigroot' || (by && by.item === 'bigroot')) h = Math.round(h * ROOT_HEAL); // Großwurzel: nur einmal, auch wenn beide sie tragen
      const w = by && by.team === a.team ? by : a; w.healed = (w.healed || 0) + Math.min(h, a.maxHp - a.hp); // Heilungsanzeige: zählt für den, der heilt, nur was ankommt
      if (this.band) this.skBand(a, this.band); // Gedankenband
      a.hp = Math.min(a.maxHp, a.hp + h); this.events.push({ e: 'heal', f: a, h, t: this.t });
    }
  }
  SK.install(Sim, { dist, ell, BOOST, boosted, atk, fxDur, sameType, scoped, CHAIN: BONUS_CHAIN }); // Skilltree
  NEU.install(Sim, { dist, ell, inShape, fxDur, unmoved, BOOST, boosted, cdFor, CD_GRUND, lineWalk: AR.lineWalk }); // neue Attacken
  function simulate(cards, rnd, opts) {
    const s = new Sim(cards, rnd, opts); let n = 0;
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
  const NM = new Map(), norm = s => { let n = NM.get(s); if (n === undefined) { if (NM.size > 2000) NM.clear(); NM.set(s, n = String(s).toUpperCase().replace(/ß/g, 'SS').normalize('NFD').replace(/[\u0300-\u036f]/g, '')); } return n; };
  function textW(s) { return norm(s).length * 4 - 1; }
  // Bilderblätter (v610): Schrift, Sterne, Glanz und Regenbogenrand liegen fertig gemalt bereit (1 Bildpunkt je Spielpixel) und werden nur noch kopiert, statt je Bild aus Tausenden Rechtecken neu zu entstehen
  const blatt = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
  const scharf = (ctx, cv, sx, sy, sw, sh, x, y) => { const o = ctx.imageSmoothingEnabled; if (o) ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, sx, sy, sw, sh, x, y, sw, sh); if (o) ctx.imageSmoothingEnabled = true; };
  const GI = new Map(Object.keys(G).map((k, i) => [k, i])), GB = new Map(); // je Farbe ein Blatt mit allen Zeichen, Feld 7×9: 1 frei, Kontur und Zeichen 5×7, 1 frei
  function schrift(col, outline) {
    const k = col + '|' + outline; let cv = GB.get(k); if (cv) return cv;
    if (GB.size > 150) GB.clear(); cv = blatt(GI.size * 7, 9); const g = cv.getContext('2d'); for (const [ch, i] of GI) textPx(g, ch, i * 7 + 2, 2, col, outline); GB.set(k, cv); return cv;
  }
  function text(ctx, s, x, y, col, outline = '#000') {
    if (ctx.globalAlpha !== 1 || typeof col !== 'string' || !outline) return textPx(ctx, s, x, y, col, outline); // halb durchsichtig: Kontur überlagert sich, deshalb einzeln
    s = norm(s); x = Math.round(x); y = Math.round(y); const cv = schrift(col, outline), o = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < s.length; i++) if (s[i] !== ' ') ctx.drawImage(cv, (GI.get(s[i]) ?? GI.get('?')) * 7 + 1, 1, 5, 7, x + i * 4 - 1, y - 1, 5, 7);
    ctx.imageSmoothingEnabled = o; ctx.fillStyle = col;
  }
  function textPx(ctx, s, x, y, col, outline) {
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
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // Hintergründe, Objekte und Umgebungs-Effekte der Arenen: arena-art.js
  const HEART = ['01010', '11111', '01110', '00100'];
  const STAR = ['00100', '11111', '01110', '01010', '10001'];
  let STB = null; // Stern samt dunkler Kontur, 7×7
  function sternPx(ctx, sx, sy) {
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 5; q++) if (STAR[rr][q] === '1') { ctx.fillStyle = '#3a2a00'; ctx.fillRect(sx + q + ox, sy + rr + oy, 1, 1); }
    for (let rr = 0; rr < 5; rr++) for (let q = 0; q < 5; q++) if (STAR[rr][q] === '1') { ctx.fillStyle = rr < 2 && q === 2 ? '#fff3a8' : '#ffc928'; ctx.fillRect(sx + q, sy + rr, 1, 1); }
  }
  function stern(ctx, sx, sy) { if (ctx.globalAlpha !== 1) return sternPx(ctx, sx, sy); if (!STB) { STB = blatt(7, 7); sternPx(STB.getContext('2d'), 1, 1); } scharf(ctx, STB, 0, 0, 7, 7, sx - 1, sy - 1); }
  // Glanzstreifen: Die Treppe des schrägen Bands wiederholt sich alle 0,1 Pixel, 10 Felder untereinander genügen
  const GLANZ = new Map();
  function glanz(h, cols) {
    const key = h + cols.join(); let q = GLANZ.get(key); if (q) return q;
    const l = Math.ceil(h * 0.7) + 5, w = l + 7, cv = blatt(w, h * 10), g = cv.getContext('2d');
    for (let m = 0; m < 10; m++) for (let j = 0; j < h; j++) for (let k = -4; k <= 4; k++) { g.globalAlpha = 0.55 * (1 - Math.abs(k) / 5); g.fillStyle = cols[(k + 4) % 3 === 0 ? 0 : k < 0 ? 0 : k < 3 ? 1 : 2]; g.fillRect(Math.round((m + 0.5) / 10 - j * 0.7 + k) + l, m * h + j, 1, 1); }
    GLANZ.set(key, q = { cv, l, w }); return q;
  }
  // Regenbogenrand: 180 Farbstellungen, je innerer und äußerer Ring
  const BOGEN = new Map(), BS = 180, BC = 15;
  function bogen(w, h) {
    const key = w + 'x' + h; let q = BOGEN.get(key); if (q) return q;
    const cw = w + 4, ch = h + 4, per = 2 * (w + h) + 4, B = BC * cw, cv = blatt(B, BS / BC * 2 * ch), g = cv.getContext('2d'), D = g.createImageData(cv.width, cv.height), d = D.data;
    const ton = (hue, l) => { hue = Math.round(hue % 360); const a = Math.min(l, 1 - l), f = n => { const k = (n + hue / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
    for (let r = 1; r <= 2; r++) { const W = w + 2 * r, H = h + 2 * r, n = 2 * (W + H), o = 2 - r, l = r === 1 ? 0.62 : 0.7, T = Array.from({ length: 361 }, (_, i) => ton(i, l));
      for (let s = 0; s < BS; s++) { const X = s % BC * cw + o, Y = (Math.floor(s / BC) + (r - 1) * BS / BC) * ch + o;
        for (let i = 0; i < n; i++) { let j = i, x, y; if (j < W) { x = j; y = 0; } else if ((j -= W) < H) { x = W - 1; y = j; } else if ((j -= H) < W) { x = W - 1 - j; y = H - 1; } else { j -= W; x = 0; y = H - 1 - j; }
          const c = T[Math.round((i * 360 / per + s * 360 / BS) % 360)], p = ((Y + y) * B + X + x) * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255; } } }
    g.putImageData(D, 0, 0); BOGEN.set(key, q = { cv, cw, ch }); return q;
  }
  // Goldkarten im Kampf: schmaler Goldrahmen ohne Ecken mit schwachem Lichtschein (Jans Wunsch), einmal gemalt (GZ-fach fein), danach nur noch als Bild aufgelegt
  const GOLD = new Map(), GZ = 6, GR = 9;
  function goldrahmen(w, h) {
    const key = w + 'x' + h; let cv = GOLD.get(key); if (cv) return cv;
    cv = blatt((w + 2 * GR) * GZ, (h + 2 * GR) * GZ); const g = cv.getContext('2d'); g.scale(GZ, GZ); g.translate(GR, GR);
    const weg = (o, i) => { g.beginPath(); g.rect(-o, -o, w + 2 * o, h + 2 * o); g.rect(i, i, w - 2 * i, h - 2 * i); };
    g.save(); g.shadowColor = '#ff9a10'; g.shadowBlur = 3 * GZ; g.fillStyle = '#ffb31f'; weg(0.9, 0); g.fill('evenodd'); g.restore(); // Lichtschein
    const G = g.createLinearGradient(0, -2, 0, h + 2); [[0, '#fff3b0'], [0.3, '#ffc62e'], [0.6, '#ee9410'], [0.85, '#ffd24a'], [1, '#c97a0a']].forEach(([o, c]) => G.addColorStop(o, c));
    g.fillStyle = '#3a1c02'; weg(1.5, 0); g.fill('evenodd'); g.fillStyle = G; weg(1.1, 0); g.fill('evenodd');
    g.fillStyle = '#fffbe0'; g.fillRect(-1.1, -1.1, w + 2.2, 0.35); g.fillRect(-1.1, -1.1, 0.35, h + 2.2);
    GOLD.set(key, cv); return cv;
  }
  const BILD = new Map(), KARTEN = new WeakMap(); // Kartenbilder je Adresse und ihre fertigen Ausschnitte
  // Farbpaletten je Typ: hell → dunkel
  const PAL = {
    fire: ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f'], water: ['#e6f7ff', '#8fd3ff', '#3fa7ff', '#1f4fa8'], grass: ['#e8ffb0', '#a6f08a', '#4ccf4c', '#1f7a2e'],
    electric: ['#ffffff', '#fff8b0', '#ffe14d', '#b08a00'], psychic: ['#ffe0ff', '#f5a3ff', '#d45bff', '#6a2a9a'], fighting: ['#f0d0a0', '#c8843f', '#8a5a34', '#4a3020'],
    dark: ['#c9a8ff', '#8a4dff', '#4a2280', '#150820'], metal: ['#ffffff', '#d8dde8', '#8c94a8', '#4a5060'], dragon: ['#ffd27a', '#ff9a3c', '#8a4dff', '#3a1a7a'],
    normal: ['#ffffff', '#f0f0f0', '#c8c8d0', '#808090'], fairy: ['#ffffff', '#ffc2e8', '#ff8fd0', '#c04890'], ice: ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8']
  };
  // Trümmer/Teilchen, die bei Treffern herumfliegen und zu Boden fallen
  const DEBRIS = {
    fire: ['#ffb02e', '#ff6a1f', '#3a1a10'], water: ['#8fd3ff', '#3fa7ff', '#e6f7ff'], grass: ['#4ccf4c', '#2e9b3c', '#5a3a1a'], electric: ['#ffe14d', '#ffffff', '#4a4030'],
    psychic: ['#f5a3ff', '#d45bff', '#ffe0ff'], fighting: ['#8a6a4a', '#5a4a3a', '#b0906a'], dark: ['#4a2280', '#150820', '#8a4dff'], metal: ['#ffffff', '#c8d0e0', '#5a6074'],
    dragon: ['#ff9a3c', '#8a4dff', '#ffd27a'], normal: ['#ffffff', '#c8c8d0', '#6a6480'], fairy: ['#ffffff', '#ff8fd0', '#ffc2e8'], ice: ['#ffffff', '#d4f6ff', '#9fe7ff']
  };
  // Signatur-Attacken: kleine Pixel-Sprites
  const GHOST = ['...aaaa...', '..aaaaaa..', '.aaaaaaaa.', '.acaaaaca.', '.acaaaaca.', 'aaaaaaaaab', 'aaaaccaaab', 'aaaaaaaabb', 'aaaaaaaabb', 'ab.ab.ab.b'];

  const FX = () => root.AttackFX; // gemalte Attacken-Effekte (attack-fx.js, attack-fx2.js)
  const NIX = new Proxy({}, { get: () => () => {} }), PT = () => (root.AttackFX && root.AttackFX.paint) || NIX; // fehlt eine Datei, läuft der Kampf ohne diese Bilder weiter
  const VIS = (art, name) => { const F = root.AttackFX; return F && F[art] && F[art][name]; };
  const TITEL = { css: 'italic 700 $px Kanit,Arial,sans-serif', ls: 0.02 }; let titelDa = false; // Schrift der Ansagen oben im Kampf (hud.css); zwischengespeichert wird erst, wenn sie geladen ist
  if (root.document && document.fonts) document.fonts.load('italic 700 20px Kanit').catch(() => { }).then(() => { titelDa = true; }); else titelDa = true;
  const SHAKE = 0.35; // v193: Bildschirm-Wackeln 30 % schwächer, v897: noch einmal halbiert (gilt für alle Attacken, Bäume und Arena-Ereignisse)
  // Beerenhain: Gegner stehen fest auf Plätzen rund um den Baum und fallen vorher nacheinander aus den Kronen der hinteren Bäume. Die Uhr beginnt unter null, gekämpft wird erst ab 0
  function vomBaum(sim, ruhig) {
    const L = sim.slots.filter(f => f && f.team !== 'p'), P = sim.arena.plaetze || [], K = sim.arena.kronen || [[108, 60]], je = 0.17, dauer = 0.75; sim.ruhig = !!ruhig;
    if (ruhig) { for (const f of L) f.noDrop = true; }
    L.forEach((f, i) => { if (P[i]) [f.x, f.y] = sim.clampXY(P[i][0], P[i][1]); f.noDrop = true; if (ruhig) return; const k = K[(f.x < 108 ? 0 : 1) % K.length], t0 = -(L.length - 1 - i) * je - dauer - 0.35; f.ausBaum = { x: k[0] + ((i * 7) % 5 - 2) * 5, y: k[1] + ((i * 3) % 4) * 4, t0, t1: t0 + dauer }; });
    if (!ruhig && L.length) sim.t = L[0].ausBaum.t0 - 0.4;
    return sim;
  }
  // Zugewachsener Weg: Ein eigenes Pokémon gießt die Mogelbäume mit seiner Wasser-Attacke (echter Angriff, macht aber nichts kaputt). Beim ersten Treffer rennen sie den Weg hinauf davon. rufe: { schreck, fertig }
  const wasserZug = f => f.moves.find(m => m.k === 'water' && m.def.arch !== 'mirror') || null;
  function giessen(sim, rufe = {}) {
    const A = sim.slots.find(f => f && f.team === 'p'), E = sim.slots.filter(f => f && f.team !== 'p'), m = wasserZug(A), G = sim.giesst = { t1: 0, ende: false }, step = sim.step.bind(sim);
    if (m) { A.moves = [m]; A.cur = m; A.k = m.k; A.def = m.def; A.cd = m.cd; A.tier = m.def.tier; A.trig = sim.trigOf(m.def, m.k); A.next = 0; } A.mew = false;
    for (const f of sim.slots) if (f) f.hp = f.maxHp = 1e9;
    for (const f of E) { f.next = f.holdUntil = Infinity; for (const q of f.moves) q.next = Infinity; }
    let tc = 0;
    sim.step = dt => {
      const L = E.map(f => [f.x, f.y]); step(dt); const t = sim.t; if (A.castN && !tc) tc = t;
      if (tc) A.next = Infinity; // ein Einsatz reicht
      if (!G.t1 && (sim.events.some(e => e.e === 'hit' && E.includes(e.b)) || (tc && t > tc + 2) || t > 7)) { G.t1 = t; E.forEach((f, i) => { f.flucht = t + 0.55 + i * 0.16; }); if (rufe.schreck) rufe.schreck(E); }
      E.forEach((f, i) => { let [x, y] = L[i]; f.kb = f.dash = null; if (f.flucht && t >= f.flucht && !f.fort) { y -= 78 * dt; x += (108 - x) * dt * 0.9; if (y < 100) f.fort = true; } f.x = x; f.y = y; });
      if (G.t1 && !G.ende && t > G.t1 + 2.4) { G.ende = true; if (rufe.fertig) rufe.fertig(); }
    };
    return sim;
  }
  class Arena {
    constructor(canvas, sim, opts = {}) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      // Logisch 216×288 Pixelart, gezeichnet in Bildschirmauflösung (Kartenbilder scharf)
      const cssW = canvas.clientWidth || 400, V = this.view = (sim.arena && sim.arena.view) || { x: 0, y: 0, w: W, h: H }; // Bildausschnitt (Brücke: herausgezoomt)
      this.S = Math.max(2, Math.min(6, Math.round(cssW * (root.devicePixelRatio || 1) / V.w)));
      canvas.width = V.w * this.S; canvas.height = V.h * this.S;
      this.ctx.imageSmoothingEnabled = false;
      this.sim = sim; this.opts = opts; this.speed = 1; this.bg = root.ArenaArt.bg(sim.arenaId || 'classic'); this.hd = !!(sim.arena && sim.arena.hd); // hd: weich gemalte Arena (arena-hd.js), auch Kreise, Linien und Funken sind dann glatt statt gepixelt
      if (this.hd) this.bg = root.ArenaHD.fit(this.bg, V, this.S);
      this.ghosts = [];
      this.fx = []; this.impacts = []; this.parts = []; this.nums = []; this.imgs = new Map();
      this.neuAus = []; this.neuWege = []; this.maws = []; this.sprung = []; this.casts = []; this.charges = []; this.strikes = []; this.drops = []; this.clouds = []; this.felled = []; this.flocks = []; this.flames = []; this.banners = []; this.trails = new Map(); this.skies = []; this.darkUntil = 0; this.flashCol = '#fffbe0';
      this.decals = []; this.glows = []; this.sinks = []; this.execs = []; this.stopUntil = 0; this.shakeAmp = 2;
      this.cutins = []; this.cracks = []; this.stamps = []; this.focus = null; this.zoom = null; this.impF = null; this.slowUntil = 0; this.slowK = 1; this.lastIF = -1e9; this.lastUltHit = -1e9; this._bt = new Map(); // Wow-Ebene // Bodenspuren, Lichtschein, Treffer-Stopp, Wackelstärke
      this.shakeUntil = 0; this.quakeUntil = 0; this.flashUntil = 0; this.running = false; if (sim.t < 0) this.shakeUntil = this.quakeUntil = this.flashUntil = this.darkUntil = sim.t; // Vorspiel (vomBaum): Die Uhr beginnt unter null
      this.amb = Array.from({ length: 22 }, () => ({ x: V.x + Math.random() * V.w, y: V.y + 60 + Math.random() * (V.h - 68), v: 3 + Math.random() * 6, c: Math.random() < 0.5 ? '#ffe9a8' : '#c9a8ff', ph: Math.random() * 6 }));
    }
    img(f) { // Bilder gelten über den Kampf hinaus: Wer schon zu sehen war, ist im nächsten Kampf sofort da
      let im = this.imgs.get(f.id); if (im) return im;
      const B = root.Bilder, u0 = B ? B.gross(f.img) : String(f.img || '').replace('/low.webp', '/high.webp'); im = BILD.get(u0);
      if (im) BILD.delete(u0); else { im = new Image(); im.decoding = 'async'; const q = im; q.onerror = () => { const u = B && B.weiter(q.src), L = root.Legende; if (u) q.src = u; else if (L && L.lesen(q.src)) L.ersatz(q.src).then(n => { if (n) q.src = n; }); }; q.src = u0; }
      BILD.set(u0, im); if (BILD.size > 40) BILD.delete(BILD.keys().next().value); this.imgs.set(f.id, im); return im;
    }
    // Bild geladen? Das erste Zeichnen entpackt es und dauert: höchstens ein neues Bild je Durchgang, sonst ruckelt der Kampfbeginn
    da(im) { if (!im.complete || !im.naturalWidth) return false; if (im.gezeigt === im.src) return true; if (this.neuBild === this.now) return false; this.neuBild = this.now; im.gezeigt = im.src; return true; }
    start() {
      this.running = true; let last = performance.now();
      const loop = now => {
        if (!this.running) return;
        if (this.paused) { last = now; requestAnimationFrame(loop); return; } // Optionen offen: das Bild bleibt stehen
        if (this.opts.idle && (this.fc = (this.fc || 0) + 1) % 2) { requestAnimationFrame(loop); return; } // Leerlauf: halbe Bildrate reicht, schont den Akku
        const real = Math.min(0.05, (now - last) / 1000); last = now;
        if (!this.opts.idle && FX() && !FX().lite) { this.lag = (this.lag || 0.016) * 0.985 + real * 0.015; if (this.lag > 0.038) FX().lite = true; } // dauerhaft unter etwa 26 Bildern pro Sekunde: Attacken ohne Lichtschein
        this.tick(real, now);
        if (!this.opts.idle && this.sim.done && !this.ended) { this.ended = true; setTimeout(() => this.opts.onEnd?.(this.sim), this.sim.ko.some(f => f.abyssT === f.koT && this.sim.t - f.koT < 1) ? 2800 : this.sim.ko.some(f => f.exec && !f.exec.back && this.sim.t < this.ripT(f) + 0.8) ? 2600 : 1200); } // Abgrundriss: erst zu Ende versinken lassen
        this.opts.onFrame?.(this.sim);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    // ein Bild weiterrechnen und zeichnen; Treffer-Stopp und Zeitlupe laufen in Echtzeit
    tick(real, now) {
      this.now = now;
      const dt = real * this.speed * (now < this.slowUntil ? this.slowK : 1), frozen = now < this.stopUntil;
      if (this.sim.t < 0 && !this.opts.idle) this.vorspiel(dt); // Begegnung: Gegner kommen erst noch
      else if (this.opts.idle) this.sim.t += real; // Leerlauf (Cardlocke zwischen Kämpfen): nur Zeit für Animationen, kein Kampf
      else if (!frozen) { const n = Math.max(1, Math.ceil(dt / 0.034)); for (let i = 0; i < n; i++) this.sim.step(dt / n); } // bei ×1,5/×2 in kleinen Schritten rechnen
      this.consume(); this.update((frozen ? dt * 0.25 : dt) * this.sim.zeitK()); this.draw(); // Zeitenlärm bremst auch die Funken
    }
    stop() { this.running = false; }
    // Vor dem Kampf (sim.t < 0, siehe vomBaum): Nur die Zeit läuft, die Gegner fallen auf ihre Plätze
    vorspiel(dt) {
      const S = this.sim, t = S.t = Math.min(0, S.t + dt);
      for (const f of S.slots) if (f && f.ausBaum && !f.ausBaum.da && t >= f.ausBaum.t1) { f.ausBaum.da = true; this.burst(f.x, f.y, 12, ['#8ed848', '#5e9a2e', '#c89c62', '#eafa94'], 42, 0.5, 40); if (!S.ruhig) { this.shakeUntil = this.quakeUntil = t + 0.12; this.shakeAmp = 2.2; } }
    }
    center(f) { if (f.exec && !f.exec.back && this.sim.t >= f.exec.t1) return { x: f.exec.x, y: f.exec.y }; return { x: Math.round(f.x), y: Math.round(f.y) - 14 }; }
    // ---- Partikel ----
    // Temposchub: geschwungene Windbänder wehen gegen die Laufrichtung hinter der Karte hervor, spitz an beiden Enden; im Stand nur kurz
    windTrail(cx, cy, w, h, f, t) {
      const { ctx } = this, vx = f.vx || 0, vy = f.vy || 0, v = Math.hypot(vx, vy), q = Math.min(1, v / 14), b = f.st.boost, fade = Math.max(0, Math.min(1, (t - b.from) / 0.12, (b.until - t) / 0.3));
      const ux = v > 2 ? vx / v : 1, uy = v > 2 ? vy / v : 0, S = Math.abs(ux) * h + Math.abs(uy) * w, a0 = ctx.globalAlpha;
      for (let i = 0; i < 5; i++) {
        const ph = t * 2.6 + i * 0.41, p = ph % 1, o = ((i + 0.5) / 5 - 0.5) * S * 0.8, ox = -uy * o, oy = ux * o; // seitlicher Versatz
        const e = Math.max(0, Math.min((w / 2 + Math.sign(ux) * ox) / (Math.abs(ux) || 1e-3), (h / 2 + Math.sign(uy) * oy) / (Math.abs(uy) || 1e-3))); // hier endet die Karte
        const s0 = e - 5 + p * 9 * q, L = (8 + 16 * q) * Math.sin(Math.PI * (0.15 + 0.85 * p)), N = 10;
        ctx.globalAlpha = a0 * fade * Math.min(1, (1 - p) * 2.2);
        for (const [c, m, l] of [['#0b3a34', 1.5, 1], ['#58e6b4', 0.95, 0.94], ['#f4fffa', 0.42, 0.8]]) {
          const A = [], B = [];
          for (let k = 0; k <= N; k++) { const z = k / N, d = s0 + L * (0.5 + (z - 0.5) * l), n = Math.sin(z * 4.4 + ph * 5) * 1.5 * z, r = m * Math.sin(Math.PI * z ** 0.7), X = cx + ox - ux * d - uy * n, Y = cy + oy - uy * d + ux * n; A.push([X - uy * r, Y + ux * r]); B.unshift([X + uy * r, Y - ux * r]); }
          ctx.fillStyle = c; ctx.beginPath(); [...A, ...B].forEach(([X, Y], k) => k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)); ctx.fill();
        }
      }
      ctx.globalAlpha = a0;
    }
    part(x, y, vx, vy, life, c, s = 1, g = 0, tief = false) { this.parts.push({ x, y, vx, vy, life, max: life, c, s, g, tief }); } // tief: Funke eines Bodenfeuers, bleibt unter den Karten
    burst(x, y, n, cols, sp = 40, life = 0.5, g = 0, s = 1) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random() * 0.7); this.part(x, y, Math.cos(a) * v, Math.sin(a) * v, life * (0.6 + Math.random() * 0.6), cols[i % cols.length], s, g); }
    }
    consume() {
      const t = this.sim.t;
      for (const ev of this.sim.events) {
        if (ev.e === 'cast') this.castFx(ev);
        else if (ev.e === 'king') { this.burst(ev.x, ev.y - 14, 30, ['#ffffff', '#ffe98a', '#ffcc33', '#ff9a3c'], 80, 0.6, -40, 2); this.num(ev.x, ev.y - 34, 'KILL-KING!', '#ffd84a'); }
        else if (ev.e === 'gast') { if (root.Trio) root.Trio.ereignis(this, ev, t); }
        else if (ev.e === 'streit') { if (root.Urzeit) root.Urzeit.ereignis(this, ev, t); }
        else if (ev.e === 'lati') { if (root.Lati) root.Lati.ereignis(this, ev, t); }
        else if (ev.e === 'charge') this.charges.push(ev);
        else if (ev.e === 'uhrWeg') { for (const c of [...this.charges, ...this.casts]) if (c.a === ev.a && c.def.kreis) { c.t1 = ev.um(c.t1); if (c.tc) c.tc = ev.um(c.tc); } }
        else if (ev.e === 'shotCut') this.fx = this.fx.filter(f => f.src !== ev.c);
        else if (ev.e === 'mirHit' && ev.fort) { this.strikes.push({ vis: 'fortHit', k: 'metal', x: ev.x, y: ev.y, t0: t, dur: 0.35 }); this.burst(ev.x, ev.y - 13, 14, ['#ffffff', '#ffd23f', '#c8d2e4'], 80, 0.35, 60, 1); }
        else if (ev.e === 'crush') { const r = Math.max(14, Math.min(40, ev.r)); this.strikes.push({ vis: 'crushed', k: ev.k, x: ev.x, y: ev.y, r, t0: t, dur: 0.6, seed: Math.random() * 1000, tear: ev.tear }); if (!ev.quiet) this.num(ev.x, ev.y - 20, ev.tear ? 'ZERRISSEN!' : 'PLATT!', ev.tear ? '#ff9af0' : '#e8eef8'); this.shakeUntil = Math.max(this.shakeUntil, t + 0.12); }
        else if (ev.e === 'mirHit') { this.strikes.push({ vis: 'mirHit', k: 'psychic', x: ev.x, y: ev.y, t0: t, dur: 0.35 }); this.burst(ev.x, ev.y - 13, 12, ['#ffffff', '#ffc2f4', '#9fe7ff'], 70, 0.35, 0, 1); }
        else if (ev.e === 'mirPop') { this.strikes.push({ vis: 'mirPop', k: 'psychic', x: ev.x, y: ev.y, r: ev.r, t0: t, dur: 0.45 }); for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; this.part(ev.x + Math.cos(q) * ev.r, ev.y - 13 + Math.sin(q) * ev.r * 0.9, Math.cos(q) * 45, Math.sin(q) * 45, 0.5, ['#ffffff', '#ffc2f4', '#d45bff', '#9fe7ff'][i % 4], i % 3 ? 1 : 2, 40); } }
        else if (ev.e === 'mirStart') this.burst(ev.f.x, ev.f.y - 13, 18, ['#ffffff', '#ffc2f4', '#9fe7ff'], 55, 0.4, 0, 1);
        else if (ev.e === 'magStart' || ev.e === 'magFire') this.burst(ev.f.x, ev.f.y - (ev.e === 'magFire' ? 34 + ev.r : 14), 22, ['#ffffff', '#d8dde8', '#5ab0ff', '#ff5a5a'], 80, 0.4, 0, 1);
        else if (ev.e === 'taunt') { this.strikes.push({ vis: 'taunt', k: 'dark', x: ev.f.x, y: ev.f.y, r: ev.r, t0: t, dur: 0.6 }); this.burst(ev.f.x, ev.f.y - 14, 20, ['#ff3a5a', '#8a4dff', '#ffffff'], 70, 0.4, 0, 2); }
        else if (ev.e === 'lash') { this.burst(ev.x, ev.y - 14, 6, ['#ffffff', '#ffc2e8', '#ff5fb8'], 45, 0.3, 0, 2); }
        else if (ev.e === 'spearHit') { this.burst(ev.x, ev.y - 13, 8, ['#ffffff', '#d4f6ff', '#7fd4ff'], 55, 0.45, 60, 1); this.strikes.push({ vis: 'hailHit', k: 'ice', x: ev.x, y: ev.y, r: 14, t0: this.sim.t, dur: 0.5, seed: Math.random() * 6 }); }
        else if (ev.e === 'spearEnd') { this.strikes.push({ vis: 'icePop', k: 'ice', x: ev.x, y: ev.y, r: ev.r, t0: this.sim.t, dur: 0.6, seed: Math.random() * 6 }); this.burst(ev.x, ev.y - 12, 16, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 75, 0.6, 110, 1); }
        else if (ev.e === 'strike') this.strikeFx(ev);
        else if (ev.e.startsWith('neu')) { if (FX() && FX().neuEvent) FX().neuEvent(this, ev, t); } // neue Attacken: attack-fx4.js
        else if (ev.e === 'zip') this.strikes.push({ vis: 'zip', k: ev.k, x: ev.x, y: ev.y, to: ev.to, hop: ev.dur, t0: ev.t, dur: ev.dur + 0.22, seed: Math.random() * 100 });
        else if (ev.e === 'zipHit') { this.strikes.push({ vis: 'zipHit', k: ev.k, x: ev.x, y: ev.y, t0: ev.t, dur: 0.34, seed: Math.random() * 100 }); this.burst(ev.x, ev.y - 14, 12, this.P(ev.k).slice(0, 3), 75, 0.3, 0, 1); this.glows.push({ x: ev.x, y: ev.y - 14, r: 12, c: this.P(ev.k)[2], c2: this.P(ev.k)[0], t0: ev.t, dur: 0.22 }); }
        else if (ev.e === 'phantom') { // Schemenriss: Riss schließt sich bzw. reißt neu auf, Schattenbahn
          this.strikes.push({ vis: 'riftGate', k: 'psychic', x: ev.x, y: ev.y + (ev.st ? 1 : 0), out: ev.st, t0: t, dur: ev.st ? 0.5 : 0.45, seed: Math.random() * 100 }); this.burst(ev.x, ev.y - 6, 14, ['#0c0414', '#3a1060', '#d14bf0', '#8e1024'], 55, 0.45, -20);
          if (ev.st) { this.strikes.push({ ...ev, vis: 'riftDash', k: 'psychic', t0: t, dur: 1.05, seed: Math.random() * 100 }); this.shakeUntil = Math.max(this.shakeUntil, t + 0.2); this.darkUntil = Math.max(this.darkUntil, t + 0.75); }
        }
        else if (ev.e === 'drop') this.drops.push(ev);
        else if (ev.e === 'cloud') this.clouds.push(ev);
        else if (ev.e === 'boomWave') { this.shakeUntil = Math.max(this.shakeUntil, t + (ev.w.last ? 0.45 : 0.15)); if (ev.w.last) this.stoss(ev.w.x, 0.8); if (ev.w.last) this.burst(ev.w.x, ev.w.y - 10, 26, ['#ffffff', '#fff6cc', '#ffdc7a', '#c8d2e4'], 120, 0.5, 20, 2); }
        else if (ev.e === 'ringOn') { const A = this.center(ev.f); this.burst(A.x, A.y, 14, ['#ffffff', '#ffe066', '#ff9ad0'], 55, 0.4, 0, 1); }
        else if (ev.e === 'ringPop') { const A = this.center(ev.f); this.strikes.push({ vis: 'ringPop', k: 'fairy', x: A.x, y: A.y, t0: t, dur: 0.6, seed: Math.random() * 6 }); this.shakeUntil = Math.max(this.shakeUntil, t + 0.25); this.burst(A.x, A.y, 26, ['#ffffff', '#ffe066', '#ff74c0', '#ffb2dc'], 95, 0.6, 20, 2); }
        else if (ev.e === 'ringBreak') { const A = this.center(ev.f); this.strikes.push({ vis: 'ringBreak', k: 'fairy', x: A.x, y: A.y, t0: t, dur: 0.55, seed: Math.random() * 6 }); this.num(A.x, A.y - 22, 'HALBER SCHADEN', '#ffb2dc'); }
        else if (ev.e === 'bondTick') this.shakeUntil = Math.max(this.shakeUntil, t + 0.3);
        else if (ev.e === 'judgment') this.skies.push({ j: ev.j, open: false });
        else if (ev.e === 'flock') this.flocks.push(ev);
        else if (ev.e === 'zstrike' && ev.storm) this.stormBolt(ev);
        else if (ev.e === 'zstrike') this.strikeFx({ vis: 'bolt', k: ev.k, x: ev.x, y: ev.y, r: 8 });
        else if (ev.e === 'zone' && ev.z.def.storm) { this.flashUntil = t + 0.12; this.flashCol = '#d8d4ff'; this.shakeUntil = Math.max(this.shakeUntil, t + 0.2); if (ev.z.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + 0.2); }
        else if (ev.e === 'volcano') { this.decal('fire', ev.x, ev.y + 2, 30, ev.dur + 4); for (let i = 0; i < 30; i++) this.part(ev.x + (Math.random() - 0.5) * 30, ev.y, (Math.random() - 0.5) * 90, -30 - Math.random() * 60, 0.7, ['#5a3a2a', '#3a2418', '#8a5a34', '#ff6a1f'][i % 4], i % 3 ? 1 : 2, 160); }
        else if (ev.e === 'env') root.ArenaArt.event(this, ev);
        else if (ev.e === 'darken') { if (isUlt(ev.def)) this.darkUntil = Math.max(this.darkUntil, t + ev.dur); }
        else if (ev.e === 'rock') this.burst(ev.x, ev.y, 18, ['#8a7a6a', '#5a4a3e', '#b0906a'], 45, 0.5, 60);
        else if (ev.e === 'crumble' && ev.kind === 'hammer') this.burst(ev.x, ev.y - 10, 22, ['#ffd04d', '#fff6c8', '#c8d2e4', '#8c98b0'], 45, 0.6, 30, 1); // Titanhammer löst sich in Funken auf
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
        } else if (ev.e === 'warp') { // Raumschlag: hier verschluckt, dort ausgespuckt
          for (const [x, y, zu] of [[ev.x0, ev.y0, 1], [ev.x1, ev.y1, 0]]) { this.strikes.push({ vis: 'warp', k: 'dragon', x, y, zu, t0: t, dur: 0.7, seed: 0 }); this.burst(x, y - 12, 16, ['#ffffff', '#ff9cec', '#7ad8ff'], 55, 0.5, -10, 2); } this.num(ev.x1, ev.y1 - 34, 'TELEPORT!', '#ff9cec');
        } else if (ev.e === 'eject') { // Fluchtknopf
          for (const [x, y] of [[ev.x0, ev.y0], [ev.x1, ev.y1]]) this.burst(x, y - 12, 18, ['#ffffff', '#ff6a6a', '#ffd84a'], 55, 0.5, -20, 2); this.num(ev.x1, ev.y1 - 34, 'FLUCHT!', '#ff8a7a');
        } else if (ev.e === 'doll') { // Poképuppe
          this.burst(ev.x, ev.y - 8, 16, ['#ffffff', '#cfe6ff', '#ffe2a8'], 45, 0.45, 20, 2); this.num(ev.x, ev.y - 40, 'PUPPE!', '#a8d4ff');
        } else if (ev.e === 'dollHit') { // Füllwatte fliegt
          this.burst(ev.x, ev.y - 15, ev.take ? 22 : 10, ['#ffffff', '#f4ecdc', '#8fc0f0'], ev.take ? 65 : 45, 0.5, 40, 2); if (ev.take) this.num(ev.x, ev.y - 40, 'BLOCK', '#a8d4ff');
        } else if (ev.e === 'dollEnd') { this.burst(ev.x, ev.y - 14, 18, ['#ffffff', '#e4dcf0', '#cfe6ff'], 40, 0.5, -10, 2);
        } else if (ev.e === 'smoke') { // Rauchball: Rauch, solange ihn niemand angreift
          const A = this.center(ev.f); for (let i = 0; i < 7; i++) this.part(A.x + (Math.random() - 0.5) * 22, A.y + 6 - Math.random() * 16, (Math.random() - 0.5) * 12, -6 - Math.random() * 10, 0.7 + Math.random() * 0.4, ['#d8d4e0', '#a8a4b4', '#7c7888'][i % 3], 3);
        } else if (ev.e === 'blade') { // Klinge trifft und zerspringt
          this.burst(ev.x, ev.y - 12, ev.ice ? 14 : 9, ev.ice ? ['#ffffff', '#9fe7ff', '#3a8ab8'] : ['#ffffff', '#c8d0e0', '#6a7088'], 55, 0.4, 90);
        } else if (ev.e === 'ward') { // Zapfen fängt einen Angriff ab
          this.burst(ev.x, ev.y - 13, 16, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 60, 0.5, 90, 2); const A = this.center(ev.f); this.num(A.x, A.y - 22, 'ABGEWEHRT', '#9fe7ff');
        } else if (ev.e === 'sleep') { const A = this.center(ev.f); this.num(A.x, A.y - 22, 'SCHLAF', '#c8b4ff');
        } else if (ev.e === 'fear') { const A = this.center(ev.f); this.num(A.x, A.y - 22, 'ANGST', '#c9a0ff');
        } else if (ev.e === 'starUp') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 10, ['#ffe27a', '#ffffff', '#ff9ad8'], 30, 0.5, -20); this.num(x, y - 34, 'STERNENLICHT', '#ffe27a');
        } else if (ev.e === 'rally') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 10, ['#ff9a3c', '#ffd27a', '#8a4dff'], 30, 0.5, -20); this.num(x, y - 34, 'DRACHENWUT', '#ffb030');
        } else if (ev.e === 'soulUp') { // die geraubte Seele zieht vom Besiegten in den Anwender
          for (let i = 0; i < 22; i++) { const q = Math.random(), T = 0.35 + Math.random() * 0.35, X = ev.bx + (Math.random() - 0.5) * 20, Y = ev.by - 14 - q * 14; this.part(X, Y, (ev.x - X) / T, (ev.y - 16 - Y) / T, T, ['#9a5cff', '#d8bcff', '#5a2a9a', '#ffffff'][i % 4], i % 3 ? 2 : 1, 0); }
          this.burst(ev.x, ev.y - 14, 14, ['#9a5cff', '#d8bcff', '#2b1148'], 40, 0.6, -30); this.num(ev.x, ev.y - 34, 'SEELE GERAUBT', '#d8bcff');
        } else if (ev.e === 'delay') { if (ev.zeit) this.strikes.push({ vis: 'timeLock', k: 'dragon', f: ev.f, x: ev.x, y: ev.y, t0: t, dur: 1.5, seed: 0 }); this.num(ev.x, ev.y - 30, '+' + String(ev.s).replace('.', ',') + ' S', '#f5a3ff'); this.burst(ev.x, ev.y - 16, 8, ['#f5a3ff', '#d45bff', '#ffffff'], 25, 0.5, -10);
        } else if (ev.e === 'poolTick') { this.burst(ev.x, ev.y - 4, 8, ['#a04de0', '#d8a0ff', '#8ad84a'], 25, 0.5, -10);
        } else if (ev.e === 'shatter') { this.burst(ev.x, ev.y - 14, 22, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 75, 0.5, 90, 2); // Splittereis
        } else if (ev.e === 'wachs') { const A = this.center(ev.f); this.burst(ev.x, ev.y - 12, 14, ['#c4f4a8', '#5ac84a', '#ffffff'], 26, 0.7, -30); this.num(A.x, A.y - 22, 'WACHSTUM +' + Math.round(ev.p * 100) + ' %', '#8ae06a');
        } else if (ev.e === 'fluch') { // Jens: Die Seele des Besiegten fährt in den Sieger
          for (let i = 0; i < 20; i++) { const T = 0.35 + Math.random() * 0.35, X = ev.x0 + (Math.random() - 0.5) * 20, Y = ev.y0 - 14 - Math.random() * 12; this.part(X, Y, (ev.x - X) / T, (ev.y - 16 - Y) / T, T, ['#7a3cff', '#c9a0ff', '#2b1148', '#8affc8'][i % 4], i % 3 ? 2 : 1, 0); }
          this.burst(ev.x, ev.y - 14, 14, ['#7a3cff', '#c9a0ff', '#2b1148'], 40, 0.6, -30); this.num(ev.x, ev.y - 34, 'VERFLUCHT', '#c9a0ff');
        } else if (ev.e === 'rampe') { this.burst(ev.x, ev.y - 12, 18, ['#ffffff', '#ffe86a', '#ff5ad0', '#5ae8ff'], 56, 0.6, -20, 2); this.num(ev.x, ev.y - 40, 'RAMPENLICHT!', '#ffe86a');
        } else if (ev.e === 'strom') { this.strikes.push({ vis: 'stormBolt', k: 'electric', x: ev.x, y: ev.y, r: 14, t0: t, dur: 0.6, seed: Math.random() * 1000 }); this.burst(ev.x, ev.y - 10, 16, ['#ffffff', '#ffe14d', '#ffb800'], 70, 0.4, 20); this.num(ev.x, ev.y - 40, 'STROMSCHLAG!', '#ffe14d'); this.shakeAmp = Math.max(this.shakeAmp, 2); this.shakeUntil = Math.max(this.shakeUntil, t + 0.16);
        } else if (ev.e === 'tele') { // Willi: Konfetti und Funken an beiden Stellen
          for (const [x, y] of [[ev.x0, ev.y0], [ev.x1, ev.y1]]) { this.burst(x, y - 12, 20, ['#ffffff', '#e23c9a', '#8a4dff', '#ffd84a'], 55, 0.6, -10, 2); this.impacts.push({ k: 'psychic', x, y: y - 8, t0: t, dur: 0.3, seed: Math.random() * 100 }); } this.num(ev.x1, ev.y1 - 36, 'HOKUSPOKUS!', '#ff9ce0');
        } else if (ev.e === 'abschlag') { this.num(ev.x, ev.y - 40, 'ABSCHLAG!', '#d8f7ff');
        } else if (ev.e === 'fling') { this.num(ev.x, ev.y - 34, 'WEGGESCHLEUDERT', '#ffb03a'); this.burst(ev.x, ev.y - 8, 14, ['#ffffff', '#ffcf7a', '#8a7f9e'], 90, 0.4);
        } else if (ev.e === 'crash') { this.burst(ev.x, ev.y - 10, 22, ['#ffffff', '#ffcc33', '#8a7f9e', '#5d5470'], 100, 0.45, 60, 2); this.strikes.push({ vis: 'dust', k: 'fighting', x: ev.x, y: ev.y, r: 16, t0: t, dur: 0.45, seed: Math.random() * 1000 }); this.stoss(ev.x, 0.6); this.shakeAmp = Math.max(this.shakeAmp, 3); this.shakeUntil = Math.max(this.shakeUntil, t + 0.18);
        } else if (ev.e === 'full') {
          this.num(ev.x, ev.y - 26, 'VOLLTREFFER!', '#ffd23f'); this.burst(ev.x, ev.y - 12, 16, ['#ffffff', '#ffd23f', '#ff8a2a'], 90, 0.4);
        } else if (ev.e === 'hide') { this.burst(ev.x, ev.y - 6, 22, ['#150820', '#6a2ec8', '#c98aff', '#ff9ad8'], 45, 0.6, -20, 2); this.num(ev.x, ev.y - 34, 'VERSCHWUNDEN', '#d8bcff'); // Lola
        } else if (ev.e === 'rise') {
          this.burst(ev.x, ev.y, 22, ['#150820', '#2b1240', '#6a2ec8', '#8a4dff'], 45, 0.6, 30, 2);
        } else if (ev.e === 'dreamDrain') { // Traumfunken fliegen vom Ziel zu Darkrai
          const h = ev.a.sh || ev.a; for (let i = 0; i < 18; i++) { const T = 0.45 + Math.random() * 0.35, sx = ev.x + (Math.random() - 0.5) * 20, sy = ev.y - 14 + (Math.random() - 0.5) * 18; this.part(sx, sy, (h.x - sx) / T, (h.y - sy) / T, T, ['#ff8ae0', '#c9a8ff', '#7ff0ff'][i % 3], i % 3 ? 2 : 1); }
        } else if (ev.e === 'cleanse') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 14, ['#ffffff', '#c8ffb0', '#7ad84a', '#aef0ff'], 30, 0.6, -30); this.num(x, y - 30, 'GEREINIGT', '#a6f08a');
        } else if (ev.e === 'deflect') { this.burst(ev.x, ev.y - 14, 16, ['#ffffff', '#c8d0e0', '#8a95a8'], 60, 0.4, 60); this.num(ev.x, ev.y - 30, 'ABGEPRALLT', '#dfe6f4');
        } else if (ev.e === 'freeze') { this.burst(ev.x, ev.y - 14, 18, ['#ffffff', '#d4f6ff', '#7fdcff'], 32, 0.6, 30); this.num(ev.x, ev.y - 30, 'EINGEFROREN', '#9fe7ff');
        } else if (ev.e === 'tired') { this.burst(ev.x, ev.y - 10, 12, ['#ffb3dc', '#f28bbd', '#8a5a78'], 26, 0.6, 40); this.num(ev.x, ev.y - 34, 'GESCHWÄCHT', '#ffb3dc');
        } else if (ev.e === 'lifted') { this.burst(ev.x, ev.y - 6, 14, ['#f5a3ff', '#d45bff', '#ffffff'], 26, 0.7, -40); this.num(ev.x, ev.y - 34, 'SCHWEBT', '#f5a3ff');
        } else if (ev.e === 'rescue') { const A = this.center(ev.f); this.burst(A.x, A.y - 4, 20, ['#ff9ac8', '#ffffff', '#6dff7a'], 34, 0.8, -40); this.num(A.x, A.y - 26, 'ERSTE HILFE!', '#ff9ac8');
        } else if (ev.e === 'tonic') { const A = this.center(ev.f), po = ev.k === 'potion'; this.burst(A.x, A.y - 4, 20, po ? [ev.T.c, '#ffffff', '#6dff7a'] : ['#ffe27a', '#ffffff', '#9af0d0'], 34, 0.8, -40); this.num(A.x, A.y - (po ? 26 : 44), po ? ev.T.n.toUpperCase() + '!' : 'HYPERHEILER!', po ? ev.T.c : '#ffe27a');
        } else if (ev.e === 'revive') { this.opts.onRevive?.(ev); this.burst(ev.x, ev.y - 8, 26, ['#c9a8ff', '#8a4dff', '#f4f0ff'], 40, 0.9, -40, 2); this.num(ev.x, ev.y - 34, 'WIEDER DA!', '#c9a8ff');
        } else if (ev.e === 'burnJump') { // Funken fliegen vom besiegten zum nächsten Gegner
          for (let i = 0; i < 12; i++) { const T = 0.25 + Math.random() * 0.2, sx = ev.x0 + (Math.random() - 0.5) * 12, sy = ev.y0 - 12 + (Math.random() - 0.5) * 12; this.part(sx, sy, (ev.x - sx) / T, (ev.y - 12 - sy) / T, T, ['#ff9a3c', '#ffd04d', '#ff5a1a'][i % 3], i % 3 ? 2 : 1); }
          this.burst(ev.x, ev.y - 10, 12, ['#ff9a3c', '#ffd04d', '#ffffff'], 30, 0.6, -20);
        } else if (ev.e === 'evade') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 8, ['#2b1240', '#8a4dff', '#d4c8ff'], 25, 0.35, 0); this.num(x, y - 30, 'AUSGEWICHEN', '#c8a8ff');
        } else if (ev.e === 'miss') {
          if (ev.quiet) continue;
          const x = Math.round(ev.x), y = Math.round(ev.y);
          this.burst(x, y - 2, 8, ['#8a7f9e', '#5d5470', '#b0a8c4'], 22, 0.4, 30); this.decal('normal', x, y + 2, 5, 2.5);
          if (ev.k === 'electric') { this.impacts.push({ k: 'electric', x, y: y - 6, t0: t, dur: 0.2, seed: Math.random() * 100 }); }
          this.num(x, y - 26, 'DANEBEN', '#b9b3cc');
        } else if (ev.e === 'dot') {
          const B = this.center(ev.b); this.num(B.x + 6, B.y - 8, String(ev.d), ['burn', 'lava', 'pitch', 'meteor', 'geyser', 'blast'].includes(ev.kind) ? '#ff9a3c' : ev.kind === 'shock' ? '#ffe14d' : ['icefall', 'lake', 'weather', 'shatter'].includes(ev.kind) ? '#9fe7ff' : ['rockfall', 'fallen', 'arrow'].includes(ev.kind) ? '#ffcc33' : ev.kind === 'spore' || ev.kind === 'bite' ? '#ff9cf0' : ev.kind === 'stomp' || ev.kind === 'crash' ? '#ffcc33' : ev.kind === 'swamp' || ev.kind === 'gas' || ev.kind === 'vine' ? '#8ac84a' : ev.kind === 'spikes' ? '#e8e8f4' : ev.kind === 'late' ? '#c8d2e4' : ev.kind === 'tree' ? '#ffcc33' : '#c77dff');
        } else if (ev.e === 'treefall') { // Baum kippt um
          this.felled.push({ o: ev.o, dir: ev.dir, t0: this.sim.t });
          const stone = ev.o.kind === 'pillar' || ev.o.kind === 'obel' || ev.o.kind === 'knight' || ev.o.kind === 'tower', shr = ev.o.kind === 'gshroom', eis = ev.o.kind === 'icepil', holz = ev.o.kind === 'mast';
          this.burst(ev.o.x, ev.o.y - 4, 10, eis ? ['#ffffff', '#bfe6fa', '#6ab0dc'] : holz ? ['#c8a884', '#8a6a54', '#f0e4cc'] : stone ? ['#b89a6a', '#d8c08a', '#8a7048'] : shr ? ['#ffe6ac', '#f6e0ff', '#a583cc'] : ['#5a3a1c', '#8a5a2c', '#2a6e24'], 30, 0.5, 60); this.num(ev.o.x, ev.o.y - (ev.o.kind === 'tower' ? 62 : 40), stone || eis || holz ? 'KRACH!' : 'TIMBER!', '#ffcc33');
        } else if (ev.e === 'treeland') { // Baum schlägt auf
          const FX = root.ArenaHD.kit.FX[this.sim.arenaId]; if (!(FX && FX(this, { v: 'treeland', x: ev.x, y: ev.y }))) this.burst(ev.x, ev.y - 2, 22, ev.wood ? ['#c8a884', '#8a6a54', '#f0e4cc', '#d2a672'] : ev.ice ? ['#ffffff', '#d4f2ff', '#8cccf0', '#3a86bc'] : ev.stone ? ['#b89a6a', '#d8c08a', '#8a7048', '#c8b890'] : ev.shroom ? ['#ffb0ec', '#ffe6ac', '#a8fff0', '#c89aff'] : ['#2a6e24', '#5aaa3a', '#8a7a5a', '#c8b890'], 50, 0.6, 80, 2); this.shakeUntil = this.quakeUntil = this.sim.t + 0.25;
        } else if (ev.e === 'break') { // Hindernis zerbricht
          const cols = { tree: ['#2a6e24', '#5a3a1c', '#5aaa3a'], basalt: ['#3a3436', '#c8401a', '#1e1a1c'], statue: ['#9a92a0', '#6a6270', '#b8b0c0'], pillar: ['#b89a6a', '#d8c08a', '#8a7048'], crystal: ['#9fe7ff', '#e6f8ff', '#3a8ab8'], pine: ['#1f4a3e', '#f4f8ff', '#4a2e1e'], snowman: ['#ffffff', '#dfe8f4', '#ff8a2a'], lantern: ['#ffd04d', '#3a2a1a', '#ff9a3c'], grave: ['#4a4a56', '#6a6a78', '#2a2a34'], chest: ['#8a5a2a', '#ffd04d', '#5a3a1a'], barrel: ['#7a4e26', '#ff8a2a', '#3a2410'], bush: ['#2a7a2c', '#4aa03a', '#164a1a'], berrybush: ['#2a7a2c', '#ff4a5a', '#164a1a'], boulder: ['#6a5a4c', '#8a7864', '#2a221c'], rock: ['#6a6a76', '#a8a8b4', '#3a3a44'], sign: ['#c89858', '#5a3a1e', '#e0b878'], wall: ['#e8cfa4', '#b08a64', '#6c4e42', '#a8a860'], twall: ['#e8cfa4', '#b08a64', '#6c4e42'], cart: ['#c08a5c', '#8e5e3c', '#5c3a30'], hay: ['#ffe48a', '#e0b040', '#a87424'], dummy: ['#ffe48a', '#d09a4a', '#8e5e3c'], rack: ['#c08a5c', '#dfe6f4', '#8e5e3c'], crate: ['#d8a470', '#a06c44', '#5c3a34'], kettle: ['#2a2430', '#5a5468', '#ff9a3c'], stall: ['#3a6ad0', '#f4f0e4', '#d8a470'], barr: ['#d8a470', '#a06c44', '#5c3a34'], sacks: ['#e8d4a8', '#c8a878', '#f4e6c8'], pot: ['#d88a5a', '#a85a38', '#f0b88a'], armory: ['#8a94b4', '#d8a470', '#ffd95a'], firecr: ['#ff6a1f', '#ffe36b', '#a8240f'], icecr: ['#9fe7ff', '#ffffff', '#3a8ab8'], icepil: ['#ffffff', '#bfe6fa', '#6ab0dc'], cargo: ['#d8a470', '#a06c44', '#5c3a34'], ribs: ['#c8a884', '#8a6a54', '#4a3430'], mast: ['#c8a884', '#8a6a54', '#f0e4cc'], boat: ['#c87a54', '#e8d8b8', '#5c3a34'], cabin: ['#8a5a3c', '#d8a470', '#ffd95a'], icespk: ['#ffffff', '#bfe6fa', '#4a90c4'], iceblk: ['#ffffff', '#d4f2ff', '#8cccf0'], eiswall: ['#ffffff', '#b0daf0', '#3f86ba'], frock: ['#ffffff', '#bfe6fa', '#7a8cac'], icewin: ['#ffffff', '#d4f2ff', '#8cccf0'], boomcr: ['#ffe14d', '#ffffff', '#a87a10'], mirror: ['#8ad0f4', '#ffffff', '#ffd04d'], coil: ['#e8963a', '#7ad0ff', '#4a4a5a'], toxic: ['#a84ad8', '#4a9a44', '#c8f04a'], vine: ['#3a9a3a', '#7ad85a', '#5a3e22'], clam: ['#f0b0dc', '#b86aa8', '#ffffff'], stalag: ['#6a564c', '#8e7868', '#2a201c'], magnet: ['#32323e', '#c83a3a', '#3a6ae0'], rootgate: ['#7a5434', '#3a8a30', '#5e4c40'], icegate: ['#ffffff', '#bfe6f8', '#6ab0d8'], crackwall: ['#7c6654', '#5e4c40', '#9a8470'], crypt: ['#5a5668', '#3a3848', '#8a88a0'], cell: ['#8a869a', '#b0aec4', '#5a5668'], puff: ['#ffc4ec', '#fff4fc', '#d070c0'], snapper: ['#ff5a94', '#4cc084', '#ffe89a'], hollow: ['#6a4c64', '#a8849a', '#4cb486'] }[ev.kind] || ['#888', '#aaa', '#555'];
          const FX = root.ArenaHD.kit.FX[this.sim.arenaId], wand = ev.kind === 'crackwall' && root.ArenaHD.kit.WAND; if (wand) wand(this, ev.x, ev.y, true); else if (!(FX && FX(this, { v: 'break', x: ev.x, y: ev.y, kind: ev.kind, boom: ev.boom }))) this.burst(ev.x, ev.y - 10, 26, cols, 60, 0.8, 90, 2); if (['hay', 'dummy', 'rack', 'crate', 'stall', 'barr', 'cargo', 'ribs', 'boat', 'cabin'].includes(ev.kind) && root.ArenaHD && root.ArenaHD.kit.truemmer) root.ArenaHD.kit.truemmer(this, ev.x, ev.y, 9, 0.9, 'holz'); if (ev.kind !== 'puff' && ev.kind !== 'icepil' && !(FX && ev.boom)) this.num(ev.x, ev.y - 30, ['pot', 'icespk', 'iceblk', 'frock', 'icewin', 'eiswall'].includes(ev.kind) ? 'KLIRR!' : 'KRACH!', '#ffcc33'); this.shakeUntil = this.quakeUntil = this.sim.t + 0.2;
        } else if (ev.e === 'ohit') {
          if (ev.o.kind === 'crackwall' && root.ArenaHD.kit.WAND) root.ArenaHD.kit.WAND(this, ev.o.x, ev.o.y); else if (Math.random() < 0.6) this.burst(ev.o.x, ev.o.y - 10, 4, ['#ffffff', '#bbbbbb'], 30, 0.3, 60);
        } else if (ev.e === 'focus') { // Items
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'FOKUSBAND!', '#ffd84a'); this.burst(A.x, A.y, 16, ['#ffffff', '#ffe98a', '#ffb300'], 40, 0.6, -20);
        } else if (ev.e === 'lux') { // Luxusbombe
          const A = this.center(ev.a); this.burst(A.x, A.y, 30, ['#ffffff', '#ffd84a', '#ff8a2a', '#c8322a'], 75, 0.6, 20, 2); this.num(A.x, A.y - 24, 'LUXUSBOMBE!', '#ffd84a'); this.num(A.x + 6, A.y - 8, String(ev.d), '#ffb05a');
        } else if (ev.e === 'carry') { // Nachttrage
          const A = this.center(ev.f); this.burst(A.x, A.y, 18, ['#ffffff', '#bfe0ff', '#5a8af0'], 35, 0.6, -30); this.num(A.x, A.y - 22, 'NACHTTRAGE!', '#a8d4ff'); this.opts.onCarry?.(ev);
        } else if (ev.e === 'berry') {
          const A = this.center(ev.f), c = AR.BERRY_COL[ev.k] || AR.BERRY_COL.berry; this.num(A.x, A.y - 22, ITEMS[ev.k].n.toUpperCase() + '!', c[1]); this.burst(A.x, A.y - 4, 12, [c[0], c[1], '#ffffff'], 28, 0.5, -30);
        } else if (ev.e === 'thorns') {
          const A = this.center(ev.a); this.num(A.x + 6, A.y - 8, String(ev.d), '#c8b48a'); this.burst(A.x, A.y, 6, ['#c8b48a', '#8a7a5a'], 24, 0.35, 0);
        } else if (ev.e === 'barrier') {
          const A = this.center(ev.f); this.num(A.x - 4, A.y - 8, '◇' + ev.d, '#9fe7ff');
        } else if (ev.e === 'bubHit') { // Rocko: die äußere Blase ist weg, die innere hält noch
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'HÄLT!', '#ffd27a'); this.burst(A.x, A.y - 4, 10, ['#ffd27a', '#e8fbff', '#9fe7ff'], 40, 0.35, 0);
        } else if (ev.e === 'last') { const A = this.center(ev.f); this.burst(A.x, A.y - 4, 22, ['#ffd84a', '#c22cff', '#ffffff'], 40, 0.7, -40); this.num(A.x, A.y - 26, 'JETZT ERST RECHT!', '#ffd84a');
        } else if (ev.e === 'unshield') { // Raumschlag hat den Schutz durchbrochen
          const A = this.center(ev.f); this.num(A.x, A.y - 30, 'DURCHBROCHEN!', '#ff9af0'); this.burst(A.x, A.y - 4, 22, ['#ffffff', '#ff9af0', '#b45bff', '#9fe7ff'], 65, 0.5, 0, 2); this.strikes.push({ vis: 'shieldUp', k: 'psychic', x: A.x, y: A.y, t0: this.sim.t, dur: 0.35 });
        } else if (ev.e === 'pop') { // Projektilschild platzt
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'PLOPP!', '#bfefff'); this.burst(A.x, A.y - 4, 18, ['#e8fbff', '#9fe7ff', '#ffffff'], 55, 0.45, 0);
          this.strikes.push({ vis: 'shieldUp', k: ev.f.k, x: A.x, y: A.y, t0: this.sim.t, dur: 0.35 });
        } else if (ev.e === 'maw') { this.sprung.pop(); this.maws.push({ f: ev.f, x: ev.x, y: ev.y, t0: t, k: ev.f.elite ? 1.4 : 1 }); this.shakeUntil = Math.max(this.shakeUntil, t + 0.9); this.quakeUntil = Math.max(this.quakeUntil, t + 0.9); this.burst(ev.x, ev.y, 26, ['#6a4a2a', '#8a6a3a', '#3a2614'], 60, 0.7, 80, 2);
        } else if (ev.e === 'bearSnap') { const o = this.sprung[this.sprung.length - 1]; if (o) o.big = ev.big; this.strikes.push({ vis: 'bearSnap', k: 'metal', x: ev.x, y: ev.y, big: ev.big, t0: t, dur: ev.big ? 0.75 : 0.45 }); if (ev.big) { this.num(ev.x, ev.y - 52, 'SCHNAPP!', '#ff4d4d'); this.shakeUntil = Math.max(this.shakeUntil, t + 0.25); this.quakeUntil = Math.max(this.quakeUntil, t + 0.25); }
        } else if (ev.e === 'toss') { this.burst(ev.x, ev.y, 18, ['#c8a878', '#8a6a4a', '#5a4632', '#ffffff'], 80, 0.5, 90, 2); this.strikes.push({ vis: 'dust', k: 'fighting', x: ev.x, y: ev.y, r: 14, t0: t, dur: 0.45, seed: Math.random() * 1000 });
        } else if (ev.e === 'trap') { // schießt aus dem Boden und bleibt sichtbar, solange sie den Gegner hält
          const z = ev.z, d = z.def, P = this.P(d.k), bear = d.vis === 'zBear';
          this.sprung.push({ ...z, x: bear ? ev.x : z.x, y: bear ? ev.y : z.y, out: true, t0: t, armT: null, until: t + (d.toss ? 0.9 : (d.stunFor || 2) + (d.rootAfter ? d.root : d.iceAfter || 0)) });
          this.burst(ev.x, ev.y - 3, 10, [P[0], P[1], '#ffffff'], 34, 0.4, 40); this.burst(z.x, z.y, 14, ['#6a4a2a', '#8a6a3a', '#3a2614'], 55, 0.5, 110, 2);
        } else if (ev.e === 'handOn') { const x = f => f.bx + (f.bw || 35) - 1, y = f => f.by + 2; this.burst(x(ev.f), y(ev.f), 8, ['#ffffff', '#dfeaff', '#ffe9a8'], 26, 0.45, -10);
        } else if (ev.e === 'allyHeal') { const A = this.center(ev.f); this.burst(A.x, A.y - 4, 9, ['#6dff7a', '#c8ffc8', '#ffffff'], 22, 0.6, -30);
        } else if (ev.e === 'para') { const A = this.center(ev.f); this.num(A.x, A.y - 24, 'GELÄHMT', '#ffe14d'); this.burst(A.x, A.y - 4, 8, ['#ffe14d', '#ffffff'], 30, 0.35, 0);
        } else if (ev.e === 'heal') {
          const A = this.center(ev.f); this.num(A.x - 6, A.y - 10, '+' + ev.h, '#6dff7a');
        } else if (ev.e === 'ringout') {
          if (ev.abyss) { this.sinks.push(ev.f); this.burst(ev.x, ev.y, 22, ['#8a4dff', '#2b1240', '#d45bff', '#150820'], 35, 0.7, -20); this.num(ev.x, ev.y - 34, 'VERSCHLUNGEN!', '#d45bff'); }
          else { this.burst(ev.x, ev.y, 14, ['#8a7f9e', '#5d5470', '#b0a8c4'], 30, 0.5, 60); this.num(ev.x, ev.y - 34, ev.f.strom ? 'MITGERISSEN!' : this.sim.arenaId === 'anne' ? 'PLATSCH!' : 'ABSTURZ!', ev.f.strom ? '#bfe8ff' : '#ffcc33'); }
        } else if (ev.e === 'ko') {
          const B = this.center(ev.b), ex = ev.b.exec && !ev.b.exec.back; // Seelenketten: Stempel und Splitter kommen erst beim Zerreißen
          if (!ex && (this.now || 0) - this.lastUltHit < 500 && !this.stamps.some(s => this.now - s.t0 < 350)) { this.slowUntil = this.now + 650; this.slowK = 0.3; this.stamps.push({ s: 'K.O.!', x: B.x, y: B.y - 10, t0: this.now, c: '#ff4d4d' }); } if (!ev.fall && !ex) this.burst(B.x, B.y, 16, ['#ffffff', '#bbbbbb', '#777777'], 30, 0.6, 20);
          if (this.opts.ghosts && ev.b.team === 'p' && this.opts.ghosts(ev.b)) this.ghosts.push({ x: B.x, y: B.y - 6, t0: this.sim.t, ph: Math.random() * 6 }); // Nuzlocke: Geist verlässt das Feld
          this.opts.onKo?.(ev);
        } else if (ev.e === 'enter' && ev.f.ausBaum) this.img(ev.f);
        else if (ev.e === 'enter') {
          const p = { x: ev.f.x, y: ev.f.y }; this.img(ev.f);
          setTimeout(() => this.burst(p.x, p.y, 10, ['#8a7f9e', '#5d5470'], 25, 0.4, 30), 0);
        }
      }
      this.sim.events.length = 0;
      this.fx = this.fx.filter(f => t <= f.t1 + 0.05);
      this.casts = this.casts.filter(c => t <= c.t1); this.charges = this.charges.filter(c => t <= c.t1 && c.a.alive);
      this.strikes = this.strikes.filter(s => t <= s.t0 + s.dur); this.flames = this.flames.filter(o => t <= o.t0 + o.dur && this.sim.slots.includes(o.f));
      this.drops = this.drops.filter(d => t <= d.t1); this.clouds = this.clouds.filter(c => t <= c.t1); this.flocks = this.flocks.filter(c => t <= c.t1);
      this.banners = this.banners.filter(b => t <= b.t0 + 1.2);
      this.decals = this.decals.filter(d => t <= d.t0 + d.life);
      this.glows = this.glows.filter(g => t <= g.t0 + g.dur);
      this.impacts = this.impacts.filter(f => t <= f.t0 + f.dur);
      this.nums = this.nums.filter(n => t <= n.t0 + 0.9);
    }
    tw(s) { return textW(s); }
    txt(s, x, y, c) { text(this.ctx, s, x, y, c); }
    num(x, y, s, c) { this.nums.push({ x, y, s, c, t0: this.sim.t }); }
    impact(k, x, y, t, ev) {
      const I = d => this.impacts.push({ k, x, y, t0: t, dur: d, seed: Math.random() * 100 });
      this.strikes.push({ vis: 'spark', k, x, y, t0: t, dur: 0.16, seed: Math.random() * 6 });
      if (ev.b) this.decal(k, ev.b.x + (Math.random() - 0.5) * 6, ev.b.y + 2, ev.tier >= 2 ? 7 : 5, 3.5);
      for (let i = 0; i < 6; i++) this.part(x + (Math.random() - 0.5) * 6, y, (Math.random() - 0.5) * 70, -30 - Math.random() * 50, 0.5 + Math.random() * 0.3, DEBRIS[k][i % DEBRIS[k].length], 1, 230);
      this.glows.push({ x, y, r: 7, c: this.P(k)[2], c2: this.P(k)[0], t0: t, dur: 0.2 });
      switch (k) {
        case 'fire': I(0.5); this.burst(x, y, 22, ['#fff36b', '#ffb02e', '#ff6a1f', '#d8341a', '#5a3a3a'], 55, 0.55, -30, 1); break;
        case 'water': I(0.45); for (let i = 0; i < 18; i++) this.part(x + (Math.random() - 0.5) * 6, y + 6, (Math.random() - 0.5) * 70, -30 - Math.random() * 50, 0.7, i % 3 ? '#3fa7ff' : '#bfe6ff', 1, 140); break;
        case 'grass': I(0.6); this.burst(x, y, 10, ['#5fd35a', '#2e9b3c', '#a6f08a'], 35, 0.6, 30, 1); break;
        case 'electric': I(0.36); this.burst(x, y, 14, ['#fff8b0', '#ffe14d', '#ffffff'], 70, 0.3, 0, 1); break;
        case 'psychic': I(0.6); this.burst(x, y, 10, ['#f5a3ff', '#d45bff'], 25, 0.6, -10, 1); break;
        case 'fighting': I(0.4); this.shakeUntil = t + (ev.crit ? 0.35 : 0.22); for (let i = 0; i < 16; i++) this.part(x, y + 8, (Math.random() - 0.5) * 90, -Math.random() * 25, 0.5, ['#8a6a4a', '#6a5a4a', '#b0906a'][i % 3], i % 4 ? 1 : 2, 60); break;
        case 'dark': I(0.45); for (let i = 0; i < 12; i++) this.part(x + (Math.random() - 0.5) * 20, y + 6, (Math.random() - 0.5) * 8, -15 - Math.random() * 20, 0.8, i % 2 ? '#2b1240' : '#8a4dff', 1, 0); break;
        case 'metal': I(0.36); this.burst(x, y, 16, ['#ffffff', '#fff3b0', '#c8d0e0'], 85, 0.25, 0, 1); break;
        case 'dragon': I(0.5); this.shakeUntil = t + 0.15; this.burst(x, y, 24, ['#8a4dff', '#ff9a3c', '#ffd27a', '#5a2dbf'], 60, 0.55, 0, 1); break;
        case 'normal': I(0.35); this.burst(x, y, 10, ['#ffffff', '#e8e8e8'], 45, 0.4, 0, 1); break;
        case 'fairy': I(0.9); this.burst(x, y, 14, ['#ffffff', '#ffc2e8', '#ff8fd0'], 35, 0.6, -10, 1); break;
        case 'ice': I(0.4); this.burst(x, y, 16, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 60, 0.45, 40, 1); break;
      }
    }
    update(dt) {
      for (const p of this.parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      this.parts = this.parts.filter(p => p.life > 0);
      if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
      for (const a of this.amb) { a.y -= a.v * dt; if (a.y < this.view.y + 24) { a.y = this.view.y + this.view.h - 8; a.x = this.view.x + Math.random() * this.view.w; } }
      // Status-Partikel und Spuren
      const t = this.sim.t;
      for (const f of this.sim.slots) {
        if (!f) continue;
        const tr = this.trails.get(f) || []; if (f.alive && f.dash && f.dash.until > t && !f.dash.bolt && !f.rolle && !(f.diveT1 > t) && !(f.hopT1 > t)) tr.push({ x: f.x, y: f.y, t }); this.trails.set(f, tr.filter(p => t - p.t < 0.18)); // auch nach dem K.o. aufräumen; Volttackle hat seine Blitzspur statt Nachbildern
        if (!f.alive) continue;
        const c = this.center(f);
        if (f.st.burn && f.st.burn.until > t && Math.random() < dt * 8) this.part(c.x + (Math.random() - 0.5) * 20, c.y + 4, 0, -18, 0.5, Math.random() < 0.5 ? '#ff9a3c' : '#ffd04d', 1, 0);
        if (f.st.fluch && f.st.fluch.until > t && Math.random() < dt * 14) this.part(c.x + (Math.random() - 0.5) * 26, c.y + 10 - Math.random() * 14, (Math.random() - 0.5) * 6, -20, 0.8, Math.random() < 0.6 ? '#7a3cff' : '#c9a0ff', 2, 0); // Jens: Geisterflammen
        if (f.st.poison && f.st.poison.until > t && Math.random() < dt * 5) this.part(c.x + (Math.random() - 0.5) * 20, c.y + 6, 0, -10, 0.8, '#b45cff', 1, 0);
        // Rückstoß: Staub an den Füßen · Sprung: Nachbilder
        if (f.kb && f.kb.until > t && Math.random() < dt * 40) this.part(f.x + (Math.random() - 0.5) * 16, f.y, -f.kb.vx * 0.1, -6, 0.4, Math.random() < 0.5 ? '#8a7f9e' : '#5d5470', 1, 20);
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
      if (FX() && FX().begin) FX().begin();
      const ctx = this.ctx, t = this.sim.t;
      const V = this.view; ctx.save(); ctx.setTransform(this.S, 0, 0, this.S, -V.x * this.S, -V.y * this.S); ctx.imageSmoothingEnabled = false;
      const now = this.now || 0; let ruck = null; // ruck: wie das ganze Bild gerade verschoben und vergrößert ist, damit die Fortsetzung am Bildschirmrand mitgeht (app.js, clRuck)
      if (this.zoom) { const q = (now - this.zoom.t0) / this.zoom.dur; if (q >= 1) this.zoom = null; else { const z = 1 + this.zoom.amt * (1 - q) * (1 - q); ctx.translate(this.zoom.x, this.zoom.y); ctx.scale(z, z); ctx.translate(-this.zoom.x, -this.zoom.y); ruck = { x: 0, y: 0, z, zx: this.zoom.x, zy: this.zoom.y }; } } // Kamera-Ruck zum Einschlag
      if (t < this.shakeUntil && t < this.quakeUntil) { const A = this.shakeAmp * SHAKE, S = this.S; const x = Math.round((Math.random() - 0.5) * 2 * A * S) / S, y = Math.round((Math.random() - 0.5) * 1.5 * A * S) / S;
        if (this.opts.rand) ctx.clearRect(V.x - 1, V.y - 1, V.w + 2, V.h + 2); // der frei werdende Streifen zeigt die Fortsetzung der Arena statt Resten vom letzten Bild
        ctx.translate(x, y); ruck = ruck || { z: 1, zx: V.x, zy: V.y }; ruck.x = x; ruck.y = y; } else this.shakeAmp = 2;
      this.ruck = ruck;
      ctx.drawImage(this.bg, V.x, V.y, V.w, V.h);
      root.ArenaArt.under(this, t);
      const wk = root.ArenaHD.kit.WANK?.[this.sim.arenaId], mit = (x, fn) => { const d = wk ? wk(this, x, t) : 0; if (!d) return fn(); ctx.translate(0, d); fn(); ctx.translate(0, -d); }; // Himmelsbrücke: Was auf ihr steht, schwankt in der Böe mit
      ctx.imageSmoothingEnabled = this.hd; for (const d of this.decals) { const left = d.t0 + d.life - t; ctx.globalAlpha = Math.max(0, Math.min(this.hd ? 0.6 : 0.9, left / 1.5, (t - d.t0) * 8)); mit(d.x, () => ctx.drawImage(d.cv, Math.round(d.x - d.w / 2), Math.round(d.y - d.h / 2), d.w, d.h)); } ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
      ctx.globalAlpha = 1;
      if (!this.hd) for (const a of this.amb) { if (Math.sin(t * 3 + a.ph) > -0.3) { ctx.fillStyle = a.c; ctx.fillRect(Math.round(a.x), Math.round(a.y), 1, 1); } }
      this.drawCracks(t);
      if (t < this.darkUntil) {
        const F = this.focus && t < this.focus.t1 + 0.2 ? this.focus : null;
        ctx.globalAlpha = Math.min(F ? 0.7 : 0.55, (this.darkUntil - t) * 1.5); ctx.fillStyle = '#0a0414';
        if (F) { ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.ellipse(F.f.x, F.f.y - 12, 30, 28, 0, 0, Math.PI * 2); ctx.fill('evenodd'); } // Scheinwerfer auf den Angreifer
        else ctx.fillRect(V.x, V.y, V.w, V.h);
        ctx.globalAlpha = 1;
      }
      this.sm = !!FX(); // ab hier Attacken
      if (this.skies.length) this.drawSky(t, false);
      for (const s of this.strikes) if (s.vis === 'bloomSun' && FX()) PT().bloomBed(this, s, t); // Riesenblüte bei Sonne: Blüte unter den Karten
      for (const s of this.strikes) if (s.vis === 'steelRoll' && FX()) PT().rollTrack(this, s, t); // plattgewalzte Spur, unter den Karten
      if (FX()) PT().legendUnder(this, t); // Zeitenlärm: Uhr am Boden · Raumschlag: verzerrte Schneise (attack-fx3.js)
      for (const z of this.sim.zones) mit(z.x, () => this.drawZone(z, t, 'under'));
      this.drawNeu(t, true, mit);
      for (const s of this.strikes) mit(s.x, () => this.drawStrike(s, t, true)); // Bodenfeuer und Risse der Einschläge
      this.sprung = this.sprung.filter(z => t < z.until); for (const z of this.sprung) this.drawZone(z, t, 'under');
      for (const w of this.sim.booms) if (w.on && FX()) PT().boom(this, w, t, true);
      for (const q of this.sim.bonds) if (FX()) { PT().bonds(this, q, t, true, !this.sim.teams || q.a.team === 'p'); if (t > q.t1 - 0.5 && t < q.until) this.darkUntil = Math.max(this.darkUntil, Math.min(q.until, t + 0.4)); } // Punkte: gegnerische bleiben unsichtbar
      this.maws = this.maws.filter(m => t - m.t0 < 1.7); for (const m of this.maws) this.drawMaw(m, t, true);
      for (const f of this.sim.slots) if (f && f.mag && f.alive) this.magField(f, t, true);
      this.drawParts(true, this.hd || this.sm);
      this.sm = false;
      const fs = [...this.sim.slots.filter(Boolean), ...this.sim.rocks.map(o => ({ rock: o, y: o.y })), ...this.sim.dolls.map(D => ({ doll: D, y: D.y })), ...[...(root.ArenaHD?.kit.TEILE?.[this.sim.arenaId]?.(this, t) || []), ...(root.ArenaHD?.kit.REST?.(this, t) || [])].map(([y, teil]) => ({ teil, y })), ...(root.ArenaHD3?.beeren(this, t) || []).map(([y, teil, x]) => ({ teil, y, x }))].sort((a, b) => a.y - b.y); // teil: Bauwerke der Arena, die mit den Pokémon nach hinten und vorn sortiert werden (alter Turm)
      for (const f of fs) {
        if (f.teil) { const mal = () => root.ArenaHD.kit.smooth(this, f.teil); f.x == null ? mal() : mit(f.x, mal); continue; }
        if (f.rock) { mit(f.rock.x, () => this.drawRock(f.rock, t)); continue; }
        if (f.doll) { mit(f.doll.x, () => this.drawDoll(f.doll, t)); continue; }
        const wd = wk && f.alive ? wk(this, f.x, t) : 0; if (wd) ctx.translate(0, wd);
        for (const g of this.trails.get(f) || []) { ctx.globalAlpha = Math.max(0, 0.35 * (1 - (t - g.t) / 0.18)); ctx.fillStyle = COL[f.k]; ctx.fillRect(Math.round(g.x) - 16, Math.round(g.y) - 27, 32, 25); }
        ctx.globalAlpha = 1;
        const fl = this.flames.filter(o => o.f === f); for (const o of fl) this.drawFlame(o, t, false);
        for (const o of fs) if (o.sh && o.sh.b === f) this.dreamShade(o.sh, f, t); // Schatten hinter dem Ziel
        if (this.execOn(f, t)) { if (!this.execs.includes(f)) this.execs.push(f); } // Seelenketten: hängt oben in der Luft, drawExec malt es über allem
        else if (f.alive && f.sh && f.sh.rift) this.drawSlip(f, t); else if (f.alive && (f.sh || (f.riseT && t - f.riseT < 0.5))) this.drawSunk(f, t); else if (f.alive && f.splitUntil > t && t >= f.splitT) this.drawSplit(f, t);
        else if (f.alive && f.rutsch) { ctx.save(); ctx.translate(f.x, 0); ctx.scale(Math.max(0.2, Math.abs(Math.cos((t - f.rutsch.t0) * 11))), 1); ctx.translate(-f.x, 0); this.drawFighter(f, t); ctx.restore(); } // Pfeilplatten im Rocket-Versteck: Die Karte wirbelt beim Rutschen
        else if (f.alive && t - f.eliteT < 0.35) { const u = (t - f.eliteT) / 0.35, k = 0.66 + 0.34 * u + 0.22 * Math.sin(u * Math.PI); ctx.save(); ctx.translate(f.x, f.y); ctx.scale(k, k); ctx.translate(-f.x, -f.y); this.drawFighter(f, t); ctx.restore(); } // wächst zum Elite-Pokémon
        else if (f.alive && ((f.rolle && this.sim.neu.includes(f.rolle.o)) || (f.rolleT1 > t && !(f.st.stun > t) && !(f.st.sleep > t))) && FX() && FX().neuRolle) FX().neuRolle(this, f, t); // Walzer: Steinkugel
        else this.drawFighter(f, t);
        for (const o of fl) this.drawFlame(o, t, true);
        if (wd) ctx.translate(0, -wd);
      }
      if (this.sim.gast && root.Trio) root.Trio.malen(this, t); // rennt gerade herein oder hinaus
      const vorn = root.ArenaHD.kit.VORN?.[this.sim.arenaId]; if (vorn) root.ArenaHD.kit.smooth(this, c => vorn(this, c, t)); // steht vor den Pokémon: vordere Pfeiler der Himmelsbrücke
      this.sm = !!FX();
      this.drawNeu(t, false, mit); for (const z of this.sim.zones) mit(z.x, () => this.drawZone(z, t, 'over')); for (const z of this.sprung) this.drawZone(z, t, 'over');
      for (const w of this.sim.booms) if (w.on && FX()) PT().boom(this, w, t, false);
      for (const q of this.sim.bonds) if (FX()) PT().bonds(this, q, t, false, !this.sim.teams || q.a.team === 'p');
      for (const q of this.sim.rings) if (!q.on && FX()) PT().hoopFly(this, q, t);
      for (const m of this.maws) this.drawMaw(m, t, false);
      for (const f of this.sim.slots) if (f && f.alive) { if (f.mag) this.magField(f, t, false); if (f.mir) this.mirDome(f, t); if (f.ctr) this.ctrFist(f, t); if (f.handIn || f.hand || t - f.handOut < 0.5) PT().helpHand(this, f, t); }
      this.drawGhosts(t);
      for (const c of this.casts) this.drawCast(c, t);
      for (const c of this.charges) this.drawCharge(c, t);
      for (const s of this.sim.shots) { if (s.ball) { const w = Math.max(0, 1 - (t - s.t0) / 0.35), hy = s.y - 13 - (21 + s.ball) * w * w * (3 - 2 * w); /* startet dort, wo sie über der Karte schwebte, und senkt sich im Flug auf Trefferhöhe */ this.magBall(s.x, hy, s.ball, t); if (Math.random() < 0.9) this.part(s.x - s.ux * s.ball + (Math.random() - 0.5) * s.ball, hy - s.uy * s.ball + (Math.random() - 0.5) * s.ball, -s.ux * 30, -s.uy * 30, 0.5, ['#ffffff', '#5ab0ff', '#ff5a5a'][Math.floor(Math.random() * 3)], 2); continue; }
        if (s.free) { const P = this.P(s.k); for (let k = 1; k < 7; k++) { this.ctx.globalAlpha = 0.7 - k * 0.1; this.disc(s.x - s.ux * k * 3, s.y - 13 - s.uy * k * 3, 3.6 - k * 0.45, P[k < 3 ? 1 : 2]); } this.ctx.globalAlpha = 1; this.orb(s.x, s.y - 13, 3.5, P); continue; }
        if (s.def.spear) { this.iceSpear(s, t); continue; } if (s.def.water) { this.waterBall(s.x, s.y - 13, 6 + 2 * Math.sin((t - s.t0) * 9), t, s); continue; } if (s.def.pierce) { this.spukBall(s.x, s.y - 13, 9 + 3 * Math.sin((t - s.t0) * 9), t, s.ux); if (Math.random() < 0.8) this.part(s.x - s.ux * 8 + (Math.random() - 0.5) * 12, s.y - 13 - s.uy * 8 + (Math.random() - 0.5) * 12, -s.ux * 22, -s.uy * 22 - 8, 0.6, ['#c9a8ff', '#8a4dff', '#4a2280'][Math.floor(Math.random() * 3)], Math.random() < 0.4 ? 2 : 1); continue; } this.auraBall(s.x, s.y - 13, 7, t); if (Math.random() < 0.8) this.part(s.x - s.ux * 7, s.y - 13 - s.uy * 7, -s.ux * 30 + (Math.random() - 0.5) * 16, -s.uy * 30 + (Math.random() - 0.5) * 16, 0.35, Math.random() < 0.5 ? '#9fe0ff' : '#3f8cff', 1); }
      for (const s of this.strikes) this.drawStrike(s, t);
      this.sinks = this.sinks.filter(f => !f.alive && t - f.koT < SWALLOW); { const sm = this.sm; this.sm = false; for (const f of this.sinks) this.drawSwallow(f, t); this.sm = sm; }
      this.execs = this.execs.filter(f => this.execOn(f, t) && t < this.ripT(f) + RIP_DUR); for (const f of this.execs) this.drawExec(f, t);
      this.felled = this.felled.filter(f => t - f.t0 < 1.4);
      for (const f of this.felled) { // umstürzende Bäume: drehen sich um den Fuß, liegen kurz, verblassen
        const tw = f.o.kind === 'tower'; if (tw && t - f.t0 > TOWER_FALL) continue; /* liegt jetzt als Hindernis da */ const q = Math.min(1, (t - f.t0) / (tw ? TOWER_FALL : TREE_FALL)), ang = (tw ? q * q * q : q * q) * Math.PI / 2 * f.dir, fade = !tw && t - f.t0 > 0.9 ? 1 - (t - f.t0 - 0.9) / 0.5 : 1, g = this.ctx, ga = g.globalAlpha;
        g.save(); g.globalAlpha = ga * Math.max(0, fade); g.translate(f.o.x, f.o.y); g.rotate(ang); g.translate(-f.o.x, -f.o.y); { const sm = this.sm; this.sm = false; this.drawObstacle({ ...f.o, hitT: null, hp: 1, grow: false }, t); this.sm = sm; } g.restore();
      }
      for (const c of this.flocks) { // Krähenschwarm: Vögel ziehen Kreise über dem Ziel, fliegen am Ende davon
        const life = Math.min(1, (t - c.t0) / 0.3), away = Math.max(0, (t - (c.t1 - 0.5)) / 0.5); if (c.c) { c.x += (c.c.x - c.x) * 0.15; c.y += (c.c.y - c.y) * 0.15; } // mit Skill zieht der Schwarm den Gegnern nach
        for (let i = 0; i < 6; i++) {
          const a = t * 2.4 + i * 1.047, rr = c.r * 1.6 + (i % 2) * 6, cx = c.x + Math.cos(a) * rr + away * (i % 2 ? 120 : -120), cy = c.y - 44 - (i % 3) * 5 + Math.sin(a) * rr * 0.35 - away * 60;
          this.crowPx(cx, cy - (1 - life) * 40, Math.sin(a) < 0 ? 1 : -1, t * 14 + i, 1);
        }
      }
      for (const c of this.clouds) this.hailCloud(...(c.vx || c.vy ? this.sim.clampXY(c.x + c.vx * (t - c.t0), c.y + c.vy * (t - c.t0)) : [c.x, c.y]), c.r, Math.min(1, (t - c.t0) / 0.2, (c.t1 - t) / 0.4), t);
      for (const d of this.drops) { const q = (t - d.t0) / (d.t1 - d.t0); if (q < 0) continue; if (d.drop === 'lava') this.drawLavaBomb(d, Math.min(1, q), t); else this.drawFall(d.drop, d.x, d.y, Math.min(1, q), this.P(d.k), t); }
      if (this.skies.length) this.drawSky(t, true);
      this.drawFocus(t);
      for (const f of this.impacts) this.drawImpact(f, t);
      for (const f of this.fx) this.drawFx(f, t);
      ctx.globalCompositeOperation = 'lighter';
      for (const g of this.glows) { const p = (t - g.t0) / g.dur; if (p < 0 || p > 1) continue; if (this.sm) { ctx.globalAlpha = 1; const r = Math.min(g.r, 46); FX().glow(ctx, g.x, g.y, r * (1.7 + p * 0.8), g.c, (1 - p) * 0.55); FX().glow(ctx, g.x, g.y, r * 0.9, g.c2, (1 - p) * 0.5); continue; } ctx.globalAlpha = (1 - p) * 0.45; this.disc(g.x, g.y, g.r * (0.8 + p * 0.5), g.c, g.r * (0.8 + p * 0.5) * 0.7); ctx.globalAlpha = (1 - p) * 0.6; this.disc(g.x, g.y, g.r * 0.4, g.c2, g.r * 0.3); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      const smooth = this.sm; this.sm = false;
      if (this.sim.env) root.ArenaArt.over(this, t); // Geysire, Geister, Wetter, Ereignisname
      if (this.sim.streit && root.Urzeit) root.Urzeit.malen(this, t); // Rayquaza beendet den Streit
      if (this.sim.lati && root.Lati) root.Lati.malen(this, t); // schaut vom Rand aus zu oder fliegt über allem vorbei
      this.drawParts(false, this.hd || smooth);
      ctx.globalAlpha = 1;
      for (const n of this.nums) { const p = (t - n.t0) / 0.9; text(ctx, n.s, n.x - textW(n.s) / 2, n.y - p * 12, n.c); }
      for (const b of this.banners) { // Name der starken Angriffe über dem Angreifer (nur Free for all)
        const p = (t - b.t0) / 1.2, s = b.s; if (Math.floor(t * 12) % 2 && p > 0.85) continue;
        const bx = Math.round(b.f.x - textW(s) / 2), by = Math.round(b.f.y - 46 - p * 6);
        ctx.fillStyle = '#000a'; ctx.fillRect(bx - 3, by - 2, textW(s) + 6, 9); ctx.fillStyle = b.c2; ctx.fillRect(bx - 3, by + 7, textW(s) + 6, 1);
        text(ctx, s, bx, by, b.c);
      }
      if (t < this.flashUntil) { ctx.globalAlpha = 0.35; ctx.fillStyle = this.flashCol || '#fffbe0'; ctx.fillRect(V.x, V.y, V.w, V.h); ctx.globalAlpha = 1; }
      this.drawStamps(now); this.drawCutins(now); this.drawImpactFrame(now);
      ctx.restore();
    }
    drawParts(tief, rund) {
      const ctx = this.ctx;
      if (rund) { // Funken als runde Punkte; schnelle ziehen einen kurzen Strich nach
        ctx.lineCap = 'round';
        for (const p of this.parts) { if (p.tief !== tief) continue;
          const age = p.max - p.life, r = p.s > 1 ? 0.95 : 0.62, k = Math.hypot(p.vx, p.vy) > 34 ? Math.min(0.036, age * 0.3) : 0; ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2, 0.1 + age * 12); ctx.strokeStyle = p.c; ctx.lineWidth = r * 2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * k - 0.01, p.y - p.vy * k); ctx.stroke();
        }
        ctx.lineCap = 'butt';
      } else for (const p of this.parts) { if (p.tief !== tief) continue; ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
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
    grassOver(x, yb, w, t, seed) { root.ArenaHD.grassOver(this, x, yb, w, t, seed); }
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
      const G = glanz(h, cols), p0 = Math.floor(pos), m = Math.min(9, Math.floor((pos - p0) * 10)), a = Math.max(0, G.l - p0), b = Math.min(G.w, G.l - p0 + w); // nur, was auf der Karte liegt
      ctx.globalAlpha = 1; if (b > a) scharf(ctx, G.cv, a, m * h, b - a, h, x + p0 - G.l + a, y);
      ctx.restore();
      const tw = (Math.sin(t * 5 + (seed || 0)) + 1) / 2, sx = x + w - 5, sy = y + 3; // Funkelstern
      ctx.globalAlpha = 0.4 + 0.6 * tw; ctx.fillStyle = pal ? pal.star : '#fffbe0';
      ctx.fillRect(sx, sy - 2, 1, 5); ctx.fillRect(sx - 2, sy, 5, 1); if (tw > 0.6) { ctx.fillRect(sx - 1, sy - 1, 3, 3); }
      ctx.globalAlpha = 1;
      if (Math.random() < 0.3) this.part(x + Math.random() * w, y + Math.random() * h, 0, -8, 0.5, pal ? pick2(pal.dots) : Math.random() < 0.5 ? '#ffffff' : '#ffe98a', 1);
    }
    // Goldkarte: fertiger Rahmen, darauf läuft ein Lichtpunkt mit Schweif um die Karte (ohne Math.random, die Simulation teilt sich den Zufall)
    goldRand(x, y, w, h, t, seed) {
      const ctx = this.ctx, sm = ctx.imageSmoothingEnabled, a0 = ctx.globalAlpha, W = w + 1.1, H = h + 1.1, U = 2 * (W + H), p = (t * 34 + (seed || 0) * 41) % U;
      ctx.imageSmoothingEnabled = true; ctx.drawImage(goldrahmen(w, h), x - GR, y - GR, w + 2 * GR, h + 2 * GR); ctx.imageSmoothingEnabled = sm;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        let q = (p - i + U) % U, X, Y; if (q < W) { X = q; Y = 0; } else if ((q -= W) < H) { X = W; Y = q; } else if ((q -= H) < W) { X = W - q; Y = H; } else { X = 0; Y = H - (q - W); }
        ctx.globalAlpha = a0 * 0.85 * (1 - i / 6); ctx.fillRect(x - 1.1 + X, y - 1.1 + Y, 1.1, 1.1);
      }
      ctx.globalAlpha = a0;
    }
    // Animatic: Bildausschnitt atmet (Zoom und Schwenk) und wogt in feinen Streifen, darüber wandert ein Polarlicht-Schimmer
    drawAlive(B, sx, sy, sw, sh, dx, dy, dw, dh, t, seed) {
      const ctx = this.ctx, s = seed || 0, z = 0.95 + 0.03 * Math.sin(t * 1.1 + s), w = sw * z, h = sh * z;
      const cx = sx + sw / 2 + Math.sin(t * 0.63 + s * 1.7) * sw * 0.04, cy = sy + sh / 2 + Math.cos(t * 0.81 + s) * sh * 0.035;
      const x0 = Math.max(0, Math.min(B.w - w, cx - w / 2)), y0 = Math.max(0, Math.min(B.h - h, cy - h / 2));
      ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
      const n = Math.max(8, Math.round(dh * 2)), rh = h / n, dr = dh / n;
      for (let j = 0; j < n; j++) {
        const off = Math.sin(t * 2.7 + j * 0.38 + s) * 0.7 + Math.sin(t * 1.3 - j * 0.15) * 0.35;
        try { ctx.drawImage(B.im, x0, y0 + j * rh, w, rh, dx - 1.5 + off, dy + j * dr, dw + 3, dr + 0.08); } catch (e) { }
      }
      // v94: kein Regenbogen-Schimmer mehr über dem Bild
      const p = (t * 0.35 + s * 0.17) % 1, ly = dy + p * dh * 1.6 - dh * 0.3; // Lichtwelle läuft langsam von oben nach unten
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 * Math.sin(p * Math.PI); ctx.fillStyle = '#fff6d0'; ctx.fillRect(dx, Math.round(ly), dw, 2);
      ctx.restore();
    }
    // Animatic: Regenbogenrand läuft um die Karte, bunte Funken steigen auf, ab und zu ein Funkelstern
    aniFx(x, y, w, h, t, seed) {
      const ctx = this.ctx, a0 = ctx.globalAlpha, sp = t * 220 + (seed || 0) * 50, B = bogen(w, h), s = ((Math.round(sp * BS / 360) % BS) + BS) % BS;
      for (let ring = 1; ring <= 2; ring++) {
        ctx.globalAlpha = a0 * (ring === 1 ? 0.95 : 0.35 + 0.15 * Math.sin(t * 4 + (seed || 0)));
        scharf(ctx, B.cv, s % BC * B.cw, (Math.floor(s / BC) + (ring - 1) * BS / BC) * B.ch, B.cw, B.ch, x - 2, y - 2);
      }
      ctx.globalAlpha = a0;
      if (Math.random() < 0.4) this.part(x + Math.random() * w, y + h * (0.3 + Math.random() * 0.7), (Math.random() - 0.5) * 8, -12 - Math.random() * 14, 0.8 + Math.random() * 0.5, 'hsl(' + Math.round(Math.random() * 360) + ',100%,72%)', 1);
      const tw = (Math.sin(t * 3.1 + (seed || 0) * 2) + 1) / 2;
      if (tw > 0.55) { // Funkelstern wandert an eine neue Ecke
        const k = Math.floor(t * 3.1 / (Math.PI * 2) + (seed || 0)) % 4, sx = k % 2 ? x + w + 1 : x - 2, sy = k < 2 ? y - 2 : y + h + 1;
        ctx.globalAlpha = a0 * (tw - 0.55) / 0.45; ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy - 2, 1, 5); ctx.fillRect(sx - 2, sy, 5, 1); ctx.globalAlpha = a0;
      }
    }
    // Seelenketten, tödlich: die Ketten reißen das Ziel in 0,5 s nach oben in die Mitte der Arena und zerfetzen es dort. Heilt es sich vorher, sinkt es zurück (back)
    execOn(f, t) { const e = f.exec; return !!e && t >= e.t0 && !f.fallT && !f.mawT && !(!f.alive && f.abyssT === f.koT) && !(e.back && t > e.back + 0.3); }
    ripT(f) { return f.alive ? Infinity : Math.max(f.koT, f.exec.t1 + 0.2); }
    drawExec(f, t) {
      const e = f.exec, g = this.ctx, FH = f.elite ? 42 : 28, FW = f.elite ? 53 : 35, hx = f.x, hy = f.y - 2 - FH / 2, rip = this.ripT(f), u = e.back ? 1 - Math.min(1, (t - e.back) / 0.3) : Math.min(1, (t - e.t0) / (e.t1 - e.t0));
      const k = e.back ? u * u : u < 0.16 ? -0.03 * Math.sin(u / 0.16 * Math.PI) : 1 - Math.pow(1 - (u - 0.16) / 0.84, 2.6), pull = Math.max(0, Math.min(1, (t - e.t1) / 0.5)), p = t >= rip ? (t - rip) / RIP_DUR : 0;
      const sc = 1 + (f.elite ? 0.15 : 0.4) * Math.max(0, k), jit = p ? 0 : (0.6 + 2.2 * pull) * (u >= 1 ? 1 : 0.5), X = hx + (e.x - hx) * k + (Math.random() - 0.5) * jit, Y = hy + (e.y - hy) * k + (Math.random() - 0.5) * jit, S = { X, Y, w: FW * sc, h: FH * sc, u, k, pull, p, hx, hy: f.y, t, back: !!e.back, sd: f.slot || 0 };
      if (p && !e.ripped) { // jetzt reißt es
        e.ripped = true; this.flashUntil = t + 0.14; this.flashCol = '#f0c8ff'; this.shakeUntil = Math.max(this.shakeUntil, t + 0.55); this.quakeUntil = Math.max(this.quakeUntil, t + 0.55);
        this.zoom = { t0: this.now, dur: 420, x: X, y: Y, amt: 0.1 }; this.slowUntil = this.now + 520; this.slowK = 0.35; this.stamps.push({ s: 'K.O.!', x: X, y: Y + 34, t0: this.now, c: '#ff4d4d' });
        for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 150; this.part(X, Y, Math.cos(a) * v, Math.sin(a) * v * 0.8, 0.5 + Math.random() * 0.5, ['#ffffff', '#ffe0ff', '#f5a3ff', '#d45bff', '#5a2a8a'][i % 5], i % 3 ? 2 : 1, 60); }
      }
      if (!e.back && !p) this.darkUntil = Math.max(this.darkUntil, t + 0.45);
      const sm = this.sm; if (FX()) PT().soulExec(this, S, true);
      this.sm = false; g.imageSmoothingEnabled = false;
      const al = f.alive; f.alive = false; f.exDraw = true; f.flyQ = p; // ohne Zustände, Ringe und Schatten malen, nur die Karte
      const torn = p ? 1 : e.back ? 0 : 0.25 * Math.min(1, u * 3) + 0.75 * pull, half = (sx, sy, dx, dy, rot) => { // Fetzen mit gezackter Kante: sx links/rechts, sy oben/unten (0 = ganze Höhe)
        g.save(); g.translate(X + dx, Y + dy); g.rotate(rot); g.scale(sc, sc); g.beginPath();
        const T = sy > 0 ? 0 : -60, B = sy < 0 ? 0 : 40, zx = y => (Math.round(y / 4) % 2 ? 1.6 : -1.6), zy = x => (Math.round(x / 4) % 2 ? 1.5 : -1.5);
        g.moveTo(sx * 80, T); if (sy > 0) for (let x = 80; x > 0; x -= 4) g.lineTo(sx * x, zy(x)); for (let y = T; y <= B; y += 4) g.lineTo(zx(y), y); if (sy < 0) for (let x = 0; x <= 80; x += 4) g.lineTo(sx * x, zy(x)); g.lineTo(sx * 80, B); g.closePath(); g.clip();
        g.translate(-Math.round(f.x), -(Math.round(f.y) - 2 - FH / 2)); this.drawFighter(f, t); g.restore();
      };
      if (!p) for (const sx of [-1, 1]) half(sx, 0, sx * 3.2 * torn * sc, sx * Math.sin(t * 46) * torn, sx * 0.06 * torn);
      else { const q = 1 - (1 - p) * (1 - p) * (1 - p); for (const sx of [-1, 1]) for (const sy of [-1, 1]) half(sx, sy, sx * (5 + (sy < 0 ? 88 : 66) * q), sy * 16 * Math.min(1, p * 3) * q + (sy < 0 ? 26 : 74) * p * p, sx * (sy < 0 ? 1.5 : -1.1) * p); }
      f.alive = al; f.exDraw = false; f.flyQ = null; g.globalAlpha = 1;
      this.sm = sm; if (FX()) PT().soulExec(this, S, false); g.globalAlpha = 1;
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
    // Welches Pokémon liegt unter dem Finger? Etwas Rand ringsum, denn sie bewegen sich; bei mehreren das nächste
    pick(clientX, clientY) {
      const r = this.cv.getBoundingClientRect(), V = this.view, x = V.x + (clientX - r.left) / r.width * V.w, y = V.y + (clientY - r.top) / r.height * V.h;
      let best = null, bd = Infinity;
      for (const f of this.sim.alive()) {
        if (f.bx == null) continue;
        const dx = Math.abs(x - f.bx - f.bw / 2), dy = Math.abs(y - f.by - f.bh / 2), d = Math.hypot(dx, dy);
        if (dx <= f.bw / 2 + 9 && dy <= f.bh / 2 + 10 && d < bd) { best = f; bd = d; }
      }
      return best;
    }
    // Angetipptes Pokémon: goldene Ecken um die Karte
    drawSel(x, y, w, h, t) {
      const g = this.ctx, o = 3 + Math.round(Math.sin(t * 5) * 0.5 + 0.5), x0 = x - o, y0 = y - o, x1 = x + w + o, y1 = y + h + o;
      for (const [c, k] of [['#1a1000', 3], ['#ffd84a', 1]]) { // dunkle Kante, darauf Gold
        const q = (k - 1) / 2; g.fillStyle = c;
        for (const [cx, sx] of [[x0, 1], [x1 - 1, -1]]) for (const [cy, sy] of [[y0, 1], [y1 - 1, -1]]) {
          g.fillRect((sx > 0 ? cx : cx - 7) - q, cy - q, 8 + 2 * q, 1 + 2 * q); g.fillRect(cx - q, (sy > 0 ? cy : cy - 7) - q, 1 + 2 * q, 8 + 2 * q);
        }
      }
    }
    // Abgrundriss: besiegte Karte wird langsam in ein Loch unter die Arena gezogen, drei Schattenhände halten sie fest
    drawSwallow(f, t) {
      const p = (t - f.koT) / SWALLOW; if (p >= 1) return;
      const g = this.ctx, X = Math.round(f.x), Y = Math.round(f.y), FW = f.elite ? 53 : 35, FH = f.elite ? 42 : 28, open = p < 0.1 ? p / 0.1 : p > 0.88 ? (1 - p) / 0.12 : 1, rx = FW * 0.66 * open, ry = rx * 0.36, q = Math.max(0, Math.min(1, (p - 0.1) / 0.76)), jerk = q * 4 % 1, k = Math.min(1, (Math.floor(q * 4) + jerk * jerk * (3 - 2 * jerk)) / 4), sink = k * (FH + 9);
      this.disc(X, Y, rx + 2, '#b07bff', ry + 1.5); this.disc(X, Y, rx, '#150820', ry); this.disc(X, Y + 1, rx * 0.78, '#000000', ry * 0.7);
      g.save(); g.beginPath(); g.rect(X - 70, Y - 160, 140, 160); g.ellipse(X, Y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); g.clip(); // unter dem vorderen Lochrand ist nichts mehr zu sehen
      f.sinkY = sink; this.drawFighter(f, t); f.sinkY = null;
      for (let i = 0; i < 3; i++) { // Hände greifen über die Karte und ziehen sie mit nach unten
        const grab = Math.min(1, p / 0.14), hx = X + (i - 1) * FW * 0.36, h = Math.max(0, (FH * (i === 1 ? 0.5 : 0.82) + 4) * grab - sink * (i === 1 ? 0.5 : 0.8)), bend = (1 - i) * 3 + Math.sin(t * 5 + i * 2) * 1.2; if (h < 3) continue;
        PT().hand(g, hx, Y + 2, h, bend, 0.95, t, i * 2);
      }
      g.restore();
      if (Math.random() < 0.5 * open) this.part(X + (Math.random() - 0.5) * rx * 2, Y, 0, -14 - Math.random() * 18, 0.6, Math.random() < 0.5 ? '#8a4dff' : '#d45bff', 1);
    }
    // Steinring: wer hinausgestoßen wird, fliegt trudelnd ins Nirgendwo und wird dabei immer kleiner
    drawVoid(f, t) {
      const q = (t - f.koT) / 1.15; if (q >= 1) return; const g = this.ctx, E = this.sim.arena.edge.e, a = Math.atan2(f.y - E[1], f.x - E[0]), e = 1 - (1 - q) * (1 - q), X = f.x, Y = f.y - 16, nx = X + Math.cos(a) * e * 22, ny = Y + Math.sin(a) * e * 46 + q * q * 14, s = Math.max(0.06, 1 - 0.94 * q);
      g.save(); g.translate(nx, ny); g.rotate((Math.cos(a) < 0 ? -1 : 1) * q * q * 7); g.scale(s, s); g.translate(-X, -Y); f.flyQ = q; this.drawFighter(f, t); f.flyQ = null; g.restore();
      if (Math.random() < 0.7) this.part(nx + (Math.random() - 0.5) * 24 * s, ny + (Math.random() - 0.5) * 20 * s, Math.cos(a) * 8, Math.sin(a) * 8, 0.6, ['#ffffff', '#c4baff', '#7ad0ff'][Math.floor(Math.random() * 3)], 1);
      if (q > 0.86) { const k = Math.sin((q - 0.86) / 0.14 * Math.PI) * 7; g.strokeStyle = '#ffffff'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(nx - k, ny); g.lineTo(nx + k, ny); g.moveTo(nx, ny - k); g.lineTo(nx, ny + k); g.stroke(); } // letztes Aufblitzen in der Ferne
    }
    // Kartenbild: der Ausschnitt liegt einmal in Bildschirmgröße bereit und wird 1:1 kopiert. Gedreht oder gezoomt kommt weiter das große Bild
    karte(im, F, FK, x, y, w, h) {
      const ctx = this.ctx, S = this.S, m = ctx.getTransform(), ganz = v => Math.abs(v - Math.round(v)) < 1e-3;
      try {
        if (m.a !== S || m.d !== S || m.b || m.c || !ganz(m.e) || !ganz(m.f)) return FK.malen(ctx, im, F, x, y, w, h);
        let L = KARTEN.get(im); if (!L || L.src !== im.src) KARTEN.set(im, L = { src: im.src, m: new Map() });
        const k = [w, h, S, F.x, F.y, F.b, F.dreh].join(); let cv = L.m.get(k);
        if (!cv) { cv = blatt(w * S, h * S); const g = cv.getContext('2d'); g.scale(S, S); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; FK.malen(g, im, F, 0, 0, w, h); L.m.set(k, cv); }
        ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, x, y, w, h);
      } catch (e) { }
    }
    drawFighter(f, t) {
      if (!f.alive && f.fallT && f.flyQ == null && f.sinkY == null && this.sim.arena.void && f.abyssT !== f.koT) return this.drawVoid(f, t);
      if (!f.alive && f.fallT && f.flyQ == null && f.sinkY == null && f.abyssT !== f.koT) { const s = root.ArenaHD?.kit.STURZ?.[this.sim.arenaId]; if (s) return s(this, f, t); } // Stratos City: fällt tief in die Straßenschlucht
      if (!f.alive && !f.exDraw && f.abyssT === f.koT && f.sinkY == null) return; // versinkt: drawSwallow malt sie über dem Riss
      // Kartenfenster 35×28, Bild in hoher Auflösung, Rest Pixelart
      const ctx = this.ctx, P = { x: Math.round(f.x), y: Math.round(f.y) }, FW = f.elite ? 53 : 35, FH = f.elite ? 42 : 28, IW = FW - 2, IH = FH - 2; // Elite: Karte 1,5× so groß
      let x = P.x - Math.floor(FW / 2), y = P.y - FH - 2;
      const fa = f.ausBaum; if (fa && t < fa.t1) { // Begegnung: fällt aus einer Baumkrone auf seinen Platz
        if (t < fa.t0) return; const q = (t - fa.t0) / (fa.t1 - fa.t0), ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.4 * q; this.disc(P.x, P.y + 1, 6 + 8 * q, '#0a1a10', 3); ctx.globalAlpha = ga;
        x += Math.round((fa.x - f.x) * (1 - q)); y += Math.round((fa.y - f.y) * (1 - q) + (fa.y - f.y) * 0.9 * q * (1 - q) - 26 * Math.sin(Math.min(1, q * 1.6) * Math.PI) * (1 - q));
      }
      if (f.fort) return; // Mogelbaum ist weggerannt
      if (f.flucht) { if (t < f.flucht) x += Math.round(Math.sin(t * 60)); else { const h = Math.abs(Math.sin((t - f.flucht) * 13)); y -= Math.round(h * 7); if (Math.random() < 0.35) this.part(P.x + (Math.random() - 0.5) * 16, P.y, (Math.random() - 0.5) * 20, -8, 0.5, '#c89c62', 1); } } // erst zittern, dann hüpfend weglaufen
      const ent = t - f.enterT; if (ent < 0.5 && !f.noDrop) { const e = ent / 0.5; y -= Math.round((1 - e) * (1 - e) * 70); } // noDrop: stand schon im Ring (Cardlocke)
      if (f.alive) y += Math.round(Math.sin(t * 2.4 + f.slot) * 0.8);
      const hole = f.alive && f.hole && t < f.hole.t1 ? (t - f.hole.t0) / 0.42 : -1; if (hole > 1) return; // fällt durch den Boden
      if (hole >= 0) { ctx.globalAlpha = 1 - hole; y += Math.round(hole * hole * 34); x += Math.round(Math.sin(hole * 14) * 2); }
      if (f.alive && f.landT && t - f.landT < 0.3) y -= Math.round((1 - (t - f.landT) / 0.3) ** 2 * 90); // landet woanders
      if (f.alive && f.dropT && t - f.dropT < 0.22) y -= Math.round((1 - (t - f.dropT) / 0.22) ** 2 * 20); // eine Ebene tiefer
      if (f.alive && f.surfUntil > t) y -= 13 + Math.round(Math.sin(t * 24)); // reitet oben auf der Welle
      if (f.alive && f.floatUntil > t) { // schwebt hilflos, sinkt am Ende schnell herab
        const up = Math.min(1, (t - f.floatT0) / 0.4), down = Math.min(1, (f.floatUntil - t) / 0.12), h = 36 * up * down; // v190: doppelt so hoch
        y -= Math.round(h + Math.sin(t * 5 + f.slot) * 1.5); x += Math.round(Math.sin(t * 3.3 + f.slot) * 1.2);
        const g = ctx; g.globalAlpha = 0.5; this.disc(P.x, P.y + 1, 9 - h * 0.1, '#150820', 3); g.globalAlpha = 1;
        if (!f.cage) { this.ringPx(P.x, P.y + 1, 11 + Math.sin(t * 8) * 1.5, 4.5, '#d45bff'); this.ringPx(P.x, y + FH + 3, 14, 4, '#f5a3ff', 0.7);
        if (Math.random() < 0.3) this.part(P.x + (Math.random() - 0.5) * 30, y + FH + 2, 0, -12 - Math.random() * 10, 0.6, Math.random() < 0.5 ? '#f5a3ff' : '#ffe0ff', 1); } // im Blasenkäfig: ohne Ringe
      } else if (f.alive && f.liftUntil > t) y -= Math.round(Math.max(2, Math.min(28, 28 - (f.liftUntil - t) * 22)) + Math.sin(t * 20)); // Telekinese, Geysir
      if (f.alive && f.hovT1 > t) { // Himmelssturz: steigt auf, schwebt, Schatten und Wind darunter
        const h = this.hovH(f, t); y -= Math.round(h); const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.45; this.disc(P.x, P.y + 1, 13 - h * 0.12, '#0a0618', 4); ctx.globalAlpha = ga;
        for (let i = 0; i < 3; i++) { const v = (t * 1.6 + i / 3) % 1; ctx.globalAlpha = ga * 0.7 * (1 - v); this.ringPx(P.x, P.y + 1, 6 + v * 20, 2.5 + v * 7, i % 2 ? '#c9a8ff' : '#ffffff', 0.7); } ctx.globalAlpha = ga;
      }
      const dive = f.alive && f.diveT1 > t && t >= f.diveT0 ? (t - f.diveT0) / (f.diveT1 - f.diveT0) : 0; // Himmelssturz: noch ein Stück hoch, dann im Sturzflug auf die Stelle
      if (f.alive && f.diveT1 > t && t >= f.diveT0) { y -= Math.round(dive < 0.35 ? 40 + 26 * Math.sin(dive / 0.35 * Math.PI / 2) : 66 * (1 - ((dive - 0.35) / 0.65) ** 2)); const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (0.3 + 0.4 * dive); this.disc(P.x, P.y + 1, 7 + 8 * dive, '#0a0618', 4); ctx.globalAlpha = ga; if (FX()) PT().dive(this, x + FW / 2, y + FH / 2, FW, FH, dive, f.diveX || 0, t, true); }
      if (f.alive && f.steigT1 > t && !(f.st.stun > t) && !(f.st.sleep > t)) { // Drachenflug: hebt ab, der Schatten bleibt am Boden
        const u = (t - f.steigT0) / (f.steigT1 - f.steigT0), h = 34 * u * u * (3 - 2 * u), ga = ctx.globalAlpha; y -= Math.round(h + Math.sin(t * 9) * 1.6 * u); ctx.globalAlpha = ga * 0.45; this.disc(P.x, P.y + 1, 14 - h * 0.12, '#0a0618', 4); ctx.globalAlpha = ga;
      }
      if (f.alive && f.leapT1 > t && t >= f.leapT0) { const u = (t - f.leapT0) / (f.leapT1 - f.leapT0); y -= Math.round((f.leapOben === f.leapT0 ? (u < 0.65 ? 1 : Math.cos((u - 0.65) / 0.35 * Math.PI / 2)) : Math.sin(u * Math.PI)) * 34); } // Bauchplatscher: Sprung. Drachenflug: ist schon oben und landet am Ende
      if (f.alive && f.hopT1 > t && t >= f.hopT0) { const h = Math.sin((t - f.hopT0) / (f.hopT1 - f.hopT0) * Math.PI), ga = ctx.globalAlpha; y -= Math.round(h * 19); ctx.globalAlpha = ga * 0.4; this.disc(P.x, P.y + 1, 15 - 5 * h, '#0a1024', 5 - 1.5 * h); ctx.globalAlpha = ga; } // Platscher: kleiner Hüpfer mit Schatten
      if (f.alive && f.hop && f.hop.h) { const u = Math.min(1, (t - f.hop.t0) / (f.hop.t1 - f.hop.t0)), h = 4 * u * (1 - u), ga = ctx.globalAlpha; y -= Math.round(h * f.hop.h); x += Math.round(Math.sin(u * Math.PI * 4) * 3 * (1 - u)); ctx.globalAlpha = ga * (0.5 - 0.25 * h); this.disc(P.x, P.y + 1, 15 - 6 * h, '#0a1024', 5 - 2 * h); ctx.globalAlpha = ga; } // Fontäne: hoch in die Luft, der Schatten bleibt am Boden
      else if (f.alive && f.hop) y -= Math.round(Math.sin(Math.min(1, (t - f.hop.t0) / (f.hop.t1 - f.hop.t0)) * Math.PI) * 62); // Sprungpilz: hoher Bogen
      if (f.lungeT && t - f.lungeT < 0.18) { x += (f.lungeX || 0) * 2; y += (f.lungeY || 0) * 2; }
      else if (f.alive && f.st.fear && f.st.fear.until > t) x += Math.floor(t * 22) % 2 ? 1 : -1; // zittert vor Angst
      else if (f.alive && f.moving) y -= Math.floor(t * 8 + f.slot) % 2; // Laufschritt
      if (f.hitT && t - f.hitT < 0.15 && f.alive) x += Math.round(Math.sin(t * 90) * 1.5);
      if (f.alive && f.swim && !(f.liftUntil > t) && !(f.floatUntil > t)) y += 7 + Math.round(Math.sin(t * 3.4 + f.slot)); // schwimmt: Karte taucht unten ein
      let ko = 0;
      if (!f.alive) {
        if (f.sinkY != null) { y += Math.round(f.sinkY); x += Math.round(Math.sin(t * 26) * 0.9); } else {
        ko = f.flyQ ?? Math.min(1, (t - f.koT) / 0.85); if (ko >= 1 || f.mawT) return; // mawT: steckt im Maul
        if (f.flyQ != null) ctx.globalAlpha = 1 - ko ** 4; // fliegt ins Nirgendwo
        else if (f.fallT && this.sim.arena.strom && f.abyssT !== f.koT) { x += Math.round(ko * ko * 74); y += Math.round(Math.min(1, ko * 2.6) * 26 + Math.sin(ko * 16) * 2); ctx.globalAlpha = 1 - ko ** 3; } // der Strom reißt ihn mit
        else if (f.fallT && this.sim.arena.sea) { y += Math.round(ko * 12); this.ringPx(P.x, P.y + 1, 4 + ko * 16, 2 + ko * 6, '#ffffff', 0.8); this.ringPx(P.x, P.y + 1, ko * 9, ko * 3, '#e8ffff', 0.6); ctx.globalAlpha = 1 - ko; } // versinkt im Meer
        else if (f.fallT) { y += Math.round(ko * ko * 70); x += Math.round(Math.sin(ko * 9) * 2); ctx.globalAlpha = 1 - ko * 0.6; } // stürzt in die Tiefe
        else { y += Math.round(ko * 6); ctx.globalAlpha = 1 - ko; }
        }
      }
      f.bx = x; f.by = y; f.bw = FW; f.bh = FH; // wo die Karte gerade zu sehen ist (zum Antippen)
      ctx.fillStyle = '#0007'; if (f.flyQ != null || f.zuschauer) { /* im Nichts kein Schatten, Latias und Latios schweben */ } else if (this.hd) { ctx.beginPath(); ctx.ellipse(P.x + 0.5, P.y + 2, FW * 0.42, 3.6, 0, 0, 6.2832); ctx.fill(); } else { ctx.fillRect(P.x - 13, P.y + 1, 26, 2); ctx.fillRect(P.x - 9, P.y + 3, 18, 1); }
      if (this.sel === f && f.alive) this.drawSel(x, y, FW, FH + 5, t);
      const hoops = f.alive && FX() ? this.sim.rings.filter(q => q.f === f && q.on) : []; hoops.forEach((q, i) => PT().hoopOn(this, q, x + FW / 2, y + FH / 2, FW, FH, t, i, true)); // Feenringe: hintere Hälfte
      if (f.alive && f.st.star && f.st.star.until > t && FX()) PT().starlit(this, x, y, FW, FH, t, f.slot, Math.min(1, (f.st.star.until - t) / 0.4)); // Sternenregen: Sternenlicht hinter der Karte
      if (f.alive && f.st.rally && f.st.rally.until > t && FX()) PT().fury(this, x, y, FW, FH, t, f.slot, Math.min(1, (f.st.rally.until - t) / 0.4)); // Drachenbrüllen: Drachenwut lodert hinter der Karte
      else if (f.alive && f.soulUp && FX()) PT().fury(this, x, y, FW, FH, t, f.slot, 0.8, true); // Seelenraub: geraubte Seele lodert bis zum Kampfende
      if (f.alive && boosted(f, t)) this.windTrail(x + FW / 2, y + FH / 2, FW, FH, f, t); // Temposchub: Windbänder hinter der Karte
      if (this.sim.teams && f.alive && !f.zuschauer) this.ringPx(P.x, P.y + 2, f.elite ? 20 : 13, f.elite ? 6.5 : 4.5, f.team === 'p' ? '#3fa7ff' : f.wild ? COL[f.ck] : '#ff4d4d', 0.85); // Team-Ring
      if (this.sim.tag && f.alive) { this.ringPx(P.x, P.y + 2, 15, 5.4, f.tcol, 0.95); this.ringPx(P.x, P.y + 2, 13, 4.5, f.tcol, 0.95); } // Tag-Team: beide Partner mit gleicher Farbe
      if (f.elite && f.alive && !f.wild) this.eliteAura(x, y, FW, FH, t); // Elite: rotes Leuchten um die Karte
      if (this.sim.tag && f.alive) { ctx.fillStyle = f.tcol; ctx.fillRect(x - 2, y - 2, FW + 4, FH + 4); } // Tag-Team: Rand in der Farbe des Paars
      ctx.fillStyle = f.alive || f.exDraw ? (f.elite && !f.wild ? (Math.sin(t * 4) > 0 ? '#ff2a3c' : '#c8102a') : COL[f.ck || f.k]) : '#666'; ctx.fillRect(x, y, FW, FH); if (f.ck2 && f.alive && !f.elite) { ctx.fillStyle = COL[f.ck2]; ctx.fillRect(x, y + FH / 2, FW, FH / 2); } // Elite: roter Rahmen · LEGENDE: beide Typfarben
      ctx.fillStyle = '#000'; ctx.fillRect(x + 1, y + 1, IW, IH);
      const im = this.img(f);
      if (this.da(im)) {
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        // Full Arts (Bild über die ganze Karte): weiter herausgezoomt; sonst nur das Bildfenster der Karte
        const full = f.fullArt ?? (f.fullArt = (f.stars || 0) > 0 || rarTier(f.rar || f.rarEn) >= 4), FK = root.Fokus, F = f.fokus || (f.fokus = FK.von(f.cid || f.id, FK.art(f, full))); // Ausschnitt je Karte, damit das Gesicht zu sehen ist (fokus.js)
        if (f.animatic && f.alive) { const B = FK.bild(im, F), r = FK.rect(F, IW / IH, B.w / B.h); this.drawAlive(B, B.w * r.x, B.h * r.y, B.w * r.w, B.h * r.h, x + 1, y + 1, IW, IH, t, f.slot); } // Animatic: Bild lebt
        else this.karte(im, F, FK, x + 1, y + 1, IW, IH);
        ctx.imageSmoothingEnabled = false;
      } else { ctx.fillStyle = COL[f.k]; const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.5; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = ga; text(ctx, f.name.slice(0, 1), x + FW / 2 - 1, y + 10, '#fff'); }
      if (f.alive && !f.elite && (f.gold ?? (f.gold = rarTier(f.rar || f.rarEn) >= 5))) this.goldRand(x, y, FW, FH, t, f.slot); // Goldkarte: Goldrahmen um die Typfarbe
      if (f.shiny && f.alive) this.drawShine(x + 1, y + 1, IW, IH, t, f.slot); // Schillernd: Glanz läuft übers Bild wie auf der Karte
      if (f.animatic && f.alive) this.aniFx(x, y, FW, FH, t, f.slot); // Animatic: Regenbogenrand und Funken
      if (f.elite && f.alive && !f.wild) { ctx.globalAlpha = 0.14 + 0.1 * Math.sin(t * 4); ctx.fillStyle = '#ff1a2e'; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = 1; this.drawShine(x + 1, y + 1, IW, IH, t, f.slot, ELITE_SHINE); } // Elite: rot getönt + roter Schimmer
      if (f.alive && this.sim.env && this.sim.env.grass.length && !(f.floatUntil > t) && !(f.liftUntil > t) && !(f.surfUntil > t) && !(f.leapT1 > t && t >= f.leapT0) && !(f.hopT1 > t && t >= f.hopT0) && !f.hop && this.sim.env.grass.some(g => g.st === 'norm' && inHaz(g, f.x, f.y))) this.grassOver(x, y + FH, FW, t, f.slot); // hohes Gras verdeckt die Karte unten
      if (!f.alive && !f.exDraw) { ctx.fillStyle = '#5558'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.hitT && t - f.hitT < 0.08) { ctx.fillStyle = '#ffffffcc'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.item === 'bond' && this.sim.sides) { const o = this.sim.bondOf(f); if (o) { const Q = this.center(o), n = 9; for (let i = 0; i <= n; i++) { const u = (i + t * 1.5 % 1) / (n + 1), X = P.x + (Q.x - P.x) * u, Y = P.y - 8 + (Q.y - P.y + 8) * u - Math.sin(u * Math.PI) * 6; ctx.fillStyle = i % 2 ? '#ff9ac8' : '#ffd0e6'; ctx.fillRect(Math.round(X), Math.round(Y), 2, 1); } } } // Freundschaftsband: gepunktetes Band zum Beschützten
      if (f.alive && f.st.stun > t) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.09, sx = Math.round(P.x + Math.cos(a) * 9), sy = Math.round(y - 4 + Math.sin(a) * 3); ctx.fillStyle = i % 2 ? '#fff6a0' : '#ffd84a'; ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); } // Betäubung: Sterne kreisen über der Karte
      if (f.alive && f.st.sleep > t) { // schläft: Karte abgedunkelt, drei Z steigen auf
        ctx.fillStyle = '#1c145066'; ctx.fillRect(x + 1, y + 1, IW, IH); const a0 = ctx.globalAlpha;
        for (let i = 0; i < 3; i++) { const q = (t * 0.55 + i / 3) % 1, n = 3 + Math.round(q * 3), zx = Math.round(x + FW - 5 + q * 8 + Math.sin(q * 6 + i) * 1.5), zy = Math.round(y + 3 - q * 17); ctx.globalAlpha = a0 * Math.min(1, q * 5, (1 - q) * 3); for (const [o, c] of [[1, '#1a1040'], [0, '#efe6ff']]) { ctx.fillStyle = c; ctx.fillRect(zx + o, zy + o, n, 1); ctx.fillRect(zx + o, zy + n - 1 + o, n, 1); for (let j = 1; j < n - 1; j++) ctx.fillRect(zx + n - 1 - j + o, zy + j + o, 1, 1); } }
        ctx.globalAlpha = a0;
      }
      if (f.alive && f.st.fear && f.st.fear.until > t && FX()) PT().scared(this, x, y, FW, FH, t);
      if (f.alive && f.st.iced > t) { ctx.fillStyle = '#c8f0ffa0'; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.fillStyle = '#ffffffd0'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 3 + i * 5, y + 3 + (i * 7) % 12, 1, 4); } // eingefroren
      if (f.alive && (f.st.slow > t || !(f.kreis && f.kreis.until > t) && this.sim.zeitK() < 1)) { ctx.fillStyle = '#3fa7ff44'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.steel > t && !(f.st.shield > t)) { const a0 = ctx.globalAlpha, q = (t * 0.9 + f.slot * 0.3) % 1.6; ctx.globalAlpha = a0 * Math.min(1, (f.st.steel - t) / 0.4); ctx.fillStyle = '#7d8aa8'; for (const [ex, ey, ew, eh] of [[-2, -2, 7, 1], [-2, -2, 1, 7], [FW - 5, -2, 7, 1], [FW + 1, -2, 1, 7], [-2, FH + 1, 7, 1], [-2, FH - 5, 1, 7], [FW - 5, FH + 1, 7, 1], [FW + 1, FH - 5, 1, 7]]) { const near = Math.abs((ex + ey + 4) / (FW + FH) - q) < 0.22; ctx.fillStyle = near ? '#ffffff' : '#a9b6d2'; ctx.fillRect(x + ex, y + ey, ew, eh); } ctx.globalAlpha = a0; } // Stahlpanzer: ruhige Metallecken, ein Glanz läuft darüber
      if (f.alive && f.st.shield > t && Math.floor(t * 6) % 2) { ctx.fillStyle = '#e6ecff'; ctx.fillRect(x - 2, y - 2, FW + 4, 1); ctx.fillRect(x - 2, y + FH + 1, FW + 4, 1); ctx.fillRect(x - 2, y - 2, 1, FH + 4); ctx.fillRect(x + FW + 1, y - 2, 1, FH + 4); }
      if (f.alive && f.taunt && f.taunt.until > t && f.taunt.by.alive) { // provoziert: pochendes Wutzeichen über der Ecke
        const z = Math.floor(t * 6) % 2, zx = x + FW - 5, zy = y - 5 - z; for (const [ox, oy, c] of [[1, 1, '#3a0614'], [0, 0, '#ff3a5a']]) { ctx.fillStyle = c; for (const [a, b, w, h] of [[2, 0, 2, 3], [0, 2, 3, 2], [6, 0, 2, 3], [7, 2, 3, 2], [2, 7, 2, 3], [0, 6, 3, 2], [6, 7, 2, 3], [7, 6, 3, 2]]) ctx.fillRect(zx + a + ox, zy + b + oy, w, h); }
      }
      if (f.alive && f.st.swift && f.st.swift.until > t && !f.st.swift.fire) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (0.55 + 0.35 * Math.sin(t * 12)); this.ringPx(x + FW / 2, y + FH / 2, FW / 2 + 4, FH / 2 + 4, Math.floor(t * 10) % 2 ? '#ff3a5a' : '#c22cff', 0.7); ctx.globalAlpha = a0; if (Math.random() < 0.7) this.part(f.x + (Math.random() - 0.5) * 24, f.y - 4 - Math.random() * 18, -(f.vx || 0) * 0.4, -(f.vy || 0) * 0.4, 0.35, Math.random() < 0.5 ? '#ff3a5a' : '#8a4dff', 2); } // Verhöhner: schnell und schwer zu treffen
      hoops.forEach((q, i) => PT().hoopOn(this, q, x + FW / 2, y + FH / 2, FW, FH, t, i, false)); // vordere Hälfte
      if (dive > 0 && FX()) PT().dive(this, x + FW / 2, y + FH / 2, FW, FH, dive, f.diveX || 0, t, false);
      if (f.alive && f.lastOn && Math.random() < 0.35) this.part(f.x + (Math.random() - 0.5) * 26, f.y - 2, 0, -22, 0.5, Math.random() < 0.6 ? '#ffd84a' : '#c22cff', 1); // Bromley: goldene Funken
      if (f.alive && f.st.bubble > t) { // Projektilschild: schillernde Blase um die Karte
        const cx = x + FW / 2, cy = y + FH / 2, rx = FW / 2 + 5 + Math.sin(t * 5) * 0.6, ry = FH / 2 + 5; const a0 = ctx.globalAlpha;
        ctx.globalAlpha = a0 * 0.16; ctx.fillStyle = '#9fe7ff'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a0 * 0.85; this.ringPx(cx, cy, rx, ry, '#d8f6ff', 0.6); if (f.st.bubN > 1) this.ringPx(cx, cy, rx + 3, ry + 3, '#ffd27a', 0.6); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(cx - rx * 0.55), Math.round(cy - ry * 0.7), 3, 1); ctx.fillRect(Math.round(cx - rx * 0.65), Math.round(cy - ry * 0.55), 1, 2); ctx.globalAlpha = a0;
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
      if ((!f.hud || foeTop) && !f.zuschauer) { // f.hud: KP stehen schon im HUD unten, kein Balken auf dem Feld
        const by = foeTop ? y - 6 : y + FH + 1;
        ctx.fillStyle = '#000'; ctx.fillRect(x, by, FW, 4);
        ctx.fillStyle = '#3a3a3a'; ctx.fillRect(x + 1, by + 1, FW - 2, 2);
        ctx.fillStyle = foeTop ? '#ff3b3b' : r > 0.5 ? '#3ddc84' : r > 0.2 ? '#ffcc33' : '#ff4d4d'; ctx.fillRect(x + 1, by + 1, Math.max(0, Math.round((FW - 2) * r)), 2);
      }
      // Level als Plakette im Bild unten links
      const lv = 'LV' + (f.level || 1), lw = textW(lv) + 3;
      if (!f.zuschauer) ctx.fillStyle = '#000c', ctx.fillRect(x + 1, y + FH - 8, lw, 7), text(ctx, lv, x + 3, y + FH - 7, f.level > 1 ? '#ffe14d' : '#e8e8f0');
      if (f.elite && f.alive && !f.wild) { const lb = 'ELITE'; ctx.fillStyle = '#000c'; ctx.fillRect(x + FW / 2 - textW(lb) / 2 - 2, y - 8 - up, textW(lb) + 4, 7); text(ctx, lb, x + FW / 2 - textW(lb) / 2, y - 7 - up, Math.floor(t * 4) % 2 ? '#ff4d5e' : '#ffb3b8'); }
      if (f.owner) { const lbl = f.owner.slice(0, 4); text(ctx, lbl, x + FW / 2 - textW(lbl) / 2, y - 7 - up, '#d0d0e0'); }
      if (this.sim.teams && f.team === 'p' && f.alive) { // eigenes Pokémon: kleiner blauer Pfeil darüber
        const ay = y - 8 + Math.round(Math.sin(t * 4 + f.slot) * 1.2), ax = x + FW / 2;
        ctx.fillStyle = '#0a1a3a'; for (let i = 0; i < 5; i++) ctx.fillRect(ax - 5 + i, ay - 1 + i, 11 - 2 * i, 1);
        ctx.fillStyle = '#3fa7ff'; for (let i = 0; i < 4; i++) ctx.fillRect(ax - 4 + i, ay + i - 1 + 1, 9 - 2 * i, 1);
        ctx.fillStyle = '#bfe3ff'; ctx.fillRect(ax - 3, ay, 3, 1);
      }
      for (let i = 0; i < (f.stars || 0); i++) {
        stern(ctx, x + FW - 7 - i * 7, y + FH - 7);
      }
      if (!f.alive && !f.exDraw && f.sinkY == null) { const w = f.carried ? 'BANK' : f.fallT ? 'RAUS!' : 'K.O.'; text(ctx, w, x + FW / 2 - textW(w) / 2, y + 10, f.carried ? '#a8d4ff' : f.fallT ? '#ffcc33' : '#ff4d4d'); }
      ctx.globalAlpha = 1;
    }
    // ======== Angriffs-Effekte (Stufe 2–5) ========
    P(k) { return PAL[k] || PAL.normal; }
    R(c, x, y, w = 1, h = 1) { this.ctx.fillStyle = c; this.ctx.fillRect(Math.round(x), Math.round(y), w, h); }
    disc(x, y, r, c, ry = r) { if (r < 0.5) return; if (this.hd || this.sm) { const g = this.ctx; g.fillStyle = c; g.beginPath(); g.ellipse(x + 0.5, y + 0.5, r + 0.5, ry + 0.5, 0, 0, 6.2832); g.fill(); return; } this.ctx.fillStyle = c; x = Math.round(x); y = Math.round(y); const R2 = Math.ceil(ry); for (let j = -R2; j <= R2; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); if (w > 0) this.ctx.fillRect(x - w, y + j, w * 2 + 1, 1); } }
    ringPx(x, y, rx, ry, c, dens = 1) { if (rx < 1) return; if (this.hd || this.sm) { const g = this.ctx, o = g.globalAlpha; g.globalAlpha = o * Math.min(1, 0.35 + 0.65 * dens); g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.ellipse(x + 0.5, y + 0.5, rx, Math.max(0.1, ry), 0, 0, 6.2832); g.stroke(); g.globalAlpha = o; return; } const n = Math.max(12, Math.round(rx * 4 * dens)); this.ctx.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.ctx.fillRect(Math.round(x + rx * Math.cos(a)), Math.round(y + ry * Math.sin(a)), 1, 1); } }
    orb(x, y, s, P) { this.disc(x, y, s + 1, P[3]); this.disc(x, y, s, P[2]); this.disc(x, y, Math.max(1, s - 1), P[1]); if (this.sm) this.disc(x - s * 0.25, y - s * 0.3, Math.max(0.6, s * 0.32), P[0]); else this.R(P[0], x - 1, y - 1, 2, 2); }
    linePx(x0, y0, x1, y1, c, w = 1) { if (this.hd || this.sm) { const g = this.ctx; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0 + 0.5, y0 + 0.5); g.lineTo(x1 + 0.5, y1 + 0.5); g.stroke(); g.lineCap = 'butt'; return; } const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) this.R(c, x0 + (x1 - x0) * i / n - (w >> 1), y0 + (y1 - y0) * i / n - (w >> 1), w, w); }
    boltPx(x0, y0, x1, y1, P, thick, seed) {
      if (this.sm && FX()) { FX().bolt(this.ctx, x0, y0, x1, y1, seed, 0.35 + thick * 0.75, [P[3], P[3], P[2], P[1], P[0], '#ffffff'], thick > 1 ? 2 : 0); return; }
      const pts = [[x0, y0]], n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9));
      let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let i = 1; i < n; i++) { const q = i / n; pts.push([x0 + (x1 - x0) * q + (rnd() - 0.5) * 12, y0 + (y1 - y0) * q + (rnd() - 0.5) * 4]); }
      pts.push([x1, y1]);
      for (let i = 1; i < pts.length; i++) this.linePx(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], P[2], thick + 2);
      for (let i = 1; i < pts.length; i++) this.linePx(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], P[0], thick);
    }
    // Psycho-Hammer: Stiel + großer Kopf mit Psycho-Glühen, ang = Winkel, len = Stiellänge
    // ---- Bodenspuren (bleiben ein paar Sekunden liegen) ----
    decal(k, x, y, r, life) {
      r = Math.max(3, r); const ry = r * 0.55, w = Math.ceil(r * 2.4 + 4), h = Math.ceil(ry * 2.4 + 5), z = Math.min(4, 220 / w), out = document.createElement('canvas'); out.width = Math.ceil(w * z); out.height = Math.ceil(h * z);
      const g = out.getContext('2d'); g.scale(out.width / w, out.height / h); PT().decal(g, k, w / 2, h / 2, r, ry, Math.random() * 1000);
      this.decals.push({ cv: out, w, h, x, y, t0: this.sim.t, life, k, r });
      if (this.decals.length > 45) this.decals.shift();
    }
    // Wucht eines Einschlags: Lichtschein, Wackeln, Treffer-Stopp, bei großer Inszenierung (full) Druckwelle durch die Arena
    impactPunch(k, x, y, r, tier, full, noRays) {
      const t = this.sim.t, P = this.P(k);
      this.glows.push({ x, y: y - 6, r: r * (tier >= 4 ? 1.5 : 1.1), c: P[2], c2: P[0], t0: t, dur: tier >= 4 ? 0.45 : 0.3 });
      if (tier >= 3) { this.shakeAmp = Math.max(this.shakeAmp, tier >= 5 ? 5 : tier >= 4 ? 3.5 : 2.5); this.shakeUntil = Math.max(this.shakeUntil, t + (tier >= 5 ? 0.45 : 0.25)); }
      if (full) this.stopUntil = performance.now() + 140;
      if (full && tier >= 5) {
        if (!noRays) this.strikes.push({ vis: 'shock', k, x, y, t0: t, dur: 0.7, seed: 0 });
        for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; this.part(x + Math.cos(a) * 14, y + Math.sin(a) * 8, Math.cos(a) * 130, Math.sin(a) * 75, 0.55, i % 3 ? '#6a6086' : '#9a90b4', i % 4 ? 1 : 2, -10); }
      }
      // Trümmer, die herunterfallen
      const n = Math.round(4 + tier * 3 + r * 0.3);
      for (let i = 0; i < n; i++) this.part(x + (Math.random() - 0.5) * r, y - 4, (Math.random() - 0.5) * (40 + r * 3), -40 - Math.random() * (40 + tier * 20), 0.5 + Math.random() * 0.5, DEBRIS[k][i % DEBRIS[k].length], tier >= 4 && i % 3 === 0 ? 2 : 1, 220);
    }
    // ---- Wow-Ebene (v146): Ankündigung, Einschlag, Bodenrisse, Impact-Frame, K.o.-Stempel ----
    ultCast(ev) {
      const d = ev.def, t = this.sim.t, now = this.now || performance.now();
      this.cutins.push({ s: d.n, k: ev.k, f: ev.a, t0: now, dur: 1000 });
      this.focus = { f: ev.a, k: ev.k, t0: t, t1: t + Math.max(0.55, (ev.t1 || t) - t + 0.05) };
      this.darkUntil = Math.max(this.darkUntil, this.focus.t1 + 0.15);
      this.slowUntil = now + 280; this.slowK = 0.35; this.ifArmed = true;
    }
    ultHit(k, x, y, r, ground, sub, noRays) {
      const t = this.sim.t, now = this.now || performance.now();
      this.lastUltHit = now;
      if (this.ifArmed && now - this.lastIF > 700) { this.ifArmed = false; this.lastIF = now; this.impF = { t0: now, x, y: y - 8 }; this.zoom = { t0: now, dur: 420, x, y: y - 10, amt: 0.12 }; this.stopUntil = Math.max(this.stopUntil, now + 170); if (ground) this.addCracks(k, x, y, Math.max(22, r * 1.6)); }
      this.focus = null;
      const P = this.P(k);
      for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 160; this.part(x, y - 8, Math.cos(a) * v, Math.sin(a) * v * 0.6, 0.35 + Math.random() * 0.3, i % 3 ? P[0] : '#ffffff', i % 4 ? 1 : 2, 0); }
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
    drawCracks(t) { this.cracks = this.cracks.filter(c => t - c.t0 < c.life); for (const c of this.cracks) PT().cracks(this, c, t); }
    drawFocus(t) { // Aufladen: Aura am Angreifer (v158: ohne Speedlines)
      const F = this.focus; if (!F || t > F.t1 || !F.f.alive) return;
      const g = this.ctx, P = this.P(F.k), q = Math.min(1, (t - F.t0) / Math.max(0.01, F.t1 - F.t0)), cx = F.f.x, cy = F.f.y - 14;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.3 + 0.25 * q + 0.1 * Math.sin(t * 40); this.disc(cx, F.f.y - 2, 16 + 8 * q, P[1], 8 + 4 * q);
      g.globalAlpha = 0.5; this.ringPx(cx, F.f.y - 2, 26 * (1 - q) + 10, (26 * (1 - q) + 10) * 0.55, P[0], 1);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      if (Math.random() < 0.9) for (let i = 0; i < 2; i++) this.part(cx + (Math.random() - 0.5) * 30, F.f.y + 2, (Math.random() - 0.5) * 10, -40 - Math.random() * 40, 0.5, Math.random() < 0.5 ? P[0] : P[1], Math.random() < 0.3 ? 2 : 1, -20);
    }
    bigText(s, x, y, col, sc) { // Pixel-Schrift vergrößert (zwischengespeichert)
      const key = s + '|' + col; let cv = this._bt.get(key);
      if (!cv) { cv = document.createElement('canvas'); cv.width = textW(s) + 2; cv.height = 7; text(cv.getContext('2d'), s, 1, 1, col); this._bt.set(key, cv); }
      this.ctx.drawImage(cv, Math.round(x), Math.round(y), cv.width * sc, cv.height * sc);
      return cv.width * sc;
    }
    // Ansagen oben (Attacke, Ereignis): richtige Schrift in Bildschirmauflösung, fertig gemalt zwischengespeichert. x links oder Mitte, y Mitte der Großbuchstaben, maxW: längere Namen werden kleiner
    titel(s, x, y, h, col, maxW, mitte) {
      s = String(s).toUpperCase(); const F = TITEL, key = s + '|' + col + '|' + h + '|' + maxW; let b = this._bt.get(key);
      if (!b) {
        const cv = document.createElement('canvas'), g = cv.getContext('2d'), S = this.S, font = p => { g.font = F.css.replace('$', p); if ('letterSpacing' in g) g.letterSpacing = F.ls * p + 'px'; };
        font(100); const m = g.measureText(s), cap = g.measureText('H').actualBoundingBoxAscent; let px = h * S / cap * 100; const w0 = m.width * px / 100; if (w0 > maxW * S) px *= maxW * S / w0;
        const w = m.width * px / 100, H = cap * px / 100, r = px * 0.16; cv.width = Math.ceil(w + r * 4); cv.height = Math.ceil(px * 1.5 + r * 2); font(px);
        const by = cv.height * 0.72; g.lineJoin = 'round'; g.shadowColor = '#000'; g.shadowBlur = r; g.shadowOffsetY = r * 0.5; g.lineWidth = r; g.strokeStyle = '#0a0610'; g.strokeText(s, r * 2, by); g.shadowColor = 'transparent'; g.fillStyle = col; g.fillText(s, r * 2, by);
        b = { cv, w: w / S, dx: r * 2 / S, dy: (by - H / 2) / S }; if (this._bt.size > 60) this._bt.clear(); if (titelDa) this._bt.set(key, b);
      }
      const g = this.ctx, o = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(b.cv, x - b.dx - (mitte ? b.w / 2 : 0), y - b.dy, b.cv.width / this.S, b.cv.height / this.S); g.imageSmoothingEnabled = o;
      return b.w;
    }
    titelW(s, h, maxW) { const g = this.ctx; g.save(); g.font = TITEL.css.replace('$', 100); if ('letterSpacing' in g) g.letterSpacing = TITEL.ls * 100 + 'px'; const w = g.measureText(String(s).toUpperCase()).width / g.measureText('H').actualBoundingBoxAscent * h; g.restore(); return Math.min(w, maxW); }
    ansY(q) { const V = this.view, o = Math.max(this.opts.ansY ? this.opts.ansY() * V.w : 0, this.tafelU != null ? this.tafelU - V.y : 0); return Math.round(V.y + Math.max(V.h * q, Math.min(V.h * 0.5, o))); } // Höhe einer Ansage: q der Bildhöhe, aber nie unter den Anzeigen (opts.ansY: deren Unterkante in Bildbreiten; tafelU: Unterkante der Anzeigetafel im Champion-Stadion)
    cutY() { return this.ansY(0.07) + 3; }
    titelY() { const y = this.ansY(0.16) + 9; return this.cutins.length ? Math.max(y, this.cutY() + 42) : y; } // Ereignis: weicht dem Attackennamen aus
    drawCutins(now) { // Einblendung quer übers Bild: Kartenbild und Name der Attacke
      this.cutins = this.cutins.filter(c => now - c.t0 < c.dur);
      const g = this.ctx, V = this.view;
      for (const c of this.cutins) {
        const q = (now - c.t0) / c.dur, P = this.P(c.k), inn = Math.min(1, q / 0.12), out = q > 0.82 ? (q - 0.82) / 0.18 : 0;
        const off = (1 - inn) * (1 - inn) * -V.w + out * out * V.w * 1.1, bh = 30, by = this.cutY(), bx = V.x + off;
        g.globalAlpha = 0.82; g.fillStyle = '#07040c'; g.fillRect(bx, by, V.w, bh);
        g.globalAlpha = 0.55; g.fillStyle = P[2]; // schräge Streifen, die durchlaufen
        for (let i = -2; i < 14; i++) { const sx = bx + ((i * 18 + now * 0.08) % (V.w + 36)) - 18; g.beginPath(); g.moveTo(sx, by + bh); g.lineTo(sx + 8, by + bh); g.lineTo(sx + 18, by); g.lineTo(sx + 10, by); g.closePath(); g.fill(); }
        g.globalAlpha = 1; g.fillStyle = P[0]; g.fillRect(bx, by - 2, V.w, 2); g.fillRect(bx, by + bh, V.w, 2); g.fillStyle = '#ffffff'; g.fillRect(bx, by - 3, V.w, 1); g.fillRect(bx, by + bh + 2, V.w, 1);
        const im = this.img(c.f), px = bx + 8, py = by + 2;
        g.fillStyle = P[0]; g.fillRect(px - 1, py - 1, 46, bh - 2);
        if (im && im.complete && im.naturalWidth && c.f.fokus) root.Fokus.malen(g, im, c.f.fokus, px, py, 44, bh - 4);
        else { g.fillStyle = COL[c.k] || '#888'; g.fillRect(px, py, 44, bh - 4); }
        this.titel(c.s, px + 53, by + bh / 2, 12, Math.floor(now / 70) % 2 ? P[0] : '#ffffff', V.w - 70);
      }
    }
    drawImpactFrame(now) { // 1–2 Bilder Negativ, dann kurz Schwarz-Weiß: der „Impact-Frame“ aus Anime-Kämpfen
      const F = this.impF; if (!F) return; const age = now - F.t0; if (age > 130) { this.impF = null; return; }
      const g = this.ctx, V = this.view;
      if (age < 55) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.fillRect(V.x, V.y, V.w, V.h); }
      else { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(V.x, V.y, V.w, V.h); }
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
      const d = ev.def, t = this.sim.t; if (d.arch === 'trap' && !this.seesTrap(ev.a)) return; // gegnerische Fallen: auch der Wurf bleibt verborgen
      if (isUlt(d) && !this.opts.idle) this.ultCast(ev);
      else if (d.tier >= 4 && !this.sim.teams) this.banners.push({ f: ev.a, s: d.n, t0: t, c: this.P(ev.k)[0], c2: this.P(ev.k)[2] });
      if (d.arch === 'proj') { const P = this.P(ev.k), mx = ev.ax + ev.ux * 10, my = ev.ay - 14 + ev.uy * 8; for (let i = 0; i < 7; i++) this.part(mx, my, ev.ux * (30 + Math.random() * 40) + (Math.random() - 0.5) * 25, ev.uy * (30 + Math.random() * 40) + (Math.random() - 0.5) * 25, 0.18, P[i % 3], 1); this.glows.push({ x: mx, y: my, r: 5, c: P[2], c2: P[0], t0: this.sim.t, dur: 0.15 }); }
      if (d.arch === 'proj') return this.fx.push({ k: ev.k, ax: Math.round(ev.ax), ay: Math.round(ev.ay) - 14, bx: Math.round(ev.bx), by: Math.round(ev.by) - 14, src: ev, t0: ev.t0, t1: ev.t1, seed: Math.random() * 100 });
      this.casts.push({ ...ev, seed: Math.random() * 100 });
    }
    // Konter: Faust als Pixelbild (s = Größe), zeigt nach rechts oder links
    // Konter lädt: glühende Faust neben der Karte, wächst und wird heißer mit jeder verlorenen KP; Funken strömen hinein
    ctrFist(f, t) { PT().counter(this, f, t); }
    // Magnetkugel (s = Radius): Stahlkern mit Glanz, rote und blaue Feldbögen, kreisende Splitter
    magBall(x, y, s, t) { PT().magnet(this, x, y, s, t); }
    // Magnetsalve: Feldlinien ziehen am Boden nach innen, über der Karte wächst die Kugel mit dem erlittenen Schaden
    magField(f, t, under) {
      if (under) { PT().magUnder(this, f, t); return; }
      const m = f.mag, q = Math.max(0, Math.min(1, (t - m.t0) / (m.until - m.t0))), st = MAG_STEP(m.dmg, f.maxHp), want = m.d.ball[0] + (m.d.ball[1] - m.d.ball[0]) * st / 9; m.vs = (m.vs || 1) + (want - (m.vs || 1)) * 0.12; // wächst weich
      const s = Math.max(1.5, m.vs * Math.min(1, 0.25 + q * 0.75)); PT().magOver(this, f.x, f.y - 34 - s, s, t, m.until - t);
    }
    // Spiegelblase: schillernde Kuppel, blitzt beim Abprallen auf, flackert kurz vor dem Platzen
    mirDome(f, t) { PT()[f.mir.n ? 'fortDome' : 'mirror'](this, f, t); }
    // Aurasphäre: blaue Energiekugel mit hellem Kern und umlaufenden Bögen (s = Radius)
    auraBall(x, y, s, t) { PT().aura(this, x, y, s, t); }
    // Hydrokanone: praller Wasserball mit Glanzlicht und wandernder Welle; im Flug (sh) mit Tropfenschweif und Schatten
    waterBall(x, y, s, t, sh) { PT().water(this, x, y, s, t, sh); }
    // Spukball: dunkle Geisterkugel mit violettem Schein, Augen und züngelndem Rand (s = Radius, pulsiert)
    spukBall(x, y, s, t, ux = 1) { PT().spuk(this, x, y, s, t, ux); }
    // Heiligenschein: Doppelring mit Strahlen und vier Edelsteinen in der Typfarbe, dreht sich langsam (o: 1 = nur vorn, -1 = nur hinten, 0 = ganz)
    haloPx(x, y, rx, ry, t, P, o = 0) { PT().halo(this, x, y, rx, ry, t, P, o); }
    // Urteilskraft: Licht steigt auf, der Himmel öffnet sich (Heiligenschein, goldene Wolken, warmes Licht über der Arena)
    drawSky(t, front) {
      const V = this.view, g = this.ctx; if (front) this.skies = this.skies.filter(s => t < s.j.until + 0.8);
      const s = this.skies.reduce((m, q) => (!m || q.j.until > m.j.until ? q : m), null); if (!s) return;
      const first = Math.min(...this.skies.map(q => q.j.t0)), k = Math.max(0, Math.min(1, (t - first - 0.45) / 0.5, (s.j.until + 0.8 - t) / 0.9)), cx = V.x + V.w / 2, cy = V.y + 30, P = this.P(s.j.k);
      if (front) for (const q of this.skies) { // aufsteigendes Licht
        const u = (t - q.j.t0) / 0.5;
        if (u < 1) { const e = u * u, x0 = q.j.x, y0 = q.j.y - 46, hx = x0 + (cx - x0) * e, hy = y0 + (cy - y0) * e; g.globalCompositeOperation = 'lighter'; for (let i = 18; i >= 0; i--) { const ee = Math.max(0, u - i * 0.022) ** 2, f = 1 - i / 19; g.globalAlpha = 0.75 * f; this.disc(x0 + (cx - x0) * ee, y0 + (cy - y0) * ee, 2 + 8 * f, i > 9 ? '#a86a14' : i > 3 ? '#ffc84a' : '#fff0b8'); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; this.disc(hx, hy, 7, '#ffffff'); }
        else if (!q.open) { q.open = true; this.flashUntil = t + 0.22; this.flashCol = '#fff2c0'; this.shakeUntil = Math.max(this.shakeUntil, t + 0.35); this.quakeUntil = Math.max(this.quakeUntil, t + 0.35); for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 150; this.part(cx, cy, Math.cos(a) * v, Math.sin(a) * v * 0.6, 0.6 + Math.random() * 0.6, ['#ffffff', '#fff6c8', '#ffd86a', P[1]][i % 4], i % 3 ? 1 : 2, 30); } }
      }
      if (k <= 0) return;
      if (!front) { // Himmel: Glanz, Wolkenkranz, hintere Ringhälfte
        g.globalAlpha = 0.34 * k; g.fillStyle = '#1a1030'; g.fillRect(V.x, V.y, V.w, V.h); // die Arena tritt zurück, das Licht wirkt heller
        const gr = g.createRadialGradient(cx, cy, 4, cx, cy, V.h * 0.72); gr.addColorStop(0, '#fff6d0'); gr.addColorStop(0.18, '#e8b040'); gr.addColorStop(0.5, '#6a4410'); gr.addColorStop(1, '#000000');
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.62 + 0.06 * Math.sin(t * 2.2)) * k; g.fillStyle = gr; g.fillRect(V.x, V.y, V.w, V.h); g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.9 * k; const n = 13; // Wolken reißen auf und ziehen langsam
        for (const [c, dy, m] of [['#b8842e', 5, 1.08], ['#f0c868', 2, 1], ['#fff4cc', -2, 0.72]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, gap = 0.3 * k, x = cx + (u + Math.sign(u || 1) * gap) * V.w * 0.52 + Math.sin(t * 0.5 + i) * 3, y = V.y + 3 + Math.abs(Math.sin(i * 2.1)) * 5 + dy, rr = (15 + 7 * Math.abs(Math.cos(i * 1.7))) * m; this.disc(x, y, rr, c, rr * 0.45); }
        g.globalAlpha = k; this.haloPx(cx, cy, 62 * (0.6 + 0.4 * k), 17 * (0.6 + 0.4 * k), t, P, -1);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * k; this.disc(cx, cy, 24 + 2 * Math.sin(t * 5), '#ffcf5a', 9); g.globalAlpha = 0.9 * k; this.disc(cx, cy, 13, '#ffffff', 5); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      } else {
        g.globalAlpha = k; this.haloPx(cx, cy, 62 * (0.6 + 0.4 * k), 17 * (0.6 + 0.4 * k), t, P, 1); g.globalAlpha = 1;
        if (Math.random() < 0.5) this.part(V.x + Math.random() * V.w, V.y + 30 + Math.random() * V.h * 0.6, (Math.random() - 0.5) * 6, 10 + Math.random() * 12, 1.4, Math.random() < 0.7 ? '#ffe08a' : '#ffffff', 1); // goldener Staub
      }
    }
    // Schemenriss: Karte wird dunkel und in den Riss gesogen
    drawSlip(f, t) {
      const q = Math.min(1, (t - f.sh.t0) / 0.16); if (q >= 1) return; const g = this.ctx, k = q * q, [rx, ry] = f.sh.rift, cx = f.x, cy = f.y - 14, s = 1 - 0.92 * k;
      g.save(); g.translate(cx + (rx - cx) * k, cy + (ry - cy) * k); g.rotate(k * 0.9 * (rx < cx ? -1 : 1)); g.scale(s, s * (1 - 0.3 * k)); g.translate(-cx, -cy); this.drawFighter(f, t); g.globalAlpha = 0.85 * q; g.fillStyle = '#0c0414'; g.fillRect(f.bx, f.by, f.bw, f.bh); g.restore(); g.globalAlpha = 1;
    }
    // Traumfresser: Karte versinkt in einer Schattenpfütze bzw. steigt wieder daraus auf
    drawSunk(f, t) {
      if (f.sh && f.sh.hoch && FX()) return; // Zenitstürmer: attack-fx4.js malt die Karte über allem
      if (f.sh && f.sh.dig && FX() && FX().neuGrab) return FX().neuGrab(this, f, t); // Schaufler: gräbt sich ein
      const s = f.sh, X = Math.round(s ? s.x : f.x), Y = Math.round(s ? s.y : f.y), g = this.ctx, H = (f.elite ? 42 : 28) + 8, W2 = f.elite ? 30 : 20;
      const q = s ? Math.min(1, (t - s.t0) / 0.38) : 1 - Math.min(1, (t - f.riseT) / 0.5), k = q * q * (3 - 2 * q); // 0 = oben, 1 = ganz im Boden
      const pud = s ? (q < 1 ? q : Math.max(0.35, 1 - (t - s.t0 - 0.38) * 1.6) + 0.06 * Math.sin(t * 9)) : Math.min(1, q * 2.2), pr = W2 * (0.35 + 0.75 * pud);
      g.globalAlpha = 0.35 * pud; this.disc(X, Y + 2, pr * 1.35, '#8a4dff', pr * 0.5); g.globalAlpha = Math.min(1, pud * 1.4); this.disc(X, Y + 2, pr, '#150820', pr * 0.36); this.disc(X, Y + 2, pr * 0.65, '#000000', pr * 0.22); g.globalAlpha = 1;
      if (q < 1) {
        g.save(); g.beginPath(); g.rect(X - 60, Y - 140, 120, 143); g.clip(); g.translate(0, Math.round(k * H)); this.drawFighter(f, t);
        g.globalAlpha = Math.min(0.92, k * 1.3); g.fillStyle = '#150820'; g.fillRect(f.bx, f.by, f.bw, f.bh); // wird zum Schatten
        if (k > 0.25) { g.globalAlpha = Math.min(1, k * 1.5); PT().eyes(this, X, f.by + 10, 5.5); }
        g.restore(); g.globalAlpha = 1;
        PT().shadowRim(this, X, Y, pr, pud, t); // Schattenflammen am Rand
        if (Math.random() < 0.6) this.part(X + (Math.random() - 0.5) * pr * 1.8, Y, (Math.random() - 0.5) * 8, -22 - Math.random() * 25, 0.6, Math.random() < 0.5 ? '#8a4dff' : '#2b1240', 2);
      }
    }
    // Kleiner Schatten mit leuchtenden Augen: wächst schräg hinter dem Ziel aus dem Boden, beugt sich vor, schlägt zu, versinkt
    dreamShade(s, b, t) {
      const p0 = s.t0 + 0.25, up = Math.max(0, Math.min(1, (t - p0) / 0.35)), down = Math.max(0, Math.min(1, (t - s.hit - 0.15) / 0.4)), k = up * (1 - down) ; if (t < p0 || down >= 1) return;
      const g = this.ctx, hit = Math.max(0, 1 - Math.abs(t - s.hit) / 0.14), w2 = b.elite ? 26 : 17, x = b.x + s.side * (w2 + 1 - hit * 7), y = b.y - 5, hh = 40 * k, lean = -s.side * (4 + hit * 8);
      PT().dreamShade(this, x, y, hh, lean, hit, s.side, t, k); g.globalAlpha = 1;
      if (Math.random() < 0.5) this.part(x + (Math.random() - 0.5) * 16, y - Math.random() * hh, 0, -14, 0.5, '#6a2ec8', 1);
    }
    // Strahl-Attacken laden auf: Energie strömt von allen Seiten in eine wachsende Kugel vor der Karte, Ringe ziehen sich zusammen, kurz vor dem Schuss blitzt sie weiß
    hovH(f, t) { return 40 * Math.sin(Math.min(1, (t - f.hovT0) / 0.5) * Math.PI / 2) * Math.min(1, (f.hovT1 - t) / 0.12) + Math.sin(t * 5) * 2; }
    drawCharge(c, t) {
      if (c.def.arch === 'runblade') { const a = c.a, g = a.tgt; if (g && g.alive) { const l = Math.hypot(g.x - a.x, g.y - a.y) || 1; c.ux = (g.x - a.x) / l; c.uy = (g.y - a.y) / l; } PT().emberHold(this, a, c.ux || 1, Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0 || 1))), t); this.ctx.globalAlpha = 1; return; } // Loderklinge: die Klinge fängt Feuer
      const d = c.def, a = c.a, P = this.P(c.k), g = this.ctx, big = d.tier >= 4 ? 1.5 : 1, q = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0 || 1))), left = c.t1 - t;
      if (t < c.tc && a.tgt && a.tgt.alive) { const vx = a.tgt.x - a.x, vy = a.tgt.y - a.y, l = Math.hypot(vx, vy) || 1; c.ux = vx / l; c.uy = vy / l; } // zielt mit, bis der Strahl feststeht
      const x = a.x + (c.ux || 0) * 15, y = a.y - 14 + (c.uy || 0) * 11 - (d.hover && a.hovT1 > t ? this.hovH(a, t) : 0), s = (1.5 + 6 * q * (2 - q)) * big, ga = g.globalAlpha;
      if (d.neu && FX() && FX().neuCharge[d.neu]) { FX().neuCharge[d.neu](this, c, t, q); g.globalAlpha = 1; return; }
      if (d.vis === 'beamTime' && FX()) { if (a.alive) PT().timeCharge(this, c, t, x, y, q, left); g.globalAlpha = 1; return; }
      if (Math.random() < 0.5) this.part(a.x + (Math.random() - 0.5) * 26, a.y + 4, 0, -30 - Math.random() * 20, 0.4, P[Math.random() < 0.5 ? 0 : 1], 1);
      if (FX()) { FX().charge(this, x, y, s, q, t, c.k, big, a.x, a.y + 2, left); return; }
      g.globalAlpha = 0.3 * q; this.disc(a.x, a.y + 2, (12 + 10 * q) * big, P[2], (5 + 4 * q) * big); // Schein am Boden
      for (let i = 0; i < 3; i++) { const v = (q * 2.6 + i / 3) % 1, R = (1 - v) * 24 * big + s; g.globalAlpha = 0.75 * v; this.ringPx(x, y, R, R * 0.8, P[1], 0.8); } // Ringe ziehen sich zusammen
      for (let i = 0; i < 14; i++) { // Funkenstreifen fließen spiralförmig zur Mitte
        const v = (t * 2.4 + i * 0.381) % 1, an = i * 2.4 + v * 1.6, R = (1 - v) * 30 * big + s * 0.6;
        g.globalAlpha = Math.min(1, v * 1.6); for (let j = 0; j < 4; j++) { const Rj = R + j * 2, aj = an - j * 0.07; this.R(j ? P[1 + (i % 2)] : '#ffffff', x + Math.cos(aj) * Rj, y + Math.sin(aj) * Rj * 0.8, j ? 1 : 2, j ? 1 : 2); }
      }
      g.globalAlpha = 0.35; this.disc(x, y, s * 1.8 + Math.sin(t * 40) * 1.2, P[2]); g.globalAlpha = 1;
      this.orb(x, y, s + Math.sin(t * 34) * 0.7, P); this.disc(x, y, s * 0.45, '#ffffff');
      if (left < 0.1) { this.disc(x, y, s * 1.15, '#ffffff'); this.ringPx(x, y, s + (0.1 - left) * 160, (s + (0.1 - left) * 160) * 0.8, '#ffffff'); }
      g.globalAlpha = ga;
    }
    // Schleifenband: zwei gewellte Bänder an der Karte. Eine Welle läuft von der Karte zur Spitze (wie beim Gymnastikband), im Takt der Treffer schnellen sie aufs Ziel zu.
    // Die Spitzen tragen die Streifen von Feelinara (pink, dunkelblau, hellblau).
    ribbonsPx(z, t, life, draw) {
      const a = z.a, d = z.def, R = z.r, foes = this.sim.foesOf(a).filter(f => ell(f.x, f.y, z.x, z.y) <= R + 4).sort((f, h) => ell(f.x, f.y, z.x, z.y) - ell(h.x, h.y, z.x, z.y)).slice(0, 2).sort((f, h) => f.x - h.x); // linkes Band nimmt das linke Ziel
      const beat = ((t - z.t0 - 0.05) / d.tick) % 1, snap = beat < 0 ? 0 : beat < 0.2 ? 1 : beat > 0.72 ? (beat - 0.72) / 0.28 : Math.max(0, 1 - (beat - 0.2) / 0.25); // 1 = ausgestreckt
      z.rb = z.rb || [{ a: Math.PI * 0.8, l: 0 }, { a: Math.PI * 0.2, l: 0 }]; const dt = Math.min(0.05, Math.max(0, t - (z.rt ?? t))); z.rt = t;
      z.rb.forEach((b, i) => {
        const sd = i ? 1 : -1, f = foes.length ? foes[i % foes.length] : null, x0 = a.x + sd * 15, y0 = a.y - 19;
        let ta = f ? Math.atan2((f.y - 13 - y0) / 0.8, f.x - x0) : b.a + sd * 1.2 * dt * 6, tl = f ? Math.max(R + 4, Math.min(R + 12, Math.hypot(f.x - x0, (f.y - 13 - y0) / 0.8) + 4)) : R + 4;
        let da = Math.atan2(Math.sin(ta - b.a), Math.cos(ta - b.a)); b.a += da * Math.min(1, dt * 14); b.l += (tl * (0.85 + 0.15 * snap) - b.l) * Math.min(1, dt * 20);
        const L = b.l * life, cx = Math.cos(b.a), cy = Math.sin(b.a) * 0.8, amp = 3.5 + 2.5 * (1 - snap), bow = sd * (5 + 6 * (1 - snap));
        const pt = u => { const w = Math.sin(u * 13 - t * 15 + i * 2.1) * amp * Math.min(1, u * 2.2) * (1 - 0.35 * snap * u) + Math.sin(u * Math.PI) * bow; return [x0 + cx * L * u - cy * w, y0 + cy * L * u + cx * w]; };
        draw(pt, x0, y0, L, u => Math.cos(u * 13 - t * 15 + i * 2.1), snap >= 1 && f);
      });
    }
    // Eisspeer im Flug: langer Kristallspeer mit heller Spitze, dahinter Frostspur und Splitter
    iceSpear(s, t) { PT().iceSpear(this, s, t); }
    drawCast(c, t) { if (c.def.arch === 'phantom' && !c.def.neu) { if (FX() && c.a.alive && t <= c.t1) FX().tear(this, c, t, Math.max(0, (t - c.t0) / (c.t1 - c.t0 || 1))); return; } PT().cast(this, c, t); this.ctx.globalAlpha = 1; } // Ausholen
    // Hindernisse der Arenen (Baum, Basalt, Statue, Säule, Kristall, Laterne, Grabstein): wackeln bei Treffern, Risse ab halber Kraft
    drawObstacle(o, t) {
      const pe = o.kind === 'tree' && 'grow' in o && root.Pflanzen && root.Pflanzen.ready && root.Pflanzen; if (pe) return pe.tree(this.ctx, o.x, o.y, o.art || 0, Math.sin(t * 1.2 + o.x) * 0.018); // Bäume aus Urwald
      root.ArenaArt.object(this, o, t); // gemalt in arena-hd3.js (Leuchtpilzwald: arena-hd.js)
    }
    // Poképuppe: Plüschbär aus clart.js, so groß wie eine Karte. Plumpst herunter, wackelt bei Treffern, wird am Ende blass
    drawDoll(D, t) {
      const g = this.ctx, q = Math.min(1, (t - D.t0) / 0.28), up = (1 - q) * (1 - q) * 46, sq = q < 1 ? 1 : 1 - 0.16 * Math.max(0, 1 - (t - D.t0 - 0.28) / 0.2), h = D.hitT != null && t - D.hitT < 0.35 ? 1 - (t - D.hitT) / 0.35 : 0, S = 34;
      const im = this.dollIm || (this.dollIm = Object.assign(new Image(), { src: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 24 24">' + root.ClArt.ITEM_ICON.doll + '</svg>') }));
      g.save(); g.globalAlpha = Math.min(1, Math.max(0, (D.until - t) / 0.3)); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(D.x, D.y + 2, 13, 3.4, 0, 0, 6.2832); g.fill();
      if (this.sim.teams) this.ringPx(D.x, D.y + 2, 13, 4.5, D.f.team === 'p' ? '#3fa7ff' : '#ff4d4d', 0.85);
      g.translate(D.x, D.y + 2 - up); g.rotate(Math.sin(t * 38) * 0.22 * h + Math.sin(t * 2.6) * 0.03); g.scale(2 - sq + 0.1 * h, sq - 0.1 * h);
      if (im.complete && im.naturalWidth) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, -S / 2, -S + 2, S, S); g.imageSmoothingEnabled = !!this.hd; }
      g.restore();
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
      if (o.kind === 'hammer') return PT().hammerRest(this, o, t);
      root.ArenaHD3.fels(this, o, t);
    }
    // Vulkankegel: h = Höhe (0…26), heat = Glut im Krater (0…1)
    drawCone(x, y, h, t, heat, B = 1) { // B: Größe (Marcs Groudon 1,3)
      if (B === 1) return PT().cone(this, x, y, h, t, heat);
      const g = this.ctx; g.save(); g.translate(x, y); g.scale(B, B); g.translate(-x, -y); PT().cone(this, x, y, h, t, heat); g.restore();
    }
    drawVolcano(o, t) {
      const age = t - o.t0, left = o.until - t, B = o.big || 1, h = 26 * Math.min(1, left / 0.5), heat = Math.min(1, left / 1.2);
      const sx = left < 0.5 ? Math.round(Math.sin(t * 60)) : 0;
      this.drawCone(o.x + sx, o.y, h, t, heat, B);
      const top = o.y - h * B - 2;
      if (heat > 0.2 && Math.random() < 0.5) this.part(o.x + (Math.random() - 0.5) * 6, top, (Math.random() - 0.5) * 30, -40 - Math.random() * 50, 0.6, ['#ffb02e', '#ff6a1f', '#fff36b'][Math.floor(Math.random() * 3)], 1, 120);
      if (Math.random() < 0.35) this.part(o.x + (Math.random() - 0.5) * 8, top - 2, (Math.random() - 0.5) * 8, -14 - Math.random() * 10, 1.4, Math.random() < 0.25 ? '#4a4048' : '#e8480f', 2, -4); // Glut, kaum Rauch
      if (age < 0.25) { const g = this.ctx; g.globalAlpha = 0.6 * (1 - age / 0.25); this.disc(o.x, top, 10, '#fff36b', 6); g.globalAlpha = 1; }
    }
    drawLavaBomb(d, q, t) { PT().lavaBomb(this, d, q, t); }
    stormBolt(ev) {
      const t = this.sim.t, P = this.P('electric'), z = ev.z, cy = this.view.y + 18; // aus der Wolke am oberen Rand
      z.flick = t;
      this.strikes.push({ vis: 'stormBolt', k: 'electric', x: ev.x, y: ev.y, cy, cx: ev.x + (Math.random() - 0.5) * z.r, t0: t, dur: 0.3, seed: Math.random() * 1000 });
      this.decal('electric', ev.x, ev.y, 6, 3.5);
      this.glows.push({ x: ev.x, y: ev.y - 6, r: 10, c: P[2], c2: P[0], t0: t, dur: 0.22 });
      this.burst(ev.x, ev.y - 3, 7, [P[0], P[1], '#ffffff'], 60, 0.25);
      this.shakeAmp = Math.max(this.shakeAmp, 1.5); this.shakeUntil = Math.max(this.shakeUntil, t + 0.08); if (z.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + 0.08);
      if (Math.random() < 0.12) { this.flashUntil = t + 0.05; this.flashCol = '#e8e4ff'; }
    }
    // Mondsegen: riesiger Vollmond über dem Ziel, q = 0 unsichtbar bis 1 ganz da
    moonY(ty) { return this.view.y + Math.max(34, Math.min(84, ty - this.view.y - 64)); } // unter dem Namensbanner, über der Karte
    moonHiY() { return this.view.y + 26; } // Mondgewalt: Mond steht ganz oben in der Arena
    crowPx(x, y, dir, flap, s = 1) { PT().crow(this, x, y, dir, flap, s); }
    // Graue Hagelwolke über dem Feld (a: Deckkraft 0–1), wabert leicht
    hailCloud(x, y, r, a, t) { PT().hailCloud(this, x, y, r, a, t); }
    drawFall(kind, x, y, q, P, t) { const f = VIS('fall', kind); if (f) f(this, x, y, q, t, P); this.ctx.globalAlpha = 1; } // fallende Gegenstände
    stoss(x, s) { const f = root.ArenaHD.kit.STOSS?.[this.sim.arenaId]; if (f) f(this, x, Math.min(1, s)); } // starker Einschlag: Himmelsbrücke federt nach, nur Optik
    strikeFx(ev) {
      if (FX() && FX().neuDauer && FX().neuDauer[ev.vis]) return this.strikeNeu(ev, FX().neuDauer[ev.vis]);
      if (ev.vis === 'riftClaw') ev = { ...ev, k: 'dark' }; // Schemenriss: schwarzer statt rosa Einschlag
      const t = this.sim.t, P = this.P(ev.k), x = ev.x, y = ev.y, r = ev.r || 12;
      const DUR = { timeHit: 0.9, voltLeg: 0.75, bondNova: 0.7, fortress: 1.0, counterHit: 0.8, fireSweep: 0.7, beamPsy: 0.42, magBoom: 0.7, blazeBig: 1.5, blazeSmall: 1.25, crowPeck: 0.45, soulChain: 1.35, soulSnap: 0.5, dragonRoar: 1.05, diveCrash: 0.75, solarFall: 0.75, moonRay: 0.95, moonForce: 1.3, glacier: 1.4, levitate: 0.8, erupt: 0.9, rift: 1.2, dashLine: 0.35, boom: 0.8, waterPop: 0.45, splash: 0.5, nova: 0.7, tsunami: 0.8, thunder: 0.5, bolt: 0.36, mindRing: 0.5, sound: 0.5, darkPulse: 0.55, slam: 0.45, pillar: 0.7, quake: 0.7, dust: 0.45, gigaPunch: 0.65, hands: 0.8, claws: 0.4, riftClaw: 1.3, emberCut: 0.95, sparks: 0.5, hammerHit: 0.7, woodSlam: 0.9, glitter: 0.7, moonbeam: 0.7, leafStorm: 0.7, vineWhip: 0.35, punch: 0.4, swing: 0.4, triSlash: 0.4, tackle: 0.35, jaws: 0.5, beamFlame: 0.6, beamBubble: 0.6, beamSolar: 0.6, beamHyper: 0.65, wave: 0.55, chain: 0.42, beamIce: 0.6, shatter: 1.0, hailHit: 0.9, judgeHit: 0.75, snowCone: 0.6, thunderSlash: 0.5, fireDash: 0.5, phantomDash: 0.55, ramDash: 0.5, tentacles: 1.1, bloom: 1.9, bloomSun: 2.2, psyHammer: 0.75, fangs: 0.5, spinKick: 0.45, bigSlash: 0.45, tailSweep: 0.5, ribbons: 0.6 };
      const glide = ev.vis === 'bubbles' && Math.hypot(ev.x2 - ev.x, ev.y2 - ev.y) / (ev.def.glide || 190); // Blubbstrahl: so lange fliegen die Blasen
      const s = { ...ev, t0: t, dur: glide !== false ? glide + 0.5 : ev.vis === 'beamTime' ? Math.hypot(ev.x2 - ev.x, ev.y2 - ev.y) / ev.def.glide + 1.15 : ev.def && ev.def.claw ? 0.24 : ev.vis === 'wave' && ev.def && ev.def.roll || ev.vis === 'steelRoll' && ev.def.roll + 0.7 || ev.vis === 'spaceRend' && Math.hypot(ev.x2 - ev.x, ev.y2 - ev.y) / ev.def.tempo + 2.6 || DUR[ev.vis] || 0.5, seed: Math.random() * 1000 };
      if (/^bloom/.test(s.vis)) for (const o of this.strikes) if (/^bloom/.test(o.vis) && Math.hypot(o.x - s.x, o.y - s.y) < 60) o.dur = Math.min(o.dur, this.sim.t - o.t0 + 0.32); // zwei Blüten kurz nacheinander am selben Ort: die alte schließt sich
      this.strikes.push(s);
      if (ev.shake) this.shakeUntil = Math.max(this.shakeUntil, t + ev.shake);
      if (ev.shake >= 0.3) this.stoss(ev.x2 ?? x, (ev.shake - 0.1) / 0.4);
      if (ev.def && ev.def.quake && !ev.def.ruhig && (ev.def.arch !== 'volcano' || ev.vis === 'erupt')) this.quakeUntil = Math.max(this.quakeUntil, t + Math.max(0.45, ev.shake || 0)); // Vulkan: nur der Ausbruch wackelt, nicht jede Lavabombe
      const tier = ev.def ? ev.def.tier : 2, ult = isUlt(ev.def);
      if (glide !== false) this.glows.push({ x: ev.x2, y: ev.y2 - 6, r: (ev.w || 10) * 1.1, c: P[2], c2: P[0], t0: t + glide, dur: 0.3 }); // leuchtet erst, wenn die Blasen ankommen
      else if (!['shieldUp', 'chain', 'soulChain', 'steelRoll', 'spaceRend', 'beamTime'].includes(ev.vis)) {
        if (ev.vis && ev.vis.startsWith('beam') || ['wave', 'dashLine', 'fireDash', 'phantomDash', 'ramDash', 'voltLeg'].includes(ev.vis)) { // Linie: Spuren entlang des Strahls
          const L = Math.hypot(ev.x2 - ev.x, ev.y2 - ev.y); for (let q = 14; q < L; q += 14) this.decal(ev.k, ev.x + ev.ux * q, ev.y + ev.uy * q, Math.max(4, (ev.w || 8) * 0.6), 3 + tier);
          this.impactPunch(ev.k, ev.x2, ev.y2, ev.w || 10, tier, ult); if (ev.vis === 'wave' && FX()) this.glows[this.glows.length - 1].t0 += 0.76 * (ev.def && ev.def.roll || 0.55); // leuchtet erst, wenn die Welle ankommt
        } else {
          this.decal(ev.k, x, y, ev.small ? r * 0.8 : r * (tier >= 4 ? 1.1 : 0.9), ev.small ? 3 : 3 + tier * 1.4);
          this.impactPunch(ev.k, x, y, r, ev.small ? Math.min(tier, 3) : tier, ult && !ev.small, ev.def && ev.def.noRays);
        }
      }
      if (ev.flash && ult && ev.vis !== 'beamTime') { this.flashUntil = t + 0.16; this.flashCol = P[0]; }
      if (ult && (!ev.small || ev.def.arch === 'multi') && !['shieldUp', 'chain', 'soulChain', 'blazeSmall', 'steelRoll', 'spaceRend', 'beamTime'].includes(ev.vis)) {
        const lineHit = ev.x2 != null && (String(ev.vis).startsWith('beam') || ['wave', 'dashLine', 'fireDash', 'phantomDash', 'ramDash', 'voltLeg'].includes(ev.vis));
        this.ultHit(ev.k, lineHit ? ev.x2 : x, lineHit ? ev.y2 : y, r, !lineHit, !!ev.small, ev.def.noRays);
      }
      const n = Math.round(6 + r * 0.8);
      switch (ev.vis) {
        case 'boom': case 'nova': this.burst(x, y - 6, n * 2, [P[0], P[1], P[2], P[3], '#4a3a3a'], 40 + r * 2, 0.6, -20); break;
        case 'tsunami': for (let i = 0; i < 40; i++) this.part(x + (Math.random() - 0.5) * r, y, (Math.random() - 0.5) * 120, -40 - Math.random() * 110, 0.9, i % 3 ? P[2] : P[0], i % 5 ? 1 : 2, 160); break;
        case 'thunder': case 'bolt': this.burst(x, y - 4, n, [P[0], P[1], P[2]], 70, 0.3); break;
        case 'quake': case 'hammerHit': case 'woodSlam': case 'gigaPunch': case 'slam': case 'dust': for (let i = 0; i < n * 1.5; i++) this.part(x + (Math.random() - 0.5) * r, y, (Math.random() - 0.5) * r * 5, -Math.random() * 40, 0.6, ['#8a6a4a', '#6a5a4a', '#b0906a', '#4a3a2a'][i % 4], i % 4 ? 1 : 2, 70); break;
        case 'levitate': this.burst(x, y - 10, 18, [P[0], P[1], P[2]], 40, 0.8, -30); break;
        case 'erupt': for (let i = 0; i < 60; i++) this.part(x + (Math.random() - 0.5) * 8, y - 28, (Math.random() - 0.5) * 130, -60 - Math.random() * 120, 0.9 + Math.random() * 0.5, ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f', '#4a4048'][i % 5], i % 4 ? 1 : 2, 200); break;
        case 'rift': this.burst(x, y - 4, 30, ['#5a4a3e', '#2e241e', '#8a4dff', '#150820'], 70, 0.7, 80, 2); break;
        case 'dashLine': this.burst(ev.x2, ev.y2 - 12, 12, [P[0], P[1], '#ffffff'], 50, 0.3); break;
        case 'fortress': for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 110; this.part(x, y - 10, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 30, 0.6 + Math.random() * 0.4, ['#ffffff', '#c8d0e0', '#ffd23f', '#6a7088'][i % 4], i % 3 ? 1 : 2, 160); } break;
        case 'blazeBig': for (let i = 0; i < 50; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 60 + Math.random() * 120; this.part(x, y - 6, Math.cos(a) * v, Math.sin(a) * v, 0.6 + Math.random() * 0.5, ['#ffffff', '#ffe27a', '#ffb030', '#ff5a1a', '#c8401a'][i % 5], i % 3 ? 1 : 2, 60); } this.flame(ev.f, x, y, s.dur, true); this.num(x, y - 40, 'AUSLODERN!', '#ffffff'); break;
        case 'blazeSmall': this.flame(ev.f, x, y, s.dur, false); for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, v = 25 + Math.random() * 45; this.part(x + Math.cos(a) * 8, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.4 - 35, 0.45 + Math.random() * 0.45, ['#fff6c8', '#ffd23f', '#ff8a1f', '#e8401a'][i % 4], i % 6 ? 1 : 2, -15); } break;
        case 'crowPeck': for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50; this.part(x, y - 12, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 25, 0.9 + Math.random() * 0.4, ['#150820', '#2b1240', '#3a2a50', '#ff4d4d'][i % 4], i % 5 ? 1 : 2, 30); } break; // schwarze Federn stieben
        case 'darkPulse': case 'claws': case 'hands': for (let i = 0; i < n; i++) this.part(x + (Math.random() - 0.5) * r * 1.5, y, (Math.random() - 0.5) * 10, -15 - Math.random() * 25, 0.8, i % 2 ? '#2b1240' : '#8a4dff', 1); break;
        case 'glitter': case 'moonRay': case 'moonForce': case 'moonbeam': this.burst(x, y - 6, n, ['#ffffff', P[1], P[2]], 30, 0.8, -15); break;
        case 'sparks': case 'swing': this.burst(x, y - 8, 12, ['#ffffff', '#fff3b0', '#c8d0e0'], 80, 0.25); break;
        case 'leafStorm': this.burst(x, y - 6, n, [P[1], P[2], P[3]], 40, 0.7, 20); break;
        case 'sound': case 'mindRing': this.burst(x, y - 6, 8, [P[0], P[1]], 50, 0.4); break;
        case 'pillar': this.burst(x, y - 6, n, [P[0], P[1], P[2]], 50, 0.6, -40); break;
        case 'punch': case 'tackle': case 'triSlash': this.burst(x, y - 12, 10, [P[0], P[1], '#ffffff'], 55, 0.35); break;
        case 'voltLeg': for (let i = 0; i < 16; i++) { const q = Math.random(); this.part(ev.x + (ev.x2 - ev.x) * q, ev.y - 12 + (ev.y2 - ev.y) * q, (Math.random() - 0.5) * 70, (Math.random() - 0.7) * 70, 0.4, ['#ffffff', '#fff6a8', '#ffd21f'][i % 3], i % 4 ? 1 : 2, 60); } break;
        case 'fireDash': for (let i = 0; i < 24; i++) { const q = Math.random(); this.part(ev.x + (ev.x2 - ev.x) * q, ev.y - 4 + (ev.y2 - ev.y) * q, (Math.random() - 0.5) * 20, -20 - Math.random() * 30, 0.6, ['#fff36b', '#ffb02e', '#ff6a1f'][i % 3], 1, -10); } break;
        case 'ramDash': this.burst(ev.x2, ev.y2 - 10, 20, ['#ffffff', '#fff3b0', '#c8d0e0', '#8c94a8'], 90, 0.35, 60); break;
        case 'phantomDash': this.burst(ev.x2, ev.y2 - 12, 14, ['#c9a8ff', '#8a4dff', '#150820'], 45, 0.45); break;
        case 'psyHammer': for (let i = 0; i < 50; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110; this.part(x, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.5 - 20, 0.7, ['#ffe0ff', '#f5a3ff', '#d45bff', '#6a5a4a'][i % 4], i % 3 ? 1 : 2, 120); } break;
        case 'bloomSun': for (let i = 0; i < 64; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 85; this.part(x, y - 10, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 30, 1.5, ['#ff8a6a', '#ff5a4a', '#ffffff', '#ffe27a', '#ffb52e'][i % 5], 1, 25); } break;
        case 'bloom': for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50; this.part(x, y - 8, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 15, 1.0, (s.def && s.def.bubble ? ['#8cf0a8', '#d8f474', '#ffffff', '#a6f08a'] : ['#ff8a6a', '#ffd46a', '#ffffff', '#a6f08a'])[i % 4], 1, 25); } break;
        case 'tentacles': this.burst(x, y, 18, ['#3fa7ff', '#8fd3ff', '#1f4fa8'], 40, 0.5, 80); break;
        case 'spinKick': case 'tailSweep': for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; this.part(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.35, Math.cos(a) * 80, Math.sin(a) * 45, 0.35, i % 2 ? P[0] : '#d8d0c0', 1, 20); } break;
        case 'splash': this.burst(x, y - 2, 9, ['#ffffff', '#e6f7ff', '#8fd3ff', '#3fa7ff'], 45, 0.4, 90); break;
        case 'waterPop': this.burst(x, y - 8, 22, ['#ffffff', '#e6f7ff', '#8fd3ff', '#3fa7ff'], 70, 0.5, 60); break;
        case 'aura': this.burst(x, y - 8, 30, ['#ffffff', '#9fe0ff', '#4aa8ff', '#1f5ce0'], 80, 0.5); break;
        case 'sludge': this.burst(x, y - 6, n, ['#a04de0', '#6a2a9a', '#d8a0ff'], 45, 0.6, 40); break;
        case 'jaws': this.burst(x, y - 12, 14, ['#ffffff', P[0], P[1]], 70, 0.3); break;
        case 'emberCut': for (let i = 0; i < 26; i++) { const w = Math.atan2(ev.uy, ev.ux) + (Math.random() - 0.5) * 3, v = 40 + Math.random() * 70; this.part(x + Math.cos(w) * 12, y - 8 + Math.sin(w) * 9, Math.cos(w) * v, Math.sin(w) * v * 0.7 - 20, 0.5, ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f'][i % 4], i % 4 ? 1 : 2, -20); } break;
        case 'fangs': case 'bigSlash': this.burst(x, y - 12, 16, ['#ffffff', P[0], P[1]], 75, 0.3); break;
        case 'soulSnap': for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 90; this.part(x, y - 14, Math.cos(a) * v, Math.sin(a) * v * 0.6, 0.6, ['#ffe0ff', '#f5a3ff', '#d45bff', '#5a2a8a'][i % 4], i % 3 ? 1 : 2, 40); } break;
        case 'soulChain': break;
        case 'solarFall': for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110; this.part(x, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 35, 0.6 + Math.random() * 0.5, ['#ffffff', '#fff3a0', '#ffd84a', '#7ad84a'][i % 4], i % 3 ? 1 : 2, 120); } break;
        case 'glacier': for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 140; this.part(x, y - 6, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 30, 0.8 + Math.random() * 0.5, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'][i % 4], i % 3 ? 1 : 2, 200); } break;
        case 'thunderSlash': { // Funken fliegen in Hiebrichtung, kurzer Lichtblitz
          const dir = ev.alt ? 1 : -1; for (let i = 0; i < 34; i++) { const a = Math.atan2(ev.uy, ev.ux) + (Math.random() - 0.5) * 1.8, v = 60 + Math.random() * 150; this.part(x, y - 13, Math.cos(a) * v + dir * 20, Math.sin(a) * v * 0.7 - 20, 0.25 + Math.random() * 0.35, ['#ffffff', '#fff8b0', '#ffe14d', '#7ad0ff'][i % 4], i % 3 ? 1 : 2, 60); }
          this.glows.push({ x, y: y - 12, r: 15, c: '#ffe14d', c2: '#ffffff', t0: t, dur: 0.18 }); break;
        }
        case 'fireSweep': for (let i = 0; i < 30; i++) { const a = ev.dir + (Math.random() - 0.5) * 2 * ev.ang, v = ev.len * (1 + Math.random() * 1.7), q = 10 + Math.random() * 14; this.part(ev.ax + Math.cos(a) * q, ev.ay - 6 + Math.sin(a) * q * 0.75, Math.cos(a) * v, Math.sin(a) * v * 0.75 - 12, 0.35 + Math.random() * 0.35, ['#fff36b', '#ffb02e', '#ff6a1f', '#a8240f'][i % 4], i % 4 ? 1 : 2, -25); } break;
        case 'snowCone': for (let i = 0; i < 46; i++) { const a = ev.dir + (Math.random() - 0.5) * 2 * ev.ang, v = ev.len * (1.4 + Math.random() * 1.6); this.part(ev.ax + Math.cos(a) * 10, ev.ay - 12 + Math.sin(a) * 6, Math.cos(a) * v, Math.sin(a) * v * 0.75 + 6, 0.3 + Math.random() * 0.3, ['#ffffff', '#ffffff', '#d4f6ff', '#9fe7ff'][i % 4], i % 3 ? 1 : 2, 24); } break;
        case 'judgeHit': { // goldene Funken steigen auf, dazu ein paar in der Typfarbe
          for (let i = 0; i < 22; i++) this.part(x + (Math.random() - 0.5) * r * 1.3, y - Math.random() * 6, (Math.random() - 0.5) * 26, -30 - Math.random() * 70, 0.5 + Math.random() * 0.5, i % 5 === 0 ? P[1] : ['#ffffff', '#fff6c8', '#ffd86a'][i % 3], i % 4 ? 1 : 2, 0);
          this.glows.push({ x, y: y - 6, r: r * 1.2, c: '#ffd86a', c2: '#ffffff', t0: t, dur: 0.4 }); break;
        }
        case 'hailHit': for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 80; this.part(x, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.5 - 45, 0.4 + Math.random() * 0.4, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'][i % 4], i % 3 ? 1 : 2, 220); } break;
        case 'shatter': for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 120; this.part(x, y - 10, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 40, 0.7 + Math.random() * 0.5, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'][i % 4], i % 3 ? 1 : 2, 200); } break;
        case 'beamSolar': case 'beamHyper': case 'beamFlame': case 'beamBubble': for (let i = 0; i < 16; i++) { const q = Math.random(); this.part(ev.x + (ev.x2 - ev.x) * q, ev.y - 12 + (ev.y2 - ev.y) * q, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 0.5, [P[0], P[1], P[2]][i % 3]); } break;
      }
    }
    // Lodern: Flamme an einer Karte (gemalt in attack-fx2.js), neu entzündet ersetzt sie die alte
    flame(f, x, y, dur, big) {
      if (!f) return;
      const el = f.elite ? 1.4 : 1; this.flames = this.flames.filter(o => o.f !== f);
      this.flames.push({ f, x, y, t0: this.sim.t, dur, big, W: (big ? 52 : 46) * el, H: (big ? 84 : 58) * el, seed: Math.floor(Math.random() * 200) });
    }
    drawFlame(o, t, front) {
      const p = (t - o.t0) / o.dur; if (p < 0 || p >= 1) return;
      if (o.f.alive) { o.x = o.f.x; o.y = o.f.y; } // wandert mit der Karte mit
      PT().flame(this, o, p, t, front); this.ctx.globalAlpha = 1;
      if (front && Math.random() < (o.big ? 0.75 : 0.4) * (1 - Math.max(0, (p - 0.6) / 0.4) * 0.6)) this.part(o.x + (Math.random() - 0.5) * o.W * 0.7, o.y - 8 - Math.random() * o.H * 0.5, (Math.random() - 0.5) * 22, -30 - Math.random() * 45, 0.5 + Math.random() * 0.5, ['#ffd23f', '#ff8a1f', '#e8401a'][Math.floor(Math.random() * 3)], 1, -20); // Funken
    }
    // Treffer der neuen Attacken: Bild in attack-fx4.js, dazu Leuchten, Trümmer und Wackeln wie bei allen
    strikeNeu(ev, dur) {
      const t = this.sim.t, x = ev.x2 ?? ev.x, y = ev.y2 ?? ev.y, r = ev.r || 12; this.strikes.push({ ...ev, t0: t, dur, seed: Math.random() * 1000 }); this.decal(ev.k, x, y, r * (ev.small ? 0.7 : 0.9), ev.small ? 3 : 7);
      if (ev.small) this.glows.push({ x, y: y - 10, r, c: this.P(ev.k)[2], c2: this.P(ev.k)[0], t0: t, dur: 0.25 }); else this.impactPunch(ev.k, x, y, r, ev.big ? 4 : 3);
      if (ev.shake) this.shakeUntil = Math.max(this.shakeUntil, t + ev.shake); if (ev.shake >= 0.3) this.stoss(x, (ev.shake - 0.1) / 0.4);
    }
    // Laufende neue Attacken und ihre Wegspuren: under = Teil unter den Karten
    drawNeu(t, under, mit) {
      const X = FX(); if (!X || !X.neuDraw) return;
      if (under) { this.neuAus = this.neuAus.filter(o => t - o.aus0 < 0.3); this.neuWege = this.neuWege.filter(s => t - s.t0 < s.dur); }
      for (const L of [this.sim.neu, this.neuAus]) for (const o of L) mit(o.x, () => X.neuDraw(this, o, t, under));
      for (const s of this.neuWege) mit(s.x, () => X.neuStrich(this, s, t, under));
      if (under) for (const c of this.casts) { const fn = X.neuBoden[c.def.neu]; if (fn && t <= c.t1) fn(this, c, t, Math.max(0, (t - c.t0) / (c.t1 - c.t0 || 1))); } // Ausholen: Teil am Boden
    }
    drawStrike(s, t, sohle = false) { // sohle: nur der Teil am Boden, unter den Karten
      const p = (t - s.t0) / s.dur; if (p < 0 || p > 1) return; if (sohle && !(FX() && FX().sohle && FX().sohle.has(s.vis))) return;
      const f = VIS('strike', s.vis); if (f) f(this, s, t, p, sohle); this.ctx.globalAlpha = 1;
    }
    bladeAng(t, i, n, spin) { return bladeAng(t, i, n, spin); } // Lage der Klingen (Klingenwirbel), auch für die Zeichnung
    // Bärenfalle, ganz selten: ein riesiges Maul kommt aus dem Boden, klappt über der Karte zu, kaut und versinkt
    drawMaw(m, t, under) {
      const q = t - m.t0, g = this.ctx, ga = g.globalAlpha, k = m.k, rise = Math.min(1, q / 0.35), shut = Math.max(0, Math.min(1, (q - 0.55) / 0.2)), sink = Math.max(0, (q - 1.3) / 0.4);
      const W = 38 * k, chew = shut >= 1 && sink <= 0 ? Math.abs(Math.sin((q - 0.75) * 16)) * 4 : 0, x = Math.round(m.x + (shut >= 1 ? Math.sin(q * 40) : 0)), y = Math.round(m.y + 8 + sink * 60), up = 40 * k * rise * (1 - shut) + chew;
      const base = y - 2, top = base - 8 * k - up; // Unterkante des Oberkiefers
      g.save(); g.beginPath(); g.rect(m.x - 80, m.y - 160, 160, 160 + 12 * k); g.clip(); // unter dem Boden ist nichts zu sehen
      PT().maw(this, { x, base, top, W, k, yy: (1 - rise) * 40 * k, up, shut, rise, sink, gy: m.y }, under);
      g.restore(); g.globalAlpha = ga;
      if (!under && shut >= 1 && !m.bit) { m.bit = true; this.num(m.x, m.y - 62 * k, 'HAPS!', '#ff4d4d'); this.burst(m.x, m.y - 16, 30, ['#ffffff', '#ffe0a0', '#c83a4a'], 80, 0.6, 40, 2); }
      if (!under && Math.random() < 0.5 && q < 1.5) this.part(m.x + (Math.random() - 0.5) * W * 2, m.y + 2, (Math.random() - 0.5) * 30, -20 - Math.random() * 30, 0.5, Math.random() < 0.5 ? '#6a4a2a' : '#3a2614', 2);
    }
    seesTrap(a) { return !this.sim.teams || a.team === 'p'; } // liegende Fallen sieht nur, wer sie gelegt hat (Free for all: alle)
    drawZone(z, t, layer = 'over') {
      const life = Math.min(1, z.out ? 1 : (t - z.t0) / 0.3, (z.until - t) / 0.3); if (life <= 0) return;
      if (z.trap && !z.out) { if (layer === 'under' && this.seesTrap(z.a)) PT().trapMark(this, z, t, life); this.ctx.globalAlpha = 1; return; } // steckt noch im Boden
      const f = VIS('zone', z.def.vis), flach = FX() && FX().flach && FX().flach.has(z.def.vis); if (!f || (flach && layer !== 'under')) return;
      f(this, z, t, life, layer === 'under'); if (flach) f(this, z, t, life, false); this.ctx.globalAlpha = 1; // hinten und vorn getrennt; was flach am Boden liegt, kommt ganz unter die Karten
    }
    drawFx(f, t) {
      if (FX()) { FX().shot(this, f, t); return; }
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
      if (FX()) { FX().hit(this, f, t); return; }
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

  // Werte der Zustände für die Erklärungen im Spiel (effekte.js)
  const WERTE = { fluchT: Math.floor(FLUCH_T), schlaf: SLEEP_T, brand: BURN_PCT, brandT: Math.floor(BURN_T), gift: POISON_PCT, giftT: Math.floor(poisonT()), paraT: PARA_DUR, paraTempo: PARA_SLOW, paraCd: PARA_CD, slowTempo: SLOW_TEMPO, conf: 0.5, fling: FLING, voll: VT, stahl: STEEL_CUT, schub: BOOST, platz: POP_MUL };
  const api = { TRANK, WERTE, SLOTS, STYLES, trigOf, typed, moveNamed, promoRar, isArceus, mitTafel, sameType, isGhost, hasTrap, hasBubble, VAR, atk, varOf, pickV, TRAP_P, SHIELD_P, PARA_DUR, Sim, simulate, vomBaum, giessen, wasserZug, makeFighter, LOOK, fitKey, fitList, pairOf, onlyMove, AB_LEVEL, zuFrueh, vorher, kindOf, kind2, typesOf, hasType, halb, Arena, TYPE_KEY, COL, SHINY_CD, DMG_SCALE, isIce, SIG, LOOK_COUNT, speciesKey, LEVEL_BONUS, ATTACKS, describe, brief, tierOf, rarTier, isBwr, isRgbMew, isShinyRar, rarMul, SAR_MUL, isSarId, isGoldStar, isDelta, isCc30, isGallery, isRegel, sarFix, effDmg, effHp, cdFor, MEW_CD, CD_GRUND, ITEMS, ARENAS, inShape, inHaz, AR, isUlt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(typeof self !== 'undefined' ? self : this);
