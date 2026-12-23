/* 碧苑 — what vehicles look like: takes the hidden dyn models of js/world/areas/vehicles_dyn.js out of a pool and poses them; the arms and legs of the player while riding. (owner: vehicles)
   Internal to vehicles.js:
     BY.vehModels.init()                          finds the pool (dyn entries with type 'veh'); called once after the world is loaded
       .designs(kind) -> [names]   .dims(kind, design) -> measures   .nearest(kind, color) -> design with the most similar colour   .left(kind, design, mode) -> free copies
       .take(kind, design, mode) -> rig | null     mode 'parked' (one piece) | 'ride' (separate moving parts)      .give(rig)
     rig.pose(v)                                   v {x,y,z,yaw,pitch,lean,steer,rollF,rollR,crank …} in game coordinates (yaw 0 = north, lean and steer positive = to the right)
     rig.world(p, out)                             point of the model (metres, +z forward, rider's left +x) -> world, after pose()
     .limbs                                        first-person arms and legs: .show(on), .arm(side, shoulder, grip, u, n), .leg(side, hip, pedal, fwd), .colors({skin, sleeve, trousers, shoe}) */
(function () {
  'use strict';
  const BY = window.BY, T = window.THREE;
  const X = BY.vehModels = { ready: false }, pool = {}, one = new T.Vector3(1, 1, 1);
  const M0 = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), M3 = new T.Matrix4(), Q0 = new T.Quaternion(), E0 = new T.Euler(0, 0, 0, 'YXZ'), V0 = new T.Vector3(), V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3();

  /* ================================================================ pool ================================================================ */
  X.init = function () {
    for (const k in pool) delete pool[k]; const all = BY.rt && BY.rt.dyn ? BY.rt.dyn.values() : [];
    for (const d of all) {
      const e = d.e; if (e.type !== 'veh' || !d.obj) continue; const K = pool[e.veh] || (pool[e.veh] = {}), S = K[e.design] || (K[e.design] = { dims: null, parked: [], ride: [] }), mode = e.part === 'parked' ? 'parked' : 'ride'; if (e.dims && !S.dims) S.dims = e.dims;
      const a = S[mode], r = a[e.set] || (a[e.set] = new Rig(e.veh, e.design, mode)); r.parts[e.part] = { o: d.obj, id: e.id, model: e.model, m: new T.Matrix4() }; r.dims = S.dims; d.obj.visible = false; d.obj.rotation.order = 'YXZ';
    }
    /* the engine hides moving things whose home sector is out of sight ; ours have no home */
    const bi = BY.gfx.models && BY.gfx.models.byId; if (bi && bi.get) for (const d of all) if (d.e.type === 'veh') { const q = bi.get(d.e.id); if (q) q.sec = -1; }
    for (const k in pool) for (const n in pool[k]) { const S = pool[k][n]; S.parked = S.parked.filter(Boolean); S.ride = S.ride.filter(Boolean); for (const r of S.parked.concat(S.ride)) r.dims = S.dims; }
    X.ready = true;
  };
  /* all copies are out: the engine can draw a model once more at any time (not possible in the preview). They stay in the pool afterwards */
  const more = function (kind, design, mode, S) {
    const p = S[mode][0]; if (!p || !BY.gfx.model || S[mode].length > 7) return null; const r = new Rig(kind, design, mode); r.dims = S.dims; for (const k in p.parts) { const o = BY.gfx.model(p.parts[k].model || 'veh_' + design + '_' + k); if (!o) return null; o.rotation.order = 'YXZ'; o.visible = false; BY.gfx.scene.add(o); r.parts[k] = { o, id: '', model: p.parts[k].model, m: new T.Matrix4() }; } S[mode].push(r); return r;
  };
  /* world without our models (some development pages): boxes of the right size, so that everything still works */
  const PLAIN = { bike: [[.06, .5, 1.5, .55, 0], [.56, .06, .06, 1.0, .3]], escooter: [[.3, .6, 1.6, .45, 0], [.66, .06, .06, .95, .16]], van: [[1.8, 1.3, 4.6, 1.1, 0]] };
  const plain = function (kind, mode) { const r = new Rig(kind, null, mode), g = new T.Group(), m = BY.gfx.dynMaterial({ color: '#8a8f94', rough: .6 }); for (const [w, h, l, y, z] of PLAIN[kind] || PLAIN.bike) { const o = new T.Mesh(new T.BoxGeometry(w, h, l), m); o.position.set(0, y, z); g.add(o); } g.visible = false; g.rotation.order = 'YXZ'; BY.gfx.scene.add(g); if (BY.gfx.track) BY.gfx.track(g, { y: .5 }); r.parts[mode === 'parked' ? 'parked' : 'frame'] = { o: g, id: '', m: new T.Matrix4() }; return r; };
  const plains = [];
  X.designs = kind => Object.keys(pool[kind] || {});
  X.dims = (kind, design) => pool[kind] && pool[kind][design] ? pool[kind][design].dims : null;
  X.left = (kind, design, mode) => { const S = pool[kind] && pool[kind][design]; return S ? S[mode].filter(r => !r.used).length : 0; };
  X.nearest = function (kind, color, need) { let b = null, bd = 1e9; const c = color ? BY.lin(color) : null; for (const n of X.designs(kind)) { if (need && !X.left(kind, n, need)) continue; const q = X.dims(kind, n); let d = Math.random() * .01; if (c && q && q.color) { const e = BY.lin(q.color); d += Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]); } if (d < bd) { bd = d; b = n; } } return b; };
  X.take = function (kind, design, mode) {
    const S = pool[kind] && pool[kind][design]; let r; if (S) r = S[mode].find(q => !q.used) || more(kind, design, mode, S); else { r = plains.find(q => !q.used && q.kind === kind && q.mode === mode); if (!r) plains.push(r = plain(kind, mode)); } if (!r) return null; r.used = true; r.show(true); return r;
  };
  X.give = r => { if (r && r.used) { r.used = false; r.show(false); } };

  class Rig {
    constructor(kind, design, mode) { this.kind = kind; this.design = design; this.mode = mode; this.parts = {}; this.used = false; this.dims = null; this.M = new T.Matrix4(); this.F = new T.Matrix4(); }
    show(on) {
      for (const k in this.parts) { const p = this.parts[k]; p.o.visible = on && !HIDE[k]; if (!on) { p.o.position.set(0, -60, 0); p.o.updateMatrixWorld(true); BY.gfx.dynMoved(p.id); } }
      if (!BY.gfx.shadow) return; if (on) { if (!this.sh) this.sh = (SHADE[this.kind] || SHADE.bike).map(q => { const o = new T.Object3D(); return { o, q }; }); for (const s of this.sh) { BY.gfx.scene.add(s.o); BY.gfx.shadow(s.o, { r: s.q[2], strength: s.q[3] }); } } else if (this.sh) for (const s of this.sh) { if (BY.gfx.unshadow) BY.gfx.unshadow(s.o); BY.gfx.scene.remove(s.o); }
    }
    /* parts that are only visible at times (lit lamps, dents) */
    flag(name, on) { const p = this.parts[name]; if (p && p.o.visible !== on) p.o.visible = on; }
    shade(v) { if (!this.sh) return; const l = v.lean || 0, up = this.kind === 'van' || this.kind === 'loose' ? 0 : Math.sin(l) * .42; for (const s of this.sh) { const f = s.q[1], x = up - s.q[0], c = Math.cos(v.yaw), n = Math.sin(v.yaw); s.o.position.set(v.x + n * f + c * x, v.y + .02 + Math.sin(v.pitch || 0) * f, v.z - c * f + n * x); s.o.updateMatrixWorld(true); } }
    set(name, m) { const p = this.parts[name]; if (!p || !p.o.visible) return; p.m.copy(m); p.o.position.setFromMatrixPosition(m); p.o.quaternion.setFromRotationMatrix(m); p.o.updateMatrixWorld(true); BY.gfx.dynMoved(p.id); }
    /* model -> world : place, heading, slope, lean (about the line where the tyres touch the ground) */
    base(v) { E0.set(-(v.pitch || 0), Math.PI - v.yaw, v.lean || 0, 'YXZ'); Q0.setFromEuler(E0); this.M.compose(V0.set(v.x, v.y, v.z), Q0, one); return this.M; }
    world(p, out) { return out.set(p[0], p[1], p[2]).applyMatrix4(this.M); }
    dirW(p, out) { return out.set(p[0], p[1], p[2]).transformDirection(this.M); }
    pose(v) { const M = this.base(v); if (this.design) (POSE[this.kind] || POSE.bike)(this, v, M); else { this.F.copy(M); this.set('parked', M); this.set('frame', M); } this.shade(v); }
  }
  /* parts that start invisible ; contact shadows [x (left +), z (front +), radius, strength] */
  const HIDE = { glow: 1, tail: 1, stop: 1, blink: 1, rev: 1, dash: 1, glassI: 1, dglassI: 1, dentF: 1, dentB: 1, dentL: 1, dentR: 1, dentF2: 1, dentB2: 1, dentL2: 1, dentR2: 1 }, SHADE = { loose: [[0, 0, .27, .42]], bike: [[0, .5, .30, .38], [0, -.5, .30, .38]], escooter: [[0, .5, .32, .42], [0, -.45, .40, .5]], van: [[.55, 1.75, .62, .5], [-.55, 1.75, .62, .5], [.55, .6, .72, .6], [-.55, .6, .72, .6], [.55, -.6, .72, .6], [-.55, -.6, .72, .6], [.55, -1.75, .62, .5], [-.55, -1.75, .62, .5]] };
  const rotAxis = (m, p, d, a) => { m.makeRotationAxis(V1.set(d[0], d[1], d[2]), a); const e = m.elements; e[12] = p[0] - (e[0] * p[0] + e[4] * p[1] + e[8] * p[2]); e[13] = p[1] - (e[1] * p[0] + e[5] * p[1] + e[9] * p[2]); e[14] = p[2] - (e[2] * p[0] + e[6] * p[1] + e[10] * p[2]); return m; };
  const atRotX = (m, p, a) => { m.makeRotationX(a); m.setPosition(p[0], p[1], p[2]); return m; };
  const POSE = {
    bike(r, v, M) {
      if (r.mode === 'parked') { r.set('parked', M); return; }
      const d = r.dims; r.set('frame', M);
      M1.multiplyMatrices(M, rotAxis(M0, d.steer.p, d.steer.dir, -(v.steer || 0))); r.F.copy(M1); r.set('fork', M1); r.set('glow', M1); r.set('wheelF', M2.multiplyMatrices(M1, atRotX(M0, d.front, v.rollF || 0))); r.set('wheelR', M2.multiplyMatrices(M, atRotX(M0, d.rear, v.rollR || 0)));
      if (!d.bb) return; const a = v.crank || 0; r.set('crank', M2.multiplyMatrices(M, atRotX(M0, d.bb, a)));
      for (const s of [1, -1]) { if (!r.parts[s > 0 ? 'pedalL' : 'pedalR']) continue; const p = X.pedalAt(d, a, s, tmpP); r.set(s > 0 ? 'pedalL' : 'pedalR', M2.multiplyMatrices(M, atRotX(M0, p, .12))); }
    }
  };
  const tmpP = [0, 0, 0];
  POSE.escooter = (r, v, M) => { POSE.bike(r, v, M); r.set('tail', M); r.set('stop', M); };
  /* van: the body moves on its springs (v.pitch, v.lean, v.hv = all together), the wheels stay on the slope of the ground (v.gp, v.gr). v.sa steering angle, v.door 0..1, v.kmh and v.rpm (0..1) for the needles */
  const VB = ['body', 'glassO', 'glassI', 'glow', 'tail', 'stop', 'rev', 'blink', 'dash', 'dentF', 'dentF2', 'dentB', 'dentB2', 'dentL', 'dentL2', 'dentR', 'dentR2'], VD = ['door', 'dglassO', 'dglassI'], UPY = [0, 1, 0], RY = new T.Matrix4(), RX = new T.Matrix4(), W0 = new T.Matrix4(); X.STEER = 8.2;
  POSE.van = (r, v, M) => {
    const d = r.dims; if (v.hv) M.elements[13] += v.hv; r.F.copy(M); for (let i = 0; i < VB.length; i++) r.set(VB[i], M); M1.multiplyMatrices(M, rotAxis(M0, d.hinge, UPY, -(v.door || 0) * 1.13)); for (let i = 0; i < 3; i++) r.set(VD[i], M1);
    E0.set(-(v.gp || 0), Math.PI - v.yaw, v.gr || 0, 'YXZ'); Q0.setFromEuler(E0); W0.compose(V0.set(v.x, v.y, v.z), Q0, one); for (let i = 0; i < 4; i++) { const w = d.wheels[i], f = i < 2, odd = i & 1; RY.makeRotationY((f ? -(v.sa || 0) : 0) + (odd ? Math.PI : 0)); RX.makeRotationX((odd ? -1 : 1) * (f ? v.rollF : v.rollR)); RY.multiply(RX); RY.setPosition(w[0], w[1] + (v.wd ? v.wd[i] : 0), w[2]); r.set('wheel' + i, M2.multiplyMatrices(W0, RY)); }
    if (!r.S) r.S = new T.Matrix4(); r.S.multiplyMatrices(M, rotAxis(M0, d.sw.c, d.sw.d, -(v.sa || 0) * X.STEER)); r.set('steer', r.S); r.set('needleV', M2.multiplyMatrices(M, rotAxis(M0, d.gauge[0], d.gauge[2], 2.269 - 4.538 * Math.min(1, (v.kmh || 0) / 160)))); r.set('needleN', M2.multiplyMatrices(M, rotAxis(M0, d.gauge[1], d.gauge[2], 2.269 - 4.538 * Math.min(1, v.rpm || 0))));
  };
  /* cones and bins: the matrix comes from their own physics */
  POSE.loose = (r, v, M) => r.set('parked', v.M || M);
  /* pedal axle for crank angle a ; s = 1 left, -1 right. (crank at 0: right arm points forward) */
  X.pedalAt = (d, a, s, o) => { const L = d.crankLen; o[0] = s * .072; o[1] = d.bb[1] + s * Math.sin(a) * L; o[2] = d.bb[2] - s * Math.cos(a) * L; return o; };
  X.POSE = POSE; X.rotAxis = rotAxis; X.atRotX = atRotX;

  /* ================================================================ arms and legs ================================================================
     Small lofted meshes with vertex colours, one material. Two-bone chains: the caller gives shoulder/hip and the grip or pedal in world space. */
  const LIMB = { upper: .345, fore: .315, thigh: .44, shin: .43 }, ZS = { upper: .345 / .285, fore: .315 / .255 };                                  // a little longer than real arms: the camera sits further back than the eyes
  class Geo {
    constructor() { this.p = []; this.c = []; this.i = []; this.k = []; }
    /* closed rings -> skin ; ring = {c:[x,y,z], x:[..], y:[..], a, b, sq} ellipse with half axes a (along x) and b (along y) ; col 'skin' | 'cloth' … or per ring */
    loft(rings, n, col, caps) { const base = this.p.length / 3; rings.forEach((r, j) => { for (let q = 0; q < n; q++) { const t = q / n * 6.2832, e = r.sq ? 2 / r.sq : 1, C = Math.cos(t), S = Math.sin(t), u = Math.sign(C) * Math.pow(Math.abs(C), e) * r.a, w = Math.sign(S) * Math.pow(Math.abs(S), e) * r.b; for (let k = 0; k < 3; k++) this.p.push(r.c[k] + r.x[k] * u + r.y[k] * w); this.k.push(Array.isArray(col) ? col[j] : col); this.c.push(r.sh === undefined ? 1 : r.sh); } }); for (let j = 0; j < rings.length - 1; j++) for (let q = 0; q < n; q++) { const a = base + j * n + q, b = base + j * n + (q + 1) % n; this.i.push(a, b, b + n, a, b + n, a + n); } if (caps !== 0) for (const e of [0, rings.length - 1]) { const r = rings[e], m = this.p.length / 3; const z = r.dome || 0, N = [r.x[1] * r.y[2] - r.x[2] * r.y[1], r.x[2] * r.y[0] - r.x[0] * r.y[2], r.x[0] * r.y[1] - r.x[1] * r.y[0]]; this.p.push(r.c[0] + N[0] * z * (e ? 1 : -1), r.c[1] + N[1] * z * (e ? 1 : -1), r.c[2] + N[2] * z * (e ? 1 : -1)); this.k.push(Array.isArray(col) ? col[e] : col); this.c.push(r.sh === undefined ? 1 : r.sh); for (let q = 0; q < n; q++) { const a = base + e * n + q, b = base + e * n + (q + 1) % n; if (e) this.i.push(a, b, m); else this.i.push(b, a, m); } } return this; }
    /* round tube along points, radii per point, rounded end */
    finger(P, R, n, col, sh) { const rings = [], up = [1, 0, 0]; for (let j = 0; j < P.length; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map(v => v / l); let x = [up[0] - t[0] * t[0], up[1] - t[0] * t[1], up[2] - t[0] * t[2]]; let m = Math.hypot(...x); if (m < .2) { x = [0, 1, 0]; const d = t[1]; x = [-t[0] * d, 1 - t[1] * d, -t[2] * d]; m = Math.hypot(...x); } x = x.map(v => v / m); const y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]]; rings.push({ c: P[j], x, y, a: R[j], b: R[j] * .94, sh: sh ? sh[j] : 1, dome: j === P.length - 1 ? R[j] * .55 : 0 }); } return this.loft(rings, n, col); }
    mirror() { const g = new Geo(); g.p = this.p.map((v, i) => i % 3 ? v : -v); g.c = this.c.slice(); g.k = this.k.slice(); g.i = []; for (let i = 0; i < this.i.length; i += 3) g.i.push(this.i[i], this.i[i + 2], this.i[i + 1]); return g; }
    mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(this.p.length), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(this.p.length / 3 * 2), 2)); g.setIndex(this.i); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.userData.k = this.k; m.userData.sh = this.c; m.frustumCulled = false; m.visible = false; return m; }
  }
  const ring = (z, a, b, sh, o) => Object.assign({ c: [0, 0, z], x: [1, 0, 0], y: [0, 1, 0], a, b, sh }, o);
  /* hand closed round a bar of 17 mm radius along x. x+ = little finger, y+ = back of the hand, z+ = knuckles, wrist at z = -.085 (left hand; the right one is mirrored) */
  const handGeo = () => {
    const g = new Geo(), xy = (y, z, a, b, sh, tilt) => { const c = Math.cos(tilt || 0), s = Math.sin(tilt || 0); return { c: [0, y, z], x: [1, 0, 0], y: [0, c, s], a, b, sq: 2.6, sh }; };
    g.loft([xy(.006, -.092, .0275, .0205, .97), xy(.008, -.078, .029, .0205, 1), xy(.013, -.058, .0365, .0205, 1), xy(.020, -.034, .0425, .0185, 1.02), xy(.027, -.010, .0435, .0160, 1.02, -.25), xy(.0285, .008, .0425, .0135, .97, -.6), xy(.022, .020, .0400, .0100, .9, -1.0)], 14, 'skin');
    const F = [[-.0325, .0094, 1], [-.0110, .0097, 1.06], [.0105, .0092, 1.0], [.0305, .0080, .86]];
    for (const [x, r, l] of F) { const k = .5 + l * .5; g.finger([[x, .0275, .004], [x * 1.02, .0245, .0225 * k], [x * 1.04, .0095, .0365 * k], [x * 1.04, -.0085, .0350 * k], [x * 1.03, -.0245, .0215 * k], [x, -.0285, .0040], [x * .97, -.0235, -.0090]], [r * 1.02, r * 1.10, r * 1.0, r * .96, r * .92, r * .86, r * .70], 9, 'skin', [.92, 1.05, .98, .95, .93, .97, 1.03]); }
    g.finger([[-.022, .006, -.056], [-.040, .002, -.040], [-.0490, -.008, -.020], [-.0470, -.0215, -.002], [-.0370, -.0275, .0130], [-.0290, -.0260, .0200]], [.0165, .0140, .0118, .0112, .0102, .0078], 9, 'skin', [.95, 1, .97, 1, 1.02, 1.05]); return g;
  };
  const foreGeo = () => new Geo().loft([ring(-.012, .0262, .0205, .97), ring(.02, .0275, .0215, 1), ring(.07, .0330, .0275, 1), ring(.13, .0395, .0355, 1.01), ring(.19, .0430, .0405, 1), ring(.235, .0415, .0415, .98), ring(.27, .0370, .0385, .95, { dome: .015 })], 14, 'skin');
  const upperGeo = () => new Geo().loft([ring(-.02, .0370, .0390, .96, { dome: .015 }), ring(.04, .0430, .0440, 1), ring(.10, .0460, .0480, 1)], 14, 'skin').loft([ring(.085, .0530, .0560, .72), ring(.088, .0580, .0610, 1), ring(.16, .0590, .0640, 1.02), ring(.24, .0620, .0690, 1), ring(.30, .0600, .0640, .95, { dome: .03 })], 14, 'sleeve');
  const thighGeo = () => new Geo().loft([ring(-.03, .0560, .0580, .95, { dome: .03 }), ring(.02, .0600, .0620, 1), ring(.075, .0640, .0650, 1)], 16, 'skin').loft([ring(.055, .0740, .0760, .62), ring(.058, .0800, .0820, 1.05), ring(.12, .0820, .0850, 1), ring(.24, .0890, .0930, 1), ring(.36, .0960, .1000, .97), ring(.46, .0930, .0960, .92, { dome: .03 })], 16, 'trousers');
  const shinGeo = () => new Geo().loft([ring(-.04, .0350, .0400, .97), ring(.03, .0330, .0370, 1), ring(.12, .0400, .0440, 1), ring(.22, .0500, .0540, 1.02), ring(.30, .0530, .0560, 1), ring(.38, .0530, .0560, .98), ring(.44, .0500, .0520, .95, { dome: .03 })], 14, 'skin').loft([ring(-.05, .0390, .0440, .8), ring(-.045, .0400, .0450, 1), ring(.05, .0375, .0415, 1), ring(.065, .0380, .0420, .9)], 12, 'sock');
  /* trainer: ball of the foot over the pedal axle = origin, sole at y = 0, toe +z */
  const shoeGeo = () => { const s = (z, y0, y1, a, k) => ({ c: [0, (y0 + y1) / 2, z], x: [1, 0, 0], y: [0, 1, 0], a, b: (y1 - y0) / 2, sq: 2.9, sh: k }), g = new Geo(); g.loft([s(-.178, .022, .085, .024, .95), s(-.168, .016, .105, .032, 1), s(-.125, .014, .112, .036, 1), s(-.080, .014, .098, .038, 1), s(-.030, .014, .074, .044, 1.03), s(.020, .014, .060, .047, 1.03), s(.060, .014, .048, .042, 1), s(.085, .016, .036, .028, .95)], 14, 'shoe'); g.loft([s(-.186, .002, .020, .030, .9), s(-.172, 0, .024, .037, 1), s(-.090, 0, .022, .037, 1), s(.010, 0, .021, .050, 1), s(.062, .002, .021, .045, 1), s(.092, .006, .021, .030, .95)], 14, 'sole'); return g; };

  const COL = { skin: '#d8a888', sleeve: '#3c4756', trousers: '#2e3340', sock: '#e8e6e0', shoe: '#c9ccd0', sole: '#f0efea' };
  const Lb = X.limbs = { made: false, on: false, LIMB, m: null, mat: null };
  Lb.make = function () {
    if (Lb.made) return; Lb.made = true; Lb.mat = BY.gfx.dynMaterial({ color: 0xffffff, rough: .72, vertexColors: true }); const h = handGeo(), one2 = f => { const g = f(); return [g.mesh(Lb.mat), g.mesh(Lb.mat)]; };
    Lb.m = { hand: [h.mesh(Lb.mat), h.mirror().mesh(Lb.mat)], fore: one2(foreGeo), upper: one2(upperGeo), thigh: one2(thighGeo), shin: one2(shinGeo), shoe: one2(shoeGeo) }; for (const k in Lb.m) for (const o of Lb.m[k]) { o.name = 'limb_' + k; if (ZS[k]) o.scale.z = ZS[k]; BY.gfx.scene.add(o); if (BY.gfx.track) BY.gfx.track(o, { y: 0 }); } Lb.colors({});
  };
  Lb.colors = function (c) { Object.assign(COL, c); if (!Lb.made) return; const L = {}; for (const k in COL) L[k] = BY.lin(COL[k]); for (const k in Lb.m) for (const o of Lb.m[k]) { const a = o.geometry.attributes.color, s = o.userData.sh; o.userData.k.forEach((n, i) => { const q = L[n], f = s[i]; a.setXYZ(i, q[0] * f, q[1] * f * (n === 'skin' ? .5 + f * .5 : 1), q[2] * f * (n === 'skin' ? .4 + f * .6 : 1)); }); a.needsUpdate = true; } };
  /* which: 'arms' | 'legs' | true | false */
  Lb.show = function (arms, legs) { if (!Lb.made) { if (!arms && !legs) return; Lb.make(); } for (const k of ['hand', 'fore', 'upper']) for (const o of Lb.m[k]) o.visible = !!arms; for (const k of ['thigh', 'shin', 'shoe']) for (const o of Lb.m[k]) o.visible = !!legs; Lb.on = !!(arms || legs); };
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), Dv = new T.Vector3(), Ex = new T.Vector3(), Ey = new T.Vector3(), Ez = new T.Vector3();
  const place = (o, pos, z, yHint) => { Ez.copy(z).normalize(); Ex.crossVectors(yHint, Ez); if (Ex.lengthSq() < 1e-6) Ex.set(1, 0, 0); Ex.normalize(); Ey.crossVectors(Ez, Ex); M3.makeBasis(Ex, Ey, Ez); o.position.copy(pos); o.quaternion.setFromRotationMatrix(M3); };
  /* middle joint of a two-bone chain a-b with lengths la, lb, bending towards hint ; result in C */
  const joint = (a, b, la, lb, hint) => { Dv.subVectors(b, a); let d = Dv.length(); const m = la + lb - .004; if (d > m) d = m; Dv.normalize(); const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x)); C.copy(hint).addScaledVector(Dv, -hint.dot(Dv)); if (C.lengthSq() < 1e-6) C.set(0, -1, 0); C.normalize().multiplyScalar(h).addScaledVector(Dv, x).add(a); return C; };
  /* side 0 = left, 1 = right. grip point, u = towards the little finger, n = back of the hand (world space) ; hint = where the elbow points */
  Lb.arm = function (side, shoulder, grip, u, n, hint) {
    const hand = Lb.m.hand[side], fore = Lb.m.fore[side], up = Lb.m.upper[side]; Ex.copy(u).normalize(); if (side) Ex.negate(); Ey.copy(n).addScaledVector(Ex, -n.dot(Ex)).normalize(); Ez.crossVectors(Ex, Ey); M3.makeBasis(Ex, Ey, Ez); hand.position.copy(grip); hand.quaternion.setFromRotationMatrix(M3);
    A.copy(grip).addScaledVector(Ez, -.088).addScaledVector(Ey, .0065); V2.copy(Ey); const e = joint(shoulder, A, LIMB.upper, LIMB.fore, hint); B.copy(e); place(fore, A, V3.subVectors(B, A), V2); place(up, B, V3.subVectors(shoulder, B), V2);
  };
  /* hip, foot = point on top of the pedal (ball of the foot), fwd = where the toes point, up = sole normal */
  Lb.leg = function (side, hip, foot, fwd, up, hint) {
    const th = Lb.m.thigh[side], sh = Lb.m.shin[side], sho = Lb.m.shoe[side]; place(sho, foot, fwd, up); A.set(0, .092, -.128).applyQuaternion(sho.quaternion).add(foot); const k = joint(hip, A, LIMB.thigh, LIMB.shin, hint); B.copy(k); place(sh, A, V3.subVectors(B, A), V2.copy(fwd)); place(th, B, V3.subVectors(hip, B), V2);
  };
})();
