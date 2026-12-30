// Prüft die ergänzten Schwächen und Resistenzen (schwaechen.js): node tools/schwaechen-pruefen.js
// Mit --netz zusätzlich: welche Karten in den Sets dort noch ohne Schwäche sind (TCGdex, neue Sets so nachsehen)
const assert = require('assert'), S = require('../schwaechen.js'), B = require('../battle.js'), CL = require('../cardlocke.js');
const karte = (id, x) => ({ id, name: 'X', en: 'X', type: 'Colorless', hp: 100, dmg: 50, retreat: 1, weak: [], resist: [], rarEn: 'Common', ...x });
const ist = (c, weak, resist) => { assert.deepEqual(c.weak, weak, c.id); assert.deepEqual(c.resist, resist, c.id); };
// Pool-Karte (sarFix) und Kämpfer (makeFighter, auch mit Cardlocke-Kennung) bekommen die Werte
for (const [id, w, r] of [['swsh11-001', ['Fire'], []], ['swsh11tg-TG03', ['Water'], []], ['swsh11tg-TG06', ['Darkness'], ['Fighting']], ['sv10.5b-001', ['Fire'], []], ['sv10.5w-062', ['Grass'], []], ['svp-207', ['Fire'], ['Grass']], ['2015xy-10', ['Metal'], ['Darkness']], ['30th-c-019', ['Fighting', 'Psychic'], []]]) {
  ist(B.sarFix(karte(id)), w, r); ist(B.makeFighter({ ...karte('p0:' + id), cid: id }), w, r); ist(B.makeFighter(karte(id)), w, r);
}
// Gedruckt ohne Schwäche bleibt ohne, vorhandene Werte bleiben unverändert
for (const id of ['swsh11-131', 'sm2-60', 'base3-5', 'swsh7-110']) ist(B.sarFix(karte(id)), [], []);
ist(B.sarFix(karte('swsh11-001', { weak: ['Water'], resist: ['Metal'] })), ['Water'], ['Metal']);
// Wirkt im Kampf: Feuer macht gegen Myrapla 50 % mehr Schaden
{ const hit = (type, id) => { const s = new B.Sim([{ ...karte('a', { type }), team: 'p' }, { ...karte(id, { hp: 900 }), team: 'e' }], () => 0.5, { teams: true }), [a, b] = ['p', 'e'].map(t => s.alive().find(f => f.team === t)), v = b.hp; s.hitUnit(a, b, 100, a.def, { quiet: true }); return v - b.hp; };
  const neutral = hit('Fire', 'swsh11-131'); assert(neutral > 0); assert(Math.abs(hit('Fire', 'swsh11-001') / neutral - 1.5) < 0.03, 'Schwäche'); }
assert(CL && Object.keys(S.FEHLT).length >= 12);
if (process.argv.includes('--netz')) (async () => {
  for (const s in S.FEHLT) {
    const r = await fetch('https://api.tcgdex.net/v2/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: 'query($i:ID){cards(filters:{id:$i},pagination:{page:1,itemsPerPage:1000}){id name category types weaknesses{type}}}', variables: { i: s + '-' } }) });
    const L = (await r.json()).data.cards.filter(c => c.id.startsWith(s + '-') && /^pok/i.test(c.category)), leer = L.filter(c => !c.weaknesses?.length), rest = leer.filter(c => !S.von(c.id));
    console.log(s, L.length + ' Pokémon, im Datensatz leer: ' + leer.length + ', ergänzt: ' + (leer.length - rest.length) + ', weiter ohne: ' + (rest.map(c => c.id + ' ' + c.name + ' (' + c.types + ')').join(', ') || 'keine'));
  }
})();
console.log('Alles richtig');
