// Gegner-Level in Kanto (Jan, 01.01.2027): normale Gegner steigen 5 % schneller, Arenaleiter, Top 4 und Champion haben je Pokémon ein Level weniger als in v867. Johto und Hoenn bleiben
// node tools/kanto-level-pruefen.js [Ordner mit altem Stand, z. B. git archive von v867]
const assert = require('assert'), CL = require('../cardlocke.js'), ALT = process.argv[2] && require(require('path').resolve(process.argv[2], 'cardlocke.js'));
const seed = n => () => (n = (n * 16807) % 2147483647) / 2147483647, TY = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Dragon', 'Fairy', 'Colorless'], karten = {};
for (let i = 0; i < 330; i++) karten['x-' + i] = { id: 'x-' + i, name: 'Karte' + String.fromCharCode(97 + i % 26, 97 + Math.floor(i / 26)), en: 'Karte' + String.fromCharCode(97 + i % 26, 97 + Math.floor(i / 26)), img: 'x', type: TY[i % 11], hp: 60 + i % 90, dmg: 20 + i % 120, atk: 'A', retreat: i % 4, weak: [], resist: [], stage: 'Basic', stars: 0 };
const R = CL.rank(karten), run = (stage, gym, x) => ({ ...CL.newRun('nuzlocke'), stage, wins: stage - 1, team: [], bank: [], champs: [], gym: { n: 5, pick: [], ...gym }, ...x });
const G = [{ type: 'Fire' }, ...Object.keys(CL.GYMS2).map(who => ({ who, type: CL.GYMS2[who].type })), ...Object.keys(CL.TOP4).map(top => ({ top })), ...Object.keys(CL.CHAMPS).map(champ => ({ champ }))], lv = (C, s, g, x, n) => C.gymTeam(run(s, g, x), C.rank(karten), seed(n)).map(m => m.level);
// Kurve: v867 stieg ab Stufe 25 um 0,95 / (6,4 / 1,5) je Stufe, ab 100 um 20 % schneller
const roh = s => s < 25 ? 1 : 1 + (s - 25 + Math.max(0, s - 100) * 0.2) * 1.5 / 6.4;
for (let s = 1; s <= 500; s++) { assert.equal(CL.curve(s, run(s)).lvl, Math.floor(roh(s) + 1e-9), 'Kanto Stufe ' + s); if (ALT) for (const reg of [2, 3]) { const x = { region: reg, regAb: 200, regLv: 23 }; assert.equal(CL.curve(200 + s, run(200 + s, {}, x)).lvl, ALT.curve(200 + s, run(200 + s, {}, x)).lvl); } }
const alt = s => Math.floor(1 + (roh(s) - 1) * 0.95 + 1e-9); let n = 0;
for (const s of [30, 100, 150, 214, 300]) for (const champ in CL.CHAMPS) assert(lv(CL, s, { champ }, {}, 7).every(l => l === Math.max(alt(s) + 2, Math.round(alt(s) * 0.95 * 1.4)) - 1), champ + s);
if (ALT) for (const s of [5, 30, 100, 150, 214, 300]) for (const g of G) { const A = lv(ALT, s, g, {}, 9), N = lv(CL, s, g, {}, 9); assert(A.length); assert.deepEqual(N, A.map(l => Math.max(1, l - 1)), JSON.stringify(g) + s); n++; for (const reg of [2, 3]) { const x = { region: reg, regAb: 100, regLv: 9 }; assert.deepEqual(lv(CL, s + 100, g, x, 9), lv(ALT, s + 100, g, x, 9)); } }
console.log('ok', n, 'Teams mit v867 verglichen');
