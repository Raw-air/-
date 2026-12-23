/* 碧苑 — clothes as soft things: garments on hangers for the lines, crumpled heaps for the tops of the machines. (owner: uses)
   BY.cloth.hang(kind, material[, seed]) -> THREE.Mesh     kind 'tee'|'pants'|'towel'|'socks' ; origin = centre of the pole (d 32 mm), width along x, front +z, reaches .35 .. 1.05 m down
   BY.cloth.heap(set[, {edge, seed}]) -> THREE.Mesh        set 'me'|'npc' ; origin on the surface below ; edge = distance to the front edge (+z): one trouser leg hangs over it
   BY.cloth.mat(set) -> material of its own ; .setWet(m, 0..1) darker and shinier            one picture of 512 x 512 per set, one draw call per garment or heap, shapes are kept */
(function () {
  'use strict';
  const BY = window.BY, T = window.THREE; if (!BY.uses) return;
  const C = BY.cloth = {}, N = 512, mix = BY.lerp, sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, Z = [0, 0, 1];
  /* places in the picture: x0, y0, x1, y1 */
  const CELL = { front: [0, 0, 200, 256], back: [200, 0, 400, 256], shirt: [400, 0, 512, 128], rib: [400, 128, 512, 160], hanger: [400, 168, 432, 200], steel: [436, 168, 468, 200], peg: [472, 168, 504, 200], pants: [0, 256, 160, 512], towel: [160, 256, 320, 512], sock: [320, 256, 400, 384] };
  const PAL = {
    me: { shirt: '#3f6fa8', rib: '#2c527f', big: '217', over: '碧苑', ink: '#f2d34a', pants: '#3b414b', seam: '#23272e', towel: '#e9e3d6', stripe: '#d0605a', sock: '#f1f1ee', ring: '#c23a3a', hanger: '#7fb0cf', peg: '#f0c95a' },
    npc: { shirt: '#8a9450', rib: '#646e34', big: '早八', over: '拒絕', ink: '#f4eed8', pants: '#a58f6c', seam: '#7d6a4c', towel: '#e4bfc6', stripe: '#96586a', sock: '#8e9298', ring: '#35456b', hanger: '#d8d9da', peg: '#7fbf83' }
  };

  /* ================= the picture ================= */
  const pics = {}; const picture = set => {
    if (pics[set]) return pics[set]; const q = PAL[set] || PAL.npc, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = BY.rng(set === 'me' ? 217 : 58);
    const cell = (k, col, fn, folds) => {
      const [x, y, X, Y] = CELL[k], w = X - x, h = Y - y; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = col; g.fillRect(0, 0, w, h); if (fn) fn(w, h);
      if (folds) { for (let i = 0; i < w * h / 24; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)'; g.fillRect(r() * w, r() * h, 1, 1 + r() * 3); } g.filter = 'blur(4px)'; for (let i = 0; i < folds; i++) { const a = r() * w, b = a + (r() - .5) * w * .3, t = r() * h * .5; g.strokeStyle = i % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.14)'; g.lineWidth = 3 + r() * 7; g.beginPath(); g.moveTo(a, t); g.quadraticCurveTo((a + b) / 2 + (r() - .5) * 14, t + h * .3, b, t + h * (.4 + r() * .5)); g.stroke(); } g.filter = 'none'; } g.restore();
    };
    const text = (s, x, y, z, mx) => { g.font = '900 ' + z + 'px Bahnschrift,"Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = q.ink; g.fillText(s, x, y, mx); }, hem = (w, h) => { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.2; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(0, h - 12); g.lineTo(w, h - 12); g.stroke(); g.setLineDash([]); };
    cell('front', q.shirt, (w, h) => { text(q.big, w * .69, h * .3, 25, 60); hem(w, h); }, 9); cell('back', q.shirt, (w, h) => { text(q.over, w / 2, h * .22, 25, 120); text(q.big, w / 2, h * .46, 82, 136); hem(w, h); }, 9); cell('shirt', q.shirt, (w, h) => hem(w, h), 9); cell('rib', q.rib);
    cell('pants', q.pants, (w, h) => { g.fillStyle = q.seam; g.fillRect(0, 0, w, 11); g.fillStyle = 'rgba(0,0,0,.25)'; for (const x of [w * .02, w * .5]) g.fillRect(x, 0, 1.6, h); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w * .1, 13); g.quadraticCurveTo(w * .16, 34, w * .02, 46); g.stroke(); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, h - 11, w, 1.6); }, 10);
    cell('towel', q.towel, (w, h) => { g.fillStyle = q.stripe; for (const y of [.05, .90]) { g.fillRect(0, h * y, w, 9); g.fillRect(0, h * (y + .045), w, 4); } for (let i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.2)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); } }, 6);
    cell('sock', q.sock, (w, h) => { g.fillStyle = q.ring; g.fillRect(0, h * .05, w, 5); g.fillRect(0, h * .12, w, 5); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, h * .86, w, h * .14); }, 4); cell('hanger', q.hanger); cell('steel', '#a9afb5'); cell('peg', q.peg);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return pics[set] = t;
  };
  C.mat = set => BY.gfx.dynMaterial({ map: picture(set), two: true, rough: .93 }); const shared = {}, same = set => shared[set] || (shared[set] = C.mat(set));
  C.setWet = (m, k) => { const v = 1 - .42 * k; m.color.setRGB(v, v, v * (1 + .03 * k)); m.wet = k * .5; };

  /* ================= shapes ================= */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const Build = function () {
    const p = [], uv = [], ix = [], seam = []; const B = {
      /* surface: f(s, t) -> [x, y, z[, S, T]] ; closed: the last column lies on the first one (their normals are shared) */
      grid(nu, nv, k, f, closed) { const o = p.length / 3, c = CELL[k]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv), s = q[3] === undefined ? i / nu : q[3], t = q[4] === undefined ? j / nv : q[4]; p.push(q[0], q[1], q[2]); uv.push((c[0] + 4 + (c[2] - c[0] - 8) * s) / N, 1 - (c[1] + 4 + (c[3] - c[1] - 8) * t) / N); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } if (closed) for (let j = 0; j <= nv; j++) seam.push(o + j * (nu + 1), o + j * (nu + 1) + nu); return B; },
      /* tube along points ; ref = direction that never lies along the path ; flat = thickness along ref */
      tube(pts, r, n, k, ref, flat) { const m = pts.length - 1; return B.grid(n, m, k, (s, t) => { const j = Math.round(t * m), d = unit(sub(pts[Math.min(m, j + 1)], pts[Math.max(0, j - 1)])), A = unit(cross(d, ref)), Q = unit(cross(A, d)), a = s * PI * 2, R = typeof r === 'number' ? r : r[j], u = cos(a) * R, v = sin(a) * R * (flat || 1), q = pts[j]; return [q[0] + A[0] * u + Q[0] * v, q[1] + A[1] * u + Q[1] * v, q[2] + A[2] * u + Q[2] * v]; }, true); },
      end() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal.array; for (let i = 0; i < seam.length; i += 2) { const a = seam[i] * 3, b = seam[i + 1] * 3, v = unit([n[a] + n[b], n[a + 1] + n[b + 1], n[a + 2] + n[b + 2]]); for (let e = 0; e < 3; e++) n[a + e] = n[b + e] = v[e]; } g.computeBoundingSphere(); return g; }
    }; return B;
  };
  const hook = B => { const h = []; for (let i = 0; i <= 7; i++) { const a = (-38 + i * 31) * PI / 180; h.push([.0225 * cos(a), .0225 * sin(a), 0]); } h.push([-.006, -.034, 0], [0, -.048, 0], [0, -.066, 0]); B.tube(h, .0019, 4, 'steel', Z); };
  const peg = (B, x, y, z) => B.tube([[x, y, z], [x, y - .06, z]], .0075, 4, 'peg', Z);
  const SHAPE = {
    tee(B, r) {
      const f1 = r() * 6.3, f2 = r() * 6.3, f3 = r() * 6.3, L = .66, K = .078, ys = x => -.05 - .36 * abs(x), w = v => v < .12 ? .207 + .3 * v : .243 - .014 * (v - .12), sw = (r() - .5) * .04, deep = sd => sd > 0 ? .075 : .016, D = v => .010 + .036 * BY.smooth(0, .35, v);
      for (const sd of [1, -1]) {
        B.grid(12, 8, sd > 0 ? 'front' : 'back', (s, v) => { const u = s * 2 - 1, x = u * w(v), a = abs(x) < K ? ys(K) - deep(sd) * Math.sqrt(1 - x * x / K / K) : ys(x), y = mix(a, -.056 - L + .012 * sin(u * 3 + f3), v), fo = .026 * Math.pow(v, 1.1) * (.62 * sin(4.4 * u + f1 * sd + 1.2 * v) + .42 * sin(7.5 * u + f2 + sd + 2 * v)); return [x + sw * v * v, y, sd * (D(v) * (1 - Math.pow(abs(u), 3.5)) + fo * (1 - Math.pow(u, 4))) + .012 * sin(v * 5 + f3) * v, sd > 0 ? s : 1 - s, v]; });
        B.grid(10, 1, 'rib', (s, v) => { const t = s * 2 - 1, x = t * K * (1 + .14 * v); return [x, ys(K) - deep(sd) * Math.sqrt(Math.max(0, 1 - t * t)) - v * .019 * (abs(t) > .98 ? .2 : 1) + .002, sd * (D(.03 + v * .04) * (1 - Math.pow(abs(x) / .21, 3.5)) + .0035)]; });
      }
      for (const s of [-1, 1]) { const ph = r() * 6.3; B.grid(8, 3, 'shirt', (q, t) => { const a = q * PI * 2, c = .5 + .5 * cos(a), d = mix(.012, .027, Math.sqrt(t)) * (1 + .3 * sin(a * 2 + ph)); return [s * mix(mix(.196, .192, t), mix(.205, .300, t), c), mix(mix(-.262, -.372, t), mix(-.124, -.308, Math.pow(t, .9)), c), d * sin(a)]; }, true); }
      hook(B); B.tube([[-.18, -.139, 0], [-.166, -.127, 0], [-.08, -.092, 0], [0, -.060, 0], [.08, -.092, 0], [.166, -.127, 0], [.18, -.139, 0], [.166, -.15, 0], [0, -.152, 0], [-.166, -.15, 0], [-.18, -.139, 0]], .0045, 4, 'hanger', Z);
    },
    pants(B, r) {
      const L = .95, rise = .27, f = [r() * 6.3, r() * 6.3], sz = (r() - .5) * .05; for (const s of [-1, 1]) { const q0 = f[s > 0 ? 1 : 0]; B.grid(10, 8, 'pants', (q, v) => { const y = L * v, t = Math.max(0, (y - rise) / (L - rise)), a = q * PI * 2, dz = mix(.012 + .024 * BY.smooth(0, .2, y), .042, t) * (1 + .25 * sin(a * 3 + q0 + y * 2.5) * Math.min(1, v * 5)); return [s * (mix(.1, .098, t) + .010 * sin(y * 6 + q0) * t + mix(.101, .080, t) * cos(a)), -.092 - y, dz * sin(a) + .012 * sin(y * 7 + q0 * 2) * t + sz * y]; }, true); }
      hook(B); B.tube([[-.17, -.072, 0], [0, -.066, 0], [.17, -.072, 0]], .005, 4, 'hanger', Z); for (const s of [-1, 1]) for (const z of [-1, 1]) peg(B, s * .13, -.058, z * .012);
    },
    towel(B, r) {
      const w = .36, a = .46, b = .38, R = .019, P = [], f = [r() * 6.3, r() * 6.3, r() * 6.3]; for (let i = 0; i <= 5; i++) P.push([-R, -b * (1 - i / 5), -1]); for (let i = 1; i < 4; i++) P.push([-R * cos(i / 4 * PI), R * sin(i / 4 * PI), 0]); for (let i = 0; i <= 6; i++) P.push([R, -a * i / 6, 1]); const m = P.length - 1;
      B.grid(7, m, 'towel', (s, t) => { const q = P[Math.round(t * m)], u = s - .5, d = Math.max(0, -q[1]); let z = q[0] + q[2] * (.004 + .012 * d) + (.012 * BY.smooth(0, .28, d) + .006 * d) * (sin(u * 9 + f[q[2] > 0 ? 0 : 1] + d * 1.3) + .5 * sin(u * 20 + f[2] - d * 2)); if (q[2] > 0) z = Math.max(z, .011); if (q[2] < 0) z = Math.min(z, -.011); return [u * w * (1 - .05 * BY.smooth(0, .5, d)), q[1], z]; }); for (const x of [-.13, .13]) for (const z of [-1, 1]) peg(B, x, .024, z * .028);
    },
    socks(B, r) {
      const Q = [[-.028, 0], [-.115, .002], [-.19, .012], [-.23, .032], [-.27, .058], [-.297, .074], [-.304, .078]], R = [.040, .036, .042, .040, .036, .024, .002]; [-.07, .06].forEach((x, i) => { const a = 1.57 + (i ? .34 : -.3) + (r() - .5) * .3, n = sin(a), c = cos(a); B.tube(Q.map(q => [x + q[1] * n, q[0], q[1] * c]), R, 8, 'sock', [c, 0, -n], .24); peg(B, x, .024, .028); });
    }
  };
  const shapes = {}; C.hang = (kind, m, seed) => { const k = kind + (seed || 1); if (!shapes[k]) { const B = Build(); SHAPE[kind](B, BY.rng((seed || 1) * 37 + kind.length)); shapes[k] = B.end(); } const o = new T.Mesh(shapes[k], m || same('me')); o.name = 'use:' + kind; return o; };

  /* crumpled piece: half an ellipsoid with folds */
  const lump = (B, k, x, y, z, a, b, c, ry, r, am) => { const K = [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3], cs = cos(ry), sn = sin(ry); B.grid(14, 6, k, (s, t) => { const h = t * PI / 2, sh = t >= 1 ? 0 : Math.pow(cos(h), .55), hh = sin(h), g = s * PI * 2, f = 1 + am * (sin(g * 3 + K[0] + hh * 3) + .7 * sin(g * 5 + K[1] - hh * 4) + .5 * sin(g * 8 + K[2])), X = sin(g) * a * sh * f, W = cos(g) * c * sh * f; return [x + X * cs + W * sn, y + b * hh * (1 + am * .8 * sin(g * 2 + K[3]) * sh), z - X * sn + W * cs]; }, true); };
  C.heap = (set, o) => {
    o = o || {}; set = PAL[set] ? set : 'npc'; const e = o.edge || 0, k = 'heap' + (o.seed || 1) + '_' + e.toFixed(2);
    if (!shapes[k]) {
      const B = Build(), r = BY.rng((o.seed || 1) * 53 + 5); lump(B, 'towel', 0, 0, 0, .185, .09, .15, .3, r, .11); lump(B, 'pants', .075, .04, -.03, .15, .09, .11, -.5, r, .14); lump(B, 'shirt', -.065, .055, .01, .135, .10, .115, .9, r, .15); lump(B, 'sock', .095, .115, .035, .062, .04, .036, .4, r, .1);
      if (e) { const P = [[.05, 0], [.045, e * .5], [.018, e - .025], [-.004, e + .012], [-.09, e + .022], [-.19, e + .016], [-.27, e + .024]], a0 = r() * 6; B.grid(6, 6, 'pants', (s, t) => { const j = Math.round(t * 6), u = s - .5, q = P[j], b = .022 * (1 - 4 * u * u) + .004 * sin(u * 15 + a0 + j * .6); return [.085 + .008 * j + u * (.15 + .004 * j), q[0] + (j < 4 ? b : 0), q[1] + (j > 2 ? b : 0), s, .3 + .7 * t]; }); }
      shapes[k] = B.end();
    }
    const m = new T.Mesh(shapes[k], same(set)); m.name = 'use:heap'; return m;
  };
})();
