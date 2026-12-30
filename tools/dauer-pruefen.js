// Prüft die Texte zu Schaden über Zeit (v714): Trefferzahl, Schaden je Treffer und Summe stimmen mit dem Kampf überein, wenn der Gegner die ganze Zeit darin steht: node tools/dauer-pruefen.js [liste zeigt alle Texte]
const B = require('../battle.js'), ST = require('../skilltree.js');
let bad = 0, n = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } }, z = x => +x.replace(',', '.');
const T = { fire: 'Fire', water: 'Water', ice: 'Water', grass: 'Grass', electric: 'Lightning', psychic: 'Psychic', fighting: 'Fighting', dark: 'Darkness', metal: 'Metal', dragon: 'Dragon', normal: 'Colorless', fairy: 'Fairy' };
const karte = (id, team, type, moves) => ({ id, name: 'Pidgey', en: 'Pidgey', type, hp: 900, dmg: 100, retreat: 1, weak: [], resist: [], rarEn: 'Common', stage: 'Basic', evolveFrom: '', stars: 0, team, ...(moves ? { moves } : {}) });
const alle = []; for (const [q, v] of [['ATTACKS', 0], ['VAR', 1]]) for (const k in B[q]) B[q][k].forEach((_, i) => alle.push({ k, tier: i + 1, v })); for (const v in B.SIG) alle.push({ k: B.SIG[v].k || 'normal', tier: B.SIG[v].tier || 3, v });
// Ein Einsatz: der Gegner wird in jedem Schritt an die Stelle ort(sim) gesetzt; zurück kommt der Grundschaden je Treffer in Anteilen des Kartenschadens
function einsatz(m, dt, ort) {
  const s = new B.Sim([karte('a', 'p', T[m.k], [m]), karte('b', 'e', 'Colorless')], ST.rng(5), { teams: true, arena: 'classic' }), [a, b] = s.slots, H = [];
  const still = () => { for (const f of [a, b]) { f.next = 1e9; for (const x of f.moves) x.next = 1e9; f.mspd = 0; f.kb = null; f.hp = f.maxHp; } };
  for (const f of [a, b]) f.enterT = -9; still(); [a.x, a.y] = s.clampXY((a.x + b.x) / 2, (a.y + b.y) / 2, 0.3); const x0 = a.x, y0 = a.y; b.x = x0 + 14; b.y = y0; a.tgt = b; b.tgt = a;
  const alt = s.hitUnit; s.hitUnit = function (p, f, base, d, o = {}) { if (p === a && f === b) H.push({ m: base / a.dmg, d, tick: !!o.tick, z: s.flaeche }); return alt.call(this, p, f, base, d, o); };
  s.launch(a, b, a.def); for (let i = 0; i < 14 / dt; i++) { still(); const p = ort(s, x0, y0); if (p) [b.x, b.y] = p; s.step(dt); s.events.length = 0; }
  return H;
}
const mitte = (s, x, y) => { const q = s.zones.find(q => !q.def.under && !q.attach) || s.zones.find(q => q.def.under); if (q && q.lane) return [q.lane.x + q.lane.ux * q.lane.L * 0.4, q.lane.y + q.lane.uy * q.lane.L * 0.4]; return q && !q.attach ? [q.x, q.y] : [x + 14, y]; };
for (const m of alle) {
  const d = { k: m.k, tier: m.tier, ...B.atk(m.k, m.tier, m.v) }, L = B.describe(d), kurz = B.brief(d);
  const Z = L.map(t => t.match(/is zu ([0-9]+) % Schaden in ([0-9,]+) s: ([0-9]+) Treffer mit je ([0-9,]+) %/)).filter(Boolean);
  ok(![...L, kurz.dmg, kurz.hit].some(t => /undefined|NaN|Infinity/.test(t)), d.n + ': ' + L.join(' · '));
  /* min3: Knuddler, 3 bis 5 Treffer */ const dauer = d.neu ? !!(d.tick || d.hits && !d.min3) : d.arch === 'rings' || d.arch === 'bonds' || d.arch === 'volcano' || (d.arch === 'zone' && !d.blades && !d.storm); ok(dauer === Z.length > 0, d.n + ': Angabe zur Dauer fehlt oder ist zu viel');
  if (process.argv[2] === 'liste' && (Z.length || ['multi', 'judgment', 'boom'].includes(d.arch) || d.storm || d.blades || d.hops || d.volley || d.salvo || d.claw)) console.log(d.n + '\n   ' + L.slice(0, 3).join(' · ') + '\n   kurz: ' + kurz.hit + ' | ' + kurz.dmg);
  if (!Z.length) continue;
  for (const dt of [1 / 60, 1 / 30, 0.05]) for (let j = 0; j < Z.length; j++) {
    const [, sum, , zahl, je] = Z[j].map(z);
    // Schattenfesseln: erst mitten auf einem Strahl, dann mitten im Feld
    const ort = d.arch === 'bonds' ? s => { const q = s.bonds[0]; if (!q) return null; const P = q.pts; return j ? [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3] : [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2]; } : mitte;
    let H = einsatz(m, dt, ort).filter(h => h.tick || (!d.neu && h.z && h.z.def)); // neue Attacken: Treffer über Zeit tragen immer tick if (d.swarm) { const erst = H[0] && H[0].z; H = H.filter(h => h.z === erst); }
    ok(H.length === zahl, d.n + ' (Schritt ' + dt.toFixed(3) + '): Text sagt ' + zahl + ' Treffer, im Kampf ' + H.length);
    if (H.length) { ok(Math.abs(H[0].m * 100 - je) < 0.06, d.n + ': Text sagt je ' + je + ' %, im Kampf ' + (H[0].m * 100).toFixed(2)); ok(Math.abs(H.reduce((q, h) => q + h.m, 0) * 100 - sum) < 0.6, d.n + ': Summe ' + sum + ' %, im Kampf ' + (H.reduce((q, h) => q + h.m, 0) * 100).toFixed(1)); }
  }
}
console.log(bad ? bad + ' von ' + n + ' falsch' : 'Alles richtig (' + n + ' Prüfungen)'); process.exit(bad ? 1 : 0);
