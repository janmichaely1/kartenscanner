/* Ersatzbilder für Karten: TCGdex hat nicht zu jeder Karte ein Bild. Fehlt es oder lädt es nicht, wird die nächste Quelle probiert:
   1. Bild in der Kartensprache (Limitless TCG, ab HeartGold & SoulSilver)  2. englisches Bild von TCGdex
   3. englisch von pokemontcg.io  4. englisch von Scrydex  5. englisch von Limitless TCG.
   Karte, Sprache und Stufe stehen hinter # in der Adresse (geht nicht an den Server). Angehängtes „/low.webp“ landet ebenfalls dort. */
(function (root) {
  'use strict';
  // TCGdex-Serie → „TCGdex-Set:Set bei pokemontcg.io/Scrydex (leer = gleich):Kürzel bei Limitless“ (abgeglichen über Nummer und Name jeder Karte)
  const TAB = {
    base: 'base1: base2: base3: base4: base5: basep:',
    gym: 'gym1: gym2:',
    neo: 'neo1: neo2: neo3: neo4: si1:',
    lc: 'lc:base6',
    ecard: 'bog:bp ecard1: ecard2: ecard3:',
    ex: 'ex1: ex10: ex11: ex12: ex13: ex14: ex15: ex16: ex2: ex3: ex4: ex5: ex6: ex7: ex8: ex9: exu:ex10',
    pop: 'np: pop1: pop2: pop3: pop4: pop5: pop6: pop7: pop8: pop9:',
    dp: 'dp1: dp2: dp3: dp4: dp5: dp6: dp7: dpp:',
    pl: 'pl1: pl2: pl3: pl4: ru1:',
    hgss: 'hgss1::HS hgss2::UL hgss3::UD hgss4::TM hgssp:hsp:HSP',
    col: 'col1::CL',
    bw: 'bw1::BLW bw10::PLB bw11::LTR bw2::EPO bw3::NVI bw4::NXD bw5::DEX bw6::DRX bw7::BCR bw8::PLS bw9::PLF bwp::BWP dv1::DRV',
    xy: 'dc1::DCR g1::GEN xy0::KSS xy1::XY xy10::FCO xy11::STS xy12::EVO xy2::FLF xy3::FFI xy4::PHF xy5::PRC xy6::ROS xy7::AOR xy8::BKT xy9::BKP xyp::XYP',
    sm: 'det1::DET sm1::SUM sm10::UNB sm11::UNM sm115::HIF sm12::CEC sm2::GRI sm3::BUS sm3.5:sm35:SLG sm4::CIN sm5::UPR sm6::FLI sm7::CES sm7.5:sm75:DRM sm8::LOT sm9::TEU sma::HIF smp::SMP',
    swsh: 'cel25::CEL fut2020:fut20 swsh1::SSH swsh10::ASR swsh10.5:pgo:PGO swsh10tg::ASR swsh11::LOR swsh11tg::LOR swsh12::SIT swsh12.5:swsh12pt5:CRZ swsh12.5gg:swsh12pt5gg:CRZ swsh12tg::SIT swsh2::RCL swsh3::DAA swsh3.5:swsh35:CPA swsh4::VIV swsh4.5:swsh45:SHF swsh4.5sv:swsh45sv:SHF swsh5::BST swsh6::CRE swsh7::EVS swsh8::FST swsh9::BRS swsh9tg::BRS swshp::SP',
    sv: 'sv01:sv1:SVI sv02:sv2:PAL sv03:sv3:OBF sv03.5:sv3pt5:MEW sv04:sv4:PAR sv04.5:sv4pt5:PAF sv05:sv5:TEF sv06:sv6:TWM sv06.5:sv6pt5:SFA sv07:sv7:SCR sv08:sv8:SSP sv08.5:sv8pt5:PRE sv09:sv9:JTG sv10::DRI sv10.5b:zsv10pt5:BLK sv10.5w:rsv10pt5:WHT sve::SVE svp::SVP',
    me: '30th:me55:30C me01:me1:MEG me02:me2:PFL me02.5:me2pt5:ASC me03:me3:POR me04:me4:CRI me05:me5:PBL me06:me6:DLR mee::MEE mep::MEP',
    mc: '2011bw:mcd11 2012bw:mcd12 2014xy:mcd14 2015xy:mcd15 2016xy:mcd16 2017sm:mcd17 2018sm:mcd18 2019sm:mcd19 2021swsh:mcd21 2022swsh:mcd22 2023sv:mcd23 2024sv:mcd24',
    tk: 'tk-ex-latia:tk1a tk-ex-latio:tk1b tk-ex-m:tk2b tk-ex-p:tk2a'
  };
  // Sammlungen mit eigener Nummerierung: Position → Nummer der Quelle
  const LISTE = {
    '30th-c': ['me55c', '4 5 11 11g 18 19 25 33 41 43 47 50 57 58 69 85 89 94 99 100 101 106p 106m 106 108 114 123 138 149 203'],
    cel25cc: ['cel25c', '2_A 4_A 15_A 73_A 8_A 15_B 15_C 24_A 20_A 66_A 9_A 86_A 88_A 93_A 17_A 15_D 109_A 145_A 107_A 113_A 114_A 54_A 97_A 76_A 60_A']
  };
  const NUR_SCRYDEX = /^(me(?!1$|2$)|mcd2[34])/; // hat pokemontcg.io nicht
  const SETS = {};
  for (const serie in TAB) for (const e of TAB[serie].split(' ')) { const [id, p, l] = e.split(':'); SETS[id] = { serie, p: p || id, l: l || '' }; }
  for (const id in LISTE) SETS[id] = { serie: id === 'cel25cc' ? 'swsh' : 'me', p: LISTE[id][0], l: '', liste: LISTE[id][1].split(' ') };
  const LIM_LANG = { de: 'DE', en: 'EN', fr: 'FR', it: 'IT', es: 'ES', pt: 'PT' };
  const LIM = 'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/', TCG = 'https://assets.tcgdex.net/';
  const STUFEN = 5;

  // Zu diesen Karten liefern pokemontcg.io und Scrydex nur eine Kartenrückseite
  const RUECKSEITE = /^(ecard2-50[ab]|exu-(\?|%3F)|swshp-SWSH(299|300|301)|svp-(208|209|210|211|212))$/;
  const teile = id => { id = String(id || ''); const i = id.lastIndexOf('-'); return i < 0 ? [id, ''] : [id.slice(0, i), id.slice(i + 1)]; };
  function limNr(n) { // 1 → 001, SWSH012 → 012, TG01 → TG1
    let m = /^(?:(?:SWSH|SM|BW|XY|HGSS)0*)?(\d+)$/.exec(n); if (m) return m[1].padStart(3, '0');
    m = /^([A-Z]+)0*(\d+)$/.exec(n); return m ? m[1] + m[2] : n;
  }
  function adresse(id, lang, stufe, hi) { // Adresse einer Quelle oder ''
    let [set, nr] = teile(id); if (set === 'pl3' && /^AR\d$/.test(nr)) set = 'pl4'; // Arceus AR1–AR9 stehen in TCGdex doppelt
    const S = SETS[set]; if (!S || !nr || ((stufe === 2 || stufe === 3) && RUECKSEITE.test(id))) return '';
    let n = /^\d+$/.test(nr) ? String(parseInt(nr, 10)) : S.serie === 'ecard' ? nr.replace(/^H0+/, 'H') : nr;
    if (S.liste) { n = S.liste[parseInt(nr.replace(/^\D+/, ''), 10) - 1]; if (!n) return ''; }
    const lim = l => S.l && LIM_LANG[l] ? LIM + S.l + '/' + S.l + '_' + limNr(nr) + '_R_' + LIM_LANG[l] + '_LG.png' : '';
    switch (stufe) {
      case 0: return lang === 'en' ? '' : lim(lang);
      case 1: return lang === 'en' ? '' : TCG + 'en/' + S.serie + '/' + set + '/' + nr + (hi ? '/high.webp' : '/low.webp');
      case 2: return NUR_SCRYDEX.test(S.p) ? '' : 'https://images.pokemontcg.io/' + S.p + '/' + n + (hi ? '_hires' : '') + '.png';
      case 3: return 'https://images.scrydex.com/pokemon/' + S.p + '-' + n + (hi ? '/large' : '/small');
      case 4: return lim('en');
    }
    return '';
  }
  const kaputt = new Set(); // in dieser Sitzung schon fehlgeschlagen
  function ab(id, lang, stufe, hi) { // erste mögliche Adresse ab dieser Stufe
    for (let s = stufe; s < STUFEN; s++) { const u = adresse(id, lang, s, hi); if (u && !kaputt.has(u)) return u + '#' + encodeURIComponent(id) + ',' + lang + ',' + s + (hi ? '/high.webp' : '/low.webp'); }
    return '';
  }
  function lesen(url) { // Adresse → {id, lang, s, hi} oder null
    url = String(url || ''); const hi = /\/high\.webp$/.test(url);
    const f = /#([^,#]+),(\w+),(\d)/.exec(url); if (f) return { id: decodeURIComponent(f[1]), lang: f[2], s: +f[3], hi };
    const t = /^https:\/\/assets\.tcgdex\.net\/([\w-]+)\/[^/]+\/([^/]+)\/([^/]+)\/(?:low|high)\.webp/.exec(url);
    return t ? { id: decodeURIComponent(t[2]) + '-' + decodeURIComponent(t[3]), lang: t[1], s: -1, hi } : null;
  }
  // Erste Ersatzadresse ohne „/low.webp“ (wie das Feld image bei TCGdex), '' = keine Quelle bekannt
  const basis = (id, lang) => ab(id, lang, 0, false).replace(/\/low\.webp$/, '');
  function weiter(url) { // nächste Quelle nach einem Fehler, '' = keine mehr
    const x = lesen(url); if (!x) return '';
    kaputt.add(String(url).replace(/#.*$/, ''));
    if (x.s < 0 && x.hi) { const k = String(url).replace(/\/high\.webp$/, '/low.webp'); if (!kaputt.has(k)) return k; } // großes Bild fehlt: kleines derselben Karte
    return ab(x.id, x.lang, x.s + 1, x.hi);
  }
  function gross(url) { // große Fassung desselben Bilds
    url = String(url || ''); const x = lesen(url); if (!x || x.s < 0) return url.replace(/\/low\.webp$/, '/high.webp');
    return ab(x.id, x.lang, x.s, true) || url;
  }
  const leer = url => { const x = lesen(url); return !!x && x.s >= 0 && (x.s === 2 || x.s === 3) && (RUECKSEITE.test(x.id) || (/^pl3-AR/.test(x.id) && /pl3[-/]AR/.test(url.replace(/#.*$/, '')))); }; // früher gespeicherte Adresse einer Rückseite
  const englisch = url => { const x = lesen(url); return !!x && (x.s >= 1 || (x.s < 0 && x.lang === 'en')); };
  // Lädt das Bild? 1 = ja, -1 = nein, 0 = offline oder keine Antwort
  function laedt(url) {
    return new Promise(res => {
      const im = new Image(), t = setTimeout(() => { im.src = ''; res(0); }, 15000);
      im.onload = () => { clearTimeout(t); res(im.naturalWidth > 0 ? 1 : -1); };
      im.onerror = () => { clearTimeout(t); res(navigator.onLine === false ? 0 : -1); };
      im.src = url;
    });
  }
  async function finden(url) { // probiert alle Quellen: {ok: 1|-1|0, url}
    for (let i = 0; url && i <= STUFEN; i++) { const ok = leer(url) ? -1 : await laedt(url); if (ok >= 0) return { ok, url }; url = weiter(url); }
    return { ok: -1, url: '' };
  }
  // Jedes Kartenbild der Seite, das nicht lädt, springt von selbst zur nächsten Quelle
  if (typeof document !== 'undefined') document.addEventListener('error', e => {
    const im = e.target; if (!im || im.tagName !== 'IMG' || navigator.onLine === false) return;
    const u = weiter(im.getAttribute('src')); if (!u) return; // keine Quelle mehr: übliche Behandlung
    e.stopImmediatePropagation(); im.src = u;
  }, true);
  const api = { leer, basis, weiter, gross, finden, englisch, adresse, lesen, SETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Bilder = api;
})(typeof self !== 'undefined' ? self : this);
