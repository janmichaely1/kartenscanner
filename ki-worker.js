// Rechnet die Probekämpfe der KI im Hintergrund, damit Bild und Bedienung flüssig bleiben. Lädt dieselben Dateien wie die Seite.
self.onmessage = e => {
  const d = e.data;
  if (d.load) { importScripts(...d.load); return; }
  self.postMessage({ id: d.id, res: self.KI.rechne(d.job) });
};
