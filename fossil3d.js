// Fossil-Labor: Amonitas, Kabuto und Aerodactyl als eigene 3D-Körper für den Tank (WebGL, ohne Bibliothek). Erst Drahtgitter, dann wächst vom Herzen her der Körper.
// Fossil3D.start(canvas, k) → { male(z), weg() } oder null ohne WebGL. z = { t, wuchs: 0..1, gitter: 0..1, puls, wach, weiss, dreh, x, y, gr }
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), kl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => plus(a, b, -1), kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Werte je Ecke: Ort 3, Normale 3, Farbe 3, Wuchs (wann sie erscheint), Art (0 Körper, 1 Auge, 2 leuchtendes Auge)
  function netz(herz) {
    const E = [], L = [];
    // Fläche aus nu × nv Feldern. f(u, v) → [Ort, Normale], farbe: Wert oder (u, v) → Farbe. gu, gv: jede wievielte Linie das Drahtgitter zeigt
    function flaeche(nu, nv, f, farbe, { art = 0, gu = 2, gv = 2 } = {}) {
      const G = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [p, n] = f(i / nu, j / nv); G.push([p, norm(n), typeof farbe === 'function' ? farbe(i / nu, j / nv, p, n) : farbe, 0, art]); }
      const at = (i, j) => G[i * (nv + 1) + j];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); for (const T of [[a, b, c], [a, c, d]]) { const n = kreuz(minus(T[1][0], T[0][0]), minus(T[2][0], T[0][0])), m = plus(plus(T[0][1], T[1][1]), T[2][1]); E.push(...(punkt(n, m) < 0 ? [T[0], T[2], T[1]] : T)); } }
      if (gu) for (let i = 0; i <= nu; i += gu) for (let j = 0; j < nv; j++) L.push(at(i, j), at(i, j + 1)); if (gv) for (let j = 0; j <= nv; j += gv) for (let i = 0; i < nu; i++) L.push(at(i, j), at(i + 1, j));
    }
    const kugel = (m, r, farbe, o = {}) => { const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r], q = o.dreh || (p => p); flaeche(o.n || 14, o.m || 10, (u, v) => { const a = u * TAU, b = v * PI, x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a); return [plus(m, q([x * rx, y * ry, z * rz])), q([x / rx, y / ry, z / rz])]; }, farbe, { gu: 2, gv: 2, ...o }); };
    // Weiche Linie durch die Punkte (Catmull-Rom)
    const bahn = P => t => { const n = P.length - 1, x = kl(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
    // Schlauch entlang einer Bahn. r(t) = Radius oder [quer, hoch], oben: Richtung für „hoch“
    const schlauch = (P, r, farbe, { n = 18, m = 9, oben = [0, 1, 0.01], ...o } = {}) => { const b = typeof P === 'function' ? P : bahn(P), R = typeof r === 'function' ? r : t => r; flaeche(n, m, (u, v) => { const p = b(u), d = norm(minus(b(Math.min(1, u + 0.01)), b(Math.max(0, u - 0.01)))); let s = kreuz(d, oben); s = Math.hypot(...s) < 0.05 ? [1, 0, 0] : norm(s); const h = norm(kreuz(s, d)), a = v * TAU, q = R(u), [x, y] = Array.isArray(q) ? q : [q, q], e = plus(s.map(k => k * Math.cos(a)), h, Math.sin(a)); return [plus(plus(p, s, Math.cos(a) * x), h, Math.sin(a) * y), e]; }, farbe, { gu: 2, gv: 3, ...o }); };
    const spitze = (a, b, r, farbe, biegung = [0, 0, 0], o = {}) => schlauch([a, plus(mix(a, b, 0.5), biegung), b], t => r * (1 - t) ** 0.75 + 0.002, farbe, { n: 7, m: 7, ...o });
    const auge = (m, r, dir, weiss, pup, o = {}) => { kugel(m, r, weiss, { art: 1, n: 12, m: 8, gu: 3, gv: 4 }); const d = norm(dir), s = Array.isArray(r) ? r[0] : r; kugel(plus(m, d, s * (o.vor || 0.62)), s * (o.p || 0.46), pup, { art: 1, n: 10, m: 6, gu: 0, gv: 0 }); kugel(plus(m, plus(d.map(v => v * s), [s * -0.18, s * 0.3, s * 0.12])), s * 0.13, [1, 1, 1], { art: 1, n: 6, m: 4, gu: 0, gv: 0 }); };
    const fertig = () => { let max = 0; const w = p => Math.hypot(...minus(p, herz)); for (const e of E) max = Math.max(max, w(e[0])); const roh = L => { const F = new Float32Array(L.length * 11); L.forEach((e, i) => { const p = e[0], q = w(p) / max * 0.86 + (Math.sin(p[0] * 17 + p[1] * 11) * Math.sin(p[1] * 19 + p[2] * 13) * 0.5 + 0.5) * 0.12; F.set([...p, ...e[1], ...e[2], q, e[4]], i * 11); }); return F; }; return { E: roh(E), L: roh(L), n: E.length, l: L.length }; };
    return { flaeche, kugel, schlauch, bahn, spitze, auge, fertig };
  }

  const FIG = [
    function amonitas() { // Gehäuse als Spirale in der Ebene z (nach vorn) und y, das Gesicht schaut nach vorn
      const N = netz([0, 0, 0.1]), HELL = hex('#f0d9a4'), DKL = hex('#c39a5a'), BLAU = hex('#62bfe0'), TIEF = hex('#3a8fc0'), W = Math.log(2.15) / TAU, ende = -0.95, tR = 2.6 * TAU, rho = th => 0.47 * Math.exp(W * (th - ende)), M = [0, 0.27, -0.2];
      const c = u => { const th = ende - tR * (1 - u), r = rho(th); return [0, M[1] + Math.sin(th) * r, M[2] + Math.cos(th) * r]; }, rad = u => { const th = ende - tR * (1 - u), r = rho(th) * 0.62; return [r * 1.42 * (1 + 0.045 * Math.cos(th * 13)) + (u > 0.985 ? 0.015 : 0), r * (1 + 0.045 * Math.cos(th * 13))]; };
      N.schlauch(c, rad, (u, v) => { const th = ende - tR * (1 - u); return mix(HELL, DKL, kl(0.55 - 0.6 * Math.cos(th * 13)) * 0.8); }, { n: 150, m: 16, oben: [1, 0, 0], gu: 5, gv: 2 });
      const K = [0, -0.21, 0.2]; N.kugel(K, [0.33, 0.25, 0.27], (u, v, p) => mix(BLAU, TIEF, kl(-(p[1] - K[1]) * 3)), { n: 18, m: 12 });
      for (const a of [-1, 1]) N.auge([a * 0.17, -0.07, 0.38], [0.135, 0.15, 0.1], [a * -0.12, -0.05, 1], [1, 1, 1], hex('#141420'), { p: 0.42, vor: 0.62 });
      for (const [x, z, l, k] of [[0.29, 0.22, 0.34, 0.24], [0.2, 0.36, 0.42, 0.15], [0.07, 0.42, 0.45, 0.06], [0.28, 0.02, 0.3, 0.26], [0.14, 0.12, 0.4, 0.1]]) for (const a of [-1, 1]) N.schlauch([[a * x * 0.72, -0.3, z * 0.8], [a * (x + 0.04), -0.3 - l * 0.55, z + 0.07], [a * (x + k * 0.8), -0.32 - l, z + 0.15], [a * (x + k * 1.3), -0.27 - l * 0.8, z + 0.24], [a * (x + k * 1.15), -0.24 - l * 0.55, z + 0.22]], t => 0.066 * (1 - t * 0.72), t => mix(TIEF, BLAU, 0.35 + t * 0.65), { n: 14, m: 7 });
      return N.fertig();
    },
    function kabuto() {
      const N = netz([0, 0.05, 0]), HELL = hex('#e3c284'), BRAUN = hex('#a9743a'), DUNKEL = hex('#7c4f26'), INNEN = hex('#1b1420'), BEIN = hex('#f0cf6a'), TIEF = hex('#b98a34');
      const rand = a => { const vorn = Math.max(0, Math.sin(a)); return PI * 0.5 + 0.2 - 0.34 * Math.pow(vorn, 3) + 0.05 * Math.cos(a * 6); }; // vorn hochgezogen, dort schaut das Gesicht heraus
      const R = [0.84, 0.62, 0.76], O = [0, 0.02, 0], P = (a, b, k = 1) => [O[0] + Math.sin(b) * Math.cos(a) * R[0] * k, O[1] + Math.cos(b) * R[1] * k + (k < 1 ? 0.01 : 0), O[2] + Math.sin(b) * Math.sin(a) * R[2] * k];
      N.flaeche(40, 14, (u, v) => { const a = u * TAU, b = v * rand(a); return [P(a, b), [Math.sin(b) * Math.cos(a) / R[0], Math.cos(b) / R[1] + 0.001, Math.sin(b) * Math.sin(a) / R[2]]]; }, (u, v) => { const w = 0.6 + 0.05 * Math.sin(u * TAU * 7); return v > 0.93 ? DUNKEL : v > w ? mix(HELL, BRAUN, 0.12) : mix(BRAUN, HELL, 0.14 * Math.cos(u * TAU * 2) ** 2); }, { gu: 2, gv: 2 });
      N.flaeche(40, 3, (u, v) => { const a = u * TAU, b = rand(a), k = 1 - v * 0.1; return [plus(P(a, b, k), [0, -0.02 * Math.sin(v * PI), 0]), [-Math.cos(a) * v, -1, -Math.sin(a) * v]]; }, DUNKEL, { gu: 0, gv: 0 });
      N.kugel([0, 0.02, 0], [0.72, 0.42, 0.63], INNEN, { n: 20, m: 10, gu: 4, gv: 5 });
      for (const a of [-1, 1]) { N.kugel([a * 0.23, 0.0, 0.575], [0.115, 0.115, 0.06], hex('#ff5a6e'), { art: 2, n: 12, m: 8, gu: 3, gv: 4 }); N.kugel([a * 0.27, 0.53, 0.33], [0.06, 0.045, 0.06], hex('#15101a'), { n: 8, m: 6, gu: 0, gv: 0 }); N.kugel([a * 0.255, 0.565, 0.355], 0.014, [1, 1, 1], { n: 6, m: 4, gu: 0, gv: 0 }); }
      for (const [x, z, k] of [[0.5, 0.42, 1], [0.2, 0.42, 0.78], [0.5, -0.12, 0.95]]) for (const a of [-1, 1]) N.schlauch([[a * x * 0.86, -0.1, z * 0.8], [a * (x + 0.1) , -0.26 * k - 0.06, z + 0.09], [a * (x + 0.04), -0.44 * k - 0.05, z + 0.17], [a * (x - 0.13), -0.5 * k - 0.05, z + 0.2]], t => 0.1 * k * (1 - t) ** 0.6 + 0.004, t => mix(TIEF, BEIN, kl(t * 1.6)), { n: 14, m: 8 });
      return N.fertig();
    },
    function aerodactyl() {
      const N = netz([0, 0.1, 0]), GRAU = hex('#b9b3cf'), DKL = hex('#8d86ac'), HAUT = hex('#8a5fb0'), HAUT2 = hex('#6a4694'), KRALLE = hex('#f4efe2');
      const rumpf = [[0.66, -0.72, 0.1], [0.42, -0.78, 0], [0.18, -0.6, -0.1], [0.03, -0.34, -0.08], [0, -0.06, 0], [0, 0.2, 0], [0, 0.4, 0.05], [0, 0.56, 0.12]], dick = [[0.02, 0.02], [0.035, 0.035], [0.06, 0.06], [0.13, 0.14], [0.2, 0.2], [0.21, 0.2], [0.11, 0.12], [0.11, 0.11]], B = N.bahn(dick);
      N.schlauch(rumpf, t => B(t), (u, v, p) => mix(GRAU, DKL, kl(-p[1] * 0.5 + (Math.sin(v * TAU) < -0.2 ? 0.3 : 0))), { n: 44, m: 14, oben: [0, 0.02, -1], gu: 2, gv: 2 });
      for (const [q, r] of [[[0.86, -0.56, 0.12], 0.055], [[0.88, -0.78, 0.12], 0.055]]) N.spitze([0.62, -0.72, 0.1], q, r, DKL);
      // Kopf: Schädel, Oberkiefer, Unterkiefer, Zähne, Hörner
      N.kugel([0, 0.64, 0.16], [0.165, 0.15, 0.19], GRAU, { n: 16, m: 10 });
      N.schlauch([[0, 0.65, 0.2], [0, 0.63, 0.42], [0, 0.57, 0.66], [0, 0.52, 0.76]], t => [0.15 - 0.09 * t, 0.115 - 0.065 * t], GRAU, { n: 14, m: 12 }); N.schlauch([[0, 0.55, 0.16], [0, 0.42, 0.36], [0, 0.36, 0.56], [0, 0.36, 0.64]], t => [0.12 - 0.075 * t, 0.05 - 0.025 * t], DKL, { n: 12, m: 10 }); N.kugel([0, 0.5, 0.33], [0.085, 0.05, 0.17], hex('#b23a55'), { n: 10, m: 6, gu: 0, gv: 0 });
      for (const a of [-1, 1]) {
        for (let i = 0; i < 5; i++) { const t = i / 5; N.spitze([a * (0.105 - 0.06 * t), 0.565 - 0.05 * t, 0.4 + 0.32 * t], [a * (0.1 - 0.06 * t), 0.49 - 0.04 * t, 0.42 + 0.32 * t], 0.02, KRALLE, [0, 0, 0], { n: 3, m: 5, gu: 0, gv: 0 }); if (i < 4) N.spitze([a * (0.085 - 0.05 * t), 0.43 - 0.04 * t, 0.38 + 0.22 * t], [a * (0.09 - 0.05 * t), 0.5 - 0.04 * t, 0.4 + 0.22 * t], 0.016, KRALLE, [0, 0, 0], { n: 3, m: 5, gu: 0, gv: 0 }); }
        N.spitze([a * 0.1, 0.74, 0.08], [a * 0.25, 0.98, -0.12], 0.07, DKL, [a * 0.02, 0.03, 0]); N.auge([a * 0.125, 0.69, 0.27], [0.05, 0.045, 0.05], [a * 0.6, 0.05, 0.8], hex('#f6f2c8'), hex('#1c4a2c'), { p: 0.5, vor: 0.6 }); N.schlauch([[a * 0.06, 0.755, 0.33], [a * 0.13, 0.752, 0.28], [a * 0.18, 0.72, 0.18]], 0.024, DKL, { n: 6, m: 6, gu: 0, gv: 0 });
        // Flügel: Arm, Finger, Haut dazwischen
        const S = [a * 0.17, 0.24, 0], El = [a * 0.46, 0.5, -0.08], H = [a * 0.76, 0.44, 0.02], F = [[a * 1.12, -0.1, -0.02], [a * 0.84, -0.42, 0.03], [a * 0.5, -0.46, 0.03]];
        N.schlauch([S, El, H], t => 0.075 - 0.025 * t, GRAU, { n: 16, m: 9 }); for (const q of F) N.schlauch([H, plus(mix(H, q, 0.5), [a * 0.05, 0.05, 0.03]), q], t => 0.03 - 0.022 * t, DKL, { n: 12, m: 7 }); for (const d of [[0.1, 0.13, 0.05], [0.02, 0.15, 0.08], [0.13, 0.06, 0.06]]) N.spitze(H, plus(H, [a * d[0], d[1], d[2]]), 0.03, KRALLE);
        const ob = N.bahn([S, El, H, plus(mix(H, F[0], 0.5), [a * 0.05, 0.05, 0.03]), F[0]]), un = u => { const Q = [[a * 0.12, -0.24, -0.02], F[2], F[1], F[0]], x = u * 3, i = Math.min(2, Math.floor(x)), f = x - i, p = mix(Q[i], Q[i + 1], f), b = Math.sin(f * PI) * 0.13; return plus(p, norm(minus([a * 0.35, 0.3, 0], p)), b); };
        const p = (u, v) => { const o = ob(u), q = un(u); return plus(mix(o, q, v), [0, 0, -0.1 * Math.sin(v * PI) * Math.sin(Math.min(1, u * 1.2) * PI)]); };
        for (const s of [-1, 1]) N.flaeche(24, 8, (u, v) => { const e = 0.012, x = minus(p(Math.min(1, u + e), v), p(Math.max(0, u - e), v)), y = minus(p(u, Math.min(1, v + e)), p(u, Math.max(0, v - e))); let n = norm(kreuz(x, y)); if (!(Math.abs(n[2]) > 1e-6)) n = [0, 0, 1]; if (n[2] * s < 0) n = n.map(q => -q); return [plus(p(u, v), n, 0.008), n]; }, (u, v) => s > 0 ? mix(HAUT, HAUT2, v * 0.8) : DKL, { gu: s > 0 ? 3 : 0, gv: s > 0 ? 4 : 0 });
        // Beine
        const K = [a * 0.15, -0.3, 0], kn = [a * 0.27, -0.46, 0.13], fu = [a * 0.21, -0.68, 0.06]; N.schlauch([K, kn, fu], t => 0.095 - 0.05 * t, GRAU, { n: 12, m: 9 }); for (const d of [[-0.07, -0.1, 0.1], [0.02, -0.12, 0.12], [0.1, -0.09, 0.08]]) N.spitze(fu, plus(fu, [a * d[0], d[1], d[2]]), 0.035, KRALLE);
      }
      return N.fertig();
    }
  ];

  const VS = 'attribute vec3 p,n,c;attribute float w,k;uniform vec4 uA;uniform vec4 uO;uniform float uT,uD,uR,uF;varying vec3 vN,vC,vP;varying float vW,vK;' +
    'void main(){vec3 q=p+n*uR;float fl=smoothstep(.2,1.1,abs(q.x))*uF;q.z+=sin(uT*2.3)*.34*fl;q.y+=cos(uT*2.3)*.1*fl;float un=smoothstep(-.28,-.8,q.y)*(1.-uF);q.x+=sin(uT*1.9+q.y*5.)*.07*un;q.z+=cos(uT*1.5+q.x*4.)*.05*un;' +
    'float s=sin(uD),o=cos(uD);mat3 M=mat3(o,0.,-s,0.,1.,0.,s,0.,o);float e=uO.z,cs=cos(e),sn=sin(e);mat3 X=mat3(1.,0.,0.,0.,cs,sn,0.,-sn,cs);q=X*M*q;vN=X*M*n;vP=q;vC=c;vW=w;vK=k;float d=1./(1.-q.z*.16);gl_Position=vec4(q.x*uA.x*d+uO.x,q.y*uA.y*d+uO.y,-q.z*.3,1.);}';
  const FS = 'precision highp float;varying vec3 vN,vC,vP;varying float vW,vK;uniform float uG,uM,uP,uW,uX,uT;uniform vec3 uL;' +
    'void main(){if(uM>2.5){if(vW<uG||vW*.9+.02>uX)discard;float n=1.-abs(normalize(vN).z);gl_FragColor=vec4(vec3(.015,.1,.2)*.8+vec3(.1,.42,.55)*n*n,.8);return;}if(uM>1.5){float a=smoothstep(uG+.02,uG-.12,vW)*0.;float sc=step(vW*.9+.02,uX);float h=.42+.3*sin(vP.y*42.-uT*5.);if(vW<uG)discard;gl_FragColor=vec4(vec3(.42,1.,1.)*(h+.42+uP*.5)*sc,1.)*(.62+a);return;}' +
    'if(vW>uG)discard;float r=smoothstep(uG-.09,uG,vW)*step(uG,.995);if(uM>.5){gl_FragColor=vec4(mix(mix(vec3(.05,.06,.13),vec3(.4,1.,1.),r),vec3(1.),uW),1.);return;}' +
    'vec3 N=normalize(vN);if(N.z<0.)N=-N;vec3 c=vC;if(vK>.5&&uP<-.5)c=vec3(.3);float d=dot(N,normalize(vec3(-.45,.75,.62)));float b=.5+.28*smoothstep(-.12,-.06,d)+.26*smoothstep(.42,.48,d);' +
    'vec3 o=c*b*mix(vec3(.78,.92,1.08),vec3(1.05,1.03,.98),smoothstep(0.,.6,d));float rim=pow(1.-N.z,2.6);o+=vec3(.25,.85,1.)*rim*(.42+max(uP,0.)*.9);o+=vec3(1.)*smoothstep(.93,.96,dot(N,normalize(vec3(-.34,.6,.72))))*.22;' +
    'if(vK>1.5)o=c*(1.1+.25*sin(uT*4.));else if(vK>.5)o=c*(.86+.14*b);o+=c*max(uP,0.)*.35;o=mix(o,vec3(.5,1.,1.),r*.9);gl_FragColor=vec4(mix(o,vec3(1.),uW),1.);}';
  const LID = [[0.3, 0.62, 0.78], [0.1, 0.07, 0.12], [0.56, 0.53, 0.68]]; // geschlossene Augen: Farbe der Haut darum
  const cache = [];
  function start(cv, k) {
    let gl; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true }); } catch { } if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    let pr; try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); } catch (e) { console.warn('Fossil3D', e.message); return null; }
    const M = cache[k] || (cache[k] = FIG[k]()), puf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    // Augen: eigene Kopie der Farben mit geschlossenen Lidern
    const zu = M.E.slice(); for (let i = 0; i < M.n; i++) if (zu[i * 11 + 10] > 0.5) { zu.set(LID[k], i * 11 + 6); zu[i * 11 + 10] = 0; }
    const bE = puf(M.E), bZ = puf(zu), bL = puf(M.L), U = {}; for (const n of ['uA', 'uO', 'uT', 'uD', 'uR', 'uF', 'uG', 'uM', 'uP', 'uW', 'uX']) U[n] = gl.getUniformLocation(pr, n); const A = ['p', 'n', 'c', 'w', 'k'].map(n => gl.getAttribLocation(pr, n));
    const nimm = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; A.forEach((a, i) => { const s = i < 3 ? 3 : 1; if (a >= 0) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, s, gl.FLOAT, false, 44, o); } o += s * 4; }); };
    return {
      male(z) {
        const W = cv.width, H = cv.height, S = z.gr / Math.max(1, W), T = z.gr / Math.max(1, H); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        const u1 = (n, v) => gl.uniform1f(U[n], v), pul = 1 + 0.045 * Math.max(0, z.puls || 0); gl.uniform4f(U.uA, 2 * S * pul, 2 * T * pul, 0, 0); gl.uniform4f(U.uO, z.x / W * 2 - 1, 1 - z.y / H * 2, z.neig || 0.12, 0); u1('uT', z.t); u1('uD', z.dreh || 0); u1('uF', k === 2 ? 1 : 0); u1('uG', z.wuchs >= 1 ? 2 : z.wuchs); u1('uP', z.puls || 0); u1('uW', z.weiss || 0); u1('uX', z.gitter == null ? 1 : z.gitter);
        if (z.wuchs > 0) { nimm(z.wach ? bE : bZ); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); u1('uR', 0.013); u1('uM', 1); gl.drawArrays(gl.TRIANGLES, 0, M.n); gl.disable(gl.CULL_FACE); u1('uR', 0); u1('uM', 0); gl.drawArrays(gl.TRIANGLES, 0, M.n); }
        if (z.wuchs < 1 && z.gitter !== 0) { nimm(bZ); u1('uR', 0); u1('uM', 3); gl.drawArrays(gl.TRIANGLES, 0, M.n); /* dunkler Schatten: verdeckt die Linien der Rückseite */ u1('uR', 0.012); u1('uM', 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); nimm(bL); gl.drawArrays(gl.LINES, 0, M.l); }
      },
      weg() { for (const b of [bE, bZ, bL]) gl.deleteBuffer(b); gl.deleteProgram(pr); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }
  const api = { start, FIG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fossil3D = api;
})(typeof self !== 'undefined' ? self : this);
