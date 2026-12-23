/* Bildausschnitt einer Karte: Im Kampf und im Team-Porträt ist nur ein Teil des Kartenbilds zu sehen. Hier steht, welcher.
   Grundregel: normale Karten = Bildfenster der Karte, Full Arts = fast die ganze Breite der oberen Kartenhälfte.
   TAB nennt die Karten, bei denen das Gesicht damit nicht gut zu sehen wäre. Prüfen und ausprobieren: tools/ausschnitt. */
(function (root) {
  'use strict';
  // Set → „Nummer:x.y.b“: Mitte und Breite des Ausschnitts in % der Karte. b darf fehlen (übliche Breite). „Nummer:n“ = normaler Kartenrahmen, obwohl Full-Art-Seltenheit. Vorangestelltes r = Karte liegt quer
  const TAB = {
  };
  const NORM = { x: 0.5, y: 0.304, b: 0.66 }, FULL = { x: 0.5, y: 0.345, b: 0.96 }, KARTE = 63 / 88, F = new Map();
  for (const s in TAB) for (const e of TAB[s].split(' ')) { const i = e.indexOf(':'); F.set(s + '-' + e.slice(0, i), e.slice(i + 1)); }
  function von(id, full, probe) { // {x, y, b, dreh, full}
    let t = probe || F.get(String(id || '')) || '', dreh = 0;
    if (t[0] === 'r') { dreh = 1; t = t.slice(1); }
    if (t === 'n') { full = false; t = ''; }
    const o = full ? FULL : NORM, a = t ? t.split('.') : [];
    return { x: a[0] ? a[0] / 100 : o.x, y: a[1] ? a[1] / 100 : o.y, b: a[2] ? a[2] / 100 : o.b, dreh, full, fest: !!t };
  }
  // Rechteck in Anteilen des Bilds. asp = Breite : Höhe des Fensters, por = Porträt (quadratisch, etwas enger), kasp = Breite : Höhe des Kartenbilds
  function rect(f, asp, por, kasp) {
    kasp = kasp || KARTE; let w = f.b * (por ? 0.805 : 1), h = w * kasp / asp; if (h > 1) { w /= h; h = 1; }
    const y0 = f.y + (por && !f.fest ? (f.full ? 0.055 : 0.006) : 0);
    return { x: Math.max(0, Math.min(1 - w, f.x - w / 2)), y: Math.max(0, Math.min(1 - h, y0 - h / 2)), w, h };
  }
  function malen(g, im, f, dx, dy, dw, dh, por) {
    const W = im.naturalWidth, H = im.naturalHeight, r = rect(f, dw / dh, por, W / H);
    g.drawImage(im, r.x * W, r.y * H, r.w * W, r.h * H, dx, dy, dw, dh);
  }
  const api = { von, rect, malen, TAB };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fokus = api;
})(typeof self !== 'undefined' ? self : this);
