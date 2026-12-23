/* 碧苑 engine 2/10 — GLSL shared by the static world, the movable models and dynMaterial().
   Light model: baked diffuse light E (irradiance / pi; three layers sky, sun, lamps, weighted at run time)
              + view-dependent part computed here: Fresnel reflection of box-projected captures, planar floor image, flashlight.
   The main pass writes "encoded" colour: s = sqrt(c·e / (1 + c·e)) with e = exposure. That is close to what the screen finally shows, so 4x MSAA
   averages in display space and thin louvre blades in front of the blown-out sky get smooth edges; the resolve pass (post.js) decodes it again. */
(function () {
  'use strict';
  const S = window.BY.SH = {};

  /* ------------------------------------------------------------------------------------------------ per view constants (35 × vec4) */
  S.FRAME = `
layout(std140) uniform Frame {
  mat4 uVP;       // view-projection of the view being drawn
  mat4 uMainVP;   // view-projection of the main camera (look-ups in the planar images)
  vec4 uCam;      // xyz eye position, w time in s
  vec4 uExpo;     // x exposure, y wetness of rained-on ground, z strength of normal map relief, w random 0..1 per frame
  vec4 uSky;      // rgb weight of the sky light layer, w brightness of the visible sky
  vec4 uSun;      // rgb weight of the sun layer, w factor for signs and displays (emission group 2)
  vec4 uLampW;    // rgb weight of the lamp layer, w factor for lamp emission
  vec4 uRange;    // lightmap: value = range * code^2 for sky, sun, lamp ; w = page size in texels
  vec4 uVRange;   // same for vertex light
  vec4 uFog;      // haze: rgb colour (times the light at the far point, so dark rooms stay clear), w density per metre, begins at 25 m
  vec4 uFlashP;   // flashlight position, w intensity (0 = off)
  vec4 uFlashD;   // direction, w cos(outer angle)
  vec4 uFlashC;   // colour, w cos(inner angle)
  vec4 uSpotP;    // second spot light (guards' torches, headlights), same layout
  vec4 uSpotD;
  vec4 uSpotC;
  vec4 uGridO;    // probe grid texture coordinate = p * uGridS + uGridO
  vec4 uGridS;
  vec4 uPlane;    // planar floor image: x height of its plane, y usable 0/1, z vertical reach, w resolution factor
  vec4 uMir;      // plane (n, d) of the active mirror image
  vec4 uMirI;     // x usable 0/1 ; in the planar pass yzw = heights of other glossy floors near the plane
  vec4 uScreen;   // 1/w, 1/h, w, h of the main target
  vec4 uProj;     // x,y focal lengths of the main projection, z near, w far
  vec4 uClipP;    // plane of this view's own mirror (planar pass: height output), else 0
  vec4 uMisc;     // x number of vertical taps for planar floors, y reflection strength, z debug mode, w output: 0 encoded, 1 linear + hgt
  mat4 uToWorld;  // scene space -> world space (identity except for the first-person layer)
};`;

  S.COMMON = `
const float PI = 3.14159265;
float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
float max3(vec3 c) { return max(c.r, max(c.g, c.b)); }
vec3 encodeC(vec3 c) { c = max(c, vec3(0.)) * uExpo.x; return sqrt(c / (1. + c)); }          // radiance → frame buffer
vec3 decodeC(vec3 s) { vec3 v = min(s * s, vec3(.9985)); return v / (1. - v); }               // frame buffer → exposed radiance
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
float hgt(vec3 P) { return 1. / (1. + max(dot(uClipP.xyz, P) + uClipP.w, 0.)); }              // alpha of the planar image: 1 / (1 + height above the plane), can be averaged
vec2 envBRDF(float rough, float NoV) { vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * NoV)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1.)), f.x), f.y); }
/* tangent frame from screen derivatives; n = tangent space normal (x right, y up) */
vec3 bump(vec3 N, vec3 P, vec2 uv, vec2 n) { vec3 a = dFdx(P), b = dFdy(P); vec2 c = dFdx(uv), d = dFdy(uv); float s = c.x * d.y - d.x * c.y; vec3 T = (a * d.y - b * c.y) * sign(s); T = normalize(T - N * dot(N, T) + 1e-9); vec3 B = cross(N, T); return normalize(N + (T * n.x + B * n.y) * uExpo.z); }`;

  /* ------------------------------------------------------------------------------------------------ baked light */
  S.LIGHT = `
uniform sampler2DArray tLM;    // layer = page * 3 + (0 sky, 1 sun, 2 lamps); linear half floats (BC6H), or without block compression: value = range * texel^2
uniform sampler3D tProbe;      // luminance SH of the current light: E(n) = w + dot(xyz, n)
uniform sampler3D tLampZ;      // lamp switches: 0..1 per place
float lampAt(vec3 P) { return textureLod(tLampZ, P * uGridS.xyz + uGridO.xyz, 0.).r; }
float gSkyL;                   // sky layer luminance of the last lightLM call (how open the place is)
#ifdef BICUBIC
vec3 lmTap(vec4 h, vec4 g, float layer) { return g.y * (g.x * textureLod(tLM, vec3(h.xy, layer), 0.).rgb + g.z * textureLod(tLM, vec3(h.zy, layer), 0.).rgb) + g.w * (g.x * textureLod(tLM, vec3(h.xw, layer), 0.).rgb + g.z * textureLod(tLM, vec3(h.zw, layer), 0.).rgb); }
#endif
vec3 lightLM(vec2 uv, float page, float lamp) {
  float L = floor(page + .5) * 3.; vec3 a, b = vec3(0.), c = vec3(0.);
#ifdef BICUBIC
  /* B-spline filter from four bilinear taps: no visible texels, no star patterns */
  vec2 st = uv * uRange.w - .5, i = floor(st), f = st - i, f2 = f * f, f3 = f2 * f, w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., g0 = w0 + w1, g1 = 1. - g0;
  vec4 h = vec4(i - .5 + w1 / g0, i + 1.5 + w3 / g1) / uRange.w, g = vec4(g0, g1);
  a = lmTap(h, g, L); if (uSun.r > 0.) b = lmTap(h, g, L + 1.); if (uLampW.r * lamp > 0.) c = lmTap(h, g, L + 2.);
#else
  a = textureLod(tLM, vec3(uv, L), 0.).rgb; if (uSun.r > 0.) b = textureLod(tLM, vec3(uv, L + 1.), 0.).rgb; if (uLampW.r * lamp > 0.) c = textureLod(tLM, vec3(uv, L + 2.), 0.).rgb;
#endif
#ifdef NOBC
  a *= a * uRange.x; b *= b * uRange.y; c *= c * uRange.z;
#endif
  gSkyL = a.g; return a * uSky.rgb + b * uSun.rgb + c * uLampW.rgb * lamp;
}
/* baked light belongs to the geometric normal; scale it by what the probe SH says about the bumped one */
float relief(vec3 P, vec3 Ng, vec3 N) { vec4 s = textureLod(tProbe, (P + Ng * .4) * uGridS.xyz + uGridO.xyz, 0.); float k = s.w * .12; return clamp((s.w + dot(s.xyz, N) + k) / max(s.w + dot(s.xyz, Ng) + k, s.w * .25 + 1e-5), .4, 1.9); }`;

  /* ------------------------------------------------------------------------------------------------ reflections */
  S.REFL = `
/* volumes: (min, first probe) (max, probe count) ; probes: (position, -) (1 / mean light, rgb brightness correction) */
#ifdef DYNMAT
uniform vec4 uV[2]; uniform vec4 uPr[2];                         // three.js materials get only their own volume and the nearest capture
#else
layout(std140) uniform Vols { vec4 uV[256]; vec4 uPr[512]; };
#endif
uniform sampler2DArray tRefl;                                    // octahedral captures, one layer per probe, mip = roughness * REFL_LODS
vec2 octa(vec3 d) { d /= abs(d.x) + abs(d.y) + abs(d.z); vec2 p = d.y >= 0. ? d.xz : (1. - abs(d.zx)) * vec2(d.x >= 0. ? 1. : -1., d.z >= 0. ? 1. : -1.); return p * .5 + .5; }
vec3 octaLod(vec2 uv, float layer, float l) { float s = REFL_SIZE * exp2(-l); return textureLod(tRefl, vec3((uv * (s - 2.) + 1.) / s, layer), l).rgb; }
vec3 capture(vec3 d, float layer, float lod) { vec2 uv = octa(d); float l = floor(lod), f = lod - l; vec3 a = octaLod(uv, layer, l); return f < .01 ? a : mix(a, octaLod(uv, layer, l + 1.), f); }
/* E = local diffuse light: darker than the mean of the room → the reflection is dimmed too (dark corners do not glow) */
vec3 reflProbe(vec3 P, vec3 R, float rough, int vol, float E) {
  vec4 a = uV[vol * 2], b = uV[vol * 2 + 1]; float lod = min(rough * REFL_LODS, REFL_LODS - .01);
  vec3 Q = clamp(P, a.xyz + .02, b.xyz - .02), iR = 1. / (R + vec3(1e-6)), m = max((a.xyz - Q) * iR, (b.xyz - Q) * iR), H = Q + R * min(m.x, min(m.y, m.z));
#ifdef DYNMAT
  vec4 k = uPr[1]; vec3 c = capture(H - uPr[0].xyz, a.w, lod) * k.yzw; float w = k.x;
#else
  /* the two captures next to the point, blended along the axis of the volume */
  int f = int(a.w + .5), n = int(b.w + .5); float s = 0.; if (n > 1) { vec3 A = uPr[f * 2].xyz, B = uPr[(f + n - 1) * 2].xyz - A; s = clamp(dot(P - A, B) / dot(B, B), 0., 1.) * float(n - 1); } int i = int(min(floor(s), float(max(n - 2, 0)))); s -= float(i); s = smoothstep(.1, .9, s);
  vec4 k = uPr[(f + i) * 2 + 1]; vec3 c = capture(H - uPr[(f + i) * 2].xyz, float(f + i), lod) * k.yzw; float w = k.x;
  if (s > .004) { k = uPr[(f + i + 1) * 2 + 1]; c = mix(c, capture(H - uPr[(f + i + 1) * 2].xyz, float(f + i + 1), lod) * k.yzw, s); w = mix(w, k.x, s); }
#endif
  return c * mix(1., clamp(E * w, .12, 1.5), smoothstep(.03, .3, rough) * .85 + .1);
}
#ifndef DYNMAT
/* rough surfaces need no picture: light of the grid from the direction of the reflection, relative to the light on the surface (no borders between volumes, cheap) */
vec3 reflGrid(vec3 P, vec3 N, vec3 R, vec3 E) { vec4 s = textureLod(tProbe, (P + N * .4) * uGridS.xyz + uGridO.xyz, 0.); float k = s.w * .12; return E * clamp((s.w + dot(s.xyz, R) + k) / max(s.w + dot(s.xyz, N) + k, s.w * .25 + 1e-5), .25, 3.); }
#endif
#ifdef PLANAR
/* glossy floor: image of the mirrored scene (exposed radiance, a = hgt), stretched vertically and blurred by roughness and distance */
uniform sampler2D tPlanar;
vec4 planarFloor(vec3 P, vec3 N, vec3 V, float dist, float rough) {
  vec3 R = reflect(-V, N); float dy = P.y - uPlane.x; if (R.y < .01) return vec4(0.); vec2 uv = gl_FragCoord.xy * uScreen.xy; uv.x = 1. - uv.x;
  /* height of what is reflected (slightly smoothed) → distance along the reflected ray */
  float h = 1. / max(textureLod(tPlanar, uv, 2.).a, .02) - 1., t = clamp((h - dy) / R.y, .02, 40.);
  /* point really hit by the bumped / shifted ray, mirrored at the image's plane, seen by the main camera */
  vec3 H = P + R * t; H.y = 2. * uPlane.x - H.y; vec4 c = uMainVP * vec4(H, 1.); uv = c.xy / c.w * .5 + .5; uv.x = 1. - uv.x;
  vec4 e = uMainVP * vec4(H - vec3(0., .02 * dist, 0.), 1.); vec2 up = e.xy / e.w * .5 + .5; up.x = 1. - up.x; up = (up - uv) * uScreen.zw; up = dot(up, up) > 1e-8 ? normalize(up) : vec2(0., 1.);
  float alpha = rough * rough, NoV = max(dot(N, V), .06), rv = 1.7 * alpha * t / (dist + t) * uProj.y * .5 * uScreen.w * uPlane.w, rl = max(rv * NoV, .35);   // blur radii in texels of the planar image
  float n = uMisc.x, sp = 2. * rv / n, lod = log2(max(max(rl, sp * .6), 1.)); vec3 s = vec3(0.); float w = 0., k = 0.; vec2 st = up * uScreen.xy / uPlane.w; float j = hash12(gl_FragCoord.xy) - .5, dn = clamp(.9 * R.y / (1.7 * alpha) - exp2(lod) * .8 / max(rv, .01), 0., 1.);      // dn: no ray may leave below the horizon
  for (float i = .5 - n * .5; i < n * .5; i += 1.) { float x = (i + j * .7) / (n * .5), g = exp(-2. * x * x); vec2 q = uv + st * x * rv * (x < 0. ? dn : 1.); s += min(textureLod(tPlanar, clamp(q, vec2(.002), vec2(.998)), lod).rgb, vec3(24.)) * g; w += g; }
  vec2 b = smoothstep(vec2(-.02), vec2(.03), uv) * smoothstep(vec2(1.02), vec2(.97), uv); return vec4(s / w / uExpo.x, b.x * b.y * smoothstep(uPlane.z, uPlane.z * .6, abs(dy)));
}
#endif
#ifdef MIRROR
uniform sampler2D tMirror;     // image for the one active mirror plane
vec4 mirrorImage(vec3 P, vec3 Ng, vec3 N) {
  if (uMirI.x < .5 || abs(dot(P, uMir.xyz) + uMir.w) > .03 || abs(dot(Ng, uMir.xyz)) < .995) return vec4(0.);
  vec2 uv = gl_FragCoord.xy * uScreen.xy; uv.x = 1. - uv.x; vec3 d = N - Ng; return vec4(textureLod(tMirror, uv, 0.).rgb / uExpo.x, uMirI.x);
}
#endif`;

  /* ------------------------------------------------------------------------------------------------ flashlight */
  S.TORCH = `
/* beam of a spot light over the cosine of the angle to its axis: bright core, softer ring, weak wide spill */
float beam(float co, float c) { float x = clamp((c - co) / (1. - co), 0., 1.); return .42 * smoothstep(0., .6, x) + .58 * smoothstep(.45, 1., x) + .022 * smoothstep(co - .5, co, c); }
/* what a lit spot throws back into the room */
float backLight(float r2) { return .0045 / (1. + r2 * .22); }
/* diffuse light (irradiance / pi) of both spot lights at a point; N = 0: from all sides (dust, smoke) */
vec3 torch1(vec4 lp, vec4 ld, vec4 lc, vec3 P, vec3 N) { vec3 d = lp.xyz - P; float r2 = dot(d, d); d /= sqrt(r2); float k = dot(N, N) > 0. ? max(dot(N, d), 0.) : .5; return lc.rgb * lp.w * (beam(ld.w, dot(-d, ld.xyz)) * k / (r2 + .25) + backLight(r2)); }
vec3 torchAt(vec3 P, vec3 N) { vec3 e = vec3(0.); if (uFlashP.w > 0.) e += torch1(uFlashP, uFlashD, uFlashC, P, N); if (uSpotP.w > 0.) e += torch1(uSpotP, uSpotD, uSpotC, P, N); return e; }`;
  S.FLASH = S.TORCH + `
/* the same with a highlight: returns diffuse light; spec = mirror-like part, already multiplied with F0 */
vec3 spot(vec4 lp, vec4 ld, vec4 lc, vec3 P, vec3 N, vec3 V, float rough, vec3 F0, inout vec3 spec) {
  vec3 d = lp.xyz - P; float r2 = dot(d, d); vec3 L = d / sqrt(r2), J = lc.rgb * lp.w; float nl = max(dot(N, L), 0.), s = beam(ld.w, dot(-L, ld.xyz)) * nl; vec3 back = J * backLight(r2) * (.65 + .35 * dot(N, L)); if (s <= 0.) return back; vec3 I = J * s / (r2 + .25);
  vec3 H = normalize(L + V); float a = max(rough * rough, .015), a2 = a * a, nh = max(dot(N, H), 0.), D = a2 / (PI * pow(nh * nh * (a2 - 1.) + 1., 2.)), k = a * .5 + .1, nv = max(dot(N, V), .05); spec += I * min(D, 60.) * .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k)) * (F0 + (1. - F0) * pow(1. - max(dot(V, H), 0.), 5.)) * PI * .3; return I + back;
}
vec3 flash(vec3 P, vec3 N, vec3 V, float rough, vec3 F0, out vec3 spec) { spec = vec3(0.); vec3 e = vec3(0.); if (uFlashP.w > 0.) e += spot(uFlashP, uFlashD, uFlashC, P, N, V, rough, F0, spec); if (uSpotP.w > 0.) e += spot(uSpotP, uSpotD, uSpotC, P, N, V, rough, F0, spec); return e; }`;
  /* ------------------------------------------------------------------------------------------------ world: vertex shader
     variants: LM | VX | DY (instanced movable model), SIMPLE (planar image / captures), PRE (depth only) */
  S.WORLD_VS = `
layout(location = 0) in vec3 aPos;
#ifndef PRE
layout(location = 1) in vec4 aNrm;
layout(location = 2) in vec2 aUv;
layout(location = 3) in vec4 aCol;     // sRGB tint, lightmap page / 255
layout(location = 4) in uvec2 aIds;    // material, reflection volume
out vec3 vW; out vec3 vN; out vec3 vTint; out vec2 vUv; flat out uvec2 vIds;
#ifdef LM
layout(location = 5) in vec2 aUv2;
centroid out vec3 vLm;      // centroid: at silhouettes the pixel centre lies outside the triangle, extrapolated coordinates would leave the lightmap chart (dark dots)
#else
centroid out vec3 vE;
uniform sampler3D tLampZ;
#endif
#ifdef VX
layout(location = 5) in vec4 aL0;
layout(location = 6) in vec4 aL1;
layout(location = 7) in vec4 aL2;
#endif
#endif
#ifdef DY
layout(location = 8) in vec4 iR0;      // rows of the model matrix
layout(location = 9) in vec4 iR1;
layout(location = 10) in vec4 iR2;
layout(location = 11) in vec4 iS0;     // light at the object: E(n) = w + dot(xyz, n) for r, g, b
layout(location = 12) in vec4 iS1;
layout(location = 13) in vec4 iS2;
layout(location = 14) in vec4 iX;      // reflection volume, lamp switch, -, -
#endif
#ifdef SIMPLE
out float vSk;
#endif
invariant gl_Position;
void main() {
  vec3 P = aPos;
#ifdef DY
  vec4 q = vec4(P, 1.); P = vec3(dot(iR0, q), dot(iR1, q), dot(iR2, q));
#endif
#ifdef SIMPLE
  /* image for glossy floors: what stands on a floor gets a skirt below it; otherwise the mirrored camera sees the sky under the walls and the blur draws bright lines along them */
  vSk = 0.; if (uClipP.y > .99) { vec4 d = abs(P.y - vec4(-uClipP.w, uMirI.yzw)); if (min(min(d.x, d.y), min(d.z, d.w)) < .03) { P.y = -uClipP.w - .2; vSk = 1.; } }
#endif
  gl_Position = uVP * vec4(P, 1.);
#ifndef PRE
  vW = P; vec3 n = aNrm.xyz * 2. - 1.; vUv = aUv; vTint = pow(aCol.rgb, vec3(2.2)); vIds = aIds;
#ifdef DY
  n = vec3(dot(iR0.xyz, n), dot(iR1.xyz, n), dot(iR2.xyz, n)); vec3 u = normalize(n); vIds.y = uint(iX.x + .5);
  vE = max(vec3(iS0.w + dot(iS0.xyz, u), iS1.w + dot(iS1.xyz, u), iS2.w + dot(iS2.xyz, u)), vec3(iS0.w, iS1.w, iS2.w) * .18);
#endif
  vN = n;
#ifdef LM
  vLm = vec3(aUv2, aCol.a * 255.);
#endif
#ifdef VX
  float lamp = textureLod(tLampZ, (P + n * .25) * uGridS.xyz + uGridO.xyz, 0.).r;
  vE = aL0.rgb * aL0.rgb * uVRange.x * uSky.rgb + aL1.rgb * aL1.rgb * uVRange.y * uSun.rgb + aL2.rgb * aL2.rgb * uVRange.z * uLampW.rgb * lamp;
#endif
#endif
}`;

  /* ------------------------------------------------------------------------------------------------ world: fragment shader
     variants: LM/VX/DY, TEX, NRM, CUT, TWO, PLANAR, MIRROR, GLASS (blended), SIMPLE, BICUBIC, A2C (alpha to coverage) */
  S.WORLD_FS = `
#ifdef MATTEX
uniform sampler2D tMats;                 // the same table as a picture, 4 texels per row: phones allow only 16 KB in a uniform block
#define MAT(m, k) texelFetch(tMats, ivec2(k, m), 0)
#else
layout(std140) uniform Mats { vec4 uM[MAT_VEC4]; };
#define MAT(m, k) uM[(m) * 4 + k]
#endif
   // per material: (colour, opacity) (rough, F0, metal, reflectivity) (emission, group 0 none 1 lamp 2 always 3 sky-lit sheet) (albedo layer, normal layer, cut, -)
in vec3 vW; in vec3 vN; in vec3 vTint; in vec2 vUv; flat in uvec2 vIds;
#ifdef LM
centroid in vec3 vLm;
#else
centroid in vec3 vE;
#endif
#ifdef TEX
uniform sampler2DArray tAlb;
#endif
#ifdef NRM
uniform sampler2DArray tNrm;
#ifndef NOBC
uniform sampler2DArray tRgh;      // without block compression the roughness is in tNrm.b
#endif
#endif
#ifdef SIMPLE
in float vSk;
#endif
out vec4 o;
void main() {
#ifdef SIMPLE
  if (uClipP.y > .99 && vSk < .6 && dot(uClipP.xyz, vW) + uClipP.w < -.003) discard;
#endif
  int m = int(vIds.x); vec4 m0 = MAT(m, 0), m1 = MAT(m, 1), m2 = MAT(m, 2), m3 = MAT(m, 3); vec3 alb = m0.rgb * vTint; float a = 1.;
#ifdef TEX
  vec4 t = texture(tAlb, vec3(vUv, m3.x)); alb *= t.rgb; a = t.a;
#endif
#ifdef CUT
#ifdef A2C
  a = (a - m3.z) / max(fwidth(a), 1e-3) + .5; if (a < .05) discard; a = min(a, 1.);
#else
  if (a < m3.z) discard; a = 1.;
#endif
#endif
  vec3 V = uCam.xyz - vW; float dist = length(V); V /= dist; vec3 Ng = normalize(vN);
#ifdef TWO
  if (!gl_FrontFacing) Ng = -Ng;
#endif
  vec3 N = Ng; float rough = m1.x, metal = m1.z; float lampK = lampAt(vW + Ng * .25);
#ifdef LM
  vec3 E = lightLM(vLm.xy, vLm.z, lampK);
#else
  vec3 E = vE; gSkyL = 0.;
#endif
#ifdef SIMPLE
  /* images for reflections: diffuse light only; metals reflect the mean light of their place */
  if (uFlashP.w + uSpotP.w > 0.) E += torchAt(vW, Ng); vec3 c = alb * E * (1. - .25 * metal);
#ifdef GLASS
  c *= m0.a;
#endif
#else
#ifdef NRM
  vec4 nr = texture(tNrm, vec3(vUv, m3.y)); nr.xy = nr.xy * 2. - 1.;
#ifndef NOBC
  nr.z = texture(tRgh, vec3(vUv, m3.y)).r;
#endif
  N = bump(Ng, vW, vUv, nr.xy); rough = clamp(rough * nr.z, .02, 1.); E *= relief(vW, Ng, N);
#endif
  float wet = 0.;
#ifdef LM
  /* rain: open, level ground gets dark and shiny, with puddles in the hollows */
  if (uExpo.y > 0. && Ng.y > .7) { wet = uExpo.y * smoothstep(.3, .62, gSkyL); float pud = smoothstep(.42, .68, vnoise(vW.xz * .7) * .7 + vnoise(vW.xz * 2.3) * .3); alb *= mix(1., .55, wet); rough = mix(rough, mix(.34, .06, pud), wet); N = normalize(mix(N, Ng, wet * pud)); }
#endif
  float NoV = max(abs(dot(N, V)), .001); vec3 R = reflect(-V, N); R = normalize(mix(R, N, rough * rough * .5)); float le = lum(E);
  vec3 F0 = mix(vec3(m1.y), alb, metal); vec2 ab = envBRDF(rough, NoV); vec3 F = F0 * ab.x + ab.y; float kG = smoothstep(.48, .68, rough); vec3 s = kG < 1. ? reflProbe(vW, R, rough, int(vIds.y), le) : vec3(0.); if (kG > 0.) s = mix(s, reflGrid(vW, Ng, R, E), kG);
#ifdef PLANAR
  if (uPlane.y > .5 && Ng.y > .95 && abs(vW.y - uPlane.x) < uPlane.z) { vec4 p = planarFloor(vW, normalize(mix(Ng, N, .35)), V, dist, rough); s = mix(s, p.rgb, p.a); }
#endif
#ifdef MIRROR
  { vec4 p = mirrorImage(vW, Ng, N); s = mix(s, p.rgb, p.a); }
#endif
  s *= F * m1.w * uMisc.y; vec3 D = alb * (1. - metal), c = D * E * (1. - max3(F));
  if (uFlashP.w + uSpotP.w > 0.) { vec3 fs, fd = flash(vW, N, V, rough, F0, fs); c += D * fd; s += fs; }
#ifdef GLASS
  /* thin pane: what is behind shines through by (1 - opacity), the pane adds its own dust and the reflection */
  float ra = 1.;
#ifdef TEX
  ra = a;      // stains and labels: no reflection where the picture is empty
#endif
  float op = clamp(m0.a * a + max3(F) * .9 * m1.w * ra, 0., 1.); c = c * m0.a * a + s * ra;
#else
  c += s;
#endif
#endif
  /* emission: 1 lamp (switchable), 2 always on, 3 translucent sheet lit from behind by the sky */
  if (m2.w > .5) { vec3 e = m2.rgb; if (m2.w < 1.5) e *= lampK * uLampW.w; else if (m2.w < 2.5) e *= uSun.w; else e *= uSky.rgb * uSky.w + uSun.rgb * .9;
#ifdef TEX
    e *= t.rgb;
#endif
    c += e; }
#ifdef SIMPLE
  o = vec4(c * uExpo.x, hgt(vW));
#else
  float fog = exp(-max(dist - 25., 0.) * uFog.w); vec3 fogC = uFog.rgb * textureLod(tProbe, vW * uGridS.xyz + uGridO.xyz, 0.).w;
#ifdef GLASS
  o = vec4((c * fog + fogC * (1. - fog) * op) * uExpo.x, op);
#else
  c = mix(fogC, c, fog); if (uMisc.z > .5) { c = uMisc.z < 1.5 ? alb : uMisc.z < 2.5 ? N * .5 + .5 : uMisc.z < 3.5 ? E : uMisc.z < 4.5 ? s : vec3(rough); c /= uMisc.z < 2.5 || uMisc.z > 4.5 ? uExpo.x : 1.; }
  o = vec4(encodeC(c), a);
#endif
#endif
}`;

  S.PRE_FS = 'void main(){}';
})();
