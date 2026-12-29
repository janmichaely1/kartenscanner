// Malt Arena-Hintergründe im Voraus, während die Seite flüssig weiterläuft (v609). Lädt dieselben Dateien wie die Seite; das Ergebnis geht fertig an arena-art.js.
self.document = { createElement: () => new OffscreenCanvas(1, 1) };
self.onmessage = e => {
  const d = e.data;
  if (d.load) { importScripts(...d.load); return; }
  let bild = null; try { bild = self.ArenaHD.bg(d.id).transferToImageBitmap(); } catch (x) { }
  self.postMessage({ id: d.id, bild }, bild ? [bild] : []);
};
