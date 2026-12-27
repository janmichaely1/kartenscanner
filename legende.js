/* Pokémon-LEGENDE: jede Karte ist nur eine Hälfte (HeartGold & SoulSilver, 30 Jahre). Besitzt man in Cardlocke beide, verschmelzen sie zu einer Karte (Wunsch des Nutzers, 27.12.2026).
   Kennung der fertigen Karte: obere Hälfte + „L“, z. B. hgss4-99L. Sie hat zwei feste Typen (type, type2).
   Ihr Bild gibt es nirgends fertig: Die Adresse legende/<Sprache>/<Kennung>/low.webp (oder high.webp) malt der Service Worker aus beiden Hälften. Fehlt er noch, springt die Seite selbst ein. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, B = () => root.Bilder;
  // Obere Hälfte: [untere Hälfte, Typ 1, Typ 2, Pokémon zu Typ 1, Pokémon zu Typ 2] (Namen für die passenden Attacken).
  // Ho-Oh und Lugia haben auf der Karte nur einen Typ, der zweite kommt aus den Spielen: Flug (auf Karten Farblos) und Psycho
  const PAARE = {
    'hgss1-111': ['hgss1-112', 'Fire', 'Colorless', 'Ho-Oh', 'Ho-Oh'],
    'hgss1-113': ['hgss1-114', 'Water', 'Psychic', 'Lugia', 'Lugia'],
    'hgss2-90': ['hgss2-91', 'Fire', 'Lightning', 'Entei', 'Raikou'],
    'hgss2-92': ['hgss2-93', 'Lightning', 'Water', 'Raikou', 'Suicune'],
    'hgss2-94': ['hgss2-95', 'Water', 'Fire', 'Suicune', 'Entei'],
    'hgss3-87': ['hgss3-88', 'Water', 'Fighting', 'Kyogre', 'Groudon'],
    'hgss3-89': ['hgss3-90', 'Colorless', 'Psychic', 'Rayquaza', 'Deoxys'],
    'hgss4-99': ['hgss4-100', 'Darkness', 'Psychic', 'Darkrai', 'Cresselia'],
    'hgss4-101': ['hgss4-102', 'Water', 'Metal', 'Palkia', 'Dialga'],
    '30th-c-019': ['30th-c-020', 'Darkness', 'Psychic', 'Darkrai', 'Cresselia']
  };
  const OBEN = {}; for (const o in PAARE) OBEN[PAARE[o][0]] = o;
  // Darkrai & Cresselia gibt es zweimal mit demselben Bild: Die Hälften passen auch über Kreuz
  const GLEICH = { 'hgss4-100': '30th-c-020', '30th-c-020': 'hgss4-100' };
  const oben = id => String(id || '').endsWith('L') && PAARE[id.slice(0, -1)] ? id.slice(0, -1) : '';
  const ist = id => !!oben(id);
  const hälfte = id => PAARE[id] ? 'oben' : OBEN[id] ? 'unten' : '';
  const teile = id => { const o = oben(id); return o ? [o, PAARE[o][0]] : []; };
  const passt = (o, u) => !!PAARE[o] && (PAARE[o][0] === u || (!!GLEICH[u] && PAARE[o][0] === GLEICH[u])); // o obere, u untere Hälfte
  const partner = (a, b) => passt(a, b) || passt(b, a);
  // Erstes Paar in einer Liste von Karten-IDs: [oben, unten] oder null
  const paar = ids => { for (const o of ids) for (const u of ids) if (passt(o, u)) return [o, u]; return null; };
  // Gehört die Karte zu dem, was man schon hat? Eine Hälfte zählt zur fertigen Karte
  const gleich = (hat, id) => hat === id || teile(hat).includes(id) || teile(hat).some(x => GLEICH[x] === id);
  // Kartenwerte der fertigen Karte aus den Werten der Hälften. img: Adresse des Bilds
  function karte(o, u, img) {
    const P = PAARE[o.id], b = (u.dmg || 0) > (o.dmg || 0) || !(o.weak || []).length ? u : o; // eine Hälfte ist im Datensatz manchmal unvollständig
    return { ...o, ...Object.fromEntries(['dmg', 'atk', 'atkEn', 'retreat', 'resist'].filter(k => b[k] != null).map(k => [k, b[k]])), hp: Math.max(o.hp || 0, u.hp || 0), weak: [...new Set([...(o.weak || []), ...(u.weak || [])])],
      id: o.id + 'L', img, type: P[1], type2: P[2], art: [P[3], P[4]], legende: [o.img, u.img], noPool: true };
  }

  // ---- Bild ----
  const RE = /\/legende\/(\w+)\/([^/]+L)\/(low|high)\.webp(?:[?#].*)?$/;
  const lesen = url => { const m = RE.exec(String(url || '')), id = m && decodeURIComponent(m[2]); return m && ist(id) ? { lang: m[1], id, hi: m[3] === 'high' } : null; };
  const adresse = (id, lang, basis) => new URL('legende/' + lang + '/' + id + '/low.webp', basis || root.document.baseURI).href;
  function quellen(id, lang, hi) { // Adressen einer Hälfte, beste zuerst
    const i = id.lastIndexOf('-'), set = id.slice(0, i), S = B().SETS[set], L = ['https://assets.tcgdex.net/' + lang + '/' + S.serie + '/' + set + '/' + id.slice(i + 1) + (hi ? '/high.webp' : '/low.webp')];
    for (let s = 0; s < 5; s++) { const u = B().adresse(id, lang, s, hi); if (u) L.push(u); }
    return L;
  }
  async function lade(id, lang, hi) {
    for (const u of quellen(id, lang, hi)) try { const r = await fetch(u, { mode: 'cors', credentials: 'omit' }); if (r.ok) return await createImageBitmap(await r.blob()); } catch (e) { }
    throw new Error('Kein Bild für ' + id);
  }
  // Die Karten sind quer gescannt: aufrecht drehen, ohne Rand aneinanderlegen und auf das Maß einer Karte bringen. Der äußere Rand beider Hälften wird so zu einem gemeinsamen
  async function malen(id, lang, hi) {
    const im = await Promise.all(teile(id).map(x => lade(x, lang, hi))), W = hi ? 825 : 337, H = Math.round(W * 88 / 63), h = Math.ceil(H / 2);
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(root.document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    im.forEach((b, n) => {
      const y = n ? H - h : 0, quer = b.width > b.height, l = quer ? b.height : b.width, naht = Math.max(1, Math.round(l * 0.006)); // naht: Schnittkante des Scans
      g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); if (!quer) { g.translate(W, y); g.rotate(Math.PI / 2); }
      for (const s of [Math.round(l * 0.07), naht]) { // erst etwas weiter innen: füllt die runden Ecken an der Naht, sonst blieben dort Kerben
        if (quer) g.drawImage(b, 0, n ? s : 0, b.width, b.height - s, 0, y, W, h);
        else g.drawImage(b, n ? s : 0, 0, b.width - s, b.height, 0, 0, h, W);
      }
      g.restore(); if (b.close) b.close();
    });
    return cv.convertToBlob ? cv.convertToBlob({ type: 'image/webp', quality: 0.9 }) : new Promise(ok => cv.toBlob(ok, 'image/webp', 0.9));
  }
  // Service Worker: Antwort auf eine Bildadresse, einmal gemalt bleibt sie im Zwischenspeicher
  async function antwort(req, name) {
    const c = await caches.open(name), da = await c.match(req.url); if (da) return da;
    const x = lesen(req.url); if (!x) return new Response('', { status: 404 });
    try { const r = new Response(await malen(x.id, x.lang, x.hi), { headers: { 'Content-Type': 'image/webp' } }); await c.put(req.url, r.clone()); return r; } catch (e) { return new Response('', { status: 404 }); }
  }
  // Seite: dasselbe ohne Service Worker. Geht auch das nicht, wenigstens die obere Hälfte
  const fertig = new Map();
  function ersatz(url) {
    const x = lesen(url); if (!x) return Promise.resolve('');
    if (!fertig.has(url)) fertig.set(url, malen(x.id, x.lang, x.hi).then(b => URL.createObjectURL(b)).catch(() => { fertig.delete(url); return quellen(teile(x.id)[0], x.lang, x.hi)[0]; }));
    return fertig.get(url);
  }
  if (root.document) root.document.addEventListener('error', e => {
    const im = e.target; if (!im || im.tagName !== 'IMG' || !lesen(im.getAttribute('src'))) return;
    e.stopImmediatePropagation(); const u = im.getAttribute('src'); ersatz(u).then(n => { if (n && im.getAttribute('src') === u) im.src = n; });
  }, true);

  const api = { PAARE, ist, hälfte, teile, passt, partner, paar, gleich, karte, lesen, adresse, antwort, ersatz, malen };
  if (node) module.exports = api; else root.Legende = api;
})(typeof self !== 'undefined' ? self : this);
