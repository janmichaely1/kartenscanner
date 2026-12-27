// Pokestory: Oberfläche. Regeln und Texte kommen aus pokestory.js, die App reicht ihre Werkzeuge über init() herein.
(function (root) {
  'use strict';
  const S = root.Pokestory, $ = id => document.getElementById(id);
  const TON = { start: 170, dieb: 75, versch: 285, fluch: 130, belag: 35, verrat: 15, sage: 205, seuche: 105, turnier: 55, erbe: 310, karawane: 65, traum: 345, pakt: 255 };
  const I = {
    zurueck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    beutel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7c-4 3-5 7-4 10 .7 2.400 3 3 8 3s7.300-.6 8-3c1-3 0-7-4-10M8 7h8M9 7L7.500 3.500c3-1 6-1 9 0L15 7"/></svg>',
    ball: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.500c-3 0-5.500 2.600-5.500 5 0 1.800 1.300 2.500 2.700 2.500 1.100 0 1.700-.5 2.800-.5s1.700.5 2.800.5c1.400 0 2.700-.7 2.700-2.500 0-2.400-2.500-5-5.500-5z"/><ellipse cx="5.200" cy="11.500" rx="1.500" ry="2.100"/><ellipse cx="9.300" cy="6.500" rx="1.600" ry="2.300"/><ellipse cx="14.700" cy="6.500" rx="1.600" ry="2.300"/><ellipse cx="18.800" cy="11.500" rx="1.500" ry="2.100"/></svg>',
    ziel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h11v13.500a2.500 2.500 0 0 0 2.500 2.500H8.500A2.500 2.500 0 0 1 6 17.500zM17 14h4v3.500a2.500 2.500 0 0 1-2 2.450M9 8h5M9 11.500h5"/></svg>'
  };
  let A = null, blatt = null, lad = null, sperre = false;
  const esc = s => A.esc(s), hoch = u => root.Bilder ? root.Bilder.gross(u) : String(u || '').replace(/\/low\.webp$/, '/high.webp');
  const portrait = (p, g) => `<span class="psP${g ? ' gross' : ''}" style="background-image:url('${esc(p.img)}')" aria-hidden="true"></span>`;
  const zustand = p => ['wohlauf', 'angeschlagen', 'verletzt', 'am Ende der Kräfte'][p.z] || 'wohlauf';
  const naehe = p => p.v < 0 ? 'misstraut dir' : ['kennt dich kaum', 'geht mit dir', 'verlässt sich auf dich', 'vertraut dir', 'ist dir treu', 'würde alles für dich tun'][Math.min(5, p.v)];
  const st = () => A.cur?.pokestory || null;

  // ---------- Vorrat an Wesen aus den Sets der Session ----------
  let vorrat = [], vorratFuer = null, vorratN = 0;
  function pool() {
    const s = A.cur, P = A.pool(s) || {}, ids = A.ids(s) || Object.keys(P), n = ids.length + ':' + s.scans.length;
    if (vorratFuer === s && vorratN === n && vorrat.length) return vorrat;
    const scan = {}; for (const x of s.scans) if (x.cardId) scan[x.cardId] = (scan[x.cardId] || 0) + 1;
    vorrat = ids.map(id => P[id]).filter(c => c && !c.skip && c.ik !== -1 && c.img).map(c => S.wesenVon(c, scan[c.id])).filter(Boolean);
    if (lad?.fertig) { vorratFuer = s; vorratN = n; }
    return vorrat;
  }

  // ---------- Öffnen und schließen ----------
  // Eigenes Passwort, zusätzlich zur Sperre der App (nur Sichtschutz); wird wie dort einmal je Gerät abgefragt
  const PW_HASH = '49d180ecf56132819571bf39d9b7b342522a2ac6d23c1418d3338251bfe469c8', PW_KEY = 'kartenscanner.v1.unlockPs';
  function offen() { try { return localStorage.getItem(PW_KEY) === PW_HASH; } catch (e) { return false; } }
  function sperrseite() {
    A.zeige('ps'); $('psLeiste').hidden = true; $('psTitel').textContent = ''; $('psSeite').classList.remove('alt');
    $('psSeite').innerHTML = `<form id="psStart" autocomplete="off"><h2>Pokestory</h2><p>Dieser Modus hat ein eigenes Passwort.</p>
      <label for="psPw">Passwort</label><input id="psPw" type="password" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go">
      <p id="psPwErr" role="alert" style="min-height:1.45em;margin:10px 0 0"></p><button class="psKnopf haupt" type="submit">Öffnen</button></form>`;
    $('psStart').onsubmit = async e => {
      e.preventDefault(); const f = $('psPw'), ok = await A.pwHash(f.value) === PW_HASH; if (!f.isConnected) return;
      if (!ok) { $('psPwErr').textContent = 'Falsches Passwort.'; f.select(); return; }
      try { localStorage.setItem(PW_KEY, PW_HASH); } catch (e) { } oeffne(true);
    };
    $('psPw').focus();
  }
  function oeffne(frei) {
    if (frei !== true && !offen()) return sperrseite();
    const s = A.cur; if (!s) return;
    blatt = null; sperre = false; vorratFuer = null; lad = { fertig: false, text: '' };
    A.zeige('ps'); $('psBlatt').hidden = true; zeichne(true);
    let letzt = 0;
    A.lade(s, (d, n) => {
      lad.text = d < n ? Math.round(d / n * 100) + ' %' : ''; const t = Date.now(); if (t - letzt < 700 && d < n) return; letzt = t;
      if (A.cur === s && !s.pokestory && $('ps').classList.contains('on')) startBereit();
    }).then(ids => { lad.fertig = true; if (!ids.length) lad.leer = true; }).catch(() => { lad.fertig = true; lad.fehler = true; })
      .finally(() => { if (A.cur === s && $('ps').classList.contains('on')) { if (s.pokestory) S.entwicklung(s.pokestory, pool()); else startBereit(); } });
  }
  function schliesse() { A.stopp(); A.menue(); }

  // ---------- Start ----------
  function start() {
    $('ps').style.setProperty('--h', TON.start); $('psTitel').textContent = ''; $('psLeiste').hidden = true;
    $('psSeite').innerHTML = `<div id="psStart"><h2>Pokestory</h2><p>Eine Welt aus Burgen, Flüchen und alten Versprechen, die sich jede deiner Entscheidungen merkt.</p>
      <label for="psName">Wie heißt du?</label><input id="psName" maxlength="24" autocomplete="off" autocapitalize="words" enterkeyhint="go">
      <button id="psLos" class="psKnopf haupt" disabled>Aufbrechen</button><p id="psInfo" class="muted" aria-live="polite" style="margin-top:14px"></p></div>`;
    try { $('psName').value = localStorage.getItem('kartenscanner.v1.me') || ''; } catch (e) { }
    $('psName').oninput = startBereit; $('psName').onkeydown = e => { if (e.key === 'Enter' && !$('psLos').disabled) los(); };
    $('psLos').onclick = los; startBereit();
  }
  function startBereit() {
    const b = $('psLos'); if (!b) return; const n = new Set(pool().map(p => p.dex)).size, genug = n >= 25 || (lad.fertig && n >= 6);
    b.disabled = !genug || !$('psName').value.trim();
    $('psInfo').textContent = genug ? '' : lad.leer ? 'Diese Session hat noch keine Sets. Wähle Sets aus oder scanne etwas, dann füllt sich die Welt.' : lad.fehler ? 'Die Welt lässt sich gerade nicht laden. Prüfe dein Internet und öffne Pokestory noch einmal.' : lad.fertig ? 'Hier leben zu wenige Wesen für eine Geschichte. Nimm ein weiteres Set in die Session auf.' : 'Die Welt füllt sich mit Leben … ' + (lad.text || '');
  }
  function los() { A.cur.pokestory = S.neu($('psName').value, pool()); A.sichern(); zeichne(true); }

  // ---------- Szene ----------
  function zeichne(neu) {
    const g = st(); if (!g) return start();
    const z = g.szene, k = g.kap; $('ps').style.setProperty('--h', TON[k.art] ?? 170);
    $('psTitel').textContent = z.kopf || !g.nr ? '' : k.titel; $('psLeiste').hidden = false;
    // Was in diesem Kapitel schon erzählt wurde, bleibt darüber stehen; der neue Abschnitt beginnt mit der eigenen Entscheidung
    const alt = z.kopf ? [] : g.verlauf || []; let h = z.folge ? `<p>${esc(z.folge)}</p>` : '';
    if (z.kopf) h += `<header class="psKap"><span>Kapitel ${g.nr}</span><h2>${esc(k.titel)}</h2></header>`;
    if (z.img) h += `<div class="psBild"><img src="${esc(hoch(z.img.img))}" alt="${esc(z.img.name)}"></div>`;
    h += z.text.map(t => `<p>${esc(t)}</p>`).join('');
    h += '<div id="psWahl">' + z.opts.map((o, i) => {
      const w = o.zeig === 'w' ? g.team.find(p => p.u === o.w) : o.p; // erster Partner: Bild am Knopf
      return `<button data-i="${i}">${w ? portrait(w, !!o.p) : o.zeig === 'i' ? `<span class="psD">${I.beutel}</span>` : ''}<span>${esc(o.l)}</span></button>`;
    }).join('') + '</div>';
    const seite = $('psSeite'); seite.classList.toggle('alt', alt.length > 0);
    seite.innerHTML = `<div id="psText" lang="de">${alt.length ? `<div id="psAlt">${alt.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}<div id="psNeu"${neu ? ' class="neu"' : ''}>${h}</div></div>`;
    const im = $('psSeite').querySelector('.psBild img'); if (im) im.onerror = () => { if (im.src.endsWith('/high.webp')) im.src = z.img.img; else im.parentNode.remove(); };
    $('psNeu').style.minHeight = alt.length ? seite.clientHeight - 40 + 'px' : ''; seite.scrollTop = alt.length ? $('psNeu').offsetTop - seite.offsetTop - 40 : 0;
  }
  function waehle(i, b) {
    if (sperre) return; const g = st(); if (!g) return; const p = pool(); if (p.length < 6) { $('psTitel').textContent = 'Die Welt füllt sich noch …'; return; } sperre = true; b?.classList.add('an');
    const vor = g.beutel.length + '|' + g.team.map(x => x.u + ':' + x.z).join();
    setTimeout(() => {
      try { S.waehle(g, i, p); A.sichern(); zeichne(true); } finally { sperre = false; }
      const nach = g.beutel.length + '|' + g.team.map(x => x.u + ':' + x.z).join().toString(); const [vb, vt] = vor.split('|'), [nb, nt] = nach.split('|');
      wink('psBeutel', vb !== nb); wink('psBall', vt !== nt);
    }, 130);
  }
  const wink = (id, an) => $(id).classList.toggle('wink', an);

  // ---------- Beutel, Pokéball, Aufgabe ----------
  const kopf = (t, zur) => `<div class="psBk"><h3>${esc(t)}</h3>${zur ? '<button data-b="zur">Zurück</button>' : ''}<button data-b="zu">Schließen</button></div>`;
  function blattZeigen(art, x) {
    blatt = { art, x }; const g = st(); if (!g) return; let h = '';
    if (art === 'beutel') {
      h = kopf('Beutel') + `<p>${g.silber ? g.silber + ' Silberstück' + (g.silber > 1 ? 'e' : '') : 'Kein Silber.'}</p>`;
      h += g.beutel.length ? '<ul class="psL">' + g.beutel.slice().reverse().map(i => { const d = S.D.beutel[i.k]; return `<li><b>${esc(d[0])}</b><br>${esc(d[1])}<br><small>Bei dir seit ${esc(i.ort)}</small>${S.HEIL[i.k] && g.team.some(p => p.z > 0) ? `<br><button class="psKnopf" data-heil="${i.k}">Anwenden</button>` : ''}</li>`; }).join('') + '</ul>' : '<p class="psKl">Sonst ist noch nichts darin, aber das ändert sich unterwegs.</p>';
    } else if (art === 'heil') {
      h = kopf(S.D.beutel[x][0], true) + '<p>Wer braucht sie am meisten?</p><ul class="psL">' + g.team.filter(p => p.z > 0).map(p => `<li>${zeile(p, `data-fuer="${p.u}"`)}</li>`).join('') + '</ul>';
    } else if (art === 'ball') {
      h = kopf('Pokéball') + (g.team.length ? '<ul class="psL">' + g.team.map(p => `<li>${zeile(p, `data-p="${p.u}"`)}</li>`).join('') + '</ul>' : '<p>Im Augenblick ist niemand bei dir.</p>');
      if (g.tote.length) h += '<h4>Nicht vergessen</h4><ul class="psL">' + g.tote.map(t => `<li><b>${esc(t.name)}</b><br>${esc(t.name)} ${esc(t.wie)}.</li>`).join('') + '</ul>';
    } else if (art === 'partner') {
      const p = g.team.find(q => q.u === x); if (!p) return blattZeigen('ball');
      h = kopf(p.name, true) + `<img class="psGanz" src="${esc(hoch(p.img))}" alt="${esc(p.name)}"><p>${esc(p.name)} ${esc(p.tut)}.</p><p${p.z >= 2 ? ' class="psWund"' : ''}>${esc(p.name)} ist ${zustand(p)} und ${naehe(p)}.</p><div id="psBuch"></div>`;
      if (p.m.length) h += '<h4>Gemeinsam erlebt</h4>' + p.m.map(m => `<p>${esc(p.name)} ${esc(m)}.</p>`).join('');
    } else if (art === 'ziel') {
      h = kopf('Aufgabe') + `<p>${esc(g.kap.ziel || 'Such dir deinen Weg.')}</p>`;
      const l = [...new Set(['A', 'H', 'V', 'G'].map(r => g.kap.rollen[r]))].map(n => g.fig[n]).filter(f => f && f.k === g.nr && g.nr);
      if (l.length) h += '<h4>Wem du hier begegnet bist</h4><ul class="psL">' + l.map(f => `<li><b>${esc(f.amt)} ${esc(f.name)}</b><br><small>${f.tot ? 'lebt nicht mehr' : f.bez >= 2 ? 'steht auf deiner Seite' : f.bez === 1 ? 'ist dir gewogen' : f.bez === 0 ? 'wartet ab, wer du bist' : f.bez === -1 ? 'misstraut dir' : 'hat mit dir gebrochen'}</small></li>`).join('') + '</ul>';
      if (g.chronik.length) h += '<h4>Was hinter dir liegt</h4><ul class="psL">' + g.chronik.slice().reverse().map(c => `<li><b>${esc(c.titel)}</b> <small>${esc(c.ort)}</small><br>${esc(c.satz)}</li>`).join('') + '</ul>';
      h += '<h4>Neu beginnen</h4><p class="psKl">Diese Geschichte endet dann und lässt sich nicht zurückholen.</p><button class="psKnopf" data-b="neu">Neue Geschichte</button>';
    } else if (art === 'neu') h = kopf('Neue Geschichte?', true) + `<p>${esc(g.name)}, ${g.nr ? g.nr + ' Kapitel' : 'der Prolog'} und alle Gefährten gehen verloren.</p><button class="psKnopf haupt" data-b="neuja">Ja, neu beginnen</button> <button class="psKnopf" data-b="zu">Weiterspielen</button>`;
    $('psBlatt').innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; $('psBlatt').hidden = false;
    $('psBlatt').querySelectorAll('.psGanz').forEach(im => im.onerror = () => { if (im.src.endsWith('/high.webp')) im.src = g.team.find(q => q.u === x)?.img || ''; else im.remove(); });
    if (art === 'partner') buch(g.team.find(q => q.u === x));
    $('psBlatt').querySelector('[data-b=zu]')?.focus({ preventScroll: true });
  }
  const zeile = (p, attr) => `<button class="psZ" ${attr}>${portrait(p, true)}<span><b>${esc(p.name)}</b><small${p.z >= 2 ? ' class="psWund"' : ''}>${zustand(p)}, ${naehe(p)}</small></span></button>`;
  // Beschreibungstext aus der Datenbank: eigener, sonst der eines anderen Exemplars derselben Art
  async function buch(p) {
    const ids = [p.id, ...pool().filter(q => q.dex === p.dex && q.id !== p.id).map(q => q.id).slice(0, 4)];
    for (const id of ids) {
      let t = ''; try { t = (await A.karte(id))?.description || ''; } catch (e) { }
      if (t) { const b = $('psBuch'); if (b && blatt?.x === p.u) b.innerHTML = `<h4>Aus dem Bestiarium</h4><blockquote class="psZitat">${esc(t.replace(/\\n|\n/g, ' '))}</blockquote>`; return; }
    }
  }
  function blattZu() { blatt = null; $('psBlatt').hidden = true; $('psBlatt').innerHTML = ''; }

  function init(app) {
    A = app;
    $('ps').innerHTML = `<header id="psKopf"><button id="psZurueck" aria-label="Zurück zum Menü">${I.zurueck}</button><div id="psTitel"></div></header><main id="psSeite"></main>
      <nav id="psLeiste" hidden><button id="psBeutel">${I.beutel}Beutel</button><button id="psBall">${I.ball}Pokéball</button><button id="psZiel">${I.ziel}Aufgabe</button></nav><div id="psBlatt" hidden></div>`;
    $('psZurueck').onclick = schliesse;
    $('psSeite').onclick = e => { const b = e.target.closest('#psWahl button'); if (b) waehle(+b.dataset.i, b); };
    $('psBeutel').onclick = () => { wink('psBeutel', false); blattZeigen('beutel'); }; $('psBall').onclick = () => { wink('psBall', false); blattZeigen('ball'); }; $('psZiel').onclick = () => blattZeigen('ziel');
    $('psBlatt').onclick = e => {
      if (e.target.id === 'psBlatt') return blattZu(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.p) return blattZeigen('partner', +d.p); if (d.heil) return blattZeigen('heil', d.heil);
      if (d.fuer) { S.heile(st(), blatt.x, +d.fuer); A.sichern(); return blattZeigen('ball'); }
      if (d.b === 'zur') return blattZeigen(blatt.art === 'partner' ? 'ball' : blatt.art === 'neu' ? 'ziel' : 'beutel');
      if (d.b === 'neu') return blattZeigen('neu');
      if (d.b === 'neuja') { delete A.cur.pokestory; A.sichern(); blattZu(); return zeichne(true); }
      blattZu();
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && blatt) blattZu(); });
    $('mPs').onclick = oeffne;
  }
  const menueText = s => { const g = s?.pokestory; return g ? `Weiterlesen: ${g.nr ? 'Kapitel ' + g.nr + ', ' + g.kap.titel : 'Prolog'}` : 'Eine Fantasy-Geschichte, die deinen Entscheidungen folgt. Finde Gefährten und trag die Folgen.'; };
  root.PokestoryUI = { init, oeffne, menueText };
})(self);
