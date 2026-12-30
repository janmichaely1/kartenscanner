// Prüft das Level der Elite-Pokémon (50 % über dem höchsten Pokémon des Spielers): node tools/elite-pruefen.js
const CL = require('../cardlocke.js'), assert = require('assert');
const karten = Array.from({ length: 40 }, (_, i) => ({ id: 'k' + i, name: 'K' + i, type: ['Fire', 'Water', 'Grass'][i % 3], hp: 60 + i * 5, dmg: 20 + i * 5, stage: 'Basic' }));
const M = (id, level) => ({ id, level, moves: [null] }), lauf = x => ({ ...CL.newRun('normal'), stage: 75, wins: 74, phase: 'fight', elite: true, team: [M('k0', 8), M('k1', 20)], bank: [], ...x });
const lv = r => { const L = CL.enemies(r, karten, Math.random); assert.equal(L.length, 1); assert(L[0].elite && L[0].hpMul === 4); assert.equal(L[0].level, CL.eliteLevel(r), 'Anzeige und Kampf gleich'); return L[0].level; };
assert.equal(lv(lauf()), 30);
for (const stage of [20, 100, 300]) assert.equal(lv(lauf({ stage })), 30, 'hängt nicht mehr an der Stufe');
assert.equal(lv(lauf({ bank: [M('k2', 40)] })), 60, 'Pokéball zählt');
assert.equal(lv(lauf({ daycare: [{ m: M('k3', 50) }] })), 75, 'Pension zählt');
assert.equal(lv(lauf({ zerr: { m: M('k4', 30) } })), 45, 'Zerrwelt zählt');
assert.equal(lv(lauf({ team: [M('k0', 7)] })), 11, 'gerundet'); assert.equal(lv(lauf({ team: [M('k0', 1)] })), 2);
assert.equal(CL.enemies(lauf({ elite: false }), karten, Math.random)[0].level, CL.curve(75).lvl, 'normale Gegner wie bisher');
console.log('Elite-Level: alles in Ordnung');
