// Reine Erkennungs-Hilfen (ohne DOM), damit sie sich testen lassen.
(function (root) {
  const DIGIT_MAP = { O: '0', o: '0', D: '0', Q: '0', I: '1', l: '1', '|': '1', i: '1', '!': '1', S: '5', s: '5', B: '8', Z: '2', z: '2', G: '6', T: '7' };
  const D = '0-9OoDQIl|i!SsBZzGT';

  function fixDigits(s) {
    return s.split('').map(c => DIGIT_MAP[c] || c).join('');
  }

  // Sucht "054/165" o. ä. im erkannten Text. Gibt {num, total} oder null.
  function parseNumber(text) {
    if (!text) return null;
    const re = new RegExp('([' + D + ']{1,3})\\s*[\\/\\\\⁄]\\s*([' + D + ']{2,3})', 'g');
    let m, best = null;
    while ((m = re.exec(text))) {
      const a = fixDigits(m[1]), b = fixDigits(m[2]);
      if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) continue;
      const num = parseInt(a, 10), total = parseInt(b, 10);
      if (num < 1 || total < 10 || total > 400 || num > total + 150) continue;
      const score = m[1].replace(/\D/g, '').length + m[2].replace(/\D/g, '').length; // echte Ziffern bevorzugen
      if (!best || score > best.score) best = { num, total, score };
    }
    return best ? { num: best.num, total: best.total } : null;
  }

  const STOP = new Set(['basis', 'basic', 'phase', 'stage', 'stufe', 'entwickelt', 'evolves', 'from', 'aus', 'kp', 'hp', 'pokemon', 'pokémon', 'trainer', 'item', 'supporter', 'unterstützer', 'unterstutzer', 'stadion', 'stadium', 'energie', 'energy', 'tera', 'ex']);

  function norm(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Den wahrscheinlichen Kartennamen aus dem oberen Bildstreifen ziehen.
  function cleanName(text) {
    const lines = (text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    let best = '';
    for (const l of lines) {
      const words = norm(l).split(' ').filter(w => w.length > 1 && !/\d/.test(w) && !STOP.has(w));
      const cand = words.join(' ');
      if (cand.length > best.length) best = cand;
    }
    return best;
  }

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array(n + 1);
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      [prev, cur] = [cur, prev];
    }
    return prev[n];
  }

  // Ähnlichkeit 0..1 zwischen Kartenname und erkanntem Text (Text darf mehr enthalten).
  function nameScore(cardName, ocr) {
    const c = norm(cardName).replace(/\b(ex|gx|v|vmax|vstar|vunion|break|lv x|prime|star)\b/g, '').replace(/\s+/g, ' ').trim();
    const o = norm(ocr);
    if (!c || !o) return 0;
    if (o.includes(c)) return 1;
    let best = 0;
    const L = c.length;
    for (let len = Math.max(1, L - 2); len <= L + 2; len++) {
      for (let i = 0; i + len <= o.length; i++) {
        const sub = o.slice(i, i + len);
        const s = 1 - lev(c, sub) / Math.max(c.length, sub.length);
        if (s > best) best = s;
      }
    }
    if (o.length < L - 2) best = Math.max(best, 1 - lev(c, o) / Math.max(c.length, o.length));
    return best;
  }

  // Aus Kandidaten [{id,name,setTotal}] die passende Karte wählen.
  // Gibt {pick, sure, ranked}
  function choose(cands, total, ocrName) {
    const withTotal = cands.filter(c => c.setTotal === total);
    const pool = withTotal.length ? withTotal : cands;
    const ranked = pool.map(c => ({ ...c, score: ocrName ? nameScore(c.name, ocrName) : 0 }))
      .sort((a, b) => b.score - a.score);
    if (!ranked.length) return { pick: null, sure: false, ranked };
    const top = ranked[0], second = ranked[1];
    const margin = second ? top.score - second.score : 1;
    let sure = false;
    if (withTotal.length) {
      if (top.score >= 0.75 && margin >= 0.1) sure = true;
      else if (withTotal.length === 1 && top.score >= 0.45) sure = true;
    } else if (top.score >= 0.9 && margin >= 0.2) {
      sure = false; // ohne passende Gesamtzahl nie ganz sicher
    }
    return { pick: top, sure, ranked: ranked.slice(0, 6) };
  }

  // Name für die Pokémon-Ansicht (ohne ex/V/…-Zusätze)
  function speciesName(name) {
    return (name || '').replace(/[\s-]+(ex|EX|GX|V|VMAX|VSTAR|V-UNION|BREAK|LV\.X)\b.*$/, '').trim() || name;
  }

  const api = { parseNumber, cleanName, nameScore, choose, speciesName, norm, lev };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Recog = api;
})(typeof self !== 'undefined' ? self : this);
