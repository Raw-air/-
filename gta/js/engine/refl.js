/* 碧苑 engine 5/10 — images for reflections:
   1. captures: at every point of W.probesRefl the surroundings are rendered into a cube, filtered for 6 roughness steps and stored as an octahedral picture
      (one layer of a 2D array). Made at load time; when the light changes they are first only scaled and then re-rendered one face per frame.
   2. planar image: the scene mirrored at the floor of the storey the camera is on (glossy floors)
   3. mirror image: the same for the one mirror or window pane that matters most at the moment */
(function () {
  'use strict';
  const BY = window.BY;

  const OCT = `
vec3 octaDir(vec2 p) { if (abs(p.x) > 1.) p = vec2(sign(p.x) * 2. - p.x, -p.y); if (abs(p.y) > 1.) p = vec2(-p.x, sign(p.y) * 2. - p.y); float y = 1. - abs(p.x) - abs(p.y); vec2 q = y >= 0. ? p : (1. - abs(p.yx)) * vec2(p.x >= 0. ? 1. : -1., p.y >= 0. ? 1. : -1.); return normalize(vec3(q.x, y, q.y)); }`;
  /* GGX filter: importance sampling with source mips */
  const FILTER_FS = `in vec2 vUv; out vec4 o; uniform samplerCube tCube; uniform vec4 uA;   // size of this level, roughness, size of the cube, brightness
const float PI = 3.14159265;` + OCT + `
void main() {
  vec3 N = octaDir((gl_FragCoord.xy - 1.) / (uA.x - 2.) * 2. - 1.); if (uA.y < .01) { o = vec4(textureLod(tCube, N, 0.).rgb * uA.w, 1.); return; }
  vec3 U = abs(N.y) < .99 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), T = normalize(cross(U, N)), B = cross(N, T); float a = uA.y * uA.y, a2 = a * a, w = 0.; vec3 s = vec3(0.); const int n = 56;
  for (int i = 0; i < n; i++) { float e = (float(i) + .5) / float(n), ph = float(i) * 2.3999632, ct = sqrt((1. - e) / (1. + (a2 - 1.) * e)), st = sqrt(1. - ct * ct); vec3 H = T * (st * cos(ph)) + B * (st * sin(ph)) + N * ct, L = 2. * ct * H - N; float nl = dot(N, L); if (nl <= 0.) continue;
    float D = a2 / (PI * pow(ct * ct * (a2 - 1.) + 1., 2.)), pdf = D * .25 + 1e-4, lod = .5 * log2(uA.z * uA.z * 6. / (float(n) * pdf * 4. * PI)) + .6; s += min(textureLod(tCube, L, max(lod, 0.)).rgb, vec3(60.)) * nl; w += nl; }
  o = vec4(s / max(w, 1e-4) * uA.w, 1.);
}`;

  /* view (camera) helper: everything a render pass needs. Matrices are column-major Float32Arrays */
  const T = window.THREE, m0 = new T.Matrix4(), m1 = new T.Matrix4();

  BY.GfxRefl = function (G, W, L, E) {
    /* E = the engine's view services: E.view() → new view, E.frame(slot, view, opts), E.bindFrame(slot), E.simple(view) draws the scene with the simple shaders */
    const gl = G.gl, R = { n: W.probesRefl.length, size: 0, mips: 6, ready: false, todo: [] }; let prog = null, cube = null, tex = null, face = 0, cur = -1, level = -1, urgent = false;
    R.compile = () => { prog = G.program('ggx filter', G.FSVS, FILTER_FS); };
    R.alloc = function (size) {
      R.free(); R.size = W.reflSize = size; W.reflMips = R.mips = Math.min(6, Math.log2(size) - 1);  /* smallest level 4 × 4 */ const n = Math.max(1, R.n); tex = G.texture({ w: size, h: size, d: n, fmt: 'r11f', mips: R.mips, min: gl.LINEAR_MIPMAP_NEAREST }); R.tex = tex; R.view = E.view();
      const t = gl.createTexture(), lv = Math.log2(size) + 1; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, lv, gl.R11F_G11F_B10F, size, size); G.params(gl.TEXTURE_CUBE_MAP, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
      const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size); const fb = []; for (let f = 0; f < 6; f++) { const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); fb.push(b); }
      cube = { t, rb, fb }; R.out = []; const q = gl.createFramebuffer(); R.fbOut = q; R.meta = W.probesRefl.map(() => ({ e: [1, 1, 1], ver: -1, done: false }));
    };
    R.free = function () { if (!tex) return; G.free(tex); gl.deleteTexture(cube.t); gl.deleteRenderbuffer(cube.rb); cube.fb.forEach(f => gl.deleteFramebuffer(f)); gl.deleteFramebuffer(R.fbOut); tex = cube = null; };

    /* cube faces in OpenGL's order with its up directions */
    const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], UP = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]], ve = new T.Vector3(), vt = new T.Vector3(), vu = new T.Vector3(); const PJ = new T.Matrix4(); { const n = .05, f = 260; PJ.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); }
    const shoot = function (i, f, slot) { const p = W.probesRefl[i].pos, v = R.view; ve.set(p[0], p[1], p[2]); vt.set(p[0] + DIR[f][0], p[1] + DIR[f][1], p[2] + DIR[f][2]); vu.set(UP[f][0], UP[f][1], UP[f][2]); m0.identity().lookAt(ve, vt, vu).setPosition(ve).invert(); /* identity: lookAt() leaves the bottom row alone, and mirrorView() stores a projection in m0 */ m1.multiplyMatrices(PJ, m0); m1.toArray(v.vp); v.eye[0] = p[0]; v.eye[1] = p[1]; v.eye[2] = p[2]; v.tol = 2 / R.size; E.frame(slot, v, { expo: 1, w: R.size, h: R.size, clip: null }); E.bindFrame(slot); G.to(cube.fb[f], R.size, R.size); E.simple(v, { pvs: true, far: 90, small: false }); };
    const filter = function (i, l) { const u = G.use(prog), s = R.size >> l; gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbOut); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex.t, l, i); gl.viewport(0, 0, s, s); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); G.bind('tCube', gl.TEXTURE_CUBE_MAP, cube.t); gl.uniform4f(u.uA, s, l / (R.mips - 1), R.size, 1); G.full(); };
    const mean = i => { const p = W.probesRefl[i].pos, a = L.probe(p[0], p[1], p[2]); return [a[3] + 1e-4, a[7] + 1e-4, a[11] + 1e-4]; };
    const finish = i => { const m = R.meta[i]; m.e = mean(i); m.ver = L.version; m.done = true; };
    R.capture = function (i) { for (let f = 0; f < 6; f++) shoot(i, f, E.SLOT.cap + f); G.bind('tCube', gl.TEXTURE_CUBE_MAP, cube.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); for (let l = 0; l < R.mips; l++) filter(i, l); finish(i); };
    /* A capture point must see about as much light as the light grid says. Far less: it is inside a cupboard, a tank or a hedge. Far more: it is inside a wall or a pillar, whose
       faces are invisible from within, and looks straight into the open sky (rooms then shine like an X-ray picture). Both: try places around it, take the most plausible one;
       what is still too bright afterwards is toned down (m.fix) */
    const px = new Float32Array(64), SHIFT = [[.7, 0, 0], [-.7, 0, 0], [0, 0, .7], [0, 0, -.7], [0, 1.3, 0], [1.6, 0, 0], [-1.6, 0, 0], [0, 0, 1.6], [0, 0, -1.6], [1.2, 0, 1.2], [-1.2, 0, -1.2], [1.2, 0, -1.2], [-1.2, 0, 1.2], [0, 2.6, 0], [2.8, .8, 2.8], [-2.8, .8, -2.8]], Q0 = .4, Q1 = 2.6, off = q => q < Q0 ? Math.log(Q0 / Math.max(q, 1e-4)) : q > Q1 ? Math.log(q / Q1) : 0;
    const quality = i => { const l = R.mips - 1, s = Math.min(4, R.size >> l), e = R.meta[i].e; gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbOut); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex.t, l, i); gl.readPixels(0, 0, s, s, gl.RGBA, gl.FLOAT, px); let v = 0; for (let k = 0; k < s * s; k++) v += px[k * 4] * .2126 + px[k * 4 + 1] * .7152 + px[k * 4 + 2] * .0722; return v / (s * s) / (e[0] * .2126 + e[1] * .7152 + e[2] * .0722); };
    const refix = i => { const q = quality(i); R.meta[i].fix = q > Q1 ? Q1 / q : 1; };       // after every later capture: the same limit under the new light
    R.moved = []; R.check = function (i) {
      let q = quality(i); R.meta[i].fix = 1; if (!off(q)) return; const p = W.probesRefl[i], b = p.box, o = p.pos.slice(), q0 = q; let best = o;
      for (const s of SHIFT) { const c = [o[0] + s[0], o[1] + s[1], o[2] + s[2]]; if (b && (c[0] < b[0] + .3 || c[1] < b[1] + .3 || c[2] < b[2] + .3 || c[0] > b[3] - .3 || c[1] > b[4] - .3 || c[2] > b[5] - .3)) continue; p.pos = c; R.capture(i); const k = quality(i); if (off(k) < off(q) - .1) { q = k; best = c; } if (!off(k)) break; }
      if (p.pos !== best) { p.pos = best; R.capture(i); } if (q > Q1) R.meta[i].fix = Q1 / q; W.volData.set(best, 1024 + i * 8); R.moved.push([i, +q0.toFixed(2), +q.toFixed(2)]);
    };
    /* all captures, e.g. behind the loading screen */
    R.captureAll = async function (cb) { let t = performance.now(); for (let i = 0; i < R.n; i++) { R.capture(i); R.check(i); if (performance.now() - t > 40) { if (cb) cb(i / R.n); gl.flush(); await new Promise(r => setTimeout(r)); t = performance.now(); } } R.scale(); R.ready = true; if (cb) cb(1); };
    /* brightness of stored captures follows the current light */
    R.scale = function () { const d = W.volData; for (let i = 0; i < R.n; i++) { const m = R.meta[i], e = mean(i), k = 1024 + i * 8 + 4; d[k] = 1 / (e[0] * .2126 + e[1] * .7152 + e[2] * .0722); for (let c = 0; c < 3; c++) d[k + 1 + c] = m.done ? BY.clamp(e[c] / m.e[c], 1e-4, 6) * (m.fix || 1) : 0; } W.uploadVols(); };
    /* running game: plan() chooses what to refresh, step() renders one face or filters one level */
    let lastVer = -1; R.plan = function (eye) {
      if (!R.ready) return; if (lastVer !== L.version) { lastVer = L.version; R.scale(); }
      if (cur < 0) { /* the capture whose light is most out of date, near ones first */ let b = -1, bs = .06; for (let i = 0; i < R.n; i++) { const m = R.meta[i]; if (m.ver === L.version) continue; const e = mean(i); let q = 0; for (let c = 0; c < 3; c++) q = Math.max(q, Math.abs(Math.log(e[c] / m.e[c]))); const p = W.probesRefl[i].pos, s = q / (1 + .05 * ((p[0] - eye[0]) ** 2 + 4 * (p[1] - eye[1]) ** 2 + (p[2] - eye[2]) ** 2)); if (q < .04) { m.ver = L.version; continue; } if (s > bs * .2 && s > (b < 0 ? 0 : bs)) { bs = s; b = i; } } if (b < 0) return; cur = b; face = 0; level = -1; urgent = age(b) > .9; }
    };
    /* how far the light has changed since the capture was made (log ratio) */
    const age = i => { const m = R.meta[i], e = mean(i); let q = 0; for (let c = 0; c < 3; c++) q = Math.max(q, Math.abs(Math.log(e[c] / m.e[c]))); return q; };
    /* after a jump in time or place: the captures around the camera at once */
    R.refresh = function (eye, n) { if (!R.ready) return; const l = W.probesRefl.map((p, i) => [(p.pos[0] - eye[0]) ** 2 + 4 * (p.pos[1] - eye[1]) ** 2 + (p.pos[2] - eye[2]) ** 2, i]).sort((a, b) => a[0] - b[0]); let k = 0; for (const [, i] of l.slice(0, 12)) if (age(i) > .15) { if (i === cur) cur = -1; R.capture(i); refix(i); if (++k >= n) break; } R.scale(); };
    R.step = function () {
      if (cur < 0) return; if (face < 6) { shoot(cur, face, E.SLOT.cap + face); face++; if (!urgent || face & 1) return; if (face < 6) { shoot(cur, face, E.SLOT.cap + face); face++; return; } } if (level < 0) { G.bind('tCube', gl.TEXTURE_CUBE_MAP, cube.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); level = R.mips - 1; }
      filter(cur, level); if (level-- === 0) { finish(cur); refix(cur); cur = -1; level = -1; R.scale(); }
    };
    R.busy = () => cur >= 0; R.at = () => cur >= 0 && face < 6 ? W.probesRefl[cur].pos : null;

    /* ================================================================ mirrored views */
    /* plane n·p + d = 0, the eye on its positive side. The mirrored camera is built as a proper rotation, so the picture comes out flipped left-right (look-ups use 1 − x) and triangles keep their winding */
    const ax = new T.Vector3(), ay = new T.Vector3(), az = new T.Vector3(), e3 = new T.Vector3();
    R.mirrorView = function (cam, n, d, v, eps) {
      const w = cam.world.elements, P = cam.proj, dotn = (x, y, z) => x * n[0] + y * n[1] + z * n[2], mir = (o, i, s) => { const k = 2 * dotn(w[i], w[i + 1], w[i + 2]); o.set((w[i] - k * n[0]) * s, (w[i + 1] - k * n[1]) * s, (w[i + 2] - k * n[2]) * s); }; mir(ax, 0, -1); mir(ay, 4, 1); mir(az, 8, 1); const k = 2 * (dotn(w[12], w[13], w[14]) + d); e3.set(w[12] - k * n[0], w[13] - k * n[1], w[14] - k * n[2]);
      if (!v.world) { v.world = new T.Matrix4(); v.viewM = new T.Matrix4(); v.projM = new T.Matrix4(); } v.world.makeBasis(ax, ay, az).setPosition(e3); v.viewM.copy(v.world).invert(); v.eye[0] = e3.x; v.eye[1] = e3.y; v.eye[2] = e3.z;
      /* oblique near plane = the mirror plane (nothing behind it may be drawn) */
      const q = v.projM.copy(P).elements; q[8] = -q[8]; const cx = dotn(ax.x, ax.y, ax.z), cy = dotn(ay.x, ay.y, ay.z), cz = dotn(az.x, az.y, az.z), cw = dotn(e3.x, e3.y, e3.z) + d + (eps || .01), qx = (Math.sign(cx) + q[8]) / q[0], qy = (Math.sign(cy) + q[9]) / q[5], qw = (1 + q[10]) / q[14], s = 2 / (cx * qx + cy * qy - cz + cw * qw); q[2] = cx * s; q[6] = cy * s; q[10] = cz * s + 1; q[14] = cw * s;
      m0.multiplyMatrices(v.projM, v.viewM).toArray(v.vp); return v;
    };

    /* ---- floor: which height? the nearest glossy floor below the eye ---- */
    let floorY = null; R.floorPlane = function (eye) { const l = W.J.floors || []; let b = null, bs = 1e9; for (const f of l) { const dy = eye[1] - f.y; if (dy < .12 || dy > 7.5) continue; const dx = Math.max(f.b[0] - eye[0], 0, eye[0] - f.b[2]), dz = Math.max(f.b[1] - eye[2], 0, eye[2] - f.b[3]), s = Math.hypot(dx, dz) * .6 + dy - Math.min(1.2, f.a / 80) - (f.y === floorY ? .5 : 0); if (dx > 12 || dz > 12) continue; if (s < bs) { bs = s; b = f; } } floorY = b ? b.y : null; return floorY; };

    /* up to three other glossy floors within the reach of the plane at height y */
    R.nearFloors = function (y, out) { let n = 0; out[0] = out[1] = out[2] = -999; for (const f of W.J.floors || []) if (n < 3 && f.y !== y && Math.abs(f.y - y) < .32) out[n++] = f.y; };

    /* ---- which mirror / pane deserves the picture: large on screen, facing us, in view ---- */
    let act = null; R.pickMirror = function (cam, view, glass) {
      const e = cam.eye; let b = null, bs = .02; for (const q of W.mirrors) { if (q.kind === 'glass' && !glass) continue; const side = q.n[0] * e[0] + q.n[1] * e[1] + q.n[2] * e[2] + q.d; if (q.kind === 'mirror' ? side < .03 : Math.abs(side) < .03) continue; const dx = Math.max(q.lo[0] - e[0], 0, e[0] - q.hi[0]), dy = Math.max(q.lo[1] - e[1], 0, e[1] - q.hi[1]), dz = Math.max(q.lo[2] - e[2], 0, e[2] - q.hi[2]), r2 = dx * dx + dy * dy + dz * dz; if (r2 > (q.kind === 'mirror' ? 100 : 60)) continue; if (!q.box) q.box = new Float32Array([...q.lo.map(v => v - .02), ...q.hi.map(v => v + .02)]); if (W.outside(view.planes, q.box, 0)) continue; const s = q.area * Math.abs(side) / (Math.sqrt(r2 + .3) * (r2 + .3)) * (q.kind === 'mirror' ? 3 : .35) * (q === act ? 1.5 : 1); if (s > bs) { bs = s; b = q; } }
      act = b; if (!b) return null; const s = b.n[0] * e[0] + b.n[1] * e[1] + b.n[2] * e[2] + b.d < 0 ? -1 : 1; R.mir = R.mir || { n: [0, 0, 0], d: 0 }; for (let i = 0; i < 3; i++) R.mir.n[i] = b.n[i] * s; R.mir.d = b.d * s; R.mir.q = b; return R.mir;
    };
    return R;
  };
})();
