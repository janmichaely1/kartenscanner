// Kampfmodus: Free for all. Engine (Sim, ohne DOM, in Node testbar) + Pixel-Renderer (Arena).
(function (root) {
  // ---------- Engine ----------
  const TYPE_KEY = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'metal', Dragon: 'dragon', Colorless: 'normal', Fairy: 'fairy' };
  const COL = { fire: '#ff7a1f', water: '#3fa7ff', grass: '#4ccf4c', electric: '#ffe14d', psychic: '#d45bff', fighting: '#c8843f', dark: '#8a5dd0', metal: '#b4bccc', dragon: '#e0a030', normal: '#e8e8e8', fairy: '#ff8fd0', ice: '#9fe7ff' };
  const KB_PUSH = 0.75; // Rückstoß aller Effekte 25 % schwächer (Heranziehen bleibt)
  const SWALLOW = 2.6; // s, so lange zieht der Abgrundriss eine besiegte Karte unter die Arena
  const SLOTS = 10, SHINY_CD = 0.85, DMG_SCALE = 0.35, LEVEL_BONUS = 0.05, EX_MALUS = 0.9;

  // Arenen (Form, Hindernisse, Geräte) und Umgebung: arenas.js
  const AR = typeof module !== 'undefined' && module.exports ? require('./arenas.js') : root.Arenas;
  const FIT = typeof module !== 'undefined' && module.exports ? require('./fit.js') : root.Fit; // welche Attacke zu welchem Pokémon passt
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
  // storm: Gewitterwolken über einer Fläche, Blitze schlagen über die ganze Dauer verteilt ein
  // levitate: Gegner schweben n Sekunden hilflos in der Luft (keine Bewegung, kein Angriff) und knallen dann herunter (slam)
  // quake: nur diese Angriffe lassen den Bildschirm wackeln
  // cdMul: Abklingzeit-Faktor des Angriffs (sonst Stufe 4–5: +10 %)
  const ATTACKS = {
    fire: [
      { n: 'Glut', arch: 'proj', typeP: 0.5 }, // v132: 50 % Verbrennungschance
      { n: 'Flammenwurf', arch: 'beam', range: 70, w: 9, delay: 0.5, mult: 0.95, vis: 'beamFlame' },
      { n: 'Feuerwirbel', arch: 'zone', range: 90, r: 30, cdMul: 1.2, dur: 2.6, tick: 0.4, mult: 1.0, pull: 12, from: 'proj', vis: 'zFire' },
      { n: 'Inferno', arch: 'multi', range: 100, r: 30, cnt: 6, sr: 13, gap: 0.12, fall: 0.4, delay: 0.4, mult: 0.5, knock: 10, drop: 'meteor', vis: 'boom', final: { r: 32, mult: 0.7, knock: 22, vis: 'nova' }, flash: true, shake: 0.4 },
      { n: 'Vulkan', quake: true, arch: 'volcano', range: 100, r: 31.8, delay: 1.5, mult: 1.15, knock: 26, from: 'volcano', vis: 'erupt', dur: 4.4, cnt: 16, vary: 4, fall: 0.75, sr: 11, bomb: 0.5, aim: 0.35, spread: 80, lava: 1.06, lr: 22.7, cdFix: 10, shake: 0.5, flash: true }
    ],
    water: [
      { n: 'Aquaknarre', arch: 'proj', range: 140 }, // v115: Reichweite 140
      { n: 'Blubbstrahl', cdFix: 2.5, arch: 'beam', range: 85, w: 8, chargeT: 0.3, delay: 0.2, mult: 0.85, vis: 'beamBubble' },
      { n: 'Strudel', arch: 'zone', range: 90, r: 24, dur: 3, tick: 0.5, mult: 0.9, cdAdd: -0.5, pull: 24, from: 'proj', vis: 'zWhirl' },
      { n: 'Surfer', cdAdd: -0.2, arch: 'beam', range: 95, w: 18, delay: 0.5, mult: 0.7, knock: 24, ride: 65, vis: 'wave' },
      { n: 'Tsunami', quake: true, arch: 'beam', range: 190, w: 36, delay: 0.9, mult: 1.05, knock: 28, vis: 'wave', flood: true, shake: 0.35, flash: true, cdAdd: 0.5 } // v118 (flood: rollt über Hindernisse hinweg): Riesenwelle wie Surfer, doppelt so breit und weit, ohne Mitreiten
    ],
    // Eis (Wasser-Pokémon, die nach Eis aussehen): schwach = kleine Pulverschnee-Stürme, stark = riesige Eisspeere
    ice: [
      // v225: Schneestoß in einem kurzen Kegel vor dem Anwender: trifft sofort alle darin, verlangsamt 2 s
      { n: 'Pulverschnee', arch: 'cone', range: 52, len: 64, ang: 0.56, delay: 0.2, mult: 0.75, slowFor: 2, vis: 'snowCone', cdFix: 2.2 },
      { n: 'Schneegestöber', arch: 'zone', range: 90, r: 18, dur: 2.5, tick: 0.5, mult: 1.15, slow: true, from: 'proj', vis: 'zSnow' },
      { n: 'Schneesturm', arch: 'zone', range: 95, r: 24, dur: 3, tick: 0.5, mult: 1.15, slow: true, from: 'proj', vis: 'zSnow' },
      { n: 'Eisspeer', cdFix: 3, arch: 'sphere', pierce: true, spear: true, drag: true, range: 120, r: 11, fly: 0.75, speed: 190, chargeT: 0.7, delay: 0.05, mult: 1.0, vis: 'spear2' },
      // v116: Blizzard (vorher Eiszeit): −20 % Schaden, +30 % Fläche und Dauer, +1 s Abklingzeit; jetzt Standard, Gletscherspeer ist die Variante
      { n: 'Blizzard', quake: true, arch: 'zone', range: 100, r: 46.8, dur: 5.2, tick: 0.5, mult: 1.032, slow: true, from: 'proj', vis: 'zSnow', cdMul: 1.8, cdAdd: 1 }
    ],
    grass: [
      { n: 'Rasierblatt', arch: 'proj', mult: 0.7, dbl: 0.3, volley: 3, vgap: 0.1 }, // v127: 3 Blätter zu je 70 %
      { n: 'Rankenhieb', arch: 'melee', range: 42, mult: 1.0, knock: -16, vis: 'vineWhip', stun: 1, cdFix: 2.2 }, // v138: betäubt 1 s; v298: 2,2 s Abklingzeit
      // v213: großer Blätterwirbel (Radius × 3), wandert 4 s langsam über die Karte; Schaden bleibt 80 %, verteilt auf die 4 s, heilt nicht mehr (typeP 0), Abklingzeit 7,5 s bei Rückzug 2
      { n: 'Blättersturm', arch: 'zone', range: 85, r: 62, delay: 0.4, dur: 4, tick: 0.4, mult: 0.7, pull: 12, wander: 20, typeP: 0, from: 'proj', vis: 'zLeafStorm', cdFix: 7.5 },
      { n: 'Dornenfeld', arch: 'zone', range: 85, r: 26, dur: 3.75, tick: 0.5, mult: 1.125, root: true, from: 'ground', delay: 0.35, vis: 'zThorn' },
      // v100: riesiger Sonnenstrahl knallt leicht schräg aus dem Himmel auf eine Stelle
      { n: 'Solarstrahl', cdFix: 4, arch: 'aoe', range: 130, r: 24, delay: 0.8, mult: 1.3, knock: 16, heal: 0.15, from: 'sky', vis: 'solarFall', shake: 0.35, flash: true }
    ],
    electric: [
      { n: 'Funke', arch: 'proj' },
      { n: 'Kettenblitz', arch: 'chain', range: 110, cnt: 3, jump: 55, mult: 0.6, delay: 0.15, vis: 'chain' },
      // v226 (vorher Donnerschlag, Fläche): Nahkampf-Hieb mit 2 Aufladungen, jede lädt einzeln in 2,4 s nach; betäubt 1 s, starker Rückstoß, lähmt weiter zu 40 %
      { n: 'Blitzfäuste', arch: 'melee', range: 36, dash: true, charges: 2, mult: 1.2, knock: 28, stun: 1, typeP: 0.4, vis: 'thunderSlash', shake: 0.22, cdFix: 2.9 },
      { n: 'Blitzgewitter', arch: 'multi', range: 120, r: 34, cnt: 7, sr: 12, gap: 0.09, fall: 0.12, delay: 0.35, mult: 0.33, knock: 8, drop: 'bolt', vis: 'thunder', final: { r: 30, mult: 0.6, knock: 16, vis: 'thunder' }, flash: true, shake: 0.3 },
      { n: 'Gewittersturm', quake: true, arch: 'zone', storm: true, range: 120, r: 40, dur: 5, tick: 0.25, bolts: 2, sr: 9, bolt: 0.187, aim: 0.3, mult: 0, move: 8, from: 'cloud', delay: 0.8, vis: 'zThunder', cdMul: 2.304 }
    ],
    psychic: [
      { n: 'Psystrahl', cdFix: 3, arch: 'beam', range: 85, w: 7, chargeT: 0.3, delay: 0.2, mult: 1.0, vis: 'beamPsy' },
      { n: 'Gedankenwelle', arch: 'aoe', self: true, r: 32, delay: 0.35, mult: 0.75, cdPlus: 1.5, knock: 16, from: 'self', vis: 'mindRing', selfShield: 3 },
      { n: 'Telekinese', arch: 'aoe', range: 110, r: 18, delay: 0.8, mult: 1.05, knock: 12, lift: true, from: 'lift', vis: 'slam', shake: 0.2 },
      { n: 'Schwebebann', arch: 'aoe', range: 110, r: 20, delay: 0.7, mult: 0.4, knock: 0, levitate: 2, slam: 0.7, from: 'rune', vis: 'levitate', cdMul: 1.35, shake: 0.15 },
      { n: 'Zukunftssicht', arch: 'aoe', range: 120, r: 34, delay: 1.1, mult: 1.2, knock: 0, floatFor: 0.5, cdAdd: 0.5, from: 'rune', vis: 'pillar', flash: true, shake: 0.3 }
    ],
    fighting: [
      { n: 'Steinwurf', arch: 'proj', stun: 0.5 }, // v123: betäubt 0,5 s
      { n: 'Kraftschlag', arch: 'melee', range: 32, mult: 1.05, knock: 26, dash: true, vis: 'punch', shake: 0.15 },
      { n: 'Erdbeben', arch: 'aoe', self: true, r: 72, delay: 0.4, mult: 0.8, from: 'self', vis: 'quake', shake: 0.45, slowFor: 1 }, // v126: doppelte Fläche, verlangsamt 1 s
      { n: 'Felsgrab', arch: 'aoe', range: 90, r: 20, stones: 3, stun: 2, delay: 0.85, mult: 0.9, knock: 20, from: 'sky', fall: 'boulder', vis: 'quake', shake: 0.4, boulder: 3 }, // v292: 3 Felsen (einer aufs Ziel, zwei daneben), jeder Gegner wird höchstens einmal getroffen
      { n: 'Gigaschlag', quake: true, arch: 'aoe', self: true, dash: true, r: 32, delay: 0.75, mult: 1.5, knock: 30, from: 'dash', vis: 'gigaPunch', shake: 0.5, flash: true, cdFix: 4 }
    ],
    dark: [
      { n: 'Schattenklaue', arch: 'melee', range: 34, mult: 1.0, knock: 8, vis: 'claws', dbl: 0.1 }, // v117: 10 % Chance auf doppelten Schaden; v121: Nahkampf statt Geschoss
      { n: 'Finsterpuls', arch: 'aoe', self: true, r: 45, delay: 0.35, mult: 0.8, paraFix: 2, knock: 10, from: 'self', vis: 'darkPulse' }, // v102: Fläche +50 % (r 30 → 45)
      { n: 'Schwarzes Loch', arch: 'zone', range: 90, r: 28, dur: 2.8, tick: 0.45, mult: 0.95, pull: 34, from: 'proj', vis: 'zHole', cdAdd: 0.5 },
      { n: 'Nachtfall', arch: 'multi', range: 90, r: 40, cnt: 8, sr: 12, gap: 0.08, fall: 0.18, delay: 0.4, mult: 0.45, drop: 'claw', vis: 'claws', darken: 1.6, final: { r: 36, mult: 0.5, knock: 14, vis: 'darkPulse' }, shake: 0.25 },
      { n: 'Finsternis', quake: true, arch: 'zone', range: 100, r: 45.5, dur: 4, tick: 0.4, mult: 0.75, pull: 28, from: 'proj', delay: 0.4, gloom: 0.1, vis: 'zHole', cdMul: 1.7 }
    ],
    metal: [
      { n: 'Stahlklingen', arch: 'melee', range: 34, mult: 1.2, knock: 10, vis: 'triSlash' }, // v106: Nahkampf, 120 %
      { n: 'Eisenschweif', arch: 'melee', range: 34, mult: 1.0, knock: 20, vis: 'swing', selfShield: 3 },
      { n: 'Klingenwirbel', arch: 'zone', self: true, attach: true, r: 24, dur: Infinity, tick: 0.4, blades: 5, bladeCut: 0.15, mult: 0.7, delay: 0.1, vis: 'zBlades', cdFix: 2 }, // v163: 5 Klingen kreisen, jeder Treffer (70 %) verbraucht eine; solange welche kreisen −15 % erlittener Schaden; Abklingzeit (fest 2 s) startet erst nach der letzten Klinge
      { n: 'Schwertregen', arch: 'multi', range: 90, r: 33, cnt: 7, sr: 10, gap: 0.1, fall: 0.3, delay: 0.3, mult: 0.6, knock: 6, drop: 'sword', vis: 'sparks' },
      { n: 'Titanhammer', quake: true, arch: 'aoe', range: 90, r: 34, delay: 1.75, mult: 1.5, knock: 26, from: 'sky', fall: 'hammer', vis: 'hammerHit', shake: 0.5, flash: true }
    ],
    dragon: [
      { n: 'Drachenatem', arch: 'proj', mult: 1.2 }, // v113: 120 %
      { n: 'Drachenklaue', arch: 'melee', range: 34, mult: 1.05, full: 0.1, dash: true, vis: 'triSlash' },
      { n: 'Drachenpuls', arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.95, knock: 14, from: 'proj', vis: 'boom', shake: 0.2 },
      { n: 'Drachenwirbel', arch: 'zone', range: 90, r: 24, dur: 3, tick: 0.4, mult: 1.0, pull: 20, move: 22, from: 'self', delay: 0.3, vis: 'zDragon' },
      { n: 'Draco Meteor', quake: true, arch: 'multi', range: 110, r: 36, cnt: 6, sr: 32, gap: 0.14, fall: 0.45, delay: 0.45, mult: 0.66, knock: 14, drop: 'comet', vis: 'boom', flash: true, shake: 0.4, cdAdd: 1 } // v129: jeder Einschlag mit 4-facher Fläche (Radius ×2), 66 % je Meteor; v162: +1 s Abklingzeit
    ],
    normal: [
      { n: 'Sternschuss', arch: 'proj', twin: true, sure: true }, // v112: trifft immer 2 Gegner (Ziel + nächster weiterer Gegner)
      { n: 'Turbodash', arch: 'dashline', range: 70, len: 86, w: 13, delay: 0.32, mult: 0.8, knock: 14, vis: 'dashLine', shake: 0.12 },
      { n: 'Schallwelle', arch: 'aoe', self: true, r: 32, delay: 0.3, mult: 0.75, knock: 18, from: 'self', vis: 'sound' },
      { n: 'Wirbelwind', arch: 'zone', range: 80, r: 24, dur: 2.6, tick: 0.45, mult: 0.8, pull: -30, move: 25, from: 'self', delay: 0.3, vis: 'zWind' },
      { n: 'Hyperstrahl', arch: 'beam', range: 168, w: 21, delay: 1.0, mult: 1.5, knock: 36, vis: 'beamHyper', flash: true, shake: 0.35, cdMul: 1.8, cdAdd: 3 }, // v189: 50 % breiter, 20 % weiter, 1 s Aufladen · v101: Schaden +10 %, Rückstoß +50 %, Abklingzeit +3 s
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
  // trap: Stachelfalle, löst einmal beim ersten Gegner aus (Dauer, Schaden, Reichweite: siehe v241) · para: Lähmungschance (10 s: 30 % langsamer, 30 % längere Abklingzeit)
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
      { n: 'Heilregen', arch: 'aoe', range: 100, r: 30, delay: 0.6, mult: 0.5, allyHeal: 0.12, from: 'ground', vis: 'glitter', cdMul: 0.84 },
      { n: 'Hydropumpe', cdAdd: 0.5, quake: true, arch: 'beam', range: 130, w: 13, delay: 0.7, mult: 1.5, knock: 30, vis: 'beamBubble', shake: 0.35, flash: true, cdMul: 1.5 }
    ],
    ice: [
      { n: 'Eisspitzen', arch: 'trap', range: 85, r: 15, dur: 7, mult: 0.66, slow: true, from: 'proj' },
      // v137: Zapfenpanzer ersetzt Eisschild (gleiche Karten: varP 22,5 %): Eiszapfen kreisen um dich (20 % je Tick an sehr nahen Gegnern), die nächsten 3 Treffer gegen dich −30 %; endet danach oder nach 5 s; feste Abklingzeit 6 s
      { n: 'Zapfenpanzer', arch: 'zone', attach: true, range: 60, r: 16, dur: 5, tick: 0.5, mult: 0.2, perTick: true, armor: 3, armorCut: 0.3, from: 'self', delay: 0.3, vis: 'zIcicles', cdFix: 6, varP: 0.225 },
      { n: 'Frostdornen', arch: 'trap', range: 95, r: 22, dur: 8, mult: 1.17, root: 0.8, from: 'proj', cdMul: 1.2 },
      // v99: Wolken über dem Feld, 10 Einschläge zu je 80 %, Fläche 50 % größer, Einschläge 20 % länger, Abklingzeit +30 %
      { n: 'Hagelschauer', arch: 'multi', range: 100, r: 48, cnt: 10, sr: 12, gap: 0.22, drift: 18, fall: 0.36, delay: 0.35, mult: 0.88, drop: 'hail', vis: 'hailHit', cloud: true, cdUp: 1.3 },
      // v97: riesiger Eiszapfen wächst langsam aus dem Boden und schiebt alles zur Seite; Abklingzeit 5 s bei Rückzug 2 (Stufe 5)
      { n: 'Gletscherspeer', quake: true, arch: 'aoe', range: 100, r: 32, delay: 1.3, mult: 1.6, knock: 34, from: 'ground', vis: 'glacier', shake: 0.6, flash: true, cdMul: 1.464 }
    ],
    grass: [
      { n: 'Dornensaat', arch: 'trap', range: 80, r: 14, dur: 7, mult: 0.58, root: 0.6, from: 'proj' },
      { n: 'Lebenstau', arch: 'beam', range: 90, w: 8, delay: 0.35, mult: 0.5, cleanse: 2, typeP: 0, vis: 'beamSolar', cdMul: 0.55 }, // v134: heilt nicht mehr, befreit bis zu 2 eigene Pokémon in Reichweite von allen Effekten
      { n: 'Blütenschild', arch: 'aoe', self: true, r: 34, delay: 0.4, mult: 0.7, knock: 10, from: 'self', vis: 'bloom', bubble: 8, cdMul: 1.34 },
      { n: 'Lianenpeitsche', arch: 'chain', range: 100, cnt: 4, jump: 55, mult: 0.59, delay: 0.2, vis: 'chain', stun: 1, cdAdd: 0.5 },
      { n: 'Urwald', quake: true, arch: 'zone', range: 95, r: 51, dur: 5, tick: 0.5, mult: 1.3, root: true, from: 'ground', delay: 0.4, vis: 'zThorn', cdFix: 7, trees: 3 } // lässt 3 Bäume wachsen, die bis Kampfende stehen; hält 5 s fest
    ],
    electric: [
      { n: 'Donnerwelle', arch: 'proj', mult: 0.74, para: 1 },
      { n: 'Spannungsfalle', arch: 'trap', range: 90, r: 16, dur: 7, mult: 0.89, para: 1, from: 'proj' },
      { n: 'Lähmfeld', arch: 'zone', range: 100, r: 26, dur: 3, tick: 0.5, mult: 0.61, para: 0.5, from: 'proj', delay: 0.4, vis: 'zMagnet' },
      { n: 'Voltschild', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 0.85, knock: 14, from: 'self', vis: 'mindRing', bubble: 8, cdMul: 1.13 },
      { n: 'Blitzkanone', quake: true, arch: 'beam', range: 140, w: 12, chargeT: 1.2, delay: 0.8, mult: 1.8, knock: 22, para: 0.6, vis: 'beamHyper', flash: true, shake: 0.35, cdMul: 1.6, cdAdd: 0.5 } // v139: 180 %, +0,5 s Abklingzeit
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
      { n: 'Kreuzhieb', arch: 'melee', range: 36, mult: 0.72, dbl: 0.5, knock: 22, vis: 'punch', shake: 0.2 },
      { n: 'Bergsturz', quake: true, arch: 'aoe', range: 100, r: 34, delay: 1.0, mult: 1.7, fallT: 0.5625, knock: 26, from: 'sky', fall: 'boulder', vis: 'quake', shake: 0.45, boulder: 3, flash: true, cdFix: 6 },
    ],
    dark: [
      { n: 'Giftspitzen', arch: 'trap', range: 80, r: 14, dur: 8, mult: 0.6, from: 'proj' },
      // v140: Hinterhalt ersetzt Schattenschild (gleiche Karten: varP 22,5 %): verschwindet im Schatten, taucht hinter dem Ziel auf und schlägt zu; +50 % gegen Ziele unter 50 % KP
      { n: 'Hinterhalt', arch: 'melee', blink: true, range: 90, delay: 0.25, mult: 1.1, knock: 8, lowBonus: 0.5, vis: 'claws', varP: 0.225 },
      { n: 'Finsterkralle', arch: 'dashline', range: 75, len: 78, w: 11, delay: 0.3, mult: 1.0, knock: 0, stun: 1, stunP: 0.1, vis: 'phantomDash' },
      { n: 'Seelenraub', arch: 'chain', range: 100, cnt: 3, jump: 50, mult: 0.55, delay: 0.2, allyHeal: 0.08, vis: 'chain', cdMul: 1.71 },
      // v105: 140 % Schaden; Gegner im Riss mit weniger als 10 % KP werden unter die Karte gezogen und stürzen ab
      { n: 'Abgrundriss', quake: true, arch: 'aoe', range: 90, r: 27.5, delay: 1.0, mult: 1.4, cdAdd: 0.75, abyss: 0.1, root: 3, from: 'rift', vis: 'rift', shake: 0.55, flash: true, darken: 0.9 }
    ],
    metal: [
      { n: 'Stahlschild', arch: 'proj', mult: 0.7, bubble: 8, cdMul: 1.56 },
      // v108: Klingenwurf ersetzt Krähenfüße: blitzschnelle Klinge (0,1 s), 50 %, danach 1 s doppelt so schnell; Abklingzeit 1 s bei Rückzug 2
      { n: 'Klingenwurf', arch: 'proj', range: 80, mult: 0.5, delay: 0.1, pspeed: 320, haste: 1, cdMul: 0.34, walkCd: true },
      { n: 'Magnetbombe', arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.9, knock: 16, from: 'proj', vis: 'boom' },
      { n: 'Stahlstrahl', cdFix: 3.5, arch: 'beam', range: 110, w: 10, delay: 0.5, mult: 0.7, knock: 12, vis: 'beamHyper' },
      { n: 'Eisenfestung', quake: true, arch: 'aoe', self: true, r: 40, delay: 0.5, mult: 1.15, knock: 30, from: 'self', vis: 'fortress', bubble: 8, shake: 0.45, flash: true, cdMul: 1.39 } // v146: Stahlkuppel als eigene Grafik
    ],
    dragon: [
      // v135: Drachenbrüllen ersetzt Drachenschild (gleiche Karten: varP 22,5 %): Fläche um sich, 40 %, alle eigenen im Radius +20 % Schaden für 2,5 s, feste Abklingzeit 4,5 s
      { n: 'Drachenbrüllen', arch: 'aoe', self: true, r: 40, delay: 0.4, mult: 0.4, knock: 8, from: 'self', vis: 'sound', rally: 0.2, rallyDur: 2.5, cdFix: 4.5, varP: 0.225 },
      { n: 'Schuppenfalle', arch: 'trap', range: 85, r: 15, dur: 7, mult: 0.79, from: 'proj' },
      { n: 'Drachenstoß', arch: 'dashline', range: 75, len: 84, w: 13, delay: 0.35, mult: 0.5, knock: 18, vis: 'dashLine' },
      { n: 'Drachenodem', cdFix: 3.5, arch: 'beam', range: 110, w: 7, delay: 0.5, mult: 1.5, knock: 14, vis: 'beamFlame' },
      { n: 'Drachenzorn', arch: 'melee', range: 25, mult: 1.0, knock: 10, vis: 'bigSlash', cdMul: 0.732, cdAdd: -0.5, rage: 0.3, haste: 1, walkCd: true } // v130: Nahkampf, wird mit jedem Einsatz im Kampf um 30 % stärker, danach 1 s doppelt so schnell; Abklingzeit 2 s (v212, vorher 2,5 s)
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
      { n: 'Heilglocke', arch: 'zone', self: true, attach: true, r: 36.4, dur: 4, tick: 1, perTick: true, mult: 0.2, teamHeal: 0.05, delay: 0.4, from: 'self', vis: 'zBell', cdFix: 7 }, // v295: Zone um dich, 4 Schläge (1 je s): Gegner 20 %, eigene Pokémon (auch du) +5 % der max. KP
      { n: 'Mondsegen', arch: 'aoe', range: 100, r: 22.7, delay: 0.5, mult: 1.0, cleanseAll: true, from: 'sky', vis: 'moonRay', shake: 0.35, flash: true, cdFix: 6.5 }
    ]
  };
  for (const k in VAR) for (const d of VAR[k]) { if (d.arch === 'trap') d.vis = 'zSpikes'; if (d.bubble && !d.cdMul) d.cdMul = 1.5; } // Schild-Attacken laden länger
  // Sonder-Attacken: dritte Möglichkeit je Typ und Stufe (Variante 2), bekommen EXTRA_P der Karten (je zur Hälfte aus Standard und Variante)
  // soulChain: lila Ketten fahren von links und rechts auf ein Ziel, die Karte reißt 1 s in zwei Hälften und nimmt dann pct seiner max. KP Schaden
  const EXTRA = {
    psychic: [null, null, null, null, { n: 'Seelenketten', arch: 'soulChain', range: 110, delay: 0.6, chain: 0.35, split: 1.0, pct: 0.75, from: 'rune', vis: 'soulChain', cdMul: 2.342, shake: 0.4, flash: true }]
  };
  const EXTRA_P = 0.25;
  // Angriff nach Typ, Stufe und Variante (0 = Grundangriff, 1 = zweite Variante, 2 = Sonder-Attacke)
  // v als Text = Aussehen-Attacke (SIG)
  const atk = (k, tier, v) => typeof v === 'string' ? SIG[v] : (v === 2 ? EXTRA[k] : v ? VAR[k] : ATTACKS[k])?.[tier - 1];
  // Variante einer Karte: fest nach Karten-ID
  // Fallen-Varianten sind selten (TRAP_P), Schild-Varianten etwas seltener (SHIELD_P), sonst 50 % der Karten/Würfe
  const TRAP_P = 0.15, SHIELD_P = 0.3;
  const SCHILD = d => /schild/i.test(d && d.n || ''), SCHILD_P = 0.75; // v95: Attacken mit „Schild“ im Namen 25 % seltener
  function pickV(k, tier, r) { const d = VAR[k] && VAR[k][tier - 1]; if (EXTRA[k] && EXTRA[k][tier - 1] && (r % 0.5) >= 0.5 * (1 - EXTRA_P)) return 2; return r < (!d ? 0.5 : d.varP != null ? d.varP : d.arch === 'trap' ? TRAP_P : d.bubble ? SHIELD_P * (SCHILD(d) ? SCHILD_P : 1) : 0.5) ? 1 : 0; }
  function varOf(c, k, tier) { const s = String(c.cid || c.id || c.name || ''); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    const bit = (h >>> 3) & 1; if (!k) return bit;
    return pickV(k, tier, (bit ? 0 : 0.5) + ((h >>> 4) % 1000) / 2000); } // bit 1 ↔ r < 0.5: andere Karten behalten ihre Variante
  // Bäume (Laubbaum, Tanne, Palme): wenn sie zerstört werden, kippen sie zur Seite um
  const TREES = new Set(['tree', 'pine', 'palm', 'deadtree']), TREE_FALL = 0.35, TREE_LEN = 38, TREE_DMG = 0.2, TREE_STUN = 0.5;
  const PARA_DUR = 10, PARA_SLOW = 0.7, PARA_CD = 1.3, POP_MUL = 0.5, POP_R = 30; // Lähmung 10 s; Projektilschild platzt mit 50 % Schaden
  // Stufe aus dem stärksten Angriff der echten Karte
  // ---- Signatur-Attacken nach Aussehen (2 je Typ) ----
  // Passt das Pokémon zu einer Aussehen-Liste und der Kartentyp zur Attacke, ersetzt sie die Stufen-Attacke.
  // Stärke bleibt an den Kartenschaden gebunden (mult), schwere Attacken laden länger (cdMul).
  // leap: Angreifer springt aufs Ziel · Optik angelehnt an Pixel-Effektpakete (Slashes, Impacts, Staub) von itch.io
  const SIG = {
    fireMane: { k: 'fire', n: 'Flammenmähne', arch: 'dashline', range: 70, len: 72, w: 12, delay: 0.35, mult: 0.95, knock: 16, vis: 'fireDash' },
    blaze: { k: 'fire', n: 'Lodern', arch: 'blaze', range: 200, delay: 0.5, burst: 2.2, from: 'self', r: 22, vis: 'blazeBig', cdMul: 2.72, cdAdd: 1, noRays: true, shake: 0.4, flash: true }, // v154: keine Lichtstreifen über die Arena, +1 s Abklingzeit, Flamme an jedem Gegner · v133: verbrennt alle Gegner; schon Verbrannte erleiden 250 % und verlieren die Verbrennung (Auslodern)
    phoenix: { k: 'fire', n: 'Phönixsturz', arch: 'aoe', range: 100, r: 26, delay: 0.9, mult: 1.1, knock: 22, from: 'sky', fall: 'phoenix', vis: 'boom', shake: 0.3, cdMul: 1.25 },
    // v304: 3 Wasserbälle nacheinander, vor jedem 0,5 s aufladen; jeder platzt am ersten Gegner oder Gegenstand (touch: Größe des Balls = 66 % vom Spukball)
    hydroCannon: { k: 'water', n: 'Hydrokanone', arch: 'sphere', salvo: 3, water: true, touch: 10, range: 200, r: 10.9, delay: 0.5, speed: 170, mult: 0.75, flat: true, knock: 12, vis: 'waterPop', shake: 0.12, cdFix: 5 },
    tentacle: { k: 'water', n: 'Tentakelgriff', arch: 'aoe', range: 90, r: 22, delay: 0.6, mult: 0.9, knock: 0, root: 1.2, from: 'ground', vis: 'tentacles' },
    bloom: { k: 'grass', n: 'Riesenblüte', arch: 'aoe', self: true, r: 34, delay: 0.5, mult: 0.85, knock: 14, heal: 0.1, from: 'self', vis: 'bloom' },
    woodHammer: { k: 'grass', n: 'Holzhammer', arch: 'aoe', range: 50, r: 26, delay: 1.0, mult: 1.35, knock: 26, from: 'sky', fall: 'log', vis: 'quake', shake: 0.35, cdMul: 1.6 },
    magnet: { k: 'electric', n: 'Magnetfeld', arch: 'zone', range: 100, r: 26, dur: 2.08, tick: 0.4, mult: 0.99, pull: 26, from: 'proj', delay: 0.4, vis: 'zMagnet', cdUp: 1.1 }, // v94: Abklingzeit +10 %, Dauer −20 %, Schaden +10 %
    thunderFang: { k: 'electric', n: 'Donnerzahn', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 14, vis: 'fangs' },
    psyHammer: { k: 'psychic', n: 'Psychohammer', arch: 'aoe', self: true, r: 42, delay: 1.15, mult: 1.75, knock: 34, from: 'self', vis: 'psyHammer', cdMul: 2.3, shake: 0.35, flash: true },
    dreamMist: { k: 'psychic', n: 'Traumnebel', arch: 'zone', range: 100, r: 24, dur: 2.5, tick: 0.5, mult: 0.8, root: true, from: 'rune', delay: 0.5, vis: 'zDream' },
    spinKick: { k: 'fighting', n: 'Wirbeltritt', arch: 'aoe', self: true, r: 30, delay: 0.4, mult: 0.95, knock: 26, from: 'self', vis: 'spinKick' },
    pillar: { k: 'fighting', n: 'Pfeilerschlag', arch: 'aoe', range: 45, r: 28, delay: 1.0, mult: 1.4, knock: 28, from: 'sky', fall: 'pillar', vis: 'quake', shake: 0.4, cdMul: 1.7, column: true }, // v125: lässt eine Säule stehen, die wie ein Baum umkippt
    // v188: Aurasphäre (Lucario): 1 s aufladen, dann fliegt eine blaue Kugel geradeaus durch die Arena und platzt am ersten Gegner oder Gegenstand; volle 200 % für alle im Umkreis
    auraSphere: { k: 'fighting', n: 'Aurasphäre', arch: 'sphere', range: 150, r: 26, delay: 1.0, speed: 170, mult: 2.0, flat: true, knock: 14, vis: 'aura', shake: 0.2, cdFix: 3 },
    // v275: Magnetsalve: steht 4 s still, zieht gegnerische Geschosse, Kugeln, Strahlen und Ketten im Radius auf sich (−40 % Schaden, keine Zustände) und schleudert dann eine Kugel zurück.
    // Kugel und Explosion wachsen in 10 Stufen je 10 % der max. KP, die in der Zeit verloren gingen (ball: Radius, boom: Explosionsradius, je kleinste und größte Stufe)
    magSalve: { k: 'metal', n: 'Magnetsalve', arch: 'magsalve', range: 110, hold: 4, field: 0.33, cut: 0.4, ball: [7.7, 25], boom: [20, 65], speed: 150, mult: 0.8, flat: true, knock: 16, vis: 'magBoom', shake: 0.3, cdFix: 10 },
    // v275: Spiegelblase: 3 s lang prallen gegnerische Geschosse, Kugeln und Strahlen im echten Winkel ab und gehören dann dir; am Ende platzt sie
    mirrorBubble: { k: 'psychic', n: 'Spiegelblase', arch: 'mirror', range: 110, dur: 3, rad: 28, bounce: 0.75, mult: 0.6, knock: 8, cdFix: 8 },
    // v276: Konter: 3,5 s aufladen (halbes Lauftempo), dann Schlag vor sich: 50 % + alle KP, die in der Zeit verloren gingen
    counter: { k: 'fighting', n: 'Konter', arch: 'cone', range: 40, len: 48, ang: 0.75, wind: 3.5, windSlow: 0.5, mult: 0.5, knock: 24, vis: 'counterHit', shake: 0.3, cdFix: 6.5 },
    // v275: Verhöhner: alle Gegner im Radius 40 greifen 3 s lang nur dich an und bekommen 2 Gift; du bist solange viel schneller und weichst oft aus
    taunt: { k: 'dark', n: 'Verhöhner', arch: 'taunt', self: true, r: 36.4, dur: 3, swift: 2.5, evadeP: 0.33, poison: 2, typeP: 0, cdFix: 5 },
    // v283: Bärenfalle, nur Flunschlik (alle Kartentypen): Falle, 10 % Chance auf 50 % der max. KP (bigP, big); mawP: ganz selten verschlingt ein riesiges Maul das Ziel (steht auf Wunsch in keiner Beschreibung)
    bearTrap: { k: 'electric', n: 'Bärenfalle', arch: 'trap', range: 40, r: 14, dur: 12, mult: 0.8, stunFor: 2, trapCdBack: 0.5, bigP: 0.1, big: 0.5, mawP: 0.01, from: 'proj', vis: 'zBear', cdFix: 6.2 },
    crows: { k: 'dark', n: 'Krähenschwarm', arch: 'multi', range: 100, r: 18, cnt: 14, sr: 12, gap: 0.09, fall: 0.45, delay: 0.3, mult: 0.4, knock: 6, drop: 'crow', vis: 'crowPeck', flock: true, cdUp: 2 }, // v131: doppelt so lange (14 Krähen), doppelte Abklingzeit, Schwarm kreist über dem Feld
    illusion: { k: 'dark', n: 'Trugbild', arch: 'dashline', range: 80, len: 80, w: 10, delay: 0.3, mult: 1.0, knock: 12, vis: 'phantomDash', evade: 0.5, evadeP: 0.5 }, // v122: bis 0,5 s nach dem Einsatz 50 % Ausweichen
    kingBlade: { k: 'metal', n: 'Königsklinge', arch: 'melee', range: 20, mult: 1.8, knock: 0, stun: 1, vis: 'bigSlash', cdMul: 1.2 }, // v109: RW 20, 180 %, kein Rückstoß, betäubt 1 s
    ram: { k: 'metal', n: 'Rammbock', arch: 'dashline', range: 75, len: 75, w: 18, delay: 0.45, hpDmg: 50, knock: 30, vis: 'ramDash', shake: 0.25, cdMul: 1.15, cdAdd: 1 }, // v288: Schaden = eigene aktuelle KP, mindestens hpDmg (Elite: ein Viertel der KP, sie haben vierfache)
    tailSweep: { k: 'dragon', n: 'Drachenschweif', arch: 'aoe', self: true, r: 36, delay: 0.55, mult: 1.05, knock: 39, from: 'self', vis: 'tailSweep' }, // v124: Rückstoß +30 %
    skyDive: { k: 'dragon', n: 'Himmelssturz', arch: 'aoe', range: 999, r: 31.8, chargeT: 2, hover: true, delay: 0.45, mult: 2.2, knock: 26, from: 'sky', fall: 'dragonDive', vis: 'boom', shake: 0.35, cdFix: 6.5, recoil: 0.1 }, // v290: schwebt 2 s beim Aufladen, zielt dann und stürzt; ganze Arena · // v103: 200 % Schaden, kostet dich 10 % deiner max. KP; v104: Abklingzeit +1 s
    bellyFlop: { k: 'normal', n: 'Bauchplatscher', arch: 'aoe', range: 70, r: 30, delay: 1.5, mult: 1.5, knock: 24, from: 'leap', leap: true, vis: 'quake', shake: 0.3, cdFix: 4.5 }, // v190: Abklingzeit 4,5 s bei Rückzug 2 · v110: Ausholen 1,5 s, 150 %
    featherGale: { k: 'normal', n: 'Orkanfedern', arch: 'zone', range: 100, r: 24, dur: 2.4, tick: 0.4, mult: 1.2, pull: -22, from: 'proj', delay: 0.4, vis: 'zFeathers' },
    ribbons: { k: 'fairy', n: 'Schleifenband', arch: 'zone', self: true, attach: true, lash: true, r: 36.4, dur: 3, tick: 0.4, perTick: true, mult: 0.4, delay: 0.25, from: 'self', vis: 'zRibbons', cdFix: 6 },
    // v177: Lücken geschlossen: Käfer, Gift, Geister, Feen (Psycho) und Beißer/Kratzer hatten keine Attacke, die zu ihrem Körper passt
    bugBite: { k: 'grass', n: 'Käferbiss', arch: 'melee', range: 34, dash: true, mult: 1.0, knock: 0, vis: 'jaws' },
    webShot: { k: 'grass', n: 'Fadenschuss', arch: 'zone', range: 95, r: 22, dur: 2.6, tick: 0.5, mult: 0.85, root: true, from: 'proj', vis: 'zWeb' },
    scaleWind: { k: 'grass', n: 'Silberhauch', arch: 'zone', range: 90, r: 24, dur: 2.6, tick: 0.45, mult: 1.25, pull: -18, from: 'proj', delay: 0.35, vis: 'zScales' },
    hornRush: { k: 'grass', n: 'Vielender', arch: 'dashline', range: 72, len: 76, w: 13, delay: 0.4, mult: 1.1, knock: 0, drag: true, vis: 'dashLine', shake: 0.2, cdMul: 1.1, cdAdd: 1 }, // v179: zieht Getroffene bis ans Ende mit (statt Rückstoß), +1 s Abklingzeit
    xScissor: { k: 'grass', n: 'Kreuzschere', arch: 'melee', range: 36, mult: 1.2, dbl: 0.1, knock: 10, vis: 'bigSlash' },
    // v220: Giftklumpen fliegt langsam im Bogen (70 px/s), platzt am Aufprallort: 90 %, vergiftet immer; hinterlässt 2,5 s eine Lache, die Gegner darin jede Sekunde um 1 Gift stärker vergiftet
    sludge: { k: 'dark', n: 'Matschbombe', arch: 'aoe', range: 95, r: 22, delay: 0.6, lob: 70, mult: 0.9, poisonAll: true, slowFor: 2.5, typeP: 0, puddle: 2.5, from: 'proj', vis: 'sludge', cdFix: 4.5 },
    venomFang: { k: 'dark', n: 'Giftzahn', arch: 'melee', range: 34, dash: true, mult: 1.1, knock: 8, vis: 'jaws' },
    // v215: pulsierende Geisterkugel, fliegt wie Aurasphäre geradeaus, platzt aber nicht: durch Gegner und Hindernisse hindurch bis aus der Arena; jeder Gegner wird einmal getroffen, 130 %, 1,5 s betäubt
    // v221: Urteilskraft (nur Arceus, immer als zweite Attacke, Typ = Kartentyp, deshalb ohne k): ein goldweißes Licht steigt in den Himmel, danach fallen 10 s lang 15 bis 25 (je Einsatz zufällig) Lichter auf zufällige Stellen der ganzen Arena. Startet mit voller Abklingzeit (12 s)
    judgment: { n: 'Urteilskraft', arch: 'judgment', range: 999, sr: 30, delay: 1.1, cnt: 20, vary: 5, dur: 10, fall: 0.6, mult: 0.33, healHit: 0.02, flat: true, charge: true, ult: true, vis: 'judgeHit', cdFix: 15, cdAbs: true },
    // v216: Traumfresser (Darkrai): versinkt 1,5 s als Schatten im Boden (nicht angreifbar), ein kleiner Schatten erscheint hinter dem Ziel, trifft und versinkt wieder; heilt um die Hälfte des Schadens
    dreamEater: { k: 'dark', n: 'Traumfresser', arch: 'dream', range: 100, delay: 0.8, vanish: 1.5, mult: 1.6, drain: 0.5, vis: 'claws', cdFix: 5 },
    shadowBall: { k: 'psychic', n: 'Spukball', arch: 'sphere', pierce: true, range: 110, r: 14, delay: 0.6, speed: 120, mult: 1.3, stun: 1.5, vis: 'darkPulse', cdAdd: 0.5 },
    moonForce: { k: 'psychic', n: 'Mondgewalt', arch: 'aoe', range: 105, r: 24, delay: 0.7, mult: 1.2, knock: 0, cdAdd: 0.7, from: 'sky', fall: 'moon', vis: 'moonbeam' },
    jawWater: { k: 'water', n: 'Kiemenbiss', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 12, vis: 'jaws' },
    crab: { k: 'water', n: 'Krabbhammer', arch: 'melee', range: 34, mult: 1.35, knock: 24, vis: 'punch', shake: 0.25 },
    hyperFang: { k: 'normal', n: 'Hyperzahn', arch: 'melee', range: 34, dash: true, mult: 1.0, knock: 12, vis: 'jaws' },
    bugBuzz: { k: 'grass', n: 'Käfergebrumm', arch: 'aoe', self: true, r: 34, delay: 0.35, mult: 0.85, cdPlus: 0.5, knock: 10, from: 'self', vis: 'sound' },
    uTurn: { k: 'grass', n: 'Kehrtwende', arch: 'melee', range: 36, dash: true, rush: 0.18, back: 0.26, mult: 0.95, knock: 10, vis: 'punch' }, // v219: rast auf ein Ziel zu (0,18 s), trifft und fliegt sofort im Bogen an die alte Stelle zurück (0,26 s)
    leafBlade: { k: 'grass', n: 'Laubklinge', arch: 'melee', range: 36, dash: true, mult: 0.95, dbl: 0.3, knock: 10, vis: 'bigSlash' }, // v179: 95 % (vorher 115 %), 30 % Chance auf doppelten Schaden
    psyBlade: { k: 'psychic', n: 'Psychoklinge', arch: 'melee', range: 36, dash: true, mult: 1.15, dbl: 0.1, knock: 10, vis: 'bigSlash' },
    crunch: { k: 'dark', n: 'Knirscher', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 0, vis: 'jaws' },
    razorShell: { k: 'water', n: 'Kalkklinge', arch: 'melee', range: 36, dash: true, mult: 1.15, knock: 10, vis: 'bigSlash' },
    firePunch: { k: 'fire', n: 'Feuerschlag', arch: 'melee', range: 32, dash: true, mult: 1.0, knock: 20, vis: 'punch', shake: 0.15 },
    blazeKick: { k: 'fire', n: 'Feuerfeger', arch: 'aoe', self: true, r: 30, delay: 0.35, mult: 1.1, knock: 22, typeP: 1, from: 'self', vis: 'spinKick' }, // v178: verbrennt immer, 110 % (vorher 95 %)
    iceFang: { k: 'ice', n: 'Eiszahn', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 10, vis: 'jaws' },
    steelWing: { k: 'metal', n: 'Stahlflügel', arch: 'dashline', range: 75, len: 78, w: 13, delay: 0.35, mult: 1.0, knock: 16, vis: 'ramDash' },
    steelBite: { k: 'metal', n: 'Stahlbiss', arch: 'melee', range: 34, dash: true, mult: 1.15, knock: 12, vis: 'jaws' },
    furySwipes: { k: 'normal', n: 'Kratzfurie', arch: 'melee', range: 34, claw: [3, 5], mult: 0.3, knock: 8, vis: 'triSlash' },
    sugarRain: { k: 'fairy', n: 'Zuckerregen', arch: 'multi', range: 95, r: 18, cnt: 6, sr: 12, gap: 0.1, fall: 0.35, delay: 0.3, mult: 0.42, knock: 4, heal: 0.06, drop: 'candy', vis: 'glitter' }
  };
  // Gift-Pokémon gibt es als Finsternis-, Psycho- und Pflanzen-Karten: gleiche Attacke, Typ der Karte
  for (const [suf, k] of [['P', 'psychic'], ['G', 'grass']]) for (const id of ['sludge', 'venomFang']) SIG[id + suf] = { ...SIG[id], k };
  delete SIG.sludgeP.typeP; delete SIG.sludgeG.typeP; // Psycho und Pflanze behalten zusätzlich ihren Typ-Effekt
  SIG.auraSphereM = { ...SIG.auraSphere, k: 'metal' }; // Lucario gibt es auch als Metall-Karte
  SIG.bearTrapF = { ...SIG.bearTrap, k: 'fighting' }; SIG.bearTrapM = { ...SIG.bearTrap, k: 'metal' }; // Flunschlik gibt es als Elektro-, Kampf- und Metall-Karte
  for (const id in SIG) SIG[id].sig = true;
  // Flächeneffekte 10 % größer (v94): Radius von Flächen, Zonen, Fallen, Einschlägen, Schlusseinschlag, Lavasee und Lavabomben-Streuung
  const AREA_MUL = 1.1, areaUp = d => { if (!d) return; for (const f of ['r', 'sr', 'lr', 'spread']) if (typeof d[f] === 'number') d[f] = Math.round(d[f] * AREA_MUL * 10) / 10; if (d.final) areaUp(d.final); };
  for (const k in ATTACKS) ATTACKS[k].forEach(areaUp);
  for (const k in VAR) VAR[k].forEach(areaUp);
  // v128: alle Fallen betäuben 2 s, +2 s Abklingzeit, jede ausgelöste Falle verkürzt die Abklingzeit um 0,5 s; Glutfalle verbrennt immer
  for (const list of Object.values(VAR)) for (const d of list) if (d && d.arch === 'trap') { d.stunFor = 2; d.cdAdd = (d.cdAdd || 0) + 2; d.trapCdBack = 0.5; if (d.n === 'Glutfalle') d.burnAlways = true; }
  // v146: starke Signatur-Attacken bekommen die große Inszenierung wie Stufe-5-Attacken
  for (const id of ['blaze', 'psyHammer']) if (SIG[id]) SIG[id].ult = true; // v152: nur noch die zwei mit rund 8 s Abklingzeit bekommen die große Inszenierung
  // v114: Hammer-Attacken lähmen 2 s, dafür +1 s Abklingzeit
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/hammer/i.test(d && d.n || '')) {
    d.paraFix = 2; d.cdAdd = (d.cdAdd || 0) + 1;
    // v218: Radius +20 % (Krabbhammer: Reichweite), Rückstoß +30 %, 0,5 s länger ausholen
    if (d.r) d.r = Math.round(d.r * 12) / 10; else d.range = Math.round(d.range * 1.2);
    d.knock = Math.round(d.knock * 13) / 10; if (d.arch === 'melee') d.windup = 0.5; else d.delay = Math.round((d.delay + 0.5) * 100) / 100;
  }
  // v217: Klingen-Attacken: 25 % Chance auf Volltreffer (statt doppeltem Schaden), einmal je Einsatz gewürfelt: +50 % Schaden, Abklingzeit der Attacke −1 s, sobald sie trifft
  const VT = { p: 0.25, dmg: 1.5, cd: 1 };
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/klinge/i.test(d && d.n || '')) { delete d.dbl; d.full = VT.p; }
  // v181: Schlag-Attacken lösen den Typ-Effekt doppelt so oft aus (40 % statt 20 %): Feuerschlag, dazu Blitzfäuste (typeP oben) (der Kampf-Effekt wirkt immer, keine Chance)
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/schlag$/i.test(d && d.n || '') && d.k !== 'fighting' && !ATTACKS.fighting.includes(d)) d.typeP = 0.4;
  // v184: Typ-Effekt Kampf: Rückstoß aller Kampf-Attacken 30 % stärker (vorher 20 % Chance auf 60 % mehr Schaden)
  for (const d of [...ATTACKS.fighting, ...VAR.fighting, ...Object.values(SIG).filter(d => d.k === 'fighting')]) if (d.knock > 0) d.knock = Math.round(d.knock * 13) / 10;
  // v187: bleibende Eis-Zonen (Pulverschnee, Schneegestöber, Schneesturm, Blizzard) halten 10 % länger
  for (const d of [...ATTACKS.ice, ...VAR.ice]) if (d.arch === 'zone' && !d.attach) d.dur = Math.round(d.dur * 110) / 100;
  // v194: alle Elektro-Attacken +10 % Abklingzeit (cdAll: auf die ganze Abklingzeit)
  for (const d of [...ATTACKS.electric, ...VAR.electric, ...Object.values(SIG).filter(d => d.k === 'electric')]) d.cdAll = 1.1;
  // v241: Fallen lösen genau einmal aus (frühestens TRAP_ARM s nach dem Platzieren), liegen 12 s, beliebig viele je Pokémon; Schaden +50 %, Abklingzeit +30 %, geringe Reichweite
  const TRAP_ARM = 1, TRAP_RANGE = 40;
  for (const list of Object.values(VAR)) for (const d of list) if (d && d.arch === 'trap') { d.dur = 12; d.mult = Math.round(d.mult * 1500) / 1000; d.cdAll = Math.round((d.cdAll || 1) * 1300) / 1000; d.range = TRAP_RANGE; }
  // v266: Strahl-Attacken (Blubb-, Solar-, Psy-, Hyper-, Stahlstrahl) und Hydropumpe laden vorher 0,5 s sichtbar auf; gezielt wird erst danach
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (d && (/strahl$/i.test(d.n || '') || ['Hydropumpe', 'Flammenwurf', 'Eisspeer', 'Drachenodem', 'Blitzkanone'].includes(d.n))) d.chargeT = d.chargeT || 0.5; // v267: auch Flammenwurf, Eisspeer, Drachenodem, Blitzkanone
  // v180: alle Biss-Attacken lähmen 0,75 s (Käferbiss, Giftzahn, Knirscher, Kiemenbiss, Hyperzahn, Eiszahn, Stahlbiss, Donnerzahn)
  for (const d of Object.values(SIG)) if (d.vis === 'jaws' || d.vis === 'fangs') { d.paraFix = 0.75; d.mult = Math.round(d.mult * 900) / 1000; d.cdAdd = (d.cdAdd || 0) - 0.5; } // v223: −10 % Schaden, −0,5 s Abklingzeit
  // v95: Attacken mit „Schild“ im Namen: +20 % Schaden, dafür 0,5 s mehr Abklingzeit
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (SCHILD(d)) { d.mult = Math.round((d.mult == null ? 1 : d.mult) * 1.2 * 1000) / 1000; d.cdAdd = 0.5; }
  Object.values(SIG).forEach(areaUp);
  // v229: Attacken mit „Welle“ im Namen (Hitzewelle, Gedankenwelle, Schallwelle, Donnerwelle): Schaden und Radius +15 % (Donnerwelle ist ein Geschoss ohne Radius)
  for (const list of [...Object.values(ATTACKS), ...Object.values(VAR), Object.values(SIG)]) for (const d of list) if (/welle/i.test(d && d.n || '')) { d.mult = Math.round((d.mult == null ? 1 : d.mult) * 1150) / 1000; if (d.r) d.r = Math.round(d.r * 11.5) / 10; }
  // Aussehen → Signatur-Attacke (englische Namen; eine Art kann mehrere haben, es zählt die zum Kartentyp passende)
  const LOOKS = {
    auraSphere: 'lucario',
    auraSphereM: 'lucario',
    bearTrap: 'stunfisk',
    bearTrapF: 'stunfisk',
    bearTrapM: 'stunfisk',
    dreamEater: 'darkrai',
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
    illusion: 'zorua zoroark purrloin liepard sneasel weavile meowth persian nickit thievul',
    magSalve: 'magnemite magneton magnezone nosepass probopass beldum metang metagross klink klang klinklang',
    mirrorBubble: 'wobbuffet wynaut espeon natu xatu',
    kingBlade: 'honedge doublade aegislash pawniard bisharp kingambit scizor escavalier cobalion zacian',
    ram: 'aron lairon aggron steelix shieldon bastiodon cufant copperajah probopass forretress beldum metang metagross registeel',
    tailSweep: 'dratini dragonair rayquaza axew fraxure haxorus gible gabite garchomp trapinch vibrava flygon goomy sliggoo goodra dragalge dracozolt dracovish',
    skyDive: 'dragonite bagon salamence noibat noivern swablu altaria latias latios hydreigon druddigon reshiram zekrom charizard',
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
  // ---- Die zwei Attacken, die am besten zu einem Pokémon passen (fit.js) ----
  // Im Free for all hat es beide (duo), in Cardlocke wird je Run eine davon ausgelost (pick).
  // Name → Art wie in fit.js: ohne Mega, Formen, Zweitnamen von Tag-Teams …; Regionalformen bleiben
  function fitKey(name) {
    return speciesKey(name).split(' & ')[0].replace(/^(m|primal|black|white|dusk mane|dawn wings|ultra|origin forme|rapid strike|single strike|special delivery|shadow rider|ice rider|surfing|flying|cool|ash|detective|mow|fan|heat|frost|wash|\w+ mask)\s+/, '')
      .replace(/^(unown|deoxys|castform|burmy|wormadam|shellos|gastrodon)\s.*$/, '$1').replace(/(\s+(on the ball|fb|e4|gl?|c|x|y|☆|★|◇|δ))+$/, '').replace(/’/g, "'").replace(/\s+(?=[♀♂])/g, '').trim();
  }
  const FIT_TIER = 1.1, FIT_WORD = 2.5, SOFT = d => !!(d.arch === 'trap' || d.allyHeal || d.teamHeal || d.cleanse || d.bubble);
  // Alle passenden Attacken einer Karte, beste zuerst. lo: Mindeststufe (Lernen, Animatic: alle Stufen darüber), solo: ohne Team (Heilung für andere zählt nicht)
  function fitList(c, k, o = {}) {
    const own = tierOf(effDmg(c)), key = fitKey(c.en || c.name), base = key.replace(/^(alolan|galarian|hisuian|paldean)\s+/, ''), row = (FIT.DATA[key] || {})[k] || (FIT.DATA[base] || {})[k];
    const looks = LOOK.get(key) || LOOK.get(base) || [], words = ((c.atkEn || '') + ' | ' + (c.atk || '')).toLowerCase().replace(/-/g, ' '), id0 = String(c.cid || c.id || key), out = [];
    (FIT.IDS[k] || []).forEach((id, i) => {
      const m = /^([svx])([1-5])$/.exec(id), ch = row ? row[i] : m ? (m[1] === 's' ? '4' : m[1] === 'v' ? '3' : '1') : looks.includes(id) ? '9' : '-';
      if (ch === '-') return;
      const tier = m ? +m[2] : Math.max(own, o.lo || 1), v = m ? 'svx'.indexOf(m[1]) : id, d = atk(k, tier, v), diff = Math.abs(tier - own), top = ch === '9'; // Paradeattacke darf 2 Stufen abweichen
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
  const onlyMove = (pair, pick) => { const i = pick === 1 ? 1 : 0, d = atk(pair[i].k, pair[i].tier, pair[i].v), bear = pair.find(m => /^bearTrap/.test(m.v)); if (bear) return bear; return pair[d && d.arch === 'mirror' ? 1 - i : i]; }; // Flunschlik hat immer seine Bärenfalle
  const kindOf = c => { const k = TYPE_KEY[c.type] || 'normal'; return k === 'water' && isIce(c.en || c.name) ? 'ice' : k; }; // Attackentyp einer Karte
  const tierOf = dmg => dmg >= 180 ? 5 : dmg >= 120 ? 4 : dmg >= 70 ? 3 : dmg >= 30 ? 2 : 1;
  // Stärkere Angriffe brauchen etwas länger, schnelle Pokémon (wenig Rückzug) weniger
  const CD_EXTRA = [0, 0, 0.05, 0.12, 0.22];

  function cdFor(base, def, retreat) {
    if (def.cdAbs) return def.cdFix; // Urteilskraft: immer genau 15 s, egal welcher Rückzug
    if (def.cdFix) return def.cdFix * (2.1 + 0.35 * Math.max(0, Math.min(4, retreat || 0))) / 2.8; // v192: genannter Wert gilt bei Rückzug 2, mehr oder weniger Rückzug verschiebt ihn wie bei allen Attacken
    let cd = base * (1 + CD_EXTRA[def.tier - 1] * (0.7 + 0.15 * Math.max(0, Math.min(4, retreat || 0))));
    return (cd * (def.cdMul || (def.tier >= 4 ? 1.1 : 1)) * (def.cdUp || 1) + (def.cdAdd || 0)) * (def.cdAll || 1); // cdAdd: feste Sekunden obendrauf; mächtige Angriffe laden länger; cdUp: zusätzlicher Aufschlag einzelner Attacken
  }
  // Auslöse-Distanz: Flächen um sich selbst = Radius, Sprungangriffe = Sprungweite, sonst Reichweite
  const trigOf = (d, k) => d.dash ? 80 : d.self && d.arch !== 'trap' ? d.r * 0.8 : (d.range || RANGE[k] || 60);
  // Typ-Effekt: kurz, ohne Erklärung der Zustände (gleich für alle Attacken eines Typs)
  const TYPE_FX = { fire: '20 % je Treffer: verbrennt', water: '20 % je Treffer: verlangsamt', ice: '20 % je Treffer: verlangsamt, friert oft kurz ein',
    grass: '20 % je Treffer: heilt dich um 25 % des Schadens', electric: '20 % je Treffer: lähmt', psychic: '20 % je Treffer: verwirrt',
    dark: '20 % je Treffer: vergiftet', metal: '20 % je Treffer: Schild für dich (−30 % Schaden)', fairy: '20 % je Treffer: heilt dich um 8 % deiner max. KP', normal: 'Farblos-Pokémon: +10 % Schaden', fighting: 'Kampf: Rückstoß 30 % stärker' };
  const pct = x => Math.round(x * 100) + ' %';
  const MAG_STEP = (dmg, max) => Math.max(0, Math.min(9, Math.floor(dmg / max * 10 + 1e-6))); // Magnetsalve: Größenstufe 0–9 (je 10 % der max. KP)
  const BLADE_SPIN = 5, bladeAng = (t, i, n) => t * BLADE_SPIN + i * Math.PI * 2 / n; // Klingenwirbel: Winkel der Klinge i (Treffer und Bild gleich)
  const ANIMATIC_CD = 0.7; // Animatic-Karten: 30 % kürzere Abklingzeit
  const TYPE_P = 0.2; // Chance, dass der Typ-Effekt bei einem Treffer eintritt
  // Wow-Ebene: welche Attacken die große Inszenierung bekommen (Stufe 5, Seelenketten, Lodern, Psychohammer)
  const CALM = new Set(['Drachenzorn']); // Stufe 5, aber schwach und alle 2,5–3 s: ohne große Inszenierung
  const isUlt = d => !!d && (d.ult || (d.tier >= 5 && !d.sig && !CALM.has(d.n)) || d.arch === 'soulChain'); // Effekte über die ganze Arena nur für diese Attacken
  // Lesbare Effekte einer Attacke: kurze Zeilen, einheitlich (Form, Schaden, Wirkung auf Gegner, Wirkung auf dich/Team, Typ-Effekt).
  // Abklingzeit steht nicht hier, sondern als Zahl (inkl. aller Aufschläge) neben der Attacke.
  const num = x => String(x).replace('.', ',');
  function describe(d) {
    if (!d) return [];
    if (d.metronome) return ['Metronom: jedes Mal eine zufällige Attacke irgendeines Typs und jeder Stufe', ...(d.rgb ? ['RGB-Mew: 30 % kürzere Abklingzeit'] : [])];
    const out = [], m = d.mult == null ? 1 : d.mult;
    const shape = {
      melee: d.back ? 'Rast auf ein Ziel zu, trifft und fliegt sofort durch die Luft zurück' : d.blink ? 'Taucht hinter dem Ziel auf und schlägt zu' : d.dash ? 'Stürmt aufs Ziel zu, dann Nahkampf' : 'Nahkampf gegen ein Ziel',
      proj: d.volley ? d.volley + ' Geschosse nacheinander auf ein Ziel' : d.twin ? '2 Geschosse: aufs Ziel und den nächsten Gegner, treffen immer' : 'Geschoss auf ein Ziel',
      cone: d.wind ? 'Holt ' + num(d.wind) + ' s lang aus (dabei ' + pct(1 - d.windSlow) + ' langsamer), dann Schlag vor dir: trifft alle Gegner darin' : 'Kurzer Kegel vor dir: trifft alle Gegner darin',
      beam: 'Strahl: trifft alle Gegner in einer Linie',
      aoe: d.self ? 'Fläche um dich' : d.leap ? 'Sprung auf die Gegner, Fläche beim Aufprall' : 'Fläche um das Ziel',
      multi: (d.cnt || 1) + ' Einschläge in einer Fläche' + (d.drift ? ', die langsam weiterzieht' : '') + (d.final ? ', dazu ein großer Schlusseinschlag' : ''),
      zone: d.lash ? 'Zwei lange Bänder schlagen ' + num(d.dur) + ' s lang alle ' + num(d.tick) + ' s auf alle Gegner in der Nähe ein' : d.blades ? d.blades + ' Klingen wirbeln um dich und treffen nahe Gegner' : d.armor ? 'Eiszapfen kreisen ' + num(d.dur || 0) + ' s um dich und treffen sehr nahe Gegner' : d.wander && !d.swarm ? 'Großer Wirbel wandert ' + num(d.dur || 0) + ' s langsam über die Karte' : d.swarm ? d.swarm + ' Feuerwirbel wandern ' + num(d.dur || 0) + ' s über die Karte' : d.storm ? 'Gewitterwolke für ' + num(d.dur || 0) + ' s: Blitze schlagen verteilt ein' : 'Bleibende Fläche für ' + num(d.dur || 0) + ' s',
      chain: 'Springt auf bis zu ' + (d.cnt || 1) + ' Gegner über',
      dashline: 'Rast in einer Linie durch alle Gegner',
      blaze: 'Verbrennt alle Gegner. Wer schon brennt, lodert aus: ' + pct(d.burst || 2.5) + ' Schaden, die Verbrennung endet',
      soulChain: 'Ketten reißen die Karte des Ziels ' + num(d.split || 1) + ' s in zwei Hälften (es kann nichts tun)',
      judgment: 'Schießt ein Licht in den Himmel. ' + num(d.dur || 10) + ' s lang fallen dann ' + (d.cnt - d.vary) + ' bis ' + (d.cnt + d.vary) + ' Lichter auf zufällige Stellen der ganzen Arena',
      dream: 'Versinkt ' + num(d.vanish || 1.5) + ' s als Schatten im Boden und ist so lange nicht angreifbar. Ein kleiner Schatten erscheint hinter dem Ziel und greift an',
      trap: 'Falle ' + (d.self ? 'unter dir ' : '') + 'für ' + num(d.dur || 0) + ' s: löst einmal aus, sobald ein Gegner darauf tritt (frühestens nach ' + num(TRAP_ARM) + ' s)',
      sphere: d.spear ? 'Schießt einen Eisspeer in eine Richtung. Er fliegt immer ' + pct(d.fly) + ' des Arenadurchmessers weit und trifft jeden Gegner auf seinem Weg' : d.pierce ? 'Lädt ' + num(d.delay || 1) + ' s auf, dann fliegt eine pulsierende Kugel quer durch die Arena. Sie platzt nicht und trifft jeden Gegner auf ihrem Weg' : d.salvo ? 'Schießt ' + d.salvo + ' Wasserbälle quer durch die Arena und lädt vor jedem ' + num(d.delay) + ' s auf. Ein Ball platzt am ersten Gegner oder Gegenstand und trifft alle direkt daneben' : 'Lädt ' + num(d.delay || 1) + ' s auf, dann fliegt eine Kugel quer durch die Arena. Sie platzt am ersten Gegner oder Gegenstand und trifft alle in der Nähe',
      magsalve: 'Steht ' + num(d.hold || 4) + ' s still und lenkt gegnerische Geschosse, Kugeln, Strahlen und Ketten in der Nähe auf sich. Schleudert dann eine Magnetkugel auf den Angreifer, der am meisten Schaden gemacht hat',
      mirror: 'Blase für ' + num(d.dur) + ' s: gegnerische Geschosse, Kugeln und Strahlen prallen ab und treffen deine Gegner. Nahkampf und Flächen gehen durch',
      taunt: 'Provoziert alle Gegner in der Nähe: sie greifen ' + num(d.dur) + ' s lang nur dich an',
      volcano: 'Vulkan: schleudert ' + (d.cnt - d.vary) + ' bis ' + (d.cnt + d.vary) + ' Lavabomben weit weg und hinterlässt einen Lavasee'
    }[d.arch];
    if (shape) out.push(shape);
    // Schaden
    if (d.arch === 'soulChain') out.push(pct(d.pct || 0.5) + ' der max. KP des Ziels als Schaden');
    else if (d.hpDmg) out.push('Schaden in Höhe deiner aktuellen KP, mindestens ' + d.hpDmg);
    else if (d.arch !== 'blaze' && d.arch !== 'volcano' && d.arch !== 'taunt' && !d.storm) out.push(pct(m) + ' Schaden' + (d.volley ? ' je Geschoss' : d.salvo ? ' je Ball' : d.blades ? ' je Klinge, jeder Treffer verbraucht eine' : d.arch === 'zone' ? ' je Treffer' : d.arch === 'judgment' ? ' je Licht' : d.arch === 'multi' ? ' je Einschlag' : d.arch === 'chain' ? ' je Ziel' : d.claw ? ' je Hieb, trifft ' + d.claw[0] + '- bis ' + d.claw[1] + '-mal' : ''));
    if (d.arch === 'magsalve') out.push('Dazu der ganze Schaden, den du dabei erleidest. Je mehr, desto größer Kugel und Explosion (größte Stufe ab 90 % deiner max. KP)', 'Solange: ' + pct(d.cut) + ' weniger Schaden, keine Zustände, kein Rückstoß');
    if (d.wind) out.push('Dazu alle KP, die du beim Ausholen verlierst');
    if (d.arch === 'taunt') out.push('Vergiftet alle Getroffenen ' + d.poison + '-fach, sonst kein Schaden', 'Du ' + num(d.dur) + ' s lang: +' + pct(d.swift - 1) + ' Lauftempo, ' + pct(d.evadeP) + ' Chance, Treffern auszuweichen');
    if (d.arch === 'mirror') out.push('Schaden, wenn die Blase am Ende platzt', 'Abgeprallte Angriffe: ' + pct(d.bounce) + ' ihres Schadens');
    if (d.chargeT) out.push('Lädt ' + num(Math.round((d.chargeT + (d.arch === 'proj' ? 0 : d.delay || 0.3)) * 100) / 100) + ' s auf');
    if (d.hover) out.push('Du schwebst solange in der Luft (kein Rückstoß)');
    if (d.charge) out.push('Muss zu Beginn des Kampfes erst ganz aufladen');
    if (d.drain) out.push('Heilt dich um ' + pct(d.drain) + ' des angerichteten Schadens');
    if (d.charges) out.push(d.charges + ' Aufladungen: kann zweimal kurz nacheinander zuschlagen, jede Aufladung lädt einzeln nach');
    if (d.full) out.push(pct(d.full) + ' Chance auf Volltreffer: ' + pct(VT.dmg - 1) + ' mehr Schaden, Abklingzeit der Attacke −' + num(VT.cd) + ' s');
    if (d.dbl) out.push(pct(d.dbl) + ' Chance auf doppelten Schaden');
    if (d.bigP) out.push(pct(d.bigP) + ' Chance: stattdessen ' + pct(d.big) + ' der max. KP des Ziels');
    if (d.lowBonus) out.push('+' + pct(d.lowBonus) + ' Schaden gegen Ziele unter 50 % KP');
    if (d.rage) out.push('Wird mit jedem Einsatz im Kampf ' + pct(d.rage) + ' stärker');
    // Wirkung auf Gegner
    if (d.knock > 0) out.push(d.knock >= 26 ? 'Starker Rückstoß' : 'Rückstoß');
    if (d.knock < 0) out.push('Zieht Gegner heran');
    if (d.drag) out.push('Zieht getroffene Gegner mit sich');
    if (d.trDmg) out.push('Schwarzgurt-Lee: +' + pct(d.trDmg - 1) + ' Schaden, Rückstoß doppelt so weit');
    if (d.trAqua) out.push('Marinus: Größe, Reichweite, Schaden und Abklingzeit +' + pct(d.trAqua - 1));
    if (d.pull > 0) out.push('Saugt Gegner in die Mitte');
    if (d.pull < 0) out.push('Drückt Gegner weg');
    if (d.root) out.push(typeof d.root === 'number' ? 'Hält ' + num(d.root) + ' s fest' : 'Hält fest');
    if (d.slow) out.push('Verlangsamt');
    if (d.slowFor) out.push('Verlangsamt ' + num(d.slowFor) + ' s');
    if (d.stun) out.push(d.stunP ? pct(d.stunP) + ' Chance: betäubt ' + num(d.stun) + ' s' : 'Betäubt ' + num(d.stun) + ' s');
    if (d.stunFor) out.push('Betäubt ' + num(d.stunFor) + ' s');
    if (d.paraFix) out.push('Lähmt ' + num(d.paraFix) + ' s');
    if (d.para) out.push(d.para >= 1 ? 'Lähmt' : pct(d.para) + ' Chance: lähmt');
    if (d.burnAlways) out.push('Verbrennt immer');
    if (d.cdPlus) out.push('Verlängert alle Abklingzeiten der Getroffenen um ' + num(d.cdPlus) + ' s');
    if (d.poisonAll) out.push('Vergiftet immer');
    if (d.puddle) out.push('Hinterlässt ' + num(d.puddle) + ' s eine Giftlache: verlangsamt und gibt Gegnern darin jede Sekunde 1 Gift');
    if (d.floatFor) out.push('Lässt Gegner ' + num(d.floatFor) + ' s schweben');
    if (d.levitate) out.push('Lässt Gegner ' + num(d.levitate) + ' s schweben, dann Absturz');
    if (d.lift) out.push('Lässt das Ziel ' + num(d.delay) + ' s schweben, dann Aufprall mit 25 % mehr Schaden');
    if (d.abyss) out.push('Gegner unter ' + pct(d.abyss) + ' KP im Riss scheiden aus');
    if (d.stones) out.push(d.stones + ' Felsen fallen nebeneinander, jeder Gegner wird höchstens einmal getroffen');
    if (d.boulder) out.push((d.stones ? 'Felsen bleiben ' : 'Fels bleibt ') + num(d.boulder) + (d.stones ? ' s als Hindernisse liegen' : ' s als Hindernis liegen'));
    if (d.column) out.push('Lässt eine Säule stehen (umgestoßen: 20 % der max. KP und 0,5 s betäubt für alle darunter)');
    if (d.trees) out.push('Lässt ' + d.trees + ' Bäume wachsen (umgestoßen: 20 % der max. KP und 0,5 s betäubt für alle darunter)');
    // Wirkung auf dich und dein Team
    if (d.ride) out.push('Du reitest auf der Welle mit');
    if (d.haste) out.push('Danach ' + num(d.haste) + ' s doppelt so schnell');
    if (d.evade) out.push('Bis ' + num(d.evade) + ' s danach: ' + pct(d.evadeP || 0.5) + ' Chance, Treffern auszuweichen');
    if (d.recoil) out.push('Kostet dich ' + pct(d.recoil) + ' deiner max. KP');
    if (d.healHit) out.push('Jedes Licht, das mindestens ein Pokémon trifft, heilt dich um ' + pct(d.healHit) + ' deiner max. KP');
    if (d.heal) out.push('Bei Treffer: heilt dich um ' + pct(d.heal) + ' deiner max. KP');
    if (d.armor) out.push('Die nächsten ' + d.armor + ' Treffer gegen dich: −' + pct(d.armorCut || 0.3) + ' Schaden');
    if (d.blades) { out.push('Solange Klingen wirbeln: du erleidest ' + pct(d.bladeCut) + ' weniger Schaden'); out.push('Abklingzeit beginnt erst, wenn alle Klingen weg sind'); }
    if (d.selfShield) out.push('Schild für ' + num(d.selfShield) + ' s (−30 % Schaden)');
    if (d.bubble) out.push('Projektilschild: blockt den nächsten Angriff ganz, platzt dann (50 % Schaden in der Nähe)');
    if (d.gloom) out.push('Solange sie liegt: alle Finsternis-Pokémon in der Arena +' + pct(d.gloom) + ' Schaden');
    if (d.rally) out.push('Eigene Pokémon im Radius (auch du): ' + num(d.rallyDur || 2.5) + ' s lang +' + pct(d.rally) + ' Schaden');
    if (d.teamHeal) out.push('Jede Sekunde: heilt eigene Pokémon im Radius (auch dich) um ' + pct(d.teamHeal) + ' ihrer max. KP');
    if (d.allyHeal) out.push('Heilt dein nächstes anderes Pokémon um ' + pct(d.allyHeal) + ' seiner max. KP');
    if (d.cleanseAll) out.push('Befreit alle eigenen Pokémon (auch dich) von allen Zuständen');
    if (d.cleanse) out.push('Befreit bis zu ' + d.cleanse + ' eigene Pokémon (auch dich) von allen Zuständen');
    if (d.trapCdBack) out.push('Beim Auslösen: Abklingzeit −' + num(d.trapCdBack) + ' s');
    if (TYPE_FX[d.k] && !(d.k === 'fighting' && !(d.knock > 0)) && d.arch !== 'blaze' && d.typeP !== 0) out.push(d.typeP === 1 ? TYPE_FX[d.k].replace('20 % je Treffer: ', 'Jeder Treffer ') : d.typeP ? TYPE_FX[d.k].replace('20 %', pct(d.typeP)) : TYPE_FX[d.k]);
    return out;
  }
  // Kurzfassung für TMs: wen sie trifft, wie viel Schaden, höchstens 3 Effekte (das Besondere zuerst). Alles Weitere steht in describe
  const TYPE_SHORT = { fire: 'verbrennt', water: 'verlangsamt', ice: 'verlangsamt', grass: 'heilt dich', electric: 'lähmt', psychic: 'verwirrt', dark: 'vergiftet', metal: 'Schild für dich', fairy: 'heilt dich' };
  function brief(d) {
    const s = x => num(Math.round((x || 0) * 10) / 10) + ' s', m = d.mult == null ? 1 : d.mult, fx = [], F = (c, t) => { if (c) fx.push(t); };
    const hit = {
      melee: 'ein Ziel, Nahkampf', proj: d.volley ? 'ein Ziel, ' + d.volley + ' Geschosse' : d.twin ? 'zwei Ziele' : 'ein Ziel', cone: 'alle vor dir', beam: 'alle in einer Linie', dashline: 'alle in einer Linie',
      aoe: d.self ? 'alle um dich' : 'alle um das Ziel', multi: 'Fläche, ' + (d.cnt || 1) + ' Einschläge', chain: 'bis zu ' + (d.cnt || 1) + ' Ziele',
      zone: d.lash ? 'alle in der Nähe, ' + s(d.dur) : d.blades ? 'alle nah bei dir' : d.armor ? 'alle nah bei dir, ' + s(d.dur) : d.wander || d.swarm ? 'wandernder Wirbel, ' + s(d.dur) : d.storm ? 'Blitze ringsum, ' + s(d.dur) : 'Fläche, ' + s(d.dur),
      blaze: 'alle Gegner', soulChain: 'ein Ziel', judgment: 'ganze Arena, ' + s(d.dur || 10), dream: 'ein Ziel, von hinten', trap: 'wer in die Falle tritt', sphere: d.salvo ? d.salvo + ' Bälle, platzen bei Kontakt' : d.spear || d.pierce ? 'alle auf der Flugbahn' : 'alle beim Aufprall',
      magsalve: 'den stärksten Angreifer', mirror: 'alle um dich', taunt: 'alle in der Nähe', volcano: 'alle um den Vulkan'
    }[d.arch] || '';
    const dmg = d.hpDmg ? 'deine aktuellen KP' : d.arch === 'soulChain' ? pct(d.pct || 0.5) + ' der max. KP' : d.arch === 'blaze' ? pct(d.burst || 2.5) + ', wenn sie brennen' : d.arch === 'taunt' ? 'nur Gift' : d.arch === 'volcano' || d.storm ? '' :
      pct(m) + (d.volley ? ' je Geschoss' : d.salvo ? ' je Ball' : d.blades ? ' je Klinge' : d.arch === 'zone' ? ' je Treffer' : d.arch === 'judgment' ? ' je Licht' : d.arch === 'multi' ? ' je Einschlag' : d.arch === 'chain' ? ' je Ziel' : d.claw ? ' je Hieb, ' + d.claw[0] + '–' + d.claw[1] + '-mal' : '');
    // das Besondere der Attacke
    F(d.bigP, pct(d.bigP || 0) + ': ' + pct(d.big || 0) + ' der max. KP');
    F(d.arch === 'mirror', 'Geschosse prallen ' + s(d.dur) + ' lang ab'); F(d.arch === 'taunt', 'Gegner greifen ' + s(d.dur) + ' nur dich an'); F(d.arch === 'magsalve', 'gibt erlittenen Schaden zurück'); F(d.arch === 'blaze', 'verbrennt alle anderen'); F(d.arch === 'soulChain', 'Ziel ' + s(d.split || 1) + ' hilflos');
    F(d.arch === 'volcano', 'hinterlässt einen Lavasee'); F(d.wind, 'gibt erlittenen Schaden zurück'); F(d.abyss, 'unter ' + pct(d.abyss) + ' KP: sofort besiegt'); F(d.teamHeal, 'heilt eigene Pokémon ' + pct(d.teamHeal || 0) + ' KP je s'); F(d.allyHeal, 'heilt ein anderes Pokémon um ' + pct(d.allyHeal)); F(d.heal, 'heilt dich um ' + pct(d.heal) + ' KP'); F(d.healHit, 'heilt dich je Licht um ' + pct(d.healHit)); F(d.drain, 'heilt dich um ' + pct(d.drain) + ' des Schadens');
    F(d.gloom, 'Finsternis-Pokémon: +' + pct(d.gloom || 0) + ' Schaden'); F(d.cleanse || d.cleanseAll, 'entfernt Zustände im Team'); F(d.rally, 'Team: +' + pct(d.rally || 0) + ' Schaden für ' + s(d.rallyDur || 2.5)); F(d.recoil, 'kostet dich ' + pct(d.recoil) + ' KP');
    // hält Gegner auf
    F(d.stun, (d.stunP ? pct(d.stunP) + ': ' : '') + 'betäubt ' + s(d.stun)); F(d.stunFor, 'betäubt ' + s(d.stunFor)); F(d.root, 'hält fest'); F(d.floatFor || d.levitate || d.lift, 'lässt Gegner schweben'); F(d.paraFix || d.para, (d.para && d.para < 1 ? pct(d.para) + ': ' : '') + 'lähmt'); F(d.cdPlus, 'Abklingzeit der Gegner +' + s(d.cdPlus)); F(d.burnAlways, 'verbrennt immer'); F(d.poisonAll, 'vergiftet immer'); F(d.puddle, 'hinterlässt Giftlache');
    // Schaden und Schutz
    F(d.full, pct(d.full) + ': Volltreffer'); F(d.dbl, pct(d.dbl) + ': doppelter Schaden'); F(d.lowBonus, '+' + pct(d.lowBonus) + ' gegen Schwache'); F(d.rage, 'je Einsatz ' + pct(d.rage) + ' stärker'); F(d.charges, d.charges + ' Aufladungen'); F(d.armor, 'weniger Schaden für dich'); F(d.blades, pct(d.bladeCut) + ' weniger Schaden für dich'); F(d.selfShield || d.bubble, 'Schild für dich'); F(d.evade, 'weicht Treffern aus'); F(d.haste, 'macht dich schneller');
    F(d.slow || d.slowFor, 'verlangsamt');
    const own = d.k === 'fire' ? d.burnAlways : d.k === 'dark' ? d.poisonAll : d.k === 'electric' ? d.paraFix || d.para : d.k === 'water' || d.k === 'ice' ? d.slow || d.slowFor : 0; // steht schon da
    if (TYPE_SHORT[d.k] && !own && d.arch !== 'blaze' && d.typeP !== 0) fx.push(d.typeP === 1 ? TYPE_SHORT[d.k] : pct(d.typeP || TYPE_P) + ': ' + TYPE_SHORT[d.k]);
    F(d.pull > 0 || d.knock < 0 || d.drag, 'zieht Gegner mit'); F(d.pull < 0 || d.knock > 0, d.knock >= 26 ? 'starker Rückstoß' : 'Rückstoß'); F(d.boulder || d.column || d.trees, 'lässt ' + (d.trees ? 'Bäume' : d.column ? 'eine Säule' : d.stones ? 'Felsen' : 'einen Fels') + ' stehen');
    return { hit, dmg, fx: [...new Set(fx)].slice(0, 3) };
  }
  // c: {id, name, img, type (EN), hp, dmg, retreat, weak[], resist[], level, owner, atk, stars (0/1/2), ex}
  // Seltenheit → Rahmenstufe: 0 grau, 1 grün, 2 blau, 3 gelb, 4 lila, 5 gold
  // Black White Rare (rotes Victini, weißes Reshiram-ex, schwarzes Zekrom-ex) und RGB Rare (Mew in Rot, Grün, Blau): Werte und Rahmen wie Gold, in Cardlocke so selten wie Super Art Rares
  const isBwr = r => /black\s*(&|and)?\s*white|schwarz[\s-]*wei(ß|ss)|\brgb\b/i.test(String(r || ''));
  // v170: Secret Rares wie Super Art Rares; Classic Collection (Celebrations) wie Gold; Shiny Rares sind im Kampf immer schillernd
  // v173: Goldkarten der Mega-Ära (Mega Hyper, Futuristic), Black White Rares und RGB-Mew ebenfalls ganz wie Super Art Rares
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
    const pr = c && promoRar(c.id); // Promo: echte Seltenheit statt „Promo“
    if (pr) { c.stars = /special illustration/i.test(pr) ? 2 : /illustration/i.test(pr) ? 1 : 0; if ('rar' in c) c.rar = pr; if ('rarEn' in c || !('rar' in c)) c.rarEn = pr; }
    const gal = isGallery(c), galSar = gal && (isV(c) || isSarRar(c.rarEn || c.rar) || (c.stars || 0) >= 2);
    if (gal && !galSar) { c.stars = 1; if ('rar' in c) c.rar = AR_RAR; if ('rarEn' in c || !('rar' in c)) c.rarEn = AR_RAR; return c; }
    if (c && isCc30(c.id)) { if ('rar' in c) c.rar = CC_RAR; if ('rarEn' in c || !('rar' in c)) c.rarEn = CC_RAR; return c; }
    if (!c || !(galSar || isSarId(c.id) || isSarRar(c.rarEn || c.rar))) return c;
    c.stars = 2; c.sarAlt = true;
    if ('rar' in c) c.rar = SAR_RAR;
    if ('rarEn' in c || !('rar' in c)) c.rarEn = SAR_RAR;
    return c;
  }
  // Seltenheit → Basis-Bonus auf KP und Schaden: Super Art Rare (Special Illustration Rare), Secret, Mega Hyper, Futuristic, Black White und RGB Rare +66 % (v171, vorher +54 %), Gold (Hyper, Gold, Classic Collection) +40 % (v172, vorher +35 %),
  // Art Rare (Illustration Rare) +35 %, Mega Attack Rare +25 %, andere Full Arts (Ultra Rare, Full Art) +10 %
  const SAR_MUL = 1.66;
  // ex, V, VMAX, VSTAR, V-UNION: Abschlag auf KP und Schaden (Icognito V ist nur ein Buchstabe)
  const isV = c => { const n = String(c.en || c.name || '').trim(); return /[\s-](V|VMAX|VSTAR|V-UNION)$/.test(n) && !/^(unown|icognito)\b/i.test(n); };
  const exMul = c => c.ex || isV(c) ? EX_MALUS : 1;
  function rarMul(c) {
    const r = String((c && (c.rar || c.rarEn || c.rarity)) || '').toLowerCase(), st = (c && c.stars) || 0;
    if (st >= 2 || isSarRar(r) || /special illustration|spezial-?illustration/.test(r)) return SAR_MUL;
    if (isClassic(r) || /hyper|gold/.test(r)) return 1.4;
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
  const RGB_CD = 0.7, isRgbMew = c => /^30th-[rgb]$/i.test(String(c.id || '')) || /\brgb\b/i.test(String(c.rar || c.rarEn || c.rarity || '')); // Mew in Rot, Grün, Blau: Abklingzeit zusätzlich −30 % (v205; nach ID, denn sarFix überschreibt die Seltenheit)
  const MEW_CD = 0.8; // Mew: alle Abklingzeiten −20 % (kann dafür keine Attacken lernen)
  // Items (jedes Pokémon trägt höchstens eins); n = Name, d = Wirkung
  const ITEMS = {
    claw: { n: 'Klaue', d: '+10 % Schaden' },
    armor: { n: 'Panzerschutz', d: 'Startet mit einem Schild aus 10 % der max. KP' },
    leftovers: { n: 'Überreste', d: 'Heilt jede Sekunde 2 % der max. KP' },
    heart: { n: 'Herz', d: 'Ein zusätzliches Leben (nicht bei Nuzlocke)', life: true },
    focus: { n: 'Fokusband', d: 'Übersteht einmal pro Kampf einen tödlichen Treffer mit 1 KP und nimmt danach 3 s keinen Schaden' },
    quickclaw: { n: 'Flinkklaue', d: '−10 % Abklingzeit' },
    // Beeren (berry: true): wirken von selbst, einmal, dann sind sie für immer weg. w = Gewicht beim Auslosen (sonst 1), min = KP-Schwelle
    berry: { n: 'Sinelbeere', d: 'Unter 30 % KP: heilt 25 % der max. KP. Wird dabei verbraucht', berry: true, min: 0.3 },
    sitrus: { n: 'Tsitrubeere', d: 'Unter 50 % KP: heilt 40 % der max. KP. Wird dabei verbraucht', berry: true, min: 0.5, w: 0.1 },
    lum: { n: 'Prunusbeere', d: 'Entfernt alle Zustände bei Verbrennung, Gift, Lähmung, Verwirrung oder Einfrieren. Wird dabei verbraucht', berry: true, w: 0.6 },
    ganlon: { n: 'Linganbeere', d: 'Unter 50 % KP: Schild für 6 s (−30 % Schaden). Wird dabei verbraucht', berry: true, min: 0.5, w: 0.6 },
    liechi: { n: 'Lydzibeere', d: 'Unter 30 % KP: +30 % Schaden für 8 s. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.6 },
    salac: { n: 'Salkabeere', d: 'Unter 30 % KP: 6 s doppelt so schnell. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.6 },
    lansat: { n: 'Lansatbeere', d: 'Unter 30 % KP: Die nächsten 3 Angriffe sind Volltreffer. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.3 },
    leppa: { n: 'Jonagobeere', d: 'Unter 30 % KP: Alle Attacken sind sofort wieder bereit. Wird dabei verbraucht', berry: true, min: 0.3, w: 0.6 },
    lifeorb: { n: 'Lebensorb', d: '+20 % Schaden, jede eigene Attacke kostet 2 % der max. KP' },
    belt: { n: 'Expertengurt', d: '+20 % Schaden gegen Gegner, die schwach gegen den eigenen Typ sind' },
    luckyegg: { n: 'Glücks-Ei', d: 'K.O.s zählen doppelt für das Level-up' },
    helmet: { n: 'Dornenhelm', d: 'Nahkämpfer, die den Träger treffen, nehmen 10 % ihres Schadens selbst' },
    heavy: { n: 'Schwerer Ball', d: 'Kein Rückstoß gegen den Träger, also kein Runterfallen vom Rand' },
    scope: { n: 'Fernglas', d: '+15 % Reichweite' },
    barb: { n: 'Giftstich', d: 'Treffer mit Schaden: 50 % Chance auf 1 Gift beim Gegner' },
    cloak: { n: 'Düsterumhang', d: '10 % Chance, Angriffen auszuweichen' },
    metronome: { n: 'Metronom', d: '+5 % Schaden je eingesetzter Attacke, bis der Kampf endet' },
    lens: { n: 'Scope-Linse', d: 'Strahl-Attacken: 10 % Chance auf einen Volltreffer' },
    areaguard: { n: 'Flächenschutz', d: '−50 % Schaden durch Flächen, Einschläge und Zonen' },
    boots: { n: 'Turbotreter', d: '+100 % Lauftempo, kann nicht verlangsamt werden' },
    bigroot: { n: 'Großwurzel', d: '+30 % Heilung, erhaltene und gewirkte' },
    bomb: { n: 'Tremendous Bomb', d: 'Treffer mit Schaden: 7,5 % Chance auf eine Explosion mit 30 % Schaden, die alle Getroffenen verbrennt' }
  };
  const POISON_P = 0.5, CLOAK_P = 0.1, METRO_UP = 0.05, LENS_P = 0.1, AREA_CUT = 0.5, ROOT_HEAL = 1.3, BOMB_P = 0.075;
  const BOMB = { n: 'Tremendous Bomb', k: 'fire', tier: 2, arch: 'bomb', r: 20, mult: 0.3, flat: true, typeP: 0, burnHit: true, vis: 'boom', shake: 0.15 }; // Explosion: verbrennt jeden Getroffenen
  const isBeam = d => d.arch === 'beam' || /strahl/i.test(d.n || ''); // Scope-Linse: Form Strahl und alles, was „strahl“ heißt (Solarstrahl)
  const CHARGE_GAP = 0.6; // Pause zwischen zwei Aufladungen
  const ITEM_DMG = { claw: 1.1, lifeorb: 1.2 }, SCOPE = 1.15, BURN_PCT = 0.05, POISON_DMG = 2; // Verbrennung 5 % max. KP/s; Gift 2 pro Stapel/s
  const ELITE_SHINE = { band: ['#ff9a9a', '#ff2a3c', '#ffd0d0'], star: '#ffd6d6', dots: ['#ff3b4e', '#ff9aa4', '#ffffff'] }; // roter Schimmer der Elite
  const pick2 = a => a[Math.floor(Math.random() * a.length)];
  // Attacke für einen Kämpfer anpassen: Fernglas (Reichweite) und Trainer-Effekte (Marinus: größere, stärkere Wasser-Attacken, Schwarzgurt-Lee: Rückstoß-Attacken)
  const hasKnock = d => d.knock > 0 || !!(d.final && d.final.knock > 0);
  // Arceus (alle Varianten, auch im Tag Team): zweite Attacke ist immer Urteilskraft
  const isArceus = c => /\barceus\b/i.test(String((c && (c.en || c.name)) || ''));
  function scoped(d, k, c) {
    if (c.item === 'scope' && !d.self && !d.dash) d = { ...d, range: (d.range || RANGE[k] || 60) * SCOPE };
    if (c.aqua && k === 'water') { // Marinus: Breite, Radius, Reichweite, Schaden und Abklingzeit aller Wasser-Attacken (w0: Hindernisse stoppen den Strahl wie bisher)
      const q = c.aqua, up = { trAqua: q, range: (d.range || RANGE[k]) * q, mult: Math.round((d.mult == null ? 1 : d.mult) * q * 1000) / 1000 };
      if (d.w) { up.w = d.w * q; up.w0 = d.w; } if (d.r) up.r = d.r * q; if (d.sr) up.sr = d.sr * q;
      if (d.cdFix) up.cdFix = d.cdFix * q; else up.cdAll = (d.cdAll || 1) * q;
      d = { ...d, ...up };
    }
    if (c.knockUp && hasKnock(d)) d = { ...d, trDmg: c.knockUp.dmg };
    if (c.trapUp && d.arch === 'trap') d = { ...d, dur: d.dur * c.trapUp.dur, stunFor: c.trapUp.stun }; // Koga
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
  const hasTrap = c => { const k = kindOf(c); return pairOf(c, k).findIndex(m => { const d = atk(k, m.tier, m.v); return !!d && d.arch === 'trap'; }); }; // Platz der Fallen-Attacke unter den zwei eigenen, sonst −1
  function makeFighter(c) {
    if (!c.shiny && isShinyRar(c)) c = { ...c, shiny: true };
    const lv = Math.max(1, c.level || 1), k = kindOf(c);
    // Basiswerte (KP, Schaden): Bonus nach Seltenheit (rarMul), ex, V, VMAX und VSTAR −10 % (v206, vorher nur ex −20 %), dazu +5 % pro Level
    const d0 = effDmg(c);
    const mul = rarMul(c) * exMul(c) * (1 + LEVEL_BONUS * (lv - 1)); // Seltenheit = Basiswert, dann ex und Level
    let dmg = d0 * mul * (ITEM_DMG[c.item] || 1) * (c.dmgMul || 1) * DMG_SCALE, cd = 2.1 + 0.35 * Math.min(4, c.retreat || 0);
    if (k === 'normal') cd *= 0.85;
    // Eigene Attacken: die zwei passendsten. duo (Free for all): beide, sonst die für diesen Run ausgeloste (pick)
    const arc = !c.mew && isArceus(c), cdBase = cd, duo = !!c.duo && !c.mew && !arc, pair = pairOf(c, k, duo || (arc && !!c.duo)), big = speciesKey(c.en || c.name) === 'snorlax';
    // Relaxo (alle Varianten): Bauchplatscher mit doppelter Aufprallfläche und doppeltem Schaden
    const ownDef = m => { const d = { tier: m.tier, k, ...atk(k, m.tier, m.v) }; return m.v === 'bellyFlop' && big ? { ...d, r: d.r * 2, mult: d.mult * 2, snorlax: true } : d; };
    const def = ownDef(duo ? pair[c.pick === 1 ? 1 : 0] : onlyMove(pair, c.pick)), tier = def.tier;
    // Schillernd: alle Abklingzeiten −15 %
    const sh = (c.shiny ? SHINY_CD : 1) * (c.mew ? MEW_CD : 1) * (isRgbMew(c) ? RGB_CD : 1) * (c.item === 'quickclaw' ? 0.9 : 1) * (c.elite ? 0.9 : 1) * (c.animatic ? ANIMATIC_CD : 1) * (c.pika ? 0.75 : 1); // Animatic: −30 % (v195) · // Elite: −10 % Abklingzeit; Kugelblitz (Pikachu): −25 %
    cd = cdFor(cdBase, def, c.retreat) * sh;
    // Bis zu 2 Attacken mit eigener Abklingzeit: null = eigene Attacke, {k, tier} = gelernte. Mew hat immer nur Metronom
    const moves = duo ? pair.map(m => { const d = scoped(ownDef(m), k, c); return { own: true, k, def: d, cd: cdFor(cdBase, d, c.retreat) * sh }; }) : (arc ? [(c.moves && c.moves[0]) || null, { k, tier, v: 'judgment' }] : !c.mew && c.moves && c.moves.length ? c.moves : [null]).slice(0, 2).map(m => {
      if (!m || !atk(m.k, m.tier, m.v)) return { own: true, k, def: c.mew ? { ...scoped(def, k, c), n: 'Metronom', metronome: true, rgb: isRgbMew(c) } : scoped(def, k, c), cd: c.mew ? cd : cdFor(cdBase, scoped(def, k, c), c.retreat) * sh }; // Mew: Metronom
      const d2 = scoped({ tier: m.tier, k: m.k, ...atk(m.k, m.tier, m.v) }, m.k, c);
      return { own: false, k: m.k, def: d2, cd: cdFor(cdBase, d2, c.retreat) * sh };
    });
    const maxHp = Math.round((c.hp > 0 ? c.hp : 60) * mul * (c.hpMul || 1)); // Elite: vierfache KP, Trainer Christoph: doppelte KP
    const barrier = c.item === 'armor' ? Math.round(maxHp * 0.1) : 0;
    return { ...c, duo, level: lv, k, ck: k, tier, def: moves[0].def, cdBase, cdK: sh, maxHp, hp: maxHp, barrier, barrierMax: barrier, dmg, cd: moves[0].cd, moves, st: {}, alive: true, slot: -1, weak: c.weak || [], resist: c.resist || [] };
  }
  // Elite (v308): nichts verschiebt sie, und alle Zustände halten nur ein Viertel so lang. Ihr st kürzt die Dauer beim Setzen selbst, damit das für jede Quelle gilt (Attacken, Trainer, Arena).
  // Verwirrung hat keine Dauer (sie wirkt beim nächsten Angriff): Bei Elite verfliegt sie nach einem Viertel der Abklingzeit
  const ELITE_FX = 0.25, fxDur = (f, s) => f.elite ? s * ELITE_FX : s, unmoved = f => !!f.elite || f.item === 'heavy';
  function eliteSt(f, sim) {
    const st = {}, v = {}, cut = u => sim.t + (u - sim.t) * ELITE_FX;
    for (const k of ['slow', 'para', 'root', 'stun', 'frost', 'iced']) Object.defineProperty(st, k, { enumerable: true, get: () => v[k], set: x => { if (x !== v[k]) v[k] = x > sim.t ? Math.max(v[k] || 0, cut(x)) : x; } });
    for (const k of ['burn', 'poison']) Object.defineProperty(st, k, { enumerable: true, get: () => v[k], set: o => { v[k] = o && { ...o, until: Math.max((v[k] && v[k].until) || 0, cut(o.until)) }; } });
    Object.defineProperty(st, 'conf', { enumerable: true, get: () => v.conf > sim.t, set: x => { v.conf = x ? sim.t + f.cd * ELITE_FX : 0; } });
    return st;
  }
  const DOT_KINDS = new Set(['tree', 'burn', 'poison', 'lava', 'swamp', 'spikes', 'lake', 'gas', 'blast', 'shock', 'meteor', 'icefall', 'rockfall', 'arrow', 'vine', 'geyser', 'weather', 'ghost', 'fallen', 'spore', 'bite', 'stomp']); // Zustände und Umgebung (arenas.js)
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ell = (x, y, cx, cy) => Math.hypot(x - cx, (y - cy) / 0.75); // Bodenabstand (Fläche ist perspektivisch gestaucht)

  class Sim {
    // opts.teams: zwei Teams (Karte.team 'p' / 'e'), kein Schaden im eigenen Team, alle sofort im Ring
    constructor(cards, rnd = Math.random, opts = {}) {
      this.rnd = rnd; this.t = 0; this.events = []; this.pending = []; this.refill = []; this.ko = []; this.zones = []; this.shots = []; this.judg = []; this.rocks = [];
      this.teams = !!opts.teams;
      this.arenaId = ARENAS[opts.arena] ? opts.arena : 'classic'; this.arena = AR.visit(this.arenaId, opts.off || AR.rollOff(this.arenaId, rnd)); // off: was in dieser Arena gerade fehlt; ohne Angabe frisch ausgelost (Free for all)
      for (const o of this.arena.obst || []) this.rocks.push({ ...o, maxHp: o.hp, t0: -9, until: Infinity, obst: true }); // feste Hindernisse
      this.env = this.arenaId !== 'classic' ? new AR.Env(this, opts.wx === undefined ? AR.rollWx(this.arenaId, rnd) : opts.wx, opts.wxQuiet) : null; this.haz = this.env ? this.env.haz : (this.arena.haz || []); // lebendige Umgebung (Steinring: keine)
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
      if (f.elite) f.st = eliteSt(f, this);
      if (f.mew) this.mewRoll(f);
      if (f.duo) this.rollMove(f);
      f.trig = trigOf(f.def, f.k);
      const spd = (d, cd) => 26 * (2.4 / (d && d.cdFix ? (f.cdBase || 2.8) * (f.cdK || 1) : d && d.walkCd && d.cdMul ? cd / d.cdMul : d && d.trAqua ? cd / d.trAqua : cd));
      f.mspd = f.duo ? (spd(f.moves[0].def, f.moves[0].cd) + spd(f.moves[1].def, f.moves[1].cd)) / 2 : spd(f.def, f.cd); // feste oder sehr kurze Abklingzeiten ändern das Lauftempo nicht // walkCd: kurze Abklingzeit macht nicht schneller; Marinus macht nicht langsamer f.tgt = null; f.retgt = 0;
      f.slot = i; f.enterT = this.t; f.next = this.t + 0.8 + this.rnd() * 1.6; f.tick = this.t + 1;
      if (f.moves.length > 1) f.moves.forEach((m, j) => { m.trig = trigOf(m.def, m.k); m.next = m.def.charge ? this.t + m.cd : f.next + j * 0.6 * m.cd; }); // charge: Urteilskraft muss erst ganz aufladen
      this.slots[i] = f; this.events.push({ e: 'enter', f, t: this.t });
    }
    // Startplatz: auf einem Bogen der Fläche, nicht in Hindernissen oder Gefahrenzonen
    spawnPos(ang, rr) {
      const sh = this.arena.feet, [cx, cy] = shapeCenter(sh);
      let rx = 88, ry = 74;
      if (sh.e) { rx = sh.e[2]; ry = sh.e[3]; } else { const xs = sh.p.map(q => q[0]), ys = sh.p.map(q => q[1]); rx = (Math.max(...xs) - Math.min(...xs)) / 2; ry = (Math.max(...ys) - Math.min(...ys)) / 2; }
      let [x, y] = clampShape(sh, cx + Math.cos(ang) * rx * rr, cy + Math.sin(ang) * ry * rr, 0.92);
      if (this.arena.levels) { const ys = sh.p.map(q => q[1]), n = this.spawnN = (this.spawnN || 0) + 1; y = Math.sin(ang) > 0 ? Math.max(...ys) - 22 - (n % 2) * 20 : Math.min(...ys) + 12 + (n % 2) * 16; } // Ebenen: beide Teams starten unten auf dem Boden
      for (let k = 0; k < 40; k++) {
        const o = this.rocks.find(o => Math.hypot(x - o.x, (y - o.y) / 0.75) < o.r + 7), h = this.haz.find(h => Math.hypot((x - h.x) / (h.rx + 6), (y - h.y) / (h.ry + 6)) < 1) || (this.env && this.env.crumb.find(c => Math.hypot(x - c.x, (y - c.y) / 0.75) < c.r + 6));
        if (!o && !h) break;
        const c = o || h, dx = x - c.x || 0.5, dy = y - c.y || 0.5, l = Math.hypot(dx, dy) || 1; x += dx / l * 3; y += dy / l * 3; [x, y] = clampShape(sh, x, y, 0.95);
      }
      return [x, y];
    }
    clampXY(x, y, m = 1) { return clampShape(this.arena.feet, x, y, m); }
    offEdge(f) { return this.arena.fall && !inShape(this.arena.edge || this.arena.feet, f.x, f.y); }
    // Hindernis nimmt Schaden; bei 0 KP bricht es (Felsgrab-Brocken ohne KP bleiben ganz)
    hitObst(o, d, a, k) {
      if (!(o.hp > 0) || o.until <= this.t) return;
      if (this.env) d *= this.env.obstMul(o, k);
      o.hp -= Math.max(1, Math.round(d)); o.hitT = this.t; this.events.push({ e: 'ohit', o, t: this.t });
      if (o.hp <= 0) {
        o.hp = 0; o.until = this.t;
        if (TREES.has(o.kind) || o.topple) { // Baum (oder Säule von Pfeilerschlag) kippt um: trifft alle, auf die er fällt
          const dir = o.dir = this.rnd() < 0.5 ? -1 : 1;
          this.events.push({ e: 'treefall', o: { ...o }, dir, t: this.t });
          this.pending.push({ treeHit: true, at: this.t + TREE_FALL, x: o.x, y: o.y, dir, stone: o.kind === 'pillar', shroom: o.kind === 'gshroom' });
        } else this.events.push({ e: 'break', kind: o.kind, x: o.x, y: o.y, t: this.t });
        if (this.env) this.env.broken(o, a);
      }
    }
    alive() { return this.slots.filter(f => f && f.alive); }
    // Live-Liste (Free for all): Lebende zuerst, dann nach K.o.s, bei Gleichstand nach Schaden; time = Zeit im Ring, bleibt beim K.o. stehen
    liveList() { return [...this.alive(), ...this.ko].map(f => ({ f, k: f.kills || 0, d: Math.round(f.dealt || 0), time: (f.alive ? this.t : f.koT) - f.enterT })).sort((a, b) => b.f.alive - a.f.alive || b.k - a.k || b.d - a.d || b.time - a.time); }
    foesOf(a) { return this.alive().filter(x => x !== a && !x.sh && (!this.teams || x.team !== a.team)); }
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
      if (f.kb && f.kb.until > t) { f.x += f.kb.vx * dt; f.y += f.kb.vy * dt; this.collide(f); if (this.offEdge(f)) this.ringOut(f, f.kb.src); else { if (!this.arena.fall) this.clamp(f); if (env) env.kbWalls(f, ox, oy); } f.moving = true; return; }
      if (f.holdUntil > t) { f.moving = false; return; }
      if (f.dash && f.dash.until > t) { const r = Math.min(1, dt / Math.max(0.01, f.dash.until - t)); f.x += (f.dash.x - f.x) * r; f.y += (f.dash.y - f.y) * r; this.clamp(f); f.moving = true; return; }
      if (f.st.root > t || f.liftUntil > t || (f.elite && f.splitUntil > t)) { f.moving = false; return; }
      if (f.taunt) { if (f.taunt.until > t && f.taunt.by.alive && !f.taunt.by.sh) { f.tgt = f.taunt.by; f.retgt = f.taunt.until; } else f.taunt = null; } // Verhöhner
      if (!f.tgt || !f.tgt.alive || f.tgt.sh || t > f.retgt) { f.tgt = this.pickTarget(f); f.retgt = t + 3 + this.rnd() * 3; }
      let vx = 0, vy = 0;
      const b = f.tgt, way = env && b ? env.aim(f, b) : null, far = way && (way[0] !== b.x || way[1] !== b.y), trig = f.trig * (env ? env.rng(f) : 1);
      if (f.dodgeUntil > t) { vx = f.dodgeX * 2.6; vy = f.dodgeY * 2.6; }
      else if (b) {
        const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        if (far && (d > trig * 0.85 || !env.reach(f, b))) { const l = Math.hypot(way[0] - f.x, way[1] - f.y) || 1; vx = (way[0] - f.x) / l; vy = (way[1] - f.y) / l; } // Umweg über Treppe oder Tor
        else if (d > trig * 0.85) { vx = ux; vy = uy; }
        else if (f.trig > 60 && d < f.trig * 0.45 && !this.teams) { vx = -ux * 0.5; vy = -uy * 0.5; } // im Teamkampf kein Wegrennen (sonst endloses Ausweichen 1 gegen 1)
        else { const s = Math.sin(t * 0.9 + f.slot * 1.7) > 0 ? 1 : -1; vx = -uy * 0.35 * s; vy = ux * 0.35 * s; }
      }
      for (const o of this.slots) {
        if (!o || o === f || !o.alive || o.sh) continue;
        if (this.teams && o === f.tgt) continue; // Teamkampf: zum eigenen Ziel darf man nah heran (Nahkampf, Flächen um sich)
        const dx = (f.x - o.x) / 34, dy = (f.y - o.y) / 30, d = Math.hypot(dx, dy);
        if (d < 1 && d > 0) { vx += dx / d * (1 - d) * 2.2; vy += dy / d * (1 - d) * 2.2; }
        else if (d === 0) vx += this.rnd() - 0.5;
      }
      for (const h of this.haz) { // Gefahrenzonen meiden: hinaus laufen, nicht hinein
        if (h.off) continue; // erstarrt, gefroren, eingefahren: harmlos
        const hx = (f.x - h.x) / (h.rx + 8), hy = (f.y - h.y) / (h.ry + 8), hd = Math.hypot(hx, hy) || 0.01, nx = hx / hd, ny = hy / hd;
        if (hd < 1) { const out = vx * nx + vy * ny; if (out < 0) { vx -= out * nx; vy -= out * ny; } vx += nx * (1.2 - hd); vy += ny * (1.2 - hd); }
      }
      if (env) [vx, vy] = env.steer(f, vx, vy);
      const fast = f.item === 'boots', sp = f.mspd * (fast ? 2 : 1) * (env ? Math.max(fast ? 1 : 0, env.speed(f)) : 1) * Math.max(f.st.haste > t ? 2 : 1, f.st.swift && f.st.swift.until > t ? f.st.swift.mul : 1) * (f.st.slow > t ? 0.55 : 1) * (f.ctr ? f.ctr.d.windSlow : 1) * (f.st.para > t ? PARA_SLOW : 1); // Lähmung: 30 % langsamer
      f.x += vx * sp * dt; f.y += vy * sp * dt; this.collide(f);
      { const l = Math.hypot(vx, vy); if (l > 0.5 && this.rocks.length && Math.hypot(f.x - ox, f.y - oy) < l * sp * dt * 0.25) { const q = f.slot % 2 ? 1 : -1; f.x += -vy / l * sp * dt * q; f.y += vx / l * sp * dt * q; this.collide(f); } } // steckt frontal an einem Hindernis fest: seitlich herum
      this.clamp(f); if (env) env.walls(f, ox, oy);
      f.moving = Math.hypot(vx, vy) > 0.2;
    }
    step(dt) {
      if (this.done) return;
      this.t += dt; const t = this.t;
      for (const f of this.slots) {
        if (!f || !f.alive) continue;
        if (f.item || f.berry) this.nibble(f);
        if (this.magOn(f)) { const q = f.st; q.burn = null; q.poison = null; q.slow = q.para = q.root = q.stun = q.frost = q.iced = 0; q.conf = false; f.kb = null; f.dash = null; f.floatUntil = f.liftUntil = 0; } // Magnetsalve: keine Zustände
        if (f.mir && t >= f.mir.until) this.mirPop(f);
        if (f.sh) { if (f.sh.until > t) { if (f.tick <= t) f.tick = t + 1; continue; } this.surface(f); } // Traumfresser: im Boden, nichts trifft und nichts geschieht
        if (f.tick <= t) {
          f.tick = t + 1;
          if (f.st.burn && f.st.burn.until > t) this.hurt(f, Math.max(1, Math.round(f.maxHp * BURN_PCT)), 'burn', f.st.burn.src);
          if (f.alive && f.st.poison && f.st.poison.until > t) this.hurt(f, POISON_DMG * f.st.poison.stacks * ((f.st.poison.src && f.st.poison.src.poisonMul) || 1), 'poison', f.st.poison.src); // Janina: doppelter Giftschaden
          if (f.alive && f.item === 'leftovers') this.heal(f, Math.round(f.maxHp * 0.02)); // Überreste
        }
        for (const h of this.haz) if (f.alive && !h.off && inHaz(h, f.x, f.y) && !(this.env && (f.hole || this.env.safe(f)))) { // Lava / Sumpf: Schaden alle 0,5 s
          if (h.slow && f.item !== 'boots') f.st.slow = Math.max(f.st.slow || 0, t + 0.6);
          if (h.dps > 0) f.hz = (f.hz || 0) + dt; if (f.hz >= 0.5) { f.hz -= 0.5; this.hurt(f, Math.max(1, Math.round(f.maxHp * h.dps * 0.5)), h.k, null); }
        }
        if (!f.alive) continue;
        const x0 = f.x, y0 = f.y; this.move(f, dt);
        if (!(f.kb && f.kb.until > t) && !(f.dash && f.dash.until > t)) { const q = Math.min(1, dt * 6); f.vx = (f.vx || 0) + ((f.x - x0) / dt - (f.vx || 0)) * q; f.vy = (f.vy || 0) + ((f.y - y0) / dt - (f.vy || 0)) * q; } // geglättetes Tempo (Matschbombe zielt voraus)
        if (f.moves.length > 1 && !f.duo) this.pickMove(f);
        if (t >= f.next && t - f.enterT > 0.5 && !(f.liftUntil > t) && !(f.splitUntil > t) && !(f.st.stun > t) && !(f.busyUntil > t) && f.tgt && f.tgt.alive && !f.tgt.sh && dist(f.tgt, f) <= f.trig * (this.env ? this.env.rng(f) : 1) && (!this.env || this.env.reach(f, f.tgt))) { this.attack(f); if (f.duo) { if (!f.keepMove) this.rollMove(f); } else if (f.cur) f.cur.next = f.next; }
      }
      for (const a of this.slots) if (a && a.drag) this.dragAlong(a);
      if (this.env) this.env.step(dt);
      this.updateZones(dt); if (this.slots.some(f => f && f.alive && (f.mag || f.mir))) this.bendProj(); if (this.shots.length) this.updateShots(dt);
      for (let i = this.judg.length - 1; i >= 0; i--) { // Urteilskraft: Lichter fallen, auch wenn Arceus inzwischen besiegt ist
        const j = this.judg[i], d = j.def;
        while (j.at.length && j.at[0] <= t) { j.at.shift(); const [x, y] = this.randomSpot(4); this.events.push({ e: 'drop', def: d, k: j.k, drop: 'judge', x, y, t0: t, t1: t + d.fall }); this.pending.push({ sub: true, at: t + d.fall, a: j.a, def: d, x, y }); }
        if (!j.at.length) this.judg.splice(i, 1);
      }
      for (let i = this.rocks.length - 1; i >= 0; i--) if (this.rocks[i].until <= t) { const o = this.rocks.splice(i, 1)[0]; if (!o.obst) this.events.push({ e: 'crumble', x: o.x, y: o.y, t }); }
      for (let i = this.pending.length - 1; i >= 0; i--) if (this.pending[i].at <= t) { const p = this.pending.splice(i, 1)[0]; this.resolve(p); }
      for (let i = this.refill.length - 1; i >= 0; i--) if (this.refill[i].at <= t) { const r = this.refill.splice(i, 1)[0]; this.enter(r.slot); }
      for (const f of this.slots) if (f && f.item === 'boots' && f.st.slow) f.st.slow = 0; // Turbotreter: auch die Arena (Flut, Beben, Sporen) verlangsamt nicht
      if (this.alive().length <= 1) for (const f of this.alive()) if ((f.mag || f.ctr) && !this.queue.length && !this.refill.length) { f.mag = f.ctr = null; f.holdUntil = 0; this.pending = this.pending.filter(p => !p.magEnd && !p.ctrEnd); } // niemand mehr da: nicht weiter warten
      const teamEnd = this.teams && new Set(this.alive().map(f => f.team)).size <= 1;
      if (teamEnd || (!this.teams && !this.queue.length && !this.refill.length && !this.pending.length && this.alive().length <= 1)) {
        const w = this.alive()[0] || this.ko[this.ko.length - 1];
        if (this.teams) { this.winTeam = this.alive()[0] ? this.alive()[0].team : 'e'; this.pending.length = 0; this.refill.length = 0; }
        for (const f of this.alive()) if (f.sh) this.surface(f);
        for (const f of [...this.alive(), ...this.ko]) f.ringTime = (f.alive ? t : f.koT) - f.enterT; // Zeit im Ring ab Betreten
        this.ranking = [w, ...this.ko.filter(f => f !== w).reverse()];
        this.zones.length = 0; this.rocks.length = 0;
        this.done = true; this.events.push({ e: 'end', winner: w, t });
      }
    }
    // Magnetsalve und Spiegelblase: Felder, die gegnerische Schüsse umlenken oder abprallen lassen
    fields(a, kind) { const t = this.t; return this.slots.filter(f => f && f.alive && !f.sh && this.isFoe(a, f) && f[kind] && f[kind].until > t); }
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
        const m = mirs.find(f => ell(x, y, f.x, f.y) <= f.mir.r && ell(p.ax, p.ay, f.x, f.y) > f.mir.r), dir = m && this.bounceDir(m, x, y, s.ux, s.uy);
        const g = !dir && mags.find(f => ell(x, y, f.x, f.y) <= f.mag.r);
        if (!dir && !g) continue;
        this.pending.splice(i, 1); this.events.push({ e: 'shotCut', c: p.c });
        if (dir) this.bounced(s, m, dir);
        this.shots.push(s);
      }
    }
    // Schuss prallt ab: gehört jetzt m, macht weniger Schaden, höchstens 3-mal
    bounced(s, m, dir) {
      s.base = s.base != null ? s.base : s.a.dmg; s.mul = (s.mul || 1) * m.mir.d.bounce; if (s.free) s.dmg *= m.mir.d.bounce;
      s.a = m; [s.ux, s.uy] = dir; s.ox = s.x; s.oy = s.y; s.n = (s.n || 0) + 1; s.hit = new Set(); s.on = new Map(); s.left = Math.max(s.left || 0, 60);
      m.mir.hitT = this.t; this.events.push({ e: 'mirHit', f: m, x: s.x, y: s.y, t: this.t });
    }
    bendShot(s, q) {
      const m = !(s.n >= 3) && this.fields(s.a, 'mir').find(f => ell(s.x, s.y, f.x, f.y) <= f.mir.r && ell(s.ox ?? s.x, s.oy ?? s.y, f.x, f.y) > f.mir.r);
      if (m) { const dir = this.bounceDir(m, s.x, s.y, s.ux, s.uy); if (dir) { this.bounced(s, m, dir); return; } }
      const g = this.fields(s.a, 'mag').filter(f => !(s.hit && s.hit.has(f)) && ell(s.x, s.y, f.x, f.y) <= f.mag.r).sort((a, b) => dist(a, s) - dist(b, s))[0];
      if (g) { const dx = g.x - s.x, dy = g.y - s.y, l = Math.hypot(dx, dy) || 1, w = Math.min(1, q * (0.05 + 1.6 / Math.max(4, l))), ux = s.ux * (1 - w) + dx / l * w, uy = s.uy * (1 - w) + dy / l * w, n = Math.hypot(ux, uy) || 1; s.ux = ux / n; s.uy = uy / n; }
    }
    // Strahl: erstes Feld auf dem Weg. Ergebnis: Strecke bis dorthin und wie es weitergeht
    beamField(p, d, len) {
      if (d.flood || d.ride || p.bent >= 3) return null;
      const entry = (f, r) => { const X = p.ax - f.x, Y = (p.ay - f.y) / 0.75, vx = p.ux, vy = p.uy / 0.75, A = vx * vx + vy * vy, B = X * vx + Y * vy, C = X * X + Y * Y - r * r, D = B * B - A * C; if (D < 0) return null; const q = (-B - Math.sqrt(D)) / A; return C <= 0 ? -1 : q > 0 ? q : null; };
      let best = null;
      for (const f of this.fields(p.a, 'mir')) { const q = entry(f, f.mir.r); if (q != null && q >= 0 && q < len && (!best || q < best.q)) best = { q, f, mir: true }; }
      if (!p.mag) for (const f of this.fields(p.a, 'mag')) {
        const rx = f.x - p.ax, ry = f.y - p.ay, al = rx * p.ux + ry * p.uy; if (al > 0 && al < len && Math.abs(rx * p.uy - ry * p.ux) <= d.w) continue; // trifft ihn ohnehin
        let q = entry(f, f.mag.r); if (q === -1) q = Math.min(12, len * 0.3); if (q != null && q < len && (!best || q < best.q)) best = { q, f };
      }
      return best;
    }
    // Magnetsalve loslassen
    magFire(a, d) {
      const m = a.mag, t = this.t; a.mag = null; if (!m) return;
      const foes = this.foesOf(a); if (!foes.length) return;
      const g = foes.filter(f => m.by.has(f)).sort((x, y) => m.by.get(y) - m.by.get(x))[0] || foes.sort((x, y) => dist(x, a) - dist(y, a))[0];
      const st = MAG_STEP(m.dmg, a.maxHp), l = Math.hypot(g.x - a.x, g.y - a.y) || 1, at = q => q[0] + (q[1] - q[0]) * st / 9; a.lungeT = t; a.lungeX = Math.sign(g.x - a.x); a.lungeY = 0;
      this.shots.push({ ball: at(d.ball), boom: at(d.boom), step: st, total: a.dmg * d.mult + m.dmg, a, def: d, k: d.k, x: a.x, y: a.y, ox: a.x, oy: a.y, ux: (g.x - a.x) / l, uy: (g.y - a.y) / l, t0: t });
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
        const s = this.shots[i], d = s.def, sp = s.sp || d.speed, n = Math.max(1, Math.ceil(sp * dt / 5)), q = sp * dt / n; let hit = false, gone = false;
        if (s.ox == null) { s.ox = s.x; s.oy = s.y; }
        for (let j = 0; j < n && !hit; j++) {
          s.x += s.ux * q; s.y += s.uy * q; this.bendShot(s, q);
          if (s.free) { // umgelenktes oder abgepralltes Geschoss: trifft den ersten Gegner
            const o = this.rocks.find(o => o.until > this.t && Math.hypot(o.x - s.x, (o.y - s.y) / 0.75) <= o.r + 2), f = this.foesOf(s.a).find(f => ell(f.x, f.y, s.x, s.y) <= 10); s.left -= q;
            if (f) { const hd = this.hitUnit(s.a, f, s.dmg, d, { fx: 1 }), t = this.t; if (d.stun && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); f.kb = null; f.dash = null; } }
            else if (o) this.hitObst(o, s.dmg, s.a, s.k);
            if (f || o || s.left <= 0) { gone = true; break; } continue;
          }
          if (d.spear) { this.spearMove(s, d, q); if (s.left <= 0) break; continue; }
          if (d.pierce) { this.pierceHits(s, d); continue; }
          hit = this.foesOf(s.a).some(f => ell(f.x, f.y, s.x, s.y) <= (d.touch || Math.max(12, (s.ball || 0) * 0.8 + 5))) || this.rocks.some(o => o.until > this.t && Math.hypot(o.x - s.x, (o.y - s.y) / 0.75) <= o.r + 4);
        }
        const R = s.boom || d.r, mul = (s.total != null ? s.total / s.a.dmg : d.mult * (s.base != null ? s.base / s.a.dmg : 1)) * (s.mul || 1); // abgeprallt: Schaden des ursprünglichen Schützen
        if (hit) {
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: s.k, x: s.x, y: s.y, r: R, t: this.t, shake: d.shake, big: true });
          this.area(s.a, s.x, s.y, R, mul, d.knock, d);
        } else if (d.spear) { if (s.left > 0) continue; this.events.push({ e: 'spearEnd', x: s.x, y: s.y, t: this.t }); }
        else if (!gone && s.x > V.x - 20 && s.x < V.x + V.w + 20 && s.y > V.y - 20 && s.y < V.y + V.h + 30) continue;
        this.shots.splice(i, 1);
      }
    }
    // Eisspeer: trifft jeden im Weg einmal und zieht ihn mit bis zum Ende des Flugs (nie über den Rand); wer hängen bleibt, wird losgelassen
    spearMove(s, d, q) {
      const t = this.t; s.on = s.on || new Map(); s.hit = s.hit || new Set(); s.left -= q;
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
    arenaWidth() { const e = this.arena.feet; if (e.e) return e.e[2] * 2; const x = e.p.map(q => q[0]); return Math.max(...x) - Math.min(...x); }
    // Spukball: trifft jeden Gegner im Weg genau einmal und betäubt ihn
    pierceHits(s, d) {
      const t = this.t; s.hit = s.hit || new Set();
      for (const f of this.foesOf(s.a)) {
        if (!f.alive || s.hit.has(f) || ell(f.x, f.y, s.x, s.y) > d.r) continue;
        s.hit.add(f); this.events.push({ e: 'strike', def: d, vis: d.vis, k: s.k, x: f.x, y: f.y, r: d.r, t, small: true });
        const hd = this.hitUnit(s.a, f, (s.base ?? s.a.dmg) * d.mult * (s.mul || 1), d, { fx: 1 });
        if (hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); f.kb = null; f.dash = null; }
        if (this.env) this.env.touch(s.k, f.x, f.y, d.r, s.a, d);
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
          if (t < z.armT) continue; // erst nach TRAP_ARM scharf
          let f = null, fd = z.r; // löst einmal aus: beim Gegner, der am nächsten an der Mitte steht
          for (const o of this.foesOf(a)) { const q = ell(o.x, o.y, z.x, z.y); if (q <= fd) { f = o; fd = q; } }
          if (!f) continue;
          this.zones.splice(i, 1); this.events.push({ e: 'trap', z, f, t, x: f.x, y: f.y });
          const luck = d.bigP ? this.rnd() : 1;
          if (d.mawP && luck < d.mawP) { // Bärenfalle: das Maul steigt aus dem Boden und schnappt nach 0,75 s zu
            f.st.stun = Math.max(f.st.stun || 0, t + 1); f.st.root = Math.max(f.st.root || 0, t + 1); f.kb = null; f.dash = null;
            this.events.push({ e: 'maw', f, x: f.x, y: f.y, t }); this.pending.push({ maw: true, at: t + 0.75, a, b: f, def: d }); continue;
          }
          const big = d.bigP && luck < d.mawP + d.bigP;
          if (d.bigP) this.events.push({ e: 'bearSnap', f, big, x: f.x, y: f.y, t });
          const hd = this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.5, small: !big, fix: big ? f.maxHp * d.big : 0 });
          if (d.root) f.st.root = Math.max(f.st.root || 0, t + d.root);
          if (hd > 0 && f.alive) {
            if (d.stunFor) { f.st.stun = Math.max(f.st.stun || 0, t + d.stunFor); f.st.root = Math.max(f.st.root || 0, t + d.stunFor); f.kb = null; f.dash = null; } // Falle betäubt
            if (d.burnAlways) f.st.burn = { until: t + 3.2, src: a }; // Glutfalle: verbrennt immer
          }
          if (d.trapCdBack && a.alive && (!a.duo || a.lastD === d)) { // ausgelöste Falle: Abklingzeit der Fallen-Attacke wird kürzer (Free for all: nur die Pause nach der Falle selbst)
            const m = a.moves.find(x => x.def === d || (x.def && x.def.n === d.n));
            if (m && !a.duo) { m.next -= d.trapCdBack; if (a.cur === m || a.moves.length === 1) a.next -= d.trapCdBack; } else a.next -= d.trapCdBack;
          }
          if (d.slow) this.slow(a, f, 3);
          continue;
        }
        if (d.move && a.tgt && a.tgt.alive) { const dx = a.tgt.x - z.x, dy = a.tgt.y - z.y, l = Math.hypot(dx, dy) || 1; z.x += dx / l * d.move * dt; z.y += dy / l * d.move * dt; }
        const foes = this.foesOf(a);
        if (d.blades) { this.bladeHits(z, foes); if (!(z.left > 0)) { this.zones.splice(this.zones.indexOf(z), 1); continue; } }
        if (d.pull) for (const f of foes) {
          if (f.elite) continue;
          const dd = ell(f.x, f.y, z.x, z.y); if (dd > z.r * 1.5 || dd < 2) continue;
          const ux = (z.x - f.x) / (Math.hypot(z.x - f.x, z.y - f.y) || 1), uy = (z.y - f.y) / (Math.hypot(z.x - f.x, z.y - f.y) || 1);
          const ox = f.x, oy = f.y; f.x += ux * d.pull * dt; f.y += uy * d.pull * dt; if (this.env) this.env.walls(f, ox, oy);
          if (d.pull < 0 && this.offEdge(f)) this.ringOut(f, a); else if (!(f.kb && f.kb.until > t)) this.clamp(f);
        }
        if (t >= z.next) {
          z.next += d.tick;
          if (this.env) this.env.touch(d.k || a.k, z.x, z.y, z.r * 0.8, a);
          if (d.teamHeal) { z.ring = t; for (const f of this.alive()) if ((f === a || (this.teams && f.team === a.team)) && !f.sh && f.hp < f.maxHp && ell(f.x, f.y, z.x, z.y) <= z.r) { this.heal(f, Math.max(1, Math.round(f.maxHp * d.teamHeal)), a); this.events.push({ e: 'allyHeal', a, f, t }); } } // Heilglocke
          const per = d.perTick ? a.dmg * d.mult : a.dmg * d.mult / Math.max(1, d.dur / d.tick), inside = foes.filter(f => ell(f.x, f.y, z.x, z.y) <= z.r);
          if (d.pool) { for (const f of inside) { this.addPoison(a, f); this.slow(a, f, 1.2); this.events.push({ e: 'poolTick', f, x: f.x, y: f.y, t }); } continue; } // Giftlache: nur Gift
          if (d.blades) continue; // Klingen treffen einzeln (bladeHits)
          if (d.storm) { // Gewittersturm: mehrere Blitze pro Takt, manche gezielt auf Gegner im Feld
            for (let i = 0; i < d.bolts; i++) {
              let px, py;
              if (inside.length && this.rnd() < d.aim) { const f = inside[Math.floor(this.rnd() * inside.length)]; px = f.x + (this.rnd() - 0.5) * 8; py = f.y + (this.rnd() - 0.5) * 6; }
              else { const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * z.r; px = z.x + Math.cos(ang) * rr; py = z.y + Math.sin(ang) * rr * 0.75; }
              this.events.push({ e: 'zstrike', storm: true, z, k: d.k, x: px, y: py, t });
              for (const f of foes) if (ell(f.x, f.y, px, py) <= d.sr) this.hitUnit(a, f, a.dmg * d.bolt, d, { fx: 0.15, small: true, area: true });
            }
          } else if (d.strike) { // Gewitter: ein Blitz trifft einen zufälligen Gegner im Feld (oder den Boden)
            const f = inside[Math.floor(this.rnd() * inside.length)];
            const px = f ? f.x : z.x + (this.rnd() - 0.5) * z.r * 1.6, py = f ? f.y : z.y + (this.rnd() - 0.5) * z.r;
            this.events.push({ e: 'zstrike', k: d.k, x: px, y: py, t });
            if (f) this.hitUnit(a, f, per * 2.2, d, { fx: 0.4, small: true, area: true });
          } else for (const f of inside) {
            this.hitUnit(a, f, per, d, { fx: 0.25, small: true, quiet: !d.lash, area: true }); if (d.lash) this.events.push({ e: 'lash', x: f.x, y: f.y, t });
            if (d.root) f.st.root = Math.max(f.st.root || 0, t + 0.6);
            if (d.slow) this.slow(a, f, 1);
          }
        }
      }
    }
    // Klingenwirbel: eine Klinge trifft, wenn sie am Gegner vorbeikommt; macht sie Schaden, ist sie weg
    bladeHits(z, foes) {
      const t = this.t, d = z.def, a = z.a, n = d.blades;
      if (t - z.t0 < 0.35) return; // erst alle Klingen zeigen, dann treffen sie
      for (const f of foes) {
        if (!(z.left > 0) || !a.alive) break;
        if (!f.alive || ell(f.x, f.y, z.x, z.y) > z.r || t - (z.last.get(f) ?? -9) < 0.2) continue;
        const ang = Math.atan2((f.y - z.y) / 0.55, f.x - z.x);
        const i = z.on.findIndex((on, j) => { if (!on) return false; const q = bladeAng(t, j, n) - ang; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < 0.35; });
        if (i < 0) continue;
        z.last.set(f, t);
        if (!(this.hitUnit(a, f, a.dmg * d.mult, d, { fx: 0.25, small: true }) > 0)) continue; // geblockt oder ausgewichen: Klinge bleibt
        z.on[i] = false; z.left--;
        this.events.push({ e: 'blade', x: (f.x + z.x) / 2, y: (f.y + z.y) / 2, t });
      }
      if (z.left > 0 || !a.alive) return;
      const { cd, m } = z.cd, nx = t + cd * (a.st.slow > t ? 1.4 : 1) * (a.st.para > t ? PARA_CD : 1) * (0.85 + this.rnd() * 0.3);
      if (m && a.moves.length > 1 && !a.duo) { m.next = nx; if (a.cur === m) a.next = nx; } else a.next = nx;
    }
    // Faktor für erlittenen Schaden: Jarry (Teamplatz 2) und Klingenwirbel (solange Klingen kreisen)
    guardOf(b) {
      let g = b.guard || 1;
      for (const z of this.zones) if (z.a === b && z.left > 0) { g *= 1 - z.def.bladeCut; break; }
      if (this.magOn(b)) g *= 1 - b.mag.d.cut; // Magnetsalve
      return g;
    }
    magOn(f) { return !!f.mag && f.alive && f.mag.until > this.t; }
    isFoe(a, b) { return a !== b && (!this.teams || a.team !== b.team); }
    // Zwei Attacken: die bereite (in Reichweite) bevorzugen, sonst die als Nächstes bereite; Werte auf den Kämpfer legen
    pickMove(f) {
      const t = this.t, d = f.tgt && f.tgt.alive ? dist(f, f.tgt) : Infinity;
      let m = f.moves.find(x => x.next <= t && d <= x.trig);
      if (!m) m = f.moves.reduce((a, b) => b.next < a.next ? b : a);
      f.cur = m; f.next = m.next;
      if (m.own && f.mew) return; // Mew würfelt seine eigene Attacke selbst
      f.k = m.k; f.def = m.def; f.cd = m.cd; f.trig = m.trig; f.tier = m.def.tier;
    }
    // Free for all: nach jedem Einsatz (und dessen Abklingzeit) entscheidet der Zufall, welche der beiden Attacken kommt
    rollMove(f) {
      let m = f.moves[this.rnd() < 0.5 ? 0 : 1]; if ((m.def.arch === 'mirror' || m.def.arch === 'taunt') && f.mirNext > this.t + 0.6) m = f.moves.find(x => x !== m) || m;
      f.cur = m; f.k = m.k; f.def = m.def; f.cd = m.cd; f.trig = trigOf(m.def, m.k); f.tier = m.def.tier;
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
      const d = (a.def.full && rnd() < a.def.full) || a.vtN > 0 || (a.item === 'lens' && isBeam(a.def) && rnd() < LENS_P) ? { ...a.def, vt: true } : a.def; if (a.vtN > 0) a.vtN--; // Lansatbeere: vtN Angriffe sicher // vt: dieser Einsatz ist ein Volltreffer
      let b = a.tgt; a.lastD = a.def;
      a.next = t + a.cd * (a.st.slow > t ? 1.4 : 1) * (a.st.para > t ? PARA_CD : 1) * (0.85 + rnd() * 0.3); // Lähmung: 30 % längere Abklingzeit
      a.keepMove = false;
      if (d.charges && !(a.mew && (!a.cur || a.cur.own))) { // Aufladungen: gespeicherte Einsätze, jede lädt für sich nach (tat = Zeitpunkt, an dem alle wieder voll sind)
        const cd = a.next - t, T = a.tat = a.tat || {}; T[d.n] = Math.max(t, T[d.n] || 0) + cd; a.next = Math.max(t + CHARGE_GAP, T[d.n] - cd * (d.charges - 1)); a.keepMove = a.next < t + CHARGE_GAP + 0.01; // Free for all: die zweite Aufladung folgt direkt
      }
      a.lungeT = t; a.castN = (a.castN || 0) + 1;
      if (a.st.conf) { a.st.conf = false; if (rnd() < 0.5) { this.events.push({ e: 'confused', a, t }); this.hitUnit(a, a, a.dmg * 0.5, d, { fx: 0, self: true }); return; } }
      if (d.blades) { a.bladeCd = { cd: a.cd, m: a.cur }; a.next = Infinity; } // Klingenwirbel: Abklingzeit startet erst nach der letzten Klinge
      if (d.arch === 'magsalve') {
        a.mag = { t0: t, until: t + d.hold, r: d.field * this.arenaWidth(), dmg: 0, by: new Map(), d }; a.holdUntil = t + d.hold; a.busyUntil = t + d.hold + 0.1; a.kb = null; a.dash = null;
        this.events.push({ e: 'magStart', f: a, t }); this.pending.push({ magEnd: true, at: t + d.hold, a, b, def: d }); return;
      }
      if (d.wind) { // Konter: ausholen und verlorene KP zählen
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
        const hold = t + d.chargeT + (d.arch === 'beam' ? d.delay || 0.3 : 0);
        a.holdUntil = hold; a.busyUntil = t + d.chargeT;
        if (d.hover) { a.hovT0 = t; a.holdUntil = a.hovT1 = a.flyUntil = t + d.chargeT + d.delay; a.kb = null; a.dash = null; } // Himmelssturz: hoch in der Luft, kein Rückstoß
        this.events.push({ e: 'charge', a, def: d, k: d.k || a.k, t0: t, t1: hold, tc: t + d.chargeT });
        this.pending.push({ chargeEnd: true, at: t + d.chargeT, a, b, def: d, k: a.k });
        return;
      }
      this.launch(a, b, d);
    }
    // Zielen und auslösen (bei Strahl-Attacken erst nach dem Aufladen)
    launch(a, b, d) {
      const t = this.t, rnd = this.rnd;
      let aimX = d.self ? a.x : b.x, aimY = d.self ? a.y : b.y;
      if (d.lob) { const T = 0.15 + Math.hypot(b.x - a.x, b.y - a.y) / d.lob; [aimX, aimY] = this.clampXY(b.x + (b.vx || 0) * T * 0.8, b.y + (b.vy || 0) * T * 0.8, 0.97); } // langsamer Wurf: dorthin, wo das Ziel gleich ist
      const dd = Math.hypot(aimX - a.x, aimY - a.y);
      const bd = Math.hypot(b.x - a.x, b.y - a.y), ux = bd ? (b.x - a.x) / bd : 1, uy = bd ? (b.y - a.y) / bd : 0; // Richtung zum Ziel (auch bei Flächen um sich selbst, z. B. Gigaschlag)
      let delay;
      if (d.arch === 'proj' && d.pspeed) delay = (d.delay || 0.1) + dd / d.pspeed; // eigenes Tempo (z. B. Klingenwurf)
      else if (d.arch === 'proj') delay = a.k === 'electric' ? 0.15 : a.k === 'fighting' ? 0.25 + dd / PSPEED.fighting : 0.12 + dd / (PSPEED[a.k] || 150);
      else if (d.from === 'proj') delay = 0.15 + dd / (d.lob || 140);
      else if (d.arch === 'melee') delay = d.rush || (d.dash ? 0.3 : 0.18) + (d.windup || 0);
      else delay = d.delay || 0.3;
      if (d.blink && b) { // Hinterhalt: sofort hinter das Ziel (von dir aus gesehen) teleportieren
        const [nx, ny] = this.clampXY(b.x + ux * 13, b.y + uy * 10, 0.97);
        this.events.push({ e: 'blink', x0: a.x, y0: a.y, x1: nx, y1: ny, t });
        a.x = nx; a.y = ny; a.dash = null; a.kb = null;
      }
      if (d.dash) { const stop = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - 16); a.dash = { x: a.x + ux * stop, y: a.y + uy * stop, until: t + Math.min(delay, 0.28) }; }
      if (d.lift && b) this.float(b, delay); // Telekinese: Ziel schwebt bis zum Aufprall
      if (d.leap) { const stop = Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - 10); a.dash = { x: a.x + ux * stop, y: a.y + uy * stop, until: t + delay }; a.leapT0 = t; a.leapT1 = t + delay; } // Sprung aufs Ziel
      let ex, ey;
      if (d.arch === 'dashline') { // durch das Ziel hindurch rasen, im Ring bleiben
        const far = d.len * (this.env ? this.env.night(a) : 1); ex = a.x + ux * far; ey = a.y + uy * far;
        [ex, ey] = this.clampXY(ex, ey);
        a.dash = { x: ex, y: ey, until: t + delay };
        if (d.drag) a.drag = { until: t + delay, w: d.w, ux, uy, on: new Map() }; // Vielender: nimmt Gegner auf den Hörnern mit
      }
      a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
      if (d.arch === 'sphere' || d.arch === 'judgment') a.holdUntil = t + delay; if (d.arch === 'judgment' || d.salvo) a.busyUntil = t + delay; // bleibt zum Aufladen stehen
      if (d.haste) a.st.haste = t + d.haste;
      if (d.rage) a.rageN = (a.rageN || 0) + 1; // Drachenzorn: zählt Einsätze in diesem Kampf
      if (d.evade) a.st.evade = { until: t + delay + d.evade, p: d.evadeP || 0.5 }; // Trugbild: weicht während und kurz nach dem Einsatz oft aus // Klingenwurf: kurz doppelt so schnell
      if (d.bubble) { a.st.bubble = t + d.bubble; this.events.push({ e: 'bubble', f: a, t }); } // Projektilschild
      let at = null; if (d.stones) { const w = rnd() * Math.PI; at = [[aimX, aimY]]; for (let i = 1; i < d.stones; i++) { const q = w + (i - 1) * Math.PI + (rnd() - 0.5) * 0.9; at.push(this.clampXY(aimX + Math.cos(q) * 30, aimY + Math.sin(q) * 22, 0.95)); } } // Felsgrab: wo die Felsen fallen
      const castEv = { e: 'cast', at, a, b, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: aimX, by: aimY, ux, uy, t0: t, t1: t + delay }; this.events.push(castEv);
      if (a.item === 'lifeorb') { const r = Math.max(1, Math.round(a.maxHp * 0.02)); a.orbLost = (a.orbLost || 0) + Math.min(r, a.hp); this.hurt(a, r, 'orb', a); } // Lebensorb-Rückstoß
      if (d.vanish && a.alive) { a.sh = { t0: t, until: t + d.vanish, hit: t + delay, x: a.x, y: a.y, b, side: ux < 0 ? -1 : 1, heal: 0 }; a.kb = null; a.dash = null; a.moving = false; } // versinkt im Boden
      this.pending.push({ spots: at, at: t + delay, t0: t, c: castEv, a, b, def: d, k: a.k, x: aimX, y: aimY, ax: a.x, ay: a.y, ux, uy, ex, ey });
      for (let i = 1; i < (d.volley || 0); i++) { // Salve: weitere Geschosse kurz nacheinander aufs selbe Ziel
        const t0 = t + i * (d.vgap || 0.1);
        this.events.push({ e: 'cast', a, b, def: d, k: a.k, tier: d.tier, ax: a.x, ay: a.y, bx: aimX, by: aimY, ux, uy, t0, t1: t0 + delay });
        this.pending.push({ at: t0 + delay, t0, c: this.events[this.events.length - 1], a, b, def: d, k: a.k, x: aimX, y: aimY, ax: a.x, ay: a.y, ux, uy });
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
      if (!d.self && !d.lob && d.arch !== 'judgment' && !(b.st.para > t) && !(b.st.root > t) && !(b.liftUntil > t) && rnd() < Math.min(0.55, 0.28 * b.mspd / 26)) {
        const sd = rnd() < 0.5 ? 1 : -1;
        b.dodgeUntil = t + 0.12 + rnd() * 0.1 + Math.min(0.3, delay * 0.6); b.dodgeX = -uy * sd; b.dodgeY = ux * sd;
      }
    }
    // Schweben (v191: gilt für alles, was hochhebt): kann nicht laufen, nicht angreifen, nicht weggestoßen oder mitgezogen werden, nimmt weiter Schaden
    float(f, dur, keep) { const t = this.t; if (!f.alive || f.sh || this.magOn(f)) return; dur = fxDur(f, dur); if (!(f.floatUntil > t)) f.floatT0 = t; f.floatUntil = Math.max(f.floatUntil || 0, t + dur); f.liftUntil = Math.max(f.liftUntil || 0, f.floatUntil); if (!keep) f.kb = null; f.dash = null; }
    knock(b, ux, uy, k, src) { if (!k || !b.alive || b.sh || b.flyUntil > this.t || b.floatUntil > this.t || unmoved(b) || this.magOn(b)) return; k *= (this.arena.kb || 1) * (this.env ? this.env.kb(b) : 1) * (k > 0 ? KB_PUSH * (src && src.knockUp ? src.knockUp.push : 1) : 1); b.kb = { vx: ux * k / 0.28, vy: uy * k / 0.28, until: this.t + 0.28, src }; }
    // Volltreffer: Abklingzeit der Attacke sinkt um 1 s (Klingenwirbel: die Pause nach der letzten Klinge)
    fullHit(a, b, def) {
      this.events.push({ e: 'full', a, b, x: b.x, y: b.y, t: this.t });
      if (def.blades) { const z = this.zones.find(z => z.def === def); if (z && z.cd) z.cd.cd = Math.max(0.2, z.cd.cd - VT.cd); return; }
      if (a.duo || a.moves.length < 2) { if (a.lastD && a.lastD.n === def.n) a.next -= VT.cd; return; }
      const m = a.moves.find(x => x.def && x.def.n === def.n); if (m) { m.next -= VT.cd; if (a.cur === m) a.next = m.next; }
    }
    // Verlangsamen. Trainer Grusha: 33 % Chance, den Gegner stattdessen einzufrieren (einmal pro Attacke und Ziel ausgelost)
    slow(a, f, dur) {
      const t = this.t; if (!f.alive) return;
      if (a && a.freezeP && a !== f && this.once(a, 'frz', f) && this.rnd() < a.freezeP) {
        const u = t + FREEZE_T; f.st.stun = Math.max(f.st.stun || 0, u); f.st.root = Math.max(f.st.root || 0, u); f.st.frost = Math.max(f.st.frost || 0, u); f.st.iced = u; f.dash = null;
        this.events.push({ e: 'freeze', f, x: f.x, y: f.y, t }); return;
      }
      if (f.st.iced > t || f.item === 'boots') return; // gerade eingefroren statt verlangsamt; Turbotreter
      f.st.slow = Math.max(f.st.slow || 0, t + dur);
    }
    // Trainer-Chancen: je Attacke und Ziel nur einmal würfeln (Zonen treffen sonst viel öfter als ein Geschoss)
    once(a, k, f) { const o = a[k]; if (!o || o.n !== a.castN) a[k] = { n: a.castN, s: new Set() }; if (a[k].s.has(f)) return false; a[k].s.add(f); return true; }
    // Gedankenwelle: alle Abklingzeiten des Ziels verlängern sich; bereite Attacken müssen neu warten
    delayAll(f, s) { const t = this.t; s = Math.round(fxDur(f, s) * 10) / 10; f.pushN = (f.pushN || 0) + 1; f.next = Math.max(f.next, t) + s; if (f.moves.length > 1 && !f.duo) for (const m of f.moves) m.next = Math.max(m.next, t) + s; this.events.push({ e: 'delay', f, s, x: f.x, y: f.y, t }); }
    // 1 Stapel Gift mehr (wie der Typ-Effekt von Finsternis)
    addPoison(a, b) { const t = this.t; if (!b.alive) return; const p = b.st.poison && b.st.poison.until > t ? b.st.poison.stacks : 0; b.st.poison = { until: t + 5.2, stacks: p + 1, src: a }; }
    // Traumfresser: taucht genau dort wieder auf, wo es verschwunden ist, und heilt sich dabei
    surface(f) { const s = f.sh; f.sh = null; f.x = s.x; f.y = s.y; f.riseT = this.t; f.kb = null; f.dash = null; if (s.heal > 0) this.heal(f, s.heal); this.events.push({ e: 'rise', f, x: f.x, y: f.y, t: this.t }); }
    ringOut(f, src) {
      if (!f.alive || f.sh) return;
      f.fallT = this.t; f.kb = null;
      if (src && src !== f) src.rings = (src.rings || 0) + 1;
      this.events.push({ e: 'ringout', f, a: src, x: f.x, y: f.y, t: this.t, abyss: f.abyssT === this.t });
      this.hurt(f, f.hp, 'fall', src);
    }
    hitUnit(a, b, base, def, o = {}) {
      if (!b.alive || b.sh) return 0;
      const t = this.t, rnd = this.rnd;
      if (!o.self && !o.pop && a !== b && b.st.bubble > t) { // Projektilschild blockt den Angriff ganz und platzt
        b.st.bubble = 0; this.events.push({ e: 'pop', f: b, t, x: b.x, y: b.y });
        for (const f of this.foesOf(b)) if (ell(f.x, f.y, b.x, b.y) <= POP_R) this.hitUnit(b, f, b.dmg * POP_MUL, { k: b.k, tier: 1 }, { pop: true, small: true, area: true });
        return 0;
      }
      if (!o.self && a !== b && b.st.evade && b.st.evade.until > t && rnd() < b.st.evade.p) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); return 0; } // ausgewichen: kein Schaden
      if (b.item === 'cloak' && !o.self && a !== b && rnd() < CLOAK_P) { this.events.push({ e: 'evade', f: b, t, x: b.x, y: b.y }); return 0; } // Düsterumhang
      if (!o.self && a !== b && b.deflect && !b.deflected) { b.deflected = true; this.events.push({ e: 'deflect', f: b, t, x: b.x, y: b.y }); return 0; } // Jasmin: erster Treffer prallt ab
      let d = base * (0.9 + rnd() * 0.2), crit = false, weak = false;
      if (!o.self) {
        if (a.ck === 'normal' && (def.k || a.k) === 'normal') d *= 1.1; // v182: Farblos-Pokémon mit Farblos-Attacke +10 %
        if (a.ck === 'dark') { const z = this.zones.find(z => z.def.gloom && z.until >= t); if (z) d *= 1 + z.def.gloom; } // Finsternis liegt über der Arena: alle Finsternis-Pokémon +10 % (nicht stapelbar)
        if (b.weak.includes(a.type)) { d *= 1.5 * (a.item === 'belt' ? 1.2 : 1); weak = true; }
        if (b.resist.includes(a.type)) d *= 0.8;
        if (def.vt) { d *= VT.dmg; crit = true; if (!def.vtDone) { def.vtDone = true; this.fullHit(a, b, def); } }
        if (def.dbl && rnd() < def.dbl) { d *= 2; crit = true; } // z. B. Schattenklaue: Chance auf doppelten Schaden
        if (a.st && a.st.rally && a.st.rally.until > t) d *= a.st.rally.mul; // Drachenbrüllen
        if (a.st && a.st.power && a.st.power.until > t) d *= a.st.power.mul; // Lydzibeere
        if (a.boostK && a.boostK[def.k || a.k]) d *= 1 + a.boostK[def.k || a.k]; // Energie-Booster: +10 % je Energie auf Attacken ihres Typs
      }
      if (!o.self && this.env) d *= this.env.dmg(a, b, def.k || a.k); // Wetter, Höhe
      if (!o.self && def.trDmg) d *= def.trDmg; // Schwarzgurt-Lee: Attacken mit Rückstoß
      if (!o.self && a.item === 'metronome') d *= 1 + METRO_UP * (a.castN || 0); // Metronom: zählt jede eingesetzte Attacke dieses Kampfes
      if (!o.self && a.rage) d *= 1 + a.rage; // Siegfried: Bonus aus K.o.s dieses Kampfes
      if (o.fix > d) { d = o.fix; crit = true; } // Bärenfalle: fester Anteil der max. KP
      d *= this.guardOf(b); // Jarry, Klingenwirbel
      if (o.area && b.item === 'areaguard') d *= AREA_CUT; // Flächenschutz
      if (b.st.shield > t) d *= 0.7;
      const ia = b.st.iceArmor; // Zapfenpanzer: die nächsten Treffer schwächer, dann zerbricht er
      if (!o.self && a !== b && ia && ia.until > t && ia.n > 0) { d *= 1 - ia.cut; if (--ia.n <= 0) { ia.z.until = t; b.st.iceArmor = null; this.events.push({ e: 'armorBreak', f: b, t, x: b.x, y: b.y }); } }
      d = Math.max(1, Math.round(d));
      this.events.push({ e: 'hit', a, b, k: a.k, d, crit, weak, self: !!o.self, small: !!o.small, quiet: !!o.quiet, tier: def.tier, t, x: b.x, y: b.y });
      this.hurt(b, d, crit ? 'crit' : 'hit', a);
      if (!o.self && o.fx) this.typeEffect(a, b, d, o.fx, def.k || a.k, def.typeP);
      if (!o.self && def.para && b.alive && rnd() < def.para) this.paralyze(b);
      if (a.floatP && !o.self && !o.pop && a !== b && b.alive && this.once(a, 'flt', b) && rnd() < a.floatP) { this.float(b, 1.5); this.events.push({ e: 'lifted', f: b, t, x: b.x, y: b.y }); } // Sabrina
      if (!o.self && def.paraFix && def.arch === 'melee' && b.alive) this.paralyze(b, def.paraFix); // Bisse, Krabbhammer (Flächen: area)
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
    paralyze(b, dur = PARA_DUR) { const t = this.t; if (this.magOn(b)) return; if (!(b.st.para > t)) this.events.push({ e: 'para', f: b, t }); b.st.para = Math.max(b.st.para || 0, t + dur); } // dur: kürzere Lähmung (z. B. Hammer 2 s)
    // Heilt das nächste andere eigene Pokémon (nie sich selbst; ohne Verbündete: nur Schaden)
    allyHeal(a, pct) {
      const al = this.alive().filter(f => f !== a && (this.teams ? f.team === a.team : false));
      if (!al.length) return;
      const f = al.reduce((m, x) => dist(x, a) < dist(m, a) ? x : m);
      this.events.push({ e: 'allyHeal', a, f, t: this.t });
      this.heal(f, Math.round(f.maxHp * pct), a);
    }
    // v120: Typ-Effekte treten bei jedem Treffer zu genau TYPE_P (20 %) ein, dann in voller Stärke (Einfrieren bei Eis: 60 % davon)
    typeEffect(a, b, d, ch, k = a.k, p = TYPE_P) {
      const t = this.t, rnd = this.rnd;
      if (!(ch > 0) || rnd() >= (p ?? TYPE_P)) return; // p: eigene Chance einer Attacke (z. B. Glut 50 %)
      ch = 1; if (this.magOn(b) && ['fire', 'water', 'ice', 'electric', 'psychic', 'dark'].includes(k)) return;
      switch (k) {
        case 'fire': if (b.alive) b.st.burn = { until: t + 3.2, src: a }; break; // Verbrennung: 5 % max. KP pro Sekunde, erneut = nur länger
        case 'water': this.slow(a, b, 4); break;
        case 'ice': this.slow(a, b, 4); if (b.alive && rnd() < 0.6) { b.st.root = Math.max(b.st.root || 0, t + 0.4); b.st.frost = Math.max(b.st.frost || 0, t + 0.4); } break; // kann kurz einfrieren (0,4 s)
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
      if (this.env) this.env.touch(def.k || a.k, x, y, r, a, def);
      for (const o of [...this.rocks]) if (o.hp > 0 && Math.hypot(o.x - x, (o.y - y) / 0.75) <= r + o.r) this.hitObst(o, a.dmg * mult * 0.8, a, def.k || a.k); // Flächen beschädigen Hindernisse
      for (const f of this.foesOf(a)) {
        const dd = ell(f.x, f.y, x, y); if (dd > r) continue; if (extra.seen) { if (extra.seen.has(f)) continue; extra.seen.add(f); }
        const fall = def.flat ? 1 : 1 - 0.4 * (dd / r), m = extra.lifted === f ? 1.25 : 1;
        const hd = this.hitUnit(a, f, a.dmg * mult * fall * m, def, { fx: 0.5, small: true, area: true }); if (def.burnHit && hd > 0 && f.alive && !this.magOn(f)) f.st.burn = { until: this.t + 3.2, src: a }; if (def.poisonAll && hd > 0) this.addPoison(a, f); if (def.cdPlus && hd > 0 && f.alive) this.delayAll(f, def.cdPlus);
        const l = Math.hypot(f.x - x, f.y - y) || 1; this.knock(f, (f.x - x) / l || (this.rnd() - 0.5), (f.y - y) / l, knock || 0, a);
        if (def.stun && def.arch === 'aoe' && hd > 0 && f.alive && !this.magOn(f)) { f.st.stun = Math.max(f.st.stun || 0, this.t + def.stun); f.st.root = Math.max(f.st.root || 0, this.t + def.stun); f.dash = null; } // Felsgrab: betäubt, der Rückstoß läuft noch aus
        if (def.root) f.st.root = this.t + (typeof def.root === 'number' ? def.root : 0.6);
        if (def.paraFix && f.alive) this.paralyze(f, def.paraFix);
        if (def.slowFor && f.alive) this.slow(a, f, def.slowFor); // z. B. Erdbeben: kurz verlangsamt // Hammer-Attacken: lähmen sicher für kurze Zeit
        if (def.floatFor && hd > 0 && f.alive) { this.float(f, def.floatFor); this.events.push({ e: 'lifted', f, t: this.t, x: f.x, y: f.y }); } // Zukunftssicht: kurz schweben, ohne Absturzschaden
        if (def.levitate && f.alive) { // Schwebebann: hochheben, festhalten, nach Ablauf herunterschmettern
          this.float(f, def.levitate);
          this.pending.push({ slamUnit: f, at: f.floatUntil, a, def });
        }
        n++;
      }
      return n;
    }
    resolve(p) {
      if (p.maw) { // Bärenfalle: verschlungen, auch durch Fokusband und Schilde hindurch ('fall')
        const f = p.b; if (!f.alive) return;
        f.mawT = this.t; f.invulnUntil = 0; f.sh = null; this.hurt(f, f.hp, 'fall', p.a); return;
      }
      if (p.treeHit) { // umgestürzter Baum: 20 % der max. KP Schaden und 0,5 s betäubt, egal welches Team
        const t = this.t;
        for (const f of this.alive()) {
          const along = (f.x - p.x) * p.dir; if (along < -4 || along > TREE_LEN || Math.abs(f.y - p.y) > 11) continue;
          const dmg = Math.max(1, Math.round(f.maxHp * TREE_DMG)); this.hurt(f, dmg, 'tree', null);
          if (f.alive) { f.st.stun = Math.max(f.st.stun || 0, t + TREE_STUN); f.st.root = Math.max(f.st.root || 0, t + TREE_STUN); f.kb = null; f.dash = null; }
        }
        this.events.push({ e: 'treeland', x: p.x + p.dir * TREE_LEN * 0.6, y: p.y, t, stone: !!p.stone, shroom: !!p.shroom });
        return;
      }
      const { a, b, def: d } = p, t = this.t;
      if (p.bomb) { // Tremendous Bomb: Explosion an der Trefferstelle, löst selbst keine weitere aus
        this.events.push({ e: 'strike', def: d, vis: d.vis, k: d.k, x: p.x, y: p.y, r: d.r, t, shake: d.shake });
        this.bombing = true; this.area(a, p.x, p.y, d.r, d.mult, 0, d); this.bombing = false; return;
      }
      if (p.chargeEnd) { // fertig aufgeladen: aufs Ziel, ist es weg, auf den nächsten Gegner
        if (!a.alive || a.sh) return;
        const g = b.alive && !b.sh ? b : this.foesOf(a).sort((x, y) => dist(x, a) - dist(y, a))[0]; if (!g) return;
        const k = a.k; a.k = p.k; a.lungeT = t; this.launch(a, g, d); a.k = k; return; // a.k: Attacke des Aufladens, nicht die inzwischen gewählte
      }
      if (p.slamUnit) { const u = p.slamUnit; if (!u.alive) return; this.events.push({ e: 'strike', def: d, vis: 'slam', k: d.k, x: u.x, y: u.y, r: 14, t, small: true }); this.hitUnit(a, u, a.dmg * d.slam, d, { fx: 0.5, area: true }); u.st.root = t + 0.5; return; }
      if (p.soul) { // Seelenketten: Karte fügt sich zusammen, Ziel verliert einen festen Anteil seiner max. KP
        if (!b.alive) return;
        if (b.deflect && !b.deflected) { b.deflected = true; this.events.push({ e: 'deflect', f: b, t, x: b.x, y: b.y }); return; }
        let dmg = b.maxHp * d.pct; if (b.st.shield > t) dmg *= 0.7; dmg *= this.guardOf(b);
        dmg = Math.max(1, Math.round(dmg));
        this.events.push({ e: 'strike', def: d, vis: 'soulSnap', k: d.k, x: b.x, y: b.y, r: 16, t, big: true, shake: d.shake, flash: d.flash });
        this.events.push({ e: 'hit', a, b, k: a.k, d: dmg, crit: false, weak: false, self: false, small: false, quiet: false, tier: d.tier, t, x: b.x, y: b.y });
        this.hurt(b, dmg, 'hit', a);
        if (b.alive) this.typeEffect(a, b, dmg, 1, 'psychic');
        return;
      }
      if (p.sub) { // einzelner Einschlag eines Regens
        this.events.push({ e: 'strike', def: d, vis: p.vis || d.vis, k: d.k, x: p.x, y: p.y, r: d.sr, t, small: true });
        const n = this.area(a, p.x, p.y, d.sr, p.mult ?? d.mult, p.knock ?? d.knock, d);
        if (d.healHit && n) this.heal(a, Math.max(1, Math.round(a.maxHp * d.healHit))); // Urteilskraft: jedes Licht, das trifft, heilt Arceus
        return;
      }
      if (p.final) {
        const f = d.final;
        this.events.push({ e: 'strike', def: d, vis: f.vis, k: d.k, x: p.x, y: p.y, r: f.r, t, big: true, shake: d.shake, flash: d.flash });
        const n = this.area(a, p.x, p.y, f.r, f.mult, f.knock, d);
        if (d.heal && n) this.heal(a, Math.round(a.maxHp * d.heal));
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
          const rock = this.rocks.find(o => { const vx = p.x - p.ax, vy = p.y - p.ay, L = vx * vx + vy * vy || 1, q = Math.max(0, Math.min(1, ((o.x - p.ax) * vx + (o.y - p.ay) * vy) / L)); return Math.hypot(p.ax + vx * q - o.x, p.ay + vy * q - o.y) < o.r; });
          if (rock) { this.events.push({ e: 'blocked', k: a.k, x: rock.x, y: rock.y, t }); if (this.env) { this.env.touch(d.k || a.k, rock.x, rock.y, 4, a, d); if (rock.mirror) this.env.mirror(rock, a, d, a.dmg * (d.mult ?? 1)); } this.hitObst(rock, a.dmg, a, d.k || a.k); return; }
          if (this.env) { this.env.touch(d.k || a.k, p.x, p.y, 6, a, d); if (b.alive && this.rnd() < this.env.hide(b)) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; } } // hohes Gras und Dampf verstecken
          if (!b.alive || (!d.sure && (Math.hypot(b.x - p.x, b.y - p.y) > HIT_R || this.rnd() < BASE_MISS))) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; }
          const hd = this.hitUnit(a, b, a.dmg * (d.mult ?? 1), d, { fx: 1 }); hits = 1;
          if (d.stun && hd > 0 && b.alive) { b.st.stun = Math.max(b.st.stun || 0, t + d.stun); b.st.root = Math.max(b.st.root || 0, t + d.stun); b.kb = null; b.dash = null; } // betäubt (z. B. Steinwurf)
          break;
        }
        case 'melee': {
          if (d.back && a.alive && !(a.st.stun > t)) { a.kb = null; a.dash = { x: p.ax, y: p.ay, until: t + d.back }; a.leapT0 = t; a.leapT1 = a.flyUntil = t + d.back; } // Kehrtwende: zurück durch die Luft, auch wenn der Treffer danebengeht
          if (!b.alive || dist(a, b) > (d.range || 34) + 16 || (!p.nth && this.rnd() < BASE_MISS)) { this.events.push({ e: 'miss', a, b, k: a.k, x: b.x, y: b.y, t }); return; }
          const nth = p.nth || 0, cn = d.claw ? p.cn || d.claw[0] + Math.floor(this.rnd() * (d.claw[1] - d.claw[0] + 1)) : 1; if (nth + 1 < cn) this.pending.push({ ...p, at: t + 0.13, nth: nth + 1, cn }); // Kratzfurie: 3 bis 5 Hiebe, Rückstoß erst beim letzten
          const l = dist(a, b) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: b.x, y: b.y, ax: a.x, ay: a.y, ux, uy, alt: ((a.castN || 0) + nth) % 2, r: 12, t, shake: d.shake });
          this.hitUnit(a, b, a.dmg * d.mult * (d.lowBonus && b.hp < b.maxHp * 0.5 ? 1 + d.lowBonus : 1) * (d.rage ? 1 + d.rage * Math.max(0, (a.rageN || 1) - 1) : 1), d, { fx: 1, small: !!d.claw }); if (nth + 1 >= cn) this.knock(b, ux, uy, d.knock, a); hits = 1; if (this.env) this.env.touch(d.k || a.k, b.x, b.y, 8, a, d);
          if (d.stun && b.alive) { b.st.stun = Math.max(b.st.stun || 0, t + d.stun); b.st.root = Math.max(b.st.root || 0, t + d.stun); b.dash = null; } // betäubt: kann sich nicht bewegen und nicht angreifen (Rück- oder Heranziehen läuft noch aus)
          break;
        }
        case 'beam': {
          const pk = p.k || a.k, base = p.base ?? a.dmg; let len = p.len ?? d.range * (this.env ? this.env.night(a) : 1); const full = len; // Hindernisse stoppen den Strahl
          if (!d.flood) for (const o of this.rocks) { if (!(o.hp > 0)) continue; const rx = o.x - p.ax, ry = o.y - p.ay, al = rx * p.ux + ry * p.uy, pe = Math.abs(rx * p.uy - ry * p.ux); if (al > 0 && al < len && pe < (d.w0 || d.w || 8) + o.r) { len = al; if (this.env && o.mirror) this.env.mirror(o, a, d, a.dmg * (d.mult || 1)); this.hitObst(o, a.dmg * (d.mult || 1), a, d.k || a.k); } }
          const F = this.beamField(p, d, len); if (F) len = F.q; // Magnetsalve biegt ihn ab, Spiegelblase wirft ihn zurück
          const x2 = p.ax + p.ux * len, y2 = p.ay + p.uy * len;
          if (this.env) for (let q = 12; q <= len; q += 16) this.env.touch(d.k || a.k, p.ax + p.ux * q, p.ay + p.uy * q, d.w || 8, a, d);
          this.events.push({ e: 'strike', def: d, vis: d.vis, k: pk, x: p.ax, y: p.ay, x2, y2, w: d.w, ux: p.ux, uy: p.uy, t, shake: d.shake, flash: d.flash, big: d.tier >= 4 });
          for (const f of this.foesOf(a)) {
            const rx = f.x - p.ax, ry = f.y - p.ay, along = rx * p.ux + ry * p.uy, perp = Math.abs(rx * p.uy - ry * p.ux);
            if (along < 0 || along > len || perp > d.w || (p.skip && p.skip.has(f))) continue;
            if (F) (F.hit = F.hit || new Set(p.skip || [])).add(f);
            this.hitUnit(a, f, base * d.mult, d, { fx: 0.6, small: true }); this.knock(f, p.ux, p.uy, d.knock || 0, a); hits++;
          }
          if (F && F.mir) { // abgeprallt: Reststrecke, gehört jetzt der Blase
            const dir = this.bounceDir(F.f, x2, y2, p.ux, p.uy) || [-p.ux, -p.uy]; F.f.mir.hitT = t; this.events.push({ e: 'mirHit', f: F.f, x: x2, y: y2, t });
            this.pending.push({ at: t, a: F.f, b: a, def: d, k: pk, ax: x2, ay: y2, ux: dir[0], uy: dir[1], x: a.x, y: a.y, len: Math.max(50, full - len), base: base * F.f.mir.d.bounce, bent: (p.bent || 0) + 1 });
          } else if (F) { const l = Math.hypot(F.f.x - x2, F.f.y - y2) || 1; this.pending.push({ at: t, a, b: F.f, def: d, k: pk, ax: x2, ay: y2, ux: (F.f.x - x2) / l, uy: (F.f.y - y2) / l, x: F.f.x, y: F.f.y, len: l + 6, base, bent: (p.bent || 0) + 1, mag: true, skip: F.hit }); }
          if (!hits && !F && !p.bent) this.events.push({ e: 'miss', a, b, k: a.k, x: x2 - p.ux * len * 0.4, y: y2 - p.uy * len * 0.4, t, quiet: true });
          if (d.cleanse && !p.bent) this.cleanse(a, d.cleanse, d.range || 90);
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
            const hd = this.hitUnit(a, f, d.hpDmg ? Math.max(d.hpDmg / 0.9, a.elite ? a.hp / 4 : a.hp) : a.dmg * d.mult, d, { fx: 0.8, small: true });
            if (d.stunP && hd > 0 && f.alive && this.rnd() < d.stunP) { f.st.stun = Math.max(f.st.stun || 0, t + d.stun); f.st.root = Math.max(f.st.root || 0, t + d.stun); f.kb = null; f.dash = null; } // Finsterkralle: betäubt manchmal
            const side = perp >= 0 ? 1 : -1; this.knock(f, uy * side, -ux * side, d.knock, a); hits++; // zur Seite schleudern
          }
          if (d.drag) a.drag = null;
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x: p.ex, y: p.ey, t });
          break;
        }
        case 'aoe': {
          const x = d.self ? a.x : p.x, y = d.self ? a.y : p.y;
          if (d.darken) this.events.push({ e: 'darken', def: d, t, dur: d.darken });
          if (d.cleanseAll) this.cleanse(a, 99, Infinity); // Mondsegen: auch ohne Treffer
          const seen = p.spots ? new Set() : null;
          for (const [sx, sy] of p.spots || [[x, y]]) {
            this.events.push({ e: 'strike', def: d, vis: d.vis, k: a.k, x: sx, y: sy, r: d.r, t, shake: d.shake, flash: d.flash, big: d.tier >= 4 });
            hits += this.area(a, sx, sy, d.r, d.mult, d.knock, d, { lifted: d.lift ? b : null, seen });
          }
          if (d.rally) for (const f of this.alive()) if ((f === a || (this.teams && f.team === a.team)) && ell(f.x, f.y, x, y) <= d.r) { f.st.rally = { until: t + (d.rallyDur || 2.5), mul: 1 + d.rally }; this.events.push({ e: 'rally', f, t, x: f.x, y: f.y, p: d.rally }); } // Drachenbrüllen: Team im Radius macht mehr Schaden
          if (d.column) { const [cx, cy] = clampShape(this.arena.feet, x, y, 0.92); this.rocks.push({ x: cx, y: cy, r: 8, kind: 'pillar', hp: 1, maxHp: 1, t0: t, until: Infinity, obst: true, topple: true }); } // Pfeilerschlag: Säule bleibt stehen
          if (d.puddle) { const z = { def: { n: d.n, k: d.k, tier: d.tier, arch: 'zone', pool: true, dur: d.puddle, tick: 1, mult: 0, vis: 'zSludge' }, a, x, y, r: d.r, t0: t, until: t + d.puddle, next: t + 0.5 }; this.zones.push(z); this.events.push({ e: 'zone', z, t }); } // Giftlache
          if (d.boulder) for (const [sx, sy] of p.spots || [[x, y]]) { this.rocks.push({ x: sx, y: sy, r: 10, t0: t, until: t + d.boulder }); this.events.push({ e: 'rock', x: sx, y: sy, t }); }
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x, y, t, quiet: true });
          if (d.abyss) for (const f of this.foesOf(a)) if (f.alive && ell(f.x, f.y, x, y) <= d.r && f.hp < f.maxHp * d.abyss) { f.abyssT = t; this.ringOut(f, a); } // Abgrund verschlingt schwache Gegner
          if (d.recoil && a.alive) this.hitUnit(a, a, a.maxHp * d.recoil, d, { fx: 0, self: true, small: true }); // Rückschlag: kostet den Anwender einen Teil seiner max. KP
          break;
        }
        case 'multi': {
          if (d.darken) this.events.push({ e: 'darken', def: d, t, dur: d.darken + d.cnt * d.gap });
          if (d.flock) this.events.push({ e: 'flock', x: p.x, y: p.y, r: d.r, t0: t, t1: t + d.cnt * d.gap + d.fall + 0.6 }); // Krähen kreisen über dem Feld
          let vx = 0, vy = 0; // drift (v223): die Hagelwolke zieht langsam weiter, möglichst dorthin, wohin das Ziel läuft
          if (d.drift) { const l = b && b.alive ? Math.hypot(b.vx || 0, b.vy || 0) : 0, ang = l > 4 ? Math.atan2(b.vy, b.vx) : this.rnd() * Math.PI * 2; vx = Math.cos(ang) * d.drift; vy = Math.sin(ang) * d.drift * 0.75; }
          if (d.cloud) this.events.push({ e: 'cloud', x: p.x, y: p.y, vx, vy, r: d.r, t0: t, t1: t + d.cnt * d.gap + d.fall + 0.5 }); // Hagelwolken über dem Feld
          for (let i = 0; i < d.cnt; i++) {
            const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(this.rnd()) * d.r, at = t + i * d.gap + d.fall, [mx, my] = d.drift ? this.clampXY(p.x + vx * (at - t), p.y + vy * (at - t)) : [p.x, p.y], x = mx + Math.cos(ang) * rr, y = my + Math.sin(ang) * rr * 0.75;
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
          const near = this.foesOf(a).filter(f => { const q = ell(f.x, f.y, x, y); return q >= d.r && q <= d.spread; }), n = d.cnt - d.vary + Math.floor(this.rnd() * (2 * d.vary + 1)), gap = 2.6 / n; // 12 bis 20 Bomben, landen alle außerhalb des Ausbruchs
          for (let i = 0; i < n; i++) { // Lavabomben fliegen weit aus dem Krater, ein Teil gezielt auf Gegner weiter weg
            const f = near.length && this.rnd() < d.aim ? near[Math.floor(this.rnd() * near.length)] : null;
            let bx, by;
            for (let q = 0; q < 12; q++) { // neu würfeln, wenn die Bombe außerhalb der Arena landen würde
              const ang = this.rnd() * Math.PI * 2, rr = Math.sqrt(d.r * d.r + this.rnd() * (d.spread * d.spread - d.r * d.r));
              const wx = f ? f.x + (this.rnd() - 0.5) * 10 : x + Math.cos(ang) * rr, wy = f ? f.y + (this.rnd() - 0.5) * 8 : y + Math.sin(ang) * rr * 0.75;
              [bx, by] = this.clampXY(wx, wy, 0.98);
              if (f || Math.hypot(bx - wx, by - wy) < 1) break;
            }
            const t0 = t + 0.2 + i * gap, at = t0 + d.fall;
            this.events.push({ e: 'drop', def: d, k: a.k, drop: 'lava', sx: x, sy: y - 26, x: bx, y: by, t0, t1: at });
            this.pending.push({ sub: true, at, a, def: d, x: bx, y: by, mult: d.bomb, knock: 6, vis: 'boom' });
          }
          const lz = { ...d, arch: 'zone', dur: d.dur - 0.4, tick: 0.5, mult: d.lava, vis: 'zLava', under: true, knock: 0 };
          this.zones.push({ def: lz, a, x, y: y + 2, r: d.lr, t0: t, until: t + lz.dur, next: t + 0.4 });
          if (!hits) this.events.push({ e: 'miss', a, b, k: a.k, x, y, t, quiet: true });
          break;
        }
        case 'blaze': { // Lodern: alle Gegner im Spiel brennen; wer schon brennt, lodert aus (220 %, Verbrennung endet)
          const lit = new Set(this.foesOf(a).filter(f => f.st.burn && f.st.burn.until > t)); // vorher festhalten: überspringendes Feuer (Feuerspucker) zählt erst beim nächsten Lodern
          for (const f of this.foesOf(a)) {
            if (lit.has(f)) {
              this.events.push({ e: 'strike', def: d, vis: 'blazeBig', f, k: a.k, x: f.x, y: f.y, r: 14, t, big: true, shake: d.shake, flash: d.flash });
              this.hitUnit(a, f, a.dmg * d.burst, d, { fx: 0 }); f.st.burn = null; // erst danach löschen, damit das Feuer bei einem K.o. überspringen kann
            } else {
              f.st.burn = { until: t + 3.2, src: a };
              this.events.push({ e: 'strike', def: d, vis: 'blazeSmall', f, k: a.k, x: f.x, y: f.y, r: 8, t, small: true });
            }
            hits++;
          }
          break;
        }
        case 'sphere': { // Aurasphäre losschicken: Richtung zum Ziel (oder nächsten Gegner) in diesem Moment
          if (!a.alive) return;
          const c = b && b.alive ? b : this.foesOf(a).sort((f, g) => dist(f, a) - dist(g, a))[0], l = c ? Math.hypot(c.x - a.x, c.y - a.y) || 1 : 1;
          this.shots.push({ a, def: d, k: d.k || a.k, x: a.x, y: a.y, ux: c ? (c.x - a.x) / l : p.ux, uy: c ? (c.y - a.y) / l : p.uy, t0: t, left: d.fly ? d.fly * this.arenaWidth() : 0 });
          const nth = (p.nth || 0) + 1;
          if (d.salvo && nth < d.salvo && c) { // Hydrokanone: gleich für den nächsten Ball aufladen, gezielt wird erst beim Schuss
            const at = t + d.delay, ux = (c.x - a.x) / l, uy = (c.y - a.y) / l; a.holdUntil = a.busyUntil = at; a.lungeT = t; a.lungeX = Math.sign(ux); a.lungeY = Math.sign(uy);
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
          const end = t + d.chain + fxDur(b, d.split);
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
          if (d.wander) { const ang = this.rnd() * Math.PI * 2; z.vx = Math.cos(ang) * d.wander; z.vy = Math.sin(ang) * d.wander * 0.75; } // Blättersturm: ein einzelner Wirbel wandert
          this.zones.push(z); this.events.push({ e: 'zone', z, t });
          if (d.blades) { z.left = d.blades; z.on = Array(d.blades).fill(true); z.last = new Map(); z.cd = a.bladeCd || { cd: a.cd, m: a.cur }; } // Klingenwirbel
          if (d.armor) { a.st.iceArmor = { n: d.armor, cut: d.armorCut || 0.3, until: z.until, z }; this.events.push({ e: 'armor', f: a, t, x: a.x, y: a.y }); } // Zapfenpanzer
          if (d.trees) for (let i = 0; i < d.trees; i++) { // Urwald: Bäume wachsen aus dem Boden und bleiben stehen (ein Treffer fällt sie)
            const ang = (i / d.trees) * Math.PI * 2 + this.rnd() * 1.2, [tx, ty] = clampShape(this.arena.feet, z.x + Math.cos(ang) * d.r * 0.7, z.y + Math.sin(ang) * d.r * 0.45, 0.9);
            this.rocks.push({ x: tx, y: ty, r: 8, kind: 'tree', hp: 1, maxHp: 1, t0: t, until: Infinity, obst: true, grow: true });
          }
          return;
        }
        case 'trap': { // Stachelfalle: bleibt liegen, löst einmal aus; beliebig viele je Pokémon
          const z = { def: d, a, x: d.self ? a.x : p.x, y: d.self ? a.y : p.y, r: d.r, t0: t, until: t + d.dur, next: Infinity, trap: true, armT: t + TRAP_ARM };
          this.zones.push(z); this.events.push({ e: 'zone', z, t });
          return;
        }
        case 'chain': {
          const pts = [{ x: a.x, y: a.y }], done = new Set([a]);
          let cur = b, m = d.mult;
          if (!b.alive || Math.hypot(b.x - p.x, b.y - p.y) > HIT_R * 1.6) { this.events.push({ e: 'miss', a, b, k: a.k, x: p.x, y: p.y, t }); return; }
          for (let i = 0; i < d.cnt && cur; i++) {
            const from0 = pts[pts.length - 1], mr = this.fields(a, 'mir').find(f => ell(cur.x, cur.y, f.x, f.y) <= f.mir.r && ell(from0.x, from0.y, f.x, f.y) > f.mir.r);
            if (mr) { const l = Math.hypot(from0.x - mr.x, (from0.y - mr.y) / 0.75) || 1, x = mr.x + (from0.x - mr.x) / l * mr.mir.r, y = mr.y + (from0.y - mr.y) / l * mr.mir.r; pts.push({ x, y }); mr.mir.hitT = t; this.events.push({ e: 'mirHit', f: mr, x, y, t }); break; } // Kette endet an der Spiegelblase
            const mg = !this.magOn(cur) && this.fields(a, 'mag').find(f => !done.has(f) && ell(cur.x, cur.y, f.x, f.y) <= f.mag.r); if (mg) cur = mg; // Magnetsalve zieht den Blitz an
            pts.push({ x: cur.x, y: cur.y }); done.add(cur);
            const hd = this.hitUnit(a, cur, a.dmg * m, d, { fx: 0.7, small: i > 0 }); m *= 0.75; hits++;
            if (d.stun && hd > 0 && cur.alive) { cur.st.stun = Math.max(cur.st.stun || 0, t + d.stun); cur.st.root = Math.max(cur.st.root || 0, t + d.stun); cur.kb = null; cur.dash = null; } // Lianenpeitsche: betäubt jedes getroffene Ziel
            const from = cur; cur = this.alive().filter(f => !f.sh && !done.has(f) && (!this.teams || f.team !== a.team) && dist(f, from) <= d.jump).sort((x, y) => dist(x, from) - dist(y, from))[0];
          }
          this.events.push({ e: 'strike', def: d, vis: 'chain', k: a.k, pts, t }); if (this.env) for (const q of pts.slice(1)) this.env.touch(d.k || a.k, q.x, q.y, 8, a, d);
          break;
        }
      }
      if (d.heal && hits) this.heal(a, Math.round(a.maxHp * d.heal));
      if (d.allyHeal && hits && a.alive) this.allyHeal(a, d.allyHeal);
      if (d.selfShield && hits && a.alive) { a.st.shield = t + d.selfShield; this.events.push({ e: 'shield', f: a, t }); }
    }
    hurt(b, d, kind, a) {
      if (!b.alive || b.sh) return;
      if (DOT_KINDS.has(kind)) { const g = this.guardOf(b); if (g !== 1) d = Math.max(1, Math.round(d * g)); } // Jarry, Klingenwirbel: auch Verbrennung, Gift, Bäume und Gefahren (Treffer rechnet hitUnit)
      if (b.invulnUntil > this.t) return; // Fokusband: kurz unverwundbar
      if (b.barrier > 0 && kind !== 'fall') { const s = Math.min(b.barrier, d); b.barrier -= s; d -= s; this.events.push({ e: 'barrier', f: b, d: s, t: this.t }); if (d <= 0) return; } // Panzerschutz schluckt zuerst
      if (b.item === 'focus' && !b.focusUsed && d >= b.hp && kind !== 'fall') { b.focusUsed = true; d = b.hp - 1; b.invulnUntil = this.t + 3; this.events.push({ e: 'focus', f: b, t: this.t }); }
      // Statistik: echter Schaden (nicht mehr als die restlichen KP) und besiegte Gegner
      if (a && a !== b && kind !== 'fall') a.dealt = (a.dealt || 0) + Math.min(d, b.hp);
      b.hp -= d; b.hitT = this.t;
      if (a && a !== b && a.item && (kind === 'hit' || kind === 'crit')) { // Items bei Treffern, die wirklich KP kosten
        if (a.item === 'barb' && b.hp > 0 && !this.magOn(b) && this.rnd() < POISON_P) this.addPoison(a, b); // Giftstich
        else if (a.item === 'bomb' && !this.bombing && this.rnd() < BOMB_P) this.pending.push({ bomb: true, at: this.t + 0.12, a, def: BOMB, x: b.x, y: b.y });
      }
      if (b.ctr) b.ctr.lost += Math.min(d, b.hp + d); // Konter
      if (this.magOn(b)) { b.mag.dmg += d; if (a && this.isFoe(a, b)) b.mag.by.set(a, (b.mag.by.get(a) || 0) + d); } // Magnetsalve speichert den Schaden
      this.nibble(b);
      if (DOT_KINDS.has(kind)) this.events.push({ e: 'dot', b, d, kind, t: this.t });
      if (b.hp > 0 && b.rescue && b.hp < b.maxHp * 0.2 && !(this.rescued = this.rescued || {})[b.team]) { this.rescued[b.team] = true; this.events.push({ e: 'rescue', f: b, t: this.t }); this.heal(b, Math.round(b.maxHp * b.rescue)); } // Pokémon-Center-Dame: das erste Pokémon unter 20 % KP
      if (b.hp <= 0 && b.revive && !b.revived) { // Nio: Geister stehen einmal pro Kampf wieder auf
        b.revived = true; b.hp = Math.max(1, Math.round(b.maxHp * b.revive)); b.st = b.elite ? eliteSt(b, this) : {}; b.kb = null; b.dash = null; b.mag = null; b.mir = null; b.ctr = null; b.invulnUntil = this.t + 1;
        if (kind === 'fall') { b.fallT = null; [b.x, b.y] = this.randomSpot(20); }
        this.events.push({ e: 'revive', f: b, x: b.x, y: b.y, t: this.t }); return;
      }
      if (b.hp <= 0) {
        b.hp = 0; b.alive = false; b.koT = this.t; b.killer = a; this.ko.push(b);
        if (a && a !== b) { a.kills = (a.kills || 0) + 1; a.xpPlus = (a.xpPlus || 0) + Math.floor((b.level || 0) / 10); } // xpPlus: +1 Erfahrung je volle 10 Level des Besiegten (Cardlocke)
        if (a && a !== b && a.koRage) { a.rage = (a.rage || 0) + a.koRage; this.events.push({ e: 'rally', x: a.x, y: a.y, p: a.rage, t: this.t }); } // Siegfried: +25 % je K.o. bis Kampfende
        const bs = b.st.burn && b.st.burn.until > this.t && b.st.burn.src; // Feuerspucker: das Feuer springt auf die 2 nächsten Gegner über
        if (bs && bs.burnJump) for (const f of this.foesOf(bs).filter(f => f !== b).sort((x, y) => dist(x, b) - dist(y, b)).slice(0, bs.burnJump)) { f.st.burn = { until: this.t + 3.2, src: bs }; this.events.push({ e: 'burnJump', x0: b.x, y0: b.y, x: f.x, y: f.y, t: this.t }); }
        this.events.push({ e: 'ko', b, a, t: this.t, fall: kind === 'fall' });
        this.refill.push({ slot: b.slot, at: this.t + 0.9 });
      }
    }
    // Beeren: Itemplatz (item) und eigener Beerenplatz (berry, eingesammelt). Wirken, sobald die Bedingung erfüllt ist, und sind dann verbraucht
    nibble(f) {
      if (!f.item && !f.berry) return;
      for (const s of ['item', 'berry']) {
        const k = f[s], I = k && ITEMS[k]; if (!I || !I.berry || !f.alive || !(f.hp > 0)) continue;
        const t = this.t, st = f.st;
        if (I.min ? f.hp >= f.maxHp * I.min : !((st.burn && st.burn.until > t) || (st.poison && st.poison.until > t) || st.para > t || st.conf || st.frost > t)) continue;
        f[s] = null; this.events.push({ e: 'berry', f, k, t });
        if (k === 'berry') this.heal(f, Math.round(f.maxHp * 0.25));
        else if (k === 'sitrus') this.heal(f, Math.round(f.maxHp * 0.4));
        else if (k === 'lum') this.cleanse(f, 1, 1);
        else if (k === 'ganlon') { st.shield = Math.max(st.shield || 0, t + 6); this.events.push({ e: 'shield', f, t }); }
        else if (k === 'liechi') st.power = { until: t + 8, mul: 1.3 };
        else if (k === 'salac') st.haste = Math.max(st.haste || 0, t + 6);
        else if (k === 'lansat') f.vtN = 3;
        else if (k === 'leppa') { f.tat = null; if (f.next < Infinity) f.next = Math.min(f.next, t); for (const m of f.moves) if (m.next < Infinity) m.next = Math.min(m.next, t); }
      }
    }
    heal(a, h, by) { // by: wer heilt (sonst das Pokémon selbst)
      if (!a.alive || h <= 0 || a.hp >= a.maxHp) return;
      if (a.item === 'bigroot' || (by && by.item === 'bigroot')) h = Math.round(h * ROOT_HEAL); // Großwurzel: nur einmal, auch wenn beide sie tragen
      a.hp = Math.min(a.maxHp, a.hp + h); this.events.push({ e: 'heal', f: a, h, t: this.t });
    }
  }
  function simulate(cards, rnd) {
    const s = new Sim(cards, rnd); let n = 0;
    while (!s.done && n++ < 200000) { s.step(0.05); s.events.length = 0; }
    return s;
  }

  // ---------- Flammen (Lodern): Farbstufen und weiches Rauschen ----------
  const FLAME = [[255, 252, 224], [255, 226, 92], [255, 172, 34], [250, 108, 24], [214, 52, 22], [126, 22, 26]];
  const NOI = Array.from({ length: 4096 }, (_, i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); });
  function fnoise(x, y) { // Wertrauschen 0–1, 64×64 gekachelt
    const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = xi & 63, b = (xi + 1) & 63, c = (yi & 63) << 6, d = ((yi + 1) & 63) << 6;
    return (NOI[c + a] * (1 - u) + NOI[c + b] * u) * (1 - v) + (NOI[d + a] * (1 - u) + NOI[d + b] * u) * v;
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

  // Hintergründe, Objekte und Umgebungs-Effekte der Arenen: arena-art.js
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

  const FX = () => root.AttackFX; // glatte Attacken-Effekte (attack-fx.js, ab v314); fehlt die Datei, bleibt es bei den Pixel-Fassungen hier
  const SHAKE = 0.7; // v193: Bildschirm-Wackeln überall 30 % schwächer (gilt für alle Attacken, Bäume und Arena-Ereignisse)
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
      this.maws = []; this.casts = []; this.charges = []; this.strikes = []; this.drops = []; this.clouds = []; this.felled = []; this.flocks = []; this.flames = []; this.banners = []; this.trails = new Map(); this.skies = []; this.darkUntil = 0; this.flashCol = '#fffbe0';
      this.decals = []; this.glows = []; this.sinks = []; this.stopUntil = 0; this.shakeAmp = 2;
      this.cutins = []; this.cracks = []; this.stamps = []; this.focus = null; this.zoom = null; this.impF = null; this.slowUntil = 0; this.slowK = 1; this.lastIF = -1e9; this.lastUltHit = -1e9; this._bt = new Map(); // Wow-Ebene // Bodenspuren, Lichtschein, Treffer-Stopp, Wackelstärke
      this.shakeUntil = 0; this.quakeUntil = 0; this.flashUntil = 0; this.running = false;
      this.amb = Array.from({ length: 22 }, () => ({ x: V.x + Math.random() * V.w, y: V.y + 60 + Math.random() * (V.h - 68), v: 3 + Math.random() * 6, c: Math.random() < 0.5 ? '#ffe9a8' : '#c9a8ff', ph: Math.random() * 6 }));
    }
    img(f) {
      if (this.imgs.has(f.id)) return this.imgs.get(f.id);
      const im = new Image(); im.decoding = 'async'; const B = root.Bilder; im.onerror = () => { const u = B && B.weiter(im.src); if (u) im.src = u; }; im.src = B ? B.gross(f.img) : String(f.img || '').replace('/low.webp', '/high.webp'); this.imgs.set(f.id, im); return im;
    }
    start() {
      this.running = true; let last = performance.now();
      const loop = now => {
        if (!this.running) return;
        if (this.opts.idle && (this.fc = (this.fc || 0) + 1) % 2) { requestAnimationFrame(loop); return; } // Leerlauf: halbe Bildrate reicht, schont den Akku
        const real = Math.min(0.05, (now - last) / 1000); last = now;
        if (!this.opts.idle && FX() && !FX().lite) { this.lag = (this.lag || 0.016) * 0.985 + real * 0.015; if (this.lag > 0.038) FX().lite = true; } // dauerhaft unter etwa 26 Bildern pro Sekunde: Attacken ohne Lichtschein
        this.tick(real, now);
        if (!this.opts.idle && this.sim.done && !this.ended) { this.ended = true; setTimeout(() => this.opts.onEnd?.(this.sim), this.sim.ko.some(f => f.abyssT === f.koT && this.sim.t - f.koT < 1) ? 2800 : 1200); } // Abgrundriss: erst zu Ende versinken lassen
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
        else if (ev.e === 'charge') this.charges.push(ev);
        else if (ev.e === 'shotCut') this.fx = this.fx.filter(f => f.src !== ev.c);
        else if (ev.e === 'mirHit') { this.strikes.push({ vis: 'mirHit', k: 'psychic', x: ev.x, y: ev.y, t0: t, dur: 0.35 }); this.burst(ev.x, ev.y - 13, 12, ['#ffffff', '#ffc2f4', '#9fe7ff'], 70, 0.35, 0, 1); }
        else if (ev.e === 'mirPop') { this.strikes.push({ vis: 'mirPop', k: 'psychic', x: ev.x, y: ev.y, r: ev.r, t0: t, dur: 0.45 }); for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; this.part(ev.x + Math.cos(q) * ev.r, ev.y - 13 + Math.sin(q) * ev.r * 0.9, Math.cos(q) * 45, Math.sin(q) * 45, 0.5, ['#ffffff', '#ffc2f4', '#d45bff', '#9fe7ff'][i % 4], i % 3 ? 1 : 2, 40); } }
        else if (ev.e === 'mirStart') this.burst(ev.f.x, ev.f.y - 13, 18, ['#ffffff', '#ffc2f4', '#9fe7ff'], 55, 0.4, 0, 1);
        else if (ev.e === 'magStart' || ev.e === 'magFire') this.burst(ev.f.x, ev.f.y - 14, 22, ['#ffffff', '#d8dde8', '#5ab0ff', '#ff5a5a'], 80, 0.4, 0, 1);
        else if (ev.e === 'taunt') { this.strikes.push({ vis: 'taunt', k: 'dark', x: ev.f.x, y: ev.f.y, r: ev.r, t0: t, dur: 0.6 }); this.burst(ev.f.x, ev.f.y - 14, 20, ['#ff3a5a', '#8a4dff', '#ffffff'], 70, 0.4, 0, 2); }
        else if (ev.e === 'lash') { this.burst(ev.x, ev.y - 14, 6, ['#ffffff', '#ffc2e8', '#ff5fb8'], 45, 0.3, 0, 2); }
        else if (ev.e === 'spearHit') this.burst(ev.x, ev.y - 13, 14, ['#ffffff', '#d4f6ff', '#7fd4ff'], 55, 0.45, 60, 2);
        else if (ev.e === 'spearEnd') { this.burst(ev.x, ev.y - 12, 34, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 75, 0.7, 110, 2); this.burst(ev.x, ev.y - 12, 16, ['#ffffff'], 30, 0.5, -10); }
        else if (ev.e === 'strike') this.strikeFx(ev);
        else if (ev.e === 'drop') this.drops.push(ev);
        else if (ev.e === 'cloud') this.clouds.push(ev);
        else if (ev.e === 'judgment') this.skies.push({ j: ev.j, open: false });
        else if (ev.e === 'flock') this.flocks.push(ev);
        else if (ev.e === 'zstrike' && ev.storm) this.stormBolt(ev);
        else if (ev.e === 'zstrike') this.strikeFx({ vis: 'bolt', k: ev.k, x: ev.x, y: ev.y, r: 8 });
        else if (ev.e === 'zone' && ev.z.def.storm) { this.flashUntil = t + 0.12; this.flashCol = '#d8d4ff'; this.shakeUntil = Math.max(this.shakeUntil, t + 0.2); if (ev.z.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + 0.2); }
        else if (ev.e === 'volcano') { this.decal('fire', ev.x, ev.y + 2, 30, ev.dur + 4); for (let i = 0; i < 30; i++) this.part(ev.x + (Math.random() - 0.5) * 30, ev.y, (Math.random() - 0.5) * 90, -30 - Math.random() * 60, 0.7, ['#5a3a2a', '#3a2418', '#8a5a34', '#ff6a1f'][i % 4], i % 3 ? 1 : 2, 160); }
        else if (ev.e === 'env') root.ArenaArt.event(this, ev);
        else if (ev.e === 'darken') { if (isUlt(ev.def)) this.darkUntil = Math.max(this.darkUntil, t + ev.dur); }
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
        } else if (ev.e === 'blade') { // Klinge trifft und zerspringt
          this.burst(ev.x, ev.y - 12, 9, ['#ffffff', '#c8d0e0', '#6a7088'], 55, 0.4, 90);
        } else if (ev.e === 'armor') {
          this.burst(ev.x, ev.y - 12, 14, ['#ffffff', '#d4f6ff', '#9fe7ff'], 30, 0.5, 0); this.num(ev.x, ev.y - 30, 'ZAPFENPANZER', '#9fe7ff');
        } else if (ev.e === 'armorBreak') {
          this.burst(ev.x, ev.y - 12, 26, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'], 60, 0.6, 100, 2); this.num(ev.x, ev.y - 30, 'ZERBROCHEN', '#d4f6ff');
        } else if (ev.e === 'rally') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 10, ['#ff9a3c', '#ffd27a', '#8a4dff'], 30, 0.5, -20); this.num(x, y - 30, '+' + Math.round(ev.p * 100) + ' %', '#ffb030');
        } else if (ev.e === 'delay') { this.num(ev.x, ev.y - 30, '+' + String(ev.s).replace('.', ',') + ' S', '#f5a3ff'); this.burst(ev.x, ev.y - 16, 8, ['#f5a3ff', '#d45bff', '#ffffff'], 25, 0.5, -10);
        } else if (ev.e === 'poolTick') { this.burst(ev.x, ev.y - 4, 8, ['#a04de0', '#d8a0ff', '#8ad84a'], 25, 0.5, -10);
        } else if (ev.e === 'full') {
          this.num(ev.x, ev.y - 26, 'VOLLTREFFER!', '#ffd23f'); this.burst(ev.x, ev.y - 12, 16, ['#ffffff', '#ffd23f', '#ff8a2a'], 90, 0.4);
        } else if (ev.e === 'rise') {
          this.burst(ev.x, ev.y, 22, ['#150820', '#2b1240', '#6a2ec8', '#8a4dff'], 45, 0.6, 30, 2);
        } else if (ev.e === 'dreamDrain') { // Traumfunken fliegen vom Ziel zu Darkrai
          const h = ev.a.sh || ev.a; for (let i = 0; i < 18; i++) { const T = 0.45 + Math.random() * 0.35, sx = ev.x + (Math.random() - 0.5) * 20, sy = ev.y - 14 + (Math.random() - 0.5) * 18; this.part(sx, sy, (h.x - sx) / T, (h.y - sy) / T, T, ['#ff8ae0', '#c9a8ff', '#7ff0ff'][i % 3], i % 3 ? 2 : 1); }
        } else if (ev.e === 'cleanse') {
          const x = Math.round(ev.x), y = Math.round(ev.y); this.burst(x, y - 14, 14, ['#ffffff', '#c8ffb0', '#7ad84a', '#aef0ff'], 30, 0.6, -30); this.num(x, y - 30, 'GEREINIGT', '#a6f08a');
        } else if (ev.e === 'deflect') { this.burst(ev.x, ev.y - 14, 16, ['#ffffff', '#c8d0e0', '#8a95a8'], 60, 0.4, 60); this.num(ev.x, ev.y - 30, 'ABGEPRALLT', '#dfe6f4');
        } else if (ev.e === 'freeze') { this.burst(ev.x, ev.y - 14, 18, ['#ffffff', '#d4f6ff', '#7fdcff'], 32, 0.6, 30); this.num(ev.x, ev.y - 30, 'EINGEFROREN', '#9fe7ff');
        } else if (ev.e === 'lifted') { this.burst(ev.x, ev.y - 6, 14, ['#f5a3ff', '#d45bff', '#ffffff'], 26, 0.7, -40); this.num(ev.x, ev.y - 34, 'SCHWEBT', '#f5a3ff');
        } else if (ev.e === 'rescue') { const A = this.center(ev.f); this.burst(A.x, A.y - 4, 20, ['#ff9ac8', '#ffffff', '#6dff7a'], 34, 0.8, -40); this.num(A.x, A.y - 26, 'ERSTE HILFE!', '#ff9ac8');
        } else if (ev.e === 'revive') { this.burst(ev.x, ev.y - 8, 26, ['#c9a8ff', '#8a4dff', '#f4f0ff'], 40, 0.9, -40, 2); this.num(ev.x, ev.y - 34, 'WIEDER DA!', '#c9a8ff');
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
          const B = this.center(ev.b); this.num(B.x + 6, B.y - 8, String(ev.d), ['burn', 'lava', 'meteor', 'geyser', 'blast'].includes(ev.kind) ? '#ff9a3c' : ev.kind === 'shock' ? '#ffe14d' : ['icefall', 'lake', 'weather'].includes(ev.kind) ? '#9fe7ff' : ['rockfall', 'fallen', 'arrow'].includes(ev.kind) ? '#ffcc33' : ev.kind === 'spore' || ev.kind === 'bite' ? '#ff9cf0' : ev.kind === 'stomp' ? '#ffcc33' : ev.kind === 'swamp' || ev.kind === 'gas' || ev.kind === 'vine' ? '#8ac84a' : ev.kind === 'spikes' ? '#e8e8f4' : ev.kind === 'tree' ? '#ffcc33' : '#c77dff');
        } else if (ev.e === 'treefall') { // Baum kippt um
          this.felled.push({ o: ev.o, dir: ev.dir, t0: this.sim.t });
          const stone = ev.o.kind === 'pillar', shr = ev.o.kind === 'gshroom';
          this.burst(ev.o.x, ev.o.y - 4, 10, stone ? ['#b89a6a', '#d8c08a', '#8a7048'] : shr ? ['#ffe6ac', '#f6e0ff', '#a583cc'] : ['#5a3a1c', '#8a5a2c', '#2a6e24'], 30, 0.5, 60); this.num(ev.o.x, ev.o.y - 40, stone ? 'KRACH!' : 'TIMBER!', '#ffcc33');
        } else if (ev.e === 'treeland') { // Baum schlägt auf
          this.burst(ev.x, ev.y - 2, 22, ev.stone ? ['#b89a6a', '#d8c08a', '#8a7048', '#c8b890'] : ev.shroom ? ['#ffb0ec', '#ffe6ac', '#a8fff0', '#c89aff'] : ['#2a6e24', '#5aaa3a', '#8a7a5a', '#c8b890'], 50, 0.6, 80, 2); this.shakeUntil = this.quakeUntil = this.sim.t + 0.25;
        } else if (ev.e === 'break') { // Hindernis zerbricht
          const cols = { tree: ['#2a6e24', '#5a3a1c', '#5aaa3a'], basalt: ['#3a3436', '#c8401a', '#1e1a1c'], statue: ['#9a92a0', '#6a6270', '#b8b0c0'], pillar: ['#b89a6a', '#d8c08a', '#8a7048'], crystal: ['#9fe7ff', '#e6f8ff', '#3a8ab8'], pine: ['#1f4a3e', '#f4f8ff', '#4a2e1e'], snowman: ['#ffffff', '#dfe8f4', '#ff8a2a'], lantern: ['#ffd04d', '#3a2a1a', '#ff9a3c'], grave: ['#4a4a56', '#6a6a78', '#2a2a34'], chest: ['#8a5a2a', '#ffd04d', '#5a3a1a'], barrel: ['#7a4e26', '#ff8a2a', '#3a2410'], bush: ['#2a7a2c', '#4aa03a', '#164a1a'], berrybush: ['#2a7a2c', '#ff4a5a', '#164a1a'], boulder: ['#6a5a4c', '#8a7864', '#2a221c'], rock: ['#6a6a76', '#a8a8b4', '#3a3a44'], sign: ['#c89858', '#5a3a1e', '#e0b878'], firecr: ['#ff6a1f', '#ffe36b', '#a8240f'], icecr: ['#9fe7ff', '#ffffff', '#3a8ab8'], boomcr: ['#ffe14d', '#ffffff', '#a87a10'], mirror: ['#8ad0f4', '#ffffff', '#ffd04d'], coil: ['#e8963a', '#7ad0ff', '#4a4a5a'], toxic: ['#a84ad8', '#4a9a44', '#c8f04a'], vine: ['#3a9a3a', '#7ad85a', '#5a3e22'], clam: ['#f0b0dc', '#b86aa8', '#ffffff'], stalag: ['#6a564c', '#8e7868', '#2a201c'], magnet: ['#32323e', '#c83a3a', '#3a6ae0'], rootgate: ['#7a5434', '#3a8a30', '#5e4c40'], icegate: ['#ffffff', '#bfe6f8', '#6ab0d8'], crackwall: ['#7c6654', '#5e4c40', '#9a8470'], crypt: ['#5a5668', '#3a3848', '#8a88a0'], cell: ['#8a869a', '#b0aec4', '#5a5668'], puff: ['#ffc4ec', '#fff4fc', '#d070c0'], snapper: ['#ff5a94', '#4cc084', '#ffe89a'], hollow: ['#6a4c64', '#a8849a', '#4cb486'] }[ev.kind] || ['#888', '#aaa', '#555'];
          this.burst(ev.x, ev.y - 10, 26, cols, 60, 0.8, 90, 2); if (ev.kind !== 'puff') this.num(ev.x, ev.y - 30, 'KRACH!', '#ffcc33'); this.shakeUntil = this.quakeUntil = this.sim.t + 0.2;
        } else if (ev.e === 'ohit') {
          if (Math.random() < 0.6) this.burst(ev.o.x, ev.o.y - 10, 4, ['#ffffff', '#bbbbbb'], 30, 0.3, 60);
        } else if (ev.e === 'focus') { // Items
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'FOKUSBAND!', '#ffd84a'); this.burst(A.x, A.y, 16, ['#ffffff', '#ffe98a', '#ffb300'], 40, 0.6, -20);
        } else if (ev.e === 'berry') {
          const A = this.center(ev.f), c = AR.BERRY_COL[ev.k] || AR.BERRY_COL.berry; this.num(A.x, A.y - 22, ITEMS[ev.k].n.toUpperCase() + '!', c[1]); this.burst(A.x, A.y - 4, 12, [c[0], c[1], '#ffffff'], 28, 0.5, -30);
        } else if (ev.e === 'thorns') {
          const A = this.center(ev.a); this.num(A.x + 6, A.y - 8, String(ev.d), '#c8b48a'); this.burst(A.x, A.y, 6, ['#c8b48a', '#8a7a5a'], 24, 0.35, 0);
        } else if (ev.e === 'barrier') {
          const A = this.center(ev.f); this.num(A.x - 4, A.y - 8, '◇' + ev.d, '#9fe7ff');
        } else if (ev.e === 'pop') { // Projektilschild platzt
          const A = this.center(ev.f); this.num(A.x, A.y - 22, 'PLOPP!', '#bfefff'); this.burst(A.x, A.y - 4, 18, ['#e8fbff', '#9fe7ff', '#ffffff'], 55, 0.45, 0);
          this.strikes.push({ vis: 'shieldUp', k: ev.f.k, x: A.x, y: A.y, t0: this.sim.t, dur: 0.35 });
        } else if (ev.e === 'maw') { this.maws.push({ f: ev.f, x: ev.x, y: ev.y, t0: t, k: ev.f.elite ? 1.4 : 1 }); this.shakeUntil = Math.max(this.shakeUntil, t + 0.9); this.quakeUntil = Math.max(this.quakeUntil, t + 0.9); this.burst(ev.x, ev.y, 26, ['#6a4a2a', '#8a6a3a', '#3a2614'], 60, 0.7, 80, 2);
        } else if (ev.e === 'bearSnap') { this.strikes.push({ vis: 'bearSnap', k: 'metal', x: ev.x, y: ev.y, big: ev.big, t0: t, dur: ev.big ? 0.75 : 0.45 }); if (ev.big) { this.num(ev.x, ev.y - 52, 'SCHNAPP!', '#ff4d4d'); this.shakeUntil = Math.max(this.shakeUntil, t + 0.25); this.quakeUntil = Math.max(this.quakeUntil, t + 0.25); }
        } else if (ev.e === 'trap') { const P = this.P(ev.z.def.k); this.burst(ev.x, ev.y - 3, 10, [P[0], P[1], '#ffffff'], 34, 0.4, 40);
        } else if (ev.e === 'allyHeal') { const A = this.center(ev.f); this.burst(A.x, A.y - 4, 9, ['#6dff7a', '#c8ffc8', '#ffffff'], 22, 0.6, -30);
        } else if (ev.e === 'para') { const A = this.center(ev.f); this.num(A.x, A.y - 24, 'GELÄHMT', '#ffe14d'); this.burst(A.x, A.y - 4, 8, ['#ffe14d', '#ffffff'], 30, 0.35, 0);
        } else if (ev.e === 'heal') {
          const A = this.center(ev.f); this.num(A.x - 6, A.y - 10, '+' + ev.h, '#6dff7a');
        } else if (ev.e === 'ringout') {
          if (ev.abyss) { this.sinks.push(ev.f); this.burst(ev.x, ev.y, 22, ['#8a4dff', '#2b1240', '#d45bff', '#150820'], 35, 0.7, -20); this.num(ev.x, ev.y - 34, 'VERSCHLUNGEN!', '#d45bff'); }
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
      if (t < this.shakeUntil && t < this.quakeUntil) { const A = this.shakeAmp * SHAKE, S = this.S; ctx.translate(Math.round((Math.random() - 0.5) * 2 * A * S) / S, Math.round((Math.random() - 0.5) * 1.5 * A * S) / S); } else this.shakeAmp = 2;
      ctx.drawImage(this.bg, V.x, V.y, V.w, V.h);
      if (this.sim.arenaId === 'classic' || !this.sim.arenaId) { root.ArenaArt.classicAnim(this, t); this.drawTorches(t); this.drawRunes(t); } else root.ArenaArt.under(this, t);
      ctx.imageSmoothingEnabled = this.hd; for (const d of this.decals) { const left = d.t0 + d.life - t; ctx.globalAlpha = Math.max(0, Math.min(this.hd ? 0.6 : 0.9, left / 1.5, (t - d.t0) * 8)); ctx.drawImage(d.cv, Math.round(d.x - d.w / 2), Math.round(d.y - d.h / 2), d.w, d.h); } ctx.imageSmoothingEnabled = false;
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
      for (const z of this.sim.zones) this.drawZone(z, t, 'under');
      this.maws = this.maws.filter(m => t - m.t0 < 1.7); for (const m of this.maws) this.drawMaw(m, t, true);
      for (const f of this.sim.slots) if (f && f.mag && f.alive) this.magField(f, t, true);
      this.sm = false;
      const fs = [...this.sim.slots.filter(Boolean), ...this.sim.rocks.map(o => ({ rock: o, y: o.y }))].sort((a, b) => a.y - b.y);
      for (const f of fs) {
        if (f.rock) { this.drawRock(f.rock, t); continue; }
        for (const g of this.trails.get(f) || []) { ctx.globalAlpha = 0.35 * (1 - (t - g.t) / 0.18); ctx.fillStyle = COL[f.k]; ctx.fillRect(Math.round(g.x) - 16, Math.round(g.y) - 27, 32, 25); }
        ctx.globalAlpha = 1;
        const fl = this.flames.filter(o => o.f === f); for (const o of fl) this.drawFlame(o, t, false);
        for (const o of fs) if (o.sh && o.sh.b === f) this.dreamShade(o.sh, f, t); // Schatten hinter dem Ziel
        if (f.alive && (f.sh || (f.riseT && t - f.riseT < 0.5))) this.drawSunk(f, t); else if (f.alive && f.splitUntil > t && t >= f.splitT) this.drawSplit(f, t); else this.drawFighter(f, t);
        for (const o of fl) this.drawFlame(o, t, true);
      }
      this.sm = !!FX();
      for (const z of this.sim.zones) this.drawZone(z, t, 'over');
      for (const m of this.maws) this.drawMaw(m, t, false);
      for (const f of this.sim.slots) if (f && f.alive) { if (f.mag) this.magField(f, t, false); if (f.mir) this.mirDome(f, t); if (f.ctr) this.ctrFist(f, t); }
      this.drawGhosts(t);
      for (const c of this.casts) this.drawCast(c, t);
      for (const c of this.charges) this.drawCharge(c, t);
      for (const s of this.sim.shots) { if (s.ball) { this.magBall(s.x, s.y - 13, s.ball, t); if (Math.random() < 0.9) this.part(s.x - s.ux * s.ball + (Math.random() - 0.5) * s.ball, s.y - 13 - s.uy * s.ball + (Math.random() - 0.5) * s.ball, -s.ux * 30, -s.uy * 30, 0.5, ['#ffffff', '#5ab0ff', '#ff5a5a'][Math.floor(Math.random() * 3)], 2); continue; }
        if (s.free) { const P = this.P(s.k); for (let k = 1; k < 7; k++) { this.ctx.globalAlpha = 0.7 - k * 0.1; this.disc(s.x - s.ux * k * 3, s.y - 13 - s.uy * k * 3, 3.6 - k * 0.45, P[k < 3 ? 1 : 2]); } this.ctx.globalAlpha = 1; this.orb(s.x, s.y - 13, 3.5, P); continue; }
        if (s.def.spear) { this.iceSpear(s, t); continue; } if (s.def.water) { this.waterBall(s.x, s.y - 13, 6 + 2 * Math.sin((t - s.t0) * 9), t, s); continue; } if (s.def.pierce) { this.spukBall(s.x, s.y - 13, 9 + 3 * Math.sin((t - s.t0) * 9), t, s.ux); if (Math.random() < 0.8) this.part(s.x - s.ux * 8 + (Math.random() - 0.5) * 12, s.y - 13 - s.uy * 8 + (Math.random() - 0.5) * 12, -s.ux * 22, -s.uy * 22 - 8, 0.6, ['#c9a8ff', '#8a4dff', '#4a2280'][Math.floor(Math.random() * 3)], Math.random() < 0.4 ? 2 : 1); continue; } this.auraBall(s.x, s.y - 13, 7, t); if (Math.random() < 0.8) this.part(s.x - s.ux * 7, s.y - 13 - s.uy * 7, -s.ux * 30 + (Math.random() - 0.5) * 16, -s.uy * 30 + (Math.random() - 0.5) * 16, 0.35, Math.random() < 0.5 ? '#9fe0ff' : '#3f8cff', 1); }
      for (const s of this.strikes) this.drawStrike(s, t);
      this.sinks = this.sinks.filter(f => !f.alive && t - f.koT < SWALLOW); { const sm = this.sm; this.sm = false; for (const f of this.sinks) this.drawSwallow(f, t); this.sm = sm; }
      this.felled = this.felled.filter(f => t - f.t0 < 1.4);
      for (const f of this.felled) { // umstürzende Bäume: drehen sich um den Fuß, liegen kurz, verblassen
        const q = Math.min(1, (t - f.t0) / TREE_FALL), ang = q * q * Math.PI / 2 * f.dir, fade = t - f.t0 > 0.9 ? 1 - (t - f.t0 - 0.9) / 0.5 : 1, g = this.ctx, ga = g.globalAlpha;
        g.save(); g.globalAlpha = ga * Math.max(0, fade); g.translate(f.o.x, f.o.y); g.rotate(ang); g.translate(-f.o.x, -f.o.y); { const sm = this.sm; this.sm = false; this.drawObstacle({ ...f.o, hitT: null, hp: 1, grow: false }, t); this.sm = sm; } g.restore();
      }
      for (const c of this.flocks) { // Krähenschwarm: Vögel ziehen Kreise über dem Ziel, fliegen am Ende davon
        const life = Math.min(1, (t - c.t0) / 0.3), away = Math.max(0, (t - (c.t1 - 0.5)) / 0.5);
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
      if (this.hd || smooth) { // Funken als runde Punkte; schnelle ziehen einen kurzen Strich nach
        ctx.lineCap = 'round';
        for (const p of this.parts) {
          const age = p.max - p.life, r = p.s > 1 ? 0.95 : 0.62, k = Math.hypot(p.vx, p.vy) > 34 ? Math.min(0.036, age * 0.3) : 0; ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2, 0.1 + age * 12); ctx.strokeStyle = p.c; ctx.lineWidth = r * 2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * k - 0.01, p.y - p.vy * k); ctx.stroke();
        }
        ctx.lineCap = 'butt';
      } else for (const p of this.parts) { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
      ctx.globalAlpha = 1;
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
      if (this.hd) { root.ArenaHD.grassOver(this, x, yb, w, t, seed); return; }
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
        const grab = Math.min(1, p / 0.14), hx = X + (i - 1) * FW * 0.36, h = Math.max(0, (FH * (i === 1 ? 0.5 : 0.82) + 4) * grab - sink * (i === 1 ? 0.5 : 0.8)), bend = (1 - i) * 3 + Math.sin(t * 5 + i * 2) * 1.2, tx = hx + bend, ty = Y + 2 - h; if (h < 3) continue;
        for (let j = 0; j < h; j++) { const v = j / h, wx = hx + bend * v * v; this.R('#0a0414', wx - 2, Y + 2 - j, 5, 1); this.R(j % 4 ? '#2b1240' : '#4a2280', wx - 1, Y + 2 - j, 3, 1); }
        this.R('#0a0414', tx - 4, ty - 2, 9, 4); for (let c = 0; c < 4; c++) { this.R('#0a0414', tx - 4 + c * 2.5, ty - 6, 2, 5); this.R('#c9a8ff', tx - 4 + c * 2.5, ty - 7, 1, 1); } this.R('#8a4dff', tx - 1, ty - 1, 3, 1);
      }
      g.restore();
      if (Math.random() < 0.5 * open) this.part(X + (Math.random() - 0.5) * rx * 2, Y, 0, -14 - Math.random() * 18, 0.6, Math.random() < 0.5 ? '#8a4dff' : '#d45bff', 1);
    }
    drawFighter(f, t) {
      if (!f.alive && f.abyssT === f.koT && f.sinkY == null) return; // versinkt: drawSwallow malt sie über dem Riss
      // Kartenfenster 35×28, Bild in hoher Auflösung, Rest Pixelart
      const ctx = this.ctx, P = { x: Math.round(f.x), y: Math.round(f.y) }, FW = f.elite ? 53 : 35, FH = f.elite ? 42 : 28, IW = FW - 2, IH = FH - 2; // Elite: Karte 1,5× so groß
      let x = P.x - Math.floor(FW / 2), y = P.y - FH - 2;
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
        this.ringPx(P.x, P.y + 1, 11 + Math.sin(t * 8) * 1.5, 4.5, '#d45bff'); this.ringPx(P.x, y + FH + 3, 14, 4, '#f5a3ff', 0.7);
        if (Math.random() < 0.3) this.part(P.x + (Math.random() - 0.5) * 30, y + FH + 2, 0, -12 - Math.random() * 10, 0.6, Math.random() < 0.5 ? '#f5a3ff' : '#ffe0ff', 1);
      } else if (f.alive && f.liftUntil > t) y -= Math.round(Math.max(2, Math.min(28, 28 - (f.liftUntil - t) * 22)) + Math.sin(t * 20)); // Telekinese, Geysir
      if (f.alive && f.hovT1 > t) { // Himmelssturz: steigt auf, schwebt, Schatten und Wind darunter
        const h = this.hovH(f, t); y -= Math.round(h); const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.45; this.disc(P.x, P.y + 1, 13 - h * 0.12, '#0a0618', 4); ctx.globalAlpha = ga;
        for (let i = 0; i < 3; i++) { const v = (t * 1.6 + i / 3) % 1; ctx.globalAlpha = ga * 0.7 * (1 - v); this.ringPx(P.x, P.y + 1, 6 + v * 20, 2.5 + v * 7, i % 2 ? '#c9a8ff' : '#ffffff', 0.7); } ctx.globalAlpha = ga;
      }
      if (f.alive && f.leapT1 > t && t >= f.leapT0) y -= Math.round(Math.sin((t - f.leapT0) / (f.leapT1 - f.leapT0) * Math.PI) * 34); // Bauchplatscher: Sprung
      if (f.alive && f.hop) y -= Math.round(Math.sin(Math.min(1, (t - f.hop.t0) / (f.hop.t1 - f.hop.t0)) * Math.PI) * 62); // Sprungpilz: hoher Bogen
      if (f.lungeT && t - f.lungeT < 0.18) { x += (f.lungeX || 0) * 2; y += (f.lungeY || 0) * 2; }
      else if (f.alive && f.moving) y -= Math.floor(t * 8 + f.slot) % 2; // Laufschritt
      if (f.hitT && t - f.hitT < 0.15 && f.alive) x += Math.round(Math.sin(t * 90) * 1.5);
      let ko = 0;
      if (!f.alive) {
        if (f.sinkY != null) { y += Math.round(f.sinkY); x += Math.round(Math.sin(t * 26) * 0.9); } else {
        ko = Math.min(1, (t - f.koT) / 0.85); if (ko >= 1 || f.mawT) return; // mawT: steckt im Maul
        if (f.fallT && this.sim.arena.sea) { y += Math.round(ko * 12); this.ringPx(P.x, P.y + 1, 4 + ko * 16, 2 + ko * 6, '#ffffff', 0.8); this.ringPx(P.x, P.y + 1, ko * 9, ko * 3, '#e8ffff', 0.6); ctx.globalAlpha = 1 - ko; } // versinkt im Meer
        else if (f.fallT) { y += Math.round(ko * ko * 70); x += Math.round(Math.sin(ko * 9) * 2); ctx.globalAlpha = 1 - ko * 0.6; } // stürzt in die Tiefe
        else { y += Math.round(ko * 6); ctx.globalAlpha = 1 - ko; }
        }
      }
      f.bx = x; f.by = y; f.bw = FW; f.bh = FH; // wo die Karte gerade zu sehen ist (zum Antippen)
      ctx.fillStyle = '#0007'; if (this.hd) { ctx.beginPath(); ctx.ellipse(P.x + 0.5, P.y + 2, FW * 0.42, 3.6, 0, 0, 6.2832); ctx.fill(); } else { ctx.fillRect(P.x - 13, P.y + 1, 26, 2); ctx.fillRect(P.x - 9, P.y + 3, 18, 1); }
      if (this.sel === f && f.alive) this.drawSel(x, y, FW, FH + 5, t);
      if (this.sim.teams && f.alive) this.ringPx(P.x, P.y + 2, f.elite ? 20 : 13, f.elite ? 6.5 : 4.5, f.team === 'p' ? '#3fa7ff' : '#ff4d4d', 0.85); // Team-Ring
      if (f.elite && f.alive) this.eliteAura(x, y, FW, FH, t); // Elite: rotes Leuchten um die Karte
      ctx.fillStyle = f.alive ? (f.elite ? (Math.sin(t * 4) > 0 ? '#ff2a3c' : '#c8102a') : COL[f.ck || f.k]) : '#666'; ctx.fillRect(x, y, FW, FH); // Elite: roter Rahmen
      ctx.fillStyle = '#000'; ctx.fillRect(x + 1, y + 1, IW, IH);
      const im = this.img(f);
      if (im.complete && im.naturalWidth) {
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        // Full Arts (Bild über die ganze Karte): weiter herausgezoomt; sonst nur das Bildfenster der Karte
        const full = f.fullArt ?? (f.fullArt = (f.stars || 0) > 0 || rarTier(f.rar || f.rarEn) >= 4), FK = root.Fokus, F = f.fokus || (f.fokus = FK.von(f.cid || f.id, FK.art(f, full))); // Ausschnitt je Karte, damit das Gesicht zu sehen ist (fokus.js)
        if (f.animatic && f.alive) { const B = FK.bild(im, F), r = FK.rect(F, IW / IH, B.w / B.h); this.drawAlive(B, B.w * r.x, B.h * r.y, B.w * r.w, B.h * r.h, x + 1, y + 1, IW, IH, t, f.slot); } // Animatic: Bild lebt
        else try { FK.malen(ctx, im, F, x + 1, y + 1, IW, IH); } catch (e) { }
        ctx.imageSmoothingEnabled = false;
      } else { ctx.fillStyle = COL[f.k]; const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.5; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = ga; text(ctx, f.name.slice(0, 1), x + FW / 2 - 1, y + 10, '#fff'); }
      if (f.shiny && f.alive) this.drawShine(x + 1, y + 1, IW, IH, t, f.slot); // Schillernd: Glanz läuft übers Bild wie auf der Karte
      if (f.animatic && f.alive) this.aniFx(x, y, FW, FH, t, f.slot); // Animatic: Regenbogenrand und Funken
      if (f.elite && f.alive) { ctx.globalAlpha = 0.14 + 0.1 * Math.sin(t * 4); ctx.fillStyle = '#ff1a2e'; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.globalAlpha = 1; this.drawShine(x + 1, y + 1, IW, IH, t, f.slot, ELITE_SHINE); } // Elite: rot getönt + roter Schimmer
      if (f.alive && this.sim.env && this.sim.env.grass.length && !(f.floatUntil > t) && !(f.liftUntil > t) && !(f.surfUntil > t) && !(f.leapT1 > t && t >= f.leapT0) && !f.hop && this.sim.env.grass.some(g => g.st === 'norm' && inHaz(g, f.x, f.y))) this.grassOver(x, y + FH, FW, t, f.slot); // hohes Gras verdeckt die Karte unten
      if (!f.alive) { ctx.fillStyle = '#5558'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.hitT && t - f.hitT < 0.08) { ctx.fillStyle = '#ffffffcc'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.stun > t) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.09, sx = Math.round(P.x + Math.cos(a) * 9), sy = Math.round(y - 4 + Math.sin(a) * 3); ctx.fillStyle = i % 2 ? '#fff6a0' : '#ffd84a'; ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); } // Betäubung: Sterne kreisen über der Karte
      if (f.alive && f.st.iced > t) { ctx.fillStyle = '#c8f0ffa0'; ctx.fillRect(x + 1, y + 1, IW, IH); ctx.fillStyle = '#ffffffd0'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 3 + i * 5, y + 3 + (i * 7) % 12, 1, 4); } // eingefroren
      if (f.alive && f.st.slow > t) { ctx.fillStyle = '#3fa7ff44'; ctx.fillRect(x + 1, y + 1, IW, IH); }
      if (f.alive && f.st.shield > t && Math.floor(t * 6) % 2) { ctx.fillStyle = '#e6ecff'; ctx.fillRect(x - 2, y - 2, FW + 4, 1); ctx.fillRect(x - 2, y + FH + 1, FW + 4, 1); ctx.fillRect(x - 2, y - 2, 1, FH + 4); ctx.fillRect(x + FW + 1, y - 2, 1, FH + 4); }
      if (f.alive && f.taunt && f.taunt.until > t && f.taunt.by.alive) { // provoziert: pochendes Wutzeichen über der Ecke
        const z = Math.floor(t * 6) % 2, zx = x + FW - 5, zy = y - 5 - z; for (const [ox, oy, c] of [[1, 1, '#3a0614'], [0, 0, '#ff3a5a']]) { ctx.fillStyle = c; for (const [a, b, w, h] of [[2, 0, 2, 3], [0, 2, 3, 2], [6, 0, 2, 3], [7, 2, 3, 2], [2, 7, 2, 3], [0, 6, 3, 2], [6, 7, 2, 3], [7, 6, 3, 2]]) ctx.fillRect(zx + a + ox, zy + b + oy, w, h); }
      }
      if (f.alive && f.st.swift && f.st.swift.until > t) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (0.55 + 0.35 * Math.sin(t * 12)); this.ringPx(x + FW / 2, y + FH / 2, FW / 2 + 4, FH / 2 + 4, Math.floor(t * 10) % 2 ? '#ff3a5a' : '#c22cff', 0.7); ctx.globalAlpha = a0; if (Math.random() < 0.7) this.part(f.x + (Math.random() - 0.5) * 24, f.y - 4 - Math.random() * 18, -(f.vx || 0) * 0.4, -(f.vy || 0) * 0.4, 0.35, Math.random() < 0.5 ? '#ff3a5a' : '#8a4dff', 2); } // Verhöhner: schnell und schwer zu treffen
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
      if (!f.alive && f.sinkY == null) text(ctx, f.fallT ? 'RAUS!' : 'K.O.', x + FW / 2 - textW(f.fallT ? 'RAUS!' : 'K.O.') / 2, y + 10, f.fallT ? '#ffcc33' : '#ff4d4d');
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
      let out = cv; if (FX() && !this.hd) { out = document.createElement('canvas'); out.width = w * 3; out.height = h * 3; const o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(cv, 0, 0, w * 3, h * 3); } // einmal weich vergrößert statt in jedem Bild (spart Rechenzeit)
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
        if (im && im.complete && im.naturalWidth && c.f.fokus) root.Fokus.malen(g, im, c.f.fokus, px, py, 44, bh - 4);
        else { g.fillStyle = COL[c.k] || '#888'; g.fillRect(px, py, 44, bh - 4); }
        const sc = textW(c.s) * 2 + 2 > V.w - 64 ? 1 : 2, tx = px + 52, ty = by + Math.round((bh - 7 * sc) / 2);
        this.bigText(c.s, tx + 1, ty + 1, '#000000', sc); this.bigText(c.s, tx, ty, Math.floor(now / 70) % 2 ? P[0] : '#ffffff', sc);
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
      const d = ev.def, t = this.sim.t;
      if (isUlt(d) && !this.opts.idle) this.ultCast(ev);
      else if (d.tier >= 4) this.banners.push({ f: ev.a, s: d.n, t0: t, c: this.P(ev.k)[0], c2: this.P(ev.k)[2] });
      if (d.arch === 'proj') { const P = this.P(ev.k), mx = ev.ax + ev.ux * 10, my = ev.ay - 14 + ev.uy * 8; for (let i = 0; i < 7; i++) this.part(mx, my, ev.ux * (30 + Math.random() * 40) + (Math.random() - 0.5) * 25, ev.uy * (30 + Math.random() * 40) + (Math.random() - 0.5) * 25, 0.18, P[i % 3], 1); this.glows.push({ x: mx, y: my, r: 5, c: P[2], c2: P[0], t0: this.sim.t, dur: 0.15 }); }
      if (d.arch === 'proj') return this.fx.push({ k: ev.k, ax: Math.round(ev.ax), ay: Math.round(ev.ay) - 14, bx: Math.round(ev.bx), by: Math.round(ev.by) - 14, src: ev, t0: ev.t0, t1: ev.t1, seed: Math.random() * 100 });
      this.casts.push({ ...ev, seed: Math.random() * 100 });
    }
    // Konter: Faust als Pixelbild (s = Größe), zeigt nach rechts oder links
    fistPx(x, y, s, dx, C) {
      const q = Math.max(1, s / 7.5), B = ['..########..', '.#hh#hh#hh#.', '#hmm#mm#mm#.', '#mmm#mm#mm##', '#mss#ss#ss#m', '#########mm#', '#hmmmmm##mm#', '#mmmmmmmmms#', '.#ssssssss#.', '..########..'], col = { '#': C[3], h: C[0], m: C[1], s: C[2] };
      B.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') this.R(col[c], x + (dx < 0 ? 5.5 - i : i - 5.5) * q, y + (j - 5) * q, Math.ceil(q), Math.ceil(q)); }));
    }
    // Konter lädt: glühende Faust neben der Karte, wächst und wird heißer mit jeder verlorenen KP; Funken strömen hinein
    ctrFist(f, t) {
      const c = f.ctr, q = Math.max(0, Math.min(1, (t - c.t0) / (c.until - c.t0))), h = Math.min(1, c.lost / f.maxHp / 0.5), g = this.ctx, ga = g.globalAlpha, b = f.tgt && f.tgt.alive ? f.tgt : null, dx = b && b.x < f.x ? -1 : 1;
      if (c.seen !== c.lost) { if (c.seen != null) c.hitT = t; c.seen = c.lost; } const fl = Math.max(0, 1 - (t - (c.hitT ?? -9)) / 0.2);
      const s = 5 + q * 4 + h * 7 + fl * 3, x = f.x + dx * (20 + s * 0.4) - dx * q * 4 + Math.sin(t * 40) * q * 0.9, y = f.y - 13, hot = h > 0.6 ? ['#fff6c8', '#ffb03a', '#e0461a', '#4a0a08'] : h > 0.2 ? ['#ffe0b0', '#f08a3a', '#b0401a', '#3a140a'] : ['#f0d0a8', '#c8843f', '#8a5228', '#2a160a'];
      g.globalAlpha = ga * (0.14 + 0.12 * h + 0.2 * fl); this.disc(x, y, s * 1.3 + Math.sin(t * 20), hot[1]); g.globalAlpha = ga;
      for (let i = 0; i < 10; i++) { const v = (t * 1.6 + i * 0.31) % 1, a = i * 2.4, R = (1 - v) * (18 + h * 16) + s; g.globalAlpha = ga * v; this.R(i % 3 ? hot[1] : '#ffffff', x + Math.cos(a) * R, y + Math.sin(a) * R * 0.85, 2, 2); } g.globalAlpha = ga;
      this.fistPx(x, y, s, dx, fl > 0.5 ? ['#ffffff', '#ffffff', '#ffe0b0', hot[3]] : hot);
      const n = 24; for (let i = 0; i < n * q; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2; this.R(i % 2 ? '#ffd84a' : '#ffffff', x + Math.cos(a) * (s * 1.25 + 4), y + Math.sin(a) * (s * 1.25 + 4), 1, 1); } // Ladering
    }
    // Magnetkugel (s = Radius): Stahlkern mit Glanz, rote und blaue Feldbögen, kreisende Splitter
    magBall(x, y, s, t) {
      const g = this.ctx, ga = g.globalAlpha;
      g.globalAlpha = ga * 0.22; this.disc(x, y, s * 1.45 + Math.sin(t * 22), '#5ab0ff'); g.globalAlpha = ga;
      this.disc(x, y, s, '#20242e'); this.disc(x, y, s * 0.92, '#5a6074'); this.disc(x - s * 0.08, y - s * 0.1, s * 0.75, '#8c94a8'); this.disc(x - s * 0.2, y - s * 0.26, s * 0.42, '#d8dde8'); this.disc(x - s * 0.3, y - s * 0.38, s * 0.17, '#ffffff');
      for (const [c, o] of [['#ff5a5a', 0], ['#5ab0ff', Math.PI]]) for (let i = 0; i < 3; i++) { // zwei Pole: Bögen laufen um die Kugel
        const b = t * 5 + o + i * 0.5; for (let k = 0; k < s * 2.2; k++) { const q = b + k / (s * 2.2) * 1.9, R = s * (1.12 + i * 0.13); this.R(k % 5 ? c : '#ffffff', x + Math.cos(q) * R, y + Math.sin(q) * R * 0.92, 1, 1); }
      }
      const n = 4 + Math.round(s / 3); for (let i = 0; i < n; i++) { const q = -t * 4 + i / n * Math.PI * 2, R = s * 1.3 + Math.sin(t * 7 + i * 2) * 2; this.R('#20242e', x + Math.cos(q) * R - 1, y + Math.sin(q) * R * 0.5 - 1, 4, 3); this.R(i % 2 ? '#ffffff' : '#b8c0d0', x + Math.cos(q) * R, y + Math.sin(q) * R * 0.5, 2, 1); }
    }
    // Magnetsalve: Feldlinien ziehen am Boden nach innen, über der Karte wächst die Kugel mit dem erlittenen Schaden
    magField(f, t, under) {
      const m = f.mag, q = Math.max(0, Math.min(1, (t - m.t0) / (m.until - m.t0))), g = this.ctx, ga = g.globalAlpha, fade = Math.min(1, (t - m.t0) * 4);
      if (under) {
        g.globalAlpha = 0.1 * fade; this.disc(f.x, f.y, m.r, '#5ab0ff', m.r * 0.75); g.globalAlpha = 0.8 * fade;
        for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2 + t * 0.5; if (i % 6 < 4) this.R(Math.floor(i / 6) % 2 ? '#ff5a5a' : '#5ab0ff', f.x + Math.cos(a) * m.r, f.y + Math.sin(a) * m.r * 0.75, 2, 1); }
        for (let i = 0; i < 4; i++) { const v = (t * 0.9 + i / 4) % 1, R = m.r * (1 - v); g.globalAlpha = 0.5 * v * fade; this.ringPx(f.x, f.y, R, R * 0.75, i % 2 ? '#ff8a8a' : '#8ac8ff', 0.8); }
        for (let i = 0; i < 12; i++) { const v = (t * 1.3 + i * 0.37) % 1, a = i / 12 * Math.PI * 2 + v * 0.9, R = m.r * (1 - v); g.globalAlpha = v * fade; for (let k = 0; k < 6; k++) this.R(k < 2 ? '#ffffff' : i % 2 ? '#ff5a5a' : '#5ab0ff', f.x + Math.cos(a - k * 0.03) * (R + k * 1.6), f.y + Math.sin(a - k * 0.03) * (R + k * 1.6) * 0.75, 1, 1); }
        g.globalAlpha = ga; return;
      }
      const st = MAG_STEP(m.dmg, f.maxHp), want = m.d.ball[0] + (m.d.ball[1] - m.d.ball[0]) * st / 9; m.vs = (m.vs || 1) + (want - (m.vs || 1)) * 0.12; // wächst weich
      const s = Math.max(1.5, m.vs * Math.min(1, 0.25 + q * 0.75)); this.magBall(f.x, f.y - 34 - s, s, t);
      if (m.until - t < 0.25) { g.globalAlpha = 0.6; this.ringPx(f.x, f.y - 34 - s, s * (1 + (0.25 - m.until + t) * 6), s * (1 + (0.25 - m.until + t) * 6), '#ffffff'); }
      g.globalAlpha = ga;
    }
    // Spiegelblase: schillernde Kuppel, blitzt beim Abprallen auf, flackert kurz vor dem Platzen
    mirDome(f, t) {
      const m = f.mir, g = this.ctx, ga = g.globalAlpha, grow = Math.min(1, (t - m.t0) / 0.18), left = m.until - t, hit = Math.max(0, 1 - (t - (m.hitT ?? -9)) / 0.25), R = m.r * grow * (1 + hit * 0.05), x = f.x, y = f.y - 13, ry = R * 0.92;
      if (left < 0.5 && Math.floor(t * 16) % 2) g.globalAlpha = 0.45;
      const a0 = g.globalAlpha; g.globalAlpha = a0 * (0.13 + hit * 0.3); this.disc(x, y, R, hit > 0.4 ? '#ffffff' : '#d45bff', ry); g.globalAlpha = a0 * 0.9;
      const C = ['#ffffff', '#ffc2f4', '#d45bff', '#9fe7ff', '#c8b0ff'];
      for (let i = 0, n = Math.round(R * 5); i < n; i++) { const a = i / n * Math.PI * 2; this.R(C[Math.floor((a / (Math.PI * 2) * 10 + t * 2.4) % 5 + 5) % 5], x + Math.cos(a) * R, y + Math.sin(a) * ry, 2, 2); } // schillernder Rand
      g.globalAlpha = a0 * 0.5; for (let i = 0; i < 2; i++) { const v = (t * 0.7 + i / 2) % 1, w = Math.sin(v * Math.PI) * R; this.ringPx(x, y - ry + v * ry * 2, w, w * 0.22, i ? '#9fe7ff' : '#ffc2f4', 0.45); } // Lichtband läuft über die Kuppel
      g.globalAlpha = a0; for (let k = 0; k < 9; k++) { const a = -2.5 + k * 0.09; this.R('#ffffff', x + Math.cos(a) * R * 0.8, y + Math.sin(a) * ry * 0.8, 2, 2); } this.R('#ffffff', x + R * 0.5, y + ry * 0.55, 2, 1);
      g.globalAlpha = ga;
    }
    // Aurasphäre: blaue Energiekugel mit hellem Kern und umlaufenden Bögen (s = Radius)
    auraBall(x, y, s, t) {
      const g = this.ctx; g.globalAlpha = 0.3; this.disc(x, y, s * 1.7 + Math.sin(t * 24), '#2a6aff'); g.globalAlpha = 1;
      this.disc(x, y, s, '#1f5ce0'); this.disc(x, y, s * 0.78, '#4aa8ff'); this.disc(x - s * 0.12, y - s * 0.12, s * 0.45, '#d8f4ff');
      this.ringPx(x, y, s * 1.35, s * (0.35 + 0.25 * Math.sin(t * 9)), '#9fe0ff', 0.7); this.ringPx(x, y, s * (0.35 + 0.25 * Math.cos(t * 9)), s * 1.35, '#6ac0ff', 0.7);
    }
    // Hydrokanone: praller Wasserball mit Glanzlicht und wandernder Welle; im Flug (sh) mit Tropfenschweif und Schatten
    waterBall(x, y, s, t, sh) {
      const g = this.ctx, ga = g.globalAlpha;
      if (sh) {
        g.globalAlpha = ga * 0.3; this.disc(sh.x, sh.y + 1, s, '#0a2030', s * 0.4); g.globalAlpha = ga;
        for (let i = 1; i < 6; i++) { g.globalAlpha = ga * (0.75 - i * 0.12); this.disc(x - sh.ux * i * 4, y - sh.uy * i * 4 + Math.sin(t * 30 + i) * 1.2, Math.max(1, s * (0.85 - i * 0.13)), i % 2 ? '#3fa7ff' : '#8fd3ff'); } g.globalAlpha = ga;
        if (Math.random() < 0.8) this.part(x - sh.ux * 8, y - sh.uy * 8, -sh.ux * 25 + (Math.random() - 0.5) * 24, -sh.uy * 25 + (Math.random() - 0.5) * 24, 0.4, Math.random() < 0.5 ? '#e6f7ff' : '#3fa7ff', 1, 60);
      }
      g.globalAlpha = ga * 0.25; this.disc(x, y, s * 1.6, '#3fa7ff'); g.globalAlpha = ga;
      this.disc(x, y, s, '#1f4fa8'); this.disc(x, y, s * 0.84, '#3fa7ff'); this.disc(x - s * 0.1, y - s * 0.15, s * 0.6, '#8fd3ff');
      if (s > 3) { for (let k = -s * 0.7; k <= s * 0.7; k++) this.R('#e6f7ff', x + k, y + s * 0.25 + Math.sin(k * 0.8 + t * 14) * 1.2, 1, 1); this.R('#ffffff', x - s * 0.45, y - s * 0.55, 2, 2); }
    }
    // Spukball: dunkle Geisterkugel mit violettem Schein, Augen und züngelndem Rand (s = Radius, pulsiert)
    spukBall(x, y, s, t, ux = 1) {
      const g = this.ctx, ga = g.globalAlpha, dx = ux < 0 ? -1 : 1;
      g.globalAlpha = ga * 0.28; this.disc(x, y, s * 1.75, '#8a4dff'); g.globalAlpha = ga;
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + t * 2.5, l = s * (1.12 + 0.22 * Math.sin(t * 11 + i * 2.1)); this.disc(x + Math.cos(a) * l * 0.85, y + Math.sin(a) * l * 0.85, Math.max(1, s * 0.3), i % 2 ? '#6a2ec8' : '#8a4dff'); }
      this.disc(x, y, s, '#2b1240'); this.disc(x, y, s * 0.8, '#150820'); this.disc(x - s * 0.3, y - s * 0.4, s * 0.22, '#6a3ab0');
      if (s > 5) { this.R('#ff5ad8', x + dx * s * 0.12 - 1, y - 2, 2, 3); this.R('#ff5ad8', x + dx * s * 0.6 - 1, y - 2, 2, 3); }
      this.ringPx(x, y, s * 1.5, s * 1.5, '#c9a8ff', 0.5);
    }
    // Heiligenschein: Doppelring mit Strahlen und vier Edelsteinen in der Typfarbe, dreht sich langsam (o: 1 = nur vorn, -1 = nur hinten, 0 = ganz)
    haloPx(x, y, rx, ry, t, P, o = 0) {
      const ok = a => !o || (Math.sin(a) >= 0) === (o > 0), n = Math.round(rx * 4.2);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (!ok(a)) continue; const hx = x + Math.cos(a) * rx, hy = y + Math.sin(a) * ry; this.R('#a8681a', hx - 1, hy + 1, 3, 2); this.R(i % 2 ? '#ffd86a' : '#fff6c8', hx, hy, 2, 1); if (i % 2) this.R('#e0a030', x + Math.cos(a) * rx * 0.8, y + Math.sin(a) * ry * 0.8, 1, 1); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.6, L = i % 3 ? 0.14 : 0.3; if (!ok(a)) continue; for (let k = 0; k <= 5; k++) { const q = 1.03 + L * k / 5; this.R(k < 3 ? '#ffffff' : '#ffd86a', x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, k < 3 ? 2 : 1, 1); } if (i % 3 === 0) { const gx = x + Math.cos(a) * rx * 0.9, gy = y + Math.sin(a) * ry * 0.9; this.disc(gx, gy, 3, '#fff6c8', 2.4); this.disc(gx, gy, 2, P[2], 1.6); } }
    }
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
    // Traumfresser: Karte versinkt in einer Schattenpfütze bzw. steigt wieder daraus auf
    drawSunk(f, t) {
      const s = f.sh, X = Math.round(s ? s.x : f.x), Y = Math.round(s ? s.y : f.y), g = this.ctx, H = (f.elite ? 42 : 28) + 8, W2 = f.elite ? 30 : 20;
      const q = s ? Math.min(1, (t - s.t0) / 0.38) : 1 - Math.min(1, (t - f.riseT) / 0.5), k = q * q * (3 - 2 * q); // 0 = oben, 1 = ganz im Boden
      const pud = s ? (q < 1 ? q : Math.max(0.35, 1 - (t - s.t0 - 0.38) * 1.6) + 0.06 * Math.sin(t * 9)) : Math.min(1, q * 2.2), pr = W2 * (0.35 + 0.75 * pud);
      g.globalAlpha = 0.35 * pud; this.disc(X, Y + 2, pr * 1.35, '#8a4dff', pr * 0.5); g.globalAlpha = Math.min(1, pud * 1.4); this.disc(X, Y + 2, pr, '#150820', pr * 0.36); this.disc(X, Y + 2, pr * 0.65, '#000000', pr * 0.22); g.globalAlpha = 1;
      if (q < 1) {
        g.save(); g.beginPath(); g.rect(X - 60, Y - 140, 120, 143); g.clip(); g.translate(0, Math.round(k * H)); this.drawFighter(f, t);
        g.globalAlpha = Math.min(0.92, k * 1.3); g.fillStyle = '#150820'; g.fillRect(f.bx, f.by, f.bw, f.bh); // wird zum Schatten
        if (k > 0.25) { g.globalAlpha = Math.min(1, k * 1.5); this.R('#7ff0ff', X - 7, f.by + 9, 4, 2); this.R('#7ff0ff', X + 4, f.by + 9, 4, 2); }
        g.restore(); g.globalAlpha = 1;
        for (let i = 0; i < 7; i++) { const a = i / 6 * 2 - 1, hh = (7 + 7 * Math.abs(Math.sin(i * 1.7 + t * 9))) * Math.min(1, pud * 1.3); for (let j = 0; j < hh; j++) this.R(j > hh - 3 ? '#8a4dff' : '#150820', X + a * pr * 0.95 + Math.sin(t * 8 + i + j * 0.35) * 2, Y + 3 - j, j < hh * 0.5 ? 3 : 2, 1); } // Schattenflammen am Rand
        if (Math.random() < 0.6) this.part(X + (Math.random() - 0.5) * pr * 1.8, Y, (Math.random() - 0.5) * 8, -22 - Math.random() * 25, 0.6, Math.random() < 0.5 ? '#8a4dff' : '#2b1240', 2);
      }
    }
    // Kleiner Schatten mit leuchtenden Augen: wächst schräg hinter dem Ziel aus dem Boden, beugt sich vor, schlägt zu, versinkt
    dreamShade(s, b, t) {
      const p0 = s.t0 + 0.25, up = Math.max(0, Math.min(1, (t - p0) / 0.35)), down = Math.max(0, Math.min(1, (t - s.hit - 0.15) / 0.4)), k = up * (1 - down) ; if (t < p0 || down >= 1) return;
      const g = this.ctx, hit = Math.max(0, 1 - Math.abs(t - s.hit) / 0.14), w2 = b.elite ? 26 : 17, x = b.x + s.side * (w2 + 1 - hit * 7), y = b.y - 5, hh = 40 * k, lean = -s.side * (4 + hit * 8);
      g.globalAlpha = 0.9 * Math.min(1, k * 2 + 0.2); this.disc(x, y + 1, 12, '#8a4dff', 4); this.disc(x, y + 1, 10, '#0a0414', 3); g.globalAlpha = 1;
      const at = v => x + lean * v * v + Math.sin(t * 7 + v * 5) * 1.2 * (1 - v);
      for (let j = 0; j < hh; j++) { const v = j / 40, top = hh - j, w = Math.max(1, (v < 0.55 ? 7 - v * 5 : 7.5) * (top < 6 ? Math.sqrt(top / 6) : 1)); this.R('#6a2ec8', at(v) - w - 1, y - j, w * 2 + 2, 1); }
      for (let j = 0; j < hh - 1; j++) { const v = j / 40, top = hh - j, w = Math.max(0.5, (v < 0.55 ? 7 - v * 5 : 7.5) * (top < 6 ? Math.sqrt(top / 6) : 1)); this.R('#0a0414', at(v) - w, y - j, w * 2, 1); }
      if (hh > 12) { const v = (hh - 8) / 40, ex = at(v), ey = y - hh + 8, gl = hit > 0.2 ? '#ffffff' : '#7ff0ff'; g.globalAlpha = 0.35; this.disc(ex, ey, 9, '#3fc8ff', 5); g.globalAlpha = 1; this.R(gl, ex - 5, ey, 4, 2); this.R(gl, ex + 2, ey, 4, 2); this.R(gl, ex - 5, ey - 1, 2, 1); this.R(gl, ex + 4, ey - 1, 2, 1); this.R('#ff3a5a', ex - 3, ey, 1, 2); this.R('#ff3a5a', ex + 3, ey, 1, 2); }
      if (hh > 26) for (const o of [0, 1]) { const ax = at(0.55) - s.side * (6 + hit * 14), ay = y - hh * 0.55 - o * 7 + hit * 4; this.linePx(at(0.5), y - hh * 0.5 - o * 3, ax, ay, '#0a0414', 3); for (let c = -1; c <= 1; c++) this.R('#c9a8ff', ax - s.side * 2, ay + c * 2, 2, 1); } // Arme mit Krallen
      if (Math.random() < 0.5) this.part(x + (Math.random() - 0.5) * 16, y - Math.random() * hh, 0, -14, 0.5, '#6a2ec8', 1);
    }
    // Strahl-Attacken laden auf: Energie strömt von allen Seiten in eine wachsende Kugel vor der Karte, Ringe ziehen sich zusammen, kurz vor dem Schuss blitzt sie weiß
    hovH(f, t) { return 40 * Math.sin(Math.min(1, (t - f.hovT0) / 0.5) * Math.PI / 2) * Math.min(1, (f.hovT1 - t) / 0.12) + Math.sin(t * 5) * 2; }
    drawCharge(c, t) {
      const d = c.def, a = c.a, P = this.P(c.k), g = this.ctx, big = d.tier >= 4 ? 1.5 : 1, q = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0 || 1))), left = c.t1 - t;
      if (t < c.tc && a.tgt && a.tgt.alive) { const vx = a.tgt.x - a.x, vy = a.tgt.y - a.y, l = Math.hypot(vx, vy) || 1; c.ux = vx / l; c.uy = vy / l; } // zielt mit, bis der Strahl feststeht
      const x = a.x + (c.ux || 0) * 15, y = a.y - 14 + (c.uy || 0) * 11 - (d.hover && a.hovT1 > t ? this.hovH(a, t) : 0), s = (1.5 + 6 * q * (2 - q)) * big, ga = g.globalAlpha;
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
    ribbonsPx(z, t, life) {
      const a = z.a, d = z.def, R = z.r, foes = this.sim.foesOf(a).filter(f => ell(f.x, f.y, z.x, z.y) <= R + 4).sort((f, h) => ell(f.x, f.y, z.x, z.y) - ell(h.x, h.y, z.x, z.y)).slice(0, 2).sort((f, h) => f.x - h.x); // linkes Band nimmt das linke Ziel
      const beat = ((t - z.t0 - 0.05) / d.tick) % 1, snap = beat < 0 ? 0 : beat < 0.2 ? 1 : beat > 0.72 ? (beat - 0.72) / 0.28 : Math.max(0, 1 - (beat - 0.2) / 0.25); // 1 = ausgestreckt
      z.rb = z.rb || [{ a: Math.PI * 0.8, l: 0 }, { a: Math.PI * 0.2, l: 0 }]; const dt = Math.min(0.05, Math.max(0, t - (z.rt ?? t))); z.rt = t;
      z.rb.forEach((b, i) => {
        const sd = i ? 1 : -1, f = foes.length ? foes[i % foes.length] : null, x0 = a.x + sd * 15, y0 = a.y - 19;
        let ta = f ? Math.atan2((f.y - 13 - y0) / 0.8, f.x - x0) : b.a + sd * 1.2 * dt * 6, tl = f ? Math.max(R + 4, Math.min(R + 12, Math.hypot(f.x - x0, (f.y - 13 - y0) / 0.8) + 4)) : R + 4;
        let da = Math.atan2(Math.sin(ta - b.a), Math.cos(ta - b.a)); b.a += da * Math.min(1, dt * 14); b.l += (tl * (0.85 + 0.15 * snap) - b.l) * Math.min(1, dt * 20);
        const L = b.l * life, cx = Math.cos(b.a), cy = Math.sin(b.a) * 0.8, n = Math.max(8, Math.round(L * 2.4)), amp = 3.5 + 2.5 * (1 - snap), bow = sd * (5 + 6 * (1 - snap));
        const pt = u => { const w = Math.sin(u * 13 - t * 15 + i * 2.1) * amp * Math.min(1, u * 2.2) * (1 - 0.35 * snap * u) + Math.sin(u * Math.PI) * bow; return [x0 + cx * L * u - cy * w, y0 + cy * L * u + cx * w]; };
        for (const pass of [0, 1]) for (let k = 0; k <= n; k++) { // erst Kontur, dann Band
          const u = k / n, [px, py] = pt(u), tw = Math.cos(u * 13 - t * 15 + i * 2.1), h = 2 + Math.round(2 * Math.abs(tw)); // Band dreht sich in der Welle: mal breit, mal schmal
          if (!pass) { this.R('#7a1f5c', px - 1, py - h / 2 - 1, 4, h + 2); continue; }
          const c = u > 0.95 ? '#8fd8ff' : u > 0.89 ? '#2f4fa8' : tw > 0.25 ? '#ff8fd0' : tw < -0.25 ? '#e0489c' : '#ffc2e8'; // Ober- und Unterseite, Glanz an der Kante
          this.R(c, px, py - h / 2, 2, h); if (tw > 0.6 && u < 0.89) this.R('#ffe3f4', px, py - h / 2, 2, 1);
        }
        this.disc(x0, y0, 4, '#7a1f5c'); this.disc(x0 - 3, y0 - 1, 2.6, '#ff8fd0'); this.disc(x0 + 3, y0 - 1, 2.6, '#ff8fd0'); this.disc(x0, y0, 1.6, '#fff0f8'); // Schleife am Ansatz
        if (snap >= 1 && f) { const [px, py] = pt(1); for (let k = 0; k < 6; k++) { const q = k / 6 * Math.PI * 2 + t; this.R('#ffffff', px + Math.cos(q) * 6, py + Math.sin(q) * 6, 2, 2); } }
      });
    }
    // Eisspeer im Flug: langer Kristallspeer mit heller Spitze, dahinter Frostspur und Splitter
    iceSpear(s, t) {
      const g = this.ctx, ux = s.ux, uy = s.uy, x = s.x, y = s.y - 13, L = 36, tip = 11, ga = g.globalAlpha;
      g.globalAlpha = 0.28; this.disc(s.x - ux * 8, s.y + 1, 13, '#0a2030', 4); g.globalAlpha = 1;
      for (let k = L; k < L + 34; k += 2) { g.globalAlpha = 0.6 * (1 - (k - L) / 34); const j = Math.sin(k * 0.7 + t * 40) * 4; this.R(k % 4 ? '#d4f6ff' : '#7fd4ff', x + ux * (14 - k) - uy * j, y + uy * (14 - k) + ux * j, 2, 2); }
      g.globalAlpha = 0.3; for (let k = 0; k < L; k += 3) this.disc(x + ux * (14 - k), y + uy * (14 - k), 6, '#7fd4ff'); g.globalAlpha = 1;
      for (let k = 0; k < L; k += 0.5) { // Kontur, Körper, Glanzkante
        const w = k < tip ? k / tip * 4.2 : 4.2 - (k - tip) / (L - tip) * 3, px = x + ux * (14 - k), py = y + uy * (14 - k);
        for (let j = -w - 1; j <= w + 1; j += 0.5) { const e = Math.abs(j) > w; this.R(e ? '#1f5a8a' : k < 4 ? '#ffffff' : j < -w * 0.35 ? '#ffffff' : j < w * 0.35 ? '#9fe7ff' : '#4aa8dc', px - uy * j, py + ux * j); }
      }
      for (const o of [0.45, 0.65]) for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) this.R(k < 3 ? '#9fe7ff' : '#ffffff', x + ux * (14 - L * o - k) - uy * sd * (3 + k * 0.9), y + uy * (14 - L * o - k) + ux * sd * (3 + k * 0.9), 2, 1); // Seitenkristalle
      const v = (t * 3) % 1; this.R('#ffffff', x + ux * (14 - v * L) - 1, y + uy * (14 - v * L) - 1, 3, 3); // Lichtreflex läuft durch
      if (Math.random() < 0.9) this.part(x - ux * 18 + (Math.random() - 0.5) * 10, y - uy * 18 + (Math.random() - 0.5) * 10, -ux * 25 + (Math.random() - 0.5) * 20, -uy * 25 - 6, 0.5, ['#ffffff', '#d4f6ff', '#9fe7ff'][Math.floor(Math.random() * 3)], Math.random() < 0.4 ? 2 : 1, 30);
      g.globalAlpha = ga;
    }
    drawCast(c, t) {
      if (c.def.arch === 'judgment') { // Arceus sammelt Licht: Zeichen am Boden, Heiligenschein, Kugel über der Karte
        if (!c.a.alive || t > c.t1) return;
        const q = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0))), e = q * (2 - q), x = c.a.x, y = c.a.y, g = this.ctx, P = this.P(c.k), oy = y - 48;
        g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, y - 130, 0, y + 6); gr.addColorStop(0, '#ffd86a00'); gr.addColorStop(1, '#ffd86a'); g.fillStyle = gr; g.globalAlpha = 0.4 * e; g.fillRect(x - 24 * e, y - 130, 48 * e, 134); g.globalAlpha = 0.45 * e; g.fillRect(x - 10 * e, y - 130, 20 * e, 134); g.globalAlpha = 0.4 * e; this.disc(x, y + 1, 34 * e, '#d89a2a', 16 * e); g.globalCompositeOperation = 'source-over';
        g.globalAlpha = e; this.haloPx(x, y + 1, 33 * e, 16 * e, t * 2.2, P, 1); this.haloPx(x, y - 16, 38 * e, 11 * e, -t * 1.6, P, 1);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; this.disc(x, oy, 3 + 15 * q + Math.sin(t * 30), '#ffb82a'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; this.disc(x, oy, 2 + 8 * q, '#ffe08a'); this.disc(x, oy, 1 + 5.5 * q, '#ffffff');
        for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, R0 = 30 + Math.random() * 22; this.part(x + Math.cos(a) * R0, oy + Math.sin(a) * R0 * 0.8, -Math.cos(a) * R0 * 2.4, -Math.sin(a) * R0 * 1.9, 0.4, ['#ffffff', '#ffe08a', P[1]][Math.floor(Math.random() * 3)], Math.random() < 0.3 ? 2 : 1); }
        g.globalAlpha = 1; return;
      }
      if (c.def.arch === 'dream') return; // zeichnen drawSunk und dreamShade
      if (c.def.spear) return; // Aufladen zeichnet drawCharge
      if (c.def.arch === 'sphere') { // lädt an Lucarios Platz auf und wird langsam größer
        if (!c.a.alive) return;
        const q = Math.min(1, (t - c.t0) / (c.t1 - c.t0)), x = c.a.x + c.ux * 13, y = c.a.y - 15 + c.uy * 8, an = Math.random() * 6.28;
        if (c.def.water) { this.waterBall(x, y, 1 + 5 * q, t); if (Math.random() < 0.8) this.part(x + Math.cos(an) * 18, y + Math.sin(an) * 14, -Math.cos(an) * 45, -Math.sin(an) * 35, 0.3, Math.random() < 0.5 ? '#e6f7ff' : '#3fa7ff', 1); return; }
        if (c.def.pierce) { this.spukBall(x, y, 1 + 8 * q, t, c.ux); if (Math.random() < 0.7) this.part(x + Math.cos(an) * 20, y + Math.sin(an) * 16, -Math.cos(an) * 45, -Math.sin(an) * 36, 0.35, Math.random() < 0.5 ? '#c9a8ff' : '#6a2ec8', 1); return; }
        this.auraBall(x, y, 1 + 6 * q, t); if (Math.random() < 0.7) this.part(x + Math.cos(an) * 20, y + Math.sin(an) * 16, -Math.cos(an) * 45, -Math.sin(an) * 36, 0.35, Math.random() < 0.5 ? '#9fe0ff' : '#4aa8ff', 1);
        return;
      }
      if (t > c.t1) return;
      if (c.def.vis === 'thunderSlash') { // beim Ansturm: Blitze knistern um die Karte, ein geladener Hieb wird ausgeholt
        if (!c.a.alive) return; const q = (t - c.t0) / (c.t1 - c.t0 || 1), X = c.a.x, Y = c.a.y - 15, sd = Math.floor(t * 24), P = this.P(c.k);
        for (let i = 0; i < 3; i++) { const a = sd * 1.7 + i * 2.1; this.boltPx(X + Math.cos(a) * 14, Y + Math.sin(a) * 11, X + Math.cos(a) * 25, Y + Math.sin(a) * 19, P, 1, sd + i); }
        const hx = X + c.ux * 10 - c.uy * 12, hy = Y + c.uy * 8 - 10 + 8 * q; this.disc(hx, hy, 5 + 2 * Math.sin(t * 40), '#ffe14d'); this.disc(hx, hy, 3, '#ffffff'); return;
      }
      const d = c.def, P = this.P(c.k), p = Math.max(0, Math.min(1, (t - c.t0) / (c.t1 - c.t0 || 1)));
      const A = { x: c.a.x, y: c.a.y - 14 }, bx = c.bx, by = c.by;
      if (d.arch === 'beam') { // Aufladen am Angreifer
        const s = 1 + p * (d.tier >= 4 ? 4 : 2); if (!d.chargeT) this.orb(A.x + c.ux * 8, A.y + c.uy * 6, s, P);
        if (d.vis === 'wave') { for (let i = -6; i <= 6; i++) this.R(i % 2 ? P[1] : P[2], A.x + i, c.a.y + 2 - p * 6 - Math.abs(Math.sin(t * 12 + i)) * 2, 1, 2); }
        return;
      }
      if (d.arch === 'melee' || d.arch === 'chain') { if (!d.dash) this.orb(A.x + c.ux * 6, A.y + c.uy * 4, 1 + p * 1.5, P); return; }
      if (d.arch === 'multi' && d.cloud) { this.marker(bx, by, d.r, P, t, p); this.hailCloud(bx, by, d.r, p, t); return; } // Hagelwolken ziehen auf
      if (d.arch === 'multi') { this.marker(bx, by, d.r, P, t, p); this.orb(A.x, A.y - 10 - p * 6, 1 + p * 3, P); return; }
      switch (d.from) {
        case 'proj': {
          if (d.lob) { // Matschbombe: wabbeliger Klumpen fliegt langsam im hohen Bogen und tropft
            const x = A.x + (bx - A.x) * p, y = A.y - 14 + (by - A.y + 10) * p - Math.sin(p * Math.PI) * 42, w = 1 + 0.18 * Math.sin(t * 16), sh = 4 + p * 4;
            this.disc(A.x + (bx - A.x) * p, A.y + (by - A.y) * p + 1, sh, '#0006', sh * 0.45); if (p > 0.45) this.marker(bx, by, d.r, P, t, p);
            this.disc(x, y, 9 * w, '#3a1258', 9 / w); this.disc(x, y, 7.5 * w, '#7a2eb0', 7.5 / w); this.disc(x - 1, y - 1, 5 * w, '#a04de0', 5 / w); this.disc(x - 3, y - 3, 2, '#e0b0ff', 1.6); this.disc(x + 3, y + 2, 1.6, '#8ad84a', 1.4); this.disc(x - 4, y + 3, 1.2, '#8ad84a', 1);
            if (Math.random() < 0.55) this.part(x + (Math.random() - 0.5) * 10, y + 6, (Math.random() - 0.5) * 8, 10, 0.5, Math.random() < 0.6 ? '#a04de0' : '#6a2a9a', 2, 90);
            break;
          }
          const x = A.x + (bx - A.x) * p, y = A.y + (by - 14 - A.y) * p - Math.sin(p * Math.PI) * 12; this.orb(x, y, 2 + Math.floor(d.tier / 2), P); break; }
        case 'sky': {
          for (const [mx, my] of c.at || [[bx, by]]) this.marker(mx, my, d.r, P, t, p);
          if (d.vis === 'thunder') { const w = 6 + p * d.r; this.disc(bx, 22, w, '#2a2440', 6); this.disc(bx - w * 0.4, 20, w * 0.5, '#3a3456', 4); if (Math.random() < 0.1) this.linePx(bx + (Math.random() - 0.5) * w, 26, bx + (Math.random() - 0.5) * w, 34, P[1]); }
          if (d.vis === 'moonRay') this.bigMoon(bx, Math.min(1, p * 1.15), t, by); // Mond erscheint
          if (d.vis === 'solarFall') this.solarRay(bx, by, 2 + p * 3, 0.25 + 0.5 * p, t, true); // Sonnenlicht bündelt sich
          const fT = d.fallT || 0.45, q = (t - (c.t1 - fT)) / fT; if (q > 0 && d.fall) for (const [mx, my] of c.at || [[bx, by]]) this.drawFall(d.fall, mx, my, q, P, t);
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
    // Hindernisse der Arenen (Baum, Basalt, Statue, Säule, Kristall, Laterne, Grabstein): wackeln bei Treffern, Risse ab halber Kraft
    drawObstacle(o, t) {
      if (this.sim.env && root.ArenaArt.object(this, o, t)) return; // neue Objekte: arena-art.js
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
    // Mondsegen: riesiger Vollmond über dem Ziel, q = 0 unsichtbar bis 1 ganz da
    moonY(ty) { return this.view.y + Math.max(34, Math.min(84, ty - this.view.y - 64)); } // unter dem Namensbanner, über der Karte
    bigMoon(x, q, t, ty, fade = 1, aim = true) {
      const g = this.ctx, ga = g.globalAlpha, R = 30 * (1 - (1 - q) ** 3), y = this.moonY(ty) - (1 - q) * 14; if (R < 1) return y;
      g.globalAlpha = fade * 0.1; this.disc(x, y, R * 1.7, '#dfe8ff'); g.globalAlpha = fade * 0.18; this.disc(x, y, R * 1.35, '#dfe8ff');
      g.globalAlpha = fade * Math.min(1, q * 2); this.disc(x, y, R + 1, '#8fa0d0'); this.disc(x, y, R, '#f4f6ff'); this.disc(x - R * 0.12, y - R * 0.1, R * 0.86, '#ffffff');
      for (const [a, b, c] of [[-0.4, -0.3, 0.2], [0.3, 0.15, 0.26], [-0.15, 0.45, 0.15], [0.45, -0.42, 0.13], [-0.6, 0.18, 0.11], [0.05, -0.6, 0.1]]) { this.disc(x + a * R, y + b * R, c * R, '#c4cee8'); this.disc(x + a * R + 1, y + b * R + 1, c * R * 0.75, '#d8e0f4'); }
      for (let i = 0; i < 10; i++) { const a = i * 2.4 + t * 0.7, l = R * (1.25 + 0.2 * Math.sin(t * 5 + i)); this.R('#ffffff', x + Math.cos(a) * l, y + Math.sin(a) * l, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
      if (q > 0.5 && aim) { g.globalAlpha = fade * (q - 0.5); this.R('#ffffff', x - 1, y + R, 2, Math.max(0, ty - y - R)); } // Zielstrahl
      g.globalAlpha = ga; return y;
    }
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
      const g = this.ctx, ga = g.globalAlpha, cy = this.view.y + 14, w = r * 1.05; // v213: Wolke hängt oben am Himmel
      g.globalAlpha = ga * 0.25 * a; this.disc(x, y, r, '#1a2a44', r * 0.6); // Schatten am Boden
      g.globalAlpha = ga * 0.92 * a;
      for (let i = 0; i < 7; i++) { const q = i / 6 - 0.5, px = x + q * w * 1.7 + Math.sin(t * 1.3 + i) * 2, rr = w * (0.32 + 0.12 * Math.cos(i * 1.9)); this.disc(px, cy - Math.abs(Math.sin(i * 2.3)) * 4, rr, '#5a6478', rr * 0.55); }
      for (let i = 0; i < 5; i++) { const q = i / 4 - 0.5, px = x + q * w * 1.3 + Math.sin(t * 1.7 + i * 2) * 2, rr = w * 0.26; this.disc(px, cy - 6, rr, '#8a94a8', rr * 0.5); this.disc(px - rr * 0.3, cy - 8, rr * 0.5, '#b8c2d4', rr * 0.25); }
      g.globalAlpha = ga;
    }
    drawFall(kind, x, y, q, P, t) {
      if (kind === 'judge') { // Urteilskraft: goldweißes Licht fällt aus der Himmelsöffnung
        const V = this.view, g = this.ctx, sx = x + (V.x + V.w / 2 - x) * 0.28, sy = V.y + 26, k = q * q, hx = sx + (x - sx) * k, hy = sy + (y - 6 - sy) * k, dx = sx - x, dy = sy - y + 6, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
        g.globalAlpha = 0.3 + 0.5 * q; this.ringPx(x, y, 24 - 11 * q, (24 - 11 * q) * 0.55, '#ffd86a', 0.7); this.ringPx(x, y, 7 + 3 * Math.sin(t * 18), 4, '#fff6c8', 0.9); // Zielkreis
        g.globalCompositeOperation = 'lighter';
        for (let i = 26; i >= 1; i--) { const f = 1 - i / 27, d = i * 3.1; if (hy + uy * d < V.y - 4) continue; g.globalAlpha = 0.8 * f; this.disc(hx + ux * d, hy + uy * d, Math.max(1, 5.5 * f), i > 15 ? '#8a5a10' : i > 7 ? '#d89a2a' : '#ffe08a'); }
        g.globalAlpha = 0.4; this.disc(hx, hy, 12, '#ffc83a'); g.globalAlpha = 0.6; this.disc(hx, hy, 8, P[2]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        this.disc(hx, hy, 5, '#ffe9a0'); this.disc(hx, hy, 3.4, '#ffffff'); const s = 9 + 3 * Math.sin(t * 40); for (let i = 1; i < s; i++) { g.globalAlpha = 1 - i / s; this.R('#ffffff', hx - i, hy, 1, 1); this.R('#ffffff', hx + i, hy, 1, 1); this.R('#ffffff', hx, hy - i, 1, 1); this.R('#ffffff', hx, hy + i, 1, 1); }
        g.globalAlpha = 1; if (Math.random() < 0.7) this.part(hx + (Math.random() - 0.5) * 8, hy, (Math.random() - 0.5) * 14, -8, 0.5, Math.random() < 0.6 ? '#ffe08a' : '#ffffff', 1);
        return;
      }
      if (kind === 'hail') { // v213: dickes Hagelkorn fällt aus der Wolke am Himmel bis auf den Boden
        const top = Math.max(60, y - this.view.y - 14), hx = x - 14 * (1 - q), hy = y - 4 - top * (1 - q), sh = 2 + q * 5, g = this.ctx, ga = g.globalAlpha;
        this.disc(x, y + 1, sh, '#0006', sh * 0.45);
        for (let i = 1; i < 9; i++) { g.globalAlpha = ga * (0.75 - i * 0.08); this.R(i < 4 ? '#ffffff' : '#9fe7ff', hx - 1 - i * 14 / top * 4, hy - 4 - i * 4, i < 5 ? 2 : 1, 4); } // Fallstreifen
        g.globalAlpha = ga;
        this.disc(hx, hy, 6, '#2a6a96', 6); this.disc(hx, hy, 5, '#9fe7ff', 5); this.disc(hx - 1, hy - 1, 3, '#e4faff', 3); this.R('#ffffff', hx - 3, hy - 3, 2, 2); this.R('#5ab4dc', hx + 1, hy + 2, 2, 1);
        return;
      }
      if (FX() && FX().fall[kind]) { FX().fall[kind](this, x, y, q, t); return; }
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
      const DUR = { fortress: 1.0, counterHit: 0.5, beamPsy: 0.42, magBoom: 0.7, blazeBig: 1.5, blazeSmall: 1.25, crowPeck: 0.45, soulChain: 1.35, soulSnap: 0.5, solarFall: 0.75, moonRay: 0.95, glacier: 1.4, levitate: 0.8, erupt: 0.9, rift: 1.2, dashLine: 0.35, boom: 0.8, waterPop: 0.45, nova: 0.7, tsunami: 0.8, thunder: 0.5, bolt: 0.36, mindRing: 0.5, sound: 0.5, darkPulse: 0.55, slam: 0.45, pillar: 0.7, quake: 0.7, dust: 0.45, gigaPunch: 0.65, hands: 0.8, claws: 0.4, sparks: 0.5, hammerHit: 0.7, glitter: 0.7, moonbeam: 0.7, leafStorm: 0.7, vineWhip: 0.35, punch: 0.4, swing: 0.4, triSlash: 0.4, tackle: 0.35, jaws: 0.5, beamFlame: 0.6, beamBubble: 0.6, beamSolar: 0.6, beamHyper: 0.65, wave: 0.55, chain: 0.42, beamIce: 0.6, shatter: 1.0, hailHit: 0.9, judgeHit: 0.75, snowCone: 0.6, thunderSlash: 0.5, fireDash: 0.5, phantomDash: 0.55, ramDash: 0.5, tentacles: 1.1, bloom: 0.8, psyHammer: 0.75, fangs: 0.5, spinKick: 0.45, bigSlash: 0.45, tailSweep: 0.5, ribbons: 0.6 };
      const s = { ...ev, t0: t, dur: ev.def && ev.def.claw ? 0.24 : DUR[ev.vis] || 0.5, seed: Math.random() * 1000 };
      this.strikes.push(s);
      if (ev.shake) this.shakeUntil = Math.max(this.shakeUntil, t + ev.shake);
      if (ev.def && ev.def.quake) this.quakeUntil = Math.max(this.quakeUntil, t + Math.max(0.45, ev.shake || 0));
      const tier = ev.def ? ev.def.tier : 2, ult = isUlt(ev.def);
      if (!['shieldUp', 'chain', 'soulChain'].includes(ev.vis)) {
        if (ev.vis && ev.vis.startsWith('beam') || ['wave', 'dashLine', 'fireDash', 'phantomDash', 'ramDash'].includes(ev.vis)) { // Linie: Spuren entlang des Strahls
          const L = Math.hypot(ev.x2 - ev.x, ev.y2 - ev.y); for (let q = 14; q < L; q += 14) this.decal(ev.k, ev.x + ev.ux * q, ev.y + ev.uy * q, Math.max(4, (ev.w || 8) * 0.6), 3 + tier);
          this.impactPunch(ev.k, ev.x2, ev.y2, ev.w || 10, tier, ult); if (ev.vis === 'wave' && FX()) this.glows[this.glows.length - 1].t0 += 0.42; // leuchtet erst, wenn die Welle ankommt
        } else {
          this.decal(ev.k, x, y, ev.small ? r * 0.8 : r * (tier >= 4 ? 1.1 : 0.9), ev.small ? 3 : 3 + tier * 1.4);
          this.impactPunch(ev.k, x, y, r, ev.small ? Math.min(tier, 3) : tier, ult && !ev.small, ev.def && ev.def.noRays);
        }
      }
      if (ev.flash && ult) { this.flashUntil = t + 0.16; this.flashCol = P[0]; }
      if (ult && (!ev.small || ev.def.arch === 'multi') && !['shieldUp', 'chain', 'soulChain', 'blazeSmall'].includes(ev.vis)) {
        const lineHit = ev.x2 != null && (String(ev.vis).startsWith('beam') || ['wave', 'dashLine', 'fireDash', 'phantomDash', 'ramDash'].includes(ev.vis));
        this.ultHit(ev.k, lineHit ? ev.x2 : x, lineHit ? ev.y2 : y, r, !lineHit, !!ev.small, ev.def.noRays);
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
        case 'blazeBig': for (let i = 0; i < 50; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 60 + Math.random() * 120; this.part(x, y - 6, Math.cos(a) * v, Math.sin(a) * v, 0.6 + Math.random() * 0.5, ['#ffffff', '#ffe27a', '#ffb030', '#ff5a1a', '#c8401a'][i % 5], i % 3 ? 1 : 2, 60); } this.flame(ev.f, x, y, s.dur, true); this.num(x, y - 46, 'AUSLODERN!', '#ffffff'); break;
        case 'blazeSmall': this.flame(ev.f, x, y, s.dur, false); for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, v = 25 + Math.random() * 45; this.part(x + Math.cos(a) * 8, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.4 - 35, 0.45 + Math.random() * 0.45, ['#fff6c8', '#ffd23f', '#ff8a1f', '#e8401a'][i % 4], i % 6 ? 1 : 2, -15); } break;
        case 'crowPeck': for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50; this.part(x, y - 12, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 25, 0.9 + Math.random() * 0.4, ['#150820', '#2b1240', '#3a2a50', '#ff4d4d'][i % 4], i % 5 ? 1 : 2, 30); } break; // schwarze Federn stieben
        case 'darkPulse': case 'claws': case 'hands': for (let i = 0; i < n; i++) this.part(x + (Math.random() - 0.5) * r * 1.5, y, (Math.random() - 0.5) * 10, -15 - Math.random() * 25, 0.8, i % 2 ? '#2b1240' : '#8a4dff', 1); break;
        case 'glitter': case 'moonRay': case 'moonbeam': this.burst(x, y - 6, n, ['#ffffff', P[1], P[2]], 30, 0.8, -15); break;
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
        case 'waterPop': this.burst(x, y - 8, 22, ['#ffffff', '#e6f7ff', '#8fd3ff', '#3fa7ff'], 70, 0.5, 60); break;
        case 'aura': this.burst(x, y - 8, 30, ['#ffffff', '#9fe0ff', '#4aa8ff', '#1f5ce0'], 80, 0.5); break;
        case 'sludge': this.burst(x, y - 6, n, ['#a04de0', '#6a2a9a', '#d8a0ff'], 45, 0.6, 40); break;
        case 'jaws': this.burst(x, y - 12, 14, ['#ffffff', P[0], P[1]], 70, 0.3); break;
        case 'fangs': case 'bigSlash': this.burst(x, y - 12, 16, ['#ffffff', P[0], P[1]], 75, 0.3); break;
        case 'soulSnap': for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 90; this.part(x, y - 14, Math.cos(a) * v, Math.sin(a) * v * 0.6, 0.6, ['#ffe0ff', '#f5a3ff', '#d45bff', '#5a2a8a'][i % 4], i % 3 ? 1 : 2, 40); } break;
        case 'soulChain': break;
        case 'solarFall': for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110; this.part(x, y - 4, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 35, 0.6 + Math.random() * 0.5, ['#ffffff', '#fff3a0', '#ffd84a', '#7ad84a'][i % 4], i % 3 ? 1 : 2, 120); } break;
        case 'glacier': for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 140; this.part(x, y - 6, Math.cos(a) * v, Math.sin(a) * v * 0.55 - 30, 0.8 + Math.random() * 0.5, ['#ffffff', '#d4f6ff', '#9fe7ff', '#3a8ab8'][i % 4], i % 3 ? 1 : 2, 200); } break;
        case 'thunderSlash': { // Funken fliegen in Hiebrichtung, kurzer Lichtblitz
          const dir = ev.alt ? 1 : -1; for (let i = 0; i < 34; i++) { const a = Math.atan2(ev.uy, ev.ux) + (Math.random() - 0.5) * 1.8, v = 60 + Math.random() * 150; this.part(x, y - 13, Math.cos(a) * v + dir * 20, Math.sin(a) * v * 0.7 - 20, 0.25 + Math.random() * 0.35, ['#ffffff', '#fff8b0', '#ffe14d', '#7ad0ff'][i % 4], i % 3 ? 1 : 2, 60); }
          this.glows.push({ x, y: y - 12, r: 15, c: '#ffe14d', c2: '#ffffff', t0: t, dur: 0.18 }); break;
        }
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
    // Eiszapfen aus Pixeln: breiter Fuß, spitz nach oben, Lichtkante links, Schatten rechts
    icicle(x, y, h, w) {
      if (FX()) { FX().crystal(this.ctx, x, y, h, w); return; }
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
    // Lodern: Flamme an einer Karte. Aufbau wie bei gezeichneten Feuer-Effekten: starke Basis, spitz zulaufend, S-Schwung,
    // aufsteigendes Rauschen reißt Zungen und Fetzen heraus, harte Farbstufen; am Ende zerfällt sie von unten nach oben.
    flame(f, x, y, dur, big) {
      if (!f) return;
      const el = f.elite ? 1.4 : 1, W = Math.round((big ? 74 : 58) * el), H = Math.round((big ? 136 : 90) * el);
      const mk = h => { const cv = document.createElement('canvas'); cv.width = W; cv.height = h; const c = cv.getContext('2d'); return { cv, c, im: c.createImageData(W, h), fr: -1 }; };
      this.flames = this.flames.filter(o => o.f !== f); // neu entzündet: alte Flamme ersetzen
      this.flames.push({ f, x, y, t0: this.sim.t, dur, big, W, H, back: mk(H), front: mk(Math.round(H * 0.32)), seed: Math.floor(Math.random() * 200) });
    }
    drawFlame(o, t, front) {
      const p = (t - o.t0) / o.dur; if (p < 0 || p >= 1) return;
      if (o.f.alive) { o.x = o.f.x; o.y = o.f.y; } // wandert mit der Karte mit
      const L = front ? o.front : o.back, W = o.W, H = L.cv.height, g = this.ctx, x = Math.round(o.x), y = Math.round(o.y) + (front ? 3 : 1);
      const up = p < 0.13 ? 1.18 * (1 - (1 - p / 0.13) ** 3) : p < 0.25 ? 1.18 - 0.18 * (p - 0.13) / 0.12 : 1, out = p > 0.6 ? (p - 0.6) / 0.4 : 0; // schießt hoch, federt zurück, zerfällt
      const fr = Math.floor((t - o.t0) * 20 + (o.seed % 7) / 7 + (front ? 0.5 : 0)); // 20 Bilder/s, je Flamme versetzt: wirkt gezeichnet und schont das Handy
      if (L.fr !== fr) {
        L.fr = fr; const d = L.im.data, T = fr / 20, sd = o.seed + (front ? 71 : 0), top = H * (front ? 0.84 : 0.74) * up; d.fill(0);
        for (let j = 0; j < H; j++) {
          const q = j / Math.max(1, top); if (q > 1.15) break; // q: 0 = Boden, 1 = Spitze
          const mid = W / 2 + Math.sin(T * 7 - q * 4.2 + sd) * W * 0.11 * q + Math.sin(T * 13 - q * 7) * W * 0.04 * q; // S-Schwung
          const hw = W * (front ? 0.46 : 0.45) * (q < 0.16 ? 0.82 + q * 1.1 : Math.max(0.04, 1 - ((q - 0.16) / 0.99) ** 1.25)); // Bauch unten, Spitze oben
          for (let i = 0; i < W; i++) {
            const u = Math.abs(i + 0.5 - mid) / hw; if (u >= 1.25) continue;
            const base = (1 - u * u) * (1.05 - q * 0.72) - out * (1.25 - q * 0.45), amp = 0.75 + q * 1.15; if (base + amp * 0.5 < 0.1) continue; // hier kann nichts brennen
            const n = fnoise(i * 0.15 + sd, j * 0.085 - T * 6.2) * 0.68 + fnoise(i * 0.33 + sd + 40, j * 0.19 - T * 10.5) * 0.32; // Rauschen steigt auf
            let v = base + (n - 0.5) * amp;
            if (front) v -= 0.16 + 0.3 * Math.max(0, 1 - u * 1.3) * Math.min(1, q * 2.2); // vorn in der Mitte offen: Kartenbild bleibt sichtbar
            v -= Math.max(0, (j - H + 9) / 9); if (v < 0.1) continue; // läuft oben weich aus, keine Kante
            const c = FLAME[v > 0.86 ? 0 : v > 0.66 ? 1 : v > 0.47 ? 2 : v > 0.31 ? 3 : v > 0.19 ? 4 : 5], k = ((H - 1 - j) * W + i) * 4;
            d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
          }
        }
        L.c.putImageData(L.im, 0, 0);
      }
      const gl = (o.big ? 1 : 0.75) * Math.min(1, p / 0.08) * (1 - out), h = o.H * 0.4;
      if (!front) { // Feuerschein hinter der Karte und am Boden
        const op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
        for (const [k, a] of [[0.78, 0.1], [0.58, 0.13], [0.4, 0.16]]) { g.globalAlpha = a * gl * (0.9 + 0.1 * Math.sin(t * 31 + o.seed)); this.disc(x, y - h * 0.8, W * k, '#ff6a1a', h * (0.5 + k)); this.disc(x, y, W * k, '#ff8a2c', W * k * 0.38); }
        g.globalCompositeOperation = op; g.globalAlpha = 1;
      } else if (Math.random() < (o.big ? 0.75 : 0.4) * (1 - out * 0.6)) this.part(x + (Math.random() - 0.5) * W * 0.7, y - 8 - Math.random() * o.H * 0.5, (Math.random() - 0.5) * 22, -30 - Math.random() * 45, 0.5 + Math.random() * 0.5, ['#ffd23f', '#ff8a1f', '#e8401a'][Math.floor(Math.random() * 3)], 1, -20); // Funken
      g.drawImage(L.cv, x - Math.floor(W / 2), y - H);
    }
    drawStrike(s, t) {
      const p = (t - s.t0) / s.dur; if (p < 0 || p > 1) return;
      const nu = FX() && FX().strike[s.vis]; if (nu) { nu(this, s, t, p); this.ctx.globalAlpha = 1; return; }
      const P = this.P(s.k), x = s.x, y = s.y, r = s.r || 12, g = this.ctx, inv = 1 - p;
      switch (s.vis) {
        case 'boom': {
          if (p < 0.55) { const q = p / 0.55; this.disc(x, y - 4, r * (0.3 + q * 0.9), q < 0.5 ? P[1] : P[2], r * (0.3 + q * 0.9) * 0.75); this.disc(x, y - 4, r * (0.2 + q * 0.5) * (1 - q), P[0], r * 0.5 * (1 - q)); }
          this.ringPx(x, y, r * (0.4 + p * 0.8), r * (0.4 + p * 0.8) * 0.6, p < 0.5 ? P[0] : P[3], 1.2);
          if (p > 0.4) { for (let i = 0; i < 18; i++) { const a = i * 2.4 + s.seed, rr = r * 0.6 * ((i % 5) / 5 + 0.3); if ((i + Math.floor(t * 12)) % 3) this.R(i % 2 ? '#4a3a3a' : '#2e2630', x + Math.cos(a) * rr, y - 6 - (p - 0.4) * 30 + Math.sin(a) * rr * 0.5, 2, 2); } }
          break;
        }
        case 'waterPop': { // Wasserball zerplatzt: Krone aus Tropfen, Ring am Boden
          const q = 1 - inv * inv; if (p < 0.3) this.disc(x, y - 8, r * (0.5 + p), p < 0.12 ? '#ffffff' : P[1]);
          g.globalAlpha = 0.5 * inv; this.disc(x, y, r * q, P[2], r * q * 0.6); g.globalAlpha = 1;
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + s.seed, rr = r * q, h = 6 + Math.sin(p * Math.PI) * (12 + i * 5 % 7), fx = x + Math.cos(a) * rr, fy = y + Math.sin(a) * rr * 0.6 - h * (1 - p * 0.6); this.R(i % 3 ? P[1] : P[0], fx - 1, fy - 1, inv > 0.5 ? 3 : 2, inv > 0.5 ? 4 : 2); }
          this.ringPx(x, y, r * (0.4 + q * 0.6), r * (0.4 + q * 0.6) * 0.6, P[0], inv);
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
        case 'moonRay': { // Mondsegen: breiter weißer Strahl vom Mond bis zum Boden, danach verblasst beides
          const fade = p < 0.55 ? 1 : (1 - p) / 0.45, w = r * Math.min(1, 0.4 + p * 6) * (p < 0.55 ? 1 : 0.3 + 0.7 * fade), top = this.moonY(y), wob = Math.sin(t * 50) * 1;
          for (const [k, c, a] of [[1.25, '#b8c8ff', 0.3], [1, '#dfe8ff', 0.6], [0.72, '#ffffff', 0.95]]) { g.globalAlpha = a * fade; for (let Y = top; Y < y; Y += 2) { const v = (Y - top) / Math.max(1, y - top); this.R(c, x - (w * k + wob) * (0.7 + 0.3 * v), Y, (w * k + wob) * 2 * (0.7 + 0.3 * v), 2); } this.disc(x, y, w * k, c, w * k * 0.75); }
          this.bigMoon(x, 1, t, y, fade, false); g.globalAlpha = fade;
          for (let i = 0; i < 3; i++) { const v = (p * 2 + i / 3) % 1; g.globalAlpha = fade * (1 - v); this.ringPx(x, y, r * (0.6 + v), r * (0.6 + v) * 0.75, i % 2 ? '#ffd0ee' : '#ffffff', 1.2); }
          for (let i = 0; i < 12; i++) { const v = (t * 1.3 + i * 0.29) % 1; g.globalAlpha = fade * (1 - v); this.R(i % 3 ? '#ffffff' : '#ffd0ee', x + Math.sin(i * 2.7) * r * 1.2, y - v * 60, 2, 2); }
          g.globalAlpha = 1; break;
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
          for (let i = 0; i < 3; i++) { const q = Math.min(1, p * 3.5 - i * 0.3); if (q <= 0) continue; const m = s.def && s.def.claw && s.alt ? -1 : 1, x0 = x + m * (i * 6 - 9), y0 = y - 24; for (let k = 0; k < q * 20; k++) { this.R(i % 2 ? '#ff9a3c' : '#8a4dff', x0 + m * k * 0.5 - 1, y0 + k, 3, 1); this.R('#ffd27a', x0 + m * k * 0.5, y0 + k); } } // Kratzfurie: abwechselnd von links und rechts
          break;
        }
        case 'bearSnap': { // Bärenfalle schnappt zu; beim Volltreffer groß über die ganze Karte
          const c = Math.min(1, p / 0.22), w = s.big ? 25 : 15; g.globalAlpha = Math.min(1, inv * 2.5); this.bearJaws(x, y + 1, w, c);
          if (p > 0.2 && p < 0.5) for (let i = 0; i < (s.big ? 14 : 7); i++) { const a = -Math.PI * (i + 0.5) / (s.big ? 14 : 7), l = w * (1 + p * 1.6); this.linePx(x + Math.cos(a) * l, y - 8 + Math.sin(a) * l, x + Math.cos(a) * (l + 5), y - 8 + Math.sin(a) * (l + 5), s.big ? (i % 2 ? '#ff4d4d' : '#ffe0a0') : '#ffffff'); }
          g.globalAlpha = 1; break;
        }
        case 'taunt': { // Verhöhner: rot-violette Schallwellen und Zacken laufen bis an den Rand des Radius
          for (let i = 0; i < 3; i++) { const q = p * 1.5 - i * 0.22; if (q <= 0 || q > 1) continue; g.globalAlpha = Math.min(1, (1 - q) * 2.2); const n = Math.round(r * 5); for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, z = r * q + (Math.floor(j / 6) % 2 ? 3 : 0); this.R(['#ff3a5a', '#c22cff', '#4a2280'][i], x + Math.cos(a) * z, y + Math.sin(a) * z * 0.75, 2, 2); } }
          g.globalAlpha = 0.25 * inv; this.disc(x, y, r, '#8a1f5a', r * 0.75); g.globalAlpha = 1; break;
        }
        case 'counterHit': { // Konter: große Faust schießt nach vorn, Druckwelle im Kegel, Risse und Brocken
          const L = s.len, h = Math.min(1, (s.lost || 0) / 0.5), q = Math.min(1, p / 0.28), e = 1 - (1 - q) * (1 - q), ax = s.ax, ay = s.ay, D = s.dir, cs = Math.cos(D), sn = Math.sin(D) * 0.75, C = ['#fff6c8', '#ffb03a', '#e0461a', '#4a0a08'];
          g.globalAlpha = Math.min(1, inv * 1.8);
          for (let i = 0; i < 4; i++) { const R = L * Math.min(1, p * 2.6 - i * 0.16); if (R <= 6) continue; const n = Math.round(R * 1.6); for (let j = 0; j <= n; j++) { const a = D - s.ang + s.ang * 2 * j / n; this.R(['#ffffff', '#ffd84a', '#ff8a2a', '#b0401a'][i], ax + Math.cos(a) * R, ay - 8 + Math.sin(a) * R * 0.75, 2, 2); } }
          for (let i = 0; i < 9; i++) { const a = D - s.ang * 0.9 + s.ang * 1.8 * i / 8, R0 = L * 0.35, R1 = L * (0.7 + 0.35 * e); for (let k = R0; k < R1; k += 2) if ((k + i * 3) % 7 < 5) this.R(i % 2 ? '#ffffff' : '#ffd84a', ax + Math.cos(a) * k, ay - 10 + Math.sin(a) * k * 0.75, 2, 1); } // Tempostriche
          if (p < 0.6) this.fistPx(ax + cs * L * (0.25 + 0.55 * e), ay - 13 + sn * L * (0.25 + 0.55 * e), 15 + h * 12, cs < 0 ? -1 : 1, p < 0.1 ? ['#ffffff', '#ffffff', '#fff6c8', C[3]] : C);
          for (let i = 0; i < 12 + h * 10; i++) { const a = D - s.ang + s.ang * 2 * ((i * 0.37) % 1), R = L * (0.4 + e * 0.6 * ((i * 0.61) % 1 + 0.3)), z = Math.sin(p * Math.PI) * (6 + (i * 5) % 14); this.R('#4a2a18', ax + Math.cos(a) * R, ay + Math.sin(a) * R * 0.75 - z, 3, 3); this.R('#b0906a', ax + Math.cos(a) * R, ay + Math.sin(a) * R * 0.75 - z, 2, 1); }
          g.globalAlpha = 1; break;
        }
        case 'mirHit': { this.ringPx(x, y - 13, 3 + p * 13, 3 + p * 12, '#ffffff', 1); g.globalAlpha = inv; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, l = 4 + p * 12; for (let k = 0; k < 4; k++) this.R(k % 2 ? '#ffc2f4' : '#ffffff', x + Math.cos(a) * (l + k * 1.5), y - 13 + Math.sin(a) * (l + k * 1.5), 1, 1); } g.globalAlpha = 1; break; }
        case 'mirPop': { g.globalAlpha = inv; for (let i = 0; i < 3; i++) this.ringPx(x, y - 13, r * (1 + p * (0.5 + i * 0.25)), r * 0.92 * (1 + p * (0.5 + i * 0.25)), ['#ffffff', '#ffc2f4', '#9fe7ff'][i], 1); g.globalAlpha = 1; break; }
        case 'magBoom': { // Magnetsalve schlägt ein: Lichtblitz, rote und blaue Druckringe, Stahlsplitter
          const q = Math.sqrt(p); if (p < 0.3) { g.globalAlpha = 0.85; this.disc(x, y - 6, r * (0.35 + p * 1.6), '#ffffff', r * (0.35 + p * 1.6) * 0.75); g.globalAlpha = 1; }
          g.globalAlpha = 0.3 * inv; this.disc(x, y, r * q, '#5ab0ff', r * q * 0.75); g.globalAlpha = Math.min(1, inv * 1.6);
          for (let i = 0; i < 3; i++) { const R = r * Math.min(1, q * (1.05 - i * 0.18)); this.ringPx(x, y, R, R * 0.75, ['#ffffff', '#ff5a5a', '#5ab0ff'][i], 1.6); this.ringPx(x, y - 1, R - 1, (R - 1) * 0.75, ['#d8dde8', '#ff8a8a', '#8ac8ff'][i], 1.2); }
          for (let i = 0, n = 10 + Math.round(r / 3); i < n; i++) { const a = i / n * Math.PI * 2 + (s.seed || 0), R = r * q * (0.55 + 0.45 * ((i * 7) % 5) / 4), h = Math.sin(p * Math.PI) * (8 + (i * 5) % 14); this.R('#20242e', x + Math.cos(a) * R - 1, y + Math.sin(a) * R * 0.75 - h - 1, 5, 4); this.R(i % 3 ? '#b8c0d0' : '#ffffff', x + Math.cos(a) * R, y + Math.sin(a) * R * 0.75 - h, 3, 2); }
          g.globalAlpha = 1; break;
        }
        case 'beamPsy': { // Psystrahl: schmaler Strahl in Wellenform, läuft schnell vor und zieht sich dann aus
          const L = Math.hypot(s.x2 - s.x, s.y2 - s.y) || 1, ux = (s.x2 - s.x) / L, uy = (s.y2 - s.y) / L, head = Math.min(1, p / 0.35) * L, tail = Math.max(0, (p - 0.55) / 0.45) * L;
          const wv = k => Math.sin(k * 0.24 - t * 26) * 6 * Math.min(1, (k + 2) / 14), at = (k, o) => [s.x + ux * k - uy * o, s.y - 12 + uy * k + ux * o];
          for (const [w, c, al] of [[5, '#6a1fb0', 0.35], [3, '#a03ce8', 1], [1.8, '#ff6ad8', 1], [0.6, '#ffffff', 1]]) { // Schein, Rand, Strahl, Kern
            g.globalAlpha = al; for (let k = Math.max(8, tail); k <= head; k += 0.7) { const [px, py] = at(k, wv(k)); this.disc(px, py, w, c); }
          }
          g.globalAlpha = 0.8; for (let k = Math.max(10, tail); k <= head; k += 5) { const [px, py] = at(k, -wv(k) * 0.8); this.R('#f5a3ff', px, py, 2, 2); } // Gegenwelle aus Funken
          g.globalAlpha = 1; if (tail < head) { const [hx, hy] = at(head, wv(head)); this.disc(hx, hy, 4 + Math.sin(t * 50), '#ff6ad8'); this.disc(hx, hy, 2.2, '#ffffff'); if (p > 0.3 && p < 0.8) this.ringPx(hx, hy, 5 + p * 14, 4 + p * 10, '#f5a3ff', 0.7); }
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
        case 'jaws': { // Kiefer schnappt zu (Käferbiss, Giftzahn, Kiemenbiss, Hyperzahn)
          const c = Math.min(1, p / 0.4), gap = 11 * (1 - c), col = /^Gift/.test(s.def?.n || '') ? ['#e6c8ff', '#8a4dff'] : ['#ffffff', P[2]];
          this.R(col[1], x - 12, y - 27 - gap, 24, 3); this.R(col[1], x - 12, y - 3 + gap, 24, 3);
          for (let i = -3; i <= 3; i++) { const l = i % 2 ? 5 : 8, fx = x + i * 3.4; for (let j = 0; j < l; j++) { const w = Math.max(1, 3 - Math.floor(j / 3)); this.R(col[0], fx - w / 2, y - 24 - gap + j, w, 1); this.R(col[0], fx - w / 2, y - 4 + gap - j, w, 1); } }
          break;
        }
        case 'aura': { // Aurasphäre zerplatzt
          const q = Math.min(1, p * 2.2); g.globalAlpha = 0.75 * (1 - p); this.disc(x, y - 8, r * q, '#2a6aff', r * q * 0.8); this.disc(x, y - 8, r * q * 0.65, '#7ac8ff', r * q * 0.52); g.globalAlpha = 1;
          if (p < 0.3) this.disc(x, y - 8, r * 0.5 * (1 - p / 0.3), '#ffffff');
          this.ringPx(x, y - 4, r * (0.3 + p * 0.8), r * (0.3 + p * 0.8) * 0.65, '#d8f4ff', 1.2); this.ringPx(x, y - 4, r * (0.15 + p * 0.7), r * (0.15 + p * 0.7) * 0.65, '#4aa8ff', 1);
          break;
        }
        case 'sludge': { // Matschbombe: Giftklumpen zerplatzt
          g.globalAlpha = 0.55 * (1 - p); this.disc(x, y - 1, r * Math.min(1, p * 2.4), '#4a1a6a', r * Math.min(1, p * 2.4) * 0.6); g.globalAlpha = 1;
          for (let i = 0; i < 14; i++) { const a = i * 2.4 + (s.seed || 0), rr = r * Math.min(1, p * 1.8) * (0.4 + (i % 4) * 0.2), h = Math.sin(Math.min(1, p * 1.3) * Math.PI) * (8 + (i % 3) * 5); this.disc(x + Math.cos(a) * rr, y - 4 - h + Math.sin(a) * rr * 0.55, (i % 3 ? 2 : 3) * (1 - p * 0.6), i % 2 ? '#a04de0' : '#6a2a9a'); }
          if (p < 0.6) for (let i = 0; i < 4; i++) this.ringPx(x - 9 + i * 6, y - 10 - p * 16 - (i % 2) * 4, 2, 2, '#d8a0ff');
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
        case 'blazeBig': case 'blazeSmall': { // Zündung: Feuerring läuft am Boden auseinander (Flamme selbst: drawFlame)
          const big = s.vis === 'blazeBig', q = p / 0.28; if (q >= 1) break;
          const rr = (big ? 34 : 22) * (0.3 + 0.7 * Math.sqrt(q));
          for (let i = 0, n = big ? 44 : 28; i < n; i++) { const a = i / n * Math.PI * 2, h = Math.round((1 - q) * (big ? 7 : 4) * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.7 + s.seed)))); for (let k = 0; k <= h; k++) this.R(k < h * 0.4 ? '#fff6c8' : k < h * 0.75 ? '#ffc12e' : '#f0561a', x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.4 - k); }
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
        case 'thunderSlash': { // Blitzfäuste: breiter Blitz-Hieb quer übers Ziel (jeder zweite gespiegelt, zusammen ein X), Blitz fährt von oben ein, Entladungen knistern nach
          const m = s.alt ? 1 : -1, cut = Math.min(1, p / 0.22), f = p > 0.35 ? (1 - p) / 0.65 : 1, cy = y - 14, N = 46, at = q => { const b = (q - 0.5) * 2; return [x + m * b * 25, cy + b * 19 - (1 - b * b) * 7]; };
          if (p < 0.35) { g.globalAlpha = 1 - p / 0.35; this.boltPx(x + m * -20, Math.max(this.view.y, cy - 120), ...at(0.5), P, 2, s.seed + Math.floor(t * 30)); g.globalAlpha = 1; } // Einschlag von oben
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4 * f; for (let i = 0; i < N * cut; i += 3) { const q = i / N, [px, py] = at(q); this.disc(px, py, 2 + Math.sin(q * Math.PI) * 9, '#c89a10'); } g.globalCompositeOperation = 'source-over';
          for (const [c, w] of [['#b08a00', 6.5], ['#ffe14d', 5], ['#fff8b0', 3.2], ['#ffffff', 1.8]]) { g.globalAlpha = f; for (let i = 0; i < N * cut; i++) { const q = i / N, [px, py] = at(q), h = Math.sin(q * Math.PI) * w * (0.35 + 0.65 * f); if (h > 0.4) this.R(c, px, py - h, 2, h * 2); } } // Klinge aus Licht, zu den Enden spitz
          g.globalAlpha = f; for (let i = 0; i < 4; i++) { const q = 0.12 + i * 0.25; if (q > cut) continue; const [px, py] = at(q), a = s.seed + i * 1.9 + Math.floor(t * 22) * 0.7, L = 10 + (i % 2) * 7; this.boltPx(px, py, px + Math.cos(a) * L, py + Math.sin(a) * L * 0.8, P, 1, s.seed + i + Math.floor(t * 22)); } // Entladungen
          this.ringPx(x, y, 8 + p * 26, 4 + p * 13, p < 0.5 ? '#ffffff' : '#ffe14d', 0.9);
          g.globalAlpha = 1; break;
        }
        case 'snowCone': { // Pulverschnee: Schneestoß fächert sich auf, Flocken wirbeln, Reif bleibt kurz am Boden
          const e = 1 - (1 - Math.min(1, p / 0.45)) ** 2, f = p > 0.5 ? (1 - p) / 0.5 : 1, X = s.ax, Y = s.ay, at = (l, a) => [X + Math.cos(s.dir + a) * l, Y + Math.sin(s.dir + a) * l * 0.75];
          g.fillStyle = '#d4f6ff'; g.globalAlpha = 0.34 * f; g.beginPath(); g.moveTo(X, Y); for (let i = 0; i <= 10; i++) g.lineTo(...at(s.len * e, s.ang * (i / 5 - 1))); g.closePath(); g.fill();
          g.fillStyle = '#ffffff'; g.globalAlpha = 0.3 * f; g.beginPath(); g.moveTo(X, Y); for (let i = 0; i <= 10; i++) g.lineTo(...at(s.len * e * 0.8, s.ang * 0.62 * (i / 5 - 1))); g.closePath(); g.fill();
          g.globalAlpha = 0.9 * f; for (let i = 0; i < 9; i++) { const a = s.ang * (i / 4 - 1), [cx, cy] = at(s.len * e * (0.92 + 0.08 * Math.sin(i * 2.3 + s.seed)), a), rr = 3 + (i * 7 % 3); this.disc(cx, cy - 5, rr + 1, '#9fe7ff', rr * 0.8); this.disc(cx, cy - 6, rr, '#ffffff', rr * 0.7); } // Schneewolken an der Front
          for (let i = 0; i < 44; i++) { const u = (i * 0.618 + s.seed) % 1, l = s.len * Math.min(1, e * (0.35 + 0.65 * u) + p * 0.12), a = s.ang * 0.95 * Math.sin(i * 1.93 + p * 4), [fx, fy] = at(l, a), h = 5 + (i % 6) * 2.4 * (1 - p); this.R(i % 3 ? '#ffffff' : '#9fe7ff', fx, fy - h, i % 4 ? 1 : 2, i % 4 ? 1 : 2); if (i % 9 === 0) { this.R('#ffffff', fx - 2, fy - h, 5, 1); this.R('#ffffff', fx, fy - h - 2, 1, 5); } } // Flocken
          g.globalAlpha = 1; break;
        }
        case 'judgeHit': { // Urteilskraft: Lichtsäule, goldene Ringe, Sternkreuz
          const q = Math.min(1, p / 0.18), f = 1 - p, H = 118 * (0.55 + 0.45 * q), w = r * 0.62 * f * (0.5 + 0.5 * q);
          g.globalCompositeOperation = 'lighter';
          for (const [k, c, al] of [[1, '#c88a1a', 0.35], [0.6, '#ffd86a', 0.45], [0.26, '#ffffff', 0.85]]) { const gr = g.createLinearGradient(0, y - H, 0, y); gr.addColorStop(0, c + '00'); gr.addColorStop(0.55, c); gr.addColorStop(1, c); g.globalAlpha = al * f; g.fillStyle = gr; g.fillRect(x - w * k, y - H, w * 2 * k, H); }
          g.globalAlpha = 0.5 * f; this.disc(x, y, r * (0.35 + 0.65 * q), '#ffcf4a', r * (0.35 + 0.65 * q) * 0.55); g.globalAlpha = 0.9 * f; this.disc(x, y, r * 0.42 * f, '#ffffff', r * 0.22 * f);
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = f;
          this.ringPx(x, y, r * (0.3 + p * 0.95), r * (0.3 + p * 0.95) * 0.58, '#fff6c8', 1.1); this.ringPx(x, y, r * (0.15 + p * 0.75), r * (0.15 + p * 0.75) * 0.58, P[1], 0.8);
          const L = 20 * Math.sin(Math.min(1, p * 2.2) * Math.PI); for (let i = 0; i < L; i++) { const a = 1 - i / L; g.globalAlpha = a * f; this.R('#ffffff', x - i, y - 9, 1, 1); this.R('#ffffff', x + i, y - 9, 1, 1); this.R('#ffffff', x, y - 9 - i * 1.4, 1, 2); this.R('#ffffff', x, y - 9 + i * 0.6, 1, 1); } // Sternkreuz
          g.globalAlpha = 1; break;
        }
        case 'hailHit': { // Hagelkorn zerplatzt: Stoßring, Eisbrocken hüpfen weg und schmelzen
          const q = Math.min(1, p / 0.35), melt = p > 0.7 ? (1 - p) / 0.3 : 1;
          g.globalAlpha = 0.35 * melt; this.disc(x, y, r * (0.4 + 0.5 * q), '#d4f6ff', r * 0.55 * (0.4 + 0.5 * q)); g.globalAlpha = 1;
          if (q < 1) this.ringPx(x, y, r * (0.2 + q * 0.8), r * (0.2 + q * 0.8) * 0.6, '#ffffff', 1.2);
          g.globalAlpha = melt;
          for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + s.seed, e = 1 - (1 - q) * (1 - q), rr = r * (0.35 + (i % 3) * 0.25) * e, bx = x + Math.cos(a) * rr, by = y + Math.sin(a) * rr * 0.55 - Math.abs(Math.sin(q * Math.PI * 2)) * 7 * (1 - q), w = 2 + i % 2; this.R('#2a6a96', bx - 1, by - w, w + 2, w + 1); this.R('#9fe7ff', bx, by - w, w, w); this.R('#ffffff', bx, by - w); }
          g.globalAlpha = 1;
          if (p < 0.15) { const f = (0.15 - p) / 0.15; this.disc(x, y - 4, 8 * f, '#ffffff', 6 * f); }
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
            const hx = x + (i - 2) * r * 0.43 + Math.sin(i * 2.3 + s.seed) * 2, h = rise * 0.9 * (22 + (i % 2) * 14 + (i === 2 ? 10 : 0)), bend = Math.sin(t * 6 + i) * 2 * rise; if (h < 2) continue;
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
    // Klingenwirbel: verbliebene Klingen kreisen um die Karte, hintere Hälfte hinter ihr
    bladesPx(z, t, back) {
      const n = z.def.blades, rx = z.r * 1.15 * Math.min(1, 0.3 + (t - z.t0) / 0.3), ry = rx * 0.6, cx = z.x, cy = z.y - 13, g = this.ctx, al = g.globalAlpha;
      for (let i = 0; i < n; i++) {
        if (!z.on[i]) continue;
        const a = bladeAng(t, i, n), at = q => [cx + Math.cos(q) * rx, cy + Math.sin(q) * ry];
        if ((Math.sin(a) < 0) !== back) continue;
        for (let k = 1; k <= 12; k++) { const [px, py] = at(a - 0.2 - k * 0.06); g.globalAlpha = al * 0.55 * (1 - k / 13); this.R(k < 5 ? '#ffffff' : '#c8d0e0', px, py - 1, 2, k < 6 ? 3 : 2); } // Schweif
        g.globalAlpha = al;
        const [x, y] = at(a), tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry, l = Math.hypot(tx, ty) || 1, ux = tx / l, uy = ty / l; // Spitze zeigt in Flugrichtung
        const W2 = k => k < -3 ? 1 : k > 8 ? 1 : k > 5 ? 2 : 3; // Breite: Griff, Klinge, Spitze
        for (let k = -7; k <= 10; k++) { const w = W2(k) + 2; this.R('#1c2230', x + ux * k - w / 2, y + uy * k - w / 2, w, w); }
        this.linePx(x - ux * 7, y - uy * 7, x - ux * 4, y - uy * 4, '#8a5a34', 2); // Griff
        for (let k = -3; k <= 10; k++) { const w = W2(k); this.R('#aeb8cc', x + ux * k - w / 2, y + uy * k - w / 2, w, w); }
        for (let k = -2; k <= 10; k++) this.R('#ffffff', x + ux * k + uy * 0.8, y + uy * k - ux * 0.8); // Schneide
        this.linePx(x - ux * 3 - uy * 4, y - uy * 3 + ux * 4, x - ux * 3 + uy * 4, y - uy * 3 - ux * 4, '#e0b84a', 2); // Parierstange
      }
      g.globalAlpha = al;
    }
    // Blättersturm: Blätter kreisen in Windbahnen, hintere Hälfte unter den Karten, vordere darüber; innen schneller, außen höher
    leavesPx(z, t, life, back) {
      const g = this.ctx, { x, y, r } = z, C = ['#a6f08a', '#5fd35a', '#2e9b3c', '#d8e86a'];
      g.globalAlpha = 0.5 * life;
      for (let k = 0; k < 5; k++) { const rr = r * (0.3 + k * 0.17), a0 = t * (4.4 - k * 0.45) + k * 1.9; for (let q = 0; q < 1.7; q += 3 / rr) { const a = a0 + q, sn = Math.sin(a); if ((sn < 0) !== back) continue; this.R(q > 1.35 ? '#ffffff' : '#c8f4b0', x + Math.cos(a) * rr, y - 5 - k * 2 + sn * rr * 0.6, 2, 1); } }
      g.globalAlpha = life;
      for (let i = 0; i < 110; i++) {
        const u = Math.sqrt((i + 0.5) / 110), rr = r * (0.16 + 0.84 * u), a = i * 2.4 + t * (4.6 - 2.4 * u), sn = Math.sin(a); if ((sn < 0) !== back) continue;
        const px = x + Math.cos(a) * rr, py = y - 4 - (i % 7) * 3 + Math.sin(t * 5 + i) * 2 + sn * rr * 0.6, f = Math.floor(t * 9 + i) % 4, c = C[i % 4];
        if (f === 0) { this.R(c, px - 2, py, 5, 2); this.R('#1f7a2e', px - 1, py + 1, 3, 1); } else if (f === 1) { this.R(c, px - 1, py - 1, 3, 2); this.R(c, px, py - 2, 3, 2); this.R('#1f7a2e', px, py); } else if (f === 2) { this.R(c, px, py - 2, 2, 5); this.R('#1f7a2e', px, py - 1, 1, 3); } else { this.R(c, px - 1, py - 1, 3, 1); this.R(c, px, py, 3, 1); }
      }
    }
    // Bärenfalle von vorn: zwei gezackte Stahlbügel, q = 0 offen am Boden, 1 zugeschnappt
    bearJaws(x, y, w, q) {
      const h = Math.round(w * (0.28 + 0.75 * q)), n = Math.round(w / 2.4);
      for (const back of [true, false]) {
        const col = back ? ['#5a6270', '#7a8494'] : ['#8c94a8', '#d8dee8'];
        for (let i = -n; i <= n; i++) { // Bügel als halbe Ellipse; hinten nach oben, vorne nach unten geklappt
          const u = i / n, e = Math.sqrt(1 - u * u), px = x + u * w, oy = back ? -e * h : q > 0.5 ? -e * h * (q * 2 - 1) * 0.86 : e * w * 0.28 * (1 - q * 2);
          this.R(col[0], px - 1, y + oy - 1, 3, 3); this.R(col[1], px - 1, y + oy - 1, 3, 1);
          if (i % 3 === 0 && Math.abs(i) < n) { const L = 4 + (w > 20 ? 2 : 0), dir = back ? (q > 0.5 ? 1 : -1) : q > 0.5 ? 1 : -1; for (let j = 0; j < L; j++) this.R(j > L - 3 ? '#ffffff' : '#c8d0e0', px - (j < L / 2 ? 1 : 0), y + oy + dir * (j + 1), j < L / 2 ? 2 : 1, 1); }
        }
      }
      this.R('#3a3e48', x - w - 2, y - 2, 5, 4); this.R('#3a3e48', x + w - 2, y - 2, 5, 4); // Scharniere
    }
    // Bärenfalle, ganz selten: ein riesiges Maul kommt aus dem Boden, klappt über der Karte zu, kaut und versinkt
    drawMaw(m, t, under) {
      const q = t - m.t0, g = this.ctx, ga = g.globalAlpha, k = m.k, rise = Math.min(1, q / 0.35), shut = Math.max(0, Math.min(1, (q - 0.55) / 0.2)), sink = Math.max(0, (q - 1.3) / 0.4);
      const W = 38 * k, chew = shut >= 1 && sink <= 0 ? Math.abs(Math.sin((q - 0.75) * 16)) * 4 : 0, x = Math.round(m.x + (shut >= 1 ? Math.sin(q * 40) : 0)), y = Math.round(m.y + 8 + sink * 60), up = 40 * k * rise * (1 - shut) + chew;
      const S = ['#2a1a0c', '#6a4a2a', '#8a6436', '#b08a4a'], base = y - 2, top = base - 8 * k - up; // Unterkante des Oberkiefers
      g.save(); g.beginPath(); g.rect(m.x - 80, m.y - 160, 160, 160 + 12 * k); g.clip(); // unter dem Boden ist nichts zu sehen
      const yy = (1 - rise) * 40 * k;
      const dome = () => { const H = 30 * k; for (let j = 0; j < H; j++) { const u = j / H, w = Math.round(W * Math.sqrt(1 - u * u)), Y = top - j + yy; this.R(S[0], x - w - 1, Y, w * 2 + 2, 1); this.R(u > 0.72 ? S[3] : u > 0.35 ? S[2] : S[1], x - w, Y, w * 2, 1); }
        for (const sx of [-1, 1]) { const ex = x + sx * 15 * k, ey = top - 21 * k + yy; this.disc(ex, ey, 6 * k, S[0]); this.disc(ex, ey, 5 * k, '#fff4c8'); this.disc(ex - sx * 1.5, ey + 1, 2.4 * k, '#a01020'); this.linePx(ex - sx * 6 * k, ey - 1, ex + sx * 5 * k, ey - 6 * k, S[0], 2); }
        this.R('#c83a4a', x - W, top - 3 + yy, W * 2, 3); teeth(top + yy, 1); };
      const teeth = (Y, dir) => { const n = 7, st = W * 2 / n; for (let i = 0; i < n; i++) { const L = Math.round((i % 2 ? 9 : 13) * k), cx = x - W + st * (i + 0.5); for (let j = 0; j < L; j++) { const w = Math.max(1, Math.round((1 - j / L) * st * 0.8)); this.R(j < 2 ? '#d8c8a0' : '#fffdf0', cx - w / 2, Y + dir * j, w, 1); } } };
      if (under) { // Rachen und Oberkiefer hinter der Karte
        this.disc(x, m.y + 2, (W + 6) * rise * (1 - Math.min(1, sink)), '#1a0c06', 9 * k);
        if (up + 14 > 0) for (let Y = Math.round(top + yy); Y < base; Y++) { this.R('#4a0a18', x - W + 2, Y, W * 2 - 4, 1); this.R('#24040c', x - W * 0.6, Y, W * 1.2, 1); }
        if (shut <= 0) dome();
      } else {
        if (shut > 0) dome();
        const H = 18 * k; if (shut <= 0) teeth(base - 6 * k + yy, -1); // Unterkiefer vor der Karte
        for (let j = 0; j < H; j++) { const u = j / H, w = Math.round(W * Math.sqrt(1 - u * u * 0.6)), Y = base - 6 * k + j + yy; this.R(S[0], x - w - 1, Y, w * 2 + 2, 1); this.R(j < 3 ? '#c83a4a' : u < 0.5 ? S[2] : S[1], x - w, Y, w * 2, 1); }
        if (shut > 0) { teeth(top + yy, 1); }
      }
      g.restore(); g.globalAlpha = ga;
      if (!under && shut >= 1 && !m.bit) { m.bit = true; this.num(m.x, m.y - 62 * k, 'HAPS!', '#ff4d4d'); this.burst(m.x, m.y - 16, 30, ['#ffffff', '#ffe0a0', '#c83a4a'], 80, 0.6, 40, 2); }
      if (!under && Math.random() < 0.5 && q < 1.5) this.part(m.x + (Math.random() - 0.5) * W * 2, m.y + 2, (Math.random() - 0.5) * 30, -20 - Math.random() * 30, 0.5, Math.random() < 0.5 ? '#6a4a2a' : '#3a2614', 2);
    }
    drawZone(z, t, layer = 'over') {
      const d = z.def, P = this.P(d.k), x = z.x, y = z.y, r = z.r, g = this.ctx;
      const life = Math.min(1, (t - z.t0) / 0.3, (z.until - t) / 0.3); if (life <= 0) return;
      const nu = FX() && FX().zone[d.vis]; if (nu) { nu(this, z, t, life, layer === 'under'); g.globalAlpha = 1; return; } // hinten und vorn getrennt
      if (layer === 'under' ? !['zLava', 'zThunder', 'zBlades', 'zLeafStorm', 'zSludge'].includes(d.vis) : d.vis === 'zLava' || d.vis === 'zSludge') return;
      g.globalAlpha = Math.max(0.2, life);
      if (layer === 'under') {
        if (d.vis === 'zSludge') { // Giftlache: zäher Schlamm mit Blasen
          const k = Math.min(1, (t - z.t0) / 0.18), rr = r * (0.6 + 0.4 * k); g.globalAlpha = 0.9 * life; this.disc(x, y, rr, '#3a1258', rr * 0.55); for (let i = 0; i < 9; i++) { const a = i * 0.7 + z.t0, q = rr * (0.86 + 0.14 * Math.sin(i * 2.7)); this.disc(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.55, 4 + i % 3, '#3a1258', 2.4); }
          this.disc(x, y, rr * 0.86, '#7a2eb0', rr * 0.46); this.disc(x - rr * 0.15, y - 1, rr * 0.6, '#a04de0', rr * 0.3); this.R('#d8a0ff', x - rr * 0.45, y - rr * 0.18, 6, 1); this.R('#d8a0ff', x - rr * 0.3, y - rr * 0.26, 3, 1);
          for (let i = 0; i < 6; i++) { const q = (t * 1.3 + i * 0.37) % 1, a = i * 2.4 + Math.floor(t * 1.3 + i * 0.37), px = x + Math.cos(a) * rr * 0.6, py = y + Math.sin(a) * rr * 0.32; if (q < 0.85) { this.disc(px, py, 1 + q * 2.4, '#c070ff', 1 + q * 1.8); this.R('#f0d8ff', px - 1, py - 1 - q); } else this.ringPx(px, py, 4, 2, '#d8a0ff', 0.7); }
          if (Math.random() < 0.3) this.part(x + (Math.random() - 0.5) * rr * 1.4, y - 2, 0, -14 - Math.random() * 10, 0.7, Math.random() < 0.5 ? '#a04de0' : '#8ad84a', 1);
          g.globalAlpha = 1; return;
        }
        if (d.vis === 'zLeafStorm') { g.globalAlpha = 0.22 * life; this.disc(x, y, r, '#1f7a2e', r * 0.62); this.leavesPx(z, t, life, true); g.globalAlpha = 1; return; }
        if (d.vis === 'zBlades') { this.bladesPx(z, t, true); g.globalAlpha = 1; return; }
        if (d.vis === 'zLava') { // Lavasee mit Kruste und blubbernden Stellen
          g.globalAlpha = 0.85 * life; this.disc(x, y, r, '#3a1a10', r * 0.55); this.disc(x, y, r * 0.85, '#a8240f', r * 0.45);
          for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = r * 0.75 * Math.sqrt((i + 1) / 14), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.55, b = Math.sin(t * 5 + i * 1.7); this.disc(px, py, b > 0.3 ? 3 : 2, b > 0.3 ? '#ffb02e' : '#ff6a1f', 1.5); if (b > 0.9) this.R('#fff36b', px, py - 2); }
          for (let i = 0; i < 6; i++) { const a = i * 1.1 + z.t0, px = x + Math.cos(a) * r * 0.55, py = y + Math.sin(a) * r * 0.3; this.R('#2a160e', px - 2, py, 4, 1); }
          if (Math.random() < 0.25) this.part(x + (Math.random() - 0.5) * r * 1.4, y + (Math.random() - 0.5) * r * 0.6, 0, -15 - Math.random() * 15, 0.5, Math.random() < 0.5 ? '#ffb02e' : '#4a4048', 1, -5);
        } else { g.globalAlpha = 0.38 * life; this.disc(x, y, r * 1.05, '#0a0820', r * 0.62); }
        g.globalAlpha = 1; return;
      }
      switch (d.vis) {
        case 'zBell': { // Heilglocke: goldene Glocke läutet über der Karte, Klangwellen laufen bis an den Rand
          const q = Math.min(1, (t - (z.ring ?? t - 1)) / 0.8), sw = Math.sin((t - z.t0) * 9) * (1 - q * 0.6) * 3, by = y - 45, B = ['#7a4a10', '#ffcf4a', '#fff2b0', '#e09a20'];
          g.globalAlpha *= 0.18; this.disc(x, y, r, '#ffb8e0', r * 0.75); g.globalAlpha = 0.8 * life; this.ringPx(x, y, r, r * 0.75, '#ffb8e0', 0.5);
          for (let i = 0; i < 3; i++) { const v = q * 1.25 - i * 0.12; if (v <= 0 || v >= 1) continue; g.globalAlpha = life * (1 - v); this.ringPx(x, y, r * v, r * v * 0.75, ['#fff2b0', '#ff9ad0', '#ffffff'][i], 1.2); }
          for (let i = 0; i < 6; i++) { const v = (t * 0.6 + i / 6) % 1, a = i * 2.4 + z.t0, px = x + Math.cos(a) * r * 0.75, py = y + Math.sin(a) * r * 0.5 - v * 16; g.globalAlpha = life * Math.sin(v * Math.PI); if (i % 2) { this.R('#6dff7a', px - 2, py, 5, 1); this.R('#6dff7a', px, py - 2, 1, 5); } else { this.R('#ff9ad0', px, py, 2, 2); this.R('#ff9ad0', px + 1, py - 4, 1, 4); this.R('#ff9ad0', px + 2, py - 4, 2, 1); } }
          g.globalAlpha = life; for (let j = 0; j < 14; j++) { const w = j < 2 ? 1 : j < 5 ? 3 + (j - 2) : j < 11 ? 5 + Math.floor((j - 5) / 3) : 8, ox = sw * j / 13; this.R(B[0], x + ox - w - 1, by + j, w * 2 + 3, 1); this.R(j > 11 ? B[3] : B[1], x + ox - w, by + j, w * 2 + 1, 1); if (j > 2 && j < 12) this.R(B[2], x + ox - w + 1, by + j, 2, 1); }
          this.disc(x + sw * 1.6, by + 15, 2, B[0]); g.globalAlpha = 1; break;
        }
        case 'zRibbons': this.ribbonsPx(z, t, life); g.globalAlpha = 1; break;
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
          const ice = d.k === 'ice', c1 = ice ? '#e8fbff' : P[0], c2 = ice ? '#7fd4ff' : P[1], c3 = ice ? '#3a7ab8' : P[3], arm = z.armT == null ? 1 : Math.max(0, Math.min(1, (t - z.armT) / 0.15 + 1)); // vor dem Scharfwerden nur kleine Spitzen
          g.globalAlpha *= 0.3; this.disc(x, y, r, c3, r * 0.6); g.globalAlpha = Math.max(0.2, life);
          for (let i = 0; i < 16; i++) { const a = i * 2.4 + z.t0 * 3, rr = r * 0.9 * Math.sqrt((i + 1) / 16), sx = Math.round(x + Math.cos(a) * rr), sy = Math.round(y + Math.sin(a) * rr * 0.6), h = Math.round((4 + (i % 3) * 2) * (0.35 + 0.65 * arm) * Math.min(1, (t - z.t0) / 0.25));
            if (h <= 0) continue; for (let j = 0; j < h; j++) { const w = Math.max(0, Math.round((h - j) / h * 2)); this.R(j > h * 0.6 ? c1 : c2, sx - w, sy - j, w * 2 + 1, 1); } this.R(c3, sx - 2, sy, 5, 1); if (arm >= 1 && (i + Math.floor(t * 4)) % 9 === 0) this.R('#ffffff', sx, sy - h); }
          break;
        }
        case 'zBear': { // Bärenfalle: aufgeklappt am Boden, Auslöser in Typfarbe leuchtet, sobald sie scharf ist
          const arm = z.armT == null || t >= z.armT; g.globalAlpha *= 0.35; this.disc(x, y, r, '#1a1410', r * 0.5); g.globalAlpha = Math.max(0.2, life);
          this.bearJaws(x, y, arm ? 13 : 13 * Math.min(1, 0.5 + (t - z.t0) * 0.5), 0); this.disc(x, y, 4, '#3a3e48', 2); this.R(arm && Math.floor(t * 4) % 2 ? '#ffffff' : P[1], x - 1, y - 1, 3, 2);
          break;
        }
        case 'zThorn': {
          g.globalAlpha *= 0.35; this.disc(x, y, r, P[3], r * 0.6); g.globalAlpha = Math.max(0.2, life);
          const n = Math.max(20, Math.round(r * r / 70)); // große Felder (Urwald) gleich dicht
          for (let i = 0; i < n; i++) { const a = i * 2.4 + z.t0, rr = r * Math.sqrt((i + 1) / n), sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr * 0.6, h = 5 + Math.abs(Math.sin(t * 6 + i)) * 10; this.R(P[3], sx - 1, sy - h * 0.5, 3, h * 0.5); this.R(P[3], sx, sy - h, 1, h); this.R(P[2], sx - 1, sy - h * 0.6); this.R(P[2], sx + 1, sy - h * 0.3); this.R('#f0e0a0', sx, sy - h - 1); }
          break;
        }
        case 'zStorm': {
          this.disc(x, y - 50, r * 1.1, '#2a2440', 7); this.disc(x - r * 0.4, y - 53, r * 0.6, '#3a3456', 5); this.disc(x + r * 0.5, y - 52, r * 0.5, '#332d4c', 5);
          for (let i = 0; i < 16; i++) { const rx = x + ((i * 37 + Math.floor(t * 30) * 13) % (r * 2)) - r, ry = y - 44 + ((t * 120 + i * 9) % 46); this.R('#8fa8ff', rx, ry, 1, 2); }
          this.ringPx(x, y, r, r * 0.6, P[3]);
          break;
        }
        case 'zBlades': this.bladesPx(z, t, false); break;
        case 'zLeafStorm': this.leavesPx(z, t, life, false); break;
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
        case 'zWeb': { // Fadenschuss: klebriges Netz am Boden
          g.globalAlpha *= 0.85;
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; this.linePx(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, '#e8eef4'); }
          for (let q = 1; q <= 4; q++) { const rr = r * q / 4.2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, b = a + Math.PI / 4, mx = (Math.cos(a) + Math.cos(b)) * 0.42 * rr, my = (Math.sin(a) + Math.sin(b)) * 0.42 * rr * 0.6; this.linePx(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6, x + mx, y + my, '#c4d0dc'); this.linePx(x + mx, y + my, x + Math.cos(b) * rr, y + Math.sin(b) * rr * 0.6, '#c4d0dc'); } }
          for (let i = 0; i < 5; i++) if ((i + Math.floor(t * 6)) % 3 === 0) this.R('#ffffff', x + Math.cos(i * 2.4) * r * 0.6, y + Math.sin(i * 2.4) * r * 0.36, 2, 1);
          break;
        }
        case 'zScales': { // Silberhauch: glitzernder Schuppenwind
          for (let arm = 0; arm < 4; arm++) for (let q = 0.2; q < 1; q += 0.08) { const a = -t * 6 + arm * 1.57 + q * 2.6, rr = r * q; this.R(q > 0.7 ? '#e8f4ee' : '#a8d8b8', x + Math.cos(a) * rr, y - 6 + Math.sin(a) * rr * 0.5); }
          for (let i = 0; i < 16; i++) { if ((i + Math.floor(t * 12)) % 3 === 0) continue; const a = t * 2.4 + i * 2.4, rr = r * Math.sqrt((i + 1) / 16), sx = x + Math.cos(a) * rr, sy = y - 8 + Math.sin(a) * rr * 0.5 - (i % 4) * 3; this.R(i % 3 ? '#ffffff' : '#c8f0ff', sx, sy, 2, 1); this.R('#8ad0a0', sx, sy + 1); }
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

  const api = { promoRar, isArceus, isGhost, hasTrap, VAR, atk, varOf, pickV, TRAP_P, SHIELD_P, PARA_DUR, Sim, simulate, makeFighter, LOOK, fitKey, fitList, pairOf, onlyMove, kindOf, Arena, TYPE_KEY, COL, SHINY_CD, DMG_SCALE, isIce, SIG, LOOK_COUNT, speciesKey, LEVEL_BONUS, ATTACKS, describe, brief, tierOf, rarTier, isBwr, isShinyRar, rarMul, SAR_MUL, isSarId, isCc30, isGallery, exMul, sarFix, effDmg, cdFor, MEW_CD, ITEMS, ARENAS, inShape, inHaz, AR, isUlt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(typeof self !== 'undefined' ? self : this);
