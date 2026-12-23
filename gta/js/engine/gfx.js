/* 碧苑 engine 10/10 — BY.gfx, the renderer the game talks to (contract: docs/FORMATS.md). Load order: three.js, core/ns.js, engine/{assets,gl,shaders,light,world,refl,dyn,particles,post,sky,gfx}.js

     await BY.gfx.init(canvas, {quality:'auto'|'low'|'medium'|'high'|'ultra'})        await BY.gfx.loadWorld((k, text) => …)       BY.gfx.meta = the game data of the packed world
     every frame:  move BY.gfx.camera (rotation order YXZ) → BY.gfx.render(dt)
     BY.gfx.scene            three.js scene for people, vehicles, items. Materials: BY.gfx.dynMaterial({...}) or MeshBasicMaterial (unlit); lit three.js materials get no light
     BY.gfx.fp.scene/.camera first-person layer: own space, camera at the origin looking along −z; always in front, lit like the player's position
     BY.gfx.dyn(id)          door or loose object of the world as Object3D (turn / move / hide it freely)     BY.gfx.model(name) another copy of a packed model
     BY.gfx.spot()           → {on, pos:[…], dir:[…], intensity, angle, color, remove()}  further spot lights (guards' torches, headlights); the most important one is drawn
     BY.gfx.look             all numbers of the picture (exposure, contrast, bloom …)    BY.gfx.debug = 0 picture 1 albedo 2 normals 3 light 4 reflections 5 roughness

   One frame:  probe light → captures (1 face) → floor image → mirror image → main pass (first-person layer, depth, world, models, three.js scene, sky; 4× MSAA)
               → resolve → ambient occlusion, linear HDR → contact shadows → decals → glass → particles, rain → bloom + light metering → final picture */
(function () {
  'use strict';
  const BY = window.BY, T = window.THREE;

  /* maxPx: more pixels than this are not rendered (the final pass enlarges); lod: error in pixels that the simpler versions of distant things may have */
  const PRESETS = {
    low: { maxPx: 960 * 540, msaa: 1, bicubic: false, planar: 0, taps: 0, mirror: 0, glassMirror: false, refl: 64, ao: 0, hdr: 'r11f', far: 200, lod: 1.6, density: .4, bloom: 5 },
    medium: { maxPx: 1600 * 900, msaa: 2, bicubic: true, planar: .34, taps: 5, mirror: .5, glassMirror: false, refl: 128, ao: 0, hdr: 'r11f', far: 160, lod: 1.1, density: .7, bloom: 6 },
    high: { maxPx: 1920 * 1080, msaa: 4, bicubic: true, planar: .5, taps: 8, mirror: .6, glassMirror: true, refl: 128, ao: 1, hdr: 'rgba16f', far: 260, lod: .8, density: 1, bloom: 6 },
    ultra: { maxPx: 2560 * 1440, msaa: 4, bicubic: true, planar: .75, taps: 14, mirror: 1, glassMirror: true, refl: 256, ao: 1, hdr: 'rgba16f', far: 400, lod: .5, density: 1, bloom: 6 }
  };
  const SLOT = { main: 0, fp: 1, planar: 2, mirror: 3, cap: 4 }, FRAME4 = 35, SCALES = [1, .88, .77, .67, .58, .5];

  const X = BY.gfx = {
    preview: false, stats: { fps: 0, ms: 0, cpu: 0, gpu: 0, draws: 0, tris: 0, texMB: 0, scale: 1, w: 0, h: 0, quality: '' }, fx: { hurt: 0, flash: 0, fade: 0, gray: 0, blur: 0, shake: 0, wet: 0 },
    flashlight: { on: false, intensity: 1, angle: 24, color: [1, .95, .84] }, meta: null, debug: 0, dynRes: true, ready: false, lost: false, quality: 'high', weather: 'overcast'
  };
  let canvas, gl, G, W, L, S, R, D, PT, P, U, Q = PRESETS.high, renderer, rt, vMain, vPlan, vMir, tPlan = null, tMir = null, scaleI = 0, time = 0, noise = 0, fill = false; const cam = { eye: new Float32Array(3), world: new T.Matrix4(), view: new T.Matrix4(), proj: new T.Matrix4(), fx: 1, fy: 1, ox: 0, oy: 0, near: .07, far: 260, right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1] };
  const E = { SLOT, camera: cam, pass: 'main', view: () => W.newView(), reflTex: () => R.tex.t }; const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  /* ================================================================ start */
  X.init = async function (cv, o) {
    if (canvas !== cv) { canvas = cv; fill = cv.clientWidth === cv.width && cv.clientHeight === cv.height || !cv.clientWidth; } o = o || {}; if (o.quality) { X.auto = o.quality === 'auto'; if (PRESETS[o.quality]) X.quality = o.quality; } Q = PRESETS[X.quality];
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('這個瀏覽器不支援 WebGL 2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('顯示卡不支援浮點數繪圖 (EXT_color_buffer_float)');
    patchThree(); renderer = X.renderer = new T.WebGLRenderer({ canvas, context: gl }); renderer.autoClear = false; renderer.info.autoReset = false; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.toneMapping = T.NoToneMapping; renderer.setPixelRatio(1); rt = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    if (!X.scene) { X.scene = new T.Scene(); X.scene.matrixWorldAutoUpdate = false; X.camera = new T.PerspectiveCamera(60, 1, .07, 260); X.camera.rotation.order = 'YXZ'; X.fp = { scene: new T.Scene(), camera: new T.PerspectiveCamera(50, 1, .01, 6) }; X.fp.scene.matrixWorldAutoUpdate = false; }
    E.renderer = renderer; E.scene = X.scene; E.fpScene = X.fp.scene; G = BY.GL(gl); X.G = G; P = X.post = BY.GfxPost(G); X.look = P.look = Object.assign(P.look, X.look || {}); U = G.ubo(FRAME4, 10); P.compile(); X.resize();
    if (!X._ev) { X._ev = true; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); X.lost = true; X.ready = false; console.warn('graphics context lost'); }); canvas.addEventListener('webglcontextrestored', () => X.restore()); }
  };
  /* after a lost context everything on the graphics card is gone: build it again, keep scene, cameras, weather and switches */
  X.restore = async function () { try { const st = { pose: D ? D.list.map(q => [q.id, q.o]) : [] }; D = tPlan = tMir = mirror = null; if (X.scene) for (const c of X.scene.children.slice()) if (c.name === 'packed models') X.scene.remove(c); X.lost = false; await X.init(canvas); await X.loadWorld(null, st.pose); console.warn('graphics context restored'); } catch (e) { console.error('restore: ' + (e.stack || e)); } };

  /* built-in three.js materials write the engine's encoded colour too */
  const patchThree = function () {
    const C = T.ShaderChunk; if (C._by) return; C._by = '1'; C.colorspace_pars_fragment += '\n' + BY.SH.FRAME + '\nvec4 byOut(vec4 c) { vec3 x = max(c.rgb, vec3(0.)) * (.6 * uExpo.x / max(uExpo.x, .6) + .4 * uExpo.x); return uMisc.w > .5 ? vec4(x, .5) : vec4(sqrt(x / (1. + x)), c.a); }\n'; C.colorspace_fragment = 'gl_FragColor = byOut( gl_FragColor );';
  };

  X.loadWorld = async function (cb, pose) {
    const say = (k, t) => { if (cb) cb(k, t); }; W = X.world = BY.GfxWorld(G); await W.load((k, t) => say(k * .9, t)); X.meta = W.meta; L = X.light = BY.GfxLight(G, W); if (X.hour !== undefined) L.setHour(X.hour); L.setWeather(X.weather, true); L.update(0, true);
    S = BY.GfxSky(G, W, L); R = X.refl = BY.GfxRefl(G, W, L, E); features(); R.alloc(Q.refl); D = X.models = BY.GfxDyn(G, W, L, E); if (pose) for (const [id, o] of pose) { const q = D.byId.get(id); if (q) { q.o.position.copy(o.position); q.o.rotation.copy(o.rotation); q.o.visible = o.visible; } } PT = BY.GfxParticles(G, W, L, E); PT.density = Q.density; X.particles = PT;
    vMain = W.newView(); vPlan = W.newView(); vMir = W.newView(); vPlan.pvsEye = vMir.pvsEye = cam.eye; W.compile(); S.compile(); R.compile(); D.compile(); PT.compile(); await G.ready(k => say(.72 + .13 * k, '編譯著色器')); if (W.J.roof) PT.setRoof(await W.J.get('roof'), W.J.roof); await S.load();
    for (const k of ['track', 'untrack', 'shadow', 'unshadow', 'model']) X[k] = D[k]; X.dynMaterial = D.material; X.decal = PT.decal; targets(); X.scene.updateMatrixWorld(); updateCamera(0); D.update(null, null); say(.86, '拍攝反射'); state(); await R.captureAll(k => say(.86 + .12 * k, '拍攝反射')); vis0 = P.readings + 2; X.ready = true; if (X.auto && !pose) { say(.98, '測試速度'); await autoQuality(); } say(1, '完成'); return X.meta;
  };
  let vis0 = 2;                                           // up to this light measurement the exposure jumps instead of adapting slowly

  /* ================================================================ sizes and quality */
  const features = () => { W.setFeatures({ bicubic: Q.bicubic, a2c: Q.msaa > 1, planar: Q.planar > 0, mirror: Q.mirror > 0 }); };
  const targets = function () {
    const ow = canvas.width, oh = canvas.height, k = Math.min(1, Math.sqrt(Q.maxPx / (ow * oh))) * SCALES[scaleI], w = Math.max(64, Math.round(ow * k / 2) * 2), h = Math.max(36, Math.round(oh * k / 2) * 2); P.resize(w, h, ow, oh, { msaa: Q.msaa, hdr: Q.hdr, ao: Q.ao, bloom: Q.bloom }); X.stats.w = w; X.stats.h = h; X.stats.scale = +(w / ow).toFixed(3); if (!W) return;
    const fit = (t, f, mips) => { if (!f) { if (t) G.free(t); return null; } const a = Math.max(32, Math.round(w * f)), b = Math.max(18, Math.round(h * f)); if (t && t.w === a && t.h === b) return t; if (t) G.free(t); return G.target(a, b, 'rgba16f', { mips: mips ? Math.min(7, Math.floor(Math.log2(Math.min(a, b)))) : 1, depth: 'depth24' }); }; tPlan = fit(tPlan, Q.planar, true); tMir = fit(tMir, Q.mirror, false);
  };
  /* follows the CSS size of the canvas; a canvas without one fills the window */
  X.resize = function () { if (fill) { canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px'; } const dpr = Math.min(X.maxDpr || 1.5, window.devicePixelRatio || 1), cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight, w = Math.max(64, Math.round(cw * dpr)), h = Math.max(36, Math.round(ch * dpr)); if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false); X.camera.aspect = X.fp.camera.aspect = cw / ch; X.camera.updateProjectionMatrix(); X.fp.camera.updateProjectionMatrix(); targets(); };
  const apply = function (q) { X.quality = q; Q = PRESETS[q]; scaleI = 0; slow = fast = 0; if (!W) return; features(); if (R.size !== Q.refl) { R.alloc(Q.refl); D.rebuildMaterials(); recapture = true; } PT.density = Q.density; targets(); W.compile(); G.timeReset(); };
  /* low | medium | high | ultra, or auto = measure, and step down later when the frames take too long */
  X.setQuality = function (q) { if (q !== 'auto' && !PRESETS[q]) { console.warn('setQuality: ' + q); return; } X.auto = q === 'auto'; if (!X.auto) apply(q); else if (X.ready) autoQuality(); };
  /* draws a few frames at typical places with 'high' and takes the level that leaves room for 60 fps */
  const autoQuality = async function () {
    const c = X.camera, keep = [c.position.clone(), c.rotation.clone(), c.fov], dr = X.dynRes, ch = new MessageChannel(), next = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), done = async () => { const y = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.clientWaitSync(y, 0, 0) === gl.TIMEOUT_EXPIRED) await next(); gl.deleteSync(y); };
    X.dynRes = false; if (X.quality !== 'high') apply('high'); let worst = 0; const at = W.probesRefl.slice().sort((a, b) => size3(b.box) - size3(a.box)).slice(0, 3);
    for (const q of at) { const l = []; for (let i = 0; i < 7; i++) { c.position.set(q.pos[0], q.pos[1], q.pos[2]); c.rotation.set(-.08, i < 2 ? 0 : 1.6, 0); const t = performance.now(); X.render(0); await done(); if (i > 2) l.push(G.timing && G.gpuLast ? G.gpuLast : performance.now() - t); } l.sort((a, b) => a - b); worst = Math.max(worst, l[1]); }
    c.position.copy(keep[0]); c.rotation.copy(keep[1]); c.fov = keep[2]; X.dynRes = dr; X.stats.probe = +worst.toFixed(1); const q = worst < 5.5 && canvas.width * canvas.height > 2.2e6 ? 'ultra' : worst < 15 ? 'high' : worst < 26 ? 'medium' : 'low'; if (q !== X.quality) apply(q); X.cut();
  };
  const size3 = b => b ? Math.min(4000, (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2])) : 0;
  X.qualities = Object.keys(PRESETS); let recapture = false, jump = false;

  /* ================================================================ per view constants */
  E.frame = function (slot, v, o) {
    const d = U.data, b = U.slot(slot), l = W.J.light, e = v.eye; for (let i = 0; i < 16; i++) { d[b + i] = v.vp[i]; d[b + 16 + i] = vMain ? vMain.vp[i] : v.vp[i]; } const s = (i, x, y, z, w) => { const k = b + i * 4; d[k] = x; d[k + 1] = y; d[k + 2] = z; d[k + 3] = w; };
    s(8, e[0], e[1], e[2], time % 3600); s(9, o.expo, L.wet, .9, noise); s(10, L.sky[0], L.sky[1], L.sky[2], 1.35); s(11, L.sun[0], L.sun[1], L.sun[2], X.look.signs); s(12, 1, 1, 1, X.look.lampGlow || 1); s(13, l.range[0], l.range[1], l.range[2], l.size); s(14, l.vrange[0], l.vrange[1], l.vrange[2], 0);
    const f = X.look.fog === undefined ? 1.05 : X.look.fog; s(15, f * .97, f, f * 1.04, o.fog === 0 ? 0 : L.haze); spotTo(d, b + 64, FL); if (slot === SLOT.fp) d[b + 67] *= .05; if (slot >= SLOT.cap) d[b + 67] = 0; spotTo(d, b + 76, SP); if (slot >= SLOT.cap) d[b + 79] = 0; s(22, L.gridO[0], L.gridO[1], L.gridO[2], 0); s(23, L.gridS[0], L.gridS[1], L.gridS[2], 0);
    s(24, plan.y, plan.on && slot === SLOT.main ? 1 : 0, .3, tPlan ? tPlan.w / P.w : 1); const m = mirror; s(25, m ? m.n[0] : 0, m ? m.n[1] : 1, m ? m.n[2] : 0, m ? m.d : 0); if (slot === SLOT.planar) s(26, 0, plan.more[0], plan.more[1], plan.more[2]); else s(26, m && slot === SLOT.main ? 1 : 0, 0, 0, 0); s(27, 1 / o.w, 1 / o.h, o.w, o.h); s(28, cam.fx, cam.fy, cam.near, cam.far); const c = o.clip; s(29, c ? c[0] : 0, c ? c[1] : 0, c ? c[2] : 0, c ? c[3] : 0); s(30, Q.taps, X.look.refl === undefined ? 1 : X.look.refl, slot === SLOT.main ? X.debug : 0, o.linear ? 1 : 0); const t = o.toWorld || IDENT; for (let i = 0; i < 16; i++) d[b + 124 + i] = t[i];
    if (o.now !== false) { gl.bindBuffer(gl.UNIFORM_BUFFER, U.b); gl.bufferSubData(gl.UNIFORM_BUFFER, slot * U.stride, d, b, FRAME4 * 4); }
  };
  E.bindFrame = i => U.bind(G.BLOCKS.Frame, i);

  /* spot lights: FL = the player's torch, SP = the most important other one */
  const FL = { k: 0, p: [0, 0, 0], d: [0, 0, -1], c: [1, 1, 1], co: .9, ci: .95 }, SP = { k: 0, p: [0, 0, 0], d: [0, 0, -1], c: [1, 1, 1], co: .9, ci: .95 }, spots = [], aim = new T.Vector3(0, 0, -1);
  const spotTo = (d, o, s) => { for (let i = 0; i < 3; i++) { d[o + i] = s.p[i]; d[o + 4 + i] = s.d[i]; d[o + 8 + i] = s.c[i]; } d[o + 3] = s.k; d[o + 7] = s.co; d[o + 11] = s.ci; };
  const setSpot = (s, k, p, dir, angle, col) => { s.k = k; if (!k) return; const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; for (let i = 0; i < 3; i++) { s.p[i] = p[i]; s.d[i] = dir[i] / l; s.c[i] = col ? col[i] : 1; } s.co = Math.cos(angle * Math.PI / 180); s.ci = Math.cos(angle * .72 * Math.PI / 180); };
  X.spot = function () { const s = { on: true, pos: [0, 0, 0], dir: [0, 0, 1], intensity: 1, angle: 22, color: [1, .95, .86], remove() { const i = spots.indexOf(s); if (i >= 0) spots.splice(i, 1); } }; spots.push(s); return s; };
  const lights = function (dt) {
    const f = X.flashlight, c = cam; if (f.on) { /* held in the right hand, follows the view with a little delay */ const k = 1 - Math.exp(-dt * 16); aim.x += (c.fwd[0] - aim.x) * k; aim.y += (c.fwd[1] - aim.y) * k; aim.z += (c.fwd[2] - aim.z) * k; const p = [0, 1, 2].map(i => c.eye[i] + c.right[i] * .16 - c.up[i] * .2 + c.fwd[i] * .12); setSpot(FL, 3.2 * (f.intensity === undefined ? 1 : f.intensity), p, [aim.x + c.up[0] * .03, aim.y + c.up[1] * .03, aim.z + c.up[2] * .03], f.angle || 24, f.color); } else { FL.k = 0; aim.set(c.fwd[0], c.fwd[1], c.fwd[2]); }
    let b = null, bs = 0; for (const s of spots) { if (!s.on || !(s.intensity > 0)) continue; const x = s.pos[0] + s.dir[0] * 3 - c.eye[0], y = s.pos[1] + s.dir[1] * 3 - c.eye[1], z = s.pos[2] + s.dir[2] * 3 - c.eye[2], q = s.intensity / (4 + x * x + 3 * y * y + z * z) * (x * c.fwd[0] + y * c.fwd[1] + z * c.fwd[2] > -4 ? 1 : .2) * (s === b0 ? 1.3 : 1); if (q > bs) { bs = q; b = s; } } b0 = b; if (b && bs > .0008) setSpot(SP, 3.2 * b.intensity, b.pos, b.dir, b.angle, b.color); else SP.k = 0;
  }; let b0 = null;

  /* ================================================================ camera */
  const shakeM = new T.Matrix4(), eul = new T.Euler(), v3 = new T.Vector3(); const plan = { y: 0, on: false, c: [0, 1, 0, 0], more: [-999, -999, -999] }; let mirror = null, sh = 0;
  const updateCamera = function (dt) {
    const c = X.camera; if (c.parent) c.updateWorldMatrix(true, false); else c.updateMatrixWorld(); cam.world.copy(c.matrixWorld); sh += (X.fx.shake - sh) * Math.min(1, dt * 14 + .02); if (sh > .003) { const t = time * 23, k = sh * .022; eul.set(k * (Math.sin(t * 1.31) + .5 * Math.sin(t * 2.9 + 1)), k * (Math.sin(t * 1.13 + 2) + .5 * Math.sin(t * 2.7)), k * .8 * Math.sin(t * .97 + 4), 'YXZ'); cam.world.multiply(shakeM.makeRotationFromEuler(eul)); }
    cam.view.copy(cam.world).invert(); cam.proj.copy(c.projectionMatrix); const p = cam.proj.elements, w = cam.world.elements; cam.fx = p[0]; cam.fy = p[5]; cam.ox = p[8]; cam.oy = p[9]; cam.near = p[14] / (p[10] - 1); cam.far = p[14] / (p[10] + 1); for (let i = 0; i < 3; i++) { cam.eye[i] = w[12 + i]; cam.right[i] = w[i]; cam.up[i] = w[4 + i]; cam.fwd[i] = -w[8 + i]; }
    if (vMain) { v3.set(0, 0, 0); shakeM.multiplyMatrices(cam.proj, cam.view).toArray(vMain.vp); vMain.eye.set(cam.eye); W.setPlanes(vMain); }
  };

  /* ================================================================ drawing */
  const state = function () { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); for (const s of [gl.BLEND, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.POLYGON_OFFSET_FILL, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(s); gl.blendEquation(gl.FUNC_ADD); gl.colorMask(true, true, true, true); gl.depthRange(0, 1); gl.bindVertexArray(null); G.resetCache(); textures(); };
  const textures = function () { W.bindShared(); G.bind('tProbe', gl.TEXTURE_3D, L.tProbe.t); G.bind('tLampZ', gl.TEXTURE_3D, L.tLamp.t); if (R.tex) G.bind('tRefl', gl.TEXTURE_2D_ARRAY, R.tex.t); if (tPlan) G.b2('tPlanar', plan.on && E.pass === 'main' ? tPlan.color.t : null); if (tMir) G.b2('tMirror', mirror && E.pass === 'main' ? tMir.color.t : null); };
  /* three.js scene into one of my framebuffers */
  const three = function (scene, camera, fb, w, h, slot) { rt.width = w; rt.height = h; rt.viewport.set(0, 0, w, h); rt.scissor.set(0, 0, w, h); renderer.resetState(); renderer.setRenderTargetFramebuffer(rt, fb); renderer.setRenderTarget(rt); E.bindFrame(slot); renderer.render(scene, camera); renderer.setRenderTarget(null); state(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); };
  const hasMeshes = s => { for (const c of s.children) if (c !== D.root && c.visible) return true; return false; };
  /* reflections of the scene: diffuse light only */
  E.simple = function (v, o) { W.cull(v, o.pvs, o.far); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); W.draw(v, 'simple', 'solid'); D.draw('simple', 'solid'); W.draw(v, 'simple', 'cut'); D.draw('simple', 'cut'); W.tr = (W.tr || 0) + v.tris; S.draw(v.vp, true); };
  const camM = new T.PerspectiveCamera(); camM.matrixAutoUpdate = camM.matrixWorldAutoUpdate = false;
  const mirrored = function (t, v, slot, name) { G.time(name); E.pass = name; textures(); E.bindFrame(slot); G.to(t.fb, t.w, t.h); E.simple(v, { pvs: true, far: name === 'planar' ? Math.min(Q.far, 60) : Q.far }); if (hasMeshes(X.scene)) { camM.projectionMatrix.copy(v.projM); camM.matrixWorld.copy(v.world); camM.matrixWorldInverse.copy(v.viewM); three(X.scene, camM, t.fb, t.w, t.h, slot); } if (t.fbs.length > 1) { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t.color.t); gl.generateMipmap(gl.TEXTURE_2D); } E.pass = 'main'; };

  let last = 0, avg = 16.7, slow = 0, fast = 0, frames = 0; const views = [null, null, null], fpM = new T.Matrix4(), fpInv = new T.Matrix4(), vFp = { vp: new Float32Array(16), eye: cam.eye };
  X.render = function (dt) {
    if (!X.ready || X.lost || gl.isContextLost()) return; const t0 = performance.now(); if (last) { const q = Math.min(250, t0 - last); avg += (q - avg) * .06; } last = t0; dt = Math.max(0, Math.min(.1, dt || 0)); time += dt; noise = Math.random(); frames++; W.calls = 0; W.ranges = 0; W.drawnTris = 0; W.tr = 0; renderer.info.reset(); G.timeFrame();
    if (jump) { jump = false; L.update(0, true); updateCamera(0); D.update(null, null); state(); R.refresh(cam.eye, 3); P.avg = Math.max(5e-4, L.lumAt(cam.eye[0], cam.eye[1], cam.eye[2]) * .45); P.meterReady = true; /* a guess until the first real measurement */ }
    if (recapture) { recapture = false; D.update(null, null); state(); for (let i = 0; i < R.n; i++) R.capture(i); R.scale(); R.ready = true; }
    L.update(dt); P.day = T.MathUtils.smoothstep(L.sky[1], .03, .35); X.scene.updateMatrixWorld(); updateCamera(dt); if (!X.freezeExposure) P.adapt(dt, P.readings <= vis0); lights(dt); state(); const e = cam.eye, ex = P.exposure, vs = W.visible(e[0], e[1], e[2]);
    /* which mirrored views are needed? */
    plan.on = false; if (tPlan && !X.noPlanar) { const y = R.floorPlane(e); if (y !== null) { plan.on = true; plan.y = y; R.nearFloors(y, plan.more); R.mirrorView(cam, UPV, -y, vPlan, .19); W.setPlanes(vPlan); plan.c[3] = -y; } } mirror = tMir && !X.noMirror ? R.pickMirror(cam, vMain, Q.glassMirror) : null; if (mirror) { R.mirrorView(cam, mirror.n, mirror.d, vMir, .004); W.setPlanes(vMir); }
    views[0] = vMain; views[1] = plan.on ? vPlan : null; views[2] = mirror ? vMir : null; { const t = X.noLod ? 0 : 2 * Q.lod / cam.fy; vMain.tol = t / P.h; if (tPlan) vPlan.tol = 1.3 * t / tPlan.h; if (tMir) vMir.tol = t / tMir.h; } R.plan(e); D.lightUpdate(dt); D.update(views, vs, R.at()); PT.update(dt);
    const sky = { expo: ex, w: P.w, h: P.h, now: false }; E.frame(SLOT.main, vMain, sky); if (plan.on) E.frame(SLOT.planar, vPlan, { expo: ex, w: tPlan.w, h: tPlan.h, clip: plan.c, linear: true, now: false }); if (mirror) E.frame(SLOT.mirror, vMir, { expo: ex, w: tMir.w, h: tMir.h, clip: [mirror.n[0], mirror.n[1], mirror.n[2], mirror.d], linear: true, now: false });
    const fpOn = X.fp.scene.children.length > 0 && !X.fp.hidden; if (fpOn) { X.fp.scene.updateMatrixWorld(); const c = X.fp.camera; c.updateMatrixWorld(); fpInv.copy(c.matrixWorld).invert(); fpM.multiplyMatrices(c.projectionMatrix, fpInv).toArray(vFp.vp); fpM.multiplyMatrices(cam.world, fpInv); E.frame(SLOT.fp, vFp, { expo: ex, w: P.w, h: P.h, toWorld: fpM.elements, now: false }); }
    gl.bindBuffer(gl.UNIFORM_BUFFER, U.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, U.data, 0, U.stride / 4 * 4);
    if (R.busy()) { G.time('capture'); E.pass = 'capture'; textures(); R.step(); E.pass = 'main'; } if (plan.on) mirrored(tPlan, vPlan, SLOT.planar, 'planar'); if (mirror) mirrored(tMir, vMir, SLOT.mirror, 'mirror');

    /* ---- main pass ---- */
    G.time('main'); textures(); P.begin(); /* nothing before this may have set them: no mirror, no floor reflection, no hands in the picture */ gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (fpOn) { gl.depthRange(0, .02); E.pass = 'fp'; const fb = P.mainFb(); rt.width = P.w; rt.height = P.h; three(X.fp.scene, X.fp.camera, fb, P.w, P.h, SLOT.fp); E.pass = 'main'; textures(); if (D.hasFp()) { gl.depthRange(0, .02); E.bindFrame(SLOT.fp); D.drawFp('solid'); D.drawFp('cut'); } gl.depthRange(0, 1); }
    E.bindFrame(SLOT.main); W.cull(vMain, true, Q.far); gl.colorMask(false, false, false, false); W.drawDepth(vMain); D.draw('pre'); gl.colorMask(true, true, true, true); gl.depthMask(false); W.draw(vMain, 'main', 'solid'); gl.depthMask(true); D.draw('main', 'solid');
    if (Q.msaa > 1) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); W.draw(vMain, 'main', 'cut'); D.draw('main', 'cut'); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); if (hasMeshes(X.scene)) { three(X.scene, mainCam(), P.mainFb(), P.w, P.h, SLOT.main); } S.draw(vMain.vp, false); W.calls++;

    /* ---- after the geometry ---- */
    G.time('resolve'); P.resolve(); P.decode(cam); G.time('blend'); gl.enable(gl.DEPTH_TEST); textures(); G.to(P.S.hdrN, P.w, P.h); D.drawShadows(vMain, P.S.depth.t); G.to(P.S.hdrD, P.w, P.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); PT.drawDecals(dt, vMain.planes); W.draw(vMain, 'main', 'blend'); D.draw('main', 'blend');
    G.to(P.S.hdrN, P.w, P.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); PT.draw(P.S.depth.t, cam.right, cam.up); gl.disable(gl.BLEND); G.time('bloom'); P.bloom(); G.time('final'); P.final(time, X.fx, null); G.time(null); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);

    const s = X.stats; s.ms = avg; s.fps = 1000 / avg; s.cpu = s.cpu * .94 + (performance.now() - t0) * .06; s.gpu = G.gpuTotal; s.draws = W.calls + renderer.info.render.calls; s.ranges = W.ranges; s.tris = Math.round(vMain.tris + W.tr + W.drawnTris + renderer.info.render.triangles); s.visible = Math.round(vMain.tris); s.sectors = vMain.sectors; s.texMB = Math.round((G.texBytes + W.bufBytes) / 1048576); s.quality = X.quality; s.exposure = +ex.toFixed(3); s.avg = +P.avg.toFixed(4); s.passes = G.gpu; if (X.dynRes) regulate(); if (shotCb) { const f = shotCb; shotCb = null; f(); }
  }; const UPV = [0, 1, 0]; let shotCb = null;
  /* X.camera with the shaken matrices, for three.js culling */
  const camT = new T.PerspectiveCamera(); camT.matrixAutoUpdate = camT.matrixWorldAutoUpdate = false; const mainCam = () => { camT.projectionMatrix.copy(cam.proj); camT.matrixWorld.copy(cam.world); camT.matrixWorldInverse.copy(cam.view); camT.near = cam.near; camT.far = cam.far; return camT; };

  /* keep 60 fps: when the graphics card needs too long for more than a second, render fewer pixels; go back up when there is room */
  const regulate = function () {
    const g = G.timing && G.gpuTotal ? G.gpuTotal : 0, over = g ? g > 15.2 : avg > 19.5, room = g ? g < 10.2 && avg < 18 : avg < 17.2; slow = over ? slow + 1 : Math.max(0, slow - 2); fast = room ? fast + 1 : 0;
    if (slow > 50 && X.auto && scaleI > 1 && X.quality !== 'low') { const l = X.qualities; X.stats.down = (X.stats.down || 0) + 1; apply(l[l.indexOf(X.quality) - 1]); }
    else if (slow > 50 && scaleI < SCALES.length - 1) { scaleI++; slow = fast = 0; targets(); G.timeReset(); X.stats.down = (X.stats.down || 0) + 1; } else if (fast > 600 && scaleI > 0) { /* would the next size up still fit? */ const k = SCALES[scaleI - 1] / SCALES[scaleI]; if (!g || g * k * k < 14) { scaleI--; targets(); G.timeReset(); } slow = fast = 0; }
  };
  X.setScale = i => { scaleI = BY.clamp(i | 0, 0, SCALES.length - 1); targets(); };

  /* ================================================================ the rest of the contract */
  X.setHour = h => { X.hour = h; if (L) L.setHour(h); }; X.setWeather = (w, now) => { X.weather = w; if (L) L.setWeather(w, now); };      // overcast | sunny | rain | storm
  X.setLamps = (v, zone) => { if (L) L.setLamps(v, zone); }; X.probe = (x, y, z) => L.probe(x, y, z); X.lightAt = (x, y, z) => L.lumAt(x, y, z);
  X.dyn = id => { const q = D && D.byId.get(id); return q ? q.o : null; }; X.dynInfo = id => { const q = D && D.byId.get(id); return q ? q.e : null; }; /* extent of its model in own coordinates [x0,y0,z0,x1,y1,z1] */ X.dynBox = id => { const q = D && D.byId.get(id); return q ? q.m.box : null; }; X.dynMoved = () => { };                              // moves are noticed by comparing matrices
  X.setMaterial = (name, o) => W.setMaterial(name, o); X.roofAt = (x, z) => PT.roofAt(x, z);
  /* after a teleport or cut: exposure and lights jump instead of fading */
  X.cut = () => { vis0 = P.readings + 2; jump = true; };
  /* picture of the next moment as canvas (max. width w) */
  X.screenshot = function (w) { const c = document.createElement('canvas'), k = w ? Math.min(1, w / canvas.width) : 1; c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); X.render(0); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c; };
  /* compile the materials of an object now instead of at its first appearance */
  X.warm = o => { if (!o) return; const s = new T.Scene(); const p = o.parent; s.add(o); renderer.compile(s, X.camera); if (p) p.add(o); else s.remove(o); G.resetCache(); };
  X.presets = PRESETS;
})();
