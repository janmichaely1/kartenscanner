/* Kryppuks Siegelstein (Jan, 31.12.2026): malt den Schlussstein mit wachsenden Rissen, die gesammelten Seelen und das Zerspringen des Siegels.
   Bilder: siegelstein.webp (nur der Stein), siegelschrein.webp (Stein auf dem Schrein), siegelrisse.webp und siegelschreinrisse.webp: Alpha = Stärke des Risses, Helligkeit = wann er aufbricht (0 = zuerst, 255 = bei der letzten Seele).
   Siegel.auf(el): startet alle <canvas data-siegel="stein|schrein|klein" data-n="Seelen"> darin; sie halten von selbst an, sobald sie aus der Seite verschwinden.
   Siegel.bruch(canvas, { x, y, h, tb }): der Auftritt. Mitte und Höhe der Karte in CSS-Pixeln, tb = Sekunde, in der das Siegel bricht. */
(function (root) {
  'use strict';
  const N = 108, TAU = Math.PI * 2, { sin, cos, min, max, random } = Math, cl = x => max(0, min(1, x));
  const GRUEN = '190,255,120', LILA = '178,110,255', ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const neu = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, Math.round(w)), height: max(1, Math.round(h)) });
  const bilder = {}, lade = n => bilder[n] = bilder[n] || new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete bilder[n]; no(new Error(n)); }; i.src = n + '.webp'; });
  const schein = {}; // weicher Lichtpunkt je Farbe, einmal gemalt
  function licht(c) { if (schein[c]) return schein[c]; const s = neu(64, 64), g = s.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [q, a] of [[0, 1], [.16, .75], [.4, .22], [1, 0]]) v.addColorStop(q, 'rgba(' + (q ? c : '255,255,255') + ',' + a + ')'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return schein[c] = s; }
  // Risse, die bei k (0..1) schon offen sind, als leuchtendes Bild; dazu ein weicher Schein
  function risse(bild, k) {
    const w = bild.width, h = bild.height, c = neu(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bild, 0, 0); const d = g.getImageData(0, 0, w, h), D = d.data;
    for (let i = 0; i < D.length; i += 4) if (D[i + 3]) { const u = cl((k * 1.06 - D[i] / 255) / .05), a = D[i + 3] / 255; D[i + 3] = 255 * a * u; D[i] = 150 + 105 * a * a; D[i + 1] = 255; D[i + 2] = 70 + 150 * a * a * a; }
    g.putImageData(d, 0, 0); const s = neu(w / 4, h / 4), q = s.getContext('2d'); q.filter = 'blur(' + (w / 90).toFixed(1) + 'px)'; q.drawImage(c, 0, 0, w / 4, h / 4); return { c, s };
  }
  // Seele: Lichtpunkt mit Schweif gegen die Flugrichtung
  function seele(g, x, y, r, vx, vy, a, lila) { const L = licht(lila ? LILA : GRUEN), l = Math.hypot(vx, vy) || 1; for (let i = 5; i >= 0; i--) { const q = r * (1 - i * .13) * (i ? 1 : 1.35), X = x - vx / l * i * r * .62, Y = y - vy / l * i * r * .62; g.globalAlpha = a * (i ? .34 - i * .045 : 1); g.drawImage(L, X - q, Y - q, 2 * q, 2 * q); } g.globalAlpha = 1; }
  const stein = (g, B, R, x, y, h, puls) => { const w = h * B.width / B.height; g.drawImage(B, x - w / 2, y - h / 2, w, h); if (!R) return; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 + .4 * puls; g.drawImage(R.s, x - w / 2, y - h / 2, w, h); g.globalAlpha = .8 + .2 * puls; g.drawImage(R.c, x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  function groesse(cv) { const d = min(2, root.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; return [g, w, h]; }
  async function an(cv) {
    const art = cv.dataset.siegel, schrein = art === 'schrein'; let B, M; try { [B, M] = await Promise.all([lade(schrein ? 'siegelschrein' : 'siegelstein'), lade(schrein ? 'siegelschreinrisse' : 'siegelrisse')]); } catch (e) { return; }
    let R = null, stand = -1; const da = min(schrein ? 7 : 26, N), S = Array.from({ length: da }, (_, i) => ({ a: i * 2.4, r: .40 + .13 * ((i * .618) % 1), v: (.25 + .3 * ((i * .381) % 1)) * (i % 3 ? 1 : -1), z: .75 + .5 * ((i * .73) % 1), k: (i * .531) % 1 }));
    const bild = ms => {
      if (!cv.isConnected) return; const t = ms / 1000, n = +cv.dataset.n || 0, [g, w, h] = groesse(cv); if (!w || !h) return requestAnimationFrame(bild);
      if (n !== stand) { stand = n; R = n ? risse(M, n / N) : null; }
      const H = art === 'klein' ? h : min(h, w * B.height / B.width) * (schrein ? .97 : .80), puls = .5 + .5 * sin(t * 2.1), x = w / 2, y = h / 2 + (schrein || art === 'klein' ? 0 : sin(t * 1.3) * H * .012);
      if (art === 'klein') { stein(g, B, R, x, y, H, .7); return; } // Anzeige oben: ein stehendes Bild, neu nur bei neuer Zahl
      const L = S.slice(0, schrein ? da : Math.ceil(n / N * da)).map(s => { const a = s.a + t * s.v, rx = H * s.r * (schrein ? .78 : 1.12), ry = H * s.r * .42, my = schrein ? -H * .24 : 0; return { x: x + cos(a) * rx, y: y + my + sin(a) * ry + sin(t * 1.7 + s.k * 9) * H * .05, vx: -sin(a) * rx * s.v, vy: cos(a) * ry * s.v, z: s.z, vorn: sin(a) > 0, k: s.k }; });
      const male = v => { g.globalCompositeOperation = 'lighter'; for (const s of L) if (s.vorn === v) seele(g, s.x, s.y, H * .036 * s.z * (v ? 1.1 : .8), s.vx, s.vy, (v ? .95 : .5) * (.7 + .3 * sin(t * 3 + s.k * 20)), s.k < .3); g.globalCompositeOperation = 'source-over'; };
      if (schrein) { g.globalAlpha = .55; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(x, y + H * .455, H * .46, H * .05, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
      male(false); stein(g, B, R, x, y, H, puls); male(true); if (!ruhig()) requestAnimationFrame(bild);
    };
    cv._neu = () => requestAnimationFrame(bild); requestAnimationFrame(bild);
  }
  function auf(el) { for (const cv of el.querySelectorAll('canvas[data-siegel]')) if (!cv._siegel) { cv._siegel = true; an(cv); } }
  // Zahl einer laufenden Anzeige ändern
  function zahl(cv, n) { if (+cv.dataset.n === n) return; cv.dataset.n = n; if (cv._neu && (cv.dataset.siegel === 'klein' || ruhig())) cv._neu(); }
  // Der Stein in Splittern: Voronoi-Zellen, jede einmal ausgeschnitten
  function splitter(B, n) {
    const W = 300, H = Math.round(W * B.height / B.width), P = Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = .43 * Math.sqrt((i + .5) / n); return [W * (.5 + r * cos(a) + (random() - .5) * .06), H * (.5 + r * sin(a) + (random() - .5) * .06)]; });
    return P.map(([x, y], i) => { let Q = [[0, 0], [W, 0], [W, H], [0, H]]; P.forEach(([u, v], j) => { if (j === i || !Q.length) return; const nx = u - x, ny = v - y, m = (nx * (u + x) + ny * (v + y)) / 2, f = q => q[0] * nx + q[1] * ny - m, E = []; Q.forEach((a, k) => { const b = Q[(k + 1) % Q.length], A = f(a), Z = f(b); if (A <= 0) E.push(a); if (A * Z < 0) E.push([a[0] + (b[0] - a[0]) * A / (A - Z), a[1] + (b[1] - a[1]) * A / (A - Z)]); }); Q = E; });
      const c = neu(W, H), g = c.getContext('2d'); g.beginPath(); Q.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.save(); g.clip(); g.drawImage(B, 0, 0, W, H); g.restore(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(' + GRUEN + ',.9)'; g.lineWidth = 3; g.stroke();
      const a = Math.atan2(y - H / 2, x - W / 2) + (random() - .5) * .4; return { c, x: x / W - .5, y: y / H - .5, a, v: 1.1 + random() * 1.5, w: (random() - .5) * 9 }; });
  }
  // Wabernde, dunkel-violette Energie (Jan, 31.12.2026): quillt um den Stein, verdeckt beim Bruch die Karte und reißt dann von der Mitte her auf.
  // Kleiner Shader in halber Auflösung; a = Größe der Wolke, o = wie weit sie aufgerissen ist (0..1). Ohne WebGL weiche dunkle Schwaden.
  const NEBEL = `precision highp float;uniform vec2 R,C;uniform float H,t,a,o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=k*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;k*=.5;}return s/.94;}
void main(){vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-C)/H;float r=length(p*vec2(1.2,1.)),w=1.5*exp(-r*1.6)+t*.35,c=cos(w),s=sin(w);
vec2 q=mat2(c,s,-s,c)*p*3.1+20.;vec2 v=vec2(fb(q+vec2(0,t*.55)),fb(q+vec2(5.2,1.3-t*.45)));float n=fb(q+v*2.6+vec2(t*.2,-t*.3));n=clamp((n-.5)*1.7+.5,0.,1.);
float m=smoothstep(0.,.42,a-r+(n-.5)*.75),z=n+r*.45-mix(-.45,1.75,o),u=smoothstep(-.1,.16,z),A=m*u*(.86+.14*n);
float g=pow(1.-abs(2.*fract(v.x*1.5+n*.8)-1.),5.);vec3 K=mix(vec3(.022,.004,.05),vec3(.2,.045,.42),smoothstep(.35,.95,n));
K+=vec3(.5,.2,.95)*g*.42*smoothstep(.15,.7,n);K+=vec3(.62,.25,1.)*u*(1.-u)*2.4*step(.001,o);gl_FragColor=vec4(K*A,A);}`;
  function nebel() {
    const c = neu(2, 2), g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); let U = null;
    if (g) { const P = g.createProgram(); for (const [a, q] of [[g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [g.FRAGMENT_SHADER, NEBEL]]) { const s = g.createShader(a); g.shaderSource(s, q); g.compileShader(s); g.attachShader(P, s); } g.bindAttribLocation(P, 0, 'p'); g.linkProgram(P);
      if (g.getProgramParameter(P, g.LINK_STATUS)) { g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); U = n => g.getUniformLocation(P, n); } }
    const D = neu(64, 64), d = D.getContext('2d'), v = d.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(20,5,42,.9)'); v.addColorStop(1, 'rgba(40,12,80,0)'); d.fillStyle = v; d.fillRect(0, 0, 64, 64);
    return { male(z, w, h, x, y, H, t, a, o, al = 1) {
      z.globalAlpha = al;
      if (U && !g.isContextLost()) { const W = Math.ceil(w / 2), V = Math.ceil(h / 2); if (c.width !== W || c.height !== V) { c.width = W; c.height = V; } g.viewport(0, 0, W, V); g.uniform2f(U('R'), W, V); g.uniform2f(U('C'), x / 2, y / 2); for (const [n, q] of [['H', H / 2], ['t', t], ['a', a], ['o', o]]) g.uniform1f(U(n), q); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); z.drawImage(c, 0, 0, w, h); }
      else { z.globalAlpha = al * (1 - o); for (let i = 0; i < 26; i++) { const b = i * 2.4 + t * .5, l = H * a * .7 * Math.sqrt(i / 26) * (1 + o), q = H * .34; z.drawImage(D, x + cos(b) * l - q, y + sin(b) * l - q, 2 * q, 2 * q); } }
      z.globalAlpha = 1; },
      weg() { g?.getExtension('WEBGL_lose_context')?.loseContext(); } };
  }
  async function bruch(cv, o) {
    let B, M; try { [B, M] = await Promise.all([lade('siegelstein'), lade('siegelrisse')]); } catch (e) { return; }
    const T = splitter(B, 22), S = Array.from({ length: N }, (_, i) => ({ a: random() * TAU, r: 1.5 + random() * 1.6, t: .1 + i / N * (o.tb - 1), d: .75 + random() * .35, k: random(), z: .7 + random() * .6 })); let R = null, stand = -1, t0 = 0; const E = nebel();
    const bild = ms => {
      if (!cv.isConnected) return E.weg(); if (!cv.closest('.go')) return requestAnimationFrame(bild); t0 = t0 || ms;
      const t = (ms - t0) / 1000, [g, w, h] = groesse(cv), k = cl((t - .15) / (o.tb - .55)), H = o.h * .78, u = t - o.tb;
      if (u < 0) { // Seelen stürzen hinein, die Risse laufen zu Ende, der Stein bebt immer stärker
        const s = Math.round(k * 27); if (s !== stand) { stand = s; R = risse(M, .35 + .65 * s / 27); }
        const b = k * k * H * .022, x = o.x + (random() - .5) * 2 * b, y = o.y + (random() - .5) * 2 * b, L = licht(LILA), q = H * (.72 + .3 * k + .04 * sin(t * 20)); E.male(g, w, h, o.x, o.y, o.h, t, .3 + .45 * k, 0, min(1, t * 1.6)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .12 + .2 * k; g.drawImage(L, x - q, y - q, 2 * q, 2 * q); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        const fliegt = v => { g.globalCompositeOperation = 'lighter'; for (const e of S) { const p = (t - e.t) / e.d; if (p <= 0 || p >= 1 || (e.k > .5) !== v) continue; const f = r => { const a = e.a + r * r * 3.4, l = H * e.r * (1 - r ** 1.7); return [x + cos(a) * l, y + sin(a) * l * .8]; }, [X, Y] = f(p), [U, V] = f(max(0, p - .02)); seele(g, X, Y, H * .034 * e.z * (1 - p * .4), X - U, Y - V, min(1, p * 5), e.k * 7 % 1 < .3); } g.globalCompositeOperation = 'source-over'; };
        fliegt(false); stein(g, B, R, x, y, H * (1 + .03 * k), .5 + .5 * sin(t * (6 + 16 * k))); fliegt(true); E.male(g, w, h, o.x, o.y, o.h, t + 9, .1 + .42 * k, .42 - .12 * k, .5 * k);
      } else if (u < 3.4) { // das Siegel bricht: die Energie quillt über die Karte, wabert und gibt sie dann frei
        const q = cl((u - 1) / 2.3); E.male(g, w, h, o.x, o.y, o.h, t + u * 1.3, .75 + .55 * (1 - (1 - cl(u / .45)) ** 3), q * q * (3 - 2 * q), 1);
        g.globalCompositeOperation = 'lighter'; for (const [d, c] of [[0, GRUEN], [.14, LILA]]) { const p = cl((u - d) / .9); if (p > 0 && p < 1) { g.strokeStyle = 'rgba(' + c + ',' + (1 - p) * .5 + ')'; g.lineWidth = H * .05 * (1 - p) + 1; g.beginPath(); g.arc(o.x, o.y, H * (.3 + 1.7 * (1 - (1 - p) ** 3)), 0, TAU); g.stroke(); } }
        for (const e of S) { const p = cl(u / (1 + e.k * .8)), r = H * (.25 + (e.r - .4) * (1 - (1 - p) ** 2)), a = e.a + p * 1.6; seele(g, o.x + cos(a) * r, o.y + sin(a) * r * .9, H * .036 * e.z * (1 - p * .5), cos(a + .5), sin(a + .5), (1 - p) ** .7, e.k * 7 % 1 < .4); }
        g.globalCompositeOperation = 'source-over';
        for (const e of T) { const W = H * B.width / B.height, l = H * e.v * (1 - Math.exp(-u * 2.2)); g.save(); g.globalAlpha = cl(1.5 - u * 1.15); g.translate(o.x + e.x * W + cos(e.a) * l, o.y + e.y * H + sin(e.a) * l + H * 1.1 * u * u); g.rotate(e.w * u); g.drawImage(e.c, -W * (.5 + e.x), -H * (.5 + e.y), W, H); g.restore(); }
      } else return groesse(cv);
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  }
  root.Siegel = { auf, zahl, bruch, vor: () => Promise.all(['siegelstein', 'siegelrisse'].map(lade)).catch(() => { }) };
})(typeof self !== 'undefined' ? self : this);
