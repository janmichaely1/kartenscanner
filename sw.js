// Netz zuerst, Cache als Rückfall: Updates kommen sofort, offline startet die App trotzdem.
importScripts('bilder.js', 'legende.js'); // malt die Bilder verschmolzener LEGENDE-Karten
const C = 'kartenscanner-v851';
const SHELL = ['./', 'index.html', 'hud.css', 'archivo-hud.woff2', 'kanit-ansage.woff2', 'app.js', 'menu.js', 'halle.js', 'menu-grund.webp', 'recog.js', 'shared.js', 'orden.js', 'fit.js', 'typen.js', 'turm.js', 'johto.js', 'arenas.js', 'alter.js', 'schwaechen.js', 'skills.js', 'neue-attacken.js', 'trio.js', 'skilltree.js', 'grabung.js', 'schmiede.js', 'alph.js', 'fossil-daten.js', 'fossil.js', 'auftrag.js', 'skilltree-ui.js', 'arena-hd.js', 'arena-hd2.js', 'arena-hd3.js', 'arena-dorf.js', 'arena-burg.js', 'arena-eis.js', 'arena-wrack.js', 'arena-rose.js', 'arena-drache.js', 'arena-biome.js', 'arena-kanto.js', 'arena-wald.js', 'arena-hain.js', 'arena-insel.js', 'arena-strand.js', 'arena-schlucht.js', 'arena-turm.js', 'arena-himmel.js', 'arena-stadion.js', 'arena-tempel.js', 'arena-vulkan.js', 'arena-hoehle.js', 'arena-champion.js', 'arena-rocket.js', 'arena-riff.js', 'arena-hoenn.js', 'arena-verlies.js', 'arena-johto.js', 'arena-zornsee.js', 'arena-dukatia.js', 'arena-weg.js', 'arena-stiege.js', 'n.webp', 'reshiram.webp', 'zekrom.webp', 'arena-art.js', 'arena-worker.js', 'bilder.js', 'fokus.js', 'legende.js', 'feuer.js', 'pflanzen.js', 'pflanzen-bluete.webp', 'attack-fx.js', 'attack-fx2.js', 'attack-fx3.js', 'attack-fx4.js', 'battle.js', 'effekte.js', 'evo.js', 'turnier.js', 'beeren.js', 'clart.js', 'rad.js', 'evfx.js', 'jackpot.js', 'liga.js', 'safari.js', 'safari-bild.js', 'cardlocke.js', 'ki.js', 'ki-worker.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'christoph.webp', 'henri.webp', 'flo.webp', 'pokestory.css', 'ps-wesen.js', 'ps-daten.js', 'ps-kapitel1.js', 'ps-kapitel2.js', 'ps-szenen.js', 'pokestory.js', 'pokestory-ui.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (self.Legende && Legende.lesen(u.href)) return e.respondWith(Legende.antwort(e.request, C));
  // cache: 'no-cache' = immer beim Server nachfragen (GitHub Pages lässt sonst bis 10 Min. alte Dateien zu)
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
