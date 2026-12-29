// Prüft die Teams der Top 4 vor und nach dem ersten Champion (v673): node tools/top4-pruefen.js
const B = require('../battle.js'), CL = require('../cardlocke.js'), OR = require('../orden.js'), ST = require('../skilltree.js'), TY = require('../typen.js');
let n = 0, bad = 0; const ok = (x, t) => { n++; if (!x) { bad++; if (bad < 20) console.log('FEHLER ' + t); } };
const T = ['Fire', 'Water', 'Grass', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Colorless', 'Dragon', 'Fairy'];
const NAM = ['Pidgey', 'Rattata', 'Ekans', 'Pikachu', 'Sandshrew', 'Vulpix', 'Zubat', 'Oddish', 'Paras', 'Diglett', 'Meowth', 'Psyduck', 'Mankey', 'Growlithe', 'Poliwag', 'Abra', 'Machop', 'Geodude', 'Ponyta', 'Slowpoke'], LEG = ['Mewtwo', 'Lugia', 'Rayquaza ex', "Ethan's Ho-Oh ex"];
const karte = (id, en, type, i) => ({ id, name: en, en, type, hp: 60 + i * 12, dmg: 30 + i * 9, retreat: 1, weak: [], resist: [], rarEn: 'Rare', stage: 'Basic', evolveFrom: '', stars: 0, ex: / ex$/.test(en) });
const sets = (je, leg) => { const P = {}; T.forEach((t, k) => { for (let i = 0; i < je; i++) P[t + i] = karte(t + i, NAM[i], t, i * 20 / je + k / 11); LEG.slice(0, leg).forEach((en, i) => P[t + 'L' + i] = karte(t + 'L' + i, en, t, 8 + i * 5)); }); return CL.rank(CL.markEvo(P)); };
const team = (R, k, champs, s) => { const r = { ...CL.newRun('nuzlocke'), stage: 200, wins: 199, champs }; r.team = [{ id: 'x', level: 1 }]; r.gym = { top: k, n: 5, pick: [] }; const c = Object.fromEntries(R.map(x => [x.id, x])); return CL.gymTeam(r, R, ST.rng(s)).map(e => ({ ...c[e.id], lv: e.level, mv: (e.moves || []).length })); };
const G = sets(20, 4), K = sets(3, 4); let spaetLeg = 0, spaetTop = 0;
for (const k in CL.TOP4) for (let s = 1; s <= 60; s++) {
  const a = team(G, k, undefined, s), b = team(G, k, ['cynthia'], s), art = L => new Set(L.map(x => B.fitKey(x.en))).size;
  ok(a.length === 5 && art(a) === 5, k + ': 5 verschiedene Pokémon'); ok(!a.some(x => OR.legendOf(x.en)), k + ': legendär vor dem ersten Champion'); ok(a.every(x => x.rank <= 0.9), k + ': eine der stärksten 10 % vor dem ersten Champion');
  const ty = CL.TOP4[k].type, sp = B.TYPE_KEY[ty] === 'metal' ? 'steel' : B.TYPE_KEY[ty]; ok(a.every(x => x.type === ty || TY.von(x.en, B.fitKey).includes(sp)), k + ': falscher Typ'); ok(b.length === 5, k + ': 5 Pokémon nach dem Champion');
  spaetLeg += b.some(x => OR.legendOf(x.en)); spaetTop += b.some(x => x.rank > 0.9);
  const c = team(K, k, [], s); ok(c.length === 5 && art(c) === 5 && c.filter(x => OR.legendOf(x.en)).length === 2, k + ': kleine Sets, nur auffüllen, was fehlt'); // 3 normale, 4 legendäre je Typ
}
ok(spaetLeg > 0 && spaetTop > 0, 'nach dem ersten Champion kommen legendäre und stärkste Karten wieder vor');
console.log(n - bad + ' von ' + n + ' Prüfungen bestanden'); process.exit(bad ? 1 : 0);
