/* 碧苑 engine 4/10 — the packed static world: reading data/*.bin (format: js/tools/pack.js), GPU buffers, texture arrays, culling, drawing.
   All geometry of one sector that needs the same shader variant and texture class is ONE index range, materials are picked per vertex from a table,
   so the whole building is drawn with a few dozen (multi-)draw calls and without three.js objects. */
(function () {
  'use strict';
  const BY = window.BY;

  /* ================================================================ file reader */
  const inflate = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const TYPES = { f32: Float32Array, i32: Int32Array, u32: Uint32Array, u16: Uint16Array, i16: Int16Array, u8: Uint8Array, i8: Int8Array };
  BY.readPack = async function (name, onBytes) {
    const buf = await BY.assets.bin(name, onBytes), dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x44475942) throw new Error(name + ': not a BYGD file'); const hs = dv.getUint32(8, true), base = 16 + hs + (16 - (16 + hs) % 16) % 16;
    const J = JSON.parse(new TextDecoder().decode(await inflate(new Uint8Array(buf, 16, hs)))); J.name = name;
    J.bytes = n => { const s = J.sec[n]; return s ? new Uint8Array(buf, base + s[0], s[1]) : null; };
    J.get = async function (n) {
      const s = J.sec[n]; if (!s) return null; const A = TYPES[s[4]]; let u = J.bytes(n); if (s[3] !== 'raw') u = await inflate(u); else u = u.slice(); if (s[3] !== 'd') return new A(u.buffer, 0, s[2] / A.BYTES_PER_ELEMENT);
      const comps = s[5], bytes = A.BYTES_PER_ELEMENT, out = new A(s[2] / bytes), cnt = out.length / comps; for (let c = 0; c < comps; c++) { const b = c * cnt * bytes; let prev = 0; for (let i = 0, k = c; i < cnt; i++, k += comps) { let z = u[b + i]; if (bytes > 1) z |= u[b + cnt + i] << 8; if (bytes > 2) z |= u[b + 2 * cnt + i] << 16 | u[b + 3 * cnt + i] << 24; prev = prev + ((z >>> 1) ^ -(z & 1)) | 0; out[k] = prev; } } return out;
    };
    return J;
  };

  /* ================================================================ world */
  /* small corrections of materials for this renderer, found by comparing with the video */
  const TUNE = BY.GfxTune = { bath_floor: { rough: .8, spec: .022 } };

  BY.GfxWorld = function (G) {
    const gl = G.gl, W = { ready: false, tris: 0 }; const own = [];           // own: GL objects to delete on dispose
    const buffer = (target, data) => { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); W.bufBytes = (W.bufBytes || 0) + data.byteLength; own.push(() => gl.deleteBuffer(b)); return b; };

    /* -------- loading -------- */
    W.load = async function (progress) {
      const step = (f, t) => progress && progress(f, t); step(0, '讀取建築資料');
      const J = await BY.readPack('data/world.bin', (a, b) => step(.18 * a / b, '讀取建築資料')); W.J = J; W.meta = J.meta; W.grid = J.grid; W.fake = J.fake; W.groups = J.groups; W.sectors = J.sectors; W.mats = J.materials; for (const m of W.mats) Object.assign(m, TUNE[m.name]); W.vols = J.vols; W.mirrors = J.mirrors; W.models = J.models;
      { const h = await J.get('probes'), f = new Float32Array(h.length), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const s = i & 0x8000 ? -1 : 1, e = i >> 10 & 31, m = i & 1023; t[i] = e ? s * Math.pow(2, e - 15) * (1 + m / 1024) : s * m * Math.pow(2, -24); } for (let i = 0; i < h.length; i++) f[i] = t[h[i]]; W.probes = f; } W.probeLink = await J.get('probeLink'); W.pvsBits = await J.get('pvs');
      step(.2, '建立幾何'); W.vao = {}; for (const s of ['lm', 'vx', 'dy']) if (J.nv[s]) await buildStream(J, s); await new Promise(r => setTimeout(r));
      buildChunks(await J.get('chunkI'), await J.get('chunkF')); buildMaterials(); buildVolumes(); step(.26, '載入光照');
      await Promise.all([loadLight(f => step(.26 + .2 * f, '載入光照')), loadTextures(f => step(.46 + .34 * f, '載入材質'))]); W.ready = true; return W;
    };

    /* light per vertex: brightness and colour differences (see pack.js) → three 10-10-10 words */
    const vertexLight = function (y, c) { const n = y.length, o = new Uint32Array(n), q = v => v <= 0 ? 0 : v >= 1 ? 1023 : v * 1023 + .5 | 0; for (let i = 0; i < n; i++) { const Y = y[i] / 511, a = c[i * 2] / 170, b = c[i * 2 + 1] / 170, m = Y - b; o[i] = q(m + a) | q(Y + b) << 10 | q(m - a) << 20; } return o; };
    const buildStream = async function (J, s) {
      const n = J.nv[s], q = J.posq, uq = J.uvq, p = await J.get(s + '.pos'), pos = new Float32Array(p.length); for (let i = 0; i < p.length; i++) pos[i] = p[i] / q;
      const nrm = await J.get(s + '.nrm'), uv = await J.get(s + '.uv'), col = await J.get(s + '.col'), ids = await J.get(s + '.ids'), stride = s === 'lm' ? 24 : s === 'vx' ? 32 : 20, b = new ArrayBuffer(n * stride), U = new Uint32Array(b), F = new Float32Array(b), B = new Uint8Array(b), H = new Uint16Array(b), w = stride / 4;
      const uv2 = s === 'lm' ? await J.get('lm.uv2') : null, li = s === 'vx' ? vertexLight(await J.get('vx.y'), await J.get('vx.c')) : null;
      for (let i = 0; i < n; i++) { const o = i * w; U[o] = nrm[i]; F[o + 1] = uv[i * 2] / uq; F[o + 2] = uv[i * 2 + 1] / uq; B[o * 4 + 12] = col[i * 4]; B[o * 4 + 13] = col[i * 4 + 1]; B[o * 4 + 14] = col[i * 4 + 2]; B[o * 4 + 15] = col[i * 4 + 3]; H[o * 2 + 8] = ids[i * 2]; H[o * 2 + 9] = ids[i * 2 + 1]; if (uv2) { H[o * 2 + 10] = uv2[i * 2]; H[o * 2 + 11] = uv2[i * 2 + 1]; } if (li) { U[o + 5] = li[i * 3]; U[o + 6] = li[i * 3 + 1]; U[o + 7] = li[i * 3 + 2]; } }
      const idx = await J.get(s + '.idx'), vb = buffer(gl.ARRAY_BUFFER, pos), ab = buffer(gl.ARRAY_BUFFER, b), ib = buffer(gl.ELEMENT_ARRAY_BUFFER, idx); if (s === 'dy') W.dyPos = pos;
      const vao = full => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); if (full) { gl.bindBuffer(gl.ARRAY_BUFFER, ab); const a = (l, c, t, nz, off) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, t, nz, stride, off); }; a(1, 4, gl.UNSIGNED_INT_2_10_10_10_REV, true, 0); a(2, 2, gl.FLOAT, false, 4); a(3, 4, gl.UNSIGNED_BYTE, true, 12); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 2, gl.UNSIGNED_SHORT, stride, 16); if (s === 'lm') a(5, 2, gl.UNSIGNED_SHORT, true, 20); if (s === 'vx') for (let k = 0; k < 3; k++) a(5 + k, 4, gl.UNSIGNED_INT_2_10_10_10_REV, true, 20 + 4 * k); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); own.push(() => gl.deleteVertexArray(v)); return v; };
      W.vao[s] = { full: vao(true), pos: vao(false) };
    };

    /* chunk table → flat arrays; per sector the list of its chunks; per group the arrays for multi-draw */
    const buildChunks = function (I, F) {
      const lod = W.lod = W.J.lod ? Float32Array.from([0, ...W.J.lod]) : null, w = lod ? 10 : 4, n = W.nChunks = I.length / w; W.cGroup = new Int32Array(n); W.cSector = new Int32Array(n); W.cRange = new Int32Array(n * 8); /* first, count × 4 levels of detail */ W.cBox = F; W.bySector = W.sectors.map(() => []);
      for (let i = 0; i < n; i++) { W.cGroup[i] = I[i * w]; W.cSector[i] = I[i * w + 1]; for (let k = 0; k < 8; k++) W.cRange[i * 8 + k] = I[i * w + 2 + (lod ? k : k & 1)]; W.bySector[I[i * w + 1]].push(i); W.tris += I[i * w + 3] / 3; }
      W.sBox = new Float32Array(W.sectors.length * 6); W.bySector.forEach((l, s) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const c of l) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], F[c * 6 + k]); b[k + 3] = Math.max(b[k + 3], F[c * 6 + 3 + k]); } W.sBox.set(b, s * 6); });
      const cnt = W.groups.map(() => 0); for (let i = 0; i < n; i++) cnt[W.cGroup[i]]++; W.maxPerGroup = cnt;
    };

    /* material table (uniform buffer, 4 vec4 per material, see WORLD_FS) */
    const buildMaterials = function () {
      const n = W.mats.length, d = new Float32Array(n * 16); W.matIndex = {}; W.matData = d;
      W.mats.forEach((m, i) => { W.matIndex[m.name] = i; let e = m.emit, g = m.eg || 0; if (!e && m.trans && m.alpha >= 1) { e = m.trans; g = 3; } d.set([...m.color, m.alpha, m.rough, m.spec, m.metal, m.refl, ...(e || [0, 0, 0]), g, Math.max(0, m.alb), Math.max(0, m.nrm), m.cut || .5, 0], i * 16); });
      if (n > 1024) throw new Error('too many materials: ' + n); W.matTex = null; W.uboMats = null;
      if (d.byteLength > G.maxBlock) { const t = W.matTex = gl.createTexture(); G.b2('tMats', t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, n); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, n, gl.RGBA, gl.FLOAT, d); G.params(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); own.push(() => gl.deleteTexture(t)); return; }
      const b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, d, gl.DYNAMIC_DRAW); W.uboMats = b; own.push(() => gl.deleteBuffer(b));
    };
    /* change a material at run time, e.g. W.setMaterial('led_red', {emit:[0,0,0]}) */
    W.setMaterial = function (name, o) { const i = W.matIndex[name]; if (i === undefined) return false; const d = W.matData, k = i * 16; if (o.color) d.set(BY.lin(o.color), k); if (o.alpha !== undefined) d[k + 3] = o.alpha; if (o.rough !== undefined) d[k + 4] = o.rough; if (o.emit) d.set(o.emit, k + 8); if (W.matTex) { G.b2('tMats', W.matTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i, 4, 1, gl.RGBA, gl.FLOAT, d.subarray(k, k + 16)); return true; } gl.bindBuffer(gl.UNIFORM_BUFFER, W.uboMats); gl.bufferSubData(gl.UNIFORM_BUFFER, k * 4, d, k, 16); return true; };

    /* reflection volumes and capture points (uniform buffer 'Vols') */
    const buildVolumes = function () {
      /* 128 volumes, 256 capture points */ const d = W.volData = new Float32Array(3072), pr = W.probesRefl = []; W.vols.slice(0, 128).forEach((v, i) => { const b = v.box || [-1e5, -1e5, -1e5, 1e5, 1e5, 1e5]; const f = pr.length; for (const p of v.probes) if (pr.length < 256) pr.push({ pos: p, vol: i, box: v.box }); d.set([b[0], b[1], b[2], f, b[3], b[4], b[5], pr.length - f], i * 8); });
      pr.forEach((p, i) => d.set([...p.pos, 1, 1, 0, 0, 0], 1024 + i * 8)); W.uboVols = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, W.uboVols); gl.bufferData(gl.UNIFORM_BUFFER, d, gl.DYNAMIC_DRAW); own.push(() => gl.deleteBuffer(W.uboVols));
    };
    W.uploadVols = () => { gl.bindBuffer(gl.UNIFORM_BUFFER, W.uboVols); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, W.volData); };
    /* volume that contains a point (index), for movable objects */
    W.volumeAt = function (x, y, z) { let best = -1, bs = 1e18, bo = 0, bd = 1e18; for (let i = 0; i < Math.min(128, W.vols.length); i++) { const v = W.vols[i], b = v.box; if (!b) { const p = v.probes[0], d = (p[0] - x) ** 2 + 2 * (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < bd) { bd = d; bo = i; } continue; } if (x > b[0] - .1 && x < b[3] + .1 && y > b[1] - .2 && y < b[4] + .1 && z > b[2] - .1 && z < b[5] + .1) { const s = (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]); if (s < bs) { bs = s; best = i; } } } return best >= 0 ? best : bo; };

    /* -------- pictures -------- */
    const ASM_FS = 'uniform sampler2D tA; uniform int uLayout; uniform int uS; out vec4 o; vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); } void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(tA, p, 0); if (uLayout == 1) o = vec4(lin(c.rgb), texelFetch(tA, p + ivec2(0, uS), 0).g); else { o = vec4(c.g, texelFetch(tA, p + ivec2(0, uS), 0).g, texelFetch(tA, p + ivec2(0, 2 * uS), 0).g, 1.); vec2 n = o.xy * 2. - 1.; o.a = min(1., 4. * dot(n, n)); } }';
    let asm = null; const temps = {};
    const temp = (S, srgb) => { const k = S + (srgb ? 's' : 'n'); if (!temps[k]) { const t = G.texture({ w: S, h: S, fmt: srgb ? 'srgb8' : 'rgba8', mips: Math.log2(S) + 1 }); temps[k] = { t, fb: G.fbo([t]) }; } return temps[k]; };
    const rawUpload = im => { const t = gl.createTexture(); G.b2('tA', t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); G.params(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); return t; };
    const copyLevels = (src, dst, layer) => { const skip = Math.max(0, Math.round(Math.log2(src.w / dst.w))), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, dst.t); for (let l = 0; l < dst.levels; l++) { gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src.t, l + skip); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, layer, 0, 0, dst.w >> l, dst.h >> l); } gl.deleteFramebuffer(fb); };   // no block compression available

    const loadTextures = async function (cb) {
      const J = W.J, files = []; for (let i = 0; i < J.texFiles; i++) files.push(BY.readPack('data/tex' + i + '.bin')); const F = await Promise.all(files); W.texFiles = F;
      if (!asm) asm = G.program('assemble', G.FSVS, ASM_FS); /* graphics chips without block compression (phones): 4 bytes per pixel, so the largest pictures are kept smaller */ const top = G.compressed ? 4096 : BY.input && BY.input.touch ? 512 : 1024; W.classes = J.classes.map((S0, i) => { const S = Math.min(S0, top); const [a, n] = J.counts[i]; return { size: S, alb: a ? G.array(S, a, 'color', true, W.aniso || 8) : null, nrm: n ? G.array(S, n, 'normal', true, W.aniso || 8) : null, rgh: n && G.compressed ? G.array(S, n, 'rough', true, 4) : null }; });
      let done = 0; const queue = J.tex.slice(), one = async () => { while (queue.length) { const e = queue.shift(), im = await BY.assets.decodeImage(F[e.f].bytes(e.n), 'image/webp'), S = J.classes[e.cls], C = W.classes[e.cls]; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.CULL_FACE);
        const t = temp(S, e.kind === 'alb'); if (e.layout === 'rgb') { G.b2('tA', t.t.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im); } else { const raw = rawUpload(im), u = G.use(asm); gl.uniform1i(u.uLayout, e.layout === 'rgba' ? 1 : 2); gl.uniform1i(u.uS, S); G.to(t.fb, S, S); G.full(); gl.deleteTexture(raw); } if (im.close) im.close();
        G.b2('tA', t.t.t); gl.generateMipmap(gl.TEXTURE_2D); if (e.kind === 'alb') { if (C.alb.compressed) G.compress(t.t, C.alb, e.layer, 7, true, e.cov); else copyLevels(t.t, C.alb, e.layer); } else if (C.rgh) { G.compress(t.t, C.nrm, e.layer, 5, false); let r = 0, k = 0; for (const m of W.mats) if (m.cls === e.cls && m.nrm === e.layer) { r += m.rough; k++; } r = k ? Math.max(.12, r / k) : .7; G.compress(t.t, C.rgh, e.layer, 4, false, [1 / (r * r * r * r)]); } else copyLevels(t.t, C.nrm, e.layer); cb(++done / J.tex.length); } };
      await Promise.all([one(), one(), one(), one()]); for (const k in temps) { G.free(temps[k].t); gl.deleteFramebuffer(temps[k].fb); delete temps[k]; } cb(1);
    };
    /* lightmaps: quantised 8×8 DCT coefficients (format: lightCode in js/tools/pack.js). Unpacked here, inverse transform in two passes on the graphics card */
    const IDCT_FS = `uniform vec3 uStep; out vec4 o; const float R = .1963495408;
#ifdef FIRST
uniform isampler2D tA;
#else
uniform sampler2D tA;
#endif
void main() { ivec2 p = ivec2(gl_FragCoord.xy), b = p & ~7, q = p & 7; vec3 s = vec3(0.);
  for (int k = 0; k < 8; k++) {
#ifdef FIRST
    float w = (k == 0 ? .3535533906 : .5 * cos(float(2 * q.x + 1) * float(k) * R)); float f = float(k + q.y); s += w * vec3(texelFetch(tA, ivec2(b.x + k, p.y), 0).rgb) * uStep.xyy * (f > .5 ? 1. + uStep.z * f : 1.);
#else
    float w = (k == 0 ? .3535533906 : .5 * cos(float(2 * q.y + 1) * float(k) * R)); s += w * texelFetch(tA, ivec2(p.x, b.y + k), 0).rgb;
#endif
  }
#ifndef FIRST
  float g = s.x + s.z, m = s.x - s.z; s = max(vec3(m + s.y, g, m - s.y), 0.) / 255.;
#endif
  o = vec4(s, 1.); }`;
    const ZIG = (() => { const o = []; for (let s = 0; s < 15; s++) for (let i = 0; i <= s; i++) { const a = s & 1 ? i : s - i, b = s - a; if (a < 8 && b < 8) o.push(b * 8 + a); } return o; })();
    const unpackLight = function (u8, S, out) {
      const B = S / 8, nb = B * B, dv = new DataView(u8.buffer, u8.byteOffset), ne = dv.getUint32(0, true), used = 4 + ne * 2; let e = 4, p = used + 192; out.fill(0);
      for (let c = 0; c < 3; c++) for (let z = 0; z < 64; z++) {
        if (!u8[used + c * 64 + z]) continue; const k = ZIG[z], base = ((k >> 3) * S + (k & 7)) * 4 + c;
        if (z) { for (let by = 0; by < B; by++) for (let bx = 0, o = base + by * 8 * S * 4; bx < B; bx++, o += 32) { let v = u8[p++]; if (v === 0) continue; if (v === 128) { v = dv.getInt16(e, true); e += 2; } else if (v > 127) v -= 256; out[o] = v; } }
        else for (let by = 0; by < B; by++) for (let bx = 0, o = base + by * 8 * S * 4, row = 32 * S; bx < B; bx++, o += 32) { let v = u8[p++]; if (v === 128) { v = dv.getInt16(e, true); e += 2; } else if (v > 127) v -= 256; const l = bx ? out[o - 32] : 0, u = by ? out[o - row] : 0; if (bx && by) { const d = out[o - row - 32], lo = l < u ? l : u, hi = l < u ? u : l; v += d >= hi ? lo : d <= lo ? hi : l + u - d; } else v += l + u; out[o] = v; }
      }
    };
    let idct = null; const loadLight = async function (cb) {
      const L = W.J.light, S = L.size, F = await BY.readPack('data/lm.bin', (a, b) => cb(.5 * a / b)), n = L.pages * 3; W.lm = G.array(S, n, 'light', false, 1, gl.CLAMP_TO_EDGE); if (!idct) idct = [G.program('light 1', G.FSVS, IDCT_FS, { FIRST: true }), G.program('light 2', G.FSVS, IDCT_FS)];
      const co = new Int16Array(S * S * 4), t0 = G.texture({ w: S, h: S, fmt: 'rgba16i', min: gl.NEAREST, mag: gl.NEAREST }), t1 = G.target(S, S, 'rgba16f'), t2 = G.target(S, S, W.lm.compressed ? 'rgba16f' : 'rgba8');
      for (let i = 0; i < n; i++) {
        unpackLight(await F.get('lm' + (i / 3 | 0) + '_' + i % 3), S, co); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); G.b2('tA', t0.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RGBA_INTEGER, gl.SHORT, co);
        for (let k = 0; k < 2; k++) { const u = G.use(idct[k]); G.to((k ? t2 : t1).fb, S, S); G.b2('tA', k ? t1.color.t : t0.t); if (!k) gl.uniform3f(u.uStep, L.step.y, L.step.c, L.step.slope); G.full(); }
        if (W.lm.compressed) G.compress(t2.color, W.lm, i, 6, false, [L.range[i % 3]]); else copyLevels(t2.color, W.lm, i); cb(.5 + .5 * (i + 1) / n); await new Promise(r => setTimeout(r));
      }
      G.free(t0); G.free(t1); G.free(t2);
    };

    /* ================================================================ shader variants */
    const progs = {}; W.features = { bicubic: true, a2c: true, planar: true, mirror: true };
    W.program = function (g, pass) {
      const q = W.features, d = { MAT_VEC4: W.mats.length * 4, REFL_SIZE: (W.reflSize || 128).toFixed(1), REFL_LODS: ((W.reflMips || 6) - 1).toFixed(1), [g.k.toUpperCase()]: true };
      if (pass === 'pre') { const k = 'pre' + (g.k === 'dy' ? 'dy' : ''); return progs[k] || (progs[k] = G.program(k, BY.SH.FRAME + BY.SH.WORLD_VS, BY.SH.PRE_FS, { PRE: true, DY: g.k === 'dy' })); }
      if (g.tex) d.TEX = true; if (g.cut) d.CUT = true; if (g.two || g.blend) d.TWO = true; if (g.blend) d.GLASS = true;
      if (pass === 'simple') d.SIMPLE = true; else { if (g.nrm) d.NRM = true; if (q.bicubic && g.k === 'lm') d.BICUBIC = true; if (g.cut && q.a2c) d.A2C = true; if (g.planar && q.planar) d.PLANAR = true; if ((g.mirror || g.blend) && q.mirror) d.MIRROR = true; } if (!G.compressed) d.NOBC = true; if (W.matTex) d.MATTEX = true;
      const k = pass + JSON.stringify(d); return progs[k] || (progs[k] = G.program(pass + ':' + Object.keys(d).join('+'), BY.SH.FRAME + BY.SH.WORLD_VS, BY.SH.FRAME + BY.SH.COMMON + BY.SH.LIGHT + (d.SIMPLE ? BY.SH.TORCH : BY.SH.REFL + BY.SH.FLASH) + BY.SH.WORLD_FS, d));
    };
    W.compile = () => { for (const g of W.groups) { W.program(g, 'main'); W.program(g, 'simple'); } W.program({ k: 'lm' }, 'pre'); };

    /* ================================================================ culling
       view = {vp: Float32Array(16), eye:[x,y,z], tol: metres of error that nobody sees at a distance of 1 m (chooses the level of detail)}; the result stays in the view:
       per group a list of ranges for multi-draw, nearest sectors first */
    W.levelAt = (dist, tol) => { const e = W.lod, x = dist * tol; return !e || x < e[1] ? 0 : x < e[2] ? 1 : x < e[3] ? 2 : 3; };
    const nG = () => W.groups.length;
    W.newView = () => ({ vp: new Float32Array(16), eye: new Float32Array(3), planes: new Float32Array(24), n: new Int32Array(nG()), cnt: W.maxPerGroup.map(c => new Int32Array(c)), off: W.maxPerGroup.map(c => new Int32Array(c)), tol: 0, order: new Int32Array(W.sectors.length), dist: new Float32Array(W.sectors.length), sectors: 0, tris: 0, chunks: 0, pCnt: new Int32Array(W.nChunks), pOff: new Int32Array(W.nChunks) });
    W.setPlanes = function (v) { const m = v.vp, p = v.planes; for (let i = 0; i < 6; i++) { const a = i >> 1, s = i & 1 ? -1 : 1; let x = m[3] + s * m[a], y = m[7] + s * m[4 + a], z = m[11] + s * m[8 + a], w = m[15] + s * m[12 + a]; const l = 1 / Math.hypot(x, y, z); p[i * 4] = x * l; p[i * 4 + 1] = y * l; p[i * 4 + 2] = z * l; p[i * 4 + 3] = w * l; } };
    const outside = (p, b, o) => { for (let i = 0; i < 24; i += 4) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x * (x > 0 ? b[o + 3] : b[o]) + y * (y > 0 ? b[o + 4] : b[o + 1]) + z * (z > 0 ? b[o + 5] : b[o + 2]) + p[i + 3] < 0) return true; } return false; }; W.outside = outside;
    /* sectors that can be seen from a place: union of the cells around it (so nothing pops when crossing a cell border); null = no information */
    const vis = new Uint8Array(4096); let visKey = -2, visOk = false;
    W.visible = function (x, y, z) {
      const v = W.J.pvs, S = W.sectors.length; if (!v || !W.pvsBits) return null; const f = [(x - v.origin[0]) / v.step[0], (y - v.origin[1]) / v.step[1], (z - v.origin[2]) / v.step[2]], d = v.dim, i0 = Math.floor(f[0] - .5 + .001), j0 = Math.floor(f[1] - .5 + .001), k0 = Math.floor(f[2] - .5 + .001), key = i0 + 1 + (j0 + 1) * 1024 + (k0 + 1) * 1048576; if (key === visKey) return visOk ? vis : null; visKey = key; visOk = false;
      vis.fill(0, 0, S); const row = Math.ceil(v.map.length / 8); for (let c = 0; c < 8; c++) { const i = i0 + (c & 1), j = j0 + (c >> 1 & 1), k = k0 + (c >> 2); if (i < 0 || j < 0 || k < 0 || i >= d[0] || j >= d[1] || k >= d[2]) continue; const b = (i + d[0] * (j + d[1] * k)) * row; let any = 0; for (let s = 0; s < v.map.length; s++) if (W.pvsBits[b + (s >> 3)] >> (s & 7) & 1) { any = 1; if (v.map[s] >= 0) vis[v.map[s]] = 1; } if (any) visOk = true; } return visOk ? vis : null;
    };
    W.cull = function (v, usePvs, maxDist) {
      W.setPlanes(v); const S = W.sectors.length, e = v.eye, pe = v.pvsEye || e, vs = usePvs === false ? null : W.visible(pe[0], pe[1], pe[2]), sb = W.sBox, ord = v.order, dist = v.dist, far2 = maxDist ? maxDist * maxDist : 1e12; let n = 0; v.n.fill(0); v.tris = 0; v.chunks = 0;
      for (let s = 0; s < S; s++) { if (vs && !vs[s]) continue; if (outside(v.planes, sb, s * 6)) continue; const o = s * 6, dx = Math.max(sb[o] - e[0], 0, e[0] - sb[o + 3]), dy = Math.max(sb[o + 1] - e[1], 0, e[1] - sb[o + 4]), dz = Math.max(sb[o + 2] - e[2], 0, e[2] - sb[o + 5]), d = dx * dx + dy * dy + dz * dz; if (d > far2) continue; /* insertion sort, nearest first */ let i = n++; while (i > 0 && dist[i - 1] > d) { dist[i] = dist[i - 1]; ord[i] = ord[i - 1]; i--; } dist[i] = d; ord[i] = s; }
      v.sectors = n; for (let i = 0; i < n; i++) { const l = W.bySector[ord[i]]; for (let k = 0; k < l.length; k++) { const c = l[k]; if (l.length > 1 && outside(v.planes, W.cBox, c * 6)) continue; let r = c * 8; if (v.tol) { const b = W.cBox, o = c * 6, dx = Math.max(b[o] - e[0], 0, e[0] - b[o + 3]), dy = Math.max(b[o + 1] - e[1], 0, e[1] - b[o + 4]), dz = Math.max(b[o + 2] - e[2], 0, e[2] - b[o + 5]); r += 2 * W.levelAt(Math.sqrt(dx * dx + dy * dy + dz * dz), v.tol); } const cnt = W.cRange[r + 1]; if (!cnt) continue; const g = W.cGroup[c], q = v.n[g]++; v.cnt[g][q] = cnt; v.off[g][q] = W.cRange[r] * 4; v.tris += cnt / 3; v.chunks++; } } return v;
    };

    /* ================================================================ drawing */
    W.calls = 0; W.ranges = 0; W.drawnTris = 0;      // calls: draw commands, ranges: index ranges in them (a multi-draw is one command)
    const multi = function (cnt, off, n) { W.calls += G.ext.md ? 1 : n; W.ranges += n; if (n === 1) { gl.drawElements(gl.TRIANGLES, cnt[0], gl.UNSIGNED_INT, off[0]); return; } if (G.ext.md) { G.ext.md.multiDrawElementsWEBGL(gl.TRIANGLES, cnt, 0, gl.UNSIGNED_INT, off, 0, n); return; } for (let i = 0; i < n; i++) gl.drawElements(gl.TRIANGLES, cnt[i], gl.UNSIGNED_INT, off[i]); }; W.multi = multi;
    let boundCls = -1; W.bindClass = c => { if (c === boundCls) return; boundCls = c; const C = W.classes[c]; if (C.alb) G.bind('tAlb', gl.TEXTURE_2D_ARRAY, C.alb.t); if (C.nrm) { G.bind('tNrm', gl.TEXTURE_2D_ARRAY, C.nrm.t); if (C.rgh) G.bind('tRgh', gl.TEXTURE_2D_ARRAY, C.rgh.t); } }; W.unbindClass = () => { boundCls = -1; };
    W.bindShared = function () { G.bind('tLM', gl.TEXTURE_2D_ARRAY, W.lm.t); if (W.matTex) G.b2('tMats', W.matTex); else gl.bindBufferBase(gl.UNIFORM_BUFFER, G.BLOCKS.Mats, W.uboMats); gl.bindBufferBase(gl.UNIFORM_BUFFER, G.BLOCKS.Vols, W.uboVols); boundCls = -1; };
    /* depth only, solid single-sided and two-sided groups */
    W.drawDepth = function (v) { G.use(W.program({ k: 'lm' }, 'pre')); for (const s of ['lm', 'vx']) { let b = false; for (let two = 0; two < 2; two++) { if (two) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); for (let i = 0; i < W.groups.length; i++) { const g = W.groups[i]; if (g.k !== s || g.cut || g.blend || !!g.two !== !!two || !v.n[i]) continue; if (!b) { gl.bindVertexArray(W.vao[s].pos); b = true; } multi(v.cnt[i], v.off[i], v.n[i]); } } } gl.enable(gl.CULL_FACE); };
    /* pass 'main' | 'simple'; what 'solid' | 'cut' | 'blend' */
    const orderOf = {}; W.draw = function (v, pass, what) {
      const key = pass + what; let list = orderOf[key]; if (!list) { list = orderOf[key] = []; W.groups.forEach((g, i) => { if (g.k === 'dy') return; const w = g.blend ? 'blend' : g.cut ? 'cut' : 'solid'; if (w === what) list.push(i); }); list.sort((a, b) => { const x = W.groups[a], y = W.groups[b]; return (x.k < y.k ? -1 : x.k > y.k ? 1 : 0) || x.two - y.two || (x.planar - y.planar) || (x.nrm - y.nrm) || x.tex - y.tex || x.cls - y.cls; }); }
      let vao = null, two = -1; for (const i of list) { if (!v.n[i]) continue; const g = W.groups[i]; G.use(W.program(g, pass)); if (g.cls >= 0) W.bindClass(g.cls); if (vao !== g.k) { vao = g.k; gl.bindVertexArray(W.vao[g.k].full); } const t = g.two || g.blend ? 1 : 0; if (t !== two) { two = t; if (t) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); } multi(v.cnt[i], v.off[i], v.n[i]); } gl.enable(gl.CULL_FACE);
    };
    W.setFeatures = f => { Object.assign(W.features, f); };
    W.free = () => { own.forEach(f => f()); own.length = 0; if (W.classes) W.classes.forEach(c => { G.free(c.alb); G.free(c.nrm); G.free(c.rgh); }); G.free(W.lm); };
    return W;
  };
})();
