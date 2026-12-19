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

  // Alle brauchbaren Wörter (für unscharfen Abgleich mit Kartennamen)
  function cleanAll(text) {
    const words = norm(text).split(' ').filter(w => w.length > 2 && !/\d/.test(w) && !STOP.has(w));
    return [...new Set(words)].join(' ');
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

  // Alle plausiblen Lesarten {num,total} aus einem Nummern-Text, auch wenn der
  // Schrägstrich als 7, 1, ( o. ä. gelesen wurde ("467128" -> 46/128, ...).
  function numberHyps(text) {
    const out = [], seen = new Set();
    const add = (n, t) => {
      if (!(n >= 1 && t >= 10 && t <= 400 && n <= t + 150)) return;
      const k = n + '/' + t; if (!seen.has(k)) { seen.add(k); out.push({ num: n, total: t }); }
    };
    const strict = parseNumber(text); if (strict) add(strict.num, strict.total);
    const joined = (text || '').replace(/(\d)\s+(?=\d)/g, '$1');
    const tokens = (text + ' ' + joined).split(/\s+/).map(t => fixDigits(t).replace(/[^0-9\/]/g, '')).filter(t => t.length >= 3);
    for (const tok of tokens) {
      if (tok.includes('/')) { const [a, b] = tok.split('/'); if (a && b) add(+a.slice(-3), +b.slice(0, 3)); continue; }
      // ein Zeichen war vermutlich der Schrägstrich
      for (let i = 1; i < tok.length - 1; i++) {
        if (!'71'.includes(tok[i])) continue;
        const a = tok.slice(0, i), b = tok.slice(i + 1);
        if (b.length >= 2 && b.length <= 3 && a.length <= 3) add(+a, +b);
        if (b.length >= 2 && b.length <= 3 && a.length === 2) add(+('1' + a), +b); // führende 1 verloren
      }
      // Schrägstrich ganz verloren: 3+3 oder 2+3 Ziffern
      if (tok.length === 6) add(+tok.slice(0, 3), +tok.slice(3));
      if (tok.length === 5) add(+tok.slice(0, 2), +tok.slice(2));
    }
    return out;
  }

  // Bei bekanntem Set: einzelne Zahlen (1–3 Ziffern) als Kartennummer nehmen
  function looseNums(text, setTotal) {
    const out = [], seen = new Set();
    for (const g of fixDigits(text || '').split(/[^0-9]+/)) {
      if (!g || g.length > 3) continue;
      const n = parseInt(g, 10);
      if (n >= 1 && n <= setTotal + 150 && !seen.has(n)) { seen.add(n); out.push({ num: n, total: setTotal, loose: true }); }
    }
    return out;
  }

  // Kandidat bewerten: Name zählt am meisten, Gesamtzahl und Nummer helfen bei der Druckversion.
  function scoreCand(c, ocrName, hyps) {
    const ns = ocrName ? nameScore(c.name, ocrName) : 0;
    const local = parseInt(String(c.localId).replace(/^\D+/, ''), 10);
    let tot = 0, num = 0;
    for (const h of hyps || []) {
      if (c.setTotal === h.total) tot = 1;
      if (local === h.num) num = Math.max(num, c.setTotal === h.total ? 1 : 0.6);
    }
    return { ns, tot, num, score: ns * 0.6 + tot * 0.2 + num * 0.3 };
  }

  function choose2(cands, ocrName, hyps, setMode) {
    const ranked = cands.map(c => ({ ...c, ...scoreCand(c, ocrName, hyps) })).sort((a, b) => b.score - a.score);
    if (!ranked.length) return { pick: null, sure: false, ranked };
    const top = ranked[0], second = ranked[1];
    const margin = second ? top.score - second.score : 1;
    const sure = (top.ns >= 0.7 && top.num === 1 && margin >= 0.08) ||
      (top.ns >= 0.7 && top.tot === 1 && top.num >= 0.6 && margin >= 0.15) ||
      (!ocrName && top.num === 1 && margin >= 0.3) ||
      (setMode && top.ns >= 0.7 && (top.num === 1 || ranked.filter(c => c.name === top.name).length === 1) && margin >= 0.05) ||
      (setMode && top.num === 1 && top.ns >= 0.5 && !(hyps || []).every(h => h.loose) );
    return { pick: top, sure, ranked: ranked.slice(0, 8) };
  }

  // Suchwörter für die Datenbank aus dem gelesenen Namen (robust gegen falschen ersten Buchstaben)
  function nameQueries(ocrName) {
    const w = norm(ocrName).split(' ').filter(x => x.length >= 4).sort((a, b) => b.length - a.length)[0];
    if (!w) return [];
    const q = [w.slice(0, 4)];
    if (w.length >= 5) q.push(w.slice(1, 5));
    if (w.length >= 7) q.push(w.slice(-4));
    return [...new Set(q)];
  }

  // Schwarz-Weiß-Bild (bin[i]=1 für Schrift) aufräumen: nur die Zeile mit der größten Schrift behalten.
  // Gibt {bin, box:{x0,y0,x1,y1}, h} oder null. Entfernt Bildflächen, Linien und Krümel.
  function nameLine(bin, w, h, opt) {
    const minH = opt?.minH ?? 0.12, maxH = opt?.maxH ?? 0.7, gap = opt?.gap ?? 1.2;
    const lab = new Int32Array(w * h), comps = [];
    const stack = new Int32Array(w * h);
    for (let s = 0; s < w * h; s++) {
      if (!bin[s] || lab[s]) continue;
      const id = comps.length + 1;
      let sp = 0, n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
      stack[sp++] = s; lab[s] = id;
      while (sp) {
        const p = stack[--sp], x = p % w, y = (p - x) / w; n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && bin[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
        if (x < w - 1 && bin[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
        if (y > 0 && bin[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
        if (y < h - 1 && bin[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
      }
      comps.push({ id, n, x0, y0, x1, y1, cw: x1 - x0 + 1, ch: y1 - y0 + 1 });
    }
    // Buchstabenähnlich: nicht zu groß, nicht zu flach, nicht zu dünn besetzt, nicht am Rand links/rechts
    const letters = comps.filter(c => c.ch >= h * minH && c.ch <= h * maxH && c.cw <= c.ch * 2.2 && c.n >= 0.12 * c.cw * c.ch && c.n <= 0.9 * c.cw * c.ch && c.x0 > 0 && c.x1 < w - 1);
    let best = null;
    for (const s of letters) {
      const cy = (s.y0 + s.y1) / 2;
      // Gleiche Zeile: Mitte ähnlich, Höhe ähnlich (Unterlängen erlaubt)
      const row = letters.filter(c => Math.abs((c.y0 + c.y1) / 2 - cy) < s.ch * 0.45 && c.ch >= s.ch * 0.55 && c.ch <= s.ch * 1.8);
      if (row.length < 3) continue;
      // Zusammenhängende Kette um s (Lücken bis 1,2 Buchstabenhöhen)
      row.sort((a, b) => a.x0 - b.x0);
      const i = row.indexOf(s); let lo = i, hi = i;
      while (lo > 0 && row[lo].x0 - row[lo - 1].x1 < s.ch * gap) lo--;
      while (hi < row.length - 1 && row[hi + 1].x0 - row[hi].x1 < s.ch * gap) hi++;
      const chain = row.slice(lo, hi + 1);
      if (chain.length < 3) continue;
      const med = chain.map(c => c.ch).sort((a, b) => a - b)[chain.length >> 1];
      const score = chain.length * med; // viele, große Buchstaben = Kartenname
      if (!best || score > best.score) best = { score, chain, med };
    }
    if (!best) return null;
    const ids = new Set(best.chain.map(c => c.id));
    let x0 = Math.min(...best.chain.map(c => c.x0)), x1 = Math.max(...best.chain.map(c => c.x1));
    let y0 = Math.min(...best.chain.map(c => c.y0)), y1 = Math.max(...best.chain.map(c => c.y1));
    // Kleine Teile in der Zeile dazunehmen (i-Punkte, Umlaute, Bindestriche)
    for (const c of comps) if (!ids.has(c.id) && c.x0 >= x0 - best.med && c.x1 <= x1 + best.med && c.y0 >= y0 - best.med * 0.5 && c.y1 <= y1 + best.med * 0.3 && c.ch < best.med * 1.3) ids.add(c.id);
    const out = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) if (lab[p] && ids.has(lab[p])) out[p] = 1;
    return { bin: out, box: { x0, y0, x1, y1 }, h: best.med };
  }

  // Nur schriftähnliche Teile behalten (Bildflächen, Linien, Krümel weg). Für die Nummer auf Full-Art-Karten.
  function textOnly(bin, w, h) {
    const lab = new Int32Array(w * h), stack = new Int32Array(w * h), keep = [0];
    let id = 0;
    for (let s = 0; s < w * h; s++) {
      if (!bin[s] || lab[s]) continue;
      id++;
      let sp = 0, n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
      stack[sp++] = s; lab[s] = id;
      while (sp) {
        const p = stack[--sp], x = p % w, y = (p - x) / w; n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && bin[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
        if (x < w - 1 && bin[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
        if (y > 0 && bin[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
        if (y < h - 1 && bin[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
      }
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1, fill = n / (cw * ch);
      // Ziffern: 6–45 % der Höhe, nicht breiter als 1,6× Höhe (Schrägstrich ist schmal), weder Klecks noch Rahmen
      keep[id] = ch >= h * 0.06 && ch <= h * 0.45 && cw <= ch * 1.6 && fill >= 0.1 && fill <= 0.85 && n >= 12 && x0 > 0 && x1 < w - 1 && y0 > 0 && y1 < h - 1 ? 1 : 0;
    }
    const out = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) if (lab[p] && keep[lab[p]]) out[p] = 1;
    return out;
  }

  // Wie gut passen gelesene Ziffern zur Kartennummer des Kandidaten (0..1)? Teiltreffer zählen.
  function digitScore(c, texts) {
    const local = String(parseInt(String(c.localId).replace(/^\D+/, ''), 10));
    if (local === 'NaN') return 0;
    const full = c.setTotal ? local + '/' + c.setTotal : local;
    const padded = c.setTotal ? local.padStart(3, '0') + '/' + c.setTotal : '';
    const per = [];
    const sim = (t, o) => {
      if (!o || o.length < 2) return 0;
      let b = 0;
      for (let len = Math.max(2, t.length - 2); len <= t.length + 1; len++)
        for (let i = 0; i + len <= o.length; i++) {
          const sub = o.slice(i, i + len);
          b = Math.max(b, 1 - lev(t, sub) / Math.max(t.length, sub.length));
        }
      return b;
    };
    for (const raw of texts || []) {
      const o = fixDigits(String(raw)).replace(/[^0-9\/]/g, '');
      per.push(Math.max(sim(full, o), padded ? sim(padded, o) : 0, local.length >= 2 ? 0.9 * sim(local, o.split('/')[0]) : 0));
    }
    // Mittel der drei besten Lesungen: ein einzelner Zufallstreffer entscheidet nicht allein
    per.sort((a, b) => b - a);
    const top = per.slice(0, 3);
    while (top.length < Math.min(3, per.length)) top.push(0);
    return top.length ? top.reduce((a, b) => a + b, 0) / top.length : 0;
  }

  // Mehrere Karten mit gleichem Namen (z. B. normale Karte und Secret Rare): Nummer entscheidet.
  // fullArt: Bild wirkt wie Full Art → Karten über der Setgröße leicht bevorzugen.
  function resolveSameName(ranked, texts, fullArt) {
    if (!ranked.length) return null;
    const top = ranked[0];
    const same = ranked.filter(c => c.name === top.name && c.ns >= top.ns - 0.05);
    if (same.length < 2) return null;
    const sc = same.map(c => {
      const ds = digitScore(c, texts);
      const local = parseInt(String(c.localId).replace(/^\D+/, ''), 10);
      const secret = c.setTotal && local > c.setTotal ? 1 : 0;
      const exact = c.num === 1 ? 1 : 0; // Nummer und Setgröße direkt gelesen
      return { ...c, ds, secret, exact, score2: ds + 0.3 * exact + (fullArt ? 0.08 * secret : -0.04 * secret) };
    }).sort((a, b) => b.score2 - a.score2);
    const margin = sc[1] ? sc[0].score2 - sc[1].score2 : 1;
    const sure = (sc[0].ds >= 0.7 && margin >= 0.12) || (sc[0].exact && !sc.slice(1).some(c => c.exact) && sc[0].ds >= 0.5);
    return { pick: sc[0], sure, scored: sc };
  }

  const api = { textOnly, digitScore, resolveSameName, nameLine, parseNumber, numberHyps, looseNums, cleanName, cleanAll, nameScore, choose, choose2, scoreCand, nameQueries, speciesName, norm, lev };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Recog = api;
})(typeof self !== 'undefined' ? self : this);
