// Cardlocke-Grafiken: Event-Illustrationen, Glücksrad, Item-Symbole (inline SVG)
(function (root) {
  'use strict';
  const svg = (vb, body, cls) => '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg"' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true">' + body + '</svg>';
  const rays = c => '<g class="evRays" opacity=".55">' + Array.from({ length: 12 }, (_, i) => '<path d="M60 45 L' + (60 + 70 * Math.cos(i * Math.PI / 6 - 0.13)).toFixed(1) + ' ' + (45 + 70 * Math.sin(i * Math.PI / 6 - 0.13)).toFixed(1) + ' L' + (60 + 70 * Math.cos(i * Math.PI / 6 + 0.13)).toFixed(1) + ' ' + (45 + 70 * Math.sin(i * Math.PI / 6 + 0.13)).toFixed(1) + 'Z" fill="' + c + '"/>').join('') + '</g>';
  const spark = (x, y, s, c) => '<path class="evSpark" style="animation-delay:' + ((x * 7 + y) % 10) / 10 + 's" d="M' + x + ' ' + (y - s) + ' L' + (x + s * 0.3) + ' ' + (y - s * 0.3) + ' L' + (x + s) + ' ' + y + ' L' + (x + s * 0.3) + ' ' + (y + s * 0.3) + ' L' + x + ' ' + (y + s) + ' L' + (x - s * 0.3) + ' ' + (y + s * 0.3) + ' L' + (x - s) + ' ' + y + ' L' + (x - s * 0.3) + ' ' + (y - s * 0.3) + 'Z" fill="' + (c || '#fff6c0') + '"/>';

  // Event-Illustrationen 120×90
  const EVENT_ART = {
    trader: rays('#ffcf5a') +
      '<ellipse cx="60" cy="82" rx="34" ry="5" fill="#000" opacity=".3"/>' +
      '<rect x="34" y="48" width="52" height="32" rx="5" fill="#8a4b2a" stroke="#3a1d10" stroke-width="2"/><rect x="34" y="58" width="52" height="5" fill="#c8843f"/>' +
      '<path d="M50 48 v-6 a4 4 0 0 1 4 -4 h12 a4 4 0 0 1 4 4 v6" fill="none" stroke="#3a1d10" stroke-width="3"/>' +
      '<rect x="55" y="56" width="10" height="9" rx="2" fill="#ffd84a" stroke="#3a1d10" stroke-width="1.5"/>' +
      '<g class="evBob"><path d="M36 30 q24 -20 48 0 l-6 2 q-18 -8 -36 0z" fill="#5a2a7a"/><rect x="38" y="28" width="44" height="5" rx="2" fill="#3a1a52"/><rect x="44" y="12" width="32" height="18" rx="6" fill="#5a2a7a"/><rect x="44" y="22" width="32" height="4" fill="#ffd84a"/></g>' +
      '<circle cx="22" cy="66" r="7" fill="#ffd84a" stroke="#b08a00" stroke-width="2"/><circle cx="98" cy="70" r="6" fill="#ffd84a" stroke="#b08a00" stroke-width="2"/>' + spark(24, 50, 5) + spark(96, 50, 4),
    stone: rays('#c99bff') +
      '<ellipse cx="60" cy="82" rx="26" ry="5" fill="#000" opacity=".3"/>' +
      '<g class="evBob"><path d="M60 10 L80 32 L72 76 L48 76 L40 32Z" fill="#8a4dff"/><path d="M60 10 L80 32 L60 40Z" fill="#c9a8ff"/><path d="M60 10 L40 32 L60 40Z" fill="#a674ff"/><path d="M40 32 L60 40 L48 76Z" fill="#6a2ac8"/><path d="M80 32 L60 40 L72 76Z" fill="#7a3ae0"/><path d="M60 40 L48 76 L72 76Z" fill="#5a22b0"/>' +
      '<path d="M50 20 L54 26" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>' + spark(28, 26, 6) + spark(94, 40, 5) + spark(86, 16, 4) + spark(32, 62, 4),
    attack: rays('#ffd27a') +
      '<g class="evBob"><rect x="26" y="20" width="68" height="48" rx="3" fill="#f6e7c1" stroke="#8a6a3a" stroke-width="2"/>' +
      '<rect x="20" y="16" width="10" height="56" rx="5" fill="#c8a46a" stroke="#8a6a3a" stroke-width="2"/><rect x="90" y="16" width="10" height="56" rx="5" fill="#c8a46a" stroke="#8a6a3a" stroke-width="2"/>' +
      '<path d="M62 26 L50 46 H60 L54 62 L72 38 H62 L68 26Z" fill="#ffb300" stroke="#8a4a00" stroke-width="1.5"/>' +
      '<path d="M34 30 h12 M34 36 h10 M76 52 h10 M74 58 h12" stroke="#b8a07a" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="80" cy="66" r="7" fill="#d43a3a" stroke="#7a1a1a" stroke-width="1.5"/></g>' + spark(14, 30, 5) + spark(106, 26, 5),
    wonder: rays('#9fe7ff') +
      '<g class="evSpin" style="transform-origin:60px 44px"><circle cx="60" cy="44" r="30" fill="none" stroke="#4aa3ff" stroke-width="6" stroke-dasharray="30 12"/><circle cx="60" cy="44" r="21" fill="none" stroke="#b56bff" stroke-width="5" stroke-dasharray="20 9"/><circle cx="60" cy="44" r="12" fill="none" stroke="#ff8fd0" stroke-width="4" stroke-dasharray="12 6"/></g>' +
      '<text x="60" y="53" text-anchor="middle" font-size="26" font-weight="900" fill="#fff" stroke="#3a1a7a" stroke-width="1.5">?</text>' + spark(20, 20, 5, '#9fe7ff') + spark(100, 70, 5, '#ff8fd0') + spark(100, 18, 4),
    wheel: rays('#7dff8a') +
      '<g class="evSpin" style="transform-origin:60px 44px"><circle cx="60" cy="44" r="30" fill="#3ddc84"/><path d="M60 44 L60 14 A30 30 0 0 1 90 44Z" fill="#ffd84a"/><path d="M60 44 L90 44 A30 30 0 0 1 60 74Z" fill="#ff9a3c"/><path d="M60 44 L60 74 A30 30 0 0 1 30 44Z" fill="#4a2280"/>' +
      '<circle cx="60" cy="44" r="30" fill="none" stroke="#fff" stroke-width="3"/><circle cx="60" cy="44" r="5" fill="#fff"/></g><path d="M60 8 l-6 -6 h12z" fill="#fff" stroke="#333"/>' + spark(18, 66, 5) + spark(102, 22, 5),
    daycare: rays('#ffd59a') + // Pension: gemütliches Haus mit Herz-Schild, Zaun und Ei
      '<ellipse cx="60" cy="85" rx="48" ry="4" fill="#000" opacity=".3"/><rect x="26" y="38" width="62" height="45" fill="#fbecc8" stroke="#7a5a3a" stroke-width="2"/>' +
      '<path d="M18 40 L57 12 L96 40Z" fill="#c0623a" stroke="#6a2e14" stroke-width="2" stroke-linejoin="round"/><rect x="74" y="16" width="8" height="14" fill="#9a4a2a" stroke="#6a2e14" stroke-width="1.5"/>' +
      '<rect x="50" y="58" width="16" height="25" rx="7" fill="#8a5a34" stroke="#5a3418" stroke-width="2"/><circle cx="62" cy="71" r="1.6" fill="#ffd84a"/>' +
      '<rect x="31" y="49" width="13" height="12" rx="1" fill="#a8e0ff" stroke="#5a3418" stroke-width="1.5"/><rect x="71" y="49" width="13" height="12" rx="1" fill="#a8e0ff" stroke="#5a3418" stroke-width="1.5"/>' +
      '<g class="evBob"><path d="M57 34 c-6 -6 -12 1 -6 6 l6 5 l6 -5 c6 -5 0 -12 -6 -6Z" fill="#ff5a8a" stroke="#8a1a3a" stroke-width="1.5"/></g>' +
      '<path d="M92 83 V66 M100 83 V66 M108 83 V66 M89 71 H111 M89 78 H111" stroke="#fff6e0" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="14" cy="76" rx="7" ry="9" fill="#fffaf0" stroke="#8a7a5a" stroke-width="1.5"/><path d="M8 74 q3 -3 6 0 q3 3 6 0" fill="none" stroke="#3ddc84" stroke-width="2"/>' +
      spark(100, 22, 5) + spark(18, 30, 4),
    rival: rays('#ff9a5a') + // gekreuzte Schwerter
      [45, -45].map(a => '<g transform="rotate(' + a + ' 60 46)"><path d="M60 8 L65 16 V56 H55 V16Z" fill="#dfe4ea" stroke="#23272d" stroke-width="2" stroke-linejoin="round"/><path d="M60 12 V54" stroke="#fff" stroke-width="1.5"/><rect x="47" y="56" width="26" height="5" rx="2" fill="#e8b648" stroke="#4a3008" stroke-width="1.5"/><rect x="57" y="61" width="6" height="13" fill="#6a4226" stroke="#24140a" stroke-width="1.5"/><circle cx="60" cy="77" r="4" fill="#e8b648" stroke="#4a3008" stroke-width="1.5"/></g>').join('') + spark(60, 10, 5) + spark(20, 46, 4) + spark(100, 46, 4),
    rocket: rays('#ff6a7a') + // Rakete auf dem Weg nach oben
      '<g class="evBob"><g transform="rotate(38 60 45)"><path d="M60 6 C72 18 75 36 72 60 H48 C45 36 48 18 60 6Z" fill="#f1ede4" stroke="#3a2a2a" stroke-width="2"/><path d="M60 6 C66 12 69.5 18 71 25 H49 C50.5 18 54 12 60 6Z" fill="#d8262e" stroke="#3a2a2a" stroke-width="2"/><circle cx="60" cy="38" r="6.5" fill="#7fd0ff" stroke="#3a2a2a" stroke-width="2"/><path d="M48 46 L36 62 L48 60Z M72 46 L84 62 L72 60Z" fill="#d8262e" stroke="#3a2a2a" stroke-width="2" stroke-linejoin="round"/><path d="M51 61 Q60 92 69 61Z" fill="#ffb43a"/><path d="M55 61 Q60 78 65 61Z" fill="#fff0a8"/></g></g>' + spark(22, 24, 4) + spark(100, 70, 4),
    booster: rays('#8cc6ff') + // gefundenes Booster: schief zugeklebt, liegt auf dem Weg
      '<ellipse cx="60" cy="83" rx="40" ry="5" fill="#000" opacity=".35"/><g class="evBob"><g transform="rotate(-9 60 46)"><path d="M37 16l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 2-3V78l-2 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-2-3Z" fill="#2458bd" stroke="#06123a" stroke-width="2" stroke-linejoin="round"/><path d="M38 60Q58 58 82 34V46Q62 66 38 72Z" fill="#6fb0f7" opacity=".55"/><path d="M38 22H82" stroke="#bfe0ff" stroke-width="1.5"/><circle cx="60" cy="50" r="11" fill="#fff" stroke="#1a1a24" stroke-width="1.8"/><path d="M49 50a11 11 0 0 1 22 0Z" fill="#ff3a3a" stroke="#1a1a24" stroke-width="1.8"/><circle cx="60" cy="50" r="3.6" fill="#fff" stroke="#1a1a24" stroke-width="1.8"/></g>' +
      '<g fill="#efe0b0" stroke="#a08a52" stroke-width="1" opacity=".96"><path d="M30 25 L80 10 L83 18 L33 33Z"/><path d="M66 68 L94 58 L96 66 L69 76Z"/></g><path d="M38 28l3 -1M48 25l3 -1M58 22l3 -1M68 19l3 -1" stroke="#c9b57c" stroke-width="1.5"/></g>' + spark(20, 52, 5) + spark(102, 24, 5),
    legend: rays('#ffe98a') + // legendäre Begegnung: geflügelter Schatten im Licht
      '<circle cx="60" cy="42" r="27" fill="#fff3b8" opacity=".75"/><g class="evBob"><path d="M60 14 L66 27 Q88 16 110 22 Q96 30 92 40 Q82 38 74 46 L70 62 L78 76 L60 68 L42 76 L50 62 L46 46 Q38 38 28 40 Q24 30 10 22 Q32 16 54 27Z" fill="#2a1c4a" stroke="#ffd84a" stroke-width="2" stroke-linejoin="round"/><circle cx="56" cy="30" r="2" fill="#ffe14a"/><circle cx="64" cy="30" r="2" fill="#ffe14a"/></g>' + spark(18, 58, 5) + spark(102, 58, 5) + spark(90, 12, 4),
    berries: rays('#a8f08a') + // Beerenbaum mit drei Beeren
      '<ellipse cx="60" cy="83" rx="30" ry="5" fill="#000" opacity=".3"/><path d="M54 82 Q57 66 53 52 H67 Q63 66 66 82Z" fill="#8a5a30" stroke="#3a2210" stroke-width="2"/><path d="M60 8 Q78 6 84 20 Q100 26 94 42 Q90 56 74 54 Q60 62 46 54 Q30 56 26 42 Q20 26 36 20 Q42 6 60 8Z" fill="#4aa83c" stroke="#1c4a14" stroke-width="2.5"/><g class="evBob" stroke-width="1.8"><circle cx="42" cy="38" r="7" fill="#5a8af0" stroke="#1a2f80"/><circle cx="61" cy="26" r="7" fill="#ffd84a" stroke="#8a6200"/><circle cx="78" cy="40" r="7" fill="#f0503e" stroke="#7a140c"/></g>' + spark(16, 20, 5) + spark(106, 58, 4),
    find: rays('#ffcf5a') + // Fund: funkelnder Beutel am Weg
      '<ellipse cx="60" cy="82" rx="34" ry="5" fill="#000" opacity=".3"/><g class="evBob"><path d="M46 34 Q28 52 32 68 Q36 80 60 80 Q84 80 88 68 Q92 52 74 34Z" fill="#b5763c" stroke="#3a1d10" stroke-width="2.5"/><path d="M44 34 Q60 28 76 34 L82 18 Q71 24 60 17 Q49 24 38 18Z" fill="#d9a05a" stroke="#3a1d10" stroke-width="2.5" stroke-linejoin="round"/><path d="M43 35 Q60 41 77 35" fill="none" stroke="#ffd84a" stroke-width="4" stroke-linecap="round"/><text x="60" y="69" text-anchor="middle" font-size="26" font-weight="900" fill="#fff6c0" stroke="#3a1d10" stroke-width="1.2">?</text></g>' + spark(24, 30, 6) + spark(98, 36, 6) + spark(102, 66, 4),
    flunschlik: rays('#ffe15a') + // flacher Fisch mit Blitzen
      '<ellipse cx="60" cy="80" rx="36" ry="5" fill="#000" opacity=".3"/><path d="M18 60 Q38 34 78 46 L102 36 L98 60 L104 78 L78 70 Q40 84 18 60Z" fill="#a9835a" stroke="#3a2614" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 50 l7 7 -7 6 M64 50 l7 7 -7 6" fill="none" stroke="#f0c84a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="33" cy="55" r="4" fill="#fff" stroke="#3a2614" stroke-width="1.5"/><circle cx="33" cy="55" r="1.6" fill="#1a1008"/><path d="M24 64 q7 4 13 0" fill="none" stroke="#3a2614" stroke-width="2" stroke-linecap="round"/><path d="M60 4 L48 24 H57 L52 40 L70 18 H61 L67 4Z" fill="#ffe14a" stroke="#6a4a00" stroke-width="2" stroke-linejoin="round"/>' + spark(94, 18, 5) + spark(24, 26, 4),
    shop: rays('#ff8a8a') + // Pokémon-Center: weißes Haus, rotes Dach mit Pokéball, blaues Shop-Schild, Glastür
      '<ellipse cx="60" cy="85" rx="46" ry="4" fill="#000" opacity=".3"/><rect x="16" y="34" width="88" height="49" fill="#f6f3ec" stroke="#7a6a64" stroke-width="2"/>' +
      '<rect x="16" y="76" width="88" height="7" fill="#e8343c"/><rect x="22" y="46" width="18" height="14" rx="1" fill="#a8e0ff" stroke="#3a6a8a" stroke-width="1.5"/><rect x="80" y="46" width="18" height="14" rx="1" fill="#a8e0ff" stroke="#3a6a8a" stroke-width="1.5"/>' +
      '<rect x="47" y="56" width="26" height="27" fill="#7fd0ff" stroke="#2e5a7a" stroke-width="2"/><path d="M60 56 V83" stroke="#2e5a7a" stroke-width="1.5"/><path d="M51 60 l4 -3 M64 60 l4 -3" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="41" y="40" width="38" height="12" rx="2" fill="#2a74d8" stroke="#123a7a" stroke-width="1.5"/><text x="60" y="49.5" text-anchor="middle" font-size="9" font-weight="900" fill="#fff" letter-spacing="1">SHOP</text>' +
      '<path d="M8 36 L22 16 H98 L112 36Z" fill="#e8343c" stroke="#8a1418" stroke-width="2" stroke-linejoin="round"/><rect x="8" y="34" width="104" height="4" fill="#fff"/>' +
      '<g class="evBob"><circle cx="60" cy="25" r="11" fill="#fff" stroke="#2a1a1a" stroke-width="2"/><path d="M49 25 A11 11 0 0 1 71 25Z" fill="#d8262e" stroke="#2a1a1a" stroke-width="2"/><circle cx="60" cy="25" r="3.5" fill="#fff" stroke="#2a1a1a" stroke-width="2"/></g>' +
      spark(10, 58, 5) + spark(110, 60, 4) + spark(104, 12, 4)
  };
  const eventArt = type => EVENT_ART[type] ? svg('0 0 120 90', EVENT_ART[type], 'evSvg') : '';

  // Glücksrad: Feld i liegt zwischen i·W und (i+1)·W Grad (W = 360 / Felder, im Uhrzeigersinn ab oben); Reihenfolge wie Cardlocke.WHEEL
  const WS = { up1: { label: '+1', c: '#3ddc84', t: '#08321a' }, up2: { label: '+2', c: '#ffd84a', t: '#4a3a00' }, up3: { label: '+3', c: '#4ad4ff', t: '#00304a' },
    down1: { label: '−1', c: '#ff9a3c', t: '#4a2000' }, skull: { label: '💀', c: '#3a1a52', t: '#fff' }, item: { label: '🎁', c: '#ff7ad0', t: '#fff' } };
  const WHEEL_SEG = ['up1', 'up2', 'down1', 'up1', 'skull', 'up3', 'up1', 'item', 'up2'].map(k => ({ k, ...WS[k] }));
  const SEG_W = 360 / WHEEL_SEG.length;
  function wheel(rot, spinning) {
    const R = 80, C = 90, pt = a => [C + R * Math.sin(a * Math.PI / 180), C - R * Math.cos(a * Math.PI / 180)];
    let g = '';
    WHEEL_SEG.forEach((sg, i) => {
      const a0 = i * SEG_W, am = a0 + SEG_W / 2, [x1, y1] = pt(a0), [x2, y2] = pt(a0 + SEG_W), [lx, ly] = [C + 56 * Math.sin(am * Math.PI / 180), C - 56 * Math.cos(am * Math.PI / 180)];
      g += '<path d="M' + C + ' ' + C + ' L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A' + R + ' ' + R + ' 0 0 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'Z" fill="' + sg.c + '" stroke="#fff" stroke-width="3"/>' +
        '<text x="' + lx.toFixed(1) + '" y="' + (ly + 7).toFixed(1) + '" text-anchor="middle" font-size="19" font-weight="900" fill="' + sg.t + '" transform="rotate(' + am + ' ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')">' + sg.label + '</text>';
    });
    for (let i = 0; i < 16; i++) { const [x, y] = [C + 86 * Math.sin(i * Math.PI / 8), C - 86 * Math.cos(i * Math.PI / 8)]; g += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.5" fill="#fff6c0" class="wheelBulb" style="animation-delay:' + (i % 2) * 0.3 + 's"/>'; }
    return '<div class="wheelBox"><svg viewBox="0 0 180 196" class="wheelSvg"><circle cx="90" cy="90" r="89" fill="#2a1a4a" stroke="#ffd84a" stroke-width="4"/>' +
      '<g class="wheelSpin' + (spinning ? ' go' : '') + '" style="transform-origin:90px 90px;transform:rotate(' + rot + 'deg)">' + g + '</g>' +
      '<circle cx="90" cy="90" r="13" fill="#ffd84a" stroke="#8a6a00" stroke-width="3"/><path d="M90 26 L78 2 H102Z" fill="#ff3a5a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></div>';
  }
  // Endwinkel, damit der Zeiger oben in der Mitte von Feld seg landet (5 volle Umdrehungen, leicht versetzt)
  const wheelAngle = (seg, jitter) => 360 * 5 + 360 - (seg * SEG_W + SEG_W / 2) + (jitter || 0);

  // Glücksautomat: 8 Symbole, 48×48. item = Schlüssel des Items, das in dieser Runde zu gewinnen ist
  const slotCardHalf = '<path d="M0 0H24V34H0Z" fill="#f3d255" stroke="#3a2400" stroke-width="1.6"/><path d="M3 5H21V18H3Z" fill="#5fa8e8" stroke="#1b3b66" stroke-width="1"/><circle cx="12" cy="11.500" r="4.4" fill="#fff"/><path d="M7.600 11.500a4.400 4.400 0 0 1 8.800 0Z" fill="#e8343c"/><path d="M4 22H20M4 26H20M4 30H14" stroke="#8a6a14" stroke-width="1.8"/>';
  const slotNum = (x, y, s, txt, fill, edge, an) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (an || 'middle') + '" font-family="Archivo,Arial,sans-serif" font-weight="900" font-size="' + s + '" fill="' + fill + '" stroke="' + edge + '" stroke-width="' + (s > 20 ? 5 : 3.6) + '" paint-order="stroke" stroke-linejoin="round">' + txt + '</text>';
  const SLOT_ART = {
    rip: '<g transform="translate(5 9) rotate(-13 12 17)"><path d="M0 0H15L11 6 16 11 10 17 15 23 10 28 13 34H0Z" fill="#f3d255" stroke="#3a2400" stroke-width="1.800" stroke-linejoin="round"/><path d="M3 5H12.500L11 6 13.500 9 14 13 11 17 11.500 18H3Z" fill="#5fa8e8"/><path d="M3 23H12M3 28H9" stroke="#8a6a14" stroke-width="2"/></g><g transform="translate(19 5) rotate(13 12 17)"><path d="M15 0H24V34H13L10 28 15 23 10 17 16 11 11 6Z" fill="#f3d255" stroke="#3a2400" stroke-width="1.800" stroke-linejoin="round"/><path d="M14.500 5H21V18H12L11.500 17 17 11Z" fill="#5fa8e8"/><path d="M16.500 23H21M14 28H21" stroke="#8a6a14" stroke-width="2"/></g><path d="M24 2l-3 9 5 5-6 9 5 6-3 12" fill="none" stroke="#ff3348" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>',
    swap: '<circle cx="24" cy="24" r="21" fill="#7a2f9a" stroke="#ffb5ec" stroke-width="2"/><circle cx="24" cy="24" r="15" fill="#c155c0" opacity=".7"/><g transform="translate(15.500 11.500) scale(.72)"><path d="M0 0H24V34H0Z" fill="#1d4aae" stroke="#fff" stroke-width="2.200"/><path d="M4 17a8 8 0 0 1 16 0Z" fill="#e8343c"/><path d="M4 17a8 8 0 0 0 16 0Z" fill="#fff"/><path d="M4 17H20" stroke="#1b1b1b" stroke-width="2"/><circle cx="12" cy="17" r="2.700" fill="#fff" stroke="#1b1b1b" stroke-width="1.400"/></g><g fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"><path d="M8 17A18 18 0 0 1 36 10M37 4v7h-7"/><path d="M40 31A18 18 0 0 1 12 38M11 44v-7h7"/></g>',
    tm: '<circle cx="24" cy="24" r="20.500" fill="#8f6bff" stroke="#1b1230" stroke-width="2"/><path d="M24 3.500A20.500 20.500 0 0 1 42 14L24 24Z" fill="#fff" opacity=".45"/><path d="M24 44.500A20.500 20.500 0 0 1 6 34L24 24Z" fill="#fff" opacity=".25"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="1.200" opacity=".6"/>' + slotNum(24, 31, 19, 'TM', '#fff', '#2a1660'),
    shiny: '<path d="M24 3l5.500 15.500L45 24l-15.500 5.500L24 45l-5.500-15.500L3 24l15.500-5.500Z" fill="#ffe14a" stroke="#8a5a00" stroke-width="2" stroke-linejoin="round"/><path d="M24 11l3.300 9.700L37 24l-9.700 3.300L24 37l-3.300-9.700L11 24l9.700-3.300Z" fill="#fff9d6"/><path d="M39 4l1.700 4.300L45 10l-4.300 1.700L39 16l-1.700-4.300L33 10l4.300-1.700ZM9 33l1.500 3.500L14 38l-3.500 1.500L9 43l-1.500-3.500L4 38l3.500-1.500Z" fill="#8ff0ff" stroke="#1a5a7a" stroke-width="1"/>',
    up2: '<circle cx="24" cy="24" r="21" fill="#1f8a3a" stroke="#0c4a1c" stroke-width="2"/><path d="M17 8l12.500 14H23v17H11V22H4.500Z" fill="#7ef07a" stroke="#0c4a1c" stroke-width="2" stroke-linejoin="round"/>' + slotNum(34, 39, 27, '2', '#fff', '#0c4a1c'),
    hp: slotNum(24, 25, 25, '+10', '#ff8fa3', '#5a0a1c') + slotNum(24, 44, 19, 'KP', '#fff', '#5a0a1c'),
    dmg: slotNum(24, 34, 29, '5', '#fff', '#7a1e08') // davor der Treffer-Stern aus STAT_ICON
  };
  const slotSym = (k, item) => k === 'item' ? itemIcon(item) : svg('0 0 48 48', (k === 'dmg' ? '<g transform="scale(2)">' + STAT_ICON.dmg + '</g>' : '') + (SLOT_ART[k] || ''), 'slI');

  // Item-Symbole 24×24
  const ITEM_ICON = {
    claw: '<path d="M5 20 C6 12 9 6 15 3 C12 8 11 13 11 20Z" fill="#e8e0d0" stroke="#5a4a3a" stroke-width="1.2"/><path d="M10 21 C11 14 14 9 19 7 C16 11 15.5 15 16 21Z" fill="#f4eee0" stroke="#5a4a3a" stroke-width="1.2"/><path d="M15 22 C16 17 18 14 22 13 C20 16 20 18 20.5 22Z" fill="#e8e0d0" stroke="#5a4a3a" stroke-width="1.2"/>',
    armor: '<path d="M12 2 L21 5.5 V11 C21 16.5 17 20.5 12 22 C7 20.5 3 16.5 3 11 V5.5Z" fill="#4aa3ff" stroke="#123a6a" stroke-width="1.5"/><path d="M12 4.5 L18.5 7 V11 C18.5 15 15.6 18 12 19.4Z" fill="#9fe7ff"/><path d="M8 11 l3 3 5 -6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    leftovers: '<path d="M7 9 C5 3 19 3 17 9 C16.5 11 15 11.5 15.5 13 C16 14.5 17.5 15 17 17 C16 21.5 8 21.5 7 17 C6.5 15 8 14.5 8.5 13 C9 11.5 7.5 11 7 9Z" fill="#ff5a5a" stroke="#7a1a1a" stroke-width="1.2"/><path d="M9.5 12.5 C11 13.5 13 13.5 14.5 12.5 C14 14 14 15 14.5 16 C13 15 11 15 9.5 16 C10 15 10 14 9.5 12.5Z" fill="#fff4d6"/><path d="M12 4 C12 2.5 13 1.5 14.5 1.5" fill="none" stroke="#5a3a1a" stroke-width="1.5" stroke-linecap="round"/><path d="M13 3 C15 1.5 17.5 2 18 3.5 C16 4.5 14.5 4.2 13 3Z" fill="#3ddc84"/>',
    heart: '<path d="M12 21 C5 15.5 2 12 2 8 C2 4.5 4.8 2.5 7.5 2.5 C9.5 2.5 11 3.7 12 5.3 C13 3.7 14.5 2.5 16.5 2.5 C19.2 2.5 22 4.5 22 8 C22 12 19 15.5 12 21Z" fill="#ff3a6a" stroke="#7a0a2a" stroke-width="1.3"/><path d="M6 6.5 C6.6 5.2 7.8 4.7 9 5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M12 9 v6 M9 12 h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
    focus: '<path d="M2 9 C8 6 16 6 22 9 L22 14 C16 11 8 11 2 14Z" fill="#ff8a3c" stroke="#7a3a0a" stroke-width="1.2"/><path d="M12 8 L8 21 L11 19.5 L12 22 L13 19.5 L16 21Z" fill="#ff6a2a" stroke="#7a3a0a" stroke-width="1.2"/><circle cx="12" cy="9.5" r="2.6" fill="#ffd84a" stroke="#7a3a0a" stroke-width="1.1"/>',
    quickclaw: '<path d="M4 20 C5 12 9 6 16 3 C13 9 12 14 12 20Z" fill="#9fe7ff" stroke="#1a4a6a" stroke-width="1.3"/><path d="M13 21 C14 15 17 11 21 9 C19 13 18.5 17 19 21Z" fill="#d4f6ff" stroke="#1a4a6a" stroke-width="1.3"/><path d="M1 8 h5 M2 12 h4 M1 16 h3" stroke="#ffe14d" stroke-width="1.8" stroke-linecap="round"/>',
    berry: '<circle cx="12" cy="14" r="8" fill="#5a8af0" stroke="#1a2f80" stroke-width="1.3"/><circle cx="12" cy="18" r="1.2" fill="#1a2f80"/><circle cx="16" cy="15" r="1" fill="#1a2f80"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    sitrus: '<path d="M12 5.500 C17 5.500 20 10 19 15 C18 20 15 22 12 22 C9 22 6 20 5 15 C4 10 7 5.500 12 5.500Z" fill="#ffd84a" stroke="#8a6200" stroke-width="1.3"/><path d="M8 17 h2 M14 18 h2 M15 13 h1.5" stroke="#c89410" stroke-width="1.4" stroke-linecap="round"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    lum: '<path d="M12 6 C18 6 21 10 20.500 14 C20 18.500 16 20.500 12 20.500 C8 20.500 4 18.500 3.500 14 C3 10 6 6 12 6Z" fill="#6cc850" stroke="#235a18" stroke-width="1.3"/><path d="M12 7.500 V19" stroke="#235a18" stroke-width="1.2"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    ganlon: '<path d="M12 6 L18.500 9.500 V16.500 L12 21.500 L5.500 16.500 V9.500Z" fill="#9a6ae0" stroke="#3a1a70" stroke-width="1.3" stroke-linejoin="round"/><path d="M5.500 13 H18.5" stroke="#3a1a70" stroke-width="1.2"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    liechi: '<path d="M12 6 C19 6 20 12 17 16 L12 22 L7 16 C4 12 5 6 12 6Z" fill="#f0503e" stroke="#7a140c" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 13 L14 16 L12 19 L10 16Z" fill="#ffd84a"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    salac: '<path d="M12 6 C15 9 20 13 18 17.500 C16.500 21.500 7.500 21.500 6 17.500 C4 13 9 9 12 6Z" fill="#3cc8b4" stroke="#0c5a50" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 17 L12 14.500 L16 17" stroke="#0c5a50" stroke-width="1.4" fill="none"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    lansat: '<path d="M12 6 L14.200 11 L19.800 11.600 L15.600 15.400 L16.800 21 L12 18.100 L7.200 21 L8.400 15.400 L4.200 11.600 L9.800 11Z" fill="#ff6ab0" stroke="#8a1450" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    leppa: '<path d="M12 8 C14 5.500 20 6.500 20 13 C20 18.500 16 22 12 20.800 C8 22 4 18.500 4 13 C4 6.500 10 5.500 12 8Z" fill="#f0843a" stroke="#7a3208" stroke-width="1.3"/><circle cx="15" cy="15" r="1.3" fill="#7a3208"/><path d="M12 6 C11 3.5 12.5 2 15 2 C15 4.5 13.8 6 12 6Z" fill="#3ddc84" stroke="#0a5a2a" stroke-width="1"/><path d="M8.5 11.500 C9 10 10.300 9.200 11.500 9.300" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    lifeorb: '<circle cx="12" cy="12" r="9.5" fill="#7a0a2a" stroke="#2a000a" stroke-width="1.3"/><circle cx="12" cy="12" r="6.5" fill="#d42a5a"/><path d="M12 6.5 C15 9 15 15 12 17.5 C9 15 9 9 12 6.5Z" fill="#ff8ab0"/><circle cx="9" cy="8.5" r="1.8" fill="#fff" opacity=".8"/>',
    belt: '<rect x="1.5" y="8" width="21" height="8" rx="2" fill="#3a2a1a" stroke="#120a04" stroke-width="1.2"/><rect x="8.5" y="6" width="7" height="12" rx="1.5" fill="#ffd84a" stroke="#8a6a00" stroke-width="1.3"/><path d="M12 8.5 L13.2 11 L15.5 11.3 L13.8 13 L14.2 15.4 L12 14.2 L9.8 15.4 L10.2 13 L8.5 11.3 L10.8 11Z" fill="#ff5a3a"/>',
    luckyegg: '<path d="M12 2.5 C17 2.5 20 10 20 14.5 C20 19 16.5 21.5 12 21.5 C7.5 21.5 4 19 4 14.5 C4 10 7 2.5 12 2.5Z" fill="#fff8e8" stroke="#8a7a5a" stroke-width="1.3"/><path d="M5.5 11 L8 13 L10.5 10.5 L13 13 L15.5 10.5 L18.5 12.5" fill="none" stroke="#ff5a8a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="17" r="1.6" fill="#ff5a8a"/><circle cx="15" cy="17.5" r="1.3" fill="#ff5a8a"/>',
    helmet: '<path d="M3 16 C3 8.5 7 4 12 4 C17 4 21 8.5 21 16Z" fill="#8a94a8" stroke="#2a3040" stroke-width="1.3"/><rect x="2" y="15" width="20" height="4" rx="1.5" fill="#5a6074" stroke="#2a3040" stroke-width="1.2"/><path d="M12 4 L12 0.5 M6 6.5 L3.5 3 M18 6.5 L20.5 3 M3.5 11 L0.5 10 M20.5 11 L23.5 10" stroke="#d8dde8" stroke-width="2" stroke-linecap="round"/>',
    heavy: '<circle cx="12" cy="13" r="9.5" fill="#5a6074" stroke="#1a1e28" stroke-width="1.3"/><path d="M2.6 12.5 H21.4" stroke="#1a1e28" stroke-width="2.4"/><path d="M4 9 C6 4.5 18 4.5 20 9" fill="#8c94a8"/><circle cx="12" cy="12.5" r="3.3" fill="#d8dde8" stroke="#1a1e28" stroke-width="1.6"/><path d="M5 22 h14" stroke="#000" stroke-width="1.5" opacity=".4"/>',
    scope: '<rect x="2" y="9" width="8" height="10" rx="3" fill="#3a3a52" stroke="#12121e" stroke-width="1.2"/><rect x="14" y="9" width="8" height="10" rx="3" fill="#3a3a52" stroke="#12121e" stroke-width="1.2"/><rect x="9" y="10.5" width="6" height="4" fill="#5a5a74" stroke="#12121e" stroke-width="1"/><circle cx="6" cy="17" r="3" fill="#9fe7ff" stroke="#12121e" stroke-width="1"/><circle cx="18" cy="17" r="3" fill="#9fe7ff" stroke="#12121e" stroke-width="1"/><path d="M4 5 l1.5 2 M20 5 l-1.5 2" stroke="#ffd84a" stroke-width="1.6" stroke-linecap="round"/>',
    barb: '<path d="M3 21 C6 13 12 6 21 3 C18 12 11 18 3 21Z" fill="#a04de0" stroke="#3a1060" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 18 C9 12.500 13.500 8 18.500 5.500" stroke="#e0b8ff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M17.500 13.500 C19.500 16 20.500 17.300 20.500 18.800 A3 3 0 0 1 14.500 18.800 C14.500 17.300 15.500 16 17.500 13.500Z" fill="#7ad84a" stroke="#235a18" stroke-width="1.2"/>',
    cloak: '<path d="M8 4 C5 9 3 15 3.500 21 L7.500 19 L10 22 L12 19.500 L14 22 L16.500 19 L20.500 21 C21 15 19 9 16 4Z" fill="#3a2458" stroke="#120820" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.500 7 C8 11 7.500 15 8 18 M14.500 7 C16 11 16.500 15 16 18" stroke="#8a4dff" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M7 4.500 C9 1.500 15 1.500 17 4.500 C15 7.500 9 7.500 7 4.500Z" fill="#6a4a9a" stroke="#120820" stroke-width="1.2"/><circle cx="12" cy="5" r="1.7" fill="#ffd84a" stroke="#120820" stroke-width=".9"/>',
    metronome: '<path d="M8.500 3 H15.500 L20 21.500 H4Z" fill="#b0703a" stroke="#4a2408" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.700 6 H14.300 L16.500 16 H7.500Z" fill="#ffe8b8" stroke="#4a2408" stroke-width="1"/><path d="M12 16 L18.500 4" stroke="#2a3040" stroke-width="1.7" stroke-linecap="round"/><circle cx="16.300" cy="8" r="2.1" fill="#ff5a3a" stroke="#4a1408" stroke-width="1"/><path d="M7 19 H17" stroke="#ffd84a" stroke-width="1.6" stroke-linecap="round"/>',
    lens: '<path d="M15.500 15.500 L21 21" stroke="#5a4a3a" stroke-width="3.6" stroke-linecap="round"/><circle cx="10" cy="10" r="8" fill="#ff8a9a" stroke="#6a1020" stroke-width="1.6"/><circle cx="10" cy="10" r="4.600" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M10 3.500 V7.500 M10 12.500 V16.500 M3.500 10 H7.500 M12.500 10 H16.500" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="10" cy="10" r="1.3" fill="#d4183a"/>',
    areaguard: '<ellipse cx="12" cy="19" rx="10.500" ry="3.600" fill="#ff8a3c" stroke="#7a3208" stroke-width="1.1"/><path d="M3 17 C3 8 7 3.500 12 3.500 C17 3.500 21 8 21 17 C16 19.500 8 19.500 3 17Z" fill="#7ae0d0" fill-opacity=".92" stroke="#0c5a50" stroke-width="1.4"/><path d="M6.500 13 C7 9.500 8.700 7.500 11 6.700" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M12 9.500 L16 11 V13.300 C16 15.300 14.200 16.700 12 17.300 C9.800 16.700 8 15.300 8 13.300 V11Z" fill="#2a8a7a" stroke="#fff" stroke-width="1"/>',
    boots: '<path d="M8 3 H14.500 V11.500 C17 13 21 13.200 21.500 16.500 V18.500 H7.500 C7 13 8.500 8 8 3Z" fill="#3f7ff0" stroke="#10265a" stroke-width="1.4" stroke-linejoin="round"/><path d="M7 18.500 H22 V21 H7Z" fill="#ffd84a" stroke="#7a5a00" stroke-width="1.1"/><path d="M8 5.800 H14.500" stroke="#bfe0ff" stroke-width="1.8"/><path d="M1.500 9 H5.500 M.8 13 H5 M1.500 17 H4.500" stroke="#ffb030" stroke-width="1.8" stroke-linecap="round"/>',
    bigroot: '<path d="M9.500 2.500 H14.500 C14.500 7 15 9 17.500 11.500 C20 14 20.500 17 22 20.500 C18.500 19 17 16.500 15.500 15 C15.500 18 14.500 20 13 22.500 C11.500 20 11 18 10.500 15.500 C9 18 6.500 20 2.500 21 C4.500 18 5 15 6.500 12.500 C8.500 9.500 9.500 7 9.500 2.500Z" fill="#c08a50" stroke="#4a2c10" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 5 C12 9 12.500 12 13 17 M10 11 C8.500 13 7.500 15 6 18" stroke="#7a5028" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M18 2.500 V8.500 M15 5.500 H21" stroke="#3ddc84" stroke-width="2.4" stroke-linecap="round"/>',
    bomb: '<circle cx="10.500" cy="14" r="8" fill="#2e3242" stroke="#0a0c14" stroke-width="1.4"/><rect x="13.200" y="5" width="5" height="4" rx="1" transform="rotate(42 15.700 7)" fill="#5a6074" stroke="#0a0c14" stroke-width="1.1"/><path d="M17 6 C18 4 19 4 20 4.500" stroke="#c8a070" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M20.500 .8 L21.300 3 L23.500 3.600 L21.600 5 L21.800 7.300 L20 5.900 L17.800 6.700 L18.700 4.500 L17.400 2.600 L19.600 2.900Z" fill="#ffd84a" stroke="#e8501a" stroke-width=".9" stroke-linejoin="round"/><path d="M5.500 12 C6 9.800 7.300 8.700 9 8.300" stroke="#9aa4c0" stroke-width="1.7" fill="none" stroke-linecap="round"/>'
  };
  // Pokéball für die Bank
  const BALL = '<circle cx="12" cy="12" r="10.5" fill="#fff" stroke="#1a1a24" stroke-width="1.6"/><path d="M1.5 12 A10.5 10.5 0 0 1 22.5 12Z" fill="#ff3a3a" stroke="#1a1a24" stroke-width="1.6"/><path d="M1.5 12 H22.5" stroke="#1a1a24" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="#fff" stroke="#1a1a24" stroke-width="1.8"/><circle cx="12" cy="12" r="1.5" fill="#fff" stroke="#9aa0b0" stroke-width=".8"/><path d="M5.5 8 C6.5 5.8 8.5 4.5 10.5 4.2" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>';
  const ball = cls => svg('0 0 24 24', BALL, cls || 'ballIco');
  const itemIcon = (k, cls) => ITEM_ICON[k] ? svg('0 0 24 24', ITEM_ICON[k], cls || 'itemIco') : '';

  // Kampfwerte: Schaden (Einschlag), K.O. (gekreuzte Klingen mit Treffer-Stern), Level-up (Pfeil mit Funkeln)
  const STAT_ICON = {
    dmg: '<path d="M12 1.5l2.3 5.6 5.9-2.3-2.6 5.6 5.4 2.6-5.8 1.6 1.4 6-5-3.6-3.4 5.2-.9-6.1-6.1.3 4.3-4.3-4.2-4.5 6 .5z" fill="#ff6a1f" stroke="#7a1e08" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M12 6.8l1.3 3 3.2-.9-1.6 2.9 2.8 1.6-3.2.6.5 3.2-2.7-1.9-2 2.6-.3-3.2-3.2-.1 2.4-2.2-2.1-2.5 3.2.5z" fill="#ffd84a"/><circle cx="12" cy="12" r="1.6" fill="#fff8d0"/>',
    ko: '<path d="M4 3.5l2.2-.6 11 11-1.6 1.6z" fill="#e8ecf4" stroke="#3a3f52" stroke-width="1"/><path d="M20 3.5l-2.2-.6-11 11 1.6 1.6z" fill="#e8ecf4" stroke="#3a3f52" stroke-width="1"/>' +
      '<path d="M5.2 14.6l4.2 4.2M18.8 14.6l-4.2 4.2" stroke="#c8902a" stroke-width="2.6" stroke-linecap="round"/><path d="M4.2 20.4l2.6-2.6M19.8 20.4l-2.6-2.6" stroke="#6a3a1a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M12 7.2l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#ff3a4a" stroke="#7a0a14" stroke-width=".6"/>',
    lvl: '<circle cx="12" cy="12" r="10.5" fill="#1f8a3a" stroke="#0c4a1c" stroke-width="1.4"/><path d="M12 4.6l6.2 7h-3.8v7.6H9.6v-7.6H5.8z" fill="#7ef07a" stroke="#0c4a1c" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M10.6 6.6l1.4-1.6 1.4 1.6" stroke="#eaffd8" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M19.5 2.2l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" fill="#fff6a0"/>'
  };
  const statIcon = (k, cls) => STAT_ICON[k] ? svg('0 0 24 24', STAT_ICON[k], cls || 'statIco') : '';

  // Entwicklungssteine: facettierter Edelstein in Typfarbe, Symbol im Inneren, Glanz
  const STONE_COL = { // [Grund, hell, dunkel, Symbol, Symbolrand]
    Fire: ['#ff6a2a', '#ffb070', '#b02a10', '#ffe14d', '#a8320c'], Water: ['#2a8aff', '#8ac8ff', '#123e9a', '#e8f6ff', '#1a4ab0'],
    Grass: ['#3ab84a', '#9ae87a', '#14682a', '#e8ffb0', '#1a6a24'], Lightning: ['#c8e83a', '#f4ff9a', '#6a8a12', '#ffd21a', '#7a5a00'],
    Psychic: ['#5a5a7a', '#a8a8c8', '#2a2a40', '#f4f0d0', '#6a6450'], Fighting: ['#c8743a', '#f0b07a', '#6a3414', '#fff0e0', '#7a3a14'],
    Darkness: ['#3a2a4a', '#7a5a9a', '#140c1e', '#ff5a7a', '#5a0a1e'], Metal: ['#9aa4b4', '#e8eef8', '#4a5262', '#5a6272', '#2a3040'],
    Dragon: ['#4a4ad8', '#9a9aff', '#1e1a7a', '#ffd04d', '#7a5000'], Colorless: ['#e8e4f0', '#ffffff', '#a8a0c0', '#ffd0f4', '#a86ab8'],
    Fairy: ['#ff8ad0', '#ffd0ec', '#b03a8a', '#ffffff', '#c83a8a']
  };
  const STONE_SYM = {
    Fire: 'M12 6.2c2.4 2.6 4 4.6 4 7.2a4 4 0 0 1-8 0c0-1.6.8-2.6 1.6-3.4.1 1.4.7 2.2 1.4 2.4-.4-2.4.4-4.4 1-6.2z',
    Water: 'M12 6.2c2.2 3 4 5.2 4 7.4a4 4 0 0 1-8 0c0-2.2 1.8-4.4 4-7.4z',
    Grass: 'M7.4 16.6c0-5.6 3.8-8.8 9.2-9.4-.2 5.8-3.6 9.6-9.2 9.4zM7.4 16.6l6.2-6.2',
    Lightning: 'M13.2 5.6L8.2 13h3.2l-1.4 5.6 5.4-7.8h-3.3z',
    Psychic: 'M14.6 6.4a5.8 5.8 0 1 0 2.2 10.4 4.8 4.8 0 1 1-2.2-10.4z',
    Fighting: 'M8.4 10.2h7.2a1.6 1.6 0 0 1 1.6 1.6v2.4a3.4 3.4 0 0 1-3.4 3.4h-2.6a2.8 2.8 0 0 1-2.8-2.8zM8.4 10.2V8.6a1.2 1.2 0 0 1 2.4 0v1.6M10.8 10.2V8a1.2 1.2 0 0 1 2.4 0v2.2M13.2 10.2V8.4a1.2 1.2 0 0 1 2.4 0v1.8',
    Darkness: 'M6.8 12.6c1.6-2.6 3.4-3.8 5.2-3.8s3.6 1.2 5.2 3.8c-1.6 2.6-3.4 3.8-5.2 3.8s-3.6-1.2-5.2-3.8z',
    Metal: 'M12 7.2l4.2 2.4v4.8L12 16.8l-4.2-2.4V9.6z',
    Dragon: 'M8.2 16.8c.4-3.6 1.6-6.4 3.4-9 .2 3-.4 6-1.6 9M11.2 17c.6-3.4 2-6 4-8.4-.2 3.2-1 6-2.4 8.6M14.4 17.2c.8-2.4 2-4.2 3.4-5.6-.4 2.4-1 4.2-1.8 5.8',
    Colorless: 'M12 5.8l1.4 5.2 5.2 1.4-5.2 1.4-1.4 5.2-1.4-5.2-5.2-1.4 5.2-1.4z',
    Fairy: 'M12 17.4c-3.4-2.4-5.2-4.4-5.2-6.4a2.8 2.8 0 0 1 5.2-1.4 2.8 2.8 0 0 1 5.2 1.4c0 2-1.8 4-5.2 6.4z'
  };
  function stoneSvg(t) {
    const c = STONE_COL[t] || STONE_COL.Colorless, sym = STONE_SYM[t] || STONE_SYM.Colorless, line = t === 'Grass' || t === 'Dragon';
    const extra = t === 'Darkness' ? '<circle cx="12" cy="12.6" r="1.8" fill="#140c1e"/>' : t === 'Metal' ? '<circle cx="12" cy="12" r="1.7" fill="' + c[0] + '" stroke="#2a3040" stroke-width=".8"/>' : '';
    return '<path d="M12 1.6L19.6 5.4 22 13 17.6 21 8.4 22.2 2.6 17 2 8.6z" fill="' + c[2] + '" stroke="#14101c" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M12 1.6L19.6 5.4 17.6 9.4 12 8.6 6.6 9.8 2 8.6z" fill="' + c[1] + '"/>' + // obere Facette, hell
      '<path d="M6.6 9.8L12 8.6 17.6 9.4 18.6 15.6 14.2 19.4 8.6 18.6 5.6 14.8z" fill="' + c[0] + '"/>' + // Tafel
      '<path d="M2 8.6L6.6 9.8 5.6 14.8 2.6 17z" fill="' + c[1] + '" opacity=".55"/><path d="M19.6 5.4L22 13 18.6 15.6 17.6 9.4z" fill="' + c[2] + '" opacity=".6"/>' +
      '<path d="' + sym + '" fill="' + (line ? 'none' : c[3]) + '" stroke="' + (line ? c[3] : c[4]) + '" stroke-width="' + (line ? 1.5 : 0.9) + '" stroke-linejoin="round" stroke-linecap="round"/>' + extra +
      (t === 'Grass' ? '<path d="M7.4 16.6c0-5.6 3.8-8.8 9.2-9.4-.2 5.8-3.6 9.6-9.2 9.4z" fill="' + c[3] + '" opacity=".35"/>' : '') +
      '<path d="M5 6.6l3.4-2.4" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".85"/><circle cx="17.6" cy="6.6" r=".9" fill="#fff" opacity=".9"/>';
  }
  const stone = (t, cls) => svg('0 0 24 24', stoneSvg(t), cls || 'stoneIco');


  // Traineritem-Symbole 24×24 (eigene Entwürfe): Energie je Typ als Scheibe mit Symbol, Bonbon, Kugelblitz, TM-Scheibe, Toxinrezept, EP-Teiler, Schillerpin, Wegekreuz
  const EN_COL = { Fire: '#e8502a', Water: '#2f8fe6', Grass: '#3daa3d', Lightning: '#f4c81e', Psychic: '#9b4fcf', Fighting: '#c46a2c', Darkness: '#33404c', Metal: '#9ea7b1', Dragon: '#b89a26', Colorless: '#ececec', Fairy: '#ec7fbe' };
  const EN_SYM = {
    Fire: '<path d="M12 5c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.6.8-2.6 1.6-3.4.2 1.2.8 2 1.6 2.2C10.6 9.5 11 7.4 12 5z"/>',
    Water: '<path d="M12 5.5c2.2 3.2 4 5.4 4 7.6a4 4 0 0 1-8 0c0-2.2 1.8-4.4 4-7.6z"/>',
    Grass: '<path d="M7 16.5C7 10 11 7 17 6.5c.2 6-3.2 10-9 10z"/><path d="M7.5 17 13 11" stroke="' + '#3daa3d' + '" stroke-width="1.2" fill="none"/>',
    Lightning: '<path d="M13.5 5 8 13h3.4L10 19l6-8.4h-3.4z"/>',
    Psychic: '<path d="M5.5 12C7.5 8.7 9.7 7.5 12 7.5s4.5 1.2 6.5 4.5c-2 3.3-4.2 4.5-6.5 4.5S7.5 15.3 5.5 12z"/><circle cx="12" cy="12" r="2.2" fill="' + '#9b4fcf' + '"/>',
    Fighting: '<rect x="7" y="8" width="10" height="9" rx="2.6"/><path d="M9.6 8v3.6M12 8v3.6M14.4 8v3.6" stroke="' + '#c46a2c' + '" stroke-width="1.1"/><rect x="6" y="10.6" width="3" height="4.4" rx="1.4"/>',
    Darkness: '<path d="M14.5 6.2a6 6 0 1 0 3.3 10.3A5 5 0 0 1 14.5 6.2z"/>',
    Metal: '<path d="M12 5.6 17.6 9v6L12 18.4 6.4 15V9z"/><circle cx="12" cy="12" r="2.3" fill="' + '#9ea7b1' + '"/>',
    Dragon: '<path d="M6 16c1.5-5 4.5-8.5 11-10-1.6 1.8-2.2 3.4-2 5 1-.6 2-.8 3-.6-2.8 1.4-5 3.6-6.6 6.6-1.4-1.2-3.4-1.6-5.4-1z"/>',
    Colorless: '<path d="m12 5.8 1.9 4 4.3.5-3.2 2.9.9 4.3L12 15.3l-3.9 2.2.9-4.3-3.2-2.9 4.3-.5z"/>',
    Fairy: '<path d="M12 5.5c.6 3.3 1.8 5.1 5 6.5-3.2 1.4-4.4 3.2-5 6.5-.6-3.3-1.8-5.1-5-6.5 3.2-1.4 4.4-3.2 5-6.5z"/>'
  };
  const energy = (t, cls) => { const c = EN_COL[t] || EN_COL.Colorless, dark = t === 'Darkness';
    return svg('0 0 24 24', '<circle cx="12" cy="12" r="10.6" fill="#fff" stroke="#222" stroke-width="1"/><circle cx="12" cy="12" r="8.6" fill="' + c + '"/><circle cx="9" cy="8.6" r="3" fill="#fff" opacity=".22"/><g fill="' + (dark ? '#f4f4f4' : '#1b1b1b') + '">' + (EN_SYM[t] || EN_SYM.Colorless) + '</g>', cls || 'boostIco'); };
  // Typ-Symbol weiß auf schwarz, als Bild für die 3D-Glaskugel (evfx.js)
  const energySym = t => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="3.5 3.5 17 17" width="256" height="256"><rect width="24" height="24"/><g fill="#fff">' + (EN_SYM[t] || EN_SYM.Colorless).replace(/#[0-9a-f]{6}/g, '#000') + '</g></svg>';
  const BOOST_ICON = {
    candy: '<path d="M3 8.5 6.5 12 3 15.5l2.6-.2L7.4 12 5.6 8.7zM21 8.5 17.5 12l3.5 3.5-2.6-.2L16.6 12l1.8-3.3z" fill="#8ad3ff" stroke="#1d5f8a" stroke-width=".8"/><ellipse cx="12" cy="12" rx="5.6" ry="4.6" fill="#4fa8f0" stroke="#1d5f8a" stroke-width="1"/><path d="M8.4 10.6c1.6-1.6 5.6-1.6 7.2 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".75"/><path d="M9 13.6h6" stroke="#ffe066" stroke-width="1.4"/>',
    pika: '<circle cx="12" cy="12" r="9" fill="#ffe14a" stroke="#a37c00" stroke-width="1.2"/><circle cx="9.2" cy="8.8" r="2.8" fill="#fff" opacity=".45"/><path d="M13.6 4.8 8.6 12.6h3.3l-1.5 6.6 5.5-8.3H12.6z" fill="#d43b1f" stroke="#7a1c0c" stroke-width=".7"/><path d="M3.4 9.4 1.8 8.4M3 14.6l-1.6 1M20.6 9.4l1.6-1M21 14.6l1.6 1" stroke="#e8b400" stroke-width="1.2" stroke-linecap="round"/>',
    toxin: '<path d="M5.6 4.6h12.8v14.8H5.6z" fill="#f3e2b4" stroke="#6b4a1c" stroke-width=".9"/><rect x="3.6" y="2.6" width="16.8" height="3.4" rx="1.7" fill="#e0c384" stroke="#6b4a1c" stroke-width=".9"/><rect x="3.6" y="18" width="16.8" height="3.4" rx="1.7" fill="#e0c384" stroke="#6b4a1c" stroke-width=".9"/><path d="M12 7c-2.5 0-4.1 1.6-4.1 3.6 0 1.2.6 2.1 1.5 2.7v1.4h5.2v-1.4c.9-.6 1.5-1.5 1.5-2.7C16.1 8.6 14.5 7 12 7z" fill="#8a3fd0" stroke="#4a1a7a" stroke-width=".6"/><circle cx="10.3" cy="10.7" r="1.15" fill="#c8ff8a"/><circle cx="13.7" cy="10.7" r="1.15" fill="#c8ff8a"/><path d="M8.2 16.5h7.6" stroke="#8a6a3a" stroke-width=".9" stroke-linecap="round"/>',
    share: '<path d="M16.5 5.2V2.6" stroke="#0d5a52" stroke-width="1.4" stroke-linecap="round"/><circle cx="16.5" cy="2.4" r="1.3" fill="#ffd84a" stroke="#8a6200" stroke-width=".5"/><rect x="4.5" y="4.8" width="15" height="16.4" rx="3.4" fill="#2fc4b2" stroke="#0d5a52" stroke-width="1"/><rect x="6.8" y="7" width="10.4" height="8.6" rx="1.4" fill="#0c2f38" stroke="#0d5a52" stroke-width=".7"/><path d="M12 8.2l3.2 3.4h-1.9v2.8h-2.6v-2.8H8.800z" fill="#ffe27a"/><circle cx="8.6" cy="18.4" r="1.2" fill="#ff6f61" stroke="#0d5a52" stroke-width=".5"/><path d="M12 18.4h4.4" stroke="#0d5a52" stroke-width="1.3" stroke-linecap="round"/>',
    pin: '<path d="M12 2.8 14.4 8l5.4.6-4 3.8 1.1 5.4L12 15l-4.9 2.8 1.1-5.4-4-3.8L9.6 8z" fill="#ffd84a" stroke="#9a6a00" stroke-width="1"/><path d="M12 15v6.4" stroke="#777" stroke-width="1.6" stroke-linecap="round"/><path d="M10.4 7.4 12 4.6" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".9"/><path d="M19.6 2.6l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5zM4.4 16l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#fff6c0" stroke="#c9a000" stroke-width=".4"/>',
    cross: '<rect x="11" y="4" width="2" height="17" rx=".8" fill="#7a4a24"/><path d="M4 6.2h9.2l2.4 2.3-2.4 2.3H4z" fill="#e8b45a" stroke="#6b3d16" stroke-width=".9"/><path d="M20 11.6h-9.2l-2.4 2.3 2.4 2.3H20z" fill="#d8954a" stroke="#6b3d16" stroke-width=".9"/><ellipse cx="12" cy="21" rx="4.5" ry="1.2" fill="#000" opacity=".25"/>'
  };
  const tmDisc = (col, cls) => svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="' + (col || '#8a8a8a') + '" stroke="#222" stroke-width="1"/><path d="M12 2a10 10 0 0 1 8.7 5L12 12z" fill="#fff" opacity=".35"/><path d="M12 22a10 10 0 0 1-8.7-5L12 12z" fill="#fff" opacity=".18"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width=".6" opacity=".5"/><circle cx="12" cy="12" r="3.2" fill="#d9d9d9" stroke="#222" stroke-width=".8"/><circle cx="12" cy="12" r="1.3" fill="#1b1b1b"/><text x="12" y="20.6" font-size="4.2" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#fff">TM</text>', cls || 'boostIco');
  // b: {k, t?, move?}; moveCol: Farbe der Attacke für die TM-Scheibe
  function boostIcon(b, cls, moveCol) {
    if (!b) return '';
    if (b.k === 'energy') return energy(b.t, cls);
    if (b.k === 'tm') return tmDisc(moveCol, cls);
    return BOOST_ICON[b.k] ? svg('0 0 24 24', BOOST_ICON[b.k], cls || 'boostIco') : '';
  }
  // Booster und Kartenrückseite: blauer Wirbel, in der Mitte der Ball im Scan-Rahmen. Der Wirbel ist ein fertiges Bild, damit das Drehen flüssig bleibt
  const swirlArt = (() => {
    const cx = 60, cy = 72, pt = (r, a) => (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
    const arm = (a0, w, col, o) => { // Spiralarm: außen breit, innen spitz
      const L = [], R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, r = 8 + 118 * t * t, a = a0 + 4.1 * (1 - t); L.push(pt(r, a)); R.unshift(pt(r, a + w * (.25 + .75 * t))); }
      return '<path d="M' + L.join('L') + 'L' + R.join('L') + 'Z" fill="' + col + '" opacity="' + o + '"/>';
    };
    const cols = [['#2f6fd6', .75, .5], ['#0a1f5c', .8, .36], ['#5aa2f2', .5, .2], ['#1c4bb0', .8, .5], ['#081a4e', .75, .3], ['#8cc6ff', .4, .14]];
    let g = ''; for (let k = 0; k < 12; k++) { const [c, o, w] = cols[k % 6]; g += arm(k * Math.PI / 6 + (k % 2) * .12, w, c, o); }
    return '<defs><radialGradient id="swB" cx=".5" cy=".43" r=".75"><stop offset="0" stop-color="#4f97ee"/><stop offset=".45" stop-color="#1d4aae"/><stop offset="1" stop-color="#07143e"/></radialGradient><radialGradient id="swG" cx=".5" cy=".43" r=".42"><stop offset="0" stop-color="#d9f0ff" stop-opacity=".9"/><stop offset=".5" stop-color="#7fbcff" stop-opacity=".35"/><stop offset="1" stop-color="#7fbcff" stop-opacity="0"/></radialGradient><filter id="swF" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.5"/></filter></defs>' +
      '<rect width="120" height="168" fill="url(#swB)"/><g filter="url(#swF)">' + g + '</g><rect width="120" height="168" fill="url(#swG)"/>';
  })();
  const SWIRL = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 168" width="240" height="336" preserveAspectRatio="xMidYMid slice">' + swirlArt + '</svg>');
  const scanBall = '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 40V26a4 4 0 0 1 4-4H40M80 22H94a4 4 0 0 1 4 4V40M98 80V94a4 4 0 0 1-4 4H80M40 98H26a4 4 0 0 1-4-4V80" stroke="#06123a" stroke-width="7"/><path d="M22 40V26a4 4 0 0 1 4-4H40M80 22H94a4 4 0 0 1 4 4V40M98 80V94a4 4 0 0 1-4 4H80M40 98H26a4 4 0 0 1-4-4V80" stroke="#ffd84a" stroke-width="3.6"/></g><g transform="translate(32.4 32.4) scale(2.3)">' + BALL + '</g>';
  const word = (y, size) => '<text x="60" y="' + y + '" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="800" font-size="' + size + '" letter-spacing=".6" fill="#ffd84a" stroke="#0a1f5c" stroke-width="3.4" paint-order="stroke" stroke-linejoin="round">CARDLOCKE</text>';
  const cardBack = () => '<i class="pkBk" aria-hidden="true"><i style="background-image:url(&quot;' + SWIRL + '&quot;)">' + svg('0 10 120 114', scanBall + word(119, 13)) + '</i></i>';
  // Streifen oben (reißt ab) und Tüte darunter, zwei gleich breite Bilder
  const packTop = () => svg('0 0 120 26', '<path d="M4 26 V6 l4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 V26Z" fill="url(#pkS)" stroke="#06123a" stroke-width="1.5"/><path d="M6 12H114M6 16H114M6 20H114" stroke="#0a1f5c" stroke-opacity=".45"/><defs><linearGradient id="pkS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c4bb0"/><stop offset=".3" stop-color="#d9ecff"/><stop offset=".55" stop-color="#4f8fe0"/><stop offset=".8" stop-color="#eef7ff"/><stop offset="1" stop-color="#1c4bb0"/></linearGradient></defs>');
  const PACK_D = 'M4 0H116V142l-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4Z';
  const TAPE = '<g fill="#efe0b0" stroke="#a08a52" stroke-width="1" opacity=".95"><path d="M-2 4 L70 -8 L72 5 L0 17Z"/><path d="M78 118 L122 102 L125 114 L82 131Z"/></g>'; // resealed: Klebestreifen
  const packBody = tape => svg('0 0 120 150', '<defs><clipPath id="pkC"><path d="' + PACK_D + '"/></clipPath><linearGradient id="pkH" x1="0" y1="0" x2="1" y2=".35"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".38"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<image href="' + SWIRL + '" width="120" height="150" preserveAspectRatio="xMidYMid slice" clip-path="url(#pkC)"/><path d="' + PACK_D + '" fill="none" stroke="#06123a" stroke-width="1.5"/>' +
    '<rect x="10" y="6" width="100" height="129" rx="3" fill="none" stroke="#bfe0ff" stroke-opacity=".8" stroke-width="1.6"/>' + scanBall + word(125, 13) + '<path d="M4 0H116V142H4Z" fill="url(#pkH)"/>' + (tape ? TAPE : ''));
  root.ClArt = { packTop, packBody, cardBack, slotSym, boostIcon, energy, energySym, EN_COL, ball, eventArt, wheel, wheelAngle, WHEEL_SEG, itemIcon, ITEM_ICON, EVENT_ART, statIcon, STAT_ICON, stone, STONE_COL };
})(typeof self !== 'undefined' ? self : this);
