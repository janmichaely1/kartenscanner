// Rechnet die Riesenblüte (Jans Wahl: „Urwaldblüte“) als 3D-Modell und schreibt das fertige Bilderblatt pflanzen-bluete.webp.
// 10 Stufen von der Knospe bis offen, oben in Rot (Riesenblüte), unten in Grün (Blütenschild). Als fertiges Bild, weil das Rechnen auf dem Handy zu lange dauert.
// Aufruf: node tools/bluete/bluete.js   (braucht Playwright). Maße stehen auch in pflanzen.js (BW, BH, BX, BY).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const malen = () => {
  const TAU = Math.PI * 2, { sin, cos, abs, hypot: hyp } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, fr = v => v - Math.floor(v), h1 = (a, b = 0) => fr(sin(a * 127.1 + b * 311.7) * 43758.5453), A = ArenaHD.kit.BAU;
  // gewölbte Blattfläche: Fuß [x, y, z], Richtung az, Steigung el(u), Länge len, halbe Breite w(u), Wölbung cup, Welle, val(u, s) = [Helligkeit, Farbe]
  function flaeche(b, o) {
    const k = b.k, nu = Math.ceil(o.len * k * 1.2), W = o.w, mw = Math.max(...[0.2, 0.35, 0.5, 0.65, 0.8].map(W)), nv = Math.ceil(mw * 2 * k * 1.25), ca = cos(o.az), sa = sin(o.az), C = []; let r = 0, y = 0; for (let i = 0; i <= nu + 1; i++) { const e = o.el(i / nu); C.push([r, y, e]); r += cos(e) * o.len / nu; y += sin(e) * o.len / nu; }
    const pos = (i, s) => { const u = Math.min(1, i / nu), [r, y, e] = C[i], w = W(u), q = s * w, l = (o.cup || 0) * s * s * w + (o.welle ? o.welle(u, s) : 0), R = r - sin(e) * l; return [o.x + ca * R - sa * q, o.y + y + cos(e) * l, o.z + sa * R + ca * q]; }, reihe = i => Array.from({ length: nv + 2 }, (_, j) => pos(i, j / nv * 2 - 1));
    let P = reihe(0); for (let i = 0; i < nu; i++) { const Q = reihe(i + 1), u = i / nu; for (let j = 0; j <= nv; j++) {
      const v = o.val(u, j / nv * 2 - 1), p = P[j], c = Q[j], d = P[j + 1], ux = c[0] - p[0], uy = c[1] - p[1], uz = c[2] - p[2], vx = d[0] - p[0], vy = d[1] - p[1], vz = d[2] - p[2], nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux, l = hyp(nx, ny, nz) || 1; let N = b.nrm(nx / l, ny / l, nz / l), hin = false; if (N[2] < 0) { N = [-N[0], -N[1], -N[2]]; hin = true; }
      const [X, Y, D] = b.pkt(...p), px = Math.floor((X + b.ox) * k), py = Math.floor((Y + b.oy) * k); for (let a = 0; a < 4; a++) { const qx = px + (a & 1), qy = py + (a >> 1), n = qy * b.W + qx, t = D - ((a & 1) + (a >> 1)) * 0.02; if (qx >= 0 && qy >= 0 && qx < b.W && qy < b.H && t > b.Z[n]) b.set(n, t, N[0], N[1], N[2], hin && o.hinten != null ? o.hinten : v[1], v[0]); } } P = Q; }
  }
  const spitz = (m, p) => u => m * Math.pow(sin(Math.PI * Math.pow(cl(u, 0.001, 0.999), p)), 0.8) + 0.25 * (1 - u), breit = m => u => m * (0.22 + 0.78 * ss(0, 0.55, u)) * Math.sqrt(cl((1 - u) / 0.22));
  const adern = (u, s, n, k) => -Math.max(0, 1 - abs(fr(s * n * 0.5 + 0.5) - 0.5) * 8) * k * (1 - u * 0.6) - Math.max(0, 1 - abs(s) * 14) * k * 1.4;
  const GOLD = { P: ['#a85008', '#f09a18', '#ffd23c', '#fff29a', '#ffffff'], glut: true }, KELCH = { P: ['#06200f', '#125028', '#268a3a', '#66c84e', '#d0f690'] }, FADEN = { P: ['#7a2c0c', '#d86a14', '#ffa030', '#ffd468', '#fff8d0'] };
  const ROT = [{ P: ['#3c0616', '#8c1028', '#d82838', '#ff6450', '#ffc49a'] }, { P: ['#7c2a18', '#d87848', '#ffc890', '#fff0cc', '#ffffff'] }, { P: ['#24040c', '#5c0c1c', '#9c2028', '#d84838', '#ff9068'] }, GOLD, KELCH, FADEN];
  const GRUEN = [{ P: ['#042c20', '#0a6044', '#1ca864', '#6ce48a', '#dcffd0'] }, { P: ['#3c7a18', '#8cc838', '#d8f474', '#f8ffc4', '#ffffff'] }, { P: ['#021a16', '#064030', '#107050', '#34b070', '#94f0a8'] }, GOLD, { P: ['#041a12', '#0a3c26', '#186a3c', '#3ca858', '#a8ec98'] }, FADEN];
  const bluete = (b, o) => { // o = 0 Knospe … 1 offen
    const q0 = 0.4 + 0.6 * o; for (let i = 0; i < 8; i++) flaeche(b, { x: 0, y: -1, z: 0, az: 0.2 + i / 8 * TAU, len: 44 * (i % 2 ? 1 : 0.86) * q0, w: u => spitz(8, 0.62)(u) * q0 * (1 - 0.08 * fr(u * 9)), el: u => 0.42 - u * 0.95, cup: 0.28, val: (u, s) => [0.02 + Math.max(0, 1 - abs(s) * 13) * 0.22 + Math.max(0, 1 - abs(fr(u * 8 - abs(s) * 1.4) - 0.5) * 9) * 0.12 - 0.04 * abs(s), 4] });
    for (const lage of [0, 1]) for (let i = 0; i < 5; i++) { const az = (i + lage * 0.5) / 5 * TAU + 0.35, sd = i + lage * 7, el0 = 1.5 - o + (lage ? 0.18 : 0), cu = -(0.2 + 1.25 * o);
      flaeche(b, { x: cos(az) * 3, y: 1 + lage * 1.6, z: sin(az) * 3, az, len: (lage ? 33 : 41) * (0.45 + 0.55 * o), w: u => breit(lage ? 13.5 : 15.5)(u) * (0.35 + 0.65 * o) * (1 + 0.05 * sin(u * 13 + sd)), el: u => el0 + cu * u * u + 0.9 * (1 - o) * u, cup: -0.16 + 0.5 * (1 - o), welle: (u, s) => sin(u * 11 + sd * 2 + (s > 0 ? 1.4 : 0)) * 1.5 * s * s * u, hinten: 2,
        val: (u, s) => { const gx = u * 5.4, gy = s * 2.7 + sd, ix = Math.floor(gx), iy = Math.floor(gy), qx = fr(gx) - 0.3 - 0.4 * h1(ix, iy), qy = fr(gy) - 0.3 - 0.4 * h1(iy, ix + 3), r = 0.17 + 0.17 * h1(ix + 5, iy), d = hyp(qx, qy); if (d < r && u < 0.93 && abs(s) < 0.9) return [0.16 - 0.2 * d / r, 1]; return [-0.03 + 0.15 * u - (d < r + 0.09 ? 0.13 : 0) + (abs(s) > 0.88 || u > 0.96 ? 0.16 : 0) + adern(u, s, 5, 0.05), 0]; } }); }
    const R = 9.5 * q0, K = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; K.push([cos(a) * R, 5 + 1.5 * o + 0.5 * sin(a * 7), sin(a) * R, 2.5 * (0.5 + 0.5 * o)]); } b.kette(K, 2, 0.12, 0.25); // Wulst um den Kelch
    for (let i = 0; i < 140; i++) { const q = Math.sqrt(i / 140) * R * 0.93, a = i * 2.4; b.kugel(cos(a) * q, 4 + 1.2 * (1 - q / R), sin(a) * q, 1, 3, 0.12 - 0.3 * q / R); }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 2 + Math.sqrt(i / 13) * 5.4 * o; b.kette([[cos(a) * q, 4, sin(a) * q, 0.9], [cos(a) * q * 1.15, 9 + 2 * o, sin(a) * q * 1.15, 0.55], [cos(a) * q * 1.2, 10 + 2 * o, sin(a) * q * 1.2, 1.1]], 5, 0.12); }
  };
  const BW = 100, BH = 76, BX = 50, BY = 42, K = 5, c = document.createElement('canvas'); c.width = BW * K * 5; c.height = BH * K * 4; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (let i = 0; i < 10; i++) { const b = new A.Bau(BW, BH, BX, BY, K * 2); bluete(b, (i + 1) / 10); [ROT, GRUEN].forEach((M, m) => g.drawImage(b.bild(M, 3).cv, i % 5 * BW * K, (Math.floor(i / 5) + m * 2) * BH * K, BW * K, BH * K)); }
  return c.toDataURL('image/webp', 0.86);
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; }); await p.setContent('<body></body>');
  for (const m of fs.readFileSync(path.join(R, 'index.html'), 'utf8').matchAll(/<script src="([\w-]+\.js)/g)) if (/^(arena|typen|fit|skills|alter|orden)/.test(m[1]) && !/worker/.test(m[1])) await p.addScriptTag({ path: path.join(R, m[1]) });
  const d = await p.evaluate(malen), f = path.join(R, 'pflanzen-bluete.webp'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log('pflanzen-bluete.webp', Math.round(fs.statSync(f).size / 1024) + ' KB'); await b.close();
})();
