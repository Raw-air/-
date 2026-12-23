/* 碧苑 — 保證金, the cat: smooth skins around curves, tabby pattern in the vertex colours, legs with knees, a tail of six joints. (owner: missions)
   BY.story.mesh.cat() -> Object3D   real size, front +z, paws on y = 0. All cats share their geometry and two materials (about 17 draw calls each).
     .anim(t, {walk: 0..1, sit: 0..1, loaf: 0..1, look: rad (to its left +), purr: 0..1})     t runs on with the way it walks: one stride per 0.57 */
(function () {
  'use strict';
  const BY = window.BY, T = window.THREE, ST = BY.story, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;

  /* ================= numbers ================= */
  /* colours of the fur */
  const HUE = { base: 0xd58438, light: 0xe9b26c, dark: 0xa4541c, white: 0xf5ead9, pink: 0xd88f88, black: 0x1a1210, eye: 0xb7c648 };
  /* rings of a skin: [x, y, z, half width, half height] from the first to the last, smooth curves between them */
  const BODY = [[0, .212, -.202, .006, .006], [0, .208, -.193, .037, .041], [0, .198, -.160, .059, .067], [0, .192, -.105, .067, .074], [0, .185, -.030, .071, .080], [0, .188, .045, .065, .075], [0, .200, .105, .055, .069], [0, .228, .146, .043, .053], [0, .258, .172, .036, .042], [0, .282, .190, .029, .031]];
  const HIP = [0, .195, -.130], NECK = [0, .268, .176];                                       // pivots of the body and of the head
  const FORE = { at: [.036, .165, .112], up: [[0, .043, -.004, .001, .002], [0, .037, -.003, .0105, .0145], [0, .018, 0, .0195, .0262], [0, -.004, .001, .0218, .0290], [0, -.034, .002, .0186, .0236], [0, -.078, 0, .0150, .0170]], low: [[0, .006, 0, .0150, .0168], [0, -.044, .001, .0124, .0134], [0, -.066, .005, .0148, .0175], [0, -.080, .011, .0162, .0225], [0, -.0895, .011, .0120, .0165]], knee: [0, -.075, 0] };
  const HIND = { at: [.040, .185, -.125], up: [[0, .050, -.002, .001, .002], [0, .041, -.001, .0125, .0205], [.003, .008, .003, .0290, .0480], [.004, -.044, .009, .026, .041], [0, -.088, .009, .0160, .0215]], low: [[0, .006, 0, .0155, .0190], [0, -.034, -.024, .0124, .0135], [0, -.060, -.023, .0112, .0126], [0, -.083, -.007, .0146, .0200], [0, -.0985, .005, .0130, .0225]], knee: [0, -.085, .010] };
  const EAR = [[.0325, .060, .030, .0250, .0130], [.0365, .078, .027, .0215, .0110], [.0415, .0935, .024, .0130, .0070], [.0450, .1065, .021, .0009, .0009]];
  const TAIL = { at: [0, .214, -.192], n: 6, len: .046, r0: .0138, r1: .0088 };
  const FUR = { stride: 11, swing: .46, fold: .75, blink: [.23, .965] };

  /* ================= building ================= */
  const col = {}; for (const k in HUE) col[k] = new T.Color(HUE[k]); const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], C = k => [col[k].r, col[k].g, col[k].b], ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t * t * t);
  /* parts are collected in one buffer: {p: positions, c: colours, u: uv, i: indices} */
  const part = () => ({ p: [], c: [], u: [], i: [] });
  /* skin around a curve in a plane x = const. paint(k 0..1 along, a angle (PI/2 = top or front), x, y, z) -> [r,g,b] */
  const skin = (o, rows, seg, sub, paint, mir) => {
    const n = rows.length, R = (n - 1) * sub + 1, at = (i, k) => rows[Math.max(0, Math.min(n - 1, i))][k], g = [], b0 = o.p.length / 3;
    for (let r = 0; r < R; r++) { const i = Math.min(n - 2, Math.floor(r / sub)), t = r / sub - i, v = []; for (let k = 0; k < 5; k++) v.push(cr(at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k), t)); v[3] = Math.max(.0004, v[3]); v[4] = Math.max(.0004, v[4]); g.push(v); }
    for (let r = 0; r < R; r++) {
      const v = g[r], a = g[Math.max(0, r - 1)], b = g[Math.min(R - 1, r + 1)]; let ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;            // tangent in the y-z plane ; across: x ; the third direction = tangent x across
      for (let j = 0; j < seg; j++) { const q = j / seg * 2 * PI, sx = cos(q) * v[3], s = sin(q) * v[4], x = (v[0] + sx) * (mir ? -1 : 1), y = v[1] + tz * s, z = v[2] - ty * s; o.p.push(x, y, z); o.c.push(...paint(r / (R - 1), q, x, y, z)); o.u.push(j / seg * 4, r / (R - 1) * (R / 6)); }
    }
    const f = (A, B, D) => { if (mir) o.i.push(b0 + A, b0 + D, b0 + B); else o.i.push(b0 + A, b0 + B, b0 + D); };
    for (let r = 0; r < R - 1; r++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, A = r * seg + j, B = r * seg + k, D = A + seg, E = B + seg; f(A, B, D); f(B, E, D); }
    return o;
  };
  /* a ball that is pushed into shape: form(dx,dy,dz) -> [x,y,z] */
  const ball = (o, w, h, form, paint) => { const b0 = o.p.length / 3; for (let i = 0; i <= h; i++) for (let j = 0; j < w; j++) { const v = i / h * PI, q = j / w * 2 * PI, dx = sin(v) * cos(q), dy = cos(v), dz = sin(v) * sin(q), p = form(dx, dy, dz); o.p.push(p[0], p[1], p[2]); o.c.push(...paint(dx, dy, dz)); o.u.push(j / w * 5, i / h * 3); } for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const k = (j + 1) % w, A = b0 + i * w + j, B = b0 + i * w + k, D = A + w, E = B + w; if (i) o.i.push(A, B, D); if (i < h - 1) o.i.push(B, E, D); } return o; };
  const egg = (o, x, y, z, rx, ry, rz, c, w, h) => ball(o, w || 10, h || 8, (a, b, d) => [x + a * rx, y + b * ry, z + d * rz], () => c);
  const geo = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); g.computeVertexNormals(); return g; };

  /* the tabby pattern: curved bands over the back, a dark line on the spine, white below */
  const coat = (k, a, x, y, z) => { const up = sin(a), side = abs(cos(a)); let c = mix(C('base'), C('light'), ss(.15, -.5, up)); const s = sin(z * 88 + side * 2.4 + .7 * sin(z * 37)); c = mix(c, C('dark'), .82 * ss(.12, .6, s) * ss(-.4, .15, up)); c = mix(c, C('dark'), .75 * ss(.26, .12, side) * ss(0, .5, up)); c = mix(c, C('white'), ss(-.5, -.8, up)); return mix(c, C('white'), ss(.07, .13, z) * ss(.25, -.25, up)); };
  const limb = (y0, sock) => (k, a, x, y) => { const h = y + y0; let c = mix(C('base'), C('light'), .25); c = mix(c, C('dark'), .7 * ss(.2, .7, sin(h * 175 + 1)) * ss(.02, .07, h)); return mix(c, C('white'), ss(sock, sock - .012, h)); };
  const face = (dx, dy, dz) => { let c = C('base'); if (dy > .1) c = mix(c, C('dark'), .8 * ss(.25, .8, cos(dx * 17)) * ss(.28, .5, dy) * ss(-.5, .1, dz)); c = mix(c, C('dark'), .7 * ss(.3, .8, sin(dy * 17 + 1)) * ss(.55, .75, abs(dx)) * ss(.75, .3, dy)); c = mix(c, C('dark'), .6 * ss(-.2, -.6, dz) * ss(.2, .8, sin(dy * 15))); const m = Math.exp(-((dx / .46) ** 2 + ((dy + .36) / .36) ** 2)) * (dz > 0 ? 1 : 0); return mix(c, C('white'), Math.max(ss(.3, .55, m), ss(-.5, -.75, dy) * ss(-.3, .2, dz))); };

  let G0 = null; const MAT = {};
  const build = () => {
    const g = {}, v = HIP; g.body = geo(skin(part(), BODY.map(r => [r[0], r[1] - v[1], r[2] - v[2], r[3], r[4]]), 20, 4, (k, a, x, y, z) => coat(k, a, x, y, z + v[2])));
    const h = ball(part(), 24, 18, (x, y, z) => { const m = z > 0 ? Math.exp(-((x / .40) ** 2 + ((y + .34) / .32) ** 2)) : 0, k = Math.exp(-((abs(x) - .78) ** 2 + (y + .22) ** 2) / .1); return [x * .0585 + Math.sign(x) * k * .0055, y * .0505 + .030 + (y > .5 ? -(y - .5) * .008 : 0), z * .0535 + .030 + m * .0185]; }, face);
    for (const s of [0, 1]) skin(h, EAR, 12, 4, (k, a) => mix(mix(C('base'), C('dark'), .35 + k * .4), C('pink'), ss(.35, .7, sin(a) * -1) * ss(.9, .6, k)), s === 1);
    egg(h, 0, .0205, .0985, .0062, .0042, .0040, C('pink')); for (const s of [-1, 1]) skin(h, [[s * .0004, .0170, .0990, .0009, .0009], [s * .0045, .0118, .0982, .0009, .0009], [s * .0105, .0122, .0925, .0007, .0007]], 4, 3, () => mix(C('dark'), C('black'), .5));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = .0165 + i * .0035, b = h.p.length / 3, w = [[s * .017, y, .091], [s * .017, y + .0009, .0905], [s * .067, y + (i - 1) * .011 + .002, .074]]; for (const p of w) { h.p.push(...p); h.c.push(...C('white')); h.u.push(0, 0); } h.i.push(b, b + 1, b + 2, b, b + 2, b + 1); } g.head = geo(h);
    const e = part(); for (const s of [-1, 1]) { egg(e, s * .0238, 0, .0748, .0112, .0106, .0068, C('eye'), 14, 10); egg(e, s * .0246, 0, .0800, .0030, .0084, .0030, C('black'), 8, 8); } g.eyes = geo(e);
    for (const [k, L, sock] of [['fore', FORE, .052], ['hind', HIND, .034]]) { g[k + 'U'] = geo(skin(part(), L.up, 12, 4, limb(L.at[1], sock))); g[k + 'L'] = geo(skin(part(), L.low, 12, 4, limb(L.at[1] + L.knee[1], sock))); }
    g.tail = []; for (let i = 0; i < TAIL.n; i++) { const r = q => TAIL.r0 + (TAIL.r1 - TAIL.r0) * q / TAIL.n, l = TAIL.len, last = i === TAIL.n - 1, rows = [[0, -.004, 0, r(i) * .9, r(i) * .9], [0, .006, 0, r(i), r(i)], [0, l * .6, 0, r(i + .6), r(i + .6)], [0, l + .003, 0, r(i + 1), r(i + 1)]]; if (last) rows.push([0, l + .016, 0, r(i + 1) * .72, r(i + 1) * .72], [0, l + .022, 0, .0006, .0006]); g.tail.push(geo(skin(part(), rows, 9, 4, (k, a, x, y) => last && y > l * .55 ? C('white') : mix(C('base'), C('dark'), .85 * ss(.25, .6, sin(y / l * PI) - (i === 0 ? .3 : 0)))))); } return g;
  };
  /* short strokes of light and dark: hair */
  const hair = () => { const c = document.createElement('canvas'), r = BY.rng(31); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#ececec'; g.fillRect(0, 0, 128, 128); g.lineWidth = 1; for (let i = 0; i < 1500; i++) { const x = r() * 128, y = r() * 128, l = 4 + r() * 8, v = r() < .5 ? 175 + r() * 40 : 255; g.strokeStyle = `rgba(${v},${v},${v},.5)`; for (const k of [0, -128]) { g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + (r() - .5) * 3, y + k + l); g.stroke(); g.beginPath(); g.moveTo(x, y + k + 128); g.lineTo(x, y + k + 128 + l); g.stroke(); } } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const mat = () => { if (!MAT.fur) { MAT.fur = BY.gfx.dynMaterial({ map: hair(), color: 0xffffff, rough: .93, vertexColors: true }); MAT.eye = BY.gfx.dynMaterial({ color: 0xffffff, rough: .12, vertexColors: true }); } return MAT; };

  /* ================= the cat ================= */
  ST.mesh.cat = () => {
    const G = G0 || (G0 = build()), M = mat(), g = new T.Group(), b = new T.Group(), mesh = (q, p, x, y, z) => { const o = new T.Mesh(q, M.fur); o.position.set(x || 0, y || 0, z || 0); p.add(o); return o; }, grp = (p, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); p.add(o); return o; }; g.name = 'cat'; g.add(b);
    const trunk = mesh(G.body, b), head = grp(b, NECK[0], NECK[1] - HIP[1], NECK[2] - HIP[2]); mesh(G.head, head); const eyes = new T.Mesh(G.eyes, M.eye); eyes.position.y = .0375; head.add(eyes);
    const legs = []; for (const [k, L, s] of [['hind', HIND, 1], ['fore', FORE, 1], ['hind', HIND, -1], ['fore', FORE, -1]]) { const u = grp(b, L.at[0] * s, L.at[1] - HIP[1], L.at[2] - HIP[2]); mesh(G[k + 'U'], u); const l = grp(u, L.knee[0], L.knee[1], L.knee[2]); mesh(G[k + 'L'], l); legs.push({ u, l, fore: k === 'fore' }); }            // in the order in which a walking cat lifts its feet
    const tail = []; let p = b, at = [TAIL.at[0], TAIL.at[1] - HIP[1], TAIL.at[2] - HIP[2]]; for (let i = 0; i < TAIL.n; i++) { const q = grp(p, at[0], at[1], at[2]); mesh(G.tail[i], q); tail.push(q); p = q; at = [0, TAIL.len, 0]; }
    g.anim = (t, o) => {
      const w = o && o.walk || 0, s = o && o.sit || 0, f = o && o.loaf || 0, z = 1 - Math.max(s, f), P = t * FUR.stride, purr = o && o.purr || 0;
      b.position.set(HIP[0], HIP[1] - s * .120 - f * .123 + abs(sin(P)) * .005 * w, HIP[2] + s * -.012); b.rotation.x = -.55 * s; b.rotation.z = sin(P) * .03 * w;
      for (let i = 0; i < 4; i++) { const L = legs[i], q = P + i * PI / 2, a = -sin(q) * FUR.swing * w * z, k = Math.max(0, cos(q)) * FUR.fold * w * z; if (L.fore) { L.u.rotation.x = a + .55 * s - 1.35 * f; L.l.rotation.x = k + 2.85 * f; L.u.scale.y = 1 + .13 * s; } else { L.u.rotation.x = a - 1.35 * s - 1.75 * f; L.l.rotation.x = k * .8 + 1.9 * s + 1.45 * f; } }            // sitting: haunch on the floor, the paw stands flat before it ; loaf: forepaws tucked under the chest
      for (let i = 0; i < TAIL.n; i++) { const q = tail[i], v = sin(t * 1.7 - i * .7) * (.10 + i * .035); q.rotation.x = i ? (.24 + sin(t * .9) * .03) * z + (i === 2 ? .35 * s + .5 * f : 0) : -1.05 * z - 1.40 * s - 2.15 * f; q.rotation.z = v * (1 - .7 * Math.max(s, f)) + (i > 1 ? .52 : i ? .3 : .08) * Math.max(s, f); }            // at rest the tail falls to the floor and curls round the paws
      head.rotation.y = (o && o.look || 0) + sin(t * .6) * .2 * (1 - purr); head.rotation.x = .50 * s + .10 * f - purr * .18; head.rotation.z = purr * .16 * sin(t * 1.3); head.position.y = NECK[1] - HIP[1] + sin(P * 2) * .0025 * w; const c = (t * FUR.blink[0]) % 1; eyes.scale.y = c > FUR.blink[1] ? .08 : 1 - .72 * purr; const br = 1 + sin(t * (purr ? 9 : 2.4)) * (purr ? .006 : .012); trunk.scale.set(br, 1, 1);
    };
    g.head = head; g.anim(0, {}); return g;
  };
})();
