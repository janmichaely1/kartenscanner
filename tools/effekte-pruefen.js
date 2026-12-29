// Prüft die antippbaren Effekte (effekte.js): richtige Wörter markiert, falsche nicht, Zahlen wie im Kampf: node tools/effekte-pruefen.js [liste zeigt alle Texte]
const B = require('../battle.js'), CL = require('../cardlocke.js'), S = require('../skills.js'), F = require('../effekte.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; console.log('FEHLER ' + t); } };
const kurz = t => F.mark(t).replace(/<dfn[^>]*data-eff="(\w+)">(.*?)<\/dfn>/g, '[$2|$1]');
const ist = (t, L) => { const m = [...kurz(t).matchAll(/\[[^|\]]+\|(\w+)\]/g)].map(x => x[1]).join(); ok(m === L, t + ': ' + (m || 'nichts') + ' statt ' + (L || 'nichts')); };
// Schlaf (kommt mit Traumfresser) und die übrigen Zustände
for (const [t, L] of [['Schläfert ein', ''], ['Gegner schläft ein', 'schlaf'], ['+50 % Schaden gegen Schlafende', 'schlaf'], ['50 %: Schlaf', 'schlaf'], ['Verbrennt immer', 'brand'], ['Lähmt 2 s', 'para'], ['Lähmfeld: 5 s', ''], ['Hält 1,5 s fest', 'fest'], ['Friert nach der Betäubung noch 2 s ein', 'frost,stun'],
  ['verwirrt und lähmt', 'conf,para'], ['Bis zu 2 Ringe schweben zu verschiedenen Gegnern', ''], ['Lässt Gegner 2 s schweben, dann Absturz', 'float'], ['Hieb mit brennender Klinge', ''], ['Mit Flammenmähne brennt der Boden', ''], ['Projektilschild', 'bubble'], ['Schildmeister', ''], ['Giftspitzen', ''], ['Gift, Gift, Gift', 'gift'], ['kein\u00a0Rückstoß', 'knock']]) ist(t, L);
// Markieren ändert den sichtbaren Text nie, und jeder Text mit einem Effekt-Schalter einer Attacke hat ein antippbares Wort
const T = new Set(), nackt = h => h.replace(/<[^>]*>/g, ''), alle = [...['ATTACKS', 'VAR'].flatMap(q => Object.entries(B[q]).flatMap(([k, L]) => L.map((d, i) => ({ k, tier: i + 1, ...d })))), ...Object.values(B.SIG)];
for (const d of alle) { const L = [...B.describe(d), ...B.brief(d, 99).fx], h = L.map(F.mark).join(); L.forEach(t => T.add(t)); for (const [f, k] of [['stun', 'stun'], ['stunFor', 'stun'], ['paraFix', 'para'], ['burnAlways', 'brand'], ['poisonAll', 'gift'], ['confuse', 'conf'], ['slow', 'slow'], ['root', 'fest'], ['bubble', 'bubble'], ['fear', 'angst'], ['floatFor', 'float'], ['levitate', 'float'], ['fling', 'fling'], ['boost', 'schub']]) if (d[f]) ok(h.includes('data-eff="' + k + '"'), d.n + ': ' + k + ' nicht markiert'); }
for (const L of [S.LIST, S.STD, S.NEUT, CL.ITEMS, CL.BOOSTS, CL.TRAINERS, CL.ELITE_RIVALS, CL.GYMS]) for (const x of Object.values(L)) for (const t of [x.d, x.fx]) if (t) T.add(t);
for (const t of T) { ok(nackt(F.mark(t)) === t, 'Text verändert: ' + t); if (process.argv[2] === 'liste') console.log(kurz(t)); }
for (const [k, e] of Object.entries(F.E)) ok(e.n && e.d && !/undefined|NaN/.test(e.d) && e.d.length < 190, k + ': Erklärung fehlt oder ist zu lang (' + e.d.length + ')');
console.log(bad ? bad + ' von ' + n + ' falsch' : 'Alles richtig (' + n + ' Prüfungen, ' + T.size + ' Texte)'); process.exit(bad ? 1 : 0);
