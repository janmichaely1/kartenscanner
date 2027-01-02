{
'use strict';
const $ = id => document.getElementById(id);
const eff = s => Effekte.mark(esc(s)); // Text mit antippbaren Effekten (effekte.js)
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
// Spielstand sichern. Ist der Speicher voll, weicht der Kartenspeicher (.pool): Der lässt sich neu laden, ein Run nicht. Geht es auch dann nicht, steht das groß auf dem Bildschirm
// Zwei offene Tabs: Jeder hält den ganzen Spielstand im Speicher. Damit ein alter Tab keinen neueren Stand überschreibt, bekommt jedes Speichern eine Nummer. Steht dort eine fremde, war ein anderer Tab schneller: Dieser hier speichert nicht mehr und muss neu laden
const NR_KEY = KEY + '.nr', nrLesen = () => { try { return localStorage.getItem(NR_KEY); } catch (e) { return standNr; } };
// In .nr stehen die letzten Nummern, neueste zuerst. Der Browser zeigt einem Tab das Speichern eines anderen erst nach einigen Millisekunden. Schreibt ein alter Tab genau dann dazwischen, fehlt die Nummer des neueren Standes in seiner Liste: Der überschriebene Tab merkt das und stellt seinen Stand wieder her
let standNr = null, tabAlt = false, standT = 0, wachBis = 0, spaeter = 0; standNr = nrLesen(); // standT: hier zuletzt gespeichert, wachBis: so lange nach dem Aufwachen noch nicht speichern
const TAB = Date.now(), tabVon = nr => parseInt(String(nr || '').split('-')[0], 36) || 0; // jede Nummer beginnt mit der Zeit, zu der ihr Tab geladen wurde. Wiederherstellen darf nur der später geladene, sonst könnten sich zwei Tabs endlos abwechseln
const ueberschrieben = nr => standT && Date.now() - standT < 3000 && nr && TAB > tabVon(nr) && !(nr || '').split(',').includes((standNr || '').split(',')[0]);
function tabVeraltet() {
  const nr = nrLesen(); if (!tabAlt && nr !== standNr) {
    if (ueberschrieben(nr)) return false; // dieser Stand ist der neuere: weiter speichern
    tabAlt = true; const b = document.createElement('div'); b.id = 'tabAlt'; b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-label', 'Spielstand in einem anderen Tab');
    b.style.cssText = 'position:fixed;inset:0;z-index:99998;display:grid;place-content:center;gap:16px;padding:24px;background:rgba(8,6,16,.94);color:#fff;font:600 17px/1.45 system-ui,sans-serif;text-align:center';
    b.innerHTML = '<p style="margin:0;max-width:32ch">Du hast in einem anderen Tab weitergespielt. Lade diesen Tab neu, dann siehst du den neuesten Stand.</p><button type="button" class="pri">Neu laden</button>';
    b.querySelector('button').onclick = () => location.reload(); (document.fullscreenElement || document.body).append(b); window.KI?.ende();
  }
  return tabAlt;
}
const standNeu = () => { try { standNr = [TAB.toString(36) + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ...(nrLesen() || '').split(',')].slice(0, 20).join(','); localStorage.setItem(NR_KEY, standNr); standT = Date.now(); } catch (e) { standNr = nrLesen(); } };
addEventListener('storage', e => { if (e.key === NR_KEY && !tabVeraltet() && nrLesen() !== standNr) save(); });
// Aufgewacht (eingefrorener Tab): erst nachsehen, was andere Tabs gespeichert haben, dann speichern
for (const ev of ['resume', 'freeze']) document.addEventListener(ev, () => { wachBis = ev === 'freeze' ? Infinity : Date.now() + 500; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) tabVeraltet(); });
addEventListener('pageshow', () => tabVeraltet());
function save() {
  if (tabVeraltet()) return;
  if (Date.now() < wachBis) { clearTimeout(spaeter); spaeter = setTimeout(save, 550); return; }
  let t = ''; try { t = JSON.stringify(db); localStorage.setItem(KEY, t); standNeu(); return saveWarnung(false); } catch (e) { console.warn('Speichern ging nicht', e); }
  try { localStorage.removeItem(KEY + '.pool'); localStorage.setItem(KEY, t); standNeu(); saveWarnung(false); setTimeout(savePool, 0); } catch (e) { saveWarnung(true); }
}
function saveWarnung(an) {
  let b = $('saveWarn'); if (!an) return b?.remove(); if (b) return;
  b = document.createElement('div'); b.id = 'saveWarn'; b.setAttribute('role', 'alert'); b.textContent = 'Dein Spielstand lässt sich gerade nicht speichern. Lade die Seite nicht neu und mach auf dem Gerät Speicher frei.';
  b.style.cssText = 'position:fixed;z-index:99999;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));padding:10px 14px;border-radius:12px;background:#8c1d1d;color:#fff;font:600 14px/1.35 system-ui,sans-serif;pointer-events:none'; document.body.append(b);
}
try { navigator.storage?.persist?.(); } catch (e) { }
let cur = null; // aktuelle Session
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtDate = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const euro = v => v == null ? '–' : v.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

// ---------- Screens ----------
function show(id) {
  if (id !== 'clx') window.KI?.ende(); // Cardlocke verlassen: Die KI hört auf
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  hudSync(); window.scrollTo(0, 0);
}
// Oberfläche außerhalb der Kämpfe (hud.css): gilt für alle Ansichten außer Free for all, Cardlocke und Pokestory.
// Die Leiste unten wechselt zwischen den Ansichten der offenen Session.
const hudAt = () => { const id = document.querySelector('.screen.on')?.id; return id === 'battle' && $('btMode').hidden ? 'ffa' : id; };
function hudSync() {
  const at = hudAt(), hud = !['ffa', 'clx', 'ps'].includes(at), dock = ['scan', 'rank', 'case', 'battle'].includes(at) && !(at === 'scan' && camMode);
  document.body.classList.toggle('hud', hud);
  document.querySelector('meta[name=theme-color]').content = at === 'home' || at === 'halle' ? '#0a0826' : hud ? '#111d47' : '#101828';
  $('dock').hidden = !dock;
  $('dock').querySelectorAll('button').forEach(b => b.dataset.go === at ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
$('dock').onclick = e => {
  const go = e.target.closest('[data-go]')?.dataset.go, at = hudAt(); if (!go || !cur) return;
  if (go === at) return go === 'scan' ? $('brScroll').scrollTo({ top: 0, behavior: 'smooth' }) : window.scrollTo({ top: 0, behavior: 'smooth' });
  if (at === 'scan') { br.scroll = $('brScroll').scrollTop; scanDetails(); if (go === 'rank') return afterScan(); }
  if (go === 'scan') openScan(cur, true); else if (go === 'rank') { renderRank(); show('rank'); } else if (go === 'case') openCase(); else openBattleMenu();
};
const goHome = () => { show('home'); renderHome(); homeHits(); };
document.querySelectorAll('.goHome').forEach(b => b.onclick = goHome);
// Blätter von unten: Tippen daneben, ✕ oder Escape schließt
const sheet = (id, on) => { $(id).classList.toggle('on', on); if (on) sheetVon = document.activeElement; else sheetVon?.focus?.({ preventScroll: true }); };
let sheetVon = null;
for (const id of ['newDlg', 'actDlg', 'setDlg', 'pkDlg', 'dlg']) $(id).addEventListener('click', e => { if (e.target === $(id) || e.target.closest('[data-zu]')) sheet(id, false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const top = ['dlg', 'pkDlg', 'setDlg', 'actDlg', 'newDlg'].find(id => $(id).classList.contains('on')); if (top) sheet(top, false); } });
const setHtml = (el, h) => { if (el._h !== h || !el.firstChild) el.innerHTML = el._h = h; }; // unverändert: nicht neu zeichnen (Live-Sessions)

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
// Ganzes Set auf einmal: alle Scans tragen dieselbe Kennung `bulk`, damit Rückgängig sie zusammen entfernt
function pushBulk(scans) {
  if (tabVeraltet()) return false;
  const s = cur, vorher = s.scans.length, neu = scans.map(x => x.cardId).filter(id => !s.cards[id].full && !s.scans.some(y => y.cardId === id));
  if (isShared(s)) for (const x of scans) x.player = s.shared.me;
  s.scans.push(...scans);
  try { // Speicher des Browsers ist begrenzt: vorher prüfen, ob auch die Kartenwerte (etwa 900 Zeichen je Karte) noch passen
    localStorage.setItem(KEY + '.probe', 'x'.repeat(neu.length * 900)); localStorage.setItem(KEY, JSON.stringify(db)); standNeu();
  } catch (e) {
    s.scans.length = vorher; for (const id of neu) delete s.cards[id];
    try { localStorage.removeItem(KEY + '.probe'); } catch (e2) { } save(); return false;
  }
  localStorage.removeItem(KEY + '.probe');
  if (isShared(s)) Shared.addScans(s.shared.code, scans.map(x => ({ ...x, card: cardInfo(x.cardId) }))).catch(syncErr);
  return true;
}
function dropBulk(bulk) {
  const s = cur, weg = s.scans.filter(x => x.bulk === bulk && myScan(x)); if (!weg.length) return weg;
  const ids = new Set(weg.map(x => x.id)); s.scans = s.scans.filter(x => !ids.has(x.id));
  const da = new Set(s.scans.map(x => x.cardId)); for (const x of weg) if (!da.has(x.cardId)) delete s.cards[x.cardId];
  // Orden, die nur durch dieses Set verdient waren, gehen mit zurück
  const got = s.orden?.got, t0 = Math.min(...weg.map(x => x.t));
  if (got) { const noch = new Set(Orden.earned([s], ordenMine)); for (const id of Object.keys(got)) if (got[id] >= t0 && !noch.has(id)) delete got[id]; ordenQ = ordenQ.filter(id => got[id]); }
  save();
  if (isShared(s)) { Shared.delScans(s.shared.code, [...ids]).catch(syncErr); pushOrden(s); }
  return weg;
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
      if (fresh.length) loadCards(fresh, s).then(() => refreshViews(s));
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
  if ($('scan').classList.contains('on')) syncCount();
  if ($('case').classList.contains('on')) renderCase();
}

// ---------- Kartendaten (TCGdex) ----------
const mem = {};
const frist = ms => AbortSignal.timeout ? { signal: AbortSignal.timeout(ms) } : {}; // hängende Verbindung: nach dieser Zeit aufgeben
async function getJSON(url) {
  if (mem[url]) return mem[url];
  const r = await fetch(url, frist(12e4));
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
    for (const c of list) if (!c.image) { const u = Bilder.basis(c.id, lang); if (u) { c.image = u; c.ersatz = true; } } // TCGdex ohne Bild: andere Quelle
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

// Viele Karten: höchstens 6 gleichzeitig laden
async function loadCards(ids, s) {
  let i = 0; const lauf = async () => { while (i < ids.length && cur === s) await ensureCard(ids[i++], s.lang); };
  await Promise.all(Array.from({ length: Math.min(6, ids.length) }, lauf));
}
async function ensureCard(id, lang) {
  if (!id || !cur) return;
  const s0 = cur, have = cur.cards[id];
  if (have && have.full && have.types && have.bt >= 2 && (have.img || have.bt >= 4)) return; // ohne Bild einmal mit Ersatzbild-Suche neu laden
  try {
    const c = await getJSON(API + lang + '/cards/' + encodeURIComponent(id));
    const cm = c.pricing?.cardmarket || {};
    const price = cm.trend ?? cm.avg ?? cm['trend-holo'] ?? cm['avg-holo'] ?? null;
    let en = c.name, types = c.types || [], catEn = c.category || '', E = c;
    if (lang !== 'en') { try { E = await getJSON(API + 'en/cards/' + encodeURIComponent(id)); en = E.name || c.name; types = E.types || []; catEn = E.category || catEn; } catch (e) { types = null; E = null; } }
    // Kampfwerte: KP, stärkster Angriff, Rückzug, Schwäche/Resistenz (Typen englisch)
    const dmgOf = a => parseInt(String(a?.damage ?? '').replace(/[^0-9]/g, ''), 10) || 0;
    const atks = (c.attacks || []).map(a => ({ name: a.name, d: dmgOf(a) })).sort((a, b) => b.d - a.d);
    const bt = E ? 4 : 0; // 2 = inkl. englischer Seltenheit, 4 = Ersatzbild in allen Quellen gesucht
    let img = c.image ? c.image + '/low.webp' : '';
    if (!img) { const f = Bilder.basis(id, lang) ? await Bilder.finden(Bilder.basis(id, lang) + '/low.webp') : null; img = f && f.ok === 1 ? f.url : E?.image ? E.image + '/low.webp' : (have?.img || ''); }
    if (cur !== s0 || (have && !s0.cards[id])) return; // Session gewechselt oder Karte inzwischen rückgängig gemacht
    cur.cards[id] = {
      full: true, name: c.name, en, localId: c.localId, total: c.set?.cardCount?.official ?? '',
      setName: c.set?.name || '', rarity: c.rarity || '', category: c.category || '', catEn, types,
      // Bild: Kartensprache (TCGdex, sonst andere Quellen), sonst die englische Ausgabe (gleiches Motiv), sonst ein vorhandenes
      img, imgEn: lang !== 'en' && Bilder.englisch(img), price: typeof price === 'number' ? price : null,
      hp: parseInt(c.hp, 10) || 0, dmg: atks[0]?.d || 0, atk: atks[0]?.name || '', atkEn: (E?.attacks || []).map(a => ({ name: a.name, d: dmgOf(a) })).sort((a, b) => b.d - a.d)[0]?.name || '', retreat: c.retreat ?? E?.retreat ?? 1,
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
const tessDa = () => window.Tesseract ? Promise.resolve() : new Promise((ok, no) => { const t = $('tess'); if (t.dataset.fehlt) return no(new Error('Tesseract fehlt')); t.addEventListener('load', ok); t.addEventListener('error', no); }); // lädt nach, damit der Start der App nicht darauf wartet
function getWorker() {
  if (worker) return Promise.resolve(worker);
  if (!workerP) {
    workerP = tessDa().then(() => Tesseract.createWorker('eng', 1)).then(w => (worker = w)).catch(e => { workerP = null; throw e; });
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
  $('shotTx').textContent = 'Jetzt scannen';
  setStatus('Kamera wird gestartet …');
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
    if (!camOn() || stream) { st.getTracks().forEach(t => t.stop()); return; } // inzwischen zurück zur Liste
    stream = st; video.srcObject = stream;
    await video.play().catch(() => { });
    try { const tr = stream.getVideoTracks()[0]; const cap = tr.getCapabilities?.(); if (cap?.focusMode?.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { }
    try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { }
    setStatus('Texterkennung wird geladen …');
    await getWorker().catch(() => setStatus('Texterkennung konnte nicht geladen werden. Internet prüfen.'));
    if (worker) setStatus('Karte in den Rahmen halten');
    getAllCards(cur.lang).catch(() => setStatus('Kartendatenbank nicht erreichbar. Internet prüfen.'));
    if (stream !== st) return;
    state = 'armed'; prevSig = null; lockSig = null; failSig = null; fails = 0;
    clearInterval(loopT); loopT = setInterval(tick, 200);
  } catch (e) {
    if (!camOn()) return;
    photoMode = true;
    guide.style.display = 'none';
    $('shotTx').textContent = 'Foto aufnehmen';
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
  if (!stream || busy || popOpen || !camMode || !worker || document.hidden) return;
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
    syncCount();
    setStatus(sure ? 'Erkannt. Nächste Karte' : 'Unsicher, zum Prüfen vorgemerkt. Nächste Karte');
    wantedHit(pick);
    checkOrden();
    if (pick) ensureCard(pick.id, lang).then(() => { if (cur?.scans.at(-1) === scan) renderToast(scan); });
  } catch (e) {
    if (D) { D.db = 'FEHLER: ' + (e?.name || '') + ' ' + (e?.message || String(e)) + ' | bei ' + (D.at || '?') + ' | ' + String(e?.stack || '').split('\n').slice(0, 3).join(' / ') + ' | ' + navigator.userAgent; renderDiag(); }
    guideClass(''); setStatus('Fehler bei der Erkennung, bitte erneut');
  } finally { busy = false; }
}

function toastMsg(t) { if (t) brHint(t); $('toast').innerHTML = '<div class="grow muted">' + esc(t) + '</div>'; }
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
$('btnUndo').onclick = $('brUndo').onclick = () => {
  const last = cur ? [...cur.scans].reverse().find(myScan) : null;
  if (!last) return;
  if (last.bulk) {
    const setName = cur.cards[last.cardId]?.setName || br.byId.get(last.cardId)?.setName || '', n = dropBulk(last.bulk).length;
    syncCount(); state = 'armed'; lockSig = null; guideClass('');
    return toastMsg(n.toLocaleString('de-DE') + (n === 1 ? ' Karte' : ' Karten') + (setName ? ' aus „' + setName + '“' : '') + ' wieder entfernt.');
  }
  const name = last.cardId && cur.cards[last.cardId] ? cur.cards[last.cardId].name : '';
  const s = dropScan(last.id) || last;
  syncCount();
  state = 'armed'; lockSig = null; guideClass('');
  toastMsg('Letzte Karte entfernt' + (name ? ': ' + name : '') + '.');
};
$('btnDone').onclick = () => { stopCamera(); afterScan(); };

// ---------- Kartenliste (Start des Scanners) ----------
// Zeigt alle Karten der gewählten Sets (samt Gallery-Subsets; ohne Auswahl: alle Sets). Antippen fügt hinzu.
// Eingabe filtert nach Name und/oder Nummer ("glurak", "146", "146/198", "TG12", "pikachu 25").
// Die Kamera läuft nur, wenn sie über das Symbol neben der Suchleiste geöffnet wurde (spart Akku).
let camMode = false;
const camOn = () => camMode && $('scan').classList.contains('on');
const br = { key: '', cards: [], sets: [], set: '', items: [], at: 0, byId: new Map(), scroll: 0, exact: [], hits: 0 };
const BR_STEP = 60;
const numKey = v => { const m = /^([A-Z]*)0*(\d+)$/i.exec(String(v).trim()); return m ? m[1].toUpperCase() + m[2] : String(v).trim().toUpperCase(); };
const brNorm = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function setCam(on) {
  camMode = on; $('wanted').hidden = false;
  if (on) br.scroll = $('brScroll').scrollTop; // vor dem Ausblenden merken
  $('scan').classList.toggle('browse', !on); hudSync();
  if (on) {
    $('brQ').blur();
    $('scanTop').after($('wanted'));
    toastMsg('Karte in den Rahmen halten, Nummer unten gut sichtbar.');
    startCamera();
  } else {
    stopCamera();
    $('brScroll').prepend($('wanted'));
    openBrowse();
  }
}
$('btnCam').onclick = () => { unlockAudio(); setCam(true); };
$('btnList').onclick = () => setCam(false);
$('btnScanBack').onclick = () => camMode ? setCam(false) : goHome();

async function openBrowse() {
  const s = cur, key = s.lang + '|' + setsOf(s).map(x => x.id).join(',');
  if (br.key === key) { renderBrowse(); $('brScroll').scrollTop = br.scroll; return; }
  Object.assign(br, { key: '', cards: [], sets: [], set: '', items: [], at: 0, byId: new Map(), scroll: 0, exact: [], hits: 0 });
  $('brSets').innerHTML = ''; $('brList').innerHTML = '<p class="muted">Karten laden …</p>';
  let sets, all;
  try { [sets, all] = await Promise.all([getSets(s.lang), getAllCards(s.lang)]); }
  catch (e) {
    if (cur === s) $('brList').innerHTML = '<p class="muted">Kartendatenbank nicht erreichbar. Internet prüfen.</p><p><button type="button" data-retry>Erneut versuchen</button></p>';
    return;
  }
  if (cur !== s || br.key === key) return;
  const chosen = new Set(expandSets(setsOf(s).map(x => x.id), sets));
  const bySet = new Map();
  for (const c of all.list) {
    const sid = setIdOf(c.id); if (chosen.size && !chosen.has(sid)) continue;
    const st = sets[sid] || {}, lid = String(c.localId), k = numKey(lid), pre = /^\D*/.exec(k)[0];
    if (!bySet.has(sid)) bySet.set(sid, []);
    bySet.get(sid).push({ id: c.id, name: c.name, localId: lid, img: c.image || '', setTotal: st.official ?? st.total, setName: st.name || sid, sid, k, pre, n: parseInt(k.slice(pre.length), 10) || 0, nn: ' ' + brNorm(c.name) });
  }
  const order = new Map(Object.keys(sets).map((id, i) => [id, i])); // neueste Sets zuerst
  const main = id => Object.keys(EXTRA).find(o => bySet.has(o) && EXTRA[o].includes(id)) || [...bySet.keys()].find(o => o !== id && id.startsWith(o) && /^[a-z]+$/i.test(id.slice(o.length))) || id; // Gallery-Subset steht nach seinem Set
  const mains = new Map([...bySet.keys()].map(id => [id, main(id)]));
  br.sets = [...bySet.keys()].sort((a, b) => (order.get(mains.get(b)) ?? -1) - (order.get(mains.get(a)) ?? -1) || (mains.get(a) === a ? -1 : 0) - (mains.get(b) === b ? -1 : 0));
  for (const sid of br.sets) br.cards.push(...bySet.get(sid).sort((a, b) => (a.pre ? 1 : 0) - (b.pre ? 1 : 0) || a.pre.localeCompare(b.pre) || a.n - b.n || a.k.localeCompare(b.k)));
  for (const c of br.cards) br.byId.set(c.id, c);
  br.bySet = bySet;
  br.key = key;
  $('brSets').innerHTML = chosen.size && br.sets.length > 1 ? ['', ...br.sets].map(id => '<button type="button" data-set="' + esc(id) + '">' + esc(id ? sets[id]?.name || id : 'Alle Sets') + '</button>').join('') : '';
  renderBrowse();
  // Karten ohne Bild in dieser Sprache: englisches Bild (gleiches Motiv) nachladen
  if (s.lang !== 'en' && br.cards.some(c => !c.img)) getAllCards('en').then(en => {
    if (br.key !== key) return;
    const im = new Map(en.list.map(c => [c.id, c.image]));
    for (const c of br.cards) if (!c.img) c.img = im.get(c.id) || '';
    for (const el of $('brList').querySelectorAll('.bc')) { const c = br.byId.get(el.dataset.id); if (c?.img && !el.querySelector('img')) el.querySelector('.pic').insertAdjacentHTML('beforeend', brImg(c)); }
  }).catch(() => { });
}

// 0 = passt nicht, 1 = passt, 2 = genau diese Nummer
function brMatch(c, toks) {
  let r = 1;
  for (const t of toks) {
    if (t.num) {
      const v = String(c.n);
      if (t.total && !String(c.setTotal ?? '').startsWith(t.total)) return 0;
      if (t.num === v) r = 2; else if (!v.startsWith(t.num)) return 0;
    } else if (t.lid && c.pre && c.k.startsWith(t.lid)) { if (c.k === t.lid) r = 2; }
    else if (!c.nn.includes(t.name)) return 0;
  }
  return r;
}
function brTokens(q) {
  return q.replace(/\s*\/\s*/g, '/').trim().split(/\s+/).filter(Boolean).flatMap(w => {
    const m = /^#?0*(\d+)(?:\/0*(\d*))?$/.exec(w);
    if (m) return [{ num: m[1], total: m[2] || '' }];
    const head = w.split('/')[0], lid = /^[a-z]{1,4}\d+$/i.test(head) || /^[a-z]{2,4}$/i.test(head) ? numKey(head) : '';
    return (brNorm(lid ? head : w).split(' ').filter(Boolean)).map(name => ({ name, lid }));
  });
}
function renderBrowse() {
  if (!br.key) return;
  const q = $('brQ').value, toks = brTokens(q), base = br.set ? br.cards.filter(c => c.sid === br.set) : br.cards;
  const items = [], group = (title, list, sid) => { if (list.length) { items.push({ h: title, n: list.length, sid }); for (const c of list) items.push(c); } };
  const bySets = list => { const g = new Map(); for (const c of list) { if (!g.has(c.sid)) g.set(c.sid, []); g.get(c.sid).push(c); } for (const l of g.values()) group(l[0].setName, l, toks.length ? '' : l[0].sid); }; // „Alle“ nur ohne Suche
  br.exact = [];
  let hits = base;
  if (toks.length) {
    hits = [];
    for (const c of base) { const m = brMatch(c, toks); if (m) { hits.push(c); if (m === 2) br.exact.push(c); } }
  }
  if (br.exact.length && br.exact.length < hits.length) { // genaue Nummer nach oben
    const ex = new Set(br.exact);
    group('Genau diese Nummer', br.exact); group('Weitere Treffer', hits.filter(c => !ex.has(c)));
  } else bySets(hits);
  br.items = items; br.at = 0; br.hits = hits.length; br.first = hits[0];
  $('brClr').hidden = !q;
  $('wanted').hidden = !!toks.length; // Treffer sollen ganz oben stehen
  $('brSets').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.set === br.set)));
  $('brList').innerHTML = hits.length ? '' : '<p class="muted">' + (toks.length ? 'Keine Karte zu „' + esc(q.trim()) + '“' + (br.set || setsOf(cur).length ? ' in den gewählten Sets.' : '.') : 'Für diese Sets gibt es in dieser Sprache keine Karten.') + '</p>';
  $('brScroll').scrollTop = 0;
  brMore(br.scroll && !toks.length ? Math.max(BR_STEP, br.seen || 0) : BR_STEP);
  brHint('');
}
const brImg = c => '<img alt="" loading="lazy" decoding="async" src="' + esc(c.img + '/low.webp') + '">';
function brCounts() { const m = new Map(); for (const s of cur?.scans || []) if (s.cardId) m.set(s.cardId, (m.get(s.cardId) || 0) + 1); return m; }
function brMore(step = BR_STEP) {
  const part = br.items.slice(br.at, br.at + step), n = brCounts(), multi = br.sets.length > 1;
  br.at += part.length; br.seen = br.at;
  $('brList').insertAdjacentHTML('beforeend', part.map(c => {
    if (c.h) return '<h3><span>' + esc(c.h) + '</span><small>' + c.n.toLocaleString('de-DE') + (c.n === 1 ? ' Karte' : ' Karten') + '</small>' + (c.sid ? '<button type="button" class="all" data-all="' + esc(c.sid) + '"></button>' : '') + '</h3>';
    const k = n.get(c.id) || 0;
    return '<button type="button" class="bc' + (k ? ' has' : '') + '" data-id="' + esc(c.id) + '" aria-label="' + esc(c.name + ', Nummer ' + c.localId + ', ' + c.setName + ' hinzufügen') + '"><span class="pic"><span class="no">' + esc(c.name) + '</span>' + (c.img ? brImg(c) : '') +
      '<span class="n">' + (k ? k + '×' : '') + '</span></span><span class="tx"><b>' + esc(c.localId) + '</b> ' + esc(c.name) + '</span>' + (multi && $('brQ').value.trim() ? '<span class="tx" style="padding-top:0">' + esc(c.setName) + '</span>' : '') + '</button>';
  }).join(''));
  brAllSync();
  brIO.unobserve($('brEnd')); if (br.at < br.items.length) brIO.observe($('brEnd'));
}
const brIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && br.at < br.items.length) brMore(); }, { root: $('brScroll'), rootMargin: '900px 0px' });
function brHint(t) {
  const n = br.hits.toLocaleString('de-DE') + (br.hits === 1 ? ' Karte' : ' Karten');
  $('brHint').textContent = t || (!br.key ? '' : $('brQ').value.trim() ? n.replace(/Karten?$/, 'Treffer') : n + ', antippen fügt hinzu');
}
// Zähler oben und die „2×“-Marken auf den Karten
function syncCount() {
  const c = $('count'), neu = String(cur.scans.length); if (c.textContent !== neu) { c.textContent = neu; c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); }
  c.nextElementSibling.textContent = neu === '1' ? 'Karte' : 'Karten';
  $('brUndo').hidden = !cur.scans.some(myScan);
  const n = brCounts();
  for (const el of $('brList').querySelectorAll('.bc')) { const k = n.get(el.dataset.id) || 0; el.classList.toggle('has', !!k); el.querySelector('.n').textContent = k ? k + '×' : ''; }
  brAllSync();
}
// Knopf „+ Alle“ neben jedem Set: fügt die Karten hinzu, die man selbst noch nicht hat
function brMissing(sid) { const mein = new Set(cur.scans.filter(myScan).map(s => s.cardId)); return (br.bySet?.get(sid) || []).filter(c => !mein.has(c.id)); }
function brAllSync() {
  for (const b of $('brList').querySelectorAll('[data-all]')) {
    const n = brMissing(b.dataset.all).length, name = br.bySet.get(b.dataset.all)[0].setName;
    b.disabled = !n; b.textContent = n ? '+ Alle' : 'Komplett';
    b.setAttribute('aria-label', n ? 'Alle ' + n + ' fehlenden Karten aus ' + name + ' hinzufügen' : name + ' ist komplett');
  }
}
function brAddAll(sid) {
  const s = cur, list = brMissing(sid); if (!list.length) return;
  const t = Date.now(), bulk = uid();
  const scans = list.map(c => { if (!s.cards[c.id]) s.cards[c.id] = { name: c.name, img: c.img ? c.img + '/low.webp' : '', localId: c.localId, total: c.setTotal, setName: c.setName }; return { ...scanOf(c), t, bulk }; });
  if (!pushBulk(scans)) { syncCount(); return brHint('Der Speicher auf diesem Gerät reicht dafür nicht. Es wurde nichts hinzugefügt.'); }
  beep(true); syncCount();
  brHint(list.length.toLocaleString('de-DE') + (list.length === 1 ? ' Karte' : ' Karten') + ' aus „' + list[0].setName + '“ hinzugefügt.');
  // Kartenwerte im Hintergrund laden; Orden dabei still eintragen, sonst käme ein Fenster nach dem anderen
  bulkN++; checkOrden(true); loadCards(list.map(c => c.id), s).finally(() => { bulkN--; });
}
let brLast = { id: '', t: 0 };
function brAdd(c) {
  const now = Date.now();
  if (brLast.id === c.id && now - brLast.t < 350) return; // versehentlicher Doppeltipp
  brLast = { id: c.id, t: now };
  addFound(c);
  const n = brCounts().get(c.id);
  brHint('Hinzugefügt: ' + c.name + ' · ' + c.localId + (n > 1 ? ' · jetzt ' + n + '×' : ''));
  const el = [...$('brList').querySelectorAll('.bc')].find(x => x.dataset.id === c.id);
  if (el) { el.classList.remove('add'); void el.offsetWidth; el.classList.add('add'); }
  // Tippt man gerade, ersetzt die nächste Eingabe die alte
  if (document.activeElement === $('brQ')) $('brQ').select();
}
let brT = null;
$('brQ').oninput = () => { clearTimeout(brT); br.scroll = 0; $('brClr').hidden = !$('brQ').value; brT = setTimeout(renderBrowse, 90); };
$('brQ').onfocus = () => setTimeout(() => { if (document.activeElement === $('brQ')) $('brQ').select(); }, 0);
$('brClr').onclick = () => { $('brQ').value = ''; br.scroll = 0; renderBrowse(); $('brQ').focus(); };
// Enter: bei genau einem Treffer (oder genau einer passenden Nummer) direkt hinzufügen, sonst Tastatur zu
$('brForm').onsubmit = e => {
  e.preventDefault(); clearTimeout(brT); unlockAudio(); if (!br.key) return;
  if (!$('brQ').value.trim()) return $('brQ').blur();
  renderBrowse();
  const one = br.exact.length === 1 ? br.exact[0] : br.hits === 1 ? br.first : null;
  if (one) brAdd(one); else $('brQ').blur();
};
$('brSets').onclick = e => { const b = e.target.closest('[data-set]'); if (b) { br.set = b.dataset.set; br.scroll = 0; renderBrowse(); } };
$('brList').onclick = e => {
  if (e.target.closest('[data-retry]')) return openBrowse();
  const all = e.target.closest('[data-all]'); if (all) { unlockAudio(); return brAddAll(all.dataset.all); }
  const c = br.byId.get(e.target.closest('.bc')?.dataset.id); if (!c) return;
  unlockAudio(); brAdd(c);
};
$('brList').onmousedown = e => { if (e.target.closest('.bc')) e.preventDefault(); }; // Tastatur beim Antippen offen lassen
$('brScroll').addEventListener('touchmove', () => $('brQ').blur(), { passive: true }); // Wischen schließt die Tastatur
$('brList').addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true); // kein Bild: Name bleibt sichtbar
const scanOf = c => { const ln = parseInt(c.localId, 10); return { id: uid(), t: Date.now(), cardId: c.id, num: (isNaN(ln) ? c.localId : ln) + '/' + (c.setTotal || ''), ocr: '', manual: true, flagged: false, cands: [] }; };
function addFound(pick) {
  const scan = scanOf(pick);
  if (!cur.cards[pick.id]) cur.cards[pick.id] = { name: pick.name, img: pick.img ? pick.img + '/low.webp' : '', localId: pick.localId, total: pick.setTotal };
  pushScan(scan);
  beep(true); renderToast(scan); syncCount();
  wantedHit(pick);
  checkOrden();
  ensureCard(pick.id, cur.lang).then(() => { if (cur?.scans.at(-1) === scan) renderToast(scan); });
}
$('btnDiag').onclick = () => { diagOn = !diagOn; try { localStorage.setItem(KEY + '.diag', diagOn ? '1' : '0'); } catch (e) { } renderDiag(); };
document.addEventListener('visibilitychange', () => {
  if (!camOn() || photoMode) return;
  if (document.hidden) stopCamera(); else startCamera();
});

let scanFor = null; // zuletzt im Scanner geöffnete Session: über die Leiste zurück bleiben Suche und Position erhalten
function openScan(s, keep) {
  if (!s.orden) checkOrden(true, s);
  keep = keep && scanFor === s; scanFor = s;
  cur = s; unlockAudio(); ensureWatch(s);
  $('scanName').textContent = s.name;
  $('scanSub').textContent = (LANG_NAME[s.lang] || s.lang) + ', ' + (setsOf(s).length ? setLabel(setsOf(s)) : 'alle Sets') + (isShared(s) ? ', gemeinsam' : '');
  if (!keep) { $('brQ').value = ''; br.set = ''; br.scroll = 0; }
  toastMsg('Karte in den Rahmen halten, Nummer unten gut sichtbar.'); brHint('');
  guideClass(''); show('scan'); renderDiag(); setCam(false); syncCount();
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
  $('wpImg').src = w.img ? Bilder.gross(w.img + '/low.webp') : '';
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
let ordenQ = [];
let bulkN = 0; // > 0: ein ganzes Set wird gerade geladen
function checkOrden(silent, s = cur) {
  if (!s) return;
  if (bulkN) silent = true;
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
let caseWho = '';
function openCase() { caseWho = ''; renderCase(); show('case'); }
function renderCase() {
  const sh = cur?.shared || null;
  const others = sh ? Object.keys(sh.orden || {}).filter(n => n !== sh.me) : [];
  if (caseWho && !others.includes(caseWho)) caseWho = '';
  $('caseWho').innerHTML = others.length ? ['', ...others].map(n => '<button data-who="' + esc(n) + '" aria-pressed="' + (n === caseWho) + '">' + esc(n || (sh.me + ' (du)')) + '</button>').join('') : '';
  const got = caseWho ? sh.orden[caseWho] || {} : cur?.orden?.got || {};
  const fixed = Orden.LIST.filter(o => got[o.id]).length;
  const wanted = Object.keys(got).filter(id => /^wanted\d+$/.test(id)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));
  const left = Orden.LIST.length - fixed;
  $('caseMeta').textContent = (caseWho ? caseWho + ': ' : '') + fixed + ' von ' + Orden.LIST.length + ' verdient' + (wanted.length ? ', dazu ' + wanted.length + '× Kopfgeld' : '');
  $('caseBar').firstElementChild.style.width = fixed / Orden.LIST.length * 100 + '%';
  const tile = (o, t) => '<li><span class="coin">' + o.icon + '</span><b>' + esc(o.title) + '</b><span>' + esc(o.text) + '</span><small>' + esc(fmtDate(t)) + '</small></li>';
  const on = [...Orden.LIST.filter(o => got[o.id]), ...wanted.map(id => Orden.byId(id))].sort((a, b) => got[b.id] - got[a.id]);
  setHtml($('caseGrid'), (on.length ? '<ul class="medals">' + on.map(o => tile(o, got[o.id])).join('') + '</ul>' : '<p class="leer">' + (caseWho ? esc(caseWho) + ' hat noch keine Orden.' : 'Noch keine Orden in dieser Session. Scanne Karten, dann decken sie sich auf.') + '</p>') +
    (left ? '<h3>Noch ' + left + ' verborgen</h3><div class="slots" aria-hidden="true">' + '<i>?</i>'.repeat(left) + '</div>' : ''));
}
$('caseWho').onclick = e => { const b = e.target.closest('[data-who]'); if (b) { caseWho = b.dataset.who; renderCase(); } };
$('wNext').onclick = () => { if (cur) { const old = cur.wanted; pickWanted(cur).then(() => { if (cur.wanted === old) toastMsg('Keine andere Karte gefunden.'); }); } };
function scanDetails() { // Details für alle Karten nachladen (z. B. nach Offline-Phase)
  const s = cur; loadCards(Object.keys(s.cards), s).then(() => { if (cur === s && $('rank').classList.contains('on')) renderRank(); });
}
function afterScan() {
  scanDetails();
  if (cur.scans.some(s => s.flagged)) { renderReview(); show('review'); } else { renderRank(); show('rank'); }
}

// ---------- Prüfen ----------
function renderReview() {
  const list = cur.scans.filter(s => s.flagged);
  if (!list.length) { $('rvList').innerHTML = '<p class="leer">Alles geprüft.</p>'; return; }
  $('rvList').innerHTML = list.map(s => {
    const opts = s.cands.map(c => '<button class="opt' + (c.id === s.cardId ? ' sel' : '') + '" data-s="' + esc(s.id) + '" data-c="' + esc(c.id) + '">' +
      (c.img ? '<img alt="" loading="lazy" src="' + esc(c.img) + '">' : '<span style="display:block;aspect-ratio:63/88"></span>') + esc(c.name) + '<span class="muted">' + esc(c.id) + '</span></button>').join('');
    return '<div class="rv" id="rv-' + esc(s.id) + '"><h2>Nummer ' + esc(s.num) + '</h2><p class="muted">' + (s.ocr ? 'Gelesen: „' + esc(s.ocr) + '“' : 'Name nicht lesbar') + '</p>' +
      '<div class="opts">' + (opts || '<span class="muted">Keine Vorschläge, bitte suchen.</span>') + '</div>' +
      '<form class="srch" data-s="' + esc(s.id) + '"><input name="q" placeholder="Kartenname suchen" autocomplete="off"><button>Suchen</button></form>' +
      '<div class="two"><button data-keep="' + esc(s.id) + '"' + (s.cardId ? '' : ' disabled') + '>Auswahl passt</button><button class="ghost" data-del="' + esc(s.id) + '">Scan löschen</button></div></div>';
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
      return { id: c.id, name: c.name, img: (c.image = c.image || Bilder.basis(c.id, cur.lang)) ? c.image + '/low.webp' : '', hit };
    }).sort((a, b) => b.hit - a.hit);
    s.cands = res.map(({ id, name, img }) => ({ id, name, img }));
    save(); renderReview();
  } catch (err) { f.querySelector('button').textContent = 'Fehler'; }
});
$('btnRvDone').onclick = () => { renderRank(); show('rank'); };

// ---------- Rangliste ----------
let view = 'cards', who = '';
// Nur die ersten 10 Plätze, der Rest zum Ausklappen (bleibt bei Live-Updates offen, neuer Reiter klappt wieder ein)
const RK_TOP = 10;
let rkOpen = '';
const rkKey = () => cur.id + '|' + view + '|' + who;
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
  $('rkMeta').innerHTML = (isShared(cur) ? '<span class="live">live</span> ' + esc(persons((cur.shared.players || []).length) + ', du bist ' + cur.shared.me + '. ') : cur.shared ? 'Gemeinsame Session beendet. ' : '') +
    esc(fmtDate(cur.created) + ', ' + (setsOf(cur).length ? setLabel(setsOf(cur)) : LANG_NAME[cur.lang] || cur.lang));
  $('btnInvite').hidden = !isShared(cur);
  $('delTx').textContent = isShared(cur) && !cur.shared.owner ? 'Session verlassen' : 'Session löschen';
  if (isShared(cur)) ensureWatch(cur);
  const scans = visibleScans();
  renderWho();
  const lb = (cur.battles || []).at(-1)?.winner;
  $('rkChamp').innerHTML = lb ? '🏆 Letzter Champion: <b>' + esc(lb.tn || lb.name) + '</b>' + esc((lb.level > 1 && !lb.tn ? ' · Lv ' + lb.level : '') + (lb.player ? ' · ' + lb.player : '')) : '';
  $('stTotal').textContent = scans.length;
  $('stUnique').textContent = new Set(scans.map(s => s.cardId || '?' + s.num)).size;
  let sum = 0, any = false;
  for (const s of scans) { const p = s.cardId ? cur.cards[s.cardId]?.price : null; if (p != null) { sum += p; any = true; } }
  $('stValue').textContent = any ? euro(sum) : '–';
  $('stTotal').nextElementSibling.textContent = scans.length === 1 ? 'Karte' : 'Karten';
  const w = cur.wanted, nf = (cur.wantedFound || []).length;
  setHtml($('stWanted'), '<b>WANTED</b>' + (w?.img ? '<img alt="" src="' + esc(w.img + '/low.webp') + '">' : '<span class="back"></span>') +
    '<span class="nm">' + esc(w ? w.name : 'noch keine') + '</span><span>' + esc(w?.localId || '') + '</span>' + (nf ? '<span>' + nf + '× gefunden</span>' : ''));
  const fl = scans.filter(s => s.flagged).length;
  $('rkFlag').innerHTML = fl ? '<span>' + fl + (fl > 1 ? ' Karten' : ' Karte') + ' noch zu prüfen</span><button id="btnGoRv">Prüfen</button>' : '';
  document.querySelectorAll('#rank .tabs button').forEach((b, i) => { b.setAttribute('aria-selected', String(b.dataset.v === view)); if (b.dataset.v === view) b.parentNode.style.setProperty('--i', i); });
  if (view === 'recent') return renderRecent();
  const gs = groups();
  if (!gs.length) return rkEmpty();
  const max = gs[0].n, wins = new Map();
  for (const b of cur.battles || []) { for (const w of b.winner ? [b.winner, ...(b.mates || [])] : []) { const k = view === 'cards' ? w.id : Recog.speciesName(w.name || '').toLowerCase(); wins.set(k, (wins.get(k) || 0) + 1); } } // Team und Tag-Team: Sieg für jedes Mitglied
  const winsOf = e => view === 'rarity' ? 0 : wins.get(view === 'cards' ? e.id : e.key) || 0;
  const cm = c => c ? '<a href="' + esc(cmLink(c)) + '" target="_blank" rel="noopener" aria-label="' + esc(c.name) + ' auf Cardmarket ansehen">Cardmarket</a>' : '';
  const numOf = e => e.card?.localId ? e.card.localId + '/' + (e.card.total || e.num.split('/')[1]) : e.num;
  const row = (e, i) => {
    const nw = winsOf(e), c = e.card;
    const sub = view === 'cards' ? '<span class="sub">' + esc(numOf(e) + (c?.setName ? ', ' + c.setName : '')) + '</span><span class="sub">' + (c?.price != null ? '~' + esc(euro(c.price)) + ' ' : '') + cm(c) + '</span>' : '';
    const img = view === 'cards' && c?.img ? '<span class="imw"><img alt="" loading="lazy" src="' + esc(c.img) + '">' + (nw ? trophy(nw) : '') + '</span>' : '';
    return '<div class="rk" style="--w:' + Math.max(4, e.n / max * 100).toFixed(1) + '%"><span class="pos">' + (i + 1) + '</span>' + img + '<div class="grow"><span class="nm">' + esc(e.label) + (nw && !img ? ' ' + trophy(nw, true) : '') + '</span>' + sub +
      (e.flagged ? '<span class="flag">' + e.flagged + '× unsicher</span>' : '') + '</div><span class="cnt">' + e.n + '×</span></div>';
  };
  // Podium: Plätze 1–3 mit Kartenbild (nicht bei Seltenheit), danach die Liste
  const pod = view === 'rarity' ? 0 : Math.min(3, gs.length);
  const step = (e, i) => {
    const c = e.card, nw = winsOf(e), hi = c?.img ? Bilder.gross(c.img) : '';
    return '<li class="p' + (i + 1) + '"><span class="pimg">' + (hi ? '<img alt="" decoding="sync" src="' + esc(hi) + '" data-low="' + esc(c.img) + '">' : '<span class="back"></span>') + (nw ? trophy(nw) : '') + '</span>' +
      '<span class="nm">' + esc(e.label) + '</span>' + (view === 'cards' ? '<span class="sub">' + esc(numOf(e)) + '</span><span class="sub">' + (c?.price != null ? '~' + esc(euro(c.price)) : '') + '</span><span class="sub">' + cm(c) + '</span>' : '') +
      (e.flagged ? '<span class="flag">' + e.flagged + '× unsicher</span>' : '') + '<span class="step"><b>' + e.n + '×</b><span>Platz ' + (i + 1) + '</span></span></li>';
  };
  const rows = gs.map((e, i) => i < pod ? '' : row(e, i));
  const rest = rows.length - RK_TOP, open = rkOpen === rkKey();
  setHtml($('rkList'), (pod ? '<ol class="pod">' + gs.slice(0, pod).map(step).join('') + '</ol>' : '') + rows.slice(0, RK_TOP).join('') + (rest < 1 ? '' :
    '<button type="button" class="rkMore" data-rkmore aria-expanded="' + open + '">' + (open ? 'Ab Platz ' + (RK_TOP + 1) + ' einklappen' : rest + (rest === 1 ? ' weiteren Platz zeigen' : ' weitere Plätze zeigen')) + '</button>' +
    (open ? rows.slice(RK_TOP).join('') + '<button type="button" class="rkMore" data-rkmore="end">Einklappen</button>' : '')));
}
function rkEmpty() { setHtml($('rkList'), '<div class="leer"><p>' + (who ? esc(who) + ' hat noch keine Karten.' : 'Noch keine Karten in dieser Session.') + '</p>' + (who ? '' : '<button type="button" class="pri" data-scannen>Erste Karte scannen</button>') + '</div>'); }
$('rkList').addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.low) { t.src = t.dataset.low; t.removeAttribute('data-low'); } }, true); // großes Bild fehlt: kleines nehmen
// Filter pro Person (nur gemeinsame Sessions)
function renderWho() {
  if (!cur.shared) { $('rkWho').innerHTML = ''; who = ''; return; }
  const names = [...new Set([...(cur.shared.players || []), ...cur.scans.map(s => s.player).filter(Boolean)])];
  if (who && !names.includes(who)) who = '';
  const n = p => cur.scans.filter(s => s.player === p).length;
  $('rkWho').innerHTML = '<button data-who="" aria-pressed="' + (!who) + '">Alle <b>' + cur.scans.length + '</b></button>' +
    names.sort((a, b) => n(b) - n(a)).map(p => '<button data-who="' + esc(p) + '" aria-pressed="' + (who === p) + '">' + esc(p) + ' <b>' + n(p) + '</b></button>').join('');
}
$('rkWho').onclick = e => { const b = e.target.closest('[data-who]'); if (b) { who = b.dataset.who; renderRank(); } };
const inviteLink = s => location.origin + location.pathname + '?s=' + encodeURIComponent(s.shared.code);
$('btnInvite').onclick = async () => {
  const url = inviteLink(cur), text = 'Mach mit bei „' + cur.name + '“ in Cardlocke: ' + url;
  try { if (navigator.share) { await navigator.share({ title: cur.name, text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); showCopy(url, 'Link kopiert. Schick ihn an die anderen:'); } catch (e) { showCopy(url, 'Link markieren und kopieren:'); }
};

// Zuletzt hinzugefügt: jeder Scan einzeln, neueste oben, mit Mülleimer
const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>';
function renderRecent() {
  const list = visibleScans().slice().reverse();
  if (!list.length) return rkEmpty();
  setHtml($('rkList'), list.map(s => {
    const c = s.cardId ? cur.cards[s.cardId] : null;
    const name = c?.name || 'Unbekannt';
    const num = c?.localId ? c.localId + '/' + (c.total || String(s.num).split('/')[1] || '') : s.num;
    const time = new Date(s.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    return '<div class="rk">' + (c?.img ? '<span class="imw"><img alt="" loading="lazy" src="' + esc(c.img) + '"></span>' : '<span class="imw"><span class="back"></span></span>') +
      '<div class="grow"><span class="nm">' + esc(name) + '</span><span class="sub">' + esc(num + (c?.setName ? ', ' + c.setName : '')) + '</span>' +
      '<span class="sub">' + esc(time) + ' Uhr' + (s.player ? ', ' + esc(s.player) : '') + '</span>' + (s.flagged ? '<span class="flag">unsicher</span>' : '') + '</div>' +
      '<button class="ic del" data-delscan="' + esc(s.id) + '" aria-label="' + esc(name) + ' entfernen">' + TRASH + '</button></div>';
  }).join(''));
}
$('rkList').addEventListener('click', e => {
  const more = e.target.closest('[data-rkmore]');
  if (more) {
    rkOpen = rkOpen === rkKey() ? '' : rkKey(); renderRank();
    if (more.dataset.rkmore === 'end') $('rkList').querySelector('[data-rkmore]')?.scrollIntoView({ block: 'center' });
    return;
  }
  if (e.target.closest('[data-scannen]')) return openScan(cur);
  const b = e.target.closest('[data-delscan]'); if (!b || !cur) return;
  dropScan(b.dataset.delscan); renderRank();
});
document.querySelector('#rank .tabs').onclick = e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; rkOpen = ''; renderRank(); } };
$('rkFlag').onclick = e => { if (e.target.id === 'btnGoRv') { renderReview(); show('review'); } };
$('btnActs').onclick = () => { $('actH').textContent = cur.name; $('copyBox').style.display = 'none'; sheet('actDlg', true); };

// ---------- Kampfmodus (Free for all) ----------
// Jede verschiedene Pokémon-Karte der Session kämpft (in gemeinsamen Sessions die aller Spieler).
// Doppelte Karten = Level (+4 % pro Level). Besitzer = wer die Karte am häufigsten gezogen hat.
let arena = null, btSpeed = (() => { try { const v = parseFloat(localStorage.getItem(KEY + '.speed')) || 1; return v >= 2 ? 2 : v === 1.5 ? 1.5 : 1; } catch (e) { return 1; } })(); // Tempo 1, 1,5 oder 2 (früher bis 3, wird zu 2)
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
    out.push(Battle.sarFix({ id, name: c.name, en: c.en || '', img: c.img, type: (c.types || [])[0] || 'Colorless', hp: c.hp, dmg: c.dmg, atk: c.atk, atkEn: c.atkEn || '', duo: true, retreat: c.retreat, weak: c.weak || [], resist: c.resist || [], level: e.n, owner, rar: c.rarEn || c.rarity || '', stars: artStars(c.rarEn || c.rarity), ex: /(^|[\s-])ex$|(^|[\s-])EX(\s|$)/i.test(String(c.en || c.name).trim()) || /\sex(\s|$)/i.test(c.name) , mew: /^mew$/i.test(Recog.speciesName(String(c.en || c.name || '')).trim()) }));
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
function setSpeedBtn() { $('btSpeed').setAttribute('aria-pressed', String(btSpeed === 1.5)); $('btSpeed2').setAttribute('aria-pressed', String(btSpeed === 2)); if (arena) arena.speed = btSpeed; }
const setSpeed = v => { btSpeed = btSpeed === v ? 1 : v; try { localStorage.setItem(KEY + '.speed', String(btSpeed)); } catch (e) { } setSpeedBtn(); }; // ×1,5 / ×2 an, nochmal tippen = normal
$('btSpeed').onclick = () => setSpeed(1.5); $('btSpeed2').onclick = () => setSpeed(2);
$('btBack').onclick = () => { if (!$('btPick').hidden) return pickStep === 'arena' ? openFfaMode() : openBattleMenu(); if (tb) return openFfaPick(); if (arena) arena.stop(); arena = null; tour = null; clActiveFor = null; clFightOn = false; renderRank(); show('rank'); };
// Free for all: erst den Modus wählen (Klassisch oder eines der Turniere, turnier.js), dann das Stadion (Zufall zuerst)
const lsGet = (k, d) => { try { return localStorage.getItem(KEY + k) || d; } catch (e) { return d; } }, lsSet = (k, v) => { try { localStorage.setItem(KEY + k, v); } catch (e) { } };
let ffaMode = lsGet('.ffaMode', 'ffa'), pickStep = 'mode';
if (!Turnier.MODES[ffaMode]) ffaMode = 'ffa';
const ffaRule = { team: lsGet('.ffaRule.team', 'random'), tag: lsGet('.ffaRule.tag', 'random') }; // wie Teams und Paare gebildet werden
let ffaSize = Turnier.teamSize(lsGet('.ffaSize', Turnier.TEAM)); // Teammodus: Pokémon je Team
const sizeRow = () => '<div class="tmSize"><span>Pokémon je Team</span><button type="button" data-size="-1" aria-label="Kleinere Teams"' + (ffaSize <= Turnier.TEAM_MIN ? ' disabled' : '') + '>−</button><b aria-live="polite">' + ffaSize + '</b><button type="button" data-size="1" aria-label="Größere Teams"' + (ffaSize >= Turnier.TEAM_MAX ? ' disabled' : '') + '>+</button></div>';
const setSize = d => { ffaSize = Turnier.teamSize(ffaSize + d); lsSet('.ffaSize', ffaSize); };
function openFfaMode() {
  if (!cur) return;
  if (arena) arena.stop(); arena = null; tour = tb = null; clActiveFor = null; clFightOn = false; pickStep = 'mode';
  battleUi('pick'); show('battle');
  const tile = id => { const m = Turnier.MODES[id]; return '<div class="tmCard' + (id === ffaMode ? ' last' : '') + '"><button type="button" class="tmGo" data-mode="' + id + '"><span class="tmEm" aria-hidden="true">' + m.em + '</span><span class="g"><b>' + esc(m.n) + '</b><span>' + esc(m.txt) + '</span></span><span class="tmAr" aria-hidden="true">›</span></button>' +
    (m.rule ? '<div class="tmRule" role="group" aria-label="' + (id === 'tag' ? 'Partner' : 'Teams') + ' bilden nach">' + Object.entries(Turnier.RULES).map(([k, n]) => '<button type="button" data-rule="' + k + '" data-for="' + id + '" aria-pressed="' + (ffaRule[id] === k) + '">' + esc(n) + '</button>').join('') + '</div>' + (id === 'team' ? sizeRow() : '') : '') + '</div>'; };
  $('btPick').innerHTML = '<h2>Modus wählen</h2>' + tile('ffa') + '<h3 class="tmH">Tournament</h3>' + ['half', 'king', 'team', 'tag'].map(tile).join('');
}
let ffaArena = (() => { try { return localStorage.getItem(KEY + '.ffaArena') || 'random'; } catch (e) { return 'random'; } })();
function openFfaPick() {
  if (!cur) return;
  if (arena) arena.stop(); arena = null; clActiveFor = null; clFightOn = false;
  pickStep = 'arena'; tour = tb = null; battleUi('pick'); show('battle');
  if (ffaArena !== 'random' && !Battle.ARENAS[ffaArena]) ffaArena = 'random';
  const tile = (id, pic, n, sub) => '<button data-ffa="' + id + '" class="stBtn' + (id === ffaArena ? ' last' : '') + '"><span class="stPic">' + pic + '</span><b>' + esc(n) + '</b><span class="muted">' + esc(sub) + '</span></button>', ids = Object.keys(Battle.ARENAS);
  $('btPick').innerHTML = '<h2>Stadion wählen <span class="muted">· ' + esc(Turnier.MODES[ffaMode].n) + '</span></h2><div class="stGrid">' + tile('random', '<span class="stDice">🎲</span>', 'Zufall', 'jedes Mal ein anderes Stadion') +
    ids.map(id => { const a = Battle.ARENAS[id]; return tile(id, '<canvas width="216" height="162" aria-hidden="true"></canvas>', a.em + ' ' + a.n, a.tags || ''); }).join('') + '</div>';
  // Vorschaubilder nacheinander malen, damit die Auswahl sofort da ist
  const cvs = [...$('btPick').querySelectorAll('canvas')];
  const next = i => { const cv = cvs[i]; if (!cv?.isConnected || $('btPick').hidden) return; const b = ArenaArt.bg(ids[i], true), h = b.width * 0.75; cv.width *= 2; cv.height *= 2; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, (b.height - h) * 0.24, b.width, h, 0, 0, cv.width, cv.height); setTimeout(next, 0, i + 1); };
  setTimeout(next, 30, 0);
}
$('btPick').onclick = e => {
  const sz = e.target.closest('[data-size]'); if (sz) { setSize(+sz.dataset.size); const row = sz.parentNode, d = sz.dataset.size; row.outerHTML = sizeRow(); const n = $('btPick').querySelector('[data-size="' + d + '"]'); if (!n.disabled) n.focus({ preventScroll: true }); return; }
  const ru = e.target.closest('[data-rule]'), mo = e.target.closest('[data-mode]');
  if (ru) { ffaRule[ru.dataset.for] = ru.dataset.rule; lsSet('.ffaRule.' + ru.dataset.for, ru.dataset.rule); return ru.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === ru))); }
  if (mo) { ffaMode = mo.dataset.mode; lsSet('.ffaMode', ffaMode); return openFfaPick(); }
  const b = e.target.closest('[data-ffa]'); if (!b) return;
  ffaArena = b.dataset.ffa; ArenaArt.vor(ffaArena); try { localStorage.setItem(KEY + '.ffaArena', ffaArena); } catch (e) { }
  openBattle();
};
let ffaLast = ''; // Zufall: nicht zweimal hintereinander dasselbe Stadion
function ffaArenaId() {
  if (Battle.ARENAS[ffaArena]) return ffaLast = ffaArena;
  const ids = Object.keys(Battle.ARENAS).filter(id => id !== ffaLast); return ffaLast = ids[Math.floor(Math.random() * ids.length)];
}
async function openBattle() {
  if (!cur) return;
  const s = cur;
  if (arena) arena.stop(); arena = null; tb = null; clActiveFor = null; clFightOn = false;
  battleUi('ffa');
  $('btEnd').hidden = true; $('btLog').textContent = ''; $('btCanvas').hidden = false; setSpeedBtn();
  show('battle');
  const ids = [...new Set(s.scans.map(x => x.cardId).filter(Boolean))].filter(id => { const c = s.cards[id]; return !(c?.bt >= 2 && (c.img || c.bt >= 4)); });
  for (let i = 0; i < ids.length; i += 4) {
    $('btInfo').textContent = 'Lade Kartenwerte … ' + i + '/' + ids.length;
    await Promise.all(ids.slice(i, i + 4).map(id => ensureCard(id, s.lang)));
    if (cur !== s || !$('battle').classList.contains('on')) return;
  }
  const cards = battleCards(s);
  const M = Turnier.MODES[ffaMode];
  if (cards.length < M.min) {
    $('btInfo').textContent = ''; $('btCanvas').hidden = true;
    $('btEnd').hidden = false;
    $('btEnd').innerHTML = '<p>Für ' + (ffaMode === 'ffa' ? 'einen Kampf' : '„' + esc(M.n) + '“') + ' braucht es mindestens ' + M.min + ' Pokémon-Karten mit Bild und Werten.' + (ids.length ? ' Einige Kartenwerte konnten nicht geladen werden (Internet?).' : '') + '</p><div class="btAct"><button id="btModus">Anderer Modus</button><button class="pri" id="btRank">Zur Übersicht</button></div>';
    return;
  }
  if (M.rule && ffaRule[ffaMode] === 'own') return ffaBuild(s, cards);
  ffaStart(s, cards);
}
// own = selbst gewählte Teams oder Paare [{ n, id, cards }]; wer in keinem steckt, macht nicht mit
function ffaStart(s, all, own) {
  tb = null;
  const cards = own ? Object.assign(own.flatMap(t => t.cards), { noImg: all.noImg }) : all;
  // Ein Turnier (oder ein klassischer Kampf): sum = Schaden, K.o.s und Zeit je Karte über alle Kämpfe, pl = Bestwerte je Spieler für die Orden
  tour = { s, mode: ffaMode, cards, field: cards, round: 1, sum: new Map(), pl: new Map(), out: [], spec: null, all, own };
  if (tour.mode === 'half') tour.rounds = Turnier.rounds(cards.length);
  if (tour.mode === 'team') { tour.teams = own || Turnier.teams(cards, ffaRule.team, ffaKey, Math.random, ffaSize); tour.tree = [Turnier.bracket(tour.teams)]; return ffaPlan(); }
  if (tour.mode === 'tag') { tour.teams = own || Turnier.pairs(cards, ffaRule.tag, ffaKey); tour.field = tour.teams.flatMap(p => p.cards.map(c => ({ ...c, team: p.id }))); }
  ffaFight(tour.field, { king: tour.mode === 'king', tag: tour.mode === 'tag' });
}
let tour = null;
// Teams oder Paare selbst zusammenstellen: oben das gewählte Team mit seinen Plätzen, darunter alle Pokémon ohne Team.
// tb = { s, cards, tag, teams: [{ n, cards }], on: gewähltes Team, q: Suche }. Die Auswahl bleibt in der Session gespeichert (s.ffaTeams).
let tb = null;
const tbMax = () => tb.tag ? 2 : ffaSize, tbWord = () => tb.tag ? 'Paar' : 'Team';
function ffaBuild(s, cards) {
  const tag = ffaMode === 'tag', by = new Map(cards.map(c => [c.id, c])); tb = { s, cards, tag, teams: [], on: 0, q: '' };
  for (const t of s.ffaTeams?.[ffaMode] || []) { const L = []; for (const id of t.ids) if (by.has(id) && L.length < tbMax()) { L.push(by.get(id)); by.delete(id); } tb.teams.push({ n: t.n, cards: L }); }
  while (tb.teams.length < 2) tb.teams.push({ n: Turnier.freeName(tb.teams, tbWord()), cards: [] });
  tour = null; ffaClear();
  $('btTitle').textContent = tag ? '🤝 Paare wählen' : '🛡️ Teams wählen';
  $('btEnd').innerHTML = '<div id="tb"><div id="tbTop"></div><div id="tbSize"></div><div class="tbQ"><input id="tbQ" type="search" placeholder="Name, Typ oder Set suchen" aria-label="Pokémon suchen" autocomplete="off"></div><div id="tbPool"></div><div class="btNext" id="tbNext"></div></div>';
  $('tbQ').oninput = e => { tb.q = e.target.value; tbPool(); };
  $('tb').onclick = tbClick; $('tb').onchange = e => { if (e.target.id === 'tbName') { const t = tb.teams[tb.on]; t.n = e.target.value.trim().slice(0, 24) || Turnier.freeName(tb.teams.filter(x => x !== t), tbWord()); tbDraw(); } };
  $('tb').onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'tbName') e.target.blur(); };
  tbDraw();
}
const tbFree = () => { const on = new Set(tb.teams.flatMap(t => t.cards.map(c => c.id))); return tb.cards.filter(c => !on.has(c.id)); };
function tbSave() { (tb.s.ffaTeams = tb.s.ffaTeams || {})[tb.tag ? 'tag' : 'team'] = tb.teams.map(t => ({ n: t.n, ids: t.cards.map(c => c.id) })); save(); }
function tbDraw() {
  const t = tb.teams[tb.on], max = tbMax(), w = tbWord(), left = $('tbTop').querySelector('.tbTabs')?.scrollLeft || 0;
  $('tbTop').innerHTML = '<div class="tbTabs">' + tb.teams.map((x, i) => '<button type="button" data-tt="' + i + '" aria-pressed="' + (i === tb.on) + '">' + esc(x.n) + ' <span>' + x.cards.length + '/' + max + '</span></button>').join('') + '<button type="button" id="tbAdd" aria-label="' + w + ' hinzufügen">+ ' + w + '</button></div>' +
    '<div class="tbBox"><div class="tbHead">' + (tb.tag ? '<b>' + esc(t.n) + '</b>' : '<input id="tbName" maxlength="24" value="' + esc(t.n) + '" aria-label="Teamname" autocomplete="off">') + '<button type="button" id="tbDel"' + (tb.teams.length > 2 || t.cards.length ? '' : ' disabled') + '>' + (tb.teams.length > 2 ? 'Löschen' : 'Leeren') + '</button></div>' +
    '<div class="tbSlots">' + Array.from({ length: max }, (_, i) => t.cards[i] ? '<button type="button" data-out="' + i + '" aria-label="' + esc(t.cards[i].name) + ' herausnehmen">' + ffaMini(t.cards[i]) + '<span class="tbX" aria-hidden="true">×</span><span class="tbN">' + esc(t.cards[i].name) + '</span></button>' : '<span class="tbE"></span>').join('') + '</div></div>'; $('tbSize').innerHTML = tb.tag ? '' : sizeRow();
  const tabs = $('tbTop').querySelector('.tbTabs'), act = tabs.children[tb.on]; tabs.scrollLeft = left;
  if (act.offsetLeft < left || act.offsetLeft + act.offsetWidth > left + tabs.clientWidth) tabs.scrollLeft = act.offsetLeft - 20;
  tbPool();
}
function tbPool() {
  const F = tbFree(), q = Recog.norm(tb.q), set = c => tb.s.cards[c.id]?.setName || '', full = tb.teams.filter(t => t.cards.length);
  const L = F.filter(c => !q || Recog.norm([c.name, TYPE_DE[c.type] || c.type, set(c)].join(' ')).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  $('tbPool').innerHTML = '<div class="tbInfo"><span>' + (F.length ? F.length + ' ohne ' + tbWord() + '<small>machen nicht mit</small>' : 'Alle Pokémon sind verteilt') + '</span>' + (F.length ? '<button type="button" id="tbFill">Rest zufällig verteilen</button>' : '') + '</div>' +
    (L.length ? '<div class="tbGrid">' + L.map(c => '<button type="button" data-in="' + esc(c.id) + '" title="' + esc(set(c)) + '">' + ffaMini(c, 4 / 3) + '<b>' + esc(c.name) + '</b><span>' + esc(TYPE_DE[c.type] || c.type) + '</span><span>KP ' + Math.round(Battle.effHp(c)) + (c.owner ? ' · ' + esc(c.owner) : '') + '</span></button>').join('') + '</div>' : F.length ? '<p class="muted">Keine Treffer.</p>' : '');
  $('tbNext').innerHTML = '<button type="button" class="pri" id="tbGo"' + (full.length > 1 ? '>' + (tb.tag ? 'Kampf starten (' + full.length + ' Paare)' : 'Weiter zum Turnier (' + full.length + ' Teams)') : ' disabled>Mindestens 2 ' + (tb.tag ? 'Paare' : 'Teams') + ' füllen') + '</button>';
  $('btInfo').textContent = (tb.cards.length - F.length) + ' von ' + tb.cards.length + ' Pokémon verteilt';
}
function tbClick(e) {
  const b = e.target.closest('button'); if (!b || !tb) return; e.stopPropagation();
  const d = b.dataset, T = tb.teams, t = T[tb.on], max = tbMax(), refocus = sel => $('tb')?.querySelector(sel)?.focus({ preventScroll: true });
  if (b.id === 'tbGo') { const own = T.filter(x => x.cards.length).map((x, id) => ({ n: x.n, id, cards: x.cards.slice() })); return ffaStart(tb.s, tb.cards, own); }
  if (d.tt) { tb.on = +d.tt; tbDraw(); return refocus('[data-tt="' + tb.on + '"]'); }
  if (d.in) {
    if (t.cards.length >= max) { const i = T.findIndex(x => x.cards.length < max); if (i >= 0) tb.on = i; else { T.push({ n: Turnier.freeName(T, tbWord()), cards: [] }); tb.on = T.length - 1; } }
    T[tb.on].cards.push(tb.cards.find(c => c.id === d.in));
  }
  else if (d.out) t.cards.splice(+d.out, 1);
  else if (b.id === 'tbAdd') { T.push({ n: Turnier.freeName(T, tbWord()), cards: [] }); tb.on = T.length - 1; }
  else if (b.id === 'tbDel') { if (T.length > 2) { T.splice(tb.on, 1); tb.on = Math.min(tb.on, T.length - 1); } else t.cards = []; }
  else if (b.id === 'tbFill') Turnier.fill(T, tbFree(), max, tbWord());
  else if (d.size) { setSize(+d.size); for (const x of T) x.cards.length = Math.min(x.cards.length, ffaSize); } // zu viele: die letzten zurück zu den Übrigen
  else return;
  tbSave(); tbDraw(); if (d.size) refocus('[data-size="' + d.size + '"]:not([disabled])');
}
const ffaKey = (c, rule) => { const id = setIdOf(c.id); return rule === 'type' ? { k: c.type, n: TYPE_DE[c.type] || c.type } : { k: id, n: cur.cards[c.id]?.setName || id }; };
const ffaPl = f => f.owner || (cur.shared ? cur.shared.me : '');
// Einen Kampf starten; „Kampf neu starten“ nimmt dieselben Karten und dasselbe Stadion
function ffaFight(cards, opts, arenaId = ffaArenaId()) {
  const T = tour, s = T.s; T.spec = [cards, opts, arenaId]; ffaMenu(false);
  if (arena) arena.stop();
  $('btEnd').hidden = true; $('btEnd').innerHTML = ''; $('btCanvas').hidden = false; $('btLog').hidden = $('btSpeed').hidden = $('btSpeed2').hidden = false;
  const sim = new Battle.Sim(cards, Math.random, { ...opts, arena: arenaId });
  $('btTitle').textContent = sim.arena.em + ' ' + sim.arena.n;
  const no = T.cards.noImg;
  $('btLog').textContent = no ? no + (no === 1 ? ' Karte ohne Bild macht' : ' Karten ohne Bild machen') + ' noch nicht mit.' : 'Tippe ein Pokémon an: Werte und Attacken';
  let lastInfo = 0, fin = false;
  arena = new Battle.Arena($('btCanvas'), sim, {
    onFrame(sm) {
      const now = performance.now(); if (now - lastInfo < 250) return; lastInfo = now;
      $('btInfo').textContent = sm.teams ? sm.alive().length + ' von ' + sm.total + ' stehen noch' : 'Im Ring ' + sm.alive().length + ' · Warteschlange ' + sm.queue.length + ' · K.o. ' + sm.ko.length + ' von ' + sm.total;
      ffaLive(sm);
    },
    onKo(ev) { $('btLog').textContent = ev.fall ? (ev.a && ev.a !== ev.b ? ev.a.name + ' stößt ' + ev.b.name + ' aus dem Ring' : ev.b.name + ' stürzt aus dem Ring') : ev.a && ev.a !== ev.b ? ev.a.name + ' besiegt ' + ev.b.name : ev.b.name + ' ist erledigt'; },
    onEnd(sm) { if (fin || cur !== s || (arena ? arena.sim !== sm : T.mode !== 'ffa')) return; fin = true; ffaDone(T, sm); } // abgebrochen oder neu gestartet: zählt nicht (ein fertiger klassischer Kampf schon)
  });
  arena.speed = btSpeed; window.__lastSpeed = btSpeed; ffaLiveInit(); $('btOpt').hidden = false; arena.start(); window.scrollTo(0, 0);
}
// Kampf vorbei: mitzählen, dann nächste Runde oder Auswertung
function ffaDone(T, sm) {
  ffaMenu(false); $('btOpt').hidden = true;
  for (const f of sm.ranking) {
    const q = T.sum.get(f.id) || { d: 0, k: 0, t: 0 }; q.d += Math.round(f.dealt || 0); q.k += f.kills || 0; q.t += f.ringTime || 0; T.sum.set(f.id, q);
    const p = T.pl.get(ffaPl(f)) || { player: ffaPl(f), kills: 0, dmg: 0, rings: 0 }; p.kills = Math.max(p.kills, f.kills || 0); p.dmg = Math.max(p.dmg, Math.round(f.dealt || 0)); p.rings += f.rings || 0; T.pl.set(p.player, p);
  }
  if (T.mode === 'half') {
    const L = sm.liveList().map(x => x.f), n = Turnier.advance(L.length);
    if (n) { L.slice(n).forEach(f => { f.outR = T.round; }); T.out.unshift(...L.slice(n)); return ffaCut(sm, L, n); }
  }
  if (T.mode === 'team') {
    const m = T.now; m.win = sm.winTeam === 'p' ? m.a : m.b; m.sm = sm; T.last = m;
    const R = T.tree.at(-1);
    if (R.matches.every(x => x.win)) { const L = Turnier.nextRound(R); if (L.length > 1) T.tree.push(Turnier.bracket(L)); else return battleEnd(T.s, sm); }
    return ffaPlan();
  }
  battleEnd(T.s, sm);
}
const ffaClear = () => { ffaSel = null; if (arena) { arena.sel = null; arena.stop(); } arena = null; $('btLive').hidden = $('btSel').hidden = $('btCanvas').hidden = $('btOpt').hidden = $('btLog').hidden = $('btSpeed').hidden = $('btSpeed2').hidden = true; $('btEnd').hidden = false; window.scrollTo(0, 0); };
const ffaMini = (c, w = 1) => '<span class="lvI">' + (c.img ? '<img alt="" loading="lazy" style="' + picCss(c, w) + '" src="' + esc(c.img) + '">' : '') + '</span>';
// 50 %: Tabelle nach der Runde, darüber die Linie bis wohin es weitergeht
function ffaCut(sm, L, n) {
  const T = tour, last = !Turnier.advance(n); ffaClear();
  ffaEnd = { sm, list: L, kick: i => 'Platz ' + (i + 1) + ' von ' + L.length + (i < n ? ' · weiter' : ' · ausgeschieden') };
  $('btTitle').textContent = '✂️ Runde ' + T.round + ' von ' + T.rounds + ' vorbei'; $('btInfo').textContent = n + ' von ' + L.length + ' kommen weiter';
  const row = (f, i) => '<li tabindex="0" role="button" data-rk="' + i + '"' + (i < n ? '' : ' class="out"') + '><span class="mN">' + (i + 1) + '</span>' + ffaMini(f) + '<b>' + esc(f.name) + '</b><span class="cuS">' + ClArt.statIcon('dmg') + Math.round(f.dealt || 0).toLocaleString('de-DE') + '</span><span class="cuS k">' + ClArt.statIcon('ko') + (f.kills || 0) + '</span><span class="cuS z">' + mmss(f.ringTime || 0) + '</span></li>';
  $('btEnd').innerHTML = '<ol class="cuList">' + L.slice(0, n).map(row).join('') + '<li class="cuLine">Hier ist Schluss: ' + (L.length - n) + ' ausgeschieden</li>' + L.slice(n).map((f, i) => row(f, i + n)).join('') + '</ol>' +
    '<div class="btNext"><button class="pri" id="btGo">' + (last ? 'Letzte Runde starten' : 'Nächste Runde') + ' (' + n + ' Pokémon)</button></div>';
  T.go = () => { const keep = new Set(L.slice(0, n).map(f => f.id)); T.field = T.field.filter(c => keep.has(c.id)); T.round++; ffaFight(T.field, {}); };
}
// Teammodus: Stand des Turniers mit dem nächsten Kampf
const tmPics = t => '<span class="tmPics">' + t.cards.map(c => ffaMini(c)).join('') + '</span>';
const tmSide = (t, m) => '<div class="tmS' + (m.win ? (m.win === t ? ' win' : ' out') : '') + '"><b>' + esc(t.n) + '</b>' + tmPics(t) + '</div>';
const tmMatch = (m, now) => '<li class="tmM' + (now ? ' now' : '') + '">' + tmSide(m.a, m) + '<span class="tmV">' + (m.win ? (m.win === m.a ? '‹' : '›') : 'vs') + '</span>' + tmSide(m.b, m) + '</li>';
const tmRound = (R, i) => { const n = R.matches.length * 2 + (R.bye ? 1 : 0); return 'Runde ' + (i + 1) + (Turnier.roundName(n) ? ' · ' + Turnier.roundName(n) : ''); };
const tmTree = (tree, now) => tree.map((R, i) => [R, i]).reverse().map(([R, i]) => '<h3 class="btH">' + tmRound(R, i) + '</h3><ul class="tmL">' + R.matches.map(m => tmMatch(m, m === now)).join('') + (R.bye ? '<li class="tmBye"><b>' + esc(R.bye.n) + '</b> hat ein Freilos</li>' : '') + '</ul>').join('');
function ffaPlan() {
  const T = tour, i = T.tree.length - 1, R = T.tree[i], m = R.matches.find(x => !x.win), L = T.last; ffaClear();
  $('btTitle').textContent = '🛡️ ' + tmRound(R, i); $('btInfo').textContent = 'Kampf ' + (R.matches.indexOf(m) + 1) + ' von ' + R.matches.length + ' · ' + T.teams.length + ' Teams';
  $('btEnd').innerHTML = (L ? '<div class="tmWin"><b>' + esc(L.win.n) + ' gewinnt</b><span>gegen ' + esc((L.win === L.a ? L.b : L.a).n) + (L.sm.timeUp ? ' nach Ablauf der Zeit' : '') + ', ' + L.sm.alive().filter(f => f.team === L.sm.winTeam).length + ' von ' + L.win.cards.length + ' stehen noch.</span></div>' : '') +
    tmTree(T.tree, m) + '<div class="btNext"><button class="pri" id="btGo">' + (L ? 'Nächster Kampf' : 'Turnier starten') + ': ' + esc(m.a.n) + ' gegen ' + esc(m.b.n) + '</button>' + (!L && T.own ? '<button id="btTb">Teams ändern</button>' : '') + '</div>';
  T.go = () => { T.now = m; ffaFight([...m.a.cards.map(c => ({ ...c, team: 'p' })), ...m.b.cards.map(c => ({ ...c, team: 'e' }))], { teams: true, ffa: true, limit: Turnier.FIGHT_MAX }); };
}
// Optionen in der Arena (nur Free for all): Solange das Menü offen ist, steht der Kampf
function ffaMenu(on) {
  const m = $('btMenu'), was = !m.hidden; m.hidden = !on; $('btOpt').setAttribute('aria-expanded', String(on)); if (arena) arena.paused = on;
  if (on) { $('moEnd').textContent = tour?.mode === 'ffa' ? 'Modus wechseln' : 'Turnier abbrechen'; $('moGo').focus({ preventScroll: true }); } else if (was) $('btOpt').focus({ preventScroll: true });
}
$('btOpt').onclick = () => ffaMenu($('btMenu').hidden);
$('btMenu').onkeydown = e => { if (e.key === 'Escape') ffaMenu(false); };
$('btMenu').onclick = e => {
  const id = e.target.id; if (e.target === $('btMenu') || id === 'moGo') return ffaMenu(false);
  if (!tour || !arena) return;
  if (id === 'moNew') ffaFight(...tour.spec);
  else if (id === 'moEnd') { ffaMenu(false); openFfaMode(); }
  else if (id === 'moSkip') { // ohne Bild zu Ende rechnen
    const a = arena, sm = a.sim; ffaMenu(false); a.ended = true;
    for (let n = 0; !sm.done && n < 400000; n++) { sm.step(0.034); sm.events.length = 0; }
    a.opts.onEnd(sm);
  }
};
// Unter der Arena, live: eine Liste mit Schaden, K.o.s und Zeit im Ring; Platz 1–3 der Lebenden mit Gold-, Silber- und Bronzerand
let ffaRows = new Map();
const setTxt = (el, v) => { if (el.textContent !== v) el.textContent = v; };
function ffaLiveInit() {
  ffaRows = new Map(); $('btDmg').innerHTML = ''; $('btDmg').scrollTop = 0; ffaShow(null);
  const T = tour, md = T.mode; $('btLive').className = md + (md === 'team' && Math.max(T.now.a.cards.length, T.now.b.cards.length) > 5 ? ' many' : ''); $('btTeams').hidden = md !== 'team'; $('btDmg').parentNode.hidden = md === 'team';
  $('btLvH').textContent = md === 'half' ? (T.round === T.rounds ? 'Letzte Runde' : 'Runde ' + T.round + '/' + T.rounds + ' · Top ' + Turnier.advance(T.field.length) + ' weiter') : md === 'king' ? 'Kill-King' : md === 'tag' ? 'Paare' : 'Rangliste';
  if (md === 'team') $('btTeams').innerHTML = [['p', T.now.a], ['e', T.now.b]].map(([k, t]) => '<section class="tC ' + k + '"><h3><b>' + esc(t.n) + '</b><span></span></h3><div class="tCs"></div></section>').join('');
}
// Zelle mit Bild, Name und darunter Schaden, K.o.s und Zeit: Teammodus und Tag-Team
function lvCell(f) {
  let r = ffaRows.get(f);
  if (!r) {
    const el = document.createElement('div'); el.className = 'lvC'; el.tabIndex = 0; el.setAttribute('role', 'button');
    el.innerHTML = ffaMini(f) + '<i style="background:' + Battle.COL[f.k] + '"></i><span class="lvT"><b>' + esc(f.name) + '</b><span>' + ClArt.statIcon('dmg') + '<u></u>' + ClArt.statIcon('ko') + '<u></u><u></u></span></span>';
    const u = el.querySelectorAll('u'); r = { el, bar: el.querySelector('i'), d: u[0], k: u[1], z: u[2] }; ffaRows.set(f, r);
  }
  return r;
}
function lvFill(f, x, mx) {
  const r = lvCell(f), cls = 'lvC' + (f.alive || !x ? '' : ' out'); if (r.el.className !== cls) r.el.className = cls;
  r.bar.style.width = ((x ? x.d : 0) / mx * 100).toFixed(1) + '%'; setTxt(r.d, (x ? x.d : 0).toLocaleString('de-DE')); setTxt(r.k, String(x ? x.k : 0)); setTxt(r.z, mmss(x ? x.time : 0)); return r;
}
const lvPut = (box, el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null); };
// Teammodus: links Blau (unten in der Arena), rechts Rot
function ffaLiveTeam(L, mx) {
  for (const k of ['p', 'e']) {
    const sec = $('btTeams').querySelector('.' + k), M = L.filter(x => x.f.team === k); if (!sec) continue;
    M.forEach((x, i) => lvPut(sec.lastElementChild, lvFill(x.f, x, mx).el, i));
    setTxt(sec.querySelector('h3 span'), M.filter(x => x.f.alive).length + '/' + M.length); sec.classList.toggle('lost', !M.some(x => x.f.alive));
  }
}
// Tag-Team: ein Paar je Zeile, Partner nebeneinander; Farbe wie der Ring unter den Karten
function ffaLiveTag(L, mx) {
  const by = new Map(); for (const x of L) { if (!by.has(x.f.team)) by.set(x.f.team, []); by.get(x.f.team).push(x); }
  const add = (P, k) => P.reduce((a, x) => a + x[k], 0), box = $('btDmg');
  const R = [...by.values()].map(P => ({ P, on: P.some(x => x.f.alive), k: add(P, 'k'), d: add(P, 'd') })).sort((a, b) => b.on - a.on || b.k - a.k || b.d - a.d);
  R.forEach(({ P, on }, i) => {
    const id = P[0].f.team, key = 'p' + id; let li = ffaRows.get(key)?.el;
    if (!li) { li = document.createElement('li'); li.style.setProperty('--p', P[0].f.tcol); ffaRows.set(key, { el: li }); for (const x of P.slice().sort((a, b) => a.f.id < b.f.id ? -1 : 1)) li.append(lvCell(x.f).el); }
    P.forEach(x => lvFill(x.f, x, mx)); lvPut(box, li, i);
    const cls = 'pair' + (on ? '' : ' out') + (P.length > 2 ? ' tri' : ''); if (li.className !== cls) li.className = cls;
  });
}
// Werte eines Pokémon wie im Kampf (mit Level und Seltenheit verrechnet); live: aktuelle KP
const ffaTypes = l => (l || []).map(t => TYPE_DE[t] || t).join(', ') || 'keine';
function ffaStats(f, t) {
  const de = v => Math.round(v).toLocaleString('de-DE');
  return [['KP', de(Math.max(0, f.hp)) + ' / ' + de(f.maxHp), 'hp'], ['Schaden', de(f.dmg / Battle.DMG_SCALE)], ['Verursacht', de(f.dealt || 0), 'd'], ['K.o.s', String(f.kills || 0), 'k'],
    ['Im Ring', f.enterT == null ? '–' : mmss((f.ringSum || 0) + (f.wait ? 0 : (f.alive ? t : f.koT) - f.enterT)), 'z'], ['Schwäche', ffaTypes(f.weak)], ['Resistenz', ffaTypes(f.resist)], ['Rückzug', String(f.retreat ?? 0)]];
}
const ffaDl = rows => rows.map(([n, v, k]) => '<div><dt>' + n + '</dt><dd' + (k ? ' data-v="' + k + '"' : '') + '>' + esc(v) + '</dd></div>').join('');
const ffaMoves = f => '<div class="fMvs">' + f.moves.map(m => '<div class="fMv" style="--c:' + Battle.COL[m.k] + '"><p><b>' + esc(m.def.n) + '</b><span>' + esc(m.def.metronome ? 'Abklingzeit je nach Attacke' : (KEY_DE[m.k] || m.k) + ' · ' + m.cd.toFixed(1).replace('.', ',') + ' s Abklingzeit') + '</span></p><p>' +
  Battle.describe(m.def).map(x => '<span class="fE">' + eff(x) + '</span>').join(' · ') + '</p></div>').join('') + '</div>';
const promoDe = f => f.stars > 1 ? 'Super Art Rare' : f.stars ? 'Art Rare' : Battle.promoRar(f.id).replace('Double rare', 'Doppelselten').replace('Uncommon', 'Nicht so häufig').replace('Common', 'Häufig').replace(/^Rare$/, 'Selten');
const ffaRar = f => Battle.isCc30(f.id) ? 'Classic Collection' : Battle.isGoldStar(f.id) ? 'Goldstar' : Battle.isDelta(f.id) ? 'Delta Species' : Battle.promoRar(f.id) ? 'Promo · ' + promoDe(f) : Battle.isGallery(f) ? (f.stars > 1 ? 'Super Art Rare (' : 'Art Rare (') + (/-GG/i.test(f.id) ? 'Galar' : 'Trainer') + '-Galerie)' : cur?.cards[f.id]?.rarity || f.rar || '';
// Kleines Kartenbild in einem Rahmen (Porträt, Ranglisten): Ausschnitt mit dem Gesicht, wie im Kampf (fokus.js). asp = Breite : Höhe des Rahmens
const picCss = (c, asp) => Fokus.css(c, c.fullArt ?? ((c.stars || 0) > 0 || Battle.rarTier(c.rarEn || c.rar || c.rarity) >= 4), asp);
// Angetipptes Pokémon: Werte und Attacken stehen unter der Arena, an der Stelle der Live-Rangliste (null = Rangliste)
let ffaSel = null;
function ffaShow(f) {
  ffaSel = f; if (arena) arena.sel = f; $('btLive').hidden = !!f; $('btSel').hidden = !f; if (!f) return;
  $('btSel').innerHTML = '<div class="fHead"><span class="fPic">' + (f.img ? '<img alt="" style="' + picCss(f, 46 / 40) + '" src="' + esc(f.img) + '">' : '') + '</span><div class="g"><b>' + esc(f.name) + '</b><span class="muted">' +
    esc([typTxt(f), 'Level ' + f.level, ffaRar(f), Alter.jahr(f) && 'Alter +' + Alter.alter(f) + ' %', f.owner].filter(Boolean).join(' · ')) + '</span><span class="fHp"><i></i></span></div><button type="button" class="ghost" id="btSelX" aria-label="Zurück zur Rangliste">✕</button></div>' +
    '<dl class="fDl">' + ffaDl(ffaStats(f, arena.sim.t)) + '</dl>' + ffaMoves(f);
  ffaSelLive(arena.sim);
}
function ffaSelLive(sm) {
  const f = ffaSel, box = $('btSel'); if (!f || box.hidden) return;
  for (const [, v, k] of ffaStats(f, sm.t)) if (k) setTxt(box.querySelector('[data-v=' + k + ']'), k === 'hp' && !f.alive && f.koT != null ? 'K.o.' : v);
  const r = Math.max(0, f.hp / f.maxHp), i = box.querySelector('.fHp i'); i.style.width = (r * 100).toFixed(1) + '%'; i.style.background = r > 0.5 ? '#3ddc84' : r > 0.2 ? '#ffcc33' : '#ff4d4d';
  box.classList.toggle('out', !f.alive && f.koT != null);
}
$('btCanvas').addEventListener('click', e => { if (!arena || !$('battle').classList.contains('ffa') || !$('btEnd').hidden) return; const f = arena.pick(e.clientX, e.clientY); if (f) ffaShow(f); });
$('btSel').onclick = e => { if (e.target.closest('#btSelX')) ffaShow(null); };
$('btDmg').onclick = e => { const el = e.target.closest('.lvC') || e.target.closest('li'); for (const [f, r] of ffaRows) if (r.el === el && f.name) return ffaShow(f); };
$('btTeams').onclick = $('btDmg').onclick; $('btTeams').onkeydown = e => $('btDmg').onkeydown(e);
$('btDmg').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.click(); } };
function ffaLive(sm) {
  ffaSelLive(sm);
  const L = sm.liveList(), mx = Math.max(1, ...L.map(x => x.d)), box = $('btDmg'), md = tour?.mode;
  if (md === 'team') return ffaLiveTeam(L, mx); if (md === 'tag') return ffaLiveTag(L, mx);
  const cut = md === 'half' ? Turnier.advance(sm.total) : 0;
  if (md === 'king') setTxt($('btLvH'), sm.left() > Battle.SLOTS ? 'Kill-King · noch ' + sm.left() : 'Kill-King · Finale');
  L.forEach(({ f, k, d, time }, i) => {
    let r = ffaRows.get(f);
    if (!r) {
      const el = document.createElement('li'); el.tabIndex = 0;
      el.innerHTML = '<span class="lvI">' + (f.img ? '<img alt="" style="' + picCss(f, 1) + '" src="' + esc(f.img) + '">' : '') + '</span><span class="lvB"><i style="background:' + Battle.COL[f.k] + '"></i><span class="lvN">' + esc(f.name) + '</span><b></b></span><span class="lvK">' + ClArt.statIcon('ko') + '<b></b></span><span class="lvZ"></span>';
      r = { el, bar: el.querySelector('i'), d: el.querySelector('.lvB b'), k: el.querySelector('.lvK b'), z: el.querySelector('.lvZ') }; ffaRows.set(f, r);
    }
    if (box.children[i] !== r.el) box.insertBefore(r.el, box.children[i] || null);
    const cls = (f.wait ? 'wait' : !f.alive ? 'out' : i < 3 ? 'p' + (i + 1) : '') + (cut && i === cut - 1 ? ' cut' : ''); if (r.el.className !== cls) r.el.className = cls;
    r.bar.style.width = (d / mx * 100).toFixed(1) + '%'; setTxt(r.d, d.toLocaleString('de-DE')); setTxt(r.k, String(k)); setTxt(r.z, f.wait ? 'wartet' : mmss(time));
  });
}
// Schadensmeter: verursachter Schaden (Balken), besiegte Gegner, Zeit im Ring ab Betreten
const mmss = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
function meterHtml(sm, idx = f => sm.ranking.indexOf(f)) {
  const all = sm.ranking.slice().sort((a, b) => (b.dealt || 0) - (a.dealt || 0));
  const max = Math.max(1, all[0]?.dealt || 0), kills = sm.ko.length;
  return '<h3 class="btH">Schadensmeter <span class="muted">· ' + kills + ' Pokémon besiegt · Kampfdauer ' + mmss(sm.t) + '</span></h3><div class="meter"><div class="mRow mHead"><span class="mN"></span><div class="mHd">Schaden</div><span class="mK">K.o.</span><span class="mT">im Ring</span></div>' +
    all.map((f, i) => '<div class="mRow" role="button" tabindex="0" data-rk="' + idx(f) + '"><span class="mN">' + (i + 1) + '</span><div class="mBar"><i style="width:' + Math.round((f.dealt || 0) / max * 100) + '%;background:' + Battle.COL[f.k] + '"></i>' +
      '<b>' + esc(f.name) + '</b><span>' + ClArt.statIcon('dmg') + Math.round(f.dealt || 0) + '</span></div><span class="mK" title="besiegt">' + ClArt.statIcon('ko') + (f.kills || 0) + '</span><span class="mT" title="Zeit im Ring">⏱ ' + mmss(f.ringTime || 0) + '</span></div>').join('') + '</div>';
}
// Karte mit allen Werten daneben und den Attacken darunter: Champion und Fenster der Auswertung
const ffaCard = (f, sm, kick) => '<img alt="" src="' + esc(f.img ? Bilder.gross(f.img) : '') + '"><div class="g"><div class="muted">' + kick + '</div><h3>' + esc(f.name) + '</h3><dl>' +
  ffaDl([['Typ', typTxt(f)], ['Level', String(f.level)], ...(ffaRar(f) ? [['Seltenheit', ffaRar(f)]] : []), ...(Alter.jahr(f) ? [['Alter (' + Alter.jahr(f) + ')', '+' + Alter.alter(f) + ' %']] : []), ...(f.owner ? [['Spieler', f.owner]] : []), ...ffaStats(f, sm.t)]) + '</dl></div>' + ffaMoves(f);
let ffaEnd = null; // zuletzt ausgewerteter Kampf: { sm, list: Reihenfolge, kick(i): Zeile über dem Namen }
function ffaPop(i) {
  const f = ffaEnd?.list[i]; if (!f) return;
  $('pkBody').innerHTML = ffaCard(f, ffaEnd.sm, ffaEnd.kick(i));
  $('pkDlg').setAttribute('aria-label', f.name); sheet('pkDlg', true); $('pkDlg').firstElementChild.scrollTop = 0;
}
$('pkX').onclick = () => sheet('pkDlg', false);
// Siegerteam oder Siegerpaar: alle Mitglieder mit ihren Werten aus dem ganzen Turnier
const champTeam = (name, L, T, idx) => '<div class="champ tmChamp"><div class="g"><div class="muted">🏆 Champion</div><h3>' + esc(name) + '</h3></div><div class="tmCh n' + L.length + '">' + L.map(f => { const q = T.sum.get(f.id); return '<div role="button" tabindex="0" data-rk="' + idx(f) + '"><img alt="" src="' + esc(f.img ? Bilder.gross(f.img) : '') + '"><b>' + esc(f.name) + '</b><span>' + ClArt.statIcon('dmg') + q.d.toLocaleString('de-DE') + '</span><span>' + ClArt.statIcon('ko') + q.k + ' · ' + mmss(q.t) + '</span></div>'; }).join('') + '</div></div>';
function battleEnd(s, sm) {
  const T = tour, md = T.mode, lead = L => L.slice().sort((a, b) => T.sum.get(b.id).k - T.sum.get(a.id).k || T.sum.get(b.id).d - T.sum.get(a.id).d);
  const team = md === 'team' ? sm.ranking.filter(f => f.team === sm.winTeam) : md === 'tag' ? sm.pairRank[0] : null; // Sieger zu mehreren
  const w = team ? lead(team)[0] : sm.ranking[0], rest = team ? lead(team).slice(1) : [];
  const tn = md === 'team' ? T.now.win.n : md === 'tag' ? team.map(f => f.name).join(' & ') : '';
  // je Spieler: beste Karte (K.o., Schaden) und Ring-Raus-Stöße insgesamt, für Orden
  (s.battles = s.battles || []).push({ t: Date.now(), n: T.cards.length, ...(md === 'ffa' ? {} : { mode: md }), winner: { id: w.id, name: w.name, en: w.en || '', img: w.img, player: ffaPl(w), level: w.level, ...(tn ? { tn } : {}) }, ...(rest.length ? { mates: rest.map(f => ({ id: f.id, name: f.name, en: f.en || '', player: ffaPl(f) })) } : {}), pl: [...T.pl.values()] });
  if (s.battles.length > 200) s.battles.splice(0, s.battles.length - 200);
  save();
  const tag = f => (f.stars ? ' · ' + '★'.repeat(f.stars) : '') + (f.level > 1 ? ' · Lv ' + f.level : '') + (f.owner ? ' · ' + f.owner : '');
  ffaSel = null; if (arena) arena.sel = null; $('btLive').hidden = $('btSel').hidden = true; // ab hier zeigt die Auswertung alles
  $('btEnd').hidden = false;
  const list = [...sm.ranking, ...T.out], idx = f => list.indexOf(f), n = list.length, li = (f, x = '') => '<li tabindex="0" data-rk="' + idx(f) + '"><b>' + esc(f.name) + '</b><span class="muted">' + esc(tag(f) + x) + '</span></li>';
  const won = f => team ? team.includes(f) : f === w, place = f => team ? (md === 'tag' ? sm.pairRank.findIndex(P => P.includes(f)) + 1 : 2) : idx(f) + 1;
  ffaEnd = { sm, list, kick: i => { const f = list[i]; return won(f) ? '🏆 Champion' : f.outR ? 'Platz ' + (i + 1) + ' von ' + n + ' · raus in Runde ' + f.outR : md === 'team' ? 'Finalist' : 'Platz ' + place(f) + ' von ' + (md === 'tag' ? sm.pairRank.length + ' Paaren' : n); } };
  $('btEnd').innerHTML = (team ? champTeam(tn, md === 'team' ? lead(team) : team, T, idx) : '<div class="champ">' + ffaCard(w, sm, '🏆 Champion') + '</div>') +
    (md === 'team' ? tmTree(T.tree) : '') + (md === 'half' && T.round > 1 || md === 'team' ? '<p class="muted tmNote">' + (md === 'team' ? 'Finale' : 'Letzte Runde') + ':</p>' : '') + meterHtml(sm, idx) +
    (md === 'team' ? '' : '<h3 class="btH">Rangliste</h3><ol class="btRank">' + (md === 'tag' ? sm.pairRank.map(P => '<li class="pr">' + P.map(f => '<span role="button" tabindex="0" data-rk="' + idx(f) + '"><b>' + esc(f.name) + '</b></span>').join(' <span class="muted">&amp;</span> ') + '</li>').join('') : sm.ranking.map(f => li(f)).join('') + T.out.map(f => li(f, ' · raus in Runde ' + f.outR)).join('')) + '</ol>') +
    '<div class="btAct"><button class="pri" id="btAgain">' + (md === 'ffa' ? 'Nochmal kämpfen' : 'Neues Turnier') + '</button><button id="btStad">Anderes Stadion</button><button id="btModus">Anderer Modus</button><button id="btRank">Zur Übersicht</button></div>';
  setTimeout(() => $('btEnd').scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  checkOrden();
}
$('btEnd').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.rk) { e.preventDefault(); e.target.click(); } };
$('btEnd').onclick = e => {
  const rk = e.target.closest('[data-rk]'); if (rk) return ffaPop(+rk.dataset.rk);
  if (e.target.id === 'btGo') tour?.go?.();
  else if (e.target.id === 'btAgain') openBattle();
  else if (e.target.id === 'btTb') ffaBuild(tour.s, tour.all);
  else if (e.target.id === 'btModus') openFfaMode();
  else if (e.target.id === 'btStad') openFfaPick();
  else if (e.target.id === 'btRank') $('btBack').click();
};
// ---------- Cardlocke: Kartenpool ----------
// Pool = Karten der Session-Sets (sonst der Sets der gescannten Karten). Werte einmal von TCGdex (englisch) laden
// und geräteweit je Sprache zwischenspeichern; Name und Bild aus der Kartenliste der Sessionsprache.
const POOL_KEY = KEY + '.pool';
let clPool = (() => { try { return JSON.parse(localStorage.getItem(POOL_KEY) || '{}') || {}; } catch (e) { return {}; } })();
let clActiveFor = null; // Session, für die der Lader gerade laufen darf (Cardlocke-Bildschirm offen)
// Mindestens POOL_FREI Zeichen bleiben für den Spielstand frei. Passt nicht alles hinein, wird nur ein Teil der Karten gespeichert, der Rest beim nächsten Mal neu geladen
const POOL_FREI = 3e5; let poolTeil = 1;
function savePool() {
  for (; poolTeil > .05; poolTeil *= .8) {
    try {
      const P = poolTeil === 1 ? clPool : Object.fromEntries(Object.entries(clPool).map(([l, K]) => { const L = Object.entries(K); return [l, Object.fromEntries(L.slice(0, Math.floor(L.length * poolTeil)))]; }));
      localStorage.setItem(POOL_KEY, JSON.stringify(P)); localStorage.setItem(KEY + '.probe', 'x'.repeat(POOL_FREI)); localStorage.removeItem(KEY + '.probe'); return;
    } catch (e) { }
  }
  try { localStorage.removeItem(POOL_KEY); } catch (e) { }
}
async function clPoolIds(s) {
  const [sets, all] = await Promise.all([getSets(s.lang), getAllCards(s.lang)]);
  let ids = new Set(expandSets(setsOf(s).map(x => x.id), sets));
  if (!ids.size) ids = new Set(expandSets([...new Set(s.scans.map(x => x.cardId).filter(Boolean).map(setIdOf))], sets));
  const brief = new Map();
  for (const c of all.list) if (ids.has(setIdOf(c.id)) || CL.RGB_IDS.includes(c.id)) brief.set(c.id, c); // die drei RGB-Mews kommen in jedem Run vor
  brief.fremd = CL.RGB_IDS.filter(id => brief.has(id) && !ids.has(setIdOf(id)));
  return brief;
}
// Kennung aus allen Attacken einer Karte samt Schaden: daran erkennt Cardlocke dieselbe Karte in anderer Seltenheit. Kurz (Prüfzahl), weil der Kartenspeicher knapp ist
const attSchl = L => { let h = 7; for (const z of (L || []).map(a => String(a?.name || '').toLowerCase().trim() + ' ' + (parseInt(String(a?.damage ?? '').replace(/[^0-9]/g, ''), 10) || 0)).sort().join('|')) h = (h * 31 + z.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
function poolRec(id, b, E) {
  if (!E || !/^pok/i.test(E.category || '') || !(parseInt(E.hp, 10) > 0)) return { skip: true, v: 2 };
  const img = b?.image ? b.image + '/low.webp' : E.image ? E.image + '/low.webp' : '';
  if (!img) return { skip: true, v: 2 };
  const dmgOf = a => parseInt(String(a?.damage ?? '').replace(/[^0-9]/g, ''), 10) || 0;
  const atks = (E.attacks || []).map(a => ({ name: a.name, d: dmgOf(a) })).sort((x, y) => y.d - x.d);
  const en = String(E.name || '');
  return {
    id, name: b?.name || en, en, img, type: (E.types || [])[0] || 'Colorless', hp: parseInt(E.hp, 10), dmg: atks[0]?.d || 0, atk: atks[0]?.name || '',
    retreat: E.retreat ?? 1, weak: (E.weaknesses || []).map(w => w.type), resist: (E.resistances || []).map(w => w.type), rarEn: E.rarity || '',
    stage: E.stage || '', evolveFrom: E.evolveFrom || '', ak: attSchl(E.attacks), stars: artStars(E.rarity), ex: /(^|[\s-])ex$|(^|[\s-])EX(\s|$)/.test(en.trim())
  };
}
// Werte eines ganzen Sets mit einer Anfrage (GraphQL von TCGdex): {Karten-ID: Karte}. Karten mit fehlerhaften Attacken fehlen darin, clLade holt sie einzeln
const CL_SET_Q = 'query($i:ID){cards(filters:{id:$i},pagination:{page:1,itemsPerPage:1000}){id category name hp types stage evolveFrom rarity retreat image attacks{name damage} weaknesses{type} resistances{type}}}';
async function clSetWerte(set) {
  const r = await fetch(API + 'graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: CL_SET_Q, variables: { i: set + '-' } }), ...frist(3e4) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const out = {}, ganz = l => !(l || []).includes(null);
  for (const c of (await r.json()).data?.cards || []) if (c && ganz(c.attacks) && ganz(c.weaknesses) && ganz(c.resistances)) out[c.id] = c;
  return out;
}
// Fehlende Kartenwerte laden (erst setweise, dann einzeln, je 4 gleichzeitig), solange clDarf(s); liefert alle Pool-IDs. Läuft für s schon ein Lader (runVor), hängt sich der Aufruf dort an
let clLauf = null; // laufender Lader: { s, k, an, hoer: Fortschritts-Empfänger, letzt: letzter Fortschritt, fehler: nicht geladene Karten, p }
const clLaufAn = L => { if (L.an && !clDarf(L.s)) L.an = false; return L.an; };
function clLoad(s, onProg) {
  if (s.cardlocke) CL.fixBerries(s.cardlocke); // ältere Runs: Beeren auf den Beerenplatz
  const k = runVorKey(s);
  if (clLauf && clLauf.s === s && clLauf.k === k && clLaufAn(clLauf)) { if (onProg) { clLauf.hoer.push(onProg); if (clLauf.letzt) onProg(...clLauf.letzt); } return clLauf.p; }
  if (clLauf) clLauf.an = false;
  const L = clLauf = { s, k, an: true, hoer: onProg ? [onProg] : [], letzt: null, fehler: 0 };
  L.p = clLade(L).finally(() => { if (clLauf === L) clLauf = null; });
  return L.p;
}
async function clLade(L) {
  const s = L.s, onProg = (...a) => { L.letzt = a; for (const f of L.hoer) f(...a); };
  const P = (clPool[s.lang] = clPool[s.lang] || {});
  const brief = await clPoolIds(s), ids = [...brief.keys()]; let todo = ids.filter(id => !P[id] || (P[id].skip && P[id].v !== 2 && brief.get(id)?.ersatz)); // früher ohne Bild aussortiert: neu prüfen
  const eigen = new Set(clRunIds(s)); todo.sort((a, b) => eigen.has(b) - eigen.has(a)); // Karten des Runs zuerst
  clPoolIdCache.set(s, ids.filter(id => !brief.fremd.includes(id))); clPoolC = null; // nur die Karten der Sets, RGB-Mews aus einem nicht gewählten Set ergänzt clPoolNeu
  let i = 0, done = ids.length - todo.length, dirty = 0;
  onProg(done, ids.length);
  const jeSet = new Map(); for (const id of todo) { const k = setIdOf(id); if (!jeSet.has(k)) jeSet.set(k, []); jeSet.get(k).push(id); }
  const setTodo = [...jeSet].filter(x => x[1].length > 3); let j = 0; // einzelne Nachzügler lohnen keine Set-Anfrage
  const setWorker = async () => {
    while (j < setTodo.length && clLaufAn(L)) {
      const [set, L2] = setTodo[j++];
      try { const W = await clSetWerte(set); for (const id of L2) if (W[id]) { P[id] = poolRec(id, brief.get(id), W[id]); done++; } } catch (e) { continue; } // klappt es nicht, kommen die Karten unten einzeln
      clPoolC = null; savePool(); onProg(done, ids.length);
    }
  };
  await Promise.all([setWorker(), setWorker(), setWorker(), setWorker()]);
  todo = todo.filter(id => !P[id] || (P[id].skip && P[id].v !== 2));
  const worker = async () => {
    while (i < todo.length && clLaufAn(L)) {
      const id = todo[i++];
      try {
        const r = await fetch(API + 'en/cards/' + encodeURIComponent(id), frist(2e4));
        if (r.status === 404) P[id] = { skip: true, v: 2 };
        else if (r.ok) P[id] = poolRec(id, brief.get(id), await r.json());
        else { L.fehler++; continue; }
      } catch (e) { L.fehler++; continue; } // offline: beim nächsten Mal
      clPoolC = null; done++; if (++dirty >= 10) { dirty = 0; savePool(); }
      onProg(done, ids.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  savePool();
  clAttNach(L, P, ids).catch(e => console.warn('Attacken', e));
  await clCheckImgs(L, P, ids, onProg);
  return ids;
}
// Früher gespeicherte Karten kennen nur ihre stärkste Attacke: einmal je Set im Hintergrund nachholen
async function clAttNach(L, P, ids) {
  const sets = [...new Set(ids.filter(id => P[id] && !P[id].skip && P[id].ak == null).map(setIdOf))];
  for (const set of sets) {
    if (!clLaufAn(L)) return;
    let W; try { W = await clSetWerte(set); } catch (e) { continue; } // offline: beim nächsten Mal
    for (const id in W) if (P[id] && !P[id].skip && P[id].ak == null) P[id].ak = attSchl(W[id].attacks);
    clPoolC = null; savePool();
  }
}
// Kartenbild wirklich da? ik: 1 = Bild lädt, -1 = kein Bild (nach 3 Tagen neu prüfen). Lädt es nicht, probiert Bilder.finden die anderen Quellen. Ohne geprüftes Bild keine Cardlocke-Karte.
const IMG_RETRY = 3 * 864e5;
async function clCheckImgs(L, P, ids, onProg) {
  const now = Date.now(), todo = ids.filter(id => { const c = P[id]; return c && !c.skip && (c.ik == null || (c.ik === -1 && (c.ikv !== 2 || now - (c.ikT || 0) > IMG_RETRY))); });
  if (!todo.length) return;
  const eigen = new Set(clRunIds(L.s)), pl = new Map(todo.map((id, n) => [id, eigen.has(id) ? -1 : n * 0.618034 % 1])); todo.sort((a, b) => pl.get(a) - pl.get(b)); // Karten des Runs zuerst, dann quer durch alle Sets: so passt die Mischung auch, wenn der Run schon offen ist
  let i = 0, done = 0, dirty = 0;
  onProg(0, todo.length, 'Prüfe Kartenbilder');
  const worker = async () => {
    while (i < todo.length && clLaufAn(L)) {
      const c = P[todo[i++]], { ok, url } = await Bilder.finden(c.img);
      if (!ok) L.fehler++; clPoolC = null; if (ok) { c.ik = ok; c.ikT = Date.now(); if (ok === 1) c.img = url; else c.ikv = 2; if (++dirty >= 20) { dirty = 0; savePool(); } }
      onProg(++done, todo.length, 'Prüfe Kartenbilder');
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  savePool();
}
const clPoolIdCache = new WeakMap(), clSetIds = s => new Set([...(clPoolIdCache.get(s) || [])].map(setIdOf)); // Sets der Session
let clPoolC = null; // Karten des Pools: gilt nur innerhalb eines Schritts, dort wird clPoolMap oft hintereinander gebraucht (große Sets: spürbar)
// Bekannte Pool-Karten dieser Session: {id: Datensatz}
function clPoolMap(s) {
  const c = s.cardlocke, I = l => (l || []).map(m => m.id), k = c ? JSON.stringify([I(c.team), I(c.bank), I(CL.careMembers(c)), c.trainer, c.rival?.tr, c.event?.type === 'rival' && c.event.tr, I(CL.champCards(c)), I(CL.begKarten(c)), Object.keys(c.gast || {}), Object.keys(c.geist?.cards || {})]) : '', ids = clPoolIdCache.get(s), Q = clPoolC;
  if (Q && Q.s === s && Q.c === c && Q.ids === ids && Q.P === clPool[s.lang] && Q.k === k) return Q.out;
  if (!Q) queueMicrotask(() => { clPoolC = null; });
  const out = clPoolNeu(s); clPoolC = { s, c, ids, P: clPool[s.lang], k, out }; return out;
}
function clPoolNeu(s) {
  const P = clPool[s.lang] || {}, out = {};
  const team = new Set([...(s.cardlocke?.team || []), ...(s.cardlocke?.bank || []), ...CL.careMembers(s.cardlocke || {})].map(m => m.id)); // eigene Karten (Team, Pokéball, Pension) bleiben sichtbar
  for (const id of clPoolIdCache.get(s) || []) if (P[id] && !P[id].skip && ((P[id].ik === 1 && !Bilder.leer(P[id].img)) || team.has(id))) out[id] = Battle.sarFix({ ...P[id], id }); // Alternate Arts von V/VMAX = Super Art Rare (Gold)
  for (const id of CL.RGB_IDS) if (!out[id] && P[id] && !P[id].skip && ((P[id].ik === 1 && !Bilder.leer(P[id].img)) || team.has(id))) out[id] = { ...Battle.sarFix({ ...P[id], id }), noPool: true, rgbFremd: true };
  for (const c of CL.trainerCards(s.cardlocke?.trainer)) if (!out[c.id] || CL.trainerOf(s.cardlocke).fixed) out[c.id] = { ...c, noPool: !out[c.id] }; // Angler: auch das Garados, zu dem sein Karpador wird
  const rv = s.cardlocke?.rival?.tr || (s.cardlocke?.event?.type === 'rival' && s.cardlocke.event.tr); // Rivale Christoph bringt sein Flemmli ★ mit
  for (const c of CL.champCards(s.cardlocke)) if (!out[c.id]) out[c.id] = { ...c, noPool: true }; // Champion: seine Karten, die nicht in den Sets sind
  for (const c of [...Object.values(s.cardlocke?.gast || {}), ...Object.values(s.cardlocke?.geist?.cards || {})]) if (!out[c.id]) out[c.id] = { ...c, noPool: true }; // Geist aus der Ruhmeshalle und was man von ihm mitgenommen hat, auch aus fremden Sets
  for (const c of CL.begKarten(s.cardlocke)) if (!out[c.id]) out[c.id] = { ...c, noPool: true }; // Begegnung: mitgelieferte Karten
  if (rv) for (const c of CL.trainerCards(rv)) if (!out[c.id]) out[c.id] = { ...c, noPool: true }; // fester Starter des Trainers: eigene Karte, aber nicht im Angebot, wenn sein Set nicht gewählt ist
  return CL.markEvo(out);
}
// Testzugang (Browser-Tests), sonst ungenutzt
window.__cl = { clLoad: s => clLoad(s), clPoolMap: s => clPoolMap(s), get cur() { return cur; }, activate(s) { clActiveFor = s; }, get arena() { return arena; }, render: () => { clRanked = clRank(cur); clRender(); }, fightEnd: sm => clFightEnd(cur, sm), fighterOf: (j, noItem) => { const m = cur.cardlocke.team[j]; return clFighter(cur, noItem ? { ...m, item: null } : m); } };

// ---------- Run vorladen: Startseite und Kampf-Menü ----------
// Läuft in der Session ein Run, werden seine Karten schon hier geladen. Bis sie da sind, steht statt der Stufe ein Lade-Symbol und Cardlocke öffnet nicht (Wunsch des Nutzers).
let runVorZ = null; // { s, k, st: 'laedt' | 'bereit' | 'fehler', q: Prozent oder null, mal: Fehlversuche }
const runVorKey = s => s.lang + '|' + (setsOf(s).map(x => x.id).join(',') || s.scans.length);
const runVorOrt = () => { const at = hudAt(); return at === 'home' || at === 'battle'; }; // nur hier lädt es im Hintergrund, nicht beim Scannen oder in Kämpfen
const clDarf = s => clActiveFor === s || (runVorZ?.s === s && runVorZ.st !== 'fehler' && runVorOrt());
const clRunIds = s => { const r = homeRun(s); return r ? [...r.team, ...(r.bank || []), ...(r.offer || []), ...(r.foes || [])].map(m => m?.id).filter(Boolean) : []; };
// Genug da, um den Run zu zeigen? Strenger als clReady, dazu die Karten des Runs selbst (sonst fehlen sie kurz oder das Angebot wird neu gezogen)
function runVorDa(s) {
  const P = clPool[s.lang] || {}, ids = new Set(clPoolIdCache.get(s) || []); if (!ids.size || clRunIds(s).some(id => (ids.has(id) || CL.RGB_IDS.includes(id)) && !P[id])) return false;
  const R = clRank(s); return R.length >= 120 && CL.startReady(s.cardlocke, R); // 120: genug Auswahl für Gegner und Angebote, der Rest lädt weiter
}
const runVorSt = s => homeRun(s) ? (runVorZ?.s === s ? runVorZ.st : 'laedt') : 'bereit';
const runVorZu = s => runVorSt(s) !== 'bereit';
// Text an der Stelle der Stufe: fertig = txt, sonst Lade-Symbol (mit Prozent, wenn Karten nachgeladen werden) oder „Nochmal laden“
function runVorHtml(s, txt) {
  const st = runVorSt(s); if (st === 'bereit') return esc(txt);
  if (st === 'fehler') return 'Nochmal laden';
  const q = runVorZ?.s === s ? runVorZ.q : null;
  return '<span class="ladeS" role="img" aria-label="Run wird geladen"></span>' + (q == null ? '' : ' ' + q + ' %');
}
function runVorDraw() {
  const at = hudAt(), s = at === 'home' ? homeTop() : at === 'battle' ? cur : null; if (!s) return;
  const r = homeRun(s), b = $(at === 'home' ? 'hmC' : 'mCl'), el = at === 'home' ? b.querySelector('small') : $('mClSub'); b.setAttribute('aria-disabled', runVorSt(s) === 'laedt');
  if (r) setHtml(el, runVorHtml(s, at === 'home' ? clRegion(r) + ', Stufe ' + r.stage + ', ' + clModeName(r) : 'Run läuft: ' + clRegion(r) + ', Stufe ' + r.stage + ', ' + clModeName(r) + '. Weiterspielen.'));
}
function runVor(s, nochmal) {
  if (!s || !homeRun(s)) return runVorDraw(); // kein Run: Cardlocke öffnet wie bisher
  const k = runVorKey(s), alt = runVorZ?.s === s && runVorZ.k === k ? runVorZ : null;
  if (alt && (alt.st === 'bereit' || (alt.st === 'fehler' && !nochmal) || (alt.st === 'laedt' && clLauf?.s === s && clLauf.k === k && clLauf.an))) return runVorDraw();
  const Z = runVorZ = { s, k, st: 'laedt', q: null, mal: alt?.mal || 0 }; let last = 0;
  const ende = st => { if (runVorZ !== Z || Z.st !== 'laedt') return; Z.st = st; if (st === 'fehler') Z.mal++; runVorDraw(); };
  runVorDraw();
  const p = clLoad(s, (d, n, what) => {
    if (runVorZ !== Z || Z.st !== 'laedt') return;
    const now = Date.now(); if (now - last < 500 && d < n) return; last = now;
    if (runVorDa(s)) return ende('bereit');
    if (d < n) Z.q = Math.floor((what ? 90 + d / n * 10 : d / n * 90)); // erst die Werte, dann die Bilder
    runVorDraw();
  }), L = clLauf;
  p.then(ids => {
    if (runVorZ !== Z || Z.st !== 'laedt') return;
    if (!L.an) { runVorZ = null; if (runVorOrt()) runVor(hudAt() === 'home' ? homeTop() : cur); return; } // abgebrochen, weil man woanders war
    const P = clPool[s.lang] || {}, luecke = clRank(s).length < 3 || clRunIds(s).some(id => ids.includes(id) && !P[id]);
    ende(L.fehler && luecke && !(Z.mal && clRank(s).length >= 3) ? 'fehler' : 'bereit'); // fehlt beim zweiten Versuch noch eine einzelne Karte, geht es trotzdem auf
  }).catch(() => ende('fehler'));
}
addEventListener('online', () => { if (runVorZ?.st === 'fehler' && runVorOrt()) runVor(runVorZ.s, true); });
// Antippen: true = Cardlocke darf auf. Nach einem Fehlschlag startet das Antippen einen neuen Versuch
function runVorTipp(s) { if (!runVorZu(s)) return true; runVor(s, true); return false; }

// ---------- Kampf-Menü: Free for all oder Cardlocke ----------
function battleUi(mode) { // 'menu' | 'pick' | 'ffa' | 'cl'
  $('btMode').hidden = mode !== 'menu'; $('btPick').hidden = mode !== 'pick';
  $('btTitle').textContent = mode === 'cl' ? '🃏 Cardlocke' : mode === 'ffa' || mode === 'pick' ? '⚔️ Free for all' : '⚔️ Kampf';
  $('btSpeed').hidden = $('btSpeed2').hidden = mode === 'menu' || mode === 'pick';
  $('battle').classList.toggle('ffa', mode === 'ffa'); $('btLive').hidden = $('btSel').hidden = $('btOpt').hidden = $('btMenu').hidden = true; ffaSel = null;
  $('btCanvas').hidden = true; $('btEnd').hidden = true; $('btLog').textContent = ''; $('btLog').hidden = false; $('btInfo').textContent = ''; hudSync();
}
const clModeName = r => r.mode === 'nuzlocke' ? 'Nuzlocke' : 'Anfänger';
function openBattleMenu() {
  if (!cur) return;
  if (arena) arena.stop(); arena = null; clActiveFor = null; clFightOn = false;
  battleUi('menu'); show('battle');
  const r = cur.cardlocke;
  $('mdName').textContent = cur.name;
  modePic('mFfa', Battle.ARENAS[ffaArena] ? ffaArena : 'classic'); modePic('mCl', r && r.phase !== 'over' && Battle.ARENAS[r.arena] ? r.arena : 'dungeon');
  if (!homeRun(cur)) setHtml($('mClSub'), 'Baue ein Team aus bis zu 5 Karten und kämpfe dich Stufe für Stufe nach oben.' + (cur.clBest ? ' Rekord: Stufe ' + cur.clBest + '.' : ''));
  runVor(cur);
  $('mPsSub').textContent = PokestoryUI.menueText(cur);
}
// Bild der Kachel: das zuletzt gewählte Stadion und die Arena, in der der Run gerade steht
function modePic(id, ar) {
  const cv = $(id).querySelector('canvas'); if (cv.dataset.ar === ar) return; cv.dataset.ar = ar;
  setTimeout(() => { const b = ArenaArt.bg(ar, true), h = b.width * cv.height / cv.width, g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, (b.height - h) * 0.24, b.width, h, 0, 0, cv.width, cv.height); }, 0);
}
$('mFfa').onclick = () => openFfaMode();
$('mCl').onclick = () => { if (!runVorTipp(cur)) return; clHeim = false; openCardlocke(); };
// Pokestory (dritter Modus): nutzt denselben Vorrat an Kartenwerten wie Cardlocke
PokestoryUI.init({
  get cur() { return cur; }, esc, pwHash, sichern: save, zeige: show, menue: openBattleMenu,
  pool: s => clPool[s.lang], ids: s => clPoolIdCache.get(s),
  lade: (s, onProg) => { clActiveFor = s; return clLoad(s, onProg); }, stopp: () => { clActiveFor = null; },
  karte: id => getJSON(API + cur.lang + '/cards/' + encodeURIComponent(id))
});

// ---------- Cardlocke: Ablauf und Oberfläche ----------
// Run in s.cardlocke (nur auf diesem Gerät), Rekord in s.clBest. Regeln in cardlocke.js.
const CL = window.Cardlocke;
let clRanked = [], clLoadInfo = '', clLoadDone = false, clFightOn = false, clMsg = null, clPick = null, clLearn = null;
let clNew = null; // neuer Run in Vorbereitung: {mode, tr, name}, tr = angetippter Trainer
// Nuzlocke: Vor jedem Run muss ein Name eingegeben werden, unter ihm steht der Run in der Ruhmeshalle
const clNameFehlt = () => clNew?.mode === 'nuzlocke' && !clNew.name;
const nameRein = n => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
const namenLesen = () => { let l = []; try { l = JSON.parse(localStorage.getItem(KEY + '.namen') || '[]'); } catch (e) { } return Array.isArray(l) ? l.map(nameRein).filter(Boolean) : []; };
function nameMerken(n) { try { localStorage.setItem(KEY + '.namen', JSON.stringify([n, ...namenLesen().filter(x => x.toLowerCase() !== n.toLowerCase())].slice(0, 6))); } catch (e) { } }
function clNamePop() {
  const l = namenLesen(), me = nameRein(cur?.shared?.me); if (me && !l.some(x => x.toLowerCase() === me.toLowerCase())) l.push(me);
  clPopSet('<h3>Wer spielt?</h3><p style="text-align:center">Unter diesem Namen steht der Run in der Ruhmeshalle. Alle, die die App nutzen, können ihn sehen.</p>' + (l.length ? '<div class="nmAlt">' + l.map(n => '<button data-nm="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' : '') +
    '<input id="clNm" autocomplete="off" maxlength="20" enterkeyhint="go" aria-label="Name" placeholder="Name oder Spitzname"><p id="clNmErr" role="alert"></p><div class="clBtns"><button id="clNmBack">Zurück</button><button class="pri" id="clNmGo">Weiter</button></div>');
}
$('clPop').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'clNm') { e.preventDefault(); $('clNmGo').click(); } });
const TYPE_DE = { Fire: 'Feuer', Water: 'Wasser', Grass: 'Pflanze', Lightning: 'Elektro', Psychic: 'Psycho', Fighting: 'Kampf', Darkness: 'Finsternis', Metal: 'Metall', Dragon: 'Drache', Colorless: 'Farblos', Fairy: 'Fee' };
const TYP_W = { ...TYPE_DE, Grass: 'Pflanzen', Dragon: 'Drachen', Fairy: 'Feen' }; // in Zusammensetzungen: Drachen-Pokémon, Pflanzen-Energie
// Kartentyp, dahinter in Klammern die echten Typen aus den Spielen, die die Karte nicht zeigt: „Pflanze (Käfer, Flug)“
const typTxt = c => { if (c.type2) return Battle.typesOf(c).map(t => TYPE_DE[t] || t).join(' / '); // verschmolzene LEGENDE: zwei feste Typen
  if (c.typ0) return TYPE_DE[c.type] || c.type; // Arceus mit Tafel
  const z = Typen.zusatz(c.en || c.name, c.type, Battle.fitKey); return (TYPE_DE[c.type] || c.type) + (z ? ' (' + z + ')' : ''); };
const KEY_DE = { ...Object.fromEntries(Object.entries(Battle.TYPE_KEY).map(([en, k]) => [k, TYPE_DE[en]])), ice: 'Eis' };
function clRank(s) { return CL.rank(clPoolMap(s)); }
function clReady() { return clRanked.length >= 3 && (clLoadDone || (clRanked.length >= 30 && CL.startReady(cur?.cardlocke, clRanked))); }
function openCardlocke() {
  const s = cur; if (!s) return;
  if (s.cardlocke) CL.fixBerries(s.cardlocke); // vor dem ersten Zeichnen
  if (arena) arena.stop(); arena = null;
  clActiveFor = s; clFightOn = false; clMsg = null; clMsgDone = null; clPick = null; clLearn = null; clTmRepl = null; clLoadDone = false; clMvOpen = null; clBankSwap = clRel = clMvAsk = null; clNew = null;
  clSheet = null; clIdleKey = ''; clPopHtml = null; clTrackInit = false; clLoadProg = null; $('clBack').dataset.id = '';
  halleStill(s); clGtsSchau(s); show('clx'); if (matchMedia('(pointer: coarse)').matches) clFs(true); // Handy: echtes Vollbild, wo der Browser es kann
  clLayout(); clRanked = clRank(s); clRender();
  let last = 0;
  clLoad(s, (d, n, what) => {
    clLoadInfo = d < n ? (what || 'Lade Kartenwerte') + ' … ' + d + '/' + n : ''; clLoadProg = { d, n };
    const now = Date.now(); if (now - last < 1500 && d < n) return; last = now;
    if (cur !== s || clActiveFor !== s) return;
    const wasReady = clReady(); clRanked = clRank(s);
    if (!clFightOn && (!wasReady || !s.cardlocke)) clRender(); else if (!clFightOn) { clParty(); clIdle(); } else if (clSheet?.k === 'menu') clSheetDraw();
  }).then(ids => {
    if (cur !== s || clActiveFor !== s) return;
    clLoadDone = true; clLoadInfo = ids.length ? '' : 'Keine Sets gefunden. Wähle für die Session Sets oder scanne zuerst Karten.';
    clRanked = clRank(s); if (!clFightOn) clRender(); else if (clSheet?.k === 'menu') clSheetDraw();
  }).catch(() => { clLoadInfo = 'Kartenliste konnte nicht geladen werden (Internet?).'; clLoadDone = true; if (!clFightOn) clRender(); });
}
// Trainer-Effekt für eine eigene Karte (Larry & Jarry: nach Teamplatz)
const clTrMods = (r, c, m) => r && c ? CL.trainerMods(r, Battle.mitTafel(c, m.item), r.team.findIndex(x => x.id === m.id)) : {};
// Fighter-Werte einer eigenen Karte (KP, Schaden, Attacken mit Abklingzeit) wie im Kampf
// Welche der zwei passenden Attacken eine Karte in diesem Run hat; neu ausgeloste gleich merken
let clPickT = 0;
function clAtkPick(r, id) {
  if (!r) return 0;
  const neu = !r.atk || r.atk[id] == null, v = CL.atkPick(r, id);
  if (neu) { clearTimeout(clPickT); clPickT = setTimeout(save, 200); }
  return v;
}
function clFighter(s, m, at) { // at: Teamplatz, falls die Karte noch nicht im Team ist (Vorschau)
  const c = Battle.mitTafel(clPoolMap(s)[m.id], m.item); if (!c) return null;
  return Battle.makeFighter({ ...c, ...(at != null ? CL.trainerMods(s.cardlocke, c, at) : clTrMods(s.cardlocke, c, m)), pick: clAtkPick(s.cardlocke, m.id), ...CL.rarV(m), level: m.level, shiny: m.shiny, animatic: !!m.animatic, moves: m.moves, item: m.item, berry: m.berry, berry2: m.berry2, hpUp: m.hpUp, dmgUp: m.dmgUp, pika: CL.hasBoost(s.cardlocke || {}, 'pika') && clIsPika(c), cdTeam: s.cardlocke?.team ? CL.rainbow(s.cardlocke, clPoolMap(s)) : 1, ...(s.cardlocke?.team ? CL.skillsFor(s.cardlocke, c, clPoolMap(s)) : {}), mew: /^mew$/i.test(Recog.speciesName(String(c.en || c.name)).trim()) });
}
const clAlter = c => Alter.jahr(c) ? '<div><dt>Alter (' + Alter.jahr(c) + ')</dt><dd>+' + Alter.alter(c) + ' %</dd></div>' : ''; // Altersbonus, steckt in KP und Schaden schon drin
const clWeak = c => { const w = [...new Set(c.weak || [])]; return '<div><dt>Schwäche</dt><dd class="wk">' + (w.map(x => '<span>' + ClArt.energy(x, 'wkI') + esc(TYPE_DE[x] || x) + '</span>').join('') || 'keine') + '</dd></div>'; }; // Treffer dieser Typen machen 50 % mehr Schaden
// Regionen (cardlocke.js): Resistenzen eines Gegners, Regeln der Region für Menü und Ankunft
const clResi = f => f.reg ? '<div><dt>Resistenz</dt><dd class="wk rs">' + (f.reg.typ.length ? '<span>' + f.reg.typ.map(t => ClArt.energy(t, 'wkI')).join('') + '−' + Math.round(f.reg.cut * 100) + '\u00a0%</span>' : '') + '<span>' + ClArt.energy('Colorless', 'wkI') + '−' + Math.round(f.reg.farblos * 100) + '\u00a0%</span></dd></div>' : ''; // so viel weniger Schaden erleidet er durch Attacken dieser Typen
const clRegion = r => CL.REGIONEN[CL.regionVon(r)];
const clPz = v => Math.round(v * 100) + '\u00a0%';
function clResiTafel(r) { // welcher Gegnertyp gegen welche Attacken wie viel Schaden weniger erleidet
  const q = CL.regionMods(r, { type: 'Fire' }).reg, ty = t => '<span>' + ClArt.energy(t, 'wkI') + esc(TYPE_DE[t] || t) + '</span>'; if (!q) return '<p class="muted">In Kanto haben die Gegner keine zusätzlichen Resistenzen.</p>';
  return '<p class="muted">Jeder Gegner erleidet durch Attacken von zwei Typen ' + clPz(q.cut) + ' weniger Schaden, durch Farblos-Attacken immer ' + clPz(q.farblos) + '.</p><table class="regT"><thead><tr><th>Gegner</th><th>Schwächer wirken</th><th></th></tr></thead><tbody>' +
    Object.entries(CL.REGION_RES).map(([t, L]) => '<tr><th>' + ty(t) + '</th><td>' + L.map(ty).join('') + '</td><td>−' + clPz(q.cut) + '</td></tr>').join('') + '<tr><th>Alle</th><td>' + ty('Colorless') + '</td><td>−' + clPz(q.farblos) + '</td></tr></tbody></table><p class="muted">Steht ein Typ als Schwäche auf der Karte, gilt die Schwäche.</p>';
}
// Bewusst kurz (Jan, 31.12.2026): nur dass es Neues gibt, nicht was. Resistenzen antippen zeigt die Tabelle
const clRegionNeu = (r, tafel) => '<ul class="mvInfo">' + (tafel ? '<li>Gegnerlevel steigen schneller.</li>' : '') + '<li>Gegner haben ' + (tafel ? 'Resistenzen' : '<dfn class="eff" role="button" tabindex="0" data-resi="1">Resistenzen</dfn>') + '.</li><li>Es gibt ' + (CL.regionVon(r) === 2 ? 'neue Events, neue Arenen und neue Items' : 'neue Events und neue Arenen') + '.</li></ul>';
const clKantoTxt = r => '<ul class="mvInfo"><li>Sammle 8 Orden, besiege die Top 4 und den Champion.</li><li>' + (r.mode === 'nuzlocke' ? 'Danach reist dein Team weiter nach Johto.' : 'Danach hast du gewonnen.') + '</li></ul>';
const clShRegion = r => '<h3>' + clRegion(r) + '</h3>' + (CL.regionVon(r) > 1 ? clRegionNeu(r, true) + '<h4>Resistenzen</h4>' + clResiTafel(r) : clKantoTxt(r));
const clTypDot = f => (f.ck2 ? [f.ck, f.ck2] : [f.ck || f.k]).map(k => '<i style="background:' + Battle.COL[k] + '"></i>').join('');
// Hälfte einer LEGENDE: Hinweis, dass sie mit der anderen verschmilzt
// Freigeschaltete Skills dieser Karte (Skilltree): erst die besonderen, gleiche Standard-Skills zusammengezählt
const clSkTxt = (r, c) => { const W = CL.skillWirkt(r, Battle.typesOf(c)), L = [...new Set(W.map(([t]) => t))].map(t => { const n = {}; for (const [q, i] of W) if (q === t) { const k = CL.skillTree(r)[t][i]; if (!k.n && k.s !== 'Qm') n[k.s] = (n[k.s] || 0) + 1; }
  return Object.entries(n).sort(([a], [b]) => (a[0] === 'S') - (b[0] === 'S') || (a < b ? -1 : 1)).map(([k, m]) => '<li style="--c:' + SkilltreeUI.COL[t][0] + '">' + eff(Skills.text(k, m)) + '</li>').join(''); }).join(''); return L ? '<h4>Skilltree</h4><ul class="skL">' + L + '</ul>' : ''; };
// Skills eines Gegners (Geister der Ruhmeshalle), aus seinen Kampfwerten
const clSkFoe = f => { const L = Object.entries(f?.sk || {}).sort(([a], [b]) => (a[0] === 'S') - (b[0] === 'S') || (a < b ? -1 : 1)); return L.length ? '<h4>Skilltree</h4><ul class="skL">' + L.map(([k, n]) => '<li style="--c:' + SkilltreeUI.COL[Skills.LIST[k]?.t || Battle.typesOf(f)[0]][0] + '">' + eff(Skills.text(k, n)) + '</li>').join('') + '</ul>' : ''; };
const clHalbTxt = c => { const h = Legende.hälfte(c.id); return h ? '<p class="trNote">' + (h === 'oben' ? 'Obere' : 'Untere') + ' Hälfte einer LEGENDE. <span class="muted">Hast du beide Hälften, verschmelzen sie zu einer Karte mit zwei Typen.</span></p>' : ''; };
const clRar = c => 'rar' + CL.rarTier(c?.rarEn || c?.rarity || c?.rar); // Rahmenfarbe nach Seltenheit
const RAR_NAME = ['Normal', 'Ungewöhnlich', 'Selten', 'Sehr selten', 'Episch', 'Legendär']; // Namen der Rahmenstufen grau, grün, blau, gelb, lila, gold (Wunsch des Nutzers)
// Karteninfos: Typ als Schildchen, Werte nebeneinander, Seltenheit als Wort in der Rahmenfarbe. hp: aktuelle KP im Kampf, mehr: weitere Werte
const clChips = f => '<span class="tchip">' + clTypDot(f) + esc(typTxt(f)) + '</span>';
const clRarName = c => Battle.isRgbMew(c) ? 'RGB' : RAR_NAME[+clRar(c).slice(3)]; // RGB-Mews sind eine eigene Seltenheit (Jan, 01.01.2027), der Goldrahmen bleibt
const clRarTxt = c => '<div><dt>Seltenheit</dt><dd class="rarW ' + clRar(c) + '">' + clRarName(c) + '</dd></div>';
const clWerte = (f, c, hp, mehr) => '<dl class="shStats neben"><div><dt>KP</dt><dd id="clShHp">' + (hp == null ? '' : Math.max(0, Math.round(hp)) + ' / ') + f.maxHp + '</dd></div><div><dt>Schaden</dt><dd>' + Math.round(f.dmg / Battle.DMG_SCALE) + '</dd></div>' + clWeak(f) + clResi(f) + clAlter(c) + (mehr || '') + clRarTxt(c) + '</dl>';
// Full Art (Art Rare, Ultra Rare, Gold …): Bild über die ganze Karte
const clFull = c => c?.fullArt ?? ((c?.stars || 0) > 0 || CL.rarTier(c?.rarEn || c?.rarity) >= 4); // fullArt: geerbter Rahmen, das Bild selbst kann trotzdem normal sein
// Half Arts (EX, GX, V, neue ex, LV.X, BREAK): Das Pokémon ragt über das Bildfenster hinaus, also lebt auch hier die ganze Karte. Prime hat ein normales Bildfenster
const clAniGanz = c => clFull(c) || (Fokus.art(c) === 'weit' && !/prime/i.test(c?.rarEn || c?.rar || '')) || /\sBREAK$/.test(c?.en || '');
const ANI_MOTES = [[14, 7, 5.6, -0.4, '#ffe27a'], [27, 5, 6.8, -3.1, '#8ff6ff', 1], [41, 8, 5.1, -1.7, '#ff9cf0'], [55, 5, 7.4, -5.2, '#ffffff', 1], [66, 7, 6.2, -2.4, '#b9a4ff'],
  [78, 6, 5.4, -4.4, '#9dffc8'], [86, 5, 7.9, -0.9, '#ffe27a', 1], [34, 4, 8.6, -6.3, '#ffffff'], [70, 4, 6.9, -3.8, '#ffc0f4']]; // links %, Größe %, Dauer s, Start s, Farbe, Stern
const clAniFx = () => '<span class="aniRays"></span><span class="aniGlow"></span><span class="aniPulse"></span>' +
  ANI_MOTES.map(([x, s, t, d, c, st]) => '<i' + (st ? ' class="st"' : '') + ' style="--x:' + x + '%;--s:' + s + '%;--t:' + t + 's;--d:' + d + 's;--c:' + c + '"></i>').join('');
// Wogen ohne Ruckeln: ein ruhiges und ein fertig verzerrtes Bild blenden ineinander. Verzerrung (SVG-Filter) und Leuchten werden nur einmal gezeichnet, bewegt wird nur per transform und opacity
const clAniPic = (src, css) => { const im = '<img alt=""' + (css ? ' style="' + css + '"' : '') + ' src="' + src + '">'; return '<span class="aniPic">' + im + '<span class="aniWog">' + im + '</span></span>'; };
const clAniLayers = src => '<span class="aniClip" aria-hidden="true">' + clAniPic(src) + clAniFx() + '</span><span class="aniHalo" aria-hidden="true"></span><span class="aniRing" aria-hidden="true"></span>';
// Team-Porträt im Hub: das Porträt zeigt ohnehin nur das Bild, also lebt das ganze Porträt
const clAniPortrait = (src, css) => '<span class="aniClip" aria-hidden="true">' + clAniPic(src, css) + clAniFx() + '</span><span class="aniHalo" aria-hidden="true"></span>';
const clAniTxt = cls => '<span class="aniTxt' + (cls ? ' ' + cls : '') + '" role="img" aria-label="Animatic">' + [...'Animatic'].map((ch, i) => '<em style="--i:' + i + '" data-c="' + ch + '">' + ch + '</em>').join('') + '</span>';
const clAniNote = o => o && o.ani ? '<br>' + clAniTxt('sm') + '<span class="muted">: ' + (o.id && cur && clIsMew(clPoolMap(cur)[o.id] || {}) ? 'D' : '2 Attacken sofort und d') + 'oppelte Erfahrung für jeden besiegten Gegner.</span>' : '';
const clAniKicker = (c, o, fresh) => '<div class="aniKicker' + (fresh ? ' reveal' : '') + '"><div class="aniHead">' + clAniTxt('big') + '</div><small>Ein lebendiges Pokémon ist aufgetaucht!</small>' +
  clImg(c, o.shiny, false, true, 'aniBig') + '<small class="aniPerks">2 Attacken sofort · doppelte Erfahrung</small></div>';
const clImg = (c, shiny, frame, ani, cls) => { // schillernd: Glanz läuft über die Karte; Animatic: Bild bewegt sich
  const src = esc(c?.img || ''), im = '<img alt="" loading="lazy" src="' + src + '" class="' + (frame ? clRar(c) : '') + (shiny ? ' shiny' : '') + '">';
  if (ani) return '<span class="aniWrap ' + (clAniGanz(c) ? 'full' : 'win') + (shiny ? ' shineWrap' : '') + (cls ? ' ' + cls : '') + '">' + im + clAniLayers(src) + '</span>';
  return shiny ? '<span class="shineWrap">' + im + '</span>' : im;
};
// Fester zweiter Itemplatz (Trainer Flo): Symbol ganz links, Zeile in den Karteninfos. f: Kämpfer oder Trainerwerte
const clZweiBadge = f => f?.item2 && CL.ITEMS[f.item2] ? '<span class="itemBadge zwei" title="' + esc(CL.ITEMS[f.item2].n + ': ' + CL.ITEMS[f.item2].d) + '">' + ClArt.itemIcon(f.item2) + '</span>' : '';
const clZwei = f => f?.item2 && CL.ITEMS[f.item2] ? '<div class="itemLine">' + ClArt.itemIcon(f.item2) + '<span><b>' + esc(CL.ITEMS[f.item2].n) + '</b> <span class="muted">(immer dabei)</span><br><span class="muted">' + eff(CL.ITEMS[f.item2].d) + '</span></span></div>' : '';
const clItemBadge = m => m.item && CL.ITEMS[m.item] ? '<span class="itemBadge" title="' + esc(CL.ITEMS[m.item].n + ': ' + CL.ITEMS[m.item].d) + '">' + ClArt.itemIcon(m.item) + '</span>' : '';
// Beere: eigener Platz links neben dem Item
const clBerryBadge = m => ['berry', 'berry2'].map(k => m[k] && CL.ITEMS[m[k]] ? '<span class="itemBadge beere' + (k === 'berry2' ? ' b2' : '') + '" title="' + esc(CL.ITEMS[m[k]].n + ': ' + CL.ITEMS[m[k]].d) + '">' + ClArt.itemIcon(m[k]) + '</span>' : '').join(''); // berry2: Trainer Pepper
const clItemNames = m => { const h = [m.berry, m.berry2, m.item].filter(k => k && CL.ITEMS[k]).map(k => '<span>' + ClArt.itemIcon(k) + esc(CL.ITEMS[k].n) + '</span>').join(''); return h && '<span class="tlIt">' + h + '</span>'; }; // in Listen: Symbol und Name in eigener Zeile
const clImgItem = (c0, m, c = CL.mitRar(c0, m)) => m.item || m.berry ? '<span class="imgWrap">' + clImg(c, m.shiny, true, m.animatic) + clBerryBadge(m) + clItemBadge(m) + '</span>' : clImg(c, m.shiny, true, m.animatic); // Pokéball-Fenster
const clMark = m => (m.shiny ? ' ✨' : '') + (m.animatic ? ' ' + clAniTxt('xs') : ''); // kurze Kennzeichnung in Listen
const clSchutz = (r, id) => !!r && [...r.team, ...(r.bank || [])].some(m => m.id === id && m.schutz); // Jirachis Schutz: stirbt einmal nicht
let clDead = new Set(); // Nuzlocke: im laufenden Kampf gefallene eigene Karten
let clRel = null; // Rückfrage, bevor ein Pokémon für immer geht: {j: Platz, bank: aus dem Pokéball}
let clMvOpen = null, clBankSwap = null; // offene Attacken-Info (Karte:Attacke); Bank-Karte, die gegen eine Team-Karte getauscht wird
const clMvBtn = (m, key) => '<button class="mv' + (clMvOpen === key ? ' on' : '') + '" data-mvi="' + key + '"><i style="background:' + Battle.COL[m.k] + '"></i>' + esc(m.def.n) + ' · ' + m.cd.toFixed(1) + ' s ⓘ</button>';
const clMvInfo = (m, mew) => '<ul class="mvInfo"><li><b>' + esc(m.def.n) + '</b> · ' + esc(KEY_DE[m.k] || m.k) + ' · Abklingzeit ' + m.cd.toFixed(1) + ' s</li>' +
Battle.describe(m.def).map(x => '<li>' + eff(x) + '</li>').join('') + '</ul>';
// Abklingzeit einer Attacke ohne bestimmte Karte (Rückzug 2), schon mit allen Aufschlägen
const clCdTxt = (k, def) => 'Abklingzeit ca. ' + Battle.cdFor(Battle.CD_GRUND * (k === 'normal' ? 0.85 : 1), def, 2).toFixed(1).replace('.', ',') + ' s';
const clMvName = mv => { const d = Battle.atk(mv.k, mv.tier, mv.v); return d ? d.n : '?'; };
// Traineritems (bis v301 „Teambooster“): Name, Erklärung, Symbol
const clIsPika = c => /\bpikachu\b/i.test(String(c?.en || c?.name || '')); // jede Fassung: Pikachu, Pikachu-ex, V, VMAX, Ashs Pikachu, Pikachu & Zekrom …
// Trank (b.s = Stufe): Name und Heilung je Stufe stehen in Battle.TRANK
const clTrank = b => Battle.TRANK[CL.stufeVon({ ...b, k: 'potion' }) - 1], clTrPz = x => Math.round(x * 100) + '\u00a0%';
const clBoostName = b => b.k === 'potion' ? clTrank(b).n : b.k === 'energy' ? (TYP_W[b.t] || b.t) + '-Energie' : b.k === 'tm' ? 'TM: ' + clMvName(b.move) : CL.BOOSTS[b.k]?.n || b.k;
const clBoostDesc = (b, r) => b.k === 'energy' ? 'Schaltet im Skilltree einen Skill für ' + (TYP_W[b.t] || b.t) + '-Pokémon frei.'
  : b.k === 'tm' ? (KEY_DE[b.move.k] || b.move.k) + ' · ' + '★'.repeat(b.move.tier) + ' · ' + Battle.describe({ k: b.move.k, tier: b.move.tier, ...Battle.atk(b.move.k, b.move.tier, b.move.v), tm: true }).join(' · ')
  : b.k === 'potion' ? 'Fällt eins deiner Pokémon unter 25 % KP, heilt ' + (CL.stufeVon(b) === 5 ? 'die ' : 'der ') + clTrank(b).n + (r && CL.trankAuf(r) > 1 ? ' es ' : ' es einmal ') + (clTrank(b).frei ? 'voll und befreit es von allen Zuständen' : 'um ' + clTrPz(clTrank(b).heal) + ' der max. KP') + (r && CL.trankAuf(r) > 1 ? '. Hat ' + CL.trankAuf(r) + ' Aufladungen, das' : '. Das') + ' Pokémon-Center füllt auf.' + (CL.stufeVon(b) < 5 ? ' Der nächste Fund verbessert den Trank.' : '')
  : b.k === 'cure' ? 'Befreit im Kampf alle 3 s eins deiner Pokémon von allen Zuständen. Hat ' + CL.stufeVon(b) + (CL.stufeVon(b) === 1 ? ' Aufladung' : ' Aufladungen') + ', das Pokémon-Center füllt auf.' + (CL.stufeVon(b) < 5 ? ' Jeder weitere gibt 1 dazu, bis zu 5.' : '')
  : CL.BOOSTS[b.k]?.d || '';
const clBoostIcon = (b, cls) => ClArt.boostIcon(b, cls, b.move && Battle.COL[b.move.k]);
// Traineritem-Wahl (v307): zwei gleich große Hälften, im Hochformat oben und unten, im Querformat links und rechts. Jede Hälfte ist der Knopf,
// hat ihr eigenes Licht und zeigt das Item als 3D-Körper (evfx.js). Dazu Name, das Wichtigste groß, ein kurzer Satz, wie lange es gilt
const BO_COL = { candy: '#4fa8f0', pika: '#f0c419', toxin: '#a45cf0', share: '#2fc4b2', cure: '#e2c23a', ball: '#ff4a4a', radar: '#3fc8e8', power: '#ff9a2e', rball: '#d0406a', helm: '#4fc85a', rainbow: '#ff8ad0', bonus: '#5aa2f2', pin: '#c48cff', lball: '#ffc62e', cross: '#c98a4a', tasche: '#6fbf4a' };
const clBoostCol = b => b.k === 'potion' ? clTrank(b).c : b.k === 'energy' ? ClArt.EN_COL[b.t] || '#ececec' : b.k === 'tm' ? Battle.COL[b.move.k] : BO_COL[b.k] || '#ecc665';
// TM kurz und geordnet: Trifft, Schaden, Abklingzeit, Effekt. Alle Einzelheiten stehen nach dem Lernen in den Karteninfos
function clTmFacts(mv) {
  const D = { k: mv.k, tier: mv.tier, ...Battle.atk(mv.k, mv.tier, mv.v), tm: true }, x = Battle.brief(D);
  return '<span class="tmF">' + [['Trifft', esc(x.hit)], ['Schaden', esc(x.dmg)], ['Abklingzeit', clCdTxt(mv.k, D).replace('Abklingzeit ', '')], ['Effekt', x.fx.map(f => '<span>' + eff(f) + '</span>').join('')]].filter(f => f[1]).map(f => '<i>' + f[0] + '</i><span>' + f[1].replace(/(\d) (%|s\b)/g, '$1\u00a0$2') + '</span>').join('') + '</span>';
}
// TM lernen (Event und Traineritem): Scheibe, Name und Tabelle, darunter die Auswahl. Keine Trainerkarte. wer: Name des Pokémon, dann steht im Kopf nur die Frage zum Vergleich
const clTmScene = (mv, body, wer) => { const col = Battle.COL[mv.k] || '#9d7bff'; return '<div class="evx tmx" data-ev="attack" data-fx="' + mv.k + '" data-col="' + col + '" style="--ec:' + col + '"><div class="tmHead">' + clBoostIcon({ k: 'tm', move: mv }, 'tmDisc') + (wer ? '<div><h3>Attacke ersetzen?</h3><p>' + esc(wer) + '</p></div>' : '<div><h3>' + esc(clMvName(mv)) + '</h3><p>' + esc(KEY_DE[mv.k] || mv.k) + ' ' + '★'.repeat(mv.tier) + '</p></div>' + clTmFacts(mv)) + '</div><div class="evBody">' + body + '</div></div>'; };
// Name der Attacke auf Platz i, so wie das Pokémon sie gerade einsetzt (eigene Attacke; Zeitenlärm und Raumschlag erst ab Level 17)
const clMvVon = (s, m, i) => { const L = m.moves?.length ? m.moves : [null], mv = L[i]; return mv && !Battle.zuFrueh(mv, m.level) ? clMvName(mv) : clFighter(s, { ...m, moves: [mv, ...L.filter((x, j) => j !== i && x)] })?.def.n || ''; };
function clTmReplace(s, m, attr, back) { const P = clPoolMap(s); return '<p class="evKey">Welche Attacke von <b>' + esc(P[m.id]?.name || '') + '</b> weicht dafür?</p><div class="evMoves">' + m.moves.map((mv, i) => i === 0 && CL.festMove(s.cardlocke, P[m.id]) ? '' : '<button ' + attr + '="' + i + '">' + esc(clMvVon(s, m, i)) + '</button>').join('') + '</div>' + back; }
// Vergleich vor dem Ersetzen (v483): links die alte, rechts die neue Attacke, mit den Werten dieses Pokémon. Kommt immer, bevor eine Attacke verschwindet. Die KI wird nicht gefragt
let clMvAsk = null; // {a: 'tmrepl' | 'repl' | 'slotrepl' | 'lrn', i: Platz der alten Attacke}
const clMvVglOn = (a, m) => !!m && clMvAsk?.a === a && (m.moves?.length || 1) > clMvAsk.i;
function clMvVgl(s, m, i, mv) {
  const M = m.moves?.length ? m.moves : [null], A = [M, M.map((x, k) => k === i ? mv : x)].map(L => clFighter(s, { ...m, item: m.item === 'choice' ? null : m.item, moves: L })?.moves[i]); // Wahlband blendet die zweite aus, hier zählt sie
  if (!A[0] || !A[1]) return '';
  const B = A.map(x => Battle.brief(x.def, 9)), row = (n, f) => { const [a, b] = [0, 1].map(f); return a || b ? '<i>' + n + '</i><span>' + (a || '–') + '</span><span>' + (b || '–') + '</span>' : ''; };
  return '<div class="mvV">' + A.map((x, j) => '<div class="' + (j ? 'neu' : 'alt') + '" style="--mc:' + Battle.COL[x.k] + '"><small>' + (j ? 'Neu' : 'Alt') + '</small><b>' + esc(x.def.n) + '</b><em>' + esc(KEY_DE[x.k] || x.k) + ' ' + '★'.repeat(x.def.tier || 0) + '</em></div>').join('') +
    (row('Trifft', j => esc(B[j].hit)) + row('Schaden', j => esc(B[j].dmg)) + row('Abklingzeit', j => A[j].cd.toFixed(1).replace('.', ',') + ' s') + row('Effekt', j => B[j].fx.map(f => '<span>' + eff(f) + '</span>').join(''))).replace(/(\d) (%|s\b)/g, '$1\u00a0$2') + '</div>';
}
const clMvVglBtns = () => '<button id="clMvBack">Zurück</button><button class="pri" data-' + clMvAsk.a + '="' + clMvAsk.i + '" data-now="1">Attacke ersetzen</button>';
const clMvVglScene = (s, m, mv) => clTmScene(mv, clMvVgl(s, m, clMvAsk.i, mv) + '<div class="evBtns">' + clMvVglBtns() + '</div>', clPoolMap(s)[m.id]?.name || 'Pokémon'); // als ganze Szene (TM, Attacken-Event, Glücksautomat)
function clBoostShort(b, r) { // [Name, groß, Text, gilt, Zusatz]
  if (b.k === 'energy') { const n = (CL.skillOf(r).h[b.t] || []).length;
    return [clBoostName(b), '1 Skill', 'im Skilltree, für ' + (TYP_W[b.t] || b.t) + '-Pokémon' + (n ? '<em>Bisher ' + n + '</em>' : ''), 'Ganzer Run']; }
  if (b.k === 'tm') return [esc(clMvName(b.move)), '<small>TM · ' + esc(KEY_DE[b.move.k] || b.move.k) + ' ' + '★'.repeat(b.move.tier) + '</small>', clTmFacts(b.move), 'Für 1 Pokémon'];
  if (b.k === 'toxin') { const n = CL.poisonBoost(r); return ['Toxinrezept', '+50 %', 'Schaden durch ' + Effekte.mark('Gift') + (n ? '<em>Zusammen +' + Math.round(n * 100 + 50) + ' %</em>' : ''), 'Ganzer Run']; }
  return { candy: ['Sonder\u00adbonbons', '+' + CL.candyN(r), (n => n > 1 ? 'Level, verteilt auf ' + n + ' Pokémon' : 'Level für dein Pokémon')(Math.min(CL.candyN(r), r.team.length + (r.bank || []).length)), 'Sofort'], pika: ['Kugelblitz', '−25 %', 'Abklingzeit für alle Pikachu', 'Ganzer Run'],
    share: ['EP-Teiler', '+' + CL.shareN(r.stage) + ' EP', 'nach jedem Kampf für dein niedrigstes Level<em>Alle 100 Stufen +1</em>', 'Ganzer Run'],
    potion: (T => [T.n, T.frei ? 'Voll' : '+' + clTrPz(T.heal), (T.frei ? 'geheilt und frei von ' + Effekte.mark('Zuständen') + ', ' : 'KP, ') + 'wenn ein Pokémon unter 25 % fällt' + (alt => alt ? '<em>Bisher ' + clTrPz(Battle.TRANK[alt - 1].heal) + '</em>' : '')(CL.itemStufe(r, 'potion')) + '<em class="kl">' + CL.trankAuf(r) + '-mal, das Pokémon-Center füllt auf</em>', 'Ganzer Run'])(clTrank(b)),
    cure: ['Hyperheiler', CL.stufeVon(b) + '×', Effekte.mark('Zustände heilen') + (alt => alt ? '<em>Bisher ' + alt + '×</em>' : '')(CL.itemStufe(r, 'cure')) + '<em class="kl">Alle 3 Sekunden, das Pokémon-Center füllt auf</em>', 'Ganzer Run'],
    ball: ['Pokéball', '+1', 'Platz im Pokéball<em>Dann ' + (CL.bankPlatz(r) + 1) + ' Plätze</em>', 'Ganzer Run'], radar: ['Itemradar', 'Mehr', 'Items am Wegesrand', 'Ganzer Run'], power: ['Premium Power Pro', '+10 %', 'Lauftempo für alle deine Pokémon' + (CL.hasBoost(r, 'power') ? '<em>Zusammen +' + Math.round((CL.walkBoost(r) - 1) * 100 + 10) + ' %</em>' : ''), 'Ganzer Run'],
    rball: ['Team Rockets Superball', '1', 'zufälliges Pokémon eines Trainers<em>Chance nach jedem Sieg gegen ihn</em>', 'Ganzer Run'],
    rainbow: ['Regenbogenorden', '−2 %', 'Abklingzeit für jeden Typ in deinem Team<em>Gerade −' + 2 * new Set(r.team.flatMap(m => CL.typenVon(m, clPoolMap(cur))).filter(Boolean)).size + ' %</em>', 'Ganzer Run'], bonus: ['Bonuskarte', '4', 'Karten statt 3 bei jeder Kartenwahl', 'Ganzer Run'],
    helm: ['Glückshelm', 'Mehr Glück', 'am Glücksrad und Glücks\u00adautomaten', 'Ganzer Run'],
    pin: ['Schillerpin', CL.pinMul(r) + 1 + '×', 'so oft schillernde Karten' + (CL.hasBoost(r, 'pin') ? '<em>Bisher ' + CL.pinMul(r) + '×</em>' : ''), 'Ganzer Run'], lball: ['Levelball', '+' + CL.LBALL_UP, 'Level für neue Karten bei der Kartenwahl<em>Dann starten sie auf Level ' + (CL.pickLevel(r) + CL.LBALL_UP) + '</em>', 'Ganzer Run'], cross: ['Wegekreuz', '2', 'Arenen zur Wahl bei jedem Wechsel', 'Ganzer Run'], tasche: ['Beerentasche', '3', 'Beeren passen hinein', 'Ganzer Run'] }[b.k] || [esc(clBoostName(b)), '', esc(clBoostDesc(b)), ''];
}
// Licht und Körper je Traineritem: [Effekt, Farbe, zweite Farbe]
const TI_TYPE = { Fire: 'fire', Water: 'water', Grass: 'grass', Lightning: 'electric', Psychic: 'psychic', Fighting: 'fighting', Darkness: 'dark', Metal: 'metal', Dragon: 'dragon', Fairy: 'fairy', Colorless: 'normal' };
const TI_FX = { candy: ['level', '#3f9bf0', '#bfe6ff'], pika: ['bolt', '#ffc81e', '#ffffff'], toxin: ['dark', '#a45cf0', '#8df06a'], share: ['level', '#2fc4b2', '#ffe27a'], potion: ['heal', '#f08a3c', '#ffe0b8'], cure: ['heal', '#d8b82e', '#fff6c0'], ball: ['light', '#ff4a4a', '#ffffff'], radar: ['light', '#3fc8e8', '#baf6ff'], power: ['bolt', '#ff9a2e', '#fff0c0'], rball: ['rocket', '#d0406a', '#ffd0a0'], helm: ['party', '#4fc85a', '#ffd84a'], rainbow: ['pack', '#ff8ad0', '#8affd0'], bonus: ['light', '#5aa2f2', '#ffe27a'], pin: ['pack', '#b06aff', '#ff9ae0'], lball: ['level', '#ffb81e', '#ff6a4a'], cross: ['sky', '#e0a050', '#ffffff'], tasche: ['leaf', '#6fbf4a', '#ffd27a'] };
const clTiLook = b => { const k = b.k === 'energy' ? TI_TYPE[b.t] || 'normal' : b.k === 'tm' ? b.move.k : null, f = k ? EV_FX[k] || EV_FX.normal : TI_FX[b.k] || TI_FX.pin;
  return { mode: f[0], item: b.k === 'potion' ? 'potion' + CL.stufeVon(b) : b.k, a: k ? (b.k === 'energy' && !['Darkness', 'Colorless'].includes(b.t) ? ClArt.EN_COL[b.t] : f[2] || Battle.COL[k]) : b.k === 'potion' ? clTrank(b).c : f[1], b: k ? f[1] : f[2], sym: b.k === 'energy' ? ClArt.energySym(b.t) : ClArt.tiSym(b.k) }; };
const clTiFig = k => '<figure class="evFig tiFig tiI">' + clBoostIcon({ k }) + '</figure>';
const clBoostHalves = (r, offer) => '<div class="evx" data-ev="boost" data-col="#ecc665" data-halves="' + offer.map(clBoostCol).join(',') + '" data-n="' + offer.length + '"><div class="evBody tiBody"><div class="tiHead"><h3>Traineritem</h3><p>' + (r.boost?.more ? 'Wähle das erste.' : r.boost?.zwei ? 'Wähle das zweite.' : 'Wähle eins.') + '</p></div><div class="tiHalf' + (offer.length < 2 ? ' one' : offer.length > 2 ? ' drei' : '') + '">' +
  offer.map((b, i) => { const [n, k, d, g] = clBoostShort(b, r).map(x => x.replace(/(\d) %/g, '$1\u00a0%')); return '<button data-boost="' + i + '" style="--bc:' + clBoostCol(b) + '"><span class="tiI">' + clBoostIcon(b) + '</span><span class="tiT' + (b.k === 'tm' ? ' tiTm' : '') + '"><b>' + n + '</b><strong>' + k + '</strong><span class="tiD">' + d + '</span><span class="tiG">' + g + '</span></span></button>'; }).join('') + '</div></div></div>';
let clPlT = 0; // läuft, solange das Kraftwerk hochfährt
function clPlantStart(e) { // Generator fährt hoch: Karte zittert, Licht flackert, Energien aller Typen fliegen hinein. Bei zwei Energien (e.t2) folgt die Überspannung: Beide kreisen um die Karte, bis es knallt. Gibt die Dauer in ms zurück (0 = ohne Animation)
  const x = $('clPop').querySelector('.plx'), h = x?.querySelector('.evHero'); if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2) return 0;
  const T = Object.keys(ClArt.EN_COL), f = document.createElement('div'); f.className = 'plF'; f.setAttribute('aria-hidden', 'true');
  f.innerHTML = '<i></i><i></i>' + T.map((t, i) => '<span style="--a:' + Math.round(i * 360 / T.length + Math.random() * 20) + 'deg;--i:' + i + '">' + ClArt.energy(t) + '</span>').join('');
  if (e.t2) f.innerHTML += [e.t, e.t2].map(t => '<em style="--k:' + ClArt.EN_COL[t] + '">' + ClArt.energy(t) + '</em>').join('');
  h.append(f); x.classList.add('an'); x.classList.toggle('zwei', !!e.t2); $('evBg').classList.add('plBlitz'); $('evBg').classList.toggle('plZwei', !!e.t2); EvFx.warm('plantOn'); return e.t2 ? 2500 : 1350;
}
let clTiT = 0; // läuft, solange die gewählte Hälfte aufgeht
const clTmAlle = r => [...r.team.map((m, j) => j), ...(r.bank || []).map((m, i) => -1 - i)];
let clTmRepl = null; // TM: Karte, bei der eine Attacke ersetzt wird
function clLives(r) { const mx = CL.maxLosses(r); return r.mode === 'nuzlocke' ? 'Nuzlocke' : 'Anfänger · ' + '♥'.repeat(Math.max(0, mx - r.losses)) + '♡'.repeat(r.losses); }
// gleiche Traineritems zusammenfassen (z. B. 3× Feuer-Energie)
function clBoostGroups(r) {
  const g = [];
  for (const b of r.boosts || []) { const key = b.k + ':' + (b.t || '') + (b.move ? b.move.k + b.move.tier : ''), x = g.find(y => y.key === key); if (x) x.n++; else g.push({ key, b, n: b.k === 'cure' ? CL.stufeVon(b) : 1 }); } // Hyperheiler: Zahl der Aufladungen
  return g;
}
// Wo ein Traineritem liegt: in der Hand, was man selbst einsetzen kann, sonst im Beutel. Sonderbonbons und TMs sind sofort verbraucht und liegen nirgends
const clInHand = b => !!CL.BOOSTS[b.k]?.stufen, clImBeutel = b => !clInHand(b) && !['candy', 'tm'].includes(b.k);
const clBagN = r => Object.entries(r.bag || {}).filter(([, n]) => n > 0), clHandN = r => { const t = clTonicNow(r); return t.potion + t.cures; }; // Hand: wie oft man noch einsetzen kann
const clBoostBar = r => { const g = clBoostGroups(r); return g.length ? ' <span class="boostBar">' + g.map((x, i) => '<button class="boostBtn' + (clMvOpen === 'bo:' + i ? ' on' : '') + '" data-mvi="bo:' + i + '" title="' + esc(clBoostName(x.b)) + '" aria-label="Traineritem: ' + esc(clBoostName(x.b)) + '">' + clBoostIcon(x.b) + (x.n > 1 ? '<i>' + x.n + '</i>' : '') + '</button>').join('') + '</span>' : ''; };
// ---------- Cardlocke: Vollbild-Oberfläche ----------
// Die Arena füllt den Bildschirm (zwischen den Kämpfen steht dein Team darin). Darüber: Stufen-Lineal mit Herzen, Schaden von
// Team und Gegner, Trainerkarte, Aktionsleiste und Team-Porträts. Antippen einer Karte zeigt alle Infos. Im Querformat links und rechts der Arena.
let clSheet = null; // offenes Info-Fenster: {k: 'card', j} | {k: 'bag' | 'bank' | 'hand' | 'menu' | 'log' | 'trainer'} | {k: 'dmg', j: 'p' | 'e'}
let clMsgDone = null, clLogMem = [], clIdleKey = '', clPartyEls = [], clFightMap = new Map(), clTickT = 0, clLoadProg = null, clPopHtml = null, clGeo = null, clTrackInit = false;
const clOn = () => $('clx').classList.contains('on');
const CL_LOG_MAX = 40, CL_SP = 18; // Log-Zeilen pro Run; Abstand der Stufen auf dem Lineal (px)

// Kampflog: neueste Zeile unten, zu öffnen über das Menü. Liegt im Run (bleibt nach Neustart der App), ohne Run nur im Speicher
function clLogArr() { const r = cur?.cardlocke; return r ? (r.log = r.log || []) : clLogMem; }
function clLog(text, c, w) { // w: Begründung (KI)
  text = String(text || '').replace(/\s+/g, ' ').trim(); if (!text) return;
  const a = clLogArr(); a.push({ t: text, c: c || '', ...(w ? { w } : {}) }); if (a.length > CL_LOG_MAX) a.splice(0, a.length - CL_LOG_MAX);
}
function clLogHtml(html, c) { // Meldung mit <br> zeilenweise ins Log
  const d = document.createElement('div');
  String(html || '').split(/<br\s*\/?>/i).forEach((part, i) => { d.innerHTML = part; clLog(d.textContent, i === 0 ? c : c === 'lose' ? '' : 'gain'); });
}

// Oben: Stufen-Lineal. Rutscht bei jedem Sieg eine Stufe weiter; Zehnerstufen golden, Krone = Rekord
const clHeart = full => '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M8 13C3 9 .9 6.7.9 4.3.9 2.3 2.4.9 4.3.9c1.6 0 2.9 1 3.7 2.2C8.8 1.9 10.1.9 11.7.9c1.9 0 3.4 1.4 3.4 3.4 0 2.4-2.1 4.7-7.1 8.7Z" fill="' + (full ? 'url(#clgHeart)' : '#2b211d') + '" stroke="' + (full ? '#3a0608' : '#6d5d52') + '" stroke-width="1"/>' + (full ? '<path d="M3.3 3.3c.8-.8 2-.7 2.7.1" stroke="#ffd6d6" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".85"/>' : '') + '</svg>';
const CL_SKULL = '<svg viewBox="0 0 16 16" aria-hidden="true" style="width:17px;height:17px"><path d="M8 1.2c3.6 0 6 2.4 6 5.6 0 1.9-.9 3.2-2.2 4v2.3c0 .6-.4 1-1 1H5.2c-.6 0-1-.4-1-1v-2.3C2.9 10 2 8.7 2 6.8 2 3.6 4.4 1.2 8 1.2Z" fill="#e9e2d2" stroke="#1a1410"/><circle cx="5.6" cy="7.3" r="1.6" fill="#1a1410"/><circle cx="10.4" cy="7.3" r="1.6" fill="#1a1410"/><path d="M8 9.2 7.2 10.6h1.6Z" fill="#1a1410"/><path d="M6.6 12.2v1.6M9.4 12.2v1.6" stroke="#1a1410"/></svg>';
// Geister auf dem Lineal: wo die beendeten Runs aus dem Gesamtranking endeten. Ein Geist je Stufe, bessere Plätze bekommen ihren Namen zuerst, zu nahe Nachbarn keinen
const CL_GEIST = '<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1C5 1 2 4.700 2 9.500V20.500L4.700 18.300 7.300 20.700 10 18.300 12.700 20.700 15.300 18.300 18 20.500V9.500C18 4.700 15 1 10 1Z"/><ellipse cx="7" cy="9" rx="1.500" ry="2.100"/><ellipse cx="13" cy="9" rx="1.500" ry="2.100"/></svg>';
function clGeister(n) {
  const M = new Map(); for (const e of halleNetz.L) if (e.ende && e.stufe <= n) M.set(e.stufe, [...(M.get(e.stufe) || []), e.name]);
  const mit = []; return [...M].map(([st, N]) => { const d = Math.min(3, ...mit.map(x => Math.abs(x - st))), nm = d > 1; if (nm) mit.push(st); return { st, name: nm ? N[0] + (N.length > 1 ? ' +' + (N.length - 1) : '') : '', w: d * CL_SP - 3 }; });
}
function clCompass() {
  const s = cur, r = s?.cardlocke, st = r ? r.stage : 1, best = Math.max(s?.clBest || 0, r?.best || 0);
  const n = Math.max(st, best) + 18, tr = $('clTrack'), G = clGeister(n), sig = n + ':' + best + JSON.stringify(G);
  if (tr.dataset.sig !== sig) {
    let h = '';
    for (let i = 1; i <= n; i++) {
      const x = i * CL_SP, ten = i % 10 === 0, five = i % 5 === 0;
      h += (G.some(g => g.name && Math.abs(g.st - i) < 2) ? '' : '<i class="' + (ten ? 'x' : five ? 'm' : '') + '" style="left:' + x + 'px"></i>') + (five && !G.some(g => Math.abs(g.st - i) < 2) ? '<em class="' + (ten ? 'x' : '') + '" style="left:' + x + 'px">' + i + '</em>' : '');
    }
    if (best > 1) h += '<span class="rec" style="left:' + best * CL_SP + 'px"></span>';
    for (const g of G) h += '<span class="gst" data-st="' + g.st + '" style="left:' + g.st * CL_SP + 'px">' + CL_GEIST + (g.name ? '<b style="max-width:' + g.w + 'px">' + esc(g.name) + '</b>' : '') + '</span>';
    tr.innerHTML = h; tr.dataset.sig = sig;
  }
  for (const e of tr.querySelectorAll('.gst')) { e.classList.toggle('hier', +e.dataset.st === st); e.classList.toggle('alt', +e.dataset.st < st); }
  $('clStageNo').classList.toggle('gst', G.some(g => g.st === st)); // hier endete ein Run: Geist hinter der Zahl
  const tf = 'translateX(' + (-st * CL_SP) + 'px)';
  if (!clTrackInit) { tr.style.transition = 'none'; tr.style.transform = tf; void tr.offsetWidth; tr.style.transition = ''; clTrackInit = true; } else tr.style.transform = tf;
  $('clStageNo').textContent = r ? st : '–'; $('clRegion').hidden = !r; $('clRegion').textContent = r ? clRegion(r) : ''; $('clRegion').className = 'reg' + CL.regionVon(r);
  const mx = r ? CL.maxLosses(r) : 0;
  $('clLives').innerHTML = !r ? '' : r.mode === 'nuzlocke' ? CL_SKULL : Array.from({ length: mx }, (_, i) => clHeart(i < mx - r.losses)).join('');
  $('clCompass').setAttribute('aria-label', r ? clRegion(r) + ', Stufe ' + st + ' · ' + clLives(r) + '. Run-Übersicht öffnen' : 'Run-Übersicht');
}

// Oben rechts: Trainerkarte des Runs. Antippen zeigt Start und Fähigkeit (auch im Kampf)
function clTrainerDraw() {
  const r = cur?.cardlocke, t = CL.trainerOf(r), el = $('clTrainer'), key = t ? r.trainer : '-'; if (el.dataset.k === key) return;
  el.dataset.k = key; el.setAttribute('aria-label', t ? 'Trainer: ' + t.n + '. Fähigkeit zeigen' : 'Kein Trainer');
  el.innerHTML = t ? clTrImg(r.trainer, t.img) : '<span class="noTr">' + ClArt.ball() + '</span>';
}
// Oben links: Schaden des eigenen Teams, daneben der der Gegner. Im Kampf live, sonst vom letzten Kampf. Antippen zeigt die Liste groß.
// Der Knopf rechts in der Aktionsleiste schaltet beide Felder auf Heilung um (wer wie viel geheilt hat, bei sich und anderen)
let clHeal = false; try { clHeal = localStorage.getItem(KEY + '.heal') === '1'; } catch (e) { }
const clDmgTitel = side => (clHeal ? 'Heilung' : 'Schaden') + (side === 'e' ? ' der Gegner' : ' deines Teams');
const clDmgZahl = n => Math.round(n).toLocaleString('de-DE');
const clDmgLast = (r, side) => { const L = (side === 'e' ? r?.lastDmg?.foes : r?.lastDmg?.list) || []; // Kämpfe von vor der Heilungsanzeige haben kein h
  return clHeal ? L.filter(x => x.h != null).map(x => ({ ...x, d: x.h })).sort((a, b) => b.d - a.d) : L; };
function clDmgDraw() { clDmgFeld('p'); clDmgFeld('e'); }
function clDmgFeld(side) {
  const el = $(side === 'e' ? 'clDmgE' : 'clDmgP'), s = cur, r = s?.cardlocke, live = clFightOn && !!arena && !arena.opts.idle;
  const L = live ? clDmgLiveList(side).map(({ f, d }) => ({ id: f.cid, n: f.name, d, ko: !f.alive && !f.carried })) : clFightOn ? [] : clDmgLast(r, side);
  const mx = Math.max(1, ...L.map(x => x.d)), key = (live ? 'L' : 'Z') + (clHeal ? 'h' : 'd') + (r?.lastDmg ? 1 : 0) + L.map(x => x.id + (x.ko ? '!' : '')).join();
  if (el.dataset.k !== key) {
    const P = s ? clPoolMap(s) : {}; el.dataset.k = key; el.classList.toggle('heal', clHeal); el.setAttribute('aria-label', clDmgTitel(side) + (live ? ' im laufenden Kampf' : ' im letzten Kampf') + ', Liste öffnen');
    el.classList.toggle('viel', L.length > 10); el.innerHTML = '<span class="dh">' + (clHeal ? CL_FL.heal : CL_FL.dmg) + '<span>' + (side === 'e' ? 'Gegner' : 'Team') + '</span><b></b></span>' + (L.length ? L.map(x => { const c = P[x.id];
      return '<span class="dr' + (x.ko ? ' out' : '') + '"><i></i><span class="dp">' + (c?.img ? '<img alt="" style="' + picCss(c, 0.9) + '" src="' + esc(c.img) + '">' : '') + '</span><span class="dn">' + esc(c?.name || x.n || x.id) + '</span><b></b></span>'; }).join('') : '<span class="d0">' + (r?.lastDmg ? 'Ab dem nächsten Kampf' : 'Noch kein Kampf') + '</span>');
  }
  setTxt(el.querySelector('.dh b'), L.length ? clDmgZahl(L.reduce((a, x) => a + x.d, 0)) : '');
  el.querySelectorAll('.dr').forEach((e, i) => { setTxt(e.lastChild, clDmgZahl(L[i].d)); const w = 'scaleX(' + (L[i].d / mx).toFixed(3) + ')'; if (e.dataset.w !== w) e.firstChild.style.transform = e.dataset.w = w; });
}
// Expertenlevel: je besiegtem Champion eins für den Trainer des Runs. Gilt dauerhaft und in allen Sessions (db.expert), reine Auszeichnung ohne Wirkung im Kampf
const clExpert = k => db.expert?.[k] || 0;
const clTrainerInfo = (t, k) => '<p><b>Start:</b> ' + esc(t.s) + '</p><p><b>Fähigkeit:</b> ' + eff(t.d) + '</p>' + (clExpert(k) ? '<p class="exL">★ Expertenlevel ' + clExpert(k) + '</p>' : '');

// Unten: Team-Porträts. Rot = KP, im Kampf blau = Abklingzeit je Attacke (rechts die zweite, ohne zweite Attacke leer), sonst grün = Weg zum nächsten Level
function clParty() {
  const s = cur, r = s?.cardlocke, P = s ? clPoolMap(s) : {}, el = $('clParty');
  let h = ''; clPartyEls = []; const duo = r?.trainer === 'duo';
  for (let j = 0; j < CL.MAX_TEAM; j++) {
    const m = r?.team[j], c = m && CL.mitRar(P[m.id], m);
    if (!m) { h += '<div class="pslot empty" aria-hidden="true"><span class="bars"><span class="bar hp"></span>' + (clFightOn ? '<span class="cds"><span class="bar ch"></span><span class="bar ch"></span></span>' : '<span class="bar xp"></span>') + '</span><span class="pfr"></span><span class="pname"></span></div>'; continue; }
    const sel = clSheet?.k === 'card' && clSheet.j === j, swap = clBankSwap != null && !clFightOn;
    const xp = Math.min(1, (m.kp || 0) / CL.kosNeeded(m.level, m.shiny)), css = c && picCss(c, 1);
    const dead = clFightOn && clDead.has(m.id);
    h += '<button class="pslot' + (sel ? ' sel' : '') + (swap ? ' swapT' : '') + (m.shiny ? ' shiny' : '') + (m.animatic ? ' ani' : '') + (dead ? ' dead' : '') + '" data-pj="' + j + '" aria-label="' + esc((c?.name || 'Karte') + ', Level ' + m.level + (m.animatic ? ', Animatic' : '') + (swap ? '. Hier tauschen' : '. Infos')) + '">' +
      '<span class="bars"><span class="bar hp"><i></i></span>' + (clFightOn ? '<span class="cds"><span class="bar ch"><i></i></span><span class="bar ch"><i></i></span></span>' : '<span class="bar xp"><i style="width:' + Math.round(xp * 100) + '%"></i></span>') + '</span>' +
      '<span class="pfr ' + (c ? clRar(c) : '') + '">' + (c ? '<img alt="" style="' + css + '" src="' + esc(c.img) + '">' + (m.animatic ? clAniPortrait(esc(c.img), css) : '') : '') + '<span class="lv">' + m.level + '</span>' + (duo && j < 2 ? '<span class="trTag" title="' + (j ? 'Jarry: erleidet 20 % weniger Schaden' : 'Larry: +20 % Schaden') + '">' + (j ? CL_SHIELD : CL_ICO.dmg) + '</span>' : '') + clStilBadge(m) + clItemBadge(clHold(m, j)) + clBerryBadge(clHold(m, j)) + clZweiBadge(c && clTrMods(r, c, m)) + (dead ? '<span class="ko">' + (r.mode === 'nuzlocke' ? '💀' : 'K.O.') + '</span>' : '') + '</span>' +
      '<span class="pname">' + (m.animatic ? '<span class="aniName">' + esc(c?.name || '…') + '</span>' : esc(c?.name || '…')) + '</span></button>';
  }
  el.innerHTML = h;
  el.querySelectorAll('[data-pj]').forEach(b => { clPartyEls[+b.dataset.pj] = { root: b, hp: b.querySelector('.bar.hp i'), ch: [...b.querySelectorAll('.bar.ch i')], pfr: b.querySelector('.pfr'), hpV: 1, nx: [], dur: [], cv: [], dead: false }; });
}
const clFlash = (el, c) => { const L = el.classList; if (!L.contains(c)) return L.add(c); L.remove(c); requestAnimationFrame(() => L.add(c)); }; // läuft die Bewegung noch: ein Bild später neu starten, statt das Layout mitten im Bild neu rechnen zu lassen
const clHold = (m, j) => clFightOn && clFightMap.get(j) || m; // im Kampf zählt, was der Kämpfer gerade trägt
function clPartyLive(sm) { // im Kampf, jedes Bild: KP, Ladebalken, Treffer und Angriffe aufblitzen lassen
  const t = sm.t, r = cur?.cardlocke, nuz = r?.mode === 'nuzlocke', hand = sm.hand = clHand(r); const hn = r ? clHandN(r) : 0; if (sm.handN !== hn) { if (sm.handN != null) { clBar(); if (clSheet?.k === 'hand') clSheetDraw(); } sm.handN = hn; }
  for (const [j, f] of clFightMap) {
    const e = clPartyEls[j]; if (!e || !e.hp) continue;
    const fl = hand ? (hand.potion && f.hp < f.maxHp * 0.75 && sm.kannNutzen('potion', f) ? 'p' + f.potion + '.' + (f.potAuf - sm.potUsed.length) : '') + (hand.cure && sm.kannNutzen('cure', f) ? 'c' + (f.cures - sm.cureN) : '') : ''; // Flaschen zum Antippen: links der Trank, rechts der Hyperheiler
    if (fl !== (e.fl || '')) { e.fl = fl; e.pfr.querySelectorAll('.flasche').forEach(x => x.remove()); e.pfr.insertAdjacentHTML('beforeend', (fl[0] === 'p' ? '<span class="flasche" data-nutze="potion" title="' + Battle.TRANK[f.potion - 1].n + ' einsetzen">' + clBoostIcon({ k: 'potion', s: f.potion }) + (f.potAuf > 1 ? '<i>' + (f.potAuf - sm.potUsed.length) + '</i>' : '') + '</span>' : '') + (fl.includes('c') ? '<span class="flasche re" data-nutze="cure" title="Hyperheiler einsetzen">' + clBoostIcon({ k: 'cure' }) + '<i>' + (f.cures - sm.cureN) + '</i></span>' : '')); }
    const hp = f.alive ? Math.max(0, f.hp / f.maxHp) : 0;
    if (Math.abs(hp - e.hpV) > 0.001) { if (hp < e.hpV - 0.004 && f.alive) clFlash(e.root, 'hit'); e.hp.style.transform = 'scaleX(' + hp.toFixed(3) + ')'; e.hpV = hp; }
    if (e.hold != null) for (let n = e.snackN || 0; n < (f.snack?.length || 0); n++) clLog('🫐 ' + f.name + ' isst ' + CL.ITEMS[f.snack[n]].n + ' sofort.', 'gain'); e.snackN = f.snack?.length || 0;
    const hold = (f.item || '') + '|' + (f.berry || '') + (f.berry2 ? '|' + f.berry2 : ''); // Beere eingesammelt oder gegessen: Symbole am Porträt tauschen
    if (e.hold != null && e.hold !== hold) {
      const [i0, ...B0] = e.hold.split('|'), da = [f.berry, f.berry2].filter(Boolean), weg = B0.filter(k => { const i = da.indexOf(k); if (i >= 0) da.splice(i, 1); return k && i < 0; }); // da: neu eingesammelt, weg: gegessen
      if (i0 && f.spent === i0) clLog((i0 === 'focus' ? 'Das Fokusband rettet ' + f.name : 'Die Luxusbombe von ' + f.name + ' explodiert') + '. Das Item ist verbraucht.', 'gain');
      else if (i0 && !f.item) weg.unshift(i0);
      for (const k of weg) clLog('🫐 ' + f.name + ' isst ' + CL.ITEMS[k].n + '.', 'gain');
      for (const k of da) clLog('🫐 ' + f.name + ' sammelt ' + CL.ITEMS[k].n + ' ein.', 'gain');
      e.pfr.querySelectorAll('.itemBadge').forEach(x => x.remove()); e.pfr.insertAdjacentHTML('beforeend', clItemBadge(f) + clBerryBadge(f) + clZweiBadge(f));
    }
    e.hold = hold;
    const push = (f.pushN || 0) !== (e.pushN || 0); e.pushN = f.pushN || 0; // Gedankenwelle: Abklingzeit verlängert, kein eigener Einsatz
    f.moves.forEach((m, i) => { // je Attacke ein Balken: leer nach dem Einsatz, voll = bereit
      if (!e.ch[i]) return;
      const nx = f.moves.length > 1 ? m.next : f.next;
      if (push && nx < Infinity) { e.dur[i] = Math.max(e.dur[i] || m.cd || 1, nx - t); e.nx[i] = nx; }
      const used = e.nx[i] != null && nx > e.nx[i] + 0.05;
      if (used && f.alive) { e.root.style.setProperty('--gc', Battle.COL[f.moves.length > 1 ? m.k : f.k] || '#fff'); clFlash(e.root, 'cast'); }
      if ((used || e.nx[i] === Infinity) && nx < Infinity && nx !== e.nx[i]) e.dur[i] = nx - t; // Klingenwirbel: Infinity, solange Klingen kreisen; lädt erst danach
      const v = (f.alive && nx < Infinity ? Math.max(0, Math.min(1, 1 - (nx - t) / (e.dur[i] || m.cd || 1))) : 0).toFixed(3); if (e.cv[i] !== v) e.ch[i].style.transform = 'scaleX(' + (e.cv[i] = v) + ')'; // strecken statt Breite ändern: kein neues Layout je Bild
      e.nx[i] = nx;
    });
    if (!f.alive && !e.dead) { e.dead = true; e.root.classList.add('dead'); e.pfr.insertAdjacentHTML('beforeend', '<span class="ko">' + (f.carried ? 'BANK' : nuz && !clSchutz(cur.cardlocke, f.cid) ? '💀' : 'K.O.') + '</span>'); }
  }
}

// Rückfrage „Wirklich ersetzen?“: links wer geht, rechts wer kommt
const clAskPics = (a, ma, b, mb) => '<div class="relAsk">' + [[a, ma, 'geht'], [b, mb, 'kommt']].map(([c, m, w]) => '<div class="' + w + '">' + clImg(CL.mitRar(c, m), m.shiny, true) + '<b>' + esc(c.name) + '</b><span class="muted">Level ' + m.level + '</span></div>').join('<i aria-hidden="true">→</i>') + '</div>';

// Aktionsleiste
const clIco = b => '<svg viewBox="0 0 32 32" aria-hidden="true">' + b + '</svg>';
const CL_ICO = {
  menu: clIco('<rect x="8" y="7.5" width="16" height="18" rx="1" fill="url(#clgParch)" stroke="#5a4020"/><rect x="5.5" y="4.5" width="21" height="4.5" rx="2.2" fill="#d2b072" stroke="#5a4020"/><rect x="5.5" y="24" width="21" height="4.5" rx="2.2" fill="#d2b072" stroke="#5a4020"/><path d="M11 12.5h10M11 16h10M11 19.5h7" stroke="#7a5a30" stroke-width="1.4" stroke-linecap="round"/>'),
  speed: clIco('<path d="M6.5 8 14.5 16l-8 8M16 8l8 8-8 8" fill="none" stroke="#2a1a05" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 8 14.5 16l-8 8M16 8l8 8-8 8" fill="none" stroke="url(#clgGold)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  bag: clIco('<path d="M11 11.5 9.3 6.3l3.8 2.1L16 5.2l2.9 3.2 3.8-2.1-1.7 5.2Z" fill="#8a5028" stroke="#2a1608" stroke-linejoin="round"/><path d="M10.6 11.5C6 16.5 5.2 24.8 9 27.6c3 2 11 2 14 0 3.8-2.8 3-11.1-1.6-16.1Z" fill="url(#clgLeather)" stroke="#2a1608" stroke-width="1.1"/><path d="M11.2 12.6c3 1.6 6.6 1.6 9.6 0" stroke="#ecc665" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M20.4 13.2l2.8 3.2" stroke="#ecc665" stroke-width="1.3" stroke-linecap="round"/><circle cx="23.6" cy="17.2" r="1.4" fill="#ecc665" stroke="#6a4a10" stroke-width=".6"/><path d="M11.6 18.5c.6 4 2.4 6.6 5 7.4" stroke="#fff" stroke-opacity=".22" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
  hand: clIco('<path d="M12.2 18 11 8.2M16 17 16 6.2M19.8 17.5 21 8M23.2 19.5 25.3 12.2M11.5 22.5 6.3 16.8" fill="none" stroke="#2a1a05" stroke-width="5.4" stroke-linecap="round"/><path d="M10.2 16.5h14.3c.4 3.5-.2 6.5-2 9.2h-8.6c-2-2-3.3-4.6-3.7-9.2Z" fill="#2a1a05" stroke="#2a1a05" stroke-width="2.6" stroke-linejoin="round"/><path d="M12.2 18 11 8.2M16 17 16 6.2M19.8 17.5 21 8M23.2 19.5 25.3 12.2M11.5 22.5 6.3 16.8" fill="none" stroke="url(#clgGold)" stroke-width="3.3" stroke-linecap="round"/><path d="M10.2 16.5h14.3c.4 3.5-.2 6.5-2 9.2h-8.6c-2-2-3.3-4.6-3.7-9.2Z" fill="url(#clgGold)" stroke="url(#clgGold)" stroke-width=".8" stroke-linejoin="round"/><path d="M13 20.6c2.6-1.3 5.8-1.4 8.8-.3M14 23.6c1.8-1.7 3.6-2.5 6.2-2.6" fill="none" stroke="#6a4a10" stroke-opacity=".7" stroke-width=".9" stroke-linecap="round"/>'),
  dmg: clIco('<g transform="rotate(45 16 16)"><path d="M16 1.8 18.7 6v15h-5.4V6Z" fill="url(#clgBlade)" stroke="#1d2024" stroke-width=".9" stroke-linejoin="round"/><path d="M16 3.4v17" stroke="#fff" stroke-opacity=".75" stroke-width=".7"/><rect x="9.3" y="21" width="13.4" height="2.8" rx="1.3" fill="url(#clgGold)" stroke="#3a2608" stroke-width=".8"/><rect x="14.6" y="23.8" width="2.8" height="4.8" fill="#6a4226" stroke="#24140a" stroke-width=".7"/><circle cx="16" cy="29.4" r="1.9" fill="url(#clgGold)" stroke="#3a2608" stroke-width=".7"/></g>')
};
// Flache Zeichen in einer Farbe: Heilung (Leiste und Felder oben) und Schaden
const clFlach = b => '<svg class="fl" viewBox="0 0 24 24" aria-hidden="true">' + b + '</svg>';
const CL_FL = {
  heal: clFlach('<path d="M12 22.500 3 13.500 1.500 8 4 3.500 8.500 2.500 12 6l3.500-3.500L20 3.500 22.500 8 21 13.500zM10.700 8v2.700H8v2.600h2.700V16h2.600v-2.700H16v-2.600h-2.700V8z" fill-rule="evenodd"/>'),
  dmg: clFlach('<path d="M22 2l-1 6L10.500 18.500l-5-5L16 3zM4 13.500l6.500 6.500-1.500 1-2.500-2-3 3.500-2-2L5 17.500 3 15z"/>')
};
CL_ICO.skt = clIco('<path d="M16 28V18M16 20C16 15 8 16 8 9.5M16 20C16 15 24 16 24 9.5M16 18V7" fill="none" stroke="#2a1a05" stroke-width="4.6" stroke-linecap="round"/><path d="M16 28V18M16 20C16 15 8 16 8 9.5M16 20C16 15 24 16 24 9.5M16 18V7" fill="none" stroke="url(#clgGold)" stroke-width="2.4" stroke-linecap="round"/><g stroke="#1a1208" stroke-width="1"><circle cx="16" cy="27" r="3.6" fill="#8fa4ff"/><circle cx="7.5" cy="8.5" r="4.2" fill="#ff5a2a"/><circle cx="16" cy="5.5" r="4.2" fill="#46b83e"/><circle cx="24.5" cy="8.5" r="4.2" fill="#2f95f0"/></g>');
const CL_SWAP = clIco('<path d="M4 11h21M19 5l6 6-6 6M28 21H7M13 15l-6 6 6 6" fill="none" stroke="#ecc665" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
const CL_SHIELD = clIco('<path d="M16 3.5 27 7v8c0 7-4.6 11.4-11 14C9.6 26.4 5 22 5 15V7Z" fill="url(#clgBlade)" stroke="#1d2024" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 7v18.4c-4.5-2.200-7.6-5.4-7.6-10.4V9.400Z" fill="#3b6ee4"/>');
// Kampfstil: Symbole (klein am Porträt lesbar), Auswahl in den Karteninfos. '' = Ausgewogen
const CL_STIL = { '': 'M16 5v21M9 26h14M5 10h22M5 10l-3 8h6zM27 10l-3 8h6z', aggro: 'M6 6l17 17M26 6 9 23M5 20l7 7M27 20l-7 7', careful: 'M27 16H8M14 9l-7 7 7 7M27 7v18', effect: 'M16 5a11 11 0 1 0 0 22 11 11 0 0 0 0-22M16 11.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9M16 2v6M16 24v6M2 16h6M24 16h6',
  assassin: 'M26 5 13 18M26 5l-2 7-8 8-4-4 8-8zM8 16l8 8M11 21l-6 6', guard: 'M16 4l10 3.500v8c0 6-4 10-10 12.500C10 25.500 6 21.500 6 15.500v-8z', finisher: 'M7 14a9 9 0 0 1 18 0c0 4-2 5-3 7v5H10v-5c-1-2-3-3-3-7M12.500 14v2M19.500 14v2M16 20v6',
  pack: 'M16 5v11M16 16l-5-5M16 16l5-5M6 14l7 6M26 14l-7 6M12 27h8', gather: 'M16 12c-7-4-11 1-10 7 1 5 5 9 10 8 5 1 9-3 10-8 1-6-3-11-10-7M16 12c0-4 2-7 6-8' };
const clStil = k => Battle.STYLES[k] ? k : '', clStilN = k => k ? Battle.STYLES[k].n : 'Ausgewogen', clStilD = k => k ? Battle.STYLES[k].d : 'Kämpft ohne festen Plan: mal gegen den nächsten Gegner, mal gegen einen anderen.';
const clStilIco = k => '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + CL_STIL[k] + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const clStilBadge = m => clStil(m.style) ? '<span class="stBadge" title="Kampfstil: ' + esc(clStilN(m.style)) + '">' + clStilIco(m.style) + '</span>' : '';
const clStilLine = k => '<p class="stLine">' + clStilIco(k) + '<span><b>' + esc(clStilN(k)) + '</b><br><span class="muted">' + esc(clStilD(k)) + '</span></span></p>';
function clStilWahl(m, idx) { // idx: Teamplatz oder −1, −2 … für den Pokéball. Im Kampf nur ansehen
  const k = clStil(m.style); if (clFightOn) return '<h4>Kampfstil</h4>' + clStilLine(k) + clWardWahl(m, idx);
  return '<div class="stBox"><h4>Kampfstil</h4><div class="stGrid" role="group" aria-label="Kampfstil">' + ['', ...Object.keys(Battle.STYLES)].map(x => '<button data-stil="' + idx + ':' + x + '" class="' + (x === k ? 'on' : '') + '" aria-pressed="' + (x === k) + '">' + clStilIco(x) + '<span>' + esc(clStilN(x)) + '</span></button>').join('') + '</div><p class="stTxt" aria-live="polite">' + esc(clStilD(k)) + '</p>' + clWardWahl(m, idx) + '</div>';
}
function clWardWahl(m, idx) { // Beschützer: wen er beschützt. Im Kampf nur ansehen
  if (m.style !== 'guard') return ''; const r = cur.cardlocke, P = clPoolMap(cur), w = CL.wardOf(r, m), n = x => esc(P[x.id]?.name || x.id), da = w && r.team.includes(w);
  if (clFightOn) return '<p class="stTxt">Schützt: <b>' + (da ? n(w) : 'den Schwächsten') + '</b></p>';
  const b = (j, x, on, pic, t) => '<button data-ward="' + idx + ':' + j + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '">' + pic + '<span>' + t + '</span></button>';
  return '<h4>Wen beschützen?</h4><div class="stGrid stWard" role="group" aria-label="Schützling">' + b('', null, !da, clStilIco('guard'), 'Schwächster') + r.team.map((x, j) => x === m ? '' : b(j, x, x === w, '<i class="wPic">' + (P[x.id]?.img ? '<img alt="" src="' + esc(P[x.id].img) + '" style="' + picCss(P[x.id], 1) + '">' : '') + '</i>', n(x))).join('') + '</div>' +
    '<p class="stTxt">' + (w && !da ? n(w) + ' ist im Pokéball. Solange beschützt es den Schwächsten.' : da ? 'Geht ' + n(w) + ' K.o., beschützt es den Schwächsten.' : 'Immer das Pokémon mit den wenigsten KP.') + '</p>';
}
// Arenaorden als Symbol, Top 4 und Champion als Karte. Antippen zeigt kurz den Namen (data-tip, in Cardlocke und in der Ruhmeshalle)
const badgeBtn = (k, n = 1) => '<button type="button" class="bdg" data-tip="' + esc(CL.GYMS[k].badge) + '" aria-label="' + esc(CL.GYMS[k].badge + (n > 1 ? ', ' + n + '-mal' : '')) + '">' + ClArt.badge(k) + (n > 1 ? '<span class="mal">×' + n + '</span>' : '') + '</button>';
const ligaCard = (g, n = 1) => '<button type="button" class="lgC" data-tip="' + esc(g.name) + '" aria-label="' + esc(g.name + (n > 1 ? ', ' + n + '-mal' : '')) + '"><img alt="" src="' + esc(g.img.replace('/high.', '/low.')) + '">' + (n > 1 ? '<span class="mal">×' + n + '</span>' : '') + '</button>';
const zaehle = L => [...new Set(L)].map(k => [k, L.filter(x => x === k).length]);
let tipT = 0;
function tipZeigen(b) {
  document.querySelector('.tipP')?.remove(); clearTimeout(tipT);
  const p = document.createElement('div'), q = b.getBoundingClientRect(); p.className = 'tipP'; p.setAttribute('role', 'status'); p.textContent = b.dataset.tip; document.body.append(p);
  const w = p.offsetWidth, h = p.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, q.left + q.width / 2 - w / 2)), oben = q.top - h - 8;
  p.style.left = x + 'px'; p.style.top = (oben > 8 ? oben : q.bottom + 8) + 'px'; tipT = setTimeout(() => p.remove(), 1600);
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-tip]'); if (b) { e.stopPropagation(); tipZeigen(b); } else document.querySelector('.tipP')?.remove(); }, true);
function clShOrden(r) {
  const B = CL.badgesOf(r), ph = CL.ligaPhase(r), T = r.top4 ? r.top4.who.slice(0, r.top4.won) : [], C = zaehle((r.champs || []).filter(k => CL.CHAMPS[k])), fehlt = CL.BADGES - B.length;
  return '<h3>Ordenschatulle</h3><div class="oCase">' + Array.from({ length: CL.BADGES }, (_, i) => '<span class="oSl">' + (B[i] ? badgeBtn(B[i]) : '') + '</span>').join('') + '</div>' +
    '<p class="muted oTxt">' + (r.sieg ? 'Champion besiegt. Run geschafft!' : ph === 'gym' ? 'Noch ' + fehlt + ' Orden bis zu den Top 4.' : ph === 'top' ? T.length ? 'Noch ' + (4 - T.length) + ' bis zum Champion.' : 'Alle Orden! Jetzt kommen die Top 4.' : 'Die Top 4 sind besiegt. Jetzt kommt der Champion.') + '</p>' +
    '<h4>Top 4</h4><div class="oTop">' + Array.from({ length: 4 }, (_, i) => T[i] && CL.TOP4[T[i]] ? ligaCard(CL.TOP4[T[i]]) : '<span class="lgC leer" aria-hidden="true">?</span>').join('') + '</div>' +
    (C.length ? '<h4>Champion besiegt</h4><div class="oTop">' + C.map(([k, n]) => ligaCard(CL.CHAMPS[k], n)).join('') + '</div>' : '');
}
const clBankN = r => (r.bank || []).length + (r.eier || []).length + '/' + CL.bankPlatz(r); // belegte Plätze im Pokéball, Eier zählen mit
const clEiTxt = n => n <= 5 ? 'Schlüpft bald!' : n <= 20 ? 'Bewegt sich manchmal.' : n <= 50 ? 'Braucht noch eine Weile.' : 'Braucht noch sehr lange.'; // wie in den Spielen, ohne Zahl
function clBar() {
  const r = cur?.cardlocke, k = clSheet?.k === 'bcard' ? 'bank' : clSheet?.k, bag = r ? clBagN(r).reduce((a, [, n]) => a + n, 0) + (r.boosts || []).filter(clImBeutel).length : 0;
  const it = [['menu', 'Menü und Run-Übersicht', CL_ICO.menu, ''], ['speed', 'Tempo: ×' + String(btSpeed).replace('.', ',') + ', antippen zum Ändern', CL_ICO.speed, '×' + String(btSpeed).replace('.', ',')], ['bag', 'Beutel', CL_ICO.bag, bag || ''],
    ['bank', 'Pokéball', ClArt.ball(), r ? clBankN(r) : ''], ['hand', 'Hand: Trank und Hyperheiler', CL_ICO.hand, r?.boosts?.some(clInHand) ? clHandN(r) : ''], ['skt', r && CL.skillFree(r).length ? 'Skilltree, Skill wählen' : 'Skilltree', CL_ICO.skt, r ? CL.skillFree(r).length ? '!' : CL.skillN(r) || '' : ''], ['orden', 'Ordenschatulle', ClArt.caseIcon(), r ? CL.badgesOf(r).length + '/' + CL.BADGES : ''],
    ['heal', 'Heilung statt Schaden anzeigen', CL_FL.heal, '']];
  $('clBar').innerHTML = it.map(([id, lab, ico, n]) => '<button class="slot' + (k === id || id === 'heal' && clHeal ? ' on' : '') + (id === 'skt' && n === '!' ? ' frei' : '') + '" data-bar="' + id + '" aria-label="' + esc(lab) + '"' + (id === 'speed' ? '' : ' aria-pressed="' + (id === 'heal' ? clHeal : k === id) + '"') + '>' + ico + (n !== '' ? '<span class="n">' + n + '</span>' : '') + '</button>').join('');
}

// Info-Fenster
function clSheetToggle(k, j) { clSheet = clSheet && clSheet.k === k && clSheet.j === j ? null : { k, j }; clMvOpen = null; clSheetDraw(); clParty(); clBar(); }
function clSheetClose() { if (!clSheet) return; clSheet = null; clMvOpen = null; clSheetDraw(); clParty(); clBar(); }
function clSheetDraw() {
  const el = $('clSheet'), body = clSheet && cur ? clSheetBody() : null;
  $('clx').classList.toggle('sheetOn', body != null);
  if (body == null) { if (clSheet) { clSheet = null; clParty(); clBar(); } el.hidden = true; el.innerHTML = ''; clLvShow(); return; }
  const top = el.querySelector('.scr')?.scrollTop || 0, same = !el.hidden && el.dataset.k === clSheet.k + ':' + clSheet.j;
  el.innerHTML = '<div class="scr"><div class="ci">' + body + '</div></div><button class="shx" data-shx="1" aria-label="Schließen">✕</button>'; el.hidden = false; el.dataset.k = clSheet.k + ':' + clSheet.j;
  el.setAttribute('aria-label', { card: 'Karteninfos', offer: 'Karteninfos', foe: 'Karteninfos', duel: 'Team ansehen', bcard: 'Karteninfos', bag: 'Beutel', bank: 'Pokéball', hand: 'Hand', orden: 'Ordenschatulle', dmg: clDmgTitel(clSheet.j), menu: 'Menü', log: 'Kampflog', trainer: 'Trainer', auf: 'Auftrag', stern: 'Sterne', fot: 'Fossilien' }[clSheet.k] || '');
  clSheetPlace(); clSheetFit(); clPgMal(el); clFoMal(el); const sc = el.querySelector('.scr'); sc.scrollTop = same ? top : clSheet.k === 'log' ? sc.scrollHeight : 0;
}
function clSheetPlace() { // Querformat: Karten- und Run-Infos links über dem Team, Leisten-Infos rechts
  const el = $('clSheet'), G = clGeo; el.style.left = el.style.right = el.style.top = el.style.width = el.style.bottom = el.style.maxHeight = '';
  if (!G?.wide || !clSheet) return;
  const left = ['card', 'offer', 'duel', 'menu', 'log', 'foe', 'slot'].includes(clSheet.k) || clSheet.k === 'dmg' && clSheet.j !== 'e', a = left ? G.L : G.R;
  Object.assign(el.style, { top: a.t + 'px', bottom: a.b + 'px', width: a.w + 'px', maxHeight: 'none', [left ? 'left' : 'right']: a.x + 'px', [left ? 'right' : 'left']: 'auto' });
}
function clSheetBody() {
  const s = cur, r = s.cardlocke, P = clPoolMap(s), k = clSheet.k;
  if (clSheet.give) { const h = r && clShGive(s, r, P); if (h) return h; delete clSheet.give; }
  if (clSheet.raus) { const h = r && clShRaus(r, P); if (h) return h; delete clSheet.raus; }
  if (k === 'card') return r?.team[clSheet.j] ? clShCard(s, r, P, clSheet.j) : null;
  if (k === 'offer') return r?.phase === 'pick' && clPick == null && r.offer?.[clSheet.j] || r?.phase === 'event' && r.event?.leg && !clSheet.j ? clShOffer(s, r, P, clSheet.j) : null;
  if (k === 'duel') return r && !clFightOn && r.phase === 'fight' && CL.duel(r) ? (clSheet.own ? clDuelCards(r)[clSheet.j] ? clDuSeg(r, true) + clShDuel(s, r, P, clSheet.j) : null : clDuSeg(r, false) + clShFoe(r, P, clSheet.j)) : null;
  if (k === 'bcard') return r?.bank?.[clSheet.j] ? clShCard(s, r, P, clSheet.j, true) : null;
  if (k === 'foe') { const f = clFoeLive(clSheet.j); return f ? clShFoeLive(P, f) : null; }
  if (k === 'slot') return r?.phase === 'event' && r.event?.type === 'slot' ? clShSlot() : null;
  if (k === 'menu') return clShMenu(s, r);
  if (k === 'region') return r ? clShRegion(r) : null;
  if (k === 'resi') return r ? '<h3>Resistenzen</h3>' + clResiTafel(r) : null;
  if (k === 'log') { const a = clLogArr(); return '<h3>Kampflog</h3><div class="logAll">' + (a.length ? a.map(x => '<p class="' + esc(x.c) + '">' + esc(x.t) + (x.w ? '<small>' + esc(x.w) + '</small>' : '') + '</p>').join('') : '<p>Noch nichts passiert.</p>') + '</div>'; }
  if (k === 'auf') return clShAuf(r);
  if (k === 'stern') return clShStern(r);
  if (k === 'fot') return clShFot(r);
  if (k === 'trainer') { const t = CL.trainerOf(r); return t ? '<div class="trShow">' + clTrImg(r.trainer, t.img) + '<div><h3>' + esc(t.n) + '</h3>' + clTrainerInfo(t, r.trainer) + '</div></div>'
    : '<h3>Kein Trainer</h3><p class="muted">' + (r && r.phase !== 'over' ? 'Dieser Run wurde ohne Trainer gestartet.' : 'Du wählst ihn zu Beginn eines neuen Runs.') + '</p>'; }
  if (!r) return '<p class="muted">Starte zuerst einen Run.</p>';
  if (k === 'beeren') return CL.hasBoost(r, 'tasche') ? clShTasche(s, r, P) : null;
  if (k === 'bag') { // oben, was man verbraucht, darunter die Traineritems, die von selbst wirken (Jan, 01.01.2027). Trank und Hyperheiler liegen in der Hand
    const bag = clBagN(r), g = clBoostGroups(r).filter(x => clImBeutel(x.b) && x.b.k !== 'tasche');
    return '<h3>Beutel</h3>' + (CL.hasBoost(r, 'tasche') ? '<button class="taZu" data-tasche="1">' + clBoostIcon({ k: 'tasche' }) + '<b>Beerentasche</b>' + clTaInhalt(r) + '</button>' : '') + '<h4>Zum Verbrauchen</h4>' + (bag.map(([t, n]) => {
      const tg = [...r.team.map((m, j) => [m, j]), ...(r.bank || []).map((m, bi) => [m, -1 - bi])].filter(([m, j]) => P[m.id]?.type === t && CL.stoneTargets(r, j, P).length);
      return '<div class="bagRow">' + ClArt.stone(t) + '<div><b>' + esc(CL.STONES[t]) + ' ×' + n + '</b><p class="muted" style="margin:2px 0 0">Entwickelt eine ' + esc(TYPE_DE[t] || t) + '-Karte normaler Seltenheit.</p>' +
        (clFightOn ? '' : tg.length ? tg.map(([m, j]) => '<button data-stone="' + t + ':' + j + '">Auf ' + esc(P[m.id].name) + '</button>').join('') : '<p class="muted" style="margin:4px 0 0">Gerade passt keine deiner Karten.</p>') + '</div></div>';
    }).join('') || '<p class="muted">Leer. Entwicklungssteine findest du bei Events.</p>') +
      (!g.length && CL.hasBoost(r, 'tasche') ? '' : '<h4>Wirkt von selbst</h4>' + (g.map(x => '<div class="boRow">' + clBoostIcon(x.b) + '<div><b>' + esc(clBoostName(x.b)) + (x.n > 1 ? ' ×' + x.n : '') + '</b><br><span class="muted">' + eff(clBoostDesc(x.b)) + '</span></div></div>').join('') || '<p class="muted">Noch keine Traineritems. Die gibt es für besondere Siege, sie gelten für den ganzen Run.</p>'));
  }
  if (k === 'bank') {
    const bank = r.bank || [];
    let h = '<h3>' + ClArt.ball('ballHead') + ' Pokéball ' + clBankN(r) + '</h3><p class="muted" style="text-align:center">Karten hier ruhen und kämpfen nicht.</p><div class="bankGrid">';
    for (let bi = 0; bi < CL.maxBank(r); bi++) {
      const m = bank[bi]; if (!m) { h += '<div class="bankTile empty">frei</div>'; continue; }
      const c = P[m.id] || { name: m.id };
      h += '<div class="bankTile"><button class="bankPic" data-bankinfo="' + bi + '" aria-label="' + esc(c.name + ', Infos') + '">' + clImgItem(c, m) + '</button><b>' + esc(c.name) + '</b><span class="muted">Lv ' + m.level + clMark(m) + '</span>' +
        (clFightOn ? '' : clBankSwap === bi ? '<button class="bankBtn" data-swapcancel="1">Abbrechen</button>' : '<button class="bankBtn" data-frombank="' + bi + '">' + (r.team.length < CL.MAX_TEAM ? 'Ins Team' : 'Tauschen') + '</button>') + '</div>';
    }
    h += CL.eiRest(r).map(n => '<div class="bankTile eiTile' + (n <= 5 ? ' bald' : '') + '">' + ClArt.ei() + '<b>Ei</b><span class="muted">' + clEiTxt(n) + '</span></div>').join('') + '</div>';
    if (clBankSwap != null && !clFightOn) h += '<p style="text-align:center">Tippe unten auf die Karte, die in den Pokéball geht.</p>';
    else if (!bank.length && !r.eier) h += '<p class="muted">Leer. In den Infos einer Karte kannst du sie hier ablegen.</p>';
    return h;
  }
  if (k === 'hand') { // was man auch selbst einsetzen kann
    const g = clBoostGroups(r).filter(x => clInHand(x.b));
    return '<h3>Hand</h3>' + (g.length ? g.map(x => '<div class="boRow">' + clBoostIcon(x.b) + '<div><b>' + esc(clBoostName(x.b)) + (x.n > 1 ? ' ×' + x.n : '') + '</b><br><span class="muted">' + eff(clBoostDesc(x.b, r)) + '</span>' + clTonicTxt(r, x.b.k) + clHandBtns(r, x.b.k) + '</div></div>').join('') : '<p class="muted">Leer. Hier liegen Trank und Hyperheiler, sobald du sie bekommst. Du kannst sie von selbst wirken lassen oder im Kampf selbst einsetzen.</p>');
  }
  if (k === 'orden') return clShOrden(r);
  if (k === 'dmg') {
    const side = clSheet.j; if (clFightOn) return clDmgLiveHtml(P, side); // im Kampf nur die Live-Werte, nicht mehr der letzte Kampf
    const ld = r.lastDmg, L = clDmgLast(r, side);
    if (!L.length) return '<h3>' + clDmgTitel(side) + '</h3><p class="muted">Nach dem nächsten Kampf siehst du hier, wer wie viel ' + (clHeal ? 'geheilt' : 'Schaden gemacht') + ' hat.</p>';
    const mx = Math.max(1, ...L.map(x => x.d)), sum = L.reduce((a, x) => a + x.d, 0);
    return '<h3>' + clDmgTitel(side) + '</h3><p class="muted" style="text-align:center">Letzter Kampf · Stufe ' + ld.stage + ' · ' + (ld.won ? 'Sieg' : 'Niederlage') + ' · gesamt ' + sum.toLocaleString('de-DE') + '</p>' +
      L.map(x => { const c = P[x.id] || { name: x.n || x.id };
        return '<div class="dmgRow' + clDmgCls(side) + '">' + clImg(c, false, true) + '<div class="g"><div><b>' + esc(c.name) + '</b>' + (x.ko ? ' <span class="muted">K.O.</span>' : '') + (x.k ? ' <span class="cst" title="besiegt">' + ClArt.statIcon('ko') + x.k + '</span>' : '') +
          '<b class="n">' + x.d.toLocaleString('de-DE') + '</b></div><i style="width:' + Math.round(x.d / mx * 100) + '%"></i></div></div>'; }).join('');
  }
  return null;
}
// Live-Werte im laufenden Kampf: alle Kämpfer einer Seite (auch aus dem Pokéball), Besiegte bleiben stehen, sortiert nach Schaden bzw. Heilung
const clDmgCls = side => (side === 'e' ? ' foe' : '') + (clHeal ? ' heal' : '');
// Schaden (oder Heilung) samt Kopien (Champion Diantha): Sie zählen beim Original mit, statt eigene Zeilen zu bekommen
const clMitKopien = (L, f, k) => L.reduce((a, x) => a + (x === f || x.kopieVon === f ? x[k] || 0 : 0), 0);
const clDmgLiveList = side => [...new Set([...(arena?.sim?.slots || []), ...(arena?.sim?.ko || [])])].filter(f => f && f.team === side).map((f, i, L) => ({ f, d: f.kopieVon ? 0 : Math.round(clMitKopien(L, f, clHeal ? 'healed' : 'dealt')) })).filter(x => !x.f.kopieVon).sort((a, b) => b.d - a.d);
let clDmgOrder = '';
function clDmgLiveHtml(P, side) {
  const L = clDmgLiveList(side), mx = Math.max(1, ...L.map(x => x.d)), sum = L.reduce((a, x) => a + x.d, 0); clDmgOrder = L.map(x => x.f.cid).join();
  return '<div class="dmgLive"><h3>' + clDmgTitel(side) + ' <span class="liveDot" aria-hidden="true"></span></h3><p class="muted" style="text-align:center">Laufender Kampf · gesamt <span data-ldsum>' + sum.toLocaleString('de-DE') + '</span></p>' +
    L.map(({ f, d }, i) => { const c = P[f.cid] || { name: f.name };
      return '<div class="dmgRow' + clDmgCls(side) + (f.alive ? '' : ' out') + '" data-ld="' + i + '">' + clImg(c, false, true) + '<div class="g"><div><b>' + esc(c.name) + '</b><span class="muted" data-ldko>' + (f.alive ? '' : f.carried ? ' Bank' : ' K.O.') + '</span>' +
        '<b class="n" data-ldn>' + d.toLocaleString('de-DE') + '</b></div><i data-ldw style="width:' + Math.round(d / mx * 100) + '%"></i></div></div>'; }).join('') + '</div>';
}
function clDmgLiveTick() { // Zahlen und Balken nachziehen; ändert sich die Reihenfolge, Fenster neu zeichnen
  const el = $('clSheet'), L = clDmgLiveList(clSheet.j); if (el.hidden || !el.querySelector('.dmgLive')) return;
  if (L.map(x => x.f.cid).join() !== clDmgOrder) return clSheetDraw();
  const mx = Math.max(1, ...L.map(x => x.d)); el.querySelector('[data-ldsum]').textContent = L.reduce((a, x) => a + x.d, 0).toLocaleString('de-DE');
  L.forEach(({ f, d }, i) => { const row = el.querySelector('[data-ld="' + i + '"]'); if (!row) return;
    row.querySelector('[data-ldn]').textContent = d.toLocaleString('de-DE'); row.querySelector('[data-ldw]').style.width = Math.round(d / mx * 100) + '%';
    if (!f.alive && !row.classList.contains('out')) { row.classList.add('out'); row.querySelector('[data-ldko]').textContent = f.carried ? ' Bank' : ' K.O.'; } });
}
// Kämpfer einer Karte im laufenden Kampf (Team über das Porträt, Pokéball-Karte im Arenakampf über die Karten-ID)
const clLiveOf = (m, j, bank) => !clFightOn ? null : !bank ? clFightMap.get(j) : (arena?.sim?.slots || []).find(f => f && f.team === 'p' && f.cid === m.id && !f.hud) || null;
// Item oder Beere in den Karteninfos. Außerhalb des Kampfs antippen: an ein anderes Pokémon geben (clSheet.give), hat es schon eins, tauschen beide
const clItemLine = (r, slot, k, f) => { if (!k || !CL.ITEMS[k]) return ''; const los = !clFightOn && CL.canMove(r) && r.team.length + (r.bank || []).length > 1, t = los ? 'button' : 'div';
  return '<' + t + (los ? ' data-give="' + slot + '"' : '') + ' class="itemLine">' + ClArt.itemIcon(k) + '<span><b>' + esc(CL.ITEMS[k].n) + '</b>' + (slot !== 'item' || CL.ITEMS[k].weg ? ' <span class="muted">(einmalig)</span>' : '') + '<br><span class="muted">' + clItD(k, f) + '</span></span>' + (los ? '<i class="itGo" aria-hidden="true">' + CL_SWAP + '</i>' : '') + '</' + t + '>'; };
const clShIdx = r => clSheet.k === 'bcard' ? -1 - clSheet.j : clSheet.k === 'duel' && clSheet.j >= r.team.length ? r.team.length - 1 - clSheet.j : clSheet.j; // Karte im Info-Fenster als Index: Team 0, 1, … oder Pokéball −1, −2, …
function clShGive(s, r, P) {
  const slot = clSheet.give, j0 = clShIdx(r), m = CL.at(r, j0), k = m?.[slot]; if (clFightOn || !k || !CL.ITEMS[k]) return null;
  return '<div class="itGive"><h3>' + ClArt.itemIcon(k) + ' ' + esc(CL.ITEMS[k].n) + '</h3><p class="muted">Wer bekommt ' + (slot !== 'item' ? 'die Beere' : 'das Item') + ' von ' + esc(P[m.id]?.name || '') + '? Trägt es schon ' + (slot === 'item' ? 'eins' : CL.twoB(r) ? 'zwei' : 'eine') + ', tauschen beide.' + (slot !== 'item' && CL.twoB(r) ? ' Die gleiche Beere geht nicht doppelt.' : '') + '</p>' +
    clEvTeam(s, 'data-giveto', (x, j) => j !== j0 && CL.canGive(r, j, k), x => clNutzt(k, clFighter(s, { ...x, [slot]: k })) ? '' : 'ohne Wirkung') + '<div class="clBtns"><button data-give="">Zurück</button></div></div>';
}
// Entlassen: erst der Knopf in den Karteninfos, dann diese Nachfrage (clSheet.raus = Karten-ID)
const clItemListe = m => [m.berry, m.berry2, m.item].filter(x => CL.ITEMS[x]).map(x => esc(CL.ITEMS[x].n)).join(', ').replace(/, ([^,]*)$/, ' und $1');
const clFreiOk = (r, j) => !clFightOn && clPick == null && CL.canRelease(r, j);
const clRausBtn = (r, j) => clFightOn ? '' : clFreiOk(r, j) ? '<button data-raus="1">Entlassen</button>' : '<p class="muted" style="text-align:center;margin:10px 0 0">' + (j >= 0 && r.team.length < 2 ? 'Dein letztes Pokémon im Team kannst du nicht entlassen.' : 'Entlassen geht erst, wenn die offene Entscheidung getroffen ist.') + '</p>';
function clShRaus(r, P) {
  const j = clShIdx(r), m = CL.at(r, j), c = m && CL.mitRar(P[m.id], m), it = m && clItemListe(m); if (!c || m.id !== clSheet.raus || !clFreiOk(r, j)) return null;
  return '<div class="shRaus"><h3>Wirklich entlassen?</h3><div class="big">' + clImg(c, m.shiny, true, m.animatic) + '</div><p><b>' + esc(c.name) + '</b> (Level ' + m.level + ') geht für immer.' + (it ? ' Danach fragt das Spiel, wer ' + it + ' bekommt.' : '') + '</p>' +
    '<div class="clBtns"><button data-raus="">Behalten</button><button class="danger" data-rausja="1">Ja, entlassen</button></div></div>';
}
function clShCard(s, r, P, j, bank) {
  const m = bank ? r.bank[j] : r.team[j], c = CL.mitRar(P[m.id], m), f = clFighter(s, m); if (!c || !f) return '<p class="muted">Kartenwerte werden geladen …</p>';
  const need = CL.kosNeeded(m.level, m.shiny), kp = m.kp || 0, live = clLiveOf(m, j, bank), key = (bank ? 'b' : '') + j;
  let h = '<div class="shCard"><div class="big">' + clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, true, m.animatic) + '</div><div>' +
    '<h3 class="shName">' + esc(c.name) + herTxt(m) + '</h3><p class="shSub">' + (bank ? ClArt.ball('msgIco') + ' im Pokéball · ' : '') + 'Level ' + m.level + (m.shiny ? ' · ✨ schillernd' : Battle.isShinyRar(c) ? ' · ✨ im Kampf schillernd' : '') + (c.stars ? ' · ' + '★'.repeat(c.stars) : '') + '</p>' +
    (m.animatic ? '<p class="shAni">' + clAniTxt('sm') + '<br><span class="muted">30 % kürzere Abklingzeit. Jeder besiegte Gegner zählt doppelt.</span></p>' : '') +
    clChips(f) +
    clWerte(f, c, live ? live.hp : null, '<div><dt>K.o.s</dt><dd>' + (m.kos || 0) + '</dd></div>' + clJiWert(m)) + '<p class="shEp"><span>Nächstes Level</span><b>' + Math.floor(kp) + ' / ' + need + ' EP</b></p>' +
    '<span class="bar xp wide"><i style="width:' + Math.min(100, Math.round(kp / need * 100)) + '%"></i></span></div></div>' + clJiOffen(m) + clAnNoch(m);
  { const l = live || m; h += clItemLine(r, 'berry', l.berry, f) + clItemLine(r, 'berry2', l.berry2, f) + (live && !live.item ? '' : clItemLine(r, 'item', m.item, f)); }
  h += clZwei(f);
  const trN = bank ? CL.trainerNote(r, Battle.mitTafel(c, m.item), -1) : CL.trainerNote(r, Battle.mitTafel(c, m.item), j);
  if (trN || m.noEvolve) h += '<p class="trNote">' + (trN ? '<b>' + esc(trN) + '</b>' : '') + (m.noEvolve ? (trN ? '<br>' : '') + '<span class="muted">Kann sich nicht entwickeln.</span>' : '') + '</p>';
  h += clSkTxt(r, f);
  h += clHalbTxt(c) + '<h4>Attacken</h4><div>' + f.moves.map((mv, i) => clMvBtn(mv, key + ':' + i)).join('') + '</div>' + f.moves.map((mv, i) => clMvOpen === key + ':' + i ? clMvInfo(mv, f.mew) : '').join('') + clStilWahl(m, bank ? -1 - j : j);
  if (bank && !clFightOn) for (const [t, n] of Object.entries(r.bag || {})) if (n > 0 && c.type === t && CL.stoneTargets(r, -1 - j, P).length) h += '<button class="pri" data-stone="' + t + ':' + (-1 - j) + '">' + ClArt.stone(t, 'msgIco') + ' ' + esc(CL.STONES[t]) + ' einsetzen</button>';
  if (bank) return h + (clFightOn ? '' : '<button class="pri" data-frombank="' + j + '">' + (r.team.length < CL.MAX_TEAM ? 'Ins Team' : 'Gegen Team-Karte tauschen') + '</button>') + '<button data-bar="bank">' + ClArt.ball('msgIco') + ' Zurück zum Pokéball</button>' + clRausBtn(r, -1 - j);
  if (!clFightOn) {
    if (r.trainer === 'duo' && r.team.length > 1) h += '<div class="clBtns">' + [[0, 'Larry'], [1, 'Jarry']].filter(([p]) => p !== j).map(([p, n]) => '<button data-slot="' + j + ':' + p + '">Auf Platz ' + (p + 1) + ' (' + n + ')</button>').join('') + '</div>';
    for (const [t, n] of Object.entries(r.bag || {})) if (n > 0 && c.type === t && CL.stoneTargets(r, j, P).length) h += '<button class="pri" data-stone="' + t + ':' + j + '">' + ClArt.stone(t, 'msgIco') + ' ' + esc(CL.STONES[t]) + ' einsetzen</button>';
    if ((r.bank || []).length < CL.maxBank(r) && r.team.length > 1) h += '<button data-tobank="' + j + '">' + ClArt.ball('msgIco') + ' In den Pokéball legen</button>';
    h += clRausBtn(r, j);
  }
  return h;
}
const clOfMoves = f => f.moves.map(mv => '<div class="ofMv"><p><i style="background:' + Battle.COL[mv.k] + '"></i><b>' + esc(mv.def.n) + '</b><span>' + mv.cd.toFixed(1).replace('.', ',') + ' s Abklingzeit</span></p><p class="muted">' + Battle.describe(mv.def).map(eff).join(' · ') + '</p></div>').join(''); // Attacken mit Abklingzeit und Wirkung
const clOfferF = (s, r, o) => { const v = CL.previewPick(r, o, clPoolMap(s)); return clFighter(s, v.m, v.slot); }; // Werte einer angebotenen Karte, so wie sie ins Team käme
// Angebotene Karte ansehen: Werte und Attacken so, wie sie ins Team käme. Oben zwischen den drei Karten wechseln, unten nehmen
function clShOffer(s, r, P, j) {
  const L = r.event?.leg ? [r.event.leg] : r.offer, o = L[j], v = CL.previewPick(r, o, P), m = v.m, c = CL.mitRar(P[m.id], m), f = clFighter(s, m, v.slot); if (!c || !f) return '<p class="muted">Kartenwerte werden geladen …</p>';
  const all = r.start?.all, evo = v.evo, note = CL.trainerNote(r, Battle.mitTafel(c, m.item), v.slot), nimm = v.tausch ? 'Upgrade' : evo ? 'Entwickeln' : v.up ? 'Level-Up' : r.start || r.team.length < CL.MAX_TEAM ? 'Ins Team' : 'Nehmen';
  return '<div class="ofTabs">' + L.map((x, i) => '<button data-offer="' + i + '" class="' + (i === j ? 'on' : '') + '" aria-pressed="' + (i === j) + '" aria-label="' + esc(P[x.id]?.name || 'Karte') + '">' + clImg(P[x.id], x.shiny, true) + '</button>').join('') + '</div>' +
    '<div class="shCard"><div class="big">' + clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, true, m.animatic) + '</div><div>' +
    '<h3 class="shName">' + esc(c.name) + '</h3><p class="shSub">Level ' + (evo ? evo.level !== m.level ? evo.level + ' → ' : '' : v.up && !v.tausch ? (m.level - 1) + ' → ' : '') + m.level + (m.shiny ? ' · ✨ schillernd' : Battle.isShinyRar(c) ? ' · ✨ im Kampf schillernd' : '') + (c.stars ? ' · ' + '★'.repeat(c.stars) : '') + '</p>' +
    (m.animatic ? '<p class="shAni">' + clAniTxt('sm') + '<br><span class="muted">30 % kürzere Abklingzeit. Jeder besiegte Gegner zählt doppelt.</span></p>' : '') +
    clChips(f) + (evo ? '<span class="evoChip">Entwicklung von ' + esc(P[evo.id].name) + '</span>' : v.stufe ? '<span class="evoChip lv">' + esc(P[o.id].name) + ' gibt ein Level</span>' : '') +
    clWerte(f, c) + '</div></div>' +
    (v.up ? '' : clItemNames(m)) + clHalbTxt(c) + (note ? '<p class="trNote"><b>' + esc(note) + '</b></p>' : '') + '<h4>' + (f.moves.length > 1 ? 'Attacken' : 'Attacke') + '</h4>' + clOfMoves(f) +
    '<div class="clBtns"><button data-shx="1">Zurück</button>' + (all ? '' : '<button class="pri" data-take="' + j + '">' + nimm + '</button>') + '</div>';
}
// Vor Arena-, Rivalen- und Rocket-Kämpfen: Team und Pokéball durchblättern, Werte und Attacken ansehen, Kämpfer wählen
// Oben umschalten: Team des Gegners oder das eigene
const clDuSeg = (r, own) => '<div class="duSeg">' + [[0, r.geist ? r.geist.name : r.rocket ? 'Team Rocket' : r.rival ? CL.rivalOf(r.rival.tr).n : r.beg ? 'Mogelbäume' : CL.gymOf(r.gym).name], [1, 'Dein Team']].map(([o, n]) => '<button data-duside="' + o + '" class="' + (own === !!o ? 'on' : '') + '" aria-pressed="' + (own === !!o) + '">' + esc(n) + '</button>').join('') + '</div>';
// Pokémon des Gegners: erst alle als Karten, nach Tipp Werte und Attacken wie im Kampf
function clShFoe(r, P, j) {
  const g = !r.geist && !r.rival && !r.rocket && r.gym && CL.gymOf(r.gym), gt = g ? g.fx : r.geist ? (t => t?.dg || t?.d)(CL.TRAINERS[r.geist.tr]) : CL.eliteOf(r)?.d, gfx = gt ? '<p class="trNote"><b>Fähigkeit:</b> ' + eff(gt).replace(/(\d) %/g, '$1\u00a0%') + '</p>' : ''; // Fähigkeit des Arenaleiters oder Elite-Rivalen
  const T = clFoeTeam(r), F = clFoeMk(r, P, T); if (!T.length || F.length < T.length) return '<p class="muted">Kartenwerte werden geladen …</p>';
  if (j == null) return '<div class="evTeam duFoes" style="--n:' + (T.length > 4 ? 3 : 2) + '">' + T.map((e, i) => '<button data-duel="' + i + '">' + clEvTile(e, P[e.id]) + '</button>').join('') + '</div>' + gfx + '<div class="clBtns"><button data-shx="1">Zurück</button></div>';
  const e = T[j], c = P[e.id], f = Battle.makeFighter(F[j]), tr = r.geist ? r.geist.tr : r.rival?.tr, note = tr && CL.trainerNote({ trainer: tr, team: [], boosts: [] }, Battle.mitTafel(c, e.item), j),
    it = (k, x) => k && CL.ITEMS[k] ? '<div class="itemLine">' + ClArt.itemIcon(k) + '<span><b>' + esc(CL.ITEMS[k].n) + '</b>' + x + '<br><span class="muted">' + clItD(k, f) + '</span></span></div>' : '';
  return '<div class="ofTabs many">' + T.map((x, i) => '<button data-duel="' + i + '" class="' + (i === j ? 'on' : '') + '" aria-pressed="' + (i === j) + '" aria-label="' + esc(P[x.id].name) + '">' + clImg(P[x.id], x.shiny, true) + '</button>').join('') + '</div>' +
    '<div class="shCard"><div class="big">' + clImg({ ...c, img: Bilder.gross(c.img) }, e.shiny, true, e.animatic) + '</div><div><h3 class="shName">' + esc(c.name) + '</h3><p class="shSub">Level ' + e.level + (e.shiny ? ' · ✨ schillernd' : Battle.isShinyRar(c) ? ' · ✨ im Kampf schillernd' : '') + (c.stars ? ' · ' + '★'.repeat(c.stars) : '') + '</p>' + (e.animatic ? '<p class="shAni">' + clAniTxt('sm') + '</p>' : '') +
    clChips(f) +
    clWerte(f, c) + '</div></div>' + [e.berry, e.berry2].map(k => it(k, ' <span class="muted">(einmalig)</span>')).join('') + it(e.item, '') + clZwei(f) + (note ? '<p class="trNote"><b>' + esc(note) + '</b></p>' : '') + clSkFoe(f) + '<h4>' + (f.moves.length > 1 ? 'Attacken' : 'Attacke') + '</h4>' + clOfMoves(f) + '<h4>Kampfstil</h4>' + clStilLine(clStil(e.style)) +
    '<div class="clBtns"><button data-duside="0">Alle Pokémon</button></div>';
}
// Gegner im laufenden Kampf (im Ring angetippt)
const clFoeLive = id => clFightOn && !arena?.opts.idle ? [...(arena?.sim?.slots || []), ...(arena?.sim?.ko || [])].find(f => f && f.team !== 'p' && f.id === id) : null;
const clEliteTxt = (lv, mehr) => '<p class="muted" style="text-wrap:balance">' + ['1 Gegner', 'Level ' + lv, '4-fache KP', '2 Attacken', '−10 % Abklingzeit', 'kein Rückstoß', 'Effekte 75 % kürzer', ...(mehr || [])].map(x => Effekte.mark(x.replace(/ /g, '\u00a0'))).join('\u00a0· ') + '</p>';
const LATI_COL = { latias: '#ff5a6a', latios: '#4a8dff' };
const TRIO_COL = { raikou: '#ffd21f', entei: '#ff7a3a', suicune: '#58b8f4' };
function clShFoeLive(P, f) {
  const c = P[f.cid] || f, it = f.item && CL.ITEMS[f.item];
  return '<div class="shCard"><div class="big">' + clImg({ ...c, img: Bilder.gross(c.img) }, f.shiny, true, f.animatic) + '</div><div><h3 class="shName">' + esc(c.name) + '</h3><p class="shSub">' + (f.wild ? 'Wild und legendär' : f.elite ? 'Elite-Gegner' : 'Gegner') + ' · Level ' + f.level + (f.shiny ? ' · ✨ schillernd' : '') + (c.stars ? ' · ' + '★'.repeat(c.stars) : '') + '</p>' + (f.animatic ? '<p class="shAni">' + clAniTxt('sm') + '</p>' : '') +
    clChips(f) +
    clWerte(f, c, f.hp) + '</div></div>' +
    [f.berry, f.berry2].filter(k => CL.ITEMS[k]).map(k => '<div class="itemLine">' + ClArt.itemIcon(k) + '<span><b>' + esc(CL.ITEMS[k].n) + '</b> <span class="muted">(einmalig)</span><br><span class="muted">' + eff(CL.ITEMS[k].d) + '</span></span></div>').join('') +
    (it ? '<div class="itemLine">' + ClArt.itemIcon(f.item) + '<span><b>' + esc(it.n) + '</b><br><span class="muted">' + clItD(f.item, f) + '</span></span></div>' : '') + clZwei(f) + clSkFoe(f) +
    '<h4 class="foeH">' + (f.moves.length > 1 ? 'Attacken' : 'Attacke') + '</h4>' + clOfMoves(f) + '<h4>Kampfstil</h4>' + clStilLine(clStil(f.style));
}
const clDuelCards = r => [...r.team, ...(r.bank || [])];
function clShDuel(s, r, P, j) {
  const L = clDuelCards(r), m = L[j], c = CL.mitRar(P[m.id], m), bank = j >= r.team.length, f = clFighter(s, m), pk = CL.duel(r).pick || [], on = pk.includes(m.id), full = pk.length >= CL.gymNeed(r); if (!c || !f) return '<p class="muted">Kartenwerte werden geladen …</p>';
  const note = CL.trainerNote(r, Battle.mitTafel(c, m.item), bank ? -1 : j);
  return '<div class="ofTabs many">' + L.map((x, i) => '<button data-duel="' + i + '" class="' + (i === j ? 'on' : '') + (pk.includes(x.id) ? ' pk' : '') + '" aria-pressed="' + (i === j) + '" aria-label="' + esc(P[x.id]?.name || 'Karte') + '">' + clImg(CL.mitRar(P[x.id], x), x.shiny, true) + '</button>').join('') + '</div>' +
    '<div class="shCard"><div class="big">' + clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, true, m.animatic) + '</div><div>' +
    '<h3 class="shName">' + esc(c.name) + '</h3><p class="shSub">' + (bank ? ClArt.ball('msgIco') + ' im Pokéball · ' : '') + 'Level ' + m.level + (m.shiny ? ' · ✨ schillernd' : Battle.isShinyRar(c) ? ' · ✨ im Kampf schillernd' : '') + (c.stars ? ' · ' + '★'.repeat(c.stars) : '') + '</p>' + (m.animatic ? '<p class="shAni">' + clAniTxt('sm') + '</p>' : '') +
    clChips(f) +
    clWerte(f, c, null, clJiWert(m)) + '</div></div>' + clJiOffen(m) + clAnNoch(m) + clItemLine(r, 'berry', m.berry, f) + clItemLine(r, 'berry2', m.berry2, f) + clItemLine(r, 'item', m.item, f) + clZwei(f) +
    (note ? '<p class="trNote"><b>' + esc(note) + '</b></p>' : '') + '<h4>' + (f.moves.length > 1 ? 'Attacken' : 'Attacke') + '</h4>' + clOfMoves(f) + clStilWahl(m, bank ? r.team.length - 1 - j : j) +
    '<div class="clBtns"><button data-shx="1">Zurück</button><button class="pri" data-duelpick="' + esc(m.id) + '"' + (!on && full ? ' disabled' : '') + '>' + (on ? 'Abwählen' : full ? 'Auswahl voll' : 'Auswählen') + '</button></div>';
}
function clShMenu(s, r) {
  const best = Math.max(s.clBest || 0, r?.best || 0);
  let h = '<h3>Cardlocke</h3>';
  if (r) h += '<dl class="shStats"><dt>Region</dt><dd>' + clRegion(r) + '</dd><dt>Stufe</dt><dd>' + r.stage + '</dd><dt>Modus</dt><dd>' + clModeName(r) + '</dd>' + (r.name ? '<dt>Name</dt><dd>' + esc(r.name) + '</dd>' : '') + (CL.trainerOf(r) ? '<dt>Trainer</dt><dd>' + esc(CL.trainerOf(r).n) + '</dd>' : '') + (r.mode !== 'nuzlocke' ? '<dt>Niederlagen übrig</dt><dd>' + Math.max(0, CL.maxLosses(r) - r.losses) + '</dd>' : '') +
    '<dt>Siege</dt><dd>' + (r.wins || 0) + '</dd><dt>Rekord</dt><dd>Stufe ' + best + '</dd>' + (r.rerolls > 0 ? '<dt>Neu ziehen</dt><dd>' + r.rerolls + '×</dd>' : '') + '</dl>' +
    (CL.badgesOf(r).length ? '<p class="bdgR">Arenaorden: ' + CL.badgesOf(r).map(k => badgeBtn(k)).join('') + '</p>' : '') +
    (r.zerr ? '<p>🌀 In der Zerrwelt bis zum nächsten Sieg: ' + esc(clPoolMap(s)[r.zerr.m.id]?.name || '') + '</p>' : '') +
    (r.daycare?.length ? '<p>🏡 In der Pension: ' + r.daycare.map(d => esc(clPoolMap(s)[d.m.id]?.name || '')).join(', ') + '</p>' : '');
  else h += '<p class="muted" style="text-align:center">Rekord: Stufe ' + best + '</p>';
  if (r) h += clArenaInfo(Battle.ARENAS[CL.kampfArena(r)] || Battle.ARENAS.classic) + (CL.stadion(r) ? '' : clWxLine(CL.curWx(r))); // was in der aktuellen Arena passiert
  if (clLoadInfo) h += '<p class="muted">' + esc(clLoadInfo) + '</p>';
  if (CL.regionVon(r) > 1) h += '<button data-resi="1">Resistenzen</button>';
  h += '<button data-log="1">Kampflog</button>';
  if (clFsOk()) h += '<button data-fs="1">' + (clFsEl() ? 'Vollbild beenden' : 'Vollbild') + '</button>';
  h += '<button data-exit="1">' + 'Cardlocke verlassen' + '</button>';
  if (r && !clFightOn) h += '<button id="clReset" class="danger">Fortschritt löschen</button>';
  return h;
}

// Vollbild (Android-Browser; auf dem iPhone ist die als App installierte Seite ohnehin randlos)
const clFsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const clFsOk = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function clFs(on) {
  try {
    const de = document.documentElement;
    if (on && !clFsEl()) (de.requestFullscreen || de.webkitRequestFullscreen)?.call(de, { navigationUI: 'hide' })?.catch?.(() => { });
    else if (!on && clFsEl()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => { });
  } catch (e) { }
}

// Anordnung: Arena so groß wie möglich (3:4); Hochformat zwischen Lineal und Leiste, Querformat in der Mitte
const clArenaId = () => cur?.cardlocke ? CL.kampfArena(cur.cardlocke) : 'classic'; // gegen die Top 4: ihr Stadion
function clArenaBox() { // oberster und unterster Punkt, den Karten in der Arena erreichen (relativ zum Bildausschnitt)
  const A = Battle.ARENAS[clFightOn && arena ? arena.sim.arenaId : clArenaId()] || Battle.ARENAS.classic, V = A.view || { x: 0, y: 0, w: 216, h: 288 }, F = A.feet;
  const ys = F.e ? [F.e[1] - F.e[3], F.e[1] + F.e[3]] : F.p.map(q => q[1]);
  return { y0: Math.min(...ys) - 36 - V.y, y1: Math.max(...ys) + 5 - V.y, vw: V.w }; // 36: Kartenhöhe samt Lebensbalken
}
let clTopAus = false; try { clTopAus = localStorage.getItem(KEY + '.topAus') === '1'; } catch (e) { } // Auge oben links: obere Anzeigen ausgeblendet
function clEyeTap() {
  clTopAus = !clTopAus; try { localStorage.setItem(KEY + '.topAus', clTopAus ? '1' : '0'); } catch (e) { }
  if (clTopAus && ['menu', 'log', 'dmg', 'trainer', 'auf', 'stern'].includes(clSheet?.k)) clSheetClose(); // ihr Knopf ist jetzt weg
  clLayout(); if (!clFightOn) clIdle();
}
let clAnsY = 0; // Unterkante der oberen Anzeigen in Breiten der Arena: darunter stehen die Ansagen im Kampf
function clLayout() {
  const X = $('clx'); if (!clOn()) return;
  const W = X.clientWidth, H = X.clientHeight, wide = W > H * 1.05;
  const champ = !!cur?.cardlocke?.gym?.champ; X.classList.toggle('champ', champ); X.classList.toggle('wide', wide); X.classList.toggle('low', H < 560);
  X.classList.toggle('topAus', clTopAus); $('clEye').setAttribute('aria-label', clTopAus ? 'Obere Anzeigen einblenden' : 'Obere Anzeigen ausblenden');
  const eye = $('clEye').getBoundingClientRect(); // ausgeblendet: Platz erst ab unter dem Auge gerechnet
  let st;
  if (!wide) {
    const comp = $('clCompass').getBoundingClientRect(), bot = $('clBot').getBoundingClientRect(), dmg = $('clDmgP').getBoundingClientRect();
    const y0 = comp.bottom + 8, y1 = bot.top - 10;
    let w = Math.min(W, Math.max(120, y1 - y0) * 0.75);
    // Das begehbare Feld (samt Karten am Rand) muss zwischen Schaden/Trainerkarte und Leiste passen: sonst rauszoomen und nach unten rücken
    const b = clArenaBox(), pT = clTopAus ? eye.bottom + 3 : Math.max(...['clDmgP', 'clDmgE', 'clTrainer'].map(i => $(i).getBoundingClientRect().bottom)) + 3, luft = clTopAus ? 0 : 12; // luft: so viel Arena bleibt über dem Feld immer zu sehen
    w = Math.max(w * 0.6, Math.min(w, (bot.top - 3 - pT - luft) / (b.y1 - b.y0) * b.vw));
    const h = w / 0.75, z = w / b.vw, t = Math.max(Math.min(Math.max(y1 - h + 14, pT + luft * 2.5 - b.y0 * z), bot.top - 3 - b.y1 * z), y1 - h, pT - b.y0 * z); // etwas tiefer als mittig, damit oben mehr frei ist, das Feld aber nie unter die Leiste
    st = { l: (W - w) / 2, t, w, h };
    X.style.setProperty('--fT', Math.round((clTopAus ? eye : dmg).bottom + 18) + 'px'); X.style.setProperty('--fB', Math.round(H - bot.top + 18) + 'px');
    clGeo = { wide: false };
  } else {
    const top = $('clTop').getBoundingClientRect().top, bot = $('clBot').getBoundingClientRect().bottom, h = bot - top + 8,  w = h * 0.75;
    st = { l: (W - w) / 2, t: top - 4, w, h };
    const side = Math.max(150, st.l - 40);
    X.style.setProperty('--sideW', Math.round(side) + 'px'); X.style.setProperty('--stW', Math.round(w) + 'px'); X.style.setProperty('--stL', Math.round(st.l) + 'px');
    const comp = $('clCompass').getBoundingClientRect();
    X.style.setProperty('--fT', Math.round(comp.bottom + 18) + 'px'); X.style.setProperty('--fB', Math.round(H - bot + 6) + 'px');
    const dmg = $('clDmgP').getBoundingClientRect(), party = $('clParty').getBoundingClientRect(), map = $('clTrainer').getBoundingClientRect(), bar = $('clBar').getBoundingClientRect();
    const low = H < 560; // wenig Höhe (Handy quer): Info-Fenster über Schaden bzw. Trainerkarte legen
    clGeo = { wide: true, L: { x: eye.left, w: side, t: low ? dmg.top : (clTopAus ? eye : dmg).bottom + 18, b: H - party.top + 22 }, R: { x: W - map.right, w: side, t: low ? map.top : clTopAus ? eye.bottom + 18 : map.bottom + 24, b: H - bar.top + 22 } };
  }
  { const L = st.l, R = st.l + st.w, u = clTopAus ? [] : ['clCompass', 'clDmgP', 'clDmgE', 'clTrainer', 'clAuf', 'clAuf2', 'clAuf3', 'clSt', 'clIcog', 'clFot'].map(i => $(i).getBoundingClientRect()).filter(q => q.height && q.right > L + 2 && q.left < R - 2).map(q => q.bottom).concat($('clCompass').getBoundingClientRect().bottom + (champ && wide ? 0 : 23)); /* 23: Platz für die Kampfzeit unter dem Lineal. Im Champion-Stadion steht sie quer links neben der Anzeigetafel */ clAnsY = Math.max(0, (Math.max(st.t, ...u) + 3 - st.t) / st.w); }
  $('clStage').classList.toggle('inset', st.w < W - 4);
  Object.assign($('clStage').style, { left: st.l + 'px', top: st.t + 'px', width: st.w + 'px', height: st.h + 'px' });
  if (arena?.sim.arenaId === clArenaId()) clBackdrop();
  clSheetPlace(); clSheetFit(); clPopFit();
}
let clLayoutTO = 0;
function clLayoutSoon() { clearTimeout(clLayoutTO); clLayoutTO = setTimeout(() => { if (!clOn()) return; clLayout(); if (!clFightOn) clIdle(); }, 120); }
addEventListener('resize', clLayoutSoon);
if (window.ResizeObserver) { const ro = new ResizeObserver(clLayoutSoon); ro.observe($('clBot')); ro.observe($('clCompass')); } // Leiste und Porträts sind beim Öffnen noch leer: sobald sie stehen, die Arena darüber einpassen
document.fonts?.ready?.then(() => clLayoutSoon()); // Schrift geladen: Höhen können sich minimal ändern
document.addEventListener('fullscreenchange', () => { clLayoutSoon(); if (clSheet?.k === 'menu') clSheetDraw(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && clOn() && clSheet) clSheetClose(); });

// Eigene Karten als Kämpfer (für Leerlauf und Kampf gleich)
const clIsMew = c => /^mew$/i.test(Recog.speciesName(String(c.en || c.name || '')).trim());
const clMk = (P, id, i, extra) => { const c = P[id]; return c ? { ...c, id: extra.team + i + ':' + id, cid: id, owner: '', mew: clIsMew(c), pick: clAtkPick(cur?.cardlocke, id), ...extra } : null; };
// Gegner als Kämpfer. Rivale und Arenaleiter: Ihre Fähigkeit gilt für ihr Team
const clFoeMk = (r, P, list) => { const tr = CL.foeTrainer(r), t = tr && { trainer: tr, team: list }; return list.map((e, i) => { const md = t ? CL.trainerMods(t, Battle.mitTafel(P[e.id], e.item), i) : {}; return clMk(P, e.id, i, { ...md, ...CL.regionMods(r, P[e.id]), team: 'e', level: e.level, shiny: !!e.shiny, animatic: !!e.animatic, moves: e.moves || null, style: e.style, elite: !!e.elite, hpMul: (e.hpMul || 1) * (md.hpMul || 1), dmgMul: (e.dmgMul || 1) * (md.dmgMul || 1), item: e.item || null, berry: e.berry || null, ...(r.geist ? CL.geistExtra(e) : {}) }); }).filter(Boolean); };
// Team von Arenaleiter, Rivale oder Team Rocket, so wie es gleich antritt
function clFoeTeam(r) {
  if (r.geist || r.rival || r.rocket || r.beg) return (r.geist || r.rival || r.rocket || r.beg).team;
  if (!r.gym.team && clRanked.length) { CL.gymTeam(r, clRanked, Math.random); save(); }
  return r.gym.team || [];
}
function clOwnCards(r, P, list) { // list: Kämpfer (Arenakampf), sonst das Team
  const poisonAdd = CL.poisonBoost(r), pika = CL.hasBoost(r, 'pika'), tn = CL.tonics(r), walkUp = CL.walkBoost(r), cdTeam = CL.rainbow(r, P);
  return (list || r.team).map((m, i) => clMk(P, m.id, i, { ...clTrMods(r, P[m.id], m), ...CL.rarV(m), team: 'p', level: m.level, shiny: m.shiny, animatic: !!m.animatic, moves: m.moves, item: m.item, berry: m.berry, berry2: m.berry2, hpUp: m.hpUp, dmgUp: m.dmgUp, style: m.style, wid: m.wid, ward: m.ward, ...CL.skillsFor(r, Battle.mitTafel(P[m.id], m.item), P), poisonAdd, potion: tn.potion, potAuf: tn.potAuf, cures: tn.cures, walkUp, cdTeam, pika: pika && clIsPika(P[m.id]) })).filter(Boolean);
}
// Leerlauf: Team steht in der aktuellen Arena, Fackeln und Wasser bewegen sich; neue Karten springen in den Ring
const clBegStand = () => cur?.cardlocke?.beg || null; // laufende Begegnung, die Arena malt danach (Beerenhain: welche Beeren noch hängen)
let clVor = ''; // Arena, deren Hintergrund gerade gemalt wird; mit „!“ = fertig oder geht nicht
function clIdle() {
  if (clReist || clFightOn || !cur || !clOn() || Safari.an && Safari.modus !== 'tor') return; // Safari-Zone: darunter steht die Arena still
  const r = cur.cardlocke, P = clPoolMap(cur), id = clArenaId(), st = r && CL.fremd(r), weg = r?.beg?.art === 'weg' ? r.beg : null, wahl = weg && (weg.pick.length ? weg.pick.map(q => [...r.team, ...(r.bank || [])].find(m => m.id === q)).filter(Boolean) : r.team.slice(0, weg.n)), own = r ? clOwnCards(r, P, wahl) : [], geg = weg ? clFoeMk(r, P, weg.team) : []; // zugewachsener Weg: Die Mogelbäume stehen schon vor dem Kampf quer, unten die gewählten Kämpfer
  const neu = r && !st && (r.arenaUp?.id !== id), off = r && !st ? CL.arenaOff(r) : []; if (neu) save(); // Elemente der Arena, für den ganzen Aufenthalt
  const plt = CL.platteDa(r), wx = r && !st ? CL.curWx(r) : null, key = id + (st ? CL.stadionDeko(r) : '') + '|' + off.join() + '|' + (wx || '') + '|' + (id === 'turm' && r?.turm ? JSON.stringify(r.turm) : '') + '|' + (plt ? plt.art + plt.m : '') + '|' + own.map(f => f.id + ':' + f.level + (f.shiny ? 's' : '') + (f.animatic ? 'a' : '') + (f.item || '')).join(',') + '|' + geg.map(f => f.cid).join() + '|' + Math.round($('clCanvas').clientWidth);
  if (key === clIdleKey && arena?.opts.idle && arena.running) return;
  if (!ArenaArt.da(id) && clVor !== id + '!') { if (clVor !== id) { clVor = id; ArenaArt.vor(id).then(() => { if (clVor !== id) return; clVor = id + '!'; clIdle(); }); } return; } // neue Arena erst im Hintergrund malen, das Spiel läuft solange weiter
  clVor = '';
  const prev = new Set(arena?.opts.idle && arena.sim.arenaId === id ? arena.sim.slots.filter(Boolean).map(f => f.cid) : []);
  if (arena) arena.stop();
  clLayout();
  const sim = new Battle.Sim([...own, ...geg], Math.random, { teams: true, arena: id, off, wx, wxQuiet: true, turm: r?.turm, deko: st ? CL.stadionDeko(r) : 0 }); // anhaltendes Wetter ist auch zwischen den Kämpfen zu sehen
  for (const f of sim.slots) if (f && prev.has(f.cid)) f.noDrop = true;
  arena = new Battle.Arena($('clCanvas'), sim, { idle: true, rand: true, onFrame: clFrame, ansY: () => clAnsY, tafel: clTafel(r), beg: clBegStand, platte: plt });
  arena.start(); clIdleKey = key; clBackdrop();
}
// Hintergrund des ganzen Bildschirms: Die Arena läuft über ihren Rand hinaus weiter (gespiegelt, deckungsgleich am Rand) und wird nach außen
// allmählich unscharf und dunkler. So hat keine Map eine sichtbare Kante. Wird nur bei neuer Arena oder neuer Anordnung gemalt. Wackelt das Kampfbild, schiebt clRuck das fertige Bild nur mit; dafür steht es ringsum etwas über den Bildschirm hinaus.
let clRand = null; // Maße der Fortsetzung: ue Überstand, l/t Ecke der Arena, k Bildpunkte je Einheit; für schwankende Arenen auch ur, das ruhige Bild
function clBackdrop() {
  const a = arena, cv = $('clBack'), X = $('clx'), k = X.clientWidth, s = $('clStage').style, w = parseFloat(s.width), h = parseFloat(s.height), ue = Math.ceil(5 * w / (a?.view.w || 216)) + 2, W = k && k + 2 * ue, H = X.clientHeight + 2 * ue, L = parseFloat(s.left) + ue, T = parseFloat(s.top) + ue; if (!a?.bg || !W || !(w > 0)) return;
  const id = [a.sim.arenaId, W, H, L, T, w].join('|'); if (cv.dataset.id === id) return; cv.dataset.id = id; cv.style.setProperty('--ue', ue + 'px'); const rand = ArenaHD.kit.RAND?.[a.sim.arenaId], bild = rand ? rand(a) : a.bg; // Himmelsbrücke: die Brücke liegt nicht im Hintergrundbild
  const q = Math.min(1.5, window.devicePixelRatio || 1), neu = (b, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(b)), height: Math.max(1, Math.ceil(h)) }), glatt = c => { c = c.getContext('2d'); c.imageSmoothingQuality = 'high'; return c; };
  const B = cv.width = Math.round(W * q), Z = cv.height = Math.round(H * q), g = glatt(cv), l = L * q, t = T * q, bw = w * q, bh = h * q;
  for (let i = Math.floor(-l / bw); l + i * bw < B; i++) for (let j = Math.floor(-t / bh); t + j * bh < Z; j++) { // Kacheln, jede zweite gespiegelt
    const x0 = Math.round(l + i * bw), x1 = Math.round(l + (i + 1) * bw), y0 = Math.round(t + j * bh), y1 = Math.round(t + (j + 1) * bh), fx = i % 2, fy = j % 2;
    g.setTransform(fx ? -1 : 1, 0, 0, fy ? -1 : 1, fx ? x1 : x0, fy ? y1 : y0); g.drawImage(fy && bild.spiegel || bild, 0, 0, x1 - x0, y1 - y0); // spiegel: Fassung ohne das, was auf dem Kopf stehend auffiele
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Schicht außerhalb der Arena: am Rand unsichtbar, nach d Bildpunkten voll da
  const aussen = (c, d) => {
    const m = neu(B / 4, Z / 4), k = m.getContext('2d'), lauf = (x0, y0, x1, y1, n) => { const v = k.createLinearGradient(x0, y0, x1, y1), e = d / n; for (let i = 0; i <= 8; i++) { const p = i / 8, o = p * p * (3 - 2 * p); v.addColorStop(p * e, `rgba(0,0,0,${o})`); v.addColorStop(1 - p * e, `rgba(0,0,0,${o})`); } k.fillStyle = v; k.fillRect(0, 0, B, Z); };
    k.scale(m.width / B, m.height / Z); lauf(l - d, 0, l + bw + d, 0, bw + 2 * d); k.globalCompositeOperation = 'destination-in'; lauf(0, t - d, 0, t + bh + d, bh + 2 * d);
    const o = c.getContext('2d'); o.globalCompositeOperation = 'destination-out'; o.drawImage(m, 0, 0, B, Z); g.drawImage(c, 0, 0);
  };
  const P = [cv]; for (let i = 1; i < 6; i++) { const v = P[i - 1], c = neu(v.width / 2, v.height / 2); glatt(c).drawImage(v, 0, 0, c.width, c.height); P.push(c); } // stufenweise verkleinern und wieder vergrößern = weiche Unschärfe
  const unscharf = n => { let v = P[n]; for (let i = n - 1; i >= 0; i--) { const c = neu(P[i].width, P[i].height); glatt(c).drawImage(v, 0, 0, c.width, c.height); v = c; } return v; };
  [[2, 14], [3, 34], [5, 80]].map(([n, d]) => [unscharf(n), d]).forEach(([c, d]) => aussen(c, d * q));
  const dk = neu(B, Z), o = dk.getContext('2d'); o.fillStyle = 'rgba(11,9,8,.5)'; o.fillRect(0, 0, B, Z); aussen(dk, 150 * q);
  clRand = { l: L, t: T, k: w / a.view.w, q, w, ur: null, an: false }; if (ArenaHD.kit.BAND?.[a.sim.arenaId]) { clRand.ur = neu(B, Z); clRand.ur.getContext('2d').drawImage(cv, 0, 0); }
}
// Die Fortsetzung wackelt mit: dieselbe Verschiebung und derselbe Kamera-Ruck wie im Kampfbild (Arena.draw), im selben Bild. Nur transform, kein Neumalen
function clRuck() {
  const a = arena, R = a.ruck, G = clRand, s = $('clBack').style; if (!G) return;
  const v = R ? `scale(${R.z}) translate(${R.x * G.k}px,${R.y * G.k}px)` : ''; if (v !== (G.v || '')) { if (v) s.transformOrigin = `${G.l + (R.zx - a.view.x) * G.k}px ${G.t + (R.zy - a.view.y) * G.k}px`; s.transform = G.v = v; }
  if (G.ur) clRandWelle(a, G);
}
// Himmelsbrücke: Schwankt die Brücke, schwankt auch ihre Fortsetzung links und rechts. Schmale Streifen des ruhigen Bildes rutschen auf und ab, Himmel darüber und Wolken darunter dehnen sich mit
function clRandWelle(a, G) {
  const V = a.view, K = ArenaHD.kit, id = a.sim.arenaId, wk = K.WANK[id], bd = K.BAND[id]; if (!bd) return;
  const cv = $('clBack'), g = cv.getContext('2d'), m = G.k * G.q, l = G.l * G.q, bw = G.w * G.q, st = Math.max(2, Math.round(4 * m)), D = []; let an = false;
  for (let x = 0; x < cv.width; x += st) { const u = (x + st / 2 - l) / bw; if (u > 0.09 && u < 0.91) continue; /* hier deckt das Kampfbild alles zu */ const f = Math.abs(u % 2), d = Math.round(wk(a, V.x + (f > 1 ? 2 - f : f) * V.w, a.sim.t) * m); if (d) an = true; D.push([x, d]); }
  if (!an && !G.an) return; G.an = an;
  const [A, B, C, E] = bd.map(y => Math.round((G.t + (y - V.y) * G.k) * G.q)), teil = (x, y0, y1, z0, z1) => g.drawImage(G.ur, x, y0, st, y1 - y0, x, z0, st, z1 - z0);
  for (const [x, d] of D) { teil(x, A, B, A, B + d); teil(x, B, C, B + d, C + d); teil(x, C, E, C + d, E); }
}
// Lichtblitz, Verdunkelung und das Wetter Dunkelheit der Arena liegen auch auf ihrer Fortsetzung (gleiche Werte wie in Arena.draw), sonst zeichnet sich der Rand ab. Nur Deckkraft, kein Neumalen
function clTon() {
  const a = arena, t = a.sim.t, w = a.sim.env?.wx, fin = a.sim.env?.fin, n = w?.k === 'dark' ? 0.74 * Math.max(0, Math.min(1, (t - w.t0) / 0.8, (w.until - t) / 0.8)) : fin?.k === 'melanie' ? 0.66 * Math.max(0, Math.min(1, (t - fin.t0) / 1)) : 0, z = t < a.darkUntil ? Math.min(a.focus && t < a.focus.t1 + 0.2 ? 0.7 : 0.55, (a.darkUntil - t) * 1.5) : 0, d = 1 - (1 - n) * (1 - z), h = t < a.flashUntil ? 0.35 : 0, D = $('clDunkel'), F = $('clBlitz');
  if (h && F.dataset.c !== a.flashCol) F.style.backgroundColor = F.dataset.c = a.flashCol || '#fffbe0';
  for (const [el, v] of [[D, d.toFixed(2)], [F, h.toFixed(2)]]) if (el.dataset.v !== v) el.style.opacity = el.dataset.v = v;
}
function clFrame(sm) {
  if (arena) { clTon(); clRuck(); }
  if (clFightOn && !arena?.opts.idle) clPartyLive(sm);
  const now = performance.now(); if (now - clTickT < 90) return; clTickT = now;
  clTimeDraw(sm);
  const bk = clSheet?.k === 'bcard', r = cur?.cardlocke;
  if (clFightOn && (clSheet?.k === 'card' || bk)) { const m = (bk ? r?.bank : r?.team)?.[clSheet.j], f = m && clLiveOf(m, clSheet.j, bk), el = $('clShHp'); if (f && el) el.textContent = Math.max(0, Math.round(f.hp)) + ' / ' + f.maxHp; }
  if (clFightOn && clSheet?.k === 'foe') { const f = clFoeLive(clSheet.j), el = $('clShHp'); if (f && el) el.textContent = Math.max(0, Math.round(f.hp)) + ' / ' + f.maxHp; }
  if (clFightOn && !arena?.opts.idle) clDmgDraw();
  if (clFightOn && clSheet?.k === 'dmg') clDmgLiveTick();
}
// Restzeit des Kampfes unter der Stufe
function clTimeDraw(sm) {
  const el = $('clTime'), on = clFightOn && sm?.limit && !arena?.opts.idle; el.hidden = !on; if (!on) return;
  const s = Math.max(0, Math.ceil(sm.limit - Math.max(0, sm.zeit))), x = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (el.textContent !== x) el.textContent = x; el.classList.toggle('low', s <= 10);
}
function clHud() { clTimeDraw(arena?.sim); clCompass(); clParty(); clBar(); clDmgDraw(); clTrainerDraw(); clAufDraw(); clSternDraw(); clIcogDraw(); clFoDraw(); clSheetDraw(); clIdle(); }
function clBanner(text, sub, cls) {
  const b = $('clBanner'); b.innerHTML = '<div class="' + (cls || '') + '"><b>' + esc(text) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>'; clPopHold = Date.now() + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500);
  clearTimeout(clBanner.to); clBanner.to = setTimeout(() => { b.innerHTML = ''; if (clOn()) clFoDraw(); }, 2500);
}
let clHeim = false; // Cardlocke über das Tor auf der Startseite geöffnet
function clExit() {
  if (SkilltreeUI.an) SkilltreeUI.close(true); $('clx').classList.remove('sktOn'); clSafariZu();
  if (arena) arena.stop(); arena = null; clActiveFor = null; clFightOn = false; clSheet = null; clBankSwap = null; clIdleKey = ''; clPopHtml = null; clEliteOff();
  KI.ende();
  clFs(false); if (clHeim) return goHome(); renderRank(); show('rank'); // zurück dorthin, wo man herkam
}
// f: Werte wie im Kampf (clFighter, samt Seltenheit, Level und Trainer), gleich wie in der Detailansicht. Der Name steht nur im Bild (alt: Vorlesen, Bild fehlt)
// Schild unter einer angebotenen Karte: Band mit Siegel (Farben in index.html, .t-…)
const CL_TAG = { 'Level-Up': ['lvl', '<path d="M6 10.500 10 6.500l4 4M6 14l4-4 4 4"/>'], Upgrade: ['upg', '<path d="m10 4.600 1.600 3.500 3.800.4-2.800 2.600.8 3.800L10 13l-3.400 1.900.8-3.800-2.800-2.600 3.800-.4z" fill="#fff"/>'], Entwicklung: ['evo', '<path d="M7 5c0 5 6 5 6 10M13 5c0 5-6 5-6 10M7.800 7h4.400M7.800 13h4.400"/>'], Fusion: ['fus', '<circle cx="8" cy="10" r="3.200"/><circle cx="12" cy="10" r="3.200"/>'] };
const clTagHtml = t => { const x = CL_TAG[t]; return x ? '<span class="clTag t-' + x[0] + '"><span class="pl"><i></i></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 .5 18.500 5v10L10 19.500 1.500 15V5z" style="fill:var(--d);stroke:var(--r);stroke-width:1.600"/><g fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">' + x[1] + '</g></svg><em>' + t + '</em></span>' : ''; };
// Breite der Zeile in em, gemessen mit der Schrift des Geräts: danach richtet sich die Schriftgröße (.cdT), damit „Finsternis Lv 12“ auch bei vier Karten in eine Zeile passt
let clMessC = null; const clTxtEm = t => { clMessC ||= document.createElement('canvas').getContext('2d'); clMessC.font = '500 100px ' + getComputedStyle($('clPop')).fontFamily; return clMessC.measureText(t).width / 100 - t.length * .03; }; // .03: letter-spacing von .cdT
const clTypLv = (f, lv) => (TYPE_DE[f.type] || f.type) + ' Lv\u00a0' + lv;
function clCardBtn(c, f, lv, attr, tag, shiny, sub, ani, cls) { // lv: Level, mit dem die Karte ins Team käme, steht neben dem Typ (Jan, 31.12.2026)
  return '<button class="clCard ' + clRar(c) + (tag === 'Upgrade' ? ' upg' : tag === 'Entwicklung' ? ' evo' : '') + (shiny ? ' shiny' : '') + (ani ? ' ani' : '') + (cls ? ' ' + cls : '') + '" ' + attr + '>' + clTagHtml(tag) + clImg(c, shiny, false, ani).replace('alt=""', () => 'alt="' + esc(c.name) + '"') +
    '<span class="cdInfo"><span class="muted cdT">' + esc(clTypLv(f, lv)) + '</span><span class="cdW"><span>KP\u00a0<b>' + f.maxHp + '</b></span><span class="cdD" role="img" aria-label="Schaden ' + Math.round(f.dmg / Battle.DMG_SCALE) + '">' + CL_FL.dmg + '<b>' + Math.round(f.dmg / Battle.DMG_SCALE) + '</b></span></span>' + (sub ? '<span class="muted" style="font-size:11px">' + sub + '</span>' : '') + '</span></button>';
}
// Booster öffnen: jedes neue Angebot kommt einmal aus einem Boosterpack (Tüte landet, Streifen reißt ab, Karten fliegen heraus und drehen sich um)
const PACK_MS = 2100; let clPackT = 0, clPackNo = false, clPackV = .85, clPackMs = PACK_MS; // No: neu gezogen, dann ohne Tüte, aber mit Aufdecken und allen Effekten; V: ab wann (s) die Karten kommen; Ms: so lange dauert dieses Öffnen
// Legendäre (Goldrahmen, legendäre Pokémon ab gelbem Rahmen) und Animatic bleiben erst verdeckt liegen und drehen sich danach einzeln mit eigenem Auftritt um
// Lila Karten (ohne eigenen Auftritt) drehen sich nur langsamer um und leuchten dabei leicht. Goldkarten: großer Auftritt in der Mitte (Risse, Gold, Explosion, keine Drehung), Goldkarten mit Animatic behalten den Animatic-Auftritt
const PACK_SP0 = 1.8, PACK_SP = 1.45, PACK_GOLD = 3.1, PACK_LILA = 1.15, PACK_ANI = .9; // s: Beginn und Dauer je Auftritt, Goldkarten; so viel länger brauchen lila Karten; Flug der großen Animatic-Karte
const clPackLeg = c => { const t = c ? CL.rarTier(c.rarEn || c.rarity) : 0; return t >= 5 || t >= 3 && !!Orden.legendOf(c.en); }; // graue, grüne und blaue Karten nie
const clPackSp = (r, P) => { // Reihenfolge: legendäre Pokémon, Goldkarten, Animatic. t, d: Beginn und Dauer in s; sp.end: Ende von allem
  const tier = o => { const c = P[o.id]; return c ? CL.rarTier(c.rarEn || c.rarity) : 0; }, sp = r.offer.map((o, i) => ({ i, leg: clPackLeg(P[o.id]), ani: !!o.ani, gold: tier(o) >= 5 && !o.ani })).filter(x => x.leg || x.ani).sort((a, b) => a.ani - b.ani || a.gold - b.gold || a.i - b.i);
  const extra = r.offer.some((o, i) => tier(o) === 4 && !sp.some(x => x.i === i)) ? PACK_LILA : 0; let t = sp.t0 = PACK_SP0 - .85 + clPackV + extra;
  for (const x of sp) { x.t = t; t += x.d = x.gold ? PACK_GOLD : PACK_SP; }
  sp.end = sp.length ? t + .15 : PACK_MS / 1000 - .85 + clPackV + extra; sp.te = sp.end - .35; if (sp.some(x => x.ani)) sp.end += PACK_ANI; return sp; // te: ab hier geht das Dunkel weg, bei Animatic fliegt dann die große Karte nach oben
};
function clPackOpen(s, r) { // läuft das Öffnen gerade? Startet es bei einem neuen Angebot, sobald das Pop-up wirklich zu sehen ist
  const key = r.stage + ':' + (r.rerolls || 0) + ':' + r.offer.map(o => o.id).join();
  if (r.pack !== key) {
    if (clPopHold > Date.now()) return false;
    clPackV = clPackNo ? .1 : .85; const ms = clPackMs = clPackSp(r, clPoolMap(s)).end * 1000;
    r.pack = key; clPackT = matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2 ? 0 : Date.now(); clPackNo = false; save();
    if (clPackT) setTimeout(() => { const k = $('clPop').querySelector('.pk'); if (k && Date.now() - clPackT >= ms) { k.querySelectorAll('.pkP,.pkBk,.pkD,.fx').forEach(x => x.remove()); k.querySelectorAll('.pkC,.pkF').forEach(x => { x.style.animation = 'none'; }); k.className = ''; k.style.animation = 'none'; k.parentElement.classList.remove('op'); } }, ms + 40); // fertig: Tüte, Rückseiten und Effekte weg
  }
  return !!clPackT && Date.now() - clPackT < clPackMs;
}
const clPackBits = n => Array.from({ length: n }, (_, i) => '<b style="--a:' + Math.round(i * 360 / n + (i * 37 % 17) - 8) + 'deg;--d:' + (62 + i * 29 % 48) + 'px;--z:' + (7 + i * 5 % 7) + 'px;--h:' + i * 360 / n + '"></b>').join('');
// Goldkarte: Risse auf der Rückseite, Blitze um die Karte (jeder Strich doppelt: g = breiter Schein darunter)
const PACK_RISS = '<svg viewBox="0 0 100 140" preserveAspectRatio="none"><g><path pathLength="1" d="M50 70L41 58 45 47 31 36 27 21 14 12 9 0"/><path pathLength="1" d="M50 70L62 61 60 46 74 37 78 20 92 9"/><path pathLength="1" d="M50 70L38 77 34 92 19 99 13 116 0 124"/><path pathLength="1" d="M50 70L59 82 57 97 71 108 73 126 84 140"/><path pathLength="1" d="M41 58L24 60 12 52 0 55M62 61L80 65 100 57"/><path pathLength="1" d="M57 97L45 111 48 127 40 140M71 108L88 104 100 111"/></g><path pathLength="1" d="M50 70L41 58 45 47 31 36 27 21 14 12 9 0"/><path pathLength="1" d="M50 70L62 61 60 46 74 37 78 20 92 9"/><path pathLength="1" d="M50 70L38 77 34 92 19 99 13 116 0 124"/><path pathLength="1" d="M50 70L59 82 57 97 71 108 73 126 84 140"/><path pathLength="1" d="M41 58L24 60 12 52 0 55M62 61L80 65 100 57"/><path pathLength="1" d="M57 97L45 111 48 127 40 140M71 108L88 104 100 111"/></svg>',
  PACK_BLITZ = '<svg viewBox="-100 -100 200 200"><g><path d="M-30-38L-52-50-44-60-72-74-64-82-90-98"/><path d="M34-30L54-46 50-56 78-64 74-76 98-84"/><path d="M-34 32L-56 40-52 54-78 62-74 76-96 88"/><path d="M30 38L48 56 58 50 66 76 78 72 88 97"/></g><path d="M-30-38L-52-50-44-60-72-74-64-82-90-98"/><path d="M34-30L54-46 50-56 78-64 74-76 98-84"/><path d="M-34 32L-56 40-52 54-78 62-74 76-96 88"/><path d="M30 38L48 56 58 50 66 76 78 72 88 97"/></svg>';
function clPackGold(pos, x, n, h, back) { // --s0: so groß wird die Karte in der Mitte (flache Bildschirme: höchstens 1,25)
  return '<span class="pkC sp gd" style="' + pos + ';--t:' + x.t.toFixed(2) + 's;--D:' + x.d + 's;--c:#ffcf3f;--s0:' + (n > 3 ? 2.1 : n > 2 ? 1.75 : 1.3) + '"><span class="fx fxR"></span><span class="fx fxI">' + clPackBits(20) + '</span><span class="fx fxZ">' + PACK_BLITZ + '</span>' +
    '<span class="pkF">' + h + '<span class="fx fxS"></span>' + back + '<span class="fx fxC">' + PACK_RISS + '</span><span class="fx fxG"></span></span><span class="fx fxX"></span><span class="fx fxW"></span><span class="fx fxW w2"></span><span class="fx fxP">' + clPackBits(34) + '</span></span>';
}
function clPackCard(op, i, c, h, sp, n) {
  if (!op) return h;
  const x = sp.find(x => x.i === i), pos = '--i:' + i + ';--x:' + ((n - 1) / 2 - i) * 108 + '%', back = ClArt.cardBack();
  if (!x) return '<span class="pkC' + (CL.rarTier(c.rarEn || c.rarity) === 4 ? ' lila' : '') + '" style="' + pos + '">' + h + back + '</span>';
  if (x.gold) return clPackGold(pos, x, n, h, back);
  const gold = CL.rarTier(c.rarEn || c.rarity) >= 5, col = gold ? '#ffcf3f' : Battle.COL[Battle.TYPE_KEY[c.type]] || '#ffcf3f'; // Goldkarten golden, sonst in der Farbe des Typs
  return '<span class="pkC sp' + (x.leg ? ' leg' : '') + (x.ani ? ' ani' : '') + '" style="' + pos + ';--t:' + x.t.toFixed(2) + 's;--c:' + col + '"><span class="fx fxR"></span>' + (x.leg ? '<span class="fx fxB"></span>' : '') +
    '<span class="pkF">' + h + (x.leg ? '<span class="fx fxS"></span>' : '') + back + '</span><span class="fx fxW"></span>' + (x.leg && x.ani ? '<span class="fx fxW w2"></span>' : '') + '<span class="fx fxP">' + clPackBits(x.ani ? 18 : 14) + '</span></span>';
}
const clPackHtml = (sp, only, box) => (sp.length ? '<div class="pkD" style="--n:' + (sp.te + .2 - sp.t0).toFixed(2) + 's;--d0:' + (sp.t0 - .15).toFixed(2) + 's"></div>' : '') + (clPackV < .85 ? '' : '<div class="pkP' + (only === 'glow' || only === 'gold' ? ' glow' : '') + '" aria-hidden="true"><i class="pkL"></i><div class="pkT">' + ClArt.packTop(only === 'gold') + '</div><div class="pkB">' + ClArt.packBody(!!only && only !== 'glow' && !box, only === 'gold') + '</div></div>');
// Auswahl-Liste: erst das Team, danach die Pokémon im Pokéball (Index −1, −2, …); teamOnly z. B. beim Abgeben fürs volle Team
function clTeamList(s, attr, filter, teamOnly) {
  const P = clPoolMap(s), r = s.cardlocke;
  const row = (m, j, ball) => {
    if (filter && !filter(m, j)) return '';
    const c = P[m.id] || { name: m.id };
    const mv = Battle.isArceus(c) || CL.hasSecond(r, c) ? clFighter(s, m)?.moves.map(x => x.def.n) || [] : (CL.isMew(c) ? [null] : m.moves || [null]).map((_, i) => clMvVon(s, m, i));
    return '<button ' + attr + '="' + j + '">' + clImg(CL.mitRar(c, m), m.shiny, true, m.animatic) + '<span><b>' + esc(c.name) + '</b><span class="muted">' + (ball ? ClArt.ball('ballTag') + ' ' : '') + 'Lv ' + m.level + clMark(m) + '</span><span class="muted tlMv">' + mv.map(esc).join(' · ') + '</span>' + clItemNames(m) + '</span></button>';
  };
  const bank = teamOnly ? '' : (r.bank || []).map((m, bi) => row(m, -1 - bi, true)).join('');
  return '<div class="clList tl">' + r.team.map((m, j) => row(m, j, false)).join('') + bank + '</div>';
}
// Arenakampf: Karten aus Team und Pokéball wählen (so viele, wie der Arenaleiter Pokémon hat)
const CL_TEAMBTN = '<button id="clTeamBtn" type="button" aria-label="Team ansehen">' + ClArt.ball('msgIco') + ' Team</button>'; // vor Arena-, Rivalen- und Rocket-Kämpfen: Werte und Attacken der eigenen Karten
// Bühne vor Arena-, Rivalen- und Rocket-Kämpfen (v299): Karte des Gegners, „VS“-Leiste (seine Bälle gegen deine Plätze), darunter die eigenen Karten zum Antippen
function clVsWahl(s, o) { // Leiste, eigene Karten, Kampf starten; auch ohne Bühne darüber (zugewachsener Weg). o: n = Zahl der Gegner, tag = Text unter den Bällen
  const P = clPoolMap(s), r = s.cardlocke, pk = CL.duel(r).pick || [], need = CL.gymNeed(r), full = pk.length >= need, L = [...r.team.map(m => [m, 0]), ...(r.bank || []).map(m => [m, 1])], miss = need - pk.length;
  const slot = i => { const c = P[pk[i]]; return c ? '<i class="vsS on"><img alt="" src="' + esc(c.img) + '"></i>' : '<i class="vsS"></i>'; };
  const card = ([m, bank]) => { const c = P[m.id] || { name: m.id }, on = pk.includes(m.id);
    return '<button class="' + (on ? 'on' : '') + '" data-gympick="' + esc(m.id) + '" aria-pressed="' + on + '"' + (!on && full ? ' disabled' : '') + '>' + clEvTile(m, c, bank) + '</button>'; };
  return '<div class="vsBar"><div><span class="vsBalls">' + (ClArt.ball('vsBall')).repeat(o.n) + '</span><span>' + o.tag + '</span></div><b aria-hidden="true">VS</b><div><span class="vsBalls">' + Array.from({ length: need }, (_, i) => slot(i)).join('') + '</span><span>' + (miss > 0 ? 'Noch ' + miss + ' wählen' : 'Bereit!') + '</span></div></div>' +
    '<div class="evTeam vsTeam" style="--n:' + clEvCols(L.length) + '">' + L.map(card).join('') + '</div><div class="vsGo">' + CL_TEAMBTN + (CL.gymFrei(r) ? '<button id="clGymNo">Auslassen</button>' : '') + '<button class="pri" id="clGo"' + (miss > 0 ? ' disabled' : '') + '>Kampf starten</button></div>';
}
function clVersus(s, o) { // o: kick = Zeile über dem Namen, key = wichtigste Zeile (HTML), ev, fx, col, img (HTML), name, quote, note = statt des Spruchs (HTML), n = Zahl der Gegner, tag = Text unter den Bällen
  return clEvScene(o.ev, o.col, clEvFig(o.img, '', '', 'foil'), (o.kick ? '<small class="elK">' + esc(o.kick) + '</small> ' : '') + esc(o.name), o.key || '', o.note || '„' + esc(o.quote) + '“', clVsWahl(s, o), o.fx);
}
// Neue Attacke: großes Pop-up mit der Karte, die sich hineindreht
function clLearnPop(s, r, P) {
  const q = r.learnQ[0], m = [...r.team, ...(r.bank || [])].find(x => x.id === q.id), c = P[q.id];
  if (!m || !c) { r.learnQ.shift(); save(); return clRender(); }
  const d = Battle.atk(q.move.k, q.move.tier, q.move.v), first = !q.seen, cur2 = m.moves && m.moves.length ? m.moves : [null];
  let p = '<div class="evKicker">✨ Neue Attacke! ✨</div><div class="lrnArt"><span class="lrnRays" aria-hidden="true"></span><span class="lrnCard">' + clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, true) + '</span></div>' +
    '<h3>' + esc(c.name) + ' will ' + esc(d.n) + ' lernen!</h3><p style="text-align:center"><span class="mv"><i style="background:' + Battle.COL[q.move.k] + '"></i>' + esc(KEY_DE[q.move.k] || q.move.k) + ' · ' + '★'.repeat(q.move.tier) + '</span> <span class="muted">Level ' + (q.level || m.level) + '</span></p>' +
    '<ul class="mvInfo"><li>' + clCdTxt(q.move.k, { k: q.move.k, tier: q.move.tier, ...d }) + '</li>' + Battle.describe(Battle.typed({ k: q.move.k, tier: q.move.tier, ...d }, q.move.k, c)).map(x => '<li>' + eff(x) + '</li>').join('') + '</ul>';
  if (clMvVglOn('lrn', m) && cur2.length > 1) return clPopSet('<h3>Attacke ersetzen?</h3><p class="mvVw">' + esc(c.name) + '</p>' + clMvVgl(s, m, clMvAsk.i, q.move), false, '<div class="clBtns">' + clMvVglBtns() + '</div>');
  let foot;
  if (cur2.length < 2) foot = '<div class="clBtns"><button class="pri" data-lrn="add">Lernen</button><button data-lrn="-1">Nicht lernen</button></div>';
  else foot = '<p style="text-align:center;margin:0 0 6px">' + esc(c.name) + ' kann schon 2 Attacken. Welche vergisst sie dafür?</p><div class="clBtns">' + cur2.map((mv, i) => i === 0 && CL.festMove(r, c) ? '' : '<button data-lrn="' + i + '">' + esc(clMvVon(s, m, i) || 'eigene Attacke') + '</button>').join('') + '</div><button data-lrn="-1" style="margin-top:8px">Nicht lernen</button>';
  if (first) { q.seen = true; save(); }
  return clPopSet(p, first, foot);
}
// Bild eines Trainers. Christoph hält Flemmli, Jungglut und Lohgock aus Ewige Rivalen (sv10 040–042) gefächert in der Hand:
// In christoph.webp und fabi.webp (Karten in der Hand) und flo.webp (Bilderrahmen an der Wand) sind diese Stellen durchsichtig, die echten Kartenbilder liegen dahinter (deutsch über englisch über creme). [Serie/Set/Nummer, Mitte x, Mitte y, Winkel, Größe]
const TR_HAND = { christoph: [['sv/sv10/040', 130, 320, -33.7], ['sv/sv10/041', 165, 303, -12.7], ['sv/sv10/042', 200, 307, 18.4]],
  flo: [['sm/sm11/173', 119.8, 204, 0, 1.21], ['sv/sv03.5/143', 214.6, 204, 0, 1.21], ['swsh/swsh6/224', 387, 204, 0, 1.21], ['pl/pl2/70', 481, 204, 0, 1.21]],
  fabi: [['sv/sv03.5/004', 203.6, 242.5, -3.1, 0.77]] };
const clTrImg = (k, src, cls = '') => { const L = TR_HAND[k]; if (!L) return '<img' + (cls ? ' class="' + cls + '"' : '') + ' alt="" src="' + esc(src) + '">';
  return '<svg class="trSvg ' + cls + '" viewBox="0 0 600 825" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + L.map(([n, x, y, a, z]) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')' + (z ? ' scale(' + z + ')' : '') + '"><rect x="-33" y="-45.5" width="66" height="91" rx="3" fill="#f4ecd9"/>' +
    ['en', 'de'].map(l => '<image x="-33.5" y="-46" width="67" height="92" preserveAspectRatio="none" href="https://assets.tcgdex.net/' + l + '/' + n + '/low.webp"/>').join('') + '</g>').join('') + '<image width="600" height="825" href="' + esc(src) + '"/></svg>'; };
// Trainer schaltet man pro Session frei (s.clTr), indem man sie als Rivalen besiegt. Laufende Runs von früher behalten ihren Trainer.
function clFreeTr() { const s = cur; if (!s.clTr) { const k = s.cardlocke?.trainer; s.clTr = []; if (k) CL.unlockTrainer(s.clTr, k); save(); } return s.clTr; }
const clLockedTr = () => CL.lockedTrainers(clFreeTr());
const TR_LOCK = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#ecc665" stroke-width="2.4"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="2" fill="#ecc665" stroke="#3a2a08"/><circle cx="12" cy="15" r="1.6" fill="#3a2a08"/><path d="M12 15.5v2.6" stroke="#3a2a08" stroke-width="1.6"/></svg>';
// Trainerwahl: 2 Reihen mit je 4 Karten zum Scrollen (gesperrte nur als leerer Rahmen, ohne Namen), daneben oder darunter groß Start und Fähigkeit der angetippten Karte. Freiwillig: ohne Auswahl startet der Run ohne Trainer
function clTrainerPick() {
  const t = CL.TRAINERS[clNew.tr], klein = u => u.replace('/high.', '/low.'), zu = clLockedTr(), all = Object.entries(CL.TRAINERS);
  const none = t && clLoadDone && clRanked.length && !CL.startCount(clNew.tr, clRanked);
  const p = '<h3>Trainer <span class="trCnt">' + (all.length - zu.length) + ' von ' + all.length + ' frei</span></h3><div class="trWrap"><div class="trGrid">' + all.filter(([k]) => !zu.includes(k)).map(([k, x]) =>
    '<button class="trCard' + (clNew.tr === k ? ' on' : '') + '" data-tr="' + k + '" aria-pressed="' + (clNew.tr === k) + '" aria-label="' + esc(x.n) + '"><span class="trPic">' + clTrImg(k, klein(x.img)) + '</span><b>' + esc(x.n) + '</b></button>').join('') + ('<div class="trLeer" aria-hidden="true">' + TR_LOCK + '</div>').repeat(zu.length) + '</div></div><p class="trMore" aria-hidden="true">▾ mehr ▾</p>';
  const foot = '<div class="trBox" aria-live="polite">' + (t ? clTrImg(clNew.tr, t.img, 'trPrev') + '<div><b class="trName">' + esc(t.n) + '</b>' + clTrainerInfo(t, clNew.tr) + (none ? '<p class="trWarn">In deinen Sets gibt es keine passenden Pokémon. Du wählst deinen Starter aus allen Karten.</p>' : '') + '</div>'
    : '<div><p>Tippe eine Karte an, um ihre Fähigkeit zu sehen. Nochmal antippen hebt die Auswahl auf.</p><p>Ohne Trainer beginnst du mit einer normalen Kartenwahl.</p>' + (zu.length ? '<p>Weitere Trainer fordern dich ab Stufe ' + CL.RIVAL_FROM + ' als Rivalen heraus. Gewinnst du, sind sie in dieser Session frei.</p>' : '') + '</div>') + '</div>' +
    '<div class="trBtns"><button id="clTrBack">Zurück</button><button class="pri" id="clTrGo">' + (t ? 'Run starten' : 'Ohne Trainer starten') + '</button></div>';
  clPopSet(p, false, foot);
  const g = $('clPop').querySelector('.trGrid'), m = $('clPop').querySelector('.trMore');
  if (g) (g.onscroll = () => { m.style.visibility = g.scrollTop + g.clientHeight < g.scrollHeight - 8 ? '' : 'hidden'; })();
}
// ---------- Skilltree ---------- Aufbau: skilltree.js, Zeichnung und Bedienung: skilltree-ui.js, Zustand: run.skill (cardlocke.js)
let clSktKi = false, clSktBis = 0, clSktT = 0; // Ki: von der KI geöffnet · Bis: so lange läuft bei der KI noch der Effekt
function clSkt(an, auf) { // auf: Skills, die der Baum von selbst nacheinander aufdeckt (Glücksautomat)
  const s = cur, r = s?.cardlocke; if (!r || !clOn()) return; const P = clPoolMap(s), X = $('clx'), neu = !r.skill; CL.skillOf(r); if (neu) save();
  if (clSheet) clSheetClose(); clearTimeout(clSktT); X.classList.add('sktOn'); EvFx.hide(); if (arena?.opts.idle) { arena.stop(); clIdleKey = ''; } // darunter steht alles still
  const mine = t => [...r.team, ...(r.bank || [])].filter(m => CL.typenVon(m, P).includes(t)), namen = L => [...new Set(L.map(m => P[m.id].name))].join(', ');
  SkilltreeUI.open($('clSkt'), {
    auf, vonSelbst: !!auf && KI.an,
    tree: CL.skillTree(r), have: () => JSON.parse(JSON.stringify(CL.skillOf(r).h)), frei: () => CL.skillFree(r), zahl: t => CL.skillOf(r).f[t] || 0, geht: (t, i) => CL.skillPay(r, t, i), an, de: TYPE_DE, wort: TYP_W, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches,
    wer(k, t, z) { if (k === 'Qm') return ['Du siehst die beiden Skills erst, wenn du sie hast', true]; if (k[0] === 'N') return [CL.skillInfo(k).jetzt ? 'Wirkt sofort, einmal' : 'Gilt für den ganzen Run', true]; const at = CL.skillInfo(k).at?.split(', '), L = [...new Set([...mine(t), ...(z ? mine(z) : [])])]; if (at) { const w = L.filter(m => clFighter(s, m)?.moves.some(x => at.includes(x.def.n))); return [w.length ? 'Kann gerade: ' + namen(w) : 'Kann gerade niemand', w.length > 0]; } return L.length ? ['Wirkt bei: ' + namen(L), true] : ['Du hast gerade kein ' + TYP_W[t] + (z ? '- oder ' + TYP_W[z] : '') + '-Pokémon', false]; },
    nimm(t, i, mit) {
      const { s: k, q, n } = CL.skillTree(r)[t][i], lv0 = CL.levelsOf(r); if (!CL.unlockSkill(r, t, i, mit)) return false; if (n) CL.rollLearn(r, lv0, P, Math.random); clLog('Skill freigeschaltet (' + (n ? 'neutral' : TYPE_DE[t] + (q ? ', Mutation' : '')) + '): ' + CL.skillInfo(k).d + '.', 'gain'); if (k === 'Qm') for (const j of CL.skillTree(r)[t][i].k) clLog('Aus der Knospe: ' + CL.skillInfo(CL.skillTree(r)[t][j].s).d + '.', 'gain'); save();
      if (clSktKi) { clSktBis = Date.now() + 2100 / btSpeed; clSktT = setTimeout(() => { if (clSktKi && !CL.skillFree(r).length) SkilltreeUI.close(); }, 2000 / btSpeed); }
      return true;
    },
    zu() { X.classList.remove('sktOn'); clSktKi = false; clSktBis = 0; if (!clOn()) return; clRender(); const x = $('clPop').querySelector('.evx'); if (x && !$('clPop').hidden) clEvFx(x); }
  });
}
// Neue Energie: Der Baum geht von selbst auf, einmal je Energie. An Rad, Automat und im Kraftwerk erst danach (dort gibt es einen Knopf). Spielt die KI, öffnet sie ihn selbst
function clSktVon(r) {
  if (KI.an || clFightOn || SkilltreeUI.an || !CL.skillFree(r).length || ['event', 'pick'].includes(r.phase) && ['wheel', 'slot', 'plant', 'find', 'dig', 'jirachi', 'schmiede', 'fossil'].includes(r.event?.type) || r.taNeu || r.auf?.lohn || r.auf?.wahl || Auftrag.dran(r) || !$('clEl').hidden) return;
  const z = JSON.stringify([CL.skillOf(r).f, CL.skillN(r)]); if (r.skill.z === z) return; r.skill.z = z; save(); setTimeout(() => clOn() && !clFightOn && !SkilltreeUI.an && clSkt(), Math.max(0, clPopHold - Date.now()));
}
for (const ev of ['pointerdown', 'click']) $('clSkt').addEventListener(ev, e => { if (clSktKi && e.isTrusted) { KI.ende(); clSktKi = false; clearTimeout(clSktT); } }, true); // Mensch tippt in den Baum, den die KI geöffnet hat: Er übernimmt
function clRender() {
  const s = cur; if (!s || !clOn()) return;
  const r = s.cardlocke; clAnReif(r); const P = clPoolMap(s); // Barschwa wird zu Milotic (angeln-bild.js)
  if (clMsg && clMsg !== clMsgDone) { clMsgDone = clMsg; clLogHtml(clMsg.html, clMsg.cls); } // Meldungen landen im Kampflog
  const evo = r && r.phase !== 'over' && !clFightOn && CL.trainerEvolve(r, clLoadDone ? clRanked : null); // Angler: Karpador wird zu Garados, Flo: Mampfaxo zu Relaxo
  if (evo) { const c = P[evo.id]; const von = r.trainer === 'flo' ? 'Mampfaxo' : 'Karpador', zu = c?.name || (r.trainer === 'flo' ? 'Relaxo' : 'Garados'); clLog(von + ' entwickelt sich zu ' + zu + '!', 'gain'); clBanner('Entwicklung', von + ' wird zu ' + zu + '!', 'win'); save(); }
  if (r && r.phase !== 'over' && !clFightOn) { const u = CL.uniqMoves(r, P); for (const x of u) clLog(x.fest ? P[x.id].name + ' kann jetzt ' + x.neu + ' statt ' + x.alt + '.' : P[x.id].name + ' hatte ' + x.alt + ' doppelt' + (x.neu ? ' und hat jetzt auch ' + x.neu : '') + '.', 'gain'); if (u.length) save(); }
  const over = !r || r.phase === 'over'; $('clx').classList.toggle('trPick', !!(over && clNew && !clNameFehlt())); // Trainerwahl nutzt den ganzen Bildschirm
  if (r && !clFightOn && r.phase === 'event' && r.event?.type === 'hain' && !r.beg && clRanked.length) { CL.hainStart(r, clRanked, Math.random); save(); }
  if (r && !clFightOn && r.phase === 'event' && r.event?.type === 'kammer' && !r.beg && clRanked.length) { if (CL.kammerStart(r)) clLog('🚪 Du stehst in einer versiegelten Kammer.', 'gain'); else CL.endEvent(r); save(); }
  if (r && !clFightOn && r.phase === 'event' && r.event?.type === 'weg' && !r.beg) { CL.wegStart(r, clRanked, Math.random); clLog('🌳 Mitten auf dem Weg stehen Bäume.', 'gain'); save(); }
  if (r && !clFightOn && r.phase === 'event' && r.event?.type === 'safari' && !r.event.mons && clLoadDone && !CL.safariStart(r, clRanked, Math.random)) { r.event = CL.rollEvent(r, Math.random); save(); } // zu wenig Karten: anderes Event
  if (Safari.an && (!clSafariDa(r) || clSafE !== r.event)) clSafariZu();
  if (r && !clFightOn && r.phase === 'event' && r.event?.type === 'trick' && !r.beg) { CL.trickStart(r, Math.random); clLog('🥋 Ein altes Dojo steht am Weg: das Trickhaus.', 'gain'); save(); }
  clHud(); clKamFelder(r); if (r?.fotNeu?.length) setTimeout(() => clOn() && clFoDraw(), 400); // die Leiste kann hier noch vom alten Fenster verdeckt sein (Glücksautomat)
  if (clFightOn) return clPopSet('');
  let p = '';
  if (over) {
    if (clNew) return clNameFehlt() ? clNamePop() : clTrainerPick();
    const ch = r && r.sieg && CL.CHAMPS[r.sieg]; // nur normaler Modus: Champion besiegt
    if (ch) p += '<div class="enc"><p class="k">Run geschafft!</p><img alt="" src="' + esc(ch.img) + '" style="display:block;height:min(26vh,210px);aspect-ratio:63/88;object-fit:cover;border-radius:9px;margin:8px auto 10px"><p class="h">Champion ' + esc(ch.name) + ' besiegt</p><p class="muted">Stufe ' + r.stage + ' · ' + r.wins + ' Kämpfe gewonnen · Rekord Stufe ' + (s.clBest || 0) + '</p></div>';
    else if (r && r.phase === 'over') p += '<div class="enc"><p class="k">Run vorbei</p><p class="h">Stufe ' + r.stage + '</p>' + (CL.regionVon(r) > 1 ? '<p class="k">' + clRegion(r) + '</p>' : '') + '<p class="muted">' + r.wins + ' Kämpfe gewonnen · Rekord Stufe ' + (s.clBest || 0) + '</p></div>';
    p += '<h3>Neuer Run</h3><div class="clList">' +
      '<button data-mode="nuzlocke"><span><b>Nuzlocke</b><br><span class="muted" style="font-size:12px">K.o.-Karten sind für immer weg. Eine Niederlage beendet den Run.</span></span></button>' +
      '<button data-mode="normal"><span><b>Modus für Anfänger</b><br><span class="muted" style="font-size:12px">Wenn du neu bist oder generell 0 Skill hast, ist das der Modus für dich. Besiegst du den Champion, hast du gewonnen.</span></span></button></div>';
    return clPopSet(p);
  }
  if (!clReady()) {
    if (clLoadDone) return clPopSet('<h3>Zu wenig Karten</h3><p>' + esc(clLoadInfo || 'Für Cardlocke braucht es mindestens 3 Pokémon-Karten mit Bild aus den Sets der Session.') + '</p><button data-exit="1">Cardlocke verlassen</button>');
    const q = clLoadProg && clLoadProg.n ? Math.round(clLoadProg.d / clLoadProg.n * 100) : 0;
    return clPopSet('<h3>Karten werden geladen</h3><span class="prog"><i style="width:' + q + '%"></i></span><p class="muted" style="text-align:center">' + esc(clLoadInfo || 'Lade Kartenwerte …') + '</p>');
  }
  clSktVon(r);
  if (r.live) { clAbbruch(s); return clRender(); } // erst hier: Namen und Kartenwerte sind jetzt da
  if (!r.fusion && r.phase !== 'over' && CL.fuse(r, P, Math.random, id => Legende.adresse(id, s.lang))) { clRel = clBankSwap = null; clPick = r.leg ? clPick : null; clSheet = null; save(); return clRender(); } // beide Hälften einer LEGENDE da
  if (r.fusion) return clFusionPop(s, r, P);
  if (r.learnQ?.length && r.phase !== 'over' && !(['event', 'pick'].includes(r.phase) && ['slot', 'wheel'].includes(r.event?.type))) return clLearnPop(s, r, P); // neue Attacke zuerst
  if (r.phase !== 'over') { // Aufträge: erst die Belohnung, dann das neue Angebot
    { const L = CL.aufStand(r, Math.random, clSetIds(s)); if (L.length) { clMsg = { html: L.map(a => '📜 Auftrag „' + esc(clAufN(a)) + '“ geschafft!').join('<br>') }; save(); } } // Entwicklungen und Level zählen auch zwischen den Kämpfen
    if (Auftrag.dran(r)) { const alt = CL.aufAngebot(r, P, Math.random); if (alt) r.auf.alt = alt; else delete r.auf.alt; save(); }
    if (CL.planStand(r)) save();
    if (r.taNeu) return clPopSet('<div class="ev">' + clTaNeu() + '</div>', true);
    if (r.auf?.lohn || r.auf?.wahl) { clPopSet('<div class="ev">' + (r.auf.lohn ? clAufLohn(s, r) : r.auf.alt ? clAufAlt(r.auf.alt) : clAufWahl(r)) + '</div>', true); return clPgMal($('clPop')); }
  }
  geistVor(s, r);
  if (r.phase === 'pick') {
    if (r.leg && !(r.offer || []).every(o => P[o.id])) { CL.backLegend(r); save(); return clRender(); }
    if (r.leg) clPick = 0; // legendäres Pokémon mitnehmen, Team voll: Entscheidung steht noch aus (auch nach Neuladen)
    if (!r.offer || r.offer.some(o => !P[o.id])) { CL.makeOffer(r, clRanked, Math.random, new Set(s.scans.map(x => x.cardId).filter(Boolean))); save(); } // gescannte Karten +10 %
    if (r.start?.auto) { const o = r.offer[0]; CL.applyPick(r, o); clLog(P[o.id].name + (o.shiny ? ' (schillernd)' : '') + ' ist in deinem Team.', 'gain'); save(); return clRender(); } // Flo: zufälliges Mampfaxo, keine Wahl
    if (clPick != null) {
      const o = r.offer[clPick], bk = r.bank || [], ro = clRel && (clRel.bank ? bk : r.team)[clRel.j];
      if (ro && P[ro.id]) { // geht für immer: erst nachfragen
        const c = P[ro.id], n = P[o.id];
        return clPopSet('<h3>Wirklich ersetzen?</h3>' + clAskPics(c, ro, n, CL.previewPick(r, o).m) + '<p style="text-align:center">' + '<b>' + esc(c.name) + '</b> geht für immer, <b>' + esc(n.name) + '</b> kommt ' + (clRel.bank ? 'in den Pokéball' : 'ins Team') + '.' + (ro.item || ro.berry ? ' Danach fragt das Spiel, wer ' + clItemListe(ro) + ' bekommt.' : '') + '</p>', false,
          '<div class="clBtns"><button id="clRelBack">Anderes wählen</button><button class="pri" data-' + (clRel.bank ? 'relbank' : 'rel') + '="' + clRel.j + '" data-now="1">Ja, ersetzen</button></div>');
      }
      p = '<h3>Dein Team ist voll</h3><p class="muted">Welche Karte gibst du für ' + esc(P[o.id].name) + ' ab?' + (bk.length < CL.maxBank(r) ? ' Sie kommt in den Pokéball (' + clBankN(r) + ').' : ' Der Pokéball ist voll, sie geht für immer.') + '</p>' + clTeamList(s, 'data-rel', null, true) +
        (bk.length ? '<p class="muted" style="margin:8px 0 2px">' + ClArt.ball('msgIco') + ' Im Pokéball – abgeben, dann kommt ' + esc(P[o.id].name) + ' hinein:</p><div class="clList tl">' +
          bk.map((m, bi) => { const c = P[m.id] || { name: m.id }; return '<button data-relbank="' + bi + '">' + clImg(CL.mitRar(c, m), m.shiny, true, m.animatic) + '<span><b>' + esc(c.name) + '</b><span class="muted">Lv ' + m.level + clMark(m) + '</span>' + clItemNames(m) + '</span></button>'; }).join('') + '</div>' : '') +
        (bk.length < CL.maxBank(r) ? '<button class="pri" id="clToBank">' + ClArt.ball('msgIco') + ' ' + esc(P[o.id].name) + ' in den Pokéball (' + clBankN(r) + ')</button>' : '') + '<button id="clCancel">Abbrechen</button>';
    } else {
      const aniO = r.offer.find(o => o.ani), fresh = !!(aniO && (!aniO.seen || (typeof aniO.seen === 'number' && Date.now() - aniO.seen < 6000))); // Animatic: großer Auftritt beim ersten Anzeigen
      const st = r.start, all = st?.all, op = clPackOpen(s, r), sp = op ? clPackSp(r, P) : [];
      p = '<div class="ev pick' + (op ? ' op" style="--te:' + (sp.te ?? clPackMs / 1000 - .35).toFixed(2) + 's' : '') + '">' + (aniO ? clAniKicker(P[aniO.id], aniO, fresh && !op) : '') + '<h3' + (r.only ? ' class="only"' : '') + '>' + (r.only ? r.only === 'glow' ? 'Dein Team schillert!' : r.only === 'gold' ? 'Premium-Booster!' : (r.box ? 'Booster' : 'Resealed') + ': nur ' + esc(TYPE_DE[r.only] || r.only) + '!' : all ? 'Deine ersten Pokémon' : st?.picks > 1 ? 'Wähle Pokémon ' + (st.picks - st.left + 1) + ' von ' + st.picks : st && r.team.length ? 'Wähle einen Begleiter' : r.team.length ? 'Wähle eine Karte' : 'Wähle deine erste Karte') + '</h3><p class="muted pickTip">' + (all ? 'Antippen zeigt Werte und Attacken.' : 'Bild antippen: nehmen. Text darunter: Werte.' + (!st && r.team.length && CL.pickLevel(r) > 1 ? ' Neue Karten starten auf Level ' + CL.pickLevel(r) + '.' : '')) + '</p>' + (op ? '<div class="pk" style="--v:' + clPackV + 's' + (sp.some(x => x.gold) ? ';animation:' + sp.filter(x => x.gold).map(x => 'pkBeben .55s ' + (x.t + x.d * .6).toFixed(2) + 's linear').join() : '') + '">' : '') + '<div class="clCards' + (r.offer.length < 3 ? ' wenig' : r.offer.length > 3 ? ' vier' : '') + '" style="--n:' + r.offer.length + ';--z:' + (Math.max(...r.offer.map(o => clTxtEm(clTypLv(clOfferF(s, r, o), CL.previewPick(r, o, P).m.level)))) * 1.02).toFixed(2) + '">' + // --z: Breite der längsten Zeile „Typ Lv“ in em, alle Karten bekommen dieselbe Schriftgröße
       
        r.offer.map((o, i) => clPackCard(op, i, P[o.id], clCardBtn((v => v.stufe ? P[o.id] : CL.mitRar(P[o.id], v.m))(CL.previewPick(r, o, P)), clOfferF(s, r, o), CL.previewPick(r, o, P).m.level, 'data-pick="' + i + '"', (v => v.tausch ? 'Upgrade' : v.evo ? 'Entwicklung' : v.up && v.slot >= 0 || v.stufe ? 'Level-Up' : '')(CL.previewPick(r, o, P)) ||([...r.team, ...(r.bank || [])].some(m => CL.gleicheKarte(m.id, o.id)) ? '' : [...r.team, ...(r.bank || [])].some(m => Legende.partner(m.id, o.id)) ? 'Fusion' : ''), o.shiny, [(v => v.stufe ? '<span class="lvFuer">' + esc(P[v.alt].name) + ' Lv\u00a0' + v.stufe.level + '\u00a0→\u00a0' + v.m.level + '</span>' : '')(CL.previewPick(r, o, P)), o.shiny ? '✨ schillernd' : Battle.isShinyRar(P[o.id]) ? '✨ im Kampf schillernd' : '', o.ani ? clAniTxt('sm') : ''].filter(Boolean).join(' · '), o.ani, o.ani && fresh && !op ? 'reveal' : ''), sp, r.offer.length)).join('') + '</div>' + (op ? clPackHtml(sp, r.only, r.box) + '</div>' : '') +
        (!CL.canReroll(r) ? '' : '<button id="clReroll">🎲 Neu ziehen (' + r.rerolls + ' übrig)</button>') +
        (all ? '<button class="pri" id="clTake">Alle ins Team</button>' : '') +
        (r.team.length && !st ? '<button id="clSkip" class="trainBtn">' + (r.only ? 'Keine nehmen' : 'Trainieren') + '</button>' : '') + '</div>';
      if (fresh && !aniO.seen && clPopHold <= Date.now()) { for (const o of r.offer) if (o.ani) o.seen = op ? 1 : Date.now(); save(); } // erst merken, wenn das Pop-up wirklich erscheint
      return clPopSet(p, fresh && !op);
    }
    return clPopSet(p);
  }
  if (r.phase === 'boost' && r.boost) { // Traineritem: Szene über den ganzen Bildschirm, 2 zur Wahl
    const bs = r.boost, first = !bs.seen;
    if (bs.candy) p = '<div class="ev">' + clEvScene('candy', '#3f9bf0', (bs.fund && P[bs.von]?.img ? clEvFig(clImg(P[bs.von], false, false)) : '') + clTiFig('candy'), bs.fund ? 'Gefunden!' : 'Sonderbonbons', bs.fund ? clFundTxt(P[bs.von], 'bonbon', bs.candy) : 'Noch <b>' + bs.candy + '</b>. Wer bekommt +1 Level?', bs.fund ? 'Wer bekommt +1 Level?' : (n => n < 2 ? '' : n < CL.candyN(r) ? 'Erst bekommt jedes Pokémon eins.' : 'Jedes Mal ein anderes Pokémon.')(r.team.length + (r.bank || []).length), clEvTeam(s, 'data-candy', (m, j) => CL.candyOk(r, j))) + '</div>';
    else if (bs.tm) {
      const m = clTmRepl != null && CL.at(r, clTmRepl);
      p = '<div class="ev">' + (clMvVglOn('tmrepl', m) ? clMvVglScene(s, m, bs.tm) : clTmScene(bs.tm, m ? clTmReplace(s, m, 'data-tmrepl', '<button id="clTmBack">Andere Karte</button>') : '<p class="evKey">Wer lernt die Attacke?</p>' + clEvTeam(s, 'data-tmlearn', (m, j) => CL.canLearn(r, j, P, bs.tm), true) + (clTmAlle(r).some(j => CL.canLearn(r, j, P, bs.tm)) ? '' : '<button id="clTmNo">Niemand kann sie lernen: weiter</button>'))) + '</div>';
    } else {
      p = '<div class="ev">' + clBoostHalves(r, bs.offer) + '</div>';
    }
    if (first) { bs.seen = true; save(); }
    return clPopSet(p, first);
  }
  if (r.phase === 'boost') { r.phase = 'pick'; save(); return clRender(); }
  if (r.phase === 'event' && r.event?.type === 'hain' && r.beg) return clHainPop(r);
  if (r.phase === 'event' && r.event?.type === 'weg' && r.beg) return clWegPop(r);
  if (r.phase === 'event' && r.event?.type === 'safari' && !clLoadDone && !(r.event.mons || [{}]).every(m => P[m.id])) return clPopSet('<div class="hainP"><p class="evKey">Kartenwerte werden geladen …</p></div>');
  if (clSafariDa(r)) return clSafariPop(r, P);
  if (r.phase === 'event' && r.event?.type === 'trick' && r.beg) return clTrickPop(r);
  if (r.phase === 'event' && r.event?.type === 'kammer' && r.beg) return clKamPop(r);
  if (r.phase === 'event' && r.event) { // Event: überraschend als Pop-up über der Arena
    const e = r.event, first = !e.seen;
    p = '<div class="ev">' + clEventHtml(s, r, P) + '</div>';
    if (first && r.event) { e.seen = true; save(); }
    clPopSet(p, first); if (e.type === 'wheel') clRadGriff(); if (e.type === 'dig') clDigMal(e); if (e.type === 'schmiede') clSmZeiger(); if ($('clPop').querySelector('.gtsG')) clGtsMal(e); if (e.type === 'alph') clAlMal(e); if (e.type === 'tanz') clTanz.los(); if (e.type === 'angeln') clAnMal(e);
    if (e.type === 'rival' && CL.ELITE_RIVALS[e.tr] && !e.intro && !$('clPop').hidden) { e.intro = true; save(); clEliteIntro(e, P); } // erst, wenn die Szene wirklich zu sehen ist
    return;
  }
  if (r.phase === 'event') { CL.endEvent(r); save(); return clRender(); }
  if (CL_FILM[CL.reiseZiel(r)]) clFilmLade(CL.reiseZiel(r)); // Champion besiegt: Film schon holen
  if (CL.reiseDran(r)) return clReisePop(CL.reiseZiel(r));
  if (r.ankunft) return clAnkunft(s, r, P);
  if (r.phase === 'fight' && r.arenaChoice) { // Wegekreuz: Arena wählen
    for (const id of r.arenaChoice) if (id !== 'dig') ArenaArt.vor(id);
    p = '<div class="ev">' + clEvScene('cross', '#e0a050', r.arenaWeg ? clEvFig('<img alt="" src="' + esc(Bilder.gross(CL.MOGEL[4].img)) + '">') : clTiFig('cross'), r.arenaWeg ? 'Weggabelung' : 'Wegekreuz', 'Wohin geht es?', '', '<div class="evWays arWays">' +
      r.arenaChoice.map(id => { if (id === 'dig') return '<button data-arena="dig"><span class="arenaEm">' + CL_DIGW.hacke + '</span><b>Untergrund</b><span>Energien und Sonderbonbons ausgraben. Danach geht es in eine zufällige Arena.</span></button>'; const a = Battle.ARENAS[id]; return '<button data-arena="' + id + '"><span class="arenaEm">' + a.em + '</span><b>' + esc(a.n) + '</b><span>' + clArenaTags(a) + '</span></button>'; }).join('') + '</div>') + '</div>';
    return clPopSet(p, true);
  }
  if (r.phase === 'fight') { // nächster Kampf
    if (r.beg?.art === 'hain') return clPopSet('<div class="enc"><p class="h">Beerenhain</p><p class="muted">' + r.beg.team.length + (r.beg.team.length === 1 ? ' Pokémon sitzt' : ' Pokémon sitzen') + ' noch in den Bäumen · Level ' + r.beg.team[0].level + '</p></div>', false, '<button class="pri" id="clGo">Kampf starten</button>'); // nach einem Abbruch
    if (r.beg?.art === 'trick') return clPopSet('<div class="wegP" style="--ec:#c8503c"><h3>Dojo-Schüler</h3><p>„Falsche Tür! Jetzt musst du an uns vorbei!“</p><p class="muted">' + r.beg.team.length + ' Pokémon · Level ' + r.beg.team[0].level + '</p></div>', false, '<button class="pri" id="clGo">Kampf starten</button>');
    if (r.beg?.art === 'kammer') return clPopSet('<div class="hainP kamP"><h3>' + esc(CL.REGIS[r.beg.regi].n) + '</h3><p>Es ist wach. Level ' + r.beg.team[0].level + '</p></div>', false, '<button class="pri" id="clGo">Kampf starten</button>'); // nach einem Abbruch
    if (r.beg?.art === 'lati') return clPopSet(clLatiPop(r, P), false, '<button class="pri" id="clGo">Kampf starten</button>');
    if (r.beg?.art === 'weg') return clPopSet('<div class="wegP" style="--ec:#7f9a4c"><h3>3 Mogelbäume</h3><p>„Aua!“, ruft der Baum. Moment mal, seit wann rufen Bäume?</p>' + clVsWahl(s, { n: r.beg.team.length, tag: 'Level ' + r.beg.team[0].level + ' · ' + (CL.WEG_HP - 1) * 100 + '\u00a0% mehr KP' }) + '</div>');
    if (clGtsKommt(s, r)) return clRender();
    if (clGeistKommt(s, r)) return clPopSet('<div class="enc"><p class="h">Es wird kalt …</p><p class="muted">Nebel zieht auf.</p></div>');
    if (r.gymNext && !r.rival && !r.geist) { CL.chooseGym(r, clRanked, Math.random); save(); if (CL.stadion(r)) clIdle(); } // Top 4: gleich ihr Stadion zeigen
    if (r.gym && !r.gym.n) { r.gym.n = CL.gymSize(r.stage, Math.random); r.gym.pick = []; save(); } // alter Spielstand
    if (r.gym && clLoadDone) clFoeTeam(r); // Team gleich auslosen, sobald alle Karten geladen sind: Passen zu wenige Pokémon zur Stufe, hat der Leiter weniger (gym.n)
    const c = CL.curve(r.stage, r), n = r.elite ? 1 : r.gym ? (r.gym.n || c.n) : c.n, lv = r.elite ? CL.eliteLevel(r) : c.lvl;
    const du = CL.duel(r), first = !!du && !du.seen, lvs = L => { const v = L.map(x => x.level), lo = Math.min(...v), hi = Math.max(...v); return 'Level ' + lo + (hi > lo ? '–' + hi : ''); };
    if (first) { du.seen = true; save(); }
    if (r.geist) {
      const g = r.geist; clPopSet('<div class="ev">' + clVersus(s, { ev: 'geist', col: GEIST_COL, kick: 'Ruhmeshalle, ' + (g.eins ? 'Platz 1, ' : '') + 'Stufe ' + g.stufe, img: clGeistBild(g), name: g.name, quote: 'Hier endete mein Weg. Endet hier auch deiner?', n: g.team.length, tag: lvs(g.team) }) + '</div>', first);
      if (!g.intro && !$('clPop').hidden) { g.intro = true; save(); clGeistIntro(g); }
      return;
    }
    if (r.rival) {
      const t = CL.rivalOf(r.rival.tr), z = r.rival.zerr && P[r.rival.zerr];
      clPopSet('<div class="ev">' + clVersus(s, { ev: 'rival', fx: CL.eliteOf(r) && r.rival.tr, col: EL_COL[r.rival.tr] || '#ff5a3d', img: clFullImg(r.rival.tr), name: t.n, quote: CL.RIVAL_TALK[r.rival.tr].q, note: z && '<b>' + esc(z.name) + '</b> ist in der Zerrwelt.', n: r.rival.team.length, tag: lvs(r.rival.team) }) + '</div>', first);
      if (z && !r.rival.intro && !$('clPop').hidden) { r.rival.intro = true; save(); clEliteZerr(z, [...r.team, ...(r.bank || []), r.zerr?.m].find(m => m?.id === r.rival.zerr)); }
      return;
    }
    if (r.rocket) return clPopSet('<div class="ev">' + clVersus(s, { ev: 'rocket', col: '#e0506a', img: clEvCard(EV_CARDS.rocket[0], 'rocket'), name: 'Jessie, James & Mauzi', quote: 'Gib schon her, das wird ein Kinderspiel!', n: r.rocket.team.length, tag: lvs(r.rocket.team) }) + '</div>', first);
    if (r.gym) {
      const g = CL.gymOf(r.gym), gt = r.gym.type || g.type, k = Battle.TYPE_KEY[gt] || 'normal', ch = !!r.gym.champ; // Arenaleiter, Top 4 oder Champion
      if (ch) clFoeTeam(r);
      clPopSet('<div class="ev">' + clVersus(s, { ev: 'gym', col: ch ? EL_COL[r.gym.champ] || '#ffd257' : Battle.COL[k], fx: ch ? (EV_FX[r.gym.champ] ? r.gym.champ : 'champ') : k, kick: ch ? 'Champion' : r.gym.top ? 'Top 4' : 'Arenaleiter', key: r.gym.type ? '<span class="gyB">' + ClArt.badge(gt) + '<span>Kampf um den <b>' + esc(g.badge) + '</b></span></span>' : '', // Arenaleiter: um welchen Orden es geht
        img: '<img alt="" data-em="' + g.emoji + '" src="' + esc(g.img) + '">', name: ch ? g.name : g.name + ', ' + g.title, quote: g.quote, n, tag: ch ? lvs(clFoeTeam(r)) : ClArt.energy(gt, 'vsE') + ' ' + esc(TYPE_DE[gt]) }) + '</div>', first);
      if (ch && !r.gym.intro && !$('clPop').hidden) { r.gym.intro = true; save(); clChampIntro(r.gym, clPoolMap(s)); } // einmal je Begegnung
      return;
    }
    const go = r.team.length ? '<button class="pri" id="clGo">Kampf starten</button>' : '<p class="muted" style="text-align:center">Kein Pokémon mehr im Team.</p>'; // bleibt unten sichtbar, auch auf kleinen Bildschirmen
    if (r.elite) p = '<div class="enc elite"><div class="em">👹</div><p class="k">Stufe ' + r.stage + '</p><p class="h">Elite-Pokémon!</p>' + clEliteTxt(lv) + '</div>';
    else p = '<div class="enc"><p class="k">' + clRegion(r) + '</p><p class="h">Stufe ' + r.stage + '</p><p class="muted">' + n + ' Gegner · Level ' + lv + '</p></div>';
    return clPopSet(p, false, go);
  }
  clPopSet(p);
}
// Reise in eine neue Region (Jan, 01.01.2027): Nach dem Champion bleibt man, bis man auf „Weiterreisen“ tippt. Dann läuft nur der Film (Tippen überspringt ihn), danach wird die neue Arena geladen und blendet langsam ein, zuletzt kommt die Ankunft
const CL_FILM = { 2: 'johto-film.mp4', 3: 'hoenn-film.mp4' }, clFilme = {}; // Region ohne Film zeigt gleich die Ankunft
const clFilmLade = n => clFilme[n] = clFilme[n] || fetch(CL_FILM[n]).then(a => { if (!a.ok) throw new Error('Film ' + a.status); return a.blob(); }).then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(e => { console.warn(e); delete clFilme[n]; return null; }); // ganz geladen, damit er nicht stockt
function clAnkunft(s, r, P) {
  const q = r.ankunft, name = CL.REGIONEN[q.n];
  if (q.n === 1) return clPopSet('<div class="enc regA"><p class="k">Willkommen in</p><p class="h">' + name + '</p><p class="muted">Hier beginnt deine Reise.</p></div>' + clKantoTxt(r), false, '<button class="pri" id="clAnkunft">Weiter</button>'); // Start des Runs
  clPopSet('<div class="enc regA"><p class="k">Willkommen in</p><p class="h">' + name + '</p><p class="muted">Nach dem Champion hat sich dein Team lange erholt. Alle Level sind halbiert, auch die der Gegner.</p><div class="regL">' +
    q.lv.map(([id, a, b]) => P[id] ? '<span>' + clImg(P[id], false, false) + '<b>Lv\u00a0' + b + '</b><small>vorher ' + a + '</small></span>' : '').join('') + '</div></div>' + clRegionNeu(r), true, '<button class="pri" id="clAnkunft">Weiter</button>');
}
const clReisePop = n => clPopSet('<div class="enc regA"><p class="k">Champion besiegt</p><p class="h">Nächstes Ziel: ' + CL.REGIONEN[n] + '</p><p class="muted">Mach hier in Ruhe alles fertig. Auf der Reise werden alle Level halbiert, auch die der Gegner.</p></div>', false, '<button class="pri" id="clReise">Weiterreisen</button>');
let clReist = false, clFilmZu = null; // clReist: Film läuft oder die neue Arena lädt, die Arena darunter steht so lange still. clFilmZu: beendet den Film
async function clReise(s, r) {
  if (clReist || !CL.reiseDran(r)) return;
  const n = CL.reiseZiel(r), film = CL_FILM[n] && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(KI.an && btSpeed === 2), warte = ms => new Promise(ok => setTimeout(ok, ms)), bild = () => new Promise(ok => requestAnimationFrame(ok));
  clReist = true; if (arena) arena.stop();
  clElStart('i-film', film ? '<i class="ld"></i><video muted playsinline preload="auto"></video>' : '', 1e9, {}, null);
  const el = $('clEl'), lauf = clElN, da = () => lauf === clElN && !el.hidden; // false: Cardlocke wurde verlassen, die Reise beginnt dann beim nächsten Mal von vorn
  try {
    if (film) await clFilm(n, el.querySelector('video'));
    if (!da() || cur !== s || s.cardlocke !== r) return;
    await warte(film ? 500 : 300); if (!da()) return; // das letzte Bild bleibt stehen, bis die neue Arena fertig ist
    if (!CL.reisen(r, Math.random)) return;
    clMsg = null; clLog('🚄 Reise nach ' + CL.REGIONEN[n] + '. Alle Level wurden halbiert.', 'gain'); halleMerken(s); save();
    const id = clArenaId(); await Promise.race([ArenaArt.vor(id), warte(15000)]); if (!da()) return;
    clReist = false; clPopHold = Date.now() + 60000; clRender(); // Arena und Anzeigen stehen jetzt unter dem Film, das Pop-up wartet
    for (let i = 0; i < 40 && !clIdleKey.startsWith(id); i++) await warte(50);
    await bild(); await bild(); if (!da()) return;
    $('clx').classList.remove('elOn'); el.classList.add('aus'); await warte(1500);
  } finally { clReist = false; if (clPopHold > Date.now()) clPopHold = 0; if (da()) clEliteOff(); if (clOn() && !clFightOn) clRender(); }
}
async function clFilm(n, v) { // endet mit dem Film, beim Tippen, ohne Netz oder wenn Cardlocke verlassen wird
  v.muted = true; const t0 = Date.now(), zu = new Promise(ok => { clFilmZu = tipp => { if (!tipp || Date.now() - t0 > 1000) ok(); }; v.onended = v.onerror = ok; }); // ein Doppeltipp auf den Knopf überspringt nichts
  await Promise.race([zu, (async () => {
    const u = await Promise.race([clFilmLade(n), new Promise(ok => setTimeout(ok, 20000))]); if (!u) return;
    const voll = new Promise(ok => { v.oncanplaythrough = ok; setTimeout(ok, 3000); }); v.src = u; await voll;
    try { await v.play(); v.previousElementSibling?.remove(); } catch (e) { console.warn('Film', e); return; }
    await new Promise(ok => setTimeout(ok, 60000)); // Notbremse, falls er hängen bleibt
  })()]);
  clFilmZu = null; v.pause();
}
const clArenaTags = ar => (ar.fall ? 'Absturz am Rand' : 'Wände, kein Absturz') + ' · ' + ar.tags + (ar.kb ? ' · rutschig' : ''); // Kurzbeschreibung, nur am Wegekreuz (v280: nicht mehr vor Kämpfen); alle Besonderheiten und das Wetter stehen im Menü
const clWxLine = k => { const W = k && Battle.AR.WEATHER[k]; return W ? '<p class="ar">' + W.em + ' <b>' + esc(W.l) + '</b> · ' + esc(W.d) + '</p>' : ''; }; // anhaltendes Wetter
const clWxInfo = ar => '<li>' + (ar.wx ? 'Wetter (' + Math.round(ar.wx.p * 100) + ' % je Kampf): ' + ar.wx.k.map(k => Battle.AR.WEATHER[k].l).join(', ') + '. Es bleibt, bis es nach einem Kampf aufhört (' + Math.round(CL.WX_END * 100) + ' %).' : 'Hier gibt es kein Wetter.') + '</li>';
const clArenaInfo = ar => '<h4>' + ar.em + ' ' + esc(ar.n) + '</h4><ul class="mvInfo"><li>' + (ar.fall ? 'Absturz am Rand' : 'Wände am Rand, kein Absturz') + '</li>' + ar.feat.map(x => '<li>' + /* hier brennt meist Gras und friert Wasser */ Effekte.mark(esc(x), ['brand', 'frost', 'gift']) + '</li>').join('') + clWxInfo(ar) + '</ul>' + (ar.ev ? '<p class="muted" style="font-size:12px">Beim Betreten ist jedes Element nur zu 50 % da. Was zerstört wird, wächst zwischen den Kämpfen zum Teil nach.</p>' : '');
let clPopHold = 0; // nach einem Kampf: erst das Sieg-/Niederlage-Banner, dann das Pop-up
$('clPop').addEventListener('error', e => { // Eventkarte lädt nirgends: Zeichnung zeigen
  const t = e.target, d = t.dataset || {}; if (t.tagName === 'IMG' && d.evart) { if (d.en) { t.src = d.en; delete d.en; return; } t.outerHTML = d.evart === 'fossil' ? ClArt.cardBack() : ClArt.eventArt(d.evart); clPopFit(); }
}, true);
$('clPop').addEventListener('error', e => { // Karte des Arenaleiters lädt nirgends (auch kein Ersatz aus bilder.js): Emoji zeigen
  const t = e.target; if (t.tagName !== 'IMG' || !t.dataset.em) return;
  const d = document.createElement('div'); d.className = 'evEm'; d.textContent = t.dataset.em; t.replaceWith(d); clPopFit();
}, true);
function clPopSet(html, reveal, foot) { // Pop-up in der Mitte über der Arena; reveal = überraschender Auftritt; foot = Knopf, der unten stehen bleibt
  const pop = $('clPop'), wait = clPopHold - Date.now(), all = html + (foot || '');
  if (html && wait > 0) { pop.hidden = true; clEvBg(); clearTimeout(clPopSet.to); clPopSet.to = setTimeout(() => clOn() && clRender(), wait + 20); return; }
  const neu = all !== clPopHtml; if (neu) { pop.innerHTML = html ? '<div class="scr"><div class="ci">' + html + '</div></div>' + (foot ? '<div class="pfoot">' + foot + '</div>' : '') : ''; clPopHtml = all; }
  pop.hidden = !html; clEvBg();
  pop.classList.toggle('ruhe', neu); clPopFit(); if (all.includes('"pgC"')) clPgMal(pop); if (neu && all.includes('data-fok')) clFoMal(pop); pop.classList.remove('ruhe'); // ruhe: neuer Inhalt wird ohne laufende Effekte ausgemessen (viel schneller), danach starten sie
  pop.classList.toggle('reveal', !!(html && reveal));
}
// Animatic im Booster: von wo die große Karte losfliegt (Bild der kleinen) und wie weit die Karten bis dahin höher liegen (Mitte). Alles in Prozent, damit der Zoom egal ist
function clAniFlug(pop) { // offset…: Lage ohne laufende Animationen, stimmt also auch mitten im Aufdecken
  const k = pop.querySelector('.pick.op'), g = k?.querySelector('.aniBig'), q = k?.querySelector('.sp.ani .clCard .aniWrap'), ci = k?.parentElement; if (!g || !q) return;
  const lage = el => { let x = 0, y = 0; for (let e = el; e && e !== ci && ci.contains(e); e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; if (e !== el) { x += e.clientLeft; y += e.clientTop; } } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
  const a = lage(g), b = lage(q), o = lage(k.querySelector('.aniKicker')), y = lage(k.querySelector('.pk')), set = (n, v) => ci.style.setProperty(n, v); if (!a.w || !a.h || !b.w) return;
  set('--te', k.style.getPropertyValue('--te')); set('--fx', ((b.x + b.w / 2 - a.x - a.w / 2) / a.w * 100).toFixed(1) + '%'); set('--fy', ((b.y + b.h / 2 - a.y - a.h / 2) / a.h * 100).toFixed(1) + '%');
  set('--fs', (b.w / a.w).toFixed(3)); set('--sy', y.y >= o.y + o.h - 1 ? (-o.h / 2 / ci.offsetHeight * 100).toFixed(1) + '%' : '0%'); // Querformat: Karten liegen daneben, nichts rückt
}
// Pop-ups und Info-Fenster ohne Scrollen: Inhalt so groß wie möglich (Zoom). Reicht der Platz nicht, wächst das Fenster:
// Stufe 1 über Schaden und Trainerkarte, Stufe 2 auch über Leiste und Team. Erst danach wird der Inhalt kleiner.
let clPopLv = 0, clShLv = 0;
function clZoomFit(el, min, max) { // größter passender Zoom zwischen min und max, sonst 0 (dann steht min)
  const sc = el.querySelector('.scr'), ft = el.querySelector('.pfoot'); if (!sc) return 1;
  let last = 0; const fits = i => { const z = last = i / 20; sc.style.zoom = z; if (ft) ft.style.zoom = z; el.style.setProperty('--cw', Math.min(1, z)); return sc.scrollHeight <= sc.clientHeight + 1 && sc.scrollWidth <= sc.clientWidth + 1; };
  let lo = Math.round(min * 20), hi = Math.round(max * 20); // jede Probe rechnet das ganze Layout neu: erst die Enden, dann halbieren statt alle Größen durchzugehen
  if (fits(hi)) return hi / 20; if (!fits(lo)) return 0;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (fits(m)) lo = m; else hi = m; }
  if (last !== lo / 20) fits(lo);
  return lo / 20;
}
function clPopFit() {
  const pop = $('clPop'), mid = $('clMid'), X = $('clx'), tr = X.classList.contains('trPick'); /* Trainerwahl scrollt selbst, kein Zoom */ clPopLv = 0; mid.dataset.lv = 0;
  const evx = !pop.hidden && pop.querySelector('.evx');
  if (evx) { // Event-Szene: ganze Höhe, die Karte behält ihren Platz, nur Text und Auswahl werden bei wenig Platz kleiner
    clPopLv = 2; mid.dataset.lv = 2; const b = evx.querySelector('.evBody');
    for (let z = !b.querySelector('.evTeam') ? 1.2 : X.classList.contains('low') ? 0.85 : X.clientWidth < 360 ? 0.8 : 1; z > 0.58; z -= 0.05) { b.style.zoom = z; if (b.scrollHeight <= b.clientHeight + 1) break; }
    clEvFx(evx);
  } else if (!pop.hidden) {
    pop.classList.add('fit'); // Effekte beim Kartenöffnen zählen nicht zur Größe
    const st = X.classList.contains('wide') ? [[0, 1], [2, 0.6]] : [[0, 1], [1, 0.9], [2, 0.6]];
    if (!tr) for (const [lv, min] of st) { clPopLv = lv; mid.dataset.lv = lv; if (clZoomFit(pop, min, pop.querySelector('.hainP,.wegP .evWays') ? 1 : 1.2)) break; }
    pop.classList.remove('fit'); clAniFlug(pop);
  }
  clLvShow();
}
function clSheetFit() {
  const el = $('clSheet'), wide = $('clx').classList.contains('wide'); clShLv = 0; el.dataset.lv = 0;
  if (!el.hidden) {
    if (clSheet?.k === 'log') { if (!wide) clShLv = el.dataset.lv = 1; } // Verlauf: so hoch wie möglich, darf scrollen
    else if (wide) { if (!clZoomFit(el, 0.8, 1.1)) { el.dataset.lv = 1; el.style.width = Math.min($('clx').clientWidth - 28, Math.max(500, el.offsetWidth)) + 'px'; clZoomFit(el, 0.6, 1.1); } } // zu wenig Höhe: breiter und zweispaltig
    else if (!clZoomFit(el, 1, 1.15)) { clShLv = el.dataset.lv = 1; const du = clSheet?.k === 'duel'; if (!clZoomFit(el, du ? 0.9 : 0.6, 1.1) && du) { clShLv = el.dataset.lv = 2; clZoomFit(el, 0.6, 1.1); } } // Team vor dem Arenakampf: notfalls auch über Leiste und Team
  }
  clLvShow();
}
function clLvShow() { // was unter einem gewachsenen Fenster läge, ausblenden
  const X = $('clx'), sh = !$('clSheet').hidden && !X.classList.contains('wide'), lv = sh ? clShLv : $('clPop').hidden ? 0 : clPopLv;
  X.classList.toggle('pl1', lv >= 1); X.classList.toggle('pl2', lv >= 2);
}
// Eventbilder: echte Trainer-Karten mit Bild über die ganze Karte (Serie/Set/Nummer bei TCGdex, je Event wird eine gelost). Deutsch, wenn es das Bild gibt, sonst englisch (bilder.js). Lädt keins, kommt die Zeichnung.
// Events ohne wirklich passende Karte zeigen die Sache selbst: Glücksrad, Boosterpack, Kristall, Portal, Beeren, Item
const EV_CARDS = {
  shop: ['xy/xy2/105', 'swsh/swsh4/185'], // Pokémon-Center-Dame
  daycare: ['sm/sm3.5/73', 'swsh/swsh3/188'], // Pokémon-Züchterin, Fürsorgliche Pokémon-Züchter
  rocket: ['sm/sm115/68'], // Jessie & James
  dig: ['sm/sm7/168'], // Expedition ins Unterirdische
  alph: ['hgss/hgss3/76'], // Alph-Ruinen
  apri: ['sm/sm7/161'], // Aprikoko-Hersteller
  angeln: ['sv/sv08/198'], // Barschwa
  tanz: ['sv/sv04/151', 'swsh/swsh12/141', 'sm/sm1/102', 'xy/xy5/115', 'bw/bw7/115'], // Pandir
  plant: ['sm/sm12/269'], // Kraftwerk (goldene Karte mit Voltobal)
  fossil: ['sv/sv03.5/153', 'sv/sv03.5/152', 'sv/sv03.5/154'], // Antikes Helixfossil, Domfossil, Antiker Altbernstein (Jan, 31.12.2026: Fossilkarten aus dem Spiel); hier für die Urlauberin
  trader: ['base/base1/77'], // Pokémon-Händler (Base Set), Wunsch des Nutzers; Bild nur englisch
  safari: ['sv/sv03.5/115'], legend: ['sv/sv03.5/150'], flunschlik: ['swsh/swsh1/132'], weg: ['sv/sv02/109'] // nur für die Auswahl der Urlauberin
};
// Trainer mit Bild über die ganze Karte für Rivalenkämpfe und Giovannis Fund; ohne Eintrag gilt die normale Trainerkarte
const TR_FULL = { achromas: 'bw/bw8/135', lola: 'sm/sm3/142', pepper: 'sv/sv01/235', heiko: 'xy/xy6/107', bromley: 'sm/sm3/143', rocko: 'sv/sv09/179', volkner: 'sm/sm5/156', marinus: 'sm/sm6/129', breeder: 'sm/sm3.5/73', fire: 'me/me02/119', sabrina: 'sm/sm9/181', grusha: 'sv/sv02/268', janina: 'sv/sv06.5/088', jasmin: 'sm/sm9/177', siegfried: 'swsh/swsh12/192', nurse: 'swsh/swsh4/185', norman: 'sv/sv04/237', nio: 'swsh/swsh4/179', koga: 'sm/sm10/211', oak: 'sm/sm12/233', giovanni: 'sv/sv03.5/204' };
const clFullSrc = k => TR_FULL[k] ? 'https://assets.tcgdex.net/de/' + TR_FULL[k] + '/high.webp' : CL.rivalOf(k).img, clFullImg = k => clTrImg(k, clFullSrc(k));
// Anzeigetafel im Champion-Stadion (arena-champion.js): links der Champion, rechts der Spieler, ohne Trainer nur der Name
const clTafel = r => { if (!r?.gym?.champ) return null; const g = CL.gymOf(r.gym), k = CL.trainerOf(r) && r.trainer; return { l: { name: g.name, img: g.img }, r: { name: nameRein(r.name) || nameRein(cur?.shared?.me) || namenLesen()[0] || 'Spieler', img: k ? clFullSrc(k) : '', hinten: k ? TR_HAND[k] : null } }; };
const GEIST_COL = '#54cfc0';
const EL_COL = { delion: '#ff6a2a', troy: '#2ee6a4', wassili: '#25d0dc', diantha: '#ff7ec0', saverio: '#c45cff', zyrus: '#7a5cff', natural: '#49b4ff', marc: '#ff5a2a', adrian: '#2a9cff' }; // Farben der Elite-Rivalen
// Hintergrund-Effekt je Szene (evfx.js): Name und zweite Farbe
const EV_FX = { tanz: ['party', '#ffb06a'], tanzUp: ['level', '#ffd0a0'], angeln: ['aqua', '#bfe8ff'], safari: ['leaf', '#ffe07a'], delion: ['arena', '#ffd98a'], troy: ['kristall', '#d8fff0'], wassili: ['becken', '#c8b4ff'], diantha: ['spiegel', '#ffe6a8'], saverio: ['bizarr', '#ffd676'], fusion: ['clash', '#ffffff'], champ: ['champ', '#8c9dff'], shop: ['heal', '#ffffff'], trader: ['trade', '#f0a83c', '#3f9bf0'], wonder: ['portal', '#7a8cff'], snatch: ['rocket', '#ffd0a0'], wheel: ['party', '#ff6ac0'], wheelBad: ['dark', '#ff2f4a'], slot: ['slot', '#3fd8ff'], booster: ['pack', '#ffffff'], glow: ['gold', '#fff0b0'], find: ['gold', '#fff0b0'], egg: ['leaf', '#c8f0a0'], eggUp: ['legend', '#a8f0b0'], plant: ['plant', '#8fe8ff'], plantOn: ['plantOn', '#ffffff'], dig: ['cave', '#ffcf8a'], jirachi: ['meteor', '#ffe9b0'], gts: ['light', '#bfe6ff'], gtsT: ['trade', '#ffc64a', '#3f9bf0'], gran: ['cave', '#ffcf8a'], zob: ['cave', '#c9a0ff'], alph: ['alph', '#ffcf8a'], apri: ['leaf', '#ffb45a'], alphOn: ['psi', '#7fd8ff'], fossilDa: ['legend', '#9ff4ff'], auftrag: ['desk', '#ffcf8a'], daycare: ['sky', '#ffffff'], berries: ['leaf', '#c8e85a', '#5fc25a'], rocket: ['rocket', '#ffd0a0'], rival: ['clash', '#2f74ff', '#ff3a30'], zyrus: ['zerr', '#ff2f5e'], natural: ['truth', '#ff8a3a'], marc: ['magma', '#ffd257'], adrian: ['aqua', '#bfe8ff'], geist: ['geist', '#c9b8ff'], flunschlik: ['bolt', '#ffffff'], legend: ['legend', '#8ab8ff'], choice: ['light', '#ffffff'], candy: ['level', '#bfe6ff'], cross: ['sky', '#ffffff'], stone: ['gem', '#ffffff'],
  fire: ['fire', '#ffd257'], water: ['water', '#9fe4ff'], grass: ['leaf', '#c8e85a'], electric: ['bolt', '#ffffff'], psychic: ['psi', '#ff7ab8'], fighting: ['fight', '#ffcf8a'], dark: ['dark', '#c090ff'], metal: ['metal', '#e8f0ff'], dragon: ['dragon', '#4f7cf0'], normal: ['light', '#ffffff'], fairy: ['fairy', '#a88af5'], ice: ['light', '#ffffff'] };
// Items in Events: das Wichtigste in wenigen Worten. Die genaue Wirkung steht in den Karteninfos
const IT_GRUND = { dice: 'Keine Attacke trifft mehrmals.', scope: 'Keine Attacke ist ein Geschoss, eine Kugel oder ein Strahl.', wide: 'Keine Attacke ist eine Fläche oder Zone.', glass: 'Keine Attacke ist ein Strahl.', evolith: 'Es kann sich nicht weiterentwickeln.', valor: 'Der Träger ist selbst ex, GX oder V.' }; // warum ein Item gerade nichts bringt
for (const k in CL.ITEMS) if (CL.ITEMS[k].tafel) IT_GRUND[k] = 'Keine Attacke hat diesen Typ.';
const clNutzt = CL.nutzt; // bringt das Item diesem Pokémon etwas?
const clItD = (k, f) => eff(CL.ITEMS[k].d) + (clNutzt(k, f) ? '' : '. <b>Wirkt gerade nicht:</b> ' + IT_GRUND[k]);
const IT_SHORT = { valor: '+30 % Schaden gegen ex, GX und V', luxbomb: 'Explodiert beim ersten Nahkampftreffer', stretcher: 'Bringt es bei 10 % KP auf die Bank', wide: 'Flächen und Zonen sind 20 % größer', glass: 'Strahlen: +50 % Schaden, 20 % breiter, laden doppelt so lange', choice: '+40 % Schaden, aber nur die erste Attacke', dice: '2 Treffer mehr bei Mehrfach-Attacken', evolith: '+25 % KP, wenn es sich noch entwickeln kann', vest: '−25 % erlittener Schaden durch Geschosse und Strahlen', shell: 'Heilt 5 % des verursachten Schadens', doll: 'Setzt unter 30 % KP eine Puppe vor sich', armor: 'Startet mit einem Schild', leftovers: 'Heilt jede Sekunde 2 % KP', heart: 'Ein Leben mehr', focus: 'Übersteht einen tödlichen Treffer', berry: 'Heilt 20 % bei wenig KP', sitrus: 'Heilt 30 % unter 40 % KP', lum: 'Entfernt Gift, Brand und Co.', ganlon: '3 s −50 % erlittener Schaden unter halben KP', liechi: '5 s +50 % Schaden bei wenig KP', salac: 'Doppelt so schnell bei wenig KP', lansat: '3 Volltreffer bei wenig KP', leppa: 'Alle Attacken sofort bereit bei wenig KP', lifeorb: '+20 % Schaden, kostet etwas KP', belt: '+20 % Schaden bei Typvorteil', luckyegg: '+1 Erfahrung je K.o.', helmet: 'Nahkämpfer verletzen sich', heavy: 'Kein Rückstoß, Ausholen läuft immer weiter', barb: '50 % Chance auf Gift bei Treffern, bei Flächen 25 %, je Tick 5 %', cloak: '10 % Chance auszuweichen', metronome: '+5 % Schaden je Attacke', lens: '5 % Volltreffer-Chance, Strahlen 10 %', areaguard: '−33 % erlittener Schaden durch Flächen', boots: 'Doppelt so schnell, nie verlangsamt', bigroot: '+30 % Heilung', bomb: '10 % Chance auf Explosion bei Treffern, je Tick 5 %', hammer: '+20 % Schaden mit Hammer-Attacken', plate: '−20 % erlittener Schaden, aber 10 % langsamer', eject: 'Springt bei wenig KP einmal weit weg', souldew: 'Jedes K.o. heilt 15 % KP', glove: '+20 % Schaden mit Schlag-Attacken', smoke: 'Wird 3,5 Sekunden nicht angegriffen', bond: '−10 % erlittener Schaden für dein nächstes Pokémon daneben', bait: 'Lockt Gegner an, verlangsamt Nahkämpfer' };
for (const k in CL.ITEMS) if (CL.ITEMS[k].tafel) IT_SHORT[k] = '+12 % Schaden mit ' + CL.ITEMS[k].atk + '-Attacken, ändert den Typ von Arceus';
const clItShort = k => esc((IT_SHORT[k] || CL.ITEMS[k].d).replace(/(\d) %/g, '$1\u00a0%')) + (/beere$/.test(CL.ITEMS[k].n) || CL.ITEMS[k].weg ? ' <em>einmalig</em>' : '');
const clItKurz = k => Effekte.mark(clItShort(k)); // mit antippbaren Effekten
const clEvCard = (path, type) => '<img alt="" data-evart="' + type + '" src="https://assets.tcgdex.net/' + (/^base/.test(path) ? 'en' : cur?.lang || 'de') + '/' + path + '/high.webp">'; // das Base Set gibt es dort nur englisch: gleich das große Bild nehmen
function clEvArt(e, type = e.type) { // e.card: gelostes Bild, bleibt während des Events gleich
  const L = EV_CARDS[type] || []; if (!L.length) return ClArt.eventArt(type);
  if (!L.includes(e.card)) { if (e.type !== type) return clEvCard(L[0], type); e.card = L[Math.floor(Math.random() * L.length)]; save(); }
  return clEvCard(e.card, type);
}
// Kleines Bild für die Auswahl der Urlauberin
const clEvThumb = (e, k) => EV_CARDS[k] ? clEvArt(e, k) : '<span class="evObj">' + ({ slot: () => '<span class="slTh">' + ['up2', 'up2', 'up2'].map(k => '<i>' + ClArt.slotSym(k) + '</i>').join('') + '</span>', wheel: () => Rad.mini(CL.wheelPlus(cur?.cardlocke)), booster: () => clEvPack(), wonder: () => ClArt.cardBack(), stone: () => ClArt.stone('Fire'), schmiede: () => ClArt.stone('Psychic'), gts: () => '<canvas class="gtsG" width="300" height="300"></canvas>', trick: () => '<span class="evTuer">' + [0, 1].map(k => '<img alt="" src="' + ArenaHD.kit.TRICKHAUS.bild(0, 1, k) + '">').join('') + '</span>', attack: () => ClArt.boostIcon({ k: 'tm' }, 'tmDisc', '#9d7bff'), berries: () => ClArt.itemIcon('sitrus'), find: () => ClArt.itemIcon('claw') }[k] || (() => ClArt.eventArt(k)))() + '</span>';
const clEvPack = (glow, pk) => '<span class="evPack' + (glow || pk === 'gold' ? ' glow' : '') + '"><span>' + ClArt.packTop(pk === 'gold') + '</span><span>' + ClArt.packBody(!glow && !pk, pk === 'gold') + '</span></span>';
// Flunschliks Rache: Bild ist eine zufällige Flunschlik-Karte (deutsche Kartenliste, sonst englisch „Stunfisk“)
let clFlunP = null;
function clFlunArt(r, e) {
  if (e.img) return '<img alt="Flunschlik" src="' + esc(e.img) + '">';
  if (!clFlunP) clFlunP = Promise.all(['de', 'en'].map(l => getAllCards(l).catch(() => null))).then(([de, en]) => {
    const find = (all, re) => all ? all.list.filter(c => c.image && re.test(c.name || '')) : [];
    const a = find(de, /flunschlik/i); return a.length ? a : find(en, /stunfisk/i);
  });
  clFlunP.then(list => {
    if (!list.length) { clFlunP = null; return; }
    if (e.img) return; e.img = list[Math.floor(Math.random() * list.length)].image + '/low.webp'; e.img = Bilder.gross(e.img); save();
    if (r.event === e && cur?.cardlocke === r) clRender();
  });
  return clEvCard(EV_CARDS.flunschlik[0], 'flunschlik'); // bis die Kartenliste da ist
}
// Events (v278): Szene über den ganzen Bildschirm statt Kasten. Oben die Bühne mit der ganzen Karte (nichts liegt darüber), darunter Titel, ein Hauptsatz und die Auswahl. Hintergrund je Event: #evBg
const clEvFig = (img, name, sub, cls) => '<figure class="evFig' + (cls ? ' ' + cls : '') + '"><div class="evCard">' + img + '</div>' + (name || sub ? '<figcaption>' + (name ? '<b>' + name + '</b>' : '') + (sub ? '<span>' + sub + '</span>' : '') + '</figcaption>' : '') + '</figure>';
const clEvPoke = (c, o, tag, cls) => clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani || o.animatic), esc(c.name), tag, cls);
// ev = Szene, col = Farbe, hero = Karte(n), key = der eine Satz, auf den es ankommt, sub = kleine Regel dazu, body = Auswahl und Knöpfe
const clEvScene = (ev, col, hero, title, key, sub, body, fx) => '<div class="evx" data-ev="' + ev + '" data-fx="' + (fx || ev) + '" data-col="' + col + '" style="--ec:' + col + '"><div class="evHero' + (hero.split('<figure').length > 2 ? ' two' : '') + (hero.includes('<figcaption') ? ' cap' : '') + '">' + hero + '</div><div class="evBody"><h3>' + title + '</h3>' + (key ? '<p class="evKey">' + key.replace(/(\d) %/g, '$1\u00a0%') + '</p>' : '') + (sub ? '<p class="evSub">' + sub + '</p>' : '') + body.replace(/(\d) %/g, '$1\u00a0%') + '</div></div>';
const clNeuBeere = (r, P, id) => { const m = CL.twoB(r) && [...r.team, ...(r.bank || [])].find(x => x.id === id), L = m ? [m.berry, m.berry2].filter(k => CL.ITEMS[k]) : []; return L.length ? '<br>' + L.map(k => ClArt.itemIcon(k, 'msgIco')).join('') + ' Es trägt: ' + L.map(k => esc(CL.ITEMS[k].n)).join(' und ') + '.' : ''; }; // Pepper: welche Beere das neue Pokémon mitbringt
const clTauschTxt = (P, m, k, alt) => ClArt.itemIcon(k, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' trägt jetzt ' + esc(CL.ITEMS[k].n) + (alt && alt !== k ? ' (statt ' + esc(CL.ITEMS[alt].n) + ')' : '') + '.';
// Fund am Wegesrand: dieselbe Szene, aber das Item liegt am gemalten Weg der Region (wegrand-1 bis -3.webp, Licht und 3D-Item in evfx.js)
const clWegBild = n => 'wegrand-' + ((n - 1) % 3 + 1) + '.webp';
const clWeg = (r, html, x) => html.replace('<div class="evx', '<div data-weg="' + CL.regionVon(r) + '"' + (x || '') + ' class="weg evx').replace('<div class="evBody"><h3>', '<div class="evBody"><p class="wegK">Am Wegesrand</p><h3>');
function clWegFx(x, b) {
  const tm = x.querySelector('.tmDisc'), ti = x.querySelector('.tiFig'), st = x.dataset.st, hero = (x.querySelector('.evHero') || tm).getBoundingClientRect(), f = (tm || ti || x.querySelector('.evItemFig svg, .evGem, .evEiB svg') || x).getBoundingClientRect(), item = tm ? 'tm' : ti && x.dataset.item;
  const m = Math.min(b.width, b.height), cx = (f.left + f.width / 2 - b.left) / b.width, cy = (f.top + f.height / 2 - b.top) / b.height, weit = $('clx').classList.contains('wide'), g = st ? Math.min(f.width, f.height) * 0.94 : 0, r = st ? g * 0.42 : f.width / 2;
  const ax = tm ? weit ? 0.2 : 0.5 : cx, ay = tm ? weit ? 0.5 : 0.3 : cy, bw = Math.max(2 * Math.min(ax, 1 - ax) * b.width, ay * b.height / 0.63) * 1.02 / b.width; // so breit, dass links und oben nichts fehlt
  return EvFx.show($('evFx'), { mode: st ? 'wegStein' : 'weg', bild: clWegBild(+x.dataset.weg), ax, ay, bw, r: tm ? 0 : r * (x.querySelector('.evEiB') ? 0.72 : 1) / m, item: item || undefined, sym: st ? ClArt.stoneTafel(st) : x.dataset.sym ? x.dataset.sym : '', pop: !!ti, i: f.width / 2, s: g / m, a: x.dataset.col, b: x.dataset.col2 || '#fff0b0', x: cx, y: cy, key: 'weg' + x.querySelector('h3')?.textContent });
}
const clEvBtns = (...b) => '<div class="evBtns">' + b.join('') + '</div>';
const clEvCols = n => n < 4 ? 3 : n < 5 ? 4 : n < 7 ? 3 : 4;
const clEvTile = (m, c, bank, mv) => '<span class="evT">' + clImg(c, m.shiny, false, m.animatic) + '</span><b>' + esc(c.name) + '</b><span class="evLv">' + (bank ? ClArt.ball('ballTag') : '') + '<span>Lv ' + m.level + '</span>' + [m.berry, m.berry2, m.item].filter(k => k && CL.ITEMS[k]).map(k => '<span role="img" aria-label="' + esc(CL.ITEMS[k].n) + '">' + ClArt.itemIcon(k) + '</span>').join('') + (clStil(m.style) ? '<span class="stIn" role="img" aria-label="Kampfstil ' + esc(clStilN(m.style)) + '">' + clStilIco(m.style) + '</span>' : '') + '</span>' + (mv ? '<span class="muted">' + mv + '</span>' : '');
function clEvTeam(s, attr, filter, moves) { // Team und Pokéball als ganze Karten zum Antippen
  const P = clPoolMap(s), r = s.cardlocke, L = [...r.team.map((m, j) => [m, j]), ...(r.bank || []).map((m, i) => [m, -1 - i])].filter(([m, j]) => !filter || filter(m, j));
  const mv = (m, c) => (Battle.isArceus(c) || CL.hasSecond(r, c) ? clFighter(s, m)?.moves.map(x => x.def.n) || [] : (CL.isMew(c) ? [null] : m.moves || [null]).map((_, i) => clMvVon(s, m, i))).map(esc).join(', ');
  return '<div class="evTeam" style="--n:' + clEvCols(L.length) + '">' + L.map(([m, j]) => { const c = P[m.id] || { name: m.id }; return '<button ' + attr + '="' + j + '">' + clEvTile(m, c, j < 0, typeof moves === 'function' ? moves(m) : moves && mv(m, c)) + '</button>'; }).join('') + '</div>';
}
function clEvBg() { // Hintergrund zur gerade sichtbaren Szene
  const x = $('clPop').hidden ? null : $('clPop').querySelector('.evx'), b = $('evBg'); b.hidden = !x; $('clx').classList.toggle('evOn', !!x);
  if (!x) { clFoInsel(false); return EvFx.hide(); }
  b.dataset.ev = x.dataset.ev; b.classList.toggle('weg', !!x.dataset.weg); b.style.backgroundImage = x.dataset.weg ? 'url(' + clWegBild(+x.dataset.weg) + ')' : ''; b.style.setProperty('--ec', x.dataset.col); const [h1, h2, h3] = (x.dataset.halves || '').split(','); b.dataset.n = x.dataset.n || ''; b.style.setProperty('--h1', h1 || ''); b.style.setProperty('--h3', h3 || h2 || ''); b.style.setProperty('--h2', h2 || h1 || '');
  $('clPop').style.setProperty('--t0', (-performance.now() / 1000).toFixed(2) + 's'); // die Karte wiegt beim Neuzeichnen weiter, statt zu springen
}
function clTiFx(x, b) { // Traineritem-Wahl: zwei Hälften mit je eigenem Licht und 3D-Item, die Blitznaht läuft leicht schräg dazwischen
  const L = [...x.querySelectorAll('[data-boost]')], O = cur?.cardlocke?.boost?.offer || []; if (!L.length || !O.length) return EvFx.hide();
  const R = L.map(e => e.getBoundingClientRect()), hoch = R.length > 1 && R[1].top > R[0].top + 4;
  const duo = L.map((e, i) => { const q = e.querySelector('.tiI').getBoundingClientRect(); return { ...clTiLook(O[+e.dataset.boost]), x: (q.left + q.width / 2 - b.left) / b.width, y: (q.top + q.height / 2 - b.top) / b.height, i: q.width / 2, tx: L.length > 2 && !hoch ? 0 : i % 2 ? -1 : 1, ty: L.length > 2 && !hoch ? 1 : 0 }; });
  const cut = R.length < 2 ? null : R.slice(1).map((q, i) => hoch ? [0.5, (R[i].bottom + q.top - 2 * b.top) / 2 / b.height, -0.075, 1] : [(R[i].right + q.left - 2 * b.left) / 2 / b.width, 0.5, 1, 0.09]);
  $('clx').classList.toggle('noFx', !EvFx.show($('evFx'), { duo, cut, key: 'boost' + (cur.cardlocke.boost.zwei ? '2' : '') + O.map(o => o.k + (o.t || o.s || o.move?.k || '')).join() }));
}
function clEvFx(x) { // Lichteffekt hinter der Karte, Mitte = Mitte der Bühne
  const b = $('evBg').getBoundingClientRect(); if (x.dataset.ev === 'boost' && b.width) return clTiFx(x, b);
  const Z = x.dataset.duo?.split(','), F = Z && [...x.querySelectorAll('.tiFig')].map(e => e.getBoundingClientRect());
  if (Z && b.width) { // Kraftwerk mit zwei Energien: zwei Hallenhälften, jede in der Farbe ihrer Energie
    const duo = Z.map((t, i) => { const L = clTiLook({ k: 'energy', t }), h = F[i]; return { mode: 'plantOn', item: 'energy', sym: L.sym, a: L.a, b: L.b, pop: true, i: h.width / 2, x: (h.left + h.width / 2 - b.left) / b.width, y: (h.top + h.height / 2 - b.top) / b.height }; });
    $('clx').classList.toggle('noFx', !EvFx.show($('evFx'), { duo, cut: [[(duo[0].x + duo[1].x) / 2, duo[0].y, 1, 0.09]], key: 'plant2' + Z })); return;
  }
  if (x.dataset.weg && b.width) { clFoInsel(false); $('clx').classList.toggle('noFx', !clWegFx(x, b)); return; }
  const f = EV_FX[x.dataset.fx], ti = x.querySelector('.tiFig, .tmDisc'), h = (ti || x.querySelector('.evHero'))?.getBoundingClientRect();
  clFoInsel(x.dataset.fx === 'fossil'); if (!f || !h || !b.width) return EvFx.hide();
  const ok = EvFx.show($('evFx'), { mode: f[0], item: ti && (ti.matches('.tmDisc') ? 'tm' : x.dataset.item || x.dataset.ev), sym: x.dataset.st ? ClArt.stoneTafel(x.dataset.st) : x.dataset.t ? ClArt.energySym(x.dataset.t) : '', pop: !!x.dataset.t, i: h.width / 2, a: f[2] || x.dataset.col, b: x.dataset.col2 || f[1], x: (h.left + h.width / 2 - b.left) / b.width, y: (h.top + h.height / 2 - b.top) / b.height, s: Math.min(h.width, h.height * 0.8) / Math.min(b.width, b.height), key: x.dataset.fx + x.querySelector('h3')?.textContent });
  $('clx').classList.toggle('noFx', !ok);
}
// Auftritt der Elite-Rivalen: läuft einmal über den ganzen Bildschirm, der Lichteffekt der Szene (evfx.js) liegt dahinter. Tippen überspringt.
// Die Karte steht dort, wo danach die Trainerkarte liegt (--x, --y, --h). Ohne Animation: „Bewegung reduzieren“ und KI auf Tempo ×2
let clElT = 0, clElN = 0, clElDanach = null; // clElDanach: was nach einem Auftritt ohne Event-Szene kommt (Entwicklung)
function clElite(cls, html, ms) {
  const el = $('clEl'), pop = $('clPop'), evx = pop.querySelector('.evx'), hero = pop.querySelector('.evHero'), X = $('clx').getBoundingClientRect();
  if (!evx || !hero || matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2) return;
  const h = hero.getBoundingClientRect(), c = hero.querySelector('.evCard')?.offsetHeight || h.height * 0.9;
  clElStart(cls, html, ms, { x: h.left + h.width / 2 - X.left, y: h.top + h.height / 2 - X.top, h: c, b: h.bottom - X.top, r: h.right - X.left }, evx);
}
function clElStart(cls, html, ms, G, evx) {
  const el = $('clEl'), n = ++clElN, set = (k, v) => el.style.setProperty(k, Math.round(v) + 'px');
  for (const k in G) set('--' + k, G[k]);
  el.className = cls; el.innerHTML = html; el.hidden = false; $('clx').classList.add('elOn'); clearTimeout(clElT);
  const go = () => { // erst schwarz, bis die Bilder da sind (höchstens 1,5 s)
    if (n !== clElN || el.hidden) return; el.classList.add('go'); if (evx) { EvFx.hide(); if (evx.isConnected) clEvFx(evx); } clElT = setTimeout(clEliteOff, ms);
  };
  Promise.race([Promise.all([...el.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.addEventListener('load', ok, { once: true }); }))), new Promise(ok => setTimeout(ok, 1500))]).then(go);
}
function clEliteOff() {
  const el = $('clEl'); if (el.hidden) return; clearTimeout(clElT); clElN++; el.hidden = true; el.className = ''; el.style.removeProperty('--ec'); el.style.removeProperty('--ec2'); el.innerHTML = ''; $('clx').classList.remove('elOn');
  const pop = $('clPop'); if (!pop.hidden) { pop.classList.remove('reveal'); void pop.offsetWidth; pop.classList.add('reveal'); } // danach kommt die Trainerkarte herein
  const f = clElDanach; clElDanach = null; if (f) f(); clFilmZu?.();
}
$('clEl').onclick = () => clReist || $('clEl').classList.contains('i-film') ? clFilmZu?.(true) : clEliteOff();
const elImg = c => '<img alt="" src="' + esc(Bilder.gross(c?.img || '')) + '">', elName = n => [...n].map((ch, i) => '<i style="--i:' + i + '">' + esc(ch) + '</i>').join('');
function clEliteIntro(e, P) { // sein Animatic-Pokémon erscheint, dann knallt der Name herein
  const E = CL.ELITE_RIVALS[e.tr], [a, ...L] = e.team.map(x => P[x.id]).filter(Boolean); if (!a) return;
  const trug = e.tr === 'natural' ? L.slice(0, 4).map((c, i) => '<span class="elTr" style="--i:' + i + '">' + elImg(c) + '</span>').join('') : ''; // N: Zoroark gibt sich erst für andere aus
  clElite('i-' + e.tr, '<i class="elV"></i><div class="elC"><div class="elF">' + elImg(a) + trug + '<b class="elS"></b></div></div><i class="elB"></i><div class="elT"><small>Elite-Rivale</small><b' + (E.n.length < 3 ? ' class="kurz"' : '') + '>' + elName(E.n) + '</b><span>' + esc(E.sub) + '</span></div>', 3700);
}
function clChampIntro(g, P) { // Champion: drei Klauenhiebe, sein erstes Pokémon (Cynthia: Knakrack) bricht heraus, sein Team fächert sich dahinter auf, dann der Name
  const C = CL.CHAMPS[g.champ], [a, ...L] = (g.team || []).map(x => P[x.id]).filter(Boolean); if (!a) return;
  clElite('i-champ i-' + g.champ, '<i class="elV"></i><div class="elC"><div class="elF">' + L.slice(0, 5).map((c, i) => '<span class="elFa" style="--i:' + i + '">' + elImg(c) + '</span>').join('') + elImg(a) + '<b class="elS"></b></div></div><i class="elB"></i><div class="elT"><small>' + esc(C.title) + '</small><b class="acht">' + elName(C.name) + '</b><span>' + esc(C.sub) + '</span></div>', 4500);
}
// Zyrus: Schatten greifen aus dem Riss nach deiner Karte und ziehen sie hinein
function clEliteZerr(c, m) {
  const arm = [[-22, 126, -92, 74], [24, 132, 104, 70], [-20, 160, -138, 128], [22, 166, 146, 122], [-12, 188, -112, 206], [14, 190, 120, 210]]; // Ende x, y und Bogen x, y, von der Rissmitte aus
  clElite('i-zerr', '<i class="elV"></i><div class="elP"><svg viewBox="-160 -20 320 200" aria-hidden="true">' + arm.map(([x, y, a, b], i) => '<path pathLength="1" style="--i:' + i + '" d="M0 0C' + a * 0.5 + ' ' + b * 0.2 + ' ' + a + ' ' + b + ' ' + x + ' ' + y + '"/><path pathLength="1" class="rot" style="--i:' + i + '" d="M0 0C' + a * 0.5 + ' ' + b * 0.2 + ' ' + a + ' ' + b + ' ' + x + ' ' + y + '"/>').join('') + '</svg><div class="elO">' + clImg({ ...c, img: Bilder.gross(c.img) }, m?.shiny) + '</div></div><i class="elB"></i><div class="elT"><small>Giratina zerrt</small><b class="lang">' + esc(c.name) + '</b><span>in die Zerrwelt!</span></div>', 3500);
}
// LEGENDE: die zwei Hälften verschmelzen. Erst die Szene mit der fertigen Karte, davor einmal der Auftritt
function clFusionPop(s, r, P) {
  const fu = r.fusion, c = P[fu.id], m = [...r.team, ...(r.bank || [])].find(x => x.id === fu.id); if (!c || !m) { CL.fuseOk(r); save(); return clRender(); }
  const f = clFighter(s, m), [a, b] = [f.ck, f.ck2].map(k => Battle.COL[k]), first = !fu.seen, bank = !r.team.includes(m);
  const typ = Battle.typesOf(c).map(t => '<span class="tchip"><i style="background:' + Battle.COL[Battle.TYPE_KEY[t]] + '"></i>' + esc(TYPE_DE[t] || t) + '</span>').join(' ');
  if (first) { fu.seen = true; save(); }
  clPopSet('<div class="ev">' + clEvScene('fusion', a, clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, false, m.animatic), '', '', 'foil'), esc(c.name), '<span class="fuTyp">' + typ + '</span>',
    'Beide Hälften sind jetzt eine Karte, <b>Level ' + m.level + '</b>' + (bank ? ', im Pokéball' : '') + '. Sie lernt Attacken beider Typen und hat beide Typ-Effekte.', '<div class="fuMv">' + f.moves.map(x => '<span class="mv"><i style="background:' + Battle.COL[x.k] + '"></i>' + esc(x.def.n) + '</span>').join('') + '</div>' + (fu.item ? '<p class="evSub">Beide trugen etwas: ' + fu.item.map(k => esc(CL.ITEMS[k].n)).join(' und ') + ' vergibst du gleich neu.</p>' : '') + clEvBtns('<button class="pri" id="clFusOk">Weiter</button>')).replace('data-col=', 'data-col2="' + b + '" data-col=') + '</div>', first);
  if (!fu.intro && !$('clPop').hidden) { fu.intro = true; save(); clFusionIntro(c, a, b); }
}
// Entwicklung aus der Kartenwahl, direkt über der Arena: Die alte Karte kommt aus der Auswahl in die Mitte, wird zu Licht, dreht sich immer schneller und ist dann die neue. Darüber steht nur „Entwicklung“. Tippen überspringt.
// Das nächste Pop-up wartet so lange (clPopHold). von: Bild der gewählten Karte, danach: läuft am Ende. false = keine Animation (Bewegung reduzieren, KI auf Tempo ×2)
const EVO_MS = 3300;
function clEvoIntro(alt, neu, m, m0, von, danach) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2) return false;
  const el = $('clEl'), X = $('clx').getBoundingClientRect(), wide = $('clx').classList.contains('wide'), h = Math.min(X.height * (wide ? 0.52 : 0.4), X.width * 0.86), x = X.width / 2, y = X.height * (wide ? 0.62 : 0.55), col = Battle.COL[Battle.TYPE_KEY[neu.type]] || '#3fdcb8', q = von?.getBoundingClientRect();
  const bild = (c, q, k) => '<div class="evoK ' + k + '">' + clImg({ ...CL.mitRar(c, q), img: Bilder.gross(c.img) }, q.shiny, true, q.animatic) + '</div>', wirbel = Array.from({ length: 16 }, (_, i) => '<i class="evoP" style="--a:' + (i * 22.5 + Math.round(Math.random() * 16)) + 'deg;--w:' + (0.25 + i % 8 * 0.13).toFixed(2) + 's"></i>').join('');
  const funken = Array.from({ length: 20 }, (_, i) => '<i class="fuP" style="--a:' + (i * 18 + Math.round(Math.random() * 12)) + 'deg;--d:' + (0.7 + Math.random() * 0.6).toFixed(2) + ';--hc:' + (i % 3 ? i % 2 ? '#8ff5dc' : col : '#fff') + '"></i>').join('');
  clPopHold = Date.now() + 1500 + EVO_MS; // Bilder laden (höchstens 1,5 s) und Ablauf
  clElDanach = () => { clPopHold = 0; if (danach) danach(); if (clOn() && !clFightOn) clRender(); };
  clElStart('i-evo', '<div class="elC"><i class="evoG"></i>' + wirbel + '<i class="fuR"></i><i class="fuR z"></i><div class="elF"><div class="evoD">' + bild(alt, m0, 'a') + bild(neu, m, 'n') + '<b class="evoL"></b></div><b class="fuG"></b></div>' + funken + '</div><b class="evoT">Entwicklung</b>', EVO_MS, { x, y, h, t: X.height - y + h / 2 });
  $('clx').classList.remove('elOn'); // Arena und Anzeigen bleiben sichtbar
  el.style.setProperty('--ec', col); el.style.setProperty('--vx', q?.height ? Math.round(q.left + q.width / 2 - X.left - x) + 'px' : '0px'); el.style.setProperty('--vy', q?.height ? Math.round(q.top + q.height / 2 - X.top - y) + 'px' : '0px'); el.style.setProperty('--vs', q?.height ? (q.height / h).toFixed(3) : 0.7);
  return true;
}
function clFusionIntro(c, a, b) { // beide Hälften schweben herein, kreisen, Energie springt über, dann schlagen sie zusammen
  const L = Battle.typesOf(c), blitz = [-60, 45, -10, 80, -85, 20, -40].map((x, i) => { let d = 'M' + x + ' -46'; for (let y = -30; y <= 46; y += 15) d += 'L' + Math.round(x + (Math.random() - 0.5) * 34) + ' ' + y; return '<path pathLength="1" style="--i:' + i + '" d="' + d + '"/>'; }).join('');
  clElite('i-fusion', '<i class="elV"></i><div class="elC"><i class="fuR"></i><i class="fuR z"></i><div class="fuW">' + (c.legende || []).map((u, i) => '<div class="fuH h' + i + '" style="--hc:' + (i ? b : a) + '"><span><img alt="" src="' + esc(Bilder.gross(u)) + '"></span></div>').join('') + '<svg viewBox="-100 -50 200 100" aria-hidden="true">' + blitz + '</svg></div>' +
    '<div class="elF">' + elImg(c) + '<b class="fuG"></b></div>' + L.map((t, i) => '<span class="fuE e' + i + '">' + ClArt.energy(t) + '</span>').join('') + Array.from({ length: 18 }, (_, i) => '<i class="fuP" style="--a:' + (i * 20 + Math.round(Math.random() * 14)) + 'deg;--d:' + (0.7 + Math.random() * 0.6).toFixed(2) + ';--hc:' + (i % 3 ? i % 2 ? a : b : '#fff') + '"></i>').join('') + '</div><i class="elB"></i><div class="elT"><small>Fusion</small><b class="lang">' + esc(c.name) + '</b><span>' + L.map(t => esc(TYPE_DE[t] || t)).join(' + ') + '</span></div>', 4600);
  $('clEl').style.setProperty('--ec', a); $('clEl').style.setProperty('--ec2', b);
}
// Geist aus der Ruhmeshalle: seine Trainerkarte, ohne Trainer sein stärkstes Pokémon
const clGeistBild = g => { const m = g.team[0], c = g.cards[m.id]; return CL.TRAINERS[g.tr] ? clFullImg(g.tr) : clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, false, m.animatic); };
function clGeistIntro(g) { // seine Pokémon steigen als Schemen aus dem Nebel, dann nimmt die Trainerkarte Gestalt an
  clElite('i-geist', '<i class="elV"></i><div class="elC">' + g.team.map((m, i, L) => '<span class="elGs" style="--i:' + i + ';--o:' + (i - (L.length - 1) / 2) + '"><img alt="" src="' + esc(g.cards[m.id].img) + '"></span>').join('') + '<div class="elF">' + clGeistBild(g) + '<b class="elS"></b></div></div><i class="elB"></i><div class="elT"><small>Ruhmeshalle</small><b class="lang">' + esc(g.name) + '</b><span>Auf Stufe ' + g.stufe + ' endete dieser Run.</span></div>', 3800);
}
// Kommt auf dieser Stufe ein Geist? Es zählen beendete Runs aus dem Gesamtranking (alle Geräte). Je Run der Ruhmeshalle wird einmal gewürfelt (r.gst), r.gstJa = Treffer, dessen Karten noch laden.
// true = Karten laden gerade, so lange warten. Ohne Netz kommt der normale Kampf
const geistKarten = new Map(), geistAus = new Set(); let clGeistLaedt = false;
// Platz 1 (bester beendeter Run): sein Geist kommt immer (Wunsch des Nutzers), auch wenn man die Stufe nach einer Niederlage noch mal erreicht
const geistEins = e => e === halleNetz.L.find(x => x.ende);
const GEIST_EINS_PAUSE = false; // true: Platz 1 hält sich auch an die 3 Stufen Pause nach einem Geisterkampf
const geistPlatz = e => halleNetz.L.filter(x => x.ende).indexOf(e) + 1; // Platz unter den beendeten Runs, wie bei geistEins
const geistRuns = (r, bis = 0) => halleNetz.L.filter(e => e.ende && e.stufe >= r.stage && e.stufe <= r.stage + bis && e.id !== r.halle && e.team.length && (geistEins(e) || !(r.gst || []).includes(e.id)) && !((GEIST_EINS_PAUSE || !geistEins(e)) && CL.geistRuht(r, e.stufe - r.stage)));
function clGeistKommt(s, r) {
  clGeistLaedt = false; if (CL.duel(r) || r.foes?.length || r.arenaChoice) return false;
  for (const e of geistRuns(r)) {
    const eins = geistEins(e); if (geistAus.has(e.id) && !(eins && r.gstNeu !== r.stage)) continue;
    if (eins) r.gstNeu = r.stage; // Platz 1: Laden auf dieser Stufe auf jeden Fall noch einmal versuchen
    const weiter = () => { r.gst = [...new Set([...(r.gst || []), e.id])]; delete r.gstJa; save(); };
    if (r.gstJa !== e.id) { if (!eins && Math.random() >= CL.geistChance(geistPlatz(e))) { weiter(); continue; } r.gstJa = e.id; save(); }
    const K = geistLade(s, e);
    if (K.cards) { const ok = CL.startGeist(r, e, K.cards); weiter(); if (ok) { if (eins) r.geist.eins = true; clLog(r.geist.name + ' steigt aus dem Nebel.', 'lose'); return false; } continue; }
    K.p.finally(() => { if (cur === s && s.cardlocke === r && clOn() && !clFightOn && r.phase === 'fight') clRender(); });
    return clGeistLaedt = true;
  }
  return false;
}
function geistVor(s, r) { for (const e of geistRuns(r, 1)) if (!geistAus.has(e.id)) geistLade(s, e); } // Karten schon eine Stufe vorher holen, damit man nicht wartet
function geistLade(s, e) {
  const key = s.lang + ':' + e.id; let K = geistKarten.get(key);
  if (!K) { geistKarten.set(key, K = {}); K.p = Promise.race([geistHole(s, e), new Promise((_, no) => setTimeout(() => no(new Error('Zeit')), 12000))]).then(c => { K.cards = c; }).catch(err => { console.warn('Geist', err); geistKarten.delete(key); geistAus.add(e.id); setTimeout(() => geistAus.delete(e.id), 6e4); }); }
  return K;
}
async function geistHole(s, e, L = CL.geistWahl(e)) { // Kartenwerte wie beim Kartenpool, auch für Karten, die nicht in den Sets der Session sind
  const P = clPool[s.lang] || {}, fest = CL.trainerCards(CL.geistTr(e)), out = {}, all = L.every(k => P[k.id]?.ik === 1) ? null : await getAllCards(s.lang).catch(() => null);
  const hol = async k => {
    if (Legende.ist(k.id)) { // verschmolzene LEGENDE: aus beiden Hälften
      const T = Legende.teile(k.id); await Promise.all(T.map(id => hol({ id }))); const [o, u] = T.map(id => out[id]); for (const id of T) if (!L.some(x => x.id === id)) delete out[id];
      if (o && u) out[k.id] = Legende.karte(o, u, Legende.adresse(k.id, s.lang)); return;
    }
    const da = P[k.id], fx = fest.find(c => c.id === k.id); if (da && !da.skip && da.ik === 1) return void (out[k.id] = Battle.sarFix({ ...da, id: k.id })); if (fx) return void (out[k.id] = { ...fx });
    const a = await fetch(API + 'en/cards/' + encodeURIComponent(k.id)); if (a.status === 404) return; if (!a.ok) throw new Error('Karte ' + a.status);
    const E = await a.json(), b = all?.list.find(c => c.id === k.id), c = poolRec(k.id, { name: b?.name || k.n, image: b?.image || E.image || 'https://' }, E); if (c.skip) return;
    const { ok, url } = b?.image || E.image ? await Promise.race([Bilder.finden(c.img), new Promise(f => setTimeout(() => f({}), 6000))]) : {}; c.img = ok === 1 ? url : k.img || c.img;
    out[k.id] = Battle.sarFix(c);
  };
  await Promise.all(L.map(hol));
  if (!Object.keys(out).length) throw new Error('keine Karten'); return out;
}
// Urlauberin: 2 Events zur Wahl
const EV_INFO = { trader: ['Pokémon-Händler', 'Tauscht eine Karte gegen eine ähnlich starke.'], stone: ['Entwicklungsstein', 'Du findest einen Stein.'], attack: ['Neue Attacke', 'Eine Karte kann eine Attacke lernen.'], wonder: ['Wundertausch', 'Eine Karte gegen eine zufällige.'],
  wheel: ['Glücksrad', 'Level, Item, Energie oder Totenkopf.'], slot: ['Glücksautomat', 'Karte rein, Hebel ziehen.'], shop: ['Pokémon-Center', 'Ein Item zur Auswahl.'], flunschlik: ['Flunschliks Rache', 'Ein Pokémon flüchtet.'], weg: ['Bäume im Weg', 'Da versperrt dir etwas den Weg.'], daycare: ['Pension', 'Eine Karte trainiert eine Weile auswärts.'], rival: ['Rivalenkampf', 'Ein Trainer fordert dich heraus.'], rocket: ['Team Rocket', 'Ein Überfall mit Kampf und Beute.'], booster: ['Gefundenes Booster', 'Sieht resealed aus.'],
  legend: ['Legendäre Begegnung', 'Ein legendäres Pokémon wartet.'], safari: ['Safari-Zone', 'Fang Pokémon im hohen Gras.'], trick: ['Trickhaus', 'Drei Räume voller Türen.'], berries: ['Beerenbaum', 'Drei Beeren für deine Pokémon.'], find: ['Item gefunden', 'Da liegt etwas am Weg.'], plant: ['Kraftwerk', 'Hier steckt noch eine Energie.'], gts: ['Globaler Tausch', 'Tausch mit einem anderen Spieler.'], schmiede: ['Edelsteine', 'Jemand hat es auf deine Steine abgesehen.'], alph: ['Alph-Ruinen', 'Ein zerbrochenes Steinbild.'], tanz: ['Pandirs Tanz', 'Tanz nach, und alle bekommen Erfahrung.'], apri: ['Aprikoko-Hersteller', 'Er hat einen Auftrag für dich.'], fossil: ['Fossil-Labor', 'Erweck ein Urzeit-Pokémon.'],
  angeln: ['Barschwa angeln', 'Ein seltener Fisch versteckt sich im See.'] };
const clLootTxt = (r, P, l) => !l ? '' : l.kind === 'stone' ? 'deinen ' + CL.STONES[l.type] : (CL.ITEMS[l.key]?.n || 'Item') + ' von ' + (P[l.id]?.name || '');
// Platz schon belegt: fragen, ob getauscht wird. m: Pokémon, alt/neu: Item-Schlüssel
const clSwapAskHtml = (P, m, alt, neu) => { const tasche = CL.ITEMS[alt].berry && CL.tascheFrei(cur?.cardlocke) > 0; const it = (k, x) => '<span class="' + x + '">' + ClArt.itemIcon(k) + '<b>' + esc(CL.ITEMS[k].n) + '</b><small>' + clItKurz(k).replace(/ <em>.*/, '') + '</small></span>', art = CL.ITEMS[neu].berry ? 'eine Beere' : 'ein Item';
  return '<p class="evKey evAsk"><b>' + esc(P[m.id]?.name || '') + '</b> hat schon ' + art + '. Tauschen?</p><div class="evSwap">' + it(alt, 'alt') + '<i aria-label="wird ersetzt durch">' + CL_SWAP + '</i>' + it(neu, 'neu') + '</div><p class="evSub">' + (tasche ? esc(CL.ITEMS[alt].n) + ' kommt in die Beerentasche.' : alt === neu ? 'Beide sind gleich.' : esc(CL.ITEMS[alt].n) + ' ist danach weg.') + '</p>' + clEvBtns('<button class="pri" data-swap="1">Tauschen</button>', '<button data-swap="0">Behalten</button>'); };
// Glücksautomat (v443): Karte steckt im Automaten, 3 Walzen, Hebel. now = gerade gezogen: Walzen laufen, danach wirkt der Effekt auf die Karte
const SLOT_TXT = { rip: ['Karte weg', 'Die Karte zerreißt und ist für immer weg.'], get swap() { const n = CL.neuPlus(cur?.cardlocke); return ['Wundertausch', 'Die Karte wird gegen eine zufällige getauscht. ' + (n ? 'Die neue hat ' + n + ' Level mehr.' : 'Das Level bleibt.')]; }, tm: ['Neue Attacke', 'Die Karte lernt eine zufällige Attacke.'], shiny: ['Schillernd', 'Die Karte schillert für immer und greift schneller an.'], up2: ['+2 Level', 'Die Karte steigt 2 Level auf.'], neulv: ['Neue Karten +1 Level', 'Alle Karten, die du ab jetzt bei der Kartenwahl oder sonst wo bekommst, haben 1 Level mehr. Gilt den ganzen Run.'], hp: ['+10 KP', 'Die Karte hat für immer 10 KP mehr.'], dmg: ['+5 Schaden', 'Die Karte macht für immer 5 Schaden mehr.'], item: ['Item', 'Die Karte bekommt genau das Item, das auf den Walzen steht.'],
  pack: ['Booster', 'Karten vom selben Typ. Du nimmst eine.'], energy: ['Energie', 'Schaltet einen Skill im Skilltree frei.'], tree: ['2 Skills', 'Schaltet sofort 2 zufällige Skills im Skilltree frei.'], get gold() { return ['Premium-Booster', 'Du nimmst eine Karte. Jede ist zu ' + Math.round(CL.lilaP(cur?.cardlocke) * 100) + ' % lila und zu ' + Math.round(CL.goldP(cur?.cardlocke) * 100) + ' % legendär.']; }, egg: ['Ei', 'Kommt in den Pokéball und schlüpft irgendwann auf deiner Reise.'], auftrag: ['Bonusauftrag', 'Ein zweiter Auftrag. Er läuft neben dem normalen und verfällt nicht. Immer nur einer zur Zeit.'],
  anim: ['Animatic', 'Die Karte lebt für immer: doppelte EP, 30 % weniger Abklingzeit und eine zweite Attacke, falls sie nur eine hat.'], foteil: ['Fossil-Teil', 'Ein Teil einer Fossilkarte, angefangene zuerst. Ab der Hälfte der Teile kannst du sie im Fossil-Labor wecken.'], kugel: ['Levelball oder Pokéball', 'Der Zufall entscheidet. Levelball: ' + CL.LBALL_UP + ' Level mehr für neue Karten bei der Kartenwahl. Pokéball: 1 Platz mehr im Pokéball.'] };
const clEiDa = voll => voll ? 'Dein Pokéball ist voll. Du wählst danach, wer Platz macht.' : 'Es liegt jetzt im Pokéball.'; // Ei gewonnen (Rad und Automat)
const clShSlot = () => '<h3>Symbole</h3><p class="muted slHint"><b>Jackpot:</b> Stehen oben, in der Mitte und unten je 3 gleiche, bekommst du alle drei Gewinne.</p><p class="muted slHint">Sonst gewinnen 3 gleiche in der mittleren Reihe. Alles außer Boostern, Energie, Skills, dem Ei, dem Bonusauftrag, Fossil-Teilen, den Bällen und dem Level für neue Karten wirkt auf die Karte im Automaten.</p><ul class="slInf">' + CL.SLOT.map(k => '<li><span>' + ClArt.slotSym(k, 'claw', cur?.cardlocke?.event?.en) + '</span><div><b>' + SLOT_TXT[k][0] + '</b>' + SLOT_TXT[k][1] + '</div></li>').join('') + '</ul><div class="clBtns"><button data-shx="1">Zurück</button></div>';
const clNeuLv = r => 'Alle neuen Karten kommen ab jetzt mit ' + CL.neuPlus(r) + ' Level mehr.';
const SLOT_REST = [['item', 'up2', 'pack'], ['dmg', 'gold', 'tm'], ['swap', 'hp', 'rip']]; // so steht der Automat vor dem ersten Zug
let clSlotBis = 0, clSlotLauf = null; // bis dahin laufen Walzen und Effekt, der Hebel ist gesperrt. clSlotLauf = {sp: Drehung, html}: Wird mittendrin neu gezeichnet (Karten nachgeladen …), bleibt genau dieses Bild stehen und die Walzen laufen weiter
function clSlotMachine(s, r, P, e, now) {
  const sp = e.spin, g = sp?.g || e.g || SLOT_REST, item = sp?.item || 'claw', rnd = () => CL.slotBild(Math.random), hot = now && g[0][1] === g[1][1], jack = sp?.win === 'jackpot', D = [1.5, 2.1, hot ? 4 : 2.7];
  const en = sp?.en || CL.evEnergy(r, Math.random), cell = k => '<span>' + ClArt.slotSym(k, item, en) + '</span>'; // Energietyp steht vor dem ersten Dreh fest
  const reels = g.map((c, i) => { const L = now ? [...c, ...Array.from({ length: 13 + i * 6 + (hot && i === 2 ? 10 : 0) }, rnd), ...(sp.from || SLOT_REST)[i]] : c; return '<div class="slR' + (hot && i === 2 ? ' hot' : '') + '"><div class="slS' + (now ? ' go' : '') + '" style="--n:' + (L.length - 3) + ';--d:' + D[i] + 's">' + L.map(cell).join('') + '</div></div>'; }).join('');
  return { D: D[2] + 0.35, html: '<div class="slBox"><div class="slTop"><b>Glücksautomat</b>' + '<i></i>'.repeat(12) + '</div><div class="slWin' + (jack ? ' jack' : '') + '">' + reels + '<i class="slLine' + (sp?.win ? ' win' : '') + '"></i>' + (jack ? '<i class="slLine win jO"></i><i class="slLine win jU"></i>' : '') + '</div>' +
    '<button class="slLev' + (now ? ' pull' + (clZug != null ? ' zug" style="--z:' + clZug : '') : '') + '" data-lever="1" aria-label="Hebel ziehen"' + (e.card && !e.wahl && !e.tm && !e.ask && !e.pack && (e.n || 0) < CL.slotN(r) ? '' : ' disabled') + '><i class="stk"></i><i class="hub"></i><i class="kug"></i></button>' };
}
// Hebel mit dem Finger ziehen: Die Kugel folgt dem Finger, unten rastet er ein und die Walzen laufen. --z = Stellung (1 oben, HEB_U unten)
const HEB_U = -0.64, HEB_WEG = 29.75 / 58; // Länge des Hebels als Anteil der Knopfhöhe
let clZug = null, clHebG = null, clHebZu = 0; // clZug: Stellung beim Auslösen, clHebG: laufender Griff, clHebZu: bis dahin zählt ein Tippen nicht (gehört noch zum Zug)
const clHebel = () => $('clPop').querySelector('.slLev:not(:disabled)');
$('clPop').addEventListener('pointerdown', e => { if (KI.an || e.button || !e.target.closest('[data-sm]') || !cur?.cardlocke) return; e.preventDefault(); clSmHau(cur, cur.cardlocke, e.timeStamp); }); // Amboss: der Moment des Aufsetzens zählt
$('clPop').addEventListener('pointerdown', e => {
  const el = e.target.closest?.('.slLev'); if (!el || el.disabled || e.button || clHebG || KI.an || Date.now() < clSlotBis) return;
  clHebZu = 0; clHebG = { id: e.pointerId, y: e.clientY, weg: el.getBoundingClientRect().height * HEB_WEG, z: 1, zieht: false, raste: 0 };
});
function clHebLos() { // auslösen wie der Knopf, der Hebel federt von seiner jetzigen Stellung zurück
  const z = clHebG.z, el = clHebel(); clHebG = null; clHebZu = Date.now() + 500; if (!el) return;
  navigator.vibrate?.(35); clZug = z.toFixed(3); try { el.click(); } finally { clZug = null; }
}
addEventListener('pointermove', e => {
  const g = clHebG; if (!g || e.pointerId !== g.id) return;
  const el = clHebel(), dy = e.clientY - g.y; if (!el) { clHebG = null; return; }
  if (!g.zieht) { if (Math.abs(dy) < 6) return; g.zieht = true; }
  g.z = Math.max(HEB_U, Math.min(1, 1 - dy / g.weg)); el.classList.remove('heim'); el.classList.add('zieh'); el.style.setProperty('--z', g.z.toFixed(3));
  const ra = Math.floor((1 - g.z) / (1 - HEB_U) * 5); if (ra > g.raste) navigator.vibrate?.(6); g.raste = ra;
  if (g.z <= HEB_U) clHebLos();
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => {
  const g = clHebG; if (!g) { if (Date.now() < clHebZu) clHebZu = Date.now() + 350; return; }
  if (e.pointerId !== g.id) return; if (!g.zieht) { clHebG = null; return; } // nur getippt: Der Klick löst aus
  if (ev === 'pointerup' && g.z < 0) return clHebLos(); // weit genug gezogen
  clHebG = null; clHebZu = Date.now() + 350; const el = clHebel(); if (!el) return; // zu wenig: federt zurück
  el.classList.replace('zieh', 'heim'); el.style.setProperty('--z', 1); setTimeout(() => el.classList.remove('heim'), 400);
});
$('clPop').addEventListener('click', e => { if (e.isTrusted && Date.now() < clHebZu) { e.stopPropagation(); e.preventDefault(); } }, true);
// Gewinn-Auftritt: Hintergrund, Farbe und Text je Symbol, abgespielt von jackpot.js
let clJpT = 0;
// 2 Skills gewonnen: gleich hinüber zum Skilltree, dort gehen sie von selbst nacheinander auf
const clTreeAuf = (r, e, sp) => { if (sp?.sk?.length && clOn() && !clFightOn && cur?.cardlocke === r && r.event === e && (e.spin === sp || e.spin?.jack?.includes(sp)) && !SkilltreeUI.an) clSkt(null, sp.sk); };
const JP_FX = { jackpot: ['champ', '#ffc52e', '#ff3fa8'], anim: ['pack', '#ff4fd8', '#5dffb0'], foteil: ['gold', '#c9a878', '#7df4ff'], kugel: ['light', '#ff5a3c', '#ffc62e'], rip: ['zerr', '#ff2038', '#ff6a2a'], swap: ['portal', '#e879c6', '#7a8cff'], shiny: ['pack', '#ff9ce8', '#ffffff'], up2: ['level', '#35d64a', '#d6ff7a'], neulv: ['level', '#3f9bf0', '#8dff86'], hp: ['heal', '#ff7a90', '#ffffff'], dmg: ['fire', '#ff6a1f', '#ffd257'], item: ['gold', '#f0b83c', '#fff0b0'], pack: ['pack', '#5aa2f2', '#ffffff'], energy: ['level', '#8fa4ff', '#ffffff'], tree: ['level', '#2fd6b8', '#c9a2ff'], gold: ['legend', '#ffc52e', '#fff3b0'], egg: ['leaf', '#6fd07a', '#c8f0a0'], auftrag: ['gold', '#e0b070', '#fff0c8'] };
const clBallTxt = (r, k) => k === 'ball' ? 'Jetzt ' + CL.bankPlatz(r) + ' Plätze im Pokéball.' : 'Neue Karten bei der Kartenwahl: +' + CL.LBALL_UP + ' Level.';
const clFoTeilTxt = (r, fot) => { const f = fot && CL.fossilTeile(r).find(f => f.k === fot[0]); return f ? foName(f.karte) + ': ' + f.da.length + ' von ' + f.n + ' Teilen' : ''; };
const clAnimTxt = sp => sp?.move ? 'Lernt ' + esc(clMvName(sp.move)) + ', doppelte EP.' : 'Doppelte EP, 30 % weniger Abklingzeit.';
const clJpPack = gold => '<span class="jpP"><span>' + ClArt.packTop(gold) + '</span><span>' + ClArt.packBody(false, gold) + '</span></span>';
const clJpFx = sp => sp.win === 'tm' ? [EV_FX[sp.move.k]?.[0] || 'bolt', Battle.COL[sp.move.k] || '#9d7bff', EV_FX[sp.move.k]?.[1] || '#ffffff'] : sp.win === 'energy' ? [EV_FX[TI_TYPE[sp.en]]?.[0] || 'level', SkilltreeUI.COL[sp.en]?.[0] || '#8fa4ff', SkilltreeUI.COL[sp.en]?.[1] || '#ffffff'] : JP_FX[sp.win];
// Name und Text eines Gewinns: {title, sub}. sp = Drehung oder eine Reihe des Jackpots, dann steht die Karte danach in sp.neu
function clJpTxt(s, r, P, e, sp) {
  const o = sp.old, oc = P[o.id], k = sp.win, idx = e.card ? CL.idxOf(r, e.card) : null, m = sp.neu || (idx == null ? null : CL.at(r, idx)), c = m && P[m.id], f0 = clFighter(s, o), f1 = m && clFighter(s, m), dmg = f => Math.round(f.dmg / Battle.DMG_SCALE);
  const [title, sub] = { anim: ['Animatic!', clAnimTxt(sp)], foteil: ['Fossil-Teil!', clFoTeilTxt(r, sp.fot)], kugel: [clBoostName({ k: sp.ball || 'ball' }) + '!', clBallTxt(r, sp.ball)], rip: ['Zerrissen!', esc(oc.name) + ' ist weg.'], swap: [c?.name || '', 'Gehört jetzt dir! Level ' + m?.level], tm: [sp.move ? clMvName(sp.move) : '', 'Neue Attacke! ' + esc(KEY_DE[sp.move?.k] || '') + ' ' + '★'.repeat(sp.move?.tier || 0)], shiny: ['Schillernd!', esc(oc.name) + ' greift jetzt schneller an.'], up2: ['+2 Level!', 'Level ' + o.level + ' → ' + m?.level], neulv: ['Neue Karten +1!', clNeuLv(r)],
    hp: ['+10 KP!', f0?.maxHp + ' → ' + f1?.maxHp + ' KP'], dmg: ['+5 Schaden!', f0 && f1 ? dmg(f0) + ' → ' + dmg(f1) + ' Schaden' : ''], item: [(CL.ITEMS[sp.item]?.n || 'Item') + '!', sp.inAuf ? 'Kommt direkt in den Auftrag.' : clItShort(sp.item).replace(/ <em>.*/, '')], pack: ['Booster!', CL.offerN(r) + ' Karten, eine ist deine.'], energy: [(TYP_W[sp.en] || '') + '-Energie!', 'Ein neuer Skill wartet.'], tree: ['2 Skills!', 'Ab in den Skilltree!'], gold: ['Premium-Booster!', Math.round(CL.lilaP(cur?.cardlocke) * 100) + ' % Lila, ' + Math.round(CL.goldP(cur?.cardlocke) * 100) + ' % Legendär'], egg: ['Ein Ei!', clEiDa(sp.voll)], auftrag: ['Bonusauftrag!', sp.auf ? esc(clAufN(sp.auf)) : ''] }[k];
  return { title, sub, o, oc, m, c };
}
const clJpAuf = (r, e) => { clSlotBis = 0; if (!clOn() || cur?.cardlocke !== r || r.event !== e) return; clRender(); const t = e.spin?.win === 'tree' ? e.spin : e.spin?.jack?.find(z => z.win === 'tree'); if (t) clTreeAuf(r, e, t); }; // Auftritt vorbei
let clJpAb = 0; // ab dann darf man den Auftritt wegtippen
function clJackpot(s, r, P, e, pic, sp = e.spin, ende = null) { // sp, ende: eine Reihe des Jackpots, danach geht es mit ende weiter
  const pop = $('clPop'), M = pop.querySelector('.slM.run'), slot = M?.querySelector('.slSlot'), w = M?.querySelector('.slWin'), X = $('clx');
  if (!clOn() || cur?.cardlocke !== r || r.event !== e || pop.hidden || !slot) return clJpAuf(r, e);
  const X0 = X.getBoundingClientRect(), rect = q => { const b = q.getBoundingClientRect(); return { x: b.left - X0.left, y: b.top - X0.top, w: b.width, h: b.height }; }, k = sp.win, jack = k === 'jackpot';
  const [fx, a, b] = clJpFx(sp), { title, sub, o, oc, m, c } = jack ? { title: 'JACKPOT!', sub: 'Alle drei Gewinne gehören dir!' } : clJpTxt(s, r, P, e, sp), tuete = k === 'pack' || k === 'gold' || k === 'egg';
  clJpAb = Date.now() + (jack ? 1800 : 900);
  Jackpot.play($('clJp'), { k, en: sp.en, col: a, win: rect(w), from: rect(tuete || jack ? w : slot), kette: !!ende, machine: M, title, sub, alt: jack ? '<div class="jpJ">' + sp.jack.map(z => ('<span>' + ClArt.slotSym(z.win, z.item, z.en) + '</span>').repeat(3)).join('') + '</div>' : k === 'egg' ? ClArt.ei() : tuete ? clJpPack(k === 'gold') : pic(oc, o), neu: ['swap', 'shiny', 'anim'].includes(k) && c ? pic(c, m) : '', icon: k === 'tm' ? clBoostIcon({ k: 'tm', move: sp.move }) : k === 'dmg' ? ClArt.statIcon('dmg') : k === 'item' ? ClArt.itemIcon(sp.item) : k === 'energy' ? ClArt.energy(sp.en) : k === 'kugel' ? clBoostIcon({ k: sp.ball }) : ['tree', 'neulv', 'auftrag', 'foteil'].includes(k) ? ClArt.slotSym(k) : '',
    go: (x, y, z) => { X.classList.add('elOn', 'jpOn'); $('clx').classList.toggle('noFx', !EvFx.show($('evFx'), { mode: fx, a, b, x, y, s: z, key: 'jp' + e.n + k })); },
    back: () => { if (!X.classList.contains('jpOn')) return; X.classList.remove('elOn', 'jpOn'); const x = pop.querySelector('.evx'); if (x && !pop.hidden) clEvFx(x); }, end: ende || (() => clJpAuf(r, e)) });
}
// Jackpot: erst der große Auftritt, dann jede Reihe von oben nach unten mit ihrem eigenen
function clJpKette(s, r, P, e, pic, i = -1) {
  const L = e.spin?.jack; if (!L || i >= L.length) return clJpAuf(r, e);
  clSlotBis = Date.now() + (i < 0 ? Jackpot.jackMs : 0) + (L.length - Math.max(0, i)) * (Jackpot.ms + 60) + 400;
  const w = $('clPop').querySelector('.slM.run .slWin'); if (w) w.dataset.r = i;
  clJackpot(s, r, P, e, pic, i < 0 ? e.spin : L[i], () => clJpKette(s, r, P, e, pic, i + 1));
}
$('clJp').onclick = () => { if (Date.now() < clJpAb) return; Jackpot.stop(); }; // Tippen überspringt, aber nicht versehentlich sofort
// „Glücksspielsucht“: ein Pokémon für Spins abgeben. clSucht = {e: Event, id: gewähltes Pokémon oder null}
let clSucht = null, clSuchtAb = 0, clSuchtE = null, clSuchtN = ''; // clSuchtAb: ab dann ist das Fenster zu sehen, vorher liest man noch das Ergebnis. Gilt für diesen Automaten (clSuchtE) und diese Drehung (clSuchtN)
const clSpins = n => n + (n === 1 ? ' Spin' : ' Spins');
// Nach dem letzten Spin ploppt das Angebot auf. Gab es gerade Energie oder Skills, erst nach „Weiter“ (event.auf), damit man sie noch ansehen kann
const clSuchtPop = (r, P) => { const T = [...r.team, ...(r.bank || [])].filter(m => P[m.id]).slice(0, 3), t = Math.max(0, clSuchtAb - Date.now());
  return '<div class="suP' + (t ? '' : ' da') + '" style="--w:' + t + 'ms"><div class="suB" role="dialog" aria-labelledby="suT"><i class="suR"></i><div class="suL" aria-hidden="true">' + '<i></i>'.repeat(9) + '</div>' +
    '<div class="suC" aria-hidden="true">' + T.map((m, i) => '<span style="--i:' + (i - (T.length - 1) / 2) + '">' + clImg(P[m.id], m.shiny, false, m.animatic) + '</span>').join('') + '</div>' +
    '<h3 id="suT">Glücksspielsucht</h3><p>(ein Pokémon für Spins abgeben)</p><button class="pri" id="clSucht">Pokémon abgeben</button><button id="clNo">Nein danke</button><div class="suL" aria-hidden="true">' + '<i></i>'.repeat(9) + '</div></div></div>'; };
function clSuchtScene(s, r, P) {
  const idx = clSucht.id ? CL.idxOf(r, clSucht.id) : null, m = idx == null ? null : CL.at(r, idx), c = m && P[m.id];
  if (!c) return clEvScene('slot', '#ff4f9a', '<div class="slM slim">' + clSlotMachine(s, r, P, { ...r.event, card: null }, false).html + '</div></div>', 'Glücksspielsucht', 'Welches Pokémon gibst du ab?', 'Es ist für immer weg. Je seltener, desto mehr Spins.', clEvTeam(s, 'data-sucht', null, x => clSpins(CL.suchtN(P[x.id]))) + clEvBtns('<button id="clSuchtNo">Zurück</button>'));
  const n = CL.suchtN(CL.mitRar(c, m)), I = [m.item, m.berry].filter(k => k && CL.ITEMS[k]).map(k => esc(CL.ITEMS[k].n));
  return clEvScene('slot', '#ff4f9a', clEvFig(clImg(c, m.shiny, false, m.animatic)), 'Glücksspielsucht', esc(c.name) + ' für ' + clSpins(n) + ' abgeben?', esc(c.name) + ' (Level ' + m.level + ') ist danach für immer weg.' + (I.length ? ' Du bestimmst gleich, wer ' + I.join(' und ') + ' bekommt.' : ''),
    '<button class="pri" data-suchtgo="' + idx + '">Für ' + clSpins(n) + ' abgeben</button>' + clEvBtns('<button id="clSucht">Anderes Pokémon</button>', '<button id="clSuchtNo">Doch nicht</button>'));
}
const clSkListe = (r, sk) => '<ul class="slSk">' + sk.flatMap(([t, i]) => { const n = CL.skillTree(r)[t][i]; return n.s === 'Qm' ? [[t, i], ...n.k.map(j => [t, j])] : [[t, i]]; }).map(([t, i]) => '<li><span>' + eff(CL.skillInfo(CL.skillTree(r)[t][i].s).d) + '</span></li>').join('') + '</ul>'; // geschenkte Skills (Automat, Auftrag)
const JACK_REIHEN = 1500; // Jackpot: So lange leuchten die drei Reihen nacheinander auf, dann knallt es
// Was der Jackpot gebracht hat, Reihe für Reihe
const clJackListe = (s, r, P, e, sp) => '<ul class="slJk">' + sp.jack.map(z => { const t = clJpTxt(s, r, P, e, z); return '<li><span>' + ClArt.slotSym(z.win, z.item, z.en) + '</span><div><b>' + esc(t.title.replace(/!$/, '')) + '</b>' + (z.nope ? z.win === 'tm' ? 'Nicht gelernt.' : 'Liegen gelassen.' : z.win === 'tree' && z.sk ? 'Schon freigeschaltet.' : t.sub) + '</div></li>'; }).join('') + '</ul>';
function clSlotScene(s, r, P, e) {
  if (clSucht?.e === e && !KI.an && CL.suchtOk(r)) return clSuchtScene(s, r, P);
  if (e.spin && clSlotLauf?.sp === e.spin && Date.now() < clSlotBis) return clSlotLauf.html;
  const N = CL.slotN(r), left = N - (e.n || 0), idx = e.card ? CL.idxOf(r, e.card) : null; if (e.card && idx == null) { e.card = null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2, sp = e.spin, now = !!sp && !e.spinShown && !still, info = '<button id="clSlotInfo">Symbole</button>', quit = '<button id="clNo">Aufhören</button>';
  const lamps = '<span class="slLamps" role="img" aria-label="Noch ' + left + ' von ' + N + ' Drehungen">' + Array.from({ length: N > 10 ? Math.min(10, left) : N }, (_, i) => '<i class="' + (i < left ? 'an' : '') + '"></i>').join('') + (left > 10 ? '<em>+' + (left - 10) + '</em>' : '') + '</span>', plus = e.plus && ['+' + clSpins(e.plus.n) + '!', esc(P[e.plus.id]?.name || '') + ' ist weg.'];
  if (left > 0 && (e.wahl || !e.card && !sp)) { // Karte wählen
    const M = clSlotMachine(s, r, P, { ...e, spin: null, g: e.spin?.g || e.g }, false);
    return clEvScene('slot', '#ff4f9a', '<div class="slM slim">' + M.html + '</div></div>', 'Glücksautomat', 'Welche Karte steckst du hinein?', plus ? plus.join(' ') : left < N ? '' : 'Bis zu ' + N + '-mal drehen. 3 gleiche in der Mitte wirken auf die Karte.', (left < N ? '<p class="evSub slLeft">Noch ' + left + (left === 1 ? ' Drehung' : ' Drehungen') + ' ' + lamps + '</p>' : '') + clEvTeam(s, 'data-slot') + clEvBtns(info, quit));
  }
  const M = clSlotMachine(s, r, P, e, now), w = sp?.win, m = e.card ? CL.at(r, idx) : null, o = sp?.old, oc = o && P[o.id], c = m && P[m.id], pic = (x, y) => clImg({ ...x, img: Bilder.gross(x.img) }, y.shiny, false, y.animatic), f = m && clFighter(s, m);
  if (e.tm && !now && clMvVglOn('slotrepl', m)) return clMvVglScene(s, m, e.tm);
  const win = now && oc && w; // gewonnen: Der Auftritt (jackpot.js) zeigt die Wirkung, im Automaten steckt so lange die alte Karte
  if (sp && !e.spinShown) {
    e.spinShown = true; save(); clSlotBis = now ? Date.now() + (M.D + 0.3) * 1000 + (win === 'jackpot' ? JACK_REIHEN + Jackpot.jackMs + 3 * (Jackpot.ms + 60) : win ? Jackpot.ms + 60 : 0) : 0;
    if (win) { const ms = Math.max(0, M.D * 1000); setTimeout(() => { Jackpot.warm(); for (const z of [sp, ...(sp.jack || [])]) EvFx.warm(clJpFx(z)[0]); }, 60); clearTimeout(clJpT); clJpT = setTimeout(() => (w === 'jackpot' ? clJpKette : clJackpot)(s, r, P, e, pic), ms + (w === 'jackpot' ? JACK_REIHEN : 0)); }
    else if (!KI.an && (w === 'tree' || sp.jack?.some(z => z.win === 'tree'))) setTimeout(() => clTreeAuf(r, e, w === 'tree' ? sp : sp.jack.find(z => z.win === 'tree')), 700); // Bewegung reduziert: ohne Auftritt
  }
  const rip = w === 'rip', card = rip && !win ? '<div class="slC rip"><div class="hl">' + pic(oc, o) + '</div><div class="hr">' + pic(oc, o) + '</div></div>' : '<div class="slC"><div>' + (win ? pic(oc, o) : c ? pic(c, m) : '') + '</div></div>';
  const res = plus || { jackpot: ['Jackpot!', 'Alle drei Gewinne gehören dir.'], anim: ['Animatic!', clAnimTxt(sp)], foteil: ['Fossil-Teil!', clFoTeilTxt(r, sp?.fot)], kugel: [clBoostName({ k: sp?.ball || 'ball' }) + '!', clBallTxt(r, sp?.ball)], rip: ['Zerrissen!', esc(oc?.name || '') + ' ist weg.'], swap: ['Getauscht!', esc(c?.name || '') + ' gehört jetzt dir.'], tm: [e.tm ? 'Neue Attacke!' : sp?.nope ? 'Nicht gelernt' : 'Gelernt!', sp?.move ? esc(clMvName(sp.move)) + ' (' + esc(KEY_DE[sp.move.k] || sp.move.k) + ' ' + '★'.repeat(sp.move.tier) + ')' : ''], shiny: ['Schillernd!', 'Greift ab jetzt schneller an.'], up2: ['+2 Level!', 'Jetzt Level ' + m?.level + '.'], neulv: ['Neue Karten +1!', clNeuLv(r)], hp: ['+10 KP!', 'Jetzt ' + f?.maxHp + ' KP.'], dmg: ['+5 Schaden!', 'Jetzt ' + (f ? Math.round(f.dmg / Battle.DMG_SCALE) : '') + ' Schaden.'],
    item: sp ? [esc(CL.ITEMS[sp.item]?.n || 'Item') + '!', sp.nope ? 'Liegen gelassen.' : sp.inAuf ? 'Kommt direkt in den Auftrag.' : clItShort(sp.item)] : [], pack: ['Booster!', CL.offerN(r) + ' Karten, eine ist deine.'], energy: [esc(TYP_W[sp?.en] || '') + '-Energie!', 'Schaltet einen Skill frei.'], tree: ['2 Skills!', 'Schon freigeschaltet.'], gold: ['Premium!', Math.round(CL.lilaP(cur?.cardlocke) * 100) + ' % Lila, ' + Math.round(CL.goldP(cur?.cardlocke) * 100) + ' % Legendär'], egg: ['Ein Ei!', clEiDa(sp?.voll)], auftrag: ['Bonus!', 'Ein zweiter Auftrag, er läuft neben dem ersten.'] }[w] || (sp ? ['Leider nichts', left ? 'Versuch es noch mal.' : 'Das war die letzte Drehung.'] : left ? ['Zieh den Hebel runter!', '3 gleiche in der Mitte wirken auf diese Karte.'] : ['Keine Spins mehr', 'Alle Drehungen sind verbraucht.']);
  const who = win || m && !rip ? '<p class="slWho"><b>' + esc((win ? oc : c).name) + '</b><span>Level ' + (win ? o : m).level + '</span></p>' : '';
  const hero = '<div class="slM' + (now ? ' run' : '') + (w ? ' hit h-' + w : '') + '" style="--D:' + M.D + 's">' + M.html + '<div class="slPan"><div class="slSlot">' + card + '</div><div class="slDis">' + who + '<div class="slRes ' + (w || (sp ? 'nix' : '')) + (now ? ' late' : '') + '">' + (win ? '' : '<b>' + res[0] + '</b><span>' + res[1] + '</span>') + '</div>' + lamps + '</div></div></div></div>';
  const jack = w === 'jackpot', wieder = left > 0, body = e.ask && !now ? clSwapAskHtml(P, m, e.ask, sp.item) : e.tm && !now ? clTmReplace(s, m, 'data-slotrepl', '<button data-slotrepl="-1">Nicht lernen</button>')
    : (jack ? clJackListe(s, r, P, e, sp) : '') + (e.pack ? '<button class="pri" id="clSlotPack">' + (e.pack === 'gold' ? 'Premium-Booster' : 'Booster') + ' öffnen</button>'
    : (w === 'energy' || jack && sp.en) && CL.skillFree(r).length ? '<button class="pri" data-skt="' + esc(sp.en) + '">Skill wählen</button>' + clEvBtns(wieder && e.card ? '<button data-lever="1">Weiter drehen</button>' : '', wieder ? quit : '<button id="clNext">Weiter</button>')
    : w === 'tree' && sp.sk ? clSkListe(r, sp.sk) + (wieder ? e.card ? '<button class="pri" data-lever="1">Weiter drehen</button>' : '' : '<button class="pri" id="clNext">Weiter</button>') + clEvBtns('<button data-skt="' + esc(sp.sk[0][0]) + '">Skilltree ansehen</button>', wieder ? quit : '')
    : w === 'auftrag' && sp.auf && !now ? '<div class="pg slPg">' + clPgC(clAufSeed(sp.auf)) + '<span class="pgT">' + clAufBlatt(sp.auf) + '</span>' + clAufSiegel(sp.auf) + '</div>' + (wieder ? e.card ? '<button class="pri" data-lever="1">Weiter drehen</button>' : '' : '<button class="pri" id="clNext">Weiter</button>') + clEvBtns(wieder ? quit : '')
    : !wieder ? '<button class="pri" id="clNext">Weiter</button>'
    : jack && e.card ? '<button class="pri" data-lever="1">Weiter drehen</button>' + clEvBtns('<button id="clSlotCard">Andere Karte</button>', quit)
    : e.card ? '<button class="pri" data-lever="1">Hebel ziehen</button>' + clEvBtns('<button id="clSlotCard">Andere Karte</button>', info, quit)
    : '<button class="pri" id="clSlotCard">Andere Karte einstecken</button>' + clEvBtns(info, quit));
  const auto = w !== 'jackpot' && w !== 'energy' && w !== 'tree' && w !== 'auftrag', zeig = CL.suchtOk(r) && !KI.an && !win && (e.auf || auto); // win: erst der Auftritt, danach wird neu gezeichnet
  if (zeig && (clSuchtE !== e || clSuchtN !== e.n + ':' + N)) { clSuchtE = e; clSuchtN = e.n + ':' + N; clSuchtAb = e.auf ? 0 : Date.now() + (now ? M.D * 1000 + 1300 : sp ? 1300 : 300); }
  const html = clEvScene('slot', '#ff4f9a', hero, 'Glücksautomat', '', '', '<div class="slBtn' + (now ? ' late' : '') + '" style="--D:' + (M.D + (win ? 60 : 0.3)) + 's">' + body + '</div>').replace('class="evx"', 'class="evx slx"').replace(/<\/div>$/, () => (zeig ? clSuchtPop(r, P) : '') + '</div>'); // neben .evBody, sonst liegt der Automat davor
  clSlotLauf = now ? { sp, html } : null; return html;
}
// Glücksrad (v456): Karte wählen, sie kommt in die Nabe, dann drehen (Knopf oder Wisch). Zeichnung, Winkel und Bewegung: rad.js
const RAD_HIT = 1900, clRadRuhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2; // so lange läuft der Auftritt des Ergebnisses, bevor die Frage „Tauschen?“ kommt
const clRadPic = (c, l) => clImg({ ...c, img: Bilder.gross(c?.img || '') }, l?.shiny, false, l?.animatic), clRadNabe = c => c?.img ? '<img alt="" style="' + picCss(c, 1) + '" src="' + esc(c.img) + '">' : ClArt.ball();
function clRadScene(s, r, P, e) {
  const neu = !e.ens, plus = CL.wheelPlus(r), ens = CL.wheelEnergies(r, Math.random), col = '#ffd84a', mal = e.mal || 1, no = mal > 1 ? '' : '<button id="clNo">Nicht drehen</button>', marke = mal > 1 ? '<b class="whX">×' + mal + '</b>' : '', hit = Rad.frisch(e);
  const sp = e.spin?.res === 'x2' && !Rad.laeuft(e) && !(hit && Date.now() < e.radBis) ? null : e.spin; if (neu) save(); // nach ×2 steht das Rad wieder bereit, wo es angehalten hat
  const sc = (html, ...a) => clEvScene('wheel', a[5] || col, html, a[0], a[1] && '<span>' + a[1] + '</span>', a[2], a[3], a[4]).replace('class="evx"', 'class="evx whx"');
  if (!sp) {
    const j = e.card ? CL.idxOf(r, e.card) : null, m = j != null && CL.at(r, j), c = m && P[m.id];
    if (!c) return clEvScene('wheel', col, Rad.html({ ens, plus, nabe: ClArt.ball() }), 'Glücksrad', mal > 1 ? 'Alles zählt ×' + mal + '! Wer kommt aufs Rad?' : e.zwei ? 'Noch eine Drehung! Wer kommt aufs Rad?' : 'Wer kommt aufs Rad?', '6 von 14 Feldern geben Level, 4 eine Energie und eins ein Ei. Bei ×2 drehst du nochmal und das Ergebnis zählt doppelt. Beim Totenkopf ist die Karte für immer weg.', clEvTeam(s, 'data-wheel') + no);
    return sc(Rad.html({ ens, plus, cls: 'bereit', nabe: clRadNabe(c), rot: Rad.steht(), vorn: marke }), 'Glücksrad', mal > 1 ? 'Nochmal drehen, alles zählt ×' + mal + '!' : 'Gib dem Rad Schwung!', mal > 1 ? 'Beim Totenkopf sterben bis zu ' + mal + ' Pokémon.' : 'Wisch darüber oder tippe auf „Drehen“.', '<button class="pri" data-dreh="1">' + (mal > 1 ? 'Nochmal drehen' : 'Drehen') + '</button>' + (mal > 1 ? '' : clEvBtns('<button id="clRadCard">Andere Karte</button>', no)));
  }
  const c = P[sp.id], n = esc(c?.name || sp.name || ''), leer = '<div class="whLeer" aria-hidden="true"></div>', next = '<button class="pri" id="clNext">Weiter</button>';
  if (Rad.laeuft(e)) return sc(Rad.html({ ens, plus, cls: 'run', nabe: clRadNabe(c), vorn: sp.res === 'x2' ? sp.mal > 2 ? '<b class="whX">×' + sp.mal / 2 + '</b>' : '' : marke }), 'Glücksrad', 'Viel Glück, ' + n + '!', '\u00a0', leer + '<button class="pri whAus" disabled>Drehen</button>');
  const it = CL.ITEMS[sp.item], x = sp.mal > 1 ? ' ×' + sp.mal : '', und = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' und ' + L.at(-1), tote = und([n, ...(sp.tot || []).map(id => esc(P[id]?.name || ''))]), spM = [...r.team, ...(r.bank || [])].find(m => m.id === sp.id);
  if (sp.ask && spM && !(hit && Date.now() < e.radBis)) return sc(clRadEnde(sp, c, false), 'Glücksrad', '', '', clSwapAskHtml(P, spM, sp.ask, sp.item), null, Rad.licht('item'));
  const lv = 'Jetzt <b>Level ' + sp.level + '</b>.', up = '+' + (sp.level - sp.from) + ' Level!', [t, key, sub] = { up1: [up, n + ' steigt auf.', lv], up2: [up, n + ' steigt auf.', lv], up3: [up, n + ' steigt auf.', lv], up5: [up, 'Hauptgewinn für ' + n + '!', lv],
    x2: ['×2!', sp.mal > 2 ? 'Jetzt zählt alles ×' + sp.mal + '!' : 'Das nächste Ergebnis zählt doppelt!', '\u00a0'],
    energy: [sp.ens ? sp.ens.length + ' Energien!' : esc(TYP_W[sp.en] || '') + '-Energie!', sp.ens ? und([...new Set(sp.ens)].map(t => sp.ens.filter(y => y === t).length + '-mal ' + esc(TYP_W[t] || ''))) + ' für den Skilltree.' : 'Schaltet einen Skill im Skilltree frei.', '\u00a0'], skull: ['Totenkopf' + x + '!', tote + (sp.tot ? ' sind' : ' ist') + ' für immer weg.', '\u00a0'],
    egg: [sp.mal > 1 ? sp.mal + ' Eier!' : 'Ein Ei!', sp.mal > 1 ? sp.voll ? 'Dein Pokéball ist voll. Du wählst danach, wer Platz macht.' : 'Sie liegen jetzt im Pokéball.' : clEiDa(sp.voll), sp.voll ? '\u00a0' : sp.mal > 1 ? 'Sie schlüpfen irgendwann auf deiner Reise.' : 'Es schlüpft irgendwann auf deiner Reise.'],
    item: [it ? esc(it.n) + '!' : 'Item!', it ? clItShort(sp.item) : '', sp.mehr ? 'Danach verteilst du noch ' + und(sp.mehr.map(k => esc(CL.ITEMS[k]?.n || 'ein Item'))) + '.' : sp.inAuf ? 'Sie kommt direkt in den Auftrag.' : n + (it?.berry ? ' trägt sie jetzt.' : ' trägt es jetzt.')] }[sp.res] || [n, lv, '\u00a0'];
  return sc(clRadEnde(sp, c, hit), t, key, sp.ask ? '\u00a0' : sub, leer + (sp.ask || sp.res === 'x2' ? '<button class="pri whAus" disabled>Weiter</button>' : sp.res === 'energy' && CL.skillFree(r).length ? '<button class="pri" data-skt="' + esc(sp.en) + '">Skill wählen</button><button id="clNext">Weiter</button>' : next), sp.res === 'skull' ? 'wheelBad' : 'wheel', Rad.licht(sp.res, sp.en));
}
// Das Rad steht: Feld leuchtet, die Karte springt aus der Nabe und bekommt, was auf dem Feld stand. hit = mit Auftritt
function clRadEnde(sp, c, hit) {
  const gut = sp.res !== 'skull', num = CL.WHEEL_UP[sp.res] && '+' + (sp.level - sp.from), viel = sp.res === 'up5' ? 40 : sp.res === 'up3' ? 30 : sp.res === 'up1' ? 16 : 24, z = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };
  const marke = '<span class="whM">' + (sp.res === 'skull' ? '<svg viewBox="-16 -16 32 32">' + Rad.SCHAEDEL + '</svg>' : sp.item ? ClArt.itemIcon(sp.item) : sp.res === 'energy' ? ClArt.energy(sp.en) : sp.res === 'egg' ? ClArt.ei() : sp.res === 'x2' ? '×2' : num || '') + '</span>';
  const konf = hit && gut ? '<div class="whF" aria-hidden="true">' + Array.from({ length: viel }, (_, i) => { const a = (i + z(i)) / viel * 6.283, w = 34 + 30 * z(i + 50); return '<i style="--x:' + (Math.sin(a) * w).toFixed(1) + ';--y:' + (-Math.cos(a) * w * 0.8 - 8).toFixed(1) + ';--r:' + Math.round(z(i + 9) * 900 - 450) + 'deg;--w:' + (z(i + 3) * 0.16).toFixed(2) + 's;--k:' + ['var(--ec)', '#fff3cf', '#ffd257', '#ff5fa8', '#4ad4ff'][i % 5] + '"></i>'; }).join('') + '</div>' : '';
  const ens = cur.cardlocke.event.ens, plus = CL.wheelPlus(cur.cardlocke), seg = Rad.platz(sp.seg, sp.res, sp.en, ens);
  const tote = (sp.tot || []).slice(0, 6), P = tote.length ? clPoolMap(cur) : {}, mit = tote.map((id, i) => '<div class="whC whTo" style="--i:' + (i >> 1) + ';--s:' + (i % 2 ? 1 : -1) + '"><div class="whCi">' + clRadPic(P[id], null) + '</div></div>').join('');
  return Rad.html({ ens, plus, cls: 'ende e-' + sp.res + (hit ? ' hit' : ''), rot: Rad.ziel(seg, sp.jit), sieg: seg, nabe: clRadNabe(c), vorn: '<b class="whBl"></b>' + konf + mit + (sp.mal > 1 ? '<b class="whX">×' + sp.mal + '</b>' : '') + (c ? '<div class="whC"><div class="whCi">' + clRadPic(c, sp.look) + '</div>' + marke + '</div>' : '') });
}
let clRadV = 0; // Schwung aus dem Wisch
function clRadStart(s, r) {
  const e = r.event, j = CL.idxOf(r, e.card), m = j != null && CL.at(r, j); if (!m) { e.card = null; return; }
  const alt = { from: m.level, look: { shiny: m.shiny, animatic: m.animatic }, name: clPoolMap(s)[m.id]?.name || '' }, res = CL.spinWheel(r, j, Math.random); if (!res) return;
  e.spin = { ...res, ...alt, jit: Rad.streu(Math.random) }; if (res.res === 'x2') e.radBis = 0; e.spinShown = true; const v = clRadV; clRadV = 0; if (clRadRuhig()) return;
  const T = Rad.dreh({ key: e, seg: res.seg, jit: e.spin.jit, v, such: () => $('clPop').querySelector('.whl.run'), tick: () => navigator.vibrate?.(6),
    fertig: () => { if (!clOn() || cur !== s || r.event !== e) return; navigator.vibrate?.(res.res === 'skull' ? [60, 60, 60] : 40); if (res.res === 'x2') Rad.los(Rad.ziel(res.seg, e.spin.jit)); clRender(); if (res.ask || res.res === 'x2') setTimeout(() => clOn() && cur === s && r.event === e && clRender(), RAD_HIT + 30); } });
  e.radBis = Date.now() + T * 1000 + RAD_HIT;
}
function clRadGriff() { // Rad mit dem Finger anschubsen
  const el = $('clPop').querySelector('.whl.bereit'); if (el && !$('clPop').hidden) Rad.greifen(el, v => { const b = $('clPop').querySelector('[data-dreh]'); if (!b || KI.an) return; clRadV = v; b.click(); });
}
// Sterne in Hoenn: Im Kampf fällt manchmal einer auf die Arena, antippen sammelt ihn. Rechts zählt #clSt mit. Bei 17 kommt nach dem Kampf Jirachi
let clSternT = 0, clSternK = 0;
const SN_LICHT = '<i class="snH"></i><i class="snK"><i></i><i></i><i></i><i></i></i><i class="snC"></i>'; // Schein, Strahlenkreuz, weißer Kern
const clRuhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function clSternDraw() {
  const r = cur?.cardlocke, el = $('clSt'), an = !!r && r.phase !== 'over' && CL.sternAn(r); if (el.hidden === an) { el.hidden = !an; clLayoutSoon(); } if (!clFightOn) clSternWeg(); if (!an) return;
  const n = CL.sterneN(r), key = n + '/' + CL.STERN_N; if (el.dataset.k === key) return; const neu = el.dataset.k && n > 0; el.dataset.k = key;
  if (!el.firstChild) el.innerHTML = ClArt.stern() + '<b></b>'; el.lastChild.textContent = key; el.classList.toggle('voll', CL.sternVoll(r)); el.setAttribute('aria-label', 'Sterne: ' + n + ' von ' + CL.STERN_N + '. Anzeigen');
  if (neu) { el.classList.remove('plus'); void el.offsetWidth; el.classList.add('plus'); }
}
const clShStern = r => '<h3>Sterne</h3><p class="clSnZ">' + ClArt.stern() + '<b>' + CL.sterneN(r) + ' von ' + CL.STERN_N + '</b></p><p class="muted" style="text-align:center">' + (CL.sternVoll(r) ? 'Alle beisammen! Jirachi kommt nach dem Kampf.' : 'In Hoenn fallen manchmal Sterne in den Kampf. Tippe sie an. Mit ' + CL.STERN_N + ' Sternen kommt Jirachi zu dir.') + '</p>';
function clSternWeg() { clearTimeout(clSternT); clearTimeout(clSternK); const el = $('clStern'); if (!el.hidden) { el.hidden = true; el.className = ''; } }
function clSternStart(r, sim) { // beim Kampfstart: kommt einer?
  clSternWeg(); if (!CL.sternWurf(r, Math.random)) return;
  clSternT = setTimeout(() => { if (clFightOn && arena?.sim === sim && cur?.cardlocke === r) clSternAuf(r); }, 1300 + 3000 * Math.random() / btSpeed);
}
function clSternAuf(r) { // irgendwo auf dem Kampffeld, aber nie unter einer Anzeige
  const el = $('clStern'), S = $('clStage').getBoundingClientRect(), b = clArenaBox(), z = S.width / b.vw, R = 34, ly = b.y0 * z + 40, hy = b.y1 * z - 14, lx = Math.max(S.width * 0.12, -S.left + 42), hx = S.width - lx;
  const zu = [...$('clTop').children, $('clBot')].filter(q => !q.hidden && getComputedStyle(q).visibility !== 'hidden').map(q => q.getBoundingClientRect()).filter(q => q.height);
  let x, y, n = 0; do { x = lx + (hx - lx) * Math.random(); y = ly + (hy - ly) * Math.random(); } while (++n < 40 && zu.some(q => S.left + x + R > q.left && S.left + x - R < q.right && S.top + y + R > q.top && S.top + y - R < q.bottom));
  Object.assign(el.style, { left: x / S.width * 100 + '%', top: y / S.height * 100 + '%' }); if (!el.firstChild) el.innerHTML = '<span><i class="snV"></i><i class="snR"></i><i class="snS"></i>' + [-34, 22, -12, 40, 6, -24].map((x, i) => '<i class="snF" style="--x:' + x + 'px;--d:' + (1.3 + i % 3 * 0.25) + 's;--w:' + (0.8 + i * 0.27).toFixed(2) + 's"></i>').join('') + '<span class="snFall"><i class="snT"></i>' + SN_LICHT + '</span><i class="snZ"></i></span>'; el.className = ''; el.hidden = false;
  if (KI.an) clSternK = setTimeout(clSternFang, 1700);
  clSternT = setTimeout(() => { el.className = 'aus'; clSternT = setTimeout(clSternWeg, 450); }, 8000);
}
function clSternFang() {
  const el = $('clStern'), r = cur?.cardlocke; if (el.hidden || el.classList.contains('hab') || !clFightOn || !r || !CL.sternPlus(r)) return;
  save(); clLog('⭐ Stern gefangen: ' + CL.sterneN(r) + ' von ' + CL.STERN_N + '.', 'gain'); clearTimeout(clSternT); clearTimeout(clSternK); const q = el.getBoundingClientRect(), z = $('clSt').querySelector('svg').getBoundingClientRect();
  el.className = 'hab'; clSternT = setTimeout(clSternWeg, 600); // bleibt kurz unsichtbar liegen, sonst träfe derselbe Fingertipp das Pokémon darunter
  if (!z.width || clRuhig()) return clSternDraw(); // Anzeigen ausgeblendet oder ruhig: ohne Flug
  const x0 = q.left + q.width / 2, y0 = q.top + q.height / 2, dx = z.left + z.width / 2 - x0, dy = z.top + z.height / 2 - y0, T = (x, y, k, d) => 'translate(' + x + 'px,' + y + 'px) scale(' + k + ') rotate(' + d + 'deg)';
  const teil = (cls, h) => { const f = document.createElement('div'); f.className = cls; f.innerHTML = h; Object.assign(f.style, { left: x0 + 'px', top: y0 + 'px' }); $('clx').append(f); return f; };
  const p = teil('clSnP', '<i></i>'); p.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }).finished.catch(() => { }).then(() => p.remove());
  for (let i = 0; i < 6; i++) { // vorn das Licht, dahinter sein Schweif
    const k = 0.82 * (1 - i * 0.14), f = teil('clSnF', i ? '<i class="snH"></i>' : SN_LICHT);
    f.animate([{ transform: T(0, 0, k, 0), opacity: k }, { transform: T(-dx * 0.08, -dy * 0.08 + 12, k * 1.25, -30), opacity: k, offset: 0.25, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: T(dx, dy, 0.16 * k, 200), opacity: k }], { duration: 640, delay: i * 26, easing: 'ease-out', fill: 'both' }).finished.catch(() => { }).then(() => { f.remove(); if (!i) clSternDraw(); });
  }
}
$('clStern').addEventListener('pointerdown', e => { e.stopPropagation(); clSternFang(); });
$('clStern').addEventListener('click', e => { e.stopPropagation(); clSternFang(); }); // Tastatur
// Jirachis Wünsche: JI_TXT nach Art. Der Schutz steht danach als Gesicht bei den Werten des Pokémon, antippen zeigt, was er tut
const JI_TXT = { glanz: 'Wunsch nach Glanz', kraft: 'Wunsch nach Kraft', wissen: 'Wunsch nach Wissen', schatz: 'Wunsch nach Schätzen', schutz: 'Wunsch nach Schutz', fluss: 'Wunsch nach Überfluss' }, JI_SCHUTZ = 'Wird es besiegt, stirbt es einmal nicht. Danach ist der Schutz weg.';
const JI_KOPF = [145, 180, 165], clJiKopf = cls => { const [x, y, b] = JI_KOPF, p = v => (v / b * 100).toFixed(1) + '%'; return '<span class="jiK' + (cls ? ' ' + cls : '') + '"><img alt="" src="https://assets.tcgdex.net/' + (cur?.lang || 'de') + '/me/30th/155/high.webp" style="width:' + p(600) + ';left:' + p(-x) + ';top:' + p(-y) + '"></span>'; }; // Ausschnitt [links, oben, Breite] in Pixeln der Karte
const clJiIco = k => k === 'schutz' ? clJiKopf() : k === 'kraft' ? clBoostIcon({ k: 'candy' }) : k === 'schatz' ? ClArt.itemIcon('claw') : k === 'fluss' ? ClArt.energy('Fire') : ClArt.slotSym(k === 'glanz' ? 'shiny' : 'tree');
const clJiWert = m => m.schutz ? '<div class="jiB"><dt>Schutz</dt><dd><button data-mvi="ji" class="' + (clMvOpen === 'ji' ? 'on' : '') + '" aria-expanded="' + (clMvOpen === 'ji') + '" aria-label="Schutz von Jirachi anzeigen">' + clJiKopf() + '</button></dd></div>' : '';
const clJiOffen = m => m.schutz && clMvOpen === 'ji' ? '<div class="jiO">' + clJiKopf('gr') + '<span><b>' + JI_TXT.schutz + '</b><span>' + JI_SCHUTZ + '</span></span></div>' : '';
const clJiRett = (L, P) => L.map(id => '<br>🌠 Jirachi hat ' + esc(P[id]?.name || 'dein Pokémon') + ' beschützt. Es lebt weiter.').join('');
function clJiGo(s, r, e) { // Die Lichter springen von Wunsch zu Wunsch, am Ende bleibt der ausgeloste stehen
  const L = [...$('clPop').querySelectorAll('[data-jik]')], P = clPoolMap(s); if (!CL.jiWunsch(r, Math.random, P)) return; save(); const z = L.findIndex(q => q.dataset.jik === e.w.k);
  if (z < 0 || KI.an || clRuhig()) return clRender(); $('clJiGo').disabled = true; const n = L.length * 2 + z + 1; let i = 0;
  const an = () => { if (!L[0].isConnected) return; L.forEach((q, j) => q.classList.toggle('an', j === i % L.length)); if (++i < n) return setTimeout(an, 70 + 190 * (i / n) ** 3); L[z].classList.add('ja'); setTimeout(() => { if (cur === s && r.event === e) clRender(); }, 750); }; an();
}
function clJiScene(s, r, P, e) {
  if (!e.leg) { CL.jirachiDa(r, Math.random, P); save(); P = clPoolMap(s); }
  const o = e.leg, c = P[o.id] || r.gast[o.id], fig = clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), S = (h, key, sub, body, fx = 'jirachi') => clEvScene('jirachi', '#ffcf5a', fig, h, key, sub, body, fx);
  const w = e.w, ez = t => esc(TYP_W[t] || t), nx = '<button class="pri" id="clNext">Weiter</button>', wer = w?.id && [...r.team, ...(r.bank || [])].find(m => m.id === w.id), nm = '<b>' + esc(P[w?.id]?.name || 'Dein Pokémon') + '</b>';
  if (!w) return S('Jirachi ist erwacht!', 'Deine ' + CL.STERN_N + ' Sterne haben es geweckt. Es erfüllt dir <b>einen Wunsch</b>.', 'Der Zufall entscheidet, welchen.', '<div class="jiW">' + CL.jiKann(r, P).map(k => '<span data-jik="' + k + '">' + clJiIco(k) + '<b>' + (k === 'schatz' ? 'Schätze' : JI_TXT[k].slice(12)) + '</b></span>').join('') + '</div><button class="pri" id="clJiGo">Wünschen</button>');
  if (!e.wz) {
    const z = (k, ico, b, t) => '<button data-' + k + '>' + ico + '<span><b>' + b + '</b><span>' + t + '</span></span></button>', T = (key, sub, body, h = fig, fx) => S(JI_TXT[w.k], key, sub, body, fx).replace(fig, h), kart = () => { const c = P[w.id] && CL.mitRar(P[w.id], wer || {}); return c ? clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, wer?.shiny, false, wer?.animatic) + (w.k === 'schutz' ? clJiKopf('gr') : ''), '', '', 'foil') : fig; };
    if (w.k === 'glanz') return T(nm + ' schillert ab jetzt.', '', nx, kart());
    if (w.k === 'kraft') return T(nm + ' steigt <b>' + CL.JI_LV + ' Level</b> auf.', 'Jetzt Level ' + w.lv + '.', nx, kart());
    if (w.k === 'schutz') return T('Jirachi beschützt ' + nm + '.', JI_SCHUTZ, nx, kart());
    if (w.k === 'wissen') return T('<b>' + w.sk.length + ' zufällige Skills</b> im Skilltree', 'Gelten den ganzen Run.', clSkListe(r, w.sk) + nx + clEvBtns('<button data-skt="' + esc(w.sk[0][0]) + '">Skilltree ansehen</button>'), fig, 'plantOn');
    if (w.k === 'schatz') return T('Such dir <b>ein Item</b> aus.', '', '<div class="evShelf mtWahl">' + w.items.map(k => z('jii="' + k + '"', ClArt.itemIcon(k), esc(CL.ITEMS[k].n), clItKurz(k))).join('') + '</div>');
    if (w.L) return T('Wähle die <b>' + (w.hab.length ? 'zweite' : 'erste') + ' Energie</b>.', w.hab.length ? 'Du hast schon 1 ' + ez(w.hab[0]) + '-Energie.' : 'Du bekommst 2 Energien.', '<div class="evShelf mtWahl">' + w.L.map((t, i) => z('jie="' + i + '"', ClArt.energy(t), ez(t) + '-Energie', '1 Skill für ' + ez(t) + '-Pokémon')).join('') + '</div>');
    const frei = [...new Set(w.hab)].filter(t => CL.skillFree(r).includes(t)); return T('<b>' + (w.hab[1] === w.hab[0] ? '2 ' + ez(w.hab[0]) + '-Energien' : w.hab.map(t => '1 ' + ez(t) + '-Energie').join('</b> und <b>')) + '</b>', 'Jede schaltet 1 Skill im Skilltree frei.', frei.length ? clEvBtns(...frei.map(t => '<button class="pri" data-skt="' + esc(t) + '">' + ez(t) + '-Skill' + (frei.length > 1 ? '' : ' wählen') + '</button>')) + '<button id="clNext">' + 'Später</button>' : nx, fig, 'plantOn');
  }
  return S('Jirachi kommt mit!', 'Es möchte bei dir bleiben, <b>Level ' + o.level + '</b>', esc(typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : ''),
    '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns('<button id="clLegInfo">Werte ansehen</button>', '<button id="clNo">Weiterziehen</button>'));
}
// Expedition ins Unterirdische (grabung.js): Karte, dann die Felswand, am Ende die Funde
let clDigBis = 0, clDigT = 0; // bis dahin fliegen Steine oder stürzt die Wand ein
const clDigIco = f => f.k === 'energy' ? ClArt.energy(f.t) : f.k === 'stone' ? ClArt.stone(f.t) : f.k === 'item' ? ClArt.itemIcon(f.t) : clBoostIcon({ k: 'candy' }), clDigN = f => f.k === 'energy' ? (TYP_W[f.t] || f.t) + '-Energie' : f.k === 'stone' ? CL.STONES[f.t] : f.k === 'item' ? CL.ITEMS[f.t].n : 'Sonderbonbon';
const clDigInfo = e => '<div class="dgBar"><span>Die Wand hält noch</span><b>' + e.k + (e.k === 1 ? ' Schlag' : ' Schläge') + '</b><i style="--k:' + Math.min(1, e.k / (e.max || Grabung.SCHLAG)) + '"></i></div>' +
  '<div class="dgFund" role="img" aria-label="' + e.I.filter(f => f.da).length + ' von ' + e.I.length + ' Funden ausgegraben">' + e.I.map(f => '<span class="' + (f.da ? 'da' : '') + '">' + clDigIco(f) + '</span>').join('') + '</div>' +
  '<div class="dgTools">' + [['hacke', 'Spitzhacke', '1 Schlag'], ['hammer', 'Hammer', '2 Schläge']].map(([k, n, t]) => '<button data-digw="' + k + '" aria-pressed="' + (e.w === k) + '"' + (e.k < Grabung.KOSTEN[k] ? ' disabled' : '') + '>' + CL_DIGW[k] + '<span><b>' + n + '</b><small>' + t + '</small></span></button>').join('') + '</div>';
const CL_DIGW = {
  hacke: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 41 31 15l4 3-18 26z" fill="#8a5a33"/><path d="M13 41 31 15l1.500 1L15 42.500z" fill="#b98352"/><path d="M8 14C17 4 32 4 43 20c-7-6-13-8-18-8S13 12 8 14z" fill="#aeb6bf"/><path d="M8 14C17 4 32 4 43 20 33 9 20 7 8 14z" fill="#e3e8ec"/><path d="m27 9 9 6-4 6-8-6z" fill="#59616b"/></svg>',
  hammer: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 42 27 19l4 3-16 23z" fill="#8a5a33"/><path d="M11 42 27 19l1.500 1L13 43.500z" fill="#b98352"/><path d="m21 4 22 15-7 11-22-15z" fill="#7e8791"/><path d="m21 4 22 15-2.500 4-22-15z" fill="#c9d0d6"/><path d="m21 4 4 2.700-7 11-4-2.700zM39 16.300l4 2.700-7 11-4-2.700z" fill="#59616b"/></svg>' };
function clDigScene(s, r, e, art, next) {
  const c = '#d9a066', S = (h, t, key, sub, b) => clEvScene('dig', c, h, t, key, sub, b);
  if (!e.T) return S(art(), 'Expedition ins Unterirdische', 'Hinter der Wand stecken <b>Energien</b>, <b>Sonderbonbons</b> und manchmal mehr.', 'Nach ' + CL.digSchlaege(r) + ' Schlägen stürzt sie ein.', '<button class="pri" id="clDigGo">Losgraben</button>');
  if (!e.ende) return S('<div class="dgW"><canvas class="dgB"></canvas>' + e.I.map(f => { const x = Math.min(...f.c.map(i => i % 6)), y = Math.min(...f.c.map(i => i / 6 | 0)), w = Math.max(...f.c.map(i => i % 6)) - x + 1, h = Math.max(...f.c.map(i => i / 6 | 0)) - y + 1; return '<span class="dgI" style="--x:' + x + ';--y:' + y + ';--w:' + w + ';--h:' + h + '">' + clDigIco(f) + '</span>'; }).join('') +
    '<canvas class="dgC"></canvas><canvas class="dgP" width="480" height="480"></canvas><div class="dgG">' + e.T.map((t, i) => '<button data-dig="' + i + '" aria-label="Reihe ' + ((i / 6 | 0) + 1) + ', Feld ' + (i % 6 + 1) + '"></button>').join('') + '</div></div>', '', '', '', clDigInfo(e)).replace('class="evx"', 'class="evx dgx"').replace('<h3></h3>', '');
  const F = e.I.filter(f => f.da), en = F.filter(f => f.k === 'energy'), n = F.filter(f => f.k === 'candy').length;
  const was = [en.length && (en.length > 1 ? '<b>' + en.length + ' Energien</b>' : '<b>1 ' + esc(TYP_W[en[0].t] || en[0].t) + '-Energie</b>'), n && '<b>' + n + (n > 1 ? ' Sonderbonbons' : ' Sonderbonbon') + '</b>', ...F.filter(f => f.k === 'stone' || f.k === 'item').map(f => '<b>' + esc(clDigN(f)) + '</b>')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' und $1');
  return S(F.length ? '<div class="dgErg">' + F.map(f => '<span>' + clDigIco(f) + '</span>').join('') + '</div>' : art(), e.ende === 'alles' ? 'Alles gefunden!' : 'Die Wand ist eingestürzt', was || 'Diesmal war nichts dabei.', e.bon ? 'Noch ' + e.bon + (e.bon > 1 ? ' Bonbons' : ' Bonbon') + '. Wer bekommt +1 Level?' : F.some(f => f.k === 'stone') ? 'Der Stein liegt im Beutel.' : '', e.bon ? clEvTeam(s, 'data-digb') : next);
}
function clDigMal(e, z) { // Wand malen. z = Ergebnis eines Schlags: nur die getroffenen Felder
  const c = $('clPop').querySelector('.dgC'); if (!c || !e.T) return; if (!z && c.dataset.da) return; if (!c.dataset.da) Grabung.boden($('clPop').querySelector('.dgB')); c.dataset.da = 1; Grabung.male(c, e, z?.ab.map(a => a[0]));
}
function clDigHit(s, r, i) {
  const e = r.event, w = e.w, z = CL.digHit(r, i); if (!z) return; save(); clDigMal(e, z);
  const pop = $('clPop'), body = pop.querySelector('.evBody'), p = pop.querySelector('.dgP'), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2, zu = e.ende === 'zu';
  for (const f of z.funde) { clLog('Ausgegraben: ' + clDigN(f) + '.', 'gain'); pop.querySelectorAll('.dgI')[e.I.indexOf(f)]?.classList.add('da'); }
  body.innerHTML = clDigInfo(e); if (!e.ende) clPopHtml = '<div class="ev">' + clEventHtml(s, r, clPoolMap(s)) + '</div>'; // schon gezeichnet, ohne die Wand neu aufzubauen
  navigator.vibrate?.(w === 'hammer' ? 30 : 14);
  const ms = ruhig ? 0 : Grabung.splitter(p, z.ab, w, zu); if (!ruhig) { const W = pop.querySelector('.dgW'); W.classList.remove('ruck'); void W.offsetWidth; W.classList.add('ruck'); }
  if (!e.ende) return; pop.querySelector('.dgG').inert = true;
  const d = ruhig ? 500 : zu ? ms + 250 : 1100; clDigBis = Date.now() + d; clearTimeout(clDigT); clDigT = setTimeout(() => clOn() && cur === s && clRender(), d);
}
// Globaler Tausch (gts.js): eins anbieten, dafür kommt ein Pokémon aus dem Team eines anderen Spielers (laufender Run oder Ruhmeshalle). Jedes eigene hat ein festes Gegenangebot
let clGtsL = null; // laufende Suche { e }
function clGtsSuche(s, r, e) {
  if (clGtsL?.e === e || !clLoadDone) return; const Q = clGtsL = { e }, E = [], ich = [r.name, s.shared?.me, r.name ? '' : namenLesen()[0]], warte = ms => new Promise(f => setTimeout(f, ms));
  let A = []; const wahl = () => CL.gtsWahl(r, halleNetz.L, ich, Math.random, Gts.N - A.length), hol = async () => {
    await Promise.race([halleHolen(true).then(() => { A = CL.gtsWahl(r, halleLive.L, ich, Math.random, Gts.N / 2, true); }), warte(5000)]).catch(err => console.warn('Globaler Tausch: laufende Runs', err));
    let L = wahl(), netz = true; if (!L.length) { await halleHolen().catch(() => { netz = false; }); L = wahl(); } if (!netz || !navigator.onLine) Q.netz = true;
    await Promise.all([...A, ...L].map(x => geistHole(s, x.e, [x.k]).then(o => { if (o[x.k.id]) E.push({ ...x, c: o[x.k.id] }); }).catch(() => { Q.netz = true; })));
  };
  Promise.all([Promise.race([hol(), warte(12000).then(() => { if (!E.length) Q.netz = true; })]), warte(KI.an ? 0 : 1800)]).catch(err => { console.warn('Globaler Tausch', err); Q.netz = true; }).then(() => {
    if (clGtsL === Q) clGtsL = null; if (s.cardlocke !== r || r.event !== e || e.an) return;
    if (!CL.gtsStart(r, E, clPoolMap(s), Math.random)) e.aus = Q.netz ? 'netz' : 'leer'; save(); if (cur === s && clOn()) clRender();
  });
}
// Kam das Pokémon aus einem laufenden Run, bekommt dessen Spieler dieselbe Frage. Ohne Internet bleibt die Anfrage in db.gtsPost liegen
function clGtsFrag(s, r, k, an, will) {
  db.gtsPost = [...(db.gtsPost || []), { id: uid(), an, will, von: nameRein(r.name || s.shared?.me || namenLesen()[0]) || 'Jemand', stufe: r.stage, tr: CL.trainerOf(r)?.n || '', t: Date.now(), k }].slice(-20); clGtsPost();
}
let clGtsLaeuft = false;
async function clGtsPost() {
  if (clGtsLaeuft || !db.gtsPost?.length) return; clGtsLaeuft = true;
  try {
    for (const q of [...db.gtsPost]) {
      await Promise.race([Shared.tauschSenden(q), new Promise((_, no) => setTimeout(() => no({ code: 'zeit' }), 15000))]).catch(err => { if (err?.code !== 'permission-denied') throw err; console.warn('Tauschanfrage abgelehnt', q.id); });
      db.gtsPost = db.gtsPost.filter(x => x.id !== q.id); save();
    }
  } catch (err) { console.warn('Tauschanfrage: Senden ging nicht', err); }
  clGtsLaeuft = false;
}
// Anfragen an den eigenen laufenden Run: beim Öffnen und höchstens alle 10 Minuten nachsehen, die Karten gleich mitladen. L: fertig geladene { id, will, k, e, c }
let clGtsAnf = { run: '', t: 0, L: [] };
async function clGtsSchau(s) {
  const r = s?.cardlocke; if (!CL.gtsAn() || r?.mode !== 'nuzlocke' || !r.halle || r.phase === 'over') return; clGtsPost();
  if (clGtsAnf.run === r.halle && Date.now() - clGtsAnf.t < 6e5) return; const Q = clGtsAnf = { run: r.halle, t: Date.now(), L: [] };
  try {
    for (const o of await Shared.tauschFuer(r.halle)) {
      const e = halleRein({ id: o.id, name: o.von, stufe: o.stufe, tr: o.tr, ende: false, team: [o.k] }), q = e && typeof o.will === 'string' && e.team[0]?.id && { id: e.id, will: o.will, k: e.team[0], e };
      if (!q || !CL.gtsGilt(r, q)) { Shared.tauschWeg(o.id).catch(() => {}); continue; } // Pokémon tot, getauscht oder schon beantwortet: Die Anfrage verfällt
      const c = (await geistHole(s, e, [q.k]).catch(() => ({})))[q.k.id]; if (c) Q.L.push({ ...q, c });
    }
  } catch (err) { Q.t = Date.now() - 54e4; console.warn('Tauschanfragen laden nicht', err); } // in 1 Minute wieder
  if (Q.L.length && cur === s && s.cardlocke === r && clOn() && !clFightOn && r.phase === 'fight') clRender();
}
function clGtsKommt(s, r) { // vor einem Kampf, höchstens eine je gewonnener Stufe
  if (clGtsAnf.run !== r.halle || !clGtsAnf.L.length || !clLoadDone || r.gtsW === r.wins || r.beg || r.arenaChoice || !CL.freiJetzt(r)) return false;
  while (clGtsAnf.L.length) { const q = clGtsAnf.L.shift(), ok = CL.gtsAnfrage(r, q, q.c); if (ok) { r.gtsW = r.wins; save(); } Shared.tauschWeg(q.id).catch(() => {}); if (ok) return true; }
  return false;
}
const gtsBild = '<canvas class="gtsG" width="800" height="800" aria-hidden="true"></canvas>';
const clGtsMal = e => { for (const c of $('clPop').querySelectorAll('.gtsG')) Gts.globus(c, e.orte || [], { sucht: e.type === 'gts' && !e.an && !e.aus, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches }); };
function clGtsWerte(s, m) { // Werte wie im eigenen Team. pick: welche eigene Attacke es hat, steht sonst in r.atk
  const r = s.cardlocke, alt = r.atk; if (m.pick != null) r.atk = { ...alt, [m.id]: m.pick }; try { return clFighter(s, m); } finally { if (m.pick != null) { if (alt) r.atk = alt; else delete r.atk; } }
}
function clGtsScene(s, r, P, e, next, no) {
  const S = (hero, h, key, sub, body, fx) => clEvScene('gts', '#4aa8ff', hero, h, key, sub, body, fx), rar = (c, m) => clRarName(CL.mitRar(c, m)), ico = m => [m.berry, m.berry2, m.item].filter(k => k && CL.ITEMS[k]).map(k => ClArt.itemIcon(k, 'msgIco')).join('');
  if (e.da) {
    const m = [...r.team, ...(r.bank || [])].find(m => m.id === e.da.id), c = m && P[m.id]; if (!c) return S(gtsBild, 'Globaler Tausch', 'Getauscht!', '', next);
    return S(clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, m.shiny, false, m.animatic), '', '', 'foil'), esc(c.name) + ' ist da!', 'Von <b>' + esc(e.da.von) + '</b>, jetzt dein <b>Level ' + m.level + '</b>', (e.da.an ? esc(e.da.von) + ' bekommt dafür ' + (e.da.n ? '<b>' + esc(e.da.n) + '</b>' : 'dein Pokémon') + ' angeboten.<br>' : '') + [m.berry, m.berry2, m.item].filter(k => k && CL.ITEMS[k]).map(k => ClArt.itemIcon(k, 'msgIco') + ' ' + esc(CL.ITEMS[k].n)).join(', '), next, 'gtsT');
  }
  if (e.aus) return S(gtsBild, e.aus === 'netz' ? 'Keine Verbindung' : 'Niemand da', e.aus === 'netz' ? 'Ohne Internet findest du keine anderen Spieler.' : 'Gerade hat niemand ein passendes Pokémon.', 'Dafür wartet ein anderes Event auf dich.', clEvBtns('<button id="clGtsNeu">Nochmal suchen</button>', '<button class="pri" id="clGtsWeg">Anderes Event</button>'));
  if (!e.an) { clGtsSuche(s, r, e); return S(gtsBild, 'Globaler Tausch', 'Suche nach anderen Spielern …', '', ''); }
  const x = e.wen && e.an[e.wen], m = x && CL.at(r, CL.idxOf(r, e.wen)); if (!m) return S(gtsBild, 'Globaler Tausch', 'Welches Pokémon bietest du an?', 'Ein anderer Spieler gibt dir dafür eins aus seinem Team: gleiches Level, ähnliche Seltenheit.', clEvTeam(s, 'data-gts', null, q => e.an[q.id] ? esc(rar(P[q.id], q)) : 'Kein Angebot').replace(/data-gts="(-?\d+)"/g, (_, j) => { const id = CL.at(r, +j).id; return 'data-gts="' + esc(id) + '"' + (e.an[id] ? '' : ' disabled'); }) + no('Weitergehen'));
  const n = x.m, a = P[m.id], b = P[n.id] || x.c, A = clGtsWerte(s, m), B = clGtsWerte(s, n), dmg = f => Math.round(f.dmg / Battle.DMG_SCALE), Z = [['Seltenheit', esc(rar(a, m)), esc(rar(b, n))]];
  if (A && B) Z.push(['KP', A.maxHp, B.maxHp, B.maxHp - A.maxHp], ['Schaden', dmg(A), dmg(B), dmg(B) - dmg(A)], ['Attacken', ...[A, B].map(f => f.moves.map(q => esc(q.def.n)).join('<br>'))]); if (ico(m) || ico(n)) Z.push(['Items', ico(m) ? ico(m) + ' behältst du' : 'keine', ico(n) || 'keine']);
  const lv = m.level === n.level ? 'Beide sind <b>Level ' + n.level + '</b>.' : 'Das neue hat <b>Level ' + n.level + '</b>.', von = esc(x.von), fest = n => esc(n).replace(/-/g, '\u2011'); // „Simsala-ex“ nicht trennen
  return S(clEvPoke(a, m, 'Du gibst') + '<span class="evArr" aria-hidden="true">' + CL_SWAP + '</span>' + clEvPoke(b, n, 'von ' + von), (e.anf ? 'Anfrage von ' : 'Tausch mit ') + von, e.anf ? von + ' möchte <b>' + fest(a.name) + '</b> und bietet <b>' + fest(b.name) + '</b>.' : lv, e.anf ? lv + ' Lehnst du ab, behältst du dein Pokémon.' : x.an ? 'Aus einem laufenden Run, gerade auf Stufe ' + x.st + '.' : 'Aus der Ruhmeshalle, der Run endete auf Stufe ' + x.st + '.',
    '<table class="gtsT"><tbody>' + Z.map(([t, u, v, d]) => '<tr><td>' + u + '</td><th>' + t + '</th><td' + (d ? ' class="' + (d > 0 ? 'mehr' : 'weniger') + '"' : '') + '>' + v + '</td></tr>').join('') + '</tbody></table>' + clEvBtns(e.anf ? no('Ablehnen') : '<button id="clGtsZ">Andere Wahl</button>', '<button class="pri" id="clGtsJa">' + (e.anf ? 'Annehmen' : 'Tauschen') + '</button>'), 'gtsT');
}
function clGtsIntro(a, m, b, n, e) { // die eigene Karte fliegt zum Globus, von dort kommt die neue
  if (!a || !b) return; const K = (c, q) => clImg({ ...c, img: Bilder.gross(c.img) }, q.shiny, false, q.animatic);
  clElite('i-gts', '<div class="elC"><canvas class="gtsG" width="800" height="800"></canvas><span class="gtA">' + K(a, m) + '</span><div class="elF"><span class="gtN">' + K(b, n) + '</span></div></div><i class="elB"></i><div class="elT"><small>Tausch mit ' + esc(e.da.von) + '</small><b class="lang">' + esc(b.name) + '</b><span>gehört jetzt dir!</span></div>', 3900);
  Gts.globus($('clEl').querySelector('.gtsG'), [e.da.von], { ziel: e.da.von });
}
// Edelsteine (schmiede.js): Granforgita schlägt deinen Stein auf, Zobiris frisst drei bestimmte Steine
const SM_KARTE = { gran: 'sv/sv02/105', zob: 'me/me02/059' };
let clSmT0 = 0, clSmZu = 0, clSmLauf = 0, clSmKaut = -1; // clSmKaut: diesen Stein frisst Zobiris gerade · Start des Zeigers, bis dahin zählt kein Schlag, laufende Nummer der Zeigerbewegung
const clSmRuhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2;
const clSmLeiste = e => { const n = Math.min(e.q.length, Schmiede.SCHLAEGE - 1), z = e.z[n], b = (w, c) => '<i class="' + c + '" style="left:' + ((z - w / 2) * 100).toFixed(2) + '%;width:' + (w * 100).toFixed(2) + '%"></i>'; return '<div class="smL" aria-hidden="true">' + b(Schmiede.GUT[n], 'gut') + b(Schmiede.PERFEKT[n], 'perf') + '<b></b></div>'; };
const clSmMarken = e => '<div class="smM">' + e.z.map((_, i) => { const q = e.q[i]; return '<span class="' + (q == null ? i === e.q.length && !e.ende ? 'dran' : '' : ['weg', 'gut', 'perf'][q]) + '">' + (q == null ? 'Schlag ' + (i + 1) : ['Daneben', 'Gut', 'Perfekt'][q]) + '</span>'; }).join('') + '</div>';
const clSmInfo = e => clSmMarken(e) + clSmLeiste(e) + '<p class="evSub">Triff den hellen Bereich. Dreimal die goldene Mitte gibt 2 Energien.</p><button class="pri smGo" data-sm="schlag">Zuschlagen</button>';
function clSmScene(s, r, e, next) {
  const P = clPoolMap(s), f = k => clEvFig(clEvCard(SM_KARTE[k], k), '', '', 'foil'), w = t => esc(TYP_W[t] || t);
  if (!e.wer) { CL.schmiedeStart(r, Math.random, P); save(); }
  if (e.wer === 'gran') {
    const S = (h, t, key, sub, b, fx) => clEvScene('gran', '#e08a4a', h, t, key, sub, b, fx);
    if (!e.t) {
      const L = e.mit ? [e.mit] : Object.keys(CL.STONES).filter(t => r.bag[t] > 0);
      return S(f('gran'), 'Granforgita', e.mit ? 'Es hat einen <b>' + esc(CL.STONES[e.mit]) + '</b> für dich dabei.' : 'Welchen Stein soll es zerschlagen?', 'Triffst du dreimal, bekommst du <b>1 Energie</b> seines Typs. Schlägst du daneben, ist er weg.',
        '<div class="smS' + (L.length > 4 ? ' eng' : '') + '">' + L.map(t => '<button data-smst="' + t + '"' + (e.mit || CL.typOffen(r, t) ? '' : ' disabled') + '>' + ClArt.stone(t) + '<b>' + esc(CL.STONES[t]) + '</b>' + (e.mit ? '' : '<small>' + (CL.typOffen(r, t) ? r.bag[t] + ' im Beutel' : 'Zweig ist fertig') + '</small>') + '</button>').join('') + '</div><button id="clNo">Weggehen</button>');
    }
    if (!e.ende) return S('<div class="smW" data-sm="buehne"><div class="smK">' + clEvCard(SM_KARTE.gran, 'gran') + '</div>' + Schmiede.AMBOSS + '<div class="smSt">' + ClArt.stone(e.t) + '<div class="smRi">' + Schmiede.risse(e.q.length, ClArt.STONE_COL[e.t][1]) + '</div></div>' + Schmiede.HAMMER + '<canvas width="800" height="800"></canvas></div>', '', '', '', clSmInfo(e)).replace('class="evx"', 'class="evx smx"').replace('<h3></h3>', '');
    if (!e.n) return S(f('gran'), 'Zersprungen!', 'Vom <b>' + esc(CL.STONES[e.t]) + '</b> sind nur Splitter übrig.', '', next);
    return clSmLohn(r, Array(e.n).fill(e.t), e.n > 1 ? 'Dreimal perfekt!' : 'Der Stein ist offen!', next);
  }
  const da = e.w.filter((t, i) => !e.ab[i] && r.bag[t] > 0), fertig = i => e.ab[i] && i !== clSmKaut, satt = e.w.every((_, i) => fertig(i)), n = e.w.filter((_, i) => fertig(i)).length;
  return clEvScene('zob', '#8f6ad8', f('zob'), satt ? 'Zobiris ist satt!' : 'Zobiris', satt ? 'Du hast <b>3 Energien</b> bekommen.' : n ? 'Es will noch mehr.' : 'Es will genau diese <b>3 Steine</b> fressen.', satt ? '' : da.length ? 'Für jeden bekommst du 1 Energie seines Typs.' : n ? 'Was noch fehlt, will es auch beim nächsten Treffen.' : 'Du hast keinen davon. Es will sie auch beim nächsten Treffen.',
    '<div class="smS">' + e.w.map((t, i) => { const kaut = i === clSmKaut, hat = kaut || r.bag[t] > 0; return fertig(i) ? '<span class="ab">' + ClArt.energy(t) + '<b>' + w(t) + '-Energie</b><small>Erhalten</small></span>' : '<button data-smgib="' + i + '"' + (kaut ? ' class="leer"' : '') + (hat ? '' : ' disabled') + '>' + ClArt.stone(t) + '<b>' + esc(CL.STONES[t]) + '</b><small>' + (hat ? 'Abgeben' : 'Fehlt dir') + '</small></button>'; }).join('') + '</div>' + (n ? next : '<button id="clNo">Weggehen</button>'));
}
function clSmLohn(r, L, titel, next) { // 1 Energie: als Körper wie im Kraftwerk, 2 gleiche nebeneinander
  const t = L[0], o = clTiLook({ k: 'energy', t }), wt = esc(TYP_W[t] || t), key = '<b>' + L.length + ' ' + wt + '-Energie' + (L.length > 1 ? 'n' : '') + '</b>: ' + L.length + (L.length > 1 ? ' Skills' : ' Skill') + ' für ' + wt + '-Pokémon', knopf = CL.skillFree(r).includes(t) ? '<button class="pri" data-skt="' + esc(t) + '">Skill wählen</button><button id="clNext">Später</button>' : next;
  if (L.length > 1) return clEvScene('gran', o.a, '<div class="dgErg">' + L.map(t => '<span>' + ClArt.energy(t) + '</span>').join('') + '</div>', titel, key, 'Gilt den ganzen Run.', knopf, 'plantOn');
  return clEvScene('gran', o.a, '<figure class="evFig tiFig tiI">' + clBoostIcon({ k: 'energy', t }) + '</figure>', titel, key, 'Gilt den ganzen Run.', knopf, 'plantOn').replace('data-ev="gran"', 'data-ev="gran" data-item="energy" data-t="' + t + '" data-col2="' + o.b + '"');
}
function clSmZeiger() { // Zeiger läuft, solange der Balken zu sehen ist
  const b = $('clPop').querySelector('.smL b'), e = cur?.cardlocke?.event; if (!b || !e?.z || b.dataset.an) return; b.dataset.an = 1; const id = ++clSmLauf; clSmT0 = Math.max(performance.now(), clSmZu);
  const bild = now => { if (id !== clSmLauf || !b.isConnected || e.ende) return; b.style.left = (Schmiede.lage(Math.max(0, now - clSmT0), e.q.length) * 100).toFixed(2) + '%'; requestAnimationFrame(bild); }; requestAnimationFrame(bild);
}
function clSmHau(s, r, zeit) { // zeit: wann getippt wurde (wie performance.now()). Die KI trifft so gut wie ein geübter Mensch
  const e = r.event; if (!e?.z || e.ende || zeit < clSmZu || !$('clPop').querySelector('.smW')) return;
  const x = Schmiede.lage(Math.max(0, zeit - clSmT0), e.q.length), z = Math.random(), q = KI.an ? z < 0.6 ? 2 : z < 0.97 ? 1 : 0 : Schmiede.wert(e, x); if (!CL.schmiedeSchlag(r, q)) return;
  if (e.ende) { delete e.seen; clLog(e.n ? 'Granforgita: ' + e.n + ' ' + (TYP_W[e.t] || e.t) + '-Energie' + (e.n > 1 ? 'n' : '') + '.' : 'Der ' + CL.STONES[e.t] + ' ist zersprungen.', e.n ? 'gain' : ''); } save();
  const pop = $('clPop'), W = pop.querySelector('.smW'), ruhig = clSmRuhig(), C = ClArt.STONE_COL[e.t], H = W.querySelector('.smH'), St = W.querySelector('.smSt'), cv = W.querySelector('canvas'), hin = ruhig ? 0 : 120, body = pop.querySelector('.evBody'), bb = pop.querySelector('.smL b');
  clSmLauf++; if (bb && !KI.an) bb.style.left = (x * 100).toFixed(2) + '%'; body.querySelector('.smL')?.classList.add(['weg', 'gut', 'perf'][q]); const M = body.querySelector('.smM'); if (M) M.outerHTML = clSmMarken(e);
  const ms = e.ende ? ruhig ? 500 : 1150 : 620; clSmZu = performance.now() + ms; clDigBis = Date.now() + ms; const go = body.querySelector('.smGo'); if (go) go.setAttribute('aria-disabled', 'true');
  if (!ruhig) H.animate([{ transform: 'rotate(21deg)' }, { transform: 'rotate(29deg)', offset: .1, easing: 'cubic-bezier(.6,0,1,.6)' }, { transform: 'rotate(0deg)', offset: .24 }, { transform: 'rotate(0deg)', offset: .36, easing: 'ease-out' }, { transform: 'rotate(21deg)' }], { duration: 500 });
  setTimeout(() => { if (!W.isConnected) return; navigator.vibrate?.(q === 2 ? [24, 30, 24] : q ? 26 : 60);
    if (!e.ende) W.querySelector('.smRi').innerHTML = Schmiede.risse(e.q.length, C[1]); else St.classList.add('weg');
    if (ruhig) return; Schmiede.splitter(cv, .5, .6, e.ende === 'kaputt' ? 'bruch' : e.ende ? 'licht' : 'funken', C, q); W.classList.remove('ruck'); void W.offsetWidth; W.classList.add('ruck'); if (e.ende === 'offen') W.style.setProperty('--li', C[1]), W.classList.add('auf');
  }, hin);
  setTimeout(() => { if (!clOn() || cur !== s) return; if (e.ende) return clRender(); if (!W.isConnected || r.event !== e) return; body.innerHTML = clSmInfo(e); clPopHtml = '<div class="ev">' + clEventHtml(s, r, clPoolMap(s)) + '</div>'; clSmZeiger(); }, ms);
}
function clSmGib(s, r, i) { // Stein fliegt ins Maul, Zobiris kaut, die Energie springt heraus
  const e = r.event, t = e?.w?.[i], pop = $('clPop'), b = pop.querySelector('[data-smgib="' + i + '"]'), fig = pop.querySelector('.evHero .evCard'); if (!b || performance.now() < clSmZu || !CL.schmiedeGib(r, i)) return;
  clLog('Zobiris frisst deinen ' + CL.STONES[t] + ': 1 ' + (TYP_W[t] || t) + '-Energie.', 'gain'); save(); if (clSmRuhig() || !fig) return clRender(); clSmKaut = i;
  const X = $('clx').getBoundingClientRect(), a = b.querySelector('svg').getBoundingClientRect(), k = fig.getBoundingClientRect(), ziel = [k.left + k.width * .47, k.top + k.height * .27], el = document.createElement('div'), flug = (von, nach, ms, gross, klein) => el.animate([{ transform: 'translate(' + von[0] + 'px,' + von[1] + 'px) scale(' + gross + ')' }, { transform: 'translate(' + (von[0] + nach[0]) / 2 + 'px,' + (Math.min(von[1], nach[1]) - 40) + 'px) scale(1.15) rotate(120deg)', offset: .5 }, { transform: 'translate(' + nach[0] + 'px,' + nach[1] + 'px) scale(' + klein + ') rotate(' + (gross ? 260 : 360) + 'deg)' }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
  const start = [a.left - X.left, a.top - X.top], mund = [ziel[0] - X.left - a.width / 2, ziel[1] - X.top - a.height / 2]; el.className = 'smF'; el.style.width = el.style.height = a.width + 'px'; el.innerHTML = ClArt.stone(t); $('clx').append(el); b.classList.add('leer'); clSmZu = performance.now() + 1750; clDigBis = Date.now() + 1750;
  const cv = document.createElement('canvas'); cv.width = cv.height = 600; cv.className = 'smF'; cv.style.cssText = 'width:300px;height:300px;transform:translate(' + (ziel[0] - X.left - 150) + 'px,' + (ziel[1] - X.top - 150) + 'px)'; $('clx').append(cv);
  flug(start, mund, 480, 1, .5).onfinish = () => { el.innerHTML = ''; navigator.vibrate?.([18, 60, 18, 60, 18]); let n = 0; const biss = () => { Schmiede.splitter(cv, .5, .5, n === 2 ? 'bruch' : 'funken', ClArt.STONE_COL[t], 0); if (++n < 3) setTimeout(biss, 170); }; biss();
    fig.animate([0, -3, 2.5, -3, 2.5, -2, 0].map((g, i) => ({ transform: 'rotate(' + g + 'deg) scale(' + (i % 2 ? 1.035 : 1) + ')' })), { duration: 560 }).onfinish = () => { el.innerHTML = ClArt.energy(t); flug(mund, start, 560, .2, 1); }; };
  setTimeout(() => { el.remove(); cv.remove(); clSmKaut = -1; if (clOn() && cur === s) clRender(); }, 1750);
}
// Aprikoko-Hersteller: gibt einmal den Auftrag für die Beerentasche
const clBeN = k => esc(CL.ITEMS[k].n).replace(/beere$/, '\u00adbeere');
const clAufBe = (a, da = a.h) => '<span class="pgBe">' + Object.keys(a.s).map(k => { const n = Math.min(a.s[k], da[k] || 0); return '<span' + (n >= a.s[k] ? ' class="da"' : '') + '>' + ClArt.itemIcon(k) + '<b>' + n + '/' + a.s[k] + '</b><small>' + clBeN(k) + '</small></span>'; }).join('') + '</span>'; // die Sorten mit Stand
const clAufDa = a => { const H = clFightOn && arena?.sim?.aufH || {}; return Object.fromEntries(Object.keys(a.s).map(k => [k, (a.h[k] || 0) + (H[k] || 0)])); };
const clApScene = (r, e) => clEvScene('apri', '#8fc45a', clEvFig(clEvCard(EV_CARDS.apri[0], 'apri'), '', '', 'foil'), 'Aprikoko-Hersteller', 'Bring mir diese <b>' + e.auf.n + ' Beeren</b>, dann bekommst du die Beerentasche.', 'Der Auftrag läuft neben deinen anderen und verfällt nicht.',
  '<div class="pg gross">' + clPgC(clAufSeed(e.auf)) + '<span class="pgT"><b>' + esc(clAufN(e.auf)) + '</b>' + clAufBe(e.auf) + '</span></div><button class="pri" id="clApJa">Auftrag annehmen</button>');
const clTaNeu = () => clEvScene('apri', '#6fbf4a', clTiFig('tasche'), 'Beerentasche!', 'Der Auftrag vom Aprikoko-Hersteller ist erfüllt.', 'Hier lagerst du bis zu <b>' + CL.TASCHE_N + ' Beeren</b>. Du findest sie in deinem Beutel.', '<button class="pri" id="clTaOk">Weiter</button>').replace('data-ev="apri"', 'data-ev="apri" data-item="tasche" data-col2="#ffd27a"');
// Beerentasche: Knopf beim Beerenbaum und bei gefundenen Beeren, im Beutel ein eigenes Untermenü
const clTaKnopf = r => CL.tascheFrei(r) > 0 ? '<button data-intasche="1">In die Beerentasche</button>' : '';
const clTaInhalt = r => '<span class="taI">' + Array.from({ length: CL.TASCHE_N }, (_, i) => { const k = (r.beeren || [])[i]; return k ? '<i title="' + esc(CL.ITEMS[k].n) + '">' + ClArt.itemIcon(k) + '</i>' : '<i></i>'; }).join('') + '</span>';
function clShTasche(s, r, P) {
  const L = r.beeren || [], los = !clFightOn && CL.canMove(r), i = clSheet.ta, k = los && i != null && L[i], zu = '<div class="clBtns taB" style="display:block;margin-top:12px"><button data-tasche="0">Zurück zum Beutel</button></div>';
  if (k) return '<div class="itGive"><h3>' + ClArt.itemIcon(k) + ' ' + esc(CL.ITEMS[k].n) + '</h3><p class="muted">Wer bekommt sie? Trägt es schon ' + (CL.twoB(r) ? 'zwei' : 'eine') + ', kommt die alte in die Tasche.' + (CL.twoB(r) ? ' Die gleiche Beere geht nicht doppelt.' : '') + '</p>' + clEvTeam(s, 'data-tagib', (x, j) => CL.canGive(r, j, k) && CL.tascheAlt(r, i, j) !== k) + '<div class="clBtns"><button data-taw="">Zurück</button></div></div>';
  const T = los && L.length < CL.TASCHE_N ? CL.tascheLager(r) : [], t = los ? 'button' : 'div';
  return '<h3>' + clBoostIcon({ k: 'tasche' }, 'taK') + ' Beerentasche</h3><div class="taS">' + Array.from({ length: CL.TASCHE_N }, (_, q) => L[q] ? '<' + t + ' class="taF"' + (los ? ' data-taw="' + q + '"' : '') + '><i>' + ClArt.itemIcon(L[q]) + '</i><b>' + clBeN(L[q]) + '</b></' + t + '>' : '<div class="taF"><i></i><b class="muted">frei</b></div>').join('') + '</div>' +
    '<p class="muted" style="text-align:center">' + (clFightOn ? 'Nach dem Kampf kannst du sie verteilen.' : !los ? 'Triff erst die offene Entscheidung.' : L.length ? 'Tippe eine Beere an, um sie einem Pokémon zu geben.' : 'Noch leer.') + '</p>' +
    (T.length ? '<h4>Aus dem Team einlagern</h4><div class="smS' + (T.length > 4 ? ' eng' : '') + '">' + T.map(b => '<button data-tarein="' + b.j + ':' + b.s + '">' + ClArt.itemIcon(b.k) + '<b>' + clBeN(b.k) + '</b><small>' + esc(P[b.id]?.name || '') + '</small></button>').join('') + '</div>' : '') + zu;
}
// Alph-Ruinen (alph.js): Karte, Steinbild, Wahl des Worts, Wort aus lebenden Icognito
const clAlTafel = (e, cls, mehr) => '<div class="alW' + (cls ? ' ' + cls : '') + '"><canvas class="alR"></canvas><div class="alB">' + Array.from({ length: Alph.FELDER }, (_, t) => { const i = e.b.indexOf(t), l = t === Alph.LUECKE; return '<button' + (l ? ' class="alS" tabindex="-1" aria-hidden="true"' : ' data-alph="' + t + '" aria-label="Stein ' + (t + 1) + ', Reihe ' + ((i / 3 | 0) + 1) + ', Spalte ' + (i % 3 + 1) + '"') + ' style="--x:' + i % 3 + ';--y:' + (i / 3 | 0) + '"><canvas></canvas></button>'; }).join('') + '</div><canvas class="alG"></canvas>' + (mehr || '') + '</div>';
const clAlInfo = e => '<div class="alI"><canvas class="alV" role="img" aria-label="So sieht das fertige Bild aus"></canvas><div class="dgBar"><b>' + (e.k === 1 ? 'Noch 1 Zug' : 'Noch ' + e.k + ' Züge') + '</b><i style="--k:' + e.k / Alph.ZUEGE + '"></i></div><small>Links siehst du das fertige Bild.</small></div>';
function clAlScene(e, art, next, no) {
  const c = '#d8b878', S = (h, t, key, sub, b, fx) => clEvScene('alph', c, h, t, key, sub, b, fx);
  if (!e.b) return S(art(), 'Alph-Ruinen', 'An der Wand hängt ein <b>zerbrochenes Steinbild</b>.', 'Schieb es in ' + Alph.ZUEGE + ' Zügen zusammen. Das bringt ' + Alph.BASIS + ' Stufen Bonus, jeder übrige Zug 1 Stufe mehr.', '<button class="pri" id="clAlGo">Versuchen</button>' + no('Weitergehen'));
  if (!e.ende) return S(clAlTafel(e), '', '', '', clAlInfo(e) + no('Weitergehen')).replace('class="evx"', 'class="evx alx"').replace('<h3></h3>', '');
  if (e.ende === 'zu') return S(clAlTafel(e), 'Die Ruinen bleiben still', 'Deine Züge sind aufgebraucht.', '', next).replace('class="evx"', 'class="evx alx"');
  if (e.wort) { const W = Alph.WORT[e.wort]; return clEvScene('alph', W.c, '<div class="alT">' + Alph.wort(e.wort) + '</div>', e.wort + '!', '<b>' + esc(W.d) + '</b>', 'Gilt für dein ganzes Team, ' + Alph.lang(e) + '.', next, 'alphOn'); }
  const F = [['A', -230, -190, -14], ['N', 215, -205, 12], ['?', -255, 70, -8], ['O', 245, 50, 10], ['!', 20, -250, 6], ['E', -130, 235, 9], ['Y', 165, 225, -12]];
  return S(clAlTafel(e, 'fertig', '<div class="alF">' + F.map(([z, x, y, w], i) => '<i style="--i:' + i + ';--x:' + x + ';--y:' + y + ';--r:' + w + 'deg">' + Alph.ico(z) + '</i>').join('') + '</div>'), 'Die Icognito erwachen!', 'Such dir <b>ein Wort</b> aus.', (e.k ? Alph.BASIS + ' Stufen fürs Schaffen, ' + e.k + ' für ' + (e.k === 1 ? 'den übrigen Zug' : 'übrige Züge') + '.' : 'Mit dem letzten Zug geschafft!') + ' Es hilft deinem ganzen Team ' + Alph.lang(e) + '.',
    '<div class="alL">' + e.w.map(w => '<button data-alwort="' + w + '" style="--c:' + Alph.WORT[w].c + '">' + Alph.wort(w) + '<span><b>' + w + '</b><span>' + esc(Alph.WORT[w].d) + '</span></span></button>').join('') + '</div>', 'alphOn');
}
function clAlMal(e) { // Rahmen, Steine, Leuchten und Vorlage malen, einmal je Aufbau
  const p = $('clPop'), R = p.querySelector('.alR'); if (R && !R.dataset.da) { R.dataset.da = 1; Alph.rahmen(R); p.querySelectorAll('.alB canvas').forEach((c, t) => Alph.stein(c, e.m, t)); if (e.ende === 'klar') Alph.glut(p.querySelector('.alG'), e.m); }
  const V = p.querySelector('.alV'); if (V && !V.dataset.da) { V.dataset.da = 1; Alph.vorlage(V, e.m); }
}
let clAlT = 0;
function clAlZug(s, r, t) { // Stein t schieben, ohne das Bild neu aufzubauen
  const e = r.event, z = CL.alphZieh(r, e.b.indexOf(t), Math.random); if (!z) return; save(); navigator.vibrate?.(10);
  const pop = $('clPop'), W = pop.querySelector('.alW'), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches || KI.an && btSpeed === 2;
  W.querySelectorAll('.alB button').forEach((b, t) => { const i = e.b.indexOf(t); b.style.setProperty('--x', i % 3); b.style.setProperty('--y', i / 3 | 0); if (t !== Alph.LUECKE) b.setAttribute('aria-label', 'Stein ' + (t + 1) + ', Reihe ' + ((i / 3 | 0) + 1) + ', Spalte ' + (i % 3 + 1)); });
  pop.querySelector('.dgBar b').textContent = e.k === 1 ? 'Noch 1 Zug' : 'Noch ' + e.k + ' Züge'; pop.querySelector('.dgBar i').style.setProperty('--k', e.k / Alph.ZUEGE);
  if (!e.ende) { clPopHtml = '<div class="ev">' + clEventHtml(s, r, clPoolMap(s)) + '</div>'; return; } // schon gezeichnet
  pop.querySelector('.alB').inert = true; if (e.ende === 'klar') { Alph.glut(W.querySelector('.alG'), e.m); EvFx.warm('psi'); void W.offsetWidth; W.classList.add('fertig', 'neu'); navigator.vibrate?.([20, 200, 60]); }
  clearTimeout(clAlT); clAlT = setTimeout(() => clOn() && cur === s && clRender(), ruhig ? 300 : e.ende === 'klar' ? 1900 : 500);
}
// Steine reagieren schon beim Berühren, so gehen Tippen und Wischen. Der Klick danach zählt nur von Tastatur und KI (detail 0)
$('clPop').addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-alph]'), r = cur?.cardlocke; if (b && !e.button && r?.event?.b && !r.event.ende) clAlZug(cur, r, +b.dataset.alph); });
$('clPop').addEventListener('click', e => { if (e.detail && e.target.closest?.('[data-alph]')) { e.stopPropagation(); e.preventDefault(); } }, true);
// Barschwa angeln (angeln.js, angeln-bild.js): See, Hinweise, Fang und die Entwicklung zu Milotic
const AN_TXT = { erst: 'leer', nah: 'näher', gleich: 'gleich', fern: 'weiter', da: 'Biss!' };
const AN_SATZ = { erst: 'Daneben. Ab jetzt siehst du, ob du näher kommst.', nah: 'Näher dran als beim Wurf davor!', gleich: 'Genauso weit weg wie davor.', fern: 'Weiter weg als beim Wurf davor.', da: 'Da zappelt etwas!' };
const clAnMarke = (w, n, neu) => '<span class="anM ' + w.h + (neu ? ' neu' : '') + '"><b>' + (n + 1) + '</b><em>' + AN_TXT[w.h] + '</em></span>';
function clAnTafel(e, neu) { // neu: Der letzte Wurf fliegt gerade, sein Hinweis kommt erst nach der Landung
  return '<div class="anW' + (e.ende ? ' vorbei' : '') + '"><canvas class="anC"></canvas><div class="anB">' + Array.from({ length: Angeln.FELDER }, (_, i) => {
    const n = e.w.findIndex(w => w.i === i), w = e.w[n], hier = e.ende === 'weg' && e.z === i;
    return '<button data-angel="' + i + '"' + (w || e.ende ? ' disabled' : '') + (hier ? ' class="hier"' : '') + ' aria-label="Reihe ' + ((i / Angeln.SP | 0) + 1) + ', Feld ' + (i % Angeln.SP + 1) + (w ? ', Wurf ' + (n + 1) + ': ' + AN_TXT[w.h] : hier ? ', hier war Barschwa' : '') + '">' + (w ? clAnMarke(w, n, neu && n === e.w.length - 1) : '') + '</button>';
  }).join('') + '</div></div>';
}
const clAnInfo = e => { const k = Angeln.rest(e), l = e.w[e.w.length - 1]; return '<div class="anI"><div class="dgBar"><b>' + (k === 1 ? 'Noch 1 Wurf' : 'Noch ' + k + ' Würfe') + '</b><i style="--k:' + k / Angeln.WUERFE + '"></i></div><p class="' + (l ? l.h : '') + '" aria-live="polite">' + (l ? AN_SATZ[l.h] : 'Tipp auf ein Feld im See.') + '</p></div>'; };
function clAnScene(r, P, e, art, next, no) {
  const S = (h, t, key, sub, b) => clEvScene('angeln', '#6fd0e8', h, t, key, sub, b), breit = x => x.replace('class="evx"', 'class="evx anx"').replace('<h3></h3>', '');
  if (!e.w) return S(art(), 'Barschwa angeln', 'In einem von ' + Angeln.FELDER + ' Feldern im See steckt <b>Barschwa</b>.', 'Du hast ' + Angeln.WUERFE + ' Würfe. Nach jedem siehst du, ob du näher dran bist.', '<button class="pri" id="clAnGo">Angeln</button>' + no('Weitergehen'));
  if (!e.ende) return breit(S(clAnTafel(e), '', '', '', clAnInfo(e) + no('Aufhören')));
  const o = e.leg, c = o && P[o.id];
  if (!c) return breit(S(clAnTafel(e), 'Barschwa ist entwischt', 'Es war im <b>markierten Feld</b>.', '', next));
  return S(clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(c.name) + ' gefangen!', 'Wird nach <b>' + clAnUps() + '</b> zu Milotic.', 'Level ' + o.level + ', ' + esc(typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : ''),
    '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Freilassen')));
}
function clAnMal(e) { AngelnBild.laden(); const k = $('clPop').querySelector('.anC'); if (k && !k.dataset.da) { k.dataset.da = 1; AngelnBild.zeig(k, e); } }
let clAnT = 0, clAnZu = 0;
function clAnWurf(s, r, i) { // auswerfen, ohne das Bild neu aufzubauen
  const e = r.event; if (Date.now() < clAnZu) return; const h = CL.angelWurf(r, i, Math.random); if (!h) return;
  const ruhig = AngelnBild.still() || KI.an && btSpeed === 2, pop = $('clPop'), W = pop.querySelector('.anW'); clAnZu = Date.now() + (ruhig ? 0 : 500); save(); navigator.vibrate?.(10);
  const q = document.createElement('div'); q.innerHTML = clAnTafel(e, true); W.querySelector('.anB').replaceWith(q.querySelector('.anB')); W.classList.toggle('vorbei', !!e.ende); q.innerHTML = clAnInfo(e); q.querySelector('p').classList.add('neu'); pop.querySelector('.anI').replaceWith(q.firstChild);
  if (e.ende) { const b = pop.querySelector('#clNo'); if (b) b.disabled = true; } AngelnBild.wurf(); clLog('🎣 Wurf ' + e.w.length + ': ' + (h === 'da' ? 'Barschwa hat angebissen!' : AN_SATZ[h]), h === 'da' ? 'gain' : '');
  if (!e.ende) { clPopHtml = '<div class="ev">' + clEventHtml(s, r, clPoolMap(s)) + '</div>'; return; } // schon gezeichnet
  if (h === 'da' && !ruhig) setTimeout(() => navigator.vibrate?.([30, 60, 90]), 950);
  clearTimeout(clAnT); clAnT = setTimeout(() => clOn() && cur === s && clRender(), ruhig ? 300 : h === 'da' ? AngelnBild.DANACH : 1100);
}
// Barschwa ist so weit: Es wird zu Milotic, mit demselben Auftritt wie bei der Entwicklung aus der Kartenwahl. Läuft noch ein Banner, wartet es
function clAnReif(r) {
  if (!r || r.phase === 'over' || clFightOn || clReist || clPopHold > Date.now()) return; const q = CL.angelReif(r, Math.random); if (!q) return;
  save(); clLog(q.alt.name + ' entwickelt sich zu ' + q.neu.name + '!', 'gain'); if (!clEvoIntro(q.alt, q.neu, q.m, q.vor, null, null)) clBanner('Entwicklung', q.alt.name + ' wird zu ' + q.neu.name + '!', 'evo');
}
const clAnUps = () => Angeln.REIF.join(' bis ') + ' Level-Ups';
function clAnNoch(m) { return Angeln.wartet(m) ? '<p class="anNoch">Wird nach <b>' + clAnUps() + '</b> zu Milotic. Bisher: <b>' + Angeln.ups(m) + '</b></p>' : ''; }
function clIcogDraw() { // Wörter der Icognito oben links: nur das Icognito und die Stufen übrig (Jan, 02.01.2027). Antippen nennt das Wort und erklärt die Wirkung (effekte.js)
  const r = cur?.cardlocke, L = r && r.phase !== 'over' && r.icog || [], el = $('clIcog'), key = L.map(q => q.w + q.n).join(); if (el.dataset.k === key) return; const alt = el.dataset.k; el.dataset.k = key; if (el.hidden !== !L.length) { el.hidden = !L.length; clLayoutSoon(); }
  el.innerHTML = L.map(q => { const W = Alph.WORT[q.w], n = q.n + (q.n > 1 ? ' Stufen' : ' Stufe'); return '<button' + (alt ? ' class="um"' : '') + ' style="--c:' + W.c + '" data-effn="' + q.w + '" data-effd="' + esc(W.d + ' für dein ganzes Team. Noch ' + n + '.') + '" data-effc="' + W.c + '" aria-label="' + q.w + ': ' + esc(W.d) + ', noch ' + n + '">' + Alph.ico(q.w[0]) + '<em>' + q.n + '</em></button>'; }).join('');
}
// Pandirs Tanz (tanz-ui.js)
const clTanz = TanzUI({ $, CL, clEvScene, clEvArt, clImg, clPoolMap, save, clOn, clRender, clLog, cur: () => cur, tempo: () => btSpeed, pause: ms => { clDigBis = Date.now() + ms; } });
// Aufträge (auftrag.js): Pergamentblätter auf dem Schreibtisch von Zelestis (Team Galaktik, Hisui)
const AUF_KARTE = 'swsh/swsh10/183', clAufN = a => Auftrag.name(a), clAufT = a => Auftrag.text(a, t => esc(TYP_W[t] || t)).replace(/(\d+) (?=[A-Z])/g, '$1\u00a0');
const clPgC = n => '<canvas class="pgC" data-pg="' + n + '" aria-hidden="true"></canvas>', clAufSeed = a => a.k.length * 31 + a.k.charCodeAt(0) * 7 + a.n;
function clPgMal(el) { for (const c of el.querySelectorAll('.pgC')) { const w = c.offsetWidth, h = c.offsetHeight; if (!w || !h || c.dataset.g === w + 'x' + h) continue; c.dataset.g = w + 'x' + h; Auftrag.pergament(c, w, h, +c.dataset.pg); } }
const clAufPk = a => a.pk === 'gold' ? '1 Premium-Booster' : '1 Booster';
const clAufLohnT = a => [a.en && '1 ' + esc(TYP_W[a.en] || a.en) + '-Energie', a.lv && a.lv + ' Level', a.sk && a.sk + ' zufällige Skills', a.plan && 'Trainingsplan', a.fo && '1 Fossil-Teil', a.pk && clAufPk(a)].filter(Boolean).join(' und ');
// Belohnung als Siegel: Antippen beschreibt den Lohn im Mini-Fenster (effekte.js), auf dem Blatt steht er nicht mehr (Jan, 31.12.2026)
const clAufS = (n, d, c, bild, cls) => '<i' + (cls ? ' class="' + cls + '"' : '') + ' role="button" tabindex="0" data-effn="' + esc(n) + '" data-effd="' + esc(d) + '" data-effc="' + c + '" aria-label="Lohn: ' + esc(n) + '">' + bild + '</i>';
const clAufSiegel = (a, r = cur?.cardlocke) => '<span class="pgS">' + [
  a.en && clAufS(clAufLohnT({ en: a.en }), clBoostDesc({ k: 'energy', t: a.en }), ['Darkness', 'Colorless'].includes(a.en) ? '#e6bd62' : ClArt.EN_COL[a.en], ClArt.energy(a.en)),
  a.lv && clAufS(a.lv + ' Level', a.lv > 1 ? 'Du verteilst sie frei auf deine Pokémon.' : 'Für ein Pokémon deiner Wahl.', '#4fa8f0', clBoostIcon({ k: 'candy' }) + (a.lv > 1 ? '<em>' + a.lv + '</em>' : ''), 'lv'),
  a.sk && clAufS(a.sk + ' zufällige Skills', 'Sofort im Skilltree freigeschaltet.', '#7dffb0', ClArt.slotSym('tree') + '<em>' + a.sk + '</em>'),
  a.plan && clAufS('Trainingsplan', 'Ein Pokémon mit tiefem Level steigt auf den Team-Durchschnitt' + (r?.team?.length ? ', gerade Level\u00a0' + CL.planZiel(r) : '') + '. Es zählen deine 5 höchsten Level, auch im Pokéball.', '#ffc62e', clBoostIcon({ k: 'plan' }), 'lv'),
  a.fo && clAufS('Fossil-Teil', 'Ein Teil einer Fossilkarte, angefangene zuerst. Ab der Hälfte der Teile kannst du sie im Fossil-Labor wecken.', '#7df4ff', FO_ICO, 'lv'),
  a.pk && clAufS(SLOT_TXT[a.pk][0], SLOT_TXT[a.pk][1], a.pk === 'gold' ? '#ffc62e' : '#8cc6ff', ClArt.slotSym(a.pk))].filter(Boolean).join('') + '</span>';
const clAufBlatt = a => '<b>' + esc(clAufN(a)) + '</b><span>' + clAufT(a) + '</span>';
const clAufQ = (sm, mine, ko) => ({ t: sm.zeit, fx: sm.fxN, beeren: sm.beerenN || 0, auf: sm.aufH, schaetze: sm.schaetzeN || 0, ...Auftrag.koZeit(sm.ko), mine: mine.map(f => ({ id: f.cid, k: f.kills || 0, ko: ko(f), level: f.level, typen: Battle.typesOf(f), voll: f.vollN || 0, heim: f.heimN || 0, doppel: f.doppelN || 0, ate: f.ate || 0, kp: f.hp / f.maxHp })) }); // was ein Kampf für Aufträge hergibt
const clAufWahl = r => clEvScene('auftrag', '#d8b070', clEvFig(clEvCard(AUF_KARTE, 'auftrag'), '', '', 'foil'), 'Neue Aufträge', 'Such dir einen aus.', 'Tippe auf ein Siegel, um den Lohn zu sehen.',
  '<div class="pgL">' + r.auf.wahl.map((a, i) => '<button class="pg" data-auf="' + i + '">' + clPgC(clAufSeed(a) + i) + '<span class="pgT">' + clAufBlatt(a) + '</span>' + clAufSiegel(a) + '</button>').join('') + '</div>').replace('class="evx"', 'class="evx aux"');
// Neue Aufträge sind da, der alte war noch offen (Wunsch des Nutzers): erst dieses Fenster, dann die Auswahl
const clAufAlt = a => clEvScene('auftrag', '#a08c78', '<div class="pg gross alt">' + clPgC(clAufSeed(a)) + '<span class="pgT"><b>' + esc(clAufN(a)) + '</b><span>' + clAufT(a) + '</span><span class="pgF"><i style="--k:' + a.p / a.n + '"></i><em>' + a.p + ' von ' + a.n + '</em></span></span>' + clAufSiegel(a) + '<strong class="pgZ">Zu spät</strong></div>', 'Auftrag abgelaufen', 'Er wurde nicht rechtzeitig erledigt.', 'Dafür gibt es neue Aufträge.', '<button class="pri" id="clAufNeu">Weiter</button>');
let clAufSkBis = null; // dieser Lohn hat den Skilltree schon geöffnet
const clAufLohn = (s, r) => {
  const a = r.auf.lohn, n = a.skl?.length || 0, was = [a.en && clAufLohnT({ en: a.en }), a.lv && a.lv + ' Level', n && (n > 1 ? n + ' Skills' : '1 Skill'), a.fo && '1 Fossil-Teil', a.pk && clAufPk(a)].filter(Boolean).join(' und ');
  if (n && !a.auf && !KI.an && clAufSkBis !== a) { clAufSkBis = a; setTimeout(() => { if (clOn() && !clFightOn && cur?.cardlocke === r && r.auf?.lohn === a && !SkilltreeUI.an) { a.auf = true; save(); clSkt(null, a.skl); } }, 1100); } // wie am Glücksautomaten: Der Baum deckt sie nacheinander auf
  const blatt = '<div class="pg gross">' + clPgC(clAufSeed(a)) + '<span class="pgT"><b>' + esc(clAufN(a)) + '</b><span>' + clAufT(a) + '</span></span>' + clAufSiegel(a) + '<strong class="pgZ">Geschafft</strong></div>';
  if (a.plan) { const z = CL.planZiel(r); return clEvScene('auftrag', '#d8b070', blatt, 'Trainingsplan!', 'Ein Pokémon mit tiefem Level steigt auf den Team-Durchschnitt: <b>Level ' + z + '</b>.', 'Gerechnet aus deinen 5 höchsten Leveln, auch im Pokéball. Wer soll trainieren?', clEvTeam(s, 'data-aufp', (m, j) => CL.planOk(r, j), m => '+' + (z - m.level) + ' Level')); }
  return clEvScene('auftrag', '#d8b070', blatt, 'Auftrag erfüllt!', was ? 'Du bekommst <b>' + was + '</b>.' : '', a.bon ? (a.bon > 1 ? 'Noch ' + a.bon + ' Level. ' : '') + 'Wer bekommt +1 Level?' : n ? 'Schon freigeschaltet.' : a.pk ? r.phase === 'fight' && !CL.duel(r) ? 'Du öffnest ' + (a.pk === 'gold' ? 'ihn' : 'es') + ' gleich.' : 'Du öffnest ' + (a.pk === 'gold' ? 'ihn' : 'es') + ' vor dem nächsten Kampf.' : '',
    (n ? clSkListe(r, a.skl) : '') + (a.bon ? clEvTeam(s, 'data-aufb') : '<button class="pri" id="clAufOk">Weiter</button>') + (n ? clEvBtns('<button data-skt="' + esc(a.skl[0][0]) + '">Skilltree ansehen</button>') : ''));
};
const clAufZahl = (r, a) => { const sm = clFightOn && arena?.sim; const zahl = Auftrag.ART[a.k].kampf || Auftrag.ART[a.k].live; if (!sm || !zahl) return a.p; const m = [...sm.alive(), ...sm.ko].filter(f => f.team === 'p'); return m.length ? Math.min(a.n, a.p + zahl({ won: false, neu: Auftrag.neuestes(r), ...clAufQ(sm, m, () => false) }, a)) : a.p; }; // im Kampf zählt alles außer Siegen sofort mit
function clAufDraw() { // kleine Pergamentstreifen unter der Trainerkarte: der Auftrag, darunter der Bonusauftrag
  const r = cur?.cardlocke, L = r && r.phase !== 'over' ? Auftrag.laufend(r) : [];
  ['clAuf', 'clAuf2', 'clAuf3'].forEach((id, i) => {
    const a = L[i], el = $(id), bonus = a && a === r.auf.b, ta = a && a === r.auf.t; if (el.hidden === !!a) { el.hidden = !a; clLayoutSoon(); } if (!a) return; const n = clAufZahl(r, a), art = a.k + (a.t || a.e || '') + bonus + ':', key = art + n + '/' + a.n; if (el.dataset.k === key) return;
    const neu = el.dataset.k?.startsWith(art); el.dataset.k = key; el.setAttribute('aria-label', (bonus ? 'Bonusauftrag ' : 'Auftrag ') + clAufN(a) + ': ' + n + ' von ' + a.n + '. Anzeigen'); if (!el.firstChild) el.innerHTML = clPgC(77 + i * 9) + '<small></small><b></b>'; el.children[1].textContent = ta ? 'Beeren' : bonus ? 'Bonus' : 'Auftrag'; el.lastChild.textContent = n + '/' + a.n; clPgMal(el); el.classList.toggle('voll', n >= a.n);
    if (neu) { el.classList.remove('plus'); void el.offsetWidth; el.classList.add('plus'); }
  });
}
function clShAuf(r) {
  const L = r ? Auftrag.laufend(r) : []; if (!L.length) return '<h3>Kein Auftrag</h3>'; const P = clPoolMap(cur);
  return L.map(a => { const n = clAufZahl(r, a), ta = a === r.auf.t, b = a === r.auf.b || ta; return (ta ? '<h3 class="pgB">Auftrag vom Aprikoko-Hersteller</h3>' : b ? '<h3 class="pgB">Bonusauftrag</h3>' : '') + '<div class="pg gross shPg">' + clPgC(clAufSeed(a)) + '<span class="pgT"><b>' + esc(clAufN(a)) + '</b><span>' + clAufT(a) + (a.k === 'neu' ? ' Gerade: ' + esc(P[Auftrag.neuestes(r)]?.name || '') + '.' : '') + '</span>' + (ta ? clAufBe(a, clAufDa(a)) : '') + '<span class="pgF"><i style="--k:' + n / a.n + '"></i><em>' + n + ' von ' + a.n + '</em></span></span>' + clAufSiegel(a) + '</div><p class="muted" style="text-align:center">' + (b ? 'Er verfällt nicht.' : 'Kommen neue Aufträge, ist dieser weg.') + '</p>'; }).join('');
}
// Fossil-Labor (fossil.js): Zinnoberinsel, dann das Minispiel über dem ganzen Bildschirm, danach das erweckte Pokémon
let clFoAb = null; // bricht das laufende Minispiel ab
function clFoInsel(an) { // Hintergrund: gemalte Insel
  const bg = $('evBg'); let c = bg.querySelector('.foIn'); if (!an) { c?.remove(); return; }
  const g = bg.offsetWidth + 'x' + bg.offsetHeight; if (c?.dataset.g === g) return; c?.remove(); c = document.createElement('canvas'); c.className = 'foIn'; c.dataset.g = g; bg.append(c); Fossil.insel(c);
}
const foBild = c => [...(cur?.lang === 'en' ? [] : [c.pfad]), c.pfad.replace(/^de/, 'en')].filter((p, i, L) => L.indexOf(p) === i).map(p => 'https://assets.tcgdex.net/' + p + '/high.webp'), foName = c => c.n.replace('Alt', 'Alt\u00ad').replace('Unbekann', 'Unbekann\u00ad').replace(/(.)fossil/, '$1\u00adfossil');
const foImg = c => { const [a, b] = foBild(c); return '<img alt="" data-evart="fossil"' + (b ? ' data-en="' + b + '"' : '') + ' src="' + a + '">'; };
function clFoScene(s, r, P, e, next, no) {
  if (!e.leg) {
    if (e.k != null) return clEvScene('fossil', '#4fd8ff', '', 'Fossil-Labor', 'Die Fossilkarte liegt noch auf dem Tisch.', '', '<button class="pri" id="clFoGo">Weitermachen</button>' + clEvBtns(no('Weitergehen')));
    const W = CL.fossilReif(r).slice(0, 3), mehr = W.some(f => !f.voll);
    return clEvScene('fossil', '#4fd8ff', '', 'Fossil-Labor', W.length > 1 ? 'Welches Fossil willst du wecken?' : mehr ? 'Dein Fossil kann erwachen!' : 'Dein Fossil ist vollständig!', mehr ? 'Du kannst es jetzt wecken oder weiter sammeln.' : 'Setz die Karte zusammen, dann erwacht das Pokémon.', '<div class="foWahl">' + W.map(f => '<button data-fo="' + f.k + '"><span class="evT">' + (f.voll ? foImg(f.karte) : '<canvas data-fok="' + f.k + '"></canvas>') + '</span><b>' + foName(f.karte) + '</b><span class="foG">' + f.da.length + ' von ' + f.n + ' Teilen</span></button>').join('') + '</div>' + clEvBtns(no(mehr ? 'Weiter sammeln' : 'Weitergehen')));
  }
  const o = e.leg, c = P[o.id]; if (!c) return '<p class="muted">Kartenwerte werden geladen …</p>';
  return clEvScene('fossil', '#4fd8ff', clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil foDa'), esc(c.name) + ' lebt!', esc(typTxt(c)) + ', <b>Level&nbsp;' + o.level + '</b>' + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : ''), 'Erweckt aus ' + e.m + ' von ' + Fossil.TEILE[e.k] + ' Teilen',
    '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Freilassen')), 'fossilDa');
}
function clFoStart(s, r) {
  const e = r.event, el = $('clFo'); if (e?.type !== 'fossil' || e.k == null || e.leg || clFoAb) return;
  const raus = () => { clFoAb = null; el.hidden = true; el.innerHTML = ''; $('clx').classList.remove('foOn'); }, c = FossilDaten.KARTEN.find(c => c.id === e.c);
  const fertig = () => { raus(); if (cur?.cardlocke !== r || r.event !== e || !CL.fossilEnde(r, clRanked, Math.random)) return; clPoolC = null; clLog('🦴 ' + (clPoolMap(s)[e.leg.id]?.name || 'Ein Pokémon') + ' im Fossil-Labor erweckt.', 'gain'); save(); if (clOn()) clRender(); };
  if (KI.an && btSpeed === 2) return fertig();
  el.innerHTML = '<canvas></canvas><canvas></canvas><div class="foH"><p class="foT" role="status"></p><p class="foI"></p></div>';
  el.hidden = false; $('clx').classList.add('foOn'); EvFx.hide();
  clFoAb = Fossil.spiel(el, { n: Fossil.TEILE[e.k], da: r.fot[e.k].da, z: e, bild: foBild(c), ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches, ki: KI.an, merk: save, ende: fertig, weg: raus }); // weg: Cardlocke verlassen, später geht es an der gleichen Stelle weiter
}
// Gefundene Fossil-Teile: Anzeige unter dem Schaden des Teams, sobald man eins hat. Ein neuer Fund erscheint groß in der Mitte und fliegt in den Stein, Tippen zeigt die Übersicht
const FO_ICO = '<svg viewBox="0 0 40 40" aria-hidden="true">' + ClArt.FOSSIL + '</svg>';
let clFoZeigt = 0;
function clFoDraw() {
  const sl = cur?.cardlocke?.event; if (sl?.type === 'slot' && sl.spin && (!sl.spinShown || Date.now() < clSlotBis)) return; // am Glücksautomaten erst, wenn Walzen und Auftritt fertig sind
  const r = cur?.cardlocke, L = r && r.phase !== 'over' ? CL.fossilTeile(r).filter(f => !f.wach) : [], el = $('clFot'), voll = L.some(f => f.reif); if (el.hidden === !!L.length) { el.hidden = !L.length; clLayoutSoon(); }
  if (!L.length) { if (r?.fotNeu) delete r.fotNeu; $('clFotN').hidden = true; return; } if (!el.firstChild) el.innerHTML = FO_ICO; el.classList.toggle('voll', voll); el.setAttribute('aria-label', 'Fossilien' + (voll ? ', eins kann erwachen' : '') + '. Anzeigen');
  if (!r.fotNeu?.length || clFightOn || clFoZeigt || Date.now() < clPopHold || $('clBanner').firstChild || getComputedStyle(el).visibility === 'hidden') return; // zu sehen sein muss es: Ein hohes Fenster verdeckt die Leiste, dann kommt es danach
  const [k, t] = r.fotNeu.shift(), f = CL.fossilTeile(r).find(f => f.k === k), N = $('clFotN'); if (!r.fotNeu.length) delete r.fotNeu; save(); if (!f) return;
  N.innerHTML = '<div><canvas></canvas><b>' + (t !== f.da[f.da.length - 1] ? 'Fossil-Teil gefunden!' : f.voll ? 'Fossil vollständig!' : f.da.length === Fossil.halb(f.n) ? 'Fossil kann erwachen!' : 'Fossil-Teil gefunden!') + '</b></div>'; N.className = 'laedt'; N.hidden = false; const D = N.firstChild, bild = Fossil.teileBild(D.firstChild, { ...f, bild: foBild(f.karte), nur: t });
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, rein = () => D.animate(ruhig ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  const flug = () => { // Tippen lässt es sofort losfliegen, blockiert wird nichts
    clearTimeout(clFoZeigt); document.removeEventListener('pointerdown', flug, true); const C = D.firstChild, a = C.getBoundingClientRect(), b = el.getBoundingClientRect(), da = b.width && !ruhig; D.lastChild.style.visibility = 'hidden'; N.className = 'flug';
    clFoZeigt = setTimeout(() => { N.hidden = true; N.textContent = ''; clFoZeigt = 0; el.classList.remove('plus'); void el.offsetWidth; el.classList.add('plus'); if (clOn()) clFoDraw(); }, da ? 520 : 200);
    if (da) C.animate([{ transform: 'none' }, { transform: 'translate(' + (b.x + b.width / 2 - a.x - a.width / 2) + 'px,' + (b.y + b.height / 2 - a.y - a.height / 2) + 'px) scale(.12) rotate(-25deg)' }], { duration: 520, easing: 'cubic-bezier(.5,-.15,.8,.6)', fill: 'forwards' }); else C.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
  };
  const zeig = () => { if (N.firstChild !== D || N.className !== 'laedt') return; clearTimeout(clFoZeigt); N.className = ''; rein(); clFoZeigt = setTimeout(flug, 1700); document.addEventListener('pointerdown', flug, true); };
  clFoZeigt = setTimeout(zeig, 3000); Promise.resolve(bild).then(zeig); // erst zeigen, wenn das Teil gemalt ist
}
function clShFot(r) { // nur Fossilien, von denen man mindestens ein Teil hat. Die Teile liegen lose da, in der Reihenfolge der Funde (Jan, 01.01.2027)
  const L = CL.fossilTeile(r).filter(f => !f.wach); if (!L.length) return '<h3>Keine Fossilien</h3>';
  return '<h3>Fossilien</h3><div class="foL">' + L.map(f => '<div class="' + (f.reif ? 'voll' : '') + '"><b>' + foName(f.karte) + '</b><span>' + (f.voll ? 'Vollständig' : f.da.length + ' von ' + f.n + ' Teilen' + (f.reif ? '<br>Kann erwachen' : '')) + '</span><canvas data-fok="' + f.k + '" data-reihe="1" style="aspect-ratio:4/' + Fossil.reihen(f.da.length) + '"></canvas></div>').join('') + '</div><p class="muted" style="text-align:center">' + 'Ab der Hälfte der Teile kannst du ein Fossil im Fossil-Labor wecken. Je mehr Teile, desto stärker das Pokémon.' + '</p>';
}
function clFoMal(el) { const r = cur?.cardlocke; for (const c of el.querySelectorAll('[data-fok]')) { const f = CL.fossilTeile(r).find(f => f.k === +c.dataset.fok); if (f) Fossil.teileBild(c, { ...f, bild: foBild(f.karte), reihe: !!c.dataset.reihe }); } }
function clEventHtml(s, r, P) {
  const e = r.event, next = '<button class="pri" id="clNext">Weiter</button>', no = (x, id = 'clNo') => '<button id="' + id + '">' + x + '</button>';
  const art = () => clEvFig(clEvArt(e), '', '', 'foil'), nm = id => esc(P[id]?.name || '');
  const itemFig = k => '<figure class="evFig evItemFig"><div class="evOrb">' + ClArt.itemIcon(k) + '</div></figure>', obj = (h, cls) => '<div class="' + cls + '">' + h + '</div>';
  if (e.type === 'choice') return clEvScene('choice', '#8fa8ff', '', 'Wohin geht die Reise?', 'Wähle eins von zwei Events.', '', '<div class="evWays">' +
    e.opts.map((k, i) => '<button data-evpick="' + i + '"><span class="evT">' + clEvThumb(e, k) + '</span><b>' + esc((EV_INFO[k] || [k])[0]) + '</b><span>' + esc((EV_INFO[k] || ['', ''])[1]) + '</span></button>').join('') + '</div>');
  if (e.type === 'trader') {
    if (!e.offer) { e.offer = CL.trader(r, clRanked, Math.random); save(); }
    const o = e.offer; if (!o || !r.team[o.give]) { CL.endEvent(r); save(); return '<p class="muted">Der Händler ist weitergezogen.</p>' + next; }
    const m = r.team[o.give], give = P[m.id], get = P[o.get];
    return clEvScene('trader', '#d9a441', '<div class="evHd">' + art() + clEvPoke(give, m, 'Du gibst') + '<span class="evArr" aria-hidden="true">' + CL_SWAP + '</span>' + clEvPoke(get, { level: o.level }, 'Du bekommst') + '</div>', 'Pokémon-Händler',
      m.level === o.level ? 'Tauschen? Beide sind <b>Level ' + o.level + '</b>.' : 'Tauschen? Die neue Karte hat <b>Level ' + o.level + '</b>.', '', clEvBtns('<button class="pri" id="clYes">Tauschen</button>', no('Ablehnen')));
  }
  if (e.type === 'stone') {
    if (!e.stone) { e.stone = CL.stoneType(r, clRanked, P, Math.random); CL.addStone(r, e.stone); save(); }
    const fit = [...r.team.map((m, j) => [m, j]), ...(r.bank || []).map((m, i) => [m, -1 - i])].filter(([m, j]) => P[m.id]?.type === e.stone && CL.stoneTargets(r, j, P).length).map(([m]) => nm(m.id)), C = ClArt.STONE_COL?.[e.stone] || ['#9ad0ff', '#ffffff'];
    const weg = h => e.weg ? clWeg(r, h) : h;
    return weg(clEvScene('stone', C[0], obj(ClArt.stone(e.stone, 'evStone'), 'evGem'), esc(CL.STONES[e.stone]) + '!', 'Entwickelt eine <b>' + esc(TYPE_DE[e.stone]) + '</b>\u2011Karte.', (fit.length ? 'Passt jetzt zu ' + fit.join(', ') + '. Einsetzen im Beutel.' : 'Er liegt im Beutel, bis eine Karte passt.'), next).replace('data-ev="stone"', 'data-ev="stone" data-st="' + e.stone + '" data-col2="' + C[1] + '"'));
  }
  if (e.type === 'attack') {
    if (!e.move) { e.move = CL.randomMove(Math.random); save(); }
    const m = clLearn != null && CL.at(r, clLearn);
    const weg = h => e.weg ? clWeg(r, h) : h;
    if (clMvVglOn('repl', m)) return weg(clMvVglScene(s, m, e.move));
    return weg(clTmScene(e.move, m ? clTmReplace(s, m, 'data-repl', no('Andere Karte', 'clCancel')) : '<p class="evKey">' + (e.weg ? 'Am Wegesrand lag eine TM. ' : '') + 'Wer lernt die Attacke?</p>' + clEvTeam(s, 'data-learn', (m, j) => CL.canLearn(r, j, P, e.move), true) + no('Ablehnen')));
  }
  if (e.type === 'wonder') {
    if (e.result) { const c = P[e.result.id]; return clEvScene('wonder', '#e879c6', clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, e.result.shiny, false, e.result.animatic)), esc(c.name) + '!', 'Gehört jetzt dir. <b>Level ' + e.result.level + (e.result.shiny ? ', schillernd' : '') + '</b>.', ((e.result.animatic ? clAniNote({ ani: true, id: e.result.id }) : '') + clNeuBeere(r, P, e.result.id)).slice(4), next); }
    return clEvScene('wonder', '#e879c6', obj(ClArt.cardBack(), 'evBack'), 'Wundertausch', 'Gib eine Karte, bekomm eine <b>zufällige</b>.', '', clEvTeam(s, 'data-wonder') + no('Ablehnen'));
  }
  if (e.type === 'slot') return clSlotScene(s, r, P, e);
  if (e.type === 'wheel') return clRadScene(s, r, P, e);
  if (e.type === 'shop' || e.type === 'find') {
    if (e.type === 'find' && CL.findRoll(r, Math.random, { P, ranked: clRanked, isPika: id => clIsPika(P[id]) })) { save(); if (e.type !== 'find') return clEventHtml(s, r, P); } // Stein und TM haben ihre eigene Ansicht
    if (e.bon) return clWeg(r, clEvScene('find', '#f0b83c', clTiFig('candy'), e.bon > 1 ? 'Sonderbonbons!' : 'Sonderbonbon!', (e.bon > 1 ? 'Noch <b>' + e.bon + '</b>. ' : '') + 'Wer bekommt +1 Level?', '', clEvTeam(s, 'data-digb')), ' data-item="candy"');
    if (e.en || e.bo) {
      const o = e.bo || { k: 'energy', t: e.en }, skill = e.en && CL.skillFree(r).includes(e.en);
      const L = clTiLook(o);
      return clWeg(r, clEvScene('find', clBoostCol(o), '<figure class="evFig tiFig tiI">' + clBoostIcon(o) + '</figure>', esc(clBoostName(o)) + '!', eff(clBoostDesc(o, r)), '', skill ? '<button class="pri" data-skt="' + esc(e.en) + '">Skill wählen</button><button id="clNext">Später</button>' : next), (EvFx.ITEM[L.item] ? ' data-item="' + L.item + '"' : '') + (L.sym ? ' data-sym="' + esc(L.sym) + '"' : '') + ' data-col2="' + L.b + '"');
    }
    if (e.ei) {
      const bk = r.bank || [], voll = bk.length >= CL.maxBank(r), frei = r.team.length < CL.MAX_TEAM, w = voll && e.weg && bk.find(m => m.id === e.weg), ei = (key, sub, b) => (h => e.won ? h : clWeg(r, h))(clEvScene('egg', '#6fd07a', obj(ClArt.eventArt('egg'), 'evEiB'), 'Ein Ei!', key, sub, b));
      if (w) return ei('<b>' + nm(w.id) + '</b> geht für immer, das Ei kommt in den Pokéball.', '', clEvBtns('<button class="pri" id="clEiGo">Ja, ersetzen</button>', no('Anderes wählen', 'clEiBack')));
      if (voll) return ei('Dein Pokéball ist voll.', bk.length ? frei ? 'Wer geht dafür ins Team?' : 'Wen gibst du dafür ab?' : 'Darin liegen schon ' + r.eier.length + ' Eier.', (bk.length ? clEvTeam(s, 'data-eiweg', (m, j) => j < 0) : '') + no('Liegen lassen'));
      return ei('Es schlüpft <b>irgendwann</b> auf deiner Reise.', 'Bis dahin belegt es einen Platz im Pokéball (' + clBankN(r) + ').', clEvBtns('<button class="pri" id="clEiGo">Mitnehmen</button>', no('Liegen lassen')));
    }
    if (e.type === 'shop' && !e.items) { e.items = CL.shopOffer(r, Math.random); save(); }
    const it = e.pick && CL.ITEMS[e.pick], loot = e.rocket || e.found || e.type === 'find';
    const sw = it && e.swap != null && CL.heldFor(r, e.swap, e.pick);
    const weg = h => e.type === 'find' && !e.found && !e.rocket ? clWeg(r, h) : h;
    if (it) return weg(clEvScene(e.rocket ? 'rocket' : loot ? 'find' : 'shop', e.rocket ? '#e0506a' : loot ? '#f0b83c' : '#ff7a90', (['erbe', 'schatz'].includes(e.found) ? P[e.von]?.img ? clEvFig(clImg(P[e.von], false, false)) : '' : ['safari', 'trick', 'rad'].includes(e.found) ? '' : e.found === 'dig' ? clEvFig(clEvCard(EV_CARDS.dig[0], 'dig'), '', '', 'foil') : e.found === 'jirachi' ? clEvFig(clEvCard('me/30th/155', 'jirachi'), '', '', 'foil') : e.found ? clEvFig(clFullImg('giovanni'), '', '', 'foil') : e.rocket ? clEvFig(clEvCard(EV_CARDS.rocket[0], 'rocket'), '', '', 'foil') : e.type === 'find' ? '' : art()) + itemFig(e.pick), esc(it.n) + (loot ? '!' : ''),
      clItKurz(e.pick), e.found === 'schatz' ? esc(P[e.von]?.name || 'Dein Pokémon') + ' hat das Item in der Arena gefunden.' : e.found === 'erbe' ? 'Das trug ' + (P[e.von] ? esc(P[e.von].name) : 'dein altes Pokémon') + '.' : e.found === 'legende' ? 'Das trug die andere Hälfte der LEGENDE.' : e.found === 'safari' ? 'Der Wärter der Safari-Zone schenkt es dir für seine Goldzähne.' : e.found === 'rad' ? 'Das hast du am Glücksrad gewonnen.' : e.found === 'trick' ? 'Es lag hinter der Tür im Trickhaus.' : e.found === 'dig' ? 'Das hast du ausgegraben.' : e.found === 'jirachi' ? 'Jirachi hat dir deinen Wunsch erfüllt.' : e.found ? 'Giovannis Leute haben es „besorgt“.' : e.rocket ? 'Team Rocket hat es verloren.' : '', CL.apriPick(r) ? '<p class="evKey evAsk">Dein Auftrag braucht sie.</p><button class="pri" data-inauf="1">In den Auftrag</button>' + (loot ? '' : no('Anderes Item', 'clItemBack')) : sw ? clSwapAskHtml(P, CL.at(r, e.swap), sw, e.pick) : '<p class="evKey evAsk">' + (it.berry ? 'Wer bekommt sie?' : 'Wer trägt es?') + '</p>' + clEvTeam(s, 'data-buy', null, m => clNutzt(e.pick, clFighter(s, { ...m, item: e.pick })) ? '' : 'ohne Wirkung') + (it.berry ? clTaKnopf(r) : '') + (loot ? no(e.found === 'erbe' ? 'Wegwerfen' : 'Liegen lassen') : no('Anderes Item', 'clItemBack'))));
    return clEvScene('shop', '#ff7a90', art(), e.gross ? 'Großes Pokémon-Center' : 'Pokémon-Center', (n => (e.zwei ? 'Noch <b>' : 'Such dir <b>') + ['ein Geschenk', 'zwei Geschenke', 'drei Geschenke'][n - 1] + (e.zwei ? '</b> für dich.' : '</b> aus.'))(CL.shopN(r) - (e.zwei | 0)), e.refill && !e.zwei ? (r.boosts || []).filter(b => CL.stufeVon(b)).map(clBoostName).join(' und ') + ' wieder aufgefüllt.' : '', '<div class="evShelf' + (e.gross ? ' gross' : '') + '">' +
      e.items.map(k => '<button data-item="' + k + '">' + ClArt.itemIcon(k) + '<span><b>' + esc(CL.ITEMS[k].n) + '</b><span>' + clItKurz(k) + '</span></span></button>').join('') + '</div>' + no('Danke, nichts'));
  }
  if (e.type === 'daycare') {
    if (e.gone) { const c = P[e.gone] || { name: '' }, m = CL.careMembers(r).find(x => x.id === e.gone); return clEvScene('daycare', '#e59a55', c.img ? clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, m?.shiny, false, m?.animatic)) : art(), 'Bis bald, ' + esc(c.name) + '!', 'Es kommt <b>stärker</b> zurück.', '', next); }
    const ok = r.team.length > 1 || (r.bank || []).length;
    return clEvScene('daycare', '#e59a55', art(), 'Pension', ok ? 'Wer bleibt da und kommt <b>stärker</b> zurück?' : 'Dein einziges Pokémon bleibt lieber bei dir.', '', (ok ? clEvTeam(s, 'data-care', (m, j) => CL.careOk(r, j)) : '') + no('Nein danke'));
  }
  if (e.type === 'rival') {
    if (!e.team) { Object.assign(e, CL.rivalEvent(r, clRanked, Math.random, clLockedTr())); save(); }
    const t = CL.rivalOf(e.tr), tk = CL.RIVAL_TALK[e.tr];
    if (CL.ELITE_RIVALS[e.tr]) return clEvScene('rival', EL_COL[e.tr], clEvFig(clFullImg(e.tr), '', '', 'foil'), '<small class="elK">Elite-Rivale</small> ' + esc(t.n) + ' fordert dich heraus!', eff(t.d), '„' + esc(tk.q) + '“', clEvBtns('<button class="pri" id="clRivalGo">Annehmen</button>', no('Ablehnen')), e.tr);
    return clEvScene('rival', '#ff5a3d', clEvFig(clFullImg(e.tr), '', '', 'foil'), esc(t.n) + (/&/.test(t.n) ? ' fordern' : ' fordert') + ' dich heraus!', clLockedTr().includes(e.tr) ? 'Gewinn, dann ist der <b>Trainer frei</b>.' : 'Kampf gegen <b>' + e.team.length + ' Pokémon</b>.', '„' + esc(tk.q) + '“', clEvBtns('<button class="pri" id="clRivalGo">Annehmen</button>', no('Ablehnen')));
  }
  if (e.type === 'booster' && e.pk) return clEvScene(e.pk === 'gold' ? 'glow' : 'booster', e.pk === 'gold' ? '#ffd76a' : '#5aa2f2', clEvPack(false, e.pk), e.pk === 'gold' ? 'Premium-Booster!' : 'Dein Booster!', '', 'Der Lohn für deinen Auftrag.', clEvBtns('<button class="pri" id="clBoosterOpen">Öffnen</button>'));
  if (e.type === 'booster') { const neu = e.glow == null, gl = CL.boosterGlow(r, clRanked, Math.random); if (neu) save();
    return clEvScene(gl ? 'glow' : 'booster', gl ? '#ffd76a' : '#5aa2f2', clEvPack(gl), 'Ein Booster!', '', gl ? 'Es leuchtet!' : 'Es sieht resealed aus.', clEvBtns('<button class="pri" id="clBoosterOpen">Öffnen</button>', no('Liegen lassen'))); }
  if (e.type === 'snatch') { // Team Rockets Superball
    const o = e.leg, c = o && P[o.id]; if (!c) return '<p class="muted">' + (clLoadDone ? 'Das Pokémon ist entwischt.' : 'Kartenwerte werden geladen …') + '</p>' + (clLoadDone ? next : '');
    if (e.lati) return clEvScene('snatch', LATI_COL[e.lati], clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(e.from) + ' kommt mit dir!', 'Legendär, <b>Level ' + o.level + '</b>', esc(typTxt(c)) + ', schillernd' + (o.ani ? ', ' + clAniTxt('sm') : ''),
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Ziehen lassen')), 'legend');
    if (e.trio) return clEvScene('snatch', TRIO_COL[e.trio], clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(e.from) + ' kommt mit dir!', 'Legendär, <b>Level ' + o.level + '</b>', esc(typTxt(c)) + ', ' + clAniTxt('sm'),
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Ziehen lassen')), 'legend');
    if (e.geist) return clEvScene('geist', GEIST_COL, clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(c.name) + ' folgt dir!', 'Vom ' + esc(e.from) + ', <b>Level ' + o.level + '</b>',
      esc(typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : '') + [o.berry, o.berry2, o.item].filter(k => k && CL.ITEMS[k]).map(k => '<br>' + ClArt.itemIcon(k, 'msgIco') + ' ' + esc(CL.ITEMS[k].n)).join(''),
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Dalassen')));
    return clEvScene('snatch', '#d0406a', clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(c.name) + '!', 'Beute von ' + esc(e.from) + ', <b>Level ' + o.level + '</b>', esc(typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : ''),
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Dalassen')));
  }
  if (e.type === 'egg') { // Ei schlüpft: erst wackelt es, dann kommt das Pokémon
    if (!e.leg || !P[e.leg.id]) { if (clRanked.length && clLoadDone) e.leg = CL.eiSchlupf(r, clRanked, Math.random); if (!e.leg) return '<p class="muted">Kartenwerte werden geladen …</p>' + (clLoadDone ? next : ''); save(); }
    if (!e.auf) return clEvScene('egg', '#6fd07a', obj(ClArt.eventArt('egg'), 'evEiB wild'), 'Nanu?', 'Das Ei <b>bewegt sich</b>!', '', '<button class="pri" id="clEiAuf">Nachsehen</button>');
    const o = e.leg, c = P[o.id];
    return clEvScene('egg', '#8fe89a', clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil eiDa'), esc(c.name) + ' ist geschlüpft!', (CL.rarTier(c.rarEn || c.rarity) >= 5 ? 'Legendär, ' : '') + '<b>Level ' + o.level + '</b>, 2 Attacken',
      esc(typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : '') + '<br>' + ClArt.itemIcon(o.item, 'msgIco') + ' ' + esc(CL.ITEMS[o.item].n), '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Freilassen')), 'eggUp');
  }
  if (e.type === 'dig') return clDigScene(s, r, e, art, next);
  if (e.type === 'schmiede') return clSmScene(s, r, e, next);
  if (e.type === 'gts') return clGtsScene(s, r, P, e, next, no);
  if (e.type === 'apri') { if (CL.apriStart(r, Math.random)) save(); return clApScene(r, e); }
  if (e.type === 'alph') return clAlScene(e, art, next, no);
  if (e.type === 'tanz') return clTanz.scene(s, r, P, e, art, next, no);
  if (e.type === 'angeln') return clAnScene(r, P, e, art, next, no);
  if (e.type === 'jirachi') return clJiScene(s, r, P, e);
  if (e.type === 'fossil') return clFoScene(s, r, P, e, next, no);
  if (e.type === 'plant') { // Kraftwerk: Strom einschalten, dann springt eine Energie heraus
    if (!e.t) return clEvScene('plant', '#ffd23a', art(), 'Verlassenes Kraftwerk', 'Hier steckt noch <b>eine Energie</b>.', '', '<button class="pri" id="clPlant">Strom einschalten</button>').replace('class="evx"', 'class="evx plx"');
    if (e.t2) { // Überspannung: zwei verschiedene Energien, dazwischen eine Blitznaht (clEvFx)
      const Z = [e.t, e.t2], offen = Z.filter(t => CL.skillFree(r).includes(t)), w = t => esc(TYP_W[t] || t);
      return clEvScene('plant', '#ffd23a', Z.map(t => '<figure class="evFig tiFig tiI">' + clBoostIcon({ k: 'energy', t }) + '</figure>').join(''), 'Überspannung!', '<b>2 Energien</b>: je 1 Skill für ' + w(e.t) + '- und ' + w(e.t2) + '-Pokémon',
        'Gilt den ganzen Run.', offen.length ? clEvBtns(...offen.map(t => '<button class="pri" data-skt="' + esc(t) + '">' + w(t) + '-Skill' + (offen.length > 1 ? '' : ' wählen') + '</button>')) + '<button id="clNext">Später</button>' : '<button class="pri" id="clNext">Weiter</button>', 'plantOn').replace('data-ev="plant"', 'data-ev="plant" data-duo="' + Z.join() + '"');
    }
    const o = { k: 'energy', t: e.t }, L = clTiLook(o), frei = CL.skillFree(r).includes(e.t);
    return clEvScene('plant', L.a, '<figure class="evFig tiFig tiI">' + clBoostIcon(o) + '</figure>', esc(clBoostName(o)) + '!', '<b>1 Skill</b> im Skilltree, für ' + esc(TYP_W[e.t] || e.t) + '-Pokémon',
      'Gilt den ganzen Run.', frei ? '<button class="pri" data-skt="' + esc(e.t) + '">Skill wählen</button><button id="clNext">Später</button>' : '<button class="pri" id="clNext">Weiter</button>', 'plantOn').replace('data-ev="plant"', 'data-ev="plant" data-item="energy" data-t="' + e.t + '" data-col2="' + L.b + '"');
  }
  if (e.type === 'safari') { // Safari-Zone vorbei: eins der gefangenen behalten
    const L = CL.safariDa(e), o = e.leg, c = o && P[o.id]; if (!c) return clEvScene('safari', '#8fc04a', '<div class="sfLeer">' + Array.from({ length: 3 }, () => ClArt.ball()).join('') + '</div>', 'Nichts gefangen', 'Diesmal waren sie schneller.', '', next);
    return clEvScene('safari', '#b8d04a', clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(c.name), (L.length > 1 ? '<b>' + L.length + ' gefangen.</b> Eins darfst du behalten.' : 'Gefangen, <b>Level ' + o.level + '</b>'), esc(typTxt(c)) + (L.length > 1 ? ', Level ' + o.level : '') + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : ''),
      (L.length > 1 ? '<div class="sfW" style="--n:' + L.length + '">' + L.map(i => { const m = e.mons[i], k = P[m.id]; return '<button data-saf="' + i + '" class="' + (i === e.wahl ? 'on' : '') + '" aria-pressed="' + (i === e.wahl) + '" aria-label="' + esc(k?.name || '') + '">' + clImg(k, m.shiny, false, m.ani) + '</button>'; }).join('') + '</div>' : '') +
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Freilassen')));
  }
  if (e.type === 'legend') {
    if (!e.leg || !P[e.leg.id]) {
      e.leg = CL.legendMeet(r, clRanked, Math.random);
      if (!e.leg) { r.event = CL.rollEvent(r, Math.random, false); save(); return clEventHtml(s, r, P); } // keins (mehr) verfügbar: anderes Event
      save();
    }
    const o = e.leg, c = P[o.id];
    return clEvScene('legend', '#ffd257', clEvFig(clImg({ ...c, img: Bilder.gross(c.img) }, o.shiny, false, o.ani), '', '', 'foil'), esc(c.name) + '!', (Battle.isRgbMew(c) ? 'RGB' : 'Legendär') + ', <b>Level ' + o.level + '</b>', esc(typTxt(c)) + (o.shiny ? ', schillernd' : '') + (o.ani ? ', ' + clAniTxt('sm') : ''),
      '<button class="pri" data-pick="0" data-now="1">Mitnehmen</button>' + clEvBtns(no('Werte ansehen', 'clLegInfo'), no('Weiterziehen')));
  }
  if (e.type === 'berries') {
    if (!e.berries) { e.berries = CL.berryTree(Math.random, CL.berryN(r)); e.given = []; save(); }
    { const L = CL.apriBaum(r); if (L.length) { clLog('In den Auftrag: ' + L.map(k => CL.ITEMS[k].n).join(', ') + '.', 'gain'); save(); } }
    const g = e.given || [], i = !g[e.sel] && e.berries[e.sel] ? e.sel : e.berries.findIndex((k, q) => !g[q]), k = e.berries[i];
    e.sel = i; const sw = e.swap != null && CL.berryFree(r, e.swap) && CL.heldFor(r, e.swap, k);
    return clEvScene('berries', '#6fd05a', '<div class="evTree"><svg class="evBranch" viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 18C70 4 120 30 190 20S310 8 372 26" fill="none" stroke="#3a2413" stroke-width="13" stroke-linecap="round"/><path d="M-10 15C70 1 120 27 190 17S310 5 372 23" fill="none" stroke="#8a5a30" stroke-width="4" stroke-linecap="round"/></svg><div class="evBeer' + (e.berries.length > 3 ? ' viel' : '') + '">' + e.berries.map((b, q) => '<button data-bsel="' + q + '" style="--i:' + q + '" class="' + (q === i ? 'on' : g[q] === '+' ? 'auf' : '') + '" aria-pressed="' + (q === i) + '"' + (g[q] ? ' disabled' : '') + '>' + ClArt.itemIcon(b) + '<b>' + (g[q] === '+' ? 'Auftrag' : esc(CL.ITEMS[b].n).replace(/beere$/, '\u00adbeere')) + '</b></button>').join('') + '</div></div>', e.hain ? 'Deine Beeren' : 'Beerenbaum',
      k ? '<b>' + esc(CL.ITEMS[k].n) + ':</b> ' + clItKurz(k).replace(/ <em>.*/, '') : 'Alle Beeren sind verteilt.', !k ? 'Dein Auftrag hat sie gebraucht.' : sw ? '' : 'Wer bekommt sie?', !k ? next : sw ? clSwapAskHtml(P, CL.at(r, e.swap), sw, k) : clEvTeam(s, 'data-beer', (m, j) => CL.berryFree(r, j)) + clTaKnopf(r) + no(e.hain ? g.some(Boolean) ? 'Rest liegen lassen' : 'Liegen lassen' : g.some(Boolean) ? 'Rest hängen lassen' : 'Hängen lassen'));
  }
  if (e.type === 'rocket') {
    if (!e.team) { Object.assign(e, CL.rocketEvent(r, clRanked, Math.random)); save(); }
    const l = e.loot && CL.lootThere(r, e.loot) ? e.loot : null;
    return clEvScene('rocket', '#e0506a', clEvFig(clEvCard(EV_CARDS.rocket[0], 'rocket'), '', '', 'foil'), 'Überfall von Team Rocket!', l ? 'Sie wollen <b>' + esc(clLootTxt(r, P, l)) + '</b>.' : 'Sie suchen Ärger.', '',
      clEvBtns('<button class="pri" id="clRocketGo">Kämpfen!</button>', l ? no('Hergeben', 'clRocketGive') : no('Weglaufen')));
  }
  if (e.type === 'flunschlik') {
    if (!e.lost) { const m = CL.flunschlik(r, Math.random); e.lost = m ? { id: m.id, level: m.level, shiny: !!m.shiny } : { none: true }; save(); }
    const c = e.lost.id && P[e.lost.id];
    return clEvScene('flunschlik', '#ffd84a', clEvFig(clFlunArt(r, e), c ? 'Flunschlik' : '') + (c ? clEvPoke(c, e.lost, 'Level ' + e.lost.level, 'gone') : ''), 'Flunschliks Rache!', c ? '<b>' + esc(c.name) + '</b> flüchtet. Für immer.' : 'Glück gehabt, niemand flüchtet.', '', next);
  }
  CL.endEvent(r); save(); return '<button id="clNext">Weiter</button>';
}
// Beerenhain (Begegnung ab Stufe 200, Wunsch von Jan): kleines Fenster unten, damit der Baum frei bleibt. Erst rütteln, dann fallen Raffel und Schlaraffel aus den hinteren Bäumen
let clHainBis = 0, clHainTo = 0;
function clHainPop(r) {
  const b = r.beg, voll = b.z >= CL.HAIN_N;
  if (voll) { clearTimeout(clHainTo); clHainTo = setTimeout(() => { const q = cur?.cardlocke; if (q === r && r.event?.type === 'hain' && !clFightOn && clOn()) clHainGo(r); }, 1300); }
  clPopSet('<div class="hainP"><p>' + (voll ? 'Jetzt kommen sie alle runter!' : b.z ? '<b>' + b.z + '\u00a0Pokémon</b> ' + (b.z === 1 ? 'raschelt' : 'rascheln') + ' oben' + (b.gef.length ? ', <b>' + b.gef.length + (b.gef.length === 1 ? '\u00a0Beere</b>' : '\u00a0Beeren</b>') + ' unten' : '') : '50\u00a0% Chance je Rütteln, dass eine Beere fällt') + '</p>' +
    '<div class="clBtns"><button id="clHainWeg"' + (voll ? ' disabled' : '') + '>Weggehen</button><button class="pri" id="clHainR"' + (voll ? ' disabled' : '') + '>Am Baum rütteln</button></div></div>');
}
function clHainR(r) {
  if (Date.now() < clHainBis) return; const q = CL.hainRuettel(r, Math.random); if (!q) return;
  clHainBis = Date.now() + 420; ArenaHD.kit.BEERENHAIN?.ruettel(arena, q.z, q.i, matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (q.i != null) clLog('🫐 Eine ' + CL.ITEMS[r.beg.beeren[q.i]].n + ' fällt vom Baum.', 'gain');
  save(); clRender();
}
function clHainGo(r) { clearTimeout(clHainTo); if (CL.hainWeg(r)) { save(); return clStartFight(); } save(); clRender(); }
// Safari-Zone (Jan, 31.12.2026): Das Tor steht hinter dem kleinen Fenster (safari-bild.js). „Eintreten“ öffnet es, dann läuft das Wurfspiel über den ganzen Bildschirm
const clSafariDa = r => !!r && !clFightOn && r.phase === 'event' && r.event?.type === 'safari' && !!r.event.mons && !r.event.ende;
let clSafE = null; // das Event, zu dem das offene Bild gehört
function clSafariZu() { if (!Safari.an) return; Safari.zu(); $('clx').classList.remove('safOn', 'safSpiel'); }
function clSafariPop(r, P) {
  const e = r.event; if (Safari.an && Safari.modus !== 'tor') return clPopSet('');
  if (!Safari.an) {
    $('clx').classList.add('safOn'); clSafE = e; const still = () => KI.an && btSpeed === 2;
    Safari.auf($('clSaf'), { karten: e.mons.map(m => ({ src: Bilder.gross(P[m.id]?.img || ''), shiny: m.shiny, t: m.t })), stand: { mons: e.mons, kugel: e.kugel, koeder: e.koeder, stein: e.stein, zeit: e.zeit, gold: e.gold }, auto: () => KI.an, streu: 0.3, still,
      melde: k => { if (['wurf', 'treffer', 'weg', 'zahn', 'gefangen'].includes(k) && r.event === e) { CL.safariStand(r, Safari.spiel); save(); } },
      fertig: sp => { if (r.event !== e) return clSafariZu(); CL.safariStand(r, sp, true); const n = CL.safariDa(e).length; clLog('🌾 Safari-Zone: ' + (n ? n + ' Pokémon gefangen.' : 'nichts gefangen.'), n ? 'gain' : ''); save(); clSafariZu(); clIdleKey = ''; clRender(); } });
  }
  const n = e.mons.filter(m => !m.st).length, los = e.kugel < Safari.KUGEL || e.zeit < Safari.ZEIT;
  clPopSet('<div class="hainP sfP"><p class="evKey">' + (los ? 'Noch <b>' + e.kugel + (e.kugel === 1 ? '\u00a0Safariball</b>' : '\u00a0Safaribälle</b>') + ' übrig.' : '<b>' + n + '\u00a0Pokémon</b> streifen durchs hohe Gras. Du hast <b>' + e.kugel + '\u00a0Safaribälle</b>. Eins der gefangenen darfst du behalten.') + '</p>' +
    '<ul><li><b>Köder</b> lockt sie an. Beim Fressen stehen sie still.</li><li><b>Stein</b> macht sie wütend: leichter zu fangen, aber sie fliehen bald.</li></ul><div class="clBtns"><button id="clNo">Weitergehen</button><button class="pri" id="clSafGo">Eintreten</button></div></div>');
}
function clSafariLos(r) {
  if (!clSafariDa(r) || !Safari.los()) return; $('clx').classList.add('safSpiel'); clSheetClose(); if (arena?.opts.idle) { arena.stop(); clIdleKey = ''; } EvFx.hide(); clPopSet('');
}
// Versiegelte Kammer (Jan, 31.12.2026): neun Felder am Boden, über denen unsichtbare Knöpfe liegen. Ein Versuch, darum erst drücken und dann bestätigen
function clKamPop(r) {
  const b = r.beg, R = CL.REGIS[b.regi];
  clPopSet('<div class="hainP kamP"><h3>Versiegelte Kammer</h3><p>Drücke das Muster der ' + esc(R.platte) + '. Ein Versuch.</p><div class="clBtns"><button id="clKamWeg">Weggehen</button><button class="pri" id="clKamGo"' + (b.an.includes('1') ? '' : ' disabled') + '>Bestätigen</button></div></div>');
}
function clKamFelder(r) { // Knöpfe nur, solange das Muster eingegeben wird
  const el = $('clKam'), b = !clFightOn && r?.phase === 'event' && r.event?.type === 'kammer' && r.beg?.art === 'kammer' ? r.beg : null, id = b && 'kammer-' + b.regi; el.hidden = !b; if (!b) return;
  if (el.dataset.id !== id) { el.dataset.id = id; const V = Battle.ARENAS[id].view; el.innerHTML = Array.from({ length: 9 }, (_, i) => { const [x, y] = Battle.AR.KAMMER_FELD(i); return '<button data-kam="' + i + '" style="left:' + (x - 17.5 - V.x) / V.w * 100 + '%;top:' + (y - 16 - V.y) / V.h * 100 + '%;width:' + 35 / V.w * 100 + '%;height:' + 30 / V.h * 100 + '%"></button>'; }).join(''); }
  [...el.children].forEach((k, i) => { k.setAttribute('aria-pressed', b.an[i] === '1'); k.setAttribute('aria-label', 'Reihe ' + (Math.floor(i / 3) + 1) + ', Feld ' + (i % 3 + 1)); });
}
function clKamGo(r) {
  const n = CL.REGIS[r.beg.regi], ok = CL.kammerPruef(r, clRanked, Math.random); if (ok == null) return; save();
  if (ok) return clStartFight();
  clMsg = { cls: 'lose', html: '🚪 Das war nicht das richtige Muster. Die Kammer schließt sich, bis du eine neue ' + esc(n.platte) + ' findest.' }; clBanner('Falsches Muster', 'Die Kammer schließt sich', 'lose'); clRender();
}
// Zugewachsener Weg (Jan, 30.12.2026): gießen geht nur mit einer Wasser-Attacke in Team oder Pokéball, sonst durchschlagen und kämpfen
function clWegWer(r) { for (const m of [...r.team, ...(r.bank || [])]) { const f = clFighter(cur, m), z = f && Battle.wasserZug(f); if (z) return { m, f, z }; } return null; }
function clWegPop(r) {
  const w = clWegWer(r);
  clPopSet('<div class="wegP" style="--ec:#7f9a4c"><h3>Bäume im Weg</h3><p>Da stehen drei Bäume mitten auf dem Weg. Einer pfeift ganz unauffällig. Was tust du?</p><div class="evWays">' +
    '<button id="clWegNass"' + (w ? '' : ' disabled') + '><span class="arenaEm">💧</span><b>Bäume gießen</b><span>' + (w ? esc(w.f.name) + ' setzt ' + esc(w.z.def.n) + ' ein.' : 'Du brauchst eine Wasser-Attacke.') + '</span></button>' +
    '<button id="clWegGo"><span class="arenaEm">🪓</span><b>Durchschlagen</b><span>Sind ja nur Bäume. Was soll schon passieren?</span></button></div></div>');
}
function clWegNass(s, r) {
  const w = clWegWer(r), P = clPoolMap(s); if (!w || clFightOn || r.beg?.art !== 'weg') return;
  const own = clOwnCards(r, P, [w.m]), foes = clFoeMk(r, P, r.beg.team); if (!own.length || !foes.length) return;
  clFightOn = true; clMsg = null; clDead = new Set(); clSheet = null; clBankSwap = null; clIdleKey = ''; clFightMap = new Map(); if (arena) arena.stop();
  const sim = new Battle.Sim([...own, ...foes], Math.random, { teams: true, arena: 'weg', off: [], wx: null, wxQuiet: true }); for (const f of sim.slots) if (f) f.noDrop = true;
  Battle.giessen(sim, {
    fertig: () => { if (cur !== s || clActiveFor !== s || arena?.sim !== sim) return; clFightOn = false; CL.wegNass(r, Math.random);
      clMsg = { cls: 'win', html: '💧 ' + esc(w.f.name) + ' gießt die Bäume mit ' + esc(w.z.def.n) + '. Sie bekommen Beine und rennen davon. Das waren Mogelbäume!' }; clBanner('Der Weg ist frei', 'Die Bäume sind weggerannt', 'win'); save(); clRender(); }
  });
  clRender();
  arena = new Battle.Arena($('clCanvas'), sim, { rand: true, onFrame: clFrame, ansY: () => clAnsY, tafel: clTafel(r), beg: clBegStand }); arena.speed = btSpeed; arena.start(); clBackdrop();
}
// Trickhaus (Jan, 31.12.2026): Türen antippen, im Bild oder unten im Fenster. Erst geht die Tür auf, dann wirkt sie
const TRICK_N = ['Links', 'Mitte', 'Rechts'];
let clTrickAn = null; // Run, dessen Tür gerade aufgeht
function clTrickPop(r) {
  if (clTrickAn === r) return clPopSet('');
  const T = ArenaHD.kit.TRICKHAUS, b = r.beg, t = ['Die linke Tür', 'Die mittlere Tür', 'Die rechte Tür'][b.tipp];
  clPopSet('<div class="wegP trickP" style="--ec:#c8503c"><h3>Trickhaus, Raum ' + (b.raum + 1) + ' von 3</h3><p>' + (b.raum === 2 ? 'Der Trickmeister verbeugt sich: „Hinter jeder Tür liegt ein Schatz. Eine darfst du öffnen!“' : 'Der Trickmeister kichert: „' + t + ' führt weiter. Oder schwindle ich?“') + '</p><div class="evWays">' +
    TRICK_N.map((n, i) => { const o = b.auf.includes(i); return '<button data-trick="' + i + '"' + (o ? ' disabled' : '') + ' class="trT r' + b.raum + (o ? ' auf' : '') + '" aria-label="' + n + (o ? ', besiegt' : '') + '"><span class="trB">' + (o ? '<img alt="" src="' + T.bild(0, 0, 2) + '">' : '<i></i>' + [0, 1].map(k => '<img alt="" src="' + T.bild(b.raum, i, k) + '">').join('')) + '</span><b>' + (o ? 'Besiegt' : n) + '</b></button>'; }).join('') + '</div><div class="clBtns"><button id="clTrickWeg">Trickhaus verlassen</button></div></div>');
}
const clTrickBei = (x, y) => { const q = $('clCanvas').getBoundingClientRect(), V = arena.view, u = V.x + (x - q.left) / q.width * V.w, v = V.y + (y - q.top) / q.height * V.h; return v > 40 && v < 112 ? Battle.ARENAS.trickhaus.tueren.findIndex(m => Math.abs(u - m) < 30) : -1; }; // Tür im Bild angetippt
function clTrickTuer(s, r, i) {
  const art = CL.trickArt(r, i); if (!art || clTrickAn || clFightOn || r.event?.type !== 'trick') return;
  const b = r.beg, da = arena?.sim.arenaId === 'trickhaus'; clTrickAn = r; if (da) ArenaHD.kit.TRICKHAUS?.oeffne(arena, i, art, b.raum === 2 ? b.T[2] : null); clRender();
  setTimeout(() => {
    clTrickAn = null; if (cur !== s || s.cardlocke !== r || !clOn()) return;
    const q = CL.trickTuer(r, i, clRanked, Math.random); if (da) ArenaHD.kit.TRICKHAUS?.zu(arena); if (!q) return clRender();
    if (q.art === 'weiter') clLog('🚪 Die Tür führt weiter in Raum ' + (r.beg.raum + 1) + '.', 'gain');
    if (q.art === 'zurueck') clMsg = { cls: 'lose', html: '🌀 Du stehst wieder am Eingang, und alle Türen sind vertauscht.' };
    if (q.art === 'kampf') clLog('🥋 Dojo-Schüler springen aus der Tür!', 'lose');
    if (q.art === 'item') clMsg = { cls: 'win', html: ClArt.itemIcon(q.item, 'msgIco') + ' Hinter der Tür liegt ein Item: ' + esc(CL.ITEMS[q.item].n) + '!' };
    if (q.art === 'candy') clMsg = { cls: 'win', html: clBoostIcon({ k: 'candy' }, 'msgIco') + ' Hinter der Tür liegen ' + CL.TRICK_BONBON + ' Sonderbonbons!' };
    if (q.art === 'energy') { clMsg = { cls: 'win', html: q.en.map(t => ClArt.energy(t, 'msgIco')).join(' ') + ' Hinter der Tür liegen 2 Energien: ' + q.en.map(t => esc(TYP_W[t] || t)).join(' und ') + '!' }; clBanner('2 Energien', q.en.map(t => TYP_W[t] || t).join(' und '), 'win'); }
    if (q.art === 'egg') { clMsg = { cls: 'win', html: '🥚 Hinter der Tür liegt ein Ei! ' + clEiDa(q.voll) }; clBanner('Ein Ei', clEiDa(q.voll), 'win'); }
    save(); clRender();
  }, da ? (b.raum === 2 ? 2300 : art === 'kampf' ? 1300 : 1700) : 0);
}
function clStartFight() {
  const s = cur, r = s.cardlocke, P = clPoolMap(s);
  const du = CL.duel(r);
  if (du && !CL.gymReady(r)) return clRender();
  const own = clOwnCards(r, P, du ? du.pick.map(id => [...r.team, ...(r.bank || [])].find(m => m.id === id)).filter(Boolean) : null);
  const list = r.foes?.length && r.foes.every(e => P[e.id]) ? r.foes : CL.enemies(r, clRanked, Math.random), foes = clFoeMk(r, P, list); // nach einem Abbruch dieselben Gegner
  if (!own.length || !foes.length) { clMsg = { html: 'Kartenwerte fehlen noch. Kurz warten und nochmal versuchen.', cls: 'lose' }; clRender(); return; }
  clFightOn = true; clMsg = null; clDead = new Set(); clSheet = null; clBankSwap = null; clIdleKey = '';
  if (arena) arena.stop();
  clLog(r.beg?.art === 'lati' ? 'Elite-' + CL.begVon(r).n + ' betritt den Ring!' : r.beg?.art === 'trick' ? 'Kampf gegen die Dojo-Schüler!' : r.beg?.art === 'hain' ? foes.length + (foes.length === 1 ? ' Pokémon fällt' : ' Pokémon fallen') + ' aus den Bäumen!' : r.beg?.art === 'kammer' ? foes[0].name + ' erwacht!' : r.beg?.art === 'weg' ? 'Kampf gegen die Mogelbäume!' : r.geist ? r.geist.name + ' schickt ' + foes.length + ' Pokémon in den Ring!' : r.rocket ? 'Team Rocket schickt ' + foes.length + ' Pokémon in den Ring!' : r.rival ? (CL.eliteOf(r) ? 'Elite-Rivale ' : 'Rivale ') + CL.rivalOf(r.rival.tr).n + ' schickt ' + foes.length + ' Pokémon in den Ring!' : r.gym ? (r.gym.champ ? 'Champion ' : '') + CL.gymOf(r.gym).name + ' schickt ' + foes.length + ' Pokémon in den Ring!' : r.elite ? 'Elite-' + foes[0].name + ' betritt den Ring!' : 'Stufe ' + r.stage + ': ' + foes.length + (foes.length === 1 ? ' Gegner betritt' : ' Gegner betreten') + ' den Ring.', CL.duel(r) || r.beg || r.elite ? 'lose' : 'gain');
  const st = CL.fremd(r), wxF = CL.foeWx(r); // Marc und Adrian bringen ihr Wetter mit, das Wetter der Arena macht solange Pause
  const rs = CL.reserve(r, du?.pick), rsC = rs && clOwnCards(r, P, [rs])[0]; // Einwechseln (neutraler Skill)
  const sim = new Battle.Sim([...own, ...foes], Math.random, { teams: true, reserve: rsC, arena: clArenaId(), turm: r.turm, deko: CL.stadionDeko(r), off: st ? [] : CL.arenaOff(r), wx: wxF || (st ? null : CL.arenaWx(r)), wxFix: !!wxF, limit: CL.FIGHT_MAX }); halleMerken(s); save(); // Wetter gewürfelt: gespeichert, damit Neuladen nichts ändert
  if (sim.env?.wx) { const W = Battle.AR.WEATHER[sim.env.wx.k]; clLog(W.em + ' ' + W.l + ': ' + W.d); }
  const tk = CL.trioLos(r, Math.random); if (tk) { const q = CL.trioGast(r, tk, Math.random), f = Battle.makeFighter(q.karte); f.hp = Math.max(1, Math.round(f.maxHp * q.rest)); sim.gast = new Trio.Gast(sim, f, Math.random); sim.gast.k = tk; } // Raikou, Entei oder Suicune platzt gleich herein
  const lk = CL.latiLos(r, Math.random); if (lk) { sim.lati = new Lati.Besuch(sim, Battle.makeFighter(CL.latiGast(r, lk, Math.random)), Math.random); sim.lati.f.tier = sim.lati.k = lk; } // Latias oder Latios schaut gleich zu
  clFightMap = new Map();
  for (const f of sim.slots) if (f && f.team === 'p') { f.noDrop = true; const j = r.team.findIndex(m => m.id === f.cid); if (j >= 0) { clFightMap.set(j, f); f.hud = true; } } // Porträt über die Karte zuordnen (Arenakampf: Auswahl) // dein Team steht schon im Ring
  if (r.beg?.art === 'weg') for (const f of sim.slots) if (f) f.noDrop = true; // sie stehen schon da
  if (r.beg?.art === 'hain') Battle.vomBaum(sim, matchMedia('(prefers-reduced-motion: reduce)').matches); // Gegner fallen erst herunter, dann geht es los
  clRender(); // Porträts mit Ladebalken, Pop-up weg
  arena = new Battle.Arena($('clCanvas'), sim, {
    rand: true, onFrame: clFrame, ansY: () => clAnsY, tafel: clTafel(r), beg: clBegStand, platte: CL.platteDa(r),
    onKo(ev) {
      const txt = ev.fall ? (ev.a && ev.a !== ev.b ? ev.a.name + ' stößt ' + ev.b.name + ' aus dem Ring' : ev.b.name + ' stürzt aus dem Ring') : ev.a && ev.a !== ev.b ? ev.a.name + ' besiegt ' + ev.b.name : ev.b.name + ' ist erledigt';
      if (ev.b.team === 'p') { if (r.mode === 'nuzlocke') { const sch = clSchutz(r, ev.b.cid); if (sch) clLog('🌠 Jirachi beschützt ' + ev.b.name + '.', 'gain'); else clDead.add(ev.b.cid); if (r.live) { r.live.ko.push(ev.b.cid); save(); } } clLog('💔 ' + txt, 'hurt'); if (sim.reserveIn && !rsC.da) { rsC.da = true; clLog(sim.reserveIn.name + ' springt aus dem Pokéball ein!', 'gain'); } } else { clLog(txt, 'ko'); clAufDraw(); }
    },
    onRevive(ev) { clLog(ev.f.name + ' steht wieder auf!', 'ko'); }, // Top 4 Antonia
    onCarry(ev) { clLog(ev.f.name + ' wird auf der Nachttrage ' + (ev.f.team === 'p' ? 'auf die Bank gebracht.' : 'aus dem Ring gebracht.'), ev.f.team === 'p' ? 'hurt' : 'ko'); },
    onGast(ev) { const n = ev.f.kurz; if (ev.art !== 'da') clLog(ev.art === 'rein' ? n + ' stürmt herein!' : n + ' flieht mit noch ' + Math.max(1, Math.round(ev.f.hp / ev.f.maxHp * 100)) + ' % KP!', ev.art === 'rein' ? 'lose' : ''); },
    onLati(ev) { const n = ev.f.kurz; if (ev.art === 'rein') clLog(n + ' schaut vom Rand aus zu.', 'gain'); else if (ev.art === 'flug') clLog(n + ' rast über die Map!'); },
    ghosts: r.mode === 'nuzlocke' && (f => !clSchutz(r, f.cid)),
    onEnd(sm) { if (cur === s && clActiveFor === s && arena?.sim === sm) clFightEnd(s, sm); } // nicht mehr, wenn der Kampf inzwischen verlassen wurde
  });
  arena.speed = btSpeed; window.__lastSpeed = btSpeed; arena.start(); clBackdrop(); clSternStart(r, sim);
  CL.fightLive(r, list, own.length + (rsC ? 1 : 0)); save(); // läuft: Wer jetzt schließt, zahlt beim nächsten Öffnen (clAbbruch)
}
function clAbbruch(s) { // der letzte Kampf wurde nicht zu Ende gespielt
  const r = s.cardlocke, P = clPoolMap(s), stage = r.stage, L = r.live, ko = r.mode === 'nuzlocke' ? [...new Set(L.ko)] : [], tot = ko.filter(id => !clSchutz(r, id)), names = tot.map(id => P[id]?.name).filter(Boolean);
  const geg = halleGegner(s, r, r.foes?.find(e => e.elite)?.id);
  if (ko.length < L.n || r.rival || r.rocket || r.beg) halleTot(s, tot, stage, geg); // sonst ist der Run vorbei und das Team bleibt oben stehen, wie nach einer Niederlage
  if (r.geist) halleGeist(r, r.geist, ko, P, stage, false);
  const ge = r.geist, a = CL.abortFight(r); if (r.phase === 'over') { r.ende = Date.now(); r.tod = { st: stage, g: geg, ...(ge?.eins ? { u: ge.id } : {}) }; }
  const t = a.over ? 'Der Run ist vorbei' : a.down ? 'Alle verlieren 1 Level' : 'Level 1 geht nicht tiefer';
  clMsg = { cls: 'lose', html: '<b>Kampf abgebrochen.</b><br>' + (a.over ? 'Alle deine Kämpfer waren schon besiegt. Der Run ist vorbei.' : t + (a.down ? ', auch im Pokéball.' : '.')) + (!a.over && names.length ? '<br>💀 Für immer verloren: ' + esc(names.join(', ')) : '') + clJiRett(a.sch || [], P) };
  clBanner('Abgebrochen', t, 'lose'); halleMerken(s); save();
}
function clShare(r, stage, P) { // EP-Teiler nach jedem Kampf: Zeile für die Meldung
  const g = CL.shareXp(r, stage, CL.xpUpOf(r, P)); return g ? '<br>▲ EP-Teiler: ' + esc(P[g.id]?.name || '') + ' +' + String(g.n).replace('.', ',') + '\u00a0EP' + (g.up ? ', jetzt Lv\u00a0' + g.level : '') + '.' : '';
}
function clTonicNow(r) { const t = CL.tonics(r), sm = clFightOn && arena?.sim; return { potion: Math.max(0, t.potAuf - (sm?.potUsed?.length || 0)), cures: Math.max(0, t.cures - (sm?.cureN || 0)) }; } // im Kampf zählt mit, was schon verbraucht ist
// Automatisch oder von Hand, einzustellen im Fenster „Hand“ (Jan, 31.12.2026): r.hand = {potion: 1, cure: 1}. Von Hand erscheint die Flasche im Kampf auf den Bildern unten, die KI nutzt sie immer automatisch
const clHand = r => KI.an ? null : r?.hand || null;
const clHandBtns = (r, k) => CL.BOOSTS[k]?.stufen ? '<span class="boHand" role="group" aria-label="Einsetzen">' + [['', 'Automatisch'], ['1', 'Manuell']].map(([v, n]) => '<button data-hand="' + k + ':' + v + '" aria-pressed="' + (!!r.hand?.[k] === !!v) + '">' + n + '</button>').join('') + '</span>' + (r.hand?.[k] ? '<span class="muted">' + (k === 'potion' ? 'Im Kampf erscheint die Flasche unten auf den Bildern deiner Pokémon, sobald eins unter 75 % KP hat. Tippe sie an.' : 'Im Kampf erscheint die Flasche unten auf den Bildern deiner Pokémon, sobald eins einen Zustand hat. Tippe sie an.') + '</span>' : '') : '';
const clTonicTxt = (r, k) => { if (k !== 'potion' && k !== 'cure') return ''; const t = clTonicNow(r); return '<br><b class="boLeft">' + (k === 'potion' ? t.potion ? CL.trankAuf(r) > 1 ? 'Noch ' + t.potion + ' von ' + CL.trankAuf(r) + ' Aufladungen' : 'Voll' : 'Leer bis zum nächsten Pokémon-Center' : 'Noch ' + t.cures + ' von ' + CL.itemStufe(r, 'cure') + (CL.itemStufe(r, 'cure') === 1 ? ' Aufladung' : ' Aufladungen')) + '</b>'; };
function clTonicEnd(r, sm, P) { // nach dem Kampf: Verbrauch merken und melden
  CL.tonicsUsed(r, sm); const { cures: n, potAuf: pn } = CL.tonics(r);
  return (sm.potUsed.length ? '<br>' + (b => clBoostIcon(b, 'msgIco') + ' ' + clBoostName(b) + ' für ' + esc([...new Set(sm.potUsed)].map(id => P[id]?.name || '').join(' und ')) + (pn ? ', noch ' + pn + (pn === 1 ? ' Aufladung.' : ' Aufladungen.') : ', jetzt leer.'))({ k: 'potion', s: CL.itemStufe(r, 'potion') }) : '') + (sm.cureN ? '<br>' + clBoostIcon({ k: 'cure' }, 'msgIco') + ' Hyperheiler: ' + (n ? 'noch ' + n + (n === 1 ? ' Aufladung.' : ' Aufladungen.') : 'jetzt leer.') : '');
}
const clZerrTxt = (z, P) => z ? '<br>🌀 ' + esc(P[z.id]?.name || '') + ' ist aus der Zerrwelt zurück' + (z.bank ? ' und wartet im Pokéball.' : '.') : '';
function clLigaTxt(l, g, t, r) { // Sieg gegen Arenaleiter, Top 4 oder Champion: was man dafür bekommt
  if (l.k === 'gym') return ClArt.badge(t, 'msgIco') + ' Du bekommst den <b>' + esc(g.badge) + '</b> (' + l.n + ' von ' + CL.BADGES + ').' + (l.n >= CL.BADGES ? ' Jetzt kommen die <b>Top 4</b>!' : '');
  if (l.k === 'top') return l.n < 4 ? 'Top 4: ' + l.n + ' von 4 besiegt.' : 'Die Top 4 sind besiegt. Jetzt kommt der <b>Champion</b>!';
  return '👑 Du hast den Champion besiegt!' + (CL.trainerOf(r) ? ' ' + esc(CL.trainerOf(r).n) + ' hat jetzt <b>Expertenlevel ' + clExpert(r.trainer) + '</b>.' : '') + (CL.reiseZiel(r) ? ' Jetzt geht es weiter nach <b>' + CL.REGIONEN[CL.reiseZiel(r)] + '</b>!' : '') + ' Deine Schatulle ist wieder leer, neue Arenaleiter warten.';
}
// Funde aus Schätzen (Jan, 30.12.2026): „X hat ein Sonderbonbon in der Arena gefunden!“, nur nach einem Sieg. Das Verteilen kommt gleich danach als eigene Szene
function clFunde(r, sm, P) {
  return CL.fundeRein(r, sm.funde, Math.random).map(q => '<br>' + (q.k === 'bonbon' ? clBoostIcon({ k: 'candy' }, 'msgIco') : ClArt.itemIcon(q.k, 'msgIco')) + ' ' + clFundTxt(P[q.von], q.k, q.n)).join('');
}
const clFundTxt = (c, k, n) => esc(c?.name || 'Dein Pokémon') + ' hat ' + (k === 'bonbon' ? n > 1 ? n + ' Sonderbonbons' : 'ein Sonderbonbon' : 'ein Item') + ' in der Arena gefunden' + (k === 'bonbon' ? '!' : ': ' + esc(CL.ITEMS[k].n) + '!');
function clTrioEnde(r, sm) { // Raikou, Entei, Suicune: Schaden merken oder mitnehmen
  const G = sm.gast; if (!G || !G.f.maxHp || G.f.enterT == null) return ''; const bes = G.f.hp <= 0, n = esc(G.f.kurz); CL.trioEnde(r, G.k, G.rest(), bes);
  return '<br>🐾 ' + (bes ? 'Du hast ' + n + ' besiegt. Es will mit dir kommen!' : n + ' ist geflohen, mit noch ' + Math.max(1, Math.round(G.rest() * 100)) + ' % KP.');
}
function clLatiRuf(r, sm) { if (sm.lati?.ruf && CL.latiRuf(r, sm.lati.k, !!sm.lati.f.animatic, Math.random)) clLog(sm.lati.f.kurz + ' scheint eine Herausforderung zu suchen.', 'lose'); } // angetippt: gleich der Kampf gegen Latias oder Latios
function clLatiPop(r, P) { // Herausforderung direkt nach dem Kampf
  const e = r.beg.team[0], c = P[e.id];
  return '<div class="enc elite latiP">' + (c ? clImg({ ...c, img: Bilder.gross(c.img) }, true, false, e.animatic) : '') + '<p class="h">' + esc(CL.begVon(r).n) + '</p><p>' + esc(CL.begVon(r).n) + ' scheint eine Herausforderung zu suchen.</p>' + clEliteTxt(e.level, e.animatic ? ['schillernd', 'Animatic'] : ['schillernd']) + '</div>';
}
function clFightEnd(s, sm) {
  const r = s.cardlocke; clFightOn = false; if (arena) arena.stop(); arena = null; clFightMap = new Map(); CL.fightDone(r); // Zeichenschleife beenden, Kampf ist regulär zu Ende
  const T = sm.timeUp; let tUp = T ? '<br>⏱️ Zeit um! ' + (T.p.n !== T.e.n ? 'Noch im Ring: du ' + T.p.n + ', Gegner ' + T.e.n + '.' : 'Gleich viele Pokémon, KP zusammen: du ' + T.p.hp + ', Gegner ' + T.e.hp + '.') : ''; if (T) clLog(tUp.slice(4)); // Kampf nach 1 Minute beendet
  tUp += clTonicEnd(r, sm, clPoolMap(s)); const ge = r.geist, geB = sm.winTeam === 'p' && (ge ? CL.geistBeute(r, Math.random) : CL.snatch(r, clRanked, Math.random)); // Beute vom Geist oder Superball: solange das Team des Trainers noch feststeht
  tUp += clTrioEnde(r, sm);
  CL.arenaLost(r, sm); const wxEnd = CL.foeWx(r) ? null : CL.wxAfter(r); if (wxEnd) clLog(Battle.AR.WEATHER[wxEnd].em + ' ' + Battle.AR.WEATHER[wxEnd].l + ' hört auf.');
  const all = [...sm.alive(), ...sm.ko], mine = all.filter(f => f.team === 'p'), stage = r.stage, gym = r.gym && CL.gymOf(r.gym);
  const au = CL.aufKampf(r, { won: sm.winTeam === 'p', ...clAufQ(sm, mine, f => !f.alive && !f.carried) }, Math.random, clSetIds(s)); // Aufträge zählen mit
  for (const z of au) if (z.plus) tUp += '<br>📜 Auftrag „' + esc(clAufN(z.a)) + '“: ' + (z.fertig ? 'geschafft!' : z.a.p + ' von ' + z.a.n);
  const geg = halleGegner(s, r, all.find(f => f.team === 'e' && f.elite)?.cid); // für „Gestorben auf Stufe … (gegen …)“
  const du = CL.duel(r), ein = sm.reserveIn; if (du && ein && ein.enterT != null && !du.pick.includes(ein.cid)) du.pick.push(ein.cid); // eingewechselt: zählt als Kämpfer
  const nach = CL.keepBerries(r, mine); if (nach.length) clLog('🫐 Nachgewachsen: die Beere von ' + nach.map(id => clPoolMap(s)[id]?.name || '').join(', ') + '.', 'gain'); // gegessene Beeren weg, eingesammelte behalten
  if (r.trainer === 'flo') for (const f of mine) if (f.ate && CL.isMunchlax(f)) { const n = [...r.team, ...(r.bank || [])].find(m => m.id === f.cid)?.fed || 0; if (n < CL.FLO_FED) clLog('🫐 ' + f.name + ' hat ' + n + ' von ' + CL.FLO_FED + ' Beeren gegessen.', 'gain'); }
  const dl = L => L.filter(f => !f.kopieVon).map(f => ({ id: f.cid, n: f.name, d: Math.round(clMitKopien(L, f, 'dealt')), h: Math.round(clMitKopien(L, f, 'healed')), k: clMitKopien(L, f, 'kills'), ko: !f.alive && !f.carried })).sort((a, b) => b.d - a.d);
  r.lastDmg = { stage, won: sm.winTeam === 'p', list: dl(mine), foes: dl(all.filter(f => f.team === 'e')) }; // verursachter Schaden, geheilte KP
  halleZaehlen(s, r.lastDmg.list); if (ge) halleGeist(r, ge, mine.filter(f => !f.alive && !f.carried && !f.kopieVon).map(f => f.cid), clPoolMap(s), stage, sm.winTeam === 'p');
  const rett = []; // wen Jirachi beschützt hat
  if (r.beg) { // Begegnung: eigene Auswertung, keine Stufe, kein Leben
    const won = sm.winTeam === 'p', PM = clPoolMap(s), kills = {}, xp = {}; for (const f of mine) { kills[f.cid] = (kills[f.cid] || 0) + (f.kills || 0); xp[f.cid] = (xp[f.cid] || 0) + (f.xpPlus || 0); }
    const lost = CL.jiRette(r, mine.filter(f => !f.alive && !f.carried).map(f => f.cid), rett), names = lost.map(id => PM[id]?.name).filter(Boolean), B0 = CL.begVon(r);
    halleTot(s, lost, stage, geg);
    const lv0 = CL.levelsOf(r), rr = CL.afterBeg(r, { ko: lost, kills, xp, xpUp: CL.xpUpOf(r, PM) }, won, Math.random), ep = clShare(r, stage, PM), n = rr.b.art === 'hain' ? rr.lohn?.length || 0 : 0, be = n === 1 ? 'Die Beere' : 'Die ' + n + ' Beeren';
    CL.rollLearn(r, lv0, PM, Math.random);
    clMsg = { cls: won ? 'win' : 'lose', html: '<b>' + (won ? 'Sieg' : 'Niederlage') + ' gegen ' + esc(B0.gegner) + '!</b>' + tUp + (rr.b.art === 'trick' ? '<br>' + (won ? 'Der Weg zu den anderen Türen ist frei.' : 'Die Schüler werfen dich aus dem Trickhaus.') : '') + (rr.b.art === 'kammer' && !won ? '<br>' + esc(B0.gegner) + ' schläft wieder ein.' : '') + (rr.b.art === 'weg' ? '<br>' + (won ? 'Der Weg ist frei.' : 'Du musst einen Umweg gehen.') : '') + (n ? '<br>🫐 ' + be + (won ? n === 1 ? ' vom Baum gehört dir.' : ' vom Baum gehören dir.' : n === 1 ? ' ist aufgefuttert.' : ' sind aufgefuttert.') : '') + clZerrTxt(rr.zerr, PM) + (r.mode === 'nuzlocke' && names.length ? '<br>💀 Für immer verloren: ' + esc(names.join(', ')) : '') + ep };
    if (won) clMsg.html += clFunde(r, sm, PM);
    clMsg.html += clJiRett(rett, clPoolMap(s)); clBanner(won ? 'Sieg' : 'Niederlage', B0.n, won ? 'win' : 'lose');
    halleMerken(s); save(); return clRender();
  }
  if (r.rocket) { // Team Rocket: eigene Auswertung, keine Stufe, kein Leben
    const won = sm.winTeam === 'p', PM = clPoolMap(s), kills = {}, xp = {}; for (const f of mine) { kills[f.cid] = (kills[f.cid] || 0) + (f.kills || 0); xp[f.cid] = (xp[f.cid] || 0) + (f.xpPlus || 0); }
    const lost = CL.jiRette(r, mine.filter(f => !f.alive && !f.carried).map(f => f.cid), rett), names = lost.map(id => PM[id]?.name).filter(Boolean), lootTxt = clLootTxt(r, PM, r.rocket.loot);
    halleTot(s, lost, stage, geg);
    const lv0 = CL.levelsOf(r), rr = CL.afterRocket(r, { ko: lost, kills, xp, xpUp: CL.xpUpOf(r, PM) }, won, Math.random), ep = clShare(r, stage, PM);
    CL.rollLearn(r, lv0, PM, Math.random);
    clMsg = { cls: won ? 'win' : 'lose', html: (won ? '<b>Sieg gegen Team Rocket!</b><br>„Das war ja wieder nichts!“ Team Rocket fliegt in hohem Bogen davon.' + tUp + (rr.prize ? '<br>🎁 Dabei fällt ein Item herunter!' : '') + clZerrTxt(rr.zerr, PM)
      : '<b>Niederlage gegen Team Rocket.</b>' + tUp + (rr.lost ? '<br>🚀 ' + esc(lootTxt) + ' ist weg.' : '')) + (r.mode === 'nuzlocke' && names.length ? '<br>💀 Für immer verloren: ' + esc(names.join(', ')) : '') + ep };
    if (won) clMsg.html += clFunde(r, sm, PM);
    clMsg.html += clJiRett(rett, clPoolMap(s)); clBanner(won ? 'Sieg' : 'Niederlage', 'Team Rocket', won ? 'win' : 'lose');
    halleMerken(s); save(); return clRender();
  }
  if (r.rival) { // Rivalenkampf: eigene Auswertung, keine Stufe, kein Leben
    const won = sm.winTeam === 'p', PM = clPoolMap(s), kills = {}, xp = {}; for (const f of mine) { kills[f.cid] = (kills[f.cid] || 0) + (f.kills || 0); xp[f.cid] = (xp[f.cid] || 0) + (f.xpPlus || 0); }
    const lost = CL.jiRette(r, mine.filter(f => !f.alive && !f.carried).map(f => f.cid), rett), names = lost.map(id => PM[id]?.name).filter(Boolean), t = CL.rivalOf(r.rival.tr), tk = CL.RIVAL_TALK[r.rival.tr], el = CL.eliteOf(r);
    halleTot(s, lost, stage, geg);
    const lv0 = CL.levelsOf(r), rr = CL.afterRival(r, { ko: lost, kills, xp, xpUp: CL.xpUpOf(r, PM), pika: id => clIsPika(PM[id]) }, won, Math.random), ep = clShare(r, stage, PM);
    CL.rollLearn(r, lv0, PM, Math.random);
    const neu = won && CL.unlockTrainer(clFreeTr(), rr.tr); // besiegter Rivale ist ab jetzt als Trainer wählbar
    clMsg = { cls: won ? 'win' : 'lose', html: '<b>' + (won ? 'Sieg gegen ' : 'Niederlage gegen ') + esc(t.n) + '!</b>' + tUp + '<br>' + esc(t.n) + ': „' + esc(won ? tk.win : tk.lose) + '“<br>' +
      (won ? 'Deine ' + mine.length + ' Kämpfer steigen ein Level.' : 'Deine ' + mine.length + ' Kämpfer verlieren ein Level.') +
      (r.mode === 'nuzlocke' && names.length ? '<br>💀 Für immer verloren: ' + esc(names.join(', ')) : '') + (neu ? '<br>🔓 Neuer Trainer freigeschaltet: ' + esc(t.n) + '!' : '') + clZerrTxt(rr.zerr, PM) + (!won && el?.drag && r.zerr ? '<br>🌀 ' + esc(PM[r.zerr.m.id]?.name || '') + ' bleibt bis zum nächsten Sieg in der Zerrwelt.' : '') + ep + (rr.boost ? '<br>🏆 Du bekommst ' + (rr.boost.more ? 'zwei Traineritems' : 'ein Traineritem') + '!' : '') + (rr.en ? '<br>' + ClArt.energy(rr.en, 'msgIco') + ' Dazu eine ' + (TYP_W[rr.en] || rr.en) + '-Energie!' : '') };
    if (won) clMsg.html += clFunde(r, sm, PM);
    clMsg.html += clJiRett(rett, clPoolMap(s)); clBanner(won ? 'Sieg' : 'Niederlage', neu ? t.n + ' ist jetzt frei' : (el ? 'Elite-Rivale ' : 'Rivale ') + t.n, won ? 'win' : 'lose');
    halleMerken(s); save(); return clRender();
  }
  if (sm.winTeam === 'p') {
    const kills = {}, xp = {}; for (const f of mine) { kills[f.cid] = (kills[f.cid] || 0) + (f.kills || 0); xp[f.cid] = (xp[f.cid] || 0) + (f.xpPlus || 0); }
    const lost = CL.jiRette(r, mine.filter(f => !f.alive && !f.carried).map(f => f.cid), rett);
    const names = lost.map(id => clPoolMap(s)[id]?.name).filter(Boolean);
    halleTot(s, lost, stage, geg);
    const gymT = r.gym?.type, lv0 = CL.levelsOf(r), PM = clPoolMap(s), wr = CL.afterWin(r, { ko: lost, kills, xp, xpUp: CL.xpUpOf(r, PM), pika: id => clIsPika(PM[id]), legend: CL.legendPool(r, clRanked).length > 0 }, Math.random), ep = clShare(r, stage, PM), fot = CL.fossilFund(r, clSetIds(s), Math.random), ups = {}, arNew = !r.arenaChoice && wr.arenaChanged && Battle.ARENAS[wr.arenaChanged]; for (const id of wr.levelUps || []) ups[id] = (ups[id] || 0) + 1;
    if (wr.liga?.k === 'champ' && CL.trainerOf(r)) (db.expert = db.expert || {})[r.trainer] = clExpert(r.trainer) + 1;
    CL.rollLearn(r, lv0, PM, Math.random); // Level-ups ab Level 5: vielleicht eine neue Attacke
    const rr = r.sieg ? 0 : CL.grantRerolls(r, CL.rerollSets(setsOf(s).map(x => x.id), setsCache[s.lang])); // je Zehnerstufe 1 pro Set der Session ab 50 Karten
    s.clBest = Math.max(s.clBest || 0, r.best);
    clMsg = { cls: 'win', html: '<b>Sieg! Stufe ' + stage + ' geschafft.</b>' + tUp + (ge ? '<br>' + esc(ge.name) + ': „Endlich Ruhe.“ ' + (geB ? 'Eins seiner Pokémon folgt dir.' : 'Seine Pokémon hast du alle schon.') : '') + (gym ? '<br>' + esc(gym.name) + ': „' + esc(gym.win) + '“<br>' + (r.sieg ? '🏆 Du hast den Champion besiegt. <b>Run geschafft!</b>' + (CL.trainerOf(r) ? ' ' + esc(CL.trainerOf(r).n) + ' hat jetzt <b>Expertenlevel ' + clExpert(r.trainer) + '</b>.' : '') : clLigaTxt(wr.liga, gym, gymT, r)) + ' Deine ' + mine.length + ' Kämpfer steigen ein Level.' : '') +
      (r.mode === 'nuzlocke' && names.length ? '<br>💀 Für immer verloren: ' + esc(names.join(', ')) : '') +
      Object.entries(ups).map(([id, n]) => '<br>▲ ' + esc(clPoolMap(s)[id]?.name || '') + ' steigt durch K.o.s ' + (n > 1 ? n + ' Level' : 'ein Level') + ' auf (Lv ' + ([...r.team, ...(r.bank || [])].find(m => m.id === id)?.level || '') + ').').join('') +
      (wr.grow && PM[wr.grow.id] ? '<br>▲ ' + esc(PM[wr.grow.id].name) + ' wächst auf Level ' + wr.grow.level + '.' : '') + ep +
      (rr ? '<br>🎲 +' + rr + '× Neu ziehen für die Kartenwahl (jetzt ' + r.rerolls + ').' : '') +
      (arNew ? '<br>' + arNew.em + ' Arenawechsel! Ab jetzt kämpfst du in: ' + esc(arNew.n) + '.' + (r.dig ? ' Der Weg führt durch den Untergrund.' : '') : '') + (r.arenaChoice && !r.sieg ? '<br>Arenawechsel! Am Wegekreuz wählst du gleich, wohin es geht.' : '') +
      (wr.careBack || []).map(b => '<br>🏡 ' + esc(PM[b.id]?.name || '') + ' ist aus der Pension zurück: +' + b.n + ' Level (jetzt Lv ' + b.level + ')' + (b.bank ? ', wartet im Pokéball.' : '.')).join('') +
      (wr.icogAus || []).map(w => '<br>Das Wort ' + w + ' der Icognito ist verblasst.').join('') + clZerrTxt(wr.zerr, PM) + (wr.boost ? '<br>🏆 Du bekommst ein Traineritem!' : '') };
    clMsg.html += fot.map(([k]) => '<br>🦴 Teil gefunden: ' + esc(CL.fossilTeile(r).find(f => f.k === k)?.karte.n || 'Fossil') + '.').join('');
    clLatiRuf(r, sm); clMsg.html += clFunde(r, sm, PM);
    clMsg.html += clJiRett(rett, clPoolMap(s)); clBanner(r.sieg ? 'Geschafft!' : 'Sieg', gym ? { gym: gym.badge, top: 'Top 4: ' + wr.liga.n + ' von 4 besiegt', champ: 'Champion ' + gym.name + ' besiegt' }[wr.liga.k] : ge ? ge.name + ' besiegt' : 'Stufe ' + stage + ' geschafft', 'win');
  } else {
    const arOld = r.arena, lv0 = CL.levelsOf(r), PM = clPoolMap(s), out = CL.afterLoss(r, Math.random), ep = clShare(r, stage, PM), arNew = r.arena !== arOld && Battle.ARENAS[r.arena], cross = !!r.arenaChoice && out !== 'over';
    if (ep) CL.rollLearn(r, lv0, PM, Math.random);
    clMsg = { cls: 'lose', html: '<b>Niederlage auf Stufe ' + stage + '.</b>' + tUp + (ge ? '<br>' + esc(ge.name) + ': „Bleib bei uns …“' : '') + (gym ? '<br>' + esc(gym.emoji) + ' ' + esc(gym.name) + ': „' + esc(gym.lose) + '“' : '') +
      (arNew && out !== 'over' ? '<br>' + arNew.em + ' Arenawechsel! Nächster Kampf in: ' + esc(arNew.n) + '.' : '') + (cross ? '<br>Arenawechsel! Am Wegekreuz wählst du die nächste Arena.' : '') + (out === 'over' ? '<br>Der Run ist vorbei.' : '<br>Zurück auf Stufe ' + r.stage + '. Noch ' + (CL.maxLosses(r) - r.losses) + (CL.maxLosses(r) - r.losses === 1 ? ' Niederlage' : ' Niederlagen') + ' bis zum Ende.') + ep };
    clLatiRuf(r, sm); clBanner('Niederlage', out === 'over' ? 'Der Run ist vorbei' : 'Zurück auf Stufe ' + r.stage, 'lose');
  }
  if (r.phase === 'over') { r.ende = Date.now(); if (!r.sieg) r.tod = { st: stage, g: geg, ...(ge?.eins ? { u: ge.id } : {}) }; } // u: verloren gegen Platz 1, bleibt für immer unter diesem Run
  halleMerken(s); save(); halleStill(s); clGtsSchau(s);
  clRender();
}
$('clPop').onclick = e => { // Auswahl, Events und Kampfstart im Pop-up
  clEliteOff();
  const s = cur, r = s?.cardlocke, b = e.target.closest('button');
  if (clPackT && Date.now() - clPackT < clPackMs && $('clPop').querySelector('.pk') && !b?.dataset.now && (!b || b.dataset.pick != null)) { clPackT = 0; return clRender(); } // Tippen überspringt das Öffnen des Boosters
  if (!b || !s) return;
  const P = clPoolMap(s), d = b.dataset, lv0 = r ? CL.levelsOf(r) : null;
  clRel = clMvAsk = clSucht = null; clMsg = null; // jede Aktion ersetzt die alte Meldung
  if (b.id === 'clMvBack') return clRender();
  const weg = ['tmrepl', 'repl', 'slotrepl', 'lrn'].find(k => d[k] === '0' || d[k] === '1');
  if (weg && !d.now) { clMvAsk = { a: weg, i: +d[weg] }; return clRender(); } // Attacke geht verloren: erst vergleichen; die KI und „Attacke ersetzen“ tragen data-now
  if (d.exit) return clExit();
  if (b.id === 'clFusOk') { if (r) CL.fuseOk(r); save(); return clRender(); }
  if (d.lrn != null && r?.learnQ?.length) { // neue Attacke: lernen, ersetzen oder ablehnen
    const q = r.learnQ[0], nm = P[q.id]?.name || '', mn = clMvName(q.move), ok = CL.answerLearn(r, d.lrn === 'add' ? null : +d.lrn, P);
    clMsg = ok ? { cls: 'win', html: '📜 ' + esc(nm) + ' lernt ' + esc(mn) + '!' } : { html: esc(nm) + ' lernt ' + esc(mn) + ' nicht.' };
    save(); return clRender();
  }
  if (d.mode) { clNew = { mode: d.mode, tr: null }; return clRender(); } // weiter zur Trainerwahl
  if (clNew && (d.nm || b.id === 'clNmGo')) {
    const n = nameRein(d.nm || $('clNm').value); if (!n) { $('clNmErr').textContent = 'Bitte gib einen Namen ein.'; $('clNm').focus(); return; }
    document.activeElement?.blur?.(); clNew.name = n; nameMerken(n); return clRender();
  }
  if (clNew && b.id === 'clNmBack') { clNew = null; return clRender(); }
  if (clNew && b.id === 'clTrBack') { if (clNew.name) clNew.name = ''; else clNew = null; return clRender(); }
  if (clNew && d.tr) { const y = $('clPop').querySelector('.trGrid')?.scrollTop || 0; clNew.tr = clNew.tr === d.tr ? null : d.tr; clRender(); const sc = $('clPop').querySelector('.trGrid'); if (sc) sc.scrollTop = y; return; }
  if (clNew && b.id === 'clTrGo') {
    const t = CL.TRAINERS[clNew.tr]; // kein Trainer gewählt: normaler Start
    s.cardlocke = CL.newRun(clNew.mode, clNew.tr); s.cardlocke.ankunft = { n: 1, lv: [] }; // Willkommen in Kanto
    if (clNew.name) s.cardlocke.name = clNew.name; clNew = null; clTrackInit = false; clRanked = clRank(s);
    clLog('Neuer Run · ' + clModeName(s.cardlocke) + (t ? ' · Trainer: ' + t.n : ' · ohne Trainer') + '.', 'gain'); if (t?.fixed) clLog(t.fixed.card.name + ' ist in deinem Team.', 'gain');
    save(); return clRender();
  }
  if (!r) return;
  if (b.id === 'clGo') return clStartFight();
  if (b.id === 'clHainR') return clHainR(r);
  if (b.id === 'clHainWeg') return clHainGo(r);
  if (b.id === 'clSafGo') return clSafariLos(r);
  if (d.saf != null) { CL.safariWahl(r, +d.saf); save(); return clRender(); }
  if (d.trick != null) return clTrickTuer(cur, r, +d.trick);
  if (b.id === 'clTrickWeg') { CL.trickWeg(r); save(); return clRender(); }
  if (b.id === 'clKamGo') return r.beg?.art === 'kammer' ? clKamGo(r) : undefined;
  if (b.id === 'clKamWeg') { CL.kammerWeg(r); save(); return clRender(); }
  if (b.id === 'clWegNass') return clWegNass(cur, r);
  if (b.id === 'clWegGo') { CL.wegLos(r); save(); return clRender(); }
  if (b.id === 'clTeamBtn') { clSheet = null; clSheetToggle('duel', null); return; }
  if (d.skt) { if (Date.now() < clSlotBis) return; r.skill.z = JSON.stringify([CL.skillOf(r).f, CL.skillN(r)]); return clSkt(d.skt); }
  if (d.gympick != null) { CL.toggleGymPick(r, d.gympick); save(); return clRender(); }
  if (b.id === 'clTake') { const nm = (r.offer || []).map(o => P[o.id]?.name).filter(Boolean); if (CL.takeStart(r)) clMsg = { html: esc(nm.join(', ')) + ' sind jetzt in deinem Team.' }; }
  else if (d.pick != null && !d.now && (r.start?.all || !e.target.closest('.clCard > img, .clCard > .shineWrap, .clCard > .aniWrap'))) { clSheet = null; clSheetToggle('offer', +d.pick); return; } // Text unter dem Bild: Werte ansehen. Bild: nehmen
  else if (b.id === 'clLegInfo') { clSheet = null; clSheetToggle('offer', 0); return; }
  else if (d.pick != null && r.event?.leg) { // legendäres Pokémon mitnehmen
    const o = r.event.leg, res = CL.takeLegend(r); clSheet = null;
    if (res === 'needRelease') clPick = 0; else { clMsg = { cls: 'win', html: '✨ ' + esc(P[o.id].name) + ' ist jetzt in deinem Team.' + clAniNote(o) }; if (o.ani) clBanner('Animatic', P[o.id].name + ' lebt!', 'ani'); }
  }
  else if (d.pick != null) {
    const o = r.offer[+d.pick], vor = CL.previewPick(r, o, P), res = CL.applyPick(r, o, null, false, null, P); if ((vor.tausch || vor.evo) && lv0) lv0.set(o.id, lv0.get(vor.alt));
    if (o.ani && !['needRelease', 'evolve'].includes(res)) clBanner('Animatic', (P[o.id]?.name || '') + ' lebt!', 'ani');
    if (res === 'needRelease') clPick = +d.pick;
    else if (res === 'upgrade') {
      const nm = P[o.id].name; if (!o.ani) clBanner('Upgrade', nm + ' ist jetzt seltener!', 'upg'); clLog('Upgrade: ' + nm + ' ist jetzt eine seltenere Karte.', 'gain');
      clMsg = { cls: 'win', html: '✨ <b>Upgrade!</b> ' + esc(nm) + ' hat jetzt einen besseren Rahmen und mehr Bonus. Level ' + vor.m.level + ' bleibt.' + clAniNote(o) };
    } else if (res === 'evolve') {
      const von = P[vor.alt].name, nm = P[o.id].name; const lebt = o.ani ? () => clBanner('Animatic', nm + ' lebt!', 'ani') : null;
      if (!clEvoIntro(P[vor.alt], P[o.id], vor.m, vor.evo, $('clPop').querySelector('[data-pick="' + d.pick + '"] img'), lebt)) (lebt || (() => clBanner('Entwicklung', von + ' wird zu ' + nm + '!', 'evo')))(); clLog(von + ' entwickelt sich zu ' + nm + '.', 'gain');
      clMsg = { cls: 'win', html: '✨ ' + esc(von) + ' entwickelt sich zu ' + esc(nm) + (r.trainer === 'heiko' ? ' und steigt auf Level ' + vor.m.level : '') + '!' + (vor.m.rv ? '<br>Rahmen und Bonus der alten Karte bleiben.' : '') + clAniNote(o) };
    } else if (res === 'levelup') {
      const ex = [o.shiny ? 'schillert jetzt ✨' : '', o.ani ? 'ist jetzt ' + clAniTxt('sm') : ''].filter(Boolean);
      clMsg = { html: ClArt.statIcon('lvl', 'msgIco') + ' ' + esc(P[vor.m.id].name) + ' steigt ' + (vor.stufe ? 'durch ' + esc(P[o.id].name) + ' ' : '') + 'auf Level ' + vor.m.level + (ex.length ? (ex.length > 1 ? ', ' + ex[0] + ' und ' + ex[1] : ' und ' + ex[0]) : '') + '.' + clAniNote(o) };
    } else clMsg = { html: (res === 'bank' ? ClArt.ball('msgIco') + ' ' + esc(P[o.id].name) + ' liegt jetzt im Pokéball.' : esc(P[o.id].name) + ' ist jetzt in deinem Team.') + (r.trainer === 'giovanni' && r.team.length === 1 && !r.wins && CL.ITEMS[r.team[0].item || r.team[0].berry] ? '<br>' + ClArt.itemIcon(r.team[0].item || r.team[0].berry, 'msgIco') + ' Es trägt: ' + esc(CL.ITEMS[r.team[0].item || r.team[0].berry].n) + '.' : '') + clNeuBeere(r, P, o.id) + clAniNote(o) };
  } else if ((d.relbank != null || d.rel != null && (r.bank || []).length >= CL.maxBank(r)) && clPick != null && !d.now) { clRel = d.rel != null ? { j: +d.rel } : { bank: true, j: +d.relbank }; return clRender(); } // nur, wenn das alte Pokémon ganz verschwindet (nicht, wenn es in den Pokéball kommt); die KI und „Ja, ersetzen“ tragen data-now
  else if (b.id === 'clRelBack') return clRender();
  else if (d.rel != null && clPick != null) {
    const o = r.offer[clPick], old = P[r.team[+d.rel].id]?.name || '';
    const res = CL.applyPick(r, o, +d.rel); clPick = null; if (o.ani) clBanner('Animatic', (P[o.id]?.name || '') + ' lebt!', 'ani');
    clMsg = { html: (res === 'replacedToBank' ? ClArt.ball('msgIco') + ' ' + esc(old) + ' kommt in den Pokéball, ' + esc(P[o.id].name) + ' ins Team.' : esc(old) + ' geht, ' + esc(P[o.id].name) + ' kommt ins Team.') + clAniNote(o) };
  } else if (d.relbank != null && clPick != null) {
    const o = r.offer[clPick], old = P[(r.bank || [])[+d.relbank]?.id]?.name || '';
    CL.applyPick(r, o, null, false, +d.relbank); clPick = null; if (o.ani) clBanner('Animatic', (P[o.id]?.name || '') + ' lebt!', 'ani'); clMsg = { html: esc(old) + ' geht, ' + esc(P[o.id].name) + ' kommt in den Pokéball.' + clAniNote(o) };
  } else if (b.id === 'clToBank' && clPick != null) {
    const o = r.offer[clPick]; CL.applyPick(r, o, null, true); clPick = null; if (o.ani) clBanner('Animatic', (P[o.id]?.name || '') + ' lebt!', 'ani'); clMsg = { html: esc(P[o.id].name) + ' liegt jetzt auf der Bank.' + clAniNote(o) };
  } else if (b.id === 'clCancel') { clPick = null; clLearn = null; CL.backLegend(r); }
  else if (b.id === 'clBoosterOpen') { if (!CL.openBooster(r, clRanked, Math.random, new Set(s.scans.map(x => x.cardId).filter(Boolean)))) { CL.endEvent(r); clMsg = { html: 'Das Booster ist leer.' }; } }
  else if (b.id === 'clSkip' && r.only) { CL.skipPick(r); clMsg = { html: 'Du lässt die Karten liegen.' }; }
  else if (b.id === 'clSkip') { const n = CL.trainXp(r), up = CL.skipPick(r, CL.xpUpOf(r, P)); clMsg = { cls: 'win', html: '💪 Training: +' + n + ' Erfahrung für alle.' + (up.length ? '<br>' + ClArt.statIcon('lvl', 'msgIco') + ' ' + up.map(m => esc(P[m.id]?.name || '') + ' Level ' + m.level).join(', ') : '') }; }
  else if (r.event?.type === 'wheel' && (!r.event.spin || r.event.spin.res === 'x2') && (d.wheel != null || d.dreh || b.id === 'clRadCard')) { // Glücksrad: Karte wählen, dann drehen
    if (d.dreh) clRadStart(s, r); else { r.event.card = d.wheel != null ? CL.at(r, +d.wheel)?.id || null : null; Rad.los(); }
  } else if (b.id === 'clSlotInfo') { clSheet = null; clSheetToggle('slot', 0); return; }
  else if (r.event?.type === 'slot' && (b.id === 'clSucht' || b.id === 'clSuchtNo' || d.sucht != null || d.suchtgo != null)) { // Glücksspielsucht: Pokémon für Spins
    if (Date.now() < clSlotBis) return;
    if (d.suchtgo != null) CL.slotSucht(r, +d.suchtgo, P);
    else if (b.id !== 'clSuchtNo') { clSucht = { e: r.event, id: d.sucht != null ? CL.at(r, +d.sucht)?.id || null : null }; return clRender(); }
  } else if (r.event?.type === 'slot' && (d.lever || d.slot != null || d.slotrepl != null || d.swap != null || b.id === 'clSlotPack' || b.id === 'clSlotCard')) { // Glücksautomat
    if (Date.now() < clSlotBis) return;
    if (d.lever) { if (!CL.spinSlot(r, clRanked, P, Math.random, clSetIds(s))) return; }
    else if (b.id === 'clSlotPack') { if (!CL.slotPack(r, clRanked, Math.random, new Set(s.scans.map(x => x.cardId).filter(Boolean)))) return; }
    else if (d.slot != null) CL.slotCard(r, +d.slot);
    else if (d.swap != null) CL.slotSwap(r, d.swap === '1');
    else if (d.slotrepl != null) CL.slotLearn(r, +d.slotrepl, P);
    else r.event.wahl = true;
  } else if (d.item && r.event?.type === 'shop') {
    if (CL.ITEMS[d.item]?.life) { CL.buyItem(r, d.item); clMsg = { cls: 'win', html: '❤️ Herz gekauft! Du hast jetzt ein Leben mehr.' }; CL.endEvent(r); }
    else r.event.pick = d.item;
  } else if (b.id === 'clItemBack' && r.event) { r.event.pick = null; delete r.event.swap; }
  else if (d.swap === '0' && r.event) { if (r.event.spin) { clMsg = { html: esc(r.event.spin.name || '') + ' behält ' + esc(CL.ITEMS[r.event.spin.ask]?.n || 'das Item') + '.' }; CL.endEvent(r); } else delete r.event.swap; } // Behalten: am Glücksrad weiter, sonst neu wählen
  else if (d.swap && r.event?.spin?.ask) { // Glücksrad: gewonnenes Item gegen das alte tauschen
    const sp = r.event.spin, m = [...r.team, ...(r.bank || [])].find(x => x.id === sp.id);
    if (m) { CL.putItem(m, sp.item, r); clMsg = { html: clTauschTxt(P, m, sp.item, sp.ask) }; } CL.endEvent(r);
  }
  else if (r.event?.pick && (d.buy != null || d.swap && r.event.swap != null)) {
    const j = d.swap ? r.event.swap : +d.buy, m = CL.at(r, j), k = r.event.pick, prev = CL.heldFor(r, j, k);
    if (prev && !d.swap) r.event.swap = j; // Platz belegt: erst fragen
    else if (CL.buyItem(r, k, j)) { clMsg = { html: clTauschTxt(P, m, k, prev) }; CL.endEvent(r); }
  }
  else if (d.bsel != null && r.event?.berries) { r.event.sel = +d.bsel; delete r.event.swap; }
  else if (r.event?.berries && (d.beer != null || d.swap && r.event.swap != null)) {
    const j = d.swap ? r.event.swap : +d.beer, k = r.event.berries[r.event.sel], m = CL.at(r, j), prev = CL.heldFor(r, j, k);
    if (prev && !d.swap) r.event.swap = j; // Beerenplatz belegt: erst fragen
    else if (CL.giveBerry(r, r.event.sel, j)) { delete r.event.swap; clMsg = { html: clTauschTxt(P, m, k, prev) }; if (CL.berriesDone(r)) CL.endEvent(r); }
  }
  else if (d.boost != null && r.phase === 'boost' && r.boost) {
    const bo = r.boost.offer[+d.boost], ms = d.now ? 0 : EvFx.take(+d.boost);
    if (clTiT) return;
    if (ms) { b.closest('.evx').classList.add('took'); clTiT = setTimeout(() => { clTiT = 0; const q = $('clPop').querySelector('[data-boost="' + d.boost + '"]'); if (q && r.phase === 'boost' && cur?.cardlocke === r) { q.dataset.now = '1'; q.click(); } }, ms); return; } // die gewählte Hälfte füllt erst den Bildschirm
    if (bo && CL.chooseBoost(r, +d.boost) && !r.boost?.candy && !r.boost?.tm) clMsg = { cls: 'win', html: clBoostIcon(bo, 'msgIco') + ' <b>' + esc(clBoostName(bo)) + '</b>: ' + esc(clBoostDesc(bo)) };
  } else if (d.candy != null && r.boost?.candy) {
    const m = CL.at(r, +d.candy); if (m && CL.useCandy(r, +d.candy)) clMsg = { html: clBoostIcon({ k: 'candy' }, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' steigt auf Level ' + m.level + '.' };
  } else if (d.tmlearn != null && r.boost?.tm) {
    const j = +d.tmlearn, mv = r.boost.tm;
    if (CL.useTm(r, j, null, P)) clMsg = { html: clBoostIcon({ k: 'tm', move: mv }, 'msgIco') + ' ' + esc(P[CL.at(r, j).id]?.name || '') + ' lernt ' + esc(clMvName(mv)) + '.' }; else if (CL.canLearn(r, j, P, mv)) clTmRepl = j;
  } else if (d.tmrepl != null && clTmRepl != null && r.boost?.tm) {
    const j = clTmRepl, mv = r.boost.tm; if (CL.useTm(r, j, +d.tmrepl, P)) clMsg = { html: clBoostIcon({ k: 'tm', move: mv }, 'msgIco') + ' ' + esc(P[CL.at(r, j).id]?.name || '') + ' lernt ' + esc(clMvName(mv)) + '.' }; clTmRepl = null;
  } else if (b.id === 'clTmNo') CL.skipTm(r);
  else if (b.id === 'clTmBack') clTmRepl = null;
  else if (d.arena && r.arenaChoice) { if (CL.chooseArena(r, d.arena)) { const u = d.arena === 'dig', a = Battle.ARENAS[u ? r.arena : d.arena]; clMsg = u ? { html: '⛏️ Ab in den Untergrund. Danach: <b>' + esc(a.n) + '</b>.' } : { html: a.em + ' Auf zur Arena: <b>' + esc(a.n) + '</b>.' }; } }
  else if (d.auf != null && r.auf?.wahl) { delete r.auf.alt; const a = Auftrag.nimm(r, +d.auf); if (a) clMsg = { html: '📜 Auftrag „' + esc(clAufN(a)) + '“: ' + clAufT(a) }; }
  else if (d.aufb != null && r.auf?.lohn) { const m = CL.at(r, +d.aufb); if (m && CL.aufCandy(r, +d.aufb)) clMsg = { html: clBoostIcon({ k: 'candy' }, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' steigt auf Level ' + m.level + '.' }; }
  else if (d.aufp != null && r.auf?.lohn?.plan) { const m = CL.at(r, +d.aufp), alt = m?.level; if (m && CL.aufPlan(r, +d.aufp)) clMsg = { html: clBoostIcon({ k: 'plan' }, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' steigt von Level ' + alt + ' auf Level ' + m.level + '.' }; }
  else if (b.id === 'clReise') return void clReise(s, r);
  else if (b.id === 'clAnkunft') CL.ankommen(r);
  else if (b.id === 'clAufOk') CL.aufLohnOk(r);
  else if (b.id === 'clAufNeu') { if (r.auf) delete r.auf.alt; }
  else if (b.id === 'clJiGo') return clJiGo(s, r, r.event);
  else if (d.jii) CL.jiItem(r, d.jii);
  else if (d.jie) CL.jiEnergie(r, +d.jie, Math.random, P);
  else if (b.id === 'clApJa') { if (!CL.apriNimm(r)) return; clLog('Neuer Auftrag vom Aprikoko-Hersteller: Beerentasche.'); CL.endEvent(r); }
  else if (b.id === 'clTaOk') delete r.taNeu;
  else if (d.inauf) { const k = CL.apriItem(r); if (!k) return; clMsg = { html: '📜 ' + esc(CL.ITEMS[k].n) + ' kommt in den Auftrag.' }; CL.endEvent(r); }
  else if (d.intasche) { const k = CL.tascheNimm(r); if (!k) return; clMsg = { html: clBoostIcon({ k: 'tasche' }, 'msgIco') + ' ' + esc(CL.ITEMS[k].n) + ' kommt in die Beerentasche.' }; if (!r.event.berries || CL.berriesDone(r)) CL.endEvent(r); }
  else if (b.id === 'clAlGo') CL.alphStart(r, Math.random);
  else if (b.id === 'clTzGo') CL.tanzStart(r, Math.random);
  else if (b.id === 'clAnGo') CL.angelStart(r, Math.random);
  else if (d.angel != null && r.event?.w) return clAnWurf(s, r, +d.angel);
  else if (d.alph != null && r.event?.b) return clAlZug(s, r, +d.alph);
  else if (d.alwort) { if (CL.alphWort(r, d.alwort)) clLog('Die Icognito schenken dir das Wort ' + d.alwort + ': ' + Alph.WORT[d.alwort].d + ', ' + Alph.lang(r.event) + '.', 'gain'); }
  else if (d.fo != null || b.id === 'clFoGo') { if (d.fo != null && !CL.fossilStart(r, +d.fo, Math.random)) return; save(); return clFoStart(s, r); }
  else if (b.id === 'clDigGo' && r.event?.type === 'dig') CL.digStart(r, Math.random, P, clRanked);
  else if (d.smst && r.event?.wer === 'gran') { if (!CL.schmiedeStein(r, d.smst, Math.random)) return; delete r.event.seen; clSmZu = performance.now() + 500; }
  else if (d.sm) { if (!e?.detail) clSmHau(s, r, performance.now()); return; } // Finger und Maus zählen schon beim Aufsetzen (pointerdown), hier nur Tastatur und KI
  else if (d.smgib != null && r.event?.wer === 'zob') return clSmGib(s, r, +d.smgib);
  else if (d.dig != null && r.event?.T) return clDigHit(s, r, +d.dig);
  else if (d.digw && r.event?.T) { if (CL.digTool(r, d.digw)) { save(); $('clPop').querySelector('.evBody').innerHTML = clDigInfo(r.event); clPopHtml = '<div class="ev">' + clEventHtml(s, r, P) + '</div>'; } return; }
  else if (d.digb != null && r.event?.ende) { const m = CL.at(r, +d.digb); if (m && CL.digCandy(r, +d.digb)) clMsg = { html: clBoostIcon({ k: 'candy' }, 'msgIco') + ' ' + esc(P[m.id]?.name || '') + ' steigt auf Level ' + m.level + '.' }; }
  else if (b.id === 'clPlant' && r.event?.type === 'plant') {
    if (clPlT || !CL.plantOn(r, Math.random, P)) return; const ms = clPlantStart(r.event);
    if (ms) { save(); clPlT = setTimeout(() => { clPlT = 0; $('evBg').classList.remove('plBlitz', 'plZwei'); if (clOn()) clRender(); }, ms); return; }
  }
  else if (r.event?.ei && (b.id === 'clEiGo' || d.eiweg != null)) {
    const bk = r.bank || [], i = d.eiweg != null ? -1 - +d.eiweg : bk.findIndex(m => m.id === r.event.weg), m = bk[i], frei = r.team.length < CL.MAX_TEAM, n = m ? esc(P[m.id]?.name || '') : '';
    if (d.eiweg != null && !frei) r.event.weg = m?.id; // geht für immer: erst nachfragen
    else if (CL.takeEgg(r, Math.random, i)) clMsg = { cls: 'win', html: '🥚 Das Ei liegt jetzt im Pokéball.' + (n ? '<br>' + n + (frei ? ' kommt ins Team.' : ' geht.') : '') };
  }
  else if (b.id === 'clEiBack' && r.event?.ei) delete r.event.weg;
  else if (b.id === 'clEiAuf' && r.event?.type === 'egg') r.event.auf = true;
  else if (d.evpick != null && r.event?.type === 'choice') CL.chooseEvent(r, +d.evpick);
  else if (b.id === 'clReroll') { clPackNo = true; CL.reroll(r, clRanked, Math.random, new Set(s.scans.map(x => x.cardId).filter(Boolean))); }
  else if (r.event?.type === 'gts' && (d.gts || /^clGts/.test(b.id))) {
    const e = r.event; if (d.gts) e.wen = d.gts; else if (b.id === 'clGtsZ') delete e.wen; else if (b.id === 'clGtsNeu') delete e.aus; else if (b.id === 'clGtsWeg') r.event = CL.rollEvent(r, Math.random);
    else { const alt = CL.at(r, CL.idxOf(r, e.wen)), k = alt && e.an?.[e.wen]?.an && halleKarte(s, alt), m = CL.gtsTausch(r, e.wen); if (m) { if (k) { e.da.n = P[alt.id]?.name || ''; clGtsFrag(s, r, k, e.da.an, m.id); } clLog('🌍 ' + (P[alt.id]?.name || '') + ' gegen ' + (P[m.id]?.name || '') + ' von ' + e.da.von + ' getauscht.', 'gain'); clMsg = null; halleMerken(s); save(); clRender(); clGtsIntro(P[alt.id], alt, P[m.id], m, e); return; } }
  }
  else if (b.id === 'clYes' && r.event?.offer) { CL.acceptTrade(r, r.event.offer); clMsg = { html: 'Getauscht! ' + esc(P[r.event.offer.get]?.name || '') + ' ist jetzt in deinem Team.' + clNeuBeere(r, P, r.event.offer.get) }; CL.endEvent(r); }
  else if (d.care != null && r.event?.type === 'daycare' && !r.event.gone) { const m = CL.toCare(r, +d.care, Math.random); if (m) r.event.gone = m.id; }
  else if (b.id === 'clRocketGo' && r.event?.type === 'rocket') { if (CL.fightRocket(r)) { clMsg = { html: '🚀 Team Rocket wartet im Ring. Wähle deine Kämpfer!' }; } }
  else if (b.id === 'clRocketGive' && r.event?.type === 'rocket') { const t = clLootTxt(r, P, r.event.loot); CL.giveRocket(r); clMsg = { cls: 'lose', html: '🚀 Team Rocket schnappt sich ' + esc(t) + ' und düst davon.' }; }
  else if (b.id === 'clGymNo' && CL.gymFrei(r)) { const n = CL.gymOf(r.gym).name; CL.skipGym(r); clMsg = { html: esc(n) + (/&/.test(n) ? ' warten' : ' wartet') + ' auf ein anderes Mal.' }; }
  else if (b.id === 'clRivalGo' && r.event?.type === 'rival') { const t = CL.rivalOf(r.event.tr); if (CL.acceptRival(r)) clMsg = { html: '⚔️ ' + esc(t.n) + ' wartet im Ring. Wähle deine Kämpfer!' + (r.rival.zerr ? '<br>🌀 Giratina zerrt ' + esc(P[r.rival.zerr]?.name || '') + ' in die Zerrwelt!' : '') }; }
  else if (b.id === 'clNext' && !KI.an && r.event?.type === 'slot' && CL.suchtOk(r)) { if (Date.now() < clSlotBis) return; r.event.auf = true; clSuchtAb = 0; } // erst das Angebot „Glücksspielsucht“
  else if (b.id === 'clNo' || b.id === 'clNext') { if (b.id === 'clNo' && r.event?.anf) clMsg = { html: 'Du behältst ' + esc(P[r.event.wen]?.name || 'dein Pokémon') + '.' }; if (r.event?.found === 'erbe') clMsg = { html: esc(CL.ITEMS[r.event.pick]?.n || 'Das Item') + ' ist weg.' }; CL.endEvent(r); clLearn = null; }
  else if (d.learn != null && r.event?.move) {
    const j = +d.learn;
    if (!CL.canLearn(r, j, clPoolMap(s), r.event.move)) { /* Mew lernt nichts, andere kennen die Attacke schon */ }
    else if (CL.learn(r, j, r.event.move, null, clPoolMap(s))) { clMsg = { html: esc(P[CL.at(r, j).id]?.name || '') + ' lernt ' + esc(clMvName(r.event.move)) + '.' }; CL.endEvent(r); } else clLearn = j;
  } else if (d.repl != null && clLearn != null && r.event?.move) {
    CL.learn(r, clLearn, r.event.move, +d.repl, clPoolMap(s)); clMsg = { html: esc(P[CL.at(r, clLearn).id]?.name || '') + ' lernt ' + esc(clMvName(r.event.move)) + '.' }; clLearn = null; CL.endEvent(r);
  } else if (d.wonder != null && r.event?.type === 'wonder' && !r.event.result) {
    const nw = CL.wonder(r, +d.wonder, clRanked, Math.random); r.event.result = nw ? { ...nw } : null; if (!nw) CL.endEvent(r);
  }
  if (r && lv0) CL.rollLearn(r, lv0, clPoolMap(s), Math.random); // Level-ups (Kartenwahl, Bonbons, Glücksrad): vielleicht eine neue Attacke
  save(); clRender();
};
// Pokéball-Karte gegen Team-Karte j tauschen
function clSwapDo(j) {
  const s = cur, r = s.cardlocke, P = clPoolMap(s), out = P[r.team[j]?.id]?.name || '', inn = P[(r.bank || [])[clBankSwap]?.id]?.name || '';
  CL.fromBank(r, clBankSwap, j); clBankSwap = null; clMsg = { html: inn + ' kommt ins Team, ' + out + ' ruht im Pokéball.' }; save(); return clRender();
}
// Info-Fenster: Attacken-Infos, Pokéball, Steine, Menü
$('clSheet').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const s = cur, r = s?.cardlocke, d = b.dataset;
  if (d.shx) return clSheetClose();
  if (d.offer != null) { clSheet = { k: 'offer', j: +d.offer }; return clSheetDraw(); }
  if (d.duside != null) { clSheet = { k: 'duel', own: d.duside === '1', j: d.duside === '1' ? 0 : null }; return clSheetDraw(); }
  if (d.duel != null) { clSheet = { k: 'duel', own: !!clSheet?.own, j: +d.duel }; return clSheetDraw(); }
  if (d.duelpick != null && r && !clFightOn) { CL.toggleGymPick(r, d.duelpick); save(); clRender(); return clSheetDraw(); }
  if (d.take != null) { const t = $('clPop').querySelector('[data-pick="' + d.take + '"]'); clSheetClose(); if (t) { t.dataset.now = '1'; t.click(); } return; }
  if (d.mvi) { clMvOpen = clMvOpen === d.mvi ? null : d.mvi; return clSheetDraw(); } // Attacken-Effekte zeigen
  if (d.bankinfo != null) { clSheet = { k: 'bcard', j: +d.bankinfo }; clMvOpen = null; clSheetDraw(); return clBar(); } // Pokéball-Karte: alle Infos
  if (d.bar === 'bank') { clSheet = { k: 'bank' }; clMvOpen = null; clSheetDraw(); return clBar(); }
  if (d.fs) { clFs(!clFsEl()); return; }
  if (d.log) return clSheetToggle('log');
  if (d.resi) return clSheetToggle('resi');
  if (d.tasche) { clSheet = { k: d.tasche === '1' ? 'beeren' : 'bag' }; return clSheetDraw(); } // Beerentasche im Beutel
  if (d.exit) { if (clFightOn && !confirm('Den Kampf abbrechen? Alle deine Pokémon verlieren 1 Level' + (r?.mode === 'nuzlocke' ? ', und wer schon besiegt ist, bleibt tot.' : '.') + ' Danach kommt derselbe Kampf noch einmal.')) return; return clExit(); }
  if (b.id === 'clReset' && r && !clFightOn) { // Run löschen (Rekord bleibt)
    if (!confirm('Den laufenden Cardlocke-Run wirklich löschen? Team, Stufe und Beutel sind danach weg. Dein Rekord und deine freigeschalteten Trainer bleiben.')) return;
    halleMerken(s, true); s.cardlocke = undefined; clLogMem = []; clMsg = { html: 'Fortschritt gelöscht.' }; clPick = null; clLearn = null; clSheet = null; clBankSwap = clRel = clMvAsk = null; clNew = null; clTrackInit = false; save(); return clRender();
  }
  if (!r || clFightOn) return;
  if (d.hand != null) { const [k, v] = d.hand.split(':'); r.hand = { ...r.hand, [k]: v ? 1 : 0 }; save(); clSheetDraw(); return; } // Trank, Hyperheiler: automatisch oder von Hand
  if (d.taw != null) { if (d.taw === '') delete clSheet.ta; else clSheet.ta = +d.taw; clSheetDraw(); $('clSheet').querySelector('.scr').scrollTop = 0; return; } // Beere in der Tasche angetippt
  if (d.ward != null) { const [i, j] = d.ward.split(':'); if (!CL.setWard(r, +i, j === '' ? null : +j)) return; save(); clSheetDraw(); $('clSheet').querySelector('[data-ward="' + d.ward + '"]')?.focus({ preventScroll: true }); return; }
  if (d.stil != null) { const [i, k] = d.stil.split(':'); if (!CL.setStyle(r, +i, k)) return; save(); clParty(); clSheetDraw(); $('clSheet').querySelector('[data-stil="' + d.stil + '"]')?.focus({ preventScroll: true }); return; }
  const P = clPoolMap(s);
  if (d.give != null) { if (d.give) clSheet.give = d.give; else delete clSheet.give; clSheetDraw(); $('clSheet').querySelector('.scr').scrollTop = 0; return; } // Item angetippt: Wer bekommt es?
  if (d.raus != null) { if (d.raus) clSheet.raus = CL.at(r, clShIdx(r))?.id; else delete clSheet.raus; clSheetDraw(); $('clSheet').querySelector('.scr').scrollTop = 0; return; } // Entlassen angetippt: erst nachfragen
  clMsg = null;
  if (d.rausja) {
    const j = clShIdx(r), m = CL.at(r, j); if (!m || m.id !== clSheet?.raus || !clFreiOk(r, j) || !CL.release(r, j)) return clSheetDraw();
    clMsg = { html: esc(P[m.id]?.name || 'Das Pokémon') + ' wurde entlassen.' }; clBankSwap = clRel = null; clSheet = j < 0 && !r.event ? { k: 'bank' } : null; clMvOpen = null;
  }
  else if (d.giveto != null && clSheet?.give) {
    const slot = clSheet.give, a = CL.at(r, clShIdx(r)), b = CL.at(r, +d.giveto), k = a?.[slot], alt = CL.moveAlt(r, clShIdx(r), +d.giveto, slot); delete clSheet.give;
    if (CL.moveItem(r, clShIdx(r), +d.giveto, slot)) clMsg = { html: clTauschTxt(P, b, k) + (alt ? '<br>' + clTauschTxt(P, a, alt) : '') };
  }
  else if (d.tobank != null) { const nm = P[r.team[+d.tobank]?.id]?.name || ''; if (CL.toBank(r, +d.tobank)) { clMsg = { html: nm + ' ruht jetzt im Pokéball.' }; clSheet = { k: 'bank' }; } }
  else if (d.frombank != null) { const nm = P[(r.bank || [])[+d.frombank]?.id]?.name || ''; if (CL.fromBank(r, +d.frombank)) clMsg = { html: nm + ' kämpft wieder im Team.' }; else clBankSwap = +d.frombank; if (clSheet?.k === 'bcard') clSheet = { k: 'bank' }; }
  else if (d.swapcancel) clBankSwap = null;
  else if (d.slot) { const [a, z] = d.slot.split(':').map(Number); if (CL.swapSlots(r, a, z)) clSheet = { k: 'card', j: z }; }
  else if (d.tarein && clSheet?.k === 'beeren') { const [j, t] = d.tarein.split(':'); if (!CL.tascheRein(r, +j, t)) return; }
  else if (d.tagib != null && clSheet?.k === 'beeren') { if (!CL.tascheGib(r, clSheet.ta, +d.tagib)) return; delete clSheet.ta; }
  else if (d.stone) {
    const [t, j] = d.stone.split(':'), to = CL.stonePick(r, +j, P, Math.random); if (!to) return;
    const from = P[CL.at(r, +j)?.id]?.name || '';
    const alt = CL.at(r, +j).id;
    const lv0 = CL.levelsOf(r);
    if (CL.useStone(r, t, +j, to, P)) { lv0.set(to, lv0.get(alt)); CL.rollLearn(r, lv0, P, Math.random); /* Heiko: 3 Level mehr, vielleicht eine neue Attacke */ const m = CL.at(r, +j); clMsg = { cls: 'win', html: '✨ ' + esc(from) + ' entwickelt sich zu ' + esc(P[to].name) + (r.trainer === 'heiko' ? ' und steigt auf Level ' + m.level : '') + '!' + (m.rv ? '<br>Rahmen und Bonus der alten Karte bleiben.' : '') }; clSheet = +j < 0 ? { k: 'bcard', j: -1 - +j } : { k: 'card', j: +j }; }
  } else return;
  save(); clRender();
};
// Anzeigen: Porträt antippen = Karteninfos (oder Ziel beim Pokéball-Tausch), Leiste, Lineal, Schaden, Trainer
// Latias und Latios: schon beim Berühren, denn sie sind schnell. Der Klick danach soll nichts anderes öffnen
let clLatiT = 0;
$('clStage').addEventListener('pointerdown', e => { if (clFightOn && window.Lati && Lati.tippen(arena, e.clientX, e.clientY)) clLatiT = Date.now(); });
$('clx').addEventListener('click', e => {
  if (Date.now() - clLatiT < 600 && e.target.closest('#clStage')) return;
  if (e.target.closest('dfn[data-resi]')) return clSheetToggle('resi');
  if (e.composedPath().some(n => n.id === 'clPop' || n.id === 'clSheet')) return; // Pfad vom Klick-Zeitpunkt: Inhalt kann schon neu gezeichnet sein
  const kam = e.target.closest('[data-kam]'); if (kam) { const q = cur?.cardlocke; if (!clFightOn && q?.event?.type === 'kammer' && CL.kammerDruck(q, +kam.dataset.kam)) { save(); clRender(); } return; } // Versiegelte Kammer: Feld drücken
  const s = cur, r = s?.cardlocke, pj = e.target.closest('[data-pj]'), bar = e.target.closest('[data-bar]');
  if (pj) {
    const j = +pj.dataset.pj, fl = e.target.closest('[data-nutze]'); if (fl) { const f = clFightMap.get(j); if (clFightOn && f) arena?.sim.nutze(fl.dataset.nutze, f); return; }
    if (clBankSwap != null && r && !clFightOn) { if (r.team[j]) clSwapDo(j); return; } // Tausch mit dem Pokéball: ohne Rückfrage, keins geht verloren
    return clSheetToggle('card', j);
  }
  if (bar) {
    const k = bar.dataset.bar;
    if (k === 'speed') { btSpeed = btSpeed === 1 ? 1.5 : btSpeed === 1.5 ? 2 : 1; try { localStorage.setItem(KEY + '.speed', String(btSpeed)); } catch (er) { } if (arena && !arena.opts.idle) arena.speed = btSpeed; return clBar(); }
    if (k === 'heal') { clHeal = !clHeal; try { localStorage.setItem(KEY + '.heal', clHeal ? '1' : '0'); } catch (er) { } clBar(); clDmgDraw(); if (clSheet?.k === 'dmg') clSheetDraw(); return; }
    if (k === 'skt' && r) return clSkt();
    return clSheetToggle(k);
  }
  if (e.target.closest('#clEye')) return clEyeTap();
  if (e.target.closest('#clRegion')) return clSheetToggle('region');
  if (e.target.closest('#clCompass')) return clSheetToggle('menu');
  const dm = e.target.closest('[data-dm]'); if (dm) return clSheetToggle('dmg', dm.dataset.dm);
  if (e.target.closest('#clSt')) return clSheetToggle('stern');
  if (e.target.closest('#clAuf,#clAuf2,#clAuf3')) return clSheetToggle('auf');
  if (e.target.closest('#clFot')) return clSheetToggle('fot');
  if (e.target.closest('#clTrainer')) return clSheetToggle('trainer');
  if (!clFightOn && !clSheet && !$('clPop').hidden && r.event?.type === 'trick' && r.beg && arena?.sim.arenaId === 'trickhaus') { const i = clTrickBei(e.clientX, e.clientY); if (i >= 0) return clTrickTuer(cur, r, i); }
  const f = clFightOn && e.target.closest('#clStage') && arena?.pick(e.clientX, e.clientY); // Pokémon im Ring: Werte, Schwäche und Attacken
  if (f) {
    if (f.team !== 'p') return clSheetToggle('foe', f.id);
    const j = r.team.findIndex(m => m.id === f.cid), b = (r.bank || []).findIndex(m => m.id === f.cid); return j >= 0 ? clSheetToggle('card', j) : b >= 0 ? clSheetToggle('bcard', b) : undefined;
  }
  if (clSheet) clSheetClose(); // Tippen auf die Arena schließt das Info-Fenster
});

// KI-Knopf neben dem Stufen-Lineal: spielt diesen Run weiter, mit denselben Knöpfen wie der Mensch
KI.init({
  get da() { return clOn() && !!cur; }, get run() { return cur?.cardlocke || null; }, get P() { return clPoolMap(cur); }, get ranked() { return clRanked; },
  get sicht() { const r = cur?.cardlocke; if (r?.phase === 'fight' && !clFightOn && CL.duel(r)) clFoeTeam(r); // Team des Arenaleiters steht fest, wie beim Team-Knopf
    return { nass: r?.beg?.art === 'weg' && r.phase === 'event' && !!clWegWer(r), pick: clPick, learn: clLearn, tmRepl: clTmRepl, swap: clBankSwap, frage: !!clRel && clPick != null, vgl: !!clMvAsk, neu: clNew && !clNameFehlt() ? { ...clNew, zu: clLockedTr() } : null }; },
  get kampf() { return clFightOn; }, get tempo() { return btSpeed; }, get bereit() { return clReady() && !clGeistLaedt; }, get sheet() { return !!clSheet || SkilltreeUI.an && !clSktKi; },
  get packt() { return !!clPackT && Date.now() - clPackT < clPackMs || !$('clEl').hidden || !!clFoAb || Date.now() < Math.max(clSktBis, clDigBis); }, // Booster geht gerade auf oder ein Elite-Rivale tritt auf
  fenster(o) { if (!o) return clSheetClose(); clSheet = { ...o }; clMvOpen = null; clSheetDraw(); clParty(); clBar(); },
  skt(o) { if (!SkilltreeUI.an) { clSkt(o.t); clSktKi = true; } SkilltreeUI.waehle(o.t, o.i); },
  melde(t, w) { clLog(t, 'ki', w); save(); }
});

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
  sheet('actDlg', true); $('copyBox').style.display = 'block'; $('copyHint').textContent = hint; $('copyText').value = text;
  $('copyText').scrollIntoView({ block: 'nearest' });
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
  $('dlgText').textContent = text; sheet('dlg', true);
  $('dlgYes').onclick = () => { sheet('dlg', false); yes(); };
  $('dlgNo').onclick = () => sheet('dlg', false);
}
function forgetCur() {
  if (watching === cur && unwatch) { unwatch(); unwatch = null; watching = null; }
  halleMerken(cur, true); db.sessions = db.sessions.filter(s => s !== cur); save(); cur = homeSel = null; goHome();
}
$('btnDel').onclick = () => {
  sheet('actDlg', false);
  if (isShared(cur) && !cur.shared.owner)
    return ask('Session „' + cur.name + '“ auf diesem Handy entfernen? Die anderen behalten sie. Mit dem Link und deinem Namen kommst du wieder rein.', forgetCur);
  if (isShared(cur)) return ask('Gemeinsame Session „' + cur.name + '“ für ALLE löschen? ' + cur.scans.length + ' Karten von allen Personen gehen verloren.', async () => {
    try { await Shared.delSession(cur.shared.code); forgetCur(); } catch (e) { toastMsg('Löschen ging nicht (Internet?).'); alert('Löschen ging nicht. Bitte mit Internet erneut versuchen.'); }
  });
  ask('Session „' + cur.name + '“ mit ' + cur.scans.length + ' Karten löschen? Das lässt sich nicht rückgängig machen.', forgetCur);
};

// ---------- Ruhmeshalle: die 20 besten Nuzlocke-Runs, auf diesem Gerät und über alle Geräte ----------
// Liegt in db.halle als fertiges Abbild. Runs mit Namen gehen zusätzlich in das gemeinsame Ranking (shared.js, halleHoch). Bleibt darum, wenn man den Run oder die Session löscht oder sich Werte später ändern.
// Abbild vor jedem Kampf (mit diesem Team ging man hinein) und nach jedem Kampf. Nach der letzten Niederlage ändert sich nur noch der Stand.
const HALLE_MAX = 20, LAUF_MAX = 7, LAUF_ZEIT = 7 * 864e5; // laufende Runs: seit einer Woche nichts passiert heißt nicht mehr „läuft noch“
// Aufheben: die besten 20, dazu alle laufenden und alles, was noch hochgeladen werden muss
const halleKurz = L => halleOrdne(L).filter((e, i) => i < HALLE_MAX || !e.ende || (e.neu && e.name));
// Reihenfolge: Stufe, Siege, Zeit. Wer gegen den Geist von Platz 1 verloren hat (tod.u), steht immer unter ihm, auch mit mehr Siegen und wenn der nicht mehr Erster ist
function halleOrdne(L) {
  const rest = [...L].sort(halleSort), out = [], offen = new Set(rest.map(e => e.id));
  while (rest.length) { const i = Math.max(0, rest.findIndex(e => !e.tod?.u || e.tod.u === e.id || !offen.has(e.tod.u))), [e] = rest.splice(i, 1); offen.delete(e.id); out.push(e); }
  return out;
}
const halleSort = (a, b) => b.stufe - a.stufe || b.siege - a.siege || (a.t || 9e15) - (b.t || 9e15);
function halleKarte(s, m) {
  const c = clPoolMap(s)[m.id], f = c && clFighter(s, m), set = setIdOf(m.id);
  return { id: m.id, lv: m.level, sh: !!m.shiny, ani: !!m.animatic, item: m.item || '', beere: m.berry || '', ...(m.berry2 ? { beere2: m.berry2 } : {}), stil: m.style || '', hpUp: m.hpUp || 0, dmgUp: m.dmgUp || 0, ...(m.rv ? { rv: m.rv } : {}), ...(m.her ? { her: m.her } : {}), kos: m.kos || 0, set, setN: setsCache[s.lang]?.[set]?.name || '',
    ...(f ? { n: c.name, img: c.img, k: f.ck || f.k, typ: typTxt(f), hp: f.maxHp, dmg: Math.round(f.dmg / Battle.DMG_SCALE), mv: f.moves.map(x => ({ n: x.def.n, k: x.k, cd: +x.cd.toFixed(1) })) } : { n: m.id, mv: [] }) };
}
// Nuzlocke: im Kampf gestorbene Pokémon (nicht getauschte oder abgegebene). Das Team der letzten Niederlage steht schon als Team da.
// MVP eines Runs: Schaden, bester Schaden in einem Kampf (b), K.o.s und höchstes Level zählen gleich viel, jeweils im Verhältnis zum besten Pokémon des Runs. run.st zählt alle mit, die gekämpft haben, auch später gestorbene.
function halleZaehlen(s, list) {
  try {
    const r = s.cardlocke; if (r.mode !== 'nuzlocke') return;
    const st = r.st = r.st || {}, P = clPoolMap(s); if (r.stAb == null) r.stAb = r.stage; // ab dieser Stufe wird Schaden gezählt (laufende Runs von vor dem MVP)
    for (const x of list) {
      const m = [...r.team, ...(r.bank || [])].find(m => m.id === x.id); if (!m) continue;
      const q = st[x.id] = st[x.id] || { n: x.n, img: P[x.id]?.img || '', d: 0, k: m.kos || 0, lv: 0 };
      q.d += x.d; q.b = Math.max(q.b || 0, x.d); q.k += x.k; q.lv = Math.max(q.lv, m.level);
    }
  } catch (err) { console.warn('Ruhmeshalle', err); }
}
function halleBester(L) {
  const top = f => Math.max(1, ...L.map(x => x[f] || 0)), D = top('d'), B = top('b'), K = top('k'), V = top('lv'), w = x => (x.d || 0) / D + (x.b || 0) / B + (x.k || 0) / K + (x.lv || 0) / V;
  return [...L].sort((a, b) => w(b) - w(a) || b.d - a.d)[0] || null;
}
function halleMvp(r) {
  if (!r.st) return null; const da = new Map([...r.team, ...(r.bank || [])].map(m => [m.id, m]));
  const b = halleBester(Object.entries(r.st).map(([id, q]) => ({ id, n: q.n, img: q.img, d: q.d, b: q.b || 0, k: q.k, lv: Math.max(q.lv, da.get(id)?.level || 0), st: da.has(id) ? 0 : q.st || 0, g: da.has(id) ? '' : q.g || '' })));
  return b && { ...b, ab: r.stAb > 1 ? r.stAb : 0 };
}
// Gegen wen man gerade kämpft: nur Trainer (auch Team Rocket), Elite-Pokémon und Geister, sonst ''. elite: Karten-ID des Elite-Pokémon im Kampf. Vor der Auswertung aufrufen
function halleGegner(s, r, elite) {
  if (r.geist) return r.geist.name;
  if (r.rival) return CL.rivalOf(r.rival.tr)?.n || '';
  if (r.rocket) return 'Team Rocket';
  if (r.beg) return CL.begVon(r)?.gegner || '';
  if (r.gym) return (r.gym.champ ? 'Champion ' : '') + (CL.gymOf(r.gym)?.name || '');
  return elite ? 'Elite-' + (clPoolMap(s)[elite]?.name || 'Pokémon') : '';
}
// Skilltree für die Ruhmeshalle: Startwert und freigeschaltete Skills, daraus entsteht derselbe Baum wieder (skilltree.js). null: noch keine Skills
const halleSkill = r => { const { s, v = 0, h } = CL.skillOf(r); return CL.skillN(r) ? { s, v, h: Object.fromEntries(Object.entries(h).filter(([, l]) => l.length).map(([t, l]) => [t, [...l]])) } : null; };
// Runs von vor dieser Funktion: Skilltree nachtragen, solange der Run noch in seiner Session steht. Die Zeit des Eintrags bleibt, sonst sähen alte Runs wie laufende aus
function halleSkillNach(s) {
  try { const r = s.cardlocke, e = r?.halle && (db.halle || []).find(x => x.id === r.halle), k = e && !e.skill && halleSkill(r); if (k) { e.skill = k; e.neu = uid(); } } catch (err) { console.warn('Ruhmeshalle', err); }
}
// Wen der Geist eines anderen Runs hier besiegt hat (Jan, 01.01.2027). Steht im eigenen Eintrag der Ruhmeshalle (gk, gIds zum Suchen), beim Run des Geists sammelt halleOpfer alles ein. Vor der Auswertung aufrufen, solange das Team noch vollständig ist
function halleGeist(r, g, ids, P, stage, won) {
  try {
    if (r.mode !== 'nuzlocke') return; const k = [...r.team, ...(r.bank || [])].filter(m => ids.includes(m.id)).map(m => ({ id: m.id, n: P[m.id]?.name || m.id, img: P[m.id]?.img || '', lv: m.level, ...(m.shiny ? { sh: true } : {}) }));
    if (k.length) r.gk = [...(r.gk || []), { g: g.id, st: stage, w: won, k }].slice(-GK_MAX);
  } catch (err) { console.warn('Ruhmeshalle', err); }
}
const GK_MAX = 40;
const halleTod = (st, g) => 'Gestorben auf Stufe ' + st + (g ? ' (gegen ' + esc(g) + ')' : '');
const TOT_MAX = 60; // die letzten 60, damit der Eintrag klein bleibt
function halleTot(s, ids, stage, g) { // g: Gegner (halleGegner)
  const r = s.cardlocke; if (r.mode !== 'nuzlocke' || !ids.length) return;
  const P = clPoolMap(s), L = [...r.team, ...(r.bank || [])].filter(m => ids.includes(m.id)).map(m => {
    let k = {}; try { k = halleKarte(s, m); } catch (err) { console.warn('Ruhmeshalle', err); }
    const q = r.st?.[m.id]; if (q) { q.st = stage; q.g = g || ''; }
    return { ...k, id: m.id, n: P[m.id]?.name || m.id, img: P[m.id]?.img || '', lv: m.level, st: stage, g: g || '', ...(q ? { kos: q.k, sd: q.d, sb: q.b || 0 } : {}) }; // sd, sb: Schaden im ganzen Run und im besten Kampf
  });
  try { r.stark = [...(r.stark || []), ...L.filter(k => k.hp)].sort((a, b) => CL.geistWert(b) - CL.geistWert(a)).slice(0, 5); } catch (err) { console.warn('Ruhmeshalle', err); } // die 5 stärksten Gestorbenen mit allen Werten, für den Geist dieses Runs
  r.toteN = (r.toteN || 0) + L.length; r.tote = [...(r.tote || []), ...L.map(k => Object.fromEntries(Object.entries(k).filter(([, v]) => v)))].slice(-TOT_MAX); // Leeres weglassen: bis zu 60 Stück je Run
}
function halleMerken(s, weg) { // weg: Run wird gleich gelöscht
  try {
    const r = s?.cardlocke; if (r?.mode !== 'nuzlocke' || !(r.wins > 0)) return;
    r.halle = r.halle || uid();
    const L = db.halle = db.halle || [], alt = L.find(x => x.id === r.halle), over = r.phase === 'over', e = alt || { id: r.halle, team: [], bank: [] };
    halleSkillNach(s);
    if (alt?.ende || (!alt && r.halleZu)) return; // halleZu: beendet und schon gemerkt, auch wenn er nicht mehr unter den besten 15 ist
    if (over) r.halleZu = true;
    if (alt && !e.seit) e.seit = e.t; // Einträge von vor v615: Zeit der letzten Änderung, genauer ist es nicht bekannt
    if (e.stufe !== r.stage) e.seit = Date.now(); // seit: wann der Run seine jetzige Stufe erreicht hat
    const stand = () => JSON.stringify({ ...e, t: 0, neu: 0 }), vorher = stand(), t0 = e.t;
    Object.assign(e, r.region ? { region: r.region, regAb: r.regAb, regLv: r.regLv } : {}, { name: r.name || e.name || '', stufe: r.stage, siege: r.wins, ende: over || !!weg, t: over ? r.ende || 0 : Date.now() }, r.st ? { mvp: halleMvp(r) } : {}, over && r.tod ? { tod: { ...r.tod } } : {}, r.gk ? { gk: [...r.gk], gIds: [...new Set(r.gk.map(x => x.g))] } : {});
    if (!alt || !over) {
      const chosen = setsOf(s), ids = chosen.length ? [] : [...new Set(s.scans.map(x => x.cardId).filter(Boolean).map(setIdOf))]; // ohne Auswahl gelten die Sets der gescannten Karten
      const sk = halleSkill(r); if (sk) e.skill = sk;
      Object.assign(e, { stark: [...(r.stark || [])], tote: [...(r.tote || [])], toteN: r.toteN || 0, s: s.name, lang: s.lang, sets: chosen.length ? chosen.map(x => ({ id: x.id, n: x.name })) : ids.map(id => ({ id, n: setsCache[s.lang]?.[id]?.name || '' })),
        tr: CL.trainerOf(r)?.n || '', orden: CL.badgesOf(r), tops: (r.tops || []).slice(-99), champs: (r.champs || []).slice(-99), boosts: [...clBoostGroups(r).filter(x => x.b.k !== 'tm').map(x => ({ b: x.b, n: x.n })), ...Object.entries(CL.skillOf(r).h).map(([t, l]) => ({ b: { k: 'energy', t }, n: l.length }))] }); // Energien: so viele Skills je Zweig; // TMs stehen schon als Attacke beim Pokémon
      // Nur die eigenen Karten nachschlagen: geht schnell und auch, wenn die Session noch nicht offen war
      const vor = clPoolIdCache.get(s), bank = r.bank || []; clPoolIdCache.set(s, [...r.team, ...bank].map(m => m.id));
      try { if (r.team.length || bank.length) { e.team = r.team.map(m => halleKarte(s, m)); e.bank = bank.map(m => halleKarte(s, m)); } }
      finally { if (vor) clPoolIdCache.set(s, vor); else clPoolIdCache.delete(s); }
    }
    if (!alt) L.push(e);
    if (alt && stand() === vorher) e.t = t0; else e.neu = uid(); // neu: noch nicht im gemeinsamen Ranking
    db.halle = halleKurz(L);
    if (e.neu && e.name) halleHoch(e.ende ? 0 : 15000);
  } catch (err) { console.warn('Ruhmeshalle', err); } // darf nie einen Kampf aufhalten
}
// Hochladen: laufende Runs höchstens alle 15 s, beendete sofort. Ohne Netz bleibt „neu“ stehen und es klappt beim nächsten Mal.
let halleTimer = 0, halleWann = Infinity, halleLauf = false, halleNoch = false;
function halleHoch(ms) {
  const wann = Date.now() + ms; if (wann >= halleWann) return;
  clearTimeout(halleTimer); halleWann = wann; halleTimer = setTimeout(halleSenden, ms);
}
async function halleSenden() {
  halleWann = Infinity; if (tabVeraltet()) return; if (halleLauf) { halleNoch = true; return; }
  halleLauf = true; halleNoch = false;
  try {
    for (const e of (db.halle || []).filter(e => e.neu && e.name)) {
      const { neu, s, ...rest } = e; // der Name der Session bleibt auf dem Gerät
      try { await Shared.halleSetzen(rest); } catch (err) { if (err?.code !== 'permission-denied') throw err; console.warn('Ruhmeshalle: Eintrag gehört einem anderen Gerät', e.id); continue; } // ein gesperrter Eintrag hält die anderen nicht auf
      if (e.neu === neu) delete e.neu;
    }
    db.halle = halleKurz(db.halle || []); save();
  } catch (err) { console.warn('Ruhmeshalle: Hochladen ging nicht', err); halleNoch = false; }
  halleLauf = false; if (halleNoch) halleHoch(1000);
}
// Einträge anderer Geräte sind fremde Daten: nur bekannte Felder, richtige Arten, begrenzte Längen
function halleRein(o) {
  const z = (v, m = 1e6) => Math.max(0, Math.min(m, Math.round(+v) || 0)), x = (v, n = 60) => typeof v === 'string' ? v.slice(0, n) : '', l = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(Boolean) : [], hat = (O, k) => typeof k === 'string' && Object.hasOwn(O, k);
  const karte = k => ({ id: x(k.id), n: x(k.n), img: /^https:\/\//.test(k.img) ? x(k.img, 300) : '', lv: z(k.lv), sh: !!k.sh, ani: !!k.ani, item: hat(CL.ITEMS, k.item) ? k.item : '', beere: hat(CL.ITEMS, k.beere) ? k.beere : '', ...(hat(CL.ITEMS, k.beere2) ? { beere2: k.beere2 } : {}), stil: x(k.stil, 12), hpUp: z(k.hpUp, 9999), dmgUp: z(k.dmgUp, 9999), ...(k.rv && typeof k.rv === 'object' && x(k.rv.r) ? { rv: { r: x(k.rv.r, 40), s: z(k.rv.s, 2), f: !!k.rv.f } } : {}), ...(x(k.her) ? { her: x(k.her, 30) } : {}), kos: z(k.kos), set: x(k.set, 20), setN: x(k.setN), typ: x(k.typ), hp: z(k.hp), dmg: z(k.dmg),
    mv: l(k.mv, 4).map(m => ({ n: x(m.n), k: hat(Battle.COL, m.k) ? m.k : 'normal', cd: Math.round(+m.cd * 10) / 10 || 0 })) });
  const e = { id: x(o.id, 40), name: nameRein(o.name), stufe: z(o.stufe, 99999), siege: z(o.siege, 99999), ende: !!o.ende, t: z(o.t, 9e15), seit: z(o.seit, 9e15), lang: hat(LANG_NAME, o.lang) ? o.lang : 'de', tr: x(o.tr), team: l(o.team, 12).map(karte), bank: l(o.bank, 12).map(karte), stark: l(o.stark, 5).map(karte), tote: l(o.tote, TOT_MAX).map(k => ({ ...karte(k), st: z(k.st, 99999), g: x(k.g), sd: z(k.sd, 1e12), sb: z(k.sb, 1e12) })), toteN: z(o.toteN, 99999), tod: o.tod && typeof o.tod === 'object' ? { st: z(o.tod.st, 99999), g: x(o.tod.g), u: x(o.tod.u, 40) } : null,
    mvp: o.mvp && typeof o.mvp === 'object' ? { id: x(o.mvp.id), n: x(o.mvp.n), img: /^https:\/\//.test(o.mvp.img) ? x(o.mvp.img, 300) : '', d: z(o.mvp.d, 1e12), b: z(o.mvp.b, 1e12), k: z(o.mvp.k), lv: z(o.mvp.lv), st: z(o.mvp.st, 99999), g: x(o.mvp.g), ab: z(o.mvp.ab, 99999) } : null,
    orden: l(o.orden, 99).filter(k => hat(CL.GYMS, k)), tops: l(o.tops, 99).filter(k => hat(CL.TOP4, k)), champs: l(o.champs, 99).filter(k => hat(CL.CHAMPS, k)), sets: l(o.sets, 300).map(v => ({ id: x(v.id, 20), n: x(v.n) })), boosts: l(o.boosts, 40).filter(v => hat(CL.BOOSTS, v.b?.k) && v.b.k !== 'tm' && (v.b.k !== 'energy' || hat(TYPE_DE, v.b.t))).map(v => ({ b: { k: v.b.k, t: v.b.t, ...(v.b.s ? { s: Math.max(1, z(v.b.s, 5)) } : {}) }, n: z(v.n, 999) })) };
  const gk = l(o.gk, GK_MAX).map(v => ({ g: x(v.g, 40), st: z(v.st, 99999), w: !!v.w, k: l(v.k, 12).map(k => ({ id: x(k.id), n: x(k.n), img: /^https:\/\//.test(k.img) ? x(k.img, 300) : '', lv: z(k.lv), sh: !!k.sh })) })).filter(v => v.g && v.k.length); if (gk.length) e.gk = gk;
  if (hat(CL.REGIONEN, String(o.region)) && o.region > 1) Object.assign(e, { region: z(o.region, 9), regAb: z(o.regAb, 99999), regLv: Math.max(1, Math.min(999, +o.regLv || 1)) });
  if (o.skill && typeof o.skill === 'object') e.skill = { s: z(o.skill.s, 1e9), v: z(o.skill.v, 99), h: Object.fromEntries(Skilltree.TYPES.map(t => [t, [...new Set(l(o.skill.h?.[t]?.map?.(n => z(n, 999) + 1), 199))].map(n => n - 1)]).filter(([, L]) => L.length)) };
  return e.id && e.name && e.stufe ? e : null;
}
let halleAuf = null, laufWahl = null, halleTab = 'alle'; // aufgeklappter Run; 'alle' = alle Geräte, 'hier' = dieses Handy, 'lauf' = laufende Runs von allen Geräten. laufWahl: auf der Treppe angetippter Run
let halleNetz = { L: [], st: '' }, halleLive = { L: [], st: '' }; // halleLive: laufende Runs. halleNetz: zuletzt geladenes gemeinsames Ranking, st: 'lädt' | 'ok' | Fehlercode
try { halleNetz.L = JSON.parse(localStorage.getItem(KEY + '.halleAlle') || '[]').map(halleRein).filter(Boolean); } catch (e) { }
// Pokémon von Spielern, die der Geist eines Runs besiegt hat: je Spieler (Name) eine Gruppe. Der eigene Name zählt nicht, nur andere Spieler.
// Runs von vorher haben kein gk: Ihre Gestorbenen nennen den Geist mit Namen und Stufe. Wer bei der letzten Niederlage gekämpft hat, steht dort nur fest, wenn es nicht mehr als 5 waren (unklar)
const halleAndere = new Map(halleNetz.L.map(e => [e.id, e])); // alle zuletzt geladenen Runs, auch die hinter Platz 20
function halleOpfer(e) {
  const M = new Map(), ich = e.name.toLowerCase(), gn = 'Geist von ' + e.name, erster = halleNetz.L.find(y => y.ende && y.name === e.name && y.stufe === e.stufe), alt = !erster || erster.id === e.id;
  const R = new Map([...halleAndere, ...(db.halle || []).filter(x => x.name).map(x => [x.id, x])]);
  for (const x of R.values()) {
    if (x.id === e.id || x.name.toLowerCase() === ich) continue;
    const G = (x.gk || []).filter(v => v.g === e.id); let k = G.flatMap(v => v.k), aus = !!x.ende && G.some(v => !v.w && v.st === x.tod?.st), unklar = false;
    if (!G.length && alt) {
      k = (x.tote || []).filter(t => t.g === gn && t.st === e.stufe); aus = !!x.ende && x.tod?.g === gn && x.tod.st === e.stufe;
      if (aus) { const T = [...x.team, ...x.bank]; if (T.length <= 5) k = [...k, ...T]; else unklar = true; }
    }
    if (!k.length && !unklar) continue;
    const a = M.get(x.name.toLowerCase()) || { name: x.name, k: [], aus: 0, unklar: false }; a.k.push(...k); a.aus += aus; a.unklar ||= unklar; M.set(x.name.toLowerCase(), a);
  }
  return [...M.values()].sort((a, b) => b.k.length - a.k.length || a.name.localeCompare(b.name, 'de'));
}
function halleOpferBox(e) {
  if (!e.ende || !e.name) return ''; const L = halleOpfer(e), n = L.reduce((a, x) => a + x.k.length, 0);
  if (!L.length) return '<p class="hOp0">Pokémon von Spielern besiegt: 0</p>';
  return '<details class="hTi hOp"><summary>Pokémon von Spielern besiegt (' + n + ')</summary>' + L.map(x => '<section><h4>' + esc(x.name) + '</h4><p>' + [x.k.length ? x.k.length + ' Pokémon besiegt' : '', x.aus ? x.aus > 1 ? x.aus + ' Runs beendet' : 'Run beendet' : ''].filter(Boolean).join(', ') + (x.unklar ? '. Wer im letzten Kampf dabei war, wurde damals noch nicht gespeichert.' : '') + '</p>' +
    (x.k.length ? '<ul class="hTot">' + x.k.map(k => '<li>' + hallePic(k) + '<b>' + esc(k.n) + '</b><span>Level ' + k.lv + '</span></li>').join('') + '</ul>' : '') + '</section>').join('') + '</details>';
}
function halleListe() {
  if (halleTab === 'hier') return (db.halle || []).filter((e, i) => i < HALLE_MAX || !e.name); // ohne Namen immer zeigen, sonst könnte man keinen eintragen
  const lauf = halleTab === 'lauf', m = new Map((lauf ? halleLive : halleNetz).L.map(e => [e.id, e])); for (const e of db.halle || []) if (e.name) m.set(e.id, e); // eigene Runs sind hier am neuesten
  return halleOrdne([...m.values()].filter(e => !lauf || halleLaeuft(e))).slice(0, lauf ? LAUF_MAX : HALLE_MAX);
}
const halleOffen = () => $('halle').classList.contains('on');
function halleNamen() { for (const l of new Set(halleListe().map(e => e.lang))) if (!setsCache[l]) getSets(l).then(() => { if (halleOffen()) renderHalle(); }).catch(() => { }); } // Setnamen, die beim Merken noch fehlten
async function halleHolen(lauf) {
  const L = halleOrdne((await Promise.race([lauf ? Shared.halleNeueste(Date.now() - LAUF_ZEIT, 100) : Shared.halleTop(60), new Promise((_, no) => setTimeout(() => no({ code: 'zeit' }), 15000))])).map(halleRein).filter(e => e && (!lauf || halleLaeuft(e))));
  for (const e of L) halleAndere.set(e.id, e);
  // Gesamtranking: so viele behalten, dass immer 20 beendete dabei sind (Geister), auch wenn laufende Runs dazwischen stehen. Die Liste selbst zeigt 20 (halleListe)
  let n = 0; const voll = L.findIndex(e => (lauf || e.ende) && ++n === HALLE_MAX); if (voll >= 0) L.length = voll + 1;
  (lauf ? halleLive : halleNetz).L = L; if (!lauf) try { localStorage.setItem(KEY + '.halleAlle', JSON.stringify(L)); } catch (e) { }
}
// Cardlocke braucht das Gesamtranking für die Geister: beim Öffnen und danach höchstens alle 10 Minuten neu, still im Hintergrund
let halleStillT = 0;
function halleStill(s) {
  if (Date.now() - halleStillT < 6e5) return; halleStillT = Date.now();
  halleHolen().then(() => { if (cur === s && clOn()) clCompass(); if (cur === s && clOn() && !clFightOn && s.cardlocke?.phase === 'fight') clRender(); }).catch(err => { halleStillT = Date.now() - 54e4; console.warn('Geister: Gesamtranking lädt nicht', err); }); // Fehler: in 1 Minute wieder
}
async function halleLaden() {
  const lauf = halleTab === 'lauf', N = lauf ? halleLive : halleNetz; if (N.st === 'lädt') return;
  N.st = 'lädt'; renderHalle();
  try {
    await halleHolen(lauf); N.st = 'ok';
    // Runs hinter den besten 60, die einem der gezeigten Geister begegnet sind
    if (!lauf) Shared.halleGeister(halleListe().filter(e => e.ende).map(e => e.id)).then(L => { for (const e of L.map(halleRein)) if (e) halleAndere.set(e.id, e); if (halleOffen()) renderHalle(); }).catch(err => console.warn('Ruhmeshalle: besiegte Spieler laden nicht', err));
  } catch (err) { console.warn('Ruhmeshalle: Laden ging nicht', err); N.st = err?.code || 'fehler'; }
  if (halleOffen()) { renderHalle(); halleNamen(); }
}
function openHalle() {
  for (const s of db.sessions) halleMerken(s); // auch Runs von vor der Ruhmeshalle
  const da = new Set(db.sessions.map(s => s.cardlocke?.halle).filter(Boolean)); for (const e of db.halle || []) if (!da.has(e.id) && !e.ende) { e.ende = true; e.neu = uid(); }
  for (const e of db.halle || []) if (e.name && e.neu) halleHoch(0);
  save(); halleTab = 'alle'; halleAuf = null; renderHalle(); show('halle'); halleLaden(); halleNamen();
}
const halleSet = (e, id, n) => n || setsCache[e.lang]?.[id]?.name || id;
const halleItem = k => k && CL.ITEMS[k] ? '<span class="hIt" title="' + esc(CL.ITEMS[k].d) + '">' + ClArt.itemIcon(k) + esc(CL.ITEMS[k].n) + '</span>' : '';
const halleItems = k => { const h = halleItem(k.beere) + halleItem(k.beere2) + halleItem(k.item); return h && '<div class="hIts">' + h + '</div>'; };
const hallePic = k => k.img ? '<img alt="" loading="lazy" src="' + esc(k.img) + '">' : '<span class="back"></span>';
// Von wem ein Pokémon kommt (Superball oder Geist): klein hinter dem Namen. Eier, Funde und gezogene Karten haben kein her
const herTxt = k => k?.her ? ' <small class="her">von ' + esc(k.her) + '</small>' : '';
// Es soll keine eigene Zeile brauchen: Passt es nicht hinter den Namen, kommt es hinter MVP, Level, Werte oder Set. Passt es nirgends, wird es hinter dem Namen gekürzt
function herPassen(el) {
  for (const h of el.querySelectorAll('.her')) {
    const box = h.closest('div'), h4 = box.querySelector('h4'), weg = () => { const q = h.previousSibling; h.remove(); if (q?.nodeType === 3 && !q.data.trim()) q.remove(); }; let ok = false;
    h4.classList.remove('eng');
    for (const p of [h4, ...box.querySelectorAll(':scope>.mvpT,:scope>p')]) { weg(); const vor = box.offsetHeight; p.matches('.mvpT') ? p.after(' ', h) : p.append(' ', h); if (ok = box.offsetHeight <= vor) break; }
    if (!ok) { weg(); h4.append(' ', h); h4.classList.add('eng'); }
  }
}
const halleMon = (e, k, tot = '', mehr = '') => '<li><span class="hPic">' + hallePic(k) + '</span><div><h4>' + esc(k.n) + herTxt(k) + '</h4><p><b>Level ' + k.lv + '</b>' + (k.typ ? ', ' + esc(k.typ) : '') + (k.sh ? ', schillernd' : '') + (k.ani ? ', Animatic' : '') + '</p>' + tot +
  (k.hp ? '<p>' + k.hp + '\u00a0KP, ' + k.dmg + '\u00a0Schaden, ' + (k.kos || 0) + (k.kos === 1 ? '\u00a0K.o.' : '\u00a0K.o.s') + '</p>' : '') +
  mehr + (k.mv?.length ? '<ul class="hMv">' + k.mv.map(m => '<li><i style="background:' + Battle.COL[m.k] + '"></i>' + esc(m.n) + ' <small>' + String(m.cd).replace('.', ',') + ' s</small></li>').join('') + '</ul>' : '') +
  halleItems(k) + (k.set ? '<p class="hSet">' + esc(halleSet(e, k.set, k.setN)) + '</p>' : '') + '</div></li>';
// Gestorbene: kleine Karten, Antippen klappt darunter alle Werte auf. Für Tode von vor v578 gibt es sie nur bei den 5 stärksten (stark)
const halleTotL = e => [...(e.tote || [])].reverse(), zahl = n => n.toLocaleString('de-DE');
const halleTotKachel = (k, i) => '<li><button type="button" data-tot="' + i + '" aria-expanded="false">' + hallePic(k) + '<b>' + esc(k.n) + '</b><span>Level ' + k.lv + '</span><span>Stufe ' + k.st + '</span>' + (k.g ? '<span>gegen ' + esc(k.g) + '</span>' : '') + '</button></li>';
function halleTotInfo(e, k) {
  const v = k.hp ? k : { ...(e.stark || []).find(x => x.id === k.id && x.lv === k.lv), ...k }, stil = Battle.STYLES[v.stil];
  return '<ul class="hMons">' + halleMon(e, v, '<p>' + halleTod(k.st, k.g) + '</p>', (v.sd ? '<p>' + zahl(v.sd) + '\u00a0Schaden im ganzen Run' + (v.sb ? ', bester Kampf ' + zahl(v.sb) : '') + '</p>' : '') + (stil ? '<p>Kampfstil: ' + esc(stil.n) + '</p>' : '') +
    (v.hp ? v.item || v.beere ? '' : '<p>Kein Item</p>' : '<p>Items, Attacken und Werte wurden damals noch nicht gespeichert.</p>')) + '</ul>';
}
// Ältere Runs haben keinen gezählten Schaden: Dann entscheiden K.o.s und Level der noch bekannten Pokémon
function halleMvpBox(e) {
  const alt = !e.mvp, m = e.mvp || halleBester([...e.team, ...e.bank].map(k => ({ n: k.n, img: k.img, d: 0, k: k.kos, lv: k.lv }))); if (!m) return '';
  const w = (t, v) => '<div><dt>' + t + '</dt><dd>' + v.toLocaleString('de-DE') + '</dd></div>', hin = [m.st ? halleTod(m.st, m.g) + '.' : '', alt ? 'Schaden wurde in diesem Run noch nicht gezählt.' : m.ab ? 'Schaden gezählt ab Stufe ' + m.ab + '.' : ''].filter(Boolean).join(' ');
  return '<section class="hMvp" aria-label="MVP"><span class="hPic">' + hallePic(m) + '</span><div><span class="mvpT">MVP</span><h4>' + esc(m.n) + herTxt([...e.team, ...e.bank, ...(e.tote || [])].find(k => k.id === m.id)) + '</h4><dl>' + (alt ? '' : w('Schaden', m.d)) + w('K.o.s', m.k) + w('Level', m.lv) + '</dl>' + (m.b ? '<p class="mvpB">Beste Runde: <b>' + m.b.toLocaleString('de-DE') + '\u00a0Schaden</b></p>' : '') + (hin ? '<p>' + hin + '</p>' : '') + '</div></section>';
}
// Traineritems: nur Symbole mit Anzahl, Antippen zeigt darunter Name und Wirkung. Energien stehen im Skilltree, nur ältere Runs ohne gespeicherten Baum zeigen sie hier
const halleTi = e => e.boosts.filter(x => x.b.k !== 'tm' && !(e.skill && x.b.k === 'energy')), halleTiN = x => clBoostName(x.b) + (x.n > 1 ? ' ×' + x.n : '');
function halleTiBox(e) {
  const L = halleTi(e); if (!L.length) return '';
  return '<section class="hBo"><h3>Traineritems (' + L.reduce((a, x) => a + x.n, 0) + ')</h3><div class="hBoR">' + L.map((x, i) => '<button type="button" data-ti="' + i + '" aria-pressed="false" aria-label="' + esc(halleTiN(x)) + '">' + clBoostIcon(x.b) + (x.n > 1 ? '<i>' + x.n + '</i>' : '') + '</button>').join('') + '</div><p aria-live="polite">Tippe auf ein Item, um zu sehen, was es kann.</p></section>';
}
// Skilltree eines Runs ansehen: dasselbe Fenster wie im Spiel, nur ohne Freischalten
const halleSkillN = e => Object.values(e.skill?.h || {}).reduce((a, l) => a + l.length, 0);
const halleSktBtn = e => halleSkillN(e) ? '<button type="button" class="hSkt" data-skt="' + esc(e.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-7M12 14L6 9.500M12 14l6-4.500M12 14V6.500"/><circle cx="5" cy="8" r="2.300"/><circle cx="19" cy="8" r="2.300"/><circle cx="12" cy="4.500" r="2.300"/></svg>Skilltree ansehen<small>' + halleSkillN(e) + (halleSkillN(e) === 1 ? ' Skill' : ' Skills') + '</small></button>' : e.boosts.some(x => x.b.k === 'energy') ? '<p class="hSktN">Der Skilltree wurde bei diesem Run noch nicht gespeichert.</p>' : '';
function halleSkt(e, von) {
  const { tree, have } = CL.skillRein(e.skill), W = [...e.team, ...e.bank], namen = L => [...new Set(L.map(k => k.n))].join(', '); // fremde Daten: nur Skills, die im Baum wirklich erreichbar sind
  SkilltreeUI.open($('haSkt'), {
    schau: true, titel: 'Skilltree' + (e.name ? ' von ' + e.name : ''), tree, have: () => JSON.parse(JSON.stringify(have)), frei: () => [], zahl: () => 0, geht: () => [], nimm: () => false, de: TYPE_DE, wort: TYP_W, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches,
    wer(k, t, z) {
      if (k === 'Qm') return ['Gibt zwei Skills auf einmal', true]; if (k[0] === 'N') return [CL.skillInfo(k).jetzt ? 'Wirkt sofort, einmal' : 'Gilt für den ganzen Run', true];
      const at = CL.skillInfo(k).at?.split(', '), L = W.filter(m => (m.typ || '').split(/[^A-Za-zÄÖÜäöüß]+/).some(x => x === TYPE_DE[t] || z && x === TYPE_DE[z]) && (!at || m.mv.some(x => at.includes(x.n))));
      return L.length ? ['Wirkt bei: ' + namen(L), true] : [at ? 'Niemand im Team hat diese Attacke' : 'Kein ' + TYP_W[t] + (z ? '- oder ' + TYP_W[z] : '') + '-Pokémon im Team', false];
    },
    zu() { if (von?.isConnected) von.focus({ preventScroll: true }); }
  });
}
const halleLaeuft = e => !e.ende && Date.now() - e.t < LAUF_ZEIT;
// „vor 5 Minuten“, ab 1 Stunde „vor 2 Stunden“, ab 1 Tag „vor 3 Tagen“: seit wann ein laufender Run auf seiner Stufe steht (ohne seit: letzte Änderung)
function halleVor(e) {
  const m = Math.floor((Date.now() - (e.seit || e.t)) / 6e4), [n, a, b] = m < 60 ? [m, 'Minute', 'Minuten'] : m < 1440 ? [Math.floor(m / 60), 'Stunde', 'Stunden'] : [Math.floor(m / 1440), 'Tag', 'Tagen'];
  return n < 1 ? 'gerade eben' : 'vor ' + n + '\u00a0' + (n === 1 ? a : b);
}
const halleTr = e => Object.keys(CL.TRAINERS).find(k => CL.TRAINERS[k].n === e.tr);
function halleZeile(e, i) {
  const tk = halleTr(e);
  const auf = e.id === halleAuf, zeile = (t, h) => h ? '<dt>' + t + '</dt><dd>' + h + '</dd>' : '';
  const unter = [halleTab === 'hier' ? esc(e.s) : '', CL.regionVon(e) > 1 ? clRegion(e) : '', e.tr ? 'mit ' + esc(e.tr) : 'ohne Trainer', halleLaeuft(e) ? 'läuft\u00a0noch\u00a0<i>' + halleVor(e) + '</i>' : e.t ? fmtDate(e.t) : ''].filter(Boolean).join(', ');
  return '<li class="hRun' + (halleTab === 'lauf' ? ' lauf' : i < 3 ? ' p' + (i + 1) : '') + '"><button type="button" class="hTop" data-run="' + esc(e.id) + '" aria-expanded="' + auf + '">' + (halleTab === 'lauf' ? '' : '<span class="pos">' + (i + 1) + '</span>') + '<span class="grow"><b' + (e.name ? '>' + esc(e.name) : ' class="ohne">Name fehlt') + '</b><span>' + unter + '</span>' + '</span><span class="hSt"><b>' + e.stufe + '</b><span>Stufe</span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' + (e.ende ? '<p class="hTd' + (e.tod ? '' : ' alt') + '">' + (e.tod ? halleTod(e.tod.st, e.tod.g) : 'Zu Ende auf Stufe ' + e.stufe) + '</p>' : '') +
    (e.name ? '' : '<form class="hName" data-id="' + esc(e.id) + '"><input name="n" autocomplete="off" maxlength="20" aria-label="Name für diesen Run" placeholder="Wer hat gespielt?" required><button class="pri">Eintragen</button></form>') +
    (auf ? '<div class="hBody">' + halleSktBtn(e) + halleMvpBox(e) + '<ul class="hMons">' + e.team.map(k => halleMon(e, k)).join('') + '</ul>' + (e.bank.length ? '<h3>Im Pokéball</h3><ul class="hMons">' + e.bank.map(k => halleMon(e, k)).join('') + '</ul>' : '') +
      halleTiBox(e) + '<dl>' + zeile('Region', clRegion(e)) + zeile('Siege', String(e.siege)) + zeile('Trainer', esc(e.tr || 'ohne')) +
      zeile('Sets', e.sets.map(x => esc(halleSet(e, x.id, x.n))).join(', ')) + '</dl>' +
      (e.tote?.length ? '<details class="hTi"><summary>Gestorben (' + Math.max(e.toteN || 0, e.tote.length) + ')</summary><ul class="hTot">' + halleTotL(e).map(halleTotKachel).join('') + '</ul></details>' : '') +
      halleOpferBox(e) +
      (e.orden.length ? '<details class="hTi"><summary>Arenaorden (' + e.orden.length + ')</summary><div class="bdgR">' + zaehle(e.orden).map(([k, n]) => CL.GYMS[k] ? badgeBtn(k, n) : '').join('') + '</div></details>' : '') +
      (e.tops?.length ? '<details class="hTi"><summary>Top 4 besiegt (' + e.tops.length + ')</summary><div class="hLg">' + zaehle(e.tops).map(([k, n]) => CL.TOP4[k] ? ligaCard(CL.TOP4[k], n) : '').join('') + '</div></details>' : '') +
      (e.champs?.length ? '<details class="hTi"><summary>Champion besiegt (' + e.champs.length + ')</summary><div class="hLg">' + zaehle(e.champs).map(([k, n]) => CL.CHAMPS[k] ? ligaCard(CL.CHAMPS[k], n) : '').join('') + '</div></details>' : '') +
      '</div>'
      : '<div class="hStrip" aria-hidden="true">' + e.team.map(k => '<span>' + hallePic(k) + '<b>' + k.lv + '</b></span>').join('') + (tk ? '<span class="hTr">' + clTrImg(tk, CL.TRAINERS[tk].img.replace('/high.', '/low.')) + '</span>' : '') + '</div>') + '</li>';
}
// Siegerpodest: die besten drei der gewählten Liste mit ihrem MVP (sonst dem höchsten Level), Antippen klappt den Run auf
const HA_KRONE = '<svg viewBox="0 0 54 34" aria-hidden="true"><defs><linearGradient id="haKr" x2="1" y2="1"><stop offset="0" stop-color="#fff6cc"/><stop offset=".45" stop-color="#f0b83c"/><stop offset="1" stop-color="#96600f"/></linearGradient></defs><path d="M5 29 2 9 15 18 27 3 39 18 52 9 49 29Z" fill="url(#haKr)" stroke="#3a1c04" stroke-width="2" stroke-linejoin="round"/><path d="M6 27H48" stroke="#fff3c0" stroke-width="2"/><circle cx="27" cy="21" r="3.6" fill="#d8343c" stroke="#3a1c04"/><circle cx="14" cy="23" r="2.4" fill="#4aa3ff" stroke="#3a1c04"/><circle cx="40" cy="23" r="2.4" fill="#4aa3ff" stroke="#3a1c04"/></svg>';
const haKarte = e => e.mvp?.img ? e.mvp : [...e.team, ...e.bank].sort((a, b) => b.lv - a.lv)[0];
const haPodest = L => [0, 1, 2].map(i => { const e = L[i], k = e && haKarte(e);
  return '<button type="button" class="r' + (i + 1) + '"' + (e ? ' data-pod="' + esc(e.id) + '" aria-label="Platz ' + (i + 1) + ': ' + esc(e.name || 'Name fehlt') + ', Stufe ' + e.stufe + '"' : ' disabled aria-label="Platz ' + (i + 1) + ' ist noch frei"') + '><span class="haK">' + (i ? '' : HA_KRONE) + '<span>' + hallePic(k || {}) + '</span></span><span class="haSo" data-p="' + i + '"><b' + ((e?.name || '').length > 11 ? ' class="lang"' : '') + '>' + (e ? esc(e.name || 'Name fehlt') : 'Frei') + '</b><small>' + (e ? 'Stufe ' + e.stufe : 'Platz ' + (i + 1)) + '</small></span></button>'; }).join('');
// Laufende Runs: kein Platz 1 bis 3, jeder steht auf der Treppe neben seiner Stufe (halle.js). Antippen zeigt den Run unter den Reitern
const haTreppe = (L, wahl) => L.map(e => '<button type="button" data-weg="' + esc(e.id) + '" data-st="' + e.stufe + '" aria-pressed="' + (e === wahl) + '"><span class="haB">' + hallePic(haKarte(e) || {}) + '</span><span class="haT"><b>' + esc(e.name) + '</b><span>Stufe ' + e.stufe + '</span><small>' + halleVor(e).replace('gerade ', '').replace(/Minuten?/, 'Min.').replace(/Stunden?/, 'Std.') + '</small></span></button>').join('');
let haStand = '';
function renderHalle() {
  const L = halleListe(), alle = halleTab !== 'hier', lauf = halleTab === 'lauf', st = (lauf ? halleLive : halleNetz).st, ohne = (db.halle || []).filter(e => !e.name && (!lauf || halleLaeuft(e))).length;
  $('halleTabs').style.setProperty('--i', ['alle', 'hier', 'lauf'].indexOf(halleTab)); $('halleTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.h === halleTab)));
  $('halleSub').textContent = lauf ? 'So weit sind die ' + LAUF_MAX + ' besten laufenden Runs gerade' : 'Die ' + HALLE_MAX + ' besten Nuzlocke-Runs ' + (alle ? 'von allen Geräten' : 'auf diesem Handy');
  setHtml($('halleInfo'), !alle ? '' : (st === 'lädt' ? '<p>' + (lauf ? 'Lade die laufenden Runs …' : 'Lade das gemeinsame Ranking …') + '</p>' : st && st !== 'ok' ? '<p>' + (lauf ? 'Die laufenden Runs laden' : 'Das gemeinsame Ranking lädt') + ' gerade nicht (' + esc(st === 'zeit' ? 'keine Verbindung' : st) + '). Du siehst den letzten Stand.</p><button type="button" data-neu>Nochmal versuchen</button>' : '') +
    (ohne ? '<p>' + (ohne === 1 ? 'Ein Run auf diesem Handy hat' : ohne + ' Runs auf diesem Handy haben') + ' noch keinen Namen und ' + (ohne === 1 ? 'fehlt' : 'fehlen') + ' hier.</p><button type="button" data-ohne>Namen eintragen</button>' : ''));
  const wahl = lauf ? L.find(e => e.id === laufWahl) || L[0] : null, buehne = lauf ? haTreppe(L, wahl) : haPodest(L);
  $('haPod').hidden = lauf; $('haWeg').hidden = !lauf; $('haWeg').classList.toggle('voll', lauf && L.length > 6); setHtml($(lauf ? 'haWeg' : 'haPod'), buehne);
  if (haStand !== (haStand = lauf ? buehne : 'saal')) Halle.lay(); // Treppe neu malen und die Karten an ihre Stufen stellen
  if ($('halleList').querySelector('input:focus')) return; // beim Tippen nicht neu zeichnen
  setHtml($('halleList'), L.length ? '<ol class="hList">' + (lauf ? [wahl] : L).map(halleZeile).join('') + '</ol>' : alle && st === 'lädt' ? '<p></p>' : lauf ? '<p class="leer">Gerade läuft kein Nuzlocke-Run.</p>' : '<p class="leer">Noch kein Run dabei. Gewinne im Kampf unter Cardlocke einen Nuzlocke-Kampf, dann steht er hier.</p>');
  herPassen($('halleList'));
}
const halleZeige = t => { halleTab = t; halleAuf = null; renderHalle(); halleNamen(); if (t !== 'hier') halleLaden(); };
$('halleTabs').onclick = e => { const h = e.target.closest('[data-h]')?.dataset.h; if (h) halleZeige(h); };
$('halleInfo').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('neu' in b.dataset) halleLaden(); else halleZeige('hier'); };
$('halleList').onsubmit = ev => {
  ev.preventDefault(); const f = ev.target, n = nameRein(f.elements.n.value), e = (db.halle || []).find(x => x.id === f.dataset.id); if (!n || !e) return;
  e.name = n; e.neu = uid(); for (const s of db.sessions) if (s.cardlocke?.halle === e.id) s.cardlocke.name = n;
  nameMerken(n); save(); halleHoch(0); document.activeElement?.blur?.(); renderHalle();
};
$('halleList').onclick = e => {
  const sb = e.target.closest('[data-skt]'); if (sb) { const run = halleListe().find(x => x.id === sb.dataset.skt); if (run) halleSkt(run, sb); return; }
  const ib = e.target.closest('[data-ti]'); if (ib) {
    const box = ib.closest('.hBo'), run = halleListe().find(x => x.id === halleAuf), x = run && halleTi(run)[+ib.dataset.ti]; if (!x) return;
    for (const b of box.querySelectorAll('[data-ti]')) b.setAttribute('aria-pressed', String(b === ib)); box.querySelector('p').innerHTML = '<b>' + esc(halleTiN(x)) + '</b> ' + eff(clBoostDesc(x.b)); return;
  }
  const t = e.target.closest('[data-tot]'); if (t) { // Werte eines Gestorbenen unter seiner Reihe, immer nur eins offen
    const ul = t.closest('.hTot'), auf = t.getAttribute('aria-expanded') === 'true', run = halleListe().find(x => x.id === halleAuf), k = run && halleTotL(run)[+t.dataset.tot];
    ul.querySelector('.hTotI')?.remove(); for (const b of ul.querySelectorAll('[aria-expanded=true]')) b.setAttribute('aria-expanded', 'false');
    if (auf || !k) return;
    t.setAttribute('aria-expanded', 'true'); const li = document.createElement('li'); li.className = 'hTotI'; li.innerHTML = halleTotInfo(run, k); t.closest('li').after(li); herPassen(li); li.scrollIntoView({ block: 'nearest' }); return;
  }
  const id = e.target.closest('[data-run]')?.dataset.run || (e.target.closest('.hStrip') && e.target.closest('.hRun').querySelector('[data-run]').dataset.run); if (!id) return;
  halleAuf = halleAuf === id ? null : id; renderHalle();
  const b = [...$('halleList').querySelectorAll('[data-run]')].find(x => x.dataset.run === id); b.focus({ preventScroll: true }); if (b.getBoundingClientRect().top < 0) b.scrollIntoView({ block: 'start' });
};
$('haWeg').onclick = e => { const id = e.target.closest('[data-weg]')?.dataset.weg; if (!id) return; laufWahl = id; halleAuf = null; renderHalle(); $('haWeg').querySelector('[data-weg="' + CSS.escape(id) + '"]')?.focus({ preventScroll: true }); };
$('haPod').onclick = e => {
  const id = e.target.closest('[data-pod]')?.dataset.pod; if (!id) return; halleAuf = id; renderHalle();
  [...$('halleList').querySelectorAll('[data-run]')].find(x => x.dataset.run === id)?.closest('.hRun').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
for (const s of db.sessions) halleSkillNach(s); // Skilltrees älterer Runs nachtragen, damit auch andere sie sehen
if (db.halle?.some(e => e.neu && e.name)) halleHoch(4000); // vom letzten Mal übrig, z. B. ohne Netz gespielt
$('btnHalle').onclick = openHalle;

// ---------- Start ----------
const lastUse = s => Math.max(s.created || 0, s.scans.at(-1)?.t || 0);
// die zuletzt gezogenen verschiedenen Karten mit Bild, neueste zuerst
function lastPics(s, n) { const out = [], ids = new Set(); for (let i = s.scans.length - 1; i >= 0 && out.length < n; i--) { const id = s.scans[i].cardId, img = id && s.cards[id]?.img; if (img && !ids.has(id)) { ids.add(id); out.push(img); } } return out; }
// Top Hits: die wertvollsten Karten aus den Sets einer Session (Cardmarket-Trend), Vorschau solange noch keine Karte gescannt ist.
// Den Preis gibt es nur je Karte, darum fragt die App höchstens HIT_MAX aussichtsreiche ab: Secret Rares und Gallery-Karten zuerst, dann ex, V & Co. Gemerkt in s.hits = {t, img}.
const HIT_MAX = 60, HIT_N = 5, HIT_TAGE = 30, hitLauf = new Set();
const hitRang = (c, official, sub) => { const n = parseInt(c.localId, 10); return sub || !(n <= official) ? 2 : /[\s-](ex|gx|v|vmax|vstar|break)$|LV\.X|[☆★◇]/i.test(c.name) ? 1 : 0; };
async function topHits(s) { // Bildadressen, wertvollste zuerst; Fehler = kein Netz, später erneut
  const sets = await getSets(s.lang), order = Object.keys(sets); // neueste zuletzt
  let ids = setsOf(s).map(x => x.id).filter(id => sets[id]);
  if (!ids.length) ids = order.filter(id => !isPocket(id) && sets[id].official >= 60).slice(-1); // alle Sets: das neueste nehmen
  const wahl = new Set(ids);
  ids = expandSets(ids, sets).sort((a, b) => order.indexOf(b) - order.indexOf(a)).slice(0, 12);
  const je = Math.floor(HIT_MAX / ids.length), todo = [];
  for (const id of ids) {
    const d = await getJSON(API + s.lang + '/sets/' + encodeURIComponent(id)), sub = !wahl.has(id), off = d.cardCount?.official || 0;
    const list = (d.cards || []).map(c => ({ id: c.id, img: c.image || Bilder.basis(c.id, s.lang), r: hitRang(c, off, sub), n: parseInt(String(c.localId).replace(/^\D+/, ''), 10) || 0 })).filter(c => c.img);
    todo.push(...list.sort((a, b) => b.r - a.r || (a.r ? b.n - a.n : a.n - b.n)).slice(0, je)); // hinten im Set stehen die seltensten, in alten Sets vorne die Holos
  }
  let i = 0, fehler = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < todo.length) {
      const c = todo[i++];
      try { const cm = (await getJSON(API + s.lang + '/cards/' + encodeURIComponent(c.id))).pricing?.cardmarket || {}; c.eur = cm.trend ?? cm.avg ?? cm['trend-holo'] ?? cm['avg-holo'] ?? 0; } catch (e) { fehler++; }
    }
  }));
  if (fehler > todo.length / 2) throw new Error('Preise nicht erreichbar');
  const out = [];
  for (const c of todo.sort((a, b) => (b.eur || 0) - (a.eur || 0) || b.r - a.r)) {
    if (out.length === HIT_N) break;
    const { ok, url } = await Bilder.finden(c.img + '/low.webp');
    if (ok === 0) throw new Error('Bild nicht erreichbar');
    if (ok === 1) out.push(url);
  }
  return out;
}
async function ladeHits(list) { // eine Session nach der anderen, die Vorschau füllt sich nach und nach
  for (const s of list) {
    if (s.scans.length || hitLauf.has(s.id) || Date.now() - (s.hits?.t || 0) < HIT_TAGE * 864e5) continue;
    hitLauf.add(s.id);
    try { const img = await topHits(s); s.hits = { t: Date.now(), img }; save(); if ($('home').classList.contains('on')) renderHome(); }
    catch (e) { console.warn(e); } finally { hitLauf.delete(s.id); }
  }
}
const homeHits = () => ladeHits([...db.sessions].sort((a, b) => lastUse(b) - lastUse(a)));
const vorschau = (s, n) => s.scans.length ? lastPics(s, n) : (s.hits?.img || []).slice(0, n);
const nCards = s => s.scans.length + (s.scans.length === 1 ? ' Karte' : ' Karten');
// Startseite: Burg mit zwei Toren (menu.js). homeSel = gewählte Session, sonst die zuletzt benutzte
let homeSel = null;
const homeTop = () => db.sessions.find(s => s.id === homeSel) || [...db.sessions].sort((a, b) => lastUse(b) - lastUse(a))[0];
const homeRun = s => s?.cardlocke && s.cardlocke.phase !== 'over' ? s.cardlocke : null;
function renderHome() {
  const list = [...db.sessions].sort((a, b) => b.created - a.created), top = homeTop(), r = homeRun(top);
  const pics = top ? vorschau(top, 5) : [], fan = [...pics, ...Array(Math.max(0, 5 - pics.length)).fill('')], F = $('hmFan'), neu = top?.id || '-';
  // Fächer: neueste Karte in der Mitte, ältere abwechselnd rechts und links. Neu ausgeteilt wird nur beim Wechsel der Session
  if (F.dataset.id !== neu) { F.dataset.id = neu; F.className = ''; void F.offsetWidth; F.className = 'deal'; }
  setHtml(F, fan.map((src, i) => '<span class="hmK" style="--r:' + Math.ceil(i / 2) * (i % 2 ? 1 : -1) + ';--i:' + i + ';z-index:' + (9 - i) + '"><span>' + (src ? '<img alt="" src="' + esc(src) + '">' : '<span class="hmBk"></span>') + '</span></span>').join(''));
  setHtml($('hmWho'), top ? '<h2>' + esc(top.name) + '</h2><p>' + homeInfo(top) + '</p>' : '<h2>Deine erste Session</h2><p>Sie sammelt alle Karten, die ihr an einem Abend zieht.</p>');
  $('hmS').querySelector('small').textContent = !top ? 'Session starten' : top.scans.length ? 'Zur Übersicht' : 'Karten scannen';
  if (!r) setHtml($('hmC').querySelector('small'), top ? 'Neuer Run' : 'Session starten');
  if ($('home').classList.contains('on')) runVor(top); else runVorDraw();
  Menu.daten({ id: neu, stufe: r ? r.stage : 1, regal: top ? vorschau(top, 11) : [] });
  $('sessHead').hidden = list.length < 2; if (top) setTimeout(() => ArenaArt.vor(r?.arena || 'classic'), 1500); // Arena des Runs schon vor dem Betreten malen
  setHtml($('sessList'), list.filter(s => s !== top).map(s => { const p = vorschau(s, 1)[0], q = homeRun(s); return '<button type="button" class="hmSlot" data-wahl="' + esc(s.id) + '"><span class="imw">' + (p ? '<img alt="" loading="lazy" src="' + esc(p) + '">' : '<span class="back"></span>') + '</span><span class="grow"><b>' + esc(s.name) + '</b><small>' + homeInfo(s) + '</small></span>' + (q ? '<em>Stufe ' + q.stage + '</em>' : '') + '</button>'; }).join(''));
}
const homeInfo = s => nCards(s) + ', ' + fmtDate(s.created) + (isShared(s) ? ', gemeinsam' : '');
// Karten neben der Treppe: alle Rivalen und Arenaleiter, dazu Cynthia. Ohne Christoph, Henri und Flo (Wunsch des Nutzers), jedes Mal neu gemischt
{
  const ohne = ['christoph', 'henri', 'flo'], riv = Object.keys(CL.RIVAL_TALK).filter(k => !ohne.includes(k) && CL.rivalOf(k) && CL.rivalOf(k).rival !== false);
  const L = [...[...Object.values(CL.GYMS), ...Object.values(CL.GYMS2)].map(g => g.img), ...riv.map(k => TR_FULL[k] ? 'https://assets.tcgdex.net/de/' + TR_FULL[k] + '/low.webp' : CL.rivalOf(k).img), CL.CHAMPS.cynthia.img].filter(Boolean).map(u => u.replace('/high.webp', '/low.webp'));
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  Menu.trainer(L);
}
$('btnNew').onclick = () => sheet('newDlg', true);
$('sessList').onclick = e => {
  const b = e.target.closest('[data-wahl]'); if (!b) return;
  homeSel = b.dataset.wahl; renderHome(); window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('hmS').focus({ preventScroll: true });
};
function homeRein(i) { // 0 = Sammeln: Übersicht der Session, 1 = Cardlocke
  const s = homeTop(); if (!s) return sheet('newDlg', true);
  if (i && !runVorTipp(s)) return;
  Menu.rein(i, () => {
    cur = s; homeSel = s.id; who = ''; ensureWatch(s);
    if (i) { clHeim = true; return openCardlocke(); }
    renderRank(); show('rank'); loadCards(Object.keys(s.cards), s).then(() => { if (cur === s) renderRank(); });
  });
}
$('hmS').onclick = () => homeRein(0); $('hmC').onclick = () => homeRein(1);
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
    } finally { $('sGo').disabled = false; $('sGo').textContent = 'Session starten'; }
  }
  db.sessions.push(s); homeSel = s.id; save(); ladeHits([s]); $('sName').value = ''; sheet('newDlg', false);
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
$('jCancel').onclick = goHome;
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
// Erscheinungsjahr: Die Set-Liste von TCGdex enthält es nicht, deshalb steht es hier (aus der TCGdex-Datenbank, 27.12.2026).
// Neuere Sets fragt jahreLaden() einzeln ab und merkt sie sich.
const SET_JAHR = {};
for (const [j, ids] of Object.entries({ 1996: 'miscp', 1999: 'base1 base2 base3 basep wp', 2000: 'base4 base5 gym1 gym2 jumbo neo1', 2001: 'neo2 neo3 si1', 2002: 'bog ecard1 lc neo4 sp', 2003: 'ecard2 ecard3 ex1 ex2 ex3 np', 2004: 'ex4 ex5 ex5.5 ex6 ex7 pop1 tk-ex-latia tk-ex-latio', 2005: 'ex10 ex11 ex8 ex9 exu pop2', 2006: 'ex12 ex13 ex14 ex15 pop3 pop4 tk-ex-m tk-ex-p', 2007: 'dp1 dp2 dp3 dpp ex16 pop5 pop6 tk-dp-l tk-dp-m', 2008: 'dp4 dp5 dp6 dp7 pop7 pop8', 2009: 'pl1 pl2 pl3 pl4 pop9 ru1', 2010: 'hgss1 hgss2 hgss3 hgss4 hgssp tk-hs-g tk-hs-r', 2011: '2011bw bw1 bw2 bw3 bwp col1 tk-bw-e tk-bw-z', 2012: '2012bw bw4 bw5 bw6 bw7 dv1', 2013: '2013bw bw10 bw11 bw8 bw9 rc xy0 xyp', 2014: '2014xy tk-xy-b tk-xy-n tk-xy-sy tk-xy-w xy1 xy2 xy3 xy4 xya', 2015: '2015xy dc1 tk-xy-latia tk-xy-latio xy5 xy6 xy7 xy8', 2016: '2016xy g1 tk-xy-p tk-xy-su xy10 xy11 xy12 xy9', 2017: '2017sm sm1 sm2 sm3 sm3.5 sm4 smp tk-sm-l tk-sm-r', 2018: '2018sm 2018sm-fr sm5 sm6 sm7 sm7.5 sm8', 2019: '2019sm 2019sm-fr det1 sm10 sm11 sm115 sm12 sm9 sma swshp', 2020: 'fut2020 swsh1 swsh2 swsh3 swsh3.5 swsh4', 2021: '2021swsh cel25 cel25cc swsh4.5 swsh4.5sv swsh5 swsh6 swsh7 swsh8', 2022: '2022swsh swsh10 swsh10.5 swsh10tg swsh11 swsh11tg swsh12 swsh12tg swsh9 swsh9tg', 2023: '2023sv mfb sv01 sv02 sv03 sv03.5 sv04 sve svp swsh12.5 swsh12.5gg', 2024: '2024sv A1 A1a P-A sv04.5 sv05 sv06 sv06.5 sv07 sv08', 2025: 'A2 A2a A2b A3 A3a A3b A4 A4a B1 B1a me01 me02 mee mep sv08.5 sv09 sv10 sv10.5b sv10.5w', 2026: '30th 30th-c B2 B2a me02.5 me03 me04 me05 me06' })) for (const id of ids.split(' ')) SET_JAHR[id] = j;
try { for (const [id, j] of Object.entries(JSON.parse(localStorage.getItem(KEY + '.jahre') || '{}'))) SET_JAHR[id] ||= j; } catch (e) { }
async function jahreLaden(lang, map) {
  const neu = {};
  await Promise.all(Object.keys(map).filter(id => !SET_JAHR[id]).map(async id => {
    try { const j = /^\d{4}/.exec((await getJSON(API + lang + '/sets/' + encodeURIComponent(id))).releaseDate || '')?.[0]; if (j) neu[id] = SET_JAHR[id] = j; } catch (e) { }
  }));
  if (!Object.keys(neu).length) return;
  try { localStorage.setItem(KEY + '.jahre', JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY + '.jahre') || '{}'), ...neu })); } catch (e) { }
  if (setMapUI === map) renderSetList();
}
function setCountText(x) {
  const n = x.total || x.official;
  if (!n) return '';
  return x.total > x.official ? x.official + ' + ' + (x.total - x.official) + ' Secret' : n + ' Karten';
}
// Sets aus Pokémon Pocket (A1, A2a, B1, P-A …) stehen ganz unten hinter einem Reiter. Nur sie haben bei TCGdex Kürzel mit großem Anfangsbuchstaben.
const isPocket = id => /^([A-Z]\d+[a-z]?|P-[A-Z])$/.test(id);
let pocketOpen = false;
function renderSetList() {
  const q = Recog.norm($('setQ').value || '');
  const rows = Object.entries(setMapUI).reverse().filter(([id, x]) => !q || Recog.norm(x.name + ' ' + id).includes(q));
  const row = ([id, x]) => '<label class="setRow"><input type="checkbox" value="' + esc(id) + '"' + (pickedSets.has(id) ? ' checked' : '') + '><span>' + esc(x.name) + '</span><small>' + (SET_JAHR[id] ? '<b>' + SET_JAHR[id] + '</b>' : '') + setCountText(x) + '</small></label>';
  const pocket = rows.filter(([id]) => isPocket(id)), n = [...pickedSets.keys()].filter(isPocket).length;
  $('setList').innerHTML = rows.length ? rows.filter(([id]) => !isPocket(id)).map(row).join('') +
    (pocket.length ? '<button type="button" id="setPocket" aria-expanded="' + pocketOpen + '"><span>Pokémon Pocket</span><small>' + (q ? pocket.length + ' Treffer' : pocket.length + ' Sets') + (n ? ', ' + n + ' gewählt' : '') + '</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg></button>' +
      (pocketOpen ? pocket.map(row).join('') : '') : '')
    : '<p class="muted">Kein Set gefunden.</p>';
  $('setCount').textContent = pickedSets.size ? pickedSets.size + ' gewählt' : 'Keins gewählt = alle Sets';
}
$('setList').onchange = e => {
  const cb = e.target.closest('input[type=checkbox]'); if (!cb) return;
  if (cb.checked) pickedSets.set(cb.value, { id: cb.value, name: setMapUI[cb.value]?.name || cb.value }); else pickedSets.delete(cb.value);
  savePicked(); renderSetList();
};
$('setList').onclick = e => {
  if (!e.target.closest('#setPocket')) return;
  pocketOpen = !pocketOpen; renderSetList();
  $('setPocket').focus({ preventScroll: true });
  if (pocketOpen) $('setPocket').scrollIntoView({ block: 'start' });
};
$('setQ').oninput = renderSetList;
$('sSetBtn').onclick = () => { $('setQ').value = ''; pocketOpen = false; renderSetList(); $('setDlg').classList.add('on'); $('setList').scrollTop = 0; };
$('setDone').onclick = () => $('setDlg').classList.remove('on');
$('setClear').onclick = () => { pickedSets.clear(); savePicked(); renderSetList(); };
async function fillSets() {
  const lang = $('sLang').value;
  $('setList').innerHTML = '<p class="muted">Sets laden …</p>';
  try {
    setMapUI = await getSets(lang);
    for (const id of [...pickedSets.keys()]) if (!setMapUI[id]) pickedSets.delete(id); // andere Sprache
    savePicked(); renderSetList(); jahreLaden(lang, setMapUI);
  } catch (e) { setMapUI = {}; $('setList').innerHTML = '<p class="muted">Set-Liste nicht ladbar. Ohne Auswahl wird in allen Sets gesucht.</p>'; }
}
try { const last = localStorage.getItem(KEY + '.lang'); if (last) $('sLang').value = last; } catch (e) { }
$('sLang').onchange = () => { try { localStorage.setItem(KEY + '.lang', $('sLang').value); } catch (e) { } fillSets(); };
try { for (const x of JSON.parse(localStorage.getItem(KEY + '.sets') || '[]')) pickedSets.set(x.id, x); } catch (e) { }
setBtnText();
fillSets();
delete db.orden; // alte geräteweite Orden (vor Version 20) verwerfen
renderHome(); homeHits();
{ const code = new URLSearchParams(location.search).get('s'); if (code) { history.replaceState(null, '', location.pathname); startJoin(code.trim()); } }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
