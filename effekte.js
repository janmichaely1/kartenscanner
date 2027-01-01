// Effekte zum Antippen (Jans Wunsch, v667): Wörter wie „verbrennt“ oder „lähmt“ sind in den Texten dezent unterstrichen, ein Tipp erklärt sie in einem kleinen Fenster.
// mark(html) bekommt fertig maskierten Text (esc) und umschließt je Text das erste Wort jedes Effekts. Zahlen kommen aus battle.js (WERTE).
(function (root) {
  const W = (typeof module !== 'undefined' && module.exports ? require('./battle.js') : root.Battle).WERTE;
  const p = x => String(Math.round(x * 1000) / 10).replace('.', ',') + '\u00a0%', s = x => String(Math.round(x * 10) / 10).replace('.', ',') + '\u00a0s';
  // n Name, c Farbe, d Erklärung, w Wörter im Text (ganze Wörter, Groß- und Kleinschreibung zählt)
  const E = {
    schlaf: { n: 'Schlaf', c: '#a9b4ff', d: 'Bleibt stehen, greift nicht an, und Abklingzeiten laufen nicht weiter. Dauert ' + s(W.schlaf) + '. Ein Treffer weckt es auf, bei Flächen nur der erste. Gift und Verbrennung wecken nicht.', w: '[Ee]inschlafen|[Ss]chl(?:äft|afen|afend[a-z]*)|Schlaf' },
    brand: { n: 'Verbrennung', c: '#ff8a4a', d: 'Verliert ' + p(W.brand) + ' der max. KP pro Sekunde, ' + s(W.brandT) + ' lang, zusammen ' + p(W.brand * W.brandT) + '. Erneutes Verbrennen verlängert nur die Dauer.', w: '[Vv]erbr[ea]nn(?:t|te|ten|en|ung|ungen)|Brennende[nr]?|brennender(?= Gegner)|brenn(?:t|en)(?! der)|Brand' },
    gift: { n: 'Vergiftung', c: '#c07aff', d: 'Verliert ' + p(W.gift) + ' der max. KP pro Sekunde, ' + s(W.giftT) + ' lang, zusammen ' + p(W.gift * W.giftT) + '. Jede weitere Vergiftung kommt als Stapel dazu und macht noch einmal so viel Schaden.', w: '[Vv]ergift(?:et|ete|eten|en|ung)|Gift(?:\u00ad?stapel)?' },
    fluch: { n: 'Fluch', c: '#c9a0ff', d: 'Verliert 5\u00a0% der max. KP pro Sekunde, ' + s(W.fluchT) + ' lang, zusammen ' + 5 * W.fluchT + '\u00a0%. Die Prunusbeere und Reinigen heben ihn auf.', w: '[Vv]erflucht(?:e|en)?' },
    para: { n: 'Lähmung', c: '#ffe14d', d: 'Läuft ' + p(1 - W.paraTempo) + ' langsamer, und Abklingzeiten sind ' + p(W.paraCd - 1) + ' länger. Kann Geschossen nicht ausweichen. Dauert ' + s(W.paraT) + ', wenn nichts anderes dabeisteht.', w: '[Ll]ähm(?:t|en|ung)|[Gg]elähmt(?:e|en)?' },
    slow: { n: 'Verlangsamung', c: '#62b6ff', d: 'Läuft ' + p(1 - W.slowTempo) + ' langsamer. Dauert 4\u00a0s, wenn nichts anderes dabeisteht.', w: '[Vv]erlangsam(?:t|te|ten|en|ung)' },
    frost: { n: 'Einfrieren', c: '#9fe7ff', d: 'Kann sich nicht bewegen und nicht angreifen. Der kurze Frost, den Eis-Attacken beim Verlangsamen auslösen, hält nur am Platz fest.', w: '[Ee]infrieren|[Ee]ingefroren(?:e|en)?|[Ff]r(?:iert|ieren)' },
    conf: { n: 'Verwirrung', c: '#ff8fd0', d: 'Die nächste Attacke geht zu ' + p(W.conf) + ' daneben und trifft das Pokémon selbst mit halbem Schaden. Danach ist die Verwirrung vorbei.', w: '[Vv]erwirr(?:t|te|ten|en|ung)' },
    stun: { n: 'Betäubung', c: '#ffd84a', d: 'Kann sich nicht bewegen und nicht angreifen. Abklingzeiten laufen weiter.', w: '[Bb]etäub(?:t|te|ten|en|ung)' },
    fest: { n: 'Festhalten', c: '#8fd86a', d: 'Kann sich nicht bewegen, aber weiter angreifen.', w: '[Hh]ält (?:(?:[0-9,]+|nach der Betäubung noch [0-9,]+)[ \u00a0]s )?fest|[Ff]esthalten|Festgehaltene[nr]?|fest' },
    float: { n: 'Schweben', c: '#f5a3ff', d: 'Hängt hilflos in der Luft: kann sich nicht bewegen und nicht angreifen. Abklingzeiten laufen weiter.', w: 'Schwebende[nr]?|Schweben(?= dauert)|schweben(?! zu)|schwebt(?=[ \u00a0][0-9])|heben(?= Gegner)' },
    angst: { n: 'Angst', c: '#c9a0ff', d: 'Läuft vor dem Angreifer weg und greift so lange nicht an.', w: 'Angst|fliehen(?=[ \u00a0][0-9])' },
    knock: { n: 'Rückstoß', c: '#ffb27a', d: 'Wird vom Angreifer weggestoßen. Schwebende Pokémon bleiben, wo sie sind.', w: 'Rückstoß' },
    fling: { n: 'Wegschleudern', c: '#ff9a5c', d: W.fling.push + '-facher Rückstoß. Beim Aufprall auf ein Hindernis oder den Arenarand: ' + p(W.fling.dmg) + ' Schaden und ' + s(W.fling.stun) + ' betäubt.', w: 'Wegschleudern|wegzuschleudern|schleudert weg' },
    crit: { n: 'Volltreffer', c: '#ffcf3f', d: 'Macht ' + p(W.voll.dmg - 1) + ' mehr Schaden und verkürzt die Abklingzeit der Attacke um ' + s(W.voll.cd) + '.', w: 'Volltreffer(?:n|chance|-Chance|schaden)?' },
    bubble: { n: 'Projektilschild', c: '#8fe0ff', d: 'Blockt den nächsten Angriff ganz, auch Nahkampf. Danach platzt er und macht in der Nähe ' + p(W.platz) + ' Schaden.', w: 'Projektilschild(?:e|en)?' },
    steel: { n: 'Stahlpanzer', c: '#c3cede', d: 'Senkt erlittenen Schaden um ' + p(W.stahl) + '. Metall-Pokémon haben ihn in den ersten 4\u00a0s im Ring. Zählt mit einem Schild zusammen.', w: 'Stahlpanzer' },
    schild: { n: 'Schild', c: '#7fc4ff', d: 'Schützt vor Schaden. Der Schild aus Attacken senkt ihn meist um 30\u00a0%, Schilde mit KP fangen ihn ab, bis sie aufgebraucht sind.', w: 'Schild(?:e|en)?' },
    schub: { n: 'Temposchub', c: '#7dffb0', d: 'Läuft ' + p(W.schub.mul - 1) + ' schneller, ' + s(W.schub.dur) + ' lang.', w: 'Temposchub' },
    zust: { n: 'Zustände', c: '#e6bd62', d: 'Schlechte Effekte auf einem Pokémon, zum Beispiel Verbrennung, Gift, Lähmung, Verlangsamung, Einfrieren, Verwirrung, Betäubung und Angst.', w: 'Zust(?:and|ände|änden)' }
  };
  const K = Object.keys(E), RE = new RegExp('(^|[^A-Za-zÄÖÜäöüß-])(?:' + K.map(k => '(' + E[k].w + ')').join('|') + ')(?![A-Za-zÄÖÜäöüß])', 'g'); // ohne Lookbehind: ältere iPhones kennen es nicht
  function mark(html, ohne) { // ohne: Effekte, die hier nicht gemeint sind
    const da = new Set(ohne);
    return String(html ?? '').replace(RE, (m, vor, ...g) => { const i = g.slice(0, K.length).findIndex(x => x !== undefined), k = K[i]; if (da.has(k)) return m; da.add(k);
      return vor + '<dfn class="eff" role="button" tabindex="0" data-eff="' + k + '">' + g[i] + '</dfn>'; });
  }
  const api = { E, mark };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Effekte = api;
  // ---------- Mini-Fenster ----------
  let P = null, von = null; const SEL = '.eff:not([data-resi]),[data-effn]'; // data-effn, -effd, -effc: eigener Name, Text und Farbe (Lohn der Aufträge)
  const zu = fokus => { if (!P) return; P.remove(); P = null; if (fokus && von && von.isConnected) von.focus({ preventScroll: true }); von = null; };
  function zeig(b) {
    const D = b.dataset, e = D.effn ? { n: D.effn, d: D.effd, c: D.effc } : E[D.eff]; if (!e) return; if (von === b) return zu(); zu();
    P = document.createElement('div'); P.className = 'effP'; P.setAttribute('role', 'status'); P.style.setProperty('--c', e.c);
    const h = document.createElement('b'), t = document.createElement('p'); h.textContent = e.n; t.textContent = e.d; P.append(h, t); document.body.append(P); von = b;
    const R = b.getClientRects(), q = R[0] || b.getBoundingClientRect(), w = P.offsetWidth, H = P.offsetHeight, m = q.left + q.width / 2, x = Math.max(8, Math.min(innerWidth - w - 8, m - w / 2)), oben = q.top - H - 10;
    P.classList.toggle('unten', oben < 8); P.style.left = x + 'px'; P.style.top = (oben < 8 ? Math.min(q.bottom + 10, innerHeight - H - 8) : oben) + 'px'; P.style.setProperty('--x', Math.max(12, Math.min(w - 12, m - x)) + 'px');
  }
  // In der Fangphase, damit Knöpfe um das Wort herum nicht mit auslösen. Offenes Fenster: Der nächste Tipp schließt es nur (Klicks der KI gehen durch)
  document.addEventListener('click', e => {
    const b = e.target.closest?.(SEL); if (b) { e.stopPropagation(); e.preventDefault(); return zeig(b); }
    if (P && e.isTrusted) { e.stopPropagation(); e.preventDefault(); zu(); }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && P) { e.stopPropagation(); return zu(true); }
    const rz = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('dfn[data-resi]'); if (rz) { e.preventDefault(); return rz.click(); } // öffnet die Tafel der Resistenzen (app.js)
    const b = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.(SEL); if (b) { e.stopPropagation(); e.preventDefault(); zeig(b); }
  }, true);
  addEventListener('scroll', () => zu(), { capture: true, passive: true }); addEventListener('resize', () => zu());
})(typeof self !== 'undefined' ? self : this);
