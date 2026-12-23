/* 碧苑 engine 8/10 — everything after the geometry: resolve, ambient occlusion, HDR buffer, bloom, eye adaptation, final picture.
   Buffers:  ms    multisampled colour (encoded, see shaders.js) + depth
             enc   resolved encoded colour, depth  resolved depth texture
             hdr   linear radiance × exposure; glass, shadows, decals and particles are blended into it
             bl[]  half, quarter … resolution for bloom and light metering */
(function () {
  'use strict';
  const BY = window.BY;

  const DEPTH = `
uniform vec4 uProjI;   // 1/fx, 1/fy, offset x, offset y
uniform vec2 uNF;      // near, far
float viewZ(float d) { return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 viewPos(vec2 uv, float z) { return vec3((uv * 2. - 1. + uProjI.zw) * uProjI.xy * z, z); }`;

  /* encoded → linear; ambient occlusion; optional FXAA (works directly on the encoded values, which are close to display values) */
  const DECODE_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform sampler2D tB; uniform vec4 uPx; uniform vec2 uAO; uniform float uSeed;
float L(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
#ifdef FXAA
  vec2 p = uPx.xy; vec3 M = textureLod(tA, vUv, 0.).rgb; float m = L(M), nw = L(textureLod(tA, vUv + vec2(-.5, .5) * p, 0.).rgb), ne = L(textureLod(tA, vUv + vec2(.5, .5) * p, 0.).rgb), sw = L(textureLod(tA, vUv + vec2(-.5, -.5) * p, 0.).rgb), se = L(textureLod(tA, vUv + vec2(.5, -.5) * p, 0.).rgb);
  float lo = min(m, min(min(nw, ne), min(sw, se))), hi = max(m, max(max(nw, ne), max(sw, se))); vec3 c = M;
  if (hi - lo > max(.035, hi * .1)) { vec2 d = vec2(sw + se - nw - ne, nw + sw - ne - se); float r = max((nw + ne + sw + se) * .25 * .125, 1. / 128.), k = 1. / (min(abs(d.x), abs(d.y)) + r); d = clamp(d * k, -8., 8.) * p; vec3 a = .5 * (textureLod(tA, vUv + d * (1. / 3. - .5), 0.).rgb + textureLod(tA, vUv + d * (2. / 3. - .5), 0.).rgb), b = a * .5 + .25 * (textureLod(tA, vUv - d * .5, 0.).rgb + textureLod(tA, vUv + d * .5, 0.).rgb); float l = L(b); c = l < lo || l > hi ? a : b; }
#else
  vec3 c = texelFetch(tA, ivec2(gl_FragCoord.xy), 0).rgb;
#endif
  vec3 v = min(c * c, vec3(.9985)); v = v / (1. - v);
  if (uAO.x > 0.) { float a = textureLod(tB, vUv, 0.).r; v *= mix(1., a, uAO.x * (1. - smoothstep(1.5, 5., L(v)))); }
  o = vec4(v, 1.);
}`;

  /* obscurance from the depth buffer (half resolution): only fine contact darkening, the large scale is baked */
  const AO_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tC; uniform vec4 uPx; uniform float uR;` + DEPTH + `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 at(ivec2 q) { q = clamp(q, ivec2(0), ivec2(uPx.zw) - 1); return viewPos((vec2(q) + .5) * uPx.xy, viewZ(texelFetch(tC, q, 0).r)); }     // exact texel centres: otherwise position and depth do not match and flat surfaces get stripes
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * 2; float d = texelFetch(tC, min(c, ivec2(uPx.zw) - 1), 0).r; if (d >= .99999 || d < .021) { o = vec4(1.); return; } vec3 P = at(c); float z = P.z;
  vec3 r = at(c + ivec2(1, 0)) - P, l = P - at(c - ivec2(1, 0)), u = at(c + ivec2(0, 1)) - P, b = P - at(c - ivec2(0, 1));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b)); if (dot(N, P) > 0.) N = -N;
  float R = uR, rs = min(R / z / uProjI.y * .5, .12) * uPx.w, a = hash(gl_FragCoord.xy) * 6.283, s = 0., bias = .008 + z * .002, R2 = R * R; const float n = 11.;
  for (float i = 0.; i < n; i += 1.) { float t = (i + .5) / n, h = a + t * 6.283 * 3.; vec3 v = at(c + ivec2(vec2(cos(h), sin(h)) * t * rs)) - P; float vv = dot(v, v), f = max(1. - vv / R2, 0.); s += f * f * max(dot(v, N) - bias, 0.) / (sqrt(vv) + .02); }      // sine of the elevation above the surface, fading with distance
  o = vec4(clamp(1. - s / n * 2.6, 0., 1.), clamp(z / 60., 0., 1.), 0., 1.);
}`;
  const AOB_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uDir; void main() { vec2 c = textureLod(tA, vUv, 0.).rg; float s = c.r, w = 1.; for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec2 q = textureLod(tA, vUv + uDir * float(i), 0.).rg; float k = exp(-float(i * i) * .09) * max(0., 1. - abs(q.g - c.g) / (.0015 + c.g * .03)); s += q.r * k; w += k; } o = vec4(s / w, c.g, 0., 1.); }`;

  const DOWN_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uT; uniform float uFirst;
vec3 S(float x, float y) { return min(textureLod(tA, vUv + vec2(x, y) * uT, 0.).rgb, vec3(120.)); } float W(vec3 c) { return 1. / (1. + max(c.r, max(c.g, c.b)) * .25); }
void main() { vec3 a = S(-1., -1.), b = S(1., -1.), c = S(-1., 1.), d = S(1., 1.), e = S(-2., -2.), f = S(0., -2.), g = S(2., -2.), h = S(-2., 0.), i = S(0., 0.), j = S(2., 0.), k = S(-2., 2.), l = S(0., 2.), m = S(2., 2.);
  vec3 g0 = (a + b + c + d) * .25, g1 = (e + f + h + i) * .25, g2 = (f + g + i + j) * .25, g3 = (h + i + k + l) * .25, g4 = (i + j + l + m) * .25;
  if (uFirst > .5) { float w0 = .5 * W(g0), w1 = .125 * W(g1), w2 = .125 * W(g2), w3 = .125 * W(g3), w4 = .125 * W(g4); o = vec4((g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.); } else o = vec4(g0 * .5 + (g1 + g2 + g3 + g4) * .125, 1.); }`;
  const UP_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uT; void main() { vec3 s = textureLod(tA, vUv, 0.).rgb * 4.; for (int i = 0; i < 4; i++) { float a = i < 2 ? -1. : 1., b = (i & 1) == 0 ? -1. : 1.; s += textureLod(tA, vUv + vec2(a, b) * uT, 0.).rgb; s += 2. * textureLod(tA, vUv + (i < 2 ? vec2(b, 0.) : vec2(0., b)) * uT, 0.).rgb; } o = vec4(s / 16., 1.); }`;

  /* wide blur of the logarithm of the brightness: phones brighten large dark parts of a picture and darken large bright ones (local tone mapping) */
  const LOC_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform vec2 uDir, uR; uniform float uFirst;
void main() { float s = 0., w = 0.; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) * .045); vec3 c = textureLod(tA, vUv + uDir * float(i), 0.).rgb; s += k * (uFirst > .5 ? clamp(log2(dot(c, vec3(.2126, .7152, .0722)) + 1e-5), uR.x, uR.y) + 12. : c.r); w += k; } o = vec4(s / w); }`;

  /* ---- the camera: exposure is already in hdr; tone curve, colour, lens and sensor ---- */
  const FINAL_FS = `in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tC; uniform vec4 uPx, uFx0, uFx1, uTone, uGrade; uniform float uTime, uSharp, uBloom, uGrain, uAspect; uniform vec3 uWB;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 E(vec3 c) { return sqrt(c / (1. + c)); }
vec3 hdr(vec2 uv) { return textureLod(tA, uv, 0.).rgb; }
/* sharp enlargement for resolutions below the screen's (Catmull-Rom from 5 bilinear taps) */
vec3 upscale(vec2 uv) { vec2 s = uPx.zw, p = uv * s, i = floor(p - .5) + .5, f = p - i, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, a = (i - 1.) / s, b = (i + w2 / w) / s, c = (i + 2.) / s;
  vec3 r = E(hdr(vec2(b.x, a.y))) * w.x * w0.y + E(hdr(vec2(a.x, b.y))) * w0.x * w.y + E(hdr(b)) * w.x * w.y + E(hdr(vec2(c.x, b.y))) * w3.x * w.y + E(hdr(vec2(b.x, c.y))) * w.x * w3.y; return clamp(r / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y), 0., .9995); }
void main() {
  vec2 uv = vUv; vec2 q = uv - .5; float r2 = dot(q * vec2(uAspect, 1.), q * vec2(uAspect, 1.)) / (uAspect * uAspect * .25 + .25); float blur = uFx1.x, wet = uFx1.y, drop = 0.;
  if (wet > .01) { /* water on the lens: drops that bend the picture */ for (float k = 0.; k < 3.; k += 1.) { vec2 g = uv * vec2(uAspect, 1.) * (5. + k * 4.) + vec2(k * 7.3, uTime * (.05 + .12 * k)), c = floor(g), h = hash2(c + k * 17.); if (h.x > wet * .75) continue; vec2 d = fract(g) - .3 - h * .4; float R = .1 + .16 * h.y, l = length(d * vec2(1.15, 1.)); if (l < R) { uv -= d / R * (1. - l / R) * .06; drop = max(drop, 1. - l / R); } } blur = max(blur, wet * .25 * (1. - drop)); }
  vec3 s, bl = textureLod(tB, uv, 0.).rgb;
  if (uPx.x < 0.) s = upscale(uv); else s = E(hdr(uv));
  if (blur > .01) { vec3 a = vec3(0.); float n = 0., h = hash(gl_FragCoord.xy) * 6.283; for (float i = 0.; i < 14.; i += 1.) { float t = sqrt((i + .5) / 14.), g = h + i * 2.39996; a += E(hdr(uv + vec2(cos(g) / uAspect, sin(g)) * t * blur * .028)); n += 1.; } s = mix(s, mix(a / n, E(bl), blur * .5), min(1., blur * 4.)); }
  else if (uSharp > 0.) { vec2 p = abs(uPx.xy); vec3 a = E(hdr(uv + vec2(p.x, 0.))) + E(hdr(uv - vec2(p.x, 0.))) + E(hdr(uv + vec2(0., p.y))) + E(hdr(uv - vec2(0., p.y))); vec3 d = s - a * .25; s = clamp(s + clamp(d * uSharp, -.045, .045), 0., .9995); }
  vec3 c = s * s; c = c / (1. - min(c, vec3(.9985)));
  c = mix(c, bl, uBloom); c *= uWB * exp2((uGrade.w - textureLod(tC, uv, 0.).r) * uGrade.z); c *= 1. - uTone.w * smoothstep(.15, 1.1, r2) ;
  /* tone curve: sigmoid in log space; x = contrast, y = middle, z = lift */
  float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uGrade.x), 0.); vec3 k = pow(c / uTone.y, vec3(uTone.x)); c = k / (1. + k) * uGrade.y;
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c = c * (1. - uTone.z) + uTone.z * vec3(.96, 1., 1.05);
  /* sensor noise: strongest in the dark half */
  float lu = dot(c, vec3(.3, .59, .11)); vec2 gp = gl_FragCoord.xy + fract(uTime * vec2(13.7, 7.9)) * 511.; float n1 = hash(gp) + hash(gp + 71.3) - 1., n2 = hash(floor(gp * .5) + 19.1) - .5; c += (n1 * .7 + n2 * .6) * uGrain * (1.1 - lu) * vec3(1., .9, 1.15); c += (hash(gp + 5.7) - .5) / 255.;
  /* effects of the game: hurt flash fade gray */
  c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), uFx0.w); float hu = uFx0.x; if (hu > 0.) { float v = smoothstep(.05, 1., r2 + hu * .25) * hu; c = mix(c, c * vec3(1., .25, .2) + vec3(.35, 0., 0.) * v, v); }
  c = mix(c, vec3(1.), clamp(uFx0.y, 0., 1.)); c *= 1. - clamp(uFx0.z, 0., 1.); o = vec4(c, 1.);
}`;

  BY.GfxPost = function (G) {
    const gl = G.gl, P = { exposure: 4, avg: .1, w: 0, h: 0, fx: null }; let prog = null, S = null, aspect = 1;
    /* the look, tuned against the video frames. Every number may be changed at run time (enginetest.html: BY.gfx.look).
       Exposure = key / average brightness of the picture (centre-weighted, like the phone: fitted to 77 frames, mean error a third of a stop); contrast, mid, white, lift = the tone curve measured from the same frames */
    const K = P.look = { meterP: 1, key: .15, adapt: 1, eMin: .3, eMax: 32, eMaxDay: 110, contrast: 1.4, mid: .75, lift: .075, vignette: .16, sat: 1.1, white: 1.52, wb: [.995, 1., 1.05], awb: .52, bloom: .05, bloomWide: .55, local: .15, localMid: -3, sharp: .32, grain: .012, ao: .75, aoR: .32, speedUp: 1.6, speedDown: 2.6, /* not post: */ signs: .045 };

    P.compile = function () { if (prog) return; prog = { dec: G.program('decode', G.FSVS, DECODE_FS), decF: G.program('decode+fxaa', G.FSVS, DECODE_FS, { FXAA: true }), ao: G.program('ao', G.FSVS, AO_FS), aob: G.program('ao blur', G.FSVS, AOB_FS), down: G.program('bloom down', G.FSVS, DOWN_FS), up: G.program('bloom up', G.FSVS, UP_FS), loc: G.program('local tone', G.FSVS, LOC_FS), fin: G.program('final', G.FSVS, FINAL_FS) }; };

    /* (re)create all targets. o = {msaa, hdr:'r11f'|'rgba16f', ao, bloomLevels} */
    P.resize = function (w, h, outW, outH, o) {
      if (P.w === w && P.h === h && P.outW === outW && P.outH === outH && S && S.key === JSON.stringify(o)) return false; P.free(); P.w = w; P.h = h; P.outW = outW; P.outH = outH; aspect = w / h; S = { key: JSON.stringify(o), o };
      S.enc = G.texture({ w, h, fmt: 'rgb10a2' }); S.depth = G.texture({ w, h, fmt: 'depth24', min: gl.NEAREST, mag: gl.NEAREST }); S.encFb = G.fbo([S.enc], S.depth);
      S.ms = o.msaa > 1 ? G.msaa(w, h, o.msaa, 'rgb10a2', 'depth24') : null; S.hdr = G.texture({ w, h, fmt: o.hdr }); S.hdrD = G.fbo([S.hdr], S.depth); S.hdrN = G.fbo([S.hdr]);
      S.bl = []; let bw = w, bh = h; for (let i = 0; i < (o.bloom || 6); i++) { bw = Math.max(2, bw + 1 >> 1); bh = Math.max(2, bh + 1 >> 1); const t = G.target(bw, bh, 'r11f'); S.bl.push(t); if (bw < 40 && i > 3) break; }
      { const t = S.bl[Math.min(3, S.bl.length - 1)]; S.loc = [G.target(t.w, t.h, 'r16f'), G.target(t.w, t.h, 'r16f')]; }
      if (o.ao) { const aw = w + 1 >> 1, ah = h + 1 >> 1; S.ao = [G.target(aw, ah, 'rgba8'), G.target(aw, ah, 'rgba8')]; }
      P.S = S; return true;
    };
    P.free = function () { if (!S) return; for (const t of [S.enc, S.depth, S.hdr]) G.free(t); if (S.ms) G.free(S.ms); for (const f of [S.encFb, S.hdrD, S.hdrN]) gl.deleteFramebuffer(f); S.bl.forEach(G.free); S.loc.forEach(G.free); if (S.ao) S.ao.forEach(G.free); S = P.S = null; };

    P.begin = () => { G.to(S.ms ? S.ms.fb : S.encFb, P.w, P.h); };
    P.mainFb = () => S.ms ? S.ms.fb : S.encFb;
    P.resolve = function () { if (!S.ms) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.encFb); gl.blitFramebuffer(0, 0, P.w, P.h, 0, 0, P.w, P.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, P.w, P.h, 0, 0, P.w, P.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); };
    const flat = () => { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(false); gl.colorMask(true, true, true, true); };
    P.setDepthUniforms = (u, cam) => { gl.uniform4f(u.uProjI, 1 / cam.fx, 1 / cam.fy, cam.ox, cam.oy); gl.uniform2f(u.uNF, cam.near, cam.far); };

    P.decode = function (cam) {
      flat(); const useAo = S.ao && K.ao > 0;
      if (useAo) { let u = G.use(prog.ao); G.to(S.ao[0].fb, S.ao[0].w, S.ao[0].h); G.b2('tC', S.depth.t); gl.uniform4f(u.uPx, 1 / P.w, 1 / P.h, P.w, P.h); gl.uniform1f(u.uR, K.aoR); P.setDepthUniforms(u, cam); G.full(); u = G.use(prog.aob); G.to(S.ao[1].fb, S.ao[1].w, S.ao[1].h); G.b2('tA', S.ao[0].color.t); gl.uniform2f(u.uDir, 1 / S.ao[0].w, 0); G.full(); G.to(S.ao[0].fb, S.ao[0].w, S.ao[0].h); G.b2('tA', S.ao[1].color.t); gl.uniform2f(u.uDir, 0, 1 / S.ao[0].h); G.full(); }
      const u = G.use(S.ms ? prog.dec : prog.decF); G.to(S.hdrN, P.w, P.h); G.b2('tA', S.enc.t); if (useAo) G.b2('tB', S.ao[0].color.t); gl.uniform4f(u.uPx, 1 / P.w, 1 / P.h, P.w, P.h); gl.uniform2f(u.uAO, useAo ? K.ao : 0, 0); G.full();
    };

    P.bloom = function () {
      flat(); let u = G.use(prog.down), src = S.hdr, sw = P.w, sh = P.h; S.bl.forEach((t, i) => { G.to(t.fb, t.w, t.h); G.b2('tA', src.t); gl.uniform2f(u.uT, 1 / sw, 1 / sh); gl.uniform1f(u.uFirst, i ? 0 : 1); G.full(); src = t.color; sw = t.w; sh = t.h; });
      P.meter(); { const t = S.bl[Math.min(3, S.bl.length - 1)], a = S.loc[0], b = S.loc[1]; u = G.use(prog.loc); gl.uniform2f(u.uR, -6.5, -.4); G.to(a.fb, a.w, a.h); G.b2('tA', t.color.t); gl.uniform2f(u.uDir, .021 / aspect, 0); gl.uniform1f(u.uFirst, 1); G.full(); G.to(b.fb, b.w, b.h); G.b2('tA', a.color.t); gl.uniform2f(u.uDir, 0, .021); gl.uniform1f(u.uFirst, 0); G.full(); }
      u = G.use(prog.up); gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); for (let i = S.bl.length - 2; i >= 0; i--) { const t = S.bl[i], f = S.bl[i + 1]; gl.blendColor(0, 0, 0, i < 2 ? K.bloomWide + .1 : K.bloomWide); G.to(t.fb, t.w, t.h); G.b2('tA', f.color.t); gl.uniform2f(u.uT, 1 / f.w, 1 / f.h); G.full(); } gl.disable(gl.BLEND);
    };

    /* ---- light metering: reads the smallest bloom level back without stalling, about ten times per second; meterP: 1 = mean, 0.01 = geometric mean ---- */
    let pbo = null, sync = null, buf = null, mN = 0, mExp = 1, wait = 0; P.meterReady = false; P.readings = 0; P.day = 1; P.mbuf = null; P.mExp = 1; const tint = [1, 1, 1]; P.wb = [1, 1, 1];      // tint = mean colour of the picture / its luminance, wb = present correction
    P.meter = function () {
      const t = S.bl[S.bl.length - 1];
      if (sync) { const st = gl.clientWaitSync(sync, 0, 0); if (st === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(sync); sync = null; if (st !== gl.WAIT_FAILED && buf.length >= mN * 4) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buf, 0, mN * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); let s = 0, w = 0, r = 0, g = 0, b = 0, v = 0; const W = P.mw, H = P.mh; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const l = (buf[i] * .2126 + buf[i + 1] * .7152 + buf[i + 2] * .0722) / mExp, dx = (x + .5) / W - .5, dy = (y + .5) / H - .45, k = Math.exp(-(dx * dx * 5 + dy * dy * 5)); s += Math.pow(Math.min(1.2, Math.max(l, 2e-4)), K.meterP) * k; w += k; const q = k / (l * mExp + .02) / (1 + Math.pow(l * mExp * .5, 4)); r += buf[i] * q; g += buf[i + 1] * q; b += buf[i + 2] * q; v += q * l * mExp; } if (w && isFinite(s)) { P.avg = Math.pow(s / w, 1 / K.meterP); P.mbuf = buf; P.mExp = mExp; P.meterReady = true; P.readings++; if (v > 0) { tint[0] = r / v; tint[1] = g / v; tint[2] = b / v; } } } }
      if (wait-- > 0) return; wait = 4; mN = t.w * t.h; P.mw = t.w; P.mh = t.h; mExp = P.exposure; if (!pbo) pbo = gl.createBuffer(); if (!buf || buf.length < mN * 4) buf = new Float32Array(mN * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, mN * 16, gl.STREAM_READ); gl.readPixels(0, 0, t.w, t.h, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    };
    P.target = () => BY.clamp(K.key * Math.pow(P.avg, -K.adapt) * Math.pow(.12, K.adapt - 1), K.eMin, K.eMax + (K.eMaxDay - K.eMax) * P.day);
    /* automatic white balance like a phone: takes back a part of the colour cast of the picture */
    const balance = k => { const c = P.wb; let l = 0; for (let i = 0; i < 3; i++) { const w = BY.clamp(Math.pow(Math.max(.05, tint[i]), -K.awb), .75, 1.4); c[i] += (w - c[i]) * k; l += c[i] * (i === 0 ? .2126 : i === 1 ? .7152 : .0722); } for (let i = 0; i < 3; i++) c[i] /= l; };
    P.adapt = function (dt, now) { if (P.meterReady) balance(now ? 1 : 1 - Math.exp(-dt * 1.1)); if (P.fixed) { P.exposure = P.fixed; return; } if (!P.meterReady) return; const t = P.target(); if (now) { P.exposure = t; return; } const up = t > P.exposure; P.exposure *= Math.exp(BY.clamp(Math.log(t / P.exposure), -2.5, 2.5) * (1 - Math.exp(-dt * (up ? K.speedUp : K.speedDown)))); };

    P.final = function (time, fx, fb) {
      flat(); const u = G.use(prog.fin), up = P.w !== P.outW || P.h !== P.outH, F = fx || {}; G.to(fb || null, P.outW, P.outH); G.b2('tA', S.hdr.t); G.b2('tB', S.bl[0].color.t); G.b2('tC', S.loc[1].color.t);
      gl.uniform4f(u.uPx, (up ? -1 : 1) / P.w, 1 / P.h, P.w, P.h); gl.uniform4f(u.uFx0, F.hurt || 0, F.flash || 0, F.fade || 0, F.gray || 0); gl.uniform4f(u.uFx1, F.blur || 0, F.wet || 0, 0, 0); gl.uniform4f(u.uTone, K.contrast, K.mid, K.lift, K.vignette); gl.uniform4f(u.uGrade, K.sat, K.white, K.local, K.localMid + 12); gl.uniform1f(u.uTime, time % 97); gl.uniform1f(u.uSharp, up ? K.sharp * 1.3 : K.sharp); gl.uniform1f(u.uBloom, K.bloom); gl.uniform1f(u.uGrain, K.grain); gl.uniform1f(u.uAspect, aspect); gl.uniform3f(u.uWB, K.wb[0] * P.wb[0], K.wb[1] * P.wb[1], K.wb[2] * P.wb[2]); G.full();
    };
    return P;
  };
})();
