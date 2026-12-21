{
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'https://api.tcgdex.net/v2/';
const KEY = 'kartenscanner.v1';
const CM_LANG = { en: 1, fr: 2, de: 3, es: 4, it: 5, pt: 8 };
const LANG_NAME = { de: 'Deutsch', en: 'Englisch', fr: 'Französisch', it: 'Italienisch', es: 'Spanisch', pt: 'Portugiesisch' };

// ---------- Passwortsperre (nur Sichtschutz; die Seite selbst ist öffentlich) ----------
const PW_HASH = '6606166f416fb2c919e024f11b79f9f31bef745488036af2609b472692e8df71';
async function pwHash(t) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t.trim().toLowerCase()));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
try { if (localStorage.getItem(KEY + '.unlock') === PW_HASH) $('lock').classList.add('off'); } catch (e) { }
if (!$('lock').classList.contains('off')) setTimeout(() => $('lockPw').focus(), 50);
$('lockForm').onsubmit = async e => {
  e.preventDefault();
  if (await pwHash($('lockPw').value) === PW_HASH) {
    try { localStorage.setItem(KEY + '.unlock', PW_HASH); } catch (e) { }
    $('lock').classList.add('off'); $('lockPw').value = ''; $('lockErr').textContent = '';
  } else { $('lockErr').textContent = 'Falsches Passwort.'; $('lockPw').select(); }
};

// ---------- Speicher ----------
let db = { sessions: [] };
try { const raw = localStorage.getItem(KEY); if (raw) db = JSON.parse(raw); } catch (e) { }
if (!Array.isArray(db.sessions)) db.sessions = [];
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } }
try { navigator.storage?.persist?.(); } catch (e) { }
let cur = null; // aktuelle Session
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtDate = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const euro = v => v == null ? '–' : v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

// ---------- Screens ----------
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  window.scrollTo(0, 0);
}

// ---------- Gemeinsame Session: Änderungen an Scans auch hochladen ----------
const persons = n => n + (n === 1 ? ' Person' : ' Personen');
const isShared = s => !!s?.shared && !s.shared.ended;
const myScan = s => !isShared(cur) || s.player === cur.shared.me;
function cardInfo(id) {
  const c = id && cur.cards[id];
  return c ? { name: c.name || '', img: c.img || '', localId: c.localId || '', total: c.total || '', setName: c.setName || '' } : null;
}
function syncErr(e) { console.warn(e); toastMsg('Nicht hochgeladen (offline?). Wird nachgeholt, sobald Internet da ist.'); }
function pushScan(scan) {
  if (isShared(cur)) scan.player = cur.shared.me;
  cur.scans.push(scan); save();
  if (isShared(cur)) Shared.addScan(cur.shared.code, { ...scan, card: cardInfo(scan.cardId) }).catch(syncErr);
}
function dropScan(id) {
  const i = cur.scans.findIndex(s => s.id === id); if (i < 0) return null;
  const g = cur.scans.splice(i, 1)[0];
  if (g.cardId && !cur.scans.some(s => s.cardId === g.cardId)) delete cur.cards[g.cardId];
  save();
  if (isShared(cur)) Shared.delScan(cur.shared.code, id).catch(syncErr);
  return g;
}
function patchScan(s, fields) {
  Object.assign(s, fields); save();
  if (isShared(cur)) Shared.patchScan(cur.shared.code, s.id, { ...fields, card: cardInfo(s.cardId) }).catch(syncErr);
}
let unwatch = null, watching = null;
function ensureWatch(s) {
  if (!isShared(s) || watching === s) return;
  if (unwatch) unwatch();
  watching = s;
  pushOrden(s);
  unwatch = Shared.watch(s.shared.code, {
    onScans(list) {
      const fresh = [];
      s.scans = list.map(({ uid, card, ...x }) => {
        if (x.cardId && !s.cards[x.cardId]) { s.cards[x.cardId] = card ? { ...card } : { name: '?' }; fresh.push(x.cardId); }
        return x;
      }).sort((a, b) => a.t - b.t);
      save(); refreshViews(s);
      if (fresh.length) Promise.all(fresh.map(id => ensureCard(id, s.lang))).then(() => refreshViews(s));
    },
    onPlayers(ps) {
      s.shared.players = ps.map(p => p.name).filter(Boolean);
      s.shared.orden = Object.fromEntries(ps.filter(p => p.name && p.orden).map(p => [p.name, p.orden]));
      // Gleicher Name auf mehreren Handys: Orden zusammenführen statt überschreiben
      const got = (s.orden = s.orden || { got: {} }).got, remote = s.shared.orden[s.shared.me] || {};
      for (const [id, t] of Object.entries(remote)) if (!got[id]) got[id] = t;
      if (Object.keys(got).some(id => !remote[id])) pushOrden(s);
      save(); refreshViews(s);
    },
    onGone() {
      s.shared.ended = true; save();
      if (unwatch) unwatch(); unwatch = null; watching = null;
      if (cur === s) { toastMsg('Diese gemeinsame Session wurde beendet. Die Karten bleiben auf diesem Handy.'); refreshViews(s); }
    },
    onError(e) { console.warn(e); }
  });
}
function refreshViews(s) {
  if (cur !== s) return;
  if ($('rank').classList.contains('on')) renderRank();
  if ($('review').classList.contains('on') && !$('review').contains(document.activeElement)) renderReview();
  if ($('scan').classList.contains('on')) $('count').textContent = s.scans.length;
  if ($('case').classList.contains('on')) renderCase();
}

// ---------- Kartendaten (TCGdex) ----------
const mem = {};
async function getJSON(url) {
  if (mem[url]) return mem[url];
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  mem[url] = j;
  return j;
}
const setsCache = {};
async function getSets(lang) {
  if (setsCache[lang]) return setsCache[lang];
  const k = KEY + '.sets.' + lang;
  try {
    const c = JSON.parse(localStorage.getItem(k) || 'null');
    if (c && Date.now() - c.t < 7 * 864e5) return (setsCache[lang] = c.m);
  } catch (e) { }
  const list = await getJSON(API + lang + '/sets');
  const m = {};
  for (const s of list) m[s.id] = { name: s.name, official: s.cardCount?.official, total: s.cardCount?.total };
  try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), m })); } catch (e) { }
  return (setsCache[lang] = m);
}
const setIdOf = id => id.slice(0, id.lastIndexOf('-'));

// Alle Karten einer Sprache einmal laden (id, localId, name, image) und auf dem Handy abgleichen
const allCache = {};
function getAllCards(lang) {
  if (!allCache[lang]) allCache[lang] = getJSON(API + lang + '/cards').then(list => {
    const byName = new Map();
    for (const c of list) { const k = c.name; if (!byName.has(k)) byName.set(k, []); byName.get(k).push(c); }
    return { list, byName };
  }).catch(e => { delete allCache[lang]; throw e; });
  return allCache[lang];
}

// Zu einem Set gehörende Extra-Sets (Trainer Gallery, Galarian Gallery, Shiny Vault …) mitnehmen.
// Neue Sets (Karmesin & Purpur) führen Secret Rares, SAR und Gold-Karten ohnehin im selben Set (Nummer über der Setgröße).
const EXTRA = { 'sm11.5': ['sma'], 'cel25': ['cel25c'], 'swsh4.5': ['swsh4.5sv'] };
function expandSets(ids, map) {
  const out = new Set(ids);
  for (const id of ids) {
    for (const x of EXTRA[id] || []) if (map[x]) out.add(x);
    for (const other of Object.keys(map)) if (other !== id && other.startsWith(id) && /^[a-z]+$/i.test(other.slice(id.length))) out.add(other);
  }
  return [...out];
}
const setsOf = s => s?.sets || (s?.set ? [s.set] : []);
async function lookup(ocrName, hyps, lang, setIds) {
  const [sets, all] = await Promise.all([getSets(lang), getAllCards(lang)]);
  const chosen = new Set(expandSets(setIds || [], sets)), setId = chosen.size > 0;
  const inSet = setId ? c => chosen.has(setIdOf(c.id)) : () => true;
  const pool = new Map();
  let names = [];
  if (ocrName) {
    const keys = setId ? [...new Set(all.list.filter(inSet).map(c => c.name))] : [...all.byName.keys()];
    for (const n of keys) { const s = Recog.nameScore(n, ocrName); if (s >= 0.6) names.push([n, s]); }
    names.sort((a, b) => b[1] - a[1]); names = names.slice(0, 6);
    for (const [n] of names) for (const c of all.byName.get(n)) if (inSet(c)) pool.set(c.id, c);
  }
  const nums = new Set(hyps.map(h => h.num));
  if (nums.size) for (const c of all.list) if (inSet(c) && nums.has(parseInt(String(c.localId).replace(/^\D+/, ''), 10))) pool.set(c.id, c);
  const cands = [...pool.values()].map(c => {
    const s = sets[setIdOf(c.id)] || {};
    return { id: c.id, name: c.name, localId: c.localId, img: c.image || '', setTotal: s.official ?? s.total };
  });
  lastLookup = (setId ? 'Sets ' + [...chosen].join(',') + ' · ' : '') + 'Namen: ' + (names.map(([n, s]) => n + ' ' + s.toFixed(2)).join(', ') || 'keine') + ' · ' + cands.length + ' Kandidaten';
  const res = Recog.choose2(cands, ocrName, hyps, setId);
  // Nichts Passendes im gewählten Set (z. B. Promo): in allen Sets suchen, aber zum Prüfen vormerken
  if (setId && (!res.pick || res.pick.ns < 0.6)) {
    const inSetInfo = lastLookup;
    const wide = await lookup(ocrName, hyps.filter(h => h.loose !== true), lang, null);
    if (wide.pick && (wide.pick.ns >= 0.7 || !res.pick)) {
      lastLookup = 'nicht im Set → alle Sets · ' + lastLookup;
      return { ...wide, sure: false, wide: true };
    }
    lastLookup = inSetInfo;
  }
  return res;
}
let lastLookup = '';

async function ensureCard(id, lang) {
  if (!id || !cur) return;
  const have = cur.cards[id];
  if (have && have.full && have.types && have.bt >= 2 && (have.img || have.bt >= 3)) return; // ohne Bild einmal mit Ersatzbild-Suche neu laden
  try {
    const c = await getJSON(API + lang + '/cards/' + encodeURIComponent(id));
    const cm = c.pricing?.cardmarket || {};
    const price = cm.trend ?? cm.avg ?? cm['trend-holo'] ?? cm['avg-holo'] ?? null;
    let en = c.name, types = c.types || [], catEn = c.category || '', E = c;
    if (lang !== 'en') { try { E = await getJSON(API + 'en/cards/' + encodeURIComponent(id)); en = E.name || c.name; types = E.types || []; catEn = E.category || catEn; } catch (e) { types = null; E = null; } }
    // Kampfwerte: KP, stärkster Angriff, Rückzug, Schwäche/Resistenz (Typen englisch)
    const dmgOf = a => parseInt(String(a?.damage ?? '').replace(/[^0-9]/g, ''), 10) || 0;
    const atks = (c.attacks || []).map(a => ({ name: a.name, d: dmgOf(a) })).sort((a, b) => b.d - a.d);
    const bt = E ? 3 : 0; // 2 = inkl. englischer Seltenheit, 3 = Ersatzbild gesucht
    cur.cards[id] = {
      full: true, name: c.name, en, localId: c.localId, total: c.set?.cardCount?.official ?? '',
      setName: c.set?.name || '', rarity: c.rarity || '', category: c.category || '', catEn, types,
      // Bild: Kartensprache, sonst die englische Ausgabe (gleiches Motiv), sonst ein vorhandenes
      img: c.image ? c.image + '/low.webp' : E?.image ? E.image + '/low.webp' : (have?.img || ''), imgEn: !c.image && !!E?.image, price: typeof price === 'number' ? price : null,
      hp: parseInt(c.hp, 10) || 0, dmg: atks[0]?.d || 0, atk: atks[0]?.name || '', retreat: c.retreat ?? E?.retreat ?? 1,
      weak: (E?.weaknesses || []).map(w => w.type), resist: (E?.resistances || []).map(w => w.type), rarEn: E?.rarity || '', bt
    };
    save(); checkOrden();
  } catch (e) { /* offline: später erneut */ }
}

// ---------- Ton & Vibration ----------
let ac = null;
function unlockAudio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); } catch (e) { } }
function beep(ok) {
  try {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = ok ? 1320 : 440; o.type = 'sine';
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (ok ? 0.12 : 0.35));
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.4);
  } catch (e) { }
  try { navigator.vibrate?.(ok ? 40 : [60, 60, 60]); } catch (e) { }
}

// ---------- Texterkennung ----------
let worker = null, workerP = null;
function getWorker() {
  if (worker) return Promise.resolve(worker);
  if (!workerP) {
    workerP = Tesseract.createWorker('eng', 1).then(w => (worker = w)).catch(e => { workerP = null; throw e; });
  }
  return workerP;
}

// Ausschnitt einer Karte (Bruchteile) in eine vergrößerte, kontrastreiche Leinwand
function crop(src, sw, sh, card, fx0, fy0, fx1, fy1, outW, bin) {
  const x0 = Math.max(0, card.x + card.w * fx0), y0 = Math.max(0, card.y + card.h * fy0);
  const x1 = Math.min(sw, card.x + card.w * fx1), y1 = Math.min(sh, card.y + card.h * fy1);
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  const k = outW / w;
  const c = document.createElement('canvas');
  c.width = Math.round(outW); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, x0, y0, w, h, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < p.length; i += 4) { const v = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; p[i] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < p.length; i += 4) {
    let v = (p[i] - lo) * 255 / span;
    if (bin?.dark) v = v < bin.dark ? 0 : 255;        // nur dunkle Schrift behalten
    else if (bin?.light) v = v > bin.light ? 0 : 255; // helle Schrift, als dunkel ausgeben
    p[i] = p[i + 1] = p[i + 2] = v;
  }
  g.putImageData(d, 0, 0);
  return c;
}

// Schwarz-Weiß-Ausschnitt: größte Textzeile freistellen, Rest weiß. Gibt neue Leinwand oder null.
function isolateLine(c, opt) {
  const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
  const bin = new Uint8Array(W * H);
  for (let i = 0; i < bin.length; i++) bin[i] = d[i * 4] < 128 ? 1 : 0;
  const L = Recog.nameLine(bin, W, H, opt);
  if (!L) return null;
  const { x0, y0, x1, y1 } = L.box, pad = Math.round(L.h * 0.6);
  const o = document.createElement('canvas');
  o.width = x1 - x0 + 1 + 2 * pad; o.height = y1 - y0 + 1 + 2 * pad;
  const g = o.getContext('2d'), od = g.createImageData(o.width, o.height), p = od.data;
  p.fill(255);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L.bin[y * W + x]) {
    const k = ((y - y0 + pad) * o.width + (x - x0 + pad)) * 4; p[k] = p[k + 1] = p[k + 2] = 0;
  }
  g.putImageData(od, 0, 0);
  return o;
}
const setLabel = list => list.length === 1 ? list[0].name : list.length + ' Sets';

// ---------- Diagnose ----------
let diagOn = false;
try { diagOn = localStorage.getItem(KEY + '.diag') === '1'; } catch (e) { }
let D = null; // Daten des letzten Versuchs
function dShot(c) { try { return c.toDataURL('image/jpeg', 0.7); } catch (e) { return ''; } }
function renderDiag() {
  const el = $('diag'); el.style.display = diagOn ? 'block' : 'none';
  $('btnDiag').setAttribute('aria-pressed', String(diagOn));
  if (!diagOn || !D) { if (diagOn) el.innerHTML = '<p>Diagnose an. Karte scannen, dann Screenshot schicken.</p>'; return; }
  const t = s => esc(String(s ?? '').replace(/\s+/g, ' ').trim() || '(leer)');
  el.innerHTML =
    '<p><b>Kamera</b> ' + t(D.res) + ' · Karte im Bild ' + t(D.cardPx) + ' · ' + t(D.ms) + ' ms</p>' +
    D.steps.map(s => '<p><b>' + esc(s.label) + '</b> → ' + t(s.text) + '</p>' + (s.img ? '<img alt="" src="' + s.img + '">' : '')).join('') +
    (D.fullArt ? '<p><b>Bunt-Wert</b> ' + t(D.fullArt) + '</p>' : '') +
    '<p><b>Nummer</b> ' + t(D.parsed) + ' · <b>Name</b> ' + t(D.name) + '</p>' +
    '<p><b>Datenbank</b> ' + t(D.db) + '</p>';
}

async function readCard(src, sw, sh, card) {
  const w = await getWorker();
  const t0 = performance.now();
  D = { res: sw + '×' + sh, cardPx: Math.round(card.w) + '×' + Math.round(card.h), steps: [] };
  const step = async (label, mk, params) => {
    D.at = label + ': Ausschnitt'; const c = mk();
    D.at = label + ': Texterkennung';
    await w.setParameters(params);
    const r = await w.recognize(c);
    D.steps.push({ label, text: r.data.text, img: diagOn ? dShot(c) : '' });
    return r.data.text;
  };
  const TXT = { tessedit_pageseg_mode: '6', tessedit_char_whitelist: '' };
  const NUM = { tessedit_pageseg_mode: '6', tessedit_char_whitelist: '0123456789/' };
  const LINE = { tessedit_pageseg_mode: '7', tessedit_char_whitelist: '' };
  const nameBox = (bin, lbl) => step(lbl, () => crop(src, sw, sh, card, 0.0, 0.0, 0.85, 0.13, 1200, bin), TXT);
  // Größte Textzeile oben (= Kartenname) freistellen und einzeilig lesen
  const nameLineRead = async (bin, lbl) => {
    D.at = lbl + ': Ausschnitt';
    const c = crop(src, sw, sh, card, 0.0, -0.02, 0.8, 0.13, 1000, bin);
    const line = isolateLine(c);
    if (!line) { D.steps.push({ label: lbl, text: '(keine Zeile gefunden)', img: diagOn ? dShot(c) : '' }); return ''; }
    D.at = lbl + ': Texterkennung';
    await w.setParameters(LINE);
    const r = await w.recognize(line);
    D.steps.push({ label: lbl, text: r.data.text, img: diagOn ? dShot(line) : '' });
    return r.data.text;
  };
  const numBox = (x0, x1, bin, lbl, post, psm) => step(lbl, () => { const c = crop(src, sw, sh, card, x0, 0.84, x1, 1.0, 1600, bin); return post ? post(c) : c; }, psm ? { ...NUM, tessedit_pageseg_mode: psm } : NUM);
  // Name: groß gedruckt, zuverlässigster Hinweis. Zwei Schwellen, Texte zusammen auswerten.
  let name = Recog.cleanAll((await nameLineRead({ dark: 70 }, 'Name 1')) + '\n' + (await nameLineRead({ dark: 100 }, 'Name 2')));
  if (name.replace(/ /g, '').length < 4) name = Recog.cleanAll(await nameLineRead({ light: 170 }, 'Name hell'));
  if (name.replace(/ /g, '').length < 4) name = Recog.cleanAll(await nameBox({ dark: 70 }, 'Name Feld'));
  // Nummer unten links (neue Karten), sonst Varianten und unten rechts (alte Karten)
  let hyps = [];
  const loose = [];
  const chosenSets = setsOf(cur);
  const setMap = chosenSets.length ? await getSets(cur.lang).catch(() => ({})) : {};
  const setTotals = [...new Set(chosenSets.map(x => setMap[x.id]?.official).filter(Boolean))];
  const numTexts = [];
  const fa = fullArtScore(src, sw, sh, card);
  D.fullArt = fa.toFixed(0) + (fa >= FULLART_MIN ? ' → Full Art, genauer Modus' : '');
  if (fa >= FULLART_MIN) {
    numTexts.push(...await carefulNumbers(src, sw, sh, card, numBox));
    const votes = new Map();
    for (const txt of numTexts) for (const h of Recog.numberHyps(txt)) { const k = h.num + '/' + h.total; votes.set(k, { h, n: (votes.get(k)?.n || 0) + 1 }); }
    hyps = [...votes.values()].sort((a, b) => b.n - a.n).map(v => v.h);
    if (!hyps.length) for (const txt of numTexts) for (const t of setTotals) loose.push(...Recog.looseNums(txt, t));
  } else for (const [x0, x1, bin, lbl] of [[0, 0.6, { dark: 100 }, 'Nummer links'], [0, 0.6, { dark: 70 }, 'Nummer links 2'], [0, 0.6, { light: 170 }, 'Nummer links hell'], [0.4, 1, { dark: 100 }, 'Nummer rechts']]) {
    const txt = await numBox(x0, x1, bin, lbl);
    numTexts.push(txt);
    hyps = Recog.numberHyps(txt);
    if (hyps.length) break;
    for (const t of setTotals) loose.push(...Recog.looseNums(txt, t));
  }
  // Notlösung bei bekanntem Set: einzelne gelesene Zahlen
  if (!hyps.length && loose.length) hyps = loose.filter((h, i) => loose.findIndex(x => x.num === h.num && x.total === h.total) === i);
  D.parsed = hyps.length ? hyps.map(h => h.num + '/' + h.total).join(' oder ') : 'nicht gefunden';
  D.name = name || 'nicht gefunden';
  D.ms = Math.round(performance.now() - t0);
  renderDiag();
  if (name.length < 4 && !hyps.length) return null;
  return { name, hyps, numTexts, fullArt: fa >= FULLART_MIN, careful: fa >= FULLART_MIN, numBox };
}

// Wie bunt ist das Feld, wo bei normalen Karten der helle Attackentext steht? Hoch = Full Art.
const FULLART_MIN = 30;
const faC = document.createElement('canvas'); faC.width = 48; faC.height = 24;
function fullArtScore(src, sw, sh, card) {
  const g = faC.getContext('2d', { willReadFrequently: true });
  const x0 = Math.max(0, card.x + card.w * 0.1), y0 = Math.max(0, card.y + card.h * 0.6);
  const x1 = Math.min(sw, card.x + card.w * 0.9), y1 = Math.min(sh, card.y + card.h * 0.8);
  g.drawImage(src, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0), 0, 0, 48, 24);
  const p = g.getImageData(0, 0, 48, 24).data;
  // Farbigkeit nach Hasler/Süsstrunk plus Helligkeitsschwankung
  let n = 0, mrg = 0, myb = 0, srg = 0, syb = 0, ml = 0, sl = 0;
  for (let i = 0; i < p.length; i += 4) {
    const rg = p[i] - p[i + 1], yb = (p[i] + p[i + 1]) / 2 - p[i + 2], l = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000;
    n++; mrg += rg; myb += yb; srg += rg * rg; syb += yb * yb; ml += l; sl += l * l;
  }
  mrg /= n; myb /= n; ml /= n;
  const sdrg = Math.sqrt(Math.max(0, srg / n - mrg * mrg)), sdyb = Math.sqrt(Math.max(0, syb / n - myb * myb)), sdl = Math.sqrt(Math.max(0, sl / n - ml * ml));
  return Math.hypot(sdrg, sdyb) + 0.3 * Math.hypot(mrg, myb) + 0.5 * sdl;
}

// Genauer Modus für die Nummer: viele Schwellen, Bildflecken entfernt, alle Texte sammeln
async function carefulNumbers(src, sw, sh, card, numBox) {
  const out = [];
  const clean = c => { // nur Schriftteile behalten
    const W = c.width, H = c.height, g = c.getContext('2d'), d = g.getImageData(0, 0, W, H);
    const bin = new Uint8Array(W * H);
    for (let i = 0; i < bin.length; i++) bin[i] = d.data[i * 4] < 128 ? 1 : 0;
    const t = Recog.textOnly(bin, W, H);
    for (let i = 0; i < t.length; i++) { const v = t[i] ? 0 : 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; }
    g.putImageData(d, 0, 0); return c;
  };
  // Ziffernzeile freistellen (Bildflecken weg), dann einzeilig lesen
  const line = c => isolateLine(clean(c), { minH: 0.05, maxH: 0.4, gap: 1.0 }) || c;
  for (const [bin, lbl] of [[{ dark: 100 }, 'G dunkel 100'], [{ dark: 70 }, 'G dunkel 70'], [{ dark: 130 }, 'G dunkel 130'], [{ light: 170 }, 'G hell 170'], [{ light: 200 }, 'G hell 200']]) {
    out.push(await numBox(0, 0.6, bin, lbl));
    out.push(await numBox(0, 0.6, bin, lbl + ' Zeile', line, '7'));
  }
  out.push(await numBox(0.4, 1, { dark: 100 }, 'G rechts'));
  return out;
}

// ---------- Scannen ----------
const video = $('video'), guide = $('guide'), statusEl = $('status');
let stream = null, loopT = null, busy = false, photoMode = false, wake = null;
let state = 'armed', prevSig = null, stableSince = 0, lockSig = null, failSig = null, fails = 0;

function setStatus(t) { statusEl.textContent = t; }
function guideClass(c) { guide.className = c || ''; }

function guideRectInVideo() {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return null;
  const r = video.getBoundingClientRect(), g = guide.getBoundingClientRect();
  const s = Math.max(r.width / vw, r.height / vh);
  const ox = (r.width - vw * s) / 2, oy = (r.height - vh * s) / 2;
  return { x: (g.left - r.left - ox) / s, y: (g.top - r.top - oy) / s, w: g.width / s, h: g.height / s };
}

const sigC = document.createElement('canvas'); sigC.width = 24; sigC.height = 34;
const sigG = sigC.getContext('2d', { willReadFrequently: true });
function signature(rect) {
  sigG.drawImage(video, rect.x, rect.y, rect.w, rect.h, 0, 0, 24, 34);
  const p = sigG.getImageData(0, 0, 24, 34).data, out = new Uint8Array(24 * 34);
  for (let i = 0, j = 0; i < p.length; i += 4, j++) out[j] = (p[i] + p[i + 1] + p[i + 2]) / 3;
  return out;
}
function diff(a, b) { if (!a || !b) return 255; let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }

async function startCamera() {
  photoMode = false;
  $('btnShot').textContent = 'Jetzt scannen';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
    video.srcObject = stream;
    await video.play().catch(() => { });
    try { const tr = stream.getVideoTracks()[0]; const cap = tr.getCapabilities?.(); if (cap?.focusMode?.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { }
    try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { }
    setStatus('Texterkennung wird geladen …');
    await getWorker().catch(() => setStatus('Texterkennung konnte nicht geladen werden. Internet prüfen.'));
    if (worker) setStatus('Karte in den Rahmen halten');
    getAllCards(cur.lang).catch(() => setStatus('Kartendatenbank nicht erreichbar. Internet prüfen.'));
    state = 'armed'; prevSig = null; lockSig = null; failSig = null; fails = 0;
    clearInterval(loopT); loopT = setInterval(tick, 200);
  } catch (e) {
    photoMode = true;
    guide.style.display = 'none';
    $('btnShot').textContent = 'Foto aufnehmen';
    setStatus('Keine Live-Kamera verfügbar. Foto-Modus: pro Karte ein Foto, Karte bildfüllend.');
    getWorker().catch(() => { });
  }
}
function stopCamera() {
  clearInterval(loopT); loopT = null;
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  video.srcObject = null;
  try { wake?.release(); } catch (e) { } wake = null;
  guide.style.display = '';
}

async function tick() {
  if (!stream || busy || popOpen || findMode || !worker || document.hidden) return;
  const rect = guideRectInVideo(); if (!rect) return;
  const sig = signature(rect);
  const motion = diff(sig, prevSig); prevSig = sig;
  const now = performance.now();
  if (state === 'locked') {
    if (diff(sig, lockSig) > 16) { state = 'armed'; stableSince = now; guideClass(''); setStatus('Nächste Karte'); }
    return;
  }
  if (motion > 6) { stableSince = now; return; }
  if (now - stableSince < 450) return;
  if (failSig && diff(sig, failSig) < 10) return; // unverändert seit letztem Fehlversuch
  await attempt(video, video.videoWidth, video.videoHeight, rect, sig);
}

async function attempt(src, sw, sh, rect, sig) {
  busy = true; guideClass('busy'); setStatus('Lese Karte …');
  try {
    const res = await readCard(src, sw, sh, rect);
    if (!res) {
      fails++; failSig = sig; guideClass('');
      setStatus(fails > 2 ? 'Karte nicht lesbar: näher ran, mehr Licht, Karte gerade halten' : 'Karte in den Rahmen halten');
      if (photoMode) { beep(false); toastMsg('Karte nicht lesbar. Bitte noch ein Foto, Karte bildfüllend und scharf.'); }
      return;
    }
    fails = 0; failSig = null;
    const lang = cur.lang;
    let pick = null, sure = false, ranked = [], wide = false;
    try {
      ({ pick, sure, ranked, wide } = await lookup(res.name, res.hyps, lang, setsOf(cur).map(x => x.id)));
      // Gleicher Name bei mehreren Karten: Nummer genauer prüfen
      if (pick && ranked.filter(c => c.name === pick.name).length > 1) {
        if (!res.careful) { setStatus('Gleicher Name, prüfe Nummer genauer …'); res.numTexts.push(...await carefulNumbers(src, sw, sh, rect, res.numBox)); }
        const r = Recog.resolveSameName(ranked, res.numTexts, res.fullArt);
        if (r) {
          pick = r.pick; sure = r.sure && !wide; // außerhalb der gewählten Sets immer prüfen
          ranked = [r.pick, ...ranked.filter(c => c.id !== r.pick.id)];
          lastLookup += ' · gleicher Name, Nummernabgleich: ' + r.scored.map(c => c.localId + ' ' + c.ds.toFixed(2)).join(', ');
        }
      }
      D.db = lastLookup + ' · ' + (ranked.length ? ranked.slice(0, 3).map(c => c.name + ' ' + c.id + ' (' + c.score.toFixed(2) + ')').join(', ') : 'keine Treffer') + (sure ? ' · sicher' : ' · unsicher');
    }
    catch (e) { D.db = 'Fehler: ' + e.message; setStatus('Kartendatenbank nicht erreichbar, Scan wird zum Prüfen vorgemerkt'); }
    renderDiag();
    const scan = {
      id: uid(), t: Date.now(), cardId: pick?.id || null, num: pick && pick.setTotal ? parseInt(pick.localId, 10) + '/' + pick.setTotal : (res.hyps[0] ? res.hyps[0].num + '/' + res.hyps[0].total : '?'), ocr: res.name,
      flagged: !sure, cands: ranked.map(c => ({ id: c.id, name: c.name, img: c.img ? c.img + '/low.webp' : '' }))
    };
    if (pick && !cur.cards[pick.id]) cur.cards[pick.id] = { name: pick.name, img: pick.img ? pick.img + '/low.webp' : '', localId: pick.localId, total: pick.setTotal };
    pushScan(scan);
    state = 'locked'; lockSig = sig;
    guideClass(sure ? 'ok' : 'warn'); beep(sure);
    renderToast(scan);
    $('count').textContent = cur.scans.length;
    setStatus(sure ? 'Erkannt. Nächste Karte' : 'Unsicher, zum Prüfen vorgemerkt. Nächste Karte');
    wantedHit(pick);
    checkOrden();
    if (pick) ensureCard(pick.id, lang).then(() => { if (cur?.scans.at(-1) === scan) renderToast(scan); });
  } catch (e) {
    if (D) { D.db = 'FEHLER: ' + (e?.name || '') + ' ' + (e?.message || String(e)) + ' | bei ' + (D.at || '?') + ' | ' + String(e?.stack || '').split('\n').slice(0, 3).join(' / ') + ' | ' + navigator.userAgent; renderDiag(); }
    guideClass(''); setStatus('Fehler bei der Erkennung, bitte erneut');
  } finally { busy = false; }
}

function toastMsg(t) { $('toast').innerHTML = '<div class="grow muted">' + esc(t) + '</div>'; }
function renderToast(scan) {
  const c = scan.cardId ? cur.cards[scan.cardId] : null;
  const name = c?.name || 'Unbekannte Karte';
  $('toast').innerHTML = (c?.img ? '<img alt="" src="' + esc(c.img) + '">' : '') +
    '<div class="grow"><b>' + esc(name) + '</b><span class="muted">' + esc(scan.num) + (c?.setName ? ' · ' + esc(c.setName) : '') + '</span>' +
    (scan.flagged ? '<div class="flag">zum Prüfen vorgemerkt</div>' : '') + '</div>';
}

$('btnShot').onclick = () => {
  unlockAudio();
  if (photoMode) { $('photoIn').click(); return; }
  if (busy || !stream) return;
  const rect = guideRectInVideo(); if (!rect) return;
  failSig = null; attempt(video, video.videoWidth, video.videoHeight, rect, signature(rect));
};
$('photoIn').onchange = async e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  try {
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const W = img.width, H = img.height, ar = 63 / 88;
    let w = W, h = H;
    if (W / H > ar) w = H * ar; else h = W / ar;
    await attempt(img, W, H, { x: (W - w) / 2, y: (H - h) / 2, w, h }, null);
  } catch (err) { toastMsg('Foto konnte nicht gelesen werden.'); }
};
$('btnUndo').onclick = () => {
  const last = cur ? [...cur.scans].reverse().find(myScan) : null;
  if (!last) return;
  const name = last.cardId && cur.cards[last.cardId] ? cur.cards[last.cardId].name : '';
  const s = dropScan(last.id) || last;
  $('count').textContent = cur.scans.length;
  state = 'armed'; lockSig = null; guideClass('');
  toastMsg('Letzter Scan entfernt' + (name ? ': ' + name : '') + '.');
};
$('btnDone').onclick = () => { stopCamera(); afterScan(); };

// ---------- Suche per Nummer ----------
// Nummer vor dem Schrägstrich reicht. Gesucht wird in den gewählten Sets (samt Gallery-Subsets).
// Genau ein Treffer: direkt hinzufügen. Mehrere: Auswahl anzeigen.
let findHits = [], findMode = false;
const numKey = v => { const m = /^([A-Z]*)0*(\d+)$/i.exec(String(v).trim()); return m ? m[1].toUpperCase() + m[2] : String(v).trim().toUpperCase(); };
// Umschalter: Kamera-Scan <-> Nummerneingabe. Im Nummernmodus ist die Kamera aus (spart Akku).
function setFindMode(on) {
  findMode = on;
  $('btnFind').textContent = on ? 'Kamera' : 'Nummer';
  $('btnFind').setAttribute('aria-pressed', String(on));
  $('btnShot').hidden = on;
  if (on) { stopCamera(); openFind(); } else closeFind();
}
function openFind() {
  if (!cur) return;
  $('findDlg').classList.add('on');
  $('findNum').value = ''; $('findList').innerHTML = ''; findHits = [];
  $('findHint').textContent = setsOf(cur).length ? 'Sucht in: ' + setLabel(setsOf(cur)) : 'Keine Sets gewählt, es wird in allen Sets gesucht.';
  setTimeout(() => $('findNum').focus(), 50);
}
function closeFind() {
  $('findDlg').classList.remove('on'); $('findNum').blur();
  setStatus('Karte in den Rahmen halten');
  if (!stream && !photoMode && $('scan').classList.contains('on')) startCamera();
}
$('btnFind').onclick = () => { unlockAudio(); setFindMode(!findMode); };
$('findClose').onclick = () => setFindMode(false);
// Nach dem Hinzufügen im Nummernmodus bleiben, bereit für die nächste Nummer
function findReady() { $('findNum').value = ''; $('findList').innerHTML = ''; findHits = []; $('findNum').focus(); }
$('findForm').onsubmit = async e => {
  e.preventDefault();
  const raw = $('findNum').value.split('/')[0].trim(); if (!raw) return;
  const q = numKey(raw), lettered = /[A-Z]/i.test(raw), n = parseInt(raw.replace(/^\D+/, ''), 10);
  $('findHint').textContent = 'Suche …'; $('findList').innerHTML = '';
  try {
    const [sets, all] = await Promise.all([getSets(cur.lang), getAllCards(cur.lang)]);
    const chosen = new Set(expandSets(setsOf(cur).map(x => x.id), sets));
    const order = Object.keys(sets);
    findHits = all.list.filter(c => (!chosen.size || chosen.has(setIdOf(c.id))) &&
      (lettered ? numKey(c.localId) === q : parseInt(String(c.localId).replace(/^\D+/, ''), 10) === n))
      .sort((a, b) => order.indexOf(setIdOf(b.id)) - order.indexOf(setIdOf(a.id))).slice(0, 60)
      .map(c => { const s = sets[setIdOf(c.id)] || {}; return { id: c.id, name: c.name, localId: c.localId, img: c.image || '', setTotal: s.official ?? s.total, setName: s.name || setIdOf(c.id) }; });
  } catch (err) { $('findHint').textContent = 'Kartendatenbank nicht erreichbar.'; return; }
  if (!findHits.length) { $('findHint').textContent = 'Keine Karte mit Nummer ' + raw + (setsOf(cur).length ? ' in den gewählten Sets.' : '.'); return; }
  if (findHits.length === 1) { addFound(findHits[0]); $('findHint').textContent = 'Hinzugefügt: ' + findHits[0].name + '. Nächste Nummer:'; findReady(); return; }
  $('findHint').textContent = findHits.length + ' Karten mit Nummer ' + raw + '. Tippe die richtige an:';
  $('findList').innerHTML = findHits.map((c, i) => '<button type="button" data-i="' + i + '">' + (c.img ? '<img alt="" loading="lazy" src="' + esc(c.img + '/low.webp') + '">' : '<img alt="">') +
    '<b>' + esc(c.name) + '</b><span class="muted">' + esc(c.localId + (c.setTotal ? '/' + c.setTotal : '') + ' · ' + c.setName) + '</span></button>').join('');
};
$('findList').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const c = findHits[+b.dataset.i]; addFound(c); $('findHint').textContent = 'Hinzugefügt: ' + c.name + '. Nächste Nummer:'; findReady(); };
function addFound(pick) {
  const ln = parseInt(pick.localId, 10);
  const scan = { id: uid(), t: Date.now(), cardId: pick.id, num: (isNaN(ln) ? pick.localId : ln) + '/' + (pick.setTotal || ''), ocr: '', manual: true, flagged: false, cands: [] };
  if (!cur.cards[pick.id]) cur.cards[pick.id] = { name: pick.name, img: pick.img ? pick.img + '/low.webp' : '', localId: pick.localId, total: pick.setTotal };
  pushScan(scan);
  beep(true); renderToast(scan);
  $('count').textContent = cur.scans.length;
  setStatus('Per Nummer hinzugefügt: ' + pick.name);
  wantedHit(pick);
  checkOrden();
  ensureCard(pick.id, cur.lang).then(() => { if (cur?.scans.at(-1) === scan) renderToast(scan); });
}
$('btnDiag').onclick = () => { diagOn = !diagOn; try { localStorage.setItem(KEY + '.diag', diagOn ? '1' : '0'); } catch (e) { } renderDiag(); };
document.addEventListener('visibilitychange', () => {
  if (!$('scan').classList.contains('on') || photoMode) return;
  if (document.hidden) stopCamera(); else if (!findMode) startCamera();
});

function openScan(s) {
  if (findMode) { findMode = false; $('findDlg').classList.remove('on'); $('btnFind').textContent = 'Nummer'; $('btnShot').hidden = false; }
  if (!s.orden) checkOrden(true, s);
  cur = s; unlockAudio(); ensureWatch(s);
  $('scanName').textContent = s.name + (isShared(s) ? ' · gemeinsam' : '') + ' · ' + (LANG_NAME[s.lang] || s.lang) + (setsOf(s).length ? ' · ' + setLabel(setsOf(s)) : '');
  $('count').textContent = s.scans.length;
  toastMsg('Karte in den Rahmen halten, Nummer unten gut sichtbar.');
  guideClass(''); show('scan'); renderDiag(); startCamera();
  renderWanted(); if (!s.wanted) pickWanted(s);
}

// ---------- Wanted-Karte ----------
// Zufällige Karte normaler Seltenheit aus den gewählten Sets (ohne Auswahl: alle Sets)
const NORMAL_RARITY = new Set(['Common', 'Uncommon', 'Rare']);
let wantedBusy = false, popOpen = false;
function renderWanted() {
  const w = cur?.wanted;
  $('wanted').classList.toggle('on', !!w);
  if (!w) return;
  $('wImg').src = w.img ? w.img + '/low.webp' : '';
  $('wName').textContent = w.name + (w.localId ? ' · ' + w.localId : '');
}
async function pickWanted(s) {
  if (wantedBusy) return; wantedBusy = true;
  try {
    const [sets, all] = await Promise.all([getSets(s.lang), getAllCards(s.lang)]);
    const ids = new Set(expandSets(setsOf(s).map(x => x.id), sets));
    const done = new Set(s.wantedFound || []);
    let pool = all.list.filter(c => (!ids.size || ids.has(setIdOf(c.id))) && !done.has(c.id) && c.id !== s.wanted?.id && c.image);
    // Nummer innerhalb der Setgröße = keine Secret Rare
    pool = pool.filter(c => { const o = sets[setIdOf(c.id)]?.official, n = parseInt(c.localId, 10); return o && n >= 1 && n <= o; });
    for (let tries = 0; tries < 15 && pool.length; tries++) {
      const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      let d = null;
      try { d = await getJSON(API + 'en/cards/' + encodeURIComponent(c.id)); } catch (e) { }
      if (!d || !NORMAL_RARITY.has(d.rarity) || d.category === 'Energy') continue;
      s.wanted = { id: c.id, name: c.name, img: c.image, localId: c.localId + '/' + sets[setIdOf(c.id)].official };
      save(); if (cur === s) renderWanted();
      return;
    }
  } catch (e) { } finally { wantedBusy = false; }
}
function wantedHit(pick) {
  if (!cur?.wanted || pick?.id !== cur.wanted.id) return;
  const w = cur.wanted;
  (cur.wantedFound = cur.wantedFound || []).push(w.id);
  cur.wanted = null; save(); renderWanted();
  $('wpImg').src = w.img ? w.img + '/high.webp' : '';
  $('wpName').textContent = w.name + ' · ' + w.localId;
  $('wpCount').textContent = 'Wanted gefunden in dieser Session: ' + cur.wantedFound.length;
  $('wantedPop').classList.add('on'); popOpen = true;
  try { navigator.vibrate?.([80, 60, 80, 60, 200]); } catch (e) { }
  pickWanted(cur);
}
$('wpOk').onclick = () => { $('wantedPop').classList.remove('on'); popOpen = false; nextOrden(); };

// ---------- Orden ----------
// Pro Session und pro Person: zählt nur eigene Scans dieser Session.
// Einmal verdient bleibt verdient, auch wenn Scans gelöscht werden.
const ordenMine = s => x => !s.shared || x.player === s.shared.me;
const ordenQ = [];
function checkOrden(silent, s = cur) {
  if (!s) return;
  if (!s.orden) { s.orden = { got: {} }; silent = true; } // ältere Session: still nachtragen, ohne Popup-Flut
  const got = s.orden.got;
  const fresh = Orden.earned([s], ordenMine).filter(id => !got[id]);
  if (!fresh.length) { save(); return; }
  const t = Date.now();
  for (const id of fresh) got[id] = t;
  save();
  if (!silent) { ordenQ.push(...fresh); nextOrden(); }
  if (isShared(s)) pushOrden(s);
  if (s === cur && $('case').classList.contains('on')) renderCase();
}
function pushOrden(s) { if (isShared(s)) Shared.setOrden(s.shared.code, s.shared.me, s.orden?.got || {}).catch(e => console.warn(e)); }
function nextOrden() {
  if (popOpen || !ordenQ.length) return;
  const o = Orden.byId(ordenQ.shift()); if (!o) return nextOrden();
  $('opIcon').textContent = o.icon; $('opTitle').textContent = o.title; $('opText').textContent = o.text;
  $('ordenPop').classList.add('on'); popOpen = true;
  beep(true); try { navigator.vibrate?.([60, 40, 60, 40, 60]); } catch (e) { }
}
$('opOk').onclick = () => { $('ordenPop').classList.remove('on'); popOpen = false; nextOrden(); };
// Orden-Schatulle: eigene immer, in gemeinsamer Session auch die der anderen
let caseWho = '', caseBack = 'home';
function openCase(from) { caseBack = from; caseWho = ''; renderCase(); show('case'); }
function renderCase() {
  const sh = cur && cur.shared && caseBack === 'rank' ? cur.shared : null;
  const others = sh ? Object.keys(sh.orden || {}).filter(n => n !== sh.me) : [];
  if (caseWho && !others.includes(caseWho)) caseWho = '';
  $('caseWho').innerHTML = others.length ? ['', ...others].map(n => '<button data-who="' + esc(n) + '" aria-pressed="' + (n === caseWho) + '">' + esc(n || (sh.me + ' (du)')) + '</button>').join('') : '';
  const got = caseWho ? sh.orden[caseWho] || {} : cur?.orden?.got || {};
  const fixed = Orden.LIST.filter(o => got[o.id]).length;
  const wanted = Object.keys(got).filter(id => /^wanted\d+$/.test(id)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));
  $('caseMeta').textContent = (caseWho ? caseWho + ': ' : '') + fixed + ' von ' + Orden.LIST.length + ' Orden' + (wanted.length ? ' + ' + wanted.length + '× Kopfgeld' : '') + (caseWho ? '' : ' · in dieser Session');
  const tile = (o, t) => t ? '<div class="medal on" title="' + esc(o.text) + '"><div class="mi">' + o.icon + '</div><b>' + esc(o.title) + '</b><span>' + esc(o.text) + '</span><i>' + esc(fmtDate(t)) + '</i></div>'
    : '<div class="medal"><div class="mi">?</div><b>???</b><span>verborgen</span></div>';
  $('caseGrid').innerHTML = Orden.LIST.map(o => tile(o, got[o.id])).join('') + wanted.map(id => tile(Orden.byId(id), got[id])).join('');
}
$('caseWho').onclick = e => { const b = e.target.closest('[data-who]'); if (b) { caseWho = b.dataset.who; renderCase(); } };
$('btnCaseBack').onclick = () => { if (caseBack === 'rank' && cur) { renderRank(); show('rank'); } else { renderHome(); show('home'); } };
$('btnCase').onclick = () => openCase('rank');
$('wNext').onclick = () => { if (cur) { const old = cur.wanted; pickWanted(cur).then(() => { if (cur.wanted === old) toastMsg('Keine andere Karte gefunden.'); }); } };
function afterScan() {
  // Details für alle Karten nachladen (z. B. nach Offline-Phase)
  Promise.all(Object.keys(cur.cards).map(id => ensureCard(id, cur.lang))).then(() => { if ($('rank').classList.contains('on')) renderRank(); });
  if (cur.scans.some(s => s.flagged)) { renderReview(); show('review'); } else { renderRank(); show('rank'); }
}

// ---------- Prüfen ----------
function renderReview() {
  const list = cur.scans.filter(s => s.flagged);
  if (!list.length) { $('rvList').innerHTML = '<p class="muted">Alles geprüft.</p>'; return; }
  $('rvList').innerHTML = list.map(s => {
    const opts = s.cands.map(c => '<button class="opt' + (c.id === s.cardId ? ' sel' : '') + '" data-s="' + esc(s.id) + '" data-c="' + esc(c.id) + '">' +
      (c.img ? '<img alt="" loading="lazy" src="' + esc(c.img) + '">' : '<span style="display:block;aspect-ratio:63/88"></span>') + esc(c.name) + '<br><span class="muted">' + esc(c.id) + '</span></button>').join('');
    return '<div class="rv" id="rv-' + esc(s.id) + '"><b>Nummer ' + esc(s.num) + '</b> <span class="muted">gelesen: „' + esc(s.ocr || '–') + '“</span>' +
      '<div class="opts">' + (opts || '<span class="muted">Keine Vorschläge, bitte suchen.</span>') + '</div>' +
      '<form class="srch" data-s="' + esc(s.id) + '"><input name="q" placeholder="Kartenname suchen" autocomplete="off"><button>Suchen</button></form>' +
      '<div class="row" style="margin-top:8px"><button class="ghost" data-keep="' + esc(s.id) + '"' + (s.cardId ? '' : ' disabled') + '>Auswahl passt</button><button class="ghost" data-del="' + esc(s.id) + '">Scan löschen</button></div></div>';
  }).join('');
}
$('rvList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const find = id => cur.scans.find(x => x.id === id);
  if (b.dataset.c) {
    const s = find(b.dataset.s), c = s.cands.find(x => x.id === b.dataset.c);
    if (!cur.cards[c.id]) cur.cards[c.id] = { name: c.name, img: c.img };
    patchScan(s, { cardId: c.id, flagged: false });
    ensureCard(c.id, cur.lang); renderReview();
  } else if (b.dataset.keep) { patchScan(find(b.dataset.keep), { flagged: false }); renderReview(); }
  else if (b.dataset.del) { dropScan(b.dataset.del); renderReview(); }
});
$('rvList').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, s = cur.scans.find(x => x.id === f.dataset.s), q = f.q.value.trim();
  if (!q) return;
  f.querySelector('button').textContent = '…';
  try {
    const sets = await getSets(cur.lang);
    const list = await getJSON(API + cur.lang + '/cards?name=' + encodeURIComponent(q) + '&pagination:itemsPerPage=40&pagination:page=1');
    const n = s.num.split('/');
    const res = (Array.isArray(list) ? list : []).map(c => {
      const st = sets[setIdOf(c.id)] || {};
      const hit = String(parseInt(c.localId, 10)) === n[0] && String(st.official) === n[1];
      return { id: c.id, name: c.name, img: c.image ? c.image + '/low.webp' : '', hit };
    }).sort((a, b) => b.hit - a.hit);
    s.cands = res.map(({ id, name, img }) => ({ id, name, img }));
    save(); renderReview();
  } catch (err) { f.querySelector('button').textContent = 'Fehler'; }
});
$('btnRvDone').onclick = () => { renderRank(); show('rank'); };

// ---------- Rangliste ----------
let view = 'cards', who = '';
const visibleScans = () => who && cur.shared ? cur.scans.filter(s => s.player === who) : cur.scans;
function groups() {
  const g = new Map();
  for (const s of visibleScans()) {
    const c = s.cardId ? cur.cards[s.cardId] : null;
    let key, label;
    if (view === 'cards') { key = s.cardId || '?' + s.num; label = c?.name || 'Unbekannt'; }
    else if (view === 'species') {
      if (c && c.category && !/^pok/i.test(c.category)) continue;
      label = c ? Recog.speciesName(c.name) : 'Unbekannt'; key = label.toLowerCase();
    } else { label = c?.rarity || 'Unbekannt'; key = label; }
    if (!g.has(key)) g.set(key, { key, label, n: 0, card: c, id: s.cardId, num: s.num, flagged: 0 });
    const e = g.get(key); e.n++; if (s.flagged) e.flagged++;
  }
  return [...g.values()].sort((a, b) => b.n - a.n || (b.card?.price ?? 0) - (a.card?.price ?? 0));
}
function cmLink(c) {
  const q = c.en || c.name;
  return 'https://www.cardmarket.com/de/Pokemon/Products/Search?searchString=' + encodeURIComponent(q) + '&language=' + (CM_LANG[cur.lang] || 1);
}
// kleiner Pokal mit der Zahl der Kampfsiege
function trophy(n, inline) {
  return '<span class="tro' + (inline ? ' inl' : '') + '" title="' + n + (n === 1 ? ' Sieg' : ' Siege') + ' im Kampf"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.3A6 6 0 0 1 13 15.7V18h3v3H8v-3h3v-2.3A6 6 0 0 1 7.3 12H7a4 4 0 0 1-4-4V5h3z M5 7v1a2 2 0 0 0 1.7 2 9 9 0 0 1-.7-3z M19 7h-1a9 9 0 0 1-.7 3A2 2 0 0 0 19 8z" fill="#ffc83d" stroke="#8a5a00" stroke-width=".8"/>' +
    '<text x="12" y="10.6" text-anchor="middle" font-size="' + (n > 9 ? 7 : 9) + '" font-weight="900" fill="#5a3a00">' + n + '</text></svg></span>';
}
function renderRank() {
  if (!cur.orden) checkOrden(true);
  $('rkTitle').textContent = cur.name;
  $('rkMeta').innerHTML = esc(fmtDate(cur.created) + ' · ' + (LANG_NAME[cur.lang] || cur.lang) + (setsOf(cur).length ? ' · ' + setLabel(setsOf(cur)) : '')) +
    (isShared(cur) ? ' <span class="live">LIVE</span> ' + esc(persons((cur.shared.players || []).length) + ' · du bist ' + cur.shared.me) : cur.shared ? ' · gemeinsame Session beendet' : '');
  $('btnInvite').hidden = !isShared(cur);
  $('btnDel').textContent = isShared(cur) && !cur.shared.owner ? 'Session verlassen' : 'Session löschen';
  if (isShared(cur)) ensureWatch(cur);
  const scans = visibleScans();
  renderWho();
  const lb = (cur.battles || []).at(-1)?.winner;
  $('rkChamp').innerHTML = lb ? '🏆 Letzter Champion: <b>' + esc(lb.name) + '</b>' + esc((lb.level > 1 ? ' · Lv ' + lb.level : '') + (lb.player ? ' · ' + lb.player : '')) : '';
  $('stTotal').textContent = scans.length;
  $('stUnique').textContent = new Set(scans.map(s => s.cardId || '?' + s.num)).size;
  let sum = 0, any = false;
  for (const s of scans) { const p = s.cardId ? cur.cards[s.cardId]?.price : null; if (p != null) { sum += p; any = true; } }
  $('stValue').textContent = any ? euro(sum) : '–';
  const w = cur.wanted, nf = (cur.wantedFound || []).length;
  $('stWanted').innerHTML = '<b>WANTED</b>' + (w?.img ? '<img alt="" src="' + esc(w.img + '/low.webp') + '">' : '<img alt="">') +
    '<div class="nm">' + esc(w ? w.name : 'noch keine') + '</div>' +
    '<span>' + esc(w?.localId || '') + (nf ? (w ? ' · ' : '') + nf + '× gefunden' : '') + '</span>';
  const fl = scans.filter(s => s.flagged).length;
  $('rkFlag').innerHTML = fl ? '<div class="card" style="margin-bottom:12px;display:flex;gap:10px;align-items:center"><span class="grow flag" style="flex:1">' + fl + ' Karte' + (fl > 1 ? 'n' : '') + ' noch zu prüfen</span><button id="btnGoRv">Prüfen</button></div>' : '';
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === view)));
  if (view === 'recent') return renderRecent();
  const gs = groups();
  if (!gs.length) { $('rkList').innerHTML = '<p class="muted">Noch keine Karten in dieser Session.</p>'; return; }
  const max = gs[0].n, wins = new Map();
  for (const b of cur.battles || []) { const w = b.winner; if (!w) continue; const k = view === 'cards' ? w.id : Recog.speciesName(w.name || '').toLowerCase(); wins.set(k, (wins.get(k) || 0) + 1); }
  $('rkList').innerHTML = gs.map((e, i) => {
    const nw = view === 'rarity' ? 0 : wins.get(view === 'cards' ? e.id : e.key) || 0;
    const c = e.card;
    const sub = view === 'cards'
      ? esc((c?.localId ? c.localId + '/' + (c.total || e.num.split('/')[1]) : e.num) + (c?.setName ? ' · ' + c.setName : '')) +
        (c?.price != null ? ' · ~' + esc(euro(c.price)) : '') +
        (c ? ' · <a href="' + esc(cmLink(c)) + '" target="_blank" rel="noopener">Auf Cardmarket ansehen</a>' : '')
      : '';
    const img = view === 'cards' && c?.img ? '<span class="imw"><img alt="" loading="lazy" src="' + esc(c.img) + '">' + (nw ? trophy(nw) : '') + '</span>' : '';
    return '<div class="rk"><span class="pos">' + (i + 1) + '</span>' + img + '<div class="grow"><div class="nm">' + esc(e.label) + (nw && !img ? ' ' + trophy(nw, true) : '') + '</div>' +
      (sub ? '<div class="muted" style="font-size:13px">' + sub + '</div>' : '') +
      (e.flagged ? '<div class="flag">' + e.flagged + '× unsicher</div>' : '') +
      '<div class="bar" style="width:' + Math.max(4, e.n / max * 100) + '%"></div></div><span class="cnt">' + e.n + '×</span></div>';
  }).join('');
}
// Filter pro Person (nur gemeinsame Sessions)
function renderWho() {
  if (!cur.shared) { $('rkWho').innerHTML = ''; who = ''; return; }
  const names = [...new Set([...(cur.shared.players || []), ...cur.scans.map(s => s.player).filter(Boolean)])];
  if (who && !names.includes(who)) who = '';
  const n = p => cur.scans.filter(s => s.player === p).length;
  $('rkWho').innerHTML = '<button data-who="" aria-pressed="' + (!who) + '">Alle · ' + cur.scans.length + '</button>' +
    names.sort((a, b) => n(b) - n(a)).map(p => '<button data-who="' + esc(p) + '" aria-pressed="' + (who === p) + '">' + esc(p) + ' · ' + n(p) + '</button>').join('');
}
$('rkWho').onclick = e => { const b = e.target.closest('[data-who]'); if (b) { who = b.dataset.who; renderRank(); } };
const inviteLink = s => location.origin + location.pathname + '?s=' + encodeURIComponent(s.shared.code);
$('btnInvite').onclick = async () => {
  const url = inviteLink(cur), text = 'Mach mit bei „' + cur.name + '“ im Kartenscanner: ' + url;
  try { if (navigator.share) { await navigator.share({ title: cur.name, text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); showCopy(url, 'Link kopiert. Schick ihn an die anderen:'); } catch (e) { showCopy(url, 'Link markieren und kopieren:'); }
};

// Zuletzt hinzugefügt: jeder Scan einzeln, neueste oben, mit Mülleimer
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
function renderRecent() {
  const list = visibleScans().slice().reverse();
  if (!list.length) { $('rkList').innerHTML = '<p class="muted">Noch keine Karten in dieser Session.</p>'; return; }
  $('rkList').innerHTML = list.map(s => {
    const c = s.cardId ? cur.cards[s.cardId] : null;
    const name = c?.name || 'Unbekannt';
    const num = c?.localId ? c.localId + '/' + (c.total || String(s.num).split('/')[1] || '') : s.num;
    const time = new Date(s.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    return '<div class="rk">' + (c?.img ? '<img alt="" loading="lazy" src="' + esc(c.img) + '">' : '<img alt="">') +
      '<div class="grow"><div class="nm">' + esc(name) + '</div><div class="muted" style="font-size:13px">' + esc(num + (c?.setName ? ' · ' + c.setName : '')) + '</div>' +
      '<div class="tm">' + esc(time) + ' Uhr' + (s.player ? ' · ' + esc(s.player) : '') + (s.flagged ? ' · <span class="flag">unsicher</span>' : '') + '</div></div>' +
      '<button class="del" data-delscan="' + esc(s.id) + '" aria-label="' + esc(name) + ' entfernen">' + TRASH + '</button></div>';
  }).join('');
}
$('rkList').addEventListener('click', e => {
  const b = e.target.closest('[data-delscan]'); if (!b || !cur) return;
  dropScan(b.dataset.delscan); renderRank();
});
document.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; renderRank(); } };
$('rkFlag').onclick = e => { if (e.target.id === 'btnGoRv') { renderReview(); show('review'); } };
$('btnMore').onclick = () => openScan(cur);
$('btnBattle').onclick = () => openBattleMenu();

// ---------- Kampfmodus (Free for all) ----------
// Jede verschiedene Pokémon-Karte der Session kämpft (in gemeinsamen Sessions die aller Spieler).
// Doppelte Karten = Level (+5 % pro Level). Besitzer = wer die Karte am häufigsten gezogen hat.
let arena = null, btSpeed = (() => { try { return Math.min(3, Math.max(1, parseInt(localStorage.getItem(KEY + '.speed'), 10) || 1)); } catch (e) { return 1; } })();
function battleCards(s) {
  const by = new Map();
  for (const x of s.scans) {
    if (!x.cardId) continue;
    const e = by.get(x.cardId) || { n: 0, who: new Map() };
    e.n++; if (x.player) e.who.set(x.player, (e.who.get(x.player) || 0) + 1);
    by.set(x.cardId, e);
  }
  const out = []; let noImg = 0;
  for (const [id, e] of by) {
    const c = s.cards[id];
    if (!c || !c.hp || !/^pok/i.test(c.catEn || c.category || '')) continue;
    if (!c.img) { noImg++; continue; } // ohne Bild erst mitmachen, wenn eins da ist
    const owner = s.shared ? [...e.who].sort((a, b) => b[1] - a[1])[0]?.[0] || '' : '';
    out.push({ id, name: c.name, en: c.en || '', img: c.img, type: (c.types || [])[0] || 'Colorless', hp: c.hp, dmg: c.dmg, atk: c.atk, retreat: c.retreat, weak: c.weak || [], resist: c.resist || [], level: e.n, owner, rar: c.rarEn || c.rarity || '', stars: artStars(c.rarEn || c.rarity), ex: /(^|[\s-])ex$|(^|[\s-])EX(\s|$)/i.test(String(c.en || c.name).trim()) || /\sex(\s|$)/i.test(c.name) , mew: /^mew$/i.test(Recog.speciesName(String(c.en || c.name || '')).trim()) });
  }
  out.noImg = noImg;
  return out;
}
// Art Rare (1 goldener Stern) = Illustration Rare, Super Art Rare (2 Sterne) = Special Illustration Rare
function artStars(r) {
  r = String(r || '').toLowerCase();
  if (/special illustration|spezial-?illustration|illustration spéciale|illustrazione speciale/.test(r)) return 2;
  if (/illustration|illustrazione|ilustraci/.test(r)) return 1;
  return 0;
}
function setSpeedBtn() { $('btSpeed').setAttribute('aria-pressed', String(btSpeed === 2)); $('btSpeed3').setAttribute('aria-pressed', String(btSpeed === 3)); if (arena) arena.speed = btSpeed; }
const setSpeed = v => { btSpeed = btSpeed === v ? 1 : v; try { localStorage.setItem(KEY + '.speed', String(btSpeed)); } catch (e) { } setSpeedBtn(); }; // ×2 / ×3 an, nochmal tippen = normal
$('btSpeed').onclick = () => setSpeed(2); $('btSpeed3').onclick = () => setSpeed(3);
$('btBack').onclick = () => { if (arena) arena.stop(); arena = null; clActiveFor = null; clFightOn = false; renderRank(); show('rank'); };
async function openBattle() {
  if (!cur) return;
  const s = cur;
  if (arena) arena.stop(); arena = null; clActiveFor = null; clFightOn = false;
  battleUi('ffa');
  $('btEnd').hidden = true; $('btLog').textContent = ''; $('btCanvas').hidden = false; setSpeedBtn();
  show('battle');
  const ids = [...new Set(s.scans.map(x => x.cardId).filter(Boolean))].filter(id => { const c = s.cards[id]; return !(c?.bt >= 2 && (c.img || c.bt >= 3)); });
  for (let i = 0; i < ids.length; i += 4) {
    $('btInfo').textContent = 'Lade Kartenwerte … ' + i + '/' + ids.length;
    await Promise.all(ids.slice(i, i + 4).map(id => ensureCard(id, s.lang)));
    if (cur !== s || !$('battle').classList.contains('on')) return;
  }
  const cards = battleCards(s);
  if (cards.length < 2) {
    $('btInfo').textContent = ''; $('btCanvas').hidden = true;
    $('btEnd').hidden = false;
    $('btEnd').innerHTML = '<p>Für einen Kampf braucht es mindestens 2 Pokémon-Karten mit Bild und Werten.' + (ids.length ? ' Einige Kartenwerte konnten nicht geladen werden (Internet?).' : '') + '</p><button class="pri" id="btRank">Zur Übersicht</button>';
    return;
  }
  const sim = new Battle.Sim(cards);
  $('btLog').textContent = cards.noImg ? cards.noImg + (cards.noImg === 1 ? ' Karte ohne Bild macht' : ' Karten ohne Bild machen') + ' noch nicht mit.' : '';
  let lastInfo = 0;
  arena = new Battle.Arena($('btCanvas'), sim, {
    onFrame(sm) {
      const now = performance.now(); if (now - lastInfo < 250) return; lastInfo = now;
      $('btInfo').textContent = 'Im Ring ' + sm.alive().length + ' · Warteschlange ' + sm.queue.length + ' · K.o. ' + sm.ko.length + ' von ' + sm.total;
    },
    onKo(ev) { $('btLog').textContent = ev.fall ? (ev.a && ev.a !== ev.b ? ev.a.name + ' stößt ' + ev.b.name + ' aus dem Ring' : ev.b.name + ' stürzt aus dem Ring') : ev.a && ev.a !== ev.b ? ev.a.name + ' besiegt ' + ev.b.name : ev.b.name + ' ist erledigt'; },
    onEnd(sm) { if (cur === s) battleEnd(s, sm); }
  });
  arena.speed = btSpeed; window.__lastSpeed = btSpeed; arena.start();
}
// Schadensmeter: verursachter Schaden (Balken), besiegte Gegner, Zeit im Ring ab Betreten
const mmss = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
function meterHtml(sm) {
  const all = sm.ranking.slice().sort((a, b) => (b.dealt || 0) - (a.dealt || 0));
  const max = Math.max(1, all[0]?.dealt || 0), kills = sm.ko.length;
  return '<h3 class="btH">Schadensmeter <span class="muted">· ' + kills + ' Pokémon besiegt · Kampfdauer ' + mmss(sm.t) + '</span></h3><div class="meter"><div class="mRow mHead"><span class="mN"></span><div class="mHd">Schaden</div><span class="mK">K.o.</span><span class="mT">im Ring</span></div>' +
    all.map((f, i) => '<div class="mRow"><span class="mN">' + (i + 1) + '</span><div class="mBar"><i style="width:' + Math.round((f.dealt || 0) / max * 100) + '%;background:' + Battle.COL[f.k] + '"></i>' +
      '<b>' + esc(f.name) + '</b><span>' + ClArt.statIcon('dmg') + Math.round(f.dealt || 0) + '</span></div><span class="mK" title="besiegt">' + ClArt.statIcon('ko') + (f.kills || 0) + '</span><span class="mT" title="Zeit im Ring">⏱ ' + mmss(f.ringTime || 0) + '</span></div>').join('') + '</div>';
}
function battleEnd(s, sm) {
  const w = sm.ranking[0];
  // je Spieler: beste Karte (K.o., Schaden) und Ring-Raus-Stöße insgesamt, für Orden
  const pl = new Map(), who = f => f.owner || (s.shared ? s.shared.me : '');
  for (const f of sm.ranking) { const p = pl.get(who(f)) || { player: who(f), kills: 0, dmg: 0, rings: 0 }; p.kills = Math.max(p.kills, f.kills || 0); p.dmg = Math.max(p.dmg, Math.round(f.dealt || 0)); p.rings += f.rings || 0; pl.set(p.player, p); }
  (s.battles = s.battles || []).push({ t: Date.now(), n: sm.total, winner: { id: w.id, name: w.name, en: w.en || '', img: w.img, player: who(w), level: w.level }, pl: [...pl.values()] });
  if (s.battles.length > 200) s.battles.splice(0, s.battles.length - 200);
  save();
  const tag = f => (f.stars ? ' · ' + '★'.repeat(f.stars) : '') + (f.level > 1 ? ' · Lv ' + f.level : '') + (f.owner ? ' · ' + f.owner : '');
  $('btEnd').hidden = false;
  $('btEnd').innerHTML = '<div class="champ"><img alt="" src="' + esc(w.img ? w.img.replace('/low.webp', '/high.webp') : '') + '"><div><div class="muted">🏆 Champion</div><h3>' + esc(w.name) + '</h3><div class="muted">' + esc(tag(w).replace(/^ · /, '') || 'Lv 1') + '</div></div></div>' +
    meterHtml(sm) +
    '<h3 class="btH">Rangliste</h3><ol class="btRank">' + sm.ranking.map(f => '<li><b>' + esc(f.name) + '</b><span class="muted">' + esc(tag(f)) + '</span></li>').join('') + '</ol>' +
    '<div class="btAct"><button class="pri" id="btAgain">Nochmal kämpfen</button><button id="btRank">Zur Übersicht</button></div>';
  setTimeout(() => $('btEnd').scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  checkOrden();
}
$('btEnd').onclick = e => {
  if (e.target.id === 'btAgain') openBattle();
  else if (e.target.id === 'btRank') $('btBack').click();
};
// ---------- Cardlocke: Kartenpool ----------
// Pool = Karten der Session-Sets (sonst der Sets der gescannten Karten). Werte einmal von TCGdex (englisch) laden
// und geräteweit je Sprache zwischenspeichern; Name und Bild aus der Kartenliste der Sessionsprache.
const POOL_KEY = KEY + '.pool';
let clPool = (() => { try { return JSON.parse(localStorage.getItem(POOL_KEY) || '{}') || {}; } catch (e) { return {}; } })();
let clActiveFor = null; // Session, für die der Lader gerade laufen darf (Cardlocke-Bildschirm offen)
function savePool() { try { localStorage.setItem(POOL_KEY, JSON.stringify(clPool)); } catch (e) { } }
async function clPoolIds(s) {
  const [sets, all] = await Promise.all([getSets(s.lang), getAllCards(s.lang)]);
  let ids = new Set(expandSets(setsOf(s).map(x => x.id), sets));
  if (!ids.size) ids = new Set(expandSets([...new Set(s.scans.map(x => x.cardId).filter(Boolean).map(setIdOf))], sets));
  const brief = new Map();
  for (const c of all.list) if (ids.has(setIdOf(c.id))) brief.set(c.id, c);
  return brief;
}
function poolRec(id, b, E) {
  if (!E || !/^pok/i.test(E.category || '') || !(parseInt(E.hp, 10) > 0)) return { skip: true };
  const img = b?.image ? b.image + '/low.webp' : E.image ? E.image + '/low.webp' : '';
  if (!img) return { skip: true };
  const dmgOf = a => parseInt(String(a?.damage ?? '').replace(/[^0-9]/g, ''), 10) || 0;
  const atks = (E.attacks || []).map(a => ({ name: a.name, d: dmgOf(a) })).sort((x, y) => y.d - x.d);
  const en = String(E.name || '');
  return {
    id, name: b?.name || en, en, img, type: (E.types || [])[0] || 'Colorless', hp: parseInt(E.hp, 10), dmg: atks[0]?.d || 0, atk: atks[0]?.name || '',
    retreat: E.retreat ?? 1, weak: (E.weaknesses || []).map(w => w.type), resist: (E.resistances || []).map(w => w.type), rarEn: E.rarity || '',
    stage: E.stage || '', evolveFrom: E.evolveFrom || '', stars: artStars(E.rarity), ex: /(^|[\s-])ex$|(^|[\s-])EX(\s|$)/.test(en.trim())
  };
}
// Fehlende Kartenwerte laden (4 gleichzeitig), solange clActiveFor === s; liefert alle Pool-IDs
async function clLoad(s, onProg) {
  const P = (clPool[s.lang] = clPool[s.lang] || {});
  const brief = await clPoolIds(s), ids = [...brief.keys()], todo = ids.filter(id => !P[id]);
  clPoolIdCache.set(s, ids);
  let i = 0, done = ids.length - todo.length, dirty = 0;
  onProg?.(done, ids.length);
  const worker = async () => {
    while (i < todo.length && clActiveFor === s) {
      const id = todo[i++];
      try {
        const r = await fetch(API + 'en/cards/' + encodeURIComponent(id));
        if (r.status === 404) P[id] = { skip: true };
        else if (r.ok) P[id] = poolRec(id, brief.get(id), await r.json());
        else continue;
      } catch (e) { continue; } // offline: beim nächsten Mal
      done++; if (++dirty >= 10) { dirty = 0; savePool(); }
      onProg?.(done, ids.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  savePool();
  clPoolIdCache.set(s, ids);
  await clCheckImgs(s, P, ids, onProg);
  return ids;
}
// Kartenbild wirklich da? ik: 1 = Bild lädt, -1 = kein Bild (nach 3 Tagen neu prüfen). Ohne geprüftes Bild keine Cardlocke-Karte.
const IMG_RETRY = 3 * 864e5;
function clImgOk(url) {
  return new Promise(res => {
    const im = new Image(), t = setTimeout(() => { im.src = ''; res(0); }, 15000);
    im.onload = () => { clearTimeout(t); res(im.naturalWidth > 0 ? 1 : -1); };
    im.onerror = () => { clearTimeout(t); res(navigator.onLine === false ? 0 : -1); }; // offline: offen lassen
    im.src = url;
  });
}
async function clCheckImgs(s, P, ids, onProg) {
  const now = Date.now(), todo = ids.filter(id => { const c = P[id]; return c && !c.skip && (c.ik == null || (c.ik === -1 && now - (c.ikT || 0) > IMG_RETRY)); });
  if (!todo.length) return;
  let i = 0, done = 0, dirty = 0;
  onProg?.(0, todo.length, 'Prüfe Kartenbilder');
  const worker = async () => {
    while (i < todo.length && clActiveFor === s) {
      const c = P[todo[i++]], ok = await clImgOk(c.img);
      if (ok) { c.ik = ok; c.ikT = Date.now(); if (++dirty >= 20) { dirty = 0; savePool(); } }
      onProg?.(++done, todo.length, 'Prüfe Kartenbilder');
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  savePool();
}
const clPoolIdCache = new WeakMap();
// Bekannte Pool-Karten dieser Session: {id: Datensatz}
function clPoolMap(s) {
  const P = clPool[s.lang] || {}, out = {};
  const team = new Set([...(s.cardlocke?.team || []), ...(s.cardlocke?.bank || [])].map(m => m.id)); // eigene Karten (Team und Pokéball) bleiben sichtbar
  for (const id of clPoolIdCache.get(s) || []) if (P[id] && !P[id].skip && (P[id].ik === 1 || team.has(id))) out[id] = { ...P[id], id };
  return out;
}
// Testzugang (Browser-Tests), sonst ungenutzt
window.__cl = { clLoad: s => clLoad(s), clPoolMap: s => clPoolMap(s), get cur() { return cur; }, activate(s) { clActiveFor = s; }, get arena() { return arena; }, render: () => { clRanked = clRank(cur); clRender(); }, fightEnd: sm => clFightEnd(cur, sm), fighterOf: (j, noItem) => { const m = cur.cardlocke.team[j]; return clFighter(cur, noItem ? { ...m, item: null } : m); } };

// ---------- Kampf-Menü: Free for all oder Cardlocke ----------
function battleUi(mode) { // 'menu' | 'ffa' | 'cl'
  $('btMode').hidden = mode !== 'menu';
  $('btTitle').textContent = mode === 'cl' ? '🃏 Cardlocke' : mode === 'ffa' ? '⚔️ Kampf · Free for all' : '⚔️ Kampf';
  $('clPanel').hidden = $('clOver').hidden = mode !== 'cl'; $('clPop').hidden = true;
  $('btSpeed').hidden = $('btSpeed3').hidden = mode === 'menu';
  $('btCanvas').hidden = true; $('btEnd').hidden = true; $('btLog').textContent = ''; $('btInfo').textContent = '';
}
const clModeName = r => r.mode === 'nuzlocke' ? 'Nuzlocke' : 'Normal';
function openBattleMenu() {
  if (!cur) return;
  if (arena) arena.stop(); arena = null; clActiveFor = null; clFightOn = false;
  battleUi('menu'); show('battle');
  const r = cur.cardlocke;
  $('mClSub').textContent = r && r.phase !== 'over' ? 'Run läuft: Stufe ' + r.stage + ' · ' + clModeName(r) + ' · weiterspielen'
    : 'Baue ein Team aus bis zu 5 Karten und kämpfe dich Stufe für Stufe nach oben.' + (cur.clBest ? ' Rekord: Stufe ' + cur.clBest + '.' : '');
}
$('mFfa').onclick = () => openBattle();
$('mCl').onclick = () => openCardlocke();

// ---------- Cardlocke: Ablauf und Oberfläche ----------
// Run in s.cardlocke (nur auf diesem Gerät), Rekord in s.clBest. Regeln in cardlocke.js.
const CL = window.Cardlocke;
let clRanked = [], clLoadInfo = '', clLoadDone = false, clFightOn = false, clMsg = null, clPick = null, clLearn = null;
const TYPE_DE = { Fire: 'Feuer', Water: 'Wasser', Grass: 'Pflanze', Lightning: 'Elektro', Psychic: 'Psycho', Fighting: 'Kampf', Darkness: 'Finsternis', Metal: 'Metall', Dragon: 'Drache', Colorless: 'Farblos', Fairy: 'Fee' };
const KEY_DE = { ...Object.fromEntries(Object.entries(Battle.TYPE_KEY).map(([en, k]) => [k, TYPE_DE[en]])), ice: 'Eis' };
function clRank(s) { return CL.rank(clPoolMap(s)); }
function clReady() { return clRanked.length >= 3 && (clLoadDone || clRanked.length >= 30); }
function openCardlocke() {
  const s = cur; if (!s) return;
  if (arena) arena.stop(); arena = null;
  battleUi('cl'); setSpeedBtn(); clActiveFor = s; clFightOn = false; clMsg = null; clPick = null; clLearn = null; clTmRepl = null; clLoadDone = false; clMvOpen = null; clBankSwap = null;
  clRanked = clRank(s); clRender();
  let last = 0;
  clLoad(s, (d, n, what) => {
    clLoadInfo = d < n ? (what || 'Lade Kartenwerte') + ' … ' + d + '/' + n : '';
    const now = Date.now(); if (now - last < 1500 && d < n) return; last = now;
    if (cur !== s || clActiveFor !== s) return;
    const wasReady = clReady(); clRanked = clRank(s);
    if (!clFightOn && (!wasReady || !s.cardlocke)) clRender(); else clOverview(s);
  }).then(ids => {
    if (cur !== s || clActiveFor !== s) return;
    clLoadDone = true; clLoadInfo = ids.length ? '' : 'Keine Sets gefunden. Wähle für die Session Sets oder scanne zuerst Karten.';
    clRanked = clRank(s); if (!clFightOn) clRender(); else clOverview(s);
  }).catch(() => { clLoadInfo = 'Kartenliste konnte nicht geladen werden (Internet?).'; clLoadDone = true; if (!clFightOn) clRender(); });
}
// Fighter-Werte einer eigenen Karte (KP, Schaden, Attacken mit Abklingzeit) wie im Kampf
function clFighter(s, m) {
  const c = clPoolMap(s)[m.id]; if (!c) return null;
  return Battle.makeFighter({ ...c, level: m.level, shiny: m.shiny, moves: m.moves, item: m.item, pika: CL.hasBoost(s.cardlocke || {}, 'pika') && clIsPika(c), mew: /^mew$/i.test(Recog.speciesName(String(c.en || c.name)).trim()) });
}
const clRar = c => 'rar' + CL.rarTier(c?.rarEn || c?.rarity); // Rahmenfarbe nach Seltenheit
const clImg = (c, shiny, frame) => { // schillernd: Glanz läuft über die Karte
  const im = '<img alt="" loading="lazy" src="' + esc(c?.img || '') + '" class="' + (frame ? clRar(c) : '') + (shiny ? ' shiny' : '') + '">';
  return shiny ? '<span class="shineWrap">' + im + '</span>' : im;
};
const clItemBadge = m => m.item && CL.ITEMS[m.item] ? '<span class="itemBadge" title="' + esc(CL.ITEMS[m.item].n + ': ' + CL.ITEMS[m.item].d) + '">' + ClArt.itemIcon(m.item) + '</span>' : '';
const clImgItem = (c, m) => m.item ? '<span class="imgWrap">' + clImg(c, m.shiny, true) + clItemBadge(m) + '</span>' : clImg(c, m.shiny, true);
let clDead = new Set(); // Nuzlocke: im laufenden Kampf gefallene eigene Karten
let clMvOpen = null, clBankSwap = null; // offene Attacken-Info (Karte:Attacke); Bank-Karte, die gegen eine Team-Karte getauscht wird
const clMvBtn = (m, key) => '<button class="mv' + (clMvOpen === key ? ' on' : '') + '" data-mvi="' + key + '"><i style="background:' + Battle.COL[m.k] + '"></i>' + esc(m.def.n) + ' · ' + m.cd.toFixed(1) + ' s ⓘ</button>';
const clMvInfo = (m, mew) => '<ul class="mvInfo"><li><b>' + esc(m.def.n) + '</b> · ' + esc(KEY_DE[m.k] || m.k) + ' · Abklingzeit ' + m.cd.toFixed(1) + ' s</li>' +
Battle.describe(m.def).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
const clMvName = mv => { const d = Battle.atk(mv.k, mv.tier, mv.v); return d ? d.n : '?'; };
// Teambooster: Name, Erklärung, Symbol
const clIsPika = c => /^pikachu$/i.test(Recog.speciesName(String(c?.en || c?.name || '')).trim());
const clBoostName = b => b.k === 'energy' ? (TYPE_DE[b.t] || b.t) + '-Energie' : b.k === 'tm' ? 'TM: ' + clMvName(b.move) : CL.BOOSTS[b.k]?.n || b.k;
const clBoostDesc = b => b.k === 'energy' ? 'Attacken vom Typ ' + (TYPE_DE[b.t] || b.t) + (b.t === 'Water' ? ' (auch Eis)' : '') + ' machen 10 % mehr Schaden. Mehrere Energien addieren sich.'
  : b.k === 'tm' ? (KEY_DE[b.move.k] || b.move.k) + ' · ' + '★'.repeat(b.move.tier) + ' · ' + Battle.describe({ k: b.move.k, tier: b.move.tier, ...Battle.atk(b.move.k, b.move.tier, b.move.v) }).join(' · ') : CL.BOOSTS[b.k]?.d || '';
const clBoostIcon = (b, cls) => ClArt.boostIcon(b, cls, b.move && Battle.COL[b.move.k]);
let clTmRepl = null; // TM: Karte, bei der eine Attacke ersetzt wird
function clLives(r) { const mx = CL.maxLosses(r); return r.mode === 'nuzlocke' ? 'Nuzlocke' : 'Normal · ' + '♥'.repeat(Math.max(0, mx - r.losses)) + '♡'.repeat(r.losses); }
// gleiche Booster zusammenfassen (z. B. 3× Feuer-Energie)
function clBoostGroups(r) {
  const g = [];
  for (const b of r.boosts || []) { const key = b.k + ':' + (b.t || '') + (b.move ? b.move.k + b.move.tier : ''), x = g.find(y => y.key === key); if (x) x.n++; else g.push({ key, b, n: 1 }); }
  return g;
}
const clBoostBar = r => { const g = clBoostGroups(r); return g.length ? ' <span class="boostBar">' + g.map((x, i) => '<button class="boostBtn' + (clMvOpen === 'bo:' + i ? ' on' : '') + '" data-mvi="bo:' + i + '" title="' + esc(clBoostName(x.b)) + '" aria-label="Booster: ' + esc(clBoostName(x.b)) + '">' + clBoostIcon(x.b) + (x.n > 1 ? '<i>' + x.n + '</i>' : '') + '</button>').join('') + '</span>' : ''; };
function clOverview(s) {
  const r = s.cardlocke, P = clPoolMap(s);
  if (!r) { $('clOver').innerHTML = clLoadInfo ? '<p class="muted">' + esc(clLoadInfo) + '</p>' : ''; return; }
  let h = '<h3 class="btH">Dein Team <span class="muted">· Stufe ' + r.stage + ' · ' + clLives(r) + ' · Rekord ' + Math.max(s.clBest || 0, r.best) + (r.rerolls > 0 ? ' · 🎲 ' + r.rerolls : '') + '</span>' + clBoostBar(r) + '</h3>';
  const bo = clMvOpen && clMvOpen.startsWith('bo:') && clBoostGroups(r)[+clMvOpen.slice(3)];
  if (bo) h += '<div class="itemLine boostLine">' + clBoostIcon(bo.b, 'msgIco') + ' <b>' + esc(clBoostName(bo.b)) + (bo.n > 1 ? ' ×' + bo.n : '') + '</b> <span class="muted">' + esc(clBoostDesc(bo.b)) + '</span></div>';
  if (r.badges?.length) h += '<div class="muted">Arenaorden: ' + r.badges.map(t => CL.GYMS[t]?.emoji || '🏅').join(' ') + '</div>';
  if (clLoadInfo) h += '<p class="muted">' + esc(clLoadInfo) + '</p>';
  const bag = Object.entries(r.bag || {}).filter(([, n]) => n > 0);
  if (bag.length) {
    h += '<div class="bag"><b>Beutel:</b>';
    for (const [t, n] of bag) {
      h += '<span class="bagStone">' + ClArt.stone(t) + esc(CL.STONES[t]) + ' ×' + n + '</span>';
      if (!clFightOn) r.team.forEach((m, j) => { if (P[m.id]?.type === t && CL.stoneTargets(r, j, P).length) h += '<button data-stone="' + t + ':' + j + '">auf ' + esc(P[m.id].name) + '</button>'; });
    }
    h += '</div>';
  }
  if (!r.team.length) h += '<p class="muted">Noch keine Karten.</p>';
  for (const [j, m] of r.team.entries()) {
    const c = P[m.id], f = clFighter(s, m);
    if (!c || !f) { h += '<div class="clRow"><div class="muted">Kartenwerte werden geladen …</div></div>'; continue; }
    const dead = clFightOn && clDead.has(m.id);
    h += '<div class="clRow' + (dead ? ' dead' : '') + '"><span class="imgWrap">' + clImg(c, m.shiny, true) + (dead ? '<span class="deadSkull">💀</span>' : '') + '</span><div><b>' + esc(c.name) + '</b> <span class="muted">Lv ' + m.level + (m.shiny ? ' · ✨ schillernd' : '') + (c.stars ? ' · ' + '★'.repeat(c.stars) : '') + '</span>' +
      (m.item && CL.ITEMS[m.item] ? ' <button class="itemBtn' + (clMvOpen === 'it:' + j ? ' on' : '') + '" data-mvi="it:' + j + '" title="' + esc(CL.ITEMS[m.item].n) + '" aria-label="Item: ' + esc(CL.ITEMS[m.item].n) + '">' + ClArt.itemIcon(m.item) + '</button>' : '') +
      (m.item && CL.ITEMS[m.item] && clMvOpen === 'it:' + j ? '<div class="itemLine"><b>' + esc(CL.ITEMS[m.item].n) + '</b> <span class="muted">' + esc(CL.ITEMS[m.item].d) + '</span></div>' : '') + // Erklärung nur nach Antippen
      '<div class="st">' + esc(TYPE_DE[c.type] || c.type) + ' · KP ' + f.maxHp + ' · <span class="cst" title="Schaden pro Angriff">' + ClArt.statIcon('dmg') + Math.round(f.dmg / Battle.DMG_SCALE) + '</span> <span class="cst" title="K.o.s insgesamt">' + ClArt.statIcon('ko') + (m.kos || 0) + '</span> <span class="cst" title="K.o.s bis zum nächsten Level">' + ClArt.statIcon('lvl') + (m.kp || 0) + '/' + CL.kosNeeded(m.level, m.shiny) + '<i class="lvBar"><i style="width:' + Math.min(100, Math.round((m.kp || 0) / CL.kosNeeded(m.level, m.shiny) * 100)) + '%"></i></i></span></div>' +
      '<div>' + f.moves.map((mv, i) => clMvBtn(mv, j + ':' + i)).join('') + '</div>' +
      f.moves.map((mv, i) => clMvOpen === j + ':' + i ? clMvInfo(mv, f.mew) : '').join('') +
      (clFightOn ? '' : clBankSwap != null ? '<button class="bankBtn swap" data-swap="' + j + '">⇄ hier tauschen</button>' : (r.bank || []).length < CL.MAX_BANK && r.team.length > 1 ? '<button class="bankBtn ball" data-tobank="' + j + '" title="Auf die Bank legen" aria-label="Auf die Bank legen">' + ClArt.ball() + '</button>' : '') + '</div></div>';
  }
  // Bank: bis zu 3 ruhende Karten (kämpfen nicht)
  const bank = r.bank || [];
  h += '<div class="clBank"><h3 class="btH">' + ClArt.ball('ballHead') + ' ' + bank.length + '/' + CL.MAX_BANK + ' <span class="muted">· ruht, kämpft nicht</span></h3>';
  if (!bank.length) h += '<p class="muted" style="font-size:12px">Leer. Tippe beim Pokémon auf den Pokéball, um es hier aufzuheben.</p>';
  h += '<div class="bankGrid">' + bank.map((m, bi) => { // kleine Kacheln, alle nebeneinander
    const c = P[m.id] || { name: m.id };
    return '<div class="bankTile">' + clImgItem(c, m) + '<b>' + esc(c.name) + '</b><span class="muted">Lv ' + m.level + (m.shiny ? ' ✨' : '') + '</span>' +
      (clFightOn ? '' : clBankSwap === bi ? '<button class="bankBtn" data-swapcancel="1">Abbrechen</button>'
        : '<button class="bankBtn" data-frombank="' + bi + '">' + (r.team.length < CL.MAX_TEAM ? '↑ Team' : '⇄ Tausch') + '</button>') + '</div>';
  }).join('') + '</div>';
  if (clBankSwap != null && !clFightOn) h += '<div class="muted" style="font-size:12px;margin-top:4px">Wähle oben „⇄ hier tauschen“ bei der Karte, die in den Pokéball geht.</div>';
  h += '</div>';
  const ld = r.lastDmg;
  if (!clFightOn && ld?.list?.length) { // Schaden deiner Karten im letzten Kampf
    const mx = Math.max(1, ...ld.list.map(x => x.d)), sum = ld.list.reduce((a, x) => a + x.d, 0);
    h += '<div class="clDmg"><h3 class="btH">' + ClArt.statIcon('dmg', 'statIco big') + ' Schaden letzter Kampf <span class="muted">· Stufe ' + ld.stage + ' · ' + (ld.won ? 'Sieg' : 'Niederlage') + ' · gesamt ' + sum.toLocaleString('de-DE') + '</span></h3>' +
      ld.list.map(x => { const c = P[x.id] || { name: x.id };
        return '<div class="dmgRow">' + clImg(c, false, true) + '<div class="g"><div><b>' + esc(c.name) + '</b>' + (x.ko ? ' <span class="muted">💀</span>' : '') + (x.k ? ' <span class="cst" title="besiegte Gegner">' + ClArt.statIcon('ko') + x.k + '</span>' : '') +
          '<b class="n">' + x.d.toLocaleString('de-DE') + '</b></div><i style="width:' + Math.round(x.d / mx * 100) + '%"></i></div></div>'; }).join('') + '</div>';
  }
  if (!clFightOn) h += '<button id="clReset" class="ghost" style="margin-top:14px;width:100%">Cardlocke-Fortschritt löschen</button>';
  $('clOver').innerHTML = h;
}
function clCardBtn(c, attr, tag, shiny, sub) {
  return '<button class="clCard ' + clRar(c) + (shiny ? ' shiny' : '') + '" ' + attr + '>' + (tag ? '<span class="clTag">' + tag + '</span>' : '') + clImg(c, shiny) +
    '<b>' + esc(c.name) + '</b><span class="muted" style="font-size:11px">' + esc(TYPE_DE[c.type] || c.type) + ' · KP ' + c.hp + ' · ' + Battle.effDmg(c) + '</span>' + (sub ? '<span class="muted" style="font-size:11px">' + sub + '</span>' : '') + '</button>';
}
function clTeamList(s, attr, filter) {
  const P = clPoolMap(s), r = s.cardlocke;
  return '<div class="clList">' + r.team.map((m, j) => {
    if (filter && !filter(m, j)) return '';
    const c = P[m.id] || { name: m.id };
    return '<button ' + attr + '="' + j + '">' + clImgItem(c, m) + '<span><b>' + esc(c.name) + '</b> <span class="muted">Lv ' + m.level + (m.shiny ? ' ✨' : '') + (m.item && CL.ITEMS[m.item] ? ' · trägt ' + esc(CL.ITEMS[m.item].n) : '') + '</span><br><span class="muted" style="font-size:12px">' +
      (m.moves || [null]).map(mv => mv ? clMvName(mv) : (clFighter(s, { ...m, moves: [null] })?.def.n || '')).join(' · ') + '</span></span></button>';
  }).join('') + '</div>';
}
// Arenakampf: Karten aus Team und Pokéball wählen (so viele, wie der Arenaleiter Pokémon hat)
function clGymPickList(s) {
  const P = clPoolMap(s), r = s.cardlocke, pk = r.gym.pick || [], full = pk.length >= CL.gymNeed(r);
  const row = (m, where) => { const c = P[m.id] || { name: m.id }, on = pk.includes(m.id);
    return '<button class="gymPick' + (on ? ' on' : '') + '" data-gympick="' + esc(m.id) + '"' + (!on && full ? ' disabled' : '') + '>' + clImgItem(c, m) + '<span><b>' + esc(c.name) + '</b> <span class="muted">Lv ' + m.level + (m.shiny ? ' ✨' : '') + ' · ' + where + '</span></span><span class="gymChk">' + (on ? '✔' : '') + '</span></button>'; };
  return '<div class="clList">' + r.team.map(m => row(m, 'Team')).join('') + (r.bank || []).map(m => row(m, 'Pokéball')).join('') + '</div>';
}
function clRender() {
  const s = cur; if (!s || $('clPanel').hidden) return;
  const r = s.cardlocke, P = clPoolMap(s);
  clOverview(s);
  if (clFightOn) { $('clPanel').innerHTML = ''; clPopSet(''); return; }
  let h = clMsg ? '<div class="clMsg ' + (clMsg.cls || '') + '">' + clMsg.html + '</div>' : '';
  if (!r || r.phase === 'over') {
    if (r && r.phase === 'over') h += '<h3>Run vorbei auf Stufe ' + r.stage + '</h3><p class="muted">' + r.wins + ' Kämpfe gewonnen · Rekord Stufe ' + (s.clBest || 0) + '</p>';
    h += '<h3>Neuer Run</h3><div class="clList">' +
      '<button data-mode="normal"><span><b>Normal</b><br><span class="muted" style="font-size:12px">K.o. gilt nur für den Kampf. 2 Niederlagen werfen dich auf die letzte Zehnerstufe zurück, die 3. beendet den Run.</span></span></button>' +
      '<button data-mode="nuzlocke"><span><b>Nuzlocke</b><br><span class="muted" style="font-size:12px">K.o.-Karten sind für immer weg. Eine Niederlage beendet den Run.</span></span></button></div>';
  } else if (!clReady()) h += '<p class="muted">' + esc(clLoadInfo || 'Lade Kartenwerte …') + '</p>';
  else if (r.phase === 'pick') {
    if (!r.offer || r.offer.some(o => !P[o.id])) { CL.makeOffer(r, clRanked, Math.random, new Set(s.scans.map(x => x.cardId).filter(Boolean))); save(); } // gescannte Karten +10 %
    let p = ''; // Kartenwahl als Pop-up über dem Kampffeld
    if (clPick != null) {
      const o = r.offer[clPick];
      const bk = r.bank || [];
      p = '<h3>Dein Team ist voll</h3><p class="muted">Welche Karte gibst du für ' + esc(P[o.id].name) + ' ab?' + (bk.length < CL.MAX_BANK ? ' Sie kommt in den Pokéball (' + bk.length + '/' + CL.MAX_BANK + ').' : ' Der Pokéball ist voll, sie geht für immer.') + '</p>' + clTeamList(s, 'data-rel') +
        (bk.length ? '<p class="muted" style="margin:8px 0 2px">' + ClArt.ball('msgIco') + ' Im Pokéball – abgeben, dann kommt ' + esc(P[o.id].name) + ' hinein:</p><div class="clList">' +
          bk.map((m, bi) => { const c = P[m.id] || { name: m.id }; return '<button data-relbank="' + bi + '">' + clImgItem(c, m) + '<span><b>' + esc(c.name) + '</b> <span class="muted">Lv ' + m.level + (m.shiny ? ' ✨' : '') + (m.item && CL.ITEMS[m.item] ? ' · trägt ' + esc(CL.ITEMS[m.item].n) : '') + '</span></span></button>'; }).join('') + '</div>' : '') +
        ((r.bank || []).length < CL.MAX_BANK ? '<button class="pri" id="clToBank">' + ClArt.ball('msgIco') + ' ' + esc(P[o.id].name) + ' in den Pokéball (' + (r.bank || []).length + '/' + CL.MAX_BANK + ')</button>' : '') + '<button id="clCancel">Abbrechen</button>';
    } else {
      p = '<h3>' + (r.team.length ? 'Wähle eine Karte' : 'Wähle deine erste Karte') + '</h3><div class="clCards">' +
        r.offer.map((o, i) => clCardBtn(P[o.id], 'data-pick="' + i + '"', r.team.some(m => m.id === o.id) ? 'Level-Up' : '', o.shiny, o.shiny ? '✨ schillernd' : '')).join('') + '</div>' +
        (r.rerolls > 0 ? '<button id="clReroll">🎲 Neu ziehen (' + r.rerolls + ' übrig)</button>' : '') +
        (r.team.length ? '<button id="clSkip">Überspringen</button>' : '');
    }
    $('clPanel').innerHTML = h; clPopSet(p); return;
  } else if (r.phase === 'boost' && r.boost) { // Teambooster: groß als Pop-up, 2 zur Wahl
    const bs = r.boost, first = !bs.seen; let p = '';
    if (bs.candy) p = '<div class="boostHead">' + clBoostIcon({ k: 'candy' }, 'boostBig') + '</div><h3>Sonderbonbons: noch ' + bs.candy + '</h3><p class="muted">Tippe eine Karte an: +1 Level pro Bonbon. Du kannst auch mehrere an dieselbe geben.</p>' + clTeamList(s, 'data-candy');
    else if (bs.tm) {
      const d = Battle.atk(bs.tm.k, bs.tm.tier, bs.tm.v);
      p = '<div class="boostHead">' + clBoostIcon({ k: 'tm', move: bs.tm }, 'boostBig') + '</div><h3>TM: ' + esc(d.n) + '</h3><p class="muted"><span class="mv"><i style="background:' + Battle.COL[bs.tm.k] + '"></i>' + esc(KEY_DE[bs.tm.k] || bs.tm.k) + ' · ' + '★'.repeat(bs.tm.tier) + '</span></p>' +
        '<ul class="mvInfo">' + Battle.describe({ k: bs.tm.k, tier: bs.tm.tier, ...d }).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
      if (clTmRepl != null && r.team[clTmRepl]) { const m = r.team[clTmRepl];
        p += '<p>Welche Attacke von ' + esc(P[m.id]?.name || '') + ' soll ' + esc(d.n) + ' ersetzen?</p><div class="clList">' + m.moves.map((mv, i) => '<button data-tmrepl="' + i + '">' + esc(mv ? clMvName(mv) : clFighter(s, { ...m, moves: [null] })?.def.n || '') + '</button>').join('') + '</div><button id="clTmBack">Andere Karte</button>';
      } else p += '<p>Welche Karte lernt sie? Mew lernt keine Attacken.</p>' + clTeamList(s, 'data-tmlearn', (m, j) => CL.canLearn(r, j, P));
    } else {
      p = '<div class="evKicker">🏆 Teambooster! 🏆</div><p class="muted" style="text-align:center">Such dir einen aus. Er gilt für den ganzen Run.</p><div class="boostPick">' +
        bs.offer.map((b, i) => '<button data-boost="' + i + '">' + clBoostIcon(b, 'boostBig') + '<b>' + esc(clBoostName(b)) + '</b><span class="muted">' + esc(clBoostDesc(b)) + '</span></button>').join('') + '</div>';
    }
    if (first) { bs.seen = true; save(); }
    $('clPanel').innerHTML = h; clPopSet(p, first); return;
  } else if (r.phase === 'boost') { r.phase = 'pick'; save(); return clRender(); }
  else if (r.phase === 'event' && r.event) { // Event: überraschend als Pop-up über dem Kampffeld
    const e = r.event, first = !e.seen, spun = e.type === 'wheel' && e.spin;
    const body = clEventHtml(s, r, P), art = e.type === 'stone' && e.stone ? '<div class="stoneFound">' + ClArt.stone(e.stone, 'stoneBig') + '</div>' : ClArt.eventArt(e.type); // Stein-Event zeigt den gefundenen Stein
    let p = (spun ? '' : '<div class="evKicker">✨ Überraschung! ✨</div><div class="evArt">' + art + '</div>') + body;
    if (first && r.event) { e.seen = true; save(); }
    $('clPanel').innerHTML = h; clPopSet(p, first); return;
  } else if (r.phase === 'event') { CL.endEvent(r); save(); return clRender(); }
  else if (r.phase === 'fight' && r.arenaChoice) { // Wegekreuz: Arena wählen
    const p = '<div class="boostHead">' + clBoostIcon({ k: 'cross' }, 'boostBig') + '</div><h3>Wegekreuz</h3><p class="muted">Die Arena wechselt. Wohin geht es?</p><div class="boostPick">' +
      r.arenaChoice.map(id => { const a = Battle.ARENAS[id]; return '<button data-arena="' + id + '"><span class="arenaEm">' + a.em + '</span><b>' + esc(a.n) + '</b><span class="muted">' + clArenaTags(a) + '</span></button>'; }).join('') + '</div>';
    $('clPanel').innerHTML = h; clPopSet(p, true); return;
  }
  else if (r.phase === 'fight') {
    if (r.gymNext) { CL.chooseGym(r, clRanked, Math.random); save(); }
    if (r.gym && !r.gym.n) { r.gym.n = CL.GYM_MIN + Math.floor(Math.random() * (CL.GYM_MAX - CL.GYM_MIN + 1)); r.gym.pick = []; save(); } // alter Spielstand
    const c = CL.curve(r.stage), n = r.elite ? 1 : r.gym ? (r.gym.n || Math.min(CL.MAX_FOES, c.n + 1)) : c.n, lv = r.elite ? CL.eliteLevel(c.lvl) : r.gym ? c.lvl + 1 : c.lvl;
    if (r.elite) h += '<div class="clGym clElite"><div class="em">👹</div><div class="muted">Stufe ' + r.stage + '</div><h3>Elite-Pokémon!</h3><p class="muted">1 Gegner · Level ' + lv + ' · doppelte KP · 2 Attacken · −10 % Abklingzeit</p></div>';
    else if (r.gym) {
      const g = CL.GYMS[r.gym.type];
      h += '<div class="clGym"><div class="em">' + g.emoji + '</div><div class="muted">Arenakampf · ' + esc(TYPE_DE[r.gym.type]) + '</div><h3>' + esc(g.name) + ', ' + esc(g.title) + '</h3><p>„' + esc(g.quote) + '“</p>' +
        '<p class="muted">' + n + ' Pokémon vom Typ ' + esc(TYPE_DE[r.gym.type]) + ' · Level ' + lv + ' · welche, verrät ' + esc(g.name) + ' nicht</p></div>';
      const need = CL.gymNeed(r), got = (r.gym.pick || []).length;
      h += '<p><b>Wähle ' + need + (need === 1 ? ' Pokémon' : ' Pokémon') + '</b> aus Team oder Pokéball (' + got + '/' + need + ')' + (need < n ? '. Mehr Karten hast du nicht.' : '.') + ' Nur wer kämpft, steigt bei einem Sieg ein Level.</p>' + clGymPickList(s);
    } else h += '<h3>Stufe ' + r.stage + '</h3><p class="muted">' + n + (n === 1 ? ' Gegner' : ' Gegner') + ' · Level ' + lv + '</p>';
    const ar = Battle.ARENAS[r.arena || 'classic'];
    h += '<p class="arenaTag">' + ar.em + ' Arena: <b>' + esc(ar.n) + '</b> · ' + clArenaTags(ar) + '</p>';
    h += r.gym ? (CL.gymReady(r) ? '<button class="pri" id="clGo" style="width:100%">Kampf starten</button>' : '<button class="pri" id="clGo" style="width:100%" disabled>Erst ' + CL.gymNeed(r) + ' Pokémon wählen</button>')
      : r.team.length ? '<button class="pri" id="clGo" style="width:100%">Kampf starten</button>' : '<p class="muted">Kein Pokémon mehr im Team.</p>';
  }
  $('clPanel').innerHTML = h; clPopSet('');
}
const clArenaTags = ar => (ar.fall ? 'Absturz am Rand' : 'Wände, kein Absturz') + ((ar.haz || []).some(z => z.k === 'lava') ? ' · Lava!' : (ar.haz || []).some(z => z.k === 'swamp') ? ' · Sumpf' : (ar.haz || []).some(z => z.k === 'shallow') ? ' · Flachwasser bremst' : (ar.haz || []).some(z => z.k === 'spikes') ? ' · Stachelfallen' : '') + (ar.grass ? ' · hohes Gras' : '') + ((ar.obst || []).length ? ' · zerstörbare Hindernisse' : '') + (ar.kb ? ' · rutschig' : '');
function clPopSet(html, reveal) { // Pop-up zeigt das Kampffeld darunter; reveal = überraschender Auftritt
  const pop = $('clPop'); pop.innerHTML = html; pop.hidden = !html;
  pop.classList.toggle('reveal', !!(html && reveal));
  if (html) { $('btCanvas').hidden = false; pop.scrollTop = 0; }
  else if (!clFightOn && !$('clPanel').hidden) $('btCanvas').hidden = true;
}
function clEventHtml(s, r, P) {
  const e = r.event; let h = '';
  if (e.type === 'trader') {
    if (!e.offer) { e.offer = CL.trader(r, clRanked, Math.random); save(); }
    const o = e.offer; if (!o || !r.team[o.give]) { CL.endEvent(r); save(); return '<p class="muted">Der Händler ist weitergezogen.</p><button id="clNext">Weiter</button>'; }
    const give = P[r.team[o.give].id], get = P[o.get];
    h += '<h3>🧳 Pokémon-Händler</h3><p class="muted">„Psst! Ich tausche dir ' + esc(get.name) + ' gegen dein ' + esc(give.name) + '. Gleiches Level, versprochen.“</p>' +
      '<div class="clCards">' + clCardBtn(give, 'disabled', 'gibst', r.team[o.give].shiny, 'Lv ' + o.level) + '<div style="align-self:center;text-align:center;font-size:28px">⇄</div>' + clCardBtn(get, 'disabled', 'bekommst', false, 'Lv ' + o.level) + '</div>' +
      '<div class="clBtns"><button class="pri" id="clYes">Tauschen</button><button id="clNo">Ablehnen</button></div>';
  } else if (e.type === 'stone') {
    if (!e.stone) { e.stone = CL.stoneType(clRanked, Math.random); CL.addStone(r, e.stone); save(); }
    h += '<h3>' + esc(CL.STONES[e.stone]) + ' gefunden!</h3><p class="muted">Er liegt jetzt in deinem Beutel. Damit entwickelst du eine ' + esc(TYPE_DE[e.stone]) + '-Karte normaler Seltenheit zur nächsten Stufe, wenn es die in deinen Sets gibt. Einsetzen kannst du ihn unten in der Übersicht.</p><button class="pri" id="clNext">Weiter</button>';
  } else if (e.type === 'attack') {
    if (!e.move) { e.move = CL.randomMove(Math.random); save(); }
    const d = Battle.atk(e.move.k, e.move.tier, e.move.v);
    h += '<h3>📜 Neue Attacke: ' + esc(d.n) + '</h3><p class="muted"><span class="mv"><i style="background:' + Battle.COL[e.move.k] + '"></i>' + esc(KEY_DE[e.move.k] || e.move.k) + ' · Stufe ' + '★'.repeat(e.move.tier) + '</span></p>' +
      '<ul class="mvInfo">' + Battle.describe({ k: e.move.k, tier: e.move.tier, ...d }).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    if (clLearn != null && r.team[clLearn]) {
      const m = r.team[clLearn];
      h += '<p>Welche Attacke von ' + esc(P[m.id]?.name || '') + ' soll ' + esc(d.n) + ' ersetzen?</p><div class="clList">' +
        m.moves.map((mv, i) => '<button data-repl="' + i + '">' + esc(mv ? clMvName(mv) : clFighter(s, { ...m, moves: [null] })?.def.n || '') + '</button>').join('') + '</div><button id="clCancel">Andere Karte</button>';
    } else h += '<p>Welche Karte lernt sie? Jede Karte kann höchstens 2 Attacken. Mew nutzt immer zufällige Attacken und lernt keine.</p>' + clTeamList(s, 'data-learn', (m, j) => CL.canLearn(r, j, P)) + '<button id="clNo">Ablehnen</button>';
  } else if (e.type === 'wonder') {
    if (e.result) {
      const c = P[e.result.id];
      h += '<h3>🎁 Wundertausch</h3><p>Du bekommst:</p><div class="clCards">' + clCardBtn(c, 'disabled', 'neu', e.result.shiny, 'Lv ' + e.result.level + (e.result.shiny ? ' · ✨' : '')) + '</div><button class="pri" id="clNext">Weiter</button>';
    } else h += '<h3>🎁 Wundertausch</h3><p class="muted">Gib eine Karte ab und bekomm eine zufällige aus deinen Sets, egal wie stark. Das Level bleibt.</p>' + clTeamList(s, 'data-wonder') + '<button id="clNo">Ablehnen</button>';
  } else if (e.type === 'wheel') {
    if (!e.spin) h += '<h3>🎡 Glücksrad!</h3><p class="muted">Setz eine Karte aufs Rad: +1 Level, +2 Level, −1 Level (mindestens Level 1) oder 💀 – dann verlässt die Karte deine Cardlocke. Jedes Feld ist gleich groß.</p>' +
      clTeamList(s, 'data-wheel') + '<button id="clNo">Nicht drehen</button>';
    else {
      const sp = e.spin, nm = esc(sp.name || ''), spinNow = !e.spinShown;
      const txt = { up1: ClArt.statIcon('lvl', 'msgIco') + ' +1 Level! ' + nm + ' ist jetzt Level ' + sp.level + '.', up2: ClArt.statIcon('lvl', 'msgIco') + ClArt.statIcon('lvl', 'msgIco') + ' +2 Level! ' + nm + ' ist jetzt Level ' + sp.level + '.', down1: '⬇️ −1 Level. ' + nm + ' ist jetzt Level ' + sp.level + '.', skull: '💀 Totenkopf! ' + nm + ' verlässt deine Cardlocke.' }[sp.res];
      h += '<h3>🎡 ' + nm + ' dreht das Rad …</h3>' + ClArt.wheel(ClArt.wheelAngle(sp.seg, sp.jit || 0), spinNow) +
        '<div class="wheelRes ' + sp.res + (spinNow ? ' late' : '') + '"><p>' + txt + '</p><button class="pri" id="clNext">Weiter</button></div>';
      if (spinNow) { e.spinShown = true; save(); }
    }
  } else if (e.type === 'shop') {
    if (!e.items) { e.items = CL.shopOffer(r, Math.random); save(); }
    if (e.pick && CL.ITEMS[e.pick]) {
      const it = CL.ITEMS[e.pick];
      h += '<h3>🛍️ ' + esc(it.n) + '</h3><p class="muted">Wer soll es tragen? Jede Karte trägt höchstens ein Item, ein altes wird ersetzt.</p>' + clTeamList(s, 'data-buy') + '<button id="clItemBack">Anderes Item</button>';
    } else h += '<h3>🛍️ Shop</h3><p class="muted">Such dir einen Gegenstand aus. Kostet nichts!</p><div class="shopItems">' +
      e.items.map(k => '<button data-item="' + k + '">' + ClArt.itemIcon(k, 'shopIco') + '<b>' + esc(CL.ITEMS[k].n) + '</b><span class="muted">' + esc(CL.ITEMS[k].d) + '</span></button>').join('') + '</div><button id="clNo">Nichts nehmen</button>';
  } else { CL.endEvent(r); save(); h += '<button id="clNext">Weiter</button>'; }
  return h;
}
function clStartFight() {
  const s = cur, r = s.cardlocke, P = clPoolMap(s);
  const mew = c => /^mew$/i.test(Recog.speciesName(String(c.en || c.name || '')).trim());
  const mk = (id, i, extra) => { const c = P[id]; return c ? { ...c, id: extra.team + i + ':' + id, cid: id, owner: '', mew: mew(c), ...extra } : null; };
  const boostK = CL.energyBoost(r), pika = CL.hasBoost(r, 'pika');
  if (r.gym && !CL.gymReady(r)) return clRender();
  const fighters = r.gym ? r.gym.pick.map(id => [...r.team, ...(r.bank || [])].find(m => m.id === id)).filter(Boolean) : r.team;
  const own = fighters.map((m, i) => mk(m.id, i, { team: 'p', level: m.level, shiny: m.shiny, moves: m.moves, item: m.item, boostK, pika: pika && clIsPika(P[m.id]) })).filter(Boolean);
  const foes = CL.enemies(r, clRanked, Math.random).map((e, i) => mk(e.id, i, { team: 'e', level: e.level, moves: e.moves || null, elite: !!e.elite, hpMul: e.hpMul || 1 })).filter(Boolean);
  if (!own.length || !foes.length) { clMsg = { html: 'Kartenwerte fehlen noch. Kurz warten und nochmal versuchen.', cls: 'lose' }; clRender(); return; }
  clFightOn = true; clMsg = null; clDead = new Set(); clRender();
  $('btCanvas').hidden = false; $('btLog').textContent = r.gym ? CL.GYMS[r.gym.type].name + ' schickt ' + foes.length + ' Pokémon in den Ring!' : r.elite ? '⚠️ Elite-' + foes[0].name + ' betritt den Ring!' : '';
  const sim = new Battle.Sim([...own, ...foes], Math.random, { teams: true, arena: r.arena || 'classic' });
  let lastInfo = 0;
  arena = new Battle.Arena($('btCanvas'), sim, {
    onFrame(sm) {
      const now = performance.now(); if (now - lastInfo < 250) return; lastInfo = now;
      const al = sm.alive(); $('btInfo').textContent = 'Stufe ' + r.stage + ' · Dein Team ' + al.filter(f => f.team === 'p').length + ' · Gegner ' + al.filter(f => f.team === 'e').length;
    },
    onKo(ev) {
      if (r.mode === 'nuzlocke' && ev.b.team === 'p') { clDead.add(ev.b.cid); clOverview(s); } // Totenkopf sofort aufs Bild
      $('btLog').textContent = (ev.b.team === 'p' ? '💔 ' : '') + (ev.fall ? ev.b.name + ' stürzt aus dem Ring' : ev.a && ev.a !== ev.b ? ev.a.name + ' besiegt ' + ev.b.name : ev.b.name + ' ist erledigt');
    },
    ghosts: r.mode === 'nuzlocke',
    onEnd(sm) { if (cur === s && clActiveFor === s) clFightEnd(s, sm); }
  });
  arena.speed = btSpeed; window.__lastSpeed = btSpeed; arena.start();
  setTimeout(() => $('btCanvas').scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
}
function clFightEnd(s, sm) {
  const r = s.cardlocke; clFightOn = false; if (arena) arena.stop(); arena = null; // Zeichenschleife beenden
  const mine = [...sm.alive(), ...sm.ko].filter(f => f.team === 'p'), stage = r.stage, gym = r.gym && CL.GYMS[r.gym.type];
  r.lastDmg = { stage, won: sm.winTeam === 'p', list: mine.map(f => ({ id: f.cid, d: Math.round(f.dealt || 0), k: f.kills || 0, ko: !f.alive })).sort((a, b) => b.d - a.d) }; // verursachter Schaden
  if (sm.winTeam === 'p') {
    const kills = {}; for (const f of mine) kills[f.cid] = (kills[f.cid] || 0) + (f.kills || 0);
    const lost = mine.filter(f => !f.alive).map(f => f.cid);
    const names = lost.map(id => clPoolMap(s)[id]?.name).filter(Boolean);
    const PM = clPoolMap(s), wr = CL.afterWin(r, { ko: lost, kills, types: [...r.team, ...(r.bank || [])].map(m => PM[m.id]?.type).filter(Boolean), pika: clRanked.some(clIsPika) }, Math.random), ups = {}, arNew = !r.arenaChoice && wr.arenaChanged && Battle.ARENAS[wr.arenaChanged]; for (const id of wr.levelUps || []) ups[id] = (ups[id] || 0) + 1;
    const rr = CL.grantRerolls(r, (s.sets || []).length); // je Zehnerstufe 1 pro Set der Session
    s.clBest = Math.max(s.clBest || 0, r.best);
    clMsg = { cls: 'win', html: '<b>Sieg! Stufe ' + stage + ' geschafft.</b>' + (gym ? '<br>' + esc(gym.emoji) + ' ' + esc(gym.name) + ': „' + esc(gym.win) + '“<br>Du bekommst den ' + esc(gym.badge) + '. Deine ' + mine.length + ' Kämpfer steigen ein Level.' : '') +
      (r.mode === 'nuzlocke' && names.length ? '<br>💀 Für immer verloren: ' + esc(names.join(', ')) : '') +
      Object.entries(ups).map(([id, n]) => '<br>' + ClArt.statIcon('lvl', 'msgIco') + ' ' + esc(clPoolMap(s)[id]?.name || '') + ' steigt durch K.O.s ' + (n > 1 ? n + ' Level' : 'ein Level') + ' auf (Lv ' + ([...r.team, ...(r.bank || [])].find(m => m.id === id)?.level || '') + ').').join('') +
      (rr ? '<br>🎲 +' + rr + '× Neu ziehen für die Kartenwahl (jetzt ' + r.rerolls + ').' : '') +
      (arNew ? '<br>' + arNew.em + ' Arenawechsel! Ab jetzt kämpfst du in: <b>' + esc(arNew.n) + '</b>.' : '') + (r.arenaChoice ? '<br>' + clBoostIcon({ k: 'cross' }, 'msgIco') + ' Arenawechsel! Am Wegekreuz wählst du gleich die nächste Arena.' : '') +
      (wr.boost ? '<br>🏆 Teambooster freigeschaltet!' : '') };
  } else {
    const arOld = r.arena, out = CL.afterLoss(r, Math.random), arNew = r.arena !== arOld && Battle.ARENAS[r.arena], cross = !!r.arenaChoice && out !== 'over';
    clMsg = { cls: 'lose', html: '<b>Niederlage auf Stufe ' + stage + '.</b>' + (gym ? '<br>' + esc(gym.emoji) + ' ' + esc(gym.name) + ': „' + esc(gym.lose) + '“' : '') +
      (arNew && out !== 'over' ? '<br>' + arNew.em + ' Arenawechsel! Nächster Kampf in: <b>' + esc(arNew.n) + '</b>.' : '') + (cross ? '<br>' + clBoostIcon({ k: 'cross' }, 'msgIco') + ' Arenawechsel! Am Wegekreuz wählst du die nächste Arena.' : '') + (out === 'over' ? '<br>Der Run ist vorbei.' : '<br>Zurück auf Stufe ' + r.stage + '. Noch ' + (CL.maxLosses(r) - r.losses) + (CL.maxLosses(r) - r.losses === 1 ? ' Niederlage' : ' Niederlagen') + ' bis zum Ende.') };
  }
  save();
  $('btCanvas').hidden = true; $('btInfo').textContent = '';
  clRender();
  setTimeout(() => $('clPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}
$('clPop').onclick = e => $('clPanel').onclick(e);
$('clPanel').onclick = e => {
  const s = cur, r = s?.cardlocke, b = e.target.closest('button'); if (!b || !s) return;
  const P = clPoolMap(s), d = b.dataset;
  clMsg = null; // jede Aktion ersetzt die alte Meldung
  if (d.mode) { s.cardlocke = CL.newRun(d.mode); save(); return clRender(); }
  if (!r) return;
  if (b.id === 'clGo') return clStartFight();
  if (d.gympick != null) { CL.toggleGymPick(r, d.gympick); save(); return clRender(); }
  if (d.pick != null) {
    const o = r.offer[+d.pick], res = CL.applyPick(r, o);
    if (res === 'needRelease') clPick = +d.pick;
    else clMsg = { html: res === 'levelup' ? ClArt.statIcon('lvl', 'msgIco') + ' ' + esc(P[o.id].name) + ' steigt auf Level ' + [...r.team, ...(r.bank || [])].find(m => m.id === o.id).level + (o.shiny ? ' und schillert jetzt ✨' : '') + '.' : esc(P[o.id].name) + ' ist jetzt in deinem Team.' };
  } else if (d.rel != null && clPick != null) {
    const o = r.offer[clPick], old = P[r.team[+d.rel].id]?.name || '';
    const res = CL.applyPick(r, o, +d.rel); clPick = null;
    clMsg = { html: res === 'replacedToBank' ? ClArt.ball('msgIco') + ' ' + esc(old) + ' kommt in den Pokéball, ' + esc(P[o.id].name) + ' ins Team.' : esc(old) + ' geht, ' + esc(P[o.id].name) + ' kommt ins Team.' };
  } else if (d.relbank != null && clPick != null) {
    const o = r.offer[clPick], old = P[(r.bank || [])[+d.relbank]?.id]?.name || '';
    CL.applyPick(r, o, null, false, +d.relbank); clPick = null; clMsg = { html: esc(old) + ' geht, ' + esc(P[o.id].name) + ' kommt in den Pokéball.' };
  } else if (b.id === 'clToBank' && clPick != null) {
    const o = r.offer[clPick]; CL.applyPick(r, o, null, true); clPick = null; clMsg = { html: esc(P[o.id].name) + ' liegt jetzt auf der Bank.' };
  } else if (b.id === 'clCancel') { clPick = null; clLearn = null; }
  else if (b.id === 'clSkip') CL.skipPick(r);
  else if (d.wheel != null && r.event?.type === 'wheel' && !r.event.spin) { // Glücksrad drehen
    const nm = P[r.team[+d.wheel]?.id]?.name || '', res = CL.spinWheel(r, +d.wheel, Math.random);
    if (res) r.event.spin = { ...res, name: nm, jit: Math.round((Math.random() - 0.5) * 60) };
  } else if (d.item && r.event?.type === 'shop') {
    if (CL.ITEMS[d.item]?.life) { CL.buyItem(r, d.item); clMsg = { cls: 'win', html: '❤️ Herz gekauft! Du hast jetzt ein Leben mehr.' }; CL.endEvent(r); }
    else r.event.pick = d.item;
  } else if (b.id === 'clItemBack' && r.event) r.event.pick = null;
  else if (d.buy != null && r.event?.pick) {
    const m = r.team[+d.buy], prev = m?.item, k = r.event.pick;
    if (CL.buyItem(r, k, +d.buy)) { clMsg = { html: ClArt.itemIcon(k, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' trägt jetzt ' + esc(CL.ITEMS[k].n) + (prev && prev !== k ? ' (statt ' + esc(CL.ITEMS[prev]?.n || '') + ')' : '') + '.' }; CL.endEvent(r); }
  }
  else if (d.boost != null && r.phase === 'boost' && r.boost) {
    const bo = r.boost.offer[+d.boost];
    if (bo && CL.chooseBoost(r, +d.boost) && !r.boost?.candy && !r.boost?.tm) clMsg = { cls: 'win', html: clBoostIcon(bo, 'msgIco') + ' <b>' + esc(clBoostName(bo)) + '</b>: ' + esc(clBoostDesc(bo)) };
  } else if (d.candy != null && r.boost?.candy) {
    const m = r.team[+d.candy]; if (m && CL.useCandy(r, +d.candy)) clMsg = { html: clBoostIcon({ k: 'candy' }, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' steigt auf Level ' + m.level + '.' };
  } else if (d.tmlearn != null && r.boost?.tm) {
    const j = +d.tmlearn, mv = r.boost.tm;
    if (CL.useTm(r, j, null, P)) clMsg = { html: clBoostIcon({ k: 'tm', move: mv }, 'msgIco') + ' ' + esc(P[r.team[j].id]?.name || '') + ' lernt ' + esc(clMvName(mv)) + '.' }; else if (CL.canLearn(r, j, P)) clTmRepl = j;
  } else if (d.tmrepl != null && clTmRepl != null && r.boost?.tm) {
    const j = clTmRepl, mv = r.boost.tm; if (CL.useTm(r, j, +d.tmrepl, P)) clMsg = { html: clBoostIcon({ k: 'tm', move: mv }, 'msgIco') + ' ' + esc(P[r.team[j].id]?.name || '') + ' lernt ' + esc(clMvName(mv)) + '.' }; clTmRepl = null;
  } else if (b.id === 'clTmBack') clTmRepl = null;
  else if (d.arena && r.arenaChoice) { if (CL.chooseArena(r, d.arena)) { const a = Battle.ARENAS[d.arena]; clMsg = { html: a.em + ' Auf zur Arena: <b>' + esc(a.n) + '</b>.' }; } }
  else if (b.id === 'clReroll') CL.reroll(r, clRanked, Math.random, new Set(s.scans.map(x => x.cardId).filter(Boolean)));
  else if (b.id === 'clYes' && r.event?.offer) { CL.acceptTrade(r, r.event.offer); clMsg = { html: 'Getauscht! ' + esc(P[r.event.offer.get]?.name || '') + ' ist jetzt in deinem Team.' }; CL.endEvent(r); }
  else if (b.id === 'clNo' || b.id === 'clNext') { CL.endEvent(r); clLearn = null; }
  else if (d.learn != null && r.event?.move) {
    const j = +d.learn;
    if (!CL.canLearn(r, j, clPoolMap(s))) { /* Mew lernt nichts */ }
    else if (CL.learn(r, j, r.event.move, null, clPoolMap(s))) { clMsg = { html: esc(P[r.team[j].id]?.name || '') + ' lernt ' + esc(clMvName(r.event.move)) + '.' }; CL.endEvent(r); } else clLearn = j;
  } else if (d.repl != null && clLearn != null && r.event?.move) {
    CL.learn(r, clLearn, r.event.move, +d.repl, clPoolMap(s)); clMsg = { html: esc(P[r.team[clLearn].id]?.name || '') + ' lernt ' + esc(clMvName(r.event.move)) + '.' }; clLearn = null; CL.endEvent(r);
  } else if (d.wonder != null && r.event?.type === 'wonder' && !r.event.result) {
    const nw = CL.wonder(r, +d.wonder, clRanked, Math.random); r.event.result = nw ? { ...nw } : null; if (!nw) CL.endEvent(r);
  }
  save(); clRender();
};
$('clOver').onclick = e => {
  const mb = e.target.closest('[data-mvi]');
  if (mb) { clMvOpen = clMvOpen === mb.dataset.mvi ? null : mb.dataset.mvi; return cur && clOverview(cur); } // Attacken-Effekte zeigen
  if (e.target.id === 'clReset' && cur?.cardlocke && !clFightOn) { // Run löschen (Rekord bleibt)
    if (!confirm('Den laufenden Cardlocke-Run wirklich löschen? Team, Stufe und Beutel sind danach weg. Dein Rekord bleibt.')) return;
    delete cur.cardlocke; clMsg = { html: 'Fortschritt gelöscht.' }; clPick = null; clLearn = null; save(); return clRender();
  }
  const bb = e.target.closest('[data-tobank],[data-frombank],[data-swap],[data-swapcancel]');
  if (bb && cur?.cardlocke && !clFightOn) { // Bank
    const r = cur.cardlocke, d = bb.dataset; clMsg = null;
    if (d.tobank != null) CL.toBank(r, +d.tobank);
    else if (d.frombank != null) { if (!CL.fromBank(r, +d.frombank)) clBankSwap = +d.frombank; }
    else if (d.swap != null && clBankSwap != null) { CL.fromBank(r, clBankSwap, +d.swap); clBankSwap = null; }
    else clBankSwap = null;
    save(); return clRender();
  }
  const s = cur, r = s?.cardlocke, b = e.target.closest('button[data-stone]'); if (!b || !r || clFightOn) return;
  const [t, j] = b.dataset.stone.split(':'), P = clPoolMap(s), ts = CL.stoneTargets(r, +j, P); if (!ts.length) return;
  const from = P[r.team[+j].id]?.name || '', to = ts[Math.floor(Math.random() * ts.length)];
  if (CL.useStone(r, t, +j, to, P)) { clMsg = { cls: 'win', html: ClArt.stone(t, 'msgIco') + ' ' + esc(from) + ' entwickelt sich zu ' + esc(P[to].name) + '!' }; save(); clRender(); }
};

$('btnHome').onclick = () => { renderHome(); show('home'); };

function shareText() {
  const prevView = view; view = "cards";
  const gs = groups(); view = prevView;
  return '🃏 ' + cur.name + (who ? ' (' + who + ')' : '') + ' – ' + visibleScans().length + ' Karten\n' +
    gs.slice(0, 15).map((e, i) => (i + 1) + '. ' + e.label + ' (' + (e.card?.localId ? e.card.localId + '/' + (e.card.total || '') : e.num) + ') – ' + e.n + '×').join('\n');
}
function csvText() {
  const rows = [['Rang', 'Karte', 'Nummer', 'Set', 'Seltenheit', 'Anzahl', 'Richtwert EUR', 'Karten-ID', 'unsicher']];
  const prevView = view; view = "cards"; const gs = groups(); view = prevView;
  gs.forEach((e, i) => {
    const c = e.card || {};
    rows.push([i + 1, e.label, c.localId ? c.localId + '/' + (c.total || '') : e.num, c.setName || '', c.rarity || '', e.n, c.price != null ? String(c.price).replace('.', ',') : '', e.id || '', e.flagged || '']);
  });
  return rows.map(r => r.map(v => { const s = String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\n');
}
function showCopy(text, hint) {
  $('copyBox').style.display = 'block'; $('copyHint').textContent = hint; $('copyText').value = text;
  $('copyText').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
$('btnShare').onclick = async () => {
  const text = shareText();
  try { if (navigator.share) { await navigator.share({ title: cur.name, text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); showCopy(text, 'In die Zwischenablage kopiert.'); } catch (e) { showCopy(text, 'Text markieren und kopieren:'); }
};
$('btnCsv').onclick = async () => {
  const text = '\ufeff' + csvText();
  const fname = (cur.name || 'session').replace(/[^\w\- äöüÄÖÜß]+/g, '').trim() + '.csv';
  try {
    const file = new File([text], fname, { type: 'text/csv' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: fname }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) { showCopy(text, 'Tabelle markieren und kopieren:'); }
};

// ---------- Dialog ----------
function ask(text, yes) {
  $('dlgText').textContent = text; $('dlg').classList.add('on');
  $('dlgYes').onclick = () => { $('dlg').classList.remove('on'); yes(); };
  $('dlgNo').onclick = () => $('dlg').classList.remove('on');
}
function forgetCur() {
  if (watching === cur && unwatch) { unwatch(); unwatch = null; watching = null; }
  db.sessions = db.sessions.filter(s => s !== cur); save(); cur = null; renderHome(); show('home');
}
$('btnDel').onclick = () => {
  if (isShared(cur) && !cur.shared.owner)
    return ask('Session „' + cur.name + '“ auf diesem Handy entfernen? Die anderen behalten sie. Mit dem Link und deinem Namen kommst du wieder rein.', forgetCur);
  if (isShared(cur)) return ask('Gemeinsame Session „' + cur.name + '“ für ALLE löschen? ' + cur.scans.length + ' Karten von allen Personen gehen verloren.', async () => {
    try { await Shared.delSession(cur.shared.code); forgetCur(); } catch (e) { toastMsg('Löschen ging nicht (Internet?).'); alert('Löschen ging nicht. Bitte mit Internet erneut versuchen.'); }
  });
  ask('Session „' + cur.name + '“ mit ' + cur.scans.length + ' Karten löschen? Das lässt sich nicht rückgängig machen.', forgetCur);
};

// ---------- Start ----------
function renderHome() {
  const list = [...db.sessions].sort((a, b) => b.created - a.created);
  $('sessList').innerHTML = list.length ? list.map(s =>
    '<div class="sess"><div class="grow"><b>' + esc(s.name) + '</b><span class="muted">' + fmtDate(s.created) + ' · ' + s.scans.length + ' Karten · ' + esc(LANG_NAME[s.lang] || s.lang) + (isShared(s) ? ' · gemeinsam' : '') + '</span></div>' +
    '<button data-open="' + esc(s.id) + '">Rangliste</button><button class="pri" data-scan="' + esc(s.id) + '">Scannen</button></div>').join('')
    : '<p class="muted">Noch keine Sessions.</p>';
}
$('sessList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const s = db.sessions.find(x => x.id === (b.dataset.open || b.dataset.scan)); if (!s) return;
  cur = s; who = ''; ensureWatch(s);
  if (b.dataset.scan) openScan(s); else { renderRank(); show('rank'); Promise.all(Object.keys(s.cards).map(id => ensureCard(id, s.lang))).then(() => { if (cur === s) renderRank(); }); }
};
$('sShared').onchange = () => { $('sMeWrap').hidden = !$('sShared').checked; if ($('sShared').checked && !$('sMe').value) try { $('sMe').value = localStorage.getItem(KEY + '.me') || ''; } catch (e) { } };
$('newForm').onsubmit = async e => {
  e.preventDefault(); unlockAudio(); $('sErr').textContent = '';
  const name = $('sName').value.trim() || 'Session ' + fmtDate(Date.now());
  const chosen = [...pickedSets.values()];
  const s = { id: uid(), name, lang: $('sLang').value, sets: chosen, created: Date.now(), scans: [], cards: {} };
  if ($('sShared').checked) {
    const me = $('sMe').value.trim();
    if (!me) { $('sErr').textContent = 'Bitte deinen Namen eingeben.'; $('sMe').focus(); return; }
    $('sGo').disabled = true; $('sGo').textContent = 'Erstelle gemeinsame Session …';
    try {
      const code = await Shared.create(s, me);
      s.id = 'sh-' + code; s.shared = { code, me, owner: true, players: [me] };
      try { localStorage.setItem(KEY + '.me', me); } catch (e) { }
    } catch (err) {
      console.warn(err); $('sErr').textContent = 'Gemeinsame Session ging nicht (Internet? Firebase eingerichtet?). ' + (err?.code || err?.message || '');
      return;
    } finally { $('sGo').disabled = false; $('sGo').textContent = 'Neue Session'; }
  }
  db.sessions.push(s); save(); $('sName').value = '';
  getSets(s.lang).catch(() => { });
  cur = s; who = ''; ensureWatch(s);
  renderRank(); show('rank'); toastMsg('');
};

// ---------- Beitreten per Link (?s=CODE) ----------
let joinCode = null, joinInfo = null;
async function startJoin(code) {
  const have = db.sessions.find(x => x.shared?.code === code);
  if (have) { cur = have; who = ''; ensureWatch(have); renderRank(); show('rank'); return; }
  joinCode = code; joinInfo = null;
  $('jTitle').textContent = 'Lädt …'; $('jMeta').textContent = ''; $('jPlayers').innerHTML = ''; $('jErr').textContent = ''; $('jGo').disabled = true;
  try { $('jName').value = localStorage.getItem(KEY + '.me') || ''; } catch (e) { }
  show('join');
  try {
    joinInfo = await Shared.info(code);
    if (!joinInfo) { $('jTitle').textContent = 'Session nicht gefunden'; $('jErr').textContent = 'Der Link ist falsch oder die Session wurde gelöscht.'; return; }
    $('jTitle').textContent = joinInfo.name;
    $('jMeta').textContent = (LANG_NAME[joinInfo.lang] || joinInfo.lang) + (joinInfo.sets?.length ? ' · ' + setLabel(joinInfo.sets) : '') + ' · ' + persons(joinInfo.players.length);
    $('jPlayers').innerHTML = joinInfo.players.map(p => '<button type="button" data-p="' + esc(p) + '">' + esc(p) + '</button>').join('');
    $('jGo').disabled = false; joinHint();
  } catch (e) { console.warn(e); $('jTitle').textContent = 'Keine Verbindung'; $('jErr').textContent = 'Bitte mit Internet erneut öffnen. ' + (e?.code || e?.message || ''); }
}
function joinHint() {
  const n = $('jName').value.trim().toLowerCase(), back = joinInfo?.players.some(p => p.toLowerCase() === n);
  $('jGo').textContent = back ? 'Wieder beitreten' : 'Beitreten';
  $('jPlayers').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p.toLowerCase() === n)));
}
$('jName').oninput = joinHint;
$('jPlayers').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { $('jName').value = b.dataset.p; joinHint(); } };
$('jCancel').onclick = () => { renderHome(); show('home'); };
$('jForm').onsubmit = async e => {
  e.preventDefault();
  let me = $('jName').value.trim();
  if (!me) { $('jErr').textContent = 'Bitte deinen Namen eingeben.'; return; }
  const same = joinInfo.players.find(p => p.toLowerCase() === me.toLowerCase()); if (same) me = same;
  $('jGo').disabled = true; $('jErr').textContent = '';
  try {
    await Shared.join(joinCode, me);
    try { localStorage.setItem(KEY + '.me', me); } catch (e) { }
    const s = { id: 'sh-' + joinCode, name: joinInfo.name, lang: joinInfo.lang, sets: joinInfo.sets || [], created: joinInfo.created, scans: [], cards: {},
      shared: { code: joinCode, me, owner: !!joinInfo.mine, players: [...new Set([...joinInfo.players, me])] } };
    db.sessions.push(s); save();
    cur = s; who = ''; ensureWatch(s); renderRank(); show('rank');
  } catch (err) { console.warn(err); $('jErr').textContent = 'Beitreten ging nicht. ' + (err?.code || err?.message || ''); $('jGo').disabled = false; }
};
// Gemeinsame Sessions nach 30 Tagen auf dem Server aufräumen (macht das Handy, das sie erstellt hat)
for (const s of db.sessions) if (isShared(s) && s.shared.owner && Date.now() - s.created > 30 * 864e5)
  Shared.delSession(s.shared.code).then(() => { s.shared.ended = true; save(); renderHome(); }).catch(() => { });
// Set-Auswahl: mehrere Sets, leer = alle
let pickedSets = new Map(), setMapUI = {};
function setBtnText() {
  const list = [...pickedSets.values()];
  $('sSetBtn').textContent = !list.length ? 'Alle Sets' : list.length === 1 ? list[0].name : list.length + ' Sets: ' + list.map(x => x.name).join(', ');
}
function savePicked() { try { localStorage.setItem(KEY + '.sets', JSON.stringify([...pickedSets.values()])); } catch (e) { } setBtnText(); }
function setCountText(x) {
  const n = x.total || x.official;
  if (!n) return '';
  return x.total > x.official ? x.official + ' + ' + (x.total - x.official) + ' Secret' : n + ' Karten';
}
function renderSetList() {
  const q = Recog.norm($('setQ').value || '');
  const rows = Object.entries(setMapUI).reverse().filter(([id, x]) => !q || Recog.norm(x.name + ' ' + id).includes(q));
  $('setList').innerHTML = rows.length ? rows.map(([id, x]) =>
    '<label class="setRow"><input type="checkbox" value="' + esc(id) + '"' + (pickedSets.has(id) ? ' checked' : '') + '><span>' + esc(x.name) + '</span><small>' + setCountText(x) + '</small></label>').join('')
    : '<p class="muted">Kein Set gefunden.</p>';
  $('setCount').textContent = pickedSets.size ? pickedSets.size + ' gewählt' : 'Keins gewählt = alle Sets';
}
$('setList').onchange = e => {
  const cb = e.target.closest('input[type=checkbox]'); if (!cb) return;
  if (cb.checked) pickedSets.set(cb.value, { id: cb.value, name: setMapUI[cb.value]?.name || cb.value }); else pickedSets.delete(cb.value);
  savePicked(); renderSetList();
};
$('setQ').oninput = renderSetList;
$('sSetBtn').onclick = () => { $('setQ').value = ''; renderSetList(); $('setDlg').classList.add('on'); };
$('setDone').onclick = () => $('setDlg').classList.remove('on');
$('setClear').onclick = () => { pickedSets.clear(); savePicked(); renderSetList(); };
async function fillSets() {
  const lang = $('sLang').value;
  $('setList').innerHTML = '<p class="muted">Sets laden …</p>';
  try {
    setMapUI = await getSets(lang);
    for (const id of [...pickedSets.keys()]) if (!setMapUI[id]) pickedSets.delete(id); // andere Sprache
    savePicked(); renderSetList();
  } catch (e) { setMapUI = {}; $('setList').innerHTML = '<p class="muted">Set-Liste nicht ladbar. Ohne Auswahl wird in allen Sets gesucht.</p>'; }
}
try { const last = localStorage.getItem(KEY + '.lang'); if (last) $('sLang').value = last; } catch (e) { }
$('sLang').onchange = () => { try { localStorage.setItem(KEY + '.lang', $('sLang').value); } catch (e) { } fillSets(); };
try { for (const x of JSON.parse(localStorage.getItem(KEY + '.sets') || '[]')) pickedSets.set(x.id, x); } catch (e) { }
setBtnText();
fillSets();
delete db.orden; // alte geräteweite Orden (vor Version 20) verwerfen
renderHome();
{ const code = new URLSearchParams(location.search).get('s'); if (code) { history.replaceState(null, '', location.pathname); startJoin(code.trim()); } }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
