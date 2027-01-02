// Gemeinsame Sessions über Firebase (Firestore + anonyme Anmeldung).
// Wird erst geladen, wenn eine gemeinsame Session gebraucht wird.
(function (root) {
  'use strict';
  const CFG = {
    apiKey: 'AIzaSyCdB-tpelvsTKNDqeTCNF0wClJCbVdzoKI',
    authDomain: 'kartenscanner-4eea1.firebaseapp.com',
    projectId: 'kartenscanner-4eea1',
    storageBucket: 'kartenscanner-4eea1.firebasestorage.app',
    messagingSenderId: '415699793915',
    appId: '1:415699793915:web:e628e83a9cddc44dd9bd5e'
  };
  const BASE = 'https://www.gstatic.com/firebasejs/10.14.1/';
  let ready = null, S = null, db = null, uid = null;
  const ZEIT = 14000, frist = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'zeit' }), ZEIT))]); // stockt das Netz: aufgeben, damit der nächste Versuch neu anfängt

  function init() {
    if (!ready) ready = (async () => {
      // Erst mit Zeitgrenze holen, dann aus dem Zwischenspeicher einbinden: Ein hängendes import() ließe sich bis zum Neustart der App nicht wiederholen
      const D = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'];
      await frist(Promise.all(D.map(f => fetch(BASE + f, AbortSignal.timeout ? { signal: AbortSignal.timeout(ZEIT + 500) } : {}).then(r => { if (!r.ok) throw { code: 'HTTP ' + r.status }; return r.arrayBuffer(); }))));
      const [app, auth, store] = await frist(Promise.all(D.map(f => import(BASE + f))));
      const a = app.initializeApp(CFG);
      try {
        // Offline-Speicher: Scans ohne Netz werden später automatisch hochgeladen
        db = store.initializeFirestore(a, { localCache: store.persistentLocalCache({ tabManager: store.persistentMultipleTabManager() }) });
      } catch (e) { db = store.getFirestore(a); }
      const au = auth.getAuth(a);
      uid = au.currentUser?.uid || (await frist(auth.signInAnonymously(au))).user.uid;
      S = store;
    })().catch(e => { ready = null; throw e; });
    return ready;
  }

  const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
  function newCode() {
    const r = crypto.getRandomValues(new Uint8Array(8));
    return [...r].map(x => ALPHA[x % ALPHA.length]).join('');
  }
  // Name als Dokument-ID (Groß/klein egal)
  const pkey = name => 'p_' + String(name).trim().toLowerCase().replace(/[\/\s.#$\[\]]+/g, '_').slice(0, 40);
  const ref = (...p) => S.doc(db, 'shared', ...p);
  const col = (...p) => S.collection(db, 'shared', ...p);
  const clean = o => JSON.parse(JSON.stringify(o)); // keine undefined-Werte

  async function create(meta, me) {
    await init();
    const code = newCode();
    await S.setDoc(ref(code), clean({ name: meta.name, lang: meta.lang, sets: meta.sets || [], created: Date.now(), owner: uid }));
    await S.setDoc(ref(code, 'players', pkey(me)), { name: me.trim(), uid, joined: Date.now() });
    return code;
  }
  async function info(code) {
    await init();
    const d = await S.getDoc(ref(code));
    if (!d.exists()) return null;
    const ps = await S.getDocs(col(code, 'players'));
    return { ...d.data(), players: ps.docs.map(x => x.data().name), mine: d.data().owner === uid };
  }
  async function join(code, me) {
    await init();
    await S.setDoc(ref(code, 'players', pkey(me)), { name: me.trim(), uid, joined: Date.now() });
  }
  // Live-Daten: onScans(liste), onPlayers(namen), onGone()
  function watch(code, h) {
    let stop = [], dead = false;
    init().then(() => {
      if (dead) return;
      stop.push(S.onSnapshot(col(code, 'scans'), snap => h.onScans(snap.docs.map(d => d.data())), e => h.onError?.(e)));
      stop.push(S.onSnapshot(col(code, 'players'), snap => h.onPlayers(snap.docs.map(d => d.data())), e => h.onError?.(e)));
      stop.push(S.onSnapshot(ref(code), d => { if (!d.exists() && !d.metadata?.fromCache) h.onGone?.(); }, e => h.onError?.(e)));
    }).catch(e => h.onError?.(e));
    return () => { dead = true; stop.forEach(f => f()); };
  }
  async function addScan(code, scan) { await init(); await S.setDoc(ref(code, 'scans', scan.id), clean({ ...scan, uid })); }
  // Ganzes Set auf einmal hinzufügen oder entfernen (Pakete zu 400)
  async function many(list, f) { await init(); for (let i = 0; i < list.length; i += 400) { const b = S.writeBatch(db); list.slice(i, i + 400).forEach(x => f(b, x)); await b.commit(); } }
  const addScans = (code, scans) => many(scans, (b, x) => b.set(ref(code, 'scans', x.id), clean({ ...x, uid })));
  const delScans = (code, ids) => many(ids, (b, id) => b.delete(ref(code, 'scans', id)));
  async function patchScan(code, id, fields) { await init(); await S.updateDoc(ref(code, 'scans', id), clean(fields)); }
  // Eigene Orden für die anderen sichtbar machen (im eigenen Spieler-Eintrag)
  async function setOrden(code, me, got) { await init(); await S.updateDoc(ref(code, 'players', pkey(me)), { orden: got, uid }); }
  async function delScan(code, id) { await init(); await S.deleteDoc(ref(code, 'scans', id)); }
  async function delSession(code) {
    await init();
    for (const sub of ['scans', 'players']) {
      const all = (await S.getDocs(col(code, sub))).docs;
      for (let i = 0; i < all.length; i += 400) {
        const b = S.writeBatch(db);
        all.slice(i, i + 400).forEach(d => b.delete(d.ref));
        await b.commit();
      }
    }
    await S.deleteDoc(ref(code));
  }

  // Ruhmeshalle über alle Geräte: ein fester Eintrag in „shared“, die Runs liegen in seinen „scans“ (so gelten die vorhandenen Regeln).
  const HALLE = 'ruhmeshalle';
  let halleDa = null;
  function halleInit() {
    if (!halleDa) halleDa = (async () => {
      await init();
      if ((await S.getDoc(ref(HALLE))).exists()) return;
      try { await S.setDoc(ref(HALLE), { name: 'Ruhmeshalle', created: Date.now(), owner: uid }); }
      catch (e) { if (!(await S.getDoc(ref(HALLE))).exists()) throw e; } // ein anderes Gerät war schneller
    })().catch(e => { halleDa = null; throw e; });
    return halleDa;
  }
  async function halleSetzen(e) { await halleInit(); await S.setDoc(ref(HALLE, 'scans', e.id), clean({ ...e, uid })); }
  async function halleTop(n) { await halleInit(); return (await S.getDocs(S.query(col(HALLE, 'scans'), S.where('stufe', '<=', 99999), S.orderBy('stufe', 'desc'), S.limit(n)))).docs.map(d => ({ ...d.data(), id: d.id })); }

  // Zuletzt gespielte Runs. Nur nach Zeit gefragt, damit kein eigener Index nötig ist; beendete sortiert die App aus
  async function halleNeueste(ab, n) { await halleInit(); return (await S.getDocs(S.query(col(HALLE, 'scans'), S.where('t', '>=', ab), S.orderBy('t', 'desc'), S.limit(n)))).docs.map(d => ({ ...d.data(), id: d.id })); }

  // Runs, in denen einer dieser Geister Pokémon besiegt hat (höchstens 30 IDs je Abfrage)
  async function halleGeister(ids) { if (!ids.length) return []; await halleInit(); return (await S.getDocs(S.query(col(HALLE, 'scans'), S.where('gIds', 'array-contains-any', ids.slice(0, 30)), S.limit(100)))).docs.map(d => ({ ...d.data(), id: d.id })); }
  // Globaler Tausch (gts.js): Anfragen an laufende Runs anderer Spieler, an = ID des Runs. Eigener fester Eintrag wie die Ruhmeshalle, aber ohne deren Sperre: Der Empfänger löscht, was er gesehen hat
  const TAUSCH = 'ruhmeshalle-tausch';
  let tauschDa = null;
  function tauschInit() {
    if (!tauschDa) tauschDa = (async () => {
      await init();
      if ((await S.getDoc(ref(TAUSCH))).exists()) return;
      try { await S.setDoc(ref(TAUSCH), { name: 'Globaler Tausch', created: Date.now(), owner: uid }); }
      catch (e) { if (!(await S.getDoc(ref(TAUSCH))).exists()) throw e; }
    })().catch(e => { tauschDa = null; throw e; });
    return tauschDa;
  }
  async function tauschSenden(q) { await tauschInit(); await S.setDoc(ref(TAUSCH, 'scans', q.id), clean({ ...q, uid })); }
  async function tauschFuer(run) { await tauschInit(); return (await S.getDocs(S.query(col(TAUSCH, 'scans'), S.where('an', '==', run), S.limit(20)))).docs.map(d => ({ ...d.data(), id: d.id })); }
  async function tauschWeg(id) { await tauschInit(); await S.deleteDoc(ref(TAUSCH, 'scans', id)); }
  root.Shared = { init, tauschSenden, tauschFuer, tauschWeg, halleGeister, halleSetzen, halleTop, halleNeueste, create, info, join, watch, addScan, addScans, patchScan, delScan, delScans, delSession, setOrden, pkey, get uid() { return uid; } };
})(self);
