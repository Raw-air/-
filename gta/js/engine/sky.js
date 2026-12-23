/* 碧苑 engine 9/10 — the visible sky (the light it gives is baked, see light.js).
   Pictures tex/sky_<name>.jpg: names containing  over|cloud|grey  → overcast,  clear|blue|sun|fair  → fine weather,  dusk|sunset|evening  → low sun,  night|star.
   Layout: equirectangular, 2:1 = whole sphere, 3:1 or wider = upper half only (bottom row = horizon); left edge = north (−z), a quarter further = east (+x).
   The two most important pictures of the moment are blended. Without pictures: painted gradient with soft clouds. */
(function () {
  'use strict';
  const BY = window.BY;
  const FS = `in vec2 vUv; layout(location = 0) out vec4 o; uniform mat4 uInv; uniform sampler2D tSky0; uniform sampler2D tSky1; uniform vec4 uS0, uS1, uSunD; uniform vec3 uTint0, uTint1;
/* uS0: x 0 painted clouds, 1 painted blue sky, 2 picture ; y vertical scale of the picture ; uS1 the same for the second sky ; uTint: weight × colour ; uSunD: direction, brightness of the disc */
float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1.)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
vec2 eq(vec3 d, vec4 s) { float v = asin(clamp(d.y, -1., 1.)) / PI; return vec2(fract(atan(d.x, -d.z) / (2. * PI)), s.y > 1.5 ? clamp(v * 2., .002, .998) : v + .5); }
vec3 painted(vec3 d, float up, float blue) { vec2 cl = d.xz / (up + .22); if (blue < .5) return vec3(.93, .97, 1.) * mix(.62, 1.05, smoothstep(0., .9, up)) * (.86 + .3 * fbm(cl * 1.3 + 4.)); float k = smoothstep(.52, .78, fbm(cl * .9 + 9.)); return mix(mix(vec3(.74, .86, 1.), vec3(.17, .36, .78), pow(up, .55)), vec3(1.5, 1.47, 1.42), k * .85 * smoothstep(0., .12, up)); }
void main() {
  vec4 h = uInv * vec4(vUv * 2. - 1., 1., 1.); vec3 d = normalize(h.xyz / h.w - uCam.xyz); vec3 c = vec3(0.); float up = max(d.y, 0.);
  if (uTint0.g > 0.) c += (uS0.x > 1.5 ? textureLod(tSky0, eq(d, uS0), 0.).rgb : painted(d, up, uS0.x)) * uTint0;
  if (uTint1.g > 0.) c += (uS1.x > 1.5 ? textureLod(tSky1, eq(d, uS1), 0.).rgb : painted(d, up, uS1.x)) * uTint1;
  float m = max(dot(d, uSunD.xyz), 0.); c += uSunD.w * (vec3(1., .93, .8) * (pow(m, 900.) * 6. + pow(m, 40.) * .22) + vec3(1., .96, .88) * smoothstep(.99985, .99992, m) * 400.);
  c += vec3(.020, .0135, .0075) * (1. - uSky.g) * exp(-up * 7.) * smoothstep(.2, .02, uSky.g) * uS0.w;                          // the town lights up the clouds at night
  if (d.y < 0.) c = mix(c, uSky.rgb * vec3(.17, .18, .16), smoothstep(0., -.05, d.y));                                               // ground beyond the model
  c = mix(c, uFog.rgb * uSky.rgb * .6, (.2 + .35 * uS0.w) * exp(-max(d.y, 0.) * 9.));
#ifdef SIMPLE
  o = vec4(c * uExpo.x, 0.);
#else
  o = vec4(encodeC(c), 1.);
#endif
}`;

  BY.GfxSky = function (G, W, L) {
    const gl = G.gl, S = { tex: {} }; let prog = null, progS = null; const own = [];
    S.compile = () => { prog = G.program('sky', G.FSVS.replace('vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.)', 'vUv = p; gl_Position = vec4(p * 2. - 1., 1., 1.)'), BY.SH.FRAME + BY.SH.COMMON + FS); progS = G.program('sky simple', G.FSVS.replace('vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.)', 'vUv = p; gl_Position = vec4(p * 2. - 1., 1., 1.)'), BY.SH.FRAME + BY.SH.COMMON + FS, { SIMPLE: true }); };
    const KIND = [['night', /night|star/i], ['dusk', /dusk|sunset|evening|dawn/i], ['overcast', /over|cloud|grey|gray/i], ['clear', /clear|blue|sun|fair|day/i]];
    S.load = async function () {
      const list = W.J.sky || {}; for (const n of Object.keys(list)) {
        const e = list[n], kind = (KIND.find(k => k[1].test(n)) || ['overcast'])[0], im = await BY.assets.decodeImage(W.texFiles[e.f].bytes(e.n), 'image/webp', true), t = gl.createTexture(); G.b2('tA', t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); G.params(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); G.texBytes += e.w * e.h * 16 / 3;
        /* mean brightness of the upper part → 1 */
        const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 64, 32); const d = g.getImageData(0, 0, 64, 32).data, half = e.w / e.h > 2.6; let s = 0, w = 0; for (let y = half ? 8 : 20; y < 32; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4; s += BY.s2l(d[i] / 255) * .2126 + BY.s2l(d[i + 1] / 255) * .7152 + BY.s2l(d[i + 2] / 255) * .0722; w++; }
        S.tex[kind] = { t, half, gain: 1 / Math.max(.02, s / w) }; own.push(() => gl.deleteTexture(t)); if (im.close) im.close();
      }
    };
    const inv = new Float32Array(16), M = new window.THREE.Matrix4(), W4 = [0, 0, 0, 0], KEYS = ['overcast', 'clear', 'dusk', 'night'], LEVEL = [.95, .8, 1.1, 1];
    /* draws where the depth buffer is still empty. vp = matrix of the view that is bound as Frame */
    S.draw = function (vp, simple) {
      const u = G.use(simple ? progS : prog); M.fromArray(vp).invert().toArray(inv); gl.uniformMatrix4fv(u.uInv, false, inv); const k = L.sky, c = L.clear, g = k[1], X = S.tex;
      /* four skies and their share now; the two strongest are drawn. Colours come from the pictures, the brightness follows the sky light */
      const day = BY.smooth(.2, .62, g), night = 1 - BY.smooth(.009, .075, g); W4[0] = 1 - c; W4[1] = c * day; W4[2] = c * (1 - day - night); W4[3] = c * night; if (!X.dusk) { W4[1] += W4[2]; W4[2] = 0; } if (!X.night) { W4[1] += W4[3]; W4[3] = 0; }
      let a = 0, b = -1; for (let i = 1; i < 4; i++) if (W4[i] > W4[a]) a = i; for (let i = 0; i < 4; i++) if (i !== a && W4[i] > .004 && (b < 0 || W4[i] > W4[b])) b = i; const sum = W4[a] + (b < 0 ? 0 : W4[b]);
      const put = (i, S0, T0, unit) => { const w = i < 0 ? 0 : W4[i] / sum, t = i < 0 ? null : X[KEYS[i]], q = w * (t ? t.gain : 1) * LEVEL[i < 0 ? 0 : i]; if (t) G.b2(unit, t.t); gl.uniform4f(S0, t ? 2 : i > 0 ? 1 : 0, t && t.half ? 2 : 1, 0, W4[0]); if (i === 0) gl.uniform3f(T0, q * k[0], q * k[1], q * k[2]); else { const m = Math.max(k[0], k[1], k[2]) * q; if (t) gl.uniform3f(T0, m, m, m); else gl.uniform3f(T0, (k[0] + .45 * m) * .75 * w, (k[1] + .25 * m) * .85 * w, m); } };
      put(a, u.uS0, u.uTint0, 'tSky0'); put(b, u.uS1, u.uTint1, 'tSky1');
      const d = W.J.light.sun ? W.J.light.sun.dir : [-.5, .64, .58], n = 1 / Math.hypot(d[0], d[1], d[2]); gl.uniform4f(u.uSunD, d[0] * n, d[1] * n, d[2] * n, c * L.sun[1] * day);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); G.full(); gl.enable(gl.CULL_FACE); gl.depthMask(true);
    };
    S.free = () => { own.forEach(f => f()); own.length = 0; }; return S;
  };
})();
