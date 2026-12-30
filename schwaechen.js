// Schwächen und Resistenzen, die im Kartendatensatz (TCGdex) fehlen (Stand 30.12.2026): ganze Sets wie Verlorener Ursprung, Schwarze Blitze und Weiße Flammen, dazu Promos und McDonald's.
// Abgeglichen mit den gedruckten Karten (Limitless TCG bzw. dieselbe Karte in einem anderen Set). Karten, die gedruckt keine Schwäche haben (z. B. neuere Drachen), stehen absichtlich nicht hier.
// Es wird nur ergänzt, wo der Datensatz gar nichts kennt. Trägt TCGdex die Werte nach, gelten dessen Werte.
(function (root) {
  const TYP = { G: 'Grass', R: 'Fire', W: 'Water', L: 'Lightning', P: 'Psychic', F: 'Fighting', D: 'Darkness', M: 'Metal', Y: 'Fairy', N: 'Dragon', C: 'Colorless' };
  // Set → 'Schwäche/Resistenz': Kartennummern (ohne führende Nullen und ohne „TG“)
  const FEHLT = {
    '2011bw': { 'R/W': '1-2', W: '3', L: '4-5', F: '6 12', P: '7', 'W/L': '8', 'F/P': '9', 'R/P': '10', 'L/F': '11' },
    '2015xy': { R: '1-2', W: '3', G: '4-5 8', 'F/M': '6-7', P: '9', 'M/D': '10', F: '11-12' },
    '2016xy': { W: '1-3', L: '4', G: '5', 'F/M': '6', 'F/P': '7', 'M/D': '8-10', F: '11-12' },
    '2017sm': { R: '1-2', W: '3', G: '4', 'F/M': '5', P: '6-7', 'F/P': '8', 'R/P': '9', 'M/D': '10', 'L/F': '11', F: '12' },
    '30th-c': { FP: '19' },
    'fut2020': { F: '2', R: '3', W: '4', L: '5' },
    'sv10.5b': { R: '1-11 87-96 156 164', W: '12-16 97-100 171', L: '17-24 101-108', M: '25-28 109-111 157 165', F: '29-34 54-56 74-76 112-115 132-134 151-153 158 166 172', 'D/F': '35-44 116-123 159 167', G: '45-46 51-53 57-59 124 129-131 135-137 160 168', P: '47-50 125-128', 'R/G': '60-67 138-144 161 169', 'L/F': '71-73 77-78 148-150 154-155' },
    'sv10.5w': { R: '1-10 87-95 157 165', W: '11-20 96-104 158 166 172-173', L: '21-24 30 105-108 159 167', 'L/F': '25-26 36-38 63-64 78 109-110 119-121 144-145', M: '27-29 111-113', F: '31-35 59-60 72-77 114-118 140-141 152-156 162 170', 'D/F': '39-45 122-126 160 168', G: '46-48 50-51 54-58 61-62 65-67 127-129 131-132 135-139 142-143 146-147 161 169', P: '49 52-53 130 133-134', 'R/G': '68-70 148-150' },
    'svp': { R: '166 170', W: '167 181', L: '168 178', F: '169 173-174 177 184 190 194', M: '171-172 179 183 195', 'R/G': '180 193 198 207', 'L/F': '182 185 187', G: '186 188-189 206', P: '197' },
    'swsh11': { R: '1-20 172', W: '21-29 173', L: '30-41 44-45 50', M: '42-43 48-49 51 62-63 69 71 79 82 174 178 197', 'L/F': '46-47 114-115 137 188', F: '52-61 112-113 116 118-119 123 138-151 175-177 182 198 200 203 213', 'D/F': '64-68 70 72-78 80-81', G: '83-84 89-96 101-102 105-109 111 117 120-122 179-180 199', P: '85-88 97-100 103-104 110 181', 'R/G': '124-129 183-184' },
    'swsh11tg': { R: '1-2 12-13', W: '3-4 14-15', F: '5 10-11 16-17 20-22 29', 'D/F': '6-7 30', G: '8-9', M: '18', P: '19' },
    'tk-hs-g': { 'L/F': '20' }
  };
  const KARTE = new Map();
  for (const s in FEHLT) for (const k in FEHLT[s]) {
    const [weak, resist = []] = k.split('/').map(x => [...x].map(z => TYP[z]));
    for (const e of FEHLT[s][k].split(' ')) { const [a, b = a] = e.split('-').map(Number); for (let i = a; i <= b; i++) KARTE.set(s + '-' + i, { weak, resist }); }
  }
  // Eintrag zu einer Karte (Pool-Datensatz, Kämpfer oder Karten-ID), sonst undefined. Kämpfer in Cardlocke heißen „p0:swsh11-001“
  const von = c => {
    const id = String((c && typeof c === 'object' ? c.cid || c.id : c) || '').replace(/^.*:/, ''), i = id.lastIndexOf('-');
    return i < 1 ? undefined : KARTE.get(id.slice(0, i) + '-' + parseInt(id.slice(i + 1).replace(/^\D+/, ''), 10));
  };
  // Fehlende Werte in einer Karte ergänzen (ändert c)
  const fix = c => {
    if (!c || c.weak?.length) return c;
    const e = von(c); if (e) { c.weak = [...e.weak]; if (!c.resist?.length) c.resist = [...e.resist]; }
    return c;
  };
  const api = { von, fix, FEHLT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Schwaechen = api;
})(typeof self !== 'undefined' ? self : this);
