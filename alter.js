// Altersbonus: je Jahr seit dem Erscheinen des Sets +1 % KP und Schaden, direkt auf die Werte der Karte (battle.js: effHp, effDmg).
// Gezählt wird nach Kalenderjahr (2026: Set von 2000 = +26 %), an Neujahr steigt also alles um 1 %.
// Karten vor 2010 bekommen vorher noch feste Punkte auf KP und Schaden (plus), der Prozentbonus rechnet darauf. Im Spiel steht das absichtlich nirgends (v698, Wunsch des Nutzers).
(function (root) {
  // Erscheinungsjahr → Set-IDs (TCGdex, releaseDate). Promos zählen ab dem Start ihrer Reihe. Neue Sets hier nachtragen, ohne Eintrag gibt es keinen Bonus.
  const JAHRE = {
    1999: 'base1 base2 basep wp base3',
    2000: 'miscp jumbo base4 base5 gym1 gym2 neo1',
    2001: 'neo2 si1 neo3',
    2002: 'neo4 lc sp ecard1 bog',
    2003: 'ecard2 ecard3 ex1 ex2 np ex3',
    2004: 'ex4 ex5 ex5.5 tk-ex-latia tk-ex-latio ex6 pop1 ex7',
    2005: 'ex8 ex9 pop2 ex10 exu ex11',
    2006: 'ex12 tk-ex-m tk-ex-p pop3 ex13 pop4 ex14 ex15',
    2007: 'ex16 pop5 dp1 dpp dp2 pop6 tk-dp-l tk-dp-m dp3',
    2008: 'dp4 pop7 dp5 dp6 pop8 dp7',
    2009: 'pl1 pop9 pl2 pl3 pl4 ru1',
    2010: 'hgss1 hgssp tk-hs-g tk-hs-r hgss2 hgss3 hgss4',
    2011: 'col1 bw1 bwp 2011bw bw2 tk-bw-e tk-bw-z bw3',
    2012: 'bw4 bw5 2012bw bw6 dv1 bw7',
    2013: 'bw8 bw9 bw10 xyp 2013bw bw11 rc xy0',
    2014: 'xy1 xya tk-xy-n tk-xy-sy xy2 2014xy xy3 tk-xy-b tk-xy-w xy4',
    2015: 'xy5 dc1 tk-xy-latia tk-xy-latio xy6 xy7 xy8 2015xy',
    2016: 'xy9 g1 tk-xy-p tk-xy-su xy10 xy11 2016xy xy12',
    2017: 'sm1 smp tk-sm-l tk-sm-r sm2 2017sm sm3 sm3.5 sm4',
    2018: 'sm5 sm6 2018sm-fr sm7 sm7.5 2018sm sm8',
    2019: 'sm9 det1 sm10 sm11 sm115 sma 2019sm 2019sm-fr sm12 swshp',
    2020: 'swsh1 swsh2 swsh3 fut2020 swsh3.5 swsh4',
    2021: '2021swsh swsh4.5 swsh4.5sv swsh5 swsh6 swsh7 cel25 cel25cc swsh8',
    2022: 'swsh9 swsh9tg swsh10 swsh10tg swsh10.5 2022swsh swsh11 swsh11tg swsh12 swsh12tg',
    2023: 'swsh12.5 swsh12.5gg sv01 sve svp sv02 2023sv sv03 sv03.5 mfb sv04',
    2024: 'sv04.5 sv05 sv06 sv06.5 sv07 A1 P-A sv08 2024sv A1a',
    2025: 'sv08.5 A2 A2a A2b sv09 A3 A3a sv10 A3b sv10.5b sv10.5w A4 A4a mee me01 mep B1 me02 B1a',
    2026: 'B2 me02.5 B2a me03 me04 me05 30th 30th-c me06'
  };
  // Classic Collection (Celebrations und 30 Jahre): Kartennummer → Jahr des Originals, nicht des Nachdrucks
  const ORIGINAL = {
    'cel25cc': '1:1999 2:1999 3:1999 5:2000 7:2000 8:1999 9:2000 10:2001 11:2004 13:2006 14:2006 15:2007 16:2008 17:2009 18:2009 19:2010 20:2011 21:2011 22:2012 23:2014 24:2015 25:2017',
    '30th-c': '1:1999 2:2003 3:2004 4:2013 6:2004 7:2000 8:2019 9:2016 10:2008 11:2009 12:2020 13:2017 14:1999 15:2000 16:2012 17:2017 18:2010 19:2010 20:2010 22:2008 23:2015 24:2002 25:2005 26:2021 27:2022 28:2020 29:2003 30:2023'
  };
  const PRO_JAHR = 0.01, SET = new Map(), KARTE = new Map();
  for (const j in JAHRE) for (const s of JAHRE[j].split(' ')) SET.set(s, +j);
  for (const s in ORIGINAL) for (const e of ORIGINAL[s].split(' ')) { const [n, j] = e.split(':'); KARTE.set(s + '-' + n, +j); }
  // Erscheinungsjahr einer Karte (Pool-Datensatz, Kämpfer oder Karten-ID), 0 = unbekannt. Kämpfer in Cardlocke heißen „p0:base1-4“
  const jahr = c => {
    const id = String((c && typeof c === 'object' ? c.cid || c.id : c) || '').replace(/^.*:/, ''), i = id.lastIndexOf('-'); if (i < 1) return 0;
    const set = id.slice(0, i); return (ORIGINAL[set] && KARTE.get(set + '-' + parseInt(id.slice(i + 1).replace(/^\D+/, ''), 10))) || SET.get(set) || 0;
  };
  const api = {
    heute: new Date().getFullYear(), jahr, JAHRE, ORIGINAL,
    alter: c => { const j = jahr(c); return j ? Math.max(0, api.heute - j) : 0; },
    plus: c => { const j = jahr(c); return !j || j >= 2010 ? 0 : j >= 2005 ? 5 : 10; }, // 2005 bis 2009: +5, 1999 bis 2004: +10
    mul: c => 1 + PRO_JAHR * api.alter(c)
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Alter = api;
})(typeof self !== 'undefined' ? self : this);
