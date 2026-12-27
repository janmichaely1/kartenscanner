// Prüft die Strafe für abgebrochene Kämpfe in Cardlocke (v482): node tools/abbruch-pruefen.js
const CL = require('../cardlocke.js'), assert = require('assert');
const m = (id, level) => ({ id, level }), foes = [{ id: 'g1', level: 7, moves: null }, { id: 'g2', level: 7, moves: null }];
const run = (mode, x) => ({ ...CL.newRun(mode), stage: 12, phase: 'fight', team: [m('a', 5), m('b', 1), m('c', 3)], bank: [m('d', 4)], ...x });
const lv = r => [...r.team, ...r.bank].map(x => x.id + x.level).join(' ');
const los = (r, ko, n) => { CL.fightLive(r, foes, n || r.team.length); r.live.ko.push(...ko); return JSON.parse(JSON.stringify(r)); }; // wie Schließen und Neuladen
let r = los(run('normal'), []), a = CL.abortFight(r);
assert.equal(lv(r), 'a4 b1 c2 d3'); assert.equal(a.down, 3); assert.deepEqual(r.foes, foes); assert.equal(r.phase, 'fight'); assert.equal(r.losses, 0); assert.equal(r.stage, 12);
assert.equal(CL.abortFight(r), null); assert.equal(lv(r), 'a4 b1 c2 d3'); // nur einmal je Abbruch
r = los(r, []); CL.abortFight(r); assert.equal(lv(r), 'a3 b1 c1 d2'); assert.equal(r.losses, 0); // jedes Mal wieder, nie eine Niederlage
r = los(run('normal'), ['a']); CL.abortFight(r); assert.equal(r.team.length, 3); // normal: K.o. gilt nur für den Kampf
r = los(run('nuzlocke'), ['a', 'a']); a = CL.abortFight(r); assert.equal(lv(r), 'b1 c2 d3'); assert.deepEqual(a.dead, ['a']); assert.equal(r.phase, 'fight');
r = los(run('nuzlocke'), ['a', 'b', 'c']); a = CL.abortFight(r); assert.equal(r.phase, 'over'); assert(a.over && !r.foes); assert.equal(r.team.length, 3); // Kampf war schon verloren
r = los(run('nuzlocke', { rival: { tr: 'larry', team: foes, n: 2, pick: ['a', 'd'] } }), ['a', 'd'], 2); CL.abortFight(r); assert.equal(r.phase, 'fight'); assert.equal(lv(r), 'b1 c2'); assert(!CL.gymReady(r)); // Kämpfer neu wählen
r = los(run('nuzlocke', { bank: [], rival: { tr: 'larry', team: foes, n: 3, pick: ['a', 'b', 'c'] } }), ['a', 'b', 'c']); CL.abortFight(r); assert.equal(r.phase, 'pick'); assert(!r.rival && !r.foes);
r = run('normal'); CL.fightLive(r, foes, 3); CL.fightDone(r); assert.equal(CL.abortFight(r), null); assert(!r.foes); // regulär beendet: keine Strafe
console.log('Alles in Ordnung.');
