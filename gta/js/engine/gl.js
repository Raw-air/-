/* 碧苑 engine 1/10 — thin WebGL2 helpers shared by the engine files (no three.js in here).
   BY.GL(gl) → object with: program compiling (parallel), render targets, uniform buffers, GPU timers, BC7/BC5/BC4 texture compression on the GPU.
   Convention: every sampler name has ONE fixed texture unit (UNITS below), so a pass only binds textures and never sets sampler uniforms. */
(function () {
  'use strict';
  const BY = window.BY;

  const UNITS = { tAlb: 0, tNrm: 1, tRgh: 2, tLM: 3, tProbe: 4, tLampZ: 5, tRefl: 6, tPlanar: 7, tMirror: 8, tNoise: 9, tA: 10, tB: 11, tC: 12, tD: 13, tMats: 13, tCube: 14, tSky0: 10, tSky1: 11 };
  const BLOCKS = { Frame: 0, Mats: 1, Vols: 2 };            // uniform buffer binding points. 0 is also what three.js programs get by default

  BY.GL = function (gl) {
    const G = { gl, UNITS, BLOCKS, programs: [], texBytes: 0 };
    const ext = G.ext = {
      cbf: gl.getExtension('EXT_color_buffer_float'), fl: gl.getExtension('OES_texture_float_linear'), blend: gl.getExtension('EXT_float_blend'),
      aniso: gl.getExtension('EXT_texture_filter_anisotropic'), bptc: /[?&]nobc=1/.test(location.search) ? null : gl.getExtension('EXT_texture_compression_bptc'), rgtc: gl.getExtension('EXT_texture_compression_rgtc'),
      md: gl.getExtension('WEBGL_multi_draw'), par: gl.getExtension('KHR_parallel_shader_compile'), tq: gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      pv: gl.getExtension('WEBGL_provoking_vertex'), lose: gl.getExtension('WEBGL_lose_context')
    };
    if (ext.pv) ext.pv.provokingVertexWEBGL(ext.pv.FIRST_VERTEX_CONVENTION_WEBGL);        // D3D's native order: avoids index rewriting for flat varyings
    /* largest uniform block in bytes ; ?ubo=16384 plays a phone */ G.maxBlock = Math.min(gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE), +(/[?&]ubo=(\d+)/.exec(location.search) || [0, 1e9])[1]);
    G.maxAniso = ext.aniso ? gl.getParameter(ext.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;

    /* ---------------------------------------------------------------- programs */
    const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler3D; precision highp samplerCube; precision highp usampler2D; precision highp isampler2D;\n';
    /* compile without waiting; G.ready() tells when everything is linked. defines: {NAME: value|true} */
    G.program = function (name, vs, fs, defines) {
      let d = HEAD; for (const k in defines || {}) if (defines[k] !== false && defines[k] !== undefined) d += '#define ' + k + ' ' + (defines[k] === true ? 1 : defines[k]) + '\n';
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, d + src); gl.compileShader(s); return s; };
      const p = gl.createProgram(), P = { name, p, u: {}, done: false, vs: mk(gl.VERTEX_SHADER, vs), fs: mk(gl.FRAGMENT_SHADER, fs) };
      gl.attachShader(p, P.vs); gl.attachShader(p, P.fs); gl.linkProgram(p); G.programs.push(P); return P;
    };
    /* finish a program (blocks if the driver is still busy) */
    G.link = function (P) {
      if (P.done) return P; P.done = true;
      if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
        if (gl.isContextLost()) return P;
        const e = (gl.getShaderInfoLog(P.vs) || '') + (gl.getShaderInfoLog(P.fs) || '') + (gl.getProgramInfoLog(P.p) || ''); const m = /ERROR: \d+:(\d+)/.exec(e); let near = '';
        if (m) { const src = gl.getShaderSource(gl.getShaderParameter(P.vs, gl.COMPILE_STATUS) ? P.fs : P.vs).split('\n'), n = +m[1]; near = src.slice(Math.max(0, n - 3), n + 2).map((l, i) => (Math.max(0, n - 3) + i + 1) + ': ' + l).join('\n'); }
        throw new Error('shader ' + P.name + ': ' + e + '\n' + near);
      }
      gl.useProgram(P.p); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i), l = gl.getUniformLocation(P.p, a.name); if (!l) continue; const k = a.name.replace(/\[0\]$/, ''); P.u[k] = l; if (UNITS[k] !== undefined) gl.uniform1i(l, UNITS[k]); }
      for (const b in BLOCKS) { const i = gl.getUniformBlockIndex(P.p, b); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(P.p, i, BLOCKS[b]); }
      return P;
    };
    G.pending = () => { if (!ext.par) return 0; let n = 0; for (const P of G.programs) if (!P.done && !gl.getProgramParameter(P.p, ext.par.COMPLETION_STATUS_KHR)) n++; return n; };
    /* wait for all programs, reporting progress 0..1 */
    G.ready = async function (cb) { const total = G.programs.filter(P => !P.done).length || 1; for (;;) { const n = G.pending(); if (cb) cb(1 - n / total); if (!n) break; await new Promise(r => setTimeout(r, 16)); } /* report everything that fails at once */ const bad = []; for (const P of G.programs) try { G.link(P); } catch (e) { bad.push(e.message); } if (bad.length) throw new Error(bad.length + ' shaders: ' + [...new Set(bad.map(t => t.trim().slice(0, 260)))].slice(0, 5).join(' | ')); };
    let cur = null; G.use = P => { if (cur !== P) { gl.useProgram((P.done ? P : G.link(P)).p); cur = P; } return P.u; };

    /* ---------------------------------------------------------------- textures and targets */
    const F = G.formats = {
      rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 4], srgb8: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, 4], rgb10a2: [gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, 4],
      r11f: [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT, 4], rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, 8], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT, 4], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT, 2], r32f: [gl.R32F, gl.RED, gl.FLOAT, 4],
      r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE, 1], rgba32ui: [gl.RGBA32UI, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 16], depth24: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 4], depth32f: [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT, 4], rgba16i: [gl.RGBA16I, gl.RGBA_INTEGER, gl.SHORT, 8]
    };
    G.bind = (name, target, tex) => { gl.activeTexture(gl.TEXTURE0 + UNITS[name]); gl.bindTexture(target, tex); };
    G.b2 = (name, tex) => G.bind(name, gl.TEXTURE_2D, tex);
    G.params = (target, min, mag, wrap, aniso) => { gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap); if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrap); if (aniso > 1 && ext.aniso) gl.texParameterf(target, ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, G.maxAniso)); };
    /* {w,h,d?,fmt,mips?,min?,mag?,wrap?} → immutable texture object {t,w,h,levels,bytes} */
    G.texture = function (o) {
      const f = F[o.fmt], d3 = o.d && o.t3, arr = o.d && !o.t3, target = d3 ? gl.TEXTURE_3D : arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t = gl.createTexture(), lv = o.mips || 1; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(target, t);
      if (o.d) gl.texStorage3D(target, lv, f[0], o.w, o.h, o.d); else gl.texStorage2D(target, lv, f[0], o.w, o.h);
      G.params(target, o.min || (lv > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR), o.mag || gl.LINEAR, o.wrap || gl.CLAMP_TO_EDGE); const bytes = o.w * o.h * (o.d || 1) * f[3] * (lv > 1 ? 4 / 3 : 1); G.texBytes += bytes; return { t, target, w: o.w, h: o.h, d: o.d || 0, levels: lv, bytes, fmt: o.fmt };
    };
    G.free = x => { if (!x) return; if (x.t) { gl.deleteTexture(x.t); G.texBytes -= x.bytes; } if (x.fb) gl.deleteFramebuffer(x.fb); if (x.fbs) x.fbs.forEach(f => gl.deleteFramebuffer(f)); if (x.rb) { x.rb.forEach(r => gl.deleteRenderbuffer(r)); G.texBytes -= x.rbBytes || 0; } if (x.color) G.free(x.color); if (x.depth && x.depth.t) G.free(x.depth); };
    /* framebuffer over existing textures; level/layer optional */
    G.fbo = function (colors, depthTex, depthRb, level, layer) { const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); colors.forEach((c, i) => { if (c.d) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, c.t, level || 0, layer || 0); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c.t, level || 0); }); if (depthTex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex.t, 0); if (depthRb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb); if (!colors.length) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } return fb; };
    /* colour target with optional mip chain (fbs[level]; fb = fbs[0]) and optional depth renderbuffer */
    G.target = function (w, h, fmt, o) {
      o = o || {}; const color = G.texture({ w, h, fmt, mips: o.mips, min: o.min, mag: o.mag, wrap: o.wrap }), r = { w, h, color, fbs: [], rb: [], rbBytes: 0 };
      if (o.depth) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorage(gl.RENDERBUFFER, F[o.depth][0], w, h); r.rb.push(b); r.rbBytes = w * h * F[o.depth][3]; G.texBytes += r.rbBytes; }
      for (let l = 0; l < (o.mips || 1); l++) r.fbs.push(G.fbo([color], null, l ? null : r.rb[0], l)); r.fb = r.fbs[0]; return r;
    };
    /* renderbuffer target (multisampled) */
    G.msaa = function (w, h, samples, cfmt, dfmt) { const mk = (f) => { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, F[f][0], w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, F[f][0], w, h); return b; }, c = mk(cfmt), d = mk(dfmt), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); const rbBytes = w * h * samples * (F[cfmt][3] + F[dfmt][3]); G.texBytes += rbBytes; return { fb, rb: [c, d], w, h, samples, rbBytes }; };
    G.to = (fb, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); };

    /* full screen triangle: the vertex shader makes the corners from gl_VertexID */
    const emptyVao = gl.createVertexArray(); G.FSVS = 'out vec2 vUv; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }';
    G.full = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    G.quads = n => { gl.bindVertexArray(emptyVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };

    /* uniform buffer with several equally sized slots (one per view) */
    G.ubo = function (vec4s, slots) { const al = gl.getParameter(gl.UNIFORM_BUFFER_OFFSET_ALIGNMENT), stride = Math.ceil(vec4s * 16 / al) * al, b = gl.createBuffer(), data = new Float32Array(stride / 4 * (slots || 1)); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); return { b, stride, data, slot: i => i * stride / 4, upload(n) { gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data, 0, n ? n * stride / 4 : data.length); }, bind(point, i) { gl.bindBufferRange(gl.UNIFORM_BUFFER, point, b, (i || 0) * stride, vec4s * 16); } }; };

    /* ---------------------------------------------------------------- GPU timers: G.time('name'); … G.time(null); results (ms, smoothed) in G.gpu */
    G.gpu = {}; G.gpuTotal = 0; const pool = [], open = []; let active = null, frame = [];
    G.timing = !!ext.tq;
    G.time = function (name) { if (!G.timing) return; if (active) { gl.endQuery(ext.tq.TIME_ELAPSED_EXT); active = null; } if (name) { const q = pool.pop() || gl.createQuery(); gl.beginQuery(ext.tq.TIME_ELAPSED_EXT, q); active = q; frame.push([name, q]); } };
    G.timeFrame = function () { if (!G.timing) return; if (frame.length) { open.push(frame); frame = []; } while (open.length) { const f = open[0], last = f[f.length - 1][1]; if (!gl.getQueryParameter(last, gl.QUERY_RESULT_AVAILABLE)) { if (open.length > 12) { open.shift(); continue; } break; } const bad = gl.getParameter(ext.tq.GPU_DISJOINT_EXT), sum = {}; let t = 0; for (const [n, q] of f) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; sum[n] = (sum[n] || 0) + v; t += v; pool.push(q); } open.shift(); if (!bad) { for (const n in sum) G.gpu[n] = G.gpu[n] === undefined ? sum[n] : G.gpu[n] * .9 + sum[n] * .1; for (const n in G.gpu) if (sum[n] === undefined) G.gpu[n] *= .9; G.gpuTotal = G.gpuTotal ? G.gpuTotal * .9 + t * .1 : t; G.gpuLast = t; } } };
    G.timeReset = () => { G.gpu = {}; G.gpuTotal = 0; };

    /* ---------------------------------------------------------------- block compression on the GPU
       BC7 mode 6 (colour), BC6H one-region modes (light: smooth gradients in dark rooms need more than 8 bits), BC5 (normal x,y), BC4 (roughness):
       one fragment per 4×4 block writes the block bits into an RGBA32UI target,
       which goes through a pixel buffer into the compressed texture. ~4× less memory and faster sampling than RGBA8. */
    const BC_FS = `
      uniform sampler2D tA; uniform int uLevel; uniform float uAlphaScale; uniform int uSrgb; out uvec4 o;   // MODE 6: tA holds sqrt-coded light, uAlphaScale its range
      vec3 l2s(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      vec4 px[16];
      void load(ivec2 b){ ivec2 s = textureSize(tA, uLevel) - 1; for (int i = 0; i < 16; i++) { vec4 c = texelFetch(tA, min(b + ivec2(i & 3, i >> 2), s), uLevel); if (uSrgb == 1) c.rgb = l2s(c.rgb);
      #if MODE == 7
        c.a = min(1., c.a * uAlphaScale);
      #endif
        px[i] = c; } }
      const int W[16] = int[16](0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64);
      uvec4 q7(vec4 c, out uint p){ vec4 v = clamp(c, 0., 1.) * 255.; vec4 a = clamp(floor(v * .5 + .5), 0., 127.), b = clamp(floor((v - 1.) * .5 + .5), 0., 127.); vec4 ea = v - a * 2., eb = v - b * 2. - 1.; if (dot(ea, ea) <= dot(eb, eb)) { p = 0u; return uvec4(a); } p = 1u; return uvec4(b); }
      uvec4 bc7(){
        vec4 m = vec4(0.); for (int i = 0; i < 16; i++) m += px[i]; m /= 16.;
        vec4 lo = px[0], hi = px[0]; for (int i = 1; i < 16; i++) { lo = min(lo, px[i]); hi = max(hi, px[i]); }
        vec4 ax = hi - lo; float c1 = 0., c2 = 0., c3 = 0.; for (int i = 0; i < 16; i++) { vec4 d = px[i] - m; c1 += d.x * d.y; c2 += d.z * d.y; c3 += d.w * d.y; } if (c1 < 0.) ax.x = -ax.x; if (c2 < 0.) ax.z = -ax.z; if (c3 < 0.) ax.w = -ax.w;
        for (int k = 0; k < 3; k++) { vec4 n = vec4(0.); for (int i = 0; i < 16; i++) { vec4 d = px[i] - m; n += d * dot(d, ax); } float l = length(n); if (l < 1e-7) break; ax = n / l; }
        float al = length(ax); ax = al > 1e-6 ? ax / al : vec4(.5);
        float t0 = 1e9, t1 = -1e9; for (int i = 0; i < 16; i++) { float t = dot(px[i] - m, ax); t0 = min(t0, t); t1 = max(t1, t); } vec4 A = m + ax * t0, B = m + ax * t1;
        /* one least-squares refinement of the end points for the chosen weights */
        { vec4 d = B - A; float dd = max(dot(d, d), 1e-9), aa = 0., bb = 0., ab = 0.; vec4 xa = vec4(0.), xb = vec4(0.); for (int i = 0; i < 16; i++) { float w = float(W[int(clamp(dot(px[i] - A, d) / dd, 0., 1.) * 15. + .5)]) / 64., u = 1. - w; aa += u * u; bb += w * w; ab += u * w; xa += px[i] * u; xb += px[i] * w; } float det = aa * bb - ab * ab; if (abs(det) > 1e-5) { A = (xa * bb - xb * ab) / det; B = (xb * aa - xa * ab) / det; } }
        uint pa, pb; uvec4 a = q7(A, pa), b = q7(B, pb); vec4 ra = (vec4(a) * 2. + float(pa)) / 255., rb = (vec4(b) * 2. + float(pb)) / 255., d = rb - ra; float dd = max(dot(d, d), 1e-9); uint ix[16]; for (int i = 0; i < 16; i++) ix[i] = uint(clamp(dot(px[i] - ra, d) / dd, 0., 1.) * 15. + .5);
        if (ix[0] >= 8u) { uvec4 t = a; a = b; b = t; uint q = pa; pa = pb; pb = q; for (int i = 0; i < 16; i++) ix[i] = 15u - ix[i]; }
        /* bits: mode 7 (0000001), R0 R1 G0 G1 B0 B1 A0 A1 (7 bits each), P0 P1, indices 3 + 15×4 */
        uvec4 r = uvec4(0u); r.x = 64u | a.r << 7 | b.r << 14 | a.g << 21 | b.g << 28; r.y = b.g >> 4 | a.b << 3 | b.b << 10 | a.a << 17 | b.a << 24 | pa << 31; r.z = pb | ix[0] << 1; int bit = 4; for (int i = 1; i < 8; i++) { r.z |= ix[i] << bit; bit += 4; } for (int i = 8; i < 16; i++) r.w |= ix[i] << ((i - 8) * 4); return r;
      }
      #if MODE == 6
      vec3 h16(vec3 c) { c = min(c * c * uAlphaScale, vec3(60000.)); return vec3(float(packHalf2x16(vec2(c.r, 0.))), float(packHalf2x16(vec2(c.g, 0.))), float(packHalf2x16(vec2(c.b, 0.)))) * (64. / 31.); }   // half float bits in the 16-bit domain in which the decoder interpolates
      uvec4 bc6(){
        vec3 p[16]; vec3 m = vec3(0.), lo = vec3(1e9), hi = vec3(-1e9); for (int i = 0; i < 16; i++) { p[i] = h16(px[i].rgb); m += p[i]; lo = min(lo, p[i]); hi = max(hi, p[i]); } m /= 16.;
        vec3 ax = hi - lo; float c1 = 0., c2 = 0.; for (int i = 0; i < 16; i++) { vec3 d = p[i] - m; c1 += d.x * d.y; c2 += d.z * d.y; } if (c1 < 0.) ax.x = -ax.x; if (c2 < 0.) ax.z = -ax.z;
        for (int k = 0; k < 3; k++) { vec3 n = vec3(0.); for (int i = 0; i < 16; i++) { vec3 d = p[i] - m; n += d * dot(d, ax); } float l = length(n); if (l < 1e-3) break; ax = n / l; }
        float al = length(ax); ax = al > 1e-6 ? ax / al : vec3(.577); float t0 = 1e9, t1 = -1e9; for (int i = 0; i < 16; i++) { float t = dot(p[i] - m, ax); t0 = min(t0, t); t1 = max(t1, t); } vec3 A = m + ax * t0, B = m + ax * t1;
        { vec3 d = B - A; float dd = max(dot(d, d), 1e-3), aa = 0., bb = 0., ab = 0.; vec3 xa = vec3(0.), xb = vec3(0.); for (int i = 0; i < 16; i++) { float w = floor(clamp(dot(p[i] - A, d) / dd, 0., 1.) * 15. + .5) / 15., u = 1. - w; aa += u * u; bb += w * w; ab += u * w; xa += p[i] * u; xb += p[i] * w; } float det = aa * bb - ab * ab; if (abs(det) > 1e-4) { A = (xa * bb - xb * ab) / det; B = (xb * aa - xa * ab) / det; } }
        A = clamp(A, 0., 65535.); B = clamp(B, 0., 65535.);
        /* 12 bits + 8 bit difference, else 11 + 9, else 10 + 10 */
        uint mode = 11u; ivec3 a = ivec3(A / 16.), b = ivec3(B / 16.), d = abs(b - a); float st = 16.; if (max(d.x, max(d.y, d.z)) > 127) { mode = 7u; st = 32.; a = ivec3(A / 32.); b = ivec3(B / 32.); d = abs(b - a); if (max(d.x, max(d.y, d.z)) > 255) { mode = 3u; st = 64.; a = ivec3(A / 64.); b = ivec3(B / 64.); } }
        vec3 ra = (vec3(a) + .5) * st, rb = (vec3(b) + .5) * st, dr = rb - ra; float dd = max(dot(dr, dr), 1e-3); uint ix[16]; for (int i = 0; i < 16; i++) ix[i] = uint(clamp(dot(p[i] - ra, dr) / dd, 0., 1.) * 15. + .5);
        if (ix[0] >= 8u) { ivec3 t = a; a = b; b = t; for (int i = 0; i < 16; i++) ix[i] = 15u - ix[i]; }
        uvec3 e = uvec3(a), f; if (mode == 3u) f = uvec3(b); else if (mode == 7u) f = (uvec3(b - a) & 511u) | (e >> 10u) << 9u; else f = (uvec3(b - a) & 255u) | ((e >> 11u) & 1u) << 8u | ((e >> 10u) & 1u) << 9u; e &= 1023u;
        uvec4 r = uvec4(mode | e.r << 5 | e.g << 15 | e.b << 25, e.b >> 7 | f.r << 3 | f.g << 13 | f.b << 23, f.b >> 9 | ix[0] << 1, 0u); int bit = 4; for (int i = 1; i < 8; i++) { r.z |= ix[i] << bit; bit += 4; } for (int i = 8; i < 16; i++) r.w |= ix[i] << ((i - 8) * 4); return r;
      }
      #endif
      /* roughness of the smaller levels: bumps that get lost in the averaging make the surface rougher instead (a = mean of 4·|n.xy|², uAlphaScale = 1 / roughness of the material to the 4th power) */
      void bumps(){ for (int i = 0; i < 16; i++) { vec2 n = px[i].xy * 2. - 1.; float v = max(px[i].a * .25 - dot(n, n), 0.); px[i].b = min(pow(pow(px[i].b, 4.) + v * uAlphaScale, .25), 1.); } }
      uvec2 bc4(int c){ float lo = 1., hi = 0.; for (int i = 0; i < 16; i++) { float v = px[i][c]; lo = min(lo, v); hi = max(hi, v); } uint a = uint(hi * 255. + .5), b = uint(lo * 255. + .5); if (a == b) return uvec2(a | b << 8, 0u); float s = 7. / (hi - lo); uvec2 r = uvec2(a | b << 8, 0u); int bit = 16; for (int i = 0; i < 16; i++) { int k = int((hi - px[i][c]) * s + .5); uint q = k == 0 ? 0u : k == 7 ? 1u : uint(k + 1); if (bit < 32) { r.x |= q << bit; if (bit > 29) r.y |= q >> (32 - bit); } else r.y |= q << (bit - 32); bit += 3; } return r; }
      void main(){ ivec2 b = ivec2(gl_FragCoord.xy);
      #if MODE == 7
        load(b * 4); o = bc7();
      #elif MODE == 6
        load(b * 4); o = bc6();
      #elif MODE == 5
        load(b * 4); o = uvec4(bc4(0), bc4(1));
      #else
        load(ivec2(b.x * 8, b.y * 4)); bumps(); uvec2 l = bc4(2); load(ivec2(b.x * 8 + 4, b.y * 4)); bumps(); o = uvec4(l, bc4(2));
      #endif
      }`;
    let bc = null;
    /* compress all levels of src (RGBA8/SRGB8 texture with mips) into layer `layer` of the compressed array textures. mode 7 | 6 | 5 | 4. alphaScale: per level (cut-outs), or [range] of the light for mode 6, [1 / rough^4] for mode 4 */
    G.compress = function (src, dst, layer, mode, srgb, alphaScale) {
      if (!bc) { bc = { p7: G.program('bc7', G.FSVS, BC_FS, { MODE: 7 }), p6: G.program('bc6h', G.FSVS, BC_FS, { MODE: 6 }), p5: G.program('bc5', G.FSVS, BC_FS, { MODE: 5 }), p4: G.program('bc4', G.FSVS, BC_FS, { MODE: 4 }), pbo: gl.createBuffer(), rt: {} }; }
      const P = mode === 7 ? bc.p7 : mode === 6 ? bc.p6 : mode === 5 ? bc.p5 : bc.p4, u = G.use(P), fmt = mode === 7 ? (srgb ? ext.bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : ext.bptc.COMPRESSED_RGBA_BPTC_UNORM_EXT) : mode === 6 ? ext.bptc.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT : mode === 5 ? ext.rgtc.COMPRESSED_RED_GREEN_RGTC2_EXT : ext.rgtc.COMPRESSED_RED_RGTC1_EXT;
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.uniform1i(u.uSrgb, srgb ? 1 : 0); G.b2('tA', src.t);
      for (let l = 0; l < dst.levels; l++) {
        const w = Math.max(1, dst.w >> l), h = Math.max(1, dst.h >> l), bw = Math.ceil(w / 4), bh = Math.ceil(h / 4), tw = mode === 4 ? Math.ceil(bw / 2) : bw, bytes = bw * bh * (mode === 4 ? 8 : 16), key = tw + 'x' + bh; let rt = bc.rt[key];
        if (!rt) { const t = G.texture({ w: tw, h: bh, fmt: 'rgba32ui', min: gl.NEAREST, mag: gl.NEAREST }); rt = bc.rt[key] = { t, fb: G.fbo([t]) }; }
        G.to(rt.fb, tw, bh); gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uAlphaScale, alphaScale ? alphaScale[Math.min(l, alphaScale.length - 1)] : 1); G.full();
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, bc.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, tw * bh * 16, gl.STREAM_COPY); gl.readPixels(0, 0, tw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, bc.pbo); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, dst.t); gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, layer, w, h, 1, fmt, bytes, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
      }
    };
    /* compressed (or, without the extension, plain) 2D array. kind: 'color' | 'light' | 'normal' | 'rough' */
    G.array = function (size, layers, kind, mips, aniso, wrap) {
      const lv = mips ? Math.log2(size) + 1 - (ext.bptc && ext.rgtc ? 2 : 0) : 1, c = ext.bptc && ext.rgtc, f = !c ? (kind === 'color' ? gl.SRGB8_ALPHA8 : gl.RGBA8) : kind === 'color' ? ext.bptc.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : kind === 'light' ? ext.bptc.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT : kind === 'normal' ? ext.rgtc.COMPRESSED_RED_GREEN_RGTC2_EXT : ext.rgtc.COMPRESSED_RED_RGTC1_EXT;
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, f, size, size, Math.max(1, layers)); G.params(gl.TEXTURE_2D_ARRAY, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, wrap || gl.REPEAT, aniso || 1);
      const bytes = size * size * Math.max(1, layers) * (c ? (kind === 'rough' ? .5 : 1) : 4) * (mips ? 4 / 3 : 1); G.texBytes += bytes; return { t, w: size, h: size, d: Math.max(1, layers), levels: lv, bytes, compressed: !!c, kind, target: gl.TEXTURE_2D_ARRAY };
    };
    G.compressed = !!(ext.bptc && ext.rgtc);
    G.resetCache = () => { cur = null; };                    // after three.js has used the context
    return G;
  };
})();
