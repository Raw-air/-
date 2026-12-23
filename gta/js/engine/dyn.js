/* 碧苑 engine 6/10 — things that move.
   1. packed models (doors, lids, loose objects from B.door / B.dyn): BY.gfx.dyn(id) is a plain THREE.Object3D without mesh; its matrix is read here and the
      geometry drawn instanced with the world shaders. BY.gfx.model(name) makes further copies.
   2. BY.gfx.dynMaterial(): material for three.js meshes (people, vehicles, items) with the same light model as the world
   3. BY.gfx.track(obj): keeps the probe light of an object up to date
   4. BY.gfx.shadow(obj): soft contact shadow on whatever is under it (uses the depth buffer) */
(function () {
  'use strict';
  const BY = window.BY, T = window.THREE;

  /* ================================================================ dynMaterial shaders (three.js ShaderMaterial, chunks only for skinning) */
  const VS = `precision highp sampler2DArray; precision highp sampler3D;
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
FRAME
varying vec3 vW; varying vec3 vN; varying vec2 vUv2; varying vec3 vCol;
uniform mat3 uUv;
void main() {
  vec3 objectNormal = normal; vec3 transformed = position; vUv2 = (uUv * vec3(uv, 1.)).xy;
  #include <morphnormal_vertex>
  #include <morphtarget_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 p = vec4(transformed, 1.); vec3 n = objectNormal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
  p = modelMatrix * p; n = mat3(modelMatrix) * n; gl_Position = uVP * p; vW = (uToWorld * p).xyz; vN = mat3(uToWorld) * n;
  vCol = vec3(1.);
#ifdef VCOL
  vCol = color.rgb;
#endif
#ifdef USE_INSTANCING_COLOR
  vCol *= instanceColor;
#endif
}`;
  const FS = `precision highp sampler2DArray; precision highp sampler3D;
#define DYNMAT 1
uniform vec4 uSH[3]; uniform vec3 uColor, uEmit; uniform vec4 uPbr; uniform vec4 uOpt;   // uPbr: rough, metal, F0, alpha ; uOpt: cut, wetness, reflection strength, rim
uniform sampler2D map; uniform sampler2D nrm; uniform sampler2D emitMap;
varying vec3 vW; varying vec3 vN; varying vec2 vUv2; varying vec3 vCol;
void main() {
  vec4 a = vec4(uColor * vCol, uPbr.w);
#ifdef MAP
  a *= texture2D(map, vUv2);
#endif
#ifdef CUTOUT
  if (a.a < uOpt.x) discard; a.a = 1.;
#endif
  vec3 V = uCam.xyz - vW; float dist = length(V); V /= dist; vec3 Ng = normalize(vN); if (!gl_FrontFacing) Ng = -Ng; vec3 N = Ng; float rough = uPbr.x;
#ifdef NMAP
  { vec4 t = texture2D(nrm, vUv2); N = bump(Ng, vW, vUv2, t.xy * 2. - 1.); rough = clamp(rough * t.z, .03, 1.); }
#endif
  if (uOpt.y > 0.) { rough = mix(rough, .16, uOpt.y); a.rgb *= 1. - .4 * uOpt.y; }
  vec4 n1 = vec4(N, 1.); vec3 E = vec3(dot(uSH[0], n1), dot(uSH[1], n1), dot(uSH[2], n1)), A = vec3(uSH[0].w, uSH[1].w, uSH[2].w); E = max(E, A * .22);
  float NoV = max(abs(dot(N, V)), .001); vec3 F0 = mix(vec3(uPbr.z), a.rgb, uPbr.y); vec2 ab = envBRDF(rough, NoV); vec3 F = F0 * ab.x + ab.y, R = reflect(-V, N);
  /* rough: the light from the direction of the reflection; smooth: a picture of the surroundings */
  float kG = smoothstep(.48, .68, rough); vec4 r1 = vec4(R, 1.); vec3 s = kG < 1. ? reflProbe(vW, R, rough, 0, lum(E)) : vec3(0.); if (kG > 0.) s = mix(s, max(vec3(dot(uSH[0], r1), dot(uSH[1], r1), dot(uSH[2], r1)), A * .2), kG);
  s *= F * uOpt.z * uMisc.y; vec3 D = a.rgb * (1. - uPbr.y), c = D * E * (1. - max3(F));
  if (uFlashP.w + uSpotP.w > 0.) { vec3 fs, fd = flash(vW, N, V, rough, F0, fs); c += D * fd; s += fs; }
  vec3 e = uEmit;
#ifdef EMAP
  e *= texture2D(emitMap, vUv2).rgb;
#endif
  c += s + e; c = mix(uFog.rgb * lum(max(A, 0.)), c, exp(-max(dist - 25., 0.) * uFog.w));
  if (uMisc.w > .5) gl_FragColor = vec4(c * uExpo.x, hgt(vW)); else gl_FragColor = vec4(encodeC(c), a.a);
}`;

  BY.GfxDyn = function (G, W, L, E) {
    /* E: {renderer, scene, fpScene, camera:{eye,world}, SLOT} */
    const gl = G.gl, D = { list: [], byId: new Map(), drawn: 0 }; const root = D.root = new T.Group(); root.name = 'packed models';
    E.scene.add(root);

    /* ================================================================ packed models */
    const FL = 28, names = Object.keys(W.models), perModel = names.map(() => []); let cap = 256, inst = new Float32Array(cap * FL), ibo = null, count = 0; const base = new Int32Array(names.length), fpList = [], lvN = new Int32Array(names.length * 4), size = names.map(n => W.models[n].parts.reduce((a, p) => a + p[2] / 3, 0));      // lvN: instances per model and level of detail
    if (W.vao.dy) { ibo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); for (const v of [W.vao.dy.full, W.vao.dy.pos]) { gl.bindVertexArray(v); for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(8 + i); gl.vertexAttribPointer(8 + i, 4, gl.FLOAT, false, FL * 4, i * 16); gl.vertexAttribDivisor(8 + i, 1); } } gl.bindVertexArray(null); }
    const makeEntry = function (id, info, model) {
      const mi = names.indexOf(model); if (mi < 0) return null; const m = W.models[model], b = m.box, o = new T.Object3D(); o.name = 'dyn:' + id; o.rotation.order = 'YXZ'; const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], sz = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
      /* flat upright things (door leaves) are lit from both sides separately */
      const flat = sz[1] > .5 && sz[2] < .35 && sz[0] > .3; return { id, e: info, o, mi, m, c, r: Math.hypot(...sz) / 2, flat, sec: info && info.sector !== undefined ? W.sectors.indexOf(info.sector) : -1, sh: new Float32Array(12), row: new Float32Array(16).fill(NaN), ver: -1, vol: 0, lamp: 1, w: [0, 0, 0], a: { i: -1 }, b: { i: -1 } };
    };
    for (const e of W.meta.dyn || []) { const q = makeEntry(e.id, e, e.model); if (!q) { console.warn('dyn ' + e.id + ': model ' + e.model + ' missing in the packed data'); continue; } q.o.position.set(e.x, e.y, e.z); q.o.rotation.y = e.ry || 0; root.add(q.o); D.list.push(q); D.byId.set(e.id, q); }
    /* another copy of a packed model, e.g. for a carried object. Add it to scene or fp.scene; dispose() when done */
    let copyNo = 0; D.model = function (name) { const q = makeEntry('copy' + copyNo++, null, name); if (!q) return null; D.list.push(q); q.o.dispose = () => { if (q.o.parent) q.o.parent.remove(q.o); const i = D.list.indexOf(q); if (i >= 0) D.list.splice(i, 1); }; return q.o; };
    D.models = names;

    const shA = new Float32Array(12), shB = new Float32Array(12);
    const relight = function (q, x, y, z, nx, nz) {
      if (q.flat) { const k = .38, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; L.probe(x + nx * k, y, z + nz * k, shA, q.a); L.probe(x - nx * k, y, z - nz * k, shB, q.b); for (let c = 0; c < 12; c += 4) { const f = shA[c + 3] + shA[c] * nx + shA[c + 2] * nz, b = shB[c + 3] - shB[c] * nx - shB[c + 2] * nz, m = (f + b) / 2, d = (f - b) / 2, ax = (shA[c] + shB[c]) / 2, az = (shA[c + 2] + shB[c + 2]) / 2, t = ax * nz - az * nx; q.sh[c] = d * nx + t * nz; q.sh[c + 1] = (shA[c + 1] + shB[c + 1]) / 2; q.sh[c + 2] = d * nz - t * nx; q.sh[c + 3] = m; } }
      else L.probe(x, y + .05, z, q.sh, q.a);
    };
    const inside = (p, x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -r) return false; return true; };
    const isFp = o => { let p = o; while (p.parent) p = p.parent; return p === E.fpScene ? 2 : p === E.scene ? 1 : 0; };
    /* choose, light and upload the visible instances. views: frusta that will be drawn this frame */
    D.update = function (views, vs, at) {                // views = null: everything (captures at load time); at: position of a capture in progress, needs all doors around it
      for (const l of perModel) l.length = 0; fpList.length = 0; const e = E.camera.eye; let n = 0;
      for (const q of D.list) {
        const o = q.o; if (!o.visible) continue; const pr = o.parent === root ? 1 : isFp(o); if (!pr) continue; const w = o.matrixWorld.elements, cx = w[0] * q.c[0] + w[4] * q.c[1] + w[8] * q.c[2] + w[12], cy = w[1] * q.c[0] + w[5] * q.c[1] + w[9] * q.c[2] + w[13], cz = w[2] * q.c[0] + w[6] * q.c[1] + w[10] * q.c[2] + w[14];
        if (pr === 2) { q.fp = true; } else {
          q.fp = false; const dx = cx - e[0], dy = cy - e[1], dz = cz - e[2], d2 = dx * dx + dy * dy + dz * dz; q.lv = views ? W.levelAt(Math.max(0, Math.sqrt(d2) - q.r), views[0].tol) : 2; if (views && q.r * q.r < d2 * 2.5e-5) continue; let ok = !views || at && (cx - at[0]) ** 2 + (cz - at[2]) ** 2 < 200 && Math.abs(cy - at[1]) < 4; if (!ok) { if (vs && q.sec >= 0 && !vs[q.sec] && d2 > 9) continue; for (const v of views) if (v && inside(v.planes, cx, cy, cz, q.r)) { ok = true; break; } if (!ok) continue; }
          let moved = false; const R = q.row; for (let i = 0; i < 16; i++) if (R[i] !== w[i]) { R[i] = w[i]; moved = true; } if (moved || q.ver !== L.version) { q.ver = L.version; relight(q, cx, cy, cz, w[8], w[10]); /* reflection volume: the one on the camera's side of the leaf */ const s = q.flat && (dx * w[8] + dz * w[10]) > 0 ? -.45 : q.flat ? .45 : 0; q.vol = W.volumeAt(cx + w[8] * s, cy, cz + w[10] * s); q.side = s; q.lamp = L.lampAt(cx, cy, cz); }
          else if (q.flat) { const s = (dx * w[8] + dz * w[10]) > 0 ? -.45 : .45; if (s !== q.side) { q.side = s; q.vol = W.volumeAt(cx + w[8] * s, cy, cz + w[10] * s); } }
        }
        (q.fp ? fpList : perModel[q.mi]).push(q); n++;
      }
      if (n > cap) { cap = n * 2; inst = new Float32Array(cap * FL); gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); }
      let k = 0; const put = q => { const w = q.o.matrixWorld.elements, o = k++ * FL; for (let r = 0; r < 3; r++) { inst[o + r * 4] = w[r]; inst[o + r * 4 + 1] = w[4 + r]; inst[o + r * 4 + 2] = w[8 + r]; inst[o + r * 4 + 3] = w[12 + r]; } const s = q.fp ? D.fpSH : q.sh; for (let i = 0; i < 12; i++) inst[o + 12 + i] = s[i]; inst[o + 24] = q.vol; inst[o + 25] = q.lamp; };
      for (let i = 0; i < names.length; i++) { base[i] = k; const l = perModel[i]; if (!l.length) continue; if (l.length > 1 && size[i] < 150) { let m = 3; for (const q of l) if (q.lv < m) m = q.lv; for (const q of l) q.lv = m; } /* small models: one draw call */ for (let v = 0; v < 4; v++) { let c = 0; for (const q of l) if (q.lv === v) { put(q); c++; } lvN[i * 4 + v] = c; } } D.fpBase = k; for (const q of fpList) { q.vol = D.fpVol; put(q); } count = k; if (k) { gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, k * FL); }
    };
    const point = first => { gl.bindBuffer(gl.ARRAY_BUFFER, ibo); for (let i = 0; i < 7; i++) gl.vertexAttribPointer(8 + i, 4, gl.FLOAT, false, FL * 4, first * FL * 4 + i * 16); };
    const drawModel = function (mi, first, n, pass, what, lv) { let pointed = false; for (const p of W.models[names[mi]].parts) { const o = p.length > 3 ? 1 + 2 * lv : 1, i0 = p[o], ni = p[o + 1]; if (!ni) continue; const q = W.groups[p[0]], w = q.blend ? 'blend' : q.cut ? 'cut' : 'solid'; if (pass === 'pre' ? w !== 'solid' : w !== what) continue; if (!pointed) { point(first); pointed = true; } G.use(W.program(q, pass)); if (pass !== 'pre' && q.cls >= 0) W.bindClass(q.cls); if (q.two || q.blend) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); gl.drawElementsInstanced(gl.TRIANGLES, ni, gl.UNSIGNED_INT, i0 * 4, n); W.calls++; W.drawnTris += ni / 3 * n; } };
    D.draw = function (pass, what) { if (!count || !W.vao.dy) return; let b = false; for (let i = 0; i < names.length; i++) { const n = perModel[i].length; if (!n) continue; if (!b) { gl.bindVertexArray(pass === 'pre' ? W.vao.dy.pos : W.vao.dy.full); b = true; } let f = base[i]; for (let v = 0; v < 4; v++) { const c = lvN[i * 4 + v]; if (c) drawModel(i, f, c, pass, what, pass === 'simple' ? Math.min(3, v + 1) : v); f += c; } } if (b) gl.enable(gl.CULL_FACE); };
    D.drawFp = function (what) { if (!fpList.length) return; gl.bindVertexArray(W.vao.dy.full); fpList.forEach((q, i) => drawModel(q.mi, D.fpBase + i, 1, 'main', what, 0)); gl.enable(gl.CULL_FACE); };
    D.hasFp = () => fpList.length > 0;

    /* ================================================================ light for three.js objects */
    const tracked = new Map(), v3 = new T.Vector3(); D.fpSH = new Float32Array(12); D.fpVol = 0; D.fpState = null;
    const newState = y => ({ y: y === undefined ? 1 : y, sh: new Float32Array(12), to: new Float32Array(12), p: [1e9, 0, 0], ver: -1, a: { i: -1 }, vol: 0, V: new Float32Array(16), first: true, wet: 0, t: 0 });
    D.track = (o, q) => { if (!o) return null; let s = tracked.get(o); if (!s) { s = newState(q && q.y); tracked.set(o, s); o.userData.byLight = s; } else if (q && q.y !== undefined) s.y = q.y; return s; };
    D.untrack = o => { if (!o) return; tracked.delete(o); delete o.userData.byLight; const s = shadows.indexOf(o.userData.byShadow); if (s >= 0) { shadows.splice(s, 1); delete o.userData.byShadow; } };
    /* volume box and the two nearest captures as uniforms (the world shader reads the same from its uniform buffer) */
    const setVol = function (s, x, y, z) { const v = s.vol = W.volumeAt(x, y, z), d = W.volData, o = v * 8, V = s.V; for (let i = 0; i < 8; i++) V[i] = d[o + i]; const f = d[o + 3], n = d[o + 7]; let a = 0; if (n > 1) { let b = 1e9; for (let i = 0; i < n; i++) { const p = 1024 + (f + i) * 8, q = (d[p] - x) ** 2 + (d[p + 1] - y) ** 2 + (d[p + 2] - z) ** 2; if (q < b) { b = q; a = i; } } } const p = 1024 + (f + a) * 8; V[3] = f + a; V[7] = 1; for (let i = 0; i < 8; i++) V[8 + i] = d[p + i]; };
    const relightObj = function (s, x, y, z, dt) { const dx = x - s.p[0], dy = y - s.p[1], dz = z - s.p[2]; if (dx * dx + dy * dy + dz * dz > .0025 || s.ver !== L.version) { s.ver = L.version; s.p[0] = x; s.p[1] = y; s.p[2] = z; L.probe(x, y, z, s.to, s.a); setVol(s, x, y, z); } const k = s.first ? 1 : 1 - Math.exp(-dt * 9); s.first = false; for (let i = 0; i < 12; i++) s.sh[i] += (s.to[i] - s.sh[i]) * k; };
    let frame = 0; D.lightUpdate = function (dt) { frame++; const e = E.camera.eye; for (const [o, s] of tracked) { if (!o.visible) continue; o.getWorldPosition(v3); relightObj(s, v3.x, v3.y + s.y, v3.z, dt); } if (!D.fpState) D.fpState = newState(0); relightObj(D.fpState, e[0], e[1] - .1, e[2], dt); D.fpSH = D.fpState.sh; D.fpVol = D.fpState.vol; };
    const stateOf = function (o) { for (let p = o; p; p = p.parent) if (p.userData.byLight) return p.userData.byLight; /* never registered: light it by its own position, checked now and then */ const s = o.userData.byLight = newState(0); s.auto = true; return s; };

    /* ================================================================ dynMaterial */
    const texUniform = t => ({ value: t || null }), rawTex = {}; const raw = (name, target, obj) => { if (!rawTex[name]) { const t = target === '3d' ? new T.Data3DTexture() : new T.DataArrayTexture(); t.version = 0; rawTex[name] = t; } const p = E.renderer.properties.get(rawTex[name]); p.__webglTexture = obj; p.__webglInit = true; return rawTex[name]; };
    const toColor = c => c === undefined ? [1, 1, 1] : c && c.isColor ? [c.r, c.g, c.b] : BY.lin(c), all = new Set();
    D.material = function (o) {
      o = o || {}; const em = o.emit === undefined || o.emit === null ? [0, 0, 0] : Array.isArray(o.emit) ? o.emit : toColor(o.emit), tr = o.alpha !== undefined && o.alpha < 1 && !o.cut || !!o.transparent;
      if (o.map && o.map.colorSpace !== T.SRGBColorSpace) { o.map.colorSpace = T.SRGBColorSpace; if (o.map.image) o.map.needsUpdate = true; }
      const u = { uColor: { value: new T.Vector3(...toColor(o.color)) }, uEmit: { value: new T.Vector3(...em) }, uPbr: { value: new T.Vector4(o.rough === undefined ? .8 : o.rough, o.metal || 0, o.spec === undefined ? .04 : o.spec, o.alpha === undefined ? 1 : o.alpha) }, uOpt: { value: new T.Vector4(o.cut || 0, 0, o.refl === undefined ? 1 : o.refl, 0) }, map: texUniform(o.map), nrm: texUniform(o.nrm), emitMap: texUniform(o.emitMap), uUv: { value: new T.Matrix3() }, uSH: { value: new Float32Array(12) }, uV: { value: new Float32Array(8) }, uPr: { value: new Float32Array(8) }, tRefl: { value: null } };
      const m = new T.ShaderMaterial({ name: 'dyn', uniforms: u, defines: { REFL_SIZE: W.reflSize.toFixed(1), REFL_LODS: (W.reflMips - 1).toFixed(1) }, vertexShader: VS.replace('FRAME', BY.SH.FRAME), fragmentShader: FS.replace('void main()', BY.SH.COMMON + BY.SH.REFL + BY.SH.FLASH + '\nvoid main()'), transparent: tr, depthWrite: !tr, side: o.two ? T.DoubleSide : T.FrontSide, vertexColors: !!o.vertexColors });
      m.forceSinglePass = true; if (o.map) m.defines.MAP = 1; if (o.nrm) m.defines.NMAP = 1; if (o.emitMap) m.defines.EMAP = 1; if (o.cut) m.defines.CUTOUT = 1; if (o.vertexColors) m.defines.VCOL = 1;
      /* familiar names for game code: material.color.set('#f00'), .opacity, .rough, .metal, .emit (array), .wet, .map */
      const def = (k, get, set) => Object.defineProperty(m, k, { get, set, configurable: true }); def('rough', () => u.uPbr.value.x, v => { u.uPbr.value.x = v; }); def('metal', () => u.uPbr.value.y, v => { u.uPbr.value.y = v; }); def('wet', () => u.uOpt.value.y, v => { u.uOpt.value.y = v; }); def('emit', () => u.uEmit.value.toArray(), v => { u.uEmit.value.set(...(Array.isArray(v) ? v : toColor(v))); });
      let op = o.alpha === undefined ? 1 : o.alpha; def('opacity', () => op, v => { op = v; if (u.uPbr) { u.uPbr.value.w = v; if (v < 1 && !m.transparent && !o.cut) { m.transparent = true; m.depthWrite = false; } } }); m.color = { set: c => { u.uColor.value.set(...toColor(c)); return m.color; }, setRGB: (r, g, b) => { u.uColor.value.set(r, g, b); return m.color; }, copy: c => { u.uColor.value.set(c.r, c.g, c.b); return m.color; } };
      def('map', () => u.map.value, t => { if (t && t.colorSpace !== T.SRGBColorSpace) { t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; } if (!!t !== !!u.map.value) { if (t) m.defines.MAP = 1; else delete m.defines.MAP; m.needsUpdate = true; } u.map.value = t; });
      m.onBeforeRender = function (r, scene, camera, geometry, obj) { const s = E.pass === 'fp' ? D.fpState : stateOf(obj); if (s.auto && (s.t !== frame) && ((frame & 7) === (obj.id & 7) || s.first)) { s.t = frame; v3.setFromMatrixPosition(obj.matrixWorld); relightObj(s, v3.x, v3.y, v3.z, .13); } u.uSH.value = s.sh; u.uV.value.set(s.V.subarray(0, 8)); u.uPr.value.set(s.V.subarray(8, 16)); if (u.map.value && u.map.value.matrixAutoUpdate) { u.map.value.updateMatrix(); u.uUv.value.copy(u.map.value.matrix); } u.tRefl.value = raw('refl', '2da', E.reflTex()); m.uniformsNeedUpdate = true; };
      m.clone = () => D.material(Object.assign({}, o, { color: '#ffffff' }, { _: 0 })).copyFrom(m); m.copyFrom = q => { for (const k of ['uColor', 'uEmit', 'uPbr', 'uOpt']) u[k].value.copy(q.uniforms[k].value); return m; }; all.add(m); m.addEventListener('dispose', () => all.delete(m)); return m;
    };
    D.rebuildMaterials = () => { for (const m of all) { m.defines.REFL_SIZE = W.reflSize.toFixed(1); m.defines.REFL_LODS = (W.reflMips - 1).toFixed(1); m.needsUpdate = true; } };

    /* ================================================================ contact shadows */
    const shadows = []; let shProg = null, shBuf = null, shVao = null; const shData = new Float32Array(64 * 8);
    const SH_VS = `layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; flat out vec4 v0; flat out vec4 v1; void main() { vec3 c = vec3(float(gl_VertexID >> 2 & 1), float(gl_VertexID >> 1 & 1), float(gl_VertexID & 1)) * 2. - 1.; const int I[36] = int[36](0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3); int k = I[gl_VertexID % 36]; c = vec3(float(k >> 2 & 1), float(k >> 1 & 1), float(k & 1)) * 2. - 1.; v0 = a0; v1 = a1; gl_Position = uVP * vec4(a0.xyz + c * vec3(a0.w, .32, a0.w), 1.); }`;
    const SH_FS = `flat in vec4 v0; flat in vec4 v1; out vec4 o; uniform sampler2D tC; uniform mat4 uInv; void main() { vec2 uv = gl_FragCoord.xy * uScreen.xy; float d = textureLod(tC, uv, 0.).r; if (d < .021) discard; vec4 h = uInv * vec4(vec3(uv, d) * 2. - 1., 1.); vec3 P = h.xyz / h.w, q = P - v0.xyz; float r = length(q.xz) / v0.w; if (r >= 1. || abs(q.y) > .3) discard; vec3 N = normalize(cross(dFdx(P), dFdy(P))); float k = 1. - r; k = k * k * (3. - 2. * k); o = vec4(vec3(1. - v1.x * k * smoothstep(.3, .05, abs(q.y)) * smoothstep(.1, .6, abs(N.y))), 1.); }`;
    D.compile = () => { shProg = G.program('contact shadow', BY.SH.FRAME + SH_VS, BY.SH.FRAME + SH_FS); };
    D.shadow = (o, q) => { if (!o) return; q = q || {}; let s = o.userData.byShadow; if (!s) { s = o.userData.byShadow = { o, gy: null, t: 0 }; shadows.push(s); } s.r = q.r || .35; s.k = q.strength === undefined ? .55 : q.strength; s.dy = q.y || 0; return s; };
    D.unshadow = o => { const i = shadows.indexOf(o.userData.byShadow); if (i >= 0) shadows.splice(i, 1); delete o.userData.byShadow; };
    const mInv = new T.Matrix4(), aInv = new Float32Array(16);
    D.drawShadows = function (view, depth) {
      let n = 0; const e = E.camera.eye; for (let i = shadows.length - 1; i >= 0; i--) { const s = shadows[i], o = s.o; let top = o; while (top.parent) top = top.parent; if (top !== E.scene) { if (++s.t > 600) { shadows.splice(i, 1); delete o.userData.byShadow; } continue; } s.t = 0; let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis || n >= 64) continue; v3.setFromMatrixPosition(o.matrixWorld); const dx = v3.x - e[0], dy = v3.y - e[1], dz = v3.z - e[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > 900 || !inside(view.planes, v3.x, v3.y, v3.z, s.r + .3)) continue;
        /* height of the ground below (physics knows it); recomputed when the object has moved */
        if (s.x !== v3.x || s.z !== v3.z || Math.abs(s.y - v3.y) > .02) { s.x = v3.x; s.z = v3.z; s.y = v3.y; const g = BY.phys && BY.phys.groundAt ? BY.phys.groundAt(v3.x, v3.z, v3.y + .3, .05) : null; s.gy = g ? g.y : v3.y + s.dy; } const h = Math.max(0, v3.y + s.dy - s.gy), k = s.k * Math.max(0, 1 - h / 1.6) * BY.smooth(900, 400, d2) , r = s.r * (1.35 + h * .5), a = n++ * 8; shData[a] = v3.x; shData[a + 1] = s.gy; shData[a + 2] = v3.z; shData[a + 3] = r; shData[a + 4] = Math.min(.9, k); }
      if (!n) return; if (!shBuf) { shBuf = gl.createBuffer(); shVao = gl.createVertexArray(); gl.bindVertexArray(shVao); gl.bindBuffer(gl.ARRAY_BUFFER, shBuf); gl.bufferData(gl.ARRAY_BUFFER, shData.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } }
      gl.bindVertexArray(shVao); gl.bindBuffer(gl.ARRAY_BUFFER, shBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shData, 0, n * 8); const u = G.use(shProg); mInv.fromArray(view.vp).invert().toArray(aInv); gl.uniformMatrix4fv(u.uInv, false, aInv); G.b2('tC', depth); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.disable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n); W.calls++; gl.cullFace(gl.BACK); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    };
    D.free = () => { if (ibo) gl.deleteBuffer(ibo); if (shBuf) { gl.deleteBuffer(shBuf); gl.deleteVertexArray(shVao); } };
    return D;
  };
})();
